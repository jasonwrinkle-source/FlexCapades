/* ================================================================
   10h19-sentinel-voice-render.js — Session room, Phase 3 UI
   render seam (Voice panel, 2026-12-22): separate Discord/LiveKit voice sections (LiveKit connection, host key,
   setup disclosure), Steward brain/BYOK selector and
   status, voice controls and consent line
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var esc = deps.esc;
        var voiceScopeFor = deps.voiceScopeFor;
        var voiceConsentVanillaOk = deps.voiceConsentVanillaOk;
        var voiceButtonErrorHtml = deps.voiceButtonErrorHtml;
        var rememberedVoiceHostKey = deps.rememberedVoiceHostKey;
        var voiceRememberEnabled = deps.voiceRememberEnabled;
        var sxLocalStore = deps.sxLocalStore;
        var stewardModelChoice = deps.stewardModelChoice;
        var parseStewardByok = deps.parseStewardByok;
        var rememberedStewardByok = deps.rememberedStewardByok;
        var STEWARD_MODELS = deps.STEWARD_MODELS;
        var normalizeVoiceDescriptor = deps.normalizeVoiceDescriptor;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var facilitatorBridgeHtml = deps.facilitatorBridgeHtml;
        var voiceConsentSeatVeiled = deps.voiceConsentSeatVeiled;
        var PRIVATE_MIX_MODES = deps.PRIVATE_MIX_MODES;
        var DISCORD_VOICES = deps.DISCORD_VOICES;
        var discordVoiceChoice = deps.discordVoiceChoice;
        var discordChannelsForRoom = deps.discordChannelsForRoom ||
            function () { return []; };
        var discordChannelChoice = deps.discordChannelChoice ||
            function () { return ""; };
        var fetchDiscordChannels = deps.fetchDiscordChannels || null;
        var discordVoiceAllowed = deps.discordVoiceAllowed ||
            voiceConsentVanillaOk;
        var LIVEKIT_VOICES = deps.LIVEKIT_VOICES;
        var livekitVoiceChoice = deps.livekitVoiceChoice;
        var captionsOn = deps.captionsOn ||
            function () { return false; };

    /* The room's voice scope, not this device's default: a
       guest's own saved transport must never relabel the room
       the host is running (Jason 2026-12-26 live switch). */
    function roomVoiceScope(s) {
        if (s && s.role !== "host" && s.info &&
                ["local", "discord", "livekit"]
                    .indexOf(s.info.voiceScope) >= 0)
            return s.info.voiceScope;
        return selectedTransport();
    }
    function voiceScopeLabel(scope) {
        return scope === "local" ? "Local only voice"
            : scope === "discord" ? "Discord voice"
            : "LiveKit voice";
    }
    function selectedTransport() {
        try {
            var stored = sxLocalStore()
                .get("sxVoiceTransportDefault");
            if (stored === "discord" || stored === "livekit" ||
                    stored === "local")
                ui._voiceTransport = stored;
        } catch (e) { /* in-memory selection stands */ }
        /* Local only default (Jason, 2026-12-23);
           explicit saved Discord/LiveKit stands. */
        return ui._voiceTransport === "livekit" ||
                ui._voiceTransport === "discord"
            ? ui._voiceTransport : "local";
    }

    /* Steward worker present in the voice room (agent-<scope>
       participant subscribed/joined): it hears group voice
       and answers itself, independent of the chat facilitator
       bridge. Conflating the two made the UI say "start
       facilitator voice / not hearing" while Jason was
       hearing the Steward speak (2026-12-21 23:29). */
    function stewardWorkerPresent(s) {
        try {
            var scope = voiceScopeFor(s);
            var rp = ui.voiceRoom && ui.voiceRoom.scope === scope &&
                ui.voiceRoom.room &&
                ui.voiceRoom.room.remoteParticipants;
            var parts = rp && (typeof rp.values === "function"
                ? Array.from(rp.values()) : Object.values(rp));
            return (parts || []).some(function (part) {
                return String(part && part.identity || "") ===
                    "agent-" + scope;
            });
        } catch (e) { return false; }
    }
    /* Discord bot real state (Jason 2026-12-23 15:13):
       selection is not presence. Bot relays claimed/
       joining/joined(+hearing)/join_failed + ~20s
       heartbeat; no state or stale state says so plainly
       instead of "Using Discord voice" regardless. */
    function discordStateLine() {
        var ds = ui._discordState;
        if (!ds || !ds.state)
            return "Discord voice — waiting for bot to " +
                "claim and join";
        var stale = Date.now() - (ds.at || 0) > 45000;
        var where = ds.channel ? " " + ds.channel : "";
        var line;
        if (ds.state === "joined")
            line = "Discord voice — bot in" + where +
                (ds.hearing === true ? ", hearing"
                    : ds.hearing === false
                        ? ", hearing NOT attached"
                        : "");
        else if (ds.state === "joining")
            line = "Discord voice — bot joining" + where +
                (ds.attempt > 1
                    ? " (attempt " + ds.attempt + ")" : "");
        else if (ds.state === "join_failed")
            line = "Discord voice — bot join failed" +
                (ds.error ? " (" + ds.error + ")" : "") +
                ", retrying";
        else if (ds.state === "claimed")
            line = "Discord voice — bot claimed room, " +
                "joining";
        else line = "Discord voice — bot state: " + ds.state;
        if (stale)
            line += " (state stale — bot may be down)";
        return line;
    }
    function voiceConsentHostHtml(s, service, omitState) {
        var selected = selectedTransport();
        var allowed = selected === "discord"
            ? discordVoiceAllowed(s)
            : voiceConsentVanillaOk(s);
        if (!s || s.role !== "host" || !allowed) return "";
        /* Jason, 2026-12-22: each service's hearing line
           lives inside that service's own block — the
           LiveKit not-heard line in the LiveKit block,
           never loose below both sections. */
        if (service && service !== selected) return "";
        var bridgeOn = !!(ui.facilitatorBridge && ui.facilitatorBridge.on);
        var stewardOn = stewardWorkerPresent(s);
        var hearing = bridgeOn || stewardOn;
        if (selected === "local") {
            return ' <span data-room-voice-consent-host ' +
                'data-room-voice-consent-service="local" ' +
                'data-ui-tooltip="Local only: no Discord or ' +
                'LiveKit worker hears or speaks for this ' +
                'room.">' +
                'Local only voice — no worker hearing' +
                "</span>";
        }
        if (selected === "discord") {
            return ' <span data-room-voice-consent-host ' +
                'data-room-voice-consent-service="discord" ' +
                'data-ui-tooltip="Discord is the selected ' +
                'voice service. The Steward hears and speaks ' +
                'in the Discord voice channel; LiveKit group ' +
                'voice is not the selected service.">' +
                (omitState ? "Veiled anonymous"
                    : esc(discordStateLine()) +
                      "; Veiled anonymous") +
                "</span>";
        }
        return ' <span data-room-voice-consent-host ' +
            'data-room-voice-consent-service="livekit" ' +
            'data-ui-tooltip="' + (hearing
                ? (stewardOn && !bridgeOn
                    ? "LiveKit Steward worker is in the room and hearing LiveKit group voice; Veiled seats anonymous. Start LiveKit Sage voice only adds the bound chat AI speaking from this device."
                    : "Sage hearing LiveKit group voice; Veiled seats are heard anonymously.")
                : "No LiveKit Steward worker or LiveKit Sage bridge is hearing LiveKit group voice yet. Hold-to-talk dictation still reaches the Sage as a comment.") + '">' +
            (hearing
                ? (stewardOn && !bridgeOn
                    ? "LiveKit Steward hearing group voice; Veiled anonymous (LiveKit Sage bridge off)"
                    : "Sage hearing LiveKit group voice; Veiled anonymous")
                : "LiveKit group voice not being heard yet — hold-to-talk dictation still reaches the Sage") +
            "</span>";
    }
    function voiceEnableButtonHtml(reEnable) {
        return '<button type="button" class="action-btn" data-room-voice-enable ' +
            'title="Turn on LiveKit voice under the host account">' +
            (reEnable ? "Re-enable LiveKit voice"
                : "Enable LiveKit voice") + '</button>' +
            voiceButtonErrorHtml("enable");
    }
    /* LiveKit setup draft (Jason, 2026-12-22): the panel
       re-renders on tab change, which rebuilt this disclosure
       closed with blank fields and lost what he was typing.
       Draft + open state live in memory on ui only — the API
       secret is never written to storage, and setupVoice
       clears it from the draft on submit. Eye toggles show/
       hide the masked fields; reveal state also survives
       re-render. */
    function lkSetupDraft() {
        if (!ui._lkSetupDraft)
            ui._lkSetupDraft = { open: false, url: "",
                key: "", secret: "", hostKey: null };
        return ui._lkSetupDraft;
    }
    function voiceRevealBtn(which, shown, label) {
        return '<button type="button" class="action-btn" ' +
            'data-room-voice-reveal="' + which + '" ' +
            'aria-pressed="' + (shown ? "true" : "false") + '" ' +
            'aria-label="' + (shown ? "Hide " : "Show ") + label + '" ' +
            'title="' + (shown ? "Hide " : "Show ") + label + '">' +
            /* pointer-events:none (Jason, 2026-12-22): card
               dispatch matches the click target itself, so a
               click landing on the eyeball SVG never matched
               the button and reveal did nothing. */
            '<svg width="18" height="18" viewBox="0 0 24 24" ' +
            'style="pointer-events:none" ' +
            'fill="none" stroke="currentColor" stroke-width="2" ' +
            'aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/>' +
            '<circle cx="12" cy="12" r="3"/>' +
            (shown ? '<line x1="3" y1="21" x2="21" y2="3"/>' : "") +
            '</svg></button>';
    }
    /* Discord and LiveKit are peer voice services (Jason,
       2026-12-22): separate labeled sections, one selected
       service for the facilitator/Steward assignment. Discord
       is not a backup and its controls do not live inside the
       LiveKit setup. State lives on ui._voiceTransport, read
       by the livekit module's relay; no new cross-module dep. */
    function voiceServiceButtonHtml(service, label, on, tip) {
        return '<button type="button" class="action-btn' +
            (on ? " primary" : "") +
            '" data-room-voice-transport="' + service +
            '" aria-pressed="' + (on ? "true" : "false") + '"' +
            (on ? " disabled" : "") +
            ' data-ui-tooltip="' + tip + '">' + label +
            '</button>';
    }
    /* Voice selectors, both paths (Jason, 2026-12-22
       22:54): ONE shared row above the Discord/LiveKit
       service blocks, equally prominent labeled Discord
       and LiveKit Facilitator + Steward selects — never
       buried in one service card looking Discord-only.
       Female voices only; next spoken line. */
    function voicePickerHtml(service, voices, cur) {
        if (!voices || !cur) return "";
        function picker(role, label) {
            return '<label data-room-voice-picker ' +
                'data-ui-tooltip="' + service + ' ' + label +
                ' voice (female voices). Applies to the ' +
                'next spoken line.">' + label + ' <select ' +
                'data-room-' + service.toLowerCase() +
                '-voice="' + role + '">' +
                voices.map(function (v) {
                    return '<option value="' + esc(v[0]) +
                        '"' + (v[0] === cur[role]
                            ? " selected" : "") + '>' +
                        esc(v[1]) + '</option>'; }).join("") +
                '</select></label>';
        }
        return '<span data-room-' +
            service.toLowerCase() + '-voices ' +
            'data-room-voice-voices>' +
            picker("facilitator", "Sage") +
            picker("steward", "Steward") + '</span>';
    }
    function discordVoicePickerHtml() {
        return voicePickerHtml("Discord", DISCORD_VOICES,
            typeof discordVoiceChoice === "function"
                ? discordVoiceChoice() : null);
    }
    function livekitVoicePickerHtml() {
        return voicePickerHtml("LiveKit", LIVEKIT_VOICES,
            typeof livekitVoiceChoice === "function"
                ? livekitVoiceChoice() : null);
    }
    function voiceVoicesRowHtml() {
        if (selectedTransport() === "local") return "";
        var discord = selectedTransport() === "discord";
        return '<span data-room-voice-voices-row>' +
            '<strong tabindex="0" data-ui-tooltip="' +
            'Sage + Steward voices, either path; ' +
            'options shown for the selected service. ' +
            'Next spoken line.">Voices</strong>' +
            (discord ? discordVoicePickerHtml()
                : livekitVoicePickerHtml()) + '</span>';
    }
    /* One compact segmented service selector (Jason,
       2026-12-22 22:55): no two spelled-out parallel
       Discord/LiveKit blocks to balance — only the
       selected path's setup renders beneath it. */
    function voiceServiceSelectorHtml() {
        var selected = selectedTransport();
        return '<span data-room-voice-service-selector ' +
            'role="group" aria-label="Voice service">' +
            voiceServiceButtonHtml("local", "Local only",
                selected === "local",
                "No Discord or LiveKit worker; local " +
                "dictation and text on this device.") +
            voiceServiceButtonHtml("discord", "Discord",
                selected === "discord",
                "Discord voice channel.") +
            voiceServiceButtonHtml("livekit", "LiveKit",
                selected === "livekit",
                "In-app LiveKit voice.") +
            '</span>';
    }
    function localVoiceHtml(s, showConsent) {
        return '<span data-room-voice-local-setup>' +
            '<span role="status">Local only — no Discord ' +
            'or LiveKit worker hears or speaks for this ' +
            'room. Local dictation and text still work.' +
            (showConsent
                ? voiceConsentHostHtml(s, "local") : "") +
            '</span></span>';
    }
    /* Easy Discord join (Jason, 2026-12-22: button
       preferred; QR removed 23:48 since the button is
       there): one-tap Join button only. Link relayed by
       the bot on claim (invite, else member channel
       link); until it lands, no dead button is shown. */
    function discordInviteFor(s) {
        var inv = ui._discordInvite ||
            (s && s.info && s.info.discordInvite) || null;
        if ((!inv || !inv.url) && (!s || s.role === "host")) {
            try {
                var raw = sxLocalStore().get("sxDiscordInvite.v1");
                if (raw) {
                    var rec = JSON.parse(raw);
                    if (rec && rec.url &&
                        (!rec.ts || Date.now() - Number(rec.ts) <= 24 * 3600 * 1000)) {
                        inv = { url: String(rec.url),
                            channel: String(rec.channel || "").slice(0, 80) };
                    }
                }
            } catch (e) { /* memory invite only */ }
        }
        var url = String(inv && inv.url || "");
        if (!/^https:\/\/(discord\.com|discord\.gg)\//.test(url))
            return null;
        return { url: url,
            channel: String(inv.channel || "").slice(0, 80) };
    }
    /* Join this Discord channel (Jason 2026-12-26): visible
       on host and phones whenever the room scope is Discord,
       deep-linking the bot-relayed channel/invite URL. Before
       the bot relays the link, the button still shows, waiting
       — a missing button reads as a broken room. */
    function discordJoinHtml(s) {
        if (s && roomVoiceScope(s) !== "discord") return "";
        var inv = discordInviteFor(s);
        if (!inv) {
            var dsWait = ui._discordState;
            var failNote = dsWait && dsWait.state === "join_failed" && dsWait.error
                ? " (" + esc(dsWait.error) + ")" : "";
            return '<span data-room-discord-join ' +
                'style="display:flex;align-items:center;' +
                'gap:.6rem;flex-wrap:wrap">' +
                '<button type="button" class="action-btn" ' +
                'data-room-discord-join-waiting disabled ' +
                'data-ui-tooltip="The bot is not in the ' +
                'Discord voice channel yet; this button ' +
                'becomes the join link when the bot joins ' +
                'and relays the channel link.">' +
                'Join this Discord channel — bot not in ' +
                'the channel yet\u2026</button>' +
                '<span role="status">The bot is not in ' +
                'the Discord voice channel yet (no channel ' +
                'assignment relayed).' + failNote +
                ' This becomes the join ' +
                'link when the bot joins and relays it.' +
                '</span></span>';
        }
        return '<span data-room-discord-join ' +
            'style="display:flex;align-items:center;' +
            'gap:.6rem;flex-wrap:wrap">' +
            '<a class="action-btn primary" ' +
            'data-room-discord-join-btn href="' +
            esc(inv.url) + '" target="_blank" ' +
            'rel="noopener" data-ui-tooltip="Open Discord ' +
            'and join the voice channel the Steward is in' +
            (inv.channel ? " (" + esc(inv.channel) + ")" : "") +
            '">Join this Discord channel' +
            (inv.channel ? " (" + esc(inv.channel) + ")" : "") +
            '</a></span>';
    }
    /* Single-QR Discord prompt (Jason, 2026-12-23): shown to
       a guest only after they joined the room from a QR that
       carried voice=discord (Discord selected on the host).
       Dismissing it, or joining without the QR, leaves the
       Stager Join Discord voice button above as the fallback
       — that button is kept, not replaced. */
    function discordQrPromptHtml(s) {
        var p = ui._discordQrPrompt;
        if (!s || s.role === "host" || !p || !p.joined ||
                p.dismissed || p.code !== s.code) return "";
        try {
            if (sxLocalStore().get(
                    "sxDiscordQrPromptDismissed." + s.code))
                return "";
        } catch (e) { /* in-memory dismissal stands */ }
        var url = String(p.url || "");
        var valid = /^https:\/\/(discord\.com|discord\.gg)\//
            .test(url);
        return '<section data-room-discord-qr-prompt ' +
            'role="status" aria-live="polite" ' +
            'style="display:flex;align-items:center;' +
            'gap:.6rem;flex-wrap:wrap;margin:8px 0">' +
            '<span><strong>Discord voice is selected ' +
            'for this room.</strong> You are in the room — ' +
            'now open Discord voice' +
            (p.channel ? " (" + esc(p.channel) + ")" : "") +
            '. The room stays open here.</span>' +
            (valid
                ? '<a class="action-btn primary" ' +
                  'data-room-discord-qr-join-btn href="' +
                  esc(url) + '" target="_blank" ' +
                  'rel="noopener">Join this Discord channel</a>'
                : '<span>Ask the host for the Join ' +
                  'Discord voice button in Stager.</span>') +
            '<button type="button" class="action-btn" ' +
            'data-room-discord-qr-dismiss>Not now</button>' +
            '</section>';
    }
    /* Live Discord room picker (Jason 2026-12-26):
       lists the guild's live voice and stage channels synced by
       the bot. Vanilla maps show standard (non-18+) channels
       only (default General); SexCapades maps show 18+ channels
       only (default nsfw-voice). Stage channels (e.g.
       townhall-indabas) are labeled (Stage). */
    function discordChannelPickerHtml(s) {
        if (typeof fetchDiscordChannels === "function" &&
                (!ui._discordChannels ||
                 Date.now() - (ui._discordChannels.at || 0) > 60000)) {
            fetchDiscordChannels(s);
        }
        var channels = discordChannelsForRoom(s);
        var cur = discordChannelChoice(s);
        var isAdult = !voiceConsentVanillaOk(s) &&
            discordVoiceAllowed(s);
        if (!channels.length) {
            var loaded = !!(ui._discordChannels &&
                ui._discordChannels.at);
            return '<span data-room-discord-channel-picker ' +
                'role="status">' +
                (loaded
                    ? (isAdult
                        ? "Discord room: no 18+ voice channel " +
                          "reported yet (check Discord bot)."
                        : "Discord room: General (waiting for " +
                          "bot channel list).")
                    : "Discord room: loading available " +
                      "channels\u2026") +
                '</span>';
        }
        var optsHtml = channels.map(function (c) {
            var label = String(c.name || "") +
                (c.nsfw ? " (18+)" : "") +
                (c.kind === "stage" ? " (Stage)" : "");
            return '<option value="' + esc(c.id) + '"' +
                (c.id === cur ? " selected" : "") + '>' +
                esc(label) + '</option>';
        }).join("");
        return '<label data-room-discord-channel-picker ' +
            'style="display:inline-flex;align-items:center;' +
            'gap:.4rem" data-ui-tooltip="' +
            (isAdult
                ? "18+ (age-restricted) Discord voice channels " +
                  "only — SexCapades rooms never join non-18+ " +
                  "channels."
                : "Available Discord voice and stage channels " +
                  "for this map (18+ channels are hidden on " +
                  "vanilla maps).") +
            '">Discord room <select data-room-discord-channel>' +
            optsHtml + '</select></label>';
    }
    /* Compact (Jason, 2026-12-22): the Discord card was
       mostly repeated prose wasting the panel. One head
       row, one guidance line, the two voice pickers;
       detail lives in tooltips. */
    function discordBackupHtml(s, showConsent) {
        return '<span data-room-voice-discord-setup>' +
            discordChannelPickerHtml(s) +
            '<span data-room-voice-discord-guidance ' +
            'role="status" data-ui-tooltip="Typed asks ' +
            'and steering still work in this app.">' +
            'Join the Discord voice channel — Steward ' +
            'hears/speaks there.' +
            (showConsent
                ? voiceConsentHostHtml(s, "discord") : "") +
            '</span>' + discordJoinHtml(s) + '</span>';
    }
    /* Voice setup + selectors live in Stager (Jason,
       2026-12-22: setup and selector together, both in
       Stager; Session keeps only the Discord/LiveKit
       toggle). opts.stager appends the shared Steward
       brain incl. BYOK provider/model/Manage AI key, so
       Stager is the one setup home. */
    function voiceSetupHtml(reEnable, omitEnable,
            livekitBridgeHtml, s, showConsent, opts) {
        /* Audience (Jason 2026-12-26): voice scope is set by
           the room connection, never switched or configured
           by guests. In a live room a non-host sees only the
           room's scope and, on Discord, the join button. */
        if (s && s.role && s.role !== "host") {
            var ascope = roomVoiceScope(s);
            return ' <span data-room-voice-setup ' +
                'data-room-voice-audience ' +
                'data-room-voice-scope="' + ascope + '">' +
                '<span role="status">' +
                voiceScopeLabel(ascope) + ' for this room' +
                (ascope === "local"
                    ? " \u2014 no Discord or LiveKit worker; " +
                      "local dictation and text still work."
                    : ascope === "discord"
                    ? " \u2014 join the channel below."
                    : " \u2014 the host enables it here.") +
                '</span>' +
                (ascope === "discord"
                    ? discordJoinHtml(s) : "") + '</span>';
        }
        var remembered = rememberedVoiceHostKey();
        var remember = voiceRememberEnabled();
        var draft = lkSetupDraft();
        var reveal = ui._voiceReveal || (ui._voiceReveal = {});
        var hostKeyVal = draft.hostKey != null
            ? draft.hostKey : remembered;
        var buttonsHtml =
            '<span data-room-voice-key-buttons ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem">' +
            (remembered ? '<button type="button" class="action-btn" data-room-voice-key-forget ' +
                'title="Remove the remembered host voice key from this device">Forget host voice key</button>' : "") +
            '<button type="button" class="action-btn" data-room-voice-setup-submit ' +
            'title="Saves your LiveKit details encrypted on the server and gives you a host voice key, shown once">Save LiveKit &amp; get host key</button>' ;
        var livekitOn = selectedTransport() === "livekit";
        return ' <span data-room-voice-setup ' +
            'style="display:block;width:100%;box-sizing:border-box">' +
            voiceServiceSelectorHtml() +
            voiceVoicesRowHtml() +
            (livekitOn ? '<span data-room-voice-livekit-setup>' +
            (showConsent
                ? voiceConsentHostHtml(s, "livekit") : "") +
            (livekitBridgeHtml || "") : "") +
            (livekitOn ?
            /* Jason 2026-12-22: LiveKit connection is a plain
               header row, no disclosure; Remember lives in
               that header beside Enable. */
            '<span data-room-voice-lk-header ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem" ' +
            'data-ui-tooltip="Host voice key and your LiveKit project details. Guests never see these.">' +
            '<span>LiveKit connection</span>' +
            (omitEnable
                ? '<span data-room-voice-enabled ' +
                  'data-ui-tooltip="LiveKit voice is on for ' +
                  'this room under the host account.">' +
                  'LiveKit voice enabled ' +
                  '\u2713</span>'
                : voiceEnableButtonHtml(reEnable)) +
            '</span>' +
            (reEnable ? '<span data-room-voice-key-lost data-ui-tooltip="LiveKit voice is on for this room, but this host device no longer holds the host voice session. Re-enable LiveKit voice with your host voice key, or regenerate one from your LiveKit details.">Host voice session lost on this device.</span>' : "") +
            /* Jason 2026-12-22: the masked host key does not
               need the whole panel width, and the field should
               say what it is even when filled. */
            '<span data-room-voice-key-row ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem">' +
            '<label data-room-voice-key-label ' +
            'style="display:flex;align-items:center;gap:.5rem;flex:0 1 26rem;max-width:100%">' +
            '<span>Host voice key</span>' +
            '<input type="text" data-room-voice-key ' +
            'name="capades-voice-host-key" autocomplete="off" value="' + esc(hostKeyVal) + '" ' +
            'style="flex:0 1 18rem;width:18rem;max-width:100%;min-width:12rem' +
            (reveal.host ? "" : ";-webkit-text-security:disc") +
            '" placeholder="Paste host voice key" ' +
            'aria-label="Host voice key" title="Church/host voice account key. Guests never see it; they just scan and join."></label>' +
            voiceRevealBtn("host", !!reveal.host,
                "host voice key") +
            buttonsHtml + '</span>' +
            '<details data-room-voice-lk-setup' +
            (draft.open ? " open" : "") + '><summary title="No server access needed: paste your own LiveKit project details once">' + (reEnable ? "Regenerate host key with your LiveKit" : "Set up LiveKit voice") + '</summary>' +
            /* Jason 2026-12-22: LiveKit setup fields in one
               row, not a column (wraps only when narrow). */
            '<span data-room-voice-lk-setup-row ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem">' +
            '<input type="text" data-room-voice-lk-url autocomplete="off" value="' + esc(draft.url) + '" placeholder="wss://your-project.livekit.cloud" aria-label="LiveKit WebSocket URL" style="flex:2 1 16rem;min-width:0">' +
            '<input type="text" data-room-voice-lk-key autocomplete="off" value="' + esc(draft.key) + '" placeholder="LiveKit API key" aria-label="LiveKit API key" style="flex:1 1 11rem;min-width:0">' +
            '<input type="' + (reveal.secret ? "text" : "password") + '" data-room-voice-lk-secret autocomplete="new-password" value="' + esc(draft.secret) + '" placeholder="LiveKit API secret" aria-label="LiveKit API secret" style="flex:1 1 11rem;min-width:0">' +
            voiceRevealBtn("secret", !!reveal.secret,
                "LiveKit API secret") +
            '<span data-room-voice-key-once hidden><input type="text" readonly data-room-voice-key-out aria-label="Your host voice key, shown once">' +
            '<button type="button" class="action-btn" data-room-voice-key-copy>Copy host key</button></span>' +
            '</span>' +
            /* Jason 2026-12-22: Forget + Save on one line
               inside the setup disclosure. */
            '<span data-room-voice-remember-row ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem">' +
            '<label title="Stores only the Capades host voice key on this device. Your LiveKit API secret is never stored here.">' +
            '<input type="checkbox" data-room-voice-remember' + (remember ? " checked" : "") +
            '> Remember host voice key on this device</label></span>' +
            '</span></details></span>'
                : selectedTransport() === "local"
                    ? localVoiceHtml(s, showConsent)
                    : discordBackupHtml(s, showConsent)) +
            (opts && opts.stager &&
                    selectedTransport() !== "local"
                ? stewardModelHtml(s && s.role === "host"
                    ? s : { role: "host" }) +
                  (!s || s.role !== "host"
                    ? ' <span data-room-voice-stager-note ' +
                      'role="status">Voices save on this ' +
                      'device now; ' +
                      'Save/Enable LiveKit need a started ' +
                      'room.</span>' : "")
                : "") +
            '</span>';
    }
    function voiceHostSessionLost(s, v) {
        /* The host secret lives only in memory (set at Enable).
           Refresh / room restore / leave-and-return brings back
           the voice descriptor from room info but not the
           secret, so the host cannot issue passes — and the
           setup/regenerate controls must come back with it
           (Jason, 2026-12-21). */
        return !!(s && s.role === "host" && v &&
            !(typeof ui !== "undefined" && ui.voiceHost &&
              ui.voiceHost.sessionId === v.sessionId && ui.voiceHost.secret));
    }
    /* BYOK broker indication (Jason 2026-12-22): like the
       Scribe/Setter boxes, say whether the key is being
       fetched from / held by the ai-keys broker. */
    function stewardByokStatusText(prov) {
        var st = ui._stewardByokBroker;
        var core = window.SX && window.SX.sxAiByokCore;
        var name = core ? core.getProviderDisplayName(prov)
            : prov;
        if (!st || st.prov !== prov)
            return "Checking ai-keys broker for your " +
                name + " key\u2026";
        if (st.state === "checking")
            return "Checking ai-keys broker for your " +
                name + " key\u2026";
        if (st.state === "ok") {
            var have = Object.keys(st.keys || {})
                .filter(function (k) { return st.keys[k]; })
                .map(function (k) { return core
                    ? core.getProviderDisplayName(k) : k; });
            return "Broker keys on this device: " +
                (have.length ? have.join(", ") : name) +
                " (ai-keys.capades.io)."; }
        if (st.state === "missing")
            return "No " + name + " key in your ai-keys" +
                " broker \u2014 use Manage AI key.";
        return "AI key broker could not be reached.";
    }
    function stewardByokProbe(prov) {
        var core = window.SX && window.SX.sxAiByokCore;
        if (!core || !core.sxBrokerStatus) return;
        var st = ui._stewardByokBroker;
        if (st && st.prov === prov &&
                (st.state === "checking" ||
                 Date.now() - st.at < 15000)) return;
        ui._stewardByokBroker = { prov: prov,
            state: "checking", at: Date.now() };
        var done = function (state, keys) {
            ui._stewardByokBroker = { prov: prov,
                state: state, keys: keys || {},
                at: Date.now() };
            document.querySelectorAll(
                "[data-room-steward-byok-status]")
                .forEach(function (el) {
                    el.textContent =
                        stewardByokStatusText(prov); });
        };
        (core.sxMigrateLocalKeysToBroker
            ? core.sxMigrateLocalKeysToBroker()
            : Promise.resolve())
        .then(function () {
            return core.sxBrokerStatus(true); })
        .then(function (status) {
            done(!status ? "down"
                : status.hasKey && status.hasKey[prov]
                ? "ok" : "missing",
                status && status.hasKey); })
        .catch(function () { done("down"); });
    }
    function stewardModelHtml(s) {
        /* Jason 2026-12-26 12:29-12:30 CST: rip the
           Steward brain out of the UI/default path.
           Steward is voice transport (ears/mouth) plus
           dumb fallback waker only; the facilitator is
           the one AI. Brain code below stays dormant,
           reactivatable if MCP events support fails. */
        if (!s || s.role !== "host") return "";
        return ' <span data-room-steward-transport-note ' +
            'data-room-voice-shared-controls role="status">' +
            '<strong>Steward: voice transport</strong> ' +
            'Ears and mouth for the Sage, plus ' +
            'fallback wake relay. No separate brain, ' +
            'provider or model — the Sage ' +
            'is the one AI in the room. BYOK keys ' +
            'still serve ears (transcription) and ' +
            'voice (speech). ' +
            '<button type="button" class="action-btn" ' +
            'data-room-steward-byok-manage ' +
            'data-ui-tooltip="Add, replace, or clear ' +
            'provider keys in the shared ai-keys ' +
            'broker — for transcription and speech, ' +
            'not a Steward brain.">Manage AI key' +
            '</button></span>';
        if (!STEWARD_MODELS) return "";
        var cur = stewardModelChoice();
        var known = STEWARD_MODELS.some(function (m) {
            return m[0] === cur; });
        var sel = known ? cur : "__custom__";
        var opts = STEWARD_MODELS.map(function (m) {
            return '<option value="' + esc(m[0]) + '"' +
                (m[0] === sel ? " selected" : "") + '>' +
                esc(m[1]) + '</option>'; }).join("");
        var byok = parseStewardByok(cur);
        var byokHtml = "";
        /* Jason 2026-12-22: Manage AI key + broker indication
           must be visible before BYOK is selected, not only
           after — otherwise there is no sign the ai-keys
           provider is functioning at all. */
        var core = window.SX && window.SX.sxAiByokCore;
        var provs = core ? Object.keys(core.PROVIDER_CONFIG)
            : ["gemini"];
        var savedProv = null;
        try { savedProv = sxLocalStore().get("sx_ai_provider"); }
        catch (e) { /* gemini default below */ }
        var remembered = rememberedStewardByok();
        var prov = byok && provs.includes(byok.provider)
            ? byok.provider
            : (remembered &&
                    provs.includes(remembered.provider)
                ? remembered.provider
                : (savedProv && provs.includes(savedProv)
                    ? savedProv : "gemini"));
        if (true) { /* Jason 2026-12-26: provider/model always visible, independent of facilitator bind */
            var models = core
                ? core.PROVIDER_CONFIG[prov].defaultModels.slice()
                : [];
            var pickModel = byok && byok.provider === prov
                ? byok.model
                : (remembered &&
                        remembered.provider === prov
                    ? remembered.model : null);
            if (pickModel && !models.includes(pickModel))
                models.unshift(pickModel);
            byokHtml = ' <label data-ui-tooltip="Provider whose key is stored in your ai-keys broker. Generation runs in this browser through the broker; the key never leaves it.">Provider ' +
                '<select data-room-steward-byok-provider>' +
                provs.map(function (pv) {
                    return '<option value="' + esc(pv) + '"' +
                        (pv === prov ? " selected" : "") + '>' +
                        esc(core.getProviderDisplayName(pv)) +
                        '</option>'; }).join("") +
                '</select></label>' +
                ' <label data-ui-tooltip="Model variant for the chosen provider, billed to your broker key.">Model ' +
                '<select data-room-steward-byok-model>' +
                models.map(function (md) {
                    return '<option value="' + esc(md) + '"' +
                        (md === pickModel
                            ? " selected" : "") + '>' +
                        esc(md) + '</option>'; }).join("") +
                '</select></label>';
        }
        byokHtml += ' <button type="button" class="action-btn"' +
            ' data-room-steward-byok-manage' +
            ' data-ui-tooltip="Add, replace, or clear your' +
            ' provider key in the shared ai-keys broker —' +
            ' same dialog as Scribe and Setter.">Manage' +
            ' AI key</button>' +
            /* Key status on its own line (Jason,
               2026-12-23 00:33). */
            ' <span data-room-steward-byok-status' +
            ' role="status" style="display:block">' +
            esc(stewardByokStatusText(prov)) + '</span>';
        stewardByokProbe(prov);
        if (core && core.populateModelOptions &&
                (prov === "openrouter" ||
                 prov === "gemini")) {
            setTimeout(function () {
                document.querySelectorAll(
                    "[data-room-steward-byok-model]")
                .forEach(function (selEl) {
                    var keep = selEl.value;
                    core.populateModelOptions(selEl, "",
                        prov).then(function () {
                        if (keep && selEl.querySelector(
                            'option[value="' + keep + '"]'))
                            selEl.value = keep; }); });
            }, 0);
        }
        return ' <span data-room-steward-model-wrap data-room-voice-shared-controls>' +
            '<strong>Shared Steward brain</strong> ' +
            '<span data-room-voice-shared-note>Applies to ' +
            'whichever voice service is selected. ' +
            'Independent of the Sage bind — a ' +
            'ChatGPT Sage does not change the ' +
            'Steward brain; pick its provider and ' +
            'model here.</span> ' +
            '<label data-ui-tooltip="Brain the voice Steward thinks with in Discord or LiveKit in this room — not the local chat AI. Inference models draw the shared LiveKit credit; BYOK generates in this browser through your ai-keys broker with its stored keys. Applies to the next Steward reply.">Steward brain ' +
            '<select data-room-steward-model>' + opts +
            '</select></label>' + byokHtml + '</span>';
    }
    /* Session keeps live status only (Jason,
       2026-12-23, reaffirmed 2026-12-26 12:39):
       Local/Discord/LiveKit selector buttons duplicate
       Stager and confuse — removed here; voice scope
       choice's one home is the Stager host control.
       Session shows which service is live, hearing/
       consent line, LiveKit facilitator bridge, and
       Join this Discord channel when scope is Discord
       (host and audience). */
    function voiceSessionToggleHtml(s) {
        var discordOn = roomVoiceScope(s) === "discord";
        var localOn = roomVoiceScope(s) === "local";
        return ' <span data-room-voice-controls ' +
            'data-room-voice-session-toggle>' +
            '<span role="status" data-room-voice-service-status ' +
            'data-ui-tooltip="Voice scope for this room. ' +
            'The host switches it live in Stager ' +
            '\u2192 Voice setup, without a new room.">' +
            (localOn ? "Local only voice"
                : discordOn ? esc(discordStateLine())
                : "Using LiveKit voice") + "</span>" +
            /* Captions beside Use LiveKit voice, LiveKit
               context only (Jason, 2026-12-23 00:25):
               captions are a LiveKit surface; hidden
               while Discord is selected. One home —
               removed from hold-to-talk floor row. */
            (!discordOn && !localOn
                ? '<button type="button" class="action-btn' +
                  (captionsOn() ? " primary" : "") +
                  '" data-conv-captions-toggle aria-pressed="' +
                  (captionsOn() ? "true" : "false") +
                  '" data-ui-tooltip="Captions: verbatim text ' +
                  'with speaker label only; a Veiled speaker ' +
                  'is a participant. ' +
                  'Works without joining voice. ' +
                  'Preference stays on this device.">' +
                  (captionsOn() ? "Captions on" : "Captions") +
                  "</button>" : "") +
            (discordOn ? discordJoinHtml(s) : "") +
            /* One status line (Jason 2026-12-26 14:11):
               the service status above already carries the
               Discord state; consent adds only Veiled. */
            voiceConsentHostHtml(s, null, discordOn) +
            ((s.role === "host" && ui._byokRelayStale)
                ? ' <span role="status" ' +
                  'data-room-byok-relay-stale>Host browser ' +
                  'not answering the BYOK relay — keep this ' +
                  'tab open and focused, or replies time ' +
                  'out.</span>' : "") +
            facilitatorBridgeHtml(s) +
            ' <span data-room-voice-setup-hint ' +
            'data-ui-tooltip="LiveKit connection/host key, ' +
            'Sage + Steward voice selectors, and ' +
            'voice transport for the Sage.">Setup &amp; voices: Stager ' +
            '\u2192 Voice setup</span></span>';
    }
    function voiceHtml(s, surface) {
        var controls = surface === "controls";
        var v = normalizeVoiceDescriptor(s && s.voice);
        var scope = voiceScopeFor(s);
        if (s && s.role === "host" && !v) {
            if (!controls) return "";
            return voiceSessionToggleHtml(s);
        }
        if (!v || !scope) {
            /* Guest with no LiveKit descriptor still sees the
               room's scope and its live changes. */
            if (s && s.role !== "host" && s.info &&
                    ["local", "discord", "livekit"]
                        .indexOf(s.info.voiceScope) >= 0)
                return ' <span data-room-voice ' +
                    'data-room-voice-scope="' +
                    s.info.voiceScope + '"><span role="status">' +
                    voiceScopeLabel(s.info.voiceScope) +
                    ' for this room' +
                    (s.info.voiceScope === "local"
                        ? " — no Discord or LiveKit worker; " +
                          "local dictation and text still work."
                        : s.info.voiceScope === "discord"
                        ? " — join the channel below."
                        : " — the host enables it here.") +
                    '</span>' +
                    (s.info.voiceScope === "discord"
                        ? discordJoinHtml(s) : "") +
                    '</span>';
            return "";
        }
        if (controls) {
            if (s.role !== "host" &&
                    !isBreakoutFacilitator(s)) return "";
            return s.role === "host"
                ? voiceSessionToggleHtml(s)
                : ' <span data-room-voice-controls>' +
                  '<section data-room-voice-service=' +
                  '"livekit" aria-label="LiveKit voice ' +
                  'controls"><strong>LiveKit voice</strong> ' +
                  facilitatorBridgeHtml(s) +
                  '</section></span>';
        }
        var joined = !!(typeof ui !== "undefined" && ui.voiceRoom &&
            ui.voiceRoom.scope === scope);
        /* One button, one status (Jason 2026-12-26 14:11):
           the host Session already renders the voice-controls
           block (status + Join Discord) above; the main/
           audience surface must not repeat either for the
           host. Guests/co-hosts keep this as their one home. */
        if (s.role === "host" &&
                (roomVoiceScope(s) === "local" ||
                 roomVoiceScope(s) === "discord") && !joined)
            return "";
        if (roomVoiceScope(s) === "local" && !joined) {
            return ' <span data-room-voice ' +
                'data-room-voice-local-selected>' +
                '<span role="status">Local only voice ' +
                'selected — no Discord or LiveKit worker ' +
                'for this room.</span> ' +
                voiceButtonErrorHtml("join") + '</span>';
        }
        if (roomVoiceScope(s) === "discord" && !joined) {
            return ' <span data-room-voice ' +
                'data-room-voice-discord-selected>' +
                '<span role="status">Discord voice selected ' +
                '— LiveKit voice is off for this room.</span> ' +
                discordJoinHtml(s) +
                voiceButtonErrorHtml("join") + '</span>';
        }
        var label = scope === "whole"
            ? "LiveKit whole-room voice"
            : "LiveKit subgroup voice";
        return ' <span data-room-voice><button type="button" class="action-btn' +
            (joined ? " primary" : "") + '" data-room-voice-toggle ' +
            'data-ui-tooltip="LiveKit control: join or leave ' + label + ' on this device. ' +
            'Speaking to the group means the Sage hears you ' +
            'too, so it does not talk over you — there is no ' +
            'separate AI-hearing switch. Veiled seats are heard ' +
            'anonymously. For a private word, use a side ' +
            'conversation instead of group voice.">' +
            (joined ? "Leave LiveKit voice" : scope === "whole"
                ? "Join LiveKit whole-room"
                : "Join LiveKit subgroup") + '</button>' +
            (joined ? '<button type="button" class="action-btn" data-room-voice-mute>' +
                (ui.voiceRoom.muted ? "Unmute LiveKit" : "Mute LiveKit") + '</button>' : "") +
            ((selectedTransport() === "livekit" ||
                    ui.voiceHelp) &&
                voiceConsentVanillaOk(s) && s.admitted &&
                !voiceConsentSeatVeiled(s, s.me)
                ? ' <button type="button" class="action-btn' +
                    (ui.voiceHelp ? " primary" : "") +
                    '" data-room-voice-help title="Private LiveKit voice ' +
                    'about the interface, just you and the AI. ' +
                    'The room cannot hear it.">' +
                    (ui.voiceHelp ? "End private LiveKit voice"
                        : "Private LiveKit voice") + '</button>' +
                    (ui.voiceHelp && ui.voiceHelp.mixer
                        ? ' <span data-room-voice-mix title="Private ' +
                          'with AI — room ' +
                          (ui.voiceHelp.mixer.state.priority ? "full (priority)"
                              : ui.voiceHelp.mixer.state.mode === "isolate" ? "muted"
                              : ui.voiceHelp.mixer.state.mode === "follow" ? "full"
                              : "ducked") + '">' +
                          PRIVATE_MIX_MODES.map(function (m) {
                              return '<button type="button" class="action-btn' +
                                  (ui.voiceHelp.mixer.state.mode === m ? " primary" : "") +
                                  '" data-room-voice-mix-mode="' + m + '">' +
                                  m.charAt(0).toUpperCase() + m.slice(1) +
                                  '</button>';
                          }).join("") +
                          (ui.voiceHelp.mixer.state.priority
                              ? '<button type="button" class="action-btn primary" ' +
                                'data-room-voice-mix-resume>Resume private voice</button>'
                              : "") + '</span>'
                        : "") : "") +
            voiceButtonErrorHtml("join") + '</span>';
    }
        return {
            stewardWorkerPresent: stewardWorkerPresent,
            voiceConsentHostHtml: voiceConsentHostHtml,
            voiceEnableButtonHtml: voiceEnableButtonHtml,
            voiceSetupHtml: voiceSetupHtml,
            discordBackupHtml: discordBackupHtml,
            discordQrPromptHtml: discordQrPromptHtml,
            voiceHostSessionLost: voiceHostSessionLost,
            stewardByokStatusText: stewardByokStatusText,
            stewardByokProbe: stewardByokProbe,
            stewardModelHtml: stewardModelHtml,
            voiceHtml: voiceHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_VOICE_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_VOICE_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
