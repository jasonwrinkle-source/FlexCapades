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

   LLM bridge (2026-12-16, owner order): a Setter/Scribe agenda can
   open as the room agenda, preserving timed steps and topic IDs.
   The designated Steward facilitator may meander by ending a reply
   with one ROOM_FOCUS marker. The host browser validates the topic
   against the current map and agenda, asks before allowing an
   outside-agenda topic, then broadcasts the focus sealed through
   the same blind relay. Every admitted device mounts that topic's
   canonical widget, seeded from and writing to its own profile.
   Room state returns to the Steward only on invitation/paste-back,
   never continuously, and host-only or Veiled values are not
   forwarded to the LLM.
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
    function uniq(list) {
        var seen = {}, out = [];
        (list || []).forEach(function (x) {
            if (x == null || x === "" || seen[x]) return;
            seen[x] = true; out.push(x);
        });
        return out;
    }
    function cloneJson(x) {
        return x == null ? x : JSON.parse(JSON.stringify(x));
    }

    /* ---------- agenda + LLM focus contract ---------- */
    // Agenda is the shared source of truth for the bridge. Topic IDs
    // are identity; labels are display only. Steps may be untimed
    // (Scribe scope) or timed (Setter/Sentinel guide). A topic can
    // appear in a step and in the flat topic list; focus carries
    // both topicId and stepIndex so every device lands together.
    function normalizeAgenda(raw, topicCatalog) {
        raw = raw && typeof raw === "object" ? raw : {};
        var labels = {};
        (topicCatalog || []).forEach(function (t) {
            if (t && t.id) labels[t.id] = t.label || t.name || t.id;
        });
        (raw.topics || []).forEach(function (t) {
            if (t && t.id) labels[t.id] = t.label || t.name || labels[t.id] || t.id;
        });
        var steps = (Array.isArray(raw.steps) ? raw.steps : []).map(function (st, i) {
            st = st && typeof st === "object" ? st : {};
            return {
                start: st.start != null && st.start !== "" && Number.isFinite(Number(st.start)) ? Number(st.start) : null,
                end: st.end != null && st.end !== "" && Number.isFinite(Number(st.end)) ? Number(st.end) : null,
                activity: String(st.activity || st.title || ("Step " + (i + 1))),
                note: String(st.note || ""),
                topicIds: uniq(st.topicIds || st.topics || [])
            };
        });
        var topicIds = uniq([].concat(raw.topicIds || [],
            steps.reduce(function (a, st) { return a.concat(st.topicIds); }, []),
            (raw.topics || []).map(function (t) { return t && t.id; })));
        if (!steps.length && topicIds.length) {
            steps = topicIds.map(function (tid, i) {
                return { start: null, end: null, activity: labels[tid] || tid, note: "", topicIds: [tid] };
            });
        }
        // Encounter topics not already placed in a timed step are
        // spread by elapsed-time share, matching the one-device
        // Steward response form. Named step topics stay where the
        // guide put them; nothing is dropped.
        var placed = {};
        steps.forEach(function (st) { st.topicIds.forEach(function (tid) { placed[tid] = true; }); });
        var unplaced = topicIds.filter(function (tid) { return !placed[tid]; });
        if (unplaced.length && steps.length) {
            var timed = steps.every(function (st) { return st.start != null && st.end != null && st.end > st.start; });
            var total = timed ? Math.max(1, steps[steps.length - 1].end) : steps.length;
            unplaced.forEach(function (tid, i) {
                var at = ((i + 0.5) / unplaced.length) * total;
                var si = timed
                    ? steps.findIndex(function (st) { return at >= st.start && at < st.end; })
                    : Math.min(steps.length - 1, Math.floor(at));
                if (si < 0) si = at < (steps[0].start || 0) ? 0 : steps.length - 1;
                steps[si].topicIds.push(tid);
            });
        }
        return {
            version: 1,
            skin: raw.skin || null,
            operation: raw.operation || "",
            source: raw.source || "Room agenda",
            guideRevision: raw.guideRevision == null ? null : raw.guideRevision,
            steps: steps,
            topicIds: topicIds,
            topics: topicIds.map(function (tid) { return { id: tid, label: labels[tid] || tid }; })
        };
    }
    function agendaQuestions(agenda) {
        if (!agenda) return [];
        var labels = {};
        (agenda.topics || []).forEach(function (t) { labels[t.id] = t.label || t.id; });
        var ordered = [];
        (agenda.steps || []).forEach(function (st) {
            (st.topicIds || []).forEach(function (tid) { if (ordered.indexOf(tid) < 0) ordered.push(tid); });
        });
        (agenda.topicIds || []).forEach(function (tid) { if (ordered.indexOf(tid) < 0) ordered.push(tid); });
        return ordered.map(function (tid) { return { id: tid, label: labels[tid] || tid }; });
    }
    function agendaStepForTopic(agenda, topicId, preferredStep) {
        if (!agenda || !Array.isArray(agenda.steps)) return -1;
        if (Number.isInteger(preferredStep) && agenda.steps[preferredStep] &&
            (agenda.steps[preferredStep].topicIds || []).indexOf(topicId) >= 0) return preferredStep;
        for (var i = 0; i < agenda.steps.length; i++) {
            if ((agenda.steps[i].topicIds || []).indexOf(topicId) >= 0) return i;
        }
        return -1;
    }
    var FOCUS_OPEN = "<<<ROOM_FOCUS>>>";
    var FOCUS_CLOSE = "<<<ROOM_FOCUS_END>>>";
    function extractRoomFocus(reply) {
        var src = String(reply || "");
        var starts = src.split(FOCUS_OPEN).length - 1;
        var ends = src.split(FOCUS_CLOSE).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, focus: null, text: src };
        if (starts !== 1 || ends !== 1) {
            return { delimited: true, invalid: true, focus: null, text: src,
                error: "Steward sent more than one room-focus marker; none was applied." };
        }
        var a = src.indexOf(FOCUS_OPEN), b = src.indexOf(FOCUS_CLOSE);
        if (a < 0 || b <= a) {
            return { delimited: true, invalid: true, focus: null, text: src,
                error: "Steward room-focus marker was malformed; none was applied." };
        }
        var body = src.slice(a + FOCUS_OPEN.length, b).trim();
        var text = (src.slice(0, a) + src.slice(b + FOCUS_CLOSE.length)).replace(/\n{3,}/g, "\n\n").trim();
        var fields = {};
        body.split("|").forEach(function (part) {
            var i = part.indexOf("=");
            if (i > 0) fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
        });
        var topicId = fields.topic || fields.topicId || "";
        var action = fields.action || "focus";
        var step = fields.step == null || fields.step === "" ? null : Number(fields.step);
        // The prompt asks for a human step number. Accept stepIndex
        // as the explicit zero-based spelling for app-generated
        // markers, but never guess between competing fields.
        if (fields.stepIndex != null && fields.stepIndex !== "") {
            if (step != null) {
                return { delimited: true, invalid: true, focus: null, text: text,
                    error: "Steward room-focus marker named two steps; none was applied." };
            }
            step = Number(fields.stepIndex) + 1;
        }
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId) || action !== "focus" ||
            (step != null && (!Number.isInteger(step) || step < 1))) {
            return { delimited: true, invalid: true, focus: null, text: text,
                error: "Steward room-focus marker was malformed; none was applied." };
        }
        return {
            delimited: true, invalid: false, text: text,
            focus: { topicId: topicId, stepIndex: step == null ? null : step - 1, action: "focus" }
        };
    }
    function focusInstruction(agenda, stateText) {
        var topics = agenda && agenda.topics && agenda.topics.length
            ? agenda.topics.map(function (t) { return "- " + t.id + " — " + t.label; }).join("\n")
            : "(No device-room agenda is open yet; use only topic IDs named in the guide/scope.)";
        return [
            "MULTI-DEVICE ROOM FOCUS — you are the one designated facilitator who may move the shared widget.",
            "You may meander as the conversation leads. Whenever your reply takes up a map topic — at the start, when you move to a fresh topic, or when you return to one — end that reply with exactly one marker on its own lines:",
            FOCUS_OPEN,
            "topic=<exact topic ID> | step=<human step number, if known> | action=focus",
            FOCUS_CLOSE,
            "The host app validates the ID, removes the marker from the transcript, and broadcasts it sealed so every admitted phone shows that topic's proper widget to rate. Do not put the marker in prose, do not emit two markers, and do not invent a topic ID. The marker is a silent machine instruction: if this conversation is spoken aloud, never vocalize the marker or mention it — speak only the natural reply, with the marker written after it.",
            "Agenda topics (exact IDs):",
            topics,
            "A topic outside this agenda is a scope expansion: you may name it and emit its marker only as a request; the host must allow it before any phone moves. Never use focus to imply consent, agreement, or a rating.",
            stateText ? "\nCURRENT ROOM STATE (host-supplied; completion/values appear only where disclosure permits):\n" + stateText : "",
            "Participants may cast a silent democratic nudge — stay, next, or a suggested topic. Room state carries only the aggregate counts (names only where the room distribution allows). Weigh the nudge when choosing whether to stay or move; it never moves the widget by itself, and never name who voted which way unless the state itself names them."
        ].join("\n");
    }

    /* ---------- speech-safe text ----------
       The focus marker (and every other machine block) is a silent
       instruction to the app. It is never spoken aloud and never
       shown as prose: strip delimited blocks, stray marker lines,
       and markdown emphasis before any text-to-speech. */
    function stripForSpeech(text) {
        return String(text == null ? "" : text)
            .replace(/<<<[A-Z_]+>>>[\s\S]*?<<<[A-Z_]+_END>>>/g, " ")
            .replace(/<<<[A-Z_]+(?:_END)?>>>/g, " ")
            .replace(/^\s*topic=[^\n]*$/gim, " ")
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .replace(/\*([^*]+)\*/g, "$1")
            .replace(/^#{1,6}\s+/gm, "")
            .replace(/\s+/g, " ")
            .trim();
    }
    function speakText(text, onDone) {
        var clean = stripForSpeech(text);
        if (!clean || typeof window === "undefined" || !window.speechSynthesis ||
            typeof window.SpeechSynthesisUtterance === "undefined") {
            if (onDone) onDone(false);
            return false;
        }
        try {
            window.speechSynthesis.cancel();
            var utt = new window.SpeechSynthesisUtterance(clean);
            var voices = window.speechSynthesis.getVoices() || [];
            var local = voices.filter(function (v) { return v.localService; })[0] || voices[0];
            if (local) utt.voice = local;
            utt.onend = function () { if (onDone) onDone(true); };
            utt.onerror = function () { if (onDone) onDone(false); };
            window.speechSynthesis.speak(utt);
            return true;
        } catch (e) {
            if (onDone) onDone(false);
            return false;
        }
    }

    /* ---------- silent democratic nudge ----------
       One vote per admitted person per focus: stay on the current
       topic, move to the next, or suggest a specific topic. Votes
       travel sealed like ratings — pairwise to the host in
       host-only distribution (other phones never receive the
       envelope), room-sealed broadcast in everyone distribution.
       Only aggregate counts reach the host view and the LLM state;
       names appear only where distribution is "everyone" and the
       voter is not Veiled. A fresh focus starts a fresh vote:
       tallies count only votes cast at the current focus sequence.
       The nudge advises; it never moves the widget by itself. */
    function normalizeNudge(msg) {
        if (!msg || typeof msg !== "object") return null;
        var choice = msg.choice;
        if (["stay", "next", "topic", "clear"].indexOf(choice) < 0) return null;
        var topicId = choice === "topic" ? String(msg.topicId || "") : null;
        if (choice === "topic" && !/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        var focusSeq = Number(msg.focusSeq);
        return {
            choice: choice,
            topicId: topicId,
            focusSeq: Number.isFinite(focusSeq) ? focusSeq : 0,
            veiled: !!msg.veiled
        };
    }
    function nudgeTally(s) {
        var tally = { stay: 0, next: 0, topics: {}, voters: 0, admitted: 0,
            namesAllowed: !!(s && s.info && s.info.distribution === "everyone"),
            names: { stay: [], next: [], topics: {} } };
        if (!s) return tally;
        Object.keys(s.members || {}).forEach(function (id) {
            if (s.members[id].admitted) tally.admitted++;
        });
        Object.keys(s.nudges || {}).forEach(function (id) {
            var n = s.nudges[id];
            if (!n || n.focusSeq !== (s.focusSeq || 0)) return; // stale focus: fresh vote
            var m = s.members[id];
            if (id !== s.me && !(m && m.admitted)) return;
            tally.voters++;
            var name = tally.namesAllowed && !n.veiled && !(m && m.veil)
                ? (m && m.name) || null : null;
            if (n.choice === "stay" || n.choice === "next") {
                tally[n.choice]++;
                if (name) tally.names[n.choice].push(name);
            } else if (n.choice === "topic" && n.topicId) {
                tally.topics[n.topicId] = (tally.topics[n.topicId] || 0) + 1;
                if (name) {
                    tally.names.topics[n.topicId] = tally.names.topics[n.topicId] || [];
                    tally.names.topics[n.topicId].push(name);
                }
            }
        });
        return tally;
    }
    function nudgeSummaryText(s) {
        var t = nudgeTally(s);
        if (!t.voters) return "Silent nudge: no votes yet on the current topic.";
        var parts = ["stay " + t.stay, "next " + t.next];
        Object.keys(t.topics).sort(function (a, b) { return t.topics[b] - t.topics[a]; })
            .forEach(function (tid) {
                parts.push("suggest " + tid + " — " + topicLabel(tid) + " ×" + t.topics[tid]);
            });
        var line = "Silent nudge on current topic: " + parts.join(", ") +
            " (" + t.voters + " of " + t.admitted + " admitted voted).";
        if (t.namesAllowed) {
            var named = [];
            ["stay", "next"].forEach(function (c) {
                if (t.names[c].length) named.push(c + ": " + t.names[c].join(", "));
            });
            Object.keys(t.names.topics).forEach(function (tid) {
                named.push(topicLabel(tid) + ": " + t.names.topics[tid].join(", "));
            });
            if (named.length) line += " Named where distribution allows (Veiled voters stay unnamed): " + named.join("; ") + ".";
        } else {
            line += " Names withheld — host-only distribution; counts only.";
        }
        return line;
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
        this.agenda = null;
        this.focus = null;              // {topicId, stepIndex, seq, source, outsideAgenda}
        this.focusSeq = 0;
        this.agendaStartedAt = null;    // epoch ms for timed agenda
        this.agendaPausedElapsed = null;
        this.pendingFocus = null;       // outside-agenda request awaiting host
        this.nudges = {};               // voter id -> latest nudge at its focusSeq
        this.myNudge = null;            // own current vote, for pressed state
        this.info = null;               // {approval, distribution, skin, hostPub, agenda}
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
        msg = msg && typeof msg === "object" ? msg : {};
        // Host authority: every room member holds the room key, so
        // sealing alone does not prove a control envelope came from
        // the host. Clients accept info/admit/reject/roster/step/
        // focus only from the host identity learned from room info.
        var hostControl = ["info", "admit", "reject", "roster", "step", "focus"].indexOf(env.kind) >= 0;
        if (this.role === "client" && hostControl && this.hostId && env.from !== this.hostId) return;
        if (this.role === "host" && hostControl && env.from !== this.me) return;
        switch (env.kind) {
            case "info":
                if (this.role === "client") {
                    this.info = msg;
                    this.agenda = msg.agenda ? normalizeAgenda(msg.agenda) : null;
                    this.questions = msg.questions || agendaQuestions(this.agenda);
                    if (msg.focus) this.applyFocus(msg.focus);
                }
                break;
            case "join":
                m = this.member(env.from);
                m.name = msg.name || "Guest";
                m.pub = msg.pub || null;
                m.veil = !!msg.veil;
                if (this.role === "host") {
                    if (env.from !== this.me && this.info && !this.info.approval) this.admit(env.from);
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
                if (msg.agenda) this.agenda = normalizeAgenda(msg.agenda);
                if (msg.questions) this.questions = msg.questions;
                if (msg.focus) this.applyFocus(msg.focus);
                else if (Number.isInteger(msg.step)) {
                    this.step = msg.step;
                    var q = this.questions[this.step];
                    if (q) {
                        this.focus = { topicId: q.id, stepIndex: agendaStepForTopic(this.agenda, q.id, this.step),
                            seq: this.focusSeq, source: "host" };
                    }
                }
                if (msg.agendaStartedAt !== undefined) this.agendaStartedAt = msg.agendaStartedAt;
                if (msg.agendaPausedElapsed !== undefined) this.agendaPausedElapsed = msg.agendaPausedElapsed;
                break;
            case "focus":
                if (msg.agenda) this.agenda = normalizeAgenda(msg.agenda);
                if (msg.questions) this.questions = msg.questions;
                this.applyFocus(msg.focus || msg);
                if (msg.agendaStartedAt !== undefined) this.agendaStartedAt = msg.agendaStartedAt;
                if (msg.agendaPausedElapsed !== undefined) this.agendaPausedElapsed = msg.agendaPausedElapsed;
                break;
            case "rating":
                m = this.member(env.from);
                m.ratings[msg.topicId] = msg.rating;
                m.veil = !!msg.veiled || m.veil;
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
            case "nudge": {
                var nudge = normalizeNudge(msg);
                if (!nudge) break;
                m = this.members[env.from];
                // Only admitted participants vote; the host's own
                // vote is stored locally and never arrives by poll.
                if (env.from !== this.hostId && !(m && m.admitted)) break;
                if (nudge.choice === "clear") delete this.nudges[env.from];
                else this.nudges[env.from] = nudge;
                break;
            }
            case "bye":
                delete this.members[env.from];
                delete this.nudges[env.from];
                break;
        }
    };
    Session.prototype.applyFocus = function (focus) {
        if (!focus || !focus.topicId) return false;
        var seq = Number(focus.seq);
        if (Number.isFinite(seq)) {
            if (seq < this.focusSeq) return false; // stale/replayed marker never moves room back
            this.focusSeq = seq;
        }
        var stepIndex = Number.isInteger(focus.stepIndex)
            ? focus.stepIndex : agendaStepForTopic(this.agenda, focus.topicId);
        this.focus = {
            topicId: focus.topicId,
            stepIndex: stepIndex,
            seq: Number.isFinite(seq) ? seq : this.focusSeq,
            source: focus.source || "host",
            outsideAgenda: !!focus.outsideAgenda,
            at: focus.at || null
        };
        var qi = this.questions.findIndex(function (q) { return q.id === focus.topicId; });
        if (qi >= 0) this.step = qi;
        else if (stepIndex >= 0) this.step = stepIndex;
        return true;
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

    /* ---------- agenda collection from Setter / Scribe ---------- */
    function topicCatalog() {
        try {
            if (window.SX && typeof window.SX.sxMapTalkTopics === "function") return window.SX.sxMapTalkTopics() || [];
        } catch (e) { /* catalog unavailable */ }
        return [];
    }
    function topicLabel(topicId) {
        var hit = topicCatalog().filter(function (t) { return t.id === topicId; })[0];
        if (hit) return hit.label || topicId;
        try {
            if (window.SX && typeof window.SX.sxCanonicalTopicInfo === "function") {
                var info = window.SX.sxCanonicalTopicInfo(topicId);
                if (info) return info.label || topicId;
            }
        } catch (e) { /* label falls back to ID */ }
        return topicId;
    }
    function isMapTopic(topicId) {
        if (!topicId) return false;
        if (topicCatalog().some(function (t) { return t.id === topicId; })) return true;
        try {
            return !!(window.SX && typeof window.SX.sxCanonicalTopicInfo === "function" &&
                window.SX.sxCanonicalTopicInfo(topicId));
        } catch (e) { return false; }
    }
    function parseGuideSteps(text) {
        if (!text || !window.SX || typeof window.SX.sxParsePlayGuide !== "function") return [];
        try {
            var parsed = window.SX.sxParsePlayGuide(text);
            return parsed && Array.isArray(parsed.steps) ? parsed.steps : [];
        } catch (e) { return []; }
    }
    function namedTopicsInStep(step, catalog) {
        var text = String((step && step.activity) || "") + " — " + String((step && step.note) || "");
        if (window.SX && typeof window.SX.sxStewardLiveMatchTopics === "function") {
            try { return window.SX.sxStewardLiveMatchTopics(text) || []; } catch (e) { /* fall through */ }
        }
        var hay = " " + text.toLowerCase() + " ";
        return (catalog || []).filter(function (t) {
            return t.label && t.label.length >= 4 && hay.indexOf(String(t.label).toLowerCase()) >= 0;
        }).map(function (t) { return t.id; });
    }
    function collectAgenda() {
        var catalog = topicCatalog();
        var skin = (window.SX && window.SX.SX_ACTIVE_SKIN) || null;
        var encounter = null, scribe = null, play = null;
        try {
            if (window.SX && typeof window.SX.sxSetterEncounterPlan === "function") encounter = window.SX.sxSetterEncounterPlan();
        } catch (e) { encounter = null; }
        try {
            if (window.SX && typeof window.SX.sxScribeStewardContext === "function") scribe = window.SX.sxScribeStewardContext();
        } catch (e) { scribe = null; }
        try {
            if (window.SX && typeof window.SX.sxGetGuidePlayState === "function") play = window.SX.sxGetGuidePlayState();
        } catch (e) { play = null; }
        var guideEl = typeof document !== "undefined" && document.getElementById("setterPlayGuideText");
        var guideText = guideEl ? String(guideEl.value || "") : "";
        var mt = window.SX && window.SX.sxMapTalkContext;
        var steps = [];
        var source = "";
        var topicIds = [];
        var operation = "";
        var revision = play && play.revision != null ? play.revision : null;
        if (play && Array.isArray(play.steps) && play.steps.length) {
            steps = play.steps; source = "Scene Sentinel timed plan";
        } else if (guideText.trim()) {
            steps = parseGuideSteps(guideText);
            if (steps.length) source = "Scene Setter timed plan";
        }
        if (encounter && Array.isArray(encounter.topicIds) && encounter.topicIds.length) {
            topicIds = encounter.topicIds.slice();
            operation = encounter.operation || operation;
            source = source ? source + " + Setter encounter topics" : "Scene Setter encounter topics";
        }
        if (!topicIds.length && scribe && Array.isArray(scribe.topicIds) && scribe.topicIds.length) {
            topicIds = scribe.topicIds.slice();
            operation = scribe.operation || operation;
            source = source || "Scene Scribe scope";
            if (!steps.length && scribe.guideText) steps = parseGuideSteps(scribe.guideText);
        }
        if (!topicIds.length && mt && Array.isArray(mt.topicIds) && mt.topicIds.length) {
            topicIds = mt.topicIds.slice();
            operation = mt.operation || operation;
            source = source || "Map talk selection";
            if (!steps.length && mt.outline) steps = parseGuideSteps(mt.outline);
        }
        steps = (steps || []).map(function (st) {
            var copy = Object.assign({}, st);
            copy.topicIds = uniq([].concat(copy.topicIds || [], namedTopicsInStep(copy, catalog)));
            return copy;
        });
        if (!topicIds.length && !steps.length) return null;
        var agenda = normalizeAgenda({
            skin: skin, operation: operation, source: source || "Room agenda",
            guideRevision: revision, steps: steps, topicIds: topicIds
        }, catalog);
        return agenda.topicIds.length ? agenda : null;
    }
    function agendaFromPromptOpts(opts, data) {
        opts = opts && typeof opts === "object" ? opts : {};
        var topicIds = Array.isArray(opts.topicIds) ? opts.topicIds.slice() : [];
        if (!topicIds.length && data && Array.isArray(data.reasonTopics)) {
            topicIds = data.reasonTopics.map(function (t) { return t.topicId; }).filter(Boolean);
        }
        var guideText = String(opts.guideText || (data && data.guideText) || "");
        var steps = parseGuideSteps(guideText);
        if (!topicIds.length && !steps.length) return null;
        return normalizeAgenda({
            skin: (window.SX && window.SX.SX_ACTIVE_SKIN) || null,
            operation: opts.operation || (data && data.operation) || "",
            source: opts.discussionOnly ? "Scene Scribe scope" : "Scene Setter / Steward guide",
            guideRevision: opts.rev == null ? null : opts.rev,
            steps: steps, topicIds: topicIds
        }, topicCatalog());
    }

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
    function ownRatingRecord(topicId) {
        var pid = ownProfileId();
        var store = window.FlexcapadesStore;
        if (!pid || !store || typeof store.getRating !== "function") return null;
        var rec = store.getRating(pid, topicId);
        return rec == null ? null : cloneJson(rec);
    }
    function ratingSummary(rating, labels) {
        if (rating == null) return "";
        if (typeof rating === "number") return " · " + rating;
        if (typeof rating !== "object") return "";
        if (typeof rating.a === "number" || typeof rating.b === "number" ||
            rating.a === null || rating.b === null) {
            return " · " + labels[0] + " " + (rating.a == null ? "no position" : rating.a) +
                " / " + labels[1] + " " + (rating.b == null ? "no position" : rating.b);
        }
        var parts = [];
        ["give", "receive", "advocacy", "receptivity"].forEach(function (k) {
            var v = rating[k];
            if (typeof v === "number") parts.push(k + " " + v);
            else if (v && typeof v === "object") {
                var inner = Object.keys(v).filter(function (pk) { return typeof v[pk] === "number"; })
                    .map(function (pk) { return pk + " " + v[pk]; }).join(", ");
                if (inner) parts.push(k + " (" + inner + ")");
            }
        });
        return parts.length ? " · " + parts.join(" / ") : " · rated";
    }

    /* ---------- UI ---------- */
    var ui = { session: null, root: null, pendingJoin: null, pendingAgenda: null, renderSig: "", clockTimer: null, sendTimer: null, autoJoinCode: null };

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
            'Everyone else scans the QR code and lands straight in the room — no code or key phrase to type — and rates only their own profile. ' +
            'Names, questions and ratings are sealed on each phone before they travel — the relay in the middle cannot read them.</p>' +
            '<div data-room-home>' +
            '  <div class="safety-row"><label class="safety-field"><span>Your display name</span>' +
            '  <input type="text" data-room-name maxlength="40" placeholder="e.g. Alex"></label></div>' +
            '  <div class="safety-row"><button type="button" class="action-btn primary" data-room-create>Create a room (host)</button>' +
            '  <button type="button" class="action-btn" data-room-join-open>Join a room</button></div>' +
            '  <div data-room-create-box hidden>' +
            '    <label class="safety-field"><span>Questions, one per line</span>' +
            '    <textarea data-room-questions rows="5" style="width:100%"></textarea></label>' +
            '    <div class="safety-row"><button type="button" class="action-btn primary" data-room-agenda>Open Setter/Scribe plan as room agenda</button>' +
            '    <button type="button" class="action-btn" data-room-fill>Use topics from this map</button></div>' +
            '    <p class="safety-hint" data-room-agenda-summary></p>' +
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
        // Prefill the display name from the active profile so a QR
        // join needs no typing at all.
        var pid = ownProfileId();
        var store = window.FlexcapadesStore;
        if (pid && store && typeof store.getProfileName === "function") {
            var pname = store.getProfileName(pid);
            if (pname) card.querySelector("[data-room-name]").value = pname;
        }
        maybeAutoJoinFromFragment();
    }

    // Arrived by QR / join link: #room=CODE&k=KEY (fragment only).
    // One snap enters the room: open the Sentinel view (the room
    // card lives there, hidden behind the Hypermap otherwise),
    // look the room up with the key the link already carries, and
    // join immediately — no code, no key phrase, no confirm tap.
    // Host-approval rooms still wait for the host to admit.
    function maybeAutoJoinFromFragment() {
        var frag = parseFragment();
        if (!frag.room || !frag.k || !ui.root) return false;
        if (ui.session && ui.session.code === frag.room) return false;
        if (ui.autoJoinCode === frag.room) return false;
        ui.autoJoinCode = frag.room;
        // The fragment carries the room key; take it out of the
        // address bar so a screenshot, reload, or shared URL does
        // not carry it further. The values are already captured.
        try {
            window.history.replaceState(null, "",
                window.location.pathname + window.location.search);
        } catch (e) { /* address bar keeps the fragment; join still runs */ }
        var card = ui.root;
        card.querySelector("[data-room-join-box]").hidden = false;
        card.querySelector("[data-room-code]").value = frag.room;
        var openSentinel = function (tries) {
            if (window.SX && typeof window.SX.sxOpenSentinel === "function") {
                window.SX.sxOpenSentinel();
                if (card.scrollIntoView) card.scrollIntoView({ block: "start" });
                return;
            }
            if (tries < 40) setTimeout(function () { openSentinel(tries + 1); }, 250);
        };
        openSentinel(0);
        status("Joining room " + frag.room + " from the QR code…");
        lookupRoom(frag.room, null, frag.k, { autoJoin: true });
        return true;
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
            ui.pendingAgenda = null;
            fillQuestions(card);
        });
        card.querySelector("[data-room-agenda]").addEventListener("click", function () {
            useAgenda(card);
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
        card.addEventListener("input", function (ev) {
            // A pasted reply must survive room re-renders (polls,
            // roster changes) while the host is mid-paste.
            if (ev.target && ev.target.matches && ev.target.matches("[data-room-reply-paste]")) {
                ui.replyDraft = ev.target.value;
            }
            if (ev.target && ev.target.matches && ev.target.matches("[data-room-read-aloud]")) {
                ui.readAloud = !!ev.target.checked;
            }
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
            else if (t.matches("[data-room-focus-topic]")) {
                var sel = card.querySelector("[data-room-focus-select]");
                if (sel && sel.value) focusTopic(sel.value, { source: "host" });
            }
            else if (t.matches("[data-room-allow-focus]")) allowPendingFocus();
            else if (t.matches("[data-room-reject-focus]")) rejectPendingFocus();
            else if (t.matches("[data-room-timer]")) toggleAgendaTimer();
            else if (t.matches("[data-room-copy-prompt]")) copyExternalPrompt(card);
            else if (t.matches("[data-room-apply-reply]")) applyPastedReply(card);
            else if (t.matches("[data-room-nudge-stay]")) sendNudge("stay");
            else if (t.matches("[data-room-nudge-next]")) sendNudge("next");
            else if (t.matches("[data-room-nudge-topic]")) {
                var nsel = card.querySelector("[data-room-nudge-select]");
                if (nsel && nsel.value) sendNudge("topic", nsel.value);
            }
            else if (t.matches("[data-room-nudge-clear]")) sendNudge("clear");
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

    function useAgenda(card) {
        var agenda = collectAgenda();
        var summary = card.querySelector("[data-room-agenda-summary]");
        if (!agenda) {
            ui.pendingAgenda = null;
            if (summary) summary.textContent = "No Setter/Scribe agenda found yet — prepare a timed plan or Scribe scope first, or type questions below.";
            status("No Setter/Scribe agenda found yet.", true);
            return null;
        }
        ui.pendingAgenda = agenda;
        card.querySelector("[data-room-questions]").value =
            agendaQuestions(agenda).map(function (q) { return q.label; }).join("\n");
        var timed = agenda.steps.some(function (st) { return st.start != null; });
        var text = agenda.source + ": " + agenda.steps.length + " step" + (agenda.steps.length === 1 ? "" : "s") +
            (timed ? " (timed)" : "") + ", " + agenda.topicIds.length + " topic" +
            (agenda.topicIds.length === 1 ? "" : "s") + ". Topic IDs and step order ride sealed into the room.";
        if (summary) summary.textContent = text;
        status(text);
        return agenda;
    }
    function parseQuestions(text) {
        var byLabel = {};
        topicCatalog().forEach(function (t) {
            byLabel[String(t.label || "").trim().toLowerCase()] = t.id;
            byLabel[String(t.id).toLowerCase()] = t.id;
        });
        return String(text || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean)
            .map(function (label, i) {
                var id = byLabel[label.toLowerCase()] || null;
                return { id: id || ("q" + (i + 1)), label: id ? topicLabel(id) : label };
            });
    }

    function startHost(card) {
        var agenda = ui.pendingAgenda || null;
        var questions = agenda ? agendaQuestions(agenda)
            : parseQuestions(card.querySelector("[data-room-questions]").value);
        if (!questions.length) { status("Add at least one question first.", true); return Promise.resolve(); }
        if (!agenda) {
            // Manual topic questions still become a one-topic-per-step
            // agenda when every line resolved to a real map topic.
            var ids = questions.map(function (q) { return q.id; });
            if (ids.every(function (id) { return isMapTopic(id); })) {
                agenda = normalizeAgenda({ skin: (window.SX && window.SX.SX_ACTIVE_SKIN) || null,
                    source: "Room questions", topicIds: ids }, topicCatalog());
            }
        }
        var approval = card.querySelector("[data-room-approval]").checked;
        var distribution = card.querySelector("[data-room-everyone]").checked ? "everyone" : "host";
        var s = new Session("host");
        s.code = roomCode();
        s.questions = questions;
        s.agenda = agenda;
        s.hostId = s.me;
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
            s.info = { approval: approval, distribution: distribution, hostPub: pub, questions: questions,
                agenda: agenda, skin: agenda ? agenda.skin : ((window.SX && window.SX.SX_ACTIVE_SKIN) || null),
                hostName: s.name };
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
    function lookupRoom(code, phrase, rawKeyB64u, opts) {
        opts = opts || {};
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
            s._lookupEnvelopes = res.envelopes || [];
            return open(s.key, infoEnv);
        }).then(function (info) {
            s.info = info;
            s.agenda = info.agenda ? normalizeAgenda(info.agenda) : null;
            s.questions = info.questions || agendaQuestions(s.agenda);
            // A late joiner lands on the current focus: replay host
            // control envelopes already in the room, in relay order.
            var chain = Promise.resolve();
            (s._lookupEnvelopes || []).forEach(function (env) {
                if (["step", "focus", "roster"].indexOf(env.kind) < 0) return;
                chain = chain.then(function () {
                    return open(s.key, env).then(function (msg) { s.apply(env, msg); }).catch(function () {});
                });
            });
            delete s._lookupEnvelopes;
            return chain.then(function () { return info; });
        }).then(function (info) {
            ui.pendingJoin = s;
            if (opts.autoJoin) {
                // QR / join link: scanning was the decision. Enter
                // now; the live room view states the distribution,
                // and host-approval rooms still gate admission.
                confirmJoin(ui.root);
                return;
            }
            var box = ui.root.querySelector("[data-room-confirm]");
            box.hidden = false;
            box.innerHTML =
                '<p class="safety-hint">Room <strong>' + esc(code) + '</strong>, hosted by <strong>' + esc(info.hostName || "the host") + '</strong>. ' +
                (info.distribution === "everyone"
                    ? "In this room, <strong>everyone receives everyone's profile</strong>."
                    : "In this room, <strong>only the host receives profiles</strong> — other guests never see yours.") + " " +
                (info.approval ? "The host approves each joiner before they take part."
                               : "Holding the code is enough to join.") +
                (s.agenda ? " Agenda: <strong>" + esc(s.agenda.source) + "</strong>, " +
                    s.agenda.steps.length + " steps, " + s.agenda.topicIds.length + " topics. " +
                    "The facilitator may move the shared topic widget as the conversation meanders." : "") + "</p>" +
                '<label class="safety-pre-item"><input type="checkbox" data-room-veil> <span>Keep my completion private (Veil): no “done” mark shows for me' +
                (info.distribution === "everyone" ? ", and my values are withheld from the group" : "") + "</span></label>" +
                '<div class="safety-row"><button type="button" class="action-btn primary" data-room-confirm-join>Join this room</button></div>';
            status("Check the room details, then join.");
        }).catch(function (e) {
            ui.autoJoinCode = null;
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
            status((s.info.approval ? "Waiting for the host to approve you… " : "You are in. Follow the host's step. ") +
                (s.info.distribution === "everyone"
                    ? "Everyone in this room receives everyone's profile."
                    : "Only the host receives profiles in this room."));
        }).catch(function (e) {
            // Roster cap (402) and other refusals land here with the
            // relay's plain-words prompt, buy link included.
            var msg = (e && e.error) || "Join was refused.";
            if (e && e.buy_url) msg += " Buy: " + e.buy_url;
            status(msg, true);
        });
    }

    function broadcastFocus(focus, extra) {
        var s = ui.session;
        var payload = Object.assign({
            focus: focus,
            agenda: s.agenda,
            questions: s.questions,
            agendaStartedAt: s.agendaStartedAt,
            agendaPausedElapsed: s.agendaPausedElapsed
        }, extra || {});
        return s.post("focus", payload);
    }
    function focusTopic(topicId, opts) {
        opts = opts || {};
        var s = ui.session;
        if (!s || s.role !== "host") return Promise.resolve({ ok: false, error: "Only the host can move the room focus." });
        if (!isMapTopic(topicId)) {
            status("Steward named a topic that is not on this map; focus did not move.", true);
            return Promise.resolve({ ok: false, error: "unknown-topic", topicId: topicId });
        }
        var inAgenda = !!(s.agenda && s.agenda.topicIds.indexOf(topicId) >= 0);
        if (!inAgenda && !opts.approvedOutside) {
            s.pendingFocus = { topicId: topicId, label: topicLabel(topicId),
                stepIndex: opts.stepIndex == null ? null : opts.stepIndex, source: opts.source || "steward" };
            renderLive(true);
            status("Steward wants to bring in “" + s.pendingFocus.label + "”, outside the agreed agenda. Allow it?");
            return Promise.resolve({ ok: false, needsApproval: true, topicId: topicId, label: s.pendingFocus.label });
        }
        if (!inAgenda && opts.approvedOutside) {
            var base = s.agenda || normalizeAgenda({ source: "Room agenda", topicIds: s.questions.map(function (q) { return q.id; }) }, topicCatalog());
            base.topicIds = uniq(base.topicIds.concat([topicId]));
            base.topics = base.topicIds.map(function (tid) { return { id: tid, label: topicLabel(tid) }; });
            base.steps.push({ start: null, end: null, activity: topicLabel(topicId),
                note: "Added by host approval during the room.", topicIds: [topicId] });
            s.agenda = normalizeAgenda(base, topicCatalog());
            s.questions = agendaQuestions(s.agenda);
            if (s.info) { s.info.agenda = s.agenda; s.info.questions = s.questions; }
        }
        var stepIndex = agendaStepForTopic(s.agenda, topicId, opts.stepIndex);
        var focus = {
            topicId: topicId,
            stepIndex: stepIndex,
            seq: ++s.focusSeq,
            source: opts.source || "host",
            outsideAgenda: !inAgenda,
            at: Date.now()
        };
        s.pendingFocus = null;
        s.applyFocus(focus);
        renderLive(true);
        return broadcastFocus(focus).then(function () {
            status("Room focus: " + topicLabel(topicId) + ". Every admitted phone now shows its widget.");
            return { ok: true, focus: focus };
        }).catch(function (e) {
            status((e && e.error) || "Could not broadcast room focus.", true);
            return { ok: false, error: (e && e.error) || "broadcast-failed", focus: focus };
        });
    }
    function allowPendingFocus() {
        var s = ui.session;
        if (!s || !s.pendingFocus) return;
        var p = s.pendingFocus;
        focusTopic(p.topicId, { source: p.source, stepIndex: p.stepIndex, approvedOutside: true });
    }
    function rejectPendingFocus() {
        var s = ui.session;
        if (!s) return;
        var label = s.pendingFocus && s.pendingFocus.label;
        s.pendingFocus = null;
        renderLive(true);
        status("Outside-agenda topic not allowed" + (label ? ": " + label : "") + ". Focus stayed put.");
    }
    function advance(dir) {
        var s = ui.session;
        if (!s || s.role !== "host") return;
        var next = Math.max(0, Math.min(s.questions.length - 1, s.step + (dir || 1)));
        if (s.step < 0 && (dir || 1) < 0) next = 0;
        var q = s.questions[next];
        if (!q) return;
        focusTopic(q.id, { source: "host", stepIndex: agendaStepForTopic(s.agenda, q.id) });
    }
    function agendaElapsedSec(s, now) {
        if (!s) return null;
        if (s.agendaPausedElapsed != null) return s.agendaPausedElapsed;
        if (!s.agendaStartedAt) return null;
        return Math.max(0, ((now || Date.now()) - s.agendaStartedAt) / 1000);
    }
    function toggleAgendaTimer() {
        var s = ui.session;
        if (!s || s.role !== "host" || !s.agenda) return;
        var timed = s.agenda.steps.some(function (st) { return st.start != null && st.end != null; });
        if (!timed) { status("This agenda has no timed steps.", true); return; }
        if (s.agendaStartedAt && s.agendaPausedElapsed == null) {
            s.agendaPausedElapsed = agendaElapsedSec(s);
        } else {
            var startAt = s.agendaPausedElapsed;
            if (startAt == null) {
                var st = s.focus && s.agenda.steps[s.focus.stepIndex];
                startAt = st && st.start != null ? st.start : 0;
            }
            s.agendaStartedAt = Date.now() - startAt * 1000;
            s.agendaPausedElapsed = null;
            if (!s.focus && s.questions.length) {
                focusTopic(s.questions[0].id, { source: "host" });
                return;
            }
        }
        renderLive(true);
        if (s.focus) broadcastFocus(s.focus).catch(function () {});
    }
    function tickAgendaTimer() {
        var s = ui.session;
        if (!s || s.role !== "host" || !s.agenda || !s.agendaStartedAt || s.agendaPausedElapsed != null) return;
        var elapsed = agendaElapsedSec(s);
        var idx = s.agenda.steps.findIndex(function (st) {
            return st.start != null && st.end != null && elapsed >= st.start && elapsed < st.end;
        });
        if (idx < 0) return;
        if (!s.focus || s.focus.stepIndex !== idx) {
            var tid = (s.agenda.steps[idx].topicIds || [])[0];
            if (tid) focusTopic(tid, { source: "timer", stepIndex: idx });
        }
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
            ui.session = null; ui.renderSig = "";
            renderLive();
            status("Room closed. Its sealed mail was deleted from the relay.");
        });
    }
    function leaveRoom() {
        var s = ui.session;
        if (!s) return;
        s.post("bye", {}).catch(function () {}).then(function () {
            s.stopPolling();
            ui.session = null; ui.renderSig = "";
            renderLive();
            status("You left the room.");
        });
    }

    function sendRatingRecord(topicId, rating) {
        var s = ui.session;
        if (!s || !topicId) return Promise.resolve();
        s.myRatings = s.myRatings || {};
        s.myRatings[topicId] = cloneJson(rating);
        var self = s.member(s.me);
        self.ratings[topicId] = cloneJson(rating);
        if (!s.veil) self.done[topicId] = true;
        var payload = { topicId: topicId, rating: cloneJson(rating), veiled: !!s.veil };
        var profile = { name: s.name, ratings: cloneJson(s.myRatings) };
        var send;
        if (s.role === "host") {
            // Host rating follows the same distribution choice:
            // everyone sees it in everyone-mode; host-only means it
            // stays on the host phone and is not broadcast.
            send = s.info.distribution === "everyone" && !s.veil
                ? s.post("rating", payload).then(function () {
                    return s.post("profile", { name: s.name, profile: profile });
                })
                : Promise.resolve();
        } else if (s.info.distribution === "everyone") {
            if (s.veil) {
                // Veil + everyone-mode: values withheld entirely,
                // and no completion signal either.
                send = s.post("rating", { topicId: topicId, rating: null, veiled: true });
            } else {
                send = s.post("rating", payload).then(function () {
                    return s.post("profile", { name: s.name, profile: profile });
                });
            }
        } else {
            // Host-only: seal rating + profile to the host pairwise.
            send = pairwiseKey(s.pair.privateKey, s.info.hostPub).then(function (k) {
                return s.post("rating", payload, s.hostId, k).then(function () {
                    return s.post("profile", { name: s.name, profile: profile }, s.hostId, k);
                });
            });
        }
        return send.then(function () {
            status(s.veil ? "Saved to your profile. Sent sealed; your completion stays private."
                : "Saved to your profile and sent sealed to " +
                    (s.info.distribution === "everyone" ? "the room." : "the host only."));
            renderLive();
        }).catch(function (e) {
            status((e && e.error) || "Saved to your profile, but the sealed room copy could not send.", true);
        });
    }
    function sendNudge(choice, topicId) {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before nudging.", true);
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        var nudge = normalizeNudge({ choice: choice, topicId: topicId,
            focusSeq: s.focusSeq || 0, veiled: !!s.veil });
        if (!nudge) {
            status("That nudge could not be read; nothing was sent.", true);
            return Promise.resolve({ ok: false, error: "invalid-nudge" });
        }
        if (nudge.choice === "clear") { delete s.nudges[s.me]; s.myNudge = null; }
        else { s.nudges[s.me] = nudge; s.myNudge = nudge; }
        var send;
        if (s.info && s.info.distribution === "everyone") {
            send = s.post("nudge", nudge);
        } else if (s.role === "host") {
            // Host-only distribution: the host's own vote stays on
            // the host phone; only the aggregate ever shows.
            send = Promise.resolve();
        } else {
            // Host-only: seal the vote pairwise to the host, exactly
            // like a host-only rating. Other phones never receive it.
            send = pairwiseKey(s.pair.privateKey, s.info.hostPub).then(function (k) {
                return s.post("nudge", nudge, s.hostId, k);
            });
        }
        return send.then(function () {
            status(nudge.choice === "clear" ? "Nudge cleared."
                : "Nudge sent sealed — " + (s.info && s.info.distribution === "everyone"
                    ? "the room sees the count." : "only the count reaches the host; no name attached."));
            updateNudgePanel();
            return { ok: true, nudge: nudge };
        }).catch(function (e) {
            status((e && e.error) || "Nudge could not send.", true);
            return { ok: false, error: (e && e.error) || "send-failed" };
        });
    }
    function queueCanonicalSend(topicId) {
        if (ui.sendTimer) clearTimeout(ui.sendTimer);
        ui.sendTimer = setTimeout(function () {
            ui.sendTimer = null;
            var rec = ownRatingRecord(topicId);
            if (rec != null) sendRatingRecord(topicId, rec);
        }, 450);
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
        sendRatingRecord(q.id, { a: read("a"), b: read("b") });
    }

    function joinLink(s) {
        return exportRoomKey(s.key).then(function (raw) {
            // Keep the query string: ?skin=… (and friends) decide
            // which map the guest boots into. Dropping it landed
            // scanners on the default surface instead of the room.
            var base = window.location.origin + window.location.pathname + window.location.search;
            return base + "#room=" + encodeURIComponent(s.code) + "&k=" + raw;
        });
    }

    function fmtClock(sec) {
        if (sec == null || !Number.isFinite(Number(sec))) return "";
        sec = Math.max(0, Math.round(Number(sec)));
        var m = Math.floor(sec / 60), r = sec % 60;
        return m + ":" + (r < 10 ? "0" : "") + r;
    }
    function roomStateForLlm() {
        var s = ui.session;
        if (!s) return null;
        var labels = flankLabels();
        var focus = s.focus;
        var step = focus && s.agenda ? s.agenda.steps[focus.stepIndex] : null;
        var elapsed = agendaElapsedSec(s);
        var members = Object.keys(s.members).map(function (id) { return s.members[id]; })
            .filter(function (m) { return m.admitted; });
        var lines = [];
        lines.push("Device room: " + (s.role === "host" ? "host phone" : "joined phone") +
            "; distribution=" + (s.info ? s.info.distribution : "host") +
            "; agenda=" + (s.agenda ? s.agenda.source : "manual questions") +
            (s.agenda && s.agenda.operation ? "; operation=" + s.agenda.operation : ""));
        if (step) {
            lines.push("Current step: " + (focus.stepIndex + 1) + " of " + s.agenda.steps.length +
                " — " + step.activity +
                (step.start != null ? " [" + fmtClock(step.start) + "–" + fmtClock(step.end) + "]" : "") +
                (elapsed != null ? "; elapsed " + fmtClock(elapsed) : ""));
            if (step.note) lines.push("Step note: " + step.note);
        }
        lines.push(focus
            ? "Current shared widget topic: " + focus.topicId + " — " + topicLabel(focus.topicId) +
                " (focus sequence " + focus.seq + ")"
            : "Current shared widget topic: none yet");
        if (s.agenda) {
            var next = [];
            var startStep = focus ? focus.stepIndex : -1;
            s.agenda.steps.forEach(function (st, i) {
                if (i <= startStep) return;
                (st.topicIds || []).forEach(function (tid) {
                    if (next.length < 6 && (!focus || tid !== focus.topicId)) next.push(tid + " — " + topicLabel(tid));
                });
            });
            if (next.length) lines.push("Next agenda topics: " + next.join("; "));
        }
        lines.push("Admitted participants: " + (members.map(function (m) { return m.name; }).join(", ") || "none yet"));
        lines.push(nudgeSummaryText(s) +
            " Weigh the nudge; it does not move the widget by itself.");
        if (focus) {
            // Completion and values return to the LLM only where the
            // room disclosure permits. Host-only ratings never ride
            // to the LLM; Veiled completion/values never do.
            var done = members.filter(function (m) { return !m.veil && m.done[focus.topicId]; })
                .map(function (m) { return m.name; });
            if (done.length) lines.push("Answered current topic (non-Veiled only): " + done.join(", "));
            if (s.info && s.info.distribution === "everyone") {
                members.forEach(function (m) {
                    if (m.veil || m.ratings[focus.topicId] == null) return;
                    lines.push(m.name + " current rating" + ratingSummary(m.ratings[focus.topicId], labels));
                });
            } else {
                lines.push("Ratings are host-only in this room and are withheld from the Steward.");
            }
        }
        return lines.join("\n");
    }
    function applyLlmReply(reply, opts) {
        opts = opts || {};
        var parsed = extractRoomFocus(reply);
        if (!parsed.delimited) return Promise.resolve(Object.assign({ ok: true, moved: false }, parsed));
        if (parsed.invalid) {
            status(parsed.error, true);
            return Promise.resolve(Object.assign({ ok: false, moved: false }, parsed));
        }
        if (!ui.session) {
            return Promise.resolve(Object.assign({ ok: false, moved: false,
                error: "No multi-device room is open on the host phone; focus marker was not applied." }, parsed));
        }
        return focusTopic(parsed.focus.topicId, {
            source: opts.source || "steward",
            stepIndex: parsed.focus.stepIndex,
            approvedOutside: !!opts.approvedOutside
        }).then(function (res) {
            return Object.assign({}, parsed, res, { moved: !!res.ok });
        });
    }
    function applyPastedReply(card) {
        var box = card.querySelector("[data-room-reply-paste]");
        var text = box ? String(box.value || "").trim() : "";
        if (!text) { status("Paste the AI's reply first (step 2).", true); return; }
        applyLlmReply(text, { source: "steward-pasteback" }).then(function (res) {
            var readBox = card.querySelector("[data-room-read-aloud]");
            if ((readBox && readBox.checked) || ui.readAloud) {
                speakText(res && typeof res.text === "string" && res.text ? res.text : text);
            }
            if (res.moved) {
                ui.replyDraft = "";
                if (box) box.value = "";
                status("Reply applied — every phone now shows that topic's widget. Keep chatting in the AI tab; paste its next reply here the same way.");
            }
            else if (!res.delimited) status("That reply carried no room-focus marker; focus stayed put. Ask the AI to end its reply with the marker from the room prompt.", true);
            else if (res.needsApproval) status("Outside-agenda topic needs your Allow above; focus has not moved yet.");
        });
    }

    /* ---------- external AI tab (no BYOK key) ----------
       Two steps, both in the phone room: copy the room prompt into
       any AI chat tab, then paste its reply back and Apply. No
       provider setup, no key, no transcript room to start. */
    function externalPromptText() {
        var s = ui.session;
        if (!s) return "";
        var agenda = s.agenda;
        var steps = agenda && agenda.steps && agenda.steps.length
            ? agenda.steps.map(function (st, i) {
                return (i + 1) + ". " + (st.activity || "Step") +
                    (st.start != null && st.end != null ? " [" + fmtClock(st.start) + "–" + fmtClock(st.end) + "]" : "") +
                    ((st.topicIds || []).length ? " — topics: " + st.topicIds.map(function (id) {
                        return id + " (" + topicLabel(id) + ")"; }).join(", ") : "") +
                    (st.note ? "\n   Note: " + st.note : "");
            }).join("\n")
            : s.questions.map(function (q, i) { return (i + 1) + ". " + q.id + " — " + q.label; }).join("\n");
        return [
            "You are the facilitator (the Steward) for a live multi-device room. The people are together on their own phones; each phone shows the current topic's rating widget, and each person rates only themselves. You talk with the group here in this chat; the host pastes each of your replies back into the room app, which moves the shared widget.",
            "",
            "How to facilitate:",
            "- Indaba, not debate: name the topic, let each voice state its position with reasons, name meeting points and gaps, and pose the open question — what would it take for this group to reach consensus?",
            "- Steelman every position in its strongest form, with its own reasons. No caricature, no straw man.",
            "- Take initiative and meander as the conversation leads, including to fresh topics on the agenda. Do not cut the conversation short or wrap up until the people draw it to a close.",
            "- A missing rating means \"no position\", never neutral. Never invent a rating, a position, or consent for anyone.",
            "- Keep each reply focused enough to read aloud in the room, and end by inviting the next voice or posing the next question.",
            "",
            "Room agenda" + (agenda ? " (" + agenda.source + ")" : "") + ":",
            steps,
            "",
            focusInstruction(agenda, roomStateForLlm()),
            "",
            "Start now: greet the group briefly, take up the first topic (or the current one in the room state), and end your reply with the room-focus marker for it."
        ].join("\n");
    }
    function copyExternalPrompt(card) {
        var text = externalPromptText();
        if (!text) { status("Open the phone room first, then copy the room prompt.", true); return; }
        var fallback = card.querySelector("[data-room-prompt-fallback]");
        var done = function () {
            status("Room prompt copied. Paste it into your AI chat tab (ChatGPT, Claude, Gemini — no key needed here), then paste its reply in step 2.");
        };
        var blocked = function () {
            if (fallback) {
                fallback.value = text;
                fallback.hidden = false;
                if (typeof fallback.select === "function") fallback.select();
            }
            status("Clipboard copy blocked — the room prompt is shown below; copy it manually into your AI chat tab.", true);
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            navigator.clipboard.writeText(text).then(done).catch(blocked);
        } else blocked();
    }
    function openAgendaRoom() {
        buildUi();
        if (!ui.root) return null;
        var createBox = ui.root.querySelector("[data-room-create-box]");
        var joinBox = ui.root.querySelector("[data-room-join-box]");
        if (createBox) createBox.hidden = false;
        if (joinBox) joinBox.hidden = true;
        var agenda = useAgenda(ui.root);
        if (typeof ui.root.scrollIntoView === "function") {
            ui.root.scrollIntoView({ block: "start", behavior: "smooth" });
        }
        return agenda;
    }
    function promptFocusInstruction(opts, data) {
        var agenda = ui.session && ui.session.agenda
            ? ui.session.agenda : agendaFromPromptOpts(opts, data);
        if (!agenda && !ui.session) return "";
        return focusInstruction(agenda, roomStateForLlm());
    }

    function membersHtml(s, labels) {
        var html = "";
        Object.keys(s.members).forEach(function (id) {
            var m = s.members[id];
            var topicId = s.focus ? s.focus.topicId : (s.step >= 0 && s.questions[s.step] ? s.questions[s.step].id : null);
            var mark = "";
            if (topicId && !m.veil && m.done[topicId]) mark = " · done ✓";
            var vals = "";
            if (topicId && m.ratings[topicId] != null &&
                (s.role === "host" || (s.info && s.info.distribution === "everyone"))) {
                if (!m.veil || s.role === "host") vals = ratingSummary(m.ratings[topicId], labels);
            }
            html += "<li>" + esc(m.name) + (id === s.me ? " (you)" : "") +
                (m.admitted ? "" : " · waiting") + esc(mark) + esc(vals);
            if (s.role === "host" && !m.admitted && id !== s.me) {
                html += ' <button type="button" class="action-btn" data-room-admit="' + esc(id) + '">Approve</button>' +
                        ' <button type="button" class="action-btn" data-room-reject="' + esc(id) + '">Turn away</button>';
            }
            html += "</li>";
        });
        return html;
    }
    function nudgeTallyHtml(s) {
        var t = nudgeTally(s);
        var mine = s.myNudge && s.myNudge.focusSeq === (s.focusSeq || 0) ? s.myNudge : null;
        var html = "";
        if (mine) {
            html += '<p class="safety-hint">Your nudge: <strong>' +
                (mine.choice === "topic" ? "suggest " + esc(topicLabel(mine.topicId)) : mine.choice) +
                "</strong> — tap another choice to change it.</p>";
        }
        if (s.role !== "host" && !(s.info && s.info.distribution === "everyone")) {
            return html + '<p class="safety-hint">Counts go to the host only, sealed, with no name attached.</p>';
        }
        if (!t.voters) return html + '<p class="safety-hint">No nudges yet on this topic.</p>';
        var parts = ["stay " + t.stay, "next " + t.next];
        Object.keys(t.topics).sort(function (a, b) { return t.topics[b] - t.topics[a]; })
            .forEach(function (tid) { parts.push(esc(topicLabel(tid)) + " ×" + t.topics[tid]); });
        html += '<p class="safety-hint" data-room-nudge-counts><strong>Nudge:</strong> ' +
            parts.join(" · ") + " (" + t.voters + " of " + t.admitted + " voted)" +
            (t.namesAllowed ? "" : " — names withheld") + "</p>";
        if (t.namesAllowed) {
            var named = [];
            ["stay", "next"].forEach(function (c) {
                if (t.names[c].length) named.push(c + ": " + t.names[c].map(esc).join(", "));
            });
            Object.keys(t.names.topics).forEach(function (tid) {
                named.push(esc(topicLabel(tid)) + ": " + t.names.topics[tid].map(esc).join(", "));
            });
            if (named.length) html += '<p class="safety-hint">' + named.join("; ") + "</p>";
        }
        return html;
    }
    function nudgeHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var mine = s.myNudge && s.myNudge.focusSeq === (s.focusSeq || 0) ? s.myNudge : null;
        var cur = s.focus ? s.focus.topicId : null;
        var suggestions = s.questions.filter(function (q) { return q.id !== cur; });
        var html = '<div data-room-nudge style="border:1px solid #1e293b;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0"><strong>Silent nudge</strong> — one vote each, sealed. ' +
            "Stay, move on, or suggest a topic; the count advises the host and Steward, it does not move the widget by itself.</p>" +
            '<div class="safety-row">' +
            '<button type="button" class="action-btn' + (mine && mine.choice === "stay" ? " primary" : "") +
            '" data-room-nudge-stay aria-pressed="' + !!(mine && mine.choice === "stay") + '">Stay here</button>' +
            '<button type="button" class="action-btn' + (mine && mine.choice === "next" ? " primary" : "") +
            '" data-room-nudge-next aria-pressed="' + !!(mine && mine.choice === "next") + '">Next topic</button>';
        if (suggestions.length) {
            html += '<label class="safety-field"><span>Suggest a topic</span>' +
                '<select data-room-nudge-select>' + suggestions.map(function (q) {
                    return '<option value="' + esc(q.id) + '"' +
                        (mine && mine.choice === "topic" && mine.topicId === q.id ? " selected" : "") +
                        ">" + esc(q.label) + "</option>";
                }).join("") + "</select></label>" +
                '<button type="button" class="action-btn' + (mine && mine.choice === "topic" ? " primary" : "") +
                '" data-room-nudge-topic aria-pressed="' + !!(mine && mine.choice === "topic") + '">Suggest</button>';
        }
        if (mine) html += '<button type="button" class="action-btn" data-room-nudge-clear>Clear my nudge</button>';
        html += '</div><div data-room-nudge-tally>' + nudgeTallyHtml(s) + "</div></div>";
        return html;
    }
    function updateNudgePanel() {
        // Tally-only update: never remount the canonical widget or
        // reset a suggestion select under someone's finger.
        var s = ui.session;
        if (!s || !ui.root) return;
        var tally = ui.root.querySelector("[data-room-nudge-tally]");
        if (tally) tally.innerHTML = nudgeTallyHtml(s);
        var mine = s.myNudge && s.myNudge.focusSeq === (s.focusSeq || 0) ? s.myNudge : null;
        [["[data-room-nudge-stay]", "stay"], ["[data-room-nudge-next]", "next"],
         ["[data-room-nudge-topic]", "topic"]].forEach(function (pair) {
            var btn = ui.root.querySelector(pair[0]);
            if (!btn) return;
            var on = !!(mine && mine.choice === pair[1]);
            btn.classList.toggle("primary", on);
            btn.setAttribute("aria-pressed", String(on));
        });
    }
    function renderLive(force) {
        var card = ui.root;
        if (!card) return;
        var live = card.querySelector("[data-room-live]");
        var home = card.querySelector("[data-room-home]");
        var s = ui.session;
        if (!s) {
            live.hidden = true; home.hidden = false; ui.renderSig = "";
            if (ui.clockTimer) { clearInterval(ui.clockTimer); ui.clockTimer = null; }
            return;
        }
        home.hidden = true;
        live.hidden = false;
        var labels = flankLabels();
        var pid = ownProfileId();
        var sig = JSON.stringify({
            role: s.role, admitted: !!s.admitted, rejected: !!s.rejected,
            step: s.step, focus: s.focus, pending: s.pendingFocus,
            agenda: s.agenda, questions: s.questions, pid: pid,
            timer: [s.agendaStartedAt, s.agendaPausedElapsed],
            members: Object.keys(s.members).sort().map(function (id) {
                var m = s.members[id]; return [id, m.name, m.admitted];
            })
        });
        if (!force && sig === ui.renderSig && live.querySelector("[data-room-members]")) {
            // Rating/completion polls update the roster only; never
            // remount the widget under someone's finger.
            live.querySelector("[data-room-members]").innerHTML = membersHtml(s, labels);
            updateNudgePanel();
            return;
        }
        ui.renderSig = sig;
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
        if (s.agenda) {
            html += '<p class="safety-hint" data-room-agenda-live><strong>' + esc(s.agenda.source) + '</strong> · ' +
                s.agenda.steps.length + ' steps · ' + s.agenda.topicIds.length + ' topics' +
                (s.agenda.operation ? ' · ' + esc(s.agenda.operation) : '') + '</p>';
            html += '<ol data-room-agenda-steps style="margin:6px 0;padding-left:22px">';
            s.agenda.steps.forEach(function (st, i) {
                var on = s.focus && s.focus.stepIndex === i;
                html += '<li data-room-agenda-step="' + i + '"' + (on ? ' aria-current="step"' : '') +
                    ' style="border-radius:4px;padding:3px 6px;' + (on ? 'outline:2px solid #38bdf8;background:rgba(56,189,248,.10)' : '') + '">' +
                    (st.start != null ? '[' + fmtClock(st.start) + '–' + fmtClock(st.end) + '] ' : '') +
                    '<strong>' + esc(st.activity) + '</strong>' +
                    ((st.topicIds || []).length ? ' — ' + st.topicIds.map(function (tid) { return esc(topicLabel(tid)); }).join(', ') : '') +
                    (st.note ? '<br><span class="safety-hint">' + esc(st.note) + '</span>' : '') + '</li>';
            });
            html += '</ol><p class="safety-hint" data-room-clock></p>';
        }
        html += '<ul class="gw-link-log" data-room-members>' + membersHtml(s, labels) + "</ul>";
        if (s.role === "host" && s.pendingFocus) {
            html += '<div data-room-pending-focus style="border:1px solid #92400e;border-radius:8px;padding:10px;margin:8px 0">' +
                '<p class="safety-hint">Steward wants to bring in <strong>' + esc(s.pendingFocus.label) +
                '</strong>, outside the agreed agenda. Allow it?</p>' +
                '<div class="safety-row"><button type="button" class="action-btn primary" data-room-allow-focus>Allow topic</button>' +
                '<button type="button" class="action-btn" data-room-reject-focus>Keep agenda</button></div></div>';
        }
        var q2 = s.focus ? { id: s.focus.topicId, label: topicLabel(s.focus.topicId) }
            : (s.step >= 0 ? s.questions[s.step] : null);
        if (!q2) {
            html += '<p class="safety-hint">' + (s.role === "host"
                ? "When your group is in, start the first topic — or invite the Steward and let it meander."
                : "Waiting for the host or Steward to focus the first topic…") + "</p>";
        } else {
            var stepLabel = s.focus && s.agenda && s.focus.stepIndex >= 0
                ? "Step " + (s.focus.stepIndex + 1) + " of " + s.agenda.steps.length + " · "
                : "";
            html += '<p data-room-step><strong>' + esc(stepLabel) + esc(q2.label) + "</strong></p>";
            if (s.role === "host" || s.admitted) {
                if (isMapTopic(q2.id)) {
                    html += '<div data-room-canonical-widget data-topic-id="' + esc(q2.id) + '"></div>' +
                        '<p class="safety-hint">' + (pid
                            ? "Your proper widget for this topic, seeded from your own profile. Moving it saves to your profile and sends sealed."
                            : "Not recording — load your own profile to rate. The widget is shown inert until then.") + "</p>";
                } else {
                    var mine = (s.myRatings && s.myRatings[q2.id]) || {};
                    html += '<div data-room-rate>' +
                        flankRow("a", labels[0], mine.a) + flankRow("b", labels[1], mine.b) +
                        '<p class="safety-hint">Each side stands on its own — they are never averaged. Leave a side unticked for “no position”.</p>' +
                        '<div class="safety-row"><button type="button" class="action-btn primary" data-room-send-rating>Send my rating (sealed)</button></div></div>';
                }
            }
        }
        html += nudgeHtml(s);
        if (s.role === "host") {
            var timed = s.agenda && s.agenda.steps.some(function (st) { return st.start != null; });
            html += '<div class="safety-row">' +
                '<button type="button" class="action-btn" data-room-back>Back</button>' +
                '<button type="button" class="action-btn primary" data-room-advance>' +
                (!q2 ? "Start first topic" : (s.step >= s.questions.length - 1 ? "Last topic" : "Next topic")) + "</button>" +
                (timed ? '<button type="button" class="action-btn" data-room-timer>' +
                    (s.agendaStartedAt && s.agendaPausedElapsed == null ? "Pause agenda timer" : "Start agenda timer") + "</button>" : "") +
                '<button type="button" class="action-btn" data-room-close>Close room</button></div>';
            if (s.questions.length) {
                html += '<div class="safety-row"><label class="safety-field"><span>Focus topic</span>' +
                    '<select data-room-focus-select>' + s.questions.map(function (q) {
                        return '<option value="' + esc(q.id) + '"' + (q2 && q.id === q2.id ? ' selected' : '') + '>' + esc(q.label) + '</option>';
                    }).join("") + '</select></label>' +
                    '<button type="button" class="action-btn" data-room-focus-topic>Show on every phone</button></div>';
            }
            html += '<div class="safety-card" data-room-external-ai>' +
                '<h4>Use an AI in another tab — no key needed</h4>' +
                '<p class="safety-hint"><strong>Step 1:</strong> copy the room prompt and paste it into any AI chat tab (ChatGPT, Claude, Gemini). ' +
                'It carries the agenda, the current topic, and the silent-vote counts. Copy again any time for fresh room state.</p>' +
                '<div class="safety-row"><button type="button" class="action-btn primary" data-room-copy-prompt>1 · Copy room prompt</button></div>' +
                '<textarea data-room-prompt-fallback hidden readonly rows="6" style="width:100%" aria-label="Room prompt for manual copy"></textarea>' +
                '<p class="safety-hint"><strong>Step 2:</strong> paste the AI\'s reply here and Apply — every phone moves to the topic it took up. ' +
                'An outside-agenda topic still needs your Allow above.</p>' +
                '<textarea data-room-reply-paste rows="5" style="width:100%" placeholder="Paste the AI\'s reply here">' +
                esc(ui.replyDraft || "") + '</textarea>' +
                '<label class="safety-pre-item"><input type="checkbox" data-room-read-aloud' +
                (ui.readAloud ? " checked" : "") +
                '> <span>Read applied replies aloud (the focus marker is silent — never spoken)</span></label>' +
                '<div class="safety-row"><button type="button" class="action-btn primary" data-room-apply-reply>2 · Apply reply — move every phone</button></div></div>';
        } else {
            html += '<div class="safety-row"><button type="button" class="action-btn" data-room-leave>Leave room</button></div>';
        }
        live.innerHTML = html;

        var widgetHost = live.querySelector("[data-room-canonical-widget]");
        if (widgetHost && q2) {
            var mounted = false;
            if (window.SX && typeof window.SX.sxMountCanonicalWidget === "function") {
                mounted = window.SX.sxMountCanonicalWidget(widgetHost, q2.id, pid, {
                    onWrite: function () { queueCanonicalSend(q2.id); },
                    onRelease: function () { queueCanonicalSend(q2.id); }
                });
            }
            if (!mounted) widgetHost.textContent = q2.label + " — widget library unavailable; rate from the Hot List.";
        }
        var updateClock = function () {
            var clock = live.querySelector("[data-room-clock]");
            if (!clock || !s.agenda) return;
            var elapsed = agendaElapsedSec(s);
            clock.textContent = elapsed == null ? "" :
                "Agenda clock " + fmtClock(elapsed) + (s.agendaPausedElapsed != null ? " (paused)" : "");
        };
        updateClock();
        if (ui.clockTimer) clearInterval(ui.clockTimer);
        ui.clockTimer = setInterval(function () {
            if (ui.session !== s) { clearInterval(ui.clockTimer); ui.clockTimer = null; return; }
            updateClock();
            tickAgendaTimer();
        }, 1000);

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
        // A QR scan while the app is already open on this device
        // changes only the fragment; enter the room the same way.
        window.addEventListener("hashchange", function () {
            if (!ui.root) buildUi();
            maybeAutoJoinFromFragment();
        });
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
        normalizeAgenda: normalizeAgenda, agendaQuestions: agendaQuestions,
        agendaStepForTopic: agendaStepForTopic, extractRoomFocus: extractRoomFocus,
        focusInstruction: focusInstruction, collectAgenda: collectAgenda,
        agendaFromPromptOpts: agendaFromPromptOpts, promptFocusInstruction: promptFocusInstruction,
        roomStateForLlm: roomStateForLlm, applyLlmReply: applyLlmReply,
        externalPromptText: externalPromptText,
        stripForSpeech: stripForSpeech, speakText: speakText,
        focusTopic: focusTopic, openAgendaRoom: openAgendaRoom,
        normalizeNudge: normalizeNudge, nudgeTally: nudgeTally,
        nudgeSummaryText: nudgeSummaryText, sendNudge: sendNudge,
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
