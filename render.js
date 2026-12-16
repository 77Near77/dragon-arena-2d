(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});
    const {
        ESTADOS,
        ESTADO_LABEL,
        HABILIDADES,
        ARENAS,
        CONFIG,
        COMBO_STEPS,
        canvas,
        ctx,
        gameState,
        clamp,
        lerp,
        drawRoundedRectPath
    } = DA;

    const ANIME_INK = "#0f172a";

    function getDynamicKeyLabel(playerKey, actionKey, fallback) {
        const b = typeof DA.getControlBindings === "function" ? DA.getControlBindings() : null;
        const map = b ? b[playerKey === "p2" ? "p2" : "p1"] : null;
        const code = map ? map[actionKey] : null;
        if (code && typeof DA.formatKeyLabel === "function") {
            return DA.formatKeyLabel(code);
        }
        return fallback;
    }

    function getPlayerKeyForFighter(entity) {
        if (entity && (entity.humanSlot === 2 || (entity === gameState.enemy && gameState.selectedMode === "P1_VS_P2"))) {
            return "p2";
        }
        return "p1";
    }

    const SILHOUETTE_METRICS = {
        padrao: {
            torsoW: 26, torsoH: 28, legW: 11, legH: 22,
            armW: 9, armH: 18, headR: 11, shoulderW: 14, hipW: 13,
            roundBelly: false, heightShift: 0
        },
        gordo: {
            torsoW: 36, torsoH: 30, legW: 13, legH: 18,
            armW: 10.5, armH: 17, headR: 12.2, shoulderW: 16, hipW: 18,
            roundBelly: true, heightShift: 2
        },
        esbelto: {
            torsoW: 23, torsoH: 31, legW: 10, legH: 24,
            armW: 8.2, armH: 20, headR: 10.6, shoulderW: 14, hipW: 11,
            roundBelly: false, heightShift: -2.5
        },
        pequeno: {
            torsoW: 21, torsoH: 22, legW: 9.2, legH: 17,
            armW: 7.5, armH: 15, headR: 10.4, shoulderW: 11.5, hipW: 10.5,
            roundBelly: false, heightShift: 5.5
        },
        gigante: {
            torsoW: 34, torsoH: 33, legW: 14, legH: 24,
            armW: 12, armH: 21, headR: 11.5, shoulderW: 19, hipW: 15,
            roundBelly: false, heightShift: -4
        },
        musculoso: {
            torsoW: 32, torsoH: 31, legW: 13, legH: 23,
            armW: 11.5, armH: 20, headR: 11.2, shoulderW: 18.5, hipW: 13.5,
            roundBelly: false, heightShift: -2.5
        },
        oozaru: {
            torsoW: 38, torsoH: 34, legW: 15, legH: 23,
            armW: 13.5, armH: 23, headR: 12.6, shoulderW: 21, hipW: 16,
            roundBelly: false, heightShift: -4
        }
    };

    function getActiveArena() {
        const list = ARENAS || DA.ARENAS;
        if (list && gameState.arenaId && list[gameState.arenaId]) {
            return list[gameState.arenaId];
        }
        if (list && list.tenkaichi) return list.tenkaichi;
        return {
            id: "tenkaichi",
            nome: "Tenkaichi Budokai",
            skyStops: ["#0b3d91", "#2589e6", "#a5e1ff"],
            sunColor: "rgba(255, 253, 232, 0.96)",
            glowColor: "rgba(254, 240, 138, 0.44)",
            cloudColor: "rgba(255, 255, 255, 0.9)",
            cloudShadow: "#bae6fd",
            farMountainColor: "#3b8268",
            farMountainShadow: "#285e4b",
            midPillarColor: "#e7dfd1",
            midPillarShadow: "#b8ae9c",
            groundTop: "#f5efe6",
            groundMid: "#e2d7c5",
            groundBot: "#cbbca4",
            groundRim: "#dc2626",
            rockColor: "#94a3b8",
            craterColor: "#57534e"
        };
    }

    function getWearLevel(entity) {
        if (!entity || !entity.hpMax) return 0;
        const ratio = entity.hp / entity.hpMax;
        if (ratio < 0.30) return 2;
        if (ratio <= 0.60) return 1;
        return 0;
    }

    const DIFFICULTY_LABEL = {
        1: "FÁCIL",
        2: "MÉDIO",
        3: "DIFÍCIL"
    };

    function getSkillEspecialVisual(entity) {
        const espId = (entity && entity.especialIdOverride) || (entity && entity.especialId);
        if (HABILIDADES && espId && HABILIDADES[espId]) {
            return HABILIDADES[espId];
        }
        return HABILIDADES ? HABILIDADES.kamehameha : { nome: "KAMEHAMEHA", corNucleo: "#ffffff", corAura: "#38bdf8" };
    }

    function getSkillUltimateVisual(entity) {
        const ultId = (entity && entity.ultimateIdOverride) || (entity && entity.ultimateId);
        if (HABILIDADES && ultId && HABILIDADES[ultId]) {
            return HABILIDADES[ultId];
        }
        return HABILIDADES ? HABILIDADES.genki_dama : { nome: "GENKI DAMA", corNucleo: "#ffffff", corAura: "#38bdf8" };
    }

    function drawRoundedRectOn(c, x, y, w, h, r) {
        const rad = Math.min(r, w * 0.5, h * 0.5);
        c.beginPath();
        c.moveTo(x + rad, y);
        c.lineTo(x + w - rad, y);
        c.quadraticCurveTo(x + w, y, x + w, y + rad);
        c.lineTo(x + w, y + h - rad);
        c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        c.lineTo(x + rad, y + h);
        c.quadraticCurveTo(x, y + h, x, y + h - rad);
        c.lineTo(x, y + rad);
        c.quadraticCurveTo(x, y, x + rad, y);
        c.closePath();
    }

    // ==========================================
    // FUNDO ESTILIZADO DO TORNEIO (MENU / SELEÇÃO)
    // ==========================================
    function renderTenkaichiMenuBg() {
        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const t = performance.now() * 0.001;
        const horizonY = vh * 0.54;

        // 1. Céu azul vibrante do Tenkaichi Budokai
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, "#0b3d91");
        skyGrad.addColorStop(0.55, "#2589e6");
        skyGrad.addColorStop(1, "#a5e1ff");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, vw, vh);

        // Sol e brilho atmosférico
        const sunX = vw * 0.82;
        const sunY = vh * 0.16;
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 160);
        sunGlow.addColorStop(0, "rgba(255, 253, 232, 0.98)");
        sunGlow.addColorStop(0.35, "rgba(254, 240, 138, 0.45)");
        sunGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 160, 0, Math.PI * 2);
        ctx.fill();

        // Nuvens suaves passando
        for (let i = 0; i < 6; i++) {
            const cx = ((i * 290 + t * (10 + i * 2.5)) % (vw + 320)) - 160;
            const cy = 58 + (i % 3) * 58;
            ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
            ctx.beginPath();
            ctx.ellipse(cx, cy, 68, 18, 0, 0, Math.PI * 2);
            ctx.ellipse(cx - 32, cy + 5, 42, 14, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + 34, cy + 6, 46, 14, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Colinas suaves ao fundo
        ctx.fillStyle = "#3b8268";
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 12);
        ctx.quadraticCurveTo(vw * 0.2, horizonY - 72, vw * 0.42, horizonY + 8);
        ctx.quadraticCurveTo(vw * 0.72, horizonY - 84, vw, horizonY + 4);
        ctx.lineTo(vw, horizonY + 40);
        ctx.lineTo(0, horizonY + 40);
        ctx.closePath();
        ctx.fill();

        // 2. Arquibancadas laterais (esquerda e direita)
        const standTopY = horizonY - 125;
        const standW = vw * 0.28;

        ctx.fillStyle = "#d6cfc2";
        ctx.beginPath();
        ctx.moveTo(0, standTopY);
        ctx.lineTo(standW, horizonY - 38);
        ctx.lineTo(standW, horizonY + 26);
        ctx.lineTo(0, horizonY + 75);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(vw, standTopY);
        ctx.lineTo(vw - standW, horizonY - 38);
        ctx.lineTo(vw - standW, horizonY + 26);
        ctx.lineTo(vw, horizonY + 75);
        ctx.closePath();
        ctx.fill();

        const crowdColors = ["#ef4444", "#38bdf8", "#facc15", "#f97316", "#a855f7", "#22c55e"];
        for (let row = 0; row < 5; row++) {
            const ryLeft = standTopY + 20 + row * 22;
            ctx.strokeStyle = "rgba(71, 85, 105, 0.35)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, ryLeft);
            ctx.lineTo(standW, horizonY - 26 + row * 12);
            ctx.moveTo(vw, ryLeft);
            ctx.lineTo(vw - standW, horizonY - 26 + row * 12);
            ctx.stroke();

            for (let k = 0; k < 12; k++) {
                const frac = (k + 0.5) / 12;
                const lx = frac * (standW - 14);
                const ly = lerp(ryLeft, horizonY - 26 + row * 12, frac) - 4;
                const rx = vw - lx;
                const col = crowdColors[(row * 7 + k * 3) % crowdColors.length];
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
                ctx.arc(rx, ly, 3.6, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 3. Muro e Portal Central do Torneio de Artes Marciais
        const wallH = 66;
        ctx.fillStyle = "#e7dfd1";
        ctx.fillRect(standW - 8, horizonY - wallH, vw - (standW - 8) * 2, wallH + 10);
        ctx.fillStyle = "#b91c1c";
        ctx.fillRect(standW - 8, horizonY - wallH, vw - (standW - 8) * 2, 10);

        const portalW = clamp(vw * 0.24, 210, 330);
        const portalX = vw * 0.5 - portalW * 0.5;
        const portalBaseY = horizonY + 4;
        const portalTopY = horizonY - 148;

        ctx.fillStyle = "#dc2626";
        ctx.fillRect(portalX, portalTopY + 34, 24, portalBaseY - (portalTopY + 34));
        ctx.fillRect(portalX + portalW - 24, portalTopY + 34, 24, portalBaseY - (portalTopY + 34));

        const archGrad = ctx.createLinearGradient(0, portalTopY + 42, 0, portalBaseY);
        archGrad.addColorStop(0, "#1e1b4b");
        archGrad.addColorStop(1, "#0f172a");
        ctx.fillStyle = archGrad;
        ctx.fillRect(portalX + 24, portalTopY + 42, portalW - 48, portalBaseY - (portalTopY + 42));

        ctx.fillStyle = "#991b1b";
        ctx.beginPath();
        ctx.moveTo(portalX - 28, portalTopY + 36);
        ctx.quadraticCurveTo(vw * 0.5, portalTopY - 12, portalX + portalW + 28, portalTopY + 36);
        ctx.lineTo(portalX + portalW + 12, portalTopY + 48);
        ctx.lineTo(portalX - 12, portalTopY + 48);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#facc15";
        ctx.fillRect(portalX - 8, portalTopY + 42, portalW + 16, 6);

        const signW = portalW * 0.62;
        ctx.fillStyle = "#fef08a";
        drawRoundedRectOn(ctx, vw * 0.5 - signW * 0.5, portalTopY + 12, signW, 24, 6);
        ctx.fill();
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 2;
        drawRoundedRectOn(ctx, vw * 0.5 - signW * 0.5, portalTopY + 12, signW, 24, 6);
        ctx.stroke();

        ctx.fillStyle = "#7c2d12";
        ctx.font = "900 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("TENKAICHI BUDOKAI", vw * 0.5, portalTopY + 28);

        const wave = Math.sin(t * 5.2) * 5;
        for (const side of [-1, 1]) {
            const bx = side < 0 ? portalX - 24 : portalX + portalW + 24;
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx, portalBaseY);
            ctx.lineTo(bx, portalTopY + 22);
            ctx.stroke();

            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(bx, portalTopY + 24);
            ctx.lineTo(bx + side * 34, portalTopY + 32 + wave);
            ctx.lineTo(bx, portalTopY + 44);
            ctx.closePath();
            ctx.fill();
        }

        // 4. Gramado externo ao redor do tatame
        const lawnGrad = ctx.createLinearGradient(0, horizonY, 0, vh);
        lawnGrad.addColorStop(0, "#4d7c3f");
        lawnGrad.addColorStop(1, "#2f5226");
        ctx.fillStyle = lawnGrad;
        ctx.fillRect(0, horizonY, vw, vh - horizonY);

        // 5. Tatame quadriculado em perspectiva
        const topW = vw * 0.56;
        const botW = vw * 1.06;
        const tatamiTopY = horizonY + 18;
        const tatamiBotY = vh;

        const topLeftX = vw * 0.5 - topW * 0.5;
        const topRightX = vw * 0.5 + topW * 0.5;
        const botLeftX = vw * 0.5 - botW * 0.5;
        const botRightX = vw * 0.5 + botW * 0.5;

        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.moveTo(topLeftX - 10, tatamiTopY - 4);
        ctx.lineTo(topRightX + 10, tatamiTopY - 4);
        ctx.lineTo(botRightX + 14, tatamiBotY);
        ctx.lineTo(botLeftX - 14, tatamiBotY);
        ctx.closePath();
        ctx.fill();

        const stoneGrad = ctx.createLinearGradient(0, tatamiTopY, 0, tatamiBotY);
        stoneGrad.addColorStop(0, "#f5efe6");
        stoneGrad.addColorStop(1, "#d6ccb8");
        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.moveTo(topLeftX, tatamiTopY);
        ctx.lineTo(topRightX, tatamiTopY);
        ctx.lineTo(botRightX, tatamiBotY);
        ctx.lineTo(botLeftX, tatamiBotY);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(topLeftX, tatamiTopY);
        ctx.lineTo(topRightX, tatamiTopY);
        ctx.lineTo(botRightX, tatamiBotY);
        ctx.lineTo(botLeftX, tatamiBotY);
        ctx.closePath();
        ctx.clip();

        ctx.strokeStyle = "rgba(100, 116, 139, 0.42)";
        ctx.lineWidth = 2;

        const cols = 10;
        for (let i = 0; i <= cols; i++) {
            const frac = i / cols;
            const x1 = lerp(topLeftX, topRightX, frac);
            const x2 = lerp(botLeftX, botRightX, frac);
            ctx.beginPath();
            ctx.moveTo(x1, tatamiTopY);
            ctx.lineTo(x2, tatamiBotY);
            ctx.stroke();
        }

        const rows = 8;
        for (let r = 0; r <= rows; r++) {
            const frac = Math.pow(r / rows, 1.45);
            const y = lerp(tatamiTopY, tatamiBotY, frac);
            ctx.beginPath();
            ctx.moveTo(lerp(topLeftX, botLeftX, frac), y);
            ctx.lineTo(lerp(topRightX, botRightX, frac), y);
            ctx.stroke();
        }

        ctx.strokeStyle = "rgba(220, 38, 38, 0.55)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(topLeftX + 12, tatamiTopY + 8);
        ctx.lineTo(topRightX - 12, tatamiTopY + 8);
        ctx.lineTo(botRightX - 24, tatamiBotY - 6);
        ctx.lineTo(botLeftX + 24, tatamiBotY - 6);
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
    }

    // ==========================================
    // PRÉVIA VISUAL DO LUTADOR NA TELA DE SELEÇÃO
    // ==========================================
    function renderFighterPreview(targetCtx, w, h, racaBase, personagem, facing, isConfirmed, isFocused, animTime, classeId = null) {
        if (!targetCtx || !racaBase) return;

        const racaVisual = personagem
            ? {
                ...racaBase,
                corTraje: personagem.corPrimaria || racaBase.corTraje,
                corDetalhe: personagem.corSecundaria || racaBase.corDetalhe,
                corCabelo: personagem.corCabelo || racaBase.corCabelo,
                corPele: personagem.corPele || racaBase.corPele
            }
            : racaBase;

        const silhueta = (personagem && personagem.silhueta) ? personagem.silhueta : "padrao";
        const clsId = classeId || (personagem && personagem.classeId) || "guerreiro";

        targetCtx.clearRect(0, 0, w, h);

        // Movimento sutil por silhueta e classe (respiração / flutuação / guarda)
        let floatAmp = isConfirmed ? 6.5 : 4.0;
        let floatSpeed = isConfirmed ? 5.6 : 2.8;
        let swayAngle = 0;
        let breathScaleY = 1.0;
        let previewState = isConfirmed ? ESTADOS.CARREGANDO_KI : ESTADOS.LIVRE;

        if (!isConfirmed) {
            if (clsId === "tatico") {
                previewState = ESTADOS.DEFENDENDO;
                floatAmp = 3.2;
                floatSpeed = 2.5;
                swayAngle = Math.sin(animTime * 2.2) * 0.03;
            } else if (clsId === "duelista" || silhueta === "pequeno") {
                floatAmp = 5.5;
                floatSpeed = 4.2;
                swayAngle = Math.sin(animTime * 3.4) * 0.045;
            } else if (clsId === "mago") {
                floatAmp = 6.2;
                floatSpeed = 2.4;
                swayAngle = Math.sin(animTime * 1.8) * 0.03;
            } else if (clsId === "juggernaut" || silhueta === "gordo" || silhueta === "gigante") {
                floatAmp = 2.4;
                floatSpeed = 1.9;
                breathScaleY = 1 + Math.sin(animTime * 2.6) * 0.028;
            } else {
                breathScaleY = 1 + Math.sin(animTime * 3.0) * 0.02;
            }
        }

        const cx = w * 0.5;
        const baseY = h * 0.56;
        const floatY = Math.sin(animTime * floatSpeed) * (isFocused || isConfirmed ? floatAmp : floatAmp * 0.65);

        targetCtx.save();
        targetCtx.fillStyle = "rgba(2, 6, 23, 0.54)";
        targetCtx.beginPath();
        targetCtx.ellipse(cx, h - 18, silhueta === "gordo" || silhueta === "gigante" ? 40 : 32, 8, 0, 0, Math.PI * 2);
        targetCtx.fill();

        targetCtx.translate(cx, baseY + floatY);

        if (isConfirmed) {
            const pulse = 1 + Math.sin(animTime * 14) * 0.14;
            const r = 64 * pulse;
            const grad = targetCtx.createRadialGradient(0, -4, 8, 0, -4, r);
            grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
            grad.addColorStop(0.45, "rgba(250, 204, 21, 0.58)");
            grad.addColorStop(1, "rgba(250, 204, 21, 0)");
            targetCtx.fillStyle = grad;
            targetCtx.beginPath();
            targetCtx.ellipse(0, -4, r * 0.9, r * 1.15, 0, 0, Math.PI * 2);
            targetCtx.fill();
        } else if (isFocused) {
            const pulse = 1 + Math.sin(animTime * 6) * 0.08;
            const r = 52 * pulse;
            const grad = targetCtx.createRadialGradient(0, -2, 8, 0, -2, r);
            grad.addColorStop(0, "rgba(56, 189, 248, 0.34)");
            grad.addColorStop(1, "rgba(56, 189, 248, 0)");
            targetCtx.fillStyle = grad;
            targetCtx.beginPath();
            targetCtx.arc(0, -2, r, 0, Math.PI * 2);
            targetCtx.fill();
        }

        const scale = isConfirmed ? 1.50 : 1.40;
        targetCtx.rotate(facing * swayAngle);
        targetCtx.scale(facing * scale, scale * breathScaleY);
        drawFighterBody(
            racaVisual,
            previewState,
            0,
            false,
            null,
            targetCtx,
            {
                silhueta,
                estiloVisual: personagem ? personagem.id : racaVisual.id,
                cabeloLongo: Boolean(personagem && personagem.cabeloLongo),
                marcaMajin: Boolean(personagem && personagem.marcaMajin),
                formaNome: "BASE",
                wearLevel: 0
            }
        );

        targetCtx.restore();
    }

    const fighterAvatarCache = Object.create(null);

    function generateFighterAvatarDataURL(personagem, raca) {
        if (!personagem || !personagem.id) return "";
        if (fighterAvatarCache[personagem.id]) return fighterAvatarCache[personagem.id];
        if (typeof document === "undefined") return "";

        try {
            const offCanvas = document.createElement("canvas");
            offCanvas.width = 56;
            offCanvas.height = 56;
            const offCtx = offCanvas.getContext("2d");
            if (!offCtx) return "";

            const racaBase = raca || (DA.RACAS && DA.RACAS[personagem.racaId]) || {
                id: personagem.racaId || "saiyajin",
                corTraje: "#f97316",
                corDetalhe: "#1d4ed8",
                corFaixa: "#1e293b",
                corPele: "#f5c29b",
                corCabelo: "#111827",
                corAura: "#38bdf8"
            };
            const racaVisual = {
                ...racaBase,
                corTraje: personagem.corPrimaria || racaBase.corTraje,
                corDetalhe: personagem.corSecundaria || racaBase.corDetalhe,
                corCabelo: personagem.corCabelo || racaBase.corCabelo,
                corPele: personagem.corPele || racaBase.corPele
            };

            const silhueta = personagem.silhueta || "padrao";
            const m = SILHOUETTE_METRICS[silhueta] || SILHOUETTE_METRICS.padrao;
            const scale = 1.44;

            const bgGrad = offCtx.createLinearGradient(0, 0, 56, 56);
            bgGrad.addColorStop(0, "rgba(15, 23, 42, 0.96)");
            bgGrad.addColorStop(0.55, personagem.corPrimaria || racaVisual.corAura || "#38bdf8");
            bgGrad.addColorStop(1, personagem.corSecundaria || "rgba(6, 11, 24, 0.96)");
            offCtx.fillStyle = bgGrad;
            offCtx.fillRect(0, 0, 56, 56);

            offCtx.fillStyle = "rgba(255, 255, 255, 0.12)";
            offCtx.beginPath();
            offCtx.moveTo(0, 34);
            offCtx.lineTo(56, 8);
            offCtx.lineTo(56, 20);
            offCtx.lineTo(0, 46);
            offCtx.closePath();
            offCtx.fill();

            offCtx.save();
            offCtx.translate(27, 65 - (m.heightShift || 0) * scale);
            offCtx.scale(scale, scale);
            drawFighterBody(
                racaVisual,
                ESTADOS.LIVRE,
                0,
                false,
                null,
                offCtx,
                {
                    silhueta,
                    estiloVisual: personagem.id,
                    cabeloLongo: Boolean(personagem.cabeloLongo),
                    marcaMajin: Boolean(personagem.marcaMajin),
                    formaNome: "BASE",
                    wearLevel: 0
                }
            );
            offCtx.restore();

            const url = offCanvas.toDataURL("image/png");
            fighterAvatarCache[personagem.id] = url;
            return url;
        } catch (err) {
            return "";
        }
    }

    // ==========================================
    // 7. RENDERIZAÇÃO DA LUTA (8 ARENAS + 7 CENÁRIOS HISTÓRIA 2.5D)
    // ==========================================
    const STORY_SCENE_SET = Object.freeze({
        torre_karin: true,
        torre_musculo: true,
        orbita_vegeta: true,
        arvore_sagrada: true,
        novo_vegeta: true,
        dimensao_janemba: true,
        arena_outro_mundo: true
    });

    const STORY_SNOW_FLAKES = Array.from({ length: 28 }, (_, i) => ({
        xFrac: ((i * 173 + 29) % 1000) / 1000,
        yFrac: ((i * 257 + 61) % 1000) / 1000,
        r: 1.8 + (i % 3) * 1.1,
        speed: 0.055 + (i % 5) * 0.016,
        sway: 10 + (i % 4) * 6,
        phase: i * 0.85
    }));

    const STORY_SPACE_STARS = Array.from({ length: 38 }, (_, i) => ({
        xFrac: ((i * 197 + 41) % 1000) / 1000,
        yFrac: ((i * 313 + 73) % 720) / 1000,
        r: i % 5 === 0 ? 2.2 : (i % 2 === 0 ? 1.5 : 1.0),
        twinkleSpeed: 1.2 + (i % 5) * 0.42,
        phase: i * 1.13,
        tint: i % 4 === 0 ? "#fed7aa" : (i % 3 === 0 ? "#bae6fd" : "#ffffff")
    }));

    const JANEMBA_POLYHEDRA = Array.from({ length: 14 }, (_, i) => {
        const colors = [
            "rgba(232, 121, 249, 0.34)",
            "rgba(56, 189, 248, 0.30)",
            "rgba(250, 204, 21, 0.32)",
            "rgba(244, 63, 94, 0.28)"
        ];
        const strokes = [
            "rgba(245, 208, 254, 0.72)",
            "rgba(186, 230, 253, 0.68)",
            "rgba(254, 240, 138, 0.74)",
            "rgba(254, 205, 211, 0.68)"
        ];
        return {
            xFrac: ((i * 139 + 53) % 1000) / 1000,
            yFrac: 0.12 + (((i * 223 + 37) % 620) / 1000),
            size: 18 + (i % 4) * 10,
            parallax: i % 2 === 0 ? 0.18 : 0.38,
            bobSpeed: 0.7 + (i % 4) * 0.25,
            rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.18 + (i % 3) * 0.08),
            phase: i * 0.9,
            sides: i % 3 === 0 ? 4 : (i % 3 === 1 ? 6 : 3),
            fill: colors[i % colors.length],
            stroke: strokes[i % strokes.length]
        };
    });

    function getActiveStorySceneId() {
        const id = gameState && gameState.storySceneId;
        return id && STORY_SCENE_SET[id] ? id : null;
    }

    function drawCelShadedMountainRange(vw, horizonScreenY, camX, parallax, count, baseW, minH, maxH, mainCol, shadowCol, snowCol) {
        for (let i = -1; i <= count; i++) {
            const span = baseW * 0.85;
            const mx = i * span - ((camX * parallax) % span);
            const h = minH + ((Math.abs(i) * 73) % Math.max(1, maxH - minH));
            const baseY = horizonScreenY + 24;
            const peakX = mx + baseW * 0.5;
            const peakY = horizonScreenY - h;

            ctx.beginPath();
            ctx.moveTo(mx, baseY);
            ctx.lineTo(mx + baseW * 0.28, horizonScreenY - h * 0.68);
            ctx.lineTo(peakX, peakY);
            ctx.lineTo(mx + baseW, baseY);
            ctx.closePath();
            ctx.fillStyle = mainCol;
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(peakX, peakY);
            ctx.lineTo(mx + baseW * 0.58, baseY);
            ctx.lineTo(mx + baseW, baseY);
            ctx.closePath();
            ctx.fillStyle = shadowCol;
            ctx.fill();

            if (snowCol) {
                ctx.beginPath();
                ctx.moveTo(peakX, peakY);
                ctx.lineTo(peakX - baseW * 0.14, peakY + h * 0.30);
                ctx.lineTo(peakX - baseW * 0.03, peakY + h * 0.24);
                ctx.lineTo(peakX + baseW * 0.06, peakY + h * 0.34);
                ctx.lineTo(peakX + baseW * 0.15, peakY + h * 0.28);
                ctx.closePath();
                ctx.fillStyle = snowCol;
                ctx.fill();
            }

            ctx.beginPath();
            ctx.moveTo(mx, baseY);
            ctx.lineTo(mx + baseW * 0.28, horizonScreenY - h * 0.68);
            ctx.lineTo(peakX, peakY);
            ctx.lineTo(mx + baseW, baseY);
            ctx.strokeStyle = "rgba(15, 23, 42, 0.58)";
            ctx.lineWidth = 2.0;
            ctx.stroke();
        }
    }

    function renderStorySceneBackdrop(sceneId, vw, vh, camX, camY, horizonScreenY) {
        const t = gameState.time || 0;

        if (sceneId === "torre_karin") {
            // Camada 1: Céu azul vibrante + sol alto
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, "#0369a1");
            skyGrad.addColorStop(0.52, "#0ea5e9");
            skyGrad.addColorStop(1, "#e0f2fe");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

            const sunX = vw * 0.78 - camX * 0.04;
            const sunY = vh * 0.16 - camY * 0.02;
            const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 175);
            sunGlow.addColorStop(0, "rgba(255, 253, 232, 0.98)");
            sunGlow.addColorStop(0.36, "rgba(254, 240, 138, 0.48)");
            sunGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
            ctx.fillStyle = sunGlow;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 175, 0, Math.PI * 2);
            ctx.fill();

            for (const c of gameState.scenery.clouds) {
                const cx = c.x - camX * 0.14;
                const cy = c.y * 0.72 - camY * 0.10;
                if (cx < -220 || cx > vw + 220) continue;
                drawAnimeCloud(ctx, cx, cy, c.scale * 0.85, "rgba(255,255,255,0.90)", "#bae6fd", clamp(c.alpha * 1.35, 0.42, 0.88));
            }

            // Camada 2: Pilar monumental da Torre de Karin emergindo de um mar de nuvens volumosas
            const towerX = vw * 0.5 + (1200 - gameState.camera.x) * gameState.camera.zoom * 0.36;
            const spireW = 48;
            const towerBottom = vh + 40;
            ctx.save();
            const spireGrad = ctx.createLinearGradient(towerX - spireW, 0, towerX + spireW, 0);
            spireGrad.addColorStop(0, "#cbd5e1");
            spireGrad.addColorStop(0.38, "#ffffff");
            spireGrad.addColorStop(1, "#94a3b8");
            ctx.fillStyle = spireGrad;
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.4;
            ctx.fillRect(towerX - spireW * 0.5, horizonScreenY - 12, spireW, towerBottom - horizonScreenY + 20);
            ctx.strokeRect(towerX - spireW * 0.5, horizonScreenY - 12, spireW, towerBottom - horizonScreenY + 20);

            // Anéis horizontais do fuste da Torre de Karin
            ctx.strokeStyle = "#64748b";
            ctx.lineWidth = 2.0;
            for (let ry = horizonScreenY + 28; ry < vh; ry += 38) {
                ctx.beginPath();
                ctx.moveTo(towerX - spireW * 0.5, ry);
                ctx.lineTo(towerX + spireW * 0.5, ry);
                ctx.stroke();
            }

            // Mar de nuvens volumosas abaixo do horizonte (2 subcamadas parallax)
            for (let layer = 0; layer < 2; layer++) {
                const step = layer === 0 ? 155 : 190;
                const pSpeed = layer === 0 ? 0.24 : 0.42;
                const yBase = horizonScreenY + (layer === 0 ? 44 : 78);
                const mainC = layer === 0 ? "#e0f2fe" : "#ffffff";
                const shadC = layer === 0 ? "#7dd3fc" : "#bae6fd";
                const count = Math.ceil(vw / step) + 3;
                for (let k = -1; k <= count; k++) {
                    const bx = k * step - ((camX * pSpeed + t * (layer === 0 ? 6 : 11)) % step);
                    const by = yBase + Math.sin(k * 1.4 + layer) * 14;
                    drawAnimeCloud(ctx, bx, by, layer === 0 ? 1.35 : 1.55, mainC, shadC, 0.96);
                }
            }
            ctx.restore();
            return;
        }

        if (sceneId === "torre_musculo") {
            // Camada 1: Céu invernal frio + nevasca suave
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, "#1e3a5f");
            skyGrad.addColorStop(0.55, "#64748b");
            skyGrad.addColorStop(1, "#e2e8f0");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

            const sunX = vw * 0.22 - camX * 0.04;
            const sunY = vh * 0.18 - camY * 0.02;
            const paleSun = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
            paleSun.addColorStop(0, "rgba(248, 250, 252, 0.92)");
            paleSun.addColorStop(0.45, "rgba(203, 213, 225, 0.34)");
            paleSun.addColorStop(1, "rgba(203, 213, 225, 0)");
            ctx.fillStyle = paleSun;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
            ctx.fill();

            // Camada 2: Montanhas nevadas + Torre Músculo metálica da Red Ribbon
            drawCelShadedMountainRange(vw, horizonScreenY, camX, 0.22, 6, 360, 150, 290, "#64748b", "#334155", "#f8fafc");

            const towerX = vw * 0.68 - camX * 0.42;
            const tW = 112;
            const tTop = Math.max(18, horizonScreenY - 330);
            const tBase = horizonScreenY + 14;
            ctx.save();
            const mtGrad = ctx.createLinearGradient(towerX - tW * 0.5, 0, towerX + tW * 0.5, 0);
            mtGrad.addColorStop(0, "#475569");
            mtGrad.addColorStop(0.36, "#94a3b8");
            mtGrad.addColorStop(0.75, "#334155");
            mtGrad.addColorStop(1, "#1e293b");
            ctx.fillStyle = mtGrad;
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.6;
            ctx.fillRect(towerX - tW * 0.5, tTop, tW, tBase - tTop);
            ctx.strokeRect(towerX - tW * 0.5, tTop, tW, tBase - tTop);

            // Andares segmentados e antenas da Torre Músculo
            for (let fl = 0; fl < 5; fl++) {
                const fy = lerp(tTop + 26, tBase - 34, fl / 4);
                ctx.fillStyle = "#1e293b";
                ctx.fillRect(towerX - tW * 0.54, fy - 5, tW * 1.08, 10);
                ctx.strokeRect(towerX - tW * 0.54, fy - 5, tW * 1.08, 10);
                ctx.fillStyle = "#ef4444";
                ctx.fillRect(towerX - 28, fy + 9, 56, 5);
            }
            // Emblema Red Ribbon no topo da torre
            drawInkRect(ctx, false, towerX - 24, tTop + 8, 48, 22, 3, "#dc2626", "#991b1b", 2.0);
            ctx.fillStyle = "#ffffff";
            ctx.font = "900 13px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("RR", towerX, tTop + 24);
            ctx.restore();

            // Nevasca suave contínua (sem alocações)
            ctx.save();
            ctx.fillStyle = "rgba(248, 250, 252, 0.85)";
            for (let i = 0; i < STORY_SNOW_FLAKES.length; i++) {
                const sf = STORY_SNOW_FLAKES[i];
                const rawX = sf.xFrac * vw - camX * 0.12 + Math.sin(t * 1.4 + sf.phase) * sf.sway;
                const sx = ((rawX % vw) + vw) % vw;
                const sy = ((sf.yFrac + t * sf.speed) % 1) * vh;
                ctx.beginPath();
                ctx.arc(sx, sy, sf.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
            return;
        }

        if (sceneId === "orbita_vegeta") {
            // Camada 1: Espaço profundo estrelado
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, "#020617");
            skyGrad.addColorStop(0.62, "#0f172a");
            skyGrad.addColorStop(1, "#1e1b4b");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

            ctx.save();
            for (let i = 0; i < STORY_SPACE_STARS.length; i++) {
                const st = STORY_SPACE_STARS[i];
                const sx = ((st.xFrac * vw - camX * 0.03) % vw + vw) % vw;
                const sy = st.yFrac * vh;
                ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * st.twinkleSpeed + st.phase));
                ctx.fillStyle = st.tint;
                ctx.beginPath();
                ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // Camada 2: Planeta Vegeta gigantesco curvo em tons laranja/vermelho + Nave do Freeza distante
            const planetX = vw * 0.62 - camX * 0.14;
            const planetY = horizonScreenY + Math.min(vw, vh) * 0.56 - camY * 0.06;
            const planetR = Math.max(360, vw * 0.48);

            ctx.save();
            const atmoGrad = ctx.createRadialGradient(planetX, planetY, planetR * 0.90, planetX, planetY, planetR * 1.15);
            atmoGrad.addColorStop(0, "rgba(249, 115, 22, 0)");
            atmoGrad.addColorStop(0.55, "rgba(251, 146, 60, 0.42)");
            atmoGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
            ctx.fillStyle = atmoGrad;
            ctx.beginPath();
            ctx.arc(planetX, planetY, planetR * 1.15, 0, Math.PI * 2);
            ctx.fill();

            const pSurface = ctx.createRadialGradient(planetX - planetR * 0.25, planetY - planetR * 0.35, planetR * 0.12, planetX, planetY, planetR);
            pSurface.addColorStop(0, "#fb923c");
            pSurface.addColorStop(0.45, "#ea580c");
            pSurface.addColorStop(0.82, "#9a3412");
            pSurface.addColorStop(1, "#450a0a");
            ctx.fillStyle = pSurface;
            ctx.strokeStyle = "#fdba74";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Faixas e mares rochosos do Planeta Vegeta
            ctx.save();
            ctx.beginPath();
            ctx.arc(planetX, planetY, planetR - 2, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = "rgba(124, 45, 18, 0.45)";
            ctx.beginPath();
            ctx.ellipse(planetX - planetR * 0.18, planetY - planetR * 0.68, planetR * 0.42, planetR * 0.11, -0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(planetX + planetR * 0.22, planetY - planetR * 0.56, planetR * 0.30, planetR * 0.08, 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Nave espacial clássica do Freeza ao fundo
            const shipX = vw * 0.22 - camX * 0.34;
            const shipY = vh * 0.27 - camY * 0.14 + Math.sin(t * 1.4) * 4;
            ctx.translate(shipX, shipY);
            ctx.fillStyle = "#e2e8f0";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, 0, 56, 17, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#9333ea";
            ctx.beginPath();
            ctx.ellipse(0, -10, 26, 12, 0, Math.PI, 0);
            ctx.fill();
            ctx.stroke();
            // Pernas frontais da nave
            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.moveTo(-30, 12); ctx.lineTo(-42, 28); ctx.lineTo(-24, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(30, 12); ctx.lineTo(42, 28); ctx.lineTo(24, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(0, 6, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            return;
        }

        if (sceneId === "arvore_sagrada") {
            // Camada 1: Céu crepuscular arroxeado
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, "#1e1b4b");
            skyGrad.addColorStop(0.55, "#581c87");
            skyGrad.addColorStop(1, "#9d174d");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

            const horizGlow = ctx.createLinearGradient(0, vh * 0.45, 0, vh);
            horizGlow.addColorStop(0, "rgba(192, 132, 252, 0)");
            horizGlow.addColorStop(1, "rgba(244, 114, 182, 0.24)");
            ctx.fillStyle = horizGlow;
            ctx.fillRect(0, vh * 0.45, vw, vh * 0.55);

            // Camada 2: Colinas áridas distantes + Tronco colossal e raízes da Árvore Sagrada até o topo
            drawCelShadedMountainRange(vw, horizonScreenY, camX, 0.20, 6, 400, 110, 220, "#4c1d95", "#2e1065", null);

            const treeX = vw * 0.5 + (1200 - gameState.camera.x) * gameState.camera.zoom * 0.34;
            const pulse = 0.55 + Math.sin(t * 2.8) * 0.35;
            ctx.save();
            const trunkGrad = ctx.createLinearGradient(treeX - 150, 0, treeX + 150, 0);
            trunkGrad.addColorStop(0, "#1f0d16");
            trunkGrad.addColorStop(0.42, "#451a2b");
            trunkGrad.addColorStop(0.75, "#2b0f1b");
            trunkGrad.addColorStop(1, "#14070d");
            ctx.fillStyle = trunkGrad;
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(treeX - 245, horizonScreenY + 24);
            ctx.quadraticCurveTo(treeX - 135, horizonScreenY - 80, treeX - 118, 0);
            ctx.lineTo(treeX + 118, 0);
            ctx.quadraticCurveTo(treeX + 135, horizonScreenY - 80, treeX + 245, horizonScreenY + 24);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Veios pulsantes de energia drenada subindo pelo tronco
            ctx.strokeStyle = `rgba(232, 121, 249, ${pulse * 0.72})`;
            ctx.lineWidth = 3.2;
            for (let v = -2; v <= 2; v++) {
                const vx = treeX + v * 38;
                ctx.beginPath();
                ctx.moveTo(vx - v * 16, horizonScreenY + 14);
                ctx.quadraticCurveTo(vx + Math.sin(t * 2 + v) * 16, horizonScreenY * 0.55, vx, 0);
                ctx.stroke();
            }

            // Copa sombria colossal no topo da tela
            ctx.fillStyle = "rgba(30, 10, 42, 0.88)";
            ctx.beginPath();
            ctx.ellipse(treeX - 180, 12, 220, 62, 0, 0, Math.PI * 2);
            ctx.ellipse(treeX + 180, 12, 220, 62, 0, 0, Math.PI * 2);
            ctx.ellipse(treeX, -6, 260, 74, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            return;
        }

        if (sceneId === "novo_vegeta") {
            // Camada 1: Céu verde-esmeralda turbulento + Cometa Camori brilhante
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, "#022c22");
            skyGrad.addColorStop(0.55, "#065f46");
            skyGrad.addColorStop(1, "#34d399");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

            // Faixas turbulentas esmeralda
            ctx.save();
            ctx.fillStyle = "rgba(167, 243, 208, 0.14)";
            for (let b = 0; b < 4; b++) {
                const by = vh * (0.14 + b * 0.12);
                const shift = Math.sin(t * 0.9 + b * 1.6) * 28 - camX * 0.08;
                ctx.beginPath();
                ctx.ellipse(vw * 0.5 + shift, by, vw * 0.65, 16 + b * 4, -0.04, 0, Math.PI * 2);
                ctx.fill();
            }

            // Cometa Camori brilhando no céu
            const cometX = vw * 0.74 - camX * 0.06;
            const cometY = vh * 0.19 - camY * 0.03;
            const tailGrad = ctx.createLinearGradient(cometX, cometY, cometX - 240, cometY - 125);
            tailGrad.addColorStop(0, "rgba(236, 253, 245, 0.94)");
            tailGrad.addColorStop(0.45, "rgba(52, 211, 153, 0.52)");
            tailGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
            ctx.fillStyle = tailGrad;
            ctx.beginPath();
            ctx.moveTo(cometX + 10, cometY - 12);
            ctx.lineTo(cometX - 240, cometY - 135);
            ctx.lineTo(cometX - 210, cometY - 92);
            ctx.lineTo(cometX - 8, cometY + 14);
            ctx.closePath();
            ctx.fill();

            const cGlow = ctx.createRadialGradient(cometX, cometY, 4, cometX, cometY, 44);
            cGlow.addColorStop(0, "#ffffff");
            cGlow.addColorStop(0.35, "rgba(110, 231, 183, 0.85)");
            cGlow.addColorStop(1, "rgba(16, 185, 129, 0)");
            ctx.fillStyle = cGlow;
            ctx.beginPath();
            ctx.arc(cometX, cometY, 44, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Camada 2: Picos esmeralda escarpados em 2 subcamadas
            drawCelShadedMountainRange(vw, horizonScreenY, camX, 0.24, 6, 360, 140, 270, "#0f766e", "#064e3b", null);
            drawCelShadedMountainRange(vw, horizonScreenY + 8, camX, 0.44, 5, 310, 90, 195, "#115e59", "#042f2e", null);
            return;
        }

        if (sceneId === "dimensao_janemba") {
            // Camada 1: Gradiente místico dourado e roxo
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, "#3b0764");
            skyGrad.addColorStop(0.52, "#7e22ce");
            skyGrad.addColorStop(1, "#f59e0b");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

            const riftX = vw * 0.5 - camX * 0.05;
            const riftY = vh * 0.36 - camY * 0.03;
            const riftGlow = ctx.createRadialGradient(riftX, riftY, 18, riftX, riftY, vw * 0.45);
            riftGlow.addColorStop(0, "rgba(254, 240, 138, 0.46)");
            riftGlow.addColorStop(0.5, "rgba(232, 121, 249, 0.24)");
            riftGlow.addColorStop(1, "rgba(59, 7, 100, 0)");
            ctx.fillStyle = riftGlow;
            ctx.fillRect(0, 0, vw, vh);

            // Camada 2: Poliedros e cubos translúcidos coloridos flutuando em parallax lento
            ctx.save();
            for (let i = 0; i < JANEMBA_POLYHEDRA.length; i++) {
                const p = JANEMBA_POLYHEDRA[i];
                const px = ((p.xFrac * vw - camX * p.parallax + t * 8 * (i % 2 === 0 ? 1 : -1)) % (vw + 120) + (vw + 120)) % (vw + 120) - 60;
                const py = p.yFrac * vh + Math.sin(t * p.bobSpeed + p.phase) * 14 - camY * p.parallax * 0.4;
                const rot = t * p.rotSpeed + p.phase;
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(rot);
                ctx.fillStyle = p.fill;
                ctx.strokeStyle = p.stroke;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                for (let s = 0; s < p.sides; s++) {
                    const a = (s / p.sides) * Math.PI * 2 + Math.PI / p.sides;
                    const vx = Math.cos(a) * p.size;
                    const vy = Math.sin(a) * p.size;
                    if (s === 0) ctx.moveTo(vx, vy);
                    else ctx.lineTo(vx, vy);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                // Faceta interna cel-shaded
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(Math.PI / p.sides) * p.size, Math.sin(Math.PI / p.sides) * p.size);
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos((2 / p.sides) * Math.PI * 2 + Math.PI / p.sides) * p.size, Math.sin((2 / p.sides) * Math.PI * 2 + Math.PI / p.sides) * p.size);
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
            return;
        }

        if (sceneId === "arena_outro_mundo") {
            // Camada 1: Céu dourado luminoso celestial
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, "#78350f");
            skyGrad.addColorStop(0.50, "#d97706");
            skyGrad.addColorStop(1, "#fef08a");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

            const haloX = vw * 0.5 - camX * 0.05;
            const haloY = vh * 0.24 - camY * 0.03;
            const sunG = ctx.createRadialGradient(haloX, haloY, 16, haloX, haloY, 220);
            sunG.addColorStop(0, "rgba(255, 251, 235, 0.94)");
            sunG.addColorStop(0.42, "rgba(253, 224, 71, 0.45)");
            sunG.addColorStop(1, "rgba(217, 119, 6, 0)");
            ctx.fillStyle = sunG;
            ctx.beginPath();
            ctx.arc(haloX, haloY, 220, 0, Math.PI * 2);
            ctx.fill();

            // Camada 2: Mar de nuvens douradas brilhantes + Arcos e pilares ornamentados do Torneio do Outro Mundo
            const count = Math.ceil(vw / 170) + 3;
            for (let k = -1; k <= count; k++) {
                const bx = k * 170 - ((camX * 0.24 + t * 8) % 170);
                const by = horizonScreenY + 26 + Math.sin(k * 1.3) * 10;
                drawAnimeCloud(ctx, bx, by, 1.35, "rgba(255, 251, 235, 0.92)", "#fde68a", 0.94);
            }

            const centerX = vw * 0.5 + (1200 - gameState.camera.x) * gameState.camera.zoom * 0.40;
            ctx.save();
            for (const offset of [-320, 0, 320]) {
                const px = centerX + offset;
                const colH = offset === 0 ? 185 : 138;
                const pTop = horizonScreenY - colH;
                drawInkRect(ctx, false, px - 22, pTop, 44, colH + 14, 4, "#fef3c7", "#eab308", 2.2);
                ctx.strokeStyle = "#fde047";
                ctx.lineWidth = 3.0;
                ctx.beginPath();
                ctx.ellipse(px, pTop - 16, 26, 7, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    function renderStorySceneGround(sceneId, groundY, groundH) {
        const W = CONFIG.ARENA.WIDTH;
        const H = CONFIG.ARENA.HEIGHT;

        if (sceneId === "torre_karin") {
            const sideW = 135;
            ctx.fillStyle = "rgba(224, 242, 254, 0.65)";
            ctx.fillRect(0, groundY, sideW, groundH);
            ctx.fillRect(W - sideW, groundY, sideW, groundH);

            const platW = W - sideW * 2;
            const platGrad = ctx.createLinearGradient(0, groundY, 0, H);
            platGrad.addColorStop(0, "#ffffff");
            platGrad.addColorStop(0.32, "#e2e8f0");
            platGrad.addColorStop(1, "#94a3b8");
            ctx.fillStyle = platGrad;
            ctx.fillRect(sideW, groundY, platW, groundH);

            // Anéis sagrados e pilares ornamentais da plataforma circular da Torre de Karin
            ctx.strokeStyle = "rgba(14, 165, 233, 0.36)";
            ctx.lineWidth = 2.4;
            for (let gx = sideW + 180; gx < W - sideW; gx += 220) {
                ctx.beginPath();
                ctx.moveTo(gx, groundY);
                ctx.lineTo(gx - 18, H);
                ctx.stroke();
            }
            ctx.fillStyle = "#38bdf8";
            ctx.fillRect(sideW, groundY + 7, platW, 5);
            ctx.fillStyle = "#facc15";
            ctx.fillRect(sideW, groundY + 12, platW, 3);
            drawInkRect(ctx, false, sideW - 14, groundY - 14, 28, 22, 3, "#f8fafc", "#cbd5e1", 2.2);
            drawInkRect(ctx, false, W - sideW - 14, groundY - 14, 28, 22, 3, "#f8fafc", "#cbd5e1", 2.2);

            ctx.fillStyle = "#0ea5e9";
            ctx.fillRect(0, groundY, W, 6);
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.lineTo(W, groundY);
            ctx.stroke();
            return;
        }

        if (sceneId === "torre_musculo") {
            const gGrad = ctx.createLinearGradient(0, groundY, 0, H);
            gGrad.addColorStop(0, "#f8fafc");
            gGrad.addColorStop(0.38, "#cbd5e1");
            gGrad.addColorStop(1, "#64748b");
            ctx.fillStyle = gGrad;
            ctx.fillRect(0, groundY, W, groundH);

            // Montes suaves de neve cel-shaded
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
            ctx.lineWidth = 2.0;
            for (let gx = 120; gx < W - 120; gx += 280) {
                ctx.beginPath();
                ctx.ellipse(gx, groundY + 10, 88, 9, 0, Math.PI, 0);
                ctx.fill();
                ctx.stroke();
            }
            ctx.fillStyle = "#bae6fd";
            ctx.fillRect(0, groundY, W, 6);
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.lineTo(W, groundY);
            ctx.stroke();
            return;
        }

        if (sceneId === "orbita_vegeta") {
            const abyssW = 115;
            ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
            ctx.fillRect(0, groundY, abyssW, groundH);
            ctx.fillRect(W - abyssW, groundY, abyssW, groundH);

            const platW = W - abyssW * 2;
            const astGrad = ctx.createLinearGradient(0, groundY, 0, H);
            astGrad.addColorStop(0, "#334155");
            astGrad.addColorStop(0.35, "#1e293b");
            astGrad.addColorStop(1, "#0f172a");
            ctx.fillStyle = astGrad;
            ctx.fillRect(abyssW, groundY, platW, groundH);

            ctx.strokeStyle = "rgba(251, 146, 60, 0.34)";
            ctx.lineWidth = 2.2;
            for (let gx = abyssW + 140; gx < W - abyssW; gx += 200) {
                ctx.beginPath();
                ctx.moveTo(gx, groundY + 8);
                ctx.lineTo(gx + 22, groundY + 46);
                ctx.lineTo(gx - 8, groundY + 84);
                ctx.stroke();
            }
            ctx.fillStyle = "#f97316";
            ctx.fillRect(0, groundY, W, 6);
            ctx.fillStyle = "#38bdf8";
            ctx.fillRect(abyssW, groundY + 6, platW, 3);
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.lineTo(W, groundY);
            ctx.stroke();
            return;
        }

        if (sceneId === "arvore_sagrada") {
            const gGrad = ctx.createLinearGradient(0, groundY, 0, H);
            gGrad.addColorStop(0, "#92400e");
            gGrad.addColorStop(0.4, "#78350f");
            gGrad.addColorStop(1, "#451a03");
            ctx.fillStyle = gGrad;
            ctx.fillRect(0, groundY, W, groundH);

            // Raízes retorcidas e fissuras roxas no solo árido
            for (let gx = 160; gx < W - 160; gx += 320) {
                ctx.strokeStyle = "#2e1065";
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.moveTo(gx, groundY + 6);
                ctx.lineTo(gx + 40, groundY + 42);
                ctx.lineTo(gx + 18, groundY + 78);
                ctx.stroke();
                ctx.strokeStyle = "#c084fc";
                ctx.lineWidth = 1.4;
                ctx.stroke();
            }
            ctx.fillStyle = "#b45309";
            ctx.fillRect(0, groundY, W, 6);
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.lineTo(W, groundY);
            ctx.stroke();
            return;
        }

        if (sceneId === "novo_vegeta") {
            const gGrad = ctx.createLinearGradient(0, groundY, 0, H);
            gGrad.addColorStop(0, "#115e59");
            gGrad.addColorStop(0.38, "#0f3f3c");
            gGrad.addColorStop(1, "#042f2e");
            ctx.fillStyle = gGrad;
            ctx.fillRect(0, groundY, W, groundH);

            ctx.strokeStyle = "rgba(52, 211, 153, 0.30)";
            ctx.lineWidth = 2.2;
            for (let gx = 140; gx < W - 140; gx += 260) {
                ctx.beginPath();
                ctx.moveTo(gx, groundY + 10);
                ctx.lineTo(gx + 34, groundY + 44);
                ctx.lineTo(gx + 70, groundY + 52);
                ctx.stroke();
            }
            ctx.fillStyle = "#34d399";
            ctx.fillRect(0, groundY, W, 6);
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.lineTo(W, groundY);
            ctx.stroke();
            return;
        }

        if (sceneId === "dimensao_janemba") {
            const gGrad = ctx.createLinearGradient(0, groundY, 0, H);
            gGrad.addColorStop(0, "#6b21a8");
            gGrad.addColorStop(0.36, "#4c1d95");
            gGrad.addColorStop(1, "#1e1b4b");
            ctx.fillStyle = gGrad;
            ctx.fillRect(0, groundY, W, groundH);

            // Lajotas prismáticas dimensionais
            ctx.strokeStyle = "rgba(250, 204, 21, 0.36)";
            ctx.lineWidth = 2.2;
            for (let gx = 90; gx <= W - 90; gx += 150) {
                ctx.beginPath();
                ctx.moveTo(gx, groundY);
                ctx.lineTo(gx - 28, H);
                ctx.stroke();
            }
            for (let gy = groundY + 44; gy < H; gy += 52) {
                ctx.beginPath();
                ctx.moveTo(0, gy);
                ctx.lineTo(W, gy);
                ctx.stroke();
            }
            ctx.fillStyle = "#facc15";
            ctx.fillRect(0, groundY, W, 6);
            ctx.fillStyle = "#e879f9";
            ctx.fillRect(0, groundY + 6, W, 3);
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(0, groundY);
            ctx.lineTo(W, groundY);
            ctx.stroke();
            return;
        }

        // arena_outro_mundo
        const sideW = 160;
        ctx.fillStyle = "#fde68a";
        ctx.fillRect(0, groundY, sideW, groundH);
        ctx.fillRect(W - sideW, groundY, sideW, groundH);

        const ringW = W - sideW * 2;
        const tatamiGrad = ctx.createLinearGradient(0, groundY, 0, H);
        tatamiGrad.addColorStop(0, "#fef3c7");
        tatamiGrad.addColorStop(0.38, "#fde68a");
        tatamiGrad.addColorStop(1, "#d97706");
        ctx.fillStyle = tatamiGrad;
        ctx.fillRect(sideW, groundY, ringW, groundH);

        ctx.strokeStyle = "rgba(180, 83, 9, 0.32)";
        ctx.lineWidth = 2.2;
        for (let gx = sideW; gx <= W - sideW; gx += 130) {
            ctx.beginPath();
            ctx.moveTo(gx, groundY);
            ctx.lineTo(gx - 22, H);
            ctx.stroke();
        }
        for (let gy = groundY + 40; gy < H; gy += 48) {
            ctx.beginPath();
            ctx.moveTo(sideW, gy);
            ctx.lineTo(W - sideW, gy);
            ctx.stroke();
        }
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(sideW, groundY + 8, ringW, 6);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(0, groundY, W, 6);
        ctx.strokeStyle = ANIME_INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(W, groundY);
        ctx.stroke();
    }

    function drawAnimeCloud(c, x, y, scale, mainColor, shadowColor, alpha = 1) {
        c.save();
        c.globalAlpha = alpha;
        c.translate(x, y);
        c.scale(scale, scale);

        const traceCloud = () => {
            c.beginPath();
            c.moveTo(-64, 14);
            c.quadraticCurveTo(-80, 14, -74, -2);
            c.quadraticCurveTo(-60, -16, -40, -10);
            c.quadraticCurveTo(-24, -30, 4, -24);
            c.quadraticCurveTo(28, -28, 42, -10);
            c.quadraticCurveTo(70, -12, 74, 6);
            c.quadraticCurveTo(72, 16, 52, 16);
            c.lineTo(-54, 16);
            c.closePath();
        };

        traceCloud();
        c.fillStyle = mainColor;
        c.fill();

        c.save();
        traceCloud();
        c.clip();
        c.fillStyle = shadowColor;
        c.fillRect(-85, 5, 170, 20);
        c.restore();

        traceCloud();
        c.strokeStyle = "rgba(15, 23, 42, 0.42)";
        c.lineWidth = 2;
        c.stroke();

        c.restore();
    }

    function drawAjisaTree(c, x, groundY, scale) {
        c.save();
        c.translate(x, groundY);
        c.scale(scale, scale);

        // Tronco esguio
        c.fillStyle = "#854d0e";
        c.strokeStyle = ANIME_INK;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(-7, 0);
        c.quadraticCurveTo(-12, -55, -4, -105);
        c.lineTo(5, -105);
        c.quadraticCurveTo(2, -55, 8, 0);
        c.closePath();
        c.fill();
        c.stroke();

        // Copas esféricas cel-shaded estilo Ajisa (Namekusei)
        const clusters = [
            { cx: -16, cy: -112, r: 22 },
            { cx: 16, cy: -110, r: 20 },
            { cx: 0, cy: -132, r: 26 }
        ];
        for (const cl of clusters) {
            c.beginPath();
            c.arc(cl.cx, cl.cy, cl.r, 0, Math.PI * 2);
            c.fillStyle = "#14b8a6";
            c.fill();

            c.save();
            c.clip();
            c.fillStyle = "#0f766e";
            c.beginPath();
            c.arc(cl.cx + cl.r * 0.35, cl.cy + cl.r * 0.32, cl.r, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#5eead4";
            c.beginPath();
            c.arc(cl.cx - cl.r * 0.38, cl.cy - cl.r * 0.38, cl.r * 0.36, 0, Math.PI * 2);
            c.fill();
            c.restore();

            c.beginPath();
            c.arc(cl.cx, cl.cy, cl.r, 0, Math.PI * 2);
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 2.2;
            c.stroke();
        }
        c.restore();
    }

    function renderBackground() {
        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const camX = gameState.camera.x - vw * 0.5;
        const camY = gameState.camera.y - vh * 0.5;
        const arena = getActiveArena();
        const horizonScreenY = vh * 0.5 + (CONFIG.ARENA.GROUND_Y - gameState.camera.y) * gameState.camera.zoom;
        const storySceneId = getActiveStorySceneId();

        if (storySceneId) {
            renderStorySceneBackdrop(storySceneId, vw, vh, camX, camY, horizonScreenY);
        } else {
            // 1. Céu por Arena (Camada 1 Parallax distante)
            const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
            skyGrad.addColorStop(0, arena.skyStops[0]);
            skyGrad.addColorStop(0.55, arena.skyStops[1]);
            skyGrad.addColorStop(1, arena.skyStops[2]);
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, vw, vh);

        // Sol / Luz atmosférica
        if (arena.id === "torneio_poder") {
            // Reino do Vazio: nebulosas cósmicas verde-esmeralda / violeta e estrelas distantes
            const neb1X = vw * 0.28 - camX * 0.03;
            const neb1Y = vh * 0.24 - camY * 0.02;
            const neb1 = ctx.createRadialGradient(neb1X, neb1Y, 16, neb1X, neb1Y, vw * 0.42);
            neb1.addColorStop(0, "rgba(16, 185, 129, 0.34)");
            neb1.addColorStop(0.55, "rgba(124, 58, 237, 0.22)");
            neb1.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = neb1;
            ctx.fillRect(0, 0, vw, vh);

            const neb2X = vw * 0.76 - camX * 0.04;
            const neb2Y = vh * 0.22 - camY * 0.02;
            const neb2 = ctx.createRadialGradient(neb2X, neb2Y, 16, neb2X, neb2Y, vw * 0.38);
            neb2.addColorStop(0, "rgba(192, 132, 252, 0.30)");
            neb2.addColorStop(0.5, "rgba(5, 150, 105, 0.18)");
            neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = neb2;
            ctx.fillRect(0, 0, vw, vh);

            ctx.save();
            for (let st = 0; st < 34; st++) {
                const sx = (((st * 197 + 41) % 1000) / 1000) * vw - (camX * 0.02 % vw);
                const drawSx = ((sx % vw) + vw) % vw;
                const sy = (((st * 313 + 73) % 620) / 1000) * vh;
                const twinkle = 0.38 + 0.62 * Math.abs(Math.sin(gameState.time * (1.2 + (st % 5) * 0.35) + st));
                ctx.globalAlpha = twinkle;
                ctx.fillStyle = st % 3 === 0 ? "#a7f3d0" : (st % 3 === 1 ? "#e9d5ff" : "#ffffff");
                const sr = st % 4 === 0 ? 2.1 : 1.3;
                ctx.beginPath();
                ctx.arc(drawSx, sy, sr, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        } else if (arena.id !== "sala_tempo") {
            const sunX = vw * 0.78 - camX * 0.04;
            const sunY = vh * 0.20 - camY * 0.03;
            const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 185);
            sunGlow.addColorStop(0, arena.sunColor);
            sunGlow.addColorStop(0.35, arena.glowColor);
            sunGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = sunGlow;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 185, 0, Math.PI * 2);
            ctx.fill();

            if (arena.id === "namekusei") {
                // Segundo sol característico de Namekusei
                const s2x = vw * 0.24 - camX * 0.03;
                const s2y = vh * 0.15 - camY * 0.02;
                const s2g = ctx.createRadialGradient(s2x, s2y, 6, s2x, s2y, 95);
                s2g.addColorStop(0, "rgba(255, 255, 255, 0.92)");
                s2g.addColorStop(0.4, "rgba(167, 243, 208, 0.42)");
                s2g.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = s2g;
                ctx.beginPath();
                ctx.arc(s2x, s2y, 95, 0, Math.PI * 2);
                ctx.fill();
            } else if (arena.id === "namekusei_chamas") {
                // Brilho vulcânico no horizonte e relâmpagos periódicos em Namekusei em Chamas
                const lavaGlow = ctx.createLinearGradient(0, vh * 0.45, 0, vh);
                lavaGlow.addColorStop(0, "rgba(234, 88, 12, 0)");
                lavaGlow.addColorStop(1, "rgba(239, 68, 68, 0.36)");
                ctx.fillStyle = lavaGlow;
                ctx.fillRect(0, vh * 0.45, vw, vh * 0.55);

                const stormPhase = gameState.time % 4.3;
                const isFlash1 = stormPhase >= 0.10 && stormPhase <= 0.22;
                const isFlash2 = stormPhase >= 0.28 && stormPhase <= 0.38;
                if (isFlash1 || isFlash2) {
                    const boltIndex = Math.floor(gameState.time / 4.3);
                    const boltX = vw * (0.22 + ((boltIndex * 37) % 56) * 0.01);
                    ctx.save();
                    ctx.fillStyle = isFlash1 ? "rgba(254, 240, 138, 0.18)" : "rgba(255, 255, 255, 0.12)";
                    ctx.fillRect(0, 0, vw, vh);

                    ctx.strokeStyle = "#fef08a";
                    ctx.lineWidth = 4.2;
                    ctx.lineJoin = "round";
                    ctx.beginPath();
                    ctx.moveTo(boltX, 0);
                    ctx.lineTo(boltX - 24, vh * 0.16);
                    ctx.lineTo(boltX + 18, vh * 0.28);
                    ctx.lineTo(boltX - 16, vh * 0.46);
                    ctx.lineTo(boltX + 10, vh * 0.62);
                    ctx.stroke();

                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = 2.0;
                    ctx.stroke();
                    ctx.restore();
                }
            } else if (arena.id === "planeta_supremo") {
                // Segundo sol sagrado suave e véu dourado no horizonte do Planeta Supremo
                const s2x = vw * 0.25 - camX * 0.03;
                const s2y = vh * 0.16 - camY * 0.02;
                const s2g = ctx.createRadialGradient(s2x, s2y, 8, s2x, s2y, 115);
                s2g.addColorStop(0, "rgba(255, 251, 235, 0.92)");
                s2g.addColorStop(0.42, "rgba(244, 114, 182, 0.34)");
                s2g.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = s2g;
                ctx.beginPath();
                ctx.arc(s2x, s2y, 115, 0, Math.PI * 2);
                ctx.fill();

                const horizonWash = ctx.createLinearGradient(0, vh * 0.45, 0, vh);
                horizonWash.addColorStop(0, "rgba(253, 224, 71, 0)");
                horizonWash.addColorStop(1, "rgba(253, 224, 71, 0.16)");
                ctx.fillStyle = horizonWash;
                ctx.fillRect(0, vh * 0.45, vw, vh * 0.55);
            }
        }
        } // end else (default arena Layer 1 & sun)

        // Lua Artificial (Bola de Blutz) brilhando no céu durante forma Oozaru (funciona em arenas e cenários história)
        const pMoon = gameState.player && ((gameState.player.artificialMoonTimer || 0) > 0 || gameState.player.silhueta === "oozaru");
        const eMoon = gameState.enemy && ((gameState.enemy.artificialMoonTimer || 0) > 0 || gameState.enemy.silhueta === "oozaru");
        if (pMoon || eMoon) {
            const moonTimer = Math.max(
                gameState.player ? (gameState.player.artificialMoonTimer || 0) : 0,
                gameState.enemy ? (gameState.enemy.artificialMoonTimer || 0) : 0
            );
            const moonX = vw * 0.52 - camX * 0.05;
            const moonY = vh * 0.17 - camY * 0.03;
            const pulse = 1 + Math.sin(gameState.time * 6.5) * 0.08;
            const isActiveCast = moonTimer > 0;
            const moonR = (isActiveCast ? 36 : 28) * pulse;
            ctx.save();
            const mGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, moonR * 3.8);
            mGlow.addColorStop(0, "rgba(255, 255, 255, 0.98)");
            mGlow.addColorStop(0.28, "rgba(186, 230, 253, 0.78)");
            mGlow.addColorStop(0.62, "rgba(56, 189, 248, 0.28)");
            mGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = mGlow;
            ctx.beginPath();
            ctx.arc(moonX, moonY, moonR * 3.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#f8fafc";
            ctx.strokeStyle = "#bae6fd";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            if (isActiveCast) {
                const wavePhase = (gameState.time * 1.4) % 1;
                ctx.globalAlpha = (1 - wavePhase) * 0.65;
                ctx.strokeStyle = "#e0f2fe";
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(moonX, moonY, lerp(moonR, moonR * 3.2, wavePhase), 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }

        if (!storySceneId) {
        // Nuvens cel-shaded (Camada 1.5 Parallax 0.14x; omitidas na Sala do Tempo e no Reino do Vazio)
        if (arena.id !== "sala_tempo" && arena.id !== "torneio_poder") {
            for (const c of gameState.scenery.clouds) {
                const cx = c.x - camX * 0.14;
                const cy = c.y - camY * 0.12;
                if (cx < -220 || cx > vw + 220) continue;
                drawAnimeCloud(ctx, cx, cy, c.scale, arena.cloudColor, arena.cloudShadow, clamp(c.alpha * 1.4, 0.45, 0.92));
            }
        }

        if (arena.id === "sala_tempo") {
            // Silhueta minimalista do templo/ampulheta ao fundo da Sala do Tempo
            const templeX = vw * 0.5 - camX * 0.18;
            const templeY = horizonScreenY + 4;
            ctx.save();
            ctx.fillStyle = "#e2e8f0";
            ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(templeX - 165, templeY);
            ctx.lineTo(templeX - 130, templeY - 82);
            ctx.lineTo(templeX + 130, templeY - 82);
            ctx.lineTo(templeX + 165, templeY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Cúpula central suave
            ctx.beginPath();
            ctx.arc(templeX, templeY - 82, 54, Math.PI, 0);
            ctx.fillStyle = "#f1f5f9";
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        } else if (arena.id === "torneio_poder") {
            // Pilar Central Luminoso do Torneio do Poder + arquibancadas flutuantes distantes
            const pillarX = vw * 0.5 + (1200 - gameState.camera.x) * gameState.camera.zoom * 0.32;
            const baseY = horizonScreenY + 12;
            const pillarW = 46;
            const pillarTop = Math.max(24, horizonScreenY - 340);
            const pulse = 0.82 + Math.sin(gameState.time * 3.4) * 0.18;

            ctx.save();
            // Feixe de luz cósmica ao redor do pilar central
            const beamGlow = ctx.createLinearGradient(pillarX - 95, 0, pillarX + 95, 0);
            beamGlow.addColorStop(0, "rgba(16, 185, 129, 0)");
            beamGlow.addColorStop(0.5, `rgba(110, 231, 183, ${0.28 * pulse})`);
            beamGlow.addColorStop(1, "rgba(16, 185, 129, 0)");
            ctx.fillStyle = beamGlow;
            ctx.fillRect(pillarX - 95, 0, 190, baseY);

            // Corpo do pilar central de Katchi-Katchin luminoso
            const pGrad = ctx.createLinearGradient(pillarX - pillarW * 0.5, 0, pillarX + pillarW * 0.5, 0);
            pGrad.addColorStop(0, "#312e81");
            pGrad.addColorStop(0.35, "#6366f1");
            pGrad.addColorStop(0.55, "#a7f3d0");
            pGrad.addColorStop(1, "#1e1b4b");
            ctx.fillStyle = pGrad;
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(pillarX - pillarW * 0.62, baseY);
            ctx.lineTo(pillarX - pillarW * 0.42, pillarTop);
            ctx.lineTo(pillarX + pillarW * 0.42, pillarTop);
            ctx.lineTo(pillarX + pillarW * 0.62, baseY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Núcleo vertical brilhante e anéis flutuantes do relógio do torneio
            ctx.fillStyle = `rgba(236, 253, 245, ${0.85 * pulse})`;
            ctx.fillRect(pillarX - 5, pillarTop + 8, 10, baseY - pillarTop - 16);
            for (let r = 0; r < 3; r++) {
                const ry = lerp(pillarTop + 34, baseY - 46, r / 2);
                const rw = 34 + r * 14;
                ctx.strokeStyle = r % 2 === 0 ? "rgba(52, 211, 153, 0.85)" : "rgba(192, 132, 252, 0.85)";
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.ellipse(pillarX, ry, rw, 8, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Silhuetas de pilares / ilhas de Katchi-Katchin flutuando no vazio ao redor
            for (let fl = 0; fl < 6; fl++) {
                const side = fl % 2 === 0 ? -1 : 1;
                const fx = pillarX + side * (190 + fl * 115) - camX * 0.14;
                const fy = horizonScreenY - 88 - (fl % 3) * 42 + Math.sin(gameState.time * 1.4 + fl) * 4;
                ctx.fillStyle = "#1e1b4b";
                ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(fx - 34, fy);
                ctx.lineTo(fx + 34, fy);
                ctx.lineTo(fx + 18, fy + 26);
                ctx.lineTo(fx - 18, fy + 26);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        } else {
            // Camada 2 (2.5D): Montanhas distantes (0.22x) + névoa de profundidade + pilares próximos (0.56x)
            for (const m of gameState.scenery.farMountains) {
                const mx = m.x - camX * 0.22;
                const baseY = horizonScreenY + 20;
                const peakX = mx + m.w * 0.52;
                const peakY = horizonScreenY - m.h;

                ctx.beginPath();
                ctx.moveTo(mx, baseY);
                ctx.lineTo(mx + m.w * 0.32, horizonScreenY - m.h * 0.80);
                ctx.lineTo(peakX, peakY);
                ctx.lineTo(mx + m.w, baseY);
                ctx.closePath();
                ctx.fillStyle = arena.farMountainColor;
                ctx.fill();

                // Plano de sombra cel-shaded
                ctx.beginPath();
                ctx.moveTo(peakX, peakY);
                ctx.lineTo(mx + m.w * 0.58, baseY);
                ctx.lineTo(mx + m.w, baseY);
                ctx.closePath();
                ctx.fillStyle = arena.farMountainShadow;
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(mx, baseY);
                ctx.lineTo(mx + m.w * 0.32, horizonScreenY - m.h * 0.80);
                ctx.lineTo(peakX, peakY);
                ctx.lineTo(mx + m.w, baseY);
                ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
                ctx.lineWidth = 2.2;
                ctx.stroke();

                if (arena.id === "planeta_supremo") {
                    ctx.strokeStyle = "rgba(233, 213, 255, 0.65)";
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(mx + m.w * 0.24, horizonScreenY - m.h * 0.56);
                    ctx.lineTo(peakX, peakY + 4);
                    ctx.lineTo(mx + m.w * 0.68, horizonScreenY - m.h * 0.46);
                    ctx.stroke();
                }
            }

            // Véu atmosférico sutil entre planos distante e intermediário para profundidade 2.5D
            const depthHaze = ctx.createLinearGradient(0, horizonScreenY - 110, 0, horizonScreenY + 24);
            depthHaze.addColorStop(0, "rgba(255, 255, 255, 0)");
            depthHaze.addColorStop(1, arena.id === "namekusei_chamas" ? "rgba(234, 88, 12, 0.14)" : "rgba(255, 255, 255, 0.12)");
            ctx.fillStyle = depthHaze;
            ctx.fillRect(0, horizonScreenY - 110, vw, 134);

            if (arena.id === "planeta_supremo") {
                // Ilhas rochosas e cristalinas flutuantes no céu sagrado do Planeta Supremo
                for (let isl = 0; isl < 5; isl++) {
                    const ix = ((isl * 460 + 210) - camX * 0.28);
                    if (ix < -180 || ix > vw + 180) continue;
                    const bobY = Math.sin(gameState.time * 1.1 + isl * 1.7) * 5;
                    const iy = horizonScreenY - 175 - (isl % 3) * 44 + bobY;
                    const iw = 44 + (isl % 2) * 18;
                    const ih = 32 + (isl % 3) * 10;

                    ctx.save();
                    // Base rochosa invertida da ilha flutuante
                    ctx.beginPath();
                    ctx.moveTo(ix - iw, iy);
                    ctx.lineTo(ix + iw, iy);
                    ctx.lineTo(ix + iw * 0.48, iy + ih * 0.72);
                    ctx.lineTo(ix, iy + ih);
                    ctx.lineTo(ix - iw * 0.52, iy + ih * 0.66);
                    ctx.closePath();
                    ctx.fillStyle = "#5b21b6";
                    ctx.fill();
                    ctx.strokeStyle = ANIME_INK;
                    ctx.lineWidth = 2.0;
                    ctx.stroke();

                    // Topo gramado verde-esmeralda
                    ctx.beginPath();
                    ctx.ellipse(ix, iy, iw + 2, 7.5, 0, 0, Math.PI * 2);
                    ctx.fillStyle = "#10b981";
                    ctx.fill();
                    ctx.stroke();

                    // Pequenos cristais lavanda-rosados brilhantes
                    ctx.fillStyle = isl % 2 === 0 ? "#f0abfc" : "#fde047";
                    ctx.beginPath();
                    ctx.moveTo(ix - 8, iy - 3);
                    ctx.lineTo(ix - 3, iy - 19);
                    ctx.lineTo(ix + 2, iy - 3);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }
            }

            if (arena.id === "tenkaichi") {
                // Muro e Portal do Torneio de Artes Marciais ao fundo
                const wallTop = horizonScreenY - 86;
                ctx.fillStyle = "#e7dfd1";
                ctx.fillRect(0, wallTop, vw, 96);
                ctx.fillStyle = "#b91c1c";
                ctx.fillRect(0, wallTop, vw, 12);
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(0, wallTop);
                ctx.lineTo(vw, wallTop);
                ctx.stroke();

                const portalCenter = vw * 0.5 + (1200 - gameState.camera.x) * gameState.camera.zoom * 0.45;
                const pW = 240;
                const pH = 148;
                const pX = portalCenter - pW * 0.5;
                const pTop = horizonScreenY - pH;

                ctx.fillStyle = "#dc2626";
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 2.4;
                ctx.fillRect(pX, pTop + 34, 24, pH - 30);
                ctx.strokeRect(pX, pTop + 34, 24, pH - 30);
                ctx.fillRect(pX + pW - 24, pTop + 34, 24, pH - 30);
                ctx.strokeRect(pX + pW - 24, pTop + 34, 24, pH - 30);

                ctx.fillStyle = "#1e1b4b";
                ctx.fillRect(pX + 24, pTop + 44, pW - 48, pH - 40);

                ctx.fillStyle = "#991b1b";
                ctx.beginPath();
                ctx.moveTo(pX - 24, pTop + 36);
                ctx.quadraticCurveTo(portalCenter, pTop - 12, pX + pW + 24, pTop + 36);
                ctx.lineTo(pX + pW + 10, pTop + 48);
                ctx.lineTo(pX - 10, pTop + 48);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#facc15";
                ctx.fillRect(pX - 8, pTop + 42, pW + 16, 6);
                ctx.strokeRect(pX - 8, pTop + 42, pW + 16, 6);
            } else {
                // Pilares / Mesas rochosas em camadas (0.56x parallax)
                for (let idx = 0; idx < gameState.scenery.midPillars.length; idx++) {
                    const p = gameState.scenery.midPillars[idx];
                    const px = p.x - camX * 0.56;
                    const baseY = horizonScreenY + 10;
                    const topY = baseY - p.h;
                    const isMesa = arena.id === "namekusei" || arena.id === "jogos_cell" || p.topFlat;

                    ctx.beginPath();
                    ctx.moveTo(px, baseY);
                    ctx.lineTo(px + (isMesa ? 20 : 14), topY + 12);
                    if (isMesa) {
                        ctx.lineTo(px + p.w - 20, topY);
                    } else {
                        ctx.lineTo(px + p.w * 0.5, topY - 28);
                        ctx.lineTo(px + p.w - 14, topY + 16);
                    }
                    ctx.lineTo(px + p.w, baseY);
                    ctx.closePath();
                    ctx.fillStyle = arena.midPillarColor;
                    ctx.fill();

                    // Sombra cel-shaded em bloco
                    ctx.beginPath();
                    ctx.moveTo(px + p.w * 0.56, baseY);
                    ctx.lineTo(px + p.w * 0.60, topY + 6);
                    ctx.lineTo(px + p.w - (isMesa ? 20 : 14), topY + (isMesa ? 0 : 16));
                    ctx.lineTo(px + p.w, baseY);
                    ctx.closePath();
                    ctx.fillStyle = arena.midPillarShadow;
                    ctx.fill();

                    // Lineart escuro nítido
                    ctx.beginPath();
                    ctx.moveTo(px, baseY);
                    ctx.lineTo(px + (isMesa ? 20 : 14), topY + 12);
                    if (isMesa) {
                        ctx.lineTo(px + p.w - 20, topY);
                    } else {
                        ctx.lineTo(px + p.w * 0.5, topY - 28);
                        ctx.lineTo(px + p.w - 14, topY + 16);
                    }
                    ctx.lineTo(px + p.w, baseY);
                    ctx.strokeStyle = ANIME_INK;
                    ctx.lineWidth = 2.6;
                    ctx.stroke();

                    if (arena.id === "namekusei" && idx % 2 === 0) {
                        drawAjisaTree(ctx, px + p.w + 36, baseY, 0.95);
                    } else if (arena.id === "namekusei_chamas") {
                        // Fissuras incandescentes nas colunas vulcânicas / ilhas fragmentadas
                        ctx.save();
                        ctx.strokeStyle = "#f97316";
                        ctx.lineWidth = 2.8;
                        ctx.beginPath();
                        ctx.moveTo(px + p.w * 0.32, baseY - 6);
                        ctx.lineTo(px + p.w * 0.44, topY + p.h * 0.56);
                        ctx.lineTo(px + p.w * 0.36, topY + p.h * 0.34);
                        ctx.stroke();
                        ctx.strokeStyle = "#fde047";
                        ctx.lineWidth = 1.2;
                        ctx.stroke();
                        ctx.restore();
                    } else if (arena.id === "planeta_supremo") {
                        // Topo gramado verde-esmeralda e veios cristalinos dourados/lavanda nos pilares sagrados
                        ctx.save();
                        ctx.fillStyle = "#10b981";
                        ctx.strokeStyle = ANIME_INK;
                        ctx.lineWidth = 2.0;
                        ctx.beginPath();
                        ctx.ellipse(px + p.w * 0.5, topY + (isMesa ? 2 : 12), p.w * 0.36, 7, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();

                        ctx.fillStyle = idx % 2 === 0 ? "rgba(240, 171, 252, 0.85)" : "rgba(253, 224, 71, 0.85)";
                        ctx.beginPath();
                        ctx.moveTo(px + p.w * 0.32, topY + p.h * 0.42);
                        ctx.lineTo(px + p.w * 0.42, topY + p.h * 0.25);
                        ctx.lineTo(px + p.w * 0.50, topY + p.h * 0.48);
                        ctx.closePath();
                        ctx.fill();
                        ctx.stroke();
                        ctx.restore();
                    }
                }
            }
        }
        } // end if (!storySceneId)

        if (gameState.skyDarken > 0.01) {
            ctx.fillStyle = `rgba(4, 10, 26, ${gameState.skyDarken})`;
            ctx.fillRect(0, 0, vw, vh);
        }
    }

    function renderArenaGround() {
        const groundY = CONFIG.ARENA.GROUND_Y;
        const groundH = CONFIG.ARENA.HEIGHT - groundY;
        const arena = getActiveArena();
        const storySceneId = getActiveStorySceneId();

        if (storySceneId) {
            renderStorySceneGround(storySceneId, groundY, groundH);
        } else {
        const groundGrad = ctx.createLinearGradient(0, groundY, 0, CONFIG.ARENA.HEIGHT);
        groundGrad.addColorStop(0, arena.groundTop);
        groundGrad.addColorStop(0.35, arena.groundMid);
        groundGrad.addColorStop(1, arena.groundBot);
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, groundY, CONFIG.ARENA.WIDTH, groundH);

        if (arena.id === "tenkaichi") {
            // Bordas laterais de gramado do torneio + tatame quadriculado
            const grassW = 190;
            ctx.fillStyle = "#3f7d3a";
            ctx.fillRect(0, groundY, grassW, groundH);
            ctx.fillRect(CONFIG.ARENA.WIDTH - grassW, groundY, grassW, groundH);

            // Linhas do tatame claro
            ctx.strokeStyle = "rgba(100, 116, 139, 0.34)";
            ctx.lineWidth = 2;
            const tileStep = 120;
            for (let gx = grassW; gx <= CONFIG.ARENA.WIDTH - grassW; gx += tileStep) {
                ctx.beginPath();
                ctx.moveTo(gx, groundY);
                ctx.lineTo(gx - 28, CONFIG.ARENA.HEIGHT);
                ctx.stroke();
            }
            for (let gy = groundY + 38; gy < CONFIG.ARENA.HEIGHT; gy += 46) {
                ctx.beginPath();
                ctx.moveTo(grassW, gy);
                ctx.lineTo(CONFIG.ARENA.WIDTH - grassW, gy);
                ctx.stroke();
            }
            // Faixa vermelha da arena
            ctx.fillStyle = "#dc2626";
            ctx.fillRect(grassW, groundY + 8, CONFIG.ARENA.WIDTH - grassW * 2, 6);
        } else if (arena.id === "sala_tempo") {
            // Piso liso minimalista com grade de leitura de alto contraste
            ctx.strokeStyle = "rgba(100, 116, 139, 0.25)";
            ctx.lineWidth = 2;
            for (let gx = 80; gx <= CONFIG.ARENA.WIDTH - 80; gx += 160) {
                ctx.beginPath();
                ctx.moveTo(gx, groundY);
                ctx.lineTo(gx, CONFIG.ARENA.HEIGHT);
                ctx.stroke();
            }
            for (let gy = groundY + 52; gy < CONFIG.ARENA.HEIGHT; gy += 56) {
                ctx.beginPath();
                ctx.moveTo(0, gy);
                ctx.lineTo(CONFIG.ARENA.WIDTH, gy);
                ctx.stroke();
            }
        } else if (arena.id === "namekusei") {
            // Tufos de grama estilizados cel-shaded
            ctx.strokeStyle = "#064e3b";
            ctx.lineWidth = 2.2;
            for (let gx = 90; gx < CONFIG.ARENA.WIDTH - 90; gx += 150) {
                ctx.fillStyle = "#34d399";
                ctx.beginPath();
                ctx.moveTo(gx - 10, groundY + 4);
                ctx.lineTo(gx - 5, groundY - 9);
                ctx.lineTo(gx, groundY + 3);
                ctx.lineTo(gx + 6, groundY - 11);
                ctx.lineTo(gx + 11, groundY + 4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
        } else if (arena.id === "vale_rochoso") {
            // Rachaduras no solo árido
            ctx.strokeStyle = "rgba(42, 20, 8, 0.55)";
            ctx.lineWidth = 2.2;
            for (let gx = 160; gx < CONFIG.ARENA.WIDTH - 160; gx += 280) {
                ctx.beginPath();
                ctx.moveTo(gx, groundY + 10);
                ctx.lineTo(gx + 34, groundY + 38);
                ctx.lineTo(gx + 16, groundY + 72);
                ctx.moveTo(gx + 34, groundY + 38);
                ctx.lineTo(gx + 74, groundY + 52);
                ctx.stroke();
            }
        } else if (arena.id === "namekusei_chamas") {
            // Veios e rachaduras de lava incandescentes no solo fragmentado
            const pulseLava = 0.72 + Math.sin(gameState.time * 4.5) * 0.25;
            for (let gx = 120; gx < CONFIG.ARENA.WIDTH - 120; gx += 240) {
                ctx.save();
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.beginPath();
                ctx.moveTo(gx, groundY + 6);
                ctx.lineTo(gx + 38, groundY + 42);
                ctx.lineTo(gx + 18, groundY + 86);
                ctx.moveTo(gx + 38, groundY + 42);
                ctx.lineTo(gx + 88, groundY + 58);
                ctx.strokeStyle = `rgba(234, 88, 12, ${pulseLava})`;
                ctx.lineWidth = 7.0;
                ctx.stroke();

                ctx.strokeStyle = `rgba(254, 240, 138, ${pulseLava})`;
                ctx.lineWidth = 2.4;
                ctx.stroke();
                ctx.restore();
            }
        } else if (arena.id === "jogos_cell") {
            // Laterais rochosas áridas + Grande Ringue de Pedra Quadriculado dos Jogos de Cell
            const sideW = 210;
            ctx.fillStyle = "#8a6d53";
            ctx.fillRect(0, groundY, sideW, groundH);
            ctx.fillRect(CONFIG.ARENA.WIDTH - sideW, groundY, sideW, groundH);

            const ringW = CONFIG.ARENA.WIDTH - sideW * 2;
            const ringGrad = ctx.createLinearGradient(0, groundY, 0, CONFIG.ARENA.HEIGHT);
            ringGrad.addColorStop(0, "#e7e5e4");
            ringGrad.addColorStop(0.35, "#cbd5e1");
            ringGrad.addColorStop(1, "#94a3b8");
            ctx.fillStyle = ringGrad;
            ctx.fillRect(sideW, groundY, ringW, groundH);

            // Lajes quadriculadas em perspectiva
            ctx.strokeStyle = "rgba(30, 41, 59, 0.42)";
            ctx.lineWidth = 2.4;
            const tileStep = 132;
            for (let gx = sideW; gx <= CONFIG.ARENA.WIDTH - sideW; gx += tileStep) {
                const skew = ((gx - CONFIG.ARENA.WIDTH * 0.5) / (ringW * 0.5)) * 22;
                ctx.beginPath();
                ctx.moveTo(gx, groundY);
                ctx.lineTo(gx + skew, CONFIG.ARENA.HEIGHT);
                ctx.stroke();
            }
            for (let gy = groundY + 42; gy < CONFIG.ARENA.HEIGHT; gy += 48) {
                ctx.beginPath();
                ctx.moveTo(sideW, gy);
                ctx.lineTo(CONFIG.ARENA.WIDTH - sideW, gy);
                ctx.stroke();
            }

            // Borda espessa de pedra do ringue + pilares de canto
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 3.0;
            ctx.strokeRect(sideW, groundY + 2, ringW, groundH - 2);
            drawInkRect(ctx, false, sideW - 14, groundY - 12, 26, 22, 3, "#d6d3d1", "#a8a29e", 2.2);
            drawInkRect(ctx, false, CONFIG.ARENA.WIDTH - sideW - 12, groundY - 12, 26, 22, 3, "#d6d3d1", "#a8a29e", 2.2);
        } else if (arena.id === "planeta_supremo") {
            // Gramado verde-esmeralda sagrado com tufos estilizados, pequenos cristais e filete luminoso dourado
            ctx.strokeStyle = "#064e3b";
            ctx.lineWidth = 2.2;
            for (let gx = 85; gx < CONFIG.ARENA.WIDTH - 85; gx += 140) {
                ctx.fillStyle = "#34d399";
                ctx.beginPath();
                ctx.moveTo(gx - 10, groundY + 4);
                ctx.lineTo(gx - 5, groundY - 9);
                ctx.lineTo(gx, groundY + 3);
                ctx.lineTo(gx + 6, groundY - 11);
                ctx.lineTo(gx + 11, groundY + 4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            for (let cx = 240; cx < CONFIG.ARENA.WIDTH - 240; cx += 420) {
                ctx.fillStyle = "#e879f9";
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(cx - 7, groundY + 14);
                ctx.lineTo(cx, groundY - 10);
                ctx.lineTo(cx + 8, groundY + 14);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(0, groundY + 6, CONFIG.ARENA.WIDTH, 3);
        } else if (arena.id === "torneio_poder") {
            // Abismo cósmico nas bordas + Plataforma Circular de Katchi-Katchin
            const abyssMargin = 140;
            const abyssGrad = ctx.createLinearGradient(0, groundY, 0, CONFIG.ARENA.HEIGHT);
            abyssGrad.addColorStop(0, "#090514");
            abyssGrad.addColorStop(1, "#1e1b4b");
            ctx.fillStyle = abyssGrad;
            ctx.fillRect(0, groundY, abyssMargin, groundH);
            ctx.fillRect(CONFIG.ARENA.WIDTH - abyssMargin, groundY, abyssMargin, groundH);

            const platX = abyssMargin;
            const platW = CONFIG.ARENA.WIDTH - abyssMargin * 2;
            const kGrad = ctx.createLinearGradient(0, groundY, 0, CONFIG.ARENA.HEIGHT);
            kGrad.addColorStop(0, "#475569");
            kGrad.addColorStop(0.35, "#334155");
            kGrad.addColorStop(1, "#1e293b");
            ctx.fillStyle = kGrad;
            ctx.fillRect(platX, groundY, platW, groundH);

            // Anéis concêntricos e juntas radiais da plataforma circular em perspectiva
            const centerX = CONFIG.ARENA.WIDTH * 0.5;
            ctx.save();
            ctx.beginPath();
            ctx.rect(platX, groundY, platW, groundH);
            ctx.clip();
            ctx.strokeStyle = "rgba(148, 163, 184, 0.34)";
            ctx.lineWidth = 2.2;
            for (const radX of [260, 520, 780, 1020]) {
                ctx.beginPath();
                ctx.ellipse(centerX, groundY + 12, radX, radX * 0.14, 0, 0, Math.PI);
                ctx.stroke();
            }
            for (let seg = -4; seg <= 4; seg++) {
                ctx.beginPath();
                ctx.moveTo(centerX + seg * 165, groundY);
                ctx.lineTo(centerX + seg * 235, CONFIG.ARENA.HEIGHT);
                ctx.stroke();
            }
            // Borda luminosa de Katchi-Katchin (verde/violeta)
            ctx.fillStyle = "#34d399";
            ctx.fillRect(platX, groundY + 6, platW, 4);
            ctx.fillStyle = "#a855f7";
            ctx.fillRect(platX, groundY + 10, platW, 3);
            ctx.restore();

            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.8;
            ctx.strokeRect(platX, groundY + 1, platW, groundH - 1);
        }

        // Borda superior do chão com lineart anime e chanfro 2.5D
        ctx.fillStyle = arena.groundRim;
        ctx.fillRect(0, groundY, CONFIG.ARENA.WIDTH, 6);
        ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
        ctx.fillRect(0, groundY + 6, CONFIG.ARENA.WIDTH, 3);
        ctx.strokeStyle = arena.id === "sala_tempo" ? "#475569" : ANIME_INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(CONFIG.ARENA.WIDTH, groundY);
        ctx.stroke();

        // Pedras do solo em cel-shading (ocultas na Sala do Tempo)
        if (arena.id !== "sala_tempo") {
            for (const r of gameState.scenery.groundRocks) {
                ctx.save();
                ctx.fillStyle = arena.rockColor;
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.ellipse(r.x, r.y, r.w, r.h, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
        }
        } // end else (default arena Layer 3 ground)

        for (const cr of gameState.craters) {
            const alpha = clamp(cr.life / 2.0, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = arena.craterColor;
            ctx.beginPath();
            ctx.ellipse(cr.x, cr.y + 4, 58 * cr.scale, 15 * cr.scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(cr.x, cr.y + 4, 60 * cr.scale, 16 * cr.scale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
            ctx.lineWidth = 2.2;
            for (const ck of cr.cracks) {
                ctx.beginPath();
                ctx.moveTo(cr.x, cr.y + 4);
                ctx.lineTo(cr.x + ck.dx * 0.55, cr.y + 4 + ck.dy * 0.45);
                ctx.lineTo(cr.x + ck.dx, cr.y + 4 + ck.dy);
                ctx.stroke();
            }
            ctx.restore();
        }
        renderGroundCraters();

        ctx.strokeStyle = arena.id === "sala_tempo" ? "rgba(71, 85, 105, 0.35)" : "rgba(255, 255, 255, 0.20)";
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.moveTo(CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.CEILING_MARGIN);
        ctx.lineTo(CONFIG.ARENA.WALL_MARGIN, groundY);
        ctx.moveTo(CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN, CONFIG.ARENA.CEILING_MARGIN);
        ctx.lineTo(CONFIG.ARENA.WIDTH - CONFIG.ARENA.WALL_MARGIN, groundY);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    function renderGroundShadow(entity) {
        if (!entity) return;
        const sc = entity.escalaFisica || entity.escalaVisual || 1.0;
        const heightAbove = Math.max(0, CONFIG.ARENA.GROUND_Y - (entity.y + entity.floatOffsetY + entity.radius));
        const factor = clamp(1 - heightAbove / 760, 0.15, 1);
        const rx = (entity.knockedOut && heightAbove < 8 ? 52 : 38 * factor) * sc;
        ctx.save();
        ctx.fillStyle = `rgba(18, 10, 6, ${0.44 * factor})`;
        ctx.beginPath();
        ctx.ellipse(entity.x, CONFIG.ARENA.GROUND_Y + 8, rx, 10 * factor * Math.max(1, sc * 0.85), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawInkShape(c, isAfterimage, fillStyle, lineW = 2.0) {
        c.fillStyle = fillStyle;
        c.fill();
        if (!isAfterimage) {
            c.strokeStyle = ANIME_INK;
            c.lineWidth = lineW;
            c.lineJoin = "round";
            c.lineCap = "round";
            c.stroke();
        }
    }

    function drawInkRect(c, isAfterimage, x, y, w, h, r, fillStyle, shadowStyle = null, lineW = 1.9) {
        c.fillStyle = fillStyle;
        drawRoundedRectOn(c, x, y, w, h, r);
        c.fill();
        if (!isAfterimage && shadowStyle) {
            c.save();
            drawRoundedRectOn(c, x, y, w, h, r);
            c.clip();
            c.fillStyle = shadowStyle;
            c.fillRect(x, y, w * 0.36, h);
            c.fillStyle = "rgba(255, 255, 255, 0.16)";
            c.fillRect(x + w * 0.74, y, w * 0.26, h);
            c.restore();
        }
        if (!isAfterimage) {
            c.strokeStyle = ANIME_INK;
            c.lineWidth = lineW;
            c.lineJoin = "round";
            drawRoundedRectOn(c, x, y, w, h, r);
            c.stroke();
        }
    }

    function getFighterExpression(estado, opts) {
        if (estado === ESTADOS.HITSTUN || estado === ESTADOS.KNOCKBACK ||
            estado === ESTADOS.CAINDO_ARREMESSO || estado === ESTADOS.AGARRADO ||
            estado === ESTADOS.ATORDOADO || estado === ESTADOS.KO) {
            return "pain";
        }
        if (estado === ESTADOS.CARREGANDO_KI || (opts && opts.picoAscensaoAtivo)) {
            return "intense";
        }
        if (estado === ESTADOS.ATACANDO_U_CARGA || estado === ESTADOS.ATACANDO_U_GIRO ||
            estado === ESTADOS.PREPARANDO_I || estado === ESTADOS.DISPARANDO_BEAM ||
            estado === ESTADOS.CARREGANDO_GENKI || estado === ESTADOS.LANCANDO_GENKI ||
            estado === ESTADOS.BEAM_CLASH || estado === ESTADOS.ATACANDO_J ||
            estado === ESTADOS.ATACANDO_K_ELASTICO || estado === ESTADOS.AGARRANDO ||
            (opts && opts.powerClashActive)) {
            return "effort";
        }
        return "focused";
    }

    function drawFighterBody(raca, estado, comboPasso, isAfterimage = false, tint = null, c = ctx, opts = null) {
        const giMain = isAfterimage ? tint : raca.corTraje;
        const giSec = isAfterimage ? tint : raca.corDetalhe;
        const sash = isAfterimage ? tint : raca.corFaixa;
        const skin = isAfterimage ? tint : raca.corPele;
        const hair = isAfterimage ? tint : raca.corCabelo;

        const silhueta = (opts && opts.silhueta) ? opts.silhueta : "padrao";
        const estiloVisual = (opts && opts.estiloVisual) ? opts.estiloVisual : (raca.id || "saiyajin");
        const formaNome = (opts && opts.formaNome) ? opts.formaNome : "BASE";
        const formaIdx = (opts && typeof opts.formaIndex === "number") ? opts.formaIndex : 0;
        const isVegitoZ = estiloVisual === "vegito_z";
        const isVegitoSuper = estiloVisual === "vegito_super";
        const isVegito = isVegitoZ || isVegitoSuper;
        const isGogetaZ = estiloVisual === "gogeta_z";
        const isGogetaSuper = estiloVisual === "gogeta_super";
        const isGogeta = isGogetaZ || isGogetaSuper;
        const isZamasuFundido = estiloVisual === "zamasu_fundido";
        const isZamasuCorrompido = isZamasuFundido && (formaIdx >= 1 || formaNome.includes("CORROMP"));
        const isFusionBlue = (isVegitoSuper || isGogetaSuper) && (formaNome.includes("BLUE") || formaIdx >= 1 || hair === "#38bdf8");
        const isVegetaStyle = estiloVisual === "vegeta" || estiloVisual === "vegeta_scouter" || estiloVisual === "vegeta_z" || estiloVisual === "vegeta_super";
        const isGokuJovem = estiloVisual === "goku_jovem";
        const isGokuMeio = estiloVisual === "goku_meio";
        const isGokuSuper = estiloVisual === "goku_super";
        const isGokuUI = estiloVisual === "goku_ui";
        const isGokuUIComplete = isGokuUI && (formaNome.includes("INSTINTO") || Boolean(opts && opts.esquivaInstintivaForma));
        const isVegetaSuper = estiloVisual === "vegeta_super";
        const isFreezaSuper = estiloVisual === "freeza_super";
        const isGoldenFreeza = isFreezaSuper && (formaNome === "GOLDEN FREEZA" || formaNome.includes("GOLDEN"));
        const isGokuBlack = estiloVisual === "goku_black";
        const isGokuBlackRose = isGokuBlack && (formaNome === "SSJ ROSÉ" || formaNome === "SSJ ROSE" || formaNome.includes("ROS"));
        const isGohanBeast = estiloVisual === "gohan_beast";
        const isGohanBeastFuria = isGohanBeast && Boolean(opts && opts.recursoOBuffAtivo);
        const isJiren = estiloVisual === "jiren";
        const isJirenFullPower = isJiren && (formaNome === "FULL POWER" || formaNome.includes("FULL"));
        const isSaiyanGod = (isGokuSuper || isVegetaSuper) && formaNome === "SSJ GOD";
        const isSaiyanBlue = (isGokuSuper || isVegetaSuper) && (formaNome === "SSJ BLUE" || formaNome === "BLUE KAIOKEN" || formaNome === "BLUE EVOLUTION");
        const isVegetaBlueEvo = isVegetaSuper && formaNome === "BLUE EVOLUTION";
        const isGohanJovem = estiloVisual === "gohan_jovem";
        const isGohanJovemBase = isGohanJovem && (formaNome === "BASE");
        const isGohanJovemSSJ = isGohanJovem && !isGohanJovemBase;
        const isGohanAdulto = estiloVisual === "gohan_adulto";
        const isGohanAdultoSSJ = isGohanAdulto && formaNome === "SSJ1";
        const isGohanMistico = isGohanAdulto && (formaNome === "MÍSTICO" || formaNome === "ULTIMATE");
        const isCell = estiloVisual === "cell";
        const isCellPerfect = isCell && (formaNome === "CELL PERFEITO" || formaNome === "CELL SUPER PERFEITO");
        const isCellImperfect = isCell && !isCellPerfect;
        const isRaditz = estiloVisual === "raditz";
        const isNappa = estiloVisual === "nappa";
        const isBastaoAtivo = Boolean(opts && opts.bastaoMagicoAtivo);
        const isBuuCapaBranca = Boolean(opts && opts.visualCapaBranca);
        const isBuuColeteFusao = Boolean(opts && opts.visualColeteFusao);
        const isBuuGiGohan = Boolean(opts && opts.visualGiGohan);
        const isToppoGoD = estiloVisual === "toppo" && Boolean((opts && opts.auraAnulaProjK) || (opts && opts.formaNome === "TOPPO (GoD)"));
        const isOozaru = silhueta === "oozaru";
        const isGoldenOozaru = isOozaru && (estiloVisual === "baby_vegeta" || raca.corPele === "#facc15" || (opts && opts.formaNome === "OOZARU DOURADO"));
        const isSuperBaby2 = estiloVisual === "baby_vegeta" && !isOozaru && Boolean(opts && opts.formaNome === "SUPER BABY 2");
        const isGokuGT = estiloVisual === "goku_gt";
        const isGokuGTSSJ4 = isGokuGT && (formaIdx >= 1 || formaNome.includes("SSJ4"));
        const isVegetaGT = estiloVisual === "vegeta_gt";
        const isVegetaGTSSJ4 = isVegetaGT && (formaIdx >= 1 || formaNome.includes("SSJ4"));
        const isGogetaSSJ4 = estiloVisual === "gogeta_ssj4";
        const isAnySSJ4 = isGokuGTSSJ4 || isVegetaGTSSJ4 || isGogetaSSJ4;
        const isUub = estiloVisual === "uub";
        const isMajuub = isUub && (formaIdx >= 1 || formaNome.includes("MAJUUB"));
        const isSuper17 = estiloVisual === "super_17";
        const isNuovaShenron = estiloVisual === "nuova_shenron";
        const isNuovaSolar = isNuovaShenron && (formaIdx >= 1 || formaNome.includes("SOLAR"));
        const isEisShenron = estiloVisual === "eis_shenron";
        const isOmegaShenron = estiloVisual === "omega_shenron";
        const isOmegaTransformed = isOmegaShenron && (formaIdx >= 1 || formaNome.includes("OMEGA"));
        const isDarkDragon = isNuovaShenron || isEisShenron || isOmegaShenron;
        const isBardock = estiloVisual === "bardock";
        const isBardockSSJ = isBardock && (formaIdx >= 1 || formaNome.includes("SUPER SAIYAJIN"));
        const isTurles = estiloVisual === "turles";
        const isMetalCooler = estiloVisual === "metal_cooler";
        const isAndroide13 = estiloVisual === "androide_13";
        const isSuperAndroide13 = isAndroide13 && (formaIdx >= 1 || formaNome.includes("SUPER"));
        const isAndroide14 = estiloVisual === "androide_14";
        const isAndroide15 = estiloVisual === "androide_15";
        const isBojack = estiloVisual === "bojack";
        const isBojackFP = isBojack && (formaIdx >= 1 || formaNome.includes("FULL"));
        const isTapion = estiloVisual === "tapion";
        const wearLevel = (!isAfterimage && opts && opts.wearLevel) ? opts.wearLevel : 0;
        const isPetrified = !isAfterimage && Boolean(opts && opts.petrificado);
        const m = SILHOUETTE_METRICS[silhueta] || SILHOUETTE_METRICS.padrao;
        const celShadow = "rgba(15, 23, 42, 0.24)";
        const celLight = "rgba(255, 255, 255, 0.16)";
        const tiredIdle = wearLevel >= 2 && estado === ESTADOS.LIVRE;
        const expr = getFighterExpression(estado, opts);

        c.save();
        c.translate(0, m.heightShift + (tiredIdle ? 2.5 : 0));
        if (tiredIdle) {
            c.rotate(0.08);
        }

        // Halo divino luminoso nas costas de Zamasu Fundido (com acentos roxos em Corpo Corrompido)
        if (!isAfterimage && isZamasuFundido) {
            c.save();
            const haloY = -12;
            const haloR = 23;
            const haloGlow = c.createRadialGradient(0, haloY, haloR * 0.45, 0, haloY, haloR * 1.45);
            if (isZamasuCorrompido) {
                haloGlow.addColorStop(0, "rgba(255, 255, 255, 0.42)");
                haloGlow.addColorStop(0.65, "rgba(168, 85, 247, 0.36)");
                haloGlow.addColorStop(1, "rgba(126, 34, 206, 0)");
            } else {
                haloGlow.addColorStop(0, "rgba(255, 255, 255, 0.48)");
                haloGlow.addColorStop(0.65, "rgba(248, 250, 252, 0.24)");
                haloGlow.addColorStop(1, "rgba(248, 250, 252, 0)");
            }
            c.fillStyle = haloGlow;
            c.beginPath();
            c.arc(0, haloY, haloR * 1.45, 0, Math.PI * 2);
            c.fill();

            c.strokeStyle = isZamasuCorrompido ? "#e9d5ff" : "#ffffff";
            c.lineWidth = 3.2;
            c.beginPath();
            c.arc(0, haloY, haloR, 0, Math.PI * 2);
            c.stroke();

            if (isZamasuCorrompido) {
                c.strokeStyle = "#a855f7";
                c.lineWidth = 2.0;
                c.beginPath();
                c.arc(0, haloY, haloR + 2.2, -0.7, 1.3);
                c.stroke();
            }

            c.strokeStyle = isZamasuCorrompido ? "#c084fc" : "#fef08a";
            c.lineWidth = 1.4;
            for (let sp = 0; sp < 8; sp++) {
                const a = (sp / 8) * Math.PI * 2;
                c.beginPath();
                c.moveTo(Math.cos(a) * (haloR - 2), haloY + Math.sin(a) * (haloR - 2));
                c.lineTo(Math.cos(a) * (haloR + 4.5), haloY + Math.sin(a) * (haloR + 4.5));
                c.stroke();
            }
            c.restore();
        }

        // Capa de Buu Gordo / Buuccolo / Piccolo / Rei Cold / Dabura / Gohan Jovem (Base) / Mr. Satan / Dr. Gero / Evil Buu
        if (!isAfterimage && (estiloVisual === "buu_gordo" || estiloVisual === "piccolo" || estiloVisual === "rei_cold" || estiloVisual === "dabura" || estiloVisual === "mr_satan" || estiloVisual === "androide_20" || estiloVisual === "evil_buu" || isBuuCapaBranca || isGohanJovemBase)) {
            const capeCol = (estiloVisual === "buu_gordo" || estiloVisual === "evil_buu")
                ? (estiloVisual === "evil_buu" ? "#581c87" : "#7e22ce")
                : (estiloVisual === "androide_20"
                    ? "#0f172a"
                    : ((estiloVisual === "rei_cold" || estiloVisual === "mr_satan") ? "#b91c1c" : "#f8fafc"));
            c.beginPath();
            c.moveTo(-m.torsoW * 0.35, -13);
            c.quadraticCurveTo(-m.torsoW * 0.85, 6, -m.torsoW * 0.92, 27);
            c.lineTo(-4, 22);
            c.closePath();
            drawInkShape(c, false, capeCol, 1.8);
        }

        // Asas blindadas de Cell Perfeito / Super Perfeito
        if (isCellPerfect) {
            c.save();
            const wingCol = isAfterimage ? tint : "#18181b";
            const wingHi = isAfterimage ? tint : "#334155";
            c.beginPath();
            c.moveTo(-6, -10);
            c.lineTo(-m.torsoW - 18, -22);
            c.lineTo(-m.torsoW - 14, 14);
            c.lineTo(-4, 6);
            c.closePath();
            drawInkShape(c, isAfterimage, wingCol, 1.9);

            c.beginPath();
            c.moveTo(-5, -6);
            c.lineTo(-m.torsoW - 12, -10);
            c.lineTo(-m.torsoW - 8, 22);
            c.lineTo(-3, 12);
            c.closePath();
            drawInkShape(c, isAfterimage, wingHi, 1.7);
            c.restore();
        }

        // Casco de Tartaruga do Mestre Kame (forma BASE)
        if (!isAfterimage && estiloVisual === "mestre_kame" && silhueta !== "gigante") {
            c.save();
            c.beginPath();
            c.ellipse(-m.torsoW * 0.48, -1, 10, 14, -0.18, 0, Math.PI * 2);
            drawInkShape(c, false, "#92400e", 1.8);
            c.strokeStyle = "#f59e0b";
            c.lineWidth = 1.4;
            c.beginPath();
            c.moveTo(-m.torsoW * 0.48 - 5, -7); c.lineTo(-m.torsoW * 0.48 + 5, 5);
            c.moveTo(-m.torsoW * 0.48 - 6, 3); c.lineTo(-m.torsoW * 0.48 + 5, -4);
            c.stroke();
            c.restore();
        }

        // Bastão Mágico vermelho nas costas do Goku (Jovem)
        if (!isAfterimage && isGokuJovem) {
            c.save();
            c.translate(-6, -2);
            c.rotate(-0.62);
            drawInkRect(c, false, -2.5, -27, 5, 50, 2, "#dc2626", null, 1.6);
            c.fillStyle = isBastaoAtivo ? "#fde047" : "#1e293b";
            c.fillRect(-2.5, -27, 5, 4);
            c.fillRect(-2.5, 19, 5, 4);
            c.restore();
        }

        // Katana de Yajirobe (costas ou empunhada durante ataque)
        if (!isAfterimage && estiloVisual === "yajirobe") {
            const slashActive = estado === ESTADOS.ATACANDO_J || estado === ESTADOS.ATACANDO_U_GIRO || estado === ESTADOS.PREPARANDO_I;
            c.save();
            if (slashActive) {
                c.translate(15, -4);
                c.rotate(-0.42);
                c.fillStyle = "#b45309";
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.3;
                c.fillRect(-3, -2, 8, 4);
                c.strokeRect(-3, -2, 8, 4);
                c.beginPath();
                c.moveTo(5, -2.5);
                c.lineTo(34, -1.5);
                c.lineTo(38, 0.5);
                c.lineTo(5, 2.5);
                c.closePath();
                drawInkShape(c, false, "#e2e8f0", 1.4);
            } else {
                c.translate(-5, -4);
                c.rotate(-0.72);
                drawInkRect(c, false, -2.2, -24, 4.4, 44, 1.8, "#1e293b", null, 1.5);
                c.fillStyle = "#facc15";
                c.fillRect(-3.6, -25, 7.2, 3);
            }
            c.restore();
        }

        // Espada Valente de Tapion nas costas (bainha azul/dourada + punho dourado)
        if (!isAfterimage && isTapion) {
            c.save();
            c.translate(-5, -4);
            c.rotate(-0.68);
            drawInkRect(c, false, -2.5, -24, 5, 45, 2, "#1e3a8a", null, 1.5);
            c.fillStyle = "#facc15";
            c.fillRect(-5.5, -26, 11, 3.2);
            c.fillRect(-2, -33, 4, 8);
            c.restore();
        }

        // Trança longa preta nas costas do Androide 14
        if (!isAfterimage && isAndroide14) {
            c.save();
            c.beginPath();
            c.moveTo(-4, -22 - m.headR);
            c.quadraticCurveTo(-18, -12, -21, 14);
            c.lineTo(-15, 18);
            c.quadraticCurveTo(-12, -4, -3, -14);
            c.closePath();
            drawInkShape(c, false, "#0f172a", 1.7);
            c.restore();
        }

        // Cauda Icejin / Cauda Demoníaca do Super Janemba / Cauda Saiyajin Oozaru & Clássicos (Goku Jovem, Raditz, Nappa, Vegeta Scouter)
        if (isOozaru) {
            c.beginPath();
            c.moveTo(-m.hipW + 3, 12);
            c.quadraticCurveTo(-m.hipW - 28, 22, -m.hipW - 34, -2);
            c.quadraticCurveTo(-m.hipW - 24, -14, -m.hipW - 18, -6);
            c.quadraticCurveTo(-m.hipW - 18, 10, -m.hipW + 1, 4);
            c.closePath();
            drawInkShape(c, isAfterimage, isGoldenOozaru ? "#eab308" : "#78350f", 2.0);
        } else if (isGokuJovem) {
            c.beginPath();
            c.moveTo(-m.hipW + 2, 10);
            c.quadraticCurveTo(-m.hipW - 16, 15, -m.hipW - 19, 0);
            c.quadraticCurveTo(-m.hipW - 12, 7, -m.hipW + 1, 5);
            c.closePath();
            drawInkShape(c, isAfterimage, "#78350f", 1.7);
        } else if (isCellImperfect) {
            // Cauda bio-orgânica com ferrão do Cell Imperfeito
            c.beginPath();
            c.moveTo(-m.hipW + 2, 10);
            c.quadraticCurveTo(-m.hipW - 18, 18, -m.hipW - 24, 1);
            c.lineTo(-m.hipW - 28, -5);
            c.lineTo(-m.hipW - 19, -2);
            c.quadraticCurveTo(-m.hipW - 13, 10, -m.hipW + 1, 5);
            c.closePath();
            drawInkShape(c, isAfterimage, "#16a34a", 1.8);
        } else if (isAnySSJ4) {
            // Cauda vermelha Saiyajin do Super Saiyajin 4
            const ssj4TailCol = isGogetaSSJ4 ? "#991b1b" : "#dc2626";
            c.beginPath();
            c.moveTo(-m.hipW + 2, 10);
            c.quadraticCurveTo(-m.hipW - 18, 17, -m.hipW - 23, 1);
            c.quadraticCurveTo(-m.hipW - 14, 9, -m.hipW + 1, 5);
            c.closePath();
            drawInkShape(c, isAfterimage, ssj4TailCol, 1.8);
        } else if (isDarkDragon) {
            // Cauda dracônica dos Dragões Malignos
            const dragonTailCol = isNuovaShenron
                ? (isNuovaSolar ? "#facc15" : "#b91c1c")
                : (isEisShenron ? "#38bdf8" : "#cbd5e1");
            c.beginPath();
            c.moveTo(-m.hipW + 2, 10);
            c.quadraticCurveTo(-m.hipW - 20, 19, -m.hipW - 25, 2);
            c.lineTo(-m.hipW - 28, -3);
            c.quadraticCurveTo(-m.hipW - 15, 10, -m.hipW + 1, 5);
            c.closePath();
            drawInkShape(c, isAfterimage, dragonTailCol, 1.8);
        } else if ((raca.estiloCabelo === "freeza" && !isMetalCooler) || isFreezaSuper || estiloVisual === "super_janemba" || estiloVisual === "beerus") {
            const tailCol = isGoldenFreeza
                ? "#facc15"
                : ((estiloVisual === "freeza" || isFreezaSuper || estiloVisual === "super_janemba" || estiloVisual === "beerus") ? skin : giMain);
            c.beginPath();
            c.moveTo(-m.hipW + 2, 10);
            c.quadraticCurveTo(-m.hipW - 18, 18, -m.hipW - 22, 4);
            c.quadraticCurveTo(-m.hipW - 14, 10, -m.hipW + 1, 5);
            c.closePath();
            drawInkShape(c, isAfterimage, tailCol, 1.8);
        }

        if (opts && opts.cabeloLongo) {
            if (isRaditz) {
                // Cabelo longo volumoso e espetado até a cintura (Raditz)
                c.beginPath();
                c.moveTo(-5, -24 - m.headR);
                c.lineTo(-27, -23);
                c.lineTo(-32, -8);
                c.lineTo(-26, -3);
                c.lineTo(-35, 11);
                c.lineTo(-24, 15);
                c.lineTo(-29, 30);
                c.lineTo(-14, 24);
                c.lineTo(-10, 32);
                c.lineTo(-3, 18);
                c.lineTo(-4, -10);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 2.0);
            } else {
                c.beginPath();
                c.moveTo(-6, -24 - m.headR);
                c.lineTo(-24, -22);
                c.lineTo(-28, -4);
                c.lineTo(-32, 16);
                c.lineTo(-20, 12);
                c.lineTo(-23, 24);
                c.lineTo(-12, 16);
                c.lineTo(-8, 22);
                c.lineTo(-4, -10);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 2.0);
            }
        }

        const isTumbling =
            estado === ESTADOS.HITSTUN ||
            estado === ESTADOS.KNOCKBACK ||
            estado === ESTADOS.CAINDO_ARREMESSO ||
            estado === ESTADOS.AGARRADO;

        const legMain = (isVegito || isVegetaGT)
            ? (isAfterimage ? tint : "#1e3a8a")
            : ((isGogeta || isGogetaSSJ4 || isMajuub)
                ? (isAfterimage ? tint : "#f8fafc")
                : (isGokuGT
                    ? (isAfterimage ? tint : "#eab308")
                    : (isNuovaSolar
                        ? (isAfterimage ? tint : "#ca8a04")
                        : (isZamasuFundido ? (isAfterimage ? tint : "#1e293b") : giMain))));
        const bootCol = (isVegito || isZamasuFundido || isVegetaGT)
            ? (isAfterimage ? tint : "#f8fafc")
            : ((isGogeta || isGogetaSSJ4 || isMajuub)
                ? (isAfterimage ? tint : "#111827")
                : (isNuovaSolar ? (isAfterimage ? tint : "#fef08a") : giSec));

        const legY = 12;
        if (estado === ESTADOS.ATACANDO_J && comboPasso === 2) {
            drawInkRect(c, isAfterimage, -m.legW - 3, legY, m.legW, m.legH, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, -m.legW - 4, legY + m.legH - 6, m.legW + 2, 9, 3, bootCol);
            c.save();
            c.translate(4, legY);
            c.rotate(-1.15);
            drawInkRect(c, isAfterimage, -m.legW * 0.45, 0, m.legW + 1, m.legH + 4, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, -m.legW * 0.55, m.legH - 2, m.legW + 3, 10, 3, bootCol);
            c.restore();
        } else if (estado === ESTADOS.ATACANDO_J && comboPasso === 3) {
            drawInkRect(c, isAfterimage, -m.legW - 2, legY, m.legW, m.legH, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, -m.legW - 3, legY + m.legH - 6, m.legW + 2, 9, 3, bootCol);
            c.save();
            c.translate(6, 4);
            c.rotate(-0.85);
            drawInkRect(c, isAfterimage, -4, -2, m.legW + 1, m.legH - 4, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, -5, m.legH - 9, m.legW + 2, 9, 3, bootCol);
            c.restore();
        } else if (isTumbling) {
            c.save();
            c.rotate(0.28);
            drawInkRect(c, isAfterimage, -m.legW - 3, legY, m.legW, m.legH - 1, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, 2, legY - 1, m.legW, m.legH - 2, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, -m.legW - 4, legY + m.legH - 6, m.legW + 2, 8, 3, bootCol);
            drawInkRect(c, isAfterimage, 2, legY + m.legH - 7, m.legW + 2, 8, 3, bootCol);
            c.restore();
        } else {
            drawInkRect(c, isAfterimage, -m.legW - 1, legY, m.legW, m.legH, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, -m.legW - 2, legY + m.legH - 6, m.legW + 2, 9, 3, bootCol);
            drawInkRect(c, isAfterimage, 1, legY - 2, m.legW + 1, m.legH - 2, 4, legMain, celShadow);
            drawInkRect(c, isAfterimage, 2, legY + m.legH - 9, m.legW + 3, 9, 3, bootCol);
        }

        // Torso com silhueta diferenciada
        const halfTW = m.torsoW * 0.5;
        const torsoTop = -14;
        const isKame100 = estiloVisual === "mestre_kame" && silhueta === "gigante";
        const isSuperBuuBase = estiloVisual === "super_buu" && !isBuuColeteFusao && !isBuuGiGohan;
        const torsoBaseFill = (isOozaru || isGokuUI || isGogeta || isMajuub || isSuperAndroide13 || estiloVisual === "buu_gordo" || estiloVisual === "kid_buu" || isSuperBuuBase || isKame100 || estiloVisual === "beerus" || isToppoGoD)
            ? (isOozaru ? (isGoldenOozaru ? "#facc15" : "#78350f") : (isMajuub ? "#f8fafc" : skin))
            : (isAnySSJ4
                ? (isAfterimage ? tint : (isGogetaSSJ4 ? "#991b1b" : (isVegetaGTSSJ4 ? "#b91c1c" : "#dc2626")))
                : (isNuovaSolar
                    ? (isAfterimage ? tint : "#facc15")
                    : (isGoldenFreeza
                        ? (isAfterimage ? tint : "#facc15")
                        : (isVegito
                            ? (isAfterimage ? tint : "#1e3a8a")
                            : (isZamasuFundido
                                ? (isAfterimage ? tint : "#1e293b")
                                : (isBuuGiGohan ? "#f97316" : (isBuuColeteFusao ? skin : giMain)))))));

        if (m.roundBelly) {
            // Silhueta larga e arredondada (Buu Gordo / Majin Duu)
            c.beginPath();
            c.moveTo(-halfTW * 0.72, torsoTop);
            c.lineTo(halfTW * 0.72, torsoTop);
            c.quadraticCurveTo(halfTW * 1.15, 0, halfTW * 0.92, torsoTop + m.torsoH);
            c.lineTo(-halfTW * 0.92, torsoTop + m.torsoH);
            c.quadraticCurveTo(-halfTW * 1.15, 0, -halfTW * 0.72, torsoTop);
            c.closePath();
            drawInkShape(c, isAfterimage, torsoBaseFill, 2.1);

            if (!isAfterimage) {
                c.save();
                c.clip();
                c.fillStyle = celShadow;
                c.fillRect(-halfTW * 1.2, torsoTop, halfTW * 0.72, m.torsoH);
                c.fillStyle = celLight;
                c.fillRect(halfTW * 0.38, torsoTop, halfTW * 0.75, m.torsoH * 0.55);
                if (estiloVisual === "buu_gordo") {
                    // Colete preto aberto sobre o tronco
                    c.fillStyle = giMain;
                    c.fillRect(-halfTW * 1.1, torsoTop, halfTW * 0.75, m.torsoH * 0.75);
                    c.fillRect(halfTW * 0.35, torsoTop, halfTW * 0.75, m.torsoH * 0.75);
                }
                c.restore();
            }
        } else {
            // Torso atlético/esbelto/gigante em trapézio suave cel-shaded
            const shW = m.shoulderW;
            const hpW = m.hipW;
            c.beginPath();
            c.moveTo(-shW, torsoTop + 3);
            c.quadraticCurveTo(0, torsoTop - 2, shW, torsoTop + 3);
            c.lineTo(hpW, torsoTop + m.torsoH - 2);
            c.quadraticCurveTo(0, torsoTop + m.torsoH + 2, -hpW, torsoTop + m.torsoH - 2);
            c.closePath();
            drawInkShape(c, isAfterimage, torsoBaseFill, 2.0);

            if (!isAfterimage) {
                c.save();
                c.clip();
                c.fillStyle = celShadow;
                c.fillRect(-shW - 2, torsoTop - 2, shW * 0.75, m.torsoH + 6);
                c.fillStyle = celLight;
                c.fillRect(shW * 0.44, torsoTop - 2, shW * 0.62, m.torsoH * 0.78);
                if (silhueta === "musculoso" || silhueta === "gigante") {
                    c.strokeStyle = "rgba(15, 23, 42, 0.28)";
                    c.lineWidth = 1.2;
                    c.beginPath();
                    c.moveTo(-shW * 0.48, torsoTop + 10);
                    c.lineTo(0, torsoTop + 12);
                    c.lineTo(shW * 0.48, torsoTop + 10);
                    c.moveTo(0, torsoTop + 12);
                    c.lineTo(0, torsoTop + m.torsoH - 9);
                    c.stroke();
                }
                // Detalhe de gola / armadura por linhagem e absorções do Super Buu
                if (isOozaru) {
                    if (isGoldenOozaru) {
                        // Armadura Tsufurujin preta/dourada com detalhes vermelhos sobre pelo dourado
                        c.fillStyle = "#18181b";
                        c.fillRect(-shW, torsoTop, shW * 2, m.torsoH * 0.72);
                        c.fillStyle = "#eab308";
                        c.fillRect(-shW, torsoTop, shW * 2, 11);
                        c.fillStyle = "#dc2626";
                        c.fillRect(-5, torsoTop + 12, 10, 8);
                        c.strokeStyle = ANIME_INK;
                        c.lineWidth = 1.6;
                        c.strokeRect(-shW, torsoTop, shW * 2, 11);
                    } else {
                        // Armadura Saiyajin azul e branca sobre pelo marrom do Oozaru
                        c.fillStyle = "#1e3a8a";
                        c.fillRect(-shW, torsoTop, shW * 2, m.torsoH * 0.72);
                        c.fillStyle = "#f8fafc";
                        c.fillRect(-shW, torsoTop, shW * 2, 12);
                        c.fillStyle = "#eab308";
                        c.fillRect(-shW * 0.85, torsoTop + 12, shW * 1.7, 4);
                        c.strokeStyle = ANIME_INK;
                        c.lineWidth = 1.6;
                        c.strokeRect(-shW, torsoTop, shW * 2, 12);
                    }
                } else if (isBuuColeteFusao) {
                    // Colete preto e amarelo Metamoran (Buutenks)
                    c.fillStyle = "#18181b";
                    c.fillRect(-shW, torsoTop, shW * 0.72, m.torsoH * 0.88);
                    c.fillRect(shW * 0.28, torsoTop, shW * 0.72, m.torsoH * 0.88);
                    c.fillStyle = "#facc15";
                    c.fillRect(-shW, torsoTop, shW * 0.72, 6);
                    c.fillRect(shW * 0.28, torsoTop, shW * 0.72, 6);
                } else if (isBuuGiGohan) {
                    // Camiseta azul por baixo do Gi laranja do Gohan (Buuhan)
                    c.fillStyle = "#1d4ed8";
                    c.fillRect(-7, torsoTop, 14, 11);
                } else if (estiloVisual === "whis") {
                    // Túnica bordô/preta de Whis com painel preto central e símbolo ciano/branco
                    c.fillStyle = "#111827";
                    c.fillRect(-shW * 0.55, torsoTop, shW * 1.1, m.torsoH);
                    c.fillStyle = "#38bdf8";
                    c.beginPath();
                    c.moveTo(0, torsoTop + 5);
                    c.lineTo(5.5, torsoTop + 11.5);
                    c.lineTo(0, torsoTop + 18);
                    c.lineTo(-5.5, torsoTop + 11.5);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = "#f8fafc";
                    c.lineWidth = 1.2;
                    c.stroke();
                } else if (estiloVisual === "vados") {
                    // Vestido verde/bordô de Vados com painel preto e emblema ciano
                    c.fillStyle = "#7f1d1d";
                    c.fillRect(-shW, torsoTop, shW * 0.45, m.torsoH);
                    c.fillRect(shW * 0.55, torsoTop, shW * 0.45, m.torsoH);
                    c.fillStyle = "#111827";
                    c.fillRect(-shW * 0.45, torsoTop, shW * 0.90, m.torsoH);
                    c.fillStyle = "#22d3ee";
                    c.beginPath();
                    c.arc(0, torsoTop + 11, 3.8, 0, Math.PI * 2);
                    c.fill();
                } else if (estiloVisual === "baby_vegeta") {
                    // Armadura Tsufurujin preta/dourada com linhas vermelhas
                    c.fillStyle = "#eab308";
                    c.fillRect(-shW, torsoTop, shW * 2, 11);
                    c.fillStyle = "#dc2626";
                    c.fillRect(-4, torsoTop + 12, 8, 9);
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.4;
                    c.strokeRect(-shW, torsoTop, shW * 2, 11);
                } else if (estiloVisual === "hatchiyack") {
                    // Armadura vermelha/verde de Hatchiyack com gema cristalina verde no peito
                    c.fillStyle = "#14532d";
                    c.fillRect(-shW * 0.65, torsoTop, shW * 1.3, 12);
                    c.fillStyle = "#22c55e";
                    c.beginPath();
                    c.moveTo(0, torsoTop + 5);
                    c.lineTo(6, torsoTop + 12);
                    c.lineTo(0, torsoTop + 19);
                    c.lineTo(-6, torsoTop + 12);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = "#bbf7d0";
                    c.lineWidth = 1.4;
                    c.stroke();
                } else if (isVegetaSuper) {
                    // Vegeta (Saga Super): armadura cinza/azul Whis com placa peitoral cinza-claro e símbolo Whis
                    c.fillStyle = "#334155";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH);
                    c.fillStyle = "#cbd5e1";
                    c.fillRect(-shW * 0.92, torsoTop + 2, shW * 1.84, 15);
                    c.fillStyle = "#94a3b8";
                    c.fillRect(-shW * 0.92, torsoTop + 12, shW * 1.84, 5);
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.5;
                    c.strokeRect(-shW * 0.92, torsoTop + 2, shW * 1.84, 15);
                    // Alças e símbolo Whis ciano
                    c.fillStyle = "#475569";
                    c.fillRect(-shW * 0.68, torsoTop, 4, 6);
                    c.fillRect(shW * 0.68 - 4, torsoTop, 4, 6);
                    c.strokeStyle = "#38bdf8";
                    c.lineWidth = 1.4;
                    c.beginPath();
                    c.arc(-shW * 0.35, torsoTop + 9, 2.5, 0, Math.PI * 2);
                    c.stroke();
                } else if (estiloVisual === "capitao_ginyu" || estiloVisual === "recoome" || estiloVisual === "burter" || estiloVisual === "jeice" || estiloVisual === "guldo") {
                    // Armadura de batalha do Esquadrão Ginyu (ombreiras brancas, peitoral escuro e emblema)
                    c.fillStyle = "#1e293b";
                    c.fillRect(-shW, torsoTop + 5, shW * 2, m.torsoH - 9);
                    c.fillStyle = "#f8fafc";
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.6;
                    c.fillRect(-shW - 3, torsoTop - 1, 9, 8);
                    c.strokeRect(-shW - 3, torsoTop - 1, 9, 8);
                    c.fillRect(shW - 6, torsoTop - 1, 9, 8);
                    c.strokeRect(shW - 6, torsoTop - 1, 9, 8);
                    c.fillRect(-shW * 0.72, torsoTop + 3, shW * 1.44, 9);
                    c.strokeRect(-shW * 0.72, torsoTop + 3, shW * 1.44, 9);
                    // Emblema peitoral do Esquadrão Ginyu
                    c.fillStyle = "#e2e8f0";
                    c.beginPath();
                    c.arc(-shW * 0.34, torsoTop + 13, 3.2, 0, Math.PI * 2);
                    c.fill();
                    c.strokeStyle = "#a855f7";
                    c.lineWidth = 1.2;
                    c.stroke();
                    if (estiloVisual === "capitao_ginyu") {
                        c.strokeStyle = "rgba(255, 255, 255, 0.35)";
                        c.lineWidth = 1.2;
                        c.beginPath();
                        c.moveTo(-4, torsoTop + 15); c.lineTo(4, torsoTop + 15);
                        c.stroke();
                    }
                } else if (estiloVisual === "androide_20") {
                    // Colete laranja e gola escura do Dr. Gero
                    c.fillStyle = "#0f172a";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH - 6);
                    c.fillStyle = "#ea580c";
                    c.fillRect(-shW * 0.78, torsoTop + 2, shW * 1.56, m.torsoH - 9);
                    c.fillStyle = "#111827";
                    c.fillRect(-3, torsoTop + 2, 6, m.torsoH - 10);
                } else if (estiloVisual === "androide_19") {
                    // Traje preto/dourado com faixa vermelha do Androide 19
                    c.fillStyle = "#111827";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH - 5);
                    c.fillStyle = "#facc15";
                    c.fillRect(-shW, torsoTop, shW * 2, 5);
                    c.fillStyle = "#dc2626";
                    c.fillRect(-hpW, torsoTop + m.torsoH - 9, hpW * 2, 6);
                } else if (estiloVisual === "yakon") {
                    // Torso monstruoso verde-musgo com cristas dorsais e placa peitoral escura
                    c.fillStyle = "#3f6212";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH - 4);
                    c.fillStyle = "#1a2e05";
                    c.beginPath();
                    c.moveTo(-shW * 0.75, torsoTop + 4);
                    c.lineTo(0, torsoTop + 15);
                    c.lineTo(shW * 0.75, torsoTop + 4);
                    c.lineTo(0, torsoTop + 8);
                    c.closePath();
                    c.fill();
                    c.fillStyle = "#a3e635";
                    c.beginPath();
                    c.moveTo(-shW - 2, torsoTop + 2);
                    c.lineTo(-shW - 10, torsoTop - 8);
                    c.lineTo(-shW + 2, torsoTop + 6);
                    c.closePath();
                    c.fill();
                } else if (isAnySSJ4) {
                    // SSJ4: faixa de pele nua central sobre pelagem vermelha + colete Metamoru para Gogeta SSJ4
                    c.fillStyle = skin;
                    c.beginPath();
                    c.moveTo(-6, torsoTop);
                    c.lineTo(6, torsoTop);
                    c.lineTo(2.6, torsoTop + m.torsoH - 5);
                    c.lineTo(-2.6, torsoTop + m.torsoH - 5);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = "rgba(15, 23, 42, 0.42)";
                    c.lineWidth = 1.2;
                    c.beginPath();
                    c.moveTo(-shW * 0.52, torsoTop + 8); c.lineTo(0, torsoTop + 10); c.lineTo(shW * 0.52, torsoTop + 8);
                    c.stroke();
                    if (isGogetaSSJ4) {
                        c.fillStyle = "#111827";
                        c.fillRect(-shW, torsoTop, shW * 0.65, m.torsoH - 6);
                        c.fillRect(shW * 0.35, torsoTop, shW * 0.65, m.torsoH - 6);
                        c.fillStyle = "#f97316";
                        c.fillRect(-shW, torsoTop, shW * 0.65, 6);
                        c.fillRect(shW * 0.35, torsoTop, shW * 0.65, 6);
                    }
                } else if (isVegetaGT) {
                    // Vegeta (GT Base): colete/regata escuro de couro
                    c.fillStyle = "#0f172a";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH - 4);
                    c.fillStyle = "#dc2626";
                    c.fillRect(-shW * 0.72, torsoTop, 4, 9);
                    c.fillRect(shW * 0.72 - 4, torsoTop, 4, 9);
                    c.fillStyle = "#475569";
                    c.fillRect(-4, torsoTop + 4, 8, m.torsoH - 12);
                } else if (isGokuGT) {
                    // Goku (GT Base): gi azul com gola branca
                    c.fillStyle = "#f8fafc";
                    c.fillRect(-7, torsoTop, 14, 7);
                    c.strokeStyle = "rgba(15, 23, 42, 0.42)";
                    c.lineWidth = 1.2;
                    c.beginPath();
                    c.moveTo(-shW * 0.45, torsoTop + 9); c.lineTo(0, torsoTop + 15); c.lineTo(shW * 0.45, torsoTop + 9);
                    c.stroke();
                } else if (isMajuub) {
                    // Majuub: colete Majin preto e dourado aberto sobre o peito branco
                    c.fillStyle = "#111827";
                    c.fillRect(-shW, torsoTop, shW * 0.65, m.torsoH - 6);
                    c.fillRect(shW * 0.35, torsoTop, shW * 0.65, m.torsoH - 6);
                    c.fillStyle = "#facc15";
                    c.fillRect(-shW, torsoTop, shW * 0.65, 5);
                    c.fillRect(shW * 0.35, torsoTop, shW * 0.65, 5);
                } else if (isSuper17) {
                    // Super 17: camisa preta sem mangas com placas metálicas e lenço laranja
                    c.fillStyle = "#111827";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH - 4);
                    c.strokeStyle = "#475569";
                    c.lineWidth = 1.3;
                    c.strokeRect(-shW * 0.78, torsoTop + 4, shW * 1.56, 12);
                    c.fillStyle = "#f97316";
                    c.beginPath();
                    c.moveTo(-9, torsoTop);
                    c.lineTo(9, torsoTop);
                    c.lineTo(3, torsoTop + 10);
                    c.lineTo(-12, torsoTop + 8);
                    c.closePath();
                    c.fill();
                } else if (isOmegaShenron) {
                    // Syn / Omega Shenron: armadura dorsal branca/cinza + 7 Esferas Negras no peito em Omega Shenron
                    c.strokeStyle = "#1e293b";
                    c.lineWidth = 1.4;
                    c.beginPath();
                    c.moveTo(-shW * 0.68, torsoTop + 8); c.lineTo(0, torsoTop + 11); c.lineTo(shW * 0.68, torsoTop + 8);
                    c.stroke();
                    if (isOmegaTransformed) {
                        const ballCoords = [
                            [-5.5, torsoTop + 7], [5.5, torsoTop + 7],
                            [-7.2, torsoTop + 14.5], [0, torsoTop + 14.5], [7.2, torsoTop + 14.5],
                            [-4.5, torsoTop + 21.5], [4.5, torsoTop + 21.5]
                        ];
                        for (const [bx, by] of ballCoords) {
                            c.fillStyle = "#0f172a";
                            c.beginPath();
                            c.arc(bx, by, 2.35, 0, Math.PI * 2);
                            c.fill();
                            c.strokeStyle = "#ef4444";
                            c.lineWidth = 0.9;
                            c.stroke();
                            c.fillStyle = "#fca5a5";
                            c.beginPath();
                            c.arc(bx - 0.6, by - 0.6, 0.7, 0, Math.PI * 2);
                            c.fill();
                        }
                    }
                } else if (isNuovaShenron || isEisShenron) {
                    // Nuova (vermelho/dourado -> ouro solar) & Eis Shenron (azul-gelo/prata)
                    const dragonRidgeCol = isNuovaShenron ? (isNuovaSolar ? "#fef08a" : "#facc15") : "#e2e8f0";
                    c.fillStyle = dragonRidgeCol;
                    c.fillRect(-shW * 0.84, torsoTop + 2, shW * 1.68, 8);
                    c.fillRect(-3.5, torsoTop + 9, 7, m.torsoH - 15);
                } else if (isBardock || isTurles) {
                    // Armadura Saiyajin clássica (verde-escura/preta para Bardock, cinza/roxa para Turles)
                    c.fillStyle = isBardock ? "#14532d" : "#374151";
                    c.fillRect(-shW, torsoTop, shW * 2, 14);
                    c.fillStyle = isBardock ? "#0f172a" : "#7e22ce";
                    c.fillRect(-shW * 0.72, torsoTop + 14, shW * 1.44, 6);
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.5;
                    c.strokeRect(-shW, torsoTop, shW * 2, 14);
                    if (isBardock) {
                        c.fillStyle = "#dc2626";
                        c.fillRect(-shW * 0.55, torsoTop + 20, shW * 1.1, 4);
                    }
                } else if (isMetalCooler) {
                    // Corpo cromado prateado com reflexos metálicos e núcleo azul-ciano
                    c.fillStyle = "rgba(255, 255, 255, 0.45)";
                    c.beginPath();
                    c.moveTo(-shW * 0.35, torsoTop + 2);
                    c.lineTo(shW * 0.25, torsoTop + 2);
                    c.lineTo(-shW * 0.15, torsoTop + m.torsoH - 3);
                    c.lineTo(-shW * 0.65, torsoTop + m.torsoH - 3);
                    c.closePath();
                    c.fill();
                    c.fillStyle = "#38bdf8";
                    c.beginPath();
                    c.arc(0, torsoTop + 10, 3.2, 0, Math.PI * 2);
                    c.fill();
                } else if (isAndroide13) {
                    if (isSuperAndroide13) {
                        c.strokeStyle = "rgba(15, 23, 42, 0.55)";
                        c.lineWidth = 1.6;
                        c.beginPath();
                        c.moveTo(-shW * 0.7, torsoTop + 9);
                        c.lineTo(0, torsoTop + 13);
                        c.lineTo(shW * 0.7, torsoTop + 9);
                        c.stroke();
                    } else {
                        c.fillStyle = "#f8fafc";
                        c.fillRect(-5, torsoTop + 1, 10, m.torsoH - 3);
                        c.fillStyle = "#1d4ed8";
                        c.fillRect(-shW, torsoTop, shW - 4, m.torsoH - 2);
                        c.fillRect(4, torsoTop, shW - 4, m.torsoH - 2);
                    }
                } else if (isAndroide14) {
                    c.fillStyle = "#dc2626";
                    c.fillRect(-shW * 0.78, torsoTop + 2, shW * 1.56, 7);
                    c.fillStyle = "#0f172a";
                    c.fillRect(-4, torsoTop + 9, 8, m.torsoH - 11);
                } else if (isAndroide15) {
                    c.fillStyle = "#a855f7";
                    c.fillRect(-4.5, torsoTop + 1, 9, 5);
                    c.fillStyle = "#1e293b";
                    c.fillRect(-3.5, torsoTop + 6, 7, m.torsoH - 9);
                } else if (isBojack) {
                    if (isBojackFP) {
                        c.fillStyle = skin;
                        c.fillRect(-6, torsoTop + 1, 12, m.torsoH - 3);
                    }
                    c.fillStyle = "#f59e0b";
                    c.fillRect(-shW * 0.85, torsoTop + 2, shW * 1.7, 4.5);
                } else if (isTapion) {
                    // Cachecol vermelho de Tapion + detalhe da ocarina dourada no peito
                    c.fillStyle = "#dc2626";
                    c.fillRect(-shW * 0.9, torsoTop - 1, shW * 1.8, 7.5);
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.4;
                    c.strokeRect(-shW * 0.9, torsoTop - 1, shW * 1.8, 7.5);
                    c.fillStyle = "#facc15";
                    c.beginPath();
                    c.arc(2.5, torsoTop + 13, 2.8, 0, Math.PI * 2);
                    c.fill();
                } else if (estiloVisual === "evil_buu") {
                    // Colete preto aberto e cinturão Majin de Evil Buu
                    c.fillStyle = "#18181b";
                    c.fillRect(-shW, torsoTop, 7, m.torsoH - 5);
                    c.fillRect(shW - 7, torsoTop, 7, m.torsoH - 5);
                    c.fillStyle = "#facc15";
                    c.fillRect(-3.5, torsoTop + 1, 7, 4);
                } else if (isVegetaStyle || isRaditz || isNappa || estiloVisual === "lord_slug" || estiloVisual === "androide_16" || estiloVisual === "cooler" || estiloVisual === "rei_cold" || estiloVisual === "super_janemba") {
                    c.fillStyle = giSec;
                    c.fillRect(-shW, torsoTop, shW * 2, 13);
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.6;
                    c.strokeRect(-shW, torsoTop, shW * 2, 13);
                    if (isRaditz || isNappa) {
                        c.fillStyle = isRaditz ? "#92400e" : "#f59e0b";
                        c.fillRect(-shW * 0.72, torsoTop + 14, shW * 1.44, 6);
                        c.strokeRect(-shW * 0.72, torsoTop + 14, shW * 1.44, 6);
                    }
                } else if (isKame100) {
                    // Definição muscular no peitoral (Mestre Kame 100%)
                    c.strokeStyle = "rgba(15, 23, 42, 0.55)";
                    c.lineWidth = 1.5;
                    c.beginPath();
                    c.moveTo(-shW * 0.55, torsoTop + 9); c.lineTo(0, torsoTop + 11); c.lineTo(shW * 0.55, torsoTop + 9);
                    c.moveTo(0, torsoTop + 11); c.lineTo(0, torsoTop + m.torsoH - 8);
                    c.stroke();
                } else if (isToppoGoD) {
                    // Toppo (Deus da Destruição): tronco exposto com símbolo roxo da Destruição no peito
                    c.strokeStyle = "rgba(15, 23, 42, 0.55)";
                    c.lineWidth = 1.5;
                    c.beginPath();
                    c.moveTo(-shW * 0.6, torsoTop + 9); c.lineTo(0, torsoTop + 11); c.lineTo(shW * 0.6, torsoTop + 9);
                    c.stroke();
                    c.strokeStyle = "#c084fc";
                    c.fillStyle = "#581c87";
                    c.lineWidth = 1.8;
                    c.beginPath();
                    c.moveTo(0, torsoTop + 7);
                    c.lineTo(6.5, torsoTop + 13.5);
                    c.lineTo(0, torsoTop + 20);
                    c.lineTo(-6.5, torsoTop + 13.5);
                    c.closePath();
                    c.fill();
                    c.stroke();
                    c.fillStyle = "#f0abfc";
                    c.beginPath();
                    c.arc(0, torsoTop + 13.5, 2.2, 0, Math.PI * 2);
                    c.fill();
                } else if (estiloVisual === "toppo") {
                    // Toppo (Tropa do Orgulho): detalhe preto em V e gola branca
                    c.fillStyle = "#111827";
                    c.beginPath();
                    c.moveTo(-shW, torsoTop);
                    c.lineTo(shW, torsoTop);
                    c.lineTo(0, torsoTop + 18);
                    c.closePath();
                    c.fill();
                    c.fillStyle = "#f8fafc";
                    c.fillRect(-7, torsoTop, 14, 5);
                } else if (isJiren) {
                    // Jiren (Tropa do Orgulho): uniforme vermelho/preto com V central negro, gola e definição muscular
                    c.fillStyle = "#dc2626";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH);
                    c.fillStyle = "#111827";
                    c.beginPath();
                    c.moveTo(-shW * 0.85, torsoTop + 2);
                    c.lineTo(shW * 0.85, torsoTop + 2);
                    c.lineTo(hpW * 0.58, torsoTop + m.torsoH);
                    c.lineTo(-hpW * 0.58, torsoTop + m.torsoH);
                    c.closePath();
                    c.fill();
                    c.fillStyle = "#f8fafc";
                    c.fillRect(-6, torsoTop, 12, 3.5);
                    // Definição muscular / fissuras de poder em FULL POWER
                    c.strokeStyle = isJirenFullPower ? "rgba(254, 240, 138, 0.72)" : "rgba(15, 23, 42, 0.45)";
                    c.lineWidth = isJirenFullPower ? 1.6 : 1.3;
                    c.beginPath();
                    c.moveTo(-shW * 0.55, torsoTop + 9);
                    c.lineTo(0, torsoTop + 11.5);
                    c.lineTo(shW * 0.55, torsoTop + 9);
                    c.stroke();
                } else if (estiloVisual === "beerus") {
                    // Colar egípcio de Deus da Destruição (azul, dourado e ciano)
                    c.fillStyle = "#1e3a8a";
                    c.beginPath();
                    c.moveTo(-shW, torsoTop);
                    c.lineTo(shW, torsoTop);
                    c.lineTo(shW * 0.72, torsoTop + 13);
                    c.lineTo(-shW * 0.72, torsoTop + 13);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = "#eab308";
                    c.lineWidth = 2.0;
                    c.stroke();
                    c.fillStyle = "#38bdf8";
                    c.fillRect(-4, torsoTop + 5, 8, 4);
                } else if (isVegito) {
                    // Vegito: gi azul escuro (#1e3a8a) sobre camiseta laranja (#f97316) em decote V
                    c.fillStyle = "#f97316";
                    c.beginPath();
                    c.moveTo(-8, torsoTop);
                    c.lineTo(8, torsoTop);
                    c.lineTo(0, torsoTop + 13);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.3;
                    c.stroke();
                    c.strokeStyle = "rgba(15, 23, 42, 0.55)";
                    c.lineWidth = 1.2;
                    c.beginPath();
                    c.moveTo(-shW * 0.55, torsoTop + 6);
                    c.lineTo(hpW * 0.25, torsoTop + m.torsoH - 7);
                    c.stroke();
                } else if (isGogeta) {
                    // Gogeta: colete Metamoru preto (#111827) com ombreiras/gola amarelo-laranja (#f59e0b) sobre peito exposto
                    c.fillStyle = "#111827";
                    c.beginPath();
                    c.moveTo(-shW, torsoTop);
                    c.lineTo(-4, torsoTop);
                    c.lineTo(-2.5, torsoTop + m.torsoH - 6);
                    c.lineTo(-hpW, torsoTop + m.torsoH - 6);
                    c.closePath();
                    c.fill();
                    c.beginPath();
                    c.moveTo(shW, torsoTop);
                    c.lineTo(4, torsoTop);
                    c.lineTo(2.5, torsoTop + m.torsoH - 6);
                    c.lineTo(hpW, torsoTop + m.torsoH - 6);
                    c.closePath();
                    c.fill();
                    c.fillStyle = "#f59e0b";
                    c.fillRect(-shW, torsoTop, shW * 0.72, 6);
                    c.fillRect(shW * 0.28, torsoTop, shW * 0.72, 6);
                    c.fillRect(-5.5, torsoTop + 5, 3, m.torsoH - 12);
                    c.fillRect(2.5, torsoTop + 5, 3, m.torsoH - 12);
                } else if (isZamasuFundido) {
                    // Zamasu Fundido: traje Kaioshin escuro/vermelho com gola alta e painel carmesim
                    c.fillStyle = "#991b1b";
                    c.fillRect(-shW * 0.80, torsoTop, shW * 1.60, 7);
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.4;
                    c.strokeRect(-shW * 0.80, torsoTop, shW * 1.60, 7);
                    c.fillStyle = "#b91c1c";
                    c.fillRect(-4.5, torsoTop + 7, 9, m.torsoH - 13);
                    if (isZamasuCorrompido) {
                        c.fillStyle = "rgba(126, 34, 206, 0.52)";
                        c.fillRect(2, torsoTop + 2, shW - 2, m.torsoH - 8);
                    }
                } else if (estiloVisual === "shin" || estiloVisual === "kibito" || estiloVisual === "zamasu") {
                    // Túnica de Kaiohshin / Aprendiz Kai com gola alta e faixas
                    c.fillStyle = giSec;
                    c.fillRect(-shW * 0.78, torsoTop, shW * 1.56, 7);
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.4;
                    c.strokeRect(-shW * 0.78, torsoTop, shW * 1.56, 7);
                    if (estiloVisual === "zamasu") {
                        c.fillStyle = "#991b1b";
                        c.fillRect(-3.5, torsoTop + 7, 7, m.torsoH - 14);
                    } else {
                        c.fillStyle = "#0f172a";
                        c.fillRect(-4, torsoTop + 7, 8, 9);
                    }
                } else if (estiloVisual === "tenshinhan") {
                    // Túnica de um ombro só + faixa diagonal vermelha
                    c.fillStyle = skin;
                    c.fillRect(2, torsoTop, shW, 10);
                    c.fillStyle = giSec;
                    c.beginPath();
                    c.moveTo(-shW, torsoTop + 2);
                    c.lineTo(hpW, torsoTop + m.torsoH - 6);
                    c.lineTo(hpW - 5, torsoTop + m.torsoH - 2);
                    c.lineTo(-shW, torsoTop + 7);
                    c.closePath();
                    c.fill();
                } else if (estiloVisual === "freeza" || isFreezaSuper) {
                    // Gema bio-orgânica roxa no peito do Freeza (com brilho metálico em Golden Freeza)
                    if (isGoldenFreeza) {
                        c.fillStyle = "rgba(254, 249, 195, 0.55)";
                        c.fillRect(shW * 0.18, torsoTop + 2, shW * 0.48, m.torsoH - 6);
                        c.fillStyle = "#7e22ce";
                        c.fillRect(-shW, torsoTop + 1, shW * 0.48, 8);
                        c.fillRect(shW * 0.52, torsoTop + 1, shW * 0.48, 8);
                    }
                    c.fillStyle = isGoldenFreeza ? "#7e22ce" : giSec;
                    c.beginPath();
                    c.ellipse(0, torsoTop + 10, 6.5, 5, 0, 0, Math.PI * 2);
                    c.fill();
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.4;
                    c.stroke();
                } else if (isCell) {
                    // Carapaça de Cell: manchas bio-escuras verdes + peitoral negro com gema esmeralda
                    c.fillStyle = "#18181b";
                    c.fillRect(-shW, torsoTop, shW * 2, 12);
                    c.fillRect(-shW * 0.42, torsoTop + 11, shW * 0.84, m.torsoH - 17);
                    c.fillStyle = "#14532d";
                    c.beginPath();
                    c.arc(-shW * 0.62, torsoTop + 18, 2.6, 0, Math.PI * 2);
                    c.arc(shW * 0.62, torsoTop + 16, 2.4, 0, Math.PI * 2);
                    c.arc(shW * 0.56, torsoTop + 25, 2.1, 0, Math.PI * 2);
                    c.fill();
                    c.fillStyle = isCellPerfect ? "#34d399" : "#f59e0b";
                    c.beginPath();
                    c.arc(0, torsoTop + 6, 3.2, 0, Math.PI * 2);
                    c.fill();
                } else if (isGokuSuper) {
                    // Goku (Saga Super): camiseta azul sob o gi laranja com selo circular branco/azul
                    c.fillStyle = "#1d4ed8";
                    c.fillRect(-7, torsoTop, 14, 9);
                    c.fillStyle = "#f8fafc";
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.1;
                    c.beginPath();
                    c.arc(-shW * 0.35, torsoTop + 12, 4.0, 0, Math.PI * 2);
                    c.fill();
                    c.stroke();
                    c.strokeStyle = "#1e3a8a";
                    c.lineWidth = 1.2;
                    c.beginPath();
                    c.arc(-shW * 0.35, torsoTop + 12, 1.8, 0, Math.PI * 1.5);
                    c.stroke();
                } else if (isGokuUI) {
                    // Goku (Instinto Superior): tronco nu musculoso com retalhos da camisa azul rasgada na cintura/ombros
                    c.strokeStyle = "rgba(15, 23, 42, 0.48)";
                    c.lineWidth = 1.4;
                    c.beginPath();
                    c.moveTo(-shW * 0.56, torsoTop + 9); c.lineTo(0, torsoTop + 11); c.lineTo(shW * 0.56, torsoTop + 9);
                    c.moveTo(0, torsoTop + 11); c.lineTo(0, torsoTop + m.torsoH - 9);
                    c.stroke();
                    // Retalhos rasgados azul-marinho nos ombros e cintura
                    c.fillStyle = "#1e3a8a";
                    c.beginPath();
                    c.moveTo(-shW, torsoTop + 1);
                    c.lineTo(-shW * 0.55, torsoTop + 2);
                    c.lineTo(-shW * 0.78, torsoTop + 9);
                    c.closePath();
                    c.fill();
                    c.beginPath();
                    c.moveTo(-hpW, torsoTop + m.torsoH - 11);
                    c.lineTo(-hpW * 0.35, torsoTop + m.torsoH - 7);
                    c.lineTo(hpW * 0.45, torsoTop + m.torsoH - 10);
                    c.lineTo(hpW, torsoTop + m.torsoH - 6);
                    c.lineTo(hpW, torsoTop + m.torsoH);
                    c.lineTo(-hpW, torsoTop + m.torsoH);
                    c.closePath();
                    c.fill();
                } else if (isGokuBlack) {
                    // Goku Black: traje cinza-escuro com gola alta preta e dobras diagonais
                    c.fillStyle = "#1f2937";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH);
                    c.fillStyle = "#0f172a";
                    c.fillRect(-6, torsoTop, 12, 9);
                    c.strokeStyle = "#475569";
                    c.lineWidth = 1.4;
                    c.beginPath();
                    c.moveTo(-shW * 0.55, torsoTop + 4);
                    c.lineTo(hpW * 0.35, torsoTop + m.torsoH - 8);
                    c.stroke();
                } else if (isGohanBeast) {
                    // Gohan Beast: gi roxo com decote V escuro e detalhes vermelhos
                    c.fillStyle = "#4c1d95";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH);
                    c.fillStyle = "#1e1b4b";
                    c.beginPath();
                    c.moveTo(-7, torsoTop);
                    c.lineTo(7, torsoTop);
                    c.lineTo(0, torsoTop + 11);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = isGohanBeastFuria ? "rgba(244, 63, 94, 0.72)" : "rgba(15, 23, 42, 0.45)";
                    c.lineWidth = 1.3;
                    c.beginPath();
                    c.moveTo(-shW * 0.45, torsoTop + 12);
                    c.lineTo(-2, torsoTop + 20);
                    c.moveTo(shW * 0.42, torsoTop + 11);
                    c.lineTo(2, torsoTop + 18);
                    c.stroke();
                } else if (isGokuMeio) {
                    // Goku (Z - Meio): camiseta azul por baixo do gi laranja + emblema circular branco no peito
                    c.fillStyle = "#1d4ed8";
                    c.fillRect(-7, torsoTop, 14, 9);
                    c.fillStyle = "#f8fafc";
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.1;
                    c.beginPath();
                    c.arc(-shW * 0.36, torsoTop + 12, 4.3, 0, Math.PI * 2);
                    c.fill();
                    c.stroke();
                    c.fillStyle = "#111827";
                    c.fillRect(-shW * 0.36 - 1.5, torsoTop + 10.6, 3, 2.8);
                } else if (isGohanJovem) {
                    // Gohan (Z - Jovem): gi roxo estilo Piccolo (com colarinho branco na base)
                    c.fillStyle = isGohanJovemBase ? "#f8fafc" : "#4c1d95";
                    c.fillRect(-7, torsoTop, 14, 8);
                } else if (isGohanAdulto) {
                    // Gohan (Z - Adulto): traje roxo com decote V escuro e dobras cel-shaded
                    c.fillStyle = "#1e1b4b";
                    c.beginPath();
                    c.moveTo(-7, torsoTop);
                    c.lineTo(7, torsoTop);
                    c.lineTo(0, torsoTop + 10);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = "rgba(15, 23, 42, 0.45)";
                    c.lineWidth = 1.2;
                    c.beginPath();
                    c.moveTo(-shW * 0.45, torsoTop + 12);
                    c.lineTo(-2, torsoTop + 20);
                    c.moveTo(shW * 0.42, torsoTop + 11);
                    c.lineTo(2, torsoTop + 18);
                    c.stroke();
                } else if (estiloVisual === "androide_17") {
                    // Lenço laranja no pescoço
                    c.fillStyle = giSec;
                    c.beginPath();
                    c.moveTo(-8, torsoTop); c.lineTo(8, torsoTop); c.lineTo(2, torsoTop + 9); c.lineTo(-10, torsoTop + 6);
                    c.closePath();
                    c.fill();
                } else if (estiloVisual === "yamcha") {
                    c.fillStyle = "#1d4ed8";
                    c.fillRect(-7, torsoTop, 14, 9);
                    c.fillStyle = "#f8fafc";
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.0;
                    c.beginPath();
                    c.arc(-shW * 0.36, torsoTop + 12, 3.8, 0, Math.PI * 2);
                    c.fill();
                    c.stroke();
                } else if (estiloVisual === "yajirobe") {
                    c.strokeStyle = "#111827";
                    c.lineWidth = 2.0;
                    c.beginPath();
                    c.moveTo(-shW + 2, torsoTop + 3);
                    c.lineTo(hpW - 2, torsoTop + m.torsoH - 6);
                    c.moveTo(shW - 3, torsoTop + 6);
                    c.lineTo(-hpW + 3, torsoTop + m.torsoH - 5);
                    c.stroke();
                } else if (estiloVisual === "chaos") {
                    c.fillStyle = "#dc2626";
                    c.fillRect(-shW, torsoTop, 4, m.torsoH - 6);
                    c.fillRect(shW - 4, torsoTop, 4, m.torsoH - 6);
                    c.fillStyle = "#fef08a";
                    c.fillRect(-3.5, torsoTop + 3, 7, m.torsoH - 10);
                } else if (estiloVisual === "tao_pai_pai") {
                    c.fillStyle = "#1e293b";
                    c.fillRect(-7, torsoTop, 14, 7);
                    c.fillStyle = "#f8fafc";
                    c.beginPath();
                    c.arc(-shW * 0.35, torsoTop + 13, 3.8, 0, Math.PI * 2);
                    c.fill();
                } else if (estiloVisual === "general_blue") {
                    c.fillStyle = "#f8fafc";
                    c.fillRect(-6, torsoTop, 12, 8);
                    c.fillStyle = "#dc2626";
                    c.fillRect(-2.2, torsoTop + 3, 4.4, 13);
                    c.fillStyle = "#facc15";
                    c.fillRect(-shW, torsoTop, 5, 4);
                    c.fillRect(shW - 5, torsoTop, 5, 4);
                } else if (estiloVisual === "robo_pilaf") {
                    c.fillStyle = "#2563eb";
                    c.beginPath();
                    c.ellipse(0, torsoTop + m.torsoH * 0.5, shW * 1.16, m.torsoH * 0.58, 0, 0, Math.PI * 2);
                    drawInkShape(c, false, "#2563eb", 1.8);
                    c.fillStyle = "#dc2626";
                    c.beginPath();
                    c.arc(0, torsoTop + m.torsoH * 0.45, 5.5, 0, Math.PI * 2);
                    c.fill();
                    c.strokeStyle = "#facc15";
                    c.lineWidth = 1.4;
                    c.stroke();
                } else if (estiloVisual === "mr_satan") {
                    c.fillStyle = skin;
                    c.fillRect(-6, torsoTop, 12, 12);
                    c.fillStyle = "#facc15";
                    c.fillRect(-hpW, torsoTop + m.torsoH - 9, hpW * 2, 6);
                    c.fillStyle = "#ef4444";
                    c.beginPath();
                    c.arc(0, torsoTop + m.torsoH - 6, 2.5, 0, Math.PI * 2);
                    c.fill();
                } else if (estiloVisual === "androide_8") {
                    c.fillStyle = "#f8fafc";
                    c.fillRect(-5.5, torsoTop, 11, 10);
                    c.fillStyle = "#111827";
                    c.fillRect(-2.0, torsoTop + 3, 4.0, 12);
                } else if (estiloVisual === "sargento_metalico") {
                    c.fillStyle = "#4d7c0f";
                    c.fillRect(-shW, torsoTop, shW * 2, m.torsoH - 6);
                    c.fillStyle = "#1e293b";
                    c.beginPath();
                    c.arc(0, torsoTop + 11, 5.5, 0, Math.PI * 2);
                    c.fill();
                    c.fillStyle = "#ef4444";
                    c.beginPath();
                    c.arc(0, torsoTop + 11, 2.8, 0, Math.PI * 2);
                    c.fill();
                } else {
                    c.fillStyle = giSec;
                    c.fillRect(-7, torsoTop, 14, 8);
                }
                c.restore();
            }
        }

        // Faixa / Cinto (azul no Buuhan, dourado no Oozaru, marrom na cauda do Vegeta Scouter, branco/preto na Tropa do Orgulho)
        const sashY = torsoTop + m.torsoH - 7;
        const sashCol = isVegito ? (isAfterimage ? tint : "#2563eb")
            : (isGogeta || isGogetaSSJ4) ? (isAfterimage ? tint : "#06b6d4")
            : isMajuub ? (isAfterimage ? tint : "#7e22ce")
            : (isGokuGT && !isGokuGTSSJ4) ? (isAfterimage ? tint : "#f8fafc")
            : isGokuGTSSJ4 ? (isAfterimage ? tint : "#2563eb")
            : isSuper17 ? (isAfterimage ? tint : "#334155")
            : isZamasuFundido ? (isAfterimage ? tint : "#991b1b")
            : isBuuGiGohan ? (isAfterimage ? tint : "#1d4ed8")
            : (isGokuMeio || isGokuSuper || isGokuUI) ? (isAfterimage ? tint : "#1d4ed8")
            : (isGohanJovem || isGohanAdulto || isGohanBeast || isGokuBlack) ? (isAfterimage ? tint : "#dc2626")
            : isJiren ? (isAfterimage ? tint : "#111827")
            : isVegetaSuper ? (isAfterimage ? tint : "#475569")
            : isCell ? (isAfterimage ? tint : "#18181b")
            : isOozaru ? (isAfterimage ? tint : "#eab308")
            : (estiloVisual === "vegeta_scouter" || isRaditz || isNappa) ? (isAfterimage ? tint : "#78350f")
            : isToppoGoD ? (isAfterimage ? tint : "#7e22ce")
            : estiloVisual === "toppo" ? (isAfterimage ? tint : "#111827")
            : sash;
        drawInkRect(c, isAfterimage, -m.hipW, sashY, m.hipW * 2, 6, 2, sashCol, null, 1.6);
        c.beginPath();
        c.moveTo(-m.hipW + 1, sashY + 4);
        c.lineTo(-m.hipW - 10, sashY + 10);
        c.lineTo(-m.hipW - 5, sashY + 14);
        c.lineTo(-m.hipW + 4, sashY + 6);
        c.closePath();
        drawInkShape(c, isAfterimage, sashCol, 1.5);

        // Ombreiras largas para Androide 16 / Rei Cold / Cooler 5ª Forma / Super Janemba / Dabura / Vegeta Scouter / Raditz / Nappa / Oozaru / Buuccolo / Baby Vegeta / Hatchiyack / Gohan Jovem (Base) / Cell / Gogeta (Metamoru) / Dragões Malignos
        if (!isAfterimage && (isGogeta || isGogetaSSJ4 || isDarkDragon || isOozaru || isSuperBaby2 || isGohanJovemBase || isCell || isBardock || isTurles || isMetalCooler || isBojack || estiloVisual === "hatchiyack" || estiloVisual === "vegeta_scouter" || isRaditz || isNappa || isBuuCapaBranca || estiloVisual === "androide_16" || estiloVisual === "rei_cold" || estiloVisual === "super_janemba" || estiloVisual === "dabura" || (estiloVisual === "cooler" && silhueta === "gigante"))) {
            const padCol = isGogeta ? "#f59e0b"
                : isGogetaSSJ4 ? "#f97316"
                : isBardock ? "#14532d"
                : isTurles ? "#374151"
                : isMetalCooler ? "#94a3b8"
                : isBojack ? "#1e3a5f"
                : isOmegaShenron ? "#0f172a"
                : isNuovaShenron ? (isNuovaSolar ? "#fef08a" : "#facc15")
                : isEisShenron ? "#e2e8f0"
                : (isGoldenOozaru || isSuperBaby2) ? "#eab308"
                : isCell ? "#18181b"
                : isRaditz ? "#78350f"
                : isNappa ? "#d97706"
                : (isOozaru || estiloVisual === "vegeta_scouter" || isBuuCapaBranca || isGohanJovemBase) ? "#f8fafc"
                : estiloVisual === "hatchiyack" ? "#15803d"
                : (estiloVisual === "cooler" || estiloVisual === "super_janemba" || estiloVisual === "dabura") ? giSec
                : estiloVisual === "rei_cold" ? "#e2e8f0"
                : giMain;
            drawInkRect(c, false, -m.shoulderW - 5, torsoTop - 3, 11, 12, 3, padCol, celShadow, 1.7);
            drawInkRect(c, false, m.shoulderW - 6, torsoTop - 3, 11, 12, 3, padCol, null, 1.7);
            if (estiloVisual === "hatchiyack") {
                c.fillStyle = "#4ade80";
                c.beginPath();
                c.arc(-m.shoulderW + 0.5, torsoTop + 3, 2.5, 0, Math.PI * 2);
                c.arc(m.shoulderW - 0.5, torsoTop + 3, 2.5, 0, Math.PI * 2);
                c.fill();
            } else if (isOmegaShenron) {
                // Espinhos negros pontiagudos nos ombros e costas do Syn / Omega Shenron
                const spH = isOmegaTransformed ? 16 : 11;
                c.beginPath();
                c.moveTo(-m.shoulderW - 2, torsoTop);
                c.lineTo(-m.shoulderW - 10, torsoTop - spH);
                c.lineTo(-m.shoulderW + 5, torsoTop - 1);
                c.closePath();
                drawInkShape(c, false, "#0f172a", 1.5);
                c.beginPath();
                c.moveTo(m.shoulderW + 2, torsoTop);
                c.lineTo(m.shoulderW + 9, torsoTop - spH);
                c.lineTo(m.shoulderW - 5, torsoTop - 1);
                c.closePath();
                drawInkShape(c, false, "#0f172a", 1.5);
            }
        }

        // Auréola azul angelical no pescoço (Whis e Vados) + Cajado Angelical
        if (!isAfterimage && (estiloVisual === "whis" || estiloVisual === "vados")) {
            c.save();
            c.strokeStyle = "#7dd3fc";
            c.lineWidth = 2.6;
            c.beginPath();
            c.ellipse(0, -14, 15, 4.2, 0, 0, Math.PI * 2);
            c.stroke();
            c.strokeStyle = "#e0f2fe";
            c.lineWidth = 1.1;
            c.stroke();
            c.restore();

            // Cajado angelical nas mãos/costas
            c.save();
            const staffActive = estado === ESTADOS.ATACANDO_J || estado === ESTADOS.PREPARANDO_I || estado === ESTADOS.DISPARANDO_BEAM || estado === ESTADOS.CARREGANDO_GENKI;
            if (staffActive) {
                c.translate(15, -10);
                c.rotate(0.28);
            } else {
                c.translate(-12, -4);
                c.rotate(-0.22);
            }
            c.strokeStyle = "#1e293b";
            c.lineWidth = 2.6;
            c.beginPath();
            c.moveTo(0, -32);
            c.lineTo(0, 24);
            c.stroke();
            c.fillStyle = "#38bdf8";
            c.strokeStyle = "#e0f2fe";
            c.lineWidth = 1.4;
            c.beginPath();
            c.arc(0, -35, 4.2, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.restore();
        }

        // Espada Dimensional do Super Janemba
        if (!isAfterimage && estiloVisual === "super_janemba") {
            const swordActive = estado === ESTADOS.ATACANDO_J || estado === ESTADOS.PREPARANDO_I || estado === ESTADOS.ATACANDO_U_GIRO;
            c.save();
            if (swordActive) {
                c.translate(16, -8);
                c.rotate(-0.35);
            } else {
                c.translate(-6, -10);
                c.rotate(-2.35);
            }
            c.fillStyle = "#fde047";
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 1.4;
            c.fillRect(-2, -3, 7, 6);
            c.strokeRect(-2, -3, 7, 6);
            c.beginPath();
            c.moveTo(5, -3.5);
            c.lineTo(31, -1.5);
            c.lineTo(35, 0);
            c.lineTo(31, 1.5);
            c.lineTo(5, 3.5);
            c.closePath();
            drawInkShape(c, false, "#f43f5e", 1.5);
            c.restore();
        }

        // Desgaste visual do traje (Faixas 1 e 2)
        if (!isAfterimage && wearLevel >= 1) {
            c.save();
            c.strokeStyle = wearLevel >= 2 ? "#450a0a" : "#1e293b";
            c.lineWidth = wearLevel >= 2 ? 1.8 : 1.3;
            c.beginPath();
            c.moveTo(-4, -6); c.lineTo(5, -2);
            c.moveTo(2, 2); c.lineTo(9, 6);
            c.moveTo(-7, 16); c.lineTo(-2, 20);
            c.stroke();
            if (wearLevel >= 2) {
                // Rasgos e escoriações mais fortes abaixo de 30% HP
                c.fillStyle = skin;
                c.beginPath();
                c.moveTo(2, -10); c.lineTo(9, -7); c.lineTo(5, -2);
                c.closePath();
                c.fill();
                c.strokeStyle = "#7f1d1d";
                c.lineWidth = 1.6;
                c.beginPath();
                c.moveTo(-9, -9); c.lineTo(-2, -1);
                c.moveTo(4, 15); c.lineTo(10, 21);
                c.stroke();
            }
            c.restore();
        }

        // Braços (com lineart anime)
        const aw = m.armW;
        const ah = m.armH;
        const wristCol = isVegito ? "#f8fafc" : (isGogeta ? "#111827" : (isZamasuFundido ? "#991b1b" : giSec));
        const armSkin = isVegito ? "#f8fafc" : skin;
        if (estado === ESTADOS.CARREGANDO_GENKI) {
            c.save();
            c.translate(-m.shoulderW + 2, -12); c.rotate(-2.75);
            drawInkRect(c, isAfterimage, -aw * 0.5, 0, aw, ah + 7, 4, skin, celShadow);
            if (!isAfterimage && isVegito) drawInkRect(c, false, -aw * 0.5, ah - 1, aw, 8, 3, "#f8fafc");
            c.restore();
            c.save();
            c.translate(m.shoulderW - 2, -12); c.rotate(2.75);
            drawInkRect(c, isAfterimage, -aw * 0.5, 0, aw, ah + 7, 4, skin);
            if (!isAfterimage && isVegito) drawInkRect(c, false, -aw * 0.5, ah - 1, aw, 8, 3, "#f8fafc");
            c.restore();
        } else if (estado === ESTADOS.PREPARANDO_I || estado === ESTADOS.DISPARANDO_BEAM ||
            estado === ESTADOS.BEAM_CLASH || estado === ESTADOS.LANCANDO_GENKI) {
            drawInkRect(c, isAfterimage, 6, -12, ah + 7, aw, 4, skin);
            drawInkRect(c, isAfterimage, 6, -3, ah + 7, aw, 4, skin, celShadow);
            if (!isAfterimage) {
                c.fillStyle = wristCol;
                c.fillRect(22, -12, isVegito ? 10 : 5, aw * 2);
            }
        } else if (estado === ESTADOS.DEFENDENDO) {
            c.save();
            c.translate(6, -4); c.rotate(-0.65);
            drawInkRect(c, isAfterimage, -4, -12, aw - 1, ah + 5, 4, skin, celShadow);
            c.rotate(1.3);
            drawInkRect(c, isAfterimage, -4, -12, aw - 1, ah + 5, 4, skin);
            c.restore();
        } else if (estado === ESTADOS.CARREGANDO_KI || estado === ESTADOS.ATACANDO_U_CARGA) {
            drawInkRect(c, isAfterimage, -m.shoulderW - 8, -8, aw + 1, ah - 2, 4, skin, celShadow);
            drawInkRect(c, isAfterimage, m.shoulderW - 2, -8, aw + 1, ah - 2, 4, skin);
            if (!isAfterimage) {
                c.fillStyle = wristCol;
                c.fillRect(-m.shoulderW - 8, 2, aw + 1, isVegito ? 9 : 5);
                c.fillRect(m.shoulderW - 2, 2, aw + 1, isVegito ? 9 : 5);
            }
        } else if (estado === ESTADOS.DASH) {
            drawInkRect(c, isAfterimage, -m.shoulderW - 12, -8, ah - 1, aw - 1, 4, armSkin, celShadow);
            drawInkRect(c, isAfterimage, -m.shoulderW - 7, -2, ah - 3, aw - 1, 4, armSkin);
        } else if (estado === ESTADOS.ATACANDO_K_ELASTICO) {
            drawInkRect(c, isAfterimage, -m.shoulderW - 9, -8, aw + 2, ah - 2, 4, skin, celShadow);
            if (!isAfterimage) {
                c.fillStyle = wristCol;
                c.fillRect(-m.shoulderW - 9, 2, aw + 2, isVegito ? 9 : 5);
            }
        } else if (estado === ESTADOS.AGARRANDO || estado === ESTADOS.ATACANDO_U_GIRO) {
            drawInkRect(c, isAfterimage, 6, -12, ah + 8, aw, 4, armSkin);
            drawInkRect(c, isAfterimage, -m.shoulderW - 10, -4, ah, aw, 4, armSkin, celShadow);
        } else if (estado === ESTADOS.ATACANDO_J) {
            if (comboPasso === 1) {
                drawInkRect(c, isAfterimage, -m.shoulderW - 5, -7, aw, ah - 2, 4, skin, celShadow);
                drawInkRect(c, isAfterimage, 8, -11, ah + 6, aw, 4, skin);
                if (!isAfterimage) {
                    c.fillStyle = wristCol;
                    c.fillRect(22, -11, isVegito ? 10 : 6, aw);
                }
            } else if (comboPasso === 2) {
                drawInkRect(c, isAfterimage, -m.shoulderW - 8, -10, aw + 3, aw - 1, 4, armSkin, celShadow);
                drawInkRect(c, isAfterimage, 8, -6, aw + 3, aw - 1, 4, armSkin);
            } else if (comboPasso === 3) {
                drawInkRect(c, isAfterimage, -m.shoulderW - 5, -6, aw, ah - 3, 4, skin, celShadow);
                c.save();
                c.translate(10, -8); c.rotate(-1.05);
                drawInkRect(c, isAfterimage, -4, -4, ah + 6, aw, 4, skin);
                if (!isAfterimage) {
                    c.fillStyle = wristCol;
                    c.fillRect(12, -4, isVegito ? 10 : 6, aw);
                }
                c.restore();
            } else {
                drawInkRect(c, isAfterimage, 6, -13, ah + 10, aw + 2, 5, armSkin);
                drawInkRect(c, isAfterimage, 4, -3, ah + 8, aw + 1, 5, armSkin, celShadow);
            }
            if (!isAfterimage && isGokuJovem && isBastaoAtivo) {
                // Bastão Mágico estendido durante combo quando ativo
                c.save();
                c.translate(18, -7);
                drawInkRect(c, false, 0, -2.5, 42, 5, 2, "#ef4444", null, 1.5);
                c.fillStyle = "#fde047";
                c.fillRect(38, -2.5, 4, 5);
                c.restore();
            }
        } else if (isTumbling || estado === ESTADOS.ATORDOADO) {
            drawInkRect(c, isAfterimage, -m.shoulderW - 8, -14, aw + 3, aw - 1, 4, armSkin, celShadow);
            drawInkRect(c, isAfterimage, 8, -16, aw + 3, aw - 1, 4, armSkin);
        } else {
            drawInkRect(c, isAfterimage, -m.shoulderW - 5, -9, aw, ah, 4, skin, celShadow);
            drawInkRect(c, isAfterimage, m.shoulderW - 5, -8, aw + 4, aw, 4, skin);
            if (!isAfterimage) {
                if (isVegito) {
                    drawInkRect(c, false, -m.shoulderW - 5, 1, aw, 8, 3, "#f8fafc");
                    drawInkRect(c, false, m.shoulderW + 1, -8, 8, aw, 3, "#f8fafc");
                } else {
                    c.fillStyle = wristCol;
                    c.fillRect(m.shoulderW + 1, -8, 5, aw);
                }
            }
        }
        if (!isAfterimage && estiloVisual === "yakon") {
            // Garras retráteis verdes nos antebraços do Yakon
            c.fillStyle = "#d9f99d";
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 1.2;
            c.beginPath();
            c.moveTo(m.shoulderW + 4, -5);
            c.lineTo(m.shoulderW + 17, -11);
            c.lineTo(m.shoulderW + 7, -1);
            c.closePath();
            c.fill();
            c.stroke();
        }

        // Lâmina de Ki dourada do Vegito (espada_ki) e Lâmina do Julgamento violeta do Zamasu Fundido (espada_julgamento)
        if (!isAfterimage && (isVegito || isZamasuFundido) &&
            (estado === ESTADOS.PREPARANDO_I || estado === ESTADOS.DISPARANDO_BEAM || estado === ESTADOS.ATACANDO_U_GIRO || (estado === ESTADOS.ATACANDO_J && comboPasso >= 3))) {
            c.save();
            c.translate(24, -6);
            c.beginPath();
            c.moveTo(-2, -4.5);
            c.lineTo(38, 0);
            c.lineTo(-2, 4.5);
            c.closePath();
            c.fillStyle = isZamasuFundido ? "#a855f7" : "#facc15";
            c.fill();
            c.strokeStyle = isZamasuFundido ? "#f0abfc" : "#fef08a";
            c.lineWidth = 1.6;
            c.stroke();
            c.beginPath();
            c.moveTo(0, -1.8);
            c.lineTo(32, 0);
            c.lineTo(0, 1.8);
            c.closePath();
            c.fillStyle = "#ffffff";
            c.fill();
            c.restore();
        }

        // Lâmina / Foice de Ki rosa do Goku Black (SSJ Rosé) durante ataques
        if (!isAfterimage && isGokuBlack && isGokuBlackRose &&
            (estado === ESTADOS.ATACANDO_J || estado === ESTADOS.ATACANDO_U_GIRO || estado === ESTADOS.PREPARANDO_I || estado === ESTADOS.DISPARANDO_BEAM)) {
            c.save();
            c.translate(22, -6);
            if (estado === ESTADOS.ATACANDO_U_GIRO) {
                // Foice de Ki curva ampla no ataque giratório
                c.beginPath();
                c.moveTo(-4, -3);
                c.lineTo(24, -4);
                c.quadraticCurveTo(36, 4, 20, 26);
                c.quadraticCurveTo(22, 6, 12, 2);
                c.lineTo(-4, 2);
                c.closePath();
                c.fillStyle = "#ec4899";
                c.fill();
                c.strokeStyle = "#fbcfe8";
                c.lineWidth = 1.6;
                c.stroke();
            } else {
                // Lâmina de Ki rosa afiada no punho
                c.beginPath();
                c.moveTo(-2, -4);
                c.lineTo(28, 0);
                c.lineTo(-2, 5);
                c.closePath();
                c.fillStyle = "#f43f5e";
                c.fill();
                c.strokeStyle = "#fbcfe8";
                c.lineWidth = 1.5;
                c.stroke();
            }
            c.restore();
        }

        // Cabeça (Oozaru com focinho, orelhas pontudas e olhos vermelhos; ou padrão)
        const headY = -25;
        const hr = m.headR;
        if (isOozaru) {
            // Orelhas pontudas de macaco gigante
            c.beginPath();
            c.moveTo(-hr + 2, headY - 3);
            c.lineTo(-hr - 10, headY - 11);
            c.lineTo(-hr + 2, headY + 5);
            c.closePath();
            drawInkShape(c, isAfterimage, isGoldenOozaru ? "#eab308" : "#92400e", 1.8);

            // Crânio + Focinho proeminente
            c.beginPath();
            c.arc(0, headY, hr, 0, Math.PI * 2);
            drawInkShape(c, isAfterimage, isGoldenOozaru ? "#facc15" : "#78350f", 2.1);

            c.beginPath();
            c.ellipse(hr * 0.72, headY + 3, hr * 0.58, hr * 0.46, 0, 0, Math.PI * 2);
            drawInkShape(c, isAfterimage, isGoldenOozaru ? "#eab308" : "#92400e", 1.9);

            if (!isAfterimage) {
                // Crista de pelo no topo da cabeça
                c.beginPath();
                c.moveTo(-hr * 0.85, headY - 4);
                c.lineTo(-hr * 0.45, headY - hr - 8);
                c.lineTo(0, headY - hr - 3);
                c.lineTo(hr * 0.45, headY - hr - 7);
                c.lineTo(hr * 0.65, headY - 5);
                c.closePath();
                drawInkShape(c, false, isGoldenOozaru ? "#ca8a04" : "#451a03", 1.7);

                // Olhos vermelhos brilhantes
                c.fillStyle = "#ef4444";
                c.fillRect(3, headY - 4, 6.5, 3.2);
                c.fillStyle = "#fef08a";
                c.fillRect(5.2, headY - 3.3, 2.2, 1.6);

                // Presas brancas
                c.fillStyle = "#ffffff";
                c.beginPath();
                c.moveTo(hr * 0.55, headY + 5);
                c.lineTo(hr * 0.72, headY + 8.5);
                c.lineTo(hr * 0.86, headY + 5);
                c.closePath();
                c.fill();
            }
        } else {
        c.beginPath();
        c.arc(0, headY, hr, 0, Math.PI * 2);
        drawInkShape(c, isAfterimage, skin, 2.0);

        if (!isAfterimage) {
            // Sombra cel-shaded no queixo/lateral da cabeça
            c.save();
            c.beginPath();
            c.arc(0, headY, hr, 0, Math.PI * 2);
            c.clip();
            c.fillStyle = "rgba(15, 23, 42, 0.16)";
            c.beginPath();
            c.arc(-hr * 0.45, headY + hr * 0.25, hr, 0, Math.PI * 2);
            c.fill();
            c.restore();

            // Orelha pontuda para Namekuseijins, Demônios e Shin-jin (com brinco Potara; Goku Black / Vegito com Potara)
            if (isGokuBlack || isVegito) {
                c.fillStyle = skin;
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.3;
                c.beginPath();
                c.ellipse(-hr + 1, headY + 0.5, 2.4, 3.6, 0, 0, Math.PI * 2);
                c.fill();
                c.stroke();
                c.fillStyle = isVegito ? "#facc15" : "#22c55e";
                c.strokeStyle = isVegito ? "#0f172a" : "#facc15";
                c.lineWidth = 1.1;
                c.beginPath();
                c.arc(-hr + 0.5, headY + 4.8, isVegito ? 2.6 : 2.3, 0, Math.PI * 2);
                c.fill();
                c.stroke();
                if (isVegito) {
                    c.fillStyle = "#fef08a";
                    c.beginPath();
                    c.arc(-hr + 0.1, headY + 4.2, 0.9, 0, Math.PI * 2);
                    c.fill();
                    // Segundo brinco Potara sutil na linha do maxilar frontal
                    c.fillStyle = "#facc15";
                    c.strokeStyle = "#0f172a";
                    c.lineWidth = 1.0;
                    c.beginPath();
                    c.arc(hr - 2.6, headY + 4.8, 2.0, 0, Math.PI * 2);
                    c.fill();
                    c.stroke();
                }
            } else if (raca.estiloCabelo === "namekuseijin" || raca.estiloCabelo === "demonio" || raca.estiloCabelo === "shin_jin") {
                c.beginPath();
                c.moveTo(-hr + 2, headY - 2);
                c.lineTo(-hr - 7, headY - 7);
                c.lineTo(-hr + 1, headY + 4);
                c.closePath();
                drawInkShape(c, false, skin, 1.7);
                if (raca.estiloCabelo === "shin_jin") {
                    c.fillStyle = (estiloVisual === "zamasu" || isZamasuFundido) ? "#22c55e" : "#facc15";
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.0;
                    c.beginPath();
                    c.arc(-hr - 1, headY + 4.5, 2.1, 0, Math.PI * 2);
                    c.fill();
                    c.stroke();
                }
            }
            if (isZamasuCorrompido) {
                // Metade roxa corrompida no rosto de Zamasu Fundido (Corpo Corrompido)
                c.save();
                c.beginPath();
                c.arc(0, headY, hr - 0.5, -Math.PI * 0.45, Math.PI * 0.45);
                c.closePath();
                c.fillStyle = "rgba(126, 34, 206, 0.55)";
                c.fill();
                c.restore();
            }

            // Expressão facial dinâmica e desgaste
            if (isTumbling || estado === ESTADOS.ATORDOADO) {
                c.strokeStyle = "#111827";
                c.lineWidth = 2;
                c.beginPath();
                c.moveTo(3, headY - 2); c.lineTo(8, headY + 1);
                c.moveTo(8, headY - 2); c.lineTo(3, headY + 1);
                c.stroke();
            } else if (expr === "pain") {
                // Olho cerrado de dor (>) e sobrancelha tensa
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.8;
                c.beginPath();
                c.moveTo(3.2, headY - 3.2);
                c.lineTo(7.8, headY - 1.2);
                c.lineTo(3.2, headY + 0.8);
                c.stroke();
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(2.4, headY - 3.4);
                c.lineTo(8.4, headY - 5.0);
                c.stroke();
            } else if (estiloVisual === "burter") {
                // Olhos vermelhos marcantes do Burter
                c.fillStyle = "#dc2626";
                c.fillRect(3.0, headY - 2.4, 5.5, 2.8);
                c.fillStyle = "#fef08a";
                c.fillRect(4.8, headY - 1.8, 1.8, 1.5);
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(2.4, headY - 4.3);
                c.lineTo(8.8, headY - 3.0);
                c.stroke();
            } else if (estiloVisual === "guldo") {
                // Guldo: 4 olhos verdes/amarelos característicos
                c.fillStyle = "#ffffff";
                c.fillRect(2.4, headY - 2.4, 5.8, 2.6);
                c.fillStyle = "#111827";
                c.fillRect(4.6, headY - 1.8, 1.8, 1.5);
                c.fillStyle = "#fef08a";
                c.beginPath();
                c.arc(2.5, headY - 5.2, 1.9, 0, Math.PI * 2);
                c.arc(6.8, headY - 4.8, 1.8, 0, Math.PI * 2);
                c.fill();
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.0;
                c.stroke();
            } else if (estiloVisual === "yakon") {
                // Olhos amarelos ferozes e mandíbula com presas do Yakon
                c.fillStyle = "#facc15";
                c.fillRect(3.2, headY - 3.0, 5.6, 2.6);
                c.fillStyle = "#111827";
                c.fillRect(5.2, headY - 2.6, 1.6, 1.8);
                c.fillStyle = "#f8fafc";
                c.beginPath();
                c.moveTo(3.5, headY + 3.5); c.lineTo(5.0, headY + 0.8); c.lineTo(6.4, headY + 3.5);
                c.moveTo(6.8, headY + 3.5); c.lineTo(8.2, headY + 1.0); c.lineTo(9.4, headY + 3.5);
                c.fill();
            } else if (estiloVisual === "evil_buu") {
                // Olhos vermelhos sinistros de Evil Buu
                c.fillStyle = "#111827";
                c.fillRect(2.6, headY - 2.6, 6.2, 2.8);
                c.fillStyle = "#ef4444";
                c.fillRect(4.8, headY - 2.0, 2.4, 1.6);
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(2.2, headY - 4.2);
                c.lineTo(9.0, headY - 2.8);
                c.stroke();
            } else if (estiloVisual === "mestre_kame") {
                // Óculos escuros icônicos do Mestre Kame
                drawInkRect(c, false, 1.2, headY - 4.2, 8.6, 4.6, 1.5, "#0f172a", null, 1.3);
                c.fillStyle = "rgba(255, 255, 255, 0.45)";
                c.fillRect(2.5, headY - 3.3, 3.2, 1.3);
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(-2, headY - 2.2); c.lineTo(1.2, headY - 2.2);
                c.stroke();
            } else if (estiloVisual === "beerus") {
                // Olhos amarelos felinos de Deus da Destruição
                c.fillStyle = "#fde047";
                c.fillRect(2.5, headY - 2.5, 6.2, 2.6);
                c.fillStyle = "#111827";
                c.fillRect(5.2, headY - 2.5, 1.6, 2.6);
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(2.0, headY - 4.2);
                c.lineTo(9.0, headY - 2.9);
                c.stroke();
            } else if (estiloVisual === "baby_vegeta") {
                // Linhas faciais vermelhas/pretas Tsufurujins e olhos vermelhos
                c.fillStyle = "#111827";
                c.fillRect(2.5, headY - 2.6, 6.0, 2.8);
                c.fillStyle = "#ef4444";
                c.fillRect(4.5, headY - 2.0, 2.2, 1.6);
                c.strokeStyle = "#dc2626";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(2.5, headY + 1.4);
                c.lineTo(2.5, headY + 6.5);
                c.moveTo(6.8, headY + 1.4);
                c.lineTo(6.8, headY + 5.8);
                c.stroke();
            } else if (estiloVisual === "hatchiyack") {
                // Visor / olhos vermelhos brilhantes e linhas mecânicas de Hatchiyack
                c.fillStyle = "#111827";
                c.fillRect(2.0, headY - 3.0, 7.0, 3.2);
                c.fillStyle = "#ef4444";
                c.fillRect(4.0, headY - 2.3, 3.4, 1.8);
            } else if (estiloVisual === "robo_pilaf") {
                // Domo de vidro transparente mostrando o Imperador Pilaf controlando o mecha
                c.fillStyle = "#38bdf8";
                c.globalAlpha = 0.45;
                c.beginPath();
                c.arc(0, headY, hr * 1.15, Math.PI, 0);
                c.fill();
                c.globalAlpha = 1;
                c.strokeStyle = "#e0f2fe";
                c.lineWidth = 1.6;
                c.stroke();
                c.fillStyle = "#3b82f6";
                c.beginPath();
                c.arc(0, headY + 1, hr * 0.56, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = "#ffffff";
                c.fillRect(1.5, headY - 1, 4.2, 2.0);
                c.fillStyle = "#111827";
                c.fillRect(3.4, headY - 0.5, 1.4, 1.2);
            } else if (estiloVisual === "sargento_metalico") {
                // Olho visor cibernético vermelho estilo Exterminador
                c.fillStyle = "#334155";
                c.fillRect(1.5, headY - 3.4, 7.2, 3.6);
                c.fillStyle = "#ef4444";
                c.fillRect(4.0, headY - 2.6, 3.2, 2.0);
                c.strokeStyle = "#475569";
                c.lineWidth = 1.2;
                c.strokeRect(-2, headY + 2, 9, 4);
            } else if (estiloVisual === "tao_pai_pai" && formaNome.includes("CYBORG")) {
                // Metade facial cibernética e visor carmesim do Cyborg Tao Pai Pai
                c.fillStyle = "#94a3b8";
                c.beginPath();
                c.arc(1, headY, hr * 0.85, -Math.PI * 0.45, Math.PI * 0.45);
                c.closePath();
                c.fill();
                c.fillStyle = "#ef4444";
                c.fillRect(2.8, headY - 2.6, 5.8, 2.6);
            } else if (estiloVisual === "whis" || estiloVisual === "vados") {
                // Olhos serenos e brilhantes dos Anjos
                c.fillStyle = "#7c3aed";
                c.fillRect(3.0, headY - 2.2, 5.5, 2.6);
                c.fillStyle = "#ffffff";
                c.fillRect(4.4, headY - 1.7, 2.0, 1.4);
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(2.5, headY - 4.3);
                c.lineTo(8.8, headY - 3.7);
                c.stroke();
            } else if (isCell) {
                // Rosto do Cell (Imperfeito esverdeado insetoide; Perfeito/Super Perfeito pálido com marcas roxas)
                if (isCellPerfect) {
                    c.fillStyle = "#18181b";
                    c.fillRect(-hr + 1, headY - 4, 6, 9);
                    c.strokeStyle = "#9333ea";
                    c.lineWidth = 1.6;
                    c.beginPath();
                    c.moveTo(2.4, headY + 1.5);
                    c.lineTo(2.4, headY + 6.5);
                    c.moveTo(6.6, headY + 1.5);
                    c.lineTo(6.6, headY + 6.0);
                    c.stroke();
                    c.fillStyle = "#0f172a";
                    c.fillRect(2.6, headY - 2.3, 5.8, 2.7);
                    c.fillStyle = "#f43f5e";
                    c.fillRect(4.4, headY - 1.7, 2.2, 1.5);
                } else {
                    c.fillStyle = "#14532d";
                    c.fillRect(-hr + 2, headY - 3, 7, 8);
                    c.fillStyle = "#f59e0b";
                    c.fillRect(2.8, headY - 2.4, 5.8, 2.8);
                    c.fillStyle = "#111827";
                    c.fillRect(5.0, headY - 1.9, 1.8, 1.6);
                }
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(2.0, headY - 4.3);
                c.lineTo(8.8, headY - 3.0);
                c.stroke();
            } else if (isJiren) {
                // Jiren: grandes olhos negros expressivos da raça cinzenta (brilho vermelho em FULL POWER)
                c.fillStyle = "#090d16";
                c.beginPath();
                c.ellipse(5.8, headY - 1.2, 3.6, 2.5, -0.18, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = isJirenFullPower ? "#ef4444" : "#f8fafc";
                c.beginPath();
                c.arc(6.6, headY - 1.8, 1.1, 0, Math.PI * 2);
                c.fill();
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.7;
                c.beginPath();
                c.moveTo(2.2, headY - 4.4);
                c.lineTo(9.4, headY - 2.8);
                c.stroke();
            } else {
                const isSsjEyes = (raca.id === "saiyajin" && (hair === "#facc15" || hair === "#fde047" || hair === "#4ade80"));
                const isFusionBlueEyes = isSaiyanBlue || isFusionBlue || (raca.id === "saiyajin" && hair === "#38bdf8");
                const eyeOuter = isAnySSJ4
                    ? "#dc2626"
                    : (isOmegaShenron
                        ? "#dc2626"
                        : (isNuovaShenron
                            ? "#b45309"
                            : (isEisShenron
                                ? "#0284c7"
                                : (isGohanBeast
                                    ? "#dc2626"
                                    : (isGokuBlackRose
                                        ? "#e11d48"
                                        : (isGokuUIComplete
                                            ? "#94a3b8"
                                            : (isSaiyanGod
                                                ? "#dc2626"
                                                : (isVegetaBlueEvo
                                                    ? "#1d4ed8"
                                                    : (isFusionBlueEyes
                                                        ? "#0284c7"
                                                        : (isGoldenFreeza
                                                            ? "#dc2626"
                                                            : (isToppoGoD || isZamasuCorrompido ? "#c084fc" : (isSsjEyes ? "#0d9488" : "#111827"))))))))))));
                const eyeInner = isAnySSJ4
                    ? (isGokuGTSSJ4 ? "#fde047" : (isGogetaSSJ4 ? "#38bdf8" : "#34d399"))
                    : (isOmegaShenron
                        ? "#fca5a5"
                        : (isNuovaShenron
                            ? "#fef08a"
                            : (isEisShenron
                                ? "#e0f2fe"
                                : (isGohanBeast
                                    ? "#fca5a5"
                                    : (isGokuBlackRose
                                        ? "#fbcfe8"
                                        : (isGokuUIComplete
                                            ? "#f8fafc"
                                            : (isSaiyanGod
                                                ? "#fca5a5"
                                                : (isVegetaBlueEvo
                                                    ? "#93c5fd"
                                                    : (isFusionBlueEyes
                                                        ? "#bae6fd"
                                                        : (isGoldenFreeza
                                                            ? "#fde047"
                                                            : (isToppoGoD || isZamasuCorrompido ? "#f0abfc" : (isSsjEyes ? "#5eead4" : "#ffffff"))))))))))));
                const eyeH = expr === "effort" ? 2.2 : (tiredIdle ? 2.1 : 2.6);
                c.fillStyle = eyeOuter;
                c.fillRect(3, headY - 2, 5.5, eyeH);
                c.fillStyle = expr === "intense" ? "#ffffff" : eyeInner;
                c.fillRect(4.2, headY - 1.5, expr === "intense" ? 2.4 : 2, 1.4);
                // Sobrancelha anime dinâmica por estado
                c.strokeStyle = ANIME_INK;
                c.lineWidth = expr === "intense" || expr === "effort" ? 1.85 : 1.6;
                c.beginPath();
                if (expr === "intense") {
                    c.moveTo(2.2, headY - 5.0);
                    c.lineTo(9.0, headY - 2.6);
                } else if (expr === "effort") {
                    c.moveTo(2.4, headY - 4.7);
                    c.lineTo(9.0, headY - 2.8);
                } else {
                    c.moveTo(2.5, headY - (tiredIdle ? 3.2 : 4.2));
                    c.lineTo(8.8, headY - (tiredIdle ? 4.6 : 3.2));
                }
                c.stroke();
            }

            // Boca expressiva anime (omitida em personagens com bigode grande, barba ou máscara/visor completo)
            const hasCoveredMouth = (
                estiloVisual === "toppo" || estiloVisual === "mestre_kame" ||
                estiloVisual === "mr_satan" || estiloVisual === "dabura" ||
                estiloVisual === "androide_20" || estiloVisual === "robo_pilaf" ||
                estiloVisual === "sargento_metalico" || estiloVisual === "yakon" ||
                (estiloVisual === "cooler" && silhueta === "gigante")
            );
            if (!hasCoveredMouth) {
                if (expr === "effort" || expr === "intense") {
                    c.fillStyle = "#7f1d1d";
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.1;
                    c.beginPath();
                    c.ellipse(5.8, headY + 4.4, 2.5, expr === "intense" ? 1.9 : 1.55, 0, 0, Math.PI * 2);
                    c.fill();
                    c.stroke();
                    c.fillStyle = "#ffffff";
                    c.fillRect(4.2, headY + 3.2, 3.2, 0.9);
                } else if (expr === "pain") {
                    c.fillStyle = "#f8fafc";
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.1;
                    c.fillRect(3.4, headY + 3.6, 4.4, 2.0);
                    c.strokeRect(3.4, headY + 3.6, 4.4, 2.0);
                } else {
                    c.strokeStyle = ANIME_INK;
                    c.lineWidth = 1.25;
                    c.beginPath();
                    c.moveTo(3.6, headY + 4.4);
                    c.lineTo(7.6, headY + 4.0);
                    c.stroke();
                }
            }

            // Traços faciais únicos: Kuririn, Tenshinhan, Mestre Kame, Dabura, Toppo (bigode branco), Beerus (focinho)
            if (estiloVisual === "toppo") {
                // Bigode branco espesso característico do Toppo
                c.beginPath();
                c.moveTo(0, headY + 2.2);
                c.quadraticCurveTo(6.5, headY + 0.5, 12.2, headY + 4.5);
                c.quadraticCurveTo(7.0, headY + 9.2, 0.5, headY + 6.5);
                c.closePath();
                drawInkShape(c, false, "#f8fafc", 1.5);
            } else if (estiloVisual === "beerus") {
                // Focinho felino sutil
                c.fillStyle = "#7c3aed";
                c.beginPath();
                c.arc(hr - 0.5, headY + 1.2, 2.2, 0, Math.PI * 2);
                c.fill();
            } else if (estiloVisual === "kuririn") {
                c.fillStyle = "#111827";
                for (let row = 0; row < 3; row++) {
                    for (let col = 0; col < 2; col++) {
                        c.beginPath();
                        c.arc(4.2 + col * 2.8, headY - 8.2 + row * 2.0, 0.72, 0, Math.PI * 2);
                        c.fill();
                    }
                }
            } else if (estiloVisual === "tenshinhan") {
                const focoAtivo = Boolean(opts && opts.focoTerceiroOlho);
                c.beginPath();
                c.ellipse(5.5, headY - 6.8, 1.8, 3.2, 0, 0, Math.PI * 2);
                drawInkShape(c, false, focoAtivo ? "#fef08a" : "#ffffff", 1.2);
                c.fillStyle = focoAtivo ? "#ea580c" : "#111827";
                c.beginPath();
                c.arc(5.8, headY - 6.8, 0.9, 0, Math.PI * 2);
                c.fill();
            } else if (estiloVisual === "burter") {
                // Olhos vermelhos marcantes do Burter
                c.fillStyle = "#dc2626";
                c.fillRect(3.0, headY - 2.4, 5.5, 2.8);
                c.fillStyle = "#fef08a";
                c.fillRect(4.8, headY - 1.8, 1.8, 1.5);
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(2.4, headY - 4.3);
                c.lineTo(8.8, headY - 3.0);
                c.stroke();
            } else if (estiloVisual === "guldo") {
                // Guldo: 4 olhos verdes/amarelos característicos
                c.fillStyle = "#ffffff";
                c.fillRect(2.4, headY - 2.4, 5.8, 2.6);
                c.fillStyle = "#111827";
                c.fillRect(4.6, headY - 1.8, 1.8, 1.5);
                c.fillStyle = "#fef08a";
                c.beginPath();
                c.arc(2.5, headY - 5.2, 1.9, 0, Math.PI * 2);
                c.arc(6.8, headY - 4.8, 1.8, 0, Math.PI * 2);
                c.fill();
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.0;
                c.stroke();
            } else if (estiloVisual === "yakon") {
                // Olhos amarelos ferozes e mandíbula com presas do Yakon
                c.fillStyle = "#facc15";
                c.fillRect(3.2, headY - 3.0, 5.6, 2.6);
                c.fillStyle = "#111827";
                c.fillRect(5.2, headY - 2.6, 1.6, 1.8);
                c.fillStyle = "#f8fafc";
                c.beginPath();
                c.moveTo(3.5, headY + 3.5); c.lineTo(5.0, headY + 0.8); c.lineTo(6.4, headY + 3.5);
                c.moveTo(6.8, headY + 3.5); c.lineTo(8.2, headY + 1.0); c.lineTo(9.4, headY + 3.5);
                c.fill();
            } else if (estiloVisual === "evil_buu") {
                // Olhos vermelhos sinistros de Evil Buu
                c.fillStyle = "#111827";
                c.fillRect(2.6, headY - 2.6, 6.2, 2.8);
                c.fillStyle = "#ef4444";
                c.fillRect(4.8, headY - 2.0, 2.4, 1.6);
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(2.2, headY - 4.2);
                c.lineTo(9.0, headY - 2.8);
                c.stroke();
            } else if (estiloVisual === "mestre_kame") {
                // Bigode e barba branca longa
                c.beginPath();
                c.moveTo(2, headY + 2.5);
                c.quadraticCurveTo(8, headY + 2.0, 9.5, headY + 6.5);
                c.quadraticCurveTo(5.5, headY + 13.5, 1.5, headY + 12.5);
                c.quadraticCurveTo(-1, headY + 8, 2, headY + 2.5);
                c.closePath();
                drawInkShape(c, false, hair, 1.5);
            } else if (estiloVisual === "dabura") {
                // Cavanhaque branco pontiagudo
                c.beginPath();
                c.moveTo(4, headY + 3.5);
                c.lineTo(10, headY + 4.5);
                c.lineTo(6.2, headY + 12.2);
                c.lineTo(2.5, headY + 8.5);
                c.closePath();
                drawInkShape(c, false, hair, 1.4);
            } else if (isNappa) {
                // Bigode grosso preto característico do Nappa
                c.beginPath();
                c.moveTo(1, headY + 2.2);
                c.lineTo(10.5, headY + 2.8);
                c.lineTo(9.2, headY + 6.8);
                c.lineTo(2.0, headY + 5.6);
                c.closePath();
                drawInkShape(c, false, "#111827", 1.3);
            } else if (estiloVisual === "yamcha") {
                // Cicatrizes clássicas na bochecha e testa do Yamcha
                c.strokeStyle = "#991b1b";
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(2.0, headY + 2.2); c.lineTo(6.5, headY + 6.8);
                c.moveTo(5.8, headY - 6.8); c.lineTo(8.5, headY - 3.6);
                c.stroke();
            } else if (estiloVisual === "chaos") {
                // Bochechas redondas vermelhas do Chaos
                c.fillStyle = "#ef4444";
                c.beginPath();
                c.arc(3.8, headY + 3.2, 2.6, 0, Math.PI * 2);
                c.fill();
            } else if (estiloVisual === "tao_pai_pai") {
                // Bigode fino clássico do Tao Pai Pai
                c.strokeStyle = "#111827";
                c.lineWidth = 1.6;
                c.beginPath();
                c.moveTo(2.2, headY + 3.5);
                c.quadraticCurveTo(6.2, headY + 2.6, 9.8, headY + 4.8);
                c.stroke();
            } else if (estiloVisual === "mr_satan") {
                // Bigodão espesso preto do Mr. Satan
                c.beginPath();
                c.moveTo(0.8, headY + 2.2);
                c.quadraticCurveTo(5.5, headY + 0.5, 11.2, headY + 4.2);
                c.quadraticCurveTo(6.5, headY + 8.0, 1.0, headY + 5.6);
                c.closePath();
                drawInkShape(c, false, "#111827", 1.4);
            } else if (estiloVisual === "androide_8") {
                // Costura na testa e pino metálico no pescoço do Oitavo
                c.strokeStyle = "#475569";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(1.5, headY - 6.4); c.lineTo(8.5, headY - 4.6);
                c.moveTo(3.2, headY - 7.5); c.lineTo(3.6, headY - 4.8);
                c.moveTo(6.4, headY - 6.6); c.lineTo(6.8, headY - 3.9);
                c.stroke();
                c.fillStyle = "#64748b";
                c.fillRect(-hr - 2, headY + 6, 4, 3);
            } else if (estiloVisual === "androide_20") {
                // Bigode branco longo e espesso do Dr. Gero (Androide 20)
                c.beginPath();
                c.moveTo(1.2, headY + 2.0);
                c.quadraticCurveTo(6.8, headY + 0.6, 11.8, headY + 4.8);
                c.quadraticCurveTo(6.4, headY + 8.8, 0.8, headY + 5.8);
                c.closePath();
                drawInkShape(c, false, hair, 1.4);
            } else if (estiloVisual === "androide_19") {
                // Bochechas pálidas redondas marcadas do Androide 19
                c.fillStyle = "#fca5a5";
                c.beginPath();
                c.arc(4.2, headY + 2.8, 2.3, 0, Math.PI * 2);
                c.fill();
            }

            if (wearLevel >= 1) {
                c.strokeStyle = wearLevel >= 2 ? "#7f1d1d" : "#475569";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(-3, headY + 2); c.lineTo(1, headY + 4);
                if (wearLevel >= 2) {
                    c.moveTo(-2, headY + 5); c.lineTo(2, headY + 3);
                    c.moveTo(4, headY + 4); c.lineTo(7, headY + 6);
                }
                c.stroke();
            }

            if (opts && opts.marcaMajin) {
                c.strokeStyle = "#111827";
                c.lineWidth = 1.3;
                c.lineCap = "round";
                c.lineJoin = "round";
                c.beginPath();
                c.moveTo(4.5, headY - 3.6);
                c.lineTo(5.2, headY - 6.6);
                c.lineTo(6.5, headY - 4.6);
                c.lineTo(7.8, headY - 6.6);
                c.lineTo(8.5, headY - 3.6);
                c.stroke();
            }

            if (estiloVisual === "vegeta_scouter" || isRaditz || isTurles || estiloVisual === "capitao_ginyu" || estiloVisual === "recoome" || estiloVisual === "burter" || estiloVisual === "jeice") {
                // Scouter clássico (vermelho no Vegeta/Turles, verde no Raditz e Esquadrão Ginyu)
                const scouterGreen = isRaditz || estiloVisual === "capitao_ginyu" || estiloVisual === "recoome" || estiloVisual === "burter" || estiloVisual === "jeice";
                c.save();
                c.fillStyle = scouterGreen ? "rgba(34, 197, 94, 0.72)" : "rgba(239, 68, 68, 0.72)";
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.2;
                c.fillRect(2, headY - 4.5, 8.5, 5);
                c.strokeRect(2, headY - 4.5, 8.5, 5);
                c.fillStyle = "#94a3b8";
                c.fillRect(-3.5, headY - 3.5, 5.5, 3.2);
                c.strokeRect(-3.5, headY - 3.5, 5.5, 3.2);
                c.restore();
            }

            if (isBardock) {
                // Cicatriz diagonal clássica na bochecha de Bardock (preservada em SSJ1)
                c.strokeStyle = "#7f1d1d";
                c.lineWidth = 1.6;
                c.beginPath();
                c.moveTo(-0.5, headY + 1.5);
                c.lineTo(5.8, headY + 4.8);
                c.stroke();
            }

            if (isMetalCooler) {
                // Olhos vermelhos brilhantes sobre rosto cromado
                c.fillStyle = "#ef4444";
                c.fillRect(3.2, headY - 2.6, 5.2, 2.4);
            }

            if (isAndroide15) {
                // Óculos escuros característicos do Androide 15
                c.fillStyle = "#0f172a";
                c.strokeStyle = "#a855f7";
                c.lineWidth = 1.2;
                c.fillRect(1.8, headY - 3.6, 7.6, 4.0);
                c.strokeRect(1.8, headY - 3.6, 7.6, 4.0);
            }

            if (isTapion) {
                // Orelhas pontudas Shin-jin do Tapion
                c.beginPath();
                c.moveTo(-hr + 1, headY - 1);
                c.lineTo(-hr - 5.5, headY - 5);
                c.lineTo(-hr + 2, headY + 3);
                c.closePath();
                drawInkShape(c, false, skin, 1.3);
            }
        }

        // Cabelo / Antenas Namekuseijins / Tentáculo Majin (ignorado no Oozaru que já desenhou crista própria)
        if (isOozaru) {
            // Já renderizado no bloco Oozaru acima
        } else if (raca.estiloCabelo === "namekuseijin") {
            // Namekuseijins (Piccolo, Lord Slug, Nail): cabeça característica com duas antenas
            for (const dir of [-1, 1]) {
                c.beginPath();
                c.moveTo(dir * 3 + 2, headY - hr + 2);
                c.quadraticCurveTo(dir * 7 + 4, headY - hr - 11, dir * 11 + 5, headY - hr - 8);
                c.quadraticCurveTo(dir * 6 + 3, headY - hr - 7, dir * 1 + 2, headY - hr + 3);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.6);
            }
            if (!isAfterimage) {
                c.strokeStyle = "rgba(15, 23, 42, 0.45)";
                c.lineWidth = 1.2;
                c.beginPath();
                c.arc(0, headY - 2, hr * 0.65, -2.3, -0.8);
                c.stroke();
            }
        } else if (raca.estiloCabelo === "majin") {
            if (estiloVisual === "super_buu") {
                const isLongAnt = Boolean(opts && opts.antenaLonga);
                c.beginPath();
                c.moveTo(-2, headY - hr + 1);
                c.quadraticCurveTo(isLongAnt ? -28 : -22, headY - hr - (isLongAnt ? 22 : 18), isLongAnt ? -36 : -28, headY + (isLongAnt ? 18 : 8));
                c.quadraticCurveTo(-18, headY - hr + 2, 4, headY - hr + 4);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.8);
            } else if (estiloVisual === "buu_gordo") {
                c.beginPath();
                c.moveTo(-2, headY - hr + 1);
                c.quadraticCurveTo(-14, headY - hr - 14, -18, headY - 4);
                c.quadraticCurveTo(-10, headY - hr + 2, 4, headY - hr + 3);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.8);
            } else if (estiloVisual === "majin_kuu" || estiloVisual === "majin_duu") {
                c.beginPath();
                c.moveTo(-4, headY - hr + 2);
                c.lineTo(-10, headY - hr - 11);
                c.lineTo(-1, headY - hr - 3);
                c.lineTo(5, headY - hr - 12);
                c.lineTo(6, headY - hr + 2);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.7);
            } else if (estiloVisual === "evil_buu") {
                // Tentáculo fino e pontiagudo para trás (Evil Buu)
                c.beginPath();
                c.moveTo(-2, headY - hr + 1);
                c.quadraticCurveTo(-24, headY - hr - 16, -34, headY + 6);
                c.quadraticCurveTo(-18, headY - hr + 1, 4, headY - hr + 4);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.8);
            } else {
                // Kid Buu
                c.beginPath();
                c.moveTo(-2, headY - hr + 1);
                c.quadraticCurveTo(-16, headY - hr - 12, -22, headY + 3);
                c.quadraticCurveTo(-14, headY - hr + 2, 4, headY - hr + 3);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.8);
            }
        } else if (raca.estiloCabelo === "freeza" || isFreezaSuper) {
            if (isMetalCooler) {
                // Domo metálico cromado brilhante de Metal Cooler
                c.beginPath();
                c.ellipse(0, headY - hr + 3.0, hr * 0.72, 5.0, 0, 0, Math.PI * 2);
                drawInkShape(c, isAfterimage, "#cbd5e1", 1.7);
                if (!isAfterimage) {
                    c.fillStyle = "rgba(255, 255, 255, 0.72)";
                    c.beginPath();
                    c.ellipse(2.5, headY - hr + 2.0, hr * 0.34, 2.0, -0.2, 0, Math.PI * 2);
                    c.fill();
                }
            } else if (estiloVisual === "rei_cold") {
                // Chifres imponentes e gema frontal do Rei Cold
                c.beginPath();
                c.moveTo(-hr + 2, headY - 4);
                c.quadraticCurveTo(-hr - 12, headY - 16, -hr - 4, headY - 26);
                c.quadraticCurveTo(-hr - 4, headY - 14, -hr + 5, headY - 7);
                c.closePath();
                drawInkShape(c, isAfterimage, "#1e293b", 1.7);

                c.beginPath();
                c.moveTo(hr - 3, headY - 5);
                c.quadraticCurveTo(hr + 10, headY - 16, hr + 5, headY - 25);
                c.quadraticCurveTo(hr + 3, headY - 14, hr - 5, headY - 8);
                c.closePath();
                drawInkShape(c, isAfterimage, "#1e293b", 1.7);

                c.beginPath();
                c.ellipse(0, headY - hr + 2, hr * 0.56, 4.5, 0, 0, Math.PI * 2);
                drawInkShape(c, isAfterimage, hair, 1.6);
            } else if (estiloVisual === "cooler" && silhueta === "gigante") {
                // Coroa pontiaguda e máscara de batalha da 5ª Forma do Cooler
                c.beginPath();
                c.moveTo(-hr + 1, headY - 4);
                c.lineTo(-hr - 9, headY - hr - 11);
                c.lineTo(-2, headY - hr - 2);
                c.lineTo(4, headY - hr - 13);
                c.lineTo(hr + 2, headY - 5);
                c.closePath();
                drawInkShape(c, isAfterimage, giSec, 1.8);

                if (!isAfterimage) {
                    c.beginPath();
                    c.ellipse(0, headY - hr + 2, 4.5, 3.5, 0, 0, Math.PI * 2);
                    drawInkShape(c, false, hair, 1.4);

                    // Máscara metálica branca na parte inferior do rosto
                    c.beginPath();
                    c.moveTo(-2, headY + 1);
                    c.lineTo(hr + 1, headY + 1);
                    c.lineTo(hr - 1, headY + hr - 1);
                    c.lineTo(-4, headY + hr - 2);
                    c.closePath();
                    drawInkShape(c, false, "#f8fafc", 1.5);
                }
            } else {
                // Domo bio-orgânico roxo característico de Freeza / Golden Freeza / Cooler 4ª Forma
                const domeCol = isGoldenFreeza ? "#7e22ce" : hair;
                c.beginPath();
                c.ellipse(0, headY - hr + 3.2, hr * 0.68, 4.8, 0, 0, Math.PI * 2);
                drawInkShape(c, isAfterimage, domeCol, 1.6);
                if (!isAfterimage) {
                    c.fillStyle = isGoldenFreeza ? "rgba(254, 240, 138, 0.55)" : "rgba(255, 255, 255, 0.42)";
                    c.beginPath();
                    c.ellipse(2, headY - hr + 2.2, hr * 0.28, 1.8, 0, 0, Math.PI * 2);
                    c.fill();
                }
            }
        } else if (raca.estiloCabelo === "demonio") {
            if (estiloVisual === "super_janemba") {
                // Chifres roxos longos e crista carmesim do Super Janemba
                c.beginPath();
                c.moveTo(-4, headY - hr + 2);
                c.quadraticCurveTo(-13, headY - hr - 17, -7, headY - hr - 24);
                c.quadraticCurveTo(-3, headY - hr - 11, 2, headY - hr + 2);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.7);

                c.beginPath();
                c.moveTo(2, headY - hr + 2);
                c.quadraticCurveTo(10, headY - hr - 15, 13, headY - hr - 20);
                c.quadraticCurveTo(9, headY - hr - 9, 7, headY - hr + 3);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.7);

                if (!isAfterimage) {
                    c.beginPath();
                    c.ellipse(-1, headY - hr + 2, 5.5, 3.2, 0, 0, Math.PI * 2);
                    drawInkShape(c, false, giSec, 1.4);
                }
            } else if (estiloVisual === "yakon") {
                // Cabeça alongada e crista dorsal pontiaguda de Yakon
                c.beginPath();
                c.moveTo(-hr, headY - 2);
                c.lineTo(-hr - 12, headY - hr - 9);
                c.lineTo(-2, headY - hr - 5);
                c.lineTo(hr, headY - 4);
                c.closePath();
                drawInkShape(c, isAfterimage, "#365314", 1.8);
            } else {
                // Chifres demoníacos do Dabura
                c.beginPath();
                c.moveTo(-4, headY - hr + 3);
                c.quadraticCurveTo(-10, headY - hr - 12, -4, headY - hr - 17);
                c.quadraticCurveTo(-2, headY - hr - 8, 1, headY - hr + 3);
                c.closePath();
                drawInkShape(c, isAfterimage, "#1e293b", 1.6);

                c.beginPath();
                c.moveTo(3, headY - hr + 3);
                c.quadraticCurveTo(9, headY - hr - 11, 11, headY - hr - 15);
                c.quadraticCurveTo(7, headY - hr - 6, 7, headY - hr + 4);
                c.closePath();
                drawInkShape(c, isAfterimage, "#1e293b", 1.6);
            }
        } else if (estiloVisual === "capitao_ginyu") {
            // Chifres negros curvos e veias na testa do Capitão Ginyu
            c.beginPath();
            c.moveTo(-6, headY - hr + 2);
            c.quadraticCurveTo(-13, headY - hr - 14, -7, headY - hr - 19);
            c.quadraticCurveTo(-4, headY - hr - 8, 0, headY - hr + 2);
            c.closePath();
            drawInkShape(c, isAfterimage, "#111827", 1.7);

            c.beginPath();
            c.moveTo(2, headY - hr + 2);
            c.quadraticCurveTo(9, headY - hr - 13, 12, headY - hr - 17);
            c.quadraticCurveTo(7, headY - hr - 7, 7, headY - hr + 3);
            c.closePath();
            drawInkShape(c, isAfterimage, "#111827", 1.7);
        } else if (estiloVisual === "recoome") {
            // Cabelo laranja espetado alto do Recoome
            c.beginPath();
            c.moveTo(-6, headY - hr + 3);
            c.lineTo(-9, headY - hr - 15);
            c.lineTo(0, headY - hr - 11);
            c.lineTo(6, headY - hr - 17);
            c.lineTo(8, headY - hr + 2);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (estiloVisual === "burter") {
            // Crânio liso alongado com placas azuis do Burter
            c.beginPath();
            c.ellipse(-1, headY - hr + 2, hr * 0.65, 4.2, 0, 0, Math.PI * 2);
            drawInkShape(c, isAfterimage, "#1d4ed8", 1.6);
        } else if (estiloVisual === "jeice") {
            // Cabelo branco longo e volumoso nas costas do Jeice
            c.beginPath();
            c.moveTo(-2, headY - hr + 1);
            c.quadraticCurveTo(-18, headY - 8, -22, headY + 24);
            c.lineTo(-10, headY + 22);
            c.quadraticCurveTo(-7, headY + 2, 2, headY - 5);
            c.lineTo(8, headY - hr - 3);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (estiloVisual === "guldo") {
            // Cabeça robusta verde do Guldo com brilho sutil
            if (!isAfterimage) {
                c.fillStyle = "rgba(255, 255, 255, 0.28)";
                c.beginPath();
                c.ellipse(-2, headY - hr * 0.55, hr * 0.34, 2.0, -0.2, 0, Math.PI * 2);
                c.fill();
            }
        } else if (estiloVisual === "androide_20") {
            // Cabelo branco longo nas costas + chapéu cônico Red Ribbon do Dr. Gero
            c.beginPath();
            c.moveTo(-5, headY - 2);
            c.quadraticCurveTo(-18, headY + 4, -19, headY + 24);
            c.lineTo(-9, headY + 22);
            c.quadraticCurveTo(-8, headY + 4, -2, headY - 2);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.7);

            c.beginPath();
            c.moveTo(-hr - 2, headY - 4);
            c.lineTo(0, headY - hr - 17);
            c.lineTo(hr + 2, headY - 4);
            c.closePath();
            drawInkShape(c, isAfterimage, "#f97316", 1.8);
            if (!isAfterimage) {
                c.fillStyle = "#dc2626";
                c.fillRect(-4, headY - hr - 4, 8, 5);
                c.fillStyle = "#ffffff";
                c.font = "900 4.5px sans-serif";
                c.fillText("RR", -3, headY - hr);
            }
        } else if (estiloVisual === "androide_19") {
            // Chapéu pontudo Red Ribbon com abas laterais do Androide 19
            c.beginPath();
            c.moveTo(-hr - 3, headY - 2);
            c.lineTo(-hr - 1, headY - hr - 5);
            c.lineTo(0, headY - hr - 15);
            c.lineTo(hr + 1, headY - hr - 5);
            c.lineTo(hr + 3, headY - 2);
            c.closePath();
            drawInkShape(c, isAfterimage, "#f8fafc", 1.8);
            if (!isAfterimage) {
                c.fillStyle = "#111827";
                c.fillRect(-hr - 1, headY - 7, (hr + 1) * 2, 4);
                c.fillStyle = "#dc2626";
                c.fillRect(-4, headY - hr - 4, 8, 5);
            }
        } else if (raca.estiloCabelo === "shin_jin" && !isGokuBlack) {
            if (isTapion) {
                // Moicano alto vermelho estilo Chrono do Tapion
                c.beginPath();
                c.moveTo(-6, headY - hr + 2);
                c.lineTo(-10, headY - hr - 15);
                c.lineTo(-1, headY - hr - 11);
                c.lineTo(3, headY - hr - 20);
                c.lineTo(8, headY - hr - 9);
                c.lineTo(10, headY - 4);
                c.lineTo(2, headY - 7);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.8);
            } else if (estiloVisual === "kibito") {
                // Cabelo branco longo nas costas + topete frontal do Kibito
                c.beginPath();
                c.moveTo(-4, headY - hr + 2);
                c.quadraticCurveTo(-18, headY - 6, -20, headY + 26);
                c.lineTo(-10, headY + 24);
                c.quadraticCurveTo(-8, headY + 4, -2, headY - 4);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.8);

                c.beginPath();
                c.moveTo(-2, headY - hr + 2);
                c.lineTo(6, headY - hr - 8);
                c.lineTo(10, headY - 4);
                c.lineTo(3, headY - 7);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.7);
            } else if (estiloVisual === "zamasu" || isZamasuFundido) {
                // Moicano branco inclinado e afilado do Zamasu / Zamasu Fundido
                const zBoost = isZamasuFundido ? 4 : 0;
                c.beginPath();
                c.moveTo(-4, headY - hr + 2);
                c.lineTo(-11 - zBoost * 0.5, headY - hr - 13 - zBoost);
                c.lineTo(-1, headY - hr - 16 - zBoost);
                c.lineTo(9 + zBoost * 0.3, headY - hr - 10 - zBoost * 0.6);
                c.lineTo(8, headY - 5);
                c.lineTo(1, headY - 8);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.8);
            } else {
                // Moicano branco espetado característico do Shin (Kaiohshin do Leste)
                c.beginPath();
                c.moveTo(-5, headY - hr + 2);
                c.lineTo(-9, headY - hr - 10);
                c.lineTo(-2, headY - hr - 7);
                c.lineTo(2, headY - hr - 15);
                c.lineTo(7, headY - hr - 6);
                c.lineTo(6, headY - 5);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.8);
            }
        } else if (raca.estiloCabelo === "hakaishin") {
            if (estiloVisual === "beerus") {
                // Orelhas longas de gato esfinge do Beerus + argola dourada
                c.beginPath();
                c.moveTo(-6, headY - hr + 3);
                c.lineTo(-12, headY - hr - 18);
                c.lineTo(-3, headY - hr - 4);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.8);

                c.beginPath();
                c.moveTo(0, headY - hr + 2);
                c.lineTo(5, headY - hr - 19);
                c.lineTo(8, headY - hr + 2);
                c.closePath();
                drawInkShape(c, isAfterimage, skin, 1.8);

                if (!isAfterimage) {
                    c.fillStyle = "#f9a8d4";
                    c.beginPath();
                    c.moveTo(2, headY - hr + 1);
                    c.lineTo(4.8, headY - hr - 12);
                    c.lineTo(6.3, headY - hr + 1);
                    c.closePath();
                    c.fill();

                    c.strokeStyle = "#facc15";
                    c.lineWidth = 1.6;
                    c.beginPath();
                    c.arc(-7.5, headY - hr - 6, 2.2, 0, Math.PI * 2);
                    c.stroke();
                }
            } else {
                // Toppo: careca brilhante (calvo canônico)
                if (!isAfterimage) {
                    c.fillStyle = "rgba(255, 255, 255, 0.36)";
                    c.beginPath();
                    c.ellipse(-2, headY - hr * 0.55, hr * 0.36, 2.2, -0.3, 0, Math.PI * 2);
                    c.fill();
                }
            }
        } else if (raca.estiloCabelo === "anjo") {
            if (estiloVisual === "vados") {
                // Cabelo branco alto preso em rabo de cavalo longo da Vados
                c.beginPath();
                c.moveTo(-6, headY - 4);
                c.quadraticCurveTo(-8, headY - hr - 18, 2, headY - hr - 20);
                c.quadraticCurveTo(9, headY - hr - 12, 8, headY - 5);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.8);

                c.beginPath();
                c.moveTo(-7, headY - hr - 6);
                c.quadraticCurveTo(-20, headY - hr - 2, -22, headY + 20);
                c.lineTo(-14, headY + 18);
                c.quadraticCurveTo(-13, headY - 2, -5, headY - 9);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.7);
            } else {
                // Topete branco alto e espiralado característico do Whis
                c.beginPath();
                c.moveTo(-7, headY - 4);
                c.quadraticCurveTo(-9, headY - hr - 18, -1, headY - hr - 27);
                c.quadraticCurveTo(8, headY - hr - 17, 9, headY - 5);
                c.lineTo(2, headY - 9);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.9);
            }
        } else if (raca.estiloCabelo === "tsufurujin") {
            if (estiloVisual === "hatchiyack") {
                // Crista blindada verde/vermelha e gema frontal do Hatchiyack
                c.beginPath();
                c.moveTo(-hr + 1, headY - 4);
                c.lineTo(-hr - 6, headY - hr - 8);
                c.lineTo(0, headY - hr - 14);
                c.lineTo(hr + 3, headY - hr - 4);
                c.lineTo(hr - 1, headY - 4);
                c.closePath();
                drawInkShape(c, isAfterimage, "#15803d", 1.8);
                if (!isAfterimage) {
                    c.fillStyle = "#4ade80";
                    c.beginPath();
                    c.arc(4, headY - hr + 2, 2.8, 0, Math.PI * 2);
                    c.fill();
                }
            } else {
                // Baby Vegeta: cabelo branco espetado (mais alongado/arqueado no Super Baby 2)
                const sb2Boost = isSuperBaby2 ? 6 : 0;
                c.beginPath();
                c.moveTo(-10, headY - 3);
                c.lineTo(-14 - sb2Boost * 0.4, headY - 20 - sb2Boost * 0.5);
                c.lineTo(-6, headY - 17);
                c.lineTo(-3, headY - 28 - sb2Boost);
                c.lineTo(3, headY - 17);
                c.lineTo(10 + sb2Boost * 0.3, headY - 24 - sb2Boost * 0.4);
                c.lineTo(10, headY - 5);
                c.lineTo(4, headY - 9);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.9);
            }
        } else if (estiloVisual === "yamcha") {
            // Cabelo selvagem espetado para os lados e nuca do Yamcha
            c.beginPath();
            c.moveTo(-11, headY - 2);
            c.lineTo(-20, headY - 6);
            c.lineTo(-14, headY - 12);
            c.lineTo(-17, headY - 21);
            c.lineTo(-5, headY - 15);
            c.lineTo(2, headY - 23);
            c.lineTo(9, headY - 11);
            c.lineTo(14, headY - 4);
            c.lineTo(6, headY - 7);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
        } else if (estiloVisual === "yajirobe") {
            // Cabeleira longa e bagunçada caindo nos ombros do Yajirobe
            c.beginPath();
            c.moveTo(-hr - 3, headY + 12);
            c.lineTo(-hr - 6, headY - 4);
            c.lineTo(-8, headY - hr - 5);
            c.lineTo(4, headY - hr - 3);
            c.lineTo(hr + 1, headY - 4);
            c.lineTo(7, headY - 7);
            c.lineTo(-4, headY + 8);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
        } else if (estiloVisual === "chaos") {
            // Chapéu chinês imperial preto/vermelho do Chaos com pompom
            c.beginPath();
            c.moveTo(-hr - 1, headY - 4);
            c.quadraticCurveTo(0, headY - hr - 11, hr + 1, headY - 4);
            c.closePath();
            drawInkShape(c, isAfterimage, "#111827", 1.8);
            if (!isAfterimage) {
                c.fillStyle = "#dc2626";
                c.beginPath();
                c.arc(2, headY - 10, 3.2, 0, Math.PI * 2);
                c.fill();
                c.beginPath();
                c.arc(0, headY - hr - 9, 3.6, 0, Math.PI * 2);
                c.fill();
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.2;
                c.stroke();
            }
        } else if (estiloVisual === "tao_pai_pai") {
            // Cabelo preso + longa trança negra característica do Tao Pai Pai
            c.beginPath();
            c.moveTo(-hr + 1, headY - 2);
            c.quadraticCurveTo(0, headY - hr - 6, hr, headY - 3);
            c.lineTo(3, headY - 8);
            c.closePath();
            drawInkShape(c, isAfterimage, "#0f172a", 1.8);
            c.beginPath();
            c.moveTo(-hr, headY - 2);
            c.quadraticCurveTo(-hr - 12, headY + 6, -hr - 8, headY + 26);
            c.lineTo(-hr - 4, headY + 24);
            c.quadraticCurveTo(-hr - 7, headY + 8, -hr + 2, headY + 2);
            c.closePath();
            drawInkShape(c, isAfterimage, "#0f172a", 1.7);
        } else if (estiloVisual === "general_blue") {
            // Cabelo loiro militar alinhado do General Blue
            c.beginPath();
            c.moveTo(-hr - 1, headY - 1);
            c.lineTo(-hr - 2, headY - hr - 5);
            c.lineTo(1, headY - hr - 8);
            c.lineTo(hr + 2, headY - hr - 2);
            c.lineTo(hr, headY - 5);
            c.lineTo(2, headY - 8);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (estiloVisual === "robo_pilaf") {
            // Chapéu do Imperador Pilaf dentro do domo + antena do robô
            if (!isAfterimage) {
                c.fillStyle = "#111827";
                c.beginPath();
                c.moveTo(-hr * 0.55, headY - 2);
                c.lineTo(0, headY - hr * 0.92);
                c.lineTo(hr * 0.55, headY - 2);
                c.closePath();
                c.fill();
                c.fillStyle = "#3b82f6";
                c.beginPath();
                c.arc(0, headY - hr * 0.95, 2.6, 0, Math.PI * 2);
                c.fill();
            }
        } else if (estiloVisual === "mr_satan") {
            // Cabeleira Afro grande e volumosa do Mr. Satan
            c.beginPath();
            c.arc(-1, headY - 8, hr + 5.5, Math.PI * 0.85, Math.PI * 0.15, false);
            c.quadraticCurveTo(4, headY - 8, -hr - 3, headY - 3);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
        } else if (estiloVisual === "androide_8") {
            // Topo reto clássico estilo Frankenstein do Androide nº 8
            c.beginPath();
            c.moveTo(-hr, headY - 3);
            c.lineTo(-hr - 1, headY - hr - 7);
            c.lineTo(hr + 1, headY - hr - 7);
            c.lineTo(hr, headY - 3);
            c.lineTo(3, headY - 7);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (estiloVisual === "sargento_metalico") {
            // Moicano vermelho alto do Sargento Metálico
            c.beginPath();
            c.moveTo(-6, headY - hr + 2);
            c.lineTo(-8, headY - hr - 13);
            c.lineTo(6, headY - hr - 13);
            c.lineTo(7, headY - hr + 2);
            c.closePath();
            drawInkShape(c, isAfterimage, "#dc2626", 1.9);
        } else if (isUub) {
            // Moicano preto (Uub) / crista branca Majin (Majuub) — ANTES de raca.estiloCabelo === "humano"
            const uubCrestCol = isMajuub ? "#f8fafc" : "#111827";
            c.beginPath();
            c.moveTo(-7, headY - 2);
            c.lineTo(-10, headY - hr - 8);
            c.lineTo(-3, headY - hr - 11);
            c.lineTo(5, headY - hr - 9);
            c.lineTo(8, headY - 4);
            c.lineTo(2, headY - 7);
            c.closePath();
            drawInkShape(c, isAfterimage, uubCrestCol, 1.8);
        } else if (isSuper17) {
            // Cabelo preto longo e liso com franja frontal do Super 17
            c.beginPath();
            c.moveTo(-hr - 2, headY + 14);
            c.quadraticCurveTo(-hr - 4, headY - hr - 5, 1, headY - hr - 4);
            c.quadraticCurveTo(hr + 3, headY - hr - 2, hr + 1, headY - 2);
            c.lineTo(5, headY - 7);
            c.lineTo(-2, headY - 3);
            c.lineTo(-10, headY + 16);
            c.closePath();
            drawInkShape(c, isAfterimage, "#0f172a", 1.9);
        } else if (isOmegaShenron) {
            // Chifres negros grandes e crista dracônica do Syn / Omega Shenron
            const hornReach = isOmegaTransformed ? 19 : 14;
            c.beginPath();
            c.moveTo(-4, headY - hr + 3);
            c.quadraticCurveTo(-hr - 6, headY - hr - hornReach * 0.7, -hr - 10, headY - hr - hornReach);
            c.quadraticCurveTo(-hr - 1, headY - hr - 6, 3, headY - hr + 2);
            c.closePath();
            drawInkShape(c, isAfterimage, "#0f172a", 1.8);
            c.beginPath();
            c.moveTo(2, headY - hr + 2);
            c.quadraticCurveTo(hr + 4, headY - hr - hornReach * 0.65, hr + 8, headY - hr - hornReach * 0.9);
            c.quadraticCurveTo(hr, headY - hr - 4, 7, headY - hr + 3);
            c.closePath();
            drawInkShape(c, isAfterimage, "#0f172a", 1.8);
            if (!isAfterimage) {
                c.fillStyle = "#dc2626";
                c.beginPath();
                c.arc(5, headY - hr + 3, 2.1, 0, Math.PI * 2);
                c.fill();
            }
        } else if (isNuovaShenron || isEisShenron) {
            // Chifres laterais e crista dracônica de Nuova (ouro/vermelho) e Eis (gelo/prata)
            const hornCol = isNuovaShenron ? (isNuovaSolar ? "#fef08a" : "#facc15") : "#e2e8f0";
            c.beginPath();
            c.moveTo(-6, headY - hr + 2);
            c.lineTo(-hr - 7, headY - hr - 12);
            c.lineTo(-1, headY - hr - 3);
            c.lineTo(5, headY - hr - 14);
            c.lineTo(hr - 1, headY - hr + 3);
            c.closePath();
            drawInkShape(c, isAfterimage, hornCol, 1.8);
        } else if (raca.estiloCabelo === "humano") {
            // Careca canônica (Kuririn, Tenshinhan, Mestre Kame) — brilho sutil na cabeça
            if (!isAfterimage) {
                c.fillStyle = "rgba(255, 255, 255, 0.36)";
                c.beginPath();
                c.ellipse(-2, headY - hr * 0.55, hr * 0.35, 2.2, -0.3, 0, Math.PI * 2);
                c.fill();
            }
        } else if (isCell) {
            // Coroa de chifres dupla verde com manchas escuras e gema esmeralda do Cell
            c.beginPath();
            c.moveTo(-hr + 1, headY - 2);
            c.lineTo(-hr - 7, headY - hr - 13);
            c.lineTo(-1, headY - hr - 4);
            c.lineTo(6, headY - hr - 15);
            c.lineTo(hr, headY - 3);
            c.lineTo(2, headY - hr + 3);
            c.closePath();
            drawInkShape(c, isAfterimage, "#16a34a", 1.9);

            if (!isAfterimage) {
                c.fillStyle = "#18181b";
                c.beginPath();
                c.ellipse(0, headY - hr + 2, hr * 0.56, 3.6, 0, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = "#34d399";
                c.beginPath();
                c.arc(4.2, headY - hr + 2.2, 2.3, 0, Math.PI * 2);
                c.fill();
                c.fillStyle = "#14532d";
                c.beginPath();
                c.arc(-6, headY - hr - 5, 1.8, 0, Math.PI * 2);
                c.arc(4, headY - hr - 7, 1.6, 0, Math.PI * 2);
                c.fill();
            }
        } else if (isAndroide13) {
            if (isSuperAndroide13) {
                // Cabelo laranja espetado agressivo do Super Androide 13
                c.beginPath();
                c.moveTo(-11, headY - 2);
                c.lineTo(-18, headY - 16);
                c.lineTo(-8, headY - 14);
                c.lineTo(-5, headY - 27);
                c.lineTo(3, headY - 15);
                c.lineTo(12, headY - 23);
                c.lineTo(10, headY - 4);
                c.closePath();
                drawInkShape(c, isAfterimage, hair, 1.9);
            } else {
                // Boné branco Red Ribbon + aba frontal do Androide 13
                c.beginPath();
                c.arc(0, headY - 4, hr + 1.5, Math.PI, 0);
                c.closePath();
                drawInkShape(c, isAfterimage, "#f8fafc", 1.7);
                c.fillStyle = isAfterimage ? tint : "#dc2626";
                c.fillRect(0, headY - hr + 1, 5.5, 4);
                c.fillStyle = isAfterimage ? tint : "#e2e8f0";
                c.fillRect(2, headY - 5, hr + 5, 3);
            }
        } else if (isAndroide14) {
            // Cabelo escuro puxado para trás do Androide 14
            c.beginPath();
            c.moveTo(-hr, headY - 2);
            c.lineTo(-hr - 2, headY - hr - 5);
            c.lineTo(2, headY - hr - 4);
            c.lineTo(hr, headY - 4);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (isAndroide15) {
            // Chapéu grande branco/roxo do Androide 15
            c.beginPath();
            c.ellipse(0, headY - hr + 2, hr + 7, 3.8, 0, 0, Math.PI * 2);
            drawInkShape(c, isAfterimage, "#f8fafc", 1.6);
            c.beginPath();
            c.rect(-hr * 0.72, headY - hr - 9, hr * 1.44, 10);
            drawInkShape(c, isAfterimage, "#f8fafc", 1.6);
            if (!isAfterimage) {
                c.fillStyle = "#a855f7";
                c.fillRect(-hr * 0.72, headY - hr - 2.5, hr * 1.44, 3);
            }
        } else if (isBojack) {
            // Bandana de pirata + cabelo laranja selvagem do Bojack / Full Power
            const fpBoost = isBojackFP ? 4 : 0;
            c.beginPath();
            c.moveTo(-11, headY - 3);
            c.lineTo(-20 - fpBoost, headY - 14);
            c.lineTo(-9, headY - 13);
            c.lineTo(-10 - fpBoost * 0.4, headY - 26 - fpBoost);
            c.lineTo(0, headY - 16);
            c.lineTo(7, headY - 25 - fpBoost);
            c.lineTo(13, headY - 11);
            c.lineTo(9, headY - 3);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
            if (!isAfterimage) {
                c.fillStyle = "#f59e0b";
                c.fillRect(-hr + 1, headY - 7.5, hr * 1.85, 3.6);
            }
        } else if (estiloVisual === "androide_16") {
            // Moicano reto do Androide 16
            c.beginPath();
            c.moveTo(-7, headY - hr + 3);
            c.lineTo(-8, headY - hr - 10);
            c.lineTo(7, headY - hr - 10);
            c.lineTo(8, headY - hr + 3);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (estiloVisual === "androide_18") {
            // Cabelo loiro curto estilo bob da Androide 18
            c.beginPath();
            c.moveTo(-hr - 2, headY + 4);
            c.quadraticCurveTo(-hr - 3, headY - hr - 4, 0, headY - hr - 3);
            c.quadraticCurveTo(hr + 2, headY - hr - 2, hr, headY - 2);
            c.lineTo(3, headY - 7);
            c.lineTo(-5, headY - 2);
            c.lineTo(-9, headY + 6);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (estiloVisual === "androide_17") {
            // Cabelo liso repartido do Androide 17
            c.beginPath();
            c.moveTo(-hr - 1, headY + 2);
            c.quadraticCurveTo(-hr - 2, headY - hr - 4, 1, headY - hr - 3);
            c.quadraticCurveTo(hr + 2, headY - hr - 2, hr, headY - 3);
            c.lineTo(4, headY - 8);
            c.lineTo(-4, headY - 4);
            c.lineTo(-9, headY + 5);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.8);
        } else if (isNappa) {
            // Nappa: careca musculosa com brilho sutil na cabeça
            if (!isAfterimage) {
                c.fillStyle = "rgba(255, 255, 255, 0.36)";
                c.beginPath();
                c.ellipse(-2, headY - hr * 0.55, hr * 0.36, 2.2, -0.3, 0, Math.PI * 2);
                c.fill();
            }
        } else if (isVegito) {
            // Cabelo espetado do Vegito (chama vertical estilo Vegeta + duas mechas frontais estilo Goku)
            c.beginPath();
            c.moveTo(-10, headY - 2);
            c.lineTo(-17, headY - 17);
            c.lineTo(-8, headY - 16);
            c.lineTo(-5, headY - 29);
            c.lineTo(1, headY - 18);
            c.lineTo(7, headY - 27);
            c.lineTo(10, headY - 12);
            c.lineTo(14, headY - 3);
            c.lineTo(9, headY + 1);
            c.lineTo(7, headY - 6);
            c.lineTo(4, headY + 1);
            c.lineTo(2, headY - 7);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
        } else if (isGogeta || isGogetaSSJ4) {
            // Cabelo espetado do Gogeta (vermelho-fogo em Gogeta SSJ4)
            const gogetaHair = isAfterimage ? tint : (isGogetaSSJ4 ? "#dc2626" : hair);
            c.beginPath();
            c.moveTo(-10, headY - 2);
            c.lineTo(-18, headY - 16);
            c.lineTo(-9, headY - 15);
            c.lineTo(-7, headY - 29);
            c.lineTo(0, headY - 17);
            c.lineTo(7, headY - 25);
            c.lineTo(9, headY - 10);
            c.lineTo(13, headY - 2);
            c.lineTo(8, headY + 3);
            c.lineTo(6, headY - 6);
            c.closePath();
            drawInkShape(c, isAfterimage, gogetaHair, 1.9);
            if (!isAfterimage) {
                c.strokeStyle = "rgba(255, 255, 255, 0.22)";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(1, headY - 22);
                c.lineTo(6, headY - 12);
                c.stroke();
            }
        } else if (isVegetaStyle || isVegetaGT) {
            // Cabelo em chama vertical característico do Vegeta / Vegeta SSJ4 (castanho-escuro)
            const vegHair = isAfterimage ? tint : (isVegetaGTSSJ4 ? "#3f2212" : hair);
            c.beginPath();
            c.moveTo(-10, headY - 3);
            c.lineTo(-14, headY - 19);
            c.lineTo(-7, headY - 17);
            c.lineTo(-4, headY - 27);
            c.lineTo(2, headY - 17);
            c.lineTo(8, headY - 24);
            c.lineTo(10, headY - 5);
            c.lineTo(4, headY - 9);
            c.closePath();
            drawInkShape(c, isAfterimage, vegHair, 1.9);
            if (!isAfterimage) {
                c.strokeStyle = "rgba(255, 255, 255, 0.22)";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(-3, headY - 23);
                c.lineTo(1.5, headY - 14);
                c.lineTo(7, headY - 20);
                c.stroke();
            }
        } else if (isGohanJovem) {
            // Cabelo juvenil espetado do Gohan (Z - Jovem), mais elevado em SSJ2
            const ssj2Boost = (formaNome === "SSJ2") ? 6 : (isGohanJovemSSJ ? 2 : 0);
            c.beginPath();
            c.moveTo(-10, headY - 2);
            c.lineTo(-16, headY - 14 - ssj2Boost * 0.4);
            c.lineTo(-8, headY - 13);
            c.lineTo(-5, headY - 24 - ssj2Boost);
            c.lineTo(2, headY - 14);
            c.lineTo(7, headY - 23 - ssj2Boost * 0.8);
            c.lineTo(10, headY - 8);
            c.lineTo(13, headY - 3);
            c.lineTo(6, headY - 6);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
            if (!isAfterimage) {
                c.strokeStyle = "rgba(255, 255, 255, 0.22)";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(-4, headY - 20 - ssj2Boost * 0.7);
                c.lineTo(1.5, headY - 12);
                c.lineTo(6, headY - 19 - ssj2Boost * 0.6);
                c.stroke();
            }
        } else if (isGohanAdulto) {
            // Cabelo atlético vertical do Gohan (Z - Adulto) com mecha frontal característica
            const spikeBoost = isGohanAdultoSSJ ? 4 : (isGohanMistico ? 5 : 0);
            c.beginPath();
            c.moveTo(-10, headY - 2);
            c.lineTo(-17, headY - 14 - spikeBoost * 0.4);
            c.lineTo(-9, headY - 13);
            c.lineTo(-6, headY - 25 - spikeBoost);
            c.lineTo(1, headY - 15);
            c.lineTo(6, headY - 24 - spikeBoost * 0.85);
            c.lineTo(10, headY - 10);
            c.lineTo(14, headY - 1);
            c.lineTo(8, headY + 4);
            c.lineTo(6, headY - 5);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
            if (!isAfterimage && isGohanMistico) {
                c.strokeStyle = "rgba(226, 232, 240, 0.72)";
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(-4, headY - 21 - spikeBoost * 0.7);
                c.lineTo(0, headY - 14);
                c.lineTo(5, headY - 20 - spikeBoost * 0.6);
                c.stroke();
            } else if (!isAfterimage) {
                c.strokeStyle = "rgba(255, 255, 255, 0.20)";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(-4, headY - 21 - spikeBoost * 0.7);
                c.lineTo(0.5, headY - 13);
                c.lineTo(5, headY - 20 - spikeBoost * 0.6);
                c.stroke();
            }
        } else if (isGohanBeast) {
            // Gohan Beast: cabelo prateado longo muito espetado com mecha frontal longa
            const beastHair = isAfterimage ? tint : (hair || "#e2e8f0");
            c.beginPath();
            c.moveTo(-11, headY - 2);
            c.lineTo(-22, headY - 19);
            c.lineTo(-10, headY - 16);
            c.lineTo(-11, headY - 37);
            c.lineTo(-1, headY - 21);
            c.lineTo(5, headY - 36);
            c.lineTo(9, headY - 17);
            c.lineTo(17, headY - 20);
            c.lineTo(10, headY - 8);
            c.lineTo(15, headY + 2);
            c.lineTo(8, headY + 6);
            c.lineTo(6, headY - 4);
            c.closePath();
            drawInkShape(c, isAfterimage, beastHair, 1.9);
            if (!isAfterimage) {
                c.strokeStyle = "rgba(255, 255, 255, 0.78)";
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(-8, headY - 31);
                c.lineTo(-2, headY - 18);
                c.lineTo(4, headY - 30);
                c.stroke();
            }
        } else if (raca.estiloCabelo === "saiyajin" || isGokuBlack) {
            // Cabelo espetado clássico (Goku / Goku Super / Goku UI / Goku Black / Broly)
            c.beginPath();
            c.moveTo(-11, headY - 2); c.lineTo(-22, headY - 10); c.lineTo(-10, headY - 9);
            c.lineTo(-16, headY - 21); c.lineTo(-3, headY - 13); c.lineTo(3, headY - 24);
            c.lineTo(8, headY - 11); c.lineTo(16, headY - 14); c.lineTo(10, headY - 4);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
            if (!isAfterimage) {
                c.strokeStyle = "rgba(255, 255, 255, 0.24)";
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(2, headY - 21);
                c.lineTo(6.5, headY - 11);
                c.lineTo(13, headY - 13);
                c.stroke();
            }
            if (!isAfterimage && isGokuUIComplete) {
                c.strokeStyle = "rgba(255, 255, 255, 0.85)";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(-12, headY - 18); c.lineTo(-4, headY - 11);
                c.moveTo(3, headY - 21); c.lineTo(7, headY - 10);
                c.stroke();
            }
            if (!isAfterimage && isBardock) {
                // Bandana vermelha icônica na testa do Bardock com pontas atrás
                c.fillStyle = "#dc2626";
                c.strokeStyle = ANIME_INK;
                c.lineWidth = 1.2;
                c.fillRect(-hr + 0.5, headY - 7.2, hr * 1.9, 3.8);
                c.strokeRect(-hr + 0.5, headY - 7.2, hr * 1.9, 3.8);
                c.beginPath();
                c.moveTo(-hr + 1, headY - 6);
                c.lineTo(-hr - 10, headY - 10);
                c.lineTo(-hr - 8, headY - 5);
                c.closePath();
                c.fill();
            }
        } else {
            c.beginPath();
            c.moveTo(-11, headY - 2); c.lineTo(-19, headY - 15); c.lineTo(-8, headY - 12);
            c.lineTo(-5, headY - 25); c.lineTo(4, headY - 14); c.lineTo(13, headY - 19);
            c.lineTo(10, headY - 4);
            c.closePath();
            drawInkShape(c, isAfterimage, hair, 1.9);
            if (!isAfterimage) {
                c.strokeStyle = "rgba(255, 255, 255, 0.20)";
                c.lineWidth = 1.3;
                c.beginPath();
                c.moveTo(-4, headY - 21);
                c.lineTo(3, headY - 12);
                c.lineTo(10, headY - 16);
                c.stroke();
            }
        }

        // Sobreposição cinza-pedra com rachaduras quando Petrificado
        }
        if (isPetrified) {
            c.save();
            c.globalAlpha = 0.72;
            c.fillStyle = "#94a3b8";
            c.beginPath();
            c.ellipse(0, -4, m.shoulderW + 6, 36, 0, 0, Math.PI * 2);
            c.fill();
            c.globalAlpha = 0.92;
            c.strokeStyle = "#334155";
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(-9, -28); c.lineTo(-2, -16); c.lineTo(-7, -4);
            c.moveTo(6, -24); c.lineTo(2, -10); c.lineTo(9, 4);
            c.moveTo(-6, 8); c.lineTo(3, 18); c.lineTo(-2, 28);
            c.stroke();
            c.restore();
        }

        c.restore();
    }

    function renderElasticArm(entity) {
        if (!entity || !entity.elasticArm || entity.elasticArm.length <= 2) return;

        const arm = entity.elasticArm;
        const dx = arm.tipX - arm.originX;
        const dy = arm.tipY - arm.originY;
        const len = Math.hypot(dx, dy);
        if (len < 2) return;

        const angle = Math.atan2(dy, dx);
        const skin = entity.hitFlashTimer > 0 ? "#ffffff" : entity.raca.corPele;
        const detail = entity.hitFlashTimer > 0 ? "#ffffff" : entity.raca.corDetalhe;
        const energyCol = entity.raca.corEnergia;

        ctx.save();
        ctx.translate(arm.originX, arm.originY);
        ctx.rotate(angle);

        const steps = 16;
        const waveAmp = Math.sin(gameState.time * 46) * clamp(len / 48, 1.5, 6.5) * (arm.phase === "volta" ? 1.2 : 0.85);
        const buildWavePath = () => {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                const envelope = Math.sin(t * Math.PI);
                const wy = Math.sin(t * Math.PI * 2.5 - gameState.time * 32) * waveAmp * envelope;
                ctx.lineTo(t * len, wy);
            }
        };

        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        buildWavePath();
        ctx.strokeStyle = "rgba(15, 23, 42, 0.58)";
        ctx.lineWidth = 15;
        ctx.stroke();

        buildWavePath();
        ctx.strokeStyle = skin;
        ctx.lineWidth = 11.5;
        ctx.stroke();

        buildWavePath();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
        ctx.lineWidth = 3.2;
        ctx.stroke();

        const cuffX = Math.max(0, len - 15);
        ctx.fillStyle = detail;
        drawRoundedRectPath(cuffX - 4, -7.5, 8, 15, 3);
        ctx.fill();

        const fistScale = 1 + clamp(len / arm.maxLength, 0, 1) * 0.24;
        ctx.save();
        ctx.translate(len, 0);
        ctx.scale(fistScale, fistScale);

        ctx.fillStyle = skin;
        ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
        ctx.lineWidth = 2;
        drawRoundedRectPath(-8, -10.5, 19, 21, 7);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(3, -7); ctx.lineTo(3, 7);
        ctx.moveTo(7, -5); ctx.lineTo(10, -5);
        ctx.moveTo(7, 0); ctx.lineTo(10, 0);
        ctx.moveTo(7, 5); ctx.lineTo(10, 5);
        ctx.stroke();
        ctx.restore();

        const reachRatio = clamp(len / arm.maxLength, 0, 1);
        const atMaxReach = reachRatio >= 0.88;
        const hitPulse = arm.hitDone && arm.phase === "volta" && arm.elapsed < 0.12;
        if (atMaxReach || hitPulse) {
            const impactAlpha = hitPulse
                ? clamp(1 - arm.elapsed / 0.12, 0.25, 1)
                : clamp((reachRatio - 0.85) / 0.15, 0.25, 0.95);
            const ringR = hitPulse ? (18 + arm.elapsed * 190) : (16 + (reachRatio - 0.85) * 95);

            ctx.save();
            ctx.translate(len + 4, 0);
            ctx.globalAlpha = impactAlpha;

            const burstGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, ringR);
            burstGrad.addColorStop(0, "rgba(255, 255, 255, 0.82)");
            burstGrad.addColorStop(0.55, energyCol);
            burstGrad.addColorStop(1, "rgba(236, 72, 153, 0)");
            ctx.fillStyle = burstGrad;
            ctx.beginPath();
            ctx.arc(0, 0, ringR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, ringR * 0.78, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = energyCol;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, ringR, 0, Math.PI * 2);
            ctx.stroke();

            ctx.restore();
        }

        ctx.restore();
    }

    function renderDynamicHexShield(entity) {
        const isParry = entity.parryTimer > 0 || entity.parrySuccessFlash > 0;
        const isAndroidKinetic = Boolean(entity.raca && entity.raca.estiloRacial && entity.raca.estiloRacial.barreiraCineticaParry);
        const def = entity.defesa;
        const defRatio = entity.defesaMax > 0 ? (def / entity.defesaMax) : 0;
        const lowGuardThresh = (CONFIG.DEFESA_ATIVA && CONFIG.DEFESA_ATIVA.lowGuardThreshold !== undefined)
            ? CONFIG.DEFESA_ATIVA.lowGuardThreshold
            : 0.30;
        const isFragileGuard = !isParry && defRatio < lowGuardThresh;
        const sc = entity.escalaFisica || entity.escalaVisual || 1.0;
        const shieldX = entity.facing * 32 * sc;

        let strokeCol, innerCol, outerCol, pulseFreq, isCracked = false;
        if (isParry) {
            strokeCol = isAndroidKinetic ? "rgba(34, 211, 238, 1.0)" : "rgba(254, 240, 138, 1.0)";
            innerCol = isAndroidKinetic ? "rgba(207, 250, 254, 0.86)" : "rgba(255, 255, 255, 0.86)";
            outerCol = isAndroidKinetic ? "rgba(16, 185, 129, 0.42)" : "rgba(250, 204, 21, 0.38)";
            pulseFreq = 34;
        } else if (isFragileGuard) {
            const warnBlink = 0.5 + 0.5 * Math.sin(gameState.time * 24);
            strokeCol = warnBlink > 0.5 ? "rgba(239, 68, 68, 0.98)" : "rgba(245, 158, 11, 0.98)";
            innerCol = warnBlink > 0.5 ? "rgba(254, 202, 202, 0.58)" : "rgba(253, 230, 138, 0.56)";
            outerCol = warnBlink > 0.5 ? "rgba(220, 38, 38, 0.24)" : "rgba(217, 119, 6, 0.22)";
            pulseFreq = 26;
            isCracked = true;
        } else if (isAndroidKinetic && def >= 40) {
            strokeCol = def >= 80 ? "rgba(16, 185, 129, 0.96)" : "rgba(45, 212, 191, 0.95)";
            innerCol = "rgba(167, 243, 208, 0.54)";
            outerCol = "rgba(6, 182, 212, 0.16)";
            pulseFreq = 14;
        } else if (def >= 80) {
            strokeCol = "rgba(56, 189, 248, 0.96)";
            innerCol = "rgba(186, 230, 253, 0.54)";
            outerCol = "rgba(34, 211, 238, 0.14)";
            pulseFreq = 12;
        } else if (def >= 40) {
            strokeCol = "rgba(251, 146, 60, 0.95)";
            innerCol = "rgba(254, 215, 170, 0.50)";
            outerCol = "rgba(245, 158, 11, 0.14)";
            pulseFreq = 16;
        } else {
            strokeCol = "rgba(239, 68, 68, 0.98)";
            innerCol = "rgba(254, 202, 202, 0.54)";
            outerCol = "rgba(220, 38, 38, 0.18)";
            pulseFreq = 26;
            isCracked = true;
        }

        const shieldPulse = 1 + Math.sin(gameState.time * pulseFreq) * (isParry ? 0.08 : (isCracked ? 0.09 : 0.04));

        ctx.save();
        ctx.translate(shieldX, -4);
        ctx.scale(shieldPulse * sc, shieldPulse * sc);

        const sGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
        sGrad.addColorStop(0, innerCol);
        sGrad.addColorStop(1, outerCol);
        ctx.fillStyle = sGrad;

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const hx = Math.cos(a) * 21;
            const hy = Math.sin(a) * 40;
            if (i === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = isParry ? 4 : (isCracked ? 3 : 2.5);
        ctx.stroke();

        // Grade hexagonal geométrica interna para Barreira Cinética dos Androides
        if (isAndroidKinetic && !isCracked) {
            ctx.save();
            ctx.strokeStyle = isParry ? "rgba(255, 255, 255, 0.85)" : "rgba(52, 211, 153, 0.72)";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const hx = Math.cos(a) * 11;
                const hy = Math.sin(a) * 21;
                if (i === 0) ctx.moveTo(hx, hy);
                else ctx.lineTo(hx, hy);
            }
            ctx.closePath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 21);
                ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 40);
            }
            ctx.stroke();
            ctx.restore();
        }

        if (entity.parryTimer > 0) {
            const parryMax = typeof DA.getParryWindow === "function" ? DA.getParryWindow(entity) : CONFIG.parryJanela;
            const ratio = clamp(entity.parryTimer / parryMax, 0, 1);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, 46, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
            ctx.stroke();
        } else if (isCracked) {
            const crackAlpha = 0.72 + 0.28 * Math.sin(gameState.time * 24);
            ctx.strokeStyle = `rgba(254, 243, 199, ${crackAlpha.toFixed(2)})`;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(-8, -22); ctx.lineTo(2, -6); ctx.lineTo(-6, 8); ctx.lineTo(7, 24);
            ctx.moveTo(2, -6); ctx.lineTo(13, -10);
            ctx.moveTo(-6, 8); ctx.lineTo(-14, 14);
            ctx.stroke();
        }

        ctx.restore();
    }

    function renderCelShadedAuraFlames(c, auraCol, scale, intensity = 1.0, innerCol = "#ffffff") {
        const t = gameState.time || 0;
        const flicker = Math.sin(t * 24) * 5;
        const baseR = 44 * scale;
        const spikes = 10;
        c.save();

        // Camada externa ondulante
        c.globalAlpha = 0.68 * intensity;
        c.beginPath();
        for (let i = 0; i < spikes; i++) {
            const ang = (i / spikes) * Math.PI * 2 - Math.PI * 0.5;
            const wave = Math.sin(t * 28 + i * 2.1) * 9;
            const outerR = baseR + (i % 2 === 0 ? 18 : 8) + wave + flicker * 0.4;
            const px = Math.cos(ang) * outerR * 0.85;
            const py = -8 + Math.sin(ang) * outerR * 1.15;
            if (i === 0) c.moveTo(px, py);
            else c.lineTo(px, py);
            const midAng = ang + Math.PI / spikes;
            const innerR = baseR * 0.68;
            c.lineTo(Math.cos(midAng) * innerR * 0.82, -8 + Math.sin(midAng) * innerR * 1.08);
        }
        c.closePath();
        c.fillStyle = auraCol;
        c.fill();
        c.strokeStyle = "#ffffff";
        c.lineWidth = 2.0;
        c.stroke();

        // Núcleo interno brilhante
        c.globalAlpha = 0.46 * intensity;
        c.beginPath();
        const coreR = baseR * 0.72;
        for (let i = 0; i < spikes; i++) {
            const ang = (i / spikes) * Math.PI * 2 - Math.PI * 0.5 + 0.14;
            const wave = Math.cos(t * 32 + i * 1.9) * 5.5;
            const outerR = coreR + (i % 2 === 0 ? 11 : 5) + wave;
            const px = Math.cos(ang) * outerR * 0.78;
            const py = -7 + Math.sin(ang) * outerR * 1.08;
            if (i === 0) c.moveTo(px, py);
            else c.lineTo(px, py);
            const midAng = ang + Math.PI / spikes;
            const innerR = coreR * 0.66;
            c.lineTo(Math.cos(midAng) * innerR * 0.76, -7 + Math.sin(midAng) * innerR * 1.02);
        }
        c.closePath();
        c.fillStyle = innerCol || "#ffffff";
        c.fill();
        c.restore();
    }

    function renderAerialPropulsion(entity, bodyScale) {
        if (!entity || entity.knockedOut) return;
        if (entity.estado === ESTADOS.CAINDO_ARREMESSO || entity.estado === ESTADOS.AGARRADO) return;
        if (entity.y >= CONFIG.ARENA.GROUND_Y - entity.radius - 4) return;

        const prop = entity.propulsaoAerea !== undefined
            ? entity.propulsaoAerea
            : (entity.personagem ? entity.personagem.propulsaoAerea : null);
        if (!prop) return;

        if (prop === "nuvem_voadora") {
            const isDash = entity.estado === ESTADOS.DASH;
            const bob = Math.sin(gameState.time * 7.5 + (entity.floatPhase || 0)) * 2.2;
            const tailStretch = isDash ? 16 : clamp((entity.speed || 0) / 80, 0, 9);
            const dir = entity.facing || 1;
            ctx.save();
            ctx.translate(0, 30 * bodyScale + bob);
            ctx.scale(dir * bodyScale, bodyScale);

            const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
            glow.addColorStop(0, "rgba(254, 240, 138, 0.52)");
            glow.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.ellipse(0, 0, 34 + tailStretch * 0.4, 15, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(-22 - tailStretch, 4);
            ctx.quadraticCurveTo(-28 - tailStretch * 0.7, -3, -15, -7);
            ctx.quadraticCurveTo(-8, -14, 2, -10);
            ctx.quadraticCurveTo(13, -14, 20, -6);
            ctx.quadraticCurveTo(26, -1, 22, 6);
            ctx.quadraticCurveTo(10, 11, -3, 9);
            ctx.quadraticCurveTo(-15, 11, -22 - tailStretch, 4);
            ctx.closePath();
            ctx.fillStyle = "#facc15";
            ctx.fill();
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.0;
            ctx.stroke();

            ctx.fillStyle = "#fef08a";
            ctx.beginPath();
            ctx.ellipse(3, -5, 13, 4.5, -0.08, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ca8a04";
            ctx.beginPath();
            ctx.ellipse(-2, 6, 15, 2.8, 0, 0, Math.PI);
            ctx.fill();
            ctx.restore();
            return;
        }

        if (prop === "tartaruga_voadora" && (entity.formaIndex || 0) === 0) {
            const spin = gameState.time * (entity.estado === ESTADOS.DASH ? 28 : 18);
            const bob = Math.sin(gameState.time * 8 + (entity.floatPhase || 0)) * 2.0;
            ctx.save();
            ctx.translate(0, 32 * bodyScale + bob);
            ctx.scale(bodyScale, bodyScale);

            // 4 jatos laterais em rotação (Baby Gamera)
            for (let j = 0; j < 4; j++) {
                const a = spin + (j * Math.PI * 0.5);
                const jx = Math.cos(a) * 20;
                const jy = Math.sin(a) * 6.5;
                const flameLen = 7 + Math.sin(gameState.time * 32 + j * 1.7) * 3;
                ctx.fillStyle = j % 2 === 0 ? "#38bdf8" : "#fb923c";
                ctx.beginPath();
                ctx.moveTo(jx - 3, jy);
                ctx.lineTo(jx + Math.cos(a) * flameLen, jy + Math.sin(a) * (flameLen * 0.45) + 6);
                ctx.lineTo(jx + 3, jy);
                ctx.closePath();
                ctx.fill();
            }

            // Casco giratório verde cel-shaded
            ctx.fillStyle = "#16a34a";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, 0, 21, 9.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Aro amarelo do casco
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, 1.5, 19.5, 7.5, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Placas hexagonais girando no topo
            ctx.strokeStyle = "#14532d";
            ctx.lineWidth = 1.4;
            for (let p = 0; p < 3; p++) {
                const pa = spin + p * ((Math.PI * 2) / 3);
                ctx.beginPath();
                ctx.moveTo(0, -1);
                ctx.lineTo(Math.cos(pa) * 14, -1 + Math.sin(pa) * 5.2);
                ctx.stroke();
            }
            ctx.restore();
            return;
        }

        if (prop === "jetpack_capsule" || prop === "jetpack_rr") {
            const isRR = prop === "jetpack_rr";
            const dir = entity.facing || 1;
            const isDash = entity.estado === ESTADOS.DASH;
            const flameFlick = (isDash ? 20 : 12) + Math.sin(gameState.time * 42) * 4;
            ctx.save();
            ctx.scale(dir * bodyScale, bodyScale);
            // Mochila propulsora nas costas
            ctx.fillStyle = isRR ? "#475569" : "#f8fafc";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 1.8;
            ctx.fillRect(-20, -14, 12, 22);
            ctx.strokeRect(-20, -14, 12, 22);
            // Detalhe de marca (Capsule azul vs RR vermelho)
            ctx.fillStyle = isRR ? "#dc2626" : "#2563eb";
            ctx.fillRect(-19, -11, 10, 6);
            // Dois bicos e chamas propulsoras
            for (let t = 0; t < 2; t++) {
                const tx = -17 + t * 6;
                ctx.fillStyle = "#1e293b";
                ctx.fillRect(tx - 2, 8, 4, 4);
                ctx.fillStyle = isRR ? "#ef4444" : "#f97316";
                ctx.beginPath();
                ctx.moveTo(tx - 2.6, 12);
                ctx.lineTo(tx, 12 + flameFlick);
                ctx.lineTo(tx + 2.6, 12);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.moveTo(tx - 1.3, 12);
                ctx.lineTo(tx, 12 + flameFlick * 0.55);
                ctx.lineTo(tx + 1.3, 12);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
            return;
        }

        if (prop === "pilar_voador") {
            const dir = entity.facing || 1;
            const isDash = entity.estado === ESTADOS.DASH;
            const rotPhase = (gameState.time * 16) % (Math.PI * 2);
            ctx.save();
            ctx.translate(0, 32 * bodyScale);
            ctx.scale(dir * bodyScale, bodyScale);
            // Coluna de pedra horizontal sob os pés
            ctx.fillStyle = "#94a3b8";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.roundRect(-28, -5, 56, 11, 4);
            ctx.fill();
            ctx.stroke();
            // Faixa giratória simulando rotação do pilar + linhas de velocidade
            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 1.6;
            const ridgeY = Math.sin(rotPhase) * 3.2;
            ctx.beginPath();
            ctx.moveTo(-24, ridgeY);
            ctx.lineTo(24, ridgeY);
            ctx.stroke();
            ctx.strokeStyle = isDash ? "rgba(248, 250, 252, 0.82)" : "rgba(226, 232, 240, 0.52)";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-32, -2); ctx.lineTo(-46, -2);
            ctx.moveTo(-30, 4); ctx.lineTo(-42, 4);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (prop === "propulsor_mecha" || prop === "botas_jato_rr") {
            const isMecha = prop === "propulsor_mecha";
            const isDash = entity.estado === ESTADOS.DASH;
            const flameLen = (isDash ? 22 : 14) + Math.sin(gameState.time * 40) * 4;
            ctx.save();
            ctx.translate(0, 26 * bodyScale);
            ctx.scale(bodyScale, bodyScale);
            const xOffsets = isMecha ? [-11, 11] : [-9, 9];
            for (const bx of xOffsets) {
                ctx.fillStyle = "#334155";
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.4;
                ctx.fillRect(bx - 4, -2, 8, 5);
                ctx.strokeRect(bx - 4, -2, 8, 5);

                ctx.fillStyle = isMecha ? "#38bdf8" : "#f97316";
                ctx.beginPath();
                ctx.moveTo(bx - 3.6, 3);
                ctx.lineTo(bx, 3 + flameLen);
                ctx.lineTo(bx + 3.6, 3);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.moveTo(bx - 1.7, 3);
                ctx.lineTo(bx, 3 + flameLen * 0.55);
                ctx.lineTo(bx + 1.7, 3);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
    }

    function computeFighterLeanAngle(entity) {
        if (!entity) return 0;
        const st = entity.estado;
        if (st === ESTADOS.HITSTUN || st === ESTADOS.KNOCKBACK ||
            st === ESTADOS.CAINDO_ARREMESSO || st === ESTADOS.AGARRADO ||
            st === ESTADOS.KO || entity.knockedOut) {
            return 0;
        }
        const dir = entity.facing || 1;
        let lean = clamp((entity.vx || 0) / 760, -1, 1) * 0.20;
        if (st === ESTADOS.DASH) {
            lean += dir * 0.14;
        } else if (st === ESTADOS.ATACANDO_J || st === ESTADOS.ATACANDO_K_ELASTICO || st === ESTADOS.AGARRANDO) {
            lean += dir * 0.10;
        } else if (st === ESTADOS.ATACANDO_U_GIRO) {
            lean += dir * 0.14;
        } else if (st === ESTADOS.PREPARANDO_I || st === ESTADOS.DISPARANDO_BEAM || st === ESTADOS.BEAM_CLASH) {
            lean += dir * 0.06;
        }
        return clamp(lean, -0.30, 0.30);
    }

    function resolveCustomSpriteAnimKey(animations, estado, isKnockout) {
        if (!animations) return null;
        if (isKnockout || estado === ESTADOS.KO) {
            if (animations[ESTADOS.KO]) return ESTADOS.KO;
            if (animations.ko) return "ko";
        }
        if (estado && animations[estado]) return estado;
        if (estado === ESTADOS.HITSTUN || estado === ESTADOS.KNOCKBACK || estado === ESTADOS.CAINDO_ARREMESSO || estado === ESTADOS.ATORDOADO) {
            if (animations.hit) return "hit";
        } else if (estado === ESTADOS.CARREGANDO_KI) {
            if (animations.charge) return "charge";
        } else if (estado === ESTADOS.DEFENDENDO) {
            if (animations.guard) return "guard";
        } else if (estado === ESTADOS.DASH) {
            if (animations.dash) return "dash";
        } else if (estado === ESTADOS.PREPARANDO_I || estado === ESTADOS.DISPARANDO_BEAM || estado === ESTADOS.CARREGANDO_GENKI || estado === ESTADOS.LANCANDO_GENKI || estado === ESTADOS.BEAM_CLASH) {
            if (animations.special) return "special";
        } else if (estado === ESTADOS.ATACANDO_U_CARGA || estado === ESTADOS.ATACANDO_U_GIRO) {
            if (animations.heavy) return "heavy";
        } else if (estado === ESTADOS.ATACANDO_J || estado === ESTADOS.ATACANDO_K_ELASTICO || estado === ESTADOS.AGARRANDO) {
            if (animations.attack) return "attack";
        }
        return animations.idle ? "idle" : null;
    }

    function tryRenderCustomSprite(c, entity, isKnockout) {
        const root = typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : null);
        const registry = root && root.DA_CUSTOM_SPRITES;
        if (!registry || !entity) return false;
        const fighterId = (entity.personagem && entity.personagem.id) || entity.estiloVisual || (entity.raca && entity.raca.id);
        const cfg = fighterId ? registry[fighterId] : null;
        if (!cfg || !cfg.img || !cfg.img.complete || !(cfg.img.naturalWidth > 0)) {
            return false;
        }
        const img = cfg.img;
        const fw = cfg.frameWidth || img.naturalWidth;
        const fh = cfg.frameHeight || img.naturalHeight;
        if (fw <= 0 || fh <= 0) return false;

        const anims = cfg.animations || null;
        const animKey = resolveCustomSpriteAnimKey(anims, entity.estado, isKnockout);
        const anim = animKey ? anims[animKey] : null;
        const fps = (anim && anim.fps) || 10;
        const frameCount = Math.max(1, (anim && anim.frames) || 1);
        const frameIdx = frameCount > 1 ? (Math.floor((gameState.time || 0) * fps) % frameCount) : 0;
        const row = (anim && typeof anim.row === "number") ? anim.row : 0;
        const startCol = (anim && typeof anim.col === "number") ? anim.col : 0;
        const sx = (anim && typeof anim.x === "number") ? anim.x + frameIdx * fw : (startCol + frameIdx) * fw;
        const sy = (anim && typeof anim.y === "number") ? anim.y : row * fh;

        // O contexto externo já aplica scale(entity.facing * bodyScale, bodyScale)
        const targetH = cfg.targetHeight || 74;
        const drawH = targetH;
        const drawW = (fw / fh) * drawH;
        c.save();
        if (cfg.flipDefault) {
            c.scale(-1, 1);
        }
        c.drawImage(img, sx, sy, fw, fh, -drawW * 0.5, -drawH * 0.52, drawW, drawH);
        if ((entity.hitFlashTimer || 0) > 0) {
            c.globalAlpha = 0.55;
            c.fillStyle = "#ffffff";
            c.fillRect(-drawW * 0.5, -drawH * 0.52, drawW, drawH);
        }
        c.restore();
        return true;
    }

    function renderFighter(entity) {
        if (!entity) return;
        const bodyScale = entity.escalaVisual || entity.escalaFisica || 1.0;
        const bodyOpts = {
            cabeloLongo: Boolean(entity.cabeloLongo),
            bastaoMagicoAtivo: Boolean((entity.recursoOBuffTimer || 0) > 0 && (entity.recursoOAlcanceMult || 1.0) > 1.05),
            marcaMajin: Boolean(entity.marcaMajin),
            visualCapaBranca: Boolean(entity.visualCapaBranca),
            visualColeteFusao: Boolean(entity.visualColeteFusao),
            visualGiGohan: Boolean(entity.visualGiGohan),
            antenaLonga: Boolean(entity.antenaLonga),
            silhueta: entity.silhueta || "padrao",
            estiloVisual: entity.estiloVisual || (entity.personagem ? entity.personagem.id : entity.raca.id),
            auraAnulaProjK: Boolean(entity.auraAnulaProjK),
            formaNome: entity.formaNome || "BASE",
            formaIndex: entity.formaIndex || 0,
            recursoOBuffAtivo: (entity.recursoOBuffTimer || 0) > 0,
            picoAscensaoAtivo: (entity.picoAscensaoTimer || 0) > 0,
            powerClashActive: Boolean(gameState.powerClash && gameState.powerClash.active),
            esquivaInstintivaForma: Boolean(entity.esquivaInstintivaForma),
            auraKaioken: Boolean(entity.auraKaioken),
            wearLevel: getWearLevel(entity),
            focoTerceiroOlho: (entity.focoTerceiroOlhoTimer || 0) > 0,
            petrificado: (entity.petrificadoTimer || 0) > 0,
            cegado: (entity.cegadoTimer || 0) > 0,
            corrompido: (entity.corrupcaoTimer || 0) > 0
        };

        // Lutador abatido (K.O.): cai e fica deitado na horizontal no chão
        if (entity.knockedOut || entity.estado === ESTADOS.KO) {
            const onGround = entity.y >= CONFIG.ARENA.GROUND_Y - entity.radius - 3 && Math.abs(entity.vy) < 40;
            const drawX = entity.x;
            const drawY = onGround ? (CONFIG.ARENA.GROUND_Y - 12) : entity.y;
            const activeCount = typeof DA.getActiveFighters === "function" ? DA.getActiveFighters().length : 2;
            const downedBodyOpts = (activeCount > 2 && !gameState.matchOver)
                ? { ...bodyOpts, wearLevel: Math.max(bodyOpts.wearLevel || 0, 2) }
                : bodyOpts;

            ctx.save();
            if (activeCount > 2 && !gameState.matchOver) {
                ctx.globalAlpha = 0.68;
            }
            ctx.translate(drawX, drawY);
            if (onGround) {
                ctx.rotate(-entity.facing * (Math.PI * 0.5));
            } else {
                ctx.rotate(entity.tilt + entity.spinAngle);
            }
            ctx.scale(entity.facing * bodyScale, bodyScale);
            if (!tryRenderCustomSprite(ctx, entity, true)) {
                if (entity.hitFlashTimer > 0) {
                    drawFighterBody(entity.raca, ESTADOS.KNOCKBACK, 0, true, "#ffffff", ctx, downedBodyOpts);
                } else {
                    drawFighterBody(entity.raca, ESTADOS.KNOCKBACK, 0, false, null, ctx, downedBodyOpts);
                }
            }
            ctx.restore();
            return;
        }

        const ultSkillForShake = entity.estado === ESTADOS.CARREGANDO_GENKI ? getSkillUltimateVisual(entity) : null;
        const areaChargeJitter = (ultSkillForShake && ultSkillForShake.tipo === "explosao_area")
            ? (entity.iChargeRatio || 0) * 5.0
            : 0;
        const drawX = entity.x + (areaChargeJitter > 0 ? (Math.random() - 0.5) * areaChargeJitter : 0);
        const drawY = entity.y + entity.floatOffsetY + (areaChargeJitter > 0 ? (Math.random() - 0.5) * areaChargeJitter : 0);

        ctx.save();
        ctx.translate(drawX, drawY);

        // Rastro de velocidade em queda (CAINDO_ARREMESSO)
        if (entity.estado === ESTADOS.CAINDO_ARREMESSO) {
            const fallAngle = Math.atan2(entity.vy || 1, entity.vx || 0);
            const streakLen = entity.fallAttackerIsJuggernaut ? 135 : 95;
            ctx.save();
            ctx.rotate(fallAngle);

            const coneGrad = ctx.createLinearGradient(-streakLen, 0, 26, 0);
            coneGrad.addColorStop(0, "rgba(251, 146, 60, 0)");
            coneGrad.addColorStop(0.65, entity.fallAttackerIsJuggernaut ? "rgba(239, 68, 68, 0.45)" : "rgba(251, 146, 60, 0.36)");
            coneGrad.addColorStop(1, "rgba(255, 255, 255, 0.72)");
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(30, 0);
            ctx.lineTo(-streakLen, -28);
            ctx.lineTo(-streakLen * 0.8, 0);
            ctx.lineTo(-streakLen, 28);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
            ctx.lineWidth = 2.2;
            ctx.lineCap = "round";
            for (let s = -1; s <= 1; s++) {
                const offset = s * 18;
                const jitter = ((gameState.time * 420 + s * 37) % 34);
                ctx.beginPath();
                ctx.moveTo(-12 - jitter, offset);
                ctx.lineTo(-streakLen * 0.88 - jitter, offset);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Auras cel-shaded estilo anime
        if (entity.estado === ESTADOS.CARREGANDO_KI || entity.estado === ESTADOS.BEAM_CLASH) {
            const pulse = 1 + Math.sin(gameState.time * 24) * 0.14;
            const outerR = (entity.estado === ESTADOS.BEAM_CLASH ? 84 : 78) * bodyScale * pulse;
            const auraCol = entity.estado === ESTADOS.BEAM_CLASH
                ? (getSkillEspecialVisual(entity).corAura || "#38bdf8")
                : (entity.raca.corAura || "#38bdf8");
            renderCelShadedAuraFlames(ctx, auraCol, bodyScale * 1.12, 1.0);
            const grad = ctx.createRadialGradient(0, -6, 12, 0, -6, outerR);
            grad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
            grad.addColorStop(0.45, auraCol);
            grad.addColorStop(1, "rgba(56, 189, 248, 0)");
            ctx.save();
            ctx.globalAlpha = 0.62;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(0, -8, outerR * 0.85, outerR * 1.12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Androide: Sobrecarga Silenciosa com anéis limpos ciano-esverdeados ao segurar Espaço
            if (entity.estado === ESTADOS.CARREGANDO_KI && entity.raca && entity.raca.id === "androide" && !entity.defesaExausta) {
                ctx.save();
                for (let ring = 0; ring < 2; ring++) {
                    const phase = (gameState.time * 1.8 + ring * 0.5) % 1;
                    const rr = lerp(24 * bodyScale, 68 * bodyScale, phase);
                    ctx.globalAlpha = (1 - phase) * 0.82;
                    ctx.strokeStyle = ring === 0 ? "#22d3ee" : "#34d399";
                    ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.ellipse(0, -4, rr, rr * 0.42, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.restore();
            }
        } else if (entity.estado === ESTADOS.ATACANDO_U_CARGA) {
            const cfgCharge = typeof DA.getPesadoUConfig === "function" ? DA.getPesadoUConfig(entity) : null;
            const chargeVType = (cfgCharge && cfgCharge.visualType) || "meteor_dive";
            const chargeColorMap = {
                meteor_dive: { flame: "#ef4444", outer: "rgba(239, 68, 68, 0.52)", fade: "rgba(239, 68, 68, 0)" },
                mystic_palm: { flame: "#4ade80", outer: "rgba(74, 222, 128, 0.52)", fade: "rgba(74, 222, 128, 0)" },
                majin_ball: { flame: "#f472b6", outer: "rgba(236, 72, 153, 0.52)", fade: "rgba(236, 72, 153, 0)" },
                imperial_pierce: { flame: "#c084fc", outer: "rgba(192, 132, 252, 0.52)", fade: "rgba(192, 132, 252, 0)" },
                kinetic_bash: { flame: "#22d3ee", outer: "rgba(34, 211, 238, 0.52)", fade: "rgba(34, 211, 238, 0)" },
                dragon_palm: { flame: "#facc15", outer: "rgba(56, 189, 248, 0.52)", fade: "rgba(56, 189, 248, 0)" },
                abyssal_slash: { flame: "#9333ea", outer: "rgba(190, 18, 60, 0.55)", fade: "rgba(190, 18, 60, 0)" },
                telekinetic_hold: { flame: "#fde047", outer: "rgba(250, 204, 21, 0.52)", fade: "rgba(250, 204, 21, 0)" },
                hakai_rush: { flame: "#a855f7", outer: "rgba(126, 34, 206, 0.58)", fade: "rgba(88, 28, 135, 0)" },
                staff_pulse: { flame: "#7dd3fc", outer: "rgba(226, 232, 240, 0.55)", fade: "rgba(125, 211, 252, 0)" },
                vengeful_charge: { flame: "#dc2626", outer: "rgba(220, 38, 38, 0.55)", fade: "rgba(220, 38, 38, 0)" },
                power_pole: { flame: "#ef4444", outer: "rgba(250, 204, 21, 0.52)", fade: "rgba(239, 68, 68, 0)" },
                colossus_slam: { flame: "#f59e0b", outer: "rgba(245, 158, 11, 0.58)", fade: "rgba(239, 68, 68, 0)" },
                janemba_cubes: { flame: "#e879f9", outer: "rgba(244, 63, 94, 0.55)", fade: "rgba(56, 189, 248, 0)" },
                dark_dragon: { flame: "#9333ea", outer: "rgba(147, 51, 234, 0.58)", fade: "rgba(15, 23, 42, 0)" },
                brutal_ram: { flame: "#22c55e", outer: "rgba(168, 85, 247, 0.55)", fade: "rgba(34, 197, 94, 0)" }
            };
            const chCol = chargeColorMap[chargeVType] || chargeColorMap.meteor_dive;
            renderCelShadedAuraFlames(ctx, chCol.flame, bodyScale * (0.95 + entity.heavyChargeRatio * 0.25), 0.95);
            const pulse = 1 + Math.sin(gameState.time * 28) * 0.12;
            const outerR = (58 + entity.heavyChargeRatio * 34) * pulse;
            const grad = ctx.createRadialGradient(0, -4, 10, 0, -4, outerR);
            grad.addColorStop(0, "rgba(254, 240, 138, 0.72)");
            grad.addColorStop(0.5, chCol.outer);
            grad.addColorStop(1, chCol.fade);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, -4, outerR, 0, Math.PI * 2);
            ctx.fill();
        } else if (entity.estado === ESTADOS.ATACANDO_U_GIRO) {
            const cfgU = typeof DA.getPesadoUConfig === "function" ? DA.getPesadoUConfig(entity) : null;
            const vType = (cfgU && cfgU.visualType) || entity.activeHeavyUVisual || "meteor_dive";
            const dirAng = Math.atan2(entity.heavyDirY || 0, entity.heavyDirX || entity.facing || 1);

            ctx.save();
            if (vType === "majin_ball") {
                const bounce = 1 + Math.sin(gameState.time * 28) * 0.16;
                const ballR = 54 * bodyScale;
                const bGrad = ctx.createRadialGradient(-10, -10, 6, 0, 0, ballR);
                bGrad.addColorStop(0, "rgba(251, 207, 232, 0.92)");
                bGrad.addColorStop(0.55, "rgba(236, 72, 153, 0.78)");
                bGrad.addColorStop(1, "rgba(157, 23, 77, 0.18)");
                ctx.fillStyle = bGrad;
                ctx.beginPath();
                ctx.ellipse(0, 0, ballR * bounce, ballR / bounce, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#f472b6";
                ctx.lineWidth = 4;
                ctx.stroke();
            } else if (vType === "telekinetic_hold") {
                const pRot = gameState.time * 5.2;
                const pR = 66 * bodyScale;
                ctx.rotate(pRot);
                ctx.strokeStyle = "rgba(253, 224, 71, 0.94)";
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                for (let k = 0; k < 4; k++) {
                    const a = (k * Math.PI) / 2;
                    const px = Math.cos(a) * pR;
                    const py = Math.sin(a) * pR;
                    if (k === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.stroke();
                ctx.strokeStyle = "rgba(254, 249, 195, 0.85)";
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.arc(0, 0, pR * 0.72, 0, Math.PI * 2);
                ctx.stroke();
            } else if (vType === "hakai_rush") {
                const hR = 68 * bodyScale;
                const hGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, hR);
                hGrad.addColorStop(0, "rgba(217, 70, 239, 0.35)");
                hGrad.addColorStop(0.6, "rgba(126, 34, 206, 0.52)");
                hGrad.addColorStop(1, "rgba(59, 7, 100, 0)");
                ctx.fillStyle = hGrad;
                ctx.beginPath();
                ctx.arc(0, 0, hR, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "rgba(192, 38, 211, 0.95)";
                ctx.lineWidth = 5;
                ctx.setLineDash([10, 6]);
                ctx.beginPath();
                ctx.arc(0, 0, hR * 0.88, -gameState.time * 16, -gameState.time * 16 + Math.PI * 1.7);
                ctx.stroke();
                ctx.setLineDash([]);
                for (let hc = 0; hc < 4; hc++) {
                    const ha = -gameState.time * 10 + (hc * Math.PI) * 0.5;
                    const hx = Math.cos(ha) * hR * 0.76;
                    const hy = Math.sin(ha) * hR * 0.76;
                    ctx.fillStyle = hc % 2 === 0 ? "#a855f7" : "#581c87";
                    ctx.fillRect(hx - 4.5, hy - 4.5, 9, 9);
                }
            } else if (vType === "staff_pulse") {
                const sR = 66 * bodyScale;
                const pulse = 1 + Math.sin(gameState.time * 14) * 0.06;
                ctx.strokeStyle = "rgba(226, 232, 240, 0.92)";
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.arc(0, 0, sR * pulse, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = "rgba(125, 211, 252, 0.88)";
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.arc(0, 0, sR * 0.74 * pulse, 0, Math.PI * 2);
                ctx.stroke();
                ctx.rotate(dirAng);
                ctx.strokeStyle = "#bae6fd";
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.moveTo(12, 0);
                ctx.lineTo(sR * 1.15, 0);
                ctx.stroke();
                ctx.fillStyle = "#e0f2fe";
                ctx.beginPath();
                ctx.arc(sR * 1.15, 0, 7, 0, Math.PI * 2);
                ctx.fill();
            } else if (vType === "janemba_cubes") {
                const jR = 70 * bodyScale;
                ctx.strokeStyle = "rgba(190, 18, 60, 0.94)";
                ctx.lineWidth = 5.5;
                ctx.beginPath();
                ctx.arc(0, 0, jR, gameState.time * 22, gameState.time * 22 + Math.PI * 1.4);
                ctx.stroke();
                const cubeCols = ["#e879f9", "#38bdf8", "#fde047", "#f43f5e"];
                for (let c = 0; c < 6; c++) {
                    const a = gameState.time * 11 + (c * Math.PI) / 3;
                    const cx = Math.cos(a) * jR * 0.82;
                    const cy = Math.sin(a) * jR * 0.82;
                    ctx.fillStyle = cubeCols[c % cubeCols.length];
                    ctx.fillRect(cx - 6, cy - 6, 12, 12);
                }
            } else if (vType === "power_pole") {
                ctx.rotate(dirAng);
                drawInkRect(ctx, false, -14, -4.5, 96 * bodyScale, 9, 3, "#ef4444", null, 2);
                ctx.fillStyle = "#fde047";
                ctx.fillRect(72 * bodyScale, -4.5, 10, 9);
                ctx.strokeStyle = "rgba(253, 224, 71, 0.88)";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(76 * bodyScale, 0, 18, -Math.PI * 0.45, Math.PI * 0.45);
                ctx.stroke();
            } else if (vType === "colossus_slam") {
                const cR = 96 * bodyScale;
                ctx.strokeStyle = "rgba(245, 158, 11, 0.95)";
                ctx.lineWidth = 8.5;
                ctx.beginPath();
                ctx.arc(0, 0, cR, gameState.time * 14, gameState.time * 14 + Math.PI * 1.65);
                ctx.stroke();
                ctx.strokeStyle = "rgba(239, 68, 68, 0.88)";
                ctx.lineWidth = 4.5;
                for (let sp = 0; sp < 8; sp++) {
                    const sa = gameState.time * 8 + (sp * Math.PI) / 4;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(sa) * cR * 0.62, Math.sin(sa) * cR * 0.62);
                    ctx.lineTo(Math.cos(sa) * cR * 0.98, Math.sin(sa) * cR * 0.98);
                    ctx.stroke();
                }
            } else if (vType === "brutal_ram") {
                ctx.rotate(dirAng);
                const bR = 76 * bodyScale;
                ctx.fillStyle = "rgba(34, 197, 94, 0.36)";
                ctx.strokeStyle = "rgba(168, 85, 247, 0.95)";
                ctx.lineWidth = 5.5;
                ctx.beginPath();
                ctx.moveTo(bR * 1.05, 0);
                ctx.lineTo(-bR * 0.45, -42 * bodyScale);
                ctx.lineTo(-bR * 0.22, 0);
                ctx.lineTo(-bR * 0.45, 42 * bodyScale);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.strokeStyle = "rgba(74, 222, 128, 0.92)";
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.arc(14 * bodyScale, 0, bR * 0.68, -Math.PI * 0.55, Math.PI * 0.55);
                ctx.stroke();
            } else if (vType === "meteor_dive") {
                ctx.rotate(dirAng);
                const mGrad = ctx.createLinearGradient(-92, 0, 56, 0);
                mGrad.addColorStop(0, "rgba(249, 115, 22, 0)");
                mGrad.addColorStop(0.65, "rgba(251, 146, 60, 0.55)");
                mGrad.addColorStop(1, "rgba(254, 240, 138, 0.94)");
                ctx.fillStyle = mGrad;
                ctx.beginPath();
                ctx.moveTo(62, 0);
                ctx.lineTo(-92, -36);
                ctx.lineTo(-72, 0);
                ctx.lineTo(-92, 36);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = "rgba(253, 224, 71, 0.92)";
                ctx.lineWidth = 4.5;
                ctx.beginPath();
                ctx.arc(0, 0, 58 * bodyScale, -Math.PI * 0.45, Math.PI * 0.45);
                ctx.stroke();
            } else if (vType === "mystic_palm") {
                const mR = 66 * bodyScale;
                ctx.rotate(dirAng);
                ctx.strokeStyle = "rgba(74, 222, 128, 0.94)";
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.ellipse(12 * bodyScale, 0, mR * 0.95, mR * 0.52, 0, -Math.PI * 0.7, Math.PI * 0.7);
                ctx.stroke();
                ctx.strokeStyle = "rgba(187, 247, 208, 0.92)";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(24 * bodyScale, 0, 32 * bodyScale, -Math.PI * 0.55, Math.PI * 0.55);
                ctx.stroke();
            } else if (vType === "imperial_pierce") {
                ctx.rotate(dirAng);
                const iLen = 84 * bodyScale;
                const iGrad = ctx.createLinearGradient(-40, 0, iLen, 0);
                iGrad.addColorStop(0, "rgba(192, 132, 252, 0)");
                iGrad.addColorStop(0.6, "rgba(168, 85, 247, 0.65)");
                iGrad.addColorStop(1, "rgba(248, 250, 252, 0.96)");
                ctx.fillStyle = iGrad;
                ctx.beginPath();
                ctx.moveTo(iLen, 0);
                ctx.lineTo(-42, -20 * bodyScale);
                ctx.lineTo(-24, 0);
                ctx.lineTo(-42, 20 * bodyScale);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = "rgba(248, 250, 252, 0.92)";
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.ellipse(24 * bodyScale, 0, 12, 34 * bodyScale, 0, 0, Math.PI * 2);
                ctx.stroke();
            } else if (vType === "kinetic_bash") {
                const kR = 62 * bodyScale;
                ctx.rotate(gameState.time * 9);
                ctx.strokeStyle = "rgba(34, 211, 238, 0.94)";
                ctx.lineWidth = 4.2;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * Math.PI * 2;
                    const px = Math.cos(a) * kR;
                    const py = Math.sin(a) * kR;
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.stroke();
                ctx.strokeStyle = "rgba(52, 211, 153, 0.92)";
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.arc(0, 0, kR * 0.68, 0, Math.PI * 2);
                ctx.stroke();
            } else if (vType === "dragon_palm") {
                ctx.rotate(dirAng);
                const dR = 62 * bodyScale;
                ctx.strokeStyle = "rgba(250, 204, 21, 0.95)";
                ctx.lineWidth = 5.5;
                ctx.beginPath();
                ctx.arc(16 * bodyScale, 0, dR * 0.78, -Math.PI * 0.58, Math.PI * 0.58);
                ctx.stroke();
                ctx.strokeStyle = "rgba(56, 189, 248, 0.92)";
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.arc(28 * bodyScale, 0, dR * 0.52, -Math.PI * 0.48, Math.PI * 0.48);
                ctx.stroke();
            } else if (vType === "abyssal_slash") {
                const aR = 72 * bodyScale * (entity.raca && entity.raca.estiloRacial && entity.raca.estiloRacial.corteSombrioArcoMult ? entity.raca.estiloRacial.corteSombrioArcoMult : 1.15);
                ctx.rotate(gameState.time * 18);
                ctx.strokeStyle = "rgba(147, 51, 234, 0.95)";
                ctx.lineWidth = 6.5;
                ctx.beginPath();
                ctx.arc(0, 0, aR, 0, Math.PI * 1.15);
                ctx.stroke();
                ctx.strokeStyle = "rgba(225, 29, 72, 0.95)";
                ctx.lineWidth = 4.5;
                ctx.beginPath();
                ctx.arc(0, 0, aR * 0.84, Math.PI, Math.PI * 2.15);
                ctx.stroke();
            } else if (vType === "vengeful_charge") {
                ctx.rotate(dirAng);
                const vR = 66 * bodyScale;
                ctx.strokeStyle = "rgba(220, 38, 38, 0.95)";
                ctx.lineWidth = 5;
                for (let t = -2; t <= 2; t++) {
                    ctx.beginPath();
                    ctx.moveTo(22 * bodyScale, t * 10);
                    ctx.quadraticCurveTo(-24 * bodyScale, t * 18 + Math.sin(gameState.time * 24 + t) * 8, -76 * bodyScale, t * 15);
                    ctx.stroke();
                }
                ctx.strokeStyle = "rgba(248, 113, 113, 0.92)";
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.arc(10 * bodyScale, 0, vR * 0.72, -Math.PI * 0.6, Math.PI * 0.6);
                ctx.stroke();
            } else {
                const spinR = 64 * bodyScale;
                ctx.strokeStyle = "rgba(251, 146, 60, 0.9)";
                ctx.lineWidth = 6.5;
                ctx.beginPath();
                ctx.arc(0, 0, spinR, gameState.time * 20, gameState.time * 20 + Math.PI * 1.5);
                ctx.stroke();
            }
            ctx.restore();
        } else if (entity.estado === ESTADOS.DASH) {
            const angle = Math.atan2(entity.vy, entity.vx);
            ctx.save();
            ctx.rotate(angle);
            const trailGrad = ctx.createLinearGradient(-120, 0, 38, 0);
            trailGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
            trailGrad.addColorStop(0.6, "rgba(56, 189, 248, 0.52)");
            trailGrad.addColorStop(1, "rgba(255, 255, 255, 0.82)");
            ctx.fillStyle = trailGrad;
            ctx.beginPath();
            ctx.moveTo(48, 0); ctx.lineTo(-120, -34); ctx.lineTo(-96, 0); ctx.lineTo(-120, 34);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(240, 249, 255, 0.92)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(18, -36); ctx.quadraticCurveTo(60, 0, 18, 36);
            ctx.stroke();
            ctx.restore();
        } else if (entity.estado !== ESTADOS.CAINDO_ARREMESSO && !(entity.propulsaoAerea && entity.estado !== ESTADOS.CARREGANDO_KI)) {
            const pulse = 1 + Math.sin(gameState.time * 9) * 0.08;
            const r = 46 * pulse;
            const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, r);
            grad.addColorStop(0, entity === gameState.player ? "rgba(56, 189, 248, 0.24)" : "rgba(236, 72, 153, 0.24)");
            grad.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
        }

        const hasTransformAura = (entity.formaIndex || 0) > 0;
        const charId = entity.personagem ? entity.personagem.id : "";
        const formaStr = entity.formaNome || "BASE";
        const isGohanAdultoMystic = Boolean(
            charId === "gohan_adulto" &&
            (formaStr === "MÍSTICO" || formaStr === "ULTIMATE")
        );
        const isGokuUICompleteAura = Boolean(
            charId === "goku_ui" &&
            (hasTransformAura || formaStr.includes("INSTINTO") || entity.esquivaInstintivaForma)
        );
        const isBlueKaiokenAura = Boolean(
            entity.auraKaioken && (hasTransformAura || charId === "goku_super")
        );
        const isVegetaBlueEvoAura = Boolean(
            charId === "vegeta_super" && formaStr === "BLUE EVOLUTION"
        );
        const isGokuBlackRoseAura = Boolean(
            charId === "goku_black" && (hasTransformAura || formaStr.includes("ROS"))
        );
        const isGohanBeastFuriaAura = Boolean(
            charId === "gohan_beast" && (entity.recursoOBuffTimer || 0) > 0
        );
        const isJirenFullPowerAura = Boolean(
            charId === "jiren" && (hasTransformAura || formaStr.includes("FULL"))
        );
        const isZamasuFundidoCorruptedAura = Boolean(
            charId === "zamasu_fundido" && (hasTransformAura || formaStr.includes("CORROMP"))
        );
        const isFusionBlueAura = Boolean(
            (charId === "vegito_super" || charId === "gogeta_super") && (hasTransformAura || formaStr.includes("BLUE"))
        );
        const isUltraEgoAura = Boolean(
            charId === "vegeta_ultra_ego" || formaStr.includes("ULTRA EGO") || formaStr.includes("EGO")
        );
        const isSSJ2Or3Aura = Boolean(
            formaStr.includes("SSJ2") || formaStr.includes("SSJ3") || formaStr.includes("MAJIN")
        );
        const isSaiyanBlueAura = Boolean(
            (charId === "goku_super" || charId === "vegeta_super") &&
            (formaStr === "SSJ BLUE" || formaStr === "BLUE KAIOKEN" || formaStr === "BLUE EVOLUTION")
        );
        const isBeastOrUIOrBlueOrEgo = Boolean(
            isGokuUICompleteAura || isSaiyanBlueAura || isFusionBlueAura ||
            isBlueKaiokenAura || isVegetaBlueEvoAura || isGohanBeastFuriaAura ||
            charId === "gohan_beast" || isUltraEgoAura
        );
        if ((entity.temRaiosAura || hasTransformAura || entity.recursoOBuffTimer > 0 || entity.picoAscensaoTimer > 0 || charId === "gohan_beast" || charId === "zamasu_fundido" || isUltraEgoAura) &&
            entity.estado !== ESTADOS.CARREGANDO_KI &&
            entity.estado !== ESTADOS.BEAM_CLASH &&
            entity.estado !== ESTADOS.ATACANDO_U_CARGA) {
            if (isBlueKaiokenAura) {
                renderCelShadedAuraFlames(ctx, "#dc2626", bodyScale * 1.12, 0.88, "#fecaca");
                renderCelShadedAuraFlames(ctx, "#06b6d4", bodyScale * 0.92, 0.80, "#e0f2fe");
            } else {
                const auraIntensity = (isGohanAdultoMystic || isGokuUICompleteAura || isJirenFullPowerAura || isGohanBeastFuriaAura || isZamasuFundidoCorruptedAura || isFusionBlueAura || isUltraEgoAura)
                    ? 0.92
                    : (entity.picoAscensaoTimer > 0 ? 0.88 : (entity.temRaiosAura ? 0.70 : (charId === "gohan_beast" || charId === "zamasu_fundido" ? 0.44 : 0.48)));
                const auraCol = isUltraEgoAura
                    ? "#9333ea"
                    : (isGohanAdultoMystic
                        ? "#f8fafc"
                        : (isGokuUICompleteAura
                            ? "#bae6fd"
                            : (isFusionBlueAura
                                ? "#38bdf8"
                                : (isZamasuFundidoCorruptedAura
                                    ? "#9333ea"
                                    : (charId === "zamasu_fundido"
                                        ? "#f8fafc"
                                        : (isGohanBeastFuriaAura
                                            ? "#ef4444"
                                            : (charId === "gohan_beast"
                                                ? "#9333ea"
                                                : (isJirenFullPowerAura
                                                    ? "#dc2626"
                                                    : (isGokuBlackRoseAura ? "#ec4899" : (entity.raca.corAura || "#fde047"))))))))));
                const innerCoreCol = isUltraEgoAura
                    ? "#f0abfc"
                    : (isGohanBeastFuriaAura || charId === "gohan_beast"
                        ? "#fecdd3"
                        : (isFusionBlueAura || isSaiyanBlueAura ? "#e0f2fe" : "#ffffff"));
                renderCelShadedAuraFlames(ctx, auraCol, bodyScale * (isGohanAdultoMystic || isGokuUICompleteAura || isJirenFullPowerAura || isZamasuFundidoCorruptedAura || isUltraEgoAura ? 1.04 : 0.94), auraIntensity, innerCoreCol);
                if (isGohanBeastFuriaAura) {
                    renderCelShadedAuraFlames(ctx, "#9333ea", bodyScale * 0.86, 0.68, "#f5d0fe");
                } else if (isZamasuFundidoCorruptedAura) {
                    renderCelShadedAuraFlames(ctx, "#c084fc", bodyScale * 0.88, 0.70, "#f5d0fe");
                }
            }
        }

        // Faíscas ascendentes de Ki para SSJ2 / SSJ3 / Blue / Instinto Superior / Beast / Ultra Ego
        if ((isSSJ2Or3Aura || isBeastOrUIOrBlueOrEgo) && entity.estado !== ESTADOS.CAINDO_ARREMESSO) {
            const sparkCol = isUltraEgoAura
                ? "#e879f9"
                : (isGohanBeastFuriaAura || charId === "gohan_beast"
                    ? "#fb7185"
                    : (isGokuUICompleteAura
                        ? "#e0f2fe"
                        : (isFusionBlueAura || isSaiyanBlueAura || isVegetaBlueEvoAura ? "#7dd3fc" : "#fef08a")));
            ctx.save();
            ctx.fillStyle = sparkCol;
            for (let sp = 0; sp < 6; sp++) {
                const phase = ((gameState.time * 1.9 + sp * 0.167) % 1);
                const sx = Math.sin(sp * 2.7 + gameState.time * 2.5) * 34 * bodyScale;
                const sy = lerp(26, -56, phase) * bodyScale;
                const sr = (1 - phase) * 2.6 * bodyScale;
                ctx.globalAlpha = (1 - phase) * 0.85;
                ctx.beginPath();
                ctx.arc(sx, sy, Math.max(0.8, sr), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Aura cristalina com partículas ascendentes (Goku Instinto Superior Completo)
        if (isGokuUICompleteAura) {
            const uiPulse = 1 + Math.sin(gameState.time * 18) * 0.08;
            const uiR = 68 * bodyScale * uiPulse;
            ctx.save();
            const uiGrad = ctx.createRadialGradient(0, -6, 10, 0, -6, uiR);
            uiGrad.addColorStop(0, "rgba(255, 255, 255, 0.78)");
            uiGrad.addColorStop(0.45, "rgba(186, 230, 253, 0.42)");
            uiGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
            ctx.fillStyle = uiGrad;
            ctx.beginPath();
            ctx.ellipse(0, -6, uiR * 0.88, uiR * 1.18, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#ffffff";
            ctx.fillStyle = "rgba(224, 242, 254, 0.90)";
            ctx.lineWidth = 1.3;
            for (let sh = 0; sh < 7; sh++) {
                const phase = (gameState.time * 2.1 + sh * 0.143) % 1;
                const sx = Math.sin(sh * 2.3 + gameState.time * 3.4) * 32 * bodyScale;
                const sy = lerp(30, -60, phase) * bodyScale;
                const sz = (1 - phase) * 5.0 * bodyScale;
                ctx.globalAlpha = (1 - phase) * 0.88;
                ctx.beginPath();
                ctx.moveTo(sx, sy - sz * 1.6);
                ctx.lineTo(sx + sz * 0.75, sy);
                ctx.lineTo(sx, sy + sz * 1.6);
                ctx.lineTo(sx - sz * 0.75, sy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        }

        // Brilho carmesim externo em Goku Blue Kaioken + calor ardente em Jiren Full Power
        if (isBlueKaiokenAura) {
            const kPulse = 1 + Math.sin(gameState.time * 24) * 0.08;
            ctx.save();
            ctx.strokeStyle = "rgba(239, 68, 68, 0.88)";
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.ellipse(0, -6, 52 * bodyScale * kPulse, 62 * bodyScale * kPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        } else if (isJirenFullPowerAura) {
            const jPulse = 1 + Math.sin(gameState.time * 20) * 0.10;
            const jR = 72 * bodyScale * jPulse;
            ctx.save();
            const jGrad = ctx.createRadialGradient(0, -6, 12, 0, -6, jR);
            jGrad.addColorStop(0, "rgba(254, 240, 138, 0.36)");
            jGrad.addColorStop(0.5, "rgba(239, 68, 68, 0.44)");
            jGrad.addColorStop(1, "rgba(220, 38, 38, 0)");
            ctx.fillStyle = jGrad;
            ctx.beginPath();
            ctx.ellipse(0, -6, jR * 0.94, jR * 1.15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (isGokuBlackRoseAura && (entity.estado === ESTADOS.ATACANDO_J || entity.estado === ESTADOS.ATACANDO_U_GIRO || entity.estado === ESTADOS.PREPARANDO_I)) {
            ctx.save();
            ctx.strokeStyle = "rgba(244, 114, 182, 0.90)";
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.arc(entity.facing * 12, -6, 54 * bodyScale, -0.7, 0.7);
            ctx.stroke();
            ctx.restore();
        }

        // Aura branca cristalina intensa exclusiva de Gohan Místico / Ultimate
        if (isGohanAdultoMystic) {
            const mPulse = 1 + Math.sin(gameState.time * 16) * 0.08;
            const mR = 64 * bodyScale * mPulse;
            ctx.save();
            const mGrad = ctx.createRadialGradient(0, -6, 10, 0, -6, mR);
            mGrad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
            mGrad.addColorStop(0.5, "rgba(224, 242, 254, 0.36)");
            mGrad.addColorStop(1, "rgba(248, 250, 252, 0)");
            ctx.fillStyle = mGrad;
            ctx.beginPath();
            ctx.ellipse(0, -6, mR * 0.86, mR * 1.16, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
            ctx.fillStyle = "rgba(224, 242, 254, 0.85)";
            ctx.lineWidth = 1.4;
            for (let sh = 0; sh < 5; sh++) {
                const phase = (gameState.time * 1.9 + sh * 0.2) % 1;
                const sx = Math.sin(sh * 2.1 + gameState.time * 3) * 28 * bodyScale;
                const sy = lerp(26, -54, phase) * bodyScale;
                const sz = (1 - phase) * 5.2 * bodyScale;
                ctx.globalAlpha = (1 - phase) * 0.82;
                ctx.beginPath();
                ctx.moveTo(sx, sy - sz * 1.6);
                ctx.lineTo(sx + sz * 0.8, sy);
                ctx.lineTo(sx, sy + sz * 1.6);
                ctx.lineTo(sx - sz * 0.8, sy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        }

        // Sinais visuais sutis de Zenkai (Saiyajin <50% e <25% HP) e Sobrevivência Imperial (Icejin <25% HP)
        if (entity.raca && entity.raca.id === "freeza" && entity.hpMax > 0 && (entity.hp / entity.hpMax) < 0.25) {
            const fPulse = 1 + Math.sin(gameState.time * 18) * 0.08;
            const fR = 56 * bodyScale * fPulse;
            ctx.save();
            ctx.globalAlpha = 0.42;
            const fGrad = ctx.createRadialGradient(0, -4, 8, 0, -4, fR);
            fGrad.addColorStop(0, "rgba(245, 208, 254, 0.72)");
            fGrad.addColorStop(0.58, "rgba(168, 85, 247, 0.42)");
            fGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = fGrad;
            ctx.beginPath();
            ctx.ellipse(0, -4, fR * 0.88, fR * 1.12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        if (entity.raca && entity.raca.id === "saiyajin" && entity.hpMax > 0) {
            const zRatio = entity.hp / entity.hpMax;
            if (zRatio < 0.50) {
                const isMaxZenkai = zRatio < 0.25;
                const zPulse = 1 + Math.sin(gameState.time * (isMaxZenkai ? 22 : 14)) * 0.08;
                const zR = (isMaxZenkai ? 62 : 52) * bodyScale * zPulse;
                ctx.save();
                ctx.globalAlpha = isMaxZenkai ? 0.52 : 0.28;
                const zGrad = ctx.createRadialGradient(0, -4, 10, 0, -4, zR);
                zGrad.addColorStop(0, isMaxZenkai ? "rgba(254, 240, 138, 0.78)" : "rgba(253, 224, 71, 0.46)");
                zGrad.addColorStop(0.6, isMaxZenkai ? "rgba(249, 115, 22, 0.46)" : "rgba(250, 204, 21, 0.22)");
                zGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = zGrad;
                ctx.beginPath();
                ctx.ellipse(0, -4, zR * 0.88, zR * 1.12, 0, 0, Math.PI * 2);
                ctx.fill();
                if (isMaxZenkai) {
                    ctx.strokeStyle = "rgba(253, 224, 71, 0.78)";
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.ellipse(0, -4, 44 * bodyScale * zPulse, 52 * bodyScale * zPulse, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.restore();
            }
        }

        // Brilho / Anel do Pico de Ascensão [O] (4.0s)
        if (entity.picoAscensaoTimer > 0) {
            const maxPico = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.picoAscensaoDuracao) || 4.0;
            const picoRatio = clamp(entity.picoAscensaoTimer / maxPico, 0, 1);
            const picoPulse = 1 + Math.sin(gameState.time * 22) * 0.07;
            const picoR = 56 * bodyScale * picoPulse;
            ctx.save();
            ctx.globalAlpha = 0.28 + picoRatio * 0.48;
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, -4, picoR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * picoRatio);
            ctx.stroke();
            ctx.restore();
        }

        // Brilho/aura sutil pós-teleporte (janela de 1.0s do buff tático)
        if (entity.postTeleportTimer > 0) {
            const maxDur = (CONFIG.BONUS_TATICOS && CONFIG.BONUS_TATICOS.posTeleporteDuracao) || 1.0;
            const ratio = clamp(entity.postTeleportTimer / maxDur, 0, 1);
            const tpPulse = 1 + Math.sin(gameState.time * 18) * 0.06;
            const haloR = 54 * tpPulse;

            ctx.save();
            ctx.globalAlpha = 0.22 + ratio * 0.42;
            const tpGrad = ctx.createRadialGradient(0, -4, 14, 0, -4, haloR);
            tpGrad.addColorStop(0, "rgba(186, 230, 253, 0.55)");
            tpGrad.addColorStop(0.6, "rgba(56, 189, 248, 0.28)");
            tpGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
            ctx.fillStyle = tpGrad;
            ctx.beginPath();
            ctx.ellipse(0, -4, haloR * 0.88, haloR * 1.05, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#a5f3fc";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -4, 46, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
            ctx.stroke();
            ctx.restore();
        }

        // Brilho de buff do recurso [O] (Pico de Açúcar / Explosão de Ki / Sobrecarga de Ódio / Fúria Beast)
        if (entity.recursoOBuffTimer > 0) {
            const buffPulse = 1 + Math.sin(gameState.time * 16) * 0.09;
            const buffR = 58 * bodyScale * buffPulse;
            const isHatchiyackBuff = entity.personagem && entity.personagem.id === "hatchiyack";
            const isBeastBuff = entity.personagem && entity.personagem.id === "gohan_beast";
            const buffCol = entity.personagem && entity.personagem.id === "majin_duu"
                ? "rgba(244, 114, 182, 0.45)"
                : (isBeastBuff
                    ? "rgba(225, 29, 72, 0.52)"
                    : (isHatchiyackBuff ? "rgba(220, 38, 38, 0.48)" : "rgba(250, 204, 21, 0.42)"));
            ctx.save();
            const bGrad = ctx.createRadialGradient(0, -4, 12, 0, -4, buffR);
            bGrad.addColorStop(0, "rgba(255, 255, 255, 0.35)");
            bGrad.addColorStop(0.55, buffCol);
            bGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.fillStyle = bGrad;
            ctx.beginPath();
            ctx.arc(0, -4, buffR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = entity.personagem && entity.personagem.id === "majin_duu"
                ? "#f472b6"
                : (isBeastBuff ? "#c084fc" : (isHatchiyackBuff ? "#4ade80" : "#fde047"));
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -4, 48 * bodyScale, gameState.time * 5, gameState.time * 5 + Math.PI * 1.1);
            ctx.stroke();
            ctx.restore();
        }

        // Indicador visual de Lentidão Temporal (Retrocesso Temporal - Whis)
        if ((entity.lentidaoTemporalTimer || 0) > 0) {
            const slowPulse = 1 + Math.sin(gameState.time * 8) * 0.05;
            ctx.save();
            ctx.strokeStyle = "rgba(125, 211, 252, 0.86)";
            ctx.lineWidth = 2.4;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.ellipse(0, -4, 47 * bodyScale * slowPulse, 55 * bodyScale * slowPulse, gameState.time * 1.4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = "rgba(253, 224, 71, 0.78)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, -4, 38 * bodyScale, -Math.PI * 0.5, -Math.PI * 0.5 + gameState.time * 1.8);
            ctx.stroke();
            ctx.restore();
        }

        // Raios elétricos periódicos na aura (SSJ2, SSJ3, Blue, Instinto Superior, Beast, Ultra Ego, Kaioken)
        if (entity.temRaiosAura || isUltraEgoAura || (isBeastOrUIOrBlueOrEgo && (hasTransformAura || entity.estado === ESTADOS.CARREGANDO_KI))) {
            const tick = Math.floor(gameState.time * 18);
            const isCellOrGohanLightning = Boolean(
                entity.personagem &&
                (entity.personagem.id === "gohan_jovem" || entity.personagem.id === "cell")
            );
            const boltCol = entity.auraKaioken
                ? "#fca5a5"
                : (isUltraEgoAura
                    ? "#e879f9"
                    : (isVegetaBlueEvoAura || isFusionBlueAura || isSaiyanBlueAura
                        ? "#60a5fa"
                        : (isGokuUICompleteAura
                            ? "#e0f2fe"
                            : (isGohanBeastFuriaAura || charId === "gohan_beast"
                                ? "#f43f5e"
                                : (isGokuBlackRoseAura
                                    ? "#f472b6"
                                    : (isJirenFullPowerAura
                                        ? "#fb923c"
                                        : (isGohanAdultoMystic
                                            ? "#e0f2fe"
                                            : (isCellOrGohanLightning
                                                ? "#7dd3fc"
                                                : (entity.raca && entity.raca.corAura === "#22c55e" ? "#bbf7d0" : "#fef08a")))))))));
            ctx.save();
            ctx.strokeStyle = boltCol;
            ctx.lineWidth = 2.0;
            ctx.lineCap = "round";
            ctx.globalAlpha = 0.88;
            for (let b = 0; b < 3; b++) {
                const seed = tick * 13 + b * 7 + (entity === gameState.enemy ? 31 : 0);
                if (seed % 4 === 0) continue;
                const ang = ((seed * 1.618) % (Math.PI * 2));
                const rStart = (28 + (seed % 12)) * bodyScale;
                const rMid = rStart + 14 * bodyScale;
                const rEnd = rStart + 28 * bodyScale;
                const midAng = ang + ((seed % 2 === 0) ? 0.28 : -0.28);
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * rStart, -4 + Math.sin(ang) * rStart);
                ctx.lineTo(Math.cos(midAng) * rMid, -4 + Math.sin(midAng) * rMid);
                ctx.lineTo(Math.cos(ang) * rEnd, -4 + Math.sin(ang) * rEnd);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Aura dourada do Foco do Terceiro Olho (Tenshinhan) e Corrupção Sombria (Demônios)
        if ((entity.focoTerceiroOlhoTimer || 0) > 0) {
            const fPulse = 1 + Math.sin(gameState.time * 22) * 0.08;
            ctx.save();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2.4;
            ctx.globalAlpha = 0.78;
            ctx.beginPath();
            ctx.arc(entity.facing * 6, -30 * bodyScale, 12 * fPulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.corrupcaoTimer || 0) > 0) {
            const cPulse = 1 + Math.sin(gameState.time * 14) * 0.07;
            ctx.save();
            ctx.strokeStyle = "rgba(126, 34, 206, 0.78)";
            ctx.lineWidth = 3;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.ellipse(0, -4, 46 * bodyScale * cPulse, 54 * bodyScale * cPulse, gameState.time * 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.erosaoHakaiTimer || 0) > 0) {
            const hPulse = 1 + Math.sin(gameState.time * 18) * 0.08;
            ctx.save();
            ctx.strokeStyle = "rgba(168, 85, 247, 0.88)";
            ctx.lineWidth = 3.2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.ellipse(0, -4, 49 * bodyScale * hPulse, 57 * bodyScale * hPulse, -gameState.time * 2.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.corpoImortalTimer || 0) > 0) {
            const iPulse = 1 + Math.sin(gameState.time * 14) * 0.08;
            const iRad = 58 * bodyScale * iPulse;
            ctx.save();
            const iGrad = ctx.createRadialGradient(0, -4, 12, 0, -4, iRad);
            iGrad.addColorStop(0, "rgba(254, 249, 195, 0.34)");
            iGrad.addColorStop(0.55, "rgba(74, 222, 128, 0.36)");
            iGrad.addColorStop(1, "rgba(74, 222, 128, 0)");
            ctx.fillStyle = iGrad;
            ctx.beginPath();
            ctx.ellipse(0, -4, iRad * 0.90, iRad * 1.12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(253, 224, 71, 0.78)";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, -4, 45 * bodyScale * iPulse, 54 * bodyScale * iPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.instintoDestruidorTimer || 0) > 0 || (typeof DA.isHakaiAuraCancelingK === "function" && DA.isHakaiAuraCancelingK(entity))) {
            const dPulse = 1 + Math.sin(gameState.time * 22) * 0.09;
            const dRad = 60 * bodyScale * dPulse;
            ctx.save();
            const dGrad = ctx.createRadialGradient(0, -4, 14, 0, -4, dRad);
            dGrad.addColorStop(0, "rgba(240, 171, 252, 0.32)");
            dGrad.addColorStop(0.55, "rgba(126, 34, 206, 0.45)");
            dGrad.addColorStop(1, "rgba(88, 28, 135, 0)");
            ctx.fillStyle = dGrad;
            ctx.beginPath();
            ctx.ellipse(0, -4, dRad * 0.92, dRad * 1.14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(217, 70, 239, 0.85)";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, -4, 48 * bodyScale * dPulse, 56 * bodyScale * dPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.janembaBlocosBuffTimer || 0) > 0) {
            ctx.save();
            for (let c = 0; c < 4; c++) {
                const a = gameState.time * 5 + (c * Math.PI * 0.5);
                const cx = Math.cos(a) * 44 * bodyScale;
                const cy = -4 + Math.sin(a) * 32 * bodyScale;
                ctx.fillStyle = c % 2 === 0 ? "#e879f9" : "#38bdf8";
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.4;
                ctx.fillRect(cx - 4, cy - 4, 8, 8);
                ctx.strokeRect(cx - 4, cy - 4, 8, 8);
            }
            ctx.restore();
        }

        // Visual Anti-Bola de Neve: lutador (ou equipe) com 5 ou 6 esferas exibe aura dourada e esferas orbitando
        const heldListForAura = (gameState.dbTeamBalls && Array.isArray(gameState.dbTeamBalls[entity.team || "A"]))
            ? gameState.dbTeamBalls[entity.team || "A"]
            : (Array.isArray(entity.dragonBallsHeld) ? entity.dragonBallsHeld : []);
        if (gameState.dragonBallMode && heldListForAura.length >= 5) {
            const heldCount = heldListForAura.length;
            const dbPulse = 1 + Math.sin(gameState.time * 12) * 0.10;
            const dbAuraR = (heldCount >= 6 ? 64 : 56) * bodyScale * dbPulse;
            ctx.save();
            const dbGrad = ctx.createRadialGradient(0, -4, 12, 0, -4, dbAuraR);
            dbGrad.addColorStop(0, "rgba(254, 240, 138, 0.42)");
            dbGrad.addColorStop(0.55, "rgba(245, 158, 11, 0.30)");
            dbGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
            ctx.fillStyle = dbGrad;
            ctx.beginPath();
            ctx.ellipse(0, -4, dbAuraR * 0.9, dbAuraR * 1.1, 0, 0, Math.PI * 2);
            ctx.fill();

            const orbTotal = Math.min(heldCount, 7);
            for (let k = 0; k < orbTotal; k++) {
                const ang = gameState.time * 2.6 + (k / orbTotal) * Math.PI * 2;
                const ox = Math.cos(ang) * 40 * bodyScale;
                const oy = 6 + Math.sin(ang) * 14 * bodyScale;
                ctx.fillStyle = "#f59e0b";
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.arc(ox - 1.4, oy - 1.4, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Aura Dourada-Ciano do Desejo Poder Ilimitado (12s)
        if ((entity.dbPowerWishTimer || 0) > 0) {
            const pwPulse = 1 + Math.sin(gameState.time * 16) * 0.11;
            const pwRad = 66 * bodyScale * pwPulse;
            ctx.save();
            const pwGrad = ctx.createRadialGradient(0, -4, 10, 0, -4, pwRad);
            pwGrad.addColorStop(0, "rgba(254, 249, 195, 0.42)");
            pwGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.36)");
            pwGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.fillStyle = pwGrad;
            ctx.beginPath();
            ctx.ellipse(0, -4, pwRad * 0.92, pwRad * 1.15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(253, 224, 71, 0.85)";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, -4, pwRad * 0.80, pwRad * 1.02, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Efeitos de Buffs de Drops de Arena (v10.1a)
        if ((entity.dropFrutaTimer || 0) > 0) {
            const fPulse = 1 + Math.sin(gameState.time * 18) * 0.09;
            const fRad = 58 * bodyScale * fPulse;
            ctx.save();
            const fGrad = ctx.createRadialGradient(0, -4, 10, 0, -4, fRad);
            fGrad.addColorStop(0, "rgba(254, 202, 202, 0.35)");
            fGrad.addColorStop(0.55, "rgba(220, 38, 38, 0.45)");
            fGrad.addColorStop(1, "rgba(220, 38, 38, 0)");
            ctx.fillStyle = fGrad;
            ctx.beginPath();
            ctx.ellipse(0, -4, fRad * 0.88, fRad * 1.12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(248, 113, 113, 0.85)";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, -4, 45 * bodyScale * fPulse, 54 * bodyScale * fPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.dropGenkiTimer || 0) > 0) {
            ctx.save();
            ctx.strokeStyle = "rgba(56, 189, 248, 0.82)";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, -4, 46 * bodyScale, 20 * bodyScale, Math.sin(gameState.time * 4) * 0.35, gameState.time * 6, gameState.time * 6 + Math.PI * 1.35);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.dropKatchinTimer || 0) > 0) {
            const kPulse = 1 + Math.sin(gameState.time * 10) * 0.04;
            ctx.save();
            ctx.strokeStyle = "rgba(226, 232, 240, 0.85)";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 + gameState.time * 1.6;
                const kx = Math.cos(a) * 44 * bodyScale * kPulse;
                const ky = -4 + Math.sin(a) * 52 * bodyScale * kPulse;
                if (i === 0) ctx.moveTo(kx, ky);
                else ctx.lineTo(kx, ky);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.dropAguaTimer || 0) > 0) {
            ctx.save();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.78)";
            ctx.lineWidth = 2.0;
            ctx.lineCap = "round";
            for (let s = 0; s < 3; s++) {
                const sy = -28 + s * 22 + Math.sin(gameState.time * 22 + s) * 4;
                const sx = -entity.facing * (28 + ((gameState.time * 160 + s * 18) % 18));
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx - entity.facing * 20, sy);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Propulsão Aérea Canônica (Nuvem Voadora / Tartaruga Voadora)
        renderAerialPropulsion(entity, bodyScale);

        // Corpo (com squash & stretch elástico para Majins ao quicar)
        let stretchX = 1.0;
        let stretchY = 1.0;
        if ((entity.squashTimer || 0) > 0) {
            const sqProg = 1 - clamp(entity.squashTimer / 0.28, 0, 1);
            const sqOsc = Math.sin(sqProg * Math.PI * 3.5) * (1 - sqProg) * 0.34;
            stretchX = 1 + sqOsc;
            stretchY = 1 - sqOsc * 0.85;
        }
        ctx.save();
        if (entity.invulnTimer > 0) ctx.globalAlpha = 0.72;
        const cfgUSpin = (entity.estado === ESTADOS.ATACANDO_U_GIRO && typeof DA.getPesadoUConfig === "function")
            ? DA.getPesadoUConfig(entity)
            : null;
        const effectiveSpinAngle = (cfgUSpin && cfgUSpin.noSpinBody) ? 0 : entity.spinAngle;
        const leanAngle = computeFighterLeanAngle(entity);
        ctx.rotate((entity.tilt || 0) + leanAngle + effectiveSpinAngle);
        ctx.scale(entity.facing * bodyScale * stretchX, bodyScale * stretchY);
        if (!tryRenderCustomSprite(ctx, entity, false)) {
            if (entity.hitFlashTimer > 0) {
                drawFighterBody(entity.raca, entity.estado, entity.comboPasso, true, "#ffffff", ctx, bodyOpts);
            } else {
                drawFighterBody(entity.raca, entity.estado, entity.comboPasso, false, null, ctx, bodyOpts);
            }
        }
        ctx.restore();

        if ((entity.cegadoTimer || 0) > 0) {
            ctx.save();
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2;
            const blink = 0.75 + Math.sin(gameState.time * 26) * 0.25;
            ctx.globalAlpha = blink;
            ctx.beginPath();
            ctx.arc(entity.facing * 8, -28 * bodyScale, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Aura Suprema SSJ4 arco-íris/dourada de Gogeta SSJ4 e pressão visual de Energia Negativa / Gelo
        if (entity.estiloVisual === "gogeta_ssj4" && (entity.recursoOBuffTimer || 0) > 0) {
            const rainbowHue = (gameState.time * 240) % 360;
            const rCol = `hsl(${rainbowHue}, 92%, 62%)`;
            const rPulse = 1 + Math.sin(gameState.time * 20) * 0.08;
            ctx.save();
            ctx.globalAlpha = 0.62;
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(0, -4, 42 * bodyScale * rPulse, 52 * bodyScale * rPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = rCol;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, -4, 49 * bodyScale * rPulse, 59 * bodyScale * rPulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.negativeEnergyTimer || 0) > 0) {
            ctx.save();
            ctx.globalAlpha = 0.45 + Math.sin(gameState.time * 16) * 0.14;
            ctx.strokeStyle = "#9333ea";
            ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, -2, 34 * bodyScale, 44 * bodyScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        if ((entity.iceSlowTimer || 0) > 0) {
            ctx.save();
            ctx.globalAlpha = 0.50;
            ctx.strokeStyle = "#7dd3fc";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.ellipse(0, 12, 30 * bodyScale, 12 * bodyScale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Aura cristalina ciano-cinza de Paralisia Temporal (Guldo)
        if ((entity.timeFreezeVisualTimer || 0) > 0) {
            ctx.save();
            ctx.globalAlpha = 0.55 + Math.sin(gameState.time * 14) * 0.15;
            ctx.strokeStyle = "#67e8f9";
            ctx.fillStyle = "rgba(103, 232, 249, 0.16)";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, -2, 34 * bodyScale, 44 * bodyScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Escudo frontal luminoso de Absorção de Energia (Dr. Gero / Androide 19)
        if ((entity.energyAbsorbTimer || 0) > 0) {
            const absPulse = 1 + Math.sin(gameState.time * 28) * 0.08;
            const absR = 52 * bodyScale * absPulse;
            const faceAng = entity.facing >= 0 ? 0 : Math.PI;
            ctx.save();
            const absGrad = ctx.createRadialGradient(entity.facing * 24 * bodyScale, -6, 6, entity.facing * 24 * bodyScale, -6, absR);
            absGrad.addColorStop(0, "rgba(254, 240, 138, 0.35)");
            absGrad.addColorStop(0.55, "rgba(34, 211, 238, 0.34)");
            absGrad.addColorStop(1, "rgba(239, 68, 68, 0.0)");
            ctx.fillStyle = absGrad;
            ctx.beginPath();
            ctx.arc(entity.facing * 22 * bodyScale, -6, absR * 0.72, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#22d3ee";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, -6, absR, faceAng - 1.05, faceAng + 1.05);
            ctx.stroke();

            ctx.strokeStyle = "#ef4444";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(0, -6, absR * 0.84, faceAng - 0.85, faceAng + 0.85);
            ctx.stroke();
            ctx.restore();
        }

        // Escudo esférico verde (Barreira de Energia [O] - Androide 17) ou ciano/prateado (Barreira Celestial [O] - Vados)
        if (entity.barreiraTimer > 0) {
            const isCelestialBar = Boolean(entity.barreiraCelestial);
            const barPulse = 1 + Math.sin(gameState.time * 24) * 0.05;
            const barR = 56 * bodyScale * barPulse;
            ctx.save();
            const barGrad = ctx.createRadialGradient(0, -4, barR * 0.2, 0, -4, barR);
            if (isCelestialBar) {
                barGrad.addColorStop(0, "rgba(224, 242, 254, 0.18)");
                barGrad.addColorStop(0.7, "rgba(56, 189, 248, 0.32)");
                barGrad.addColorStop(1, "rgba(226, 232, 240, 0.58)");
            } else {
                barGrad.addColorStop(0, "rgba(187, 247, 208, 0.14)");
                barGrad.addColorStop(0.7, "rgba(34, 197, 94, 0.28)");
                barGrad.addColorStop(1, "rgba(74, 222, 128, 0.56)");
            }
            ctx.fillStyle = barGrad;
            ctx.beginPath();
            ctx.arc(0, -4, barR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = isCelestialBar ? "#7dd3fc" : "#4ade80";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, -4, barR, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -4, barR * 0.88, gameState.time * 8, gameState.time * 8 + Math.PI * 0.9);
            ctx.stroke();
            ctx.restore();
        }

        // Barreira Sonora dourada da Ocarina do Tapion (v15.0)
        if ((entity.sonicBarrierTimer || 0) > 0) {
            const sbPulse = 1 + Math.sin(gameState.time * 20) * 0.055;
            const sbR = 58 * bodyScale * sbPulse;
            ctx.save();
            const sbGrad = ctx.createRadialGradient(0, -4, sbR * 0.18, 0, -4, sbR);
            sbGrad.addColorStop(0, "rgba(254, 249, 195, 0.10)");
            sbGrad.addColorStop(0.68, "rgba(250, 204, 21, 0.24)");
            sbGrad.addColorStop(1, "rgba(245, 158, 11, 0.56)");
            ctx.fillStyle = sbGrad;
            ctx.beginPath();
            ctx.arc(0, -4, sbR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.arc(0, -4, sbR, 0, Math.PI * 2);
            ctx.stroke();

            const wavePhase = (gameState.time * 2.4) % 1;
            ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - wavePhase) * 0.75})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -4, sbR * (0.72 + wavePhase * 0.42), 0, Math.PI * 2);
            ctx.stroke();

            // Notas musicais orbitando a barreira sonora
            for (let n = 0; n < 4; n++) {
                const ang = gameState.time * 3.4 + (n * Math.PI * 0.5);
                const nx = Math.cos(ang) * (sbR * 0.84);
                const ny = -4 + Math.sin(ang) * (sbR * 0.78);
                ctx.fillStyle = "#fef08a";
                ctx.strokeStyle = "#ca8a04";
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.ellipse(nx, ny, 4.2, 3.0, -0.35, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(nx + 3.2, ny);
                ctx.lineTo(nx + 3.2, ny - 10);
                ctx.lineTo(nx + 7.5, ny - 8);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Escudo geométrico azul-ciano da Cápsula de Barreira (v10.1a)
        if ((entity.dropShieldHp || 0) > 0 && (entity.dropShieldTimer || 0) > 0) {
            const shPulse = 1 + Math.sin(gameState.time * 16) * 0.04;
            const shR = 50 * bodyScale * shPulse;
            const shRatio = clamp(entity.dropShieldHp / Math.max(1, entity.dropShieldMax || 25), 0, 1);
            ctx.save();
            const shGrad = ctx.createRadialGradient(0, -4, shR * 0.25, 0, -4, shR);
            shGrad.addColorStop(0, "rgba(207, 250, 254, 0.06)");
            shGrad.addColorStop(0.75, "rgba(6, 182, 212, 0.22)");
            shGrad.addColorStop(1, "rgba(34, 211, 238, 0.48)");
            ctx.fillStyle = shGrad;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
                const sx = Math.cos(a) * shR * 0.92;
                const sy = -4 + Math.sin(a) * shR * 1.06;
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#22d3ee";
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Mini barra do escudo acima do lutador
            const bw = 42;
            const bh = 5;
            const by = -58 * bodyScale;
            ctx.fillStyle = "rgba(8, 13, 26, 0.82)";
            drawRoundedRectPath(-bw * 0.5, by, bw, bh, 2.5);
            ctx.fill();
            ctx.fillStyle = "#22d3ee";
            drawRoundedRectPath(-bw * 0.5, by, bw * shRatio, bh, 2.5);
            ctx.fill();
            ctx.strokeStyle = "rgba(207, 250, 254, 0.85)";
            ctx.lineWidth = 1;
            drawRoundedRectPath(-bw * 0.5, by, bw, bh, 2.5);
            ctx.stroke();
            ctx.restore();
        }

        // Aviso discreto de Recuperação Aérea quando canAirRecover ficar ativo para lutador humano
        const isHumanEntity = typeof DA.isFighterHumanControlled === "function"
            ? DA.isFighterHumanControlled(entity)
            : (entity === gameState.player && gameState.selectedMode !== "CPU_VS_CPU");
        if (isHumanEntity &&
            entity.estado === ESTADOS.CAINDO_ARREMESSO &&
            entity.canAirRecover) {
            const blink = 0.72 + Math.sin(gameState.time * 16) * 0.28;
            const hintText = (entity === gameState.enemy && gameState.selectedMode === "P1_VS_P2")
                ? "[NUM4 / BACKSPACE] RECUPERAR"
                : "[L / ESPAÇO] RECUPERAR";
            ctx.save();
            ctx.globalAlpha = blink;
            ctx.font = "900 11px 'Segoe UI', sans-serif";
            const tw = ctx.measureText(hintText).width + 18;
            ctx.fillStyle = "rgba(6, 11, 24, 0.84)";
            drawRoundedRectPath(-tw * 0.5, -78, tw, 22, 11);
            ctx.fill();
            ctx.strokeStyle = "#4ade80";
            ctx.lineWidth = 1.6;
            drawRoundedRectPath(-tw * 0.5, -78, tw, 22, 11);
            ctx.stroke();
            ctx.fillStyle = "#bbf7d0";
            ctx.textAlign = "center";
            ctx.fillText(hintText, 0, -63.5);
            ctx.restore();
        }

        // Esfera de energia nas mãos durante PREPARANDO_I
        if (entity.estado === ESTADOS.PREPARANDO_I) {
            const espSkill = getSkillEspecialVisual(entity);
            const hx = Math.cos(entity.beamAngle) * 28;
            const hy = Math.sin(entity.beamAngle) * 28;
            const g = ctx.createRadialGradient(hx, hy, 4, hx, hy, 36);
            g.addColorStop(0, espSkill.corNucleo || "#ffffff");
            g.addColorStop(0.5, espSkill.corAura || "#38bdf8");
            g.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(hx, hy, 36, 0, Math.PI * 2);
            ctx.fill();
        }

        // Ultimate durante CARREGANDO_GENKI: Esfera acima da cabeça OU Anéis concêntricos no corpo (explosao_area)
        if (entity.estado === ESTADOS.CARREGANDO_GENKI) {
            const ultSkill = getSkillUltimateVisual(entity);
            const ratio = entity.iChargeRatio;
            const colAura = ultSkill.corAura || entity.raca.corEnergia;
            const colNucleo = ultSkill.corNucleo || "#ffffff";

            if (ultSkill.tipo === "explosao_area") {
                const bodyGlowR = lerp(52, 138, ratio) * (1 + Math.sin(gameState.time * 28) * 0.08);
                const bodyGrad = ctx.createRadialGradient(0, -4, 8, 0, -4, bodyGlowR);
                bodyGrad.addColorStop(0, "rgba(255, 255, 255, 0.78)");
                bodyGrad.addColorStop(0.42, colAura);
                bodyGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.save();
                ctx.globalAlpha = 0.55 + ratio * 0.35;
                ctx.fillStyle = bodyGrad;
                ctx.beginPath();
                ctx.arc(0, -4, bodyGlowR, 0, Math.PI * 2);
                ctx.fill();

                // Anéis concêntricos puxando energia para o corpo do lutador
                for (let ring = 0; ring < 3; ring++) {
                    const phase = (gameState.time * (2.2 + ratio * 1.4) + ring / 3) % 1;
                    const rr = lerp(118 + ratio * 72, 18, phase);
                    ctx.globalAlpha = (1 - phase) * (0.45 + ratio * 0.45);
                    ctx.strokeStyle = ring % 2 === 0 ? colAura : colNucleo;
                    ctx.lineWidth = 2.5 + ratio * 2.2;
                    ctx.beginPath();
                    ctx.arc(0, -4, rr, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.restore();
            } else if (ultSkill.tipo === "feixe" || ultSkill.tipo === "perfurante") {
                const mouthX = entity.facing * 18;
                const mouthY = -18;
                const glowR = lerp(18, 52, ratio) * (1 + Math.sin(gameState.time * 26) * 0.10);
                const beamGrad = ctx.createRadialGradient(mouthX, mouthY, 3, mouthX, mouthY, glowR);
                beamGrad.addColorStop(0, colNucleo);
                beamGrad.addColorStop(0.5, colAura);
                beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = beamGrad;
                ctx.beginPath();
                ctx.arc(mouthX, mouthY, glowR, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = colNucleo;
                ctx.beginPath();
                ctx.arc(mouthX, mouthY, lerp(5, 13, ratio), 0, Math.PI * 2);
                ctx.fill();
            } else {
                const orbR = lerp(CONFIG.ESPECIAL_I.GENKI_MIN_RADIUS, CONFIG.ESPECIAL_I.GENKI_MAX_RADIUS, ratio);
                const outerRingR = lerp(55, CONFIG.ESPECIAL_I.GENKI_OUTER_RING_MAX, ratio);
                const orbY = -92 - ratio * 84;

                const orbGrad = ctx.createRadialGradient(0, orbY, orbR * 0.15, 0, orbY, outerRingR * 1.45);
                orbGrad.addColorStop(0, colNucleo);
                orbGrad.addColorStop(0.5, colAura);
                orbGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = orbGrad;
                ctx.beginPath();
                ctx.arc(0, orbY, outerRingR * 1.45, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = colNucleo;
                ctx.globalAlpha = 0.85;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, orbY, outerRingR, gameState.time * 8, gameState.time * 8 + Math.PI * 1.4);
                ctx.stroke();
                ctx.globalAlpha = 1;

                ctx.fillStyle = colNucleo;
                ctx.beginPath();
                ctx.arc(0, orbY, orbR * 0.72, 0, Math.PI * 2);
                ctx.fill();
            }

            const ringR = 54;
            ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(0, -4, ringR, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = ratio >= 0.99 ? "#fde047" : colAura;
            ctx.lineWidth = 5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(0, -4, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
            ctx.stroke();
        }

        if (entity.estado === ESTADOS.ATACANDO_U_CARGA) {
            const ringR = 52;
            ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(0, -4, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = entity.heavyChargeRatio >= 0.95 ? "#fde047" : "#f97316";
            ctx.lineWidth = 5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(0, -4, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * entity.heavyChargeRatio);
            ctx.stroke();
        }

        if (entity.estado === ESTADOS.DEFENDENDO) {
            renderDynamicHexShield(entity);
        }

        if ((entity.kiFlashTimer || 0) > 0) {
            const kRatio = clamp(entity.kiFlashTimer / 0.28, 0, 1);
            const isGoldKi = entity.kiFlashColor === "#facc15" || (entity.lastKiThreshold || 0) >= 80;
            const colOuter = isGoldKi ? "#facc15" : "#38bdf8";
            const colInner = isGoldKi ? "#fef9c3" : "#e0f2fe";
            const expand = 1 + (1 - kRatio) * 0.26;
            const rx = 34 * bodyScale * expand;
            const ry = 48 * bodyScale * expand;
            ctx.save();
            ctx.globalAlpha = kRatio * 0.82;
            ctx.strokeStyle = colOuter;
            ctx.lineWidth = 1.8 + 4.2 * kRatio;
            ctx.beginPath();
            ctx.ellipse(0, -4, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.globalAlpha = kRatio * 0.95;
            ctx.strokeStyle = colInner;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(0, -4, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        if (entity.estado === ESTADOS.ATORDOADO) {
            for (let i = 0; i < 4; i++) {
                const a = gameState.time * 7.0 + (i * Math.PI * 0.5);
                ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#38bdf8";
                ctx.beginPath();
                ctx.arc(Math.cos(a) * 24, -48 + Math.sin(a) * 7, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    }

    function drawPiercingBeamHelix(len, halfWidth, auraCol, coreCol, alpha = 1) {
        if (len < 12) return;
        const amp = Math.max(14, halfWidth * 1.48);
        const freq = 0.105;
        const phase = gameState.time * 28;
        const step = 10;

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Hélice principal em espiral senoidal ao longo do raio
        ctx.beginPath();
        for (let x = 0; x <= len; x += step) {
            const env = clamp(x / 36, 0.25, 1);
            const y = Math.sin(x * freq - phase) * amp * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.globalAlpha = alpha * 0.88;
        ctx.strokeStyle = auraCol;
        ctx.lineWidth = 6.5;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.96;
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Segunda hélice sutil em contra-fase
        ctx.beginPath();
        for (let x = 0; x <= len; x += step) {
            const env = clamp(x / 36, 0.25, 1);
            const y = Math.sin(x * freq - phase + Math.PI) * amp * 0.75 * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.globalAlpha = alpha * 0.45;
        ctx.strokeStyle = auraCol;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.restore();
    }

    function drawSingleBeamSegment(ox, oy, tx, ty, halfWidth, auraCol, coreCol, isPerfurante = false) {
        const dx = tx - ox;
        const dy = ty - oy;
        const len = Math.hypot(dx, dy);
        if (len < 2) return;

        const angle = Math.atan2(dy, dx);
        const pulse = 1 + Math.sin(gameState.time * 48) * 0.14;
        const w = halfWidth * 2 * pulse;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(angle);

        ctx.globalAlpha = 0.42;
        ctx.fillStyle = auraCol;
        drawRoundedRectPath(0, -w * 0.9, len, w * 1.8, w * 0.9);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.fillStyle = auraCol;
        drawRoundedRectPath(0, -w * 0.52, len, w * 1.04, w * 0.52);
        ctx.fill();

        ctx.fillStyle = coreCol;
        drawRoundedRectPath(0, -w * 0.25, len, w * 0.50, w * 0.25);
        ctx.fill();

        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.65, 0, Math.PI * 2);
        ctx.fill();

        if (isPerfurante) {
            drawPiercingBeamHelix(len, halfWidth, auraCol, coreCol, 1);
        } else {
            ctx.globalAlpha = 0.88;
            ctx.strokeStyle = coreCol;
            ctx.lineWidth = 3;
            for (let r = 0; r < 3; r++) {
                const rx = 28 + ((gameState.time * 540 + r * 95) % Math.max(80, len));
                if (rx < len) {
                    ctx.beginPath();
                    ctx.ellipse(rx, 0, 8, w * 0.72, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }
        }

        ctx.restore();
    }

    function renderGroundCraters() {
        const list = gameState.groundCraters;
        if (!Array.isArray(list) || list.length === 0) return;
        const gy = CONFIG.ARENA.GROUND_Y;
        for (const cr of list) {
            const t = clamp(cr.life / cr.maxLife, 0, 1);
            const fade = t < 0.35 ? (t / 0.35) : 1.0;
            const grow = clamp((cr.maxLife - cr.life) / 0.18, 0, 1);
            const rx = cr.radius * (0.55 + 0.45 * grow);
            const ry = rx * 0.27;
            ctx.save();
            ctx.globalAlpha = 0.85 * fade;
            ctx.fillStyle = "rgba(30, 20, 14, 0.78)";
            ctx.beginPath();
            ctx.ellipse(cr.x, gy + 6, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(15, 23, 42, 0.9)";
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.lineWidth = 2;
            for (const ck of cr.cracks) {
                ctx.beginPath();
                ctx.moveTo(cr.x, gy + 6);
                ctx.lineTo(cr.x + ck.dx * 0.5 * grow, gy + 6 + ck.dy * 0.5 * grow);
                ctx.lineTo(cr.x + ck.dx * grow, gy + 6 + ck.dy * grow);
                ctx.stroke();
            }
            // Poeira dissipando
            for (const d of cr.dust) {
                const age = 1 - t;
                const px = cr.x + d.ox + d.vx * age * 3.0;
                const py = gy - 2 - d.rise * age * 2.2;
                const pr = d.size * (1 + age * 1.6);
                ctx.globalAlpha = 0.34 * fade * (1 - age * 0.7);
                ctx.fillStyle = "#d6c7a8";
                ctx.beginPath();
                ctx.arc(px, py, pr, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    function renderPowerClashWorld() {
        const pc = gameState.powerClash;
        if (!pc || !pc.active || !pc.f1 || !pc.f2) return;
        const { f1, f2 } = pc;
        const y1 = f1.y + (f1.floatOffsetY || 0);
        const y2 = f2.y + (f2.floatOffsetY || 0);
        const midX = (f1.x + f2.x) * 0.5;
        const midY = (y1 + y2) * 0.5;
        const prog = clamp(1 - pc.timer / pc.maxTimer, 0, 1);

        ctx.save();
        // Fáiscas de choque entre os punhos/braços
        const t = gameState.time;
        for (let i = 0; i < 9; i++) {
            const ang = (i / 9) * Math.PI * 2 + t * 17 + i * 1.7;
            const len = 16 + ((Math.sin(t * 41 + i * 2.3) + 1) * 0.5) * (30 + prog * 30);
            ctx.strokeStyle = i % 2 === 0 ? "#fde047" : "#ffffff";
            ctx.lineWidth = 2.4 + (i % 3);
            ctx.beginPath();
            ctx.moveTo(midX, midY);
            ctx.lineTo(midX + Math.cos(ang) * len, midY + Math.sin(ang) * len);
            ctx.stroke();
        }
        const glowR = 34 + prog * 22 + Math.sin(t * 38) * 4;
        const g = ctx.createRadialGradient(midX, midY, 2, midX, midY, glowR);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(0.45, "rgba(253,224,71,0.65)");
        g.addColorStop(1, "rgba(251,146,60,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(midX, midY, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Barra rápida de disputa (1.2s) acima dos lutadores
        const barW = 190;
        const barH = 14;
        const bx = midX - barW * 0.5;
        const by = Math.min(y1, y2) - 120;
        const total = Math.max(1, pc.score1 + pc.score2);
        const r1 = pc.score1 + pc.score2 > 0 ? pc.score1 / total : 0.5;
        ctx.fillStyle = "rgba(8, 13, 26, 0.85)";
        drawRoundedRectPath(bx - 3, by - 3, barW + 6, barH + 6, 7); ctx.fill();
        ctx.fillStyle = "#38bdf8";
        drawRoundedRectPath(bx, by, barW * r1, barH, 5); ctx.fill();
        ctx.fillStyle = "#f472b6";
        drawRoundedRectPath(bx + barW * r1, by, barW * (1 - r1), barH, 5); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.lineWidth = 1.4;
        drawRoundedRectPath(bx, by, barW, barH, 5); ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(bx + barW * r1 - 1, by - 4, 2, barH + 8);
        // Tempo restante
        ctx.fillStyle = "#fde047";
        ctx.font = "900 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`DISPUTA DE FORÇA! ${pc.timer.toFixed(2)}s • [J][K][U]`, midX, by - 10);
        ctx.fillStyle = "rgba(253,224,71,0.9)";
        ctx.fillRect(bx, by + barH + 5, barW * clamp(pc.timer / pc.maxTimer, 0, 1), 3);
        ctx.restore();
    }

    function renderBeamClashWorld() {
        const bc = gameState.beamClash;
        if (!bc || !bc.f1 || !bc.f2) return;

        const { f1, f2, beam1, beam2, clashX, clashY } = bc;
        const ox1 = f1.x + Math.cos(f1.beamAngle) * 32;
        const oy1 = f1.y + f1.floatOffsetY + Math.sin(f1.beamAngle) * 32;
        const ox2 = f2.x + Math.cos(f2.beamAngle) * 32;
        const oy2 = f2.y + f2.floatOffsetY + Math.sin(f2.beamAngle) * 32;

        // Os dois feixes colidindo até o ponto de choque
        drawSingleBeamSegment(ox1, oy1, clashX, clashY, beam1.halfWidth * 1.08, beam1.color, beam1.coreColor, beam1.tipo === "perfurante");
        drawSingleBeamSegment(ox2, oy2, clashX, clashY, beam2.halfWidth * 1.08, beam2.color, beam2.coreColor, beam2.tipo === "perfurante");

        // Esfera central pulsante de energia + faíscas elétricas
        const pulseScale = 1 + Math.sin(gameState.time * 36) * 0.14 + bc.pulse * 0.24;
        const sphereR = 54 * pulseScale;

        ctx.save();
        ctx.translate(clashX, clashY);

        const outerGlow = ctx.createRadialGradient(0, 0, sphereR * 0.15, 0, 0, sphereR * 2.2);
        outerGlow.addColorStop(0, "#ffffff");
        outerGlow.addColorStop(0.35, "#fde047");
        outerGlow.addColorStop(0.68, beam1.color);
        outerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = outerGlow;
        ctx.beginPath();
        ctx.arc(0, 0, sphereR * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Anéis de disputa giratórios nas cores dos dois feixes
        ctx.strokeStyle = beam1.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, sphereR * 1.22, gameState.time * 14, gameState.time * 14 + Math.PI * 1.2);
        ctx.stroke();

        ctx.strokeStyle = beam2.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, sphereR * 1.34, -gameState.time * 16, -gameState.time * 16 + Math.PI * 1.2);
        ctx.stroke();

        // Núcleo branco intenso
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, sphereR * 0.72, 0, Math.PI * 2);
        ctx.fill();

        // Raios / faíscas radiais saindo do ponto de colisão
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + gameState.time * 12;
            const r1 = sphereR * 0.7;
            const rMid = sphereR * (1.25 + ((i % 2) * 0.25));
            const r2 = sphereR * (1.75 + Math.sin(gameState.time * 28 + i) * 0.25);
            const midAng = ang + Math.sin(gameState.time * 32 + i * 2) * 0.24;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
            ctx.lineTo(Math.cos(midAng) * rMid, Math.sin(midAng) * rMid);
            ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
            ctx.stroke();
        }

        ctx.restore();
    }

    function renderBeamClashHUD() {
        const bc = gameState.beamClash;
        if (!bc) return;

        const vw = gameState.viewport.width;
        const barW = clamp(vw * 0.44, 280, 520);
        const barH = 22;
        const barX = (vw - barW) * 0.5;
        const net = (typeof window !== "undefined" && window.DA && window.DA.net) ? window.DA.net : DA.net;
        const onlineConnected = Boolean(net && net.status === "connected");
        const barY = onlineConnected ? 116 : 88;
        const pct = clamp(bc.progress / 100, 0, 1);
        const splitX = barX + barW * pct;

        ctx.save();

        // Fundo da barra de disputa
        ctx.fillStyle = "rgba(6, 11, 24, 0.88)";
        drawRoundedRectPath(barX - 4, barY - 4, barW + 8, barH + 8, 12);
        ctx.fill();

        // Lado esquerdo (f1)
        ctx.fillStyle = bc.beam1.color;
        drawRoundedRectPath(barX, barY, Math.max(8, barW * pct), barH, 9);
        ctx.fill();

        // Lado direito (f2)
        ctx.fillStyle = bc.beam2.color;
        drawRoundedRectPath(splitX, barY, Math.max(8, barW * (1 - pct)), barH, 9);
        ctx.fill();

        // Brilho central no ponto de choque da barra
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(splitX, barY + barH * 0.5, 10 + bc.pulse * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(splitX, barY + barH * 0.5, 13 + bc.pulse * 4, 0, Math.PI * 2);
        ctx.stroke();

        // Borda externa da barra
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 1.5;
        drawRoundedRectPath(barX, barY, barW, barH, 9);
        ctx.stroke();

        // Nomes e tempo restante
        ctx.font = "900 11px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.fillText(bc.f1.nome, barX + 8, barY + 14.5);
        ctx.textAlign = "right";
        ctx.fillText(bc.f2.nome, barX + barW - 8, barY + 14.5);

        ctx.textAlign = "center";
        ctx.font = "900 12px 'Segoe UI', sans-serif";
        ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
        ctx.lineWidth = 4;
        const headerTxt = `DISPUTA DE PODER • ${Math.max(0, bc.timeLeft).toFixed(1)}s`;
        ctx.strokeText(headerTxt, vw * 0.5, barY - 9);
        ctx.fillStyle = "#fde047";
        ctx.fillText(headerTxt, vw * 0.5, barY - 9);

        // Dica de comando quando jogador(es) humano(s) estiverem participando
        const hasHumanInClash = typeof DA.isPlayerHumanControlled === "function"
            ? (DA.isPlayerHumanControlled() || (typeof DA.isEnemyHumanControlled === "function" && DA.isEnemyHumanControlled()))
            : (gameState.selectedMode !== "CPU_VS_CPU");
        if (hasHumanInClash) {
            const promptScale = 1 + Math.sin(gameState.time * 18) * 0.06;
            ctx.save();
            ctx.translate(vw * 0.5, barY + barH + 24);
            ctx.scale(promptScale, promptScale);
            ctx.font = "italic 900 16px 'Segoe UI', sans-serif";
            ctx.strokeStyle = "rgba(6, 10, 20, 0.95)";
            ctx.lineWidth = 5;
            const isP2Active = !onlineConnected && !gameState.onlineMode && (typeof DA.isSecondHumanActive === "function"
                ? DA.isSecondHumanActive()
                : (gameState.selectedMode === "P1_VS_P2"));
            const p1J = getDynamicKeyLabel("p1", "melee", "J");
            const p1I = getDynamicKeyLabel("p1", "special", "I");
            const p2J = getDynamicKeyLabel("p2", "melee", ",");
            const p2I = getDynamicKeyLabel("p2", "special", "Enter");
            const hint = isP2Active
                ? `P1: [${p1J}]/[${p1I}]   ⚡   P2: [${p2J}]/[${p2I}]`
                : `APERTE [${p1J}] OU [${p1I}] RÁPIDO!`;
            ctx.strokeText(hint, 0, 0);
            ctx.fillStyle = "#fef08a";
            ctx.fillText(hint, 0, 0);
            ctx.restore();
        }

        ctx.restore();
    }

    function renderBeams() {
        for (const bm of gameState.beams) {
            const alpha = clamp(bm.life / (bm.maxLife * 0.35), 0, 1);
            const pulse = 1 + Math.sin(gameState.time * 42) * 0.14;
            const w = bm.halfWidth * 2 * pulse * alpha;
            const auraCol = bm.color || "#38bdf8";
            const coreCol = bm.coreColor || "#ffffff";
            const isPerfurante = bm.tipo === "perfurante";

            ctx.save();
            ctx.translate(bm.x, bm.y);
            ctx.rotate(bm.angle);

            ctx.globalAlpha = alpha * (isPerfurante ? 0.48 : 0.38);
            ctx.fillStyle = auraCol;
            drawRoundedRectPath(0, -w * 0.85, bm.currentLength, w * 1.7, w * 0.85);
            ctx.fill();

            ctx.globalAlpha = alpha;
            ctx.fillStyle = auraCol;
            drawRoundedRectPath(0, -w * 0.5, bm.currentLength, w, w * 0.5);
            ctx.fill();

            ctx.fillStyle = coreCol;
            drawRoundedRectPath(0, -w * (isPerfurante ? 0.32 : 0.24), bm.currentLength, w * (isPerfurante ? 0.64 : 0.48), w * 0.3);
            ctx.fill();

            ctx.fillStyle = coreCol;
            ctx.beginPath();
            ctx.arc(0, 0, w * 0.65, 0, Math.PI * 2);
            ctx.fill();

            if (isPerfurante) {
                drawPiercingBeamHelix(bm.currentLength, bm.halfWidth, auraCol, coreCol, alpha);
            } else if (bm.skillId === "final_kamehameha" || bm.skillId === "final_kamehameha_divino" || (bm.skillName && /final kamehameha/i.test(bm.skillName))) {
                // Espiral dual dourado-ciano característica do Final Kamehameha
                ctx.globalAlpha = alpha * 0.90;
                ctx.strokeStyle = "#facc15";
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                for (let xPos = 0; xPos <= bm.currentLength; xPos += 14) {
                    const yOff = Math.sin(xPos * 0.055 - gameState.time * 24) * (w * 0.56);
                    if (xPos === 0) ctx.moveTo(xPos, yOff);
                    else ctx.lineTo(xPos, yOff);
                }
                ctx.stroke();
                ctx.strokeStyle = "#38bdf8";
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                for (let xPos = 0; xPos <= bm.currentLength; xPos += 14) {
                    const yOff = Math.sin(xPos * 0.055 - gameState.time * 24 + Math.PI) * (w * 0.56);
                    if (xPos === 0) ctx.moveTo(xPos, yOff);
                    else ctx.lineTo(xPos, yOff);
                }
                ctx.stroke();
            } else if (bm.isFlame) {
                // Línguas de fogo da Chama Demoníaca do Dabura
                ctx.globalAlpha = alpha * 0.9;
                for (let f = 0; f < 10; f++) {
                    const fx = 22 + ((gameState.time * 520 + f * 72) % Math.max(80, bm.currentLength));
                    if (fx < bm.currentLength) {
                        const fy = Math.sin(gameState.time * 24 + f * 1.9) * (w * 0.52);
                        ctx.fillStyle = f % 2 === 0 ? "#ef4444" : "#fde047";
                        ctx.beginPath();
                        ctx.ellipse(fx, fy, 18, w * 0.28, 0, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            } else {
                ctx.globalAlpha = alpha * 0.88;
                ctx.strokeStyle = coreCol;
                ctx.lineWidth = 3;
                for (let r = 0; r < 3; r++) {
                    const rx = 28 + ((gameState.time * 460 + r * 95) % 280);
                    if (rx < bm.currentLength) {
                        ctx.beginPath();
                        ctx.ellipse(rx, 0, 8, w * 0.72, 0, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }
            }

            ctx.restore();
        }
    }

    function renderProjectiles() {
        for (const pr of gameState.projectiles) {
            const auraCol = pr.rebatido ? "#fde047" : (pr.color || "#38bdf8");
            const coreCol = pr.coreColor || "#ffffff";
            const isRapid = pr.tipo === "rajada_rapida";
            const isDeathBeam = pr.tipo === "death_beam";
            const isCortante = pr.tipo === "cortante";
            const isShadow = pr.tipo === "projetil_sombrio";
            const isHakaiOrb = pr.tipo === "hakai_orb";
            const isSpit = pr.tipo === "cuspe_petrificante";
            const isPrismatic = Boolean(
                pr.prismatic ||
                pr.prismatico ||
                pr.skillId === "punidor_de_almas" ||
                pr.skillId === "stardust_fall" ||
                (pr.skillName && /punidor|stardust/i.test(pr.skillName))
            );
            const isSpiritSword = Boolean(
                pr.skillId === "espada_ki" ||
                (pr.skillName && /espada de ki|spirit sword/i.test(pr.skillName))
            );
            const isJudgementBlade = Boolean(
                pr.skillId === "espada_julgamento" ||
                (pr.skillName && /julgamento/i.test(pr.skillName))
            );

            if (pr.trail.length > 1) {
                for (let i = 1; i < pr.trail.length; i++) {
                    const t = i / pr.trail.length;
                    ctx.strokeStyle = isRapid || isDeathBeam ? coreCol : auraCol;
                    ctx.globalAlpha = t * (pr.tipo === "genki_dama" ? 0.36 : (isDeathBeam ? 0.92 : (isRapid ? 0.86 : 0.62)));
                    ctx.lineWidth = pr.radius * (isDeathBeam ? 0.65 : (isRapid ? 0.72 : 1.4)) * t;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(pr.trail[i - 1].x, pr.trail[i - 1].y);
                    ctx.lineTo(pr.trail[i].x, pr.trail[i].y);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
            }

            if (isDeathBeam) {
                const ang = Math.atan2(pr.vy, pr.vx);
                const beamLen = 68;
                ctx.save();
                ctx.translate(pr.x, pr.y);
                ctx.rotate(ang);

                ctx.globalAlpha = 0.55;
                ctx.fillStyle = auraCol;
                drawRoundedRectPath(-beamLen * 0.72, -6.5, beamLen, 13, 6.5);
                ctx.fill();

                ctx.globalAlpha = 1;
                ctx.fillStyle = coreCol;
                drawRoundedRectPath(-beamLen * 0.68, -2.6, beamLen * 0.96, 5.2, 2.6);
                ctx.fill();

                ctx.fillStyle = coreCol;
                ctx.beginPath();
                ctx.arc(beamLen * 0.24, 0, 5.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
                continue;
            }

            if (isCortante) {
                if (isSpiritSword || isJudgementBlade) {
                    const ang = Math.atan2(pr.vy, pr.vx);
                    const r = pr.radius || 28;
                    const bladeOuter = isJudgementBlade ? "#a855f7" : "#facc15";
                    const bladeMid = isJudgementBlade ? "#e879f9" : "#fef08a";
                    const bladeCore = "#ffffff";
                    ctx.save();
                    ctx.translate(pr.x, pr.y);
                    ctx.rotate(ang);

                    const swordGlow = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.9);
                    swordGlow.addColorStop(0, bladeCore);
                    swordGlow.addColorStop(0.5, bladeOuter);
                    swordGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.fillStyle = swordGlow;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, r * 1.85, r * 0.95, 0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = bladeOuter;
                    ctx.beginPath();
                    ctx.moveTo(r * 1.65, 0);
                    ctx.lineTo(r * 0.25, -r * 0.48);
                    ctx.lineTo(-r * 1.25, -r * 0.28);
                    ctx.lineTo(-r * 0.85, 0);
                    ctx.lineTo(-r * 1.25, r * 0.28);
                    ctx.lineTo(r * 0.25, r * 0.48);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = bladeMid;
                    ctx.beginPath();
                    ctx.moveTo(r * 1.42, 0);
                    ctx.lineTo(r * 0.2, -r * 0.26);
                    ctx.lineTo(-r * 0.9, 0);
                    ctx.lineTo(r * 0.2, r * 0.26);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = bladeCore;
                    ctx.beginPath();
                    ctx.moveTo(r * 1.2, 0);
                    ctx.lineTo(0, -r * 0.12);
                    ctx.lineTo(-r * 0.65, 0);
                    ctx.lineTo(0, r * 0.12);
                    ctx.closePath();
                    ctx.fill();

                    ctx.restore();
                    continue;
                }
                if (pr.formaProjetil === "onda_lamina" || pr.skillId === "foice_sombria") {
                    const ang = Math.atan2(pr.vy, pr.vx);
                    const r = pr.radius || 28;
                    ctx.save();
                    ctx.translate(pr.x, pr.y);
                    ctx.rotate(ang);

                    const waveGlow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.8);
                    waveGlow.addColorStop(0, coreCol);
                    waveGlow.addColorStop(0.55, auraCol);
                    waveGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.fillStyle = waveGlow;
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
                    ctx.fill();

                    // Onda de lâmina em meia-lua (Corte Dimensional do Janemba)
                    ctx.fillStyle = auraCol;
                    ctx.beginPath();
                    ctx.moveTo(r * 0.9, 0);
                    ctx.quadraticCurveTo(r * 0.15, -r * 1.45, -r * 0.85, -r * 1.25);
                    ctx.quadraticCurveTo(r * 0.05, 0, -r * 0.85, r * 1.25);
                    ctx.quadraticCurveTo(r * 0.15, r * 1.45, r * 0.9, 0);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = coreCol;
                    ctx.beginPath();
                    ctx.moveTo(r * 0.72, 0);
                    ctx.quadraticCurveTo(r * 0.12, -r * 1.05, -r * 0.45, -r * 0.92);
                    ctx.quadraticCurveTo(r * 0.02, 0, -r * 0.45, r * 0.92);
                    ctx.quadraticCurveTo(r * 0.12, r * 1.05, r * 0.72, 0);
                    ctx.closePath();
                    ctx.fill();

                    ctx.restore();
                    continue;
                }
                const spin = gameState.time * 28;
                const r = pr.radius || 26;
                ctx.save();
                ctx.translate(pr.x, pr.y);
                ctx.scale(1.18, 0.44);
                ctx.rotate(spin);

                const discGlow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.75);
                discGlow.addColorStop(0, coreCol);
                discGlow.addColorStop(0.55, auraCol);
                discGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = discGlow;
                ctx.beginPath();
                ctx.arc(0, 0, r * 1.75, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = auraCol;
                ctx.beginPath();
                const teeth = 14;
                for (let t = 0; t < teeth; t++) {
                    const a = (t / teeth) * Math.PI * 2;
                    const rr = t % 2 === 0 ? r * 1.12 : r * 0.88;
                    if (t === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
                }
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = coreCol;
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.85, 0, Math.PI * 1.35);
                ctx.stroke();

                ctx.restore();
                continue;
            }

            if (isRapid) {
                if (pr.skillId === "ataque_fantasmas") {
                    const ang = Math.atan2(pr.vy, pr.vx);
                    const r = pr.radius * 1.15;
                    ctx.save();
                    ctx.translate(pr.x, pr.y);
                    ctx.rotate(ang * 0.25);

                    const ghostGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.0);
                    ghostGlow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
                    ghostGlow.addColorStop(0.55, "rgba(226, 232, 240, 0.45)");
                    ghostGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.fillStyle = ghostGlow;
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 2.0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "#f8fafc";
                    ctx.strokeStyle = ANIME_INK;
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.arc(0, -r * 0.18, r * 0.85, Math.PI, 0);
                    ctx.lineTo(r * 0.85, r * 0.72);
                    ctx.lineTo(r * 0.42, r * 0.45);
                    ctx.lineTo(0, r * 0.78);
                    ctx.lineTo(-r * 0.42, r * 0.45);
                    ctx.lineTo(-r * 0.85, r * 0.72);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();

                    // Olhos e sorriso travesso do fantasma (Kamikaze Ghost)
                    ctx.fillStyle = "#0f172a";
                    ctx.beginPath();
                    ctx.arc(-r * 0.28, -r * 0.22, 2.0, 0, Math.PI * 2);
                    ctx.arc(r * 0.28, -r * 0.22, 2.0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = "#0f172a";
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 0.34, 0.15, Math.PI - 0.15);
                    ctx.stroke();

                    ctx.restore();
                    continue;
                }
                const ang = Math.atan2(pr.vy, pr.vx);
                const lenF = pr.radius * 1.95;
                const lenB = pr.radius * 2.15;
                const wid = pr.radius * 0.78;
                const prismCols = ["#f43f5e", "#f59e0b", "#fde047", "#4ade80", "#38bdf8", "#a855f7"];
                const prismCol = isPrismatic
                    ? prismCols[Math.floor((gameState.time * 16 + pr.x * 0.05 + pr.y * 0.05) % prismCols.length)]
                    : auraCol;

                ctx.save();
                ctx.translate(pr.x, pr.y);
                ctx.rotate(ang);

                const lanceGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * (isPrismatic ? 2.4 : 2.1));
                lanceGlow.addColorStop(0, coreCol);
                lanceGlow.addColorStop(0.55, prismCol);
                lanceGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = lanceGlow;
                ctx.beginPath();
                ctx.ellipse(0, 0, lenB, wid * 1.65, 0, 0, Math.PI * 2);
                ctx.fill();

                // Forma de gota / lança de Ki alongada
                ctx.fillStyle = prismCol;
                ctx.beginPath();
                ctx.moveTo(lenF, 0);
                ctx.quadraticCurveTo(lenF * 0.2, -wid, -lenB, 0);
                ctx.quadraticCurveTo(lenF * 0.2, wid, lenF, 0);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = coreCol;
                ctx.beginPath();
                ctx.moveTo(lenF * 0.86, 0);
                ctx.quadraticCurveTo(lenF * 0.15, -wid * 0.56, -lenB * 0.68, 0);
                ctx.quadraticCurveTo(lenF * 0.15, wid * 0.56, lenF * 0.86, 0);
                ctx.closePath();
                ctx.fill();

                if (isPrismatic) {
                    ctx.fillStyle = "#ffffff";
                    for (let sp = 0; sp < 3; sp++) {
                        const sa = gameState.time * 14 + sp * 2.1;
                        const sx = Math.cos(sa) * pr.radius * 0.9;
                        const sy = Math.sin(sa) * pr.radius * 0.7;
                        ctx.beginPath();
                        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                ctx.restore();
                continue;
            }

            if (isSpit) {
                ctx.save();
                ctx.translate(pr.x, pr.y);
                ctx.fillStyle = "rgba(148, 163, 184, 0.42)";
                ctx.beginPath();
                ctx.arc(0, 0, pr.radius * 1.45, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#e2e8f0";
                ctx.strokeStyle = "#334155";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, pr.radius * 0.85, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = "#64748b";
                ctx.beginPath();
                ctx.arc(-4, -3, 3, 0, Math.PI * 2);
                ctx.arc(4, 3, 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                continue;
            }

            if (isHakaiOrb) {
                const hakaiGrad = ctx.createRadialGradient(pr.x, pr.y, pr.radius * 0.15, pr.x, pr.y, pr.radius * 2.6);
                hakaiGrad.addColorStop(0, "#fdf4ff");
                hakaiGrad.addColorStop(0.35, "#c026d3");
                hakaiGrad.addColorStop(0.72, "rgba(88, 28, 135, 0.85)");
                hakaiGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = hakaiGrad;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 2.6, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = "#f0abfc";
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 1.15, gameState.time * 18, gameState.time * 18 + Math.PI * 1.45);
                ctx.stroke();

                ctx.fillStyle = "#3b0764";
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 0.62, 0, Math.PI * 2);
                ctx.fill();
                continue;
            }

            if (isShadow) {
                const shadowGrad = ctx.createRadialGradient(pr.x, pr.y, pr.radius * 0.15, pr.x, pr.y, pr.radius * 2.4);
                shadowGrad.addColorStop(0, coreCol);
                shadowGrad.addColorStop(0.42, "#7e22ce");
                shadowGrad.addColorStop(0.75, "rgba(30, 10, 60, 0.72)");
                shadowGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = shadowGrad;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 2.4, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = "#c084fc";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 1.05, gameState.time * 16, gameState.time * 16 + Math.PI * 1.3);
                ctx.stroke();

                ctx.fillStyle = "#1e1b4b";
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 0.62, 0, Math.PI * 2);
                ctx.fill();
                continue;
            }

            const glowR = pr.radius * (pr.tipo === "genki_dama" ? (isPrismatic ? 2.15 : 1.75) : 2.5);
            const grad = ctx.createRadialGradient(pr.x, pr.y, pr.radius * 0.2, pr.x, pr.y, glowR);
            if (isPrismatic) {
                grad.addColorStop(0, "#ffffff");
                grad.addColorStop(0.28, "#fde047");
                grad.addColorStop(0.52, "#f43f5e");
                grad.addColorStop(0.76, "#38bdf8");
                grad.addColorStop(1, "rgba(168, 85, 247, 0)");
            } else {
                grad.addColorStop(0, coreCol);
                grad.addColorStop(0.5, auraCol);
                grad.addColorStop(1, "rgba(0, 0, 0, 0)");
            }
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pr.x, pr.y, glowR, 0, Math.PI * 2);
            ctx.fill();

            if (isPrismatic) {
                const prismRingCols = ["#f43f5e", "#fde047", "#4ade80", "#38bdf8", "#a855f7", "#ec4899"];
                ctx.save();
                for (let p = 0; p < 6; p++) {
                    const pa = gameState.time * 9 + (p / 6) * Math.PI * 2;
                    ctx.strokeStyle = prismRingCols[p];
                    ctx.lineWidth = 2.8;
                    ctx.beginPath();
                    ctx.arc(pr.x, pr.y, pr.radius * 1.18, pa, pa + 0.72);
                    ctx.stroke();

                    const sx = pr.x + Math.cos(pa * 1.4) * pr.radius * 1.38;
                    const sy = pr.y + Math.sin(pa * 1.4) * pr.radius * 1.38;
                    ctx.fillStyle = prismRingCols[(p + 2) % prismRingCols.length];
                    ctx.beginPath();
                    ctx.moveTo(sx, sy - 4.5);
                    ctx.lineTo(sx + 2.8, sy);
                    ctx.lineTo(sx, sy + 4.5);
                    ctx.lineTo(sx - 2.8, sy);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();
            } else if (pr.tipo === "genki_dama") {
                ctx.save();
                ctx.strokeStyle = coreCol;
                ctx.globalAlpha = 0.9;
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 1.06, gameState.time * 10, gameState.time * 10 + 2.1);
                ctx.stroke();
                ctx.strokeStyle = auraCol;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 1.16, -gameState.time * 12, -gameState.time * 12 + 1.7);
                ctx.stroke();
                ctx.restore();
            } else if (pr.isCurving && !pr.lockPerdido && !pr.rebatido) {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius * 1.38, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.fillStyle = coreCol;
            ctx.beginPath();
            ctx.arc(pr.x, pr.y, pr.radius * 0.72, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function renderAreaExplosions() {
        if (!Array.isArray(gameState.areaExplosions)) return;
        for (const ae of gameState.areaExplosions) {
            const alpha = clamp(ae.life / ae.maxLife, 0, 1);
            const r = Math.max(8, ae.radius);
            ctx.save();

            if (ae.isTaiyoken || ae.isFusionFlash) {
                const sunGrad = ctx.createRadialGradient(ae.x, ae.y, r * 0.05, ae.x, ae.y, r * 1.15);
                sunGrad.addColorStop(0, "#ffffff");
                sunGrad.addColorStop(0.35, ae.isFusionFlash && ae.color === "#38bdf8" ? "rgba(56, 189, 248, 0.85)" : "rgba(254, 240, 138, 0.88)");
                sunGrad.addColorStop(0.75, ae.isFusionFlash && ae.color === "#38bdf8" ? "rgba(250, 204, 21, 0.35)" : "rgba(250, 204, 21, 0.35)");
                sunGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
                ctx.globalAlpha = alpha * 0.92;
                ctx.fillStyle = sunGrad;
                ctx.beginPath();
                ctx.arc(ae.x, ae.y, r * 1.15, 0, Math.PI * 2);
                ctx.fill();

                // Raios solares radiais do Clarão Solar (Taiyoken) / Clarão de Fusão
                ctx.strokeStyle = "#ffffff";
                ctx.lineCap = "round";
                ctx.lineWidth = 4 * alpha + 1.5;
                for (let s = 0; s < 12; s++) {
                    const ang = (s / 12) * Math.PI * 2 + gameState.time * 1.8;
                    ctx.beginPath();
                    ctx.moveTo(ae.x + Math.cos(ang) * (r * 0.16), ae.y + Math.sin(ang) * (r * 0.16));
                    ctx.lineTo(ae.x + Math.cos(ang) * (r * 1.05), ae.y + Math.sin(ang) * (r * 1.05));
                    ctx.stroke();
                }
                ctx.restore();
                continue;
            }

            const isRelampago = Boolean(
                ae.isRelampago ||
                ae.skillId === "relampago_absolvicao" ||
                ((ae.color === "#c084fc" || ae.color === "#a855f7" || ae.color === "#9333ea") &&
                    (ae.coreColor === "#ffffff" || ae.coreColor === "#f8fafc"))
            );
            if (isRelampago) {
                const relGrad = ctx.createRadialGradient(ae.x, ae.y, r * 0.06, ae.x, ae.y, r);
                relGrad.addColorStop(0, "#ffffff");
                relGrad.addColorStop(0.32, "rgba(233, 213, 255, 0.92)");
                relGrad.addColorStop(0.68, "rgba(147, 51, 234, 0.72)");
                relGrad.addColorStop(1, "rgba(88, 28, 135, 0)");

                ctx.globalAlpha = alpha * 0.84;
                ctx.fillStyle = relGrad;
                ctx.beginPath();
                ctx.arc(ae.x, ae.y, r, 0, Math.PI * 2);
                ctx.fill();

                // Relâmpagos divinos branco-púrpura irradiando do centro (Relâmpago da Absolvição)
                ctx.globalAlpha = alpha * 0.95;
                ctx.lineCap = "round";
                for (let b = 0; b < 10; b++) {
                    const baseAng = (b / 10) * Math.PI * 2 + Math.sin(gameState.time * 16 + b) * 0.12;
                    const midR = r * 0.52;
                    const midAng = baseAng + (b % 2 === 0 ? 0.18 : -0.18);
                    ctx.strokeStyle = b % 2 === 0 ? "#ffffff" : "#d8b4fe";
                    ctx.lineWidth = (b % 2 === 0 ? 4.2 : 3.2) * alpha + 1.2;
                    ctx.beginPath();
                    ctx.moveTo(ae.x, ae.y);
                    ctx.lineTo(ae.x + Math.cos(midAng) * midR, ae.y + Math.sin(midAng) * midR);
                    ctx.lineTo(ae.x + Math.cos(baseAng) * r * 1.06, ae.y + Math.sin(baseAng) * r * 1.06);
                    ctx.stroke();
                }

                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 4 * alpha + 1.5;
                ctx.beginPath();
                ctx.arc(ae.x, ae.y, r * 0.95, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
                continue;
            }

            const domeGrad = ctx.createRadialGradient(ae.x, ae.y, r * 0.08, ae.x, ae.y, r);
            domeGrad.addColorStop(0, ae.coreColor || "#fef9c3");
            domeGrad.addColorStop(0.55, ae.color || "#facc15");
            domeGrad.addColorStop(0.88, ae.color || "#facc15");
            domeGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

            ctx.globalAlpha = alpha * 0.62;
            ctx.fillStyle = domeGrad;
            ctx.beginPath();
            ctx.arc(ae.x, ae.y, r, 0, Math.PI * 2);
            ctx.fill();

            if (ae.isKikoho) {
                const sq = r * 0.78;
                ctx.globalAlpha = alpha * 0.85;
                ctx.strokeStyle = "#fef08a";
                ctx.lineWidth = 4.5 * alpha + 1.5;
                ctx.strokeRect(ae.x - sq, ae.y - sq, sq * 2, sq * 2);
            }

            ctx.globalAlpha = alpha * 0.92;
            ctx.strokeStyle = ae.coreColor || "#ffffff";
            ctx.lineWidth = 4.5 * alpha + 1.5;
            ctx.beginPath();
            ctx.arc(ae.x, ae.y, r * 0.96, 0, Math.PI * 2);
            ctx.stroke();

            ctx.globalAlpha = alpha * 0.72;
            ctx.strokeStyle = ae.color || "#facc15";
            ctx.lineWidth = 7 * alpha + 2;
            ctx.beginPath();
            ctx.arc(ae.x, ae.y, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.restore();
        }
    }

    function drawArenaDropArt(c, itemId, isFlash = false) {
        c.save();
        if (itemId === "semente_deuses") {
            // Semente dos Deuses (feijão verde cel-shaded brilhante)
            c.beginPath();
            c.moveTo(-12, 2);
            c.quadraticCurveTo(-15, -12, -2, -13);
            c.quadraticCurveTo(13, -12, 13, 1);
            c.quadraticCurveTo(12, 13, 0, 12);
            c.quadraticCurveTo(-8, 11, -12, 2);
            c.closePath();
            c.fillStyle = isFlash ? "#ffffff" : "#22c55e";
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = isFlash ? "#ffffff" : "#15803d";
            c.fillRect(-16, 2, 32, 14);
            c.fillStyle = "#bbf7d0";
            c.beginPath();
            c.ellipse(-4, -6, 6, 3, -0.35, 0, Math.PI * 2);
            c.fill();
            c.restore();
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 2.4;
            c.stroke();
            // Folha / broto sutil
            c.beginPath();
            c.moveTo(4, -12);
            c.quadraticCurveTo(10, -20, 15, -16);
            c.quadraticCurveTo(11, -10, 4, -12);
            c.closePath();
            c.fillStyle = "#86efac";
            c.fill();
            c.stroke();
        } else if (itemId === "capsula_barreira") {
            // Cápsula Hoi-Poi azul/branca com marca CC
            c.save();
            c.rotate(-0.22);
            drawRoundedRectOn(c, -10, -16, 20, 32, 9);
            c.fillStyle = isFlash ? "#ffffff" : "#f8fafc";
            c.fill();
            c.save();
            drawRoundedRectOn(c, -10, -16, 20, 32, 9);
            c.clip();
            c.fillStyle = isFlash ? "#ffffff" : "#0284c7";
            c.fillRect(-12, 0, 24, 18);
            c.fillStyle = "#94a3b8";
            c.fillRect(-12, -18, 24, 6);
            c.restore();
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 2.4;
            drawRoundedRectOn(c, -10, -16, 20, 32, 9);
            c.stroke();
            c.beginPath();
            c.moveTo(-10, 0);
            c.lineTo(10, 0);
            c.stroke();
            c.fillStyle = "#0f172a";
            c.font = "900 7.5px 'Segoe UI', sans-serif";
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillText("CC", 0, -5.5);
            c.restore();
        } else if (itemId === "orbe_genki") {
            // Orbe de Genki Pura azul luminoso
            const g = c.createRadialGradient(0, 0, 3, 0, 0, 18);
            g.addColorStop(0, "#ffffff");
            g.addColorStop(0.55, isFlash ? "#ffffff" : "#38bdf8");
            g.addColorStop(1, "rgba(14, 165, 233, 0)");
            c.fillStyle = g;
            c.beginPath();
            c.arc(0, 0, 18, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#e0f2fe";
            c.strokeStyle = "#0284c7";
            c.lineWidth = 2.2;
            c.beginPath();
            c.arc(0, 0, 12.5, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.strokeStyle = "#ffffff";
            c.lineWidth = 1.8;
            c.beginPath();
            c.ellipse(0, 0, 17, 6.5, gameState.time * 4, 0, Math.PI * 1.4);
            c.stroke();
        } else if (itemId === "fruta_poder") {
            // Fruta da Árvore do Poder carmesim com folha
            c.beginPath();
            c.moveTo(0, -15);
            c.quadraticCurveTo(15, -9, 13, 4);
            c.quadraticCurveTo(8, 15, 0, 16);
            c.quadraticCurveTo(-8, 15, -13, 4);
            c.quadraticCurveTo(-15, -9, 0, -15);
            c.closePath();
            c.fillStyle = isFlash ? "#ffffff" : "#dc2626";
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = isFlash ? "#ffffff" : "#7f1d1d";
            c.fillRect(0, -18, 18, 36);
            c.fillStyle = "#fca5a5";
            c.beginPath();
            c.ellipse(-5, -4, 3.5, 6, 0.25, 0, Math.PI * 2);
            c.fill();
            c.restore();
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 2.3;
            c.stroke();
            // Folha verde
            c.beginPath();
            c.moveTo(0, -15);
            c.quadraticCurveTo(8, -22, 13, -17);
            c.quadraticCurveTo(7, -11, 0, -15);
            c.closePath();
            c.fillStyle = "#22c55e";
            c.fill();
            c.stroke();
        } else if (itemId === "fragmento_katchin") {
            // Cristal metálico Katchin facetado
            c.beginPath();
            c.moveTo(0, -17);
            c.lineTo(13, -5);
            c.lineTo(10, 13);
            c.lineTo(-2, 17);
            c.lineTo(-13, 7);
            c.lineTo(-11, -8);
            c.closePath();
            c.fillStyle = isFlash ? "#ffffff" : "#94a3b8";
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = isFlash ? "#ffffff" : "#475569";
            c.beginPath();
            c.moveTo(0, -17);
            c.lineTo(13, -5);
            c.lineTo(10, 13);
            c.lineTo(0, 0);
            c.closePath();
            c.fill();
            c.fillStyle = "#f8fafc";
            c.beginPath();
            c.moveTo(0, -17);
            c.lineTo(-11, -8);
            c.lineTo(0, 0);
            c.closePath();
            c.fill();
            c.restore();
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 2.4;
            c.stroke();
        } else {
            // Água Ultra Sagrada (frasco dourado/ciano)
            c.beginPath();
            c.moveTo(-4, -14);
            c.lineTo(4, -14);
            c.lineTo(5, -8);
            c.quadraticCurveTo(14, -3, 12, 8);
            c.quadraticCurveTo(10, 16, 0, 16);
            c.quadraticCurveTo(-10, 16, -12, 8);
            c.quadraticCurveTo(-14, -3, -5, -8);
            c.closePath();
            c.fillStyle = isFlash ? "#ffffff" : "#38bdf8";
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = isFlash ? "#ffffff" : "#0284c7";
            c.fillRect(-15, 3, 30, 16);
            c.fillStyle = "rgba(255, 255, 255, 0.72)";
            c.fillRect(-7, -4, 3.5, 13);
            c.restore();
            c.strokeStyle = ANIME_INK;
            c.lineWidth = 2.3;
            c.stroke();
            // Rolha / gargalo dourado
            drawInkRect(c, false, -5.5, -18, 11, 5, 2, "#f59e0b", null, 1.8);
            drawInkRect(c, false, -7, -10, 14, 4, 1.5, "#fde047", null, 1.6);
        }
        c.restore();
    }

    function renderArenaDrops() {
        const drops = Array.isArray(gameState.arenaDrops) ? gameState.arenaDrops : [];
        if (drops.length === 0) return;

        for (const drop of drops) {
            if (!drop || !drop.item) continue;
            const item = drop.item;
            const bob = Math.sin(gameState.time * 4.2 + (drop.bobPhase || 0)) * 5.5;
            const drawY = drop.y + bob;

            ctx.save();
            if (drop.phase === "TELEGRAPH") {
                const maxTel = Math.max(0.1, drop.maxPhaseTimer || 2.2);
                const prog = clamp(1 - drop.phaseTimer / maxTel, 0, 1);

                // Feixe vertical de luz na cor do item
                const beamW = lerp(34, 18, prog);
                const beamGrad = ctx.createLinearGradient(drop.x - beamW, 0, drop.x + beamW, 0);
                beamGrad.addColorStop(0, "rgba(0,0,0,0)");
                beamGrad.addColorStop(0.5, item.cor);
                beamGrad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.globalAlpha = 0.28 + Math.sin(gameState.time * 14) * 0.10;
                ctx.fillStyle = beamGrad;
                ctx.fillRect(drop.x - beamW, CONFIG.ARENA.CEILING_MARGIN - 40, beamW * 2, drop.y - CONFIG.ARENA.CEILING_MARGIN + 40);

                // Anel de progresso de 2.2s
                ctx.globalAlpha = 0.9;
                ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
                ctx.lineWidth = 6;
                ctx.beginPath();
                ctx.arc(drop.x, drawY, 30, 0, Math.PI * 2);
                ctx.stroke();

                ctx.strokeStyle = item.cor;
                ctx.lineWidth = 4.2;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.arc(drop.x, drawY, 30, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * prog);
                ctx.stroke();

                // Ícone translúcido flutuando
                ctx.globalAlpha = 0.42 + prog * 0.30;
                ctx.translate(drop.x, drawY);
                drawArenaDropArt(ctx, item.id, false);
                ctx.restore();

                ctx.save();
                ctx.font = "900 10.5px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
                ctx.lineWidth = 3.5;
                ctx.strokeText(item.nomeCurto, drop.x, drawY + 46);
                ctx.fillStyle = item.corSec || "#ffffff";
                ctx.fillText(item.nomeCurto, drop.x, drawY + 46);
                ctx.restore();
                continue;
            }

            // Fase ACTIVE
            const maxExp = Math.max(0.1, drop.maxPhaseTimer || 12.0);
            const remRatio = clamp(drop.phaseTimer / maxExp, 0, 1);
            const blink = drop.phaseTimer <= 3.0 ? (0.55 + Math.sin(gameState.time * 22) * 0.45) : 1.0;
            const pulse = 1 + Math.sin(gameState.time * 6.5) * 0.08;

            // Aura pulsante
            ctx.globalAlpha = 0.72 * blink;
            const auraGrad = ctx.createRadialGradient(drop.x, drawY, 6, drop.x, drawY, 44 * pulse);
            auraGrad.addColorStop(0, "#ffffff");
            auraGrad.addColorStop(0.45, item.cor);
            auraGrad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.arc(drop.x, drawY, 44 * pulse, 0, Math.PI * 2);
            ctx.fill();

            // Anel de tempo restante (12s)
            ctx.globalAlpha = 0.88 * blink;
            ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(drop.x, drawY, 30, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = drop.hp < drop.maxHp ? "#f97316" : item.cor;
            ctx.lineWidth = 3.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(drop.x, drawY, 30, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * remRatio);
            ctx.stroke();

            // Arte cel-shaded do item
            ctx.save();
            ctx.globalAlpha = blink;
            ctx.translate(drop.x, drawY);
            const flash = (drop.hitFlashTimer || 0) > 0 && Math.floor(gameState.time * 28) % 2 === 0;
            drawArenaDropArt(ctx, item.id, flash);

            // Rachadura / indicador visual se já levou 1/2 hit de energia
            if (drop.hp < drop.maxHp) {
                ctx.strokeStyle = "#fde047";
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(-9, -11);
                ctx.lineTo(-1, -1);
                ctx.lineTo(-6, 6);
                ctx.lineTo(5, 13);
                ctx.stroke();
            }
            ctx.restore();

            ctx.globalAlpha = blink;
            ctx.font = "900 10.5px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
            ctx.lineWidth = 3.5;
            const dropTag = drop.hp < drop.maxHp ? `${item.nomeCurto} (1 HP)` : item.nomeCurto;
            ctx.strokeText(dropTag, drop.x, drawY + 46);
            ctx.fillStyle = drop.hp < drop.maxHp ? "#fbbf24" : (item.corSec || "#ffffff");
            ctx.fillText(dropTag, drop.x, drawY + 46);
            ctx.restore();
        }
    }

    function renderOffscreenDropIndicator() {
        const drops = Array.isArray(gameState.arenaDrops) ? gameState.arenaDrops : [];
        if (drops.length === 0) return;
        const drop = drops[0];
        if (!drop || !drop.item) return;

        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const z = gameState.camera.zoom;

        const screenX = vw * 0.5 + (drop.x - gameState.camera.x) * z;
        const screenY = vh * 0.5 + (drop.y - gameState.camera.y) * z;

        if (screenX >= 28 && screenX <= vw - 28 && screenY >= 28 && screenY <= vh - 28) return;

        const angle = Math.atan2(screenY - vh * 0.5, screenX - vw * 0.5);
        const margin = 42;
        const ix = clamp(screenX, margin, vw - margin);
        const iy = clamp(screenY, margin + 88, vh - margin - 26);

        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(angle);
        ctx.fillStyle = drop.item.cor || "#fde047";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.font = "800 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(6, 10, 20, 0.9)";
        ctx.lineWidth = 3;
        ctx.strokeText(drop.item.nomeCurto, ix, iy + 19);
        ctx.fillStyle = drop.item.corSec || "#ffffff";
        ctx.fillText(drop.item.nomeCurto, ix, iy + 19);
        ctx.restore();
    }

    const DRAGON_BALL_STAR_OFFSETS = {
        1: [[0, 0]],
        2: [[-0.32, -0.24], [0.32, 0.24]],
        3: [[0, -0.38], [-0.34, 0.25], [0.34, 0.25]],
        4: [[-0.30, -0.30], [0.30, -0.30], [-0.30, 0.30], [0.30, 0.30]],
        5: [
            [0, -0.44],
            [0.42, -0.14],
            [0.26, 0.36],
            [-0.26, 0.36],
            [-0.42, -0.14]
        ],
        6: [
            [0, 0],
            [0, -0.46],
            [0.44, -0.14],
            [0.27, 0.38],
            [-0.27, 0.38],
            [-0.44, -0.14]
        ],
        7: [
            [0, 0],
            [0, -0.48],
            [0.42, -0.24],
            [0.42, 0.24],
            [0, 0.48],
            [-0.42, 0.24],
            [-0.42, -0.24]
        ]
    };

    function drawMiniFivePointStar(c, sx, sy, r) {
        c.beginPath();
        for (let i = 0; i < 10; i++) {
            const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
            const rad = i % 2 === 0 ? r : r * 0.44;
            const px = sx + Math.cos(ang) * rad;
            const py = sy + Math.sin(ang) * rad;
            if (i === 0) c.moveTo(px, py);
            else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
    }

    function drawDragonBallArt(c, stars, radius = 18, drawStars = true) {
        c.save();
        const ballGrad = c.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.12, 0, 0, radius);
        ballGrad.addColorStop(0, "#fef08a");
        ballGrad.addColorStop(0.55, "#f59e0b");
        ballGrad.addColorStop(1, "#ea580c");

        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.fillStyle = ballGrad;
        c.fill();

        // Sombra cel-shaded sutil na borda inferior direita
        c.save();
        c.clip();
        c.fillStyle = "rgba(194, 65, 12, 0.38)";
        c.beginPath();
        c.arc(radius * 0.32, radius * 0.35, radius * 0.95, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Estrelas vermelhas canônicas
        if (drawStars) {
            const pts = DRAGON_BALL_STAR_OFFSETS[stars] || DRAGON_BALL_STAR_OFFSETS[1];
            const starR = stars >= 6 ? radius * 0.145 : (stars >= 4 ? radius * 0.16 : radius * 0.20);
            c.fillStyle = "#dc2626";
            for (const [ox, oy] of pts) {
                drawMiniFivePointStar(c, ox * radius, oy * radius, starR);
            }
        }

        // Brilho especular cristalino
        c.fillStyle = "rgba(255, 255, 255, 0.78)";
        c.beginPath();
        c.ellipse(-radius * 0.34, -radius * 0.36, radius * 0.26, radius * 0.15, -0.55, 0, Math.PI * 2);
        c.fill();

        // Contorno anime
        c.strokeStyle = ANIME_INK;
        c.lineWidth = Math.max(1.5, radius * 0.12);
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.stroke();
        c.restore();
    }

    function renderDbContainers() {
        if (!gameState.dragonBallMode || !Array.isArray(gameState.dbContainers) || gameState.dbContainers.length === 0) return;
        const groundY = CONFIG.ARENA.GROUND_Y;

        // IMPORTANTE: Caixas/rochas verdadeiras e falsas têm aparência 100% IDÊNTICA (zero spoiler visual)
        for (const c of gameState.dbContainers) {
            if (!c || c.broken) continue;
            const r = c.radius || 28;
            const alt = Math.max(0, groundY - c.y);
            const shadowScale = clamp(1 - alt / 700, 0.35, 1.0);

            ctx.save();
            ctx.fillStyle = "rgba(2, 6, 23, 0.38)";
            ctx.beginPath();
            ctx.ellipse(c.x, groundY - 2, r * 0.95 * shadowScale, r * 0.28 * shadowScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.translate(c.x, c.y);
            if (c.visualType === "rocha") {
                // Rocha selada estilo Dragon Ball
                ctx.fillStyle = "#78716c";
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(-r * 0.92, r * 0.72);
                ctx.lineTo(-r * 0.96, -r * 0.15);
                ctx.lineTo(-r * 0.42, -r * 0.92);
                ctx.lineTo(r * 0.46, -r * 0.88);
                ctx.lineTo(r * 0.98, -r * 0.08);
                ctx.lineTo(r * 0.86, r * 0.78);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Faceta iluminada
                ctx.fillStyle = "#a8a29e";
                ctx.beginPath();
                ctx.moveTo(-r * 0.72, -r * 0.12);
                ctx.lineTo(-r * 0.36, -r * 0.78);
                ctx.lineTo(r * 0.25, -r * 0.74);
                ctx.lineTo(r * 0.10, -r * 0.05);
                ctx.closePath();
                ctx.fill();

                // Sombra cel-shaded
                ctx.fillStyle = "rgba(41, 37, 36, 0.45)";
                ctx.beginPath();
                ctx.moveTo(r * 0.10, -r * 0.05);
                ctx.lineTo(r * 0.82, -r * 0.04);
                ctx.lineTo(r * 0.76, r * 0.68);
                ctx.lineTo(-r * 0.32, r * 0.68);
                ctx.closePath();
                ctx.fill();

                // Rachaduras / selo místico
                ctx.strokeStyle = "#292524";
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(-r * 0.34, -r * 0.48);
                ctx.lineTo(-r * 0.04, -r * 0.08);
                ctx.lineTo(r * 0.38, -r * 0.30);
                ctx.moveTo(-r * 0.04, -r * 0.08);
                ctx.lineTo(r * 0.14, r * 0.45);
                ctx.stroke();
            } else {
                // Caixote Exército Red Ribbon com insígnia "RR" vermelha
                const s = r * 1.82;
                const half = s * 0.5;
                ctx.fillStyle = "#b45309";
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 2.6;
                drawRoundedRectPath(-half, -half, s, s, 4);
                ctx.fill();
                ctx.stroke();

                // Moldura metálica e ripa diagonal
                ctx.fillStyle = "#d97706";
                ctx.fillRect(-half + 5, -half + 5, s - 10, s - 10);
                ctx.strokeStyle = "#78350f";
                ctx.lineWidth = 2.2;
                ctx.strokeRect(-half + 5, -half + 5, s - 10, s - 10);
                ctx.beginPath();
                ctx.moveTo(-half + 6, -half + 6);
                ctx.lineTo(half - 6, half - 6);
                ctx.stroke();

                // Cantoneiras metálicas escuras
                ctx.fillStyle = "#334155";
                const corner = 7;
                ctx.fillRect(-half, -half, corner, corner);
                ctx.fillRect(half - corner, -half, corner, corner);
                ctx.fillRect(-half, half - corner, corner, corner);
                ctx.fillRect(half - corner, half - corner, corner, corner);

                // Insígnia "RR" vermelha
                ctx.fillStyle = "#dc2626";
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#ffffff";
                ctx.font = "900 11px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("RR", 0, 0.8);
            }
            ctx.restore();
        }
    }

    function renderDbScatterArcs() {
        const ws = gameState.dbWishState;
        if (!gameState.dragonBallMode || !ws || !Array.isArray(ws.scatterArcs) || ws.scatterArcs.length === 0) return;

        for (const arc of ws.scatterArcs) {
            const dur = arc.duration || 1.45;
            const prog = clamp((arc.t || 0) / dur, 0, 1);
            if (prog >= 1) continue;
            const t = arc.t || 0;
            const px = arc.startX + arc.vx * t;
            const py = arc.startY + arc.vy * t + 180 * t * t;
            const prevT = Math.max(0, t - 0.14);
            const tx = arc.startX + arc.vx * prevT;
            const ty = arc.startY + arc.vy * prevT + 180 * prevT * prevT;

            ctx.save();
            ctx.globalAlpha = clamp(1 - prog * 0.65, 0, 1);
            const grad = ctx.createLinearGradient(tx, ty, px, py);
            grad.addColorStop(0, "rgba(250, 204, 21, 0)");
            grad.addColorStop(1, "rgba(254, 249, 195, 0.95)");
            ctx.strokeStyle = grad;
            ctx.lineWidth = 8;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(px, py);
            ctx.stroke();

            ctx.translate(px, py);
            drawDragonBallArt(ctx, arc.stars, 13, true);
            ctx.restore();
        }
    }

    function renderDragonBalls() {
        if (!gameState.dragonBallMode || !Array.isArray(gameState.dragonBalls)) return;
        const cfg = CONFIG.DRAGON_BALLS || {};
        const isNamek = gameState.arenaId === "namekusei" || gameState.arenaId === "namekusei_chamas";
        const r = (cfg.raioFisica || 18) * (isNamek ? (cfg.namekRadiusScale || 1.20) : 1.0);
        const maxTel = Math.max(0.1, cfg.telegrafiaDuracao || 1.5);

        for (const ball of gameState.dragonBalls) {
            if (!ball || ball.state === "UNSPAWNED" || ball.state === "HELD" || ball.state === "IN_CONTAINER") continue;

            if (ball.state === "TELEGRAPH") {
                const prog = clamp(1 - (ball.telegraphTimer || 0) / maxTel, 0, 1);
                const bob = Math.sin(gameState.time * 4.5 + (ball.bobPhase || 0)) * 4;
                const drawY = ball.y + bob;

                ctx.save();
                const beamW = lerp(34, 16, prog);
                const beamGrad = ctx.createLinearGradient(ball.x - beamW, 0, ball.x + beamW, 0);
                beamGrad.addColorStop(0, "rgba(245, 158, 11, 0)");
                beamGrad.addColorStop(0.5, "rgba(253, 224, 71, 0.85)");
                beamGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
                ctx.globalAlpha = 0.34 + Math.sin(gameState.time * 15) * 0.10;
                ctx.fillStyle = beamGrad;
                ctx.fillRect(ball.x - beamW, CONFIG.ARENA.CEILING_MARGIN - 40, beamW * 2, ball.y - CONFIG.ARENA.CEILING_MARGIN + 40);

                ctx.globalAlpha = 0.92;
                ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(ball.x, drawY, r + 9, 0, Math.PI * 2);
                ctx.stroke();

                ctx.strokeStyle = "#fde047";
                ctx.lineWidth = 3.8;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.arc(ball.x, drawY, r + 9, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * prog);
                ctx.stroke();

                ctx.globalAlpha = 0.44 + prog * 0.34;
                ctx.translate(ball.x, drawY);
                drawDragonBallArt(ctx, ball.stars, r, true);
                ctx.restore();

                ctx.save();
                ctx.font = "900 10.5px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
                ctx.lineWidth = 3.2;
                ctx.strokeText(`${ball.stars}★`, ball.x, drawY + r + 19);
                ctx.fillStyle = "#fde047";
                ctx.fillText(`${ball.stars}★`, ball.x, drawY + r + 19);
                ctx.restore();
                continue;
            }

            // Fase FREE
            const pulse = 1 + Math.sin(gameState.time * 7 + (ball.bobPhase || 0)) * 0.10;
            const isCorrupted = Boolean(ball.corrupted);
            ctx.save();
            const haloGrad = ctx.createRadialGradient(ball.x, ball.y, 4, ball.x, ball.y, (r + 16) * pulse);
            if (isCorrupted) {
                haloGrad.addColorStop(0, "rgba(216, 180, 254, 0.82)");
                haloGrad.addColorStop(0.5, "rgba(126, 34, 206, 0.55)");
                haloGrad.addColorStop(1, "rgba(88, 28, 135, 0)");
            } else {
                haloGrad.addColorStop(0, "rgba(254, 240, 138, 0.85)");
                haloGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.45)");
                haloGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
            }
            ctx.fillStyle = haloGrad;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, (r + 16) * pulse, 0, Math.PI * 2);
            ctx.fill();

            if (ball.pickupLockTimer > 0) {
                ctx.strokeStyle = isCorrupted ? "rgba(192, 132, 252, 0.78)" : "rgba(253, 224, 71, 0.72)";
                ctx.lineWidth = 2;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.arc(ball.x, ball.y, r + 6, gameState.time * 6, gameState.time * 6 + Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            ctx.translate(ball.x, ball.y);
            drawDragonBallArt(ctx, ball.stars, r, true);
            if (isCorrupted) {
                // Rachaduras sombrias GT Corrompido
                ctx.strokeStyle = "#3b0764";
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(-r * 0.55, -r * 0.25);
                ctx.lineTo(-r * 0.10, r * 0.05);
                ctx.lineTo(r * 0.35, -r * 0.40);
                ctx.moveTo(-r * 0.10, r * 0.05);
                ctx.lineTo(r * 0.18, r * 0.62);
                ctx.stroke();
            }
            ctx.restore();

            ctx.save();
            ctx.font = "900 10.5px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
            ctx.lineWidth = 3.2;
            ctx.strokeText(`${ball.stars}★`, ball.x, ball.y + r + 15);
            ctx.fillStyle = "#fef08a";
            ctx.fillText(`${ball.stars}★`, ball.x, ball.y + r + 15);
            ctx.restore();
        }
    }

    function renderOffscreenDragonBallIndicators() {
        if (!gameState.dragonBallMode || !Array.isArray(gameState.dragonBalls)) return;
        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const z = gameState.camera.zoom;

        for (const ball of gameState.dragonBalls) {
            if (!ball || ball.state !== "FREE") continue;
            const screenX = vw * 0.5 + (ball.x - gameState.camera.x) * z;
            const screenY = vh * 0.5 + (ball.y - gameState.camera.y) * z;

            if (screenX >= 28 && screenX <= vw - 28 && screenY >= 28 && screenY <= vh - 28) continue;

            const angle = Math.atan2(screenY - vh * 0.5, screenX - vw * 0.5);
            const margin = 40;
            const ix = clamp(screenX, margin, vw - margin);
            const iy = clamp(screenY, margin + 88, vh - margin - 26);

            ctx.save();
            ctx.translate(ix, iy);
            ctx.rotate(angle);
            ctx.fillStyle = "#f59e0b";
            ctx.strokeStyle = "#fef08a";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(13, 0);
            ctx.lineTo(-8, -7);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-8, 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            ctx.save();
            ctx.font = "900 10px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.strokeStyle = "rgba(6, 10, 20, 0.92)";
            ctx.lineWidth = 3;
            ctx.strokeText(`${ball.stars}★`, ix, iy + 18);
            ctx.fillStyle = "#fde047";
            ctx.fillText(`${ball.stars}★`, ix, iy + 18);
            ctx.restore();
        }
    }

    function renderFusionSequences() {
        if (!gameState.fusionState) return;
        for (const teamKey of ["A", "B"]) {
            const fs = gameState.fusionState[teamKey];
            if (!fs || !fs.inSequence) continue;

            const midX = typeof fs.midX === "number" ? fs.midX : CONFIG.ARENA.WIDTH * 0.5;
            const midY = typeof fs.midY === "number" ? fs.midY : CONFIG.ARENA.GROUND_Y - 120;
            const isMetamoru = fs.method === "METAMORU";
            const colMain = isMetamoru ? "#38bdf8" : "#facc15";
            const colSec = isMetamoru ? "#facc15" : "#fef08a";
            const pulse = 1 + Math.sin(gameState.time * 22) * 0.14;

            ctx.save();
            // Dois feixes de energia convergindo dos lutadores originais até (midX, midY)
            if (Array.isArray(fs.originalFighters)) {
                for (let i = 0; i < Math.min(2, fs.originalFighters.length); i++) {
                    const orig = fs.originalFighters[i];
                    if (!orig) continue;
                    const ox = orig.x;
                    const oy = orig.y + (orig.floatOffsetY || 0);

                    ctx.save();
                    ctx.lineCap = "round";
                    ctx.strokeStyle = i === 0 ? colMain : colSec;
                    ctx.globalAlpha = 0.52;
                    ctx.lineWidth = 18 * pulse;
                    ctx.beginPath();
                    ctx.moveTo(ox, oy);
                    ctx.lineTo(midX, midY);
                    ctx.stroke();

                    ctx.strokeStyle = "#ffffff";
                    ctx.globalAlpha = 0.94;
                    ctx.lineWidth = 6.5 * pulse;
                    ctx.beginPath();
                    ctx.moveTo(ox, oy);
                    ctx.lineTo(midX, midY);
                    ctx.stroke();

                    const nodeGrad = ctx.createRadialGradient(ox, oy, 4, ox, oy, 38 * pulse);
                    nodeGrad.addColorStop(0, "#ffffff");
                    nodeGrad.addColorStop(0.55, i === 0 ? colMain : colSec);
                    nodeGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.globalAlpha = 0.85;
                    ctx.fillStyle = nodeGrad;
                    ctx.beginPath();
                    ctx.arc(ox, oy, 38 * pulse, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            if (isMetamoru) {
                // Anel azul-dourado rotativo da Dança Metamoru
                const ringR = 64 * pulse;
                const glow = ctx.createRadialGradient(midX, midY, 8, midX, midY, ringR * 1.45);
                glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
                glow.addColorStop(0.45, "rgba(56, 189, 248, 0.65)");
                glow.addColorStop(0.8, "rgba(250, 204, 21, 0.35)");
                glow.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(midX, midY, ringR * 1.45, 0, Math.PI * 2);
                ctx.fill();

                ctx.save();
                ctx.translate(midX, midY);
                ctx.rotate(gameState.time * 6.5);
                ctx.strokeStyle = "#38bdf8";
                ctx.lineWidth = 5;
                ctx.setLineDash([18, 10]);
                ctx.beginPath();
                ctx.arc(0, 0, ringR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.rotate(-gameState.time * 12);
                ctx.strokeStyle = "#facc15";
                ctx.lineWidth = 3.8;
                ctx.setLineDash([12, 8]);
                ctx.beginPath();
                ctx.arc(0, 0, ringR * 0.74, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            } else {
                // Clarão dourado radiante dos Brincos Potara
                const potR = 72 * pulse;
                const glow = ctx.createRadialGradient(midX, midY, 10, midX, midY, potR * 1.5);
                glow.addColorStop(0, "rgba(255, 255, 255, 0.98)");
                glow.addColorStop(0.45, "rgba(250, 204, 21, 0.78)");
                glow.addColorStop(0.85, "rgba(245, 158, 11, 0.25)");
                glow.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(midX, midY, potR * 1.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.save();
                ctx.translate(midX, midY);
                ctx.rotate(gameState.time * 4.0);
                ctx.strokeStyle = "#fef08a";
                ctx.lineWidth = 3.6;
                for (let r = 0; r < 8; r++) {
                    const ang = (r / 8) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(ang) * 14, Math.sin(ang) * 14);
                    ctx.lineTo(Math.cos(ang) * potR * 1.18, Math.sin(ang) * potR * 1.18);
                    ctx.stroke();
                }
                ctx.strokeStyle = "#facc15";
                ctx.lineWidth = 4.2;
                ctx.beginPath();
                ctx.arc(0, 0, potR * 0.62, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(midX, midY, 18 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function renderShenlongWorldSequence() {
        const seq = gameState.shenlongSequence;
        const ws = gameState.dbWishState;
        const hasSeq = Boolean(seq && seq.active);
        const hasWish = Boolean(ws && ws.active);
        if (!gameState.dragonBallMode || (!hasSeq && !hasWish)) return;

        const maxT = hasWish ? 1.0 : Math.max(0.1, seq.maxTimer || 4.4);
        const prog = hasWish ? 0.92 : clamp(1 - (seq.timer || 0) / maxT, 0, 1);
        const cx = (hasWish ? ws.summonerX : seq.winnerX) || CONFIG.ARENA.WIDTH * 0.5;
        const rawY = (hasWish ? ws.summonerY : seq.winnerY) || 780;
        const baseY = Math.min(CONFIG.ARENA.GROUND_Y - 12, rawY + 20);
        const pillarH = lerp(120, 1180, clamp(prog * 1.6, 0, 1));
        const pillarW = lerp(34, 84, Math.sin(Math.min(1, prog * 1.4) * Math.PI * 0.5));
        const dragonType = (hasWish ? ws.dragonType : seq.dragonType) ||
            ((gameState.arenaId === "namekusei" || gameState.arenaId === "namekusei_chamas") ? "PORUNGA" : "SHENLONG");
        const isPorunga = dragonType === "PORUNGA";

        ctx.save();

        // Nuvens tempestuosas no céu ao redor do pilar
        const stormRise = clamp(prog * 1.8, 0, 1);
        ctx.save();
        ctx.globalAlpha = 0.72 * stormRise;
        for (let c = -3; c <= 3; c++) {
            const cloudX = cx + c * 155 + Math.sin(gameState.time * 1.4 + c) * 18;
            const cloudY = baseY - 560 + Math.abs(c) * 26;
            drawAnimeCloud(ctx, cloudX, cloudY, 1.35 + (Math.abs(c) % 2) * 0.35, "#064e3b", "#022c22", 0.85);
        }
        ctx.restore();

        // Pilar dourado vertical subindo ao céu
        const beamGrad = ctx.createLinearGradient(cx - pillarW, 0, cx + pillarW, 0);
        beamGrad.addColorStop(0, "rgba(250, 204, 21, 0)");
        beamGrad.addColorStop(0.28, "rgba(250, 204, 21, 0.45)");
        beamGrad.addColorStop(0.5, "rgba(254, 249, 195, 0.95)");
        beamGrad.addColorStop(0.72, "rgba(250, 204, 21, 0.45)");
        beamGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.fillStyle = beamGrad;
        ctx.fillRect(cx - pillarW, baseY - pillarH, pillarW * 2, pillarH + 30);

        // 7 Esferas brilhando em círculo na base do pilar
        const ringSpin = gameState.time * 2.2;
        for (let s = 1; s <= 7; s++) {
            const ang = ringSpin + ((s - 1) / 7) * Math.PI * 2;
            const bx = cx + Math.cos(ang) * 76;
            const by = baseY - 38 + Math.sin(ang) * 24;
            const g = ctx.createRadialGradient(bx, by, 3, bx, by, 28);
            g.addColorStop(0, "rgba(254, 249, 195, 0.95)");
            g.addColorStop(0.55, "rgba(250, 204, 21, 0.55)");
            g.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(bx, by, 28, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(bx, by);
            drawDragonBallArt(ctx, s, 13, true);
            ctx.restore();
        }

        // Silhueta majestosa em cel-shading de Porunga (Namekusei) ou Shenlong (Terra)
        const dragonRise = clamp((prog - 0.10) / 0.72, 0, 1);
        if (dragonRise > 0.01 && isPorunga) {
            const headY = baseY - lerp(90, 520, dragonRise);
            ctx.save();
            ctx.globalAlpha = clamp(dragonRise * 2.2, 0, 1);
            // Cauda energética afunilando na base
            ctx.fillStyle = "#15803d";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(cx - 22, baseY - 24);
            ctx.quadraticCurveTo(cx - 64, lerp(baseY, headY, 0.45), cx - 78, headY + 95);
            ctx.lineTo(cx + 78, headY + 95);
            ctx.quadraticCurveTo(cx + 64, lerp(baseY, headY, 0.45), cx + 22, baseY - 24);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Torso musculoso de Porunga
            ctx.fillStyle = "#22c55e";
            ctx.beginPath();
            ctx.moveTo(-64 + cx, headY + 110);
            ctx.lineTo(-102 + cx, headY + 10);
            ctx.lineTo(102 + cx, headY + 10);
            ctx.lineTo(64 + cx, headY + 110);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Ombros largos com espinhos pretos e dourados
            for (const dirS of [-1, 1]) {
                ctx.fillStyle = "#16a34a";
                ctx.beginPath();
                ctx.ellipse(cx + dirS * 96, headY + 16, 36, 28, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#18181b";
                ctx.beginPath();
                ctx.moveTo(cx + dirS * 88, headY - 4);
                ctx.lineTo(cx + dirS * 124, headY - 38);
                ctx.lineTo(cx + dirS * 114, headY + 6);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            // Braços cruzados / erguidos
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 26;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx - 104, headY + 26);
            ctx.lineTo(cx - 135, headY + 86);
            ctx.moveTo(cx + 104, headY + 26);
            ctx.lineTo(cx + 135, headY + 86);
            ctx.stroke();
            ctx.strokeStyle = "#22c55e";
            ctx.lineWidth = 18;
            ctx.stroke();

            // Cabeça de Porunga com antenas Namekuseijins
            ctx.translate(cx, headY - 12);
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(-16, -24); ctx.quadraticCurveTo(-34, -64, -52, -52);
            ctx.moveTo(16, -24); ctx.quadraticCurveTo(34, -64, 52, -52);
            ctx.stroke();
            ctx.strokeStyle = "#16a34a";
            ctx.lineWidth = 3.5;
            ctx.stroke();

            ctx.fillStyle = "#16a34a";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(-34, -20);
            ctx.lineTo(0, -38);
            ctx.lineTo(34, -20);
            ctx.lineTo(28, 22);
            ctx.lineTo(0, 32);
            ctx.lineTo(-28, 22);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.ellipse(-14, -4, 7.2, 3.8, -0.25, 0, Math.PI * 2);
            ctx.ellipse(14, -4, 7.2, 3.8, 0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (dragonRise > 0.01) {
            const headY = baseY - lerp(80, 560, dragonRise);
            const headX = cx + Math.sin(dragonRise * 4.2) * 28;
            ctx.save();
            ctx.globalAlpha = clamp(dragonRise * 2.2, 0, 1);

            // Corpo serpenteante verde-esmeralda com contorno anime
            const segCount = 18;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            const traceBody = () => {
                ctx.beginPath();
                for (let k = 0; k <= segCount; k++) {
                    const frac = k / segCount;
                    const sy = lerp(baseY - 24, headY + 26, frac);
                    const sway = Math.sin(frac * Math.PI * 2.6 - gameState.time * 3.0) * (58 * (1 - frac * 0.25));
                    const sx = cx + sway;
                    if (k === 0) ctx.moveTo(sx, sy);
                    else ctx.lineTo(sx, sy);
                }
            };

            traceBody();
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 44;
            ctx.stroke();

            traceBody();
            ctx.strokeStyle = "#15803d";
            ctx.lineWidth = 36;
            ctx.stroke();

            traceBody();
            ctx.strokeStyle = "#22c55e";
            ctx.lineWidth = 24;
            ctx.stroke();

            // Escamas douradas no ventre
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 10;
            ctx.setLineDash([12, 10]);
            traceBody();
            ctx.stroke();
            ctx.setLineDash([]);

            // Cabeça majestosa de Shenlong
            ctx.translate(headX, headY);
            // Chifres (antlers)
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(-18, -16); ctx.lineTo(-42, -58); ctx.lineTo(-56, -50);
            ctx.moveTo(-42, -58); ctx.lineTo(-34, -74);
            ctx.moveTo(18, -16); ctx.lineTo(42, -58); ctx.lineTo(56, -50);
            ctx.moveTo(42, -58); ctx.lineTo(34, -74);
            ctx.stroke();

            ctx.strokeStyle = "#ca8a04";
            ctx.lineWidth = 4;
            ctx.stroke();

            // Bigodes dourados longos
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-24, 6);
            ctx.quadraticCurveTo(-68, 2, -88, 32 + Math.sin(gameState.time * 6) * 8);
            ctx.moveTo(24, 6);
            ctx.quadraticCurveTo(68, 2, 88, 32 - Math.sin(gameState.time * 6) * 8);
            ctx.stroke();

            // Crânio / Focinho cel-shaded
            ctx.fillStyle = "#16a34a";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-30, -18);
            ctx.lineTo(0, -34);
            ctx.lineTo(30, -18);
            ctx.lineTo(26, 16);
            ctx.lineTo(0, 28);
            ctx.lineTo(-26, 16);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Olhos vermelhos luminosos
            ctx.save();
            ctx.shadowColor = "#ef4444";
            ctx.shadowBlur = 14;
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.ellipse(-13, -4, 6.4, 3.6, -0.25, 0, Math.PI * 2);
            ctx.ellipse(13, -4, 6.4, 3.6, 0.25, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#fef08a";
            ctx.beginPath();
            ctx.arc(-13, -4, 2.0, 0, Math.PI * 2);
            ctx.arc(13, -4, 2.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.restore();
        }

        ctx.restore();
    }

    function renderShenlongAtmosphereOverlay(vw, vh) {
        const seq = gameState.shenlongSequence;
        const ws = gameState.dbWishState;
        const hasSeq = Boolean(seq && seq.active);
        const hasWish = Boolean(ws && ws.active);
        if (!gameState.dragonBallMode || (!hasSeq && !hasWish)) return;

        const dragonType = (hasWish ? ws.dragonType : seq.dragonType) ||
            ((gameState.arenaId === "namekusei" || gameState.arenaId === "namekusei_chamas") ? "PORUNGA" : "SHENLONG");

        ctx.save();
        // Céu tempestuoso escuro em toda a tela + relâmpagos
        const stormGrad = ctx.createLinearGradient(0, 0, 0, vh);
        stormGrad.addColorStop(0, "rgba(2, 18, 12, 0.84)");
        stormGrad.addColorStop(0.55, "rgba(4, 24, 16, 0.56)");
        stormGrad.addColorStop(1, "rgba(2, 10, 18, 0.45)");
        ctx.fillStyle = stormGrad;
        ctx.fillRect(0, 0, vw, vh);

        const tick = Math.floor(gameState.time * 10);
        if (tick % 4 === 0) {
            ctx.fillStyle = "rgba(254, 249, 195, 0.08)";
            ctx.fillRect(0, 0, vw, vh);
            ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
            ctx.lineWidth = 2.8;
            const lx = vw * (0.18 + ((tick * 37) % 64) / 100);
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx - 22, vh * 0.14);
            ctx.lineTo(lx + 16, vh * 0.27);
            ctx.lineTo(lx - 10, vh * 0.44);
            ctx.stroke();
        }

        // Banner épico centralizado
        const pulse = 1 + Math.sin(gameState.time * 8) * 0.03;
        ctx.save();
        ctx.translate(vw * 0.5, hasWish ? vh * 0.22 : vh * 0.27);
        ctx.scale(pulse, pulse);
        ctx.textAlign = "center";
        ctx.font = "italic 900 26px 'Segoe UI', sans-serif";
        ctx.strokeStyle = "rgba(4, 14, 10, 0.96)";
        ctx.lineWidth = 6.5;
        const bannerMsg = hasWish
            ? `${dragonType} INVOCADO! — FAÇA SEU DESEJO!`
            : `${dragonType} INVOCADO! — 7 ESFERAS DO DRAGÃO!`;
        ctx.strokeText(bannerMsg, 0, 0);
        const textGrad = ctx.createLinearGradient(0, -20, 0, 6);
        textGrad.addColorStop(0, "#fef9c3");
        textGrad.addColorStop(0.55, "#fde047");
        textGrad.addColorStop(1, "#4ade80");
        ctx.fillStyle = textGrad;
        ctx.fillText(bannerMsg, 0, 0);
        ctx.restore();

        // Overlay interativo dos 3 Desejos (v13.6a)
        if (hasWish) {
            const cardW = clamp(vw * 0.72, 340, 690);
            const cardH = 148;
            const cardX = vw * 0.5 - cardW * 0.5;
            const cardY = vh * 0.28;
            const ratio = clamp((ws.timer || 0) / Math.max(0.1, ws.maxTimer || 4.0), 0, 1);
            const teamTag = ws.team === "B" ? "TIME 2" : "TIME 1";

            ctx.fillStyle = "rgba(6, 15, 22, 0.90)";
            drawRoundedRectPath(cardX, cardY, cardW, cardH, 14);
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.75)";
            ctx.lineWidth = 2.0;
            drawRoundedRectPath(cardX, cardY, cardW, cardH, 14);
            ctx.stroke();

            ctx.fillStyle = "#fde047";
            ctx.font = "800 12px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`ESCOLHA DO ${teamTag} • ${(ws.timer || 0).toFixed(1)}s`, vw * 0.5, cardY + 20);

            const activeList = typeof DA.getActiveFighters === "function"
                ? DA.getActiveFighters()
                : [gameState.player, gameState.enemy].filter(Boolean);
            const teamHumans = activeList.filter((f) => {
                if (!f || f.team !== ws.team) return false;
                return typeof DA.isFighterHumanControlled === "function"
                    ? DA.isFighterHumanControlled(f)
                    : Boolean(f.isHuman);
            });
            const hasP1Voter = teamHumans.some((f) => getPlayerKeyForFighter(f) === "p1");
            const hasP2Voter = teamHumans.some((f) => getPlayerKeyForFighter(f) === "p2");
            const fmtWishKey = (actKey, fb1, fb2) => {
                const k1 = getDynamicKeyLabel("p1", actKey, fb1);
                const k2 = getDynamicKeyLabel("p2", actKey, fb2);
                if (hasP2Voter && !hasP1Voter) return k2;
                if (hasP1Voter && hasP2Voter && k1 !== k2) return `${k1}/${k2}`;
                return k1;
            };
            const wishes = [
                { key: fmtWishKey("melee", "J", ","), title: "VIDA / RESSURREIÇÃO", desc: "+1 Barra HP • DEF Cheia • Revive 60%", col: "#4ade80" },
                { key: fmtWishKey("kiBlast", "K", "."), title: "PODER ILIMITADO", desc: "Forma Máx • Ki ∞ • +20% Dano (12s)", col: "#fde047" },
                { key: fmtWishKey("heavy", "U", "/"), title: "GOLPE DO DRAGÃO", desc: "-1 Barra HP em todos inimigos", col: "#f97316" }
            ];
            const colGap = 10;
            const btnW = (cardW - 36 - colGap * 2) / 3;
            const btnY = cardY + 34;
            const btnH = 82;

            for (let idx = 0; idx < wishes.length; idx++) {
                const w = wishes[idx];
                const bx = cardX + 18 + idx * (btnW + colGap);
                ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
                drawRoundedRectPath(bx, btnY, btnW, btnH, 10);
                ctx.fill();
                ctx.strokeStyle = w.col;
                ctx.lineWidth = 1.6;
                drawRoundedRectPath(bx, btnY, btnW, btnH, 10);
                ctx.stroke();

                ctx.fillStyle = w.col;
                ctx.font = "900 12.5px 'Segoe UI', sans-serif";
                ctx.fillText(`[${w.key}] ${w.title}`, bx + btnW * 0.5, btnY + 28);

                ctx.fillStyle = "#cbd5e1";
                ctx.font = "700 10.5px 'Segoe UI', sans-serif";
                ctx.fillText(w.desc, bx + btnW * 0.5, btnY + 54);
            }

            // Barra regressiva de 4.0s
            const barW = cardW - 36;
            const barX = cardX + 18;
            const barY = cardY + cardH - 18;
            ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
            drawRoundedRectPath(barX, barY, barW, 8, 4);
            ctx.fill();
            ctx.fillStyle = "#4ade80";
            if (barW * ratio > 2) {
                drawRoundedRectPath(barX, barY, barW * ratio, 8, 4);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    function renderZanzokenClones() {
        if (!Array.isArray(gameState.zanzokenClones) || gameState.zanzokenClones.length === 0) return;
        for (const cl of gameState.zanzokenClones) {
            if (!cl || cl.life <= 0) continue;
            const ratio = clamp(cl.life / (cl.maxLife || 0.45), 0, 1);
            const flicker = 0.8 + Math.sin(gameState.time * 42) * 0.2;
            const alpha = ratio * 0.62 * flicker;
            const sc = cl.escalaVisual || 1.0;

            ctx.save();
            ctx.translate(cl.x, cl.y);

            // Halo azulado translúcido da miragem
            const glowGrad = ctx.createRadialGradient(0, -6, 6, 0, -6, 56 * sc);
            glowGrad.addColorStop(0, "rgba(224, 242, 254, 0.55)");
            glowGrad.addColorStop(0.55, "rgba(56, 189, 248, 0.28)");
            glowGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
            ctx.globalAlpha = ratio * 0.72;
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.ellipse(0, -6, 44 * sc, 56 * sc, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = alpha;
            ctx.rotate(cl.tilt || 0);
            ctx.scale((cl.facing || 1) * sc, sc);
            drawFighterBody(cl.raca, cl.estado || ESTADOS.LIVRE, cl.comboPasso || 0, true, "#bae6fd", ctx, {
                silhueta: cl.silhueta || "padrao",
                estiloVisual: cl.estiloVisual || (cl.raca ? cl.raca.id : "humano"),
                cabeloLongo: Boolean(cl.cabeloLongo),
                marcaMajin: Boolean(cl.marcaMajin),
                wearLevel: 0
            });
            ctx.restore();
        }
    }

    function renderNamekGrabArm(entity) {
        if (!entity || entity.estado !== ESTADOS.AGARRANDO || !entity.grabTarget) return;
        const tgt = entity.grabTarget;
        const cfgU = typeof DA.getPesadoUConfig === "function" ? DA.getPesadoUConfig(entity) : null;
        const vType = entity.grabVisualType || (cfgU && cfgU.visualType) || "mystic_palm";
        const ox = entity.x + entity.facing * 12;
        const oy = entity.y + (entity.floatOffsetY || 0) - 8;
        const tx = tgt.x;
        const ty = tgt.y + (tgt.floatOffsetY || 0) - 6;

        if (vType === "telekinetic_hold") {
            ctx.save();
            ctx.strokeStyle = "rgba(253, 224, 71, 0.72)";
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.setLineDash([]);

            const pR = 36 + Math.sin(gameState.time * 18) * 4;
            ctx.translate(tx, ty);
            ctx.rotate(gameState.time * 4.5);
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, 0, pR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "rgba(254, 249, 195, 0.85)";
            ctx.lineWidth = 2.0;
            ctx.strokeRect(-pR * 0.65, -pR * 0.65, pR * 1.3, pR * 1.3);
            ctx.restore();
            return;
        }

        if (vType === "power_pole") {
            const ang = Math.atan2(ty - oy, tx - ox);
            const dist = Math.max(24, Math.hypot(tx - ox, ty - oy));
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(ang);
            drawInkRect(ctx, false, 0, -4, dist, 8, 3, "#ef4444", null, 2);
            ctx.fillStyle = "#fde047";
            ctx.fillRect(Math.max(0, dist - 8), -4, 8, 8);
            ctx.restore();
            return;
        }

        if (vType === "janemba_cubes") {
            ctx.save();
            const cols = ["#e879f9", "#38bdf8", "#fde047", "#f43f5e"];
            for (let i = 0; i < 6; i++) {
                const a = gameState.time * 7 + (i * Math.PI) / 3;
                const cx = tx + Math.cos(a) * 30;
                const cy = ty + Math.sin(a) * 30;
                ctx.fillStyle = cols[i % cols.length];
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.5;
                ctx.fillRect(cx - 5, cy - 5, 10, 10);
                ctx.strokeRect(cx - 5, cy - 5, 10, 10);
            }
            ctx.restore();
            return;
        }

        if (vType === "hakai_rush") {
            ctx.save();
            ctx.strokeStyle = "rgba(168, 85, 247, 0.85)";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.setLineDash([7, 5]);
            ctx.strokeStyle = "#d946ef";
            ctx.beginPath();
            ctx.arc(tx, ty, 35, -gameState.time * 8, -gameState.time * 8 + Math.PI * 1.75);
            ctx.stroke();
            ctx.setLineDash([]);
            for (let i = 0; i < 4; i++) {
                const a = -gameState.time * 9 + (i * Math.PI) * 0.5;
                ctx.fillStyle = i % 2 === 0 ? "#581c87" : "#a855f7";
                ctx.fillRect(tx + Math.cos(a) * 28 - 4.5, ty + Math.sin(a) * 28 - 4.5, 9, 9);
            }
            ctx.restore();
            return;
        }

        if (vType === "staff_pulse") {
            ctx.save();
            ctx.strokeStyle = "rgba(186, 230, 253, 0.88)";
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(tx, ty, 36, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "#7dd3fc";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(tx, ty, 25, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "kinetic_bash") {
            ctx.save();
            ctx.strokeStyle = "#22d3ee";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(ox, oy - 4);
            ctx.lineTo(tx, ty - 4);
            ctx.moveTo(ox, oy + 4);
            ctx.lineTo(tx, ty + 4);
            ctx.stroke();
            ctx.translate(tx, ty);
            ctx.rotate(gameState.time * 4);
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                if (i === 0) ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
                else ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "vengeful_charge") {
            ctx.save();
            ctx.strokeStyle = "#dc2626";
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.quadraticCurveTo((ox + tx) * 0.5, (oy + ty) * 0.5 - 16, ox, oy);
            ctx.moveTo(tx, ty);
            ctx.quadraticCurveTo((ox + tx) * 0.5, (oy + ty) * 0.5 + 16, ox, oy);
            ctx.stroke();
            ctx.strokeStyle = "#f87171";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(tx, ty, 33, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "meteor_dive") {
            ctx.save();
            ctx.strokeStyle = "#f97316";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(tx, ty, 34, gameState.time * 12, gameState.time * 12 + Math.PI * 1.45);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "majin_ball") {
            ctx.save();
            ctx.strokeStyle = "#ec4899";
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.quadraticCurveTo((ox + tx) * 0.5, (oy + ty) * 0.5 - 18, tx, ty);
            ctx.stroke();
            ctx.fillStyle = "rgba(244, 114, 182, 0.24)";
            ctx.strokeStyle = "#f472b6";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(tx, ty, 34, 28, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "imperial_pierce") {
            ctx.save();
            ctx.strokeStyle = "#c084fc";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.ellipse(tx, ty, 34, 18, 0.25, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "dragon_palm") {
            ctx.save();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(tx, ty, 32, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(tx, ty, 23, gameState.time * 10, gameState.time * 10 + Math.PI * 1.3);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "abyssal_slash") {
            ctx.save();
            ctx.strokeStyle = "#9333ea";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(tx - 24, ty - 24);
            ctx.lineTo(tx + 24, ty + 24);
            ctx.moveTo(tx + 24, ty - 24);
            ctx.lineTo(tx - 24, ty + 24);
            ctx.stroke();
            ctx.strokeStyle = "#be123c";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(tx, ty, 34, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (vType === "colossus_slam" || vType === "brutal_ram") {
            ctx.save();
            ctx.strokeStyle = vType === "colossus_slam" ? "#f59e0b" : "#22c55e";
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.arc(tx, ty, vType === "colossus_slam" ? 42 : 36, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = vType === "colossus_slam" ? "#ef4444" : "#a855f7";
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.arc(tx, ty, 27, -gameState.time * 10, -gameState.time * 10 + Math.PI * 1.5);
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (!(entity.namekGrabArmTimer > 0)) {
            if (vType === "mystic_palm") {
                ctx.save();
                ctx.strokeStyle = "#4ade80";
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.arc(tx, ty, 32, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
            return;
        }
        const len = Math.hypot(tx - ox, ty - oy);
        if (len < 6) return;

        const skin = (entity.raca && entity.raca.corPele) || "#4ade80";
        const detail = (entity.raca && entity.raca.corDetalhe) || "#f8fafc";

        ctx.save();
        ctx.lineCap = "round";
        // Contorno anime escuro
        ctx.strokeStyle = ANIME_INK;
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Braço verde Namekuseijin esticado
        ctx.strokeStyle = skin;
        ctx.lineWidth = 10.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Destaque / brilho muscular
        ctx.strokeStyle = "rgba(187, 247, 208, 0.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ox, oy - 2);
        ctx.lineTo(tx, ty - 2);
        ctx.stroke();

        // Mão agarrando no alvo
        ctx.fillStyle = skin;
        ctx.strokeStyle = ANIME_INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tx, ty, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = detail;
        ctx.beginPath();
        ctx.arc(tx, ty, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function renderEffects() {
        for (const dp of gameState.dustParticles) {
            const alpha = clamp(dp.life / dp.maxLife, 0, 1) * 0.48;
            ctx.fillStyle = `rgba(218, 178, 132, ${alpha})`;
            ctx.beginPath();
            ctx.arc(dp.x, dp.y, dp.size, 0, Math.PI * 2);
            ctx.fill();
        }
        for (const rk of gameState.levitatingRocks) {
            const alpha = clamp(rk.life / rk.maxLife, 0, 1);
            const s = rk.size;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(rk.x, rk.y);
            ctx.rotate(rk.rot);
            ctx.beginPath();
            ctx.moveTo(-s * 0.6, -s * 0.2);
            ctx.lineTo(-s * 0.1, -s * 0.6);
            ctx.lineTo(s * 0.55, -s * 0.3);
            ctx.lineTo(s * 0.45, s * 0.45);
            ctx.lineTo(-s * 0.4, s * 0.5);
            ctx.closePath();
            ctx.fillStyle = "#9a6b48";
            ctx.fill();
            ctx.save();
            ctx.clip();
            ctx.fillStyle = "#5c3a21";
            ctx.fillRect(-s, 0, s * 2, s);
            ctx.restore();
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
        }
        if (Array.isArray(gameState.debris)) {
            for (const db of gameState.debris) {
                const alpha = clamp(db.life / (db.maxLife * 0.35), 0, 1);
                const s = db.size;
                const sides = db.sides || 5;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(db.x, db.y);
                ctx.rotate(db.rot);
                ctx.beginPath();
                for (let i = 0; i < sides; i++) {
                    const a = (i / sides) * Math.PI * 2;
                    const rad = s * (i % 2 === 0 ? 1.0 : 0.72);
                    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
                }
                ctx.closePath();
                ctx.fillStyle = db.color || "#9a6b48";
                ctx.fill();
                ctx.save();
                ctx.clip();
                ctx.fillStyle = db.shadowColor || "#573720";
                ctx.fillRect(-s, 0, s * 2, s * 1.2);
                ctx.restore();
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.8;
                ctx.stroke();
                ctx.restore();
            }
        }
        for (const sh of gameState.shieldShards) {
            const alpha = clamp(sh.life / sh.maxLife, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(sh.x, sh.y);
            ctx.rotate(sh.rot);
            ctx.fillStyle = sh.color;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -sh.size); ctx.lineTo(sh.size * 0.75, 0); ctx.lineTo(0, sh.size * 0.8); ctx.lineTo(-sh.size * 0.65, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        for (const ai of gameState.afterimages) {
            const alpha = clamp(ai.life / ai.maxLife, 0, 1) * 0.45;
            const sc = ai.escalaVisual || 1.0;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(ai.x, ai.y);
            ctx.rotate(ai.tilt);
            ctx.scale(ai.facing * sc, sc);
            drawFighterBody(ai.raca, ai.estado, ai.comboPasso, true, ai.tint, ctx, {
                silhueta: ai.silhueta || "padrao",
                estiloVisual: ai.estiloVisual || (ai.raca ? ai.raca.id : "saiyajin"),
                cabeloLongo: Boolean(ai.cabeloLongo),
                visualCapaBranca: Boolean(ai.visualCapaBranca),
                visualColeteFusao: Boolean(ai.visualColeteFusao),
                visualGiGohan: Boolean(ai.visualGiGohan),
                antenaLonga: Boolean(ai.antenaLonga),
                auraAnulaProjK: Boolean(ai.auraAnulaProjK),
                formaNome: ai.formaNome || "BASE",
                wearLevel: 0
            });
            ctx.restore();
        }
        for (const sa of gameState.slashArcs) {
            const alpha = clamp(sa.life / sa.maxLife, 0, 1);
            ctx.save();
            ctx.translate(sa.x, sa.y);
            ctx.rotate(sa.angle);
            if (sa.isChicoteCauda) {
                ctx.globalAlpha = alpha * 0.92;
                ctx.strokeStyle = "#c084fc";
                ctx.lineWidth = (sa.lineWidth + 4) * alpha;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.arc(0, 0, sa.radius, -sa.spread * 0.56, sa.spread * 0.56);
                ctx.stroke();

                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = Math.max(2.5, sa.lineWidth * 0.45 * alpha);
                ctx.beginPath();
                ctx.arc(0, 0, sa.radius * 0.98, -sa.spread * 0.52, sa.spread * 0.52);
                ctx.stroke();
            } else if (sa.isCorteSombrio) {
                ctx.globalAlpha = alpha * 0.92;
                ctx.strokeStyle = "#581c87";
                ctx.lineWidth = (sa.lineWidth + 5) * alpha;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.arc(0, 0, sa.radius, -sa.spread * 0.55, sa.spread * 0.55);
                ctx.stroke();

                ctx.strokeStyle = sa.color || "#be123c";
                ctx.lineWidth = Math.max(3, sa.lineWidth * 0.58 * alpha);
                ctx.beginPath();
                ctx.arc(0, 0, sa.radius * 0.94, -sa.spread * 0.50, sa.spread * 0.50);
                ctx.stroke();
            } else {
                ctx.globalAlpha = alpha * 0.88;
                ctx.strokeStyle = sa.color;
                ctx.lineWidth = sa.lineWidth * alpha;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.arc(0, 0, sa.radius, -sa.spread * 0.5, sa.spread * 0.5);
                ctx.stroke();
            }
            ctx.restore();
        }
        for (const pt of gameState.particles) {
            const alpha = clamp(pt.life / pt.maxLife, 0, 1) * 0.92;
            ctx.fillStyle = pt.color;
            ctx.globalAlpha = alpha;
            if (pt.shape === "cube") {
                ctx.save();
                ctx.translate(pt.x, pt.y);
                ctx.rotate(pt.rot || 0);
                const half = pt.size * 0.5;
                ctx.fillRect(-half, -half, pt.size, pt.size);
                ctx.strokeStyle = ANIME_INK;
                ctx.lineWidth = 1.4;
                ctx.strokeRect(-half, -half, pt.size, pt.size);
                ctx.restore();
            } else if (pt.shape === "crystal") {
                ctx.save();
                ctx.translate(pt.x, pt.y);
                const s = pt.size;
                ctx.beginPath();
                ctx.moveTo(0, -s * 1.5);
                ctx.lineTo(s * 0.8, 0);
                ctx.lineTo(0, s * 1.5);
                ctx.lineTo(-s * 0.8, 0);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
                ctx.lineWidth = 1.0;
                ctx.stroke();
                ctx.restore();
            } else {
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;
        ctx.lineCap = "round";
        for (const sl of gameState.speedLines) {
            const alpha = clamp(sl.life / sl.maxLife, 0, 1);
            ctx.strokeStyle = sl.color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sl.x, sl.y);
            ctx.lineTo(sl.x - Math.cos(sl.angle) * sl.length, sl.y - Math.sin(sl.angle) * sl.length);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        for (const sw of gameState.shockwaves) {
            const alpha = clamp(sw.life / sw.maxLife, 0, 1);
            ctx.save();
            ctx.strokeStyle = sw.color;
            ctx.globalAlpha = alpha * 0.88;
            ctx.lineWidth = 3.5 * alpha + 1;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        ctx.textAlign = "center";
        for (const ft of gameState.floatingTexts) {
            const alpha = clamp(ft.life / ft.maxLife, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = `900 ${ft.size}px 'Segoe UI', sans-serif`;
            ctx.strokeStyle = "rgba(0, 0, 0, 0.88)";
            ctx.lineWidth = 3.8;
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    function renderMultiFighterWorldMarkers(fighters) {
        if (!Array.isArray(fighters) || fighters.length < 3 || gameState.matchOver) return;
        const hasHumanTeamA = fighters.some((f) => f && f.team === "A" && f.isHuman);

        // 1. Marcadores discretos acima da cabeça (P1, P2, ALIADO)
        for (const f of fighters) {
            if (!f || f.knockedOut || f.estado === ESTADOS.KO) continue;
            let badge = null;
            let col = "#38bdf8";
            if (f.humanSlot === 1) {
                badge = "P1";
                col = "#38bdf8";
            } else if (f.humanSlot === 2) {
                badge = "P2";
                col = "#4ade80";
            } else if (f.team === "A" && hasHumanTeamA) {
                badge = "ALIADO";
                col = "#7dd3fc";
            }
            if (!badge) continue;

            const scale = f.escalaVisual || f.escalaFisica || 1.0;
            const mx = f.x;
            const my = f.y + (f.floatOffsetY || 0) - 56 * scale;
            ctx.save();
            ctx.font = "900 10px 'Segoe UI', sans-serif";
            const tw = ctx.measureText(badge).width + 12;
            ctx.fillStyle = "rgba(6, 11, 24, 0.84)";
            drawRoundedRectPath(mx - tw * 0.5, my - 14, tw, 16, 6);
            ctx.fill();
            ctx.strokeStyle = col;
            ctx.lineWidth = 1.4;
            drawRoundedRectPath(mx - tw * 0.5, my - 14, tw, 16, 6);
            ctx.stroke();
            ctx.fillStyle = col;
            ctx.textAlign = "center";
            ctx.fillText(badge, mx, my - 2.5);
            ctx.restore();
        }

        // 2. Retículo de Lock-On para jogadores humanos quando há > 1 inimigo vivo
        const humanTrackers = fighters.filter((f) => f && f.isHuman && !f.knockedOut && f.estado !== ESTADOS.KO);
        if (humanTrackers.length === 0) return;

        const targetLocks = new Map();
        for (const hf of humanTrackers) {
            const enemies = typeof DA.getEnemiesOf === "function"
                ? DA.getEnemiesOf(hf)
                : fighters.filter((e) => e && e.team !== hf.team && !e.knockedOut);
            if (enemies.length <= 1) continue;
            const locked = typeof DA.getOpponent === "function" ? DA.getOpponent(hf) : enemies[0];
            if (!locked || locked.knockedOut || locked.estado === ESTADOS.KO) continue;
            if (!targetLocks.has(locked)) targetLocks.set(locked, []);
            targetLocks.get(locked).push(hf.humanSlot === 2 ? 2 : 1);
        }

        const pulse = 0.72 + 0.28 * Math.sin(gameState.time * 7);
        for (const [target, slots] of targetLocks.entries()) {
            const sc = target.escalaVisual || target.escalaFisica || 1.0;
            const tx = target.x;
            const ty = target.y + (target.floatOffsetY || 0);
            const ringR = (target.radius || 34) * 1.15;

            for (let idx = 0; idx < slots.length; idx++) {
                const slot = slots[idx];
                const col = slot === 2 ? "#4ade80" : "#38bdf8";
                const rOff = ringR + idx * 7;
                const xShift = slots.length > 1 ? (idx === 0 ? -16 : 16) : 0;

                ctx.save();
                ctx.globalAlpha = pulse;
                ctx.strokeStyle = col;
                ctx.lineWidth = 2.0;
                ctx.setLineDash([7, 5]);
                ctx.beginPath();
                ctx.arc(tx, ty, rOff, gameState.time * (slot === 2 ? -1.8 : 1.8), gameState.time * (slot === 2 ? -1.8 : 1.8) + Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                // Seta acima da cabeça do alvo travado
                const arrowY = ty - 62 * sc - 10;
                ctx.fillStyle = col;
                ctx.strokeStyle = "rgba(6, 11, 24, 0.92)";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(tx + xShift, arrowY + 9);
                ctx.lineTo(tx + xShift - 7, arrowY - 2);
                ctx.lineTo(tx + xShift + 7, arrowY - 2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    function renderOffscreenEnemyIndicator() {
        const refPlayer = gameState.player;
        if (!refPlayer) return;
        const all = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.enemy].filter(Boolean);
        const enemies = all.filter((f) => f && f.team === "B" && !f.knockedOut && f.estado !== ESTADOS.KO);
        const list = enemies.length > 0 ? enemies : (gameState.enemy ? [gameState.enemy] : []);
        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const z = gameState.camera.zoom;

        for (const enemy of list) {
            if (!enemy) continue;
            const screenX = vw * 0.5 + (enemy.x - gameState.camera.x) * z;
            const screenY = vh * 0.5 + ((enemy.y + (enemy.floatOffsetY || 0)) - gameState.camera.y) * z;

            if (screenX >= 28 && screenX <= vw - 28 && screenY >= 28 && screenY <= vh - 28) continue;

            const angle = Math.atan2(screenY - vh * 0.5, screenX - vw * 0.5);
            const margin = 44;
            const ix = clamp(screenX, margin, vw - margin);
            const iy = clamp(screenY, margin + 88, vh - margin - 26);

            ctx.save();
            ctx.translate(ix, iy);
            ctx.rotate(angle);
            ctx.fillStyle = "#ec4899";
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(16, 0); ctx.lineTo(-10, -10); ctx.lineTo(-5, 0); ctx.lineTo(-10, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            const dist = Math.round(Math.hypot(enemy.x - refPlayer.x, enemy.y - refPlayer.y) / 10);
            ctx.fillStyle = "#ffffff";
            ctx.font = "800 11px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`${enemy.nome} ${dist}m`, ix, iy + 22);
        }
    }

    function drawComboSide(c, xPos, alignRight) {
        if (!c || c.hits < 1 || c.timer <= 0) return;

        const alpha = clamp(c.timer / 0.45, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(xPos, gameState.viewport.height * 0.42);
        ctx.scale(c.popScale, c.popScale);

        ctx.textAlign = alignRight ? "right" : "left";
        ctx.font = "italic 900 34px 'Segoe UI', sans-serif";
        ctx.strokeStyle = "rgba(8, 13, 26, 0.92)";
        ctx.lineWidth = 6;
        const mainText = `${c.hits} ${c.hits === 1 ? "HIT!" : "HITS!"}`;
        ctx.strokeText(mainText, 0, 0);

        const grad = ctx.createLinearGradient(0, -28, 0, 6);
        grad.addColorStop(0, alignRight ? "#f9a8d4" : "#fef08a");
        grad.addColorStop(0.55, alignRight ? "#ec4899" : "#fb923c");
        grad.addColorStop(1, alignRight ? "#a855f7" : "#ef4444");
        ctx.fillStyle = grad;
        ctx.fillText(mainText, 0, 0);

        ctx.font = "800 13px 'Segoe UI', sans-serif";
        const offsetX = alignRight ? -4 : 4;
        ctx.strokeText(`DANO: ${c.damage}`, offsetX, 20);
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(`DANO: ${c.damage}`, offsetX, 20);
        ctx.restore();
    }

    function renderComboHUD() {
        drawComboSide(gameState.comboHUD, 34, false);
        const hasSecondHuman = typeof DA.isSecondHumanActive === "function"
            ? DA.isSecondHumanActive()
            : gameState.selectedMode === "P1_VS_P2";
        if (hasSecondHuman && gameState.comboHUDP2) {
            drawComboSide(gameState.comboHUDP2, gameState.viewport.width - 34, true);
        }
    }

    function renderBanners() {
        if (gameState.dragonBallMode && ((gameState.shenlongSequence && gameState.shenlongSequence.active) || (gameState.dbWishState && gameState.dbWishState.active))) return;
        const vw = gameState.viewport.width;
        const dbOffset = gameState.dragonBallMode ? 108 : 0;
        const baseY = (gameState.beamClash ? 192 : 132) + dbOffset;
        for (let i = 0; i < gameState.banners.length; i++) {
            const bn = gameState.banners[i];
            const alpha = clamp(bn.life / 0.35, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(vw * 0.5, baseY + i * 36);
            ctx.scale(bn.scale, bn.scale);
            ctx.textAlign = "center";
            ctx.font = "italic 900 24px 'Segoe UI', sans-serif";
            ctx.strokeStyle = "rgba(6, 10, 20, 0.94)";
            ctx.lineWidth = 5.5;
            ctx.strokeText(bn.text, 0, 0);
            ctx.fillStyle = bn.color;
            ctx.fillText(bn.text, 0, 0);
            ctx.restore();
        }
    }

    function renderMatchTimerHUD(vw) {
        const isTreino = gameState.selectedMode === "TREINO" || gameState.gameMode === "TREINO";
        const isInfinite = isTreino || !(gameState.matchTimeLimit > 0);
        const isTimeOver = gameState.winReason === "TIME_OVER";

        let timerText = "∞";
        let secs = 0;
        if (!isInfinite) {
            secs = Math.ceil(Math.max(0, gameState.matchTimeRemaining || 0));
            timerText = String(secs).padStart(2, "0");
        }

        const isLowTime = !isInfinite && !isTimeOver && secs < 10;
        const pulse = isLowTime ? (0.5 + 0.5 * Math.sin(gameState.time * 12)) : 0;

        const timerW = 78;
        const timerH = 34;
        const timerX = vw * 0.5 - timerW * 0.5;
        const timerY = 42;

        ctx.save();
        if (isLowTime) {
            const s = 1 + pulse * 0.06;
            ctx.translate(vw * 0.5, timerY + timerH * 0.5);
            ctx.scale(s, s);
            ctx.translate(-vw * 0.5, -(timerY + timerH * 0.5));
        }

        ctx.fillStyle = isLowTime
            ? `rgba(${Math.round(52 + pulse * 48)}, 10, 18, 0.9)`
            : "rgba(8, 13, 26, 0.88)";
        drawRoundedRectPath(timerX, timerY, timerW, timerH, 10);
        ctx.fill();

        if (isTimeOver) {
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2.4;
        } else if (isLowTime) {
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.65 + pulse * 0.35})`;
            ctx.lineWidth = 2.2;
        } else {
            ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
            ctx.lineWidth = 1.5;
        }
        drawRoundedRectPath(timerX, timerY, timerW, timerH, 10);
        ctx.stroke();

        ctx.fillStyle = isTimeOver ? "#fde047" : (isLowTime ? "#fca5a5" : "#f8fafc");
        ctx.font = isInfinite ? "900 22px 'Segoe UI', sans-serif" : "900 20px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(timerText, vw * 0.5, timerY + timerH * 0.5 + 1);
        ctx.restore();
    }

    function renderOnlineStatusHUD(vw) {
        const net = (typeof window !== "undefined" && window.DA && window.DA.net) ? window.DA.net : DA.net;
        if (!net || net.status !== "connected") return;

        const pingMs = Math.max(0, Math.round(Number(net.pingMs) || 0));
        const textColor = pingMs <= 80 ? "#4ade80" : (pingMs <= 150 ? "#facc15" : "#f87171");
        const borderColor = pingMs <= 80
            ? "rgba(74, 222, 128, 0.58)"
            : (pingMs <= 150 ? "rgba(250, 204, 21, 0.58)" : "rgba(248, 113, 113, 0.65)");
        const label = `🌐 ONLINE • ${pingMs}ms`;

        ctx.save();
        ctx.font = "800 10.5px 'Segoe UI', sans-serif";
        const pillW = Math.max(118, ctx.measureText(label).width + 20);
        const pillH = 20;
        const pillX = vw * 0.5 - pillW * 0.5;
        const pillY = 80;

        ctx.fillStyle = "rgba(6, 11, 24, 0.84)";
        drawRoundedRectPath(pillX, pillY, pillW, pillH, 10);
        ctx.fill();

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1.25;
        drawRoundedRectPath(pillX, pillY, pillW, pillH, 10);
        ctx.stroke();

        ctx.fillStyle = textColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, vw * 0.5, pillY + pillH * 0.5 + 0.5);
        ctx.restore();
    }

    function renderOnlineDisconnectOverlay(vw, vh) {
        const notice = gameState.onlineDisconnectNotice;
        if (!notice || !notice.active) return;

        const cardW = clamp(vw * 0.56, 300, 480);
        const cardH = 148;
        const cardX = vw * 0.5 - cardW * 0.5;
        const cardY = vh * 0.5 - cardH * 0.5;

        ctx.save();
        ctx.fillStyle = "rgba(5, 9, 20, 0.72)";
        ctx.fillRect(0, 0, vw, vh);

        ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
        drawRoundedRectPath(cardX, cardY, cardW, cardH, 14);
        ctx.fill();
        ctx.strokeStyle = "rgba(248, 113, 113, 0.78)";
        ctx.lineWidth = 2;
        drawRoundedRectPath(cardX, cardY, cardW, cardH, 14);
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#f87171";
        ctx.font = "900 18px 'Segoe UI', sans-serif";
        ctx.fillText("🌐 CONEXÃO ONLINE PERDIDA", vw * 0.5, cardY + 38);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "700 12.5px 'Segoe UI', sans-serif";
        ctx.fillText(String(notice.reason || "O parceiro desconectou da partida."), vw * 0.5, cardY + 74);

        ctx.fillStyle = "#fde047";
        ctx.font = "800 12px 'Segoe UI', sans-serif";
        ctx.fillText("Pressione [ESC] ou [ENTER] (ou clique) para voltar ao Menu", vw * 0.5, cardY + 112);
        ctx.restore();
    }

    function renderTournamentBracketHUD(vw) {
        const t = gameState.tournament;
        if (gameState.selectedMode !== "TORNEIO" || !t || !t.active || gameState.beamClash) return;

        const y = 82;
        if (t.format === "JOGOS_CELL") {
            const matches = (t.rounds && t.rounds[0]) ? t.rounds[0] : [];
            const total = Math.max(1, matches.length);
            const curIdx = clamp((t.matchIndex || 0) + 1, 1, total);
            const roleTxt = t.gauntletRole === "CAMPEAO" ? "DEFESA DO TRONO" : "DESAFIANTE";
            const label = `👑 REI DA ARENA (${roleTxt}) • LUTA ${curIdx}/${total}`;
            ctx.save();
            ctx.font = "900 9.5px 'Segoe UI', sans-serif";
            const pillW = Math.max(220, ctx.measureText(label).width + 26);
            const pillX = vw * 0.5 - pillW * 0.5;
            ctx.fillStyle = "rgba(6, 11, 24, 0.82)";
            drawRoundedRectPath(pillX, y - 2, pillW, 22, 11);
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
            ctx.lineWidth = 1.2;
            drawRoundedRectPath(pillX, y - 2, pillW, 22, 11);
            ctx.stroke();
            ctx.fillStyle = "#fde047";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(label, vw * 0.5, y + 9);
            ctx.restore();
            return;
        }

        let stages;
        let curRound;
        if (t.format === "TORNEIO_OUTRO_MUNDO") {
            stages = (t.size || 8) >= 16
                ? ["GRUPOS", "QUARTAS", "SEMI", "FINAL"]
                : ["GRUPOS", "SEMI", "FINAL"];
            const isGroups = t.stage === "GRUPOS" || !Array.isArray(t.rounds) || t.rounds.length === 0;
            curRound = isGroups
                ? 0
                : 1 + clamp(t.roundIndex || 0, 0, Math.max(0, stages.length - 2));
        } else {
            const totalRounds = (Array.isArray(t.rounds) && t.rounds.length >= 2) ? t.rounds.length : 3;
            stages = totalRounds === 5
                ? ["16-AVOS", "OITAVAS", "QUARTAS", "SEMI", "FINAL"]
                : (totalRounds === 4
                    ? ["OITAVAS", "QUARTAS", "SEMI", "FINAL"]
                    : (totalRounds === 2
                        ? ["SEMI", "FINAL"]
                        : ["QUARTAS", "SEMI", "FINAL"]));
            curRound = clamp(t.roundIndex || 0, 0, stages.length - 1);
        }
        const pillW = stages.length >= 5 ? 58 : 66;
        const gap = stages.length >= 5 ? 9 : 12;
        const totalW = stages.length * pillW + (stages.length - 1) * gap;
        const startX = vw * 0.5 - totalW * 0.5;

        ctx.save();
        ctx.fillStyle = "rgba(6, 11, 24, 0.78)";
        drawRoundedRectPath(startX - 8, y - 3, totalW + 16, 24, 12);
        ctx.fill();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
        ctx.lineWidth = 1;
        drawRoundedRectPath(startX - 8, y - 3, totalW + 16, 24, 12);
        ctx.stroke();

        ctx.font = "900 9.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let i = 0; i < stages.length; i++) {
            const px = startX + i * (pillW + gap);
            const isDone = i < curRound || Boolean(t.champion);
            const isCur = i === curRound && !t.champion;

            ctx.fillStyle = isCur
                ? "rgba(250, 204, 21, 0.28)"
                : (isDone ? "rgba(34, 197, 94, 0.24)" : "rgba(15, 23, 42, 0.85)");
            drawRoundedRectPath(px, y, pillW, 18, 9);
            ctx.fill();

            ctx.strokeStyle = isCur ? "#fde047" : (isDone ? "#4ade80" : "rgba(148, 163, 184, 0.3)");
            ctx.lineWidth = isCur ? 1.4 : 1;
            drawRoundedRectPath(px, y, pillW, 18, 9);
            ctx.stroke();

            ctx.fillStyle = isCur ? "#fde047" : (isDone ? "#86efac" : "#94a3b8");
            ctx.fillText(stages[i], px + pillW * 0.5, y + 9.5);

            if (i < stages.length - 1) {
                ctx.fillStyle = "rgba(203, 213, 225, 0.6)";
                ctx.fillText("›", px + pillW + gap * 0.5, y + 9.5);
            }
        }
        ctx.restore();
    }

    function renderDragonRadar(vw, topY = 118) {
        if (!gameState.dragonBallMode) return;
        const r = 28;
        const cx = vw * 0.5;
        const cy = topY + r + 5;

        ctx.save();
        // Botão superior do Radar da Bulma
        ctx.fillStyle = "#e2e8f0";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.6;
        drawRoundedRectPath(cx - 5, cy - r - 7, 10, 6, 2);
        ctx.fill();
        ctx.stroke();

        // Carcaça branca circular
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tela verde tática
        ctx.fillStyle = "#064e3b";
        ctx.strokeStyle = "#166534";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Grade tática + anel interno
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
        ctx.clip();

        ctx.strokeStyle = "rgba(74, 222, 128, 0.28)";
        ctx.lineWidth = 0.8;
        for (let g = -2; g <= 2; g++) {
            const off = g * 10;
            ctx.beginPath();
            ctx.moveTo(cx + off, cy - r);
            ctx.lineTo(cx + off, cy + r);
            ctx.moveTo(cx - r, cy + off);
            ctx.lineTo(cx + r, cy + off);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
        ctx.stroke();

        // Varredura giratória sutil
        const sweepAng = gameState.time * 2.6;
        ctx.strokeStyle = "rgba(134, 239, 172, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(sweepAng) * r, cy + Math.sin(sweepAng) * r);
        ctx.stroke();

        // Pontos amarelos piscando APENAS para esferas reais (soltas ou em contêiner real — NUNCA iscas falsas!)
        const anchor = gameState.player || { x: CONFIG.ARENA.WIDTH * 0.5, y: 760, facing: 1 };
        const scaleX = (r - 5) / (CONFIG.ARENA.WIDTH * 0.65);
        const scaleY = (r - 5) / (CONFIG.ARENA.HEIGHT * 0.65);
        const blink = 0.45 + 0.55 * Math.abs(Math.sin(gameState.time * 8.5));

        const plotBlip = (wx, wy) => {
            let rx = (wx - anchor.x) * scaleX;
            let ry = (wy - anchor.y) * scaleY;
            const d = Math.hypot(rx, ry);
            const maxR = r - 5;
            if (d > maxR) {
                rx = (rx / d) * maxR;
                ry = (ry / d) * maxR;
            }
            ctx.fillStyle = `rgba(253, 224, 71, ${blink})`;
            ctx.beginPath();
            ctx.arc(cx + rx, cy + ry, 2.7, 0, Math.PI * 2);
            ctx.fill();
        };

        const balls = Array.isArray(gameState.dragonBalls) ? gameState.dragonBalls : [];
        for (const ball of balls) {
            if (!ball) continue;
            if (ball.state === "FREE" || ball.state === "TELEGRAPH") {
                plotBlip(ball.x, ball.y);
            }
        }
        const containers = Array.isArray(gameState.dbContainers) ? gameState.dbContainers : [];
        for (const c of containers) {
            if (c && !c.broken && c.hasBall === true) {
                plotBlip(c.x, c.y);
            }
        }
        ctx.restore();

        // Seta central da equipe do jogador
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((anchor.facing || 1) >= 0 ? 0 : Math.PI);
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fef2f2";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(4.5, 0);
        ctx.lineTo(-3.5, -3.2);
        ctx.lineTo(-1.8, 0);
        ctx.lineTo(-3.5, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.restore();
    }

    function renderDragonRadarHUD(vw) {
        if (!gameState.dragonBallMode) return;
        const balls = Array.isArray(gameState.dragonBalls) ? gameState.dragonBalls : [];
        const teamA = (gameState.dbTeamBalls && Array.isArray(gameState.dbTeamBalls.A))
            ? gameState.dbTeamBalls.A
            : ((gameState.player && Array.isArray(gameState.player.dragonBallsHeld)) ? gameState.player.dragonBallsHeld : []);
        const teamB = (gameState.dbTeamBalls && Array.isArray(gameState.dbTeamBalls.B))
            ? gameState.dbTeamBalls.B
            : ((gameState.enemy && Array.isArray(gameState.enemy.dragonBallsHeld)) ? gameState.enemy.dragonBallsHeld : []);
        const p1Count = teamA.length;
        const p2Count = teamB.length;
        const isTeam2v2 = Boolean(gameState.team2v2 && gameState.team2v2.active);
        const lblA = isTeam2v2 ? "T1" : "P1";
        const lblB = isTeam2v2 ? "T2" : "P2";

        const net = (typeof window !== "undefined" && window.DA && window.DA.net) ? window.DA.net : DA.net;
        const hasOnlineBadge = Boolean(net && net.status === "connected");
        const radarY = (gameState.selectedMode === "TORNEIO" || hasOnlineBadge) ? 104 : 81;
        const pillW = 296;
        const pillH = 30;
        const pillX = vw * 0.5 - pillW * 0.5;

        ctx.save();
        ctx.fillStyle = "rgba(6, 16, 20, 0.90)";
        drawRoundedRectPath(pillX, radarY, pillW, pillH, 15);
        ctx.fill();

        ctx.strokeStyle = "rgba(74, 222, 128, 0.55)";
        ctx.lineWidth = 1.4;
        drawRoundedRectPath(pillX, radarY, pillW, pillH, 15);
        ctx.stroke();

        // Contadores P1/T1 e P2/T2 nas laterais da barra
        ctx.font = "900 10.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#38bdf8";
        ctx.fillText(`${lblA}:${p1Count}`, pillX + 10, radarY + pillH * 0.5 + 0.5);

        ctx.textAlign = "right";
        ctx.fillStyle = "#f87171";
        ctx.fillText(`${lblB}:${p2Count}`, pillX + pillW - 10, radarY + pillH * 0.5 + 0.5);

        const centerSpan = 174;
        const startX = vw * 0.5 - centerSpan * 0.5;
        const stepX = centerSpan / 6;
        const cy = radarY + pillH * 0.5;

        for (let s = 1; s <= 7; s++) {
            const ball = balls.find((b) => b && b.stars === s);
            const st = ball ? ball.state : "UNSPAWNED";
            const owner = ball ? ball.owner : null;
            const cx = startX + (s - 1) * stepX;
            const rad = 10;

            if (st === "HELD") {
                const isP1 = teamA.includes(s) || (!teamB.includes(s) && owner === "p1");
                ctx.fillStyle = isP1 ? "rgba(2, 132, 199, 0.92)" : "rgba(220, 38, 38, 0.92)";
                ctx.strokeStyle = isP1 ? "#7dd3fc" : "#fca5a5";
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(cx, cy, rad, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "#fde047";
                ctx.font = "900 9.5px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(`${s}`, cx, cy + 0.8);
            } else if (st === "FREE" || st === "TELEGRAPH" || st === "IN_CONTAINER") {
                const pulse = 0.72 + 0.28 * Math.sin(gameState.time * 9 + s);
                ctx.save();
                ctx.globalAlpha = st === "TELEGRAPH" ? 0.78 : (st === "IN_CONTAINER" ? 0.86 : 1.0);
                ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.arc(cx, cy, rad + 2.2, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = st === "TELEGRAPH" ? "rgba(245, 158, 11, 0.65)" : "#f59e0b";
                ctx.beginPath();
                ctx.arc(cx, cy, rad, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = "#dc2626";
                ctx.font = "900 9.5px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(`${s}`, cx, cy + 0.8);
                ctx.restore();
            } else {
                // UNSPAWNED (apagada)
                ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
                ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.arc(cx, cy, rad, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
                ctx.font = "800 9px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(`${s}`, cx, cy + 0.8);
            }
        }

        ctx.restore();
        renderDragonRadar(vw, radarY + pillH + 6);
    }

    function renderHUD() {
        const vw = gameState.viewport.width;
        const barW = clamp(vw * 0.33, 235, 410);

        const diffLabel = DIFFICULTY_LABEL[gameState.aiDificuldade] || "MÉDIO";
        const placar = gameState.placar || { vitorias: 0, derrotas: 0 };

        let mode = gameState.gameMode === "CONFRONTO" ? "CONFRONTO" : "TREINO";
        let badgeText = `${CONFIG.VERSAO} • ${mode} • IA: ${diffLabel}`;

        if (gameState.selectedMode === "P1_VS_P2") {
            mode = "P1 vs P2";
            badgeText = `${CONFIG.VERSAO} • P1 vs P2 • P1 ${placar.vitorias} | ${placar.derrotas} P2`;
        } else if (gameState.selectedMode === "TORNEIO") {
            mode = "TORNEIO";
            const t = gameState.tournament || {};
            const isOutroMundoGroups = t.format === "TORNEIO_OUTRO_MUNDO" && t.stage === "GRUPOS";
            const rIdx = t.roundIndex || 0;
            const rLabel = typeof DA.getTournamentRoundShortLabel === "function"
                ? DA.getTournamentRoundShortLabel(t)
                : (isOutroMundoGroups ? "FASE DE GRUPOS" : (t.format === "JOGOS_CELL" ? "REI DA ARENA" : "TORNEIO"));
            const fmtLabel = typeof DA.getTournamentFormatLabel === "function"
                ? DA.getTournamentFormatLabel(t.format)
                : (t.format === "TORNEIO_OUTRO_MUNDO" ? "Torneio do Outro Mundo" : "Torneio");
            const sizeTag = t.format === "TORNEIO_PODER_2V2" ? `${t.size || 8} DUPLAS` : `${t.size || 8}P`;
            let roundTotal = 1;
            let mNum = 1;
            if (isOutroMundoGroups) {
                const gm = Array.isArray(t.groupMatches) ? t.groupMatches : [];
                roundTotal = Math.max(1, gm.length);
                const pendingMatch = typeof DA.getNextPendingTournamentMatch === "function"
                    ? DA.getNextPendingTournamentMatch()
                    : null;
                const pendingIdx = pendingMatch ? gm.findIndex((m) => m && m.id === pendingMatch.id) : -1;
                if (pendingIdx >= 0) {
                    mNum = pendingIdx + 1;
                } else {
                    const doneCount = gm.filter((m) => m && m.winner).length;
                    mNum = clamp(doneCount + 1, 1, roundTotal);
                }
            } else {
                roundTotal = (t.rounds && t.rounds[rIdx]) ? t.rounds[rIdx].length : 1;
                mNum = clamp((t.matchIndex || 0) + 1, 1, Math.max(1, roundTotal));
            }
            badgeText = `${CONFIG.VERSAO} • ${fmtLabel.toUpperCase()} (${sizeTag}) • ${rLabel} (${mNum}/${roundTotal})`;
        } else if (gameState.selectedMode === "CPU_VS_CPU") {
            mode = "CPU vs CPU";
            badgeText = `${CONFIG.VERSAO} • CPU vs CPU • IA: ${diffLabel}`;
        } else if (gameState.selectedMode === "MODO_2V2") {
            const t2 = gameState.team2v2 || {};
            const sub = t2.subMode || "P1_AI_VS_CPU";
            if (sub === "CPU_VS_CPU") {
                mode = "2v2 CPU vs CPU";
                badgeText = `${CONFIG.VERSAO} • 2v2 CPU vs CPU • IA: ${diffLabel}`;
            } else if (sub === "COOP_P1_P2_VS_CPU") {
                mode = "2v2 CO-OP";
                badgeText = `${CONFIG.VERSAO} • 2v2 CO-OP (P1+P2) • IA: ${diffLabel} • V: ${placar.vitorias} | D: ${placar.derrotas}`;
            } else {
                mode = "2v2 SIMULTÂNEO";
                badgeText = `${CONFIG.VERSAO} • 2v2 SIMULTÂNEO • IA: ${diffLabel} • V: ${placar.vitorias} | D: ${placar.derrotas}`;
            }
        } else if (gameState.selectedMode === "P1_VS_CPU" || gameState.gameMode === "CONFRONTO") {
            badgeText = `${CONFIG.VERSAO} • ${mode} • IA: ${diffLabel} • V: ${placar.vitorias} | D: ${placar.derrotas}`;
        }
        const activeListForBadge = typeof DA.getActiveFighters === "function" ? DA.getActiveFighters() : [];
        if (gameState.story && gameState.story.active && activeListForBadge.length >= 3) {
            badgeText += ` • 2v1`;
        }
        if (gameState.onlineMode === "1v1_online") {
            mode = "1v1 ONLINE";
            badgeText = `${CONFIG.VERSAO} • 1v1 ONLINE`;
        } else if (gameState.onlineMode === "2v2_coop_online") {
            mode = "2v2 CO-OP ONLINE";
            badgeText = `${CONFIG.VERSAO} • 2v2 CO-OP ONLINE • IA: ${diffLabel}`;
        }
        if (gameState.dragonBallMode) {
            badgeText += ` • 🐉 7 ESFERAS`;
        }

        ctx.save();
        ctx.font = "800 11px 'Segoe UI', sans-serif";
        const badgeW = Math.max(154, ctx.measureText(badgeText).width + 26);
        const badgeX = vw * 0.5 - badgeW * 0.5;
        const badgeY = 12;
        const badgeH = 24;

        const isConfronto = mode !== "TREINO";
        ctx.fillStyle = gameState.dragonBallMode
            ? "rgba(28, 18, 6, 0.88)"
            : (isConfronto ? "rgba(24, 14, 10, 0.84)" : "rgba(8, 13, 26, 0.78)");
        drawRoundedRectPath(badgeX, badgeY, badgeW, badgeH, 12);
        ctx.fill();
        ctx.strokeStyle = gameState.dragonBallMode
            ? "rgba(250, 204, 21, 0.65)"
            : (isConfronto ? "rgba(251, 146, 60, 0.55)" : "rgba(125, 211, 252, 0.35)");
        ctx.lineWidth = 1.2;
        drawRoundedRectPath(badgeX, badgeY, badgeW, badgeH, 12);
        ctx.stroke();
        ctx.fillStyle = gameState.dragonBallMode ? "#fde047" : (isConfronto ? "#fed7aa" : "#e0f2fe");
        ctx.textAlign = "center";
        ctx.fillText(badgeText, vw * 0.5, badgeY + 15.5);
        ctx.restore();

        renderMatchTimerHUD(vw);
        renderOnlineStatusHUD(vw);
        renderTournamentBracketHUD(vw);
        renderDragonRadarHUD(vw);

        const hudFighters = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.player, gameState.enemy].filter(Boolean);
        const hasTeam2v2Active = Boolean(gameState.team2v2 && gameState.team2v2.active);
        const hasFusionActive = Boolean(
            gameState.fusionState &&
            ((gameState.fusionState.A && gameState.fusionState.A.active) ||
             (gameState.fusionState.B && gameState.fusionState.B.active))
        );
        if (hudFighters.length >= 3 || hasTeam2v2Active || hasFusionActive) {
            const compactW = clamp(vw * 0.30, 225, 365);
            const teamA = hudFighters.filter((f) => f && f.team === "A");
            const teamB = hudFighters.filter((f) => f && f.team === "B");
            let yA = 14;
            for (let i = 0; i < teamA.length; i++) {
                const fA = teamA[i];
                const cardH = drawCompactTeamFighterHUD(18, yA, compactW, fA, false, i === 0);
                yA += cardH + 6;
            }
            let yB = 14;
            for (let i = 0; i < teamB.length; i++) {
                const fB = teamB[i];
                const cardH = drawCompactTeamFighterHUD(vw - 18 - compactW, yB, compactW, fB, true, i === 0);
                yB += cardH + 6;
            }
        } else {
            drawFighterHUD(20, 16, barW, gameState.player, false);
            drawFighterHUD(vw - 20 - barW, 16, barW, gameState.enemy, true);
        }

        if (typeof DA.getAvailableFusions === "function" && !gameState.matchOver) {
            const fusionReadyHumans = [];
            for (const f of hudFighters) {
                if (!f || f.knockedOut || f.estado === ESTADOS.KO || f.fusionMenuOpen) continue;
                const isHum = typeof DA.isFighterHumanControlled === "function"
                    ? DA.isFighterHumanControlled(f)
                    : Boolean(f.isHuman);
                if (!isHum) continue;
                const avail = DA.getAvailableFusions(f);
                if (Array.isArray(avail) && avail.length > 0) {
                    fusionReadyHumans.push(f);
                }
            }
            if (fusionReadyHumans.length > 0) {
                const pulse = 0.65 + 0.35 * Math.sin(gameState.time * 8.5);
                const firstPk = getPlayerKeyForFighter(fusionReadyHumans[0]);
                const tLbl = getDynamicKeyLabel(firstPk, "transform", "O");
                const qLbl = getDynamicKeyLabel(firstPk, "targetLock", "Q");
                let msg = `[Segurar ${tLbl} + ${qLbl}] FUSÃO DISPONÍVEL!`;
                if (fusionReadyHumans.length >= 2) {
                    const p1T = getDynamicKeyLabel("p1", "transform", "O");
                    const p1Q = getDynamicKeyLabel("p1", "targetLock", "Q");
                    const p2T = getDynamicKeyLabel("p2", "transform", "P");
                    const p2Q = getDynamicKeyLabel("p2", "targetLock", "]");
                    msg = `[P1: ${p1T}+${p1Q} | P2: ${p2T}+${p2Q}] FUSÃO DISPONÍVEL!`;
                }
                const badgeY = gameState.dragonBallMode
                    ? (gameState.selectedMode === "TORNEIO" ? 208 : 185)
                    : (gameState.selectedMode === "TORNEIO" ? 110 : 84);
                ctx.save();
                ctx.font = "900 11px 'Segoe UI', sans-serif";
                const bw = Math.max(228, ctx.measureText(msg).width + 26);
                const bh = 24;
                const bx = vw * 0.5 - bw * 0.5;
                ctx.fillStyle = "rgba(10, 18, 36, 0.90)";
                drawRoundedRectPath(bx, badgeY, bw, bh, 12);
                ctx.fill();
                ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
                ctx.lineWidth = 1.8;
                drawRoundedRectPath(bx, badgeY, bw, bh, 12);
                ctx.stroke();
                ctx.fillStyle = `rgba(253, 224, 71, ${0.85 + pulse * 0.15})`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(msg, vw * 0.5, badgeY + bh * 0.5 + 0.5);
                ctx.restore();
            }
        }
        renderBeamClashHUD();
        renderComboHUD();
        renderBanners();
    }

    function hpBarColorFor(barIdx, totalBars) {
        const pal = (CONFIG.hpBarColors && CONFIG.hpBarColors.length) ? CONFIG.hpBarColors : ["#38bdf8", "#22c55e", "#facc15", "#fb923c", "#ef4444"];
        const consumed = clamp((totalBars || 1) - 1 - barIdx, 0, pal.length - 1);
        return pal[consumed];
    }

    function drawCompactTeamFighterHUD(x, y, totalW, f, alignRight, isPrimary) {
        if (!f) return 0;
        const isKO = Boolean(f.knockedOut || f.estado === ESTADOS.KO);
        const totalBars = (f.hpBarsCount && f.hpBarsCount > 1) ? f.hpBarsCount : 1;
        const barSize = (totalBars > 1 && f.hpBarSize > 0) ? f.hpBarSize : f.hpMax;
        const hasCdRow = Boolean(f.isHuman && !isKO);
        const isFused = Boolean(f.isFusedInMatch);
        const fs = (isFused && gameState.fusionState && f.team) ? gameState.fusionState[f.team] : null;
        const fusionMethod = (fs && fs.method) || f.fusionMethod || "POTARA";
        const isMetamoru = fusionMethod === "METAMORU";
        const cardH = 68 + (totalBars > 1 ? 8 : 0) + (hasCdRow ? 18 : 0) + (isFused ? 20 : 0);

        ctx.save();
        if (isKO) ctx.globalAlpha = 0.72;

        ctx.fillStyle = isKO
            ? "rgba(24, 14, 20, 0.88)"
            : (isFused
                ? (isMetamoru ? "rgba(10, 26, 48, 0.92)" : "rgba(30, 22, 10, 0.92)")
                : "rgba(8, 13, 28, 0.86)");
        drawRoundedRectPath(x, y, totalW, cardH, 10);
        ctx.fill();
        ctx.strokeStyle = isKO
            ? "rgba(148, 163, 184, 0.55)"
            : (isFused
                ? (isMetamoru ? "#38bdf8" : "#facc15")
                : (alignRight ? "rgba(244, 114, 182, 0.58)" : (f.humanSlot === 2 ? "rgba(74, 222, 128, 0.65)" : "rgba(56, 189, 248, 0.62)")));
        ctx.lineWidth = isFused ? 2.2 : (isPrimary ? 1.6 : 1.2);
        drawRoundedRectPath(x, y, totalW, cardH, 10);
        ctx.stroke();

        const portW = 40;
        const portH = 48;
        const portX = alignRight ? (x + totalW - portW - 7) : (x + 7);
        const portY = y + 7;
        drawFighterPortrait(portX, portY, portW, portH, f, alignRight);

        if (isKO) {
            ctx.save();
            ctx.fillStyle = "rgba(15, 23, 42, 0.76)";
            drawRoundedRectPath(portX, portY, portW, portH, 6);
            ctx.fill();
            ctx.fillStyle = "#e2e8f0";
            ctx.font = "900 11px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("K.O.", portX + portW * 0.5, portY + portH * 0.5 + 4);
            ctx.restore();
        }

        const barX = alignRight ? (x + 10) : (portX + portW + 8);
        const barW = Math.max(110, totalW - portW - 25);

        let roleTag = "CPU";
        let roleColor = alignRight ? "#f9a8d4" : "#7dd3fc";
        if (isKO) {
            roleTag = "K.O.";
            roleColor = "#94a3b8";
        } else if (f.humanSlot === 1) {
            roleTag = "P1";
            roleColor = "#38bdf8";
        } else if (f.humanSlot === 2) {
            roleTag = "P2";
            roleColor = "#4ade80";
        } else if (f.team === "A") {
            roleTag = "ALIADO";
            roleColor = "#7dd3fc";
        } else if (totalBars > 1) {
            roleTag = "CHEFE";
            roleColor = "#fbbf24";
        }

        const formaSuffix = (f.formaNome && f.formaNome !== "BASE") ? ` • ${f.formaNome}` : "";
        ctx.font = "900 11px 'Segoe UI', sans-serif";
        ctx.fillStyle = isKO ? "#94a3b8" : "#f8fafc";
        ctx.textAlign = alignRight ? "right" : "left";
        const headerText = `${f.nome}${formaSuffix}`;
        ctx.fillText(headerText, alignRight ? (barX + barW) : barX, y + 17);

        ctx.font = "900 9px 'Segoe UI', sans-serif";
        ctx.fillStyle = roleColor;
        ctx.textAlign = alignRight ? "left" : "right";
        ctx.fillText(roleTag, alignRight ? barX : (barX + barW), y + 17);

        // Barra de HP (suporta multi-barras como Raditz 2 barras)
        const hpY = y + 23;
        const hpH = 11;
        const barColors = (CONFIG.DRAGON_BALLS && Array.isArray(CONFIG.DRAGON_BALLS.barColors))
            ? CONFIG.DRAGON_BALLS.barColors
            : ["#ef4444", "#f59e0b", "#22c55e", "#06b6d4", "#a855f7"];

        if (totalBars > 1) {
            const activeBarIdx = f.hp > 0 ? clamp(Math.ceil(f.hp / barSize) - 1, 0, totalBars - 1) : 0;
            const hpInBar = f.hp > 0 ? clamp(f.hp - activeBarIdx * barSize, 0, barSize) : 0;
            const barFillRatio = clamp(hpInBar / barSize, 0, 1);
            const activeColor = hpBarColorFor(activeBarIdx, totalBars);
            const underColor = activeBarIdx > 0 ? hpBarColorFor(activeBarIdx - 1, totalBars) : "rgba(15, 23, 42, 0.92)";

            ctx.fillStyle = underColor;
            drawRoundedRectPath(barX, hpY, barW, hpH, 4.5);
            ctx.fill();

            if (f.hpTrail > f.hp) {
                const trailInBar = clamp((f.hpTrail - activeBarIdx * barSize) / barSize, 0, 1);
                const trailW = barW * trailInBar;
                ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
                drawRoundedRectPath(alignRight ? (barX + barW - trailW) : barX, hpY, trailW, hpH, 4.5);
                ctx.fill();
            }

            const hpW = barW * barFillRatio;
            if (hpW > 0.5) {
                ctx.fillStyle = activeColor;
                drawRoundedRectPath(alignRight ? (barX + barW - hpW) : barX, hpY, hpW, hpH, 4.5);
                ctx.fill();
            }
        } else {
            const hpRatio = f.hpMax > 0 ? clamp(f.hp / f.hpMax, 0, 1) : 0;
            const trailRatio = f.hpMax > 0 ? clamp(f.hpTrail / f.hpMax, 0, 1) : 0;

            ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
            drawRoundedRectPath(barX, hpY, barW, hpH, 4.5);
            ctx.fill();

            if (trailRatio > hpRatio) {
                const trailW = barW * trailRatio;
                ctx.fillStyle = "#ef4444";
                drawRoundedRectPath(alignRight ? (barX + barW - trailW) : barX, hpY, trailW, hpH, 4.5);
                ctx.fill();
            }

            const hpW = barW * hpRatio;
            if (hpW > 0.5) {
                ctx.fillStyle = isKO ? "#64748b" : (hpRatio <= 0.25 ? "#dc2626" : (hpRatio <= 0.55 ? "#eab308" : "#22c55e"));
                drawRoundedRectPath(alignRight ? (barX + barW - hpW) : barX, hpY, hpW, hpH, 4.5);
                ctx.fill();
            }
        }
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 0.9;
        drawRoundedRectPath(barX, hpY, barW, hpH, 4.5);
        ctx.stroke();

        ctx.fillStyle = "#f8fafc";
        ctx.font = "800 8.8px 'Segoe UI', sans-serif";
        ctx.textAlign = alignRight ? "left" : "right";
        ctx.fillText(isKO ? "K.O." : `${Math.ceil(f.hp)}/${f.hpMax}`, alignRight ? (barX + 5) : (barX + barW - 5), hpY + 8.5);
        if (totalBars > 1 && !isKO && f.hp > 0) {
            const barsLeftC = Math.max(1, Math.ceil(f.hp / barSize));
            ctx.textAlign = alignRight ? "right" : "left";
            ctx.fillStyle = hpBarColorFor(barsLeftC - 1, totalBars);
            ctx.fillText(`\u00d7${barsLeftC}`, alignRight ? (barX + barW - 5) : (barX + 5), hpY + 8.5);
        }

        // Losangos de barras extras (ex.: Raditz 2 barras)
        let extraBarOffset = 0;
        if (totalBars > 1) {
            extraBarOffset = 9;
            const fullBars = Math.floor(Math.max(0, f.hp) / barSize);
            const dY = hpY + hpH + 5;
            for (let b = 0; b < totalBars; b++) {
                const dx = alignRight ? (barX + barW - 5 - b * 11) : (barX + 5 + b * 11);
                ctx.fillStyle = b < fullBars ? hpBarColorFor(b, totalBars) : "rgba(15, 23, 42, 0.8)";
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.arc(dx, dY, 3.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }

        // Barra de Ki compacta
        const kiY = hpY + hpH + 4 + extraBarOffset;
        const kiH = 7;
        const kiRatio = f.kiMax > 0 ? clamp(f.ki / f.kiMax, 0, 1) : 0;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        drawRoundedRectPath(barX, kiY, barW, kiH, 3.5);
        ctx.fill();
        if (!isKO && kiRatio > 0.01) {
            const kiW = barW * kiRatio;
            ctx.fillStyle = kiRatio >= 0.995 ? "#fde047" : f.raca.corEnergia;
            drawRoundedRectPath(alignRight ? (barX + barW - kiW) : barX, kiY, kiW, kiH, 3.5);
            ctx.fill();
        }

        // Barra de DEF compacta
        const defY = kiY + kiH + 3;
        const defH = 7;
        const defRatio = f.defesaMax > 0 ? clamp(f.defesa / f.defesaMax, 0, 1) : 0;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        drawRoundedRectPath(barX, defY, barW, defH, 3.5);
        ctx.fill();
        if (!isKO && defRatio > 0.01) {
            const defW = barW * defRatio;
            ctx.fillStyle = f.defesaExausta ? "#ef4444" : (f.defesa < 80 ? "#f59e0b" : "#22d3ee");
            drawRoundedRectPath(alignRight ? (barX + barW - defW) : barX, defY, defW, defH, 3.5);
            ctx.fill();
        }

        if (hasCdRow) {
            const cdY = defY + defH + 5;
            const cdUMax = typeof DA.getCooldownU === "function" ? DA.getCooldownU(f) : (CONFIG.HEAVY_U.COOLDOWN * (f.classe ? f.classe.cdU : 1.0));
            const pillW = Math.floor((barW - 12) / 4);
            const pk = getPlayerKeyForFighter(f);
            const labels = [
                getDynamicKeyLabel(pk, "heavy", "U"),
                getDynamicKeyLabel(pk, "special", "I"),
                getDynamicKeyLabel(pk, "transform", "O"),
                getDynamicKeyLabel(pk, "dash", "L")
            ];
            const lMax = typeof DA.getTeleportCooldown === "function" ? DA.getTeleportCooldown(f) : CONFIG.KI.TELEPORT_COOLDOWN;
            drawCooldownPill(barX, cdY, pillW, 15, labels[0], f.cooldownU, cdUMax, f.cooldownUFlash, "rgba(34, 197, 94, 0.85)", "rgba(249, 115, 22, 0.82)");
            drawCooldownPill(barX + pillW + 4, cdY, pillW, 15, labels[1], f.cooldownI, f.cooldownIMax || CONFIG.ESPECIAL_I.GENKI_COOLDOWN, f.cooldownIFlash, "rgba(14, 165, 233, 0.88)", "rgba(99, 102, 241, 0.82)");
            drawCooldownPill(barX + (pillW + 4) * 2, cdY, pillW, 15, labels[2], f.cooldownO || 0, f.cooldownOMax || 3.0, f.cooldownOFlash || 0, "rgba(234, 179, 8, 0.92)", "rgba(168, 85, 247, 0.84)", "#0f172a");
            drawCooldownPill(barX + (pillW + 4) * 3, cdY, pillW, 15, labels[3], f.teleportCooldown || 0, lMax, 0, "rgba(56, 189, 248, 0.85)", "rgba(100, 116, 139, 0.78)");
        }

        if (isFused) {
            const fusY = y + cardH - 18;
            const fusLabel = isMetamoru ? "FUSÃO METAMORU" : "FUSÃO POTARA";
            const isPerm = Boolean(
                (fs && fs.permanent) ||
                (fs && (fs.timer === Infinity || !Number.isFinite(fs.maxTimer)))
            );
            const accentCol = isMetamoru ? "#38bdf8" : "#facc15";

            ctx.font = "900 9px 'Segoe UI', sans-serif";
            ctx.fillStyle = accentCol;
            ctx.textAlign = "left";
            ctx.fillText(fusLabel, x + 10, fusY + 10);

            if (isPerm) {
                ctx.fillStyle = "#fde047";
                ctx.textAlign = "right";
                ctx.fillText("∞ PERMANENTE", x + totalW - 10, fusY + 10);
            } else {
                const rem = fs && typeof fs.timer === "number" ? Math.max(0, fs.timer) : 0;
                const maxT = fs && typeof fs.maxTimer === "number" && fs.maxTimer > 0 ? fs.maxTimer : 30;
                const ratio = clamp(rem / maxT, 0, 1);
                const labelW = ctx.measureText(fusLabel).width;
                const timeTxt = `${rem.toFixed(1)}s`;
                const timeW = ctx.measureText(timeTxt).width;
                const tBarX = x + 16 + labelW;
                const tBarW = Math.max(40, totalW - labelW - timeW - 34);

                ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
                drawRoundedRectPath(tBarX, fusY + 3.5, tBarW, 6.5, 3);
                ctx.fill();
                if (ratio > 0.01) {
                    ctx.fillStyle = ratio <= 0.25 ? "#f97316" : accentCol;
                    drawRoundedRectPath(tBarX, fusY + 3.5, tBarW * ratio, 6.5, 3);
                    ctx.fill();
                }
                ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
                ctx.lineWidth = 0.8;
                drawRoundedRectPath(tBarX, fusY + 3.5, tBarW, 6.5, 3);
                ctx.stroke();

                ctx.fillStyle = "#f8fafc";
                ctx.textAlign = "right";
                ctx.fillText(timeTxt, x + totalW - 10, fusY + 10);
            }
        }

        ctx.restore();
        return cardH;
    }

    function drawCooldownPill(x, y, w, h, keyLabel, cdValue, cdMax, flashTimer, readyColor, cdColor, readyTextColor = "#ffffff") {
        const isReady = cdValue <= 0;
        const fillRatio = isReady ? 1 : clamp(1 - cdValue / cdMax, 0, 1);
        const flashing = flashTimer > 0 && Math.floor(gameState.time * 22) % 2 === 0;

        ctx.fillStyle = flashing ? "rgba(239, 68, 68, 0.85)" : "rgba(15, 23, 42, 0.86)";
        drawRoundedRectPath(x, y, w, h, 9);
        ctx.fill();

        ctx.fillStyle = isReady ? readyColor : cdColor;
        drawRoundedRectPath(x, y, w * fillRatio, h, 9);
        ctx.fill();

        ctx.strokeStyle = isReady ? "rgba(255, 255, 255, 0.5)" : "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 1;
        drawRoundedRectPath(x, y, w, h, 9);
        ctx.stroke();

        ctx.fillStyle = isReady ? readyTextColor : "#e2e8f0";
        ctx.font = "800 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(isReady ? `[${keyLabel}] OK` : `[${keyLabel}] ${cdValue.toFixed(1)}s`, x + w * 0.5, y + 12.6);
    }

    function drawFighterPortrait(px, py, pw, ph, f, alignRight) {
        const slant = alignRight ? -8 : 8;
        const traceFrame = () => {
            ctx.beginPath();
            ctx.moveTo(px + Math.max(0, slant), py);
            ctx.lineTo(px + pw + Math.min(0, slant), py);
            ctx.lineTo(px + pw - Math.max(0, slant), py + ph);
            ctx.lineTo(px - Math.min(0, slant), py + ph);
            ctx.closePath();
        };

        const fCharId = f.personagem ? f.personagem.id : "";
        const auraCol = f.auraKaioken
            ? "#ef4444"
            : (fCharId === "gohan_beast" && (f.recursoOBuffTimer || 0) > 0
                ? "#dc2626"
                : ((f.raca && f.raca.corAura) || (alignRight ? "#ec4899" : "#38bdf8")));
        const accentCol = f.parryTimer > 0 || f.formaIndex > 0 || (f.recursoOBuffTimer || 0) > 0
            ? (f.auraKaioken ? "#ef4444" : (f.esquivaInstintivaForma ? "#e2e8f0" : "#fde047"))
            : (alignRight ? "#f472b6" : "#38bdf8");
        const wearLevel = getWearLevel(f);

        ctx.save();
        traceFrame();
        const bgGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        bgGrad.addColorStop(0, "rgba(15, 23, 42, 0.96)");
        bgGrad.addColorStop(0.55, auraCol);
        bgGrad.addColorStop(1, "rgba(6, 11, 24, 0.96)");
        ctx.fillStyle = bgGrad;
        ctx.fill();

        // Clip do busto estilizado dentro da moldura angular
        ctx.save();
        traceFrame();
        ctx.clip();

        // Listras diagonais sutis estilo anime
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.beginPath();
        ctx.moveTo(px, py + ph * 0.55);
        ctx.lineTo(px + pw, py + ph * 0.15);
        ctx.lineTo(px + pw, py + ph * 0.35);
        ctx.lineTo(px, py + ph * 0.75);
        ctx.closePath();
        ctx.fill();

        ctx.translate(px + pw * 0.5, py + ph + 8);
        const bustFacing = alignRight ? -1 : 1;
        const bustScale = 1.62;
        ctx.scale(bustFacing * bustScale, bustScale);
        drawFighterBody(
            f.raca,
            f.knockedOut ? ESTADOS.KNOCKBACK : ESTADOS.LIVRE,
            0,
            f.hitFlashTimer > 0,
            f.hitFlashTimer > 0 ? "#ffffff" : null,
            ctx,
            {
                silhueta: f.silhueta || "padrao",
                estiloVisual: f.estiloVisual || (f.personagem ? f.personagem.id : f.raca.id),
                cabeloLongo: Boolean(f.cabeloLongo),
                bastaoMagicoAtivo: Boolean((f.recursoOBuffTimer || 0) > 0 && (f.recursoOAlcanceMult || 1.0) > 1.05),
                marcaMajin: Boolean(f.marcaMajin),
                auraAnulaProjK: Boolean(f.auraAnulaProjK),
                formaNome: f.formaNome || "BASE",
                formaIndex: f.formaIndex || 0,
                recursoOBuffAtivo: (f.recursoOBuffTimer || 0) > 0,
                esquivaInstintivaForma: Boolean(f.esquivaInstintivaForma),
                auraKaioken: Boolean(f.auraKaioken),
                wearLevel
            }
        );

        // Sinais sutis de humor de combate no retrato do HUD (v10.0d)
        const mood = f.humorCombate || "NEUTRO";
        if (!f.knockedOut && mood !== "NEUTRO") {
            const headY = -25;
            if (mood === "CAUTELOSO") {
                // Sobrancelha tensa + gota de suor azul-clara na têmpora
                ctx.strokeStyle = "#0f172a";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(2.2, headY - 5.2);
                ctx.lineTo(8.5, headY - 3.6);
                ctx.stroke();

                ctx.fillStyle = "#bae6fd";
                ctx.strokeStyle = "#0284c7";
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.moveTo(-6.2, headY - 6.8);
                ctx.quadraticCurveTo(-8.4, headY - 2.8, -6.2, headY - 1.6);
                ctx.quadraticCurveTo(-4.0, headY - 2.8, -6.2, headY - 6.8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else if (mood === "FURIOSO") {
                // Brilho/faísca feroz nos olhos
                const glint = 0.72 + Math.sin(gameState.time * 20) * 0.28;
                ctx.save();
                ctx.globalAlpha = glint;
                ctx.fillStyle = "#fde047";
                ctx.beginPath();
                ctx.arc(6.0, headY - 1.0, 2.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#ef4444";
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(3.5, headY - 1.0); ctx.lineTo(9.2, headY - 1.8);
                ctx.moveTo(6.0, headY - 3.6); ctx.lineTo(6.0, headY + 1.6);
                ctx.stroke();
                ctx.restore();
            } else if (mood === "PREDADOR") {
                // Aura/olhar roxo predador (Demônio)
                const predPulse = 0.75 + Math.sin(gameState.time * 16) * 0.25;
                ctx.save();
                ctx.globalAlpha = predPulse;
                ctx.fillStyle = "#c084fc";
                ctx.beginPath();
                ctx.arc(6.0, headY - 0.8, 2.1, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#9333ea";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(0, headY, 13.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            } else if (mood === "SERENO") {
                // Halo sereno dourado/ciano (Shin-jin)
                const serPulse = 0.65 + Math.sin(gameState.time * 10) * 0.20;
                ctx.save();
                ctx.globalAlpha = serPulse;
                ctx.strokeStyle = "#fde047";
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.ellipse(0, headY - 12, 9.5, 2.8, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            } else if (mood === "SOBERANO") {
                // Olhar/brilho roxo Hakai soberano (Deuses da Destruição)
                const sobPulse = 0.72 + Math.sin(gameState.time * 14) * 0.26;
                ctx.save();
                ctx.globalAlpha = sobPulse;
                ctx.fillStyle = "#d946ef";
                ctx.beginPath();
                ctx.arc(6.0, headY - 1.0, 2.1, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#7e22ce";
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.arc(0, headY, 14.0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            } else if (mood === "ANGELICAL") {
                // Auréola celeste prateada/ciano (Anjos)
                const angPulse = 0.70 + Math.sin(gameState.time * 10) * 0.24;
                ctx.save();
                ctx.globalAlpha = angPulse;
                ctx.strokeStyle = "#7dd3fc";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.ellipse(0, headY - 12, 10.5, 3.0, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            } else if (mood === "VINGATIVO") {
                // Brilho carmesim Tsufurujin nos olhos (Tsufurujins)
                const vinPulse = 0.74 + Math.sin(gameState.time * 18) * 0.26;
                ctx.save();
                ctx.globalAlpha = vinPulse;
                ctx.fillStyle = "#ef4444";
                ctx.beginPath();
                ctx.arc(6.0, headY - 1.0, 2.1, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#dc2626";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(0, headY, 13.8, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        }
        ctx.restore();

        // Contorno escuro interno + borda brilhante externa
        traceFrame();
        ctx.strokeStyle = ANIME_INK;
        ctx.lineWidth = 4;
        ctx.stroke();

        traceFrame();
        const moodBorderCol = (!f.knockedOut && (f.humorCombate === "FURIOSO" || f.humorCombate === "VINGATIVO"))
            ? (f.humorCombate === "VINGATIVO" ? "#dc2626" : "#f97316")
            : ((!f.knockedOut && (f.humorCombate === "PREDADOR" || f.humorCombate === "SOBERANO"))
                ? "#a855f7"
                : ((!f.knockedOut && f.humorCombate === "ANGELICAL")
                    ? "#7dd3fc"
                    : ((!f.knockedOut && f.humorCombate === "SERENO") ? "#fde047" : accentCol)));
        ctx.strokeStyle = f.knockedOut ? "#ef4444" : moodBorderCol;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }

    function drawFighterHUD(x, y, totalW, f, alignRight) {
        if (!f) return;
        ctx.save();

        const portraitW = 54;
        const portraitH = 66;
        const gap = 10;
        const w = Math.max(150, totalW - portraitW - gap);
        const portraitX = alignRight ? (x + totalW - portraitW) : x;
        const barX = alignRight ? x : (x + portraitW + gap);

        drawFighterPortrait(portraitX, y + 4, portraitW, portraitH, f, alignRight);

        const classeNome = f.classe ? f.classe.nome : "GUERREIRO";
        const formaSuffix = (f.formaNome && f.formaNome !== "BASE") ? ` • ${f.formaNome}` : "";
        ctx.fillStyle = "#f8fafc";
        ctx.font = "900 13px 'Segoe UI', sans-serif";
        ctx.textAlign = alignRight ? "right" : "left";
        ctx.fillText(`${f.nome}${formaSuffix} [${f.raca.tag} • ${classeNome}]`, alignRight ? barX + w : barX, y + 11);

        const isHumanFighter = typeof DA.isFighterHumanControlled === "function"
            ? DA.isFighterHumanControlled(f)
            : (!alignRight && gameState.selectedMode !== "CPU_VS_CPU");

        const passiveShort = (f.raca && f.raca.passiva && f.raca.passiva.descricaoCurta)
            ? f.raca.passiva.descricaoCurta
            : "";

        const parryWindowMs = Math.round((typeof DA.getParryWindow === "function" ? DA.getParryWindow(f) : CONFIG.parryJanela) * 1000);
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        if (!alignRight) {
            if (f.knockedOut) {
                ctx.fillStyle = "#ef4444";
                ctx.fillText("ABATIDO (K.O.)", barX, y + 25);
            } else if ((f.petrificadoTimer || 0) > 0) {
                ctx.fillStyle = "#e2e8f0";
                ctx.fillText(`🪨 PETRIFICADO (${f.petrificadoTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.cegadoTimer || 0) > 0) {
                ctx.fillStyle = "#fef08a";
                ctx.fillText(`☀ CEGADO (${f.cegadoTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.corrupcaoTimer || 0) > 0) {
                ctx.fillStyle = "#c084fc";
                ctx.fillText(`🟣 CORRUPÇÃO -40% REGEN DEF (${f.corrupcaoTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.erosaoHakaiTimer || 0) > 0) {
                ctx.fillStyle = "#e879f9";
                ctx.fillText(`💥 EROSÃO HAKAI +10% DANO (${f.erosaoHakaiTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.corpoImortalTimer || 0) > 0) {
                ctx.fillStyle = "#4ade80";
                ctx.fillText(`✨ CORPO IMORTAL +2.5 HP/s • -20% DANO (${f.corpoImortalTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.instintoDestruidorTimer || 0) > 0) {
                ctx.fillStyle = "#d946ef";
                ctx.fillText(`🔮 INSTINTO DESTRUIDOR +14% DANO • +12% VEL (${f.instintoDestruidorTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.lentidaoTemporalTimer || 0) > 0) {
                ctx.fillStyle = "#7dd3fc";
                ctx.fillText(`⏳ LENTIDÃO TEMPORAL -20% VEL (${f.lentidaoTemporalTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.timeFreezeVisualTimer || 0) > 0) {
                ctx.fillStyle = "#67e8f9";
                ctx.fillText(`⏱ CONGELADO (${f.timeFreezeVisualTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.iceSlowTimer || 0) > 0) {
                ctx.fillStyle = "#7dd3fc";
                ctx.fillText(`❄ NEVOEIRO GLACIAL -20% VEL (${f.iceSlowTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.negativeEnergyTimer || 0) > 0) {
                ctx.fillStyle = "#c084fc";
                ctx.fillText(`🌑 ENERGIA NEGATIVA -25% KI (${f.negativeEnergyTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.energyAbsorbTimer || 0) > 0) {
                ctx.fillStyle = "#22d3ee";
                ctx.fillText(`⚡ ABSORÇÃO ATIVA (${f.energyAbsorbTimer.toFixed(1)}s)`, barX, y + 25);
            } else if (!isHumanFighter) {
                ctx.fillStyle = "#7dd3fc";
                ctx.fillText(`CPU P1 • IA: ${DIFFICULTY_LABEL[gameState.aiDificuldade] || "MÉDIO"}`, barX, y + 25);
            } else if (f.parryTimer > 0) {
                ctx.fillStyle = "#fde047";
                ctx.fillText(`★ PARRY PERFEITO ATIVO (${parryWindowMs}ms)!`, barX, y + 25);
            } else if ((f.focoTerceiroOlhoTimer || 0) > 0) {
                ctx.fillStyle = "#fde047";
                ctx.fillText(`👁 3º OLHO +12% J • KIKOHO 4% HP (${f.focoTerceiroOlhoTimer.toFixed(1)}s)`, barX, y + 25);
            } else if ((f.janembaBlocosBuffTimer || 0) > 0) {
                ctx.fillStyle = "#e879f9";
                ctx.fillText(`🟪 BLOCOS +15% PRÓX. GOLPE (${f.janembaBlocosBuffTimer.toFixed(1)}s)`, barX, y + 25);
            } else if (f.taticoParryBuffTimer > 0) {
                ctx.fillStyle = "#fde047";
                ctx.fillText(`★ CONTRA-ATAQUE +20% (${f.taticoParryBuffTimer.toFixed(1)}s)`, barX, y + 25);
            } else if (f.picoAscensaoTimer > 0) {
                ctx.fillStyle = "#fde047";
                ctx.fillText(`🔥 PICO DE ASCENSÃO +8% (${f.picoAscensaoTimer.toFixed(1)}s)`, barX, y + 25);
            } else if (f.postTeleportTimer > 0) {
                ctx.fillStyle = "#a5f3fc";
                ctx.fillText(`⚡ BUFF PÓS-TELEPORTE (${f.postTeleportTimer.toFixed(1)}s)`, barX, y + 25);
            } else {
                ctx.fillStyle = "#93c5fd";
                ctx.fillText(passiveShort, barX, y + 25);
            }
        } else {
            let modeText = gameState.enemyDummyDefend ? "MODO: DEFENDENDO [B]" : "MODO: LIVRE [B]";
            let modeColor = gameState.enemyDummyDefend ? "#38bdf8" : "#cbd5e1";
            if (isHumanFighter) {
                modeText = passiveShort;
                modeColor = "#f9a8d4";
            } else if (gameState.selectedMode === "CPU_VS_CPU" || gameState.gameMode === "CONFRONTO") {
                modeText = `CPU P2 • IA: ${DIFFICULTY_LABEL[gameState.aiDificuldade] || "MÉDIO"}`;
                modeColor = "#fb923c";
            }
            if (f.knockedOut) {
                modeText = "ABATIDO (K.O.)";
                modeColor = "#ef4444";
            } else if ((f.petrificadoTimer || 0) > 0) {
                modeText = `🪨 PETRIFICADO (${f.petrificadoTimer.toFixed(1)}s)`;
                modeColor = "#e2e8f0";
            } else if ((f.cegadoTimer || 0) > 0) {
                modeText = `☀ CEGADO (${f.cegadoTimer.toFixed(1)}s)`;
                modeColor = "#fef08a";
            } else if ((f.corrupcaoTimer || 0) > 0) {
                modeText = `🟣 CORRUPÇÃO -40% REGEN DEF (${f.corrupcaoTimer.toFixed(1)}s)`;
                modeColor = "#c084fc";
            } else if ((f.erosaoHakaiTimer || 0) > 0) {
                modeText = `💥 EROSÃO HAKAI +10% DANO (${f.erosaoHakaiTimer.toFixed(1)}s)`;
                modeColor = "#e879f9";
            } else if ((f.corpoImortalTimer || 0) > 0) {
                modeText = `✨ CORPO IMORTAL +2.5 HP/s • -20% DANO (${f.corpoImortalTimer.toFixed(1)}s)`;
                modeColor = "#4ade80";
            } else if ((f.instintoDestruidorTimer || 0) > 0) {
                modeText = `🔮 INSTINTO DESTRUIDOR +14% DANO • +12% VEL (${f.instintoDestruidorTimer.toFixed(1)}s)`;
                modeColor = "#d946ef";
            } else if ((f.lentidaoTemporalTimer || 0) > 0) {
                modeText = `⏳ LENTIDÃO TEMPORAL -20% VEL (${f.lentidaoTemporalTimer.toFixed(1)}s)`;
                modeColor = "#7dd3fc";
            } else if ((f.timeFreezeVisualTimer || 0) > 0) {
                modeText = `⏱ CONGELADO (${f.timeFreezeVisualTimer.toFixed(1)}s)`;
                modeColor = "#67e8f9";
            } else if ((f.iceSlowTimer || 0) > 0) {
                modeText = `❄ NEVOEIRO GLACIAL -20% VEL (${f.iceSlowTimer.toFixed(1)}s)`;
                modeColor = "#7dd3fc";
            } else if ((f.negativeEnergyTimer || 0) > 0) {
                modeText = `🌑 ENERGIA NEGATIVA -25% KI (${f.negativeEnergyTimer.toFixed(1)}s)`;
                modeColor = "#c084fc";
            } else if ((f.energyAbsorbTimer || 0) > 0) {
                modeText = `⚡ ABSORÇÃO ATIVA (${f.energyAbsorbTimer.toFixed(1)}s)`;
                modeColor = "#22d3ee";
            } else if (isHumanFighter && f.parryTimer > 0) {
                modeText = `★ PARRY PERFEITO ATIVO (${parryWindowMs}ms)!`;
                modeColor = "#fde047";
            } else if (isHumanFighter && (f.focoTerceiroOlhoTimer || 0) > 0) {
                modeText = `👁 3º OLHO +12% J • KIKOHO 4% HP (${f.focoTerceiroOlhoTimer.toFixed(1)}s)`;
                modeColor = "#fde047";
            } else if (isHumanFighter && (f.janembaBlocosBuffTimer || 0) > 0) {
                modeText = `🟪 BLOCOS +15% PRÓX. GOLPE (${f.janembaBlocosBuffTimer.toFixed(1)}s)`;
                modeColor = "#e879f9";
            } else if (isHumanFighter && f.taticoParryBuffTimer > 0) {
                modeText = `★ CONTRA-ATAQUE +20% (${f.taticoParryBuffTimer.toFixed(1)}s)`;
                modeColor = "#fde047";
            } else if (isHumanFighter && f.picoAscensaoTimer > 0) {
                modeText = `🔥 PICO DE ASCENSÃO +8% (${f.picoAscensaoTimer.toFixed(1)}s)`;
                modeColor = "#fde047";
            } else if (isHumanFighter && f.postTeleportTimer > 0) {
                modeText = `⚡ BUFF PÓS-TELEPORTE (${f.postTeleportTimer.toFixed(1)}s)`;
                modeColor = "#a5f3fc";
            } else if (f.estado === ESTADOS.CARREGANDO_GENKI) {
                const ult = getSkillUltimateVisual(f);
                modeText = `CARREGANDO ${ult.nome}!`;
                modeColor = "#ef4444";
            } else if (f.estado === ESTADOS.ATORDOADO) {
                modeText = `ATORDOADO (${f.stunTimer.toFixed(1)}s)`;
                modeColor = "#fde047";
            } else if (f.defesaExausta) {
                modeText = `GUARDA EXAUSTA (${Math.floor(f.defesa)}/40)`;
                modeColor = "#f87171";
            }
            ctx.fillStyle = modeColor;
            ctx.fillText(modeText, barX + w, y + 25);
        }

        // 1. Barra de Vida (suporta múltiplas barras em camadas no Modo 7 Esferas)
        const hpY = y + 32;
        const hpH = 14;
        const totalBars = (f.hpBarsCount && f.hpBarsCount > 1) ? f.hpBarsCount : 1;
        const barSize = (totalBars > 1 && f.hpBarSize > 0) ? f.hpBarSize : f.hpMax;
        const barColors = (CONFIG.DRAGON_BALLS && Array.isArray(CONFIG.DRAGON_BALLS.barColors))
            ? CONFIG.DRAGON_BALLS.barColors
            : ["#ef4444", "#f59e0b", "#22c55e", "#06b6d4", "#a855f7"];

        if (totalBars > 1) {
            const activeBarIdx = f.hp > 0 ? clamp(Math.ceil(f.hp / barSize) - 1, 0, totalBars - 1) : 0;
            const hpInBar = f.hp > 0 ? clamp(f.hp - activeBarIdx * barSize, 0, barSize) : 0;
            const barFillRatio = clamp(hpInBar / barSize, 0, 1);
            const activeColor = hpBarColorFor(activeBarIdx, totalBars);
            const underColor = activeBarIdx > 0 ? hpBarColorFor(activeBarIdx - 1, totalBars) : "rgba(8, 13, 26, 0.85)";

            ctx.fillStyle = underColor;
            drawRoundedRectPath(barX, hpY, w, hpH, 6); ctx.fill();

            if (f.hpTrail > f.hp) {
                const trailInBar = clamp((f.hpTrail - activeBarIdx * barSize) / barSize, 0, 1);
                const trailW = w * trailInBar;
                ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
                drawRoundedRectPath(alignRight ? barX + (w - trailW) : barX, hpY, trailW, hpH, 6); ctx.fill();
            }

            const hpW = w * barFillRatio;
            if (hpW > 0.5) {
                ctx.fillStyle = activeColor;
                drawRoundedRectPath(alignRight ? barX + (w - hpW) : barX, hpY, hpW, hpH, 6); ctx.fill();
            }
        } else {
            const hpRatio = clamp(f.hp / f.hpMax, 0, 1);
            const trailRatio = clamp(f.hpTrail / f.hpMax, 0, 1);

            ctx.fillStyle = "rgba(8, 13, 26, 0.85)";
            drawRoundedRectPath(barX, hpY, w, hpH, 6); ctx.fill();

            const trailW = w * trailRatio;
            ctx.fillStyle = "#ef4444";
            drawRoundedRectPath(alignRight ? barX + (w - trailW) : barX, hpY, trailW, hpH, 6); ctx.fill();

            let hpColor = "#22c55e";
            if (hpRatio <= 0.25) hpColor = "#dc2626";
            else if (hpRatio <= 0.55) hpColor = "#eab308";

            const hpW = w * hpRatio;
            ctx.fillStyle = hpColor;
            drawRoundedRectPath(alignRight ? barX + (w - hpW) : barX, hpY, hpW, hpH, 6); ctx.fill();
        }

        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 1;
        drawRoundedRectPath(barX, hpY, w, hpH, 6); ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 10px 'Segoe UI', sans-serif";
        ctx.textAlign = alignRight ? "left" : "right";
        ctx.strokeStyle = "rgba(6, 10, 20, 0.72)";
        ctx.lineWidth = 2.4;
        const hpLabelText = `HP ${Math.ceil(f.hp)} / ${f.hpMax}`;
        const hpLabelX = alignRight ? barX + 7 : barX + w - 7;
        ctx.strokeText(hpLabelText, hpLabelX, hpY + 10.5);
        ctx.fillText(hpLabelText, hpLabelX, hpY + 10.5);

        // v16.2a: indicador discreto de barras restantes (×2, ×3...)
        if (totalBars > 1 && f.hp > 0) {
            const barsLeft = Math.max(1, Math.ceil(f.hp / barSize));
            ctx.font = "900 10px 'Segoe UI', sans-serif";
            ctx.textAlign = alignRight ? "right" : "left";
            ctx.fillStyle = hpBarColorFor(barsLeft - 1, totalBars);
            const cntX = alignRight ? barX + w - 7 : barX + 7;
            ctx.strokeText(`\u00d7${barsLeft}`, cntX, hpY + 10.5);
            ctx.fillText(`\u00d7${barsLeft}`, cntX, hpY + 10.5);
        }

        // Losangos brilhantes indicando barras cheias restantes
        if (totalBars > 1) {
            const fullBars = Math.floor(Math.max(0, f.hp) / barSize);
            const activeBarIdxD = f.hp > 0 ? clamp(Math.ceil(f.hp / barSize) - 1, 0, totalBars - 1) : -1;
            const dY = hpY + hpH + 6;
            const dR = 4.2;
            const dStep = 13;
            for (let b = 0; b < totalBars; b++) {
                const dx = alignRight ? (barX + w - 6 - b * dStep) : (barX + 6 + b * dStep);
                const isFull = b < fullBars;
                const isPartialActive = !isFull && b === activeBarIdxD && f.hp > 0;
                const col = hpBarColorFor(b, totalBars);

                ctx.save();
                ctx.translate(dx, dY);
                ctx.beginPath();
                ctx.moveTo(0, -dR);
                ctx.lineTo(dR, 0);
                ctx.lineTo(0, dR);
                ctx.lineTo(-dR, 0);
                ctx.closePath();

                if (isFull) {
                    ctx.fillStyle = col;
                    ctx.fill();
                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = 1.2;
                    ctx.stroke();
                } else if (isPartialActive) {
                    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
                    ctx.fill();
                    ctx.strokeStyle = col;
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                } else {
                    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
                    ctx.fill();
                    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
                ctx.restore();
            }
        }

        // 2. Barra de Ki em pontos
        const kiY = hpY + (totalBars > 1 ? 28 : 18);
        const kiH = 12;
        const kiRatio = clamp(f.ki / f.kiMax, 0, 1);
        const kiFlashing = f.kiErrorFlash > 0 && Math.floor(gameState.time * 24) % 2 === 0;

        ctx.fillStyle = kiFlashing ? "rgba(239, 68, 68, 0.85)" : "rgba(8, 13, 26, 0.85)";
        drawRoundedRectPath(barX, kiY, w, kiH, 5); ctx.fill();

        const kiW = w * kiRatio;
        ctx.fillStyle = kiFlashing ? "#f87171" : (kiRatio >= 0.995 ? "#fde047" : f.raca.corEnergia);
        drawRoundedRectPath(alignRight ? barX + (w - kiW) : barX, kiY, kiW, kiH, 5); ctx.fill();

        if (CONFIG.combate.custoKamehameha < f.kiMax) {
            const mark50Ratio = CONFIG.combate.custoKamehameha / f.kiMax;
            const m50x = alignRight ? (barX + w * (1 - mark50Ratio)) : (barX + w * mark50Ratio);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(m50x, kiY - 1);
            ctx.lineTo(m50x, kiY + kiH + 1);
            ctx.stroke();
        }

        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = 1;
        drawRoundedRectPath(barX, kiY, w, kiH, 5); ctx.stroke();

        ctx.fillStyle = "#f0f9ff";
        ctx.font = "800 9.5px 'Segoe UI', sans-serif";
        ctx.textAlign = alignRight ? "left" : "right";
        ctx.fillText(`KI ${Math.floor(f.ki)} / ${f.kiMax}`, alignRight ? barX + 7 : barX + w - 7, kiY + 9.2);

        // 3. Barra de Defesa (DEF X / MAX)
        const defY = kiY + 16;
        const defH = 12;
        const defRatio = clamp(f.defesa / f.defesaMax, 0, 1);
        const defBlink = (f.defesaExausta || f.defesaErrorFlash > 0) && Math.floor(gameState.time * 14) % 2 === 0;

        ctx.fillStyle = defBlink ? "rgba(153, 27, 27, 0.9)" : "rgba(8, 13, 26, 0.85)";
        drawRoundedRectPath(barX, defY, w, defH, 5); ctx.fill();

        let defColor = "#22d3ee";
        if (f.parryTimer > 0) defColor = "#fde047";
        else if ((f.corrupcaoTimer || 0) > 0) defColor = "#9333ea";
        else if (f.defesaExausta || f.defesa < 40) defColor = "#ef4444";
        else if (f.defesa < 80) defColor = "#f59e0b";

        const defW = w * defRatio;
        ctx.fillStyle = defColor;
        drawRoundedRectPath(alignRight ? barX + (w - defW) : barX, defY, defW, defH, 5); ctx.fill();

        const markers = [
            { pts: f.raca.defesaExaustaoMin, col: "rgba(255, 255, 255, 0.78)" },
            { pts: CONFIG.DEFESA.LIMIAR_CONTRA_U, col: "rgba(254, 240, 138, 0.9)" }
        ];
        ctx.lineWidth = 1.6;
        for (const m of markers) {
            if (m.pts < f.defesaMax) {
                const ratioPos = m.pts / f.defesaMax;
                const mx = alignRight ? (barX + w * (1 - ratioPos)) : (barX + w * ratioPos);
                ctx.strokeStyle = m.col;
                ctx.beginPath(); ctx.moveTo(mx, defY - 1); ctx.lineTo(mx, defY + defH + 1); ctx.stroke();
            }
        }

        ctx.strokeStyle = (f.corrupcaoTimer || 0) > 0
            ? "rgba(192, 132, 252, 0.9)"
            : (f.defesaExausta ? "rgba(248, 113, 113, 0.85)" : "rgba(255, 255, 255, 0.22)");
        ctx.lineWidth = (f.corrupcaoTimer || 0) > 0 ? 1.6 : 1;
        drawRoundedRectPath(barX, defY, w, defH, 5); ctx.stroke();

        ctx.fillStyle = (f.corrupcaoTimer || 0) > 0 ? "#e9d5ff" : (f.defesaExausta ? "#fecaca" : "#f8fafc");
        ctx.font = "800 9.5px 'Segoe UI', sans-serif";
        ctx.textAlign = alignRight ? "left" : "right";
        const defLabel = f.defesaExausta
            ? `EXAUSTA ${Math.floor(f.defesa)} / ${f.defesaMax}`
            : ((f.corrupcaoTimer || 0) > 0
                ? `CORROMPIDA ${Math.round(f.defesa)} / ${f.defesaMax}`
                : `DEF ${Math.round(f.defesa)} / ${f.defesaMax}`);
        ctx.fillText(defLabel, alignRight ? barX + 7 : barX + w - 7, defY + 9.3);

        // 4. Badges de Estado + Cooldowns [U], [I], [O] e [PARRY]
        const stateY = defY + 18;
        let label = f.knockedOut ? "K.O." : (ESTADO_LABEL[f.estado] || f.estado);
        if (!f.knockedOut) {
            if (f.estado === ESTADOS.DISPARANDO_BEAM || (f.estado === ESTADOS.LIVRE && f.salvoRemaining > 0)) {
                const activeBeam = Array.isArray(gameState.beams)
                    ? gameState.beams.find((bm) => bm && bm.owner === f && bm.skillName)
                    : null;
                label = `${activeBeam ? activeBeam.skillName : getSkillEspecialVisual(f).nome}!`;
            }
            else if (f.estado === ESTADOS.CARREGANDO_GENKI) label = `${getSkillUltimateVisual(f).nome}...`;
            else if (f.estado === ESTADOS.LANCANDO_GENKI) label = `${getSkillUltimateVisual(f).nome}!`;
        }

        let badgeColor = "rgba(30, 41, 59, 0.82)";
        let textColor = "#e2e8f0";
        if (f.knockedOut) { badgeColor = "rgba(220, 38, 38, 0.95)"; textColor = "#ffffff"; }
        else if (f.estado === ESTADOS.BEAM_CLASH) { badgeColor = "rgba(250, 204, 21, 0.96)"; textColor = "#0f172a"; }
        else if (f.estado === ESTADOS.CARREGANDO_KI || f.estado === ESTADOS.PREPARANDO_I || f.estado === ESTADOS.DISPARANDO_BEAM) { badgeColor = "rgba(14, 165, 233, 0.88)"; textColor = "#ffffff"; }
        else if (f.estado === ESTADOS.DEFENDENDO) { badgeColor = f.parryTimer > 0 ? "rgba(250, 204, 21, 0.95)" : "rgba(59, 130, 246, 0.88)"; textColor = f.parryTimer > 0 ? "#0f172a" : "#ffffff"; }
        else if (f.estado === ESTADOS.DASH || f.estado === ESTADOS.ATACANDO_U_CARGA) { badgeColor = "rgba(245, 158, 11, 0.92)"; textColor = "#0f172a"; }
        else if (f.estado === ESTADOS.TELEPORTE || f.estado === ESTADOS.CARREGANDO_GENKI || f.estado === ESTADOS.LANCANDO_GENKI) { badgeColor = "rgba(168, 85, 247, 0.92)"; textColor = "#ffffff"; }
        else if (f.estado === ESTADOS.ATACANDO_J || f.estado === ESTADOS.ATACANDO_K_ELASTICO || f.estado === ESTADOS.ATACANDO_U_GIRO || f.estado === ESTADOS.AGARRANDO) { badgeColor = "rgba(249, 115, 22, 0.92)"; textColor = "#ffffff"; }
        else if (f.estado === ESTADOS.ATORDOADO) { badgeColor = "rgba(250, 204, 21, 0.94)"; textColor = "#0f172a"; }
        else if (f.estado === ESTADOS.HITSTUN || f.estado === ESTADOS.KNOCKBACK || f.estado === ESTADOS.CAINDO_ARREMESSO || f.estado === ESTADOS.AGARRADO) { badgeColor = "rgba(239, 68, 68, 0.92)"; textColor = "#ffffff"; }

        ctx.font = "800 9.5px 'Segoe UI', sans-serif";
        const pillW = ctx.measureText(label).width + 14;
        const pillX = alignRight ? barX + w - pillW : barX;

        ctx.fillStyle = badgeColor;
        drawRoundedRectPath(pillX, stateY, pillW, 19, 9); ctx.fill();
        ctx.fillStyle = textColor;
        ctx.textAlign = "left";
        ctx.fillText(label, pillX + 7, stateY + 12.8);

        if (!alignRight || gameState.selectedMode === "P1_VS_P2") {
            const pillsTotalW = 264;
            const cdUX = alignRight ? (x + totalW - pillsTotalW) : x;
            const cdY = stateY + 24;
            const cdUMax = typeof DA.getCooldownU === "function" ? DA.getCooldownU(f) : (CONFIG.HEAVY_U.COOLDOWN * (f.classe ? f.classe.cdU : 1.0));
            const cdParryMax = typeof DA.getParryCooldown === "function" ? DA.getParryCooldown(f) : (CONFIG.parryCooldown * (f.classe ? f.classe.cdParry : 1.0));
            const pk = alignRight ? "p2" : "p1";
            const keyLabels = [
                getDynamicKeyLabel(pk, "heavy", alignRight ? "N3" : "U"),
                getDynamicKeyLabel(pk, "special", alignRight ? "N5" : "I"),
                getDynamicKeyLabel(pk, "transform", alignRight ? "N6" : "O"),
                "PARRY"
            ];
            drawCooldownPill(cdUX, cdY, 58, 19, keyLabels[0], f.cooldownU, cdUMax, f.cooldownUFlash, "rgba(34, 197, 94, 0.85)", "rgba(249, 115, 22, 0.82)");
            drawCooldownPill(cdUX + 62, cdY, 58, 19, keyLabels[1], f.cooldownI, f.cooldownIMax || CONFIG.ESPECIAL_I.GENKI_COOLDOWN, f.cooldownIFlash, "rgba(14, 165, 233, 0.88)", "rgba(99, 102, 241, 0.82)");
            drawCooldownPill(cdUX + 124, cdY, 58, 19, keyLabels[2], f.cooldownO || 0, f.cooldownOMax || 3.0, f.cooldownOFlash || 0, "rgba(234, 179, 8, 0.92)", "rgba(168, 85, 247, 0.84)", "#0f172a");
            drawCooldownPill(cdUX + 186, cdY, 78, 19, keyLabels[3], f.parryCooldown, cdParryMax, 0, "rgba(250, 204, 21, 0.94)", "rgba(100, 116, 139, 0.78)", "#0f172a");
        }

        // Pílulas de Buffs de Drops ativos no HUD superior (v10.1a)
        const activeDropBuffs = [];
        if ((f.dropShieldHp || 0) > 0 && (f.dropShieldTimer || 0) > 0) {
            activeDropBuffs.push({ label: `🛡 ${Math.ceil(f.dropShieldHp)} (${f.dropShieldTimer.toFixed(1)}s)`, col: "#06b6d4", bg: "rgba(8, 51, 68, 0.88)" });
        }
        if ((f.dropGenkiTimer || 0) > 0) {
            activeDropBuffs.push({ label: `🔵 KI ${f.dropGenkiTimer.toFixed(1)}s`, col: "#38bdf8", bg: "rgba(12, 42, 74, 0.88)" });
        }
        if ((f.dropFrutaTimer || 0) > 0) {
            activeDropBuffs.push({ label: `🍎 +18% ${f.dropFrutaTimer.toFixed(1)}s`, col: "#ef4444", bg: "rgba(69, 10, 10, 0.88)" });
        }
        if ((f.dropKatchinTimer || 0) > 0) {
            activeDropBuffs.push({ label: `💎 DEF ${f.dropKatchinTimer.toFixed(1)}s`, col: "#cbd5e1", bg: "rgba(30, 41, 59, 0.90)" });
        }
        if ((f.dropAguaTimer || 0) > 0) {
            activeDropBuffs.push({ label: `💧 VEL ${f.dropAguaTimer.toFixed(1)}s`, col: "#f59e0b", bg: "rgba(69, 26, 3, 0.88)" });
        }

        if (activeDropBuffs.length > 0) {
            const hasCdRow = !alignRight || gameState.selectedMode === "P1_VS_P2";
            const buffY = hasCdRow ? (stateY + 47) : (stateY + 24);
            ctx.font = "800 9.5px 'Segoe UI', sans-serif";
            let cursorX = alignRight ? (x + totalW) : x;
            for (const bf of activeDropBuffs) {
                const pw = ctx.measureText(bf.label).width + 12;
                const px = alignRight ? (cursorX - pw) : cursorX;
                ctx.fillStyle = bf.bg;
                drawRoundedRectPath(px, buffY, pw, 17, 8);
                ctx.fill();
                ctx.strokeStyle = bf.col;
                ctx.lineWidth = 1.2;
                drawRoundedRectPath(px, buffY, pw, 17, 8);
                ctx.stroke();
                ctx.fillStyle = "#f8fafc";
                ctx.textAlign = "left";
                ctx.fillText(bf.label, px + 6, buffY + 11.8);
                cursorX = alignRight ? (px - 5) : (px + pw + 5);
            }
        }

        if (gameState.team2v2 && gameState.team2v2.active && !gameState.team2v2.simultaneous) {
            const hasCdRow = !alignRight || gameState.selectedMode === "P1_VS_P2";
            const hasDrops = activeDropBuffs.length > 0;
            const cardY = stateY + (hasCdRow ? (hasDrops ? 69 : 48) : (hasDrops ? 46 : 25));
            drawPartnerMiniCard(x, cardY, totalW, alignRight ? 2 : 1, alignRight);
        }

        ctx.restore();
    }

    function drawPartnerMiniCard(x, cardY, totalW, teamNum, alignRight) {
        const t2 = gameState.team2v2;
        if (!t2 || !t2.active) return;
        const fighters = teamNum === 2 ? t2.p2Fighters : t2.p1Fighters;
        const activeIdx = teamNum === 2 ? (t2.p2ActiveIdx || 0) : (t2.p1ActiveIdx || 0);
        const partner = Array.isArray(fighters) ? fighters[activeIdx === 0 ? 1 : 0] : null;
        if (!partner) return;

        const cardW = Math.min(246, totalW);
        const cardH = 44;
        const cardX = alignRight ? (x + totalW - cardW) : x;
        const isKO = Boolean(partner.knockedOut || partner.hp <= 0);
        const tagCd = teamNum === 2 ? (t2.p2TagCooldown || 0) : (t2.p1TagCooldown || 0);
        const assistCd = teamNum === 2 ? (t2.p2AssistCooldown || 0) : (t2.p1AssistCooldown || 0);
        const accent = isKO ? "#ef4444" : (teamNum === 2 ? "#f472b6" : "#38bdf8");

        ctx.save();
        ctx.fillStyle = isKO ? "rgba(30, 12, 18, 0.86)" : "rgba(8, 13, 28, 0.84)";
        drawRoundedRectPath(cardX, cardY, cardW, cardH, 10);
        ctx.fill();
        ctx.strokeStyle = isKO ? "rgba(239, 68, 68, 0.72)" : (teamNum === 2 ? "rgba(244, 114, 182, 0.55)" : "rgba(56, 189, 248, 0.55)");
        ctx.lineWidth = 1.4;
        drawRoundedRectPath(cardX, cardY, cardW, cardH, 10);
        ctx.stroke();

        const portW = 32;
        const portH = 36;
        const portX = alignRight ? (cardX + cardW - portW - 5) : (cardX + 5);
        const portY = cardY + 4;
        drawFighterPortrait(portX, portY, portW, portH, partner, alignRight);

        const infoX = alignRight ? (cardX + 8) : (portX + portW + 8);
        const infoW = cardW - portW - 20;

        ctx.font = "900 10px 'Segoe UI', sans-serif";
        ctx.fillStyle = isKO ? "#fca5a5" : "#f8fafc";
        ctx.textAlign = alignRight ? "right" : "left";
        const roleTag = isKO ? "K.O." : "RESERVA";
        ctx.fillText(`${partner.nome} (${roleTag})`, alignRight ? (infoX + infoW) : infoX, cardY + 13);

        // Barra compacta de HP do parceiro
        const barY = cardY + 18;
        const barH = 7;
        const hpRatio = partner.hpMax > 0 ? clamp(partner.hp / partner.hpMax, 0, 1) : 0;
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        drawRoundedRectPath(infoX, barY, infoW, barH, 3.5);
        ctx.fill();
        if (hpRatio > 0.01) {
            const fillW = infoW * hpRatio;
            ctx.fillStyle = hpRatio <= 0.25 ? "#ef4444" : (hpRatio <= 0.55 ? "#eab308" : "#22c55e");
            drawRoundedRectPath(alignRight ? (infoX + infoW - fillW) : infoX, barY, fillW, barH, 3.5);
            ctx.fill();
        }
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 0.8;
        drawRoundedRectPath(infoX, barY, infoW, barH, 3.5);
        ctx.stroke();

        // Status / Cooldown [Q]
        ctx.font = "800 8.8px 'Segoe UI', sans-serif";
        ctx.textAlign = alignRight ? "right" : "left";
        let subText = "";
        if (isKO) {
            subText = "PARCEIRO FORA DE COMBATE (K.O.)";
            ctx.fillStyle = "#f87171";
        } else {
            const tagStr = tagCd > 0.05 ? `TROCA ${tagCd.toFixed(1)}s` : "TROCA OK";
            const astStr = assistCd > 0.05 ? `ASSIST ${assistCd.toFixed(1)}s` : "ASSIST OK";
            const isP1Human = typeof DA.isFighterHumanControlled === "function"
                ? DA.isFighterHumanControlled(gameState.player)
                : (gameState.selectedMode === "TORNEIO"
                    ? !(gameState.tournament && gameState.tournament.subMode === "CPU_VS_CPU")
                    : !(t2.subMode === "CPU_VS_CPU"));
            if (teamNum === 1 && isP1Human) {
                const qLbl = getDynamicKeyLabel("p1", "targetLock", "Q");
                subText = `[${qLbl}] ${tagStr} • SEG. ${astStr}`;
            } else {
                subText = `${tagStr} • ${astStr}`;
            }
            ctx.fillStyle = (tagCd <= 0.05 || assistCd <= 0.05) ? accent : "#94a3b8";
        }
        ctx.fillText(subText, alignRight ? (infoX + infoW) : infoX, cardY + 37);
        ctx.restore();
    }

    function renderActiveAssist() {
        const t2 = gameState.team2v2;
        if (!t2 || !t2.active || !t2.activeAssist || !t2.activeAssist.partner) return;
        const assist = t2.activeAssist;
        const partner = assist.partner;
        const elapsed = Math.max(0, (assist.maxTimer || 0.95) - (assist.timer || 0));
        const remaining = Math.max(0, assist.timer || 0);
        const fadeIn = clamp(elapsed / 0.10, 0, 1);
        const fadeOut = clamp(remaining / 0.14, 0, 1);
        const alpha = Math.min(fadeIn, fadeOut);
        if (alpha <= 0.02) return;

        const isTeam1 = assist.teamNum !== 2;
        const col = isTeam1 ? "#38bdf8" : "#f472b6";
        const bodyScale = (partner.escalaVisual || 1.0) * lerp(0.84, 1.0, alpha);

        renderGroundShadow(partner);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(partner.x, partner.y + (partner.floatOffsetY || 0));

        // Halo de suporte
        const haloR = 54 * bodyScale;
        const grad = ctx.createRadialGradient(0, -4, 10, 0, -4, haloR);
        grad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
        grad.addColorStop(0.55, isTeam1 ? "rgba(56, 189, 248, 0.42)" : "rgba(244, 114, 182, 0.42)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, -4, haloR * 0.9, haloR * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.scale((partner.facing || 1) * bodyScale, bodyScale);
        drawFighterBody(
            partner.raca,
            partner.estado || ESTADOS.PREPARANDO_I,
            0,
            false,
            null,
            ctx,
            {
                silhueta: partner.silhueta || "padrao",
                estiloVisual: partner.estiloVisual || (partner.personagem ? partner.personagem.id : partner.raca.id),
                cabeloLongo: Boolean(partner.cabeloLongo),
                marcaMajin: Boolean(partner.marcaMajin),
                visualCapaBranca: Boolean(partner.visualCapaBranca),
                visualColeteFusao: Boolean(partner.visualColeteFusao),
                visualGiGohan: Boolean(partner.visualGiGohan),
                antenaLonga: Boolean(partner.antenaLonga),
                auraAnulaProjK: Boolean(partner.auraAnulaProjK),
                formaNome: partner.formaNome || "BASE",
                formaIndex: partner.formaIndex || 0,
                wearLevel: getWearLevel(partner)
            }
        );
        ctx.restore();

        // Selo ASSIST acima do parceiro
        ctx.font = "900 10px 'Segoe UI', sans-serif";
        const tagTxt = "ASSIST";
        const tw = ctx.measureText(tagTxt).width + 12;
        ctx.fillStyle = "rgba(6, 11, 24, 0.86)";
        drawRoundedRectPath(-tw * 0.5, -56 * bodyScale, tw, 16, 6);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        drawRoundedRectPath(-tw * 0.5, -56 * bodyScale, tw, 16, 6);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        ctx.fillText(tagTxt, 0, -56 * bodyScale + 11.4);

        ctx.restore();
    }

    function renderBranchMenu(entity) {
        if (!entity || !entity.oMenuOpen || entity.knockedOut || gameState.matchOver) return;
        const charId = entity.personagem ? entity.personagem.id : null;
        const table = DA.TRANSFORMACOES_E_RECURSOS;
        const cfg = (charId && table && table[charId]) ? table[charId] : null;
        if (!cfg || cfg.tipo !== "transformacao_ramificada" || !cfg.ramos) return;

        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const z = gameState.camera.zoom || 1.0;
        const sx = vw * 0.5 + (entity.x - gameState.camera.x) * z;
        const sy = vh * 0.5 + ((entity.y + (entity.floatOffsetY || 0)) - gameState.camera.y) * z;

        const keys = ["j", "k", "u", "l"];
        const pk = getPlayerKeyForFighter(entity);
        const keyBadges = {
            j: getDynamicKeyLabel(pk, "melee", "J"),
            k: getDynamicKeyLabel(pk, "kiBlast", "K"),
            u: getDynamicKeyLabel(pk, "heavy", "U"),
            l: getDynamicKeyLabel(pk, "dash", "L")
        };

        ctx.save();
        ctx.font = "900 10.5px 'Segoe UI', sans-serif";
        let maxBadgeW = 24;
        for (const k of keys) {
            maxBadgeW = Math.max(maxBadgeW, ctx.measureText(`[${keyBadges[k]}]`).width);
        }
        const nameOffsetX = Math.max(48, 18 + maxBadgeW + 6);
        const menuW = Math.max(248, nameOffsetX + 195);
        const rowH = 26;
        const menuH = 30 + keys.length * rowH + 8;
        const mx = clamp(sx - menuW * 0.5, 16, Math.max(16, vw - menuW - 16));
        const my = clamp(sy - (entity.radius || 34) * z - menuH - 22, 92, Math.max(92, vh - menuH - 16));

        ctx.fillStyle = "rgba(6, 11, 24, 0.88)";
        drawRoundedRectPath(mx, my, menuW, menuH, 12);
        ctx.fill();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.82)";
        ctx.lineWidth = 1.8;
        drawRoundedRectPath(mx, my, menuW, menuH, 12);
        ctx.stroke();

        ctx.fillStyle = "#fde047";
        ctx.font = "900 10.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        const headerLabel = charId === "super_buu" ? "ABSORÇÕES (VOO LIVRE)" : "SELETOR DE FORMA (VOO LIVRE)";
        ctx.fillText(headerLabel, mx + menuW * 0.5, my + 18);

        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            const ramo = cfg.ramos[k];
            if (!ramo) continue;
            const ry = my + 27 + i * rowH;
            const isCurrent = entity.formaIndex === ramo.formIndex;
            const cost = ramo.custoKi || 0;
            const canAfford = ramo.isRevert ? entity.formaIndex > 0 : entity.ki >= cost;

            ctx.fillStyle = isCurrent
                ? "rgba(250, 204, 21, 0.24)"
                : (canAfford ? "rgba(30, 41, 59, 0.86)" : "rgba(15, 23, 42, 0.65)");
            drawRoundedRectPath(mx + 8, ry, menuW - 16, rowH - 3, 6);
            ctx.fill();

            ctx.strokeStyle = isCurrent
                ? "#fde047"
                : (canAfford ? "rgba(125, 211, 252, 0.45)" : "rgba(100, 116, 139, 0.28)");
            ctx.lineWidth = 1.1;
            drawRoundedRectPath(mx + 8, ry, menuW - 16, rowH - 3, 6);
            ctx.stroke();

            ctx.fillStyle = canAfford ? "#fde047" : "#64748b";
            ctx.font = "900 10.5px 'Segoe UI', sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(`[${keyBadges[k]}]`, mx + 14, ry + 15);

            ctx.fillStyle = isCurrent ? "#fef08a" : (canAfford ? "#f8fafc" : "#64748b");
            ctx.font = "800 10.5px 'Segoe UI', sans-serif";
            ctx.fillText(ramo.nome, mx + nameOffsetX, ry + 15);

            ctx.textAlign = "right";
            if (isCurrent) {
                ctx.fillStyle = "#fde047";
                ctx.fillText("ATIVA", mx + menuW - 14, ry + 15);
            } else if (ramo.isRevert) {
                ctx.fillStyle = canAfford ? "#4ade80" : "#64748b";
                ctx.fillText(`+${ramo.kiRefund || 15} KI`, mx + menuW - 14, ry + 15);
            } else {
                ctx.fillStyle = canAfford ? "#7dd3fc" : "#ef4444";
                ctx.fillText(`${cost} KI`, mx + menuW - 14, ry + 15);
            }
        }
        ctx.restore();
    }

    function renderFusionMenu(entity) {
        if (!entity || !entity.fusionMenuOpen || entity.knockedOut || gameState.matchOver) return;
        const opts = (Array.isArray(entity.fusionMenuOptions) && entity.fusionMenuOptions.length > 0)
            ? entity.fusionMenuOptions
            : (typeof DA.getAvailableFusions === "function" ? DA.getAvailableFusions(entity) : []);
        if (!Array.isArray(opts) || opts.length === 0) return;

        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const z = gameState.camera.zoom || 1.0;
        const sx = vw * 0.5 + (entity.x - gameState.camera.x) * z;
        const sy = vh * 0.5 + ((entity.y + (entity.floatOffsetY || 0)) - gameState.camera.y) * z;

        const pk = getPlayerKeyForFighter(entity);
        const keyMap = {
            METAMORU: getDynamicKeyLabel(pk, "melee", "J"),
            POTARA: getDynamicKeyLabel(pk, "kiBlast", "K")
        };

        ctx.save();
        ctx.font = "900 10.5px 'Segoe UI', sans-serif";
        let maxTextW = 240;
        for (let i = 0; i < opts.length; i++) {
            const opt = opts[i];
            if (!opt) continue;
            const method = opt.method || (i === 0 ? "METAMORU" : "POTARA");
            const kBadge = keyMap[method] || (i === 0 ? "J" : "K");
            const lineLeft = `[${kBadge}] ${method}`;
            const lineRight = opt.shortLabel ? ` • ${opt.shortLabel}` : "";
            maxTextW = Math.max(maxTextW, ctx.measureText(lineLeft + lineRight).width + 38);
        }

        const menuW = clamp(maxTextW, 268, Math.max(268, vw - 32));
        const rowH = 28;
        const menuH = 30 + opts.length * rowH + 8;
        const mx = clamp(sx - menuW * 0.5, 16, Math.max(16, vw - menuW - 16));
        const my = clamp(sy - (entity.radius || 34) * z - menuH - 22, 92, Math.max(92, vh - menuH - 16));

        ctx.fillStyle = "rgba(6, 11, 24, 0.90)";
        drawRoundedRectPath(mx, my, menuW, menuH, 12);
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
        ctx.lineWidth = 1.8;
        drawRoundedRectPath(mx, my, menuW, menuH, 12);
        ctx.stroke();

        ctx.fillStyle = "#fde047";
        ctx.font = "900 10.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("ESCOLHER FUSÃO (2v2)", mx + menuW * 0.5, my + 18);

        for (let i = 0; i < opts.length; i++) {
            const opt = opts[i];
            if (!opt) continue;
            const ry = my + 27 + i * rowH;
            const method = opt.method || (i === 0 ? "METAMORU" : "POTARA");
            const isMet = method === "METAMORU";
            const kBadge = keyMap[method] || (i === 0 ? "J" : "K");
            const accent = isMet ? "#38bdf8" : "#facc15";

            ctx.fillStyle = isMet ? "rgba(14, 165, 233, 0.18)" : "rgba(234, 179, 8, 0.18)";
            drawRoundedRectPath(mx + 8, ry, menuW - 16, rowH - 3, 7);
            ctx.fill();

            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.2;
            drawRoundedRectPath(mx + 8, ry, menuW - 16, rowH - 3, 7);
            ctx.stroke();

            const tagStr = `[${kBadge}] ${method}`;
            ctx.fillStyle = accent;
            ctx.font = "900 10.5px 'Segoe UI', sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(tagStr, mx + 14, ry + 16);

            if (opt.shortLabel) {
                ctx.fillStyle = "#f8fafc";
                ctx.font = "800 10.5px 'Segoe UI', sans-serif";
                ctx.textAlign = "right";
                ctx.fillText(opt.shortLabel, mx + menuW - 14, ry + 16);
            }
        }
        ctx.restore();
    }

    function wrapDialogueText(text, maxWidth) {
        const words = String(text || "").split(/\s+/).filter(Boolean);
        if (!words.length) return [""];
        const lines = [];
        let cur = words[0];
        for (let i = 1; i < words.length; i++) {
            const cand = `${cur} ${words[i]}`;
            if (ctx.measureText(cand).width <= maxWidth) {
                cur = cand;
            } else {
                lines.push(cur);
                cur = words[i];
            }
        }
        lines.push(cur);
        return lines;
    }

    function renderStoryDialogueOverlay() {
        const st = gameState.story;
        if (!st || !st.active || !st.dialogueActive) return;
        const ep = typeof DA.getStoryEpisode === "function"
            ? DA.getStoryEpisode(st.sagaId, st.episodeIndex)
            : null;
        if (!ep || !Array.isArray(ep.dialogos) || !ep.dialogos.length) return;

        const idx = clamp(st.dialogueIndex || 0, 0, ep.dialogos.length - 1);
        const line = ep.dialogos[idx];
        if (!line) return;

        const isP2 = line.lado === "p2";
        const isAlly = line.lado === "ally";
        const activeListDlg = typeof DA.getActiveFighters === "function" ? DA.getActiveFighters() : [];
        const speaker = isP2
            ? gameState.enemy
            : (isAlly ? (activeListDlg.find((f) => f && f.team === "A" && f.slotId === "A2") || gameState.player) : gameState.player);
        if (!speaker) return;

        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const boxW = Math.min(920, vw - 44);
        const boxH = 156;
        const boxX = (vw - boxW) * 0.5;
        const boxY = vh - boxH - 26;

        const portW = 114;
        const portH = 126;
        const portX = isP2 ? (boxX + boxW - portW - 16) : (boxX + 16);
        const portY = boxY + (boxH - portH) * 0.5;
        const textX = isP2 ? (boxX + 24) : (portX + portW + 22);
        const textW = Math.max(180, boxW - portW - 62);
        const accent = isP2 ? "#f472b6" : (isAlly ? "#4ade80" : "#38bdf8");

        ctx.save();
        ctx.fillStyle = "rgba(4, 9, 20, 0.34)";
        ctx.fillRect(0, 0, vw, vh);

        // Caixa principal
        ctx.fillStyle = "rgba(6, 11, 24, 0.94)";
        drawRoundedRectPath(boxX, boxY, boxW, boxH, 16);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        drawRoundedRectPath(boxX, boxY, boxW, boxH, 16);
        ctx.stroke();

        // Moldura e retrato ampliado do falante
        ctx.save();
        drawRoundedRectPath(portX, portY, portW, portH, 12);
        const pGrad = ctx.createLinearGradient(portX, portY, portX + portW, portY + portH);
        pGrad.addColorStop(0, "rgba(15, 23, 42, 0.96)");
        pGrad.addColorStop(0.6, (speaker.raca && speaker.raca.corAura) || accent);
        pGrad.addColorStop(1, "rgba(6, 11, 24, 0.96)");
        ctx.fillStyle = pGrad;
        ctx.fill();
        ctx.clip();

        ctx.translate(portX + portW * 0.5, portY + portH + 14);
        const bustScale = 2.25;
        const bustFacing = isP2 ? -1 : 1;
        ctx.scale(bustFacing * bustScale, bustScale);
        drawFighterBody(
            speaker.raca,
            ESTADOS.LIVRE,
            0,
            false,
            null,
            ctx,
            {
                silhueta: speaker.silhueta || "padrao",
                estiloVisual: speaker.estiloVisual || (speaker.personagem ? speaker.personagem.id : speaker.raca.id),
                cabeloLongo: Boolean(speaker.cabeloLongo),
                bastaoMagicoAtivo: false,
                marcaMajin: Boolean(speaker.marcaMajin),
                formaNome: speaker.formaNome || "BASE",
                wearLevel: 0
            }
        );
        ctx.restore();

        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        drawRoundedRectPath(portX, portY, portW, portH, 12);
        ctx.stroke();

        // Cabeçalho do episódio
        ctx.fillStyle = "#fde047";
        ctx.font = "900 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`EPISÓDIO ${ep.numero || (st.episodeIndex + 1)} • ${String(ep.titulo || "").toUpperCase()}`, textX, boxY + 24);

        ctx.fillStyle = "#94a3b8";
        ctx.textAlign = "right";
        ctx.fillText(`${idx + 1} / ${ep.dialogos.length}`, isP2 ? (portX - 20) : (boxX + boxW - 22), boxY + 24);

        // Nome do falante
        ctx.fillStyle = accent;
        ctx.font = "900 18px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(speaker.nome, textX, boxY + 49);

        // Texto da fala com quebra automática
        ctx.fillStyle = "#f8fafc";
        ctx.font = "600 15px 'Segoe UI', sans-serif";
        const wrapped = wrapDialogueText(line.fala, textW);
        for (let i = 0; i < Math.min(3, wrapped.length); i++) {
            ctx.fillText(wrapped[i], textX, boxY + 76 + i * 21);
        }

        // Dica inferior
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "700 11.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("[Enter / Espaço / Clique] Continuar • [Esc] Pular", isP2 ? (portX - 20) : (boxX + boxW - 22), boxY + boxH - 14);

        ctx.restore();
    }

    function renderCountdownOverlay(vw, vh) {
        const cd = gameState.countdown;
        if (!cd || gameState.paused || gameState.matchOver) return;
        const isStoryDialogue = Boolean(gameState.story && gameState.story.active && gameState.story.dialogueActive);
        if (isStoryDialogue) return;

        if (cd.active) {
            const sec = clamp(Math.ceil(cd.timer || 0), 1, 3);
            const frac = (cd.timer || 0) - Math.floor(cd.timer || 0);
            const popPhase = frac === 0 ? 1 : frac;
            const popScale = 1 + Math.pow(popPhase, 2) * 0.35;

            ctx.save();
            ctx.translate(vw * 0.5, vh * 0.43);
            ctx.save();
            ctx.scale(popScale, popScale);
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.font = "italic 900 108px 'Segoe UI', sans-serif";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 12;
            ctx.lineJoin = "round";
            const label = String(sec);
            ctx.strokeText(label, 0, 0);

            const grad = ctx.createLinearGradient(0, -54, 0, 54);
            grad.addColorStop(0, "#fef9c3");
            grad.addColorStop(0.5, "#fde047");
            grad.addColorStop(1, "#f97316");
            ctx.fillStyle = grad;
            ctx.fillText(label, 0, 0);
            ctx.restore();

            ctx.font = "800 13px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "rgba(6, 11, 24, 0.72)";
            drawRoundedRectPath(-92, 68, 184, 24, 12);
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
            ctx.lineWidth = 1.2;
            drawRoundedRectPath(-92, 68, 184, 24, 12);
            ctx.stroke();
            ctx.fillStyle = "#e2e8f0";
            ctx.fillText("[Enter / Espaço] Pular", 0, 84);
            ctx.restore();
            return;
        }

        if ((cd.goBannerTimer || 0) > 0) {
            const alpha = clamp(cd.goBannerTimer / 0.85, 0, 1);
            const scale = lerp(1.22, 1.0, 1 - alpha);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(vw * 0.5, vh * 0.43);
            ctx.scale(scale, scale);
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.font = "italic 900 84px 'Segoe UI', sans-serif";
            ctx.strokeStyle = ANIME_INK;
            ctx.lineWidth = 11;
            ctx.lineJoin = "round";
            ctx.strokeText("LUTAR!", 0, 0);

            const grad = ctx.createLinearGradient(0, -42, 0, 42);
            grad.addColorStop(0, "#ffffff");
            grad.addColorStop(0.45, "#fde047");
            grad.addColorStop(1, "#ef4444");
            ctx.fillStyle = grad;
            ctx.fillText("LUTAR!", 0, 0);
            ctx.restore();
        }
    }

    function renderSkipSceneHint(vw, vh) {
        if (gameState.paused) return;
        const isKoSlowMo = Boolean(gameState.matchOver && !gameState.koMenuReady);
        const isShenlongSeq = Boolean(gameState.dragonBallMode && gameState.shenlongSequence && gameState.shenlongSequence.active);
        if (!isKoSlowMo && !isShenlongSeq) return;

        ctx.save();
        const boxW = 200;
        const boxH = 26;
        const bx = vw * 0.5 - boxW * 0.5;
        const by = vh - 46;
        ctx.fillStyle = "rgba(6, 11, 24, 0.78)";
        drawRoundedRectPath(bx, by, boxW, boxH, 13);
        ctx.fill();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.60)";
        ctx.lineWidth = 1.2;
        drawRoundedRectPath(bx, by, boxW, boxH, 13);
        ctx.stroke();

        ctx.fillStyle = "#f8fafc";
        ctx.font = "800 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[Esc / Enter] Pular Cena", vw * 0.5, by + 17);
        ctx.restore();
    }

    const HITBOX_LEGEND_ITEMS = [
        { color: "#22c55e", label: "Hurtbox" },
        { color: "#ef4444", label: "Hitbox" },
        { color: "#facc15", label: "Grab [U]" },
        { color: "#a855f7", label: "Colossus Back" }
    ];

    function isHitboxDebugEnabled() {
        const root = typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : null);
        const daObj = (root && root.DA) || DA;
        return Boolean(daObj && daObj.debugOverlay && daObj.debugOverlay.hitboxes === true);
    }

    function renderDebugHitboxesWorld(fighters) {
        if (!isHitboxDebugEnabled()) return;
        const steps = COMBO_STEPS || DA.COMBO_STEPS;
        const baseGrab = (CONFIG && CONFIG.grabRangeBase !== undefined)
            ? CONFIG.grabRangeBase
            : ((CONFIG && CONFIG.HEAVY_U && CONFIG.HEAVY_U.GRAB_RANGE) || 108);
        const baseSpinR = (CONFIG && CONFIG.HEAVY_U && CONFIG.HEAVY_U.SPIN_HIT_RADIUS) || 74;

        ctx.save();
        if (Array.isArray(fighters)) {
            for (let i = 0; i < fighters.length; i++) {
                const f = fighters[i];
                if (!f || f.knockedOut || f.estado === ESTADOS.KO) continue;
                const fy = f.y + (f.floatOffsetY || 0);
                const hurtR = (Number.isFinite(f.radius) && f.radius > 0)
                    ? f.radius
                    : (34 * (f.escalaFisica || 1));

                // 3) Grab Radius [U] (amarelo tracejado)
                const cfgU = typeof DA.getPesadoUConfig === "function" ? DA.getPesadoUConfig(f) : null;
                const estilo = (f.raca && f.raca.estiloRacial) || {};
                const allowRaceGrab = !(cfgU && cfgU.rangedGrab === false);
                const raceGrabMult = allowRaceGrab
                    ? ((estilo.alcanceAgarraoMult || (f.raca && f.raca.id === "namekuseijin" ? 1.35 : 1.0)) * (estilo.ondaEspiritualU ? 1.15 : 1.0))
                    : 1.0;
                const uReachMult = (cfgU && cfgU.grabReachMult) ? cfgU.grabReachMult : 1.0;
                const grabScale = Math.max(f.escalaFisica || 1.0, f.formaAlcanceMult || 1.0);
                const grabR = baseGrab * grabScale * Math.max(raceGrabMult, uReachMult);

                ctx.fillStyle = "rgba(250, 204, 21, 0.16)";
                ctx.strokeStyle = "#facc15";
                ctx.lineWidth = 1.8;
                ctx.setLineDash([7, 5]);
                ctx.beginPath();
                ctx.arc(f.x, fy, grabR, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.setLineDash([]);

                // 1) Fighter Hurtbox (verde translúcido)
                ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
                ctx.strokeStyle = "#22c55e";
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.arc(f.x, fy, hurtR, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(f.x - 6, fy);
                ctx.lineTo(f.x + 6, fy);
                ctx.moveTo(f.x, fy - 6);
                ctx.lineTo(f.x, fy + 6);
                ctx.stroke();

                // 4) Colossus / Oozaru Back-Cut Vulnerable Zone (roxo translúcido)
                if (f.colosso || f.silhueta === "oozaru" || f.pontoFracoCortanteCostas) {
                    const dir = f.facing || 1;
                    const backX = f.x - dir * (hurtR * 0.65 + 12);
                    const backR = hurtR * 0.62;
                    ctx.fillStyle = "rgba(168, 85, 247, 0.32)";
                    ctx.strokeStyle = "#a855f7";
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.ellipse(backX, fy, backR, hurtR * 0.88, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }

                // 2a) Hitbox de Combo [J]
                if (f.estado === ESTADOS.ATACANDO_J && Array.isArray(steps)) {
                    const stepData = steps[(f.comboPasso || 1) - 1];
                    if (stepData) {
                        const physScale = f.escalaFisica || 1.0;
                        const bastaoReach = (f.recursoOBuffTimer > 0 && f.recursoOAlcanceMult) ? f.recursoOAlcanceMult : 1.0;
                        const reachMult = (f.colosso ? 1.35 : (f.formaAlcanceMult || 1.0)) * bastaoReach;
                        const dirX = f.attackDirX !== undefined ? f.attackDirX : (f.facing || 1);
                        const dirY = f.attackDirY || 0;
                        const hitX = f.x + dirX * (stepData.alcance * reachMult * 0.58);
                        const hitY = fy + dirY * (stepData.alcance * reachMult * 0.58);
                        const hitR = stepData.raioHit * physScale * bastaoReach;
                        const inWindow = typeof f.attackElapsed === "number"
                            ? (f.attackElapsed >= stepData.janelaHitInicio * 0.5 && f.attackElapsed <= stepData.janelaHitFim * 1.35)
                            : true;
                        ctx.fillStyle = inWindow ? "rgba(239, 68, 68, 0.35)" : "rgba(239, 68, 68, 0.14)";
                        ctx.strokeStyle = "#ef4444";
                        ctx.lineWidth = 2.2;
                        if (!inWindow) ctx.setLineDash([4, 4]);
                        ctx.beginPath();
                        ctx.arc(hitX, hitY, hitR, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                }

                // 2b) Hitbox de Giro Pesado [U]
                if (f.estado === ESTADOS.ATACANDO_U_GIRO) {
                    const spinR = baseSpinR * Math.max(f.escalaFisica || 1.0, f.formaAlcanceMult || 1.0);
                    ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
                    ctx.strokeStyle = "#ef4444";
                    ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.arc(f.x, fy, spinR, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }

                // 2c) Hitbox do Braço Elástico [K]
                if (f.elasticArm && f.elasticArm.length > 2) {
                    const arm = f.elasticArm;
                    ctx.save();
                    ctx.strokeStyle = "rgba(239, 68, 68, 0.30)";
                    ctx.lineWidth = 44;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(arm.originX, arm.originY);
                    ctx.lineTo(arm.tipX, arm.tipY);
                    ctx.stroke();

                    ctx.strokeStyle = "#ef4444";
                    ctx.lineWidth = 2.0;
                    ctx.beginPath();
                    ctx.arc(arm.tipX, arm.tipY, 22, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }
            }
        }

        // 2d) Hitboxes de Feixes [I]
        if (Array.isArray(gameState.beams)) {
            for (let i = 0; i < gameState.beams.length; i++) {
                const bm = gameState.beams[i];
                if (!bm) continue;
                const hw = bm.halfWidth || 24;
                const ex = bm.endX !== undefined ? bm.endX : (bm.x + Math.cos(bm.angle || 0) * (bm.currentLength || 0));
                const ey = bm.endY !== undefined ? bm.endY : (bm.y + Math.sin(bm.angle || 0) * (bm.currentLength || 0));
                ctx.save();
                ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
                ctx.lineWidth = hw * 2;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(bm.x, bm.y);
                ctx.lineTo(ex, ey);
                ctx.stroke();

                ctx.strokeStyle = "#ef4444";
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(bm.x, bm.y);
                ctx.lineTo(ex, ey);
                ctx.stroke();
                ctx.restore();
            }
        }

        // 2e) Hitboxes de Projéteis [K] / [I]
        if (Array.isArray(gameState.projectiles)) {
            ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
            ctx.strokeStyle = "#ef4444";
            ctx.lineWidth = 2.0;
            for (let i = 0; i < gameState.projectiles.length; i++) {
                const pr = gameState.projectiles[i];
                if (!pr) continue;
                ctx.beginPath();
                ctx.arc(pr.x, pr.y, pr.radius || 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }

        // 2f) Hitboxes de Explosões de Área
        if (Array.isArray(gameState.areaExplosions)) {
            ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
            ctx.strokeStyle = "#ef4444";
            ctx.lineWidth = 2.2;
            for (let i = 0; i < gameState.areaExplosions.length; i++) {
                const ae = gameState.areaExplosions[i];
                if (!ae) continue;
                ctx.beginPath();
                ctx.arc(ae.x, ae.y, Math.max(8, ae.radius || 30), 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    function renderDebugHitboxLegend(vw, vh) {
        if (!isHitboxDebugEnabled()) return;
        const boxW = 392;
        const boxH = 26;
        const bx = 14;
        const by = Math.max(12, vh - boxH - 12);

        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
        drawRoundedRectOn(ctx, bx, by, boxW, boxH, 7);
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.6)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        let curX = bx + 10;
        const cy = by + boxH * 0.5;
        for (let i = 0; i < HITBOX_LEGEND_ITEMS.length; i++) {
            const item = HITBOX_LEGEND_ITEMS[i];
            ctx.fillStyle = item.color;
            ctx.fillRect(curX, cy - 5, 10, 10);
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 1;
            ctx.strokeRect(curX, cy - 5, 10, 10);
            curX += 14;
            ctx.fillStyle = "#f8fafc";
            ctx.fillText(item.label, curX, cy + 0.5);
            curX += ctx.measureText(item.label).width + 14;
        }
        ctx.restore();
    }

    function render() {
        if (gameState.screen === "MENU" || gameState.screen === "HISTORIA") {
            renderTenkaichiMenuBg();
            return;
        }
        if (gameState.screen === "SELECAO") {
            if (gameState.arenaId === "tenkaichi") {
                renderTenkaichiMenuBg();
            } else {
                renderBackground();
            }
            return;
        }

        renderBackground();

        const vw = gameState.viewport.width;
        const vh = gameState.viewport.height;
        const z = gameState.camera.zoom;

        ctx.save();
        ctx.translate(vw * 0.5 + gameState.camera.shakeX, vh * 0.5 + gameState.camera.shakeY);
        ctx.scale(z, z);
        ctx.translate(-gameState.camera.x, -gameState.camera.y);

        const fighters = typeof DA.getActiveFighters === "function"
            ? DA.getActiveFighters()
            : [gameState.enemy, gameState.player].filter(Boolean);

        renderArenaGround();
        for (const f of fighters) renderGroundShadow(f);
        renderArenaDrops();
        renderDbContainers();
        renderDragonBalls();
        renderDbScatterArcs();
        renderZanzokenClones();
        renderEffects();
        for (const f of fighters) renderNamekGrabArm(f);
        renderActiveAssist();
        // Desenha lutadores em K.O. atrás dos lutadores vivos
        for (const f of fighters) {
            if (f && (f.knockedOut || f.estado === ESTADOS.KO)) renderFighter(f);
        }
        for (const f of fighters) {
            if (f && !f.knockedOut && f.estado !== ESTADOS.KO) renderFighter(f);
        }
        for (const f of fighters) renderElasticArm(f);
        renderMultiFighterWorldMarkers(fighters);
        renderBeams();
        renderBeamClashWorld();
        renderPowerClashWorld();        renderProjectiles();
        renderAreaExplosions();
        renderFusionSequences();
        renderShenlongWorldSequence();

        // Efeitos especiais v14.0 (Pulso Temporal Guldo, Raio Troca de Corpos Ginyu, Raio Transmutação Evil Buu)
        if (gameState.timeFreezePulse && gameState.timeFreezePulse.life > 0) {
            const tp = gameState.timeFreezePulse;
            const prog = 1 - clamp(tp.life / tp.maxLife, 0, 1);
            const r = lerp(24, tp.maxR || 460, prog);
            ctx.save();
            ctx.globalAlpha = clamp(tp.life / tp.maxLife, 0, 1) * 0.78;
            ctx.strokeStyle = "#22d3ee";
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, r * 0.82, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        if (gameState.bodyChangeBeam && gameState.bodyChangeBeam.life > 0) {
            const bc = gameState.bodyChangeBeam;
            const alpha = clamp(bc.life / bc.maxLife, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.lineCap = "round";
            ctx.strokeStyle = "#a855f7";
            ctx.lineWidth = 22 * alpha + 6;
            ctx.beginPath();
            ctx.moveTo(bc.x1, bc.y1);
            ctx.lineTo(bc.x2, bc.y2);
            ctx.stroke();
            ctx.strokeStyle = "#f5d0fe";
            ctx.lineWidth = 9 * alpha + 2;
            ctx.stroke();
            ctx.restore();
        }
        if (gameState.transmuteBeam && gameState.transmuteBeam.life > 0) {
            const tb = gameState.transmuteBeam;
            const alpha = clamp(tb.life / tb.maxLife, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.lineCap = "round";
            ctx.strokeStyle = "#ec4899";
            ctx.lineWidth = 10 * alpha + 3;
            ctx.beginPath();
            ctx.moveTo(tb.x1, tb.y1);
            ctx.lineTo(tb.x2, tb.y2);
            ctx.stroke();
            ctx.strokeStyle = "#fbcfe8";
            ctx.lineWidth = 4 * alpha + 1;
            ctx.stroke();
            ctx.restore();
        }
        if (gameState.iceFreezeBeam && gameState.iceFreezeBeam.life > 0) {
            const ib = gameState.iceFreezeBeam;
            const alpha = clamp(ib.life / ib.maxLife, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.lineCap = "round";
            ctx.strokeStyle = "#0ea5e9";
            ctx.lineWidth = 16 * alpha + 4;
            ctx.beginPath();
            ctx.moveTo(ib.x1, ib.y1);
            ctx.lineTo(ib.x2, ib.y2);
            ctx.stroke();
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = 6 * alpha + 1;
            ctx.stroke();
            ctx.restore();
        }

        renderDebugHitboxesWorld(fighters);

        ctx.restore();

        if ((gameState.timeFreezeOverlayTimer || 0) > 0) {
            ctx.save();
            const tfAlpha = clamp(gameState.timeFreezeOverlayTimer / 1.35, 0, 1) * 0.24;
            ctx.fillStyle = `rgba(148, 163, 184, ${tfAlpha})`;
            ctx.fillRect(0, 0, vw, vh);
            ctx.strokeStyle = `rgba(34, 211, 238, ${tfAlpha * 1.8})`;
            ctx.lineWidth = 10;
            ctx.strokeRect(0, 0, vw, vh);
            ctx.restore();
        }

        renderShenlongAtmosphereOverlay(vw, vh);
        renderOffscreenDropIndicator();
        renderOffscreenDragonBallIndicators();
        renderOffscreenEnemyIndicator();
        for (const f of fighters) {
            renderBranchMenu(f);
            renderFusionMenu(f);
        }
        renderHUD();
        renderCountdownOverlay(vw, vh);
        renderSkipSceneHint(vw, vh);
        renderStoryDialogueOverlay();
        renderOnlineDisconnectOverlay(vw, vh);
        renderDebugHitboxLegend(vw, vh);
    }

    function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        gameState.viewport.width = vw;
        gameState.viewport.height = vh;
        gameState.viewport.dpr = dpr;

        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const customSpriteRoot = typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : null);
    if (customSpriteRoot && !customSpriteRoot.DA_CUSTOM_SPRITES) {
        customSpriteRoot.DA_CUSTOM_SPRITES = {};
    }

    Object.assign(DA, {
        renderTenkaichiMenuBg,
        renderFighterPreview,
        generateFighterAvatarDataURL,
        getActiveStorySceneId,
        renderStorySceneBackdrop,
        renderStorySceneGround,
        renderBackground,
        renderArenaGround,
        renderGroundShadow,
        getFighterExpression,
        computeFighterLeanAngle,
        tryRenderCustomSprite,
        drawFighterBody,
        renderElasticArm,
        renderDynamicHexShield,
        renderFighter,
        renderBranchMenu,
        renderFusionMenu,
        renderFusionSequences,
        renderBeamClashWorld,
        renderBeamClashHUD,
        renderBeams,
        renderProjectiles,
        renderAreaExplosions,
        renderEffects,
        renderArenaDrops,
        renderDbContainers,
        renderDragonBalls,
        renderDbScatterArcs,
        renderOffscreenDropIndicator,
        renderOffscreenDragonBallIndicators,
        renderOffscreenEnemyIndicator,
        renderComboHUD,
        renderBanners,
        renderMatchTimerHUD,
        renderOnlineStatusHUD,
        renderOnlineDisconnectOverlay,
        renderDragonRadar,
        renderDragonRadarHUD,
        renderHUD,
        drawCooldownPill,
        drawFighterHUD,
        isHitboxDebugEnabled,
        renderDebugHitboxesWorld,
        renderDebugHitboxLegend,
        render,
        resizeCanvas
    });
})();