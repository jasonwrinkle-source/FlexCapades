/* ================================================================
   10h61-recent-rooms.js — Recent rooms + recent profiles
   (Jason, 2026-12-27): Session view chooser to resume a recent
   room, and people talked with — explicitly shared profiles
   only. A person appears only when their profile was shared
   into a room with you (share audience "group", or "host" when
   you were host) and carries a profile ID. Unshared guests stay
   unnamed seats, never inferred; group members appear only if
   their profile was shared there. Device-only storage, same
   7-day expiry as the active-room record; join material never
   leaves this device. Forget removes a room and its key.

   Return triggers (Jason, 2026-12-27): a reason to come back
   that is better than a reconvene date — a parked question
   answered, a partner who rated more, a recap ready. Pull
   only: they wait in Session until the person returns of
   their own accord. No notifications, no reminders, no
   streaks or guilt copy, and nothing is sent anywhere.
   Sources keep their existing consent: carryover packets are
   participant-approved and exact-people (10h7/10j); partner
   ratings are observed only from a profile explicitly shared
   to the group (or to me as host), count only — never topic
   names or rating values. The skin picker is deliberately
   not a surface: personal names do not belong in a menu.
   ================================================================ */
(function () {
    "use strict";
    var RECENT_ROOMS_KEY = "sxRecentRooms.v1";
    var RECENT_PROFILES_KEY = "sxRecentProfiles.v1";
    var RETURN_KEY = "sxReturnTriggers.v1";
    /* Written by 10j-convergence; read here, never rewritten. */
    var CARRYOVER_INDEX_KEY = "sx_carryover_by_people_v1";
    var MAX_ROOMS = 12, MAX_PROFILES = 24, MAX_TRIGGERS = 6;
    var EXPIRY_MS = 7 * 24 * 3600 * 1000;
    /* Matches the carryover packet TTL (10h7 default). */
    var TRIGGER_EXPIRY_MS = 14 * 24 * 3600 * 1000;

    function str(v, n) { return String(v == null ? "" : v).slice(0, n || 200); }
    function esc(v) {
        return str(v, 500).replace(/&/g, "&amp;").replace(/</g, "&lt;")
            .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function cleanPeople(raw) {
        var seen = {}, out = [];
        (Array.isArray(raw) ? raw : []).forEach(function (p) {
            if (!p || !p.profileUuid || !p.name) return;
            var id = str(p.profileUuid, 80);
            if (seen[id]) return; seen[id] = 1;
            out.push({ profileUuid: id, name: str(p.name, 60) });
        });
        return out.slice(0, 40);
    }
    function cleanRoom(raw, now) {
        if (!raw || !raw.code || (!raw.phrase && !raw.rawKey)) return null;
        var ts = Number(raw.ts) || 0;
        if (!ts || now - ts > EXPIRY_MS) return null;
        return {
            code: str(raw.code, 12).toUpperCase(),
            role: raw.role === "host" ? "host" : "client",
            phrase: raw.phrase ? str(raw.phrase, 200) : null,
            rawKey: raw.rawKey ? str(raw.rawKey, 500) : null,
            name: str(raw.name, 60), profilePid: raw.profilePid || null,
            origin: /^https:\/\/[a-z0-9.-]+$/i.test(str(raw.origin, 120)) ? str(raw.origin, 120) : "",
            path: /^\/[A-Za-z0-9/_.-]*$/.test(str(raw.path, 200)) ? str(raw.path, 200) : "",
            people: cleanPeople(raw.people), ts: ts
        };
    }
    function normalizeRooms(raw, now) {
        now = now || Date.now();
        var seen = {}, out = [];
        (Array.isArray(raw) ? raw : []).forEach(function (r) {
            var c = cleanRoom(r, now);
            if (!c || seen[c.code]) return; seen[c.code] = 1; out.push(c);
        });
        return out.sort(function (a, b) { return b.ts - a.ts; }).slice(0, MAX_ROOMS);
    }
    function recordRoom(list, entry, now) {
        now = now || Date.now();
        var rooms = normalizeRooms(list, now);
        var fresh = cleanRoom(Object.assign({}, entry, { ts: now }), now);
        if (!fresh) return rooms;
        var prior = rooms.filter(function (r) { return r.code === fresh.code; })[0];
        if (prior && !fresh.people.length) fresh.people = prior.people;
        if (prior && !fresh.origin) { fresh.origin = prior.origin; fresh.path = prior.path; }
        return normalizeRooms([fresh].concat(rooms.filter(function (r) {
            return r.code !== fresh.code;
        })), now);
    }
    /* Explicitly shared only: profile ID present, admitted, not
       me, not veiled, share audience group — or host when I am
       host. Private/unshared seats never appear. */
    function sharedPeople(members, me, role) {
        var out = [];
        Object.keys(members || {}).forEach(function (id) {
            var m = members[id];
            if (!m || id === me || !m.admitted || !m.profileUuid || m.veil) return;
            var audience = m.share && m.share.audience;
            if (audience !== "group" && !(audience === "host" && role === "host")) return;
            if (!m.name) return;
            out.push({ profileUuid: str(m.profileUuid, 80), name: str(m.name, 60) });
        });
        return cleanPeople(out);
    }
    function normalizeProfiles(raw, now) {
        now = now || Date.now();
        var seen = {}, out = [];
        (Array.isArray(raw) ? raw : []).forEach(function (p) {
            if (!p || !p.profileUuid || !p.name) return;
            var ts = Number(p.ts) || 0;
            if (!ts || now - ts > EXPIRY_MS) return;
            var id = str(p.profileUuid, 80);
            if (seen[id]) return; seen[id] = 1;
            out.push({ profileUuid: id, name: str(p.name, 60),
                roomCode: str(p.roomCode, 12).toUpperCase(), ts: ts });
        });
        return out.sort(function (a, b) { return b.ts - a.ts; }).slice(0, MAX_PROFILES);
    }
    function recordProfiles(list, people, roomCode, now) {
        now = now || Date.now();
        var fresh = cleanPeople(people).map(function (p) {
            return { profileUuid: p.profileUuid, name: p.name,
                roomCode: str(roomCode, 12).toUpperCase(), ts: now };
        });
        var ids = {};
        fresh.forEach(function (p) { ids[p.profileUuid] = 1; });
        return normalizeProfiles(fresh.concat(normalizeProfiles(list, now)
            .filter(function (p) { return !ids[p.profileUuid]; })), now);
    }

    /* ---- return triggers: pure logic ---- */
    function emptyReturnState() {
        return { v: 1, baselines: {}, triggers: [], dismissed: {} };
    }
    function normalizeReturnState(raw, now) {
        now = now || Date.now();
        var out = emptyReturnState();
        if (!raw || typeof raw !== "object") return out;
        var base = raw.baselines && typeof raw.baselines === "object"
            ? raw.baselines : {};
        Object.keys(base).slice(0, 40).forEach(function (id) {
            var b = base[id];
            if (!b || !b.name) return;
            out.baselines[str(id, 80)] = {
                count: Math.max(0, Math.floor(Number(b.count) || 0)),
                name: str(b.name, 60),
                roomCode: str(b.roomCode, 12).toUpperCase(),
                at: Number(b.at) || 0 };
        });
        (Array.isArray(raw.triggers) ? raw.triggers : [])
            .forEach(function (t) {
                if (!t || t.kind !== "partner_rated" || !t.name
                    || !t.profileUuid) return;
                var exp = Number(t.expires_at) || 0;
                if (!exp || now >= exp) return;
                out.triggers.push({
                    key: "partner_rated:" + str(t.profileUuid, 80),
                    kind: "partner_rated",
                    profileUuid: str(t.profileUuid, 80),
                    name: str(t.name, 60),
                    newCount: Math.max(1,
                        Math.floor(Number(t.newCount) || 1)),
                    roomCode: str(t.roomCode, 12).toUpperCase(),
                    at: Number(t.at) || 0, expires_at: exp });
            });
        var dis = raw.dismissed && typeof raw.dismissed === "object"
            ? raw.dismissed : {};
        Object.keys(dis).slice(0, 80).forEach(function (k) {
            var at = Number(dis[k]) || 0;
            if (at && now - at < 30 * 24 * 3600 * 1000) {
                out.dismissed[str(k, 300)] = at;
            }
        });
        return out;
    }
    function ratedCount(m) {
        var r = m && m.ratings && typeof m.ratings === "object"
            ? m.ratings : {};
        return Object.keys(r).filter(function (k) {
            return r[k] != null;
        }).length;
    }
    /* Observe shared partners' rating counts. First sight is
       a baseline, never a trigger: we claim newness only for
       growth we actually witnessed. The baseline is a
       high-water mark, so withdrawing and re-sharing the
       same ratings never re-triggers. A partner seen veiled
       or no longer sharing to us is purged — revocation we
       witness is honored immediately. Count only. */
    function observePartnerRatings(rawState, members, me, role,
            roomCode, now) {
        now = now || Date.now();
        var state = normalizeReturnState(rawState, now);
        Object.keys(members || {}).forEach(function (id) {
            var m = members[id];
            if (!m || id === me || !m.admitted || !m.profileUuid) {
                return;
            }
            var uuid = str(m.profileUuid, 80);
            var audience = m.share && m.share.audience;
            var entitled = !m.veil && !m.consoleOnly && m.name
                && (audience === "group"
                    || (audience === "host" && role === "host"));
            if (!entitled) {
                delete state.baselines[uuid];
                state.triggers = state.triggers.filter(function (t) {
                    return t.profileUuid !== uuid;
                });
                return;
            }
            var count = ratedCount(m);
            var base = state.baselines[uuid];
            if (!base) {
                state.baselines[uuid] = { count: count,
                    name: str(m.name, 60),
                    roomCode: str(roomCode, 12).toUpperCase(),
                    at: now };
                return;
            }
            base.name = str(m.name, 60);
            if (count <= base.count) return;
            var delta = count - base.count;
            base.count = count;
            base.roomCode = str(roomCode, 12).toUpperCase();
            base.at = now;
            var key = "partner_rated:" + uuid;
            var prior = state.triggers.filter(function (t) {
                return t.key === key;
            })[0];
            if (prior) {
                prior.newCount += delta;
                prior.name = base.name;
                prior.roomCode = base.roomCode;
                prior.at = now;
                prior.expires_at = now + TRIGGER_EXPIRY_MS;
            } else {
                state.triggers.push({ key: key,
                    kind: "partner_rated", profileUuid: uuid,
                    name: base.name, newCount: delta,
                    roomCode: base.roomCode, at: now,
                    expires_at: now + TRIGGER_EXPIRY_MS });
            }
            /* Growth after a dismissal is new again. */
            delete state.dismissed[key];
        });
        return state;
    }
    /* Derived from approved carryover packets. Expired,
       revoked, or unkeyed packets get silence, exactly as
       the recap itself does (10h7 recapLines). */
    function carryoverTriggers(packets, dismissed, now) {
        now = now || Date.now();
        dismissed = dismissed || {};
        var list = Array.isArray(packets) ? packets
            : Object.keys(packets || {}).map(function (k) {
                return packets[k];
            });
        var out = [];
        list.forEach(function (p) {
            if (!p || p.revoked || !p.people_key
                || !(Number(p.expires_at) > now)) return;
            var items = (Array.isArray(p.items) ? p.items : [])
                .filter(function (i) {
                    return i && !(i.revoked_by || []).length;
                });
            var people = (Array.isArray(p.participants)
                ? p.participants : []).map(function (n) {
                    return str(n, 60);
                }).filter(Boolean);
            var answered = items.filter(function (i) {
                return i.kind === "question"
                    && i.outcome === "answered";
            });
            if (answered.length) {
                var aKey = "parked_answered:" + p.people_key
                    + ":" + (Number(p.created_at) || 0) + ":"
                    + answered.map(function (i) {
                        return str(i.id, 80);
                    }).sort().join(",");
                if (!dismissed[aKey]) {
                    out.push({ key: aKey,
                        kind: "parked_answered",
                        text: str(answered[0].text, 240),
                        count: answered.length, people: people,
                        roomCode: str(p.room_code, 12)
                            .toUpperCase(),
                        at: Number(p.created_at) || 0,
                        expires_at: Number(p.expires_at) });
                }
            }
            var parked = items.filter(function (i) {
                return i.kind === "question"
                    && i.outcome !== "answered"
                    && i.outcome !== "withdrawn";
            }).length;
            var commitments = items.filter(function (i) {
                return i.kind === "commitment";
            }).length;
            if (!items.length
                && !(p.receipt_topics || []).length) return;
            var rKey = "recap_ready:" + p.people_key + ":"
                + (Number(p.created_at) || 0);
            if (dismissed[rKey]) return;
            out.push({ key: rKey, kind: "recap_ready",
                people: people, parked: parked,
                commitments: commitments,
                roomCode: str(p.room_code, 12).toUpperCase(),
                at: Number(p.created_at) || 0,
                expires_at: Number(p.expires_at) });
        });
        return out;
    }
    /* opts.returnedBefore: page-load time. A recap saved or
       ratings seen during this visit surface on the NEXT
       visit — this is a reason to return, not an in-session
       nag. Answered parked questions surface whenever. */
    function returnTriggers(rawState, packets, now, opts) {
        now = now || Date.now();
        var state = normalizeReturnState(rawState, now);
        var before = opts && Number(opts.returnedBefore) || 0;
        var rank = { parked_answered: 0, partner_rated: 1,
            recap_ready: 2 };
        var all = state.triggers.filter(function (t) {
            return !state.dismissed[t.key]
                && (!before || t.at < before);
        }).concat(carryoverTriggers(packets, state.dismissed, now)
            .filter(function (t) {
                return t.kind !== "recap_ready"
                    || !before || t.at < before;
            }));
        return all.sort(function (a, b) {
            return (rank[a.kind] - rank[b.kind]) || (b.at - a.at);
        }).slice(0, MAX_TRIGGERS);
    }
    function dismissReturnTrigger(rawState, key, now) {
        now = now || Date.now();
        var state = normalizeReturnState(rawState, now);
        state.triggers = state.triggers.filter(function (t) {
            return t.key !== key;
        });
        if (key) state.dismissed[str(key, 300)] = now;
        return state;
    }

    var api = { RECENT_ROOMS_KEY: RECENT_ROOMS_KEY,
        RECENT_PROFILES_KEY: RECENT_PROFILES_KEY,
        RETURN_KEY: RETURN_KEY,
        normalizeRooms: normalizeRooms, recordRoom: recordRoom,
        sharedPeople: sharedPeople, normalizeProfiles: normalizeProfiles,
        recordProfiles: recordProfiles,
        normalizeReturnState: normalizeReturnState,
        observePartnerRatings: observePartnerRatings,
        carryoverTriggers: carryoverTriggers,
        returnTriggers: returnTriggers,
        dismissReturnTrigger: dismissReturnTrigger };
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    if (typeof window === "undefined" || typeof document === "undefined") return;

    function store() {
        try { return window.localStorage; } catch (e) { return null; }
    }
    function read(key, normalize) {
        var s = store(); if (!s) return [];
        try { return normalize(JSON.parse(s.getItem(key) || "[]")); }
        catch (e) { return []; }
    }
    function write(key, value) {
        var s = store(); if (!s) return;
        try { s.setItem(key, JSON.stringify(value)); } catch (e) { /* full/blocked */ }
    }
    var lastPeopleSig = "";
    var pageLoadAt = Date.now();
    function readReturnState() {
        var s = store(); if (!s) return emptyReturnState();
        try {
            return normalizeReturnState(
                JSON.parse(s.getItem(RETURN_KEY) || "null"));
        } catch (e) { return emptyReturnState(); }
    }
    /* Carryover index is written through sxLocalStore (10j);
       read it the same way, raw localStorage as fallback. */
    function readCarryoverPackets() {
        try {
            var helpers = window.__SX_SENTINEL_HELPERS;
            var raw = helpers && helpers.sxLocalStore
                ? helpers.sxLocalStore().get(CARRYOVER_INDEX_KEY)
                : (store() && store().getItem(CARRYOVER_INDEX_KEY));
            var idx = raw ? JSON.parse(raw) : {};
            return (idx && typeof idx === "object") ? idx : {};
        } catch (e) { return {}; }
    }
    function record(rec) {
        if (!rec || !rec.code) return;
        var entry = Object.assign({}, rec, {
            origin: window.location.origin, path: window.location.pathname });
        write(RECENT_ROOMS_KEY,
            recordRoom(read(RECENT_ROOMS_KEY, normalizeRooms), entry));
        render();
    }
    function recordMembers(code, members, me, role) {
        /* Partner-rated observation runs on every roster
           render; it is idempotent (high-water baseline),
           and only writes when something actually changed. */
        var before = readReturnState();
        var after = observePartnerRatings(before, members,
            me, role, code);
        if (JSON.stringify(after) !== JSON.stringify(before)) {
            write(RETURN_KEY, after);
        }
        var people = sharedPeople(members, me, role);
        var sig = code + "|" + people.map(function (p) { return p.profileUuid; }).join(",");
        if (!people.length || sig === lastPeopleSig) return;
        lastPeopleSig = sig;
        write(RECENT_PROFILES_KEY, recordProfiles(
            read(RECENT_PROFILES_KEY, normalizeProfiles), people, code));
        var rooms = read(RECENT_ROOMS_KEY, normalizeRooms);
        var room = rooms.filter(function (r) { return r.code === code; })[0];
        if (room) {
            room.people = cleanPeople(people.concat(room.people));
            write(RECENT_ROOMS_KEY, normalizeRooms(rooms));
        }
        render();
    }
    function when(ts) {
        var d = new Date(ts), today = new Date();
        if (d.toDateString() === today.toDateString()) return "today";
        return d.toISOString().slice(0, 10);
    }
    function resume(room) {
        if (room.origin && room.origin !== window.location.origin) {
            if (room.rawKey) {
                window.location.href = room.origin + (room.path || "/") +
                    "#room=" + encodeURIComponent(room.code) +
                    "&k=" + encodeURIComponent(room.rawKey);
                return;
            }
            window.location.href = room.origin + (room.path || "/");
            return;
        }
        write("sxActiveRoom.v1", {
            v: 1, code: room.code, role: room.role, seatId: null,
            phrase: room.phrase, rawKey: room.rawKey, name: room.name,
            profilePid: room.profilePid, consoleOnly: false,
            veil: false, privateChoice: false, discordVoice: false,
            discordUrl: null, discordChannel: null, ts: Date.now() });
        window.location.reload();
    }
    function triggerHtml(t, rooms) {
        var label, detail;
        if (t.kind === "parked_answered") {
            label = "Parked question answered";
            detail = "\u201c" + esc(t.text) + "\u201d"
                + (t.count > 1
                    ? " (+" + (t.count - 1) + " more)" : "");
        } else if (t.kind === "partner_rated") {
            label = "Partner rated more";
            detail = esc(t.name) + " rated " + t.newCount
                + " more topic" + (t.newCount === 1 ? "" : "s")
                + " since you last saw their shared profile."
                + " Count only \u2014 topics and ratings stay"
                + " theirs to share in the room.";
        } else {
            label = "Recap ready";
            var bits = [];
            if (t.parked) bits.push(t.parked + " parked");
            if (t.commitments) {
                bits.push(t.commitments + " commitment"
                    + (t.commitments === 1 ? "" : "s"));
            }
            detail = "Sage can open with where "
                + (t.people.length
                    ? esc(t.people.join(", ")) : "this group")
                + " left off"
                + (bits.length ? " \u2014 " + bits.join(", ") : "")
                + ".";
        }
        var resumable = t.roomCode && rooms.some(function (r) {
            return r.code === t.roomCode;
        });
        return '<div class="safety-row" data-return-trigger="'
            + esc(t.kind) + '"><span><strong>' + label
            + "</strong><br>" + detail + "</span>"
            + (resumable
                ? '<button type="button" class="action-btn primary"'
                    + ' data-recent-resume="' + esc(t.roomCode)
                    + '">Resume</button>'
                : "")
            + '<button type="button" class="action-btn"'
            + ' data-return-dismiss="' + esc(t.key)
            + '">Dismiss</button></div>';
    }
    function render() {
        var host = document.querySelector("#sxSentinelRoom [data-room-no-room]");
        if (!host) return;
        var rooms = read(RECENT_ROOMS_KEY, normalizeRooms);
        var profiles = read(RECENT_PROFILES_KEY, normalizeProfiles);
        var triggers = returnTriggers(readReturnState(),
            readCarryoverPackets(), Date.now(),
            { returnedBefore: pageLoadAt });
        var box = host.querySelector("[data-recent-rooms]");
        if (!rooms.length && !profiles.length && !triggers.length) {
            if (box) box.remove(); return;
        }
        if (!box) {
            box = document.createElement("div");
            box.setAttribute("data-recent-rooms", "");
            host.appendChild(box);
        }
        var html = "";
        if (triggers.length) {
            html += '<h4 style="margin:12px 0 6px">Since last time</h4>'
                + '<p class="safety-hint">Waiting here when you '
                + "come back \u2014 on this device only, nothing "
                + "sent, no reminders.</p>"
                + triggers.map(function (t) {
                    return triggerHtml(t, rooms);
                }).join("");
        }
        if (rooms.length) {
            html += '<h4 style="margin:12px 0 6px">Recent rooms</h4>' +
                '<p class="safety-hint">On this device only; forgotten after 7 days.</p>';
            rooms.forEach(function (r) {
                html += '<div class="safety-row" data-recent-room="' + esc(r.code) + '">' +
                    '<span><strong>' + esc(r.code) + "</strong> · " +
                    (r.role === "host" ? "you hosted" : "you joined") + " · " + when(r.ts) +
                    (r.origin ? " · " + esc(r.origin.replace("https://", "")) : "") +
                    (r.people.length ? "<br>with " + esc(r.people.map(function (p) {
                        return p.name; }).join(", ")) : "") + "</span>" +
                    '<button type="button" class="action-btn primary" data-recent-resume="' +
                    esc(r.code) + '">Resume</button>' +
                    '<button type="button" class="action-btn" data-recent-forget="' +
                    esc(r.code) + '">Forget</button></div>';
            });
        }
        if (profiles.length) {
            html += '<h4 style="margin:12px 0 6px">Recent profiles</h4>' +
                '<p class="safety-hint">Only profiles shared into a room with you.</p><ul>';
            profiles.forEach(function (p) {
                html += "<li>" + esc(p.name) + " · last room " + esc(p.roomCode) +
                    " · " + when(p.ts) + "</li>";
            });
            html += "</ul>";
        }
        if (box.innerHTML !== html) box.innerHTML = html;
    }
    document.addEventListener("click", function (ev) {
        var resumeBtn = ev.target.closest && ev.target.closest("[data-recent-resume]");
        var forgetBtn = ev.target.closest && ev.target.closest("[data-recent-forget]");
        var dismissBtn = ev.target.closest
            && ev.target.closest("[data-return-dismiss]");
        if (dismissBtn) {
            write(RETURN_KEY, dismissReturnTrigger(
                readReturnState(),
                dismissBtn.getAttribute("data-return-dismiss")));
            render();
            return;
        }
        if (resumeBtn) {
            var code = resumeBtn.getAttribute("data-recent-resume");
            var room = read(RECENT_ROOMS_KEY, normalizeRooms)
                .filter(function (r) { return r.code === code; })[0];
            if (room) resume(room);
        } else if (forgetBtn) {
            var fcode = forgetBtn.getAttribute("data-recent-forget");
            write(RECENT_ROOMS_KEY, read(RECENT_ROOMS_KEY, normalizeRooms)
                .filter(function (r) { return r.code !== fcode; }));
            render();
        }
    });
    window.SX = window.SX || {};
    window.SX.sxRecentRoomsRecord = record;
    window.SX.sxRecentRoomsMembers = recordMembers;
    window.SX.sxRecentRooms = api;
    var tries = 0;
    var iv = SexcapadesRuntime.TimerManager.setInterval(function () {
        render();
        if (document.querySelector("[data-recent-rooms]") || ++tries > 60) clearInterval(iv);
    }, 1000);
})();
