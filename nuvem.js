(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});

    // ==========================================
    // MÓDULO DE NUVEM OPCIONAL SUPABASE (v17.2)
    // Auth + Sync Multi-Dispositivo + Telemetria Anonimizada
    // 100% compatível com file:// e PWA Offline (Modo Visitante Silencioso)
    // ==========================================
    const SESSION_STORAGE_KEY = "da_cloud_session_v1";
    const CONFIG_STORAGE_KEY = DA.CLOUD_CONFIG_STORAGE_KEY || "da_cloud_cfg_v1";
    const DEFAULT_SEAL_ORDER = { bronze: 1, prata: 2, ouro: 3, rubi: 4 };

    function safeJsonParse(raw) {
        if (!raw || typeof raw !== "string") return null;
        try {
            return JSON.parse(raw);
        } catch (err) {
            return null;
        }
    }

    function getLocalStorage() {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                return window.localStorage;
            }
        } catch (err) {
            // Ignora ambiente sem localStorage
        }
        return null;
    }

    function getConfig() {
        const winCfg = (typeof window !== "undefined" && window.DA_CLOUD_CONFIG && typeof window.DA_CLOUD_CONFIG === "object")
            ? window.DA_CLOUD_CONFIG
            : {};
        let url = typeof winCfg.url === "string" ? winCfg.url.trim() : "";
        let anonKey = typeof winCfg.anonKey === "string" ? winCfg.anonKey.trim() : "";
        let telemetryEnabled = winCfg.telemetryEnabled !== false;

        const ls = getLocalStorage();
        if (ls) {
            const stored = safeJsonParse(ls.getItem(CONFIG_STORAGE_KEY));
            if (stored && typeof stored === "object") {
                if (typeof stored.url === "string" && stored.url.trim()) url = stored.url.trim();
                if (typeof stored.anonKey === "string" && stored.anonKey.trim()) anonKey = stored.anonKey.trim();
                if (typeof stored.telemetryEnabled === "boolean") telemetryEnabled = stored.telemetryEnabled;
            }
        }

        url = url.replace(/\/+$/, "");
        return { url, anonKey, telemetryEnabled };
    }

    function loadSession() {
        const ls = getLocalStorage();
        if (!ls) return null;
        const parsed = safeJsonParse(ls.getItem(SESSION_STORAGE_KEY));
        if (!parsed || typeof parsed !== "object" || !parsed.accessToken || !parsed.userId) {
            return null;
        }
        return {
            accessToken: String(parsed.accessToken),
            refreshToken: parsed.refreshToken ? String(parsed.refreshToken) : "",
            userId: String(parsed.userId),
            email: parsed.email ? String(parsed.email) : "",
            lastSyncAt: typeof parsed.lastSyncAt === "string" ? parsed.lastSyncAt : null
        };
    }

    let _session = loadSession();

    function saveSession(nextSession) {
        _session = nextSession
            ? {
                accessToken: String(nextSession.accessToken || ""),
                refreshToken: String(nextSession.refreshToken || ""),
                userId: String(nextSession.userId || ""),
                email: String(nextSession.email || ""),
                lastSyncAt: typeof nextSession.lastSyncAt === "string" ? nextSession.lastSyncAt : null
            }
            : null;
        const ls = getLocalStorage();
        if (ls) {
            try {
                if (_session && _session.accessToken && _session.userId) {
                    ls.setItem(SESSION_STORAGE_KEY, JSON.stringify(_session));
                } else {
                    ls.removeItem(SESSION_STORAGE_KEY);
                }
            } catch (err) {
                // Ignora erro de quota/acesso
            }
        }
        notifyCloudStateChange();
        return _session;
    }

    function notifyCloudStateChange() {
        if (typeof cloud.onStateChange === "function") {
            try {
                cloud.onStateChange(getSession());
            } catch (err) {
                // Isola erro de callback UI
            }
        }
    }

    function isConfigured() {
        const cfg = getConfig();
        return Boolean(cfg.url && cfg.anonKey);
    }

    function getSession() {
        if (!_session) return null;
        return {
            accessToken: _session.accessToken,
            refreshToken: _session.refreshToken,
            userId: _session.userId,
            email: _session.email,
            lastSyncAt: _session.lastSyncAt
        };
    }

    function isSignedIn() {
        return Boolean(isConfigured() && _session && _session.accessToken && _session.userId);
    }

    function getFetchFn() {
        if (typeof fetch === "function") return fetch;
        if (typeof window !== "undefined" && typeof window.fetch === "function") return window.fetch.bind(window);
        return null;
    }

    function isValidEmail(email) {
        const str = String(email || "").trim();
        return str.length >= 5 && str.includes("@") && str.includes(".", str.indexOf("@"));
    }

    function mergeCompletedEpisodes(localEp, remoteEp) {
        const out = {};
        const addSource = (src) => {
            if (!src || typeof src !== "object" || Array.isArray(src)) return;
            for (const [epId, val] of Object.entries(src)) {
                if (!val) continue;
                if (typeof val === "object") {
                    const prev = (out[epId] && typeof out[epId] === "object") ? out[epId] : {};
                    out[epId] = {
                        sideA: Boolean(prev.sideA || val.sideA),
                        sideB: Boolean(prev.sideB || val.sideB),
                        completed: Boolean(prev.completed || val.completed || (prev.sideA || val.sideA) || (prev.sideB || val.sideB))
                    };
                } else if (typeof out[epId] === "object" && out[epId]) {
                    out[epId].completed = true;
                } else {
                    out[epId] = true;
                }
            }
        };
        addSource(localEp);
        addSource(remoteEp);
        return out;
    }

    function mergeStoryProgress(localStory, remoteStory) {
        const l = (localStory && typeof localStory === "object") ? localStory : {};
        const r = (remoteStory && typeof remoteStory === "object") ? remoteStory : {};
        const completedEpisodes = mergeCompletedEpisodes(l.completedEpisodes, r.completedEpisodes);
        const completedDifficulties = {};
        const applyDiffs = (src) => {
            if (!src || typeof src !== "object" || Array.isArray(src)) return;
            for (const [epId, diff] of Object.entries(src)) {
                const n = Math.round(Number(diff));
                if (Number.isFinite(n) && n >= 1 && n <= 3) {
                    completedDifficulties[epId] = Math.max(completedDifficulties[epId] || 0, n);
                }
            }
        };
        applyDiffs(l.completedDifficulties);
        applyDiffs(r.completedDifficulties);
        return { completedEpisodes, completedDifficulties };
    }

    function mergeProfiles(localProfile, remoteProfile) {
        const emptyFn = typeof DA.createEmptyProfile === "function"
            ? DA.createEmptyProfile
            : () => ({
                version: 1,
                updatedAt: null,
                totalMatches: 0,
                wins: 0,
                losses: 0,
                curStreak: 0,
                bestStreak: 0,
                fighters: {},
                arenas: {},
                modes: {},
                seals: {},
                whatIfUnlocks: {},
                whatIfFreeMode: false,
                style: { physDmg: 0, kiDmg: 0, parries: 0, deflects: 0, balls: 0 },
                records: {
                    maxCombo: 0,
                    fastestWinSec: null,
                    perfectParriesTotal: 0,
                    beamClashesWon: 0,
                    fusionsTotal: 0,
                    wishesTotal: 0
                }
            });

        const l = Object.assign(emptyFn(), (localProfile && typeof localProfile === "object") ? localProfile : {});
        const r = Object.assign(emptyFn(), (remoteProfile && typeof remoteProfile === "object") ? remoteProfile : {});
        const sealOrder = DA.SEAL_ORDER || DEFAULT_SEAL_ORDER;

        const wins = Math.max(Math.floor(Number(l.wins) || 0), Math.floor(Number(r.wins) || 0));
        const losses = Math.max(Math.floor(Number(l.losses) || 0), Math.floor(Number(r.losses) || 0));
        const totalMatches = Math.max(
            Math.floor(Number(l.totalMatches) || 0),
            Math.floor(Number(r.totalMatches) || 0),
            wins + losses
        );
        const bestStreak = Math.max(Math.floor(Number(l.bestStreak) || 0), Math.floor(Number(r.bestStreak) || 0));

        const lTime = l.updatedAt ? Date.parse(l.updatedAt) : 0;
        const rTime = r.updatedAt ? Date.parse(r.updatedAt) : 0;
        const newerStreak = (Number.isFinite(rTime) && rTime > (Number.isFinite(lTime) ? lTime : 0))
            ? (Number(r.curStreak) || 0)
            : (Number(l.curStreak) || 0);
        const curStreak = Math.max(0, Math.min(bestStreak, Math.floor(newerStreak)));

        const fighters = {};
        const mergeFighterMap = (map) => {
            if (!map || typeof map !== "object") return;
            for (const [fid, st] of Object.entries(map)) {
                if (!st || typeof st !== "object") continue;
                const prev = fighters[fid] || { played: 0, wins: 0, dmg: 0 };
                fighters[fid] = {
                    played: Math.max(prev.played, Math.max(0, Math.floor(Number(st.played) || 0))),
                    wins: Math.max(prev.wins, Math.max(0, Math.floor(Number(st.wins) || 0))),
                    dmg: Math.max(prev.dmg, Math.max(0, Math.round(Number(st.dmg) || 0)))
                };
            }
        };
        mergeFighterMap(l.fighters);
        mergeFighterMap(r.fighters);

        const mergeCountMap = (m1, m2) => {
            const out = {};
            for (const src of [m1, m2]) {
                if (!src || typeof src !== "object") continue;
                for (const [k, v] of Object.entries(src)) {
                    const n = Math.max(0, Math.floor(Number(v) || 0));
                    if (n > 0) out[k] = Math.max(out[k] || 0, n);
                }
            }
            return out;
        };

        const seals = {};
        for (const src of [l.seals, r.seals]) {
            if (!src || typeof src !== "object") continue;
            for (const [fid, seal] of Object.entries(src)) {
                if (!sealOrder[seal]) continue;
                if ((sealOrder[seal] || 0) > (sealOrder[seals[fid]] || 0)) {
                    seals[fid] = seal;
                }
            }
        }

        const whatIfUnlocks = {};
        for (const src of [l.whatIfUnlocks, r.whatIfUnlocks]) {
            if (!src || typeof src !== "object") continue;
            for (const [cid, val] of Object.entries(src)) {
                if (val) whatIfUnlocks[cid] = true;
            }
        }

        const ls = l.style || {};
        const rs = r.style || {};
        const style = {
            physDmg: Math.max(Math.round(Number(ls.physDmg) || 0), Math.round(Number(rs.physDmg) || 0)),
            kiDmg: Math.max(Math.round(Number(ls.kiDmg) || 0), Math.round(Number(rs.kiDmg) || 0)),
            parries: Math.max(Math.floor(Number(ls.parries) || 0), Math.floor(Number(rs.parries) || 0)),
            deflects: Math.max(Math.floor(Number(ls.deflects) || 0), Math.floor(Number(rs.deflects) || 0)),
            balls: Math.max(Math.floor(Number(ls.balls) || 0), Math.floor(Number(rs.balls) || 0))
        };

        const lr = l.records || {};
        const rr = r.records || {};
        const fastCandidates = [Number(lr.fastestWinSec), Number(rr.fastestWinSec)].filter((v) => Number.isFinite(v) && v > 0);
        const records = {
            maxCombo: Math.max(Math.floor(Number(lr.maxCombo) || 0), Math.floor(Number(rr.maxCombo) || 0)),
            fastestWinSec: fastCandidates.length > 0 ? Number(Math.min(...fastCandidates).toFixed(1)) : null,
            perfectParriesTotal: Math.max(Math.floor(Number(lr.perfectParriesTotal) || 0), Math.floor(Number(rr.perfectParriesTotal) || 0)),
            beamClashesWon: Math.max(Math.floor(Number(lr.beamClashesWon) || 0), Math.floor(Number(rr.beamClashesWon) || 0)),
            fusionsTotal: Math.max(Math.floor(Number(lr.fusionsTotal) || 0), Math.floor(Number(rr.fusionsTotal) || 0)),
            wishesTotal: Math.max(Math.floor(Number(lr.wishesTotal) || 0), Math.floor(Number(rr.wishesTotal) || 0))
        };

        return {
            version: 1,
            updatedAt: new Date().toISOString(),
            totalMatches,
            wins,
            losses,
            curStreak,
            bestStreak,
            fighters,
            arenas: mergeCountMap(l.arenas, r.arenas),
            modes: mergeCountMap(l.modes, r.modes),
            seals,
            whatIfUnlocks,
            whatIfFreeMode: Boolean(l.whatIfFreeMode || r.whatIfFreeMode),
            style,
            records
        };
    }

    async function refreshAuthToken(cfg) {
        const fetchFn = getFetchFn();
        if (!fetchFn || !_session || !_session.refreshToken || !cfg.url || !cfg.anonKey) return false;
        try {
            const res = await fetchFn(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
                method: "POST",
                headers: {
                    "apikey": cfg.anonKey,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ refresh_token: _session.refreshToken })
            });
            if (!res.ok) return false;
            const data = await res.json();
            if (!data || !data.access_token) return false;
            saveSession({
                accessToken: data.access_token,
                refreshToken: data.refresh_token || _session.refreshToken,
                userId: (data.user && data.user.id) ? data.user.id : _session.userId,
                email: (data.user && data.user.email) ? data.user.email : _session.email,
                lastSyncAt: _session.lastSyncAt
            });
            return true;
        } catch (err) {
            return false;
        }
    }

    async function signUp(email, password) {
        if (!isConfigured()) {
            return { ok: false, skipped: true, error: "not_configured" };
        }
        const fetchFn = getFetchFn();
        if (!fetchFn) {
            return { ok: false, skipped: true, error: "fetch_unavailable" };
        }
        const cleanEmail = String(email || "").trim();
        const cleanPass = String(password || "");
        if (!isValidEmail(cleanEmail) || cleanPass.length < 6) {
            return { ok: false, error: "invalid_credentials" };
        }

        const cfg = getConfig();
        try {
            const res = await fetchFn(`${cfg.url}/auth/v1/signup`, {
                method: "POST",
                headers: {
                    "apikey": cfg.anonKey,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email: cleanEmail, password: cleanPass })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                return { ok: false, error: (data && (data.msg || data.error_description || data.error)) || `http_${res.status}` };
            }
            if (data && data.access_token && data.user && data.user.id) {
                saveSession({
                    accessToken: data.access_token,
                    refreshToken: data.refresh_token || "",
                    userId: data.user.id,
                    email: data.user.email || cleanEmail,
                    lastSyncAt: null
                });
                const syncRes = await syncProfile();
                return { ok: true, session: getSession(), synced: Boolean(syncRes && syncRes.ok) };
            }
            return { ok: true, needsConfirmation: true, email: cleanEmail };
        } catch (err) {
            return { ok: false, error: "network_error" };
        }
    }

    async function signIn(email, password) {
        if (!isConfigured()) {
            return { ok: false, skipped: true, error: "not_configured" };
        }
        const fetchFn = getFetchFn();
        if (!fetchFn) {
            return { ok: false, skipped: true, error: "fetch_unavailable" };
        }
        const cleanEmail = String(email || "").trim();
        const cleanPass = String(password || "");
        if (!isValidEmail(cleanEmail) || cleanPass.length < 6) {
            return { ok: false, error: "invalid_credentials" };
        }

        const cfg = getConfig();
        try {
            const res = await fetchFn(`${cfg.url}/auth/v1/token?grant_type=password`, {
                method: "POST",
                headers: {
                    "apikey": cfg.anonKey,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email: cleanEmail, password: cleanPass })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data || !data.access_token || !data.user || !data.user.id) {
                return { ok: false, error: (data && (data.error_description || data.msg || data.error)) || `http_${res.status}` };
            }
            saveSession({
                accessToken: data.access_token,
                refreshToken: data.refresh_token || "",
                userId: data.user.id,
                email: data.user.email || cleanEmail,
                lastSyncAt: null
            });
            const syncRes = await syncProfile();
            return { ok: true, session: getSession(), synced: Boolean(syncRes && syncRes.ok) };
        } catch (err) {
            return { ok: false, error: "network_error" };
        }
    }

    async function signOut() {
        const cfg = getConfig();
        const fetchFn = getFetchFn();
        const token = _session ? _session.accessToken : "";
        if (isConfigured() && fetchFn && token) {
            try {
                fetchFn(`${cfg.url}/auth/v1/logout`, {
                    method: "POST",
                    headers: {
                        "apikey": cfg.anonKey,
                        "Authorization": `Bearer ${token}`
                    }
                }).catch(() => {});
            } catch (err) {
                // Silencia erro de rede no logout
            }
        }
        // Mantém intacto da_profile_v1 e progresso local
        saveSession(null);
        return { ok: true };
    }

    async function syncProfile(localProfileOverride) {
        if (!isConfigured() || !isSignedIn()) {
            return { ok: false, skipped: true };
        }
        const fetchFn = getFetchFn();
        if (!fetchFn) {
            return { ok: false, skipped: true };
        }

        const cfg = getConfig();
        const getHeaders = () => ({
            "apikey": cfg.anonKey,
            "Authorization": `Bearer ${_session ? _session.accessToken : ""}`,
            "Content-Type": "application/json"
        });

        try {
            const queryUrl = `${cfg.url}/rest/v1/player_profiles?user_id=eq.${encodeURIComponent(_session.userId)}&select=profile_json,updated_at`;
            let getRes = await fetchFn(queryUrl, { method: "GET", headers: getHeaders() });

            if (getRes.status === 401 && await refreshAuthToken(cfg)) {
                getRes = await fetchFn(queryUrl, { method: "GET", headers: getHeaders() });
            }
            if (!getRes.ok) {
                return { ok: false, error: `http_${getRes.status}` };
            }

            const rows = await getRes.json().catch(() => []);
            const remoteRow = Array.isArray(rows) && rows[0] ? rows[0] : null;
            const remoteBundle = (remoteRow && remoteRow.profile_json && typeof remoteRow.profile_json === "object")
                ? remoteRow.profile_json
                : null;
            const remoteProf = (remoteBundle && remoteBundle.profile) ? remoteBundle.profile : remoteBundle;
            const remoteStory = (remoteBundle && remoteBundle.story) ? remoteBundle.story : null;

            const localProf = localProfileOverride || (typeof DA.getCareerProfile === "function" ? DA.getCareerProfile() : null);
            const mergedProf = mergeProfiles(localProf, remoteProf);
            if (typeof DA.evaluateWhatIfUnlocks === "function") {
                DA.evaluateWhatIfUnlocks(mergedProf);
            }

            const localStory = (DA.gameState && DA.gameState.story) ? DA.gameState.story : {};
            const mergedStory = mergeStoryProgress(localStory, remoteStory);

            const payloadBundle = {
                version: 1,
                profile: mergedProf,
                story: mergedStory
            };

            const displayName = (_session.email && _session.email.includes("@"))
                ? _session.email.split("@")[0]
                : "Warrior";

            const upsertRes = await fetchFn(`${cfg.url}/rest/v1/player_profiles`, {
                method: "POST",
                headers: Object.assign(getHeaders(), {
                    "Prefer": "resolution=merge-duplicates,return=minimal"
                }),
                body: JSON.stringify({
                    user_id: _session.userId,
                    display_name: displayName,
                    profile_json: payloadBundle,
                    updated_at: new Date().toISOString()
                })
            });

            if (!upsertRes.ok) {
                return { ok: false, error: `http_${upsertRes.status}` };
            }

            if (typeof DA.saveCareerProfile === "function") {
                DA.saveCareerProfile(mergedProf);
            }
            if (DA.gameState && DA.gameState.story) {
                DA.gameState.story.completedEpisodes = mergedStory.completedEpisodes;
                DA.gameState.story.completedDifficulties = mergedStory.completedDifficulties;
                if (typeof DA.saveStoryProgress === "function") {
                    DA.saveStoryProgress();
                }
            }

            const syncedAt = new Date().toISOString();
            if (_session) {
                saveSession(Object.assign({}, _session, { lastSyncAt: syncedAt }));
            }
            if (typeof DA.onProfileUpdated === "function") {
                try {
                    DA.onProfileUpdated({ profile: mergedProf });
                } catch (err) {
                    // Ignora erro de callback UI
                }
            }

            return { ok: true, profile: mergedProf, story: mergedStory, syncedAt };
        } catch (err) {
            return { ok: false, error: "network_error" };
        }
    }

    async function logMatchAnalytics(payload) {
        try {
            const cfg = getConfig();
            if (!cfg.url || !cfg.anonKey || !cfg.telemetryEnabled) {
                return { ok: false, skipped: true };
            }
            const fetchFn = getFetchFn();
            if (!fetchFn || !payload || typeof payload !== "object") {
                return { ok: false, skipped: true };
            }

            const numOrZero = (v) => {
                const n = Number(v);
                return (Number.isFinite(n) && n >= 0) ? n : 0;
            };

            const body = {
                versao: String(payload.versao || (DA.CONFIG && DA.CONFIG.VERSAO) || "v17.2").slice(0, 24),
                modo: String(payload.modo || "P1_VS_CPU").slice(0, 40),
                dificuldade: String(payload.dificuldade || "medio").slice(0, 24),
                arena_id: String(payload.arena_id || "tenkaichi").slice(0, 40),
                hp_bars: Math.max(1, Math.min(5, Math.round(Number(payload.hp_bars) || 2))),
                lutador_p1: String(payload.lutador_p1 || "goku_fim").slice(0, 64),
                lutador_p2: String(payload.lutador_p2 || "vegeta_z").slice(0, 64),
                vencedor: String(payload.vencedor || "P1").slice(0, 24),
                duracao_s: Number(numOrZero(payload.duracao_s).toFixed(1)),
                dano_p1: Math.round(numOrZero(payload.dano_p1)),
                dano_p2: Math.round(numOrZero(payload.dano_p2)),
                defesas_perfeitas: Math.round(numOrZero(payload.defesas_perfeitas)),
                escapes_combo: Math.round(numOrZero(payload.escapes_combo)),
                plataforma: payload.plataforma === "mobile_pwa" ? "mobile_pwa" : "desktop"
            };

            const bearer = (_session && _session.accessToken) ? _session.accessToken : cfg.anonKey;
            const res = await fetchFn(`${cfg.url}/rest/v1/match_analytics`, {
                method: "POST",
                headers: {
                    "apikey": cfg.anonKey,
                    "Authorization": `Bearer ${bearer}`,
                    "Content-Type": "application/json",
                    "Prefer": "return=minimal"
                },
                body: JSON.stringify(body)
            });

            return { ok: Boolean(res && res.ok) };
        } catch (err) {
            // Fire-and-forget silencioso: zero erros no console
            return { ok: false, error: "network_error" };
        }
    }

    const cloud = {
        SESSION_STORAGE_KEY,
        CONFIG_STORAGE_KEY,
        getConfig,
        isConfigured,
        getSession,
        isSignedIn,
        signUp,
        signIn,
        signOut,
        syncProfile,
        logMatchAnalytics,
        mergeProfiles,
        mergeStoryProgress,
        onStateChange: null
    };

    DA.cloud = cloud;
})();
