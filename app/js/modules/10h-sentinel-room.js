/* ================================================================
   10h-sentinel-room.js — Scene Sentinel room (multi-device).
   Jason's Dec 12 room-code design, built 2026-12-16.

   One host phone creates the room, holds the question list, advances
   the step, and approves joiners when approval is on. Clients join
   by QR / link, or by typed room code + key phrase, rate only their
   own profile, and follow the current step.

   The server relay (hosted/api/relay.php) is the default route and
   is blind: every payload — display names, the question list,
   ratings, profile payloads — is sealed on the sending phone with
   AES-GCM (WebCrypto) under a room key the server never sees. The
   key rides in the QR / join-link URL fragment (fragments are not
   sent to servers) or is derived from the key phrase the host
   screen shows for typed-code joins. The short room code alone is
   NOT the key.

   Room choices, made at creation:
   - Holding the code is enough to join (default), or the host
     approves each joiner first.
   - Profiles go to the host only (default), or everyone receives
     everyone's. Joiners see which mode the room uses before they
     confirm joining. Host-only payloads are additionally sealed to
     the host's own key (ECDH), so other room members cannot open
     them even though they hold the room key.
   - When a participant's Veil is on, their completion stays
     private: no "done" mark is shown for them, and in
     everyone-mode their values are withheld entirely.

   Roster cap: first 5 joiners free; a 6th gets the $5/30-day
   registration-window prompt (existing roster-cap mechanism) and
   the join is blocked. No payment is taken here.

   Direction is never contracted: the two flanks (give/receive on
   the Sex map, advocacy/receptivity on stance maps) are recorded
   and shown separately, never averaged. A missing rating means
   "no position", never neutral. Room copy stays vanilla-neutral
   so it works on every skin.
   ================================================================ */
