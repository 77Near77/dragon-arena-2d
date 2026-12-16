(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});
    const {
        ESTADOS,
        HABILIDADES,
        CONFIG,
        gameState,
        clamp,
        pointToSegmentDist
    } = DA;

    const DECISION_INTERVAL = {
        1: 0.45, // Fácil
        2: 0.22, // Médio
        3: 0.10  // Difícil
    };

    const GRAB_REACTION_DELAY = {
        1: 0.32, // Fácil
        2: 0.22, // Médio
        3: 0.14  // Difícil
    };

    const MAJIN_ELASTIC_EXTRA_COOLDOWN = 0.35;

    const AIR_RECOVERY_CHANCE = {
        1: 0.20, // Fácil: 20%
        2: 0.55, // Médio: 55%
        3: 0.85  // Difícil: 85%
    };

    const BEAM_COUNTER_DIFF_MULT = {
        1: 0.70, // Fácil
        2: 1.00, // Médio
        3: 1.15  // Difícil
    };

    // Duração curta da guarda por classe (0.28s a 0.50s)
    const GUARD_DURATION_BY_CLASS = {
        duelista: { min: 0.35, max: 0.44 },
        guerreiro: { min: 0.40, max: 0.50 },
        mago: { min: 0.38, max: 0.48 },
        juggernaut: { min: 0.32, max: 0.44 },
        tatico: { min: 0.28, max: 0.40 }
    };

    function createAIState() {
        return {
            decisionTimer: 0,
            moveDir: { x: 0, y: 0, active: false },
            moveTimer: 0,
            dashTimer: 0,
            elasticKExtraCooldown: 0,
            airRecoveryRolled: false,
            beamCounterRolled: false,
            chargingGenki: false,
            genkiChargeElapsed: 0,
            genkiTargetCharge: 0.75,
            chaosPhase: "pressure",
            chaosTimer: 2.8,
            lastSeenCloneId: null,
            baitedClone: null,
            baitTimer: 0,
            taticoCounterWindow: 0,
            reactiveOCooldown: 0,
            fusionDecisionCooldown: 0,
            targetSwitchCooldown: 0,
            lastGuardBlocks: 0,
            lastGuardParries: 0,
            lastGuardDeflects: 0,
            aiContainerPerception: Object.create(null),
            grabRangeElapsed: 0,
            comboBreathTimer: 0,
            wasInCombo4: false,
            comboBreakerRolled: false,
            storyAggroMult: 1.0
        };
    }

    function tryAIAerialGrab(fighter, target, aiState, diff) {
        if (!fighter || !target || !aiState || typeof DA.attemptAerialGrab !== "function") return false;
        const reqDelay = GRAB_REACTION_DELAY[diff] !== undefined ? GRAB_REACTION_DELAY[diff] : 0.22;
        if ((aiState.grabRangeElapsed || 0) < reqDelay) return false;
        aiState.grabRangeElapsed = 0;
        DA.attemptAerialGrab(fighter, target);
        return true;
    }

    function resolveStoryStaircaseProfile(fighter, baseDiff) {
        if (!fighter || fighter.team !== "B" || !gameState.story || !gameState.story.active) {
            return { diff: baseDiff, aggroMult: 1.0, decisionIntervalMult: 1.0 };
        }
        const saga = typeof DA.getStorySaga === "function" ? DA.getStorySaga(gameState.story.sagaId) : null;
        const totalEps = (saga && Array.isArray(saga.episodios) && saga.episodios.length) ? saga.episodios.length : 1;
        const epIndex = clamp(Number(gameState.story.episodeIndex) || 0, 0, Math.max(0, totalEps - 1));
        const progress = totalEps > 1 ? (epIndex / (totalEps - 1)) : 1;
        const storyDiffSel = gameState.story.storyDifficulty || "RECOMENDADO";
        const effectiveDiff = storyDiffSel === "RECOMENDADO"
            ? (progress < 0.30 ? 1 : ((progress >= 0.78 || epIndex === totalEps - 1) ? 3 : 2))
            : baseDiff;
        const aggroMult = 0.84 + 0.24 * progress;
        const decisionIntervalMult = 1.18 - 0.26 * progress;
        return { diff: effectiveDiff, aggroMult, decisionIntervalMult };
    }

    function getAIState(fighter) {
        if (!fighter.aiState) {
            fighter.aiState = createAIState();
        }
        return fighter.aiState;
    }

    function isAITracerEnabled() {
        return Boolean(window.DA && window.DA.debugOverlay && window.DA.debugOverlay.aiTracer === true);
    }

    function resolveAITacticalState(fighter, aiState) {
        const mood = (fighter && fighter.humorCombate) || "NEUTRO";
        if (!fighter) return mood;
        if (fighter === gameState.enemy && (gameState.selectedMode === "TREINO" || gameState.gameMode === "TREINO")) {
            return "TREINO";
        }
        if (fighter.knockedOut || fighter.estado === ESTADOS.KO) return "KO";
        if (fighter.estado === ESTADOS.HITSTUN) return "HITSTUN";
        if (fighter.estado === ESTADOS.CAINDO_ARREMESSO) return "CAINDO";
        if (fighter.estado === ESTADOS.DEFENDENDO) return "DEFENDENDO";
        if (aiState && aiState.chargingGenki) return "CARREGANDO_ULTIMATE";
        if (fighter.aiChargingKi) return "CARREGANDO_KI";
        if ((fighter.taticoParryBuffTimer || 0) > 0 || (aiState && (aiState.taticoCounterWindow || 0) > 0)) {
            return "CONTRA_ATAQUE (" + mood + ")";
        }
        if (fighter.raca && fighter.raca.id === "majin" && mood === "CAOTICO" && aiState) {
            return "CAOTICO:" + (aiState.chaosPhase || "pressure");
        }
        return mood;
    }

    function recordAIDebug(fighter, target, aiState, state, action, reason, distOverride) {
        if (!isAITracerEnabled() || !fighter) return;
        const dbg = fighter.aiDebug || (fighter.aiDebug = {
            state: "",
            action: "",
            reason: "",
            reactionDelayMs: 0,
            distance: 0,
            kiPct: 0,
            guardPct: 0,
            recentLog: []
        });
        const distVal = distOverride !== undefined
            ? Math.round(distOverride)
            : (target ? Math.round(Math.hypot(target.x - fighter.x, (target.y + (target.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0)))) : 0);
        const kiPct = fighter.kiMax > 0 ? Math.round(clamp((fighter.ki / fighter.kiMax) * 100, 0, 100)) : 0;
        const guardPct = fighter.defesaMax > 0 ? Math.round(clamp((fighter.defesa / fighter.defesaMax) * 100, 0, 100)) : 0;
        const reactionDelayMs = aiState ? Math.max(0, Math.round((aiState.decisionTimer || 0) * 1000)) : 0;

        dbg.state = state;
        dbg.action = action;
        dbg.reason = reason;
        dbg.reactionDelayMs = reactionDelayMs;
        dbg.distance = distVal;
        dbg.kiPct = kiPct;
        dbg.guardPct = guardPct;

        const log = dbg.recentLog;
        const last = log.length > 0 ? log[log.length - 1] : null;
        if (!last || last.state !== state || last.action !== action || last.reason !== reason) {
            log.push({
                time: Number((gameState.time || 0).toFixed(2)),
                state,
                action,
                reason,
                distance: distVal
            });
            if (log.length > 20) {
                log.shift();
            }
        }
    }

    function refreshAIDebugScalars(fighter, target, aiState, distOverride) {
        if (!isAITracerEnabled() || !fighter) return;
        const state = resolveAITacticalState(fighter, aiState);
        const dbg = fighter.aiDebug;
        if (!dbg) {
            const initAction = fighter.aiChargingKi ? "CHARGE_KI" : ((aiState && aiState.moveDir && aiState.moveDir.active) ? "MOVE" : "IDLE");
            recordAIDebug(fighter, target, aiState, state, initAction, "aguardando próximo ciclo de decisão", distOverride);
            return;
        }
        recordAIDebug(fighter, target, aiState, state, dbg.action, dbg.reason, distOverride);
    }

    function recordSkillODebug(fighter, target, aiState, dist, reactiveThreat) {
        if (!isAITracerEnabled()) return;
        const cfg = typeof DA.getSkillOConfig === "function" ? DA.getSkillOConfig(fighter) : null;
        const tipo = cfg ? (cfg.tipo || "recurso") : "recurso";
        const isTransform = tipo === "transformacao" || tipo === "transformacao_ramificada";
        const action = isTransform ? "TRANSFORM_O" : "SKILL_O";
        const label = cfg ? (cfg.subtipo || cfg.nome || tipo) : "recurso_O";
        const reason = reactiveThreat
            ? ("reação [O] (" + label + ") contra " + reactiveThreat.kind)
            : (isTransform ? ("transformação [O]: " + label) : ("ativando recurso [O]: " + label));
        recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), action, reason, dist);
    }

    function resetAIRuntime(fighter = null) {
        const defaultList = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.player, gameState.enemy];
        const targets = fighter ? [fighter] : defaultList;
        for (const f of targets) {
            if (!f) continue;
            f.aiState = createAIState();
            f.aiChargingKi = false;
            f.aiTeleportCooldown = 0;
            f.aiGuardDuration = 0;
            f.aiGuardCooldown = 0;
            f.aiDirInput = f.aiState.moveDir;
            if (f.aiDebug) f.aiDebug = null;
        }
    }

    function getAITeleportLockDuration(fighter, diff) {
        const isDuelista = fighter && fighter.classe && fighter.classe.id === "duelista";
        const baseLock = isDuelista ? 1.15 : 1.65;
        const diffMult = diff === 1 ? 1.25 : (diff === 3 ? 0.90 : 1.0);
        return baseLock * diffMult;
    }

    function canAITeleport(fighter) {
        if (!fighter) return false;
        if (fighter.teleportCooldown > 0) return false;
        if ((fighter.aiTeleportCooldown || 0) > 0) return false;
        const costL = DA.getTeleportCost ? DA.getTeleportCost(fighter) : CONFIG.combate.custoTeleporte;
        return fighter.ki >= costL;
    }

    function executeAITeleport(fighter, target, dir, diff) {
        if (!canAITeleport(fighter)) return false;
        DA.attemptTeleport(fighter, target, dir);
        if (fighter.teleportCooldown > 0) {
            fighter.aiTeleportCooldown = getAITeleportLockDuration(fighter, diff);
            return true;
        }
        return false;
    }

    function canAIUseSkillK(fighter, aiState) {
        if (!fighter || fighter.kiBlastCooldown > 0) return false;
        if (fighter.raca && fighter.raca.tipoK === "elastico" && aiState.elasticKExtraCooldown > 0) {
            return false;
        }
        return true;
    }

    function getPerfil(fighter) {
        if (typeof DA.getCharacterProfile === "function") {
            return DA.getCharacterProfile(fighter);
        }
        return { iaPreferencia: {} };
    }

    function updateCombatMood(fighter, target = null, dt = 0) {
        if (!fighter || !fighter.raca) return "NEUTRO";
        const racaId = fighter.raca.id;
        const hpRatio = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;
        const opp = target || (typeof DA.getOpponent === "function" ? DA.getOpponent(fighter) : null);
        const oppTransformed = Boolean(opp && ((opp.formaIndex || 0) > 0 || opp.colosso === true));

        let nextMood = "NEUTRO";

        if (racaId === "saiyajin") {
            if (hpRatio < 0.50 || oppTransformed) {
                nextMood = "FURIOSO";
            }
        } else if (racaId === "humano") {
            if (oppTransformed || hpRatio < 0.40) {
                nextMood = "CAUTELOSO";
            }
        } else if (racaId === "freeza") {
            if (hpRatio > 0.50) {
                nextMood = "ARROGANTE";
            } else if (hpRatio < 0.35) {
                nextMood = "FURIOSO";
            }
        } else if (racaId === "namekuseijin") {
            nextMood = "DISCIPLINADO";
        } else if (racaId === "majin") {
            nextMood = "CAOTICO";
            const aiState = getAIState(fighter);
            if (dt > 0) {
                aiState.chaosTimer = (aiState.chaosTimer || 0) - dt;
                if (aiState.chaosTimer <= 0) {
                    aiState.chaosPhase = aiState.chaosPhase === "pressure" ? "trickster" : "pressure";
                    aiState.chaosTimer = 2.5 + Math.random() * 1.5;
                }
            }
        } else if (racaId === "androide") {
            nextMood = "EFICIENTE";
        } else if (racaId === "demonio") {
            const oppGuardRatio = (opp && opp.defesaMax > 0) ? (opp.defesa / opp.defesaMax) : 1;
            if (opp && (oppGuardRatio < 0.50 || (opp.corrupcaoTimer || 0) > 0)) {
                nextMood = "PREDADOR";
            }
        } else if (racaId === "shin_jin") {
            nextMood = "SERENO";
        } else if (racaId === "hakaishin") {
            nextMood = "SOBERANO";
        } else if (racaId === "anjo") {
            nextMood = "ANGELICAL";
        } else if (racaId === "tsufurujin") {
            nextMood = "VINGATIVO";
        } else if (racaId === "mutante_galactico") {
            const hasAlly = typeof DA.getAlliesOf === "function" && DA.getAlliesOf(fighter).some((a) => a && !a.knockedOut && a.estado !== ESTADOS.KO);
            nextMood = hasAlly ? "ESQUADRAO" : "EXIBICIONISTA";
        } else if (racaId === "dragao_maligno") {
            nextMood = (target && (target.negativeEnergyTimer || 0) <= 0) ? "OPRESSOR" : "IMPLACAVEL";
        }

        fighter.humorCombate = nextMood;
        return nextMood;
    }

    function getMoodModifiers(fighter, target) {
        const mood = fighter ? (fighter.humorCombate || "NEUTRO") : "NEUTRO";
        const racaId = (fighter && fighter.raca) ? fighter.raca.id : "";
        const mods = {
            mood,
            meleeBias: 1.0,
            kiBias: 1.0,
            beamBias: 1.0,
            ultBias: 1.0,
            heavyBias: 1.0,
            guardBias: 1.0,
            parryBonus: 0,
            distMinMult: 1.0,
            distMaxMult: 1.0,
            dashBonus: 0,
            teleportBonus: 0,
            clashBonus: 0,
            disallowRetreatCharge: false,
            forbidClashWithoutAdvantage: false,
            disciplineKiHold: false
        };

        if (racaId === "saiyajin" && mood === "FURIOSO") {
            mods.meleeBias = 1.26;
            mods.guardBias = 0.65;
            mods.dashBonus = 0.25;
            mods.clashBonus = 0.30;
            mods.distMinMult = 0.78;
            mods.distMaxMult = 0.82;
            mods.disallowRetreatCharge = true;
        } else if (racaId === "humano" && mood === "CAUTELOSO") {
            mods.distMinMult = 1.25;
            mods.distMaxMult = 1.25;
            mods.meleeBias = 0.72;
            mods.guardBias = 1.30;
            mods.parryBonus = 0.24;
            mods.teleportBonus = 0.22;
            mods.beamBias = 1.18;
        } else if (racaId === "freeza") {
            if (mood === "ARROGANTE") {
                mods.distMinMult = 1.30;
                mods.distMaxMult = 1.25;
                mods.kiBias = 1.35;
                mods.guardBias = 0.60;
                mods.meleeBias = 0.75;
            } else if (mood === "FURIOSO") {
                mods.distMinMult = 0.68;
                mods.distMaxMult = 0.75;
                mods.meleeBias = 1.28;
                mods.beamBias = 1.28;
                mods.ultBias = 1.38;
                mods.dashBonus = 0.18;
            }
        } else if (racaId === "namekuseijin" && mood === "DISCIPLINADO") {
            mods.kiBias = 0.58;
            mods.beamBias = 1.32;
            mods.heavyBias = 1.26;
            mods.disciplineKiHold = true;
        } else if (racaId === "majin" && mood === "CAOTICO") {
            const aiState = getAIState(fighter);
            if (aiState.chaosPhase === "pressure") {
                mods.distMinMult = 0.65;
                mods.distMaxMult = 0.70;
                mods.meleeBias = 1.32;
                mods.heavyBias = 1.22;
                mods.dashBonus = 0.20;
            } else {
                mods.kiBias = 1.45;
                mods.teleportBonus = 0.24;
                mods.distMinMult = 1.15;
                mods.distMaxMult = 1.15;
            }
        } else if (racaId === "androide" && mood === "EFICIENTE") {
            mods.meleeBias = 1.14;
            mods.kiBias = 1.16;
            mods.distMaxMult = 0.88;
            mods.disallowRetreatCharge = true;
            mods.forbidClashWithoutAdvantage = true;
        } else if (racaId === "demonio" && mood === "PREDADOR") {
            mods.meleeBias = 1.28;
            mods.heavyBias = 1.36;
            mods.kiBias = 1.24;
            mods.distMinMult = 0.75;
            mods.distMaxMult = 0.80;
            mods.dashBonus = 0.16;
        } else if (racaId === "shin_jin" && mood === "SERENO") {
            mods.distMinMult = 1.15;
            mods.distMaxMult = 1.18;
            mods.guardBias = 1.24;
            mods.parryBonus = 0.20;
            mods.teleportBonus = 0.14;
            mods.beamBias = 1.16;
            mods.meleeBias = 0.90;
        } else if (racaId === "hakaishin" && mood === "SOBERANO") {
            mods.meleeBias = 1.18;
            mods.heavyBias = 1.26;
            mods.beamBias = 1.24;
            mods.ultBias = 1.18;
            mods.distMinMult = 0.85;
            mods.distMaxMult = 0.90;
            mods.dashBonus = 0.14;
        } else if (racaId === "anjo" && mood === "ANGELICAL") {
            mods.distMinMult = 1.18;
            mods.distMaxMult = 1.22;
            mods.guardBias = 1.26;
            mods.parryBonus = 0.24;
            mods.teleportBonus = 0.20;
            mods.beamBias = 1.18;
            mods.meleeBias = 0.94;
        } else if (racaId === "tsufurujin" && mood === "VINGATIVO") {
            const vsSaiyan = Boolean(target && target.raca && target.raca.id === "saiyajin");
            mods.meleeBias = vsSaiyan ? 1.32 : 1.24;
            mods.heavyBias = vsSaiyan ? 1.34 : 1.26;
            mods.beamBias = 1.20;
            mods.kiBias = 1.15;
            mods.distMinMult = 0.78;
            mods.distMaxMult = 0.84;
            mods.dashBonus = vsSaiyan ? 0.24 : 0.16;
        } else if (racaId === "mutante_galactico") {
            const isSquad = mood === "ESQUADRAO";
            mods.meleeBias = isSquad ? 1.18 : 1.12;
            mods.beamBias = isSquad ? 1.20 : 1.15;
            mods.heavyBias = 1.14;
            mods.teleportBonus = isSquad ? 0.16 : 0.12;
            mods.dashBonus = 0.14;
            mods.distMinMult = isSquad ? 0.90 : 0.96;
            mods.distMaxMult = isSquad ? 0.94 : 1.02;
        } else if (racaId === "dragao_maligno") {
            const targetNeedsNeg = Boolean(target && (target.negativeEnergyTimer || 0) <= 0.3);
            mods.heavyBias = targetNeedsNeg ? 1.32 : 1.18;
            mods.beamBias = targetNeedsNeg ? 1.26 : 1.16;
            mods.ultBias = 1.20;
            mods.meleeBias = 1.16;
            mods.dashBonus = 0.14;
            mods.distMinMult = 0.88;
            mods.distMaxMult = 0.94;
        }

        return mods;
    }

    function resolveAITargetWithZanzokenBait(fighter, realTarget, aiState, diff, dt) {
        if (!realTarget) return realTarget;
        const clones = Array.isArray(gameState.zanzokenClones) ? gameState.zanzokenClones : [];
        const activeClone = clones.find((cl) => cl && cl.owner === realTarget && cl.life > 0) || null;

        if (activeClone && activeClone.id !== aiState.lastSeenCloneId) {
            aiState.lastSeenCloneId = activeClone.id;
            const baitChance = diff === 1 ? 0.85 : (diff === 2 ? 0.58 : 0.25);
            if (Math.random() < baitChance) {
                aiState.baitedClone = activeClone;
                aiState.baitTimer = diff === 1 ? 0.42 : (diff === 2 ? 0.28 : 0.14);
            }
        }

        if (aiState.baitTimer > 0) {
            aiState.baitTimer = Math.max(0, aiState.baitTimer - dt);
            const cl = aiState.baitedClone;
            if (cl && cl.life > 0 && clones.includes(cl)) {
                return {
                    ...realTarget,
                    x: cl.x,
                    y: cl.y,
                    floatOffsetY: 0,
                    facing: cl.facing
                };
            }
            aiState.baitTimer = 0;
            aiState.baitedClone = null;
        }

        return realTarget;
    }

    function executeAISkillK(fighter, target, dir, aiState) {
        DA.triggerSkillK(fighter, target, dir);
        if (fighter && fighter.raca && fighter.raca.tipoK === "elastico") {
            const perfil = getPerfil(fighter);
            aiState.elasticKExtraCooldown = MAJIN_ELASTIC_EXTRA_COOLDOWN * (perfil.elasticoCooldownMult || 1.0);
        }
    }

    function getSkillEspecial(fighter) {
        if (typeof DA.getEspecialSkill === "function") return DA.getEspecialSkill(fighter);
        if (HABILIDADES && fighter && fighter.especialId && HABILIDADES[fighter.especialId]) {
            return HABILIDADES[fighter.especialId];
        }
        return { nome: "KAMEHAMEHA", tipo: "feixe", custoKi: CONFIG.combate.custoKamehameha, corAura: "#38bdf8" };
    }

    function getSkillUltimate(fighter) {
        if (typeof DA.getUltimateSkill === "function") return DA.getUltimateSkill(fighter);
        if (HABILIDADES && fighter && fighter.ultimateId && HABILIDADES[fighter.ultimateId]) {
            return HABILIDADES[fighter.ultimateId];
        }
        return {
            nome: "GENKI DAMA",
            tipo: "esfera",
            custoKi: CONFIG.combate.kiMinimoGenkiDama,
            tempoCargaMax: CONFIG.ESPECIAL_I.GENKI_MAX_CHARGE,
            corAura: "#38bdf8"
        };
    }

    // --- RITMO DEFENSIVO FLUIDO (v8.5b) ---
    function getGuardRatio(fighter) {
        if (!fighter || !fighter.defesaMax) return 0;
        return fighter.defesa / fighter.defesaMax;
    }

    function canAIGuard(fighter) {
        if (!fighter || fighter.defesaExausta) return false;
        if ((fighter.aiGuardCooldown || 0) > 0) return false;
        if (getGuardRatio(fighter) < 0.35) return false;
        return true;
    }

    function getAIGuardDuration(fighter) {
        const clsId = (fighter && fighter.classe) ? fighter.classe.id : "guerreiro";
        const range = GUARD_DURATION_BY_CLASS[clsId] || GUARD_DURATION_BY_CLASS.guerreiro;
        return range.min + Math.random() * (range.max - range.min);
    }

    function startAIGuard(fighter, target, useParry = false) {
        if (!canAIGuard(fighter)) return false;
        const aiState = getAIState(fighter);
        if (fighter.stats) {
            aiState.lastGuardBlocks = fighter.stats.bloqueios || 0;
            aiState.lastGuardParries = fighter.stats.parries || 0;
            aiState.lastGuardDeflects = fighter.stats.deflects || 0;
        }
        if (useParry && fighter.parryCooldown <= 0) {
            const cdParry = fighter.classe ? fighter.classe.cdParry : 1.0;
            fighter.parryTimer = typeof DA.getParryWindow === "function" ? DA.getParryWindow(fighter) : CONFIG.parryJanela;
            fighter.parryCooldown = typeof DA.getParryCooldown === "function" ? DA.getParryCooldown(fighter) : (CONFIG.parryCooldown * cdParry);
            DA.spawnShockwave(fighter.x + fighter.facing * 26, fighter.y + fighter.floatOffsetY, 12, 58, "#fde047", 0.16);
        }
        fighter.estado = ESTADOS.DEFENDENDO;
        fighter.aiChargingKi = false;
        fighter.aiGuardDuration = getAIGuardDuration(fighter);
        if (target) fighter.facing = target.x >= fighter.x ? 1 : -1;
        return true;
    }

    function releaseAIGuardAndAct(fighter, target, diff, aiState, forceTaticoCounter = false) {
        fighter.estado = ESTADOS.LIVRE;
        fighter.parryTimer = 0;
        fighter.guardHoldTime = 0;
        fighter.aiGuardDuration = 0;
        fighter.aiGuardCooldown = 0.60 + Math.random() * 0.50; // 0.6s a 1.1s

        if (!target || target.knockedOut) return;

        const clsId = fighter.classe ? fighter.classe.id : "guerreiro";
        const dx = target.x - fighter.x;
        const dy = (target.y + target.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const dirToTarget = { x: nx, y: ny, active: true };

        // Tático: janela imediata de contra-ataque agressivo após bloqueio, Parry Perfeito ou Deflect
        if (clsId === "tatico" && (forceTaticoCounter || (fighter.taticoParryBuffTimer || 0) > 0)) {
            aiState.taticoCounterWindow = Math.max(aiState.taticoCounterWindow || 0, 0.55);
            const meleeReach = fighter.colosso ? 185 : (target && target.colosso ? 165 : 150);
            const grabReach = typeof DA.getGrabReach === "function"
                ? DA.getGrabReach(fighter)
                : (CONFIG.HEAVY_U.GRAB_RANGE * (fighter.escalaFisica || 1.0));
            const spinRange = 175 + (fighter.colosso ? 48 : 0) + (target.colosso ? 26 : 0);
            const costU = DA.getKiCost ? DA.getKiCost(fighter, CONFIG.HEAVY_U.COST) : CONFIG.HEAVY_U.COST;
            const espSkill = getSkillEspecial(fighter);
            const costBeam = DA.getKiCost ? DA.getKiCost(fighter, espSkill.custoKi) : espSkill.custoKi;

            // 1. Especial I imediato em média/curta distância para capitalizar o bônus +25%
            const canUseEspCounter = espSkill && fighter.cooldownI <= 0 && fighter.ki >= costBeam && (
                (espSkill.tipo === "explosao_area" && dist <= (espSkill.raioMax || 230)) ||
                (espSkill.tipo !== "explosao_area" && dist >= 120 && dist <= 860)
            );
            if (canUseEspCounter && (dist > meleeReach || Math.random() < (diff === 3 ? 0.45 : 0.30))) {
                DA.startKamehameha(fighter, target);
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_SPECIAL_I", "contra-ataque Tático [I]: " + espSkill.nome, dist);
                }
                return;
            }
            // 2. Pesado U se o oponente estiver perto ou defendendo
            if (dist <= Math.max(spinRange, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU &&
                (target.estado === ESTADOS.DEFENDENDO || Math.random() < (diff === 3 ? 0.42 : 0.28))) {
                if (!target.colosso && dist <= grabReach && (target.estado === ESTADOS.DEFENDENDO || Math.random() < 0.55) &&
                    tryAIAerialGrab(fighter, target, aiState, diff)) {
                    if (isAITracerEnabled()) {
                        recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_GRAB_U", "contra-ataque Tático: agarrão [U]", dist);
                    }
                    return;
                }
                fighter.heavyChargeRatio = diff === 3 ? 0.45 : 0.30;
                DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_HEAVY_U", "contra-ataque Tático: pesado [U]", dist);
                }
                return;
            }
            // 3. Combo J imediato em alcance corpo a corpo
            if (dist <= meleeReach) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_MELEE_J", "contra-ataque Tático: combo [J]", dist);
                }
                return;
            }
            // 4. Encurta distância com Dragon Dash se tiver o bônus +25% pós-Parry ativo
            if ((fighter.taticoParryBuffTimer || 0) > 0 && dist <= 460 && fighter.ki >= 18) {
                fighter.estado = ESTADOS.DASH;
                aiState.dashTimer = diff === 3 ? 0.30 : 0.22;
                aiState.moveDir.x = nx;
                aiState.moveDir.y = ny;
                aiState.moveDir.active = true;
                aiState.moveTimer = 0.28;
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_DASH", "Dragon Dash pós-Parry Tático", dist);
                }
                return;
            }
        }

        // Se a guarda caiu abaixo de 35% sob pressão, prioriza teleporte/esquiva
        if (getGuardRatio(fighter) < 0.35 && canAITeleport(fighter) && Math.random() < (diff === 3 ? 0.70 : 0.45)) {
            const perpSign = (fighter.y < CONFIG.ARENA.GROUND_Y * 0.55) ? 1 : -1;
            if (executeAITeleport(fighter, target, { x: -nx * 0.6, y: perpSign * 0.8, active: true }, diff)) {
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "TELEPORT_EVADE", "guarda < 35%: esquiva por teleporte", dist);
                }
                return;
            }
        }

        // Contra-ataque imediato ao soltar a guarda
        const isElastic = fighter.raca && (fighter.raca.tipoK === "elastico" || fighter.raca.tipoK === "soco_elastico");
        const meleeReach = fighter.colosso ? 175 : (target && target.colosso ? 155 : 135);
        if (dist <= meleeReach && Math.random() < 0.58) {
            DA.queueMeleeAttack(fighter, target, dirToTarget);
            if (target && target.colosso && diff >= 2) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
            }
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_MELEE_J", "contra-ataque [J] ao soltar guarda", dist);
            }
            return;
        }
        if (dist <= (isElastic ? CONFIG.ELASTICO_K.alcance : 460) &&
            canAIUseSkillK(fighter, aiState) && Math.random() < 0.48) {
            executeAISkillK(fighter, target, dirToTarget, aiState);
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_SKILL_K", "contra-ataque [K] ao soltar guarda", dist);
            }
            return;
        }

        // Caso contrário, prioriza movimentação evasiva/reposicionamento fluido
        const strafeSign = Math.random() < 0.5 ? 1 : -1;
        let mx = -ny * strafeSign * 0.85 - nx * 0.35;
        let my = nx * strafeSign * 0.85 - ny * 0.20;
        if (fighter.y < CONFIG.ARENA.CEILING_MARGIN + 110) my += 0.65;
        if (fighter.y > CONFIG.ARENA.GROUND_Y - 160) my -= 0.65;
        const mag = Math.hypot(mx, my) || 1;
        aiState.moveDir.x = mx / mag;
        aiState.moveDir.y = my / mag;
        aiState.moveDir.active = true;
        aiState.moveTimer = 0.28 + Math.random() * 0.14;
        if (isAITracerEnabled()) {
            recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "REPOSITION", "reposicionamento evasivo pós-guarda", dist);
        }
    }

    // --- INSTINTO DE CONTRA-FEIXE (BEAM CLASH v8.5b / v9.0c) ---
    function isBeamType(tipo) {
        return tipo === "feixe" || tipo === "perfurante";
    }

    function isTargetUsingBeam(target) {
        if (!target || target.knockedOut) return false;
        if (target.estado === ESTADOS.PREPARANDO_I) {
            const targetSkill = getSkillEspecial(target);
            return Boolean(targetSkill && isBeamType(targetSkill.tipo));
        }
        if (target.estado === ESTADOS.DISPARANDO_BEAM) {
            for (const bm of gameState.beams) {
                if (bm && bm.owner === target && isBeamType(bm.tipo) && !bm.hitDone) {
                    return true;
                }
            }
        }
        return false;
    }

    function tryAICounterBeam(fighter, target, diff, aiState) {
        if (!fighter || !target) return false;

        if (!isTargetUsingBeam(target)) {
            aiState.beamCounterRolled = false;
            return false;
        }

        if (aiState.beamCounterRolled) return false;
        if (DA.isActionLocked && DA.isActionLocked(fighter)) return false;
        if (fighter.estado === ESTADOS.CARREGANDO_GENKI ||
            fighter.estado === ESTADOS.PREPARANDO_I ||
            fighter.estado === ESTADOS.DISPARANDO_BEAM) {
            return false;
        }

        const espSkill = getSkillEspecial(fighter);
        if (!espSkill || !isBeamType(espSkill.tipo)) return false;
        if (fighter.cooldownI > 0) return false;

        const moodMods = getMoodModifiers(fighter, target);
        if (moodMods.forbidClashWithoutAdvantage) {
            const selfHpPct = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 0;
            const oppHpPct = target.hpMax > 0 ? (target.hp / target.hpMax) : 0;
            const selfKiPct = fighter.kiMax > 0 ? (fighter.ki / fighter.kiMax) : 0;
            const oppKiPct = target.kiMax > 0 ? (target.ki / target.kiMax) : 0;
            if (selfHpPct < oppHpPct && selfKiPct < oppKiPct + 0.10) {
                return false;
            }
        }

        const costBeam = DA.getKiCost ? DA.getKiCost(fighter, espSkill.custoKi) : espSkill.custoKi;
        if (fighter.ki < costBeam) return false;

        // Rola uma única vez por feixe adversário
        aiState.beamCounterRolled = true;

        const clsId = (fighter.classe && fighter.classe.id) ? fighter.classe.id : "guerreiro";
        const iaPref = getPerfil(fighter).iaPreferencia || {};
        const chanceTable = (CONFIG.BEAM_CLASH && CONFIG.BEAM_CLASH.aiCounterChance)
            ? CONFIG.BEAM_CLASH.aiCounterChance
            : {};
        const baseChance = chanceTable[clsId] !== undefined ? chanceTable[clsId] : 0.35;
        const diffMult = BEAM_COUNTER_DIFF_MULT[diff] !== undefined ? BEAM_COUNTER_DIFF_MULT[diff] : 1.0;
        const finalChance = clamp(baseChance * diffMult * (iaPref.beamBias || 1.0) + (moodMods.clashBonus || 0), 0, 0.95);

        if (Math.random() < finalChance) {
            fighter.aiChargingKi = false;
            fighter.aiGuardDuration = 0;
            fighter.guardHoldTime = 0;
            fighter.parryTimer = 0;
            if (fighter.estado === ESTADOS.DEFENDENDO) {
                fighter.estado = ESTADOS.LIVRE;
            }
            DA.startKamehameha(fighter, target);
            return true;
        }

        return false;
    }

    // ==========================================
    // 5. IA DOS LUTADORES (TREINO, P1 vs CPU e CPU vs CPU)
    // ==========================================
    function toggleEnemyDefenseMode() {
        gameState.enemyDummyDefend = !gameState.enemyDummyDefend;
        const e = gameState.enemy;
        if (!e) return;
        const label = gameState.enemyDummyDefend ? "BONECO: DEFESA ATIVA" : "BONECO: LIVRE";
        DA.spawnFloatingText(e.x, e.y - 68, label, gameState.enemyDummyDefend ? "#38bdf8" : "#cbd5e1", 14);
    }

    function triggerEnemyTestKiBlast() {
        const e = gameState.enemy;
        const p = gameState.player;
        if (!e || !p) return;
        if (e.knockedOut || e.estado === ESTADOS.KNOCKBACK || e.estado === ESTADOS.AGARRADO ||
            e.estado === ESTADOS.CAINDO_ARREMESSO || e.estado === ESTADOS.BEAM_CLASH ||
            e.estado === ESTADOS.ATORDOADO || e.estado === ESTADOS.CARREGANDO_GENKI) return;

        const dx = p.x - e.x;
        const dy = (p.y + p.floatOffsetY) - (e.y + e.floatOffsetY);
        const dist = Math.hypot(dx, dy) || 1;
        e.facing = dx >= 0 ? 1 : -1;

        if (e.raca && e.raca.tipoK === "death_beam" && typeof DA.fireDeathBeam === "function") {
            DA.fireDeathBeam(e, p, dx / dist, dy / dist);
            DA.spawnFloatingText(e.x, e.y - 62, "DEATH BEAM!", "#a855f7", 13);
        } else {
            DA.fireCurvedKiBlast(e, p, dx / dist, dy / dist);
            DA.spawnFloatingText(e.x, e.y - 62, "DISPARO DE KI!", "#ec4899", 13);
        }
    }

    function triggerEnemyTestGenkiDama() {
        const e = gameState.enemy;
        if (!e) return;
        if (e.knockedOut || e.estado === ESTADOS.KNOCKBACK || e.estado === ESTADOS.AGARRADO ||
            e.estado === ESTADOS.CAINDO_ARREMESSO || e.estado === ESTADOS.BEAM_CLASH ||
            e.estado === ESTADOS.ATORDOADO || e.estado === ESTADOS.CARREGANDO_GENKI) return;

        const ult = getSkillUltimate(e);
        e.ki = e.kiMax;
        e.estado = ESTADOS.CARREGANDO_GENKI;
        e.iChargeTime = 0;
        e.iChargeRatio = 0;
        e.iMaxAnnounced = false;
        e.aiGenkiTimer = ult.tempoCargaMax || CONFIG.ESPECIAL_I.GENKI_ENEMY_CHARGE_TIME;

        DA.spawnBanner(`PERIGO! ${ult.nome}!`, "#ef4444");
        DA.spawnFloatingText(e.x, e.y - 72, `CARREGANDO ${ult.nome}!`, ult.corAura || "#ec4899", 14);
        DA.addScreenShake(4.5, 0.25);
    }

    function detectIncomingThreat(fighter, target) {
        if (!fighter) return null;

        // 1. Projéteis inimigos (Rajada Ki ou Esfera Ultimate, ignorando aliados)
        for (const pr of gameState.projectiles) {
            if (!pr || pr.owner === fighter || pr.rebatido) continue;
            if (pr.owner && fighter.team && pr.owner.team === fighter.team) continue;
            const dx = fighter.x - pr.x;
            const dy = (fighter.y + fighter.floatOffsetY) - pr.y;
            const dist = Math.hypot(dx, dy);
            const speed = Math.hypot(pr.vx, pr.vy) || 1;
            const dot = (dx * pr.vx + dy * pr.vy) / speed;
            const dangerDist = pr.tipo === "genki_dama" ? 460 : 290;

            if (dist <= dangerDist && dot > -20) {
                return {
                    kind: pr.tipo === "genki_dama" ? "genki" : "projectile",
                    dist,
                    fromX: pr.x,
                    fromY: pr.y,
                    vx: pr.vx,
                    vy: pr.vy
                };
            }
        }

        // 2. Feixes ativos inimigos (ignorando aliados)
        for (const bm of gameState.beams) {
            if (!bm || bm.owner === fighter) continue;
            if (bm.owner && fighter.team && bm.owner.team === fighter.team) continue;
            const endX = bm.x + Math.cos(bm.angle) * bm.currentLength;
            const endY = bm.y + Math.sin(bm.angle) * bm.currentLength;
            const dSeg = pointToSegmentDist
                ? pointToSegmentDist(fighter.x, fighter.y + fighter.floatOffsetY, bm.x, bm.y, endX, endY)
                : Math.hypot(fighter.x - bm.x, fighter.y - bm.y);
            if (dSeg <= bm.halfWidth + fighter.radius + 130) {
                return { kind: "beam", dist: dSeg, fromX: bm.x, fromY: bm.y };
            }
        }

        // 3. Aproximações / golpes de qualquer inimigo vivo (e Explosão de Área carregando)
        const enemies = typeof DA.getEnemiesOf === "function"
            ? DA.getEnemiesOf(fighter)
            : (target ? [target] : []);
        let closestThreat = null;
        for (const opp of enemies) {
            if (!opp || opp.knockedOut || opp.estado === ESTADOS.KO) continue;
            const distT = Math.hypot(opp.x - fighter.x, opp.y - fighter.y);
            if (opp.estado === ESTADOS.CARREGANDO_GENKI) {
                const oppUlt = getSkillUltimate(opp);
                if (oppUlt && oppUlt.tipo === "explosao_area" && distT <= (oppUlt.raioMax || 310) + 25) {
                    if (!closestThreat || distT < closestThreat.dist) {
                        closestThreat = { kind: "genki", dist: distT, fromX: opp.x, fromY: opp.y };
                    }
                    continue;
                }
            }
            const attacking =
                opp.estado === ESTADOS.ATACANDO_J ||
                opp.estado === ESTADOS.ATACANDO_K_ELASTICO ||
                opp.estado === ESTADOS.ATACANDO_U_GIRO ||
                opp.estado === ESTADOS.DASH ||
                opp.estado === ESTADOS.PREPARANDO_I;

            const meleeDangerDist = opp.colosso ? 295 : 250;
            if (attacking && distT <= meleeDangerDist) {
                if (!closestThreat || distT < closestThreat.dist) {
                    closestThreat = { kind: "melee", dist: distT, fromX: opp.x, fromY: opp.y };
                }
            }
        }

        return closestThreat;
    }

    function tryAIParryOrDefend(fighter, target, threat, diff) {
        if (!canAIGuard(fighter)) return false;
        if (DA.isActionLocked && DA.isActionLocked(fighter)) return false;
        if (fighter.estado === ESTADOS.CARREGANDO_GENKI ||
            fighter.estado === ESTADOS.PREPARANDO_I ||
            fighter.estado === ESTADOS.DISPARANDO_BEAM) {
            return false;
        }

        const moodMods = getMoodModifiers(fighter, target);
        const guardBias = ((getPerfil(fighter).iaPreferencia && getPerfil(fighter).iaPreferencia.guardBias) || 1.0) * moodMods.guardBias;
        const parryChance = clamp((diff === 3 ? 0.68 : (diff === 2 ? 0.28 : 0.0)) * guardBias + (moodMods.parryBonus || 0), 0, 0.92);
        const defendChance = clamp((diff === 3 ? 0.80 : (diff === 2 ? 0.50 : 0.15)) * guardBias, 0, 0.95);

        if (fighter.parryCooldown <= 0 && Math.random() < parryChance) {
            return startAIGuard(fighter, target, true);
        }

        if (Math.random() < defendChance) {
            return startAIGuard(fighter, target, false);
        }

        return false;
    }

    function tryAITeleportEvade(fighter, target, threat, diff) {
        if (!canAITeleport(fighter)) return false;

        const moodMods = getMoodModifiers(fighter, target);
        // Se a guarda está em cooldown ou baixa, aumenta levemente a prioridade de esquiva/teleporte
        const guardRestricted = !canAIGuard(fighter);
        let chance = (diff === 3 ? 0.45 : (diff === 2 ? 0.20 : 0.0)) + (moodMods.teleportBonus || 0);
        if (guardRestricted && diff >= 2) chance = Math.min(0.78, chance + 0.22);
        if (Math.random() >= chance) return false;

        const perpSign = (fighter.y < CONFIG.ARENA.GROUND_Y * 0.55) ? 1 : -1;
        const evDir = threat && threat.kind === "genki"
            ? { x: -fighter.facing, y: perpSign * 0.85, active: true }
            : { x: 0, y: perpSign, active: true };

        fighter.aiChargingKi = false;
        fighter.aiGuardDuration = 0;
        fighter.guardHoldTime = 0;
        return executeAITeleport(fighter, target, evDir, diff);
    }

    function computeDesiredMovement(fighter, target, desiredMinDist, desiredMaxDist) {
        if (!fighter || !target) return { x: 0, y: 0, active: false };

        const dx = target.x - fighter.x;
        const dy = (target.y + target.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;

        let mx = 0;
        let my = 0;

        if (dist > desiredMaxDist) {
            mx = nx;
            my = ny * 0.72;
        } else if (dist < desiredMinDist) {
            mx = -nx * 0.85;
            my = -ny * 0.45 + Math.sin(gameState.time * 3.2 + fighter.floatPhase) * 0.35;
        } else {
            const strafe = Math.sin(gameState.time * 2.4 + fighter.x * 0.01 + fighter.floatPhase) >= 0 ? 1 : -1;
            mx = nx * 0.28 - ny * strafe * 0.45;
            my = ny * 0.35 + nx * strafe * 0.55;
        }

        if (fighter.y < CONFIG.ARENA.CEILING_MARGIN + 95) my += 0.65;
        if (fighter.y > CONFIG.ARENA.GROUND_Y - 150) my -= 0.65;

        const mag = Math.hypot(mx, my);
        if (mag > 0.05) {
            return { x: mx / mag, y: my / mag, active: true };
        }
        return { x: 0, y: 0, active: false };
    }

    function getAISurvivalOKiGoal(fighter, diff, dist = Infinity) {
        if (!fighter || diff < 2 || (fighter.cooldownO || 0) > 0) return 0;
        if (typeof DA.getSkillOConfig !== "function") return 0;
        const cfg = DA.getSkillOConfig(fighter);
        if (!cfg || cfg.tipo !== "recurso") return 0;
        const sub = cfg.subtipo || "";
        const isSurvivalHeal =
            sub === "cura_majin" ||
            sub === "cura_divina" ||
            sub === "retrocesso_temporal" ||
            sub === "corpo_imortal" ||
            (sub === "semente_bolso" && (fighter.sementeBolsoUsos || 0) < (cfg.maxUsos || 2)) ||
            (sub === "autorreparo_gete" && (fighter.metalRepairUsos || 0) < (cfg.maxUsos || 2));
        if (!isSurvivalHeal) return 0;
        if (sub === "corpo_imortal" && (fighter.corpoImortalTimer || 0) > 0) return 0;
        const hpRatio = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;
        const guardRatio = fighter.defesaMax > 0 ? (fighter.defesa / fighter.defesaMax) : 1;
        const hpThresh = sub === "autorreparo_gete" ? 0.55 : 0.62;
        const needsHeal = hpRatio < hpThresh || (guardRatio < 0.45 && dist <= 280 && (sub !== "cura_majin" || hpRatio < 0.92));
        if (!needsHeal) return 0;
        const custoKi = cfg.custoKi !== undefined ? cfg.custoKi : 35;
        return fighter.ki < custoKi ? custoKi : 0;
    }

    function tryAISkillO(fighter, target, diff, threat, dist) {
        if (!fighter || !target || diff < 2) return false;
        if ((fighter.cooldownO || 0) > 0) return false;
        if (typeof DA.triggerSkillO !== "function") return false;
        if (DA.isActionLocked && DA.isActionLocked(fighter)) return false;
        if (fighter.estado === ESTADOS.ATACANDO_J ||
            fighter.estado === ESTADOS.ATACANDO_U_CARGA ||
            fighter.estado === ESTADOS.CARREGANDO_GENKI) {
            return false;
        }

        const cfg = typeof DA.getSkillOConfig === "function" ? DA.getSkillOConfig(fighter) : null;
        if (!cfg) return false;

        const hpRatio = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;
        const kiRatio = fighter.kiMax > 0 ? (fighter.ki / fighter.kiMax) : 0;

        if (cfg.tipo === "transformacao_ramificada") {
            if (fighter === gameState.enemy &&
                gameState.story &&
                gameState.story.active &&
                typeof DA.getStoryEpisode === "function") {
                const ep = DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex);
                const rules = ep && ep.regrasEspeciais;
                if (rules && (rules.autoBuuAbsorptionsByBar || rules.autoBranchOnStart)) {
                    return false;
                }
            }

            const charId = fighter.personagem ? fighter.personagem.id : "";
            let branchKey = null;

            if (charId === "super_buu") {
                if (fighter.ki >= 75 && fighter.formaIndex !== 3 && (hpRatio >= 0.38 || diff === 3)) {
                    branchKey = "u"; // BUUHAN
                } else if (fighter.formaIndex === 0) {
                    if ((hpRatio < 0.55 || fighter.humorCombate === "CAUTELOSO" || (threat && threat.dist <= 260)) && fighter.ki >= 45) {
                        branchKey = "j"; // BUUCCOLO
                    } else if (fighter.ki >= 55 && (dist <= 380 || (fighter.classe && fighter.classe.id === "duelista") || Math.random() < 0.55)) {
                        branchKey = "k"; // BUUTENKS
                    } else if (fighter.ki >= 45 && kiRatio >= 0.50) {
                        branchKey = "j"; // BUUCCOLO
                    }
                }
            } else if (charId === "vegeta_z" || charId === "vegeta") {
                if (fighter.formaIndex === 0) {
                    if (fighter.ki >= 55 && (hpRatio < 0.72 || fighter.humorCombate === "FURIOSO" || Math.random() < 0.50)) {
                        branchKey = "k"; // MAJIN VEGETA SSJ2
                    } else if (fighter.ki >= 50 && dist <= 340) {
                        branchKey = "j"; // SUPER VEGETA
                    } else if (fighter.ki >= 45 && kiRatio >= 0.50) {
                        branchKey = "u"; // SSJ1
                    }
                } else if (fighter.formaIndex === 1 && fighter.ki >= 55 && hpRatio < 0.65) {
                    branchKey = Math.random() < 0.6 ? "k" : "j";
                }
            } else if (charId === "goku_super") {
                if (fighter.formaIndex === 3 && hpRatio < 0.24) {
                    branchKey = fighter.ki >= 55 ? "k" : "l"; // Sai do Blue Kaioken com HP baixo
                } else if (fighter.formaIndex === 0) {
                    if (fighter.ki >= 70 && hpRatio >= 0.48 && (diff === 3 || fighter.humorCombate === "FURIOSO" || Math.random() < 0.35)) {
                        branchKey = "u"; // BLUE KAIOKEN (nunca com HP baixo)
                    } else if (fighter.ki >= 55 && (hpRatio < 0.85 || dist >= 220 || Math.random() < 0.65)) {
                        branchKey = "k"; // SSJ BLUE
                    } else if (fighter.ki >= 45 && kiRatio >= 0.48) {
                        branchKey = "j"; // SSJ GOD
                    }
                } else if (fighter.formaIndex === 1) {
                    if (fighter.ki >= 70 && hpRatio >= 0.48 && diff === 3 && Math.random() < 0.45) {
                        branchKey = "u"; // BLUE KAIOKEN
                    } else if (fighter.ki >= 55 && hpRatio < 0.72) {
                        branchKey = "k"; // SSJ BLUE
                    }
                }
            } else if (charId === "vegeta_super") {
                if (fighter.formaIndex === 0) {
                    if (fighter.ki >= 70 && (diff === 3 || hpRatio < 0.75 || fighter.humorCombate === "FURIOSO" || Math.random() < 0.45)) {
                        branchKey = "u"; // BLUE EVOLUTION
                    } else if (fighter.ki >= 55 && (dist <= 360 || Math.random() < 0.60)) {
                        branchKey = "k"; // SSJ BLUE
                    } else if (fighter.ki >= 45 && kiRatio >= 0.48) {
                        branchKey = "j"; // SSJ GOD
                    }
                } else if ((fighter.formaIndex === 1 || fighter.formaIndex === 2) && fighter.ki >= 70 && hpRatio < 0.70) {
                    branchKey = "u"; // BLUE EVOLUTION
                }
            }

            if (branchKey) {
                const chance = diff === 3 ? 0.68 : 0.38;
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target, { branchKey });
                }
            }
            return false;
        }

        if (cfg.tipo === "transformacao") {
            const formas = cfg.formas || [];
            if (fighter.formaIndex >= formas.length - 1) return false;
            const charId = fighter.personagem ? fighter.personagem.id : "";
            const nextForma = formas[fighter.formaIndex + 1] || {};
            const stepCost = nextForma.custoKi !== undefined ? nextForma.custoKi : (cfg.custoKi || 45);

            if (fighter === gameState.enemy &&
                gameState.story &&
                gameState.story.active &&
                !gameState.story.bossTransformTriggered &&
                !gameState.story.bossOozaruTriggered &&
                typeof DA.getStoryEpisode === "function") {
                const ep = DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex);
                const rules = ep && ep.regrasEspeciais;
                if (rules) {
                    if (rules.autoOozaruOnSecondBar || rules.autoTransformOnSecondBar) {
                        return false;
                    }
                    if (rules.autoTransformMaxOnSecondBar && (fighter.formaIndex + 1 >= formas.length - 1)) {
                        return false;
                    }
                }
            }

            if (charId === "goku_inicio") {
                if (hpRatio < 0.25) return false;
                if (diff === 3 && fighter.formaIndex === 0 && fighter.ki >= 80 && hpRatio >= 0.50 && Math.random() < 0.45) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target, { skipToMax: true, kiCostOverride: 80 });
                }
                if (fighter.ki < stepCost) return false;
                if (hpRatio >= 0.35 && kiRatio >= 0.45 && (!threat || dist > 180)) {
                    const chance = diff === 3 ? 0.62 : 0.34;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "vegeta_scouter") {
                if (fighter.ki < stepCost) return false;
                if (kiRatio >= 0.65 && (!threat || hpRatio < 0.80)) {
                    const chance = diff === 3 ? 0.72 : 0.45;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "toppo") {
                if (fighter.ki < stepCost) return false;
                if (fighter.ki >= 55 && (!threat || hpRatio < 0.88)) {
                    const chance = diff === 3 ? 0.78 : 0.50;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "goku_ui") {
                if (fighter.ki < stepCost) return false;
                if ((fighter.ki >= 68 || hpRatio < 0.85) && (!threat || hpRatio < 0.82)) {
                    const chance = diff === 3 ? 0.82 : 0.55;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "freeza") {
                if (fighter.ki < stepCost) return false;
                if ((hpRatio < 0.72 && fighter.ki >= stepCost + 8) || (dist <= 220 && fighter.ki >= stepCost + 12)) {
                    const chance = diff === 3 ? 0.76 : 0.48;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "freeza_super") {
                if (fighter.ki < stepCost) return false;
                if (kiRatio >= 0.52 && (!threat || hpRatio < 0.85)) {
                    const chance = diff === 3 ? 0.78 : 0.50;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "goku_black") {
                if (fighter.ki < stepCost) return false;
                if ((kiRatio >= 0.48 || target.estado === ESTADOS.DEFENDENDO || hpRatio < 0.88) && (!threat || hpRatio < 0.84)) {
                    const chance = diff === 3 ? 0.80 : 0.52;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "jiren") {
                if (fighter.ki < stepCost) return false;
                if ((kiRatio >= 0.58 || hpRatio < 0.78) && (!threat || hpRatio < 0.80)) {
                    const chance = diff === 3 ? 0.80 : 0.52;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "baby_vegeta") {
                if (diff === 3 && fighter.formaIndex === 0 && fighter.ki >= 80 && (!threat || hpRatio < 0.80) && Math.random() < 0.45) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target, { skipToMax: true, kiCostOverride: 80 });
                }
                if (fighter.ki < stepCost) return false;
                const wantOozaru = fighter.formaIndex === 1 && fighter.ki >= 70;
                if (wantOozaru || (kiRatio >= 0.50 && (!threat || hpRatio < 0.80))) {
                    const chance = wantOozaru ? (diff === 3 ? 0.82 : 0.55) : (diff === 3 ? 0.70 : 0.40);
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (charId === "vegito_z" || charId === "gogeta_z" || charId === "vegito_super" || charId === "gogeta_super" || charId === "zamasu_fundido") {
                if (fighter.ki < stepCost) return false;
                if ((!threat || hpRatio < 0.88)) {
                    const chance = diff === 3 ? 0.80 : 0.52;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
                return false;
            }

            if (diff === 3 && (charId === "goku_fim" || charId === "gohan_jovem" || charId === "gohan_adulto" || charId === "cell") &&
                fighter.formaIndex === 0 && fighter.ki >= 80 && (!threat || hpRatio < 0.75) && Math.random() < 0.38) {
                fighter.aiChargingKi = false;
                return DA.triggerSkillO(fighter, target, { skipToMax: true, kiCostOverride: 80 });
            }

            if (fighter.ki < stepCost) return false;
            if (kiRatio >= 0.55 && (!threat || hpRatio < 0.75)) {
                const chance = diff === 3 ? 0.65 : 0.35;
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        // --- RECURSOS INDIVIDUAIS [O] (AUDITORIA v13.1) ---
        const subtipo = cfg.subtipo || "explosao_ki";
        const custoKi = cfg.custoKi !== undefined ? cfg.custoKi : 35;
        const guardRatio = fighter.defesaMax > 0 ? (fighter.defesa / fighter.defesaMax) : 1;
        const hasThreat = Boolean(threat);
        const hasCloseThreat = Boolean(threat && threat.dist <= 300);
        const underPressure = hasThreat || dist <= 260;

        // 1. Recursos de Cura / Sobrevivência / Barreira (alta prioridade: hpPct < 0.62 ou defesaPct < 0.45 sob pressão)
        if (subtipo === "cura_majin") {
            if (fighter.ki < custoKi) return false;
            if (hpRatio < 0.62 || (guardRatio < 0.45 && underPressure && hpRatio < 0.92)) {
                const chance = hpRatio < 0.62 ? (diff === 3 ? 1.0 : 0.78) : (diff === 3 ? 0.90 : 0.64);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "semente_bolso") {
            if ((fighter.sementeBolsoUsos || 0) >= (cfg.maxUsos || 2)) return false;
            if (fighter.ki < custoKi) return false;
            if (hpRatio < 0.65 || (guardRatio < 0.40 && underPressure)) {
                const chance = hpRatio < 0.50 ? (diff === 3 ? 0.95 : 0.72) : (diff === 3 ? 0.78 : 0.50);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "autorreparo_gete") {
            if ((fighter.metalRepairUsos || 0) >= (cfg.maxUsos || 2)) return false;
            if (fighter.ki < custoKi) return false;
            if (hpRatio < 0.55 || (guardRatio < 0.35 && underPressure && hpRatio < 0.78)) {
                const chance = hpRatio < 0.45 ? (diff === 3 ? 0.96 : 0.74) : (diff === 3 ? 0.84 : 0.56);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "cura_divina") {
            if (fighter.ki < custoKi) return false;
            const hasDebuff = (fighter.corrupcaoTimer || 0) > 0 || (fighter.erosaoHakaiTimer || 0) > 0 || (fighter.lentidaoTemporalTimer || 0) > 0;
            if (hpRatio < 0.62 || (guardRatio < 0.45 && underPressure) || (hasDebuff && hpRatio < 0.88)) {
                const chance = hpRatio < 0.62 ? (diff === 3 ? 1.0 : 0.76) : (diff === 3 ? 0.88 : 0.62);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "retrocesso_temporal") {
            if (fighter.ki < custoKi) return false;
            if (hpRatio < 0.62 || (guardRatio < 0.45 && underPressure)) {
                const chance = (hpRatio < 0.62 || guardRatio < 0.45) ? (diff === 3 ? 1.0 : 0.76) : (diff === 3 ? 0.88 : 0.60);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "corpo_imortal") {
            if ((fighter.corpoImortalTimer || 0) > 0 || fighter.ki < custoKi) return false;
            if (hpRatio < 0.62 || (guardRatio < 0.45 && underPressure) || (hpRatio < 0.85 && fighter.ki >= (custoKi + 8))) {
                const chance = hpRatio < 0.62 ? (diff === 3 ? 1.0 : 0.76) : (diff === 3 ? 0.82 : 0.52);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "barreira_energia" || subtipo === "barreira_celestial") {
            if (fighter.barreiraTimer > 0 || fighter.ki < custoKi) return false;
            if (hasCloseThreat || hpRatio < 0.62 || (guardRatio < 0.45 && underPressure)) {
                const chance = hasCloseThreat
                    ? (diff === 3 ? 0.84 : 0.54)
                    : (diff === 3 ? 0.74 : 0.44);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "ocarina_barreira") {
            if ((fighter.sonicBarrierTimer || 0) > 0 || fighter.ki < custoKi) return false;
            const projThreat = Boolean(threat && (threat.kind === "proj" || threat.kind === "beam"));
            if (projThreat || hasCloseThreat || (guardRatio < 0.45 && underPressure) || (hpRatio < 0.72 && dist <= 320)) {
                const chance = projThreat
                    ? (diff === 3 ? 0.90 : 0.62)
                    : (diff === 3 ? 0.78 : 0.48);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        // 2. Recursos de Buff Ofensivo / Utilidade / Controle (acionamento proativo quando ki >= custoKi + 8)
        const hasProactiveKi = fighter.ki >= (custoKi + 8);

        if (subtipo === "pico_acucar") {
            if (fighter.recursoOBuffTimer > 0 || fighter.recursoODebuffTimer > 0) return false;
            if (hasProactiveKi && dist <= 560) {
                const chance = dist <= 340 ? (diff === 3 ? 0.84 : 0.54) : (diff === 3 ? 0.72 : 0.44);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "furia_beast") {
            if (fighter.recursoOBuffTimer > 0 || fighter.ki < custoKi) return false;
            const highGuardDecay = (fighter.guardHoldTime || 0) > 0.25 || guardRatio < 0.50;
            const hasCloseEnemy = dist <= 220 || Boolean(threat && threat.dist <= 220);
            if (hasProactiveKi || hasCloseEnemy || highGuardDecay) {
                const chance = (hasCloseEnemy || highGuardDecay)
                    ? (diff === 3 ? 0.86 : 0.56)
                    : (diff === 3 ? 0.78 : 0.48);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "orgulho_saiyajin" || subtipo === "explosao_ki" || subtipo === "sobrecarga_energia" ||
            subtipo === "espirito_lobo" || subtipo === "sobrecarga_pilaf" || subtipo === "furia_protetora" || subtipo === "blindagem_metalica" ||
            subtipo === "fruta_shinseiju" || subtipo === "modo_exterminador_14" || subtipo === "sobrecarga_reator_15") {
            if (fighter.recursoOBuffTimer > 0) return false;
            if (subtipo === "fruta_shinseiju" && hpRatio < 0.78 && fighter.ki >= custoKi) {
                if (Math.random() < (diff === 3 ? 0.88 : 0.58)) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            if ((subtipo === "blindagem_metalica" || subtipo === "modo_exterminador_14") && (guardRatio < 0.45 || hpRatio < 0.65) && fighter.ki >= custoKi) {
                if (Math.random() < (diff === 3 ? 0.85 : 0.55)) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            if (hasProactiveKi && dist <= 580) {
                const chance = dist <= 340 ? (diff === 3 ? 0.82 : 0.52) : (diff === 3 ? 0.70 : 0.42);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "blefe_satan") {
            if (fighter.ki < custoKi || (fighter.contraAtaqueBonusTimer || 0) > 0) return false;
            if (guardRatio < 0.45 || hasCloseThreat || (hasProactiveKi && dist <= 480)) {
                const chance = (guardRatio < 0.45 || hasCloseThreat) ? (diff === 3 ? 0.84 : 0.54) : (diff === 3 ? 0.70 : 0.42);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "telecinese_paralisia" || subtipo === "olhar_telecinetico") {
            if (fighter.ki < custoKi) return false;
            const maxR = (cfg.alcanceMax || 420) * 0.94;
            if (dist <= maxR && (target.telecineseImmuneTimer || 0) <= 0 && target.estado !== ESTADOS.ATORDOADO && target.estado !== ESTADOS.AGARRADO) {
                const isPressured = target.estado === ESTADOS.DEFENDENDO || Boolean(threat && threat.dist <= 280) || hasProactiveKi;
                if (isPressured) {
                    const chance = diff === 3 ? 0.76 : 0.46;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
            }
            return false;
        }

        if (subtipo === "sobrecarga_odio") {
            if (fighter.recursoOBuffTimer > 0 || fighter.ki < custoKi) return false;
            const hasCloseEnemy = dist <= 240 || Boolean(threat && threat.dist <= 220);
            if (hasProactiveKi || hasCloseEnemy) {
                const chance = hasCloseEnemy ? (diff === 3 ? 0.84 : 0.54) : (diff === 3 ? 0.74 : 0.44);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "autoridade_imperial") {
            if (fighter.recursoOBuffTimer > 0 || fighter.ki < custoKi) return false;
            const hasCloseEnemy = dist <= 210 || Boolean(threat && threat.dist <= 210);
            if (hasProactiveKi || hasCloseEnemy) {
                const chance = hasCloseEnemy ? (diff === 3 ? 0.86 : 0.56) : (diff === 3 ? 0.76 : 0.46);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "taiyoken") {
            if (fighter.ki < custoKi) return false;
            const maxR = (cfg.raio || 340) * 0.94;
            const facingToward = Math.abs(fighter.x - target.x) < 12 || ((fighter.x - target.x) * target.facing > 0);
            if (dist <= maxR && facingToward && target.estado !== ESTADOS.ATORDOADO) {
                const isCautiousHuman = fighter.humorCombate === "CAUTELOSO";
                const isPressured = target.estado === ESTADOS.DEFENDENDO || Boolean(threat && threat.dist <= 260) || isCautiousHuman;
                if (isPressured || hasProactiveKi) {
                    const chance = isPressured ? (diff === 3 ? 0.82 : 0.52) : (diff === 3 ? 0.68 : 0.40);
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
            }
            return false;
        }

        if (subtipo === "foco_terceiro_olho") {
            if ((fighter.focoTerceiroOlhoTimer || 0) > 0) return false;
            if (hasProactiveKi && dist <= 520) {
                const chance = dist <= 280 ? (diff === 3 ? 0.80 : 0.50) : (diff === 3 ? 0.68 : 0.40);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "cuspe_petrificante") {
            if (fighter.ki < custoKi) return false;
            const maxR = (cfg.alcance || 360) * 0.94;
            if (dist <= maxR && target.estado !== ESTADOS.DEFENDENDO && target.estado !== ESTADOS.ATORDOADO && (hasProactiveKi || dist <= 240)) {
                const chance = dist <= 260 ? (diff === 3 ? 0.74 : 0.46) : (diff === 3 ? 0.58 : 0.34);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "teleporte_blocos") {
            if (fighter.ki < custoKi) return false;
            if (hasCloseThreat || (hasProactiveKi && dist <= 520)) {
                const chance = hasCloseThreat ? (diff === 3 ? 0.80 : 0.50) : (diff === 3 ? 0.68 : 0.40);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "kai_kai") {
            if (fighter.ki < custoKi) return false;
            if (hasCloseThreat || guardRatio < 0.55 || (hasProactiveKi && dist <= 520)) {
                const chance = hasCloseThreat ? (diff === 3 ? 0.80 : 0.52) : (diff === 3 ? 0.64 : 0.38);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "instinto_destruidor") {
            if ((fighter.instintoDestruidorTimer || 0) > 0) return false;
            if (hasProactiveKi && dist <= 540) {
                const chance = dist <= 280 ? (diff === 3 ? 0.80 : 0.52) : (diff === 3 ? 0.68 : 0.40);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "bastao_magico") {
            if (fighter.recursoOBuffTimer > 0) return false;
            if (hasProactiveKi && dist <= 480) {
                const chance = dist <= 240 ? (diff === 3 ? 0.80 : 0.52) : (diff === 3 ? 0.68 : 0.42);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "furia_incontrolavel") {
            if (fighter.recursoOBuffTimer > 0) return false;
            if (hasProactiveKi && dist <= 480) {
                const chance = dist <= 240 ? (diff === 3 ? 0.82 : 0.54) : (diff === 3 ? 0.70 : 0.42);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "pose_forca_ginyu") {
            const oppHpRatio = target.hpMax > 0 ? (target.hp / target.hpMax) : 0;
            if (!fighter.bodyChangeUsed &&
                fighter.ki >= (cfg.holdCustoKi || 75) &&
                hpRatio < 0.40 &&
                oppHpRatio > 0.60 &&
                !target.colosso &&
                dist <= (cfg.holdMaxDist || 400) - 10) {
                const swapChance = diff === 3 ? 0.92 : 0.72;
                if (Math.random() < swapChance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target, { holdO: true });
                }
            }
            if (fighter.recursoOBuffTimer <= 0 && hasProactiveKi && dist <= 620) {
                const hasLivingAlly = typeof DA.getAlliesOf === "function" && DA.getAlliesOf(fighter).some((a) => a && !a.knockedOut && a.estado !== ESTADOS.KO);
                const chance = hasLivingAlly ? (diff === 3 ? 0.86 : 0.60) : (diff === 3 ? 0.74 : 0.46);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "pose_invencivel") {
            if (fighter.recursoOBuffTimer > 0 || fighter.ki < custoKi) return false;
            if (guardRatio < 0.55 || hpRatio < 0.70 || underPressure || hasProactiveKi) {
                const chance = (guardRatio < 0.55 || hpRatio < 0.70) ? (diff === 3 ? 0.88 : 0.62) : (diff === 3 ? 0.72 : 0.44);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "velocidade_maxima" || subtipo === "furacao_vermelho") {
            if (fighter.recursoOBuffTimer > 0) return false;
            if (hasProactiveKi && dist <= 620) {
                const chance = diff === 3 ? 0.82 : 0.52;
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "paralisia_temporal") {
            if (fighter.ki < custoKi) return false;
            const maxR = (cfg.raio || 460) * 0.94;
            if (dist <= maxR && (target.timeFreezeImmuneTimer || 0) <= 0 && (target.telecineseImmuneTimer || 0) <= 0 &&
                target.estado !== ESTADOS.ATORDOADO && target.estado !== ESTADOS.AGARRADO) {
                const isPressured = target.estado === ESTADOS.DEFENDENDO || Boolean(threat && threat.dist <= 320) || hasProactiveKi;
                if (isPressured) {
                    const chance = diff === 3 ? 0.82 : 0.54;
                    if (Math.random() < chance) {
                        fighter.aiChargingKi = false;
                        return DA.triggerSkillO(fighter, target);
                    }
                }
            }
            return false;
        }

        if (subtipo === "absorcao_cibernetica" || subtipo === "sobrecarga_absorcao" || subtipo === "absorcao_energia") {
            if ((fighter.energyAbsorbTimer || 0) > 0 || fighter.ki < custoKi) return false;
            const energyThreat = Boolean(threat && (threat.kind === "projectile" || threat.kind === "beam" || threat.kind === "genki")) ||
                target.estado === ESTADOS.PREPARANDO_I || target.estado === ESTADOS.DISPARANDO_BEAM;
            if (energyThreat || (kiRatio < 0.45 && dist >= 220 && dist <= 640)) {
                const chance = energyThreat ? (diff === 3 ? 0.90 : 0.64) : (diff === 3 ? 0.52 : 0.30);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "aura_suprema_ssj4") {
            if (fighter.recursoOBuffTimer > 0 || fighter.ki < custoKi) return false;
            if (dist <= 520 && (hasProactiveKi || underPressure || hpRatio < 0.80)) {
                const chance = diff === 3 ? 0.84 : 0.56;
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "nevoeiro_glacial") {
            if (fighter.ki < custoKi) return false;
            const maxR = (cfg.alcance || 420) * 0.95;
            if (dist <= maxR && (target.timeFreezeImmuneTimer || 0) <= 0 && (target.telecineseImmuneTimer || 0) <= 0 &&
                target.estado !== ESTADOS.ATORDOADO && target.estado !== ESTADOS.AGARRADO) {
                const chance = (target.estado === ESTADOS.DEFENDENDO || hasCloseThreat || hasProactiveKi) ? (diff === 3 ? 0.82 : 0.54) : (diff === 3 ? 0.64 : 0.40);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "devorar_luz") {
            if (fighter.ki < custoKi) return false;
            const projNear = Boolean(threat && threat.kind === "projectile" && threat.dist <= 310);
            const enemyNearWithKi = dist <= 300 && (target.ki || 0) >= 18;
            if (projNear || enemyNearWithKi || (fighter.recursoOBuffTimer <= 0 && hasProactiveKi && dist <= 280)) {
                const chance = (projNear || enemyNearWithKi) ? (diff === 3 ? 0.86 : 0.58) : (diff === 3 ? 0.68 : 0.42);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        if (subtipo === "raio_transmutacao") {
            if (fighter.ki < custoKi) return false;
            const maxR = (cfg.alcanceMax || 360) * 0.96;
            if (dist <= maxR && (target.timeFreezeImmuneTimer || 0) <= 0 && (target.telecineseImmuneTimer || 0) <= 0 &&
                target.estado !== ESTADOS.ATORDOADO && target.estado !== ESTADOS.AGARRADO) {
                const chance = (target.estado === ESTADOS.DEFENDENDO || hasCloseThreat) ? (diff === 3 ? 0.82 : 0.54) : (diff === 3 ? 0.66 : 0.40);
                if (Math.random() < chance) {
                    fighter.aiChargingKi = false;
                    return DA.triggerSkillO(fighter, target);
                }
            }
            return false;
        }

        // Fallback genérico para qualquer outro recurso individual futuro
        if (fighter.recursoOBuffTimer <= 0 &&
            fighter.recursoODebuffTimer <= 0 &&
            hasProactiveKi &&
            dist <= 540) {
            const chance = diff === 3 ? 0.74 : 0.44;
            if (Math.random() < chance) {
                fighter.aiChargingKi = false;
                return DA.triggerSkillO(fighter, target);
            }
        }
        return false;
    }

    function tryAIArchetypeSkillI(fighter, target, dist, diff, aiState, aggroScale, espSkill, ultSkill, costBeam, minGenki, kiRatio) {
        if (!fighter || !target || fighter.cooldownI > 0) return false;
        const perfil = getPerfil(fighter);
        const iaPref = perfil.iaPreferencia || {};
        const beamBias = iaPref.beamBias || 1.0;
        const ultBias = iaPref.ultimateBias || 1.0;

        const hpRatio = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;

        // Ultimate "explosao_area": inicia carga quando o oponente estiver a média/curta distância (<= 300px)
        // Shin Kikoho: evita usar quando o próprio HP estiver crítico (< 12%)
        if (ultSkill && ultSkill.tipo === "explosao_area" &&
            fighter.ki >= minGenki && kiRatio >= 0.55 && dist <= 300 &&
            !(ultSkill.id === "shin_kikoho" && hpRatio < 0.12)) {
            const chanceArea = (dist <= 200 ? 0.34 : 0.22) * aggroScale * ultBias;
            if (Math.random() < chanceArea) {
                if (fighter.personagem && fighter.personagem.id === "tenshinhan" &&
                    (fighter.focoTerceiroOlhoTimer || 0) <= 0 &&
                    (fighter.cooldownO || 0) <= 0 &&
                    fighter.ki >= (minGenki + 30) &&
                    typeof DA.triggerSkillO === "function") {
                    DA.triggerSkillO(fighter, target);
                }
                const maxCharge = (ultSkill.tempoCargaMax || 1.25) * (perfil.ultimateCargaMult || 1.0);
                fighter.estado = ESTADOS.CARREGANDO_GENKI;
                fighter.iChargeTime = 0;
                fighter.iChargeRatio = 0;
                fighter.iMaxAnnounced = false;
                aiState.chargingGenki = true;
                aiState.genkiChargeElapsed = 0;
                aiState.genkiTargetCharge = diff === 3 ? maxCharge * 0.78 : maxCharge * 0.55;
                fighter.aiChargingKi = false;
                DA.spawnBanner(`${ultSkill.nome} DE ${fighter.nome}!`, ultSkill.corAura || fighter.raca.corEnergia);
                return true;
            }
        }

        // Ultimate "rajada_rapida" (Kuririn — Rajada Dispersa): inicia carga em média/longa distância
        if (ultSkill && ultSkill.tipo === "rajada_rapida" &&
            fighter.ki >= minGenki && kiRatio >= 0.62 && dist >= 190 && dist <= 760) {
            const chanceUltBarrage = 0.24 * aggroScale * ultBias;
            if (Math.random() < chanceUltBarrage) {
                const maxCharge = (ultSkill.tempoCargaMax || 1.25) * (perfil.ultimateCargaMult || 1.0);
                fighter.estado = ESTADOS.CARREGANDO_GENKI;
                fighter.iChargeTime = 0;
                fighter.iChargeRatio = 0;
                fighter.iMaxAnnounced = false;
                aiState.chargingGenki = true;
                aiState.genkiChargeElapsed = 0;
                aiState.genkiTargetCharge = diff === 3 ? maxCharge * 0.80 : maxCharge * 0.56;
                fighter.aiChargingKi = false;
                DA.spawnBanner(`${ultSkill.nome} DE ${fighter.nome}!`, ultSkill.corAura || fighter.raca.corEnergia);
                return true;
            }
        }

        // Ultimate "feixe" (Nappa — Break Cannon): inicia carga em média/longa distância
        if (ultSkill && (ultSkill.tipo === "feixe" || ultSkill.tipo === "perfurante") &&
            fighter.ki >= minGenki && kiRatio >= 0.65 && dist >= 160 && dist <= 920) {
            const chanceUltBeam = 0.28 * aggroScale * ultBias;
            if (Math.random() < chanceUltBeam) {
                const maxCharge = (ultSkill.tempoCargaMax || 1.30) * (perfil.ultimateCargaMult || 1.0);
                fighter.estado = ESTADOS.CARREGANDO_GENKI;
                fighter.iChargeTime = 0;
                fighter.iChargeRatio = 0;
                fighter.iMaxAnnounced = false;
                aiState.chargingGenki = true;
                aiState.genkiChargeElapsed = 0;
                aiState.genkiTargetCharge = diff === 3 ? maxCharge * 0.80 : maxCharge * 0.56;
                fighter.aiChargingKi = false;
                DA.spawnBanner(`${ultSkill.nome} DE ${fighter.nome}!`, ultSkill.corAura || fighter.raca.corEnergia);
                return true;
            }
        }

        // Especial "explosao_area" (Nappa — Bomber DX): usa quando o oponente está dentro do alcance da explosão
        if (espSkill && espSkill.tipo === "explosao_area" &&
            fighter.ki >= costBeam && dist <= (espSkill.raioMax || 230) + 15) {
            const chanceEspArea = (dist <= (espSkill.raioBase || 145) ? 0.42 : 0.26) * aggroScale * beamBias;
            if (Math.random() < chanceEspArea) {
                DA.startKamehameha(fighter, target);
                return true;
            }
        }

        // Especial "perfurante" (Namekuseijins): aumenta muito a chance quando o oponente estiver DEFENDENDO em média/longa distância
        if (espSkill && espSkill.tipo === "perfurante" &&
            fighter.ki >= costBeam && dist >= 180 && dist <= 920) {
            const targetDefending = target.estado === ESTADOS.DEFENDENDO;
            if (targetDefending) {
                const chancePiercing = clamp(0.58 * aggroScale * beamBias, 0, 0.92);
                if (Math.random() < chancePiercing) {
                    DA.startKamehameha(fighter, target);
                    return true;
                }
            }
        }

        // Especial "cortante" (Freeza — Disco Destruidor): excelente contra guarda normal e em média/longa distância
        if (espSkill && espSkill.tipo === "cortante" &&
            fighter.ki >= costBeam && dist >= 160 && dist <= 840) {
            const targetDefending = target.estado === ESTADOS.DEFENDENDO;
            const chanceCut = targetDefending
                ? clamp(0.56 * aggroScale * beamBias, 0, 0.90)
                : (0.28 * aggroScale * beamBias);
            if (Math.random() < chanceCut) {
                DA.startKamehameha(fighter, target);
                return true;
            }
        }

        // Especial "rajada_rapida" (Vegeta / Androide 18 / Freeza Super): usa em média distância (180px a 650px) para pressionar e quebrar movimentação
        if (espSkill && espSkill.tipo === "rajada_rapida" &&
            fighter.ki >= costBeam && dist >= 180 && dist <= 650) {
            const targetMoving = target.speed > 170 || target.estado === ESTADOS.LIVRE;
            const chanceBarrage = (targetMoving ? 0.40 : 0.30) * aggroScale * beamBias;
            if (Math.random() < chanceBarrage) {
                DA.startKamehameha(fighter, target);
                return true;
            }
        }

        // Especial "esfera" (Jiren — Power Impact): esfera rápida de impacto em média/longa distância
        if (espSkill && espSkill.tipo === "esfera" &&
            fighter.ki >= costBeam && dist >= 160 && dist <= 860) {
            const chanceSphere = (dist >= 240 ? 0.34 : 0.22) * aggroScale * beamBias;
            if (Math.random() < chanceSphere) {
                DA.startKamehameha(fighter, target);
                return true;
            }
        }

        return false;
    }

    function evaluateDropUtility(fighter, itemId) {
        if (!fighter) return 0.5;
        const hpRatio = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;
        const kiRatio = fighter.kiMax > 0 ? (fighter.ki / fighter.kiMax) : 0;

        if (itemId === "semente_deuses" || itemId === "capsula_barreira") {
            if (hpRatio < 0.65) return 0.96;
            if (hpRatio < 0.85) return 0.64;
            return 0.36;
        }
        if (itemId === "orbe_genki") {
            if (kiRatio < 0.55) return 0.94;
            if (kiRatio < 0.80) return 0.62;
            return 0.38;
        }
        // fruta_poder, fragmento_katchin, agua_sagrada: ótimo valor em neutro
        return 0.80;
    }

    function tryAIInteractWithDrop(fighter, target, distToTarget, diff, aiState) {
        if (!fighter || !target) return false;
        const drops = Array.isArray(gameState.arenaDrops) ? gameState.arenaDrops : [];
        const drop = drops.length > 0 ? drops[0] : null;
        if (!drop) return false;

        const isActive = drop.phase === "ACTIVE";
        const isNearTelegraphEnd = drop.phase === "TELEGRAPH" && drop.phaseTimer <= 0.8;
        if (!isActive && !isNearTelegraphEnd) return false;

        const utility = evaluateDropUtility(fighter, drop.itemId);
        const diffScale = diff >= 3 ? 1.0 : (diff === 2 ? 0.74 : 0.36);

        const fy = fighter.y + (fighter.floatOffsetY || 0);
        const ty = target.y + (target.floatOffsetY || 0);
        const dxDrop = drop.x - fighter.x;
        const dyDrop = drop.y - fy;
        const distSelfDrop = Math.hypot(dxDrop, dyDrop);
        const distOppDrop = Math.hypot(drop.x - target.x, drop.y - ty);
        const dirToDrop = distSelfDrop > 1
            ? { x: dxDrop / distSelfDrop, y: dyDrop / distSelfDrop, active: true }
            : { x: fighter.facing, y: 0, active: true };

        const oppHpRatio = target.hpMax > 0 ? (target.hp / target.hpMax) : 1;
        const isSenzu = drop.itemId === "semente_deuses" || drop.itemId === "senzu";
        const isHighValueDeny = (isSenzu && oppHpRatio < 0.65) ||
            drop.itemId === "fruta_poder" ||
            drop.itemId === "capsula_barreira";
        const oppCloserToDrop = distOppDrop < distSelfDrop;

        // Evita ignorar ataque corpo a corpo imediato a menos que utilidade seja crítica ou haja negação prioritária
        if (distToTarget < 115 && utility < 0.90 && !(isHighValueDeny && oppCloserToDrop) && Math.random() < 0.70) {
            return false;
        }

        const clsId = fighter.classe ? fighter.classe.id : "guerreiro";
        const kiRatio = fighter.kiMax > 0 ? (fighter.ki / fighter.kiMax) : 0;
        const isRushClass = clsId === "duelista" || clsId === "guerreiro" || clsId === "juggernaut";
        const isDenierClass = clsId === "mago" || clsId === "tatico";
        const oppClearlyCloser = (distOppDrop + 85 < distSelfDrop && distOppDrop < 420) || (isHighValueDeny && oppCloserToDrop);

        // 1. Negação por Energia (K ou I) quando item de alto valor está ao alcance do oponente ou drop está ACTIVE
        if ((isActive && (isDenierClass || oppClearlyCloser)) || (isHighValueDeny && oppCloserToDrop)) {
            const espSkill = getSkillEspecial(fighter);
            const costBeam = DA.getKiCost ? DA.getKiCost(fighter, espSkill.custoKi) : espSkill.custoKi;

            // Se o item de alto valor (ou drop) está mais perto do oponente e a IA tem Especial I disponível, mira no item para negá-lo
            if ((isActive || drop.phaseTimer <= 0.35) && oppClearlyCloser && fighter.cooldownI <= 0 && fighter.ki >= costBeam && distSelfDrop <= 920) {
                const angToDrop = Math.atan2(dyDrop, dxDrop);
                const angToOpp = Math.atan2(ty - fy, target.x - fighter.x);
                const angDiff = Math.abs(Math.atan2(Math.sin(angToDrop - angToOpp), Math.cos(angToDrop - angToOpp)));
                const beamDenyChance = isHighValueDeny
                    ? clamp(0.62 * diffScale, 0.14, 0.86)
                    : clamp(0.45 * utility * diffScale, 0.08, 0.72);
                if ((isHighValueDeny || angDiff <= 0.48) && Math.random() < beamDenyChance) {
                    fighter.facing = dxDrop >= 0 ? 1 : -1;
                    DA.startKamehameha(fighter, target, false, { x: drop.x, y: drop.y });
                    if (isAITracerEnabled()) {
                        recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "DENY_DROP_I", "negação de drop [I]: " + drop.itemId, distToTarget);
                    }
                    return true;
                }
            }

            // Disparo K direcionado ao drop (para raças com projétil de energia)
            const isElastic = fighter.raca && fighter.raca.tipoK === "elastico";
            const isDeathBeam = fighter.raca && fighter.raca.tipoK === "death_beam";
            if (!isElastic && canAIUseSkillK(fighter, aiState) && distSelfDrop <= 820) {
                const baseCostK = isDeathBeam ? ((CONFIG.DEATH_BEAM_K && CONFIG.DEATH_BEAM_K.custoKi) || 7) : CONFIG.combate.custoK;
                const costK = DA.getKiCost ? DA.getKiCost(fighter, baseCostK) : baseCostK;
                if (fighter.ki >= costK) {
                    const denyChance = isHighValueDeny
                        ? clamp(0.86 * diffScale, 0.22, 0.94)
                        : clamp((oppClearlyCloser ? 0.72 : 0.44) * utility * diffScale, 0.08, 0.88);
                    if (Math.random() < denyChance) {
                        fighter.facing = dxDrop >= 0 ? 1 : -1;
                        executeAISkillK(fighter, target, dirToDrop, aiState);
                        if (isAITracerEnabled()) {
                            recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "DENY_DROP_K", "negação de drop [K]: " + drop.itemId, distToTarget);
                        }
                        return true;
                    }
                }
            }
        }

        // 2. Corrida / Voo / Dragon Dash para coletar o drop em distância competitiva
        const maxCollectDist = isRushClass ? 760 : 540;
        const competitive = distSelfDrop <= maxCollectDist && (distSelfDrop <= distOppDrop + 130 || !isActive);
        if (competitive) {
            const collectChance = clamp(utility * diffScale * (isRushClass ? 1.18 : 0.85), 0.14, 0.94);
            if (Math.random() < collectChance) {
                fighter.aiChargingKi = false;
                aiState.moveDir.x = dirToDrop.x;
                aiState.moveDir.y = dirToDrop.y;
                aiState.moveDir.active = true;
                aiState.moveTimer = 0.25;
                if (dxDrop !== 0) fighter.facing = dxDrop >= 0 ? 1 : -1;

                if (distSelfDrop > 205 && kiRatio > 0.24 && Math.random() < (clsId === "duelista" ? 0.65 : 0.45) * diffScale) {
                    fighter.estado = ESTADOS.DASH;
                    aiState.dashTimer = diff === 3 ? 0.34 : 0.24;
                }
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), fighter.estado === ESTADOS.DASH ? "DASH_TO_DROP" : "COLLECT_DROP", "coletando drop: " + drop.itemId, distToTarget);
                }
                return true;
            }
        }

        return false;
    }

    function chooseAIWish(teamKey = "A") {
        const myTeam = teamKey === "B" ? "B" : "A";
        const oppTeam = myTeam === "A" ? "B" : "A";
        const allFighters = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const allies = allFighters.filter((f) => f && (f.team || (f === gameState.enemy ? "B" : "A")) === myTeam);
        const livingAllies = allies.filter((f) => !f.knockedOut && f.estado !== ESTADOS.KO);

        if (allies.some((f) => f && (f.knockedOut || f.estado === ESTADOS.KO))) {
            return "VIDA";
        }
        let sumHp = 0;
        let sumMax = 0;
        for (const f of livingAllies) {
            sumHp += Math.max(0, f.hp || 0);
            sumMax += Math.max(1, f.hpMax || 100);
        }
        if (sumMax > 0 && (sumHp / sumMax) < 0.55) {
            return "VIDA";
        }

        const enemies = allFighters.filter((f) => f && !f.knockedOut && f.estado !== ESTADOS.KO && (f.team || (f === gameState.enemy ? "B" : "A")) === oppTeam);
        if (enemies.some((en) => (en.hp || 0) <= (en.hpBarSize || en.hpMax || 100))) {
            return "GOLPE";
        }
        return "PODER";
    }

    function tryAIInteractWithDragonBalls(fighter, target, distToTarget, diff, aiState) {
        if (!gameState.dragonBallMode || !fighter || !target) return false;
        if (gameState.shenlongSequence && gameState.shenlongSequence.active) return false;
        if (gameState.dbWishState && gameState.dbWishState.active) return false;
        const balls = Array.isArray(gameState.dragonBalls) ? gameState.dragonBalls : [];
        const containers = Array.isArray(gameState.dbContainers) ? gameState.dbContainers : [];
        if (balls.length === 0 && containers.length === 0) return false;

        const myTeam = fighter.team || (fighter === gameState.enemy ? "B" : "A");
        const oppTeam = myTeam === "A" ? "B" : "A";
        const selfKey = myTeam === "B" ? "p2" : "p1";
        const fy = fighter.y + (fighter.floatOffsetY || 0);
        const ty = target.y + (target.floatOffsetY || 0);

        const candidates = [];
        for (const b of balls) {
            if (!b) continue;
            if (b.state === "FREE") {
                if (b.pickupLockOwner === selfKey && b.pickupLockTimer > 0) continue;
                candidates.push(b);
            } else if (b.state === "TELEGRAPH" && b.telegraphTimer <= 0.6) {
                candidates.push(b);
            }
        }

        const teamBallsObj = gameState.dbTeamBalls || null;
        const selfHeld = (teamBallsObj && Array.isArray(teamBallsObj[myTeam]))
            ? teamBallsObj[myTeam].length
            : (Array.isArray(fighter.dragonBallsHeld) ? fighter.dragonBallsHeld.length : 0);
        const oppHeld = (teamBallsObj && Array.isArray(teamBallsObj[oppTeam]))
            ? teamBallsObj[oppTeam].length
            : (Array.isArray(target.dragonBallsHeld) ? target.dragonBallsHeld.length : 0);
        const highUrgency = selfHeld >= 5 || oppHeld >= 5;
        const diffScale = diff >= 3 ? 1.0 : (diff === 2 ? 0.78 : 0.42);

        // Percepção humanizada de contêineres (SEM TRAPAÇA: atraso de radar + sorteio único de isca falsa)
        if (!aiState.aiContainerPerception) aiState.aiContainerPerception = Object.create(null);
        const activeContIds = new Set();
        const perceivedContainers = [];
        const nowTime = gameState.time || 0;
        for (const c of containers) {
            if (!c || c.broken) continue;
            activeContIds.add(c.id);
            let rec = aiState.aiContainerPerception[c.id];
            if (!rec) {
                const radarDelay = 0.4 + Math.random() * 0.4;
                let believedReal = Boolean(c.hasBall);
                if (!c.hasBall) {
                    const decoyChance = diff <= 1 ? 0.50 : (diff === 2 ? 0.30 : 0.15);
                    believedReal = Math.random() < decoyChance;
                }
                rec = {
                    perceivedAt: nowTime + radarDelay,
                    believedReal
                };
                aiState.aiContainerPerception[c.id] = rec;
            }
            if (nowTime >= rec.perceivedAt && rec.believedReal) {
                const dCont = Math.hypot(c.x - fighter.x, c.y - fy);
                if (!c.hasBall && diff >= 2 && dCont > (diff === 2 ? 900 : 720)) {
                    continue;
                }
                perceivedContainers.push({ container: c, dist: dCont });
            }
        }
        for (const key of Object.keys(aiState.aiContainerPerception)) {
            if (!activeContIds.has(Number(key))) {
                delete aiState.aiContainerPerception[key];
            }
        }

        if (candidates.length === 0 && perceivedContainers.length === 0) return false;

        let bestBall = null;
        let bestScore = Infinity;
        for (const b of candidates) {
            const dSelf = Math.hypot(b.x - fighter.x, b.y - fy);
            const dOpp = Math.hypot(b.x - target.x, b.y - ty);
            // Se o oponente já tem >= 4 esferas, também valoriza interceptar a esfera mais perto dele
            const score = oppHeld >= 4 ? Math.min(dSelf, dOpp * 0.9) : dSelf;
            if (score < bestScore) {
                bestScore = score;
                bestBall = b;
            }
        }

        if (bestBall) {
            const predX = bestBall.state === "FREE"
                ? clamp(bestBall.x + (bestBall.vx || 0) * 0.35, CONFIG.ARENA.WALL_MARGIN + 20, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN - 20)
                : bestBall.x;
            const predY = bestBall.state === "FREE"
                ? clamp(bestBall.y + (bestBall.vy || 0) * 0.35, CONFIG.ARENA.CEILING_MARGIN + 20, CONFIG.ARENA.GROUND_Y - 20)
                : bestBall.y;

            const dxBall = bestBall.x - fighter.x;
            const distSelfBall = Math.hypot(dxBall, bestBall.y - fy);
            const distOppBall = Math.hypot(bestBall.x - target.x, bestBall.y - ty);

            const dxPred = predX - fighter.x;
            const dyPred = predY - fy;
            const distSelfPred = Math.hypot(dxPred, dyPred);
            const dirToPred = distSelfPred > 1
                ? { x: dxPred / distSelfPred, y: dyPred / distSelfPred, active: true }
                : { x: fighter.facing, y: 0, active: true };
            const kiRatio = fighter.kiMax > 0 ? (fighter.ki / fighter.kiMax) : 0;

            // 1. Voleio / Rebatida Defensiva ou Purificação GT com Especial [I]
            const shouldVolleyBall = bestBall.state === "FREE" && (
                oppHeld >= 4 ||
                (distOppBall + 70 < distSelfBall && distOppBall < 360)
            );
            const shouldPurifyGT = bestBall.state === "FREE" &&
                gameState.dbRuleEra === "GT_CORROMPIDO" &&
                bestBall.corrupted &&
                !(typeof DA.isVillainOrBoss === "function" && DA.isVillainOrBoss(fighter));

            if (shouldVolleyBall || shouldPurifyGT) {
                const espSkill = getSkillEspecial(fighter);
                const costBeam = DA.getKiCost ? DA.getKiCost(fighter, espSkill.custoKi) : espSkill.custoKi;
                const oppDangerous = oppHeld >= 6 || (oppHeld >= 4 && distOppBall <= distSelfBall + 90);
                if ((oppDangerous || distOppBall < 260 || shouldPurifyGT) && fighter.cooldownI <= 0 && fighter.ki >= costBeam && distSelfPred <= 950) {
                    const baseChanceI = shouldPurifyGT ? 0.45 : (oppHeld >= 6 ? 0.88 : (oppHeld >= 4 ? 0.62 : 0.38));
                    const chanceI = clamp(baseChanceI * diffScale, 0.10, 0.94);
                    if (Math.random() < chanceI) {
                        fighter.facing = dxPred >= 0 ? 1 : -1;
                        DA.startKamehameha(fighter, target, false, { x: predX, y: predY });
                        if (isAITracerEnabled()) {
                            recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "VOLLEY_BALL_I", shouldPurifyGT ? "purificação de esfera GT [I]" : "voleio de esfera [I]", distToTarget);
                        }
                        return true;
                    }
                }

                if (shouldVolleyBall) {
                    const isElastic = fighter.raca && fighter.raca.tipoK === "elastico";
                    const isDeathBeam = fighter.raca && fighter.raca.tipoK === "death_beam";
                    if (!isElastic && canAIUseSkillK(fighter, aiState) && distSelfPred <= 840) {
                        const baseCostK = isDeathBeam ? ((CONFIG.DEATH_BEAM_K && CONFIG.DEATH_BEAM_K.custoKi) || 7) : CONFIG.combate.custoK;
                        const costK = DA.getKiCost ? DA.getKiCost(fighter, baseCostK) : baseCostK;
                        if (fighter.ki >= costK) {
                            const baseChanceK = oppHeld >= 6 ? 0.94 : (oppHeld >= 4 ? 0.80 : 0.50);
                            const chanceK = clamp(baseChanceK * diffScale, 0.14, 0.96);
                            if (Math.random() < chanceK) {
                                fighter.facing = dxPred >= 0 ? 1 : -1;
                                executeAISkillK(fighter, target, dirToPred, aiState);
                                if (isAITracerEnabled()) {
                                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "VOLLEY_BALL_K", "voleio de esfera [K]", distToTarget);
                                }
                                return true;
                            }
                        }
                    }
                }
            }

            // 2. Evita ignorar combate corpo a corpo se não houver urgência alta
            if (distToTarget < 105 && !highUrgency && Math.random() < 0.62) {
                return false;
            }

            // 3. Interceptação preditiva: corre / usa Dragon Dash [L] até a posição futura prevista da esfera
            const maxChaseDist = highUrgency ? 1850 : 950;
            if (distSelfPred <= maxChaseDist && (distSelfBall <= distOppBall + (highUrgency ? 320 : 140) || bestBall.state === "TELEGRAPH")) {
                const chaseChance = clamp((highUrgency ? 0.95 : 0.72) * diffScale, 0.18, 0.97);
                if (Math.random() < chaseChance) {
                    fighter.aiChargingKi = false;
                    aiState.moveDir.x = dirToPred.x;
                    aiState.moveDir.y = dirToPred.y;
                    aiState.moveDir.active = true;
                    aiState.moveTimer = 0.24;
                    if (dxPred !== 0) fighter.facing = dxPred >= 0 ? 1 : -1;

                    if (distSelfPred > 175 && kiRatio > 0.18 && Math.random() < (highUrgency ? 0.80 : 0.52) * diffScale) {
                        fighter.estado = ESTADOS.DASH;
                        aiState.dashTimer = diff === 3 ? 0.36 : 0.26;
                    }
                    if (isAITracerEnabled()) {
                        recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), fighter.estado === ESTADOS.DASH ? "DASH_TO_BALL" : "CHASE_BALL", "interceptando esfera do dragão", distToTarget);
                    }
                    return true;
                }
            }
        }

        // 4. Quebra de contêineres percebidos no radar (após delay humano e filtragem de iscas)
        if (perceivedContainers.length > 0) {
            if (distToTarget < 110 && !highUrgency && Math.random() < 0.65) {
                return false;
            }
            perceivedContainers.sort((a, b) => a.dist - b.dist);
            const chosen = perceivedContainers[0];
            const c = chosen.container;
            const dC = chosen.dist;
            const dxC = c.x - fighter.x;
            const dyC = c.y - fy;
            const magC = Math.hypot(dxC, dyC) || 1;
            const dirC = { x: dxC / magC, y: dyC / magC, active: true };
            const kiRatioC = fighter.kiMax > 0 ? (fighter.ki / fighter.kiMax) : 0;

            if (dC <= 125 && typeof DA.queueMeleeAttack === "function") {
                fighter.aiChargingKi = false;
                fighter.facing = dxC >= 0 ? 1 : -1;
                aiState.moveDir.x = dirC.x;
                aiState.moveDir.y = dirC.y;
                aiState.moveDir.active = true;
                DA.queueMeleeAttack(fighter, target, dirC);
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "BREAK_DB_CONTAINER_J", "quebrando contêiner de esfera [J]", distToTarget);
                }
                return true;
            }

            const isElasticC = fighter.raca && fighter.raca.tipoK === "elastico";
            const isDeathBeamC = fighter.raca && fighter.raca.tipoK === "death_beam";
            if (!isElasticC && dC <= 580 && canAIUseSkillK(fighter, aiState)) {
                const baseCostK = isDeathBeamC ? ((CONFIG.DEATH_BEAM_K && CONFIG.DEATH_BEAM_K.custoKi) || 7) : CONFIG.combate.custoK;
                const costK = DA.getKiCost ? DA.getKiCost(fighter, baseCostK) : baseCostK;
                if (fighter.ki >= costK && Math.random() < 0.58 * diffScale) {
                    fighter.facing = dxC >= 0 ? 1 : -1;
                    executeAISkillK(fighter, target, dirC, aiState);
                    if (isAITracerEnabled()) {
                        recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "BREAK_DB_CONTAINER_K", "quebrando contêiner de esfera [K]", distToTarget);
                    }
                    return true;
                }
            }

            if (dC <= 1650) {
                fighter.aiChargingKi = false;
                aiState.moveDir.x = dirC.x;
                aiState.moveDir.y = dirC.y;
                aiState.moveDir.active = true;
                aiState.moveTimer = 0.24;
                if (dxC !== 0) fighter.facing = dxC >= 0 ? 1 : -1;
                if (dC > 220 && kiRatioC > 0.20 && Math.random() < 0.50 * diffScale) {
                    fighter.estado = ESTADOS.DASH;
                    aiState.dashTimer = diff === 3 ? 0.34 : 0.24;
                }
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "APPROACH_DB_CONTAINER", "indo ao contêiner de esfera", distToTarget);
                }
                return true;
            }
        }

        return false;
    }

    function decideByClass(fighter, target, dist, diff, aiState) {
        const clsId = fighter.classe ? fighter.classe.id : "guerreiro";
        const perfil = getPerfil(fighter);
        const iaPref = perfil.iaPreferencia || {};
        const moodMods = getMoodModifiers(fighter, target);
        const targetIsColosso = Boolean(target && target.colosso);
        const oppTeamForBalls = (target.team || (target === gameState.enemy ? "B" : "A"));
        const oppBalls = gameState.dragonBallMode
            ? ((gameState.dbTeamBalls && Array.isArray(gameState.dbTeamBalls[oppTeamForBalls]))
                ? gameState.dbTeamBalls[oppTeamForBalls].length
                : (Array.isArray(target.dragonBallsHeld) ? target.dragonBallsHeld.length : 0))
            : 0;
        const ballHeavyMult = oppBalls >= 5 ? 1.72 : (oppBalls >= 3 ? 1.35 : (oppBalls >= 1 ? 1.15 : 1.0));
        const ballMeleeMult = oppBalls >= 5 ? 1.24 : (oppBalls >= 1 ? 1.08 : 1.0);
        const ballDistMult = oppBalls >= 5 ? 0.78 : (oppBalls >= 3 ? 0.88 : 1.0);
        const selfColossoBonus = fighter.colosso ? 48 : 0;
        const targetColossoBonus = targetIsColosso ? 26 : 0;
        const meleeRange = 135 + selfColossoBonus + targetColossoBonus;
        const spinRange = 165 + selfColossoBonus + targetColossoBonus;

        const meleeBias = (iaPref.meleeBias || 1.0) * moodMods.meleeBias * ballMeleeMult;
        const kiBias = (iaPref.kiBias || 1.0) * (targetIsColosso ? 0.52 : 1.0) * moodMods.kiBias;
        const beamBias = (iaPref.beamBias || 1.0) * (targetIsColosso ? 1.25 : 1.0) * moodMods.beamBias;
        const ultBias = (iaPref.ultimateBias || 1.0) * moodMods.ultBias;
        const heavyBias = (iaPref.heavyBias || 1.0) * (targetIsColosso ? 1.38 : 1.0) * moodMods.heavyBias * ballHeavyMult;
        const guardBias = (iaPref.guardBias || 1.0) * moodMods.guardBias;
        const distMinMult = (iaPref.preferredDistMinMult || 1.0) * (targetIsColosso && clsId !== "juggernaut" && clsId !== "duelista" ? 1.15 : 1.0) * moodMods.distMinMult * ballDistMult;
        const distMaxMult = (iaPref.preferredDistMaxMult || 1.0) * moodMods.distMaxMult * ballDistMult;

        const kiRatio = fighter.kiMax > 0 ? fighter.ki / fighter.kiMax : 0;
        const isElastic = Boolean(fighter.raca && (fighter.raca.tipoK === "elastico" || fighter.raca.tipoK === "soco_elastico"));
        const isDeathBeam = fighter.raca && fighter.raca.tipoK === "death_beam";
        const baseCostK = isElastic
            ? CONFIG.ELASTICO_K.custoKi
            : (isDeathBeam ? ((CONFIG.DEATH_BEAM_K && CONFIG.DEATH_BEAM_K.custoKi) || 7) : CONFIG.combate.custoK);
        const costK = DA.getKiCost ? DA.getKiCost(fighter, baseCostK) : baseCostK;
        const costU = DA.getKiCost ? DA.getKiCost(fighter, CONFIG.HEAVY_U.COST) : CONFIG.HEAVY_U.COST;
        const espSkill = getSkillEspecial(fighter);
        const ultSkill = getSkillUltimate(fighter);
        const costBeam = DA.getKiCost ? DA.getKiCost(fighter, espSkill.custoKi) : espSkill.custoKi;
        const minGenki = DA.getKiCost ? DA.getKiCost(fighter, ultSkill.custoKi) : ultSkill.custoKi;
        const survivalKiGoal = getAISurvivalOKiGoal(fighter, diff, dist);
        const isSavingKiForHealO = survivalKiGoal > 0;
        const canSpendKiOffense = !isSavingKiForHealO;
        const canUseK = canSpendKiOffense && canAIUseSkillK(fighter, aiState) && !(moodMods.disciplineKiHold && kiRatio < 0.45 && !isElastic);
        const kMaxRange = isElastic
            ? (CONFIG.ELASTICO_K.alcance * (perfil.elasticoAlcanceMult || 1.0))
            : (isDeathBeam ? 780 : 680);

        const aggroScale = (diff === 3 ? 1.25 : (diff === 2 ? 1.0 : 0.65)) * (aiState.storyAggroMult || 1.0);
        const dirToTarget = {
            x: (target.x - fighter.x) / (dist || 1),
            y: ((target.y + target.floatOffsetY) - (fighter.y + fighter.floatOffsetY)) / (dist || 1),
            active: true
        };

        const cfgU = typeof DA.getPesadoUConfig === "function" ? DA.getPesadoUConfig(fighter) : null;
        const grabReach = typeof DA.getGrabReach === "function"
            ? DA.getGrabReach(fighter)
            : (CONFIG.HEAVY_U.GRAB_RANGE * (fighter.escalaFisica || 1.0));
        const hasExtendedGrab = Boolean(cfgU && (cfgU.rangedGrab || (cfgU.grabReachMult && cfgU.grabReachMult > 1.05)));
        const heavyChargeForU = (() => {
            const vType = cfgU && cfgU.visualType ? cfgU.visualType : "";
            const isHeavyImpact = vType === "colossus_slam" || vType === "brutal_ram" || vType === "hakai_rush" || vType === "imperial_pierce";
            const baseCharge = isHeavyImpact ? (diff === 3 ? 0.68 : 0.45) : (diff === 3 ? 0.50 : 0.30);
            return clamp(baseCharge, 0.22, 0.78);
        })();
        const traceClass = isAITracerEnabled()
            ? (act, rsn) => recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), act, rsn, dist)
            : null;

        // Se está economizando Ki para cura/sobrevivência [O], evita gastar Ki em golpes e carrega Ki em distância segura
        if (isSavingKiForHealO && dist > 195) {
            aiState.moveDir = computeDesiredMovement(fighter, target, 240, 360);
            aiState.moveTimer = 0.22;
            fighter.aiChargingKi = true;
            if (traceClass) traceClass("CHARGE_KI_FOR_HEAL", "economizando Ki para cura [O]");
            return;
        }

        // Saiyajin Furioso / Predador: Dragon Dash agressivo para encurtar distância
        if (canSpendKiOffense && moodMods.dashBonus > 0 && dist > 230 && kiRatio > 0.25 && Math.random() < moodMods.dashBonus * aggroScale) {
            fighter.estado = ESTADOS.DASH;
            aiState.dashTimer = diff === 3 ? 0.36 : 0.26;
            if (traceClass) traceClass("DASH_AGGRO", "Dragon Dash ofensivo (humor " + moodMods.mood + ")");
            return;
        }

        // Namekuseijin / Shin-jin: aproveita alcance estendido de Agarrão Esticado / Prisão Telecinética
        if (canSpendKiOffense && hasExtendedGrab && !targetIsColosso && dist <= grabReach && fighter.cooldownU <= 0 && fighter.ki >= costU &&
            Math.random() < 0.42 * aggroScale * heavyBias &&
            tryAIAerialGrab(fighter, target, aiState, diff)) {
            if (traceClass) traceClass("GRAB_U", "agarrão estendido [U]");
            return;
        }

        // Pressão para derrubar Esferas do Dragão de quem está carregando (especialmente >= 5)
        if (canSpendKiOffense && oppBalls >= 1 && dist <= Math.max(spinRange, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU) {
            const stealChance = clamp((oppBalls >= 5 ? 0.62 : 0.30) * aggroScale, 0.10, 0.85);
            if (Math.random() < stealChance) {
                if (!targetIsColosso && dist <= grabReach && (target.estado === ESTADOS.DEFENDENDO || Math.random() < 0.55) &&
                    tryAIAerialGrab(fighter, target, aiState, diff)) {
                    if (traceClass) traceClass("GRAB_U", "agarrão [U] para derrubar esferas");
                    return;
                }
                fighter.heavyChargeRatio = heavyChargeForU;
                DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
                if (traceClass) traceClass("HEAVY_U", "golpe pesado [U] para derrubar esferas");
                return;
            }
        }

        if (canSpendKiOffense && tryAIArchetypeSkillI(fighter, target, dist, diff, aiState, aggroScale, espSkill, ultSkill, costBeam, minGenki, kiRatio)) {
            aiState.moveDir = computeDesiredMovement(fighter, target, 120 * distMinMult, 320 * distMaxMult);
            aiState.moveTimer = 0.24;
            if (traceClass) {
                if (fighter.estado === ESTADOS.CARREGANDO_GENKI) {
                    traceClass("CHARGE_ULTIMATE", "carregando ultimate: " + ultSkill.nome);
                } else {
                    traceClass("SPECIAL_I", "especial arquétipo [I]: " + espSkill.nome);
                }
            }
            return;
        }

        if (clsId === "duelista") {
            aiState.moveDir = computeDesiredMovement(fighter, target, 55 * distMinMult, 130 * distMaxMult);
            aiState.moveTimer = 0.24;

            if (dist > 340 && kiRatio > 0.32 && Math.random() < 0.34 * aggroScale * meleeBias) {
                fighter.estado = ESTADOS.DASH;
                aiState.dashTimer = diff === 3 ? 0.36 : 0.26;
                if (traceClass) traceClass("DASH", "aproximação rápida (Duelista)");
                return;
            }

            if (canAITeleport(fighter) && kiRatio > 0.25 && Math.random() < (0.20 * aggroScale + (moodMods.teleportBonus || 0))) {
                const tpDir = dist > 220
                    ? { x: 0, y: 0, active: false }
                    : { x: -dirToTarget.x, y: -0.6, active: true };
                if (executeAITeleport(fighter, target, tpDir, diff)) {
                    if (traceClass) traceClass("TELEPORT", "teleporte tático (Duelista)");
                    return;
                }
            }

            if (dist <= meleeRange && Math.random() < 0.72 * aggroScale * meleeBias) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
                if ((diff === 3 || targetIsColosso) && Math.random() < (targetIsColosso ? 0.78 : 0.35) * meleeBias) {
                    DA.queueMeleeAttack(fighter, target, dirToTarget);
                }
                if (traceClass) traceClass("MELEE_J", "combo corpo a corpo [J] (Duelista)");
                return;
            }

            if (dist > 110 && dist <= kMaxRange && canUseK && fighter.ki >= costK && Math.random() < (isElastic ? 0.36 : 0.45) * aggroScale * kiBias) {
                executeAISkillK(fighter, target, dirToTarget, aiState);
                if (traceClass) traceClass("SKILL_K", "pressão com Ki [K] (Duelista)");
                return;
            }

            const allowChargeD = !moodMods.disallowRetreatCharge || (fighter.raca && fighter.raca.id === "androide" && kiRatio < 0.15 && dist > 340);
            if (allowChargeD && kiRatio < 0.22 && dist > 260 && Math.random() < 0.32) {
                fighter.aiChargingKi = true;
            }
            if (traceClass) {
                traceClass(fighter.aiChargingKi ? "CHARGE_KI" : "REPOSITION", fighter.aiChargingKi ? "recarregando Ki em neutro (Duelista)" : "posicionamento ofensivo (Duelista)");
            }
            return;
        }

        if (clsId === "guerreiro") {
            aiState.moveDir = computeDesiredMovement(fighter, target, 90 * distMinMult, 260 * distMaxMult);
            aiState.moveTimer = 0.26;

            if (canAITeleport(fighter) && (moodMods.teleportBonus || 0) > 0 && kiRatio > 0.28 && dist < 240 && Math.random() < moodMods.teleportBonus) {
                if (executeAITeleport(fighter, target, { x: -dirToTarget.x, y: -0.5, active: true }, diff)) {
                    if (traceClass) traceClass("TELEPORT", "teleporte tático (Guerreiro)");
                    return;
                }
            }

            if (dist <= Math.max(meleeRange + 10, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU && Math.random() < 0.32 * aggroScale * heavyBias) {
                if (!targetIsColosso && dist <= grabReach && tryAIAerialGrab(fighter, target, aiState, diff)) {
                    if (traceClass) traceClass("GRAB_U", "agarrão [U] (Guerreiro)");
                    return;
                }
                if (targetIsColosso || dist > grabReach) {
                    fighter.heavyChargeRatio = heavyChargeForU;
                    DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
                    if (traceClass) traceClass("HEAVY_U", "golpe pesado [U] (Guerreiro)");
                    return;
                }
            }

            if (dist <= meleeRange + 5 && Math.random() < 0.58 * aggroScale * meleeBias) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
                if (targetIsColosso && diff >= 2) {
                    DA.queueMeleeAttack(fighter, target, dirToTarget);
                }
                if (traceClass) traceClass("MELEE_J", "combo corpo a corpo [J] (Guerreiro)");
                return;
            }

            if (dist > 130 && dist <= kMaxRange && canUseK && fighter.ki >= costK && Math.random() < (isElastic ? 0.34 : 0.42) * aggroScale * kiBias) {
                executeAISkillK(fighter, target, dirToTarget, aiState);
                if (traceClass) traceClass("SKILL_K", "ataque de Ki [K] (Guerreiro)");
                return;
            }

            if (espSkill.tipo !== "rajada_rapida" && espSkill.tipo !== "explosao_area" && dist > 220 && fighter.cooldownI <= 0 && fighter.ki >= costBeam && Math.random() < 0.24 * aggroScale * beamBias) {
                DA.startKamehameha(fighter, target);
                if (traceClass) traceClass("SPECIAL_I", "especial [I]: " + espSkill.nome);
                return;
            }

            const allowChargeG = !moodMods.disallowRetreatCharge || (fighter.raca && fighter.raca.id === "androide" && kiRatio < 0.15 && dist > 340);
            if (allowChargeG && kiRatio < 0.25 && dist > 240 && Math.random() < 0.35) {
                fighter.aiChargingKi = true;
            }
            if (traceClass) {
                traceClass(fighter.aiChargingKi ? "CHARGE_KI" : "REPOSITION", fighter.aiChargingKi ? "recarregando Ki em neutro (Guerreiro)" : "posicionamento de combate (Guerreiro)");
            }
            return;
        }

        if (clsId === "mago") {
            const magoMinDist = isElastic ? 240 : 320 * distMinMult;
            const magoMaxDist = isElastic ? 310 : 680 * distMaxMult;
            aiState.moveDir = computeDesiredMovement(fighter, target, magoMinDist, magoMaxDist);
            aiState.moveTimer = 0.28;

            if (isElastic) {
                // Majin + Mago de Ki: opera na faixa de 240-310 px (dentro dos 320 px do Soco Elástico) com foco em Especial I e autodefesa
                if (espSkill.tipo !== "rajada_rapida" && espSkill.tipo !== "explosao_area" && dist >= 115 && dist <= 920 && fighter.cooldownI <= 0 && fighter.ki >= costBeam && Math.random() < 0.72 * aggroScale * beamBias) {
                    DA.startKamehameha(fighter, target);
                    if (traceClass) traceClass("SPECIAL_I", "especial [I]: " + espSkill.nome + " (Mago Elástico)");
                    return;
                }

                if (ultSkill.tipo !== "explosao_area" && dist > 200 && fighter.cooldownI <= 0 && fighter.ki >= minGenki && kiRatio >= 0.65 && Math.random() < 0.36 * aggroScale * ultBias) {
                    const maxCharge = (ultSkill.tempoCargaMax || CONFIG.ESPECIAL_I.GENKI_MAX_CHARGE) * (perfil.ultimateCargaMult || 1.0);
                    fighter.estado = ESTADOS.CARREGANDO_GENKI;
                    fighter.iChargeTime = 0;
                    fighter.iChargeRatio = 0;
                    fighter.iMaxAnnounced = false;
                    aiState.chargingGenki = true;
                    aiState.genkiChargeElapsed = 0;
                    aiState.genkiTargetCharge = diff === 3 ? maxCharge * 0.80 : maxCharge * 0.56;
                    fighter.aiChargingKi = false;
                    DA.spawnBanner(`${ultSkill.nome} DE ${fighter.nome}!`, ultSkill.corAura || fighter.raca.corEnergia);
                    if (traceClass) traceClass("CHARGE_ULTIMATE", "carregando ultimate: " + ultSkill.nome);
                    return;
                }

                if (dist <= kMaxRange && dist >= 130 && canUseK && fighter.ki >= costK && Math.random() < 0.68 * aggroScale * kiBias) {
                    executeAISkillK(fighter, target, dirToTarget, aiState);
                    if (traceClass) traceClass("SKILL_K", "soco elástico [K] (Mago)");
                    return;
                }

                if (dist <= Math.max(spinRange, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU && Math.random() < 0.44 * aggroScale * heavyBias) {
                    if (!targetIsColosso && dist <= grabReach && (target.estado === ESTADOS.DEFENDENDO || Math.random() < 0.55) &&
                        tryAIAerialGrab(fighter, target, aiState, diff)) {
                        if (traceClass) traceClass("GRAB_U", "autodefesa agarrão [U] (Mago Elástico)");
                        return;
                    }
                    fighter.heavyChargeRatio = heavyChargeForU;
                    DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
                    if (traceClass) traceClass("HEAVY_U", "autodefesa pesado [U] (Mago Elástico)");
                    return;
                }

                if (dist <= meleeRange && Math.random() < 0.58 * aggroScale * meleeBias) {
                    DA.queueMeleeAttack(fighter, target, dirToTarget);
                    if (traceClass) traceClass("MELEE_J", "combo curto [J] (Mago Elástico)");
                    return;
                }

                if (dist < 140 && canAITeleport(fighter) && Math.random() < 0.36 * aggroScale) {
                    executeAITeleport(fighter, target, { x: -dirToTarget.x, y: -0.4, active: true }, diff);
                    if (traceClass) traceClass("TELEPORT", "recuo por teleporte (Mago Elástico)");
                    return;
                }

                const allowChargeEM = !moodMods.disallowRetreatCharge;
                if (allowChargeEM && kiRatio < 0.42 && dist > 270 && Math.random() < 0.42) {
                    fighter.aiChargingKi = true;
                }
                if (traceClass) {
                    traceClass(fighter.aiChargingKi ? "CHARGE_KI" : "REPOSITION", fighter.aiChargingKi ? "recarregando Ki (Mago Elástico)" : "mantendo faixa 240-310px (Mago Elástico)");
                }
                return;
            }

            if (canSpendKiOffense && ultSkill.tipo !== "explosao_area" && dist > 320 && fighter.cooldownI <= 0 && fighter.ki >= minGenki && kiRatio >= 0.68 && Math.random() < 0.28 * aggroScale * ultBias) {
                const maxCharge = (ultSkill.tempoCargaMax || CONFIG.ESPECIAL_I.GENKI_MAX_CHARGE) * (perfil.ultimateCargaMult || 1.0);
                fighter.estado = ESTADOS.CARREGANDO_GENKI;
                fighter.iChargeTime = 0;
                fighter.iChargeRatio = 0;
                fighter.iMaxAnnounced = false;
                aiState.chargingGenki = true;
                aiState.genkiChargeElapsed = 0;
                aiState.genkiTargetCharge = diff === 3 ? maxCharge * 0.85 : maxCharge * 0.58;
                fighter.aiChargingKi = false;
                DA.spawnBanner(`${ultSkill.nome} DE ${fighter.nome}!`, ultSkill.corAura || fighter.raca.corEnergia);
                if (traceClass) traceClass("CHARGE_ULTIMATE", "carregando ultimate: " + ultSkill.nome);
                return;
            }

            if (canSpendKiOffense && espSkill.tipo !== "rajada_rapida" && espSkill.tipo !== "explosao_area" && dist >= 165 && dist <= 920 && fighter.cooldownI <= 0 && fighter.ki >= costBeam && Math.random() < 0.42 * aggroScale * beamBias) {
                DA.startKamehameha(fighter, target);
                if (traceClass) traceClass("SPECIAL_I", "especial [I]: " + espSkill.nome);
                return;
            }

            if (dist <= kMaxRange && canUseK && fighter.ki >= costK && Math.random() < 0.56 * aggroScale * kiBias) {
                executeAISkillK(fighter, target, dirToTarget, aiState);
                if (traceClass) traceClass("SKILL_K", "rajada de Ki [K] (Mago)");
                return;
            }

            if (dist < 150 && canSpendKiOffense && canAITeleport(fighter) && Math.random() < 0.36 * aggroScale) {
                if (executeAITeleport(fighter, target, { x: -dirToTarget.x, y: -0.4, active: true }, diff)) {
                    if (traceClass) traceClass("TELEPORT", "recuo por teleporte (Mago encurralado)");
                    return;
                }
            }

            // Autodefesa do Mago de Ki quando encurralado a curta distância
            if (canSpendKiOffense && dist <= Math.max(spinRange, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU && Math.random() < 0.32 * aggroScale * heavyBias) {
                if (!targetIsColosso && dist <= grabReach && (target.estado === ESTADOS.DEFENDENDO || Math.random() < 0.50) &&
                    tryAIAerialGrab(fighter, target, aiState, diff)) {
                    if (traceClass) traceClass("GRAB_U", "autodefesa agarrão [U] (Mago)");
                    return;
                }
                fighter.heavyChargeRatio = heavyChargeForU;
                DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
                if (traceClass) traceClass("HEAVY_U", "autodefesa pesado [U] (Mago)");
                return;
            }

            if (dist <= meleeRange && Math.random() < 0.50 * aggroScale * meleeBias) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
                if (traceClass) traceClass("MELEE_J", "ataque corpo a corpo [J] (Mago)");
                return;
            }

            const allowChargeM = !moodMods.disallowRetreatCharge || (fighter.raca && fighter.raca.id === "androide" && kiRatio < 0.15 && dist > 340);
            if (allowChargeM && (fighter.ki < costBeam || kiRatio < 0.38) && dist > 260 && Math.random() < 0.48) {
                fighter.aiChargingKi = true;
            }
            if (traceClass) {
                traceClass(fighter.aiChargingKi ? "CHARGE_KI" : "REPOSITION", fighter.aiChargingKi ? "recarregando Ki à distância (Mago)" : "mantendo distância de zoneamento (Mago)");
            }
            return;
        }

        if (clsId === "juggernaut") {
            aiState.moveDir = computeDesiredMovement(fighter, target, 45 * distMinMult, 130 * distMaxMult);
            aiState.moveTimer = 0.24;

            // Dragon Dash para encurtar distância contra adversários móveis/à distância
            if (canSpendKiOffense && dist > 250 && kiRatio > 0.26 && Math.random() < 0.36 * aggroScale * meleeBias) {
                fighter.estado = ESTADOS.DASH;
                aiState.dashTimer = diff === 3 ? 0.36 : 0.26;
                if (traceClass) traceClass("DASH", "avanço Dragon Dash (Juggernaut)");
                return;
            }

            // Guarda somente sob pressão real do oponente (evita bloquear parado em neutro)
            const juggTargetAttacking =
                target.estado === ESTADOS.ATACANDO_J ||
                target.estado === ESTADOS.ATACANDO_U_GIRO ||
                target.estado === ESTADOS.ATACANDO_K_ELASTICO ||
                target.estado === ESTADOS.PREPARANDO_I;
            if (juggTargetAttacking && dist <= 210 && canAIGuard(fighter) && Math.random() < (diff === 3 ? 0.28 : 0.16) * guardBias) {
                const tryParryJ = fighter.parryCooldown <= 0 && Math.random() < (diff === 3 ? 0.45 : 0.20);
                startAIGuard(fighter, target, tryParryJ);
                if (traceClass) traceClass(tryParryJ ? "PARRY" : "GUARD", "guarda sob pressão (Juggernaut)");
                return;
            }

            // Pesado U agressivo (aproveita Super Armor em U e bônus +15%)
            if (canSpendKiOffense && dist <= Math.max(spinRange + 35, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU && Math.random() < 0.62 * aggroScale * heavyBias) {
                if (!targetIsColosso && dist <= grabReach && (target.estado === ESTADOS.DEFENDENDO || Math.random() < 0.48) &&
                    tryAIAerialGrab(fighter, target, aiState, diff)) {
                    if (traceClass) traceClass("GRAB_U", "agarrão [U] (Juggernaut)");
                    return;
                }
                fighter.heavyChargeRatio = heavyChargeForU;
                DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
                if (traceClass) traceClass("HEAVY_U", "golpe pesado com Super Armor [U]");
                return;
            }

            if (dist <= meleeRange + 10 && Math.random() < 0.74 * aggroScale * meleeBias) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
                if ((diff === 3 || targetIsColosso) && Math.random() < (targetIsColosso ? 0.80 : 0.45) * meleeBias) {
                    DA.queueMeleeAttack(fighter, target, dirToTarget);
                }
                if (traceClass) traceClass("MELEE_J", "combo brutal [J] (Juggernaut)");
                return;
            }

            if (dist <= Math.min(520, kMaxRange) && canUseK && fighter.ki >= costK && Math.random() < (isElastic ? 0.30 : 0.32) * aggroScale * kiBias) {
                executeAISkillK(fighter, target, dirToTarget, aiState);
                if (traceClass) traceClass("SKILL_K", "disparo de Ki [K] (Juggernaut)");
                return;
            }

            if (canSpendKiOffense && espSkill.tipo !== "rajada_rapida" && espSkill.tipo !== "explosao_area" && dist > 200 && dist <= 780 && fighter.cooldownI <= 0 && fighter.ki >= costBeam && Math.random() < 0.26 * aggroScale * beamBias) {
                DA.startKamehameha(fighter, target);
                if (traceClass) traceClass("SPECIAL_I", "especial [I]: " + espSkill.nome);
                return;
            }

            const allowChargeJ = !moodMods.disallowRetreatCharge || (fighter.raca && fighter.raca.id === "androide" && kiRatio < 0.15 && dist > 340);
            if (allowChargeJ && ((isSavingKiForHealO && dist > 240) || (kiRatio < 0.22 && dist > 290)) && Math.random() < (isSavingKiForHealO ? 0.55 : 0.26)) {
                fighter.aiChargingKi = true;
            }
            if (traceClass) {
                traceClass(fighter.aiChargingKi ? "CHARGE_KI" : "REPOSITION", fighter.aiChargingKi ? "recarregando Ki (Juggernaut)" : "pressionando espaço (Juggernaut)");
            }
            return;
        }

        // Classe "tatico": postura ativa de média distância, Parry/Deflect reativo e janela imediata de contra-ataque (+25%)
        const isTaticoCounter = (fighter.taticoParryBuffTimer || 0) > 0 || (aiState.taticoCounterWindow || 0) > 0;
        if (isTaticoCounter) {
            aiState.moveDir = computeDesiredMovement(fighter, target, 75, 185);
            aiState.moveTimer = 0.22;

            // Prioridade 1: Especial I aproveitando +25% pós-Parry/Deflect
            const canEspCounter = canSpendKiOffense && espSkill && fighter.cooldownI <= 0 && fighter.ki >= costBeam && (
                (espSkill.tipo === "explosao_area" && dist <= (espSkill.raioMax || 230)) ||
                (espSkill.tipo !== "explosao_area" && dist >= 120 && dist <= 880)
            );
            if (canEspCounter && (dist > meleeRange + 20 || Math.random() < (diff === 3 ? 0.44 : 0.30))) {
                DA.startKamehameha(fighter, target);
                if (traceClass) traceClass("SPECIAL_I", "contra-ataque +25% [I]: " + espSkill.nome);
                return;
            }

            // Prioridade 2: Pesado U em alcance
            if (canSpendKiOffense && dist <= Math.max(spinRange, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU &&
                (target.estado === ESTADOS.DEFENDENDO || Math.random() < 0.42 * aggroScale * heavyBias)) {
                if (!targetIsColosso && dist <= grabReach && (target.estado === ESTADOS.DEFENDENDO || hasExtendedGrab || Math.random() < 0.55) &&
                    tryAIAerialGrab(fighter, target, aiState, diff)) {
                    if (traceClass) traceClass("GRAB_U", "contra-ataque agarrão [U] (Tático)");
                    return;
                }
                fighter.heavyChargeRatio = heavyChargeForU;
                DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
                if (traceClass) traceClass("HEAVY_U", "contra-ataque pesado [U] (Tático)");
                return;
            }

            // Prioridade 3: Combo J imediato
            if (dist <= meleeRange + 15) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
                if (traceClass) traceClass("MELEE_J", "contra-ataque [J] (Tático)");
                return;
            }

            // Prioridade 4: Dragon Dash para fechar distância durante a janela de +25%
            if (canSpendKiOffense && (fighter.taticoParryBuffTimer || 0) > 0 && dist > meleeRange + 20 && dist <= 460 && kiRatio > 0.20 && Math.random() < (diff === 3 ? 0.58 : 0.38)) {
                fighter.estado = ESTADOS.DASH;
                aiState.dashTimer = diff === 3 ? 0.28 : 0.22;
                if (traceClass) traceClass("DASH", "Dragon Dash de contra-ataque (Tático)");
                return;
            }
        }

        aiState.moveDir = computeDesiredMovement(fighter, target, 155 * distMinMult, 325 * distMaxMult);
        aiState.moveTimer = 0.25;

        if (canSpendKiOffense && canAITeleport(fighter) && (moodMods.teleportBonus || 0) > 0 && kiRatio > 0.25 && dist < 240 && Math.random() < moodMods.teleportBonus) {
            if (executeAITeleport(fighter, target, { x: -dirToTarget.x, y: -0.5, active: true }, diff)) {
                if (traceClass) traceClass("TELEPORT", "teleporte tático");
                return;
            }
        }

        // Defesa pontual somente sob pressão real do oponente (evita tempo excessivo parado defendendo)
        const targetPressuring =
            target.estado === ESTADOS.ATACANDO_J ||
            target.estado === ESTADOS.ATACANDO_U_GIRO ||
            target.estado === ESTADOS.ATACANDO_K_ELASTICO ||
            target.estado === ESTADOS.DASH;
        if (!isTaticoCounter && dist <= 220 && canAIGuard(fighter) &&
            (targetPressuring ? Math.random() < (diff === 3 ? 0.38 : 0.24) * guardBias : Math.random() < (diff === 3 ? 0.08 : 0.05) * guardBias)) {
            const tryParry = fighter.parryCooldown <= 0 && Math.random() < ((diff === 3 ? 0.62 : 0.32) * guardBias + (moodMods.parryBonus || 0));
            startAIGuard(fighter, target, tryParry);
            if (traceClass) traceClass(tryParry ? "PARRY" : "GUARD", "guarda/parry tático");
            return;
        }

        if (canSpendKiOffense && dist <= Math.max(spinRange, grabReach) && fighter.cooldownU <= 0 && fighter.ki >= costU &&
            (target.estado === ESTADOS.DEFENDENDO || Math.random() < 0.30 * aggroScale * heavyBias)) {
            if (!targetIsColosso && dist <= grabReach && (target.estado === ESTADOS.DEFENDENDO || hasExtendedGrab || Math.random() < 0.6) &&
                tryAIAerialGrab(fighter, target, aiState, diff)) {
                if (traceClass) traceClass("GRAB_U", "agarrão [U] (Tático)");
                return;
            }
            fighter.heavyChargeRatio = heavyChargeForU;
            DA.releaseHeavySpinAttack(fighter, target, dirToTarget, false);
            if (traceClass) traceClass("HEAVY_U", "pesado [U] (Tático)");
            return;
        }

        if (dist <= meleeRange + 15 && Math.random() < 0.50 * aggroScale * meleeBias) {
            DA.queueMeleeAttack(fighter, target, dirToTarget);
            if (targetIsColosso && diff >= 2) {
                DA.queueMeleeAttack(fighter, target, dirToTarget);
            }
            if (traceClass) traceClass("MELEE_J", "combo corpo a corpo [J] (Tático)");
            return;
        }

        if (dist <= Math.min(480, kMaxRange) && canUseK && fighter.ki >= costK && Math.random() < (isElastic ? 0.38 : 0.48) * aggroScale * kiBias) {
            executeAISkillK(fighter, target, dirToTarget, aiState);
            if (traceClass) traceClass("SKILL_K", "disparo de Ki [K] (Tático)");
            return;
        }

        if (canSpendKiOffense && espSkill.tipo !== "rajada_rapida" && espSkill.tipo !== "explosao_area" && dist >= 210 && fighter.cooldownI <= 0 && fighter.ki >= costBeam && Math.random() < 0.25 * aggroScale * beamBias) {
            DA.startKamehameha(fighter, target);
            if (traceClass) traceClass("SPECIAL_I", "especial [I]: " + espSkill.nome);
            return;
        }

        const allowChargeT = !moodMods.disallowRetreatCharge || (fighter.raca && fighter.raca.id === "androide" && kiRatio < 0.15 && dist > 340);
        if (allowChargeT && ((isSavingKiForHealO && dist > 230) || (kiRatio < 0.28 && dist > 260)) && Math.random() < (isSavingKiForHealO ? 0.55 : 0.30)) {
            fighter.aiChargingKi = true;
        }
        if (traceClass) {
            traceClass(fighter.aiChargingKi ? "CHARGE_KI" : "REPOSITION", fighter.aiChargingKi ? "recarregando Ki (Tático)" : "controle de média distância (Tático)");
        }
    }

    function selectAITarget(fighter, aiState, diff, dt) {
        const oppFromHelper = typeof DA.getOpponent === "function" ? DA.getOpponent(fighter) : null;
        const enemies = typeof DA.getEnemiesOf === "function"
            ? DA.getEnemiesOf(fighter)
            : (oppFromHelper ? [oppFromHelper] : []);
        if (enemies.length <= 1) return oppFromHelper || enemies[0] || null;

        let curTarget = oppFromHelper || enemies[0];
        const allies = typeof DA.getAlliesOf === "function" ? DA.getAlliesOf(fighter) : [];
        const curDist = Math.hypot(curTarget.x - fighter.x, curTarget.y - fighter.y);

        // Prioriza inimigo carregando/disparando Especial I ou Ultimate se livre
        const castingEnemy = enemies.find((e) =>
            e &&
            (e.estado === ESTADOS.PREPARANDO_I || e.estado === ESTADOS.CARREGANDO_GENKI || e.estado === ESTADOS.DISPARANDO_BEAM)
        );
        if (castingEnemy && castingEnemy !== curTarget && aiState.targetSwitchCooldown <= 0) {
            if (allies.length === 0 || Math.random() < (diff === 3 ? 0.85 : 0.65)) {
                fighter.targetId = castingEnemy.slotId || null;
                aiState.targetSwitchCooldown = 0.90;
                return castingEnemy;
            }
        }

        // Coordenação 2v2: se aliado já está engajado corpo a corpo com o alvo atual, trava no segundo inimigo livre
        if (allies.length > 0 && aiState.targetSwitchCooldown <= 0) {
            const ally = allies[0];
            const allyDistToCur = Math.hypot(ally.x - curTarget.x, ally.y - curTarget.y);
            const allyEngaged = allyDistToCur < 260 && (!ally.targetId || ally.targetId === curTarget.slotId);
            if (allyEngaged) {
                const other = enemies.find((e) => e !== curTarget);
                if (other && Math.random() < 0.78) {
                    fighter.targetId = other.slotId || null;
                    aiState.targetSwitchCooldown = 1.25;
                    return other;
                }
            }
        }

        // Em desvantagem numérica (ex.: Chefe Raditz 2v1): alterna alvo ao ser atacado pelas costas ou por proximidade
        if (allies.length === 0) {
            if (fighter.lastAttackerSlotId && (fighter.lastAttackerTimer || 0) > 0) {
                const attacker = enemies.find((e) => e && e.slotId === fighter.lastAttackerSlotId);
                if (attacker && attacker !== curTarget) {
                    const fromBehind = (attacker.x - fighter.x) * (fighter.facing || 1) < -15;
                    const attDist = Math.hypot(attacker.x - fighter.x, attacker.y - fighter.y);
                    if (fromBehind || attDist < curDist - 40) {
                        fighter.targetId = attacker.slotId || null;
                        aiState.targetSwitchCooldown = 0.75;
                        return attacker;
                    }
                }
            }
            if (aiState.targetSwitchCooldown <= 0) {
                let nearest = curTarget;
                let nearestDist = curDist;
                for (const e of enemies) {
                    const d = Math.hypot(e.x - fighter.x, e.y - fighter.y);
                    if (d < nearestDist) {
                        nearestDist = d;
                        nearest = e;
                    }
                }
                if (nearest !== curTarget && nearestDist < curDist - 95) {
                    fighter.targetId = nearest.slotId || null;
                    aiState.targetSwitchCooldown = 0.85;
                    return nearest;
                }
            }
        }

        return curTarget;
    }

    function updateFighterAI(fighter, targetArg, dt, dificuldade = 2) {
        if (!fighter) return;
        const aiState = getAIState(fighter);
        fighter.aiDirInput = aiState.moveDir;

        if ((aiState.targetSwitchCooldown || 0) > 0) {
            aiState.targetSwitchCooldown = Math.max(0, aiState.targetSwitchCooldown - dt);
        }

        const rawDiff = clamp(Math.round(dificuldade || gameState.aiDificuldade || 2), 1, 3);
        const storyProfile = resolveStoryStaircaseProfile(fighter, rawDiff);
        const diff = storyProfile.diff;
        aiState.storyAggroMult = storyProfile.aggroMult;
        const target = selectAITarget(fighter, aiState, diff, dt) || targetArg || (typeof DA.getOpponent === "function" ? DA.getOpponent(fighter) : null);
        if (!target) {
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, null, aiState, resolveAITacticalState(fighter, aiState), "WAIT_TARGET", "aguardando alvo válido", 0);
            }
            return;
        }

        // Atraso de reação humanizado antes de acionar agarrão [U] quando o alvo entra no alcance
        const grabReachNow = typeof DA.getGrabReach === "function"
            ? DA.getGrabReach(fighter)
            : ((CONFIG.grabRangeBase !== undefined ? CONFIG.grabRangeBase : CONFIG.HEAVY_U.GRAB_RANGE) * (fighter.escalaFisica || 1.0));
        const rawDistToTarget = Math.hypot(target.x - fighter.x, (target.y + (target.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0)));
        if (rawDistToTarget <= grabReachNow && !fighter.knockedOut && !target.knockedOut) {
            aiState.grabRangeElapsed = (aiState.grabRangeElapsed || 0) + dt;
        } else {
            aiState.grabRangeElapsed = 0;
        }

        // Janela natural de respiro após concluir sequência de 4 hits de J (Fácil e Médio)
        if ((aiState.comboBreathTimer || 0) > 0) {
            aiState.comboBreathTimer = Math.max(0, aiState.comboBreathTimer - dt);
        }
        if (fighter.estado === ESTADOS.ATACANDO_J && fighter.comboPasso === 4) {
            aiState.wasInCombo4 = true;
        } else if (aiState.wasInCombo4 && fighter.estado !== ESTADOS.ATACANDO_J) {
            aiState.wasInCombo4 = false;
            if (diff <= 2) {
                aiState.comboBreathTimer = diff === 1
                    ? (0.45 + Math.random() * 0.10)
                    : (0.35 + Math.random() * 0.15);
            }
        }
        if (fighter.estado !== ESTADOS.HITSTUN) {
            aiState.comboBreakerRolled = false;
        }

        // Controle de frequência do Teleporte (L) na IA
        if ((fighter.aiTeleportCooldown || 0) > 0) {
            fighter.aiTeleportCooldown = Math.max(0, fighter.aiTeleportCooldown - dt);
        }

        // Decrementa o cooldown de defesa da IA e janela de contra-ataque do Tático a cada frame
        if ((fighter.aiGuardCooldown || 0) > 0) {
            fighter.aiGuardCooldown = Math.max(0, fighter.aiGuardCooldown - dt);
        }
        if ((aiState.taticoCounterWindow || 0) > 0) {
            aiState.taticoCounterWindow = Math.max(0, aiState.taticoCounterWindow - dt);
        }
        if ((aiState.reactiveOCooldown || 0) > 0) {
            aiState.reactiveOCooldown = Math.max(0, aiState.reactiveOCooldown - dt);
        }
        if ((aiState.fusionDecisionCooldown || 0) > 0) {
            aiState.fusionDecisionCooldown = Math.max(0, aiState.fusionDecisionCooldown - dt);
        }

        // Intervalo extra (~0.35s) entre usos seguidos do Soco Elástico K do Majin
        if (fighter.kiBlastCooldown <= 0 && aiState.elasticKExtraCooldown > 0) {
            aiState.elasticKExtraCooldown = Math.max(0, aiState.elasticKExtraCooldown - dt);
        }

        if (fighter.estado !== ESTADOS.CAINDO_ARREMESSO) {
            aiState.airRecoveryRolled = false;
        }

        if (gameState.matchOver || fighter.knockedOut || target.knockedOut) {
            fighter.aiChargingKi = false;
            fighter.aiGuardDuration = 0;
            aiState.chargingGenki = false;
            aiState.beamCounterRolled = false;
            aiState.moveDir.x = 0;
            aiState.moveDir.y = 0;
            aiState.moveDir.active = false;
            if (isAITracerEnabled()) {
                const act = fighter.knockedOut ? "KO" : (gameState.matchOver ? "MATCH_OVER" : "TARGET_KO");
                const rsn = fighter.knockedOut ? "lutador nocauteado" : (gameState.matchOver ? "luta encerrada" : "oponente nocauteado");
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), act, rsn, rawDistToTarget);
            }
            return;
        }

        const isTrainingDummy =
            fighter === gameState.enemy &&
            (gameState.selectedMode === "TREINO" || gameState.gameMode === "TREINO");

        // Recuperação Aérea pela IA durante CAINDO_ARREMESSO
        if (fighter.estado === ESTADOS.CAINDO_ARREMESSO) {
            fighter.aiChargingKi = false;
            fighter.aiGuardDuration = 0;
            aiState.chargingGenki = false;
            let recovered = false;
            if (!isTrainingDummy &&
                fighter.canAirRecover &&
                !aiState.airRecoveryRolled &&
                fighter.ki >= CONFIG.QUEDA_ALTURA.custoKiAirRecovery) {
                aiState.airRecoveryRolled = true;
                const chance = AIR_RECOVERY_CHANCE[diff] !== undefined ? AIR_RECOVERY_CHANCE[diff] : 0.55;
                if (Math.random() < chance && typeof DA.attemptAirRecovery === "function") {
                    DA.attemptAirRecovery(fighter);
                    recovered = fighter.estado !== ESTADOS.CAINDO_ARREMESSO;
                }
            }
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), recovered ? "AIR_RECOVERY" : "FALLING", recovered ? "recuperação aérea executada" : "em queda de arremesso", rawDistToTarget);
            }
            return;
        }

        if (fighter.estado === ESTADOS.HITSTUN) {
            fighter.aiChargingKi = false;
            fighter.aiGuardDuration = 0;
            aiState.chargingGenki = false;
            let brokeCombo = false;
            const minCbHits = CONFIG.comboBreakerMinHits !== undefined ? CONFIG.comboBreakerMinHits : 2;
            if (!isTrainingDummy &&
                !aiState.comboBreakerRolled &&
                (fighter.hitstunTimer || 0) > 0 &&
                (fighter.comboHitsTaken || 0) >= minCbHits &&
                (fighter.comboBreakerCd || 0) <= 0 &&
                typeof DA.attemptComboBreaker === "function") {
                aiState.comboBreakerRolled = true;
                const cbChance = diff === 1 ? 0 : (diff === 2 ? ((fighter.ki || 0) >= 42 ? 0.25 : 0) : ((fighter.ki || 0) >= 36 ? 0.45 : 0));
                if (cbChance > 0 && Math.random() < cbChance) {
                    DA.attemptComboBreaker(fighter, target);
                    brokeCombo = fighter.estado !== ESTADOS.HITSTUN;
                }
            }
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), brokeCombo ? "COMBO_BREAKER" : "HITSTUN", brokeCombo ? "quebra de combo executada" : "sofrendo hitstun", rawDistToTarget);
            }
            return;
        }

        if (fighter.fusionSequenceLock ||
            fighter.estado === ESTADOS.BEAM_CLASH ||
            fighter.estado === ESTADOS.AGARRADO ||
            fighter.estado === ESTADOS.AGARRANDO ||
            fighter.estado === ESTADOS.ATORDOADO ||
            fighter.estado === ESTADOS.KNOCKBACK ||
            fighter.estado === ESTADOS.LANCANDO_GENKI ||
            fighter.estado === ESTADOS.PREPARANDO_I ||
            fighter.estado === ESTADOS.DISPARANDO_BEAM ||
            fighter.estado === ESTADOS.ATACANDO_U_GIRO ||
            fighter.estado === ESTADOS.ATACANDO_K_ELASTICO) {
            fighter.aiChargingKi = false;
            fighter.aiGuardDuration = 0;
            aiState.chargingGenki = false;
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "ACTION_LOCKED", fighter.fusionSequenceLock ? "sequência de fusão" : ("executando " + fighter.estado), rawDistToTarget);
            }
            return;
        }

        // Carga da Ultimate disparada pelo atalho de teste [Y] no Treino
        if (fighter.estado === ESTADOS.CARREGANDO_GENKI && !aiState.chargingGenki) {
            const ult = getSkillUltimate(fighter);
            const maxCharge = ult.tempoCargaMax || CONFIG.ESPECIAL_I.GENKI_ENEMY_CHARGE_TIME;
            fighter.iChargeTime += dt;
            fighter.iChargeRatio = clamp(fighter.iChargeTime / maxCharge, 0, 1);
            fighter.aiGenkiTimer -= dt;
            if (target.x > fighter.x + 6) fighter.facing = 1;
            else if (target.x < fighter.x - 6) fighter.facing = -1;

            const launched = fighter.aiGenkiTimer <= 0;
            if (launched) {
                DA.launchGenkiDama(fighter, target, null);
            }
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), launched ? "LAUNCH_ULTIMATE" : "CHARGE_ULTIMATE", "ultimate de teste [Y]: " + ult.nome, rawDistToTarget);
            }
            return;
        }

        // Modo TREINO: boneco parado com [B] defesa e olhar para o jogador
        if (isTrainingDummy) {
            fighter.aiChargingKi = false;
            fighter.aiGuardDuration = 0;
            aiState.moveDir.x = 0;
            aiState.moveDir.y = 0;
            aiState.moveDir.active = false;
            fighter.estado = (gameState.enemyDummyDefend && !fighter.defesaExausta) ? ESTADOS.DEFENDENDO : ESTADOS.LIVRE;
            if (target.x > fighter.x + 6) fighter.facing = 1;
            else if (target.x < fighter.x - 6) fighter.facing = -1;
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, "TREINO", fighter.estado === ESTADOS.DEFENDENDO ? "DUMMY_DEFEND" : "DUMMY_IDLE", "boneco de treino", rawDistToTarget);
            }
            return;
        }

        // --- MODO CONFRONTO (P1_VS_CPU ou CPU_VS_CPU) ---

        // Mantém carga da Ultimate iniciada pela IA
        if (aiState.chargingGenki) {
            if (fighter.estado !== ESTADOS.CARREGANDO_GENKI) {
                aiState.chargingGenki = false;
                aiState.genkiChargeElapsed = 0;
            } else {
                const ult = getSkillUltimate(fighter);
                const maxCharge = (ult.tempoCargaMax || CONFIG.ESPECIAL_I.GENKI_MAX_CHARGE) * (getPerfil(fighter).ultimateCargaMult || 1.0);
                aiState.genkiChargeElapsed += dt;
                fighter.iChargeTime = aiState.genkiChargeElapsed;
                fighter.iChargeRatio = clamp(aiState.genkiChargeElapsed / maxCharge, 0, 1);
                fighter.facing = target.x >= fighter.x ? 1 : -1;

                let shouldDetonate = aiState.genkiChargeElapsed >= aiState.genkiTargetCharge;
                if (!shouldDetonate && ult.tipo === "explosao_area") {
                    const minCharge = CONFIG.ESPECIAL_I.GENKI_MIN_CHARGE || 0.25;
                    const distNow = Math.hypot(target.x - fighter.x, (target.y + target.floatOffsetY) - (fighter.y + fighter.floatOffsetY));
                    const earlyRadius = Math.max(125, (ult.raioBase || 165) * 0.85);
                    if (aiState.genkiChargeElapsed >= minCharge && distNow <= earlyRadius) {
                        shouldDetonate = true;
                    }
                }

                if (shouldDetonate) {
                    aiState.chargingGenki = false;
                    aiState.genkiChargeElapsed = 0;
                    DA.launchGenkiDama(fighter, target, null);
                }
                if (isAITracerEnabled()) {
                    recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), shouldDetonate ? "LAUNCH_ULTIMATE" : "CHARGE_ULTIMATE", (shouldDetonate ? "lançando ultimate: " : "carregando ultimate: ") + ult.nome, rawDistToTarget);
                }
                return;
            }
        }

        // 1. Instinto de Contra-Feixe (prioridade sobre defender ou teleportar)
        if (tryAICounterBeam(fighter, target, diff, aiState)) {
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "COUNTER_BEAM", "contra-feixe em reação ao oponente", rawDistToTarget);
            }
            return;
        }

        if (aiState.dashTimer > 0) {
            aiState.dashTimer = Math.max(0, aiState.dashTimer - dt);
            if (aiState.dashTimer <= 0 && fighter.estado === ESTADOS.DASH) {
                fighter.estado = ESTADOS.LIVRE;
            }
        }

        // 2. Ritmo Defensivo Fluido: controla duração curta da guarda e contra-ataque imediato do Tático
        if (fighter.estado === ESTADOS.DEFENDENDO) {
            fighter.aiGuardDuration = Math.max(0, (fighter.aiGuardDuration || 0) - dt);
            fighter.facing = target.x >= fighter.x ? 1 : -1;

            const isTaticoClass = fighter.classe && fighter.classe.id === "tatico";
            let taticoTriggeredCounter = false;
            if (isTaticoClass) {
                const curBlocks = (fighter.stats && fighter.stats.bloqueios) || 0;
                const curParries = (fighter.stats && fighter.stats.parries) || 0;
                const curDeflects = (fighter.stats && fighter.stats.deflects) || 0;
                if (curParries > (aiState.lastGuardParries || 0) ||
                    curDeflects > (aiState.lastGuardDeflects || 0) ||
                    curBlocks > (aiState.lastGuardBlocks || 0) ||
                    (fighter.taticoParryBuffTimer || 0) > 0) {
                    aiState.lastGuardBlocks = curBlocks;
                    aiState.lastGuardParries = curParries;
                    aiState.lastGuardDeflects = curDeflects;
                    taticoTriggeredCounter = true;
                }
            }

            if (taticoTriggeredCounter || fighter.defesaExausta || fighter.aiGuardDuration <= 0 || getGuardRatio(fighter) < 0.35) {
                releaseAIGuardAndAct(fighter, target, diff, aiState, taticoTriggeredCounter);
            } else if (isAITracerEnabled()) {
                recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), (fighter.parryTimer || 0) > 0 ? "PARRY_WINDOW" : "GUARD_HOLD", "mantendo guarda defensiva", rawDistToTarget);
            }
            return;
        }

        if (aiState.moveTimer > 0) {
            aiState.moveTimer = Math.max(0, aiState.moveTimer - dt);
            if (aiState.moveTimer <= 0) {
                aiState.moveDir.x = 0;
                aiState.moveDir.y = 0;
                aiState.moveDir.active = false;
            }
        }

        if (fighter.aiChargingKi) {
            const distNow = Math.hypot(target.x - fighter.x, target.y - fighter.y);
            const cfgOCharge = (diff >= 2 && (fighter.cooldownO || 0) <= 0 && typeof DA.getSkillOConfig === "function")
                ? DA.getSkillOConfig(fighter)
                : null;
            const readyToHealNow = Boolean(
                cfgOCharge &&
                cfgOCharge.tipo === "recurso" &&
                (
                    cfgOCharge.subtipo === "cura_majin" ||
                    cfgOCharge.subtipo === "cura_divina" ||
                    cfgOCharge.subtipo === "retrocesso_temporal" ||
                    cfgOCharge.subtipo === "corpo_imortal" ||
                    (cfgOCharge.subtipo === "autorreparo_gete" && (fighter.metalRepairUsos || 0) < (cfgOCharge.maxUsos || 2))
                ) &&
                fighter.ki >= (cfgOCharge.custoKi || 35) &&
                (fighter.hpMax > 0 && (fighter.hp / fighter.hpMax) < (cfgOCharge.subtipo === "autorreparo_gete" ? 0.55 : 0.62))
            );
            if (readyToHealNow) {
                fighter.aiChargingKi = false;
                if (fighter.estado === ESTADOS.CARREGANDO_KI) fighter.estado = ESTADOS.LIVRE;
                if (tryAISkillO(fighter, target, diff, null, distNow)) {
                    recordSkillODebug(fighter, target, aiState, distNow, null);
                    return;
                }
            } else if (fighter.ki >= fighter.kiMax || distNow < 190) {
                fighter.aiChargingKi = false;
                if (fighter.estado === ESTADOS.CARREGANDO_KI) fighter.estado = ESTADOS.LIVRE;
            }
        }

        // Reação defensiva em Médio (2) e Difícil (3)
        if (diff >= 2 && fighter.estado !== ESTADOS.CARREGANDO_KI && (!DA.isActionLocked || !DA.isActionLocked(fighter))) {
            const threat = detectIncomingThreat(fighter, target);
            if (threat) {
                const distNow = Math.hypot(target.x - fighter.x, target.y - fighter.y);
                const cfgO = typeof DA.getSkillOConfig === "function" ? DA.getSkillOConfig(fighter) : null;
                if ((aiState.reactiveOCooldown || 0) <= 0 && cfgO && (cfgO.subtipo === "barreira_energia" || cfgO.subtipo === "barreira_celestial" || cfgO.subtipo === "ocarina_barreira" || cfgO.subtipo === "autorreparo_gete" || cfgO.subtipo === "teleporte_blocos" || cfgO.subtipo === "kai_kai" || cfgO.subtipo === "corpo_imortal" || cfgO.subtipo === "retrocesso_temporal" || cfgO.subtipo === "cura_majin" || cfgO.subtipo === "cura_divina")) {
                    aiState.reactiveOCooldown = diff === 3 ? 0.18 : 0.30;
                    if (tryAISkillO(fighter, target, diff, threat, distNow)) {
                        recordSkillODebug(fighter, target, aiState, distNow, threat);
                        return;
                    }
                }
                const savingHealKi = getAISurvivalOKiGoal(fighter, diff, distNow) > 0;
                if ((!savingHealKi || threat.kind === "genki") && tryAITeleportEvade(fighter, target, threat, diff)) {
                    if (isAITracerEnabled()) {
                        recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), "TELEPORT_EVADE", "esquiva por teleporte (" + threat.kind + ")", distNow);
                    }
                    return;
                }
                if (tryAIParryOrDefend(fighter, target, threat, diff)) {
                    if (isAITracerEnabled()) {
                        recordAIDebug(fighter, target, aiState, resolveAITacticalState(fighter, aiState), (fighter.parryTimer || 0) > 0 ? "PARRY" : "GUARD", "defesa reativa (" + threat.kind + ")", distNow);
                    }
                    return;
                }
            }
        }

        aiState.decisionTimer -= dt;
        if (aiState.decisionTimer > 0) {
            if (isAITracerEnabled()) {
                refreshAIDebugScalars(fighter, target, aiState, rawDistToTarget);
            }
            return;
        }

        aiState.decisionTimer = (DECISION_INTERVAL[diff] || 0.22) * storyProfile.decisionIntervalMult;

        const effectiveTarget = resolveAITargetWithZanzokenBait(fighter, target, aiState, diff, DECISION_INTERVAL[diff] || 0.22);
        const dist = Math.hypot(effectiveTarget.x - fighter.x, effectiveTarget.y - fighter.y);
        fighter.facing = effectiveTarget.x >= fighter.x ? 1 : -1;

        if (gameState.team2v2 && gameState.team2v2.active && gameState.team2v2.storyRelayAllowed && !gameState.matchOver && !gameState.beamClash) {
            const t2 = gameState.team2v2;
            const teamNum = fighter === gameState.enemy ? 2 : 1;
            const fighters = teamNum === 2 ? t2.p2Fighters : t2.p1Fighters;
            const activeIdx = teamNum === 2 ? (t2.p2ActiveIdx || 0) : (t2.p1ActiveIdx || 0);
            const partner = Array.isArray(fighters) ? fighters[activeIdx === 0 ? 1 : 0] : null;
            const tagCd = teamNum === 2 ? (t2.p2TagCooldown || 0) : (t2.p1TagCooldown || 0);
            const assistCd = teamNum === 2 ? (t2.p2AssistCooldown || 0) : (t2.p1AssistCooldown || 0);

            if (partner && !partner.knockedOut && partner.hp > 0) {
                const activeHpPct = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;
                const partnerHpPct = partner.hpMax > 0 ? (partner.hp / partner.hpMax) : 0;
                if (tagCd <= 0 && activeHpPct < 0.32 && partnerHpPct > 0.50 && typeof DA.attemptTagSwitch === "function") {
                    if (DA.attemptTagSwitch(teamNum)) {
                        if (isAITracerEnabled()) {
                            recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "TAG_SWITCH", "troca tática 2v2 (HP baixo)", dist);
                        }
                        return;
                    }
                }
                if (assistCd <= 0 && !t2.activeAssist && fighter.ki >= 40 && dist > 260 && typeof DA.triggerPartnerAssist === "function") {
                    const assistChance = diff === 3 ? 0.42 : (diff === 2 ? 0.25 : 0.12);
                    if (Math.random() < assistChance) {
                        DA.triggerPartnerAssist(teamNum);
                    }
                }
            }
        }

        if (DA.isActionLocked && DA.isActionLocked(fighter)) {
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "ACTION_LOCKED", "executando " + fighter.estado, dist);
            }
            return;
        }
        if (fighter.estado === ESTADOS.ATACANDO_J) {
            if (target.colosso && diff >= 2 && fighter.comboPasso >= 1 && fighter.comboPasso < 4 && fighter.jBufferTimer <= 0) {
                const maxReach = 175 + (fighter.colosso ? 45 : 0);
                if (dist <= maxReach) {
                    const clsId = fighter.classe ? fighter.classe.id : "guerreiro";
                    if (clsId === "guerreiro" && fighter.comboPasso === 3) {
                        const costU = DA.getKiCost ? DA.getKiCost(fighter, CONFIG.HEAVY_U.COST) : CONFIG.HEAVY_U.COST;
                        const esp = getSkillEspecial(fighter);
                        const costI = DA.getKiCost ? DA.getKiCost(fighter, esp.custoKi) : esp.custoKi;
                        if (fighter.cooldownI <= 0 && fighter.ki >= costI && Math.random() < 0.42) {
                            fighter.attackTimer = 0;
                            fighter.comboPasso = 0;
                            fighter.comboWindowTimer = 0;
                            DA.startKamehameha(fighter, effectiveTarget, true);
                            if (isAITracerEnabled()) {
                                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "CANCEL_SPECIAL_I", "cancelamento de combo [J->I] em Colosso", dist);
                            }
                            return;
                        }
                        if (fighter.cooldownU <= 0 && fighter.ki >= costU && Math.random() < 0.50) {
                            fighter.attackTimer = 0;
                            fighter.comboPasso = 0;
                            fighter.comboWindowTimer = 0;
                            fighter.heavyChargeRatio = 0.35;
                            DA.releaseHeavySpinAttack(fighter, effectiveTarget, {
                                x: (effectiveTarget.x - fighter.x) / (dist || 1),
                                y: ((effectiveTarget.y + effectiveTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY)) / (dist || 1),
                                active: true
                            }, true);
                            if (isAITracerEnabled()) {
                                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "CANCEL_HEAVY_U", "cancelamento de combo [J->U] em Colosso", dist);
                            }
                            return;
                        }
                    }
                    DA.queueMeleeAttack(fighter, effectiveTarget, {
                        x: (effectiveTarget.x - fighter.x) / (dist || 1),
                        y: ((effectiveTarget.y + effectiveTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY)) / (dist || 1),
                        active: true
                    });
                }
            }
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "MELEE_COMBO_J", "executando combo [J]", dist);
            }
            return;
        }
        if (fighter.estado === ESTADOS.ATACANDO_U_CARGA) {
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "CHARGE_HEAVY_U", "carregando golpe pesado [U]", dist);
            }
            return;
        }

        if ((aiState.fusionDecisionCooldown || 0) <= 0 &&
            typeof DA.getAvailableFusions === "function" &&
            typeof DA.startTeamFusion === "function") {
            const availFusions = DA.getAvailableFusions(fighter);
            if (Array.isArray(availFusions) && availFusions.length > 0) {
                const partner = typeof DA.getFusionPartner === "function" ? DA.getFusionPartner(fighter) : null;
                const myHpPct = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;
                const partnerHpPct = (partner && partner.hpMax > 0) ? (partner.hp / partner.hpMax) : 1;
                const bothHighKi = (fighter.ki || 0) >= 85 && partner && (partner.ki || 0) >= 85;
                if (myHpPct < 0.65 || partnerHpPct < 0.65 || bothHighKi) {
                    aiState.fusionDecisionCooldown = 2.5;
                    const fusionChance = diff === 3 ? 0.65 : (diff === 2 ? 0.42 : 0.25);
                    if (Math.random() < fusionChance) {
                        const chosen = availFusions[Math.floor(Math.random() * availFusions.length)];
                        if (chosen && chosen.method && DA.startTeamFusion(fighter, chosen.method)) {
                            fighter.aiChargingKi = false;
                            if (isAITracerEnabled()) {
                                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "FUSION", "fusão de equipe: " + chosen.method, dist);
                            }
                            return;
                        }
                    }
                }
            }
        }

        if (tryAISkillO(fighter, effectiveTarget, diff, null, dist)) {
            recordSkillODebug(fighter, effectiveTarget, aiState, dist, null);
            return;
        }

        if (fighter.aiChargingKi && getAISurvivalOKiGoal(fighter, diff, dist) > 0 && dist > 195) {
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "CHARGE_KI_FOR_HEAL", "carregando Ki para cura [O]", dist);
            }
            return;
        }
        fighter.aiChargingKi = false;
        if (tryAIInteractWithDragonBalls(fighter, effectiveTarget, dist, diff, aiState)) return;
        if (tryAIInteractWithDrop(fighter, effectiveTarget, dist, diff, aiState)) return;
        if ((aiState.comboBreathTimer || 0) > 0) {
            aiState.moveDir = computeDesiredMovement(fighter, effectiveTarget, 140, 260);
            aiState.moveTimer = 0.20;
            if (isAITracerEnabled()) {
                recordAIDebug(fighter, effectiveTarget, aiState, resolveAITacticalState(fighter, aiState), "COMBO_BREATH", "respiro tático pós-combo", dist);
            }
            return;
        }
        decideByClass(fighter, effectiveTarget, dist, diff, aiState);
    }

    function updateEnemyAI(dt) {
        const diff = (gameState.p2Config && gameState.p2Config.aiDificuldade)
            ? gameState.p2Config.aiDificuldade
            : gameState.aiDificuldade;
        updateFighterAI(gameState.enemy, gameState.player, dt, diff);
    }

    Object.assign(DA, {
        resetAIRuntime,
        updateCombatMood,
        toggleEnemyDefenseMode,
        triggerEnemyTestKiBlast,
        triggerEnemyTestGenkiDama,
        updateFighterAI,
        updateEnemyAI,
        chooseAIWish
    });
})();