/* ================================================================
   10h1-sentinel-door.js — Session room, seam 2 of the
   sentinel-room split (2026-12-20): room cap / held at the door,
   extracted verbatim from 10h-sentinel-room.js. The bodies below
   are unchanged; room-internal names they used arrive through
   create(deps) from the room module, which destructures the
   returned api back into its own scope. Loaded immediately before
   10h in the bundle; required directly under Node tests.
   ================================================================ */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var sxLocalStore = _sxHelpers.sxLocalStore;

    function create(deps) {
        var FREE_JOINERS = deps.FREE_JOINERS,
            WINDOW_JOINERS = deps.WINDOW_JOINERS,
            DOOR_HEARTBEAT_MS = deps.DOOR_HEARTBEAT_MS,
            UUID_RE = deps.UUID_RE,
            cloneJson = deps.cloneJson,
            isGenericRoomName = deps.isGenericRoomName,
            loadPreregistered = deps.loadPreregistered,
            loadPreregisteredForRoom = deps.loadPreregisteredForRoom,
            loadProfileDevices = deps.loadProfileDevices,
            publicExpectedGroup = deps.publicExpectedGroup,
            savePreregistered = deps.savePreregistered,
            sha256Hex = deps.sha256Hex;

    /* sxLocalStore: shared family adapter in
       10h0-sentinel-helpers.js (Phase 1 slice D). */
    /* ---------- room cap: held at the door (Jason, 2026-12-19) ----------
       Count = UNION of distinct individual identities staged for
       this room (Stager / preregistered entries) and distinct
       admitted participants. Five staged + a sixth QR joiner is a
       six-person room unless the sixth waits; likewise 25 + 26th.
       Archetype/sample source profiles are not individual roster
       members. A duplicate seat/device with the same profile ID is
       already counted. Console-only consumes no slot. Nobody is
       kicked when staging/importing or a lowered cap puts the room
       over: new distinct admissions wait until it is back under. */
    var ROOM_CAP_BUY_URL = "https://www.patreon.com/posts/roster-window-30-176571871";
    var ROOM_CAP_LARGE_URL = "https://patreon.com/FlexCapadesIO";
    function roomCapFreemium() {
        try {
            return (typeof window !== "undefined" && window.SX &&
                window.SX.SX_ROSTER_FREEMIUM) || null;
        } catch (e) { return null; }
    }
    function normalizeRoomCapEntitlement(raw, now) {
        if (!raw || typeof raw !== "object") return null;
        var cap = Math.floor(Number(raw.cap));
        if (!Number.isFinite(cap) || cap <= WINDOW_JOINERS) return null;
        if (raw.verified !== true && raw.tier !== "large") return null;
        var exp = Number(raw.expiresAt || raw.exp || 0);
        if (exp && exp <= (now || Date.now())) return null;
        return { cap: cap, tier: "large", expiresAt: exp || null,
            label: "Church / large group" };
    }
    function storedLargeGroupEntitlement() {
        try {
            var raw = sxLocalStore().get("sxLargeGroupEntitlement");
            return normalizeRoomCapEntitlement(raw ? JSON.parse(raw) : null);
        } catch (e) { return null; }
    }
    function roomCapEntitlement(s, opts) {
        opts = opts || {};
        var fr = roomCapFreemium();
        var cfg = {};
        try { cfg = fr && fr.config ? fr.config() || {} : {}; } catch (e) { cfg = {}; }
        var freeCap = Math.floor(Number(cfg.freeCapIndividuals)) || FREE_JOINERS;
        var windowCap = Math.floor(Number(cfg.windowCapIndividuals)) || WINDOW_JOINERS;
        var large = normalizeRoomCapEntitlement(opts.entitlement) ||
            (s && s.role === "host" ? storedLargeGroupEntitlement() : null);
        if (large) return Object.assign({}, large, {
            freeCap: freeCap, windowCap: windowCap,
            buyUrl: ROOM_CAP_LARGE_URL, canUseWindow: false });
        var infoCap = s && s.info && s.info.roomCap;
        /* A successor host inherits the room's already-established
           cap; the original host recomputes from entitlements so an
           expired window lowers the cap (without kicking anyone). */
        if (s && s.inheritedHost && infoCap &&
            Number.isFinite(Number(infoCap.cap)) && Number(infoCap.cap) >= freeCap) {
            return { cap: Math.floor(Number(infoCap.cap)),
                tier: infoCap.tier || "free", freeCap: freeCap,
                windowCap: windowCap, buyUrl: ROOM_CAP_BUY_URL,
                canUseWindow: false, label: infoCap.label || "" };
        }
        if (s && s.role === "host" && fr && typeof fr.hasWindow === "function") {
            var keys = ["room:" + String(s.code || "")];
            (opts.staged || []).forEach(function (e) {
                if (e && e.rosterKey) keys.push(String(e.rosterKey));
            });
            var has = keys.some(function (k) {
                try { return !!fr.hasWindow(k); } catch (e) { return false; }
            });
            if (has) return { cap: windowCap, tier: "window",
                freeCap: freeCap, windowCap: windowCap,
                buyUrl: cfg.patreonProductUrl || ROOM_CAP_BUY_URL,
                canUseWindow: false, label: "Registration window" };
            var available = null;
            try { available = fr.availableWindow && fr.availableWindow(); }
            catch (e) { available = null; }
            return { cap: freeCap, tier: "free", freeCap: freeCap,
                windowCap: windowCap,
                buyUrl: cfg.patreonProductUrl || ROOM_CAP_BUY_URL,
                canUseWindow: !!available, label: "Free" };
        }
        if (infoCap && Number.isFinite(Number(infoCap.cap))) {
            return { cap: Math.max(freeCap, Math.floor(Number(infoCap.cap))),
                tier: infoCap.tier || "free", freeCap: freeCap,
                windowCap: windowCap, buyUrl: ROOM_CAP_BUY_URL,
                canUseWindow: false, label: infoCap.label || "" };
        }
        return { cap: freeCap, tier: "free", freeCap: freeCap,
            windowCap: windowCap, buyUrl: ROOM_CAP_BUY_URL,
            canUseWindow: false, label: "Free" };
    }
    function stagedEntryCountsAsIndividual(e) {
        if (!e || typeof e !== "object") return false;
        var sc = String(e.sourceClass || "");
        if (["archetype-reference", "catalog-sample", "local-sample",
             "sample-unverified", "catalog-reference", "derived-group",
             "archetype", "sample"].indexOf(sc) >= 0) return false;
        return true;
    }
    function stagedEntryCapKey(e) {
        if (!stagedEntryCountsAsIndividual(e)) return null;
        if (e.profileUuid) return "uuid:" + String(e.profileUuid).toLowerCase();
        if (e.entryId) return "entry:" + String(e.entryId);
        if (e.profileLocalId) return "local:" + String(e.profileLocalId);
        return e.name ? "name:" + String(e.name).trim().toLowerCase() : null;
    }
    function memberCapKey(id, m) {
        if (!m || m.consoleOnly) return null;
        if (m.capToken) return "token:" + m.capToken;
        if (m.profileUuid) return "uuid:" + String(m.profileUuid).toLowerCase();
        return "seat:" + String(id || m.id || "");
    }
    // Interpolate down to whole guests between the approved tiers.
    function guestLimit(cap) {
        return Math.min(cap, cap <= 5 ? 2 : cap < 25 ? 2 + Math.floor((cap-5)*3/20)
            : Math.min(20,5 + Math.floor((cap-25)/5)));
    }
    function roomCapState(s, opts) {
        opts = opts || {};
        s = s || { members: {}, info: null, role: "host", code: "" };
        var staged = Array.isArray(opts.staged) ? opts.staged
            : (s.role === "host" && !s.inheritedHost && typeof loadPreregisteredForRoom === "function"
                ? loadPreregisteredForRoom(s.code)
                : ((s.info && s.info.expectedGroup) || []));
        var entitlement = roomCapEntitlement(s, Object.assign({}, opts, { staged: staged }));
        var keys = {}, stagedKeys = [], admittedKeys = [];
        var tokenMode = !!(s.inheritedHost && s.info && s.info.roomCap &&
            Array.isArray(s.info.roomCap.stagedTokens));
        if (tokenMode) {
            s.info.roomCap.stagedTokens.forEach(function (t) {
                var k = "token:" + String(t);
                if (!keys[k]) { keys[k] = true; stagedKeys.push(k); }
            });
        } else {
            staged.forEach(function (e) {
                var k = stagedEntryCapKey(e);
                if (k && !keys[k]) { keys[k] = true; stagedKeys.push(k); }
            });
        }
        Object.keys(s.members || {}).forEach(function (id) {
            var m = s.members[id];
            if (!m || !m.admitted || m.consoleOnly) return;
            if (opts.replaceSeatId && id === opts.replaceSeatId) return;
            var k = !tokenMode && m.profileUuid ? "uuid:" + String(m.profileUuid).toLowerCase() : memberCapKey(id,m);
            /* In token mode an admitted member without a token is
               still one distinct person; count the seat rather than
               undercount after host transfer. */
            if (k && !keys[k]) { keys[k] = true; admittedKeys.push(k); }
            else if (k && admittedKeys.indexOf(k) < 0) admittedKeys.push(k);
        });
        /* Host counts toward the cap (Jason, 2026-12-22): the
           console-only host seat is still one distinct person.
           Deduped if the host also holds an admitted seat. */
        var hostMember = s.hostId && s.members ? s.members[s.hostId] : null;
        /* Replacing the host seat's own identity (console-only
           host selecting their Host profile to rate here) is
           the same distinct person already counted above as a
           seat: never double-count them against the cap. */
        if (hostMember && opts.replaceSeatId !== s.hostId) {
            var hostKey = hostMember.profileUuid
                ? "uuid:" + String(hostMember.profileUuid).toLowerCase()
                : "seat:" + String(s.hostId);
            if (!keys[hostKey]) { keys[hostKey] = true; admittedKeys.push(hostKey); }
        }
        var waiting = Object.keys(s.members || {}).filter(function (id) {
            var m = s.members[id];
            return m && !m.admitted && id !== s.me;
        });
        var count = Object.keys(keys).length;
        var candidate = opts.candidate || null;
        var candidateKey = null, alreadyCounted = false, allowed = true;
        if (candidate) {
            if (candidate.consoleOnly) {
                allowed = true; alreadyCounted = true;
            } else {
                if (tokenMode && candidate.capToken) candidateKey = "token:" + candidate.capToken;
                else if (!candidate.profileUuid && candidate.entryId) {
                    var claimed = staged.filter(function (e) {
                        return e && e.entryId === candidate.entryId;
                    })[0];
                    candidateKey = claimed ? stagedEntryCapKey(claimed) : null;
                }
                if (!candidateKey && candidate.profileUuid)
                    candidateKey = "uuid:" + String(candidate.profileUuid).toLowerCase();
                if (!candidateKey && candidate.seatId)
                    candidateKey = "seat:" + String(candidate.seatId);
                alreadyCounted = !!(candidateKey && keys[candidateKey]);
                allowed = alreadyCounted || count < entitlement.cap;
            }
        }
        var roster = stagedKeys.length > 0;
        var guestKeys = new Set();
        Object.keys(s.members || {}).forEach(function (id) {
            var m = s.members[id];
            if (!m.admitted || m.consoleOnly || id === opts.replaceSeatId || id === s.hostId || id === s.me) return;
            var key = !tokenMode && m.profileUuid ? "uuid:"+String(m.profileUuid).toLowerCase() : memberCapKey(id,m);
            if (roster && stagedKeys.indexOf(key)<0) guestKeys.add(key);
        });
        var guest = !!(candidate && roster && (!s.hostId || candidate.seatId!==s.hostId) && stagedKeys.indexOf(candidateKey)<0);
        var limit = guestLimit(entitlement.cap);
        var reason = allowed ? "" : "room-full";
        if (allowed && guest && !guestKeys.has(candidateKey) && guestKeys.size >= limit) {
            allowed = false; reason = "guest-limit";
        }
        return {
            roster:roster, guest:guest, guestLimit:limit, guestCount:guestKeys.size,
            cap: entitlement.cap, tier: entitlement.tier,
            label: entitlement.label || "", freeCap: entitlement.freeCap,
            windowCap: entitlement.windowCap, buyUrl: entitlement.buyUrl,
            canUseWindow: !!entitlement.canUseWindow,
            count: count, stagedCount: stagedKeys.length,
            admittedCount: admittedKeys.length,
            stagedKeys: stagedKeys, admittedKeys: admittedKeys,
            waitingIds: waiting, waitingCount: waiting.length,
            full: count >= entitlement.cap, over: count > entitlement.cap,
            slotsOpen: Math.max(0, entitlement.cap - count),
            candidateKey: candidateKey, alreadyCounted: alreadyCounted,
            allowed: allowed,
            reason: reason
        };
    }
    function roomCapGate(s, candidate, opts) {
        return roomCapState(s, Object.assign({}, opts || {},
            { candidate: candidate || {} }));
    }
    function admissionGate(s,id,replace) {
        var m = s.members[id];
        var gate = roomCapGate(s,{profileUuid:m.profileUuid,seatId:id,capToken:m.capToken},
            replace ? {replaceSeatId:id} : {});
        var same = Object.keys(s.members).some(function (other) {
            var peer = s.members[other];
            return other !== id && peer.admitted && !peer.consoleOnly && peer.profileUuid && m.profileUuid &&
                peer.profileUuid.toLowerCase() === m.profileUuid.toLowerCase();
        });
        var known = m.profileUuid && loadProfileDevices()[m.profileUuid];
        var protectedId = same || (gate.roster && !gate.guest) || !!(known && known.length);
        /* Default rooms admit straight in (Jason 2026-12-25,
           reaffirmed 21:35 after a live regression): approval/
           enrollment/named gates apply ONLY when the host
           explicitly enabled admission approval. A staged
           roster is NOT a gate — Stager profiles are adopted
           into every room, so roster-as-gate made every
           default room hold phone joiners waiting with no
           admit control in sight. A second device claiming
           an already-admitted profile UUID likewise joins
           straight in and syncs as that person (last device
           to rate wins); it still carries no host authority —
           relay moderation checks are server-side. Room-cap
           fullness remains the only default wait. */
        var approvalOn = !!(s.info && s.info.approval);
        var gated = approvalOn;
        if (gated && gate.allowed && (gate.roster || same) && (!UUID_RE.test(m.profileUuid || "") || m.unnamed ||
                m.consoleOnly || isGenericRoomName(m.name) || m.name === "(joining…)")) {
            gate.allowed=false; gate.reason="named-profile-required";
        }
        if (gated && protectedId && gate.allowed && m.authority !== "enrolled" &&
                !(m.deviceFp && m.authority === "new-device")) {
            gate.allowed=false; gate.reason="enrollment-required";
        }
        gate.manual = gated && (gate.guest || (protectedId && m.authority !== "enrolled"));
        return gate;
    }
    function inviteRosterMember(s,id) {
        var m=s && s.members[id];
        if (!m || s.role!=="host" || s.inheritedHost || !m.deviceFp || !UUID_RE.test(m.profileUuid || "") ||
            m.consoleOnly || m.veil || !m.name) return false;
        var gate=admissionGate(s,id,false);
        if (!gate.guest || (!gate.allowed && gate.reason!=="guest-limit")) return false;
        var list=loadPreregistered();
        list.push({profileUuid:m.profileUuid,name:m.name,roomCode:s.code,sourceClass:"individual"});
        savePreregistered(list);
        if (admissionGate(s,id,false).guest) return false;
        s.info.expectedGroup=publicExpectedGroup(loadPreregisteredForRoom(s.code));
        syncRoomCapTokens(s).then(function () { return refreshRoomCap(s,{info:true}); }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:383", e); });
        s.onChange();
        return true;
    }
    function roomCapSummaryText(state) {
        if (!state) return "";
        if (state.over) return "Room over its cap: " + state.count +
            " distinct people staged or admitted, cap " + state.cap +
            ". Nobody is kicked out; new distinct joiners wait until the room is back under the cap.";
        if (state.full) return "Room full at " + state.cap + ": " +
            state.count + " distinct people staged or admitted. " +
            "The next distinct person waits at the door.";
        return "Room cap: " + state.count + " of " + state.cap +
            " distinct people staged or admitted.";
    }
    function syncRoomCapInfo(s) {
        if (!s || s.role !== "host") return null;
        var state = roomCapState(s);
        s.info = s.info || {};
        var prior = s.info.roomCap || {};
        s.info.roomCap = {
            cap: state.cap, tier: state.tier, label: state.label,
            count: state.count, stagedCount: state.stagedCount,
            admittedCount: state.admittedCount,
            waitingCount: state.waitingCount,
            full: state.full, over: state.over,
            stagedTokens: prior.stagedTokens || []
        };
        return state;
    }
    function doorPayload(s, extra) {
        var state = s && s.role === "host" ? syncRoomCapInfo(s) : null;
        var info = (s && s.info) || {};
        return Object.assign({
            door: true, hostName: info.hostName || (s && s.name) || "the host",
            hostPub: info.hostPub || null, skin: info.skin || null,
            approval: !!info.approval, distribution: info.distribution || "host",
            sharing: info.sharing || null,
            roomCap: state ? { cap: state.cap, tier: state.tier,
                count: state.count, full: state.full, over: state.over }
                : (info.roomCap || null)
        }, extra || {});
    }
    function postDoorState(s, seatId, extra) {
        if (!s || s.role !== "host" || !s.key || !s.code) return Promise.resolve(null);
        var payload = doorPayload(s, extra);
        if (seatId) return s.post("door", payload, seatId);
        s._doorPostInFlight = true;
        return s.post("door", payload).then(function (res) {
            s._lastDoorPostAt = Date.now();
            return res;
        }).finally(function () {
            s._doorPostInFlight = false;
        });
    }
    /* A room whose creation-time broadcast door was lost (or which
       was opened before the door existed and then upgraded in
       place) must not falsely refuse every rescan forever. While
       the host room is open and polling, repost the sealed door
       state periodically; it carries no agenda/roster/focus. */
    function maybePostDoorHeartbeat(s, now) {
        if (!s || s.role !== "host" || !s.key || !s.code ||
            s._doorPostInFlight) return Promise.resolve(null);
        var at = Number.isFinite(now) ? now : Date.now();
        if (s._lastDoorPostAt &&
            at - s._lastDoorPostAt < DOOR_HEARTBEAT_MS) {
            return Promise.resolve(null);
        }
        return postDoorState(s).catch(function () { return null; });
    }
    /* Admit is addressed to that seat: the relay opens room
       envelopes to it only from here, then fresh info/roster land
       after admission — nothing room-shaped before. The same full
       state must be resent when an already-admitted seat rejoins
       from a fresh phone session; admit+roster alone leaves that
       phone admitted with no agenda or current widget. */
    function postAdmittedRoomState(s, id, assigned) {
        syncRoomCapInfo(s);
        if (s.info) {
            s.info.breakout = cloneJson(s.breakout);
            s.info.voice = cloneJson(s.voice);
            s.info.focus = cloneJson(s.focus);
            s.info.reasonHighlights = cloneJson(s.reasonHighlights);
        }
        return s.post("admit", { who: id }, id)
            .then(function () {
                return s.info ? s.post("info", s.info) : null;
            })
            .then(function () { return s.broadcastRoster(); })
            .then(function () {
                return assigned ? s.post("breakout",
                    { action: "state", breakout: assigned }) : null;
            });
    }
    function refreshRoomCap(s, opts) {
        opts = opts || {};
        if (!s || s.role !== "host") return Promise.resolve(null);
        var state = syncRoomCapInfo(s);
        var jobs = [];
        if (s.key && s.code && opts.post !== false) {
            jobs.push(postDoorState(s).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:483", e); }));
            if (opts.info && s.info) jobs.push(s.post("info", s.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:484", e); }));
            state.waitingIds.forEach(function (id) {
                var m = s.members[id];
                var gate = admissionGate(s,id,false);
                m.waitingReason = gate.reason || (gate.guest ? "guest-approval" : "approval");
                jobs.push(postDoorState(s, id, {
                    waiting: true, waitingReason: m.waitingReason,
                    roomCap: { cap: gate.cap, tier: gate.tier,
                        count: gate.count, full: gate.full, over: gate.over }
                }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:493", e); }));
            });
        }
        return Promise.all(jobs).then(function () { return state; });
    }
    function syncRoomCapTokens(s) {
        if (!s || s.role !== "host") return Promise.resolve(null);
        if (s.inheritedHost) return Promise.resolve((s.info.roomCap||{}).stagedTokens||[]);
        var state = syncRoomCapInfo(s);
        var keys = state.stagedKeys.slice();
        return Promise.all(keys.map(function (k) {
            return sha256Hex(String(s.code || "") + "|" + k);
        })).then(function (tokens) {
            if (s.info && s.info.roomCap && !s.inheritedHost) s.info.roomCap.stagedTokens = tokens;
            return tokens;
        }).catch(function () { return null; });
    }
    function capTokenForKey(s, key) {
        if (!key) return Promise.resolve(null);
        return sha256Hex(String((s && s.code) || "") + "|" + key)
            .catch(function () { return null; });
    }
        return {
            ROOM_CAP_BUY_URL: ROOM_CAP_BUY_URL,
            ROOM_CAP_LARGE_URL: ROOM_CAP_LARGE_URL,
            roomCapFreemium: roomCapFreemium,
            normalizeRoomCapEntitlement: normalizeRoomCapEntitlement,
            storedLargeGroupEntitlement: storedLargeGroupEntitlement,
            roomCapEntitlement: roomCapEntitlement,
            stagedEntryCountsAsIndividual: stagedEntryCountsAsIndividual,
            stagedEntryCapKey: stagedEntryCapKey,
            memberCapKey: memberCapKey,
            guestLimit: guestLimit,
            roomCapState: roomCapState,
            roomCapGate: roomCapGate,
            admissionGate: admissionGate,
            inviteRosterMember: inviteRosterMember,
            roomCapSummaryText: roomCapSummaryText,
            syncRoomCapInfo: syncRoomCapInfo,
            doorPayload: doorPayload,
            postDoorState: postDoorState,
            maybePostDoorHeartbeat: maybePostDoorHeartbeat,
            postAdmittedRoomState: postAdmittedRoomState,
            refreshRoomCap: refreshRoomCap,
            syncRoomCapTokens: syncRoomCapTokens,
            capTokenForKey: capTokenForKey
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_DOOR = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_DOOR = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
