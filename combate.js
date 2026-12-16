(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});
    const {
        ESTADOS,
        HABILIDADES,
        RACAS,
        CLASSES,
        PERSONAGENS,
        CONFIG,
        DROPS_ARENA,
        COMBO_STEPS,
        MODIFICADORES,
        TRANSFORMACOES_E_RECURSOS,
        controlsPanel,
        controlsToggleHint,
        gameState,
        clamp,
        lerp,
        normalizeAngle,
        pointToSegmentDist,
        generateScenery,
        render,
        resizeCanvas,
        getActiveFighters,
        getLivingFighters,
        getEnemiesOf,
        getAlliesOf,
        cycleTargetLock,
        getPesadoUConfig,
        getCharacterProfile,
        createEmptyStats,
        createEmptyTournamentState,
        logBattleEvent,
        recordHpSnapshot,
        serializeMatchState,
        addScreenShake,
        updateCamera,
        updateScreenShake,
        spawnCrater,
        spawnShieldShatter,
        spawnBanner,
        spawnAfterimage,
        spawnShockwave,
        spawnSlashArc,
        spawnTeleportLines,
        spawnImpactSparks,
        spawnImpactDebris,
        spawnEnergyExplosion,
        spawnMegaGenkiExplosion,
        spawnWallImpact,
        spawnFloatingText,
        updateEffects,
        launchFighterToGround,
        attemptAirRecovery,
        triggerHeightFallImpact,
        updateFighterPhysics,
        applyAllySeparation,
        updateDragonBallPhysics,
        computeFairDropPosition,
        resetAIRuntime,
        toggleEnemyDefenseMode,
        triggerEnemyTestKiBlast,
        triggerEnemyTestGenkiDama,
        updateFighterAI
    } = DA;

    function safeRender() {
        const fn = typeof render === "function" ? render : (typeof DA.render === "function" ? DA.render : null);
        if (fn) fn();
    }

    function safeResizeCanvas() {
        const fn = typeof resizeCanvas === "function" ? resizeCanvas : (typeof DA.resizeCanvas === "function" ? DA.resizeCanvas : null);
        if (fn) fn();
    }

    function safeUpdateCamera(dt) {
        const fn = typeof updateCamera === "function" ? updateCamera : (typeof DA.updateCamera === "function" ? DA.updateCamera : null);
        if (fn) fn(dt);
    }

    const CLASS_CYCLE_ORDER = ["guerreiro", "duelista", "mago", "juggernaut", "tatico"];
    const KO_WAIT_DURATION = 3.2;

    const DEFAULT_SKILLS_BY_RACE = {
        saiyajin: { especialId: "kamehameha", ultimateId: "genki_dama" },
        majin: { especialId: "energia_majin", ultimateId: "super_esfera" },
        namekuseijin: { especialId: "makankosappo", ultimateId: "bomba_energia" },
        androide: { especialId: "canhao_androide", ultimateId: "bomba_energia" },
        freeza: { especialId: "disco_destruidor", ultimateId: "supernova" },
        humano: { especialId: "kienzan", ultimateId: "kamehameha_maximo" },
        demonio: { especialId: "chama_demoniaca", ultimateId: "explosao_sombria" },
        shin_jin: { especialId: "onda_telecinetica", ultimateId: "explosao_divina" },
        hakaishin: { especialId: "hakai_ray", ultimateId: "esfera_destruicao" },
        anjo: { especialId: "sinfonia_celestial", ultimateId: "julgamento_cajado" },
        tsufurujin: { especialId: "final_flash_sombrio", ultimateId: "revenge_death_ball" }
    };

    // Garantia de campos de estado v8.6
    gameState.screen = gameState.screen || "MENU";
    gameState.selectedMode = gameState.selectedMode || "P1_VS_CPU";
    gameState.paused = Boolean(gameState.paused);
    gameState.countdown = gameState.countdown || { active: false, timer: 0, maxTimer: 3.0, lastBeep: 0, goBannerTimer: 0 };
    gameState.koTimer = gameState.koTimer || 0;
    gameState.koMenuReady = Boolean(gameState.koMenuReady);
    gameState.beamClash = gameState.beamClash || null;
    gameState.gameMode = gameState.gameMode || "TREINO";
    gameState.aiDificuldade = gameState.aiDificuldade || 2;
    gameState.simSpeed = [1, 2, 4].includes(gameState.simSpeed) ? gameState.simSpeed : 1;
    gameState.matchOver = Boolean(gameState.matchOver);
    gameState.matchResult = gameState.matchResult || null;
    gameState.placar = gameState.placar || { vitorias: 0, derrotas: 0 };
    gameState.sessionScore = gameState.sessionScore || { p1: 0, p2: 0 };
    gameState._sessionScoreRecorded = Boolean(gameState._sessionScoreRecorded);
    gameState.training = gameState.training || {
        active: false,
        categoryId: null,
        completed: {},
        flyDistance: 0,
        guardHoldTime: 0,
        collectCount: 0,
        dummyAutoTimer: 0
    };
    gameState.smartHints = gameState.smartHints || {
        shown: {},
        activeHint: null,
        timer: 0,
        lowKiTime: 0,
        playerUsedSpecial: false,
        playerUsedGuard: false
    };
    if (gameState.matchTimeLimit === undefined) gameState.matchTimeLimit = 90;
    if (gameState.matchTimeRemaining === undefined) gameState.matchTimeRemaining = gameState.matchTimeLimit > 0 ? gameState.matchTimeLimit : 0;
    gameState.matchTimeElapsed = gameState.matchTimeElapsed || 0;
    gameState.snapshotTimer = gameState.snapshotTimer || 0;
    gameState.winReason = gameState.winReason || null;
    if (!Array.isArray(gameState.battleLog)) gameState.battleLog = [];
    if (!Array.isArray(gameState.hpSnapshots)) gameState.hpSnapshots = [];
    gameState.dropMode = gameState.dropMode || "NORMAL";
    if (!Array.isArray(gameState.arenaDrops)) gameState.arenaDrops = [];
    if (gameState.dropSpawnTimer === undefined) {
        const dropInt = (CONFIG.DROPS && CONFIG.DROPS.intervalos) ? CONFIG.DROPS.intervalos : { DESLIGADO: 0, NORMAL: 20.0, CAOS: 12.0 };
        gameState.dropSpawnTimer = dropInt[gameState.dropMode] || 0;
    }

    // ==========================================
    // AUXILIARES DE CLASSE, HABILIDADES E TÁTICAS
    // ==========================================
    function getClasse(fighter) {
        return (fighter && fighter.classe) ? fighter.classe : CLASSES.guerreiro;
    }

    function getPerfil(fighter) {
        if (typeof DA.getCharacterProfile === "function") {
            return DA.getCharacterProfile(fighter);
        }
        return {};
    }

    const FALLBACK_RESOURCE_O = {
        tipo: "recurso",
        subtipo: "explosao_ki",
        nome: "EXPLOSÃO DE KI",
        custoKi: 35,
        cooldown: 12.0,
        duracao: 6.0,
        danoMult: 1.12,
        velMult: 1.10,
        cor: "#fde047"
    };

    function getEstiloRacial(fighter) {
        return (fighter && fighter.raca && fighter.raca.estiloRacial) ? fighter.raca.estiloRacial : {};
    }

    function isHumanSurvivalActive(fighter, opponent) {
        if (!fighter || !opponent || opponent.knockedOut) return false;
        if (!fighter.raca || fighter.raca.id !== "humano") return false;
        if ((opponent.formaIndex || 0) > 0 || opponent.colosso === true) return true;
        if (fighter.hpMax > 0 && opponent.hpMax > 0) {
            const selfRatio = fighter.hp / fighter.hpMax;
            const oppRatio = opponent.hp / opponent.hpMax;
            if ((oppRatio - selfRatio) >= 0.25) return true;
        }
        return false;
    }

    function getGrabReach(fighter) {
        const estilo = getEstiloRacial(fighter);
        const cfgU = typeof getPesadoUConfig === "function" ? getPesadoUConfig(fighter) : null;
        const allowRaceGrabReach = !(cfgU && cfgU.rangedGrab === false);
        const raceGrabMult = allowRaceGrabReach
            ? ((estilo.alcanceAgarraoMult || 1.0) * (estilo.ondaEspiritualU ? 1.15 : 1.0))
            : 1.0;
        const uReachMult = (cfgU && cfgU.grabReachMult) ? cfgU.grabReachMult : 1.0;
        const finalGrabMult = Math.max(raceGrabMult, uReachMult);
        const scaleMult = Math.max(fighter ? (fighter.escalaFisica || 1.0) : 1.0, fighter ? (fighter.formaAlcanceMult || 1.0) : 1.0);
        const baseGrabRange = CONFIG.grabRangeBase !== undefined ? CONFIG.grabRangeBase : CONFIG.HEAVY_U.GRAB_RANGE;
        return baseGrabRange * scaleMult * finalGrabMult;
    }

    function applyHitstop(duration) {
        const d = Number(duration) || 0;
        if (d <= 0) return;
        gameState.hitstop = Math.max(gameState.hitstop || 0, d);
        gameState.hitstopTimer = gameState.hitstop;
    }

    function playHeavyUSfx(cfgU, phase = "spin") {
        if (typeof DA.playSfx !== "function") return;
        const vType = cfgU && cfgU.visualType ? cfgU.visualType : "";
        const subMap = {
            hakai_rush: "hakai",
            telekinetic_hold: "telecinese",
            power_pole: "bastao",
            staff_pulse: "cajado",
            majin_ball: "elastico",
            janemba_cubes: "dimensional",
            colossus_slam: "colosso",
            brutal_ram: "colosso"
        };
        const sigSub = subMap[vType];
        if (sigSub) {
            DA.playSfx("heavy_signature", { sub: sigSub, phase });
        } else {
            DA.playSfx("heavy_u", { subtype: phase });
        }
    }

    function getSkillOConfig(fighter) {
        if (fighter && fighter.personagem && fighter.personagem.id && TRANSFORMACOES_E_RECURSOS && TRANSFORMACOES_E_RECURSOS[fighter.personagem.id]) {
            return TRANSFORMACOES_E_RECURSOS[fighter.personagem.id];
        }
        return FALLBACK_RESOURCE_O;
    }

    function getZenkaiDamageBonus(attacker) {
        if (!attacker || !attacker.raca || attacker.raca.id !== "saiyajin" || !(attacker.hpMax > 0)) return 0;
        const cfg = attacker.raca.passivaConfig || {};
        const limiar1 = cfg.limiar1 !== undefined ? cfg.limiar1 : 0.50;
        const limiar2 = cfg.limiar2 !== undefined ? cfg.limiar2 : 0.25;
        const bonus1 = cfg.danoBonus1 !== undefined ? cfg.danoBonus1 : 0.06;
        const bonus2 = cfg.danoBonus2 !== undefined ? cfg.danoBonus2 : 0.12;
        const ratio = attacker.hp / attacker.hpMax;
        if (ratio < limiar2) return bonus2;
        if (ratio < limiar1) return bonus1;
        return 0;
    }

    function getEffectiveKiRegenCarga(fighter) {
        if (!fighter || !fighter.raca) return 38;
        let rate = fighter.raca.kiRegenCarga * (fighter.formaKiRegenMult || 1.0);
        if (fighter.raca.kiCargaMod) {
            rate *= fighter.raca.kiCargaMod;
        }
        if (fighter.raca.id === "saiyajin" && fighter.hpMax > 0) {
            const cfg = fighter.raca.passivaConfig || {};
            const limiar2 = cfg.limiar2 !== undefined ? cfg.limiar2 : 0.25;
            const cargaMult2 = cfg.cargaKiMult2 !== undefined ? cfg.cargaKiMult2 : 1.15;
            if ((fighter.hp / fighter.hpMax) < limiar2) {
                rate *= cargaMult2;
            }
        }
        if (fighter.raca.id === "shin_jin") {
            const cfgS = fighter.raca.passivaConfig || {};
            rate *= (cfgS.cargaKiMult !== undefined ? cfgS.cargaKiMult : 1.15);
        }
        if (fighter.raca.id === "mutante_galactico" && typeof getAlliesOf === "function") {
            const allies = getAlliesOf(fighter);
            const hasLivingAlly = allies.some((a) => a && !a.knockedOut && a.estado !== ESTADOS.KO);
            if (hasLivingAlly) {
                const cfgM = fighter.raca.passivaConfig || {};
                rate *= (cfgM.aliadoVivoKiCargaMult !== undefined ? cfgM.aliadoVivoKiCargaMult : 1.10);
            }
        }
        if (fighter.recursoOBuffTimer > 0 && fighter.recursoOKiCargaMult) {
            rate *= fighter.recursoOKiCargaMult;
        }
        if (fighter.dropGenkiTimer > 0) {
            rate *= 1.35;
        }
        if ((fighter.negativeEnergyTimer || 0) > 0) {
            rate *= 0.75;
        }
        if (fighter === gameState.player && gameState.story && gameState.story.active && fighter.storyKiRegenMult > 0) {
            rate *= fighter.storyKiRegenMult;
        }
        return rate;
    }

    function getOffensiveModifierMult(attacker, damageType = "energia", defender = null) {
        if (!attacker) return 1.0;
        let mult = attacker.formaDanoMult || 1.0;
        if (attacker.formaDanoFisicoMult && damageType === "fisico") {
            mult *= attacker.formaDanoFisicoMult;
        }
        if (attacker.picoAscensaoTimer > 0) {
            mult *= (attacker.picoAscensaoDanoMult || 1.08);
        }
        mult *= (1 + getZenkaiDamageBonus(attacker));
        if (attacker.raca && attacker.raca.id === "tsufurujin" && defender && defender.raca && defender.raca.id === "saiyajin") {
            const cfgT = attacker.raca.passivaConfig || {};
            const bonusSaiyan = cfgT.bonusContraSaiyajin !== undefined
                ? cfgT.bonusContraSaiyajin
                : (getEstiloRacial(attacker).bonusContraSaiyajin || 0.08);
            mult *= (1 + bonusSaiyan);
        }
        if (attacker.dropFrutaTimer > 0) {
            mult *= 1.18;
        }
        if ((attacker.instintoDestruidorTimer || 0) > 0) {
            mult *= 1.14;
        }
        if (attacker.recursoOBuffTimer > 0) {
            mult *= (attacker.recursoODanoMult || 1.0);
            if (damageType === "fisico" && attacker.recursoOFisicoMult) {
                mult *= attacker.recursoOFisicoMult;
            }
            if (damageType === "energia" && attacker.recursoOEnergiaMult) {
                mult *= attacker.recursoOEnergiaMult;
            }
        }
        if ((attacker.contraAtaqueBonusTimer || 0) > 0) {
            mult *= (attacker.contraAtaqueBonusMult || 1.25);
        }
        if (Array.isArray(attacker.modificadores)) {
            for (const modId of attacker.modificadores) {
                const mod = MODIFICADORES && MODIFICADORES[modId];
                if (mod && mod.danoMult) mult *= mod.danoMult;
            }
        }
        if (attacker.isFusedInMatch) {
            mult *= 1.12;
        }
        if ((attacker.dbPowerWishTimer || 0) > 0) {
            const wishMult = (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.powerWishDamageMult) || 1.20;
            mult *= wishMult;
        }
        if ((attacker.dbGtCorruptBuffTimer || 0) > 0) {
            const gtMult = (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.gtVillainBonusMult) || 1.08;
            mult *= gtMult;
        }
        if ((attacker.dbDragonNegBuffTimer || 0) > 0) {
            mult *= 1.10;
        }
        if ((attacker.energyAbsorbDmgBuffTimer || 0) > 0 && attacker.energyAbsorbDmgBuffValue > 1) {
            mult *= attacker.energyAbsorbDmgBuffValue;
        }
        return mult;
    }

    function getGuardDamageOffensiveMult(attacker) {
        if (!attacker || !(attacker.recursoOBuffTimer > 0)) return 1.0;
        return attacker.recursoOGuardaMult || 1.0;
    }

    function getKnockbackRecebidoMult(defender) {
        let mult = getClasse(defender).knockbackRecebido;
        if (defender && defender.dropKatchinTimer > 0) {
            mult *= 0.70;
        }
        if (defender && defender.recursoOBuffTimer > 0 && defender.recursoOKnockbackRecebidoMult) {
            mult *= defender.recursoOKnockbackRecebidoMult;
        }
        if (defender && defender.formaKnockbackRecebidoMult && defender.formaKnockbackRecebidoMult !== 1.0) {
            mult *= defender.formaKnockbackRecebidoMult;
        }
        if (defender && Array.isArray(defender.modificadores)) {
            for (const modId of defender.modificadores) {
                const mod = MODIFICADORES && MODIFICADORES[modId];
                if (mod && mod.knockbackRecebidoMult) mult *= mod.knockbackRecebidoMult;
            }
        }
        return mult;
    }

    function getEffectiveVelMult(fighter) {
        let mult = getClasse(fighter).vel;
        if (fighter) {
            if (fighter.raca && fighter.raca.velMod) mult *= fighter.raca.velMod;
            if (fighter.formaVelMult) mult *= fighter.formaVelMult;
            if (fighter.colosso) mult *= 0.78;
            if (fighter.dropAguaTimer > 0) mult *= 1.18;
            if ((fighter.instintoDestruidorTimer || 0) > 0) mult *= 1.12;
            if (fighter.recursoOBuffTimer > 0) mult *= (fighter.recursoOVelMult || 1.0);
            if (fighter.recursoODebuffTimer > 0) mult *= (fighter.recursoODebuffVelMult || 1.0);
            if ((fighter.lentidaoTemporalTimer || 0) > 0) mult *= 0.80;
            if ((fighter.iceSlowTimer || 0) > 0) mult *= 0.80;
            if (fighter.isFusedInMatch) mult *= 1.08;
        }
        return mult;
    }

    function applyFighterForm(fighter, targetIdx, cfg) {
        if (!fighter || !cfg || !Array.isArray(cfg.formas) || !cfg.formas.length) return null;
        const safeIdx = clamp(targetIdx, 0, cfg.formas.length - 1);
        const forma = cfg.formas[safeIdx];

        const hpPct = fighter.hpMax > 0 ? clamp(fighter.hp / fighter.hpMax, 0, 1) : 1;
        const defPct = fighter.defesaMax > 0 ? clamp(fighter.defesa / fighter.defesaMax, 0, 1) : 1;

        const nextClasse = (forma.classeId && CLASSES[forma.classeId])
            ? CLASSES[forma.classeId]
            : (fighter.baseClasse || CLASSES.guerreiro);

        const nextMods = Array.isArray(forma.modificadores) ? forma.modificadores.slice() : [];
        let defMaxMult = 1.0;
        for (const modId of nextMods) {
            const mod = MODIFICADORES && MODIFICADORES[modId];
            if (mod && mod.defMaxMult) defMaxMult *= mod.defMaxMult;
        }

        fighter.classe = nextClasse;
        fighter.modificadores = nextMods;
        const hpBarSize = Math.max(1, Math.round(fighter.raca.vidaMax * nextClasse.hp * (fighter.isFusedInMatch ? (fighter.hpBarScale || 1) : 1)));
        const hpBarsCountForMax = gameState.dragonBallMode
            ? clamp(Number(fighter.hpBarsCount || gameState.dragonBallHpBars || 3), 3, 5)
            : (fighter.isFusedInMatch ? (fighter.hpBarsMax || 2) : Math.max(1, Number(fighter.hpBarsCount || 1)));
        fighter.hpBarSize = hpBarSize;
        fighter.hpMax = hpBarSize * hpBarsCountForMax;
        fighter.maxHp = fighter.hpMax;
        fighter.hp = Math.max(1, Math.round(fighter.hpMax * hpPct));
        if (forma.curaHp > 0 && fighter.hp > 0) {
            fighter.hp = Math.min(fighter.hpMax, fighter.hp + forma.curaHp);
            if (typeof spawnFloatingText === "function") {
                spawnFloatingText(fighter.x, fighter.y - 118, `+${Math.round(forma.curaHp)} HP`, "#4ade80", 15);
            }
        }
        fighter.hpBarsCount = gameState.dragonBallMode
            ? hpBarsCountForMax
            : (fighter.isFusedInMatch ? Math.max(1, Math.ceil(fighter.hp / hpBarSize)) : hpBarsCountForMax);
        fighter.hpTrail = Math.max(fighter.hpTrail, fighter.hp);

        const guardaMult = forma.guardaMult || 1.0;
        const baseDefMax = Math.max(1, Math.round(fighter.raca.defesaMax * nextClasse.def * defMaxMult * guardaMult));
        const flatDefBonus = Number(forma.defBonus || 0);
        fighter.formaDefBonusApplied = flatDefBonus;
        fighter.defesaMax = baseDefMax + flatDefBonus;
        fighter.defesa = clamp(Math.round(baseDefMax * defPct) + flatDefBonus, 0, fighter.defesaMax);
        if (fighter.defesa >= fighter.raca.defesaExaustaoMin) {
            fighter.defesaExausta = false;
        }

        fighter.formaIndex = safeIdx;
        fighter.formaNome = forma.nome || "BASE";
        fighter.escalaVisual = forma.escalaVisual || 1.0;
        fighter.escalaFisica = forma.escalaFisica || 1.0;
        fighter.colosso = forma.colosso !== undefined ? Boolean(forma.colosso) : Boolean(fighter.baseColosso);
        fighter.radius = Math.round(34 * fighter.escalaFisica);
        fighter.silhueta = forma.silhueta || fighter.baseSilhueta || "padrao";
        fighter.temRaiosAura = Boolean(forma.temRaiosAura);
        fighter.auraKaioken = Boolean(forma.auraKaioken);
        fighter.marcaMajin = Boolean(forma.marcaMajin || fighter.baseMarcaMajin);
        fighter.cabeloLongo = forma.cabeloLongo !== undefined ? Boolean(forma.cabeloLongo) : Boolean(fighter.baseCabeloLongo);
        fighter.visualCapaBranca = Boolean(forma.visualCapaBranca);
        fighter.visualColeteFusao = Boolean(forma.visualColeteFusao);
        fighter.visualGiGohan = Boolean(forma.visualGiGohan);
        fighter.antenaLonga = Boolean(forma.antenaLonga);
        fighter.laminaOcultaU = Boolean(forma.laminaOcultaU);
        fighter.kiDrainPerSec = forma.kiDrainPerSec || 0;
        fighter.hpDrainPerSec = forma.hpDrainPerSec || 0;
        fighter.especialIdOverride = forma.especialIdOverride || null;
        fighter.ultimateIdOverride = forma.ultimateIdOverride || null;
        fighter.pontoFracoCortanteCostas = Boolean(forma.pontoFracoCortanteCostas);
        fighter.auraAnulaProjK = Boolean(forma.auraAnulaProjK);
        fighter.esquivaInstintivaForma = Boolean(forma.esquivaInstintivaForma);
        fighter.autoDodgeKiCost = (forma.autoDodgeKiCost !== undefined && forma.autoDodgeKiCost !== null)
            ? Number(forma.autoDodgeKiCost)
            : null;
        fighter.formaAutoDodgeCooldown = (forma.autoDodgeCooldown !== undefined && forma.autoDodgeCooldown !== null)
            ? Number(forma.autoDodgeCooldown)
            : null;
        fighter.formaDanoMult = forma.danoMult || 1.0;
        fighter.formaDanoFisicoMult = forma.danoFisicoMult || 1.0;
        fighter.formaVelMult = forma.velMult || 1.0;
        fighter.formaVelComboMult = forma.velComboMult || 1.0;
        fighter.formaKnockbackRecebidoMult = (forma.knockbackRecebidoMult !== undefined && forma.knockbackRecebidoMult !== null)
            ? Number(forma.knockbackRecebidoMult)
            : 1.0;
        fighter.formaDanoRecebidoMult = (forma.danoRecebidoMult !== undefined && forma.danoRecebidoMult !== null)
            ? Number(forma.danoRecebidoMult)
            : 1.0;
        fighter.formaTeleporteCustoMult = forma.teleporteCustoMult || 1.0;
        fighter.formaKiRegenMult = forma.kiRegenMult || 1.0;
        fighter.formaGuardaMult = guardaMult;
        fighter.formaAlcanceMult = forma.alcanceMult || 1.0;
        fighter.propulsaoAerea = forma.propulsaoAereaOverride !== undefined
            ? forma.propulsaoAereaOverride
            : (fighter.basePropulsaoAerea !== undefined ? fighter.basePropulsaoAerea : null);
        fighter.regenDelayOverride = (forma.regenDelayOverride !== undefined && forma.regenDelayOverride !== null)
            ? forma.regenDelayOverride
            : null;
        fighter.formaRegenHpPorSeg = forma.formaRegenHpPorSeg || 0;
        if (forma.ativaLuaArtificial) {
            fighter.artificialMoonTimer = 5.5;
        } else if (safeIdx === 0) {
            fighter.artificialMoonTimer = 0;
        }

        fighter.raca = {
            ...fighter.raca,
            tipoK: forma.tipoKOverride || fighter.baseTipoK || fighter.raca.tipoK || "padrao",
            corCabelo: forma.corCabelo || fighter.baseCorCabelo || fighter.raca.corCabelo,
            corAura: forma.corAura || fighter.baseCorAura || fighter.raca.corAura,
            corPele: forma.corPele || fighter.baseCorPele || fighter.raca.corPele
        };

        if (fighter.cooldownI <= 0) {
            fighter.cooldownIMax = getEspecialSkill(fighter).cooldown || 1.5;
        }

        return forma;
    }

    function triggerMicroCinematic(type, focusFighter = null, duration = 0.28, timeScale = 0.30, zoomBonus = 0.14) {
        if (!gameState.cinematic) {
            gameState.cinematic = { timer: 0, duration: 0, timeScale: 1.0, zoomBonus: 0, focusX: 0, focusY: 0, focusFighter: null, type: null };
        }
        gameState.cinematic.timer = duration;
        gameState.cinematic.duration = duration;
        gameState.cinematic.timeScale = timeScale;
        gameState.cinematic.zoomBonus = zoomBonus;
        gameState.cinematic.type = type;
        gameState.cinematic.focusFighter = focusFighter || null;
        if (focusFighter) {
            gameState.cinematic.focusX = focusFighter.x;
            gameState.cinematic.focusY = focusFighter.y + (focusFighter.floatOffsetY || 0);
        }
    }

    function clearMicroCinematic() {
        if (!gameState.cinematic) {
            gameState.cinematic = { timer: 0, duration: 0, timeScale: 1.0, zoomBonus: 0, focusX: 0, focusY: 0, focusFighter: null, type: null };
            return;
        }
        gameState.cinematic.timer = 0;
        gameState.cinematic.duration = 0;
        gameState.cinematic.timeScale = 1.0;
        gameState.cinematic.zoomBonus = 0;
        gameState.cinematic.focusFighter = null;
        gameState.cinematic.type = null;
    }

    function applyTransformVictoryEffects(fighter, resolvedTarget, nextForma, cfg, opts = {}) {
        const picoCfg = CONFIG.BONUS_TATICOS || {};
        fighter.picoAscensaoTimer = picoCfg.picoAscensaoDuracao || 4.0;
        fighter.picoAscensaoDanoMult = picoCfg.picoAscensaoDanoMult || 1.08;
        fighter.cooldownO = cfg.cooldown || 3.0;
        fighter.cooldownOMax = cfg.cooldown || 3.0;
        fighter.invulnTimer = Math.max(fighter.invulnTimer, 0.35);
        if (fighter.stats) fighter.stats.usosO += 1;

        const isOozaru = nextForma.silhueta === "oozaru" || Boolean(nextForma.ativaLuaArtificial);
        const isGoldenOozaru = isOozaru && nextForma.nome === "OOZARU DOURADO";
        const isToppoGoD = Boolean(nextForma.auraAnulaProjK);
        const auraCol = fighter.raca.corAura || "#fde047";
        spawnShockwave(fighter.x, fighter.y, 18, isOozaru ? 220 : 165, auraCol, 0.38);
        spawnShockwave(fighter.x, fighter.y, 10, 110, "#ffffff", 0.26);
        spawnImpactSparks(fighter.x, fighter.y, auraCol, isOozaru ? 44 : 34);
        if (isToppoGoD && typeof DA.spawnHakaiParticles === "function") {
            DA.spawnHakaiParticles(fighter.x, fighter.y + (fighter.floatOffsetY || 0), 32);
        }
        addScreenShake(isOozaru ? 15.0 : 11.0, isOozaru ? 0.38 : 0.28);
        if (typeof DA.playSfx === "function") {
            const isUiComplete = Boolean(nextForma.esquivaInstintivaForma || nextForma.nome === "INSTINTO SUPERIOR COMPLETO");
            const isJirenFullPower = Boolean(nextForma.nome === "FULL POWER" && fighter && fighter.personagem && fighter.personagem.id === "jiren");
            if (isOozaru) {
                DA.playSfx("oozaru_roar");
            } else if (isToppoGoD) {
                DA.playSfx("hakai");
                DA.playSfx("transform", { revert: false });
            } else if (isUiComplete) {
                DA.playSfx("ultra_instinct");
                DA.playSfx("transform", { revert: false });
            } else if (isJirenFullPower) {
                DA.playSfx("jiren_power");
                DA.playSfx("transform", { revert: false });
            } else if (nextForma.sfxTransform) {
                DA.playSfx(nextForma.sfxTransform);
                DA.playSfx("transform", { revert: false });
            } else {
                DA.playSfx("transform", { revert: false });
            }
        }
        const bannerText = opts.customBannerText
            ? opts.customBannerText
            : (isGoldenOozaru
                ? "ONDA BLUTZ! OOZARU DOURADO!"
                : (isOozaru
                    ? "LUA ARTIFICIAL! OOZARU!"
                    : (isToppoGoD
                        ? "ENERGIA DA DESTRUIÇÃO! TOPPO (GoD)!"
                        : (opts.skipToMax ? `SALTO DIRETO: ${nextForma.nome}!` : `${nextForma.nome}!`))));
        spawnBanner(bannerText, auraCol);
        spawnFloatingText(fighter.x, fighter.y - 78, `${nextForma.nome} [${fighter.classe.nome}]`, auraCol, 16);
        spawnFloatingText(fighter.x, fighter.y - 102, "PICO DE ASCENSÃO! +8% DANO (4s)", "#fde047", 13);

        if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
            const rdx = resolvedTarget.x - fighter.x;
            const rdy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
            const rdist = Math.hypot(rdx, rdy) || 1;
            const repulseRadius = 155 * (fighter.escalaFisica || 1.0) + resolvedTarget.radius;
            if (rdist <= repulseRadius) {
                const nx = rdx / rdist;
                const ny = rdy / rdist;
                resolvedTarget.vx = nx * 520;
                resolvedTarget.vy = ny * 340 - 60;
                spawnShockwave(fighter.x, fighter.y, 24, repulseRadius, auraCol, 0.28);
                spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, auraCol, 18);
                spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 68, "REPULSÃO DE ENERGIA!", auraCol, 13);
            }
        }
        if (typeof DA.applyShockwaveToDragonBalls === "function") {
            DA.applyShockwaveToDragonBalls(fighter.x, fighter.y + (fighter.floatOffsetY || 0), 175 * (fighter.escalaFisica || 1.0), 680);
        }

        triggerMicroCinematic("TRANSFORM", fighter, isOozaru ? 0.36 : 0.30, 0.28, isOozaru ? 0.12 : 0.16);
        const transformTags = isToppoGoD
            ? ["transformacao", "hakai"]
            : (isGoldenOozaru ? ["transformacao", "tsufurujin"] : ["transformacao"]);
        logBattleEvent(
            getFighterLogLabel(fighter),
            getFighterLogLabel(resolvedTarget),
            "TRANSFORMACAO",
            `${nextForma.nome} (${opts.branchLabel || "Pico de Ascensão"})`,
            0,
            0,
            transformTags
        );
    }

    function daT(key, vars) {
        return typeof DA.t === "function" ? DA.t(key, vars) : key;
    }

    function completeTrainingObjective(objId) {
        if (gameState.selectedMode !== "TREINO") return false;
        const tr = gameState.training;
        if (!tr || !tr.active || !tr.categoryId) return false;
        const cats = Array.isArray(DA.TRAINING_CATEGORIES) ? DA.TRAINING_CATEGORIES : [];
        const cat = cats.find((c) => c.id === tr.categoryId);
        if (!cat || !Array.isArray(cat.objetivos)) return false;
        const hasObj = cat.objetivos.some((o) => o && o.id === objId);
        if (!hasObj) return false;
        if (!tr.completed) tr.completed = {};
        if (tr.completed[objId]) return false;

        tr.completed[objId] = true;
        if (typeof DA.playSfx === "function") DA.playSfx("ui_confirm");
        const p = gameState.player;
        if (p) {
            spawnFloatingText(p.x, p.y - 94, daT("combat.objDone"), "#4ade80", 14);
        }
        const allDone = cat.objetivos.every((o) => Boolean(tr.completed[o.id]));
        if (allDone) {
            spawnBanner(daT("combat.trainingDone"), "#4ade80");
        }
        if (typeof DA.onTrainingProgress === "function") {
            try {
                DA.onTrainingProgress(tr);
            } catch (err) {
                // Ignora erros de callback de UI
            }
        }
        return true;
    }

    function recordSessionScore(winnerTeam) {
        if (gameState._sessionScoreRecorded) return;
        const isStory = Boolean(gameState.story && gameState.story.active);
        const isTorneio = gameState.selectedMode === "TORNEIO";
        const isTreino = gameState.selectedMode === "TREINO" && !gameState.dragonBallMode;
        const isCpuOnly = gameState.selectedMode === "CPU_VS_CPU" ||
            (gameState.selectedMode === "MODO_2V2" && gameState.team2v2 && normalizeTeam2v2SubMode(gameState.team2v2.subMode) === "CPU_VS_CPU");
        if (isStory || isTorneio || isTreino || isCpuOnly) return;

        if (!gameState.sessionScore) gameState.sessionScore = { p1: 0, p2: 0 };
        if (winnerTeam === "A") {
            gameState.sessionScore.p1 += 1;
            gameState._sessionScoreRecorded = true;
        } else if (winnerTeam === "B") {
            gameState.sessionScore.p2 += 1;
            gameState._sessionScoreRecorded = true;
        }
    }

    function recordMatchToProfile(playerWon, winReason = "KO") {
        if (gameState._profileRecorded) return null;
        if (typeof DA.recordProfileMatch !== "function") return null;
        const isCpuOnly = (typeof isAnyCpuVsCpuActive === "function" && isAnyCpuVsCpuActive()) ||
            gameState.selectedMode === "CPU_VS_CPU" ||
            (gameState.selectedMode === "MODO_2V2" && gameState.team2v2 && normalizeTeam2v2SubMode(gameState.team2v2.subMode) === "CPU_VS_CPU");
        const isTreino = gameState.selectedMode === "TREINO" && !gameState.dragonBallMode;
        if (isCpuOnly || isTreino) return null;

        const p1 = gameState.player;
        const st = (p1 && p1.stats) ? p1.stats : {};
        const src = st.danoPorFonte || {};
        const physDmg = (src.j || 0) + (src.u || 0) + (src.queda || 0);
        const kiDmg = (src.k || 0) + (src.i || 0);
        const totalDmg = st.danoTotal || (physDmg + kiDmg);
        const charId = (p1 && p1.personagem && p1.personagem.id) ||
            (gameState.p1Config && gameState.p1Config.personagem && gameState.p1Config.personagem.id) ||
            "goku_fim";

        const isStory = Boolean(gameState.story && gameState.story.active);
        const isTorneio = gameState.selectedMode === "TORNEIO";
        const isLocalPvp = gameState.selectedMode === "P1_VS_P2" ||
            (gameState.selectedMode === "MODO_2V2" && gameState.team2v2 && normalizeTeam2v2SubMode(gameState.team2v2.subMode) === "COOP_P1_P2_VS_CPU");
        const is1v1 = gameState.selectedMode === "P1_VS_CPU";
        const eligibleForSeal = Boolean(playerWon && !isLocalPvp && (is1v1 || isStory || isTorneio));
        const usedDiff = isStory
            ? (gameState.story.activeEpisodeDifficulty || gameState.aiDificuldade || 2)
            : (gameState.aiDificuldade || 2);

        const barsCount = typeof DA.getMatchHpBars === "function"
            ? DA.getMatchHpBars()
            : (gameState.hpBars || 2);
        const barSize = (p1 && p1.hpBarSize) ? p1.hpBarSize : ((p1 && p1.hpMax) ? p1.hpMax / Math.max(1, barsCount) : 100);
        const lostZeroBars = Boolean(p1 && p1.hp > ((p1.hpMax || barSize) - barSize * 0.02));

        let modeKey = gameState.selectedMode || "P1_VS_CPU";
        if (gameState.onlineMode) modeKey = gameState.onlineMode;
        else if (isStory) modeKey = "HISTORIA";
        else if (gameState.dragonBallMode) modeKey = "ESFERAS";

        gameState._profileRecorded = true;
        const res = DA.recordProfileMatch({
            charId,
            arenaId: gameState.arenaId || "tenkaichi",
            modeKey,
            won: Boolean(playerWon),
            eligibleForSeal,
            diff: usedDiff,
            lostZeroBars,
            totalDmg,
            physDmg,
            kiDmg,
            parries: st.parries || 0,
            deflects: st.deflects || 0,
            balls: st.esferasColetadas || 0,
            maxCombo: st.maiorCombo || 0,
            durationSec: gameState.matchTimeElapsed || 0,
            beamClashesWon: gameState._matchBeamClashesWonP1 || 0,
            fusionsTotal: gameState._matchFusionsP1 || 0,
            wishesTotal: gameState._matchWishesP1 || 0,
            winReason
        });

        if (res) {
            if (Array.isArray(res.newUnlocks) && res.newUnlocks.length > 0) {
                const unlockedCh = typeof DA.getPersonagemById === "function" ? DA.getPersonagemById(res.newUnlocks[0]) : null;
                const uName = unlockedCh ? unlockedCh.nome : res.newUnlocks[0];
                spawnBanner(daT("combat.newUnlock", { name: uName }), "#c084fc");
            } else if (res.newSeal) {
                const sealLabel = daT(`seal.${res.newSeal}`);
                spawnBanner(daT("combat.newSeal", { seal: sealLabel }), "#fde047");
            }
            if (typeof DA.onProfileUpdated === "function") {
                try {
                    DA.onProfileUpdated(res);
                } catch (err) {
                    // Ignora erro de callback UI
                }
            }
        }

        if (DA.cloud) {
            try {
                const p2 = gameState.enemy;
                const p2St = (p2 && p2.stats) ? p2.stats : {};
                const p2Id = (p2 && p2.personagem && p2.personagem.id) ||
                    (gameState.p2Config && gameState.p2Config.personagem && gameState.p2Config.personagem.id) ||
                    "vegeta_z";
                const isStandalonePwa = typeof window !== "undefined" &&
                    ((typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches) ||
                    (typeof navigator !== "undefined" && Boolean(navigator.standalone)));
                const isTouchMob = typeof DA.detectTouchDevice === "function" ? DA.detectTouchDevice() : false;
                const diffLabel = gameState.onlineMode === "1v1_online"
                    ? "online"
                    : (usedDiff === 1 ? "facil" : (usedDiff === 3 ? "dificil" : "medio"));

                if (typeof DA.cloud.logMatchAnalytics === "function") {
                    DA.cloud.logMatchAnalytics({
                        versao: (CONFIG && CONFIG.VERSAO) || "v17.2",
                        modo: gameState.onlineMode || modeKey,
                        dificuldade: diffLabel,
                        arena_id: gameState.arenaId || "tenkaichi",
                        hp_bars: barsCount,
                        lutador_p1: charId,
                        lutador_p2: p2Id,
                        vencedor: playerWon ? "P1" : "P2",
                        duracao_s: Number(Math.max(0, Number(gameState.matchTimeElapsed || 0)).toFixed(1)),
                        dano_p1: Math.round(totalDmg || 0),
                        dano_p2: Math.round(p2St.danoTotal || 0),
                        defesas_perfeitas: Math.round((st.parries || 0) + (p2St.parries || 0)),
                        escapes_combo: Math.round((st.comboBreakers || 0) + (p2St.comboBreakers || 0)),
                        plataforma: (isStandalonePwa || isTouchMob) ? "mobile_pwa" : "desktop"
                    });
                }
                if (typeof DA.cloud.isSignedIn === "function" && DA.cloud.isSignedIn() && typeof DA.cloud.syncProfile === "function") {
                    DA.cloud.syncProfile(res && res.profile ? res.profile : null);
                }
            } catch (err) {
                // Silencia qualquer erro na camada de nuvem opcional
            }
        }
        return res;
    }

    function triggerSmartHint(hintId, text) {
        if (gameState.screen !== "LUTANDO" || gameState.matchOver || gameState.paused) return false;
        if (!isPlayerHumanControlled()) return false;
        if (!gameState.smartHints) {
            gameState.smartHints = { shown: {}, activeHint: null, timer: 0, lowKiTime: 0, playerUsedSpecial: false, playerUsedGuard: false };
        }
        const sh = gameState.smartHints;
        if (!sh.shown) sh.shown = {};
        if (sh.shown[hintId] || (sh.timer || 0) > 0) return false;
        sh.shown[hintId] = true;
        sh.activeHint = text;
        sh.timer = 3.5;
        return true;
    }

    function updateTrainingAndHints(dt) {
        if (gameState.screen !== "LUTANDO" || gameState.paused) return;
        const p = gameState.player;
        const e = gameState.enemy;

        if (gameState.selectedMode === "TREINO" && gameState.training && gameState.training.active && p) {
            const tr = gameState.training;
            if (!tr.completed) tr.completed = {};
            const speed = Math.hypot(p.vx || 0, p.vy || 0);
            if (speed > 40) {
                tr.flyDistance = (tr.flyDistance || 0) + speed * dt;
                if (tr.flyDistance >= 240) {
                    completeTrainingObjective("fly_move");
                }
            }
            if (p.estado === ESTADOS.DASH) {
                completeTrainingObjective("dragon_dash");
            }
            if (p.estado === ESTADOS.DEFENDENDO) {
                tr.guardHoldTime = (tr.guardHoldTime || 0) + dt;
                if (tr.guardHoldTime >= 0.45) {
                    completeTrainingObjective("guard_hold");
                }
            }
            if (tr.categoryId === "defesa") {
                tr.dummyAutoTimer = (tr.dummyAutoTimer !== undefined ? tr.dummyAutoTimer : 1.6) - dt;
                if (tr.dummyAutoTimer <= 0) {
                    tr.dummyAutoTimer = 3.0;
                    if (e && !e.knockedOut && typeof triggerEnemyTestKiBlast === "function") {
                        triggerEnemyTestKiBlast();
                    }
                }
            } else if (tr.categoryId === "transformacoes") {
                p.ki = Math.min(p.kiMax, p.ki + 18 * dt);
            }
        }

        if (gameState.smartHints) {
            const sh = gameState.smartHints;
            if ((sh.timer || 0) > 0) {
                sh.timer = Math.max(0, sh.timer - dt);
                if (sh.timer <= 0) sh.activeHint = null;
            }
            if (p && !p.knockedOut && !gameState.matchOver && gameState.selectedMode !== "CPU_VS_CPU" && isPlayerHumanControlled()) {
                if (p.estado === ESTADOS.DEFENDENDO) sh.playerUsedGuard = true;
                const isTouch = typeof DA.isTouchControlsActive === "function" ? DA.isTouchControlsActive() : false;

                if (p.ki < 20) {
                    sh.lowKiTime = (sh.lowKiTime || 0) + dt;
                    if (sh.lowKiTime >= 1.2) {
                        triggerSmartHint(
                            "low_ki",
                            isTouch
                                ? daT("hint.lowKi.touch")
                                : daT("hint.lowKi.kb", { key: getFighterKeyLabel(p, "charge", "Espaço") })
                        );
                    }
                } else {
                    sh.lowKiTime = 0;
                }

                const cbCost = (CONFIG.comboBreakerKiCost !== undefined ? CONFIG.comboBreakerKiCost : 22);
                const enemyCombo = e ? (e.comboHitCounter || 0) : 0;
                if (((p.comboReceivedCount || 0) >= 2 || (p.estado === ESTADOS.HITSTUN && enemyCombo >= 2)) && p.ki >= cbCost) {
                    triggerSmartHint(
                        "combo_break",
                        isTouch
                            ? daT("hint.comboBreak.touch")
                            : daT("hint.comboBreak.kb", { key: getFighterKeyLabel(p, "dash", "L") })
                    );
                }

                if (p.ki >= 55 && (gameState.matchTimeElapsed || 0) >= 6 && !sh.playerUsedSpecial) {
                    triggerSmartHint(
                        "special_ready",
                        isTouch
                            ? daT("hint.specialReady.touch")
                            : daT("hint.specialReady.kb", { key: getFighterKeyLabel(p, "special", "I") })
                    );
                }

                if (p.hpMax > 0 && (p.hp / p.hpMax) < 0.75 && !sh.playerUsedGuard) {
                    triggerSmartHint(
                        "guard_tip",
                        isTouch
                            ? daT("hint.guardTip.touch")
                            : daT("hint.guardTip.kb", { key: getFighterKeyLabel(p, "guard", "Shift") })
                    );
                }
            }
        }
    }

    function triggerSkillO(fighter, target = null, opts = {}) {
        const res = _triggerSkillOImpl(fighter, target, opts);
        if (res && fighter === gameState.player) {
            completeTrainingObjective("transform_o");
            const cfg = getSkillOConfig(fighter);
            const safeOpts = (opts && typeof opts === "object") ? opts : {};
            if (cfg.tipo === "transformacao" && Array.isArray(cfg.formas)) {
                if (safeOpts.skipToMax || fighter.formaIndex >= cfg.formas.length - 1) {
                    completeTrainingObjective("transform_max_o");
                }
            } else if (cfg.tipo === "transformacao_ramificada") {
                if (fighter.formaIndex > 0) {
                    completeTrainingObjective("transform_max_o");
                }
            } else if (safeOpts.holdO || (fighter.stats && fighter.stats.usosO >= 2)) {
                completeTrainingObjective("transform_max_o");
            }
        }
        return res;
    }

    function _triggerSkillOImpl(fighter, target = null, opts = {}) {
        if (!fighter || isActionLocked(fighter) ||
            fighter.estado === ESTADOS.ATACANDO_J ||
            fighter.estado === ESTADOS.ATACANDO_U_CARGA ||
            fighter.estado === ESTADOS.CARREGANDO_GENKI) {
            return false;
        }

        const safeOpts = (opts && typeof opts === "object") ? opts : {};
        const resolvedTarget = target || getOpponent(fighter);
        const cfg = getSkillOConfig(fighter);

        if (fighter.cooldownO > 0) {
            fighter.cooldownOFlash = 0.4;
            spawnFloatingText(fighter.x, fighter.y - 58, `[${getFighterKeyLabel(fighter, "transform", "O")}] RECARREGANDO (${fighter.cooldownO.toFixed(1)}s)`, "#fde047", 12);
            return false;
        }

        if (cfg.tipo === "transformacao_ramificada") {
            const formas = cfg.formas || [];
            const ramos = cfg.ramos || {};
            if (!formas.length) return false;

            let branchKey = safeOpts.branchKey ? String(safeOpts.branchKey).toLowerCase() : null;
            if (!branchKey) {
                const defKey = String(cfg.defaultTapKey || "j").toLowerCase();
                const defRamo = ramos[defKey];
                branchKey = (defRamo && fighter.formaIndex === defRamo.formIndex) ? "l" : defKey;
            }
            const ramo = ramos[branchKey];
            if (!ramo) return false;

            if (ramo.isRevert) {
                if (fighter.formaIndex === 0) {
                    spawnFloatingText(fighter.x, fighter.y - 64, "JÁ ESTÁ NA FORMA BASE", "#cbd5e1", 12);
                    return false;
                }
                const baseForma = applyFighterForm(fighter, 0, cfg);
                fighter.picoAscensaoTimer = 0;
                fighter.picoAscensaoDanoMult = 1.0;
                const kiGain = ramo.kiRefund !== undefined ? ramo.kiRefund : 15;
                fighter.ki = Math.min(fighter.kiMax, fighter.ki + kiGain);
                fighter.cooldownO = cfg.cooldown || 3.0;
                fighter.cooldownOMax = cfg.cooldown || 3.0;
                fighter.invulnTimer = Math.max(fighter.invulnTimer, 0.35);
                if (fighter.stats) fighter.stats.usosO += 1;

                spawnShockwave(fighter.x, fighter.y, 16, 110, "#94a3b8", 0.28);
                spawnImpactSparks(fighter.x, fighter.y, "#e2e8f0", 20);
                addScreenShake(6.5, 0.18);
                if (typeof DA.playSfx === "function") {
                    DA.playSfx("branch_select");
                    DA.playSfx("transform", { revert: true });
                }
                const isBuuRevert = fighter.personagem && fighter.personagem.id === "super_buu";
                spawnBanner(isBuuRevert ? "EXPULSOU ABSORÇÃO!" : "RETORNOU À BASE!", "#cbd5e1");
                spawnFloatingText(fighter.x, fighter.y - 74, `${baseForma ? baseForma.nome : "BASE"} (+${kiGain} KI)`, "#cbd5e1", 15);
                triggerMicroCinematic("TRANSFORM", fighter, 0.25, 0.38, 0.10);
                logBattleEvent(
                    getFighterLogLabel(fighter),
                    getFighterLogLabel(resolvedTarget),
                    "TRANSFORMACAO",
                    `Retornou à Forma BASE (+${kiGain} Ki)`,
                    0,
                    0,
                    ["transformacao"]
                );
                return true;
            }

            const targetIdx = clamp(ramo.formIndex || 0, 0, formas.length - 1);
            const targetFormaDef = formas[targetIdx];
            if (fighter.formaIndex === targetIdx) {
                spawnFloatingText(fighter.x, fighter.y - 64, `JÁ ESTÁ EM ${targetFormaDef.nome}`, "#fde047", 12);
                return false;
            }

            const kiCost = ramo.custoKi !== undefined ? ramo.custoKi : (targetFormaDef.custoKi || cfg.custoKi || 45);
            if (fighter.ki < kiCost) {
                triggerInsufficientKi(fighter, kiCost);
                return false;
            }

            fighter.ki = Math.max(0, fighter.ki - kiCost);
            const nextForma = applyFighterForm(fighter, targetIdx, cfg);
            if (typeof DA.playSfx === "function") DA.playSfx("branch_select");
            applyTransformVictoryEffects(fighter, resolvedTarget, nextForma, cfg, { branchLabel: `Ramo [${ramo.key || branchKey.toUpperCase()}]` });
            return true;
        }

        if (cfg.tipo === "transformacao") {
            const formas = cfg.formas || [];
            if (!formas.length) return false;

            const isAtMax = fighter.formaIndex >= formas.length - 1;
            if (isAtMax) {
                const baseForma = applyFighterForm(fighter, 0, cfg);
                fighter.picoAscensaoTimer = 0;
                fighter.picoAscensaoDanoMult = 1.0;
                fighter.cooldownO = cfg.cooldown;
                fighter.cooldownOMax = cfg.cooldown;
                fighter.invulnTimer = Math.max(fighter.invulnTimer, 0.35);
                if (fighter.stats) fighter.stats.usosO += 1;

                spawnShockwave(fighter.x, fighter.y, 16, 110, "#94a3b8", 0.28);
                spawnImpactSparks(fighter.x, fighter.y, "#e2e8f0", 20);
                addScreenShake(6.5, 0.18);
                if (typeof DA.playSfx === "function") DA.playSfx("transform", { revert: true });
                spawnBanner("RETORNOU À BASE!", "#cbd5e1");
                spawnFloatingText(fighter.x, fighter.y - 74, `FORMA: ${baseForma ? baseForma.nome : "BASE"}`, "#cbd5e1", 15);
                triggerMicroCinematic("TRANSFORM", fighter, 0.25, 0.38, 0.10);
                logBattleEvent(
                    getFighterLogLabel(fighter),
                    getFighterLogLabel(resolvedTarget),
                    "TRANSFORMACAO",
                    "Retornou à Forma BASE",
                    0,
                    0,
                    ["transformacao"]
                );
                return true;
            }

            const targetIdx = safeOpts.skipToMax ? (formas.length - 1) : (fighter.formaIndex + 1);
            const nextFormaDef = formas[targetIdx] || {};
            const kiCost = safeOpts.kiCostOverride !== undefined
                ? safeOpts.kiCostOverride
                : (nextFormaDef.custoKi !== undefined ? nextFormaDef.custoKi : (cfg.custoKi || 45));
            if (fighter.ki < kiCost) {
                triggerInsufficientKi(fighter, kiCost);
                return false;
            }

            fighter.ki = Math.max(0, fighter.ki - kiCost);
            const nextForma = applyFighterForm(fighter, targetIdx, cfg);
            applyTransformVictoryEffects(fighter, resolvedTarget, nextForma, cfg, { skipToMax: Boolean(safeOpts.skipToMax) });
            return true;
        }

        // Recurso Canônico Individual
        if (cfg.subtipo === "semente_bolso" && (fighter.sementeBolsoUsos || 0) >= (cfg.maxUsos || 2)) {
            spawnFloatingText(fighter.x, fighter.y - 72, "SEM SEMENTES! (0/2)", "#f87171", 14);
            return false;
        }
        if (cfg.subtipo === "autorreparo_gete" && (fighter.metalRepairUsos || 0) >= (cfg.maxUsos || 2)) {
            spawnFloatingText(fighter.x, fighter.y - 72, "AUTORREPARO ESGOTADO! (0/2)", "#f87171", 14);
            return false;
        }

        if (cfg.subtipo === "pose_forca_ginyu") {
            const colGinyu = cfg.cor || "#a855f7";
            if (safeOpts.holdO) {
                if (fighter.bodyChangeUsed) {
                    spawnFloatingText(fighter.x, fighter.y - 74, "TROCA DE CORPOS JÁ USADA!", "#f87171", 14);
                    return false;
                }
                const holdCost = cfg.holdCustoKi || 75;
                if (fighter.ki < holdCost) {
                    triggerInsufficientKi(fighter, holdCost);
                    return false;
                }
                const selfHpRatio = fighter.hpMax > 0 ? (fighter.hp / fighter.hpMax) : 1;
                if (selfHpRatio >= (cfg.holdMaxSelfHpRatio || 0.45)) {
                    spawnFloatingText(fighter.x, fighter.y - 74, "EXIGE HP < 45% P/ TROCA DE CORPOS!", "#fde047", 13);
                    return false;
                }
                if (!resolvedTarget || resolvedTarget.knockedOut || resolvedTarget.estado === ESTADOS.KO || resolvedTarget.estado === ESTADOS.AGARRADO) {
                    spawnFloatingText(fighter.x, fighter.y - 74, "SEM ALVO VÁLIDO!", "#cbd5e1", 13);
                    return false;
                }
                if (resolvedTarget.colosso) {
                    spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 74, "COLOSSO IMUNE À TROCA DE CORPOS!", "#f87171", 13);
                    return false;
                }
                const targetHpRatio = resolvedTarget.hpMax > 0 ? (resolvedTarget.hp / resolvedTarget.hpMax) : 0;
                if (targetHpRatio <= (cfg.holdMinTargetHpRatio || 0.55)) {
                    spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 74, "ALVO PRECISA TER > 55% HP!", "#fde047", 13);
                    return false;
                }
                const distTarget = Math.hypot(
                    resolvedTarget.x - fighter.x,
                    (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0))
                );
                if (distTarget > (cfg.holdMaxDist || 400) + (resolvedTarget.radius || 34)) {
                    spawnFloatingText(fighter.x, fighter.y - 74, "ALVO FORA DE ALCANCE (> 400px)!", "#fde047", 13);
                    return false;
                }

                fighter.ki = Math.max(0, fighter.ki - holdCost);
                fighter.cooldownO = cfg.cooldown || 12.0;
                fighter.cooldownOMax = cfg.cooldown || 12.0;
                fighter.bodyChangeUsed = true;
                if (fighter.stats) fighter.stats.usosO += 1;

                const minRatio = cfg.holdMinHpRatioAfter || 0.15;
                const newSelfRatio = clamp(targetHpRatio, minRatio, 1.0);
                const newTargetRatio = clamp(selfHpRatio, minRatio, 1.0);
                fighter.hp = clamp(Math.max(1, Math.round(fighter.hpMax * newSelfRatio)), 1, fighter.hpMax);
                resolvedTarget.hp = clamp(Math.max(1, Math.round(resolvedTarget.hpMax * newTargetRatio)), 1, resolvedTarget.hpMax);
                fighter.hpTrail = Math.max(fighter.hpTrail || 0, fighter.hp);
                resolvedTarget.hpTrail = Math.max(resolvedTarget.hpTrail || 0, resolvedTarget.hp);
                resolvedTarget.hitFlashTimer = 0.28;
                fighter.facing = resolvedTarget.x >= fighter.x ? 1 : -1;

                const fxX = fighter.x + fighter.facing * 24;
                const fxY = fighter.y + (fighter.floatOffsetY || 0) - 10;
                const txX = resolvedTarget.x;
                const txY = resolvedTarget.y + (resolvedTarget.floatOffsetY || 0) - 10;
                gameState.bodyChangeBeam = {
                    x1: fxX,
                    y1: fxY,
                    x2: txX,
                    y2: txY,
                    life: 0.55,
                    maxLife: 0.55
                };
                if (typeof DA.playSfx === "function") DA.playSfx("body_change");
                spawnShockwave(fxX, fxY, 16, 150, "#a855f7", 0.38);
                spawnShockwave(txX, txY, 18, 175, "#e879f9", 0.42);
                spawnImpactSparks(fxX, fxY, "#f5d0fe", 26);
                spawnImpactSparks(txX, txY, "#c084fc", 32);
                addScreenShake(11.0, 0.28);
                spawnBanner("TROCA DE CORPOS!", "#c084fc");
                spawnFloatingText(fighter.x, fighter.y - 84, `HP -> ${Math.round(newSelfRatio * 100)}%`, "#4ade80", 17);
                spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 84, `HP -> ${Math.round(newTargetRatio * 100)}%`, "#f87171", 17);
                triggerMicroCinematic("TRANSFORM", resolvedTarget, 0.30, 0.30, 0.14);
                logBattleEvent(
                    getFighterLogLabel(fighter),
                    getFighterLogLabel(resolvedTarget),
                    "Troca de Corpos",
                    `Trocou % HP (${Math.round(selfHpRatio * 100)}% <-> ${Math.round(targetHpRatio * 100)}%)`,
                    0,
                    0,
                    ["recursoO", "trocaCorpos"]
                );
                return true;
            }

            const poseCost = cfg.custoKi || 45;
            if (fighter.ki < poseCost) {
                triggerInsufficientKi(fighter, poseCost);
                return false;
            }
            fighter.ki = Math.max(0, fighter.ki - poseCost);
            fighter.cooldownO = cfg.cooldown || 12.0;
            fighter.cooldownOMax = cfg.cooldown || 12.0;
            if (fighter.stats) fighter.stats.usosO += 1;

            const durG = cfg.duracao || 8.0;
            const applyPoseToMember = (member) => {
                if (!member || member.knockedOut || member.estado === ESTADOS.KO) return;
                member.recursoOBuffTimer = Math.max(member.recursoOBuffTimer || 0, durG);
                member.recursoODebuffTimer = 0;
                member.recursoODanoMult = Math.max(member.recursoODanoMult || 1.0, cfg.danoMult || 1.14);
                member.recursoOKiCargaMult = Math.max(member.recursoOKiCargaMult || 1.0, cfg.kiCargaMult || 1.15);
                spawnShockwave(member.x, member.y + (member.floatOffsetY || 0), 12, 115, colGinyu, 0.28);
                spawnImpactSparks(member.x, member.y + (member.floatOffsetY || 0), "#fde047", 20);
            };
            applyPoseToMember(fighter);
            const alliesGinyu = (typeof getAlliesOf === "function") ? getAlliesOf(fighter) : [];
            let allyBuffed = false;
            for (const ally of alliesGinyu) {
                if (ally && !ally.knockedOut && ally.estado !== ESTADOS.KO) {
                    applyPoseToMember(ally);
                    allyBuffed = true;
                    spawnFloatingText(ally.x, ally.y - 72, "FORMAÇÃO GINYU! +14% DANO • +15% KI", "#e879f9", 13);
                }
            }
            if (typeof DA.spawnPrismaticParticles === "function") {
                DA.spawnPrismaticParticles(fighter.x, fighter.y + (fighter.floatOffsetY || 0), 22);
            }
            if (typeof DA.playSfx === "function") DA.playSfx("ginyu_pose");
            addScreenShake(7.5, 0.20);
            spawnBanner("POSE DE FORÇA GINYU!", colGinyu);
            spawnFloatingText(fighter.x, fighter.y - 78, "+14% DANO • +15% KI (8s)", "#e879f9", 15);
            triggerMicroCinematic("TRANSFORM", fighter, 0.24, 0.36, 0.12);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                "Pose de Força Ginyu",
                allyBuffed ? "+14% Dano e +15% Ki p/ toda a equipe (8s)" : "+14% Dano e +15% Ki (8s)",
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        const kiCost = cfg.custoKi || 35;
        if (fighter.ki < kiCost) {
            triggerInsufficientKi(fighter, kiCost);
            return false;
        }

        fighter.ki = Math.max(0, fighter.ki - kiCost);
        fighter.cooldownO = cfg.cooldown || 12.0;
        fighter.cooldownOMax = cfg.cooldown || 12.0;
        if (fighter.stats) fighter.stats.usosO += 1;
        const col = cfg.cor || "#fde047";
        if (typeof DA.playSfx === "function") DA.playSfx("resource_o", { subtipo: cfg.subtipo || "explosao_ki" });

        if (cfg.subtipo === "pose_invencivel") {
            const durR = cfg.duracao || 7.0;
            const defAmtR = cfg.recuperaDefesa || 35;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defAmtR);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }
            fighter.recursoOBuffTimer = durR;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoRecebidoMult = cfg.danoRecebidoMult || 0.85;
            if (typeof DA.playSfx === "function") DA.playSfx("ginyu_pose");
            spawnShockwave(fighter.x, fighter.y, 14, 138, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#fed7aa", 24);
            addScreenShake(8.0, 0.20);
            spawnBanner("POSE INVENCÍVEL!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+${defAmtR} DEF • -15% DANO SOFRIDO (${durR.toFixed(0)}s)`, "#fb923c", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+${defAmtR} DEF e -15% Dano sofrido (${durR.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "velocidade_maxima") {
            const durB = cfg.duracao || 7.0;
            fighter.recursoOBuffTimer = durB;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoOVelMult = cfg.velMult || 1.18;
            fighter.recursoOVelComboMult = cfg.velComboMult || 1.18;
            if (typeof DA.playSfx === "function") DA.playSfx("ginyu_pose");
            spawnShockwave(fighter.x, fighter.y, 12, 135, col, 0.28);
            spawnImpactSparks(fighter.x, fighter.y, "#bae6fd", 26);
            addScreenShake(7.0, 0.18);
            spawnBanner("VELOCIDADE MÁXIMA!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+18% VOO & COMBO (${durB.toFixed(0)}s)`, "#7dd3fc", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+18% Velocidade de voo e combo (${durB.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "furacao_vermelho") {
            const durJ = cfg.duracao || 7.0;
            fighter.recursoOBuffTimer = durJ;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoOEnergiaMult = cfg.energiaDanoMult || 1.15;
            fighter.recursoOKiCostMult = cfg.custoKiMult || 0.85;
            if (typeof DA.playSfx === "function") DA.playSfx("ginyu_pose");
            spawnShockwave(fighter.x, fighter.y, 14, 138, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#fca5a5", 26);
            addScreenShake(7.5, 0.18);
            spawnBanner("FURACÃO VERMELHO!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+15% ENERGIA • -15% CUSTO KI (${durJ.toFixed(0)}s)`, "#f87171", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+15% Dano de Energia e -15% Custo Ki (${durJ.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "paralisia_temporal") {
            const maxR = cfg.raio || 460;
            const stunDur = cfg.stunDuracao || 1.35;
            const immDur = cfg.imunidadeAlvoDuracao || 4.5;
            const fx = fighter.x;
            const fy = fighter.y + (fighter.floatOffsetY || 0);
            gameState.timeFreezeOverlayTimer = stunDur;
            gameState.timeFreezePulse = { x: fx, y: fy, maxR, life: 0.48, maxLife: 0.48 };
            if (typeof DA.playSfx === "function") DA.playSfx("time_freeze");
            spawnShockwave(fx, fy, 18, maxR * 0.85, "#06b6d4", 0.38);
            spawnShockwave(fx, fy, 10, maxR * 0.55, "#e2e8f0", 0.30);
            addScreenShake(7.5, 0.20);
            spawnBanner("PARALISIA TEMPORAL!", "#22d3ee");

            const enemiesG = (typeof getEnemiesOf === "function") ? getEnemiesOf(fighter) : (resolvedTarget ? [resolvedTarget] : []);
            let frozeCount = 0;
            for (const cand of enemiesG) {
                if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                const distC = Math.hypot(cand.x - fx, (cand.y + (cand.floatOffsetY || 0)) - fy);
                if (distC <= maxR + (cand.radius || 34)) {
                    if ((cand.timeFreezeImmuneTimer || 0) > 0 || (cand.telecineseImmuneTimer || 0) > 0) {
                        spawnFloatingText(cand.x, cand.y - 76, "IMUNE À PARALISIA!", "#cbd5e1", 13);
                        continue;
                    }
                    frozeCount += 1;
                    cancelGenkiChargeIfInterrupted(cand);
                    clearElasticArm(cand, true);
                    clearHeavyUIfInterrupted(cand, true, true);
                    cand.parryTimer = 0;
                    cand.guardHoldTime = 0;
                    cand.estado = ESTADOS.ATORDOADO;
                    cand.stunTimer = Math.max(cand.stunTimer || 0, stunDur);
                    cand.timeFreezeVisualTimer = Math.max(cand.timeFreezeVisualTimer || 0, stunDur);
                    cand.timeFreezeImmuneTimer = immDur + stunDur;
                    cand.hitstunTimer = 0;
                    cand.knockbackTimer = 0;
                    cand.attackTimer = 0;
                    cand.vx = 0;
                    cand.vy = 0;
                    spawnShockwave(cand.x, cand.y, 12, 86, "#67e8f9", 0.28);
                    spawnImpactSparks(cand.x, cand.y, "#e0f2fe", 18);
                    spawnFloatingText(cand.x, cand.y - 78, `TEMPO CONGELADO (${stunDur.toFixed(2)}s)!`, "#67e8f9", 15);
                }
            }
            if (frozeCount === 0) {
                spawnFloatingText(fighter.x, fighter.y - 74, "PARALISIA TEMPORAL (SEM ALVO)", "#94a3b8", 13);
            }
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `Congelou ${frozeCount} inimigo(s) por ${stunDur.toFixed(2)}s`, 0, 0, ["recursoO", "stun"]);
            return true;
        }

        if (cfg.subtipo === "absorcao_cibernetica" || cfg.subtipo === "sobrecarga_absorcao" || cfg.subtipo === "absorcao_energia") {
            const absDur = cfg.duracao || 2.2;
            fighter.energyAbsorbTimer = absDur;
            fighter.energyAbsorbKiGain = cfg.ganhoKi || 18;
            fighter.energyAbsorbHpGain = cfg.ganhoHp || 8;
            fighter.energyAbsorbDmgBuffDur = cfg.absorbDmgBuffDur || 0;
            fighter.energyAbsorbDmgBuffMult = cfg.absorbDmgBuffMult || 1.0;
            if (typeof DA.playSfx === "function") DA.playSfx("energy_absorb");
            spawnShockwave(fighter.x, fighter.y, 14, 108, col, 0.28);
            spawnImpactSparks(fighter.x + fighter.facing * 22, fighter.y, "#38bdf8", 20);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(fighter.x, fighter.y - 76, `POSTURA DE ABSORÇÃO (${absDur.toFixed(1)}s)`, col, 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `Postura de Absorção ativa (${absDur.toFixed(1)}s)`, 0, 0, ["recursoO", "barreira"]);
            return true;
        }

        if (cfg.subtipo === "aura_suprema_ssj4") {
            const durG = cfg.duracao || 8.0;
            fighter.recursoOBuffTimer = durG;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = cfg.danoMult || 1.14;
            fighter.recursoOVelMult = cfg.velMult || 1.12;
            if (typeof DA.playSfx === "function") DA.playSfx("ssj4_roar");
            spawnShockwave(fighter.x, fighter.y, 16, 150, "#facc15", 0.34);
            spawnShockwave(fighter.x, fighter.y, 10, 115, "#38bdf8", 0.28);
            spawnImpactSparks(fighter.x, fighter.y, "#f43f5e", 28);
            addScreenShake(9.0, 0.22);
            spawnBanner("AURA SUPREMA SSJ4!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+14% DANO • +12% VEL (${durG.toFixed(0)}s)`, "#fde047", 15);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+14% Dano e +12% Velocidade (${durG.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "nevoeiro_glacial") {
            const maxR = cfg.alcance || 420;
            const stunDur = cfg.stunDuracao || 1.0;
            const immDur = cfg.imunidadeAlvoDuracao || 4.5;
            const slowDur = cfg.slowDuracao || 4.0;
            const fx = fighter.x;
            const fy = fighter.y + (fighter.floatOffsetY || 0);

            let hitTgt = null;
            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const d = Math.hypot(resolvedTarget.x - fx, (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - fy);
                if (d <= maxR + (resolvedTarget.radius || 34)) {
                    hitTgt = resolvedTarget;
                }
            }
            if (!hitTgt && typeof getEnemiesOf === "function") {
                let bestD = Infinity;
                for (const cand of getEnemiesOf(fighter)) {
                    if (!cand || cand.knockedOut || cand.estado === ESTADOS.AGARRADO) continue;
                    const d = Math.hypot(cand.x - fx, (cand.y + (cand.floatOffsetY || 0)) - fy);
                    if (d <= maxR + (cand.radius || 34) && d < bestD) {
                        bestD = d;
                        hitTgt = cand;
                    }
                }
            }

            if (hitTgt) {
                fighter.facing = hitTgt.x >= fighter.x ? 1 : -1;
                gameState.iceFreezeBeam = {
                    x1: fx + fighter.facing * 20,
                    y1: fy - 12,
                    x2: hitTgt.x,
                    y2: hitTgt.y + (hitTgt.floatOffsetY || 0),
                    life: 0.42,
                    maxLife: 0.42
                };
                hitTgt.iceSlowTimer = Math.max(hitTgt.iceSlowTimer || 0, slowDur);
                if ((hitTgt.timeFreezeImmuneTimer || 0) > 0 || (hitTgt.telecineseImmuneTimer || 0) > 0) {
                    spawnFloatingText(hitTgt.x, hitTgt.y - 76, "IMUNE AO CONGELAMENTO! (-20% VEL)", "#7dd3fc", 13);
                } else {
                    cancelGenkiChargeIfInterrupted(hitTgt);
                    clearElasticArm(hitTgt, true);
                    clearHeavyUIfInterrupted(hitTgt, true, true);
                    hitTgt.parryTimer = 0;
                    hitTgt.guardHoldTime = 0;
                    hitTgt.estado = ESTADOS.ATORDOADO;
                    hitTgt.stunTimer = Math.max(hitTgt.stunTimer || 0, stunDur);
                    hitTgt.timeFreezeVisualTimer = Math.max(hitTgt.timeFreezeVisualTimer || 0, stunDur);
                    hitTgt.timeFreezeImmuneTimer = immDur + stunDur;
                    hitTgt.hitstunTimer = 0;
                    hitTgt.knockbackTimer = 0;
                    hitTgt.attackTimer = 0;
                    hitTgt.vx *= 0.1;
                    hitTgt.vy *= 0.1;
                    spawnShockwave(hitTgt.x, hitTgt.y, 14, 96, "#38bdf8", 0.30);
                    spawnImpactSparks(hitTgt.x, hitTgt.y, "#e0f2fe", 24);
                    spawnFloatingText(hitTgt.x, hitTgt.y - 78, `CONGELADO (${stunDur.toFixed(1)}s) • -20% VEL!`, "#7dd3fc", 15);
                }
            } else {
                gameState.iceFreezeBeam = {
                    x1: fx + fighter.facing * 20,
                    y1: fy - 12,
                    x2: fx + fighter.facing * Math.min(maxR, 340),
                    y2: fy - 12,
                    life: 0.34,
                    maxLife: 0.34
                };
                spawnFloatingText(fighter.x, fighter.y - 74, "NEVOEIRO GLACIAL (FORA DE ALCANCE)", "#94a3b8", 13);
            }
            if (typeof DA.playSfx === "function") DA.playSfx("ice_freeze");
            spawnShockwave(fx, fy, 12, 128, "#38bdf8", 0.28);
            addScreenShake(6.5, 0.16);
            spawnBanner("NEVOEIRO GLACIAL!", col);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(hitTgt || resolvedTarget), cfg.nome, hitTgt ? `Congelou ${stunDur.toFixed(1)}s e -20% Vel (${slowDur.toFixed(0)}s)` : "Rajada criogênica sem alvo próximo", 0, 0, ["recursoO", "stun"]);
            return true;
        }

        if (cfg.subtipo === "devorar_luz") {
            const maxR = cfg.raio || 320;
            const drainMax = cfg.drenoKiMax || 22;
            const durY = cfg.duracao || 7.0;
            const fx = fighter.x;
            const fy = fighter.y + (fighter.floatOffsetY || 0);
            let totalDrained = 0;

            const enemiesY = (typeof getEnemiesOf === "function") ? getEnemiesOf(fighter) : (resolvedTarget ? [resolvedTarget] : []);
            for (const cand of enemiesY) {
                if (!cand || cand.knockedOut) continue;
                const d = Math.hypot(cand.x - fx, (cand.y + (cand.floatOffsetY || 0)) - fy);
                if (d <= maxR + (cand.radius || 34) && !(cand.raca && cand.raca.imuneDrenoKi)) {
                    const drained = Math.min(cand.ki || 0, drainMax);
                    if (drained > 0) {
                        cand.ki = Math.max(0, cand.ki - drained);
                        totalDrained += drained;
                        spawnFloatingText(cand.x, cand.y - 76, `-${Math.round(drained)} KI (DEVORADO)`, "#a3e635", 13);
                    }
                }
            }
            let dispelledCount = 0;
            for (let pi = gameState.projectiles.length - 1; pi >= 0; pi--) {
                const pr = gameState.projectiles[pi];
                if (!pr || pr.owner === fighter || pr.tipo === "cuspe_petrificante") continue;
                if (pr.owner && fighter.team && pr.owner.team === fighter.team) continue;
                const isCommonProj = pr.tipo === "ki_blast" || pr.tipo === "death_beam" || pr.tipo === "projetil_sombrio" || pr.tipo === "hakai_orb" || pr.tipo === "rajada_rapida";
                if (!isCommonProj) continue;
                if (Math.hypot(pr.x - fx, pr.y - fy) <= maxR + (pr.radius || 14)) {
                    spawnImpactSparks(pr.x, pr.y, "#84cc16", 10);
                    gameState.projectiles.splice(pi, 1);
                    dispelledCount += 1;
                    totalDrained += 4;
                }
            }
            if (totalDrained > 0) {
                fighter.ki = Math.min(fighter.kiMax, fighter.ki + totalDrained);
            }
            fighter.recursoOBuffTimer = durY;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoOFisicoMult = cfg.danoFisicoMult || 1.15;
            if (typeof DA.playSfx === "function") DA.playSfx("energy_absorb");
            spawnShockwave(fx, fy, 18, maxR * 0.72, "#84cc16", 0.34);
            spawnImpactSparks(fx, fy, "#bef264", 24);
            addScreenShake(8.5, 0.22);
            spawnBanner("DEVORAR LUZ!", col);
            spawnFloatingText(fighter.x, fighter.y - 80, `+15% FÍSICO${totalDrained > 0 ? ` • +${Math.round(totalDrained)} KI` : ""}`, "#bef264", 15);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `Sugou ${Math.round(totalDrained)} Ki, dissipou ${dispelledCount} projétil(eis) e +15% Físico (${durY.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "raio_transmutacao") {
            const maxR = cfg.alcanceMax || 360;
            const stunDur = cfg.stunDuracao || 1.0;
            const immDur = cfg.imunidadeAlvoDuracao || 4.5;
            const durE = cfg.duracao || 6.0;
            const fx = fighter.x;
            const fy = fighter.y + (fighter.floatOffsetY || 0);

            fighter.recursoOBuffTimer = durE;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoOVelComboMult = cfg.velComboMult || 1.15;

            let hitTgt = null;
            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const d = Math.hypot(resolvedTarget.x - fx, (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - fy);
                if (d <= maxR + (resolvedTarget.radius || 34)) {
                    hitTgt = resolvedTarget;
                }
            }
            if (!hitTgt && typeof getEnemiesOf === "function") {
                let bestD = Infinity;
                for (const cand of getEnemiesOf(fighter)) {
                    if (!cand || cand.knockedOut || cand.estado === ESTADOS.AGARRADO) continue;
                    const d = Math.hypot(cand.x - fx, (cand.y + (cand.floatOffsetY || 0)) - fy);
                    if (d <= maxR + (cand.radius || 34) && d < bestD) {
                        bestD = d;
                        hitTgt = cand;
                    }
                }
            }

            if (hitTgt) {
                fighter.facing = hitTgt.x >= fighter.x ? 1 : -1;
                gameState.transmuteBeam = {
                    x1: fx + fighter.facing * 18,
                    y1: fy - 18,
                    x2: hitTgt.x,
                    y2: hitTgt.y + (hitTgt.floatOffsetY || 0),
                    life: 0.36,
                    maxLife: 0.36
                };
                if ((hitTgt.timeFreezeImmuneTimer || 0) > 0 || (hitTgt.telecineseImmuneTimer || 0) > 0) {
                    spawnFloatingText(hitTgt.x, hitTgt.y - 76, "IMUNE À TRANSMUTAÇÃO!", "#cbd5e1", 13);
                } else {
                    cancelGenkiChargeIfInterrupted(hitTgt);
                    clearElasticArm(hitTgt, true);
                    clearHeavyUIfInterrupted(hitTgt, true, true);
                    hitTgt.parryTimer = 0;
                    hitTgt.guardHoldTime = 0;
                    hitTgt.estado = ESTADOS.ATORDOADO;
                    hitTgt.stunTimer = Math.max(hitTgt.stunTimer || 0, stunDur);
                    hitTgt.timeFreezeImmuneTimer = immDur + stunDur;
                    hitTgt.hitstunTimer = 0;
                    hitTgt.knockbackTimer = 0;
                    hitTgt.attackTimer = 0;
                    hitTgt.vx *= 0.1;
                    hitTgt.vy *= 0.1;
                    spawnShockwave(hitTgt.x, hitTgt.y, 12, 84, "#ec4899", 0.26);
                    spawnImpactSparks(hitTgt.x, hitTgt.y, "#fbcfe8", 20);
                    spawnFloatingText(hitTgt.x, hitTgt.y - 78, `TRANSMUTAÇÃO! (${stunDur.toFixed(1)}s)`, "#f472b6", 15);
                }
            }
            if (typeof DA.playSfx === "function") DA.playSfx("telekinesis_freeze");
            spawnShockwave(fx, fy, 12, 110, "#ec4899", 0.26);
            spawnBanner("RAIO DE TRANSMUTAÇÃO!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+15% VEL COMBO (${durE.toFixed(0)}s)`, "#f472b6", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(hitTgt || resolvedTarget), cfg.nome, hitTgt ? `Atordoou ${stunDur.toFixed(1)}s e +15% Vel Combo (${durE.toFixed(1)}s)` : `+15% Vel Combo (${durE.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "cura_majin") {
            const perfil = getPerfil(fighter);
            const healAmount = Math.round(fighter.hpMax * (cfg.curaPct || 0.22) * (perfil.curaMult || 1.0));
            const actualHeal = Math.max(0, Math.min(fighter.hpMax, fighter.hp + healAmount) - fighter.hp);
            fighter.hp = Math.min(fighter.hpMax, fighter.hp + healAmount);

            spawnShockwave(fighter.x, fighter.y, 14, 120, col, 0.32);
            spawnImpactSparks(fighter.x, fighter.y, col, 30);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(fighter.x, fighter.y - 74, `+${Math.round(actualHeal)} HP`, "#f9a8d4", 18);
            applyTeamHealShare(fighter);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.35, 0.12);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(fighter),
                cfg.nome,
                `Recuperou +${Math.round(actualHeal)} HP`,
                0,
                0,
                ["recursoO", "cura"]
            );
            return true;
        }

        if (cfg.subtipo === "pico_acucar") {
            const durSugar = cfg.duracao || 7.5;
            const dmgMultSugar = cfg.danoMult || 1.24;
            const velMultSugar = cfg.velMult || 1.20;
            const dmgPctSugar = Math.round((dmgMultSugar - 1) * 100);
            const velPctSugar = Math.round((velMultSugar - 1) * 100);
            fighter.recursoOBuffTimer = durSugar;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = dmgMultSugar;
            fighter.recursoOVelMult = velMultSugar;
            fighter.recursoODebuffVelMult = 1.0;
            fighter.recursoOPendingDebuff = {
                duracao: cfg.debuffDuracao || 2.0,
                kiPerda: cfg.debuffKiPerda !== undefined ? cfg.debuffKiPerda : 20,
                velMult: cfg.debuffVelMult || 0.88
            };

            spawnShockwave(fighter.x, fighter.y, 14, 125, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#fde047", 26);
            addScreenShake(7.5, 0.20);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(fighter.x, fighter.y - 74, `+${dmgPctSugar}% DANO • +${velPctSugar}% VEL`, col, 15);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.34, 0.13);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `+${dmgPctSugar}% Dano e +${velPctSugar}% Vel (${durSugar.toFixed(1)}s)`,
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "barreira_energia") {
            const perfil = getPerfil(fighter);
            const barDur = (cfg.duracao || 1.8) + (perfil.barreiraDuracaoBonus || 0);
            fighter.barreiraTimer = barDur;
            fighter.barreiraCelestial = false;

            spawnShockwave(fighter.x, fighter.y, 18, cfg.raioEmpurrao || 165, col, 0.34);
            spawnImpactSparks(fighter.x, fighter.y, "#4ade80", 28);
            addScreenShake(8.0, 0.20);
            spawnBanner(`${cfg.nome}!`, "#4ade80");
            spawnFloatingText(fighter.x, fighter.y - 74, `BARREIRA ATIVA (${barDur.toFixed(1)}s)`, "#4ade80", 15);
            triggerMicroCinematic("TRANSFORM", fighter, 0.25, 0.36, 0.12);

            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                const dist = Math.hypot(dx, dy) || 1;
                if (dist <= (cfg.raioEmpurrao || 165) + resolvedTarget.radius) {
                    const pushForce = cfg.forcaEmpurrao || 560;
                    resolvedTarget.vx = (dx / dist) * pushForce;
                    resolvedTarget.vy = (dy / dist) * pushForce * 0.7 - 60;
                    spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, "#4ade80", 16);
                }
            }
            if (typeof DA.applyShockwaveToDragonBalls === "function") {
                DA.applyShockwaveToDragonBalls(fighter.x, fighter.y + (fighter.floatOffsetY || 0), cfg.raioEmpurrao || 165, 600);
            }

            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `Barreira 360° (${barDur.toFixed(1)}s)`,
                0,
                0,
                ["recursoO", "barreira"]
            );
            return true;
        }

        if (cfg.subtipo === "autoridade_imperial") {
            const physMultImp = cfg.danoFisicoMult || 1.20;
            const guardMultImp = cfg.danoGuardaMult || 1.20;
            const physPctImp = Math.round((physMultImp - 1) * 100);
            fighter.recursoOBuffTimer = cfg.duracao || 6.5;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = physMultImp;
            fighter.recursoOGuardaMult = guardMultImp;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = cfg.knockbackRecebidoMult || 0.65;
            fighter.recursoODebuffVelMult = 1.0;
            fighter.recursoOPendingDebuff = null;

            const pushRad = cfg.raioEmpurrao || 190;
            spawnShockwave(fighter.x, fighter.y, 18, pushRad, col, 0.34);
            spawnImpactSparks(fighter.x, fighter.y, col, 30);
            addScreenShake(9.0, 0.22);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(fighter.x, fighter.y - 74, `+${physPctImp}% FÍSICO/GUARDA • -RECUO`, col, 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.34, 0.13);

            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                const dist = Math.hypot(dx, dy) || 1;
                if (dist <= pushRad + resolvedTarget.radius) {
                    const pushForce = cfg.forcaEmpurrao || 580;
                    const kbMult = getKnockbackRecebidoMult(resolvedTarget);
                    resolvedTarget.vx = (dx / dist) * pushForce * kbMult;
                    resolvedTarget.vy = ((dy / dist) * pushForce * 0.65 - 50) * kbMult;
                    spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, col, 18);
                    spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 68, "PRESSÃO IMPERIAL!", col, 14);
                }
            }
            if (typeof DA.applyShockwaveToDragonBalls === "function") {
                DA.applyShockwaveToDragonBalls(fighter.x, fighter.y + (fighter.floatOffsetY || 0), pushRad, 600);
            }

            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `+${physPctImp}% Dano Físico/Guarda e Menor Recuo (${(cfg.duracao || 6.5).toFixed(1)}s)`,
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "taiyoken") {
            const flashRadius = cfg.raio || 340;
            const stunDur = cfg.stunDuracao || 1.1;
            const fx = fighter.x;
            const fy = fighter.y + fighter.floatOffsetY;

            if (typeof DA.playSfx === "function") DA.playSfx("taiyoken");
            if (typeof DA.spawnTaiyokenFlash === "function") {
                DA.spawnTaiyokenFlash(fx, fy - 12, flashRadius);
            } else {
                spawnShockwave(fx, fy, 18, flashRadius, "#fef08a", 0.36);
                spawnShockwave(fx, fy, 10, flashRadius * 0.65, "#ffffff", 0.26);
                spawnImpactSparks(fx, fy, "#fef08a", 34);
            }
            addScreenShake(8.0, 0.22);
            spawnBanner("TAIYOKEN!", "#fef08a");

            for (const pr of gameState.projectiles) {
                if (pr && pr.target === fighter && !pr.lockPerdido) {
                    pr.lockPerdido = true;
                }
            }
            for (const bm of gameState.beams) {
                if (bm && bm.target === fighter && !bm.lockPerdido) {
                    bm.lockPerdido = true;
                }
            }

            let blinded = false;
            let firstAffected = resolvedTarget;
            const taiyokenTargets = (typeof getEnemiesOf === "function")
                ? getEnemiesOf(fighter)
                : (resolvedTarget ? [resolvedTarget] : []);
            for (const cand of taiyokenTargets) {
                if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                const dx = cand.x - fx;
                const dy = (cand.y + cand.floatOffsetY) - fy;
                const dist = Math.hypot(dx, dy);
                const facingToward = Math.abs(fx - cand.x) < 12 || ((fx - cand.x) * cand.facing > 0);

                if (dist <= flashRadius + cand.radius) {
                    firstAffected = cand;
                    const isImmuneBlind = Boolean(
                        cand.raca &&
                        (cand.raca.id === "shin_jin" || (cand.raca.passivaConfig && cand.raca.passivaConfig.imuneCegueira))
                    );
                    if (cand.barreiraTimer > 0) {
                        spawnFloatingText(cand.x, cand.y - 68, "BARREIRA! CLARÃO BLOQUEADO", "#4ade80", 13);
                    } else if (isImmuneBlind) {
                        spawnShockwave(cand.x, cand.y + (cand.floatOffsetY || 0), 12, 68, "#fde047", 0.24);
                        spawnFloatingText(cand.x, cand.y - 68, "SERENIDADE! IMUNE A CEGUEIRA", "#fde047", 13);
                        logBattleEvent(
                            getFighterLogLabel(cand),
                            getFighterLogLabel(fighter),
                            "Serenidade Divina",
                            "Resistiu ao Taiyoken (Imune a Cegueira)",
                            0,
                            0,
                            ["passiva", "divino"]
                        );
                    } else if (!facingToward) {
                        spawnFloatingText(cand.x, cand.y - 68, "DE COSTAS! NÃO CEGOU", "#cbd5e1", 13);
                    } else {
                        blinded = true;
                        cancelGenkiChargeIfInterrupted(cand);
                        clearElasticArm(cand, true);
                        clearHeavyUIfInterrupted(cand, true, true);
                        cand.parryTimer = 0;
                        cand.guardHoldTime = 0;
                        cand.estado = ESTADOS.ATORDOADO;
                        cand.stunTimer = stunDur;
                        cand.cegadoTimer = stunDur;
                        cand.hitstunTimer = 0;
                        cand.knockbackTimer = 0;
                        cand.attackTimer = 0;
                        cand.petrificadoTimer = 0;
                        cand.vx *= 0.2;
                        cand.vy *= 0.2;
                        spawnImpactSparks(cand.x, cand.y - 20, "#ffffff", 22);
                        spawnFloatingText(cand.x, cand.y - 76, `CEGADO! (${stunDur.toFixed(1)}s)`, "#fef08a", 16);
                    }
                }
            }

            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(firstAffected),
                "Taiyoken",
                blinded ? `Alvo Cegado e Defesa Aberta (${stunDur.toFixed(1)}s)` : "Clarão Solar (Sem acerto)",
                0,
                0,
                ["recursoO", "taiyoken"]
            );
            return true;
        }

        if (cfg.subtipo === "foco_terceiro_olho") {
            const dur = cfg.duracao || 6.0;
            fighter.focoTerceiroOlhoTimer = dur;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = 1.0;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = 1.0;
            fighter.recursoODebuffVelMult = 1.0;
            fighter.recursoOPendingDebuff = null;

            spawnShockwave(fighter.x, fighter.y - 16, 10, 125, "#facc15", 0.30);
            spawnImpactSparks(fighter.x, fighter.y - 22, "#fef08a", 26);
            addScreenShake(7.0, 0.18);
            spawnBanner("FOCO DO TERCEIRO OLHO!", "#facc15");
            spawnFloatingText(fighter.x, fighter.y - 78, "+12% J DANO/VEL • -50% HP KIKOHO", "#fde047", 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.24, 0.36, 0.12);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                "+12% Dano/Vel Combo J e 4% HP Shin Kikoho (6s)",
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "cuspe_petrificante") {
            let dirX = fighter.facing;
            let dirY = 0;
            const slot = getFighterSlot(fighter);
            if (isFighterHumanControlled(fighter)) {
                const dir = getDirectionalInput(slot);
                if (dir.active) {
                    dirX = dir.x;
                    dirY = dir.y;
                } else if (resolvedTarget) {
                    dirX = resolvedTarget.x - fighter.x;
                    dirY = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                }
            } else if (resolvedTarget) {
                dirX = resolvedTarget.x - fighter.x;
                dirY = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
            }
            const mag = Math.hypot(dirX, dirY) || 1;
            const nx = dirX / mag;
            const ny = dirY / mag;
            if (Math.abs(nx) > 0.05) fighter.facing = nx > 0 ? 1 : -1;

            const physScale = fighter.escalaFisica || 1.0;
            const spawnX = fighter.x + nx * (34 * physScale);
            const spawnY = fighter.y + fighter.floatOffsetY + ny * (26 * physScale) - 10;
            const spd = cfg.velocidade || 720;
            const maxAlcance = cfg.alcance || 360;
            const lifeTime = maxAlcance / spd;
            if (fighter.stats) fighter.stats.golpesTentados += 1;

            gameState.projectiles.push({
                tipo: "cuspe_petrificante",
                owner: fighter,
                target: resolvedTarget,
                x: spawnX,
                y: spawnY,
                vx: nx * spd,
                vy: ny * spd,
                speed: spd,
                radius: 16,
                damage: 0,
                guardDamage: cfg.danoGuarda || 28,
                stunDuracao: cfg.duracao || 1.4,
                straightLine: true,
                color: "#cbd5e1",
                coreColor: "#f8fafc",
                coneHalfAngle: 0,
                turnRate: 0,
                life: lifeTime,
                maxLife: lifeTime,
                lockPerdido: true,
                rebatido: false,
                resolved: false,
                isCurving: false,
                trail: []
            });

            spawnShockwave(spawnX, spawnY, 6, 36, "#e2e8f0", 0.16);
            spawnImpactSparks(spawnX, spawnY, "#f8fafc", 10);
            spawnFloatingText(fighter.x, fighter.y - 68, "CUSPE PETRIFICANTE!", "#e2e8f0", 14);
            return true;
        }

        if (cfg.subtipo === "teleporte_blocos") {
            const oldX = fighter.x;
            const oldY = fighter.y + fighter.floatOffsetY;

            for (const pr of gameState.projectiles) {
                if (pr && pr.target === fighter && !pr.lockPerdido) {
                    pr.lockPerdido = true;
                }
            }
            for (const bm of gameState.beams) {
                if (bm && bm.target === fighter && !bm.lockPerdido) {
                    bm.lockPerdido = true;
                }
            }

            if (typeof DA.spawnJanembaCubes === "function") {
                DA.spawnJanembaCubes(oldX, oldY, 22);
            } else {
                spawnImpactSparks(oldX, oldY, "#e879f9", 22);
            }
            spawnAfterimage(fighter, 0.30, "#e879f9");

            let newX = fighter.x + fighter.facing * 260;
            let newY = fighter.y;
            if (resolvedTarget && !resolvedTarget.knockedOut) {
                const behindDir = -resolvedTarget.facing;
                newX = resolvedTarget.x + behindDir * 92;
                newY = resolvedTarget.y;
                fighter.facing = resolvedTarget.x >= newX ? 1 : -1;
            }

            fighter.x = clamp(newX, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
            fighter.y = clamp(newY, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - fighter.radius);
            fighter.vx *= 0.25;
            fighter.vy *= 0.25;
            fighter.invulnTimer = Math.max(fighter.invulnTimer, cfg.invulnDuracao || 0.35);
            fighter.teleportVisualTimer = 0.16;
            fighter.estado = ESTADOS.TELEPORTE;
            fighter.janembaBlocosBuffTimer = cfg.buffDuracao || 2.0;
            fighter.janembaBlocosDanoMult = cfg.danoBonusMult || 1.15;
            fighter.recursoOBuffTimer = Math.max(fighter.recursoOBuffTimer || 0, cfg.buffDuracao || 2.0);

            if (typeof DA.spawnJanembaCubes === "function") {
                DA.spawnJanembaCubes(fighter.x, fighter.y + fighter.floatOffsetY, 24);
            } else {
                spawnImpactSparks(fighter.x, fighter.y, "#f43f5e", 24);
            }
            spawnShockwave(fighter.x, fighter.y, 12, 78, "#e879f9", 0.24);
            addScreenShake(6.5, 0.16);
            if (typeof DA.playSfx === "function") DA.playSfx("blocos_janemba");
            spawnFloatingText(fighter.x, fighter.y - 74, "TELEPORTE EM BLOCOS! +15% PRÓX.", "#e879f9", 14);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                "Surgiu atrás (+0.35s Invuln, +15% Próx. Golpe)",
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "cura_divina") {
            const perfil = getPerfil(fighter);
            const barSize = fighter.hpBarSize || fighter.hpMax || 95;
            const healAmount = Math.max(1, Math.round(barSize * (cfg.curaPct || 0.20) * (perfil.curaMult || 1.0)));
            const actualHeal = Math.max(0, Math.min(fighter.hpMax, fighter.hp + healAmount) - fighter.hp);
            fighter.hp = Math.min(fighter.hpMax, fighter.hp + healAmount);

            const hadDebuff = (fighter.corrupcaoTimer || 0) > 0 || (fighter.erosaoHakaiTimer || 0) > 0 ||
                (fighter.cegadoTimer || 0) > 0 || (fighter.petrificadoTimer || 0) > 0 || (fighter.recursoODebuffTimer || 0) > 0;
            fighter.corrupcaoTimer = 0;
            fighter.corrupcaoRegenMult = 1.0;
            fighter.erosaoHakaiTimer = 0;
            fighter.cegadoTimer = 0;
            fighter.petrificadoTimer = 0;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODebuffVelMult = 1.0;

            if (typeof DA.playSfx === "function") DA.playSfx("cura_kai");
            if (typeof DA.spawnDivineHealParticles === "function") {
                DA.spawnDivineHealParticles(fighter.x, fighter.y + fighter.floatOffsetY, "#fde047", 28);
            }
            spawnShockwave(fighter.x, fighter.y, 14, 125, "#fde047", 0.34);
            spawnImpactSparks(fighter.x, fighter.y, "#38bdf8", 24);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(
                fighter.x,
                fighter.y - 74,
                hadDebuff ? `+${Math.round(actualHeal)} HP • PURIFICADO!` : `+${Math.round(actualHeal)} HP`,
                "#fde047",
                17
            );
            applyTeamHealShare(fighter);
            triggerMicroCinematic("TRANSFORM", fighter, 0.25, 0.36, 0.12);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(fighter),
                cfg.nome,
                `Curou +${Math.round(actualHeal)} HP e purificou debuffs`,
                0,
                0,
                ["recursoO", "divino", "cura"]
            );
            return true;
        }

        if (cfg.subtipo === "kai_kai") {
            const oldX = fighter.x;
            const oldY = fighter.y + fighter.floatOffsetY;

            for (const pr of gameState.projectiles) {
                if (pr && pr.target === fighter && !pr.lockPerdido) {
                    pr.lockPerdido = true;
                }
            }
            for (const bm of gameState.beams) {
                if (bm && bm.target === fighter && !bm.lockPerdido) {
                    bm.lockPerdido = true;
                }
            }

            spawnAfterimage(fighter, 0.28, "#38bdf8");
            spawnShockwave(oldX, oldY, 10, 62, "#fde047", 0.22);

            let newX = fighter.x + fighter.facing * 320;
            let newY = fighter.y;
            if (resolvedTarget && !resolvedTarget.knockedOut) {
                const behindX = resolvedTarget.x - resolvedTarget.facing * 96;
                const altX = resolvedTarget.x + resolvedTarget.facing * 96;
                newX = (behindX >= CONFIG.ARENA.WALL_MARGIN && behindX <= CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN)
                    ? behindX
                    : altX;
                newY = resolvedTarget.y;
                fighter.facing = resolvedTarget.x >= newX ? 1 : -1;
            }

            fighter.x = clamp(newX, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
            fighter.y = clamp(newY, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - fighter.radius);
            fighter.vx *= 0.25;
            fighter.vy *= 0.25;
            fighter.invulnTimer = Math.max(fighter.invulnTimer, cfg.invulnDuracao || 0.35);
            fighter.teleportVisualTimer = 0.16;
            fighter.estado = ESTADOS.TELEPORTE;

            const defGain = cfg.defBonus !== undefined ? cfg.defBonus : 15;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defGain);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }

            spawnTeleportLines(oldX, oldY, fighter.x, fighter.y + fighter.floatOffsetY);
            if (typeof DA.spawnDivineHealParticles === "function") {
                DA.spawnDivineHealParticles(fighter.x, fighter.y + fighter.floatOffsetY, "#38bdf8", 18);
            }
            spawnShockwave(fighter.x, fighter.y, 12, 82, "#38bdf8", 0.26);
            addScreenShake(6.0, 0.16);
            if (typeof DA.playSfx === "function") {
                DA.playSfx("vanish");
                DA.playSfx("cura_kai", { light: true });
            }
            spawnFloatingText(fighter.x, fighter.y - 74, `KAI KAI! +${defGain} DEF`, "#7dd3fc", 15);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `Teleporte Divino (+0.35s Invuln, +${defGain} DEF)`,
                0,
                0,
                ["recursoO", "divino"]
            );
            return true;
        }

        if (cfg.subtipo === "corpo_imortal") {
            const dur = cfg.duracao || 6.5;
            fighter.corpoImortalTimer = dur;

            if (typeof DA.playSfx === "function") DA.playSfx("cura_kai");
            if (typeof DA.spawnDivineHealParticles === "function") {
                DA.spawnDivineHealParticles(fighter.x, fighter.y + fighter.floatOffsetY, "#4ade80", 30);
            }
            spawnShockwave(fighter.x, fighter.y, 14, 130, "#4ade80", 0.34);
            spawnImpactSparks(fighter.x, fighter.y, "#fde047", 24);
            addScreenShake(7.5, 0.20);
            spawnBanner(`${cfg.nome}!`, "#4ade80");
            spawnFloatingText(fighter.x, fighter.y - 74, `+2.5 HP/s • -20% DANO (${dur.toFixed(1)}s)`, "#86efac", 15);
            triggerMicroCinematic("TRANSFORM", fighter, 0.25, 0.36, 0.12);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `Imortalidade Ativa (+2.5 HP/s, -20% Dano por ${dur.toFixed(1)}s)`,
                0,
                0,
                ["recursoO", "divino", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "instinto_destruidor") {
            const dur = cfg.duracao || 6.0;
            fighter.instintoDestruidorTimer = dur;

            if (typeof DA.playSfx === "function") DA.playSfx("hakai");
            if (typeof DA.spawnHakaiParticles === "function") {
                DA.spawnHakaiParticles(fighter.x, fighter.y + fighter.floatOffsetY, 28);
            }
            spawnShockwave(fighter.x, fighter.y, 16, 138, "#9333ea", 0.34);
            spawnImpactSparks(fighter.x, fighter.y, "#f0abfc", 26);
            addScreenShake(9.0, 0.22);
            spawnBanner(`${cfg.nome}!`, "#a855f7");
            spawnFloatingText(fighter.x, fighter.y - 74, "+14% DANO • +12% VEL • IMUNE K", "#e879f9", 15);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.34, 0.13);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `+14% Dano, +12% Vel/Combo e Imune a Hitstun K (${dur.toFixed(1)}s)`,
                0,
                0,
                ["recursoO", "hakai", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "retrocesso_temporal") {
            const barSize = fighter.hpBarSize || fighter.hpMax || 90;
            const healAmount = Math.max(1, Math.round(barSize * (cfg.curaPctBarra || 0.16)));
            const actualHeal = Math.max(0, Math.min(fighter.hpMax, fighter.hp + healAmount) - fighter.hp);
            fighter.hp = Math.min(fighter.hpMax, fighter.hp + healAmount);

            const defGain = cfg.defBonus !== undefined ? cfg.defBonus : 30;
            const prevDef = fighter.defesa;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defGain);
            const actualDefGain = Math.max(0, Math.round(fighter.defesa - prevDef));
            fighter.guardHoldTime = 0;
            fighter.guardDecay = 0;
            fighter.guardDecayStacks = 0;
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }

            let slowedTarget = false;
            const slowRange = cfg.lentidaoAlcance || 320;
            const slowDur = cfg.lentidaoDuracao || 2.5;
            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const distTarget = Math.hypot(
                    resolvedTarget.x - fighter.x,
                    (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0))
                );
                if (distTarget <= slowRange + resolvedTarget.radius) {
                    slowedTarget = true;
                    resolvedTarget.lentidaoTemporalTimer = slowDur;
                    spawnShockwave(resolvedTarget.x, resolvedTarget.y + (resolvedTarget.floatOffsetY || 0), 16, 110, "#7dd3fc", 0.32);
                    spawnImpactSparks(resolvedTarget.x, resolvedTarget.y + (resolvedTarget.floatOffsetY || 0), "#fde047", 18);
                    spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 84, `LENTIDÃO TEMPORAL! -20% VEL (${slowDur.toFixed(1)}s)`, "#7dd3fc", 14);
                }
            }

            if (typeof DA.playSfx === "function") DA.playSfx("cura_kai", { light: true });
            if (typeof DA.spawnDivineHealParticles === "function") {
                DA.spawnDivineHealParticles(fighter.x, fighter.y + (fighter.floatOffsetY || 0), "#7dd3fc", 26);
            }
            spawnShockwave(fighter.x, fighter.y, 16, 145, "#7dd3fc", 0.34);
            spawnShockwave(fighter.x, fighter.y, 10, 96, "#fde047", 0.26);
            addScreenShake(7.0, 0.18);
            spawnBanner("RETROCESSO TEMPORAL!", "#7dd3fc");
            spawnFloatingText(fighter.x, fighter.y - 76, `+${Math.round(actualHeal)} HP • +${actualDefGain} DEF`, "#bae6fd", 16);
            applyTeamHealShare(fighter);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.36, 0.12);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                slowedTarget
                    ? `+${Math.round(actualHeal)} HP, +${actualDefGain} DEF (Decay zerado) e Lentidão Temporal (-20% Vel ${slowDur.toFixed(1)}s)`
                    : `+${Math.round(actualHeal)} HP e +${actualDefGain} DEF (Guard Decay zerado)`,
                0,
                0,
                ["recursoO", "anjo", "cura"]
            );
            return true;
        }

        if (cfg.subtipo === "barreira_celestial") {
            const barDur = cfg.duracao || 2.2;
            fighter.barreiraTimer = barDur;
            fighter.barreiraCelestial = true;

            spawnShockwave(fighter.x, fighter.y, 18, cfg.raioEmpurrao || 165, "#7dd3fc", 0.34);
            spawnShockwave(fighter.x, fighter.y, 12, 118, "#f8fafc", 0.24);
            spawnImpactSparks(fighter.x, fighter.y, "#38bdf8", 28);
            addScreenShake(7.5, 0.20);
            spawnBanner("BARREIRA CELESTIAL!", "#7dd3fc");
            spawnFloatingText(fighter.x, fighter.y - 76, `BARREIRA CELESTIAL (${barDur.toFixed(1)}s)`, "#bae6fd", 15);
            triggerMicroCinematic("TRANSFORM", fighter, 0.25, 0.36, 0.12);

            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0));
                const dist = Math.hypot(dx, dy) || 1;
                if (dist <= (cfg.raioEmpurrao || 165) + resolvedTarget.radius) {
                    const pushForce = cfg.forcaEmpurrao || 520;
                    resolvedTarget.vx = (dx / dist) * pushForce;
                    resolvedTarget.vy = (dy / dist) * pushForce * 0.7 - 50;
                    spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, "#7dd3fc", 16);
                }
            }
            if (typeof DA.applyShockwaveToDragonBalls === "function") {
                DA.applyShockwaveToDragonBalls(fighter.x, fighter.y + (fighter.floatOffsetY || 0), cfg.raioEmpurrao || 165, 600);
            }

            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `Campo Angelical (${barDur.toFixed(1)}s, rebate projéteis K)`,
                0,
                0,
                ["recursoO", "barreira", "anjo"]
            );
            return true;
        }

        if (cfg.subtipo === "sobrecarga_odio") {
            const dur = cfg.duracao || 6.0;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = cfg.danoMult || 1.16;
            fighter.recursoOFisicoMult = 1.0;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = cfg.knockbackRecebidoMult || 0.70;
            fighter.recursoODebuffVelMult = 1.0;
            fighter.recursoOPendingDebuff = null;

            const pushRad = cfg.raioEmpurrao || 175;
            spawnShockwave(fighter.x, fighter.y, 18, pushRad, "#dc2626", 0.34);
            spawnShockwave(fighter.x, fighter.y, 12, 118, "#4ade80", 0.26);
            spawnImpactSparks(fighter.x, fighter.y, "#dc2626", 30);
            addScreenShake(9.5, 0.24);
            spawnBanner("SOBRECARGA DE ÓDIO!", "#ef4444");
            spawnFloatingText(fighter.x, fighter.y - 76, `+16% DANO • -30% RECUO (${dur.toFixed(1)}s)`, "#fca5a5", 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.34, 0.13);

            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0));
                const dist = Math.hypot(dx, dy) || 1;
                if (dist <= pushRad + resolvedTarget.radius) {
                    const pushForce = cfg.forcaEmpurrao || 580;
                    const kbMult = getKnockbackRecebidoMult(resolvedTarget);
                    resolvedTarget.vx = (dx / dist) * pushForce * kbMult;
                    resolvedTarget.vy = ((dy / dist) * pushForce * 0.65 - 50) * kbMult;
                    spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, "#4ade80", 18);
                    spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 68, "ONDA DE ÓDIO!", "#f87171", 14);
                }
            }
            if (typeof DA.applyShockwaveToDragonBalls === "function") {
                DA.applyShockwaveToDragonBalls(fighter.x, fighter.y + (fighter.floatOffsetY || 0), pushRad, 600);
            }

            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                `+16% Dano e -30% Recuo sofrido (${dur.toFixed(1)}s)`,
                0,
                0,
                ["recursoO", "tsufurujin", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "espirito_lobo") {
            const dur = cfg.duracao || 8.0;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = cfg.danoMult || 1.12;
            fighter.recursoOEnergiaMult = 1.0;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = cfg.velMult || 1.10;
            fighter.recursoOKnockbackRecebidoMult = 1.0;
            fighter.recursoODanoRecebidoMult = 1.0;

            spawnShockwave(fighter.x, fighter.y, 14, 130, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#fbbf24", 24);
            addScreenShake(7.0, 0.18);
            spawnBanner("ESPÍRITO DO LOBO!", col);
            spawnFloatingText(fighter.x, fighter.y - 74, `+12% FÍSICO • +10% VEL (${dur.toFixed(0)}s)`, col, 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+12% Dano Físico e +10% Vel (${dur.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "semente_bolso") {
            const maxUses = cfg.maxUsos || 2;
            fighter.sementeBolsoUsos = (fighter.sementeBolsoUsos || 0) + 1;
            const remaining = Math.max(0, maxUses - fighter.sementeBolsoUsos);
            const healAmt = cfg.curaHp || 22;
            const actualHeal = Math.max(0, Math.min(fighter.hpMax, fighter.hp + healAmt) - fighter.hp);
            fighter.hp = Math.min(fighter.hpMax, fighter.hp + healAmt);
            const defAmt = cfg.recuperaDefesa || 30;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defAmt);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }
            if (typeof DA.playSfx === "function") DA.playSfx("cura_kai");
            spawnShockwave(fighter.x, fighter.y, 12, 115, "#22c55e", 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#86efac", 22);
            spawnBanner("SEMENTE DOS DEUSES!", "#22c55e");
            spawnFloatingText(fighter.x, fighter.y - 76, `+${Math.round(actualHeal)} HP • +${defAmt} DEF (${remaining}/${maxUses})`, "#4ade80", 15);
            applyTeamHealShare(fighter);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(fighter), cfg.nome, `+${Math.round(actualHeal)} HP e +${defAmt} DEF (restam ${remaining})`, 0, 0, ["recursoO", "cura"]);
            return true;
        }

        if (cfg.subtipo === "fruta_shinseiju") {
            const dur = cfg.duracao || 8.0;
            const healAmt = cfg.curaHp || 12;
            const actualHeal = Math.max(0, Math.min(fighter.hpMax, fighter.hp + healAmt) - fighter.hp);
            fighter.hp = Math.min(fighter.hpMax, fighter.hp + healAmt);
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODanoMult = cfg.danoMult || 1.15;
            fighter.recursoOVelMult = cfg.velMult || 1.12;
            applyTeamHealShare(fighter);
            spawnShockwave(fighter.x, fighter.y, 14, 130, cfg.cor || "#be123c", 0.32);
            spawnImpactSparks(fighter.x, fighter.y, "#fb7185", 26);
            spawnBanner("FRUTA DA ÁRVORE DO PODER!", "#fb7185");
            spawnFloatingText(fighter.x, fighter.y - 76, `+${Math.round(actualHeal)} HP • +15% DANO • +12% VEL (${dur.toFixed(0)}s)`, "#fda4af", 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.24, 0.38, 0.12);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+${Math.round(actualHeal)} HP, +15% Dano e +12% Vel (${dur.toFixed(1)}s)`, 0, 0, ["recursoO", "cura", "buff"]);
            return true;
        }

        if (cfg.subtipo === "autorreparo_gete") {
            const maxUses = cfg.maxUsos || 2;
            fighter.metalRepairUsos = (fighter.metalRepairUsos || 0) + 1;
            const remaining = Math.max(0, maxUses - fighter.metalRepairUsos);
            const healAmt = cfg.curaHp || 18;
            const actualHeal = Math.max(0, Math.min(fighter.hpMax, fighter.hp + healAmt) - fighter.hp);
            fighter.hp = Math.min(fighter.hpMax, fighter.hp + healAmt);
            const defAmt = cfg.recuperaDefesa || 30;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defAmt);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }
            applyTeamHealShare(fighter);
            if (typeof DA.playSfx === "function") DA.playSfx("metal_repair");
            spawnShockwave(fighter.x, fighter.y, 14, 135, "#cbd5e1", 0.34);
            spawnShockwave(fighter.x, fighter.y, 8, 95, "#38bdf8", 0.24);
            spawnImpactSparks(fighter.x, fighter.y, "#e2e8f0", 28);
            spawnBanner("AUTORREPARO ESTRELA GETE!", "#e2e8f0");
            spawnFloatingText(fighter.x, fighter.y - 76, `+${Math.round(actualHeal)} HP • +${defAmt} DEF (${remaining}/${maxUses})`, "#bae6fd", 15);
            triggerMicroCinematic("TRANSFORM", fighter, 0.24, 0.38, 0.12);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(fighter), cfg.nome, `+${Math.round(actualHeal)} HP e +${defAmt} DEF (restam ${remaining})`, 0, 0, ["recursoO", "cura"]);
            return true;
        }

        if (cfg.subtipo === "modo_exterminador_14") {
            const dur = cfg.duracao || 7.5;
            const defAmt = cfg.recuperaDefesa || 35;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoOFisicoMult = cfg.danoFisicoMult || 1.15;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defAmt);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }
            spawnShockwave(fighter.x, fighter.y, 14, 128, "#22c55e", 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#86efac", 24);
            spawnBanner("MODO EXTERMINADOR (14)!", "#4ade80");
            spawnFloatingText(fighter.x, fighter.y - 76, `+15% DANO FÍSICO • +${defAmt} DEF (${dur.toFixed(1)}s)`, "#86efac", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+15% Dano Físico e +${defAmt} DEF (${dur.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "sobrecarga_reator_15") {
            const dur = cfg.duracao || 8.0;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoOVelMult = cfg.velMult || 1.16;
            fighter.recursoOVelComboMult = cfg.velComboMult || 1.16;
            fighter.recursoOKiCostMult = cfg.custoKiMult || 0.85;
            spawnShockwave(fighter.x, fighter.y, 14, 126, "#a855f7", 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#d8b4fe", 24);
            spawnBanner("SOBRECARGA DE REATOR (15)!", "#c084fc");
            spawnFloatingText(fighter.x, fighter.y - 76, `+16% VEL/COMBO • -15% CUSTO KI (${dur.toFixed(0)}s)`, "#e9d5ff", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+16% Vel/Combo e -15% Custo Ki (${dur.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "ocarina_barreira") {
            const perfil = getPerfil(fighter);
            const barDur = (cfg.barreiraDuracao || 2.6) + (perfil.barreiraDuracaoBonus || 0);
            const buffDur = cfg.buffDuracao || 6.0;
            const defAmt = cfg.recuperaDefesa || 35;
            fighter.sonicBarrierTimer = barDur;
            fighter.recursoOBuffTimer = buffDur;
            fighter.recursoODanoMult = cfg.danoMult || 1.12;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defAmt);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }
            if (typeof DA.playSfx === "function") DA.playSfx("ocarina_barrier");
            spawnShockwave(fighter.x, fighter.y, 16, 155, "#facc15", 0.36);
            spawnShockwave(fighter.x, fighter.y, 10, 105, "#fef9c3", 0.25);
            spawnImpactSparks(fighter.x, fighter.y, "#fde047", 28);
            addScreenShake(6.5, 0.18);
            spawnBanner("OCARINA DO HERÓI!", "#fde047");
            spawnFloatingText(fighter.x, fighter.y - 76, `BARREIRA SONORA (${barDur.toFixed(1)}s) • +${defAmt} DEF • +12% DANO`, "#fef08a", 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.24, 0.40, 0.12);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `Barreira Sonora (${barDur.toFixed(1)}s), +${defAmt} DEF e +12% Dano (${buffDur.toFixed(1)}s)`, 0, 0, ["recursoO", "barreira", "buff"]);
            return true;
        }

        if (cfg.subtipo === "telecinese_paralisia" || cfg.subtipo === "olhar_telecinetico") {
            const maxRange = cfg.alcanceMax || 420;
            const stunDur = cfg.stunDuracao || 1.1;
            const immDur = cfg.imunidadeAlvoDuracao || 4.0;
            const isBlue = cfg.subtipo === "olhar_telecinetico";
            const enemies = (typeof getEnemiesOf === "function") ? getEnemiesOf(fighter) : (resolvedTarget ? [resolvedTarget] : []);
            let closest = null;
            let closestDist = Infinity;
            for (const cand of enemies) {
                if (!cand || cand.knockedOut || cand.estado === ESTADOS.AGARRADO) continue;
                const d = Math.hypot(cand.x - fighter.x, (cand.y + (cand.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0)));
                if (d <= maxRange + cand.radius && d < closestDist) {
                    closestDist = d;
                    closest = cand;
                }
            }
            if (typeof DA.playSfx === "function") DA.playSfx("telekinesis_freeze");
            spawnShockwave(fighter.x, fighter.y, 14, Math.min(220, maxRange * 0.55), col, 0.28);
            if (!closest) {
                spawnFloatingText(fighter.x, fighter.y - 70, `${cfg.nome}: FORA DE ALCANCE`, "#cbd5e1", 13);
                logBattleEvent(getFighterLogLabel(fighter), "Arena", cfg.nome, "Sem alvo no alcance", 0, 0, ["recursoO"]);
                return true;
            }
            if ((closest.telecineseImmuneTimer || 0) > 0) {
                spawnFloatingText(closest.x, closest.y - 74, "IMUNE A TELECINESE!", "#cbd5e1", 13);
                logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(closest), cfg.nome, "Alvo temporariamente imune a telecinese", 0, 0, ["recursoO"]);
                return true;
            }
            cancelGenkiChargeIfInterrupted(closest);
            clearElasticArm(closest, true);
            clearHeavyUIfInterrupted(closest, true, true);
            closest.parryTimer = 0;
            closest.guardHoldTime = 0;
            closest.estado = ESTADOS.ATORDOADO;
            closest.stunTimer = Math.max(closest.stunTimer || 0, stunDur);
            closest.hitstunTimer = 0;
            closest.knockbackTimer = 0;
            closest.attackTimer = 0;
            closest.vx *= 0.1;
            closest.vy *= 0.1;
            closest.telecineseImmuneTimer = immDur + stunDur;
            let kiMsg = "";
            if (isBlue && (cfg.rouboKi || 0) > 0 && !(closest.raca && closest.raca.imuneDrenoKi)) {
                const stolen = Math.min(closest.ki || 0, cfg.rouboKi || 10);
                if (stolen > 0) {
                    closest.ki = Math.max(0, closest.ki - stolen);
                    fighter.ki = Math.min(fighter.kiMax, fighter.ki + stolen);
                    kiMsg = ` • +${Math.round(stolen)} KI`;
                }
            }
            spawnShockwave(closest.x, closest.y, 12, 92, col, 0.28);
            spawnImpactSparks(closest.x, closest.y, "#ffffff", 20);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(closest.x, closest.y - 78, `PARALISADO (${stunDur.toFixed(1)}s)${kiMsg}`, col, 15);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(closest), cfg.nome, `Paralisou por ${stunDur.toFixed(1)}s${kiMsg}`, 0, 0, ["recursoO", "stun"]);
            return true;
        }

        if (cfg.subtipo === "sobrecarga_pilaf") {
            const dur = cfg.duracao || 8.0;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = 1.0;
            fighter.recursoOEnergiaMult = cfg.energiaDanoMult || 1.15;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = 1.0;
            fighter.recursoODanoRecebidoMult = 1.0;
            fighter.disparoDuploTimer = dur;

            spawnShockwave(fighter.x, fighter.y, 14, 140, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#fca5a5", 24);
            addScreenShake(7.5, 0.18);
            spawnBanner("SOBRECARGA PILAF!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+15% ENERGIA • DISPARO DUPLO (${dur.toFixed(0)}s)`, "#fca5a5", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+15% Energia e Disparo Duplo (${dur.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "blefe_satan") {
            const defAmt = cfg.recuperaDefesa || 35;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defAmt);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }
            const counterDur = cfg.contraAtaqueDuracao || 4.0;
            fighter.contraAtaqueBonusTimer = counterDur;
            fighter.contraAtaqueBonusMult = cfg.contraAtaqueMult || 1.25;
            const confDur = cfg.confusaoDuracao || 1.5;
            const enemies = (typeof getEnemiesOf === "function") ? getEnemiesOf(fighter) : (resolvedTarget ? [resolvedTarget] : []);
            for (const cand of enemies) {
                if (!cand || cand.knockedOut || cand.estado === ESTADOS.AGARRADO) continue;
                const d = Math.hypot(cand.x - fighter.x, (cand.y + (cand.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0)));
                if (d <= 520 + cand.radius) {
                    cand.confusaoMiraTimer = Math.max(cand.confusaoMiraTimer || 0, confDur);
                    spawnFloatingText(cand.x, cand.y - 74, "MIRA CONFUSA!", "#fbbf24", 13);
                }
            }
            spawnShockwave(fighter.x, fighter.y, 12, 125, "#facc15", 0.28);
            spawnImpactSparks(fighter.x, fighter.y, "#fde047", 24);
            spawnBanner("CAMPEÃO MUNDIAL!", "#facc15");
            spawnFloatingText(fighter.x, fighter.y - 76, `+${defAmt} DEF • +25% CONTRA-ATAQUE (${counterDur.toFixed(0)}s)`, "#fde047", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+${defAmt} DEF, Confusão (${confDur}s) e +25% Contra-ataque (${counterDur}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "furia_protetora") {
            const dur = cfg.duracao || 8.0;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = cfg.danoMult || 1.18;
            fighter.recursoOEnergiaMult = 1.0;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = 1.0;
            fighter.recursoODanoRecebidoMult = cfg.danoRecebidoMult || 0.85;

            spawnShockwave(fighter.x, fighter.y, 16, 138, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#7dd3fc", 24);
            addScreenShake(8.0, 0.20);
            spawnBanner("FÚRIA PROTETORA!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+18% FÍSICO • -15% DANO SOFRIDO (${dur.toFixed(0)}s)`, "#7dd3fc", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+18% Físico e -15% Dano sofrido (${dur.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "blindagem_metalica") {
            const dur = cfg.duracao || 8.0;
            const defAmt = cfg.recuperaDefesa || 40;
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + defAmt);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
            }
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = 1.0;
            fighter.recursoOEnergiaMult = 1.0;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = cfg.knockbackRecebidoMult || 0.40;
            fighter.recursoODanoRecebidoMult = 1.0;

            spawnShockwave(fighter.x, fighter.y, 16, 140, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#fed7aa", 24);
            addScreenShake(8.0, 0.20);
            spawnBanner("BLINDAGEM PESADA!", col);
            spawnFloatingText(fighter.x, fighter.y - 76, `+${defAmt} DEF • -60% RECUO (${dur.toFixed(0)}s)`, "#fb923c", 14);
            logBattleEvent(getFighterLogLabel(fighter), getFighterLogLabel(resolvedTarget), cfg.nome, `+${defAmt} DEF e -60% Recuo (${dur.toFixed(1)}s)`, 0, 0, ["recursoO", "buff"]);
            return true;
        }

        if (cfg.subtipo === "bastao_magico") {
            const dur = cfg.duracao || 6.0;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = 1.0;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = 1.0;
            fighter.recursoOAlcanceMult = cfg.alcanceMult || 1.18;
            fighter.recursoOVelComboMult = cfg.velComboMult || 1.12;
            fighter.recursoODebuffVelMult = 1.0;
            fighter.recursoOPendingDebuff = null;

            spawnShockwave(fighter.x, fighter.y, 14, 138, col, 0.30);
            spawnImpactSparks(fighter.x, fighter.y, "#fde047", 26);
            addScreenShake(7.0, 0.18);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(fighter.x, fighter.y - 74, "+18% ALCANCE • +12% COMBO J (6s)", "#fde047", 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.25, 0.35, 0.12);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                "+18% Alcance Corpo a Corpo e +12% Vel Combo J (6s)",
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "furia_incontrolavel") {
            const dur = cfg.duracao || 6.0;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = 1.0;
            fighter.recursoOFisicoMult = cfg.danoFisicoMult || 1.15;
            fighter.recursoOGuardaMult = cfg.danoGuardaMult || 1.15;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = cfg.knockbackRecebidoMult || 0.75;
            fighter.recursoOAlcanceMult = 1.0;
            fighter.recursoOVelComboMult = 1.0;
            fighter.recursoODebuffVelMult = 1.0;
            fighter.recursoOPendingDebuff = null;

            spawnShockwave(fighter.x, fighter.y, 16, 155, col, 0.32);
            spawnImpactSparks(fighter.x, fighter.y, "#fef08a", 28);
            addScreenShake(9.0, 0.22);
            spawnBanner(`${cfg.nome}!`, col);
            spawnFloatingText(fighter.x, fighter.y - 74, "+15% FÍSICO/GUARDA • -25% RECUO (6s)", "#fde047", 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.34, 0.13);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome,
                "+15% Dano Físico/Guarda e -25% Recuo Sofrido (6s)",
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        if (cfg.subtipo === "furia_beast") {
            const dur = cfg.duracao || 6.5;
            fighter.recursoOBuffTimer = dur;
            fighter.recursoODebuffTimer = 0;
            fighter.recursoODanoMult = cfg.danoMult || 1.16;
            fighter.recursoOFisicoMult = 1.0;
            fighter.recursoOGuardaMult = 1.0;
            fighter.recursoOVelMult = 1.0;
            fighter.recursoOKnockbackRecebidoMult = 1.0;
            fighter.recursoOAlcanceMult = 1.0;
            fighter.recursoOVelComboMult = 1.0;
            fighter.recursoODebuffVelMult = 1.0;
            fighter.recursoOPendingDebuff = null;

            if (cfg.limpaGuardDecay !== false) {
                fighter.guardHoldTime = 0;
                fighter.guardDecay = 0;
                fighter.guardDecayStacks = 0;
            }

            const pushRad = cfg.raioEmpurrao || 190;
            const pushForce = cfg.forcaEmpurrao || 620;
            spawnShockwave(fighter.x, fighter.y, 18, pushRad, "#a855f7", 0.34);
            spawnShockwave(fighter.x, fighter.y, 12, Math.round(pushRad * 0.7), "#ef4444", 0.26);
            spawnImpactSparks(fighter.x, fighter.y, "#e879f9", 30);
            addScreenShake(9.5, 0.24);
            spawnBanner(`${cfg.nome || "FÚRIA BEAST"}!`, "#a855f7");
            spawnFloatingText(fighter.x, fighter.y - 76, `+16% DANO • GUARDA LIMPA (${dur.toFixed(1)}s)`, "#e879f9", 14);
            triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.34, 0.13);

            if (resolvedTarget && !resolvedTarget.knockedOut && resolvedTarget.estado !== ESTADOS.AGARRADO) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0));
                const dist = Math.hypot(dx, dy) || 1;
                if (dist <= pushRad + resolvedTarget.radius) {
                    const kbMult = getKnockbackRecebidoMult(resolvedTarget);
                    resolvedTarget.vx = (dx / dist) * pushForce * kbMult;
                    resolvedTarget.vy = ((dy / dist) * pushForce * 0.65 - 50) * kbMult;
                    spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, "#ef4444", 18);
                    spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 68, "ONDA BEAST!", "#e879f9", 14);
                }
            }
            if (typeof DA.applyShockwaveToDragonBalls === "function") {
                DA.applyShockwaveToDragonBalls(fighter.x, fighter.y + (fighter.floatOffsetY || 0), pushRad, pushForce);
            }

            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                cfg.nome || "Fúria Beast",
                `+16% Dano, Onda de Repulsão e Guard Decay zerado (${dur.toFixed(1)}s)`,
                0,
                0,
                ["recursoO", "buff"]
            );
            return true;
        }

        // Explosão de Ki padrão (inclui Orgulho Saiyajin)
        fighter.recursoOBuffTimer = cfg.duracao || 6.0;
        fighter.recursoODebuffTimer = 0;
        fighter.recursoODanoMult = cfg.danoMult || 1.12;
        fighter.recursoOFisicoMult = 1.0;
        fighter.recursoOGuardaMult = 1.0;
        fighter.recursoOVelMult = cfg.velMult || 1.10;
        fighter.recursoOKnockbackRecebidoMult = 1.0;
        fighter.recursoOAlcanceMult = 1.0;
        fighter.recursoOVelComboMult = 1.0;
        fighter.recursoODebuffVelMult = 1.0;
        fighter.recursoOPendingDebuff = null;

        spawnShockwave(fighter.x, fighter.y, 14, 130, col, 0.30);
        if (typeof DA.applyShockwaveToDragonBalls === "function") {
            DA.applyShockwaveToDragonBalls(fighter.x, fighter.y + (fighter.floatOffsetY || 0), 130, 560);
        }
        spawnImpactSparks(fighter.x, fighter.y, col, 26);
        addScreenShake(7.5, 0.20);
        spawnBanner(`${cfg.nome}!`, col);
        spawnFloatingText(fighter.x, fighter.y - 74, "+12% DANO • +10% VEL", col, 15);
        triggerMicroCinematic("TRANSFORM", fighter, 0.26, 0.34, 0.13);
        logBattleEvent(
            getFighterLogLabel(fighter),
            getFighterLogLabel(resolvedTarget),
            cfg.nome,
            "+12% Dano e +10% Vel (6s)",
            0,
            0,
            ["recursoO", "buff"]
        );
        return true;
    }

    function applyTsufurujinParasiteIfEligible(attacker, defender, sourceKey, comboPasso = 0, opts = null) {
        if (!attacker || !defender || defender.knockedOut) return false;
        if (!attacker.raca || attacker.raca.id !== "tsufurujin") return false;
        const isEligible = (sourceKey === "j" && comboPasso === 4) || sourceKey === "u" || sourceKey === "i";
        if (!isEligible) return false;

        if (defender.raca && defender.raca.imuneDrenoKi) {
            spawnFloatingText(defender.x, defender.y - 96, "IMUNE A DRENO DE KI!", "#22d3ee", 13);
            return false;
        }

        const cfgT = attacker.raca.passivaConfig || {};
        const estiloT = getEstiloRacial(attacker);
        const hasCustomDrain = opts && opts.drainAmt !== undefined && opts.drainAmt !== null;
        const drainAmt = hasCustomDrain
            ? Number(opts.drainAmt)
            : (cfgT.drenoKiAlvo !== undefined ? cfgT.drenoKiAlvo : (estiloT.drenoKiAlvo || 8));
        const gainAmt = (opts && opts.gainAmt !== undefined && opts.gainAmt !== null)
            ? Number(opts.gainAmt)
            : (cfgT.ganhoKiParasita !== undefined ? cfgT.ganhoKiParasita : (estiloT.ganhoKiParasita || 6));

        const prevDefKi = defender.ki;
        defender.ki = Math.max(0, defender.ki - drainAmt);
        const drained = Math.max(0, Math.round(prevDefKi - defender.ki));
        const prevAtkKi = attacker.ki;
        attacker.ki = Math.min(attacker.kiMax, attacker.ki + gainAmt);
        const gained = Math.max(0, Math.round(attacker.ki - prevAtkKi));

        const fromY = defender.y + (defender.floatOffsetY || 0);
        const toY = attacker.y + (attacker.floatOffsetY || 0);
        if (typeof DA.spawnTsufurujinDrainParticles === "function") {
            DA.spawnTsufurujinDrainParticles(defender.x, fromY, attacker.x, toY, 16);
        } else {
            spawnImpactSparks(defender.x, fromY, "#dc2626", 14);
        }
        if (typeof DA.playSfx === "function") DA.playSfx("dreno_tsufurujin");
        spawnFloatingText(defender.x, defender.y - 96, `PARASITA -${drainAmt} KI`, "#ef4444", 13);
        if (gained > 0) {
            spawnFloatingText(attacker.x, attacker.y - 78, `+${gained} KI PARASITA`, "#f87171", 13);
        }
        logBattleEvent(
            getFighterLogLabel(attacker),
            getFighterLogLabel(defender),
            "Parasita Tsufurujin",
            `Drenou ${drained} Ki e absorveu +${gained} Ki`,
            0,
            0,
            ["passiva", "tsufurujin"]
        );
        return true;
    }

    function tryAngelAutoDodge(defender, attacker = null, opts = {}) {
        if (!defender || defender.knockedOut) return false;
        const isAngel = Boolean(defender.raca && defender.raca.id === "anjo");
        const isInstinctForm = Boolean(defender.esquivaInstintivaForma);
        if (!isAngel && !isInstinctForm) return false;
        if (defender.estado !== ESTADOS.LIVRE) return false;
        if (defender.invulnTimer > 0 || (defender.autoDodgeCooldown || 0) > 0) return false;
        if (opts.isGenkiDama || opts.isUltimateHit || opts.isBeamClash || gameState.beamClash) return false;

        const cfgA = (defender.raca && defender.raca.passivaConfig) || {};
        const estiloA = getEstiloRacial(defender);
        const kiCost = (isInstinctForm && defender.autoDodgeKiCost !== null && defender.autoDodgeKiCost !== undefined)
            ? defender.autoDodgeKiCost
            : (cfgA.autoDodgeKiCost !== undefined ? cfgA.autoDodgeKiCost : (estiloA.autoDodgeKiCost || 8));
        const cdDur = (isInstinctForm && defender.formaAutoDodgeCooldown !== null && defender.formaAutoDodgeCooldown !== undefined)
            ? defender.formaAutoDodgeCooldown
            : (cfgA.autoDodgeCooldown !== undefined ? cfgA.autoDodgeCooldown : (estiloA.autoDodgeCooldown || 1.8));
        const invulnDur = cfgA.autoDodgeInvuln !== undefined ? cfgA.autoDodgeInvuln : 0.22;

        if (defender.ki < kiCost) return false;

        const oldX = defender.x;
        const oldY = defender.y + (defender.floatOffsetY || 0);

        let dodgeDirX = 0;
        let dodgeDirY = defender.y > CONFIG.ARENA.GROUND_Y * 0.55 ? -0.9 : 0.9;
        if (typeof opts.incomingVx === "number" || typeof opts.incomingVy === "number") {
            const ivx = opts.incomingVx || 0;
            const ivy = opts.incomingVy || 0;
            const imag = Math.hypot(ivx, ivy) || 1;
            const perpSign = defender.y > CONFIG.ARENA.GROUND_Y * 0.55 ? -1 : 1;
            dodgeDirX = (-ivy / imag) * perpSign * 0.65;
            dodgeDirY = (ivx / imag) * perpSign * 0.85;
            if (Math.abs(dodgeDirX) + Math.abs(dodgeDirY) < 0.2) {
                dodgeDirX = -defender.facing * 0.6;
                dodgeDirY = perpSign * 0.8;
            }
        } else if (attacker) {
            const dx = defender.x - attacker.x;
            const dy = oldY - (attacker.y + (attacker.floatOffsetY || 0));
            const d = Math.hypot(dx, dy) || 1;
            const perpSign = defender.y > CONFIG.ARENA.GROUND_Y * 0.55 ? -1 : 1;
            dodgeDirX = (dx / d) * 0.65;
            dodgeDirY = perpSign * 0.78 + (dy / d) * 0.25;
        }
        const dmag = Math.hypot(dodgeDirX, dodgeDirY) || 1;
        const shiftDist = 94;

        const trailColor = isInstinctForm ? "#bae6fd" : "#e2e8f0";
        spawnAfterimage(defender, 0.34, trailColor);
        defender.ki = Math.max(0, defender.ki - kiCost);
        defender.autoDodgeCooldown = cdDur;
        defender.invulnTimer = Math.max(defender.invulnTimer || 0, invulnDur);
        defender.x = clamp(defender.x + (dodgeDirX / dmag) * shiftDist, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
        defender.y = clamp(defender.y + (dodgeDirY / dmag) * shiftDist, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - defender.radius);
        defender.vx *= 0.25;
        defender.vy *= 0.25;

        const newY = defender.y + (defender.floatOffsetY || 0);
        if (typeof DA.spawnAngelDodgeTrail === "function") {
            DA.spawnAngelDodgeTrail(oldX, oldY, defender.x, newY);
        } else {
            spawnTeleportLines(oldX, oldY, defender.x, newY);
            spawnShockwave(defender.x, newY, 10, 68, trailColor, 0.22);
        }
        if (typeof DA.playSfx === "function") {
            DA.playSfx(isInstinctForm ? "ultra_instinct" : "instinto_anjo");
        }
        spawnFloatingText(
            defender.x,
            defender.y - 76,
            isInstinctForm ? `INSTINTO SUPERIOR! (-${kiCost} KI)` : `INSTINTO ANGELICAL! (-${kiCost} KI)`,
            trailColor,
            14
        );
        logBattleEvent(
            getFighterLogLabel(defender),
            getFighterLogLabel(attacker),
            isInstinctForm ? "Instinto Superior" : "Instinto Angelical",
            isInstinctForm
                ? `Esquiva instintiva automática (-${kiCost} Ki, CD ${cdDur.toFixed(1)}s)`
                : `Esquivou automaticamente (-${kiCost} Ki, CD ${cdDur.toFixed(1)}s)`,
            0,
            0,
            isInstinctForm ? ["transformacao", "instinto_superior"] : ["passiva", "anjo"]
        );
        return true;
    }

    function getEspecialSkill(fighter) {
        if (fighter && fighter.especialIdOverride && HABILIDADES[fighter.especialIdOverride]) {
            return HABILIDADES[fighter.especialIdOverride];
        }
        if (fighter && fighter.especialId && HABILIDADES[fighter.especialId]) {
            return HABILIDADES[fighter.especialId];
        }
        return HABILIDADES.kamehameha;
    }

    function getUltimateSkill(fighter) {
        if (fighter && fighter.ultimateIdOverride && HABILIDADES[fighter.ultimateIdOverride]) {
            return HABILIDADES[fighter.ultimateIdOverride];
        }
        if (fighter && fighter.ultimateId && HABILIDADES[fighter.ultimateId]) {
            return HABILIDADES[fighter.ultimateId];
        }
        return HABILIDADES.genki_dama;
    }

    function normalizeTeam2v2SubMode(raw) {
        if (raw === "CPU_VS_CPU") return "CPU_VS_CPU";
        if (raw === "COOP_P1_P2_VS_CPU") return "COOP_P1_P2_VS_CPU";
        return "P1_AI_VS_CPU";
    }

    function syncLegacyAliases() {
        const all = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        if (all.length === 0) return;
        const teamA = all.filter((f) => f && f.team === "A");
        const teamB = all.filter((f) => f && f.team === "B");
        const livingA = typeof DA.getLivingFighters === "function" ? DA.getLivingFighters("A") : teamA;
        const livingB = typeof DA.getLivingFighters === "function" ? DA.getLivingFighters("B") : teamB;
        if (teamA[0]) {
            gameState.player = teamA[0];
        } else if (livingA[0]) {
            gameState.player = livingA[0];
        }
        if (livingB[0]) {
            gameState.enemy = livingB[0];
        } else if (teamB[0]) {
            gameState.enemy = teamB[0];
        }
    }

    function getOpponent(fighter) {
        if (typeof DA.getOpponent === "function") return DA.getOpponent(fighter);
        if (fighter === gameState.player) return gameState.enemy;
        if (fighter === gameState.enemy) return gameState.player;
        return null;
    }

    function getFighterSlot(fighter) {
        if (fighter && (fighter.humanSlot === 1 || fighter.humanSlot === 2)) return fighter.humanSlot;
        if (fighter && fighter.team === "B") return 2;
        if (fighter === gameState.enemy) return 2;
        return 1;
    }

    function getHumanFighterBySlot(slot) {
        const s = slot === 2 ? 2 : 1;
        const all = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const found = all.find((f) => f && f.isHuman && f.humanSlot === s && isFighterHumanControlled(f));
        if (found) return found;
        if (s === 1 && isFighterHumanControlled(gameState.player)) return gameState.player;
        if (s === 2 && isFighterHumanControlled(gameState.enemy)) return gameState.enemy;
        return null;
    }

    function isSecondHumanActive() {
        return Boolean(getHumanFighterBySlot(2));
    }

    function getCurrentTournamentMatch() {
        const t = gameState.tournament;
        if (!t || !t.active) return null;
        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            const list = Array.isArray(t.groupMatches) ? t.groupMatches : [];
            if (list.length === 0) return null;
            const idx = clamp(t.matchIndex || 0, 0, list.length - 1);
            return list[idx] || null;
        }
        if (!Array.isArray(t.rounds)) return null;
        const round = t.rounds[t.roundIndex];
        return round ? (round[t.matchIndex] || null) : null;
    }

    function isCurrentTournamentMatchCpuVsCpu() {
        const m = getCurrentTournamentMatch();
        if (!m) return false;
        return !(m.a && m.a.isHuman) && !(m.b && m.b.isHuman);
    }

    function isOnlineConnected() {
        return Boolean(DA.net && DA.net.status === "connected" && (DA.net.role === "host" || DA.net.role === "guest"));
    }

    function isOnlineHost() {
        return Boolean(DA.net && DA.net.status === "connected" && DA.net.role === "host");
    }

    function isOnlineGuest() {
        return Boolean(DA.net && DA.net.status === "connected" && DA.net.role === "guest");
    }

    function isOnlineCombatActive() {
        return Boolean(isOnlineConnected() && gameState.onlineMode);
    }

    function isOnlineHostCombat() {
        return Boolean(isOnlineHost() && gameState.onlineMode);
    }

    function isOnlineGuestCombat() {
        return Boolean(isOnlineGuest() && gameState.onlineMode);
    }

    function isFighterHumanControlled(fighter) {
        if (!fighter) return false;
        if (gameState.onlineMode === "1v1_online") {
            return fighter === gameState.player || fighter === gameState.enemy;
        }
        if (gameState.onlineMode === "2v2_coop_online") {
            if (Array.isArray(gameState.fighters) && gameState.fighters.includes(fighter)) {
                return Boolean(fighter.isHuman);
            }
            return fighter === gameState.player;
        }
        if (gameState.selectedMode === "CPU_VS_CPU") return false;
        if (gameState.selectedMode === "MODO_2V2") {
            const t2 = gameState.team2v2;
            const sub = normalizeTeam2v2SubMode(t2 ? t2.subMode : "P1_AI_VS_CPU");
            if (sub === "CPU_VS_CPU") return false;
            if (Array.isArray(gameState.fighters) && gameState.fighters.includes(fighter)) {
                return Boolean(fighter.isHuman);
            }
            return fighter === gameState.player;
        }
        if (gameState.selectedMode === "P1_VS_P2") {
            return fighter === gameState.player || fighter === gameState.enemy;
        }
        if (gameState.selectedMode === "TORNEIO") {
            const m = getCurrentTournamentMatch();
            if (!m) return false;
            if (gameState.tournament && gameState.tournament.format === "TORNEIO_PODER_2V2") {
                return fighter === gameState.player && Boolean(m.a && m.a.isHuman);
            }
            if (fighter === gameState.player) return Boolean(m.a && m.a.isHuman);
            if (fighter === gameState.enemy) return Boolean(m.b && m.b.isHuman);
            return false;
        }
        if (Array.isArray(gameState.fighters) && gameState.fighters.includes(fighter)) {
            return Boolean(fighter.isHuman);
        }
        return fighter === gameState.player;
    }

    function isPlayerHumanControlled() {
        return isFighterHumanControlled(gameState.player);
    }

    function isEnemyHumanControlled() {
        return isSecondHumanActive();
    }

    function isAnyCpuVsCpuActive() {
        return gameState.selectedMode === "CPU_VS_CPU" ||
            (gameState.selectedMode === "MODO_2V2" && gameState.team2v2 && normalizeTeam2v2SubMode(gameState.team2v2.subMode) === "CPU_VS_CPU") ||
            (gameState.selectedMode === "TORNEIO" && isCurrentTournamentMatchCpuVsCpu());
    }

    function getKiCost(fighter, baseCost) {
        if (fighter && (fighter.dbPowerWishTimer || 0) > 0) return 0;
        const genkiMult = (fighter && fighter.dropGenkiTimer > 0) ? 0.75 : 1.0;
        const oCostMult = (fighter && fighter.recursoOBuffTimer > 0 && fighter.recursoOKiCostMult) ? fighter.recursoOKiCostMult : 1.0;
        return Math.max(1, Math.round(baseCost * getClasse(fighter).custoKi * genkiMult * oCostMult));
    }

    function getParryWindow(fighter) {
        if (fighter && fighter.raca && fighter.raca.passivaConfig && fighter.raca.passivaConfig.parryJanela) {
            return fighter.raca.passivaConfig.parryJanela;
        }
        return CONFIG.parryJanela;
    }

    function getTeleportCost(fighter) {
        if (fighter && (fighter.dbPowerWishTimer || 0) > 0) return 0;
        const perfil = getPerfil(fighter);
        const colossoMult = (fighter && fighter.colosso) ? 1.40 : 1.0;
        const raceTpMult = (fighter && fighter.raca && fighter.raca.passivaConfig && fighter.raca.passivaConfig.teleporteCustoMult)
            ? fighter.raca.passivaConfig.teleporteCustoMult
            : 1.0;
        const genkiMult = (fighter && fighter.dropGenkiTimer > 0) ? 0.75 : 1.0;
        const oCostMult = (fighter && fighter.recursoOBuffTimer > 0 && fighter.recursoOKiCostMult) ? fighter.recursoOKiCostMult : 1.0;
        const formaTpMult = (fighter && fighter.formaTeleporteCustoMult) ? fighter.formaTeleporteCustoMult : 1.0;
        const kaiTpMult = getEstiloRacial(fighter).kaiTeleporteCustoMult || 1.0;
        const estiloTpMult = getEstiloRacial(fighter).teleporteCustoMult || 1.0;
        return Math.max(1, Math.round(CONFIG.combate.custoTeleporte * getClasse(fighter).custoTeleporte * raceTpMult * (perfil.teleporteCustoMult || 1.0) * formaTpMult * kaiTpMult * estiloTpMult * colossoMult * genkiMult * oCostMult));
    }

    function getCooldownU(fighter) {
        const aguaMult = (fighter && fighter.dropAguaTimer > 0) ? 0.80 : 1.0;
        return CONFIG.HEAVY_U.COOLDOWN * getClasse(fighter).cdU * aguaMult;
    }

    function getTeleportCooldown(fighter) {
        const aguaMult = (fighter && fighter.dropAguaTimer > 0) ? 0.80 : 1.0;
        return CONFIG.KI.TELEPORT_COOLDOWN * aguaMult;
    }

    function getParryCooldown(fighter) {
        const aguaMult = (fighter && fighter.dropAguaTimer > 0) ? 0.80 : 1.0;
        return CONFIG.parryCooldown * getClasse(fighter).cdParry * aguaMult;
    }

    function getDefesaDelay(fighter) {
        return fighter.raca.defesaDelay * getClasse(fighter).defDelay;
    }

    function getTacticalGuardMultiplier(defender) {
        if (!defender || (defender.postTeleportTimer || 0) <= 0) return 1.0;
        const cfg = CONFIG.BONUS_TATICOS;
        const clsInfo = cfg && cfg.porClasse ? cfg.porClasse[getClasse(defender).id] : null;
        if (clsInfo && clsInfo.reducaoDanoGuarda > 0) {
            return Math.max(0.1, 1 - clsInfo.reducaoDanoGuarda);
        }
        return 1.0;
    }

    function computeTacticalDamageBonus(defender, attacker, damageType, opts = {}) {
        const cfg = CONFIG.BONUS_TATICOS;
        if (!cfg || !defender || !attacker) {
            return { totalBonus: 0, backBonus: 0, tpBonus: 0, classBonus: 0, classLabel: "", consumeDuelistTp: false, consumeTaticoParry: false };
        }

        let backBonus = 0;
        if ((attacker.x - defender.x) * defender.facing < -10) {
            backBonus = cfg.costasBonus || 0.05;
        }

        let classBonus = 0;
        let racialBonus = 0;
        let classLabel = "";
        let consumeDuelistTp = false;
        let consumeTaticoParry = false;
        let consumeJanembaBlocos = false;
        let consumeHumanoTp = false;
        let consumeHumanoParry = false;
        let consumeMutanteTp = false;

        const clsId = getClasse(attacker).id;
        const porClasse = cfg.porClasse || {};
        const srcKey = opts.sourceKey || "";

        if (clsId === "duelista") {
            const cCfg = porClasse.duelista || {};
            if (srcKey === "j" && opts.comboPasso === 4) {
                classBonus += (cCfg.combo4Bonus !== undefined ? cCfg.combo4Bonus : 0.12);
                classLabel = "4º HIT";
            }
            if ((attacker.duelistaTpStrikeTimer || 0) > 0) {
                classBonus += (cCfg.posTeleporteBonus !== undefined ? cCfg.posTeleporteBonus : 0.15);
                classLabel = classLabel ? `${classLabel} + PÓS-TP` : "PÓS-TP";
                consumeDuelistTp = true;
            }
        } else if (clsId === "guerreiro") {
            const cCfg = porClasse.guerreiro || {};
            if (opts.isComboCancel && (srcKey === "i" || srcKey === "u")) {
                classBonus += (cCfg.comboCancelBonus !== undefined ? cCfg.comboCancelBonus : 0.12);
                classLabel = "COMBO CANCEL";
            }
        } else if (clsId === "mago") {
            const cCfg = porClasse.mago || {};
            if (opts.isLongRangeMago && (srcKey === "k" || srcKey === "i")) {
                classBonus += (cCfg.longaDistBonus !== undefined ? cCfg.longaDistBonus : 0.12);
                classLabel = "MAGO >380px";
            }
        } else if (clsId === "juggernaut") {
            const cCfg = porClasse.juggernaut || {};
            if (srcKey === "u") {
                classBonus += (cCfg.pesadoUBonus !== undefined ? cCfg.pesadoUBonus : 0.15);
                classLabel = "JUGGERNAUT";
            }
        } else if (clsId === "tatico") {
            const cCfg = porClasse.tatico || {};
            if ((attacker.taticoParryBuffTimer || 0) > 0) {
                classBonus += (cCfg.posParryBonus !== undefined ? cCfg.posParryBonus : 0.25);
                classLabel = "CONTRA-ATAQUE";
                consumeTaticoParry = true;
            }
        }

        if (attacker.raca && attacker.raca.id === "mutante_galactico") {
            const hasTpChain = (attacker.mutanteTpStrikeTimer || 0) > 0;
            const hasCancelChain = Boolean(opts.isComboCancel && (srcKey === "i" || srcKey === "u"));
            if (hasTpChain || hasCancelChain) {
                const eliteBonus = (attacker.raca.passivaConfig && attacker.raca.passivaConfig.encadeadoDanoBonus !== undefined)
                    ? attacker.raca.passivaConfig.encadeadoDanoBonus
                    : 0.08;
                racialBonus += eliteBonus;
                classBonus += eliteBonus;
                classLabel = classLabel ? `${classLabel} + ELITE` : "ELITE";
                if (hasTpChain) consumeMutanteTp = true;
            }
        }

        if ((attacker.janembaBlocosBuffTimer || 0) > 0) {
            const jBonus = Math.max(0, (attacker.janembaBlocosDanoMult || 1.15) - 1);
            if (jBonus > 0) {
                classBonus += jBonus;
                classLabel = classLabel ? `${classLabel} + BLOCOS` : "BLOCOS";
                consumeJanembaBlocos = true;
            }
        }

        if (isHumanSurvivalActive(attacker, defender)) {
            const hasParryCounter = (attacker.humanoParryStrikeTimer || 0) > 0;
            const hasTpCounter = (attacker.humanoTpStrikeTimer || 0) > 0;
            if (hasParryCounter || hasTpCounter) {
                const instBonus = getEstiloRacial(attacker).instintoContraBonus || 0.08;
                racialBonus += instBonus;
                classBonus += instBonus;
                classLabel = classLabel ? `${classLabel} + INSTINTO` : "INSTINTO";
                consumeHumanoParry = hasParryCounter;
                consumeHumanoTp = hasTpCounter;
            }
        }

        const totalBonus = backBonus + classBonus;
        return {
            totalBonus,
            backBonus,
            tpBonus: consumeDuelistTp ? 1 : 0,
            classBonus,
            racialBonus,
            classLabel,
            consumeDuelistTp,
            consumeTaticoParry,
            consumeJanembaBlocos,
            consumeHumanoTp,
            consumeHumanoParry,
            consumeMutanteTp
        };
    }

    function consumeSituationalBuffs(attacker, bonusInfo) {
        if (!attacker || !bonusInfo) return;
        if (bonusInfo.consumeDuelistTp) attacker.duelistaTpStrikeTimer = 0;
        if (bonusInfo.consumeTaticoParry) attacker.taticoParryBuffTimer = 0;
        if (bonusInfo.consumeHumanoTp) attacker.humanoTpStrikeTimer = 0;
        if (bonusInfo.consumeHumanoParry) attacker.humanoParryStrikeTimer = 0;
        if (bonusInfo.consumeMutanteTp) attacker.mutanteTpStrikeTimer = 0;
        if (bonusInfo.consumeJanembaBlocos) {
            attacker.janembaBlocosBuffTimer = 0;
            if (attacker.recursoOBuffTimer > 0 && attacker.personagem && attacker.personagem.id === "super_janemba") {
                attacker.recursoOBuffTimer = 0;
            }
        }
    }

    function spawnTacticalBonusText(defender, bonusInfo) {
        if (!defender || !bonusInfo || bonusInfo.totalBonus <= 0) return;
        const pct = Math.round(bonusInfo.totalBonus * 100);
        let label = "";
        if (bonusInfo.classBonus > 0 && bonusInfo.backBonus > 0) {
            label = `COSTAS + ${bonusInfo.classLabel} +${pct}%`;
        } else if (bonusInfo.classBonus > 0) {
            label = `${bonusInfo.classLabel} +${pct}%`;
        } else {
            label = `COSTAS +${pct}%`;
        }
        spawnFloatingText(defender.x, defender.y - 76, label, "#a5f3fc", 11);
    }

    function resolveDirInput(fighter, dirInput) {
        if (dirInput) return dirInput;
        if (isFighterHumanControlled(fighter)) return getDirectionalInput(getFighterSlot(fighter));
        return { x: 0, y: 0, active: false };
    }

    function getFighterLogLabel(fighter) {
        if (!fighter) return "SISTEMA";
        const activeCount = typeof DA.getActiveFighters === "function" ? DA.getActiveFighters().length : 2;
        if (activeCount >= 3) {
            if (fighter.humanSlot === 1) return `P1 (${fighter.nome})`;
            if (fighter.humanSlot === 2) return `P2 (${fighter.nome})`;
            return `${fighter.slotId || fighter.team || "CPU"} (${fighter.nome})`;
        }
        if (fighter === gameState.player) return `P1 (${fighter.nome})`;
        if (fighter === gameState.enemy) return `P2 (${fighter.nome})`;
        return fighter.nome || "LUTADOR";
    }

    function buildTacticalTags(tacticalBonus, baseTags = []) {
        const tags = Array.isArray(baseTags) ? baseTags.slice() : [];
        if (tacticalBonus) {
            if (tacticalBonus.backBonus > 0 && !tags.includes("costas")) tags.push("costas");
            if (tacticalBonus.tpBonus > 0 && !tags.includes("posTeleporte")) tags.push("posTeleporte");
            if (tacticalBonus.classBonus > 0 && !tags.includes("bonusClasse")) tags.push("bonusClasse");
            if (tacticalBonus.racialBonus > 0 && !tags.includes("estiloRacial")) tags.push("estiloRacial");
        }
        return tags;
    }

    function splitDamageWithTacticalBonus(actualDamage, tacticalBonus) {
        const total = Math.max(0, Math.round(actualDamage || 0));
        const bonusFrac = tacticalBonus && tacticalBonus.totalBonus > 0 ? tacticalBonus.totalBonus : 0;
        if (bonusFrac <= 0 || total <= 0) {
            return { baseDamage: total, bonusDamage: 0 };
        }
        const baseDamage = Math.round(total / (1 + bonusFrac));
        const bonusDamage = Math.max(0, total - baseDamage);
        return { baseDamage, bonusDamage };
    }

    function clearElasticArm(fighter, countMiss = false) {
        if (!fighter || !fighter.elasticArm) return;
        if (countMiss && !fighter.elasticArm.resolved && fighter.stats) {
            fighter.stats.golpesErrados += 1;
        }
        fighter.elasticArm = null;
    }

    function clearHeavyUIfInterrupted(fighter, applyCooldown = false, countMiss = false) {
        if (!fighter) return;
        const wasChargingU = fighter.estado === ESTADOS.ATACANDO_U_CARGA;
        const wasSpinningU = fighter.estado === ESTADOS.ATACANDO_U_GIRO;
        const hadGrabStartup = (fighter.grabStartupTimer || 0) > 0;
        fighter.grabStartupTimer = 0;
        fighter.grabStartupTarget = null;
        if (!wasChargingU && !wasSpinningU && !fighter.heavySpinPending && !fighter.activeHeavyUVisual && !(fighter.heavyChargeTime > 0)) {
            if (applyCooldown && hadGrabStartup) {
                fighter.cooldownU = Math.max(fighter.cooldownU || 0, getCooldownU(fighter) * 0.5);
            }
            return;
        }
        if (countMiss && fighter.heavySpinPending && fighter.stats) {
            fighter.stats.golpesErrados += 1;
        }
        fighter.heavyChargeTime = 0;
        fighter.heavyChargeRatio = 0;
        fighter.heavyMaxAnnounced = false;
        fighter.heavyAttackTimer = 0;
        fighter.heavySpinPending = false;
        fighter.heavyComboCancel = false;
        fighter.activeHeavyUVisual = null;
        if (applyCooldown && (wasSpinningU || wasChargingU)) {
            fighter.cooldownU = Math.max(fighter.cooldownU || 0, getCooldownU(fighter));
        }
        const slot = getFighterSlot(fighter);
        const ctrl = inputControllers[slot];
        if (ctrl && isFighterHumanControlled(fighter)) {
            ctrl.uChargeActivated = false;
            ctrl.uHoldTime = 0;
        }
    }

    function flushPendingAttemptIfInterrupted(fighter) {
        if (!fighter) return;
        if (fighter.pendingMeleeAttempt && fighter.estado !== ESTADOS.ATACANDO_J) {
            if (fighter.stats) fighter.stats.golpesErrados += 1;
            fighter.pendingMeleeAttempt = false;
        }
        if (fighter.heavySpinPending && fighter.estado !== ESTADOS.ATACANDO_U_GIRO) {
            if (fighter.stats) fighter.stats.golpesErrados += 1;
            fighter.heavySpinPending = false;
            fighter.heavyComboCancel = false;
        }
        if (fighter.beamPrepPending && fighter.estado !== ESTADOS.PREPARANDO_I) {
            if (fighter.stats) fighter.stats.golpesErrados += 1;
            fighter.beamPrepPending = false;
            fighter.beamComboCancel = false;
        }
    }

    function notifyUIChange() {
        if (typeof DA.onScreenChange === "function") {
            DA.onScreenChange();
        }
    }

    // ==========================================
    // 2. CONTROLES, FLUXO DE TELAS E PAUSA
    // ==========================================
    // ==========================================
    // 2. CONTROLES P1/P2, GAMEPAD API, TORNEIO E TELAS
    // ==========================================
    function createInputController() {
        return {
            kb: {
                up: false, down: false, left: false, right: false,
                j: false, k: false, u: false, i: false, o: false, l: false, q: false,
                chargeKi: false, defend: false
            },
            gp: {
                dirX: 0, dirY: 0, dirActive: false,
                j: false, k: false, u: false, i: false, o: false, l: false, q: false,
                chargeKi: false, defend: false, start: false
            },
            touch: {
                dirX: 0, dirY: 0, dirActive: false,
                j: false, k: false, u: false, i: false, o: false, l: false, q: false,
                chargeKi: false, defend: false
            },
            combined: {
                j: false, k: false, u: false, i: false, o: false, l: false, q: false,
                chargeKi: false, defend: false
            },
            prevGpStart: false,
            // Compatibilidade com flags diretas de hold
            get up() { return this.kb.up; },
            set up(v) { this.kb.up = Boolean(v); },
            get down() { return this.kb.down; },
            set down(v) { this.kb.down = Boolean(v); },
            get left() { return this.kb.left; },
            set left(v) { this.kb.left = Boolean(v); },
            get right() { return this.kb.right; },
            set right(v) { this.kb.right = Boolean(v); },
            get chargeKi() { return this.combined.chargeKi; },
            set chargeKi(v) { this.kb.chargeKi = Boolean(v); this.combined.chargeKi = Boolean(v) || this.gp.chargeKi || this.touch.chargeKi; },
            get defend() { return this.combined.defend; },
            set defend(v) { this.kb.defend = Boolean(v); this.combined.defend = Boolean(v) || this.gp.defend || this.touch.defend; },
            lPressed: false,
            lHoldTime: 0,
            lDashActivated: false,
            uPressed: false,
            uHoldTime: 0,
            uChargeActivated: false,
            iPressed: false,
            iHoldTime: 0,
            iChargeActivated: false,
            oPressed: false,
            oHoldTime: 0,
            oBranchUsed: false,
            oSkipTriggered: false,
            oFusionUsed: false,
            qPressed: false,
            qHoldTime: 0,
            qAssistTriggered: false
        };
    }

    const inputControllers = {
        1: createInputController(),
        2: createInputController()
    };
    const input = inputControllers[1];

    const PREVENT_DEFAULT_CODES = new Set([
        "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"
    ]);
    const PREVENT_DEFAULT_IN_FIGHT_CODES = new Set([
        "Slash", "Comma", "Period", "Backspace", "Enter",
        "Numpad0", "Numpad1", "Numpad2", "Numpad3", "Numpad4", "Numpad5", "Numpad6", "NumpadEnter"
    ]);

    const ACTION_TO_CTRL = {
        up: { dir: "up" },
        down: { dir: "down" },
        left: { dir: "left" },
        right: { dir: "right" },
        melee: { act: "j" },
        kiBlast: { act: "k" },
        heavy: { act: "u" },
        special: { act: "i" },
        transform: { act: "o" },
        dash: { act: "l" },
        charge: { act: "chargeKi" },
        guard: { act: "defend" },
        targetLock: { act: "q" }
    };

    const FALLBACK_CONTROL_BINDINGS = {
        p1: {
            up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD",
            melee: "KeyJ", kiBlast: "KeyK", heavy: "KeyU", special: "KeyI",
            transform: "KeyO", dash: "KeyL", charge: "Space", guard: "ShiftLeft", targetLock: "KeyQ"
        },
        p2: {
            up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight",
            melee: "Comma", kiBlast: "Period", heavy: "Slash", special: "Enter",
            transform: "KeyP", dash: "Backspace", charge: "ControlRight", guard: "ShiftRight", targetLock: "BracketRight"
        }
    };

    function getActiveControlBindingsSafe() {
        if (typeof DA.getControlBindings === "function") {
            const b = DA.getControlBindings();
            if (b && b.p1 && b.p2) return b;
        }
        return FALLBACK_CONTROL_BINDINGS;
    }

    function findBoundAction(playerMap, code) {
        if (!playerMap || !code) return null;
        for (const actionKey of Object.keys(ACTION_TO_CTRL)) {
            if (playerMap[actionKey] === code) return actionKey;
        }
        return null;
    }

    function isCodeBoundToActivePlayer(code, bindings, isP2Active) {
        if (!code || !bindings) return false;
        if (getHumanFighterBySlot(1) && findBoundAction(bindings.p1, code)) return true;
        if (isP2Active && findBoundAction(bindings.p2, code)) return true;
        return false;
    }

    function getFighterKeyLabel(fighter, actionKey, fallback) {
        const bindings = getActiveControlBindingsSafe();
        const isP2 = Boolean(fighter && (fighter.humanSlot === 2 || (fighter === gameState.enemy && gameState.selectedMode === "P1_VS_P2")));
        const map = isP2 ? bindings.p2 : bindings.p1;
        const code = map ? map[actionKey] : null;
        if (code && typeof DA.formatKeyLabel === "function") {
            return DA.formatKeyLabel(code);
        }
        return fallback;
    }

    function getKeyLabelByPlayerSlot(slot, actionKey, fallback) {
        const bindings = getActiveControlBindingsSafe();
        const map = slot === 2 ? bindings.p2 : bindings.p1;
        const code = map ? map[actionKey] : null;
        if (code && typeof DA.formatKeyLabel === "function") {
            return DA.formatKeyLabel(code);
        }
        return fallback;
    }

    function getDirectionalInput(slot = 1) {
        const ctrl = inputControllers[slot === 2 ? 2 : 1];
        let ix = (ctrl.kb.right ? 1 : 0) - (ctrl.kb.left ? 1 : 0);
        let iy = (ctrl.kb.down ? 1 : 0) - (ctrl.kb.up ? 1 : 0);
        const mag = Math.hypot(ix, iy);
        if (mag > 0) {
            return { x: ix / mag, y: iy / mag, active: true };
        }
        if (ctrl.touch && ctrl.touch.dirActive) {
            return { x: ctrl.touch.dirX, y: ctrl.touch.dirY, active: true };
        }
        if (ctrl.gp.dirActive) {
            return { x: ctrl.gp.dirX, y: ctrl.gp.dirY, active: true };
        }
        return { x: 0, y: 0, active: false };
    }

    function buildInputFrame(fighterId = 1) {
        const slot = (fighterId === 2 || fighterId === "P2" || fighterId === "2") ? 2 : 1;
        const ctrl = inputControllers[slot];
        const dir = getDirectionalInput(slot);
        const kbActive = ctrl.kb.up || ctrl.kb.down || ctrl.kb.left || ctrl.kb.right ||
            ctrl.kb.j || ctrl.kb.k || ctrl.kb.u || ctrl.kb.i || ctrl.kb.o || ctrl.kb.l ||
            ctrl.kb.chargeKi || ctrl.kb.defend;
        const gpActive = ctrl.gp.dirActive ||
            ctrl.gp.j || ctrl.gp.k || ctrl.gp.u || ctrl.gp.i || ctrl.gp.o || ctrl.gp.l ||
            ctrl.gp.chargeKi || ctrl.gp.defend;
        const touchActive = Boolean(ctrl.touch && (
            ctrl.touch.dirActive ||
            ctrl.touch.j || ctrl.touch.k || ctrl.touch.u || ctrl.touch.i || ctrl.touch.o || ctrl.touch.l ||
            ctrl.touch.q || ctrl.touch.chargeKi || ctrl.touch.defend
        ));
        let source = "keyboard";
        if (touchActive && !kbActive && !gpActive) source = "touch";
        else if (gpActive && !kbActive && !touchActive) source = "gamepad";
        else if ((touchActive ? 1 : 0) + (gpActive ? 1 : 0) + (kbActive ? 1 : 0) > 1) source = "hybrid";

        return {
            frame: gameState.simFrame || 0,
            t: Number((gameState.matchTimeElapsed || 0).toFixed(4)),
            fighterId: slot,
            dirX: Number(dir.x.toFixed(4)),
            dirY: Number(dir.y.toFixed(4)),
            dirActive: Boolean(dir.active),
            j: Boolean(ctrl.combined.j),
            k: Boolean(ctrl.combined.k),
            u: Boolean(ctrl.combined.u),
            i: Boolean(ctrl.combined.i),
            o: Boolean(ctrl.combined.o),
            l: Boolean(ctrl.combined.l),
            chargeKi: Boolean(ctrl.combined.chargeKi),
            defend: Boolean(ctrl.combined.defend),
            source
        };
    }

    function initFighterMatchDefaults(f) {
        if (!f) return f;
        f.stats = createEmptyStats();
        f.oMenuOpen = false;
        f.oHoldTime = 0;
        f.artificialMoonTimer = 0;
        f.especialIdOverride = null;
        f.ultimateIdOverride = null;
        f.hpDrainPerSec = 0;
        f.pontoFracoCortanteCostas = false;
        f.erosaoHakaiTimer = 0;
        f.corpoImortalTimer = 0;
        f.instintoDestruidorTimer = 0;
        f.auraAnulaProjK = false;
        f.serenidadeCuraUsada = false;
        f.autoDodgeCooldown = 0;
        f.esquivaInstintivaForma = false;
        f.autoDodgeKiCost = null;
        f.formaAutoDodgeCooldown = null;
        f.formaKnockbackRecebidoMult = 1.0;
        f.formaDanoRecebidoMult = 1.0;
        f.formaVelComboMult = 1.0;
        f.guardDecay = 0;
        f.guardDecayStacks = 0;
        f.lentidaoTemporalTimer = 0;
        f.barreiraCelestial = false;
        f.sonicBarrierTimer = 0;
        f.metalRepairUsos = 0;
        f.formaDanoFisicoMult = 1.0;
        f.recursoOAlcanceMult = 1.0;
        f.recursoOVelComboMult = 1.0;
        f.activeBeamCooldown = 0;
        f.cooldownOMax = getSkillOConfig(f).cooldown || 3.0;
        f.aiChargingKi = false;
        f.comboHitCounter = 0;
        f.comboResetTimer = 0;
        f.fusionMenuOpen = false;
        f.fusionMenuOptions = [];
        f.fusionMenuTimer = 0;
        f.fusionSequenceLock = false;
        f.isFusedInMatch = false;
        f.fusionMethod = null;
        f.dbStealLockTimer = 0;
        f.dbPowerWishTimer = 0;
        f.dbGtCorruptBuffTimer = 0;
        f.sementeBolsoUsos = 0;
        f.telecineseImmuneTimer = 0;
        f.disparoDuploTimer = 0;
        f.confusaoMiraTimer = 0;
        f.contraAtaqueBonusTimer = 0;
        f.contraAtaqueBonusMult = 1.0;
        f.recursoOEnergiaMult = 1.0;
        f.recursoODanoRecebidoMult = 1.0;
        f.recursoOKiCargaMult = 1.0;
        f.recursoOKiCostMult = 1.0;
        f.energyAbsorbTimer = 0;
        f.energyAbsorbKiGain = 18;
        f.energyAbsorbHpGain = 8;
        f.energyAbsorbDmgBuffDur = 0;
        f.energyAbsorbDmgBuffMult = 1.0;
        f.energyAbsorbDmgBuffTimer = 0;
        f.energyAbsorbDmgBuffValue = 1.0;
        f.baseTipoK = (f.raca && f.raca.tipoK) ? f.raca.tipoK : "padrao";
        f.formaRegenHpPorSeg = 0;
        f.formaDefBonusApplied = 0;
        f.negativeEnergyTimer = 0;
        f.dbDragonNegBuffTimer = 0;
        f.iceSlowTimer = 0;
        f.bodyChangeUsed = false;
        f.timeFreezeImmuneTimer = 0;
        f.timeFreezeVisualTimer = 0;
        f.mutanteTpStrikeTimer = 0;
        f.laminaOcultaU = false;
        f._prevEstadoForJetpack = ESTADOS.LIVRE;
        return f;
    }

    function createEmptyFusionStateSafe() {
        if (typeof DA.createEmptyFusionState === "function") {
            return DA.createEmptyFusionState();
        }
        const mkTeam = () => ({
            active: false,
            inSequence: false,
            method: null,
            recipe: null,
            timer: 0,
            maxTimer: 0,
            permanent: false,
            originalFighters: [],
            fusedFighter: null,
            sequenceTimer: 0,
            sequenceDuration: 1.5,
            midX: 0,
            midY: 0,
            flashTriggered: false,
            cooldownAfterSplit: 0
        });
        return { A: mkTeam(), B: mkTeam() };
    }

    function createTeam2v2Fighter(charEntry, fallbackChar, x, y, facing, overrideCfg = null, teamOpts = null) {
        const ch = charEntry || fallbackChar || PERSONAGENS[0];
        const useOverride = Boolean(
            overrideCfg &&
            overrideCfg.personagem &&
            overrideCfg.personagem.id === ch.id
        );
        const racaId = useOverride ? (overrideCfg.racaId || ch.racaId) : ch.racaId;
        const classeId = useOverride ? (overrideCfg.classeId || ch.classeId) : ch.classeId;
        const raca = RACAS[racaId] || RACAS.saiyajin;
        const classe = CLASSES[classeId] || CLASSES.guerreiro;
        const f = DA.createFighter(raca, x, y, facing, 1.0, classe, ch, teamOpts);
        return initFighterMatchDefaults(f);
    }

    function initMatchCountdown() {
        gameState.fusionState = createEmptyFusionStateSafe();
        const all = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const hasHuman = all.some((f) => isFighterHumanControlled(f));
        const isDialogueOpen = Boolean(gameState.story && gameState.story.active && gameState.story.dialogueActive);
        if (gameState.screen === "LUTANDO" && hasHuman && gameState.selectedMode !== "TREINO" && !isDialogueOpen) {
            gameState.countdown = {
                active: true,
                timer: 3.0,
                maxTimer: 3.0,
                lastBeep: 4,
                goBannerTimer: 0
            };
            clearAllInputs();
        } else {
            gameState.countdown = {
                active: false,
                timer: 0,
                maxTimer: 3.0,
                lastBeep: 0,
                goBannerTimer: 0
            };
            if (gameState.screen === "LUTANDO" && !isDialogueOpen && typeof DA.playAnnouncer === "function") {
                DA.playAnnouncer("fight");
            }
        }
        return gameState.countdown;
    }

    function skipMatchCountdown() {
        if (!gameState.countdown || !gameState.countdown.active) return false;
        gameState.countdown.active = false;
        gameState.countdown.timer = 0;
        gameState.countdown.lastBeep = 0;
        gameState.countdown.goBannerTimer = 0.65;
        clearAllInputs();
        if (typeof DA.playSfx === "function") DA.playSfx("countdown_go");
        if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("fight");
        spawnBanner("LUTAR!", "#fde047");
        notifyUIChange();
        return true;
    }

    function resetMatch() {
        const p1Cfg = gameState.p1Config;
        const p2Cfg = gameState.p2Config;
        const isTournament2v2 = Boolean(
            gameState.selectedMode === "TORNEIO" &&
            gameState.tournament &&
            gameState.tournament.active &&
            gameState.tournament.format === "TORNEIO_PODER_2V2"
        );
        const isOnlineActive = Boolean(gameState.onlineMode);
        const isOnline2v2 = gameState.onlineMode === "2v2_coop_online";
        const isOnline1v1 = gameState.onlineMode === "1v1_online";
        const is2v2 = gameState.selectedMode === "MODO_2V2" || isTournament2v2 || isOnline2v2;
        const t2 = gameState.team2v2;
        const storyActive = Boolean(gameState.story && gameState.story.active);
        const outroMundoTournamentActive = Boolean(
            gameState.selectedMode === "TORNEIO" &&
            gameState.tournament &&
            gameState.tournament.active &&
            gameState.tournament.format === "TORNEIO_OUTRO_MUNDO"
        );
        if (!storyActive && !outroMundoTournamentActive) {
            gameState.storySceneId = null;
        }
        const storyEp = (storyActive && typeof DA.getStoryEpisode === "function")
            ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
            : null;
        const storyRules = storyEp && storyEp.regrasEspeciais ? storyEp.regrasEspeciais : null;

        // v16.2a: Barras de vida da partida (2v2 / Esferas = 3 barras por padrão)
        {
            const longMode = Boolean(is2v2 || gameState.dragonBallMode);
            const baseBars = (typeof gameState.hpBarsOverride === "number")
                ? gameState.hpBarsOverride
                : (longMode ? (CONFIG.hpBarsLongModeDefault || 3) : CONFIG.hpBarsDefault);
            gameState.hpBars = clamp(Math.round(baseBars || 1), 1, 5);
            gameState.powerClash = null;
            if (!Array.isArray(gameState.groundCraters)) gameState.groundCraters = [];
            gameState.groundCraters.length = 0;
            gameState.meleeClashes = [];
        }

        if (is2v2 && t2) {
            t2.active = true;
            t2.simultaneous = true;
            t2.storyRelayAllowed = false;
            if (isTournament2v2) {
                const tm = getCurrentTournamentMatch();
                if (tm && tm.a && Array.isArray(tm.a.teamChars) && tm.a.teamChars.length >= 2) {
                    t2.p1Team = tm.a.teamChars.slice(0, 2);
                }
                if (tm && tm.b && Array.isArray(tm.b.teamChars) && tm.b.teamChars.length >= 2) {
                    t2.p2Team = tm.b.teamChars.slice(0, 2);
                }
                t2.subMode = isCurrentTournamentMatchCpuVsCpu() ? "CPU_VS_CPU" : "P1_AI_VS_CPU";
            } else if (isOnline2v2) {
                t2.subMode = "COOP_P1_P2_VS_CPU";
            } else {
                t2.subMode = normalizeTeam2v2SubMode(t2.subMode);
            }
            const subMode = t2.subMode;
            const p1A = (Array.isArray(t2.p1Team) && t2.p1Team[0]) || (p1Cfg && p1Cfg.personagem) || PERSONAGENS[0];
            const p1B = (Array.isArray(t2.p1Team) && t2.p1Team[1]) || PERSONAGENS[1] || p1A;
            const p2A = (Array.isArray(t2.p2Team) && t2.p2Team[0]) || (p2Cfg && p2Cfg.personagem) || PERSONAGENS[4];
            const p2B = (Array.isArray(t2.p2Team) && t2.p2Team[1]) || PERSONAGENS[5] || p2A;
            t2.p1Team = [p1A, p1B];
            t2.p2Team = [p2A, p2B];

            const a1Human = subMode !== "CPU_VS_CPU";
            const a2Human = subMode === "COOP_P1_P2_VS_CPU";
            const f1A = createTeam2v2Fighter(p1A, PERSONAGENS[0], 760, 820, 1, p1Cfg, {
                team: "A", slotId: "A1", targetId: "B1", isHuman: a1Human, humanSlot: a1Human ? 1 : 0
            });
            const f1B = createTeam2v2Fighter(p1B, PERSONAGENS[1], 940, 930, 1, null, {
                team: "A", slotId: "A2", targetId: "B2", isHuman: a2Human, humanSlot: a2Human ? 2 : 0
            });
            const f2A = createTeam2v2Fighter(p2A, PERSONAGENS[4], 1460, 820, -1, p2Cfg, {
                team: "B", slotId: "B1", targetId: "A1", isHuman: false, humanSlot: 0
            });
            const f2B = createTeam2v2Fighter(p2B, PERSONAGENS[5], 1640, 930, -1, null, {
                team: "B", slotId: "B2", targetId: "A2", isHuman: false, humanSlot: 0
            });

            t2.p1ActiveIdx = 0;
            t2.p2ActiveIdx = 0;
            t2.p1Fighters = [f1A, f1B];
            t2.p2Fighters = [f2A, f2B];
            t2.p1TagCooldown = 0;
            t2.p2TagCooldown = 0;
            t2.p1AssistCooldown = 0;
            t2.p2AssistCooldown = 0;
            t2.activeAssist = null;

            gameState.fighters = [f1A, f1B, f2A, f2B];
            gameState.player = f1A;
            gameState.enemy = f2A;
            syncLegacyAliases();
        } else {
            if (t2) {
                t2.active = false;
                t2.simultaneous = true;
                t2.storyRelayAllowed = false;
                t2.p1ActiveIdx = 0;
                t2.p2ActiveIdx = 0;
                t2.p1Fighters = [null, null];
                t2.p2Fighters = [null, null];
                t2.p1TagCooldown = 0;
                t2.p2TagCooldown = 0;
                t2.p1AssistCooldown = 0;
                t2.p2AssistCooldown = 0;
                t2.activeAssist = null;
            }
            const p1Raca = (p1Cfg && RACAS[p1Cfg.racaId]) ? RACAS[p1Cfg.racaId] : RACAS.saiyajin;
            const p1Classe = (p1Cfg && CLASSES[p1Cfg.classeId]) ? CLASSES[p1Cfg.classeId] : CLASSES.guerreiro;
            const p2Raca = (p2Cfg && RACAS[p2Cfg.racaId]) ? RACAS[p2Cfg.racaId] : RACAS.majin;
            const p2Classe = (p2Cfg && CLASSES[p2Cfg.classeId]) ? CLASSES[p2Cfg.classeId] : CLASSES.guerreiro;

            const hasStoryAlly = Boolean(storyEp && storyEp.allyId && storyRules && storyRules.simultaneousAlly);
            const hasStoryEnemyAlly = Boolean(storyEp && storyEp.enemyAllyId && storyRules && storyRules.simultaneousEnemy);

            let p1Human = isOnline1v1 ? true : (gameState.selectedMode !== "CPU_VS_CPU");
            let p2Human = isOnline1v1 ? true : (gameState.selectedMode === "P1_VS_P2");
            if (gameState.selectedMode === "TORNEIO" && !isOnlineActive) {
                const tm = getCurrentTournamentMatch();
                p1Human = Boolean(tm && tm.a && tm.a.isHuman);
                p2Human = Boolean(tm && tm.b && tm.b.isHuman);
            }

            const p1X = hasStoryAlly ? 780 : 900;
            const p1Y = hasStoryAlly ? 830 : 860;
            const p2X = hasStoryEnemyAlly ? 1460 : (hasStoryAlly ? 1520 : 1480);
            const p2Y = hasStoryAlly ? 850 : 840;

            const fA1 = initFighterMatchDefaults(DA.createFighter(p1Raca, p1X, p1Y, 1, 1.0, p1Classe, p1Cfg ? p1Cfg.personagem : null, {
                team: "A",
                slotId: "A1",
                targetId: "B1",
                isHuman: p1Human,
                humanSlot: p1Human ? 1 : 0
            }));
            const fB1 = initFighterMatchDefaults(DA.createFighter(p2Raca, p2X, p2Y, -1, 1.0, p2Classe, p2Cfg ? p2Cfg.personagem : null, {
                team: "B",
                slotId: "B1",
                targetId: "A1",
                isHuman: p2Human,
                humanSlot: p2Human ? 2 : 0
            }));

            const activeList = [fA1];
            if (hasStoryAlly) {
                const resolveChar = typeof DA.getPersonagemById === "function"
                    ? DA.getPersonagemById
                    : (id) => PERSONAGENS.find((c) => c.id === id) || PERSONAGENS[0];
                const allyChar = resolveChar(storyEp.allyId);
                const fA2 = createTeam2v2Fighter(allyChar, PERSONAGENS[1], 950, 930, 1, null, {
                    team: "A",
                    slotId: "A2",
                    targetId: "B1",
                    isHuman: false,
                    humanSlot: 0
                });
                activeList.push(fA2);
            }
            activeList.push(fB1);
            if (hasStoryEnemyAlly) {
                const resolveChar = typeof DA.getPersonagemById === "function"
                    ? DA.getPersonagemById
                    : (id) => PERSONAGENS.find((c) => c.id === id) || PERSONAGENS[0];
                const eAllyChar = resolveChar(storyEp.enemyAllyId);
                const fB2 = createTeam2v2Fighter(eAllyChar, PERSONAGENS[5], 1640, 940, -1, null, {
                    team: "B",
                    slotId: "B2",
                    targetId: "A1",
                    isHuman: false,
                    humanSlot: 0
                });
                activeList.push(fB2);
            }

            gameState.fighters = activeList;
            gameState.player = fA1;
            gameState.enemy = fB1;
            syncLegacyAliases();
        }

        if (!(DA.debugOverlay && DA.debugOverlay.aiTracer)) {
            const activeForReset = typeof getActiveFighters === "function"
                ? getActiveFighters()
                : (Array.isArray(gameState.fighters) ? gameState.fighters : [gameState.player, gameState.enemy]);
            for (const f of activeForReset) {
                if (f) f.aiDebug = null;
            }
        }

        gameState.enemyDummyDefend = false;
        if (!isAnyCpuVsCpuActive()) {
            gameState.simSpeed = 1;
        }
        gameState.paused = false;
        gameState.onlineDisconnectNotice = null;
        gameState.matchOver = false;
        gameState.matchResult = null;
        gameState.winReason = null;
        gameState.endReason = null;
        gameState._sessionScoreRecorded = false;
        if (!gameState.sessionScore) gameState.sessionScore = { p1: 0, p2: 0 };
        if (gameState.training) {
            gameState.training.completed = {};
            gameState.training.flyDistance = 0;
            gameState.training.guardHoldTime = 0;
            gameState.training.collectCount = 0;
            gameState.training.dummyAutoTimer = 1.6;
            if (gameState.selectedMode === "TREINO" && gameState.training.active && gameState.training.categoryId === "transformacoes" && gameState.player) {
                gameState.player.ki = gameState.player.kiMax;
            }
        }
        if (gameState.smartHints) {
            gameState.smartHints.activeHint = null;
            gameState.smartHints.timer = 0;
            gameState.smartHints.lowKiTime = 0;
            gameState.smartHints.playerUsedSpecial = false;
            gameState.smartHints.playerUsedGuard = false;
        }
        gameState.koTimer = 0;
        gameState.koMenuReady = false;
        gameState.beamClash = null;
        gameState.fusionState = createEmptyFusionStateSafe();
        gameState.hitstop = 0;
        gameState.hitstopTimer = 0;
        gameState.skyDarken = 0;
        gameState.simFrame = 0;
        gameState.timeFreezeOverlayTimer = 0;
        gameState.timeFreezePulse = null;
        gameState.bodyChangeBeam = null;
        gameState.transmuteBeam = null;
        gameState.iceFreezeBeam = null;
        if (gameState.story) {
            gameState.story.dialogueActive = false;
            gameState.story.dialogueIndex = 0;
            gameState.story.bossOozaruTriggered = false;
            gameState.story.bossTransformTriggered = false;
            gameState.story.bossStartBranchTriggered = false;
            gameState.story.buuAbsorbStage = 0;
        }
        clearMicroCinematic();

        gameState.matchTimeElapsed = 0;
        gameState.snapshotTimer = 0;
        let effectiveTimeLimit = gameState.matchTimeLimit;
        // v16.2b: timer dinâmico 60 + (hpBars - 1) * 30 s (respeita escolha manual e INFINITO)
        if (effectiveTimeLimit > 0 && !storyActive && !gameState.matchTimerManual) {
            effectiveTimeLimit = DA.computeMatchTimerForBars(gameState.hpBars);
            gameState.matchTimeLimit = effectiveTimeLimit;
        }
        if (gameState.dragonBallMode && effectiveTimeLimit > 0) {
            const minDbTime = (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.defaultTimerSec) || 180;
            if (effectiveTimeLimit < minDbTime) {
                effectiveTimeLimit = minDbTime;
                gameState.matchTimeLimit = minDbTime;
            }
        }
        gameState.matchTimeRemaining = effectiveTimeLimit > 0 ? effectiveTimeLimit : 0;
        if (!Array.isArray(gameState.battleLog)) gameState.battleLog = [];
        if (!Array.isArray(gameState.hpSnapshots)) gameState.hpSnapshots = [];
        gameState.battleLog.length = 0;
        gameState.hpSnapshots.length = 0;

        gameState.projectiles.length = 0;
        gameState.beams.length = 0;
        gameState.craters.length = 0;
        gameState.particles.length = 0;
        gameState.shieldShards.length = 0;
        gameState.speedLines.length = 0;
        gameState.dustParticles.length = 0;
        gameState.levitatingRocks.length = 0;
        if (!Array.isArray(gameState.debris)) gameState.debris = [];
        gameState.debris.length = 0;
        gameState.afterimages.length = 0;
        if (!Array.isArray(gameState.zanzokenClones)) gameState.zanzokenClones = [];
        gameState.zanzokenClones.length = 0;
        gameState.shockwaves.length = 0;
        if (!Array.isArray(gameState.areaExplosions)) gameState.areaExplosions = [];
        gameState.areaExplosions.length = 0;
        gameState.slashArcs.length = 0;
        gameState.floatingTexts.length = 0;
        gameState.banners.length = 0;
        if (!Array.isArray(gameState.arenaDrops)) gameState.arenaDrops = [];
        gameState.arenaDrops.length = 0;
        const dropIntervals = (CONFIG.DROPS && CONFIG.DROPS.intervalos) ? CONFIG.DROPS.intervalos : { DESLIGADO: 0, NORMAL: 20.0, CAOS: 12.0 };
        const isTrainingItems = gameState.selectedMode === "TREINO" && gameState.training && gameState.training.active && gameState.training.categoryId === "esferas_itens";
        const dropModeKey = isTrainingItems
            ? "CAOS"
            : ((gameState.dropMode && (gameState.dropMode in dropIntervals)) ? gameState.dropMode : "NORMAL");
        gameState.dropMode = dropModeKey;
        gameState.dropSpawnTimer = isTrainingItems ? 1.0 : (dropIntervals[dropModeKey] || 0);

        gameState.dbTeamBalls = { A: [], B: [] };
        if (!Array.isArray(gameState.dbContainers)) gameState.dbContainers = [];
        gameState.dbContainers.length = 0;
        gameState.dbWishState = typeof DA.createEmptyDbWishState === "function"
            ? DA.createEmptyDbWishState()
            : {
                active: false,
                team: null,
                timer: 0,
                maxTimer: 4.0,
                dragonType: "SHENLONG",
                chosenWish: null,
                scatterTimer: 0,
                scatterCooldown: 0,
                scatterArcs: [],
                summonerX: CONFIG.ARENA.WIDTH * 0.5,
                summonerY: 780,
                aiDecisionDelay: 0
            };
        gameState.dbNextContainerId = 1;

        if (!Array.isArray(gameState.dragonBalls)) gameState.dragonBalls = [];
        gameState.dragonBalls.length = 0;
        if (!Array.isArray(gameState.dragonBallSpawnQueue)) gameState.dragonBallSpawnQueue = [];
        gameState.dragonBallSpawnQueue.length = 0;
        gameState.dragonBallSpawnTimer = 0;
        gameState.shenlongSequence = {
            active: false,
            timer: 0,
            maxTimer: (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.shenlongSeqDuracao) || 4.4,
            dragonType: getActiveDragonType(),
            team: null,
            winnerKey: null,
            winnerX: 0,
            winnerY: 0
        };
        if (gameState.dragonBallMode) {
            spawnDragonBallLiveMapCycle(true);
        }

        gameState.comboHUD.hits = 0;
        gameState.comboHUD.damage = 0;
        gameState.comboHUD.timer = 0;
        gameState.comboHUD.popScale = 1;
        if (!gameState.comboHUDP2) {
            gameState.comboHUDP2 = { hits: 0, damage: 0, timer: 0, popScale: 1 };
        }
        gameState.comboHUDP2.hits = 0;
        gameState.comboHUDP2.damage = 0;
        gameState.comboHUDP2.timer = 0;
        gameState.comboHUDP2.popScale = 1;

        gameState.camera.shakeMag = 0;
        gameState.camera.shakeTime = 0;
        gameState.camera.zoom = 1.0;

        gameState.camera.x = (gameState.player.x + gameState.enemy.x) * 0.5;
        gameState.camera.y = (gameState.player.y + gameState.enemy.y) * 0.5;

        clearAllInputs();
        if (typeof resetAIRuntime === "function") {
            resetAIRuntime();
        }
        applyStoryEpisodeRulesToMatch();
        initMatchCountdown();
        if (controlsPanel && controlsPanel.classList) {
            controlsPanel.classList.add("hidden");
            controlsPanel.classList.remove("manual-open");
        }
        if (controlsToggleHint && controlsToggleHint.classList) {
            const hasTouchDevice = Boolean(
                (typeof window !== "undefined" && (("ontouchstart" in window) || ((navigator.maxTouchPoints || 0) > 0))) ||
                (typeof DA.isTouchControlsActive === "function" && DA.isTouchControlsActive())
            );
            controlsToggleHint.classList.toggle("visible", !hasTouchDevice);
        }
        recordHpSnapshot();
        if (gameState.screen === "LUTANDO") {
            const sceneBgm = (gameState.storySceneId && DA.STORY_SCENES && DA.STORY_SCENES[gameState.storySceneId] && DA.STORY_SCENES[gameState.storySceneId].trackBgm)
                ? DA.STORY_SCENES[gameState.storySceneId].trackBgm
                : null;
            if (typeof DA.playBgm === "function") DA.playBgm(sceneBgm || gameState.arenaId || "tenkaichi");
        } else if (typeof window === "undefined" || window.DA_HEADLESS_LAB !== true) {
            if (typeof DA.playBgm === "function") DA.playBgm("menu");
        }
        notifyUIChange();
    }

    // ==========================================
    // MODO HISTÓRIA (CAMPANHA & REGRAS DE CHEFE)
    // ==========================================
    function applyStoryEpisodeRulesToMatch() {
        if (!gameState.story || !gameState.story.active) return;
        gameState.story.bossOozaruTriggered = false;
        gameState.story.bossTransformTriggered = false;
        gameState.story.bossStartBranchTriggered = false;
        gameState.story.buuAbsorbStage = 0;
        const allF = typeof getActiveFighters === "function" ? getActiveFighters() : [gameState.player, gameState.enemy];
        for (const f of allF) {
            if (f) f.storyKiRegenMult = 1.0;
        }
        const ep = typeof DA.getStoryEpisode === "function"
            ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
            : null;
        if (!ep || !ep.regrasEspeciais) return;
        const bars = Number(ep.regrasEspeciais.enemyHpBars || 1);
        if (bars > 1 && gameState.enemy) {
            gameState.enemy.hpBarsCount = bars;
            gameState.enemy.hpMax = gameState.enemy.hpBarSize * bars;
            gameState.enemy.maxHp = gameState.enemy.hpMax;
            gameState.enemy.hp = gameState.enemy.hpMax;
            gameState.enemy.hpTrail = gameState.enemy.hpMax;
        }
        const p1Bonus = Number(ep.regrasEspeciais.p1BonusKiRegen || 0);
        if (p1Bonus > 0 && gameState.player) {
            gameState.player.storyKiRegenMult = p1Bonus;
        }
    }

    function triggerStoryAutoBranchOnStart() {
        if (!gameState.story || !gameState.story.active || gameState.story.bossStartBranchTriggered) return false;
        const ep = typeof DA.getStoryEpisode === "function"
            ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
            : null;
        const rules = ep && ep.regrasEspeciais;
        gameState.story.bossStartBranchTriggered = true;
        if (!rules) return false;

        const e = gameState.enemy;
        if (!e || e.knockedOut || e.hp <= 0) return false;

        const cfgO = getSkillOConfig(e);

        if (rules.autoBranchOnStart) {
            const ramos = (cfgO && cfgO.ramos) ? cfgO.ramos : null;
            const branchKey = String(rules.autoBranchOnStart).toLowerCase();
            const ramo = ramos ? ramos[branchKey] : null;
            if (!ramo || ramo.isRevert) return false;

            const nextForma = applyFighterForm(e, ramo.formIndex, cfgO);
            if (!nextForma) return false;

            if (typeof DA.playSfx === "function") DA.playSfx("branch_select");
            const bannerText = nextForma.nome === "MAJIN VEGETA SSJ2"
                ? "ORGULHO SOMBRIO! MAJIN VEGETA SSJ2!"
                : `${e.nome}: ${nextForma.nome}!`;
            applyTransformVictoryEffects(e, gameState.player, nextForma, cfgO, {
                branchLabel: "Início do Episódio (Chefe)",
                customBannerText: bannerText
            });
            return true;
        }

        if (rules.autoOozaruOnStart === true) {
            const formas = (cfgO && Array.isArray(cfgO.formas)) ? cfgO.formas : [];
            const oozaruIdx = formas.findIndex((fm) => fm && (fm.silhueta === "oozaru" || String(fm.nome || "").includes("OOZARU")));
            if (oozaruIdx <= 0) return false;
            const nextForma = applyFighterForm(e, oozaruIdx, cfgO);
            if (!nextForma) return false;

            e.artificialMoonTimer = 6.5;
            gameState.story.bossOozaruTriggered = true;
            if (typeof DA.playSfx === "function") DA.playSfx("oozaru_roar");
            applyTransformVictoryEffects(e, gameState.player, nextForma, cfgO, {
                branchLabel: "Lua Artificial (Início)",
                customBannerText: `${e.nome}: PODER OOZARU!`
            });
            return true;
        }

        if (rules.autoTransformOnStart === true) {
            const formas = (cfgO && Array.isArray(cfgO.formas)) ? cfgO.formas : [];
            if (formas.length <= 1) return false;
            const nextForma = applyFighterForm(e, 1, cfgO);
            if (!nextForma) return false;

            applyTransformVictoryEffects(e, gameState.player, nextForma, cfgO, {
                branchLabel: "Início do Episódio (Chefe)",
                customBannerText: `${e.nome}: ${nextForma.nome}!`
            });
            return true;
        }

        return false;
    }

    function recordStoryEpisodeVictory() {
        if (!gameState.story || !gameState.story.active) return false;
        const ep = typeof DA.getStoryEpisode === "function"
            ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
            : null;
        if (!ep) return false;
        if (!gameState.story.completedEpisodes || typeof gameState.story.completedEpisodes !== "object") {
            gameState.story.completedEpisodes = {};
        }
        if (!gameState.story.completedDifficulties || typeof gameState.story.completedDifficulties !== "object") {
            gameState.story.completedDifficulties = {};
        }
        const beatenDiff = clamp(Math.round(Number(gameState.story.activeEpisodeDifficulty || gameState.aiDificuldade || ep.diff || 2)), 1, 3);
        const prevBest = Math.round(Number(gameState.story.completedDifficulties[ep.id] || 0));
        gameState.story.completedDifficulties[ep.id] = Math.max(prevBest, beatenDiff);
        const prevEntry = gameState.story.completedEpisodes[ep.id];
        const prevSides = (prevEntry && prevEntry.sides && typeof prevEntry.sides === "object") ? { ...prevEntry.sides } : {};
        const sideKey = gameState.story.chosenSide === "B" ? "ladoB" : "ladoA";
        prevSides[sideKey] = true;
        gameState.story.completedEpisodes[ep.id] = {
            completedAt: new Date().toISOString(),
            reward: ep.recompensaTexto || "",
            bestDifficulty: gameState.story.completedDifficulties[ep.id],
            sides: prevSides
        };
        if (typeof DA.saveStoryProgress === "function") {
            DA.saveStoryProgress();
        }
        return true;
    }

    function startStoryEpisode(sagaId = "saga_classico", epIndex = 0, chosenSide = "A") {
        if (!gameState.viewport || !(gameState.viewport.width > 0) || !(gameState.viewport.height > 0)) {
            safeResizeCanvas();
        }
        if (!gameState.scenery || !Array.isArray(gameState.scenery.clouds) || gameState.scenery.clouds.length === 0) {
            generateScenery();
        }

        const saga = typeof DA.getStorySaga === "function" ? DA.getStorySaga(sagaId) : null;
        const baseEp = typeof DA.getStoryEpisode === "function" ? DA.getStoryEpisode(saga ? saga.id : sagaId, epIndex) : null;
        if (!saga || !baseEp) return false;

        const side = (chosenSide === "B" && baseEp.allowSideChoice) ? "B" : "A";
        const resolveChar = typeof DA.getPersonagemById === "function"
            ? DA.getPersonagemById
            : (id) => PERSONAGENS.find((c) => c.id === id) || PERSONAGENS[0];

        const p1Char = resolveChar(side === "B" ? baseEp.p2Id : baseEp.p1Id);
        const p2Char = resolveChar(side === "B" ? baseEp.p1Id : baseEp.p2Id);

        if (gameState.tournament) {
            gameState.tournament.active = false;
        }
        if (gameState.team2v2) {
            gameState.team2v2.active = false;
        }
        if (gameState.story && !gameState.story.savedDbConfig) {
            gameState.story.savedDbConfig = {
                dragonBallMode: Boolean(gameState.dragonBallMode),
                dbRuleEra: gameState.dbRuleEra || "PADRAO",
                dbEndMode: gameState.dbEndMode || "DESEJOS",
                dragonBallHpBars: gameState.dragonBallHpBars || 3
            };
        }
        const rules = baseEp.regrasEspeciais || null;
        if (rules && (rules.forceDragonBallMode === true || rules.dragonBallMode === true)) {
            gameState.dragonBallMode = true;
            gameState.dragonBallHpBars = clamp(Number(rules.hpBars || 3), 3, 5);
            if (rules.dbRuleEra) gameState.dbRuleEra = rules.dbRuleEra;
            if (rules.dbEndMode) gameState.dbEndMode = rules.dbEndMode;
        } else {
            gameState.dragonBallMode = false;
        }
        const storyDiffSel = (gameState.story && gameState.story.storyDifficulty) || "RECOMENDADO";
        const totalEps = (saga && Array.isArray(saga.episodios) && saga.episodios.length) || 1;
        const epPos = clamp(Number(epIndex) || 0, 0, Math.max(0, totalEps - 1));
        const epProgress = totalEps > 1 ? (epPos / (totalEps - 1)) : 1;
        const staircaseDiff = epProgress < 0.30 ? 1 : ((epProgress >= 0.78 || epPos === totalEps - 1) ? 3 : 2);
        const effectiveDiff = storyDiffSel !== "RECOMENDADO"
            ? clamp(Math.round(Number(storyDiffSel) || 2), 1, 3)
            : staircaseDiff;

        gameState.dropMode = "DESLIGADO";
        gameState.selectedMode = "P1_VS_CPU";
        gameState.gameMode = "CONFRONTO";
        gameState.arenaId = baseEp.arenaId || "tenkaichi";
        gameState.storySceneId = (baseEp && baseEp.sceneId) ? baseEp.sceneId : null;
        gameState.aiDificuldade = effectiveDiff;
        gameState.matchTimeLimit = baseEp.timer !== undefined ? Number(baseEp.timer) : 99;

        gameState.p1Config = {
            personagem: p1Char,
            racaId: p1Char.racaId,
            classeId: p1Char.classeId,
            aiDificuldade: effectiveDiff
        };
        gameState.p2Config = {
            personagem: p2Char,
            racaId: p2Char.racaId,
            classeId: p2Char.classeId,
            aiDificuldade: effectiveDiff
        };

        gameState.story.active = true;
        gameState.story.sagaId = saga.id;
        gameState.story.episodeIndex = Number(epIndex) || 0;
        gameState.story.chosenSide = side;
        gameState.story.activeEpisodeDifficulty = effectiveDiff;
        gameState.story.dialogueIndex = 0;
        gameState.story.bossOozaruTriggered = false;
        gameState.story.bossTransformTriggered = false;
        gameState.story.bossStartBranchTriggered = false;
        gameState.story.buuAbsorbStage = 0;

        gameState.screen = "LUTANDO";
        gameState.paused = false;
        resetMatch();

        const ep = typeof DA.getStoryEpisode === "function" ? DA.getStoryEpisode(saga.id, epIndex) : baseEp;
        const hasDialogues = Array.isArray(ep.dialogos) && ep.dialogos.length > 0;
        gameState.story.dialogueActive = hasDialogues;
        gameState.story.dialogueIndex = 0;
        if (hasDialogues) {
            if (gameState.countdown) {
                gameState.countdown.active = false;
                gameState.countdown.timer = 0;
                gameState.countdown.lastBeep = 0;
            }
            if (typeof DA.playSagaNarration === "function") {
                DA.playSagaNarration(saga.id);
            }
        } else {
            spawnBanner(daT("combat.episodeFight", { num: ep.numero || (epIndex + 1) }), "#fde047");
            triggerStoryAutoBranchOnStart();
            if (typeof DA.playSagaNarration === "function") {
                DA.playSagaNarration(saga.id);
            }
        }
        notifyUIChange();
        return true;
    }

    function advanceStoryDialogue() {
        if (!gameState.story || !gameState.story.active || !gameState.story.dialogueActive) return false;
        const ep = typeof DA.getStoryEpisode === "function"
            ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
            : null;
        const lines = (ep && Array.isArray(ep.dialogos)) ? ep.dialogos : [];
        gameState.story.dialogueIndex = (gameState.story.dialogueIndex || 0) + 1;

        if (gameState.story.dialogueIndex >= lines.length) {
            gameState.story.dialogueActive = false;
            clearAllInputs();
            if (typeof DA.stopNarration === "function") DA.stopNarration();
            if (typeof DA.playSfx === "function") DA.playSfx("ui_confirm");
            if (ep) {
                spawnBanner(daT("combat.episodeFight", { num: ep.numero || (gameState.story.episodeIndex + 1) }), "#fde047");
            }
            triggerStoryAutoBranchOnStart();
            initMatchCountdown();
            notifyUIChange();
            return true;
        }

        if (typeof DA.playSfx === "function") DA.playSfx("ui_move");
        return false;
    }

    function skipStoryDialogue() {
        if (!gameState.story || !gameState.story.active || !gameState.story.dialogueActive) return false;
        const ep = typeof DA.getStoryEpisode === "function"
            ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
            : null;
        gameState.story.dialogueActive = false;
        clearAllInputs();
        if (typeof DA.stopNarration === "function") DA.stopNarration();
        if (typeof DA.playSfx === "function") DA.playSfx("ui_confirm");
        if (ep) {
            spawnBanner(`EPISÓDIO ${ep.numero || (gameState.story.episodeIndex + 1)}: LUTEM!`, "#fde047");
        }
        triggerStoryAutoBranchOnStart();
        initMatchCountdown();
        notifyUIChange();
        return true;
    }

    // ==========================================
    // MODO TORNEIO 2.0 (8 / 16 / 32 PARTICIPANTES, FORMATOS & MVP)
    // ==========================================
    const TOURNAMENT_ROUND_MAPS = {
        2: ["SEMIFINAL", "FINAL"],
        3: ["QUARTAS DE FINAL", "SEMIFINAL", "FINAL"],
        4: ["OITAVAS DE FINAL", "QUARTAS DE FINAL", "SEMIFINAL", "FINAL"],
        5: ["16-AVOS DE FINAL", "OITAVAS DE FINAL", "QUARTAS DE FINAL", "SEMIFINAL", "FINAL"]
    };
    const TOURNAMENT_SHORT_ROUND_MAPS = {
        2: ["SEMIFINAL", "FINAL"],
        3: ["QUARTAS", "SEMIFINAL", "FINAL"],
        4: ["OITAVAS", "QUARTAS", "SEMIFINAL", "FINAL"],
        5: ["16-AVOS", "OITAVAS", "QUARTAS", "SEMIFINAL", "FINAL"]
    };
    const TOURNAMENT_ROUND_PREFIXES = {
        2: ["S", "F"],
        3: ["Q", "S", "F"],
        4: ["O", "Q", "S", "F"],
        5: ["R32-", "O", "Q", "S", "F"]
    };
    const CANONICAL_BOSS_WEIGHTS = {
        whis: 140, vados: 138, beerus: 132, omega_shenron: 124, gogeta_ssj4: 122,
        toppo: 118, super_janemba: 116, baby_vegeta: 114, super_17: 112,
        hatchiyack: 112, kid_buu: 110, super_buu: 108, broly: 106, cell: 105,
        nuova_shenron: 102, eis_shenron: 100, freeza: 100, cooler: 98, zamasu: 96,
        goku_fim: 95, vegeta_z: 94, gohan_adulto: 93, dabura: 90,
        goku_meio: 88, gohan_jovem: 87, buu_gordo: 86, piccolo: 84,
        rei_cold: 82, lord_slug: 80, androide_17: 78, androide_18: 77, androide_16: 76
    };

    function getTournamentFormatLabel(format) {
        if (format === "JOGOS_CELL") return "Jogos de Cell";
        if (format === "TORNEIO_ESFERAS") return "Torneio das Esferas";
        if (format === "TORNEIO_PODER_2V2") return "Torneio do Poder 2v2";
        if (format === "TORNEIO_OUTRO_MUNDO") return "Torneio do Outro Mundo";
        return "Tenkaichi Clássico";
    }

    function getTournamentRoundLabel(roundIdx, tOverride = null) {
        const t = tOverride || gameState.tournament || {};
        if (t.format === "JOGOS_CELL") return "REI DA ARENA";
        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            return "FASE DE GRUPOS";
        }
        const totalRounds = (Array.isArray(t.rounds) && t.rounds.length >= 2) ? t.rounds.length : 3;
        const names = TOURNAMENT_ROUND_MAPS[totalRounds] || TOURNAMENT_ROUND_MAPS[3];
        const baseLabel = names[clamp(roundIdx || 0, 0, names.length - 1)];
        return t.format === "TORNEIO_PODER_2V2" ? `${baseLabel} (2v2)` : baseLabel;
    }

    function getTournamentRoundShortLabel(tOverride = null) {
        const t = tOverride || gameState.tournament || {};
        if (t.format === "JOGOS_CELL") return "REI DA ARENA";
        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            return "FASE DE GRUPOS";
        }
        const totalRounds = (Array.isArray(t.rounds) && t.rounds.length >= 2) ? t.rounds.length : 3;
        const names = TOURNAMENT_SHORT_ROUND_MAPS[totalRounds] || TOURNAMENT_SHORT_ROUND_MAPS[3];
        const baseLabel = names[clamp(t.roundIndex || 0, 0, names.length - 1)];
        return t.format === "TORNEIO_PODER_2V2" ? `${baseLabel} 2v2` : baseLabel;
    }

    function createEmptyEntrantStats(ent) {
        const racaStr = (ent.isTeam2v2 && Array.isArray(ent.teamRacaIds))
            ? ent.teamRacaIds.join("+")
            : ent.racaId;
        const classeStr = (ent.isTeam2v2 && Array.isArray(ent.teamClasseIds))
            ? ent.teamClasseIds.join("+")
            : ent.classeId;
        return {
            id: ent.id,
            nome: ent.nome,
            racaId: racaStr,
            classeId: classeStr,
            isHuman: Boolean(ent.isHuman),
            seed: ent.seed || (ent.slot + 1),
            matchesPlayed: 0,
            wins: 0,
            losses: 0,
            damageDealt: 0,
            damageTaken: 0,
            guardAbsorbed: 0,
            parries: 0,
            deflects: 0,
            hitsAttempted: 0,
            hitsLanded: 0,
            maxCombo: 0,
            totalTimeSec: 0,
            fastestWinSec: null
        };
    }

    function createEntrantFromPersonagem(ch, slotIdx, isHuman, diff, overrides = null) {
        const ov = overrides || {};
        return {
            id: `ent_${slotIdx}_${ch.id}`,
            slot: slotIdx,
            isHuman: Boolean(isHuman),
            personagem: ch,
            racaId: ov.racaId || ch.racaId,
            classeId: ov.classeId || ch.classeId,
            nome: ch.nome.toUpperCase(),
            aiDificuldade: diff || gameState.aiDificuldade || 2,
            seed: ov.seed || (slotIdx + 1),
            isArenaBoss: Boolean(ov.isArenaBoss)
        };
    }

    function createTeamEntrantFromPair(charA, charB, slotIdx, isHuman, diff, overridesA = null) {
        const ov = overridesA || {};
        const a = charA || PERSONAGENS[0];
        const b = charB || PERSONAGENS[1] || a;
        const racaIdA = ov.racaId || a.racaId;
        const classeIdA = ov.classeId || a.classeId;
        const nameA = a && a.nome ? a.nome.toUpperCase() : "LUTADOR A";
        const nameB = b && b.nome ? b.nome.toUpperCase() : "LUTADOR B";
        return {
            id: `team_${slotIdx}_${a.id}_${b.id}`,
            slot: slotIdx,
            isHuman: Boolean(isHuman),
            isTeam2v2: true,
            personagem: a,
            partner: b,
            teamChars: [a, b],
            teamRacaIds: [racaIdA, b.racaId],
            teamClasseIds: [classeIdA, b.classeId],
            racaId: racaIdA,
            classeId: classeIdA,
            nome: `${nameA} & ${nameB}`,
            aiDificuldade: diff || gameState.aiDificuldade || 2,
            seed: ov.seed || (slotIdx + 1),
            isArenaBoss: false
        };
    }

    function getSingleCharSeedPower(ch, racaOverride = null, classeOverride = null) {
        const cid = ch ? ch.id : "";
        const raca = RACAS[racaOverride || (ch ? ch.racaId : "saiyajin")] || RACAS.saiyajin;
        const cls = CLASSES[classeOverride || (ch ? ch.classeId : "guerreiro")] || CLASSES.guerreiro;
        const cfgO = (cid && TRANSFORMACOES_E_RECURSOS && TRANSFORMACOES_E_RECURSOS[cid]) ? TRANSFORMACOES_E_RECURSOS[cid] : null;
        const formCount = cfgO && Array.isArray(cfgO.formas)
            ? cfgO.formas.length
            : (cfgO && cfgO.branches ? Object.keys(cfgO.branches).length + 1 : 1);
        const bossBase = CANONICAL_BOSS_WEIGHTS[cid] || 65;
        const statScore = (raca.vidaMax * cls.hp) * 0.45 + (raca.defesaMax * cls.def) * 0.25;
        return bossBase + formCount * 14 + statScore * 0.12;
    }

    function getEntrantSeedPower(ent) {
        if (ent && ent.isTeam2v2 && Array.isArray(ent.teamChars)) {
            return ent.teamChars.reduce((sum, ch, idx) => {
                const rOv = ent.teamRacaIds ? ent.teamRacaIds[idx] : null;
                const cOv = ent.teamClasseIds ? ent.teamClasseIds[idx] : null;
                return sum + getSingleCharSeedPower(ch, rOv, cOv);
            }, 0);
        }
        const ch = ent && ent.personagem ? ent.personagem : null;
        return getSingleCharSeedPower(ch, ent ? ent.racaId : null, ent ? ent.classeId : null);
    }

    function buildSeededPositions(size) {
        let order = [0, 1];
        let cur = 2;
        while (cur < size) {
            cur *= 2;
            const next = [];
            for (let i = 0; i < order.length; i++) {
                next.push(order[i]);
                next.push(cur - 1 - order[i]);
            }
            order = next;
        }
        return order;
    }

    function shuffleArray(list) {
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function initTournamentBracket(opts = null) {
        const prev = gameState.tournament || {};
        const cfg = (typeof opts === "string")
            ? { subMode: opts }
            : ((opts && typeof opts === "object") ? opts : {});

        const t = createEmptyTournamentState();
        const subMode = cfg.subMode || prev.subMode || "P1_VS_CPU";
        let format = cfg.format || prev.format || "TENKAICHI_CLASSICO";
        if (!["TENKAICHI_CLASSICO", "JOGOS_CELL", "TORNEIO_ESFERAS", "TORNEIO_PODER_2V2", "TORNEIO_OUTRO_MUNDO"].includes(format)) {
            format = "TENKAICHI_CLASSICO";
        }
        let size = Number(cfg.size !== undefined ? cfg.size : (prev.size || 8));
        if (![8, 16, 32].includes(size)) size = 8;
        if (size === 32 && format !== "TENKAICHI_CLASSICO") size = 16;

        let seeding = cfg.seeding || prev.seeding || "ALEATORIO";
        if (!["ALEATORIO", "CABECAS_CHAVE"].includes(seeding)) seeding = "ALEATORIO";

        let gauntletRole = cfg.gauntletRole || prev.gauntletRole || "DESAFIANTE";
        if (!["DESAFIANTE", "CAMPEAO"].includes(gauntletRole)) gauntletRole = "DESAFIANTE";

        const diff = gameState.aiDificuldade || 2;
        const roster = Array.isArray(PERSONAGENS) ? PERSONAGENS : [];
        const p1Cfg = gameState.p1Config || {};
        const p1Char = p1Cfg.personagem || roster[0];

        let entrants = [];
        const rounds = [];
        const groups = [];
        const groupMatches = [];

        if (format === "TORNEIO_PODER_2V2") {
            const t2State = gameState.team2v2 || {};
            const usedIds = new Set();
            if (p1Char && p1Char.id) usedIds.add(p1Char.id);

            const candidatePartner = cfg.p1Partner || (Array.isArray(t2State.p1Team) && t2State.p1Team[1]) || null;
            let p1Partner = (candidatePartner && candidatePartner.id && !usedIds.has(candidatePartner.id))
                ? (roster.find((c) => c.id === candidatePartner.id) || candidatePartner)
                : null;

            const remainingPool = shuffleArray(roster.filter((c) => c && c.id && !usedIds.has(c.id)));
            if (!p1Partner) {
                p1Partner = remainingPool.shift() || roster[1] || p1Char;
            } else {
                const idxPartner = remainingPool.findIndex((c) => c.id === p1Partner.id);
                if (idxPartner >= 0) remainingPool.splice(idxPartner, 1);
            }
            if (p1Partner && p1Partner.id) usedIds.add(p1Partner.id);

            const p1TeamEntrant = createTeamEntrantFromPair(
                p1Char || roster[0],
                p1Partner,
                0,
                subMode === "P1_VS_CPU",
                diff,
                {
                    racaId: p1Cfg.racaId || (p1Char ? p1Char.racaId : "saiyajin"),
                    classeId: p1Cfg.classeId || (p1Char ? p1Char.classeId : "guerreiro"),
                    seed: 1
                }
            );

            const rawTeams = [p1TeamEntrant];
            for (let i = 1; i < size; i++) {
                const cA = remainingPool.shift() || roster[(i * 2) % roster.length];
                const cB = remainingPool.shift() || roster[(i * 2 + 1) % roster.length];
                rawTeams.push(createTeamEntrantFromPair(cA, cB, i, false, diff));
            }

            if (seeding === "CABECAS_CHAVE") {
                const othersSorted = rawTeams.slice(1).sort((a, b) => getEntrantSeedPower(b) - getEntrantSeedPower(a));
                const seededList = [p1TeamEntrant, ...othersSorted];
                seededList.forEach((ent, rank) => { ent.seed = rank + 1; });
                const posMap = buildSeededPositions(size);
                entrants = posMap.map((seedIdx, bracketSlot) => {
                    const ent = seededList[seedIdx] || rawTeams[bracketSlot % rawTeams.length];
                    ent.slot = bracketSlot;
                    return ent;
                });
            } else {
                entrants = rawTeams.map((ent, idx) => {
                    ent.slot = idx;
                    ent.seed = idx + 1;
                    return ent;
                });
            }

            const numRounds = Math.round(Math.log2(size));
            const prefixes = TOURNAMENT_ROUND_PREFIXES[numRounds] || TOURNAMENT_ROUND_PREFIXES[3];
            for (let r = 0; r < numRounds; r++) {
                const matchCount = size / Math.pow(2, r + 1);
                const rMatches = [];
                for (let m = 0; m < matchCount; m++) {
                    rMatches.push({
                        id: `${prefixes[r] || ("R" + (r + 1) + "-")}${m + 1}`,
                        roundIndex: r,
                        matchIndex: m,
                        a: r === 0 ? (entrants[m * 2] || null) : null,
                        b: r === 0 ? (entrants[m * 2 + 1] || null) : null,
                        winner: null,
                        loser: null,
                        reason: null,
                        duration: 0,
                        scoreText: ""
                    });
                }
                rounds.push(rMatches);
            }
        } else {
            const p1Entrant = createEntrantFromPersonagem(
                p1Char || roster[0],
                0,
                subMode === "P1_VS_CPU",
                diff,
                {
                    racaId: p1Cfg.racaId || (p1Char ? p1Char.racaId : "saiyajin"),
                    classeId: p1Cfg.classeId || (p1Char ? p1Char.classeId : "guerreiro"),
                    seed: 1
                }
            );

            const uniquePool = shuffleArray(roster.filter((c) => !p1Char || c.id !== p1Char.id));
            const selectedChars = uniquePool.slice(0, Math.min(size - 1, uniquePool.length));

            if (format === "JOGOS_CELL") {
                let oppEntrants = selectedChars.map((ch, idx) => createEntrantFromPersonagem(ch, idx + 1, false, diff));
                if (seeding === "CABECAS_CHAVE") {
                    oppEntrants.sort((a, b) => getEntrantSeedPower(a) - getEntrantSeedPower(b));
                }
                if (gauntletRole === "DESAFIANTE" && oppEntrants.length > 0) {
                    let bossIdx = oppEntrants.findIndex((e) => e.personagem && e.personagem.id === "cell");
                    if (bossIdx < 0) {
                        let bestP = -1;
                        oppEntrants.forEach((e, i) => {
                            const pwr = getEntrantSeedPower(e);
                            if (pwr > bestP) {
                                bestP = pwr;
                                bossIdx = i;
                            }
                        });
                    }
                    if (bossIdx >= 0 && bossIdx !== oppEntrants.length - 1) {
                        const [bossEnt] = oppEntrants.splice(bossIdx, 1);
                        oppEntrants.push(bossEnt);
                    }
                    oppEntrants[oppEntrants.length - 1].isArenaBoss = true;
                }
                oppEntrants.forEach((ent, i) => {
                    ent.slot = i + 1;
                    ent.seed = i + 2;
                });
                entrants = [p1Entrant, ...oppEntrants];
                const gauntletMatches = oppEntrants.map((opp, idx) => ({
                    id: `JC${idx + 1}`,
                    roundIndex: 0,
                    matchIndex: idx,
                    a: idx === 0 ? p1Entrant : null,
                    b: opp,
                    winner: null,
                    loser: null,
                    reason: null,
                    duration: 0,
                    scoreText: "",
                    isBossMatch: Boolean(opp.isArenaBoss)
                }));
                rounds.push(gauntletMatches);
            } else if (format === "TORNEIO_OUTRO_MUNDO") {
                const rawEntrants = [p1Entrant];
                for (let i = 0; i < selectedChars.length; i++) {
                    rawEntrants.push(createEntrantFromPersonagem(selectedChars[i], i + 1, false, diff));
                }
                const numGroups = size === 16 ? 4 : 2;
                const GROUP_IDS = ["A", "B", "C", "D"];
                const buckets = Array.from({ length: numGroups }, () => []);

                if (seeding === "CABECAS_CHAVE") {
                    const othersSorted = rawEntrants.slice(1).sort((a, b) => getEntrantSeedPower(b) - getEntrantSeedPower(a));
                    const seededList = [p1Entrant, ...othersSorted];
                    seededList.forEach((ent, rank) => { ent.seed = rank + 1; });
                    for (let i = 0; i < seededList.length; i++) {
                        const pot = Math.floor(i / numGroups);
                        const posInPot = i % numGroups;
                        const gIdx = (pot % 2 === 0) ? posInPot : (numGroups - 1 - posInPot);
                        buckets[gIdx].push(seededList[i]);
                    }
                    let flatIdx = 0;
                    for (let gIdx = 0; gIdx < numGroups; gIdx++) {
                        for (const ent of buckets[gIdx]) {
                            ent.slot = flatIdx++;
                            entrants.push(ent);
                        }
                    }
                } else {
                    entrants = rawEntrants.map((ent, idx) => {
                        ent.slot = idx;
                        ent.seed = idx + 1;
                        return ent;
                    });
                    for (let gIdx = 0; gIdx < numGroups; gIdx++) {
                        buckets[gIdx] = entrants.slice(gIdx * 4, (gIdx + 1) * 4);
                    }
                }

                for (let gIdx = 0; gIdx < numGroups; gIdx++) {
                    const gId = GROUP_IDS[gIdx];
                    groups.push({
                        id: gId,
                        name: `Grupo ${gId}`,
                        entrants: buckets[gIdx].slice(),
                        standings: []
                    });
                }

                const rrPairs = [
                    { roundInGroup: 1, aIdx: 0, bIdx: 1 },
                    { roundInGroup: 1, aIdx: 2, bIdx: 3 },
                    { roundInGroup: 2, aIdx: 0, bIdx: 2 },
                    { roundInGroup: 2, aIdx: 1, bIdx: 3 },
                    { roundInGroup: 3, aIdx: 0, bIdx: 3 },
                    { roundInGroup: 3, aIdx: 1, bIdx: 2 }
                ];
                for (let rIdx = 0; rIdx < rrPairs.length; rIdx += 2) {
                    for (let gIdx = 0; gIdx < numGroups; gIdx++) {
                        const gId = GROUP_IDS[gIdx];
                        const gEntrants = buckets[gIdx];
                        for (let offset = 0; offset < 2; offset++) {
                            const pair = rrPairs[rIdx + offset];
                            const mInGroup = rIdx + offset;
                            groupMatches.push({
                                id: `G${gId}-${mInGroup + 1}`,
                                groupIndex: gIdx,
                                groupId: gId,
                                matchIndex: mInGroup,
                                roundInGroup: pair.roundInGroup,
                                a: gEntrants[pair.aIdx] || null,
                                b: gEntrants[pair.bIdx] || null,
                                winner: null,
                                loser: null,
                                reason: null,
                                duration: 0,
                                scoreText: "",
                                hpBalanceA: 0,
                                hpBalanceB: 0
                            });
                        }
                    }
                }
            } else {
                const rawEntrants = [p1Entrant];
                for (let i = 0; i < selectedChars.length; i++) {
                    rawEntrants.push(createEntrantFromPersonagem(selectedChars[i], i + 1, false, diff));
                }
                if (seeding === "CABECAS_CHAVE") {
                    const othersSorted = rawEntrants.slice(1).sort((a, b) => getEntrantSeedPower(b) - getEntrantSeedPower(a));
                    const seededList = [p1Entrant, ...othersSorted];
                    seededList.forEach((ent, rank) => { ent.seed = rank + 1; });
                    const posMap = buildSeededPositions(size);
                    entrants = posMap.map((seedIdx, bracketSlot) => {
                        const ent = seededList[seedIdx] || rawEntrants[bracketSlot % rawEntrants.length];
                        ent.slot = bracketSlot;
                        return ent;
                    });
                } else {
                    entrants = rawEntrants.map((ent, idx) => {
                        ent.slot = idx;
                        ent.seed = idx + 1;
                        return ent;
                    });
                }

                const numRounds = Math.round(Math.log2(size));
                const prefixes = TOURNAMENT_ROUND_PREFIXES[numRounds] || TOURNAMENT_ROUND_PREFIXES[3];
                for (let r = 0; r < numRounds; r++) {
                    const matchCount = size / Math.pow(2, r + 1);
                    const rMatches = [];
                    for (let m = 0; m < matchCount; m++) {
                        rMatches.push({
                            id: `${prefixes[r] || ("R" + (r + 1) + "-")}${m + 1}`,
                            roundIndex: r,
                            matchIndex: m,
                            a: r === 0 ? (entrants[m * 2] || null) : null,
                            b: r === 0 ? (entrants[m * 2 + 1] || null) : null,
                            winner: null,
                            loser: null,
                            reason: null,
                            duration: 0,
                            scoreText: ""
                        });
                    }
                    rounds.push(rMatches);
                }
            }
        }

        const entrantStats = {};
        for (const ent of entrants) {
            if (ent) entrantStats[ent.id] = createEmptyEntrantStats(ent);
        }

        t.active = true;
        t.subMode = subMode;
        t.format = format;
        t.size = size;
        t.seeding = seeding;
        t.gauntletRole = gauntletRole;
        t.stage = format === "TORNEIO_OUTRO_MUNDO" ? "GRUPOS" : "MATA_MATA";
        t.groups = groups;
        t.groupMatches = groupMatches;
        t.activeGroupTab = 0;
        t.activeBlockPage = 0;
        t.roundIndex = 0;
        t.matchIndex = 0;
        t.champion = null;
        t.eliminatedPlayer = false;
        t.entrants = entrants;
        t.rounds = rounds;
        t.entrantStats = entrantStats;
        t.mvpAwards = [];
        t.rankingRows = [];
        t.championCarryHpPct = 1.0;
        t.championCarryDefPct = 1.0;

        gameState.tournament = t;
        if (t.format === "TORNEIO_OUTRO_MUNDO") {
            recomputeTournamentGroupStandings(t);
        }
        notifyUIChange();
        return t;
    }

    function recomputeTournamentGroupStandings(tOverride = null) {
        const t = tOverride || gameState.tournament;
        if (!t || t.format !== "TORNEIO_OUTRO_MUNDO" || !Array.isArray(t.groups)) return [];
        const matches = Array.isArray(t.groupMatches) ? t.groupMatches : [];

        for (let gIdx = 0; gIdx < t.groups.length; gIdx++) {
            const grp = t.groups[gIdx];
            if (!grp) continue;
            const gEntrants = Array.isArray(grp.entrants) ? grp.entrants : [];
            const rowMap = new Map();
            const standings = gEntrants.map((ent) => {
                const row = {
                    entrantId: ent.id,
                    entrant: ent,
                    nome: ent.nome,
                    isHuman: Boolean(ent.isHuman),
                    racaId: ent.racaId,
                    classeId: ent.classeId,
                    seed: ent.seed || (ent.slot + 1),
                    played: 0,
                    wins: 0,
                    losses: 0,
                    points: 0,
                    hpBalance: 0,
                    damageDealt: 0,
                    damageTaken: 0,
                    qualified: false
                };
                rowMap.set(ent.id, row);
                return row;
            });

            let gMatchesTotal = 0;
            let gMatchesDone = 0;
            for (const m of matches) {
                if (!m || m.groupIndex !== gIdx) continue;
                gMatchesTotal += 1;
                if (!m.winner || !m.a || !m.b) continue;
                gMatchesDone += 1;
                const rowA = rowMap.get(m.a.id);
                const rowB = rowMap.get(m.b.id);
                const dA = Math.round(Number(m.damageDealtA || 0));
                const tA = Math.round(Number(m.damageTakenA || 0));
                const dB = Math.round(Number(m.damageDealtB || 0));
                const tB = Math.round(Number(m.damageTakenB || 0));
                const balA = Number.isFinite(Number(m.hpBalanceA)) ? Number(m.hpBalanceA) : (dA - tA);
                const balB = Number.isFinite(Number(m.hpBalanceB)) ? Number(m.hpBalanceB) : (dB - tB);

                if (rowA) {
                    rowA.played += 1;
                    rowA.damageDealt += dA;
                    rowA.damageTaken += tA;
                    rowA.hpBalance += balA;
                    if (m.winner.id === m.a.id) {
                        rowA.wins += 1;
                        rowA.points += 3;
                    } else {
                        rowA.losses += 1;
                    }
                }
                if (rowB) {
                    rowB.played += 1;
                    rowB.damageDealt += dB;
                    rowB.damageTaken += tB;
                    rowB.hpBalance += balB;
                    if (m.winner.id === m.b.id) {
                        rowB.wins += 1;
                        rowB.points += 3;
                    } else {
                        rowB.losses += 1;
                    }
                }
            }

            standings.sort((x, y) => {
                if (y.points !== x.points) return y.points - x.points;
                if (y.hpBalance !== x.hpBalance) return y.hpBalance - x.hpBalance;
                if (y.damageDealt !== x.damageDealt) return y.damageDealt - x.damageDealt;
                return (x.seed || 999) - (y.seed || 999);
            });

            const groupFinished = gMatchesTotal > 0 && gMatchesDone >= gMatchesTotal;
            standings.forEach((row, idx) => {
                row.qualified = groupFinished && idx < 2;
            });
            grp.standings = standings;
        }
        return t.groups;
    }

    function areAllGroupMatchesFinished(t) {
        if (!t || !Array.isArray(t.groupMatches) || t.groupMatches.length === 0) return false;
        return t.groupMatches.every((m) => m && m.winner);
    }

    function finalizeOutroMundoGroupStage(t) {
        if (!t || t.format !== "TORNEIO_OUTRO_MUNDO" || t.stage !== "GRUPOS") return false;
        recomputeTournamentGroupStandings(t);
        const groups = Array.isArray(t.groups) ? t.groups : [];
        if (groups.length < 2) return false;

        for (const grp of groups) {
            if (!grp || !Array.isArray(grp.standings)) continue;
            grp.standings.forEach((row, idx) => {
                row.qualified = idx < 2;
            });
        }

        const q = (gIdx, rankIdx) => {
            const grp = groups[gIdx];
            const row = grp && Array.isArray(grp.standings) ? grp.standings[rankIdx] : null;
            return row ? row.entrant : null;
        };

        const qualifiers = [];
        const koRounds = [];
        const mkKoMatch = (id, roundIndex, matchIndex, a, b) => ({
            id,
            roundIndex,
            matchIndex,
            a: a || null,
            b: b || null,
            winner: null,
            loser: null,
            reason: null,
            duration: 0,
            scoreText: ""
        });

        if (groups.length === 2) {
            const a1 = q(0, 0);
            const a2 = q(0, 1);
            const b1 = q(1, 0);
            const b2 = q(1, 1);
            qualifiers.push(a1, a2, b1, b2);
            koRounds.push([
                mkKoMatch("S1", 0, 0, a1, b2),
                mkKoMatch("S2", 0, 1, b1, a2)
            ]);
            koRounds.push([
                mkKoMatch("F1", 1, 0, null, null)
            ]);
        } else {
            const a1 = q(0, 0);
            const a2 = q(0, 1);
            const b1 = q(1, 0);
            const b2 = q(1, 1);
            const c1 = q(2, 0);
            const c2 = q(2, 1);
            const d1 = q(3, 0);
            const d2 = q(3, 1);
            qualifiers.push(a1, a2, b1, b2, c1, c2, d1, d2);
            koRounds.push([
                mkKoMatch("Q1", 0, 0, a1, b2),
                mkKoMatch("Q2", 0, 1, c1, d2),
                mkKoMatch("Q3", 0, 2, b1, a2),
                mkKoMatch("Q4", 0, 3, d1, c2)
            ]);
            koRounds.push([
                mkKoMatch("S1", 1, 0, null, null),
                mkKoMatch("S2", 1, 1, null, null)
            ]);
            koRounds.push([
                mkKoMatch("F1", 2, 0, null, null)
            ]);
        }

        if (t.subMode === "P1_VS_CPU") {
            const humanQualified = qualifiers.some((ent) => ent && ent.isHuman);
            if (!humanQualified) {
                t.eliminatedPlayer = true;
            }
        }

        t.stage = "MATA_MATA";
        t.rounds = koRounds;
        t.roundIndex = 0;
        t.matchIndex = 0;
        t.activeBlockPage = 0;
        return true;
    }

    function getNextPendingTournamentMatch() {
        const t = gameState.tournament;
        if (!t || !t.active || t.champion) return null;
        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            const list = Array.isArray(t.groupMatches) ? t.groupMatches : [];
            if (list.length === 0) return null;
            const startIdx = clamp(t.matchIndex || 0, 0, list.length - 1);
            for (let i = startIdx; i < list.length; i++) {
                if (list[i] && !list[i].winner) return list[i];
            }
            for (let i = 0; i < startIdx; i++) {
                if (list[i] && !list[i].winner) return list[i];
            }
            return null;
        }
        if (!Array.isArray(t.rounds)) return null;
        const startR = clamp(t.roundIndex || 0, 0, t.rounds.length - 1);
        for (let r = startR; r < t.rounds.length; r++) {
            const round = t.rounds[r] || [];
            const startM = r === startR ? clamp(t.matchIndex || 0, 0, Math.max(0, round.length - 1)) : 0;
            for (let m = startM; m < round.length; m++) {
                if (round[m] && !round[m].winner) return round[m];
            }
            for (let m = 0; m < startM; m++) {
                if (round[m] && !round[m].winner) return round[m];
            }
        }
        return null;
    }

    function advanceTournamentPointerToPending() {
        const t = gameState.tournament;
        if (!t || !t.active || t.champion) return null;
        const nextM = getNextPendingTournamentMatch();
        if (!nextM) return null;
        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            const list = Array.isArray(t.groupMatches) ? t.groupMatches : [];
            const idx = list.indexOf(nextM);
            t.roundIndex = 0;
            t.matchIndex = idx >= 0 ? idx : 0;
            return getCurrentTournamentMatch();
        }
        if (!Array.isArray(t.rounds)) return null;
        t.roundIndex = nextM.roundIndex;
        t.matchIndex = nextM.matchIndex;
        return getCurrentTournamentMatch();
    }

    function recordTournamentMatchStats(t, match, winnerSlot, duration, statsA, statsB) {
        if (!t || !match) return;
        if (!t.entrantStats) t.entrantStats = {};
        const safeNum = (v, fallback = 0) => {
            const n = Number(v);
            return Number.isFinite(n) ? n : fallback;
        };
        const dur = Math.max(1, safeNum(duration, 1));
        const pairs = [
            { ent: match.a, st: statsA, won: winnerSlot === 1 },
            { ent: match.b, st: statsB, won: winnerSlot === 2 }
        ];
        for (const item of pairs) {
            const ent = item.ent;
            if (!ent) continue;
            if (!t.entrantStats[ent.id]) {
                t.entrantStats[ent.id] = createEmptyEntrantStats(ent);
            }
            const rec = t.entrantStats[ent.id];
            const s = item.st || {};
            rec.matchesPlayed = safeNum(rec.matchesPlayed) + 1;
            if (item.won) {
                rec.wins = safeNum(rec.wins) + 1;
                if (rec.fastestWinSec === null || !Number.isFinite(rec.fastestWinSec) || dur < rec.fastestWinSec) {
                    rec.fastestWinSec = Number(dur.toFixed(1));
                }
            } else {
                rec.losses = safeNum(rec.losses) + 1;
            }
            rec.damageDealt = safeNum(rec.damageDealt) + Math.round(safeNum(s.danoTotal));
            rec.damageTaken = safeNum(rec.damageTaken) + Math.round(safeNum(s.danoRecebido));
            rec.guardAbsorbed = safeNum(rec.guardAbsorbed) + Math.round(safeNum(s.danoAbsorvidoGuarda));
            rec.parries = safeNum(rec.parries) + Math.round(safeNum(s.parries));
            rec.deflects = safeNum(rec.deflects) + Math.round(safeNum(s.deflects));
            rec.hitsAttempted = safeNum(rec.hitsAttempted) + Math.round(safeNum(s.golpesTentados));
            rec.hitsLanded = safeNum(rec.hitsLanded) + Math.round(safeNum(s.golpesAcertados) + safeNum(s.golpesBloqueados));
            rec.maxCombo = Math.max(safeNum(rec.maxCombo), Math.round(safeNum(s.maiorCombo)));
            rec.totalTimeSec = Number((safeNum(rec.totalTimeSec) + dur).toFixed(1));
        }
    }

    function computeTournamentMVPsAndRanking() {
        const t = gameState.tournament;
        if (!t || !t.entrantStats) return { mvpAwards: [], rankingRows: [] };
        const safeNum = (v, fallback = 0) => {
            const n = Number(v);
            return Number.isFinite(n) ? n : fallback;
        };

        const rows = Object.values(t.entrantStats).filter(Boolean).map((rec) => {
            const matchesPlayed = Math.max(0, Math.round(safeNum(rec.matchesPlayed)));
            const wins = Math.max(0, Math.round(safeNum(rec.wins)));
            const losses = Math.max(0, Math.round(safeNum(rec.losses)));
            const damageDealt = Math.max(0, safeNum(rec.damageDealt));
            const damageTaken = Math.max(0, safeNum(rec.damageTaken));
            const guardAbsorbed = Math.max(0, safeNum(rec.guardAbsorbed));
            const parries = Math.max(0, Math.round(safeNum(rec.parries)));
            const deflects = Math.max(0, Math.round(safeNum(rec.deflects)));
            const hitsAttempted = Math.max(0, Math.round(safeNum(rec.hitsAttempted)));
            const hitsLanded = Math.max(0, Math.round(safeNum(rec.hitsLanded)));
            const maxCombo = Math.max(0, Math.round(safeNum(rec.maxCombo)));
            const totalTimeSec = Math.max(0, safeNum(rec.totalTimeSec));
            const fastestWinSec = (rec.fastestWinSec !== null && rec.fastestWinSec !== undefined && Number.isFinite(Number(rec.fastestWinSec)) && Number(rec.fastestWinSec) > 0)
                ? Number(Number(rec.fastestWinSec).toFixed(1))
                : null;

            const mp = Math.max(1, matchesPlayed);
            const mins = Math.max(1 / 60, totalTimeSec / 60);
            const pd = parries + deflects;
            const mvpIndex = matchesPlayed > 0
                ? ((damageDealt - damageTaken) / mp) + (pd * 12) + (wins * 18)
                : -9999;
            const guardScore = matchesPlayed > 0
                ? (guardAbsorbed + pd * 20) / mp
                : 0;
            const dmgTakenPerMin = matchesPlayed > 0
                ? damageTaken / mins
                : 9999;
            const avgDamageDealt = matchesPlayed > 0
                ? damageDealt / mp
                : 0;
            const accuracyPct = hitsAttempted > 0
                ? clamp(Math.round((hitsLanded / hitsAttempted) * 100), 0, 100)
                : 0;
            return {
                ...rec,
                seed: Math.max(1, Math.round(safeNum(rec.seed, 999))),
                matchesPlayed,
                wins,
                losses,
                damageDealt,
                damageTaken,
                guardAbsorbed,
                parries,
                deflects,
                hitsAttempted,
                hitsLanded,
                maxCombo,
                totalTimeSec,
                fastestWinSec,
                parriesDeflects: pd,
                mvpIndex: Number(mvpIndex.toFixed(1)),
                guardScore: Number(guardScore.toFixed(1)),
                dmgTakenPerMin: Number(dmgTakenPerMin.toFixed(1)),
                avgDamageDealt: Number(avgDamageDealt.toFixed(1)),
                accuracyPct,
                awards: []
            };
        });

        const activeRows = rows.filter((r) => r.matchesPlayed > 0);
        const avgPool = activeRows.filter((r) => r.matchesPlayed >= 2);
        const normPool = avgPool.length > 0 ? avgPool : activeRows;

        const isBetterTie = (a, b) => {
            if (a.wins !== b.wins) return a.wins > b.wins;
            if (a.mvpIndex !== b.mvpIndex) return a.mvpIndex > b.mvpIndex;
            if (a.damageDealt !== b.damageDealt) return a.damageDealt > b.damageDealt;
            return a.seed < b.seed;
        };

        const pickBest = (pool, scoreFn, preferLowest = false) => {
            if (!pool || pool.length === 0) return null;
            let best = null;
            let bestVal = preferLowest ? Infinity : -Infinity;
            for (const r of pool) {
                const val = Number(scoreFn(r));
                if (!Number.isFinite(val)) continue;
                const strictlyBetter = preferLowest ? (val < bestVal) : (val > bestVal);
                const tied = best !== null && Math.abs(val - bestVal) <= 1e-9;
                if (strictlyBetter || (tied && isBetterTie(r, best))) {
                    bestVal = val;
                    best = r;
                }
            }
            return best;
        };

        const mvpGeral = pickBest(normPool, (r) => r.mvpIndex, false);
        const muralha = pickBest(normPool, (r) => r.guardScore, false);
        const intocavel = pickBest(normPool, (r) => r.dmgTakenPerMin, true);
        const destruidor = pickBest(normPool, (r) => r.avgDamageDealt, false);
        const winPool = activeRows.filter((r) => r.wins >= 1 && r.fastestWinSec !== null && r.fastestWinSec > 0);
        const relampago = pickBest(winPool, (r) => r.fastestWinSec, true);
        const comboMaster = pickBest(activeRows, (r) => r.maxCombo, false);

        const awards = [
            {
                key: "mvp_geral",
                icon: "👑",
                title: "MVP Geral — Guerreiro Supremo",
                winnerId: mvpGeral ? mvpGeral.id : null,
                winnerName: mvpGeral ? mvpGeral.nome : "—",
                metricLabel: mvpGeral ? `Índice ${mvpGeral.mvpIndex}` : "—"
            },
            {
                key: "muralha_katchin",
                icon: "🛡️",
                title: "Muralha de Katchin (Bloqueio)",
                winnerId: muralha ? muralha.id : null,
                winnerName: muralha ? muralha.nome : "—",
                metricLabel: muralha ? `${muralha.guardScore} pts/luta` : "—"
            },
            {
                key: "instinto_superior",
                icon: "💨",
                title: "Instinto Superior (Intocável)",
                winnerId: intocavel ? intocavel.id : null,
                winnerName: intocavel ? intocavel.nome : "—",
                metricLabel: intocavel ? `${intocavel.dmgTakenPerMin} dano/min` : "—"
            },
            {
                key: "destruidor",
                icon: "💥",
                title: "Destruidor (Poder Máximo)",
                winnerId: destruidor ? destruidor.id : null,
                winnerName: destruidor ? destruidor.nome : "—",
                metricLabel: destruidor ? `${destruidor.avgDamageDealt} dano/luta` : "—"
            },
            {
                key: "relampago",
                icon: "⚡",
                title: "Relâmpago (K.O. Mais Rápido)",
                winnerId: relampago ? relampago.id : null,
                winnerName: relampago ? relampago.nome : "—",
                metricLabel: relampago ? `${relampago.fastestWinSec}s` : "—"
            },
            {
                key: "combo_master",
                icon: "🔥",
                title: "Combo Master",
                winnerId: comboMaster ? comboMaster.id : null,
                winnerName: comboMaster ? comboMaster.nome : "—",
                metricLabel: comboMaster ? `${comboMaster.maxCombo} hits` : "—"
            }
        ];

        for (const aw of awards) {
            if (!aw.winnerId) continue;
            const targetRow = rows.find((r) => r.id === aw.winnerId);
            if (targetRow) targetRow.awards.push(`${aw.icon} ${aw.title}`);
        }

        const champId = t.champion ? t.champion.id : null;
        rows.sort((a, b) => {
            if (a.id === champId && b.id !== champId) return -1;
            if (b.id === champId && a.id !== champId) return 1;
            if (b.wins !== a.wins) return b.wins - a.wins;
            if (b.mvpIndex !== a.mvpIndex) return b.mvpIndex - a.mvpIndex;
            if (b.damageDealt !== a.damageDealt) return b.damageDealt - a.damageDealt;
            return a.seed - b.seed;
        });
        rows.forEach((r, idx) => { r.rank = idx + 1; });

        t.mvpAwards = awards;
        t.rankingRows = rows;
        return { mvpAwards: awards, rankingRows: rows };
    }

    function exportTournamentCSV() {
        const t = gameState.tournament;
        if (!t || (!t.active && !t.champion)) return "";
        computeTournamentMVPsAndRanking();
        const esc = (v) => {
            const s = String(v === null || v === undefined ? "" : v);
            return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        const headers = [
            "Rank", "Lutador", "Controle", "Raca", "Classe", "Seed",
            "Lutas", "Vitorias", "Derrotas", "IndiceMVP",
            "DanoMedio", "DanoRecebidoMin", "ScoreBloqueio",
            "DanoTotal", "DanoRecebido", "GuardaAbsorvida",
            "Parries", "Deflects", "PrecisaoPct", "MaxCombo",
            "TempoTotalSeg", "VitoriaMaisRapidaSeg", "MedalhasMVP"
        ];
        const lines = [headers.join(",")];
        for (const r of (t.rankingRows || [])) {
            lines.push([
                r.rank,
                esc(r.nome),
                r.isHuman ? "P1" : "CPU",
                esc(r.racaId),
                esc(r.classeId),
                r.seed,
                r.matchesPlayed,
                r.wins,
                r.losses,
                r.mvpIndex,
                r.avgDamageDealt,
                r.dmgTakenPerMin,
                r.guardScore,
                r.damageDealt,
                r.damageTaken,
                r.guardAbsorbed,
                r.parries,
                r.deflects,
                r.accuracyPct,
                r.maxCombo,
                r.totalTimeSec,
                r.fastestWinSec !== null ? r.fastestWinSec : "",
                esc((r.awards || []).join(" | "))
            ].join(","));
        }
        return lines.join("\n");
    }

    function aggregateTeamFighterStats(fighters) {
        const agg = createEmptyStats();
        if (!Array.isArray(fighters)) return agg;
        for (const f of fighters) {
            if (!f || !f.stats) continue;
            const s = f.stats;
            agg.danoTotal += s.danoTotal || 0;
            agg.danoRecebido += s.danoRecebido || 0;
            agg.danoAbsorvidoGuarda += s.danoAbsorvidoGuarda || 0;
            agg.parries += s.parries || 0;
            agg.deflects += s.deflects || 0;
            agg.golpesTentados += s.golpesTentados || 0;
            agg.golpesAcertados += s.golpesAcertados || 0;
            agg.golpesBloqueados += s.golpesBloqueados || 0;
            agg.maiorCombo = Math.max(agg.maiorCombo || 0, s.maiorCombo || 0);
        }
        return agg;
    }

    function applyTournamentMatchResult(match, winnerSlot, reason = "KO", duration = 0, hpPctA = 0, hpPctB = 0, customStats = null) {
        const t = gameState.tournament;
        if (!t || !match || match.winner) return;

        const winner = winnerSlot === 2 ? match.b : match.a;
        const loser = winnerSlot === 2 ? match.a : match.b;
        match.winner = winner;
        match.loser = loser;
        match.reason = reason;
        match.duration = Number((duration || 0).toFixed(1));
        match.scoreText = reason === "SIM"
            ? "Simulado"
            : (reason === "SHENLONG_7_ESFERAS"
                ? "Shenlong (7★)"
                : (reason === "TIME_OVER" ? `Tempo (${Math.round(hpPctA)}% x ${Math.round(hpPctB)}%)` : "K.O."));

        const isTeamMatch = Boolean(t.format === "TORNEIO_PODER_2V2" && gameState.team2v2 && gameState.team2v2.active);
        const statsA = (customStats && customStats.a)
            ? customStats.a
            : (isTeamMatch ? aggregateTeamFighterStats(gameState.team2v2.p1Fighters) : (gameState.player && gameState.player.stats ? gameState.player.stats : null));
        const statsB = (customStats && customStats.b)
            ? customStats.b
            : (isTeamMatch ? aggregateTeamFighterStats(gameState.team2v2.p2Fighters) : (gameState.enemy && gameState.enemy.stats ? gameState.enemy.stats : null));
        recordTournamentMatchStats(t, match, winnerSlot, duration, statsA, statsB);

        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            const hasStats = Boolean(statsA || statsB);
            const dA = Math.round(Number(statsA && statsA.danoTotal) || 0);
            const tA = Math.round(Number(statsA && statsA.danoRecebido) || 0);
            const dB = Math.round(Number(statsB && statsB.danoTotal) || 0);
            const tB = Math.round(Number(statsB && statsB.danoRecebido) || 0);
            match.damageDealtA = dA;
            match.damageTakenA = tA;
            match.damageDealtB = dB;
            match.damageTakenB = tB;
            match.hpBalanceA = hasStats ? (dA - tA) : Math.round((hpPctA || 0) - (hpPctB || 0));
            match.hpBalanceB = hasStats ? (dB - tB) : Math.round((hpPctB || 0) - (hpPctA || 0));

            recomputeTournamentGroupStandings(t);
            if (areAllGroupMatchesFinished(t)) {
                finalizeOutroMundoGroupStage(t);
            } else {
                advanceTournamentPointerToPending();
            }
            return;
        }

        if (loser && loser.isHuman) {
            t.eliminatedPlayer = true;
        }

        if (t.format === "JOGOS_CELL") {
            const gauntlet = t.rounds[0] || [];
            if (match.matchIndex < gauntlet.length - 1) {
                gauntlet[match.matchIndex + 1].a = winner;
                if (t.gauntletRole === "CAMPEAO" && winner === match.a) {
                    const endHpFrac = clamp((hpPctA || 0) / 100, 0.05, 1.0);
                    const endDefFrac = (customStats && typeof customStats.defPctA === "number")
                        ? clamp(customStats.defPctA, 0.10, 1.0)
                        : ((gameState.player && gameState.player.defesaMax > 0)
                            ? clamp(gameState.player.defesa / gameState.player.defesaMax, 0.10, 1.0)
                            : 0.65);
                    t.championCarryHpPct = clamp(endHpFrac + 0.35, 0.35, 1.0);
                    t.championCarryDefPct = clamp(endDefFrac + 0.35, 0.35, 1.0);
                } else {
                    t.championCarryHpPct = 1.0;
                    t.championCarryDefPct = 1.0;
                }
            } else {
                t.champion = winner;
                computeTournamentMVPsAndRanking();
            }
        } else if (match.roundIndex < t.rounds.length - 1) {
            const nextRound = t.rounds[match.roundIndex + 1];
            const nextIdx = Math.floor(match.matchIndex / 2);
            const nextMatch = nextRound && nextRound[nextIdx];
            if (nextMatch) {
                if (match.matchIndex % 2 === 0) nextMatch.a = winner;
                else nextMatch.b = winner;
            }
        } else {
            t.champion = winner;
            computeTournamentMVPsAndRanking();
        }

        if (!t.champion) {
            const finishedRound = t.rounds[match.roundIndex] || [];
            const roundStillPending = finishedRound.some((rm) => rm && !rm.winner);
            if (!roundStillPending) {
                advanceTournamentPointerToPending();
            }
        }
    }

    function startTournamentMatch(matchObj = null) {
        const t = gameState.tournament;
        if (!t || !t.active) return false;
        const m = matchObj || advanceTournamentPointerToPending();
        if (!m || !m.a || !m.b) return false;
        if (matchObj && t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS" && Array.isArray(t.groupMatches)) {
            const gIdx = t.groupMatches.indexOf(m);
            if (gIdx >= 0) {
                t.roundIndex = 0;
                t.matchIndex = gIdx;
            }
        }

        if (t.format === "JOGOS_CELL") {
            gameState.arenaId = "jogos_cell";
        } else if (t.format === "TORNEIO_PODER_2V2") {
            gameState.arenaId = "torneio_poder";
        }
        if (t.format === "TORNEIO_ESFERAS") {
            gameState.dragonBallMode = true;
            gameState.dragonBallHpBars = 3;
        } else {
            gameState.dragonBallMode = false;
        }

        if (t.format === "TORNEIO_PODER_2V2" && gameState.team2v2) {
            const teamA = (m.a && Array.isArray(m.a.teamChars) && m.a.teamChars.length >= 2)
                ? m.a.teamChars.slice(0, 2)
                : [m.a.personagem || PERSONAGENS[0], PERSONAGENS[1] || PERSONAGENS[0]];
            const teamB = (m.b && Array.isArray(m.b.teamChars) && m.b.teamChars.length >= 2)
                ? m.b.teamChars.slice(0, 2)
                : [m.b.personagem || PERSONAGENS[4], PERSONAGENS[5] || PERSONAGENS[4]];
            gameState.team2v2.active = true;
            gameState.team2v2.subMode = isCurrentTournamentMatchCpuVsCpu() ? "CPU_VS_CPU" : "P1_VS_CPU";
            gameState.team2v2.p1Team = teamA;
            gameState.team2v2.p2Team = teamB;
        } else if (gameState.team2v2) {
            gameState.team2v2.active = false;
        }

        gameState.p1Config = {
            personagem: m.a.personagem || null,
            racaId: m.a.racaId,
            classeId: m.a.classeId,
            aiDificuldade: m.a.aiDificuldade || gameState.aiDificuldade || 2
        };
        gameState.p2Config = {
            personagem: m.b.personagem || null,
            racaId: m.b.racaId,
            classeId: m.b.classeId,
            aiDificuldade: m.b.aiDificuldade || gameState.aiDificuldade || 2
        };

        gameState.selectedMode = "TORNEIO";
        gameState.gameMode = "CONFRONTO";
        gameState.storySceneId = (t && t.format === "TORNEIO_OUTRO_MUNDO") ? "arena_outro_mundo" : null;
        gameState.screen = "LUTANDO";
        gameState.paused = false;
        if (typeof DA.stopNarration === "function") DA.stopNarration();
        resetMatch();
        if (!isCurrentTournamentMatchCpuVsCpu()) {
            gameState.simSpeed = 1;
        }

        if (t.format === "JOGOS_CELL") {
            if (t.gauntletRole === "DESAFIANTE" && m.isBossMatch && gameState.enemy) {
                gameState.enemy.hpBarsCount = 2;
                gameState.enemy.hpMax = gameState.enemy.hpBarSize * 2;
                gameState.enemy.maxHp = gameState.enemy.hpMax;
                gameState.enemy.hp = gameState.enemy.hpMax;
                gameState.enemy.hpTrail = gameState.enemy.hpMax;
                spawnBanner("CHEFE DA ARENA (2 BARRAS DE HP)!", "#f97316");
            } else if (t.gauntletRole === "CAMPEAO" && m.matchIndex > 0 && gameState.player) {
                const hpFrac = clamp(t.championCarryHpPct || 1.0, 0.35, 1.0);
                const defFrac = clamp(t.championCarryDefPct || 1.0, 0.35, 1.0);
                gameState.player.hp = Math.max(1, Math.round(gameState.player.hpMax * hpFrac));
                gameState.player.hpTrail = gameState.player.hp;
                gameState.player.defesa = Math.max(1, Math.round(gameState.player.defesaMax * defFrac));
                spawnFloatingText(
                    gameState.player.x,
                    gameState.player.y - 78,
                    `DEFESA DO TRONO: ${Math.round(hpFrac * 100)}% HP / ${Math.round(defFrac * 100)}% DEF`,
                    "#fde047",
                    13
                );
            }
        }

        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            spawnBanner(`GRUPO ${m.groupId || "A"} • RODADA ${m.roundInGroup || 1}/3!`, "#fde047");
        } else {
            const roundName = getTournamentRoundLabel(t.roundIndex, t);
            const roundTotal = (t.rounds[t.roundIndex] || []).length || 1;
            spawnBanner(`${roundName} • LUTA ${t.matchIndex + 1}/${roundTotal}!`, "#fde047");
        }
        notifyUIChange();
        return true;
    }

    function simulateCpuMatch(m) {
        if (!m || !m.a || !m.b || m.winner) return null;
        if (m.a.isHuman || m.b.isHuman) return null;

        const t = gameState.tournament || {};
        const getEntrantPowerAndHp = (ent, isBoss = false) => {
            if (ent && ent.isTeam2v2 && Array.isArray(ent.teamChars)) {
                let score = 0;
                let hpMax = 0;
                ent.teamChars.forEach((ch, idx) => {
                    const rId = (ent.teamRacaIds && ent.teamRacaIds[idx]) || (ch ? ch.racaId : "saiyajin");
                    const cId = (ent.teamClasseIds && ent.teamClasseIds[idx]) || (ch ? ch.classeId : "guerreiro");
                    const r = RACAS[rId] || RACAS.saiyajin;
                    const c = CLASSES[cId] || CLASSES.guerreiro;
                    score += (r.vidaMax * c.hp) + (r.defesaMax * c.def * 0.45);
                    hpMax += Math.round(r.vidaMax * c.hp);
                });
                return {
                    score: score + Math.random() * 90,
                    hpMax,
                    cls: CLASSES[ent.classeId] || CLASSES.guerreiro
                };
            }
            const raca = RACAS[ent.racaId] || RACAS.saiyajin;
            const cls = CLASSES[ent.classeId] || CLASSES.guerreiro;
            const bossBonus = isBoss ? 140 : 0;
            return {
                score: (raca.vidaMax * cls.hp) + (raca.defesaMax * cls.def * 0.45) + bossBonus + Math.random() * 65,
                hpMax: Math.round(raca.vidaMax * cls.hp * (t.format === "TORNEIO_ESFERAS" ? 3 : 1)),
                cls
            };
        };

        const infoA = getEntrantPowerAndHp(m.a, false);
        const infoB = getEntrantPowerAndHp(m.b, Boolean(t.format === "JOGOS_CELL" && t.gauntletRole === "DESAFIANTE" && m.isBossMatch));
        const winnerSlot = infoA.score >= infoB.score ? 1 : 2;
        const simDur = Number((18 + Math.random() * 44).toFixed(1));

        const hpMaxA = infoA.hpMax;
        const hpMaxB = infoB.hpMax;
        const clsA = infoA.cls;
        const clsB = infoB.cls;

        const winRemainFrac = 0.25 + Math.random() * 0.55;
        const dmgToA = winnerSlot === 1 ? Math.round(hpMaxA * (1 - winRemainFrac)) : hpMaxA;
        const dmgToB = winnerSlot === 2 ? Math.round(hpMaxB * (1 - winRemainFrac)) : hpMaxB;

        const mkSimStats = (ent, cls, dealt, taken, won) => {
            const teamMult = ent && ent.isTeam2v2 ? 1.5 : 1.0;
            const hitsLanded = Math.round((10 + Math.floor(Math.random() * 18) + (won ? 4 : 0)) * teamMult);
            const hitsAttempted = hitsLanded + 4 + Math.floor(Math.random() * 12);
            const guardFactor = cls.id === "tatico" ? 1.45 : (cls.id === "juggernaut" ? 1.20 : 0.85);
            const parries = Math.floor(Math.random() * (cls.id === "tatico" ? 4 : 2.2) * teamMult);
            const deflects = Math.floor(Math.random() * 2.2 * teamMult);
            const guardAbsorbed = Math.round((25 + Math.random() * 55) * guardFactor * teamMult);
            const maxCombo = 3 + Math.floor(Math.random() * (won ? 8 : 5));
            return {
                danoTotal: dealt,
                danoRecebido: taken,
                danoAbsorvidoGuarda: guardAbsorbed,
                parries,
                deflects,
                golpesTentados: hitsAttempted,
                golpesAcertados: Math.max(1, Math.round(hitsLanded * 0.78)),
                golpesBloqueados: Math.max(0, hitsLanded - Math.round(hitsLanded * 0.78)),
                maiorCombo: maxCombo
            };
        };

        const statsA = mkSimStats(m.a, clsA, dmgToB, dmgToA, winnerSlot === 1);
        const statsB = mkSimStats(m.b, clsB, dmgToA, dmgToB, winnerSlot === 2);
        const hpPctA = winnerSlot === 1 ? Math.round(winRemainFrac * 100) : 0;
        const hpPctB = winnerSlot === 2 ? Math.round(winRemainFrac * 100) : 0;

        applyTournamentMatchResult(m, winnerSlot, "SIM", simDur, hpPctA, hpPctB, {
            a: statsA,
            b: statsB,
            defPctA: 0.45 + Math.random() * 0.35
        });
        return m;
    }

    function simulateNextCpuTournamentMatch() {
        const t = gameState.tournament;
        if (!t || !t.active || t.champion) return null;
        const m = advanceTournamentPointerToPending();
        if (!m || !m.a || !m.b) return null;
        if (m.a.isHuman || m.b.isHuman) return null;

        simulateCpuMatch(m);
        advanceTournamentPointerToPending();
        notifyUIChange();
        return m;
    }

    function simulateCurrentTournamentGroupRound() {
        const t = gameState.tournament;
        if (!t || !t.active || t.champion || t.format !== "TORNEIO_OUTRO_MUNDO" || t.stage !== "GRUPOS") {
            return 0;
        }

        let simulatedCount = 0;
        const list = Array.isArray(t.groupMatches) ? t.groupMatches.slice() : [];
        for (let i = 0; i < list.length; i++) {
            const m = list[i];
            if (!m || m.winner || !m.a || !m.b) continue;
            if (m.a.isHuman || m.b.isHuman) continue;
            if (simulateCpuMatch(m)) simulatedCount += 1;
        }

        recomputeTournamentGroupStandings(t);
        if (t.stage === "GRUPOS" && areAllGroupMatchesFinished(t)) {
            finalizeOutroMundoGroupStage(t);
        }
        advanceTournamentPointerToPending();
        notifyUIChange();
        return simulatedCount;
    }

    function simulateCurrentTournamentRound() {
        const t = gameState.tournament;
        if (!t || !t.active || t.champion) return 0;
        if (t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS") {
            return simulateCurrentTournamentGroupRound();
        }
        if (!Array.isArray(t.rounds)) return 0;

        let simulatedCount = 0;
        if (t.format === "JOGOS_CELL") {
            const gauntlet = t.rounds[0] || [];
            for (let i = 0; i < gauntlet.length; i++) {
                const m = gauntlet[i];
                if (!m || m.winner) continue;
                if (!m.a || !m.b || m.a.isHuman || m.b.isHuman) break;
                if (simulateCpuMatch(m)) simulatedCount += 1;
            }
        } else {
            let curRoundIdx = clamp(t.roundIndex || 0, 0, t.rounds.length - 1);
            const curHasPlayable = (t.rounds[curRoundIdx] || []).some((m) => m && !m.winner && m.a && m.b);
            if (!curHasPlayable) {
                advanceTournamentPointerToPending();
                curRoundIdx = clamp(t.roundIndex || 0, 0, t.rounds.length - 1);
            }
            const curRound = t.rounds[curRoundIdx] || [];
            for (let i = 0; i < curRound.length; i++) {
                const m = curRound[i];
                if (!m || m.winner || !m.a || !m.b) continue;
                if (m.a.isHuman || m.b.isHuman) continue;
                if (simulateCpuMatch(m)) simulatedCount += 1;
            }
        }

        const nextPending = advanceTournamentPointerToPending();
        if (nextPending && t.format !== "JOGOS_CELL" && t.format !== "TORNEIO_OUTRO_MUNDO") {
            if (t.size === 16) {
                if (nextPending.roundIndex <= 1) {
                    const half = (t.rounds[nextPending.roundIndex].length || 2) / 2;
                    t.activeBlockPage = nextPending.matchIndex < half ? 0 : 1;
                } else {
                    t.activeBlockPage = 2;
                }
            } else if (t.size === 32) {
                if (nextPending.roundIndex <= 2) {
                    const quarter = Math.max(1, (t.rounds[nextPending.roundIndex].length || 4) / 4);
                    t.activeBlockPage = Math.min(3, Math.floor(nextPending.matchIndex / quarter));
                } else {
                    t.activeBlockPage = 4;
                }
            }
        }

        notifyUIChange();
        return simulatedCount;
    }

    function restoreStorySavedDbConfig() {
        if (gameState.story && gameState.story.savedDbConfig) {
            const saved = gameState.story.savedDbConfig;
            gameState.dbRuleEra = saved.dbRuleEra || "PADRAO";
            gameState.dbEndMode = saved.dbEndMode || "DESEJOS";
            gameState.dragonBallHpBars = saved.dragonBallHpBars || 3;
            gameState.story.savedDbConfig = null;
        }
    }

    function startMatchFromSelection() {
        if (!gameState.viewport || !(gameState.viewport.width > 0) || !(gameState.viewport.height > 0)) {
            safeResizeCanvas();
        }
        if (!gameState.scenery || !Array.isArray(gameState.scenery.clouds) || gameState.scenery.clouds.length === 0) {
            generateScenery();
        }

        if (gameState.selectedMode === "TORNEIO") {
            gameState.placar = { vitorias: 0, derrotas: 0 };
            const t = gameState.tournament;
            const hasActiveReady = t && t.active && !t.champion && getCurrentTournamentMatch();
            if (!hasActiveReady) {
                initTournamentBracket(t ? t.subMode : "P1_VS_CPU");
            }
            startTournamentMatch();
            return;
        }

        if (gameState.tournament) {
            gameState.tournament.active = false;
        }
        if (gameState.team2v2) {
            gameState.team2v2.active = false;
        }
        if (gameState.story) {
            gameState.story.active = false;
            gameState.story.dialogueActive = false;
            restoreStorySavedDbConfig();
        }
        gameState.storySceneId = null;
        gameState.gameMode = gameState.selectedMode === "TREINO" ? "TREINO" : "CONFRONTO";
        if (gameState.p2Config && gameState.p2Config.aiDificuldade) {
            gameState.aiDificuldade = gameState.p2Config.aiDificuldade;
        }
        gameState.screen = "LUTANDO";
        gameState.paused = false;
        if (typeof DA.stopNarration === "function") DA.stopNarration();
        resetMatch();
    }

    function setSimSpeed(speed) {
        const allowed = [1, 2, 4];
        gameState.simSpeed = allowed.includes(Number(speed)) ? Number(speed) : 1;
        if (gameState.simSpeed > 1 && typeof DA.stopVoice === "function") {
            DA.stopVoice();
        }
        notifyUIChange();
    }

    function cycleSimSpeed() {
        const order = [1, 2, 4];
        const curIdx = order.indexOf(gameState.simSpeed || 1);
        const next = order[(curIdx + 1) % order.length];
        setSimSpeed(next);
        if (gameState.player) {
            spawnFloatingText(gameState.player.x, gameState.player.y - 90, `VELOCIDADE: ${next}x`, "#fde047", 15);
        }
    }

    function returnToMenu() {
        clearAllInputs();
        gameState.screen = "MENU";
        if (gameState.tournament) gameState.tournament.active = false;
        if (gameState.team2v2) {
            gameState.team2v2.active = false;
            gameState.team2v2.activeAssist = null;
        }
        if (gameState.story) {
            gameState.story.active = false;
            gameState.story.dialogueActive = false;
            restoreStorySavedDbConfig();
        }
        gameState.storySceneId = null;
        gameState.dragonBallMode = false;
        gameState.simSpeed = 1;
        gameState.paused = false;
        const wasOnline = Boolean(gameState.onlineMode);
        gameState.onlineMode = null;
        gameState.onlineDisconnectNotice = null;
        if (wasOnline) {
            gameState.hpBarsOverride = null;
            gameState.matchTimerManual = false;
        }
        gameState.matchOver = false;
        if (DA.net && DA.net.status !== "offline") {
            DA.net.disconnect();
        }
        gameState.beamClash = null;
        gameState.koTimer = 0;
        gameState.koMenuReady = false;
        clearMicroCinematic();
        if (typeof DA.stopNarration === "function") DA.stopNarration();
        if (typeof DA.playBgm === "function") DA.playBgm("menu");
        notifyUIChange();
    }

    function returnToSelection() {
        clearAllInputs();
        gameState.screen = "SELECAO";
        if (gameState.tournament) gameState.tournament.active = false;
        if (gameState.team2v2) {
            gameState.team2v2.active = false;
            gameState.team2v2.activeAssist = null;
        }
        if (gameState.story) {
            gameState.story.active = false;
            gameState.story.dialogueActive = false;
            restoreStorySavedDbConfig();
        }
        gameState.storySceneId = null;
        gameState.dragonBallMode = false;
        gameState.simSpeed = 1;
        gameState.paused = false;
        gameState.onlineDisconnectNotice = null;
        gameState.matchOver = false;
        gameState.beamClash = null;
        gameState.koTimer = 0;
        gameState.koMenuReady = false;
        clearMicroCinematic();
        if (typeof DA.stopNarration === "function") DA.stopNarration();
        if (typeof DA.playBgm === "function") DA.playBgm("menu");
        notifyUIChange();
    }

    function togglePause() {
        if (gameState.screen !== "LUTANDO" || gameState.matchOver) return;
        gameState.paused = !gameState.paused;
        if (gameState.paused) clearAllInputs();
        notifyUIChange();
    }

    function toggleGameMode() {
        const nextIsConfronto = gameState.gameMode === "TREINO";
        gameState.gameMode = nextIsConfronto ? "CONFRONTO" : "TREINO";
        gameState.selectedMode = nextIsConfronto ? "P1_VS_CPU" : "TREINO";
        gameState.simSpeed = 1;
        resetMatch();
        spawnBanner(nextIsConfronto ? "MODO CONFRONTO!" : "MODO TREINO!", nextIsConfronto ? "#f97316" : "#38bdf8");
        spawnFloatingText(
            gameState.player.x,
            gameState.player.y - 78,
            nextIsConfronto ? "MODO: CONFRONTO" : "MODO: TREINO",
            nextIsConfronto ? "#fb923c" : "#7dd3fc",
            16
        );
    }

    function setAIDifficulty(level) {
        const clamped = clamp(Math.round(level), 1, 3);
        gameState.aiDificuldade = clamped;
        if (gameState.p2Config) gameState.p2Config.aiDificuldade = clamped;
        const labels = { 1: "FÁCIL", 2: "MÉDIO", 3: "DIFÍCIL" };
        const colors = { 1: "#4ade80", 2: "#fde047", 3: "#ef4444" };
        const e = gameState.enemy;
        if (e) {
            spawnFloatingText(e.x, e.y - 76, `IA: ${labels[clamped]} (${clamped})`, colors[clamped], 15);
        }
    }

    function randomizeEnemyLoadout() {
        const e = gameState.enemy;
        if (!e) return;

        const racaKeys = Object.keys(RACAS);
        const classKeys = Object.keys(CLASSES);

        let chosenRacaKey = racaKeys[Math.floor(Math.random() * racaKeys.length)];
        if (racaKeys.length > 1 && chosenRacaKey === e.raca.id) {
            const others = racaKeys.filter((k) => k !== e.raca.id);
            chosenRacaKey = others[Math.floor(Math.random() * others.length)];
        }

        const chosenClassKey = classKeys[Math.floor(Math.random() * classKeys.length)];
        const nextRaca = RACAS[chosenRacaKey];
        const nextClasse = CLASSES[chosenClassKey];
        const defaultSkills = DEFAULT_SKILLS_BY_RACE[nextRaca.id] || DEFAULT_SKILLS_BY_RACE.saiyajin;

        e.raca = nextRaca;
        e.classe = nextClasse;
        e.baseClasse = nextClasse;
        e.baseCorCabelo = nextRaca.corCabelo;
        e.baseCorAura = nextRaca.corAura;
        e.baseCorPele = nextRaca.corPele;
        e.personagem = null;
        e.formaIndex = 0;
        e.formaNome = "BASE";
        e.escalaVisual = 1.0;
        e.escalaFisica = 1.0;
        e.colosso = false;
        e.radius = 34;
        e.silhueta = "padrao";
        e.baseSilhueta = "padrao";
        e.estiloVisual = nextRaca.id;
        e.modificadores = [];
        e.kiDrainPerSec = 0;
        e.hpDrainPerSec = 0;
        e.oMenuOpen = false;
        e.oHoldTime = 0;
        e.artificialMoonTimer = 0;
        e.especialIdOverride = null;
        e.ultimateIdOverride = null;
        e.pontoFracoCortanteCostas = false;
        e.temRaiosAura = false;
        e.auraKaioken = false;
        e.marcaMajin = false;
        e.baseMarcaMajin = false;
        e.cabeloLongo = false;
        e.visualCapaBranca = false;
        e.visualColeteFusao = false;
        e.visualGiGohan = false;
        e.antenaLonga = false;
        e.formaDanoMult = 1.0;
        e.formaVelMult = 1.0;
        e.formaVelComboMult = 1.0;
        e.formaKnockbackRecebidoMult = 1.0;
        e.formaDanoRecebidoMult = 1.0;
        e.esquivaInstintivaForma = false;
        e.autoDodgeKiCost = null;
        e.formaAutoDodgeCooldown = null;
        e.formaTeleporteCustoMult = 1.0;
        e.formaKiRegenMult = 1.0;
        e.formaGuardaMult = 1.0;
        e.formaAlcanceMult = 1.0;
        e.regenDelayOverride = null;
        e.zenkaiTier = 0;
        e.tempoSemDano = 0;
        e.regenMajinUsado = 0;
        e.majinRegenAtiva = false;
        e.regenNamekUsado = false;
        e.sobrevivenciaImperialUsada = false;
        e.duelistaTpStrikeTimer = 0;
        e.taticoParryBuffTimer = 0;
        e.picoAscensaoTimer = 0;
        e.picoAscensaoDanoMult = 1.0;
        e.corrupcaoTimer = 0;
        e.corrupcaoRegenMult = 1.0;
        e.petrificadoTimer = 0;
        e.cegadoTimer = 0;
        e.focoTerceiroOlhoTimer = 0;
        e.janembaBlocosBuffTimer = 0;
        e.janembaBlocosDanoMult = 1.15;
        e.erosaoHakaiTimer = 0;
        e.corpoImortalTimer = 0;
        e.instintoDestruidorTimer = 0;
        e.auraAnulaProjK = false;
        e.serenidadeCuraUsada = false;
        e.autoDodgeCooldown = 0;
        e.lentidaoTemporalTimer = 0;
        e.barreiraCelestial = false;
        e.sonicBarrierTimer = 0;
        e.metalRepairUsos = 0;
        e.formaDanoFisicoMult = 1.0;
        e.heavyComboCancel = false;
        e.beamComboCancel = false;
        e.salvoComboCancel = false;
        e.humorCombate = "NEUTRO";
        e.humorTimer = 0;
        e.squashTimer = 0;
        e.zanzokenCloneId = null;
        e.namekGrabArmTimer = 0;
        e.namekGrabStartX = 0;
        e.namekGrabStartY = 0;
        e.namekGrabEndX = 0;
        e.namekGrabEndY = 0;
        e.humanoTpStrikeTimer = 0;
        e.humanoParryStrikeTimer = 0;
        e.tremorWaveCooldown = 0;
        e.cooldownO = 0;
        e.cooldownOMax = getSkillOConfig(e).cooldown || 3.0;
        e.recursoOBuffTimer = 0;
        e.recursoODebuffTimer = 0;
        e.barreiraTimer = 0;
        e.recursoODanoMult = 1.0;
        e.recursoOFisicoMult = 1.0;
        e.recursoOGuardaMult = 1.0;
        e.recursoOVelMult = 1.0;
        e.recursoOKnockbackRecebidoMult = 1.0;
        e.recursoODebuffVelMult = 1.0;
        e.recursoOPendingDebuff = null;
        e.especialId = defaultSkills.especialId;
        e.ultimateId = defaultSkills.ultimateId;
        e.nome = nextRaca.nomeExibicao;

        if (gameState.p2Config) {
            gameState.p2Config.personagem = null;
            gameState.p2Config.racaId = nextRaca.id;
            gameState.p2Config.classeId = nextClasse.id;
        }

        e.hpBarSize = Math.max(1, Math.round(nextRaca.vidaMax * nextClasse.hp));
        e.hpBarsCount = gameState.dragonBallMode ? clamp(Number(e.hpBarsCount || gameState.dragonBallHpBars || 3), 3, 5) : DA.getMatchHpBars();
        e.hpMax = e.hpBarSize * e.hpBarsCount;
        e.maxHp = e.hpMax;
        e.hp = e.hpMax;
        e.hpTrail = e.hpMax;

        e.kiMax = nextRaca.kiMax;
        e.ki = e.kiMax;

        e.defesaMax = Math.round(nextRaca.defesaMax * nextClasse.def);
        e.defesa = e.defesaMax;
        e.defesaExausta = false;
        e.defesaDelayTimer = 0;
        e.guardHoldTime = 0;
        e.guardDecay = 0;
        e.guardDecayStacks = 0;

        e.elasticArm = null;
        e.grabTarget = null;
        e.grabPhase = 0;
        e.isSlamFalling = false;
        e.aiChargingKi = false;
        e.salvoRemaining = 0;
        e.salvoTimer = 0;
        e.salvoSkill = null;
        e.salvoTarget = null;
        e.estado = ESTADOS.LIVRE;

        spawnShockwave(e.x, e.y, 14, 92, nextRaca.corEnergia, 0.28);
        spawnImpactSparks(e.x, e.y, nextRaca.corEnergia, 18);
        spawnFloatingText(e.x, e.y - 76, `INIMIGO: ${nextRaca.tag} • ${nextClasse.nome}`, nextRaca.corEnergia, 15);
    }

    // --- ATALHOS DE TREINO [V] RAÇA E [C] CLASSE ---
    function cyclePlayerRace() {
        const p = gameState.player;
        if (!p) return;

        const racaKeys = Object.keys(RACAS);
        const curIdx = racaKeys.indexOf(p.raca.id);
        const nextRaca = RACAS[racaKeys[(curIdx + 1) % racaKeys.length]];
        const cls = getClasse(p);
        const defaultSkills = DEFAULT_SKILLS_BY_RACE[nextRaca.id] || DEFAULT_SKILLS_BY_RACE.saiyajin;

        const hpRatio = p.hpMax > 0 ? clamp(p.hp / p.hpMax, 0, 1) : 1;
        const kiRatio = p.kiMax > 0 ? clamp(p.ki / p.kiMax, 0, 1) : 1;
        const defRatio = p.defesaMax > 0 ? clamp(p.defesa / p.defesaMax, 0, 1) : 1;

        p.raca = nextRaca;
        p.baseCorCabelo = nextRaca.corCabelo;
        p.baseCorAura = nextRaca.corAura;
        p.baseCorPele = nextRaca.corPele;
        p.personagem = null;
        p.formaIndex = 0;
        p.formaNome = "BASE";
        p.escalaVisual = 1.0;
        p.escalaFisica = 1.0;
        p.colosso = false;
        p.radius = 34;
        p.silhueta = "padrao";
        p.baseSilhueta = "padrao";
        p.estiloVisual = nextRaca.id;
        p.modificadores = [];
        p.kiDrainPerSec = 0;
        p.hpDrainPerSec = 0;
        p.oMenuOpen = false;
        p.oHoldTime = 0;
        p.artificialMoonTimer = 0;
        p.especialIdOverride = null;
        p.ultimateIdOverride = null;
        p.pontoFracoCortanteCostas = false;
        p.temRaiosAura = false;
        p.auraKaioken = false;
        p.marcaMajin = false;
        p.baseMarcaMajin = false;
        p.cabeloLongo = false;
        p.visualCapaBranca = false;
        p.visualColeteFusao = false;
        p.visualGiGohan = false;
        p.antenaLonga = false;
        p.formaDanoMult = 1.0;
        p.formaVelMult = 1.0;
        p.formaVelComboMult = 1.0;
        p.formaKnockbackRecebidoMult = 1.0;
        p.formaDanoRecebidoMult = 1.0;
        p.esquivaInstintivaForma = false;
        p.autoDodgeKiCost = null;
        p.formaAutoDodgeCooldown = null;
        p.formaTeleporteCustoMult = 1.0;
        p.formaKiRegenMult = 1.0;
        p.formaGuardaMult = 1.0;
        p.formaAlcanceMult = 1.0;
        p.regenDelayOverride = null;
        p.zenkaiTier = 0;
        p.tempoSemDano = 0;
        p.regenMajinUsado = 0;
        p.majinRegenAtiva = false;
        p.regenNamekUsado = false;
        p.sobrevivenciaImperialUsada = false;
        p.duelistaTpStrikeTimer = 0;
        p.taticoParryBuffTimer = 0;
        p.picoAscensaoTimer = 0;
        p.picoAscensaoDanoMult = 1.0;
        p.corrupcaoTimer = 0;
        p.corrupcaoRegenMult = 1.0;
        p.petrificadoTimer = 0;
        p.cegadoTimer = 0;
        p.focoTerceiroOlhoTimer = 0;
        p.janembaBlocosBuffTimer = 0;
        p.janembaBlocosDanoMult = 1.15;
        p.erosaoHakaiTimer = 0;
        p.corpoImortalTimer = 0;
        p.instintoDestruidorTimer = 0;
        p.auraAnulaProjK = false;
        p.serenidadeCuraUsada = false;
        p.autoDodgeCooldown = 0;
        p.guardHoldTime = 0;
        p.guardDecay = 0;
        p.guardDecayStacks = 0;
        p.lentidaoTemporalTimer = 0;
        p.barreiraCelestial = false;
        p.sonicBarrierTimer = 0;
        p.metalRepairUsos = 0;
        p.formaDanoFisicoMult = 1.0;
        p.heavyComboCancel = false;
        p.beamComboCancel = false;
        p.salvoComboCancel = false;
        p.humorCombate = "NEUTRO";
        p.humorTimer = 0;
        p.squashTimer = 0;
        p.zanzokenCloneId = null;
        p.namekGrabArmTimer = 0;
        p.namekGrabStartX = 0;
        p.namekGrabStartY = 0;
        p.namekGrabEndX = 0;
        p.namekGrabEndY = 0;
        p.humanoTpStrikeTimer = 0;
        p.humanoParryStrikeTimer = 0;
        p.tremorWaveCooldown = 0;
        p.cooldownO = 0;
        p.cooldownOMax = getSkillOConfig(p).cooldown || 3.0;
        p.especialId = defaultSkills.especialId;
        p.ultimateId = defaultSkills.ultimateId;
        p.nome = nextRaca.nomeExibicao;

        if (gameState.p1Config) {
            gameState.p1Config.personagem = null;
            gameState.p1Config.racaId = nextRaca.id;
        }

        p.hpBarSize = Math.max(1, Math.round(nextRaca.vidaMax * cls.hp));
        p.hpBarsCount = gameState.dragonBallMode ? clamp(Number(p.hpBarsCount || gameState.dragonBallHpBars || 3), 3, 5) : DA.getMatchHpBars();
        p.hpMax = p.hpBarSize * p.hpBarsCount;
        p.maxHp = p.hpMax;
        p.hp = Math.max(1, Math.round(p.hpMax * hpRatio));
        p.hpTrail = p.hp;

        p.kiMax = nextRaca.kiMax;
        p.ki = Math.round(p.kiMax * kiRatio);

        p.defesaMax = Math.round(nextRaca.defesaMax * cls.def);
        p.defesa = Math.round(p.defesaMax * defRatio);
        if (p.defesa >= nextRaca.defesaExaustaoMin) p.defesaExausta = false;

        if (p.estado === ESTADOS.ATACANDO_K_ELASTICO) {
            p.elasticArm = null;
            p.estado = ESTADOS.LIVRE;
        }
        p.salvoRemaining = 0;
        p.salvoTimer = 0;
        p.salvoSkill = null;
        p.salvoTarget = null;

        spawnShockwave(p.x, p.y, 12, 78, nextRaca.corAura, 0.26);
        spawnFloatingText(p.x, p.y - 72, `RAÇA: ${nextRaca.tag}`, nextRaca.corEnergia, 16);
    }

    function cyclePlayerClass() {
        const p = gameState.player;
        if (!p) return;

        const curId = getClasse(p).id;
        const curIdx = CLASS_CYCLE_ORDER.indexOf(curId);
        const nextKey = CLASS_CYCLE_ORDER[(curIdx + 1) % CLASS_CYCLE_ORDER.length];
        const nextClasse = CLASSES[nextKey] || CLASSES.guerreiro;

        const hpRatio = p.hpMax > 0 ? clamp(p.hp / p.hpMax, 0, 1) : 1;
        const defRatio = p.defesaMax > 0 ? clamp(p.defesa / p.defesaMax, 0, 1) : 1;

        p.classe = nextClasse;
        p.baseClasse = nextClasse;
        if (gameState.p1Config) {
            gameState.p1Config.classeId = nextClasse.id;
        }

        p.hpBarSize = Math.max(1, Math.round(p.raca.vidaMax * nextClasse.hp));
        p.hpBarsCount = gameState.dragonBallMode ? clamp(Number(p.hpBarsCount || gameState.dragonBallHpBars || 3), 3, 5) : DA.getMatchHpBars();
        p.hpMax = p.hpBarSize * p.hpBarsCount;
        p.maxHp = p.hpMax;
        p.hp = Math.max(1, Math.round(p.hpMax * hpRatio));
        p.hpTrail = p.hp;

        p.defesaMax = Math.round(p.raca.defesaMax * nextClasse.def);
        p.defesa = Math.round(p.defesaMax * defRatio);
        if (p.defesa >= p.raca.defesaExaustaoMin) p.defesaExausta = false;

        spawnShockwave(p.x, p.y, 12, 78, "#fde047", 0.26);
        spawnFloatingText(p.x, p.y - 72, `CLASSE: ${nextClasse.nome}`, "#fde047", 16);
    }

    function onFighterActionPress(slot, action) {
        if (gameState.screen !== "LUTANDO" || gameState.paused || gameState.matchOver) return;
        if (gameState.story && gameState.story.active && gameState.story.dialogueActive) return;
        if (gameState.dragonBallMode && gameState.dbWishState && gameState.dbWishState.active) {
            const humanVoter = getHumanFighterBySlot(slot);
            const voterTeam = humanVoter ? (humanVoter.team || (humanVoter === gameState.enemy ? "B" : "A")) : null;
            if (humanVoter && isFighterHumanControlled(humanVoter) && voterTeam === gameState.dbWishState.team) {
                if (action === "j") executeDragonWish("VIDA");
                else if (action === "k") executeDragonWish("PODER");
                else if (action === "u") executeDragonWish("GOLPE");
            }
            return;
        }
        const p = getHumanFighterBySlot(slot);
        if (!p || p.knockedOut || p.estado === ESTADOS.KO || p.fusionSequenceLock || !isFighterHumanControlled(p)) return;
        const opp = getOpponent(p);
        const ctrl = inputControllers[slot === 2 ? 2 : 1];
        const hudObj = slot === 2 ? gameState.comboHUDP2 : gameState.comboHUD;

        if (gameState.beamClash) {
            if (action === "j" || action === "i") {
                pushBeamClash(p);
            }
            return;
        }

        // v16.2a: durante a Disputa de Força, J/K/U somam pontos e o resto fica travado
        if (isInPowerClash(p)) {
            if (action === "j" || action === "k" || action === "u") pushPowerClash(p);
            return;
        }

        if (p.estado === ESTADOS.CAINDO_ARREMESSO && (action === "l" || action === "chargeKi")) {
            attemptAirRecovery(p);
            return;
        }

        if (p.fusionMenuOpen && (action === "j" || action === "k")) {
            p.fusionMenuOpen = false;
            p.fusionMenuOptions = [];
            p.fusionMenuTimer = 0;
            startTeamFusion(p, action === "j" ? "METAMORU" : "POTARA");
            return;
        }

        if (p.oMenuOpen && (action === "j" || action === "k" || action === "u" || action === "l")) {
            p.oMenuOpen = false;
            p.oHoldTime = 0;
            ctrl.oBranchUsed = true;
            triggerSkillO(p, opp, { branchKey: action });
            return;
        }

        switch (action) {
            case "defend":
                if (p.defesaExausta) {
                    triggerExhaustedDefenseWarning(p);
                } else if (!isActionLocked(p) && p.estado !== ESTADOS.CARREGANDO_GENKI &&
                    p.estado !== ESTADOS.PREPARANDO_I && p.estado !== ESTADOS.DISPARANDO_BEAM) {
                    if (p.parryCooldown <= 0) {
                        p.parryTimer = getParryWindow(p);
                        p.parryCooldown = getParryCooldown(p);
                        spawnShockwave(p.x + p.facing * 26, p.y + p.floatOffsetY, 12, 58, "#fde047", 0.16);
                    }
                }
                break;
            case "l":
                if ((p.estado === ESTADOS.HITSTUN || (p.hitstunTimer || 0) > 0) && attemptComboBreaker(p, opp)) {
                    break;
                }
                if (!ctrl.lPressed) {
                    ctrl.lPressed = true;
                    ctrl.lHoldTime = 0;
                    ctrl.lDashActivated = false;
                }
                break;
            case "u":
                if (p.estado === ESTADOS.ATACANDO_J && (p.comboPasso === 3 || p.comboPasso === 4)) {
                    const uCost = getKiCost(p, CONFIG.HEAVY_U.COST);
                    if (p.cooldownU > 0) {
                        p.cooldownUFlash = 0.4;
                        spawnFloatingText(p.x, p.y - 58, `[${getFighterKeyLabel(p, "heavy", "U")}] RECARREGANDO (${p.cooldownU.toFixed(1)}s)`, "#fbbf24", 12);
                    } else if (p.ki < uCost) {
                        triggerInsufficientKi(p, uCost);
                    } else {
                        p.attackTimer = 0;
                        p.comboPasso = 0;
                        p.comboWindowTimer = 0;
                        p.heavyChargeRatio = 0.35;
                        if (hudObj) hudObj.timer = Math.max(hudObj.timer, CONFIG.COMBO.COMBO_HUD_TIMEOUT);
                        spawnFloatingText(p.x, p.y - 70, "COMBO CANCEL!", "#fde047", 15);
                        releaseHeavySpinAttack(p, opp, getDirectionalInput(slot), true);
                    }
                    break;
                }
                if (!ctrl.uPressed) {
                    if (p.cooldownU > 0) {
                        p.cooldownUFlash = 0.4;
                        spawnFloatingText(p.x, p.y - 58, `[${getFighterKeyLabel(p, "heavy", "U")}] RECARREGANDO (${p.cooldownU.toFixed(1)}s)`, "#fbbf24", 12);
                    } else {
                        ctrl.uPressed = true;
                        ctrl.uHoldTime = 0;
                        ctrl.uChargeActivated = false;
                    }
                }
                break;
            case "i":
                if (p.estado === ESTADOS.ATACANDO_J && (p.comboPasso === 3 || p.comboPasso === 4)) {
                    const espSkill = getEspecialSkill(p);
                    const beamCost = getKiCost(p, espSkill.custoKi);
                    if (p.cooldownI > 0) {
                        p.cooldownIFlash = 0.4;
                        spawnFloatingText(p.x, p.y - 58, `[${getFighterKeyLabel(p, "special", "I")}] RECARREGANDO (${p.cooldownI.toFixed(1)}s)`, espSkill.corAura, 12);
                    } else if (p.ki < beamCost) {
                        triggerInsufficientKi(p, beamCost);
                    } else {
                        p.attackTimer = 0;
                        p.comboPasso = 0;
                        p.comboWindowTimer = 0;
                        if (hudObj) hudObj.timer = Math.max(hudObj.timer, CONFIG.COMBO.COMBO_HUD_TIMEOUT);
                        spawnFloatingText(p.x, p.y - 70, "COMBO CANCEL!", "#fde047", 15);
                        startKamehameha(p, opp, true);
                    }
                    break;
                }
                if (!ctrl.iPressed) {
                    if (p.cooldownI > 0) {
                        p.cooldownIFlash = 0.4;
                        spawnFloatingText(p.x, p.y - 58, `[${getFighterKeyLabel(p, "special", "I")}] RECARREGANDO (${p.cooldownI.toFixed(1)}s)`, "#38bdf8", 12);
                    } else {
                        ctrl.iPressed = true;
                        ctrl.iHoldTime = 0;
                        ctrl.iChargeActivated = false;
                    }
                }
                break;
            case "j":
                queueMeleeAttack(p, opp, getDirectionalInput(slot));
                break;
            case "k":
                triggerSkillK(p, opp, getDirectionalInput(slot));
                break;
            case "o": {
                const cfgO = getSkillOConfig(p);
                const hasFusionPartner = Boolean(typeof DA.getFusionPartner === "function" && DA.getFusionPartner(p));
                if ((cfgO && (cfgO.tipo === "transformacao" || cfgO.tipo === "transformacao_ramificada" || cfgO.suportaHoldO)) || hasFusionPartner) {
                    if (!ctrl.oPressed) {
                        ctrl.oPressed = true;
                        ctrl.oHoldTime = 0;
                        ctrl.oBranchUsed = false;
                        ctrl.oSkipTriggered = false;
                        ctrl.oFusionUsed = false;
                        p.oHoldTime = 0;
                    }
                } else {
                    triggerSkillO(p, opp);
                }
                break;
            }
            case "q": {
                const fusionOptions = (ctrl.combined.o && typeof DA.getAvailableFusions === "function")
                    ? DA.getAvailableFusions(p)
                    : [];
                if (ctrl.combined.o && Array.isArray(fusionOptions) && fusionOptions.length >= 1) {
                    ctrl.oFusionUsed = true;
                    p.oMenuOpen = false;
                    p.oHoldTime = 0;
                    if (fusionOptions.length === 1) {
                        p.fusionMenuOpen = false;
                        p.fusionMenuOptions = [];
                        p.fusionMenuTimer = 0;
                        startTeamFusion(p, fusionOptions[0].method);
                    } else {
                        p.fusionMenuOpen = true;
                        p.fusionMenuOptions = fusionOptions;
                        p.fusionMenuTimer = 4.0;
                        if (typeof DA.playSfx === "function") DA.playSfx("ui_move");
                    }
                    break;
                }
                const t2 = gameState.team2v2;
                if (t2 && t2.active && t2.storyRelayAllowed && !ctrl.qPressed) {
                    ctrl.qPressed = true;
                    ctrl.qHoldTime = 0;
                    ctrl.qAssistTriggered = false;
                } else if (typeof cycleTargetLock === "function") {
                    cycleTargetLock(p);
                }
                break;
            }
        }
    }

    function onFighterActionRelease(slot, action) {
        const p = getHumanFighterBySlot(slot);
        const opp = getOpponent(p);
        const ctrl = inputControllers[slot === 2 ? 2 : 1];
        const canReleaseInFight = Boolean(p && !p.knockedOut && p.estado !== ESTADOS.KO) &&
            !gameState.paused && !gameState.matchOver && !gameState.beamClash &&
            gameState.screen === "LUTANDO" && isFighterHumanControlled(p);

        switch (action) {
            case "defend":
                if (p) {
                    p.parryTimer = 0;
                    p.guardHoldTime = 0;
                }
                break;
            case "l":
                if (ctrl.lPressed) {
                    if (canReleaseInFight && !ctrl.lDashActivated && ctrl.lHoldTime < CONFIG.KI.DASH_HOLD_THRESHOLD) {
                        attemptTeleport(p, opp, getDirectionalInput(slot));
                    }
                    ctrl.lPressed = false;
                    ctrl.lHoldTime = 0;
                    ctrl.lDashActivated = false;
                    if (p && p.estado === ESTADOS.DASH) p.estado = ESTADOS.LIVRE;
                }
                break;
            case "u":
                if (ctrl.uPressed) {
                    if (canReleaseInFight) {
                        handleKeyURelease(p, opp, ctrl, slot);
                    }
                    ctrl.uPressed = false;
                    ctrl.uHoldTime = 0;
                    ctrl.uChargeActivated = false;
                }
                break;
            case "i":
                if (ctrl.iPressed) {
                    if (canReleaseInFight) {
                        handleKeyIRelease(p, opp, ctrl, slot);
                    }
                    ctrl.iPressed = false;
                    ctrl.iHoldTime = 0;
                    ctrl.iChargeActivated = false;
                }
                break;
            case "o":
                if (ctrl.oPressed) {
                    const holdDur = ctrl.oHoldTime;
                    const wasShortTap = holdDur < 0.20;
                    const branchUsed = ctrl.oBranchUsed;
                    const skipTriggered = ctrl.oSkipTriggered;
                    const fusionUsed = ctrl.oFusionUsed;
                    ctrl.oPressed = false;
                    ctrl.oHoldTime = 0;
                    ctrl.oBranchUsed = false;
                    ctrl.oSkipTriggered = false;
                    ctrl.oFusionUsed = false;
                    if (p) {
                        p.oMenuOpen = false;
                        p.oHoldTime = 0;
                    }
                    if (canReleaseInFight && p && !fusionUsed && !branchUsed && !skipTriggered) {
                        const cfgO = getSkillOConfig(p);
                        if (cfgO && cfgO.tipo === "transformacao_ramificada") {
                            if (wasShortTap) {
                                triggerSkillO(p, opp, { shortTap: true });
                            }
                        } else if (cfgO && cfgO.tipo === "transformacao") {
                            const formas = cfgO.formas || [];
                            if (holdDur >= 0.45 && formas.length > 2 && p.formaIndex < formas.length - 1 && p.ki >= 80) {
                                triggerSkillO(p, opp, { skipToMax: true, kiCostOverride: 80 });
                            } else {
                                triggerSkillO(p, opp);
                            }
                        } else if (cfgO && cfgO.tipo === "recurso") {
                            const isHoldO = Boolean(cfgO.suportaHoldO && holdDur >= (cfgO.holdThreshold || 0.35));
                            triggerSkillO(p, opp, { holdO: isHoldO });
                        }
                    }
                }
                break;
            case "q":
                if (ctrl.qPressed) {
                    const wasAssist = ctrl.qAssistTriggered;
                    const holdDur = ctrl.qHoldTime;
                    const thresh = (CONFIG.TAG_2V2 && CONFIG.TAG_2V2.assistHoldThreshold) || 0.22;
                    ctrl.qPressed = false;
                    ctrl.qHoldTime = 0;
                    ctrl.qAssistTriggered = false;
                    if (canReleaseInFight && gameState.team2v2 && gameState.team2v2.active && gameState.team2v2.storyRelayAllowed && !wasAssist && holdDur < thresh) {
                        attemptTagSwitch(slot);
                    }
                }
                break;
        }
    }

    function setKeyboardAction(slot, action, isDown, isRepeat = false) {
        const ctrl = inputControllers[slot === 2 ? 2 : 1];
        ctrl.kb[action] = Boolean(isDown);
        const nextCombined = ctrl.kb[action] || ctrl.gp[action] || Boolean(ctrl.touch && ctrl.touch[action]);
        if (isOnlineGuestCombat()) {
            ctrl.combined[action] = nextCombined;
            flushOnlineGuestInput();
            return;
        }
        if (isDown && !isRepeat && !ctrl.combined[action] && nextCombined) {
            ctrl.combined[action] = true;
            onFighterActionPress(slot, action);
        } else if (!isDown && ctrl.combined[action] && !nextCombined) {
            ctrl.combined[action] = false;
            onFighterActionRelease(slot, action);
        } else {
            ctrl.combined[action] = nextCombined;
        }
    }

    function readGpButton(gp, idx, threshold = 0.5) {
        if (!gp || !gp.buttons || !gp.buttons[idx]) return false;
        const b = gp.buttons[idx];
        return Boolean(b.pressed || (typeof b.value === "number" && b.value >= threshold));
    }

    function clearControllerGamepadState(slot) {
        const ctrl = inputControllers[slot];
        ctrl.gp.dirX = 0;
        ctrl.gp.dirY = 0;
        ctrl.gp.dirActive = false;
        const actions = ["j", "k", "u", "i", "o", "l", "q", "chargeKi", "defend"];
        for (const act of actions) {
            ctrl.gp[act] = false;
            const nextCombined = ctrl.kb[act] || Boolean(ctrl.touch && ctrl.touch[act]);
            if (ctrl.combined[act] && !nextCombined) {
                ctrl.combined[act] = false;
                onFighterActionRelease(slot, act);
            } else {
                ctrl.combined[act] = nextCombined;
            }
        }
        ctrl.gp.start = false;
    }

    function applyGamepadToSlot(slot, gp) {
        const ctrl = inputControllers[slot];
        if (!gp || gameState.screen !== "LUTANDO" || gameState.paused || gameState.matchOver) {
            clearControllerGamepadState(slot);
            return;
        }
        const fighter = getHumanFighterBySlot(slot);
        if (!fighter || !isFighterHumanControlled(fighter)) {
            clearControllerGamepadState(slot);
            return;
        }

        const deadzone = 0.24;
        let ax = (gp.axes && typeof gp.axes[0] === "number" && Math.abs(gp.axes[0]) > deadzone) ? gp.axes[0] : 0;
        let ay = (gp.axes && typeof gp.axes[1] === "number" && Math.abs(gp.axes[1]) > deadzone) ? gp.axes[1] : 0;

        if (readGpButton(gp, 12)) ay = -1;
        if (readGpButton(gp, 13)) ay = 1;
        if (readGpButton(gp, 14)) ax = -1;
        if (readGpButton(gp, 15)) ax = 1;

        const mag = Math.hypot(ax, ay);
        if (mag > 0.05) {
            const scale = mag > 1 ? (1 / mag) : 1;
            ctrl.gp.dirX = ax * scale;
            ctrl.gp.dirY = ay * scale;
            ctrl.gp.dirActive = true;
        } else {
            ctrl.gp.dirX = 0;
            ctrl.gp.dirY = 0;
            ctrl.gp.dirActive = false;
        }

        const mapped = {
            j: readGpButton(gp, 2),       // X / Quadrado
            k: readGpButton(gp, 3),       // Y / Triângulo
            u: readGpButton(gp, 1),       // B / Círculo
            i: readGpButton(gp, 0),       // A / Cruz
            l: readGpButton(gp, 5),       // RB / R1
            defend: readGpButton(gp, 4),  // LB / L1
            chargeKi: readGpButton(gp, 6, 0.35), // LT / L2
            o: readGpButton(gp, 7, 0.35), // RT / R2
            q: readGpButton(gp, 8)        // Select (2v2 Troca / Assistência)
        };

        for (const act of Object.keys(mapped)) {
            ctrl.gp[act] = mapped[act];
            const nextCombined = ctrl.kb[act] || ctrl.gp[act] || Boolean(ctrl.touch && ctrl.touch[act]);
            if (isOnlineGuestCombat()) {
                ctrl.combined[act] = nextCombined;
                continue;
            }
            if (!ctrl.combined[act] && nextCombined) {
                ctrl.combined[act] = true;
                onFighterActionPress(slot, act);
            } else if (ctrl.combined[act] && !nextCombined) {
                ctrl.combined[act] = false;
                onFighterActionRelease(slot, act);
            } else {
                ctrl.combined[act] = nextCombined;
            }
        }
    }

    function pollGamepads() {
        let pads = [];
        try {
            if (typeof navigator !== "undefined" && typeof navigator.getGamepads === "function") {
                const raw = navigator.getGamepads();
                if (raw) {
                    for (let idx = 0; idx < raw.length; idx++) {
                        if (raw[idx] && raw[idx].connected) {
                            pads.push(raw[idx]);
                        }
                    }
                }
            }
        } catch (err) {
            pads = [];
        }

        const gp0 = pads[0] || null;
        const gp1 = (!isOnlineCombatActive() && isSecondHumanActive() && pads.length >= 2) ? pads[1] : null;

        const prev = gameState.gamepadStatus || { count: 0, p1Index: -1, p2Index: -1 };
        const nextCount = pads.length;
        const nextP1Idx = gp0 ? gp0.index : -1;
        const nextP2Idx = gp1 ? gp1.index : -1;
        const nextP1Name = gp0 ? String(gp0.id || "Controle 1") : "";
        const nextP2Name = gp1 ? String(gp1.id || "Controle 2") : "";

        const statusChanged =
            prev.count !== nextCount ||
            prev.p1Index !== nextP1Idx ||
            prev.p2Index !== nextP2Idx;

        gameState.gamepadStatus = {
            count: nextCount,
            p1Index: nextP1Idx,
            p2Index: nextP2Idx,
            p1Name: nextP1Name,
            p2Name: nextP2Name
        };

        // Botão Start (9) alterna pausa mesmo se o jogo estiver pausado
        for (const [slot, gp] of [[1, gp0], [2, gp1]]) {
            const ctrl = inputControllers[slot];
            const startDown = gp ? readGpButton(gp, 9) : false;
            if (startDown && !ctrl.prevGpStart && gameState.screen === "LUTANDO" && !gameState.matchOver) {
                togglePause();
            }
            ctrl.prevGpStart = startDown;
        }

        applyGamepadToSlot(1, gp0);
        if (!isOnlineHostCombat()) {
            applyGamepadToSlot(2, gp1);
        }

        if (statusChanged) {
            notifyUIChange();
        }
    }

    function handleKeyDown(e) {
        if (DA.isControlsModalOpen) return;

        const activeTag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
        if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
            if (e.code === "Escape" && typeof e.target.blur === "function") {
                e.target.blur();
            }
            return;
        }

        const bindings = getActiveControlBindingsSafe();
        const isP2Active = isSecondHumanActive();
        const isBoundInFight = gameState.screen === "LUTANDO" && isCodeBoundToActivePlayer(e.code, bindings, isP2Active);

        if (PREVENT_DEFAULT_CODES.has(e.code) ||
            (gameState.screen === "LUTANDO" && (PREVENT_DEFAULT_IN_FIGHT_CODES.has(e.code) || isBoundInFight))) {
            e.preventDefault();
        }

        const isActiveCombat = gameState.screen === "LUTANDO" && !gameState.paused && !gameState.matchOver;
        if (e.code === "KeyM" && !e.ctrlKey && !e.metaKey && !e.altKey && !(isActiveCombat && isBoundInFight)) {
            if (!e.repeat && typeof DA.toggleMute === "function") {
                DA.toggleMute();
                notifyUIChange();
            }
            return;
        }

        if (gameState.screen !== "LUTANDO") return;

        if (gameState.onlineDisconnectNotice && gameState.onlineDisconnectNotice.active) {
            if (e.code === "Escape" || e.code === "Enter" || e.code === "Space") {
                e.preventDefault();
                if (!e.repeat) returnToMenu();
            }
            return;
        }

        if (gameState.story && gameState.story.active && gameState.story.dialogueActive) {
            if (e.code === "Enter" || e.code === "Space") {
                e.preventDefault();
                if (!e.repeat) advanceStoryDialogue();
            } else if (e.code === "Escape") {
                e.preventDefault();
                if (!e.repeat) skipStoryDialogue();
            }
            return;
        }

        if (gameState.dragonBallMode && gameState.shenlongSequence && gameState.shenlongSequence.active && !gameState.paused) {
            if (e.code === "Escape" || e.code === "Enter") {
                e.preventDefault();
                if (!e.repeat) {
                    finishMatchByShenlong(gameState.shenlongSequence.winnerKey || "p1");
                }
            }
            return;
        }

        if (gameState.matchOver && !gameState.koMenuReady && !gameState.paused) {
            if (e.code === "Escape" || e.code === "Enter") {
                e.preventDefault();
                if (!e.repeat) {
                    gameState.koTimer = KO_WAIT_DURATION;
                    gameState.koMenuReady = true;
                    clearMicroCinematic();
                    if (typeof DA.playSfx === "function") DA.playSfx("ui_confirm");
                    notifyUIChange();
                }
                return;
            }
        }

        // No modo P1 vs P2 / Co-op 2P (ou quando KeyP estiver mapeada), apenas 'Esc' pausa
        if (e.code === "Escape" || (!isP2Active && e.code === "KeyP" && !isBoundInFight)) {
            if (!e.repeat) togglePause();
            return;
        }

        if (e.code === "KeyR" && !(gameState.selectedMode === "TORNEIO" && gameState.matchOver) &&
            (gameState.matchOver || gameState.paused || !isBoundInFight)) {
            if (!e.repeat) {
                if (isOnlineCombatActive()) {
                    requestOnlineRematch();
                } else {
                    resetMatch();
                }
            }
            return;
        }

        if (e.code === "F1" || (e.code === "KeyH" && (gameState.paused || gameState.matchOver || !isBoundInFight))) {
            if (e.code === "F1") e.preventDefault();
            if (!e.repeat && controlsPanel && controlsToggleHint) {
                const isHidden = controlsPanel.classList.toggle("hidden");
                controlsPanel.classList.toggle("manual-open", !isHidden);
                controlsToggleHint.classList.toggle("visible", isHidden);
            }
            return;
        }

        if (gameState.paused || gameState.matchOver) return;

        if (gameState.countdown && gameState.countdown.active) {
            if (e.code === "Enter" || e.code === "Space") {
                e.preventDefault();
                if (!e.repeat && !isOnlineGuestCombat()) skipMatchCountdown();
            }
            return;
        }

        if (e.code === "Tab" && isAnyCpuVsCpuActive()) {
            e.preventDefault();
            if (!e.repeat) cycleSimSpeed();
            return;
        }

        // Atalhos de modo solo / treino (desativados em P1_VS_P2, CPU_VS_CPU, TORNEIO, HISTORIA e se a tecla estiver mapeada no layout ativo)
        const isStoryActive = Boolean(gameState.story && gameState.story.active);
        if (!isP2Active && !isStoryActive && !isBoundInFight && (gameState.selectedMode === "P1_VS_CPU" || gameState.selectedMode === "TREINO")) {
            if (e.code === "KeyF") {
                if (!e.repeat) toggleGameMode();
                return;
            }
            if (e.code === "Digit1") {
                if (!e.repeat) setAIDifficulty(1);
                return;
            }
            if (e.code === "Digit2") {
                if (!e.repeat) setAIDifficulty(2);
                return;
            }
            if (e.code === "Digit3") {
                if (!e.repeat) setAIDifficulty(3);
                return;
            }
            if (e.code === "KeyN") {
                if (!e.repeat) randomizeEnemyLoadout();
                return;
            }
            if (e.code === "KeyV") {
                if (!e.repeat) cyclePlayerRace();
                return;
            }
            if (e.code === "KeyC") {
                if (!e.repeat) cyclePlayerClass();
                return;
            }
            if (e.code === "KeyB") {
                if (!e.repeat) toggleEnemyDefenseMode();
                return;
            }
            if (e.code === "KeyT") {
                if (!e.repeat) triggerEnemyTestKiBlast();
                return;
            }
            if (e.code === "KeyY") {
                if (!e.repeat) triggerEnemyTestGenkiDama();
                return;
            }
        }

        // --- CONTROLES P1 (LEITURA DINÂMICA VIA event.code) ---
        if (getHumanFighterBySlot(1) || isOnlineGuestCombat()) {
            const act1 = findBoundAction(bindings.p1, e.code);
            if (act1) {
                const spec1 = ACTION_TO_CTRL[act1];
                if (spec1 && spec1.dir) {
                    inputControllers[1].kb[spec1.dir] = true;
                    if (isOnlineGuestCombat()) flushOnlineGuestInput();
                    return;
                }
                if (spec1 && spec1.act) {
                    setKeyboardAction(1, spec1.act, true, e.repeat);
                    return;
                }
            } else if (!isP2Active || isOnlineCombatActive()) {
                switch (e.code) {
                    case "ArrowUp":
                        inputControllers[1].kb.up = true;
                        if (isOnlineGuestCombat()) flushOnlineGuestInput();
                        return;
                    case "ArrowDown":
                        inputControllers[1].kb.down = true;
                        if (isOnlineGuestCombat()) flushOnlineGuestInput();
                        return;
                    case "ArrowLeft":
                        inputControllers[1].kb.left = true;
                        if (isOnlineGuestCombat()) flushOnlineGuestInput();
                        return;
                    case "ArrowRight":
                        inputControllers[1].kb.right = true;
                        if (isOnlineGuestCombat()) flushOnlineGuestInput();
                        return;
                }
            }
        }

        // --- CONTROLES P2 (MODO P1 vs P2 LOCAL ou 2v2 CO-OP) ---
        if (!isOnlineCombatActive() && getHumanFighterBySlot(2)) {
            const act2 = findBoundAction(bindings.p2, e.code);
            if (act2) {
                const spec2 = ACTION_TO_CTRL[act2];
                if (spec2 && spec2.dir) {
                    inputControllers[2].kb[spec2.dir] = true;
                    return;
                }
                if (spec2 && spec2.act) {
                    setKeyboardAction(2, spec2.act, true, e.repeat);
                    return;
                }
            }
        }
    }

    function handleKeyUp(e) {
        const bindings = getActiveControlBindingsSafe();
        const isP2Active = isSecondHumanActive();

        // Solta teclas mapeadas de P1
        const act1 = findBoundAction(bindings.p1, e.code);
        if (act1) {
            const spec1 = ACTION_TO_CTRL[act1];
            if (spec1 && spec1.dir) {
                inputControllers[1].kb[spec1.dir] = false;
                if (isOnlineGuestCombat()) flushOnlineGuestInput();
                return;
            }
            if (spec1 && spec1.act) {
                setKeyboardAction(1, spec1.act, false);
                return;
            }
        }

        // Fallback Setas para P1 apenas quando não há P2 humano local ativo (ou em partida online)
        if (!isP2Active || isOnlineCombatActive()) {
            switch (e.code) {
                case "ArrowUp":
                    inputControllers[1].kb.up = false;
                    if (isOnlineGuestCombat()) flushOnlineGuestInput();
                    return;
                case "ArrowDown":
                    inputControllers[1].kb.down = false;
                    if (isOnlineGuestCombat()) flushOnlineGuestInput();
                    return;
                case "ArrowLeft":
                    inputControllers[1].kb.left = false;
                    if (isOnlineGuestCombat()) flushOnlineGuestInput();
                    return;
                case "ArrowRight":
                    inputControllers[1].kb.right = false;
                    if (isOnlineGuestCombat()) flushOnlineGuestInput();
                    return;
            }
        }

        // Solta teclas mapeadas de P2 (apenas fora de partida online, onde Slot 2 pertence ao Guest)
        if (!isOnlineCombatActive() && (isP2Active || isEnemyHumanControlled() || findBoundAction(bindings.p2, e.code))) {
            const act2 = findBoundAction(bindings.p2, e.code);
            if (act2) {
                const spec2 = ACTION_TO_CTRL[act2];
                if (spec2 && spec2.dir) {
                    inputControllers[2].kb[spec2.dir] = false;
                    return;
                }
                if (spec2 && spec2.act) {
                    setKeyboardAction(2, spec2.act, false);
                    return;
                }
            }
        }
    }

    function clearAllInputs() {
        for (const slot of [1, 2]) {
            const ctrl = inputControllers[slot];
            for (const k of Object.keys(ctrl.kb)) ctrl.kb[k] = false;
            for (const k of Object.keys(ctrl.gp)) ctrl.gp[k] = typeof ctrl.gp[k] === "number" ? 0 : false;
            if (ctrl.touch) {
                for (const k of Object.keys(ctrl.touch)) ctrl.touch[k] = typeof ctrl.touch[k] === "number" ? 0 : false;
            }
            for (const k of Object.keys(ctrl.combined)) ctrl.combined[k] = false;
            ctrl.lPressed = ctrl.lDashActivated = false;
            ctrl.uPressed = ctrl.uChargeActivated = false;
            ctrl.iPressed = ctrl.iChargeActivated = false;
            ctrl.oPressed = ctrl.oBranchUsed = ctrl.oSkipTriggered = ctrl.oFusionUsed = false;
            ctrl.qPressed = ctrl.qAssistTriggered = false;
            ctrl.lHoldTime = ctrl.uHoldTime = ctrl.iHoldTime = ctrl.oHoldTime = ctrl.qHoldTime = 0;
        }
        DA.touchMoveX = 0;
        DA.touchMoveY = 0;
        resetTouchBridgePointers();
        const activeClear = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        for (const f of activeClear) {
            if (!f) continue;
            f.oMenuOpen = false;
            f.oHoldTime = 0;
            f.fusionMenuOpen = false;
            f.fusionMenuOptions = [];
            f.fusionMenuTimer = 0;
        }
    }

    // ==========================================
    // 2B. PONTE MULTI-TOUCH (POINTEREVENTS) E HUD VIRTUAL (v15.5b)
    // ==========================================
    const TOUCH_ACTIONS_SET = new Set(["j", "k", "u", "i", "o", "l", "q", "chargeKi", "defend"]);
    const TOUCH_RING_CIRCUMFERENCE = 282.743;
    const TOUCH_DEFAULT_LABELS = {
        j: "COMBO",
        k: "KI",
        u: "PESADO",
        i: "ESP/ULT",
        l: "DASH",
        defend: "DEF",
        chargeKi: "KI+",
        o: "TRANSF",
        q: "ALVO"
    };

    const touchBridgeState = {
        initialized: false,
        wasOverlayVisible: false,
        analogPointerId: null,
        analogOriginX: 0,
        analogOriginY: 0,
        activeButtons: new Map(), // pointerId -> { action, btn }
        els: null
    };

    DA.touchMoveX = 0;
    DA.touchMoveY = 0;

    function getTouchOverlayEls() {
        if (typeof document === "undefined" || typeof document.getElementById !== "function") return null;
        if (touchBridgeState.els && touchBridgeState.els.overlay) return touchBridgeState.els;
        const overlay = document.getElementById("touchControlsOverlay");
        if (!overlay) return null;
        const buttons = {};
        overlay.querySelectorAll("[data-touch-action]").forEach((btn) => {
            const act = btn.getAttribute("data-touch-action");
            if (act) {
                buttons[act] = {
                    el: btn,
                    sub: btn.querySelector(".touch-btn-sub"),
                    ring: btn.querySelector(".touch-ring-fg")
                };
            }
        });
        touchBridgeState.els = {
            overlay,
            analogZone: document.getElementById("touchAnalogZone"),
            analogBase: document.getElementById("touchAnalogBase"),
            analogKnob: document.getElementById("touchAnalogKnob"),
            pauseBtn: document.getElementById("touchPauseBtn"),
            buttons
        };
        return touchBridgeState.els;
    }

    function resetTouchAnalogVisual() {
        const els = getTouchOverlayEls();
        if (!els) return;
        if (els.analogBase) {
            els.analogBase.classList.remove("active");
            els.analogBase.style.left = "";
            els.analogBase.style.right = "";
            els.analogBase.style.top = "";
            els.analogBase.style.bottom = "";
        }
        if (els.analogKnob) {
            els.analogKnob.style.transform = "translate3d(0px, 0px, 0px)";
        }
    }

    function resetTouchBridgePointers() {
        touchBridgeState.analogPointerId = null;
        touchBridgeState.activeButtons.clear();
        resetTouchAnalogVisual();
        const els = getTouchOverlayEls();
        if (els && els.buttons) {
            for (const act of Object.keys(els.buttons)) {
                const entry = els.buttons[act];
                if (entry && entry.el) entry.el.classList.remove("pressed");
            }
        }
    }

    function setTouchMove(slot = 1, x = 0, y = 0, active = null) {
        const s = slot === 2 ? 2 : 1;
        const ctrl = inputControllers[s];
        if (!ctrl || !ctrl.touch) return;

        let nx = Number(x);
        let ny = Number(y);
        if (!Number.isFinite(nx)) nx = 0;
        if (!Number.isFinite(ny)) ny = 0;
        const mag = Math.hypot(nx, ny);
        if (mag > 1) {
            nx /= mag;
            ny /= mag;
        }

        const isActive = active === false ? false : (active === true ? mag > 0.001 : mag > 0.001);
        if (!isActive) {
            ctrl.touch.dirX = 0;
            ctrl.touch.dirY = 0;
            ctrl.touch.dirActive = false;
        } else {
            ctrl.touch.dirX = nx;
            ctrl.touch.dirY = ny;
            ctrl.touch.dirActive = true;
        }

        if (s === 1) {
            DA.touchMoveX = ctrl.touch.dirX;
            DA.touchMoveY = ctrl.touch.dirY;
            if (isOnlineGuestCombat()) flushOnlineGuestInput();
        }
    }

    function setTouchAction(slot = 1, action, isDown) {
        if (!TOUCH_ACTIONS_SET.has(action)) return;
        const s = slot === 2 ? 2 : 1;
        const ctrl = inputControllers[s];
        if (!ctrl || !ctrl.touch) return;
        const down = Boolean(isDown);
        ctrl.touch[action] = down;
        const nextCombined = ctrl.kb[action] || ctrl.gp[action] || ctrl.touch[action];
        if (isOnlineGuestCombat()) {
            ctrl.combined[action] = nextCombined;
            flushOnlineGuestInput();
            return;
        }
        if (down && !ctrl.combined[action] && nextCombined) {
            ctrl.combined[action] = true;
            onFighterActionPress(s, action);
        } else if (!down && ctrl.combined[action] && !nextCombined) {
            ctrl.combined[action] = false;
            onFighterActionRelease(s, action);
        } else {
            ctrl.combined[action] = nextCombined;
        }
    }

    function clearTouchInput(slot = 1) {
        setTouchMove(slot, 0, 0, false);
        for (const act of TOUCH_ACTIONS_SET) {
            setTouchAction(slot, act, false);
        }
        resetTouchBridgePointers();
    }

    function getTouchAnalogMetrics() {
        const settings = typeof DA.getTouchSettings === "function" ? DA.getTouchSettings() : { scale: 1.0 };
        const scale = Number(settings && settings.scale) || 1.0;
        const maxRadius = 58 * scale;
        const deadzone = maxRadius * 0.14;
        return { scale, maxRadius, deadzone };
    }

    function isActionStillHeldByTouch(action) {
        for (const entry of touchBridgeState.activeButtons.values()) {
            if (entry && entry.action === action) return true;
        }
        return false;
    }

    function releaseTouchButtonPointer(pointerId) {
        const entry = touchBridgeState.activeButtons.get(pointerId);
        if (!entry) return;
        touchBridgeState.activeButtons.delete(pointerId);
        if (!isActionStillHeldByTouch(entry.action)) {
            if (entry.btn) entry.btn.classList.remove("pressed");
            setTouchAction(1, entry.action, false);
        }
    }

    function shortenTouchLabel(text, maxLen = 10) {
        const clean = String(text || "")
            .replace(/SUPER SAIYAJIN/gi, "SSJ")
            .replace(/SUPER/gi, "S.")
            .replace(/INSTINTO SUPERIOR/gi, "INSTINTO")
            .replace(/DESTRUIDOR/gi, "DESTR.")
            .replace(/FORMA FINAL/gi, "FINAL")
            .replace(/FORMA /gi, "")
            .replace(/\s+/g, " ")
            .trim()
            .toUpperCase();
        if (clean.length <= maxLen) return clean;
        return `${clean.slice(0, Math.max(1, maxLen - 1))}.`;
    }

    function setRingProgress(entry, ratio, modeClass) {
        if (!entry || !entry.el || !entry.ring) return;
        const clamped = clamp(Number(ratio) || 0, 0, 1);
        const offset = TOUCH_RING_CIRCUMFERENCE * (1 - clamped);
        entry.ring.style.strokeDasharray = String(TOUCH_RING_CIRCUMFERENCE);
        entry.ring.style.strokeDashoffset = offset.toFixed(2);
        entry.el.classList.toggle("hold-priming", modeClass === "priming" && clamped > 0.02);
        entry.el.classList.toggle("charging", (modeClass === "charging" || modeClass === "max") && clamped > 0.02);
        entry.el.classList.toggle("charging-max", modeClass === "max" && clamped >= 0.99);
    }

    function updateTouchHudVisuals() {
        const els = getTouchOverlayEls();
        if (!els || !els.overlay) return;

        const touchEnabled = typeof DA.isTouchControlsActive === "function" ? DA.isTouchControlsActive() : false;
        const isTouchDevice = Boolean(
            (typeof window !== "undefined" && (("ontouchstart" in window) || ((navigator.maxTouchPoints || 0) > 0))) ||
            touchEnabled
        );
        const p = getHumanFighterBySlot(1);
        const dialoguePaused = Boolean(gameState.story && gameState.story.active && gameState.story.dialogueActive);
        const shenlongActive = Boolean(gameState.dragonBallMode && gameState.shenlongSequence && gameState.shenlongSequence.active);

        if (typeof document !== "undefined" && typeof document.getElementById === "function") {
            const storyTouchBar = document.getElementById("storyTouchHintBar");
            const countdownTouchBar = document.getElementById("countdownTouchBar");
            const showStoryTouch = Boolean(
                isTouchDevice &&
                gameState.screen === "LUTANDO" &&
                !gameState.paused &&
                !gameState.matchOver &&
                dialoguePaused
            );
            const showCountdownTouch = Boolean(
                isTouchDevice &&
                gameState.screen === "LUTANDO" &&
                !gameState.paused &&
                !gameState.matchOver &&
                !dialoguePaused &&
                gameState.countdown &&
                gameState.countdown.active &&
                !isOnlineGuestCombat()
            );
            if (storyTouchBar && storyTouchBar.classList) {
                storyTouchBar.classList.toggle("active", showStoryTouch);
            }
            if (countdownTouchBar && countdownTouchBar.classList) {
                countdownTouchBar.classList.toggle("active", showCountdownTouch);
            }
        }

        const shouldShow = Boolean(
            touchEnabled &&
            gameState.screen === "LUTANDO" &&
            !gameState.paused &&
            !gameState.matchOver &&
            !dialoguePaused &&
            !shenlongActive &&
            p &&
            !p.knockedOut &&
            p.estado !== ESTADOS.KO &&
            isFighterHumanControlled(p)
        );

        els.overlay.classList.toggle("active", shouldShow);
        if (typeof document !== "undefined" && document.body && document.body.classList) {
            document.body.classList.toggle("da-touch-fighting", shouldShow);
        }

        if (!shouldShow) {
            if (touchBridgeState.wasOverlayVisible) {
                clearTouchInput(1);
            }
            touchBridgeState.wasOverlayVisible = false;
            return;
        }
        touchBridgeState.wasOverlayVisible = true;

        const settings = typeof DA.getTouchSettings === "function" ? DA.getTouchSettings() : { handedness: "DESTRO" };
        els.overlay.classList.toggle("handed-canhoto", settings.handedness === "CANHOTO");

        const ctrl = inputControllers[1];
        const cfgO = getSkillOConfig(p);
        const activeFighters = typeof getActiveFighters === "function" ? getActiveFighters() : [p];
        const enemiesList = typeof getEnemiesOf === "function" ? getEnemiesOf(p) : [];
        const showQ = Boolean(
            activeFighters.length >= 3 ||
            enemiesList.length >= 2 ||
            (gameState.team2v2 && gameState.team2v2.active) ||
            gameState.selectedMode === "MODO_2V2" ||
            gameState.onlineMode === "2v2_coop_online"
        );
        if (els.buttons.q && els.buttons.q.el) {
            els.buttons.q.el.style.display = showQ ? "flex" : "none";
            els.buttons.q.el.hidden = !showQ;
        }

        // Progresso circular de carga para U, I, L e O
        let uRatio = 0;
        let uMode = "";
        if (p.estado === ESTADOS.ATACANDO_U_CARGA) {
            uRatio = clamp(p.heavyChargeRatio || 0, 0, 1);
            uMode = uRatio >= 0.99 ? "max" : "charging";
        } else if (ctrl.uPressed) {
            uRatio = clamp(ctrl.uHoldTime / Math.max(0.05, CONFIG.HEAVY_U.HOLD_THRESHOLD), 0, 1);
            uMode = "priming";
        }
        setRingProgress(els.buttons.u, uRatio, uMode);

        let iRatio = 0;
        let iMode = "";
        if (p.estado === ESTADOS.CARREGANDO_GENKI) {
            iRatio = clamp(p.iChargeRatio || 0, 0, 1);
            iMode = iRatio >= 0.99 ? "max" : "charging";
        } else if (ctrl.iPressed) {
            iRatio = clamp(ctrl.iHoldTime / Math.max(0.05, CONFIG.ESPECIAL_I.HOLD_THRESHOLD), 0, 1);
            iMode = "priming";
        }
        setRingProgress(els.buttons.i, iRatio, iMode);

        let lRatio = 0;
        let lMode = "";
        if (ctrl.lPressed && ctrl.lDashActivated && p.estado === ESTADOS.DASH) {
            lRatio = 1;
            lMode = "charging";
        } else if (ctrl.lPressed) {
            lRatio = clamp(ctrl.lHoldTime / Math.max(0.05, CONFIG.KI.DASH_HOLD_THRESHOLD), 0, 1);
            lMode = "priming";
        }
        setRingProgress(els.buttons.l, lRatio, lMode);

        let oRatio = 0;
        let oMode = "";
        if (ctrl.oPressed) {
            let oThresh = 0.35;
            if (cfgO && cfgO.tipo === "transformacao_ramificada") oThresh = 0.20;
            else if (cfgO && cfgO.tipo === "transformacao") oThresh = 0.45;
            else if (cfgO && cfgO.suportaHoldO) oThresh = cfgO.holdThreshold || 0.35;
            oRatio = clamp((ctrl.oHoldTime || p.oHoldTime || 0) / Math.max(0.05, oThresh), 0, 1);
            oMode = (p.oMenuOpen || oRatio >= 0.99) ? "max" : "priming";
        }
        setRingProgress(els.buttons.o, oRatio, oMode);

        // Rótulos e destaques contextuais
        const pTeam = p.team || (p === gameState.enemy ? "B" : "A");
        const isWish = Boolean(gameState.dragonBallMode && gameState.dbWishState && gameState.dbWishState.active && gameState.dbWishState.team === pTeam);
        const isFusionMenu = Boolean(p.fusionMenuOpen);
        const isHoldingO = Boolean(p.oMenuOpen || (ctrl.oPressed && (ctrl.oHoldTime >= 0.20 || (Array.isArray(fusions) && fusions.length > 0 && ctrl.oHoldTime >= 0.08))));
        const isClash = Boolean(gameState.beamClash);
        const isFalling = p.estado === ESTADOS.CAINDO_ARREMESSO;

        const highlights = {};
        const subOverrides = {};

        if (isWish) {
            highlights.j = true; subOverrides.j = "VIDA";
            highlights.k = true; subOverrides.k = "PODER";
            highlights.u = true; subOverrides.u = "GOLPE";
        } else if (isFusionMenu) {
            highlights.j = true; subOverrides.j = "METAMORU";
            highlights.k = true; subOverrides.k = "POTARA";
        } else if (isHoldingO) {
            if (cfgO && cfgO.tipo === "transformacao_ramificada" && cfgO.ramos) {
                for (const rk of ["j", "k", "u", "l"]) {
                    const ramo = cfgO.ramos[rk];
                    if (!ramo) continue;
                    if (rk === "l" && !(p.formaIndex > 0)) continue;
                    highlights[rk] = true;
                    subOverrides[rk] = ramo.isRevert ? "BASE" : shortenTouchLabel(ramo.nome, 8);
                }
            }
            if (Array.isArray(fusions) && fusions.length > 0) {
                highlights.q = true;
                subOverrides.q = shortenTouchLabel(fusions[0].shortLabel || "FUSÃO", 8);
            }
        } else if (isClash) {
            highlights.j = true; subOverrides.j = "EMPURRAR";
            highlights.i = true; subOverrides.i = "EMPURRAR";
        } else if (isFalling) {
            highlights.l = true; subOverrides.l = "RECUP.";
            highlights.chargeKi = true; subOverrides.chargeKi = "RECUP.";
        }

        const hasCtxMode = Object.keys(highlights).length > 0;
        for (const act of Object.keys(els.buttons)) {
            const entry = els.buttons[act];
            if (!entry || !entry.el) continue;
            const isHi = Boolean(highlights[act]);
            entry.el.classList.toggle("ctx-highlight", isHi);
            entry.el.classList.toggle("ctx-dim", hasCtxMode && !isHi && act !== "o");

            let onCd = false;
            let subText = subOverrides[act] || TOUCH_DEFAULT_LABELS[act] || "";
            if (!subOverrides[act]) {
                if (act === "u" && p.cooldownU > 0) {
                    onCd = true;
                    subText = `${p.cooldownU.toFixed(1)}s`;
                } else if (act === "i" && p.cooldownI > 0) {
                    onCd = true;
                    subText = `${p.cooldownI.toFixed(1)}s`;
                } else if (act === "o") {
                    if (p.cooldownO > 0) {
                        onCd = true;
                        subText = `${p.cooldownO.toFixed(1)}s`;
                    } else if (cfgO && cfgO.tipo === "recurso") {
                        subText = "RECURSO";
                    } else if (cfgO && Array.isArray(cfgO.formas) && p.formaIndex >= cfgO.formas.length - 1 && cfgO.tipo === "transformacao") {
                        subText = "MÁX";
                    }
                } else if (act === "q" && Array.isArray(fusions) && fusions.length > 0 && ctrl.combined.o) {
                    subText = "FUSÃO";
                }
            }
            entry.el.classList.toggle("on-cd", onCd);
            if (entry.sub && entry.sub.textContent !== subText) {
                entry.sub.textContent = subText;
            }
        }
    }

    function initTouchControlsBridge() {
        if (touchBridgeState.initialized) return;
        if (typeof window === "undefined" || typeof document === "undefined") return;
        const els = getTouchOverlayEls();
        if (!els) return;
        touchBridgeState.initialized = true;

        const blockNativeTouchGesture = (ev) => {
            ev.preventDefault();
        };
        els.overlay.addEventListener("contextmenu", blockNativeTouchGesture);

        if (els.analogZone) {
            const zone = els.analogZone;
            const handleAnalogMove = (ev) => {
                if (ev.pointerId !== touchBridgeState.analogPointerId) return;
                ev.preventDefault();
                const { maxRadius, deadzone } = getTouchAnalogMetrics();
                const dx = ev.clientX - touchBridgeState.analogOriginX;
                const dy = ev.clientY - touchBridgeState.analogOriginY;
                const dist = Math.hypot(dx, dy);

                if (els.analogKnob) {
                    const clamped = Math.min(dist, maxRadius);
                    const kx = dist > 0 ? (dx / dist) * clamped : 0;
                    const ky = dist > 0 ? (dy / dist) * clamped : 0;
                    els.analogKnob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0px)`;
                }

                if (dist < deadzone || dist <= 0.001) {
                    setTouchMove(1, 0, 0, false);
                } else {
                    const norm = clamp((dist - deadzone) / Math.max(1, maxRadius - deadzone), 0, 1);
                    setTouchMove(1, (dx / dist) * norm, (dy / dist) * norm, true);
                }
            };

            const handleAnalogEnd = (ev) => {
                if (ev.pointerId !== touchBridgeState.analogPointerId) return;
                touchBridgeState.analogPointerId = null;
                resetTouchAnalogVisual();
                setTouchMove(1, 0, 0, false);
            };

            zone.addEventListener("pointerdown", (ev) => {
                if (touchBridgeState.analogPointerId !== null) return;
                ev.preventDefault();
                touchBridgeState.analogPointerId = ev.pointerId;
                touchBridgeState.analogOriginX = ev.clientX;
                touchBridgeState.analogOriginY = ev.clientY;
                if (typeof zone.setPointerCapture === "function") {
                    try { zone.setPointerCapture(ev.pointerId); } catch (_) {}
                }
                if (els.analogBase) {
                    const rect = zone.getBoundingClientRect();
                    els.analogBase.style.left = `${(ev.clientX - rect.left).toFixed(1)}px`;
                    els.analogBase.style.top = `${(ev.clientY - rect.top).toFixed(1)}px`;
                    els.analogBase.style.right = "auto";
                    els.analogBase.style.bottom = "auto";
                    els.analogBase.classList.add("active");
                }
                if (els.analogKnob) {
                    els.analogKnob.style.transform = "translate3d(0px, 0px, 0px)";
                }
                setTouchMove(1, 0, 0, false);
            }, { passive: false });

            zone.addEventListener("pointermove", handleAnalogMove, { passive: false });
            zone.addEventListener("pointerup", handleAnalogEnd);
            zone.addEventListener("pointercancel", handleAnalogEnd);
            zone.addEventListener("lostpointercapture", handleAnalogEnd);
            window.addEventListener("pointermove", handleAnalogMove, { passive: false });
            window.addEventListener("pointerup", handleAnalogEnd);
            window.addEventListener("pointercancel", handleAnalogEnd);
        }

        for (const action of Object.keys(els.buttons)) {
            const btn = els.buttons[action] ? els.buttons[action].el : null;
            if (!btn) continue;

            btn.addEventListener("pointerdown", (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                if (typeof btn.setPointerCapture === "function") {
                    try { btn.setPointerCapture(ev.pointerId); } catch (_) {}
                }
                touchBridgeState.activeButtons.set(ev.pointerId, { action, btn });
                btn.classList.add("pressed");
                setTouchAction(1, action, true);
            }, { passive: false });

            const endBtn = (ev) => {
                releaseTouchButtonPointer(ev.pointerId);
            };
            btn.addEventListener("pointerup", endBtn);
            btn.addEventListener("pointercancel", endBtn);
            btn.addEventListener("lostpointercapture", endBtn);
            btn.addEventListener("contextmenu", blockNativeTouchGesture);
        }

        window.addEventListener("pointerup", (ev) => {
            releaseTouchButtonPointer(ev.pointerId);
        });
        window.addEventListener("pointercancel", (ev) => {
            releaseTouchButtonPointer(ev.pointerId);
        });

        if (els.pauseBtn) {
            els.pauseBtn.addEventListener("pointerdown", (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                clearTouchInput(1);
                togglePause();
            }, { passive: false });
        }
    }

    if (typeof window !== "undefined" && window.DA_HEADLESS_LAB !== true && typeof document !== "undefined") {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", initTouchControlsBridge);
        } else {
            initTouchControlsBridge();
        }
    }

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearAllInputs);


    // ==========================================
    // 3. COMBATE / KI / BEAM CLASH
    // (Física de voo e queda por altura em fisica.js)
    // ==========================================
    function isActionLocked(f) {
        return (
            f.knockedOut ||
            f.fusionSequenceLock ||
            (f.grabStartupTimer || 0) > 0 ||
            f.estado === ESTADOS.CAINDO_ARREMESSO ||
            f.estado === ESTADOS.BEAM_CLASH ||
            f.estado === ESTADOS.HITSTUN ||
            f.estado === ESTADOS.KNOCKBACK ||
            f.estado === ESTADOS.ATORDOADO ||
            f.estado === ESTADOS.AGARRADO ||
            f.estado === ESTADOS.AGARRANDO ||
            f.estado === ESTADOS.ATACANDO_K_ELASTICO ||
            f.estado === ESTADOS.ATACANDO_U_GIRO ||
            f.estado === ESTADOS.PREPARANDO_I ||
            f.estado === ESTADOS.DISPARANDO_BEAM ||
            f.estado === ESTADOS.LANCANDO_GENKI ||
            f.grabRecoilTimer > 0
        );
    }

    function triggerInsufficientKi(fighter, needed = null) {
        fighter.kiErrorFlash = 0.45;
        const msg = needed !== null ? `KI INSUFICIENTE (${needed})` : "KI INSUFICIENTE!";
        spawnFloatingText(fighter.x, fighter.y - 58, msg, "#f87171", 13);
    }

    function triggerExhaustedDefenseWarning(fighter) {
        fighter.defesaErrorFlash = 0.45;
        if (fighter.defesaAvisoCooldown <= 0) {
            fighter.defesaAvisoCooldown = 0.7;
            spawnFloatingText(fighter.x, fighter.y - 62, "GUARDA EXAUSTA!", "#ef4444", 13);
        }
    }

    function applyImperialDamageReduction(defender, rawDamage) {
        if (!defender) return rawDamage;
        let result = rawDamage;
        if (defender.formaDanoRecebidoMult && defender.formaDanoRecebidoMult !== 1.0) {
            result *= defender.formaDanoRecebidoMult;
        }
        if (defender.raca && defender.raca.id === "freeza" && defender.hpMax > 0) {
            const cfg = defender.raca.passivaConfig || {};
            const limiar = cfg.limiarHpRatio !== undefined ? cfg.limiarHpRatio : 0.25;
            const reducao = cfg.reducaoDano !== undefined ? cfg.reducaoDano : 0.15;
            if ((defender.hp / defender.hpMax) < limiar) {
                result *= (1 - reducao);
            }
        }
        if ((defender.corpoImortalTimer || 0) > 0) {
            result *= 0.80;
        }
        if ((defender.erosaoHakaiTimer || 0) > 0) {
            result *= (defender.erosaoHakaiMult || 1.08);
        }
        if ((defender.recursoOBuffTimer || 0) > 0 && defender.recursoODanoRecebidoMult && defender.recursoODanoRecebidoMult !== 1.0) {
            result *= defender.recursoODanoRecebidoMult;
        }
        return result;
    }

    function applyHpDamageWithImperialSurvival(defender, rawDamageAmount, isUltimate = false, attacker = null, isUltimateHit = false) {
        if (!defender) return { actualDamage: 0, survived: false, shieldAbsorbed: 0 };
        let dmg = Math.max(0, Math.round(rawDamageAmount || 0));

        if (dmg > 0 && defender.dropKatchinTimer > 0) {
            dmg = Math.max(1, Math.round(dmg * 0.75));
        }

        let shieldAbsorbed = 0;
        if (dmg > 0 && defender.dropShieldHp > 0 && defender.dropShieldTimer > 0) {
            shieldAbsorbed = Math.min(defender.dropShieldHp, dmg);
            defender.dropShieldHp = Math.max(0, defender.dropShieldHp - shieldAbsorbed);
            dmg = Math.max(0, dmg - shieldAbsorbed);
            const sy = defender.y + (defender.floatOffsetY || 0);
            spawnShockwave(defender.x, sy, 14, 72, "#06b6d4", 0.22);
            spawnImpactSparks(defender.x, sy, "#cffafe", 12);
            if (defender.dropShieldHp <= 0) {
                defender.dropShieldTimer = 0;
                spawnFloatingText(defender.x, defender.y - 78, `ESCUDO QUEBROU! (-${Math.round(shieldAbsorbed)})`, "#22d3ee", 13);
            } else {
                spawnFloatingText(defender.x, defender.y - 78, `ESCUDO -${Math.round(shieldAbsorbed)} (${Math.ceil(defender.dropShieldHp)})`, "#22d3ee", 13);
            }
        }

        const prevHp = defender.hp;
        const barSize = defender.hpBarSize || defender.hpMax || 100;
        const prevBars = Math.ceil(prevHp / barSize);
        const nextHp = Math.max(0, prevHp - dmg);

        if (nextHp <= 0 &&
            !isUltimate &&
            defender.raca &&
            defender.raca.id === "freeza" &&
            !defender.sobrevivenciaImperialUsada) {
            const cfg = defender.raca.passivaConfig || {};
            const invulnDur = cfg.invulnSobrevivencia !== undefined ? cfg.invulnSobrevivencia : 0.40;
            defender.sobrevivenciaImperialUsada = true;
            defender.hp = 1;
            defender.invulnTimer = Math.max(defender.invulnTimer || 0, invulnDur);

            spawnShockwave(defender.x, defender.y, 16, 122, "#c084fc", 0.34);
            spawnImpactSparks(defender.x, defender.y, "#f0abfc", 26);
            spawnFloatingText(defender.x, defender.y - 88, "SOBREVIVÊNCIA IMPERIAL! (1 HP)", "#e879f9", 15);
            spawnBanner("SOBREVIVÊNCIA IMPERIAL!", "#c084fc");
            logBattleEvent(
                getFighterLogLabel(defender),
                getFighterLogLabel(attacker || getOpponent(defender)),
                "Sobrevivência Imperial",
                "Resistiu ao golpe letal com 1 HP",
                0,
                0,
                ["passiva"]
            );
            if (gameState.dragonBallMode && defender.hp > 0 && barSize > 0) {
                const newBarsSurv = Math.ceil(defender.hp / barSize);
                if (newBarsSurv < prevBars) {
                    const perBarSurv = (isUltimate || isUltimateHit) ? 2 : 1;
                    const defKeySurv = defender.team === "B" ? "p2" : "p1";
                    dropDragonBallsFromFighter(defender, defKeySurv, (prevBars - newBarsSurv) * perBarSurv, "Barra de HP Perdida");
                }
            }
            return { actualDamage: Math.max(0, Math.round(prevHp - 1)), survived: true, shieldAbsorbed };
        }

        defender.hp = nextHp;
        if (gameState.dragonBallMode && defender.hp > 0 && barSize > 0) {
            const newBars = Math.ceil(defender.hp / barSize);
            if (newBars < prevBars) {
                const barsBroken = prevBars - newBars;
                const perBar = (isUltimate || isUltimateHit) ? 2 : 1;
                const defKey = defender.team === "B" ? "p2" : "p1";
                dropDragonBallsFromFighter(
                    defender,
                    defKey,
                    barsBroken * perBar,
                    (isUltimate || isUltimateHit) ? "Barra Quebrada (Ultimate)" : "Barra de HP Perdida"
                );
            }
        }
        return { actualDamage: dmg, survived: false, shieldAbsorbed };
    }

    function applyDamagePassive(defender, damageDealt) {
        if (!defender || damageDealt <= 0) return;
        defender.tempoSemDano = 0;
        defender.majinRegenAtiva = false;

        if (defender.raca && defender.raca.id === "namekuseijin" &&
            !defender.regenNamekUsado &&
            defender.hp > 0 &&
            !defender.knockedOut) {
            const cfgN = defender.raca.passivaConfig || {};
            const limiar = cfgN.limiarHpRatio !== undefined ? cfgN.limiarHpRatio : 0.35;
            if ((defender.hp / Math.max(1, defender.hpMax)) < limiar) {
                defender.regenNamekUsado = true;
                const healAmt = (cfgN.curaInstantanea !== undefined ? cfgN.curaInstantanea : 12) * Math.max(1, defender.hpBarsCount || 1);
                const actualHeal = Math.max(0, Math.min(defender.hpMax, defender.hp + healAmt) - defender.hp);
                defender.hp = Math.min(defender.hpMax, defender.hp + healAmt);
                defender.guardHoldTime = 0;

                spawnShockwave(defender.x, defender.y, 14, 96, "#4ade80", 0.32);
                spawnImpactSparks(defender.x, defender.y, "#86efac", 22);
                spawnFloatingText(defender.x, defender.y - 84, `REGENERAÇÃO NAMEK! +${Math.round(actualHeal)} HP`, "#4ade80", 15);
                logBattleEvent(
                    getFighterLogLabel(defender),
                    getFighterLogLabel(defender),
                    "Regeneração Namekuseijin",
                    `Curou +${Math.round(actualHeal)} HP e zerou Guard Decay`,
                    0,
                    0,
                    ["passiva"]
                );
            }
        }

        if (defender.raca && defender.raca.id === "shin_jin" &&
            !defender.serenidadeCuraUsada &&
            defender.hp > 0 &&
            !defender.knockedOut) {
            const cfgS = defender.raca.passivaConfig || {};
            const limiarS = cfgS.limiarHpRatio !== undefined ? cfgS.limiarHpRatio : 0.30;
            if ((defender.hp / Math.max(1, defender.hpMax)) < limiarS) {
                defender.serenidadeCuraUsada = true;
                const barSize = defender.hpBarSize || defender.hpMax || 95;
                const pctBarra = cfgS.curaPctBarra !== undefined ? cfgS.curaPctBarra : 0.10;
                const minCura = (cfgS.curaMinima !== undefined ? cfgS.curaMinima : 10) * Math.max(1, defender.hpBarsCount || 1);
                const healAmt = Math.max(minCura, Math.round(barSize * pctBarra));
                const actualHeal = Math.max(0, Math.min(defender.hpMax, defender.hp + healAmt) - defender.hp);
                defender.hp = Math.min(defender.hpMax, defender.hp + healAmt);

                if (typeof DA.playSfx === "function") DA.playSfx("cura_kai", { light: true });
                if (typeof DA.spawnDivineHealParticles === "function") {
                    DA.spawnDivineHealParticles(defender.x, defender.y + (defender.floatOffsetY || 0), "#fde047", 20);
                } else {
                    spawnImpactSparks(defender.x, defender.y, "#fde047", 20);
                }
                spawnShockwave(defender.x, defender.y, 12, 92, "#fde047", 0.30);
                spawnFloatingText(defender.x, defender.y - 84, `SERENIDADE DIVINA! +${Math.round(actualHeal)} HP`, "#fde047", 15);
                logBattleEvent(
                    getFighterLogLabel(defender),
                    getFighterLogLabel(defender),
                    "Serenidade Divina",
                    `Recuperou automaticamente +${Math.round(actualHeal)} HP (<30% HP)`,
                    0,
                    0,
                    ["passiva", "divino", "cura"]
                );
            }
        }
    }

    function retargetProjectilesAndBeams(oldFighter, newFighter) {
        if (!oldFighter || !newFighter) return;
        for (const pr of gameState.projectiles) {
            if (pr && pr.target === oldFighter) {
                pr.target = newFighter;
                pr.lockPerdido = true;
            }
        }
        for (const bm of gameState.beams) {
            if (bm && bm.target === oldFighter) {
                bm.target = newFighter;
                bm.lockPerdido = true;
            }
        }
    }

    function cleanOutgoingFighterState(f) {
        if (!f) return;
        cancelGenkiChargeIfInterrupted(f);
        clearElasticArm(f, false);
        f.grabTarget = null;
        f.grabPhase = 0;
        f.oMenuOpen = false;
        f.oHoldTime = 0;
        f.salvoRemaining = 0;
        f.salvoTimer = 0;
        f.aiChargingKi = false;
        f.attackTimer = 0;
        f.beamPrepTimer = 0;
        f.beamPrepPending = false;
        f.heavySpinPending = false;
        f.hitstunTimer = 0;
        f.comboHitsTaken = 0;
        f.grabStartupTimer = 0;
        f.grabStartupTarget = null;
        f.knockbackTimer = 0;
        f.stunTimer = 0;
        f.isSlamFalling = false;
        f.canAirRecover = false;
        if (!f.knockedOut) {
            f.vx = 0;
            f.vy = 0;
            f.estado = ESTADOS.LIVRE;
        }
    }

    function attemptTagSwitch(teamNum = 1) {
        const t2 = gameState.team2v2;
        if (!t2 || !t2.active || gameState.matchOver || gameState.beamClash) return false;
        const slot = teamNum === 2 ? 2 : 1;
        const fighters = slot === 2 ? t2.p2Fighters : t2.p1Fighters;
        const activeIdx = slot === 2 ? (t2.p2ActiveIdx || 0) : (t2.p1ActiveIdx || 0);
        const partnerIdx = activeIdx === 0 ? 1 : 0;
        const outgoing = fighters[activeIdx];
        const incoming = fighters[partnerIdx];
        if (!outgoing || !incoming || incoming.knockedOut || incoming.hp <= 0) return false;
        if (outgoing.estado === ESTADOS.AGARRANDO || outgoing.estado === ESTADOS.AGARRADO) return false;

        const cdKey = slot === 2 ? "p2TagCooldown" : "p1TagCooldown";
        if ((t2[cdKey] || 0) > 0) {
            if (isFighterHumanControlled(outgoing)) {
                spawnFloatingText(outgoing.x, outgoing.y - 68, `[${getFighterKeyLabel(outgoing, "targetLock", "Q")}] TROCA (${t2[cdKey].toFixed(1)}s)`, "#7dd3fc", 12);
            }
            return false;
        }

        if (t2.activeAssist && t2.activeAssist.partner === incoming) {
            t2.activeAssist = null;
        }

        const posX = outgoing.x;
        const posY = outgoing.y;
        const facing = outgoing.facing || (slot === 2 ? -1 : 1);
        cleanOutgoingFighterState(outgoing);

        incoming.x = clamp(posX, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
        incoming.y = clamp(posY, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - incoming.radius);
        incoming.vx = 0;
        incoming.vy = 0;
        incoming.speed = 0;
        incoming.facing = facing;
        incoming.estado = ESTADOS.LIVRE;
        incoming.invulnTimer = Math.max(incoming.invulnTimer || 0, 0.28);
        incoming.teleportVisualTimer = 0.24;
        incoming.floatOffsetY = 0;
        incoming.tilt = 0;
        incoming.spinAngle = 0;

        if (slot === 2) {
            t2.p2ActiveIdx = partnerIdx;
            gameState.enemy = incoming;
        } else {
            t2.p1ActiveIdx = partnerIdx;
            gameState.player = incoming;
        }
        const tagCd = (CONFIG.TAG_2V2 && CONFIG.TAG_2V2.tagCooldown) || 5.0;
        t2[cdKey] = tagCd;

        retargetProjectilesAndBeams(outgoing, incoming);

        const col = slot === 1 ? "#38bdf8" : "#f472b6";
        spawnAfterimage(outgoing, 0.28, col);
        spawnShockwave(incoming.x, incoming.y, 12, 92, col, 0.24);
        spawnTeleportLines(outgoing.x - facing * 28, outgoing.y, incoming.x, incoming.y);
        spawnImpactSparks(incoming.x, incoming.y, "#e0f2fe", 16);
        if (typeof DA.playSfx === "function") DA.playSfx("tag_switch");
        spawnBanner("TROCA DE DUPLA!", col);
        spawnFloatingText(incoming.x, incoming.y - 78, `${incoming.nome} ENTROU!`, col, 15);
        logBattleEvent(
            getFighterLogLabel(incoming),
            getFighterLogLabel(outgoing),
            "Troca de Dupla",
            `${outgoing.nome} -> ${incoming.nome}`,
            0,
            0,
            ["tag2v2"]
        );
        return true;
    }

    function forcedTagOnKO(teamNum, defeatedFighter, partner, partnerIdx) {
        const t2 = gameState.team2v2;
        if (!t2 || !t2.active || !defeatedFighter || !partner) return false;
        const slot = teamNum === 2 ? 2 : 1;

        defeatedFighter.hp = 0;
        defeatedFighter.knockedOut = true;
        defeatedFighter.estado = ESTADOS.KNOCKBACK;
        cleanOutgoingFighterState(defeatedFighter);
        gameState.beamClash = null;

        if (t2.activeAssist && t2.activeAssist.partner === partner) {
            t2.activeAssist = null;
        }

        const posX = clamp(defeatedFighter.x, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
        const posY = clamp(defeatedFighter.y, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - partner.radius);
        partner.x = posX;
        partner.y = posY;
        partner.vx = 0;
        partner.vy = 0;
        partner.speed = 0;
        partner.facing = defeatedFighter.facing || (slot === 2 ? -1 : 1);
        partner.estado = ESTADOS.LIVRE;
        partner.invulnTimer = Math.max(partner.invulnTimer || 0, 0.50);
        partner.teleportVisualTimer = 0.28;
        partner.floatOffsetY = 0;
        partner.tilt = 0;
        partner.spinAngle = 0;

        if (slot === 2) {
            t2.p2ActiveIdx = partnerIdx;
            gameState.enemy = partner;
        } else {
            t2.p1ActiveIdx = partnerIdx;
            gameState.player = partner;
        }

        retargetProjectilesAndBeams(defeatedFighter, partner);

        const col = slot === 1 ? "#38bdf8" : "#f472b6";
        spawnAfterimage(defeatedFighter, 0.34, "#ef4444");
        spawnShockwave(partner.x, partner.y, 14, 125, "#fde047", 0.30);
        spawnShockwave(partner.x, partner.y, 8, 86, col, 0.22);
        spawnImpactSparks(partner.x, partner.y, "#fde047", 24);
        addScreenShake(12.0, 0.28);
        gameState.hitstop = Math.max(gameState.hitstop, 0.10);
        if (typeof DA.playSfx === "function") DA.playSfx("tag_switch");
        spawnBanner("PARCEIRO ASSUME A LUTA!", "#fde047");
        spawnFloatingText(partner.x, partner.y - 84, `${defeatedFighter.nome} K.O.! ${partner.nome} ASSUME!`, "#fde047", 15);
        logBattleEvent(
            getFighterLogLabel(partner),
            getFighterLogLabel(defeatedFighter),
            "Troca de Emergência (K.O.)",
            `${defeatedFighter.nome} abatido — ${partner.nome} assume a luta`,
            0,
            0,
            ["tag2v2", "ko"]
        );
        return true;
    }

    function firePartnerAssistSkill(assist) {
        if (!assist || !assist.partner) return;
        const partner = assist.partner;
        const teamNum = assist.teamNum === 2 ? 2 : 1;
        const opp = teamNum === 2 ? gameState.player : gameState.enemy;
        const skill = assist.skill || getEspecialSkill(partner);
        const perfil = getPerfil(partner);

        let dirX = partner.facing || (teamNum === 2 ? -1 : 1);
        let dirY = 0;
        if (opp && !opp.knockedOut) {
            const dx = opp.x - partner.x;
            const dy = (opp.y + (opp.floatOffsetY || 0)) - (partner.y + (partner.floatOffsetY || 0));
            const dist = Math.hypot(dx, dy) || 1;
            dirX = dx / dist;
            dirY = dy / dist;
            partner.facing = dirX >= 0 ? 1 : -1;
        }
        const angle = Math.atan2(dirY, dirX);
        partner.beamAngle = angle;

        if (skill.tipo === "cortante") {
            fireCuttingDisc(partner, skill, opp, dirX, dirY, false);
            spawnFloatingText(partner.x, partner.y - 62, `${skill.nome}!`, skill.corAura || "#ec4899", 14);
            return;
        }

        if (skill.tipo === "esfera") {
            fireEnergySphere(partner, skill, opp, dirX, dirY, false);
            spawnFloatingText(partner.x, partner.y - 62, `${skill.nome}!`, skill.corAura || "#ef4444", 14);
            return;
        }

        if (skill.tipo === "rajada_rapida") {
            const qtd = clamp((skill.qtdProjeteis || 4), 1, 5);
            const interval = Math.min(0.085, (skill.intervaloDisparo || 0.085));
            partner.salvoSkill = skill;
            partner.salvoTarget = opp;
            partner.salvoInterval = interval;
            partner.salvoDirX = dirX;
            partner.salvoDirY = dirY;
            partner.salvoComboCancel = false;
            partner.salvoIsUltimate = false;
            partner.salvoUltOpts = null;
            partner.salvoRemaining = qtd - 1;
            partner.salvoTimer = interval;
            fireRapidBarrageShot(partner, skill, opp, dirX, dirY, false);
            spawnFloatingText(partner.x, partner.y - 62, `${skill.nome}!`, skill.corAura || "#38bdf8", 14);
            return;
        }

        if (skill.tipo === "explosao_area") {
            const radius = lerp(skill.raioBase || 145, skill.raioMax || 230, 0.65) * (perfil.especialLarguraMult || 1.0);
            const damage = Math.round((skill.danoBase || 20) * (perfil.especialDanoMult || 1.0) * getClasse(partner).danoEnergia);
            const cx = partner.x;
            const cy = partner.y + (partner.floatOffsetY || 0);
            if (opp && !opp.knockedOut && opp.invulnTimer <= 0 && opp.estado !== ESTADOS.AGARRADO) {
                const odx = opp.x - cx;
                const ody = (opp.y + (opp.floatOffsetY || 0)) - cy;
                const odist = Math.hypot(odx, ody);
                if (odist <= radius + opp.radius) {
                    const nx = odist > 1 ? (odx / odist) : partner.facing;
                    const ny = odist > 1 ? (ody / odist) : -0.35;
                    const dealt = applyDamage(opp, partner, {
                        rawDamage: damage,
                        guardDamage: CONFIG.danoGuarda.especialToqueI,
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: `${skill.nome} (Assistência)`,
                        extraTags: ["area", "tag2v2"],
                        knockbackX: nx * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 1.1,
                        knockbackY: ny * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.5 - 70,
                        hitstun: 0.65,
                        hitstop: 0.08,
                        forceKnockback: true,
                        shake: 12.0,
                        impactColor: skill.corAura,
                        impactX: opp.x,
                        impactY: opp.y
                    });
                    if (dealt > 0) registerComboHit(dealt, partner, opp);
                }
            }
            if (typeof DA.applyShockwaveToDragonBalls === "function") {
                DA.applyShockwaveToDragonBalls(cx, cy, radius, 820);
            }
            if (typeof DA.spawnAreaExplosion === "function") {
                DA.spawnAreaExplosion(cx, cy, radius, skill.corAura, skill.corNucleo);
            }
            if (typeof DA.playSfx === "function") {
                DA.playSfx("area_explosion");
                if (skill.id === "colossal_slash") {
                    DA.playSfx("jiren_power");
                }
            }
            return;
        }

        // Padrão: Feixe ou Perfurante
        const physScale = partner.escalaFisica || 1.0;
        const ox = partner.x + Math.cos(angle) * (32 * physScale);
        const mouthLift = skill.id === "chou_makouhou" ? (-22 * physScale) : 0;
        const oy = partner.y + (partner.floatOffsetY || 0) + mouthLift + Math.sin(angle) * (32 * physScale);
        const isPerfurante = skill.tipo === "perfurante";
        const baseHalfW = (isPerfurante && skill.larguraFina)
            ? skill.larguraFina
            : (skill.larguraFeixe || CONFIG.ESPECIAL_I.BEAM_HALF_WIDTH);
        const baseExtSpd = (isPerfurante && skill.velocidadeExtensao)
            ? skill.velocidadeExtensao
            : CONFIG.ESPECIAL_I.BEAM_EXTEND_SPEED;
        const beamLife = Math.min(CONFIG.ESPECIAL_I.BEAM_DURATION, Math.max(0.45, assist.timer + 0.05));

        partner.estado = ESTADOS.DISPARANDO_BEAM;
        const assistPen = skill.penetracaoDefesa !== undefined ? skill.penetracaoDefesa : (skill.ignoraGuardaPct || 0);
        gameState.beams.push({
            tipo: skill.tipo || "feixe",
            isAssist: true,
            isFlame: skill.id === "chama_demoniaca",
            owner: partner,
            target: opp,
            x: ox,
            y: oy,
            angle,
            currentLength: 90,
            maxLength: skill.alcanceMax || CONFIG.ESPECIAL_I.BEAM_MAX_LENGTH,
            halfWidth: baseHalfW * (perfil.especialLarguraMult || 1.0),
            extendSpeed: baseExtSpd * (perfil.especialVelMult || 1.0),
            penetracaoDefesa: clamp(assistPen + (perfil.especialPenetracaoBonus || 0), 0, 0.85),
            life: beamLife,
            maxLife: beamLife,
            hitDone: false,
            resolved: false,
            lockPerdido: false,
            isComboCancel: false,
            isLongRangeMago: false,
            skillName: skill.nome,
            damage: Math.round(skill.danoBase * (perfil.especialDanoMult || 1.0) * getClasse(partner).danoEnergia),
            coreColor: skill.corNucleo,
            auraColor: skill.corAura,
            mouthLift
        });

        spawnShockwave(ox, oy, 10, 68, skill.corAura, 0.22);
        spawnFloatingText(partner.x, partner.y - 62, `${skill.nome}!`, skill.corAura || "#38bdf8", 14);
        if (typeof DA.playSfx === "function") {
            DA.playSfx("beam_fire", { piercing: isPerfurante, isImperial: skill.id === "raio_imperial" });
        }
    }

    function triggerPartnerAssist(teamNum = 1) {
        const t2 = gameState.team2v2;
        if (!t2 || !t2.active || gameState.matchOver || gameState.beamClash) return false;
        if (t2.activeAssist) return false;

        const slot = teamNum === 2 ? 2 : 1;
        const fighters = slot === 2 ? t2.p2Fighters : t2.p1Fighters;
        const activeIdx = slot === 2 ? (t2.p2ActiveIdx || 0) : (t2.p1ActiveIdx || 0);
        const partnerIdx = activeIdx === 0 ? 1 : 0;
        const active = fighters[activeIdx];
        const partner = fighters[partnerIdx];
        const target = slot === 2 ? gameState.player : gameState.enemy;
        if (!active || !partner || partner.knockedOut || partner.hp <= 0) return false;

        const cdKey = slot === 2 ? "p2AssistCooldown" : "p1AssistCooldown";
        if ((t2[cdKey] || 0) > 0) {
            if (isFighterHumanControlled(active)) {
                spawnFloatingText(active.x, active.y - 68, `[${getFighterKeyLabel(active, "targetLock", "Q")}] ASSIST (${t2[cdKey].toFixed(1)}s)`, "#fde047", 12);
            }
            return false;
        }

        const cfgTag = CONFIG.TAG_2V2 || {};
        const kiCost = cfgTag.assistKiCost !== undefined ? cfgTag.assistKiCost : 25;
        if (active.ki < kiCost) {
            triggerInsufficientKi(active, kiCost);
            return false;
        }

        active.ki = Math.max(0, active.ki - kiCost);
        t2[cdKey] = cfgTag.assistCooldown !== undefined ? cfgTag.assistCooldown : 7.0;

        const dirToTarget = target && target.x < active.x ? -1 : 1;
        const spawnX = clamp(active.x - dirToTarget * 78, CONFIG.ARENA.WALL_MARGIN + 20, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN - 20);
        const spawnY = clamp(active.y - 36, CONFIG.ARENA.CEILING_MARGIN + 20, CONFIG.ARENA.GROUND_Y - partner.radius);
        partner.x = spawnX;
        partner.y = spawnY;
        partner.vx = 0;
        partner.vy = 0;
        partner.speed = 0;
        partner.floatOffsetY = 0;
        partner.tilt = 0;
        partner.spinAngle = 0;
        partner.facing = target ? (target.x >= partner.x ? 1 : -1) : dirToTarget;
        partner.estado = ESTADOS.PREPARANDO_I;
        partner.salvoRemaining = 0;
        partner.salvoTimer = 0;

        const dur = cfgTag.assistDuration !== undefined ? cfgTag.assistDuration : 0.95;
        const skill = getEspecialSkill(partner);
        t2.activeAssist = {
            teamNum: slot,
            partner,
            ownerActive: active,
            target,
            timer: dur,
            maxTimer: dur,
            fired: false,
            skill,
            x: spawnX,
            y: spawnY,
            facing: partner.facing
        };

        const col = slot === 1 ? "#38bdf8" : "#f472b6";
        spawnShockwave(spawnX, spawnY, 12, 84, col, 0.24);
        spawnTeleportLines(active.x, active.y, spawnX, spawnY);
        spawnImpactSparks(spawnX, spawnY, "#fde047", 14);
        if (typeof DA.playSfx === "function") DA.playSfx("partner_assist");
        spawnBanner("ASSISTÊNCIA DE DUPLA!", col);
        logBattleEvent(
            getFighterLogLabel(partner),
            getFighterLogLabel(target),
            `Assistência (${skill.nome})`,
            `${partner.nome} entrou para apoiar ${active.nome}`,
            0,
            0,
            ["tag2v2"]
        );
        return true;
    }

    function applyTeamHealShare(fighter) {
        const t2 = gameState.team2v2;
        if (!t2 || !t2.active || !fighter) return 0;
        const slot = getFighterSlot(fighter);
        const fighters = slot === 2 ? t2.p2Fighters : t2.p1Fighters;
        const activeIdx = slot === 2 ? (t2.p2ActiveIdx || 0) : (t2.p1ActiveIdx || 0);
        if (fighters[activeIdx] !== fighter) return 0;
        const partner = fighters[activeIdx === 0 ? 1 : 0];
        if (!partner || partner.knockedOut || partner.hp <= 0 || partner.hp >= partner.hpMax) return 0;

        const pct = (CONFIG.TAG_2V2 && CONFIG.TAG_2V2.teamHealSharePct) || 0.10;
        const barSize = partner.hpBarSize || partner.hpMax || 100;
        const healAmount = Math.max(1, Math.round(barSize * pct));
        const actualHeal = Math.max(0, Math.min(partner.hpMax, partner.hp + healAmount) - partner.hp);
        partner.hp = Math.min(partner.hpMax, partner.hp + healAmount);
        if (actualHeal > 0) {
            spawnFloatingText(fighter.x, fighter.y - 102, `+${Math.round(actualHeal)} HP PARCEIRO!`, "#4ade80", 13);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(partner),
                "Suporte de Equipe",
                `${partner.nome} recebeu +${Math.round(actualHeal)} HP na reserva`,
                0,
                0,
                ["tag2v2", "cura"]
            );
        }
        return actualHeal;
    }

    function updateTeam2v2(dt) {
        const t2 = gameState.team2v2;
        if (!t2 || !t2.active) return;
        if (t2.simultaneous && !t2.storyRelayAllowed) return;

        if (t2.p1TagCooldown > 0) t2.p1TagCooldown = Math.max(0, t2.p1TagCooldown - dt);
        if (t2.p2TagCooldown > 0) t2.p2TagCooldown = Math.max(0, t2.p2TagCooldown - dt);
        if (t2.p1AssistCooldown > 0) t2.p1AssistCooldown = Math.max(0, t2.p1AssistCooldown - dt);
        if (t2.p2AssistCooldown > 0) t2.p2AssistCooldown = Math.max(0, t2.p2AssistCooldown - dt);

        if (t2.activeAssist) {
            const assist = t2.activeAssist;
            const partner = assist.partner;
            assist.timer -= dt;
            if (!assist.fired && assist.timer <= assist.maxTimer - 0.12) {
                assist.fired = true;
                firePartnerAssistSkill(assist);
            }
            if (partner && partner.salvoRemaining > 0) {
                partner.salvoTimer -= dt;
                while (partner.salvoRemaining > 0 && partner.salvoTimer <= 0) {
                    fireRapidBarrageShot(
                        partner,
                        partner.salvoSkill || assist.skill,
                        partner.salvoTarget || (assist.teamNum === 2 ? gameState.player : gameState.enemy),
                        partner.salvoDirX,
                        partner.salvoDirY,
                        false
                    );
                    partner.salvoRemaining -= 1;
                    partner.salvoTimer += (partner.salvoInterval || 0.085);
                }
            }
            if (assist.timer <= 0 || gameState.matchOver || !partner || partner.knockedOut) {
                if (partner) {
                    const col = assist.teamNum === 1 ? "#38bdf8" : "#f472b6";
                    spawnAfterimage(partner, 0.22, col);
                    spawnShockwave(partner.x, partner.y, 10, 62, col, 0.20);
                    partner.salvoRemaining = 0;
                    partner.salvoTimer = 0;
                    if (!partner.knockedOut) partner.estado = ESTADOS.LIVRE;
                }
                t2.activeAssist = null;
            }
        }

        if (!gameState.matchOver && !gameState.beamClash) {
            const cfgTag = CONFIG.TAG_2V2 || {};
            const benchKiRate = cfgTag.benchKiRegenPerSec !== undefined ? cfgTag.benchKiRegenPerSec : 2.5;
            const benchDefRate = cfgTag.benchDefRegenPerSec !== undefined ? cfgTag.benchDefRegenPerSec : 4.5;
            for (const [fighters, activeIdx] of [[t2.p1Fighters, t2.p1ActiveIdx], [t2.p2Fighters, t2.p2ActiveIdx]]) {
                if (!Array.isArray(fighters)) continue;
                const bench = fighters[activeIdx === 0 ? 1 : 0];
                if (!bench || bench.knockedOut || bench.hp <= 0) continue;
                bench.ki = Math.min(bench.kiMax, bench.ki + benchKiRate * dt);
                bench.defesa = Math.min(bench.defesaMax, bench.defesa + benchDefRate * dt);
                if (bench.defesaExausta && bench.defesa >= bench.raca.defesaExaustaoMin) {
                    bench.defesaExausta = false;
                }
                bench.hpTrail = lerp(bench.hpTrail, bench.hp, clamp(4.2 * dt, 0, 1));
            }
        }
    }

    // ==========================================
    // 3b. SISTEMA DE FUSÃO EM COMBATE (v13.5)
    // ==========================================
    function clearFighterStatesForFusion(f) {
        if (!f) return;
        cancelGenkiChargeIfInterrupted(f);
        clearElasticArm(f, true);
        clearHeavyUIfInterrupted(f, false, false);
        if (f.grabTarget) {
            f.grabTarget.estado = ESTADOS.LIVRE;
            f.grabTarget = null;
            f.grabPhase = 0;
        }
        const activeList = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        for (const other of activeList) {
            if (other && other.grabTarget === f) {
                other.grabTarget = null;
                other.grabPhase = 0;
                if (!other.knockedOut && other.estado === ESTADOS.AGARRANDO) {
                    other.estado = ESTADOS.LIVRE;
                }
            }
        }
        f.oMenuOpen = false;
        f.oHoldTime = 0;
        f.fusionMenuOpen = false;
        f.fusionMenuOptions = [];
        f.fusionMenuTimer = 0;
        f.salvoRemaining = 0;
        f.salvoTimer = 0;
        f.salvoSkill = null;
        f.salvoTarget = null;
        f.beamPrepPending = false;
        f.pendingMeleeAttempt = false;
        f.aiChargingKi = false;
        f.attackTimer = 0;
        f.vx = 0;
        f.vy = 0;
        f.speed = 0;
        f.estado = ESTADOS.LIVRE;
    }

    function startTeamFusion(fighter, method = null) {
        if (!fighter || fighter.knockedOut || fighter.estado === ESTADOS.KO) return false;
        if (fighter.fusionSequenceLock || fighter.isFusedInMatch) return false;
        if (gameState.matchOver || gameState.beamClash) return false;
        if (gameState.countdown && gameState.countdown.active) return false;

        if (!gameState.fusionState) {
            gameState.fusionState = createEmptyFusionStateSafe();
        }
        const teamKey = fighter.team === "B" ? "B" : "A";
        const fs = gameState.fusionState[teamKey];
        if (!fs || fs.active || fs.inSequence || (fs.cooldownAfterSplit || 0) > 0) return false;

        const avail = typeof DA.getAvailableFusions === "function" ? DA.getAvailableFusions(fighter) : [];
        if (!Array.isArray(avail) || avail.length === 0) return false;

        const wantedMethod = method ? String(method).toUpperCase() : null;
        const recipe = wantedMethod
            ? avail.find((r) => r && String(r.method).toUpperCase() === wantedMethod)
            : (avail.length === 1 ? avail[0] : null);
        if (!recipe) return false;

        const partner = typeof DA.getFusionPartner === "function" ? DA.getFusionPartner(fighter) : null;
        if (!partner || partner.knockedOut || partner.estado === ESTADOS.KO || partner.fusionSequenceLock) return false;

        const midX = (fighter.x + partner.x) * 0.5;
        const midY = (fighter.y + partner.y) * 0.5;
        const seqDur = 1.5;

        fs.active = true;
        fs.inSequence = true;
        fs.method = recipe.method;
        fs.recipe = recipe;
        fs.permanent = !Number.isFinite(recipe.duracao);
        fs.timer = recipe.duracao;
        fs.maxTimer = recipe.duracao;
        fs.originalFighters = [fighter, partner];
        fs.fusedFighter = null;
        fs.sequenceTimer = seqDur;
        fs.sequenceDuration = seqDur;
        fs.midX = midX;
        fs.midY = midY;
        fs.flashTriggered = false;

        clearFighterStatesForFusion(fighter);
        clearFighterStatesForFusion(partner);
        fighter.fusionSequenceLock = true;
        partner.fusionSequenceLock = true;
        fighter.invulnTimer = Math.max(fighter.invulnTimer || 0, 1.8);
        partner.invulnTimer = Math.max(partner.invulnTimer || 0, 1.8);
        fighter.facing = partner.x >= fighter.x ? 1 : -1;
        partner.facing = fighter.x >= partner.x ? 1 : -1;

        if (typeof DA.playSfx === "function") DA.playSfx("fusion_start");
        const bannerCol = recipe.method === "POTARA" ? "#facc15" : "#38bdf8";
        spawnBanner(recipe.banner || (recipe.method === "POTARA" ? "FUSÃO POTARA!" : "FUSÃO METAMORU!"), bannerCol);
        logBattleEvent(
            getFighterLogLabel(fighter),
            getFighterLogLabel(partner),
            "FUSÃO INICIADA",
            `${recipe.nome || recipe.method} em andamento`,
            0,
            0,
            ["fusao"]
        );
        return true;
    }

    function finalizeTeamFusion(teamKey, fs) {
        const [f1, f2] = fs.originalFighters || [];
        const recipe = fs.recipe;
        if (!f1 || !f2 || !recipe) {
            if (f1) f1.fusionSequenceLock = false;
            if (f2) f2.fusionSequenceLock = false;
            fs.active = false;
            fs.inSequence = false;
            return false;
        }

        const resolveChar = typeof DA.getPersonagemById === "function"
            ? DA.getPersonagemById
            : (id) => (Array.isArray(PERSONAGENS) ? PERSONAGENS.find((c) => c && c.id === id) : null);
        const ch = resolveChar(recipe.resultId);
        if (!ch) {
            f1.fusionSequenceLock = false;
            f2.fusionSequenceLock = false;
            fs.active = false;
            fs.inSequence = false;
            return false;
        }

        if (teamKey === "A") {
            gameState._matchFusionsP1 = (gameState._matchFusionsP1 || 0) + 1;
        }
        const raca = RACAS[ch.racaId] || RACAS.saiyajin;
        const classe = CLASSES[ch.classeId] || CLASSES.guerreiro;
        const isHuman = Boolean(f1.isHuman || f2.isHuman);
        const humanSlot = f1.isHuman ? f1.humanSlot : (f2.isHuman ? f2.humanSlot : 0);
        const slotId = f1.slotId || (teamKey === "A" ? "A1" : "B1");
        const targetId = f1.targetId || f2.targetId || (teamKey === "A" ? "B1" : "A1");
        const facing = f1.facing || (teamKey === "A" ? 1 : -1);

        const fused = initFighterMatchDefaults(DA.createFighter(raca, fs.midX, fs.midY, facing, 1.0, classe, ch, {
            team: teamKey,
            slotId,
            isHuman,
            humanSlot,
            targetId
        }));
        fused.isFusedInMatch = true;
        fused.fusionMethod = fs.method;
        fused.fusionSequenceLock = false;
        fused.invulnTimer = 0.5;

        // v16.2a: fusão = 2x as barras da partida (máx. 5 barras visuais), mantendo o HP total proporcional
        const fusionBaseBar = fused.hpBarSize || fused.hpMax || 100;
        const fusionMatchBars = Math.max(1, fused.hpBarsCount || 1);
        const fusionBars = Math.min(5, 2 * fusionMatchBars);
        const hpBarSize = (2 * fusionMatchBars * fusionBaseBar) / fusionBars;
        const fusionHpMax = hpBarSize * fusionBars;
        const combinedHp = Math.min(fusionHpMax, (Math.max(1, f1.hp) + Math.max(1, f2.hp)) * 1.10);
        const fusionBarsNow = Math.max(1, Math.ceil(combinedHp / hpBarSize));
        fused.hpBarSize = hpBarSize;
        fused.hpBarsMax = fusionBars;
        fused.hpBarScale = (2 * fusionMatchBars) / fusionBars;
        fused.hpBarsCount = fusionBarsNow;
        fused.hpMax = fusionHpMax;
        fused.maxHp = fused.hpMax;
        fused.hp = combinedHp;
        fused.hpTrail = combinedHp;
        fused.defesa = fused.defesaMax;
        fused.defesaExausta = false;
        fused.ki = fused.kiMax || 100;

        if (recipe.autoTransformForm > 0) {
            const cfgO = getSkillOConfig(fused);
            if (cfgO && Array.isArray(cfgO.formas) && cfgO.formas[recipe.autoTransformForm]) {
                applyFighterForm(fused, recipe.autoTransformForm, cfgO);
                fused.hpBarSize = hpBarSize;
                fused.hpBarsCount = fusionBarsNow;
                fused.hpMax = fusionHpMax;
                fused.maxHp = fused.hpMax;
                fused.hp = Math.min(fused.hpMax, combinedHp);
                fused.hpTrail = fused.hp;
            }
        }

        f1.fusionSequenceLock = false;
        f2.fusionSequenceLock = false;

        if (Array.isArray(gameState.fighters)) {
            const firstIdx = gameState.fighters.findIndex((x) => x === f1 || x === f2);
            const filtered = gameState.fighters.filter((x) => x !== f1 && x !== f2);
            if (firstIdx >= 0 && firstIdx <= filtered.length) {
                filtered.splice(firstIdx, 0, fused);
            } else {
                filtered.push(fused);
            }
            gameState.fighters = filtered;
        }

        const t2 = gameState.team2v2;
        if (t2 && t2.active) {
            if (teamKey === "A") {
                t2.p1Fighters = [fused];
                t2.p1ActiveIdx = 0;
            } else {
                t2.p2Fighters = [fused];
                t2.p2ActiveIdx = 0;
            }
        }

        const f1Slot = f1.slotId;
        const f2Slot = f2.slotId;
        for (const other of (gameState.fighters || [])) {
            if (!other || other.team === teamKey) continue;
            if ((f1Slot && other.targetId === f1Slot) || (f2Slot && other.targetId === f2Slot)) {
                other.targetId = fused.slotId;
            }
        }
        for (const pr of (gameState.projectiles || [])) {
            if (pr && (pr.target === f1 || pr.target === f2)) {
                pr.target = fused;
            }
        }
        for (const bm of (gameState.beams || [])) {
            if (bm && (bm.target === f1 || bm.target === f2)) {
                bm.target = fused;
            }
        }

        fs.fusedFighter = fused;
        fs.inSequence = false;

        if (typeof DA.resetAIRuntime === "function") {
            DA.resetAIRuntime(fused);
        }
        syncLegacyAliases();

        const opp = getOpponent(fused);
        if (opp) {
            fused.facing = opp.x >= fused.x ? 1 : -1;
            if (opp.slotId) fused.targetId = opp.slotId;
        }

        const fxCol = fs.method === "POTARA" ? "#facc15" : "#38bdf8";
        spawnShockwave(fs.midX, fs.midY, 24, 240, fxCol, 0.38);
        spawnImpactSparks(fs.midX, fs.midY, "#ffffff", 32);
        spawnFloatingText(fused.x, fused.y - 84, `${fused.nome}!`, "#fde047", 18);
        logBattleEvent(
            getFighterLogLabel(fused),
            "EQUIPE",
            "FUSÃO COMPLETA",
            `${f1.nome} + ${f2.nome} -> ${fused.nome} (${fs.method})`,
            0,
            0,
            ["fusao"]
        );
        return true;
    }

    function splitTeamFusion(teamKey) {
        const tKey = teamKey === "B" ? "B" : "A";
        const fs = gameState.fusionState && gameState.fusionState[tKey];
        if (!fs || !fs.active) return false;

        const [f1, f2] = fs.originalFighters || [];
        const fused = fs.fusedFighter;
        if (!f1 || !f2 || !fused) {
            fs.active = false;
            fs.inSequence = false;
            fs.fusedFighter = null;
            fs.originalFighters = [];
            return false;
        }

        if (typeof DA.playSfx === "function") DA.playSfx("fusion_split");
        if (typeof DA.spawnFusionSplitEffect === "function") {
            DA.spawnFusionSplitEffect(fused.x, fused.y + (fused.floatOffsetY || 0), fs.method);
        } else {
            spawnShockwave(fused.x, fused.y, 16, 180, "#f97316", 0.34);
            spawnImpactSparks(fused.x, fused.y, "#fde047", 28);
        }
        spawnBanner("FUSÃO ENCERRADA!", "#f97316");

        if (gameState.beamClash && (gameState.beamClash.f1 === fused || gameState.beamClash.f2 === fused)) {
            const other = gameState.beamClash.f1 === fused ? gameState.beamClash.f2 : gameState.beamClash.f1;
            if (other && other.estado === ESTADOS.BEAM_CLASH) other.estado = ESTADOS.LIVRE;
            gameState.beamClash = null;
        }

        const totalOrigMax = Math.max(1, (f1.hpMax || 100) + (f2.hpMax || 100));
        const remHp = Math.max(0, fused.hp || 0);
        const minX = CONFIG.ARENA.WALL_MARGIN;
        const maxX = CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN;
        const minY = CONFIG.ARENA.CEILING_MARGIN;

        const offsets = [-55, 55];
        [f1, f2].forEach((orig, idx) => {
            const share = (orig.hpMax || 100) / totalOrigMax;
            orig.hp = clamp(Math.round(remHp * share), 1, orig.hpMax || 100);
            orig.hpTrail = orig.hp;
            orig.x = clamp(fused.x + offsets[idx], minX, maxX);
            orig.y = clamp(fused.y, minY, CONFIG.ARENA.GROUND_Y - (orig.radius || 34));
            orig.vx = idx === 0 ? -140 : 140;
            orig.vy = -60;
            orig.speed = Math.hypot(orig.vx, orig.vy);
            orig.floatOffsetY = 0;
            orig.tilt = 0;
            orig.spinAngle = 0;
            orig.facing = fused.facing || (tKey === "A" ? 1 : -1);
            orig.fusionSequenceLock = false;
            orig.isFusedInMatch = false;
            orig.fusionMethod = null;
            orig.knockedOut = false;
            orig.estado = ESTADOS.LIVRE;
            orig.invulnTimer = 0.6;
            orig.hitstunTimer = 0;
            orig.knockbackTimer = 0;
            orig.stunTimer = 0;
            orig.attackTimer = 0;
            orig.oMenuOpen = false;
            orig.oHoldTime = 0;
            orig.fusionMenuOpen = false;
            orig.fusionMenuOptions = [];
            orig.fusionMenuTimer = 0;
            orig.grabTarget = null;
            orig.grabPhase = 0;
            orig.elasticArm = null;
            orig.salvoRemaining = 0;
            orig.salvoTimer = 0;
            orig.ki = Math.min(orig.kiMax || 100, Math.max(orig.ki || 0, Math.round((fused.ki || 0) * 0.5)));
            orig.defesa = Math.min(orig.defesaMax || 100, Math.max(orig.defesa || 0, Math.round((orig.defesaMax || 100) * 0.6)));
            orig.defesaExausta = false;
        });

        if (Array.isArray(gameState.fighters)) {
            const idx = gameState.fighters.indexOf(fused);
            if (idx >= 0) {
                gameState.fighters.splice(idx, 1, f1, f2);
            } else {
                gameState.fighters.push(f1, f2);
            }
        }

        const t2 = gameState.team2v2;
        if (t2 && t2.active) {
            if (tKey === "A") {
                t2.p1Fighters = [f1, f2];
                t2.p1ActiveIdx = 0;
            } else {
                t2.p2Fighters = [f1, f2];
                t2.p2ActiveIdx = 0;
            }
        }

        for (const other of (gameState.fighters || [])) {
            if (!other || other.team === tKey) continue;
            if (other.targetId === fused.slotId && f1.slotId) {
                other.targetId = f1.slotId;
            }
        }
        for (const pr of (gameState.projectiles || [])) {
            if (pr && pr.target === fused) pr.target = f1;
        }
        for (const bm of (gameState.beams || [])) {
            if (bm && bm.target === fused) bm.target = f1;
        }

        fs.active = false;
        fs.inSequence = false;
        fs.method = null;
        fs.recipe = null;
        fs.timer = 0;
        fs.maxTimer = 0;
        fs.permanent = false;
        fs.originalFighters = [];
        fs.fusedFighter = null;
        fs.sequenceTimer = 0;
        fs.flashTriggered = false;
        fs.cooldownAfterSplit = 20;

        if (typeof DA.resetAIRuntime === "function") {
            DA.resetAIRuntime(f1);
            DA.resetAIRuntime(f2);
        }
        syncLegacyAliases();

        logBattleEvent(
            getFighterLogLabel(fused),
            "EQUIPE",
            "SEPARAÇÃO",
            `Fusão encerrada -> ${f1.nome} & ${f2.nome}`,
            0,
            0,
            ["fusao"]
        );
        return true;
    }

    function updateFusionSystem(dt) {
        const activeList = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);

        for (const f of activeList) {
            if (!f || !f.fusionMenuOpen) continue;
            f.fusionMenuTimer = Math.max(0, (f.fusionMenuTimer || 0) - dt);
            if (f.fusionMenuTimer <= 0 || f.knockedOut || f.estado === ESTADOS.KO || gameState.matchOver) {
                f.fusionMenuOpen = false;
                f.fusionMenuOptions = [];
                f.fusionMenuTimer = 0;
            }
        }

        if (!gameState.fusionState || gameState.matchOver) return;

        for (const teamKey of ["A", "B"]) {
            const fs = gameState.fusionState[teamKey];
            if (!fs) continue;
            if (fs.cooldownAfterSplit > 0) {
                fs.cooldownAfterSplit = Math.max(0, fs.cooldownAfterSplit - dt);
            }
            if (!fs.active) continue;

            if (fs.inSequence) {
                fs.sequenceTimer -= dt;
                const [f1, f2] = fs.originalFighters || [];
                const dur = fs.sequenceDuration || 1.5;
                const progress = clamp(1 - (Math.max(0, fs.sequenceTimer) / dur), 0, 1);
                const glideFactor = clamp(dt * (4.5 + progress * 8.0), 0, 1);
                for (const orig of [f1, f2]) {
                    if (!orig) continue;
                    orig.invulnTimer = Math.max(orig.invulnTimer || 0, 0.35);
                    orig.x = lerp(orig.x, fs.midX, glideFactor);
                    orig.y = lerp(orig.y, fs.midY, glideFactor);
                    orig.floatOffsetY = 0;
                    orig.vx = 0;
                    orig.vy = 0;
                    orig.speed = 0;
                    orig.tilt = 0;
                    orig.spinAngle = 0;
                    if (orig === f1 && f2) orig.facing = fs.midX >= orig.x ? 1 : -1;
                    if (orig === f2 && f1) orig.facing = fs.midX >= orig.x ? 1 : -1;
                }

                if (fs.sequenceTimer <= 0.25 && !fs.flashTriggered) {
                    fs.flashTriggered = true;
                    if (typeof DA.playSfx === "function") DA.playSfx("fusion_flash");
                    if (typeof DA.spawnFusionFlash === "function") {
                        DA.spawnFusionFlash(fs.midX, fs.midY, fs.method);
                    } else {
                        spawnShockwave(fs.midX, fs.midY, 20, 260, "#ffffff", 0.35);
                        spawnImpactSparks(fs.midX, fs.midY, "#fde047", 40);
                    }
                    addScreenShake(12.0, 0.30);
                }

                if (fs.sequenceTimer <= 0) {
                    finalizeTeamFusion(teamKey, fs);
                }
            } else if (!fs.permanent) {
                fs.timer -= dt;
                if (fs.timer <= 0) {
                    splitTeamFusion(teamKey);
                }
            }
        }
    }

    function handleFighterKO(defender) {
        if (!defender || defender.knockedOut || defender.estado === ESTADOS.KO) return;
        if (gameState.shenlongSequence && gameState.shenlongSequence.active) return;
        if (gameState.dbWishState && gameState.dbWishState.active) return;

        // Modo 2v2 legado (somente se storyRelayAllowed estiver ativo)
        const t2 = gameState.team2v2;
        if (t2 && t2.active && t2.storyRelayAllowed && !gameState.matchOver) {
            for (const [teamNum, fighters, activeIdx] of [
                [1, t2.p1Fighters, t2.p1ActiveIdx || 0],
                [2, t2.p2Fighters, t2.p2ActiveIdx || 0]
            ]) {
                if (Array.isArray(fighters) && fighters[activeIdx] === defender) {
                    const partnerIdx = activeIdx === 0 ? 1 : 0;
                    const partner = fighters[partnerIdx];
                    if (partner && !partner.knockedOut && partner.hp > 0) {
                        forcedTagOnKO(teamNum, defender, partner, partnerIdx);
                        return;
                    }
                }
            }
        }

        const isConfronto = gameState.selectedMode === "P1_VS_CPU" ||
            gameState.selectedMode === "P1_VS_P2" ||
            gameState.selectedMode === "CPU_VS_CPU" ||
            gameState.selectedMode === "TORNEIO" ||
            gameState.selectedMode === "MODO_2V2" ||
            gameState.gameMode === "CONFRONTO";

        if (isConfronto) {
            if (gameState.matchOver) return;

            // Libera qualquer agarrão em andamento envolvendo o lutador abatido
            if (defender.grabTarget) {
                defender.grabTarget.estado = ESTADOS.LIVRE;
                defender.grabTarget = null;
                defender.grabPhase = 0;
            }
            const allFighters = typeof getActiveFighters === "function"
                ? getActiveFighters()
                : [gameState.player, gameState.enemy].filter(Boolean);
            for (const f of allFighters) {
                if (f && f.grabTarget === defender) {
                    f.grabTarget = null;
                    f.grabPhase = 0;
                    if (!f.knockedOut && f.estado === ESTADOS.AGARRANDO) {
                        f.estado = ESTADOS.LIVRE;
                    }
                }
            }

            if (gameState.beamClash && (gameState.beamClash.f1 === defender || gameState.beamClash.f2 === defender)) {
                const other = gameState.beamClash.f1 === defender ? gameState.beamClash.f2 : gameState.beamClash.f1;
                if (other && other.estado === ESTADOS.BEAM_CLASH) other.estado = ESTADOS.LIVRE;
                gameState.beamClash = null;
            }

            defender.hp = 0;
            defender.knockedOut = true;
            defender.estado = ESTADOS.KO;
            if (defender.isFusedInMatch && gameState.fusionState) {
                const defTeamKey = defender.team === "B" ? "B" : "A";
                const fsKo = gameState.fusionState[defTeamKey];
                if (fsKo) {
                    if (Array.isArray(fsKo.originalFighters)) {
                        for (const orig of fsKo.originalFighters) {
                            if (orig) {
                                orig.hp = 0;
                                orig.knockedOut = true;
                                orig.estado = ESTADOS.KO;
                                orig.fusionSequenceLock = false;
                            }
                        }
                    }
                    fsKo.active = false;
                    fsKo.inSequence = false;
                }
            }
            defender.elasticArm = null;
            defender.grabTarget = null;
            defender.grabPhase = 0;
            defender.isSlamFalling = false;
            defender.canAirRecover = false;
            defender.aiChargingKi = false;
            defender.guardHoldTime = 0;
            defender.oMenuOpen = false;
            defender.salvoRemaining = 0;
            defender.salvoTimer = 0;
            defender.salvoSkill = null;
            defender.salvoTarget = null;
            defender.vx = Math.abs(defender.vx) > 90 ? defender.vx : (-defender.facing * 260);
            defender.vy = Math.min(defender.vy, -240);

            syncLegacyAliases();

            // Em combates multi-lutador (2v2 / 2v1 / 1v2), a luta continua se restar algum aliado vivo no time!
            const defTeam = defender.team || (defender === gameState.enemy ? "B" : "A");
            const remainingTeammates = typeof getLivingFighters === "function"
                ? getLivingFighters(defTeam)
                : [];
            if (remainingTeammates.length > 0) {
                gameState.hitstop = Math.max(gameState.hitstop, 0.08);
                addScreenShake(11.0, 0.26);
                spawnShockwave(defender.x, defender.y, 14, 115, "#ef4444", 0.30);
                spawnImpactSparks(defender.x, defender.y, "#fde047", 24);
                if (typeof DA.playSfx === "function") DA.playSfx("ko");
                spawnBanner(`${defender.nome} ABATIDO!`, defTeam === "B" ? "#fde047" : "#f97316");
                spawnFloatingText(defender.x, defender.y - 96, "K.O.!", "#ef4444", 19);
                logBattleEvent(
                    getFighterLogLabel(getOpponent(defender)),
                    getFighterLogLabel(defender),
                    "K.O. Individual",
                    `${defender.nome} caiu em combate (${remainingTeammates.length} aliado(s) restante(s))`,
                    0,
                    0,
                    ["ko"]
                );
                recordHpSnapshot();
                return;
            }

            syncFinalDragonBallStats();
            gameState.beamClash = null;
            gameState.matchOver = true;
            gameState.winReason = "KO";
            gameState.endReason = "KO";
            gameState.koTimer = 0;
            gameState.koMenuReady = false;
            const koWait = (isAnyCpuVsCpuActive() && (gameState.simSpeed || 1) > 1) ? 0.8 : KO_WAIT_DURATION;
            gameState.hitstop = Math.max(gameState.hitstop, 0.14);
            triggerMicroCinematic("KO", defender, koWait, 0.28, 0.24);
            addScreenShake(18.0, 0.38);
            if (typeof DA.playSfx === "function") DA.playSfx("ko");
            if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("ko");
            clearAllInputs();

            const playerWon = defTeam === "B";
            const winTeam = playerWon ? "A" : "B";
            const winLiving = typeof getLivingFighters === "function" ? getLivingFighters(winTeam) : [];
            const winner = winLiving[0] || (playerWon ? gameState.player : gameState.enemy);

            if (gameState.selectedMode === "TORNEIO") {
                const m = getCurrentTournamentMatch();
                const t2Active = Boolean(gameState.team2v2 && gameState.team2v2.active);
                const winEnt = m ? (playerWon ? m.a : m.b) : null;
                const winName = (t2Active && winEnt && winEnt.nome)
                    ? winEnt.nome
                    : (winner ? winner.nome : (playerWon ? "P1" : "P2"));
                const calcTeamPct = (fighters, fallbackFighter) => {
                    if (t2Active && Array.isArray(fighters)) {
                        let hp = 0;
                        let hpMax = 0;
                        for (const tf of fighters) {
                            if (!tf) continue;
                            hp += Math.max(0, tf.hp || 0);
                            hpMax += Math.max(0, tf.hpMax || 0);
                        }
                        return hpMax > 0 ? (hp / hpMax) * 100 : 0;
                    }
                    return (fallbackFighter && fallbackFighter.hpMax > 0) ? (fallbackFighter.hp / fallbackFighter.hpMax) * 100 : 0;
                };
                if (m) {
                    applyTournamentMatchResult(
                        m,
                        playerWon ? 1 : 2,
                        "KO",
                        gameState.matchTimeElapsed || 0,
                        calcTeamPct(t2Active ? gameState.team2v2.p1Fighters : null, gameState.player),
                        calcTeamPct(t2Active ? gameState.team2v2.p2Fighters : null, gameState.enemy)
                    );
                }
                const isChamp = Boolean(gameState.tournament && gameState.tournament.champion);
                if (m && m.winner && m.winner.isHuman) {
                    gameState.placar.vitorias += 1;
                } else if (m && m.loser && m.loser.isHuman) {
                    gameState.placar.derrotas += 1;
                }
                gameState.matchResult = isChamp ? `CAMPEÃO: ${winName}!` : `${winName} VENCEU!`;
                spawnBanner(isChamp ? `CAMPEÃO! ${winName}!` : `K.O.! ${winName} VENCEU!`, isChamp ? "#fde047" : "#4ade80");
                spawnFloatingText(defender.x, defender.y - 102, "K.O.!", "#fde047", 22);
            } else if (gameState.selectedMode === "P1_VS_P2") {
                if (playerWon) gameState.placar.vitorias += 1;
                else gameState.placar.derrotas += 1;
                const tag = playerWon ? "P1" : "P2";
                const winName = winner ? winner.nome : tag;
                gameState.matchResult = `${tag} (${winName}) VENCEU!`;
                spawnBanner(`K.O.! ${tag} VENCEU!`, playerWon ? "#38bdf8" : "#f472b6");
                spawnFloatingText(defender.x, defender.y - 102, `K.O.! ${tag} VENCEU!`, playerWon ? "#38bdf8" : "#f472b6", 22);
            } else if (gameState.selectedMode === "CPU_VS_CPU" ||
                (gameState.selectedMode === "MODO_2V2" && gameState.team2v2 && normalizeTeam2v2SubMode(gameState.team2v2.subMode) === "CPU_VS_CPU")) {
                const winName = gameState.selectedMode === "MODO_2V2"
                    ? (playerWon ? "TIME 1" : "TIME 2")
                    : (winner ? winner.nome : (playerWon ? "P1" : "P2"));
                gameState.matchResult = `${winName} VENCEU!`;
                spawnBanner(`K.O.! ${winName} VENCEU!`, "#fde047");
                spawnFloatingText(defender.x, defender.y - 102, "K.O.!", "#fde047", 22);
            } else if (playerWon) {
                gameState.placar.vitorias += 1;
                gameState.matchResult = "VITÓRIA!";
                recordStoryEpisodeVictory();
                spawnBanner("K.O.! VITÓRIA!", "#4ade80");
                spawnFloatingText(defender.x, defender.y - 102, "K.O.! VITÓRIA!", "#4ade80", 20);
            } else {
                gameState.placar.derrotas += 1;
                gameState.matchResult = "DERROTA!";
                spawnBanner("K.O.! DERROTA!", "#ef4444");
                spawnFloatingText(defender.x, defender.y - 102, "K.O.! DERROTA!", "#ef4444", 20);
            }
            logBattleEvent(
                getFighterLogLabel(winner),
                getFighterLogLabel(defender),
                "K.O.",
                gameState.matchResult,
                0,
                0,
                ["ko"]
            );
            recordSessionScore(playerWon ? "A" : "B");
            recordMatchToProfile(playerWon, "KO");
            recordHpSnapshot();
            notifyUIChange();
            return;
        }

        spawnFloatingText(defender.x, defender.y - 102, "K.O.! (HP RESTAURADO)", "#fde047", 15);
        defender.hp = defender.hpMax;
    }

    function triggerGuardBreakVisuals(defender, isGoldShatter = false) {
        defender.defesa = 0;
        defender.defesaExausta = true;
        defender.defesaDelayTimer = getDefesaDelay(defender);
        defender.defesaErrorFlash = 0.65;
        defender.guardHoldTime = 0;
        if (defender.stats) {
            defender.stats.quebrasGuardaSofridas += 1;
        }

        const shieldX = defender.x + defender.facing * 28;
        const shieldY = defender.y + defender.floatOffsetY;
        spawnShieldShatter(shieldX, shieldY, isGoldShatter);
        spawnShockwave(shieldX, shieldY, 14, 175, isGoldShatter ? "#fde047" : "#38bdf8", 0.36);
        spawnShockwave(shieldX, shieldY, 10, 120, isGoldShatter ? "#38bdf8" : "#ef4444", 0.26);

        gameState.hitstop = Math.max(gameState.hitstop, 0.115);
        addScreenShake(15.5, 0.32);
        if (typeof DA.playSfx === "function") DA.playSfx("guard_break");
        if (!isGoldShatter) {
            spawnBanner("QUEBRA DE GUARDA!", "#ef4444");
        }
        if (gameState.dragonBallMode && !(gameState.shenlongSequence && gameState.shenlongSequence.active) && !(gameState.dbWishState && gameState.dbWishState.active)) {
            const defKey = defender.team === "B" ? "p2" : "p1";
            dropDragonBallsFromFighter(defender, defKey, 1, "Quebra de Guarda", {
                respectStealLock: gameState.dbRuleEra === "CLASSICO"
            });
        }
    }

    function cancelGenkiChargeIfInterrupted(fighter) {
        if (fighter.estado === ESTADOS.CARREGANDO_GENKI) {
            const ultSkill = getUltimateSkill(fighter);
            const orbY = ultSkill.tipo === "explosao_area"
                ? (fighter.y + fighter.floatOffsetY)
                : (fighter.y - 85 - fighter.iChargeRatio * 55);
            spawnImpactSparks(fighter.x, orbY, ultSkill.corAura, 24);
            spawnShockwave(fighter.x, orbY, 12, 85, ultSkill.corNucleo, 0.24);
            spawnFloatingText(fighter.x, fighter.y - 74, "CARGA INTERROMPIDA! (-25 KI)", "#f87171", 13);
            fighter.ki = Math.max(0, fighter.ki - CONFIG.combate.penalidadeInterrupcaoGenki);
            fighter.iChargeTime = 0;
            fighter.iChargeRatio = 0;
            fighter.iMaxAnnounced = false;
            fighter.aiGenkiTimer = 0;
        }
    }

    function updateDefenseRegen(f, dt) {
        if (!f || f.knockedOut) return;
        if (f.defesaErrorFlash > 0) f.defesaErrorFlash = Math.max(0, f.defesaErrorFlash - dt);
        if (f.defesaAvisoCooldown > 0) f.defesaAvisoCooldown = Math.max(0, f.defesaAvisoCooldown - dt);
        if (f.parryTimer > 0) f.parryTimer = Math.max(0, f.parryTimer - dt);
        if (f.parryCooldown > 0) f.parryCooldown = Math.max(0, f.parryCooldown - dt);
        if (f.parrySuccessFlash > 0) f.parrySuccessFlash = Math.max(0, f.parrySuccessFlash - dt);

        // Guard Decay (Anti-Defesa Constante v8.5b / Imunidade Katchin v10.1a)
        if (f.estado === ESTADOS.DEFENDENDO) {
            f.defesaDelayTimer = Math.max(f.defesaDelayTimer, getDefesaDelay(f));
            if ((f.dropKatchinTimer || 0) > 0) {
                f.guardHoldTime = 0;
                return;
            }
            if (!gameState.matchOver && !gameState.beamClash) {
                const defAtiva = CONFIG.DEFESA_ATIVA || {};
                const isTatico = getClasse(f).id === "tatico";
                const grace = isTatico
                    ? (defAtiva.gracePeriodTatico !== undefined ? defAtiva.gracePeriodTatico : 0.65)
                    : (defAtiva.gracePeriod !== undefined ? defAtiva.gracePeriod : 0.45);
                const decayRate = isTatico
                    ? (defAtiva.guardDecayTaticoPerSec !== undefined ? defAtiva.guardDecayTaticoPerSec : 6)
                    : (defAtiva.guardDecayPerSec !== undefined ? defAtiva.guardDecayPerSec : 12);

                f.guardHoldTime = (f.guardHoldTime || 0) + dt;
                if (f.guardHoldTime > grace) {
                    f.defesa = Math.max(0, f.defesa - decayRate * dt);
                    if (f.defesa <= 0) {
                        triggerGuardBreakVisuals(f, false);
                        logBattleEvent(
                            getFighterLogLabel(f),
                            getFighterLogLabel(f),
                            "Guarda Exausta",
                            "Quebra de Guarda",
                            0,
                            0,
                            ["quebraGuarda"]
                        );
                        f.estado = ESTADOS.ATORDOADO;
                        f.stunTimer = CONFIG.DEFESA.STUN_QUEBRA;
                        f.hitstunTimer = 0;
        f.comboHitsTaken = 0;
        f.grabStartupTimer = 0;
        f.grabStartupTarget = null;
                        f.knockbackTimer = 0;
                        f.attackTimer = 0;
                        spawnFloatingText(f.x, f.y - 82, "ATORDOADO (1.3s)", "#fde047", 13);
                    }
                }
            }
            return;
        }

        f.guardHoldTime = 0;

        if (f.estado === ESTADOS.ATORDOADO || f.estado === ESTADOS.AGARRADO ||
            f.estado === ESTADOS.CAINDO_ARREMESSO || f.estado === ESTADOS.BEAM_CLASH || f.isSlamFalling) {
            return;
        }

        // Androide: Sobrecarga Silenciosa (Espaço regenera +9 DEF/s em paralelo quando não exausto)
        if (f.estado === ESTADOS.CARREGANDO_KI && !f.defesaExausta) {
            const estilo = getEstiloRacial(f);
            if (estilo.sobrecargaEspacoDefRegen > 0 && f.defesa < f.defesaMax) {
                const corrupcaoMult = (f.corrupcaoTimer > 0) ? (f.corrupcaoRegenMult || 0.60) : 1.0;
                f.defesa = Math.min(f.defesaMax, f.defesa + estilo.sobrecargaEspacoDefRegen * corrupcaoMult * dt);
            }
        }

        if (f.defesaDelayTimer > 0) {
            f.defesaDelayTimer = Math.max(0, f.defesaDelayTimer - dt);
            return;
        }

        if (f.defesa < f.defesaMax) {
            const corrupcaoMult = (f.corrupcaoTimer > 0) ? (f.corrupcaoRegenMult || 0.60) : 1.0;
            const regenRate = f.raca.defesaRegen * getClasse(f).defRegen * corrupcaoMult;
            f.defesa = Math.min(f.defesaMax, f.defesa + regenRate * dt);
            if (f.defesaExausta && f.defesa >= f.raca.defesaExaustaoMin) {
                f.defesaExausta = false;
                spawnFloatingText(f.x, f.y - 60, "GUARDA PRONTA!", "#4ade80", 13);
                spawnShockwave(f.x, f.y, 12, 54, "#4ade80", 0.22);
            }
        }
    }

    function applyDemonCorruptionIfEligible(attacker, defender, sourceKey, comboPasso = 0) {
        if (!attacker || !defender || defender.knockedOut) return false;
        if (!attacker.raca || attacker.raca.id !== "demonio") return false;
        const isEligible = (sourceKey === "j" && comboPasso === 4) || sourceKey === "u" || sourceKey === "i";
        if (!isEligible) return false;

        const cfgD = attacker.raca.passivaConfig || {};
        const dur = cfgD.corrupcaoDuracao !== undefined ? cfgD.corrupcaoDuracao : 3.5;
        const regenMult = cfgD.corrupcaoRegenMult !== undefined ? cfgD.corrupcaoRegenMult : 0.60;
        const wasActive = (defender.corrupcaoTimer || 0) > 0;

        defender.corrupcaoTimer = dur;
        defender.corrupcaoRegenMult = regenMult;

        spawnImpactSparks(defender.x, defender.y + (defender.floatOffsetY || 0), "#9333ea", 12);
        if (!wasActive) {
            spawnFloatingText(defender.x, defender.y - 96, "CORRUPÇÃO! -40% REGEN DEF", "#c084fc", 13);
            logBattleEvent(
                getFighterLogLabel(attacker),
                getFighterLogLabel(defender),
                "Energia Sombria",
                `Corrupção na Guarda (-40% regen por ${dur.toFixed(1)}s)`,
                0,
                0,
                ["passiva", "debuff"]
            );
        }
        return true;
    }

    function applyHakaiErosionIfEligible(attacker, defender, sourceKey, comboPasso = 0) {
        if (!attacker || !defender || defender.knockedOut) return false;
        if (!attacker.raca || attacker.raca.id !== "hakaishin") return false;
        const isEligible = (sourceKey === "j" && comboPasso === 4) || sourceKey === "u";
        if (!isEligible) return false;

        const cfgH = attacker.raca.passivaConfig || {};
        const dur = cfgH.erosaoDuracao !== undefined ? cfgH.erosaoDuracao : 2.5;
        const mult = cfgH.erosaoDanoMult !== undefined ? cfgH.erosaoDanoMult : 1.08;
        const pct = Math.round((mult - 1) * 100);
        const wasActive = (defender.erosaoHakaiTimer || 0) > 0;

        defender.erosaoHakaiTimer = dur;
        defender.erosaoHakaiMult = mult;
        if (typeof DA.spawnHakaiParticles === "function") {
            DA.spawnHakaiParticles(defender.x, defender.y + (defender.floatOffsetY || 0), 14);
        } else {
            spawnImpactSparks(defender.x, defender.y + (defender.floatOffsetY || 0), "#9333ea", 14);
        }
        if (!wasActive) {
            spawnFloatingText(defender.x, defender.y - 96, `EROSÃO HAKAI! +${pct}% DANO (${dur.toFixed(1)}s)`, "#e879f9", 13);
            logBattleEvent(
                getFighterLogLabel(attacker),
                getFighterLogLabel(defender),
                "Aura da Destruição",
                `Erosão Hakai aplicada (+${pct}% dano recebido por ${dur.toFixed(1)}s)`,
                0,
                0,
                ["passiva", "hakai", "debuff"]
            );
        }
        return true;
    }

    function applyNegativeEnergyIfEligible(attacker, defender, sourceKey) {
        if (!attacker || !defender || defender.knockedOut) return false;
        if (!attacker.raca || attacker.raca.id !== "dragao_maligno") return false;
        if (sourceKey !== "u" && sourceKey !== "i") return false;

        const cfgN = attacker.raca.passivaConfig || {};
        const dur = cfgN.negativeEnergyDur !== undefined ? cfgN.negativeEnergyDur : 3.0;
        const wasActive = (defender.negativeEnergyTimer || 0) > 0;
        defender.negativeEnergyTimer = Math.max(defender.negativeEnergyTimer || 0, dur);

        spawnImpactSparks(defender.x, defender.y + (defender.floatOffsetY || 0), "#9333ea", 12);
        if (!wasActive) {
            if (typeof DA.playSfx === "function") DA.playSfx("negative_energy");
            spawnFloatingText(defender.x, defender.y - 96, "ENERGIA NEGATIVA! -25% KI (3s)", "#c084fc", 13);
            logBattleEvent(
                getFighterLogLabel(attacker),
                getFighterLogLabel(defender),
                "Energia Negativa",
                `Reduziu velocidade de carga de Ki em -25% por ${dur.toFixed(1)}s`,
                0,
                0,
                ["passiva", "debuff"]
            );
        }
        return true;
    }
    function registerComboHit(damage, attacker = gameState.player, target = null) {
        if (attacker && (attacker === gameState.player || attacker.humanSlot === 1)) {
            gameState.comboHUD.hits += 1;
            gameState.comboHUD.damage += damage;
            gameState.comboHUD.timer = CONFIG.COMBO.COMBO_HUD_TIMEOUT;
            gameState.comboHUD.popScale = 1.48;
        } else if (attacker && (attacker === gameState.enemy || attacker.humanSlot === 2) && gameState.comboHUDP2) {
            gameState.comboHUDP2.hits += 1;
            gameState.comboHUDP2.damage += damage;
            gameState.comboHUDP2.timer = CONFIG.COMBO.COMBO_HUD_TIMEOUT;
            gameState.comboHUDP2.popScale = 1.48;
        }

        if (!attacker) return;
        attacker.comboHitCounter = (attacker.comboHitCounter || 0) + 1;
        attacker.comboResetTimer = CONFIG.COMBO.COMBO_HUD_TIMEOUT;
        if (attacker.stats) {
            attacker.stats.maiorCombo = Math.max(attacker.stats.maiorCombo || 0, attacker.comboHitCounter);
        }
        if (attacker === gameState.player && attacker.comboHitCounter >= 4) {
            completeTrainingObjective("combo_4");
        }

        const estiloAtk = getEstiloRacial(attacker);
        if (estiloAtk.fervorKiComboBonus > 0 && attacker.comboHitCounter >= 3 && !attacker.knockedOut) {
            attacker.ki = Math.min(attacker.kiMax, attacker.ki + estiloAtk.fervorKiComboBonus);
            spawnImpactSparks(attacker.x, attacker.y + (attacker.floatOffsetY || 0), "#fde047", 4);
            if (attacker.comboHitCounter === 3) {
                spawnFloatingText(attacker.x, attacker.y - 72, `FERVOR +${estiloAtk.fervorKiComboBonus} KI`, "#fde047", 12);
            }
        }

        const victim = target || getOpponent(attacker);
        const hitsParaQueda = CONFIG.QUEDA_ALTURA ? CONFIG.QUEDA_ALTURA.comboHitsParaQueda : 10;

        if (victim &&
            !victim.knockedOut &&
            victim.estado !== ESTADOS.CAINDO_ARREMESSO &&
            victim.estado !== ESTADOS.AGARRADO &&
            attacker.comboHitCounter >= hitsParaQueda) {
            attacker.comboHitCounter = 0;
            launchFighterToGround(victim, attacker);
            startDragonPursuit(attacker, victim);
            spawnFloatingText(victim.x, victim.y - 88, `QUEDA DE COMBO (${hitsParaQueda} HITS)!`, "#fde047", 17);
            spawnBanner(`QUEDA DE COMBO (${hitsParaQueda} HITS)!`, "#fb923c");
        }
    }

    // --- TECLA J: COMBO 4 HITS ---
    function queueMeleeAttack(fighter, target = null, dirInput = null) {
        if (!fighter || isActionLocked(fighter) || fighter.estado === ESTADOS.ATACANDO_U_CARGA || fighter.estado === ESTADOS.CARREGANDO_GENKI) return;
        fighter.jBufferTimer = CONFIG.COMBO.MELEE_BUFFER_TIME;
        const resolvedTarget = target || getOpponent(fighter);
        if (fighter.estado !== ESTADOS.ATACANDO_J) {
            startNextMeleeStep(fighter, resolvedTarget, dirInput);
        }
    }

    function startNextMeleeStep(fighter, target, dirInput = null) {
        if (!fighter) return;
        const resolvedTarget = target || getOpponent(fighter);

        let nextStep = 1;
        if (fighter.comboWindowTimer > 0 && fighter.comboPasso >= 1 && fighter.comboPasso < 4) {
            nextStep = fighter.comboPasso + 1;
        }

        const stepData = COMBO_STEPS[nextStep - 1];
        const estilo = getEstiloRacial(fighter);
        const perfil = getPerfil(fighter);
        const focoVelMult = (fighter.focoTerceiroOlhoTimer > 0) ? 1.12 : 1.0;
        const aguaVelMult = (fighter.dropAguaTimer > 0) ? 1.18 : 1.0;
        const instintoVelMult = (fighter.instintoDestruidorTimer > 0) ? 1.12 : 1.0;
        const bastaoVelMult = (fighter.recursoOBuffTimer > 0 && fighter.recursoOVelComboMult) ? fighter.recursoOVelComboMult : 1.0;
        const velCombo = Math.max(0.1, getClasse(fighter).velCombo * (perfil.comboVelMult || 1.0) * (fighter.formaVelComboMult || 1.0) * focoVelMult * aguaVelMult * instintoVelMult * bastaoVelMult);
        const duracao = stepData.duracao / velCombo;

        if (fighter.pendingMeleeAttempt && fighter.stats) {
            fighter.stats.golpesErrados += 1;
        }
        fighter.pendingMeleeAttempt = true;
        if (fighter.stats) {
            fighter.stats.golpesTentados += 1;
        }

        fighter.estado = ESTADOS.ATACANDO_J;
        fighter.comboPasso = nextStep;
        fighter.attackTimer = duracao;
        fighter.attackElapsed = 0;
        fighter.attackHitDone = false;
        fighter.attackHitIds = new Set();
        fighter.attackHitContainerIds = new Set();
        fighter.comboWindowTimer = CONFIG.COMBO.COMBO_WINDOW + duracao;
        fighter.jBufferTimer = 0;
        const ctrl = inputControllers[getFighterSlot(fighter)];
        if (ctrl && ctrl.lDashActivated) ctrl.lDashActivated = false;

        const dx = resolvedTarget ? (resolvedTarget.x - fighter.x) : fighter.facing;
        const dy = resolvedTarget ? (resolvedTarget.y - fighter.y) : 0;
        const dist = resolvedTarget ? Math.hypot(dx, dy) : 999;

        const physScale = fighter.escalaFisica || 1.0;
        const bastaoReachMult = (fighter.recursoOBuffTimer > 0 && fighter.recursoOAlcanceMult) ? fighter.recursoOAlcanceMult : 1.0;
        const meleeReachScale = (fighter.colosso ? 1.35 : (fighter.formaAlcanceMult || 1.0)) * bastaoReachMult;
        const magnetRange = CONFIG.COMBO.MAGNET_RANGE * Math.max(physScale, meleeReachScale);

        if (resolvedTarget && dist > 1 && dist <= magnetRange) {
            const nx = dx / dist;
            const ny = dy / dist;
            fighter.facing = dx >= 0 ? 1 : -1;
            fighter.attackDirX = nx;
            fighter.attackDirY = ny;

            const desiredGap = 54 * physScale;
            if (dist > desiredGap) {
                const pull = clamp((dist - desiredGap) / 110, 0.25, 1);
                fighter.vx = nx * CONFIG.COMBO.MAGNET_PULL_SPEED * pull;
                fighter.vy = ny * CONFIG.COMBO.MAGNET_PULL_SPEED * pull;
            } else {
                fighter.vx = nx * 130;
                fighter.vy = ny * 130;
            }
        } else {
            const dir = resolveDirInput(fighter, dirInput);
            if (dir.active) {
                fighter.attackDirX = dir.x;
                fighter.attackDirY = dir.y;
                if (dir.x !== 0) fighter.facing = dir.x > 0 ? 1 : -1;
            } else {
                fighter.attackDirX = fighter.facing;
                fighter.attackDirY = 0;
            }
            fighter.vx = fighter.attackDirX * 260;
            fighter.vy = fighter.attackDirY * 260;
        }

        // Saiyajin: Investida Selvagem no 4º hit (+35% impulso inicial para fechar micro-espaços no ar)
        if (nextStep === 4 && estilo.investidaFinalJ) {
            fighter.vx *= 1.35;
            fighter.vy *= 1.35;
            spawnShockwave(fighter.x, fighter.y + fighter.floatOffsetY, 10, 56, fighter.raca.corAura || "#fde047", 0.18);
        }

        let arcStepData = stepData;
        if (nextStep === 4 && estilo.chicoteCaudaFinalJ) {
            arcStepData = {
                ...stepData,
                corArco: "#c084fc",
                arcScaleMult: estilo.alcanceFinalJMult || 1.18,
                isChicoteCauda: true
            };
        } else if (nextStep === 4 && estilo.corteSombrioArcoMult) {
            arcStepData = {
                ...stepData,
                corArco: (fighter.estiloVisual === "super_janemba") ? "#be123c" : "#a855f7",
                arcScaleMult: estilo.corteSombrioArcoMult || 1.20,
                isCorteSombrio: true
            };
        }

        spawnSlashArc(fighter, arcStepData);
        if (typeof DA.playSfx === "function") {
            if (nextStep === 4 && estilo.chicoteCaudaFinalJ) {
                DA.playSfx("chicote_cauda");
            } else {
                DA.playSfx("melee", { comboPasso: nextStep, isImpact: false });
            }
        }
    }

    function updateMeleeAttack(fighter, target, dt) {
        if (!fighter) return;
        const resolvedTarget = target || getOpponent(fighter);

        if (fighter.comboWindowTimer > 0) {
            fighter.comboWindowTimer = Math.max(0, fighter.comboWindowTimer - dt);
            if (fighter.comboWindowTimer === 0 && fighter.estado !== ESTADOS.ATACANDO_J) fighter.comboPasso = 0;
        }
        if (fighter.jBufferTimer > 0) fighter.jBufferTimer = Math.max(0, fighter.jBufferTimer - dt);
        if (fighter.estado !== ESTADOS.ATACANDO_J) return;

        const stepData = COMBO_STEPS[fighter.comboPasso - 1];
        const perfil = getPerfil(fighter);
        const focoVelMult = (fighter.focoTerceiroOlhoTimer > 0) ? 1.12 : 1.0;
        const aguaVelMult = (fighter.dropAguaTimer > 0) ? 1.18 : 1.0;
        const instintoVelMult = (fighter.instintoDestruidorTimer > 0) ? 1.12 : 1.0;
        const bastaoVelMult = (fighter.recursoOBuffTimer > 0 && fighter.recursoOVelComboMult) ? fighter.recursoOVelComboMult : 1.0;
        const velCombo = Math.max(0.1, getClasse(fighter).velCombo * (perfil.comboVelMult || 1.0) * (fighter.formaVelComboMult || 1.0) * focoVelMult * aguaVelMult * instintoVelMult * bastaoVelMult);
        const hitInicio = stepData.janelaHitInicio / velCombo;
        const hitFim = stepData.janelaHitFim / velCombo;

        fighter.attackElapsed += dt;
        fighter.attackTimer -= dt;

        if (fighter.attackElapsed >= hitInicio &&
            fighter.attackElapsed <= hitFim) {

            const physScale = fighter.escalaFisica || 1.0;
            const estiloHit = getEstiloRacial(fighter);
            const bastaoReachMult = (fighter.recursoOBuffTimer > 0 && fighter.recursoOAlcanceMult) ? fighter.recursoOAlcanceMult : 1.0;
            let final4ReachMult = 1.0;
            if (stepData.id === 4) {
                if (estiloHit.chicoteCaudaFinalJ && estiloHit.alcanceFinalJMult) {
                    final4ReachMult = estiloHit.alcanceFinalJMult;
                } else if (estiloHit.corteSombrioArcoMult) {
                    final4ReachMult = estiloHit.corteSombrioArcoMult;
                }
            }
            const reachMult = (fighter.colosso ? 1.35 : (fighter.formaAlcanceMult || 1.0)) * (perfil.comboAlcanceMult || 1.0) * bastaoReachMult * final4ReachMult;
            const hitX = fighter.x + fighter.attackDirX * (stepData.alcance * reachMult * 0.58);
            const hitY = fighter.y + fighter.floatOffsetY + fighter.attackDirY * (stepData.alcance * reachMult * 0.58);
            const meleeContainerRadius = stepData.raioHit * physScale * (perfil.comboAlcanceMult || 1.0) * bastaoReachMult * final4ReachMult;

            if (gameState.dragonBallMode) {
                if (!fighter.attackHitContainerIds) fighter.attackHitContainerIds = new Set();
                if (checkAttackHitDbContainers(hitX, hitY, meleeContainerRadius, fighter, stepData.nome, fighter.attackHitContainerIds)) {
                    fighter.pendingMeleeAttempt = false;
                    fighter.attackHitDone = true;
                }
            }

            if (!fighter.attackHitIds) fighter.attackHitIds = new Set();
            const candidates = (typeof getEnemiesOf === "function")
                ? getEnemiesOf(fighter)
                : (resolvedTarget ? [resolvedTarget] : []);

            for (const cand of candidates) {
                if (!cand || cand.knockedOut || cand.estado === ESTADOS.KO) continue;
                const candKey = cand.slotId || cand;
                if (fighter.attackHitIds.has(candKey)) continue;

                const dist = Math.hypot(cand.x - hitX, (cand.y + cand.floatOffsetY) - hitY);
                if (dist <= stepData.raioHit * physScale * (perfil.comboAlcanceMult || 1.0) * bastaoReachMult * final4ReachMult + cand.radius) {
                    if (tryMeleeClash(fighter, cand)) {
                        fighter.attackHitIds.add(candKey);
                        return;
                    }
                    fighter.attackHitIds.add(candKey);
                    fighter.attackHitDone = true;
                    const focoDmgMult = (fighter.focoTerceiroOlhoTimer > 0) ? 1.12 : 1.0;
                    const dmgScaled = stepData.dano * getClasse(fighter).danoFisico * (perfil.comboDanoMult || 1.0) * focoDmgMult;
                    let kbStep = stepData.knockback * (perfil.comboKnockbackMult || 1.0);
                    let actionLabel = stepData.nome;
                    let impactCol = stepData.corArco;
                    const racialTags = [];

                    if (stepData.id === 4 && estiloHit.chicoteCaudaFinalJ) {
                        const distFighters = Math.hypot(cand.x - fighter.x, cand.y - fighter.y);
                        const targetDist = estiloHit.empurraoDeathBeamDist || 460;
                        const desiredTravel = Math.max(200, targetDist - distFighters);
                        kbStep = clamp(desiredTravel / 0.50, 560, 920) * (perfil.comboKnockbackMult || 1.0);
                        actionLabel = "Chicote de Cauda";
                        impactCol = "#c084fc";
                        racialTags.push("estiloRacial");
                    } else if (stepData.id === 4 && estiloHit.corteSombrioArcoMult) {
                        actionLabel = "Corte Sombrio";
                        impactCol = (fighter.estiloVisual === "super_janemba") ? "#be123c" : "#a855f7";
                        racialTags.push("estiloRacial");
                    } else if (stepData.id === 4 && estiloHit.investidaFinalJ) {
                        racialTags.push("estiloRacial");
                    }
                    if (estiloHit.fervorKiComboBonus > 0 && (fighter.comboHitCounter || 0) >= 2 && !racialTags.includes("estiloRacial")) {
                        racialTags.push("estiloRacial");
                    }

                    const dealt = applyDamage(cand, fighter, {
                        rawDamage: dmgScaled,
                        guardDamage: CONFIG.danoGuarda.J,
                        damageType: "fisico",
                        sourceKey: "j",
                        comboPasso: stepData.id,
                        actionName: actionLabel,
                        isMelee: true,
                        extraTags: racialTags,
                        knockbackX: fighter.attackDirX * kbStep,
                        knockbackY: fighter.attackDirY * kbStep * 0.45 + stepData.liftY,
                        hitstun: stepData.hitstun,
                        hitstop: stepData.hitstop,
                        forceKnockback: stepData.finalizador,
                        shake: stepData.shake,
                        impactColor: impactCol,
                        impactX: (hitX + cand.x) * 0.5,
                        impactY: (hitY + cand.y) * 0.5
                    });
                    if (dealt >= 0) {
                        fighter.pendingMeleeAttempt = false;
                    }
                    if (dealt > 0) registerComboHit(dealt, fighter, cand);
                    if (dealt > 0 && stepData.id === 4) startDragonPursuit(fighter, cand);
                }
            }
        }

        if (fighter.jBufferTimer > 0 && fighter.attackTimer <= 0.06 && fighter.comboPasso < 4) {
            startNextMeleeStep(fighter, resolvedTarget);
            return;
        }

        if (fighter.attackTimer <= 0) {
            if (fighter.pendingMeleeAttempt && fighter.stats) {
                fighter.stats.golpesErrados += 1;
            }
            fighter.pendingMeleeAttempt = false;
            fighter.estado = ESTADOS.LIVRE;
            if (fighter.comboPasso >= 4) {
                fighter.comboPasso = 0;
                fighter.comboWindowTimer = 0;
            }
        }
    }

    // --- TECLA K: RAJADA DE KI (PROJETIL) ou SOCO ELÁSTICO (MAJIN) ---
    function triggerSkillK(fighter, target = null, dirInput = null) {
        if (!fighter || isActionLocked(fighter) || fighter.estado === ESTADOS.CARREGANDO_KI ||
            fighter.estado === ESTADOS.ATACANDO_U_CARGA || fighter.estado === ESTADOS.CARREGANDO_GENKI) return;
        if (fighter.kiBlastCooldown > 0) return;

        const resolvedTarget = target || getOpponent(fighter);
        const dir = resolveDirInput(fighter, dirInput);

        if (fighter.raca.tipoK === "projetil" || fighter.raca.tipoK === "padrao" || fighter.raca.tipoK === "projetil_sombrio" || fighter.raca.tipoK === "hakai_orb") {
            const perfil = getPerfil(fighter);
            const costK = getKiCost(fighter, CONFIG.combate.custoK);
            if (fighter.ki < costK) {
                triggerInsufficientKi(fighter, costK);
                return;
            }
            fighter.ki = Math.max(0, fighter.ki - costK);
            const kCd = CONFIG.KI_BLAST.COOLDOWN * (perfil.projetilCooldownMult || 1.0);
            fighter.kiBlastCooldown = kCd;
            fighter.kiBlastCooldownMax = kCd;

            if (fighter.estado === ESTADOS.DASH) {
                fighter.estado = ESTADOS.LIVRE;
                const ctrl = inputControllers[getFighterSlot(fighter)];
                if (ctrl) ctrl.lDashActivated = false;
            }

            let dirX = fighter.facing;
            let dirY = 0;
            if (dir && dir.active) {
                dirX = dir.x;
                dirY = dir.y;
                if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;
            } else if (resolvedTarget && !isFighterHumanControlled(fighter)) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                const d = Math.hypot(dx, dy) || 1;
                dirX = dx / d;
                dirY = dy / d;
                if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;
            }

            fireCurvedKiBlast(fighter, resolvedTarget, dirX, dirY);
            if (fighter === gameState.player) completeTrainingObjective("ki_blast_k");
            if ((fighter.disparoDuploTimer || 0) > 0) {
                const spreadAng = (Math.random() < 0.5 ? 1 : -1) * 0.12;
                const dMag = Math.hypot(dirX, dirY) || 1;
                const baseA = Math.atan2(dirY / dMag, dirX / dMag) + spreadAng;
                fireCurvedKiBlast(fighter, resolvedTarget, Math.cos(baseA), Math.sin(baseA));
            }
        } else if (fighter.raca.tipoK === "death_beam") {
            const perfil = getPerfil(fighter);
            const dbCfg = CONFIG.DEATH_BEAM_K || {};
            const costK = getKiCost(fighter, dbCfg.custoKi || 7);
            if (fighter.ki < costK) {
                triggerInsufficientKi(fighter, costK);
                return;
            }
            fighter.ki = Math.max(0, fighter.ki - costK);
            const kCd = (dbCfg.cooldown || 0.42) * (perfil.projetilCooldownMult || 1.0);
            fighter.kiBlastCooldown = kCd;
            fighter.kiBlastCooldownMax = kCd;

            if (fighter.estado === ESTADOS.DASH) {
                fighter.estado = ESTADOS.LIVRE;
                const ctrl = inputControllers[getFighterSlot(fighter)];
                if (ctrl) ctrl.lDashActivated = false;
            }

            let dirX = fighter.facing;
            let dirY = 0;
            if (dir && dir.active) {
                dirX = dir.x;
                dirY = dir.y;
                if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;
            } else if (resolvedTarget && !isFighterHumanControlled(fighter)) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                const d = Math.hypot(dx, dy) || 1;
                dirX = dx / d;
                dirY = dy / d;
                if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;
            }

            fireDeathBeam(fighter, resolvedTarget, dirX, dirY);
            if (fighter === gameState.player) completeTrainingObjective("ki_blast_k");
        } else if (fighter.raca.tipoK === "elastico") {
            startElasticPunch(fighter, resolvedTarget, dir);
            if (fighter === gameState.player) completeTrainingObjective("ki_blast_k");
        }
    }

    function startElasticPunch(fighter, target = null, dirInput = null) {
        const resolvedTarget = target || getOpponent(fighter);
        const cfg = CONFIG.ELASTICO_K;
        const perfil = getPerfil(fighter);
        const costK = getKiCost(fighter, cfg.custoKi);
        if (fighter.ki < costK) {
            triggerInsufficientKi(fighter, costK);
            return;
        }

        fighter.ki = Math.max(0, fighter.ki - costK);
        const elasticCd = cfg.cooldown * (perfil.elasticoCooldownMult || 1.0);
        fighter.kiBlastCooldown = elasticCd;
        fighter.kiBlastCooldownMax = elasticCd;
        fighter.estado = ESTADOS.ATACANDO_K_ELASTICO;
        fighter.attackTimer = 0;
        if (fighter.stats) fighter.stats.golpesTentados += 1;
        const ctrl = inputControllers[getFighterSlot(fighter)];
        if (ctrl && ctrl.lDashActivated) ctrl.lDashActivated = false;

        const maxArmReach = cfg.alcance * (perfil.elasticoAlcanceMult || 1.0);
        const velMult = Math.max(0.25, perfil.elasticoVelMult || 1.0);
        const tempoIda = cfg.tempoIda / velMult;
        const tempoVolta = cfg.tempoVolta / velMult;

        let dirX = fighter.facing;
        let dirY = 0;
        if (dirInput && dirInput.active) {
            dirX = dirInput.x;
            dirY = dirInput.y;
        } else if (resolvedTarget) {
            const dx = resolvedTarget.x - fighter.x;
            const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist <= maxArmReach * 1.45) {
                dirX = dx / dist;
                dirY = dy / dist;
            }
        }

        const mag = Math.hypot(dirX, dirY) || 1;
        dirX /= mag;
        dirY /= mag;
        if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;

        const originX = fighter.x + dirX * 16;
        const originY = fighter.y + fighter.floatOffsetY + dirY * 16 - 4;

        fighter.elasticArm = {
            phase: "ida",
            elapsed: 0,
            tempoIda,
            tempoVolta,
            danoMult: perfil.elasticoDanoMult || 1.0,
            puxaoDist: cfg.puxaoDist * (perfil.elasticoPuxaoMult || 1.0),
            dirX,
            dirY,
            length: 0,
            maxLength: maxArmReach,
            retractStartLength: maxArmReach,
            originX,
            originY,
            tipX: originX,
            tipY: originY,
            hitDone: false,
            resolved: false,
            hitContainers: new Set(),
            grabbedTarget: null,
            pullRemaining: 0
        };

        spawnShockwave(originX, originY, 8, 38, fighter.raca.corEnergia, 0.14);
        if (typeof DA.playSfx === "function") DA.playSfx("elastic");
    }

    function updateElasticArm(fighter, target, dt) {
        if (!fighter) return;
        if (fighter.estado !== ESTADOS.ATACANDO_K_ELASTICO || !fighter.elasticArm) {
            if (fighter.elasticArm && fighter.estado !== ESTADOS.ATACANDO_K_ELASTICO) {
                clearElasticArm(fighter, true);
            }
            return;
        }

        const resolvedTarget = target || getOpponent(fighter);
        const cfg = CONFIG.ELASTICO_K;
        const arm = fighter.elasticArm;
        const armTempoIda = arm.tempoIda || cfg.tempoIda;
        const armTempoVolta = arm.tempoVolta || cfg.tempoVolta;
        const armDanoMult = arm.danoMult || 1.0;
        const armPuxaoDist = arm.puxaoDist !== undefined ? arm.puxaoDist : cfg.puxaoDist;

        arm.originX = fighter.x + arm.dirX * 16;
        arm.originY = fighter.y + fighter.floatOffsetY + arm.dirY * 16 - 4;

        if (arm.phase === "ida") {
            arm.elapsed += dt;
            const t = clamp(arm.elapsed / armTempoIda, 0, 1);
            arm.length = arm.maxLength * t;
            arm.tipX = arm.originX + arm.dirX * arm.length;
            arm.tipY = arm.originY + arm.dirY * arm.length;

            if (Math.random() < 0.65) {
                gameState.particles.push({
                    x: arm.tipX,
                    y: arm.tipY,
                    vx: -arm.dirX * 80 + (Math.random() - 0.5) * 60,
                    vy: -arm.dirY * 80 + (Math.random() - 0.5) * 60,
                    size: 2.5 + Math.random() * 2.5,
                    life: 0.16,
                    maxLife: 0.16,
                    color: fighter.raca.corEnergia
                });
            }

            if (!arm.hitDone) {
                if (gameState.dragonBallMode) {
                    if (!arm.hitContainers) arm.hitContainers = new Set();
                    if (checkSegmentHitDbContainers(arm.originX, arm.originY, arm.tipX, arm.tipY, 22, fighter, "Soco Elástico", arm.hitContainers)) {
                        arm.resolved = true;
                    }
                }
                const elasticCands = (typeof getEnemiesOf === "function")
                    ? getEnemiesOf(fighter)
                    : (resolvedTarget ? [resolvedTarget] : []);
                for (const cand of elasticCands) {
                    if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                    const distToSeg = pointToSegmentDist(
                        cand.x,
                        cand.y + cand.floatOffsetY,
                        arm.originX,
                        arm.originY,
                        arm.tipX,
                        arm.tipY
                    );

                    if (distToSeg <= 22 + cand.radius) {
                        arm.hitDone = true;

                        if (cand.estado === ESTADOS.DEFENDENDO && cand.parryTimer > 0) {
                            const targetPerfil = getPerfil(cand);
                            const gDmg = cfg.danoGuarda * getClasse(cand).danoGuardaRecebido * (targetPerfil.danoGuardaRecebidoMult || 1.0) * getTacticalGuardMultiplier(cand);
                            const parryTac = computeTacticalDamageBonus(cand, fighter, "fisico", { sourceKey: "k" });
                            const parryAbsorbed = Math.round(cfg.dano * armDanoMult * getClasse(fighter).danoFisico * (1 + parryTac.totalBonus));
                            arm.resolved = true;
                            triggerPerfectParryNormal(cand, fighter, gDmg, true, parryAbsorbed, "Soco Elástico");
                            fighter.elasticArm = null;
                            fighter.estado = ESTADOS.HITSTUN;
                            fighter.hitstunTimer = cfg.aberturaParry;
                            fighter.vx = -arm.dirX * 280;
                            fighter.vy = -arm.dirY * 160 - 40;
                            spawnFloatingText(fighter.x, fighter.y - 68, `ABERTURA! (${cfg.aberturaParry.toFixed(2)}s)`, "#fde047", 14);
                            return;
                        }

                        const wasDefending = cand.estado === ESTADOS.DEFENDENDO;
                        const dmgScaled = cfg.dano * armDanoMult * getClasse(fighter).danoFisico;
                        const distFighters = Math.hypot(cand.x - fighter.x, cand.y - fighter.y);

                        const dealt = applyDamage(cand, fighter, {
                            rawDamage: dmgScaled,
                            guardDamage: cfg.danoGuarda,
                            damageType: "fisico",
                            sourceKey: "k",
                            actionName: "Soco Elástico",
                            isMelee: true,
                            knockbackX: wasDefending ? arm.dirX * 165 : 0,
                            knockbackY: wasDefending ? arm.dirY * 120 : 0,
                            hitstun: cfg.hitstun,
                            hitstop: 0.045,
                            forceKnockback: false,
                            shake: 6.5,
                            impactColor: fighter.raca.corEnergia,
                            impactX: arm.tipX,
                            impactY: arm.tipY
                        });
                        if (dealt >= 0) arm.resolved = true;

                        if (dealt > 0) registerComboHit(dealt, fighter, cand);

                        const minPullDist = cfg.distanciaMinimaPuxao !== undefined ? cfg.distanciaMinimaPuxao : 125;
                        if (!wasDefending &&
                            cand.estado === ESTADOS.HITSTUN &&
                            !cand.knockedOut &&
                            distFighters > minPullDist &&
                            (cand.pullImmuneTimer || 0) <= 0) {
                            arm.grabbedTarget = cand;
                            arm.pullRemaining = armPuxaoDist;
                            cand.pullImmuneTimer = cfg.imunidadePuxao !== undefined ? cfg.imunidadePuxao : 0.45;
                            spawnFloatingText(cand.x, cand.y - 78, "PUXADO!", fighter.raca.corEnergia, 13);
                        }

                        arm.phase = "volta";
                        arm.elapsed = 0;
                        arm.retractStartLength = arm.length;
                        return;
                    }
                }
            }

            if (arm.elapsed >= armTempoIda) {
                arm.phase = "volta";
                arm.elapsed = 0;
                arm.retractStartLength = arm.length;
            }
        } else {
            arm.elapsed += dt;
            const t = clamp(arm.elapsed / armTempoVolta, 0, 1);
            arm.length = lerp(arm.retractStartLength, 0, t);
            arm.tipX = arm.originX + arm.dirX * arm.length;
            arm.tipY = arm.originY + arm.dirY * arm.length;

            if (arm.grabbedTarget && arm.pullRemaining > 0) {
                const victim = arm.grabbedTarget;
                if (victim.estado === ESTADOS.HITSTUN && !victim.knockedOut && victim.invulnTimer <= 0) {
                    const dx = fighter.x - victim.x;
                    const dy = fighter.y - victim.y;
                    const dist = Math.hypot(dx, dy);
                    const minGap = 62;
                    if (dist > minGap) {
                        const desiredStep = (armPuxaoDist / armTempoVolta) * dt;
                        const step = Math.min(desiredStep, arm.pullRemaining, dist - minGap);
                        victim.x = clamp(
                            victim.x + (dx / dist) * step,
                            CONFIG.ARENA.WALL_MARGIN,
                            CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN
                        );
                        victim.y = clamp(
                            victim.y + (dy / dist) * step,
                            CONFIG.ARENA.CEILING_MARGIN,
                            CONFIG.ARENA.GROUND_Y - victim.radius
                        );
                        arm.pullRemaining = Math.max(0, arm.pullRemaining - step);
                    } else {
                        arm.pullRemaining = 0;
                    }
                } else {
                    arm.grabbedTarget = null;
                    arm.pullRemaining = 0;
                }
            }

            if (arm.elapsed >= armTempoVolta) {
                clearElasticArm(fighter, true);
                fighter.estado = ESTADOS.LIVRE;
            }
        }
    }

    function fireCurvedKiBlast(owner, target = null, dirX = null, dirY = null) {
        if (!owner) return;
        const resolvedTarget = target || getOpponent(owner);

        let dx = dirX;
        let dy = dirY;
        if (typeof dx !== "number" || typeof dy !== "number" || (!dx && !dy)) {
            if (resolvedTarget && !isFighterHumanControlled(owner)) {
                dx = resolvedTarget.x - owner.x;
                dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
            } else {
                dx = owner.facing;
                dy = 0;
            }
        }

        const mag = Math.hypot(dx, dy) || 1;
        let nx = dx / mag;
        let ny = dy / mag;
        if ((owner.confusaoMiraTimer || 0) > 0) {
            const dev = (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.18);
            const ang = Math.atan2(ny, nx) + dev;
            nx = Math.cos(ang);
            ny = Math.sin(ang);
        }
        const physScale = owner.escalaFisica || 1.0;
        const spawnX = owner.x + nx * (38 * physScale);
        const spawnY = owner.y + owner.floatOffsetY + ny * (32 * physScale) - 4;
        const perfil = getPerfil(owner);
        const estiloOwner = getEstiloRacial(owner);
        const curvaKMult = estiloOwner.curvaKMult || 1.0;
        const blastSpeed = CONFIG.KI_BLAST.SPEED * (perfil.projetilVelMult || 1.0);
        const damageScaled = CONFIG.combate.danoK * getClasse(owner).danoEnergia * (perfil.projetilDanoMult || 1.0);
        const coneHalf = CONFIG.KI_BLAST.CONE_HALF_ANGLE * (perfil.projetilConeMult || 1.0) * curvaKMult;
        const turnR = CONFIG.KI_BLAST.TURN_RATE * (perfil.projetilConeMult || 1.0) * curvaKMult;
        const distAtFire = resolvedTarget
            ? Math.hypot(resolvedTarget.x - owner.x, (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY))
            : 0;
        const magoMinDist = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoDistanciaMin) || 380;
        const isLongRangeMago = getClasse(owner).id === "mago" && distAtFire > magoMinDist;
        const isShadow = owner.raca && owner.raca.tipoK === "projetil_sombrio";
        const isHakaiOrb = owner.raca && owner.raca.tipoK === "hakai_orb";
        const hCfg = isHakaiOrb ? (owner.raca.passivaConfig || {}) : {};
        const extraGuardK = isShadow ? ((owner.raca.passivaConfig && owner.raca.passivaConfig.danoGuardaExtraK) || 3) : 0;
        const baseOrbDmg = isHakaiOrb ? (hCfg.hakaiOrbDano !== undefined ? hCfg.hakaiOrbDano : 6) : CONFIG.combate.danoK;
        const hakaiDmgScaled = baseOrbDmg * getClasse(owner).danoEnergia * (perfil.projetilDanoMult || 1.0);
        if (owner.stats) owner.stats.golpesTentados += 1;

        gameState.projectiles.push({
            tipo: isHakaiOrb ? "hakai_orb" : (isShadow ? "projetil_sombrio" : "ki_blast"),
            owner,
            target: resolvedTarget,
            x: spawnX, y: spawnY,
            vx: nx * blastSpeed,
            vy: ny * blastSpeed,
            speed: blastSpeed,
            radius: isHakaiOrb ? (CONFIG.KI_BLAST.RADIUS + 2) : CONFIG.KI_BLAST.RADIUS,
            damage: isHakaiOrb ? hakaiDmgScaled : damageScaled,
            guardDamage: isHakaiOrb ? (hCfg.hakaiOrbGuarda !== undefined ? hCfg.hakaiOrbGuarda : 11) : (CONFIG.danoGuarda.K + extraGuardK),
            penetracaoDefesa: isHakaiOrb ? (hCfg.hakaiOrbPenetracao !== undefined ? hCfg.hakaiOrbPenetracao : 0.25) : 0,
            isLongRangeMago,
            isCurvaHumana: curvaKMult > 1.0,
            hasCurved: false,
            homingClone: null,
            color: isHakaiOrb ? "#7e22ce" : (isShadow ? "#7e22ce" : owner.raca.corEnergia),
            coreColor: isHakaiOrb ? "#f0abfc" : (isShadow ? "#e9d5ff" : owner.raca.corEnergiaNucleo),
            coneHalfAngle: coneHalf,
            turnRate: turnR,
            life: CONFIG.KI_BLAST.LIFETIME,
            maxLife: CONFIG.KI_BLAST.LIFETIME,
            lockPerdido: false,
            rebatido: false,
            resolved: false,
            isCurving: false,
            trail: []
        });

        owner.vx -= nx * 55;
        owner.vy -= ny * 55;
        spawnShockwave(spawnX, spawnY, 8, 34, isHakaiOrb ? "#9333ea" : owner.raca.corEnergia, 0.14);
        spawnImpactSparks(spawnX, spawnY, isHakaiOrb ? "#e879f9" : owner.raca.corEnergia, 6);
        if (typeof DA.playSfx === "function") {
            DA.playSfx(isHakaiOrb ? "hakai" : "ki_blast", isHakaiOrb ? { light: true } : { isBarrage: false });
        }
    }

    function fireDeathBeam(owner, target = null, dirX = null, dirY = null) {
        if (!owner) return;
        const resolvedTarget = target || getOpponent(owner);

        let dx = dirX;
        let dy = dirY;
        if (typeof dx !== "number" || typeof dy !== "number" || (!dx && !dy)) {
            if (resolvedTarget && !isFighterHumanControlled(owner)) {
                dx = resolvedTarget.x - owner.x;
                dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
            } else {
                dx = owner.facing;
                dy = 0;
            }
        }

        const mag = Math.hypot(dx, dy) || 1;
        const nx = dx / mag;
        const ny = dy / mag;
        const physScale = owner.escalaFisica || 1.0;
        const spawnX = owner.x + nx * (36 * physScale);
        const spawnY = owner.y + owner.floatOffsetY + ny * (30 * physScale) - 4;
        const perfil = getPerfil(owner);
        const dbCfg = CONFIG.DEATH_BEAM_K || {};
        const beamSpeed = (dbCfg.velocidade || 1350) * (perfil.projetilVelMult || 1.0);
        const damageScaled = (dbCfg.dano || 6) * getClasse(owner).danoEnergia * (perfil.projetilDanoMult || 1.0);
        const guardDamage = dbCfg.danoGuarda || 8;
        const distAtFire = resolvedTarget
            ? Math.hypot(resolvedTarget.x - owner.x, (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY))
            : 0;
        const magoMinDist = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoDistanciaMin) || 380;
        const isLongRangeMago = getClasse(owner).id === "mago" && distAtFire > magoMinDist;
        if (owner.stats) owner.stats.golpesTentados += 1;

        gameState.projectiles.push({
            tipo: "death_beam",
            owner,
            target: resolvedTarget,
            x: spawnX,
            y: spawnY,
            vx: nx * beamSpeed,
            vy: ny * beamSpeed,
            speed: beamSpeed,
            radius: dbCfg.radius || 8,
            damage: damageScaled,
            guardDamage,
            isLongRangeMago,
            color: owner.raca.corEnergia || "#a855f7",
            coreColor: owner.raca.corEnergiaNucleo || "#fdf4ff",
            coneHalfAngle: 0,
            turnRate: 0,
            straightLine: true,
            life: dbCfg.lifetime || 1.8,
            maxLife: dbCfg.lifetime || 1.8,
            lockPerdido: true,
            rebatido: false,
            resolved: false,
            isCurving: false,
            trail: []
        });

        owner.vx -= nx * 32;
        owner.vy -= ny * 32;
        spawnShockwave(spawnX, spawnY, 5, 24, owner.raca.corEnergia || "#a855f7", 0.11);
        spawnImpactSparks(spawnX, spawnY, owner.raca.corEnergiaNucleo || "#fdf4ff", 5);
        if (typeof DA.playSfx === "function") DA.playSfx("ki_blast", { isDeathBeam: true });
    }

    // --- TECLA I: HABILIDADES DO CATÁLOGO + JANELA DE CONTRA-FEIXE + BEAM CLASH ---
    function isBeamType(tipo) {
        return tipo === "feixe" || tipo === "perfurante";
    }

    function isOpponentFiringBeamAt(fighter, opponent) {
        if (!fighter) return false;
        const enemies = (typeof getEnemiesOf === "function")
            ? getEnemiesOf(fighter)
            : (opponent ? [opponent] : []);
        const clashCfg = CONFIG.BEAM_CLASH || {};
        const coneDeg = clashCfg.clashConeDeg !== undefined ? clashCfg.clashConeDeg : 35;
        const maxAngleDiff = ((coneDeg + 15) * Math.PI) / 180;

        const fx = fighter.x;
        const fy = fighter.y + fighter.floatOffsetY;

        for (const opp of enemies) {
            if (!opp || opp.knockedOut) continue;
            if (opp.estado === ESTADOS.PREPARANDO_I) {
                const oppSkill = getEspecialSkill(opp);
                if (oppSkill && isBeamType(oppSkill.tipo)) {
                    const angToFighter = Math.atan2(fy - (opp.y + opp.floatOffsetY), fx - opp.x);
                    if (Math.abs(normalizeAngle(opp.beamAngle - angToFighter)) <= maxAngleDiff) {
                        return true;
                    }
                }
            }
            if (opp.estado === ESTADOS.DISPARANDO_BEAM) {
                for (const bm of gameState.beams) {
                    if (bm.owner === opp && isBeamType(bm.tipo) && !bm.hitDone) {
                        const angToFighter = Math.atan2(fy - bm.y, fx - bm.x);
                        if (Math.abs(normalizeAngle(bm.angle - angToFighter)) <= maxAngleDiff) {
                            return true;
                        }
                    }
                }
            }
        }

        return false;
    }

    function handleKeyIRelease(fighter, target, ctrl = input, slot = 1) {
        if (!fighter) return;
        const resolvedTarget = target || getOpponent(fighter);

        if (fighter.estado === ESTADOS.CARREGANDO_GENKI) {
            if (fighter.iChargeTime >= CONFIG.ESPECIAL_I.GENKI_MIN_CHARGE) {
                launchGenkiDama(fighter, resolvedTarget, getDirectionalInput(slot));
            } else {
                fighter.estado = ESTADOS.LIVRE;
                fighter.iChargeTime = 0;
                fighter.iChargeRatio = 0;
                fighter.iMaxAnnounced = false;
                startKamehameha(fighter, resolvedTarget);
            }
            return;
        }

        if (!ctrl.iChargeActivated && ctrl.iHoldTime < CONFIG.ESPECIAL_I.HOLD_THRESHOLD) {
            if (isActionLocked(fighter) || fighter.estado === ESTADOS.ATACANDO_J || fighter.cooldownI > 0) return;
            startKamehameha(fighter, resolvedTarget);
        }
    }

    function fireRapidBarrageShot(owner, skill, target = null, fallbackDirX = null, fallbackDirY = null, isComboCancel = false, ultOpts = null) {
        if (!owner || !skill) return;
        const resolvedTarget = target || getOpponent(owner);

        let dx = fallbackDirX !== null ? fallbackDirX : owner.facing;
        let dy = fallbackDirY !== null ? fallbackDirY : 0;

        if (!ultOpts) {
            if (isFighterHumanControlled(owner)) {
                const dir = getDirectionalInput(getFighterSlot(owner));
                if (dir.active) {
                    dx = dir.x;
                    dy = dir.y;
                } else if (resolvedTarget && !resolvedTarget.knockedOut) {
                    dx = resolvedTarget.x - owner.x;
                    dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
                }
            } else if (resolvedTarget && !resolvedTarget.knockedOut) {
                dx = resolvedTarget.x - owner.x;
                dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
            }
        }

        const mag = Math.hypot(dx, dy) || 1;
        let nx = dx / mag;
        let ny = dy / mag;
        if (ultOpts && ultOpts.fanAngle) {
            const baseAng = Math.atan2(ny, nx) + ultOpts.fanAngle;
            nx = Math.cos(baseAng);
            ny = Math.sin(baseAng);
        }
        if (Math.abs(nx) > 0.05) owner.facing = nx > 0 ? 1 : -1;

        const perpX = -ny;
        const perpY = nx;
        const spreadOffset = (Math.random() - 0.5) * 18;
        const physScale = owner.escalaFisica || 1.0;
        const spawnX = owner.x + nx * (36 * physScale) + perpX * spreadOffset;
        const spawnY = owner.y + owner.floatOffsetY + ny * (30 * physScale) - 4 + perpY * spreadOffset;

        const perfil = getPerfil(owner);
        const isUlt = Boolean(ultOpts);
        const shotSpeed = (skill.velocidade || 780) * (isUlt ? (perfil.ultimateVelMult || 1.0) : (perfil.especialVelMult || 1.0));
        const totalShots = isUlt ? (ultOpts.totalShots || 6) : Math.max(1, (skill.qtdProjeteis || 5) + (perfil.rajadaQtdBonus || 0));
        const baseShotDmg = (isUlt && ultOpts.damagePerShot !== undefined)
            ? ultOpts.damagePerShot
            : (skill.danoTotalBarrage ? ((skill.danoBase || 18) / Math.max(1, totalShots)) : (skill.danoBase || 4));
        const damageScaled = baseShotDmg * getClasse(owner).danoEnergia * (isUlt ? (perfil.ultimateDanoMult || 1.0) : (perfil.especialDanoMult || 1.0));
        const guardDmg = isUlt ? (ultOpts.guardDamage || 18) : Math.max(8, Math.round(CONFIG.danoGuarda.especialToqueI / totalShots));
        const distAtFire = resolvedTarget
            ? Math.hypot(resolvedTarget.x - owner.x, (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY))
            : 0;
        const magoMinDist = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoDistanciaMin) || 380;
        const isLongRangeMago = getClasse(owner).id === "mago" && distAtFire > magoMinDist;

        if (owner.stats) owner.stats.golpesTentados += 1;

        gameState.projectiles.push({
            tipo: "rajada_rapida",
            skillId: skill.id || null,
            owner,
            target: resolvedTarget,
            x: spawnX,
            y: spawnY,
            vx: nx * shotSpeed,
            vy: ny * shotSpeed,
            speed: shotSpeed,
            radius: isUlt ? 17 : 13,
            damage: damageScaled,
            guardDamage: guardDmg,
            isUltimateBarrage: isUlt,
            isComboCancel: Boolean(isComboCancel),
            isLongRangeMago,
            prismatico: Boolean(skill.prismatico),
            skillName: skill.nome,
            color: skill.corAura || "#38bdf8",
            coreColor: skill.corNucleo || "#fef08a",
            coneHalfAngle: isUlt ? ((82 * Math.PI) / 180) : ((24 * Math.PI) / 180),
            turnRate: isUlt ? 2.85 : 1.05,
            life: isUlt ? 2.8 : 2.2,
            maxLife: isUlt ? 2.8 : 2.2,
            lockPerdido: false,
            rebatido: false,
            resolved: false,
            isCurving: false,
            trail: []
        });

        owner.vx -= nx * (isUlt ? 18 : 24);
        owner.vy -= ny * (isUlt ? 18 : 24);
        spawnShockwave(spawnX, spawnY, 6, isUlt ? 34 : 26, skill.corAura || "#38bdf8", 0.12);
        spawnImpactSparks(spawnX, spawnY, skill.corAura || "#38bdf8", isUlt ? 7 : 5);
        if (typeof DA.playSfx === "function") DA.playSfx("ki_blast", { isBarrage: true });
    }

    function fireCuttingDisc(owner, skill, target = null, fallbackDirX = null, fallbackDirY = null, isComboCancel = false, ultOpts = null) {
        if (!owner || !skill) return;
        const resolvedTarget = target || getOpponent(owner);

        let dx = fallbackDirX !== null ? fallbackDirX : owner.facing;
        let dy = fallbackDirY !== null ? fallbackDirY : 0;

        if (isFighterHumanControlled(owner)) {
            const dir = getDirectionalInput(getFighterSlot(owner));
            if (dir.active) {
                dx = dir.x;
                dy = dir.y;
            } else if (resolvedTarget && !resolvedTarget.knockedOut) {
                dx = resolvedTarget.x - owner.x;
                dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
            }
        } else if (resolvedTarget && !resolvedTarget.knockedOut) {
            dx = resolvedTarget.x - owner.x;
            dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
        }

        const mag = Math.hypot(dx, dy) || 1;
        let nx = dx / mag;
        let ny = dy / mag;
        if ((owner.confusaoMiraTimer || 0) > 0) {
            const dev = (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.18);
            const ang = Math.atan2(ny, nx) + dev;
            nx = Math.cos(ang);
            ny = Math.sin(ang);
        }
        if (Math.abs(nx) > 0.05) owner.facing = nx > 0 ? 1 : -1;

        const physScale = owner.escalaFisica || 1.0;
        const spawnX = owner.x + nx * (40 * physScale);
        const spawnY = owner.y + owner.floatOffsetY + ny * (34 * physScale) - 6;

        const perfil = getPerfil(owner);
        const isUltCut = Boolean(ultOpts);
        const discSpeed = (skill.velocidade || 840) * (isUltCut ? (perfil.ultimateVelMult || 1.08) : (perfil.especialVelMult || 1.0));
        const rawBaseDmg = (ultOpts && ultOpts.damageOverride !== undefined) ? ultOpts.damageOverride : (skill.danoBase || 16);
        const damageScaled = rawBaseDmg * getClasse(owner).danoEnergia * (isUltCut ? (perfil.ultimateDanoMult || 1.0) : (perfil.especialDanoMult || 1.0));
        const guardDmg = CONFIG.danoGuarda.especialToqueI;
        const basePen = skill.penetracaoDefesa !== undefined ? skill.penetracaoDefesa : (skill.ignoraGuardaPct !== undefined ? skill.ignoraGuardaPct : 0.55);
        const penetracaoDefesa = clamp(basePen + (perfil.especialPenetracaoBonus || 0), 0, 0.90);
        const distAtFire = resolvedTarget
            ? Math.hypot(resolvedTarget.x - owner.x, (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY))
            : 0;
        const magoMinDist = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoDistanciaMin) || 380;
        const isLongRangeMago = getClasse(owner).id === "mago" && distAtFire > magoMinDist;

        if (owner.stats) owner.stats.golpesTentados += 1;

        gameState.projectiles.push({
            tipo: "cortante",
            skillId: skill.id || null,
            formaProjetil: skill.formaProjetil || null,
            owner,
            target: resolvedTarget,
            x: spawnX,
            y: spawnY,
            vx: nx * discSpeed,
            vy: ny * discSpeed,
            speed: discSpeed,
            radius: (ultOpts && ultOpts.radiusOverride) ? ultOpts.radiusOverride : (skill.raio || 26),
            damage: damageScaled,
            guardDamage: guardDmg,
            penetracaoDefesa,
            isComboCancel: Boolean(isComboCancel),
            isLongRangeMago,
            skillName: skill.nome,
            color: skill.corAura || "#ec4899",
            coreColor: skill.corNucleo || "#fdf4ff",
            coneHalfAngle: (14 * Math.PI) / 180,
            turnRate: 0.72,
            life: 2.5,
            maxLife: 2.5,
            lockPerdido: false,
            rebatido: false,
            resolved: false,
            isCurving: false,
            trail: []
        });

        owner.vx -= nx * 70;
        owner.vy -= ny * 70;
        spawnShockwave(spawnX, spawnY, 10, 46, skill.corAura || "#ec4899", 0.18);
        spawnImpactSparks(spawnX, spawnY, skill.corAura || "#ec4899", 10);
        if (typeof DA.playSfx === "function") DA.playSfx(skill.somEspada ? "sword_slash" : "cortante");
    }

    function fireEnergySphere(owner, skill, target = null, fallbackDirX = null, fallbackDirY = null, isComboCancel = false) {
        if (!owner || !skill) return;
        const resolvedTarget = target || getOpponent(owner);

        let dx = fallbackDirX !== null ? fallbackDirX : owner.facing;
        let dy = fallbackDirY !== null ? fallbackDirY : 0;

        if (fallbackDirX === null && fallbackDirY === null) {
            if (isFighterHumanControlled(owner)) {
                const dir = getDirectionalInput(getFighterSlot(owner));
                if (dir.active) {
                    dx = dir.x;
                    dy = dir.y;
                } else if (resolvedTarget && !resolvedTarget.knockedOut) {
                    dx = resolvedTarget.x - owner.x;
                    dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
                }
            } else if (resolvedTarget && !resolvedTarget.knockedOut) {
                dx = resolvedTarget.x - owner.x;
                dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY);
            }
        }

        const mag = Math.hypot(dx, dy) || 1;
        let nx = dx / mag;
        let ny = dy / mag;
        if ((owner.confusaoMiraTimer || 0) > 0) {
            const dev = (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.18);
            const ang = Math.atan2(ny, nx) + dev;
            nx = Math.cos(ang);
            ny = Math.sin(ang);
        }
        if (Math.abs(nx) > 0.05) owner.facing = nx > 0 ? 1 : -1;

        const physScale = owner.escalaFisica || 1.0;
        const spawnX = owner.x + nx * (40 * physScale);
        const spawnY = owner.y + owner.floatOffsetY + ny * (34 * physScale) - 6;

        const perfil = getPerfil(owner);
        const sphereSpeed = (skill.velocidade || 860) * (perfil.especialVelMult || 1.0);
        const damageScaled = (skill.danoBase || 21) * getClasse(owner).danoEnergia * (perfil.especialDanoMult || 1.0);
        const guardDmg = CONFIG.danoGuarda.especialToqueI;
        const basePen = skill.penetracaoDefesa !== undefined ? skill.penetracaoDefesa : (skill.ignoraGuardaPct || 0);
        const penetracaoDefesa = clamp(basePen + (perfil.especialPenetracaoBonus || 0), 0, 0.90);
        const distAtFire = resolvedTarget
            ? Math.hypot(resolvedTarget.x - owner.x, (resolvedTarget.y + resolvedTarget.floatOffsetY) - (owner.y + owner.floatOffsetY))
            : 0;
        const magoMinDist = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoDistanciaMin) || 380;
        const isLongRangeMago = getClasse(owner).id === "mago" && distAtFire > magoMinDist;
        const isStrongHoming = Boolean(skill.teleguiadaForte);

        if (owner.stats) owner.stats.golpesTentados += 1;

        gameState.projectiles.push({
            tipo: "esfera",
            skillId: skill.id || null,
            owner,
            target: resolvedTarget,
            x: spawnX,
            y: spawnY,
            vx: nx * sphereSpeed,
            vy: ny * sphereSpeed,
            speed: sphereSpeed,
            radius: skill.raio || 24,
            raioExplosao: skill.raioExplosao || 0,
            damage: damageScaled,
            guardDamage: guardDmg,
            penetracaoDefesa,
            isComboCancel: Boolean(isComboCancel),
            isLongRangeMago,
            skillName: skill.nome,
            color: skill.corAura || "#ef4444",
            coreColor: skill.corNucleo || "#fef08a",
            coneHalfAngle: isStrongHoming ? ((78 * Math.PI) / 180) : ((16 * Math.PI) / 180),
            turnRate: isStrongHoming ? 3.15 : 0.95,
            life: isStrongHoming ? 3.0 : 2.4,
            maxLife: isStrongHoming ? 3.0 : 2.4,
            lockPerdido: false,
            rebatido: false,
            resolved: false,
            isCurving: false,
            trail: []
        });

        owner.vx -= nx * 75;
        owner.vy -= ny * 75;
        spawnShockwave(spawnX, spawnY, 12, 56, skill.corAura || "#ef4444", 0.22);
        spawnImpactSparks(spawnX, spawnY, skill.corAura || "#ef4444", 14);
        if (typeof DA.playSfx === "function") {
            DA.playSfx("ki_blast", { heavy: true });
        }
    }

    function startKamehameha(fighter, target = null, isComboCancel = false, aimPoint = null) {
        if (!fighter) return;
        const resolvedTarget = target || getOpponent(fighter);
        const skill = getEspecialSkill(fighter);
        const perfil = getPerfil(fighter);
        const espCd = skill.cooldown * (perfil.especialCooldownMult || 1.0);
        const beamCost = getKiCost(fighter, skill.custoKi);
        if (fighter.ki < beamCost) {
            triggerInsufficientKi(fighter, beamCost);
            return;
        }
        if (fighter === gameState.player) {
            if (gameState.smartHints) gameState.smartHints.playerUsedSpecial = true;
            completeTrainingObjective("special_i");
        }

        if (skill.tipo === "cortante") {
            fighter.ki = Math.max(0, fighter.ki - beamCost);
            fighter.cooldownI = espCd;
            fighter.cooldownIMax = espCd;
            if (fighter.estado === ESTADOS.DASH) {
                fighter.estado = ESTADOS.LIVRE;
                const ctrl = inputControllers[getFighterSlot(fighter)];
                if (ctrl) ctrl.lDashActivated = false;
            }
            let cutDirX = null;
            let cutDirY = null;
            if (aimPoint) {
                const adx = aimPoint.x - fighter.x;
                const ady = aimPoint.y - (fighter.y + fighter.floatOffsetY);
                const ad = Math.hypot(adx, ady) || 1;
                cutDirX = adx / ad;
                cutDirY = ady / ad;
                if (Math.abs(cutDirX) > 0.05) fighter.facing = cutDirX > 0 ? 1 : -1;
            }
            fireCuttingDisc(fighter, skill, resolvedTarget, cutDirX, cutDirY, isComboCancel);
            spawnFloatingText(fighter.x, fighter.y - 62, `${skill.nome}!`, skill.corAura || "#ec4899", 15);
            return;
        }

        if (skill.tipo === "esfera") {
            fighter.ki = Math.max(0, fighter.ki - beamCost);
            fighter.cooldownI = espCd;
            fighter.cooldownIMax = espCd;
            if (fighter.estado === ESTADOS.DASH) {
                fighter.estado = ESTADOS.LIVRE;
                const ctrl = inputControllers[getFighterSlot(fighter)];
                if (ctrl) ctrl.lDashActivated = false;
            }
            let sphDirX = null;
            let sphDirY = null;
            if (aimPoint) {
                const adx = aimPoint.x - fighter.x;
                const ady = aimPoint.y - (fighter.y + fighter.floatOffsetY);
                const ad = Math.hypot(adx, ady) || 1;
                sphDirX = adx / ad;
                sphDirY = ady / ad;
                if (Math.abs(sphDirX) > 0.05) fighter.facing = sphDirX > 0 ? 1 : -1;
            }
            fireEnergySphere(fighter, skill, resolvedTarget, sphDirX, sphDirY, isComboCancel);
            spawnFloatingText(fighter.x, fighter.y - 62, `${skill.nome}!`, skill.corAura || "#ef4444", 15);
            return;
        }

        if (skill.tipo === "rajada_rapida") {
            fighter.ki = Math.max(0, fighter.ki - beamCost);
            fighter.cooldownI = espCd;
            fighter.cooldownIMax = espCd;
            if (fighter.estado === ESTADOS.DASH) {
                fighter.estado = ESTADOS.LIVRE;
                const ctrl = inputControllers[getFighterSlot(fighter)];
                if (ctrl) ctrl.lDashActivated = false;
            }

            let dirX = fighter.facing;
            let dirY = 0;
            if (aimPoint) {
                const adx = aimPoint.x - fighter.x;
                const ady = aimPoint.y - (fighter.y + fighter.floatOffsetY);
                const ad = Math.hypot(adx, ady) || 1;
                dirX = adx / ad;
                dirY = ady / ad;
                if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;
            } else if (isFighterHumanControlled(fighter)) {
                const dir = getDirectionalInput(getFighterSlot(fighter));
                if (dir.active) {
                    dirX = dir.x;
                    dirY = dir.y;
                } else if (resolvedTarget) {
                    const dx = resolvedTarget.x - fighter.x;
                    const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                    const d = Math.hypot(dx, dy) || 1;
                    dirX = dx / d;
                    dirY = dy / d;
                }
            } else if (resolvedTarget) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                const d = Math.hypot(dx, dy) || 1;
                dirX = dx / d;
                dirY = dy / d;
            }

            const qtd = Math.max(1, (skill.qtdProjeteis || 5) + (perfil.rajadaQtdBonus || 0));
            const interval = (skill.intervaloDisparo || 0.085) * (perfil.rajadaIntervaloMult || 1.0);
            fighter.salvoSkill = skill;
            fighter.salvoTarget = resolvedTarget;
            fighter.salvoInterval = interval;
            fighter.salvoDirX = dirX;
            fighter.salvoDirY = dirY;
            fighter.salvoComboCancel = Boolean(isComboCancel);
            fighter.salvoRemaining = qtd - 1;
            fighter.salvoTimer = interval;

            fireRapidBarrageShot(fighter, skill, resolvedTarget, dirX, dirY, fighter.salvoComboCancel);
            spawnFloatingText(fighter.x, fighter.y - 62, `${skill.nome}!`, skill.corAura || "#38bdf8", 15);
            return;
        }

        if (skill.tipo === "explosao_area") {
            fighter.ki = Math.max(0, fighter.ki - beamCost);
            fighter.cooldownI = espCd;
            fighter.cooldownIMax = espCd;
            if (fighter.estado === ESTADOS.DASH) {
                fighter.estado = ESTADOS.LIVRE;
                const ctrl = inputControllers[getFighterSlot(fighter)];
                if (ctrl) ctrl.lDashActivated = false;
            }

            const radius = lerp(skill.raioBase || 145, skill.raioMax || 230, isComboCancel ? 0.85 : 0.60) * (perfil.especialLarguraMult || 1.0);
            const damage = Math.round((skill.danoBase || 20) * (perfil.especialDanoMult || 1.0) * getClasse(fighter).danoEnergia);
            const cx = fighter.x;
            const cy = fighter.y + fighter.floatOffsetY;

            if (fighter.stats) fighter.stats.golpesTentados += 1;

            let hitRegistered = false;
            const areaTargetsEsp = (typeof getEnemiesOf === "function")
                ? getEnemiesOf(fighter)
                : (resolvedTarget ? [resolvedTarget] : []);
            for (const cand of areaTargetsEsp) {
                if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                const dx = cand.x - cx;
                const dy = (cand.y + cand.floatOffsetY) - cy;
                const dist = Math.hypot(dx, dy);
                if (dist <= radius + cand.radius) {
                    const nx = dist > 1 ? (dx / dist) : fighter.facing;
                    const ny = dist > 1 ? (dy / dist) : -0.35;
                    const dealt = applyDamage(cand, fighter, {
                        rawDamage: damage,
                        guardDamage: CONFIG.danoGuarda.especialToqueI,
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: skill.nome,
                        isComboCancel: Boolean(isComboCancel),
                        extraTags: ["area"],
                        knockbackX: nx * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 1.15,
                        knockbackY: ny * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.55 - 80,
                        hitstun: 0.68,
                        hitstop: 0.085,
                        forceKnockback: true,
                        shake: 14.0,
                        impactColor: skill.corAura,
                        impactX: cand.x,
                        impactY: cand.y
                    });
                    if (dealt >= 0) hitRegistered = true;
                    if (dealt > 0) registerComboHit(dealt, fighter, cand);
                }
            }
            if (!hitRegistered && fighter.stats) {
                fighter.stats.golpesErrados += 1;
            }

            if (Array.isArray(gameState.arenaDrops) && gameState.arenaDrops.length > 0) {
                const dropRadius = (CONFIG.DROPS && CONFIG.DROPS.raioColeta) || 30;
                for (let dIdx = gameState.arenaDrops.length - 1; dIdx >= 0; dIdx--) {
                    const drop = gameState.arenaDrops[dIdx];
                    if (!drop || drop.phase !== "ACTIVE") continue;
                    if (Math.hypot(drop.x - cx, drop.y - cy) <= radius + dropRadius) {
                        damageArenaDrop(drop, 2, fighter, skill.nome);
                    }
                }
            }

            if (gameState.dragonBallMode && Array.isArray(gameState.dragonBalls)) {
                const dbCfg = CONFIG.DRAGON_BALLS || {};
                const impI = dbCfg.rebateImpulsoI || 950;
                checkAttackHitDbContainers(cx, cy, radius, fighter, skill.nome);
                if (gameState.dbRuleEra === "GT_CORROMPIDO") {
                    const ballR = getDragonBallPhysicsRadius();
                    for (const ball of gameState.dragonBalls) {
                        if (ball && ball.state === "FREE" && Math.hypot(ball.x - cx, ball.y - cy) <= radius + ballR) {
                            purifyDragonBallIfCorrupted(ball, fighter);
                        }
                    }
                }
                if (typeof DA.applyShockwaveToDragonBalls === "function") {
                    DA.applyShockwaveToDragonBalls(cx, cy, radius, impI);
                } else {
                    const ballRadius = dbCfg.raioFisica || 18;
                    for (const ball of gameState.dragonBalls) {
                        if (!ball || ball.state !== "FREE") continue;
                        const bdx = ball.x - cx;
                        const bdy = ball.y - cy;
                        const bdist = Math.hypot(bdx, bdy);
                        if (bdist <= radius + ballRadius) {
                            const nxB = bdist > 1 ? (bdx / bdist) : fighter.facing;
                            const nyB = bdist > 1 ? (bdy / bdist) : -0.4;
                            reboundDragonBall(ball, nxB, nyB, impI, fighter, skill.nome);
                        }
                    }
                }
            }

            if (typeof DA.spawnAreaExplosion === "function") {
                DA.spawnAreaExplosion(cx, cy, radius, skill.corAura, skill.corNucleo);
            } else {
                spawnMegaGenkiExplosion(cx, cy, radius * 0.55, skill.corAura, false);
            }
            if (typeof DA.playSfx === "function") {
                DA.playSfx("area_explosion");
                if (skill.id === "colossal_slash") {
                    DA.playSfx("jiren_power");
                }
            }

            fighter.estado = ESTADOS.LANCANDO_GENKI;
            fighter.genkiThrowTimer = 0.22;
            fighter.vx = 0;
            fighter.vy = 0;
            spawnFloatingText(fighter.x, fighter.y - 62, `${skill.nome}!`, skill.corAura || "#f97316", 15);
            return;
        }

        // Janela de Contra-Feixe (Clash Reaction v8.5b — vale para feixe e perfurante)
        const isCounterBeam = isBeamType(skill.tipo) && isOpponentFiringBeamAt(fighter, resolvedTarget);
        const counterPrep = (CONFIG.BEAM_CLASH && CONFIG.BEAM_CLASH.counterChargeTime !== undefined)
            ? CONFIG.BEAM_CLASH.counterChargeTime
            : 0.09;
        const normalPrep = CONFIG.ESPECIAL_I.BEAM_PREP_TIME * (perfil.especialPrepMult || 1.0);

        fighter.ki = Math.max(0, fighter.ki - beamCost);
        fighter.estado = ESTADOS.PREPARANDO_I;
        fighter.beamPrepTimer = isCounterBeam ? counterPrep : normalPrep;
        fighter.beamFireTimer = CONFIG.ESPECIAL_I.BEAM_DURATION;
        fighter.cooldownIMax = espCd;
        fighter.beamPrepPending = true;
        fighter.beamComboCancel = Boolean(isComboCancel);
        fighter.beamAimTarget = aimPoint ? { x: aimPoint.x, y: aimPoint.y, floatOffsetY: 0 } : null;
        if (fighter.stats) fighter.stats.golpesTentados += 1;

        const aimRef = fighter.beamAimTarget || resolvedTarget;
        if (aimRef) {
            fighter.beamAngle = Math.atan2(
                (aimRef.y + (aimRef.floatOffsetY || 0)) - (fighter.y + fighter.floatOffsetY),
                aimRef.x - fighter.x
            );
            fighter.facing = aimRef.x >= fighter.x ? 1 : -1;
        } else {
            fighter.beamAngle = fighter.facing > 0 ? 0 : Math.PI;
        }

        spawnShockwave(fighter.x + Math.cos(fighter.beamAngle) * 22, fighter.y + Math.sin(fighter.beamAngle) * 22, 8, 52, isCounterBeam ? "#fde047" : skill.corAura, 0.18);
        if (typeof DA.playSfx === "function") DA.playSfx("beam_charge", { piercing: skill.tipo === "perfurante" });
        spawnFloatingText(
            fighter.x,
            fighter.y - 62,
            isCounterBeam ? `CONTRA-FEIXE! ${skill.nome}!` : `${skill.nome}!`,
            isCounterBeam ? "#fde047" : skill.corAura,
            15
        );
    }

    function launchGenkiDama(fighter, target = null, dirInput = null) {
        if (!fighter) return;
        if (fighter === gameState.player) {
            if (gameState.smartHints) gameState.smartHints.playerUsedSpecial = true;
            completeTrainingObjective("ultimate_hold_i");
        }
        const resolvedTarget = target || getOpponent(fighter);
        const skill = getUltimateSkill(fighter);
        const perfil = getPerfil(fighter);
        const chargeRatio = clamp(fighter.iChargeRatio || 0, 0, 1);

        const ultDist = resolvedTarget
            ? Math.hypot(resolvedTarget.x - fighter.x, (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY))
            : 0;
        const ultMagoMinDist = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoDistanciaMin) || 380;
        const isLongRangeMago = getClasse(fighter).id === "mago" && ultDist > ultMagoMinDist;

        fighter.ki = 0;

        if (fighter.isFusedInMatch && gameState.fusionState) {
            const teamKey = fighter.team === "B" ? "B" : "A";
            const fs = gameState.fusionState[teamKey];
            if (fs && fs.active && !fs.inSequence && !fs.permanent && fs.recipe && fs.recipe.drainOnUltimate > 0) {
                fs.timer = Math.max(0, fs.timer - fs.recipe.drainOnUltimate);
                spawnFloatingText(fighter.x, fighter.y - 98, `-${fs.recipe.drainOnUltimate}s FUSÃO!`, "#fb923c", 13);
            }
        }

        if (skill.tipo === "feixe" || skill.tipo === "perfurante") {
            let dirX = fighter.facing;
            let dirY = 0;
            if (dirInput && dirInput.active) {
                dirX = dirInput.x;
                dirY = dirInput.y;
            } else if (resolvedTarget) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                const d = Math.hypot(dx, dy) || 1;
                dirX = dx / d;
                dirY = dy / d;
            }
            const mag = Math.hypot(dirX, dirY) || 1;
            dirX /= mag;
            dirY /= mag;
            const beamAngle = Math.atan2(dirY, dirX);
            fighter.beamAngle = beamAngle;
            if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;

            const physScale = fighter.escalaFisica || 1.0;
            const mouthLift = skill.id === "break_cannon" ? (-20 * physScale) : 0;
            const ox = fighter.x + Math.cos(beamAngle) * (32 * physScale);
            const oy = fighter.y + fighter.floatOffsetY + mouthLift + Math.sin(beamAngle) * (32 * physScale);

            const maxDmg = (skill.danoBase || 31) * (perfil.ultimateDanoMult || 1.0);
            const minDmg = Math.round(maxDmg * 0.78);
            const ultBeamDmg = lerp(minDmg, maxDmg, chargeRatio);
            const baseHalfW = skill.larguraFeixe || 44;
            const halfWidth = baseHalfW * lerp(0.84, 1.14, chargeRatio) * (perfil.ultimateLarguraMult || 1.0);

            if (fighter.stats) fighter.stats.golpesTentados += 1;

            gameState.beams.push({
                tipo: skill.tipo || "feixe",
                skillId: skill.id || null,
                isUltimateBeam: true,
                mouthLift,
                owner: fighter,
                target: resolvedTarget,
                x: ox,
                y: oy,
                angle: beamAngle,
                currentLength: 105,
                maxLength: skill.alcanceMax || CONFIG.ESPECIAL_I.BEAM_MAX_LENGTH,
                halfWidth,
                extendSpeed: CONFIG.ESPECIAL_I.BEAM_EXTEND_SPEED * 1.15,
                penetracaoDefesa: clamp((skill.penetracaoDefesa !== undefined ? skill.penetracaoDefesa : (skill.ignoraGuardaPct || 0)), 0, 0.85),
                life: CONFIG.ESPECIAL_I.BEAM_DURATION,
                maxLife: CONFIG.ESPECIAL_I.BEAM_DURATION,
                hitDone: false,
                resolved: false,
                lockPerdido: false,
                isComboCancel: false,
                isLongRangeMago,
                danoBase: ultBeamDmg,
                skillName: skill.nome,
                color: skill.corAura,
                coreColor: skill.corNucleo
            });

            fighter.estado = ESTADOS.DISPARANDO_BEAM;
            fighter.beamFireTimer = CONFIG.ESPECIAL_I.BEAM_DURATION;
            fighter.activeBeamCooldown = skill.cooldown;
            fighter.iChargeTime = 0;
            fighter.iChargeRatio = 0;
            fighter.iMaxAnnounced = false;
            fighter.cooldownIMax = skill.cooldown;

            spawnShockwave(ox, oy, 16, 130, skill.corAura, 0.28);
            addScreenShake(13.0, 0.30);
            if (typeof DA.playSfx === "function") {
                DA.playSfx("ultimate_launch");
                DA.playSfx("beam_fire", { piercing: skill.tipo === "perfurante" });
            }
            const ultBeamBanner = gameState.selectedMode === "P1_VS_P2"
                ? `${fighter === gameState.player ? "P1" : "P2"}: ${skill.nome}!`
                : (fighter === gameState.player ? `${skill.nome}!` : `${skill.nome} INIMIGO!`);
            spawnBanner(ultBeamBanner, skill.corAura);
            return;
        }

        if (skill.tipo === "rajada_rapida") {
            let dirX = fighter.facing;
            let dirY = 0;
            if (dirInput && dirInput.active) {
                dirX = dirInput.x;
                dirY = dirInput.y;
            } else if (resolvedTarget) {
                const dx = resolvedTarget.x - fighter.x;
                const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY);
                const d = Math.hypot(dx, dy) || 1;
                dirX = dx / d;
                dirY = dy / d;
            }
            const mag = Math.hypot(dirX, dirY) || 1;
            dirX /= mag;
            dirY /= mag;
            if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;

            const totalShots = Math.max(4, Math.round(lerp(4, skill.qtdProjeteis || 6, chargeRatio)));
            const dmgPerShot = skill.danoTotalBarrage
                ? Math.max(2.5, ((skill.danoBase || 30) / totalShots) * lerp(0.82, 1.08, chargeRatio))
                : lerp(4.0, (skill.danoBase || 5) + 0.8, chargeRatio);
            const guardPerShot = Math.round(lerp(15, 24, chargeRatio));
            const interval = (skill.intervaloDisparo || 0.065) * (perfil.rajadaIntervaloMult || 1.0);

            fighter.salvoSkill = skill;
            fighter.salvoTarget = resolvedTarget;
            fighter.salvoInterval = interval;
            fighter.salvoDirX = dirX;
            fighter.salvoDirY = dirY;
            fighter.salvoComboCancel = false;
            fighter.salvoIsUltimate = true;
            fighter.salvoUltOpts = {
                totalShots,
                damagePerShot: dmgPerShot,
                guardDamage: guardPerShot
            };
            fighter.salvoRemaining = totalShots - 1;
            fighter.salvoTimer = interval;

            fireRapidBarrageShot(fighter, skill, resolvedTarget, dirX, dirY, false, {
                totalShots,
                damagePerShot: dmgPerShot,
                guardDamage: guardPerShot,
                fanAngle: -0.32
            });

            fighter.estado = ESTADOS.LANCANDO_GENKI;
            fighter.genkiThrowTimer = CONFIG.ESPECIAL_I.GENKI_THROW_TIME;
            fighter.iChargeTime = 0;
            fighter.iChargeRatio = 0;
            fighter.iMaxAnnounced = false;
            fighter.cooldownI = skill.cooldown;
            fighter.cooldownIMax = skill.cooldown;

            spawnShockwave(fighter.x, fighter.y, 14, 95, skill.corAura || "#facc15", 0.28);
            addScreenShake(9.5, 0.22);
            if (typeof DA.playSfx === "function") DA.playSfx("ultimate_launch");
            const ultBannerLabel = gameState.selectedMode === "P1_VS_P2"
                ? `${fighter === gameState.player ? "P1" : "P2"}: ${skill.nome}!`
                : (fighter === gameState.player ? `${skill.nome}!` : `${skill.nome} INIMIGA!`);
            spawnBanner(ultBannerLabel, skill.corAura || "#facc15");
            return;
        }

        if (skill.tipo === "explosao_area") {
            if (skill.custoHpPct > 0) {
                const hpPct = (fighter.focoTerceiroOlhoTimer > 0 && skill.custoHpPctFoco !== undefined)
                    ? skill.custoHpPctFoco
                    : skill.custoHpPct;
                const baseBarHp = fighter.hpBarSize || fighter.hpMax;
                const hpCost = Math.max(1, Math.round(baseBarHp * hpPct));
                const prevHp = fighter.hp;
                fighter.hp = Math.max(1, fighter.hp - hpCost);
                const actualSpent = Math.max(0, Math.round(prevHp - fighter.hp));
                if (actualSpent > 0) {
                    spawnFloatingText(fighter.x, fighter.y - 86, `-${actualSpent} HP (${skill.nome})`, "#fb923c", 13);
                    logBattleEvent(
                        getFighterLogLabel(fighter),
                        getFighterLogLabel(fighter),
                        skill.nome,
                        `Custo Vital (-${actualSpent} HP)`,
                        0,
                        0,
                        ["especial"]
                    );
                }
            } else if (skill.custoHpFixo > 0 && fighter.hp > (skill.custoHpMinRestante || 15)) {
                const hpCostFix = Math.min(skill.custoHpFixo, Math.max(0, fighter.hp - 1));
                const prevHpFix = fighter.hp;
                fighter.hp = Math.max(1, fighter.hp - hpCostFix);
                const actualSpentFix = Math.max(0, Math.round(prevHpFix - fighter.hp));
                if (actualSpentFix > 0) {
                    spawnFloatingText(fighter.x, fighter.y - 86, `-${actualSpentFix} HP (${skill.nome})`, "#fb923c", 13);
                }
            }

            const radius = lerp(skill.raioBase || 165, skill.raioMax || 310, chargeRatio) * (perfil.ultimateRaioMult || 1.0);
            const maxDmg = (skill.danoBase || 32) * (perfil.ultimateDanoMult || 1.0);
            const minDmg = Math.round(maxDmg * 0.76);
            const damage = Math.round(lerp(minDmg, maxDmg, chargeRatio) * getClasse(fighter).danoEnergia);
            const cx = skill.id === "shin_kikoho" ? clamp(fighter.x + fighter.facing * 60, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN) : fighter.x;
            const cy = fighter.y + fighter.floatOffsetY;

            if (fighter.stats) fighter.stats.golpesTentados += 1;

            let hitRegistered = false;
            const areaTargetsUlt = (typeof getEnemiesOf === "function")
                ? getEnemiesOf(fighter)
                : (resolvedTarget ? [resolvedTarget] : []);
            for (const cand of areaTargetsUlt) {
                if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                const dx = cand.x - cx;
                const dy = (cand.y + cand.floatOffsetY) - cy;
                const dist = Math.hypot(dx, dy);
                if (dist <= radius + cand.radius) {
                    const nx = dist > 1 ? (dx / dist) : fighter.facing;
                    const ny = dist > 1 ? (dy / dist) : -0.35;
                    const dealt = applyDamage(cand, fighter, {
                        rawDamage: damage,
                        guardDamage: "MAX",
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: skill.nome,
                        isGenkiDama: true,
                        isLongRangeMago,
                        extraTags: ["area"],
                        knockbackX: nx * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK,
                        knockbackY: ny * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK * 0.65 - 150,
                        hitstun: 1.15,
                        hitstop: CONFIG.hitstopUltimate !== undefined ? CONFIG.hitstopUltimate : 0.090,
                        forceKnockback: true,
                        shake: 20.0,
                        impactColor: skill.corAura,
                        impactX: cand.x,
                        impactY: cand.y
                    });
                    if (dealt >= 0) hitRegistered = true;
                    if (dealt > 0) registerComboHit(dealt, fighter, cand);
                }
            }
            if (!hitRegistered && fighter.stats) {
                fighter.stats.golpesErrados += 1;
            }

            if (Array.isArray(gameState.arenaDrops) && gameState.arenaDrops.length > 0) {
                const dropRadius = (CONFIG.DROPS && CONFIG.DROPS.raioColeta) || 30;
                for (let dIdx = gameState.arenaDrops.length - 1; dIdx >= 0; dIdx--) {
                    const drop = gameState.arenaDrops[dIdx];
                    if (!drop || drop.phase !== "ACTIVE") continue;
                    if (Math.hypot(drop.x - cx, drop.y - cy) <= radius + dropRadius) {
                        damageArenaDrop(drop, 2, fighter, skill.nome);
                    }
                }
            }

            if (gameState.dragonBallMode && Array.isArray(gameState.dragonBalls)) {
                const dbCfg = CONFIG.DRAGON_BALLS || {};
                const impI = dbCfg.rebateImpulsoI || 950;
                checkAttackHitDbContainers(cx, cy, radius, fighter, skill.nome);
                if (gameState.dbRuleEra === "GT_CORROMPIDO") {
                    const ballR = getDragonBallPhysicsRadius();
                    for (const ball of gameState.dragonBalls) {
                        if (ball && ball.state === "FREE" && Math.hypot(ball.x - cx, ball.y - cy) <= radius + ballR) {
                            purifyDragonBallIfCorrupted(ball, fighter);
                        }
                    }
                }
                if (typeof DA.applyShockwaveToDragonBalls === "function") {
                    DA.applyShockwaveToDragonBalls(cx, cy, radius, impI * 1.1);
                } else {
                    const ballRadius = dbCfg.raioFisica || 18;
                    for (const ball of gameState.dragonBalls) {
                        if (!ball || ball.state !== "FREE") continue;
                        const bdx = ball.x - cx;
                        const bdy = ball.y - cy;
                        const bdist = Math.hypot(bdx, bdy);
                        if (bdist <= radius + ballRadius) {
                            const nxB = bdist > 1 ? (bdx / bdist) : fighter.facing;
                            const nyB = bdist > 1 ? (bdy / bdist) : -0.4;
                            reboundDragonBall(ball, nxB, nyB, impI, fighter, skill.nome);
                        }
                    }
                }
            }

            if (typeof DA.spawnAreaExplosion === "function") {
                DA.spawnAreaExplosion(cx, cy, radius, skill.corAura, skill.corNucleo, { isKikoho: skill.id === "shin_kikoho", skillId: skill.id });
            } else {
                spawnMegaGenkiExplosion(cx, cy, radius * 0.55, skill.corAura, false);
            }
            if (typeof DA.playSfx === "function") {
                DA.playSfx("area_explosion");
                if (skill.id === "colossal_slash") {
                    DA.playSfx("jiren_power");
                }
            }

            fighter.estado = ESTADOS.LANCANDO_GENKI;
            fighter.genkiThrowTimer = 0.28;
            fighter.invulnTimer = Math.max(fighter.invulnTimer, 0.25);
            fighter.iChargeTime = 0;
            fighter.iChargeRatio = 0;
            fighter.iMaxAnnounced = false;
            fighter.cooldownI = skill.cooldown;
            fighter.cooldownIMax = skill.cooldown;
            fighter.vx = 0;
            fighter.vy = 0;

            const bannerLabel = gameState.selectedMode === "P1_VS_P2"
                ? `${fighter === gameState.player ? "P1" : "P2"}: ${skill.nome}!`
                : (fighter === gameState.player ? `${skill.nome}!` : `${skill.nome} INIMIGA!`);
            spawnBanner(bannerLabel, skill.corAura);
            return;
        }

        if (skill.tipo === "cortante") {
            let cutDirX = null;
            let cutDirY = null;
            if (dirInput && dirInput.active) {
                cutDirX = dirInput.x;
                cutDirY = dirInput.y;
            }
            const ultDmgOverride = Math.round(lerp((skill.danoBase || 20) * 1.15, (skill.danoBase || 20) * 1.45, chargeRatio));
            const ultRadiusOverride = Math.round((skill.raio || 26) * 1.35);
            fireCuttingDisc(fighter, skill, resolvedTarget, cutDirX, cutDirY, false, {
                damageOverride: ultDmgOverride,
                radiusOverride: ultRadiusOverride
            });
            fighter.estado = ESTADOS.LANCANDO_GENKI;
            fighter.genkiThrowTimer = 0.26;
            fighter.iChargeTime = 0;
            fighter.iChargeRatio = 0;
            fighter.iMaxAnnounced = false;
            fighter.cooldownI = skill.cooldown;
            fighter.cooldownIMax = skill.cooldown;
            addScreenShake(9.5, 0.22);
            if (typeof DA.playSfx === "function") DA.playSfx("ultimate_launch");
            spawnBanner(`${skill.nome}!`, skill.corAura || "#94a3b8");
            return;
        }

        let dirX = fighter.facing;
        let dirY = 0;
        if (dirInput && dirInput.active) {
            dirX = dirInput.x;
            dirY = dirInput.y;
        } else if (resolvedTarget) {
            const dx = resolvedTarget.x - fighter.x;
            const dy = (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y - 95);
            const d = Math.hypot(dx, dy) || 1;
            dirX = dx / d;
            dirY = dy / d;
        }
        const mag = Math.hypot(dirX, dirY) || 1;
        dirX /= mag;
        dirY /= mag;
        if (Math.abs(dirX) > 0.05) fighter.facing = dirX > 0 ? 1 : -1;

        const radius = lerp(CONFIG.ESPECIAL_I.GENKI_MIN_RADIUS, CONFIG.ESPECIAL_I.GENKI_MAX_RADIUS, chargeRatio) * (perfil.ultimateRaioMult || 1.0) * (skill.raioMult || 1.0);
        const maxDmg = skill.danoBase * (perfil.ultimateDanoMult || 1.0);
        const minDmg = Math.round(maxDmg * 0.76);
        const damage = Math.round(lerp(minDmg, maxDmg, chargeRatio) * getClasse(fighter).danoEnergia);
        const ultSpeed = CONFIG.ESPECIAL_I.GENKI_SPEED * (perfil.ultimateVelMult || 1.0);

        const spawnX = fighter.x + dirX * 28;
        const spawnY = fighter.y - 82 - chargeRatio * 68;
        if (fighter.stats) fighter.stats.golpesTentados += 1;

        const isStrongHoming = Boolean(skill.teleguiadaForte);
        gameState.projectiles.push({
            tipo: "genki_dama",
            skillId: skill.id || null,
            owner: fighter,
            target: resolvedTarget,
            x: spawnX,
            y: spawnY,
            vx: dirX * ultSpeed,
            vy: dirY * ultSpeed,
            speed: ultSpeed,
            radius,
            raioExplosao: skill.raioExplosao || 0,
            prismatico: Boolean(skill.prismatico),
            damage,
            danoGuardaMult: skill.danoGuardaMult || 1.0,
            chargeRatio,
            isLongRangeMago,
            skillName: skill.nome,
            color: skill.corAura,
            coreColor: skill.corNucleo,
            coneHalfAngle: isStrongHoming ? ((82 * Math.PI) / 180) : CONFIG.ESPECIAL_I.GENKI_CONE_HALF_ANGLE,
            turnRate: isStrongHoming ? Math.max(CONFIG.ESPECIAL_I.GENKI_TURN_RATE * 2.2, 2.8) : CONFIG.ESPECIAL_I.GENKI_TURN_RATE,
            life: CONFIG.ESPECIAL_I.GENKI_LIFETIME,
            maxLife: CONFIG.ESPECIAL_I.GENKI_LIFETIME,
            lockPerdido: false,
            rebatido: false,
            resolved: false,
            isCurving: false,
            trail: []
        });

        fighter.estado = ESTADOS.LANCANDO_GENKI;
        fighter.genkiThrowTimer = CONFIG.ESPECIAL_I.GENKI_THROW_TIME;
        fighter.iChargeTime = 0;
        fighter.iChargeRatio = 0;
        fighter.iMaxAnnounced = false;
        fighter.cooldownI = skill.cooldown;
        fighter.cooldownIMax = skill.cooldown;
        fighter.vx = -dirX * 200;
        fighter.vy = -dirY * 140;

        spawnShockwave(spawnX, spawnY, radius * 0.4, radius * 2.2, skill.corNucleo, 0.34);
        addScreenShake(11.0, 0.26);
        if (typeof DA.playSfx === "function") DA.playSfx("ultimate_launch");
        const ultBannerLabel = gameState.selectedMode === "P1_VS_P2"
            ? `${fighter === gameState.player ? "P1" : "P2"}: ${skill.nome}!`
            : (fighter === gameState.player ? `${skill.nome}!` : `${skill.nome} INIMIGA!`);
        spawnBanner(ultBannerLabel, skill.corAura);
    }

    function updateSpecialsI(fighter, target, dt) {
        if (!fighter || fighter.knockedOut || fighter.estado === ESTADOS.BEAM_CLASH) {
            if (fighter && fighter.salvoRemaining > 0) {
                fighter.salvoRemaining = 0;
                fighter.salvoTimer = 0;
            }
            return;
        }
        const resolvedTarget = target || getOpponent(fighter);
        const skill = getEspecialSkill(fighter);

        if (fighter.salvoRemaining > 0) {
            const salvoBlocked = (isActionLocked(fighter) && !(fighter.salvoIsUltimate && fighter.estado === ESTADOS.LANCANDO_GENKI)) ||
                fighter.estado === ESTADOS.CARREGANDO_GENKI ||
                fighter.estado === ESTADOS.DEFENDENDO;
            if (salvoBlocked) {
                fighter.salvoRemaining = 0;
                fighter.salvoTimer = 0;
                fighter.salvoIsUltimate = false;
                fighter.salvoUltOpts = null;
            } else {
                fighter.salvoTimer -= dt;
                while (fighter.salvoRemaining > 0 && fighter.salvoTimer <= 0) {
                    const isUltSalvo = Boolean(fighter.salvoIsUltimate);
                    const fanAngle = isUltSalvo
                        ? ((fighter.salvoRemaining % 2 === 0 ? 1 : -1) * (0.14 + fighter.salvoRemaining * 0.06))
                        : 0;
                    const ultOpts = isUltSalvo ? { ...(fighter.salvoUltOpts || {}), fanAngle } : null;
                    fireRapidBarrageShot(
                        fighter,
                        fighter.salvoSkill || skill,
                        fighter.salvoTarget || resolvedTarget,
                        fighter.salvoDirX,
                        fighter.salvoDirY,
                        Boolean(fighter.salvoComboCancel),
                        ultOpts
                    );
                    fighter.salvoRemaining -= 1;
                    fighter.salvoTimer += (fighter.salvoInterval || 0.085);
                    if (fighter.salvoRemaining <= 0) {
                        fighter.salvoIsUltimate = false;
                        fighter.salvoUltOpts = null;
                    }
                }
            }
        }

        if (fighter.estado === ESTADOS.PREPARANDO_I) {
            fighter.beamPrepTimer -= dt;
            const prepAim = fighter.beamAimTarget || resolvedTarget;
            if (prepAim) {
                fighter.beamAngle = Math.atan2(
                    (prepAim.y + (prepAim.floatOffsetY || 0)) - (fighter.y + fighter.floatOffsetY),
                    prepAim.x - fighter.x
                );
                fighter.facing = Math.cos(fighter.beamAngle) >= 0 ? 1 : -1;
            }

            if (Math.random() < 0.75) {
                const hx = fighter.x + Math.cos(fighter.beamAngle) * 26;
                const hy = fighter.y + fighter.floatOffsetY + Math.sin(fighter.beamAngle) * 26;
                const ang = Math.random() * Math.PI * 2;
                gameState.particles.push({
                    x: hx + Math.cos(ang) * 44,
                    y: hy + Math.sin(ang) * 44,
                    vx: -Math.cos(ang) * 190,
                    vy: -Math.sin(ang) * 190,
                    size: 2.5 + Math.random() * 3,
                    life: 0.18, maxLife: 0.18,
                    color: skill.corAura
                });
            }

            if (fighter.beamPrepTimer <= 0) {
                fighter.beamPrepPending = false;
                const lockLostAim = Boolean(fighter.beamAimTarget);
                fighter.beamAimTarget = null;
                fighter.estado = ESTADOS.DISPARANDO_BEAM;
                const perfil = getPerfil(fighter);
                const physScale = fighter.escalaFisica || 1.0;
                const ox = fighter.x + Math.cos(fighter.beamAngle) * (32 * physScale);
                const mouthLift = skill.id === "chou_makouhou" ? (-22 * physScale) : 0;
                const oy = fighter.y + fighter.floatOffsetY + mouthLift + Math.sin(fighter.beamAngle) * (32 * physScale);
                const isPerfurante = skill.tipo === "perfurante";
                const baseHalfW = (isPerfurante && skill.larguraFina)
                    ? skill.larguraFina
                    : (skill.larguraFeixe || CONFIG.ESPECIAL_I.BEAM_HALF_WIDTH);
                const baseExtSpd = (isPerfurante && skill.velocidadeExtensao) ? skill.velocidadeExtensao : CONFIG.ESPECIAL_I.BEAM_EXTEND_SPEED;
                const distAtFire = resolvedTarget
                    ? Math.hypot(resolvedTarget.x - fighter.x, (resolvedTarget.y + resolvedTarget.floatOffsetY) - (fighter.y + fighter.floatOffsetY))
                    : 0;
                const magoMinDist = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoDistanciaMin) || 380;
                const isLongRangeMago = getClasse(fighter).id === "mago" && distAtFire > magoMinDist;
                const isComboCancel = Boolean(fighter.beamComboCancel);
                fighter.beamComboCancel = false;

                gameState.beams.push({
                    tipo: skill.tipo || "feixe",
                    isFlame: skill.id === "chama_demoniaca",
                    owner: fighter,
                    target: resolvedTarget,
                    x: ox, y: oy,
                    angle: fighter.beamAngle,
                    currentLength: 90,
                    maxLength: skill.alcanceMax || CONFIG.ESPECIAL_I.BEAM_MAX_LENGTH,
                    halfWidth: baseHalfW * (perfil.especialLarguraMult || 1.0),
                    extendSpeed: baseExtSpd * (perfil.especialVelMult || 1.0),
                    penetracaoDefesa: clamp((skill.penetracaoDefesa !== undefined ? skill.penetracaoDefesa : (skill.ignoraGuardaPct || 0)) + (perfil.especialPenetracaoBonus || 0), 0, 0.85),
                    life: CONFIG.ESPECIAL_I.BEAM_DURATION,
                    maxLife: CONFIG.ESPECIAL_I.BEAM_DURATION,
                    hitDone: false,
                    resolved: false,
                    lockPerdido: lockLostAim,
                    isComboCancel,
                    isLongRangeMago,
                    danoBase: skill.danoBase * (perfil.especialDanoMult || 1.0),
                    skillName: skill.nome,
                    color: skill.corAura,
                    coreColor: skill.corNucleo
                });

                spawnShockwave(ox, oy, 14, isPerfurante ? 85 : 105, skill.corAura, 0.24);
                addScreenShake(isPerfurante ? 9.5 : 8.0, 0.24);
                if (typeof DA.playSfx === "function") DA.playSfx("beam_fire", { piercing: isPerfurante, isImperial: skill.id === "raio_imperial" });
            }
        } else if (fighter.estado === ESTADOS.DISPARANDO_BEAM) {
            fighter.beamFireTimer -= dt;
            if (fighter.beamFireTimer <= 0) {
                const espCd = fighter.activeBeamCooldown || (skill.cooldown * (getPerfil(fighter).especialCooldownMult || 1.0));
                fighter.activeBeamCooldown = 0;
                fighter.estado = ESTADOS.LIVRE;
                fighter.cooldownI = espCd;
                fighter.cooldownIMax = espCd;
            }
        } else if (fighter.estado === ESTADOS.LANCANDO_GENKI) {
            fighter.genkiThrowTimer -= dt;
            if (fighter.genkiThrowTimer <= 0) {
                fighter.estado = ESTADOS.LIVRE;
            }
        }
    }

    // --- DETECÇÃO E LÓGICA DE BEAM CLASH (v8.5b) ---
    function segmentsCrossOrClose(x1, y1, x2, y2, x3, y3, x4, y4, threshold) {
        const ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
        const intersects =
            (ccw(x1, y1, x3, y3, x4, y4) !== ccw(x2, y2, x3, y3, x4, y4)) &&
            (ccw(x1, y1, x2, y2, x3, y3) !== ccw(x1, y1, x2, y2, x4, y4));
        if (intersects) return true;

        const d1 = pointToSegmentDist(x1, y1, x3, y3, x4, y4);
        const d2 = pointToSegmentDist(x2, y2, x3, y3, x4, y4);
        const d3 = pointToSegmentDist(x3, y3, x1, y1, x2, y2);
        const d4 = pointToSegmentDist(x4, y4, x1, y1, x2, y2);
        return Math.min(d1, d2, d3, d4) <= threshold;
    }

    function checkGenerousBeamClash(b1, b2) {
        const clashCfg = CONFIG.BEAM_CLASH || {};
        const coneDeg = clashCfg.clashConeDeg !== undefined ? clashCfg.clashConeDeg : 35;
        const maxPerp = clashCfg.clashPerpDist !== undefined ? clashCfg.clashPerpDist : 90;
        const coneRad = (coneDeg * Math.PI) / 180;

        // Direções aproximadamente opostas (180° ± 35°)
        const angleDiff = Math.abs(normalizeAngle(b2.angle - (b1.angle + Math.PI)));
        if (angleDiff > coneRad) return false;

        // Garante que os feixes apontam um em direção ao outro (não de costas)
        const dx = b2.x - b1.x;
        const dy = b2.y - b1.y;
        const u1x = Math.cos(b1.angle);
        const u1y = Math.sin(b1.angle);
        const u2x = Math.cos(b2.angle);
        const u2y = Math.sin(b2.angle);

        const proj1 = dx * u1x + dy * u1y;
        const proj2 = (-dx) * u2x + (-dy) * u2y;
        if (proj1 <= 0 || proj2 <= 0) return false;

        // Distância perpendicular entre as linhas dos feixes <= 90px
        const perp1 = Math.abs(dx * u1y - dy * u1x);
        const perp2 = Math.abs((-dx) * u2y - (-dy) * u2x);
        return Math.min(perp1, perp2) <= maxPerp;
    }

    function startBeamClash(bmA, bmB) {
        const ownerA = bmA && bmA.owner;
        const ownerB = bmB && bmB.owner;
        if (!ownerA || !ownerB || ownerA.knockedOut || ownerB.knockedOut) return;
        if (ownerA.team && ownerB.team && ownerA.team === ownerB.team) return;

        const p = ownerA.team === "A" ? ownerA : (ownerB.team === "A" ? ownerB : ownerA);
        const e = p === ownerA ? ownerB : ownerA;
        const bmP = bmA.owner === p ? bmA : bmB;
        const bmE = bmA.owner === e ? bmA : bmB;

        // Remove feixes individuais da lista para que o Beam Clash controle a disputa
        gameState.beams.length = 0;

        p.estado = ESTADOS.BEAM_CLASH;
        e.estado = ESTADOS.BEAM_CLASH;
        p.vx = 0; p.vy = 0;
        e.vx = 0; e.vy = 0;
        p.facing = e.x >= p.x ? 1 : -1;
        e.facing = p.x >= e.x ? 1 : -1;
        p.beamAngle = Math.atan2((e.y + e.floatOffsetY) - (p.y + p.floatOffsetY), e.x - p.x);
        e.beamAngle = Math.atan2((p.y + p.floatOffsetY) - (e.y + e.floatOffsetY), p.x - e.x);

        const ox1 = p.x + Math.cos(p.beamAngle) * 32;
        const oy1 = p.y + p.floatOffsetY + Math.sin(p.beamAngle) * 32;
        const ox2 = e.x + Math.cos(e.beamAngle) * 32;
        const oy2 = e.y + e.floatOffsetY + Math.sin(e.beamAngle) * 32;
        const cx = (ox1 + ox2) * 0.5;
        const cy = (oy1 + oy2) * 0.5;

        gameState.beamClash = {
            f1: p,
            f2: e,
            beam1: {
                tipo: bmP.tipo || "feixe",
                color: bmP.color || "#38bdf8",
                coreColor: bmP.coreColor || "#ffffff",
                danoBase: bmP.danoBase || 18,
                halfWidth: bmP.halfWidth || CONFIG.ESPECIAL_I.BEAM_HALF_WIDTH,
                isComboCancel: Boolean(bmP.isComboCancel),
                isLongRangeMago: Boolean(bmP.isLongRangeMago),
                skillName: bmP.skillName || getEspecialSkill(p).nome
            },
            beam2: {
                tipo: bmE.tipo || "feixe",
                color: bmE.color || "#ec4899",
                coreColor: bmE.coreColor || "#ffffff",
                danoBase: bmE.danoBase || 18,
                halfWidth: bmE.halfWidth || CONFIG.ESPECIAL_I.BEAM_HALF_WIDTH,
                isComboCancel: Boolean(bmE.isComboCancel),
                isLongRangeMago: Boolean(bmE.isLongRangeMago),
                skillName: bmE.skillName || getEspecialSkill(e).nome
            },
            progress: 50, // 0..100 (100 = f1/team A vence, 0 = f2/team B vence)
            timeLeft: CONFIG.BEAM_CLASH.duracaoMax,
            maxTime: CONFIG.BEAM_CLASH.duracaoMax,
            clashX: cx,
            clashY: cy,
            aiTimer1: 0.16,
            aiTimer2: 0.16,
            pulse: 1,
            winner: null
        };

        gameState.hitstop = Math.max(gameState.hitstop, 0.08);
        addScreenShake(12.0, 0.28);
        spawnShockwave(cx, cy, 18, 165, "#fde047", 0.34);
        if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("beam_clash");
        spawnImpactSparks(cx, cy, "#ffffff", 28);
        let clashBanner = daT("combat.beamClash");
        const p1J = getKeyLabelByPlayerSlot(1, "melee", "J");
        const p1I = getKeyLabelByPlayerSlot(1, "special", "I");
        const p2J = getKeyLabelByPlayerSlot(2, "melee", ",");
        const p2I = getKeyLabelByPlayerSlot(2, "special", "Enter");
        if (isFighterHumanControlled(p) && isFighterHumanControlled(e)) {
            clashBanner = daT("combat.beamClashPvp", { p1J, p1I, p2J, p2I });
        } else if (isFighterHumanControlled(p) || isFighterHumanControlled(e)) {
            clashBanner = daT("combat.beamClashSolo", { p1J, p1I });
        }
        spawnBanner(clashBanner, "#fde047");
    }

    function pushBeamClash(fighter) {
        const bc = gameState.beamClash;
        if (!bc || !fighter) return;

        const cls = getClasse(fighter);
        const magoClashMult = cls.id === "mago"
            ? ((CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.magoClashImpulsoMult) || 1.12)
            : 1.0;
        const force = CONFIG.BEAM_CLASH.forcaBaseToque * cls.danoEnergia * magoClashMult;
        if (fighter === bc.f1) {
            bc.progress = clamp(bc.progress + force, 0, 100);
        } else if (fighter === bc.f2) {
            bc.progress = clamp(bc.progress - force, 0, 100);
        }
        bc.pulse = 1;
        addScreenShake(5.5, 0.10);
        spawnImpactSparks(bc.clashX, bc.clashY, fighter === bc.f1 ? bc.beam1.color : bc.beam2.color, 6);
    }

    function getAIClashInterval(diff) {
        if (diff >= 3) return 0.13 + Math.random() * 0.06; // Difícil: ~6.2 toques/s
        if (diff === 2) return 0.20 + Math.random() * 0.08; // Médio: ~4.2 toques/s
        return 0.34 + Math.random() * 0.12; // Fácil: ~2.5 toques/s
    }

    function resolveBeamClash(winner, loser, winnerBeam) {
        const bc = gameState.beamClash;
        if (!bc || !winner || !loser) {
            gameState.beamClash = null;
            return;
        }

        bc.winner = winner;
        if (winner === gameState.player || (winner && winner.team === "A")) {
            gameState._matchBeamClashesWonP1 = (gameState._matchBeamClashesWonP1 || 0) + 1;
        }
        const winSkill = getEspecialSkill(winner);
        const loseSkill = getEspecialSkill(loser);
        const winCd = winSkill.cooldown * (getPerfil(winner).especialCooldownMult || 1.0);
        const loseCd = loseSkill.cooldown * (getPerfil(loser).especialCooldownMult || 1.0);

        winner.estado = ESTADOS.LIVRE;
        winner.cooldownI = winCd;
        winner.cooldownIMax = winCd;

        loser.estado = ESTADOS.LIVRE;
        loser.cooldownI = loseCd;
        loser.cooldownIMax = loseCd;

        const dx = loser.x - winner.x;
        const dy = (loser.y + loser.floatOffsetY) - (winner.y + winner.floatOffsetY);
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;

        const amplifiedDmg = winnerBeam.danoBase * getClasse(winner).danoEnergia * CONFIG.BEAM_CLASH.danoVencedorBonus;

        gameState.beamClash = null;

        spawnShockwave(loser.x, loser.y, 20, 230, winnerBeam.color, 0.44);
        spawnShockwave(loser.x, loser.y, 12, 160, "#ffffff", 0.34);
        spawnImpactSparks(loser.x, loser.y, winnerBeam.color, 40);
        spawnImpactSparks(loser.x, loser.y, "#fde047", 24);
        spawnBanner(`${winner.nome} VENCEU A DISPUTA!`, "#fde047");

        if (loser && loser.stats) {
            loser.stats.golpesErrados += 1;
        }
        logBattleEvent(
            getFighterLogLabel(winner),
            getFighterLogLabel(loser),
            "Disputa de Poder",
            `${winner.nome} Venceu`,
            0,
            0,
            ["beamClash"]
        );

        const dealt = applyDamage(loser, winner, {
            rawDamage: amplifiedDmg,
            guardDamage: "MAX",
            damageType: "energia",
            sourceKey: "i",
            actionName: winnerBeam.skillName || "Disputa de Poder",
            isBeamClash: true,
            isComboCancel: Boolean(winnerBeam.isComboCancel),
            isLongRangeMago: Boolean(winnerBeam.isLongRangeMago),
            knockbackX: nx * 1180,
            knockbackY: ny * 560 - 180,
            hitstun: 1.05,
            hitstop: 0.13,
            forceKnockback: true,
            shake: 18.0,
            impactColor: winnerBeam.color,
            impactX: loser.x,
            impactY: loser.y
        });

        if (dealt < 0 && winner && winner.stats) {
            winner.stats.golpesErrados += 1;
        }
        if (dealt > 0) registerComboHit(dealt, winner, loser);
    }

    function updateBeamClash(dt) {
        const bc = gameState.beamClash;
        if (!bc) return;

        const { f1, f2 } = bc;
        if (!f1 || !f2 || f1.knockedOut || f2.knockedOut || gameState.matchOver) {
            if (f1 && f1.estado === ESTADOS.BEAM_CLASH) f1.estado = ESTADOS.LIVRE;
            if (f2 && f2.estado === ESTADOS.BEAM_CLASH) f2.estado = ESTADOS.LIVRE;
            gameState.beamClash = null;
            return;
        }

        bc.timeLeft -= dt;
        bc.pulse = Math.max(0, bc.pulse - dt * 4.5);

        f1.facing = f2.x >= f1.x ? 1 : -1;
        f2.facing = f1.x >= f2.x ? 1 : -1;
        f1.beamAngle = Math.atan2((f2.y + f2.floatOffsetY) - (f1.y + f1.floatOffsetY), f2.x - f1.x);
        f2.beamAngle = Math.atan2((f1.y + f1.floatOffsetY) - (f2.y + f2.floatOffsetY), f1.x - f2.x);

        const ox1 = f1.x + Math.cos(f1.beamAngle) * 32;
        const oy1 = f1.y + f1.floatOffsetY + Math.sin(f1.beamAngle) * 32;
        const ox2 = f2.x + Math.cos(f2.beamAngle) * 32;
        const oy2 = f2.y + f2.floatOffsetY + Math.sin(f2.beamAngle) * 32;

        // IA empurra em cadência proporcional à dificuldade e danoEnergia da classe
        const p2Diff = (gameState.p2Config && gameState.p2Config.aiDificuldade)
            ? gameState.p2Config.aiDificuldade
            : gameState.aiDificuldade;

        if (!isFighterHumanControlled(f2)) {
            bc.aiTimer2 -= dt;
            if (bc.aiTimer2 <= 0) {
                bc.aiTimer2 = getAIClashInterval(p2Diff);
                pushBeamClash(f2);
            }
        }

        if (!isFighterHumanControlled(f1)) {
            const p1Diff = (gameState.p1Config && gameState.p1Config.aiDificuldade)
                ? gameState.p1Config.aiDificuldade
                : gameState.aiDificuldade;
            bc.aiTimer1 -= dt;
            if (bc.aiTimer1 <= 0) {
                bc.aiTimer1 = getAIClashInterval(p1Diff);
                pushBeamClash(f1);
            }
        }

        const t = clamp(bc.progress / 100, 0.05, 0.95);
        bc.clashX = lerp(ox1, ox2, t);
        bc.clashY = lerp(oy1, oy2, t);

        // Faíscas e ondas no ponto de choque
        if (Math.random() < 0.85) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 160 + Math.random() * 340;
            gameState.particles.push({
                x: bc.clashX,
                y: bc.clashY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 2.5 + Math.random() * 4.5,
                life: 0.22,
                maxLife: 0.22,
                color: Math.random() < 0.35 ? "#ffffff" : (Math.random() < 0.5 ? bc.beam1.color : bc.beam2.color)
            });
        }
        if (Math.random() < 0.18) {
            spawnShockwave(bc.clashX, bc.clashY, 16, 98, "#fde047", 0.20);
        }
        if (gameState.camera.shakeMag < 3.6) {
            addScreenShake(3.6, 0.08);
        }

        if (bc.progress >= 100) {
            resolveBeamClash(f1, f2, bc.beam1);
        } else if (bc.progress <= 0) {
            resolveBeamClash(f2, f1, bc.beam2);
        } else if (bc.timeLeft <= 0) {
            if (bc.progress >= 50) {
                resolveBeamClash(f1, f2, bc.beam1);
            } else {
                resolveBeamClash(f2, f1, bc.beam2);
            }
        }
    }

    function updateBeams(dt) {
        if (gameState.beamClash) {
            updateBeamClash(dt);
            return;
        }

        // Atualiza posição e extensão de todos os feixes ativos
        for (let i = gameState.beams.length - 1; i >= 0; i--) {
            const bm = gameState.beams[i];
            bm.life -= dt;
            const extSpeed = bm.extendSpeed || CONFIG.ESPECIAL_I.BEAM_EXTEND_SPEED;
            bm.currentLength = Math.min(bm.maxLength, bm.currentLength + extSpeed * dt);

            if (bm.tipo !== "perfurante" && !bm.lockPerdido && bm.target && !bm.target.knockedOut) {
                const desiredAngle = Math.atan2(
                    (bm.target.y + bm.target.floatOffsetY) - bm.y,
                    bm.target.x - bm.x
                );
                const diff = normalizeAngle(desiredAngle - bm.angle);
                const maxStep = CONFIG.ESPECIAL_I.BEAM_TURN_RATE * dt;
                bm.angle += clamp(diff, -maxStep, maxStep);
                bm.owner.beamAngle = bm.angle;
                bm.owner.facing = Math.cos(bm.angle) >= 0 ? 1 : -1;
            }

            const dirX = Math.cos(bm.angle);
            const dirY = Math.sin(bm.angle);

            bm.x = bm.owner.x + dirX * 32;
            bm.y = bm.owner.y + bm.owner.floatOffsetY + (bm.mouthLift || 0) + dirY * 32;
            bm.endX = bm.x + dirX * bm.currentLength;
            bm.endY = bm.y + dirY * bm.currentLength;
        }

        // Detecta colisão generosa ou interseção entre dois feixes de times opostos -> BEAM_CLASH
        if (gameState.beams.length >= 2) {
            for (let a = 0; a < gameState.beams.length; a++) {
                const b1 = gameState.beams[a];
                if (!isBeamType(b1.tipo) || b1.hitDone || b1.isAssist || (b1.hitTargets && b1.hitTargets.size > 0)) continue;
                for (let b = a + 1; b < gameState.beams.length; b++) {
                    const b2 = gameState.beams[b];
                    if (!isBeamType(b2.tipo) || b2.hitDone || b2.isAssist || (b2.hitTargets && b2.hitTargets.size > 0) || b1.owner === b2.owner) continue;
                    if (b1.owner && b2.owner && b1.owner.team && b2.owner.team && b1.owner.team === b2.owner.team) continue;

                    const threshold = b1.halfWidth + b2.halfWidth + 24;
                    if (
                        checkGenerousBeamClash(b1, b2) ||
                        segmentsCrossOrClose(b1.x, b1.y, b1.endX, b1.endY, b2.x, b2.y, b2.endX, b2.endY, threshold)
                    ) {
                        startBeamClash(b1, b2);
                        return;
                    }
                }
            }
        }

        // Partículas e colisão normal com todos os inimigos na linha do feixe
        for (let i = gameState.beams.length - 1; i >= 0; i--) {
            const bm = gameState.beams[i];
            const dirX = Math.cos(bm.angle);
            const dirY = Math.sin(bm.angle);
            const endX = bm.endX;
            const endY = bm.endY;

            if (Math.random() < 0.8) {
                const t = Math.random();
                gameState.particles.push({
                    x: lerp(bm.x, endX, t) + (Math.random() - 0.5) * 26,
                    y: lerp(bm.y, endY, t) + (Math.random() - 0.5) * 26,
                    vx: dirX * 180 + (Math.random() - 0.5) * 95,
                    vy: dirY * 180 + (Math.random() - 0.5) * 95,
                    size: 2.5 + Math.random() * 3.5,
                    life: 0.18, maxLife: 0.18,
                    color: bm.coreColor || "#bae6fd"
                });
            }

            if (!bm.hitTargets) bm.hitTargets = new Set();
            const beamTargets = (bm.owner && typeof getEnemiesOf === "function")
                ? getEnemiesOf(bm.owner)
                : (bm.target ? [bm.target] : []);
            for (const cand of beamTargets) {
                if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                if (bm.hitTargets.has(cand)) continue;
                const dist = pointToSegmentDist(
                    cand.x,
                    cand.y + cand.floatOffsetY,
                    bm.x, bm.y, endX, endY
                );
                if (dist <= bm.halfWidth + cand.radius) {
                    bm.hitTargets.add(cand);
                    bm.hitDone = true;
                    const baseDmg = bm.danoBase !== undefined ? bm.danoBase : (CONFIG.combate.danoK * CONFIG.combate.multKamehameha);
                    const beamDmg = baseDmg * getClasse(bm.owner).danoEnergia;
                    const isUltBeam = Boolean(bm.isUltimateBeam);
                    const dealt = applyDamage(cand, bm.owner, {
                        rawDamage: beamDmg,
                        guardDamage: isUltBeam ? "MAX" : CONFIG.danoGuarda.especialToqueI,
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: bm.skillName || getEspecialSkill(bm.owner).nome,
                        penetracaoDefesa: bm.penetracaoDefesa || 0,
                        isPerfurante: bm.tipo === "perfurante",
                        isGenkiDama: isUltBeam,
                        isUltimateHit: isUltBeam,
                        isComboCancel: Boolean(bm.isComboCancel),
                        isLongRangeMago: Boolean(bm.isLongRangeMago),
                        extraTags: bm.tipo === "perfurante" ? ["perfurante"] : [],
                        knockbackX: dirX * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * (isUltBeam ? 1.35 : 1.0),
                        knockbackY: dirY * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.55 - (isUltBeam ? 90 : 40),
                        hitstun: isUltBeam ? 0.85 : CONFIG.ESPECIAL_I.BEAM_HITSTUN,
                        hitstop: isUltBeam ? (CONFIG.hitstopUltimate !== undefined ? CONFIG.hitstopUltimate : 0.090) : CONFIG.ESPECIAL_I.BEAM_HITSTOP,
                        forceKnockback: isUltBeam,
                        shake: isUltBeam ? 14.0 : (bm.tipo === "perfurante" ? 10.5 : 8.5),
                        impactColor: bm.color || "#38bdf8",
                        impactX: cand.x,
                        impactY: cand.y
                    });
                    if (dealt >= 0) bm.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, bm.owner, cand);
                }
            }

            if (Array.isArray(gameState.arenaDrops) && gameState.arenaDrops.length > 0 && isBeamType(bm.tipo)) {
                const dropRadius = (CONFIG.DROPS && CONFIG.DROPS.raioColeta) || 30;
                for (let dIdx = gameState.arenaDrops.length - 1; dIdx >= 0; dIdx--) {
                    const drop = gameState.arenaDrops[dIdx];
                    if (!drop || drop.phase !== "ACTIVE") continue;
                    if (bm.hitDrops && bm.hitDrops.has(drop.id)) continue;
                    const dDrop = pointToSegmentDist(drop.x, drop.y, bm.x, bm.y, endX, endY);
                    if (dDrop <= bm.halfWidth + dropRadius) {
                        if (!bm.hitDrops) bm.hitDrops = new Set();
                        bm.hitDrops.add(drop.id);
                        bm.resolved = true;
                        damageArenaDrop(drop, 2, bm.owner, bm.skillName || "Feixe de Energia");
                    }
                }
            }

            if (gameState.dragonBallMode && Array.isArray(gameState.dragonBalls) && isBeamType(bm.tipo)) {
                const dbCfg = CONFIG.DRAGON_BALLS || {};
                const ballRadius = getDragonBallPhysicsRadius();
                const impI = dbCfg.rebateImpulsoI || 950;
                if (!bm.hitContainers) bm.hitContainers = new Set();
                if (checkSegmentHitDbContainers(bm.x, bm.y, endX, endY, bm.halfWidth, bm.owner, bm.skillName || "Feixe de Energia", bm.hitContainers)) {
                    bm.resolved = true;
                }
                for (const ball of gameState.dragonBalls) {
                    if (!ball || ball.state !== "FREE") continue;
                    if (bm.hitBalls && bm.hitBalls.has(ball.stars)) continue;
                    const dBall = pointToSegmentDist(ball.x, ball.y, bm.x, bm.y, endX, endY);
                    if (dBall <= bm.halfWidth + ballRadius) {
                        if (!bm.hitBalls) bm.hitBalls = new Set();
                        bm.hitBalls.add(ball.stars);
                        purifyDragonBallIfCorrupted(ball, bm.owner);
                        reboundDragonBall(ball, dirX, dirY, impI, bm.owner, bm.skillName || "Feixe de Energia");
                    }
                }
            }

            if (bm.life <= 0) {
                if (!bm.resolved && bm.owner && bm.owner.stats) {
                    bm.owner.stats.golpesErrados += 1;
                }
                gameState.beams.splice(i, 1);
            }
        }
    }

    function deflectKiBlast(pr, defender) {
        const cls = getClasse(defender);
        const estiloDef = getEstiloRacial(defender);
        const kiBonus = cls.parryKi;
        const defBonus = cls.parryDef;
        const isKineticParry = Boolean(estiloDef.barreiraCineticaParry);
        const extraKi = isKineticParry ? (estiloDef.parryEnergiaKiBonus || 10) : 0;
        const extraDef = isKineticParry ? (estiloDef.parryEnergiaDefBonus || 8) : 0;

        const reducedCost = (pr.guardDamage || CONFIG.danoGuarda.K) * 0.25 * cls.danoGuardaRecebido * getTacticalGuardMultiplier(defender);
        defender.defesa = clamp(defender.defesa - reducedCost + defBonus + extraDef, 1, defender.defesaMax);
        defender.defesaDelayTimer = getDefesaDelay(defender) * 0.5;
        defender.ki = Math.min(defender.kiMax, defender.ki + kiBonus + extraKi);
        defender.parryTimer = 0;
        defender.parrySuccessFlash = 0.35;
        defender.humanoParryStrikeTimer = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.posParryTaticoDuracao) || 2.5;
        if (cls.id === "tatico") {
            defender.taticoParryBuffTimer = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.posParryTaticoDuracao) || 2.5;
        }
        if (defender.stats) {
            defender.stats.deflects += 1;
            defender.stats.parries += 1;
        }
        if (defender === gameState.player) {
            completeTrainingObjective("ki_deflect");
            completeTrainingObjective("perfect_parry");
            completeTrainingObjective("guard_hold");
        }
        pr.resolved = true;
        const deflectLabel = pr.tipo === "rajada_rapida"
            ? `Deflect (${pr.skillName || "Rajada Rápida"})`
            : (pr.tipo === "death_beam"
                ? "Deflect (Death Beam)"
                : (pr.tipo === "hakai_orb"
                    ? "Deflect (Orbe Hakai)"
                    : (pr.tipo === "projetil_sombrio" ? "Deflect (Projétil Sombrio)" : "Deflect (Rajada de Ki)")));
        const deflectTags = isKineticParry ? ["deflect", "parry", "estiloRacial"] : ["deflect", "parry"];
        logBattleEvent(
            getFighterLogLabel(defender),
            getFighterLogLabel(pr.owner),
            deflectLabel,
            isKineticParry ? `Projétil Rebatido (+${extraKi} Ki, +${extraDef} DEF)` : "Projétil Rebatido",
            0,
            0,
            deflectTags
        );

        if (pr.tipo === "ki_blast" && pr.owner && pr.owner !== defender && !pr.reflectedByBarrier) {
            // v16.2a: Ki Deflect — devolve a esfera ao atirador (2x velocidade, +25% dano)
            const shooter = pr.owner;
            const baseSpd = pr.speed || Math.hypot(pr.vx, pr.vy) || CONFIG.KI_BLAST.SPEED;
            const refSpd = baseSpd * 2.0;
            const rdx = shooter.x - pr.x;
            const rdy = (shooter.y + (shooter.floatOffsetY || 0)) - pr.y;
            const rmag = Math.hypot(rdx, rdy) || 1;
            pr.owner = defender;
            pr.target = shooter;
            pr.vx = (rdx / rmag) * refSpd;
            pr.vy = (rdy / rmag) * refSpd;
            pr.speed = refSpd;
            pr.damage = (pr.damage || CONFIG.combate.danoK) * 1.25;
            pr.lockPerdido = false;
            pr.reflectedByBarrier = true;
            pr.kiDeflected = true;
            pr.color = "#fde047";
            pr.coreColor = "#ffffff";
            pr.life = Math.max(pr.life, 1.4);
        } else {
        const curAng = Math.atan2(pr.vy, pr.vx);
        const sign = (pr.y < defender.y) ? -1 : (pr.y > defender.y ? 1 : (Math.random() < 0.5 ? -1 : 1));
        const deflectRad = ((60 + Math.random() * 18) * Math.PI) / 180;
        const newAng = curAng + sign * deflectRad;

        pr.vx = Math.cos(newAng) * CONFIG.KI_BLAST.DEFLECT_SPEED;
        pr.vy = Math.sin(newAng) * CONFIG.KI_BLAST.DEFLECT_SPEED;
        pr.speed = CONFIG.KI_BLAST.DEFLECT_SPEED;
        pr.lockPerdido = true;
        pr.rebatido = true;
        pr.color = "#fde047";
        pr.coreColor = "#ffffff";
        pr.life = Math.min(pr.life, 1.3);
        }

        const hitX = pr.x;
        const hitY = pr.y;
        gameState.hitstop = Math.max(gameState.hitstop, 0.065);
        addScreenShake(6.5, 0.16);
        if (typeof DA.playSfx === "function") {
            DA.playSfx(isKineticParry ? "absorcao_androide" : "deflect");
        }
        spawnShockwave(hitX, hitY, 10, 95, isKineticParry ? "#22d3ee" : "#fde047", 0.26);
        spawnImpactSparks(hitX, hitY, isKineticParry ? "#22d3ee" : "#fde047", 24);
        spawnImpactSparks(hitX, hitY, "#ffffff", 12);
        spawnBanner("DEFLECT!", "#fde047");
        const bonusTxt = defBonus > 0
            ? `DEFLECT! +${kiBonus} KI +${defBonus} DEF${cls.id === "tatico" ? " (+25% PRÓX.)" : ""}`
            : `DEFLECT! +${kiBonus} KI`;
        spawnFloatingText(defender.x, defender.y - 68, bonusTxt, "#fde047", 15);
        if (isKineticParry) {
            spawnFloatingText(defender.x, defender.y - 92, `ABSORÇÃO +${extraKi} KI / +${extraDef} DEF`, "#22d3ee", 14);
        }
    }

    function updateZanzokenClones(dt) {
        if (!Array.isArray(gameState.zanzokenClones) || gameState.zanzokenClones.length === 0) return;
        for (let i = gameState.zanzokenClones.length - 1; i >= 0; i--) {
            const cl = gameState.zanzokenClones[i];
            cl.life -= dt;
            if (cl.life <= 0) {
                if (cl.owner && cl.owner.zanzokenCloneId === cl.id) {
                    cl.owner.zanzokenCloneId = null;
                }
                gameState.zanzokenClones.splice(i, 1);
            }
        }
    }

    function findActiveZanzokenClone(target) {
        if (!target || !Array.isArray(gameState.zanzokenClones) || gameState.zanzokenClones.length === 0) return null;
        for (let i = gameState.zanzokenClones.length - 1; i >= 0; i--) {
            const cl = gameState.zanzokenClones[i];
            if (cl && cl.owner === target && cl.life > 0) return cl;
        }
        return null;
    }

    function isHomingBaitType(tipo) {
        return tipo === "ki_blast" || tipo === "rajada_rapida" || tipo === "projetil_sombrio" || tipo === "hakai_orb" || tipo === "esfera";
    }

    function isHakaiAuraCancelingK(fighter) {
        if (!fighter || fighter.knockedOut) return false;
        if (fighter.auraAnulaProjK) return true;
        const estilo = getEstiloRacial(fighter);
        return Boolean(
            estilo.hakaiAuraAnulaK &&
            fighter.estado === ESTADOS.CARREGANDO_KI &&
            fighter.hpMax > 0 &&
            (fighter.hp / fighter.hpMax) < 0.60
        );
    }

    function updateProjectiles(dt) {
        updateZanzokenClones(dt);
        for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
            const pr = gameState.projectiles[i];
            pr.life -= dt;
            pr.trail.push({ x: pr.x, y: pr.y });
            if (pr.trail.length > (pr.tipo === "genki_dama" ? 18 : 14)) pr.trail.shift();

            pr.isCurving = false;
            const canBaitClone = isHomingBaitType(pr.tipo) && !pr.rebatido && pr.target;
            let activeClone = null;
            if (canBaitClone) {
                if (pr.homingClone && pr.homingClone.life > 0) {
                    activeClone = pr.homingClone;
                } else {
                    const candidateClone = findActiveZanzokenClone(pr.target);
                    if (candidateClone) {
                        const cdx = candidateClone.x - pr.x;
                        const cdy = candidateClone.y - pr.y;
                        if (cdx * pr.vx + cdy * pr.vy > 0) {
                            activeClone = candidateClone;
                            pr.homingClone = candidateClone;
                        }
                    }
                }
            }

            if (!pr.straightLine && !pr.lockPerdido && !pr.rebatido && pr.target && !pr.target.knockedOut) {
                const steerTargetX = activeClone ? activeClone.x : pr.target.x;
                const steerTargetY = activeClone ? activeClone.y : (pr.target.y + pr.target.floatOffsetY);
                const tx = steerTargetX - pr.x;
                const ty = steerTargetY - pr.y;
                if (Math.hypot(tx, ty) > 10) {
                    const curAng = Math.atan2(pr.vy, pr.vx);
                    const desAng = Math.atan2(ty, tx);
                    const diff = normalizeAngle(desAng - curAng);
                    if (Math.abs(diff) <= pr.coneHalfAngle) {
                        const step = clamp(diff, -pr.turnRate * dt, pr.turnRate * dt);
                        const newAng = curAng + step;
                        pr.vx = Math.cos(newAng) * pr.speed;
                        pr.vy = Math.sin(newAng) * pr.speed;
                        pr.isCurving = Math.abs(diff) > 0.03;
                        if (pr.isCurving) pr.hasCurved = true;
                    }
                }
            }

            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;

            if (activeClone && activeClone.life > 0) {
                const distClone = Math.hypot(activeClone.x - pr.x, activeClone.y - pr.y);
                if (distClone <= pr.radius + (activeClone.radius || 34)) {
                    const idxClone = gameState.zanzokenClones.indexOf(activeClone);
                    if (idxClone >= 0) gameState.zanzokenClones.splice(idxClone, 1);
                    if (activeClone.owner && activeClone.owner.zanzokenCloneId === activeClone.id) {
                        activeClone.owner.zanzokenCloneId = null;
                    }
                    activeClone.life = 0;
                    spawnShockwave(activeClone.x, activeClone.y, 12, 84, "#7dd3fc", 0.24);
                    spawnImpactSparks(activeClone.x, activeClone.y, "#e0f2fe", 20);
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                    spawnFloatingText(activeClone.x, activeClone.y - 54, "MIRAGEM ZANZOKEN!", "#7dd3fc", 14);
                    logBattleEvent(
                        getFighterLogLabel(activeClone.owner),
                        getFighterLogLabel(pr.owner),
                        "Zanzoken",
                        "Miragem interceptou projétil teleguiado",
                        0,
                        0,
                        ["zanzoken", "estiloRacial"]
                    );
                    if (pr.owner && pr.owner.stats) {
                        pr.owner.stats.golpesErrados += 1;
                    }
                    gameState.projectiles.splice(i, 1);
                    continue;
                }
            }

            if (Math.random() < (pr.tipo === "genki_dama" ? 0.94 : (pr.rebatido ? 0.8 : 0.5))) {
                if (pr.prismatico && typeof DA.spawnPrismaticParticles === "function") {
                    DA.spawnPrismaticParticles(pr.x, pr.y, pr.tipo === "genki_dama" ? 3 : 1);
                } else {
                    const spread = pr.radius * 0.95;
                    gameState.particles.push({
                        x: pr.x + (Math.random() - 0.5) * spread,
                        y: pr.y + (Math.random() - 0.5) * spread,
                        vx: -pr.vx * 0.14 + (Math.random() - 0.5) * 65,
                        vy: -pr.vy * 0.14 + (Math.random() - 0.5) * 65,
                        size: pr.tipo === "genki_dama" ? (3.5 + Math.random() * 5) : (2 + Math.random() * 2.5),
                        life: 0.24, maxLife: 0.24,
                        color: Math.random() < 0.4 ? "#ffffff" : pr.color
                    });
                }
            }

            if (Array.isArray(gameState.arenaDrops) && gameState.arenaDrops.length > 0 && pr.tipo !== "cuspe_petrificante") {
                const dropRadius = (CONFIG.DROPS && CONFIG.DROPS.raioColeta) || 30;
                const isLowTierEnergy = pr.tipo === "ki_blast" || pr.tipo === "death_beam" || pr.tipo === "projetil_sombrio" || pr.tipo === "hakai_orb" || pr.tipo === "rajada_rapida";
                const isHighTierEnergy = pr.tipo === "cortante" || pr.tipo === "genki_dama" || pr.tipo === "esfera";
                if (isLowTierEnergy || isHighTierEnergy) {
                    let consumedByDrop = false;
                    for (let dIdx = gameState.arenaDrops.length - 1; dIdx >= 0; dIdx--) {
                        const drop = gameState.arenaDrops[dIdx];
                        if (!drop || drop.phase !== "ACTIVE") continue;
                        if (pr.hitDrops && pr.hitDrops.has(drop.id)) continue;
                        const distDrop = Math.hypot(drop.x - pr.x, drop.y - pr.y);
                        if (distDrop <= pr.radius + dropRadius) {
                            if (!pr.hitDrops) pr.hitDrops = new Set();
                            pr.hitDrops.add(drop.id);
                            pr.resolved = true;
                            const dropDmg = isHighTierEnergy ? 2 : 1;
                            const actionLabel = pr.skillName || (pr.tipo === "death_beam" ? "Death Beam" : (pr.tipo === "hakai_orb" ? "Orbe Hakai" : (pr.tipo === "projetil_sombrio" ? "Projétil Sombrio" : "Rajada de Ki")));
                            damageArenaDrop(drop, dropDmg, pr.owner, actionLabel);
                            if (isLowTierEnergy) {
                                spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                                consumedByDrop = true;
                                break;
                            }
                        }
                    }
                    if (consumedByDrop) {
                        gameState.projectiles.splice(i, 1);
                        continue;
                    }
                }
            }

            if (gameState.dragonBallMode && Array.isArray(gameState.dbContainers) && gameState.dbContainers.length > 0 && pr.tipo !== "cuspe_petrificante") {
                const isLowTierC = pr.tipo === "ki_blast" || pr.tipo === "death_beam" || pr.tipo === "projetil_sombrio" || pr.tipo === "hakai_orb" || pr.tipo === "rajada_rapida";
                const isHighTierC = pr.tipo === "cortante" || pr.tipo === "genki_dama" || pr.tipo === "esfera";
                if (isLowTierC || isHighTierC) {
                    if (!pr.hitContainers) pr.hitContainers = new Set();
                    let consumedByContainer = false;
                    for (const cont of gameState.dbContainers) {
                        if (!cont || cont.broken) continue;
                        if (pr.hitContainers.has(cont.id)) continue;
                        const cRad = cont.radius || 28;
                        if (Math.hypot(cont.x - pr.x, cont.y - pr.y) <= pr.radius + cRad) {
                            pr.hitContainers.add(cont.id);
                            pr.resolved = true;
                            damageDbContainer(cont, pr.owner, pr.skillName || "Energia");
                            if (isLowTierC) {
                                spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                                consumedByContainer = true;
                                break;
                            }
                        }
                    }
                    if (consumedByContainer) {
                        gameState.projectiles.splice(i, 1);
                        continue;
                    }
                }
            }

            if (gameState.dragonBallMode && Array.isArray(gameState.dragonBalls) && pr.tipo !== "cuspe_petrificante") {
                const dbCfg = CONFIG.DRAGON_BALLS || {};
                const ballRadius = getDragonBallPhysicsRadius();
                const isSimpleEnergy = pr.tipo === "ki_blast" || pr.tipo === "death_beam" || pr.tipo === "projetil_sombrio" || pr.tipo === "hakai_orb" || pr.tipo === "rajada_rapida";
                const isHeavyEnergy = pr.tipo === "cortante" || pr.tipo === "genki_dama" || pr.tipo === "esfera";
                const isSpecialIProj = pr.tipo === "cortante" || pr.tipo === "genki_dama" || pr.tipo === "esfera" || pr.tipo === "rajada_rapida";
                if (isSimpleEnergy || isHeavyEnergy) {
                    let consumedByBall = false;
                    const prMag = Math.hypot(pr.vx, pr.vy) || 1;
                    const nxP = pr.vx / prMag;
                    const nyP = pr.vy / prMag;
                    const impulse = isHeavyEnergy ? (dbCfg.rebateImpulsoI || 950) : (dbCfg.rebateImpulsoK || 620);
                    for (const ball of gameState.dragonBalls) {
                        if (!ball || ball.state !== "FREE") continue;
                        if (isHeavyEnergy && pr.hitBalls && pr.hitBalls.has(ball.stars)) continue;
                        const distBall = Math.hypot(ball.x - pr.x, ball.y - pr.y);
                        if (distBall <= pr.radius + ballRadius) {
                            if (isHeavyEnergy) {
                                if (!pr.hitBalls) pr.hitBalls = new Set();
                                pr.hitBalls.add(ball.stars);
                            }
                            if (isSpecialIProj) {
                                purifyDragonBallIfCorrupted(ball, pr.owner);
                            }
                            reboundDragonBall(ball, nxP, nyP, impulse, pr.owner, pr.skillName || "Energia");
                            if (isSimpleEnergy) {
                                pr.resolved = true;
                                spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                                consumedByBall = true;
                                break;
                            }
                        }
                    }
                    if (consumedByBall) {
                        gameState.projectiles.splice(i, 1);
                        continue;
                    }
                }
            }

            const enemyCandidates = (pr.owner && typeof getEnemiesOf === "function")
                ? getEnemiesOf(pr.owner)
                : (pr.target ? [pr.target] : []);

            let barrierTriggered = false;
            if (!pr.rebatido && !pr.reflectedByBarrier &&
                (pr.tipo === "ki_blast" || pr.tipo === "projetil_sombrio" || pr.tipo === "death_beam" || pr.tipo === "hakai_orb")) {
                for (const cand of enemyCandidates) {
                    if (!cand || cand.knockedOut || cand.estado === ESTADOS.AGARRADO) continue;
                    if (!(cand.barreiraTimer > 0 && cand.barreiraCelestial)) continue;
                    const distBar = Math.hypot(cand.x - pr.x, (cand.y + cand.floatOffsetY) - pr.y);
                    if (distBar <= pr.radius + cand.radius + 16) {
                        const prevOwner = pr.owner;
                        const reflSpeed = Math.max(pr.speed * 1.25, CONFIG.KI_BLAST.DEFLECT_SPEED);
                        const rdx = prevOwner ? (prevOwner.x - pr.x) : -pr.vx;
                        const rdy = prevOwner ? ((prevOwner.y + (prevOwner.floatOffsetY || 0)) - pr.y) : -pr.vy;
                        const rmag = Math.hypot(rdx, rdy) || 1;
                        pr.owner = cand;
                        pr.target = prevOwner || null;
                        pr.vx = (rdx / rmag) * reflSpeed;
                        pr.vy = (rdy / rmag) * reflSpeed;
                        pr.speed = reflSpeed;
                        pr.color = "#38bdf8";
                        pr.coreColor = "#f8fafc";
                        pr.lockPerdido = false;
                        pr.reflectedByBarrier = true;
                        pr.resolved = true;
                        pr.life = Math.min(pr.life + 0.6, 1.8);
                        if (typeof DA.playSfx === "function") DA.playSfx("deflect");
                        spawnShockwave(pr.x, pr.y, 10, 74, "#7dd3fc", 0.22);
                        spawnImpactSparks(pr.x, pr.y, "#f8fafc", 16);
                        spawnFloatingText(cand.x, cand.y - 72, "BARREIRA CELESTIAL! REBATIDO!", "#7dd3fc", 14);
                        logBattleEvent(
                            getFighterLogLabel(cand),
                            getFighterLogLabel(prevOwner),
                            "Barreira Celestial",
                            "Rebateu projétil K de volta ao atacante",
                            0,
                            0,
                            ["recursoO", "barreira", "anjo"]
                        );
                        barrierTriggered = true;
                        break;
                    }
                }
            }
            if (barrierTriggered) continue;

            // Barreira Sonora da Ocarina do Tapion: reflete projéteis comuns e anula especiais não-ultimate
            let sonicBarrierTriggered = false;
            const isSonicUltProj = pr.tipo === "genki_dama" || (pr.tipo === "rajada_rapida" && Boolean(pr.isUltimateBarrage));
            if (!pr.rebatido && !pr.reflectedByBarrier && !isSonicUltProj) {
                const isCommonKiProj = pr.tipo === "ki_blast" || pr.tipo === "projetil_sombrio" || pr.tipo === "death_beam" || pr.tipo === "hakai_orb";
                for (const cand of enemyCandidates) {
                    if (!cand || cand.knockedOut || cand.estado === ESTADOS.AGARRADO) continue;
                    if (!((cand.sonicBarrierTimer || 0) > 0)) continue;
                    const distBar = Math.hypot(cand.x - pr.x, (cand.y + cand.floatOffsetY) - pr.y);
                    if (distBar <= pr.radius + cand.radius + 18) {
                        const prevOwner = pr.owner;
                        if (isCommonKiProj) {
                            const reflSpeed = Math.max(pr.speed * 1.22, CONFIG.KI_BLAST.DEFLECT_SPEED);
                            const rdx = prevOwner ? (prevOwner.x - pr.x) : -pr.vx;
                            const rdy = prevOwner ? ((prevOwner.y + (prevOwner.floatOffsetY || 0)) - pr.y) : -pr.vy;
                            const rmag = Math.hypot(rdx, rdy) || 1;
                            pr.owner = cand;
                            pr.target = prevOwner || null;
                            pr.vx = (rdx / rmag) * reflSpeed;
                            pr.vy = (rdy / rmag) * reflSpeed;
                            pr.speed = reflSpeed;
                            pr.color = "#facc15";
                            pr.coreColor = "#fef9c3";
                            pr.lockPerdido = false;
                            pr.reflectedByBarrier = true;
                            pr.resolved = true;
                            pr.life = Math.min(pr.life + 0.6, 1.8);
                            cand.defesa = Math.min(cand.defesaMax, cand.defesa + 4);
                            if (typeof DA.playSfx === "function") DA.playSfx("deflect");
                            spawnShockwave(pr.x, pr.y, 10, 72, "#facc15", 0.22);
                            spawnImpactSparks(pr.x, pr.y, "#fef08a", 16);
                            spawnFloatingText(cand.x, cand.y - 72, "OCARINA! REBATIDO!", "#fde047", 14);
                            logBattleEvent(
                                getFighterLogLabel(cand),
                                getFighterLogLabel(prevOwner),
                                "Barreira Sonora",
                                "Refletiu projétil de Ki com a Ocarina",
                                0,
                                0,
                                ["recursoO", "barreira"]
                            );
                        } else {
                            pr.resolved = true;
                            cand.defesa = Math.min(cand.defesaMax, cand.defesa + 5);
                            if (typeof DA.playSfx === "function") DA.playSfx("ocarina_barrier");
                            spawnShockwave(pr.x, pr.y, 12, 82, "#facc15", 0.24);
                            spawnImpactSparks(pr.x, pr.y, "#fef08a", 18);
                            spawnFloatingText(cand.x, cand.y - 72, "BARREIRA SONORA! ANULADO!", "#fde047", 14);
                            logBattleEvent(
                                getFighterLogLabel(cand),
                                getFighterLogLabel(prevOwner),
                                "Barreira Sonora",
                                `Anulou ${pr.skillName || "projétil de Ki"}`,
                                0,
                                0,
                                ["recursoO", "barreira"]
                            );
                            gameState.projectiles.splice(i, 1);
                        }
                        sonicBarrierTriggered = true;
                        break;
                    }
                }
            }
            if (sonicBarrierTriggered) continue;

            let hakaiCanceled = false;
            if (!pr.rebatido && (pr.tipo === "ki_blast" || pr.tipo === "projetil_sombrio" || pr.tipo === "death_beam" || pr.tipo === "hakai_orb")) {
                for (const cand of enemyCandidates) {
                    if (!cand || cand.knockedOut || cand.estado === ESTADOS.AGARRADO) continue;
                    if (!isHakaiAuraCancelingK(cand)) continue;
                    const distAura = Math.hypot(cand.x - pr.x, (cand.y + cand.floatOffsetY) - pr.y);
                    if (distAura <= pr.radius + cand.radius + 18) {
                        pr.resolved = true;
                        if (typeof DA.spawnHakaiParticles === "function") {
                            DA.spawnHakaiParticles(pr.x, pr.y, 16);
                        } else {
                            spawnImpactSparks(pr.x, pr.y, "#9333ea", 16);
                        }
                        spawnShockwave(pr.x, pr.y, 8, 52, "#a855f7", 0.20);
                        if (typeof DA.playSfx === "function") DA.playSfx("hakai", { light: true });
                        spawnFloatingText(cand.x, cand.y - 74, "HAKAI! PROJÉTIL ANULADO", "#e879f9", 13);
                        logBattleEvent(
                            getFighterLogLabel(cand),
                            getFighterLogLabel(pr.owner),
                            "Aura Hakai",
                            "Desintegrou projétil K comum",
                            0,
                            0,
                            ["hakai", "estiloRacial"]
                        );
                        gameState.projectiles.splice(i, 1);
                        hakaiCanceled = true;
                        break;
                    }
                }
            }
            if (hakaiCanceled) continue;

            let hitCandidate = null;
            if (!pr.rebatido) {
                for (const cand of enemyCandidates) {
                    if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                    const dist = Math.hypot(cand.x - pr.x, (cand.y + cand.floatOffsetY) - pr.y);
                    if (dist <= pr.radius + cand.radius) {
                        hitCandidate = cand;
                        break;
                    }
                }
            }

            if (hitCandidate) {
                const isUltProj = pr.tipo === "genki_dama" || (pr.tipo === "rajada_rapida" && Boolean(pr.isUltimateBarrage));
                if (pr.tipo !== "cuspe_petrificante" && (hitCandidate.energyAbsorbTimer || 0) > 0) {
                    triggerEnergyAbsorption(hitCandidate, pr.owner, pr.skillName || "Ataque de Energia", pr.x, pr.y);
                    pr.resolved = true;
                    gameState.projectiles.splice(i, 1);
                    continue;
                }
                if (!isUltProj && pr.tipo !== "cuspe_petrificante" &&
                    tryAngelAutoDodge(hitCandidate, pr.owner, { incomingVx: pr.vx, incomingVy: pr.vy, actionName: pr.skillName || "Projétil" })) {
                    pr.lockPerdido = true;
                    continue;
                }
                if ((pr.tipo === "ki_blast" || pr.tipo === "projetil_sombrio" || pr.tipo === "hakai_orb" || pr.tipo === "rajada_rapida" || pr.tipo === "death_beam") &&
                    hitCandidate.estado === ESTADOS.DEFENDENDO && hitCandidate.parryTimer > 0) {
                    deflectKiBlast(pr, hitCandidate);
                    continue;
                }

                const mag = Math.hypot(pr.vx, pr.vy) || 1;
                const nx = pr.vx / mag;
                const ny = pr.vy / mag;

                if (pr.tipo === "cuspe_petrificante") {
                    const tgt = hitCandidate;
                    if (tgt.barreiraTimer > 0) {
                        const isCel = Boolean(tgt.barreiraCelestial);
                        spawnShockwave(tgt.x, tgt.y + tgt.floatOffsetY, 22, 88, isCel ? "#7dd3fc" : "#22c55e", 0.22);
                        spawnImpactSparks(pr.x, pr.y, isCel ? "#bae6fd" : "#4ade80", 18);
                        spawnFloatingText(tgt.x, tgt.y - 68, isCel ? "BARREIRA CELESTIAL! ANULADO" : "BARREIRA! CUSPE ANULADO", isCel ? "#7dd3fc" : "#4ade80", 13);
                        pr.resolved = true;
                    } else if (tgt.estado === ESTADOS.DEFENDENDO) {
                        if (tgt.parryTimer > 0) {
                            triggerPerfectParryNormal(tgt, pr.owner, pr.guardDamage || 28, false, 0, "Cuspe Petrificante");
                            pr.resolved = true;
                        } else {
                            const defCls = getClasse(tgt);
                            const defPerfil = getPerfil(tgt);
                            const guardCost = (pr.guardDamage || 28) * defCls.danoGuardaRecebido * (defPerfil.danoGuardaRecebidoMult || 1.0) * getTacticalGuardMultiplier(tgt);
                            const novaDef = tgt.defesa - guardCost;
                            if (novaDef >= 0) {
                                tgt.defesa = novaDef;
                                tgt.defesaDelayTimer = getDefesaDelay(tgt);
                                if (tgt.stats) tgt.stats.bloqueios += 1;
                                if (pr.owner && pr.owner.stats) pr.owner.stats.golpesBloqueados += 1;
                                if (typeof DA.playSfx === "function") DA.playSfx("block");
                                spawnImpactSparks(pr.x, pr.y, "#94a3b8", 16);
                                spawnFloatingText(tgt.x, tgt.y - 62, `DEFENDIDO! -${Math.round(guardCost)} DEF`, "#38bdf8", 13);
                                logBattleEvent(
                                    getFighterLogLabel(pr.owner),
                                    getFighterLogLabel(tgt),
                                    "Cuspe Petrificante",
                                    `Bloqueado (-${Math.round(guardCost)} DEF, sem petrificar)`,
                                    0,
                                    Math.round(guardCost),
                                    ["recursoO", "bloqueio"]
                                );
                            } else {
                                triggerGuardBreakVisuals(tgt, false);
                                tgt.estado = ESTADOS.ATORDOADO;
                                tgt.stunTimer = CONFIG.DEFESA.STUN_QUEBRA;
                                tgt.hitstunTimer = 0;
                                tgt.knockbackTimer = 0;
                                if (pr.owner && pr.owner.stats) pr.owner.stats.golpesAcertados += 1;
                                spawnFloatingText(tgt.x, tgt.y - 76, "QUEBRA DE GUARDA!", "#ef4444", 15);
                                logBattleEvent(
                                    getFighterLogLabel(pr.owner),
                                    getFighterLogLabel(tgt),
                                    "Cuspe Petrificante",
                                    "Quebra de Guarda (Sem petrificação)",
                                    0,
                                    Math.round(guardCost),
                                    ["recursoO", "quebraGuarda"]
                                );
                            }
                            pr.resolved = true;
                        }
                    } else {
                        const petDur = pr.stunDuracao || 1.4;
                        cancelGenkiChargeIfInterrupted(tgt);
                        clearElasticArm(tgt, true);
                        tgt.estado = ESTADOS.ATORDOADO;
                        tgt.stunTimer = petDur;
                        tgt.petrificadoTimer = petDur;
                        tgt.hitstunTimer = 0;
                        tgt.knockbackTimer = 0;
                        tgt.attackTimer = 0;
                        tgt.vx = 0;
                        tgt.vy = 0;
                        pr.resolved = true;
                        if (pr.owner && pr.owner.stats) pr.owner.stats.golpesAcertados += 1;
                        if (typeof DA.playSfx === "function") DA.playSfx("petrificar");
                        spawnShockwave(tgt.x, tgt.y, 12, 82, "#cbd5e1", 0.28);
                        spawnImpactSparks(tgt.x, tgt.y, "#94a3b8", 24);
                        spawnBanner("PETRIFICADO!", "#e2e8f0");
                        spawnFloatingText(tgt.x, tgt.y - 76, `PETRIFICADO! (${petDur.toFixed(1)}s)`, "#e2e8f0", 16);
                        logBattleEvent(
                            getFighterLogLabel(pr.owner),
                            getFighterLogLabel(tgt),
                            "Cuspe Petrificante",
                            `Alvo Petrificado (${petDur.toFixed(1)}s)`,
                            0,
                            0,
                            ["recursoO", "petrificado"]
                        );
                    }
                    if (!pr.resolved && pr.owner && pr.owner.stats) {
                        pr.owner.stats.golpesErrados += 1;
                    }
                    gameState.projectiles.splice(i, 1);
                    continue;
                }

                if (pr.tipo === "genki_dama") {
                    const aoeRadius = pr.raioExplosao > 0 ? pr.raioExplosao : lerp(169, CONFIG.ESPECIAL_I.GENKI_AOE_MAX_RADIUS, pr.chargeRatio);
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: "MAX",
                        danoGuardaMult: pr.danoGuardaMult || 1.0,
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: pr.skillName || getUltimateSkill(pr.owner).nome,
                        isGenkiDama: true,
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        knockbackX: nx * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK,
                        knockbackY: ny * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK * 0.55 - 160,
                        hitstun: 1.15,
                        hitstop: CONFIG.hitstopUltimate !== undefined ? CONFIG.hitstopUltimate : 0.090,
                        forceKnockback: true,
                        shake: 18.0,
                        impactColor: pr.color,
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    for (const extraCand of enemyCandidates) {
                        if (!extraCand || extraCand === hitCandidate || extraCand.knockedOut || extraCand.invulnTimer > 0 || extraCand.estado === ESTADOS.AGARRADO) continue;
                        const distBlast = Math.hypot(extraCand.x - pr.x, (extraCand.y + extraCand.floatOffsetY) - pr.y);
                        if (distBlast <= aoeRadius + extraCand.radius) {
                            const edx = (extraCand.x - pr.x) / (distBlast || 1);
                            const edy = ((extraCand.y - pr.y) / (distBlast || 1)) - 0.5;
                            const extraDealt = applyDamage(extraCand, pr.owner, {
                                rawDamage: pr.damage,
                                guardDamage: "MAX",
                                danoGuardaMult: pr.danoGuardaMult || 1.0,
                                damageType: "energia",
                                sourceKey: "i",
                                actionName: pr.skillName || getUltimateSkill(pr.owner).nome,
                                isGenkiDama: true,
                                isLongRangeMago: Boolean(pr.isLongRangeMago),
                                knockbackX: edx * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK * 0.85,
                                knockbackY: edy * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK * 0.65,
                                hitstun: 1.1,
                                hitstop: CONFIG.hitstopUltimate !== undefined ? CONFIG.hitstopUltimate : 0.090,
                                forceKnockback: true,
                                shake: 18.0,
                                impactColor: pr.color,
                                impactX: extraCand.x,
                                impactY: extraCand.y
                            });
                            if (extraDealt >= 0) pr.resolved = true;
                            if (extraDealt > 0) registerComboHit(extraDealt, pr.owner, extraCand);
                        }
                    }
                    spawnMegaGenkiExplosion(pr.x, pr.y, pr.radius, pr.color, false);
                    if (pr.prismatico && typeof DA.spawnPrismaticParticles === "function") {
                        DA.spawnPrismaticParticles(pr.x, pr.y, 28);
                    }
                    if (typeof DA.playSfx === "function") DA.playSfx("area_explosion");
                } else if (pr.tipo === "esfera") {
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: pr.guardDamage || CONFIG.danoGuarda.especialToqueI,
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: pr.skillName || "Esfera de Energia",
                        penetracaoDefesa: pr.penetracaoDefesa || 0,
                        isComboCancel: Boolean(pr.isComboCancel),
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        extraTags: ["esfera"],
                        knockbackX: nx * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.95,
                        knockbackY: ny * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.50 - 70,
                        hitstun: 0.58,
                        hitstop: 0.08,
                        forceKnockback: false,
                        shake: 11.5,
                        impactColor: pr.color,
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    if (pr.raioExplosao > 0) {
                        for (const extraCand of enemyCandidates) {
                            if (!extraCand || extraCand === hitCandidate || extraCand.knockedOut || extraCand.invulnTimer > 0 || extraCand.estado === ESTADOS.AGARRADO) continue;
                            const distBlast = Math.hypot(extraCand.x - pr.x, (extraCand.y + extraCand.floatOffsetY) - pr.y);
                            if (distBlast <= pr.raioExplosao + extraCand.radius) {
                                const edx = (extraCand.x - pr.x) / (distBlast || 1);
                                const edy = ((extraCand.y - pr.y) / (distBlast || 1)) - 0.4;
                                const splashDealt = applyDamage(extraCand, pr.owner, {
                                    rawDamage: Math.round(pr.damage * 0.65),
                                    guardDamage: Math.round((pr.guardDamage || CONFIG.danoGuarda.especialToqueI) * 0.75),
                                    damageType: "energia",
                                    sourceKey: "i",
                                    actionName: pr.skillName || "Esfera de Energia",
                                    penetracaoDefesa: pr.penetracaoDefesa || 0,
                                    extraTags: ["esfera", "area"],
                                    knockbackX: edx * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.78,
                                    knockbackY: edy * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.45 - 60,
                                    hitstun: 0.48,
                                    hitstop: 0.06,
                                    forceKnockback: false,
                                    shake: 9.0,
                                    impactColor: pr.color,
                                    impactX: extraCand.x,
                                    impactY: extraCand.y
                                });
                                if (splashDealt >= 0) pr.resolved = true;
                                if (splashDealt > 0) registerComboHit(splashDealt, pr.owner, extraCand);
                            }
                        }
                    }
                    spawnShockwave(pr.x, pr.y, 14, Math.max(110, (pr.raioExplosao || 110) * 0.85), pr.color || "#ef4444", 0.28);
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                    if (typeof DA.playSfx === "function") DA.playSfx("area_explosion");
                } else if (pr.tipo === "cortante") {
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: pr.guardDamage || CONFIG.danoGuarda.especialToqueI,
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: pr.skillName || "Disco Destruidor",
                        penetracaoDefesa: pr.penetracaoDefesa !== undefined ? pr.penetracaoDefesa : 0.55,
                        isCortante: true,
                        isComboCancel: Boolean(pr.isComboCancel),
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        extraTags: ["cortante"],
                        knockbackX: nx * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.82,
                        knockbackY: ny * CONFIG.ESPECIAL_I.BEAM_KNOCKBACK * 0.45 - 60,
                        hitstun: 0.52,
                        hitstop: 0.068,
                        forceKnockback: false,
                        shake: 9.5,
                        impactColor: pr.color,
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                } else if (pr.tipo === "rajada_rapida") {
                    const isUltShot = Boolean(pr.isUltimateBarrage);
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: pr.guardDamage || 9,
                        damageType: "energia",
                        sourceKey: "i",
                        actionName: pr.skillName || "Rajada Rápida",
                        isUltimateHit: isUltShot,
                        isComboCancel: Boolean(pr.isComboCancel),
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        knockbackX: nx * CONFIG.KI_BLAST.KNOCKBACK * (isUltShot ? 1.15 : 0.85),
                        knockbackY: ny * CONFIG.KI_BLAST.KNOCKBACK * (isUltShot ? 0.65 : 0.5),
                        hitstun: CONFIG.KI_BLAST.HITSTUN * (isUltShot ? 1.15 : 0.85),
                        hitstop: CONFIG.KI_BLAST.HITSTOP * (isUltShot ? 1.1 : 0.8),
                        forceKnockback: false,
                        shake: isUltShot ? 7.0 : 4.5,
                        impactColor: pr.color,
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                    if (pr.prismatico && typeof DA.spawnPrismaticParticles === "function") {
                        DA.spawnPrismaticParticles(pr.x, pr.y, 10);
                    }
                } else if (pr.tipo === "hakai_orb") {
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: pr.guardDamage || 11,
                        penetracaoDefesa: pr.penetracaoDefesa !== undefined ? pr.penetracaoDefesa : 0.25,
                        damageType: "energia",
                        sourceKey: "k",
                        actionName: "Orbe Hakai",
                        isCommonKiBlast: true,
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        extraTags: (pr.isCurvaHumana && pr.hasCurved) ? ["hakai", "estiloRacial"] : ["hakai"],
                        knockbackX: nx * CONFIG.KI_BLAST.KNOCKBACK,
                        knockbackY: ny * CONFIG.KI_BLAST.KNOCKBACK * 0.6,
                        hitstun: CONFIG.KI_BLAST.HITSTUN,
                        hitstop: CONFIG.KI_BLAST.HITSTOP,
                        forceKnockback: false,
                        shake: 6.5,
                        impactColor: "#9333ea",
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    if (typeof DA.spawnHakaiParticles === "function") {
                        DA.spawnHakaiParticles(pr.x, pr.y, 10);
                    }
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                } else if (pr.tipo === "projetil_sombrio") {
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: pr.guardDamage || (CONFIG.danoGuarda.K + 3),
                        damageType: "energia",
                        sourceKey: "k",
                        actionName: "Projétil Sombrio",
                        isCommonKiBlast: true,
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        extraTags: (pr.isCurvaHumana && pr.hasCurved) ? ["estiloRacial"] : [],
                        knockbackX: nx * CONFIG.KI_BLAST.KNOCKBACK,
                        knockbackY: ny * CONFIG.KI_BLAST.KNOCKBACK * 0.6,
                        hitstun: CONFIG.KI_BLAST.HITSTUN,
                        hitstop: CONFIG.KI_BLAST.HITSTOP,
                        forceKnockback: false,
                        shake: 6.5,
                        impactColor: pr.color,
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                } else if (pr.tipo === "death_beam") {
                    const dbCfg = CONFIG.DEATH_BEAM_K || {};
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: pr.guardDamage || dbCfg.danoGuarda || 8,
                        damageType: "energia",
                        sourceKey: "k",
                        actionName: "Death Beam",
                        isCommonKiBlast: true,
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        knockbackX: nx * (dbCfg.knockback || 210),
                        knockbackY: ny * (dbCfg.knockback || 210) * 0.4,
                        hitstun: dbCfg.hitstun || 0.24,
                        hitstop: dbCfg.hitstop || 0.025,
                        forceKnockback: false,
                        shake: 5.0,
                        impactColor: pr.color,
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                } else {
                    const dealt = applyDamage(hitCandidate, pr.owner, {
                        rawDamage: pr.damage,
                        guardDamage: CONFIG.danoGuarda.K,
                        damageType: "energia",
                        sourceKey: "k",
                        actionName: "Rajada de Ki",
                        isCommonKiBlast: true,
                        isLongRangeMago: Boolean(pr.isLongRangeMago),
                        extraTags: (pr.isCurvaHumana && pr.hasCurved) ? ["estiloRacial"] : [],
                        knockbackX: nx * CONFIG.KI_BLAST.KNOCKBACK,
                        knockbackY: ny * CONFIG.KI_BLAST.KNOCKBACK * 0.6,
                        hitstun: CONFIG.KI_BLAST.HITSTUN,
                        hitstop: CONFIG.KI_BLAST.HITSTOP,
                        forceKnockback: false,
                        shake: 6.0,
                        impactColor: pr.color,
                        impactX: pr.x,
                        impactY: pr.y
                    });
                    if (dealt >= 0) pr.resolved = true;
                    if (dealt > 0) registerComboHit(dealt, pr.owner, hitCandidate);
                    spawnEnergyExplosion(pr.x, pr.y, pr.color, pr.coreColor);
                }

                if (!pr.resolved && pr.owner && pr.owner.stats) {
                    pr.owner.stats.golpesErrados += 1;
                }
                gameState.projectiles.splice(i, 1);
                continue;
            }

            const hitGround = pr.y + pr.radius * 0.65 >= CONFIG.ARENA.GROUND_Y;
            const hitWall = pr.x < 12 || pr.x > CONFIG.ARENA.WIDTH - 12 || pr.y < 12;
            if (hitGround || hitWall || pr.life <= 0) {
                const ex = pr.x;
                const ey = Math.min(pr.y, CONFIG.ARENA.GROUND_Y - 6);

                if (pr.tipo === "genki_dama") {
                    const aoeRadius = pr.raioExplosao > 0 ? pr.raioExplosao : lerp(169, CONFIG.ESPECIAL_I.GENKI_AOE_MAX_RADIUS, pr.chargeRatio);
                    spawnMegaGenkiExplosion(ex, ey, pr.radius, pr.color, hitGround);
                    if (pr.prismatico && typeof DA.spawnPrismaticParticles === "function") {
                        DA.spawnPrismaticParticles(ex, ey, 28);
                    }
                    if (typeof DA.playSfx === "function") DA.playSfx("area_explosion");
                    if (gameState.dragonBallMode) {
                        checkAttackHitDbContainers(ex, ey, aoeRadius, pr.owner, pr.skillName || "Ultimate");
                        if (gameState.dbRuleEra === "GT_CORROMPIDO" && Array.isArray(gameState.dragonBalls)) {
                            const ballR = getDragonBallPhysicsRadius();
                            for (const ball of gameState.dragonBalls) {
                                if (ball && ball.state === "FREE" && Math.hypot(ball.x - ex, ball.y - ey) <= aoeRadius + ballR) {
                                    purifyDragonBallIfCorrupted(ball, pr.owner);
                                }
                            }
                        }
                        if (typeof DA.applyShockwaveToDragonBalls === "function") {
                            const impI = (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.rebateImpulsoI) || 950;
                            DA.applyShockwaveToDragonBalls(ex, ey, aoeRadius, impI);
                        }
                    }

                    if (Array.isArray(gameState.arenaDrops) && gameState.arenaDrops.length > 0) {
                        const dropRadius = (CONFIG.DROPS && CONFIG.DROPS.raioColeta) || 30;
                        for (let dIdx = gameState.arenaDrops.length - 1; dIdx >= 0; dIdx--) {
                            const drop = gameState.arenaDrops[dIdx];
                            if (!drop || drop.phase !== "ACTIVE") continue;
                            if (Math.hypot(drop.x - ex, drop.y - ey) <= aoeRadius + dropRadius) {
                                damageArenaDrop(drop, 2, pr.owner, pr.skillName || "Ultimate");
                            }
                        }
                    }

                    for (const cand of enemyCandidates) {
                        if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                        const distToBlast = Math.hypot(cand.x - ex, (cand.y + cand.floatOffsetY) - ey);
                        if (distToBlast <= aoeRadius + cand.radius) {
                            const dirX = (cand.x - ex) / (distToBlast || 1);
                            const dirY = ((cand.y - ey) / (distToBlast || 1)) - 0.5;
                            const dealt = applyDamage(cand, pr.owner, {
                                rawDamage: pr.damage,
                                guardDamage: "MAX",
                                damageType: "energia",
                                sourceKey: "i",
                                actionName: pr.skillName || getUltimateSkill(pr.owner).nome,
                                isGenkiDama: true,
                                isLongRangeMago: Boolean(pr.isLongRangeMago),
                                knockbackX: dirX * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK * 0.85,
                                knockbackY: dirY * CONFIG.ESPECIAL_I.GENKI_KNOCKBACK * 0.65,
                                hitstun: 1.1,
                                hitstop: CONFIG.hitstopUltimate !== undefined ? CONFIG.hitstopUltimate : 0.090,
                                forceKnockback: true,
                                shake: 18.0,
                                impactColor: pr.color,
                                impactX: cand.x,
                                impactY: cand.y
                            });
                            if (dealt >= 0) pr.resolved = true;
                            if (dealt > 0) registerComboHit(dealt, pr.owner, cand);
                        }
                    }
                } else {
                    spawnEnergyExplosion(ex, ey, pr.color, pr.coreColor);
                }
                if (!pr.resolved && !pr.rebatido && pr.owner && pr.owner.stats) {
                    pr.owner.stats.golpesErrados += 1;
                }
                gameState.projectiles.splice(i, 1);
            }
        }
    }

    // --- TECLA L: TELEPORTE (+ JANELA PÓS-TELEPORTE 1.0s) / ESCAPE DE COMBO / DRAGON DASH ---
    function attemptComboBreaker(fighter, attackerArg = null) {
        if (!fighter || fighter.knockedOut || fighter.estado === ESTADOS.KO) return false;
        if ((fighter.hitstunTimer || 0) <= 0) return false;
        if (fighter.estado === ESTADOS.KNOCKBACK || fighter.estado === ESTADOS.AGARRADO ||
            fighter.estado === ESTADOS.ATORDOADO || fighter.estado === ESTADOS.CAINDO_ARREMESSO) {
            return false;
        }
        const minHits = CONFIG.comboBreakerMinHits !== undefined ? CONFIG.comboBreakerMinHits : 2;
        if ((fighter.comboHitsTaken || 0) < minHits) return false;
        if ((fighter.comboBreakerCd || 0) > 0) return false;

        const kiCost = CONFIG.comboBreakerKiCost !== undefined ? CONFIG.comboBreakerKiCost : 22;
        if ((fighter.ki || 0) < kiCost) {
            if (isFighterHumanControlled(fighter)) {
                triggerInsufficientKi(fighter, kiCost);
            }
            return false;
        }

        const cd = CONFIG.comboBreakerCooldown !== undefined ? CONFIG.comboBreakerCooldown : 4.5;
        const invuln = CONFIG.comboBreakerInvuln !== undefined ? CONFIG.comboBreakerInvuln : 0.35;

        fighter.ki = Math.max(0, fighter.ki - kiCost);
        fighter.comboBreakerCd = cd;
        if (fighter.stats) {
            fighter.stats.comboBreakers = (fighter.stats.comboBreakers || 0) + 1;
        }
        fighter.hitstunTimer = 0;
        fighter.comboHitsTaken = 0;
        fighter.estado = ESTADOS.LIVRE;
        fighter.attackTimer = 0;
        fighter.invulnTimer = Math.max(fighter.invulnTimer || 0, invuln);

        const fx = fighter.x;
        const fy = fighter.y + (fighter.floatOffsetY || 0);
        const enemies = (typeof getEnemiesOf === "function")
            ? getEnemiesOf(fighter)
            : (attackerArg ? [attackerArg] : (getOpponent(fighter) ? [getOpponent(fighter)] : []));
        let primaryAttacker = attackerArg;
        if (!primaryAttacker && fighter.lastAttackerSlotId) {
            primaryAttacker = enemies.find((e) => e && e.slotId === fighter.lastAttackerSlotId) || null;
        }
        if (!primaryAttacker) primaryAttacker = enemies[0] || getOpponent(fighter);

        const pushedSet = new Set();
        const pushTargets = [];
        if (primaryAttacker && !primaryAttacker.knockedOut && primaryAttacker.estado !== ESTADOS.KO) {
            pushTargets.push(primaryAttacker);
            pushedSet.add(primaryAttacker);
        }
        for (const opp of enemies) {
            if (!opp || pushedSet.has(opp) || opp.knockedOut || opp.estado === ESTADOS.KO) continue;
            if (Math.hypot(opp.x - fx, (opp.y + (opp.floatOffsetY || 0)) - fy) <= 185) {
                pushTargets.push(opp);
                pushedSet.add(opp);
            }
        }

        for (const opp of pushTargets) {
            const dx = opp.x - fighter.x;
            const dy = (opp.y + (opp.floatOffsetY || 0)) - fy;
            const d = Math.hypot(dx, dy);
            const nx = d > 1 ? (dx / d) : (fighter.facing || 1);
            const ny = d > 1 ? (dy / d) : -0.15;
            opp.x = clamp(opp.x + nx * 110, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
            opp.y = clamp(opp.y + ny * 45, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - (opp.radius || 34));
            opp.vx = nx * 420;
            opp.vy = ny * 220 - 40;
            if (opp.estado === ESTADOS.ATACANDO_J) {
                opp.estado = ESTADOS.LIVRE;
                opp.attackTimer = 0;
                opp.comboPasso = 0;
            }
        }

        spawnShockwave(fx, fy, 16, 155, "#38bdf8", 0.30);
        spawnShockwave(fx, fy, 10, 96, "#ffffff", 0.20);
        spawnImpactSparks(fx, fy, "#7dd3fc", 22);
        spawnFloatingText(fighter.x, fighter.y - 74, daT("combat.comboBreaker"), "#38bdf8", 16);
        addScreenShake(7.5, 0.16);
        if (typeof DA.playSfx === "function") DA.playSfx("vanish");
        if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("combo_breaker");
        logBattleEvent(
            getFighterLogLabel(fighter),
            getFighterLogLabel(primaryAttacker),
            "Escape de Combo",
            `Onda Repulsiva (-${kiCost} Ki, CD ${cd.toFixed(1)}s)`,
            0,
            0,
            ["teleporte"]
        );
        return true;
    }

    function attemptTeleport(fighter, target = null, dirInput = null) {
        if (!fighter || fighter.knockedOut) return false;
        if (fighter.estado === ESTADOS.HITSTUN || (fighter.hitstunTimer || 0) > 0) {
            return attemptComboBreaker(fighter, target);
        }
        if (isInPowerClash(fighter)) return false;
        // v16.2a: Perseguição Instantânea após arremesso
        if (tryDragonPursuit(fighter)) return true;
        // v16.2a: Contra-Teleporte em Cadeia (Z-Vanish Wars)
        let vanishCounterTarget = null;
        if (fighter.vanishWarWindowTimer > 0 && (fighter.vanishWarCount || 0) < CONFIG.vanishWarMaxExchanges) {
            const att = fighter.vanishWarAttacker;
            if (att && !att.knockedOut && att.estado !== ESTADOS.KO && !fighter.isSlamFalling &&
                fighter.estado !== ESTADOS.KNOCKBACK && fighter.estado !== ESTADOS.AGARRADO &&
                fighter.estado !== ESTADOS.CAINDO_ARREMESSO && fighter.estado !== ESTADOS.BEAM_CLASH &&
                fighter.estado !== ESTADOS.ATORDOADO && fighter.ki >= getTeleportCost(fighter)) {
                vanishCounterTarget = att;
            }
        }
        const isVanishCounter = Boolean(vanishCounterTarget);
        if (!isVanishCounter && fighter.teleportCooldown > 0) return false;
        if (fighter.estado === ESTADOS.KNOCKBACK || fighter.estado === ESTADOS.AGARRADO ||
            fighter.estado === ESTADOS.CAINDO_ARREMESSO || fighter.estado === ESTADOS.BEAM_CLASH ||
            fighter.isSlamFalling || fighter.estado === ESTADOS.ATORDOADO) return false;

        const resolvedTarget = vanishCounterTarget || target || getOpponent(fighter);
        const teleportCost = getTeleportCost(fighter);
        if (fighter.ki < teleportCost) {
            triggerInsufficientKi(fighter, teleportCost);
            return;
        }

        if (fighter.estado === ESTADOS.CARREGANDO_GENKI) {
            fighter.iChargeTime = 0;
            fighter.iChargeRatio = 0;
            fighter.iMaxAnnounced = false;
        }
        if (fighter.estado === ESTADOS.ATACANDO_K_ELASTICO) {
            clearElasticArm(fighter, true);
        }

        const oldX = fighter.x;
        const oldY = fighter.y + fighter.floatOffsetY;
        const estiloTp = getEstiloRacial(fighter);
        let zanzokenCloneObj = null;

        if (estiloTp.zanzokenDuracao > 0) {
            const zzDur = estiloTp.zanzokenDuracao;
            const zzId = `zz_${gameState.simFrame || 0}_${Math.random().toString(36).slice(2, 7)}`;
            if (!Array.isArray(gameState.zanzokenClones)) gameState.zanzokenClones = [];
            zanzokenCloneObj = {
                id: zzId,
                owner: fighter,
                x: oldX,
                y: oldY,
                facing: fighter.facing,
                tilt: fighter.tilt || 0,
                estado: fighter.estado,
                comboPasso: fighter.comboPasso || 0,
                raca: fighter.raca,
                escalaVisual: fighter.escalaVisual || 1.0,
                silhueta: fighter.silhueta || "padrao",
                estiloVisual: fighter.estiloVisual || (fighter.personagem ? fighter.personagem.id : fighter.raca.id),
                cabeloLongo: Boolean(fighter.cabeloLongo),
                marcaMajin: Boolean(fighter.marcaMajin),
                radius: fighter.radius || 34,
                life: zzDur,
                maxLife: zzDur
            };
            gameState.zanzokenClones.push(zanzokenCloneObj);
            fighter.zanzokenCloneId = zzId;
        }

        let perfectDodge = false;
        let brokeBeamLock = false;

        for (const pr of gameState.projectiles) {
            if (!pr.rebatido && pr.target === fighter) {
                const dx = oldX - pr.x;
                const dy = oldY - pr.y;
                const dist = Math.hypot(dx, dy);
                const dot = dx * pr.vx + dy * pr.vy;
                const dangerRange = CONFIG.KI.PERFECT_DODGE_PROJ_DIST + (pr.tipo === "genki_dama" ? pr.radius + 55 : 0);
                if (dist <= dangerRange && dot > 0) perfectDodge = true;

                if (zanzokenCloneObj && isHomingBaitType(pr.tipo) && dot > 0) {
                    pr.homingClone = zanzokenCloneObj;
                } else if (!pr.lockPerdido) {
                    pr.lockPerdido = true;
                    spawnShockwave(pr.x, pr.y, 12, pr.radius + 36, "#f8fafc", 0.2);
                }
            }
        }

        for (const bm of gameState.beams) {
            if (bm.target === fighter && !bm.lockPerdido) {
                bm.lockPerdido = true;
                brokeBeamLock = true;
                const endX = bm.x + Math.cos(bm.angle) * bm.currentLength;
                const endY = bm.y + Math.sin(bm.angle) * bm.currentLength;
                const distToBeam = pointToSegmentDist(oldX, oldY, bm.x, bm.y, endX, endY);
                if (distToBeam <= bm.halfWidth + fighter.radius + 95) {
                    perfectDodge = true;
                }
            }
        }

        if (resolvedTarget && (resolvedTarget.estado === ESTADOS.ATACANDO_J || resolvedTarget.estado === ESTADOS.ATACANDO_U_GIRO)) {
            if (Math.hypot(resolvedTarget.x - oldX, resolvedTarget.y - oldY) <= 145) perfectDodge = true;
        }

        if (resolvedTarget && resolvedTarget.estado === ESTADOS.ATACANDO_K_ELASTICO && resolvedTarget.elasticArm && resolvedTarget.elasticArm.phase === "ida") {
            const arm = resolvedTarget.elasticArm;
            const endX = arm.originX + arm.dirX * arm.maxLength;
            const endY = arm.originY + arm.dirY * arm.maxLength;
            const distToArm = pointToSegmentDist(oldX, oldY, arm.originX, arm.originY, endX, endY);
            if (distToArm <= fighter.radius + 68) {
                perfectDodge = true;
            }
        }

        fighter.ki = Math.max(0, fighter.ki - teleportCost);
        fighter.teleportCooldown = getTeleportCooldown(fighter);
        fighter.invulnTimer = CONFIG.KI.TELEPORT_IFRAMES;
        fighter.teleportVisualTimer = 0.16;
        fighter.postTeleportTimer = CONFIG.BONUS_TATICOS ? CONFIG.BONUS_TATICOS.posTeleporteDuracao : 1.0;
        fighter.humanoTpStrikeTimer = CONFIG.BONUS_TATICOS ? CONFIG.BONUS_TATICOS.posTeleporteDuracao : 1.0;
        if (fighter.raca && fighter.raca.id === "mutante_galactico") {
            fighter.mutanteTpStrikeTimer = CONFIG.BONUS_TATICOS ? CONFIG.BONUS_TATICOS.posTeleporteDuracao : 1.0;
        }
        if (getClasse(fighter).id === "duelista") {
            fighter.duelistaTpStrikeTimer = CONFIG.BONUS_TATICOS ? CONFIG.BONUS_TATICOS.posTeleporteDuracao : 1.0;
        }
        fighter.estado = ESTADOS.TELEPORTE;
        fighter.attackTimer = 0;

        spawnAfterimage(fighter, 0.38, perfectDodge ? "#fde047" : (estiloTp.teleporteSombrioVisual ? "#a855f7" : "#7dd3fc"));
        spawnShockwave(oldX, oldY, 12, 74, estiloTp.teleporteSombrioVisual ? "#7e22ce" : fighter.raca.corAura, 0.22);
        if (estiloTp.teleporteSombrioVisual) {
            if (fighter.estiloVisual === "super_janemba" && typeof DA.spawnJanembaCubes === "function") {
                DA.spawnJanembaCubes(oldX, oldY, 14);
            } else {
                for (let s = 0; s < 12; s++) {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = 40 + Math.random() * 140;
                    gameState.particles.push({
                        x: oldX + (Math.random() - 0.5) * 32,
                        y: oldY + (Math.random() - 0.5) * 44,
                        vx: Math.cos(ang) * spd,
                        vy: Math.sin(ang) * spd - 35,
                        size: 5 + Math.random() * 6,
                        life: 0.32 + Math.random() * 0.2,
                        maxLife: 0.52,
                        color: s % 2 === 0 ? "#581c87" : "#7e22ce"
                    });
                }
            }
        }

        const dir = resolveDirInput(fighter, dirInput);
        const distToEnemy = resolvedTarget ? Math.hypot(resolvedTarget.x - fighter.x, resolvedTarget.y - fighter.y) : 9999;
        let newX = fighter.x;
        let newY = fighter.y;

        if (resolvedTarget && (isVanishCounter || (distToEnemy <= CONFIG.KI.TELEPORT_BACKSTAB_RANGE && !dir.active))) {
            const behindDir = -resolvedTarget.facing;
            newX = resolvedTarget.x + behindDir * 92;
            newY = resolvedTarget.y;
            fighter.facing = resolvedTarget.x >= newX ? 1 : -1;
            if (isVanishCounter) {
                const nWar = (fighter.vanishWarCount || 0) + 1;
                fighter.vanishWarCount = nWar;
                resolvedTarget.vanishWarCount = nWar;
                fighter.vanishWarWindowTimer = 0;
                spawnFloatingText(fighter.x, fighter.y - 76, `CONTRA-TELEPORTE! (${nWar}/${CONFIG.vanishWarMaxExchanges})`, "#a5f3fc", 14);
            } else {
                fighter.vanishWarCount = 0;
                resolvedTarget.vanishWarCount = 0;
            }
            resolvedTarget.vanishWarWindowTimer = CONFIG.vanishWarWindow;
            resolvedTarget.vanishWarAttacker = fighter;
            resolvedTarget.vwAiDecided = false;
        } else if (dir.active) {
            newX = fighter.x + dir.x * CONFIG.KI.TELEPORT_DIST;
            newY = fighter.y + dir.y * CONFIG.KI.TELEPORT_DIST;
            if (dir.x !== 0) fighter.facing = dir.x > 0 ? 1 : -1;
        } else {
            newX = fighter.x + fighter.facing * CONFIG.KI.TELEPORT_DIST;
            newY = fighter.y;
        }

        fighter.x = clamp(newX, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
        fighter.y = clamp(newY, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - fighter.radius);
        fighter.vx *= 0.35;
        fighter.vy *= 0.35;

        spawnTeleportLines(oldX, oldY, fighter.x, fighter.y);
        spawnShockwave(fighter.x, fighter.y, 12, 68, estiloTp.teleporteSombrioVisual ? "#a855f7" : "#ffffff", 0.20);
        if (estiloTp.teleporteSombrioVisual) {
            if (fighter.estiloVisual === "super_janemba" && typeof DA.spawnJanembaCubes === "function") {
                DA.spawnJanembaCubes(fighter.x, fighter.y + fighter.floatOffsetY, 14);
            } else {
                spawnImpactSparks(fighter.x, fighter.y + fighter.floatOffsetY, "#9333ea", 16);
            }
        }
        addScreenShake(perfectDodge ? 8.5 : 5.0, 0.15);
        if (typeof DA.playSfx === "function") {
            DA.playSfx(zanzokenCloneObj ? "zanzoken" : "vanish");
        }
        if (fighter === gameState.player) {
            completeTrainingObjective("teleport_l");
        }

        if (perfectDodge) {
            if (fighter.stats) {
                fighter.stats.esquivasPerfeitas += 1;
            }
            const tpTags = zanzokenCloneObj ? ["esquivaPerfeita", "zanzoken"] : ["esquivaPerfeita"];
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                zanzokenCloneObj ? "Zanzoken" : "Teleporte",
                "Esquiva Perfeita (+25 DEF)",
                0,
                0,
                tpTags
            );
            fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + CONFIG.DEFESA.BONUS_ESQUIVA_PERFEITA);
            if (fighter.defesaExausta && fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                fighter.defesaExausta = false;
                spawnFloatingText(fighter.x, fighter.y - 92, "GUARDA RECUPERADA!", "#4ade80", 13);
            }
            gameState.hitstop = Math.max(gameState.hitstop, 0.055);
            spawnShockwave(fighter.x, fighter.y, 18, 125, "#fde047", 0.34);
            spawnImpactSparks(fighter.x, fighter.y, "#fde047", 18);
            spawnBanner("ESQUIVA PERFEITA! +25 DEF", "#fde047");
            spawnFloatingText(fighter.x, fighter.y - 68, "ESQUIVA PERFEITA! +25 DEF", "#4ade80", 15);
        } else if (brokeBeamLock) {
            spawnFloatingText(fighter.x, fighter.y - 64, "LOCK QUEBRADO!", "#7dd3fc", 14);
        }
    }

    // --- TECLA U: AGARRÃO AÉREO + GIRATÓRIO PESADO ---
    function handleKeyURelease(fighter, target, ctrl = input, slot = 1) {
        if (!fighter) return;
        const resolvedTarget = target || getOpponent(fighter);
        if (fighter.estado === ESTADOS.ATACANDO_U_CARGA) {
            releaseHeavySpinAttack(fighter, resolvedTarget, getDirectionalInput(slot));
            return;
        }
        if (!ctrl.uChargeActivated && ctrl.uHoldTime < CONFIG.HEAVY_U.HOLD_THRESHOLD) {
            if (isActionLocked(fighter) || fighter.estado === ESTADOS.ATACANDO_J || fighter.cooldownU > 0) return;
            const dist = resolvedTarget ? Math.hypot(resolvedTarget.x - fighter.x, resolvedTarget.y - fighter.y) : 9999;
            const grabReach = getGrabReach(fighter);
            if (dist <= grabReach) {
                attemptAerialGrab(fighter, resolvedTarget);
            } else {
                fighter.heavyChargeRatio = 0.15;
                releaseHeavySpinAttack(fighter, resolvedTarget, getDirectionalInput(slot), false);
            }
        }
    }

    function attemptAerialGrab(fighter, target = null) {
        if (!fighter || fighter.knockedOut || (fighter.grabStartupTimer || 0) > 0 || fighter.estado === ESTADOS.AGARRANDO) return;
        const uCost = getKiCost(fighter, CONFIG.HEAVY_U.COST);
        if (fighter.ki < uCost) {
            triggerInsufficientKi(fighter, uCost);
            return;
        }
        let resolvedTarget = target || getOpponent(fighter);
        if (resolvedTarget && fighter.team && resolvedTarget.team === fighter.team) {
            resolvedTarget = getOpponent(fighter);
        }
        if (resolvedTarget && tryPowerClashTrigger(fighter, resolvedTarget)) return;
        const startupDur = CONFIG.grabStartup !== undefined
            ? CONFIG.grabStartup
            : ((CONFIG.HEAVY_U && CONFIG.HEAVY_U.GRAB_STARTUP) || 0.11);
        fighter.grabStartupTimer = startupDur;
        fighter.grabStartupTarget = resolvedTarget || null;
        if (resolvedTarget) {
            fighter.facing = resolvedTarget.x >= fighter.x ? 1 : -1;
        }
        fighter.vx = fighter.facing * 95;
        fighter.vy *= 0.4;
        spawnShockwave(fighter.x + fighter.facing * 24, fighter.y + (fighter.floatOffsetY || 0), 8, 34, "#fbbf24", 0.12);
    }

    function executeAerialGrabCapture(fighter, target = null) {
        if (!fighter || fighter.knockedOut) return;
        let resolvedTarget = target || getOpponent(fighter);
        if (resolvedTarget && fighter.team && resolvedTarget.team === fighter.team) {
            resolvedTarget = getOpponent(fighter);
        }
        const grabReach = getGrabReach(fighter);
        const targetOutOfReach = !resolvedTarget || resolvedTarget.knockedOut || resolvedTarget.invulnTimer > 0 ||
            resolvedTarget.estado === ESTADOS.AGARRADO ||
            Math.hypot(resolvedTarget.x - fighter.x, (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0))) > grabReach;
        if (targetOutOfReach && typeof getEnemiesOf === "function") {
            let bestAlt = null;
            let bestAltDist = Infinity;
            for (const cand of getEnemiesOf(fighter)) {
                if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
                const d = Math.hypot(cand.x - fighter.x, (cand.y + (cand.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0)));
                if (d <= grabReach && d < bestAltDist) {
                    bestAltDist = d;
                    bestAlt = cand;
                }
            }
            if (bestAlt) resolvedTarget = bestAlt;
            else if (resolvedTarget && Math.hypot(resolvedTarget.x - fighter.x, (resolvedTarget.y + (resolvedTarget.floatOffsetY || 0)) - (fighter.y + (fighter.floatOffsetY || 0))) > grabReach) {
                resolvedTarget = null;
            }
        } else if (targetOutOfReach) {
            resolvedTarget = null;
        }
        const cfgU = typeof getPesadoUConfig === "function" ? getPesadoUConfig(fighter) : {
            grabName: "Agarrão Aéreo",
            spinName: "Giratório Pesado",
            visualType: "meteor_dive"
        };
        const grabName = cfgU.grabName || "Agarrão Aéreo";
        const grabNameUpper = grabName.toUpperCase();
        const missMult = cfgU.missRecoilMult || 1.0;

        const uCost = getKiCost(fighter, CONFIG.HEAVY_U.COST);
        if (fighter.ki < uCost) {
            triggerInsufficientKi(fighter, uCost);
            return;
        }
        if (!resolvedTarget || resolvedTarget.knockedOut || resolvedTarget.invulnTimer > 0 || resolvedTarget.estado === ESTADOS.AGARRADO) {
            fighter.ki = Math.max(0, fighter.ki - uCost);
            fighter.grabRecoilTimer = 0.2 * missMult;
            fighter.vx = fighter.facing * 120 * missMult;
            if (fighter.stats) {
                fighter.stats.golpesTentados += 1;
            }
            const hitBoxOnGrab = gameState.dragonBallMode
                ? checkAttackHitDbContainers(
                    fighter.x + fighter.facing * 45,
                    fighter.y + (fighter.floatOffsetY || 0),
                    grabReach,
                    fighter,
                    grabName
                )
                : false;
            if (!hitBoxOnGrab) {
                if (fighter.stats) fighter.stats.golpesErrados += 1;
                spawnFloatingText(fighter.x, fighter.y - 54, `${grabNameUpper} ERROU!`, "#cbd5e1", 12);
            }
            return;
        }

        if (resolvedTarget.barreiraTimer > 0) {
            const isCel = Boolean(resolvedTarget.barreiraCelestial);
            fighter.ki = Math.max(0, fighter.ki - uCost);
            fighter.grabRecoilTimer = CONFIG.HEAVY_U.GRAB_RECOIL_TIME * missMult;
            const pdx = fighter.x - resolvedTarget.x;
            const pdy = (fighter.y + fighter.floatOffsetY) - (resolvedTarget.y + resolvedTarget.floatOffsetY);
            const pdist = Math.hypot(pdx, pdy) || 1;
            fighter.vx = (pdx / pdist) * 440 * missMult;
            fighter.vy = ((pdy / pdist) * 320 - 50) * missMult;
            spawnShockwave(resolvedTarget.x, resolvedTarget.y + resolvedTarget.floatOffsetY, 24, 96, isCel ? "#7dd3fc" : "#22c55e", 0.22);
            spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, isCel ? "#bae6fd" : "#4ade80", 20);
            spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 68, isCel ? "BARREIRA CELESTIAL! ANULADO" : `BARREIRA! ${grabNameUpper} ANULADO`, isCel ? "#7dd3fc" : "#4ade80", 14);
            logBattleEvent(
                getFighterLogLabel(resolvedTarget),
                getFighterLogLabel(fighter),
                isCel ? "Barreira Celestial" : "Barreira de Energia",
                `Anulou ${grabName}`,
                0,
                0,
                isCel ? ["recursoO", "barreira", "anjo"] : ["recursoO", "barreira"]
            );
            return;
        }

        if (tryAngelAutoDodge(resolvedTarget, fighter, { isMelee: true, actionName: grabName })) {
            fighter.ki = Math.max(0, fighter.ki - uCost);
            fighter.grabRecoilTimer = CONFIG.HEAVY_U.GRAB_RECOIL_TIME * 0.75 * missMult;
            if (fighter.stats) {
                fighter.stats.golpesTentados += 1;
                fighter.stats.golpesErrados += 1;
            }
            return;
        }

        if (fighter.stats) {
            fighter.stats.golpesTentados += 1;
        }
        fighter.ki = Math.max(0, fighter.ki - uCost);
        fighter.facing = resolvedTarget.x >= fighter.x ? 1 : -1;
        if (fighter === gameState.player) {
            completeTrainingObjective("heavy_u");
        }

        const applyPesadoUGrabEffects = () => {
            if (cfgU.kiGainOnGrab > 0) {
                const prevKi = fighter.ki;
                fighter.ki = Math.min(fighter.kiMax, fighter.ki + cfgU.kiGainOnGrab);
                const gained = Math.round(fighter.ki - prevKi);
                if (gained > 0) {
                    spawnFloatingText(fighter.x, fighter.y - 76, `+${gained} KI DRENO`, "#22d3ee", 12);
                }
            }
            if (cfgU.hpDrainOnGrab > 0) {
                const drainedHp = Math.min(Math.max(0, (resolvedTarget.hp || 0) - 1), cfgU.hpDrainOnGrab);
                if (drainedHp > 0) {
                    resolvedTarget.hp = Math.max(1, resolvedTarget.hp - drainedHp);
                    const prevHp = fighter.hp;
                    fighter.hp = Math.min(fighter.hpMax, fighter.hp + drainedHp);
                    const healedHp = Math.round(fighter.hp - prevHp);
                    if (healedHp > 0) {
                        spawnFloatingText(fighter.x, fighter.y - 98, `+${healedHp} HP DRENO`, "#4ade80", 12);
                    }
                    if (typeof DA.playSfx === "function") DA.playSfx("energy_absorb");
                }
            }
            if (cfgU.applyCorruption) {
                if (!applyDemonCorruptionIfEligible(fighter, resolvedTarget, "u", 0)) {
                    resolvedTarget.corrupcaoTimer = Math.max(resolvedTarget.corrupcaoTimer || 0, 3.5);
                    resolvedTarget.corrupcaoRegenMult = resolvedTarget.corrupcaoRegenMult || 0.60;
                } else {
                    resolvedTarget.corrupcaoTimer = Math.max(resolvedTarget.corrupcaoTimer || 0, 3.5);
                }
            } else {
                applyDemonCorruptionIfEligible(fighter, resolvedTarget, "u", 0);
            }
            if (cfgU.applyHakaiErosion) {
                const hCfgG = (fighter.raca && fighter.raca.passivaConfig) || {};
                const hDurG = hCfgG.erosaoDuracao !== undefined ? hCfgG.erosaoDuracao : 2.5;
                const hMultG = hCfgG.erosaoDanoMult !== undefined ? hCfgG.erosaoDanoMult : 1.08;
                if (!applyHakaiErosionIfEligible(fighter, resolvedTarget, "u", 0)) {
                    resolvedTarget.erosaoHakaiTimer = Math.max(resolvedTarget.erosaoHakaiTimer || 0, hDurG);
                    resolvedTarget.erosaoHakaiMult = hMultG;
                } else {
                    resolvedTarget.erosaoHakaiTimer = Math.max(resolvedTarget.erosaoHakaiTimer || 0, hDurG);
                    resolvedTarget.erosaoHakaiMult = hMultG;
                }
            } else {
                applyHakaiErosionIfEligible(fighter, resolvedTarget, "u", 0);
            }
            if (cfgU.kiDrainOnGrab > 0) {
                if (!applyTsufurujinParasiteIfEligible(fighter, resolvedTarget, "u", 0, { drainAmt: cfgU.kiDrainOnGrab })) {
                    if (!(resolvedTarget.raca && resolvedTarget.raca.imuneDrenoKi)) {
                        resolvedTarget.ki = Math.max(0, resolvedTarget.ki - cfgU.kiDrainOnGrab);
                        spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 96, `-${cfgU.kiDrainOnGrab} KI`, "#ef4444", 12);
                    }
                }
            } else {
                applyTsufurujinParasiteIfEligible(fighter, resolvedTarget, "u", 0);
            }
            applyNegativeEnergyIfEligible(fighter, resolvedTarget, "u");
            if (cfgU.visualType === "janemba_cubes" && typeof DA.spawnJanembaCubes === "function") {
                DA.spawnJanembaCubes(resolvedTarget.x, resolvedTarget.y + (resolvedTarget.floatOffsetY || 0), 16);
            }
        };

        const cls = getClasse(fighter);
        const perfil = getPerfil(fighter);
        const targetCls = getClasse(resolvedTarget);
        const targetPerfil = getPerfil(resolvedTarget);
        const danoGuardaU = Math.round(
            CONFIG.danoGuarda.U *
            cls.danoGuardaU *
            getGuardDamageOffensiveMult(fighter) *
            targetCls.danoGuardaRecebido *
            (targetPerfil.danoGuardaRecebidoMult || 1.0) *
            getTacticalGuardMultiplier(resolvedTarget)
        );
        const tacticalBonus = computeTacticalDamageBonus(resolvedTarget, fighter, "fisico", { sourceKey: "u" });
        const offMult = getOffensiveModifierMult(fighter, "fisico", resolvedTarget);
        const isTargetColosso = Boolean(resolvedTarget.colosso);
        const baseGrabDmg = isTargetColosso ? CONFIG.HEAVY_U.GRAB_SLAM_DAMAGE : CONFIG.HEAVY_U.GRAB_CAPTURE_DAMAGE;
        const captureDmg = Math.max(1, Math.round(applyImperialDamageReduction(resolvedTarget, baseGrabDmg * cls.danoFisico * (perfil.uDanoMult || 1.0) * offMult * (1 + tacticalBonus.totalBonus))));
        let brokeGuardOnGrab = false;

        if (resolvedTarget.estado === ESTADOS.DEFENDENDO) {
            if (resolvedTarget.parryTimer > 0) {
                triggerPerfectParryNormal(resolvedTarget, fighter, danoGuardaU, true, captureDmg, grabName);
                fighter.grabRecoilTimer = CONFIG.HEAVY_U.GRAB_RECOIL_TIME * missMult;
                return;
            }

            const novaDefesa = resolvedTarget.defesa - danoGuardaU;

            if (novaDefesa >= 0) {
                resolvedTarget.defesa = novaDefesa;
                resolvedTarget.defesaDelayTimer = getDefesaDelay(resolvedTarget);
                const residualDmg = Math.max(1, Math.round(captureDmg * (1 - resolvedTarget.raca.reducaoDanoDefesa)));
                resolvedTarget.hp = Math.max(1, resolvedTarget.hp - residualDmg);
                resolvedTarget.hitFlashTimer = 0.14;
                consumeSituationalBuffs(fighter, tacticalBonus);
                applyPesadoUGrabEffects();
                applyDamagePassive(resolvedTarget, residualDmg);

                if (fighter.stats) {
                    const split = splitDamageWithTacticalBonus(residualDmg, tacticalBonus);
                    fighter.stats.golpesBloqueados += 1;
                    fighter.stats.danoTotal += residualDmg;
                    fighter.stats.danoPorFonte.u += split.baseDamage;
                    fighter.stats.danoPorFonte.bonusTatico += split.bonusDamage;
                }
                if (resolvedTarget.stats) {
                    resolvedTarget.stats.bloqueios += 1;
                    resolvedTarget.stats.danoRecebido += residualDmg;
                    resolvedTarget.stats.danoAbsorvidoGuarda += Math.max(0, captureDmg - residualDmg);
                }
                logBattleEvent(
                    getFighterLogLabel(fighter),
                    getFighterLogLabel(resolvedTarget),
                    grabName,
                    `Bloqueado (-${residualDmg} HP)`,
                    residualDmg,
                    danoGuardaU,
                    buildTacticalTags(tacticalBonus, ["bloqueio"])
                );

                fighter.grabRecoilTimer = CONFIG.HEAVY_U.GRAB_RECOIL_TIME * missMult;
                fighter.vx = -fighter.facing * 420 * missMult;
                fighter.vy = -65 * missMult;

                const shieldX = resolvedTarget.x + resolvedTarget.facing * 32;
                const shieldY = resolvedTarget.y + resolvedTarget.floatOffsetY;
                applyHitstop(CONFIG.hitstopHeavy !== undefined ? CONFIG.hitstopHeavy : 0.065);
                addScreenShake(8.0, 0.18);
                if (typeof DA.playSfx === "function") DA.playSfx("block");
                spawnShockwave(shieldX, shieldY, 12, 95, "#38bdf8", 0.24);
                spawnImpactSparks(shieldX, shieldY, "#7dd3fc", 22);
                spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 60, `ANULADO! -${danoGuardaU} DEF`, "#38bdf8", 14);
                spawnBanner(`ANULADO! -${danoGuardaU} DEF`, "#38bdf8");
                return;
            } else {
                brokeGuardOnGrab = true;
                triggerGuardBreakVisuals(resolvedTarget, false);
            }
        }

        cancelGenkiChargeIfInterrupted(resolvedTarget);
        clearElasticArm(resolvedTarget, true);
        clearHeavyUIfInterrupted(resolvedTarget, true, true);

        // Regra de Colosso: imune a ser agarrado/arremessado pelo U de perto (impacto pesado no lugar)
        if (isTargetColosso) {
            consumeSituationalBuffs(fighter, tacticalBonus);
            applyPesadoUGrabEffects();
            if (resolvedTarget.petrificadoTimer > 0) {
                resolvedTarget.petrificadoTimer = 0;
                spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, "#cbd5e1", 22);
                spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 84, "PETRIFICAÇÃO QUEBRADA!", "#e2e8f0", 14);
            }
            const hpResColGrab = applyHpDamageWithImperialSurvival(resolvedTarget, captureDmg, false, fighter);
            const actualColGrabDmg = hpResColGrab.actualDamage;
            resolvedTarget.hitFlashTimer = 0.20;
            resolvedTarget.attackTimer = 0;
            resolvedTarget.vx = fighter.facing * 180;
            resolvedTarget.vy = -40;
            if (brokeGuardOnGrab) {
                resolvedTarget.estado = ESTADOS.ATORDOADO;
                resolvedTarget.stunTimer = CONFIG.DEFESA.STUN_QUEBRA;
                resolvedTarget.hitstunTimer = 0;
                resolvedTarget.knockbackTimer = 0;
            } else {
                resolvedTarget.estado = ESTADOS.HITSTUN;
                resolvedTarget.hitstunTimer = 0.72;
                resolvedTarget.stunTimer = 0;
            }

            fighter.vx = -fighter.facing * 160;
            fighter.vy = -40;
            fighter.cooldownU = getCooldownU(fighter);

            if (fighter.stats) {
                const split = splitDamageWithTacticalBonus(actualColGrabDmg, tacticalBonus);
                fighter.stats.golpesAcertados += 1;
                fighter.stats.danoTotal += actualColGrabDmg;
                fighter.stats.danoPorFonte.u += split.baseDamage;
                fighter.stats.danoPorFonte.bonusTatico += split.bonusDamage;
            }
            if (resolvedTarget.stats) {
                resolvedTarget.stats.danoRecebido += actualColGrabDmg;
            }
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(resolvedTarget),
                grabName,
                brokeGuardOnGrab ? `Colosso Quebra de Guarda (-${actualColGrabDmg} HP)` : `Colosso Imune a Agarrão (-${actualColGrabDmg} HP)`,
                actualColGrabDmg,
                brokeGuardOnGrab ? danoGuardaU : 0,
                buildTacticalTags(tacticalBonus, brokeGuardOnGrab ? ["quebraGuarda"] : [])
            );
            applyDamagePassive(resolvedTarget, actualColGrabDmg);
            if (fighter.laminaOcultaU || cfgU.cutTailU) {
                if (typeof DA.playSfx === "function") DA.playSfx("sword_slash");
                const isTailCutCol = Boolean(
                    resolvedTarget.pontoFracoCortanteCostas &&
                    ((fighter.x - resolvedTarget.x) * resolvedTarget.facing < -10)
                );
                applyOozaruTailCutIfTriggered(resolvedTarget, fighter, isTailCutCol, actualColGrabDmg, resolvedTarget.x, resolvedTarget.y);
            }
            if (gameState.dragonBallMode && gameState.dbRuleEra === "CLASSICO" && resolvedTarget.hp > 0) {
                const defKeyCol = resolvedTarget.team === "B" ? "p2" : "p1";
                dropDragonBallsFromFighter(resolvedTarget, defKeyCol, 1, "Roubo (Agarrão)", { respectStealLock: true });
            }
            spawnTacticalBonusText(resolvedTarget, tacticalBonus);
            if (actualColGrabDmg > 0) registerComboHit(actualColGrabDmg, fighter, resolvedTarget);

            gameState.hitstop = Math.max(gameState.hitstop, CONFIG.hitstopHeavy !== undefined ? CONFIG.hitstopHeavy : 0.065);
            gameState.hitstopTimer = gameState.hitstop;
            addScreenShake(12.5, 0.24);
            playHeavyUSfx(cfgU, "grab");
            spawnShockwave(resolvedTarget.x, resolvedTarget.y, 16, 118, "#f97316", 0.28);
            spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, "#fbbf24", 24);
            if (actualColGrabDmg > 0) {
                spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 58, `-${actualColGrabDmg}`, "#f97316", 20);
            }
            spawnFloatingText(resolvedTarget.x, resolvedTarget.y - 96, `${grabNameUpper} (COLOSSO)!`, "#fde047", 13);

            if (resolvedTarget.hp <= 0) {
                handleFighterKO(resolvedTarget);
            }
            return;
        }

        fighter.estado = ESTADOS.AGARRANDO;
        fighter.grabPhase = 1;
        fighter.grabTimer = CONFIG.HEAVY_U.GRAB_CAPTURE_TIME;
        fighter.grabAngle = 0;
        fighter.grabTarget = resolvedTarget;
        fighter.grabVisualType = cfgU.visualType || "meteor_dive";

        const estiloGrab = getEstiloRacial(fighter);
        const isRangedGrab = Boolean(cfgU.rangedGrab !== false && (cfgU.rangedGrab || (estiloGrab.alcanceAgarraoMult && estiloGrab.alcanceAgarraoMult > 1.0)));
        if (isRangedGrab) {
            fighter.namekGrabArmTimer = CONFIG.HEAVY_U.GRAB_CAPTURE_TIME;
            fighter.namekGrabStartX = fighter.x;
            fighter.namekGrabStartY = fighter.y + fighter.floatOffsetY;
            fighter.namekGrabEndX = resolvedTarget.x;
            fighter.namekGrabEndY = resolvedTarget.y + resolvedTarget.floatOffsetY;
        } else {
            fighter.namekGrabArmTimer = 0;
            fighter.x = clamp(resolvedTarget.x - fighter.facing * 42, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
            fighter.y = resolvedTarget.y;
        }
        fighter.vx = 0;
        fighter.vy = 0;

        resolvedTarget.estado = ESTADOS.AGARRADO;
        resolvedTarget.vx = 0;
        resolvedTarget.vy = 0;
        resolvedTarget.attackTimer = 0;
        resolvedTarget.stunTimer = 0;
        resolvedTarget.hitFlashTimer = 0.15;

        resolvedTarget.hp = Math.max(1, resolvedTarget.hp - captureDmg);
        resolvedTarget.petrificadoTimer = 0;
        resolvedTarget.cegadoTimer = 0;
        consumeSituationalBuffs(fighter, tacticalBonus);
        applyPesadoUGrabEffects();
        applyDamagePassive(resolvedTarget, captureDmg);
        if (gameState.dragonBallMode && gameState.dbRuleEra === "CLASSICO" && resolvedTarget.hp > 0) {
            const defKeyGrab = resolvedTarget.team === "B" ? "p2" : "p1";
            dropDragonBallsFromFighter(resolvedTarget, defKeyGrab, 1, "Roubo (Agarrão)", { respectStealLock: true });
        }
        if (fighter.stats) {
            const split = splitDamageWithTacticalBonus(captureDmg, tacticalBonus);
            fighter.stats.golpesAcertados += 1;
            fighter.stats.danoTotal += captureDmg;
            fighter.stats.danoPorFonte.u += split.baseDamage;
            fighter.stats.danoPorFonte.bonusTatico += split.bonusDamage;
        }
        if (resolvedTarget.stats) {
            resolvedTarget.stats.danoRecebido += captureDmg;
        }
        const grabBaseTags = brokeGuardOnGrab ? ["quebraGuarda"] : [];
        if (isRangedGrab || cfgU.visualType) grabBaseTags.push("estiloRacial");
        logBattleEvent(
            getFighterLogLabel(fighter),
            getFighterLogLabel(resolvedTarget),
            grabName,
            brokeGuardOnGrab ? `Quebra de Guarda (-${captureDmg} HP)` : `Captura (-${captureDmg} HP)`,
            captureDmg,
            brokeGuardOnGrab ? danoGuardaU : 0,
            buildTacticalTags(tacticalBonus, grabBaseTags)
        );
        spawnTacticalBonusText(resolvedTarget, tacticalBonus);
        registerComboHit(captureDmg, fighter, resolvedTarget);

        applyHitstop(CONFIG.hitstopHeavy !== undefined ? CONFIG.hitstopHeavy : 0.065);
        addScreenShake(7.5, 0.16);
        playHeavyUSfx(cfgU, "grab");
        const grabColMap = {
            telekinetic_hold: "#fde047",
            mystic_palm: "#4ade80",
            hakai_rush: "#a855f7",
            abyssal_slash: "#9333ea",
            janemba_cubes: "#e879f9",
            staff_pulse: "#bae6fd",
            kinetic_bash: "#22d3ee",
            elite_squad: "#a855f7",
            dark_dragon: "#7e22ce",
            vengeful_charge: "#ef4444",
            power_pole: "#ef4444"
        };
        const grabCol = grabColMap[cfgU.visualType] || "#fbbf24";
        spawnShockwave(resolvedTarget.x, resolvedTarget.y, 12, 82, grabCol, 0.24);
        spawnImpactSparks(resolvedTarget.x, resolvedTarget.y, grabCol, 16);
        spawnFloatingText(fighter.x, fighter.y - 68, `${grabNameUpper}!`, grabCol, 13);
        spawnBanner(`${grabNameUpper}!`, grabCol);
    }

    function updateGrabSequence(fighter, dt) {
        if (!fighter) return;
        if ((fighter.grabStartupTimer || 0) > 0) {
            if (fighter.knockedOut || fighter.estado === ESTADOS.KO || fighter.estado === ESTADOS.HITSTUN ||
                fighter.estado === ESTADOS.KNOCKBACK || fighter.estado === ESTADOS.ATORDOADO || fighter.estado === ESTADOS.AGARRADO) {
                fighter.grabStartupTimer = 0;
                fighter.grabStartupTarget = null;
                return;
            }
            fighter.grabStartupTimer -= dt;
            if (fighter.grabStartupTimer <= 0) {
                fighter.grabStartupTimer = 0;
                const pendingTarget = fighter.grabStartupTarget;
                fighter.grabStartupTarget = null;
                executeAerialGrabCapture(fighter, pendingTarget);
            }
            return;
        }
        if (fighter.grabRecoilTimer > 0) {
            fighter.grabRecoilTimer -= dt;
            if (fighter.grabRecoilTimer <= 0) {
                fighter.grabRecoilTimer = 0;
                fighter.cooldownU = getCooldownU(fighter);
            }
            return;
        }

        if (fighter.estado !== ESTADOS.AGARRANDO || !fighter.grabTarget) return;

        const target = fighter.grabTarget;
        fighter.grabTimer -= dt;

        if (fighter.grabPhase === 1) {
            if ((fighter.namekGrabArmTimer || 0) > 0) {
                const totalT = CONFIG.HEAVY_U.GRAB_CAPTURE_TIME || 0.20;
                const progress = 1 - clamp(fighter.grabTimer / totalT, 0, 1);
                const pullT = clamp((progress - 0.35) / 0.65, 0, 1);
                target.x = lerp(fighter.namekGrabEndX, fighter.x + fighter.facing * 40, pullT);
                target.y = lerp(fighter.namekGrabEndY, fighter.y - 6, pullT);
            } else {
                target.x = fighter.x + fighter.facing * 40;
                target.y = fighter.y - 6;
            }
            target.facing = -fighter.facing;
            target.spinAngle = 0;

            if (fighter.grabTimer <= 0) {
                fighter.namekGrabArmTimer = 0;
                target.x = fighter.x + fighter.facing * 40;
                target.y = fighter.y - 6;
                fighter.grabPhase = 2;
                fighter.grabTimer = CONFIG.HEAVY_U.GRAB_SPIN_TIME;
                if (fighter.y > CONFIG.ARENA.GROUND_Y - 260) fighter.vy = -520;
            }
        } else if (fighter.grabPhase === 2) {
            fighter.grabAngle += fighter.facing * 24 * dt;
            const orbitR = 54;
            target.x = fighter.x + Math.cos(fighter.grabAngle) * orbitR;
            target.y = fighter.y + Math.sin(fighter.grabAngle) * (orbitR * 0.72);
            target.spinAngle = fighter.grabAngle + Math.PI * 0.5;

            if (Math.random() < 0.75) {
                gameState.particles.push({
                    x: target.x, y: target.y,
                    vx: (Math.random() - 0.5) * 80,
                    vy: (Math.random() - 0.5) * 80,
                    size: 3 + Math.random() * 4,
                    life: 0.2, maxLife: 0.2,
                    color: "#fbbf24"
                });
            }

            if (fighter.grabTimer <= 0) {
                // Usa launchFighterToGround (CAINDO_ARREMESSO com dano por altura e Air Recovery)
                launchFighterToGround(target, fighter);
                startDragonPursuit(fighter, target);

                fighter.vx = -fighter.facing * 180;
                fighter.vy = -220;
                fighter.estado = ESTADOS.LIVRE;
                fighter.grabPhase = 0;
                fighter.grabTarget = null;
                fighter.grabVisualType = null;
                fighter.cooldownU = getCooldownU(fighter);
            }
        }
    }

    function releaseHeavySpinAttack(fighter, target = null, dirInput = null, isComboCancel = false) {
        if (!fighter || fighter.knockedOut) return;
        const resolvedTarget = target || getOpponent(fighter);
        const cfgU = typeof getPesadoUConfig === "function" ? getPesadoUConfig(fighter) : {
            spinName: "Giratório Pesado",
            visualType: "meteor_dive"
        };
        const uCost = getKiCost(fighter, CONFIG.HEAVY_U.COST);
        if (fighter.ki < uCost) {
            fighter.estado = ESTADOS.LIVRE;
            fighter.heavyChargeTime = 0;
            fighter.heavyMaxAnnounced = false;
            fighter.heavyComboCancel = false;
            triggerInsufficientKi(fighter, uCost);
            return;
        }

        if (resolvedTarget && tryPowerClashTrigger(fighter, resolvedTarget)) return;
        fighter.ki = Math.max(0, fighter.ki - uCost);
        if (fighter === gameState.player) {
            completeTrainingObjective("heavy_u");
        }
        fighter.estado = ESTADOS.ATACANDO_U_GIRO;
        fighter.heavyAttackTimer = CONFIG.HEAVY_U.SPIN_DURATION;
        fighter.heavyAttackHitDone = false;
        fighter.heavyHitIds = new Set();
        fighter.heavyHitContainers = new Set();
        fighter.heavySpinPending = true;
        fighter.heavyComboCancel = Boolean(isComboCancel);
        fighter.activeHeavyUVisual = cfgU.visualType || "meteor_dive";
        if (cfgU.noSpinBody) fighter.spinAngle = 0;
        if (fighter.stats) fighter.stats.golpesTentados += 1;
        fighter.heavyChargeTime = 0;
        fighter.heavyMaxAnnounced = false;

        const dir = resolveDirInput(fighter, dirInput);
        let dx = dir.x;
        let dy = dir.y;
        if (!dir.active && resolvedTarget) {
            const tx = resolvedTarget.x - fighter.x;
            const ty = resolvedTarget.y - fighter.y;
            const d = Math.hypot(tx, ty) || 1;
            dx = tx / d;
            dy = ty / d;
        } else if (!dir.active) {
            dx = fighter.facing;
            dy = 0;
        }

        fighter.heavyDirX = dx;
        fighter.heavyDirY = dy;
        if (Math.abs(dx) > 0.05) fighter.facing = dx > 0 ? 1 : -1;

        const ratio = fighter.heavyChargeRatio || 0;
        const speedScale = (0.82 + ratio * 0.45) * getEffectiveVelMult(fighter);
        fighter.vx = dx * CONFIG.HEAVY_U.SPIN_DASH_SPEED * speedScale;
        fighter.vy = dy * CONFIG.HEAVY_U.SPIN_DASH_SPEED * speedScale;

        const estiloSpin = getEstiloRacial(fighter);
        const spinScaleU = (estiloSpin.corteSombrioArcoMult || 1.0) * (estiloSpin.ondaEspiritualU ? 1.15 : 1.0);
        const waveColMap = {
            meteor_dive: "#f97316",
            mystic_palm: "#4ade80",
            majin_ball: "#ec4899",
            imperial_pierce: "#a855f7",
            kinetic_bash: "#22d3ee",
            elite_squad: "#a855f7",
            dark_dragon: "#7e22ce",
            dragon_palm: "#fde047",
            abyssal_slash: "#9333ea",
            telekinetic_hold: "#facc15",
            hakai_rush: "#c026d3",
            staff_pulse: "#bae6fd",
            vengeful_charge: "#dc2626",
            power_pole: "#ef4444",
            colossus_slam: "#f59e0b",
            janemba_cubes: "#be123c",
            brutal_ram: "#22c55e"
        };
        const spinWaveCol = waveColMap[cfgU.visualType] || (estiloSpin.ondaEspiritualU ? "#38bdf8" : "#f97316");
        spawnShockwave(fighter.x, fighter.y, 16, 105 * spinScaleU, spinWaveCol, 0.25);
        spawnFloatingText(fighter.x, fighter.y - 72, `${(cfgU.spinName || "Giratório Pesado").toUpperCase()}!`, spinWaveCol, 13);
        if (cfgU.visualType === "janemba_cubes" && typeof DA.spawnJanembaCubes === "function") {
            DA.spawnJanembaCubes(fighter.x, fighter.y + (fighter.floatOffsetY || 0), 12);
        } else if (cfgU.visualType === "hakai_rush" && typeof DA.spawnHakaiParticles === "function") {
            DA.spawnHakaiParticles(fighter.x, fighter.y + (fighter.floatOffsetY || 0), 12);
        }
        addScreenShake(cfgU.visualType === "colossus_slam" ? 9.0 : 6.5, 0.14);
        playHeavyUSfx(cfgU, "spin");
    }

    function updateHeavySpinAttack(fighter, target, dt) {
        if (!fighter || fighter.estado !== ESTADOS.ATACANDO_U_GIRO) return;
        const resolvedTarget = target || getOpponent(fighter);
        const cfgU = typeof getPesadoUConfig === "function" ? getPesadoUConfig(fighter) : {
            spinName: "Giratório Pesado",
            visualType: "meteor_dive"
        };

        fighter.heavyAttackTimer -= dt;
        const estiloSpin = getEstiloRacial(fighter);
        const isDarkSpin = Boolean(estiloSpin.corteSombrioArcoMult || cfgU.visualType === "abyssal_slash" || cfgU.visualType === "janemba_cubes");
        const isOndaEspiritual = Boolean(estiloSpin.ondaEspiritualU);

        if (Math.random() < 0.85) {
            const ang = Math.random() * Math.PI * 2;
            const partCol = cfgU.visualType === "hakai_rush"
                ? (Math.random() < 0.5 ? "#581c87" : "#d946ef")
                : (cfgU.visualType === "telekinetic_hold"
                    ? (Math.random() < 0.5 ? "#fde047" : "#fef9c3")
                    : (cfgU.visualType === "staff_pulse"
                        ? (Math.random() < 0.5 ? "#e2e8f0" : "#7dd3fc")
                        : (cfgU.visualType === "majin_ball"
                            ? (Math.random() < 0.5 ? "#f472b6" : "#ec4899")
                            : (isDarkSpin
                                ? (Math.random() < 0.45 ? "#be123c" : "#a855f7")
                                : (isOndaEspiritual
                                    ? (Math.random() < 0.45 ? "#38bdf8" : "#fde047")
                                    : (Math.random() < 0.45 ? "#fde047" : "#ef4444"))))));
            gameState.particles.push({
                shape: cfgU.visualType === "janemba_cubes" || (cfgU.visualType === "hakai_rush" && Math.random() < 0.5) ? "cube" : undefined,
                x: fighter.x + Math.cos(ang) * 34,
                y: fighter.y + Math.sin(ang) * 34,
                vx: -fighter.vx * 0.15 + (Math.random() - 0.5) * 90,
                vy: -fighter.vy * 0.15 + (Math.random() - 0.5) * 90,
                size: 3.5 + Math.random() * 4.5,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 12,
                life: 0.24, maxLife: 0.24,
                color: partCol
            });
        }

        if (!fighter.heavyHitIds) fighter.heavyHitIds = new Set();
        if (!fighter.heavyHitContainers) fighter.heavyHitContainers = new Set();
        const spinTargets = (typeof getEnemiesOf === "function")
            ? getEnemiesOf(fighter)
            : (resolvedTarget ? [resolvedTarget] : []);
        const spinReach = CONFIG.HEAVY_U.SPIN_HIT_RADIUS * Math.max(fighter.escalaFisica || 1.0, fighter.formaAlcanceMult || 1.0) * (estiloSpin.corteSombrioArcoMult || 1.0) * (isOndaEspiritual ? 1.15 : 1.0);
        if (gameState.dragonBallMode) {
            if (checkAttackHitDbContainers(fighter.x, fighter.y + (fighter.floatOffsetY || 0), spinReach, fighter, cfgU.spinName || "Giratório Pesado", fighter.heavyHitContainers)) {
                fighter.heavySpinPending = false;
                fighter.heavyAttackHitDone = true;
            }
        }
        for (const cand of spinTargets) {
            if (!cand || cand.knockedOut || cand.invulnTimer > 0 || cand.estado === ESTADOS.AGARRADO) continue;
            const candKey = cand.slotId || cand;
            if (fighter.heavyHitIds.has(candKey)) continue;
            const dist = Math.hypot(cand.x - fighter.x, (cand.y + cand.floatOffsetY) - fighter.y);
            if (dist <= spinReach + cand.radius) {
                fighter.heavyHitIds.add(candKey);
                fighter.heavyAttackHitDone = true;

                const cls = getClasse(fighter);
                const perfil = getPerfil(fighter);
                const chargeBonus = Math.round(CONFIG.HEAVY_U.SPIN_MAX_BONUS_DAMAGE * (fighter.heavyChargeRatio || 0));
                const totalDmg = (CONFIG.HEAVY_U.SPIN_BASE_DAMAGE + chargeBonus) * cls.danoFisico * (perfil.uDanoMult || 1.0);
                const guardDmgU = Math.round(CONFIG.danoGuarda.U * cls.danoGuardaU * getGuardDamageOffensiveMult(fighter));
                const pushExtra = cfgU.postHitPushDist ? cfgU.postHitPushDist * 0.85 : 0;
                const kbPower = CONFIG.HEAVY_U.SPIN_KNOCKBACK * (0.85 + (fighter.heavyChargeRatio || 0) * 0.45) + pushExtra;

                const dealt = applyDamage(cand, fighter, {
                    rawDamage: totalDmg,
                    guardDamage: guardDmgU,
                    damageType: "fisico",
                    sourceKey: "u",
                    actionName: cfgU.spinName || (isDarkSpin ? "Giratório Sombrio" : "Giratório Pesado"),
                    isMelee: true,
                    isCortante: Boolean(fighter.laminaOcultaU || cfgU.cutTailU),
                    isComboCancel: Boolean(fighter.heavyComboCancel),
                    extraTags: ["estiloRacial"],
                    knockbackX: fighter.heavyDirX * kbPower,
                    knockbackY: fighter.heavyDirY * kbPower * 0.5 - 150,
                    hitstun: 1.05,
                    hitstop: CONFIG.hitstopHeavy !== undefined ? CONFIG.hitstopHeavy : 0.065,
                    forceKnockback: true,
                    shake: cfgU.visualType === "colossus_slam" ? 19.0 : 15.5,
                    impactColor: isDarkSpin || cfgU.visualType === "hakai_rush" ? "#a855f7" : "#ef4444",
                    impactX: (fighter.x + cand.x) * 0.5,
                    impactY: (fighter.y + cand.y) * 0.5,
                    isHeavyU: true
                });
                if (dealt >= 0) {
                    fighter.heavySpinPending = false;
                    if ((fighter.laminaOcultaU || cfgU.cutTailU) && typeof DA.playSfx === "function") {
                        DA.playSfx("sword_slash");
                    }
                }
                if (dealt > 0) {
                    if (cfgU.postHitPushDist > 0 && !cand.knockedOut) {
                        cand.vx += fighter.heavyDirX * cfgU.postHitPushDist * 0.65;
                    }
                    if (cfgU.applyHakaiErosion) {
                        const hCfgU = (fighter.raca && fighter.raca.passivaConfig) || {};
                        const hDur = hCfgU.erosaoDuracao !== undefined ? hCfgU.erosaoDuracao : 2.5;
                        const hMult = hCfgU.erosaoDanoMult !== undefined ? hCfgU.erosaoDanoMult : 1.08;
                        cand.erosaoHakaiTimer = Math.max(cand.erosaoHakaiTimer || 0, hDur);
                        cand.erosaoHakaiMult = hMult;
                    }
                    if (cfgU.applyCorruption) {
                        cand.corrupcaoTimer = Math.max(cand.corrupcaoTimer || 0, 3.5);
                        cand.corrupcaoRegenMult = cand.corrupcaoRegenMult || 0.60;
                    }
                    if (cfgU.visualType === "colossus_slam" && cand.y >= CONFIG.ARENA.GROUND_Y - 180) {
                        spawnCrater(cand.x, 1.35, CONFIG.HEAVY_U.CRATER_DURATION);
                    }
                    registerComboHit(dealt, fighter, cand);
                }
            }
        }

        if (fighter.heavyAttackTimer <= 0) {
            if (fighter.heavySpinPending) {
                if (fighter.stats) fighter.stats.golpesErrados += 1;
                const missMult = cfgU.missRecoilMult || 1.0;
                if (missMult < 1.0) {
                    fighter.vx *= missMult;
                    fighter.vy *= missMult;
                }
            }
            fighter.heavySpinPending = false;
            fighter.heavyComboCancel = false;
            fighter.activeHeavyUVisual = null;
            fighter.estado = ESTADOS.LIVRE;
            fighter.heavyChargeRatio = 0;
            fighter.cooldownU = getCooldownU(fighter);
        }
    }

    // --- PARRY PERFEITO ---
    function triggerPerfectParryNormal(defender, attacker, rawGuardDamage, isMelee, absorbedDamage = 0, actionName = "Ataque", isEnergyKI = false) {
        const cls = getClasse(defender);
        const estiloDef = getEstiloRacial(defender);
        const kiBonus = cls.parryKi;
        const defBonus = cls.parryDef;
        const isKineticParry = Boolean(isEnergyKI && estiloDef.barreiraCineticaParry);
        const extraKi = isKineticParry ? (estiloDef.parryEnergiaKiBonus || 10) : 0;
        const extraDef = isKineticParry ? (estiloDef.parryEnergiaDefBonus || 8) : 0;

        const reducedGuardCost = rawGuardDamage * 0.25;
        defender.defesa = clamp(defender.defesa - reducedGuardCost + defBonus + extraDef, 1, defender.defesaMax);
        defender.defesaDelayTimer = getDefesaDelay(defender) * 0.5;
        defender.ki = Math.min(defender.kiMax, defender.ki + kiBonus + extraKi);
        defender.parryTimer = 0;
        defender.parrySuccessFlash = 0.35;
        defender.humanoParryStrikeTimer = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.posParryTaticoDuracao) || 2.5;
        if (cls.id === "tatico") {
            defender.taticoParryBuffTimer = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.posParryTaticoDuracao) || 2.5;
        }
        if (defender.stats) {
            defender.stats.parries += 1;
            defender.stats.danoAbsorvidoGuarda += Math.max(0, Math.round(absorbedDamage));
        }
        if (defender === gameState.player) {
            completeTrainingObjective("perfect_parry");
            completeTrainingObjective("guard_hold");
        }
        const parryLogTags = isKineticParry ? ["parry", "estiloRacial"] : ["parry"];
        logBattleEvent(
            getFighterLogLabel(defender),
            getFighterLogLabel(attacker),
            actionName ? `Parry Perfeito (${actionName})` : "Parry Perfeito",
            isKineticParry ? `Golpe Aparado (+${extraKi} Ki, +${extraDef} DEF)` : "Golpe Aparado",
            0,
            Math.round(reducedGuardCost),
            parryLogTags
        );

        if (isMelee && attacker) {
            const pushDir = attacker.x >= defender.x ? 1 : -1;
            attacker.vx = pushDir * 360;
            attacker.vy = -50;
            if (attacker.estado === ESTADOS.ATACANDO_U_GIRO || attacker.estado === ESTADOS.ATACANDO_U_CARGA) {
                clearHeavyUIfInterrupted(attacker, true, false);
                attacker.estado = ESTADOS.HITSTUN;
                attacker.hitstunTimer = Math.max(attacker.hitstunTimer || 0, 0.28);
                attacker.attackTimer = 0;
            }
        }

        const shieldX = defender.x + defender.facing * 32;
        const shieldY = defender.y + defender.floatOffsetY;

        applyHitstop(CONFIG.hitstopHeavy !== undefined ? CONFIG.hitstopHeavy : 0.065);
        addScreenShake(7.5, 0.18);
        if (typeof DA.playSfx === "function") {
            DA.playSfx(isKineticParry ? "absorcao_androide" : "parry");
        }
        spawnShockwave(shieldX, shieldY, 14, 130, isKineticParry ? "#22d3ee" : "#fde047", 0.3);
        spawnShockwave(shieldX, shieldY, 8, 82, "#ffffff", 0.22);
        spawnImpactSparks(shieldX, shieldY, isKineticParry ? "#22d3ee" : "#fde047", 24);
        spawnBanner(daT("combat.perfectParry"), "#fde047");
        const bonusTxt = defBonus > 0
            ? `PARRY! +${kiBonus} KI +${defBonus} DEF${cls.id === "tatico" ? " (+25% PRÓX.)" : ""}`
            : `PARRY! +${kiBonus} KI`;
        spawnFloatingText(defender.x, defender.y - 68, bonusTxt, "#fde047", 15);
        if (isKineticParry) {
            spawnFloatingText(defender.x, defender.y - 92, `ABSORÇÃO +${extraKi} KI / +${extraDef} DEF`, "#22d3ee", 14);
        }
    }

    function triggerEmergencyParryGenki(defender, attacker, rawDamage, knockbackX, knockbackY, actionName = "Esfera Ultimate", tacticalBonus = null, extraTags = []) {
        const dmgRatio = CONFIG.ESPECIAL_I.parryEmergenciaDanoRatio !== undefined
            ? CONFIG.ESPECIAL_I.parryEmergenciaDanoRatio
            : 0.20;
        const reducedDmg = Math.max(1, Math.round(rawDamage * dmgRatio));
        const reductionPct = Math.round((1 - dmgRatio) * 100);
        const kbMult = getKnockbackRecebidoMult(defender);

        const prevHpParry = defender.hp;
        const barSizeParry = defender.hpBarSize || defender.hpMax || 100;
        const prevBarsParry = Math.ceil(prevHpParry / barSizeParry);
        defender.hp = Math.max(1, defender.hp - reducedDmg);
        if (gameState.dragonBallMode && defender.hp > 0 && barSizeParry > 0) {
            const newBarsParry = Math.ceil(defender.hp / barSizeParry);
            if (newBarsParry < prevBarsParry) {
                const defKeyParry = defender.team === "B" ? "p2" : "p1";
                dropDragonBallsFromFighter(defender, defKeyParry, (prevBarsParry - newBarsParry) * 2, "Parry de Emergência");
            }
        }
        defender.parryTimer = 0;
        defender.parrySuccessFlash = 0.45;
        if (getClasse(defender).id === "tatico") {
            defender.taticoParryBuffTimer = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.posParryTaticoDuracao) || 2.5;
        }
        defender.hitFlashTimer = 0.2;
        defender.attackTimer = 0;

        triggerGuardBreakVisuals(defender, true);
        if (defender.stats) {
            defender.stats.parries += 1;
            defender.stats.danoAbsorvidoGuarda += Math.max(0, Math.round(rawDamage) - reducedDmg);
            defender.stats.danoRecebido += reducedDmg;
        }
        if (attacker && attacker.stats) {
            const split = splitDamageWithTacticalBonus(reducedDmg, tacticalBonus);
            attacker.stats.danoTotal += reducedDmg;
            attacker.stats.danoPorFonte.i += split.baseDamage;
            attacker.stats.danoPorFonte.bonusTatico += split.bonusDamage;
        }
        const parryTags = ["parry", "quebraGuarda"];
        if (Array.isArray(extraTags)) {
            for (const tg of extraTags) {
                if (tg && !parryTags.includes(tg)) parryTags.push(tg);
            }
        }
        logBattleEvent(
            getFighterLogLabel(defender),
            getFighterLogLabel(attacker),
            `Parry de Emergência (${actionName})`,
            `Bloqueio Parcial (-${reducedDmg} HP)`,
            reducedDmg,
            0,
            buildTacticalTags(tacticalBonus, parryTags)
        );

        defender.estado = ESTADOS.ATORDOADO;
        defender.stunTimer = CONFIG.DEFESA.STUN_QUEBRA;
        defender.hitstunTimer = 0;
        defender.comboHitsTaken = 0;
        defender.knockbackTimer = 0;

        const pushDirX = attacker ? (defender.x >= attacker.x ? 1 : -1) : (knockbackX >= 0 ? 1 : -1);
        defender.vx = pushDirX * CONFIG.DEFESA.PARRY_GENKI_PUSHBACK * kbMult;
        defender.vy = -220 * kbMult;

        const shieldX = defender.x + defender.facing * 34;
        const shieldY = defender.y + defender.floatOffsetY;

        applyHitstop(CONFIG.hitstopUltimate !== undefined ? CONFIG.hitstopUltimate : 0.090);
        addScreenShake(15.5, 0.34);
        if (typeof DA.playSfx === "function") DA.playSfx("parry");
        spawnImpactSparks(shieldX, shieldY, "#fde047", 36);
        spawnImpactSparks(shieldX, shieldY, "#38bdf8", 22);
        spawnBanner(`PARRY DE EMERGÊNCIA! -${reductionPct}% DANO`, "#fde047");
        spawnFloatingText(defender.x, defender.y - 68, `-${reducedDmg} HP | ATORDOADO (1.3s)`, "#fde047", 15);
        applyDamagePassive(defender, reducedDmg);
        return reducedDmg;
    }

    function applyOozaruTailCutIfTriggered(defender, attacker, isTailCut, dealtDamage, ix, iy) {
        if (!isTailCut || !defender || !defender.pontoFracoCortanteCostas) return;
        const cfgO = getSkillOConfig(defender);
        if (cfgO && (cfgO.tipo === "transformacao" || cfgO.tipo === "transformacao_ramificada")) {
            applyFighterForm(defender, 0, cfgO);
        } else {
            defender.pontoFracoCortanteCostas = false;
            defender.colosso = false;
            defender.silhueta = defender.baseSilhueta || "padrao";
            defender.escalaVisual = 1.0;
            defender.escalaFisica = 1.0;
            defender.radius = 34;
        }
        defender.artificialMoonTimer = 0;
        defender.oMenuOpen = false;
        defender.oHoldTime = 0;
        defender.picoAscensaoTimer = 0;
        defender.picoAscensaoDanoMult = 1.0;

        if (defender.hp > 0) {
            defender.estado = ESTADOS.ATORDOADO;
            defender.stunTimer = Math.max(defender.stunTimer || 0, 0.9);
            defender.hitstunTimer = 0;
            defender.knockbackTimer = 0;
        }

        spawnShockwave(ix, iy, 16, 150, "#ef4444", 0.36);
        spawnImpactSparks(ix, iy, "#ef4444", 34);
        addScreenShake(13.5, 0.32);
        if (typeof DA.playSfx === "function") DA.playSfx("transform", { revert: true });
        spawnBanner("CAUDA CORTADA! +35% DANO", "#ef4444");
        spawnFloatingText(defender.x, defender.y - 86, "CAUDA CORTADA! +35% DANO", "#ef4444", 16);
        logBattleEvent(
            getFighterLogLabel(attacker),
            getFighterLogLabel(defender),
            "CAUDA CORTADA",
            "Oozaru destransformado à BASE (+35% dano, Atordoado 0.9s)",
            dealtDamage || 0,
            0,
            ["cortante", "caudaCortada", "transformacao"]
        );
    }

    function triggerEnergyAbsorption(defender, attacker, actionName = "Ataque de Energia", impactX = null, impactY = null) {
        if (!defender || defender.knockedOut) return;
        const kiGain = defender.energyAbsorbKiGain || 18;
        const hpGain = defender.energyAbsorbHpGain || 8;
        const prevKi = defender.ki || 0;
        const prevHp = defender.hp || 0;
        defender.ki = Math.min(defender.kiMax, prevKi + kiGain);
        defender.hp = Math.min(defender.hpMax, prevHp + hpGain);
        const actualKi = Math.round(defender.ki - prevKi);
        const actualHp = Math.round(defender.hp - prevHp);
        let dmgBuffLabel = "";
        if ((defender.energyAbsorbDmgBuffDur || 0) > 0 && (defender.energyAbsorbDmgBuffMult || 1.0) > 1.0) {
            defender.energyAbsorbDmgBuffTimer = Math.max(defender.energyAbsorbDmgBuffTimer || 0, defender.energyAbsorbDmgBuffDur);
            defender.energyAbsorbDmgBuffValue = defender.energyAbsorbDmgBuffMult;
            const pct = Math.round((defender.energyAbsorbDmgBuffMult - 1) * 100);
            dmgBuffLabel = ` +${pct}% DANO!`;
        }
        const sx = impactX !== null ? impactX : (defender.x + defender.facing * 26);
        const sy = impactY !== null ? impactY : (defender.y + (defender.floatOffsetY || 0));
        if (typeof DA.playSfx === "function") DA.playSfx("energy_absorb");
        spawnShockwave(sx, sy, 12, 86, "#22d3ee", 0.24);
        spawnImpactSparks(sx, sy, "#ef4444", 18);
        spawnFloatingText(defender.x, defender.y - 76, `ABSORVIDO! +${actualKi || kiGain} KI +${actualHp || hpGain} HP${dmgBuffLabel}`, "#22d3ee", 14);
        logBattleEvent(
            getFighterLogLabel(defender),
            getFighterLogLabel(attacker),
            "Absorção Cibernética",
            `Absorveu ${actionName} (+${actualKi} Ki, +${actualHp} HP${dmgBuffLabel})`,
            0,
            0,
            ["recursoO", "barreira"]
        );
    }

    function applyDamage(defender, attacker, opts) {
        if (!defender || defender.knockedOut || defender.estado === ESTADOS.KO || defender.invulnTimer > 0) return -1;
        if (attacker && attacker.team && defender.team && attacker.team === defender.team) return -1;
        if ((gameState.shenlongSequence && gameState.shenlongSequence.active) || (gameState.dbWishState && gameState.dbWishState.active)) return -1;

        const ix = opts.impactX !== undefined ? opts.impactX : defender.x;
        const iy = opts.impactY !== undefined ? opts.impactY : (defender.y + defender.floatOffsetY);
        const actionName = opts.actionName || "Ataque";

        const damageTypePre = opts.damageType || (opts.isMelee ? "fisico" : "energia");
        if ((defender.energyAbsorbTimer || 0) > 0 && damageTypePre === "energia") {
            triggerEnergyAbsorption(defender, attacker, actionName, ix, iy);
            return 0;
        }

        if (defender.barreiraTimer > 0) {
            const isCel = Boolean(defender.barreiraCelestial);
            spawnShockwave(defender.x, defender.y + defender.floatOffsetY, 24, 96, isCel ? "#7dd3fc" : "#22c55e", 0.22);
            spawnImpactSparks(ix, iy, isCel ? "#bae6fd" : "#4ade80", 24);
            spawnFloatingText(defender.x, defender.y - 68, isCel ? "BARREIRA CELESTIAL! DANO ANULADO" : "BARREIRA! DANO ANULADO", isCel ? "#7dd3fc" : "#4ade80", 14);
            if (typeof DA.playSfx === "function") DA.playSfx("block");
            if (opts.isMelee && attacker && !attacker.knockedOut) {
                const pdx = attacker.x - defender.x;
                const pdy = (attacker.y + attacker.floatOffsetY) - (defender.y + defender.floatOffsetY);
                const pdist = Math.hypot(pdx, pdy) || 1;
                attacker.vx = (pdx / pdist) * 440;
                attacker.vy = (pdy / pdist) * 320 - 50;
            }
            logBattleEvent(
                getFighterLogLabel(defender),
                getFighterLogLabel(attacker),
                isCel ? "Barreira Celestial" : "Barreira de Energia",
                `Anulou ${actionName}`,
                0,
                0,
                isCel ? ["recursoO", "barreira", "anjo"] : ["recursoO", "barreira"]
            );
            return 0;
        }

        const isUltEnergyHit = Boolean(opts.isUltimateHit || opts.isGenkiDama || opts.guardDamage === "MAX");
        if ((defender.sonicBarrierTimer || 0) > 0 && damageTypePre === "energia" && !isUltEnergyHit) {
            spawnShockwave(defender.x, defender.y + defender.floatOffsetY, 22, 92, "#facc15", 0.22);
            spawnImpactSparks(ix, iy, "#fef08a", 20);
            spawnFloatingText(defender.x, defender.y - 68, "BARREIRA SONORA! ANULADO!", "#fde047", 14);
            if (typeof DA.playSfx === "function") DA.playSfx("deflect");
            logBattleEvent(
                getFighterLogLabel(defender),
                getFighterLogLabel(attacker),
                "Barreira Sonora",
                `Anulou ${actionName}`,
                0,
                0,
                ["recursoO", "barreira"]
            );
            return 0;
        }

        if (tryAngelAutoDodge(defender, attacker, opts)) {
            return -1;
        }

        const defCls = getClasse(defender);
        const kbMult = getKnockbackRecebidoMult(defender);
        const damageType = opts.damageType || (opts.isMelee ? "fisico" : "energia");
        const srcKey = (opts.sourceKey && attacker && attacker.stats && attacker.stats.danoPorFonte && (opts.sourceKey in attacker.stats.danoPorFonte))
            ? opts.sourceKey
            : "j";

        // Bônus Situacionais/Táticos + Modificadores/Transformações/Zenkai/Pico de Ascensão + Passiva Icejin (<25% HP -15% dano)
        const isOozaruTailCut = Boolean(
            defender.pontoFracoCortanteCostas &&
            opts.isCortante &&
            attacker &&
            ((attacker.x - defender.x) * defender.facing < -10)
        );
        const tailCutMult = isOozaruTailCut ? 1.35 : 1.0;
        const tacticalBonus = computeTacticalDamageBonus(defender, attacker, damageType, opts);
        const offMult = getOffensiveModifierMult(attacker, damageType, defender);
        const boostedRawDamage = applyImperialDamageReduction(defender, opts.rawDamage * offMult * (1 + tacticalBonus.totalBonus) * tailCutMult);

        const isColossoSuperArmorHit =
            Boolean(defender.colosso) &&
            defender.estado !== ESTADOS.DEFENDENDO &&
            (
                (opts.isMelee && srcKey === "j" && (opts.comboPasso === 1 || opts.comboPasso === 2)) ||
                Boolean(opts.isCommonKiBlast)
            );
        const isJuggernautHeavyUSuperArmorHit =
            defCls.id === "juggernaut" &&
            (defender.estado === ESTADOS.ATACANDO_U_CARGA || defender.estado === ESTADOS.ATACANDO_U_GIRO) &&
            (
                (opts.isMelee && srcKey === "j" && (opts.comboPasso === 1 || opts.comboPasso === 2)) ||
                Boolean(opts.isCommonKiBlast)
            );
        const isInstintoSuperArmorHit =
            (defender.instintoDestruidorTimer || 0) > 0 &&
            defender.estado !== ESTADOS.DEFENDENDO &&
            Boolean(opts.isCommonKiBlast);
        const isNoHitstunArmorHit = isColossoSuperArmorHit || isJuggernautHeavyUSuperArmorHit || isInstintoSuperArmorHit;

        if ((defender.grabStartupTimer || 0) > 0 && defender.estado !== ESTADOS.DEFENDENDO && ((opts.isMelee && srcKey === "j") || !isNoHitstunArmorHit)) {
            defender.grabStartupTimer = 0;
            defender.grabStartupTarget = null;
            defender.cooldownU = Math.max(defender.cooldownU || 0, getCooldownU(defender) * 0.5);
            spawnFloatingText(defender.x, defender.y - 68, "AGARRÃO INTERROMPIDO!", "#fde047", 13);
        }

        if (!isNoHitstunArmorHit) {
            cancelGenkiChargeIfInterrupted(defender);
            if (defender.estado === ESTADOS.ATACANDO_K_ELASTICO) {
                clearElasticArm(defender, true);
            }
            if (defender.estado === ESTADOS.ATACANDO_U_CARGA || defender.estado === ESTADOS.ATACANDO_U_GIRO) {
                clearHeavyUIfInterrupted(defender, true, true);
            }
        }

        const extraTags = Array.isArray(opts.extraTags) ? opts.extraTags.slice() : [];
        if (isOozaruTailCut && !extraTags.includes("caudaCortada")) {
            extraTags.push("caudaCortada");
        }
        if (srcKey === "i" && attacker && attacker.raca && attacker.raca.id === "hakaishin" && !extraTags.includes("hakai")) {
            extraTags.push("hakai");
        } else if (srcKey === "i" && attacker && attacker.raca && attacker.raca.id === "shin_jin" && !extraTags.includes("divino")) {
            extraTags.push("divino");
        } else if (srcKey === "i" && attacker && attacker.raca && attacker.raca.id === "anjo" && !extraTags.includes("anjo")) {
            extraTags.push("anjo");
        } else if (attacker && attacker.raca && attacker.raca.id === "tsufurujin" &&
            (srcKey === "i" || (defender.raca && defender.raca.id === "saiyajin")) &&
            !extraTags.includes("tsufurujin")) {
            extraTags.push("tsufurujin");
        }
        const mergeTags = (base) => {
            const list = base.slice();
            for (const tg of extraTags) {
                if (tg && !list.includes(tg)) list.push(tg);
            }
            return list;
        };

        // --- 1. DEFESA ATIVA ---
        if (defender.estado === ESTADOS.DEFENDENDO) {
            const defPerfil = getPerfil(defender);
            const isMaxGuardBreak = opts.guardDamage === "MAX" || opts.isGenkiDama;
            const rawGuardNum = isMaxGuardBreak ? 0 : ((opts.guardDamage || 0) * getGuardDamageOffensiveMult(attacker));
            const guardDamageVal = isMaxGuardBreak
                ? (defender.defesaMax + 1)
                : (rawGuardNum * defCls.danoGuardaRecebido * (defPerfil.danoGuardaRecebidoMult || 1.0) * getTacticalGuardMultiplier(defender));

            if (defender.parryTimer > 0) {
                if (opts.isGenkiDama) {
                    return triggerEmergencyParryGenki(defender, attacker, boostedRawDamage, opts.knockbackX, opts.knockbackY, actionName, tacticalBonus, extraTags);
                } else {
                    const isEnergyKI = (srcKey === "k" || srcKey === "i") && damageType === "energia";
                    triggerPerfectParryNormal(defender, attacker, guardDamageVal, !!opts.isMelee, Math.round(boostedRawDamage), actionName, isEnergyKI);
                    return 0;
                }
            }

            const novaDefesa = defender.defesa - guardDamageVal;

            if (novaDefesa >= 0) {
                defender.defesa = novaDefesa;
                defender.defesaDelayTimer = getDefesaDelay(defender);

                // Guarda Frágil sob Pressão (v8.5b) + Penetração de Defesa (v9.0c / v10.0b cortante)
                const defAtiva = CONFIG.DEFESA_ATIVA || {};
                const lowThreshold = defAtiva.lowGuardThreshold !== undefined ? defAtiva.lowGuardThreshold : 0.30;
                const lowPenalty = defAtiva.lowGuardReductionPenalty !== undefined ? defAtiva.lowGuardReductionPenalty : 0.15;
                let reducaoEfetiva = defender.raca.reducaoDanoDefesa;
                if (defender.defesaMax > 0 && (defender.defesa / defender.defesaMax) < lowThreshold) {
                    reducaoEfetiva = Math.max(0, reducaoEfetiva - lowPenalty);
                }
                const hakaishinPenBonus = (srcKey === "i" && attacker && attacker.raca && attacker.raca.id === "hakaishin")
                    ? ((attacker.raca.passivaConfig && attacker.raca.passivaConfig.penetracaoBonusI !== undefined) ? attacker.raca.passivaConfig.penetracaoBonusI : 0.25)
                    : 0;
                const penetracao = clamp((opts.penetracaoDefesa || 0) + hakaishinPenBonus, 0, 0.95);
                if (penetracao > 0) {
                    reducaoEfetiva = reducaoEfetiva * (1 - penetracao);
                }

                const reducedRawDmg = Math.max(1, Math.round(boostedRawDamage * (1 - reducaoEfetiva)));
                const hpRes = applyHpDamageWithImperialSurvival(defender, reducedRawDmg, Boolean(opts.isGenkiDama), attacker, Boolean(opts.isUltimateHit));
                const reducedDmg = hpRes.actualDamage;
                defender.vx = opts.knockbackX * CONFIG.COMBO.BLOCK_KNOCKBACK_MULT * kbMult;
                defender.vy = opts.knockbackY * CONFIG.COMBO.BLOCK_KNOCKBACK_MULT * kbMult;
                defender.hitFlashTimer = 0.12;
                consumeSituationalBuffs(attacker, tacticalBonus);
                applyDemonCorruptionIfEligible(attacker, defender, srcKey, opts.comboPasso);
                applyHakaiErosionIfEligible(attacker, defender, srcKey, opts.comboPasso);
                applyTsufurujinParasiteIfEligible(attacker, defender, srcKey, opts.comboPasso);
                applyNegativeEnergyIfEligible(attacker, defender, srcKey);

                const absorbedDmg = Math.max(0, Math.round(boostedRawDamage) - reducedDmg);
                const splitBlocked = splitDamageWithTacticalBonus(reducedDmg, tacticalBonus);
                if (attacker && attacker.stats) {
                    attacker.stats.golpesBloqueados += 1;
                    attacker.stats.danoTotal += reducedDmg;
                    attacker.stats.danoPorFonte[srcKey] += splitBlocked.baseDamage;
                    attacker.stats.danoPorFonte.bonusTatico += splitBlocked.bonusDamage;
                }
                if (defender.stats) {
                    defender.stats.bloqueios += 1;
                    defender.stats.danoAbsorvidoGuarda += absorbedDmg;
                    defender.stats.danoRecebido += reducedDmg;
                }
                const penLogText = opts.isCortante
                    ? `Cortou Guarda (-${reducedDmg} HP)`
                    : (penetracao > 0 ? `Perfurou Guarda (-${reducedDmg} HP)` : `Bloqueado (-${reducedDmg} HP)`);
                logBattleEvent(
                    getFighterLogLabel(attacker),
                    getFighterLogLabel(defender),
                    actionName,
                    penLogText,
                    reducedDmg,
                    Math.round(guardDamageVal),
                    buildTacticalTags(tacticalBonus, mergeTags(opts.isBeamClash ? ["bloqueio", "beamClash"] : ["bloqueio"]))
                );

                const shieldX = defender.x + defender.facing * 32;
                const shieldY = defender.y + defender.floatOffsetY;

                applyHitstop(opts.isHeavyU ? (CONFIG.hitstopHeavy !== undefined ? CONFIG.hitstopHeavy : 0.065) : opts.hitstop * 0.55);
                addScreenShake(opts.isHeavyU ? 9.5 : opts.shake * 0.55, opts.isHeavyU ? 0.2 : 0.13);
                if (typeof DA.playSfx === "function") DA.playSfx("block");

                const penSparkCol = opts.isCortante ? "#f472b6" : (penetracao > 0 ? "#c084fc" : (opts.isHeavyU ? "#fbbf24" : "#38bdf8"));
                const penWaveCol = opts.isCortante ? "#ec4899" : (penetracao > 0 ? "#a855f7" : "#7dd3fc");
                spawnImpactSparks(shieldX, shieldY, penSparkCol, opts.isHeavyU ? 24 : 14);
                spawnShockwave(shieldX, shieldY, 10, opts.isHeavyU ? 90 : 48, penWaveCol, 0.2);

                const guardShown = Math.round(guardDamageVal * 10) / 10;
                const blockMsg = opts.isHeavyU
                    ? `ANULADO! -${guardShown} DEF`
                    : (opts.isCortante
                        ? `CORTANTE! -${reducedDmg} (-${guardShown} DEF)`
                        : (penetracao > 0 ? `PERFURANTE! -${reducedDmg} (-${guardShown} DEF)` : `-${reducedDmg} (-${guardShown} DEF)`));
                spawnFloatingText(defender.x, defender.y - 56, blockMsg, opts.isCortante ? "#f472b6" : (penetracao > 0 ? "#d8b4fe" : "#38bdf8"), opts.isHeavyU ? 14 : 13);
                spawnTacticalBonusText(defender, tacticalBonus);

                applyDamagePassive(defender, reducedDmg);
                applyOozaruTailCutIfTriggered(defender, attacker, isOozaruTailCut, reducedDmg, ix, iy);
                if (defender.hp <= 0) {
                    handleFighterKO(defender);
                }
                return reducedDmg;
            } else {
                triggerGuardBreakVisuals(defender, false);

                const fullRawDamage = Math.round(boostedRawDamage);
                const hpResBreak = applyHpDamageWithImperialSurvival(defender, fullRawDamage, Boolean(opts.isGenkiDama), attacker, Boolean(opts.isUltimateHit));
                const fullDamage = hpResBreak.actualDamage;
                defender.vx = (opts.isGenkiDama ? opts.knockbackX * 0.85 : opts.knockbackX * 0.35) * kbMult;
                defender.vy = (opts.isGenkiDama ? opts.knockbackY * 0.7 : -70) * kbMult;
                defender.hitFlashTimer = 0.24;
                defender.attackTimer = 0;
                consumeSituationalBuffs(attacker, tacticalBonus);
                applyDemonCorruptionIfEligible(attacker, defender, srcKey, opts.comboPasso);
                applyHakaiErosionIfEligible(attacker, defender, srcKey, opts.comboPasso);
                applyTsufurujinParasiteIfEligible(attacker, defender, srcKey, opts.comboPasso);
                applyNegativeEnergyIfEligible(attacker, defender, srcKey);
                if (defender.petrificadoTimer > 0) {
                    defender.petrificadoTimer = 0;
                    spawnImpactSparks(ix, iy, "#cbd5e1", 20);
                }

                defender.estado = ESTADOS.ATORDOADO;
                defender.stunTimer = CONFIG.DEFESA.STUN_QUEBRA;
                defender.hitstunTimer = 0;
                defender.comboHitsTaken = 0;
                defender.knockbackTimer = 0;

                const splitBreak = splitDamageWithTacticalBonus(fullDamage, tacticalBonus);
                if (attacker && attacker.stats) {
                    attacker.stats.golpesAcertados += 1;
                    attacker.stats.danoTotal += fullDamage;
                    attacker.stats.danoPorFonte[srcKey] += splitBreak.baseDamage;
                    attacker.stats.danoPorFonte.bonusTatico += splitBreak.bonusDamage;
                }
                if (defender.stats) {
                    defender.stats.danoRecebido += fullDamage;
                }
                logBattleEvent(
                    getFighterLogLabel(attacker),
                    getFighterLogLabel(defender),
                    actionName,
                    `Quebra de Guarda (-${fullDamage} HP)`,
                    fullDamage,
                    Math.round(guardDamageVal),
                    buildTacticalTags(tacticalBonus, mergeTags(opts.isBeamClash ? ["quebraGuarda", "beamClash"] : ["quebraGuarda"]))
                );

                spawnImpactSparks(ix, iy, opts.impactColor || "#ef4444", 30);
                if (fullDamage > 0) {
                    spawnFloatingText(defender.x, defender.y - 56, `-${fullDamage}`, "#ef4444", 21);
                }
                spawnFloatingText(defender.x, defender.y - 82, "ATORDOADO (1.3s)", "#fde047", 13);
                spawnTacticalBonusText(defender, tacticalBonus);

                applyDamagePassive(defender, fullDamage);
                applyOozaruTailCutIfTriggered(defender, attacker, isOozaruTailCut, fullDamage, ix, iy);
                if (defender.hp <= 0) {
                    handleFighterKO(defender);
                }
                return fullDamage;
            }
        }

        // --- 2. DANO DIRETO ---
        const directRawDamage = Math.round(boostedRawDamage);
        const hpResDirect = applyHpDamageWithImperialSurvival(defender, directRawDamage, Boolean(opts.isGenkiDama), attacker, Boolean(opts.isUltimateHit));
        const finalDamage = hpResDirect.actualDamage;
        consumeSituationalBuffs(attacker, tacticalBonus);
        applyDemonCorruptionIfEligible(attacker, defender, srcKey, opts.comboPasso);
        applyHakaiErosionIfEligible(attacker, defender, srcKey, opts.comboPasso);
        applyTsufurujinParasiteIfEligible(attacker, defender, srcKey, opts.comboPasso);
        applyNegativeEnergyIfEligible(attacker, defender, srcKey);

        const wasPetrified = (defender.petrificadoTimer || 0) > 0 && defender.estado === ESTADOS.ATORDOADO;
        const breaksPetrification = wasPetrified && (srcKey === "u" || srcKey === "i");
        if (breaksPetrification) {
            defender.petrificadoTimer = 0;
            spawnImpactSparks(ix, iy, "#cbd5e1", 24);
            spawnShockwave(ix, iy, 12, 85, "#e2e8f0", 0.24);
            spawnFloatingText(defender.x, defender.y - 84, "PETRIFICAÇÃO QUEBRADA!", "#e2e8f0", 14);
        }

        if (isNoHitstunArmorHit) {
            defender.hitFlashTimer = 0.11;
            const isOnlyInstintoArmor = isInstintoSuperArmorHit && !isColossoSuperArmorHit && !isJuggernautHeavyUSuperArmorHit;
            const armorLabel = isOnlyInstintoArmor ? "Instinto Destruidor" : "Super Armor";
            const armorTag = isOnlyInstintoArmor ? "hakai" : "superArmor";
            const splitArmor = splitDamageWithTacticalBonus(finalDamage, tacticalBonus);
            if (attacker && attacker.stats) {
                attacker.stats.golpesAcertados += 1;
                attacker.stats.danoTotal += finalDamage;
                attacker.stats.danoPorFonte[srcKey] += splitArmor.baseDamage;
                attacker.stats.danoPorFonte.bonusTatico += splitArmor.bonusDamage;
            }
            if (defender.stats) {
                defender.stats.danoRecebido += finalDamage;
            }
            logBattleEvent(
                getFighterLogLabel(attacker),
                getFighterLogLabel(defender),
                actionName,
                `${armorLabel} (-${finalDamage} HP)`,
                finalDamage,
                0,
                buildTacticalTags(tacticalBonus, mergeTags([armorTag]))
            );
            applyHitstop((opts.hitstop || 0.03) * 0.5);
            if (typeof DA.playSfx === "function" && opts.isMelee) {
                DA.playSfx("melee", { comboPasso: attacker ? attacker.comboPasso : 1, isImpact: true });
            }
            const armorCol = isOnlyInstintoArmor ? "#a855f7" : "#fbbf24";
            spawnImpactSparks(ix, iy, armorCol, 12);
            if (finalDamage > 0) {
                spawnFloatingText(defender.x, defender.y - 54, `-${finalDamage}`, armorCol, 15);
            }
            if ((defender.superArmorTextCooldown || 0) <= 0) {
                defender.superArmorTextCooldown = 0.55;
                spawnFloatingText(
                    defender.x,
                    defender.y - 84,
                    isOnlyInstintoArmor ? "INSTINTO DESTRUIDOR!" : "SUPER ARMOR!",
                    isOnlyInstintoArmor ? "#e879f9" : "#fde047",
                    12
                );
            }
            spawnTacticalBonusText(defender, tacticalBonus);
            addScreenShake((opts.shake || 4) * 0.45, 0.10);
            applyDamagePassive(defender, finalDamage);
            if (defender.hp <= 0) {
                handleFighterKO(defender);
            }
            return finalDamage;
        }

        defender.vx = opts.knockbackX * kbMult;
        defender.vy = opts.knockbackY * kbMult;
        defender.hitFlashTimer = 0.16;

        const splitDirect = splitDamageWithTacticalBonus(finalDamage, tacticalBonus);
        if (attacker && attacker.stats) {
            attacker.stats.golpesAcertados += 1;
            attacker.stats.danoTotal += finalDamage;
            attacker.stats.danoPorFonte[srcKey] += splitDirect.baseDamage;
            attacker.stats.danoPorFonte.bonusTatico += splitDirect.bonusDamage;
        }
        if (defender.stats) {
            defender.stats.danoRecebido += finalDamage;
        }
        logBattleEvent(
            getFighterLogLabel(attacker),
            getFighterLogLabel(defender),
            actionName,
            `Acerto (-${finalDamage} HP)`,
            finalDamage,
            0,
            buildTacticalTags(tacticalBonus, mergeTags(opts.isBeamClash ? ["beamClash"] : []))
        );

        applyHitstop(opts.hitstop);
        if (typeof DA.playSfx === "function") {
            if (opts.isHeavyU) {
                DA.playSfx("heavy_u", { subtype: "impact" });
            } else if (opts.isMelee) {
                DA.playSfx("melee", { comboPasso: attacker ? attacker.comboPasso : 1, isImpact: true });
            }
        }

        const wasInHitstun = defender.estado === ESTADOS.HITSTUN && (defender.hitstunTimer || 0) > 0;
        if (wasPetrified && !breaksPetrification) {
            // Golpes leves (J/K) causam dano normal mantendo a petrificação até completar 1.4s ou sofrer U/I
            defender.hitFlashTimer = 0.16;
            defender.vx = 0;
            defender.vy = 0;
            spawnShockwave(ix, iy, 8, 52, "#cbd5e1", 0.16);
        } else if (opts.forceKnockback) {
            defender.estado = ESTADOS.KNOCKBACK;
            defender.knockbackTimer = opts.hitstun;
            defender.hitstunTimer = 0;
            defender.comboHitsTaken = 0;
            defender.stunTimer = 0;
            defender.cegadoTimer = 0;
            spawnShockwave(ix, iy, 16, 125, opts.impactColor || "#f97316", 0.30);
        } else {
            defender.estado = ESTADOS.HITSTUN;
            defender.hitstunTimer = opts.hitstun;
            if (opts.isMelee && finalDamage > 0) {
                defender.comboHitsTaken = wasInHitstun ? ((defender.comboHitsTaken || 0) + 1) : 1;
            }
            defender.stunTimer = 0;
            defender.cegadoTimer = 0;
            spawnShockwave(ix, iy, 10, 62, opts.impactColor || "#fde047", 0.18);
        }
        defender.attackTimer = 0;

        spawnImpactSparks(ix, iy, opts.impactColor || "#fb923c", opts.forceKnockback ? 28 : 16);
        if ((opts.forceKnockback || opts.isHeavyU || (opts.shake && opts.shake >= 10)) && typeof spawnImpactDebris === "function") {
            spawnImpactDebris(ix, iy, opts.forceKnockback ? 9 : 5, opts.forceKnockback ? 1.15 : 0.85);
        }
        if (finalDamage > 0) {
            spawnFloatingText(defender.x, defender.y - 54, `-${finalDamage}`, opts.forceKnockback ? "#f97316" : "#f87171", opts.forceKnockback ? 22 : 16);
        }
        spawnTacticalBonusText(defender, tacticalBonus);
        addScreenShake(opts.shake, opts.forceKnockback ? 0.28 : 0.16);

        applyDamagePassive(defender, finalDamage);
        if (gameState.dragonBallMode && gameState.dbRuleEra === "CLASSICO" && finalDamage > 0 && defender.hp > 0 && tacticalBonus && tacticalBonus.backBonus > 0) {
            const defKeyBack = defender.team === "B" ? "p2" : "p1";
            dropDragonBallsFromFighter(defender, defKeyBack, 1, "Roubo (Costas)", { respectStealLock: true });
        }
        if (finalDamage > 0 && attacker && attacker.slotId) {
            defender.lastAttackerSlotId = attacker.slotId;
            defender.lastAttackerTimer = 2.5;
        }
        applyOozaruTailCutIfTriggered(defender, attacker, isOozaruTailCut, finalDamage, ix, iy);

        if (defender.hp <= 0) {
            handleFighterKO(defender);
        }
        return finalDamage;
    }

    function applySaiyajinChargeTremor(f, opp, dt) {
        if (!f || f.knockedOut || f.estado !== ESTADOS.CARREGANDO_KI) return;
        const estilo = getEstiloRacial(f);
        if (!estilo.tremorCargaHpRatio || !(f.hpMax > 0)) return;
        if ((f.hp / f.hpMax) >= estilo.tremorCargaHpRatio) return;

        if ((f.tremorWaveCooldown || 0) <= 0) {
            f.tremorWaveCooldown = 0.28;
            spawnShockwave(f.x, Math.min(CONFIG.ARENA.GROUND_Y - 4, f.y + f.radius + 16), 14, 115, "#fde047", 0.24);
        }

        const targets = (typeof getEnemiesOf === "function")
            ? getEnemiesOf(f)
            : (opp ? [opp] : []);
        for (const targetOpp of targets) {
            if (targetOpp && !targetOpp.knockedOut && targetOpp.estado !== ESTADOS.AGARRADO && targetOpp.estado !== ESTADOS.BEAM_CLASH && !(targetOpp.barreiraTimer > 0)) {
                const dx = targetOpp.x - f.x;
                const dy = (targetOpp.y + (targetOpp.floatOffsetY || 0)) - (f.y + (f.floatOffsetY || 0));
                const dist = Math.hypot(dx, dy) || 1;
                if (dist <= 115) {
                    const nx = dist > 1 ? (dx / dist) : f.facing;
                    const ny = dist > 1 ? (dy / dist) : 0;
                    targetOpp.vx += nx * 460 * dt;
                    targetOpp.vy += ny * 260 * dt;
                }
            }
        }
    }

    function updateAIChargeKi(f, dt) {
        if (!f || f.knockedOut) return;
        if (!isActionLocked(f) && f.estado !== ESTADOS.ATACANDO_J &&
            f.estado !== ESTADOS.ATACANDO_U_CARGA && f.estado !== ESTADOS.CARREGANDO_GENKI) {
            if (f.aiChargingKi) {
                f.estado = ESTADOS.CARREGANDO_KI;
                f.ki = Math.min(f.kiMax, f.ki + getEffectiveKiRegenCarga(f) * dt);
            } else if (f.estado === ESTADOS.CARREGANDO_KI) {
                f.estado = ESTADOS.LIVRE;
            }
        }
    }

    function updateHumanFighterInputState(fighter, opp, ctrl, slot, dt) {
        if (!fighter || fighter.knockedOut || !ctrl) return;

        // Segurar [Q] (>= 0.22s): Assistência de Parceiro (somente se storyRelayAllowed estiver ativo)
        if (ctrl.qPressed && gameState.team2v2 && gameState.team2v2.active && gameState.team2v2.storyRelayAllowed && !gameState.matchOver && !gameState.beamClash) {
            ctrl.qHoldTime += dt;
            const threshQ = (CONFIG.TAG_2V2 && CONFIG.TAG_2V2.assistHoldThreshold) || 0.22;
            if (!ctrl.qAssistTriggered && ctrl.qHoldTime >= threshQ) {
                ctrl.qAssistTriggered = true;
                triggerPartnerAssist(slot);
            }
        }

        // Segurar [O]: Transformação ramificada (>= 0.20s abre seletor sem travar voo) ou salto linear (>= 0.45s + 80 Ki)
        if (ctrl.oPressed) {
            const cfgO = getSkillOConfig(fighter);
            const blockedO = isActionLocked(fighter) ||
                Boolean(gameState.beamClash) ||
                Boolean(gameState.matchOver) ||
                fighter.estado === ESTADOS.ATACANDO_J ||
                fighter.estado === ESTADOS.ATACANDO_U_CARGA ||
                fighter.estado === ESTADOS.CARREGANDO_GENKI;

            if (blockedO) {
                fighter.oMenuOpen = false;
                fighter.oHoldTime = 0;
            } else if (cfgO && !ctrl.oFusionUsed && !fighter.fusionMenuOpen) {
                ctrl.oHoldTime += dt;
                fighter.oHoldTime = ctrl.oHoldTime;
                if (cfgO.tipo === "transformacao_ramificada" && !ctrl.oBranchUsed && ctrl.oHoldTime >= 0.20) {
                    if (!fighter.oMenuOpen) {
                        fighter.oMenuOpen = true;
                        if (typeof DA.playSfx === "function") DA.playSfx("ui_move");
                    }
                } else if (cfgO.tipo === "transformacao" && !ctrl.oSkipTriggered && ctrl.oHoldTime >= 0.45) {
                    const formas = cfgO.formas || [];
                    if (formas.length > 2 && fighter.formaIndex < formas.length - 1 && fighter.ki >= 80 && fighter.cooldownO <= 0) {
                        ctrl.oSkipTriggered = true;
                        triggerSkillO(fighter, opp, { skipToMax: true, kiCostOverride: 80 });
                    }
                } else if (cfgO.suportaHoldO && !ctrl.oSkipTriggered && ctrl.oHoldTime >= (cfgO.holdThreshold || 0.35)) {
                    ctrl.oSkipTriggered = true;
                    triggerSkillO(fighter, opp, { holdO: true });
                }
            }
        } else if (fighter.oMenuOpen) {
            fighter.oMenuOpen = false;
            fighter.oHoldTime = 0;
        }

        // Segurar I (>= 220ms -> CARREGANDO_GENKI / Esfera Ultimate)
        if (ctrl.iPressed && !isActionLocked(fighter) && fighter.estado !== ESTADOS.ATACANDO_J &&
            fighter.estado !== ESTADOS.ATACANDO_U_CARGA && fighter.cooldownI <= 0) {
            ctrl.iHoldTime += dt;
            if (!ctrl.iChargeActivated && ctrl.iHoldTime >= CONFIG.ESPECIAL_I.HOLD_THRESHOLD) {
                const ultSkill = getUltimateSkill(fighter);
                const genkiMinKi = getKiCost(fighter, ultSkill.custoKi);
                if (fighter.ki >= genkiMinKi) {
                    ctrl.iChargeActivated = true;
                    fighter.estado = ESTADOS.CARREGANDO_GENKI;
                    fighter.iChargeTime = 0;
                    fighter.iChargeRatio = 0;
                    fighter.iMaxAnnounced = false;
                } else {
                    ctrl.iChargeActivated = true;
                    triggerInsufficientKi(fighter, genkiMinKi);
                }
            }
        }

        if (fighter.estado === ESTADOS.CARREGANDO_GENKI) {
            const ultSkill = getUltimateSkill(fighter);
            const fPerfil = getPerfil(fighter);
            const maxCharge = (ultSkill.tempoCargaMax || CONFIG.ESPECIAL_I.GENKI_MAX_CHARGE) * (fPerfil.ultimateCargaMult || 1.0);
            fighter.iChargeTime += dt;
            fighter.iChargeRatio = clamp(fighter.iChargeTime / maxCharge, 0, 1);
            if (fighter.iChargeRatio >= 1 && !fighter.iMaxAnnounced) {
                fighter.iMaxAnnounced = true;
                const waveY = ultSkill.tipo === "explosao_area" ? fighter.y : (fighter.y - 145);
                spawnShockwave(fighter.x, waveY, 22, 185, "#fde047", 0.34);
                spawnBanner("CARGA MÁXIMA!", "#fde047");
            }
        }

        // Segurar U (>= 170ms -> ATACANDO_U_CARGA)
        if (ctrl.uPressed && !isActionLocked(fighter) && fighter.estado !== ESTADOS.ATACANDO_J &&
            fighter.estado !== ESTADOS.CARREGANDO_GENKI && fighter.cooldownU <= 0) {
            ctrl.uHoldTime += dt;
            if (!ctrl.uChargeActivated && ctrl.uHoldTime >= CONFIG.HEAVY_U.HOLD_THRESHOLD) {
                const uCost = getKiCost(fighter, CONFIG.HEAVY_U.COST);
                if (fighter.ki >= uCost) {
                    ctrl.uChargeActivated = true;
                    fighter.estado = ESTADOS.ATACANDO_U_CARGA;
                    fighter.heavyChargeTime = 0;
                    fighter.heavyChargeRatio = 0;
                    fighter.heavyMaxAnnounced = false;
                } else {
                    ctrl.uChargeActivated = true;
                    triggerInsufficientKi(fighter, uCost);
                }
            }
        }

        if (fighter.estado === ESTADOS.ATACANDO_U_CARGA) {
            fighter.heavyChargeTime += dt;
            fighter.heavyChargeRatio = clamp(fighter.heavyChargeTime / CONFIG.HEAVY_U.MAX_CHARGE_TIME, 0, 1);
            if (fighter.heavyChargeRatio >= 1 && !fighter.heavyMaxAnnounced) {
                fighter.heavyMaxAnnounced = true;
                spawnShockwave(fighter.x, fighter.y, 12, 95, "#fde047", 0.25);
                spawnBanner("CARGA MÁXIMA!", "#fde047");
                releaseHeavySpinAttack(fighter, opp, getDirectionalInput(slot));
                ctrl.uPressed = false;
                ctrl.uChargeActivated = false;
            }
        }

        // Segurar L (>= 180ms -> Dragon Dash)
        if (ctrl.lPressed && !isActionLocked(fighter) && fighter.estado !== ESTADOS.ATACANDO_U_CARGA && fighter.estado !== ESTADOS.CARREGANDO_GENKI) {
            ctrl.lHoldTime += dt;
            if (!ctrl.lDashActivated && ctrl.lHoldTime >= CONFIG.KI.DASH_HOLD_THRESHOLD) {
                if (fighter.ki > 1) {
                    ctrl.lDashActivated = true;
                    fighter.estado = ESTADOS.DASH;
                    fighter.attackTimer = 0;
                    addScreenShake(4, 0.12);
                } else {
                    ctrl.lDashActivated = true;
                    triggerInsufficientKi(fighter);
                }
            }
        }

        // Prioridade de estados livres do jogador humano
        if (!isActionLocked(fighter) && fighter.estado !== ESTADOS.ATACANDO_J &&
            fighter.estado !== ESTADOS.ATACANDO_U_CARGA && fighter.estado !== ESTADOS.CARREGANDO_GENKI) {
            if (fighter.teleportVisualTimer > 0) {
                fighter.estado = ESTADOS.TELEPORTE;
            } else if (ctrl.lPressed && ctrl.lDashActivated && fighter.ki > 0) {
                fighter.estado = ESTADOS.DASH;
                const dashDrain = (fighter.dbPowerWishTimer || 0) > 0
                    ? 0
                    : CONFIG.combate.custoDashPorSeg * getClasse(fighter).custoKi * (fighter.dropGenkiTimer > 0 ? 0.75 : 1.0);
                fighter.ki = Math.max(0, fighter.ki - dashDrain * dt);
                if (fighter.ki <= 0) {
                    fighter.estado = ESTADOS.LIVRE;
                    triggerInsufficientKi(fighter);
                }
            } else if (ctrl.defend && !fighter.defesaExausta) {
                fighter.estado = ESTADOS.DEFENDENDO;
            } else if (ctrl.chargeKi) {
                fighter.estado = ESTADOS.CARREGANDO_KI;
                fighter.ki = Math.min(fighter.kiMax, fighter.ki + getEffectiveKiRegenCarga(fighter) * dt);
                if (gameState.camera.shakeMag < 1.8) addScreenShake(1.7, 0.08);
            } else {
                fighter.estado = ESTADOS.LIVRE;
            }
        }
    }

    function updateAIFighterState(fighter, dt) {
        updateAIChargeKi(fighter, dt);
        if (fighter && fighter.estado === ESTADOS.DASH) {
            const dashDrain = (fighter.dbPowerWishTimer || 0) > 0
                ? 0
                : CONFIG.combate.custoDashPorSeg * getClasse(fighter).custoKi * (fighter.dropGenkiTimer > 0 ? 0.75 : 1.0);
            fighter.ki = Math.max(0, fighter.ki - dashDrain * dt);
            if (fighter.ki <= 0) fighter.estado = ESTADOS.LIVRE;
        }
        if (fighter && fighter.teleportVisualTimer > 0 && fighter.estado === ESTADOS.LIVRE) {
            fighter.estado = ESTADOS.TELEPORTE;
        } else if (fighter && fighter.teleportVisualTimer <= 0 && fighter.estado === ESTADOS.TELEPORTE) {
            fighter.estado = ESTADOS.LIVRE;
        }
    }

    function updateCombatAndKi(dt) {
        const p = gameState.player;
        const e = gameState.enemy;
        const allFighters = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [p, e].filter(Boolean);

        for (const f of allFighters) {
            if (!f) continue;
            if (f.lastAttackerTimer > 0) {
                f.lastAttackerTimer = Math.max(0, f.lastAttackerTimer - dt);
                if (f.lastAttackerTimer <= 0) f.lastAttackerSlotId = null;
            }
            if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
            if (f.comboBreakerCd > 0) f.comboBreakerCd = Math.max(0, f.comboBreakerCd - dt);
            if (f.kiFlashTimer > 0) f.kiFlashTimer = Math.max(0, f.kiFlashTimer - dt);
            if (f.teleportCooldown > 0) f.teleportCooldown = Math.max(0, f.teleportCooldown - dt);
            if (f.teleportVisualTimer > 0) f.teleportVisualTimer = Math.max(0, f.teleportVisualTimer - dt);
            if (f.aiTeleportCooldown > 0) f.aiTeleportCooldown = Math.max(0, f.aiTeleportCooldown - dt);
            if (f.pullImmuneTimer > 0) f.pullImmuneTimer = Math.max(0, f.pullImmuneTimer - dt);
            if (f.postTeleportTimer > 0) f.postTeleportTimer = Math.max(0, f.postTeleportTimer - dt);
            if (f.duelistaTpStrikeTimer > 0) f.duelistaTpStrikeTimer = Math.max(0, f.duelistaTpStrikeTimer - dt);
            if (f.taticoParryBuffTimer > 0) f.taticoParryBuffTimer = Math.max(0, f.taticoParryBuffTimer - dt);
            if (f.humanoTpStrikeTimer > 0) f.humanoTpStrikeTimer = Math.max(0, f.humanoTpStrikeTimer - dt);
            if (f.humanoParryStrikeTimer > 0) f.humanoParryStrikeTimer = Math.max(0, f.humanoParryStrikeTimer - dt);
            if (f.mutanteTpStrikeTimer > 0) f.mutanteTpStrikeTimer = Math.max(0, f.mutanteTpStrikeTimer - dt);
            if (f.energyAbsorbTimer > 0) f.energyAbsorbTimer = Math.max(0, f.energyAbsorbTimer - dt);
            if (f.energyAbsorbDmgBuffTimer > 0) {
                f.energyAbsorbDmgBuffTimer = Math.max(0, f.energyAbsorbDmgBuffTimer - dt);
                if (f.energyAbsorbDmgBuffTimer <= 0) f.energyAbsorbDmgBuffValue = 1.0;
            }
            if (f.negativeEnergyTimer > 0) f.negativeEnergyTimer = Math.max(0, f.negativeEnergyTimer - dt);
            if (f.dbDragonNegBuffTimer > 0) f.dbDragonNegBuffTimer = Math.max(0, f.dbDragonNegBuffTimer - dt);
            if (f.iceSlowTimer > 0) f.iceSlowTimer = Math.max(0, f.iceSlowTimer - dt);
            if (f.timeFreezeImmuneTimer > 0) f.timeFreezeImmuneTimer = Math.max(0, f.timeFreezeImmuneTimer - dt);
            if (f.timeFreezeVisualTimer > 0) f.timeFreezeVisualTimer = Math.max(0, f.timeFreezeVisualTimer - dt);
            if (f.squashTimer > 0) f.squashTimer = Math.max(0, f.squashTimer - dt);
            if (f.namekGrabArmTimer > 0) f.namekGrabArmTimer = Math.max(0, f.namekGrabArmTimer - dt);
            if (f.tremorWaveCooldown > 0) f.tremorWaveCooldown = Math.max(0, f.tremorWaveCooldown - dt);
            if (f.humorTimer > 0) f.humorTimer = Math.max(0, f.humorTimer - dt);
            if (f.superArmorTextCooldown > 0) f.superArmorTextCooldown = Math.max(0, f.superArmorTextCooldown - dt);
            if (f.corrupcaoTimer > 0) {
                f.corrupcaoTimer = Math.max(0, f.corrupcaoTimer - dt);
                if (f.corrupcaoTimer <= 0) f.corrupcaoRegenMult = 1.0;
            }
            if (f.petrificadoTimer > 0) f.petrificadoTimer = Math.max(0, f.petrificadoTimer - dt);
            if (f.cegadoTimer > 0) {
                if (f.raca && (f.raca.id === "shin_jin" || (f.raca.passivaConfig && f.raca.passivaConfig.imuneCegueira))) {
                    f.cegadoTimer = 0;
                } else {
                    f.cegadoTimer = Math.max(0, f.cegadoTimer - dt);
                }
            }
            if (f.focoTerceiroOlhoTimer > 0) f.focoTerceiroOlhoTimer = Math.max(0, f.focoTerceiroOlhoTimer - dt);
            if (f.janembaBlocosBuffTimer > 0) f.janembaBlocosBuffTimer = Math.max(0, f.janembaBlocosBuffTimer - dt);
            if (f.erosaoHakaiTimer > 0) f.erosaoHakaiTimer = Math.max(0, f.erosaoHakaiTimer - dt);
            if (f.corpoImortalTimer > 0) {
                f.corpoImortalTimer = Math.max(0, f.corpoImortalTimer - dt);
                if (!gameState.matchOver && !f.knockedOut && f.hp > 0 && f.hp < f.hpMax) {
                    const cfgZ = getSkillOConfig(f);
                    const regenPerSec = (cfgZ && cfgZ.regenHpPorSeg !== undefined) ? cfgZ.regenHpPorSeg : 2.5;
                    f.hp = Math.min(f.hpMax, f.hp + regenPerSec * dt);
                }
            }
            if (f.instintoDestruidorTimer > 0) f.instintoDestruidorTimer = Math.max(0, f.instintoDestruidorTimer - dt);
            if (f.picoAscensaoTimer > 0) {
                f.picoAscensaoTimer = Math.max(0, f.picoAscensaoTimer - dt);
                if (f.picoAscensaoTimer <= 0) {
                    f.picoAscensaoDanoMult = 1.0;
                }
            }
            if (f.kiErrorFlash > 0) f.kiErrorFlash = Math.max(0, f.kiErrorFlash - dt);
            if (f.hitFlashTimer > 0) f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
            if (f.kiBlastCooldown > 0) f.kiBlastCooldown = Math.max(0, f.kiBlastCooldown - dt);
            if (f.cooldownU > 0) f.cooldownU = Math.max(0, f.cooldownU - dt);
            if (f.cooldownUFlash > 0) f.cooldownUFlash = Math.max(0, f.cooldownUFlash - dt);
            if (f.cooldownI > 0) f.cooldownI = Math.max(0, f.cooldownI - dt);
            if (f.cooldownIFlash > 0) f.cooldownIFlash = Math.max(0, f.cooldownIFlash - dt);
            if (f.cooldownO > 0) f.cooldownO = Math.max(0, f.cooldownO - dt);
            if (f.cooldownOFlash > 0) f.cooldownOFlash = Math.max(0, f.cooldownOFlash - dt);
            if (f.artificialMoonTimer > 0) f.artificialMoonTimer = Math.max(0, f.artificialMoonTimer - dt);
            if (f.barreiraTimer > 0) {
                f.barreiraTimer = Math.max(0, f.barreiraTimer - dt);
                if (f.barreiraTimer <= 0) f.barreiraCelestial = false;
            }
            if (f.sonicBarrierTimer > 0) {
                f.sonicBarrierTimer = Math.max(0, f.sonicBarrierTimer - dt);
            }
            if (f.autoDodgeCooldown > 0) f.autoDodgeCooldown = Math.max(0, f.autoDodgeCooldown - dt);
            if (f.lentidaoTemporalTimer > 0) f.lentidaoTemporalTimer = Math.max(0, f.lentidaoTemporalTimer - dt);
            if (f.dropShieldTimer > 0) {
                f.dropShieldTimer = Math.max(0, f.dropShieldTimer - dt);
                if (f.dropShieldTimer <= 0) f.dropShieldHp = 0;
            }
            if (f.dropGenkiTimer > 0) f.dropGenkiTimer = Math.max(0, f.dropGenkiTimer - dt);
            if (f.dropFrutaTimer > 0) f.dropFrutaTimer = Math.max(0, f.dropFrutaTimer - dt);
            if (f.dropKatchinTimer > 0) f.dropKatchinTimer = Math.max(0, f.dropKatchinTimer - dt);
            if (f.dropAguaTimer > 0) f.dropAguaTimer = Math.max(0, f.dropAguaTimer - dt);
            if (f.dbStealLockTimer > 0) f.dbStealLockTimer = Math.max(0, f.dbStealLockTimer - dt);
            if (f.dbPowerWishTimer > 0) {
                f.dbPowerWishTimer = Math.max(0, f.dbPowerWishTimer - dt);
                if (!f.knockedOut) f.ki = f.kiMax;
            }
            if (f.dbGtCorruptBuffTimer > 0) f.dbGtCorruptBuffTimer = Math.max(0, f.dbGtCorruptBuffTimer - dt);
            if (f.telecineseImmuneTimer > 0) f.telecineseImmuneTimer = Math.max(0, f.telecineseImmuneTimer - dt);
            if (f.disparoDuploTimer > 0) f.disparoDuploTimer = Math.max(0, f.disparoDuploTimer - dt);
            if (f.confusaoMiraTimer > 0) f.confusaoMiraTimer = Math.max(0, f.confusaoMiraTimer - dt);
            if (f.contraAtaqueBonusTimer > 0) {
                f.contraAtaqueBonusTimer = Math.max(0, f.contraAtaqueBonusTimer - dt);
                if (f.contraAtaqueBonusTimer <= 0) f.contraAtaqueBonusMult = 1.0;
            }
            if (f.estado === ESTADOS.DASH && f._prevEstadoForJetpack !== ESTADOS.DASH) {
                if (f.propulsaoAerea === "jetpack_capsule" || f.propulsaoAerea === "jetpack_rr" ||
                    f.propulsaoAerea === "propulsor_mecha" || f.propulsaoAerea === "botas_jato_rr") {
                    if (typeof DA.playSfx === "function") DA.playSfx("jetpack_thrust");
                }
            }
            f._prevEstadoForJetpack = f.estado;
            if (f.recursoOBuffTimer > 0) {
                f.recursoOBuffTimer = Math.max(0, f.recursoOBuffTimer - dt);
                if (f.recursoOBuffTimer <= 0) {
                    f.recursoODanoMult = 1.0;
                    f.recursoOFisicoMult = 1.0;
                    f.recursoOEnergiaMult = 1.0;
                    f.recursoOGuardaMult = 1.0;
                    f.recursoOVelMult = 1.0;
                    f.recursoOKnockbackRecebidoMult = 1.0;
                    f.recursoODanoRecebidoMult = 1.0;
                    f.recursoOAlcanceMult = 1.0;
                    f.recursoOVelComboMult = 1.0;
                    f.recursoOKiCargaMult = 1.0;
                    f.recursoOKiCostMult = 1.0;
                    if (f.recursoOPendingDebuff) {
                        const db = f.recursoOPendingDebuff;
                        f.recursoOPendingDebuff = null;
                        const kiLoss = db.kiPerda !== undefined ? db.kiPerda : 20;
                        const velDebuff = db.velMult || 0.88;
                        const velLossPct = Math.round((1 - velDebuff) * 100);
                        if (!(f.raca && f.raca.imuneDrenoKi)) {
                            f.ki = Math.max(0, f.ki - kiLoss);
                        }
                        f.recursoODebuffTimer = db.duracao || 2.0;
                        f.recursoODebuffVelMult = velDebuff;
                        spawnFloatingText(f.x, f.y - 68, `QUEDA DE AÇÚCAR! (-${kiLoss} KI, -${velLossPct}% VEL)`, "#f87171", 13);
                        logBattleEvent(
                            getFighterLogLabel(f),
                            getFighterLogLabel(f),
                            "Pico de Açúcar (Fim)",
                            `Queda de Açúcar (-${kiLoss} Ki, -${velLossPct}% Vel)`,
                            0,
                            0,
                            ["recursoO", "debuff"]
                        );
                    }
                }
            }
            if (f.recursoODebuffTimer > 0) {
                f.recursoODebuffTimer = Math.max(0, f.recursoODebuffTimer - dt);
                if (f.recursoODebuffTimer <= 0) {
                    f.recursoODebuffVelMult = 1.0;
                }
            }
            if (f.comboResetTimer > 0) {
                f.comboResetTimer = Math.max(0, f.comboResetTimer - dt);
                if (f.comboResetTimer <= 0) f.comboHitCounter = 0;
            }
            f.hpTrail = lerp(f.hpTrail, f.hp, clamp(4.2 * dt, 0, 1));

            if (!f.knockedOut && f.raca.kiRegenPassivo > 0 && f.estado === ESTADOS.LIVRE) {
                f.ki = Math.min(f.kiMax, f.ki + f.raca.kiRegenPassivo * dt);
            }

            // Passivas Canonicas no Loop (Zenkai & Corpo Regenerativo Majin)
            if (!gameState.matchOver && !f.knockedOut) {
                f.tempoSemDano = (f.tempoSemDano || 0) + dt;
                f.majinRegenAtiva = false;

                if (f.raca && f.raca.id === "saiyajin" && f.hpMax > 0) {
                    const cfgZ = f.raca.passivaConfig || {};
                    const lim1 = cfgZ.limiar1 !== undefined ? cfgZ.limiar1 : 0.50;
                    const lim2 = cfgZ.limiar2 !== undefined ? cfgZ.limiar2 : 0.25;
                    const hpRatio = f.hp / f.hpMax;
                    const nextTier = hpRatio < lim2 ? 2 : (hpRatio < lim1 ? 1 : 0);
                    if (nextTier > (f.zenkaiTier || 0)) {
                        const isMax = nextTier === 2;
                        const zCol = isMax ? "#f97316" : "#fde047";
                        spawnShockwave(f.x, f.y, 12, isMax ? 105 : 78, zCol, 0.28);
                        spawnImpactSparks(f.x, f.y, zCol, isMax ? 20 : 12);
                        spawnFloatingText(
                            f.x,
                            f.y - 84,
                            isMax ? "ZENKAI MÁXIMO! +12% DANO • +15% KI" : "ZENKAI! +6% DANO",
                            zCol,
                            13
                        );
                    }
                    f.zenkaiTier = nextTier;
                } else {
                    f.zenkaiTier = 0;
                }

                if (f.raca && f.raca.id === "majin" && f.hpMax > 0 && f.kiMax > 0) {
                    const cfgM = f.raca.passivaConfig || {};
                    const baseDelayM = cfgM.delaySemDano !== undefined ? cfgM.delaySemDano : 2.8;
                    const delaySemDano = (f.regenDelayOverride !== undefined && f.regenDelayOverride !== null)
                        ? f.regenDelayOverride
                        : baseDelayM;
                    const kiMinRatio = cfgM.kiMinRatio !== undefined ? cfgM.kiMinRatio : 0.30;
                    const barsMult = Math.max(1, f.hpBarsCount || 1);
                    const regenRate = (cfgM.regenHpPorSeg !== undefined ? cfgM.regenHpPorSeg : 2.0) * barsMult;
                    const teto = (cfgM.tetoHpPorLuta !== undefined ? cfgM.tetoHpPorLuta : 20) * barsMult;
                    const usado = f.regenMajinUsado || 0;

                    if (f.tempoSemDano >= delaySemDano &&
                        f.ki > f.kiMax * kiMinRatio &&
                        f.hp < f.hpMax &&
                        usado < teto) {
                        const heal = Math.min(regenRate * dt, f.hpMax - f.hp, teto - usado);
                        if (heal > 0) {
                            f.hp += heal;
                            f.regenMajinUsado = usado + heal;
                            f.majinRegenAtiva = true;
                        }
                    }
                } else if ((f.formaRegenHpPorSeg || 0) > 0 && f.hpMax > 0) {
                    const formDelay = (f.regenDelayOverride !== undefined && f.regenDelayOverride !== null)
                        ? f.regenDelayOverride
                        : 2.8;
                    if (f.tempoSemDano >= formDelay && f.hp < f.hpMax) {
                        const healForm = Math.min(f.formaRegenHpPorSeg * dt, f.hpMax - f.hp);
                        if (healForm > 0) {
                            f.hp += healForm;
                            f.majinRegenAtiva = true;
                        }
                    }
                }
            } else {
                f.majinRegenAtiva = false;
            }

            if (!gameState.matchOver && !f.knockedOut && f.kiDrainPerSec > 0 && !(f.raca && f.raca.imuneDrenoKi) && !((f.dbPowerWishTimer || 0) > 0)) {
                f.ki = Math.max(0, f.ki - f.kiDrainPerSec * dt);
                if (f.ki <= 0 && f.formaIndex > 0) {
                    const cfgO = getSkillOConfig(f);
                    if (cfgO && (cfgO.tipo === "transformacao" || cfgO.tipo === "transformacao_ramificada")) {
                        applyFighterForm(f, 0, cfgO);
                        spawnShockwave(f.x, f.y, 14, 96, "#94a3b8", 0.28);
                        spawnImpactSparks(f.x, f.y, "#cbd5e1", 18);
                        spawnFloatingText(f.x, f.y - 74, "KI ESGOTADO! RETORNOU À BASE", "#f87171", 14);
                        logBattleEvent(
                            getFighterLogLabel(f),
                            getFighterLogLabel(getOpponent(f)),
                            "TRANSFORMACAO",
                            "Ki Esgotado — Retornou à BASE",
                            0,
                            0,
                            ["transformacao"]
                        );
                    }
                }
            }

            if (!gameState.matchOver && !f.knockedOut && f.hpDrainPerSec > 0 && f.hp > 0) {
                f.hp = Math.max(1, f.hp - f.hpDrainPerSec * dt);
                if (f.hp <= 1.001 && f.formaIndex > 0) {
                    f.hp = 1;
                    const cfgO = getSkillOConfig(f);
                    if (cfgO && (cfgO.tipo === "transformacao" || cfgO.tipo === "transformacao_ramificada")) {
                        applyFighterForm(f, 0, cfgO);
                        if (typeof DA.playSfx === "function") DA.playSfx("transform", { revert: true });
                        spawnShockwave(f.x, f.y, 14, 96, "#ef4444", 0.28);
                        spawnImpactSparks(f.x, f.y, "#fca5a5", 18);
                        spawnFloatingText(f.x, f.y - 74, "LIMITE DO KAIOKEN! RETORNOU À BASE", "#f87171", 14);
                        logBattleEvent(
                            getFighterLogLabel(f),
                            getFighterLogLabel(getOpponent(f)),
                            "TRANSFORMACAO",
                            "Limite de HP do Kaioken (1 HP) — Retornou à BASE",
                            0,
                            0,
                            ["transformacao"]
                        );
                    }
                }
            }
        }

        updateTeam2v2(dt);
        updateFusionSystem(dt);
        if ((gameState.timeFreezeOverlayTimer || 0) > 0) {
            gameState.timeFreezeOverlayTimer = Math.max(0, gameState.timeFreezeOverlayTimer - dt);
        }
        if (gameState.timeFreezePulse) {
            gameState.timeFreezePulse.life -= dt;
            if (gameState.timeFreezePulse.life <= 0) gameState.timeFreezePulse = null;
        }
        if (gameState.bodyChangeBeam) {
            gameState.bodyChangeBeam.life -= dt;
            if (gameState.bodyChangeBeam.life <= 0) gameState.bodyChangeBeam = null;
        }
        if (gameState.transmuteBeam) {
            gameState.transmuteBeam.life -= dt;
            if (gameState.transmuteBeam.life <= 0) gameState.transmuteBeam = null;
        }
        if (gameState.iceFreezeBeam) {
            gameState.iceFreezeBeam.life -= dt;
            if (gameState.iceFreezeBeam.life <= 0) gameState.iceFreezeBeam = null;
        }

        if (gameState.matchOver || gameState.beamClash) {
            for (const f of allFighters) {
                if (!f) continue;
                if (gameState.matchOver && !f.knockedOut && f.estado === ESTADOS.CARREGANDO_KI) {
                    f.estado = ESTADOS.LIVRE;
                }
                updateDefenseRegen(f, dt);
            }
            return;
        }

        // Gatilho de início (autoBranchOnStart) & Absorções Progressivas do Super Buu (autoBuuAbsorptionsByBar)
        if (gameState.story && gameState.story.active && !gameState.story.dialogueActive && e && !e.knockedOut && e.hp > 0) {
            if (!gameState.story.bossStartBranchTriggered) {
                triggerStoryAutoBranchOnStart();
            }
            const storyEpBuu = typeof DA.getStoryEpisode === "function"
                ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
                : null;
            const rulesBuu = storyEpBuu && storyEpBuu.regrasEspeciais;
            if (rulesBuu && rulesBuu.autoBuuAbsorptionsByBar) {
                const barSize = e.hpBarSize || 100;
                const stage = gameState.story.buuAbsorbStage || 0;
                const cfgBuu = getSkillOConfig(e);
                const ramosBuu = (cfgBuu && cfgBuu.ramos) ? cfgBuu.ramos : null;
                const prepareBuuForTransform = () => {
                    cancelGenkiChargeIfInterrupted(e);
                    clearElasticArm(e, true);
                    e.estado = ESTADOS.LIVRE;
                    e.hitstunTimer = 0;
                    e.knockbackTimer = 0;
                    e.stunTimer = 0;
                    e.vx = 0;
                    e.vy = 0;
                };

                if (stage < 2 && e.hp <= barSize && ramosBuu && ramosBuu.u) {
                    gameState.story.buuAbsorbStage = 2;
                    prepareBuuForTransform();
                    const nextForma = applyFighterForm(e, ramosBuu.u.formIndex, cfgBuu);
                    if (nextForma) {
                        if (typeof DA.playSfx === "function") DA.playSfx("branch_select");
                        applyTransformVictoryEffects(e, p, nextForma, cfgBuu, {
                            branchLabel: "Absorção Máxima (Chefe)",
                            customBannerText: "ABSORÇÃO MÁXIMA! SUPER BUUHAN!"
                        });
                    }
                } else if (stage < 1 && e.hp <= 2 * barSize && ramosBuu && ramosBuu.k) {
                    gameState.story.buuAbsorbStage = 1;
                    prepareBuuForTransform();
                    const nextForma = applyFighterForm(e, ramosBuu.k.formIndex, cfgBuu);
                    if (nextForma) {
                        if (typeof DA.playSfx === "function") DA.playSfx("branch_select");
                        applyTransformVictoryEffects(e, p, nextForma, cfgBuu, {
                            branchLabel: "Absorção (Chefe)",
                            customBannerText: "ABSORÇÃO! SUPER BUUTENKS!"
                        });
                    }
                }
            }
        }

        // Gatilho de Chefe do Modo História na 2ª barra de HP (Oozaru, Próxima Forma ou Forma Máxima)
        if (gameState.story && gameState.story.active && !gameState.story.bossTransformTriggered && !gameState.story.bossOozaruTriggered && e && !e.knockedOut && e.hp > 0) {
            const storyEp = typeof DA.getStoryEpisode === "function"
                ? DA.getStoryEpisode(gameState.story.sagaId, gameState.story.episodeIndex)
                : null;
            const rules = storyEp && storyEp.regrasEspeciais;
            const barLim = e.hpBarSize || 90;
            if (rules && e.hp <= barLim) {
                const cfgO = getSkillOConfig(e);
                const formas = (cfgO && Array.isArray(cfgO.formas)) ? cfgO.formas : [];
                const prepareBossForTransform = () => {
                    cancelGenkiChargeIfInterrupted(e);
                    clearElasticArm(e, true);
                    e.estado = ESTADOS.LIVRE;
                    e.hitstunTimer = 0;
                    e.knockbackTimer = 0;
                    e.stunTimer = 0;
                    e.vx = 0;
                    e.vy = 0;
                };

                if (rules.autoOozaruOnSecondBar) {
                    gameState.story.bossOozaruTriggered = true;
                    gameState.story.bossTransformTriggered = true;
                    const oozaruIdx = formas.findIndex((fm) => fm && (fm.nome === "OOZARU" || fm.silhueta === "oozaru"));
                    if (oozaruIdx >= 0) {
                        prepareBossForTransform();
                        const nextForma = applyFighterForm(e, oozaruIdx, cfgO);
                        if (nextForma) {
                            e.artificialMoonTimer = 6.5;
                            applyTransformVictoryEffects(e, p, nextForma, cfgO, {
                                branchLabel: "Lua Artificial (Chefe)",
                                customBannerText: "LUA ARTIFICIAL! VEGETA OOZARU!"
                            });
                        }
                    }
                } else if (rules.autoTransformOnSecondBar && formas.length > 1) {
                    const nextIdx = Math.min(formas.length - 1, (e.formaIndex || 0) + 1);
                    if (nextIdx > (e.formaIndex || 0)) {
                        gameState.story.bossTransformTriggered = true;
                        prepareBossForTransform();
                        const nextForma = applyFighterForm(e, nextIdx, cfgO);
                        if (nextForma) {
                            if (nextForma.ativaLuaArtificial) {
                                e.artificialMoonTimer = Math.max(e.artificialMoonTimer || 0, 6.5);
                            }
                            applyTransformVictoryEffects(e, p, nextForma, cfgO, {
                                branchLabel: "Ascensão de Chefe",
                                customBannerText: `${e.nome}: ${nextForma.nome}!`
                            });
                        }
                    }
                } else if (rules.autoTransformMaxOnSecondBar && formas.length > 1) {
                    const maxIdx = formas.length - 1;
                    if ((e.formaIndex || 0) < maxIdx) {
                        gameState.story.bossTransformTriggered = true;
                        prepareBossForTransform();
                        const nextForma = applyFighterForm(e, maxIdx, cfgO);
                        if (nextForma) {
                            if (nextForma.ativaLuaArtificial) {
                                e.artificialMoonTimer = Math.max(e.artificialMoonTimer || 0, 6.5);
                            }
                            applyTransformVictoryEffects(e, p, nextForma, cfgO, {
                                skipToMax: true,
                                branchLabel: "Forma Máxima (Chefe)",
                                customBannerText: `${e.nome}: ${nextForma.nome}!`
                            });
                        }
                    }
                }
            }
        }

        for (const f of allFighters) {
            if (!f || f.knockedOut || f.estado === ESTADOS.KO) continue;
            if (f.estado === ESTADOS.KNOCKBACK) {
                f.knockbackTimer -= dt;
                if (f.knockbackTimer <= 0) {
                    f.estado = ESTADOS.LIVRE;
                    f.isSlamFalling = false;
                    spawnShockwave(f.x, f.y, 10, 46, f.raca.corAura, 0.2);
                }
            } else if (f.estado === ESTADOS.HITSTUN) {
                f.hitstunTimer -= dt;
                if (f.hitstunTimer <= 0) {
                    f.hitstunTimer = 0;
                    f.comboHitsTaken = 0;
                    f.estado = ESTADOS.LIVRE;
                }
            } else if (f.estado === ESTADOS.ATORDOADO) {
                f.stunTimer -= dt;
                if (f.stunTimer <= 0) {
                    const endedPetrified = (f.petrificadoTimer || 0) > 0;
                    f.petrificadoTimer = 0;
                    f.cegadoTimer = 0;
                    f.estado = ESTADOS.LIVRE;
                    if (endedPetrified) {
                        spawnImpactSparks(f.x, f.y, "#cbd5e1", 18);
                    }
                    spawnShockwave(f.x, f.y, 8, 42, endedPetrified ? "#cbd5e1" : "#f8fafc", 0.18);
                }
            }
        }

        for (const f of allFighters) {
            if (!f) continue;
            const opp = getOpponent(f);
            updateGrabSequence(f, dt);
            updateHeavySpinAttack(f, opp, dt);
            updateMeleeAttack(f, opp, dt);
            updateElasticArm(f, opp, dt);
            updateSpecialsI(f, opp, dt);
            flushPendingAttemptIfInterrupted(f);
        }

        for (const f of allFighters) {
            if (!f) continue;
            const opp = getOpponent(f);
            if (!f.knockedOut && f.estado !== ESTADOS.KO) {
                if (isFighterHumanControlled(f)) {
                    const fSlot = getFighterSlot(f);
                    updateHumanFighterInputState(f, opp, inputControllers[fSlot], fSlot, dt);
                } else {
                    updateAIFighterState(f, dt);
                }
            }
            updateDefenseRegen(f, dt);
            applySaiyajinChargeTremor(f, opp, dt);
            if (typeof DA.updateCombatMood === "function") {
                DA.updateCombatMood(f, opp, dt);
            }
            if (!f.knockedOut && f.estado !== ESTADOS.KO) {
                const curKi = f.ki || 0;
                const curThresh = curKi >= 80 ? 80 : (curKi >= 50 ? 50 : 0);
                if (curThresh > (f.lastKiThreshold || 0)) {
                    if (f._kiThresholdInitialized || curKi < (f.kiMax || 100) * 0.99) {
                        f.kiFlashTimer = 0.28;
                        f.kiFlashColor = curThresh >= 80 ? "#facc15" : "#38bdf8";
                    }
                }
                f.lastKiThreshold = curThresh;
                f._kiThresholdInitialized = true;
            }
        }

        if (gameState.comboHUD.timer > 0) {
            gameState.comboHUD.timer -= dt;
            gameState.comboHUD.popScale = lerp(gameState.comboHUD.popScale, 1, clamp(12 * dt, 0, 1));
            if (gameState.comboHUD.timer <= 0) {
                gameState.comboHUD.hits = 0;
                gameState.comboHUD.damage = 0;
            }
        }
        if (gameState.comboHUDP2 && gameState.comboHUDP2.timer > 0) {
            gameState.comboHUDP2.timer -= dt;
            gameState.comboHUDP2.popScale = lerp(gameState.comboHUDP2.popScale, 1, clamp(12 * dt, 0, 1));
            if (gameState.comboHUDP2.timer <= 0) {
                gameState.comboHUDP2.hits = 0;
                gameState.comboHUDP2.damage = 0;
            }
        }
    }


    // ==========================================
    // 5b. DROPS JUSTOS DE ARENA (v10.1a)
    // ==========================================
    function pickRandomArenaDrop() {
        const catalog = DROPS_ARENA ? Object.values(DROPS_ARENA) : [];
        if (!catalog.length) return null;
        let totalWeight = 0;
        for (const item of catalog) {
            totalWeight += Math.max(0, item.peso || 0);
        }
        if (totalWeight <= 0) return catalog[0];
        let roll = Math.random() * totalWeight;
        for (const item of catalog) {
            roll -= Math.max(0, item.peso || 0);
            if (roll <= 0) return item;
        }
        return catalog[catalog.length - 1];
    }

    function applyArenaDropEffect(fighter, drop) {
        if (!fighter || !drop || !drop.item) return;
        const item = drop.item;

        if (fighter.stats) {
            fighter.stats.itensColetados = (fighter.stats.itensColetados || 0) + 1;
        }
        if (fighter === gameState.player && gameState.training && gameState.training.active) {
            gameState.training.collectCount = (gameState.training.collectCount || 0) + 1;
            completeTrainingObjective("collect_item_or_ball");
            if (gameState.training.collectCount >= 2) {
                completeTrainingObjective("collect_second");
            }
        }

        let floatText = item.nome.toUpperCase();
        let resultText = `Coletou ${item.nome}`;

        switch (item.id) {
            case "semente_deuses": {
                const baseBarHp = fighter.hpBarSize || fighter.hpMax;
                const healHp = Math.round(baseBarHp * 0.22);
                const prevHp = fighter.hp;
                fighter.hp = Math.min(fighter.hpMax, fighter.hp + healHp);
                const actualHp = Math.max(0, Math.round(fighter.hp - prevHp));
                const healDef = Math.round(fighter.defesaMax * 0.35);
                const prevDef = fighter.defesa;
                fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + healDef);
                const actualDef = Math.max(0, Math.round(fighter.defesa - prevDef));
                fighter.guardHoldTime = 0;
            fighter.guardDecay = 0;
            fighter.guardDecayStacks = 0;
                if (fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                    fighter.defesaExausta = false;
                }
                floatText = `SENZU! +${actualHp} HP • +${actualDef} DEF`;
                resultText = `Coletou Semente dos Deuses (+${actualHp} HP, +${actualDef} DEF)`;
                break;
            }
            case "capsula_barreira": {
                const escudoMax = item.escudoHp || 25;
                fighter.dropShieldMax = escudoMax;
                fighter.dropShieldHp = escudoMax;
                fighter.dropShieldTimer = item.duracao || 7.0;
                const healDef = Math.round(fighter.defesaMax * 0.40);
                const prevDef = fighter.defesa;
                fighter.defesa = Math.min(fighter.defesaMax, fighter.defesa + healDef);
                const actualDef = Math.max(0, Math.round(fighter.defesa - prevDef));
                if (fighter.defesa >= fighter.raca.defesaExaustaoMin) {
                    fighter.defesaExausta = false;
                }
                floatText = `BARREIRA +${escudoMax} ESCUDO • +${actualDef} DEF`;
                resultText = `Coletou Cápsula de Barreira (Escudo ${escudoMax} HP, +${actualDef} DEF)`;
                break;
            }
            case "orbe_genki": {
                const prevKi = fighter.ki;
                fighter.ki = Math.min(fighter.kiMax, fighter.ki + 50);
                const actualKi = Math.max(0, Math.round(fighter.ki - prevKi));
                fighter.dropGenkiTimer = item.duracao || 6.0;
                floatText = `ORBE GENKI! +${actualKi} KI • -25% CUSTO`;
                resultText = `Coletou Orbe de Genki Pura (+${actualKi} Ki, +35% Carga, -25% Custo Ki 6s)`;
                break;
            }
            case "fruta_poder": {
                fighter.dropFrutaTimer = item.duracao || 7.0;
                floatText = "FRUTA DO PODER! +18% DANO (7s)";
                resultText = "Coletou Fruta da Árvore do Poder (+18% Dano 7s)";
                break;
            }
            case "fragmento_katchin": {
                fighter.dropKatchinTimer = item.duracao || 7.0;
                fighter.guardHoldTime = 0;
            fighter.guardDecay = 0;
            fighter.guardDecayStacks = 0;
                floatText = "KATCHIN! -25% DANO • -30% RECUO";
                resultText = "Coletou Fragmento de Katchin (-25% Dano HP, Imune Guard Decay, -30% Recuo 7s)";
                break;
            }
            case "agua_sagrada": {
                fighter.dropAguaTimer = item.duracao || 6.5;
                floatText = "ÁGUA SAGRADA! +18% VEL • -20% CD";
                resultText = "Coletou Água Ultra Sagrada (+18% Vel/Combo J, -20% CD U/L/Parry 6.5s)";
                break;
            }
        }

        spawnShockwave(drop.x, drop.y, 12, 92, item.cor, 0.28);
        spawnImpactSparks(drop.x, drop.y, item.corSec || "#ffffff", 22);
        spawnFloatingText(fighter.x, fighter.y - 86, floatText, item.cor, 14);
        spawnBanner(`${fighter.nome}: ${item.nome.toUpperCase()}!`, item.cor);
        if (typeof DA.playSfx === "function") DA.playSfx("drop_pickup", { itemId: item.id });
        logBattleEvent(
            getFighterLogLabel(fighter),
            "ARENA",
            item.nome,
            resultText,
            0,
            0,
            ["drop"]
        );
    }

    function damageArenaDrop(drop, dmgPts = 1, attacker = null, actionName = "Energia") {
        if (!drop || drop.phase !== "ACTIVE" || drop.hp <= 0) return false;
        drop.hp = Math.max(0, drop.hp - Math.max(1, dmgPts));
        drop.hitFlashTimer = 0.18;

        if (drop.hp > 0) {
            spawnShockwave(drop.x, drop.y, 8, 48, "#fde047", 0.18);
            spawnImpactSparks(drop.x, drop.y, "#fde047", 12);
            spawnFloatingText(drop.x, drop.y - 38, `${drop.hp}/${drop.maxHp}`, "#fde047", 12);
            return false;
        }

        const idx = Array.isArray(gameState.arenaDrops) ? gameState.arenaDrops.indexOf(drop) : -1;
        if (idx >= 0) {
            gameState.arenaDrops.splice(idx, 1);
        }

        const item = drop.item || {};
        spawnShockwave(drop.x, drop.y, 14, 110, "#f97316", 0.30);
        spawnShockwave(drop.x, drop.y, 8, 72, "#ffffff", 0.22);
        spawnImpactSparks(drop.x, drop.y, item.cor || "#fb923c", 28);
        spawnImpactSparks(drop.x, drop.y, "#ffffff", 12);
        spawnFloatingText(drop.x, drop.y - 52, "DROP NEGADO!", "#f97316", 16);
        if (typeof DA.playSfx === "function") DA.playSfx("drop_destroy");

        logBattleEvent(
            getFighterLogLabel(attacker),
            "ARENA",
            actionName || "Energia",
            `Negou ${item.nome || "Drop"} (DROP NEGADO!)`,
            0,
            0,
            ["drop"]
        );
        return true;
    }

    function updateArenaDrops(dt) {
        if (!Array.isArray(gameState.arenaDrops)) {
            gameState.arenaDrops = [];
        }
        const cfg = CONFIG.DROPS || {
            intervalos: { DESLIGADO: 0, NORMAL: 20.0, CAOS: 12.0 },
            telegrafiaDuracao: 2.2,
            expiracaoDuracao: 12.0,
            maxAtivos: 1,
            raioColeta: 30,
            hpDestruicao: 2
        };

        const mode = gameState.dropMode || "NORMAL";
        if (mode === "DESLIGADO" || gameState.matchOver || gameState.beamClash) {
            return;
        }

        const intervalos = cfg.intervalos || { DESLIGADO: 0, NORMAL: 20.0, CAOS: 12.0 };
        const interval = intervalos[mode] > 0 ? intervalos[mode] : 20.0;
        const maxAtivos = cfg.maxAtivos || 1;

        if (gameState.arenaDrops.length === 0) {
            if (!(gameState.dropSpawnTimer > 0)) {
                gameState.dropSpawnTimer = interval;
            }
            gameState.dropSpawnTimer -= dt;
            if (gameState.dropSpawnTimer <= 0 && gameState.arenaDrops.length < maxAtivos) {
                const item = pickRandomArenaDrop();
                if (item) {
                    const pos = typeof computeFairDropPosition === "function"
                        ? computeFairDropPosition(gameState.player, gameState.enemy)
                        : { x: CONFIG.ARENA.WIDTH * 0.5, y: 680 };
                    const telDur = cfg.telegrafiaDuracao || 2.2;
                    const hpMax = cfg.hpDestruicao || 2;
                    gameState.arenaDrops.push({
                        id: `drop_${gameState.simFrame || 0}_${Math.random().toString(36).slice(2, 6)}`,
                        itemId: item.id,
                        item,
                        x: pos.x,
                        y: pos.y,
                        phase: "TELEGRAPH",
                        phaseTimer: telDur,
                        maxPhaseTimer: telDur,
                        hp: hpMax,
                        maxHp: hpMax,
                        hitFlashTimer: 0,
                        bobPhase: Math.random() * Math.PI * 2
                    });
                    gameState.dropSpawnTimer = interval;
                    spawnShockwave(pos.x, pos.y, 12, 76, item.cor, 0.30);
                    spawnFloatingText(pos.x, pos.y - 46, `${item.nomeCurto} CHEGANDO...`, item.cor, 12);
                    if (typeof DA.playSfx === "function") DA.playSfx("drop_spawn", { itemId: item.id });
                }
            }
            return;
        }

        const p = gameState.player;
        const e = gameState.enemy;
        const raioColeta = cfg.raioColeta || 30;

        for (let i = gameState.arenaDrops.length - 1; i >= 0; i--) {
            const drop = gameState.arenaDrops[i];
            if (!drop) {
                gameState.arenaDrops.splice(i, 1);
                continue;
            }
            if (drop.hitFlashTimer > 0) {
                drop.hitFlashTimer = Math.max(0, drop.hitFlashTimer - dt);
            }
            drop.phaseTimer -= dt;

            if (drop.phase === "TELEGRAPH") {
                if (drop.phaseTimer <= 0) {
                    const expDur = cfg.expiracaoDuracao || 12.0;
                    drop.phase = "ACTIVE";
                    drop.phaseTimer = expDur;
                    drop.maxPhaseTimer = expDur;
                    spawnShockwave(drop.x, drop.y, 12, 82, drop.item.cor, 0.26);
                    spawnImpactSparks(drop.x, drop.y, drop.item.corSec || "#ffffff", 14);
                }
                continue;
            }

            if (drop.phase === "ACTIVE") {
                let collector = null;
                let bestDist = Infinity;
                const dropPickers = typeof getLivingFighters === "function" ? getLivingFighters() : [p, e];
                for (const f of dropPickers) {
                    if (!f || f.knockedOut || f.estado === ESTADOS.AGARRADO) continue;
                    const dist = Math.hypot(f.x - drop.x, (f.y + (f.floatOffsetY || 0)) - drop.y);
                    if (dist <= f.radius + raioColeta && dist < bestDist) {
                        bestDist = dist;
                        collector = f;
                    }
                }
                if (collector) {
                    gameState.arenaDrops.splice(i, 1);
                    applyArenaDropEffect(collector, drop);
                    continue;
                }

                if (drop.phaseTimer <= 0) {
                    spawnShockwave(drop.x, drop.y, 18, 52, "rgba(148, 163, 184, 0.7)", 0.22);
                    gameState.arenaDrops.splice(i, 1);
                }
            }
        }
    }

    // ==========================================
    // 5c. MODO CORRIDA PELAS 7 ESFERAS DO DRAGÃO 2.0 (v13.6a)
    // ==========================================
    function isNamekDragonArena() {
        return gameState.arenaId === "namekusei" || gameState.arenaId === "namekusei_chamas";
    }

    function getActiveDragonType() {
        return isNamekDragonArena() ? "PORUNGA" : "SHENLONG";
    }

    function getDragonBallPhysicsRadius() {
        const cfg = CONFIG.DRAGON_BALLS || {};
        const baseR = cfg.raioFisica || 18;
        const scale = isNamekDragonArena() ? (cfg.namekRadiusScale || 1.20) : 1.0;
        return baseR * scale;
    }

    function getDragonBallPickupRadius() {
        const cfg = CONFIG.DRAGON_BALLS || {};
        const baseR = cfg.raioColeta || 26;
        const scale = isNamekDragonArena() ? (cfg.namekRadiusScale || 1.20) : 1.0;
        return baseR * scale;
    }

    function syncTeamDragonBalls(teamFilter = null) {
        if (!gameState.dbTeamBalls || typeof gameState.dbTeamBalls !== "object") {
            gameState.dbTeamBalls = { A: [], B: [] };
        }
        const allFighters = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);

        const teams = teamFilter ? [teamFilter] : ["A", "B"];
        for (const tKey of teams) {
            const rawList = Array.isArray(gameState.dbTeamBalls[tKey]) ? gameState.dbTeamBalls[tKey] : [];
            const uniq = [];
            for (const s of rawList) {
                const n = Number(s);
                if (n >= 1 && n <= 7 && !uniq.includes(n)) uniq.push(n);
            }
            uniq.sort((a, b) => a - b);
            gameState.dbTeamBalls[tKey] = uniq;

            for (const f of allFighters) {
                if (!f) continue;
                const fTeam = f.team || (f === gameState.enemy ? "B" : "A");
                if (fTeam !== tKey) continue;
                f.dragonBallsHeld = uniq.slice();
                if (f.stats) {
                    f.stats.esferasFinais = uniq.length;
                }
            }
        }
    }

    function syncFinalDragonBallStats() {
        if (gameState.dragonBallMode) {
            syncTeamDragonBalls();
            return;
        }
        const all = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        for (const f of all) {
            if (f && f.stats) {
                f.stats.esferasFinais = Array.isArray(f.dragonBallsHeld) ? f.dragonBallsHeld.length : 0;
            }
        }
    }

    function createDbContainer(x, y, visualType, hasBall, ballNumber = null) {
        const r = (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.containerRadius) || 28;
        const minX = CONFIG.ARENA.WALL_MARGIN + r + 16;
        const maxX = CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN - r - 16;
        const minY = CONFIG.ARENA.CEILING_MARGIN + r + 20;
        const maxY = CONFIG.ARENA.GROUND_Y - r;
        const id = gameState.dbNextContainerId || 1;
        gameState.dbNextContainerId = id + 1;
        return {
            id,
            x: clamp(x, minX, maxX),
            y: clamp(y, minY, maxY),
            vx: 0,
            vy: 0,
            radius: r,
            hp: 1,
            visualType: visualType === "rocha" ? "rocha" : "caixa_rr",
            hasBall: Boolean(hasBall),
            ballNumber: hasBall && ballNumber ? ballNumber : null,
            broken: false,
            brokenAt: 0
        };
    }

    function spawnDragonBallLiveMapCycle(isInitial = true) {
        if (!gameState.dragonBallMode) return;
        const cfg = CONFIG.DRAGON_BALLS || {};
        gameState.dbRuleEra = ["PADRAO", "CLASSICO", "GT_CORROMPIDO"].includes(gameState.dbRuleEra)
            ? gameState.dbRuleEra
            : "PADRAO";
        gameState.dbEndMode = ["DESEJOS", "VITORIA_INSTANTANEA"].includes(gameState.dbEndMode)
            ? gameState.dbEndMode
            : "DESEJOS";

        const isCorrupted = gameState.dbRuleEra === "GT_CORROMPIDO";
        const rBall = getDragonBallPhysicsRadius();
        const rCont = cfg.containerRadius || 28;
        const groundContY = CONFIG.ARENA.GROUND_Y - rCont;

        if (!Array.isArray(gameState.dragonBalls)) gameState.dragonBalls = [];
        gameState.dragonBalls.length = 0;
        if (!Array.isArray(gameState.dbContainers)) gameState.dbContainers = [];
        gameState.dbContainers.length = 0;
        if (!Array.isArray(gameState.dragonBallSpawnQueue)) gameState.dragonBallSpawnQueue = [];
        gameState.dragonBallSpawnQueue.length = 0;

        for (let s = 1; s <= 7; s++) {
            gameState.dragonBalls.push({
                stars: s,
                state: "UNSPAWNED",
                owner: null,
                x: CONFIG.ARENA.WIDTH * 0.5,
                y: 680,
                vx: 0,
                vy: 0,
                telegraphTimer: 0,
                pickupLockOwner: null,
                pickupLockTimer: 0,
                lastDroppedFrom: null,
                rebateSfxCooldown: 0,
                bobPhase: (s - 1) * 0.9,
                corrupted: isCorrupted,
                purified: !isCorrupted,
                containerId: null
            });
        }

        const shuffledStars = shuffleArray([1, 2, 3, 4, 5, 6, 7]);
        const freeStars = shuffledStars.slice(0, 3);
        const containerStars = shuffledStars.slice(3, 5);
        const queueStars = shuffledStars.slice(5, 7);

        // 3 Esferas soltas em pontos equilibrados da arena (longe do centro imediato)
        const freeSpots = [
            { x: 1200 + (Math.random() - 0.5) * 140, y: 310 + (Math.random() - 0.5) * 50 },
            { x: 370 + (Math.random() - 0.5) * 80, y: 540 + (Math.random() - 0.5) * 80 },
            { x: 2030 + (Math.random() - 0.5) * 80, y: 540 + (Math.random() - 0.5) * 80 }
        ];
        for (let i = 0; i < freeStars.length; i++) {
            const s = freeStars[i];
            const ball = gameState.dragonBalls.find((b) => b && b.stars === s);
            const spot = freeSpots[i];
            if (ball && spot) {
                ball.state = "FREE";
                ball.x = clamp(spot.x, CONFIG.ARENA.WALL_MARGIN + rBall + 24, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN - rBall - 24);
                ball.y = clamp(spot.y, CONFIG.ARENA.CEILING_MARGIN + rBall + 24, CONFIG.ARENA.GROUND_Y - rBall - 40);
                ball.vx = 0;
                ball.vy = 0;
            }
        }

        // 4 Contêineres simétricos: 2 reais (1 na ala esquerda, 1 na ala direita) + 2 iscas falsas
        const leftSlots = shuffleArray([310 + (Math.random() - 0.5) * 40, 680 + (Math.random() - 0.5) * 40]);
        const rightSlots = shuffleArray([1720 + (Math.random() - 0.5) * 40, 2090 + (Math.random() - 0.5) * 40]);
        const visualOrder = shuffleArray(["caixa_rr", "rocha", "caixa_rr", "rocha"]);

        const contSpecs = [
            { x: leftSlots[0], y: groundContY, hasBall: true, ballNumber: containerStars[0], visualType: visualOrder[0] },
            { x: leftSlots[1], y: groundContY, hasBall: false, ballNumber: null, visualType: visualOrder[1] },
            { x: rightSlots[0], y: groundContY, hasBall: true, ballNumber: containerStars[1], visualType: visualOrder[2] },
            { x: rightSlots[1], y: groundContY, hasBall: false, ballNumber: null, visualType: visualOrder[3] }
        ];
        for (const spec of contSpecs) {
            const c = createDbContainer(spec.x, spec.y, spec.visualType, spec.hasBall, spec.ballNumber);
            gameState.dbContainers.push(c);
            if (spec.hasBall && spec.ballNumber) {
                const ball = gameState.dragonBalls.find((b) => b && b.stars === spec.ballNumber);
                if (ball) {
                    ball.state = "IN_CONTAINER";
                    ball.containerId = c.id;
                    ball.x = c.x;
                    ball.y = c.y;
                }
            }
        }

        gameState.dragonBallSpawnQueue = queueStars;
        gameState.dragonBallSpawnTimer = 7.5;
        syncTeamDragonBalls();

        if (!isInitial) {
            if (typeof DA.playSfx === "function") DA.playSfx("radar_ping");
            spawnBanner("NOVO CICLO: 7 ESFERAS ESPALHADAS!", "#fde047");
        }
    }

    function damageDbContainer(container, attacker = null, actionName = "Ataque") {
        if (!gameState.dragonBallMode || !container || container.broken) return false;
        container.hp = (container.hp || 1) - 1;
        if (container.hp > 0) return false;

        container.broken = true;
        container.brokenAt = gameState.time || 0;

        const cx = container.x;
        const cy = container.y;
        const isRock = container.visualType === "rocha";

        if (typeof spawnImpactDebris === "function") {
            spawnImpactDebris(cx, cy, isRock ? 10 : 8, 1.0);
        }

        if (container.hasBall && container.ballNumber) {
            if (typeof DA.playSfx === "function") DA.playSfx("crate_break");
            const ball = Array.isArray(gameState.dragonBalls)
                ? gameState.dragonBalls.find((b) => b && b.stars === container.ballNumber)
                : null;
            if (ball) {
                const isCorrupted = gameState.dbRuleEra === "GT_CORROMPIDO";
                const centerDir = cx < CONFIG.ARENA.WIDTH * 0.5 ? 1 : -1;
                ball.state = "FREE";
                ball.containerId = null;
                ball.owner = null;
                ball.x = cx;
                ball.y = Math.max(CONFIG.ARENA.CEILING_MARGIN + 32, cy - 14);
                ball.vx = centerDir * (115 + Math.random() * 90);
                ball.vy = -(390 + Math.random() * 110);
                ball.pickupLockOwner = null;
                ball.pickupLockTimer = 0.22;
                ball.lastDroppedFrom = null;
                ball.corrupted = isCorrupted;
                ball.purified = !isCorrupted;
            }
            spawnShockwave(cx, cy, 12, 92, "#fde047", 0.30);
            spawnImpactSparks(cx, cy, "#fde047", 20);
            spawnFloatingText(cx, cy - 56, `ESFERA ${container.ballNumber}★!`, "#fde047", 15);
            logBattleEvent(
                attacker ? getFighterLogLabel(attacker) : "ARENA",
                isRock ? "Rocha Selada" : "Caixa RR",
                actionName || "Quebra",
                `Quebrou e revelou Esfera ${container.ballNumber}★`,
                0,
                0,
                ["esfera", "conteiner"]
            );
        } else {
            if (typeof DA.playSfx === "function") DA.playSfx("crate_empty");
            spawnShockwave(cx, cy, 10, 68, "#94a3b8", 0.24);
            for (let k = 0; k < 16; k++) {
                gameState.dustParticles.push({
                    x: cx + (Math.random() - 0.5) * 44,
                    y: cy + (Math.random() - 0.5) * 32,
                    vx: (Math.random() - 0.5) * 260,
                    vy: -60 - Math.random() * 190,
                    size: 10 + Math.random() * 16,
                    life: 0.45 + Math.random() * 0.35,
                    maxLife: 0.80
                });
            }
            spawnFloatingText(cx, cy - 48, daT("combat.emptyCrate"), "#cbd5e1", 15);
            logBattleEvent(
                attacker ? getFighterLogLabel(attacker) : "ARENA",
                isRock ? "Rocha Falsa" : "Caixa Falsa",
                actionName || "Quebra",
                "Isca Falsa — VAZIA!",
                0,
                0,
                ["esfera", "isca"]
            );
        }
        return true;
    }

    function checkAttackHitDbContainers(cx, cy, radius, attacker = null, actionName = "Ataque", hitSet = null) {
        if (!gameState.dragonBallMode || !Array.isArray(gameState.dbContainers) || gameState.dbContainers.length === 0) {
            return false;
        }
        let hitAny = false;
        for (const c of gameState.dbContainers) {
            if (!c || c.broken) continue;
            if (hitSet && hitSet.has(c.id)) continue;
            const cRad = c.radius || 28;
            if (Math.hypot(c.x - cx, c.y - cy) <= radius + cRad) {
                if (hitSet) hitSet.add(c.id);
                if (damageDbContainer(c, attacker, actionName)) hitAny = true;
            }
        }
        return hitAny;
    }

    function checkSegmentHitDbContainers(x1, y1, x2, y2, halfWidth, attacker = null, actionName = "Ataque", hitSet = null) {
        if (!gameState.dragonBallMode || !Array.isArray(gameState.dbContainers) || gameState.dbContainers.length === 0) {
            return false;
        }
        let hitAny = false;
        for (const c of gameState.dbContainers) {
            if (!c || c.broken) continue;
            if (hitSet && hitSet.has(c.id)) continue;
            const cRad = c.radius || 28;
            if (pointToSegmentDist(c.x, c.y, x1, y1, x2, y2) <= halfWidth + cRad) {
                if (hitSet) hitSet.add(c.id);
                if (damageDbContainer(c, attacker, actionName)) hitAny = true;
            }
        }
        return hitAny;
    }

    function purifyDragonBallIfCorrupted(ball, attacker = null) {
        if (!gameState.dragonBallMode || gameState.dbRuleEra !== "GT_CORROMPIDO") return false;
        if (!ball || !ball.corrupted) return false;
        const cfg = CONFIG.DRAGON_BALLS || {};
        const kiBonus = cfg.gtPurifyKiBonus !== undefined ? cfg.gtPurifyKiBonus : 15;
        ball.corrupted = false;
        ball.purified = true;
        if (attacker && !attacker.knockedOut && attacker.kiMax > 0) {
            attacker.ki = Math.min(attacker.kiMax, (attacker.ki || 0) + kiBonus);
        }
        if (attacker && attacker.raca && attacker.raca.id === "dragao_maligno") {
            const durNeg = (attacker.raca.passivaConfig && attacker.raca.passivaConfig.gtCorruptDanoDur) || 6.0;
            attacker.dbDragonNegBuffTimer = Math.max(attacker.dbDragonNegBuffTimer || 0, durNeg);
            spawnFloatingText(attacker.x, attacker.y - 106, "ENERGIA NEGATIVA! +10% DANO (6s)", "#c084fc", 13);
        }
        spawnShockwave(ball.x, ball.y, 10, 74, "#38bdf8", 0.26);
        spawnImpactSparks(ball.x, ball.y, "#bae6fd", 18);
        spawnFloatingText(ball.x, ball.y - 46, `PURIFICADA! +${kiBonus} KI`, "#38bdf8", 13);
        if (attacker) {
            logBattleEvent(
                getFighterLogLabel(attacker),
                `Esfera ${ball.stars}★`,
                "Purificação GT",
                `Purificou Esfera ${ball.stars}★ (+${kiBonus} Ki)`,
                0,
                0,
                ["esfera", "gt"]
            );
        }
        return true;
    }

    function dropDragonBallsFromFighter(fighter, fighterKey, count = 1, reasonLabel = "Impacto", opts = null) {
        if (!gameState.dragonBallMode || !fighter) return 0;
        if (gameState.shenlongSequence && gameState.shenlongSequence.active) return 0;
        if (gameState.dbWishState && gameState.dbWishState.active) return 0;

        const safeOpts = (opts && typeof opts === "object") ? opts : {};
        if (safeOpts.respectStealLock && (fighter.dbStealLockTimer || 0) > 0) {
            return 0;
        }

        const teamKey = (fighter.team === "B" || fighterKey === "p2") ? "B" : "A";
        if (!gameState.dbTeamBalls || typeof gameState.dbTeamBalls !== "object") {
            gameState.dbTeamBalls = { A: [], B: [] };
        }
        const teamList = Array.isArray(gameState.dbTeamBalls[teamKey]) ? gameState.dbTeamBalls[teamKey] : [];
        if (teamList.length === 0) return 0;

        const cfg = CONFIG.DRAGON_BALLS || {};
        const r = getDragonBallPhysicsRadius();
        const lockDur = cfg.pickupLockDuracao !== undefined ? cfg.pickupLockDuracao : 0.60;
        const stealLockDur = cfg.stealLockDuracao !== undefined ? cfg.stealLockDuracao : 1.5;
        const minX = CONFIG.ARENA.WALL_MARGIN + r;
        const maxX = CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN - r;
        const minY = CONFIG.ARENA.CEILING_MARGIN + r;
        const maxY = CONFIG.ARENA.GROUND_Y - r;
        const fKey = teamKey === "B" ? "p2" : "p1";

        const targetCount = Math.max(0, Math.min(Math.floor(count || 1), teamList.length));
        const droppedStars = [];

        for (let i = 0; i < targetCount; i++) {
            const stars = teamList.pop();
            if (!stars) continue;
            const ball = Array.isArray(gameState.dragonBalls)
                ? gameState.dragonBalls.find((b) => b && b.stars === stars)
                : null;
            if (!ball) continue;

            const centerDir = fighter.x < CONFIG.ARENA.WIDTH * 0.5 ? 1 : -1;
            const spreadSign = (droppedStars.length % 2 === 0) ? centerDir : -centerDir;
            ball.state = "FREE";
            ball.owner = null;
            ball.x = clamp(fighter.x + spreadSign * (14 + droppedStars.length * 10), minX, maxX);
            ball.y = clamp(fighter.y + (fighter.floatOffsetY || 0) - 18, minY, maxY);
            ball.vx = spreadSign * (185 + Math.random() * 145);
            ball.vy = -(310 + Math.random() * 115);
            ball.pickupLockOwner = fKey;
            ball.pickupLockTimer = lockDur;
            ball.lastDroppedFrom = fKey;
            droppedStars.push(stars);
        }

        if (droppedStars.length > 0) {
            syncTeamDragonBalls(teamKey);
            if (safeOpts.respectStealLock || gameState.dbRuleEra === "CLASSICO") {
                fighter.dbStealLockTimer = Math.max(fighter.dbStealLockTimer || 0, stealLockDur);
            }
            const fy = fighter.y + (fighter.floatOffsetY || 0);
            if (typeof DA.playSfx === "function") DA.playSfx("esfera_drop");
            spawnShockwave(fighter.x, fy, 12, 86, "#f59e0b", 0.25);
            spawnImpactSparks(fighter.x, fy, "#fde047", 18);
            const dropTxt = droppedStars.length > 1
                ? `${droppedStars.length} ESFERAS DERRUBADAS!`
                : "ESFERA DERRUBADA!";
            spawnFloatingText(fighter.x, fighter.y - 86, dropTxt, "#f59e0b", 15);
            logBattleEvent(
                getFighterLogLabel(fighter),
                getFighterLogLabel(getOpponent(fighter)),
                reasonLabel || "Esfera Derrubada",
                droppedStars.length > 1
                    ? `Derrubou ${droppedStars.length} Esferas (${droppedStars.map((s) => `${s}★`).join(", ")})`
                    : `Derrubou Esfera ${droppedStars[0]}★`,
                0,
                0,
                ["esfera"]
            );
        }

        return droppedStars.length;
    }

    function reboundDragonBall(ball, nx, ny, impulse, attacker = null, actionLabel = "Energia") {
        if (!gameState.dragonBallMode || !ball || ball.state !== "FREE") return false;
        const mag = Math.hypot(nx, ny) || 1;
        const ux = nx / mag;
        const uy = ny / mag;

        ball.vx += ux * impulse;
        ball.vy += uy * impulse - 140;

        const maxSpd = 1450;
        const curSpd = Math.hypot(ball.vx, ball.vy);
        if (curSpd > maxSpd) {
            const s = maxSpd / curSpd;
            ball.vx *= s;
            ball.vy *= s;
        }

        spawnImpactSparks(ball.x, ball.y, "#fde047", 14);
        spawnShockwave(ball.x, ball.y, 8, 52, "#f59e0b", 0.18);
        if ((ball.rebateSfxCooldown || 0) <= 0) {
            ball.rebateSfxCooldown = 0.18;
            spawnFloatingText(ball.x, ball.y - 34, "REBATIDA!", "#fde047", 11);
            if (typeof DA.playSfx === "function") DA.playSfx("esfera_rebate");
        }
        return true;
    }

    function finishMatchByShenlong(winnerKey) {
        if (gameState.matchOver) return;
        const p = gameState.player;
        const e = gameState.enemy;
        const isP1Win = winnerKey === "p1" || winnerKey === "A";
        const winner = isP1Win ? p : e;
        const loser = isP1Win ? e : p;
        const dragonName = (gameState.shenlongSequence && gameState.shenlongSequence.dragonType) || getActiveDragonType();

        if (gameState.shenlongSequence) {
            gameState.shenlongSequence.active = false;
            gameState.shenlongSequence.timer = 0;
        }

        syncFinalDragonBallStats();
        gameState.beamClash = null;
        gameState.matchOver = true;
        gameState.winReason = "SHENLONG_7_ESFERAS";
        gameState.endReason = "SHENLONG_7_ESFERAS";
        gameState.koTimer = 0;
        gameState.koMenuReady = true;
        if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("victory");
        clearAllInputs();

        const all = typeof getActiveFighters === "function" ? getActiveFighters() : [p, e].filter(Boolean);
        for (const f of all) {
            if (!f) continue;
            f.aiChargingKi = false;
            if (f.estado === ESTADOS.BEAM_CLASH || f.estado === ESTADOS.CARREGANDO_KI) {
                f.estado = ESTADOS.LIVRE;
            }
        }

        const winName = winner ? winner.nome : (isP1Win ? "P1" : "P2");
        if (gameState.selectedMode === "TORNEIO") {
            const m = getCurrentTournamentMatch();
            if (m) {
                applyTournamentMatchResult(
                    m,
                    isP1Win ? 1 : 2,
                    "SHENLONG_7_ESFERAS",
                    gameState.matchTimeElapsed || 0,
                    p && p.hpMax > 0 ? (p.hp / p.hpMax) * 100 : 0,
                    e && e.hpMax > 0 ? (e.hp / e.hpMax) * 100 : 0
                );
            }
            const isChamp = Boolean(gameState.tournament && gameState.tournament.champion);
            if (m && m.winner && m.winner.isHuman) gameState.placar.vitorias += 1;
            else if (m && m.loser && m.loser.isHuman) gameState.placar.derrotas += 1;
            gameState.matchResult = isChamp ? `CAMPEÃO: ${winName}!` : `${winName} INVOCOU ${dragonName}!`;
        } else if (gameState.selectedMode === "MODO_2V2") {
            const sub2 = gameState.team2v2 ? normalizeTeam2v2SubMode(gameState.team2v2.subMode) : "P1_AI_VS_CPU";
            if (sub2 !== "CPU_VS_CPU") {
                if (isP1Win) {
                    gameState.placar.vitorias += 1;
                    gameState.matchResult = "VITÓRIA!";
                } else {
                    gameState.placar.derrotas += 1;
                    gameState.matchResult = "DERROTA!";
                }
            } else {
                gameState.matchResult = isP1Win ? "TIME 1 VENCEU!" : "TIME 2 VENCEU!";
            }
        } else if (gameState.selectedMode === "P1_VS_P2") {
            if (isP1Win) gameState.placar.vitorias += 1;
            else gameState.placar.derrotas += 1;
            const tag = isP1Win ? "P1" : "P2";
            gameState.matchResult = `${tag} (${winName}) VENCEU!`;
        } else if (gameState.selectedMode === "CPU_VS_CPU") {
            gameState.matchResult = `${winName} VENCEU!`;
        } else if (isP1Win) {
            gameState.placar.vitorias += 1;
            gameState.matchResult = "VITÓRIA!";
            recordStoryEpisodeVictory();
        } else {
            gameState.placar.derrotas += 1;
            gameState.matchResult = "DERROTA!";
        }

        logBattleEvent(
            getFighterLogLabel(winner),
            getFighterLogLabel(loser),
            "SHENLONG_7_ESFERAS",
            `${winName} venceu invocando ${dragonName} (7/7 Esferas)`,
            0,
            0,
            ["shenlong", "esfera"]
        );
        recordSessionScore(isP1Win ? "A" : "B");
        recordMatchToProfile(isP1Win, "SHENLONG_7_ESFERAS");
        recordHpSnapshot();
        notifyUIChange();
    }

    function executeDragonWish(wishChoice) {
        const ws = gameState.dbWishState;
        if (!gameState.dragonBallMode || !ws || !ws.active) return false;

        const raw = String(wishChoice || "").toUpperCase();
        const wish = (raw === "J" || raw === "VIDA")
            ? "VIDA"
            : ((raw === "U" || raw === "GOLPE") ? "GOLPE" : "PODER");

        const teamKey = ws.team === "B" ? "B" : "A";
        const oppTeamKey = teamKey === "A" ? "B" : "A";
        const dragonName = ws.dragonType || getActiveDragonType();

        ws.chosenWish = wish;
        ws.active = false;
        ws.timer = 0;
        if (teamKey === "A") {
            gameState._matchWishesP1 = (gameState._matchWishesP1 || 0) + 1;
        }

        if (typeof DA.playSfx === "function") DA.playSfx("wish_select");

        const allFighters = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const teamMembers = allFighters.filter((f) => f && (f.team || (f === gameState.enemy ? "B" : "A")) === teamKey);
        const oppMembers = allFighters.filter((f) => f && !f.knockedOut && f.estado !== ESTADOS.KO && (f.team || (f === gameState.enemy ? "B" : "A")) === oppTeamKey);
        const summoner = teamMembers.find((f) => !f.knockedOut) || teamMembers[0] || gameState.player;

        if (wish === "VIDA") {
            let revivedAny = false;
            for (const f of teamMembers) {
                const barSize = f.hpBarSize || f.hpMax || 100;
                if (f.knockedOut || f.estado === ESTADOS.KO) {
                    revivedAny = true;
                    f.knockedOut = false;
                    f.estado = ESTADOS.LIVRE;
                    f.hp = Math.max(1, Math.round((f.hpMax || 100) * 0.60));
                    f.hpTrail = f.hp;
                    f.defesa = f.defesaMax;
                    f.defesaExausta = false;
                    f.guardHoldTime = 0;
                    f.invulnTimer = 1.0;
                    f.hitstunTimer = 0;
        f.comboHitsTaken = 0;
        f.grabStartupTimer = 0;
        f.grabStartupTarget = null;
                    f.knockbackTimer = 0;
                    f.stunTimer = 0;
                    f.vx = 0;
                    f.vy = 0;
                    f.y = Math.min(f.y, CONFIG.ARENA.GROUND_Y - 140);
                    spawnShockwave(f.x, f.y, 16, 130, "#4ade80", 0.36);
                    spawnImpactSparks(f.x, f.y, "#bbf7d0", 26);
                    spawnFloatingText(f.x, f.y - 90, "RESSURREIÇÃO! (60% HP)", "#4ade80", 16);
                } else {
                    f.hp = Math.min(f.hpMax, f.hp + barSize);
                    f.defesa = f.defesaMax;
                    f.defesaExausta = false;
                    f.guardHoldTime = 0;
                    spawnShockwave(f.x, f.y, 14, 110, "#4ade80", 0.30);
                    spawnImpactSparks(f.x, f.y, "#bbf7d0", 18);
                    spawnFloatingText(f.x, f.y - 84, "+1 BARRA HP • DEF CHEIA!", "#4ade80", 15);
                }
            }
            if (revivedAny) syncLegacyAliases();
            spawnBanner(`${dragonName}: ${daT("combat.wishGranted")}`, "#4ade80");
            logBattleEvent(
                getFighterLogLabel(summoner),
                "TIME " + teamKey,
                `Desejo (${dragonName})`,
                revivedAny ? "Vida Eterna / Ressurreição de Aliado (60% HP)" : "Vida Eterna (+1 Barra HP + DEF cheia)",
                0,
                0,
                ["shenlong", "desejo", "esfera"]
            );
        } else if (wish === "PODER") {
            const powDur = (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.powerWishDuration) || 12.0;
            for (const f of teamMembers) {
                if (f.knockedOut || f.estado === ESTADOS.KO) continue;
                const cfgO = getSkillOConfig(f);
                if (cfgO && (cfgO.tipo === "transformacao" || cfgO.tipo === "transformacao_ramificada") &&
                    Array.isArray(cfgO.formas) && cfgO.formas.length > 1) {
                    const maxIdx = cfgO.formas.length - 1;
                    if ((f.formaIndex || 0) < maxIdx) {
                        const nextForma = applyFighterForm(f, maxIdx, cfgO);
                        if (nextForma) {
                            applyTransformVictoryEffects(f, getOpponent(f), nextForma, cfgO, {
                                skipToMax: true,
                                branchLabel: `Desejo (${dragonName})`
                            });
                        }
                    }
                }
                f.ki = f.kiMax;
                f.dbPowerWishTimer = powDur;
                spawnShockwave(f.x, f.y, 16, 130, "#fde047", 0.34);
                spawnImpactSparks(f.x, f.y, "#38bdf8", 24);
                spawnFloatingText(f.x, f.y - 92, "PODER ILIMITADO! (12s)", "#fde047", 16);
            }
            spawnBanner(`${dragonName}: ${daT("combat.wishGranted")}`, "#fde047");
            logBattleEvent(
                getFighterLogLabel(summoner),
                "TIME " + teamKey,
                `Desejo (${dragonName})`,
                "Poder Ilimitado (Forma Máxima + Ki Infinito +20% Dano 12s)",
                0,
                0,
                ["shenlong", "desejo", "esfera"]
            );
        } else if (wish === "GOLPE") {
            addScreenShake(15.0, 0.42);
            for (const en of oppMembers) {
                const barDmg = Math.max(1, Math.round(en.hpBarSize || en.hpMax || 100));
                const prevHp = en.hp;
                en.hp = Math.max(0, en.hp - barDmg);
                const dealt = Math.max(0, Math.round(prevHp - en.hp));
                en.hitFlashTimer = 0.28;
                if (summoner && summoner.stats) {
                    summoner.stats.danoTotal += dealt;
                }
                if (en.stats) {
                    en.stats.danoRecebido += dealt;
                }
                if (typeof DA.spawnAreaExplosion === "function") {
                    DA.spawnAreaExplosion(en.x, en.y + (en.floatOffsetY || 0), 175, "#f59e0b", "#fef9c3", { isDragonStrike: true });
                } else {
                    spawnShockwave(en.x, en.y, 18, 160, "#fde047", 0.38);
                }
                spawnImpactSparks(en.x, en.y, "#fde047", 28);
                spawnFloatingText(en.x, en.y - 74, `GOLPE DO DRAGÃO! -${dealt}`, "#f59e0b", 18);
                if (en.hp <= 0) {
                    handleFighterKO(en);
                } else {
                    en.estado = ESTADOS.KNOCKBACK;
                    en.knockbackTimer = 0.65;
                    en.vy = -260;
                }
            }
            spawnBanner(`${dragonName}: ${daT("combat.wishGranted")}`, "#f59e0b");
            logBattleEvent(
                getFighterLogLabel(summoner),
                "TIME " + oppTeamKey,
                `Desejo (${dragonName})`,
                "Golpe do Dragão (-1 Barra HP nos inimigos)",
                0,
                0,
                ["shenlong", "desejo", "esfera"]
            );
        }

        if (!gameState.matchOver) {
            if (typeof DA.playSfx === "function") DA.playSfx("balls_scatter");
            gameState.dbTeamBalls = { A: [], B: [] };
            syncTeamDragonBalls();
            if (Array.isArray(gameState.dragonBalls)) {
                for (const b of gameState.dragonBalls) {
                    if (!b) continue;
                    b.state = "UNSPAWNED";
                    b.owner = null;
                    b.containerId = null;
                    b.pickupLockOwner = null;
                    b.pickupLockTimer = 0;
                    b.lastDroppedFrom = null;
                }
            }
            if (Array.isArray(gameState.dbContainers)) gameState.dbContainers.length = 0;
            if (Array.isArray(gameState.dragonBallSpawnQueue)) gameState.dragonBallSpawnQueue.length = 0;

            const originX = ws.summonerX || (summoner ? summoner.x : CONFIG.ARENA.WIDTH * 0.5);
            const originY = ws.summonerY || (summoner ? summoner.y : 780);
            ws.scatterArcs = [];
            for (let s = 1; s <= 7; s++) {
                const spreadAng = -Math.PI * 0.5 + (s - 4) * 0.24;
                ws.scatterArcs.push({
                    stars: s,
                    startX: originX,
                    startY: originY - 24,
                    vx: Math.cos(spreadAng) * (460 + (s % 3) * 140),
                    vy: Math.sin(spreadAng) * (760 + (s % 2) * 160),
                    t: 0,
                    duration: 1.45
                });
            }
            ws.scatterTimer = 1.65;
            ws.scatterCooldown = (cfgScatterCooldown());
            spawnFloatingText(originX, originY - 115, "AS 7 ESFERAS SE ESPALHARAM!", "#fde047", 15);
        }

        notifyUIChange();
        return true;
    }

    function cfgScatterCooldown() {
        return (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.scatterCooldown !== undefined)
            ? CONFIG.DRAGON_BALLS.scatterCooldown
            : 10.0;
    }

    function updateDragonBalls(simDt, realDt = simDt) {
        if (!gameState.dragonBallMode || gameState.matchOver) return;
        const cfg = CONFIG.DRAGON_BALLS || {};
        const seq = gameState.shenlongSequence;
        const ws = gameState.dbWishState;

        if (ws && Array.isArray(ws.scatterArcs) && ws.scatterArcs.length > 0) {
            for (const arc of ws.scatterArcs) {
                arc.t = (arc.t || 0) + realDt;
            }
            if (ws.scatterTimer > 0) {
                ws.scatterTimer = Math.max(0, ws.scatterTimer - realDt);
            }
            if (ws.scatterTimer <= 0) {
                ws.scatterArcs.length = 0;
            }
        }

        if (seq && seq.active) {
            seq.timer = Math.max(0, seq.timer - realDt);
            if (seq.timer <= 0) {
                finishMatchByShenlong(seq.winnerKey || "p1");
            }
            return;
        }

        if (ws && ws.active) {
            ws.timer = Math.max(0, (ws.timer || 0) - realDt);
            const allF = typeof getActiveFighters === "function" ? getActiveFighters() : [];
            const teamHasHuman = allF.some((f) =>
                f && (f.team || (f === gameState.enemy ? "B" : "A")) === ws.team && isFighterHumanControlled(f)
            );
            if (!teamHasHuman) {
                ws.aiDecisionDelay = Math.max(0, (ws.aiDecisionDelay || 0) - realDt);
                if (ws.aiDecisionDelay <= 0) {
                    const aiWish = typeof DA.chooseAIWish === "function" ? DA.chooseAIWish(ws.team) : "PODER";
                    executeDragonWish(aiWish);
                    return;
                }
            }
            if (ws.timer <= 0) {
                const autoWish = typeof DA.chooseAIWish === "function" ? DA.chooseAIWish(ws.team) : "PODER";
                executeDragonWish(autoWish);
            }
            return;
        }

        if (ws && ws.scatterCooldown > 0) {
            ws.scatterCooldown = Math.max(0, ws.scatterCooldown - simDt);
            if (ws.scatterCooldown <= 0) {
                ws.scatterCooldown = 0;
                spawnDragonBallLiveMapCycle(false);
            }
            return;
        }

        if (!Array.isArray(gameState.dragonBalls)) return;

        if (typeof DA.updateDbContainersPhysics === "function") {
            DA.updateDbContainersPhysics(simDt);
        }

        if (Array.isArray(gameState.dbContainers) && gameState.dbContainers.length > 0) {
            const nowT = gameState.time || 0;
            for (let cIdx = gameState.dbContainers.length - 1; cIdx >= 0; cIdx--) {
                const c = gameState.dbContainers[cIdx];
                if (c && c.broken && (nowT - (c.brokenAt || nowT)) > 0.12) {
                    gameState.dbContainers.splice(cIdx, 1);
                }
            }
        }

        // Spawner de ondas posteriores (para completar 7★ com novas caixas + isca falsa)
        if (Array.isArray(gameState.dragonBallSpawnQueue) && gameState.dragonBallSpawnQueue.length > 0 && !gameState.beamClash) {
            gameState.dragonBallSpawnTimer -= simDt;
            if (gameState.dragonBallSpawnTimer <= 0) {
                const nextStars = gameState.dragonBallSpawnQueue.shift();
                const ball = gameState.dragonBalls.find((b) => b && b.stars === nextStars);
                const pos = typeof computeFairDropPosition === "function"
                    ? computeFairDropPosition(gameState.player, gameState.enemy)
                    : { x: CONFIG.ARENA.WIDTH * 0.5, y: 680 };
                const rCont = cfg.containerRadius || 28;
                const visualA = Math.random() < 0.5 ? "caixa_rr" : "rocha";
                const visualB = visualA === "caixa_rr" ? "rocha" : "caixa_rr";
                const realOnLeft = Math.random() < 0.5;
                const offsetX = 240;
                const realX = clamp(pos.x + (realOnLeft ? -offsetX : offsetX), 180, CONFIG.ARENA.WIDTH - 180);
                const decoyX = clamp(pos.x + (realOnLeft ? offsetX : -offsetX), 180, CONFIG.ARENA.WIDTH - 180);
                const spawnY = Math.min(pos.y, CONFIG.ARENA.GROUND_Y - rCont);

                const realCont = createDbContainer(realX, spawnY, visualA, true, nextStars);
                const decoyCont = createDbContainer(decoyX, spawnY, visualB, false, null);
                if (!Array.isArray(gameState.dbContainers)) gameState.dbContainers = [];
                gameState.dbContainers.push(realCont, decoyCont);

                if (ball) {
                    ball.state = "IN_CONTAINER";
                    ball.containerId = realCont.id;
                    ball.owner = null;
                    ball.x = realCont.x;
                    ball.y = realCont.y;
                    ball.vx = 0;
                    ball.vy = 0;
                    ball.telegraphTimer = 0;
                    ball.pickupLockOwner = null;
                    ball.pickupLockTimer = 0;
                    ball.lastDroppedFrom = null;
                    ball.corrupted = gameState.dbRuleEra === "GT_CORROMPIDO";
                    ball.purified = !ball.corrupted;
                }
                if (typeof DA.playSfx === "function") DA.playSfx("radar_ping");
                spawnShockwave(realCont.x, realCont.y, 10, 64, "#fde047", 0.24);
                spawnShockwave(decoyCont.x, decoyCont.y, 10, 64, "#fde047", 0.24);
                spawnFloatingText(pos.x, Math.max(220, spawnY - 72), "NOVAS CAIXAS NA ARENA!", "#fde047", 13);
                gameState.dragonBallSpawnTimer = cfg.spawnInterval !== undefined ? cfg.spawnInterval : 8.0;
            }
        }

        const raioColeta = getDragonBallPickupRadius();
        const livingBallsFighters = typeof getLivingFighters === "function"
            ? getLivingFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const fighters = livingBallsFighters.map((f) => ({
            f,
            teamKey: f.team || (f === gameState.enemy ? "B" : "A"),
            key: (f.team === "B" || f === gameState.enemy) ? "p2" : "p1"
        }));

        for (const ball of gameState.dragonBalls) {
            if (!ball) continue;
            if (ball.rebateSfxCooldown > 0) {
                ball.rebateSfxCooldown = Math.max(0, ball.rebateSfxCooldown - simDt);
            }

            if (ball.state === "TELEGRAPH") {
                ball.telegraphTimer -= simDt;
                if (ball.telegraphTimer <= 0) {
                    ball.state = "FREE";
                    ball.telegraphTimer = 0;
                    ball.vx = 0;
                    ball.vy = 0;
                    spawnShockwave(ball.x, ball.y, 10, 66, "#fde047", 0.24);
                    spawnImpactSparks(ball.x, ball.y, "#fde047", 14);
                }
                continue;
            }

            if (ball.state === "FREE") {
                if (typeof updateDragonBallPhysics === "function") {
                    updateDragonBallPhysics(ball, simDt);
                }
                if (ball.pickupLockTimer > 0) {
                    ball.pickupLockTimer = Math.max(0, ball.pickupLockTimer - simDt);
                    if (ball.pickupLockTimer <= 0) {
                        ball.pickupLockOwner = null;
                    }
                }

                let collector = null;
                let collectorKey = null;
                let collectorTeam = null;
                let bestDist = Infinity;

                for (const item of fighters) {
                    const f = item.f;
                    const fKey = item.key;
                    if (!f || f.knockedOut || f.estado === ESTADOS.AGARRADO) continue;
                    if (ball.pickupLockOwner === fKey && ball.pickupLockTimer > 0) continue;

                    const fy = f.y + (f.floatOffsetY || 0);
                    const dist = Math.hypot(f.x - ball.x, fy - ball.y);
                    if (dist <= f.radius + raioColeta && dist < bestDist) {
                        bestDist = dist;
                        collector = f;
                        collectorKey = fKey;
                        collectorTeam = item.teamKey;
                    }
                }

                if (collector) {
                    const wasStolen = Boolean(ball.lastDroppedFrom && ball.lastDroppedFrom !== collectorKey);
                    ball.state = "HELD";
                    ball.owner = collectorKey;
                    ball.vx = 0;
                    ball.vy = 0;
                    ball.pickupLockOwner = null;
                    ball.pickupLockTimer = 0;
                    ball.lastDroppedFrom = null;

                    if (!gameState.dbTeamBalls || typeof gameState.dbTeamBalls !== "object") {
                        gameState.dbTeamBalls = { A: [], B: [] };
                    }
                    if (!Array.isArray(gameState.dbTeamBalls[collectorTeam])) {
                        gameState.dbTeamBalls[collectorTeam] = [];
                    }
                    if (!gameState.dbTeamBalls[collectorTeam].includes(ball.stars)) {
                        gameState.dbTeamBalls[collectorTeam].push(ball.stars);
                    }
                    syncTeamDragonBalls(collectorTeam);
                    const teamCount = gameState.dbTeamBalls[collectorTeam].length;

                    if (collector.stats) {
                        collector.stats.esferasColetadas = (collector.stats.esferasColetadas || 0) + 1;
                        if (wasStolen) {
                            collector.stats.esferasRoubadas = (collector.stats.esferasRoubadas || 0) + 1;
                        }
                        collector.stats.esferasFinais = teamCount;
                    }

                    // Regra GT_CORROMPIDO ao coletar esfera
                    if (gameState.dbRuleEra === "GT_CORROMPIDO") {
                        const isDarkDragon = Boolean(collector.raca && collector.raca.id === "dragao_maligno");
                        if (isDarkDragon) {
                            const durNeg = (collector.raca.passivaConfig && collector.raca.passivaConfig.gtCorruptDanoDur) || 6.0;
                            collector.dbDragonNegBuffTimer = Math.max(collector.dbDragonNegBuffTimer || 0, durNeg);
                            spawnShockwave(collector.x, collector.y, 12, 86, "#9333ea", 0.24);
                            spawnFloatingText(collector.x, collector.y - 106, "ENERGIA NEGATIVA! +10% DANO (6s)", "#c084fc", 13);
                        } else if (ball.corrupted) {
                            const isVillain = typeof DA.isVillainOrBoss === "function" && DA.isVillainOrBoss(collector);
                            if (isVillain) {
                                const dur = cfg.gtVillainBonusDuracao || 5.0;
                                collector.dbGtCorruptBuffTimer = Math.max(collector.dbGtCorruptBuffTimer || 0, dur);
                                spawnShockwave(collector.x, collector.y, 12, 82, "#a855f7", 0.24);
                                spawnFloatingText(collector.x, collector.y - 106, "CORROMPIDA! +8% DANO (5s)", "#c084fc", 13);
                            } else {
                                const drain = cfg.gtCorruptKiDrain !== undefined ? cfg.gtCorruptKiDrain : 4;
                                if (!(collector.raca && collector.raca.imuneDrenoKi)) {
                                    collector.ki = Math.max(0, (collector.ki || 0) - drain);
                                }
                                spawnShockwave(collector.x, collector.y, 10, 68, "#7e22ce", 0.22);
                                spawnFloatingText(collector.x, collector.y - 106, `ENERGIA NEGATIVA! -${drain} KI`, "#d8b4fe", 12);
                            }
                        }
                    }

                    if (typeof DA.playSfx === "function") DA.playSfx("esfera_pickup", { stars: ball.stars, stolen: wasStolen });
                    if (collector === gameState.player && gameState.training && gameState.training.active) {
                        gameState.training.collectCount = (gameState.training.collectCount || 0) + 1;
                        completeTrainingObjective("collect_item_or_ball");
                        if (gameState.training.collectCount >= 2) {
                            completeTrainingObjective("collect_second");
                        }
                    }
                    spawnShockwave(ball.x, ball.y, 12, 82, "#fde047", 0.24);
                    spawnImpactSparks(ball.x, ball.y, "#f59e0b", 18);
                    spawnFloatingText(
                        collector.x,
                        collector.y - 84,
                        wasStolen ? `ROUBADA! ESFERA ${ball.stars}★!` : `ESFERA ${ball.stars}★!`,
                        "#fde047",
                        15
                    );
                    logBattleEvent(
                        getFighterLogLabel(collector),
                        wasStolen ? getFighterLogLabel(getOpponent(collector)) : "ARENA",
                        `Esfera ${ball.stars}★`,
                        wasStolen
                            ? `Roubou Esfera ${ball.stars}★ (${teamCount}/7)`
                            : `Coletou Esfera ${ball.stars}★ (${teamCount}/7)`,
                        0,
                        0,
                        ["esfera"]
                    );

                    if (teamCount >= 7) {
                        const dragonType = getActiveDragonType();
                        const isTorneioEsferas = gameState.selectedMode === "TORNEIO" &&
                            gameState.tournament &&
                            gameState.tournament.format === "TORNEIO_ESFERAS";
                        const isInstantWin = isTorneioEsferas || gameState.dbEndMode === "VITORIA_INSTANTANEA";

                        gameState.beamClash = null;
                        clearAllInputs();
                        addScreenShake(14.0, 0.55);
                        if (typeof DA.playSfx === "function") DA.playSfx("shenlong_summon");
                        if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("shenron");

                        if (isInstantWin) {
                            const seqDur = cfg.shenlongSeqDuracao || 4.4;
                            gameState.koMenuReady = false;
                            gameState.shenlongSequence = {
                                active: true,
                                timer: seqDur,
                                maxTimer: seqDur,
                                dragonType,
                                team: collectorTeam,
                                winnerKey: collectorKey,
                                winnerX: collector.x,
                                winnerY: collector.y + (collector.floatOffsetY || 0)
                            };
                            spawnBanner(`${dragonType} INVOCADO! — 7 ESFERAS DO DRAGÃO!`, dragonType === "PORUNGA" ? "#34d399" : "#4ade80");
                            spawnFloatingText(collector.x, collector.y - 110, `7/7 ESFERAS! ${dragonType}!`, "#fde047", 18);
                        } else {
                            const wishDur = cfg.wishDuration || 4.0;
                            const allF = typeof getActiveFighters === "function" ? getActiveFighters() : [];
                            const teamHasHuman = allF.some((f) =>
                                f && (f.team || (f === gameState.enemy ? "B" : "A")) === collectorTeam && isFighterHumanControlled(f)
                            );
                            gameState.dbWishState = {
                                active: true,
                                team: collectorTeam,
                                timer: wishDur,
                                maxTimer: wishDur,
                                dragonType,
                                chosenWish: null,
                                scatterTimer: 0,
                                scatterCooldown: 0,
                                scatterArcs: [],
                                summonerX: collector.x,
                                summonerY: collector.y + (collector.floatOffsetY || 0),
                                aiDecisionDelay: teamHasHuman ? 0 : 1.0
                            };
                            spawnBanner(daT("combat.wishSummon", { dragon: dragonType }), dragonType === "PORUNGA" ? "#34d399" : "#4ade80");
                            spawnFloatingText(collector.x, collector.y - 110, `7/7 ESFERAS! ${dragonType}!`, "#fde047", 18);
                        }

                        logBattleEvent(
                            getFighterLogLabel(collector),
                            getFighterLogLabel(getOpponent(collector)),
                            dragonType,
                            `${collector.nome} (Time ${collectorTeam}) reuniu as 7 Esferas!`,
                            0,
                            0,
                            ["shenlong", "esfera"]
                        );
                        break;
                    }
                }
            }
        }
    }

    // ==========================================
    // 6. FIM POR TEMPO E LOOP PRINCIPAL
    // (Efeitos visuais e câmera em efeitos.js)
    // ==========================================

    function handleMatchTimeOver() {
        if (gameState.matchOver || (gameState.shenlongSequence && gameState.shenlongSequence.active) || (gameState.dbWishState && gameState.dbWishState.active)) return;
        syncFinalDragonBallStats();
        const p = gameState.player;
        const e = gameState.enemy;

        gameState.matchOver = true;
        gameState.winReason = "TIME_OVER";
        gameState.endReason = "TIME_OVER";
        gameState.koTimer = 0;
        gameState.koMenuReady = false;
        gameState.beamClash = null;
        clearAllInputs();

        const allFighters = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [p, e].filter(Boolean);
        for (const f of allFighters) {
            if (!f) continue;
            f.aiChargingKi = false;
            if (f.estado === ESTADOS.BEAM_CLASH || f.estado === ESTADOS.CARREGANDO_KI) {
                f.estado = ESTADOS.LIVRE;
            }
        }

        const sumTeamPct = (teamCode, fallback) => {
            const members = allFighters.filter((f) => f && (f.team || (f === e ? "B" : "A")) === teamCode);
            if (members.length === 0) return (fallback && fallback.hpMax > 0) ? (fallback.hp / fallback.hpMax) : 0;
            let hp = 0;
            let hpMax = 0;
            for (const f of members) {
                hp += Math.max(0, f.hp || 0);
                hpMax += Math.max(0, f.hpMax || 0);
            }
            return hpMax > 0 ? (hp / hpMax) : 0;
        };
        let pPct = sumTeamPct("A", p);
        let ePct = sumTeamPct("B", e);
        const diffPct = pPct - ePct;

        let winnerFighter = null;
        let loserFighter = null;
        let winnerSlot = 0;

        if (Math.abs(diffPct) < 1e-6) {
            if (gameState.selectedMode === "TORNEIO") {
                // Desempate determinístico de torneio: maior HP absoluto, maior dano ou Seed A
                const t2 = gameState.team2v2;
                const sumStat = (fighters, fallback, key) => {
                    if (t2 && t2.active && Array.isArray(fighters)) {
                        return fighters.reduce((acc, f) => acc + (f ? (key === "hp" ? Math.max(0, f.hp || 0) : ((f.stats && f.stats.danoTotal) || 0)) : 0), 0);
                    }
                    if (!fallback) return 0;
                    return key === "hp" ? Math.max(0, fallback.hp || 0) : ((fallback.stats && fallback.stats.danoTotal) || 0);
                };
                const hpA = sumStat(t2 ? t2.p1Fighters : null, p, "hp");
                const hpB = sumStat(t2 ? t2.p2Fighters : null, e, "hp");
                const dmgA = sumStat(t2 ? t2.p1Fighters : null, p, "dmg");
                const dmgB = sumStat(t2 ? t2.p2Fighters : null, e, "dmg");
                if (hpA > hpB || (hpA === hpB && dmgA >= dmgB)) {
                    winnerFighter = p;
                    loserFighter = e;
                    winnerSlot = 1;
                } else {
                    winnerFighter = e;
                    loserFighter = p;
                    winnerSlot = 2;
                }
            } else {
                gameState.matchResult = "EMPATE!";
            }
        } else if (diffPct > 0) {
            winnerFighter = p;
            loserFighter = e;
            winnerSlot = 1;
        } else {
            winnerFighter = e;
            loserFighter = p;
            winnerSlot = 2;
        }

        if (gameState.selectedMode === "TORNEIO") {
            const m = getCurrentTournamentMatch();
            const t2Active = Boolean(gameState.team2v2 && gameState.team2v2.active);
            const winEnt = m ? (winnerSlot === 2 ? m.b : m.a) : null;
            const winName = (t2Active && winEnt && winEnt.nome)
                ? winEnt.nome
                : (winnerFighter ? winnerFighter.nome : "P1");
            if (m) {
                applyTournamentMatchResult(
                    m,
                    winnerSlot === 2 ? 2 : 1,
                    "TIME_OVER",
                    gameState.matchTimeElapsed || 0,
                    pPct * 100,
                    ePct * 100
                );
            }
            const isChamp = Boolean(gameState.tournament && gameState.tournament.champion);
            if (m && m.winner && m.winner.isHuman) gameState.placar.vitorias += 1;
            else if (m && m.loser && m.loser.isHuman) gameState.placar.derrotas += 1;
            gameState.matchResult = isChamp ? `CAMPEÃO: ${winName}!` : `${winName} VENCEU!`;
        } else if (winnerSlot === 1) {
            if (gameState.selectedMode === "P1_VS_CPU" ||
                (gameState.selectedMode === "MODO_2V2" && gameState.team2v2 && normalizeTeam2v2SubMode(gameState.team2v2.subMode) !== "CPU_VS_CPU")) {
                gameState.placar.vitorias += 1;
                gameState.matchResult = "VITÓRIA!";
                recordStoryEpisodeVictory();
            } else if (gameState.selectedMode === "P1_VS_P2") {
                gameState.placar.vitorias += 1;
                gameState.matchResult = `P1 (${p ? p.nome : "P1"}) VENCEU!`;
            } else if (gameState.selectedMode === "MODO_2V2") {
                gameState.matchResult = "TIME 1 VENCEU!";
            } else {
                gameState.matchResult = `${p ? p.nome : "P1"} VENCEU!`;
            }
        } else if (winnerSlot === 2) {
            if (gameState.selectedMode === "P1_VS_CPU" ||
                (gameState.selectedMode === "MODO_2V2" && gameState.team2v2 && normalizeTeam2v2SubMode(gameState.team2v2.subMode) !== "CPU_VS_CPU")) {
                gameState.placar.derrotas += 1;
                gameState.matchResult = "DERROTA!";
            } else if (gameState.selectedMode === "P1_VS_P2") {
                gameState.placar.derrotas += 1;
                gameState.matchResult = `P2 (${e ? e.nome : "P2"}) VENCEU!`;
            } else if (gameState.selectedMode === "MODO_2V2") {
                gameState.matchResult = "TIME 2 VENCEU!";
            } else {
                gameState.matchResult = `${e ? e.nome : "P2"} VENCEU!`;
            }
        }

        logBattleEvent(
            winnerFighter ? getFighterLogLabel(winnerFighter) : "TEMPO",
            loserFighter ? getFighterLogLabel(loserFighter) : "EMPATE",
            "TIME_OVER",
            gameState.matchResult,
            0,
            0,
            ["tempo"]
        );
        if (winnerSlot === 1) {
            recordSessionScore("A");
            recordMatchToProfile(true, "TIME_OVER");
        } else if (winnerSlot === 2) {
            recordSessionScore("B");
            recordMatchToProfile(false, "TIME_OVER");
        }
        recordHpSnapshot();
        spawnBanner("TEMPO ESGOTADO!", "#fde047");
        if (typeof DA.playSfx === "function") DA.playSfx("time_over");
        if (winnerSlot === 1 || winnerSlot === 2) {
            if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("victory");
        }
        notifyUIChange();
    }

    // ==========================================
    // 8. LOOP PRINCIPAL E INICIALIZAÇÃO
    // ==========================================
    let lastTime = 0;

    // ==========================================
    // v16.2a: DISPUTA DE FORÇA, TROCA DE SOCOS, PERSEGUIÇÃO, Z-VANISH WARS
    // (toda a lógica fica aqui na simulação; render.js só desenha o estado)
    // ==========================================
    function isInPowerClash(f) {
        const pc = gameState.powerClash;
        return Boolean(pc && pc.active && f && (pc.f1 === f || pc.f2 === f));
    }

    function tryPowerClashTrigger(fighter, target) {
        if (!fighter || !target) return false;
        const now = gameState.time || 0;
        fighter.lastHeavyPressTime = now;
        if ((gameState.powerClash && gameState.powerClash.active) || gameState.matchOver || gameState.beamClash) return false;
        if (fighter === target || fighter.knockedOut || target.knockedOut || target.estado === ESTADOS.KO) return false;
        if (fighter.colosso || target.colosso) return false;
        if (fighter.team && target.team && fighter.team === target.team) return false;
        const bad = (s) => s === ESTADOS.AGARRADO || s === ESTADOS.CAINDO_ARREMESSO || s === ESTADOS.KNOCKBACK ||
            s === ESTADOS.HITSTUN || s === ESTADOS.ATORDOADO || s === ESTADOS.BEAM_CLASH;
        if (bad(fighter.estado) || bad(target.estado)) return false;
        const tPress = (typeof target.lastHeavyPressTime === "number") ? target.lastHeavyPressTime : -999;
        if (now - tPress > CONFIG.powerClashWindow) return false;
        const dist = Math.hypot(target.x - fighter.x, target.y - fighter.y);
        if (dist > (CONFIG.powerClashRange || 115)) return false;
        startPowerClash(fighter, target);
        return true;
    }

    function startPowerClash(f1, f2) {
        const dur = CONFIG.powerClashDuration;
        const s1 = f1.x <= f2.x ? 1 : -1;
        const midX = (f1.x + f2.x) * 0.5;
        const midY = Math.min((f1.y + f2.y) * 0.5, CONFIG.ARENA.GROUND_Y - 60);
        for (const f of [f1, f2]) {
            f.grabStartupTimer = 0;
            f.grabStartupTarget = null;
            f.estado = ESTADOS.LIVRE;
            f.attackTimer = 0;
            f.heavyAttackTimer = 0;
            f.comboPasso = 0;
            f.comboWindowTimer = 0;
            f.vx = 0;
            f.vy = 0;
            f.invulnTimer = Math.max(f.invulnTimer || 0, dur + 0.05);
            f.cooldownU = getCooldownU(f);
        }
        gameState.powerClash = {
            active: true, f1, f2,
            timer: dur, maxTimer: dur,
            score1: 0, score2: 0,
            x: midX, y: midY,
            a1x: midX - s1 * 52, a2x: midX + s1 * 52, ay: midY
        };
        f1.facing = s1;
        f2.facing = -s1;
        spawnShockwave(midX, midY, 12, 150, "#fde047", 0.30);
        spawnShockwave(midX, midY, 8, 96, "#ffffff", 0.22);
        spawnImpactSparks(midX, midY, "#fde047", 22);
        addScreenShake(9, 0.22);
        applyHitstop(0.06);
        spawnBanner(daT("combat.powerClash"), "#fde047");
        if (typeof DA.playSfx === "function") DA.playSfx("deflect");
        if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("power_clash");
        logBattleEvent(getFighterLogLabel(f1), getFighterLogLabel(f2), "Disputa de Força", "[U] vs [U]", 0, 0, ["powerClash"]);
    }

    function pushPowerClash(f) {
        const pc = gameState.powerClash;
        if (!pc || !pc.active || (pc.f1 !== f && pc.f2 !== f)) return false;
        const kiRatio = clamp((f.ki || 0) / Math.max(1, f.kiMax || 1), 0, 1);
        let pts = 1 + kiRatio * 0.6;
        if (getClasse(f).id === "juggernaut") pts *= 1.10;
        if (pc.f1 === f) pc.score1 += pts; else pc.score2 += pts;
        spawnImpactSparks(pc.x, pc.y, "#fef08a", 3);
        return true;
    }

    function endPowerClash() {
        const pc = gameState.powerClash;
        if (pc) {
            pc.active = false;
            for (const f of [pc.f1, pc.f2]) {
                if (f) f.invulnTimer = 0;
            }
        }
        gameState.powerClash = null;
    }

    function resolvePowerClash() {
        const pc = gameState.powerClash;
        if (!pc) return;
        const { f1, f2 } = pc;
        let winner;
        if (Math.abs(pc.score1 - pc.score2) < 0.0001) {
            const r1 = (f1.ki || 0) / Math.max(1, f1.kiMax || 1);
            const r2 = (f2.ki || 0) / Math.max(1, f2.kiMax || 1);
            winner = (r1 === r2) ? (Math.random() < 0.5 ? f1 : f2) : (r1 > r2 ? f1 : f2);
        } else {
            winner = pc.score1 > pc.score2 ? f1 : f2;
        }
        const loser = winner === f1 ? f2 : f1;
        endPowerClash();

        const dirX = loser.x >= winner.x ? 1 : -1;
        launchFighterToGround(loser, winner);
        loser.invulnTimer = 0;
        winner.estado = ESTADOS.LIVRE;
        winner.vx = -dirX * 220;
        winner.vy = -140;
        spawnShockwave(loser.x, loser.y, 14, 170, "#f97316", 0.32);
        spawnImpactSparks(loser.x, loser.y, "#fde047", 26);
        if (typeof DA.spawnGroundCrater === "function") {
            DA.spawnGroundCrater(loser.x, CONFIG.ARENA.GROUND_Y, 96);
        }
        spawnFloatingText(winner.x, winner.y - 78, daT("combat.powerClashWin"), "#fde047", 16);
        logBattleEvent(getFighterLogLabel(winner), getFighterLogLabel(loser), "Disputa de Força", "Vencedor arremessou ao solo", 0, 0, ["powerClash"]);
    }

    function updatePowerClash(dt) {
        const pc = gameState.powerClash;
        if (!pc) return;
        if (!pc.active) { gameState.powerClash = null; return; }
        const { f1, f2 } = pc;
        if (gameState.matchOver || !f1 || !f2 || f1.knockedOut || f2.knockedOut ||
            f1.estado === ESTADOS.KO || f2.estado === ESTADOS.KO) {
            endPowerClash();
            return;
        }
        pc.timer = Math.max(0, pc.timer - dt);
        f1.x = pc.a1x; f2.x = pc.a2x;
        f1.y = pc.ay; f2.y = pc.ay;
        for (const f of [f1, f2]) {
            f.vx = 0; f.vy = 0;
            f.estado = ESTADOS.LIVRE;
            f.invulnTimer = Math.max(f.invulnTimer || 0, 0.05);
            if (!isFighterHumanControlled(f)) {
                f.pcTapAcc = (f.pcTapAcc || 0) + dt * (6 + Math.random() * 3);
                while (f.pcTapAcc >= 1) {
                    f.pcTapAcc -= 1;
                    pushPowerClash(f);
                }
            }
        }
        if (Math.random() < 0.55) spawnImpactSparks(pc.x, pc.y, Math.random() < 0.5 ? "#fde047" : "#ffffff", 2);
        if (pc.timer <= 0) resolvePowerClash();
    }

    function getMeleeStepTiming(f) {
        const sd = COMBO_STEPS[(f.comboPasso || 0) - 1];
        if (!sd) return null;
        const perfil = getPerfil(f);
        const focoVelMult = (f.focoTerceiroOlhoTimer > 0) ? 1.12 : 1.0;
        const aguaVelMult = (f.dropAguaTimer > 0) ? 1.18 : 1.0;
        const instintoVelMult = (f.instintoDestruidorTimer > 0) ? 1.12 : 1.0;
        const bastaoVelMult = (f.recursoOBuffTimer > 0 && f.recursoOVelComboMult) ? f.recursoOVelComboMult : 1.0;
        const vel = Math.max(0.1, getClasse(f).velCombo * (perfil.comboVelMult || 1.0) * (f.formaVelComboMult || 1.0) * focoVelMult * aguaVelMult * instintoVelMult * bastaoVelMult);
        return { start: sd.janelaHitInicio / vel, end: sd.janelaHitFim / vel };
    }

    function tryMeleeClash(a, b) {
        if (!a || !b || b.estado !== ESTADOS.ATACANDO_J || a.estado !== ESTADOS.ATACANDO_J) return false;
        if ((a.meleeClashCooldown || 0) > 0 || (b.meleeClashCooldown || 0) > 0) return false;
        if (a.team && b.team && a.team === b.team) return false;
        const tm = getMeleeStepTiming(b);
        if (!tm) return false;
        const w = CONFIG.meleeClashWindow || 0.08;
        if (b.attackElapsed < tm.start - w || b.attackElapsed > tm.end) return false;
        const bKey = a.slotId || a;
        if (b.attackHitIds && b.attackHitIds.has(bKey)) return false;
        if (Math.hypot(a.x - b.x, a.y - b.y) > 150) return false;
        const dirB = (typeof b.attackDirX === "number" && b.attackDirX !== 0) ? b.attackDirX : b.facing;
        if ((a.x - b.x) * dirB < -10) return false;

        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5 + ((a.floatOffsetY || 0) + (b.floatOffsetY || 0)) * 0.5;
        if (!Array.isArray(gameState.meleeClashes)) gameState.meleeClashes = [];
        gameState.meleeClashes.push({ x: mx, y: my, timer: CONFIG.meleeClashDuration, maxTimer: CONFIG.meleeClashDuration, sparked: 0 });
        const sepDir = a.x >= b.x ? 1 : -1;
        for (const [f, sgn] of [[a, sepDir], [b, -sepDir]]) {
            f.estado = ESTADOS.LIVRE;
            f.attackTimer = 0;
            f.comboPasso = 0;
            f.comboWindowTimer = 0;
            f.jBufferTimer = 0;
            f.pendingMeleeAttempt = false;
            f.meleeClashCooldown = CONFIG.meleeClashDuration;
            f.ki = Math.min(f.kiMax, f.ki + CONFIG.meleeClashKiGain);
            f.vx = sgn * 300;
            f.vy *= 0.2;
            f.invulnTimer = Math.max(f.invulnTimer || 0, 0.12);
        }
        spawnShockwave(mx, my, 10, 90, "#ffffff", 0.22);
        addScreenShake(6, 0.15);
        applyHitstop(0.05);
        spawnFloatingText(mx, my - 54, "TROCA DE SOCOS! +8 KI", "#fde047", 15);
        logBattleEvent(getFighterLogLabel(a), getFighterLogLabel(b), "Troca de Socos", "Dano mutuo anulado (+8 Ki cada)", 0, 0, ["meleeClash"]);
        return true;
    }

    function startDragonPursuit(attacker, victim) {
        if (!attacker || !victim || victim.knockedOut) return;
        attacker.pursuitWindowTimer = CONFIG.dragonPursuitWindow;
        attacker.pursuitTargetId = victim.slotId || null;
        attacker.pursuitVictim = victim;
        attacker.pcAiDecided = false;
        if (isFighterHumanControlled(attacker)) {
            spawnFloatingText(attacker.x, attacker.y - 92, "[L] PERSEGUIR!", "#7dd3fc", 13);
        }
    }

    function tryDragonPursuit(f) {
        if (!f || !(f.pursuitWindowTimer > 0)) return false;
        const v = f.pursuitVictim;
        if (!v || v.knockedOut || v.estado === ESTADOS.KO) return false;
        const cost = CONFIG.dragonPursuitKiCost;
        if (f.ki < cost) return false;
        const blocked = f.estado === ESTADOS.KNOCKBACK || f.estado === ESTADOS.AGARRADO ||
            f.estado === ESTADOS.CAINDO_ARREMESSO || f.estado === ESTADOS.BEAM_CLASH ||
            f.estado === ESTADOS.ATORDOADO || f.estado === ESTADOS.HITSTUN || f.isSlamFalling;
        if (blocked) return false;

        f.ki = Math.max(0, f.ki - cost);
        f.pursuitWindowTimer = 0;
        f.pursuitTargetId = null;
        f.pursuitVictim = null;

        const oldX = f.x;
        const oldY = f.y + (f.floatOffsetY || 0);
        const px = clamp(v.x + (v.vx || 0) * 0.10, CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN);
        const py = clamp(v.y + (v.vy || 0) * 0.10 - 78, CONFIG.ARENA.CEILING_MARGIN, CONFIG.ARENA.GROUND_Y - f.radius);
        spawnAfterimage(f, 0.38, "#7dd3fc");
        f.estado = ESTADOS.TELEPORTE;
        f.attackTimer = 0;
        f.x = px;
        f.y = py;
        f.vx = 0;
        f.vy = 0;
        f.facing = v.x >= f.x ? 1 : -1;
        f.invulnTimer = Math.max(f.invulnTimer || 0, 0.18);
        f.teleportVisualTimer = 0.16;
        spawnTeleportLines(oldX, oldY, f.x, f.y);
        spawnShockwave(f.x, f.y, 12, 80, "#7dd3fc", 0.22);
        if (typeof DA.playSfx === "function") DA.playSfx("vanish");
        spawnFloatingText(f.x, f.y - 70, "PERSEGUIÇÃO!", "#7dd3fc", 15);

        const dealt = applyDamage(v, f, {
            rawDamage: 6,
            guardDamage: CONFIG.danoGuarda.J,
            damageType: "fisico",
            sourceKey: "j",
            comboPasso: 0,
            actionName: "Perseguição Dragon",
            isMelee: true,
            extraTags: ["pursuit"],
            knockbackX: f.facing * 60,
            knockbackY: 520,
            hitstun: 0.28,
            hitstop: 0.05,
            forceKnockback: true,
            shake: 8,
            impactColor: "#7dd3fc",
            impactX: v.x,
            impactY: v.y
        });
        if (dealt >= 0) {
            v.vy = Math.max(v.vy || 0, 700);
            if (dealt > 0) registerComboHit(dealt, f, v);
        }
        f.estado = ESTADOS.LIVRE;
        return true;
    }

    function updateV162Mechanics(dt) {
        updatePowerClash(dt);

        if (Array.isArray(gameState.meleeClashes)) {
            for (let i = gameState.meleeClashes.length - 1; i >= 0; i--) {
                const mc = gameState.meleeClashes[i];
                mc.timer -= dt;
                const elapsed = mc.maxTimer - mc.timer;
                while (mc.sparked < 3 && elapsed >= mc.sparked * 0.15) {
                    mc.sparked += 1;
                    spawnImpactSparks(mc.x, mc.y, mc.sparked % 2 ? "#fde047" : "#ffffff", 8);
                    spawnShockwave(mc.x, mc.y, 6, 54 + mc.sparked * 10, "#fef08a", 0.16);
                }
                if (mc.timer <= 0) gameState.meleeClashes.splice(i, 1);
            }
        }

        const list = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        for (const f of list) {
            if (!f) continue;
            if (f.meleeClashCooldown > 0) f.meleeClashCooldown = Math.max(0, f.meleeClashCooldown - dt);
            if (f.pursuitWindowTimer > 0) {
                f.pursuitWindowTimer = Math.max(0, f.pursuitWindowTimer - dt);
                if (f.pursuitWindowTimer <= 0) { f.pursuitTargetId = null; f.pursuitVictim = null; }
                else if (!isFighterHumanControlled(f) && !f.pcAiDecided && f.pursuitWindowTimer < CONFIG.dragonPursuitWindow - 0.08) {
                    f.pcAiDecided = true;
                    if (Math.random() < 0.45) tryDragonPursuit(f);
                }
            }
            if (f.vanishWarWindowTimer > 0) {
                f.vanishWarWindowTimer = Math.max(0, f.vanishWarWindowTimer - dt);
                if (f.vanishWarWindowTimer <= 0) {
                    f.vanishWarCount = 0;
                    f.vanishWarAttacker = null;
                } else if (!isFighterHumanControlled(f) && !f.vwAiDecided && f.vanishWarWindowTimer < CONFIG.vanishWarWindow - 0.06) {
                    f.vwAiDecided = true;
                    if (Math.random() < 0.35 && f.vanishWarAttacker) attemptTeleport(f, f.vanishWarAttacker, null);
                }
            }
        }
    }

    function stepSimulation(dt) {
        gameState.simFrame = (gameState.simFrame || 0) + 1;

        const cd = gameState.countdown;
        if (cd && cd.active && !gameState.matchOver) {
            gameState.time += dt;
            cd.timer = Math.max(0, (cd.timer || 0) - dt);
            const sec = Math.ceil(cd.timer);
            if (sec >= 1 && sec <= 3 && sec < (cd.lastBeep || 4)) {
                cd.lastBeep = sec;
                if (typeof DA.playSfx === "function") {
                    DA.playSfx("countdown_tick", { step: sec });
                }
            }
            if (cd.timer <= 0) {
                cd.active = false;
                cd.timer = 0;
                cd.lastBeep = 0;
                cd.goBannerTimer = 0.85;
                clearAllInputs();
                if (typeof DA.playSfx === "function") DA.playSfx("countdown_go");
                if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("fight");
                spawnBanner(daT("combat.fight"), "#fde047");
                notifyUIChange();
            }
            updateEffects(dt);
            safeUpdateCamera(dt);
            return;
        }
        if (cd && !cd.active && cd.goBannerTimer > 0) {
            cd.goBannerTimer = Math.max(0, cd.goBannerTimer - dt);
        }

        const shenlongActive = Boolean(gameState.dragonBallMode && gameState.shenlongSequence && gameState.shenlongSequence.active && !gameState.matchOver);
        const wishActive = Boolean(gameState.dragonBallMode && gameState.dbWishState && gameState.dbWishState.active && !gameState.matchOver);
        const dragonPauseActive = shenlongActive || wishActive;
        if (dragonPauseActive) {
            gameState.koMenuReady = false;
        }

        let simDt = dt;
        if (wishActive) {
            simDt = 0;
        } else if (shenlongActive) {
            simDt = dt * 0.18;
        } else if (gameState.cinematic && gameState.cinematic.timer > 0) {
            gameState.cinematic.timer = Math.max(0, gameState.cinematic.timer - dt);
            simDt = dt * (gameState.cinematic.timeScale || 1.0);
            if (gameState.cinematic.timer <= 0) {
                clearMicroCinematic();
            }
        }

        gameState.time += wishActive ? dt : simDt;

        if ((gameState.hitstop || 0) > 0) {
            gameState.hitstop = Math.max(0, gameState.hitstop - dt);
            gameState.hitstopTimer = gameState.hitstop;
            if (typeof updateEffects === "function") updateEffects(dt);
            updateScreenShake(dt);
            safeUpdateCamera(dt);
            return;
        }
        gameState.hitstopTimer = 0;

        if (!wishActive) {
            updateCombatAndKi(simDt);
            updateV162Mechanics(simDt);
            updateTrainingAndHints(simDt);
        }

        const isTimedConfronto =
            !gameState.matchOver &&
            !dragonPauseActive &&
            (gameState.selectedMode !== "TREINO" || gameState.dragonBallMode);

        if (isTimedConfronto) {
            gameState.matchTimeElapsed += simDt;
            gameState.snapshotTimer += simDt;
            while (gameState.snapshotTimer >= 1.0) {
                gameState.snapshotTimer -= 1.0;
                recordHpSnapshot();
            }
            if (gameState.matchTimeLimit > 0 && gameState.selectedMode !== "TREINO") {
                gameState.matchTimeRemaining = Math.max(0, gameState.matchTimeRemaining - simDt);
                if (gameState.matchTimeRemaining <= 0) {
                    handleMatchTimeOver();
                }
            }
        }

        const allFighters = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);

        if (gameState.matchOver) {
            if (!dragonPauseActive && !gameState.koMenuReady) {
                const effectiveKoWait = (isAnyCpuVsCpuActive() && (gameState.simSpeed || 1) > 1) ? 0.8 : KO_WAIT_DURATION;
                gameState.koTimer += dt;
                if (gameState.koTimer >= effectiveKoWait) {
                    gameState.koMenuReady = true;
                    if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("victory");
                    notifyUIChange();
                }
            }
        } else if (!gameState.beamClash && !dragonPauseActive) {
            const p1Diff = (gameState.p1Config && gameState.p1Config.aiDificuldade)
                ? gameState.p1Config.aiDificuldade
                : gameState.aiDificuldade;
            const p2Diff = (gameState.p2Config && gameState.p2Config.aiDificuldade)
                ? gameState.p2Config.aiDificuldade
                : gameState.aiDificuldade;

            for (const f of allFighters) {
                if (!f || f.knockedOut || f.estado === ESTADOS.KO) continue;
                if (isInPowerClash(f)) continue;
                if (!isFighterHumanControlled(f)) {
                    const fDiff = f.team === "A" ? p1Diff : p2Diff;
                    updateFighterAI(f, getOpponent(f), simDt, fDiff);
                }
            }
        }

        if (!wishActive) {
            for (const f of allFighters) {
                if (!f) continue;
                if (isInPowerClash(f)) continue;
                const fHuman = isFighterHumanControlled(f);
                const fDir = (!dragonPauseActive && !fHuman && f.aiDirInput) ? f.aiDirInput : null;
                updateFighterPhysics(f, getOpponent(f), dragonPauseActive ? false : fHuman, simDt, fDir);
            }
            if (typeof applyAllySeparation === "function") {
                applyAllySeparation(simDt);
            } else if (typeof DA.applyAllySeparation === "function") {
                DA.applyAllySeparation(simDt);
            }
            syncLegacyAliases();
            updateArenaDrops(simDt);
        }
        updateDragonBalls(simDt, dt);
        if (!wishActive) {
            updateBeams(simDt);
            updateProjectiles(simDt);
        }
        updateEffects(wishActive ? dt * 0.45 : simDt);
        safeUpdateCamera(dt);
    }

    // ==========================================
    // SINCRONIZAÇÃO DE COMBATE ONLINE P2P (v17.0a)
    // ==========================================
    const ONLINE_CHAR_ALIASES = {
        goku_saiyajin: "goku_fim",
        vegeta_saiyajin: "vegeta_z"
    };
    const ONLINE_DIFF_MAP = {
        facil: 1,
        medio: 2,
        dificil: 3
    };
    const ONLINE_SNAP_DELTA_THRESHOLD = 180;
    let _onlineListenersBound = false;

    function resolveOnlineCharacter(fighterId, fallbackChar) {
        const list = Array.isArray(PERSONAGENS) ? PERSONAGENS : [];
        if (fighterId) {
            if (typeof DA.getPersonagemById === "function") {
                const direct = DA.getPersonagemById(fighterId);
                if (direct) return direct;
            }
            const exact = list.find((c) => c && c.id === fighterId);
            if (exact) return exact;
            const aliasId = ONLINE_CHAR_ALIASES[fighterId];
            if (aliasId) {
                const aliased = list.find((c) => c && c.id === aliasId);
                if (aliased) return aliased;
            }
        }
        return fallbackChar || list[0] || null;
    }

    function applyOnlineLobbyToGameState(lobby) {
        const cfg = lobby || (DA.net && DA.net.lobbyState) || {};
        const mode = cfg.mode === "2v2_coop_online" ? "2v2_coop_online" : "1v1_online";
        const hostChar = resolveOnlineCharacter(cfg.hostFighterId, PERSONAGENS[0]);
        const guestChar = resolveOnlineCharacter(cfg.guestFighterId, PERSONAGENS[4] || PERSONAGENS[1]);

        gameState.onlineMode = mode;
        gameState.onlineDisconnectNotice = null;
        gameState.arenaId = cfg.arenaId || gameState.arenaId || "tenkaichi";
        gameState.hpBarsOverride = clamp(Math.round(Number(cfg.hpBars) || 2), 1, 5);
        const timerVal = Number(cfg.timer);
        if (Number.isFinite(timerVal) && timerVal >= 0) {
            gameState.matchTimeLimit = timerVal;
            gameState.matchTimerManual = true;
        }
        gameState.dropMode = cfg.dropsEnabled === false ? "DESLIGADO" : "NORMAL";
        const diffNum = typeof cfg.difficulty === "number"
            ? clamp(Math.round(cfg.difficulty), 1, 3)
            : (ONLINE_DIFF_MAP[String(cfg.difficulty || "medio").toLowerCase()] || 2);
        gameState.aiDificuldade = diffNum;
        gameState.gameMode = "CONFRONTO";

        if (gameState.tournament) gameState.tournament.active = false;
        if (gameState.story) {
            gameState.story.active = false;
            gameState.story.dialogueActive = false;
        }
        gameState.storySceneId = null;

        if (hostChar) {
            gameState.p1Config = {
                personagem: hostChar,
                racaId: hostChar.racaId || "saiyajin",
                classeId: hostChar.classeId || "guerreiro",
                aiDificuldade: diffNum
            };
        }
        if (guestChar) {
            gameState.p2Config = {
                personagem: guestChar,
                racaId: guestChar.racaId || "saiyajin",
                classeId: guestChar.classeId || "guerreiro",
                aiDificuldade: diffNum
            };
        }

        if (mode === "2v2_coop_online") {
            gameState.selectedMode = "MODO_2V2";
            if (gameState.team2v2) {
                gameState.team2v2.subMode = "COOP_P1_P2_VS_CPU";
                gameState.team2v2.p1Team = [hostChar || PERSONAGENS[0], guestChar || PERSONAGENS[1]];
                if (Array.isArray(cfg.enemyFighterIds) && cfg.enemyFighterIds.length >= 2) {
                    const e0 = resolveOnlineCharacter(cfg.enemyFighterIds[0], PERSONAGENS[4] || PERSONAGENS[0]);
                    const e1 = resolveOnlineCharacter(cfg.enemyFighterIds[1], PERSONAGENS[5] || PERSONAGENS[1]);
                    gameState.team2v2.p2Team = [e0, e1];
                } else if (!Array.isArray(gameState.team2v2.p2Team) || gameState.team2v2.p2Team.length < 2) {
                    gameState.team2v2.p2Team = [PERSONAGENS[4] || PERSONAGENS[0], PERSONAGENS[5] || PERSONAGENS[1]];
                }
            }
        } else {
            gameState.selectedMode = "P1_VS_P2";
            if (gameState.team2v2) gameState.team2v2.active = false;
        }
    }

    function startOnlineMatch(lobbyOverride, opts = {}) {
        const lobby = lobbyOverride || (DA.net && DA.net.lobbyState) || {};
        const broadcast = opts.broadcast !== false;
        const controlAction = opts.controlAction || "start_match";
        if (!gameState.viewport || !(gameState.viewport.width > 0) || !(gameState.viewport.height > 0)) {
            safeResizeCanvas();
        }
        if (!gameState.scenery || !Array.isArray(gameState.scenery.clouds) || gameState.scenery.clouds.length === 0) {
            generateScenery();
        }
        applyOnlineLobbyToGameState(lobby);
        gameState.screen = "LUTANDO";
        gameState.paused = false;
        if (typeof DA.stopNarration === "function") DA.stopNarration();
        resetMatch();
        if (broadcast && isOnlineHost() && DA.net && typeof DA.net.sendMatchControl === "function") {
            const startPayload = Object.assign({}, DA.net.lobbyState, lobby);
            if (gameState.onlineMode === "2v2_coop_online" && gameState.team2v2 && Array.isArray(gameState.team2v2.p2Team) && gameState.team2v2.p2Team.length >= 2) {
                startPayload.enemyFighterIds = [
                    gameState.team2v2.p2Team[0] ? gameState.team2v2.p2Team[0].id : null,
                    gameState.team2v2.p2Team[1] ? gameState.team2v2.p2Team[1].id : null
                ];
            }
            DA.net.sendMatchControl(controlAction, startPayload);
        }
        notifyUIChange();
    }

    function requestOnlineRematch() {
        if (!isOnlineConnected()) return false;
        if (isOnlineHost()) {
            startOnlineMatch(DA.net.lobbyState, { controlAction: "rematch_request", broadcast: true });
            return true;
        }
        if (DA.net && typeof DA.net.sendMatchControl === "function") {
            return DA.net.sendMatchControl("rematch_request", null);
        }
        return false;
    }

    function returnToOnlineLobby(opts = {}) {
        clearAllInputs();
        gameState.screen = "MENU";
        if (gameState.tournament) gameState.tournament.active = false;
        if (gameState.team2v2) {
            gameState.team2v2.active = false;
            gameState.team2v2.activeAssist = null;
        }
        if (gameState.story) {
            gameState.story.active = false;
            gameState.story.dialogueActive = false;
        }
        gameState.storySceneId = null;
        gameState.dragonBallMode = false;
        gameState.simSpeed = 1;
        gameState.paused = false;
        gameState.onlineMode = null;
        gameState.onlineDisconnectNotice = null;
        gameState.matchOver = false;
        gameState.beamClash = null;
        gameState.powerClash = null;
        gameState.koTimer = 0;
        gameState.koMenuReady = false;
        clearMicroCinematic();
        if (typeof DA.stopNarration === "function") DA.stopNarration();
        if (typeof DA.playBgm === "function") DA.playBgm("menu");

        if (DA.net && DA.net.lobbyState) {
            DA.net.lobbyState.guestReady = false;
        }
        if (opts.broadcast !== false && isOnlineConnected() && DA.net && typeof DA.net.sendMatchControl === "function") {
            DA.net.sendMatchControl("return_lobby", null);
        }
        if (isOnlineHost() && DA.net && typeof DA.net.updateLobby === "function") {
            DA.net.updateLobby({ guestReady: false });
        }

        notifyUIChange();
        if (typeof DA.onReturnToOnlineLobby === "function") {
            try {
                DA.onReturnToOnlineLobby();
            } catch (err) {
                // Ignora erro de callback externo
            }
        }
    }

    function flushOnlineGuestInput() {
        if (!isOnlineGuestCombat() || gameState.screen !== "LUTANDO" || gameState.paused) return;
        if (DA.net && typeof DA.net.sendInput === "function") {
            DA.net.sendInput(captureLocalInputForOnlineGuest());
        }
    }

    function applyRemoteInputToSlot2(remoteInput) {
        if (!remoteInput || typeof remoteInput !== "object") return;
        const ctrl2 = inputControllers[2];
        if (!ctrl2) return;

        // Direcional remoto -> substitui leitura direcional do slot 2
        ctrl2.kb.up = false;
        ctrl2.kb.down = false;
        ctrl2.kb.left = false;
        ctrl2.kb.right = false;
        if (ctrl2.touch) {
            ctrl2.touch.dirX = 0;
            ctrl2.touch.dirY = 0;
            ctrl2.touch.dirActive = false;
        }

        const mx = Number(remoteInput.moveX) || 0;
        const my = Number(remoteInput.moveY) || 0;
        const mag = Math.hypot(mx, my);
        if (mag > 0.05) {
            const scale = mag > 1 ? (1 / mag) : 1;
            ctrl2.gp.dirX = mx * scale;
            ctrl2.gp.dirY = my * scale;
            ctrl2.gp.dirActive = true;
        } else {
            ctrl2.gp.dirX = 0;
            ctrl2.gp.dirY = 0;
            ctrl2.gp.dirActive = false;
        }

        const mapped = {
            j: Boolean(remoteInput.j),
            k: Boolean(remoteInput.k),
            u: Boolean(remoteInput.u),
            i: Boolean(remoteInput.i),
            o: Boolean(remoteInput.o),
            q: Boolean(remoteInput.q),
            l: Boolean(remoteInput.l),
            defend: Boolean(remoteInput.guard),
            chargeKi: Boolean(remoteInput.charge)
        };

        const latch = (DA.net && DA.net._remotePressedLatch) ? DA.net._remotePressedLatch : null;
        for (const act of Object.keys(mapped)) {
            const wasLatched = Boolean(latch && latch[act]);
            if (wasLatched) latch[act] = false;
            const prevDown = Boolean(ctrl2.combined[act]);
            // Se houve toque rápido (press+release antes do frame do Host), aplica press neste frame e libera no próximo
            const nextDown = mapped[act] || (!prevDown && wasLatched);
            ctrl2.kb[act] = nextDown;
            ctrl2.gp[act] = nextDown;
            if (!prevDown && nextDown) {
                ctrl2.combined[act] = true;
                onFighterActionPress(2, act);
            } else if (prevDown && !nextDown) {
                ctrl2.combined[act] = false;
                onFighterActionRelease(2, act);
            } else {
                ctrl2.combined[act] = nextDown;
            }
        }
    }

    function captureLocalInputForOnlineGuest() {
        const ctrl1 = inputControllers[1];
        const dir = getDirectionalInput(1);
        return {
            moveX: dir.active ? dir.x : 0,
            moveY: dir.active ? dir.y : 0,
            j: Boolean(ctrl1 && ctrl1.combined.j),
            k: Boolean(ctrl1 && ctrl1.combined.k),
            u: Boolean(ctrl1 && ctrl1.combined.u),
            i: Boolean(ctrl1 && ctrl1.combined.i),
            o: Boolean(ctrl1 && ctrl1.combined.o),
            q: Boolean(ctrl1 && ctrl1.combined.q),
            l: Boolean(ctrl1 && ctrl1.combined.l),
            guard: Boolean(ctrl1 && ctrl1.combined.defend),
            charge: Boolean(ctrl1 && ctrl1.combined.chargeKi)
        };
    }

    function buildOnlineSnapshot() {
        const fightersList = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const idxOf = (f) => fightersList.indexOf(f);

        const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
        const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

        let winner = null;
        if (gameState.matchOver) {
            const teamAAlive = fightersList.some((f) => f && f.team === "A" && !f.knockedOut && f.estado !== ESTADOS.KO);
            const teamBAlive = fightersList.some((f) => f && f.team === "B" && !f.knockedOut && f.estado !== ESTADOS.KO);
            if (teamAAlive && !teamBAlive) winner = "A";
            else if (teamBAlive && !teamAAlive) winner = "B";
            else winner = gameState.matchResult || "DRAW";
        }

        const cd = gameState.countdown;
        return {
            t: r2(gameState.time),
            sf: gameState.simFrame || 0,
            tl: gameState.matchTimeLimit || 0,
            tr: r2(gameState.matchTimeRemaining),
            te: r2(gameState.matchTimeElapsed),
            mo: gameState.matchOver ? 1 : 0,
            mr: gameState.matchResult || null,
            wr: gameState.winReason || null,
            winner,
            sd: r2(gameState.skyDarken),
            cd: cd ? {
                a: cd.active ? 1 : 0,
                t: r2(cd.timer),
                m: r2(cd.maxTimer),
                g: r2(cd.goBannerTimer)
            } : null,
            fighters: fightersList.map((f) => ({
                x: r1(f.x),
                y: r1(f.y),
                vx: r1(f.vx),
                vy: r1(f.vy),
                fc: f.facing || 1,
                st: f.estado || ESTADOS.LIVRE,
                hp: r1(f.hp),
                hm: f.hpMax || 100,
                hbs: f.hpBarSize || f.hpMax || 100,
                hbc: f.hpBarsCount || 1,
                ki: r1(f.ki),
                km: f.kiMax || 100,
                df: r1(f.defesa),
                dm: f.defesaMax || 100,
                de: f.defesaExausta ? 1 : 0,
                ko: f.knockedOut ? 1 : 0,
                cp: f.comboPasso || 0,
                cc: f.comboHitCounter || 0,
                fi: f.formaIndex || 0,
                fn: f.formaNome || "BASE",
                ev: r2(f.escalaVisual || 1),
                ef: r2(f.escalaFisica || 1),
                hf: r2(f.hitFlashTimer),
                iv: r2(f.invulnTimer),
                pt: r2(f.parryTimer),
                bt: r2(f.barreiraTimer),
                rb: r2(f.recursoOBuffTimer),
                pa: r2(f.picoAscensaoTimer),
                tv: r2(f.teleportVisualTimer),
                at: r2(f.attackTimer),
                hc: r2(f.heavyChargeRatio),
                ic: r2(f.iChargeRatio),
                ba: r2(f.beamAngle),
                cu: r2(f.cooldownU),
                ci: r2(f.cooldownI),
                co: r2(f.cooldownO),
                tc: r2(f.teleportCooldown),
                db: Array.isArray(f.dragonBallsHeld) ? f.dragonBallsHeld.slice() : []
            })),
            projectiles: (gameState.projectiles || []).map((pr) => ({
                tp: pr.tipo || "ki_blast",
                oi: idxOf(pr.owner),
                x: r1(pr.x),
                y: r1(pr.y),
                vx: r1(pr.vx),
                vy: r1(pr.vy),
                r: r1(pr.radius || 12),
                c: pr.color || "#38bdf8",
                cc: pr.coreColor || "#ffffff",
                rb: pr.rebatido ? 1 : 0,
                sid: pr.skillId || null,
                sn: pr.skillName || null,
                l: r2(pr.life),
                ml: r2(pr.maxLife || 2.5)
            })),
            beams: (gameState.beams || []).map((bm) => ({
                tp: bm.tipo || "feixe",
                oi: idxOf(bm.owner),
                x: r1(bm.x),
                y: r1(bm.y),
                a: r2(bm.angle),
                len: Math.round(bm.currentLength || 0),
                hw: r1(bm.halfWidth || 16),
                c: bm.color || "#38bdf8",
                cc: bm.coreColor || "#ffffff",
                l: r2(bm.life),
                ml: r2(bm.maxLife || 1.0),
                sid: bm.skillId || null,
                sn: bm.skillName || null,
                fl: bm.isFlame ? 1 : 0
            })),
            esferas: {
                on: gameState.dragonBallMode ? 1 : 0,
                tA: (gameState.dbTeamBalls && Array.isArray(gameState.dbTeamBalls.A)) ? gameState.dbTeamBalls.A.slice() : [],
                tB: (gameState.dbTeamBalls && Array.isArray(gameState.dbTeamBalls.B)) ? gameState.dbTeamBalls.B.slice() : [],
                list: (gameState.dragonBalls || []).map((b) => ({
                    s: b.stars || 1,
                    st: b.state || "UNSPAWNED",
                    x: r1(b.x),
                    y: r1(b.y),
                    vx: r1(b.vx),
                    vy: r1(b.vy),
                    tt: r2(b.telegraphTimer),
                    bp: r2(b.bobPhase)
                }))
            },
            drops: (gameState.arenaDrops || []).map((d) => ({
                id: d && d.item ? d.item.id : null,
                x: r1(d.x),
                y: r1(d.y),
                ph: d.phase || "ACTIVE",
                pt: r2(d.phaseTimer),
                mpt: r2(d.maxPhaseTimer || 12),
                bp: r2(d.bobPhase)
            })),
            beamClash: gameState.beamClash ? {
                f1i: idxOf(gameState.beamClash.f1),
                f2i: idxOf(gameState.beamClash.f2),
                p: r2(gameState.beamClash.progress),
                tl: r2(gameState.beamClash.timeLeft),
                cx: r1(gameState.beamClash.clashX),
                cy: r1(gameState.beamClash.clashY),
                pl: r2(gameState.beamClash.pulse),
                b1: gameState.beamClash.beam1 ? {
                    hw: r1(gameState.beamClash.beam1.halfWidth || 18),
                    c: gameState.beamClash.beam1.color || "#38bdf8",
                    cc: gameState.beamClash.beam1.coreColor || "#ffffff",
                    tp: gameState.beamClash.beam1.tipo || "feixe"
                } : null,
                b2: gameState.beamClash.beam2 ? {
                    hw: r1(gameState.beamClash.beam2.halfWidth || 18),
                    c: gameState.beamClash.beam2.color || "#ec4899",
                    cc: gameState.beamClash.beam2.coreColor || "#ffffff",
                    tp: gameState.beamClash.beam2.tipo || "feixe"
                } : null
            } : null,
            powerClash: (gameState.powerClash && gameState.powerClash.active) ? {
                a: 1,
                f1i: idxOf(gameState.powerClash.f1),
                f2i: idxOf(gameState.powerClash.f2),
                t: r2(gameState.powerClash.timer),
                mt: r2(gameState.powerClash.maxTimer || 1.2),
                s1: gameState.powerClash.score1 || 0,
                s2: gameState.powerClash.score2 || 0
            } : null
        };
    }

    function applyOnlineSnapshot(snap) {
        if (!snap || typeof snap !== "object") return;

        const fightersList = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);

        if (typeof snap.t === "number") gameState.time = snap.t;
        if (typeof snap.sf === "number") gameState.simFrame = snap.sf;
        if (typeof snap.tl === "number") gameState.matchTimeLimit = snap.tl;
        if (typeof snap.tr === "number") gameState.matchTimeRemaining = snap.tr;
        if (typeof snap.te === "number") gameState.matchTimeElapsed = snap.te;
        if (typeof snap.sd === "number") gameState.skyDarken = snap.sd;

        if (snap.cd && gameState.countdown) {
            gameState.countdown.active = Boolean(snap.cd.a);
            gameState.countdown.timer = Number(snap.cd.t) || 0;
            gameState.countdown.maxTimer = Number(snap.cd.m) || 3.0;
            gameState.countdown.goBannerTimer = Number(snap.cd.g) || 0;
        }

        const wasMatchOver = Boolean(gameState.matchOver);
        gameState.matchOver = Boolean(snap.mo);
        gameState.matchResult = snap.mr || null;
        gameState.winReason = snap.wr || null;
        gameState.winner = snap.winner || null;
        if (gameState.matchOver && !wasMatchOver) {
            gameState.koTimer = 0;
            notifyUIChange();
        }

        if (Array.isArray(snap.fighters)) {
            for (let i = 0; i < snap.fighters.length && i < fightersList.length; i++) {
                const sf = snap.fighters[i];
                const f = fightersList[i];
                if (!sf || !f) continue;

                const targetX = Number(sf.x);
                const targetY = Number(sf.y);
                if (Number.isFinite(targetX) && Number.isFinite(targetY)) {
                    const delta = Math.hypot(targetX - (f.x || 0), targetY - (f.y || 0));
                    f._netTargetX = targetX;
                    f._netTargetY = targetY;
                    if (!f._netSyncedOnce || delta >= ONLINE_SNAP_DELTA_THRESHOLD) {
                        if (f._netSyncedOnce && delta >= ONLINE_SNAP_DELTA_THRESHOLD && typeof spawnTeleportLines === "function") {
                            spawnTeleportLines(f.x, f.y, (f.raca && f.raca.corAura) || "#38bdf8");
                            spawnTeleportLines(targetX, targetY, (f.raca && f.raca.corAura) || "#38bdf8");
                        }
                        f.x = targetX;
                        f.y = targetY;
                        f._netSyncedOnce = true;
                    }
                }

                f.vx = Number(sf.vx) || 0;
                f.vy = Number(sf.vy) || 0;
                f.facing = sf.fc || f.facing || 1;
                f.estado = sf.st || ESTADOS.LIVRE;

                if (typeof sf.fi === "number" && sf.fi !== (f.formaIndex || 0)) {
                    const cfgO = getSkillOConfig(f);
                    if (cfgO && Array.isArray(cfgO.formas) && cfgO.formas[sf.fi]) {
                        applyFighterForm(f, sf.fi, cfgO);
                    } else {
                        f.formaIndex = sf.fi;
                        f.formaNome = sf.fn || f.formaNome;
                    }
                }
                if (sf.fn) f.formaNome = sf.fn;

                f.hp = Number(sf.hp) || 0;
                f.hpMax = Number(sf.hm) || f.hpMax || 100;
                f.maxHp = f.hpMax;
                f.hpBarSize = Number(sf.hbs) || f.hpBarSize || f.hpMax;
                f.hpBarsCount = Number(sf.hbc) || f.hpBarsCount || 1;
                f.ki = Number(sf.ki) || 0;
                f.kiMax = Number(sf.km) || f.kiMax || 100;
                f.defesa = Number(sf.df) || 0;
                f.defesaMax = Number(sf.dm) || f.defesaMax || 100;
                f.defesaExausta = Boolean(sf.de);
                f.knockedOut = Boolean(sf.ko);
                f.comboPasso = sf.cp || 0;
                f.comboHitCounter = sf.cc || 0;
                f.escalaVisual = Number(sf.ev) || 1;
                f.escalaFisica = Number(sf.ef) || 1;
                f.hitFlashTimer = Number(sf.hf) || 0;
                f.invulnTimer = Number(sf.iv) || 0;
                f.parryTimer = Number(sf.pt) || 0;
                f.barreiraTimer = Number(sf.bt) || 0;
                f.recursoOBuffTimer = Number(sf.rb) || 0;
                f.picoAscensaoTimer = Number(sf.pa) || 0;
                f.teleportVisualTimer = Number(sf.tv) || 0;
                f.attackTimer = Number(sf.at) || 0;
                f.heavyChargeRatio = Number(sf.hc) || 0;
                f.iChargeRatio = Number(sf.ic) || 0;
                f.beamAngle = Number(sf.ba) || 0;
                f.cooldownU = Number(sf.cu) || 0;
                f.cooldownI = Number(sf.ci) || 0;
                f.cooldownO = Number(sf.co) || 0;
                f.teleportCooldown = Number(sf.tc) || 0;
                if (Array.isArray(sf.db)) {
                    f.dragonBallsHeld = sf.db.slice();
                }
            }
        }

        if (Array.isArray(snap.projectiles)) {
            gameState.projectiles = snap.projectiles.map((sp) => {
                const px = Number(sp.x) || 0;
                const py = Number(sp.y) || 0;
                const vx = Number(sp.vx) || 0;
                const vy = Number(sp.vy) || 0;
                return {
                    tipo: sp.tp || "ki_blast",
                    owner: (sp.oi >= 0 && fightersList[sp.oi]) ? fightersList[sp.oi] : null,
                    x: px,
                    y: py,
                    vx,
                    vy,
                    radius: Number(sp.r) || 12,
                    color: sp.c || "#38bdf8",
                    coreColor: sp.cc || "#ffffff",
                    rebatido: Boolean(sp.rb),
                    skillId: sp.sid || null,
                    skillName: sp.sn || null,
                    life: Number(sp.l) || 0.5,
                    maxLife: Number(sp.ml) || 2.5,
                    trail: [
                        { x: px - vx * 0.035, y: py - vy * 0.035 },
                        { x: px, y: py }
                    ]
                };
            });
        }

        if (Array.isArray(snap.beams)) {
            gameState.beams = snap.beams.map((sb) => ({
                tipo: sb.tp || "feixe",
                owner: (sb.oi >= 0 && fightersList[sb.oi]) ? fightersList[sb.oi] : null,
                x: Number(sb.x) || 0,
                y: Number(sb.y) || 0,
                angle: Number(sb.a) || 0,
                currentLength: Number(sb.len) || 0,
                halfWidth: Number(sb.hw) || 16,
                color: sb.c || "#38bdf8",
                coreColor: sb.cc || "#ffffff",
                life: Number(sb.l) || 0.5,
                maxLife: Number(sb.ml) || 1.0,
                skillId: sb.sid || null,
                skillName: sb.sn || null,
                isFlame: Boolean(sb.fl)
            }));
        }

        if (snap.esferas && typeof snap.esferas === "object") {
            gameState.dragonBallMode = Boolean(snap.esferas.on);
            gameState.dbTeamBalls = {
                A: Array.isArray(snap.esferas.tA) ? snap.esferas.tA.slice() : [],
                B: Array.isArray(snap.esferas.tB) ? snap.esferas.tB.slice() : []
            };
            if (Array.isArray(snap.esferas.list)) {
                gameState.dragonBalls = snap.esferas.list.map((b) => ({
                    stars: b.s || 1,
                    state: b.st || "UNSPAWNED",
                    x: Number(b.x) || 0,
                    y: Number(b.y) || 0,
                    vx: Number(b.vx) || 0,
                    vy: Number(b.vy) || 0,
                    telegraphTimer: Number(b.tt) || 0,
                    bobPhase: Number(b.bp) || 0
                }));
            }
        }

        if (Array.isArray(snap.drops)) {
            gameState.arenaDrops = snap.drops
                .map((sd) => {
                    const item = (sd && sd.id && DROPS_ARENA && DROPS_ARENA[sd.id]) ? DROPS_ARENA[sd.id] : null;
                    if (!item) return null;
                    return {
                        item,
                        x: Number(sd.x) || 0,
                        y: Number(sd.y) || 0,
                        phase: sd.ph || "ACTIVE",
                        phaseTimer: Number(sd.pt) || 0,
                        maxPhaseTimer: Number(sd.mpt) || 12,
                        bobPhase: Number(sd.bp) || 0
                    };
                })
                .filter(Boolean);
        }

        if (snap.beamClash) {
            const bc = snap.beamClash;
            const f1 = (bc.f1i >= 0 && fightersList[bc.f1i]) ? fightersList[bc.f1i] : fightersList[0];
            const f2 = (bc.f2i >= 0 && fightersList[bc.f2i]) ? fightersList[bc.f2i] : fightersList[1];
            if (f1 && f2) {
                gameState.beamClash = {
                    f1,
                    f2,
                    progress: Number(bc.p) || 50,
                    timeLeft: Number(bc.tl) || 0,
                    clashX: Number(bc.cx) || 0,
                    clashY: Number(bc.cy) || 0,
                    pulse: Number(bc.pl) || 0,
                    beam1: {
                        halfWidth: (bc.b1 && bc.b1.hw) || 18,
                        color: (bc.b1 && bc.b1.c) || "#38bdf8",
                        coreColor: (bc.b1 && bc.b1.cc) || "#ffffff",
                        tipo: (bc.b1 && bc.b1.tp) || "feixe"
                    },
                    beam2: {
                        halfWidth: (bc.b2 && bc.b2.hw) || 18,
                        color: (bc.b2 && bc.b2.c) || "#ec4899",
                        coreColor: (bc.b2 && bc.b2.cc) || "#ffffff",
                        tipo: (bc.b2 && bc.b2.tp) || "feixe"
                    }
                };
            }
        } else {
            gameState.beamClash = null;
        }

        if (snap.powerClash && snap.powerClash.a) {
            const pc = snap.powerClash;
            const f1 = (pc.f1i >= 0 && fightersList[pc.f1i]) ? fightersList[pc.f1i] : fightersList[0];
            const f2 = (pc.f2i >= 0 && fightersList[pc.f2i]) ? fightersList[pc.f2i] : fightersList[1];
            if (f1 && f2) {
                gameState.powerClash = {
                    active: true,
                    f1,
                    f2,
                    timer: Number(pc.t) || 0,
                    maxTimer: Number(pc.mt) || 1.2,
                    score1: Number(pc.s1) || 0,
                    score2: Number(pc.s2) || 0
                };
            }
        } else {
            gameState.powerClash = null;
        }

        if (Array.isArray(snap.sfxQueue) && snap.sfxQueue.length > 0) {
            const playFn = typeof DA._rawPlaySfx === "function"
                ? DA._rawPlaySfx
                : (typeof DA.playSfx === "function" ? DA.playSfx : null);
            if (playFn) {
                for (let i = 0; i < snap.sfxQueue.length; i++) {
                    const entry = snap.sfxQueue[i];
                    try {
                        if (typeof entry === "string") {
                            playFn(entry);
                        } else if (entry && typeof entry === "object" && entry.k) {
                            playFn(entry.k, entry.o || undefined);
                        }
                    } catch (err) {
                        // Isola erro de áudio local no Guest
                    }
                }
            }
        }
    }

    function stepOnlineGuestFrame(dt) {
        if (DA.net && typeof DA.net.sendInput === "function") {
            DA.net.sendInput(captureLocalInputForOnlineGuest());
        }

        if (DA.net && DA.net._hasPendingSnapshot && DA.net.latestSnapshot) {
            DA.net._hasPendingSnapshot = false;
            applyOnlineSnapshot(DA.net.latestSnapshot);
        }

        const fightersList = typeof getActiveFighters === "function"
            ? getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const lerpAlpha = clamp(dt * 18, 0, 1);

        for (let i = 0; i < fightersList.length; i++) {
            const f = fightersList[i];
            if (!f) continue;
            if (typeof f._netTargetX === "number" && typeof f._netTargetY === "number") {
                const delta = Math.hypot(f._netTargetX - f.x, f._netTargetY - f.y);
                if (delta >= ONLINE_SNAP_DELTA_THRESHOLD) {
                    f.x = f._netTargetX;
                    f.y = f._netTargetY;
                } else if (delta > 0.1) {
                    f.x = lerp(f.x, f._netTargetX, lerpAlpha);
                    f.y = lerp(f.y, f._netTargetY, lerpAlpha);
                }
            }
            f.hpTrail = lerp(f.hpTrail !== undefined ? f.hpTrail : f.hp, f.hp, clamp(4.2 * dt, 0, 1));
            f.floatOffsetY = Math.sin((gameState.time || 0) * 3.2 + i * 1.3) * 4;
        }

        if (gameState.matchOver && !gameState.koMenuReady) {
            gameState.koTimer += dt;
            if (gameState.koTimer >= KO_WAIT_DURATION) {
                gameState.koMenuReady = true;
                if (typeof DA.playAnnouncer === "function") DA.playAnnouncer("victory");
                notifyUIChange();
            }
        }

        if (typeof updateEffects === "function") updateEffects(dt);
        updateScreenShake(dt);
        safeUpdateCamera(dt);
    }

    function handleOnlineDisconnectInCombat(reason) {
        if (gameState.screen !== "LUTANDO" || !gameState.onlineMode) return;
        gameState.onlineDisconnectNotice = {
            active: true,
            reason: reason || "Conexão perdida com o parceiro."
        };
        gameState.paused = true;
        clearAllInputs();
        spawnBanner("CONEXÃO ONLINE PERDIDA!", "#f87171");
        notifyUIChange();
    }

    function bindOnlineCombatListeners() {
        if (_onlineListenersBound || !DA.net || typeof DA.net.on !== "function") return;
        _onlineListenersBound = true;

        DA.net.on("match_control", (action, payload) => {
            if (action === "start_match") {
                startOnlineMatch(payload || DA.net.lobbyState, { broadcast: false });
            } else if (action === "rematch_request") {
                if (gameState.screen === "LUTANDO" || gameState.matchOver) {
                    if (isOnlineHost()) {
                        startOnlineMatch(DA.net.lobbyState, { controlAction: "start_match", broadcast: true });
                    } else {
                        startOnlineMatch(payload || DA.net.lobbyState, { broadcast: false });
                    }
                }
            } else if (action === "return_lobby") {
                returnToOnlineLobby({ broadcast: false });
            }
        });

        DA.net.on("disconnect", (reason) => {
            handleOnlineDisconnectInCombat(reason);
        });

        DA.net.on("error", (info) => {
            const msg = (info && info.error) ? info.error : "Erro de rede P2P.";
            handleOnlineDisconnectInCombat(msg);
        });

        if (typeof DA.canvas !== "undefined" && DA.canvas && typeof DA.canvas.addEventListener === "function") {
            DA.canvas.addEventListener("pointerdown", () => {
                if (gameState.screen === "LUTANDO" && gameState.onlineDisconnectNotice && gameState.onlineDisconnectNotice.active) {
                    returnToMenu();
                }
            });
        }
    }

    bindOnlineCombatListeners();

    function gameLoop(timestamp) {
        if (!lastTime) lastTime = timestamp;
        const rawDt = (timestamp - lastTime) / 1000;
        lastTime = timestamp;

        pollGamepads();

        const dialoguePaused = Boolean(gameState.story && gameState.story.active && gameState.story.dialogueActive);

        if (gameState.screen === "LUTANDO" && !gameState.paused) {
            if (dialoguePaused) {
                safeUpdateCamera(Math.min(rawDt, 0.033));
            } else if (isOnlineGuestCombat()) {
                const stepDt = Math.min(rawDt, 0.033);
                stepOnlineGuestFrame(stepDt);
            } else {
                const isCpuMatch = isAnyCpuVsCpuActive();
                const steps = (isCpuMatch && [1, 2, 4].includes(gameState.simSpeed)) ? gameState.simSpeed : 1;
                const stepDt = Math.min(rawDt, 0.033);
                const hostOnline = isOnlineHostCombat();
                for (let s = 0; s < steps; s++) {
                    if (hostOnline && DA.net) {
                        applyRemoteInputToSlot2(DA.net.remoteInput);
                    }
                    stepSimulation(stepDt);
                    if (hostOnline && DA.net && (gameState.simFrame % 2) === 0) {
                        DA.net.sendSnapshot(buildOnlineSnapshot());
                    }
                }
            }
        } else if (gameState.screen === "LUTANDO" && gameState.paused && isOnlineGuestCombat() &&
            !(gameState.onlineDisconnectNotice && gameState.onlineDisconnectNotice.active)) {
            // Mesmo com overlay de pausa aberto localmente no Guest, mantém o estado sincronizado com o Host
            if (DA.net && DA.net._hasPendingSnapshot && DA.net.latestSnapshot) {
                DA.net._hasPendingSnapshot = false;
                applyOnlineSnapshot(DA.net.latestSnapshot);
            }
        }

        if (typeof DA.updateAudioLoops === "function") {
            DA.updateAudioLoops(gameState);
        }

        updateTouchHudVisuals();
        safeRender();
        requestAnimationFrame(gameLoop);
    }

    function stepDebugFrame(dt = 1 / 60) {
        const stepDt = (Number.isFinite(Number(dt)) && Number(dt) > 0) ? Number(dt) : (1 / 60);
        stepSimulation(stepDt);
        safeRender();
        return {
            simFrame: gameState.simFrame || 0,
            time: gameState.time || 0
        };
    }

    Object.assign(DA, {
        input,
        inputControllers,
        getClasse,
        getEstiloRacial,
        isHumanSurvivalActive,
        getGrabReach,
        getFighterSlot,
        getFighterLogLabel,
        getEffectiveVelMult,
        getKnockbackRecebidoMult,
        getSkillOConfig,
        getEspecialSkill,
        getUltimateSkill,
        getHumanFighterBySlot,
        isSecondHumanActive,
        syncLegacyAliases,
        isFighterHumanControlled,
        isPlayerHumanControlled,
        isEnemyHumanControlled,
        isAnyCpuVsCpuActive,
        getCurrentTournamentMatch,
        getNextPendingTournamentMatch,
        isCurrentTournamentMatchCpuVsCpu,
        getTournamentRoundLabel,
        getTournamentRoundShortLabel,
        getTournamentFormatLabel,
        initTournamentBracket,
        recomputeTournamentGroupStandings,
        startTournamentMatch,
        simulateNextCpuTournamentMatch,
        simulateCurrentTournamentGroupRound,
        simulateCurrentTournamentRound,
        computeTournamentMVPsAndRanking,
        exportTournamentCSV,
        buildInputFrame,
        serializeMatchState,
        pollGamepads,
        handleKeyDown,
        handleKeyUp,
        clearAllInputs,
        setTouchMove,
        setTouchAction,
        clearTouchInput,
        updateTouchHudVisuals,
        initTouchControlsBridge,
        getKiCost,
        getParryWindow,
        getTeleportCost,
        getEffectiveKiRegenCarga,
        getEffectiveVelMult,
        getCooldownU,
        getTeleportCooldown,
        getParryCooldown,
        getDefesaDelay,
        getTacticalGuardMultiplier,
        computeTacticalDamageBonus,
        getDirectionalInput,
        clearElasticArm,
        cancelGenkiChargeIfInterrupted,
        triggerInsufficientKi,
        applyImperialDamageReduction,
        applyHpDamageWithImperialSurvival,
        getGuardDamageOffensiveMult,
        applyDamagePassive,
        registerComboHit,
        handleFighterKO,
        attemptTagSwitch,
        triggerPartnerAssist,
        startTeamFusion,
        updateFusionSystem,
        splitTeamFusion,
        resetMatch,
        startMatchFromSelection,
        startStoryEpisode,
        advanceStoryDialogue,
        skipStoryDialogue,
        skipMatchCountdown,
        returnToMenu,
        returnToSelection,
        togglePause,
        toggleGameMode,
        setAIDifficulty,
        setSimSpeed,
        cycleSimSpeed,
        randomizeEnemyLoadout,
        cyclePlayerRace,
        cyclePlayerClass,
        isActionLocked,
        isHakaiAuraCancelingK,
        startBeamClash,
        pushBeamClash,
        updateBeamClash,
        queueMeleeAttack,
        startNextMeleeStep,
        triggerSkillK,
        triggerSkillO,
        startElasticPunch,
        updateElasticArm,
        fireCurvedKiBlast,
        fireDeathBeam,
        fireCuttingDisc,
        startKamehameha,
        launchGenkiDama,
        attemptTeleport,
        attemptComboBreaker,
        attemptAerialGrab,
        releaseHeavySpinAttack,
        applyDamage,
        updateArenaDrops,
        damageArenaDrop,
        dropDragonBallsFromFighter,
        reboundDragonBall,
        updateDragonBalls,
        syncTeamDragonBalls,
        spawnDragonBallLiveMapCycle,
        damageDbContainer,
        checkAttackHitDbContainers,
        checkSegmentHitDbContainers,
        purifyDragonBallIfCorrupted,
        executeDragonWish,
        getActiveDragonType,
        getDragonBallPhysicsRadius,
        updateCombatAndKi,
        stepSimulation,
        stepDebugFrame,
        pushPowerClash,
        isInPowerClash,
        startDragonPursuit,
        completeTrainingObjective,
        recordSessionScore,
        recordMatchToProfile,
        startOnlineMatch,
        requestOnlineRematch,
        returnToOnlineLobby,
        buildOnlineSnapshot,
        applyOnlineSnapshot,
        applyRemoteInputToSlot2,
        captureLocalInputForOnlineGuest,
        stepOnlineGuestFrame,
        gameLoop
    });

    if (typeof window.addEventListener === "function") {
        window.addEventListener("resize", () => safeResizeCanvas());
    }

    window.onload = function () {
        safeResizeCanvas();
        if (typeof generateScenery === "function") {
            generateScenery();
        } else if (typeof DA.generateScenery === "function") {
            DA.generateScenery();
        }
        resetMatch();
        if (window.DA_HEADLESS_LAB === true) return;
        initTouchControlsBridge();
        requestAnimationFrame(gameLoop);
    };
})();