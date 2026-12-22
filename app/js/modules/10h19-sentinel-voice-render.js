/* ================================================================
   10h19-sentinel-voice-render.js — Session room, Phase 3 UI
   render seam (Voice panel, 2026-12-22): Voice setup (LiveKit connection header, host key,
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
    function voiceConsentHostHtml(s) {
        if (s.role !== "host" || !voiceConsentVanillaOk(s)) return "";
        var bridgeOn = !!(ui.facilitatorBridge && ui.facilitatorBridge.on);
        var stewardOn = stewardWorkerPresent(s);
        var hearing = bridgeOn || stewardOn;
        return ' <span data-room-voice-consent-host ' +
            'data-ui-tooltip="' + (hearing
                ? (stewardOn && !bridgeOn
                    ? "Steward voice worker is in the room and hearing group voice; Veiled seats anonymous. Start facilitator voice only adds the bound chat AI speaking from this device."
                    : "Facilitator hearing group voice; Veiled seats are heard anonymously.")
                : "No Steward worker or facilitator bridge is hearing group voice yet. Hold-to-talk dictation still reaches the facilitator as a comment.") + '">' +
            (hearing
                ? (stewardOn && !bridgeOn
                    ? "Steward hearing group voice; Veiled anonymous (chat facilitator bridge off)"
                    : "Facilitator hearing group voice; Veiled anonymous")
                : "Group voice not being heard yet — hold-to-talk dictation still reaches the facilitator") +
            "</span>";
    }
    function voiceEnableButtonHtml(reEnable) {
        return '<button type="button" class="action-btn" data-room-voice-enable ' +
            'title="Turn on remote voice under the host account">' +
            (reEnable ? "Re-enable voice" : "Enable voice") + '</button>' +
            voiceButtonErrorHtml("enable");
    }
    function voiceSetupHtml(reEnable, omitEnable) {
        var remembered = rememberedVoiceHostKey();
        var remember = voiceRememberEnabled();
        return ' <span data-room-voice-setup ' +
            'style="display:block;width:100%;box-sizing:border-box">' +
            /* Jason 2026-12-22: LiveKit connection is a plain
               header row, no disclosure; Remember lives in
               that header beside Enable. */
            '<span data-room-voice-lk-header ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem" ' +
            'data-ui-tooltip="Host voice key and your LiveKit project details. Guests never see these.">' +
            '<span>LiveKit connection</span>' +
            (omitEnable
                ? '<span data-room-voice-enabled ' +
                  'data-ui-tooltip="Voice is on for this room ' +
                  'under the host account.">Voice enabled ' +
                  '\u2713</span>'
                : voiceEnableButtonHtml(reEnable)) +
            '<label title="Stores only the Capades host voice key on this device. Your LiveKit API secret is never stored here.">' +
            '<input type="checkbox" data-room-voice-remember' + (remember ? " checked" : "") +
            '> Remember host voice key on this device</label>' +
            '</span>' +
            (reEnable ? '<span data-room-voice-key-lost data-ui-tooltip="Voice is on for this room, but this host device no longer holds the host voice session. Re-enable with your host voice key, or regenerate one from your LiveKit details.">Host voice session lost on this device.</span>' : "") +
            '<input type="text" data-room-voice-key ' +
            'name="capades-voice-host-key" autocomplete="off" value="' + esc(remembered) + '" ' +
            'style="-webkit-text-security:disc" placeholder="Host voice key" ' +
            'aria-label="Host voice key" title="Church/host voice account key. Guests never see it; they just scan and join.">' +
            '<details data-room-voice-lk-setup><summary title="No server access needed: paste your own LiveKit project details once">' + (reEnable ? "Regenerate host key with your LiveKit" : "Set up voice with your LiveKit") + '</summary>' +
            /* Jason 2026-12-22: LiveKit setup fields in one
               row, not a column (wraps only when narrow). */
            '<span data-room-voice-lk-setup-row ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem">' +
            '<input type="text" data-room-voice-lk-url autocomplete="off" placeholder="wss://your-project.livekit.cloud" aria-label="LiveKit WebSocket URL" style="flex:2 1 16rem;min-width:0">' +
            '<input type="text" data-room-voice-lk-key autocomplete="off" placeholder="LiveKit API key" aria-label="LiveKit API key" style="flex:1 1 11rem;min-width:0">' +
            '<input type="password" data-room-voice-lk-secret autocomplete="new-password" placeholder="LiveKit API secret" aria-label="LiveKit API secret" style="flex:1 1 11rem;min-width:0">' +
            '<span data-room-voice-key-once hidden><input type="text" readonly data-room-voice-key-out aria-label="Your host voice key, shown once">' +
            '<button type="button" class="action-btn" data-room-voice-key-copy>Copy host key</button></span>' +
            '</span>' +
            /* Jason 2026-12-22: Forget + Save on one line
               inside the setup disclosure. */
            '<span data-room-voice-key-buttons ' +
            'style="display:flex;flex-wrap:wrap;align-items:center;gap:.5rem">' +
            (remembered ? '<button type="button" class="action-btn" data-room-voice-key-forget ' +
                'title="Remove the remembered host voice key from this device">Forget host voice key</button>' : "") +
            '<button type="button" class="action-btn" data-room-voice-setup-submit ' +
            'title="Saves your LiveKit details encrypted on the server and gives you a host voice key, shown once">Save LiveKit &amp; get host key</button>' +
            '</span></details></span>';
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
        if (st.state === "ok")
            return name + " key available from your AI key" +
                " broker (ai-keys.capades.io).";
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
        var done = function (state) {
            ui._stewardByokBroker = { prov: prov,
                state: state, at: Date.now() };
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
                ? "ok" : "missing"); })
        .catch(function () { done("down"); });
    }
    function stewardModelHtml(s) {
        if (!s || s.role !== "host" || !STEWARD_MODELS)
            return "";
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
        if (sel === "__custom__") {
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
            ' <span data-room-steward-byok-status' +
            ' role="status">' +
            esc(stewardByokStatusText(prov)) + '</span>';
        stewardByokProbe(prov);
        return ' <span data-room-steward-model-wrap>' +
            '<label data-ui-tooltip="Brain the voice Steward (LiveKit/Discord) thinks with in this room — not the local chat AI. Inference models draw the shared LiveKit credit; BYOK generates in this browser through your ai-keys broker with its stored keys. Applies to the next Steward reply.">Steward brain ' +
            '<select data-room-steward-model>' + opts +
            '</select></label>' + byokHtml + '</span>';
    }
    function voiceHtml(s, surface) {
        var controls = surface === "controls";
        var v = normalizeVoiceDescriptor(s && s.voice);
        var scope = voiceScopeFor(s);
        if (s && s.role === "host" && !v) {
            if (!controls) return "";
            /* Steward brain + Manage AI key visible during
               setup too, not only once voice is on. */
            return voiceSetupHtml(false) + stewardModelHtml(s);
        }
        if (!v || !scope) return "";
        if (controls) {
            return (s.role === "host" || isBreakoutFacilitator(s))
                ? ' <span data-room-voice-controls>' + facilitatorBridgeHtml(s) +
                    stewardModelHtml(s) + voiceConsentHostHtml(s) +
                    /* LiveKit connection controls stay findable
                       for the host after voice is on (Jason,
                       2026-12-22): host key, LiveKit URL/key/
                       secret, remember row. They used to vanish
                       once the session was present, leaving only
                       Steward brain. Open when session lost. */
                    (s.role === "host"
                        ? voiceSetupHtml(
                              voiceHostSessionLost(s, v),
                              !voiceHostSessionLost(s, v))
                        : "") + '</span>'
                : "";
        }
        var joined = !!(typeof ui !== "undefined" && ui.voiceRoom &&
            ui.voiceRoom.scope === scope);
        var label = scope === "whole" ? "whole-room voice" : "subgroup voice";
        return ' <span data-room-voice><button type="button" class="action-btn' +
            (joined ? " primary" : "") + '" data-room-voice-toggle ' +
            'data-ui-tooltip="Join or leave ' + label + ' on this device. ' +
            'Speaking to the group means the facilitator hears you ' +
            'too, so it does not talk over you — there is no ' +
            'separate AI-hearing switch. Veiled seats are heard ' +
            'anonymously. For a private word, use a side ' +
            'conversation instead of group voice.">' +
            (joined ? "Leave voice" : "Join " + label +
                " (facilitator hears)") + '</button>' +
            (joined ? '<button type="button" class="action-btn" data-room-voice-mute>' +
                (ui.voiceRoom.muted ? "Unmute" : "Mute") + '</button>' : "") +
            (voiceConsentVanillaOk(s) && s.admitted &&
                !voiceConsentSeatVeiled(s, s.me)
                ? ' <button type="button" class="action-btn' +
                    (ui.voiceHelp ? " primary" : "") +
                    '" data-room-voice-help title="Private voice ' +
                    'about the interface, just you and the AI. ' +
                    'The room cannot hear it.">' +
                    (ui.voiceHelp ? "End private voice"
                        : "Private voice") + '</button>' +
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
