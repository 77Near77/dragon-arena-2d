(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});

    // ==========================================
    // MÓDULO DE REDE PEER-TO-PEER WEBRTC (v17.0)
    // PeerJS 1.5.4 + Fallback Offline Silencioso
    // ==========================================
    const ROOM_PREFIX = "da2d-room-";
    const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // Sem 0/O/1/I/L
    const ROOM_CODE_LENGTH = 5;
    const PING_INTERVAL_MS = 2000;
    const MAX_SFX_QUEUE = 24;

    function createDefaultLobbyState(mode) {
        return {
            mode: mode === "2v2_coop_online" ? "2v2_coop_online" : "1v1_online",
            hostFighterId: "goku_fim",
            guestFighterId: "vegeta_z",
            guestReady: false,
            arenaId: "tenkaichi",
            hpBars: 2,
            timer: 90,
            dropsEnabled: true,
            difficulty: "medio"
        };
    }

    function createEmptyRemoteInput() {
        return {
            moveX: 0,
            moveY: 0,
            j: false,
            k: false,
            u: false,
            i: false,
            o: false,
            q: false,
            l: false,
            guard: false,
            charge: false
        };
    }

    function createEmptyRemoteLatch() {
        return {
            j: false,
            k: false,
            u: false,
            i: false,
            o: false,
            q: false,
            l: false
        };
    }

    function isPeerJsLoaded() {
        return typeof window !== "undefined" && typeof window.Peer !== "undefined";
    }

    function round2(v) {
        const n = Number(v);
        if (!Number.isFinite(n)) return 0;
        return Math.round(n * 100) / 100;
    }

    function generateRoomCode() {
        let code = "";
        for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
            const idx = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
            code += ROOM_CODE_ALPHABET.charAt(idx);
        }
        return code;
    }

    let _peer = null;
    let _conn = null;
    let _pingTimer = null;
    let _manualDisconnect = false;
    const _listeners = Object.create(null);

    const net = {
        available: isPeerJsLoaded(),
        status: "offline", // 'offline' | 'creating' | 'waiting' | 'connecting' | 'connected' | 'disconnected' | 'error'
        role: null,        // null | 'host' | 'guest'
        mode: "1v1_online", // '1v1_online' | '2v2_coop_online'
        roomCode: "",
        pingMs: 0,
        lastError: null,
        lobbyState: createDefaultLobbyState("1v1_online"),
        remoteInput: createEmptyRemoteInput(),
        _remotePressedLatch: createEmptyRemoteLatch(),
        sfxQueue: [],
        latestSnapshot: null,
        _hasPendingSnapshot: false,
        _lastSnapshotSeq: 0,
        _snapshotSeq: 0,

        // Callbacks diretos opcionais (para UI/combate)
        onStatusChange: null,
        onLobbySync: null,
        onSnapshot: null,
        onMatchControl: null,
        onDisconnect: null,

        on(eventName, fn) {
            if (!eventName || typeof fn !== "function") return () => {};
            if (!_listeners[eventName]) _listeners[eventName] = [];
            if (!_listeners[eventName].includes(fn)) {
                _listeners[eventName].push(fn);
            }
            return () => net.off(eventName, fn);
        },

        off(eventName, fn) {
            const list = _listeners[eventName];
            if (!Array.isArray(list)) return;
            const idx = list.indexOf(fn);
            if (idx >= 0) list.splice(idx, 1);
        },

        generateRoomCode,

        resetRemoteInput() {
            const r = net.remoteInput;
            r.moveX = 0;
            r.moveY = 0;
            r.j = false;
            r.k = false;
            r.u = false;
            r.i = false;
            r.o = false;
            r.q = false;
            r.l = false;
            r.guard = false;
            r.charge = false;
            const l = net._remotePressedLatch;
            if (l) {
                l.j = false;
                l.k = false;
                l.u = false;
                l.i = false;
                l.o = false;
                l.q = false;
                l.l = false;
            }
        },

        queueSfx(sfxKey, opts) {
            if (!sfxKey || net.status !== "connected" || net.role !== "host") return false;
            if (!Array.isArray(net.sfxQueue)) net.sfxQueue = [];
            if (net.sfxQueue.length >= MAX_SFX_QUEUE) {
                net.sfxQueue.shift();
            }
            if (opts && typeof opts === "object") {
                const compactOpts = {};
                let hasOpt = false;
                for (const k of Object.keys(opts)) {
                    const val = opts[k];
                    if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
                        compactOpts[k] = val;
                        hasOpt = true;
                    }
                }
                net.sfxQueue.push(hasOpt ? { k: String(sfxKey), o: compactOpts } : String(sfxKey));
            } else {
                net.sfxQueue.push(String(sfxKey));
            }
            return true;
        },

        createRoom(mode = "1v1_online") {
            net.available = isPeerJsLoaded();
            if (!net.available) {
                net.status = "offline";
                return null;
            }

            teardownInternal(true);
            _manualDisconnect = false;

            const normalizedMode = mode === "2v2_coop_online" ? "2v2_coop_online" : "1v1_online";
            const code = generateRoomCode();
            net.role = "host";
            net.mode = normalizedMode;
            net.roomCode = code;
            net.pingMs = 0;
            net.lastError = null;
            net.lobbyState = createDefaultLobbyState(normalizedMode);
            net.resetRemoteInput();
            net.sfxQueue.length = 0;
            net.latestSnapshot = null;
            net._hasPendingSnapshot = false;
            net._snapshotSeq = 0;
            net._lastSnapshotSeq = 0;
            setStatus("creating", { roomCode: code, role: "host" });

            try {
                _peer = new window.Peer(ROOM_PREFIX + code);
            } catch (err) {
                net.lastError = err && err.message ? err.message : "Falha ao inicializar PeerJS.";
                setStatus("error", { error: net.lastError });
                return null;
            }

            _peer.on("open", () => {
                if (!_peer) return;
                if (net.status === "creating") {
                    setStatus("waiting", { roomCode: net.roomCode, role: "host" });
                }
            });

            _peer.on("connection", (conn) => {
                if (!conn) return;
                if (_conn && _conn.open) {
                    try {
                        conn.close();
                    } catch (err) {
                        // Ignora erro ao recusar segunda conexão
                    }
                    return;
                }
                attachConnection(conn);
            });

            _peer.on("disconnected", () => {
                if (_manualDisconnect) return;
                if (!_conn || !_conn.open) {
                    handleUnexpectedDisconnect("Desconectado do servidor de sinalização.");
                }
            });

            _peer.on("close", () => {
                if (_manualDisconnect) return;
                if (net.status !== "offline") {
                    handleUnexpectedDisconnect("Conexão encerrada.");
                }
            });

            _peer.on("error", (err) => {
                if (_manualDisconnect) return;
                net.lastError = err && err.message ? err.message : (err && err.type ? String(err.type) : "Erro de rede P2P.");
                const errInfo = { error: net.lastError, type: err && err.type ? err.type : null };
                setStatus("error", errInfo);
                emit("error", errInfo);
            });

            return code;
        },

        joinRoom(code) {
            net.available = isPeerJsLoaded();
            if (!net.available) {
                net.status = "offline";
                return false;
            }

            const cleanCode = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
            if (!cleanCode) {
                net.lastError = "Código de sala inválido.";
                setStatus("error", { error: net.lastError });
                return false;
            }

            teardownInternal(true);
            _manualDisconnect = false;

            net.role = "guest";
            net.roomCode = cleanCode;
            net.pingMs = 0;
            net.lastError = null;
            net.resetRemoteInput();
            net.sfxQueue.length = 0;
            net.latestSnapshot = null;
            net._hasPendingSnapshot = false;
            net._snapshotSeq = 0;
            net._lastSnapshotSeq = 0;
            setStatus("connecting", { roomCode: cleanCode, role: "guest" });

            try {
                _peer = new window.Peer();
            } catch (err) {
                net.lastError = err && err.message ? err.message : "Falha ao inicializar PeerJS.";
                setStatus("error", { error: net.lastError });
                return false;
            }

            _peer.on("open", () => {
                if (!_peer) return;
                try {
                    const conn = _peer.connect(ROOM_PREFIX + cleanCode, { reliable: true });
                    attachConnection(conn);
                } catch (err) {
                    net.lastError = err && err.message ? err.message : "Não foi possível conectar à sala.";
                    setStatus("error", { error: net.lastError });
                }
            });

            _peer.on("disconnected", () => {
                if (_manualDisconnect) return;
                if (!_conn || !_conn.open) {
                    handleUnexpectedDisconnect("Desconectado do servidor de sinalização.");
                }
            });

            _peer.on("close", () => {
                if (_manualDisconnect) return;
                if (net.status !== "offline") {
                    handleUnexpectedDisconnect("Conexão encerrada.");
                }
            });

            _peer.on("error", (err) => {
                if (_manualDisconnect) return;
                net.lastError = err && err.message ? err.message : (err && err.type ? String(err.type) : "Sala não encontrada ou erro de rede.");
                const errInfo = { error: net.lastError, type: err && err.type ? err.type : null };
                setStatus("error", errInfo);
                emit("error", errInfo);
            });

            return true;
        },

        updateLobby(partial) {
            if (!partial || typeof partial !== "object") return net.lobbyState;
            const allowedKeys = net.role === "guest"
                ? ["guestFighterId", "guestReady"]
                : ["mode", "hostFighterId", "guestFighterId", "guestReady", "arenaId", "hpBars", "timer", "dropsEnabled", "difficulty"];

            for (const key of allowedKeys) {
                if (Object.prototype.hasOwnProperty.call(partial, key) && partial[key] !== undefined) {
                    net.lobbyState[key] = partial[key];
                }
            }
            if (net.lobbyState.mode === "1v1_online" || net.lobbyState.mode === "2v2_coop_online") {
                net.mode = net.lobbyState.mode;
            }

            const payload = net.role === "guest"
                ? {
                    guestFighterId: net.lobbyState.guestFighterId,
                    guestReady: Boolean(net.lobbyState.guestReady)
                }
                : Object.assign({}, net.lobbyState);

            sendRaw({
                type: "lobby_sync",
                role: net.role,
                payload
            });

            emit("lobby_sync", net.lobbyState);
            if (typeof net.onLobbySync === "function") {
                try {
                    net.onLobbySync(net.lobbyState);
                } catch (err) {
                    // Ignora erro em callback externo
                }
            }
            return net.lobbyState;
        },

        sendInput(inputObj) {
            if (!inputObj || net.status !== "connected" || !_conn) return false;
            const mx = round2(inputObj.moveX !== undefined ? inputObj.moveX : (inputObj.mx || 0));
            const my = round2(inputObj.moveY !== undefined ? inputObj.moveY : (inputObj.my || 0));
            return sendRaw({
                type: "input",
                d: {
                    mx,
                    my,
                    j: inputObj.j ? 1 : 0,
                    k: inputObj.k ? 1 : 0,
                    u: inputObj.u ? 1 : 0,
                    i: inputObj.i ? 1 : 0,
                    o: inputObj.o ? 1 : 0,
                    q: inputObj.q ? 1 : 0,
                    l: inputObj.l ? 1 : 0,
                    g: (inputObj.guard || inputObj.defend) ? 1 : 0,
                    c: (inputObj.charge || inputObj.chargeKi) ? 1 : 0
                }
            });
        },

        sendSnapshot(snapshotObj) {
            if (!snapshotObj || net.status !== "connected" || net.role !== "host" || !_conn) return false;
            net._snapshotSeq += 1;
            const sfxBatch = Array.isArray(snapshotObj.sfxQueue)
                ? snapshotObj.sfxQueue.slice()
                : (Array.isArray(net.sfxQueue) ? net.sfxQueue.slice() : []);
            net.sfxQueue.length = 0;

            const payload = Object.assign({}, snapshotObj, {
                seq: net._snapshotSeq,
                sfxQueue: sfxBatch
            });
            return sendRaw({
                type: "state",
                d: payload
            });
        },

        sendMatchControl(action, payload) {
            if (!action || net.status !== "connected" || !_conn) return false;
            return sendRaw({
                type: "match_control",
                action: String(action),
                payload: payload !== undefined ? payload : null
            });
        },

        disconnect() {
            _manualDisconnect = true;
            teardownInternal(true);
            net.role = null;
            net.roomCode = "";
            net.pingMs = 0;
            net.lastError = null;
            net.resetRemoteInput();
            net.sfxQueue.length = 0;
            net.latestSnapshot = null;
            net._hasPendingSnapshot = false;
            net.lobbyState.guestReady = false;
            setStatus("offline", { manual: true });
        }
    };

    function emit(eventName, a, b) {
        const list = _listeners[eventName];
        if (!Array.isArray(list) || list.length === 0) return;
        const copy = list.slice();
        for (let i = 0; i < copy.length; i++) {
            try {
                copy[i](a, b);
            } catch (err) {
                // Isola erro de listener
            }
        }
    }

    function setStatus(nextStatus, info) {
        net.status = nextStatus;
        emit("status", nextStatus, info || null);
        if (typeof net.onStatusChange === "function") {
            try {
                net.onStatusChange(nextStatus, info || null);
            } catch (err) {
                // Ignora erro de callback
            }
        }
    }

    function stopPingLoop() {
        if (_pingTimer !== null) {
            clearInterval(_pingTimer);
            _pingTimer = null;
        }
    }

    function startPingLoop() {
        stopPingLoop();
        if (net.role !== "host") return;
        const sendPingNow = () => {
            if (net.status !== "connected" || !_conn) return;
            sendRaw({
                type: "ping",
                ts: Date.now(),
                pingMs: net.pingMs
            });
        };
        sendPingNow();
        _pingTimer = setInterval(sendPingNow, PING_INTERVAL_MS);
    }

    function sendRaw(packet) {
        if (!_conn) return false;
        if (_conn.open === false) return false;
        try {
            _conn.send(packet);
            return true;
        } catch (err) {
            return false;
        }
    }

    function teardownInternal(destroyPeer) {
        stopPingLoop();
        if (_conn) {
            try {
                _conn.close();
            } catch (err) {
                // Ignora erro no fechamento
            }
            _conn = null;
        }
        if (destroyPeer && _peer) {
            try {
                _peer.destroy();
            } catch (err) {
                // Ignora erro no destroy
            }
            _peer = null;
        }
    }

    function handleUnexpectedDisconnect(reason) {
        stopPingLoop();
        if (_conn) {
            try {
                _conn.close();
            } catch (err) {
                // Ignora erro
            }
            _conn = null;
        }
        net.resetRemoteInput();
        net.sfxQueue.length = 0;
        net.lobbyState.guestReady = false;
        net.lastError = reason || "Conexão perdida.";
        if (net.status !== "disconnected" && net.status !== "offline") {
            setStatus("disconnected", { reason: net.lastError });
            emit("disconnect", net.lastError);
            if (typeof net.onDisconnect === "function") {
                try {
                    net.onDisconnect(net.lastError);
                } catch (err) {
                    // Ignora erro de callback
                }
            }
        }
    }

    function applyIncomingRemoteInput(d) {
        if (!d || typeof d !== "object") return;
        const r = net.remoteInput;
        const l = net._remotePressedLatch;
        const mx = d.mx !== undefined ? d.mx : (d.moveX || 0);
        const my = d.my !== undefined ? d.my : (d.moveY || 0);
        r.moveX = Number.isFinite(Number(mx)) ? Number(mx) : 0;
        r.moveY = Number.isFinite(Number(my)) ? Number(my) : 0;
        r.j = Boolean(d.j);
        r.k = Boolean(d.k);
        r.u = Boolean(d.u);
        r.i = Boolean(d.i);
        r.o = Boolean(d.o);
        r.q = Boolean(d.q);
        r.l = Boolean(d.l);
        if (l) {
            if (r.j) l.j = true;
            if (r.k) l.k = true;
            if (r.u) l.u = true;
            if (r.i) l.i = true;
            if (r.o) l.o = true;
            if (r.q) l.q = true;
            if (r.l) l.l = true;
        }
        r.guard = Boolean(d.g !== undefined ? d.g : (d.guard || d.defend));
        r.charge = Boolean(d.c !== undefined ? d.c : (d.charge || d.chargeKi));
    }

    function handleIncomingData(msg) {
        if (!msg || typeof msg !== "object") return;

        switch (msg.type) {
            case "ping": {
                if (typeof msg.pingMs === "number" && Number.isFinite(msg.pingMs)) {
                    net.pingMs = Math.max(0, Math.round(msg.pingMs));
                    emit("ping", net.pingMs);
                }
                sendRaw({ type: "pong", ts: msg.ts });
                break;
            }
            case "pong": {
                if (typeof msg.ts === "number") {
                    const rtt = Math.max(0, Date.now() - msg.ts);
                    net.pingMs = Math.round(rtt);
                    emit("ping", net.pingMs);
                }
                break;
            }
            case "lobby_sync": {
                const payload = msg.payload;
                if (!payload || typeof payload !== "object") break;
                if (net.role === "host") {
                    if (payload.guestFighterId !== undefined) {
                        net.lobbyState.guestFighterId = payload.guestFighterId;
                    }
                    if (payload.guestReady !== undefined) {
                        net.lobbyState.guestReady = Boolean(payload.guestReady);
                    }
                    // Host reenvia estado completo consolidado ao Guest
                    sendRaw({
                        type: "lobby_sync",
                        role: "host",
                        payload: Object.assign({}, net.lobbyState)
                    });
                } else {
                    const keys = ["mode", "hostFighterId", "guestFighterId", "guestReady", "arenaId", "hpBars", "timer", "dropsEnabled", "difficulty"];
                    for (const k of keys) {
                        if (Object.prototype.hasOwnProperty.call(payload, k) && payload[k] !== undefined) {
                            net.lobbyState[k] = payload[k];
                        }
                    }
                    if (net.lobbyState.mode === "1v1_online" || net.lobbyState.mode === "2v2_coop_online") {
                        net.mode = net.lobbyState.mode;
                    }
                }
                emit("lobby_sync", net.lobbyState);
                if (typeof net.onLobbySync === "function") {
                    try {
                        net.onLobbySync(net.lobbyState);
                    } catch (err) {
                        // Ignora erro
                    }
                }
                break;
            }
            case "input": {
                if (net.role === "host") {
                    applyIncomingRemoteInput(msg.d || msg.payload || msg);
                    emit("input", net.remoteInput);
                }
                break;
            }
            case "state": {
                if (net.role === "guest") {
                    const snap = msg.d || msg.payload;
                    if (!snap || typeof snap !== "object") break;
                    const seq = Number(snap.seq || 0);
                    if (seq > 0 && seq < net._lastSnapshotSeq) break;
                    if (seq > 0) net._lastSnapshotSeq = seq;
                    // Preserva eventos de SFX de snapshots anteriores ainda não consumidos no frame local
                    if (net._hasPendingSnapshot && net.latestSnapshot && Array.isArray(net.latestSnapshot.sfxQueue) && net.latestSnapshot.sfxQueue.length > 0) {
                        const incomingSfx = Array.isArray(snap.sfxQueue) ? snap.sfxQueue : [];
                        const merged = net.latestSnapshot.sfxQueue.concat(incomingSfx);
                        snap.sfxQueue = merged.length > MAX_SFX_QUEUE ? merged.slice(merged.length - MAX_SFX_QUEUE) : merged;
                    }
                    net.latestSnapshot = snap;
                    net._hasPendingSnapshot = true;
                    emit("state", snap);
                    if (typeof net.onSnapshot === "function") {
                        try {
                            net.onSnapshot(snap);
                        } catch (err) {
                            // Ignora erro
                        }
                    }
                }
                break;
            }
            case "match_control": {
                const action = msg.action ? String(msg.action) : "";
                if (!action) break;
                if ((action === "start_match" || action === "rematch_request") && msg.payload && typeof msg.payload === "object") {
                    const syncKeys = ["mode", "hostFighterId", "guestFighterId", "arenaId", "hpBars", "timer", "dropsEnabled", "difficulty"];
                    for (const k of syncKeys) {
                        if (Object.prototype.hasOwnProperty.call(msg.payload, k) && msg.payload[k] !== undefined) {
                            net.lobbyState[k] = msg.payload[k];
                        }
                    }
                    if (net.lobbyState.mode === "1v1_online" || net.lobbyState.mode === "2v2_coop_online") {
                        net.mode = net.lobbyState.mode;
                    }
                } else if (action === "return_lobby") {
                    net.lobbyState.guestReady = false;
                }
                emit("match_control", action, msg.payload || null);
                if (typeof net.onMatchControl === "function") {
                    try {
                        net.onMatchControl(action, msg.payload || null);
                    } catch (err) {
                        // Ignora erro
                    }
                }
                break;
            }
        }
    }

    function attachConnection(conn) {
        if (!conn) return;
        _conn = conn;

        const onOpen = () => {
            if (_conn !== conn) return;
            setStatus("connected", { roomCode: net.roomCode, role: net.role, mode: net.mode });
            if (net.role === "host") {
                startPingLoop();
                sendRaw({
                    type: "lobby_sync",
                    role: "host",
                    payload: Object.assign({}, net.lobbyState)
                });
            }
        };

        conn.on("open", onOpen);
        conn.on("data", handleIncomingData);
        conn.on("close", () => {
            if (_manualDisconnect || _conn !== conn) return;
            handleUnexpectedDisconnect("O parceiro desconectou da sala.");
        });
        conn.on("error", (err) => {
            if (_manualDisconnect || _conn !== conn) return;
            const msg = err && err.message ? err.message : "Erro na conexão P2P.";
            handleUnexpectedDisconnect(msg);
        });

        if (conn.open === true) {
            onOpen();
        }
    }

    // Interceptador leve de DA.playSfx: no Host conectado em luta, enfileira SFX para o Guest
    function wrapAudioSfxForHost() {
        if (typeof DA.playSfx !== "function" || DA.playSfx._daNetWrapped) return;
        const originalPlaySfx = DA.playSfx;
        DA._rawPlaySfx = originalPlaySfx;
        const wrapped = function (sfxKey, opts) {
            if (net.status === "connected" && net.role === "host" && DA.gameState && DA.gameState.screen === "LUTANDO" && DA.gameState.onlineMode) {
                net.queueSfx(sfxKey, opts);
            }
            return originalPlaySfx.apply(this, arguments);
        };
        wrapped._daNetWrapped = true;
        DA.playSfx = wrapped;
    }

    wrapAudioSfxForHost();
    DA.net = net;
})();
