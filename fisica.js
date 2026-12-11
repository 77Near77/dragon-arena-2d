(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});
    const {
        ESTADOS,
        CLASSES,
        CONFIG,
        gameState,
        clamp,
        lerp,
        logBattleEvent,
        spawnShockwave,
        addScreenShake,
        spawnImpactSparks,
        spawnFloatingText,
        spawnCrater,
        spawnBanner,
        spawnWallImpact
    } = DA;

    // ==========================================
    // FÍSICA DE VOO 360°, QUEDA POR ALTURA E K.O. (v9.0b)
    // ==========================================
    function resolveClasse(fighter) {
        if (typeof DA.getClasse === "function") return DA.getClasse(fighter);
        return (fighter && fighter.classe) ? fighter.classe : CLASSES.guerreiro;
    }

    function resolveOpponent(fighter) {
        if (typeof DA.getOpponent === "function") return DA.getOpponent(fighter);
        if (fighter === gameState.player) return gameState.enemy;
        if (fighter === gameState.enemy) return gameState.player;
        return null;
    }

    function resolveFighterLabel(fighter) {
        if (typeof DA.getFighterLogLabel === "function") return DA.getFighterLogLabel(fighter);
        if (!fighter) return "SISTEMA";
        if (fighter === gameState.player) return `P1 (${fighter.nome})`;
        if (fighter === gameState.enemy) return `P2 (${fighter.nome})`;
        return fighter.nome || "LUTADOR";
    }

    function resolveEstiloRacial(fighter) {
        return (fighter && fighter.raca && fighter.raca.estiloRacial) ? fighter.raca.estiloRacial : {};
    }

    function triggerMajinElasticBounce(f) {
        if (!f || f.knockedOut || f.estado === ESTADOS.KO) return;
        const estilo = resolveEstiloRacial(f);
        if (!estilo.quiqueElasticoRecMult) return;
        const recMult = estilo.quiqueElasticoRecMult;
        const canReduceTimer = (f.squashTimer || 0) <= 0.05;
        f.squashTimer = 0.28;
        if (canReduceTimer && f.estado === ESTADOS.KNOCKBACK && f.knockbackTimer > 0) {
            f.knockbackTimer *= recMult;
        }
        spawnShockwave(f.x, f.y, 10, 58, f.raca.corEnergia || "#ec4899", 0.20);
        if (canReduceTimer) {
            spawnFloatingText(f.x, f.y - 62, "QUIQUE ELÁSTICO!", f.raca.corEnergia || "#f472b6", 12);
        }
    }

    function launchFighterToGround(target, attacker) {
        if (!target || target.knockedOut || target.estado === ESTADOS.KO) return;

        if (typeof DA.cancelGenkiChargeIfInterrupted === "function") {
            DA.cancelGenkiChargeIfInterrupted(target);
        }
        if (typeof DA.clearElasticArm === "function") {
            DA.clearElasticArm(target, true);
        } else {
            target.elasticArm = null;
        }
        target.grabTarget = null;
        target.grabPhase = 0;
        target.oMenuOpen = false;
        target.oHoldTime = 0;
        target.attackTimer = 0;
        target.hitstunTimer = 0;
        target.knockbackTimer = 0;
        target.stunTimer = 0;
        target.petrificadoTimer = 0;
        target.cegadoTimer = 0;
        target.isSlamFalling = false;

        const isJugg = attacker ? (resolveClasse(attacker).id === "juggernaut") : false;
        const cfgU = (attacker && typeof DA.getPesadoUConfig === "function") ? DA.getPesadoUConfig(attacker) : null;
        const slamBias = (cfgU && cfgU.slamAngleBias) ? cfgU.slamAngleBias : 1.0;
        const fallVel = CONFIG.QUEDA_ALTURA.velQuedaBase * (isJugg ? CONFIG.QUEDA_ALTURA.velQuedaJuggernautMult : 1.0) * slamBias;
        const dirX = attacker ? (target.x >= attacker.x ? 1 : -1) : -target.facing;

        target.estado = ESTADOS.CAINDO_ARREMESSO;
        target.fallStartY = target.y;
        target.fallTimer = 0;
        target.fallAttackerIsJuggernaut = isJugg;
        target.canAirRecover = false;
        target.slamOwner = attacker || null;
        target.vx = dirX * ((isJugg ? 440 : 310) / Math.max(0.85, slamBias));
        target.vy = fallVel;

        spawnShockwave(target.x, target.y, 14, 96, isJugg ? "#ef4444" : "#f97316", 0.24);
        addScreenShake(isJugg ? 10.5 : 8.0, 0.18);
    }

    function attemptAirRecovery(fighter) {
        if (!fighter || fighter.knockedOut || fighter.estado === ESTADOS.KO) return false;
        if (fighter.estado !== ESTADOS.CAINDO_ARREMESSO || !fighter.canAirRecover) return false;

        const cost = CONFIG.QUEDA_ALTURA.custoKiAirRecovery;
        if (fighter.ki < cost) {
            if (typeof DA.triggerInsufficientKi === "function") {
                DA.triggerInsufficientKi(fighter, cost);
            }
            return false;
        }

        fighter.ki = Math.max(0, fighter.ki - cost);
        fighter.estado = ESTADOS.LIVRE;
        fighter.canAirRecover = false;
        fighter.fallTimer = 0;
        fighter.fallAttackerIsJuggernaut = false;
        fighter.isSlamFalling = false;
        fighter.slamOwner = null;
        fighter.spinAngle = 0;
        fighter.tilt = 0;
        fighter.vx *= 0.3;
        fighter.vy = -420;
        fighter.invulnTimer = Math.max(fighter.invulnTimer, 0.25);

        if (fighter.stats) {
            fighter.stats.recuperacoesAereas += 1;
        }
        logBattleEvent(
            resolveFighterLabel(fighter),
            resolveFighterLabel(resolveOpponent(fighter)),
            "Recuperação Aérea",
            "Escapou da Queda",
            0,
            0,
            ["recuperacaoAerea"]
        );

        spawnShockwave(fighter.x, fighter.y, 12, 86, "#4ade80", 0.26);
        spawnImpactSparks(fighter.x, fighter.y, "#a5f3fc", 16);
        spawnFloatingText(fighter.x, fighter.y - 68, "RECUPERAÇÃO AÉREA!", "#4ade80", 15);
        if (typeof DA.playSfx === "function") DA.playSfx("air_recovery");
        return true;
    }

    function triggerHeightFallImpact(victim) {
        const owner = victim.slamOwner || resolveOpponent(victim);
        victim.slamOwner = null;

        const alturaPercorrida = Math.max(0, CONFIG.ARENA.GROUND_Y - victim.fallStartY);
        const alturaMaxArena = Math.max(1, CONFIG.ARENA.GROUND_Y - CONFIG.ARENA.CEILING_MARGIN);
        const heightRatio = clamp(alturaPercorrida / alturaMaxArena, 0, 1);

        const cfgQ = CONFIG.QUEDA_ALTURA;
        const baseFallDamage = Math.round(cfgQ.danoBaseSolo + cfgQ.danoMaxExtraAltura * heightRatio);
        const isOwnerJugg = owner ? (resolveClasse(owner).id === "juggernaut") : false;
        const juggBonusFrac = isOwnerJugg
            ? ((CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.porClasse && CONFIG.BONUS_TATICOS.porClasse.juggernaut && CONFIG.BONUS_TATICOS.porClasse.juggernaut.quedaBonus) || 0.15)
            : 0;
        const rawFallDamage = Math.round(baseFallDamage * (1 + juggBonusFrac));
        const mitigatedFallDamage = typeof DA.applyImperialDamageReduction === "function"
            ? Math.round(DA.applyImperialDamageReduction(victim, rawFallDamage))
            : rawFallDamage;
        const kbMult = typeof DA.getKnockbackRecebidoMult === "function"
            ? DA.getKnockbackRecebidoMult(victim)
            : resolveClasse(victim).knockbackRecebido;

        const hpRes = typeof DA.applyHpDamageWithImperialSurvival === "function"
            ? DA.applyHpDamageWithImperialSurvival(victim, mitigatedFallDamage, false, owner)
            : { actualDamage: Math.min(victim.hp, mitigatedFallDamage), survived: false };
        if (typeof DA.applyHpDamageWithImperialSurvival !== "function") {
            victim.hp = Math.max(0, victim.hp - mitigatedFallDamage);
        }
        const fallDamage = hpRes.actualDamage;
        victim.hitFlashTimer = 0.24;
        victim.fallTimer = 0;
        victim.canAirRecover = false;
        victim.fallAttackerIsJuggernaut = false;
        victim.isSlamFalling = false;

        if (owner && owner.stats) {
            const bonusDamage = juggBonusFrac > 0
                ? Math.max(0, fallDamage - Math.round(fallDamage / (1 + juggBonusFrac)))
                : 0;
            const basePart = Math.max(0, fallDamage - bonusDamage);
            owner.stats.danoTotal += fallDamage;
            owner.stats.danoPorFonte.queda += basePart;
            owner.stats.danoPorFonte.bonusTatico += bonusDamage;
        }
        if (victim && victim.stats) {
            victim.stats.danoRecebido += fallDamage;
        }

        if (typeof DA.applyDamagePassive === "function") {
            DA.applyDamagePassive(victim, fallDamage);
        }

        const minQuedaDano = (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.quedaForteMinDano) || 14;
        if (gameState.dragonBallMode && fallDamage >= minQuedaDano && victim.hp > 0 && typeof DA.dropDragonBallsFromFighter === "function") {
            const victimKey = victim.team === "B" ? "p2" : (victim === gameState.enemy ? "p2" : "p1");
            DA.dropDragonBallsFromFighter(victim, victimKey, 1, "Queda Forte");
        }

        victim.estado = ESTADOS.KNOCKBACK;
        victim.knockbackTimer = 0.78;
        victim.vx = victim.vx * 0.42 * kbMult;
        victim.vy = -(520 + heightRatio * 240) * kbMult;
        triggerMajinElasticBounce(victim);

        if (owner && typeof DA.registerComboHit === "function") {
            DA.registerComboHit(fallDamage, owner, victim);
        }

        gameState.hitstop = Math.max(gameState.hitstop, CONFIG.HEAVY_U.GRAB_SLAM_HITSTOP);
        addScreenShake(14 + heightRatio * 8, 0.34);
        if (typeof DA.playSfx === "function") DA.playSfx("ground_slam");

        const groundY = CONFIG.ARENA.GROUND_Y;
        spawnCrater(victim.x, 1.0 + heightRatio * 0.65, CONFIG.HEAVY_U.CRATER_DURATION);
        if (typeof DA.spawnImpactDebris === "function") {
            DA.spawnImpactDebris(victim.x, groundY - 8, 12, 1.15 + heightRatio * 0.4);
        }
        spawnShockwave(victim.x, groundY - 6, 18, 185 + heightRatio * 75, "#f97316", 0.38);
        spawnShockwave(victim.x, groundY - 6, 10, 130 + heightRatio * 40, "#fef08a", 0.28);
        applyShockwaveToDragonBalls(victim.x, groundY - 12, 185 + heightRatio * 75, 560 + heightRatio * 220);
        spawnImpactSparks(victim.x, groundY - 8, "#fb923c", 32);

        for (let i = 0; i < 18; i++) {
            gameState.dustParticles.push({
                x: victim.x + (Math.random() - 0.5) * 76,
                y: groundY - 6,
                vx: (Math.random() - 0.5) * 480,
                vy: -90 - Math.random() * 290,
                size: 12 + Math.random() * 18,
                life: 0.65 + Math.random() * 0.45, maxLife: 1.1
            });
        }
        for (let i = 0; i < 12; i++) {
            gameState.levitatingRocks.push({
                x: victim.x + (Math.random() - 0.5) * 68,
                y: groundY - 8,
                vx: (Math.random() - 0.5) * 440,
                vy: -240 - Math.random() * 340,
                size: 5 + Math.random() * 7,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 14,
                life: 0.8 + Math.random() * 0.4, maxLife: 1.2
            });
        }

        const heightMeters = Math.round(alturaPercorrida / 10);
        logBattleEvent(
            resolveFighterLabel(owner),
            resolveFighterLabel(victim),
            `Queda (${heightMeters}m)`,
            `Impacto no Solo (-${fallDamage} HP)`,
            fallDamage,
            0,
            juggBonusFrac > 0 ? ["altura", "bonusClasse"] : ["altura"]
        );
        spawnFloatingText(victim.x, groundY - 78, `QUEDA (${heightMeters}m) -${fallDamage}`, "#f97316", 20);
        if (juggBonusFrac > 0) {
            spawnFloatingText(victim.x, groundY - 102, `JUGGERNAUT +${Math.round(juggBonusFrac * 100)}%`, "#fde047", 12);
        }
        spawnBanner("IMPACTO NO SOLO!", "#f97316");

        if (victim.hp <= 0 && typeof DA.handleFighterKO === "function") {
            DA.handleFighterKO(victim);
        }
    }

    function updateFighterPhysics(f, target, isPlayer, dt, dirInput = null) {
        if (!f) return;
        const fl = CONFIG.FLIGHT;
        let velMult = typeof DA.getEffectiveVelMult === "function"
            ? DA.getEffectiveVelMult(f)
            : resolveClasse(f).vel;
        const isHuman = typeof DA.isFighterHumanControlled === "function"
            ? DA.isFighterHumanControlled(f)
            : (typeof DA.isPlayerHumanControlled === "function" ? DA.isPlayerHumanControlled() : true);
        const usePlayerInput = isPlayer && !dirInput && !gameState.matchOver && isHuman;
        const fighterSlot = (f.humanSlot === 1 || f.humanSlot === 2)
            ? f.humanSlot
            : (typeof DA.getFighterSlot === "function" ? DA.getFighterSlot(f) : (f === gameState.enemy ? 2 : 1));
        const activeDir = dirInput || (usePlayerInput && typeof DA.getDirectionalInput === "function"
            ? DA.getDirectionalInput(fighterSlot)
            : { x: 0, y: 0, active: false });

        if (activeDir && activeDir.active && target && typeof DA.isHumanSurvivalActive === "function" && DA.isHumanSurvivalActive(f, target)) {
            const dxToTarget = target.x - f.x;
            const dyToTarget = (target.y + (target.floatOffsetY || 0)) - (f.y + (f.floatOffsetY || 0));
            const distToTarget = Math.hypot(dxToTarget, dyToTarget) || 1;
            const dotAway = (activeDir.x * dxToTarget + activeDir.y * dyToTarget) / distToTarget;
            if (dotAway < -0.15) {
                const estilo = resolveEstiloRacial(f);
                velMult *= (estilo.instintoRecuoVelMult || 1.06);
            }
        }

        const maxFlightSpeed = fl.MAX_SPEED * velMult;
        const flightAccel = fl.ACCELERATION * velMult;
        const defendMaxSpeed = fl.DEFEND_MAX_SPEED * velMult;
        const defendAccel = fl.DEFEND_ACCEL * velMult;
        const dashSpeed = CONFIG.KI.DASH_SPEED * velMult;
        const dashAccel = CONFIG.KI.DASH_ACCEL * velMult;

        const minX = CONFIG.ARENA.WALL_MARGIN;
        const maxX = CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN;
        const minY = CONFIG.ARENA.CEILING_MARGIN;
        const maxY = CONFIG.ARENA.GROUND_Y - f.radius;

        // Sequência de Fusão: suspende gravidade, voo e colisão de arena enquanto desliza até o ponto médio
        if (f.fusionSequenceLock) {
            f.vx = 0;
            f.vy = 0;
            f.speed = 0;
            f.floatOffsetY = 0;
            f.tilt = 0;
            f.spinAngle = 0;
            return;
        }

        // Disputa de Poderes (BEAM_CLASH): pausa movimentação livre
        if (f.estado === ESTADOS.BEAM_CLASH) {
            f.vx = 0;
            f.vy = 0;
            f.speed = 0;
            f.floatOffsetY = 0;
            f.tilt = 0;
            f.spinAngle = 0;
            if (target) f.facing = target.x >= f.x ? 1 : -1;
            return;
        }

        // Queda física no K.O.: perde voo, cai com gravidade até o chão (y = 1220) e fica abatido
        if (f.knockedOut || f.estado === ESTADOS.KO) {
            f.floatOffsetY = 0;
            f.vy += 1550 * dt;
            f.vx *= Math.exp(-1.4 * dt);

            f.x += f.vx * dt;
            f.y += f.vy * dt;

            if (f.x < minX) {
                f.x = minX;
                f.vx = Math.abs(f.vx) * 0.45;
            } else if (f.x > maxX) {
                f.x = maxX;
                f.vx = -Math.abs(f.vx) * 0.45;
            }

            if (f.y < minY) {
                f.y = minY;
                f.vy = Math.max(0, f.vy);
            }

            if (f.y >= maxY) {
                f.y = maxY;
                if (Math.abs(f.vy) > 190) {
                    f.vy = -f.vy * 0.28;
                    f.vx *= 0.55;
                    spawnWallImpact(f.x, CONFIG.ARENA.GROUND_Y - 4, 0, -1, true);
                    spawnCrater(f.x, 0.9, 10.0);
                } else {
                    f.vy = 0;
                    f.vx *= Math.exp(-8.5 * dt);
                    if (Math.abs(f.vx) < 6) f.vx = 0;
                    const downedAngle = -f.facing * (Math.PI * 0.48);
                    f.tilt = lerp(f.tilt, 0, clamp(10 * dt, 0, 1));
                    f.spinAngle = lerp(f.spinAngle, downedAngle, clamp(9 * dt, 0, 1));
                }
            } else {
                f.spinAngle += (f.vx >= 0 ? 1 : -1) * 9 * dt;
            }

            f.speed = Math.hypot(f.vx, f.vy);
            return;
        }

        if (f.estado === ESTADOS.AGARRADO) {
            f.speed = 0;
            f.floatOffsetY = 0;
            return;
        }

        if (f.estado === ESTADOS.AGARRANDO) {
            f.vx *= Math.exp(-8 * dt);
            f.vy *= Math.exp(-8 * dt);
            f.x = clamp(f.x + f.vx * dt, minX, maxX);
            f.y = clamp(f.y + f.vy * dt, minY, maxY);
            f.speed = Math.hypot(f.vx, f.vy);
            f.floatOffsetY = 0;
            return;
        }

        // Queda de Arremesso / Combo de 10 Hits (CAINDO_ARREMESSO)
        if (f.estado === ESTADOS.CAINDO_ARREMESSO) {
            const estiloFall = resolveEstiloRacial(f);
            const airRecMult = estiloFall.quiqueElasticoRecMult || 1.0;
            f.fallTimer += dt;
            if (!f.canAirRecover && f.fallTimer >= CONFIG.QUEDA_ALTURA.tempoMinAirRecovery * airRecMult) {
                f.canAirRecover = true;
            }

            const grav = f.fallAttackerIsJuggernaut ? 1320 : 940;
            f.vy += grav * dt;
            f.vx *= Math.exp(-1.1 * dt);
            f.spinAngle += (f.vx >= 0 ? 1 : -1) * 16 * dt;
            f.floatOffsetY = 0;

            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.speed = Math.hypot(f.vx, f.vy);

            const wallBounce = estiloFall.quiqueElasticoRecMult ? Math.min(0.86, fl.KNOCKBACK_BOUNCE * 1.15) : fl.KNOCKBACK_BOUNCE;
            if (f.x < minX) {
                f.x = minX;
                f.vx = Math.abs(f.vx) * wallBounce;
                spawnWallImpact(minX, f.y, 1, 0, false);
                triggerMajinElasticBounce(f);
            } else if (f.x > maxX) {
                f.x = maxX;
                f.vx = -Math.abs(f.vx) * wallBounce;
                spawnWallImpact(maxX, f.y, -1, 0, false);
                triggerMajinElasticBounce(f);
            }

            if (f.y < minY) {
                f.y = minY;
                f.vy = Math.max(200, f.vy);
                if (estiloFall.quiqueElasticoRecMult) triggerMajinElasticBounce(f);
            }

            if (f.y + f.radius >= CONFIG.ARENA.GROUND_Y) {
                f.y = maxY;
                triggerHeightFallImpact(f);
            }
            return;
        }

        if (f.isSlamFalling) {
            f.vy += 920 * dt;
            f.spinAngle += (f.vx >= 0 ? 1 : -1) * 16 * dt;
        } else if (f.estado === ESTADOS.KNOCKBACK) {
            const drag = Math.exp(-fl.KNOCKBACK_DRAG * dt);
            f.vx *= drag;
            f.vy *= drag;
            f.spinAngle += (f.vx >= 0 ? 1 : -1) * 10 * dt;
        } else if (f.estado === ESTADOS.HITSTUN) {
            const drag = Math.exp(-fl.HITSTUN_DRAG * dt);
            f.vx *= drag;
            f.vy *= drag;
            f.spinAngle = lerp(f.spinAngle, 0, clamp(10 * dt, 0, 1));
        } else if (f.estado === ESTADOS.ATORDOADO) {
            if (f.petrificadoTimer > 0) {
                f.vx = 0;
                f.vy = 0;
                f.spinAngle = 0;
                f.tilt = 0;
            } else {
                const drag = Math.exp(-4.2 * dt);
                f.vx *= drag;
                f.vy *= drag;
                f.spinAngle = lerp(f.spinAngle, 0, clamp(8 * dt, 0, 1));
            }
        } else if (
            f.estado === ESTADOS.ATACANDO_U_CARGA ||
            f.estado === ESTADOS.ATACANDO_K_ELASTICO ||
            f.estado === ESTADOS.CARREGANDO_GENKI ||
            f.estado === ESTADOS.LANCANDO_GENKI ||
            f.estado === ESTADOS.PREPARANDO_I ||
            f.estado === ESTADOS.DISPARANDO_BEAM
        ) {
            const drag = Math.exp(-fl.HEAVY_CHARGE_DRAG * dt);
            f.vx *= drag;
            f.vy *= drag;
            f.spinAngle = lerp(f.spinAngle, 0, clamp(12 * dt, 0, 1));
            if (
                f.estado !== ESTADOS.DISPARANDO_BEAM &&
                f.estado !== ESTADOS.LANCANDO_GENKI &&
                f.estado !== ESTADOS.ATACANDO_K_ELASTICO &&
                target
            ) {
                f.facing = target.x >= f.x ? 1 : -1;
            }
        } else if (f.estado === ESTADOS.ATACANDO_U_GIRO) {
            const drag = Math.exp(-2.6 * dt);
            f.vx *= drag;
            f.vy *= drag;
            const cfgU = typeof DA.getPesadoUConfig === "function" ? DA.getPesadoUConfig(f) : null;
            if (cfgU && cfgU.noSpinBody) {
                f.spinAngle = lerp(f.spinAngle, 0, clamp(14 * dt, 0, 1));
            } else {
                f.spinAngle += f.facing * 28 * dt;
            }
        } else if (f.estado === ESTADOS.ATACANDO_J) {
            const drag = Math.exp(-6.5 * dt);
            f.vx *= drag;
            f.vy *= drag;
            f.spinAngle = lerp(f.spinAngle, 0, clamp(12 * dt, 0, 1));
        } else {
            f.spinAngle = lerp(f.spinAngle, 0, clamp(12 * dt, 0, 1));
            const dir = activeDir;

            if (f.estado === ESTADOS.CARREGANDO_KI) {
                const drag = Math.exp(-fl.CHARGE_DRAG * dt);
                f.vx *= drag;
                f.vy *= drag;
                if (Math.hypot(f.vx, f.vy) < 8) { f.vx = 0; f.vy = 0; }
                if (target) f.facing = target.x >= f.x ? 1 : -1;
            } else if (f.estado === ESTADOS.DASH) {
                let tx = dir.x;
                let ty = dir.y;
                if (!dir.active && target) {
                    const dx = target.x - f.x;
                    const dy = target.y - f.y;
                    const d = Math.hypot(dx, dy) || 1;
                    tx = dx / d;
                    ty = dy / d;
                }
                f.vx += tx * dashAccel * dt;
                f.vy += ty * dashAccel * dt;
                const spd = Math.hypot(f.vx, f.vy);
                if (spd > dashSpeed) {
                    const s = dashSpeed / spd;
                    f.vx *= s;
                    f.vy *= s;
                }
                if (Math.abs(tx) > 0.08) f.facing = tx > 0 ? 1 : -1;
            } else if (f.estado === ESTADOS.DEFENDENDO) {
                if (dir.active) {
                    f.vx += dir.x * defendAccel * dt;
                    f.vy += dir.y * defendAccel * dt;
                } else {
                    const drag = Math.exp(-fl.AIR_DRAG * 1.4 * dt);
                    f.vx *= drag;
                    f.vy *= drag;
                }
                const spd = Math.hypot(f.vx, f.vy);
                if (spd > defendMaxSpeed) {
                    const s = defendMaxSpeed / spd;
                    f.vx *= s;
                    f.vy *= s;
                }
                if (target) f.facing = target.x >= f.x ? 1 : -1;
            } else {
                if (dir.active) {
                    f.vx += dir.x * flightAccel * dt;
                    f.vy += dir.y * flightAccel * dt;
                    if (dir.x !== 0) f.facing = dir.x > 0 ? 1 : -1;
                } else {
                    const drag = Math.exp(-fl.AIR_DRAG * dt);
                    f.vx *= drag;
                    f.vy *= drag;
                    if (Math.hypot(f.vx, f.vy) < 8) { f.vx = 0; f.vy = 0; }
                }
                const spd = Math.hypot(f.vx, f.vy);
                if (spd > maxFlightSpeed) {
                    const s = maxFlightSpeed / spd;
                    f.vx *= s;
                    f.vy *= s;
                }
            }
        }

        f.speed = Math.hypot(f.vx, f.vy);
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        const isKB = f.estado === ESTADOS.KNOCKBACK;
        const estiloKB = resolveEstiloRacial(f);
        const isMajinElastic = Boolean(estiloKB.quiqueElasticoRecMult);
        const bounceCoeff = isMajinElastic ? Math.min(0.86, fl.KNOCKBACK_BOUNCE * 1.15) : fl.KNOCKBACK_BOUNCE;
        const bounceThresh = isMajinElastic ? 115 : 180;
        const groundBounceThresh = isMajinElastic ? 115 : 170;

        if (f.x < minX) {
            f.x = minX;
            if ((isKB || f.isSlamFalling) && Math.abs(f.vx) > bounceThresh) {
                f.vx = -f.vx * bounceCoeff;
                spawnWallImpact(minX, f.y, 1, 0, false);
                if (isKB) triggerMajinElasticBounce(f);
            } else {
                f.vx = Math.max(0, f.vx);
            }
        } else if (f.x > maxX) {
            f.x = maxX;
            if ((isKB || f.isSlamFalling) && Math.abs(f.vx) > bounceThresh) {
                f.vx = -f.vx * bounceCoeff;
                spawnWallImpact(maxX, f.y, -1, 0, false);
                if (isKB) triggerMajinElasticBounce(f);
            } else {
                f.vx = Math.min(0, f.vx);
            }
        }

        if (f.y < minY) {
            f.y = minY;
            if (isKB && Math.abs(f.vy) > bounceThresh) {
                f.vy = -f.vy * bounceCoeff;
                spawnWallImpact(f.x, minY, 0, 1, false);
                triggerMajinElasticBounce(f);
            } else {
                f.vy = Math.max(0, f.vy);
            }
        } else if (f.y > maxY) {
            f.y = maxY;
            if (f.isSlamFalling) {
                f.isSlamFalling = false;
                triggerHeightFallImpact(f);
            } else if (isKB && Math.abs(f.vy) > groundBounceThresh) {
                f.vy = -f.vy * bounceCoeff;
                spawnWallImpact(f.x, CONFIG.ARENA.GROUND_Y - 4, 0, -1, true);
                if (Math.abs(f.vy) > 220) spawnCrater(f.x, 0.72, CONFIG.HEAVY_U.CRATER_DURATION);
                triggerMajinElasticBounce(f);
            } else {
                f.vy = Math.min(0, f.vy);
            }
        }

        f.floatPhase += fl.IDLE_FLOAT_FREQ * dt;
        const allowFloat =
            f.estado === ESTADOS.LIVRE ||
            f.estado === ESTADOS.DEFENDENDO ||
            f.estado === ESTADOS.CARREGANDO_KI ||
            f.estado === ESTADOS.CARREGANDO_GENKI ||
            (f.estado === ESTADOS.ATORDOADO && !(f.petrificadoTimer > 0));
        const idleWeight = allowFloat ? clamp(1 - f.speed / 190, 0, 1) : 0;
        const groundProx = clamp((maxY - f.y) / 25, 0.2, 1);
        f.floatOffsetY = Math.sin(f.floatPhase) * fl.IDLE_FLOAT_AMP * idleWeight * groundProx;

        let targetTilt = 0;
        if (f.estado === ESTADOS.DASH) {
            targetTilt = clamp(f.vx / dashSpeed, -1, 1) * 0.62 + (f.vy / dashSpeed) * f.facing * 0.2;
        } else if (f.estado === ESTADOS.HITSTUN) {
            targetTilt = -f.facing * 0.36;
        } else if (f.estado === ESTADOS.ATORDOADO) {
            targetTilt = Math.sin(gameState.time * 6) * 0.16;
        } else if (f.estado === ESTADOS.LIVRE && f.speed > 20) {
            targetTilt = (f.vx / maxFlightSpeed) * fl.TILT_MAX + (f.vy / maxFlightSpeed) * f.facing * 0.12;
        }
        f.tilt = lerp(f.tilt, targetTilt, clamp(fl.TILT_SPEED * dt, 0, 1));
    }

    function computeFairDropPosition(p1, p2) {
        const minX = 140;
        const maxX = CONFIG.ARENA.WIDTH - 140;
        const minY = CONFIG.ARENA.CEILING_MARGIN + 70;
        const maxY = Math.min(1120, CONFIG.ARENA.GROUND_Y - 100);

        if (!p1 || !p2) {
            return {
                x: clamp(CONFIG.ARENA.WIDTH * 0.5, minX, maxX),
                y: clamp(680, minY, maxY)
            };
        }

        const p1y = p1.y + (p1.floatOffsetY || 0);
        const p2y = p2.y + (p2.floatOffsetY || 0);
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1y + p2y) * 0.5;

        const dx = p2.x - p1.x;
        const dy = p2y - p1y;
        const dist = Math.hypot(dx, dy);

        // Vetor unitário perpendicular à linha P1->P2 (mediatriz)
        let px = 0;
        let py = -1;
        if (dist >= 1) {
            px = -dy / dist;
            py = dx / dist;
        }

        let rawX = mx;
        let rawY = my;

        if (dist >= 320) {
            // Lutadores separados: spawna em M com deslocamento suave [-120, +120] na mediatriz
            const offset = (Math.random() * 2 - 1) * 120;
            rawX = mx + px * offset;
            rawY = my + py * offset;
        } else {
            // Lutadores colados: projeta 280..340 px na mediatriz priorizando espaço aberto / aéreo
            const projDist = 280 + Math.random() * 60;
            let bestScore = -Infinity;
            for (const sign of [1, -1]) {
                const candRawX = mx + px * sign * projDist;
                const candRawY = my + py * sign * projDist;
                const cx = clamp(candRawX, minX, maxX);
                const cy = clamp(candRawY, minY, maxY);

                const effectiveDist = Math.hypot(cx - mx, cy - my);
                const wallClearance = Math.min(cx - minX, maxX - cx, cy - minY, maxY - cy);
                const aerialBonus = (maxY - cy) * 0.25;
                const score = effectiveDist + wallClearance * 0.65 + aerialBonus;

                if (score > bestScore) {
                    bestScore = score;
                    rawX = cx;
                    rawY = cy;
                }
            }
        }

        return {
            x: clamp(rawX, minX, maxX),
            y: clamp(rawY, minY, maxY)
        };
    }

    function getEffectiveDragonBallRadius() {
        const cfg = CONFIG.DRAGON_BALLS || {};
        const baseR = cfg.raioFisica || 18;
        const isNamek = gameState.arenaId === "namekusei" || gameState.arenaId === "namekusei_chamas";
        const scale = isNamek ? (cfg.namekRadiusScale || 1.20) : 1.0;
        return baseR * scale;
    }

    function updateDbContainersPhysics(dt) {
        if (!gameState.dragonBallMode || !Array.isArray(gameState.dbContainers)) return;
        const grav = 760;
        for (const c of gameState.dbContainers) {
            if (!c || c.broken) continue;
            const r = c.radius || (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.containerRadius) || 28;
            const minX = CONFIG.ARENA.WALL_MARGIN + r;
            const maxX = CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN - r;
            const minY = CONFIG.ARENA.CEILING_MARGIN + r;
            const maxY = CONFIG.ARENA.GROUND_Y - r;

            c.vy = (c.vy || 0) + grav * dt;
            c.x = (c.x || 0) + (c.vx || 0) * dt;
            c.y = (c.y || 0) + (c.vy || 0) * dt;

            if (c.x < minX) {
                c.x = minX;
                c.vx = Math.abs(c.vx || 0) * 0.35;
            } else if (c.x > maxX) {
                c.x = maxX;
                c.vx = -Math.abs(c.vx || 0) * 0.35;
            }

            if (c.y < minY) {
                c.y = minY;
                c.vy = Math.abs(c.vy || 0) * 0.35;
            } else if (c.y >= maxY) {
                c.y = maxY;
                c.vy = 0;
                c.vx = (c.vx || 0) * Math.pow(0.84, dt * 60);
                if (Math.abs(c.vx) < 4) c.vx = 0;
            }
        }
    }

    function updateDragonBallPhysics(ball, dt) {
        if (!ball || ball.state !== "FREE") return;
        const cfg = CONFIG.DRAGON_BALLS || {};
        const r = getEffectiveDragonBallRadius();
        const grav = cfg.gravidade !== undefined ? cfg.gravidade : 520;
        const dragAr = cfg.dragAr !== undefined ? cfg.dragAr : 0.985;
        const quique = cfg.quiqueFator !== undefined ? cfg.quiqueFator : 0.72;

        const minX = CONFIG.ARENA.WALL_MARGIN + r;
        const maxX = CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN - r;
        const minY = CONFIG.ARENA.CEILING_MARGIN + r;
        const maxY = CONFIG.ARENA.GROUND_Y - r;

        ball.vy += grav * dt;
        const damp = Math.pow(dragAr, dt * 60);
        ball.vx *= damp;
        ball.vy *= damp;

        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x < minX) {
            ball.x = minX;
            ball.vx = Math.abs(ball.vx) * quique;
        } else if (ball.x > maxX) {
            ball.x = maxX;
            ball.vx = -Math.abs(ball.vx) * quique;
        }

        if (ball.y < minY) {
            ball.y = minY;
            ball.vy = Math.abs(ball.vy) * quique;
        } else if (ball.y > maxY) {
            ball.y = maxY;
            if (Math.abs(ball.vy) > 45) {
                ball.vy = -Math.abs(ball.vy) * quique;
                ball.vx *= 0.88;
            } else {
                ball.vy = 0;
                ball.vx *= Math.pow(0.92, dt * 60);
                if (Math.abs(ball.vx) < 6) ball.vx = 0;
            }
        }
    }

    function applyShockwaveToDragonBalls(cx, cy, radius, force = 620) {
        if (!gameState.dragonBallMode || !Array.isArray(gameState.dragonBalls)) return 0;
        if (gameState.shenlongSequence && gameState.shenlongSequence.active) return 0;
        if (gameState.dbWishState && gameState.dbWishState.active) return 0;
        const ballRadius = getEffectiveDragonBallRadius();
        const effectiveR = Math.max(1, (radius || 0) + ballRadius);
        const baseForce = Number(force) > 0 ? Number(force) : 620;
        let pushed = 0;

        for (const ball of gameState.dragonBalls) {
            if (!ball || ball.state !== "FREE") continue;
            const dx = ball.x - cx;
            const dy = ball.y - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > effectiveR) continue;

            const falloff = clamp(1 - (dist / effectiveR) * 0.45, 0.55, 1.0);
            let nx = 0;
            let ny = -1;
            if (dist > 1) {
                nx = dx / dist;
                ny = dy / dist;
            } else {
                const ang = ((ball.stars || 1) * 1.1) % (Math.PI * 2);
                nx = Math.cos(ang);
                ny = Math.sin(ang) * 0.5 - 0.5;
                const mag = Math.hypot(nx, ny) || 1;
                nx /= mag;
                ny /= mag;
            }

            const upLift = Math.min(260, 120 + baseForce * 0.16);
            ball.vx += nx * baseForce * falloff;
            ball.vy += ny * baseForce * falloff - upLift;

            const maxSpd = 1450;
            const curSpd = Math.hypot(ball.vx, ball.vy);
            if (curSpd > maxSpd) {
                const s = maxSpd / curSpd;
                ball.vx *= s;
                ball.vy *= s;
            }

            spawnImpactSparks(ball.x, ball.y, "#fde047", 10);
            spawnShockwave(ball.x, ball.y, 6, 44, "#f59e0b", 0.16);
            if ((ball.rebateSfxCooldown || 0) <= 0) {
                ball.rebateSfxCooldown = 0.18;
                if (typeof DA.playSfx === "function") DA.playSfx("esfera_rebate");
            }
            pushed += 1;
        }
        return pushed;
    }

    function applyAllySeparation(dt) {
        const living = typeof DA.getLivingFighters === "function" ? DA.getLivingFighters() : [];
        if (living.length < 2) return;
        const minDist = 42;
        const minX = CONFIG.ARENA.WALL_MARGIN;
        const maxX = CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN;
        const minY = CONFIG.ARENA.CEILING_MARGIN;
        const smooth = clamp(10 * dt, 0, 1);

        for (let i = 0; i < living.length; i++) {
            const a = living[i];
            if (!a || a.fusionSequenceLock || a.estado === ESTADOS.AGARRADO || a.estado === ESTADOS.AGARRANDO || a.estado === ESTADOS.BEAM_CLASH) continue;
            for (let j = i + 1; j < living.length; j++) {
                const b = living[j];
                if (!b || b.fusionSequenceLock || b.team !== a.team) continue;
                if (b.estado === ESTADOS.AGARRADO || b.estado === ESTADOS.AGARRANDO || b.estado === ESTADOS.BEAM_CLASH) continue;

                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                if (dist >= minDist) continue;

                let nx = 1;
                let ny = 0;
                if (dist > 0.01) {
                    nx = dx / dist;
                    ny = dy / dist;
                } else if ((a.slotId || "") > (b.slotId || "")) {
                    nx = -1;
                }

                const overlap = minDist - dist;
                const push = overlap * 0.5 * smooth;
                const maxYA = CONFIG.ARENA.GROUND_Y - (a.radius || 34);
                const maxYB = CONFIG.ARENA.GROUND_Y - (b.radius || 34);

                a.x = clamp(a.x - nx * push, minX, maxX);
                a.y = clamp(a.y - ny * push, minY, maxYA);
                b.x = clamp(b.x + nx * push, minX, maxX);
                b.y = clamp(b.y + ny * push, minY, maxYB);
            }
        }
    }

    Object.assign(DA, {
        launchFighterToGround,
        attemptAirRecovery,
        triggerHeightFallImpact,
        updateFighterPhysics,
        applyAllySeparation,
        updateDragonBallPhysics,
        updateDbContainersPhysics,
        getEffectiveDragonBallRadius,
        applyShockwaveToDragonBalls,
        computeFairDropPosition
    });
})();
