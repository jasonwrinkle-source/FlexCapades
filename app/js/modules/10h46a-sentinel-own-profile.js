/* ================================================================
   10h46a-sentinel-own-profile.js — Session room, verbatim split batch (2026-12-22):
   own profile, seat/active-room/MCP-binding persistence, member label.
   Bodies moved verbatim from the facade module named in the
   facade header; deps passed in, api destructured back under
   the same names there. Loaded before the facade in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var UUID_RE = deps.UUID_RE,
            agendaTopicIds = deps.agendaTopicIds,
            cloneJson = deps.cloneJson,
            flushCommentsToMcp = deps.flushCommentsToMcp,
            flushGhostStatesToMcp = deps.flushGhostStatesToMcp,
            foreignTopicRecord = deps.foreignTopicRecord,
            forwardConfigToMcp = deps.forwardConfigToMcp,
            forwardFloorToMcp = deps.forwardFloorToMcp,
            forwardRatingStateToMcp = deps.forwardRatingStateToMcp,
            homeProfilePid = deps.homeProfilePid,
            isBreakoutFacilitator = deps.isBreakoutFacilitator,
            mcpExpired = deps.mcpExpired,
            normalizeShareConsent = deps.normalizeShareConsent,
            randId = deps.randId,
            relayVoiceConsent = deps.relayVoiceConsent,
            roomCode = deps.roomCode,
            roomSkin = deps.roomSkin,
            shareScopeAllows = deps.shareScopeAllows,
            startMcpPolling = deps.startMcpPolling,
            status = deps.status,
            sxLocalStore = deps.sxLocalStore,
            ui = deps.ui,
            updateMcpPanel = deps.updateMcpPanel;

    /* ---------- own profile + rating payload ---------- */
    /* m92 + m80: when connected to a room with a pinned profile
       (s.roomProfilePid or host's s.hostProfilePid), switching profile
       tabs changes the editing viewport only — never switches the room's
       recording/commenting profile, never floods identity updates, and
       never locks a solo host's widget when viewing an archetype tab. */
    function pinnedSessionProfileId(store, flags) {
        var s = ui && ui.session;
        if (!s || s.ratingParticipation === false) return null;
        var pinned = s.roomProfilePid ||
            (s.role === "host" && s.ratingParticipation && s.hostProfilePid ? s.hostProfilePid : null);
        if (!pinned || (flags && flags[pinned])) return null;
        var all = store && typeof store.getAllProfiles === "function" ? store.getAllProfiles() : null;
        if (all && !Object.prototype.hasOwnProperty.call(all, pinned)) return null;
        return pinned;
    }
    function ownProfileId() {
        try {
            var store = window.FlexcapadesStore;
            var flags = window.SX && window.SX.State && typeof window.SX.State.getSampleFlags === "function"
                ? window.SX.State.getSampleFlags() : null;
            var pinned = pinnedSessionProfileId(store, flags);
            if (pinned) return pinned;
            var pid = store && typeof store.getActiveProfileId === "function" ? store.getActiveProfileId() : null;
            if (pid && !(flags && flags[pid])) return pid;
            var s = ui && ui.session;
            if (s && s.role === "host" && s.ratingParticipation && s.hostProfilePid &&
                !(flags && flags[s.hostProfilePid])) {
                var all = store && typeof store.getAllProfiles === "function" ? store.getAllProfiles() : null;
                if (!all || Object.prototype.hasOwnProperty.call(all, s.hostProfilePid)) {
                    return s.hostProfilePid;
                }
            }
            return null; // archetypes/samples are material, never the recorder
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
        var rawPid = null, name = "", sample = false, pinnedPid = null;
        try {
            var store = window.FlexcapadesStore;
            var flags = window.SX && window.SX.State && typeof window.SX.State.getSampleFlags === "function"
                ? window.SX.State.getSampleFlags() : null;
            pinnedPid = pinnedSessionProfileId(store, flags);
            rawPid = pinnedPid || (store && typeof store.getActiveProfileId === "function"
                ? store.getActiveProfileId() : null);
            if (rawPid && store && typeof store.getProfileName === "function") {
                name = String(store.getProfileName(rawPid) || "");
            }
            sample = !!(rawPid && flags && flags[rawPid]);
        } catch (e) { rawPid = null; }
        var recording = !!rawPid && !sample;
        return {
            pid: recording ? rawPid : null,
            activePid: rawPid || null,
            pinned: !!pinnedPid,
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
        var code = String(roomCode || "");
        var store = roomSeatStore();
        if (role === "host") {
            /* Host seat identity belongs to the room itself, never
               to whichever profile was active before vs after refresh
               (m119). Keying by profile/guest caused a refresh after
               profile load to mint a second host-* seat that relay.php
               rejected with 403 on door/info/focus. */
            var hostKey = code + "|host";
            if (store[hostKey]) return { id: store[hostKey], resumed: true };
            var prefix = code + "|";
            var legacyId = null;
            if (typeof store[prefix + "guest"] === "string" &&
                /^host-[A-Za-z0-9-]+$/.test(store[prefix + "guest"])) {
                legacyId = store[prefix + "guest"];
            } else {
                var keys = Object.keys(store);
                for (var i = 0; i < keys.length; i++) {
                    if (keys[i].indexOf(prefix) === 0 &&
                        typeof store[keys[i]] === "string" &&
                        /^host-[A-Za-z0-9-]+$/.test(store[keys[i]])) {
                        legacyId = store[keys[i]];
                        break;
                    }
                }
            }
            if (legacyId) {
                store[hostKey] = legacyId;
                try { sxLocalStore().set("sxRoomSeats", JSON.stringify(store)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:6674", e); }
                return { id: legacyId, resumed: true };
            }
            var hid = randId("host");
            store[hostKey] = hid;
            try { sxLocalStore().set("sxRoomSeats", JSON.stringify(store)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:6674", e); }
            return { id: hid, resumed: false };
        }
        var who = (identity && (identity.uuid || identity.pid)) || "guest";
        var key = code + "|" + who;
        if (store[key]) return { id: store[key], resumed: true };
        var id = randId("guest");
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
                seatId: (typeof rec.seatId === "string" && rec.seatId) ? rec.seatId : null,
                phrase: rec.phrase || null, rawKey: rec.rawKey || null,
                name: rec.name || "", profilePid: rec.profilePid || null,
                consoleOnly: rec.consoleOnly === true,
                consoleOnlyExplicit: rec.consoleOnlyExplicit === true,
                veil: !!rec.veil, privateChoice: !!rec.privateChoice,
                discordVoice: !!rec.discordVoice,
                discordUrl: rec.discordUrl || null,
                discordChannel: rec.discordChannel || null,
                ts: Date.now()
            }));
            /* Recent rooms chooser (Jason, 2026-12-27): same
               device-only record feeds the Session recent list. */
            try {
                if (typeof window !== "undefined" && window.SX &&
                    typeof window.SX.sxRecentRoomsRecord === "function")
                    window.SX.sxRecentRoomsRecord(rec);
            } catch (e2) { /* recent list is best-effort */ }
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
                facilitator: m.facilitator || null,
                aiDisconnected: !!m.aiDisconnected,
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
            facilitator: rec.facilitator || null,
            aiDisconnected: !!rec.aiDisconnected,
            configClientSeq: rec.configClientSeq || 0
        };
        if (mcpExpired(ui.mcp)) {
            ui.mcp = null; clearMcpBinding(); return false;
        }
        /* Host claim may have flipped while away/refreshing:
           first poll reconciles host_profile (10h43). */
        if ((ui.mcp.hostProfileUuid || null) !==
                (s.ratingParticipation ? (s.profileUuid || null) : null)) {
            ui.mcp.pendingHostProfile = true;
        }
        flushCommentsToMcp(); flushGhostStatesToMcp();
        forwardConfigToMcp(); forwardFloorToMcp(true);
        forwardRatingStateToMcp(true); relayVoiceConsent(s);
        startMcpPolling(); updateMcpPanel();
        status("Sage chat reconnected after refresh — same binding, no re-paste needed.");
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
        return {
        ownProfileId: ownProfileId, ownRatingRecord: ownRatingRecord, ownAllRatings: ownAllRatings,
            ownSharedRatings: ownSharedRatings, profileUuidFor: profileUuidFor,
            ownProfileIdentity: ownProfileIdentity, isGenericRoomName: isGenericRoomName,
            ensureAddressableRoomName: ensureAddressableRoomName,
            ensureOwnRecordingProfile: ensureOwnRecordingProfile, roomSeatStore: roomSeatStore,
            seatIdFor: seatIdFor, ACTIVE_ROOM_KEY: ACTIVE_ROOM_KEY,
            persistActiveRoom: persistActiveRoom, readActiveRoom: readActiveRoom,
            clearActiveRoom: clearActiveRoom, MCP_BIND_KEY: MCP_BIND_KEY,
            persistMcpBinding: persistMcpBinding, readMcpBinding: readMcpBinding,
            clearMcpBinding: clearMcpBinding, restoreMcpBinding: restoreMcpBinding,
            memberLabel: memberLabel, duplicateProfileSeats: duplicateProfileSeats
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_OWN_PROFILE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_OWN_PROFILE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
