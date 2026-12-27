/* ================================================================
   10h15-sentinel-livekit.js — Session room, Phase 3 seam 7
   (2026-12-22): LiveKit voice lane — enable/disable, consent
   relay, typed asks, join/mic/hold-to-talk, private help and
   pair voice, facilitator bridge speech — extracted verbatim
   from 10h-sentinel-room.js. Loaded before 10h in the bundle;
   required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    /* BYOK partial cutter (latency, Jason 2026-12-22 23:43:
       llm_first_ms 1549 but first_unit_ms 3392 = whole
       generation). Root: the sentence regex required trailing
       whitespace, and the 300ms complete-sentence flush timer
       sat AFTER a loop that always returned — unreachable. A
       first sentence ending a delta waited for the next
       sentence (or the whole reply) before streaming. Now: a
       sentence with trailing space emits at once; a complete
       sentence at the buffer end emits after a 70ms pause
       (was 120; deltas that continue the sentence arrive
       well inside 70ms, so the longer wait was pure delay
       on the first-audio path, Jason 2026-12-22 23:55);
       a long sentence clause-cuts at ~64 chars (first-audio latency, Jason 2026-12-23: waiting for a full sentence was the gate after llm_first). */
    function createByokPartialCutter(emit, opts) {
        opts = opts || {};
        var flushMs = opts.flushMs != null ? opts.flushMs : 25;
        var buf = "", timer = null, emittedFirst = false;
        function clearTimer() {
            if (timer) { clearTimeout(timer); timer = null; }
        }
        function emitPart(part) {
            emittedFirst = true;
            emit(part);
        }
        function armFlush() {
            clearTimer();
            var held = buf.trim();
            if (!held || /^\[\[/.test(held)) return;
            if (!/[.!?]["'\u201d\u2019)]?$/.test(held) ||
                    held.length < 12) return;
            timer = /* raw timer: BYOK partial cutter runs in Node tests and needs Timer.unref() */ setTimeout(function () {
                timer = null;
                var part = buf.trim();
                if (!part || /^\[\[/.test(part)) return;
                if (!/[.!?]["'\u201d\u2019)]?$/.test(part) ||
                        part.length < 12) return;
                buf = "";
                emitPart(part);
            }, flushMs);
            if (timer && typeof timer.unref === "function")
                timer.unref();
        }
        return {
            push: function (delta) {
                buf += String(delta || "");
                for (;;) {
                    /* A leading [[TOOL:...]] directive used to
                       hold the cutter forever: every partial
                       waited for the whole generation. Strip
                       the directive token, stream the rest. */
                    var dir = buf.match(
                        /^\s*\[\[[^\]]*\]\]\s*/);
                    if (dir) {
                        buf = buf.slice(dir[0].length);
                        continue;
                    }
                    if (/^\s*\[\[/.test(buf)) {
                        clearTimer(); return;
                    }
                    var m = buf.match(
                        /^\s*([\s\S]{12,}?[.!?]["'\u201d\u2019)]?)\s+/);
                    var part = null;
                    var minLen = emittedFirst ? 48 : 36;
                    if (m) {
                        part = m[1];
                        buf = buf.slice(m[0].length);
                    } else if (buf.trim().length >= minLen) {
                        var sliceLen = emittedFirst ? 56 : 44;
                        var minAt = emittedFirst ? 28 : 20;
                        var head = buf.slice(0, sliceLen);
                        var cut = Math.max(head.lastIndexOf(", "),
                            head.lastIndexOf("; "),
                            head.lastIndexOf(" \u2014 "),
                            head.lastIndexOf(" - "));
                        var at = cut >= minAt ? cut + 1
                            : head.lastIndexOf(" ");
                        if (at < minAt) break;
                        part = buf.slice(0, at).trim();
                        buf = buf.slice(at).replace(/^\s+/, "");
                    } else break;
                    if (part && !/^\s*\[\[/.test(part))
                        emitPart(part);
                }
                armFlush();
            },
            dispose: clearTimer
        };
    }

    function create(deps) {
        var agendaClockFromVoice = deps.agendaClockFromVoice;
        var agentCapMeta = deps.agentCapMeta;
        var agentCapStale = deps.agentCapStale;
        var breakoutActive = deps.breakoutActive;
        var directPeer = deps.directPeer;
        var dispatchPrivateAnswerAsHost = deps.dispatchPrivateAnswerAsHost;
        var echoFacilitatorWords = deps.echoFacilitatorWords;
        var el = deps.el;
        var focusTopic = deps.focusTopic;
        var loadLivekitClient = deps.loadLivekitClient;
        var normalizeVoiceDescriptor = deps.normalizeVoiceDescriptor;
        var noteProviderDegrade = deps.noteProviderDegrade;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var queueFlowQuestion = deps.queueFlowQuestion;
        var rememberVoiceHostKey = deps.rememberVoiceHostKey;
        var rememberedVoiceHostKey = deps.rememberedVoiceHostKey;
        var renderLive = deps.renderLive;
        var restoreMcpBinding = deps.restoreMcpBinding;
        var sendWhisper = deps.sendWhisper;
        var setVoiceButtonError = deps.setVoiceButtonError;
        var status = deps.status;
        var sxTimers = deps.sxTimers;
        var syncSkinOf = deps.syncSkinOf;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var pairwiseKey = deps.pairwiseKey;
        var publicId = deps.publicId;
        var speakText = deps.speakText;
        var stripForSpeech = deps.stripForSpeech;
        var sxLocalStore = deps.sxLocalStore;
        var voiceHostSessionLost = deps.voiceHostSessionLost;
        var voicePlanFor = deps.voicePlanFor;
        var voicePost = deps.voicePost;
        var voiceRoomName = deps.voiceRoomName;
        var voiceScopeFor = deps.voiceScopeFor;

    /* Voice runtime (LiveKit client, token endpoint, remembered
       host key, setup, beside-button errors, agent caps):
       Phase 3 seam 5, 10h13-sentinel-voice-runtime.js. */
    /* Discord and LiveKit are peer voice services (Jason,
       2026-12-22): the facilitator assignment rides the
       selected service. Host-only, separate Discord and
       LiveKit control sections; the choice rides every
       assignment relay so the
       server routes claims to the matching worker only.
       Private voice stays LiveKit (server refuses Discord
       there); vanilla/Veiled rules are unchanged server-side. */
    function voiceTransport() {
        /* Default service from Settings (Jason,
           2026-12-22): a new room starts on the device
           default; the Session/Stager toggle changes the
           current room and becomes the new default.
           The stored value is authoritative on every read:
           changing Settings while this page is open must not
           leave a stale in-memory LiveKit selection running
           on a Discord night. */
        try {
            var stored = sxLocalStore()
                .get("sxVoiceTransportDefault");
            if (stored === "discord" || stored === "livekit" ||
                    stored === "local")
                ui._voiceTransport = stored;
        } catch (e) { /* fall through to in-memory/default */ }
        /* Local only default (Jason, 2026-12-23):
           Discord / LiveKit / Local only, Local only
           unless an explicit saved choice stands. */
        if (ui._voiceTransport !== "discord" &&
                ui._voiceTransport !== "livekit" &&
                ui._voiceTransport !== "local")
            ui._voiceTransport = "local";
        return ui._voiceTransport;
    }
    function discordVoiceSelected() {
        return voiceTransport() === "discord";
    }
    function livekitVoiceSelected() {
        return voiceTransport() === "livekit";
    }
    function localVoiceSelected() {
        return voiceTransport() === "local";
    }
    /* Transport isolation (Jason, 2026-12-22: "livekit?
       shouldn't have anything to do with tonight"):
       selecting Discord stops every LiveKit media path on
       this device — group room, facilitator bridge (incl.
       a start already in flight), private help, and pair
       voice — and clears bridge-wanted/reconnect state so
       restore/render cannot resurrect it. Assignment relay
       and host BYOK generation continue: those are how the
       Discord worker is fed, not LiveKit media. */
    function stopLiveKitMedia() {
        var b = facilitatorBridgeState();
        b._startGen = (b._startGen || 0) + 1;
        b.queue = [];
        if (ui.session && ui.session.code)
            setFacilitatorBridgeWanted(ui.session.code, false);
        if (b.on || b.starting || b.room || b.publishRoom)
            stopFacilitatorBridge();
        if (ui.pairVoice) endPairVoice(false);
        if (ui.voiceRoom || ui.voiceHelp) leaveVoiceRoom();
        ui._voiceAutoJoinKey = null;
        ui._voiceAutoJoinAt = 0;
        ui._bridgeAutoAt = 0;
        ui._voiceReconnects = 0;
    }
    /* Apply the device default now: render seams read
       ui._voiceTransport directly, so the toggle must
       show the default before any relay runs. */
    voiceTransport();
    /* Discord voice picker (Jason, 2026-12-22): host picks
       the two women's voices; choice stored on host device
       and relayed as a voice_choice control ask (like
       steward_model) so the Discord bot applies it to the
       next spoken line. Female Kokoro voices only. */
    var DISCORD_VOICES = [
        ["af_heart", "Heart — warm"],
        ["af_bella", "Bella — bright"],
        ["af_kore", "Kore — calm"],
        ["af_sarah", "Sarah — clear, brisk"],
        ["af_aoede", "Aoede — lively"]];
    function discordVoiceChoice() {
        /* Nicole retired (Jason, twice: too slow) — a stored
           af_nicole steward pick migrates to Sarah because
           it was the old default, not a deliberate choice. */
        var out = { facilitator: "af_heart",
            steward: "af_sarah" };
        try {
            var saved = JSON.parse(sxLocalStore()
                .get("sxDiscordVoices") || "null");
            ["facilitator", "steward"].forEach(function (r) {
                if (saved && DISCORD_VOICES.some(function (v) {
                        return v[0] === saved[r]; }))
                    out[r] = saved[r];
            });
        } catch (e) { /* defaults stand */ }
        return out;
    }
    /* LiveKit voices (Jason, 2026-12-22: compact voice
       selector on both paths): the two known female
       Inworld voices, assignable per role. No invented
       catalog — Selene/Ashley are the pair already proven
       live; the selector swaps who speaks which role. */
    var LIVEKIT_VOICES = [
        ["Selene", "Selene — soft"],
        ["Ashley", "Ashley — warm"]];
    function livekitVoiceChoice() {
        var out = { facilitator: "Selene",
            steward: "Ashley" };
        try {
            var saved = JSON.parse(sxLocalStore()
                .get("sxLivekitVoices") || "null");
            ["facilitator", "steward"].forEach(function (r) {
                if (saved && LIVEKIT_VOICES.some(function (v) {
                        return v[0] === saved[r]; }))
                    out[r] = saved[r];
            });
        } catch (e) { /* defaults stand */ }
        return out;
    }
    function setLivekitVoiceChoice(role, value) {
        if (role !== "facilitator" && role !== "steward")
            return livekitVoiceChoice();
        var cur = livekitVoiceChoice();
        if (!LIVEKIT_VOICES.some(function (v) {
                return v[0] === value; })) return cur;
        cur[role] = value;
        try { sxLocalStore().set("sxLivekitVoices",
            JSON.stringify(cur)); } catch (e) { /* relay */ }
        var sess = ui.session;
        if (sess && sess.role === "host")
            relayVoiceConsent(sess);
        return cur;
    }
    function setDiscordVoiceChoice(role, value) {
        if (role !== "facilitator" && role !== "steward")
            return discordVoiceChoice();
        var cur = discordVoiceChoice();
        if (!DISCORD_VOICES.some(function (v) {
                return v[0] === value; })) return cur;
        cur[role] = value;
        try { sxLocalStore().set("sxDiscordVoices",
            JSON.stringify(cur)); } catch (e) { /* relay below */ }
        var sess = ui.session;
        if (sess) { sess._discordVoicesSent = {};
            if (sess.role === "host") relayVoiceConsent(sess); }
        return cur;
    }
    /* Brain + voice picks ride EVERY relay top-level
       (Jason, 2026-12-22 live break): they used to ride
       one-shot control asks the bot acked and cleared, so
       a bot rebuild/reclaim started brainless ("answer
       brain isn't configured") while this UI showed BYOK
       selected, and the sent-cache never re-sent. Server
       stores them on the assignment row and returns them
       on claim/update. Topic joins them (23:52, build
       2349: facilitator said no topic set yet): it rode
       the same one-shot topic_context ask + sent-cache,
       so a rebuilt/reclaimed worker started topicless
       and Discord voice turns — which carry no topic of
       their own — answered from "none set yet" forever.
       Empty strings are explicit: no bound topic clears
       any stale topic worker-side. */
    function isAdultMapSkin(s) {
        var skin = syncSkinOf(s);
        return /^[a-z0-9][a-z0-9_-]{0,63}$/.test(skin) &&
            (/(^|[-_])(sex|kink|fetish|erotic|adult|nsfw|porn)/.test(skin) ||
                skin === "sexcapades" || skin === "sex");
    }
    function discordVoiceAllowed(s) {
        return voiceConsentVanillaOk(s) || isAdultMapSkin(s);
    }
    /* Live Discord voice/stage room picker (Jason 2026-12-26):
       populated from voice-token.php action=discord_channels
       (synced by the local bot from the Discord guild).
       Vanilla maps show non-18+ channels only (default General);
       SexCapades/adult maps show 18+ (nsfw) channels only
       (default nsfw-voice). Stage channels (e.g. townhall-indabas)
       are included and labeled (Stage). */
    function fetchDiscordChannels(s, opts) {
        opts = opts || {};
        if (ui._discordChannelsInFlight) return ui._discordChannelsInFlight;
        var cur = ui._discordChannels;
        if (!opts.force && cur && Date.now() - (cur.at || 0) < 30000)
            return Promise.resolve(cur);
        if (typeof voicePost !== "function")
            return Promise.resolve(cur || null);
        ui._discordChannelsInFlight = voicePost(s || ui.session, {
            action: "discord_channels",
            skin: syncSkinOf(s || ui.session)
        }, 4000).then(function (res) {
            if (!res || !res.ok || !Array.isArray(res.channels))
                return ui._discordChannels || null;
            var prevJson = JSON.stringify(
                (ui._discordChannels && ui._discordChannels.channels) || []);
            var next = {
                channels: res.channels,
                defaultVanillaId: res.default_vanilla_id || null,
                defaultNsfwId: res.default_nsfw_id || null,
                workerFresh: !!res.worker_fresh,
                at: Date.now()
            };
            ui._discordChannels = next;
            if (prevJson !== JSON.stringify(res.channels) &&
                    typeof renderLive === "function") {
                renderLive(true);
            }
            return next;
        }).catch(function () {
            return ui._discordChannels || null;
        }).finally(function () {
            ui._discordChannelsInFlight = null;
        });
        return ui._discordChannelsInFlight;
    }
    function discordChannelsForRoom(s) {
        var list = (ui._discordChannels &&
            Array.isArray(ui._discordChannels.channels))
            ? ui._discordChannels.channels : [];
        var adult = isAdultMapSkin(s);
        return list.filter(function (c) {
            if (!c || !c.id || !c.name) return false;
            return adult ? c.nsfw === true : c.nsfw !== true;
        });
    }
    function discordChannelChoice(s) {
        var adult = isAdultMapSkin(s);
        var key = adult ? "sxDiscordChannelNsfw"
            : "sxDiscordChannelVanilla";
        var saved = "";
        try {
            var v = String(sxLocalStore().get(key) || "").trim();
            if (/^[0-9]{15,24}$/.test(v)) saved = v;
        } catch (e) { /* memory/default stands */ }
        var allowed = discordChannelsForRoom(s);
        if (allowed.length) {
            if (saved && allowed.some(function (c) {
                    return c.id === saved; }))
                return saved;
            var defId = ui._discordChannels && (adult
                ? ui._discordChannels.defaultNsfwId
                : ui._discordChannels.defaultVanillaId);
            if (defId && allowed.some(function (c) {
                    return c.id === defId; }))
                return defId;
            return allowed[0].id;
        }
        return saved;
    }
    function setDiscordChannelChoice(channelId, s) {
        var sess = s || ui.session;
        var adult = isAdultMapSkin(sess);
        var key = adult ? "sxDiscordChannelNsfw"
            : "sxDiscordChannelVanilla";
        var id = String(channelId || "").trim();
        if (!/^[0-9]{15,24}$/.test(id)) return discordChannelChoice(sess);
        var allowed = discordChannelsForRoom(sess);
        if (allowed.length && !allowed.some(function (c) {
                return c.id === id; }))
            return discordChannelChoice(sess);
        try { sxLocalStore().set(key, id); }
        catch (e) { /* session relay still carries it */ }
        if (sess && sess.role === "host" && discordVoiceSelected()) {
            ui._discordInvite = null;
            if (!ui.voiceHost || !sess.voice) {
                if (discordVoiceAllowed(sess)) enableVoice(ui.root);
            } else {
                relayVoiceConsent(sess);
            }
            if (typeof renderLive === "function") renderLive(true);
        }
        return id;
    }
    function brainRelayFields(s) {
        var voices = discordVoiceChoice();
        var lk = livekitVoiceChoice();
        var ctx = s ? roomTopicContext(s) : null;
        var dchan = discordVoiceSelected()
            ? (discordChannelChoice(s) || null) : null;
        return { steward_model: stewardModelChoice(),
            facilitator_voice: voices.facilitator,
            steward_voice: voices.steward,
            livekit_facilitator_voice: lk.facilitator,
            livekit_steward_voice: lk.steward,
            discord_channel_id: dchan,
            topic_id: ctx ? ctx.topicId : "",
            topic_context: ctx ? ctx.text : "" };
    }
    function setVoiceTransport(t, opts) {
        opts = opts || {};
        var next = t === "discord" ? "discord"
            : t === "livekit" ? "livekit" : "local";
        /* Live switch, same room (Jason 2026-12-26): host-only
           once a room is open. Pre-room selection still sets
           the device default a new room starts with. */
        if (ui.session && ui.session.role !== "host" &&
                !opts.fromConfig) {
            status("Voice scope is the host's switch — " +
                "guests see the room's current scope.");
            return voiceTransport();
        }
        if (voiceTransport() === next) {
            /* Re-selecting Discord also cleans up any stale
               LiveKit media left running from before. */
            if (next !== "livekit") stopLiveKitMedia();
            /* Heal (Jason 2026-12-26): host already on this
               transport while phones still show the old scope
               (selected pre-room / missed broadcast) — re-post
               room info + config so every seat converges, and
               for Discord ensure the voice session/assignment
               is actually live so the local bot can claim it. */
            if (!opts.fromConfig && ui.session &&
                    ui.session.role === "host") {
                var hsess = ui.session;
                if (hsess.info) {
                    hsess.info.voiceScope = next;
                    if (hsess.key && hsess.code)
                        hsess.post("info", hsess.info)
                            .catch(function () { return null; });
                }
                if (typeof ui._forwardConfigToMcp === "function")
                    ui._forwardConfigToMcp();
                if (next === "discord") {
                    ui._voiceOptOutRoom = null;
                    ui._voiceAutoEnableAt = 0;
                    fetchDiscordChannels(hsess);
                    if (!ui.voiceHost || !hsess.voice) {
                        if (discordVoiceAllowed(hsess))
                            enableVoice(ui.root);
                    } else {
                        relayVoiceConsent(hsess);
                    }
                }
                renderLive(true);
            }
            return next;
        }
        ui._voiceTransport = next;
        ui._voiceJoinError = null;
        ui._facilitatorVoiceError = null;
        if (next === "discord") {
            ui._voiceOptOutRoom = null;
            ui._voiceAutoEnableAt = 0;
            restoreDiscordInvite(ui.session && ui.session.code);
            fetchDiscordChannels(ui.session);
        }
        if (next !== "discord") {
            ui._discordState = null;
            ui._discordInvite = null;
        }
        try { sxLocalStore().set("sxVoiceTransportDefault",
            next); } catch (e) { /* device-local only */ }
        if (next !== "livekit") stopLiveKitMedia();
        if (next === "local") {
            status("Local only voice selected — no Discord " +
                "or LiveKit worker hears or speaks for " +
                "this room. Local dictation and text still " +
                "work on this device.");
        } else if (next === "discord") {
            status("Discord voice selected — LiveKit voice " +
                "stopped on this device. The Sage " +
                "assignment goes to the Discord worker. Join " +
                "the Discord voice channel for this room — " +
                "the Steward hears and speaks there.");
        } else {
            status("LiveKit voice selected: the Sage " +
                "assignment goes to the LiveKit worker.");
        }
        /* Re-relay now so the server cancels the old-transport
           assignment and enqueues on the new one. If switching
           to Discord live from Local only (no voiceHost yet),
           register a Discord voice session immediately without
           requiring a LiveKit host voice key. */
        if (ui.session && ui.session.role === "host") {
            if (next === "discord" && (!ui.voiceHost || !ui.session.voice)) {
                if (discordVoiceAllowed(ui.session))
                    enableVoice(ui.root);
            } else if (next === "livekit" && ui.voiceHost &&
                    ui.voiceHost.discordOnly && rememberedVoiceHostKey()) {
                enableVoice(ui.root);
            } else {
                relayVoiceConsent(ui.session);
            }
        }
        /* Same room, live: guests get the new scope in sealed
           room info, and the server room config updates so
           room_status voice_scope (and the
           room.voice_scope_changed event) tell the facilitator
           before its next voice action. fromConfig: the config
           apply path already broadcasts + forwards once. */
        if (!opts.fromConfig && ui.session &&
                ui.session.role === "host") {
            var sess = ui.session;
            if (sess.info) {
                sess.info.voiceScope = next;
                if (next === "discord" && ui._discordInvite && ui._discordInvite.url) {
                    sess.info.discordInvite = ui._discordInvite;
                }
                if (sess.key && sess.code)
                    sess.post("info", sess.info)
                        .catch(function () { return null; });
            }
            if (typeof ui._forwardConfigToMcp === "function")
                ui._forwardConfigToMcp();
        }
        /* Discord has no facilitator bridge to connect, so
           nothing else cues the Steward to open — toggling
           on is the cue (90s guard inside cueRoomStart). */
        if (next === "discord") cueRoomStart("discord-voice");
        renderLive(true);
        /* Switching to LiveKit is the only selection that
           may start LiveKit media; the normal render path
           (maybeAutoVoice) or an explicit Join/Start does
           that, never a Discord-selected render. */
        return next;
    }
    ui._setVoiceTransport = setVoiceTransport;
    /* LiveKit quota/429 failures point at Discord voice instead
       of dead-ending (minutes exhausted reads as a generic
       join/enable failure otherwise). */
    function voiceQuotaHint(msg, httpStatus) {
        var text = String(msg || "");
        if (httpStatus === 429 ||
                /\b429\b|quota|minutes|exhaust|usage limit|rate limit/i
                    .test(text)) {
            return "LiveKit stopped: participant minutes " +
                "are exhausted (429), so this device will " +
                "not keep retrying LiveKit. Choose Discord " +
                "voice in Voice controls and join the " +
                "Discord voice channel." +
                (text ? " (" + text + ")" : "");
        }
        return text;
    }
    function enableVoice(card) {
        var s = ui.session;
        if (!s || s.role !== "host") return Promise.resolve(null);
        /* Jason 2026-12-22 (room 6ZH5WY): Enable looked dead.
           Voice was in fact joined live, but the button stayed
           "Enable LiveKit voice" after success, so every tap silently
           re-registered a fresh session and churned the passes
           the room was using. Already-on is a state, not a
           re-register; auto-enable and a manual tap also raced
           two registrations. Single-flight + already-on guard,
           visible progress, and a beside-button error when
           pass delivery fails instead of a silent null. */
        var curV = normalizeVoiceDescriptor(s.voice);
        var forDiscord = discordVoiceSelected();
        if (curV && ui.voiceHost &&
                ui.voiceHost.sessionId === curV.sessionId &&
                ui.voiceHost.secret &&
                (forDiscord || !ui.voiceHost.discordOnly)) {
            if (forDiscord) {
                relayVoiceConsent(s);
            } else {
                status("LiveKit voice is already enabled for this room.");
            }
            renderLive(true);
            return Promise.resolve(null);
        }
        if (ui._voiceEnabling) return ui._voiceEnabling;
        var input = card && card.querySelector("[data-room-voice-key]");
        var key = input ? input.value.trim() : "";
        if (!key) key = rememberedVoiceHostKey();
        ui._voiceEnableError = null;
        if (!key && !forDiscord) {
            setVoiceButtonError("enable",
                "Enter the host voice key first.");
            return Promise.resolve(null);
        }
        status(forDiscord ? "Connecting Discord voice\u2026"
            : "Enabling LiveKit voice\u2026");
        ui._voiceEnabling = voicePost(s, { action: "host_register",
            transport: voiceTransport(),
            discord_channel_id: forDiscord
                ? (discordChannelChoice(s) || null) : null,
            tenant_key: key || "",
            room: s.code, host_seat: s.me, skin: syncSkinOf(s) }).then(function (res) {
            if (!res.ok) {
                var errMsg = voiceQuotaHint(
                    res.error || (forDiscord
                        ? "Discord voice assignment could not be registered."
                        : "Voice could not be enabled."),
                    res._status);
                setVoiceButtonError("enable", errMsg);
                if (forDiscord) {
                    ui._discordState = { state: "join_failed",
                        error: errMsg, at: Date.now() };
                    renderLive(true);
                }
                return null;
            }
            if (ui.session !== s) return null;
            if (key) rememberVoiceHostKey(key);
            if (input) input.value = "";
            ui.voiceHost = { sessionId: res.session_id,
                secret: res.host_secret,
                discordOnly: !!res.discord_only };
            persistVoiceHost(s);
            s.voice = normalizeVoiceDescriptor({ enabled: true,
                sessionId: res.session_id, endpoint: "api/voice-token.php",
                maxParticipants: res.max_participants });
            if (s.info) {
                s.info.voice = s.voice;
                s.info.voiceScope = voiceTransport();
            }
            return s.post("info", s.info).then(function () {
                if (forDiscord || res.discord_only) {
                    return relayVoiceConsentOnce(s);
                }
                return distributeVoiceCapabilities();
            }).then(function (ok) {
                if (!ok) {
                    setVoiceButtonError("enable",
                        forDiscord
                            ? "Discord voice session registered, but the assignment relay failed. Click Discord again to retry."
                            : "Voice registered, but voice passes " +
                              "could not be delivered. Tap Enable " +
                              "voice to retry.");
                    return null;
                }
                status(forDiscord
                    ? "Discord voice assignment sent \u2014 waiting for the local bot to join the Discord channel."
                    : "LiveKit voice on under the host account. Guests join from their phones; subgroups hear only their subgroup.");
                renderLive(true); return res;
            });
        }).catch(function () {
            setVoiceButtonError("enable",
                "Voice service unreachable; the room " +
                "continues without voice.");
            return null;
        }).finally(function () {
            ui._voiceEnabling = null;
        });
        return ui._voiceEnabling;
    }
    /* Voice on by default (Jason, 2026-12-21): the channel
       exists without an audience button press. Host device
       auto-enables from its remembered host key (the one thing
       that cannot be conjured: a LiveKit account/key must exist
       once); admitted seats auto-join muted listening, mic only
       on hold/unmute. Host opt-out: Turn voice off. Audience
       Leave voice is respected for that channel. Browser
       autoplay may still require one tap before audio is
       audible — join itself needs no press, mic permission is
       only asked on unmute/hold. */
    var VOICE_HOST_KEY = "sxVoiceHost.v1";
    var DISCORD_INVITE_KEY = "sxDiscordInvite.v1";
    var DISCORD_INVITE_TTL_MS = 24 * 3600 * 1000;
    function persistDiscordInvite(roomCode, inv) {
        try {
            if (!inv || !inv.url || !/^https:\/\/(discord\.com|discord\.gg)\//.test(String(inv.url))) return false;
            sxLocalStore().set(DISCORD_INVITE_KEY, JSON.stringify({
                url: String(inv.url),
                channel: String(inv.channel || "").slice(0, 80),
                roomCode: roomCode ? String(roomCode).toUpperCase() : null,
                ts: Date.now()
            }));
            return true;
        } catch (e) { return false; }
    }
    function restoreDiscordInvite(roomCode) {
        try {
            if (ui._discordInvite && ui._discordInvite.url) return ui._discordInvite;
            var raw = sxLocalStore().get(DISCORD_INVITE_KEY);
            if (!raw) return null;
            var rec = JSON.parse(raw);
            if (!rec || !rec.url || !/^https:\/\/(discord\.com|discord\.gg)\//.test(String(rec.url))) return null;
            if (rec.ts && Date.now() - Number(rec.ts) > DISCORD_INVITE_TTL_MS) return null;
            ui._discordInvite = {
                url: String(rec.url),
                channel: String(rec.channel || "").slice(0, 80)
            };
            return ui._discordInvite;
        } catch (e) { return null; }
    }
    function persistVoiceHost(s) {
        try {
            if (!s || !ui.voiceHost) return;
            sxLocalStore().set(VOICE_HOST_KEY, JSON.stringify({
                roomCode: s.code, sessionId: ui.voiceHost.sessionId,
                secret: ui.voiceHost.secret,
                discordOnly: !!ui.voiceHost.discordOnly,
                ts: Date.now() }));
        } catch (e) { /* memory only */ }
    }
    function restoreVoiceHost(s) {
        try {
            if (!s || s.role !== "host" || ui.voiceHost) return false;
            var rec = JSON.parse(sxLocalStore().get(VOICE_HOST_KEY) || "null");
            if (!rec || rec.roomCode !== s.code || !rec.sessionId ||
                !rec.secret || !s.voice ||
                s.voice.sessionId !== rec.sessionId) return false;
            ui.voiceHost = { sessionId: rec.sessionId, secret: rec.secret,
                discordOnly: !!rec.discordOnly };
            if (discordVoiceSelected()) restoreDiscordInvite(s.code);
            relayVoiceConsent(s);
            return true;
        } catch (e) { return false; }
    }
    function maybeAutoVoice() {
        var s = ui.session;
        if (!s || s.rejected) return;
        /* Facilitator connection survives refresh/reconnect
           (Jason, 2026-12-21): reattach the persisted chat
           binding on every render path, not only host-room
           restore; no-ops once bound. */
        restoreMcpBinding();
        restoreVoiceHost(s);
        if (discordVoiceSelected()) {
            restoreDiscordInvite(s.code);
            if (s.role === "host") fetchDiscordChannels(s);
        }
        /* Discord selected: assignment relay/BYOK below may
           continue for the Discord worker, but no LiveKit
           media may start or keep running from restore,
           render, online, or reconnect paths. */
        if (!livekitVoiceSelected()) stopLiveKitMedia();
        /* Facilitator assignment heartbeat (Jason, 2026-12-21:
           facilitator not hearing room speech): the server
           assignment expires ~15 min after the last relay and
           relays otherwise fire only on consent/veil events,
           so a quiet room (or a host refresh) let it lapse and
           the worker left — facilitator deaf while voice looked
           on. While host voice is enabled, re-relay every
           4 minutes; assignment_update extends expiry and
           re-creates via assign_facilitator if already gone. */
        if (s.role === "host" && s.voice && ui.voiceHost &&
            Date.now() - (ui._voiceRelayAt || 0) > 240000) {
            ui._voiceRelayAt = Date.now();
            relayVoiceConsent(s);
        }
        /* Topic propagation (23:52): focus/agenda moves
           render but never relayed, so the worker kept
           prompting the old (or no) topic until the
           4-minute heartbeat. Relay on bound-topic change
           from the render path every focus move takes. */
        if (s.role === "host" && s.voice && ui.voiceHost) {
            var topicCtx = roomTopicContext(s);
            var topicKey = topicCtx ? topicCtx.text : "";
            if (ui._topicRelayedKey !== topicKey) {
                ui._topicRelayedKey = topicKey;
                relayVoiceConsent(s);
            }
        }
        if (!ui._byokRelayTimer &&
            typeof setInterval === "function") {
            /* BYOK brain round-trip: host must fetch generation
               requests and return results promptly, not on the
               4-minute heartbeat. */
            var byokTick = function () {
                if (ui._byokRelayLastOkAt &&
                        Date.now() - ui._byokRelayLastOkAt > 10000 &&
                        !ui._byokRelayStale) {
                    ui._byokRelayStale = true;
                    if (typeof renderLive === "function")
                        renderLive(true);
                }
                /* Pickup cadence 100ms via read-only typed_answers_fetch
                   when idle (2026-12-23 latency audit): calling full
                   assignment_update every 200ms wrote SQLite 5x/sec and
                   forced bot assignment_poll to re-process unchanged rows
                   5x/sec. Full assignment_update still runs immediately
                   whenever asks/partials/results are queued, state changes,
                   or >30s since the last full sync. */
                if (Date.now() - (ui._byokRelayTickAt || 0) < 100)
                    return;
                ui._byokRelayTickAt = Date.now();
                var cur = ui.session;
                /* Pickup is NOT gated on this tab's local
                   model choice (live 2026-12-23 15:04:
                   ack_age -1, heartbeats 0, repost also
                   unacked): the durable brain can be BYOK
                   while this tab's stored choice is empty
                   or Default, and then no tick ever fetched
                   the byok_llm_request. The request carries
                   provider/model; handleByokRequest needs
                   no local choice. Relay whenever host
                   voice is on. */
                if (cur && cur.role === "host" && cur.voice &&
                    ui.voiceHost) {
                    var needsFull = !ui._lastFullRelayAt ||
                        (Date.now() - ui._lastFullRelayAt > 30000) ||
                        voicePlanFor(cur).some(function (b) {
                            return typedAsksForScope(cur, b.scope).length > 0;
                        });
                    if (needsFull) relayVoiceConsent(cur);
                    else fetchByokTypedAnswers(cur);
                }
            };
            /* Background-tab throttling stretches setInterval
               to ~1/min, starving BYOK pickup (host timeout
               2026-12-22 23:28). A worker timer is not
               throttled the same way; interval is fallback. */
            try {
                var wk = new Worker(URL.createObjectURL(
                    new Blob(["setInterval(function(){" +
                        "postMessage(1)},100)"],
                        { type: "text/javascript" })));
                wk.onmessage = byokTick;
                wk.onerror = function () {
                    ui._byokRelayTimer =
                        setInterval(byokTick, 100);
                };
                ui._byokRelayTimer = wk;
            } catch (e) {
                ui._byokRelayTimer = setInterval(byokTick, 100);
            }

        }
        if (!ui._voiceRelayTimer &&
            typeof setInterval === "function") {
            ui._voiceRelayTimer = setInterval(function () {
                var cur = ui.session;
                if (cur && cur.role === "host" && cur.voice &&
                    ui.voiceHost) {
                    ui._voiceRelayAt = Date.now();
                    relayVoiceConsent(cur);
                }
            }, 240000);
        }
        if (!ui._byokFocusHook && typeof window !== "undefined" &&
            window.addEventListener) {
            /* byok_host_timeout root: a backgrounded host tab
               throttles the 600ms relay timer to ~1/min, so a
               generation request can sit unpicked until the
               worker's 60s timeout. Relay immediately when the
               tab regains focus/visibility. */
            ui._byokFocusHook = true;
            var byokRelayNow = function () {
                var cur = ui.session;
                if (cur && cur.role === "host" && cur.voice &&
                    ui.voiceHost)
                    relayVoiceConsent(cur);
            };
            window.addEventListener("focus", byokRelayNow);
            window.addEventListener("pageshow", byokRelayNow);
            window.addEventListener("online", byokRelayNow);
            window.addEventListener("storage", function (e) {
                if (!e || e.key === "sxByokRelayWake")
                    byokRelayNow();
            });
            try {
                if (typeof BroadcastChannel === "function") {
                    ui._byokWakeChannel =
                        new BroadcastChannel("sx-byok-relay");
                    ui._byokWakeChannel.onmessage = byokRelayNow;
                }
            } catch (e) { /* wake channel optional */ }
            if (typeof document !== "undefined" &&
                    document.addEventListener)
                document.addEventListener("visibilitychange",
                    function () {
                        if (!document.hidden) byokRelayNow();
                    });
        }
        if (!ui._voiceOnlineHook && typeof window !== "undefined" &&
            window.addEventListener) {
            ui._voiceOnlineHook = true;
            window.addEventListener("online", function () {
                ui._voiceAutoJoinAt = 0;
                ui._voiceAutoEnableAt = 0;
                restoreMcpBinding();
                relayVoiceConsent(ui.session);
                maybeAutoVoice();
            });
        }
        if (s.role === "host" && !s.voice &&
            !localVoiceSelected() &&
            ui._voiceOptOutRoom !== s.code &&
            ((discordVoiceSelected() && discordVoiceAllowed(s)) ||
             rememberedVoiceHostKey()) &&
            Date.now() - (ui._voiceAutoEnableAt || 0) > 30000) {
            /* Guard is a throttle, not a one-shot: a failed
               auto-enable (refresh during relay trouble) must
               retry, or voice/facilitator never come back. */
            ui._voiceAutoEnableRoom = s.code;
            ui._voiceAutoEnableAt = Date.now();
            enableVoice(ui.root);
            return;
        }
        /* Descriptor survived restore but the in-memory host
           secret did not: re-register once from the remembered
           key (or Discord-only registration) so leave/refresh/
           re-enable is seamless. Guarded per session so a failure
           cannot loop; the manual Re-enable / regenerate controls
           stay visible. */
        var lostV = normalizeVoiceDescriptor(s.voice);
        if (voiceHostSessionLost(s, lostV) &&
            !localVoiceSelected() &&
            ui._voiceOptOutRoom !== s.code &&
            ((discordVoiceSelected() && discordVoiceAllowed(s)) ||
             rememberedVoiceHostKey())) {
            var reKey = s.code + ":" + lostV.sessionId;
            if (Date.now() - (ui._voiceAutoEnableAt || 0) > 30000) {
                ui._voiceReRegisterKey = reKey;
                ui._voiceAutoEnableAt = Date.now();
                enableVoice(ui.root);
                return;
            }
        }
        /* Facilitator bridge survives refresh: if it was on for
           this room on this device, restart it once voice is
           back (agent capability or own joined room present). */
        if (livekitVoiceSelected() &&
            s.role === "host" && s.voice &&
            !facilitatorBridgeState().on &&
            facilitatorBridgeWanted(s.code) &&
            Date.now() - (ui._bridgeAutoAt || 0) > 30000) {
            var bScope = voiceScopeFor(s);
            var bCap = ui.voiceAgentCaps &&
                ui.voiceAgentCaps[bScope];
            var bOwn = ui.voiceRoom &&
                ui.voiceRoom.scope === bScope;
            if (bCap || bOwn) {
                ui._bridgeAutoAt = Date.now();
                toggleFacilitatorBridge();
            }
        }
        /* Only LiveKit auto-joins a LiveKit room (Jason 2026-12-23:
           checking only discordVoiceSelected() let Local only fall
           through to toggleVoice() -> setVoiceButtonError -> renderLive
           -> maybeAutoVoice -> stopLiveKitMedia clearing the join key ->
           RangeError stack overflow before Stager could rerender,
           making Discord -> Local only take two clicks). */
        if (!livekitVoiceSelected()) return;
        var scope = voiceChannelScope(s);
        if (!scope || (s.role !== "host" && !s.admitted)) return;
        var key = s.code + ":" + s.voice.sessionId + ":" + scope;
        if (ui._voiceManualLeave === key) return;
        if (ui.voiceRoom && ui.voiceRoom.scope === scope) return;
        if (ui._voiceAutoJoinKey === key &&
            Date.now() - (ui._voiceAutoJoinAt || 0) < 15000) return;
        ui._voiceAutoJoinKey = key;
        ui._voiceAutoJoinAt = Date.now();
        toggleVoice();
    }
    function disableVoice() {
        var s = ui.session;
        if (!s || s.role !== "host") return Promise.resolve(null);
        ui._voiceOptOutRoom = s.code;
        leaveVoiceRoom();
        s.voice = null; ui.voiceHost = null;
        try { sxLocalStore().remove(VOICE_HOST_KEY); } catch (e) { /* store unavailable: voice already off in-memory */ }
        if (s.info) s.info.voice = { enabled: false };
        status("LiveKit voice off for this room. Enable LiveKit voice in Stager \u2192 Voice setup to turn it back on.");
        renderLive(true);
        return s.info ? s.post("info", s.info).catch(function () { return null; })
            : Promise.resolve(null);
    }
    function validVoicePass(cap, sessionId, scope) {
        return !!(cap && cap.sessionId === sessionId && cap.scope === scope &&
            typeof cap.capability === "string" && cap.capability &&
            Number.isFinite(cap.expiresAt) && cap.expiresAt * 1000 > Date.now() + 1000);
    }
    function voiceEligible(s, id, scope) {
        return !!scope && voicePlanFor(s).some(function (batch) {
            return batch.scope === scope && batch.seats.some(function (seat) {
                return seat.kind === "person" && seat.id === id;
            });
        });
    }
    async function postVoice(s, id, body) {
        var peer = directPeer(s, id);
        var key = await pairwiseKey(s.pair.privateKey, peer);
        if (ui.session !== s || !s.voice || s.voice.sessionId !== body.sessionId ||
            publicId(peer) !== publicId(directPeer(s, id)) ||
            (s.role === "host" ? !voiceEligible(s, id, body.scope) :
                !s.admitted || s.hostId !== id || voiceScopeFor(s) !== body.scope)) throw Error("Voice seat changed");
        return s.post("voice", body, id, key);
    }
    function voiceAfterAdmission(s, id) {
        if (s !== ui.session || !s.voice || !s.voice.enabled || !id) return;
        var batch = voicePlanFor(s).find(b => b.seats.some(x => x.kind === "person" && x.id === id));
        if (!batch) return;
        var recent = s.voiceIssues || (s.voiceIssues = new Map());
        var last = recent.get(id);
        var tag = JSON.stringify([s.voice.sessionId, batch.scope, s.breakout && s.breakout.seq]);
        if (last && last.tag === tag && (last.busy || Date.now() - last.time < 1000)) return last.promise;
        var record = { tag: tag, time: Date.now(), busy: true };
        recent.set(id, record);
        record.promise = distributeVoiceCapabilities(id).finally(function () { record.busy = false; });
        return record.promise;
    }
    function voiceConsentVanillaOk(s) {
        var skin = syncSkinOf(s);
        return /^[a-z0-9][a-z0-9_-]{0,63}$/.test(skin) &&
            !/(^|[-_])(sex|kink|fetish|erotic|adult|nsfw|porn)/.test(skin) &&
            skin !== "sexcapades" && skin !== "sex";
    }
    function voiceConsentSeatVeiled(s, id) {
        var m = s && s.members && s.members[id];
        if (!m || m.veil) return true;
        var share = normalizeShareConsent(m.share, s.info);
        return !!share.veiled;
    }
    function voiceConsentRecord(s, id) {
        // Jason, 2026-12-21: facilitator hearing is inherent to
        // group voice, not a per-seat option — speaking to the
        // group means the facilitator hears, or it talks over
        // people. No toggle. Veiled seats are heard anonymously
        // (plan name is "a participant"). A private word goes
        // through side conversation, not whole-room voice.
        // Vanilla-law gate remains for LiveKit; on Discord, adult
        // maps are server-and-bot locked to 18+ (nsfw) channels.
        return !!(s && s.members && s.members[id] &&
            (voiceConsentVanillaOk(s) ||
                (discordVoiceSelected() && isAdultMapSkin(s))));
    }
    function voiceConsentSeats(s, batch) {
        return batch.seats.filter(x => x.kind === "person")
            .map(x => ({ id: x.id, name: x.name,
                veiled: voiceConsentSeatVeiled(s, x.id),
                consentGranted: voiceConsentRecord(s, x.id) }));
    }
    /* Typed Steward asks (2026-12-21): stable ask ids ride
       the assignment feed (start/update/duplicate-poll all
       dedupe worker-side by id). Steward-alone answers come
       back relayed:false through the sealed return channel
       and route pairwise to the asker only — never rendered,
       logged, echoed, or broadcast on the host. Group answers
       are spoken by the worker; their text echoes in chat
       and the transcript feed. */
    /* Current-topic steering for the voice worker (Jason
       2026-12-22: facilitator riffed on 'what', never the
       topic; 23:52 build 2349: facilitator said no topic
       set yet in a room with a bound agenda). Bound topic
       is focus, else the current agenda step, else the
       first agenda topic — across every shape the agenda
       actually arrives in (steps carrying topicIds/topics,
       flat topicIds, topics records, questions), not only
       normalized agenda.topicIds: a steps-only or
       topics-only agenda with focus null used to resolve
       to no topic at all, so nothing ever relayed.
       Carries label, question, poles so replies discuss
       the actual map topic. */
    function topicIdOf(v) {
        if (!v) return null;
        if (typeof v === "string") return v || null;
        return v.topicId || v.topic_id || v.id || null;
    }
    function agendaOrderedTopicIds(s) {
        var out = [], seen = {};
        function add(v) {
            var id = topicIdOf(v);
            if (id && !seen[id]) { seen[id] = true;
                out.push(id); }
        }
        var agenda = (s && s.agenda) || {};
        (agenda.steps || []).forEach(function (st) {
            ((st && (st.topicIds || st.topics)) || [])
                .forEach(add);
        });
        (agenda.topicIds || []).forEach(add);
        (agenda.topics || []).forEach(add);
        ((s && s.questions) || []).forEach(add);
        return out;
    }
    function boundTopicId(s) {
        if (!s) return null;
        var focusId = topicIdOf(s.focus);
        if (focusId) return focusId;
        var agenda = s.agenda || {};
        var steps = agenda.steps || [];
        var stepIdx = Number.isInteger(agenda.currentStepIndex)
            ? agenda.currentStepIndex
            : Number.isInteger(agenda.stepIndex)
            ? agenda.stepIndex : -1;
        if (stepIdx >= 0 && steps[stepIdx]) {
            var inStep = ((steps[stepIdx].topicIds ||
                steps[stepIdx].topics) || [])
                .map(topicIdOf).filter(Boolean)[0];
            if (inStep) return inStep;
        }
        /* s.step is the current question index once focus
           has landed; before any focus it still names where
           the room sits in the agenda order. */
        var ordered = agendaOrderedTopicIds(s);
        if (Number.isInteger(s.step) && s.step >= 0 &&
                ordered[s.step]) return ordered[s.step];
        return ordered[0] || null;
    }
    function boundTopicLabel(s, tid) {
        var agenda = (s && s.agenda) || {};
        var rec = (agenda.topics || []).filter(function (t) {
            return topicIdOf(t) === tid; })[0] ||
            ((s && s.questions) || []).filter(function (q) {
                return topicIdOf(q) === tid; })[0];
        var label = rec && (rec.label || rec.name);
        if (label && label !== tid) return label;
        label = topicLabel(tid);
        return label && label !== tid ? label : null;
    }
    function roomTopicContext(s) {
        if (!s) return null;
        var tid = boundTopicId(s);
        if (!tid) return null;
        /* Name only, never the identifier: the worker
           speaks what it is given (Jason 2026-12-22).
           Agenda/question label first: a bound topic absent
           from this device's catalog used to lose its name
           and relay as "the current map topic". */
        var label = boundTopicLabel(s, tid);
        var parts = ["Topic: " +
            (label && label !== tid ? label
                : "the current map topic") + "."];
        try {
            var info = window.SX &&
                typeof window.SX.sxCanonicalTopicInfo ===
                    "function"
                ? window.SX.sxCanonicalTopicInfo(tid) : null;
            var q = info && (info.question ||
                (info.topic && info.topic.question));
            if (q) parts.push("Question: " +
                String(q).slice(0, 200));
            var poles = info && info.topic &&
                Array.isArray(info.topic.poles) &&
                info.topic.poles.length
                ? info.topic.poles
                : (info && info.poles) || [];
            var labels = poles.map(function (pp) {
                return pp && (pp.label || pp.key); })
                .filter(Boolean);
            if (!labels.length && info && info.topic &&
                    (info.topic.give_label ||
                        info.topic.receive_label))
                labels = [info.topic.give_label,
                    info.topic.receive_label].filter(Boolean);
            if (labels.length) parts.push("Poles: " +
                labels.join(" / ") + ".");
        } catch (e) { /* label alone still steers */ }
        var next = agendaOrderedTopicIds(s)
            .filter(function (id) { return id !== tid; })
            .slice(0, 3)
            .map(function (id) {
                return boundTopicLabel(s, id); })
            .filter(Boolean);
        if (next.length) parts.push("Coming up: " +
            next.join(", ") + ".");
        return { topicId: tid,
            text: parts.join(" ").slice(0, 640) };
    }
    /* Steward brain selector (Jason 2026-12-22): room
       setup, host only. Choice stored on host device,
       relayed like topic_context; worker applies per
       session. BYOK custom id rides worker-env endpoint/
       key — browser broker keys never travel. */
    var STEWARD_MODELS = [
        ["", "Default (worker setting)"],
        ["openai/gpt-4.1-mini", "GPT-4.1 mini — cheap, fast"],
        ["openai/gpt-5-mini", "GPT-5 mini — smarter"],
        ["openai/gpt-4.1", "GPT-4.1 — full"],
        ["openai/gpt-5", "GPT-5 — flagship, slower/pricier"],
        ["__custom__", "BYOK — ai-keys broker keys…"]];
    function stewardModelChoice() {
        /* Jason 2026-12-26: brain out of default path.
           Always "" (no brain) regardless of any stored
           pick; stored pick + generation code dormant. */
        return "";
    }
    function setStewardModelChoice(m) {
        var s = String(m || "").trim().slice(0, 120);
        if (!/^[A-Za-z0-9][A-Za-z0-9._:\/-]*$/.test(s)) s = "";
        try { sxLocalStore().set("sxStewardModel", s);
            /* Remember provider+model on this device
               separately (Jason 2026-12-22), so switching
               brain away and back restores the BYOK pick. */
            if (/^byok:[a-z]+:.+$/.test(s))
                sxLocalStore().set("sxStewardByok", s); }
        catch (e) { /* session still relays below */ }
        var sess = ui.session;
        if (sess) { sess._stewardModelSent = {};
            if (sess.role === "host") relayVoiceConsent(sess); }
        return s;
    }
    /* BYOK brain (Jason 2026-12-22): provider + model variant
       chosen here; generation runs in this browser through the
       ai-keys broker with its stored keys — keys never leave
       the broker origin. Worker sends byok_llm_request, host
       answers byok_llm_result with the generated text. */
    function parseStewardByok(m) {
        var x = /^byok:([a-z]+):(.+)$/.exec(String(m || ""));
        return x ? { provider: x[1], model: x[2] } : null;
    }
    function stewardByokChoice(provider, model) {
        return "byok:" + provider + ":" + model;
    }
    function rememberedStewardByok() {
        try { return parseStewardByok(
            sxLocalStore().get("sxStewardByok")); }
        catch (e) { return null; }
    }
    var byokHandled = {};
    var byokTurns = {}; /* turn_key -> {id, at} idempotency */
    var byokAbort = null; /* in-flight host generation */
    function handleByokRequest(ans, scope) {
        if (byokHandled[ans.id]) return;
        byokHandled[ans.id] = true;
        var req = null;
        try { req = JSON.parse(ans.answerText); } catch (e) { /* malformed BYOK request: req stays null, error result below */ }
        var core = window.SX && window.SX.sxAiByokCore;
        var doneCalled = false;
        var heartbeatTimer = null;
        var genTimer = null;
        var genTimedOut = false;
        var done = function (text) {
            if (doneCalled) return;
            doneCalled = true;
            if (heartbeatTimer) clearInterval(heartbeatTimer);
            if (genTimer) clearTimeout(genTimer);
            queueTypedAsk({ id: ans.id,
                audience: "byok_llm_result", scope: scope,
                text: String(text || "byok_error:byok_empty")
                    .slice(0, 3900) });
            relayVoiceConsent(ui.session);
        };
        if (!req || !core || !core.sxBrokerGenerate)
            return done("byok_error:byok_broker_unavailable");
        /* Turn idempotency (live 2026-12-23: 21.8s +
           repetition): a watchdog repost of the SAME turn
           must not abort the running generation and start
           a second one. Same turn_key within 90s = ignore;
           the first generation's partials/result stand. */
        if (req.turn_key) {
            var seenTurn = byokTurns[req.turn_key];
            if (seenTurn && seenTurn.id !== ans.id &&
                    Date.now() - seenTurn.at < 90000)
                return;
            byokTurns[req.turn_key] =
                { id: ans.id, at: Date.now() };
        }
        /* One labelled user message, not synthetic model
           turns: Gemini multi-turn thinking can require
           thought signatures we do not have for room
           transcript lines, and a facilitator-first history
           is not a valid Gemini opening turn. */
        var lines = (req.transcript || []).map(function (t) {
            return t.who + ": " + t.text; });
        lines.push((req.speaker || "participant") + ": " +
            req.text);
        var msgs = [{ role: "user",
            content: lines.join("\n") }];
        /* Jason 2026-12-22: Gemini key "not serving". This path
           skipped the legacy-key migration Scribe/Setter run,
           dropped the system prompt for Gemini (broker needs
           useGeminiSystemInstruction), and capped output at
           160 tokens — Gemini thinking models spend that
           thinking and return empty, mislabelled no-key.
           Interrupt lag >10s (same day): voice turns request
           the lowest thinking level the exact model supports
           (Gemini 3.7/3.8: low, not minimal — minimal is a
           400 there), each completed
           sentence streams to the worker as byok_llm_partial so
           first audio plays while the rest generates, and a new
           request aborts the superseded generation instead of
           letting it finish ahead of the interrupting reply. */
        if (byokAbort) { try { byokAbort.abort(); } catch (e) { /* abort best-effort */ } }
        var ctl = (typeof AbortController !== "undefined")
            ? new AbortController() : null;
        byokAbort = ctl;
        var partialN = 0;
        var hostPickupAt = Date.now();
        var relayPickupMs = req.posted_at
            ? Math.max(0, hostPickupAt - req.posted_at)
            : undefined;
        var llmFirstAt = null;
        var emitPartial = function (part) {
            partialN += 1;
            queueTypedAsk({ id: ans.id + "-p" + partialN,
                audience: "byok_llm_partial", scope: scope,
                text: JSON.stringify({ "for": ans.id,
                    text: part.slice(0, 500),
                    relay_pickup_ms: relayPickupMs,
                    llm_first_ms: llmFirstAt
                        ? llmFirstAt - hostPickupAt
                        : undefined }) });
        };
        var cutter = createByokPartialCutter(emitPartial);
        var accumulated = "";
        var onChunk = function (delta) {
            if (!llmFirstAt && String(delta || "").trim())
                llmFirstAt = Date.now();
            accumulated += String(delta || "");
            cutter.push(delta);
        };
        /* Pickup ack: proves generation started, so the
           worker watchdog never reposts a running turn.
           Carries provider/model/thinking exactly as this
           generation will run them (req.provider/req.model
           verbatim — no silent model swap; thinking label
           from core.geminiThinkingConfig, e.g. low /
           minimal / budget0, non-Gemini "n/a") so
           byok_host_ack + turn_timing name what generated. */
        var ackModel = req.provider === "gemini" &&
            (!req.model || req.model === "gemini-2.0-flash" ||
                req.model === "gemini-flash-latest")
            ? "gemini-helium" : req.model;
        var thinkingCfg = req.provider === "gemini" &&
            core.geminiThinkingConfig
            ? core.geminiThinkingConfig(ackModel) : null;
        var thinkingLabel = req.provider !== "gemini"
            ? "n/a"
            : thinkingCfg && thinkingCfg.thinkingLevel
            ? thinkingCfg.thinkingLevel
            : thinkingCfg &&
                thinkingCfg.thinkingBudget !== undefined
            ? "budget" + thinkingCfg.thinkingBudget
            : "unknown";
        queueTypedAsk({ id: ans.id + "-ack",
            audience: "byok_llm_partial", scope: scope,
            text: JSON.stringify({ "for": ans.id, ack: true,
                text: "",
                provider: req.provider, model: ackModel,
                thinking: thinkingLabel,
                relay_pickup_ms: relayPickupMs }) });
        /* Heartbeat while generating (live 2026-12-23
           14:39: heard, reply timed out before it
           finished): ack alone left the worker watchdog
           guessing whether generation still ran — key
           migration / broker status can precede the
           model call by seconds. A meta partial every
           3s proves activity; the watchdog deadline
           runs from last activity, never ack alone. */
        var heartbeatN = 0;
        heartbeatTimer = /* raw timer: BYOK generation heartbeat must survive pagehide & uses .unref() */ setInterval(function () {
            if (doneCalled) return;
            heartbeatN += 1;
            queueTypedAsk({ id: ans.id + "-hb" + heartbeatN,
                audience: "byok_llm_partial", scope: scope,
                text: JSON.stringify({ "for": ans.id,
                    heartbeat: true, text: "" }) });
        }, 3000);
        if (heartbeatTimer && heartbeatTimer.unref)
            heartbeatTimer.unref();
        var gen = function () {
            return core.sxBrokerGenerate({
                provider: req.provider, model: req.model,
                systemPrompt: req.system || "",
                useGeminiSystemInstruction: true,
                messages: msgs, temperature: 0.4,
                thinkingBudget: 0,
                signal: ctl ? ctl.signal : undefined,
                onChunk: onChunk,
                /* Low thinking still spends output tokens,
                   but the old Math.max(256, ...) floor made
                   every voice reply a 256-320 token
                   generation (live 21.8s). 160 covers
                   thinking-low + a forty-word reply. */
                maxTokens: Math.max(192,
                    Math.min(req.maxTokens || 128, 256)) });
        };
        /* Bounded generation: voice replies cap at 11s.
           Text already streamed stands (done with the
           accumulated reply, remainder strip dedupes);
           nothing landed = plain byok_error, never a
           20s+ silent generation. */
        /* Cutoff guard (live 2026-12-23): token-limit and
           11s-abort replies arrived truncated mid-sentence
           and spoke/posted that way. Keep complete
           sentences only; no complete sentence = plain
           named degrade, never a fragment. */
        var trimIncompleteTail = function (text) {
            var t = String(text || "").trim();
            if (/[.!?]["'\u201d\u2019)]?$/.test(t)) return t;
            var m = t.match(
                /^[\s\S]*[.!?]["'\u201d\u2019)]?(?=\s|$)/);
            return m ? m[0].trim() : "";
        };
        var armGenTimer = function () {
          genTimer = /* raw timer: BYOK generation timeout must survive pagehide & uses .unref() */ setTimeout(function () {
            genTimedOut = true;
            if (ctl) { try { ctl.abort(); } catch (e) { /* abort best-effort */ } }
            cutter.dispose();
            var kept = trimIncompleteTail(accumulated);
            if (kept.length >= 12) {
                noteProviderDegrade("Steward brain reply " +
                    "was cut off at the generation time " +
                    "limit; the complete part stands. " +
                    "This is not a microphone problem.");
                done(kept);
            } else
                done("byok_error:byok_generate_timeout");
          }, 11000);
          if (genTimer && genTimer.unref) genTimer.unref();
        };
        /* 11s cap starts when generation starts, not
           while key migration / broker status run —
           starting it early aborted slow-start
           generations before the model was called and
           the AbortError was swallowed, leaving the
           acked turn to the watchdog failure line. */
        (core.sxMigrateLocalKeysToBroker
            ? core.sxMigrateLocalKeysToBroker()
            : Promise.resolve()).then(function () {
            armGenTimer();
            return gen();
        }).then(function (r) {
            clearTimeout(genTimer);
            if (!r) {
                noteProviderDegrade("Steward brain failed: no " +
                    req.provider + " key in the ai-keys broker. " +
                    "This is not a microphone problem.");
                return done("byok_error:no_" + req.provider +
                    "_key_in_broker");
            }
            if (r.hitTokenLimit) {
                var keptReply = trimIncompleteTail(
                    r.totalText);
                noteProviderDegrade("Steward brain reply " +
                    "hit its token limit and was cut off; " +
                    (keptReply
                        ? "the complete part stands. "
                        : "") +
                    "This is not a microphone problem.");
                if (!keptReply)
                    return done(
                        "byok_error:byok_token_limit");
                return done(keptReply);
            }
            if (!r.totalText) {
                noteProviderDegrade("Steward brain failed: " +
                    req.provider + " returned an empty reply. " +
                    "This is not a microphone problem.");
                return done("byok_error:byok_empty_reply");
            }
            noteProviderDegrade(null);
            done(r.totalText);
        }).catch(function (e) {
            clearTimeout(genTimer);
            cutter.dispose();
            if (e && e.name === "AbortError") {
                /* Superseded by a newer request: silent.
                   Our own cap / any other abort: plain
                   result, never a silent acked turn. */
                if (!genTimedOut && byokAbort !== ctl)
                    return;
                var keptAbort = trimIncompleteTail(
                    accumulated);
                return done(keptAbort.length >= 12
                    ? keptAbort
                    : "byok_error:byok_generate_timeout");
            }
            noteProviderDegrade("Steward brain failed: " +
                req.provider + " request was rejected (" +
                String((e && e.message) || "generate failed")
                    .slice(0, 120) +
                "). This is not a microphone problem.");
            done("byok_error:" + String(
                (e && e.message) || "byok_generate_failed")
                .replace(/[^A-Za-z0-9 _.:-]/g, "")
                .slice(0, 80)); });
    }
    function queueTypedAsk(ask) {
        var s = ui.session;
        if (!s || !ask || !ask.id || !ask.text) return false;
        /* Local only: no worker exists to answer a typed
           ask; queueing one only manufactures a timeout. */
        if (localVoiceSelected()) return false;
        s._typedAskQueue = s._typedAskQueue || [];
        if (s._typedAskQueue.some(function (a) {
                return a.id === ask.id;
            })) return false;
        s._typedAskQueue.push({
            id: String(ask.id).slice(0, 80),
            seat_id: ask.seat_id || ask.senderId || s.me,
            audience: ask.audience === "steward_only"
                ? "steward_only"
                : ask.audience === "start_cue"
                ? "start_cue"
                : ask.audience === "steward_model"
                ? "steward_model"
                : ask.audience === "byok_llm_result"
                ? "byok_llm_result"
                : ask.audience === "byok_llm_partial"
                ? "byok_llm_partial" : "group",
            steward_model: ask.steward_model !== undefined
                ? ask.steward_model : stewardModelChoice(),
            anonymous: !!ask.anonymous,
            topic_id: ask.topic_id || ask.topicId ||
                (roomTopicContext(s) || {}).topicId || null,
            topic_context: ask.topic_context ||
                (roomTopicContext(s) || {}).text || "",
            scope: ask.scope || voiceScopeFor(s) || "whole",
            text: String(ask.text).slice(0,
                ask.audience === "byok_llm_result" ? 3900 : 1000)
        });
        if (s.role === "host" &&
                /\b(widget|surface|show|open|bring up)\b[^.?!]{0,40}\b(topic|widget)\b|\btopic widget\b/i
                    .test(String(ask.text || "")))
            surfaceTopicWidget();
        if (s.role === "host") {
            relayVoiceConsent(s);
            /* Answer fetch follow-ups: the worker answers on
               its next poll; re-relay shortly to collect the
               sealed return instead of waiting for heartbeat. */
            /* BYOK partials/results relay immediately above and
               the 300ms pickup tick covers collection; the
               follow-up ladder per partial stacked relay
               storms behind the single-flight relay. */
            if (/^byok_llm_/.test(ask.audience || "")) return true;
            [4000, 12000, 25000, 40000].forEach(function (ms) {
                var timer = sxTimers().setTimeout(function () {
                    if (ui.session === s) relayVoiceConsent(s);
                }, ms);
                if (timer && typeof timer.unref === "function") {
                    timer.unref();
                }
            });
        }
        return true;
    }
    /* Room auto-start (Jason, 2026-12-22): facilitator voice
       connected, or agenda playback started, is the cue for
       the Steward (actor) to begin speaking for the director
       instead of waiting in silence. One cue per scope per
       90s so bridge + playback together open once. The cue
       rides the typed-ask channel marked start_cue: not
       participant words, never relayed as such. */
    /* Surface the topic widget (Jason 2026-12-22: asked
       twice, never surfaced): focus the current/first
       agenda topic so every phone shows its widget, and
       open the widget disclosure on this device. */
    function surfaceTopicWidget() {
        var s = ui.session;
        if (!s || s.role !== "host") return false;
        try { sxLocalStore().set(
            "sxWidgetDisclosureOpen", "1"); }
        catch (e) { /* default open stands */ }
        var ctx = roomTopicContext(s);
        if (ctx && (!s.focus ||
                s.focus.topicId !== ctx.topicId))
            focusTopic(ctx.topicId, { source: "host" });
        else renderLive(true);
        return !!ctx;
    }
    function cueRoomStart(source) {
        var s = ui.session;
        if (!s || s.role !== "host" || !s.voice ||
                !s.voice.enabled) return false;
        surfaceTopicWidget();
        var scope = voiceScopeFor(s) || "whole";
        var now = Date.now();
        s._roomStartCueAt = s._roomStartCueAt || {};
        if (now - (s._roomStartCueAt[scope] || 0) < 90000)
            return false;
        s._roomStartCueAt[scope] = now;
        var ctx = roomTopicContext(s);
        var text = "Begin now (" + source + "). " +
            (ctx ? ctx.text + " " : "") +
            "Open by discussing the topic itself: what is " +
            "interesting or contested about it, the main " +
            "poles and reasons, and one substantive question " +
            "for the room. Welcome is one clause only — no " +
            "generic moderation. Do not wait to be spoken to.";
        return queueTypedAsk({
            id: "startcue-" + scope + "-" + now,
            audience: "start_cue", scope: scope,
            topic_id: ctx ? ctx.topicId : null,
            topic_context: ctx ? ctx.text : "",
            text: text });
    }
    function typedAsksForScope(s, scope) {
        var asks = (s._typedAskQueue || []).filter(
            function (a) {
                return !a.scope || a.scope === scope;
            }).map(function (a) {
                return { id: a.id, seat_id: a.seat_id,
                    audience: a.audience,
                    anonymous: a.anonymous,
                    /* Sender name for Discord chat sync
                       attribution; null when unknown/Veiled
                       (queue sites decide). Bot never syncs
                       anonymous lines regardless. */
                    name: a.name || null,
                    topic_id: a.topic_id,
                    topic_context: a.topic_context || "",
                    steward_model: a.steward_model !== undefined
                        ? a.steward_model
                        : stewardModelChoice(),
                    text: a.text };
            });
        /* Focus/agenda moved since last relay: silent context
           update so voice turns re-anchor on the new topic
           without waiting for a typed ask. Cleared only when
           the relay confirms (clearSentTypedAsks). Re-sent
           every 20s even when unchanged (23:52): the ask is
           acked+cleared worker-side and Discord voice turns
           carry no topic, so once-ever + sent-cache left a
           rebuilt/reclaimed bot topicless indefinitely; the
           cadence re-anchors it with no host action. The
           durable top-level fields (brainRelayFields) cover
           claim/update; this covers workers that only read
           typed asks. */
        var ctx = roomTopicContext(s);
        s._topicCtxSent = s._topicCtxSent || {};
        s._topicCtxSentAt = s._topicCtxSentAt || {};
        if (ctx && (s._topicCtxSent[scope] !== ctx.text ||
                Date.now() -
                    (s._topicCtxSentAt[scope] || 0) > 20000)) {
            s._topicCtxPending = s._topicCtxPending || {};
            if (!s._topicCtxPending[scope] ||
                    s._topicCtxPending[scope].topic_context !==
                        ctx.text)
                s._topicCtxPending[scope] = {
                    id: "topicctx-" + scope + "-" +
                        ctx.topicId + "-" + Date.now() +
                        "-" + (++s._topicCtxSeq || (s._topicCtxSeq = 1)),
                    seat_id: s.me, audience: "topic_context",
                    anonymous: false, topic_id: ctx.topicId,
                    topic_context: ctx.text,
                    text: ctx.text };
            asks.push(s._topicCtxPending[scope]);
        }
        var model = stewardModelChoice();
        s._stewardModelSent = s._stewardModelSent || {};
        if (s.role === "host" &&
                s._stewardModelSent[scope] !== model) {
            s._stewardModelPending =
                s._stewardModelPending || {};
            if (!s._stewardModelPending[scope] ||
                    s._stewardModelPending[scope]
                        .steward_model !== model)
                s._stewardModelPending[scope] = {
                    id: "stewardmodel-" + scope + "-" +
                        Date.now(),
                    seat_id: s.me,
                    audience: "steward_model",
                    anonymous: false, topic_id: null,
                    topic_context: "",
                    steward_model: model,
                    text: "steward_model:" +
                        (model || "default") };
            asks.push(s._stewardModelPending[scope]);
        }
        if (s.role === "host" &&
                voiceTransport() === "discord") {
            var voices = discordVoiceChoice();
            var vkey = voices.facilitator + "/" +
                voices.steward;
            s._discordVoicesSent =
                s._discordVoicesSent || {};
            if (s._discordVoicesSent[scope] !== vkey) {
                s._discordVoicesPending =
                    s._discordVoicesPending || {};
                if (!s._discordVoicesPending[scope] ||
                        s._discordVoicesPending[scope]
                            ._vkey !== vkey)
                    s._discordVoicesPending[scope] = {
                        id: "voicechoice-" + scope + "-" +
                            Date.now(),
                        seat_id: s.me,
                        audience: "voice_choice",
                        anonymous: false, topic_id: null,
                        topic_context: "",
                        facilitator_voice:
                            voices.facilitator,
                        steward_voice: voices.steward,
                        _vkey: vkey,
                        text: "voice_choice:" + vkey };
                asks.push(s._discordVoicesPending[scope]);
            }
        }
        return asks;
    }
    function clearSentTypedAsks(s, sent) {
        var ids = {};
        (sent || []).forEach(function (a) { ids[a.id] = true; });
        if (s._topicCtxPending) {
            s._topicCtxSent = s._topicCtxSent || {};
            Object.keys(s._topicCtxPending).forEach(
                function (scope) {
                    var pend = s._topicCtxPending[scope];
                    if (pend && ids[pend.id]) {
                        s._topicCtxSent[scope] =
                            pend.topic_context;
                        s._topicCtxSentAt =
                            s._topicCtxSentAt || {};
                        s._topicCtxSentAt[scope] = Date.now();
                        delete s._topicCtxPending[scope];
                    }
                });
        }
        if (s._stewardModelPending) {
            s._stewardModelSent = s._stewardModelSent || {};
            Object.keys(s._stewardModelPending).forEach(
                function (scope) {
                    var pend = s._stewardModelPending[scope];
                    if (pend && ids[pend.id]) {
                        s._stewardModelSent[scope] =
                            pend.steward_model;
                        delete s._stewardModelPending[scope];
                    }
                });
        }
        if (s._discordVoicesPending) {
            s._discordVoicesSent =
                s._discordVoicesSent || {};
            Object.keys(s._discordVoicesPending).forEach(
                function (scope) {
                    var pend = s._discordVoicesPending[scope];
                    if (pend && ids[pend.id]) {
                        s._discordVoicesSent[scope] =
                            pend._vkey;
                        delete s._discordVoicesPending[scope];
                    }
                });
        }
        s._typedAskQueue = (s._typedAskQueue || []).filter(
            function (a) { return !ids[a.id]; });
    }
    /* Parked-prose bridge (Jason, 2026-12-22): the worker
       prompt tells the facilitator to park a tangent by name
       in prose ("parked: X — back after this topic"), but
       the Respond Question queue & parked strip renders
       only flow-ledger entries, so a prose park was
       invisible there. Extract each "parked: X" (up to the
       em/en dash or sentence end) from group facilitator
       words the host processes and file it as a real parked
       flow question, which broadcasts to every phone.
       Deduped by source answer/line id (replays and the
       typed+worker double path cannot duplicate), and
       against an already-visible parked/open entry with
       the same text. Steward-alone words never reach here:
       processTypedAnswers routes them sealed before this. */
    function parkedQuestionsFromFacilitatorText(text) {
        var out = [], seen = {};
        var re = /\bparked\s*:\s*([^—–\n.!?]+)/gi, m;
        while ((m = re.exec(String(text || ""))) !== null) {
            var q = m[1].trim()
                .replace(/^["'“”‘’(\[]+/, "")
                .replace(/["'“”‘’)\],;:]+$/, "").trim();
            if (q.length < 2 || /^x$/i.test(q)) continue;
            var key = q.toLowerCase();
            if (seen[key]) continue;
            seen[key] = true;
            out.push(q.slice(0, 500));
        }
        return out;
    }
    function parkFacilitatorProse(s, sourceId, text) {
        if (!s || s.role !== "host" || !sourceId ||
                typeof queueFlowQuestion !== "function")
            return 0;
        var parked = parkedQuestionsFromFacilitatorText(text);
        if (!parked.length) return 0;
        s._parkedFromFacilitator =
            s._parkedFromFacilitator || {};
        var visible = {};
        ((s.flowQuestions || []).concat(
            s.flowGroupQuestions || [],
            s.myFlowQuestions || [])).forEach(function (q) {
            if (q && q.text && q.status !== "answered")
                visible[String(q.text).trim().toLowerCase()] =
                    true;
        });
        var added = 0;
        parked.forEach(function (q) {
            var key = sourceId + "\n" + q.toLowerCase();
            if (s._parkedFromFacilitator[key] ||
                    visible[q.toLowerCase()]) {
                s._parkedFromFacilitator[key] = true;
                return;
            }
            s._parkedFromFacilitator[key] = true;
            visible[q.toLowerCase()] = true;
            /* queueFlowQuestion pushes myFlowQuestions and,
               on the host, applies + broadcasts the group
               queue synchronously; failures surface via its
               own status line. */
            var p = queueFlowQuestion(q, "group",
                { parked: true });
            if (p && typeof p.catch === "function")
                p.catch(function () { return null; });
            added++;
        });
        return added;
    }
    function processTypedAnswers(answers, scope) {
        var s = ui.session;
        if (!s || !Array.isArray(answers)) return 0;
        var handled = 0;
        var ackIds = [];
        var jobs = [];
        answers.forEach(function (ans) {
            if (!ans || !ans.id || !ans.answerText) return;
            handled++;
            if (ans.audience === "byok_llm_request") {
                handleByokRequest(ans, scope);
                ackIds.push(ans.id);
                return;
            }
            if (ans.audience === "discord_invite") {
                /* Easy Discord join (Jason: button preferred;
                   QR removed 2026-12-22 23:48): bot relays
                   invite/channel link on claim; card renders
                   the Join button only. */
                var inv = null;
                try { inv = JSON.parse(ans.answerText); }
                catch (e) { inv = null; }
                var invUrl = String(inv && inv.url || "");
                if (/^https:\/\/(discord\.com|discord\.gg)\//.test(invUrl)) {
                    ui._discordInvite = { url: invUrl,
                        channel: String(inv.channel || "")
                            .slice(0, 80) };
                    persistDiscordInvite(s && s.code, ui._discordInvite);
                    /* Phones get the same Join button live
                       (Jason 2026-12-26): the invite rides
                       sealed room info, gated in render by
                       voice scope = discord. */
                    if (s.role === "host" && s.info) {
                        s.info.discordInvite =
                            ui._discordInvite;
                        if (s.key && s.code)
                            s.post("info", s.info)
                                .catch(function () {
                                    return null; });
                    }
                    renderLive(true);
                }
                ackIds.push(ans.id);
                return;
            }
            if (ans.audience === "discord_state") {
                /* Bot real state (Jason 2026-12-23 15:13
                   crapshoot): claimed/joining/joined+hearing/
                   join_failed relayed by the bot itself, so
                   the room shows whether she is actually
                   there instead of assuming from selection. */
                var ds = null;
                try { ds = JSON.parse(ans.answerText); }
                catch (e) { ds = null; }
                if (ds && ds.state) {
                    ui._discordState = {
                        state: String(ds.state).slice(0, 40),
                        hearing: ds.hearing === true ? true
                            : ds.hearing === false ? false : null,
                        channel: String(ds.channel || "")
                            .slice(0, 80),
                        error: ds.error
                            ? String(ds.error).slice(0, 180) : null,
                        attempt: Number(ds.attempt) || 0,
                        at: Date.now() };
                    var stateInvUrl = String(ds.invite_url || "");
                    if (/^https:\/\/(discord\.com|discord\.gg)\//.test(stateInvUrl) &&
                            (!ui._discordInvite || ui._discordInvite.url !== stateInvUrl)) {
                        ui._discordInvite = { url: stateInvUrl,
                            channel: String(ds.channel || "").slice(0, 80) };
                        persistDiscordInvite(s && s.code, ui._discordInvite);
                        if (s.role === "host" && s.info) {
                            s.info.discordInvite = ui._discordInvite;
                            if (s.key && s.code)
                                s.post("info", s.info)
                                    .catch(function () { return null; });
                        }
                    }
                    renderLive(true);
                }
                ackIds.push(ans.id);
                return;
            }
            if (ans.audience === "voice_transcript") {
                /* Discord voice transcript (Jason 2026-12-22):
                   the speaker's own words in the app feed,
                   attributed, before the facilitator answer.
                   Host broadcasts it as a room message so
                   guests see it too; voiceTranscript flag stops
                   it re-queueing as a typed ask. */
                var vt = null;
                try { vt = JSON.parse(ans.answerText); }
                catch (e) { vt = null; }
                var vtText = String(vt && vt.text ||
                    ans.answerText || "").slice(0, 1000);
                var vtName = String(vt && vt.name ||
                    "a participant").slice(0, 80);
                /* Bot clock / replay clamp: a future or
                   long-stale stamp made the line jump to
                   the wrong end of the feed (live 15:27).
                   Speech-end stamps are seconds old. */
                var vtNow = Date.now();
                var vtAt = vt && Number(vt.at)
                    ? Math.min(vtNow,
                        Math.max(vtNow - 120000,
                            Number(vt.at)))
                    : vtNow;
                s.roomMessages = s.roomMessages || [];
                if (vtText && !s.roomMessages.some(
                        function (m) {
                            return m.clientId === ans.id;
                        })) {
                    s.roomMessages.push({ clientId: ans.id,
                        name: vtName, text: vtText,
                        voice: true, at: vtAt });
                    if (s.roomMessages.length > 50)
                        s.roomMessages =
                            s.roomMessages.slice(-50);
                    if (s.role === "host" &&
                            typeof s.post === "function")
                        s.post("room-message", { text: vtText,
                            clientId: ans.id, at: vtAt,
                            voiceTranscript: true,
                            voiceName: vtName })
                            .catch(function () { return null; });
                }
                ackIds.push(ans.id);
                return;
            }
            if (ans.audience === "steward_only") {
                if (ans.relayed === true) {
                    /* Refused outright, never routed; ack so
                       the poison row stops replaying. */
                    ackIds.push(ans.id);
                    return;
                }
                /* Sealed to the asker only. No status text,
                   no feed, no chat, no log of the words.
                   Ack only after routing succeeds — unacked
                   answers replay instead of being lost. */
                jobs.push(dispatchPrivateAnswerAsHost({
                    seat_id: ans.seat_id, ask_id: ans.id,
                    text: ans.answerText
                }).then(function (res) {
                    if (res && res.ok) ackIds.push(ans.id);
                }).catch(function () { return null; }));
                return;
            }
            s._typedGroupAnswers = s._typedGroupAnswers || [];
            var typedNew = !s._typedGroupAnswers.some(
                function (a) { return a.id === ans.id; });
            if (typedNew) {
                var typedAt = new Date().toISOString();
                s._typedGroupAnswers.push({ id: ans.id,
                    text: String(ans.answerText).slice(0, 2000),
                    at: typedAt });
                /* Replay guard (live 2026-12-23 loop-back):
                   unacked answers refetch every poll; echo
                   and park only on first sight, never on
                   replay. Ack below still runs. */
                echoFacilitatorWords({ id: ans.id,
                    clientId: "typed-" + ans.id,
                    text: String(ans.answerText)
                        .slice(0, 1200),
                    at: typedAt });
                /* Group words only (steward_only returned
                   sealed above): a prose park becomes a
                   visible parked flow question. */
                parkFacilitatorProse(s, ans.id,
                    ans.answerText);
            }
            ackIds.push(ans.id);
        });
        if (handled) renderLive(true);
        Promise.all(jobs).then(function () {
            var host = ui.voiceHost;
            if (!ackIds.length || !host || !s.voice ||
                    host.sessionId !== s.voice.sessionId) return;
            return voicePost(s, {
                action: "typed_answers_ack",
                session_id: host.sessionId,
                host_secret: host.secret,
                scope: scope || voiceScopeFor(s) || "whole",
                typed_answer_acks: ackIds
            }).catch(function () { return null; });
        }).catch(function () { return null; });
        return handled;
    }
    /* Worker-spoken facilitator lines (2026-12-21): relayed
       via host_comment, surfaced on the host MCP poll as
       facilitator_lines. Echo in chat (broadcast to every
       phone by echoFacilitatorWords) and the transcript
       feed, deduped by the worker's unique client id.
       Echo only — never re-synthesized. */
    function echoWorkerFacilitatorLines(lines) {
        var s = ui.session;
        if (!s || !Array.isArray(lines)) return 0;
        s._workerFacilitatorLines =
            s._workerFacilitatorLines || [];
        var added = 0;
        lines.forEach(function (line) {
            if (!line || !line.client_comment_id ||
                    !line.text) return;
            if (s._workerFacilitatorLines.some(function (x) {
                    return x.id === line.client_comment_id;
                })) return;
            var rec = { id: line.client_comment_id,
                text: String(line.text).slice(0, 1200),
                at: line.at || new Date().toISOString() };
            s._workerFacilitatorLines.push(rec);
            if (s._workerFacilitatorLines.length > 30)
                s._workerFacilitatorLines =
                    s._workerFacilitatorLines.slice(-30);
            echoFacilitatorWords({ id: rec.id,
                clientId: rec.id, text: rec.text,
                at: rec.at });
            /* Same prose-park bridge as typed answers;
               worker lines are group facilitator words
               (host poll), deduped by client_comment_id
               above and by source id in the bridge. */
            parkFacilitatorProse(s, rec.id, rec.text);
            added++;
        });
        if (added) renderLive(true);
        return added;
    }
    async function relayVoiceConsent(s) {
        /* Single-flight + trailing rerun (latency): the
           150ms BYOK relay timer plus per-partial relays
           used to stack overlapping assignment_update POSTs;
           the browser queued them and partial/result pickup
           waited behind stale relays. One in flight, one
           trailing rerun carrying the newest queue. */
        if (ui._relayInFlight) {
            ui._relayDirty = true;
            return ui._relayInFlight;
        }
        var run = (async function () {
            var ok = false;
            do {
                ui._relayDirty = false;
                ok = await relayVoiceConsentOnce(s);
            } while (ui._relayDirty);
            return ok;
        })();
        ui._relayInFlight = run;
        try {
            var okRun = await run;
            /* Ack proof, not attempt proof: LastOk used
               to stamp even when every POST failed or
               no host session matched, so the stale
               status never showed while requests sat
               unpicked (2026-12-23 15:04). */
            if (okRun) {
                ui._byokRelayLastOkAt = Date.now();
                if (ui._byokRelayStale) {
                    ui._byokRelayStale = false;
                    if (typeof renderLive === "function")
                        renderLive(true);
                }
            } else {
                ui._byokRelayLastFailAt = Date.now();
                if (!ui._byokRelayStale) {
                    ui._byokRelayStale = true;
                    if (typeof renderLive === "function")
                        renderLive(true);
                }
            }
            return okRun;
        } catch (e) {
            ui._byokRelayLastFailAt = Date.now();
            throw e;
        } finally { if (ui._relayInFlight === run)
            ui._relayInFlight = null; }
    }
    async function relayVoiceConsentOnce(s) {
        var host = ui.voiceHost;
        if (!s || s.role !== "host" || !host || !s.voice ||
            host.sessionId !== s.voice.sessionId) return false;
        var plan = voicePlanFor(s);
        var anyOk = false;
        await Promise.all(plan.map(async function (batch) {
            var seats = voiceConsentSeats(s, batch);
            var bind = ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped
                ? { binding_id: ui.mcp.bindingId,
                    host_secret: ui.mcp.hostSecret } : null;
            var typedAsks = typedAsksForScope(s, batch.scope);
            var res = await voicePost(s, Object.assign({
                action: "assignment_update",
                session_id: host.sessionId, host_secret: host.secret,
                transport: voiceTransport(),
                scope: batch.scope, skin: syncSkinOf(s),
                mcp_binding: bind, typed_asks: typedAsks,
                seats: seats }, brainRelayFields(s)), 4000)
                .catch(() => null);
            if (res && res.ok) {
                anyOk = true;
                clearSentTypedAsks(s, typedAsks);
                processTypedAnswers(res.typed_answers, batch.scope);
            }
            if (!res || !res.ok || !res.updated) {
                var res2 = await voicePost(s, Object.assign({
                    action: "assign_facilitator",
                    session_id: host.sessionId,
                    host_secret: host.secret,
                    transport: voiceTransport(),
                    scope: batch.scope, skin: syncSkinOf(s),
                    mcp_binding: bind, typed_asks: typedAsks,
                    seats: seats }, brainRelayFields(s)), 4000)
                    .catch(() => null);
                if (res2 && res2.ok) {
                    anyOk = true;
                    clearSentTypedAsks(s, typedAsks);
                    processTypedAnswers(res2.typed_answers, batch.scope);
                }
            }
        }));
        if (anyOk) ui._lastFullRelayAt = Date.now();
        return anyOk;
    }
    async function fetchByokTypedAnswers(s) {
        if (ui._relayInFlight || ui._byokFetchInFlight) return false;
        var host = ui.voiceHost;
        if (!s || s.role !== "host" || !host || !s.voice ||
            host.sessionId !== s.voice.sessionId) return false;
        var plan = voicePlanFor(s);
        var run = (async function () {
            var anyOk = false;
            var needFull = false;
            await Promise.all(plan.map(async function (batch) {
                var res = await voicePost(s, {
                    action: "typed_answers_fetch",
                    session_id: host.sessionId,
                    host_secret: host.secret,
                    scope: batch.scope
                }, 4000).catch(function () { return null; });
                if (res && res.ok) {
                    anyOk = true;
                    processTypedAnswers(res.typed_answers, batch.scope);
                } else if (res && res._status === 403) {
                    needFull = true;
                }
            }));
            if (anyOk) {
                ui._byokRelayLastOkAt = Date.now();
                if (ui._byokRelayStale) {
                    ui._byokRelayStale = false;
                    if (typeof renderLive === "function")
                        renderLive(true);
                }
            } else {
                ui._byokRelayLastFailAt = Date.now();
                if (needFull) ui._lastFullRelayAt = 0;
            }
            return anyOk;
        })();
        ui._byokFetchInFlight = run;
        try { return await run; }
        finally {
            if (ui._byokFetchInFlight === run)
                ui._byokFetchInFlight = null;
        }
    }
    function recordVoiceConsent(s, id, granted) {
        if (!s || s.role !== "host") return false;
        s.voiceConsent = s.voiceConsent || {};
        // Legacy consent messages no longer change anything:
        // group-voice facilitator hearing is inherent.
        s.voiceConsent[id] = voiceConsentRecord(s, id);
        relayVoiceConsent(s);
        if (ui.session === s) renderLive(true);
        return s.voiceConsent[id];
    }
    // Veil transitions re-relay assignment_update promptly so
    // the worker's attribution switches to/from anonymous.
    function voiceConsentVeilRevoke(s, id) {
        // Any Veil transition relays host-authenticated gate
        // state to the server, consent or not: private voice
        // derives Veil server-side, so stale state must not
        // outlive the transition in either direction.
        if (!s || s.role !== "host") return false;
        s.voiceConsent = s.voiceConsent || {};
        relayVoiceConsent(s);
        if (ui.session === s) renderLive(true);
        return true;
    }
    // Own seat veiling changes attribution only; facilitator
    // hearing in group voice is inherent either way.
    function voiceConsentOwnVeilRevoke(s) { return false; }
    async function distributeVoiceCapabilities(targetId) {
        var s = ui.session, host = ui.voiceHost;
        if (!s || s.role !== "host" || !host || !normalizeVoiceDescriptor(s.voice) ||
            host.sessionId !== s.voice.sessionId) return false;
        try {
            var plan = voicePlanFor(s);
            if (targetId) plan = plan.map(b => ({ scope: b.scope,
                seats: b.seats.filter(x => x.kind === "person" && x.id === targetId) })).filter(b => b.seats.length);
            if (!plan.length) return false;
            await Promise.all(plan.map(async function (batch) {
                var res = await voicePost(s, { action: "issue", session_id: host.sessionId,
                    skin: syncSkinOf(s),
                    host_secret: host.secret, scope: batch.scope,
                    seats: batch.seats.map(function (seat) {
                        return seat.kind === "person"
                            ? Object.assign({}, seat, {
                                /* 2026-12-21 live break: issue
                                   seats carried no consent, so
                                   every token said consent:false
                                   and the worker dropped audio. */
                                consentGranted:
                                    voiceConsentRecord(s, seat.id),
                                veiled: voiceConsentSeatVeiled(s, seat.id) })
                            : seat;
                    }) });
                if (!res.ok || !Array.isArray(res.capabilities)) throw Error("Issue failed");
                await Promise.all(batch.seats.map(async function (seat) {
                    var c = res.capabilities.find(x => x.seat === seat.id && x.kind === seat.kind && x.scope === batch.scope);
                    if (!c || !c.capability || ui.session !== s || host !== ui.voiceHost ||
                        !s.voice || s.voice.sessionId !== host.sessionId ||
                        !voicePlanFor(s).some(b => b.scope === batch.scope &&
                            b.seats.some(x => x.id === seat.id && x.kind === seat.kind && x.name === seat.name))) throw Error("Stale issue");
                    if (seat.kind === "agent") {
                        ui.voiceAgentCaps = ui.voiceAgentCaps || {};
                        ui.voiceAgentCaps[c.scope] = c.capability;
                        ui.voiceAgentCapMeta =
                            ui.voiceAgentCapMeta || {};
                        ui.voiceAgentCapMeta[c.scope] = {
                            expiresAt: c.expires_at || null,
                            issuedAt: Date.now(), spent: false
                        };
                        return;
                    }
                    var pass = { capability: c.capability, scope: c.scope, sessionId: host.sessionId, expiresAt: c.expires_at };
                    if (!validVoicePass(pass, host.sessionId, batch.scope)) throw Error("Invalid pass");
                    if (c.seat === s.me) s.voiceCapability = pass;
                    else await postVoice(s, c.seat, pass);
                }));
            }));
            /* Assignment feed: enqueue facilitator assignment(s)
               server-side. Agent capability is issued by the
               server and claimed only by the authenticated
               worker; facilitator hearing inherent to group voice;
               Veiled seats anonymous. */
            await Promise.all(plan.map(function (batch) {
                var typedAsks = typedAsksForScope(s, batch.scope);
                return voicePost(s, Object.assign({
                    action: "assign_facilitator",
                    session_id: host.sessionId,
                    host_secret: host.secret,
                    transport: voiceTransport(),
                    scope: batch.scope, skin: syncSkinOf(s),
                    typed_asks: typedAsks,
                    mcp_binding: ui.mcp && ui.mcp.bindingId &&
                        !ui.mcp.stopped
                        ? { binding_id: ui.mcp.bindingId,
                            host_secret: ui.mcp.hostSecret } : null,
                    seats: voiceConsentSeats(s, batch) },
                    brainRelayFields(s)))
                    .then(function (res) {
                        if (res && res.ok) {
                            clearSentTypedAsks(s, typedAsks);
                            processTypedAnswers(
                                res.typed_answers, batch.scope);
                        }
                        return res;
                    })
                    .catch(function () { return null; });
            }));
            return true;
        } catch (_) {
            if (s === ui.session) status("Voice pass delivery incomplete. Check the host connection and retry Join on the affected device.", true);
            return false;
        }
    }
    function leaveVoiceRoom() {
        if (ui.voiceHelp) endPrivateHelp(true);
        var vr = ui.voiceRoom;
        if (vr) vr.manualLeave = true;
        ui.voiceRoom = null;
        if (vr && vr.room && typeof vr.room.disconnect === "function") {
            try { vr.room.disconnect(); } catch (e) { /* already gone */ }
        }
    }
    function toggleVoice() {
        var s = ui.session;
        ui._voiceJoinError = null;
        if (!s || !s.voice || !s.voice.enabled) {
            setVoiceButtonError("join",
                "Voice is not enabled for this room yet.");
            return Promise.resolve(null);
        }
        if (s.voiceJoining) return s.voiceJoining;
        if (localVoiceSelected() && !ui.voiceRoom) {
            setVoiceButtonError("join",
                "Local only voice is selected — LiveKit " +
                "voice will not join. Choose Discord or " +
                "LiveKit in Stager voice setup first.");
            return Promise.resolve(null);
        }
        if (discordVoiceSelected() && !ui.voiceRoom) {
            setVoiceButtonError("join",
                "Discord voice is selected — LiveKit voice " +
                "will not join. Join the Discord voice " +
                "channel, or switch to LiveKit voice first.");
            return Promise.resolve(null);
        }
        if (ui.voiceRoom) {
            ui._voiceManualLeave = s.code + ":" +
                (s.voice && s.voice.sessionId) + ":" + ui.voiceRoom.scope;
            leaveVoiceRoom(); renderLive(true);
            status("Left voice. The room and widgets continue.");
            return Promise.resolve(null);
        }
        s.voiceJoining = joinVoice(s).finally(function () { s.voiceJoining = null; });
        return s.voiceJoining;
    }
    async function joinVoice(s) {
        var scope = voiceScopeFor(s), sid = s.voice.sessionId, room;
        function current() {
            return livekitVoiceSelected() &&
                ui.session === s && sid && scope && s.voice && s.voice.sessionId === sid &&
                s.voice.enabled && scope === voiceScopeFor(s) &&
                (s.role === "host" ? voiceEligible(s, s.me, scope) : s.admitted && !s.rejected);
        }
        if (!current()) {
            setVoiceButtonError("join",
                localVoiceSelected()
                    ? "Local only voice is selected — LiveKit " +
                      "voice will not join."
                    : discordVoiceSelected()
                    ? "Discord voice is selected — LiveKit " +
                      "voice will not join."
                    : "Voice requires admission and a current " +
                      "room assignment.");
            return null;
        }
        try {
            var LK, res;
            for (var attempt = 0; attempt < 3 && current(); attempt++) {
                if (!validVoicePass(s.voiceCapability, sid, scope)) {
                    status("Requesting a voice pass from the host (" + (attempt + 1) + "/3)…");
                    try {
                        if (s.role === "host") await voiceAfterAdmission(s, s.me);
                        else await postVoice(s, s.hostId, { action: "request", sessionId: sid, scope: scope });
                    } catch (_) { /* retry only while this assignment remains current */ }
                    for (var tick = 0; tick < 20 && current() && !validVoicePass(s.voiceCapability, sid, scope); tick++)
                        await new Promise(resolve => /* raw timer: must survive bfcache/pagehide — bounded poll: voice-pass request wait, max 3x20 ticks */ setTimeout(resolve, 200));
                }
                if (!current()) return null;
                if (!validVoicePass(s.voiceCapability, sid, scope)) continue;
                status("Joining voice with microphone off…");
                LK = await loadLivekitClient();
                if (!current()) return null;
                var cap = s.voiceCapability;
                if (!validVoicePass(cap, sid, scope)) continue;
                s.voiceCapability = null;
                res = await voicePost(s, { action: "join_token", capability: cap.capability });
                if (!current()) return null;
                if (res.ok) break;
                if (res.code !== "bad_capability") {
                    setVoiceButtonError("join", voiceQuotaHint(
                        res.error || "Voice join refused.",
                        res._status));
                    return null;
                }
            }
            if (!res || !res.ok) {
                if (current()) setVoiceButtonError("join",
                    "No current voice pass. Keep the host " +
                    "online, check admission, then retry Join.");
                return null;
            }
            if (res.scope !== scope || res.voice_room !== voiceRoomName(s.code, scope)) {
                setVoiceButtonError("join",
                    "Voice room changed. Check your " +
                    "assignment and retry Join.");
                return null;
            }
            if (res.capability_next && !s.voiceCapability) {
                s.voiceCapability = Object.assign({}, cap, { capability: String(res.capability_next) });
            }
            room = new LK.Room({ adaptiveStream: true, dynacast: true });
            if (LK.RoomEvent && LK.RoomEvent.TrackSubscribed) {
                room.on(LK.RoomEvent.TrackSubscribed, function (track, publication, participant) {
                    /* Own facilitator bridge track arrives back
                       delayed over the clean local monitor:
                       double audio, farting stutter tail on host
                       speakers (Jason, 2026-12-22). Host hears
                       the monitor; never attach our own bridge
                       track. Guests (bridge off) still attach. */
                    if (participant &&
                            /^facilitator-/.test(String(
                                participant.identity || "")) &&
                            facilitatorBridgeState().on)
                        return;
                    if (track && track.kind === "audio" && track.attach) {
                        var el = track.attach();
                        el.setAttribute("data-room-voice-audio", "");
                        el.autoplay = true; el.playsInline = true;
                        document.body.appendChild(el);
                        // attach() alone can sit paused under autoplay
                        // policy when the track arrives after the tap
                        // gesture expired: facilitator published, host
                        // heard nothing (2026-12-21 live bug).
                        if (el.play) el.play().catch(function () {
                            status("Voice audio is blocked by the browser " +
                                "autoplay policy — tap Leave voice, then " +
                                "Join LiveKit voice again.", true);
                        });
                    }
                });
                room.on(LK.RoomEvent.TrackUnsubscribed, function (track) {
                    if (track && track.detach) track.detach().forEach(function (el) { el.remove(); });
                });
            }
            await room.connect(res.livekit_url, res.token);
            if (!current()) { room.disconnect(); return null; }
            ui.voiceRoom = { room: room, scope: scope, muted: true, voiceRoom: res.voice_room };
            ui._voiceReconnects = 0;
            if (LK.RoomEvent && LK.RoomEvent.Disconnected) {
                var vrRef = ui.voiceRoom;
                room.on(LK.RoomEvent.Disconnected, function () {
                    if (vrRef.manualLeave || ui.voiceRoom !== vrRef) return;
                    /* Dropped connection: clear the stale room so
                       auto-join can rejoin (it previously saw a
                       matching scope forever and never retried),
                       re-relay the facilitator assignment, and
                       rejoin with backoff. Manual leave and
                       opt-out are still respected. */
                    ui.voiceRoom = null;
                    ui._voiceAutoJoinAt = 0;
                    if (!livekitVoiceSelected()) {
                        status((localVoiceSelected()
                            ? "Local only" : "Discord") +
                            " voice is selected — " +
                            "LiveKit voice stopped and will " +
                            "not reconnect.");
                        renderLive(true);
                        return;
                    }
                    ui._voiceReconnects = (ui._voiceReconnects || 0) + 1;
                    status("LiveKit voice connection dropped — reconnecting…");
                    renderLive(true);
                    var delay = Math.min(30000,
                        2000 * ui._voiceReconnects);
                    sxTimers().setTimeout(function () {
                        restoreMcpBinding();
                        relayVoiceConsent(ui.session);
                        maybeAutoVoice();
                    }, delay);
                });
                if (LK.RoomEvent.Reconnected) {
                    room.on(LK.RoomEvent.Reconnected, function () {
                        ui._voiceReconnects = 0;
                        restoreMcpBinding();
                        relayVoiceConsent(ui.session);
                        status("Voice reconnected — Sage " +
                            "connection restored.");
                        renderLive(true);
                    });
                }
            }
            renderLive(true);
            status("Joined voice. Microphone off until you choose Unmute.");
            return res;
        } catch (e) {
            if (room) room.disconnect();
            if (ui.session === s) {
                var joinMsg = e && /^livekit_/.test(e.message || "")
                    ? "Voice client could not be verified; the room continues without voice."
                    : voiceQuotaHint("Voice join failed: " +
                        ((e && e.message) || "connection error") +
                        ". Check your connection and retry Join.");
                setVoiceButtonError("join", joinMsg);
            }
            return null;
        }
    }
    async function setVoiceMic(vr, on) {
        if (!vr || !vr.room || !vr.room.localParticipant) return false;
        try {
            await vr.room.localParticipant.setMicrophoneEnabled(on);
            if (ui.voiceRoom === vr) { vr.muted = !on; renderLive(true); }
            return true;
        } catch (_) {
            status("Microphone change failed. Check permission or leave voice.", true);
            return false;
        }
    }
    async function toggleVoiceMute() {
        var vr = ui.voiceRoom;
        if (!vr || !vr.room || vr.changing) return;
        vr.changing = true;
        try { await setVoiceMic(vr, vr.muted); }
        finally { vr.changing = false; }
    }
    /* Hold-to-talk voice floor (Jason, 2026-12-21): with the
       voice channel enabled, holding the talk control IS the
       floor — press joins voice if needed and publishes the
       mic into the room/subgroup channel; release re-mutes
       (restoring a latched Unmute from before the hold) and
       clears speaker identification. Dictation into a comment
       is only the fallback when voice is not enabled or the
       channel/mic fails. Publishing to the room is not AI
       transcription consent: facilitator hearing is inherent
       to group voice (Jason, 2026-12-21), Veiled anonymous.
       Private help active = no room
       mic, so private speech cannot leak into the channel. */
    function voiceChannelScope(s) {
        return s && normalizeVoiceDescriptor(s.voice)
            ? voiceScopeFor(s) : null;
    }
    async function holdTalkVoice(hold) {
        var s = ui.session, scope = voiceChannelScope(s);
        if (!livekitVoiceSelected()) return false;
        if (!scope || ui.voiceHelp) return false;
        if (!ui.voiceRoom || ui.voiceRoom.scope !== scope) {
            hold.joiningVoice = true; renderLive(true);
            await toggleVoice();
            hold.joiningVoice = false;
            if (!ui.voiceRoom || ui.voiceRoom.scope !== scope) return false;
            if (ui._talkHold !== hold) {
                status("Joined voice, microphone off. Hold to talk to speak.");
                renderLive(true);
                return true;
            }
        }
        var vr = ui.voiceRoom;
        hold.voiceRoom = vr;
        hold.wasMuted = vr.muted !== false;
        if (hold.wasMuted && !(await setVoiceMic(vr, true))) return false;
        if (ui._talkHold !== hold) {
            if (hold.wasMuted) await setVoiceMic(vr, false);
            return true;
        }
        hold.voiceLive = true;
        status("You are speaking in the voice channel — release to mute.");
        renderLive(true);
        return true;
    }
    async function releaseTalkVoice(hold) {
        if (!hold.voiceRoom || !hold.wasMuted) return;
        if (ui.voiceRoom === hold.voiceRoom)
            await setVoiceMic(hold.voiceRoom, false);
    }

    /* Private voice (Jason 2026-12-21): a participant poking
       at the interface gets a private two-person voice room
       (private-<seat>: them + AI only) instead of
       monopolizing or broadcasting to the room channel. Host
       broadcast remains the whole/group facilitator bridge.
       Co-hosts use the same private path as participants.
       Room audio ducks and the room mic mutes while help is
       active, so help speech cannot leak into the room. */
    function privateHelpScope(s) {
        return s && /^[A-Za-z0-9_-]{1,64}$/.test(String(s.me || ""))
            ? "private-" + s.me : null;
    }
    /* Private voice mixing (Jason 2026-12-21): duck latched by
       default — room/host held at 0.15 for the WHOLE private
       session, never pumping back up between AI comments (that
       in-between audibility is the confusing follow-along).
       Isolate mutes the room; Follow keeps the room full and
       ducks the AI under host speech. Host priority pauses the
       AI locally and brings the room full until resumed; the
       private session resumes, never ends. Leaving offers
       catch-up. Mode toggle persists per device; participant's
       own ears, participant's choice. Mixing only sets levels
       on tracks this seat already subscribes to — it never
       widens who hears whom. */
    var PRIVATE_MIX_MODES = ["duck", "isolate", "follow"];
    function privateMixMode() {
        try {
            var m = sxLocalStore().get("sxPrivateVoiceMixMode");
            return PRIVATE_MIX_MODES.indexOf(m) >= 0 ? m : "duck";
        } catch (_) { return "duck"; }
    }
    function createPrivateMixer(mode) {
        var st = { mode: PRIVATE_MIX_MODES.indexOf(mode) >= 0 ? mode : "duck",
            active: false, aiSpeaking: false, hostSpeaking: false,
            priority: false, awaySince: null, awayTopic: null };
        function gains() {
            if (!st.active) return { host: 1, ai: 0, aiPaused: false };
            if (st.priority) return { host: 1, ai: 0, aiPaused: true };
            if (st.mode === "isolate") return { host: 0, ai: 1, aiPaused: false };
            if (st.mode === "follow")
                return { host: 1, ai: st.hostSpeaking ? 0.2 : 1, aiPaused: false };
            return { host: 0.15, ai: 1, aiPaused: false };
        }
        function dispatch(ev, now) {
            var catchup = false;
            if (ev === "enter_private") { st.active = true; st.awaySince = now || Date.now(); }
            else if (ev === "leave_private") {
                catchup = st.active && st.awaySince != null;
                st.active = false; st.aiSpeaking = false;
                st.priority = false; st.awaySince = null;
            }
            else if (ev === "ai_speaking") st.aiSpeaking = true;
            else if (ev === "ai_silent") st.aiSpeaking = false;
            else if (ev === "host_speaking") st.hostSpeaking = true;
            else if (ev === "host_silent") st.hostSpeaking = false;
            else if (ev === "host_priority") st.priority = true;
            else if (ev === "host_priority_clear") st.priority = false;
            else if (ev && PRIVATE_MIX_MODES.indexOf(ev.setMode) >= 0) st.mode = ev.setMode;
            var g = gains(); g.mode = st.mode; g.catchup = catchup;
            g.priority = st.priority; return g;
        }
        return { dispatch: dispatch, gains: gains, state: st };
    }
    function applyPrivateMix(g) {
        if (typeof document === "undefined") return;
        document.querySelectorAll("[data-room-voice-audio]")
            .forEach(function (el) { el.volume = g.host; });
        document.querySelectorAll("[data-room-private-audio]")
            .forEach(function (el) { el.volume = g.ai; });
    }
    function privateMixDispatch(ev) {
        var h = ui.voiceHelp;
        if (!h || !h.mixer) return null;
        var g = h.mixer.dispatch(ev);
        applyPrivateMix(g);
        return g;
    }
    function setPrivateMixMode(mode) {
        if (PRIVATE_MIX_MODES.indexOf(mode) < 0) return;
        try { sxLocalStore().set("sxPrivateVoiceMixMode", mode); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:private-mix-mode", e); }
        privateMixDispatch({ setMode: mode });
        renderLive(true);
    }
    function privateMixPriority(reason) {
        if (!ui.voiceHelp) return;
        privateMixDispatch("host_priority");
        status("Room needs you: " + reason +
            ". Private help paused — tap Resume private voice to continue.", true);
        renderLive(true);
    }
    async function endPrivateHelp(notify) {
        var s = ui.session, h = ui.voiceHelp;
        ui.voiceHelp = null;
        if (h && h.room) { try { h.room.disconnect(); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:private-disconnect", e); } }
        if (typeof document !== "undefined")
            document.querySelectorAll("[data-room-private-audio]")
                .forEach(function (el) { el.remove(); });
        var mixOut = h && h.mixer ? h.mixer.dispatch("leave_private") : null;
        applyPrivateMix({ host: 1, ai: 0 });
        if (mixOut && mixOut.catchup && s) {
            ui._privateCatchupOffer = true;
            var topicNow = s.focus && s.focus.topicId
                ? " Current topic: " + s.focus.topicId + "." : "";
            status("Back with the room." + topicNow +
                " Anything the room covered while you were in " +
                "private help is in the room state above.");
        }
        if (h && h.roomMicWasOn && ui.voiceRoom && !ui.voiceRoom.muted) {
            try { await ui.voiceRoom.room.localParticipant
                .setMicrophoneEnabled(true); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:private-mic-restore", e); }
        }
        if (notify && s && s.voice && s.voiceCapability) {
            var stopCap = s.voiceCapability; s.voiceCapability = null;
            voicePost(s, { action: "private_stop",
                capability: stopCap.capability }).then(function (res) {
                if (res && res.capability_next && !s.voiceCapability)
                    s.voiceCapability = Object.assign({}, stopCap,
                        { capability: String(res.capability_next) });
            }).catch(() => null);
        }
        if (s) renderLive(true);
    }
    async function togglePrivateHelp() {
        var s = ui.session;
        if (!s || !s.voice || !s.voice.enabled) {
            status("Private LiveKit voice is not enabled in this " +
                "room yet — enable voice first.", true);
            return; }
        if (!s.admitted && s.role !== "host") {
            status("Wait for host approval before private " +
                "voice.", true);
            return; }
        if (ui.voiceHelp) {
            await endPrivateHelp(true);
            status("Private LiveKit voice ended. The room could not hear it.");
            return;
        }
        if (!livekitVoiceSelected()) {
            status((localVoiceSelected()
                ? "Local only" : "Discord") +
                " voice is selected — private " +
                "LiveKit voice will not start. Switch to " +
                "LiveKit voice first if you want it.", true);
            return;
        }
        if (!voiceConsentVanillaOk(s)) {
            status("Private LiveKit voice is not available for this map.", true);
            return;
        }
        /* Veiled seat may still talk privately to Steward,
           heard anonymously (Jason, 2026-12-22): one seat,
           one device, full-duplex, not text-only. */
        var scope = privateHelpScope(s), sid = s.voice.sessionId;
        if (!scope) { status("Private LiveKit voice unavailable.", true); return; }
        status("Starting private LiveKit Steward voice. Full " +
            "privacy note is in text above the Steward " +
            "thread; your mic will be on in that private " +
            "channel only.");
        try {
            /* Converged start (2026-12-21): direct private_start
               with the seat's own capability — no host relay, so
               the host neither hears nor approves content. If the
               seat holds no voice pass yet, request one the same
               way Join voice does, then spend it on private_start
               and keep capability_next for group voice. */
            var groupScope = voiceScopeFor(s);
            for (var attempt = 0; attempt < 3 &&
                    !validVoicePass(s.voiceCapability, sid, groupScope);
                    attempt++) {
                try {
                    if (s.role === "host") await voiceAfterAdmission(s, s.me);
                    else await postVoice(s, s.hostId,
                        { action: "request", sessionId: sid, scope: groupScope });
                } catch (_) { /* retry: voice-pass request, bounded attempts */ }
                for (var tick = 0; tick < 20 &&
                        !validVoicePass(s.voiceCapability, sid, groupScope); tick++)
                    await new Promise(resolve => sxTimers().setTimeout(resolve, 200));
            }
            if (!validVoicePass(s.voiceCapability, sid, groupScope)) {
                status("Private LiveKit voice could not start. Keep the " +
                    "host online and retry.", true);
                return;
            }
            var seatCap = s.voiceCapability; s.voiceCapability = null;
            var started = await voicePost(s, { action: "private_start",
                capability: seatCap.capability, consent: true });
            if (started && started.capability_next)
                s.voiceCapability = Object.assign({}, seatCap,
                    { capability: String(started.capability_next) });
            if (!started || !started.ok || started.scope !== scope ||
                !started.private_capability) {
                status((started && started.error) ||
                    "Private voice refused.", true);
                return;
            }
            var cap = { capability: started.private_capability };
            var res = await voicePost(s, { action: "join_token",
                capability: cap.capability });
            if (!res.ok || res.scope !== scope ||
                res.voice_room !== voiceRoomName(s.code, scope)) {
                status(res.error || "Private voice refused.", true);
                return;
            }
            var LK = await loadLivekitClient();
            var room = new LK.Room({ adaptiveStream: true, dynacast: true });
            if (LK.RoomEvent && LK.RoomEvent.TrackSubscribed) {
                room.on(LK.RoomEvent.TrackSubscribed, function (track) {
                    if (track && track.kind === "audio" && track.attach) {
                        var el = track.attach();
                        el.setAttribute("data-room-private-audio", "");
                        el.autoplay = true; el.playsInline = true;
                        document.body.appendChild(el);
                        if (el.play) el.play().catch(function () { /* mixer/status surfaces it */ });
                        if (ui.voiceHelp && ui.voiceHelp.mixer)
                            applyPrivateMix(ui.voiceHelp.mixer.gains());
                    }
                });
                room.on(LK.RoomEvent.TrackUnsubscribed, function (track) {
                    if (track && track.detach)
                        track.detach().forEach(function (el) { el.remove(); });
                });
            }
            await room.connect(res.livekit_url, res.token);
            var roomMicWasOn = !!(ui.voiceRoom && !ui.voiceRoom.muted);
            if (roomMicWasOn) {
                try { await ui.voiceRoom.room.localParticipant
                    .setMicrophoneEnabled(false); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:private-mic-mute", e); }
            }
            ui.voiceHelp = { room: room, scope: scope,
                roomMicWasOn: roomMicWasOn,
                mixer: createPrivateMixer(privateMixMode()) };
            privateMixDispatch("enter_private");
            if (LK.RoomEvent && LK.RoomEvent.ActiveSpeakersChanged) {
                room.on(LK.RoomEvent.ActiveSpeakersChanged, function (sp) {
                    var aiOn = (sp || []).some(function (x) {
                        return x && x.identity !== room.localParticipant.identity;
                    });
                    privateMixDispatch(aiOn ? "ai_speaking" : "ai_silent");
                });
                if (ui.voiceRoom && ui.voiceRoom.room)
                    ui.voiceRoom.room.on(
                        LK.RoomEvent.ActiveSpeakersChanged, function (sp) {
                            if (!ui.voiceHelp) return;
                            privateMixDispatch((sp || []).length
                                ? "host_speaking" : "host_silent");
                        });
            }
            await room.localParticipant.setMicrophoneEnabled(true);
            renderLive(true);
            status("Private LiveKit voice on. Ask about the interface or anything else; " +
                "the room cannot hear us.");
        } catch (e) {
            await endPrivateHelp(true);
            status("Private LiveKit voice failed to start" +
                (e && e.message ? ": " + e.message : "") +
                ".", true);
        }
    }

    /* Private-word voice (Jason, 2026-12-21): full-duplex
       two-seat conversation with the chosen recipient — mic
       simply on, no hold-to-talk. Scope derived server-side
       from the two seats (pairwise_start); both unveiled,
       vanilla map, same caps as private AI voice. Room audio
       ducks latched (0.15) via the private mixer, exactly as
       Steward private voice. Invite rides the sealed private
       word; the other seat accepts from the whisper list. */
    async function ensureVoicePass(s) {
        var sid = s.voice.sessionId, groupScope = voiceScopeFor(s);
        for (var attempt = 0; attempt < 3 &&
                !validVoicePass(s.voiceCapability, sid, groupScope);
                attempt++) {
            try {
                if (s.role === "host") await voiceAfterAdmission(s, s.me);
                else await postVoice(s, s.hostId,
                    { action: "request", sessionId: sid, scope: groupScope });
            } catch (_) { /* bounded retry */ }
            for (var tick = 0; tick < 20 &&
                    !validVoicePass(s.voiceCapability, sid, groupScope); tick++)
                await new Promise(resolve => sxTimers().setTimeout(resolve, 200));
        }
        return validVoicePass(s.voiceCapability, sid, groupScope);
    }
    async function endPairVoice(notify) {
        var s = ui.session, h = ui.pairVoice;
        ui.pairVoice = null;
        if (h && h.room) { try { h.room.disconnect(); } catch (e) { /* already gone */ } }
        if (typeof document !== "undefined")
            document.querySelectorAll("[data-room-private-audio]")
                .forEach(function (el) { el.remove(); });
        if (h && h.mixer) h.mixer.dispatch("leave_private");
        applyPrivateMix({ host: 1, ai: 0 });
        ui._privateCatchupOffer = true;
        if (h && h.roomMicWasOn && ui.voiceRoom && !ui.voiceRoom.muted) {
            try { await ui.voiceRoom.room.localParticipant
                .setMicrophoneEnabled(true); } catch (e) { /* room mic restore best-effort */ }
        }
        if (notify) status("Private LiveKit voice ended. Catch-up is offered in the message form.");
        if (s) renderLive(true);
    }
    async function startPairVoice(targetId, accepting) {
        var s = ui.session;
        if (!s || !s.voice || !s.voice.enabled) {
            status("Private LiveKit voice is not enabled in this " +
                "room yet — enable voice first.", true);
            return; }
        if (!s.admitted && s.role !== "host") {
            status("Wait for host approval before private " +
                "voice.", true);
            return; }
        if (ui.voiceHelp) await endPrivateHelp(true);
        if (ui.pairVoice) { await endPairVoice(true); return; }
        if (!livekitVoiceSelected()) {
            status((localVoiceSelected()
                ? "Local only" : "Discord") +
                " voice is selected — private " +
                "LiveKit voice will not start. Switch to " +
                "LiveKit voice first if you want it.", true);
            return;
        }
        if (!voiceConsentVanillaOk(s)) {
            status("Private LiveKit voice is not available for this map.", true); return;
        }
        if (s.veil || voiceConsentSeatVeiled(s, s.me)) {
            status("Private LiveKit voice needs an unveiled seat.", true); return;
        }
        if (!targetId) {
            var g = breakoutActive(s) ? ownBreakoutGroup(s) : null;
            targetId = g ? g.facilitatorId : s.hostId;
        }
        var peer = s.members[targetId];
        if (!targetId || targetId === s.me || !peer || peer.veil) {
            status("That person cannot take a private voice call.", true); return;
        }
        status("Starting private LiveKit voice with " + (peer.name || "them") +
            " \u2014 full duplex, no hold-to-talk; room audio ducks " +
            "to background. Nothing is recorded.");
        try {
            if (!await ensureVoicePass(s)) {
                status("Private LiveKit voice could not start. Keep the host online and retry.", true);
                return;
            }
            var seatCap = s.voiceCapability; s.voiceCapability = null;
            var started = await voicePost(s, { action: "pairwise_start",
                capability: seatCap.capability, peer_seat: targetId,
                consent: true });
            if (started && started.capability_next)
                s.voiceCapability = Object.assign({}, seatCap,
                    { capability: String(started.capability_next) });
            if (!started || !started.ok || !started.pairwise_capability ||
                    !/^pair-[a-f0-9]{32}$/.test(started.scope || "")) {
                status((started && started.error) || "Private voice refused.", true);
                return;
            }
            var res = await voicePost(s, { action: "join_token",
                capability: started.pairwise_capability });
            if (!res.ok || res.scope !== started.scope ||
                    res.voice_room !== voiceRoomName(s.code, started.scope)) {
                status(res.error || "Private voice refused.", true); return;
            }
            var LK = await loadLivekitClient();
            var room = new LK.Room({ adaptiveStream: true, dynacast: true });
            if (LK.RoomEvent && LK.RoomEvent.TrackSubscribed) {
                room.on(LK.RoomEvent.TrackSubscribed, function (track) {
                    if (track && track.kind === "audio" && track.attach) {
                        var el = track.attach();
                        el.setAttribute("data-room-private-audio", "");
                        el.autoplay = true; el.playsInline = true;
                        document.body.appendChild(el);
                        if (el.play) el.play().catch(function () { /* mixer surfaces it */ });
                        if (ui.pairVoice && ui.pairVoice.mixer)
                            applyPrivateMix(ui.pairVoice.mixer.gains());
                    }
                });
                room.on(LK.RoomEvent.TrackUnsubscribed, function (track) {
                    if (track && track.detach)
                        track.detach().forEach(function (el) { el.remove(); });
                });
            }
            await room.connect(res.livekit_url, res.token);
            var roomMicWasOn = !!(ui.voiceRoom && !ui.voiceRoom.muted);
            if (roomMicWasOn) {
                try { await ui.voiceRoom.room.localParticipant
                    .setMicrophoneEnabled(false); } catch (e) { /* room mic mute best-effort */ }
            }
            ui.pairVoice = { room: room, scope: started.scope, peerId: targetId,
                roomMicWasOn: roomMicWasOn,
                mixer: createPrivateMixer(privateMixMode()) };
            var g2 = ui.pairVoice.mixer.dispatch("enter_private");
            applyPrivateMix(g2);
            await room.localParticipant.setMicrophoneEnabled(true);
            if (!accepting) {
                await sendWhisper(targetId,
                    "\uD83C\uDF99 Private voice invite \u2014 full duplex, " +
                    "just us. Tap Accept private voice to join.",
                    false, null, true);
            }
            renderLive(true);
            status(accepting ? "Private voice on \u2014 just the two of you."
                : "Private voice on \u2014 invite sent; waiting for them to accept.");
        } catch (e) {
            await endPairVoice(false);
            status("Private LiveKit voice failed to start" +
                (e && e.message ? ": " + e.message : "") +
                ".", true);
        }
    }

    /* Facilitator voice bridge (Jason, 2026-12-19): the bound LLM
       in another tab is not a LiveKit participant, and its chat
       prose never reaches this device — only MCP tool calls do.
       speak_to_room events land here; the host device synthesizes
       them (broker Gemini TTS, results-only: the key never leaves
       ai-keys.capades.io) and publishes the audio as a track from
       the agent-<scope> participant, so the whole voice room hears
       the facilitator with no speaker-to-mic echo. Browser speech
       synthesis cannot be captured into a track, so it is only a
       local-speakers fallback when no broker audio is available,
       and is labelled as such. Room speech reaches the LLM through consented-seat
       transcription; dictated fallback comments and typed
       comments arrive via room_status picked_up_comments. */
    var BRIDGE_WANTED_KEY = "sxFacilitatorBridge.v1";
    function facilitatorBridgeWanted(roomCode) {
        try {
            var rec = JSON.parse(
                sxLocalStore().get(BRIDGE_WANTED_KEY) || "null");
            return !!(rec && rec.roomCode === roomCode && rec.on);
        } catch (e) { return false; }
    }
    function setFacilitatorBridgeWanted(roomCode, on) {
        try {
            if (on) sxLocalStore().set(BRIDGE_WANTED_KEY,
                JSON.stringify({ roomCode: roomCode, on: true,
                    ts: Date.now() }));
            else sxLocalStore().remove(BRIDGE_WANTED_KEY);
        } catch (e) { /* memory only */ }
    }
    function facilitatorBridgeState() {
        ui.facilitatorBridge = ui.facilitatorBridge || {
            on: false, room: null, scope: null, audioCtx: null,
            dest: null, queue: [], speaking: false, log: [], seen: {},
            publication: null, diagSeq: 0, starting: null
        };
        return ui.facilitatorBridge;
    }
    function speechChunks(text) {
        var clean = stripForSpeech(text).slice(0, 4000);
        if (!clean) return [];
        var parts = clean.match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g) || [clean];
        parts = parts.flatMap(function (part) {
            var out = [];
            while (part.length > 600) {
                var cut = part.lastIndexOf(" ", 600);
                if (cut < 200) cut = 600;
                out.push(part.slice(0, cut)); part = part.slice(cut);
            }
            if (part) out.push(part);
            return out;
        });
        var chunks = [], cur = "";
        parts.forEach(function (part) {
            if ((cur + part).length > 600 && cur) { chunks.push(cur.trim()); cur = part; }
            else cur += part;
        });
        if (cur.trim()) chunks.push(cur.trim());
        return chunks.filter(Boolean);
    }
    function queueFacilitatorSpeech(payload) {
        var b = facilitatorBridgeState();
        var text = String((payload && payload.text) || "").trim();
        var clientId = String((payload && payload.client_id) || "");
        if (!text) return { ok: false, error: "empty-speech" };
        if (!livekitVoiceSelected()) {
            var isLocal = localVoiceSelected();
            status(isLocal
                ? "Local only voice is selected — chat " +
                  "Sage words were not sent to LiveKit " +
                  "voice."
                : "Discord voice is selected — chat " +
                  "Sage words were not sent to LiveKit " +
                  "voice. The Discord Steward speaks in the " +
                  "Discord voice channel.", true);
            return { ok: false,
                error: isLocal
                    ? "local-selected-livekit-bridge-off"
                    : "discord-selected-livekit-bridge-off" };
        }
        if (clientId && b.seen[clientId]) return { ok: true, deduped: true };
        if (clientId) b.seen[clientId] = 1;
        var diag = { id: ++b.diagSeq, clientId: clientId || null,
            text: text.slice(0, 1200), at: new Date().toISOString(),
            state: "queued", bridgeOn: !!b.on, chunks: 0, playedChunks: 0,
            history: [{ state: "queued", at: new Date().toISOString() }] };
        b.log.push(diag);
        if (b.log.length > 20) b.log = b.log.slice(-20);
        speechChunks(text).forEach(function (c) {
            diag.chunks++; b.queue.push({ text: c, diag: diag }); });
        if (!b.on) {
            var s0 = ui.session;
            if (s0 && normalizeVoiceDescriptor(s0.voice) &&
                ((ui.voiceAgentCaps && ui.voiceAgentCaps[voiceScopeFor(s0)]) ||
                 (ui.voiceRoom && ui.voiceRoom.scope === voiceScopeFor(s0)))) {
                toggleFacilitatorBridge();
            } else {
                status("Chat Sage sent words — start LiveKit Sage voice (Voice controls \u2192 LiveKit voice) to speak them from this device. Steward hearing is separate.");
            }
            renderLive(true);
            return { ok: true, queued: true, bridgeOn: false };
        }
        pumpFacilitatorSpeech();
        renderLive(true);
        return { ok: true, queued: true, bridgeOn: true };
    }
    function base64ToBytes(b64) {
        var bin = atob(String(b64 || ""));
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
    }
    function pcm16ToBuffer(ctx, bytes, sampleRate) {
        var n = Math.floor(bytes.length / 2);
        var buf = ctx.createBuffer(1, n, sampleRate || 24000);
        var ch = buf.getChannelData(0);
        var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        for (var i = 0; i < n; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
        return buf;
    }
    function facilitatorTtsBuffer(ctx, text) {
        var core = (typeof window !== "undefined" && window.SX &&
            window.SX.sxAiByokCore) || null;
        if (!core || typeof core.sxBrokerTts !== "function")
            return Promise.resolve(null);
        var payload = { contents: [{ role: "user", parts: [{ text: text }] }],
            generationConfig: { responseModalities: ["AUDIO"],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig:
                    { voiceName: "Aoede" } } } } };
        return core.sxBrokerTts({ model: "gemini-2.5-flash-preview-tts",
            payload: payload }).then(function (res) {
            if (!res || !res.data) return null;
            var bytes = base64ToBytes(res.data);
            var mime = String(res.mimeType || "");
            if (/wav|mpeg|mp3|ogg/i.test(mime)) {
                return ctx.decodeAudioData(bytes.buffer.slice(
                    bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
            }
            var rate = 24000, m = mime.match(/rate=(\d+)/);
            if (m) rate = Math.max(8000, Math.min(96000, Number(m[1])));
            return pcm16ToBuffer(ctx, bytes, rate);
        }).catch(function () { return null; });
    }
    function facilitatorDiag(diag, state, detail) {
        if (!diag) return;
        diag.state = state;
        diag.history.push({ state: state, at: new Date().toISOString(),
            detail: detail || null });
        if (state === "played-local" ||
                state === "published-unconfirmed" ||
                state === "local-only") {
            echoFacilitatorWords(diag);
        }
        if (diag.history.length > 12) diag.history = diag.history.slice(-12);
    }
    function pumpFacilitatorSpeech() {
        var b = facilitatorBridgeState();
        if (ui.session && ui.session.pauseState &&
            ui.session.pauseState.paused) return;
        if (!b.on || b.speaking || !b.queue.length) return;
        var item = b.queue.shift();
        var text = typeof item === "string" ? item : item.text;
        var diag = typeof item === "string" ? null : item.diag;
        b.speaking = true;
        var finished = false;
        var watchdog = null;
        var done = function (state, detail) {
            if (finished) return;
            finished = true;
            if (watchdog != null) {
                var tm = sxTimers();
                if (typeof tm.clear === "function") tm.clear(watchdog);
                else clearTimeout(watchdog);
                watchdog = null;
            }
            if (diag) {
                if (state === "played-local" ||
                        state === "published-unconfirmed") {
                    diag.playedChunks++;
                    facilitatorDiag(diag,
                        diag.playedChunks >= diag.chunks
                            ? state : "playing",
                        detail);
                } else facilitatorDiag(diag, state || "failed", detail);
            }
            b.speaking = false;
            renderLive(true);
            pumpFacilitatorSpeech();
        };
        // A suspended AudioContext freezes currentTime: onended
        // never fires and the queue wedges silent. Bound every
        // chunk so one stall cannot mute the facilitator forever.
        watchdog = sxTimers().setTimeout(function () {
            watchdog = null;
            done("stalled", "watchdog: chunk did not finish");
        }, 90000);
        if (!b.audioCtx || !b.dest) {
            facilitatorDiag(diag, "local-only", "no bridge audio graph");
            if (!speakText(text, function () { done("local-only"); }))
                done("failed", "local synthesis unavailable");
            return;
        }
        facilitatorDiag(diag, "synthesizing");
        // Resume inside the pump: the context may have been created
        // after the tap gesture expired (async join), starting
        // suspended under autoplay policy.
        var resume = b.audioCtx.state === "suspended" && b.audioCtx.resume
            ? b.audioCtx.resume() : Promise.resolve();
        resume.then(function () {
            return facilitatorTtsBuffer(b.audioCtx, text);
        }).then(function (buf) {
            if (finished) return;
            if (!buf) {
                noteProviderDegrade("Sage voice " +
                    "degraded: no broker TTS audio — " +
                    "speaking on this device's speakers " +
                    "only; remote guests will not hear it.");
                facilitatorDiag(diag, "local-only", "broker TTS returned no audio");
                if (!speakText(text, function () { done("local-only"); }))
                    done("failed", "local synthesis unavailable");
                return;
            }
            facilitatorDiag(diag, "synthesized",
                Math.round(buf.duration * 1000) + "ms audio");
            var src = b.audioCtx.createBufferSource();
            src.buffer = buf;
            src.connect(b.dest);
            // The synthesizing host device cannot hear its own
            // published track: with no agent participant (publishing
            // from the host seat) or before Join voice, nobody on
            // this device hears the facilitator at all (2026-12-21
            // live bug). Monitor locally unless this device is
            // subscribed to the agent track, which would double it.
            /* Subscribed means an agent track publication is
               actually subscribed on this device, not merely
               that voice is joined in the same scope: scope
               equality suppressed the local monitor while no
               agent audio arrived (2026-12-21 23:18, caption
               and Respond showed the line, Jason heard
               nothing, state said played). */
            var subscribed = false;
            try {
                var rp = ui.voiceRoom && ui.voiceRoom.room &&
                    ui.voiceRoom.room.remoteParticipants;
                var parts = rp && (typeof rp.values ===
                    "function" ? Array.from(rp.values()) :
                    Object.values(rp));
                (parts || []).forEach(function (part) {
                    var pubs = part && part.trackPublications;
                    var list = pubs && (typeof pubs.values ===
                        "function" ? Array.from(pubs.values()) :
                        Object.values(pubs));
                    (list || []).forEach(function (pub) {
                        /* Only the facilitator bridge track
                           itself doubles the monitor; the
                           Steward agent track subscribed must
                           not suppress it (2026-12-22 live:
                           Stop+hearing, facilitator inaudible). */
                        if (pub && pub.isSubscribed &&
                                /facilitator/i.test(
                                    String(part.identity || "") +
                                    " " + String(pub.trackName ||
                                        pub.name || "")))
                            subscribed = true;
                    });
                });
            } catch (e) { subscribed = false; }
            var monitor = !subscribed && !!b.audioCtx.destination;
            if (monitor) src.connect(b.audioCtx.destination);
            src.onended = function () {
                /* Played != heard. Only a running context with
                   a local monitor confirms hearing on this
                   device; a published track is unconfirmed
                   until a participant hears it. */
                if (monitor && b.audioCtx &&
                        b.audioCtx.state === "running")
                    done("played-local",
                        "heard on this device (local monitor)");
                else done("published-unconfirmed",
                    "published to voice room; hearing not " +
                    "confirmed on this device");
            };
            facilitatorDiag(diag, "playing",
                "ctx=" + b.audioCtx.state +
                "; monitor=" + (monitor ? "local" : "none") +
                "; agent-subscribed=" + subscribed +
                (b.publication ? "; publication present, not a " +
                    "per-utterance publish ack" : ""));
            if (finished) return;
            src.start();
        }).catch(function (e) {
            done("failed", String((e && e.message) || e || "tts error"));
        });
    }
    function stopFacilitatorBridge() {
        var b = facilitatorBridgeState();
        b.on = false; b.speaking = false;
        /* Own-room stop must unpublish the stale facilitator
           track from the host seat's room; disconnecting only
           the agent room left it published (2026-12-21). */
        if (b.publishRoom && b.publication) {
            try {
                var lp = b.publishRoom.localParticipant;
                var track = b.publication.track ||
                    b.publishedTrack || null;
                if (lp && track &&
                        typeof lp.unpublishTrack === "function") {
                    lp.unpublishTrack(track);
                }
            } catch (e) { /* track already gone */ }
        }
        if (b.publishedTrack &&
                typeof b.publishedTrack.stop === "function") {
            try { b.publishedTrack.stop(); } catch (e) { /* track already stopped */ }
        }
        if (b.room && typeof b.room.disconnect === "function") {
            try { b.room.disconnect(); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:12259", e); }
        }
        b.room = null; b.publishRoom = null;
        b.publishedTrack = null;
        b.scope = null; b.dest = null; b.publication = null;
        if (b.audioCtx && b.audioCtx.close) {
            try { b.audioCtx.close(); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:12263", e); }
        }
        b.audioCtx = null;
        if (typeof window !== "undefined" && window.speechSynthesis)
            window.speechSynthesis.cancel();
    }
    function toggleFacilitatorBridge(opts) {
        opts = opts || {};
        var s = ui.session;
        var b = facilitatorBridgeState();
        /* Error beside the button persists until this tap. */
        ui._facilitatorVoiceError = null;
        /* Single-flight start: auto-restart and a manual tap
           racing both spent the same single-use agent
           capability; the loser died "already used"
           (2026-12-21 23:18). */
        if (b.starting) {
            status("Starting LiveKit Sage voice…");
            renderLive(true);
            return b.starting;
        }
        if (b.on) {
            setFacilitatorBridgeWanted(s && s.code, false);
            stopFacilitatorBridge();
            agendaClockFromVoice("voice-stop");
            status("LiveKit Sage voice bridge off. " +
                "Agenda clock paused. Queued words stay " +
                "in the log.");
            renderLive(true);
            return Promise.resolve(null);
        }
        if (!livekitVoiceSelected()) {
            setVoiceButtonError("facilitator",
                (localVoiceSelected() ? "Local only" : "Discord") +
                " voice is selected — the LiveKit " +
                "Sage bridge will not start. Switch " +
                "to LiveKit voice first if you want it.");
            return Promise.resolve(null);
        }
        if (!s || !normalizeVoiceDescriptor(s.voice)) {
            setVoiceButtonError("facilitator",
                "Enable LiveKit voice first, then start the " +
                "LiveKit Sage bridge.");
            return Promise.resolve(null);
        }
        var scope = voiceScopeFor(s);
        var agentCap = ui.voiceAgentCaps && ui.voiceAgentCaps[scope];
        var ownRoom = ui.voiceRoom && ui.voiceRoom.scope === scope
            ? ui.voiceRoom.room : null;
        /* Expired/spent agent capability: reissue once via
           distributeVoiceCapabilities, then retry Start once.
           This was the 15-minute restart death: the spent cap
           was retried forever with the error at the bottom. */
        if (agentCap && agentCapStale(scope) && !opts.retried &&
                s.role === "host") {
            status("Sage pass expired — reissuing…");
            return distributeVoiceCapabilities().then(function (ok) {
                if (!ok || agentCapStale(scope)) {
                    setVoiceButtonError("facilitator",
                        "Sage pass expired and reissue " +
                        "failed. Re-enable LiveKit voice as host, " +
                        "then Start LiveKit Sage voice again.");
                    return null;
                }
                return toggleFacilitatorBridge({ retried: true });
            });
        }
        if (!agentCap && !ownRoom) {
            setVoiceButtonError("facilitator",
                "Join LiveKit voice first (or re-enable LiveKit " +
                "voice as host) so the Sage has a " +
                "LiveKit voice room " +
                "to speak into.");
            return Promise.resolve(null);
        }
        status("Starting LiveKit Sage voice bridge…");
        renderLive(true);
        // Create and resume the AudioContext synchronously inside
        // the tap: after the async join the gesture has expired
        // and the context can start suspended, silently freezing
        // every queued chunk (intermittent outbound, 2026-12-21).
        var AC0 = window.AudioContext || window.webkitAudioContext;
        if (AC0 && !b.audioCtx) {
            b.audioCtx = new AC0();
            if (b.audioCtx.state === "suspended" && b.audioCtx.resume)
                b.audioCtx.resume();
        }
        var join = agentCap
            ? loadLivekitClient().then(function (LK) {
                return voicePost(s, { action: "join_token",
                    capability: agentCap }).then(function (res) {
                    if (!res.ok) {
                        var err = new Error(res.error ||
                            "agent join refused");
                        err.code = res.code || null;
                        throw err;
                    }
                    // join_token spends the agent capability; keep the
                    // rotated one or Stop/Start can never rejoin.
                    ui.voiceAgentCapMeta =
                        ui.voiceAgentCapMeta || {};
                    if (res.capability_next) {
                        ui.voiceAgentCaps = ui.voiceAgentCaps || {};
                        ui.voiceAgentCaps[scope] = String(res.capability_next);
                        ui.voiceAgentCapMeta[scope] = {
                            expiresAt: res.expires_at ||
                                (agentCapMeta(scope) || {})
                                    .expiresAt || null,
                            issuedAt: Date.now(), spent: false
                        };
                    } else {
                        ui.voiceAgentCapMeta[scope] = {
                            expiresAt: (agentCapMeta(scope) || {})
                                .expiresAt || null,
                            issuedAt: Date.now(), spent: true
                        };
                    }
                    var room = new LK.Room({ adaptiveStream: true, dynacast: true });
                    if (LK.RoomEvent && LK.RoomEvent.Disconnected) {
                        room.on(LK.RoomEvent.Disconnected, function () {
                            var bb = facilitatorBridgeState();
                            if (!bb.on || bb.room !== room) return;
                            bb.on = false; bb.room = null;
                            bb.publishRoom = null;
                            bb.publishedTrack = null;
                            bb.publication = null; bb.dest = null;
                            agendaClockFromVoice("voice-stop");
                            if (!livekitVoiceSelected()) {
                                status((localVoiceSelected()
                                    ? "Local only" : "Discord") +
                                    " voice is selected — LiveKit " +
                                    "Sage voice stopped " +
                                    "and will not reconnect.");
                                renderLive(true);
                                return;
                            }
                            status("LiveKit Sage voice " +
                                "connection dropped — " +
                                "reconnecting…");
                            renderLive(true);
                            ui._bridgeAutoAt = 0;
                            sxTimers().setTimeout(maybeAutoVoice, 3000);
                        });
                    }
                    return room.connect(res.livekit_url, res.token)
                        .then(function () { return { LK: LK, room: room }; });
                });
              })
            : loadLivekitClient().then(function (LK) {
                return { LK: LK, room: ownRoom };
              });
        var startGen = (b._startGen = (b._startGen || 0) + 1);
        var joinBounded = Promise.race([join,
            new Promise(function (resolve, reject) {
                sxTimers().setTimeout(function () {
                    if (b._startGen === startGen) b._startGen++;
                    var err = new Error("timed out reaching LiveKit");
                    err.code = "bridge_start_timeout";
                    reject(err);
                }, 20000);
            })]);
        b.starting = joinBounded.then(function (joined) {
            if (b._startGen !== startGen) {
                if (agentCap && joined.room &&
                        joined.room.disconnect) {
                    try { joined.room.disconnect(); } catch (e) { /* disconnect best-effort */ }
                }
                var staleErr = new Error("start superseded");
                staleErr.code = "bridge_start_superseded";
                throw staleErr;
            }
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) throw new Error("WebAudio unavailable on this device");
            if (!b.audioCtx) b.audioCtx = new AC();
            if (b.audioCtx.state === "suspended" && b.audioCtx.resume)
                b.audioCtx.resume();
            b.dest = b.audioCtx.createMediaStreamDestination();
            b.room = agentCap ? joined.room : null;
            b.publishRoom = joined.room;
            b.scope = scope;
            var track = b.dest.stream.getAudioTracks()[0];
            if (track) track.enabled = true;
            b.publishedTrack = track || null;
            var opts2 = { name: "Sage" };
            if (joined.LK.Track && joined.LK.Track.Source)
                opts2.source = joined.LK.Track.Source.Microphone;
            return joined.room.localParticipant.publishTrack(track, opts2)
                .then(function (pub) {
                    b.publication = pub || null;
                    if (pub && pub.isMuted && typeof pub.unmute === "function")
                        pub.unmute();
                    b.on = true;
                    ui._providerDegrade = null;
                    setFacilitatorBridgeWanted(s.code, true);
                    agendaClockFromVoice("voice-start");
                    cueRoomStart("facilitator-voice-connected");
                    status("LiveKit Sage voice bridge on — the bound chat AI speaks into " +
                        (scope === "whole" ? "whole-room" : "subgroup") +
                        " voice via speak_to_room. Agenda clock " +
                        "running. You hear it on this device; " +
                        "typed and dictated-fallback comments " +
                        "go back to it through room_status.");
                    renderLive(true);
                    pumpFacilitatorSpeech();
                    // Join own voice muted so the host also hears the
                    // agent track as a participant (and guests' voices);
                    // local monitor covers the gap until joined.
                    if (agentCap && (!ui.voiceRoom ||
                        ui.voiceRoom.scope !== scope))
                        toggleVoice();
                    return { ok: true, scope: scope };
                });
        }).catch(function (e) {
            if (e && e.code === "bridge_start_superseded")
                return null;
            stopFacilitatorBridge();
            var code = e && e.code;
            var stale = code === "bad_capability" ||
                code === "capability_spent" ||
                /bad_capability|capability_spent|expired|spent|already used/i.test(
                    String((e && e.message) || ""));
            if (stale && agentCap && !opts.retried &&
                    s.role === "host") {
                ui.voiceAgentCapMeta = ui.voiceAgentCapMeta || {};
                ui.voiceAgentCapMeta[scope] = {
                    expiresAt: null, issuedAt: Date.now(),
                    spent: true
                };
                status("Sage pass was spent — " +
                    "reissuing and retrying once…");
                return distributeVoiceCapabilities()
                    .then(function (ok) {
                        if (!ok) {
                            setVoiceButtonError("facilitator",
                                "Sage pass spent and " +
                                "reissue failed. Re-Enable " +
                                "voice as host, then Start " +
                                "Sage voice again.");
                            return null;
                        }
                        return toggleFacilitatorBridge(
                            { retried: true });
                    });
            }
            /* Cancelled / signal-websocket connection
               (duplicate-identity kick, room disconnecting
               mid-connect, transient signaling failure):
               capability_next was stored, retry once with a
               fresh room instead of dying degraded. */
            var signalFailed = /signal connection|websocket/i.test(
                String((e && e.message) || ""));
            var quotaFailed = /\b429\b|quota|minutes|exhaust|usage limit|rate limit/i
                .test(String((e && e.message) || ""));
            if (quotaFailed) {
                setFacilitatorBridgeWanted(s && s.code, false);
                setVoiceButtonError("facilitator",
                    voiceQuotaHint(String(
                        (e && e.message) || "429")));
                noteProviderDegrade(
                    "LiveKit stopped: participant minutes " +
                    "are exhausted. Discord voice is the " +
                    "working voice service tonight.");
                return null;
            }
            if ((signalFailed || /cancelled|canceled/i.test(
                    String((e && e.message) || ""))) &&
                    !opts.retried &&
                    livekitVoiceSelected()) {
                status("Sage connection " +
                    (signalFailed ? "could not reach LiveKit" :
                        "cancelled") + " — retrying once…");
                return toggleFacilitatorBridge(
                    { retried: true });
            }
            if (signalFailed) {
                /* A saved URL/key/secret mismatch surfaces only
                   here, as an opaque websocket error (Jason,
                   2026-12-22). Open the setup disclosure so the
                   fix is in front of him, not buried. */
                ui._lkSetupDraft = ui._lkSetupDraft ||
                    { open: false, url: "", key: "",
                      secret: "", hostKey: null };
                ui._lkSetupDraft.open = true;
                setVoiceButtonError("facilitator",
                    "Sage bridge could not reach LiveKit " +
                    "after retrying. The saved LiveKit URL, API " +
                    "key, or API secret may not match — re-enter " +
                    "all three from the same LiveKit project in " +
                    "the LiveKit setup below, Save, Enable " +
                    "LiveKit voice, then Start LiveKit " +
                    "Sage voice.");
                noteProviderDegrade(
                    "LiveKit Sage voice degraded: LiveKit " +
                    "signaling unreachable — the room " +
                    "continues by text.");
                return null;
            }
            setVoiceButtonError("facilitator",
                "Sage bridge could not start: " +
                ((e && e.message) || "unknown error") +
                ". Tap Start LiveKit Sage voice to retry.");
            noteProviderDegrade(
                "LiveKit Sage voice degraded: " +
                ((e && e.message) || "unknown error") +
                " — the room continues by text.");
            return null;
        }).then(function (r) {
            b.starting = null;
            return r;
        }, function (e) {
            b.starting = null;
            throw e;
        });
        renderLive(true);
        return b.starting;
    }

        return {
            BRIDGE_WANTED_KEY: BRIDGE_WANTED_KEY,
            PRIVATE_MIX_MODES: PRIVATE_MIX_MODES,
            VOICE_HOST_KEY: VOICE_HOST_KEY,
            applyPrivateMix: applyPrivateMix,
            base64ToBytes: base64ToBytes,
            clearSentTypedAsks: clearSentTypedAsks,
            createPrivateMixer: createPrivateMixer,
            cueRoomStart: cueRoomStart,
            disableVoice: disableVoice,
            distributeVoiceCapabilities: distributeVoiceCapabilities,
            echoWorkerFacilitatorLines: echoWorkerFacilitatorLines,
            enableVoice: enableVoice,
            endPairVoice: endPairVoice,
            endPrivateHelp: endPrivateHelp,
            ensureVoicePass: ensureVoicePass,
            facilitatorBridgeState: facilitatorBridgeState,
            facilitatorBridgeWanted: facilitatorBridgeWanted,
            facilitatorDiag: facilitatorDiag,
            facilitatorTtsBuffer: facilitatorTtsBuffer,
            holdTalkVoice: holdTalkVoice,
            joinVoice: joinVoice,
            leaveVoiceRoom: leaveVoiceRoom,
            maybeAutoVoice: maybeAutoVoice,
            parkedQuestionsFromFacilitatorText: parkedQuestionsFromFacilitatorText,
            pcm16ToBuffer: pcm16ToBuffer,
            persistVoiceHost: persistVoiceHost,
            postVoice: postVoice,
            privateHelpScope: privateHelpScope,
            privateMixDispatch: privateMixDispatch,
            privateMixMode: privateMixMode,
            privateMixPriority: privateMixPriority,
            processTypedAnswers: processTypedAnswers,
            pumpFacilitatorSpeech: pumpFacilitatorSpeech,
            queueFacilitatorSpeech: queueFacilitatorSpeech,
            queueTypedAsk: queueTypedAsk,
            recordVoiceConsent: recordVoiceConsent,
            relayVoiceConsent: relayVoiceConsent,
            releaseTalkVoice: releaseTalkVoice,
            restoreVoiceHost: restoreVoiceHost,
            roomTopicContext: roomTopicContext,
            boundTopicId: boundTopicId,
            setFacilitatorBridgeWanted: setFacilitatorBridgeWanted,
            setPrivateMixMode: setPrivateMixMode,
            setVoiceMic: setVoiceMic,
            speechChunks: speechChunks,
            STEWARD_MODELS: STEWARD_MODELS,
            stewardModelChoice: stewardModelChoice,
            parseStewardByok: parseStewardByok,
            stewardByokChoice: stewardByokChoice,
            rememberedStewardByok: rememberedStewardByok,
            setStewardModelChoice: setStewardModelChoice,
            DISCORD_VOICES: DISCORD_VOICES,
            discordVoiceChoice: discordVoiceChoice,
            setDiscordVoiceChoice: setDiscordVoiceChoice,
            fetchDiscordChannels: fetchDiscordChannels,
            discordChannelsForRoom: discordChannelsForRoom,
            discordChannelChoice: discordChannelChoice,
            setDiscordChannelChoice: setDiscordChannelChoice,
            discordVoiceAllowed: discordVoiceAllowed,
            LIVEKIT_VOICES: LIVEKIT_VOICES,
            livekitVoiceChoice: livekitVoiceChoice,
            setLivekitVoiceChoice: setLivekitVoiceChoice,
            startPairVoice: startPairVoice,
            stopFacilitatorBridge: stopFacilitatorBridge,
            surfaceTopicWidget: surfaceTopicWidget,
            toggleFacilitatorBridge: toggleFacilitatorBridge,
            togglePrivateHelp: togglePrivateHelp,
            toggleVoice: toggleVoice,
            toggleVoiceMute: toggleVoiceMute,
            typedAsksForScope: typedAsksForScope,
            validVoicePass: validVoicePass,
            voiceAfterAdmission: voiceAfterAdmission,
            voiceChannelScope: voiceChannelScope,
            voiceConsentOwnVeilRevoke: voiceConsentOwnVeilRevoke,
            voiceConsentRecord: voiceConsentRecord,
            voiceConsentSeatVeiled: voiceConsentSeatVeiled,
            voiceConsentSeats: voiceConsentSeats,
            voiceConsentVanillaOk: voiceConsentVanillaOk,
            voiceConsentVeilRevoke: voiceConsentVeilRevoke,
            voiceEligible: voiceEligible,
            voiceQuotaHint: voiceQuotaHint,
            voiceTransport: voiceTransport,
            setVoiceTransport: setVoiceTransport,
            discordVoiceSelected: discordVoiceSelected,
            livekitVoiceSelected: livekitVoiceSelected,
            stopLiveKitMedia: stopLiveKitMedia
        };
    }
    var api = { create: create,
        createByokPartialCutter: createByokPartialCutter };
    if (typeof window !== "undefined") window.__SX_SENTINEL_LIVEKIT = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_LIVEKIT = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
