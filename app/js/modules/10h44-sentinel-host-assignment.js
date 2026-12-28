/* ================================================================
   10h44-sentinel-host-assignment.js — Session room, Phase 3 seam
   (Host / Co-host assignment + host-leaves inheritance, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var broadcastFloor = deps.broadcastFloor;
        var broadcastFocus = deps.broadcastFocus;
        var clearSharedMember = deps.clearSharedMember;
        var cloneJson = deps.cloneJson;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var refreshRoomCap = deps.refreshRoomCap;
        var relay = deps.relay;
        var sxLocalStore = deps.sxLocalStore;
        var syncRoomCapInfo = deps.syncRoomCapInfo;
        var syncRoomStore = deps.syncRoomStore;
        var ui = deps.ui;
        var uniq = deps.uniq;

    /* ---------- host-leaves inheritance (Jason, 2026-12-18) ----------
       When the host leaves, the earliest admitted remaining seat
       inherits most controls: focus/agenda, admission, floor and
       comment arbitration, facilitator mode, live config (incl.
       Allow), Connect chat AI, and Stager to add profiles
       that phone holds. What never inherits is another person's
       host-only sharing: consent was given to the departed host,
       so host-audience copies are cleared everywhere and each
       person must opt in again to the new host. Group-shared
       opt-ins were given to the group and continue. */
    /* ---------- explicit Host / Co-host assignment (Jason, 2026-12-18) ----------
       Order is transparent: Host first, checked Co-hosts next in
       assignment order, then everyone else. The Host is explicitly
       selected in Stager (radio; selecting moves that profile
       to the top and makes it Recording-as). In a live room the
       host checks Co-hosts on the roster; a checked profile from
       Stager is assigned when its owner joins/admitted. Assignment
       carries seat IDs only — no profile UUID, rating, or detail
       rides in it. Co-hosts may advance/focus agenda topics, admit
       waiting seats, set facilitator mode (all as sealed intents
       the host phone validates/applies), send private words, see
       the nudge aggregate, and inherit first if the host leaves.
       They never receive host-only sharing, never assign roles,
       never Allow config; they may remove participant seats
       (Jason 2026-12-25), never the host seat. */
    var COHOST_PRESELECT_KEY = "sx_cohost_profiles_v1";
    function validSeatId(v) {
        return typeof v === "string" && /^[A-Za-z0-9_.:-]{1,80}$/.test(v);
    }
    function normalizeHostAssignment(raw, fallbackHostId) {
        raw = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
        var hostSeatId = validSeatId(raw.host_seat_id) ? raw.host_seat_id
            : (validSeatId(raw.hostSeatId) ? raw.hostSeatId
            : (validSeatId(fallbackHostId) ? fallbackHostId : null));
        var rawCohosts = Array.isArray(raw.cohost_seat_ids) ? raw.cohost_seat_ids
            : (Array.isArray(raw.cohostSeatIds) ? raw.cohostSeatIds : []);
        var cohostSeatIds = uniq(rawCohosts.filter(validSeatId))
            .filter(function (id) { return id !== hostSeatId; }).slice(0, 20);
        var seq = Math.max(0, Math.floor(Number(raw.seq) || 0));
        return { hostSeatId: hostSeatId, cohostSeatIds: cohostSeatIds, seq: seq };
    }
    function hostAssignmentOf(s) {
        if (!s) return normalizeHostAssignment(null, null);
        var raw = s.hostAssignment || (s.info && s.info.hostAssignment) || null;
        var a = normalizeHostAssignment(raw, s.hostId || (s.role === "host" ? s.me : null));
        // The live host seat is authority truth; a stale/forged
        // assignment naming another host never transfers control.
        if (s.hostId) a.hostSeatId = s.hostId;
        a.cohostSeatIds = a.cohostSeatIds.filter(function (id) {
            return id !== a.hostSeatId;
        });
        return a;
    }
    function isCohost(s, memberId) {
        if (!s) return false;
        var id = memberId || s.me;
        return hostAssignmentOf(s).cohostSeatIds.indexOf(id) >= 0;
    }
    /* Role and profile are separate (Jason, 2026-12-19):
       host/co-host is permission to run the room; a profile is
       whose ratings a device records. A console-only device has
       the permission without claiming a profile or rating. */
    function canControlRoom(s) {
        return !!(s && (s.role === "host" || isCohost(s)));
    }
    function isConsoleOnly(s) {
        return !!(s && s.ratingParticipation === false);
    }
    function memberConsoleOnly(s, memberId) {
        if (!s) return false;
        if ((memberId || s.me) === s.me) return isConsoleOnly(s);
        var m = s.members && s.members[memberId];
        return !!(m && m.consoleOnly);
    }
    function orderedMemberIds(s) {
        if (!s) return [];
        var a = hostAssignmentOf(s);
        var ids = Object.keys(s.members || {});
        var rank = {};
        if (a.hostSeatId) rank[a.hostSeatId] = 0;
        a.cohostSeatIds.forEach(function (id, i) { rank[id] = 1 + i; });
        return ids.sort(function (x, y) {
            var rx = rank[x] == null ? 1000 + ids.indexOf(x) : rank[x];
            var ry = rank[y] == null ? 1000 + ids.indexOf(y) : rank[y];
            return rx - ry;
        });
    }
    function applyHostAssignment(s, raw, opts) {
        opts = opts || {};
        if (!s) return null;
        var next = normalizeHostAssignment(raw, s.hostId || s.me);
        if (s.hostId) next.hostSeatId = s.hostId;
        next.cohostSeatIds = next.cohostSeatIds.filter(function (id) {
            var m = s.members && s.members[id];
            return id !== next.hostSeatId && (!opts.requireAdmitted || (m && m.admitted));
        });
        var cur = hostAssignmentOf(s);
        if (!opts.force && next.seq && cur.seq && next.seq < cur.seq) return cur;
        next.seq = Math.max(next.seq, cur.seq + (opts.bump ? 1 : 0));
        s.hostAssignment = next;
        if (s.info) s.info.hostAssignment = cloneJson(next);
        Object.keys(s.members || {}).forEach(function (id) {
            s.members[id].cohost = next.cohostSeatIds.indexOf(id) >= 0;
        });
        if (s.role === "host" && s.code && typeof relay === "function") {
            relay({ action: "set_cohosts", room: s.code, host: s.me,
                cohosts: next.cohostSeatIds }).catch(function () { return null; });
        }
        if (typeof syncRoomStore === "function") syncRoomStore("host-assignment");
        return next;
    }
    function cohostPreselectIds() {
        try {
            var v = JSON.parse(sxLocalStore().get(COHOST_PRESELECT_KEY) || "[]");
            return Array.isArray(v) ? v.filter(function (x) {
                return typeof x === "string" && x.length <= 120;
            }).slice(0, 50) : [];
        } catch (e) { return []; }
    }
    function setCohostPreselect(id, on) {
        if (!id) return cohostPreselectIds();
        var list = cohostPreselectIds().filter(function (x) { return x !== id; });
        if (on) list.push(id);
        try { sxLocalStore().set(COHOST_PRESELECT_KEY, JSON.stringify(list)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:852", e); }
        return list;
    }
    function successorCandidate(s, excludeId) {
        if (!s) return null;
        var admitted = Object.keys(s.members || {}).filter(function (id) {
            var m = s.members[id];
            return id !== excludeId && m && m.admitted;
        });
        var cohosts = hostAssignmentOf(s).cohostSeatIds.filter(function (id) {
            return admitted.indexOf(id) >= 0;
        });
        var named = admitted.filter(function (id) { return !s.members[id].veil; });
        /* A seat claiming a profile ID from an unenrolled device
           never inherits ahead of an enrolled or unclaiming seat:
           loading a shared profile must not become host takeover. */
        var trusted = named.filter(function (id) {
            var mm = s.members[id];
            return !mm.profileUuid || mm.authority === "enrolled";
        });
        return (cohosts[0] || trusted[0] || named[0] || admitted[0] || null);
    }
    function scrubHostOnlyCopies(s) {
        Object.keys((s && s.members) || {}).forEach(function (id) {
            var m = s.members[id];
            var consent = normalizeShareConsent(m.share, s.info);
            if (consent.audience === "host") {
                clearSharedMember(m);
                m.share = Object.assign({}, consent, { audience: "private" });
            }
        });
    }
    function handleHostDeparture(s, oldHostId, namedSuccessorId) {
        if (!s || !oldHostId || oldHostId === s.me) return null;
        var successorId = null;
        if (namedSuccessorId && namedSuccessorId !== oldHostId &&
            s.members[namedSuccessorId] && s.members[namedSuccessorId].admitted) {
            successorId = namedSuccessorId;
        } else {
            successorId = successorCandidate(s, oldHostId);
        }
        delete s.members[oldHostId];
        delete s.nudges[oldHostId];
        scrubHostOnlyCopies(s);
        // Own host-only opt-in was to the departed host: revoke it
        // rather than silently retargeting it at the successor.
        var own = normalizeShareConsent(s.share, s.info);
        if (own.audience === "host") {
            s.shareSeq = (s.shareSeq || own.seq || 0) + 1;
            s.share = Object.assign({}, own, { audience: "private", seq: s.shareSeq });
            delete s.share.hostId;
            var self = s.member(s.me);
            self.share = cloneJson(s.share);
            if (s.key && s.code && typeof s.post === "function") {
                s.post("share", { share: cloneJson(s.share) }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:906", e); });
            }
        }
        if (s.floor && s.floor.holder && s.floor.holder.id === oldHostId) {
            s.floor = Object.assign({}, s.floor, { holder: null, queue: [],
                seq: ((s.floor.seq || 0) + 1) });
        }
        if (successorId !== s.me) s.pendingConfig = null;
        s.hostId = successorId;
        s.inheritedHost = successorId === s.me;
        applyHostAssignment(s, {
            hostSeatId: successorId,
            cohostSeatIds: hostAssignmentOf(s).cohostSeatIds.filter(function (id) {
                return id !== oldHostId && id !== successorId &&
                    s.members[id] && s.members[id].admitted;
            }),
            seq: hostAssignmentOf(s).seq + 1
        }, { force: true });
        if (s.info) {
            s.info.hostEpoch = (Number(s.info.hostEpoch) || 0) + 1;
            if (successorId && s.members[successorId]) {
                s.info.hostName = s.members[successorId].name || s.info.hostName;
            }
            s.info.hostAssignment = cloneJson(hostAssignmentOf(s));
        }
        if (successorId === s.me) {
            s.role = "host";
            s.admitted = true;
            var me = s.member(s.me);
            me.admitted = true;
            if (s.info) {
                s.info.hostName = s.name || me.name || s.info.hostName;
                if (s.pub) s.info.hostPub = s.pub;
                s.info.agenda = s.agenda;
                s.info.questions = s.questions;
                s.info.focus = s.focus;
                s.info.floor = cloneJson(s.floor);
            }
            // Announce the new authority so every phone accepts
            // host controls from this seat and pairwise payloads
            // seal to this device's key from here on.
            syncRoomCapInfo(s);
            if (s.key && s.code && typeof s.post === "function") {
                s._successionPromise = relay({ action: "claim_host",
                        room: s.code, me: s.me })
                    .catch(function () { return null; })
                    .then(function () { return s.post("info", s.info); })
                    .then(function () { return refreshRoomCap(s); })
                    .then(function () { return s.broadcastRoster(); })
                    .then(function () {
                        if (s.focus && typeof broadcastFocus === "function" &&
                            typeof ui !== "undefined" && ui.session === s) {
                            return broadcastFocus(s.focus);
                        }
                        return null;
                    })
                    .then(function () {
                        if (typeof broadcastFloor === "function" &&
                            typeof ui !== "undefined" && ui.session === s) {
                            return broadcastFloor();
                        }
                        return null;
                    })
                    .catch(function () { return null; });
            }
        } else {
            s.role = "client";
        }
        if (typeof syncRoomStore === "function") syncRoomStore("host-departure");
        return successorId;
    }

        return {
            COHOST_PRESELECT_KEY: COHOST_PRESELECT_KEY, validSeatId: validSeatId, normalizeHostAssignment: normalizeHostAssignment,
            hostAssignmentOf: hostAssignmentOf, isCohost: isCohost, canControlRoom: canControlRoom,
            isConsoleOnly: isConsoleOnly, memberConsoleOnly: memberConsoleOnly, orderedMemberIds: orderedMemberIds,
            applyHostAssignment: applyHostAssignment, cohostPreselectIds: cohostPreselectIds, setCohostPreselect: setCohostPreselect,
            successorCandidate: successorCandidate, scrubHostOnlyCopies: scrubHostOnlyCopies, handleHostDeparture: handleHostDeparture
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_HOST_ASSIGNMENT = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_HOST_ASSIGNMENT = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