(function () {
    "use strict";

    var RELAY_PATH = "api/relay.php";
    var FREE_JOINERS = 5;
    var POLL_MS = 1500;
    var WORDS = ("amber anchor apple arrow aspen atlas autumn bamboo banner basin beacon berry birch breeze bridge brook " +
        "cabin candle canyon cedar chalk charm cherry cider circle cliff clover cobalt comet copper coral creek crest " +
        "daisy dawn delta desert dolphin drift dune dusk eagle ember falcon fern ferry field finch flame flint flora " +
        "forest fossil frost garden garnet glacier glen harbor harvest hazel heron hill holly horizon indigo iris island " +
        "ivory jade jasper juniper karma kettle lagoon lake lantern lark laurel lava leaf lemon lilac linden lotus lunar " +
        "magnet mango maple marble marsh meadow mesa mint mirror mist moor moss nectar noble north oak oasis ocean olive " +
        "onyx opal orchard otter owl palm panda pearl pebble pepper pine pioneer plum pond poppy prairie quartz quill " +
        "rain raven reed reef ridge river robin rocky rose rowan ruby sage sail salmon sand sapphire scarlet sequoia " +
        "shadow shell shore sienna silk silver slate snow solar sparrow spice spruce stone storm stream summit sun " +
        "talon teal terra thistle tide tiger timber topaz trail tulip tundra umber valley velvet violet vista walnut " +
        "wave wheat willow wind winter wren yellow zephyr zinc").split(" ");

    /* ---------- small helpers ---------- */
    function b64u(buf) {
        var bytes = new Uint8Array(buf), s = "";
        for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
        return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    function unb64u(str) {
        str = String(str).replace(/-/g, "+").replace(/_/g, "/");
        while (str.length % 4) str += "=";
        var bin = atob(str), out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }
    function randId(prefix) {
        var a = new Uint8Array(9);
        crypto.getRandomValues(a);
        return prefix + "-" + b64u(a.buffer).replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
    }
    function roomCode() {
        var a = new Uint8Array(4), alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
        crypto.getRandomValues(a);
        var s = "";
        for (var i = 0; i < 4; i++) s += alphabet[a[i] % alphabet.length];
        return s;
    }
    function keyPhrase() {
        var a = new Uint8Array(4);
        crypto.getRandomValues(a);
        var words = [];
        for (var i = 0; i < 4; i++) words.push(WORDS[a[i] % WORDS.length]);
        return words.join("-");
    }
    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    /* ---------- crypto: room key + sealing ---------- */
    // The room key is 32 random bytes. The join link carries it in the
    // fragment; typed-code joiners derive the same key from the key
    // phrase with PBKDF2 (salt = room code, so the short code alone
    // still reveals nothing without the phrase).
    function keyFromPhrase(phrase, code) {
        var enc = new TextEncoder();
        return crypto.subtle.importKey("raw", enc.encode(String(phrase).trim().toLowerCase()), "PBKDF2", false, ["deriveKey"])
            .then(function (base) {
                return crypto.subtle.deriveKey(
                    { name: "PBKDF2", salt: enc.encode("capades-room:" + code), iterations: 120000, hash: "SHA-256" },
                    base, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
            });
    }
    function importRoomKey(rawB64u) {
        return crypto.subtle.importKey("raw", unb64u(rawB64u), { name: "AES-GCM" }, true, ["encrypt", "decrypt"]);
    }
    function exportRoomKey(key) {
        return crypto.subtle.exportKey("raw", key).then(b64u);
    }
    function seal(key, obj) {
        var iv = new Uint8Array(12);
        crypto.getRandomValues(iv);
        var plain = new TextEncoder().encode(JSON.stringify(obj));
        return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, plain).then(function (ct) {
            return { iv: b64u(iv.buffer), ct: b64u(ct) };
        });
    }
    function open(key, env) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(env.iv) }, key, unb64u(env.ct))
            .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
    }
    // Pairwise key to the host (host-only distribution): ECDH P-256,
    // HKDF to AES-GCM. The host's public key travels inside the sealed
    // room-info envelope; each client sends its public key in its
    // sealed join envelope.
    function makeKeyPair() {
        return crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
    }
    function exportPub(pair) {
        return crypto.subtle.exportKey("jwk", pair.publicKey);
    }
    function pairwiseKey(myPriv, theirPubJwk) {
        return crypto.subtle.importKey("jwk", theirPubJwk, { name: "ECDH", namedCurve: "P-256" }, false, [])
            .then(function (pub) {
                return crypto.subtle.deriveKey(
                    { name: "ECDH", public: pub }, myPriv,
                    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
            });
    }

    /* ---------- relay transport ---------- */
    function relayUrl() {
        try {
            var override = window.localStorage && localStorage.getItem("sxSentinelRelayUrl");
            if (override) return override;
        } catch (e) { /* storage may be unavailable */ }
        return new URL(RELAY_PATH, window.location.href).href;
    }
    function relay(body) {
        return fetch(relayUrl(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        }).then(function (r) {
            return r.json().catch(function () { return { ok: false, error: "Relay reply was not readable." }; })
                .then(function (j) { j._status = r.status; return j; });
        });
    }

    /* ---------- room session ---------- */
    function Session(role) {
        this.role = role;               // "host" | "client"
        this.me = randId(role === "host" ? "host" : "guest");
        this.seq = 0;
        this.lastSeen = 0;
        this.timer = null;
        this.members = {};              // id -> {name, admitted, done:{}, ratings:{}, profile}
        this.step = -1;
        this.questions = [];
        this.info = null;               // {approval, distribution, skin, hostPub}
        this.onChange = function () {};
        this.onError = function () {};
    }
    Session.prototype.post = function (kind, obj, to, keyOverride) {
        var self = this;
        return seal(keyOverride || this.key, obj).then(function (env) {
            return relay({
                action: "post", room: self.code, from: self.me,
                to: to || null, kind: kind, seq: ++self.seq, iv: env.iv, ct: env.ct
            });
        }).then(function (res) {
            if (!res.ok) throw res;
            return res;
        });
    };
    Session.prototype.poll = function () {
        var self = this;
        return relay({ action: "poll", room: this.code, me: this.me, after: this.lastSeen })
            .then(function (res) {
                if (!res.ok) { self.onError(res.error || "Relay poll failed."); return; }
                var chain = Promise.resolve();
                (res.envelopes || []).forEach(function (env) {
                    self.lastSeen = Math.max(self.lastSeen, env.id);
                    chain = chain.then(function () { return self.handle(env); });
                });
                return chain;
            })
            .catch(function () { self.onError("Cannot reach the room relay right now — retrying."); });
    };
    Session.prototype.startPolling = function () {
        var self = this;
        this.stopPolling();
        var tick = function () { self.poll().then(function () { self.timer = setTimeout(tick, POLL_MS); }); };
        tick();
    };
    Session.prototype.stopPolling = function () {
        if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    };
    Session.prototype.member = function (id) {
        if (!this.members[id]) {
            this.members[id] = { id: id, name: "(joining…)", admitted: false, done: {}, ratings: {}, profile: null, veil: false };
        }
        return this.members[id];
    };
    Session.prototype.handle = function (env) {
        var self = this;
        // Host-only payloads are sealed to the host pairwise; try the
        // room key first, then the pairwise key for that sender.
        return open(this.key, env).catch(function () {
            var m = self.members[env.from];
            if (self.role === "host" && m && m.pub) {
                return pairwiseKey(self.pair.privateKey, m.pub).then(function (k) { return open(k, env); });
            }
            throw new Error("unopenable");
        }).then(function (msg) {
            self.apply(env, msg);
            self.onChange();
        }).catch(function () {
            // An envelope we cannot open is not ours to read (e.g. a
            // host-only payload seen by another client). Skip quietly.
        });
    };
    Session.prototype.apply = function (env, msg) {
        var m;
        switch (env.kind) {
            case "info":
                if (this.role === "client") { this.info = msg; this.questions = msg.questions || []; }
                break;
            case "join":
                m = this.member(env.from);
                m.name = msg.name || "Guest";
                m.pub = msg.pub || null;
                m.veil = !!msg.veil;
                if (this.role === "host") {
                    if (!this.info.approval) this.admit(env.from);
                } else if (env.from === this.hostId) {
                    m.admitted = true;
                }
                break;
            case "admit":
                m = this.member(msg.who);
                m.admitted = true;
                if (msg.who === this.me) this.admitted = true;
                break;
            case "reject":
                if (msg.who === this.me) { this.rejected = true; }
                delete this.members[msg.who];
                break;
            case "roster":
                if (this.role === "client") {
                    var self = this;
                    (msg.members || []).forEach(function (r) {
                        var mm = self.member(r.id);
                        mm.name = r.name; mm.admitted = r.admitted;
                    });
                }
                break;
            case "step":
                this.step = msg.step;
                if (msg.questions) this.questions = msg.questions;
                break;
            case "rating":
                m = this.member(env.from);
                m.ratings[msg.topicId] = msg.rating;   // {a, b} flanks, either may be null = no position
                if (!msg.veiled) m.done[msg.topicId] = true;  // Veil: completion stays private
                break;
            case "profile":
                m = this.member(env.from);
                // Host-only mode: a client never accepts another
                // client's profile, even if one were broadcast.
                if (this.info && this.info.distribution === "host" && this.role !== "host" && env.from !== this.me) break;
                m.profile = msg.profile;
                m.name = msg.name || m.name;
                break;
            case "bye":
                delete this.members[env.from];
                break;
        }
    };
    Session.prototype.admit = function (id) {
        var m = this.member(id);
        m.admitted = true;
        var self = this;
        this.post("admit", { who: id }).then(function () { return self.broadcastRoster(); })
            .catch(function (e) { self.onError((e && e.error) || "Could not admit."); });
        this.onChange();
    };
    Session.prototype.broadcastRoster = function () {
        if (this.role !== "host") return Promise.resolve();
        var list = Object.keys(this.members).map(function (id) {
            var m = this.members[id];
            return { id: id, name: m.name, admitted: m.admitted };
        }, this);
        return this.post("roster", { members: list });
    };

    /* ---------- flank labels (map's own terms) ---------- */
    function flankLabels() {
        var isSex = false;
        try {
            if (window.SX && typeof window.SX.sxActiveSkinIsSex === "function") isSex = !!window.SX.sxActiveSkinIsSex();
            else if (/^sex\./.test(window.location.hostname)) isSex = true;
        } catch (e) { /* default to stance terms */ }
        return isSex ? ["Give", "Receive"] : ["Advocacy", "Receptivity"];
    }

    /* ---------- UI ---------- */
    var ui = { session: null, root: null, pendingJoin: null };

    function el(html) {
        var d = document.createElement("div");
        d.innerHTML = html;
        return d.firstElementChild;
    }
    function status(msg, isError) {
        var n = ui.root && ui.root.querySelector("[data-room-status]");
        if (n) { n.textContent = msg; n.style.color = isError ? "#fca5a5" : ""; }
    }

    function buildUi() {
        var host = document.querySelector("#safetyDialog .safety-sections") || document.querySelector("#safetyDialog");
        if (!host || document.getElementById("sxSentinelRoom")) return;
        var labels = flankLabels();
        var card = el(
            '<section class="safety-card" id="sxSentinelRoom" aria-labelledby="sxRoomTitle">' +
            '<h3 id="sxRoomTitle">Sentinel room — phones together</h3>' +
            '<p class="safety-hint">One phone hosts: it holds the questions and moves the group step by step. ' +
            'Everyone else joins with the room code and rates only their own profile. ' +
            'Names, questions and ratings are sealed on each phone before they travel — the relay in the middle cannot read them.</p>' +
            '<div data-room-home>' +
            '  <div class="safety-row"><label class="safety-field"><span>Your display name</span>' +
            '  <input type="text" data-room-name maxlength="40" placeholder="e.g. Alex"></label></div>' +
            '  <div class="safety-row"><button type="button" class="action-btn primary" data-room-create>Create a room (host)</button>' +
            '  <button type="button" class="action-btn" data-room-join-open>Join a room</button></div>' +
            '  <div data-room-create-box hidden>' +
            '    <label class="safety-field"><span>Questions, one per line</span>' +
            '    <textarea data-room-questions rows="5" style="width:100%"></textarea></label>' +
            '    <div class="safety-row"><button type="button" class="action-btn" data-room-fill>Use topics from this map</button></div>' +
            '    <label class="safety-pre-item"><input type="checkbox" data-room-approval> <span>Host approves each joiner first (off: holding the code is enough)</span></label>' +
            '    <label class="safety-pre-item"><input type="checkbox" data-room-everyone> <span>Everyone receives everyone\'s profile (off: host only — the default)</span></label>' +
            '    <div class="safety-row"><button type="button" class="action-btn primary" data-room-start>Start room</button></div>' +
            '  </div>' +
            '  <div data-room-join-box hidden>' +
            '    <div class="safety-row"><label class="safety-field"><span>Room code</span>' +
            '    <input type="text" data-room-code maxlength="8" style="text-transform:uppercase"></label>' +
            '    <label class="safety-field"><span>Key phrase (from the host screen)</span>' +
            '    <input type="text" data-room-phrase autocomplete="off"></label></div>' +
            '    <div class="safety-row"><button type="button" class="action-btn primary" data-room-lookup>Look up room</button></div>' +
            '    <div data-room-confirm hidden></div>' +
            '  </div>' +
            '</div>' +
            '<div data-room-live hidden></div>' +
            '<p class="safety-status" role="status" data-room-status></p>' +
            '</section>');
        host.insertBefore(card, host.firstElementChild);
        ui.root = card;
        wire(card, labels);
        // Arrived by QR / join link: #room=CODE&k=KEY (fragment only).
        var frag = parseFragment();
        if (frag.room && frag.k) {
            card.querySelector("[data-room-join-box]").hidden = false;
            card.querySelector("[data-room-code]").value = frag.room;
            lookupRoom(frag.room, null, frag.k);
        }
    }

    function parseFragment() {
        var out = {};
        (window.location.hash || "").replace(/^#/, "").split("&").forEach(function (part) {
            var i = part.indexOf("=");
            if (i > 0) out[decodeURIComponent(part.slice(0, i))] = decodeURIComponent(part.slice(i + 1));
        });
        return out;
    }
    function myName(card) {
        var v = (card.querySelector("[data-room-name]").value || "").trim();
        return v || "Guest";
    }

    function wire(card, labels) {
        card.querySelector("[data-room-create]").addEventListener("click", function () {
            card.querySelector("[data-room-create-box]").hidden = false;
            card.querySelector("[data-room-join-box]").hidden = true;
        });
        card.querySelector("[data-room-join-open]").addEventListener("click", function () {
            card.querySelector("[data-room-join-box]").hidden = false;
            card.querySelector("[data-room-create-box]").hidden = true;
        });
        card.querySelector("[data-room-fill]").addEventListener("click", function () {
            fillQuestions(card);
        });
        card.querySelector("[data-room-start]").addEventListener("click", function () {
            startHost(card).catch(function (e) { status((e && e.error) || "Could not start the room.", true); });
        });
        card.querySelector("[data-room-lookup]").addEventListener("click", function () {
            var code = (card.querySelector("[data-room-code]").value || "").trim().toUpperCase();
            var phrase = (card.querySelector("[data-room-phrase]").value || "").trim();
            if (!code || !phrase) { status("Enter the room code and the key phrase from the host screen.", true); return; }
            lookupRoom(code, phrase, null);
        });
        card.addEventListener("click", function (ev) {
            var t = ev.target;
            if (t.matches("[data-room-confirm-join]")) { confirmJoin(card); return; }
            if (!ui.session) return;
            if (t.matches("[data-room-advance]")) advance();
            else if (t.matches("[data-room-back]")) advance(-1);
            else if (t.matches("[data-room-close]")) closeRoom();
            else if (t.matches("[data-room-leave]")) leaveRoom();
            else if (t.matches("[data-room-admit]")) ui.session.admit(t.getAttribute("data-room-admit"));
            else if (t.matches("[data-room-reject]")) rejectMember(t.getAttribute("data-room-reject"));
            else if (t.matches("[data-room-send-rating]")) sendRating(card, labels);
        });
    }

    function fillQuestions(card) {
        var done = function (topics) {
            if (!topics || !topics.length) {
                status("No topic list is loaded on this map yet — type the questions, one per line.", true);
                return;
            }
            card.querySelector("[data-room-questions]").value =
                topics.slice(0, 12).map(function (t) { return t.label || t.id; }).join("\n");
            status("Filled with the first " + Math.min(12, topics.length) + " topics from this map — edit freely.");
        };
        if (window.SX && typeof window.SX.sxMapTalkTopics === "function") { done(window.SX.sxMapTalkTopics()); return; }
        if (window.SX && typeof window.SX.sxLoadScribe === "function") {
            window.SX.sxLoadScribe().then(function () {
                done(typeof window.SX.sxMapTalkTopics === "function" ? window.SX.sxMapTalkTopics() : []);
            }).catch(function () { done([]); });
            return;
        }
        done([]);
    }

    function parseQuestions(text) {
        return String(text || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean)
            .map(function (label, i) {
                var id = null;
                try {
                    var cat = window.SX && window.SX.SEXCAPADES_TOPIC_CATALOG;
                    if (cat && typeof cat.idForLabel === "function") id = cat.idForLabel(label);
                } catch (e) { /* label-only question */ }
                return { id: id || ("q" + (i + 1)), label: label };
            });
    }

    function startHost(card) {
        var questions = parseQuestions(card.querySelector("[data-room-questions]").value);
        if (!questions.length) { status("Add at least one question first.", true); return Promise.resolve(); }
        var approval = card.querySelector("[data-room-approval]").checked;
        var distribution = card.querySelector("[data-room-everyone]").checked ? "everyone" : "host";
        var s = new Session("host");
        s.code = roomCode();
        s.questions = questions;
        s.name = myName(card);
        var phrase = keyPhrase();
        s.phrase = phrase;
        return keyFromPhrase(phrase, s.code).then(function (key) {
            s.key = key;
            return makeKeyPair();
        }).then(function (pair) {
            s.pair = pair;
            return exportPub(pair);
        }).then(function (pub) {
            s.info = { approval: approval, distribution: distribution, hostPub: pub, questions: questions, hostName: s.name };
            return relay({ action: "create", room: s.code, host: s.me });
        }).then(function (res) {
            if (!res.ok) throw res;
            ui.session = s;
            s.onChange = renderLive;
            s.onError = function (m) { status(m, true); };
            var self = s.member(s.me);
            self.name = s.name; self.admitted = true;
            return s.post("info", s.info);
        }).then(function () {
            return s.post("join", { name: s.name });
        }).then(function () {
            s.startPolling();
            renderLive();
            status("Room is open. Show the code, key phrase, or QR to your group.");
        });
    }

    // Joiner flow: fetch + open the room-info envelope first, show the
    // room's mode, and only join after the person confirms.
    function lookupRoom(code, phrase, rawKeyB64u) {
        var s = new Session("client");
        s.code = code;
        var keyPromise = rawKeyB64u ? importRoomKey(rawKeyB64u) : keyFromPhrase(phrase, code);
        status("Looking up room " + code + "…");
        keyPromise.then(function (key) {
            s.key = key;
            return relay({ action: "poll", room: code, me: s.me, after: 0 });
        }).then(function (res) {
            if (!res.ok) throw res;
            var infoEnv = (res.envelopes || []).filter(function (e) { return e.kind === "info"; })[0];
            if (!infoEnv) throw { error: "That room has no host yet — check the code." };
            s.hostId = infoEnv.from;
            s.lastSeen = res.last || 0;
            return open(s.key, infoEnv);
        }).then(function (info) {
            s.info = info;
            s.questions = info.questions || [];
            ui.pendingJoin = s;
            var box = ui.root.querySelector("[data-room-confirm]");
            box.hidden = false;
            box.innerHTML =
                '<p class="safety-hint">Room <strong>' + esc(code) + '</strong>, hosted by <strong>' + esc(info.hostName || "the host") + '</strong>. ' +
                (info.distribution === "everyone"
                    ? "In this room, <strong>everyone receives everyone's profile</strong>."
                    : "In this room, <strong>only the host receives profiles</strong> — other guests never see yours.") + " " +
                (info.approval ? "The host approves each joiner before they take part."
                               : "Holding the code is enough to join.") + "</p>" +
                '<label class="safety-pre-item"><input type="checkbox" data-room-veil> <span>Keep my completion private (Veil): no “done” mark shows for me' +
                (info.distribution === "everyone" ? ", and my values are withheld from the group" : "") + "</span></label>" +
                '<div class="safety-row"><button type="button" class="action-btn primary" data-room-confirm-join>Join this room</button></div>';
            status("Check the room details, then join.");
        }).catch(function (e) {
            status((e && e.error) || "Could not open that room — check the code and key phrase.", true);
        });
    }

    function confirmJoin(card) {
        var s = ui.pendingJoin;
        if (!s) return;
        s.name = myName(card);
        var veilBox = card.querySelector("[data-room-veil]");
        s.veil = !!(veilBox && veilBox.checked);
        makeKeyPair().then(function (pair) {
            s.pair = pair;
            return exportPub(pair);
        }).then(function (pub) {
            s.pub = pub;
            return s.post("join", { name: s.name, pub: pub, veil: s.veil });
        }).then(function () {
            ui.session = s;
            ui.pendingJoin = null;
            s.onChange = renderLive;
            s.onError = function (m) { status(m, true); };
            var self = s.member(s.me);
            self.name = s.name;
            if (!s.info.approval) { s.admitted = true; self.admitted = true; }
            s.startPolling();
            renderLive();
            status(s.info.approval ? "Waiting for the host to approve you…" : "You are in. Follow the host's step.");
        }).catch(function (e) {
            // Roster cap (402) and other refusals land here with the
            // relay's plain-words prompt, buy link included.
            var msg = (e && e.error) || "Join was refused.";
            if (e && e.buy_url) msg += " Buy: " + e.buy_url;
            status(msg, true);
        });
    }

    function advance(dir) {
        var s = ui.session;
        if (!s || s.role !== "host") return;
        s.step = Math.max(-1, Math.min(s.questions.length - 1, s.step + (dir || 1)));
        s.post("step", { step: s.step }).then(renderLive)
            .catch(function (e) { status((e && e.error) || "Could not advance.", true); });
        renderLive();
    }
    function rejectMember(id) {
        var s = ui.session;
        if (!s || s.role !== "host") return;
        delete s.members[id];
        s.post("reject", { who: id }).then(function () { return s.broadcastRoster(); }).then(renderLive);
        renderLive();
    }
    function closeRoom() {
        var s = ui.session;
        if (!s) return;
        s.stopPolling();
        relay({ action: "close", room: s.code, host: s.me }).then(function () {
            ui.session = null;
            renderLive();
            status("Room closed. Its sealed mail was deleted from the relay.");
        });
    }
    function leaveRoom() {
        var s = ui.session;
        if (!s) return;
        s.post("bye", {}).catch(function () {}).then(function () {
            s.stopPolling();
            ui.session = null;
            renderLive();
            status("You left the room.");
        });
    }

    function sendRating(card, labels) {
        var s = ui.session;
        if (!s || s.step < 0) return;
        var q = s.questions[s.step];
        var read = function (which) {
            var box = card.querySelector("[data-room-flank-" + which + "-set]");
            if (!box || !box.checked) return null;      // unchecked = no position, never neutral
            return Number(card.querySelector("[data-room-flank-" + which + "]").value);
        };
        var rating = { a: read("a"), b: read("b") };
        s.myRatings = s.myRatings || {};
        s.myRatings[q.id] = rating;
        var payload = { topicId: q.id, rating: rating, veiled: !!s.veil };
        var profile = { name: s.name, ratings: s.myRatings };
        var send = function () {
            if (s.info.distribution === "everyone") {
                if (s.veil) {
                    // Veil + everyone-mode: values withheld entirely,
                    // and no completion signal either.
                    return s.post("rating", { topicId: q.id, rating: { a: null, b: null }, veiled: true });
                }
                return s.post("rating", payload).then(function () {
                    return s.post("profile", { name: s.name, profile: profile });
                });
            }
            // Host-only: seal rating + profile to the host pairwise.
            return pairwiseKey(s.pair.privateKey, s.info.hostPub).then(function (k) {
                return s.post("rating", payload, s.hostId, k).then(function () {
                    return s.post("profile", { name: s.name, profile: profile }, s.hostId, k);
                });
            });
        };
        send().then(function () {
            status(s.veil ? "Sent sealed. Your completion stays private." : "Sent sealed to " + (s.info.distribution === "everyone" ? "the room." : "the host only."));
            renderLive();
        }).catch(function (e) { status((e && e.error) || "Could not send.", true); });
    }

    function joinLink(s) {
        return exportRoomKey(s.key).then(function (raw) {
            var base = window.location.origin + window.location.pathname;
            return base + "#room=" + encodeURIComponent(s.code) + "&k=" + raw;
        });
    }

    function renderLive() {
        var card = ui.root;
        if (!card) return;
        var live = card.querySelector("[data-room-live]");
        var home = card.querySelector("[data-room-home]");
        var s = ui.session;
        if (!s) { live.hidden = true; home.hidden = false; return; }
        home.hidden = true;
        live.hidden = false;
        var labels = flankLabels();
        var html = "";
        if (s.rejected) {
            html += '<p class="safety-hint">The host did not admit you to this room.</p>' +
                '<div class="safety-row"><button type="button" class="action-btn" data-room-leave>Back</button></div>';
            live.innerHTML = html;
            return;
        }
        if (s.role === "host") {
            html += '<p class="safety-hint">Room code <strong style="font-size:1.4em">' + esc(s.code) + '</strong> · ' +
                'key phrase <strong>' + esc(s.phrase) + '</strong><br>' +
                (s.info.approval ? "You approve each joiner. " : "Holding the code is enough to join. ") +
                (s.info.distribution === "everyone" ? "Everyone receives everyone's profile." : "Profiles come to you only.") + "</p>" +
                '<div data-room-qr></div><p class="safety-hint" data-room-link></p>';
        } else {
            html += '<p class="safety-hint">Room <strong>' + esc(s.code) + '</strong> · hosted by ' + esc(s.info.hostName || "the host") + " · " +
                (s.info.distribution === "everyone" ? "everyone receives everyone's profile" : "only the host receives profiles") +
                (s.admitted ? "" : " · <strong>waiting for host approval</strong>") + "</p>";
        }

        // Participant list. Completion marks never show for a veiled
        // participant; the host sees values only where the mode and
        // the Veil allow.
        var ids = Object.keys(s.members);
        html += '<ul class="gw-link-log" data-room-members>';
        ids.forEach(function (id) {
            var m = s.members[id];
            var q = s.step >= 0 ? s.questions[s.step] : null;
            var mark = "";
            if (q && m.done[q.id]) mark = " · done ✓";
            var vals = "";
            if (q && m.ratings[q.id] && (s.role === "host" || s.info.distribution === "everyone")) {
                var r = m.ratings[q.id];
                if (!m.veil || s.role === "host") {
                    vals = " · " + labels[0] + " " + (r.a == null ? "no position" : r.a) +
                           " / " + labels[1] + " " + (r.b == null ? "no position" : r.b);
                }
            }
            html += "<li>" + esc(m.name) + (id === s.me ? " (you)" : "") +
                (m.admitted ? "" : " · waiting") + esc(mark) + esc(vals);
            if (s.role === "host" && !m.admitted && id !== s.me) {
                html += ' <button type="button" class="action-btn" data-room-admit="' + esc(id) + '">Approve</button>' +
                        ' <button type="button" class="action-btn" data-room-reject="' + esc(id) + '">Turn away</button>';
            }
            html += "</li>";
        });
        html += "</ul>";

        // Current step.
        if (s.step < 0) {
            html += '<p class="safety-hint">' + (s.role === "host"
                ? "When your group is in, advance to the first question."
                : "Waiting for the host to start the first question…") + "</p>";
        } else {
            var q2 = s.questions[s.step];
            html += '<p data-room-step><strong>Step ' + (s.step + 1) + " of " + s.questions.length + ":</strong> " + esc(q2.label) + "</p>";
            if (s.role === "client" && s.admitted) {
                var mine = (s.myRatings && s.myRatings[q2.id]) || {};
                html += '<div data-room-rate>' +
                    flankRow("a", labels[0], mine.a) + flankRow("b", labels[1], mine.b) +
                    '<p class="safety-hint">Each side stands on its own — they are never averaged. Leave a side unticked for “no position”.</p>' +
                    '<div class="safety-row"><button type="button" class="action-btn primary" data-room-send-rating>Send my rating (sealed)</button></div></div>';
            }
        }
        if (s.role === "host") {
            html += '<div class="safety-row">' +
                '<button type="button" class="action-btn" data-room-back>Back</button>' +
                '<button type="button" class="action-btn primary" data-room-advance>' +
                (s.step < 0 ? "Start first question" : (s.step >= s.questions.length - 1 ? "Last question" : "Next question")) + "</button>" +
                '<button type="button" class="action-btn" data-room-close>Close room</button></div>';
        } else {
            html += '<div class="safety-row"><button type="button" class="action-btn" data-room-leave>Leave room</button></div>';
        }
        live.innerHTML = html;

        if (s.role === "host") {
            joinLink(s).then(function (link) {
                var linkEl = live.querySelector("[data-room-link]");
                if (linkEl) linkEl.textContent = "Join link (the key is in the part after #, which never reaches the server): " + link;
                var qrEl = live.querySelector("[data-room-qr]");
                if (qrEl && window.QRCode && typeof window.QRCode.toDataURL === "function") {
                    window.QRCode.toDataURL(link, { width: 240, margin: 2 }).then(function (url) {
                        qrEl.innerHTML = '<img alt="QR code to join this room" width="240" height="240" src="' + url + '">';
                    }).catch(function () { /* link + code still work */ });
                }
            });
        }
    }
    function flankRow(which, label, value) {
        var set = value != null;
        return '<div class="safety-row"><label class="safety-pre-item">' +
            '<input type="checkbox" data-room-flank-' + which + '-set' + (set ? " checked" : "") + '> <span>' + esc(label) + "</span></label>" +
            '<input type="range" min="-100" max="100" value="' + (set ? value : 0) + '" data-room-flank-' + which + ' aria-label="' + esc(label) + '">' +
            '<output data-room-flank-' + which + '-out>' + (set ? value : 0) + '</output></div>';
    }

    /* ---------- boot ---------- */
    function boot() {
        buildUi();
        // The Sentinel view may be built after this module loads.
        if (!document.getElementById("sxSentinelRoom")) {
            var tries = 0;
            var iv = setInterval(function () {
                buildUi();
                if (document.getElementById("sxSentinelRoom") || ++tries > 40) clearInterval(iv);
            }, 500);
        }
        document.addEventListener("input", function (ev) {
            var t = ev.target;
            if (t && t.matches && t.matches("[data-room-flank-a],[data-room-flank-b]")) {
                var which = t.hasAttribute("data-room-flank-a") ? "a" : "b";
                var out = ui.root && ui.root.querySelector("[data-room-flank-" + which + "-out]");
                if (out) out.textContent = t.value;
                var box = ui.root && ui.root.querySelector("[data-room-flank-" + which + "-set]");
                if (box) box.checked = true;
            }
        });
    }

    var api = {
        Session: Session, seal: seal, open: open, keyFromPhrase: keyFromPhrase,
        importRoomKey: importRoomKey, exportRoomKey: exportRoomKey,
        makeKeyPair: makeKeyPair, exportPub: exportPub, pairwiseKey: pairwiseKey,
        roomCode: roomCode, keyPhrase: keyPhrase, FREE_JOINERS: FREE_JOINERS,
        _ui: ui, _renderLive: renderLive, _boot: boot
    };
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxSentinelRoom = api;
        if (typeof window.SX.sxInit === "function") window.SX.sxInit(boot);
        else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
        else boot();
    }
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
