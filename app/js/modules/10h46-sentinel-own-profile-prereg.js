/* ================================================================
   10h46-sentinel-own-profile-prereg.js — Session room, Phase 3 seam
   (Own profile, seat/active-room/MCP-binding persistence, preregistration, recording identity, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var UUID_RE = deps.UUID_RE;
        var agendaTopicIds = deps.agendaTopicIds;
        var clearSharedMember = deps.clearSharedMember;
        var cloneJson = deps.cloneJson;
        var exchangeProfileSync = deps.exchangeProfileSync;
        var flushCommentsToMcp = deps.flushCommentsToMcp;
        var flushGhostStatesToMcp = deps.flushGhostStatesToMcp;
        var foreignTopicRecord = deps.foreignTopicRecord;
        var forwardConfigToMcp = deps.forwardConfigToMcp;
        var forwardFloorToMcp = deps.forwardFloorToMcp;
        var forwardRatingStateToMcp = deps.forwardRatingStateToMcp;
        var homeProfilePid = deps.homeProfilePid;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isConsoleOnly = deps.isConsoleOnly;
        var joinProfileOptions = deps.joinProfileOptions;
        var loadSavedJoinProfile = deps.loadSavedJoinProfile;
        var mcpExpired = deps.mcpExpired;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var postJoin = deps.postJoin;
        var randId = deps.randId;
        var relayVoiceConsent = deps.relayVoiceConsent;
        var rememberJoinProfilePid = deps.rememberJoinProfilePid;
        var rememberedJoinProfilePid = deps.rememberedJoinProfilePid;
        var renderLive = deps.renderLive;
        var roomCapGate = deps.roomCapGate;
        var roomCode = deps.roomCode;
        var roomDisplayNameFor = deps.roomDisplayNameFor;
        var roomSkin = deps.roomSkin;
        var shareScopeAllows = deps.shareScopeAllows;
        var stagedEntryCapKey = deps.stagedEntryCapKey;
        var startMcpPolling = deps.startMcpPolling;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var syncPeers = deps.syncPeers;
        var thisDeviceEnrolled = deps.thisDeviceEnrolled;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var updateMcpPanel = deps.updateMcpPanel;

    /* ---------- own profile + rating payload ---------- */
    function ownProfileId() {
        try {
            var store = window.FlexcapadesStore;
            var pid = store && typeof store.getActiveProfileId === "function" ? store.getActiveProfileId() : null;
            if (!pid) return null;
            var flags = window.SX && window.SX.State && typeof window.SX.State.getSampleFlags === "function"
                ? window.SX.State.getSampleFlags() : null;
            if (flags && flags[pid]) return null; // archetypes/samples are material, never the recorder
            return pid;
        } catch (e) { return null; }
    }
    function ownRatingRecord(topicId, skinId) {
        var foreign = skinId ? null : foreignTopicRecord(topicId);
        var pid = skinId && skinId !== roomSkin(ui.session)
            ? homeProfilePid(skinId)
            : foreign ? homeProfilePid(foreign.skin) : ownProfileId();
        var store = window.FlexcapadesStore;
        if (!pid || !store || typeof store.getRating !== "function") return null;
        var rec = store.getRating(pid, topicId);
        return rec == null ? null : cloneJson(rec);
    }
    function ownAllRatings() {
        var pid = ownProfileId();
        var out = {};
        if (!pid) return out;
        try {
            var state = window.SX && window.SX.State;
            var ratings = state && typeof state.getRatings === "function"
                ? state.getRatings(pid) : null;
            if (ratings && typeof ratings === "object") {
                Object.keys(ratings).forEach(function (tid) {
                    if (/^[A-Za-z0-9_.:-]+$/.test(tid) && ratings[tid] != null) {
                        out[tid] = cloneJson(ratings[tid]);
                    }
                });
            }
        } catch (e) { /* agenda snapshot below still works */ }
        return out;
    }
    function ownSharedRatings(s, consent) {
        consent = normalizeShareConsent(consent || (s && s.share), s && s.info);
        if (consent.veiled || consent.audience === "private") return {};
        var out = {};
        if (consent.scope === "all") out = ownAllRatings();
        agendaTopicIds(s).forEach(function (tid) {
            var rec = ownRatingRecord(tid);
            if (rec != null) out[tid] = rec;
        });
        if (s && s.myRatings) {
            Object.keys(s.myRatings).forEach(function (tid) {
                if (shareScopeAllows(s, consent, tid) && s.myRatings[tid] != null) {
                    out[tid] = cloneJson(s.myRatings[tid]);
                }
            });
        }
        if (consent.scope !== "all") {
            Object.keys(out).forEach(function (tid) {
                if (!shareScopeAllows(s, consent, tid)) delete out[tid];
            });
        }
        return out;
    }
    // This phone's recording identity. Archetypes/samples are source
    // material, never the recorder: an active sample (or no active
    // profile) means "not recording", said plainly on every phone so
    // nobody rates into the wrong profile by accident. The profile
    // UUID is read through whichever identity accessor the profile
    // modules expose; this module never mints or edits one.
    function profileUuidFor(pid) {
        if (!pid) return null;
        var candidates = [];
        try {
            var store = window.FlexcapadesStore;
            var sx = window.SX || {};
            var state = sx.State || {};
            [["getProfileUuid", store], ["getProfileUUID", store], ["getUuid", store],
             ["getProfileUuid", state], ["getProfileUUID", state],
             ["sxProfileUuid", sx], ["sxGetProfileUuid", sx], ["sxProfileUUID", sx]
            ].forEach(function (pair) {
                var fn = pair[1] && pair[1][pair[0]];
                if (typeof fn === "function") {
                    try { candidates.push(fn.call(pair[1], pid)); } catch (e) { /* next accessor */ }
                }
            });
            ["getProfileUuids", "getUuids"].forEach(function (name) {
                [store, state].forEach(function (obj) {
                    if (obj && typeof obj[name] === "function") {
                        try {
                            var map = obj[name]();
                            if (map && typeof map === "object") candidates.push(map[pid]);
                        } catch (e) { /* next accessor */ }
                    }
                });
            });
            if (window.profileUuids && typeof window.profileUuids === "object") {
                candidates.push(window.profileUuids[pid]);
            }
            if (store && typeof store.getProfile === "function") {
                var rec = store.getProfile(pid);
                if (rec && typeof rec === "object") candidates.push(rec.uuid, rec.profile_uuid, rec.profileUuid);
            }
        } catch (e) { /* identity accessors unavailable */ }
        for (var i = 0; i < candidates.length; i++) {
            var c = candidates[i];
            if (c && typeof c === "object") c = c.uuid || c.profile_uuid || c.profileUuid;
            if (typeof c === "string" && UUID_RE.test(c.trim())) return c.trim();
        }
        return null;
    }
    function ownProfileIdentity() {
        var rawPid = null, name = "", sample = false;
        try {
            var store = window.FlexcapadesStore;
            rawPid = store && typeof store.getActiveProfileId === "function"
                ? store.getActiveProfileId() : null;
            if (rawPid && store && typeof store.getProfileName === "function") {
                name = String(store.getProfileName(rawPid) || "");
            }
            var flags = window.SX && window.SX.State && typeof window.SX.State.getSampleFlags === "function"
                ? window.SX.State.getSampleFlags() : null;
            sample = !!(rawPid && flags && flags[rawPid]);
        } catch (e) { rawPid = null; }
        var recording = !!rawPid && !sample;
        return {
            pid: recording ? rawPid : null,
            activePid: rawPid || null,
            name: name,
            uuid: recording ? profileUuidFor(rawPid) : null,
            sample: sample,
            recording: recording,
            reason: recording ? "" : (sample ? "sample" : "none")
        };
    }
    /* A phone in the room must have a responsive widget. A fresh
       QR guest commonly has no profile yet, or a sample/archetype
       active; mounting with pid=null deliberately disables the
       canonical widget, which reads as "the widget won't respond".
       Joining/hosting is the person's act, so create-or-select
       their OWN blank recording profile (named from the room
       display name) and activate it. An already-active own profile
       is untouched; samples never record and are never converted. */
    function isGenericRoomName(name) {
        return ["", "guest", "participant", "anonymous", "veiled",
            "unknown", "someone", "a participant"].indexOf(
            String(name || "").trim().toLowerCase()) >= 0;
    }
    function ensureAddressableRoomName(identity, nameHint) {
        /* Never rename a person's profile to Guest-XXXX (Jason,
           2026-12-19): a generic name stays theirs to change. A
           real name they typed for the room renames it to that. */
        if (!identity || !identity.recording || !isGenericRoomName(identity.name)) {
            return identity;
        }
        var hint = String(nameHint || "").trim().replace(/\s+/g, " ").slice(0, 80);
        if (!hint || isGenericRoomName(hint)) return identity;
        try {
            var store = window.FlexcapadesStore;
            if (store && typeof store.setProfileName === "function") {
                store.setProfileName(identity.pid, hint);
            }
        } catch (e) { /* identity check below reports the truth */ }
        var refreshed = ownProfileIdentity();
        return refreshed && refreshed.recording ? refreshed : identity;
    }
    function ensureOwnRecordingProfile(nameHint, opts) {
        var identity = ownProfileIdentity();
        if (identity.recording && !(opts && opts.forceNew)) return ensureAddressableRoomName(identity, nameHint);
        /* No silent guest creation (Jason, 2026-12-19): a profile
           is created here ONLY on an explicit tap that says so
           (Join as guest, with a real typed name). Every other
           caller — render/sync, notes, ghost confirm, reason
           tags — gets the identity as-is and fails plainly. */
        var name = String(nameHint || "").trim().replace(/\s+/g, " ").slice(0, 80);
        if (!(opts && opts.createExplicit) || !name || isGenericRoomName(name)) {
            return identity;
        }
        var createdId = null;
        try {
            if (window.SX && typeof window.SX.sxCreateBlankProfile === "function") {
                createdId = window.SX.sxCreateBlankProfile(name);
            } else if (window.SX && typeof window.SX.sxCreateIdentityProfile === "function") {
                createdId = window.SX.sxCreateIdentityProfile(
                    { defaultName: name }, { select: true });
            } else if (window.FlexcapadesStore &&
                       typeof window.FlexcapadesStore.createIdentityProfile === "function") {
                createdId = window.FlexcapadesStore.createIdentityProfile(
                    { defaultName: name }, { select: true });
            }
        } catch (e) { createdId = null; }
        if (createdId) {
            try {
                var store = window.FlexcapadesStore;
                if (store && typeof store.setActiveProfileId === "function") {
                    store.setActiveProfileId(createdId);
                } else if (window.SX && window.SX.State &&
                           typeof window.SX.State.setActiveProfileId === "function") {
                    window.SX.State.setActiveProfileId(createdId);
                }
            } catch (e) { /* identity check below reports the truth */ }
        }
        return ensureAddressableRoomName(ownProfileIdentity(), name);
    }
    /* Room identity continuity (2026-12-17 live failure: three
       admitted profiles for two people). A seat is one browser +
       one profile in one room, persisted locally: reloading or
       re-scanning the QR rejoins the SAME admitted seat instead
       of minting a new admitted member. The same profile on a
       second device is a second seat, labelled distinctly --
       enrolled same-profile devices sync per topic (see profile-sync); unenrolled copies never merge. */
    function roomSeatStore() {
        try {
            var raw = sxLocalStore().get("sxRoomSeats");
            var obj = raw ? JSON.parse(raw) : {};
            return obj && typeof obj === "object" ? obj : {};
        } catch (e) { return {}; }
    }
    function seatIdFor(role, roomCode, identity) {
        var who = (identity && (identity.uuid || identity.pid)) || "guest";
        var key = String(roomCode || "") + "|" + who;
        var store = roomSeatStore();
        if (store[key]) return { id: store[key], resumed: true };
        var id = randId(role === "host" ? "host" : "guest");
        store[key] = id;
        try { sxLocalStore().set("sxRoomSeats", JSON.stringify(store)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:6674", e); }
        return { id: id, resumed: false };
    }
    /* Seamless refresh restore (Jason, 2026-12-20): seat ids
       already persisted, but the active room itself lived only
       in memory and the join fragment is scrubbed from the
       address bar on arrival -- so a page refresh dumped host
       and participants out of the room and manual rejoin was
       the only way back. Persist the resumable room record
       (code, role, key material, join choices) on this device
       only; boot restores it automatically. Leaving or closing
       the room clears it. The record never leaves the device. */
    var ACTIVE_ROOM_KEY = "sxActiveRoom.v1";
    function persistActiveRoom(rec) {
        try {
            if (!rec || !rec.code || (!rec.phrase && !rec.rawKey)) return false;
            sxLocalStore().set(ACTIVE_ROOM_KEY, JSON.stringify({
                v: 1, code: String(rec.code).toUpperCase(),
                role: rec.role === "host" ? "host" : "client",
                phrase: rec.phrase || null, rawKey: rec.rawKey || null,
                name: rec.name || "", profilePid: rec.profilePid || null,
                veil: !!rec.veil, privateChoice: !!rec.privateChoice,
                ts: Date.now()
            }));
            return true;
        } catch (e) { return false; }
    }
    function readActiveRoom() {
        try {
            var raw = sxLocalStore().get(ACTIVE_ROOM_KEY);
            var rec = raw ? JSON.parse(raw) : null;
            if (!rec || !rec.code || (!rec.phrase && !rec.rawKey)) return null;
            if (Date.now() - (rec.ts || 0) > 7 * 24 * 3600 * 1000) {
                clearActiveRoom(); return null;
            }
            return rec;
        } catch (e) { return null; }
    }
    function clearActiveRoom() {
        try { sxLocalStore().remove(ACTIVE_ROOM_KEY); } catch (e) { /* gone anyway */ }
    }
    /* Facilitator chat binding continuity (Jason, 2026-12-21):
       refresh restored room+LiveKit but ui.mcp lived only in
       memory, so the bound chat LLM was orphaned. Persist the
       binding on this device only, keyed to the room code;
       restore reattaches polling/flushes. Disconnect, expiry,
       leave and close clear it. Secrets never leave the device
       except to the room/voice services that already hold them. */
    var MCP_BIND_KEY = "sxMcpBinding.v1";
    function persistMcpBinding() {
        var s = ui.session, m = ui.mcp;
        try {
            if (!s || !m || !m.bindingId || !m.hostSecret ||
                !m.bindingCode || m.stopped) return false;
            sxLocalStore().set(MCP_BIND_KEY, JSON.stringify({
                v: 1, roomCode: s.code, bindingId: m.bindingId,
                hostSecret: m.hostSecret, bindingCode: m.bindingCode,
                expiresAt: m.expiresAt || null,
                mcpRoomCode: m.mcpRoomCode || s.code,
                serverContract: !!m.serverContract,
                afterSeq: m.afterSeq || 0, bound: !!m.bound,
                skin: m.skin || null, breakout: m.breakout || null,
                hostProfileUuid: m.hostProfileUuid || null,
                agendaSig: m.agendaSig || null,
                configClientSeq: m.configClientSeq || 0,
                ts: Date.now()
            }));
            return true;
        } catch (e) { return false; }
    }
    function readMcpBinding(roomCode) {
        try {
            var raw = sxLocalStore().get(MCP_BIND_KEY);
            var rec = raw ? JSON.parse(raw) : null;
            if (!rec || !rec.bindingId || !rec.hostSecret ||
                !rec.bindingCode || rec.roomCode !== roomCode) return null;
            if (Date.now() - (rec.ts || 0) > 7 * 24 * 3600 * 1000) {
                clearMcpBinding(); return null;
            }
            return rec;
        } catch (e) { return null; }
    }
    function clearMcpBinding() {
        try { sxLocalStore().remove(MCP_BIND_KEY); } catch (e) { /* gone */ }
    }
    function restoreMcpBinding() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return false;
        if (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped) return true;
        var rec = readMcpBinding(s.code);
        if (!rec) return false;
        ui.mcp = {
            bindingId: rec.bindingId, hostSecret: rec.hostSecret,
            bindingCode: rec.bindingCode, expiresAt: rec.expiresAt,
            mcpRoomCode: rec.mcpRoomCode || s.code,
            serverContract: !!rec.serverContract,
            afterSeq: rec.afterSeq || 0, timer: null, polling: false,
            inFlight: false, bound: !!rec.bound, stopped: false,
            stopReason: "", error: "", lastEventAt: null,
            skin: rec.skin || roomSkin(s), breakout: rec.breakout || null,
            hostProfileUuid: rec.hostProfileUuid || null,
            /* Force one agenda re-forward after restore: the
               persisted sig may claim delivery the server never
               accepted (existing room X97W2J, Jason 2026-12-21). */
            agendaSig: null,
            configClientSeq: rec.configClientSeq || 0
        };
        if (mcpExpired(ui.mcp)) {
            ui.mcp = null; clearMcpBinding(); return false;
        }
        flushCommentsToMcp(); flushGhostStatesToMcp();
        forwardConfigToMcp(); forwardFloorToMcp(true);
        forwardRatingStateToMcp(true); relayVoiceConsent(s);
        startMcpPolling(); updateMcpPanel();
        status("Facilitator chat reconnected after refresh — same binding, no re-paste needed.");
        return true;
    }
    function memberLabel(s, m) {
        if (!m) return "Guest";
        if (m.veil) return "a participant";
        var name = String(m.name || "Guest");
        var dup = Object.keys(s.members || {}).some(function (id) {
            var o = s.members[id];
            return o && o !== m && o.admitted && !o.veil && (!m.profileUuid || o.profileUuid!==m.profileUuid) &&
                String(o.name || "").trim().toLowerCase() === name.trim().toLowerCase();
        });
        if (!dup) return name;
        var tag = String(m.id || "").replace(/[^A-Za-z0-9]/g, "").slice(-4).toUpperCase();
        return name + " (seat " + tag + ")";
    }
    function duplicateProfileSeats(s) {
        var byUuid = {};
        Object.keys(s.members || {}).forEach(function (id) {
            var m = s.members[id];
            if (m && m.admitted && m.profileUuid) {
                (byUuid[m.profileUuid] = byUuid[m.profileUuid] || []).push(id);
            }
        });
        return Object.keys(byUuid).filter(function (u) { return byUuid[u].length > 1; })
            .map(function (u) { return { profileUuid: u, seats: byUuid[u] }; });
    }
    /* ---------- room preregistration (2026-12-17) ----------
       The host builds the expected group in Stager BEFORE
       Setter/Scribe planning, so profiles are available when the
       plan is organized and group-shared rated topics can
       contribute to topic selection. Settled model: no accounts,
       one profile ID per person, explicit consent, no silent
       merge/overwrite/rating transfer. An entry is either an
       existing host-local profile or an invite placeholder (name
       + optional profile ID the guest shared with the host).
       Sharing scope is per entry and private by default: only
       "group" scope contributes topics, and then only topics that
       pass that profile's Veil. Private/Veiled material never
       contributes; host-local source is marked as such. */
    var PREREG_KEY = "sxPreregisteredGroup.v1";
    function normalizePreregistered(list) {
        var seen = {}, out = [];
        (Array.isArray(list) ? list : []).forEach(function (e, i) {
            if (!e || typeof e !== "object") return;
            var name = String(e.name || "").trim().replace(/\s+/g, " ").slice(0, 80);
            if (!name) return;
            var uuid = typeof e.profileUuid === "string" && UUID_RE.test(e.profileUuid.trim())
                ? e.profileUuid.trim() : null;
            var entryId = String(e.entryId || "").trim().slice(0, 80) ||
                ("expected-" + (uuid || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")) + "-" + i);
            if (seen[entryId]) return;
            // One entry per profile ID: a second entry naming the
            // same profile ID is a duplicate, never a merge.
            if (uuid && out.some(function (x) { return x.profileUuid === uuid; })) return;
            seen[entryId] = true;
            out.push({
                entryId: entryId, name: name, profileUuid: uuid,
                profileLocalId: e.profileLocalId ? String(e.profileLocalId).slice(0, 80) : null,
                source: e.source === "existing" && e.profileLocalId ? "existing" : "placeholder",
                sharingScope: e.sharingScope === "group" ? "group" : "private",
                boundSeatId: e.boundSeatId ? String(e.boundSeatId).slice(0, 80) : null,
                boundProfileUuid: typeof e.boundProfileUuid === "string" && UUID_RE.test(e.boundProfileUuid)
                    ? e.boundProfileUuid : null,
                roomCode: e.roomCode ? String(e.roomCode).trim().toUpperCase().slice(0, 8) : null,
                localOnly: !!e.localOnly,
                sourceClass: e.sourceClass ? String(e.sourceClass).slice(0, 40) : null,
                rosterKey: e.rosterKey ? String(e.rosterKey).slice(0, 120) : null
            });
        });
        return out.slice(0, 200);
    }
    function loadPreregistered() {
        try {
            var raw = sxLocalStore().get(PREREG_KEY);
            var obj = raw ? JSON.parse(raw) : null;
            return normalizePreregistered(obj && obj.entries);
        } catch (e) { return []; }
    }
    function savePreregistered(entries) {
        var clean = normalizePreregistered(entries);
        try {
            sxLocalStore().set(PREREG_KEY,
                JSON.stringify({ version: 1, entries: clean }));
        } catch (e) { /* storage unavailable: caller still gets clean list */ }
        return clean;
    }
    function roomCapRemovedKeys(code) {
        try {
            var raw = sxLocalStore().get("sxRoomCapRemoved:" + code);
            var arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }
    function markRoomCapRemoved(code, keys) {
        var cur = roomCapRemovedKeys(code);
        (keys || []).forEach(function (k) {
            if (k && cur.indexOf(k) < 0) cur.push(k);
        });
        try {
            sxLocalStore().set("sxRoomCapRemoved:" + code,
                JSON.stringify(cur.slice(-200)));
        } catch (e) { /* removal still applies this session */ }
        return cur;
    }
    function loadPreregisteredForRoom(code) {
        var all = loadPreregistered();
        if (!code) return all;
        var removed = roomCapRemovedKeys(code);
        return all.filter(function (e) {
            if (e.roomCode && e.roomCode !== code) return false;
            return removed.indexOf(stagedEntryCapKey(e)) < 0 &&
                removed.indexOf("entry:" + e.entryId) < 0;
        });
    }
    function adoptPreregisteredForRoom(code) {
        // Room shell created first: unscoped expected entries are
        // cast into THIS room; entries for another room stay put.
        var adopted = loadPreregistered().map(function (e) {
            if (!e.roomCode) e.roomCode = code;
            return e;
        });
        savePreregistered(adopted);
        return loadPreregisteredForRoom(code);
    }
    function publicExpectedGroup(entries) {
        // What rides sealed in room info: name + profile ID only.
        // No ratings, no sharing scope, no host-local profile id.
        return normalizePreregistered(entries).filter(function (e) { return !e.localOnly; }).map(function (e) {
            return { entryId: e.entryId, name: e.name,
                profileUuid: e.profileUuid, source: e.source };
        });
    }
    /* Topics a preregistered group contributes to planning.
       bridge: { veilAllowedTopicIds(localId), ratedTopicIds(localId),
                 topicLabel(topicId) } — injected so the rule is
       testable and the Veil scope comes from the canonical host
       bridge, never recomputed here. Fail-closed: missing bridge
       scope contributes nothing. */
    function preregisteredContributedTopics(entries, bridge) {
        var byTopic = {};
        normalizePreregistered(entries).forEach(function (e) {
            if (e.source !== "existing" || !e.profileLocalId) return;
            if (e.sharingScope !== "group") return; // private: excluded
            if (!bridge || typeof bridge.veilAllowedTopicIds !== "function" ||
                typeof bridge.ratedTopicIds !== "function") return;
            var veil = bridge.veilAllowedTopicIds(e.profileLocalId);
            var rated = bridge.ratedTopicIds(e.profileLocalId);
            if (!Array.isArray(veil) || !Array.isArray(rated)) return;
            var veilSet = {};
            veil.forEach(function (t) { veilSet[t] = true; });
            rated.forEach(function (tid) {
                if (!veilSet[tid]) return; // Veiled: excluded
                var rec = byTopic[tid] || (byTopic[tid] = {
                    topicId: tid,
                    label: bridge.topicLabel ? bridge.topicLabel(tid) : tid,
                    from: [], source: "host-local profile, group-shared opt-in"
                });
                if (rec.from.indexOf(e.name) < 0) rec.from.push(e.name);
            });
        });
        return Object.keys(byTopic).map(function (k) { return byTopic[k]; })
            .sort(function (a, b) {
                return (b.from.length - a.from.length) ||
                    String(a.label).localeCompare(String(b.label)) ||
                    a.topicId.localeCompare(b.topicId);
            });
    }
    function defaultPreregBridge() {
        var b = (typeof window !== "undefined" && window.__sxCastBuilderHost) || null;
        if (!b) return null;
        return {
            veilAllowedTopicIds: function (id) { return b.veilAllowedTopicIds(id); },
            ratedTopicIds: function (id) {
                return b.targetRatedTopicIds ? b.targetRatedTopicIds("opened:" + id) : [];
            },
            topicLabel: function (tid) { return topicLabel(tid); }
        };
    }
    /* Seat <-> expected-entry binding. Participant-confirmed:
       the joining person selects (or later confirms) their entry;
       a profile-ID match alone is "match-unconfirmed", never a
       silent binding. A confirmed entry whose profile ID differs
       from the seat's profile ID is a mismatch warning for host
       and guest — nothing merges, no ratings move. A placeholder
       with no profile ID binds on confirmation alone. */
    function matchPreregistration(entries, claim) {
        claim = claim || {};
        /* localOnly = profile loaded on the host device. It is
           matchable by exact profile ID (unification) even though
           it is never published to guests as an expected seat. */
        var list = normalizePreregistered(entries);
        var uuid = typeof claim.profileUuid === "string" && UUID_RE.test(claim.profileUuid)
            ? claim.profileUuid : null;
        var claimed = claim.entryId
            ? list.filter(function (e) { return e.entryId === claim.entryId; })[0] : null;
        if (claim.entryId && !claimed) {
            return { status: "mismatch", entry: null,
                warning: "That expected-group entry is not in this room's preregistered group. Nothing was merged; join as yourself or ask the host to check the expected group." };
        }
        if (claimed) {
            if (claimed.profileUuid && uuid && claimed.profileUuid !== uuid) {
                return { status: "mismatch", entry: claimed,
                    warning: "Profile mismatch: the expected seat for " + claimed.name +
                        " carries a different profile ID than the profile active on this device. " +
                        "Nothing was merged and no ratings moved. Switch to the expected profile, or join as yourself and tell the host." };
            }
            if (claimed.profileUuid && !uuid) {
                return { status: "mismatch", entry: claimed,
                    warning: "Profile mismatch: the expected seat for " + claimed.name +
                        " carries a profile ID, but this device has no profile ID to match it. Nothing was merged." };
            }
            if (!claim.confirmed && !(claimed.localOnly && claimed.profileUuid && uuid && claimed.profileUuid === uuid)) {
                return { status: "match-unconfirmed", entry: claimed,
                    warning: "This looks like the expected seat for " + claimed.name +
                        " — confirm it is you to claim this seat. Nothing is claimed silently." };
            }
            /* A profile ID is not authority (2026-12-19): binding a
               seat that carries a profile ID requires a signed claim
               from a device the host has enrolled for that profile.
               Anyone holding a shared copy has the ID; they do not
               have an enrolled device key. Placeholders with no
               profile ID still bind on confirmation alone. */
            if (claimed.profileUuid && claim.authority !== "enrolled") {
                return { status: "match-unconfirmed", entry: claimed,
                    warning: "This device is not enrolled for " + claimed.name +
                        "'s profile, so the seat is not bound yet. A profile ID alone proves nothing — " +
                        "the host approving this seat enrolls this device. Nothing was merged." };
            }
            return { status: "bound", entry: claimed, warning: "" };
        }
        var byUuid = uuid ? list.filter(function (e) { return e.profileUuid === uuid; })[0] : null;
        if (byUuid) {
            /* Same profile ID presented from the person's own
               phone IS the same identifier the host loaded:
               unify automatically, one person addressed once.
               No ratings merge or move — the live phone is
               authoritative for its own profile. Name-only
               resemblance below still never binds silently. */
            if (byUuid.localOnly && claim.authority === "enrolled")
                return { status: "bound", entry: byUuid, warning: "" };
            if (byUuid.localOnly) return { status: "match-unconfirmed", entry: byUuid,
                warning: "A device presenting " + byUuid.name + "'s profile ID joined, but that device is not " +
                    "enrolled for the profile — a shared copy carries the ID, not authority. " +
                    "Approve the seat to enroll this device if it really is " + byUuid.name + "." };
            return { status: "match-unconfirmed", entry: byUuid,
                warning: "Your profile ID matches the expected seat for " + byUuid.name +
                    " — confirm it is you to claim this seat. Nothing is claimed silently." };
        }
        var byName = claim.name ? list.filter(function (e) {
            return e.name.trim().toLowerCase() === String(claim.name).trim().toLowerCase() &&
                e.profileUuid && uuid && e.profileUuid !== uuid;
        })[0] : null;
        if (byName) {
            return { status: "mismatch", entry: byName,
                warning: "Profile mismatch: an expected seat for " + byName.name +
                    " carries a different profile ID than the profile active on this device. " +
                    "Nothing was merged and no ratings moved." };
        }
        return { status: list.length ? "unregistered" : "none", entry: null, warning: "" };
    }
    function preregisteredRosterText(entries, members) {
        var liveByEntry = {};
        Object.keys(members || {}).forEach(function (id) {
            var m = members[id];
            if (m && m.admitted && m.prereg && m.prereg.status === "bound" && m.prereg.entryId) {
                liveByEntry[m.prereg.entryId] = m;
            }
        });
        /* Loaded (localOnly) profiles are named here only once
           their owner is live and bound — then as ONE unified
           person, never as a loaded copy plus a guest. Absent
           loaded profiles stay unnamed in the prompt. */
        var list = normalizePreregistered(entries).filter(function (e) {
            return !e.localOnly || !!liveByEntry[e.entryId];
        });
        if (!list.length) return "";
        return "PREREGISTERED expected group (built by the host in Stager before planning; " +
            "an expected person is NOT a live participant until they join and confirm their seat live below — " +
            "never attribute testimony or a rating to an expected-but-absent person): " +
            list.map(function (e) {
                var live = liveByEntry[e.entryId];
                return e.name + (live
                    ? " [live as " + (live.name || e.name) +
                      (e.localOnly ? " — same profile the host had loaded, unified under one identifier; address this person once, never as a loaded copy plus a guest" : "") + "]"
                    : " [expected, not yet live]") +
                    (e.source === "placeholder" ? " (invite placeholder)" : "");
            }).join(", ") + ".";
    }
    /* Recording identity follows this device's explicit rating
       participation. Console-only host/co-host devices run the
       room without creating, selecting, or claiming a profile.
       A rating device's comment identity is its recording
       profile; switching it mid-room is announced, never silent,
       and ratings already made stay where they were made. */
    function consoleIdentity(s) {
        return { pid: null, activePid: null, name: (s && s.name) || "Host",
            uuid: null, sample: false, recording: false, reason: "console-only" };
    }
    function syncOwnIdentity(s) {
        if (!s) return ownProfileIdentity();
        var self = s.members[s.me];
        if (isConsoleOnly(s)) {
            s.profileUuid = null;
            if (self) {
                self.name = s.name || self.name || "Host";
                self.profileUuid = null;
                self.consoleOnly = true;
                self.authority = "none";
                clearSharedMember(self);
            }
            return consoleIdentity(s);
        }
        var identity = ensureOwnRecordingProfile(s.name);
        if (self) self.consoleOnly = false;
        var displayName = s.displayNameExplicit
            ? s.name : roomDisplayNameFor(identity.name);
        if (identity.recording && identity.name &&
            (displayName !== s.name || (identity.uuid && identity.uuid !== s.profileUuid))) {
            var was = s.name;
            s.name = displayName || s.name;
            s.profileUuid = identity.uuid || s.profileUuid || null;
            if (self) { self.name = s.name; self.profileUuid = s.profileUuid; }
            if (s.key && s.code) {
                postJoin(s, { identityUpdate: true }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:6998", e); });
            }
            if (was && was !== s.name) {
                status("Room identity updated: this device now records and comments as " + s.name +
                    ". Ratings already made stay on the profile that made them.");
                if (s.role === "host") {
                    if (s.info) { s.info.hostName = s.name; s.post("info", s.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7004", e); }); }
                    if (s.broadcastRoster) s.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7005", e); });
                }
            }
        } else if (identity.uuid && !s.profileUuid) {
            s.profileUuid = identity.uuid;
            if (self) self.profileUuid = s.profileUuid;
        }
        return identity;
    }
    /* Host seat profile == recording-as profile, always (Jason,
       2026-12-19): one picker over every host-loaded profile —
       which, since client profiles relay and load on the host
       by default, is every profile in the room — plus Console
       only. Choosing a profile makes it both the seat's profile
       and the profile this device records as; there is no
       second identity to drift from it. */
    function setRatingParticipation(on, pid) {
        var s = ui.session;
        if (!s) return Promise.resolve(null);
        if (on && (pid || !ownProfileIdentity().recording)) {
            var remembered = rememberedJoinProfilePid();
            var options = joinProfileOptions();
            var pick = options.filter(function (o) { return o.pid === pid; })[0] ||
                (!pid && options.filter(function (o) { return o.pid === remembered; })[0]) ||
                (!pid ? options[0] : null) || null;
            if (pick && pick.saved) {
                return loadSavedJoinProfile(pick).then(function (loadedId) {
                    if (!loadedId) {
                        status("Your saved profile could not be loaded here — open it from the profile tabs first. Nothing was created for you.", true);
                        return null;
                    }
                    rememberJoinProfilePid(loadedId);
                    return setRatingParticipation(on, loadedId);
                });
            }
            if (!pick) {
                status("No profile on this device to rate as — load or create your named profile first, or rate from your phone. Nothing was created for you.", true);
                return Promise.resolve(null);
            }
            if (pick.uuid) {
                var rateGate = roomCapGate(s, { profileUuid: pick.uuid,
                    seatId: s.me }, { replaceSeatId: s.me });
                var knownCount = s.info && s.info.roomCap
                    ? Number(s.info.roomCap.count) || 0 : 0;
                if (!rateGate.allowed ||
                    (!rateGate.alreadyCounted && knownCount >= rateGate.cap &&
                     s.role !== "host")) {
                    status("Room full at " + rateGate.cap +
                        " — this device stays console only until a slot opens or the cap rises. Nobody was kicked out.", true);
                    renderLive(true);
                    return Promise.resolve(null);
                }
            }
            if (pick.sampleFlagged) {
                /* Explicitly picking a sample-flagged loaded
                   profile as the host seat claims it as their
                   own recording profile, same as join. */
                try {
                    var rateFlags = window.SX && window.SX.State &&
                        window.SX.State.raw &&
                        window.SX.State.raw.sampleFlags;
                    if (rateFlags) rateFlags[pick.pid] = false;
                } catch (e) { /* identity check below reports truth */ }
            }
            try {
                var rateStore = window.FlexcapadesStore;
                if (rateStore && typeof rateStore.setActiveProfileId === "function")
                    rateStore.setActiveProfileId(pick.pid);
                if (window.SX && window.SX.State &&
                    typeof window.SX.State.setActiveProfileId === "function")
                    window.SX.State.setActiveProfileId(pick.pid);
            } catch (e) { /* identity check below reports the truth */ }
            if (!ownProfileIdentity().recording) {
                status("Could not activate " + pick.name + " on this device — load your named profile first. Nothing was created for you.", true);
                return Promise.resolve(null);
            }
            rememberJoinProfilePid(pick.pid);
        }
        s.ratingParticipation = !!on;
        var identity = syncOwnIdentity(s);
        var self = s.member(s.me);
        self.name = s.name; self.consoleOnly = !on;
        if (s.role==="host" && on && s.profileUuid) {
            var selectedUuid=s.profileUuid;
            thisDeviceEnrolled(selectedUuid).then(function (verified) {
                if (!verified || s!==ui.session || s.profileUuid!==selectedUuid || self.consoleOnly) return;
                self.authority="enrolled";
                s.broadcastRoster().then(function () {
                    syncPeers(s,selectedUuid).forEach(function (id) {exchangeProfileSync(s,id);});
                }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7094", e); });
            });
        }
        self.profileUuid = on ? s.profileUuid : null;
        if (!on) {
            clearSharedMember(self);
            s.share = normalizeShareConsent(
                { audience: "private", scope: "agenda", veiled: s.veil,
                  seq: (s.shareSeq = (s.shareSeq || 0) + 1) }, s.info);
            self.share = cloneJson(s.share);
        }
        var jobs = [];
        if (s.key && s.code) jobs.push(postJoin(s, { identityUpdate: true }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7106", e); }));
        if (s.role === "host") {
            if (s.info) {
                s.info.hostName = s.name;
                s.info.hostConsoleOnly = !on;
                if (s.key && s.code) jobs.push(s.post("info", s.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7111", e); }));
            }
            if (s.broadcastRoster) jobs.push(s.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7113", e); }));
        }
        renderLive(true);
        var bindingNote = "";
        if (s.role === "host" && ui.mcp && ui.mcp.bindingCode && !ui.mcp.stopped &&
            (ui.mcp.hostProfileUuid || null) !== (on ? (s.profileUuid || null) : null)) {
            bindingNote = " The connected chat AI was bound " +
                (ui.mcp.hostProfileUuid ? "to the previous rating profile" : "console-only, with no rating profile") +
                " — disconnect and copy a fresh prompt before expecting facilitator write-back for this device.";
        }
        status((on
            ? "This device now rates as " + s.name +
              ". Host/co-host permission is unchanged."
            : "Console only on this device — it can run the room, but it claims no profile and records no ratings. Choose a profile here, or rate from another phone.") +
            bindingNote);
        return Promise.all(jobs).then(function () { return identity; });
    }
        return {
            ownProfileId: ownProfileId, ownRatingRecord: ownRatingRecord, ownAllRatings: ownAllRatings,
            ownSharedRatings: ownSharedRatings, profileUuidFor: profileUuidFor, ownProfileIdentity: ownProfileIdentity,
            isGenericRoomName: isGenericRoomName, ensureAddressableRoomName: ensureAddressableRoomName, ensureOwnRecordingProfile: ensureOwnRecordingProfile,
            roomSeatStore: roomSeatStore, seatIdFor: seatIdFor, ACTIVE_ROOM_KEY: ACTIVE_ROOM_KEY,
            persistActiveRoom: persistActiveRoom, readActiveRoom: readActiveRoom, clearActiveRoom: clearActiveRoom,
            MCP_BIND_KEY: MCP_BIND_KEY, persistMcpBinding: persistMcpBinding, readMcpBinding: readMcpBinding,
            clearMcpBinding: clearMcpBinding, restoreMcpBinding: restoreMcpBinding, memberLabel: memberLabel,
            duplicateProfileSeats: duplicateProfileSeats, PREREG_KEY: PREREG_KEY, normalizePreregistered: normalizePreregistered,
            loadPreregistered: loadPreregistered, savePreregistered: savePreregistered, roomCapRemovedKeys: roomCapRemovedKeys,
            markRoomCapRemoved: markRoomCapRemoved, loadPreregisteredForRoom: loadPreregisteredForRoom, adoptPreregisteredForRoom: adoptPreregisteredForRoom,
            publicExpectedGroup: publicExpectedGroup, preregisteredContributedTopics: preregisteredContributedTopics, defaultPreregBridge: defaultPreregBridge,
            matchPreregistration: matchPreregistration, preregisteredRosterText: preregisteredRosterText, consoleIdentity: consoleIdentity,
            syncOwnIdentity: syncOwnIdentity, setRatingParticipation: setRatingParticipation
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_OWN_PROFILE_PREREG = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_OWN_PROFILE_PREREG = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
