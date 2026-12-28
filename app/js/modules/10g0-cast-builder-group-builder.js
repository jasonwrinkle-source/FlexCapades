/* ================================================================
   10g0-cast-builder-group-builder.js — Stager group builder
   (mountGroupBuilder), extracted verbatim from
   10g-cast-builder-evaluate.js 2026-12-22. Loaded in the feature
   pack before 10g1-cast-builder-evaluate-core.js and
   10g-cast-builder-evaluate.js (parts order in
   app/data/build-bundle.py; FEATURE_PARTS member); it only
   publishes the internal window.__sxCastBuilderGroupBuilder
   bridge. 10g calls create(deps) with its IIFE-local helpers
   (preregStore, escHtml, renderPlanningSummaries) passed
   explicitly and re-exports the returned mountGroupBuilder
   unchanged on window.__sxCastBuilder.
   ================================================================ */
(function () {
    "use strict";
    function createMountGroupBuilder(deps) {
        var preregStore = deps.preregStore;
        var escHtml = deps.escHtml;
        var renderPlanningSummaries = deps.renderPlanningSummaries;
    function mountGroupBuilder(host) {
        if (!host || document.getElementById("groupBuilderPanel")) return;
        var panel = document.createElement("section");
        panel.id = "groupBuilderPanel";
        panel.innerHTML =
            '<div class="stager-top"><div class="stager-top-controls">' +
            '<p data-group-recording-as></p>' +
            /* Start/Join live only here (Jason, 2026-12-19):
               Session is the live room only and points
               back here when no room exists. Room options sit
               with Start, where they are chosen. */
            '<div class="safety-row"><button type="button" class="action-btn primary" data-group-create-room aria-pressed="false" data-ui-tooltip="Create the room, show its QR. Plan loads automatically.">Start room</button> ' +
            '<button type="button" class="action-btn primary" data-group-join-qr-scan data-ui-tooltip="Scan the host QR, then choose your profile.">Join a room</button></div>' +
            /* Reply-mode chip (Jason, 2026-12-20): person-level
               how-to-respond brief for the copied prompt, distinct
               from session framing chips. Occupancy-aware
               (2026-12-27): a solo room keeps Confidant/Companion;
               a second admitted person disables them and the
               effective mode falls back to Everyday. */
            /* Preset doors (Jason, 2026-12-27 22:55 "make it
               so"): powerful modes buried among fragment controls
               get named doors in Stager, above the reply chip.
               One tap sets the whole configuration (Scribe form,
               story purpose, reply mode, operation); fragments
               below still compose freely. Group doors grey with
               the reason shown; hiding teaches nothing. */
            '<div data-preset-doors></div>' +
            '<div data-responsa-mode-chip="stager"></div>' +
            '<details class="sentinel-disclosure" data-room-create-box><summary>Room options</summary>' +
            '<div data-group-room-options></div>' +
            '<p class="safety-hint" data-room-agenda-summary></p>' +
            '<label class="safety-pre-item" title="Off (default): everyone with the code joins straight in up to capacity. On: joiners wait until you admit them in Stager."><input type="checkbox" data-room-approval> <span>Host approves each joiner first</span></label>' +
            '<label class="safety-pre-item" title="Off: opt-in sharing with host &amp; Sage only. Ratings are private by default either way — joining never shares them."><input type="checkbox" data-room-everyone> <span>Allow opt-in sharing with whole group</span></label>' +
            '</details>' +
            /* ONE visible Stager section (Jason,
               2026-12-22 22:52-22:53): Connect chat AI
               first — optional but recommended, and
               required for voice, which follows in the
               same section. Never under a disclosure;
               explanation only in the concise heading
               hovertip, no grey helper duplicating it.
               Session keeps live status/toggle only.
               HOST facilitator prompt, distinct from the
               audience personal-agent invite. */
            '<section data-group-connect-voice-box>' +
            '<div data-group-connect-ai-box>' +
            '<h4 tabindex="0" data-ui-tooltip="' +
            'Copy a prompt, paste into your chat AI. ' +
            'Sage runs the room. Copying opens ' +
            'Session. Voice requires this connected ' +
            'MCP LLM.">Connect chat AI (optional, ' +
            'recommended; required for voice)</h4>' +
            '<div data-group-connect-ai>' +
            '<div class="safety-row" data-room-mcp ' +
            'data-room-mcp-main>' +
            '<span class="safety-hint" ' +
            'data-room-mcp-status role="status" ' +
            'aria-live="polite">Start room first.</span>' +
            '<button type="button" class="action-btn ' +
            'primary" data-room-mcp-copy ' +
            'data-room-agent-copy-role="host" ' +
            'data-ui-tooltip="Facilitate this room.">' +
            'Copy Sage prompt</button>' +
            '<button type="button" class="action-btn" ' +
            'data-room-mcp-stop hidden data-ui-tooltip="Disconnect the bound AI Sage. The room and its code stay; copy the prompt to connect another AI.">Disconnect AI</button>' +
            '<span class="safety-hint" data-room-mcp-disconnect-status role="status" aria-live="polite"></span>' +
            '<textarea data-room-mcp-fallback hidden ' +
            'readonly rows="6" style="width:100%" ' +
            'aria-label="Chat AI prompt for manual ' +
            'copy"></textarea>' +
            '</div></div>' +
            /* Voice setup, same section below Connect:
               service/setup/selectors/voice transport.
               Slot filled from the room api
               (voiceSetupHtml stager mode); handlers are
               document-delegated in the wire module,
               scoped to this slot. BYOK management is the
               shared ai-keys dialog Setter/Scribe use. */
            '<div data-group-voice-setup-box>' +
            '<h5 tabindex="0" data-ui-tooltip="' +
            'Requires the connected MCP LLM above. ' +
            'Discord/LiveKit, voices, voice transport ' +
            'incl. BYOK.">Voice setup</h5>' +
            '<div data-group-voice-setup></div>' +
            '</div></section>' +
            '<p data-group-room-shell></p>' +
            '<p data-group-room-cap class="safety-hint"></p></div>' +
            '<div data-group-room-qr></div></div>' +
            '<h4 data-ui-tooltip="Host first, checked Co-hosts next. Radio selects Host; check Co-hosts.">Profiles on this device</h4>' +
            '<ul data-group-profiles style="list-style:none;padding-left:0"></ul>' +
            /* Item 15 (Jason, 2026-12-25): the Stager plus opens
               the SAME pop-down menu as the hypermap plus
               (#profileAddMenu, .profile-add-menu) — same entries,
               same form — not an inline bunch of buttons. */
            '<div class="safety-row">' +
            '<button type="button" class="action-btn" data-group-add-profile aria-haspopup="menu" aria-expanded="false" aria-label="Add a profile">+</button>' +
            "</div>" +
            /* People, merged setup (Jason, 2026-12-22
               22:13-22:15): profiles on this device and
               live room presence sit together in Stager
               as clearly separate subsections. Presence
               is not profile sharing: an audience member
               can be live without sharing their profile
               with the host (Veiled/private), and their
               profile never lives on this device merely
               because they joined. Live moderation stays
               in Session with the roster. */
            '<h4 data-ui-tooltip="Who is actually in the room right now. Being live does not share a profile with the host: Veiled/private people are present without sharing. Their profiles do not live on this device.">Live in this room</h4>' +
            '<div data-group-live-presence></div>' +
            '<p class="safety-hint" data-ui-tooltip="Set co-hosts and room cap above in Stager. Admit, remove, mute and nudge are live actions and stay in Session with the roster.">Moderation setup lives here (co-hosts, cap); live moderation stays in Session.</p>' +
            '<div data-group-breakout-builder></div>' +
            '<details class="sentinel-disclosure"><summary>Your hosting statistics</summary>' +
            '<p class="safety-hint" data-host-stats>No rooms hosted on this device yet.</p></details>' +
            '<p data-group-contributed></p>' +
            '<p data-group-status role="status"></p>';
        host.insertBefore(panel, host.firstChild);
        /* Solo-room reply mode (Jason, 2026-12-27): occupancy, not
           the Stager surface, gates Confidant/Companion. Pre-room
           staging and a host-only room are solo; a guest session
           or a second admitted person is group. The chip re-renders
           only when solo flips (render() ticks every second), and
           a tap forwards live through room config when hosting. */
        function roomStore() {
            return (window.SX && window.SX.sxRoomStore) || null;
        }
        function roomState() {
            var st = roomStore();
            return st && typeof st.getState === "function" ? st.getState() : null;
        }
        function applyMcpFromStore() {
            var slot = panel.querySelector("[data-group-connect-ai]");
            var rs = roomState();
            if (!slot || !rs || !rs.mcp) return;
            var mcp = rs.mcp;
            var statusEl = slot.querySelector("[data-room-mcp-status]");
            if (statusEl && mcp.statusText) {
                statusEl.textContent = mcp.statusText;
                if (mcp.statusTip) statusEl.setAttribute("data-ui-tooltip", mcp.statusTip);
            }
            var stopBtn = slot.querySelector("[data-room-mcp-stop]");
            if (stopBtn) {
                stopBtn.hidden = !mcp.canStop;
                stopBtn.disabled = !!mcp.disconnectInFlight;
            }
            var discEl = slot.querySelector("[data-room-mcp-disconnect-status]");
            if (discEl) discEl.textContent = mcp.disconnectStatus || "";
        }
        var responsaChipSolo = null;
        function stagerSolo() {
            var rs = roomState();
            if (rs && rs.session && rs.session.active && rs.occupancy) {
                return !!rs.occupancy.solo;
            }
            var api = window.SX && window.SX.sxSentinelRoom;
            var sess = api && api._ui && api._ui.session;
            if (!sess) return true;
            if (sess.role !== "host") return false;
            if (api.roomOccupancy) return api.roomOccupancy(sess).solo;
            var keys = {};
            Object.keys(sess.members || {}).forEach(function (id) {
                var m = sess.members[id];
                if (m && m.admitted && !m.consoleOnly)
                    keys[m.profileUuid ? "uuid:" + String(m.profileUuid).toLowerCase()
                        : "seat:" + id] = true;
            });
            var hostM = sess.members && sess.members[sess.hostId || sess.me];
            keys[hostM && hostM.profileUuid
                ? "uuid:" + String(hostM.profileUuid).toLowerCase()
                : "seat:" + String(sess.hostId || sess.me)] = true;
            return Object.keys(keys).length <= 1;
        }
        function refreshResponsaChip(force) {
            if (!window.SX ||
                typeof window.SX.SX_RESPONSA_RENDER_MODE_CHIP !== "function")
                return;
            var solo = stagerSolo();
            if (!force && solo === responsaChipSolo) return;
            responsaChipSolo = solo;
            window.SX.SX_RESPONSA_RENDER_MODE_CHIP(
                panel.querySelector('[data-responsa-mode-chip="stager"]'),
                "stager", { group: !solo, shared: !solo, solo: solo,
                    onChange: function (mode) {
                        var api = window.SX && window.SX.sxSentinelRoom;
                        var sess = api && api._ui && api._ui.session;
                        if (sess && sess.role === "host" &&
                            api.applyRoomConfig) {
                            api.applyRoomConfig({ reply_mode: mode });
                        }
                        responsaChipSolo = null;
                        refreshResponsaChip(true);
                    } });
        }
        refreshResponsaChip(true);
        /* Preset doors — all 18 potent clusters from the
           2026-12-27 audit (Jason: "let's include all 18").
           A door is a named point in the fragment space: one
           tap sets the whole configuration through the same
           fragment setters (pre-room) and applyRoomConfig
           (live host room); fragments below still compose
           freely afterward. Special doors launch their own
           existing flow (Interview Me, Map Talk, Guided
           Socratic, Breakouts, Negotiation) instead of
           duplicating it. Compact pull-down grouped Solo /
           Group (Jason 2026-12-27: cards were a wall);
           unavailable doors are greyed options naming the
           short reason in the label. The detail block under
           the pull-down spends its screen space on a plain
           explanation of the selected door — what happens,
           when to use it, and why it shines (Jason
           2026-12-28: not a keyword plus cryptic settings). */
        var PRESET_DOORS = [
            { id: "story-explore", row: "solo", name: "Story Explore",
              line: "Tell a story; the map fills in.",
              tip: "Tell a real story, or let Sage guide an invented one. Sage listens for the choices you make, suggests what they may say about your positions, and you correct anything that misses. Use it when rating topics one by one feels like filling out a form. It shines because a story reveals trade-offs that direct questions often miss.",
              config: { form: "story", story_purpose: "explore", reply_mode: "everyday", operation: "exploration", mode: "co_explore", facilitator_mode: "guide" } },
            { id: "story-fulfill", row: "solo", name: "Story Fulfill",
              line: "Your map, told back as a story.",
              tip: "Sage takes the positions already on your map and tells a story that puts them under pressure. Nothing from the story is recorded unless you ask, and enjoying a fantasy is never treated as wanting it in real life. Use it to see your map lived out. It shines as a payoff: you learn whether the map still sounds like you.",
              config: { form: "story", story_purpose: "fulfill", reply_mode: "creative", operation: "exploration", mode: "co_explore", facilitator_mode: "guide" } },
            { id: "confidant", row: "solo", name: "Confidant",
              line: "Private counsel, solo only.",
              tip: "A private one-to-one conversation for counsel, reflection, and things you would not say in a group. What you share here stays in your private record; if another person joins, this private mode turns off. Use it when candor matters more than company. It shines by giving difficult material a protected place to be said plainly.",
              config: { form: "story", story_purpose: "explore", reply_mode: "confidant", operation: "exploration", mode: "co_explore", facilitator_mode: "guide" } },
            { id: "companion", row: "solo", name: "Companion",
              line: "Warm continuity, solo only.",
              tip: "A warm one-to-one conversation that remembers where you left off. Open questions and unfinished threads from last time can return, so you resume instead of starting over. Use it for an ongoing thinking partnership. It shines through continuity: the conversation builds on itself instead of resetting every visit.",
              config: { form: "discussion", reply_mode: "companion", operation: "exploration", mode: "co_explore", facilitator_mode: "guide" } },
            { id: "research", row: "solo", name: "Research",
              line: "Reasons and evidence, plainly.",
              tip: "Sage lays out reasons and evidence for the different sides, plainly and without trying to comfort you into one answer. Use it when you want to understand why reasonable people land in different places. It shines when the strongest case for each side matters more than a quick verdict.",
              config: { form: "discussion", reply_mode: "research", operation: "minus", mode: "co_explore", facilitator_mode: "guide" } },
            { id: "instruction", row: "solo", name: "Instruction",
              line: "Learn the map itself.",
              tip: "Sage teaches this map as you use it: what the topics mean, how the choices work, and what the unfamiliar words are for. Use it on a first visit, or whenever the controls feel cryptic. It shines by turning confusion into orientation without making you read a manual first.",
              config: { form: "discussion", reply_mode: "instruction", operation: "exploration", mode: "co_explore", facilitator_mode: "guide" } },
            { id: "private-indaba", row: "solo", name: "Private Indaba",
              line: "Argue with your past self.",
              tip: "You argue with an earlier version of yourself. Sage presents your past position fairly and in its strongest form, then helps you see where and why you have moved. Use it after a change of mind. It shines because it treats your past self as worth hearing, not as someone to defeat.",
              config: { form: "discussion", reply_mode: "everyday", operation: "minus", mode: "explore_each_other", facilitator_mode: "moderate" } },
            { id: "interview-me", row: "solo", name: "Interview Me", action: "interview",
              line: "Rapid questions, ratings captured.",
              tip: "Sage asks rapid questions and captures your ratings as you answer, without turning it into a long conversation. Use it when you want the map filled in quickly and are willing to correct each suggestion. It shines for speed and density: a lot of position, gathered in a short sitting.",
              config: {} },
            { id: "map-talk", row: "solo", name: "Map Talk", action: "map-talk",
              line: "Talk about this map, no room.",
              tip: "Talk about this map itself, or answer questions about it, without starting a room. You can also bring back an outside AI’s reading and compare it with your own. Use it to get oriented or to test whether the map describes you. It shines before anyone else is involved.",
              config: {} },
            { id: "guided-socratic", row: "solo", name: "Guided Socratic", action: "socratic",
              line: "Question-led self-examination.",
              tip: "Sage asks one careful question at a time and follows your answers, challenging you only in service of discovery. Use it when you do not yet know what you think. It shines by slowing the moment down until the real question underneath becomes visible.",
              config: { form: "discussion", reply_mode: "everyday", operation: "exploration", mode: "co_explore", facilitator_mode: "guide" } },
            { id: "group-indaba", row: "group", name: "Group Indaba",
              line: "Differences, for understanding.",
              tip: "For a group that genuinely disagrees. Sage helps each side state its position and reasons, looks for meeting points, and names the remaining gaps without declaring a winner. Use it when understanding matters more than victory. It shines by making disagreement legible instead of personal.",
              config: { form: "discussion", reply_mode: "everyday", operation: "minus", mode: "explore_each_other", facilitator_mode: "moderate" } },
            { id: "communion", row: "group", name: "Communion",
              line: "What weaves together. ⋈",
              tip: "For finding how people fit together. What one person offers and what another welcomes are kept separate, then Sage looks for where they genuinely meet. Use it to explore compatibility without flattening anyone into an average. It shines because the weave between people becomes visible.",
              config: { form: "discussion", reply_mode: "everyday", operation: "cross", mode: "explore_each_other", facilitator_mode: "moderate" } },
            { id: "common-ground", row: "group", name: "Common Ground",
              line: "Shared creed, stated. ⊙",
              tip: "For naming what a group already shares. Sage gathers the agreements, states them in the group’s own words, and separates real common ground from vague goodwill. Use it before planning or deciding together. It shines by giving the group a shared starting point it can point to.",
              config: { form: "discussion", reply_mode: "everyday", operation: "straight", mode: "explore_each_other", facilitator_mode: "moderate" } },
            { id: "full-arc", row: "group", name: "Full Arc",
              line: "Cross, Straight, Minus in turn.",
              tip: "The whole instrument in one sitting. First Sage looks for how people fit together, then what they share, then where they truly differ. Use it when a group has time and wants the complete picture. It shines because each pass changes what the next one can see.",
              config: { form: "discussion", reply_mode: "everyday", operation: "full_arc", mode: "explore_each_other", facilitator_mode: "moderate" } },
            { id: "explore-each-other", row: "group", name: "Explore Each Other",
              line: "People are the territory.",
              tip: "The people become the subject, instead of everyone looking at a topic together. Sage helps you learn how each person sees, chooses, and differs. Use it when getting to know one another is the point. It shines because a small change in focus turns a discussion into mutual discovery.",
              config: { mode: "explore_each_other" } },
            { id: "group-story", row: "group", name: "Group Story",
              line: "One story, every voice in it.",
              tip: "The group tells or enters one story together, with every voice able to shape it. Newcomers are not treated as if their positions are already known. Use it when a group may learn itself faster through narrative than argument. It shines because people reveal priorities while choosing what happens next.",
              config: { form: "story", story_purpose: "explore", reply_mode: "everyday", operation: "exploration", mode: "explore_each_other", facilitator_mode: "moderate" } },
            { id: "breakouts", row: "group", name: "Breakouts", action: "breakouts",
              line: "Split small, reconvene.",
              tip: "Split a large group into small rooms of about five to ten people, let each room talk with its own Sage, then bring everyone back and pool what moved. Use it when the whole group is too large for everyone to speak. It shines by giving quieter voices room while keeping one shared outcome.",
              config: {} },
            { id: "negotiation", row: "group", name: "Negotiation", action: "negotiation",
              line: "Agreements before the plan.",
              tip: "Settle agreements before making the plan. Sage walks through terms, limits, and expectations while they are still easy to change, and the written agreement falls out of the conversation. This door lives only on sex.capades.io. It shines because clarity early prevents pressure and misunderstanding later.",
              config: { setter: "on", carry: "zero", reply_mode: "everyday", facilitator_mode: "moderate" } }
        ];
        var presetDoorsSig = "";
        var presetDoorSelected = "";
        try { presetDoorSelected = SexcapadesRuntime.Storage.local.get("sxPresetDoor") || ""; } catch (e) { presetDoorSelected = ""; }
        function presetProfileIds() {
            var b = window.__sxCastBuilderHost || null;
            var profiles = b && b.profiles ? b.profiles() : [];
            return profiles.filter(function (p) {
                return p && p.id && p.sourceClass !== "derived-group";
            }).map(function (p) { return p.id; });
        }
        function presetGroupAvailable() {
            return presetProfileIds().length >= 2 || !stagerSolo();
        }
        function presetDoorReason(door) {
            var skin = String((window.SX && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase();
            if (door.id === "negotiation" && skin !== "sexcapades")
                return "Negotiation lives on sex.capades.io only — this map's Setter carries its own agreements.";
            if (door.row === "group" && !presetGroupAvailable())
                return door.name + " needs another profile — add or load a second person, or start a room and let someone join.";
            if ((door.id === "confidant" || door.id === "companion") && !stagerSolo())
                return door.name + " is private and solo only — a second person is in this room, so reply mode stays Everyday.";
            return "";
        }
        function presetDoorShortReason(door) {
            if (!presetDoorReason(door)) return "";
            if (door.id === "negotiation") return "sex.capades.io only";
            if (door.row === "group") return "needs another profile";
            return "solo only";
        }
        function renderPresetDoors() {
            var slot = panel.querySelector("[data-preset-doors]");
            if (!slot) return;
            var skin = String((window.SX && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase();
            var sig = [presetDoorSelected, presetGroupAvailable() ? "group" : "solo",
                stagerSolo() ? "solo" : "room-group", skin].join("|");
            if (sig === presetDoorsSig && slot.firstElementChild) return;
            presetDoorsSig = sig;
            var selected = PRESET_DOORS.filter(function (d) {
                return d.id === presetDoorSelected;
            })[0] || null;
            var selReason = selected ? presetDoorReason(selected) : "";
            var tip = selected ? selected.tip + (selReason ? " " + selReason : "")
                : "Each door is a ready-made kind of conversation. Pick one and Sage is set up for that purpose; you can still adjust the individual controls below afterward. Greyed doors say why they cannot be used yet.";
            var option = function (door) {
                var short = presetDoorShortReason(door);
                var reason = presetDoorReason(door);
                return '<option value="' + door.id + '"' +
                    (presetDoorSelected === door.id ? " selected" : "") +
                    (short ? " disabled" : "") +
                    ' title="' + escHtml(door.tip + (reason ? " " + reason : "")) + '">' +
                    escHtml(door.name + (short ? " \u2014 " + short : "")) + '</option>';
            };
            var group = function (key, label) {
                return '<optgroup label="' + label + '">' +
                    PRESET_DOORS.filter(function (d) { return d.row === key; })
                        .map(option).join("") + '</optgroup>';
            };
            slot.innerHTML =
                '<label class="preset-door-label" for="presetDoorSelect" ' +
                'data-ui-tooltip="' + escHtml(tip) + '">Conversation door</label>' +
                '<select id="presetDoorSelect" class="preset-door-select" ' +
                'data-preset-door-select aria-label="Conversation door" ' +
                'title="' + escHtml(tip) + '" data-ui-tooltip="' + escHtml(tip) + '">' +
                '<option value=""' + (selected ? "" : " selected") +
                '>Choose a conversation door\u2026</option>' +
                group("solo", "Solo") + group("group", "Group") + '</select>' +
                '<div class="preset-door-detail" aria-live="polite">' +
                (selected ?
                    '<strong>' + escHtml(selected.name + " \u2014 " + selected.line) + '</strong>' +
                    '<span>' + escHtml(selected.tip) + '</span>' +
                    (selReason ? '<span class="preset-door-unavailable">' +
                        escHtml(selReason) + '</span>' : "") :
                    '<strong>Start with the kind of conversation you want.</strong>' +
                    '<span>Each door prepares Sage for a different purpose \u2014 telling a story, private counsel, research, disagreement, compatibility, and more. Pick one to read what it does; the individual controls below remain yours to adjust.</span>') +
                '</div>';
        }
        function applyPresetFragments(config) {
            var api = window.SX && window.SX.sxSentinelRoom;
            var solo = stagerSolo();
            if (config.reply_mode && window.SX &&
                    typeof window.SX.SX_RESPONSA_SET_MODE_CHOICE === "function") {
                window.SX.SX_RESPONSA_SET_MODE_CHOICE("stager", config.reply_mode,
                    { group: !solo, shared: !solo, solo: solo });
                responsaChipSolo = null;
                refreshResponsaChip(true);
            }
            if (config.form) {
                if (api && api.setScribeForm) api.setScribeForm(config.form);
                else if (window.SX && window.SX.sxSetScribeForm) window.SX.sxSetScribeForm(config.form);
                else if (window.SX) window.SX.__sxScribeFormChoice = config.form;
                Array.prototype.forEach.call(
                    document.querySelectorAll('input[name="scribeForm"]'),
                    function (r) { r.checked = r.value === config.form; });
            }
            if (config.story_purpose) {
                if (window.SX) window.SX.__sxStoryPurposeChoice = config.story_purpose;
                Array.prototype.forEach.call(
                    document.querySelectorAll('input[name="storyPurpose"]'),
                    function (r) {
                        r.checked = r.value === config.story_purpose;
                        if (r.checked) r.dispatchEvent(new Event("change", { bubbles: true }));
                    });
            }
            if (config.setter) {
                if (api && api.setSetterEnabled) api.setSetterEnabled(config.setter === "on");
                else if (window.SX) window.SX.__sxSetterChoice = config.setter;
            }
            if (config.carry) {
                if (api && api.setCarry) api.setCarry(config.carry);
                else if (window.SX) window.SX.__sxCarryChoice = config.carry;
            }
            if (config.facilitator_mode) {
                if (api && api.setFacilitatorMode) api.setFacilitatorMode(config.facilitator_mode);
                else try { SexcapadesRuntime.Storage.local.set("sxFacilitatorMode", config.facilitator_mode); } catch (e) { /* in-memory stands */ }
            }
            if (config.mode && window.SX) {
                window.SX.__sxPresetModeChoice = config.mode;
                window.SX.__sxScribeMode = config.mode;
            }
            if (config.operation) {
                var ids = presetProfileIds();
                var applyOp = function () {
                    if (window.SX && typeof window.SX.sxSetOperationFor === "function")
                        window.SX.sxSetOperationFor(ids, config.operation);
                };
                if (window.SX && typeof window.SX.sxSetOperationFor === "function") applyOp();
                else if (window.SX && typeof window.SX.sxLoadScribe === "function")
                    window.SX.sxLoadScribe().then(applyOp).catch(function () { /* live config still carries it */ });
            }
        }
        function applyPresetDoor(door, ev) {
            var reason = presetDoorReason(door);
            if (reason) { status(reason); return; }
            presetDoorSelected = door.id;
            try { SexcapadesRuntime.Storage.local.set("sxPresetDoor", door.id); } catch (e) { /* selection still shows */ }
            presetDoorsSig = "";
            renderPresetDoors();
            var config = door.config || {};
            if (Object.keys(config).length) {
                applyPresetFragments(config);
                var api = window.SX && window.SX.sxSentinelRoom;
                var sess = api && api._ui && api._ui.session;
                if (sess && sess.role === "host" && api.applyRoomConfig)
                    api.applyRoomConfig(config);
            }
            if (door.action === "interview") {
                status("Interview Me — gathering your ratings.");
                var openInterview = function () {
                    if (window.SX && typeof window.SX.sxInterviewMeOpen === "function")
                        return window.SX.sxInterviewMeOpen(ev);
                    var btn = document.getElementById("interviewMeButton");
                    if (btn) btn.click();
                    return null;
                };
                if (window.SX && typeof window.SX.sxInterviewMeOpen === "function") openInterview();
                else if (window.SX && typeof window.SX.sxLoadTalk === "function")
                    window.SX.sxLoadTalk().then(openInterview).catch(function () {
                        status("Interview Me couldn't load — try again in a moment.");
                    });
                return;
            }
            if (door.action === "map-talk" || door.action === "socratic") {
                status(door.name + " — opening.");
                var openTalk = function () {
                    if (door.action === "socratic" && window.SX &&
                            typeof window.SX.sxCartographyStartPathway === "function")
                        window.SX.sxCartographyStartPathway("encounter");
                    else if (window.SX &&
                            typeof window.SX.sxCartographyChoosePathway === "function")
                        window.SX.sxCartographyChoosePathway();
                    else status(door.name + " couldn't load — try again in a moment.");
                };
                if (window.SX && typeof window.SX.sxCartographyChoosePathway === "function") openTalk();
                else if (window.SX && typeof window.SX.sxLoadTalk === "function")
                    window.SX.sxLoadTalk().then(openTalk).catch(function () {
                        status(door.name + " couldn't load — try again in a moment.");
                    });
                return;
            }
            if (door.action === "breakouts") {
                var slot = panel.querySelector("[data-group-breakout-builder]");
                if (slot && slot.scrollIntoView) slot.scrollIntoView({ behavior: "smooth", block: "start" });
                status("Breakouts — assign people to small groups below, or auto-split.");
                return;
            }
            if (door.action === "negotiation") {
                try { SexcapadesRuntime.Storage.local.set("sx-setter-purpose-sexcapades", "negotiation"); } catch (e) { /* purpose still applies live */ }
                var applyPurpose = function () {
                    if (window.SX && typeof window.SX.sxSetSetterPurpose === "function")
                        window.SX.sxSetSetterPurpose("negotiation");
                    var openBtn = document.getElementById("openNegotiation");
                    if (openBtn) openBtn.click();
                };
                if (window.SX && typeof window.SX.sxSetSetterPurpose === "function") applyPurpose();
                else if (window.SX && typeof window.SX.sxLoadScribe === "function")
                    window.SX.sxLoadScribe().then(applyPurpose).catch(function () { /* config already set */ });
                status("Negotiation — agreements first; the checklist controls the plan.");
                return;
            }
            status(door.name + " set — " + door.line +
                " Fragment controls below still compose freely.");
        }
        panel.addEventListener("change", function (ev) {
            var sel = ev.target && ev.target.closest
                ? ev.target.closest("[data-preset-door-select]") : null;
            if (!sel || !sel.value) return;
            var door = PRESET_DOORS.filter(function (d) {
                return d.id === sel.value;
            })[0];
            if (door) applyPresetDoor(door, ev);
        });
        if (typeof window !== "undefined") {
            window.SX.sxPresetDoors = { doors: PRESET_DOORS,
                reason: presetDoorReason, apply: applyPresetDoor,
                render: renderPresetDoors };
        }
        renderPresetDoors();

        try { if (window.SX.sxStats) window.SX.sxStats.renderHostSummary(); } catch (e) { window.SX.sxErrLog("host-stats", e); }
        /* First-open tap queue (YoBiche 2026-12-20): a room tap
           before the Sentinel pack lands is kept, the pack loads,
           and the tap completes — never "try again in a moment".
           One queued tap per button; failure names the retry. */
        function queueRoomTap(btn) {
            if (!btn || btn.dataset.roomTapQueued) return;
            btn.dataset.roomTapQueued = "1";
            btn.disabled = true;
            status("Loading room tools…");
            var load = window.SX && window.SX.sxLoadSentinel
                ? window.SX.sxLoadSentinel() : Promise.reject(new Error("room loader unavailable"));
            load.then(function () {
                delete btn.dataset.roomTapQueued;
                btn.disabled = false;
                if (window.SX && window.SX.sxSentinelRoom) btn.click();
                else status("Room tools could not be loaded — check your connection, then tap again to retry.", true);
            }).catch(function () {
                delete btn.dataset.roomTapQueued;
                btn.disabled = false;
                status("Room tools could not be loaded — check your connection, then tap again to retry.", true);
            });
        }
        function status(msg) {
            var el = panel.querySelector("[data-group-status]");
            if (el) el.textContent = msg;
        }
        function entries() { return preregStore().loadPreregistered(); }
        function save(list) {
            preregStore().savePreregistered(list); render(); renderPlanningSummaries();
            var api = window.SX && window.SX.sxSentinelRoom;
            if (api && api.refreshExpectedGroupToRoom) {
                api.refreshExpectedGroupToRoom().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:342", e); });
            }
        }
        function roomShell() {
            var api = window.SX && window.SX.sxSentinelRoom;
            var sess = api && api._ui && api._ui.session;
            return sess && sess.role === "host" ? sess : null;
        }
        /* Selecting Host in Stager while a room is open makes
           that profile the live host seat's rating profile on
           this device (Jason, 2026-12-25): activating the tab
           alone left a console-only (e.g. refresh-restored)
           host seat not rating, with no surface to rate on.
           Sample/archetype material never records, so picking
           one leaves the seat console-only. */
        function rateAsHostInOpenRoom(profile) {
            if (!profile || !profile.id || !roomShell()) return false;
            var sc = String(profile.sourceClass || "");
            if (["archetype-reference", "catalog-sample",
                 "local-sample", "sample-unverified",
                 "catalog-reference", "derived-group",
                 "archetype", "sample"].indexOf(sc) >= 0) return false;
            var api = window.SX && window.SX.sxSentinelRoom;
            if (api && typeof api.setRatingParticipation === "function") {
                /* Explicit rating pick: clears any explicit
                   console-only choice and syncs Sage (10h43). */
                api.setRatingParticipation(true, profile.id);
                return true;
            }
            return false;
        }
        var qrForCode = null;
        function renderRoomQr(shell) {
            var slot = panel.querySelector("[data-group-room-qr]");
            if (!slot) return;
            if (!shell) { slot.innerHTML = ""; qrForCode = null; return; }
            if (qrForCode === shell.code && slot.querySelector("img")) return;
            qrForCode = shell.code;
            slot.innerHTML = '<p class="stager-qr-label"><strong>Scan to join · ' + escHtml(shell.code) + '</strong></p>' +
                '<div data-group-qr-img aria-label="QR code to join this room"></div>' +
                '<p data-group-join-link style="word-break:break-all"></p>';
            var api = window.SX && window.SX.sxSentinelRoom;
            if (!api || !api.hostJoinLink) return;
            api.hostJoinLink().then(function (link) {
                if (!link || qrForCode !== shell.code) return;
                var linkEl = slot.querySelector("[data-group-join-link]");
                if (linkEl) { linkEl.textContent = link; linkEl.title = "Join link: " + link; }
                var imgSlot = slot.querySelector("[data-group-qr-img]");
                if (imgSlot && window.QRCode && typeof window.QRCode.toDataURL === "function") {
                    window.QRCode.toDataURL(link, { width: 200, margin: 2 }).then(function (url) {
                        if (qrForCode === shell.code)
                            imgSlot.innerHTML = '<img alt="QR code to join this room" width="200" height="200" src="' + url + '">';
                    }).catch(function () { /* link + code still work */ });
                }
            }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:373", e); });
        }
        /* Breakout group builder (Jason, 2026-12-19): assign
           staged profiles into small groups by drag or tap
           (tap a name, tap a group), or balanced auto-split.
           The plan persists on this device and breakout start
           honors it; unassigned people fill the smallest group. */
        var breakoutSelectedKey = null;
        var breakoutDragKey = null;
        var breakoutBuilderSig = "";
        function breakoutApi() {
            return window.SX && window.SX.sxSentinelRoom || null;
        }
        function breakoutPlan() {
            var api = breakoutApi();
            if (api && api.loadStagedGroupPlan) return api.loadStagedGroupPlan();
            try {
                var raw = JSON.parse(SexcapadesRuntime.Storage.local.get("sxBreakoutGroupPlan.v1") || "null");
                return { size: (raw && raw.size) || 5, groups: (raw && raw.groups) || [] };
            } catch (e) { return { size: 5, groups: [] }; }
        }
        function saveBreakoutPlan(plan) {
            var api = breakoutApi();
            if (api && api.saveStagedGroupPlan) return api.saveStagedGroupPlan(plan);
            try { SexcapadesRuntime.Storage.local.set("sxBreakoutGroupPlan.v1", JSON.stringify(plan)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:397", e); }
            return plan;
        }
        function liveBreakoutEntries(displayProfiles) {
            /* Live seats are groupable by presence (Jason,
               2026-12-22): a person in the room who did not
               share their (full) profile — unshared, partial
               or Veiled — still gets a chip here, keyed by
               seat id. Only the seat label shows; no profile
               data rides the chip. Seats already represented
               by a device profile are not duplicated. */
            var api = breakoutApi();
            var sess = api && api._ui && api._ui.session;
            if (!sess || !sess.members) return [];
            var deviceUuids = {};
            (displayProfiles || []).forEach(function (pr) {
                if (pr.uuid) deviceUuids[pr.uuid] = true;
            });
            return Object.keys(sess.members).filter(function (id) {
                var m = sess.members[id];
                if (!m || !m.admitted || m.consoleOnly) return false;
                if (api.ratingSurface &&
                    api.ratingSurface(sess, id) !== id) return false;
                if (m.profileUuid && deviceUuids[m.profileUuid])
                    return false;
                return true;
            }).map(function (id) {
                var m = sess.members[id];
                return { id: id, liveSeat: true, member: m,
                    name: m.veil
                        ? "a participant \u00b7 Veiled \u2014 private"
                        : (m.name || "a participant") };
            });
        }
        function renderBreakoutBuilder(displayProfiles) {
            var slot = panel.querySelector("[data-group-breakout-builder]");
            if (!slot) return;
            var plan = breakoutPlan();
            var keyOf = function (pr) { return pr.uuid || pr.id; };
            var sig = JSON.stringify([displayProfiles.map(function (pr) {
                return [keyOf(pr), pr.name];
            }), plan, breakoutSelectedKey]);
            if (sig === breakoutBuilderSig && slot.firstElementChild) return;
            breakoutBuilderSig = sig;
            if (displayProfiles.length < 2) {
                slot.innerHTML = '<h4 data-ui-tooltip="Drag or tap names into small groups; auto-split balances sizes. Live seats count by presence — sharing a profile is not required.">Breakout groups</h4>' +
                    '<p class="safety-hint">Needs two+ people (profiles or live seats).</p>';
                return;
            }
            var size = plan.size || 5;
            var groupCount = Math.max(plan.groups.length,
                Math.ceil(displayProfiles.length / size), 1);
            var assigned = {};
            plan.groups.forEach(function (g, gi) {
                g.forEach(function (k) { assigned[k] = gi; });
            });
            var chip = function (pr) {
                var k = keyOf(pr);
                var sel = breakoutSelectedKey === k;
                return '<button type="button" class="action-btn' + (sel ? " primary" : "") +
                    '" draggable="true" data-breakout-chip="' + escHtml(k) +
                    '" aria-pressed="' + sel + '" title="Drag into a group, or tap to select then tap a group">' +
                    escHtml(pr.name) + "</button>";
            };
            var box = function (index, label, members) {
                return '<div data-breakout-group="' + index + '" ' +
                    'style="border:1px dashed #475569;border-radius:8px;padding:4px 6px;margin:3px 0" ' +
                    'title="Tap here to put the selected profile in ' + escHtml(label) + '">' +
                    "<strong>" + escHtml(label) + "</strong> (" + members.length + ") " +
                    (members.length ? members.map(chip).join(" ")
                        : '<span class="safety-hint">empty — drag or tap a name here</span>') +
                    "</div>";
            };
            var byKey = {};
            displayProfiles.forEach(function (pr) { byKey[keyOf(pr)] = pr; });
            var html = '<h4 data-ui-tooltip="Drag or tap names into small groups; auto-split balances sizes.">Breakout groups</h4>' +
                '<div class="safety-row"><label title="Target small-group size for balanced auto-split">Size ' +
                '<input type="number" min="2" max="20" step="1" value="' + size +
                '" data-breakout-size style="width:4em"></label> ' +
                '<label title="Grouping strategy. Views use group-shared ratings only. Age and material/mental level use only what each person stated themselves in their profile (write e.g. \'material level: 3\' in About) — never inferred; unstated groups last, unguessed.">Strategy ' +
                '<select data-breakout-strategy>' +
                [["balanced","Balanced"],["similar","Similar views"],
                 ["complementary","Complementary views"],["different","Different views"],
                 ["age","Age (self-stated)"],["material","Material level (self-provided)"],
                 ["mental","Mental level (self-provided)"]].map(function (o) {
                    return '<option value="' + o[0] + '"' +
                        ((plan.strategy || "balanced") === o[0] ? " selected" : "") +
                        ">" + o[1] + "</option>";
                }).join("") + "</select></label> " +
                '<button type="button" class="action-btn primary" data-breakout-autosplit title="Split everyone by the chosen strategy — sizes differ by at most one">Auto-split</button> ' +
                '<button type="button" class="action-btn" data-breakout-add-group>Add group</button> ' +
                '<button type="button" class="action-btn" data-breakout-clear>Clear</button></div>';
            var pool = displayProfiles.filter(function (pr) {
                return !(keyOf(pr) in assigned);
            });
            html += box(-1, "Unassigned", pool);
            for (var gi = 0; gi < groupCount; gi++) {
                var members = (plan.groups[gi] || [])
                    .map(function (k) { return byKey[k]; }).filter(Boolean);
                html += box(gi, "Group " + (gi + 1), members);
            }
            slot.innerHTML = html;
        }
        function assignBreakoutKey(key, groupIndex) {
            var api = breakoutApi();
            var plan = breakoutPlan();
            if (api && api.assignStagedGroup) {
                plan = api.assignStagedGroup(plan, key, groupIndex < 0 ? null : groupIndex);
            } else {
                plan.groups = plan.groups.map(function (g) {
                    return g.filter(function (k) { return k !== key; });
                });
                if (groupIndex >= 0) {
                    while (plan.groups.length <= groupIndex) plan.groups.push([]);
                    plan.groups[groupIndex].push(key);
                }
            }
            saveBreakoutPlan(plan);
            breakoutSelectedKey = null;
            breakoutBuilderSig = "";
            render();
        }
        /* Morphing copy button (Jason, 2026-12-22): one
           Connect chat AI slot, role-aware. After hosting
           it copies the facilitator prompt; after joining
           as audience it copies the personal-agent invite.
           Distinct prompts, distinct labels; copying either
           opens Session (wire handles the switch, success
           only — manual fallback stays here). */
        function renderConnectAi(shell, sessState) {
            var slot = panel.querySelector(
                "[data-group-connect-ai]");
            if (!slot) return;
            var role = shell ? "host"
                : sessState ? "audience" : "none";
            var sig = role + ":" +
                ((shell && shell.code) ||
                 (sessState && sessState.code) || "");
            if (slot.dataset.connectSig === sig) return;
            var fb = slot.querySelector(
                "[data-room-mcp-fallback]," +
                "[data-room-agent-fallback]");
            if (fb && !fb.hidden && fb.value) return;
            slot.dataset.connectSig = sig;
            if (role === "audience") {
                slot.innerHTML =
                    '<div class="safety-row">' +
                    '<p class="safety-hint">One Sage ' +
                    'mediates this room. Your own AI can ' +
                    'read your map outside the room; AI ' +
                    'joins actively only as a breakout ' +
                    'subgroup Sage.</p></div>';
                return;
            }
            if (role === "host") {
                slot.innerHTML =
                    '<div class="safety-row" data-room-mcp ' +
                    'data-room-mcp-main>' +
                    '<span class="safety-hint" ' +
                    'data-room-mcp-status role="status" ' +
                    'aria-live="polite">Not connected.' +
                    '</span>' +
                    '<button type="button" ' +
                    'class="action-btn primary" ' +
                    'data-room-mcp-copy ' +
                    'data-room-agent-copy-role="host" ' +
                    'data-ui-tooltip="Facilitate this ' +
                    'room.">Copy Sage prompt' +
                    '</button>' +
                    '<button type="button" ' +
                    'class="action-btn" data-room-mcp-stop ' +
                    'hidden data-ui-tooltip="Disconnect the bound AI Sage. The room and its code stay; copy the prompt to connect another AI.">Disconnect AI</button>' +
            '<span class="safety-hint" data-room-mcp-disconnect-status role="status" aria-live="polite"></span>' +
                    '<textarea data-room-mcp-fallback ' +
                    'hidden readonly rows="6" ' +
                    'style="width:100%" aria-label=' +
                    '"Chat AI prompt for manual copy">' +
                    '</textarea></div>';
                applyMcpFromStore();
            }
            /* role none: static pre-room host copy stays. */
        }
        function render() {
            var shell = roomShell();
            /* Second admission strips private reply mode at once
               (forwarded to Sage), and the chip follows occupancy. */
            var soloApi = window.SX && window.SX.sxSentinelRoom;
            if (shell && soloApi && soloApi.enforceSoloReplyMode)
                soloApi.enforceSoloReplyMode();
            refreshResponsaChip(false);
            renderPresetDoors();
            renderRoomQr(shell);
            var connectSessApi = window.SX &&
                window.SX.sxSentinelRoom;
            renderConnectAi(shell,
                connectSessApi &&
                connectSessApi.roomSessionState
                ? connectSessApi.roomSessionState()
                : null);
            /* No Plan/Open-room buttons here: the numbered view
               selector carries Setter, Scribe, and Session;
               duplicating them in this line is clutter. */
            var sessApi = window.SX && window.SX.sxSentinelRoom;
            var sessState = sessApi && sessApi.roomSessionState ? sessApi.roomSessionState() : null;
            panel.querySelector("[data-group-room-shell]").innerHTML = shell
                ? "Room: <strong>" + escHtml(shell.code) + "</strong>" +
                  (shell.agenda ? " · agenda loaded" : " · lobby (plan loads automatically on entry/start)") +
                  " — guests may already be waiting in its lobby. " +
                  '<button type="button" class="action-btn" data-group-leave-room data-ui-tooltip="Leave only; the room persists.">Leave room</button>'
                : sessState
                ? "Joined room: <strong>" + escHtml(sessState.code) + "</strong> as guest. " +
                  '<button type="button" class="action-btn" data-group-leave-room data-ui-tooltip="Leave only; the room persists.">Leave room</button>'
                : "No room yet — Start room above, or Join a room someone else started. Then arrange the profiles below.";
            /* Start room is a toggle (item 26, Jason 2026-12-25):
               in a room, the same button leaves it (the room
               persists for return by code/QR); out of a room it
               starts a new one. Leave -> Start new / Join another
               all happen here in Stager, no reload. */
            var startBtn = panel.querySelector("[data-group-create-room]");
            if (startBtn) {
                var inRoomCode = shell ? shell.code
                    : sessState ? sessState.code : null;
                startBtn.disabled = false;
                startBtn.setAttribute("aria-pressed",
                    inRoomCode ? "true" : "false");
                startBtn.textContent = shell
                    ? "Room open: " + shell.code + " \u2014 tap to leave"
                    : sessState
                    ? "Joined room: " + sessState.code + " \u2014 tap to leave"
                    : "Start room";
                startBtn.setAttribute("data-ui-tooltip", inRoomCode
                    ? "Leave room " + inRoomCode + " on this device. The room persists for return by code or QR; then Start room or Join a room for a different one, no reload."
                    : "Create the room, show its QR. Plan loads automatically.");
            }
            var joinBtn = panel.querySelector("[data-group-join-qr-scan]");
            if (joinBtn) {
                var joinInRoom = !!(shell || sessState);
                joinBtn.textContent = joinInRoom
                    ? "Join a different room" : "Join a room";
                joinBtn.setAttribute("data-ui-tooltip", joinInRoom
                    ? "Leave this room on this device first (it persists), then scan the new host QR."
                    : "Scan the host QR, then choose your profile.");
            }
            var optionsSlot = panel.querySelector("[data-group-room-options]");
            if (optionsSlot && !optionsSlot.firstElementChild) {
                var roomOptionsApi = window.SX && window.SX.sxSentinelRoom;
                if (roomOptionsApi && roomOptionsApi.facilitatorModeHtml) {
                    optionsSlot.innerHTML = roomOptionsApi.facilitatorModeHtml();
                }
            }
            var voiceSlot = panel.querySelector("[data-group-voice-setup]");
            var voiceApi0 = window.SX && window.SX.sxSentinelRoom;
            var vui0 = voiceApi0 && voiceApi0._ui;
            var vsess0 = vui0 && vui0.session;
            var vtrans0 = "";
            try {
                vtrans0 = (window.SexcapadesRuntime &&
                    window.SexcapadesRuntime.Storage &&
                    window.SexcapadesRuntime.Storage.local
                        .get("sxVoiceTransportDefault")) || "";
            } catch (e) { /* in-memory transport stands */ }
            if (!vtrans0 && vui0 && vui0._voiceTransport)
                vtrans0 = vui0._voiceTransport;
            var vds0 = vui0 && vui0._discordState;
            var vinv0 = vui0 && vui0._discordInvite;
            var vsig = (vsess0 && vsess0.role !== "host"
                ? vsess0.code + ":guest:" +
                  ((vsess0.info && vsess0.info.voiceScope) || "") +
                  ":" + ((vsess0.info &&
                      vsess0.info.discordInvite &&
                      vsess0.info.discordInvite.url) || "")
                : vsess0 && vsess0.role === "host"
                ? vsess0.code + ":" +
                  ((vsess0.voice && vsess0.voice.sessionId) || "")
                : "pre-room") + "|" + (vtrans0 || "local") + "|" +
                (vds0 ? (vds0.state || "") + ":" +
                  (vds0.hearing === true ? "1"
                      : vds0.hearing === false ? "0" : "") + ":" +
                  (vds0.channel || "") + ":" + (vds0.attempt || 0)
                    : "") + "|" + ((vinv0 && vinv0.url) || "");
            if (voiceSlot && voiceApi0 && voiceApi0.voiceSetupHtml &&
                    voiceSlot.dataset.voiceSig !== vsig &&
                    !(voiceSlot.contains(document.activeElement) &&
                      /INPUT|SELECT|TEXTAREA/.test(
                          document.activeElement.tagName))) {
                voiceSlot.dataset.voiceSig = vsig;
                var voiceApi = voiceApi0;
                {
                    var vsess = vsess0;
                    var vhost = vsess && vsess.role === "host"
                        ? vsess : null;
                    var vlost = !!(vhost && voiceApi.voiceHostSessionLost &&
                        voiceApi.voiceHostSessionLost(vhost,
                            voiceApi.normalizeVoiceDescriptor &&
                            voiceApi.normalizeVoiceDescriptor(vhost.voice)));
                    voiceSlot.innerHTML = voiceApi.voiceSetupHtml(
                        vlost, !!(vhost && vhost.voice && !vlost),
                        "", vsess || vhost, !!vhost,
                        { stager: true });
                }
            }
            var rs = roomState();
            var hostConsoleOnly = !!(rs && rs.session && rs.session.active &&
                rs.hostSeat && rs.hostSeat.consoleOnly);
            if (!hostConsoleOnly && shell && sessApi &&
                    typeof sessApi.isConsoleOnly === "function") {
                hostConsoleOnly = !!sessApi.isConsoleOnly(shell);
            }
            var b = window.__sxCastBuilderHost || null;
            var profiles = b && b.profiles ? b.profiles() : [];
            var store = window.FlexcapadesStore;
            var activeId = store && store.getActiveProfileId ? store.getActiveProfileId() : null;
            var active = profiles.filter(function (p) { return p.id === activeId; })[0];
            var recEl = panel.querySelector("[data-group-recording-as]");
            if (hostConsoleOnly) {
                var liveCode = (rs && rs.session && rs.session.code) || (shell && shell.code) || "";
                recEl.innerHTML = "Recording as: <strong>Console only</strong>" +
                    (liveCode ? " (room " + escHtml(liveCode) + ")" : "") +
                    " \u2014 running controls without recording ratings on this device. Select a Host profile below to rate here.";
            } else {
                recEl.innerHTML = active
                    ? "Recording as: <strong" + (active.uuid ? ' title="Profile ' + escHtml(active.uuid) + '"' : "") + ">" + escHtml(active.name) + "</strong>"
                    : "Not recording — no own profile is active. Create or load one below.";
            }
            /* Tab order is the group order (Jason, 2026-12-18):
               profiles show in hypermap tab order, each listed
               profile has a hypermap tab, names drag to reorder,
               and the top profile is the host. Order changes by
               DRAG only: this render runs on a one-second timer,
               so it must never move the active profile to the top
               itself — doing that made clicking (or multi-selecting
               then clicking) the second profile zip it into first
               place, and snapped back any drag that took Host away
               from the active profile. A drag that changes the top
               activates the new Host in sxMoveProfileTab, so Host
               and Recording-as agree after a reorder; merely
               viewing another profile leaves the order untouched. */
            var orderedIds = typeof window.sxProfileDisplayOrderIds === "function"
                ? window.sxProfileDisplayOrderIds(profiles.map(function (p) { return p.id; }))
                : profiles.map(function (p) { return p.id; });
            var byId = {};
            profiles.forEach(function (p) { byId[p.id] = p; });
            var orderedProfiles = orderedIds.map(function (id) { return byId[id]; }).filter(Boolean);
            var hostId = orderedProfiles.length ? orderedProfiles[0].id : null;
            /* Contributed topics ride listed profiles directly
               (expected-group panel removed 2026-12-18): per-profile
               sharing scope persists as localOnly entries — never
               sent to guests as expected seats. */
            var prior = entries();
            var priorByLocal = {};
            prior.forEach(function (e) { if (e.profileLocalId) priorByLocal[e.profileLocalId] = e; });
            var capRemoved = shell && preregStore().roomCapRemovedKeys
                ? preregStore().roomCapRemovedKeys(shell.code) : [];
            var list = orderedProfiles.filter(function (p) {
                if (p.id === hostId || p.sourceClass === "derived-group")
                    return false;
                /* A person the host removed to free a cap slot is
                   not re-staged by this render. */
                return capRemoved.indexOf("uuid:" + p.uuid) < 0 &&
                    capRemoved.indexOf("local:" + p.id) < 0;
            }).map(function (p) {
                var old = priorByLocal[p.id] || {};
                return { entryId: old.entryId || ("listed-" + (p.uuid || p.id)),
                    name: p.name, profileUuid: p.uuid || null,
                    profileLocalId: p.id, source: "existing",
                    sharingScope: old.sharingScope === "group" ? "group" : "private",
                    roomCode: shell ? shell.code : (old.roomCode || null),
                    localOnly: true, sourceClass: p.sourceClass || null,
                    rosterKey: p.rosterKey || old.rosterKey || null };
            });
            var keptExpected = prior.filter(function (e) {
                return !e.localOnly && e.source === "placeholder" &&
                    capRemoved.indexOf("entry:" + e.entryId) < 0 &&
                    capRemoved.indexOf("uuid:" + e.profileUuid) < 0;
            });
            var merged = keptExpected.concat(list);
            if (JSON.stringify(merged) !== JSON.stringify(prior)) {
                preregStore().savePreregistered(merged);
                /* Staging/importing after joins counts at once:
                   refresh the live room cap (nobody is kicked if
                   this puts the room over; new joiners wait). */
                var capApi = window.SX && window.SX.sxSentinelRoom;
                if (shell && capApi && capApi.refreshExpectedGroupToRoom) {
                    capApi.refreshExpectedGroupToRoom().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10g-cast-builder-evaluate.js:585", e); });
                }
            }
            var capSlot = panel.querySelector("[data-group-room-cap]");
            if (capSlot) {
                var capRoomApi = window.SX && window.SX.sxSentinelRoom;
                var capState = shell && capRoomApi && capRoomApi.roomCapState
                    ? capRoomApi.roomCapState(shell) : null;
                capSlot.title = "Archetype/sample source profiles and a console-only host consume no slot. Over cap, the next distinct person waits at the door until the host frees a slot or uses a larger roster window (up to 25).";
                capSlot.textContent = capState
                    ? capRoomApi.roomCapSummaryText(capState) +
                      (capState.roster ? " Guests: "+capState.guestCount+" / "+capState.guestLimit+"." : "")
                    : "Cap: 5 distinct people free; next waits at the door.";
            }
            var scopeByLocal = {};
            list.forEach(function (e) { scopeByLocal[e.profileLocalId] = e.sharingScope; });
            var roomApi = window.SX && window.SX.sxSentinelRoom;
            var preselected = roomApi && roomApi.cohostPreselectIds
                ? roomApi.cohostPreselectIds() : [];
            function isPreselected(p) {
                return preselected.indexOf(p.uuid || p.id) >= 0 ||
                    preselected.indexOf(p.id) >= 0;
            }
            var displayProfiles = orderedProfiles.slice().sort(function (a, b) {
                var ra = a.id === hostId ? 0 : (isPreselected(a) ? 1 : 2);
                var rb = b.id === hostId ? 0 : (isPreselected(b) ? 1 : 2);
                return ra - rb || orderedProfiles.indexOf(a) - orderedProfiles.indexOf(b);
            });
            panel.querySelector("[data-group-profiles]").innerHTML = displayProfiles.length
                ? displayProfiles.map(function (p) {
                    var isHost = p.id === hostId;
                    var checked = !isHost && isPreselected(p);
                    return '<li data-group-profile-id="' + escHtml(p.id) + '" draggable="true" ' +
                        'title="Select Host with the radio, check Co-hosts, or drag to reorder. Double-click to edit">' +
                        '<button type="button" class="action-btn" data-group-close-profile="' + escHtml(p.id) +
                        '" data-group-close-name="' + escHtml(p.name) +
                        '" aria-label="Remove ' + escHtml(p.name) + ' from this device only" ' +
                        'title="Remove from this device only — does not remove anyone from the room">Remove from this device</button> ' +
                        '<label title="Explicitly select Host · Recording as; selecting moves this profile to the top"><input type="radio" name="sx-group-host" data-group-host-profile="' +
                        escHtml(p.id) + '"' + (isHost ? " checked" : "") + '> Host</label> ' +
                        (isHost ? "" :
                            '<label title="Checked co-host: assigned live when this person joins/admitted; can advance, admit, set Sage mode, private-word, inherit first; never receives host-only sharing"><input type="checkbox" data-group-cohost-profile="' +
                            escHtml(p.id) + '" data-group-cohost-key="' + escHtml(p.uuid || p.id) + '"' +
                            (checked ? " checked" : "") + '> Co-host</label> ') +
                        '<strong data-group-profile-name' + (p.uuid ? ' title="Profile ' + escHtml(p.uuid) + '"' : "") + '>' + escHtml(p.name) + "</strong> (" + escHtml(p.sourceClass || "profile") + ")" +
                        (isHost ? (hostConsoleOnly ? " · <strong>Host (console only)</strong>" : " · <strong>Host · Recording as</strong>") :
                            (checked ? " · <strong>Co-host ✓</strong>" : "") +
                            ' <label>Topic sharing <select data-group-scope-profile="' + escHtml(p.id) + '">' +
                            '<option value="private"' + (scopeByLocal[p.id] !== "group" ? " selected" : "") + ">private</option>" +
                            '<option value="group"' + (scopeByLocal[p.id] === "group" ? " selected" : "") + ">group-shared opt-in</option>" +
                            "</select></label>") +
                        "</li>";
                }).join("")
                : "<li>No profiles opened yet.</li>";
            var presenceSlot = panel.querySelector("[data-group-live-presence]");
            if (presenceSlot) {
                var psess = roomApi && roomApi._ui && roomApi._ui.session;
                if (!psess || !psess.members) {
                    if (presenceSlot.dataset.presenceSig !== "none") {
                        presenceSlot.dataset.presenceSig = "none";
                        presenceSlot.innerHTML = '<p class="safety-hint">No room open yet — people who join appear here. Being live does not share their profile with the host.</p>';
                    }
                } else {
                    /* Full roster moderation home (Jason,
                       2026-12-22 22:16): every live seat
                       with the same moderation controls
                       Session's scoped list uses (co-host,
                       enroll device, remove seat, roster
                       invite, mute, nudge, follow up).
                       Sig-guarded so the one-second render
                       never clobbers a control in use. */
                    var pids = Object.keys(psess.members);
                    var psig = psess.code + "|" + pids.sort().map(function (id) {
                        var m = psess.members[id] || {};
                        return [id, m.admitted ? 1 : 0, m.veil ? 1 : 0,
                            m.authority || "", (m.share || {}).audience || "",
                            m.prereg && m.prereg.status || ""].join(":");
                    }).join("|") + "|" + JSON.stringify(
                        (psess.assignment || {}).cohostSeatIds || []);
                    if (presenceSlot.dataset.presenceSig !== psig) {
                        presenceSlot.dataset.presenceSig = psig;
                        var admittedCount = pids.filter(function (id) {
                            return psess.members[id] && psess.members[id].admitted;
                        }).length;
                        var waitingCount = pids.length - admittedCount;
                        presenceSlot.innerHTML = '<p class="safety-hint">Room ' + escHtml(psess.code || "") +
                            ' · ' + admittedCount + ' live' +
                            (waitingCount ? ' · ' + waitingCount + ' waiting at the door — admit or turn away below' : '') +
                            '. Full roster moderation lives here; Session shows urgent/recent only.</p>' +
                            (waitingCount && psess.role === "host"
                                ? '<ul class="gw-link-log" data-group-waiting>' +
                                  pids.filter(function (id) { return id !== psess.me && !psess.members[id].admitted; })
                                  .map(function (id) { var wm = psess.members[id];
                                      return '<li>' + escHtml(wm.name || "Guest") + ' — waiting (' +
                                          escHtml(String(wm.waitingReason || "approval").replace(/-/g, " ")) + ')' +
                                          ' <button type="button" class="action-btn primary" data-group-admit="' + escHtml(id) + '">Admit</button>' +
                                          ' <button type="button" class="action-btn" data-group-turn-away="' + escHtml(id) + '">Turn away</button></li>';
                                  }).join("") + '</ul>'
                                : '') +
                            (roomApi.membersHtml
                                ? '<ul class="gw-link-log" data-group-live-members>' +
                                  roomApi.membersHtml(psess, null) + '</ul>'
                                : '');
                    }
                }
            }
            renderBreakoutBuilder(displayProfiles.concat(
                liveBreakoutEntries(displayProfiles)));
            var api = preregStore();
            var contributed = api.preregisteredContributedTopics && b
                ? api.preregisteredContributedTopics(list, {
                    veilAllowedTopicIds: function (id) { return b.veilAllowedTopicIds(id); },
                    ratedTopicIds: function (id) { return b.targetRatedTopicIds("opened:" + id); },
                    topicLabel: function (tid) { return tid; }
                }) : [];
            panel.querySelector("[data-group-contributed]").textContent = contributed.length
                ? "Contributed topics: " +
                  contributed.map(function (c) { return c.topicId + " (" + c.from.join(", ") + ")"; }).join("; ")
                : "No contributed topics — group-shared opt-in adds Veil-allowed rated topics.";
        }
        panel.addEventListener("change", function (ev) {
            var t = ev.target;
            if (t && t.matches && t.matches("[data-breakout-strategy]")) {
                var stratPlan = breakoutPlan();
                stratPlan.strategy = t.value;
                saveBreakoutPlan(stratPlan);
                breakoutBuilderSig = "";
                render();
                return;
            }
            if (t && t.matches && t.matches("[data-breakout-size]")) {
                var sizePlan = breakoutPlan();
                sizePlan.size = Math.max(2, Math.min(20, Number(t.value) || 5));
                saveBreakoutPlan(sizePlan);
                breakoutBuilderSig = "";
                render();
                return;
            }
        });
        panel.addEventListener("click", function (ev) {
            var t = ev.target;
            if (!t || !t.getAttribute) return;
            var chipEl = t.closest ? t.closest("[data-breakout-chip]") : null;
            if (chipEl) {
                var ck = chipEl.getAttribute("data-breakout-chip");
                breakoutSelectedKey = breakoutSelectedKey === ck ? null : ck;
                breakoutBuilderSig = "";
                render();
                if (breakoutSelectedKey) status("Selected — now tap a group to put them there, or Unassigned to take them out.");
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-breakout-autosplit")) {
                var bApi = breakoutApi();
                var bHost = window.__sxCastBuilderHost || null;
                var profs = bHost && bHost.profiles ? bHost.profiles() : [];
                var sizeEl = panel.querySelector("[data-breakout-size]");
                var splitSize = Math.max(2, Math.min(20, Number(sizeEl && sizeEl.value) || 5));
                var strategyEl = panel.querySelector("[data-breakout-strategy]");
                var strategy = strategyEl ? strategyEl.value : "balanced";
                var listed = profs.filter(function (pr) {
                    return pr.sourceClass !== "derived-group";
                }).concat(liveBreakoutEntries(profs));
                var scopeByLocal = {};
                entries().forEach(function (e) {
                    if (e.profileLocalId) scopeByLocal[e.profileLocalId] = e.sharingScope;
                });
                var sess = bApi && bApi._ui && bApi._ui.session;
                var memberByUuid = {};
                if (sess && sess.members) Object.keys(sess.members).forEach(function (id) {
                    var m = sess.members[id];
                    if (m && m.profileUuid) memberByUuid[m.profileUuid] = m;
                });
                var leafMean = function (ratings) {
                    var vals = [];
                    var walk = function (v) {
                        if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
                        else if (v && typeof v === "object")
                            Object.keys(v).forEach(function (k) { walk(v[k]); });
                    };
                    walk(ratings || {});
                    return vals.length
                        ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length
                        : null;
                };
                var splitEntries = listed.map(function (pr) {
                    var member = pr.liveSeat ? pr.member
                        : (pr.uuid ? memberByUuid[pr.uuid] : null);
                    var consent = member && member.share || {};
                    var detailFields = consent.detailFields || [];
                    var detailsOk = member && !member.veil &&
                        !consent.veiled &&
                        consent.audience !== "private";
                    var details = detailsOk
                        ? (member.details || null) : null;
                    var ageText = details &&
                        detailFields.indexOf("ageLocation") >= 0 &&
                        details.ageLocation
                        ? String(details.ageLocation.age || details.ageLocation) : "";
                    var ageMatch = ageText.match(/\b(\d{1,3})\b/);
                    var levelDetails = details &&
                        ["about", "basics", "labels"].some(
                            function (f) {
                                return detailFields.indexOf(f) >= 0;
                            }) ? details : null;
                    var ratings = null;
                    if (pr.liveSeat) {
                        ratings = member && member.ratings;
                    } else {
                        try {
                            var st = window.SX && window.SX.State;
                            if (st && st.getRatings) ratings = st.getRatings(pr.id);
                        } catch (e) { ratings = null; }
                    }
                    var groupShared = pr.liveSeat
                        ? (member && !member.veil && !consent.veiled &&
                           consent.audience === "group")
                        : scopeByLocal[pr.id] === "group";
                    return { key: pr.uuid || pr.id,
                        // Views: group-shared opt-in only, as
                        // in-room. Everyone else still groups
                        // by presence in every strategy.
                        score: groupShared ? leafMean(ratings) : null,
                        age: ageMatch ? Number(ageMatch[1]) : null,
                        material: bApi && bApi.selfProvidedLevel
                            ? bApi.selfProvidedLevel(levelDetails, "material") : null,
                        mental: bApi && bApi.selfProvidedLevel
                            ? bApi.selfProvidedLevel(levelDetails, "mental") : null };
                });
                var split = bApi && bApi.strategySplitEntries
                    ? bApi.strategySplitEntries(splitEntries, splitSize, strategy)
                    : { size: splitSize, strategy: strategy,
                        groups: [splitEntries.map(function (e) { return e.key; })] };
                saveBreakoutPlan(split);
                breakoutSelectedKey = null;
                breakoutBuilderSig = "";
                render();
                status("Auto-split (" + strategy + "): " + split.groups.length +
                    " group" + (split.groups.length === 1 ? "" : "s") +
                    " of " + split.groups.map(function (g) { return g.length; }).join("/") +
                    ". Drag or tap names to adjust.");
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-breakout-add-group")) {
                var addPlan = breakoutPlan();
                addPlan.groups.push([]);
                saveBreakoutPlan(addPlan);
                breakoutBuilderSig = "";
                render();
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-breakout-clear")) {
                var clearPlan = breakoutPlan();
                saveBreakoutPlan({ size: clearPlan.size, groups: [] });
                breakoutSelectedKey = null;
                breakoutBuilderSig = "";
                render();
                status("Breakout groups cleared — everyone is unassigned.");
                return;
            }
            var groupEl = t.closest ? t.closest("[data-breakout-group]") : null;
            if (groupEl && breakoutSelectedKey) {
                assignBreakoutKey(breakoutSelectedKey,
                    Number(groupEl.getAttribute("data-breakout-group")));
                status("Assigned. Breakout start keeps staged groups; unassigned fill the smallest.");
                return;
            }
            /* Carry into prompt (Phase 1, 2026-12-21): the
               buttons render here in Stager (facilitatorModeHtml
               room-options slot), so the click branch lives here
               too — it previously sat only in the Session card
               handler, where the buttons never render, and the
               Stager buttons were dead. */
            if (t.matches && t.matches("[data-room-carry]")) {
                var carryApi = window.SX && window.SX.sxSentinelRoom;
                if (carryApi && carryApi.setCarry) {
                    carryApi.setCarry(t.getAttribute("data-room-carry"));
                }
                return;
            }
            if (t.matches && t.matches("[data-room-facilitator-mode]")) {
                var facilitatorApi = window.SX && window.SX.sxSentinelRoom;
                if (facilitatorApi && facilitatorApi.setFacilitatorMode) {
                    facilitatorApi.setFacilitatorMode(t.getAttribute("data-room-facilitator-mode"));
                }
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-create-room")) {
                var roomApi = window.SX && window.SX.sxSentinelRoom;
                if (!roomApi || !roomApi.createRoomShell) { queueRoomTap(t); return; }
                /* Toggle off (item 26): already in a room -> this
                   tap leaves it on this device (room persists).
                   The next tap starts a new room, same Stager,
                   no reload. */
                var toggleState = roomApi.roomSessionState
                    ? roomApi.roomSessionState() : null;
                if (toggleState) {
                    if (!roomApi.leaveRoom) { queueRoomTap(t); return; }
                    t.disabled = true;
                    status("Leaving room " + toggleState.code +
                        " on this device \u2014 it persists for return by code or QR.");
                    Promise.resolve(roomApi.leaveRoom()).then(function () {
                        t.disabled = false;
                        render();
                        var stillIn = roomApi.roomSessionState
                            ? roomApi.roomSessionState() : null;
                        status(stillIn
                            ? "Could not leave room " + stillIn.code +
                              " on this device. Use Leave room, then Start room again."
                            : "You left room " + toggleState.code +
                              " \u2014 it persists for return by code or QR. " +
                              "Tap Start room for a new room, or Join a room for someone else's.");
                    }).catch(function () {
                        t.disabled = false;
                        render();
                        status("Could not leave the current room on this device. Use Leave room, then Start room again.");
                    });
                    return;
                }
                t.disabled = true; status("Starting room…");
                roomApi.createRoomShell().then(function (sess) {
                    /* Stay in Stager (Jason, 2026-12-22):
                       hosting does NOT auto-switch to
                       Session. The facilitator copy button
                       is next; copying it opens Session
                       while the host switches tabs to
                       paste into their LLM. Explicit
                       Session navigation still switches. */
                    render();
                    status("Room " + (sess && sess.code ? sess.code : "") + " open — staying in Stager.");
                    var copyBtn = panel.querySelector(
                        "[data-group-connect-ai] " +
                        "[data-room-mcp-copy]");
                    if (copyBtn && copyBtn.focus)
                        copyBtn.focus();
                }).catch(function (e) {
                    t.disabled = false;
                    status((e && e.error) || "Could not start the room.", true);
                });
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-leave-room")) {
                var leaveApi = window.SX && window.SX.sxSentinelRoom;
                if (!leaveApi || !leaveApi.leaveRoom) { queueRoomTap(t); return; }
                t.disabled = true;
                Promise.resolve(leaveApi.leaveRoom()).then(function () {
                    render();
                    status("You left the room — it persists for return by code or QR. Start room or Join a room above for a different one.");
                });
                return;
            }
            if (t.hasAttribute && t.hasAttribute("data-group-join-qr-scan")) {
                var joinApi = window.SX && window.SX.sxSentinelRoom;
                if (!joinApi || !joinApi.openJoinScanner) { queueRoomTap(t); return; }
                /* Join while already in a room (Jason, 2026-12-19):
                   leave the current room on this device first (same
                   leave semantics as Leave room — the room persists
                   server-side, host console included, nothing is
                   deleted), then open the join flow. If the leave
                   does not clear the session, say so plainly and do
                   not half-join. */
                var inRoom = joinApi.roomSessionState
                    ? joinApi.roomSessionState() : null;
                if (!inRoom) { joinApi.openJoinScanner(); return; }
                if (!joinApi.leaveRoom) { queueRoomTap(t); return; }
                t.disabled = true;
                status("Leaving room " + inRoom.code + " on this device first — it persists for return by code or QR.");
                Promise.resolve(joinApi.leaveRoom()).then(function () {
                    t.disabled = false;
                    var still = joinApi.roomSessionState
                        ? joinApi.roomSessionState() : null;
                    if (still) {
                        status("Could not leave room " + still.code + " on this device, so joining did not start. Use Leave room, then Join a room again.");
                        render();
                        return;
                    }
                    render();
                    joinApi.openJoinScanner();
                }).catch(function () {
                    t.disabled = false;
                    status("Could not leave the current room on this device, so joining did not start. Use Leave room, then Join a room again.");
                    render();
                });
                return;
            }
            var nameEl = t.closest ? t.closest("[data-group-profile-name]") : null;
            if (nameEl) {
                /* Clicking a name activates that profile (Ctrl/Cmd
                   toggles group multi-select), as the removed
                   Stager chips did; Host/Co-host stay on the
                   radio/checkbox beside it. */
                var liEl = nameEl.closest("[data-group-profile-id]");
                var pid2 = liEl && liEl.getAttribute("data-group-profile-id");
                var tab2 = pid2 && document.querySelector(
                    '#profileTabs button[data-view="' + pid2 + '"]');
                if ((ev.ctrlKey || ev.metaKey) && tab2) {
                    tab2.dispatchEvent(new MouseEvent("click",
                        { bubbles: true, ctrlKey: true, metaKey: !!ev.metaKey }));
                } else if (tab2) tab2.click();
                else if (pid2 && window.FlexcapadesStore)
                    window.FlexcapadesStore.setActiveProfileId(pid2);
                return;
            }
            var admitBtn = t.closest ? t.closest("[data-group-admit]") : null;
            var turnBtn = t.closest ? t.closest("[data-group-turn-away]") : null;
            if (admitBtn || turnBtn) {
                var sessApi = window.SX && window.SX.sxSentinelRoom;
                var sess = sessApi && sessApi._ui && sessApi._ui.session;
                if (sess && sess.role === "host") {
                    if (admitBtn) sess.admit(admitBtn.getAttribute("data-group-admit"));
                    else if (sessApi.rejectMember) sessApi.rejectMember(turnBtn.getAttribute("data-group-turn-away"));
                    else sess.post("reject", { who: turnBtn.getAttribute("data-group-turn-away") },
                        turnBtn.getAttribute("data-group-turn-away"));
                    status(admitBtn ? "Admitted." : "Turned away.");
                    var ps=panel.querySelector("[data-group-live-presence]"); if(ps) delete ps.dataset.presenceSig; render();
                }
                return;
            }
            var addBtn = t.closest ? t.closest("[data-group-add-profile]") : null;
            if (addBtn) {
                /* Same pop-down component as the hypermap plus:
                   one menu element, placed at this trigger. */
                if (window.SX && typeof window.SX.SX_TOGGLE_ADD_PROFILE_MENU === "function") {
                    window.SX.SX_TOGGLE_ADD_PROFILE_MENU(addBtn);
                } else {
                    var hyperPlus = document.querySelector("#profileTabs [data-add-profile]");
                    if (hyperPlus) hyperPlus.click();
                    else status("Add-profile menu is unavailable in this view.");
                }
                return;
            }
            var closeProfile = t.getAttribute("data-group-close-profile");
            if (closeProfile) {
                /* Item 16 (Jason, 2026-12-25): local-profile removal
                   vs room-participant removal must be visibly
                   distinct. This button only closes the profile on
                   THIS device; a live room seat is untouched. The
                   room-removal path (removeRoomPerson) sets the
                   bypass flag so its own confirm is the only one. */
                var closeName = t.getAttribute("data-group-close-name") || "that profile";
                var bypass = window.__sxRoomRemovalClose === closeProfile;
                if (bypass) window.__sxRoomRemovalClose = null;
                if (!bypass && typeof window.confirm === "function" &&
                    !window.confirm("Remove " + closeName + " from THIS DEVICE only?\n\n" +
                        "This closes their profile tab here. It does NOT remove anyone " +
                        "from the room — a live seat stays in the room. " +
                        "To remove a person from the room, use \u201cRemove from room\u201d " +
                        "in the live roster below."))
                    return;
                var closeBtn = document.querySelector(
                    '#profileTabs [data-close-profile="' + closeProfile + '"]');
                if (closeBtn) { closeBtn.click(); status(closeName + " removed from this device only — room seats unchanged."); }
                else status("That profile has no open tab on this device.");
                SexcapadesRuntime.TimerManager.setTimeout(render, 300);
                return;
            }
            var action = t.getAttribute("data-group-action");
            if (action) {
                var target = document.getElementById(action);
                if (target) { target.click(); status("Opened " + t.textContent + " — the profile lands back here in Stager."); }
                else status(t.textContent + " is unavailable in this view; the + button under Profiles on this device adds profiles here.");
                return;
            }
        });
        var dragProfileId = null;
        panel.addEventListener("dragstart", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (!li || (ev.target.closest && ev.target.closest("button,select,input"))) return;
            dragProfileId = li.getAttribute("data-group-profile-id");
            if (ev.dataTransfer) {
                ev.dataTransfer.setData("text/plain", dragProfileId);
                ev.dataTransfer.effectAllowed = "move";
            }
        });
        panel.addEventListener("dragover", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (li && dragProfileId) ev.preventDefault();
        });
        panel.addEventListener("drop", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (!li) return;
            ev.preventDefault();
            var id = dragProfileId ||
                (ev.dataTransfer && ev.dataTransfer.getData("text/plain"));
            var targetId = li.getAttribute("data-group-profile-id");
            dragProfileId = null;
            if (!id || id === targetId || typeof window.sxMoveProfileTab !== "function") return;
            var beforeTop = panel.querySelector("[data-group-profile-id]");
            var beforeHostId = beforeTop && beforeTop.getAttribute("data-group-profile-id");
            window.sxMoveProfileTab(id, targetId);
            var optionsSlot = panel.querySelector("[data-group-room-options]");
            if (optionsSlot && !optionsSlot.firstElementChild) {
                var roomOptionsApi = window.SX && window.SX.sxSentinelRoom;
                if (roomOptionsApi && roomOptionsApi.facilitatorModeHtml) {
                    optionsSlot.innerHTML = roomOptionsApi.facilitatorModeHtml();
                }
            }
            var b = window.__sxCastBuilderHost || null;
            var profs = b && b.profiles ? b.profiles() : [];
            var order = typeof window.sxProfileDisplayOrderIds === "function"
                ? window.sxProfileDisplayOrderIds(profs.map(function (x) { return x.id; })) : [];
            var newHost = profs.filter(function (x) { return x.id === order[0]; })[0];
            if (newHost && newHost.id !== beforeHostId) {
                var tab = document.querySelector('#profileTabs button[data-view="' + newHost.id + '"]');
                if (tab) tab.click();
                else if (window.FlexcapadesStore) window.FlexcapadesStore.setActiveProfileId(newHost.id);
                rateAsHostInOpenRoom(newHost);
                status("Host changed: " + newHost.name + " is now top — Host \u00b7 Recording as " +
                    newHost.name + (roomShell()
                        ? ". The open room announces the host-profile change; ratings already made stay on the profile that made them."
                        : "."));
            } else {
                status("Profile order updated — hypermap tabs follow the same order.");
            }
            render();
        });
        panel.addEventListener("dragend", function () { dragProfileId = null; });
        panel.addEventListener("dragstart", function (ev) {
            var chipEl = ev.target && ev.target.closest
                ? ev.target.closest("[data-breakout-chip]") : null;
            if (!chipEl) return;
            breakoutDragKey = chipEl.getAttribute("data-breakout-chip");
            if (ev.dataTransfer) {
                ev.dataTransfer.setData("text/plain", breakoutDragKey);
                ev.dataTransfer.effectAllowed = "move";
            }
        });
        panel.addEventListener("dragover", function (ev) {
            var groupEl = ev.target && ev.target.closest
                ? ev.target.closest("[data-breakout-group]") : null;
            if (groupEl && breakoutDragKey) ev.preventDefault();
        });
        panel.addEventListener("drop", function (ev) {
            var groupEl = ev.target && ev.target.closest
                ? ev.target.closest("[data-breakout-group]") : null;
            if (!groupEl || !breakoutDragKey) return;
            ev.preventDefault();
            ev.stopPropagation();
            var key = breakoutDragKey;
            breakoutDragKey = null;
            assignBreakoutKey(key, Number(groupEl.getAttribute("data-breakout-group")));
            status("Assigned. Breakout start keeps staged groups; unassigned fill the smallest.");
        });
        panel.addEventListener("dblclick", function (ev) {
            var li = ev.target && ev.target.closest
                ? ev.target.closest("[data-group-profile-id]") : null;
            if (!li) return;
            var pid = li.getAttribute("data-group-profile-id");
            var tab = document.querySelector('#profileTabs button[data-view="' + pid + '"]');
            if (tab) tab.click();
            else if (window.FlexcapadesStore) window.FlexcapadesStore.setActiveProfileId(pid);
            var edit = document.getElementById("editCenterProfile");
            if (edit) { edit.click(); status("Editing profile — it is now active. Select its Host radio to make it Host · Recording as."); }
            else status("Profile editor is unavailable in this view.");
            render();
        });
        panel.addEventListener("change", function (ev) {
            var t = ev.target;
            if (!t || !t.getAttribute) return;
            var hostProfileId = t.getAttribute("data-group-host-profile");
            if (hostProfileId && t.checked) {
                var b2 = window.__sxCastBuilderHost || null;
                var profs2 = b2 && b2.profiles ? b2.profiles() : [];
                var order2 = typeof window.sxProfileDisplayOrderIds === "function"
                    ? window.sxProfileDisplayOrderIds(profs2.map(function (x) { return x.id; })) : [];
                var chosen = profs2.filter(function (x) { return x.id === hostProfileId; })[0];
                if (chosen && order2[0] !== hostProfileId &&
                    typeof window.sxMoveProfileTab === "function") {
                    window.sxMoveProfileTab(hostProfileId, order2[0]);
                }
                var tab2 = document.querySelector('#profileTabs button[data-view="' + hostProfileId + '"]');
                if (tab2) tab2.click();
                else if (window.FlexcapadesStore) window.FlexcapadesStore.setActiveProfileId(hostProfileId);
                var hostRatesNow = rateAsHostInOpenRoom(chosen || { id: hostProfileId });
                status("Host selected: " + (chosen ? chosen.name : hostProfileId) +
                    " is now top — Host · Recording as " + (chosen ? chosen.name : hostProfileId) +
                    (roomShell() && hostRatesNow ? ". The open room announces the host-profile change and Sage is told automatically; ratings already made stay on the profile that made them."
                     : roomShell() ? ". Sample/archetype material never records, so the open room's host seat stays console only — pick a real profile to rate on this device."
                     : "."));
                render();
                return;
            }
            var cohostKey = t.getAttribute("data-group-cohost-key");
            if (cohostKey) {
                var api2 = window.SX && window.SX.sxSentinelRoom;
                if (api2 && api2.setCohostPreselect) api2.setCohostPreselect(cohostKey, !!t.checked);
                var b3 = window.__sxCastBuilderHost || null;
                var prof3 = b3 && b3.profiles ? b3.profiles().filter(function (x) {
                    return (x.uuid || x.id) === cohostKey || x.id === t.getAttribute("data-group-cohost-profile");
                })[0] : null;
                if (api2 && api2.setCohostByProfileUuid && prof3 && prof3.uuid) {
                    api2.setCohostByProfileUuid(prof3.uuid, !!t.checked);
                }
                status(t.checked
                    ? "Co-host checked: " + (prof3 ? prof3.name : "profile") +
                      " will be assigned live when they join/admitted (or now, if already in the room)."
                    : "Co-host unchecked: " + (prof3 ? prof3.name : "profile") + ".");
                render();
                return;
            }
            var profileId = t.getAttribute("data-group-scope-profile");
            if (!profileId) return;
            save(entries().map(function (e) {
                if (e.profileLocalId === profileId) e.sharingScope = t.value === "group" ? "group" : "private";
                return e;
            }));
            status(t.value === "group"
                ? "Group-shared opt-in set: Veil-allowed rated topics from this host-local profile now contribute to planning."
                : "Private: this profile contributes no topics to planning.");
        });
        render();
        applyMcpFromStore();
        /* Subscribe to unified RoomStore (P3): reactive updates
           whenever Session mutates room/hostSeat/MCP/occupancy/voice
           state, eliminating Stager <-> Session drift and 1s lag. */
        var rsSub = roomStore();
        if (rsSub && typeof rsSub.subscribe === "function") {
            panel.__sxUnsubRoomStore = rsSub.subscribe(function (_next, _prev, changed) {
                if (changed && changed.indexOf("mcp") >= 0) applyMcpFromStore();
                if (!changed || changed.some(function (k) { return k !== "mcp"; })) {
                    if (!(document.activeElement && panel.contains(document.activeElement) &&
                            /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) {
                        render();
                    }
                }
            });
        }
        panel.__sxRenderGroup = render;
        return panel;
    }
        return mountGroupBuilder;
    }
    window.__sxCastBuilderGroupBuilder = { create: createMountGroupBuilder };
})();
