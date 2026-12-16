(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});

    const STORAGE_AUDIO_V1_KEY = "da_audio_v1";
    const STORAGE_VOL_KEY = "da_audio_volume";
    const STORAGE_MUTE_KEY = "da_audio_muted";
    const STORAGE_CUSTOM_AUDIO_KEY = "da_custom_audio_map";
    const DEFAULT_BGM_VOLUME = 0.45;
    const DEFAULT_VOICE_VOLUME = 0.85;
    const DEFAULT_SFX_VOLUME = 0.80;
    const DEFAULT_VOLUME = DEFAULT_SFX_VOLUME;
    const DEFAULT_COOLDOWN_MS = 45;
    const MAX_CUSTOM_POOL_SIZE = 6;
    const BGM_CROSSFADE_SEC = 0.60;
    const BGM_DUCK_FACTOR = 0.65;
    const ANNOUNCER_GLOBAL_COOLDOWN_MS = 320;
    const ANNOUNCER_KEY_COOLDOWN_MS = 750;

    const COOLDOWN_MS_BY_TYPE = {
        vanish: 55,
        zanzoken: 55,
        melee: 40,
        melee_hit: 40,
        chicote_cauda: 55,
        ki_blast: 40,
        elastic: 55,
        heavy_u: 60,
        heavy_signature: 60,
        beam_charge: 60,
        beam_fire: 60,
        cortante: 55,
        ultimate_launch: 60,
        area_explosion: 60,
        block: 40,
        parry: 55,
        deflect: 45,
        absorcao_androide: 55,
        guard_break: 60,
        transform: 60,
        oozaru_roar: 220,
        branch_select: 45,
        resource_o: 60,
        taiyoken: 60,
        petrificar: 60,
        blocos_janemba: 60,
        hakai: 65,
        cura_kai: 65,
        instinto_anjo: 60,
        ultra_instinct: 65,
        jiren_power: 75,
        dreno_tsufurujin: 60,
        ocarina_barrier: 65,
        metal_repair: 65,
        android_merge: 75,
        air_recovery: 55,
        ground_slam: 60,
        tag_switch: 60,
        partner_assist: 60,
        fusion_start: 150,
        fusion_flash: 150,
        fusion_split: 150,
        ko: 60,
        time_over: 60,
        ki_full: 180,
        drop_spawn: 80,
        drop_pickup: 60,
        drop_destroy: 60,
        esfera_spawn: 80,
        esfera_pickup: 60,
        esfera_drop: 80,
        esfera_rebate: 110,
        shenlong_summon: 500,
        crate_break: 65,
        crate_empty: 65,
        radar_ping: 240,
        wish_select: 120,
        balls_scatter: 260,
        jetpack_thrust: 110,
        sword_slash: 55,
        telekinesis_freeze: 85,
        ginyu_pose: 100,
        body_change: 180,
        time_freeze: 150,
        energy_absorb: 80,
        ssj4_roar: 420,
        ice_freeze: 220,
        negative_energy: 260,
        countdown_tick: 80,
        countdown_go: 120,
        ui_move: 35,
        ui_confirm: 45
    };

    let audioCtx = null;
    let compressorNode = null;
    let masterGainNode = null;
    let noiseBuffer = null;

    let bgmVolume = DEFAULT_BGM_VOLUME;
    let voiceVolume = DEFAULT_VOICE_VOLUME;
    let sfxVolume = DEFAULT_SFX_VOLUME;
    let masterVolume = DEFAULT_SFX_VOLUME;
    let narratorEnabled = true;
    let bgmProceduralFallback = false;
    let externalAudioEnabled = false;
    let muted = false;
    let initialized = false;
    let unlockListenersBound = false;
    let userGestureUnlocked = false;

    const lastPlayedAt = Object.create(null);
    const customAudioRegistry = Object.create(null);
    const customAudioCache = Object.create(null);
    const managedObjectUrls = new Set();
    const failedAudioUrls = new Set();

    // Motor BGM & Ducking (v16.4)
    let currentBgmKey = null;
    let pendingBgmTrackKey = null;
    let activeBgmDeck = null; // { key, src, el, targetVol, fadeTimer }
    let bgmFadeOutTimers = [];
    let bgmProceduralNodes = null; // { oscA, oscB, filter, gain, pulseTimer }
    let bgmDuckFactor = 1.0;
    let bgmStatusInfo = { state: "idle", trackKey: null, src: null };

    // Motor de Vozes: Locutor & Narrador (v16.4)
    let activeVoiceEl = null;
    let activeVoiceKind = null; // "announcer" | "narrator"
    let activeVoiceKey = null;
    let lastAnnouncerGlobalAt = 0;
    const lastAnnouncerByKey = Object.create(null);

    // Loops contínuos (Ki Charge & Beam Clash)
    let kiLoopNodes = null;
    let clashLoopNodes = null;
    let prevKiFullP1 = false;
    let prevKiFullP2 = false;

    function clampNum(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function loadSettings() {
        try {
            let loadedV1 = false;
            const rawV1 = window.localStorage.getItem(STORAGE_AUDIO_V1_KEY);
            if (rawV1) {
                const parsed = JSON.parse(rawV1);
                if (parsed && typeof parsed === "object") {
                    if (typeof parsed.muted === "boolean") muted = parsed.muted;
                    if (Number.isFinite(Number(parsed.bgmVol))) bgmVolume = clampNum(Number(parsed.bgmVol), 0, 1);
                    if (Number.isFinite(Number(parsed.voiceVol))) voiceVolume = clampNum(Number(parsed.voiceVol), 0, 1);
                    if (Number.isFinite(Number(parsed.sfxVol))) sfxVolume = clampNum(Number(parsed.sfxVol), 0, 1);
                    if (typeof parsed.narratorEnabled === "boolean") narratorEnabled = parsed.narratorEnabled;
                    if (typeof parsed.bgmProceduralFallback === "boolean") bgmProceduralFallback = parsed.bgmProceduralFallback;
                    if (typeof parsed.externalAudioEnabled === "boolean") externalAudioEnabled = parsed.externalAudioEnabled;
                    masterVolume = sfxVolume;
                    loadedV1 = true;
                }
            }
            if (!loadedV1) {
                const rawVol = window.localStorage.getItem(STORAGE_VOL_KEY);
                if (rawVol !== null) {
                    const parsed = Number(rawVol);
                    if (Number.isFinite(parsed)) {
                        sfxVolume = clampNum(parsed, 0, 1);
                        masterVolume = sfxVolume;
                    }
                }
                const rawMute = window.localStorage.getItem(STORAGE_MUTE_KEY);
                if (rawMute !== null) {
                    muted = rawMute === "true" || rawMute === "1";
                }
            }
            const rawCustom = window.localStorage.getItem(STORAGE_CUSTOM_AUDIO_KEY);
            if (rawCustom) {
                const parsedMap = JSON.parse(rawCustom);
                if (parsedMap && typeof parsedMap === "object") {
                    for (const key of Object.keys(parsedMap)) {
                        const val = parsedMap[key];
                        if (typeof val === "string" && val.trim() && !val.startsWith("blob:")) {
                            customAudioRegistry[key] = val.trim();
                        }
                    }
                }
            }
        } catch (err) {
            // Ignora indisponibilidade de localStorage (ex: file:// restrito)
        }
    }

    function saveSettings() {
        try {
            const payload = {
                muted: Boolean(muted),
                bgmVol: clampNum(bgmVolume, 0, 1),
                voiceVol: clampNum(voiceVolume, 0, 1),
                sfxVol: clampNum(sfxVolume, 0, 1),
                narratorEnabled: Boolean(narratorEnabled),
                bgmProceduralFallback: Boolean(bgmProceduralFallback),
                externalAudioEnabled: Boolean(externalAudioEnabled)
            };
            window.localStorage.setItem(STORAGE_AUDIO_V1_KEY, JSON.stringify(payload));
            window.localStorage.setItem(STORAGE_VOL_KEY, String(sfxVolume));
            window.localStorage.setItem(STORAGE_MUTE_KEY, muted ? "true" : "false");
        } catch (err) {
            // Ignora erro de persistência
        }
    }

    function saveCustomAudioSettings() {
        try {
            const persistable = Object.create(null);
            for (const key of Object.keys(customAudioRegistry)) {
                const src = customAudioRegistry[key];
                if (typeof src === "string" && src.trim() && !src.startsWith("blob:")) {
                    persistable[key] = src.trim();
                }
            }
            window.localStorage.setItem(STORAGE_CUSTOM_AUDIO_KEY, JSON.stringify(persistable));
        } catch (err) {
            // Ignora erro de persistência
        }
    }

    function applyMasterGain() {
        masterVolume = sfxVolume;
        syncCustomAudioVolumes();
        if (!audioCtx || !masterGainNode) return;
        const target = muted ? 0 : sfxVolume;
        try {
            const now = audioCtx.currentTime;
            masterGainNode.gain.cancelScheduledValues(now);
            masterGainNode.gain.setTargetAtTime(target, now, 0.015);
        } catch (err) {
            try {
                masterGainNode.gain.value = target;
            } catch (innerErr) {
                // Ignora erro de gain em AudioContext fechado/mockado
            }
        }
    }

    function getEffectiveBgmVolume() {
        if (muted) return 0;
        return clampNum(bgmVolume * bgmDuckFactor, 0, 1);
    }

    function applyBgmGain() {
        const target = getEffectiveBgmVolume();
        if (activeBgmDeck && activeBgmDeck.el) {
            try {
                activeBgmDeck.targetVol = target;
                if (!activeBgmDeck.fadeTimer) {
                    activeBgmDeck.el.volume = target;
                }
                activeBgmDeck.el.muted = muted;
            } catch (err) {
                // Ignora propriedade bloqueada
            }
        }
        if (bgmProceduralNodes && bgmProceduralNodes.gain && audioCtx) {
            const procTarget = muted ? 0 : clampNum(bgmVolume * bgmDuckFactor * 0.11, 0, 0.25);
            try {
                const now = audioCtx.currentTime;
                bgmProceduralNodes.gain.gain.cancelScheduledValues(now);
                bgmProceduralNodes.gain.gain.setTargetAtTime(procTarget, now, 0.06);
            } catch (err) {
                try {
                    bgmProceduralNodes.gain.gain.value = procTarget;
                } catch (innerErr) {
                    // Ignora erro de gain
                }
            }
        }
    }

    function applyVoiceGain() {
        if (!activeVoiceEl) return;
        try {
            activeVoiceEl.volume = muted ? 0 : clampNum(voiceVolume, 0, 1);
            activeVoiceEl.muted = muted;
        } catch (err) {
            // Ignora propriedade bloqueada
        }
    }

    function syncCustomAudioVolumes() {
        try {
            const vol = muted ? 0 : clampNum(masterVolume, 0, 1);
            for (const src of Object.keys(customAudioCache)) {
                const entry = customAudioCache[src];
                if (!entry || !Array.isArray(entry.pool)) continue;
                for (const el of entry.pool) {
                    try {
                        el.volume = vol;
                        el.muted = muted;
                    } catch (err) {
                        // Ignora erro de propriedade em elemento bloqueado
                    }
                }
            }
        } catch (err) {
            // Ignora erro ao sincronizar volumes customizados
        }
    }

    function createNoiseBuffer(ctx) {
        const length = Math.floor(ctx.sampleRate * 1.5);
        const buf = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buf;
    }

    function ensureAudioGraph() {
        if (audioCtx) return audioCtx;
        const AudioCtor = (typeof window !== "undefined")
            ? (window.AudioContext || window.webkitAudioContext)
            : null;
        if (!AudioCtor) return null;

        try {
            audioCtx = new AudioCtor();

            compressorNode = audioCtx.createDynamicsCompressor();
            compressorNode.threshold.value = -16;
            compressorNode.knee.value = 18;
            compressorNode.ratio.value = 8;
            compressorNode.attack.value = 0.003;
            compressorNode.release.value = 0.16;

            masterGainNode = audioCtx.createGain();
            masterGainNode.gain.value = muted ? 0 : masterVolume;

            compressorNode.connect(masterGainNode);
            masterGainNode.connect(audioCtx.destination);

            noiseBuffer = createNoiseBuffer(audioCtx);
        } catch (err) {
            audioCtx = null;
            compressorNode = null;
            masterGainNode = null;
            return null;
        }
        return audioCtx;
    }

    function handleUserUnlock() {
        userGestureUnlocked = true;
        const ctx = ensureAudioGraph();
        if (ctx && ctx.state === "suspended") {
            try {
                const res = ctx.resume();
                if (res && typeof res.catch === "function") {
                    res.catch(() => {});
                }
            } catch (err) {
                // Silencia bloqueio antes de gesto válido
            }
        }
        if (pendingBgmTrackKey) {
            const pendingKey = pendingBgmTrackKey;
            pendingBgmTrackKey = null;
            playBgm(pendingKey);
        }
        if ((!ctx || ctx.state === "running") && unlockListenersBound) {
            try {
                if (typeof window.removeEventListener === "function") {
                    window.removeEventListener("keydown", handleUserUnlock, true);
                    window.removeEventListener("pointerdown", handleUserUnlock, true);
                    window.removeEventListener("click", handleUserUnlock, true);
                    window.removeEventListener("touchstart", handleUserUnlock, true);
                }
            } catch (err) {
                // Ignora erro de remoção em ambiente sem DOM completo
            }
            unlockListenersBound = false;
        }
    }

    function bindUnlockListeners() {
        if (unlockListenersBound) return;
        unlockListenersBound = true;
        try {
            if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
                window.addEventListener("keydown", handleUserUnlock, { passive: true, capture: true });
                window.addEventListener("pointerdown", handleUserUnlock, { passive: true, capture: true });
                window.addEventListener("click", handleUserUnlock, { passive: true, capture: true });
                window.addEventListener("touchstart", handleUserUnlock, { passive: true, capture: true });
            }
        } catch (err) {
            // Ignora erro de registro em ambiente sem DOM completo
        }
    }

    function initAudio() {
        if (!initialized) {
            loadSettings();
            initialized = true;
        }
        bindUnlockListeners();
    }

    function setSfxVolume(vol) {
        if (!initialized) initAudio();
        const num = Number(vol);
        if (!Number.isFinite(num)) return sfxVolume;
        sfxVolume = clampNum(num, 0, 1);
        masterVolume = sfxVolume;
        applyMasterGain();
        saveSettings();
        return sfxVolume;
    }

    function getSfxVolume() {
        if (!initialized) initAudio();
        return sfxVolume;
    }

    function setBgmVolume(vol) {
        if (!initialized) initAudio();
        const num = Number(vol);
        if (!Number.isFinite(num)) return bgmVolume;
        bgmVolume = clampNum(num, 0, 1);
        applyBgmGain();
        saveSettings();
        return bgmVolume;
    }

    function getBgmVolume() {
        if (!initialized) initAudio();
        return bgmVolume;
    }

    function setVoiceVolume(vol) {
        if (!initialized) initAudio();
        const num = Number(vol);
        if (!Number.isFinite(num)) return voiceVolume;
        voiceVolume = clampNum(num, 0, 1);
        applyVoiceGain();
        saveSettings();
        return voiceVolume;
    }

    function getVoiceVolume() {
        if (!initialized) initAudio();
        return voiceVolume;
    }

    function setNarratorEnabled(enabled) {
        if (!initialized) initAudio();
        narratorEnabled = Boolean(enabled);
        if (!narratorEnabled) {
            stopNarration();
        }
        saveSettings();
        return narratorEnabled;
    }

    function isNarratorEnabled() {
        if (!initialized) initAudio();
        return narratorEnabled;
    }

    function setBgmProceduralFallback(enabled) {
        if (!initialized) initAudio();
        bgmProceduralFallback = Boolean(enabled);
        saveSettings();
        if (!bgmProceduralFallback) {
            stopProceduralBgm();
            if (bgmStatusInfo.state === "procedural") {
                bgmStatusInfo = { state: "silent", trackKey: currentBgmKey, src: bgmStatusInfo.src };
            }
        } else if (currentBgmKey && (!activeBgmDeck || !activeBgmDeck.el)) {
            startProceduralBgm(currentBgmKey);
        }
        return bgmProceduralFallback;
    }

    function isBgmProceduralFallbackEnabled() {
        if (!initialized) initAudio();
        return bgmProceduralFallback;
    }

    function isExternalBgmEnabled() {
        const flag = (typeof window !== "undefined" && window.DA_CUSTOM_AUDIO && window.DA_CUSTOM_AUDIO.enabled === true);
        return Boolean(externalAudioEnabled || flag);
    }

    function isExternalVoiceEnabled() {
        const voiceFlag = (typeof window !== "undefined" && window.DA_CUSTOM_VOICE && window.DA_CUSTOM_VOICE.enabled === true);
        const audioFlag = (typeof window !== "undefined" && window.DA_CUSTOM_AUDIO && window.DA_CUSTOM_AUDIO.enabled === true);
        return Boolean(externalAudioEnabled || voiceFlag || audioFlag);
    }

    function isExternalAudioEnabled() {
        if (!initialized) initAudio();
        return Boolean(isExternalBgmEnabled() || isExternalVoiceEnabled());
    }

    function setExternalAudioEnabled(enabled) {
        if (!initialized) initAudio();
        externalAudioEnabled = Boolean(enabled);
        if (typeof window !== "undefined") {
            if (externalAudioEnabled) {
                window.DA_CUSTOM_AUDIO = Object.assign(
                    (window.DA_CUSTOM_AUDIO && typeof window.DA_CUSTOM_AUDIO === "object") ? window.DA_CUSTOM_AUDIO : {},
                    { enabled: true }
                );
                window.DA_CUSTOM_VOICE = Object.assign(
                    (window.DA_CUSTOM_VOICE && typeof window.DA_CUSTOM_VOICE === "object") ? window.DA_CUSTOM_VOICE : {},
                    { enabled: true }
                );
                failedAudioUrls.clear();
            } else {
                if (window.DA_CUSTOM_AUDIO && typeof window.DA_CUSTOM_AUDIO === "object") {
                    window.DA_CUSTOM_AUDIO.enabled = false;
                }
                if (window.DA_CUSTOM_VOICE && typeof window.DA_CUSTOM_VOICE === "object") {
                    window.DA_CUSTOM_VOICE.enabled = false;
                }
            }
        }
        saveSettings();
        if (!externalAudioEnabled) {
            if (activeBgmDeck) {
                fadeOutBgmDeck(activeBgmDeck, 0.15);
                activeBgmDeck = null;
            }
            stopVoice();
            bgmStatusInfo = {
                state: bgmProceduralFallback ? "procedural" : "silent",
                trackKey: currentBgmKey,
                src: null
            };
            if (bgmProceduralFallback && currentBgmKey) {
                startProceduralBgm(currentBgmKey);
            }
        } else if (currentBgmKey) {
            playBgm(currentBgmKey);
        }
        return externalAudioEnabled;
    }

    function getAudioSettings() {
        if (!initialized) initAudio();
        return {
            muted,
            bgmVol: bgmVolume,
            voiceVol: voiceVolume,
            sfxVol: sfxVolume,
            narratorEnabled,
            bgmProceduralFallback,
            externalAudioEnabled: isExternalAudioEnabled()
        };
    }

    function getBgmStatus() {
        return { ...bgmStatusInfo, ducking: bgmDuckFactor < 1 };
    }

    function setMasterVolume(vol) {
        return setSfxVolume(vol);
    }

    function getMasterVolume() {
        return getSfxVolume();
    }

    function toggleMute() {
        try {
            if (!initialized) initAudio();
            muted = !muted;
            applyMasterGain();
            applyBgmGain();
            applyVoiceGain();
            saveSettings();
        } catch (err) {
            muted = !muted;
        }
        return muted;
    }

    function setMuted(nextMuted) {
        try {
            if (!initialized) initAudio();
            muted = Boolean(nextMuted);
            applyMasterGain();
            applyBgmGain();
            applyVoiceGain();
            saveSettings();
        } catch (err) {
            muted = Boolean(nextMuted);
        }
        return muted;
    }

    function isMuted() {
        try {
            if (!initialized) initAudio();
        } catch (err) {
            // Ignora erro de inicialização em ambiente headless/restrito
        }
        return muted;
    }

    // ==========================================
    // ÁUDIO CUSTOMIZÁVEL COM FALLBACK PROCEDURAL
    // ==========================================
    function getSfxKeys() {
        return Object.keys(COOLDOWN_MS_BY_TYPE);
    }

    function getCustomAudioMap() {
        const ext = (window.DA_CUSTOM_AUDIO && typeof window.DA_CUSTOM_AUDIO === "object")
            ? window.DA_CUSTOM_AUDIO
            : {};
        const merged = Object.create(null);
        for (const key of Object.keys(ext)) {
            if (typeof ext[key] === "string" && ext[key].trim()) {
                merged[key] = ext[key].trim();
            }
        }
        for (const key of Object.keys(customAudioRegistry)) {
            if (typeof customAudioRegistry[key] === "string" && customAudioRegistry[key].trim()) {
                merged[key] = customAudioRegistry[key].trim();
            }
        }
        return merged;
    }

    function resolveCustomAudioSrc(type, cooldownKey) {
        const ext = (window.DA_CUSTOM_AUDIO && typeof window.DA_CUSTOM_AUDIO === "object")
            ? window.DA_CUSTOM_AUDIO
            : null;

        const candidates = [
            customAudioRegistry[cooldownKey],
            customAudioRegistry[type],
            ext ? ext[cooldownKey] : null,
            ext ? ext[type] : null
        ];

        for (const src of candidates) {
            if (typeof src === "string" && src.trim()) {
                return src.trim();
            }
        }
        return null;
    }

    function getOrCreateCustomEntry(src) {
        if (!src) return null;
        if (customAudioCache[src]) return customAudioCache[src];

        const entry = {
            src,
            status: "loading",
            pool: []
        };
        customAudioCache[src] = entry;

        if (typeof window.Audio !== "function") {
            entry.status = "error";
            return entry;
        }

        try {
            const el = new window.Audio();
            el.preload = "auto";
            el.volume = muted ? 0 : clampNum(masterVolume, 0, 1);
            el.muted = muted;
            el.addEventListener("loadeddata", () => {
                if (entry.status !== "error") entry.status = "ready";
            }, { once: true });
            el.addEventListener("canplaythrough", () => {
                if (entry.status !== "error") entry.status = "ready";
            }, { once: true });
            el.addEventListener("error", () => {
                entry.status = "error";
            }, { once: true });
            el.src = src;
            entry.pool.push(el);
        } catch (err) {
            entry.status = "error";
        }
        return entry;
    }

    function setCustomAudio(key, src, isObjectUrl = false) {
        if (!initialized) initAudio();
        if (!key || typeof key !== "string") return false;

        const prev = customAudioRegistry[key];
        if (prev && managedObjectUrls.has(prev) && prev !== src) {
            try {
                URL.revokeObjectURL(prev);
            } catch (err) {
                // Ignora erro de revoke
            }
            managedObjectUrls.delete(prev);
        }

        if (typeof src !== "string" || !src.trim()) {
            delete customAudioRegistry[key];
            saveCustomAudioSettings();
            return true;
        }

        const cleanSrc = src.trim();
        customAudioRegistry[key] = cleanSrc;
        if (isObjectUrl || cleanSrc.startsWith("blob:")) {
            managedObjectUrls.add(cleanSrc);
        }
        delete customAudioCache[cleanSrc];
        getOrCreateCustomEntry(cleanSrc);
        saveCustomAudioSettings();
        return true;
    }

    function clearCustomAudio(key = null) {
        if (!initialized) initAudio();
        if (!key) {
            for (const k of Object.keys(customAudioRegistry)) {
                setCustomAudio(k, null);
            }
            return true;
        }
        return setCustomAudio(key, null);
    }

    function setCustomAudioMap(map) {
        if (!map || typeof map !== "object") return false;
        for (const key of Object.keys(map)) {
            setCustomAudio(key, map[key]);
        }
        return true;
    }

    function tryPlayCustomAudio(src, onFallback) {
        const entry = getOrCreateCustomEntry(src);
        if (!entry || entry.status === "error") {
            onFallback();
            return;
        }

        let el = null;
        for (const candidate of entry.pool) {
            if (candidate && (candidate.paused || candidate.ended)) {
                el = candidate;
                break;
            }
        }

        if (!el && entry.pool.length < MAX_CUSTOM_POOL_SIZE) {
            try {
                el = new window.Audio(src);
                el.preload = "auto";
                entry.pool.push(el);
            } catch (err) {
                entry.status = "error";
                onFallback();
                return;
            }
        }

        if (!el) {
            el = entry.pool[0];
        }
        if (!el) {
            entry.status = "error";
            onFallback();
            return;
        }

        let settled = false;
        const triggerFallback = () => {
            if (settled) return;
            settled = true;
            entry.status = "error";
            onFallback();
        };

        try {
            el.volume = muted ? 0 : clampNum(masterVolume, 0, 1);
            el.muted = muted;
            try {
                if (el.readyState > 0) el.currentTime = 0;
            } catch (err) {
                // Ignora seek antes de metadados
            }

            el.addEventListener("error", triggerFallback, { once: true });
            const playResult = el.play();
            if (playResult && typeof playResult.then === "function") {
                playResult
                    .then(() => {
                        settled = true;
                        el.removeEventListener("error", triggerFallback);
                        if (entry.status === "loading") entry.status = "ready";
                    })
                    .catch(() => {
                        el.removeEventListener("error", triggerFallback);
                        triggerFallback();
                    });
            } else {
                settled = true;
                el.removeEventListener("error", triggerFallback);
            }
        } catch (err) {
            triggerFallback();
        }
    }

    // ==========================================
    // PRIMITIVAS DE SÍNTESE PROCEDURAL
    // ==========================================
    function canEmitProcedural() {
        if (!initialized) initAudio();
        if (muted || masterVolume <= 0.0001) return false;
        if (!audioCtx || audioCtx.state !== "running" || !compressorNode) return false;
        return true;
    }

    function canEmitAudio() {
        return canEmitProcedural();
    }

    function playOsc(wave, fStart, fEnd, dur, gainPeak, startOffset = 0, attack = 0.005, filterCfg = null) {
        const ctx = audioCtx;
        const t0 = ctx.currentTime + startOffset;
        const t1 = t0 + Math.max(0.015, dur);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(Math.max(20, fStart), t0);
        if (fEnd !== fStart) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t1);
        }

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak), t0 + Math.min(attack, dur * 0.45));
        gain.gain.exponentialRampToValueAtTime(0.0001, t1);

        if (filterCfg) {
            const flt = ctx.createBiquadFilter();
            flt.type = filterCfg.type || "lowpass";
            flt.frequency.setValueAtTime(filterCfg.fStart, t0);
            if (filterCfg.fEnd && filterCfg.fEnd !== filterCfg.fStart) {
                flt.frequency.exponentialRampToValueAtTime(Math.max(40, filterCfg.fEnd), t1);
            }
            if (filterCfg.q) flt.Q.value = filterCfg.q;
            osc.connect(flt);
            flt.connect(gain);
        } else {
            osc.connect(gain);
        }

        gain.connect(compressorNode);
        osc.start(t0);
        osc.stop(t1 + 0.02);
    }

    function playNoise(dur, gainPeak, filterType, fStart, fEnd, q = 1.0, startOffset = 0, attack = 0.004) {
        if (!noiseBuffer) return;
        const ctx = audioCtx;
        const t0 = ctx.currentTime + startOffset;
        const t1 = t0 + Math.max(0.015, dur);

        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.playbackRate.value = 0.9 + Math.random() * 0.2;

        const flt = ctx.createBiquadFilter();
        flt.type = filterType || "lowpass";
        flt.frequency.setValueAtTime(Math.max(40, fStart), t0);
        if (fEnd && fEnd !== fStart) {
            flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t1);
        }
        flt.Q.value = q;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak), t0 + Math.min(attack, dur * 0.4));
        gain.gain.exponentialRampToValueAtTime(0.0001, t1);

        src.connect(flt);
        flt.connect(gain);
        gain.connect(compressorNode);

        src.start(t0, Math.random() * 0.35, dur + 0.03);
        src.stop(t1 + 0.02);
    }

    // ==========================================
    // SÍNTESES POR TIPO DE EVENTO
    // ==========================================
    function playSfx(type, opts = {}) {
        try {
            if (!type) return false;
            if (!initialized) initAudio();
            if (muted || masterVolume <= 0.0001) return false;

            const safeOpts = (opts && typeof opts === "object") ? opts : {};
            const cooldownKey = (type === "melee" && safeOpts.isImpact) ? "melee_hit" : type;
            const customSrc = resolveCustomAudioSrc(type, cooldownKey);
            const proceduralReady = canEmitProcedural();
            if (!customSrc && !proceduralReady) return false;

            const perf = (typeof window !== "undefined" && window.performance)
                ? window.performance
                : (typeof performance !== "undefined" ? performance : null);
            const nowMs = (perf && typeof perf.now === "function") ? perf.now() : Date.now();
            const cooldown = COOLDOWN_MS_BY_TYPE[cooldownKey] || DEFAULT_COOLDOWN_MS;
            const prevMs = lastPlayedAt[cooldownKey] || 0;
            if (nowMs - prevMs < cooldown) return false;
            lastPlayedAt[cooldownKey] = nowMs;

            const pitchJitter = 0.96 + Math.random() * 0.08;

            if (customSrc) {
                tryPlayCustomAudio(customSrc, () => {
                    try {
                        if (canEmitProcedural()) {
                            playProceduralSfx(type, safeOpts, pitchJitter);
                        }
                    } catch (err) {
                        console.warn("[DA.audio] Fallback procedural warning:", err);
                    }
                });
                return true;
            }

            return playProceduralSfx(type, safeOpts, pitchJitter);
        } catch (err) {
            console.warn("[DA.audio] playSfx warning:", err);
            return false;
        }
    }

    function playProceduralSfx(type, opts = {}, pitchJitter = 1.0) {
        try {
            if (!canEmitProcedural()) return false;
            const safeOpts = (opts && typeof opts === "object") ? opts : {};
            const rawSub = String(safeOpts.sub || safeOpts.subtipo || safeOpts.subtype || safeOpts.recurso || safeOpts.visualType || "").toLowerCase();
            const subAliasMap = {
                hakai_rush: "hakai",
                telekinetic_hold: "telecinese",
                power_pole: "bastao",
                staff_pulse: "cajado",
                majin_ball: "elastico",
                janemba_cubes: "dimensional",
                colossus_slam: "colosso",
                brutal_ram: "colosso"
            };
            const sub = subAliasMap[rawSub] || rawSub;

            switch (type) {
                case "vanish": {
                    // Estalo grave ultrarrápido + pulso agudo instantâneo (Z-Vanish)
                    playOsc("sine", 190 * pitchJitter, 42, 0.075, 0.48, 0, 0.002);
                    playOsc("triangle", 1850 * pitchJitter, 620, 0.06, 0.24, 0, 0.002);
                    playNoise(0.05, 0.28, "bandpass", 2200, 900, 1.4, 0, 0.002);
                    break;
                }

                case "zanzoken": {
                    // Zanzoken (Miragem Humana): eco cristalino rápido + deslocamento de ar leve
                    playOsc("sine", 240 * pitchJitter, 72, 0.065, 0.36, 0, 0.002);
                    playOsc("triangle", 2150 * pitchJitter, 980, 0.09, 0.22, 0, 0.002);
                    playOsc("sine", 1620 * pitchJitter, 1180, 0.08, 0.14, 0.04, 0.002);
                    playNoise(0.06, 0.22, "highpass", 2400, 1200, 1.5, 0, 0.002);
                    break;
                }

                case "chicote_cauda": {
                    // Chicote de Cauda Icejin: estalo rápido agudo seguido de impacto seco
                    playNoise(0.085, 0.30, "bandpass", 2600 * pitchJitter, 680, 2.2, 0, 0.002);
                    playOsc("sawtooth", 1420 * pitchJitter, 240, 0.11, 0.22, 0.01, 0.002, { type: "bandpass", fStart: 2200, fEnd: 480, q: 1.8 });
                    playOsc("sine", 210 * pitchJitter, 58, 0.10, 0.36, 0.02, 0.002);
                    break;
                }

                case "absorcao_androide": {
                    // Barreira Cinética Androide: zumbido eletrônico ascendente + pulso limpo de energia absorvida
                    playOsc("sine", 420 * pitchJitter, 1280, 0.18, 0.26, 0, 0.003);
                    playOsc("triangle", 840 * pitchJitter, 1920, 0.20, 0.20, 0.01, 0.003);
                    playOsc("sine", 1680 * pitchJitter, 2440, 0.16, 0.16, 0.04, 0.004);
                    playNoise(0.08, 0.14, "bandpass", 1800, 3200, 2.4, 0, 0.002);
                    break;
                }

                case "melee": {
                    const passo = clampNum(Number(safeOpts.comboPasso || 1), 1, 4);
                    const isFinisher = passo >= 4;
                    if (safeOpts.isImpact) {
                        const baseFreq = (isFinisher ? 130 : 175 - (passo - 1) * 14) * pitchJitter;
                        playOsc("sine", baseFreq, isFinisher ? 34 : 52, isFinisher ? 0.18 : 0.10, isFinisher ? 0.56 : 0.40, 0, 0.002);
                        playOsc("triangle", baseFreq * 1.9, 90, isFinisher ? 0.14 : 0.08, isFinisher ? 0.32 : 0.22, 0, 0.002);
                        playNoise(isFinisher ? 0.13 : 0.07, isFinisher ? 0.36 : 0.24, "lowpass", isFinisher ? 1600 : 1300, 260, 0.9);
                    } else {
                        const whooshStart = (isFinisher ? 520 : 780 - (passo - 1) * 85) * pitchJitter;
                        playNoise(isFinisher ? 0.12 : 0.075, isFinisher ? 0.24 : 0.16, "bandpass", whooshStart, 220, 1.8, 0, 0.004);
                        playOsc("triangle", whooshStart * 0.65, 160, isFinisher ? 0.11 : 0.065, isFinisher ? 0.22 : 0.14, 0, 0.003);
                    }
                    break;
                }

                case "ki_blast": {
                    const isBarrage = Boolean(safeOpts.isBarrage);
                    const isDeathBeam = Boolean(safeOpts.isDeathBeam);
                    if (isDeathBeam) {
                        playOsc("sawtooth", 1950 * pitchJitter, 420, 0.075, 0.24, 0, 0.002, { type: "bandpass", fStart: 2600, fEnd: 950, q: 2.0 });
                        playOsc("sine", 2400 * pitchJitter, 760, 0.065, 0.18, 0, 0.001);
                        break;
                    }
                    const fTop = (isBarrage ? 1150 : 940) * pitchJitter;
                    const dur = isBarrage ? 0.085 : 0.12;
                    playOsc("sawtooth", fTop, 210, dur, isBarrage ? 0.22 : 0.28, 0, 0.003, { type: "lowpass", fStart: 2800, fEnd: 650 });
                    playOsc("sine", fTop * 1.45, 420, dur * 0.85, isBarrage ? 0.16 : 0.20, 0, 0.002);
                    playNoise(0.06, 0.14, "bandpass", 1800, 700, 1.5);
                    break;
                }

                case "cortante": {
                    playOsc("sawtooth", 920 * pitchJitter, 1480, 0.18, 0.22, 0, 0.004, { type: "bandpass", fStart: 1600, fEnd: 3200, q: 2.8 });
                    playOsc("triangle", 1580 * pitchJitter, 1220, 0.20, 0.18, 0.01, 0.004);
                    playNoise(0.14, 0.18, "highpass", 1800, 2800, 1.4);
                    break;
                }

                case "elastic": {
                    // Estalo elástico do Soco Elástico K dos Majins
                    const ctx = audioCtx;
                    const t0 = ctx.currentTime;
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(160 * pitchJitter, t0);
                    osc.frequency.exponentialRampToValueAtTime(590 * pitchJitter, t0 + 0.055);
                    osc.frequency.exponentialRampToValueAtTime(195, t0 + 0.145);

                    gain.gain.setValueAtTime(0.0001, t0);
                    gain.gain.linearRampToValueAtTime(0.34, t0 + 0.006);
                    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);

                    osc.connect(gain);
                    gain.connect(compressorNode);
                    osc.start(t0);
                    osc.stop(t0 + 0.17);

                    playNoise(0.065, 0.22, "bandpass", 1500, 600, 2.2, 0.01);
                    break;
                }

                case "heavy_u": {
                    const heavySub = sub || "spin";
                    if (heavySub === "grab") {
                        playOsc("sine", 145 * pitchJitter, 48, 0.16, 0.48, 0, 0.003);
                        playOsc("triangle", 320, 110, 0.12, 0.26, 0, 0.003);
                        playNoise(0.11, 0.28, "lowpass", 950, 220, 1.1);
                    } else {
                        playOsc("sine", 118 * pitchJitter, 34, 0.25, 0.56, 0, 0.004);
                        playOsc("sawtooth", 210 * pitchJitter, 62, 0.22, 0.24, 0, 0.006, { type: "lowpass", fStart: 900, fEnd: 160 });
                        playNoise(0.22, 0.36, "lowpass", 820, 130, 1.0);
                    }
                    break;
                }

                case "heavy_signature": {
                    if (sub === "hakai") {
                        playOsc("sine", 96 * pitchJitter, 28, 0.36, 0.50, 0, 0.004);
                        playOsc("sawtooth", 185 * pitchJitter, 58, 0.32, 0.26, 0.01, 0.005, { type: "lowpass", fStart: 1650, fEnd: 200, q: 1.5 });
                        playNoise(0.24, 0.24, "highpass", 2000, 650, 1.4, 0.01, 0.003);
                    } else if (sub === "telecinese") {
                        playOsc("sine", 860 * pitchJitter, 1340, 0.22, 0.24, 0, 0.004);
                        playOsc("triangle", 1290 * pitchJitter, 1780, 0.24, 0.18, 0.02, 0.004);
                        playNoise(0.16, 0.14, "bandpass", 1900, 3200, 2.2, 0, 0.004);
                    } else if (sub === "bastao") {
                        playOsc("triangle", 420 * pitchJitter, 1180, 0.16, 0.30, 0, 0.002);
                        playOsc("sine", 240 * pitchJitter, 85, 0.14, 0.36, 0.01, 0.002);
                        playNoise(0.11, 0.22, "bandpass", 1800, 700, 1.5, 0, 0.002);
                    } else if (sub === "cajado") {
                        playOsc("sine", 1046.5 * pitchJitter, 1567.98, 0.22, 0.22, 0, 0.004);
                        playOsc("triangle", 1567.98 * pitchJitter, 2093.0, 0.20, 0.16, 0.03, 0.004);
                        playNoise(0.10, 0.10, "highpass", 2800, 4200, 1.6, 0, 0.003);
                    } else if (sub === "elastico") {
                        const ctx = audioCtx;
                        const t0 = ctx.currentTime;
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = "triangle";
                        osc.frequency.setValueAtTime(150 * pitchJitter, t0);
                        osc.frequency.exponentialRampToValueAtTime(560 * pitchJitter, t0 + 0.07);
                        osc.frequency.exponentialRampToValueAtTime(180, t0 + 0.20);
                        gain.gain.setValueAtTime(0.0001, t0);
                        gain.gain.linearRampToValueAtTime(0.36, t0 + 0.008);
                        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
                        osc.connect(gain);
                        gain.connect(compressorNode);
                        osc.start(t0);
                        osc.stop(t0 + 0.24);
                        playNoise(0.10, 0.24, "bandpass", 1300, 480, 1.8, 0.01);
                    } else if (sub === "dimensional") {
                        playOsc("square", 540 * pitchJitter, 1080, 0.10, 0.18, 0, 0.002, { type: "bandpass", fStart: 1400, fEnd: 2800, q: 2.2 });
                        playOsc("triangle", 960 * pitchJitter, 480, 0.16, 0.22, 0.03, 0.003);
                        playNoise(0.14, 0.20, "highpass", 2000, 3400, 1.6);
                    } else if (sub === "colosso") {
                        playOsc("sine", 88 * pitchJitter, 24, 0.36, 0.60, 0, 0.003);
                        playOsc("sawtooth", 140 * pitchJitter, 42, 0.30, 0.30, 0, 0.004, { type: "lowpass", fStart: 650, fEnd: 120 });
                        playNoise(0.32, 0.40, "lowpass", 580, 90, 0.9);
                    } else {
                        playOsc("sine", 125 * pitchJitter, 38, 0.24, 0.52, 0, 0.004);
                        playOsc("sawtooth", 220 * pitchJitter, 68, 0.20, 0.22, 0, 0.005, { type: "lowpass", fStart: 920, fEnd: 180 });
                        playNoise(0.20, 0.32, "lowpass", 820, 150, 1.0);
                    }
                    break;
                }

                case "beam_charge": {
                    const piercing = Boolean(safeOpts.piercing);
                    const f0 = piercing ? 340 : 210;
                    const f1 = piercing ? 1280 : 760;
                    playOsc("sawtooth", f0, f1, 0.17, 0.22, 0, 0.01, { type: "bandpass", fStart: f0 * 1.4, fEnd: f1 * 1.5, q: 2.2 });
                    playOsc("sine", f0 * 1.5, f1 * 1.5, 0.17, 0.18, 0, 0.01);
                    break;
                }

                case "beam_fire": {
                    const piercing = Boolean(safeOpts.piercing);
                    playOsc("sine", piercing ? 140 : 115, piercing ? 58 : 44, 0.46, 0.42, 0, 0.005);
                    playOsc("sawtooth", piercing ? 440 : 240, piercing ? 340 : 150, 0.48, 0.24, 0, 0.008, {
                        type: "lowpass",
                        fStart: piercing ? 3400 : 1700,
                        fEnd: piercing ? 1400 : 520
                    });
                    playNoise(0.48, 0.34, "bandpass", piercing ? 2400 : 1200, piercing ? 1100 : 420, piercing ? 1.8 : 0.9);
                    if (piercing) {
                        // Timbre agudo/penetrante característico do Makankosappo / Raio Perfurante / Raio Imperial
                        playOsc("sawtooth", (safeOpts.isImperial ? 1120 : 1420) * pitchJitter, safeOpts.isImperial ? 1620 : 1980, 0.22, 0.22, 0, 0.004, { type: "bandpass", fStart: 1800, fEnd: 2600, q: 3.5 });
                        playOsc("sine", safeOpts.isImperial ? 1520 : 1920, safeOpts.isImperial ? 960 : 1280, 0.36, 0.18, 0.04, 0.008);
                    }
                    break;
                }

                case "ultimate_launch": {
                    playOsc("sine", 145, 36, 0.42, 0.55, 0, 0.006);
                    playOsc("sawtooth", 280, 520, 0.24, 0.24, 0, 0.01, { type: "lowpass", fStart: 1600, fEnd: 2400 });
                    playOsc("triangle", 520, 190, 0.36, 0.22, 0.08, 0.01);
                    playNoise(0.42, 0.36, "lowpass", 1800, 260, 0.9);
                    break;
                }

                case "area_explosion": {
                    playOsc("sine", 105, 24, 0.65, 0.64, 0, 0.004);
                    playOsc("sawtooth", 150, 38, 0.52, 0.30, 0, 0.006, { type: "lowpass", fStart: 950, fEnd: 110 });
                    playNoise(0.68, 0.48, "lowpass", 2200, 95, 0.7, 0, 0.004);
                    playNoise(0.28, 0.24, "highpass", 1600, 650, 1.1, 0.02);
                    break;
                }

                case "block": {
                    // Bloqueio normal abafado/seco
                    playOsc("triangle", 210 * pitchJitter, 78, 0.085, 0.34, 0, 0.002, { type: "lowpass", fStart: 420, fEnd: 180 });
                    playNoise(0.06, 0.20, "lowpass", 520, 180, 1.2, 0, 0.002);
                    break;
                }

                case "parry": {
                    // Timbre metálico/cristalino brilhante (harmônicos agudos bem distintos do bloqueio)
                    playOsc("sine", 1480 * pitchJitter, 1450, 0.28, 0.30, 0, 0.002);
                    playOsc("triangle", 2320 * pitchJitter, 2260, 0.24, 0.24, 0, 0.002);
                    playOsc("sine", 3160 * pitchJitter, 3040, 0.16, 0.16, 0.005, 0.002);
                    playNoise(0.045, 0.18, "highpass", 2600, 3800, 1.4);
                    break;
                }

                case "deflect": {
                    // Ricochete cristalino ascendente
                    playOsc("sine", 1620 * pitchJitter, 2480, 0.18, 0.26, 0, 0.002);
                    playOsc("triangle", 2520 * pitchJitter, 2180, 0.22, 0.22, 0, 0.002);
                    playOsc("sine", 980, 1960, 0.12, 0.16, 0.015, 0.002);
                    break;
                }

                case "guard_break": {
                    // Vidro/escudo estilhaçando (ruído agudo + queda de frequência)
                    playOsc("sine", 130, 38, 0.26, 0.45, 0, 0.003);
                    playOsc("sawtooth", 1850, 175, 0.30, 0.24, 0, 0.002, { type: "bandpass", fStart: 2400, fEnd: 420, q: 1.5 });
                    playNoise(0.28, 0.40, "highpass", 1700, 650, 0.9, 0, 0.002);
                    playNoise(0.14, 0.26, "highpass", 3200, 1400, 1.2, 0.045, 0.002);
                    break;
                }

                case "transform": {
                    if (safeOpts.revert) {
                        playOsc("sawtooth", 560, 140, 0.32, 0.22, 0, 0.01, { type: "lowpass", fStart: 1400, fEnd: 280 });
                        playOsc("sine", 140, 52, 0.26, 0.34, 0, 0.01);
                    } else if (sub === "autoridade_imperial") {
                        playOsc("sine", 95, 36, 0.34, 0.52, 0, 0.004);
                        playOsc("sawtooth", 160, 480, 0.36, 0.24, 0, 0.01, { type: "lowpass", fStart: 620, fEnd: 1900 });
                        playNoise(0.28, 0.28, "bandpass", 650, 1600, 1.2);
                    } else {
                        // Ascensão de poder [O]
                        playOsc("sine", 96, 46, 0.36, 0.48, 0, 0.006);
                        playOsc("sawtooth", 165, 660, 0.52, 0.26, 0, 0.02, { type: "lowpass", fStart: 620, fEnd: 3200 });
                        playOsc("triangle", 248, 990, 0.50, 0.20, 0.03, 0.02);
                        playNoise(0.46, 0.30, "bandpass", 650, 2400, 1.1, 0.02, 0.02);
                    }
                    break;
                }

                case "oozaru_roar": {
                    // Rugido grave monstruoso do Oozaru (Bola de Blutz)
                    playOsc("sine", 110 * pitchJitter, 34, 0.72, 0.58, 0, 0.015);
                    playOsc("sawtooth", 145 * pitchJitter, 48, 0.78, 0.30, 0, 0.02, { type: "lowpass", fStart: 780, fEnd: 160, q: 1.4 });
                    playOsc("triangle", 215 * pitchJitter, 62, 0.65, 0.24, 0.04, 0.015);
                    playNoise(0.75, 0.40, "bandpass", 420, 130, 0.9, 0.01, 0.02);
                    break;
                }

                case "branch_select": {
                    // Confirmação tática nítida de ramo em [O] + J/K/U/L
                    playOsc("sine", 740 * pitchJitter, 1110 * pitchJitter, 0.08, 0.22, 0, 0.003);
                    playOsc("triangle", 1110 * pitchJitter, 1480 * pitchJitter, 0.11, 0.18, 0.03, 0.003);
                    break;
                }

                case "resource_o": {
                    const resSub = sub || "explosao_ki";
                    if (resSub === "cura_majin") {
                        playOsc("sine", 523.25, 523.25, 0.16, 0.22, 0, 0.008);
                        playOsc("sine", 659.25, 659.25, 0.18, 0.22, 0.06, 0.008);
                        playOsc("sine", 783.99, 1046.5, 0.26, 0.24, 0.12, 0.008);
                    } else if (resSub === "barreira_energia") {
                        playOsc("sine", 120, 48, 0.22, 0.42, 0, 0.004);
                        playOsc("triangle", 320, 640, 0.28, 0.26, 0, 0.008);
                        playOsc("sine", 960, 720, 0.28, 0.18, 0.02, 0.008);
                        playNoise(0.20, 0.24, "bandpass", 1200, 2200, 2.2);
                    } else if (resSub === "autoridade_imperial") {
                        playOsc("sine", 95, 36, 0.34, 0.52, 0, 0.004);
                        playOsc("sawtooth", 160, 480, 0.36, 0.24, 0, 0.01, { type: "lowpass", fStart: 620, fEnd: 1900 });
                        playNoise(0.28, 0.28, "bandpass", 650, 1600, 1.2);
                    } else if (resSub === "foco_terceiro_olho") {
                        playOsc("sine", 880, 1320, 0.22, 0.24, 0, 0.004);
                        playOsc("triangle", 1320, 1760, 0.26, 0.18, 0.04, 0.005);
                        playNoise(0.12, 0.14, "bandpass", 1800, 2600, 2.0);
                    } else if (resSub === "retrocesso_temporal") {
                        playOsc("sine", 987.77 * pitchJitter, 587.33, 0.24, 0.24, 0, 0.004);
                        playOsc("triangle", 1480 * pitchJitter, 880, 0.26, 0.18, 0.03, 0.004);
                        playOsc("sine", 1174.66 * pitchJitter, 1760, 0.24, 0.20, 0.10, 0.005);
                        playNoise(0.16, 0.12, "highpass", 2200, 3800, 1.8, 0, 0.004);
                    } else if (resSub === "barreira_celestial") {
                        playOsc("sine", 660 * pitchJitter, 1320, 0.22, 0.24, 0, 0.004);
                        playOsc("triangle", 990 * pitchJitter, 1980, 0.24, 0.20, 0.02, 0.004);
                        playOsc("sine", 1560 * pitchJitter, 1180, 0.22, 0.16, 0.05, 0.004);
                        playNoise(0.14, 0.14, "bandpass", 1800, 3200, 2.2);
                    } else if (resSub === "sobrecarga_odio") {
                        playOsc("sine", 102 * pitchJitter, 34, 0.36, 0.54, 0, 0.004);
                        playOsc("sawtooth", 175 * pitchJitter, 540, 0.38, 0.26, 0, 0.01, { type: "lowpass", fStart: 640, fEnd: 2100 });
                        playNoise(0.28, 0.30, "bandpass", 700, 1900, 1.2);
                    } else if (resSub === "bastao_magico") {
                        playOsc("triangle", 380 * pitchJitter, 1140, 0.18, 0.28, 0, 0.003);
                        playOsc("sine", 760 * pitchJitter, 1520, 0.16, 0.20, 0.03, 0.003);
                        playNoise(0.10, 0.16, "bandpass", 1500, 2800, 1.8);
                    } else if (resSub === "furia_incontrolavel") {
                        playOsc("sine", 92 * pitchJitter, 32, 0.36, 0.56, 0, 0.004);
                        playOsc("sawtooth", 160 * pitchJitter, 480, 0.34, 0.26, 0, 0.01, { type: "lowpass", fStart: 580, fEnd: 1800 });
                        playNoise(0.26, 0.30, "bandpass", 600, 1600, 1.1);
                    } else {
                        // pico_acucar, orgulho_saiyajin ou explosao_ki
                        playOsc("sine", 130, 50, 0.24, 0.42, 0, 0.004);
                        playOsc("sawtooth", 220, 740, 0.30, 0.24, 0, 0.01, { type: "lowpass", fStart: 800, fEnd: 2600 });
                        playNoise(0.24, 0.24, "bandpass", 900, 2100, 1.2);
                    }
                    break;
                }

                case "taiyoken": {
                    // Clarão Solar agudo e brilhante
                    playOsc("sine", 1680 * pitchJitter, 3120, 0.26, 0.30, 0, 0.002);
                    playOsc("triangle", 2240 * pitchJitter, 1480, 0.30, 0.22, 0.01, 0.003);
                    playNoise(0.22, 0.30, "highpass", 2400, 4200, 1.2, 0, 0.002);
                    break;
                }

                case "petrificar": {
                    // Estalo mineral / rocha solidificando
                    playOsc("triangle", 320 * pitchJitter, 95, 0.16, 0.42, 0, 0.002);
                    playOsc("square", 640 * pitchJitter, 180, 0.11, 0.22, 0.02, 0.002, { type: "bandpass", fStart: 1200, fEnd: 380, q: 2.2 });
                    playNoise(0.18, 0.34, "bandpass", 1600, 420, 1.6, 0, 0.002);
                    break;
                }

                case "blocos_janemba": {
                    // Desmaterialização digital / cristalina em cubos do Janemba
                    playOsc("square", 520 * pitchJitter, 1040, 0.065, 0.20, 0, 0.002, { type: "bandpass", fStart: 1400, fEnd: 2800, q: 2.5 });
                    playOsc("triangle", 780 * pitchJitter, 1560, 0.065, 0.20, 0.04, 0.002);
                    playOsc("sine", 1180 * pitchJitter, 1980, 0.08, 0.22, 0.08, 0.002);
                    playNoise(0.10, 0.18, "highpass", 2200, 3600, 1.8, 0.01, 0.002);
                    break;
                }

                case "hakai": {
                    if (safeOpts.light) {
                        playOsc("sawtooth", 145 * pitchJitter, 58, 0.14, 0.24, 0, 0.003, { type: "lowpass", fStart: 1400, fEnd: 280 });
                        playOsc("sine", 320 * pitchJitter, 110, 0.12, 0.18, 0.01, 0.003);
                        playNoise(0.10, 0.14, "bandpass", 1800, 620, 1.8, 0, 0.003);
                    } else {
                        playOsc("sine", 92, 28, 0.42, 0.48, 0, 0.006);
                        playOsc("sawtooth", 190 * pitchJitter, 62, 0.36, 0.28, 0.01, 0.005, { type: "lowpass", fStart: 1800, fEnd: 220, q: 1.5 });
                        playOsc("triangle", 440 * pitchJitter, 130, 0.28, 0.20, 0.03, 0.005);
                        playNoise(0.24, 0.22, "highpass", 2200, 700, 1.4, 0.02, 0.004);
                    }
                    break;
                }

                case "cura_kai": {
                    if (safeOpts.light) {
                        playOsc("sine", 659.25 * pitchJitter, 987.77, 0.14, 0.16, 0, 0.004);
                        playOsc("triangle", 987.77 * pitchJitter, 1318.5, 0.16, 0.14, 0.03, 0.004);
                    } else {
                        playOsc("sine", 523.25 * pitchJitter, 523.25, 0.14, 0.20, 0, 0.005);
                        playOsc("sine", 659.25 * pitchJitter, 659.25, 0.15, 0.20, 0.05, 0.005);
                        playOsc("triangle", 783.99 * pitchJitter, 783.99, 0.18, 0.20, 0.10, 0.005);
                        playOsc("sine", 1046.5 * pitchJitter, 1174.66, 0.28, 0.22, 0.15, 0.006);
                    }
                    break;
                }

                case "instinto_anjo": {
                    // Brilho etéreo cristalino de esquiva automática angelical
                    playOsc("sine", 1320 * pitchJitter, 2240 * pitchJitter, 0.12, 0.22, 0, 0.002);
                    playOsc("triangle", 1980 * pitchJitter, 2640 * pitchJitter, 0.11, 0.18, 0.015, 0.002);
                    playNoise(0.06, 0.12, "highpass", 2800, 4200, 1.6, 0, 0.002);
                    break;
                }

                case "ultra_instinct": {
                    // Ressonância prateada etérea + brilho cristalino do Instinto Superior
                    try {
                        playOsc("sine", 110 * pitchJitter, 58, 0.28, 0.34, 0, 0.004);
                        playOsc("sine", 1318.5 * pitchJitter, 2637.0 * pitchJitter, 0.24, 0.24, 0, 0.003);
                        playOsc("triangle", 1975.5 * pitchJitter, 2959.9 * pitchJitter, 0.26, 0.18, 0.02, 0.004);
                        playOsc("sine", 2637.0 * pitchJitter, 2093.0 * pitchJitter, 0.28, 0.15, 0.05, 0.004);
                        playNoise(0.20, 0.16, "highpass", 2600, 4400, 1.8, 0, 0.003);
                    } catch (uiErr) {
                        console.warn("[DA.audio] ultra_instinct warning:", uiErr);
                    }
                    break;
                }

                case "jiren_power": {
                    // Pressão sísmica massiva e aura flamejante do Poder Total de Jiren
                    try {
                        playOsc("sine", 84 * pitchJitter, 24, 0.56, 0.60, 0, 0.004);
                        playOsc("sawtooth", 140 * pitchJitter, 48, 0.48, 0.30, 0, 0.005, { type: "lowpass", fStart: 920, fEnd: 130, q: 1.4 });
                        playOsc("triangle", 220 * pitchJitter, 460 * pitchJitter, 0.36, 0.22, 0.03, 0.005);
                        playNoise(0.46, 0.38, "bandpass", 780, 140, 0.9, 0, 0.004);
                    } catch (jirenErr) {
                        console.warn("[DA.audio] jiren_power warning:", jirenErr);
                    }
                    break;
                }

                case "dreno_tsufurujin": {
                    // Sifão energético parasitário Tsufurujin
                    playOsc("sawtooth", 580 * pitchJitter, 140 * pitchJitter, 0.18, 0.22, 0, 0.004, { type: "lowpass", fStart: 1500, fEnd: 320, q: 1.8 });
                    playOsc("triangle", 190 * pitchJitter, 520 * pitchJitter, 0.16, 0.18, 0.02, 0.004);
                    playNoise(0.12, 0.16, "bandpass", 1200, 520, 1.8, 0, 0.003);
                    break;
                }

                case "ocarina_barrier": {
                    // Melodia harmônica da Ocarina do Herói + ressonância dourada de barreira sonora
                    try {
                        playOsc("sine", 587.33 * pitchJitter, 587.33 * pitchJitter, 0.15, 0.22, 0, 0.014);
                        playOsc("triangle", 739.99 * pitchJitter, 739.99 * pitchJitter, 0.15, 0.18, 0.06, 0.014);
                        playOsc("sine", 880.0 * pitchJitter, 880.0 * pitchJitter, 0.18, 0.22, 0.12, 0.016);
                        playOsc("sine", 1174.66 * pitchJitter, 1184.0 * pitchJitter, 0.28, 0.20, 0.19, 0.018);
                        playNoise(0.18, 0.08, "bandpass", 1800, 2600, 2.4, 0.04, 0.010);
                    } catch (ocErr) {
                        console.warn("[DA.audio] ocarina_barrier warning:", ocErr);
                    }
                    break;
                }

                case "metal_repair": {
                    // Pulso metálico prateado de autorreparo da Estrela Gete
                    try {
                        playOsc("triangle", 420 * pitchJitter, 1280 * pitchJitter, 0.22, 0.24, 0, 0.004);
                        playOsc("sine", 860 * pitchJitter, 1720 * pitchJitter, 0.24, 0.20, 0.04, 0.005);
                        playOsc("sine", 240 * pitchJitter, 520 * pitchJitter, 0.20, 0.26, 0, 0.004);
                        playNoise(0.20, 0.16, "bandpass", 2400, 4200, 2.2, 0.02, 0.004);
                    } catch (mrErr) {
                        console.warn("[DA.audio] metal_repair warning:", mrErr);
                    }
                    break;
                }

                case "android_merge": {
                    // Fusão cibernética pesada dos chips 14 & 15 (Super Androide 13)
                    try {
                        playOsc("sine", 110 * pitchJitter, 34, 0.48, 0.56, 0, 0.004);
                        playOsc("sawtooth", 180 * pitchJitter, 620 * pitchJitter, 0.42, 0.26, 0.02, 0.005, { type: "lowpass", fStart: 1200, fEnd: 280, q: 1.6 });
                        playOsc("triangle", 320 * pitchJitter, 880 * pitchJitter, 0.34, 0.20, 0.08, 0.006);
                        playNoise(0.38, 0.32, "bandpass", 1600, 480, 1.3, 0, 0.004);
                    } catch (amErr) {
                        console.warn("[DA.audio] android_merge warning:", amErr);
                    }
                    break;
                }

                case "air_recovery": {
                    // Impulso rápido ascendente
                    playOsc("triangle", 260 * pitchJitter, 840, 0.14, 0.26, 0, 0.004);
                    playOsc("sine", 420 * pitchJitter, 1120, 0.12, 0.18, 0.01, 0.004);
                    playNoise(0.11, 0.20, "bandpass", 700, 2200, 1.5);
                    break;
                }

                case "ground_slam": {
                    // Impacto sísmico grave da queda por altura
                    playOsc("sine", 86, 22, 0.42, 0.62, 0, 0.003);
                    playOsc("triangle", 135, 34, 0.30, 0.34, 0, 0.003);
                    playNoise(0.38, 0.42, "lowpass", 640, 75, 0.85, 0, 0.003);
                    break;
                }

                case "ko": {
                    playOsc("sine", 110, 26, 0.68, 0.65, 0, 0.004);
                    playOsc("triangle", 220, 55, 0.52, 0.34, 0, 0.004);
                    playOsc("sine", 620, 310, 0.58, 0.20, 0.02, 0.005);
                    playNoise(0.65, 0.45, "lowpass", 1800, 120, 0.8, 0, 0.004);
                    break;
                }

                case "time_over": {
                    // Gongo / campainha dramática de fim de tempo
                    playOsc("sine", 130, 48, 0.55, 0.48, 0, 0.004);
                    playOsc("triangle", 523.25, 518, 0.58, 0.26, 0, 0.003);
                    playOsc("sine", 783.99, 776, 0.52, 0.22, 0.01, 0.003);
                    playOsc("sine", 1046.5, 1038, 0.44, 0.16, 0.02, 0.003);
                    break;
                }

                case "ki_full": {
                    // Brilho metálico breve quando Ki atinge 100%
                    playOsc("sine", 1318.5, 1340, 0.16, 0.18, 0, 0.003);
                    playOsc("triangle", 1975.5, 1990, 0.14, 0.12, 0.01, 0.003);
                    break;
                }

                case "drop_spawn": {
                    // Sinal luminoso cristalino anunciando telegrafia de drop na mediatriz
                    playOsc("sine", 587.33 * pitchJitter, 1174.66, 0.22, 0.18, 0, 0.006);
                    playOsc("triangle", 880 * pitchJitter, 1760, 0.24, 0.14, 0.05, 0.006);
                    playNoise(0.14, 0.10, "bandpass", 2200, 3800, 2.2, 0, 0.005);
                    break;
                }

                case "drop_pickup": {
                    // Arpejo positivo e brilhante ao coletar um item de arena
                    playOsc("sine", 523.25 * pitchJitter, 523.25, 0.10, 0.22, 0, 0.004);
                    playOsc("sine", 659.25 * pitchJitter, 659.25, 0.11, 0.22, 0.045, 0.004);
                    playOsc("triangle", 783.99 * pitchJitter, 783.99, 0.13, 0.22, 0.09, 0.004);
                    playOsc("sine", 1046.5 * pitchJitter, 1055, 0.22, 0.24, 0.135, 0.005);
                    break;
                }

                case "drop_destroy": {
                    // Estilhaço energético e explosão seca na negação de drop
                    playOsc("sine", 160 * pitchJitter, 42, 0.18, 0.40, 0, 0.003);
                    playOsc("sawtooth", 1480 * pitchJitter, 240, 0.16, 0.20, 0, 0.002, { type: "bandpass", fStart: 2200, fEnd: 480, q: 1.8 });
                    playNoise(0.18, 0.30, "highpass", 1500, 520, 1.1, 0, 0.002);
                    break;
                }

                case "esfera_spawn": {
                    // Sino místico dourado anunciando surgimento de Esfera do Dragão na mediatriz
                    playOsc("sine", 523.25 * pitchJitter, 1046.5, 0.26, 0.20, 0, 0.006);
                    playOsc("triangle", 783.99 * pitchJitter, 1567.98, 0.28, 0.15, 0.05, 0.006);
                    playNoise(0.16, 0.10, "bandpass", 2400, 4200, 2.4, 0, 0.005);
                    break;
                }

                case "esfera_pickup": {
                    // Arpejo cristalino radiante ao coletar uma Esfera (pitch sobe levemente conforme estrelas)
                    const starNum = clampNum(Number(safeOpts.stars || 1), 1, 7);
                    const starScale = (1 + (starNum - 1) * 0.04) * pitchJitter;
                    playOsc("sine", 587.33 * starScale, 587.33 * starScale, 0.10, 0.22, 0, 0.004);
                    playOsc("sine", 739.99 * starScale, 739.99 * starScale, 0.11, 0.22, 0.045, 0.004);
                    playOsc("triangle", 880.0 * starScale, 880.0 * starScale, 0.14, 0.22, 0.09, 0.004);
                    playOsc("sine", 1174.66 * starScale, 1188.0 * starScale, 0.24, 0.25, 0.135, 0.005);
                    break;
                }

                case "esfera_drop": {
                    // Queda/ricochete cristalino ao derrubar Esfera do Dragão
                    playOsc("triangle", 880 * pitchJitter, 280, 0.18, 0.26, 0, 0.003);
                    playOsc("sine", 620 * pitchJitter, 190, 0.20, 0.24, 0.04, 0.003);
                    playNoise(0.12, 0.16, "bandpass", 1900, 720, 1.6, 0, 0.003);
                    break;
                }

                case "esfera_rebate": {
                    // Ricochete ressonante nítido quando energia rebate uma Esfera
                    playOsc("sine", 1280 * pitchJitter, 1960, 0.14, 0.26, 0, 0.002);
                    playOsc("triangle", 1840 * pitchJitter, 1320, 0.15, 0.20, 0.015, 0.002);
                    playNoise(0.06, 0.16, "highpass", 2400, 3800, 1.4, 0, 0.002);
                    break;
                }

                case "shenlong_summon": {
                    // Trovão profundo + acorde místico ascendente de invocação de Shenlong
                    playOsc("sine", 72, 34, 0.95, 0.56, 0, 0.01);
                    playOsc("sawtooth", 140, 560, 0.85, 0.22, 0.04, 0.02, { type: "lowpass", fStart: 420, fEnd: 2400 });
                    playOsc("sine", 523.25, 523.25, 0.65, 0.22, 0.08, 0.015);
                    playOsc("sine", 659.25, 659.25, 0.65, 0.20, 0.14, 0.015);
                    playOsc("triangle", 783.99, 783.99, 0.70, 0.20, 0.20, 0.015);
                    playOsc("sine", 1046.5, 1052.0, 0.85, 0.24, 0.26, 0.02);
                    playNoise(0.85, 0.36, "bandpass", 650, 180, 0.9, 0, 0.01);
                    break;
                }

                case "crate_break": {
                    // Impacto seco + estilhaço de caixa/pedra + brilho cristalino revelando esfera
                    try {
                        playOsc("sine", 155 * pitchJitter, 42, 0.18, 0.44, 0, 0.002);
                        playOsc("sawtooth", 340 * pitchJitter, 110, 0.14, 0.20, 0, 0.002, { type: "bandpass", fStart: 1200, fEnd: 320, q: 1.4 });
                        playNoise(0.16, 0.30, "bandpass", 1700, 420, 1.1, 0, 0.002);
                        playOsc("sine", 987.77 * pitchJitter, 1479.98 * pitchJitter, 0.22, 0.20, 0.05, 0.004);
                        playOsc("triangle", 1318.5 * pitchJitter, 1975.5 * pitchJitter, 0.20, 0.14, 0.08, 0.004);
                    } catch (crateBreakErr) {
                        console.warn("[DA.audio] crate_break warning:", crateBreakErr);
                    }
                    break;
                }

                case "crate_empty": {
                    // Baque oco de isca falsa + sopro abafado de poeira
                    try {
                        playOsc("triangle", 145 * pitchJitter, 58, 0.14, 0.32, 0, 0.003);
                        playOsc("sine", 210 * pitchJitter, 84, 0.12, 0.22, 0.02, 0.003);
                        playNoise(0.18, 0.22, "bandpass", 680, 220, 1.3, 0, 0.004);
                    } catch (crateEmptyErr) {
                        console.warn("[DA.audio] crate_empty warning:", crateEmptyErr);
                    }
                    break;
                }

                case "radar_ping": {
                    // Bip eletrônico icônico do Radar do Dragão da Bulma
                    try {
                        playOsc("sine", 1760 * pitchJitter, 1840 * pitchJitter, 0.085, 0.20, 0, 0.002);
                        playOsc("triangle", 1760 * pitchJitter, 1790 * pitchJitter, 0.11, 0.12, 0.06, 0.003);
                    } catch (radarPingErr) {
                        console.warn("[DA.audio] radar_ping warning:", radarPingErr);
                    }
                    break;
                }

                case "wish_select": {
                    // Acorde místico dourado triunfante ao confirmar um dos 3 desejos
                    try {
                        playOsc("sine", 523.25 * pitchJitter, 528, 0.28, 0.22, 0, 0.004);
                        playOsc("sine", 659.25 * pitchJitter, 664, 0.30, 0.20, 0.04, 0.004);
                        playOsc("triangle", 783.99 * pitchJitter, 790, 0.34, 0.20, 0.08, 0.004);
                        playOsc("sine", 1046.5 * pitchJitter, 1060, 0.44, 0.24, 0.12, 0.006);
                    } catch (wishSelectErr) {
                        console.warn("[DA.audio] wish_select warning:", wishSelectErr);
                    }
                    break;
                }

                case "balls_scatter": {
                    // 7 pulsos luminosos rápidos em escala ascendente + vento místico subindo ao céu
                    try {
                        const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.5];
                        for (let idx = 0; idx < notes.length; idx++) {
                            playOsc("sine", notes[idx] * pitchJitter, notes[idx] * 1.12 * pitchJitter, 0.16, 0.16, idx * 0.048, 0.004);
                        }
                        playNoise(0.55, 0.22, "bandpass", 900, 3200, 1.4, 0.02, 0.01);
                    } catch (ballsScatterErr) {
                        console.warn("[DA.audio] balls_scatter warning:", ballsScatterErr);
                    }
                    break;
                }

                case "jetpack_thrust": {
                    // Propulsão mecânica / foguete (Jetpack Capsule, RR, Botas a Jato, Robô Pilaf)
                    try {
                        playNoise(0.18, 0.24, "bandpass", 680, 1450, 1.3, 0, 0.004);
                        playOsc("sawtooth", 110 * pitchJitter, 210 * pitchJitter, 0.14, 0.14, 0, 0.004);
                        playOsc("triangle", 260 * pitchJitter, 160, 0.12, 0.11, 0.02, 0.003);
                    } catch (jetpackErr) {
                        console.warn("[DA.audio] jetpack_thrust warning:", jetpackErr);
                    }
                    break;
                }

                case "sword_slash": {
                    // Corte metálico afiado (Katana de Yajirobe e Lâmina Oculta de Cyborg Tao)
                    try {
                        playNoise(0.11, 0.28, "highpass", 2400, 5600, 1.8, 0, 0.002);
                        playOsc("triangle", 1680 * pitchJitter, 420 * pitchJitter, 0.11, 0.18, 0, 0.002);
                        playOsc("sine", 2450 * pitchJitter, 1180, 0.09, 0.12, 0.015, 0.002);
                    } catch (swordErr) {
                        console.warn("[DA.audio] sword_slash warning:", swordErr);
                    }
                    break;
                }

                case "telekinesis_freeze": {
                    // Onda psíquica cristalina (Chaos e General Blue)
                    try {
                        playOsc("sine", 980 * pitchJitter, 1560 * pitchJitter, 0.24, 0.18, 0, 0.004);
                        playOsc("sine", 1420 * pitchJitter, 740, 0.28, 0.14, 0.03, 0.005);
                        playOsc("triangle", 620 * pitchJitter, 890, 0.22, 0.12, 0.05, 0.004);
                    } catch (telekinesisErr) {
                        console.warn("[DA.audio] telekinesis_freeze warning:", telekinesisErr);
                    }
                    break;
                }

                case "tag_switch": {
                    // Troca de Dupla: Z-Vanish duplo + chime cristalino ascendente
                    playOsc("sine", 220 * pitchJitter, 64, 0.08, 0.44, 0, 0.002);
                    playOsc("triangle", 760 * pitchJitter, 1520, 0.11, 0.24, 0.01, 0.003);
                    playOsc("sine", 1180 * pitchJitter, 1760, 0.12, 0.18, 0.05, 0.003);
                    playNoise(0.06, 0.22, "bandpass", 2400, 1050, 1.5, 0, 0.002);
                    break;
                }

                case "partner_assist": {
                    // Assistência de Parceiro: chamado energético de dois pulsos + estalo de teleporte
                    playOsc("sine", 320 * pitchJitter, 880, 0.09, 0.30, 0, 0.002);
                    playOsc("triangle", 960 * pitchJitter, 1440, 0.10, 0.24, 0.04, 0.002);
                    playOsc("sine", 540 * pitchJitter, 1080, 0.13, 0.22, 0.06, 0.003);
                    playNoise(0.07, 0.20, "highpass", 1800, 3200, 1.4, 0, 0.002);
                    break;
                }

                case "fusion_start": {
                    // Início da Fusão: dois feixes harmônicos convergindo + crescendo energético
                    try {
                        playOsc("sine", 110 * pitchJitter, 220 * pitchJitter, 0.55, 0.36, 0, 0.012);
                        playOsc("triangle", 392 * pitchJitter, 784 * pitchJitter, 0.62, 0.22, 0.03, 0.015);
                        playOsc("sine", 523.25 * pitchJitter, 1046.5 * pitchJitter, 0.65, 0.22, 0.08, 0.018);
                        playOsc("sawtooth", 185 * pitchJitter, 620 * pitchJitter, 0.58, 0.16, 0.04, 0.02, { type: "lowpass", fStart: 540, fEnd: 2600 });
                        playNoise(0.55, 0.24, "bandpass", 520, 2200, 1.3, 0.02, 0.02);
                    } catch (fusionStartErr) {
                        console.warn("[DA.audio] fusion_start warning:", fusionStartErr);
                    }
                    break;
                }

                case "fusion_flash": {
                    // Clarão da Fusão completa: impacto grave + acorde cristalino triunfante
                    try {
                        playOsc("sine", 140 * pitchJitter, 42, 0.42, 0.54, 0, 0.003);
                        playOsc("sine", 523.25 * pitchJitter, 528, 0.46, 0.24, 0.01, 0.005);
                        playOsc("triangle", 659.25 * pitchJitter, 665, 0.48, 0.20, 0.025, 0.005);
                        playOsc("sine", 783.99 * pitchJitter, 790, 0.52, 0.20, 0.04, 0.005);
                        playOsc("sine", 1046.5 * pitchJitter, 1054, 0.58, 0.24, 0.06, 0.006);
                        playNoise(0.36, 0.34, "highpass", 1600, 3800, 1.0, 0, 0.003);
                    } catch (fusionFlashErr) {
                        console.warn("[DA.audio] fusion_flash warning:", fusionFlashErr);
                    }
                    break;
                }

                case "fusion_split": {
                    // Separação da Fusão: queda energética dupla + dispersão de ar
                    try {
                        playOsc("sine", 420 * pitchJitter, 68, 0.28, 0.40, 0, 0.003);
                        playOsc("sawtooth", 880 * pitchJitter, 190, 0.30, 0.20, 0.01, 0.004, { type: "lowpass", fStart: 2200, fEnd: 340 });
                        playOsc("triangle", 1180 * pitchJitter, 340, 0.24, 0.18, 0.03, 0.004);
                        playNoise(0.24, 0.28, "bandpass", 1900, 420, 1.1, 0, 0.003);
                    } catch (fusionSplitErr) {
                        console.warn("[DA.audio] fusion_split warning:", fusionSplitErr);
                    }
                    break;
                }

                case "countdown_tick": {
                    // Sino/gongo marcial seco da contagem regressiva (3 -> 2 -> 1)
                    const step = clampNum(Number(safeOpts.step || 3), 1, 3);
                    const baseFreq = (step === 1 ? 659.25 : (step === 2 ? 587.33 : 523.25)) * pitchJitter;
                    playOsc("sine", baseFreq, baseFreq * 0.985, 0.24, 0.30, 0, 0.003);
                    playOsc("triangle", baseFreq * 2.0, baseFreq * 1.96, 0.16, 0.16, 0.005, 0.003);
                    playNoise(0.045, 0.14, "bandpass", 1900, 900, 1.8, 0, 0.002);
                    break;
                }

                case "countdown_go": {
                    // Acorde enérgico de início de combate ("LUTAR!")
                    playOsc("sine", 135, 48, 0.24, 0.42, 0, 0.003);
                    playOsc("sine", 783.99 * pitchJitter, 788, 0.24, 0.24, 0, 0.004);
                    playOsc("triangle", 1046.5 * pitchJitter, 1054, 0.34, 0.26, 0.025, 0.004);
                    playOsc("sine", 1567.98 * pitchJitter, 1580, 0.28, 0.16, 0.04, 0.004);
                    playNoise(0.14, 0.20, "highpass", 1600, 3200, 1.2, 0, 0.003);
                    break;
                }

                case "ui_move": {
                    playOsc("sine", 660, 820, 0.036, 0.14, 0, 0.003);
                    break;
                }

                case "ui_confirm": {
                    playOsc("sine", 660, 680, 0.055, 0.18, 0, 0.003);
                    playOsc("triangle", 990, 1020, 0.095, 0.18, 0.045, 0.003);
                    break;
                }

                case "ginyu_pose": {
                    // Fanfarra heroica ascendente do Esquadrão Ginyu
                    try {
                        playOsc("triangle", 392 * pitchJitter, 405, 0.11, 0.24, 0, 0.004);
                        playOsc("triangle", 523.25 * pitchJitter, 540, 0.12, 0.26, 0.075, 0.004);
                        playOsc("sawtooth", 783.99 * pitchJitter, 810, 0.24, 0.20, 0.15, 0.005, { type: "lowpass", fStart: 2600, fEnd: 1400 });
                        playNoise(0.10, 0.16, "bandpass", 1600, 2800, 1.4, 0.06, 0.003);
                    } catch (ginyuPoseErr) {
                        console.warn("[DA.audio] ginyu_pose warning:", ginyuPoseErr);
                    }
                    break;
                }

                case "body_change": {
                    // Distorção espacial dramática da Troca de Corpos
                    try {
                        playOsc("sawtooth", 960 * pitchJitter, 180, 0.24, 0.28, 0, 0.004, { type: "bandpass", fStart: 2400, fEnd: 420, q: 2.0 });
                        playOsc("sine", 240 * pitchJitter, 1240, 0.34, 0.30, 0.06, 0.004);
                        playOsc("sine", 1420 * pitchJitter, 310, 0.28, 0.24, 0.14, 0.004);
                        playNoise(0.28, 0.24, "bandpass", 2200, 680, 1.8, 0.02, 0.004);
                    } catch (bodyChangeErr) {
                        console.warn("[DA.audio] body_change warning:", bodyChangeErr);
                    }
                    break;
                }

                case "time_freeze": {
                    // Paralisia Temporal de Guldo: queda sub-grave + eco cristalino desacelerando
                    try {
                        playOsc("sine", 180 * pitchJitter, 36, 0.38, 0.44, 0, 0.004);
                        playOsc("triangle", 1400 * pitchJitter, 420, 0.34, 0.24, 0.02, 0.004);
                        playOsc("sine", 980 * pitchJitter, 280, 0.30, 0.18, 0.10, 0.004);
                        playNoise(0.22, 0.18, "highpass", 2800, 900, 1.5, 0, 0.003);
                    } catch (timeFreezeErr) {
                        console.warn("[DA.audio] time_freeze warning:", timeFreezeErr);
                    }
                    break;
                }

                case "energy_absorb": {
                    // Sucção cibernética / absorção de luz e Ki
                    try {
                        playOsc("sine", 280 * pitchJitter, 1320, 0.20, 0.26, 0, 0.003);
                        playOsc("triangle", 560 * pitchJitter, 1980, 0.22, 0.20, 0.015, 0.003);
                        playNoise(0.12, 0.15, "highpass", 1400, 3200, 1.8, 0, 0.003);
                    } catch (energyAbsorbErr) {
                        console.warn("[DA.audio] energy_absorb warning:", energyAbsorbErr);
                    }
                    break;
                }

                case "ssj4_roar": {
                    // Rugido primal Super Saiyajin 4 (v14.5)
                    try {
                        playOsc("sawtooth", 140 * pitchJitter, 75, 0.24, 0.34, 0, 0.005, { type: "lowpass", fStart: 920, fEnd: 460, q: 1.2 });
                        playOsc("sawtooth", 84 * pitchJitter, 195, 0.32, 0.30, 0.12, 0.008, { type: "bandpass", fStart: 540, fEnd: 1200, q: 1.4 });
                        playOsc("sine", 110 * pitchJitter, 42, 0.40, 0.42, 0.02, 0.004);
                        playNoise(0.38, 0.26, "bandpass", 650, 1350, 1.4, 0.04, 0.006);
                    } catch (ssj4RoarErr) {
                        console.warn("[DA.audio] ssj4_roar warning:", ssj4RoarErr);
                    }
                    break;
                }

                case "ice_freeze": {
                    // Nevoeiro Glacial de Eis Shenron (estalo cristalino + rajada criogênica) (v14.5)
                    try {
                        playOsc("sine", 1620 * pitchJitter, 2420, 0.16, 0.22, 0, 0.002);
                        playOsc("triangle", 2240 * pitchJitter, 1080, 0.22, 0.20, 0.04, 0.002);
                        playOsc("sine", 1340 * pitchJitter, 680, 0.26, 0.14, 0.09, 0.003);
                        playNoise(0.24, 0.22, "highpass", 2800, 1400, 2.0, 0, 0.003);
                    } catch (iceFreezeErr) {
                        console.warn("[DA.audio] ice_freeze warning:", iceFreezeErr);
                    }
                    break;
                }

                case "negative_energy": {
                    // Energia Negativa dos Dragões Malignos (pulso sombrio dissonante) (v14.5)
                    try {
                        playOsc("sawtooth", 92 * pitchJitter, 58, 0.28, 0.28, 0, 0.004, { type: "lowpass", fStart: 520, fEnd: 180, q: 1.8 });
                        playOsc("square", 98 * pitchJitter, 63, 0.26, 0.16, 0.01, 0.004, { type: "lowpass", fStart: 480, fEnd: 160, q: 1.6 });
                        playOsc("sine", 145 * pitchJitter, 44, 0.26, 0.30, 0, 0.003);
                        playNoise(0.18, 0.16, "bandpass", 420, 160, 1.5, 0, 0.004);
                    } catch (negEnergyErr) {
                        console.warn("[DA.audio] negative_energy warning:", negEnergyErr);
                    }
                    break;
                }

                default:
                    return false;
            }
            return true;
        } catch (err) {
            console.warn("[DA.audio] playProceduralSfx warning:", err);
            return false;
        }
    }

    // ==========================================
    // LOOPS CONTÍNUOS (KI CHARGE & BEAM CLASH)
    // ==========================================
    function ensureKiLoopNodes() {
        if (kiLoopNodes || !audioCtx || !compressorNode) return kiLoopNodes;

        const oscBase = audioCtx.createOscillator();
        const oscHarm = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();

        oscBase.type = "sawtooth";
        oscBase.frequency.value = 110;
        oscHarm.type = "triangle";
        oscHarm.frequency.value = 220;

        filter.type = "lowpass";
        filter.frequency.value = 420;
        filter.Q.value = 2.4;

        gain.gain.value = 0;

        oscBase.connect(filter);
        oscHarm.connect(filter);
        filter.connect(gain);
        gain.connect(compressorNode);

        oscBase.start();
        oscHarm.start();

        kiLoopNodes = { oscBase, oscHarm, filter, gain };
        return kiLoopNodes;
    }

    function ensureClashLoopNodes() {
        if (clashLoopNodes || !audioCtx || !compressorNode) return clashLoopNodes;

        const oscA = audioCtx.createOscillator();
        const oscB = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();

        oscA.type = "sawtooth";
        oscA.frequency.value = 140;
        oscB.type = "sawtooth";
        oscB.frequency.value = 213;

        filter.type = "bandpass";
        filter.frequency.value = 720;
        filter.Q.value = 1.8;

        gain.gain.value = 0;

        oscA.connect(filter);
        oscB.connect(filter);
        filter.connect(gain);
        gain.connect(compressorNode);

        oscA.start();
        oscB.start();

        clashLoopNodes = { oscA, oscB, filter, gain };
        return clashLoopNodes;
    }

    function silenceLoop(nodes) {
        if (!nodes || !audioCtx) return;
        try {
            const now = audioCtx.currentTime;
            nodes.gain.gain.setTargetAtTime(0, now, 0.03);
        } catch (err) {
            try {
                nodes.gain.gain.value = 0;
            } catch (innerErr) {
                // Ignora erro ao silenciar loop
            }
        }
    }

    function updateAudioLoops(gameState) {
        try {
            if (!initialized) initAudio();

            const ESTADOS = DA.ESTADOS || {};
            const CARREGANDO_KI = ESTADOS.CARREGANDO_KI || "CARREGANDO_KI";

            const activeFight =
                Boolean(gameState) &&
                gameState.screen === "LUTANDO" &&
                !gameState.paused &&
                !gameState.matchOver &&
                !(gameState.countdown && gameState.countdown.active) &&
                !(gameState.story && gameState.story.active && gameState.story.dialogueActive);

            const p = gameState ? gameState.player : null;
            const e = gameState ? gameState.enemy : null;

            const pCharging = activeFight && p && !p.knockedOut && p.estado === CARREGANDO_KI;
            const eCharging = activeFight && e && !e.knockedOut && e.estado === CARREGANDO_KI;

            const pRatio = p && p.kiMax > 0 ? clampNum(p.ki / p.kiMax, 0, 1) : 0;
            const eRatio = e && e.kiMax > 0 ? clampNum(e.ki / e.kiMax, 0, 1) : 0;

            // Dispara brilho metálico breve quando qualquer lutador atinge 100% carregando Ki
            if (pCharging) {
                if (!prevKiFullP1 && pRatio >= 0.999) {
                    playSfx("ki_full");
                }
                prevKiFullP1 = pRatio >= 0.999;
            } else {
                prevKiFullP1 = pRatio >= 0.999;
            }

            if (eCharging) {
                if (!prevKiFullP2 && eRatio >= 0.999) {
                    playSfx("ki_full");
                }
                prevKiFullP2 = eRatio >= 0.999;
            } else {
                prevKiFullP2 = eRatio >= 0.999;
            }

            if (!audioCtx || audioCtx.state !== "running" || muted || masterVolume <= 0.0001 || !activeFight) {
                silenceLoop(kiLoopNodes);
                silenceLoop(clashLoopNodes);
                return;
            }

            const now = audioCtx.currentTime;

            // 1. Loop contínuo de Carregamento de Ki
            if (pCharging || eCharging) {
                const nodes = ensureKiLoopNodes();
                if (nodes) {
                    const ratio = pCharging && eCharging
                        ? Math.max(pRatio, eRatio)
                        : (pCharging ? pRatio : eRatio);
                    const baseFreq = 95 + ratio * 195;
                    const fltFreq = 360 + ratio * 760;
                    nodes.oscBase.frequency.setTargetAtTime(baseFreq, now, 0.04);
                    nodes.oscHarm.frequency.setTargetAtTime(baseFreq * 2.0, now, 0.04);
                    nodes.filter.frequency.setTargetAtTime(fltFreq, now, 0.04);
                    nodes.gain.gain.setTargetAtTime(0.14 + ratio * 0.07, now, 0.04);
                }
            } else {
                silenceLoop(kiLoopNodes);
            }

            // 2. Loop contínuo de Beam Clash
            const bc = gameState.beamClash;
            if (bc) {
                const nodes = ensureClashLoopNodes();
                if (nodes) {
                    const prog = clampNum(Number(bc.progress !== undefined ? bc.progress : 50), 0, 100);
                    const norm = prog / 100;
                    const tension = Math.abs(norm - 0.5) * 2; // 0 no centro, 1 perto do vencedor
                    const pulseMod = (bc.pulse || 0) * 28;
                    const freqA = 125 + norm * 115 + pulseMod;
                    const freqB = 190 + tension * 145 + pulseMod * 0.7;
                    const fltFreq = 580 + tension * 950 + pulseMod * 8;

                    nodes.oscA.frequency.setTargetAtTime(freqA, now, 0.04);
                    nodes.oscB.frequency.setTargetAtTime(freqB, now, 0.04);
                    nodes.filter.frequency.setTargetAtTime(fltFreq, now, 0.04);
                    nodes.gain.gain.setTargetAtTime(0.19 + tension * 0.06, now, 0.04);
                }
            } else {
                silenceLoop(clashLoopNodes);
            }
        } catch (err) {
            console.warn("[DA.audio] updateAudioLoops warning:", err);
        }
    }

    // ==========================================
    // MOTOR BGM COM CROSSFADE & FALLBACK AMBIENTE (v16.4)
    // ==========================================
    function getNowMs() {
        const perf = (typeof window !== "undefined" && window.performance)
            ? window.performance
            : (typeof performance !== "undefined" ? performance : null);
        return (perf && typeof perf.now === "function") ? perf.now() : Date.now();
    }

    function resolveBgmSrc(trackKey) {
        const key = String(trackKey || "menu").trim() || "menu";
        const ext = (typeof window !== "undefined" && window.DA_CUSTOM_AUDIO && typeof window.DA_CUSTOM_AUDIO === "object")
            ? window.DA_CUSTOM_AUDIO
            : null;
        const catalog = (DA.BGM_TRACKS && typeof DA.BGM_TRACKS === "object")
            ? DA.BGM_TRACKS
            : null;

        const customCandidates = [
            customAudioRegistry[`bgm_${key}`],
            customAudioRegistry[`bgm.${key}`],
            ext ? ext[`bgm_${key}`] : null,
            ext ? ext[`bgm.${key}`] : null,
            (ext && typeof ext.bgm === "object" && ext.bgm) ? ext.bgm[key] : null,
            ext && catalog && (key in catalog) ? ext[key] : null
        ];
        for (const src of customCandidates) {
            if (typeof src === "string" && src.trim()) {
                return src.trim();
            }
        }
        if (catalog && typeof catalog[key] === "string" && catalog[key].trim()) {
            return catalog[key].trim();
        }
        if (catalog && typeof catalog._fallback === "string" && catalog._fallback.trim()) {
            return catalog._fallback.trim();
        }
        return "assets/audio/bgm/arena_vale.mp3";
    }

    function clearDeckFadeTimer(deck) {
        if (deck && deck.fadeTimer) {
            try {
                clearInterval(deck.fadeTimer);
            } catch (err) {
                // Ignora erro de timer
            }
            deck.fadeTimer = null;
        }
    }

    function stopAndDisposeAudioElement(el) {
        if (!el) return;
        try {
            el.pause();
        } catch (err) {
            // Ignora
        }
        try {
            el.currentTime = 0;
        } catch (err) {
            // Ignora
        }
        try {
            el.removeAttribute("src");
            if (typeof el.load === "function") el.load();
        } catch (err) {
            // Ignora
        }
    }

    function fadeOutBgmDeck(deck, fadeSec = BGM_CROSSFADE_SEC) {
        if (!deck || !deck.el) return;
        clearDeckFadeTimer(deck);
        const el = deck.el;
        let startVol = 0;
        try {
            startVol = Number.isFinite(el.volume) ? el.volume : 0;
        } catch (err) {
            startVol = 0;
        }
        if (fadeSec <= 0.02 || startVol <= 0.002) {
            stopAndDisposeAudioElement(el);
            return;
        }
        const steps = Math.max(4, Math.round((fadeSec * 1000) / 30));
        let step = 0;
        const timer = setInterval(() => {
            step += 1;
            const ratio = Math.max(0, 1 - step / steps);
            try {
                el.volume = clampNum(startVol * ratio, 0, 1);
            } catch (err) {
                // Ignora
            }
            if (step >= steps) {
                clearInterval(timer);
                bgmFadeOutTimers = bgmFadeOutTimers.filter((t) => t !== timer);
                stopAndDisposeAudioElement(el);
            }
        }, 30);
        bgmFadeOutTimers.push(timer);
    }

    function fadeInBgmDeck(deck, fadeSec = BGM_CROSSFADE_SEC) {
        if (!deck || !deck.el) return;
        clearDeckFadeTimer(deck);
        const el = deck.el;
        if (fadeSec <= 0.02) {
            try {
                el.volume = getEffectiveBgmVolume();
                el.muted = muted;
            } catch (err) {
                // Ignora
            }
            return;
        }
        const steps = Math.max(4, Math.round((fadeSec * 1000) / 30));
        let step = 0;
        deck.fadeTimer = setInterval(() => {
            if (activeBgmDeck !== deck) {
                clearDeckFadeTimer(deck);
                return;
            }
            step += 1;
            const ratio = clampNum(step / steps, 0, 1);
            try {
                el.volume = clampNum(getEffectiveBgmVolume() * ratio, 0, 1);
                el.muted = muted;
            } catch (err) {
                // Ignora
            }
            if (step >= steps) {
                clearDeckFadeTimer(deck);
            }
        }, 30);
    }

    function getAmbientChordForTrack(trackKey) {
        const key = String(trackKey || "menu");
        if (key === "menu") return [130.81, 196.00]; // C3 + G3 (atmosférico heroico)
        if (key === "namek" || key === "namekusei" || key === "namek_chamas" || key === "namekusei_chamas") {
            return [146.83, 220.00]; // D3 + A3
        }
        if (key === "planeta_supremo" || key === "sala_tempo") {
            return [164.81, 246.94]; // E3 + B3
        }
        if (key === "torneio_poder" || key === "jogos_cell") {
            return [110.00, 164.81]; // A2 + E3
        }
        return [123.47, 185.00]; // B2 + F#3
    }

    function stopProceduralBgm() {
        if (!bgmProceduralNodes) return;
        const nodes = bgmProceduralNodes;
        bgmProceduralNodes = null;
        if (nodes.pulseTimer) {
            try {
                clearInterval(nodes.pulseTimer);
            } catch (err) {
                // Ignora
            }
        }
        try {
            if (audioCtx && nodes.gain) {
                const now = audioCtx.currentTime;
                nodes.gain.gain.cancelScheduledValues(now);
                nodes.gain.gain.setTargetAtTime(0.0001, now, 0.08);
            }
        } catch (err) {
            // Ignora
        }
        setTimeout(() => {
            try { nodes.oscA.stop(); } catch (err) {}
            try { nodes.oscB.stop(); } catch (err) {}
            try { nodes.oscA.disconnect(); } catch (err) {}
            try { nodes.oscB.disconnect(); } catch (err) {}
            try { nodes.filter.disconnect(); } catch (err) {}
            try { nodes.gain.disconnect(); } catch (err) {}
        }, 220);
    }

    function startProceduralBgm(trackKey) {
        stopProceduralBgm();
        const ctx = ensureAudioGraph();
        if (!ctx || ctx.state !== "running") return false;
        try {
            const [f1, f2] = getAmbientChordForTrack(trackKey);
            const oscA = ctx.createOscillator();
            const oscB = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();

            oscA.type = "triangle";
            oscA.frequency.value = f1;
            oscB.type = "sine";
            oscB.frequency.value = f2;

            filter.type = "lowpass";
            filter.frequency.value = 340;
            filter.Q.value = 0.8;

            const targetGain = muted ? 0 : clampNum(bgmVolume * bgmDuckFactor * 0.11, 0, 0.25);
            const now = ctx.currentTime;
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(Math.max(0.0001, targetGain), now + 0.55);

            oscA.connect(filter);
            oscB.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            oscA.start(now);
            oscB.start(now);

            let phase = 0;
            const pulseTimer = setInterval(() => {
                if (!bgmProceduralNodes || !audioCtx || audioCtx.state !== "running") return;
                phase = (phase + 1) % 4;
                const modFreq = 320 + (phase === 2 ? 120 : phase * 30);
                try {
                    filter.frequency.setTargetAtTime(modFreq, audioCtx.currentTime, 0.35);
                } catch (err) {
                    // Ignora
                }
            }, 1400);

            bgmProceduralNodes = { oscA, oscB, filter, gain, pulseTimer };
            bgmStatusInfo = { state: "procedural", trackKey: trackKey || "menu", src: null };
            return true;
        } catch (err) {
            return false;
        }
    }

    function playBgm(trackKey = "menu", opts = {}) {
        try {
            if (!initialized) initAudio();
            const safeOpts = (opts && typeof opts === "object") ? opts : {};
            const key = String(trackKey || "menu").trim() || "menu";
            const src = resolveBgmSrc(key);

            if (!safeOpts.forcePreview && currentBgmKey === key && activeBgmDeck && activeBgmDeck.el) {
                applyBgmGain();
                return true;
            }

            currentBgmKey = key;
            stopProceduralBgm();

            if (activeBgmDeck) {
                fadeOutBgmDeck(activeBgmDeck, BGM_CROSSFADE_SEC);
                activeBgmDeck = null;
            }

            const externalOk = isExternalBgmEnabled();
            const canUseHtmlAudio = (typeof window !== "undefined") && (typeof window.Audio === "function");
            if (!externalOk || !canUseHtmlAudio || failedAudioUrls.has(src)) {
                bgmStatusInfo = {
                    state: bgmProceduralFallback ? "procedural" : "silent",
                    trackKey: key,
                    src: externalOk ? src : null
                };
                if (bgmProceduralFallback || safeOpts.forcePreview) {
                    startProceduralBgm(key);
                }
                return false;
            }

            const el = new window.Audio();
            el.loop = true;
            el.preload = "auto";
            el.volume = 0;
            el.muted = muted;

            const deck = {
                key,
                src,
                el,
                targetVol: getEffectiveBgmVolume(),
                fadeTimer: null
            };
            activeBgmDeck = deck;

            const handleBgmError = () => {
                failedAudioUrls.add(src);
                if (activeBgmDeck === deck) {
                    clearDeckFadeTimer(deck);
                    activeBgmDeck = null;
                }
                stopAndDisposeAudioElement(el);
                if (currentBgmKey === key) {
                    bgmStatusInfo = {
                        state: bgmProceduralFallback ? "procedural" : "silent",
                        trackKey: key,
                        src
                    };
                    if (bgmProceduralFallback || safeOpts.forcePreview) {
                        startProceduralBgm(key);
                    }
                }
            };

            el.addEventListener("error", handleBgmError, { once: true });
            el.src = src;

            const playRes = el.play();
            if (playRes && typeof playRes.then === "function") {
                playRes
                    .then(() => {
                        if (activeBgmDeck !== deck) {
                            stopAndDisposeAudioElement(el);
                            return;
                        }
                        el.removeEventListener("error", handleBgmError);
                        bgmStatusInfo = { state: "ready", trackKey: key, src };
                        fadeInBgmDeck(deck, BGM_CROSSFADE_SEC);
                    })
                    .catch((err) => {
                        el.removeEventListener("error", handleBgmError);
                        const errName = err && err.name ? String(err.name) : "";
                        if (errName === "NotAllowedError" && !userGestureUnlocked) {
                            if (activeBgmDeck === deck) {
                                clearDeckFadeTimer(deck);
                                activeBgmDeck = null;
                            }
                            stopAndDisposeAudioElement(el);
                            pendingBgmTrackKey = key;
                            bgmStatusInfo = { state: "pending_unlock", trackKey: key, src };
                            return;
                        }
                        handleBgmError();
                    });
            } else {
                el.removeEventListener("error", handleBgmError);
                bgmStatusInfo = { state: "ready", trackKey: key, src };
                fadeInBgmDeck(deck, BGM_CROSSFADE_SEC);
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    function stopBgm(fadeSec = 0.45) {
        currentBgmKey = null;
        pendingBgmTrackKey = null;
        stopProceduralBgm();
        if (activeBgmDeck) {
            fadeOutBgmDeck(activeBgmDeck, fadeSec);
            activeBgmDeck = null;
        }
        bgmStatusInfo = { state: "idle", trackKey: null, src: null };
        return true;
    }

    // ==========================================
    // MOTOR DE VOZES: LOCUTOR & NARRADOR DE SAGAS (v16.4)
    // ==========================================
    function setBgmDucking(active) {
        bgmDuckFactor = active ? BGM_DUCK_FACTOR : 1.0;
        applyBgmGain();
    }

    function isSimSpeedAccelerated() {
        try {
            const gs = DA.gameState;
            return Boolean(gs && Number(gs.simSpeed || 1) > 1);
        } catch (err) {
            return false;
        }
    }

    function getActiveVoiceLanguage() {
        try {
            if (typeof DA.getLanguage === "function") {
                return DA.getLanguage() === "en" ? "en" : "pt-BR";
            }
        } catch (err) {
            // Fallback seguro
        }
        return "pt-BR";
    }

    function pickLocalizedVoiceEntry(entry, lang) {
        if (!entry) return null;
        if (typeof entry === "string" && entry.trim()) return entry.trim();
        if (typeof entry === "object") {
            const candidate = entry[lang] || entry["pt-BR"] || entry["en"];
            if (typeof candidate === "string" && candidate.trim()) {
                return candidate.trim();
            }
        }
        return null;
    }

    function resolveVoiceSrc(kind, key) {
        const lang = getActiveVoiceLanguage();
        const ext = (typeof window !== "undefined" && window.DA_CUSTOM_VOICE && typeof window.DA_CUSTOM_VOICE === "object")
            ? window.DA_CUSTOM_VOICE
            : null;
        if (ext) {
            const customCandidates = [
                ext[`${kind}.${key}`],
                ext[`${kind}_${key}`],
                (ext[kind] && typeof ext[kind] === "object") ? ext[kind][key] : null,
                ext[key]
            ];
            for (const c of customCandidates) {
                const resolved = pickLocalizedVoiceEntry(c, lang);
                if (resolved) return resolved;
            }
        }

        const catalog = (DA.VOICE_CLIPS && typeof DA.VOICE_CLIPS === "object")
            ? DA.VOICE_CLIPS[kind]
            : null;
        if (catalog && catalog[key]) {
            const resolved = pickLocalizedVoiceEntry(catalog[key], lang);
            if (resolved) return resolved;
        }

        return `assets/audio/voice/${kind}/${lang}/${key}.mp3`;
    }

    function stopVoice(kindFilter = null) {
        if (kindFilter && activeVoiceKind !== kindFilter) return false;
        const el = activeVoiceEl;
        activeVoiceEl = null;
        activeVoiceKind = null;
        activeVoiceKey = null;
        if (el) {
            stopAndDisposeAudioElement(el);
        }
        setBgmDucking(false);
        return true;
    }

    function stopNarration() {
        return stopVoice("narrator");
    }

    function playVoicePreviewFallbackChime() {
        const ctx = ensureAudioGraph();
        if (!ctx || ctx.state !== "running" || muted || voiceVolume <= 0.0001) return false;
        try {
            const now = ctx.currentTime;
            const g = ctx.createGain();
            const o1 = ctx.createOscillator();
            const o2 = ctx.createOscillator();
            o1.type = "triangle";
            o1.frequency.setValueAtTime(523.25, now);
            o2.type = "triangle";
            o2.frequency.setValueAtTime(659.25, now + 0.09);
            const peak = clampNum(voiceVolume * 0.14, 0.01, 0.22);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(peak, now + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
            o1.connect(g);
            o2.connect(g);
            g.connect(ctx.destination);
            o1.start(now);
            o1.stop(now + 0.12);
            o2.start(now + 0.09);
            o2.stop(now + 0.30);
            return true;
        } catch (err) {
            return false;
        }
    }

    function playVoiceClip(kind, key, opts = {}) {
        try {
            if (!key) return false;
            if (!initialized) initAudio();
            const safeOpts = (opts && typeof opts === "object") ? opts : {};
            if (muted || voiceVolume <= 0.0001) return false;
            if (!safeOpts.forcePreview && isSimSpeedAccelerated()) return false;

            const externalOk = isExternalVoiceEnabled();
            const src = resolveVoiceSrc(kind, key);
            const canUseHtmlAudio = (typeof window !== "undefined") && (typeof window.Audio === "function");
            if (!externalOk || !canUseHtmlAudio || failedAudioUrls.has(src)) {
                if (safeOpts.forcePreview) {
                    playVoicePreviewFallbackChime();
                }
                return false;
            }

            // Cancela voz anterior (ou narração anterior) antes de iniciar nova fala
            stopVoice();

            const el = new window.Audio();
            el.preload = "auto";
            el.volume = clampNum(voiceVolume, 0, 1);
            el.muted = muted;
            activeVoiceEl = el;
            activeVoiceKind = kind;
            activeVoiceKey = key;

            const cleanup = (markFailed = false) => {
                if (markFailed) failedAudioUrls.add(src);
                if (activeVoiceEl === el) {
                    activeVoiceEl = null;
                    activeVoiceKind = null;
                    activeVoiceKey = null;
                    setBgmDucking(false);
                }
                stopAndDisposeAudioElement(el);
                if (markFailed && safeOpts.forcePreview) {
                    playVoicePreviewFallbackChime();
                }
            };

            el.addEventListener("ended", () => cleanup(false), { once: true });
            el.addEventListener("error", () => cleanup(true), { once: true });
            el.src = src;

            setBgmDucking(true);
            const playRes = el.play();
            if (playRes && typeof playRes.then === "function") {
                playRes.catch((err) => {
                    const errName = err && err.name ? String(err.name) : "";
                    cleanup(errName !== "NotAllowedError");
                });
            }
            return true;
        } catch (err) {
            setBgmDucking(false);
            return false;
        }
    }

    function playAnnouncer(clipKey, opts = {}) {
        try {
            if (!clipKey) return false;
            if (!initialized) initAudio();
            const safeOpts = (opts && typeof opts === "object") ? opts : {};
            if (muted || voiceVolume <= 0.0001) return false;
            if (!safeOpts.forcePreview && isSimSpeedAccelerated()) return false;

            const nowMs = getNowMs();
            const key = String(clipKey).trim();
            if (!safeOpts.forcePreview) {
                const prevKeyAt = lastAnnouncerByKey[key] || 0;
                if (nowMs - prevKeyAt < ANNOUNCER_KEY_COOLDOWN_MS) return false;
                const bypassGlobal = key === "ko" || key === "victory";
                if (!bypassGlobal && (nowMs - lastAnnouncerGlobalAt < ANNOUNCER_GLOBAL_COOLDOWN_MS)) {
                    return false;
                }
                lastAnnouncerByKey[key] = nowMs;
                lastAnnouncerGlobalAt = nowMs;
            }

            return playVoiceClip("announcer", key, safeOpts);
        } catch (err) {
            return false;
        }
    }

    function playSagaNarration(sagaId, opts = {}) {
        try {
            if (!sagaId) return false;
            if (!initialized) initAudio();
            const safeOpts = (opts && typeof opts === "object") ? opts : {};
            if (!safeOpts.forcePreview && !narratorEnabled) return false;
            if (muted || voiceVolume <= 0.0001) return false;
            if (!safeOpts.forcePreview && isSimSpeedAccelerated()) return false;

            stopNarration();
            return playVoiceClip("narrator", String(sagaId).trim(), safeOpts);
        } catch (err) {
            return false;
        }
    }

    initAudio();

    Object.assign(DA, {
        initAudio,
        playSfx,
        updateAudioLoops,
        playBgm,
        stopBgm,
        playAnnouncer,
        playSagaNarration,
        stopNarration,
        stopVoice,
        setBgmVolume,
        getBgmVolume,
        setVoiceVolume,
        getVoiceVolume,
        setSfxVolume,
        getSfxVolume,
        setNarratorEnabled,
        isNarratorEnabled,
        setBgmProceduralFallback,
        isBgmProceduralFallbackEnabled,
        setExternalAudioEnabled,
        isExternalAudioEnabled,
        getAudioSettings,
        getBgmStatus,
        setMasterVolume,
        getMasterVolume,
        toggleMute,
        setMuted,
        isMuted,
        getSfxKeys,
        getCustomAudioMap,
        setCustomAudio,
        clearCustomAudio,
        setCustomAudioMap
    });
})();
