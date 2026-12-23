/* ================================================================
   10h54-sentinel-captions-breakout.js — Session room, Phase 3 seam
   (Captions/facilitator echo, breakout split/reconvene actions, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var BREAKOUT_DEFAULT_SIZE = deps.BREAKOUT_DEFAULT_SIZE;
        var agendaStepForTopic = deps.agendaStepForTopic;
        var cloneJson = deps.cloneJson;
        var distributeVoiceCapabilities = deps.distributeVoiceCapabilities;
        var facilitatorBridgeState = deps.facilitatorBridgeState;
        var forwardCommentToMcp = deps.forwardCommentToMcp;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isMapTopic = deps.isMapTopic;
        var leaveVoiceRoom = deps.leaveVoiceRoom;
        var normalizeBreakout = deps.normalizeBreakout;
        var normalizeVoiceDescriptor = deps.normalizeVoiceDescriptor;
        var planBreakoutGroups = deps.planBreakoutGroups;
        var moveBreakoutMember = deps.moveBreakoutMember;
        var isCohost = deps.isCohost;
        var providerDegradeHtml = deps.providerDegradeHtml;
        var randId = deps.randId;
        var renderLive = deps.renderLive;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var ui = deps.ui;
        var voiceButtonErrorHtml = deps.voiceButtonErrorHtml;

    /* Chat echo of actual facilitator words (Jason,
       2026-12-21): when a line is actually spoken (played /
       playing / local-only), its exact words land in the
       chat list on every phone — never just "spoke".
       Steward-alone answers never pass through here. */
    /* Captions work without joining voice (Jason,
       2026-12-21): facilitator echoes and whole-room text
       feed the caption bus on every admitted device, voice
       joined or not. Veiled speakers stay "A participant"
       (the accessibility layer enforces it); Steward-alone
       never passes through here. */
    function pushCaption(text, speaker, id) {
        try {
            var ax = typeof window !== "undefined" &&
                window.SXAccessibility;
            if (ax && ax.captions && ax.captions.push && text) {
                ax.captions.push({ text: String(text),
                    speaker: speaker || "", id: id || null });
            }
        } catch (e) { /* captions are best-effort */ }
    }
    function captionsOn() {
        try {
            var ax = typeof window !== "undefined" &&
                window.SXAccessibility;
            return !!(ax && ax.getPrefs && ax.getPrefs().captions);
        } catch (e) { return false; }
    }
    function echoFacilitatorWords(diag) {
        var s = ui.session;
        if (!s || !diag || diag.echoed || !diag.text) return;
        diag.echoed = true;
        var clientId = diag.clientId ||
            ("fac-" + diag.id);
        s.roomMessages = s.roomMessages || [];
        /* Replay guard: same clientId already in the feed
           = already captioned and broadcast. Re-posting
           it every poll looped the sentence into every
           transcript (live 2026-12-23). */
        if (s.roomMessages.some(function (m) {
                return m.clientId === clientId;
            })) return;
        pushCaption(diag.text,
            diag.state === "published-unconfirmed"
                ? "Facilitator (hearing not confirmed)"
                : "Facilitator",
            diag.clientId || ("fac-" + diag.id));
        s.roomMessages.push({ clientId: clientId,
            name: "Facilitator", text: diag.text,
            facilitator: true,
            at: diag.at || Date.now() });
        if (s.roomMessages.length > 50) {
            s.roomMessages = s.roomMessages.slice(-50);
        }
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            s.post("facilitator-text", {
                clientId: clientId, text: diag.text,
                at: diag.at || Date.now()
            }).catch(function () { return null; });
        }
        renderLive(true);
    }
    function facilitatorBridgeHtml(s) {
        if (!s || !normalizeVoiceDescriptor(s.voice)) return "";
        if (ui._voiceTransport === "discord" ||
                ui._voiceTransport === "local" ||
                ui._voiceTransport == null) {
            return ' <span data-room-facilitator-bridge-off ' +
                'role="status">LiveKit facilitator voice is ' +
                'off while ' +
                (ui._voiceTransport === "discord"
                    ? "Discord" : "Local only") +
                ' voice is selected.</span>' +
                providerDegradeHtml();
        }
        var b = facilitatorBridgeState();
        /* Always findable (Jason, 2026-12-21): the feed used to
           vanish entirely when empty, so its home — Host room
           controls, Voice controls, beside Start LiveKit facilitator
           voice — could not be found. */
        return ' <button type="button" class="action-btn' + (b.on ? " primary" : "") +
            '" data-room-facilitator-bridge data-ui-tooltip="LiveKit control: bound chat AI speaks into the LiveKit voice room from this device.">' +
            (b.on ? "Stop LiveKit facilitator voice"
                : b.starting ? "Starting LiveKit facilitator voice…"
                : "Start LiveKit facilitator voice") +
            "</button>" + voiceButtonErrorHtml("facilitator") +
            providerDegradeHtml();
    }
    /* Breakout UI budget: one line. Host gets split/reconvene;
       a subgroup facilitator gets copy-prompt; everyone else sees
       only their subgroup. The aggregate is the existing group
       overlay — no second aggregate surface. */
    function splitSettings() {
        var v={primary:"viewpoint",mix:"mixed",size:BREAKOUT_DEFAULT_SIZE};
        try{var raw=JSON.parse(sxLocalStore().get("sxSplitSettings")||"{}");
            if(raw.primary==="age")v.primary="age";
            if(["complementary","same","mixed"].indexOf(raw.mix)>=0)v.mix=raw.mix;
            if(Number(raw.size)>=3&&Number(raw.size)<=20)v.size=Math.floor(Number(raw.size));}catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:12357", e); }
        return v;
    }
    function setSplitSettings(patch){var v=Object.assign(splitSettings(),patch||{});
        try{sxLocalStore().set("sxSplitSettings",JSON.stringify(v));}catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:12361", e); }
        status("Subgroup split: "+(v.primary==="age"?"age/cognitive primary":"viewpoint primary ("+v.mix+")")+", about "+v.size+" per group.");
        renderLive(true);return v;}
    function startBreakout(size) {
        var s = ui.session;
        if (!s || s.role !== "host") return Promise.resolve(null);
        var cfg = splitSettings(); var plan = planBreakoutGroups(s, size || cfg.size, cfg);
        if (!plan) {
            status("No admitted participants to split yet.", true);
            return Promise.resolve(null);
        }
        s.applyBreakoutState(plan);
        if (s.info) s.info.breakout = cloneJson(plan);
        renderLive(true);
        return s.post("breakout", { action: "state", breakout: plan })
            .then(function () {
                leaveVoiceRoom();
                distributeVoiceCapabilities();
                status("Split into " + plan.groups.length + " subgroup" +
                    (plan.groups.length === 1 ? "" : "s") + " of about " +
                    plan.size + ". Each subgroup facilitator copies their " +
                    "subgroup prompt into their own chat AI; ratings pool " +
                    "only from group-shared opt-ins.");
                return plan;
            }).catch(function (e) {
                status((e && e.error) || "Could not send the subgroup split.", true);
                return null;
            });
    }
    function reconveneBreakout() {
        var s = ui.session;
        if (!s || s.role !== "host" || !s.breakout) return Promise.resolve(null);
        var next = normalizeBreakout(Object.assign({}, cloneJson(s.breakout), {
            phase: "reconvene", seq: (s.breakout.seq || 0) + 1,
            reconvenedAt: Date.now()
        }));
        s.applyBreakoutState(next);
        if (s.info) s.info.breakout = cloneJson(next);
        var focus = s.focus && isMapTopic(s.focus.topicId) ? {
            topicId: s.focus.topicId,
            stepIndex: agendaStepForTopic(s.agenda, s.focus.topicId),
            seq: ++s.focusSeq, source: "host-reconvene", at: Date.now()
        } : null;
        if (focus) s.applyFocus(focus);
        renderLive(true);
        return s.post("breakout", { action: "state", breakout: next,
            focus: focus, agenda: s.agenda, questions: s.questions })
            .then(function () {
                // Whole-room facilitator gets the pooled shape as a
                // comment: group-shared aggregate only, no names.
                var summary = {
                    clientId: randId("reconvene"), anonymous: true,
                    topicId: focus ? focus.topicId : null,
                    text: ("[breakout reconvene] Subgroups are back " +
                        "together. Discuss what the subgroups found across " +
                        "groups. Pooled positions are in rating_state / " +
                        "the group overlay: group-shared opt-ins only, " +
                        "private/host-only/Veiled excluded, missing is no " +
                        "position, flanks separate. Do not attribute a " +
                        "position to a person or subgroup from the aggregate. " +
                        "Invite consented carryback themes; they arrive " +
                        "unattributed in breakout_decision.").slice(0, 500),
                    name: "a participant", senderId: s.me
                };
                if (ui.mcp && ui.mcp.bindingId && !ui.mcp.stopped) {
                    forwardCommentToMcp(summary);
                }
                leaveVoiceRoom();
                distributeVoiceCapabilities();
                status("Reconvened — the whole room is together again. " +
                    "The group overlay shows the pooled shape from " +
                    "group-shared opt-ins only.");
                return next;
            }).catch(function (e) {
                status((e && e.error) || "Could not send reconvene.", true);
                return null;
            });
    }
        function moveBreakoutSeat(memberId, groupRef) {
            var s = ui.session;
            if (!s || !memberId || !groupRef) return Promise.resolve(null);
            if (s.role === "host") {
                var next = moveBreakoutMember(s, memberId, groupRef);
                if (!next) {
                    status("That seat cannot be moved right now.", true);
                    return Promise.resolve(null);
                }
                s.applyBreakoutState(next);
                if (s.info) s.info.breakout = cloneJson(next);
                renderLive(true);
                return s.post("breakout",
                    { action: "state", breakout: next })
                    .then(function () {
                        status("Moved to " + (next.groups.filter(
                            function (g) {
                                return g.memberIds.indexOf(memberId) >= 0;
                            })[0] || {}).label + ".");
                        return next;
                    }).catch(function (e) {
                        status((e && e.error) ||
                            "Could not send the group move.", true);
                        return null;
                    });
            }
            if (isCohost(s)) {
                return s.post("breakout",
                    { action: "move", memberId: memberId,
                      groupId: groupRef }, s.hostId)
                    .then(function () {
                        status("Group move sent to the host.");
                        return true;
                    }).catch(function (e) {
                        status((e && e.error) ||
                            "Could not send the group move.", true);
                        return null;
                    });
            }
            return Promise.resolve(null);
        }
        return {
            moveBreakoutSeat: moveBreakoutSeat,
            pushCaption: pushCaption, captionsOn: captionsOn, echoFacilitatorWords: echoFacilitatorWords,
            facilitatorBridgeHtml: facilitatorBridgeHtml, splitSettings: splitSettings, setSplitSettings: setSplitSettings,
            startBreakout: startBreakout, reconveneBreakout: reconveneBreakout
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_CAPTIONS_BREAKOUT = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_CAPTIONS_BREAKOUT = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
