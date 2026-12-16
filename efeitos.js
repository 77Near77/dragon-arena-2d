(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});
    const {
        ESTADOS,
        CONFIG,
        gameState,
        clamp,
        lerp,
        getHabilidade
    } = DA;

    // ==========================================
    // EFEITOS VISUAIS, PARTÍCULAS E CÂMERA (v9.0e)
    // ==========================================
    const VFX_POOL_CAPS = {
        particles: 260,
        speedLines: 84,
        shockwaves: 28,
        dustParticles: 80,
        afterimages: 28
    };

    const PRISM_PALETTE = ["#f43f5e", "#f59e0b", "#fde047", "#4ade80", "#38bdf8", "#a855f7", "#ec4899"];
    const PRISM_PALETTE_WHITE = ["#f43f5e", "#f59e0b", "#fde047", "#4ade80", "#38bdf8", "#a855f7", "#ec4899", "#ffffff"];
    const JANEMBA_COLORS = ["#e879f9", "#f43f5e", "#38bdf8", "#fde047", "#a855f7"];
    const HAKAI_COLORS = ["#581c87", "#7e22ce", "#a855f7", "#d946ef", "#3b0764"];
    const TSUFURUJIN_DRAIN_COLORS = ["#dc2626", "#7f1d1d", "#18181b", "#f87171"];
    const HEAVY_U_PALETTE_MAP = {
        meteor_dive: ["#fde047", "#f97316"],
        mystic_palm: ["#4ade80", "#bbf7d0"],
        majin_ball: ["#f472b6", "#ec4899"],
        imperial_pierce: ["#c084fc", "#f8fafc"],
        kinetic_bash: ["#22d3ee", "#34d399"],
        dragon_palm: ["#fde047", "#38bdf8"],
        abyssal_slash: ["#9333ea", "#be123c"],
        telekinetic_hold: ["#fde047", "#fef08a"],
        hakai_rush: ["#581c87", "#d946ef"],
        staff_pulse: ["#e2e8f0", "#7dd3fc"],
        vengeful_charge: ["#dc2626", "#f87171"],
        elite_squad: ["#a855f7", "#38bdf8", "#ef4444", "#f97316", "#84cc16"],
        dark_dragon: ["#0f172a", "#9333ea"],
        power_pole: ["#ef4444", "#fde047"],
        colossus_slam: ["#f59e0b", "#ef4444"],
        janemba_cubes: ["#e879f9", "#38bdf8"],
        brutal_ram: ["#22c55e", "#a855f7"]
    };

    function pushCapped(arr, item, cap) {
        if (!Array.isArray(arr)) return;
        if (arr.length >= cap) {
            arr.shift();
        }
        arr.push(item);
    }

    function trimPool(arr, cap) {
        if (Array.isArray(arr) && arr.length > cap) {
            arr.splice(0, arr.length - cap);
        }
    }

    /** Spawn crisp short radial anime speed lines outward from an impact origin. */
    function spawnImpactSpeedLines(x, y, color, lineCount, speedBase, lengthBase, lifeBase) {
        if (!Array.isArray(gameState.speedLines)) {
            gameState.speedLines = [];
        }
        const accentColor = color || "rgba(253, 224, 71, 0.92)";
        const count = Math.max(1, Math.round(lineCount));
        const sector = (Math.PI * 2) / count;
        for (let i = 0; i < count; i++) {
            const ang = i * sector + (Math.random() - 0.5) * sector * 0.65;
            const offset = 10 + Math.random() * 14;
            const spd = speedBase * (0.82 + Math.random() * 0.46);
            const len = lengthBase * (0.78 + Math.random() * 0.50);
            const life = lifeBase * (0.84 + Math.random() * 0.32);
            pushCapped(gameState.speedLines, {
                x: x + Math.cos(ang) * offset,
                y: y + Math.sin(ang) * offset,
                angle: ang + Math.PI,
                length: len,
                speed: spd,
                color: (i % 2 === 0) ? "rgba(255, 255, 255, 0.94)" : accentColor,
                life,
                maxLife: life
            }, VFX_POOL_CAPS.speedLines);
        }
    }

    /** Spawn rising Ki embers/glints around a combat impact point. */
    function spawnRisingKiParticles(x, y, color, count, spreadRadius = 34, speedScale = 1.0) {
        if (!Array.isArray(gameState.particles)) {
            gameState.particles = [];
        }
        const kiColor = color || "#fde047";
        const total = Math.max(1, Math.round(count));
        for (let i = 0; i < total; i++) {
            const isCrystal = i % 3 === 0;
            const life = 0.28 + Math.random() * 0.24;
            pushCapped(gameState.particles, {
                shape: isCrystal ? "crystal" : undefined,
                x: x + (Math.random() - 0.5) * spreadRadius * 2,
                y: y + (Math.random() - 0.35) * spreadRadius * 1.1,
                vx: (Math.random() - 0.5) * 56 * speedScale,
                vy: -(95 + Math.random() * 135) * speedScale,
                size: isCrystal ? (2.2 + Math.random() * 2.2) : (2.0 + Math.random() * 2.8),
                life,
                maxLife: life,
                color: (i % 4 === 0) ? "#ffffff" : kiColor
            }, VFX_POOL_CAPS.particles);
        }
    }

    function resolveUltimateSkill(fighter) {
        if (typeof DA.getUltimateSkill === "function") {
            return DA.getUltimateSkill(fighter);
        }
        return getHabilidade(fighter ? fighter.ultimateId : null, "genki_dama");
    }

    function addScreenShake(magnitude, duration) {
        if (magnitude >= gameState.camera.shakeMag) {
            gameState.camera.shakeMag = magnitude;
            gameState.camera.shakeTime = Math.max(gameState.camera.shakeTime, duration);
        }
    }

    function updateScreenShake(dt) {
        if (gameState.camera.shakeTime > 0) {
            gameState.camera.shakeTime -= dt;
            const mag = gameState.camera.shakeMag;
            gameState.camera.shakeX = (Math.random() - 0.5) * 2 * mag;
            gameState.camera.shakeY = (Math.random() - 0.5) * 2 * mag;
            gameState.camera.shakeMag *= Math.exp(-9.5 * dt);
        } else {
            gameState.camera.shakeMag = 0;
            gameState.camera.shakeX = 0;
            gameState.camera.shakeY = 0;
        }
    }

    function updateCamera(dt) {
        const allFighters = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        if (allFighters.length === 0) return;

        const living = typeof DA.getLivingFighters === "function"
            ? DA.getLivingFighters()
            : allFighters.filter((f) => f && !f.knockedOut);
        const tracked = living.length > 0 ? living : allFighters;

        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const f of tracked) {
            if (!f) continue;
            if (f.x < minX) minX = f.x;
            if (f.x > maxX) maxX = f.x;
            if (f.y < minY) minY = f.y;
            if (f.y > maxY) maxY = f.y;
        }
        if (!Number.isFinite(minX)) return;

        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;

        const cin = gameState.cinematic;
        const seq = gameState.shenlongSequence;
        const ws = gameState.dbWishState;
        const hasShenlong = Boolean(gameState.dragonBallMode && seq && seq.active);
        const hasWish = Boolean(gameState.dragonBallMode && ws && ws.active);
        const hasDragonSummon = hasShenlong || hasWish;
        const hasCin = !hasDragonSummon && Boolean(cin && cin.timer > 0);
        let focusX = (minX + maxX) * 0.5;
        let focusY = (minY + maxY) * 0.5;
        if (hasDragonSummon) {
            const sumX = hasWish ? (ws.summonerX || focusX) : (seq.winnerX || focusX);
            const sumY = hasWish ? (ws.summonerY || focusY) : (seq.winnerY || focusY);
            focusX = lerp(focusX, sumX, 0.60);
            focusY = lerp(focusY, Math.max(380, sumY - 120), 0.60);
        } else if (hasCin && cin.type === "KO") {
            const koVictim = cin.focusFighter || allFighters.find((f) => f && f.knockedOut) || null;
            if (koVictim) {
                cin.focusX = koVictim.x;
                cin.focusY = Math.min(CONFIG.ARENA.GROUND_Y - 40, koVictim.y + (koVictim.floatOffsetY || 0));
            }
            if (typeof cin.focusX === "number" && typeof cin.focusY === "number") {
                focusX = lerp(focusX, cin.focusX, 0.78);
                focusY = lerp(focusY, cin.focusY, 0.78);
            }
        } else if (hasCin && typeof cin.focusX === "number" && typeof cin.focusY === "number") {
            const blend = 0.30;
            focusX = lerp(focusX, cin.focusX, blend);
            focusY = lerp(focusY, cin.focusY, blend);
        }

        const isMulti = allFighters.length > 2;
        const padX = isMulti ? 520 : 420;
        const padY = isMulti ? 360 : 320;
        const distX = (maxX - minX) + padX;
        const distY = (maxY - minY) + padY;
        const minZoomFloor = isMulti ? 0.48 : CONFIG.CAMERA.MIN_ZOOM;
        const baseZoom = clamp(Math.min(vw / distX, vh / distY), minZoomFloor, CONFIG.CAMERA.MAX_ZOOM);
        const zoomBonus = hasDragonSummon ? -0.10 : (hasCin ? (cin.zoomBonus || 0) : 0);
        const desiredZoom = clamp(baseZoom + zoomBonus, minZoomFloor, CONFIG.CAMERA.MAX_ZOOM + 0.28);

        const zoomRate = hasCin ? (CONFIG.CAMERA.ZOOM_SMOOTHNESS * 1.9) : CONFIG.CAMERA.ZOOM_SMOOTHNESS;
        const zoomSmooth = 1 - Math.exp(-zoomRate * dt);
        gameState.camera.zoom = lerp(gameState.camera.zoom, desiredZoom, zoomSmooth);

        const z = gameState.camera.zoom;
        const halfViewW = (vw * 0.5) / z;
        const halfViewH = (vh * 0.5) / z;

        const minCamX = Math.min(CONFIG.ARENA.WIDTH * 0.5, halfViewW);
        const maxCamX = Math.max(CONFIG.ARENA.WIDTH * 0.5, CONFIG.ARENA.WIDTH - halfViewW);
        const minCamY = Math.min(CONFIG.ARENA.HEIGHT * 0.5, halfViewH);
        const maxCamY = Math.max(CONFIG.ARENA.HEIGHT * 0.5, CONFIG.ARENA.HEIGHT - halfViewH);

        const camRate = hasCin ? (CONFIG.CAMERA.SMOOTHNESS * 1.6) : CONFIG.CAMERA.SMOOTHNESS;
        const smooth = 1 - Math.exp(-camRate * dt);
        gameState.camera.x = lerp(gameState.camera.x, clamp(focusX, minCamX, maxCamX), smooth);
        gameState.camera.y = lerp(gameState.camera.y, clamp(focusY, minCamY, maxCamY), smooth);

        updateScreenShake(dt);
    }

    // v16.2a: crateras temporárias no solo (~4.5s, fade-out suave, rachaduras + poeira)
    function spawnGroundCrater(x, y, radius) {
        if (!Array.isArray(gameState.groundCraters)) gameState.groundCraters = [];
        const gy = (typeof y === "number" && y > 0) ? Math.max(y, CONFIG.ARENA.GROUND_Y) : CONFIG.ARENA.GROUND_Y;
        const r = clamp(Number(radius) || 60, 30, 240);
        const cracks = [];
        for (let i = 0; i < 9; i++) {
            const ang = (i / 9) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
            const rr = r * (0.9 + Math.random() * 0.7);
            cracks.push({ dx: Math.cos(ang) * rr, dy: Math.sin(ang) * rr * 0.27 });
        }
        const dust = [];
        for (let i = 0; i < 7; i++) {
            dust.push({
                ox: (Math.random() - 0.5) * r * 1.4,
                vx: (Math.random() - 0.5) * 26,
                rise: 14 + Math.random() * 22,
                size: 7 + Math.random() * 9
            });
        }
        const life = 4.5;
        gameState.groundCraters.push({
            x: clamp(x, 60, CONFIG.ARENA.WIDTH - 60),
            y: gy,
            radius: r,
            cracks, dust,
            life, maxLife: life
        });
        if (gameState.groundCraters.length > 14) gameState.groundCraters.shift();
    }

    function spawnCrater(x, scale = 1.0, duration = 8.0) {
        spawnGroundCrater(x, CONFIG.ARENA.GROUND_Y, 58 * scale);
        const cracks = [];
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            cracks.push({
                dx: Math.cos(ang) * (58 + Math.random() * 48) * scale,
                dy: Math.sin(ang) * (14 + Math.random() * 16) * scale
            });
        }
        gameState.craters.push({
            x: clamp(x, 90, CONFIG.ARENA.WIDTH - 90),
            y: CONFIG.ARENA.GROUND_Y + 6,
            scale, cracks,
            life: duration,
            maxLife: duration
        });
    }

    function spawnShieldShatter(x, y, isGoldCyan = false) {
        for (let i = 0; i < 32; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 180 + Math.random() * 440;
            const color = isGoldCyan
                ? (i % 2 === 0 ? "#fde047" : "#38bdf8")
                : (i % 3 === 0 ? "#fca5a5" : "#7dd3fc");
            gameState.shieldShards.push({
                x: x + (Math.random() - 0.5) * 28,
                y: y + (Math.random() - 0.5) * 52,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 65,
                size: 5 + Math.random() * 8,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 16,
                color,
                life: 0.55 + Math.random() * 0.45, maxLife: 1.0
            });
        }
    }

    function spawnBanner(text, color = "#fde047") {
        gameState.banners.push({ text, color, life: 1.3, maxLife: 1.3, scale: 1.45 });
        if (gameState.banners.length > 3) gameState.banners.shift();
    }

    function spawnAfterimage(fighter, life = 0.26, tint = null) {
        if (!Array.isArray(gameState.afterimages)) {
            gameState.afterimages = [];
        }
        pushCapped(gameState.afterimages, {
            x: fighter.x,
            y: fighter.y + fighter.floatOffsetY,
            facing: fighter.facing,
            tilt: fighter.tilt,
            estado: fighter.estado,
            comboPasso: fighter.comboPasso,
            raca: fighter.raca,
            escalaVisual: fighter.escalaVisual || 1.0,
            escalaFisica: fighter.escalaFisica || 1.0,
            silhueta: fighter.silhueta || "padrao",
            estiloVisual: fighter.estiloVisual || (fighter.personagem ? fighter.personagem.id : null),
            cabeloLongo: Boolean(fighter.cabeloLongo),
            visualCapaBranca: Boolean(fighter.visualCapaBranca),
            visualColeteFusao: Boolean(fighter.visualColeteFusao),
            visualGiGohan: Boolean(fighter.visualGiGohan),
            antenaLonga: Boolean(fighter.antenaLonga),
            auraAnulaProjK: Boolean(fighter.auraAnulaProjK),
            formaNome: fighter.formaNome || "BASE",
            tint: tint || fighter.raca.corAura,
            life, maxLife: life
        }, VFX_POOL_CAPS.afterimages);
    }

    function spawnImpactDebris(x, y, count = 8, speedScale = 1.0, rockColor = null) {
        if (!Array.isArray(gameState.debris)) {
            gameState.debris = [];
        }
        const arena = (DA.ARENAS && gameState.arenaId && DA.ARENAS[gameState.arenaId]) ? DA.ARENAS[gameState.arenaId] : null;
        const baseColor = rockColor || (arena && arena.rockColor) || "#9a6b48";
        const shadowColor = (arena && arena.craterColor) || "#573720";

        for (let i = 0; i < count; i++) {
            if (gameState.debris.length >= 64) gameState.debris.shift();
            const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7 + (Math.random() - 0.5) * 0.9;
            const spd = (190 + Math.random() * 380) * speedScale;
            const size = 5 + Math.random() * 8;
            const shapeSides = 4 + Math.floor(Math.random() * 3);
            gameState.debris.push({
                x: x + (Math.random() - 0.5) * 32,
                y: y + (Math.random() - 0.5) * 24,
                vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 140 * speedScale,
                vy: Math.sin(ang) * spd - 90 * speedScale,
                size,
                sides: shapeSides,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 16,
                color: baseColor,
                shadowColor,
                life: 0.65 + Math.random() * 0.55,
                maxLife: 1.2
            });
        }
    }

    function spawnShockwave(x, y, startR, maxR, color, duration = 0.22) {
        if (!Array.isArray(gameState.shockwaves)) {
            gameState.shockwaves = [];
        }
        const waveColor = color || "#ffffff";
        const safeStartR = Number(startR) || 0;
        const safeMaxR = Number(maxR) || safeStartR + 40;
        const safeDuration = Math.max(0.05, Number(duration) || 0.22);

        pushCapped(gameState.shockwaves, {
            x, y, startR: safeStartR, radius: safeStartR, maxR: safeMaxR, color: waveColor,
            life: safeDuration, maxLife: safeDuration
        }, VFX_POOL_CAPS.shockwaves);

        const isHeavyWave = safeMaxR >= 105 || (safeMaxR >= 85 && safeDuration >= 0.28);
        const isUltimateWave = safeMaxR >= 165 || safeDuration >= 0.36;
        const isWhiteFlash = waveColor === "#ffffff" || waveColor === "#fff";

        if (isHeavyWave && !isWhiteFlash) {
            if (safeStartR >= 14 && gameState.shockwaves.length < VFX_POOL_CAPS.shockwaves - 2) {
                const innerDur = safeDuration * 0.65;
                pushCapped(gameState.shockwaves, {
                    x, y,
                    startR: safeStartR * 0.55,
                    radius: safeStartR * 0.55,
                    maxR: safeMaxR * 0.66,
                    color: "#ffffff",
                    life: innerDur,
                    maxLife: innerDur
                }, VFX_POOL_CAPS.shockwaves);
            }
            spawnImpactSpeedLines(
                x, y, waveColor,
                isUltimateWave ? 8 : 5,
                isUltimateWave ? 460 : 340,
                isUltimateWave ? 30 : 20,
                isUltimateWave ? 0.16 : 0.12
            );
            spawnRisingKiParticles(
                x, y, waveColor,
                isUltimateWave ? 6 : 3,
                clamp(safeMaxR * 0.28, 22, 64),
                isUltimateWave ? 1.2 : 1.0
            );
        }
    }

    function spawnSlashArc(fighter, stepData) {
        const baseAngle = Math.atan2(fighter.attackDirY, fighter.attackDirX);
        const physScale = fighter.escalaFisica || 1.0;
        const reachScale = fighter.colosso ? 1.35 : (fighter.formaAlcanceMult || 1.0);
        const extraMult = stepData.arcScaleMult || 1.0;
        const arcScale = Math.max(physScale, reachScale) * extraMult;
        gameState.slashArcs.push({
            x: fighter.x + fighter.attackDirX * 26 * physScale,
            y: fighter.y + fighter.floatOffsetY + fighter.attackDirY * 26 * physScale,
            angle: baseAngle,
            radius: (stepData.finalizador ? 64 : 46) * arcScale,
            spread: stepData.finalizador ? 1.9 : 1.35,
            color: stepData.corArco,
            lineWidth: (stepData.finalizador ? 10 : 6) * (physScale > 1.2 ? 1.25 : 1.0),
            isChicoteCauda: Boolean(stepData.isChicoteCauda),
            isCorteSombrio: Boolean(stepData.isCorteSombrio),
            life: 0.16, maxLife: 0.16
        });
    }

    function spawnTeleportLines(x1, y1, x2, y2) {
        if (!Array.isArray(gameState.speedLines)) {
            gameState.speedLines = [];
        }
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const dist = Math.hypot(x2 - x1, y2 - y1);
        for (let i = 0; i < 8; i++) {
            const t = i / 8;
            const perp = (Math.random() - 0.5) * 44;
            pushCapped(gameState.speedLines, {
                x: lerp(x1, x2, t) - Math.sin(angle) * perp,
                y: lerp(y1, y2, t) + Math.cos(angle) * perp,
                angle, length: clamp(dist * 0.28, 35, 95),
                speed: 220,
                color: "rgba(186, 230, 253, 0.92)",
                life: 0.22, maxLife: 0.22
            }, VFX_POOL_CAPS.speedLines);
        }
    }

    function spawnImpactSparks(x, y, color, count = 16) {
        if (!Array.isArray(gameState.particles)) {
            gameState.particles = [];
        }
        const total = Math.max(0, Math.round(count));
        const sparkColor = color || "#fde047";
        const isHeavy = total >= 22;
        const isUltimate = total >= 32;

        for (let i = 0; i < total; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (isUltimate ? 190 : 150) + Math.random() * (isUltimate ? 440 : 380);
            const isCrystal = isHeavy && i % 5 === 0;
            pushCapped(gameState.particles, {
                shape: isCrystal ? "crystal" : undefined,
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: isCrystal ? (2.6 + Math.random() * 2.6) : (2.2 + Math.random() * 4),
                life: 0.22 + Math.random() * 0.24, maxLife: 0.46,
                color: (isHeavy && i % 6 === 0) ? "#ffffff" : sparkColor
            }, VFX_POOL_CAPS.particles);
        }

        if (total >= 10) {
            const risingCount = isUltimate ? 9 : (isHeavy ? 6 : 2);
            spawnRisingKiParticles(
                x, y, sparkColor,
                risingCount,
                isUltimate ? 48 : (isHeavy ? 34 : 20),
                isUltimate ? 1.25 : (isHeavy ? 1.05 : 0.85)
            );
        }

        if (isHeavy) {
            spawnImpactSpeedLines(
                x, y, sparkColor,
                isUltimate ? 12 : 7,
                isUltimate ? 440 : 330,
                isUltimate ? 28 : 20,
                isUltimate ? 0.15 : 0.12
            );
        }
    }

    function spawnEnergyExplosion(x, y, color, coreColor) {
        spawnShockwave(x, y, 8, 66, color, 0.22);
        spawnShockwave(x, y, 4, 34, coreColor, 0.16);
        spawnImpactSparks(x, y, color, 18);
        spawnImpactSparks(x, y, coreColor, 8);
    }

    function spawnMegaGenkiExplosion(x, y, radius, color, hitGround) {
        const aoeVisual = Math.max(radius * 2.4, CONFIG.ESPECIAL_I.GENKI_AOE_MAX_RADIUS);
        spawnShockwave(x, y, radius * 0.4, aoeVisual * 1.45, color, 0.52);
        spawnShockwave(x, y, radius * 0.3, aoeVisual, "#ffffff", 0.38);
        spawnShockwave(x, y, radius * 0.2, aoeVisual * 0.72, "#fde047", 0.30);
        spawnImpactSparks(x, y, color, 48);
        spawnImpactSparks(x, y, "#ffffff", 26);
        addScreenShake(20.0, 0.44);

        if (hitGround) {
            spawnCrater(x, 2.0, CONFIG.ESPECIAL_I.GENKI_CRATER_DURATION);
            spawnImpactDebris(x, CONFIG.ARENA.GROUND_Y - 8, 16, 1.35);
            for (let i = 0; i < 24; i++) {
                gameState.dustParticles.push({
                    x: x + (Math.random() - 0.5) * 110,
                    y: CONFIG.ARENA.GROUND_Y - 6,
                    vx: (Math.random() - 0.5) * 580,
                    vy: -130 - Math.random() * 350,
                    size: 16 + Math.random() * 22,
                    life: 0.8 + Math.random() * 0.45, maxLife: 1.25
                });
            }
        } else {
            spawnImpactDebris(x, y, 8, 1.1);
        }
    }

    function spawnAreaExplosion(x, y, maxRadius, color = "#facc15", coreColor = "#fef9c3", extra = null) {
        if (!Array.isArray(gameState.areaExplosions)) {
            gameState.areaExplosions = [];
        }
        const safeExtra = (extra && typeof extra === "object") ? extra : {};
        gameState.areaExplosions.push({
            x,
            y,
            startR: 28,
            radius: 28,
            maxR: maxRadius,
            color,
            coreColor,
            isTaiyoken: Boolean(safeExtra.isTaiyoken),
            isKikoho: Boolean(safeExtra.isKikoho),
            isRelampago: Boolean(safeExtra.isRelampago || safeExtra.skillId === "relampago_absolvicao"),
            isPrismatic: Boolean(safeExtra.isPrismatic || safeExtra.prismatic || safeExtra.prismatico),
            isFusionFlash: Boolean(safeExtra.isFusionFlash),
            life: safeExtra.isTaiyoken ? 0.42 : 0.48,
            maxLife: safeExtra.isTaiyoken ? 0.42 : 0.48
        });

        if (safeExtra.isTaiyoken) {
            spawnShockwave(x, y, 22, maxRadius * 1.15, "#ffffff", 0.36);
            spawnShockwave(x, y, 14, maxRadius * 0.85, "#fde047", 0.30);
            spawnImpactSparks(x, y, "#fef08a", 34);
            spawnImpactSparks(x, y, "#ffffff", 22);
            return;
        }

        if (safeExtra.isRelampago || safeExtra.skillId === "relampago_absolvicao") {
            spawnShockwave(x, y, 24, maxRadius * 1.28, "#ffffff", 0.46);
            spawnShockwave(x, y, 16, maxRadius * 1.02, "#c084fc", 0.40);
            spawnShockwave(x, y, 10, maxRadius * 0.74, "#7e22ce", 0.30);
            spawnImpactSparks(x, y, "#ffffff", 34);
            spawnImpactSparks(x, y, "#c084fc", 34);
            spawnImpactSparks(x, y, "#7e22ce", 22);
        } else if (safeExtra.isPrismatic || safeExtra.prismatic || safeExtra.prismatico) {
            spawnPrismaticParticles(x, y, 32);
        }

        spawnShockwave(x, y, 22, maxRadius * 1.22, color, 0.48);
        spawnShockwave(x, y, 16, maxRadius * 0.96, "#ffffff", 0.36);
        spawnShockwave(x, y, 12, maxRadius * 0.70, coreColor, 0.28);
        spawnImpactSparks(x, y, color, 52);
        spawnImpactSparks(x, y, coreColor, 28);
        addScreenShake(22.0, 0.48);

        if (y + maxRadius * 0.85 >= CONFIG.ARENA.GROUND_Y) {
            spawnCrater(x, 2.1, CONFIG.ESPECIAL_I.GENKI_CRATER_DURATION);
            spawnImpactDebris(x, CONFIG.ARENA.GROUND_Y - 8, 18, 1.4);
            for (let i = 0; i < 26; i++) {
                gameState.dustParticles.push({
                    x: x + (Math.random() - 0.5) * maxRadius * 0.9,
                    y: CONFIG.ARENA.GROUND_Y - 6,
                    vx: (Math.random() - 0.5) * 640,
                    vy: -140 - Math.random() * 360,
                    size: 16 + Math.random() * 24,
                    life: 0.85 + Math.random() * 0.45,
                    maxLife: 1.3
                });
            }
        } else {
            spawnImpactDebris(x, y, 10, 1.15);
        }
    }

    function spawnTaiyokenFlash(x, y, radius = 340) {
        spawnAreaExplosion(x, y, radius, "#fde047", "#ffffff", { isTaiyoken: true });
    }

    function spawnPrismaticParticles(x, y, count = 20) {
        const total = Math.max(1, Math.round(count));
        for (let i = 0; i < total; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 85 + Math.random() * 290;
            const isCrystal = i % 2 === 0;
            pushCapped(gameState.particles, {
                shape: isCrystal ? "crystal" : undefined,
                x: x + (Math.random() - 0.5) * 32,
                y: y + (Math.random() - 0.5) * 32,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 26,
                size: isCrystal ? (2.6 + Math.random() * 3.4) : (2.2 + Math.random() * 3.2),
                life: 0.28 + Math.random() * 0.28,
                maxLife: 0.56,
                color: PRISM_PALETTE_WHITE[i % PRISM_PALETTE_WHITE.length]
            }, VFX_POOL_CAPS.particles);
        }
    }

    function spawnFusionFlash(x, y, method = "POTARA") {
        const isMetamoru = method === "METAMORU";
        const primary = isMetamoru ? "#38bdf8" : "#facc15";
        const secondary = isMetamoru ? "#facc15" : "#fef08a";
        if (!Array.isArray(gameState.areaExplosions)) {
            gameState.areaExplosions = [];
        }
        gameState.areaExplosions.push({
            x,
            y,
            startR: 18,
            radius: 18,
            maxR: isMetamoru ? 195 : 220,
            color: primary,
            coreColor: "#ffffff",
            isFusionFlash: true,
            life: 0.38,
            maxLife: 0.38
        });
        spawnShockwave(x, y, 14, 210, "#ffffff", 0.36);
        spawnShockwave(x, y, 10, 175, primary, 0.32);
        spawnShockwave(x, y, 8, 130, secondary, 0.24);
        spawnImpactSparks(x, y, primary, 30);
        spawnImpactSparks(x, y, secondary, 24);
        spawnImpactSparks(x, y, "#ffffff", 18);
        addScreenShake(12.5, 0.32);
    }

    function spawnFusionSplitEffect(x, y, method = "POTARA") {
        const isMetamoru = method === "METAMORU";
        const primary = isMetamoru ? "#38bdf8" : "#facc15";
        const secondary = isMetamoru ? "#fde047" : "#ffffff";
        spawnShockwave(x, y, 16, 150, primary, 0.30);
        spawnShockwave(x, y, 10, 110, secondary, 0.22);
        for (let i = 0; i < 28; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const ang = (side < 0 ? Math.PI : 0) + (Math.random() - 0.5) * 1.15;
            const spd = 140 + Math.random() * 260;
            gameState.particles.push({
                shape: i % 3 === 0 ? "crystal" : undefined,
                x: x + side * 10,
                y: y + (Math.random() - 0.5) * 28,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 20,
                size: 2.4 + Math.random() * 3.0,
                life: 0.28 + Math.random() * 0.24,
                maxLife: 0.52,
                color: i % 3 === 0 ? "#ffffff" : (i % 2 === 0 ? primary : secondary)
            });
        }
        addScreenShake(8.0, 0.22);
    }

    function spawnJanembaCubes(x, y, count = 22) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 90 + Math.random() * 310;
            const sz = 6 + Math.random() * 9;
            pushCapped(gameState.particles, {
                shape: "cube",
                x: x + (Math.random() - 0.5) * 34,
                y: y + (Math.random() - 0.5) * 52,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: sz,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 14,
                life: 0.28 + Math.random() * 0.24,
                maxLife: 0.52,
                color: JANEMBA_COLORS[i % JANEMBA_COLORS.length]
            }, VFX_POOL_CAPS.particles);
        }
    }

    function spawnHakaiParticles(x, y, count = 20) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 240;
            const isCube = i % 3 !== 0;
            pushCapped(gameState.particles, {
                shape: isCube ? "cube" : undefined,
                x: x + (Math.random() - 0.5) * 42,
                y: y + (Math.random() - 0.5) * 56,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 24,
                size: isCube ? (4.5 + Math.random() * 6.5) : (2.6 + Math.random() * 3.4),
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 12,
                life: 0.28 + Math.random() * 0.26,
                maxLife: 0.54,
                color: HAKAI_COLORS[i % HAKAI_COLORS.length]
            }, VFX_POOL_CAPS.particles);
        }
    }

    function spawnDivineHealParticles(x, y, color = "#fde047", count = 24) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 10 + Math.random() * 28;
            gameState.particles.push({
                x: x + Math.cos(ang) * dist,
                y: y + Math.sin(ang) * dist + 14,
                vx: (Math.random() - 0.5) * 34,
                vy: -75 - Math.random() * 95,
                size: 2.2 + Math.random() * 3.2,
                life: 0.34 + Math.random() * 0.28,
                maxLife: 0.62,
                color: i % 3 === 0 ? "#ffffff" : (i % 2 === 0 ? color : "#38bdf8")
            });
        }
    }

    function spawnAngelDodgeTrail(x1, y1, x2, y2) {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const dist = Math.hypot(x2 - x1, y2 - y1);
        spawnShockwave(x1, y1, 10, 62, "#e2e8f0", 0.22);
        spawnShockwave(x2, y2, 12, 74, "#7dd3fc", 0.24);
        for (let i = 0; i < 10; i++) {
            const t = i / 10;
            const perp = (Math.random() - 0.5) * 36;
            gameState.speedLines.push({
                x: lerp(x1, x2, t) - Math.sin(angle) * perp,
                y: lerp(y1, y2, t) + Math.cos(angle) * perp,
                angle,
                length: clamp(dist * 0.36, 30, 88),
                speed: 240,
                color: i % 2 === 0 ? "rgba(226, 232, 240, 0.94)" : "rgba(125, 211, 252, 0.92)",
                life: 0.24,
                maxLife: 0.24
            });
        }
        for (let i = 0; i < 16; i++) {
            const t = Math.random();
            const ang = Math.random() * Math.PI * 2;
            const spd = 45 + Math.random() * 145;
            gameState.particles.push({
                x: lerp(x1, x2, t) + (Math.random() - 0.5) * 26,
                y: lerp(y1, y2, t) + (Math.random() - 0.5) * 34,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 20,
                size: 2.2 + Math.random() * 3.0,
                life: 0.24 + Math.random() * 0.20,
                maxLife: 0.44,
                color: i % 3 === 0 ? "#ffffff" : (i % 2 === 0 ? "#e2e8f0" : "#38bdf8")
            });
        }
    }

    function spawnTsufurujinDrainParticles(fromX, fromY, toX, toY, count = 16) {
        const dx = toX - fromX;
        const dy = toY - fromY;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const travelSpeed = clamp(dist * 2.8, 220, 680);

        for (let i = 0; i < count; i++) {
            const spread = (Math.random() - 0.5) * 34;
            const perpX = -ny * spread;
            const perpY = nx * spread;
            const life = clamp(dist / travelSpeed, 0.22, 0.45);
            pushCapped(gameState.particles, {
                x: fromX + (Math.random() - 0.5) * 28,
                y: fromY + (Math.random() - 0.5) * 34,
                vx: nx * travelSpeed + perpX * 1.4,
                vy: ny * travelSpeed + perpY * 1.4,
                size: 2.6 + Math.random() * 3.2,
                life,
                maxLife: life,
                color: TSUFURUJIN_DRAIN_COLORS[i % TSUFURUJIN_DRAIN_COLORS.length]
            }, VFX_POOL_CAPS.particles);
        }
    }

    function spawnWallImpact(x, y, nx, ny, isGround = false) {
        spawnShockwave(x, y, 12, 85, isGround ? "#d99a5b" : "#f8fafc", 0.26);
        spawnImpactSparks(x, y, "#fde047", 18);
        spawnImpactDebris(x, y, isGround ? 10 : 7, 1.05);
        addScreenShake(8.5, 0.2);

        for (let i = 0; i < 10; i++) {
            gameState.dustParticles.push({
                x: x + (Math.random() - 0.5) * 30,
                y: y + (Math.random() - 0.5) * 18,
                vx: nx * (80 + Math.random() * 180) + (Math.random() - 0.5) * 140,
                vy: ny * (80 + Math.random() * 180) + (Math.random() - 0.5) * 140,
                size: 9 + Math.random() * 14,
                life: 0.45 + Math.random() * 0.35, maxLife: 0.8
            });
        }
    }

    function spawnFloatingText(x, y, text, color = "#ffffff", size = 14) {
        gameState.floatingTexts.push({
            x: x + (Math.random() - 0.5) * 22,
            y, vy: -56, text, color, size,
            life: 1.05, maxLife: 1.05
        });
    }

    function updateEffects(dt) {
        const p = gameState.player;
        const e = gameState.enemy;
        const activeFighters = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [p, e].filter(Boolean);

        const seq = gameState.shenlongSequence;
        const ws = gameState.dbWishState;
        const hasShenlong = Boolean(gameState.dragonBallMode && seq && seq.active);
        const hasWish = Boolean(gameState.dragonBallMode && ws && ws.active);
        const hasDragonSummon = hasShenlong || hasWish;
        let maxGenkiCharge = gameState.beamClash ? 0.65 : 0;
        for (const f of activeFighters) {
            if (f && f.estado === ESTADOS.CARREGANDO_GENKI) {
                maxGenkiCharge = Math.max(maxGenkiCharge, f.iChargeRatio || 0);
            }
        }
        const targetDarken = hasDragonSummon ? 0.78 : (maxGenkiCharge * 0.48);
        gameState.skyDarken = lerp(gameState.skyDarken, targetDarken, clamp((hasDragonSummon ? 6.5 : 4.5) * dt, 0, 1));

        if (hasDragonSummon && Math.random() < 0.75) {
            const originX = hasWish ? (ws.summonerX || CONFIG.ARENA.WIDTH * 0.5) : (seq.winnerX || CONFIG.ARENA.WIDTH * 0.5);
            const originY = hasWish ? (ws.summonerY || 720) : (seq.winnerY || 720);
            const sx = originX + (Math.random() - 0.5) * 240;
            const sy = originY + (Math.random() - 0.5) * 160;
            gameState.particles.push({
                x: sx,
                y: sy,
                vx: (Math.random() - 0.5) * 45,
                vy: -220 - Math.random() * 240,
                size: 2.5 + Math.random() * 3.5,
                life: 0.45 + Math.random() * 0.35,
                maxLife: 0.80,
                color: Math.random() < 0.55 ? "#fde047" : "#4ade80"
            });
        }

        if (gameState.team2v2 && gameState.team2v2.active && gameState.team2v2.activeAssist && gameState.team2v2.activeAssist.partner) {
            const assist = gameState.team2v2.activeAssist;
            const ap = assist.partner;
            const isT1 = assist.teamNum !== 2;
            if (Math.random() < 0.65) {
                gameState.particles.push({
                    x: ap.x + (Math.random() - 0.5) * 52,
                    y: ap.y + (ap.floatOffsetY || 0) + 18 + Math.random() * 14,
                    vx: (Math.random() - 0.5) * 28,
                    vy: -120 - Math.random() * 110,
                    size: 2.2 + Math.random() * 2.6,
                    life: 0.22 + Math.random() * 0.16,
                    maxLife: 0.38,
                    color: isT1 ? (Math.random() < 0.45 ? "#bae6fd" : "#38bdf8") : (Math.random() < 0.45 ? "#fbcfe8" : "#f472b6")
                });
            }
        }

        for (const f of activeFighters) {
            if (!f || f.knockedOut) continue;
            if ((f.dbPowerWishTimer || 0) > 0 && Math.random() < 0.55) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 68,
                    y: f.y + (f.floatOffsetY || 0) + (Math.random() - 0.5) * 64,
                    vx: (Math.random() - 0.5) * 40,
                    vy: -110 - Math.random() * 140,
                    size: 2.4 + Math.random() * 2.8,
                    life: 0.25 + Math.random() * 0.2,
                    maxLife: 0.45,
                    color: Math.random() < 0.55 ? "#fde047" : "#38bdf8"
                });
            }
            const speedRatio = clamp(f.speed / CONFIG.FLIGHT.MAX_SPEED, 0, 1.8);

            if (f.estado === ESTADOS.CARREGANDO_GENKI) {
                const ultSkill = resolveUltimateSkill(f);
                const isArea = ultSkill.tipo === "explosao_area";
                const isUltBeam = ultSkill.tipo === "feixe" || ultSkill.tipo === "perfurante";
                const orbX = isUltBeam ? (f.x + f.facing * 24) : f.x;
                const orbY = isArea
                    ? (f.y + f.floatOffsetY)
                    : (isUltBeam ? (f.y + f.floatOffsetY - 18) : (f.y - 82 - f.iChargeRatio * 68));
                for (let i = 0; i < 4; i++) {
                    const ang = Math.random() * Math.PI * 2;
                    const dist = isArea ? (95 + Math.random() * 210) : (isUltBeam ? (70 + Math.random() * 140) : (190 + Math.random() * 380));
                    const sx = orbX + Math.cos(ang) * dist;
                    const sy = orbY + Math.sin(ang) * dist;
                    const speed = isArea ? (360 + Math.random() * 240) : (isUltBeam ? (340 + Math.random() * 220) : (420 + Math.random() * 280));
                    gameState.particles.push({
                        x: sx, y: sy,
                        vx: ((orbX - sx) / dist) * speed,
                        vy: ((orbY - sy) / dist) * speed,
                        size: 2.4 + Math.random() * 3.8,
                        life: clamp(dist / speed, 0.22, 0.60), maxLife: 0.65,
                        color: Math.random() < 0.4 ? ultSkill.corNucleo : ultSkill.corAura
                    });
                }
            }

            if (f.estado === ESTADOS.CARREGANDO_KI) {
                for (let i = 0; i < 3; i++) {
                    gameState.particles.push({
                        x: f.x + (Math.random() - 0.5) * 76,
                        y: f.y + f.floatOffsetY + 28 + Math.random() * 18,
                        vx: (Math.random() - 0.5) * 35,
                        vy: -165 - Math.random() * 190,
                        size: 2.2 + Math.random() * 4,
                        life: 0.32 + Math.random() * 0.28, maxLife: 0.6,
                        color: Math.random() < 0.35 ? "#ffffff" : f.raca.corAura
                    });
                }
                const isSaiyanTremor = f.raca && f.raca.id === "saiyajin" && f.hpMax > 0 && (f.hp / f.hpMax) < 0.50;
                const rockChance = isSaiyanTremor ? 0.78 : 0.36;
                const rockLimit = isSaiyanTremor ? 26 : 18;
                if (Math.random() < rockChance && gameState.levitatingRocks.length < rockLimit) {
                    gameState.levitatingRocks.push({
                        x: f.x + (Math.random() - 0.5) * (isSaiyanTremor ? 185 : 145),
                        y: Math.min(CONFIG.ARENA.GROUND_Y - 4, f.y + 80 + Math.random() * 90),
                        vx: (Math.random() - 0.5) * (isSaiyanTremor ? 30 : 18),
                        vy: (isSaiyanTremor ? -85 : -55) - Math.random() * 75,
                        size: (isSaiyanTremor ? 4 : 3) + Math.random() * 5,
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 6,
                        life: 0.9 + Math.random() * 0.7, maxLife: 1.6
                    });
                }
                if (isSaiyanTremor && Math.random() < 0.45) {
                    gameState.dustParticles.push({
                        x: f.x + (Math.random() - 0.5) * 110,
                        y: CONFIG.ARENA.GROUND_Y - 4,
                        vx: (Math.random() < 0.5 ? -1 : 1) * (95 + Math.random() * 110),
                        vy: -18 - Math.random() * 32,
                        size: 7 + Math.random() * 10,
                        life: 0.35 + Math.random() * 0.25, maxLife: 0.60
                    });
                }
            } else if (f.estado === ESTADOS.ATACANDO_U_CARGA || f.estado === ESTADOS.ATACANDO_U_GIRO || f.estado === ESTADOS.AGARRANDO) {
                const cfgU = typeof DA.getPesadoUConfig === "function" ? DA.getPesadoUConfig(f) : null;
                const vType = (cfgU && cfgU.visualType) || f.activeHeavyUVisual || f.grabVisualType || "meteor_dive";
                const cols = HEAVY_U_PALETTE_MAP[vType] || ["#fde047", "#ef4444"];
                const isCharge = f.estado === ESTADOS.ATACANDO_U_CARGA;
                const isGrab = f.estado === ESTADOS.AGARRANDO;
                const count = isCharge ? 2 : (isGrab ? (Math.random() < 0.5 ? 1 : 0) : (Math.random() < 0.65 ? 2 : 1));
                const originX = (isGrab && f.grabTarget) ? f.grabTarget.x : f.x;
                const originY = (isGrab && f.grabTarget) ? (f.grabTarget.y + (f.grabTarget.floatOffsetY || 0)) : (f.y + (f.floatOffsetY || 0));
                for (let i = 0; i < count; i++) {
                    const ang = Math.random() * Math.PI * 2;
                    const dist = isCharge ? (65 + Math.random() * 35) : (isGrab ? (20 + Math.random() * 20) : (26 + Math.random() * 24));
                    const isCube = vType === "janemba_cubes" || (vType === "hakai_rush" && i === 0);
                    gameState.particles.push({
                        shape: isCube ? "cube" : undefined,
                        x: originX + Math.cos(ang) * dist,
                        y: originY + Math.sin(ang) * dist,
                        vx: isCharge ? (-Math.cos(ang) * 210) : (-f.vx * 0.14 + Math.cos(ang) * (isGrab ? 45 : 65)),
                        vy: isCharge ? (-Math.sin(ang) * 210) : (-f.vy * 0.14 + Math.sin(ang) * (isGrab ? 45 : 65)),
                        size: isCube ? (4.0 + Math.random() * 4.2) : (2.5 + Math.random() * 3.5),
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 12,
                        life: 0.24, maxLife: 0.24,
                        color: Math.random() < 0.5 ? cols[0] : cols[1]
                    });
                }
            } else if (Math.random() < (f.speed > 90 ? 0.42 : 0.10)) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 44,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 54,
                    vx: -f.vx * 0.14 + (Math.random() - 0.5) * 24,
                    vy: -f.vy * 0.14 - 22 - Math.random() * 30,
                    size: 2 + Math.random() * 3,
                    life: 0.28 + Math.random() * 0.28, maxLife: 0.56,
                    color: f.raca.corAura
                });
            }

            if (f.majinRegenAtiva && Math.random() < 0.34) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 50,
                    y: f.y + f.floatOffsetY + 12 + Math.random() * 24,
                    vx: (Math.random() - 0.5) * 20,
                    vy: -55 - Math.random() * 45,
                    size: 2.4 + Math.random() * 2.6,
                    life: 0.40 + Math.random() * 0.25, maxLife: 0.65,
                    color: Math.random() < 0.45 ? "#fbcfe8" : "#f472b6"
                });
            }

            if (f.raca && f.raca.id === "saiyajin" && f.hpMax > 0 && (f.hp / f.hpMax) < 0.25 && Math.random() < 0.28) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 48,
                    y: f.y + f.floatOffsetY + 18 + Math.random() * 20,
                    vx: (Math.random() - 0.5) * 26,
                    vy: -95 - Math.random() * 65,
                    size: 2.2 + Math.random() * 2.6,
                    life: 0.26 + Math.random() * 0.20, maxLife: 0.46,
                    color: Math.random() < 0.5 ? "#fde047" : "#fb923c"
                });
            }

            if (f.raca && f.raca.id === "freeza" && f.hpMax > 0 && (f.hp / f.hpMax) < 0.25 && Math.random() < 0.26) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 46,
                    y: f.y + f.floatOffsetY + 14 + Math.random() * 20,
                    vx: (Math.random() - 0.5) * 24,
                    vy: -85 - Math.random() * 55,
                    size: 2.0 + Math.random() * 2.4,
                    life: 0.26 + Math.random() * 0.20, maxLife: 0.46,
                    color: Math.random() < 0.5 ? "#e879f9" : "#a855f7"
                });
            }

            if ((f.corrupcaoTimer || 0) > 0 && Math.random() < 0.36) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 48,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 46,
                    vx: (Math.random() - 0.5) * 24,
                    vy: -40 - Math.random() * 45,
                    size: 3.2 + Math.random() * 3.4,
                    life: 0.32 + Math.random() * 0.22, maxLife: 0.54,
                    color: Math.random() < 0.45 ? "#7e22ce" : "#3b0764"
                });
            }

            if ((f.erosaoHakaiTimer || 0) > 0 && Math.random() < 0.40) {
                const isCube = Math.random() < 0.65;
                gameState.particles.push({
                    shape: isCube ? "cube" : undefined,
                    x: f.x + (Math.random() - 0.5) * 52,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 52,
                    vx: (Math.random() - 0.5) * 36,
                    vy: -35 - Math.random() * 45,
                    size: isCube ? (4.0 + Math.random() * 4.5) : (2.6 + Math.random() * 2.8),
                    rot: Math.random() * Math.PI * 2,
                    vrot: (Math.random() - 0.5) * 10,
                    life: 0.26 + Math.random() * 0.20, maxLife: 0.46,
                    color: Math.random() < 0.45 ? "#581c87" : "#a855f7"
                });
            }

            if ((f.corpoImortalTimer || 0) > 0 && Math.random() < 0.38) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 50,
                    y: f.y + f.floatOffsetY + 14 + Math.random() * 22,
                    vx: (Math.random() - 0.5) * 22,
                    vy: -68 - Math.random() * 52,
                    size: 2.4 + Math.random() * 2.6,
                    life: 0.34 + Math.random() * 0.22, maxLife: 0.56,
                    color: Math.random() < 0.45 ? "#fde047" : "#4ade80"
                });
            }

            if (((f.instintoDestruidorTimer || 0) > 0 || (typeof DA.isHakaiAuraCancelingK === "function" && DA.isHakaiAuraCancelingK(f))) && Math.random() < 0.44) {
                const isCube = Math.random() < 0.55;
                gameState.particles.push({
                    shape: isCube ? "cube" : undefined,
                    x: f.x + (Math.random() - 0.5) * 60,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 60,
                    vx: (Math.random() - 0.5) * 36,
                    vy: -55 - Math.random() * 65,
                    size: isCube ? (4.2 + Math.random() * 4.8) : (2.4 + Math.random() * 2.8),
                    rot: Math.random() * Math.PI * 2,
                    vrot: (Math.random() - 0.5) * 11,
                    life: 0.24 + Math.random() * 0.20, maxLife: 0.44,
                    color: Math.random() < 0.4 ? "#d946ef" : "#6b21a8"
                });
            }

            if ((f.lentidaoTemporalTimer || 0) > 0 && Math.random() < 0.34) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 52,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 52,
                    vx: (Math.random() - 0.5) * 18,
                    vy: -24 - Math.random() * 28,
                    size: 2.2 + Math.random() * 2.4,
                    life: 0.30 + Math.random() * 0.22, maxLife: 0.52,
                    color: Math.random() < 0.5 ? "#7dd3fc" : "#fde047"
                });
            }

            if (((f.raca && f.raca.id === "anjo") || f.esquivaInstintivaForma) && f.estado === ESTADOS.LIVRE && (f.autoDodgeCooldown || 0) <= 0 && f.ki >= 12 && Math.random() < 0.18) {
                gameState.particles.push({
                    shape: f.esquivaInstintivaForma ? "crystal" : undefined,
                    x: f.x + (Math.random() - 0.5) * 48,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 48,
                    vx: (Math.random() - 0.5) * 20,
                    vy: -48 - Math.random() * 42,
                    size: f.esquivaInstintivaForma ? (2.4 + Math.random() * 2.4) : (1.8 + Math.random() * 2.0),
                    life: 0.26 + Math.random() * 0.20, maxLife: 0.46,
                    color: Math.random() < 0.55 ? "#f8fafc" : "#bae6fd"
                });
            }

            if ((f.recursoOBuffTimer || 0) > 0 && f.personagem && Math.random() < 0.34) {
                const cid = f.personagem.id;
                if (cid === "goku_jovem" || cid === "raditz" || cid === "nappa" || cid === "gohan_beast") {
                    const pCol = cid === "gohan_beast"
                        ? (Math.random() < 0.55 ? "#ef4444" : "#c084fc")
                        : (cid === "goku_jovem"
                            ? (Math.random() < 0.5 ? "#ef4444" : "#fde047")
                            : (cid === "raditz" ? (Math.random() < 0.5 ? "#d946ef" : "#f5d0fe") : (Math.random() < 0.5 ? "#f59e0b" : "#fef08a")));
                    gameState.particles.push({
                        x: f.x + (Math.random() - 0.5) * 48,
                        y: f.y + f.floatOffsetY + 12 + Math.random() * 22,
                        vx: (Math.random() - 0.5) * 28,
                        vy: -95 - Math.random() * 65,
                        size: 2.3 + Math.random() * 2.6,
                        life: 0.24 + Math.random() * 0.18, maxLife: 0.42,
                        color: pCol
                    });
                }
            }

            if ((f.focoTerceiroOlhoTimer || 0) > 0 && Math.random() < 0.30) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 34,
                    y: f.y + f.floatOffsetY - 18 + (Math.random() - 0.5) * 24,
                    vx: (Math.random() - 0.5) * 22,
                    vy: -75 - Math.random() * 55,
                    size: 2.2 + Math.random() * 2.4,
                    life: 0.24 + Math.random() * 0.18, maxLife: 0.42,
                    color: Math.random() < 0.5 ? "#fde047" : "#facc15"
                });
            }

            if (f.auraKaioken && Math.random() < 0.55) {
                const radX = 34 * (f.escalaVisual || 1.0);
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * radX * 1.4,
                    y: f.y + f.floatOffsetY + 18 + Math.random() * 18,
                    vx: (Math.random() - 0.5) * 34,
                    vy: -135 - Math.random() * 110,
                    size: 2.2 + Math.random() * 2.8,
                    life: 0.22 + Math.random() * 0.18, maxLife: 0.40,
                    color: Math.random() < 0.35 ? "#fecaca" : "#ef4444"
                });
            }

            if ((f.artificialMoonTimer || 0) > 0 && Math.random() < 0.28) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 90,
                    y: f.y + f.floatOffsetY - 30 - Math.random() * 45,
                    vx: (Math.random() - 0.5) * 24,
                    vy: -60 - Math.random() * 55,
                    size: 2.0 + Math.random() * 2.2,
                    life: 0.30 + Math.random() * 0.22, maxLife: 0.52,
                    color: Math.random() < 0.5 ? "#e0f2fe" : "#38bdf8"
                });
            }

            if (f.personagem && f.personagem.id === "gohan_adulto" && (f.formaNome === "MÍSTICO" || f.formaNome === "ULTIMATE") && Math.random() < 0.34) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 52,
                    y: f.y + f.floatOffsetY + 14 + Math.random() * 20,
                    vx: (Math.random() - 0.5) * 26,
                    vy: -95 - Math.random() * 75,
                    size: 2.0 + Math.random() * 2.4,
                    life: 0.24 + Math.random() * 0.18, maxLife: 0.42,
                    color: Math.random() < 0.55 ? "#ffffff" : "#e0f2fe"
                });
            }

            // Partículas temáticas dos lutadores de Dragon Ball Super / Super Hero (v12.5)
            if (f.personagem) {
                const cidSuper = f.personagem.id;
                const fNome = f.formaNome || "BASE";
                if (cidSuper === "goku_ui" && ((f.formaIndex || 0) > 0 || fNome.includes("INSTINTO") || f.esquivaInstintivaForma) && Math.random() < 0.52) {
                    gameState.particles.push({
                        shape: "crystal",
                        x: f.x + (Math.random() - 0.5) * 58,
                        y: f.y + f.floatOffsetY + 18 + Math.random() * 22,
                        vx: (Math.random() - 0.5) * 24,
                        vy: -115 - Math.random() * 90,
                        size: 2.2 + Math.random() * 2.6,
                        life: 0.28 + Math.random() * 0.22, maxLife: 0.50,
                        color: Math.random() < 0.5 ? "#ffffff" : "#bae6fd"
                    });
                } else if (cidSuper === "jiren" && ((f.formaIndex || 0) > 0 || fNome.includes("FULL")) && Math.random() < 0.48) {
                    gameState.particles.push({
                        x: f.x + (Math.random() - 0.5) * 60,
                        y: f.y + f.floatOffsetY + 16 + Math.random() * 22,
                        vx: (Math.random() - 0.5) * 32,
                        vy: -110 - Math.random() * 95,
                        size: 2.4 + Math.random() * 3.0,
                        life: 0.24 + Math.random() * 0.20, maxLife: 0.44,
                        color: Math.random() < 0.5 ? "#ef4444" : "#f97316"
                    });
                } else if (cidSuper === "goku_black" && ((f.formaIndex || 0) > 0 || fNome.includes("ROS")) && Math.random() < 0.40) {
                    gameState.particles.push({
                        x: f.x + (Math.random() - 0.5) * 50,
                        y: f.y + f.floatOffsetY + 14 + Math.random() * 22,
                        vx: (Math.random() - 0.5) * 26,
                        vy: -95 - Math.random() * 75,
                        size: 2.2 + Math.random() * 2.6,
                        life: 0.24 + Math.random() * 0.18, maxLife: 0.42,
                        color: Math.random() < 0.5 ? "#ec4899" : "#fbcfe8"
                    });
                } else if (cidSuper === "vegeta_super" && fNome === "BLUE EVOLUTION" && Math.random() < 0.42) {
                    gameState.particles.push({
                        x: f.x + (Math.random() - 0.5) * 52,
                        y: f.y + f.floatOffsetY + 14 + Math.random() * 22,
                        vx: (Math.random() - 0.5) * 28,
                        vy: -105 - Math.random() * 75,
                        size: 2.2 + Math.random() * 2.6,
                        life: 0.24 + Math.random() * 0.18, maxLife: 0.42,
                        color: Math.random() < 0.5 ? "#2563eb" : "#93c5fd"
                    });
                    } else if (cidSuper === "freeza_super" && ((f.formaIndex || 0) > 0 || fNome.includes("GOLDEN")) && Math.random() < 0.38) {
                    gameState.particles.push({
                        x: f.x + (Math.random() - 0.5) * 48,
                        y: f.y + f.floatOffsetY + 12 + Math.random() * 20,
                        vx: (Math.random() - 0.5) * 24,
                        vy: -90 - Math.random() * 65,
                        size: 2.0 + Math.random() * 2.4,
                        life: 0.24 + Math.random() * 0.18, maxLife: 0.42,
                        color: Math.random() < 0.55 ? "#facc15" : "#fef08a"
                    });
                } else if (cidSuper === "zamasu_fundido" && Math.random() < ((f.formaIndex || 0) > 0 ? 0.45 : 0.20)) {
                    const isCorrupted = (f.formaIndex || 0) > 0 || fNome.includes("CORROMP");
                    gameState.particles.push({
                        shape: "crystal",
                        x: f.x + (Math.random() - 0.5) * 52,
                        y: f.y + f.floatOffsetY + 10 + Math.random() * 22,
                        vx: (Math.random() - 0.5) * 26,
                        vy: -88 - Math.random() * 72,
                        size: 2.0 + Math.random() * 2.4,
                        life: 0.24 + Math.random() * 0.20, maxLife: 0.44,
                        color: isCorrupted
                            ? (Math.random() < 0.5 ? "#a855f7" : "#c084fc")
                            : (Math.random() < 0.6 ? "#ffffff" : "#fde047")
                    });
                }
            }

            // Partículas de buffs de Drops de Arena (v10.1a)
            if ((f.dropFrutaTimer || 0) > 0 && Math.random() < 0.32) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 46,
                    y: f.y + f.floatOffsetY + 14 + Math.random() * 20,
                    vx: (Math.random() - 0.5) * 26,
                    vy: -88 - Math.random() * 55,
                    size: 2.4 + Math.random() * 2.4,
                    life: 0.26 + Math.random() * 0.18, maxLife: 0.44,
                    color: Math.random() < 0.45 ? "#fca5a5" : "#dc2626"
                });
            }
            if ((f.dropGenkiTimer || 0) > 0 && Math.random() < 0.30) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 44,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 44,
                    vx: (Math.random() - 0.5) * 38,
                    vy: -70 - Math.random() * 50,
                    size: 2.0 + Math.random() * 2.2,
                    life: 0.24 + Math.random() * 0.18, maxLife: 0.42,
                    color: Math.random() < 0.45 ? "#e0f2fe" : "#38bdf8"
                });
            }
            if ((f.dropAguaTimer || 0) > 0 && Math.random() < 0.28) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 44,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 42,
                    vx: -f.vx * 0.18 + (Math.random() - 0.5) * 40,
                    vy: -55 - Math.random() * 45,
                    size: 2.0 + Math.random() * 2.0,
                    life: 0.22 + Math.random() * 0.16, maxLife: 0.38,
                    color: Math.random() < 0.5 ? "#fde047" : "#22d3ee"
                });
            }
            if ((f.dropKatchinTimer || 0) > 0 && Math.random() < 0.24) {
                gameState.particles.push({
                    x: f.x + (Math.random() - 0.5) * 40,
                    y: f.y + f.floatOffsetY + (Math.random() - 0.5) * 40,
                    vx: (Math.random() - 0.5) * 28,
                    vy: (Math.random() - 0.5) * 28,
                    size: 2.0 + Math.random() * 2.0,
                    life: 0.20 + Math.random() * 0.16, maxLife: 0.36,
                    color: Math.random() < 0.5 ? "#f8fafc" : "#94a3b8"
                });
            }

            if (f.estado === ESTADOS.DASH) {
                f.dashTrailTimer -= dt;
                if (f.dashTrailTimer <= 0) {
                    spawnAfterimage(f, 0.24, f.raca.corAura);
                    f.dashTrailTimer = 0.045;
                }
                const angle = Math.atan2(f.vy, f.vx);
                const perpX = -Math.sin(angle);
                const perpY = Math.cos(angle);
                for (let i = 0; i < 2; i++) {
                    const spread = (Math.random() - 0.5) * 95;
                    gameState.speedLines.push({
                        x: f.x + perpX * spread - Math.cos(angle) * 20,
                        y: f.y + f.floatOffsetY + perpY * spread - Math.sin(angle) * 20,
                        angle, length: 55 + Math.random() * 55,
                        speed: f.speed * 0.45,
                        color: "rgba(224, 242, 254, 0.86)",
                        life: 0.18, maxLife: 0.18
                    });
                }
            } else if (f === p && speedRatio > 0.35 && Math.random() < speedRatio * 0.72) {
                const angle = Math.atan2(f.vy, f.vx);
                const perpX = -Math.sin(angle);
                const perpY = Math.cos(angle);
                const spread = (Math.random() - 0.5) * 72;
                gameState.speedLines.push({
                    x: f.x + perpX * spread - Math.cos(angle) * 20,
                    y: f.y + f.floatOffsetY + perpY * spread - Math.sin(angle) * 20,
                    angle, length: 26 + speedRatio * 42,
                    speed: f.speed * 0.35,
                    color: "rgba(235, 248, 255, 0.65)",
                    life: 0.22, maxLife: 0.22
                });
            }

            const propAerea = f.propulsaoAerea !== undefined
                ? f.propulsaoAerea
                : (f.personagem ? f.personagem.propulsaoAerea : null);
            const isAboveGround = f.y < CONFIG.ARENA.GROUND_Y - f.radius - 4;
            if (isAboveGround && f.estado !== ESTADOS.CAINDO_ARREMESSO && f.estado !== ESTADOS.AGARRADO) {
                if (propAerea === "nuvem_voadora") {
                    const cloudChance = f.estado === ESTADOS.DASH ? 0.92 : (f.speed > 90 ? 0.48 : 0.16);
                    if (Math.random() < cloudChance) {
                        const count = f.estado === ESTADOS.DASH ? 2 : 1;
                        for (let k = 0; k < count; k++) {
                            gameState.particles.push({
                                x: f.x - f.facing * (10 + Math.random() * 14) + (Math.random() - 0.5) * 18,
                                y: f.y + (f.floatOffsetY || 0) + 26 * (f.escalaVisual || 1.0) + (Math.random() - 0.5) * 8,
                                vx: -f.vx * 0.25 + (Math.random() - 0.5) * 32,
                                vy: -12 + (Math.random() - 0.5) * 28,
                                size: 3.0 + Math.random() * 3.4,
                                life: 0.26 + Math.random() * 0.20,
                                maxLife: 0.46,
                                color: Math.random() < 0.45 ? "#fef08a" : (Math.random() < 0.7 ? "#fde047" : "#f59e0b")
                            });
                        }
                    }
                } else if (propAerea === "tartaruga_voadora" && (f.formaIndex || 0) === 0) {
                    const turtleChance = f.estado === ESTADOS.DASH ? 0.85 : 0.38;
                    if (Math.random() < turtleChance) {
                        gameState.particles.push({
                            x: f.x + (Math.random() - 0.5) * 28,
                            y: f.y + (f.floatOffsetY || 0) + 32 * (f.escalaVisual || 1.0),
                            vx: (Math.random() - 0.5) * 44,
                            vy: 45 + Math.random() * 65,
                            size: 2.0 + Math.random() * 2.4,
                            life: 0.18 + Math.random() * 0.14,
                            maxLife: 0.32,
                            color: Math.random() < 0.5 ? "#38bdf8" : "#fb923c"
                        });
                    }
                }
            }

            const heightAbove = CONFIG.ARENA.GROUND_Y - (f.y + f.radius);
            if (heightAbove < 165 && (f.speed > 55 || f.estado === ESTADOS.CARREGANDO_KI)) {
                const prox = clamp(1 - heightAbove / 165, 0, 1);
                const chance = f.estado === ESTADOS.CARREGANDO_KI ? 0.65 : prox * (0.25 + speedRatio * 0.7);
                if (Math.random() < chance) {
                    const dir = Math.random() < 0.5 ? -1 : 1;
                    gameState.dustParticles.push({
                        x: f.x + (Math.random() - 0.5) * 55,
                        y: CONFIG.ARENA.GROUND_Y - 3,
                        vx: dir * (55 + Math.random() * 110) - f.vx * 0.15,
                        vy: -20 - Math.random() * 45 * prox,
                        size: 6 + Math.random() * 11 * prox,
                        life: 0.45 + Math.random() * 0.35, maxLife: 0.8
                    });
                }
            }
        }

        if (gameState.fusionState) {
            for (const teamKey of ["A", "B"]) {
                const fs = gameState.fusionState[teamKey];
                if (!fs || !fs.inSequence) continue;
                const isMet = fs.method === "METAMORU";
                const colA = isMet ? "#38bdf8" : "#facc15";
                const colB = isMet ? "#fde047" : "#ffffff";
                const midX = typeof fs.midX === "number" ? fs.midX : CONFIG.ARENA.WIDTH * 0.5;
                const midY = typeof fs.midY === "number" ? fs.midY : CONFIG.ARENA.GROUND_Y - 120;
                if (Array.isArray(fs.originalFighters)) {
                    for (const orig of fs.originalFighters) {
                        if (!orig || Math.random() >= 0.72) continue;
                        const ox = orig.x + (Math.random() - 0.5) * 24;
                        const oy = orig.y + (orig.floatOffsetY || 0) + (Math.random() - 0.5) * 24;
                        const dx = midX - ox;
                        const dy = midY - oy;
                        const dist = Math.hypot(dx, dy) || 1;
                        const spd = clamp(dist * 3.0, 180, 560);
                        gameState.particles.push({
                            shape: "crystal",
                            x: ox,
                            y: oy,
                            vx: (dx / dist) * spd,
                            vy: (dy / dist) * spd,
                            size: 2.2 + Math.random() * 2.4,
                            life: 0.22 + Math.random() * 0.14,
                            maxLife: 0.36,
                            color: Math.random() < 0.5 ? colA : colB
                        });
                    }
                }
                if (Math.random() < 0.85) {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = 60 + Math.random() * 140;
                    gameState.particles.push({
                        shape: "crystal",
                        x: midX + (Math.random() - 0.5) * 24,
                        y: midY + (Math.random() - 0.5) * 24,
                        vx: Math.cos(ang) * spd,
                        vy: Math.sin(ang) * spd,
                        size: 2.0 + Math.random() * 2.6,
                        life: 0.22 + Math.random() * 0.16,
                        maxLife: 0.38,
                        color: Math.random() < 0.5 ? colA : colB
                    });
                }
            }
        }

        if (Array.isArray(gameState.projectiles)) {
            for (const pr of gameState.projectiles) {
                if (!pr) continue;
                const isPrism = Boolean(
                    pr.prismatic ||
                    pr.prismatico ||
                    pr.skillId === "punidor_de_almas" ||
                    pr.skillId === "stardust_fall" ||
                    (pr.skillName && /punidor|stardust/i.test(pr.skillName))
                );
                if (isPrism && Math.random() < 0.78) {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = 40 + Math.random() * 110;
                    pushCapped(gameState.particles, {
                        shape: "crystal",
                        x: pr.x + (Math.random() - 0.5) * (pr.radius || 16),
                        y: pr.y + (Math.random() - 0.5) * (pr.radius || 16),
                        vx: Math.cos(ang) * spd,
                        vy: Math.sin(ang) * spd,
                        size: 2.2 + Math.random() * 2.4,
                        life: 0.24 + Math.random() * 0.18,
                        maxLife: 0.42,
                        color: PRISM_PALETTE[Math.floor(Math.random() * PRISM_PALETTE.length)]
                    }, VFX_POOL_CAPS.particles);
                }
            }
        }

        trimPool(gameState.particles, VFX_POOL_CAPS.particles);
        trimPool(gameState.speedLines, VFX_POOL_CAPS.speedLines);
        trimPool(gameState.shockwaves, VFX_POOL_CAPS.shockwaves);
        trimPool(gameState.dustParticles, VFX_POOL_CAPS.dustParticles);
        trimPool(gameState.afterimages, VFX_POOL_CAPS.afterimages);

        if (Array.isArray(gameState.groundCraters)) {
            for (let i = gameState.groundCraters.length - 1; i >= 0; i--) {
                gameState.groundCraters[i].life -= dt;
                if (gameState.groundCraters[i].life <= 0) gameState.groundCraters.splice(i, 1);
            }
        }
        for (let i = gameState.craters.length - 1; i >= 0; i--) {
            gameState.craters[i].life -= dt;
            if (gameState.craters[i].life <= 0) gameState.craters.splice(i, 1);
        }
        for (let i = gameState.shieldShards.length - 1; i >= 0; i--) {
            const sh = gameState.shieldShards[i];
            sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.vy += 460 * dt; sh.rot += sh.vrot * dt; sh.life -= dt;
            if (sh.life <= 0) gameState.shieldShards.splice(i, 1);
        }
        for (let i = gameState.particles.length - 1; i >= 0; i--) {
            const pt = gameState.particles[i];
            pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
            if (pt.shape === "cube" && typeof pt.vrot === "number") {
                pt.rot = (pt.rot || 0) + pt.vrot * dt;
            }
            if (pt.life <= 0) gameState.particles.splice(i, 1);
        }
        for (let i = gameState.speedLines.length - 1; i >= 0; i--) {
            const sl = gameState.speedLines[i];
            sl.x -= Math.cos(sl.angle) * sl.speed * dt;
            sl.y -= Math.sin(sl.angle) * sl.speed * dt;
            sl.life -= dt;
            if (sl.life <= 0) gameState.speedLines.splice(i, 1);
        }
        for (let i = gameState.dustParticles.length - 1; i >= 0; i--) {
            const dp = gameState.dustParticles[i];
            dp.x += dp.vx * dt; dp.y += dp.vy * dt; dp.vx *= Math.exp(-3.2 * dt); dp.size += 16 * dt; dp.life -= dt;
            if (dp.life <= 0) gameState.dustParticles.splice(i, 1);
        }
        for (let i = gameState.levitatingRocks.length - 1; i >= 0; i--) {
            const rk = gameState.levitatingRocks[i];
            rk.x += rk.vx * dt; rk.y += rk.vy * dt; rk.rot += rk.vrot * dt; rk.life -= dt;
            if (rk.life <= 0) gameState.levitatingRocks.splice(i, 1);
        }
        if (Array.isArray(gameState.debris)) {
            for (let i = gameState.debris.length - 1; i >= 0; i--) {
                const db = gameState.debris[i];
                db.vy += 980 * dt;
                db.x += db.vx * dt;
                db.y += db.vy * dt;
                db.rot += db.vrot * dt;
                if (db.y >= CONFIG.ARENA.GROUND_Y - 4) {
                    db.y = CONFIG.ARENA.GROUND_Y - 4;
                    db.vy = -Math.abs(db.vy) * 0.42;
                    db.vx *= 0.72;
                }
                db.life -= dt;
                if (db.life <= 0) gameState.debris.splice(i, 1);
            }
        }
        for (let i = gameState.afterimages.length - 1; i >= 0; i--) {
            gameState.afterimages[i].life -= dt;
            if (gameState.afterimages[i].life <= 0) gameState.afterimages.splice(i, 1);
        }
        for (let i = gameState.shockwaves.length - 1; i >= 0; i--) {
            const sw = gameState.shockwaves[i];
            sw.life -= dt;
            sw.radius = lerp(sw.maxR, sw.startR, clamp(sw.life / sw.maxLife, 0, 1));
            if (sw.life <= 0) gameState.shockwaves.splice(i, 1);
        }
        if (Array.isArray(gameState.areaExplosions)) {
            for (let i = gameState.areaExplosions.length - 1; i >= 0; i--) {
                const ae = gameState.areaExplosions[i];
                ae.life -= dt;
                const t = 1 - clamp(ae.life / ae.maxLife, 0, 1);
                const easeOut = 1 - Math.pow(1 - t, 2.2);
                ae.radius = lerp(ae.startR, ae.maxR, easeOut);
                if (ae.life <= 0) gameState.areaExplosions.splice(i, 1);
            }
        }
        for (let i = gameState.slashArcs.length - 1; i >= 0; i--) {
            gameState.slashArcs[i].life -= dt;
            if (gameState.slashArcs[i].life <= 0) gameState.slashArcs.splice(i, 1);
        }
        for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
            const ft = gameState.floatingTexts[i];
            ft.y += ft.vy * dt; ft.vy *= Math.exp(-2.2 * dt); ft.life -= dt;
            if (ft.life <= 0) gameState.floatingTexts.splice(i, 1);
        }
        for (let i = gameState.banners.length - 1; i >= 0; i--) {
            const bn = gameState.banners[i];
            bn.life -= dt; bn.scale = lerp(bn.scale, 1.0, clamp(12 * dt, 0, 1));
            if (bn.life <= 0) gameState.banners.splice(i, 1);
        }
        for (const c of gameState.scenery.clouds) {
            c.x += c.speed * dt;
            if (c.x > CONFIG.ARENA.WIDTH + 250) c.x = -250;
        }

        if (gameState.arenaId === "namekusei_chamas" && Math.random() < 0.35) {
            gameState.particles.push({
                x: 100 + Math.random() * (CONFIG.ARENA.WIDTH - 200),
                y: CONFIG.ARENA.GROUND_Y - 4,
                vx: (Math.random() - 0.5) * 45,
                vy: -90 - Math.random() * 140,
                size: 2.0 + Math.random() * 2.8,
                life: 0.45 + Math.random() * 0.45,
                maxLife: 0.90,
                color: Math.random() < 0.45 ? "#fde047" : "#f97316"
            });
        } else if (gameState.arenaId === "planeta_supremo" && Math.random() < 0.22) {
            gameState.particles.push({
                x: 100 + Math.random() * (CONFIG.ARENA.WIDTH - 200),
                y: CONFIG.ARENA.GROUND_Y - 6 - Math.random() * 60,
                vx: (Math.random() - 0.5) * 22,
                vy: -42 - Math.random() * 65,
                size: 1.8 + Math.random() * 2.2,
                life: 0.55 + Math.random() * 0.45,
                maxLife: 1.0,
                color: Math.random() < 0.5 ? "#fde047" : "#f0abfc"
            });
        } else if (gameState.arenaId === "torneio_poder" && Math.random() < 0.24) {
            gameState.particles.push({
                shape: Math.random() < 0.45 ? "crystal" : undefined,
                x: 120 + Math.random() * (CONFIG.ARENA.WIDTH - 240),
                y: CONFIG.ARENA.GROUND_Y - 8 - Math.random() * 80,
                vx: (Math.random() - 0.5) * 24,
                vy: -36 - Math.random() * 58,
                size: 1.8 + Math.random() * 2.2,
                life: 0.55 + Math.random() * 0.45,
                maxLife: 1.0,
                color: Math.random() < 0.5 ? "#34d399" : "#c084fc"
            });
        }

        if (Array.isArray(gameState.arenaDrops)) {
            for (const drop of gameState.arenaDrops) {
                if (!drop || drop.phase !== "ACTIVE") continue;
                if (Math.random() < 0.26) {
                    const ang = Math.random() * Math.PI * 2;
                    const dist = 16 + Math.random() * 14;
                    gameState.particles.push({
                        x: drop.x + Math.cos(ang) * dist,
                        y: drop.y + Math.sin(ang) * dist,
                        vx: Math.cos(ang) * 18,
                        vy: -28 - Math.random() * 25,
                        size: 1.8 + Math.random() * 2.2,
                        life: 0.26 + Math.random() * 0.18,
                        maxLife: 0.44,
                        color: Math.random() < 0.4 ? (drop.item.corSec || "#ffffff") : (drop.item.cor || "#38bdf8")
                    });
                }
            }
        }

        if (gameState.dragonBallMode && Array.isArray(gameState.dragonBalls)) {
            for (const ball of gameState.dragonBalls) {
                if (!ball || ball.state !== "FREE") continue;
                if (Math.random() < 0.22) {
                    const ang = Math.random() * Math.PI * 2;
                    const dist = 12 + Math.random() * 12;
                    const isCor = Boolean(ball.corrupted);
                    gameState.particles.push({
                        x: ball.x + Math.cos(ang) * dist,
                        y: ball.y + Math.sin(ang) * dist,
                        vx: Math.cos(ang) * 16,
                        vy: -26 - Math.random() * 24,
                        size: 1.8 + Math.random() * 2.0,
                        life: 0.24 + Math.random() * 0.16,
                        maxLife: 0.40,
                        color: isCor
                            ? (Math.random() < 0.5 ? "#a855f7" : "#be123c")
                            : (Math.random() < 0.45 ? "#fef08a" : "#f59e0b")
                    });
                }
            }
        }
    }

    Object.assign(DA, {
        addScreenShake,
        updateCamera,
        updateScreenShake,
        spawnCrater,
        spawnGroundCrater,        spawnShieldShatter,
        spawnBanner,
        spawnAfterimage,
        spawnImpactDebris,
        spawnShockwave,
        spawnSlashArc,
        spawnTeleportLines,
        spawnImpactSparks,
        spawnEnergyExplosion,
        spawnMegaGenkiExplosion,
        spawnAreaExplosion,
        spawnTaiyokenFlash,
        spawnPrismaticParticles,
        spawnFusionFlash,
        spawnFusionSplitEffect,
        spawnJanembaCubes,
        spawnHakaiParticles,
        spawnDivineHealParticles,
        spawnAngelDodgeTrail,
        spawnTsufurujinDrainParticles,
        spawnWallImpact,
        spawnFloatingText,
        updateEffects
    });
})();
