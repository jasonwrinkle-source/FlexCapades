/* ================================================================
   01d-room-store.js — Single-source-of-truth reactive RoomStore
   shared by Stager (10g0, data-features.js) and Session (10h*,
   data-sentinel.js). Loaded in core bootstrap before both lazy
   packs, and required directly under Node.

   Eliminates Stager <-> Session state drift (e.g. host rating vs
   console-only seat state, MCP bound/disconnect status, solo vs
   group occupancy, and voice setup state) via normalized slices
   and structural-diff pub/sub notifications.
   ================================================================ */
(function () {
    "use strict";

    function initialState() {
        return {
            version: 0,
            session: {
                active: false,
                code: null,
                role: null,
                me: null,
                hostId: null,
                lobby: false,
                agendaBound: false,
                phrase: null,
                leftRoomCode: null,
                focusTopicId: null,
                admitted: false,
                rejected: false
            },
            hostSeat: {
                consoleOnly: false,
                consoleOnlyExplicit: false,
                ratingParticipation: null,
                profilePid: null,
                profileUuid: null,
                displayName: null,
                recording: false,
                reason: null
            },
            mcp: {
                hasBinding: false,
                bindingId: null,
                mcpRoomCode: null,
                bound: false,
                stopped: false,
                aiDisconnected: false,
                disconnectInFlight: false,
                canStop: false,
                facilitatorName: null,
                statusText: "Start room first.",
                statusTip: "",
                disconnectStatus: "",
                hostProfileUuid: null,
                pendingHostProfile: false,
                error: ""
            },
            occupancy: {
                solo: true,
                admittedCount: 0,
                waitingCount: 0,
                totalMembers: 0,
                cohostSeatIds: [],
                membersSig: "none"
            },
            voice: {
                transport: "local",
                voiceScope: null,
                voiceSessionId: null,
                discordState: null,
                discordInviteUrl: null,
                sig: "pre-room|local||"
            }
        };
    }

    var SLICES = ["session", "hostSeat", "mcp", "occupancy", "voice"];

    function cloneSlice(obj) {
        if (!obj || typeof obj !== "object") return obj;
        var out = Array.isArray(obj) ? [] : {};
        var keys = Object.keys(obj);
        for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            var v = obj[k];
            out[k] = (v && typeof v === "object") ? cloneSlice(v) : v;
        }
        return out;
    }

    function computeOccupancy(s, helpers) {
        if (!s || !s.members) {
            return {
                solo: true,
                admittedCount: 0,
                waitingCount: 0,
                totalMembers: 0,
                cohostSeatIds: [],
                membersSig: "none"
            };
        }
        var pids = Object.keys(s.members).sort();
        var admittedCount = 0;
        for (var i = 0; i < pids.length; i++) {
            var m = s.members[pids[i]];
            if (m && m.admitted) admittedCount++;
        }
        var waitingCount = pids.length - admittedCount;
        var solo = false;
        if (s.role === "host") {
            if (helpers && typeof helpers.roomOccupancy === "function") {
                try { solo = !!helpers.roomOccupancy(s).solo; } catch (e) { solo = admittedCount <= 1; }
            } else {
                var keys = {};
                for (var j = 0; j < pids.length; j++) {
                    var mm = s.members[pids[j]];
                    if (mm && mm.admitted && !mm.consoleOnly) {
                        keys[mm.profileUuid ? "uuid:" + String(mm.profileUuid).toLowerCase() : "seat:" + pids[j]] = true;
                    }
                }
                var hostKey = s.hostId || s.me;
                var hostM = hostKey ? s.members[hostKey] : null;
                if (hostKey) {
                    keys[hostM && hostM.profileUuid
                        ? "uuid:" + String(hostM.profileUuid).toLowerCase()
                        : "seat:" + String(hostKey)] = true;
                }
                solo = Object.keys(keys).length <= 1;
            }
        }
        var cohostSeatIds = [];
        if (helpers && typeof helpers.hostAssignmentOf === "function") {
            try {
                var a = helpers.hostAssignmentOf(s);
                if (a && Array.isArray(a.cohostSeatIds)) cohostSeatIds = a.cohostSeatIds.slice();
            } catch (e2) { cohostSeatIds = []; }
        } else if (s.hostAssignment && Array.isArray(s.hostAssignment.cohostSeatIds)) {
            cohostSeatIds = s.hostAssignment.cohostSeatIds.slice();
        } else if (s.assignment && Array.isArray(s.assignment.cohostSeatIds)) {
            cohostSeatIds = s.assignment.cohostSeatIds.slice();
        }
        var parts = [];
        for (var k = 0; k < pids.length; k++) {
            var id = pids[k];
            var mb = s.members[id] || {};
            parts.push([
                id,
                mb.admitted ? 1 : 0,
                mb.veil ? 1 : 0,
                mb.consoleOnly ? 1 : 0,
                mb.authority || "",
                (mb.share && mb.share.audience) || "",
                (mb.prereg && mb.prereg.status) || ""
            ].join(":"));
        }
        var membersSig = String(s.code || "") + "|" + parts.join("|") + "|" + JSON.stringify(cohostSeatIds);
        return {
            solo: solo,
            admittedCount: admittedCount,
            waitingCount: waitingCount,
            totalMembers: pids.length,
            cohostSeatIds: cohostSeatIds,
            membersSig: membersSig
        };
    }

    function projectSentinel(ui, helpers) {
        ui = ui || {};
        helpers = helpers || {};
        var s = ui.session || null;
        var m = ui.mcp || null;
        var session = s ? {
            active: true,
            code: s.code || null,
            role: s.role || null,
            me: s.me || null,
            hostId: s.hostId || null,
            lobby: !!s.lobby,
            agendaBound: !!s.agenda,
            phrase: s.phrase || null,
            leftRoomCode: ui.leftRoomCode || null,
            focusTopicId: (s.focus && s.focus.topicId) || null,
            admitted: !!s.admitted,
            rejected: !!s.rejected
        } : {
            active: false,
            code: null,
            role: null,
            me: null,
            hostId: null,
            lobby: false,
            agendaBound: false,
            phrase: null,
            leftRoomCode: ui.leftRoomCode || null,
            focusTopicId: null,
            admitted: false,
            rejected: false
        };

        var consoleOnly = false;
        var ident = null;
        if (s) {
            if (typeof helpers.isConsoleOnly === "function") {
                try { consoleOnly = !!helpers.isConsoleOnly(s); } catch (e) { consoleOnly = s.ratingParticipation === false; }
            } else {
                consoleOnly = s.ratingParticipation === false;
            }
            if (!consoleOnly && typeof helpers.ownProfileIdentity === "function") {
                try { ident = helpers.ownProfileIdentity() || null; } catch (e2) { ident = null; }
            }
        }
        var hostSeat = s ? {
            consoleOnly: consoleOnly,
            consoleOnlyExplicit: !!s.consoleOnlyExplicit,
            ratingParticipation: s.ratingParticipation === true ? true
                : (s.ratingParticipation === false ? false : null),
            profilePid: consoleOnly ? null : (s.roomProfilePid || s.hostProfilePid || (ident && ident.pid) || null),
            profileUuid: consoleOnly ? null : (s.profileUuid || (ident && ident.uuid) || null),
            displayName: s.name || (ident && ident.name) || null,
            recording: !consoleOnly && (s.ratingParticipation === true || !!(ident && ident.recording)),
            reason: consoleOnly ? "console-only" : ((ident && ident.reason) || null)
        } : initialState().hostSeat;

        var statusText = "Start room first.";
        var statusTip = "";
        if (s || m) {
            if (typeof helpers.mcpStatusText === "function") {
                try { statusText = String(helpers.mcpStatusText() || ""); } catch (e3) { statusText = m ? "Connected." : "Not connected."; }
            } else if (!m) {
                statusText = "Not connected.";
            } else if (m.aiDisconnected) {
                statusText = "AI disconnected.";
            } else if (m.stopped) {
                statusText = "Chat AI sync stopped.";
            } else if (m.facilitator && m.facilitator.name) {
                statusText = "Sage: " + m.facilitator.name + " connected and syncing.";
            } else if (m.bound) {
                statusText = "Chat AI connected and syncing.";
            } else {
                statusText = "Waiting for the chat AI to connect.";
            }
            if (typeof helpers.mcpStatusTip === "function") {
                try { statusTip = String(helpers.mcpStatusTip() || ""); } catch (e4) { statusTip = ""; }
            }
        }
        var mcp = {
            hasBinding: !!(m && m.bindingId),
            bindingId: (m && m.bindingId) || null,
            mcpRoomCode: (m && m.mcpRoomCode) || null,
            bound: !!(m && m.bound),
            stopped: !!(m && m.stopped),
            aiDisconnected: !!(m && m.aiDisconnected),
            disconnectInFlight: !!(m && m.disconnectInFlight),
            canStop: !!(m && m.bindingId && !m.stopped && !m.aiDisconnected),
            facilitatorName: (m && m.facilitator && m.facilitator.name) || null,
            statusText: statusText,
            statusTip: statusTip,
            disconnectStatus: (m && m.disconnectStatus) || "",
            hostProfileUuid: (m && m.hostProfileUuid) || null,
            pendingHostProfile: !!(m && m.pendingHostProfile),
            error: (m && m.error) || ""
        };

        var occupancy = computeOccupancy(s, helpers);

        var transport = "";
        if (typeof helpers.voiceTransport === "function") {
            try { transport = String(helpers.voiceTransport() || ""); } catch (e5) { transport = ""; }
        }
        if (!transport && ui._voiceTransport) transport = String(ui._voiceTransport);
        if (!transport) transport = "local";
        var ds = ui._discordState
            ? {
                state: ui._discordState.state || "",
                hearing: ui._discordState.hearing === true ? true
                    : (ui._discordState.hearing === false ? false : null),
                channel: ui._discordState.channel || "",
                attempt: Number(ui._discordState.attempt) || 0
            } : null;
        var invUrl = (ui._discordInvite && ui._discordInvite.url) || null;
        var voiceScope = (s && s.info && s.info.voiceScope) || null;
        var voiceSessionId = (s && s.voice && s.voice.sessionId) || null;
        var voiceSig = (s && s.role !== "host"
            ? (s.code || "") + ":guest:" + (voiceScope || "") + ":" +
              ((s.info && s.info.discordInvite && s.info.discordInvite.url) || "")
            : s && s.role === "host"
            ? (s.code || "") + ":" + (voiceSessionId || "")
            : "pre-room") + "|" + transport + "|" +
            (ds ? ds.state + ":" +
                (ds.hearing === true ? "1" : ds.hearing === false ? "0" : "") + ":" +
                ds.channel + ":" + ds.attempt : "") + "|" + (invUrl || "");

        var voice = {
            transport: transport,
            voiceScope: voiceScope,
            voiceSessionId: voiceSessionId,
            discordState: ds,
            discordInviteUrl: invUrl,
            sig: voiceSig
        };

        return {
            session: session,
            hostSeat: hostSeat,
            mcp: mcp,
            occupancy: occupancy,
            voice: voice
        };
    }

    function createRoomStore() {
        var state = initialState();
        var sigs = {};
        for (var i = 0; i < SLICES.length; i++) {
            sigs[SLICES[i]] = JSON.stringify(state[SLICES[i]]);
        }
        var subs = [];
        var nextSubId = 1;

        function getState() {
            return state;
        }

        function getSlice(name) {
            return state[name];
        }

        function notify(prevState, changed, meta) {
            if (!changed.length || !subs.length) return;
            var snap = subs.slice();
            for (var j = 0; j < snap.length; j++) {
                var sub = snap[j];
                if (sub.slices) {
                    var hit = false;
                    for (var k = 0; k < changed.length; k++) {
                        if (sub.slices.indexOf(changed[k]) >= 0) { hit = true; break; }
                    }
                    if (!hit) continue;
                }
                try {
                    sub.fn(state, prevState, changed, meta || null);
                } catch (err) {
                    if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") {
                        window.SX.sxErrLog("01d-room-store:subscriber", err);
                    }
                }
            }
        }

        function update(patch, meta) {
            if (!patch || typeof patch !== "object") return false;
            var prev = state;
            var next = null;
            var changed = [];
            for (var s = 0; s < SLICES.length; s++) {
                var name = SLICES[s];
                if (!(name in patch) || !patch[name] || typeof patch[name] !== "object") continue;
                var merged = Object.assign({}, cloneSlice(state[name]), cloneSlice(patch[name]));
                var nextSig = JSON.stringify(merged);
                if (nextSig !== sigs[name]) {
                    if (!next) {
                        next = {
                            version: state.version + 1,
                            session: state.session,
                            hostSeat: state.hostSeat,
                            mcp: state.mcp,
                            occupancy: state.occupancy,
                            voice: state.voice
                        };
                    }
                    next[name] = merged;
                    sigs[name] = nextSig;
                    changed.push(name);
                }
            }
            if (!next) return false;
            state = next;
            notify(prev, changed, meta);
            return true;
        }

        function subscribe(listener, slices) {
            if (typeof listener !== "function") return function () {};
            var entry = {
                id: nextSubId++,
                fn: listener,
                slices: Array.isArray(slices) && slices.length ? slices.slice() : null
            };
            subs.push(entry);
            return function unsubscribe() {
                for (var j = 0; j < subs.length; j++) {
                    if (subs[j].id === entry.id) {
                        subs.splice(j, 1);
                        return;
                    }
                }
            };
        }

        function syncFromSentinel(ui, helpers, reason) {
            var projected = projectSentinel(ui, helpers);
            return update(projected, { reason: reason || "sync" });
        }

        function reset(reason) {
            var fresh = initialState();
            return update({
                session: fresh.session,
                hostSeat: fresh.hostSeat,
                mcp: fresh.mcp,
                occupancy: fresh.occupancy,
                voice: fresh.voice
            }, { reason: reason || "reset" });
        }

        return {
            getState: getState,
            getSlice: getSlice,
            update: update,
            subscribe: subscribe,
            syncFromSentinel: syncFromSentinel,
            reset: reset,
            createRoomStore: createRoomStore
        };
    }

    var store = createRoomStore();
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxRoomStore = store;
    }
    if (typeof module !== "undefined" && module.exports) {
        module.exports = store;
    }
})();
