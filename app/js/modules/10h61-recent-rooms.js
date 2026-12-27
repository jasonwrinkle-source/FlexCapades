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
   ================================================================ */
(function () {
    "use strict";
    var RECENT_ROOMS_KEY = "sxRecentRooms.v1";
    var RECENT_PROFILES_KEY = "sxRecentProfiles.v1";
    var MAX_ROOMS = 12, MAX_PROFILES = 24;
    var EXPIRY_MS = 7 * 24 * 3600 * 1000;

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

    var api = { RECENT_ROOMS_KEY: RECENT_ROOMS_KEY,
        RECENT_PROFILES_KEY: RECENT_PROFILES_KEY,
        normalizeRooms: normalizeRooms, recordRoom: recordRoom,
        sharedPeople: sharedPeople, normalizeProfiles: normalizeProfiles,
        recordProfiles: recordProfiles };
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
    function record(rec) {
        if (!rec || !rec.code) return;
        var entry = Object.assign({}, rec, {
            origin: window.location.origin, path: window.location.pathname });
        write(RECENT_ROOMS_KEY,
            recordRoom(read(RECENT_ROOMS_KEY, normalizeRooms), entry));
        render();
    }
    function recordMembers(code, members, me, role) {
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
    function render() {
        var host = document.querySelector("#sxSentinelRoom [data-room-no-room]");
        if (!host) return;
        var rooms = read(RECENT_ROOMS_KEY, normalizeRooms);
        var profiles = read(RECENT_PROFILES_KEY, normalizeProfiles);
        var box = host.querySelector("[data-recent-rooms]");
        if (!rooms.length && !profiles.length) { if (box) box.remove(); return; }
        if (!box) {
            box = document.createElement("div");
            box.setAttribute("data-recent-rooms", "");
            host.appendChild(box);
        }
        var html = "";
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
    var iv = setInterval(function () {
        render();
        if (document.querySelector("[data-recent-rooms]") || ++tries > 60) clearInterval(iv);
    }, 1000);
})();
