/* ================================================================
   10h18-sentinel-respond-render.js — Session room, Phase 3 UI
   render seam (Respond panel, 2026-12-22): flow ledger / wrap-up / private-ask / pulse pair / transcript
   wrapper / Respond tabs+surface / bring-agent / recipient
   privacy text / message composer —
   extracted from 10h-sentinel-room.js. Loaded before 10h in the
   bundle; required directly under Node. Bodies/strings moved
   verbatim; deps passed in, api destructured back under the
   same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var esc = deps.esc;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var canControlRoom = deps.canControlRoom;
        var liveFlowMarkers = deps.liveFlowMarkers;
        var topicLabel = deps.topicLabel;
        var PULSE_CUE_COOLDOWN_MS = deps.PULSE_CUE_COOLDOWN_MS;
        var roomSkin = deps.roomSkin;
        var pulseEnduranceNoun = deps.pulseEnduranceNoun;
        var pulseStale = deps.pulseStale;
        var pulseSliderHtml = deps.pulseSliderHtml;
        var depthControlHtml = deps.depthControlHtml;
        var profileHeatHtml = deps.profileHeatHtml;
        var transcriptFeedHtml = deps.transcriptFeedHtml;
        var breakoutDecisionHtml = deps.breakoutDecisionHtml;
        var ixHtml = deps.ixHtml;
        var whisperTargets = deps.whisperTargets;
        var whisperListHtml = deps.whisperListHtml;

    function flowLedgerHtml(s, part, zone) {
        var mine = (s.myFlowQuestions || [])
            .filter(function (q) { return q.status !== "answered"; });
        var group = (s.role === "host" ||
                isBreakoutFacilitator(s))
            ? (s.flowQuestions || []).filter(function (q) {
                return q.audience === "group" &&
                    q.status !== "answered"; })
            : (s.flowGroupQuestions || []);
        var privateCount = (s.flowQuestions || [])
            .filter(function (q) {
                return q.audience === "private" &&
                    q.status !== "answered"; }).length;
        var groupList = group.map(function (q) {
            return "<li>[" + esc(q.status) + "] " + esc(q.text) +
                (q.forName ? " — for " + esc(q.forName) : "") +
                " — " + esc(q.name || "a participant") + "</li>";
        }).join("");
        var mineList = mine.map(function (q) {
            var confirm = q.status === "answered_proposed"
                ? "<br><strong>Facilitator thinks discussion " +
                  "answered this. Did it?</strong> " +
                  '<button type="button" class="action-btn" ' +
                  'data-flow-asker-confirm="yes" data-qid="' +
                  esc(q.id) + '">Yes, answered</button> ' +
                  '<button type="button" class="action-btn" ' +
                  'data-flow-asker-confirm="no" data-qid="' +
                  esc(q.id) + '">Not yet</button>'
                : "";
            return "<li>Your " + esc(q.audience) +
                " question [" + esc(q.status) + "]" +
                (q.forName ? " for " + esc(q.forName) : "") +
                ": " + esc(q.text) + confirm + "</li>";
        }).join("");
        var proposals = (s.myCommitmentProposals || [])
            .map(function (pr) {
                return "<li>Proposed commitment: " +
                    esc(pr.text) + "<br>" +
                    '<button type="button" class="action-btn" ' +
                    'data-flow-commitment-response="yes" ' +
                    'data-pid="' + esc(pr.id) +
                    '">Confirm — record it</button> ' +
                    '<button type="button" class="action-btn" ' +
                    'data-flow-commitment-response="no" ' +
                    'data-pid="' + esc(pr.id) +
                    '">Decline</button></li>';
            }).join("");
        var commitments = (s.flowCommitments || []).map(
            function (c) {
                return "<li>" + esc(c.text) + " — " +
                    esc(c.name || "a participant") + "</li>";
            }).join("");
        var markerCue = "";
        var liveMarkers = (s.role === "host" ||
                isBreakoutFacilitator(s))
            ? liveFlowMarkers(s) : null;
        if (liveMarkers) {
            ["agreement", "tension"].forEach(function (k) {
                if (liveMarkers[k]) {
                    markerCue += "<p class=\"safety-hint\">" +
                        "<strong>Moment marker:</strong> " +
                        esc(liveMarkers[k].band) +
                        " signalled " + k +
                        " (aggregate only, no names).</p>";
                }
            });
        }
        /* No separate Write disclosure (Jason, 2026-12-21):
           queueing/parking happens in the one recipient-
           pulldown composer above; this section only shows
           the accumulating queue, moment markers, and
           commitments inside that same Respond surface. */
        var queueHtml = '<section data-room-flow-ledger ' +
            'aria-label="Question queue, moment, commitments">' +
            '<p class="safety-hint"><strong ' +
            'data-ui-tooltip="Queue a question for the group ' +
            'or privately, or park one for wrap-up, from the ' +
            'recipient pulldown above. If discussion answers ' +
            'a queued question, the facilitator marks it and ' +
            'you confirm before it clears. Parked questions ' +
            'stay visible here and in close-out.">' +
            "Question queue &amp; parked</strong></p>" +
            ((s.role === "host" || isBreakoutFacilitator(s)) &&
                privateCount
                ? '<p class="safety-hint">' + privateCount +
                  ' private queued question(s); text is never ' +
                  'shown here.</p>' : "") +
            (groupList
                ? '<ul class="gw-link-log" data-flow-group-queue>' +
                  groupList + "</ul>" : "") +
            (mineList
                ? '<ul class="gw-link-log" data-flow-my-queue>' +
                  mineList + "</ul>" : "") +
            (!groupList && !mineList && !privateCount
                ? '<p class="safety-hint" ' +
                  'data-flow-queue-none>None</p>' : "") +
            "</section>";
        if (part === "queue") return queueHtml;
        var momentHtml = '<section data-room-flow-ledger ' +
            'aria-label="How this moment landed">' +
            /* One moment-button family, listed together, buttons
               separate (Jason, 2026-12-21): That landed / Tension
               here (one tap, anonymous aggregate) beside I moved /
               I learned / I am unconvinced (per-topic, because in
               your words first). */
            '<p class="safety-hint"><strong data-ui-tooltip="One family: That landed / Tension here are one tap, anonymous aggregate only. I moved / I learned / I am unconvinced attach to the topic on screen — write your because first, recorded in your words, confirmed by you.">How this moment landed' +
            (s.focus ? " — on this topic: " + esc(topicLabel(s.focus.topicId)) : "") +
            '</strong></p>' +
            (zone === "entry" ? "" : markerCue +
            (markerCue ? "" :
            '<p class="safety-hint">No moment signals yet.</p>')) +
            (zone === "history" ? "" :
            '<textarea data-conv-changed-text rows="2" ' +
            'maxlength="500" style="width:100%" placeholder="' +
            'Because\u2026 (for I moved / I learned / I am unconvinced)" ' +
            'aria-label="Changed mind because"></textarea>' +
            '<div class="safety-row" data-room-moment-buttons>' +
            '<button type="button" class="action-btn" ' +
            'data-flow-marker="agreement">That landed</button>' +
            '<button type="button" class="action-btn" ' +
            'data-flow-marker="tension">Tension here</button>' +
            '<button type="button" class="action-btn" data-conv-changed="moved">I moved</button>' +
            '<button type="button" class="action-btn" data-conv-changed="learned">I learned</button>' +
            '<button type="button" class="action-btn" data-conv-changed="unconvinced">I am unconvinced</button></div>') +
            '</section>';
        var commitmentHtml = '<section data-room-flow-ledger ' +
            'aria-label="Commitments">' +
            '<p class="safety-hint"><strong data-ui-tooltip="Promises people made in this session, and any carried over from before — who promised what. Recorded only by the person who made it; nobody is volunteered.">Commitments made in this session</strong></p>' +
            (zone === "entry" ? "" : (proposals
                ? '<ul class="gw-link-log">' + proposals +
                  "</ul>" : "") +
            (commitments
                ? '<ul class="gw-link-log" data-flow-commitments>' +
                  commitments + "</ul>"
                : '<p class="safety-hint" tabindex="0" ' +
            'data-ui-tooltip="When someone promises ' +
            "something, it is recorded here with their " +
            'name." aria-label="None yet — when someone promises something, it is recorded here with their name.">None yet</p>')) +
            (zone === "history" ? "" :
            '<textarea data-flow-commitment-text rows="2" ' +
            'maxlength="500" style="width:100%" ' +
            'placeholder="I will…" ' +
            'aria-label="My commitment"></textarea>' +
            '<div class="safety-row">' +
            '<button type="button" class="action-btn" ' +
            'data-ui-tooltip="Records this as your commitment, under your name, for follow-through. One click is the confirmation." ' +
            'data-flow-record-commitment>' +
            'Record commitment</button></div>') + '</section>';
        if (part === "moment") return momentHtml;
        if (part === "commitment") return commitmentHtml;
        return queueHtml + momentHtml + commitmentHtml;
    }
    /* Wrap-up list (Jason, 2026-12-21): at wrap-up people
       have private words to address and parked questions
       waiting — one list to work through by voice or text.
       Counterparts come from this device's private words
       only (sealed pairwise; nothing here is broadcast or
       relayed); Veiled counterparts are never named and
       get no direct voice/text buttons. Parked text is
       the group flow queue's parked items plus my own. */
    function wrapUpHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var byPerson = {}, order = [];
        (s.whispers || []).forEach(function (w) {
            if (!w || !w.from || w.from === s.me) return;
            if (!byPerson[w.from]) {
                byPerson[w.from] = { count: 0, last: "",
                    name: w.name || "a participant" };
                order.push(w.from);
            }
            byPerson[w.from].count += 1;
            byPerson[w.from].last = String(w.text || "");
            if (w.name) byPerson[w.from].name = w.name;
        });
        var people = order.map(function (id) {
            var m = s.members[id];
            var named = m && m.admitted && !m.veil;
            var label = named ? (m.name || byPerson[id].name)
                : "a participant";
            return "<li><strong>" + esc(label) + "</strong> — " +
                byPerson[id].count + " private word(s)" +
                (byPerson[id].last
                    ? ": " + esc(byPerson[id].last.slice(0, 120))
                    : "") +
                (named
                    ? ' <button type="button" class="action-btn" ' +
                      'data-room-wrapup-voice="' + esc(id) + '" ' +
                      'data-ui-tooltip="Private LiveKit voice with ' +
                      esc(label) + ' — full duplex, they ' +
                      'confirm by accepting.">LiveKit voice</button> ' +
                      '<button type="button" class="action-btn" ' +
                      'data-room-wrapup-text="' + esc(id) + '" ' +
                      'data-ui-tooltip="Text ' + esc(label) +
                      ' in the Respond composer, preselected.' +
                      '">Text</button>'
                    : "") + "</li>";
        }).join("");
        var parkedById = {}, parked = [];
        ((s.flowGroupQuestions || []).concat(
            s.role === "host" || isBreakoutFacilitator(s)
                ? (s.flowQuestions || []).filter(function (q) {
                    return q.audience === "group"; })
                : []).concat(s.myFlowQuestions || []))
            .forEach(function (q) {
                if (!q || q.status !== "parked" ||
                        parkedById[q.id]) return;
                parkedById[q.id] = true;
                parked.push(q);
            });
        var parkedList = parked.map(function (q) {
            return "<li>[parked] " + esc(q.text) +
                (q.forName ? " — for " + esc(q.forName) : "") +
                (q.name ? " — " + esc(q.name) : "") + "</li>";
        }).join("");
        if (!people && !parkedList) return "";
        return '<section data-room-wrapup ' +
            'aria-label="Wrap-up: private words and parked">' +
            '<p class="safety-hint"><strong ' +
            'data-ui-tooltip="Private words waiting between ' +
            'you and one person, plus parked questions. Work ' +
            'through them at wrap-up by voice or text; ' +
            'private words stay sealed to the two phones.' +
            '">Wrap-up — private words &amp; parked</strong></p>' +
            (people
                ? '<ul class="gw-link-log" ' +
                  'data-room-wrapup-private-words>' + people +
                  "</ul>" : "") +
            (parkedList
                ? '<ul class="gw-link-log" ' +
                  'data-room-wrapup-parked>' + parkedList +
                  "</ul>" : "") +
            "</section>";
    }
    function privateAskHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var list = (s.myPrivateAsks || []).slice(-5).map(function (a) {
            return "<li>You asked Steward privately: " + esc(a.text) +
                (a.answer ? "<br><strong>Steward (only you):</strong> " + esc(a.answer)
                          : "<br><em>Waiting for Steward…</em>") + "</li>";
        }).join("");
        var lostCue = (s.role === "host" || isBreakoutFacilitator(s)) &&
            s.lostCueAt && Date.now() - s.lostCueAt < 10 * 60 * 1000
            ? "<p class=\"safety-hint\"><strong>Several participants " +
              "signalled they are lost</strong> — consider a recap. " +
              "No names are shown.</p>" : "";
        var relay = lostCue;
        var pulseCue = (s.role === "host" || isBreakoutFacilitator(s)) &&
            s.pulseCueAt && Date.now() - s.pulseCueAt < PULSE_CUE_COOLDOWN_MS
            ? "<p class=\"safety-hint\"><strong>Room pulse is low</strong>" +
              " (aggregate only, no names) — consider pacing, " +
              "a pause, or a recap.</p>" : "";
        return '<div data-room-private-ask-panel data-room-help-pulse-panel>' +
            (typeof window !== "undefined" && window.SX &&
             window.SX.sxAvatarStage
                ? window.SX.sxAvatarStage.panelHtml(s, { vanilla: roomSkin(s) !== "sexcapades", skin: roomSkin(s), topic:
                    (s.questions || []).filter(function (q) {
                        return s.focus && q.id === s.focus.topicId;
                    })[0] || null }) : "") +
            '<div data-room-help-panel aria-label="Help" data-ui-tooltip="Help in this room: ask Steward privately (words never relayed to host or facilitator), catch up, signal you are lost. How the discussion itself is going lives in How it\u2019s going, right below the widget.">' +
            pulseCue + relay +
            (list ? '<ul class="gw-link-log" data-room-private-asks>' + list + "</ul>" : "") +
            '<div class="safety-row"><button type="button" class="action-btn" data-room-private-catchup data-ui-tooltip="Catch-up is answered only to you.">Re-explain / catch me up</button>' +
            '<button type="button" class="action-btn" data-room-im-lost data-ui-tooltip="Sends no text and names nobody: the facilitator is cued to recap only if enough people signal within a few minutes.">I\u2019m lost</button>' +
            '<button type="button" class="action-btn" data-conv-misheard>You didn\u2019t get me</button>' +
            '<button type="button" class="action-btn" data-conv-private-channel>Side conversation</button></div></div>' +

            (typeof window !== "undefined" && window.SX &&
             window.SX.sxConvergence
                ? window.SX.sxConvergence.panelHtml(s,
                    { isFacilitator: isBreakoutFacilitator(s),
                      canControlMode: canControlRoom(s) })
                : "") + '</div>';
    }

    /* Pulse surfaces right below the widget under its own
       disclosure triangle (Jason, 2026-12-21) — not buried in
       the Help panel below the comments. */
    function pulseHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var pulseOpen = ui._pulseDisclosureOpen !== false;
        return '<div class="sx-pulse-head"><details class="sentinel-disclosure" data-room-pulse-disclosure' +
            (pulseOpen ? " open" : "") + '>' +
            '<summary data-ui-tooltip="How the discussion itself is going, not a topic rating. Pulse is how the discussion itself is going — not a topic rating. Enjoyment is liking this; ' +
            esc(pulseEnduranceNoun()) +
            ' is stamina to keep going — you can enjoy it and still be running low. Unset until you move a slider; missing is not neutral. Only an aggregate can cue the facilitator, only if enough people signal; nobody is named and nothing is stored."><strong>How it\u2019s going</strong> ' +
            '<button type="button" class="action-btn" data-ui-tooltip="Clear your pulse sliders back to unset. Missing is not neutral; nobody is named and nothing is stored." ' +
            'data-room-pulse-clear>Clear pulse</button></summary>' +
            (pulseStale(s)
                ? '<p class="safety-hint" data-room-pulse-stale>From the previous topic — faded, not cleared. Move a slider to refresh; nothing is asked of you.</p>'
                : "") +
            '<div class="sx-pulse-stack"' +
            (pulseStale(s) ? ' style="opacity:.55"' : "") + '>' +
            pulseSliderHtml(s, "enjoyment", "Enjoyment",
                "not enjoying this", "enjoying this") +
            pulseSliderHtml(s, "endurance", pulseEnduranceNoun(),
                "running low", "could keep going") +
            depthControlHtml(s) +
            profileHeatHtml(s) + '</div></details></div>';
    }

    /* How it's going at half width, paired with Help in the
       main surface (Jason, 2026-12-21): pulse sliders stacked
       in the left half, Help controls opposite. The
       conversation response forms do NOT live here and NOT
       under a disclosure triangle — they are in the Respond
       SIDE drawer beside Guide/GibberWear (respondHtml). */
    function pulsePairHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        return '<div class="sx-pulse-pair">' + pulseHtml(s) +
            privateAskHtml(s) + '</div>';
    }

    /* Respond drawer contents (Jason, 2026-12-21): ONE
       recipient-pulldown surface (messageHtml) carries
       whole-room / host+facilitator / Steward-alone /
       question queue (group or private) / park-for-wrap-up
       / private word to a person, with per-person voice,
       park, and mailbox actions, the accumulating queue,
       moment markers, commitments, and the wrap-up list.
       No separate Write or follow-up disclosure. Session
       cards (ix) and breakout decision follow. Help is
       NOT here; it stays in main. */
    /* Transcript (Jason, 2026-12-22): keep its own drawer
       tab as the full view filling the panel; Respond shows
       the same ONE feed scoped by Conversation thread. */
    function transcriptHtml(s, scope) {
        if (s.role !== "host" && !s.admitted) return "";
        /* Message tab: transcript is the selected
           Conversation thread (Jason, 2026-12-22) — the
           same selection that scopes Send. */
        var thread = scope === "message"
            ? (ui._respondTarget || "__whole_room__") : null;
        if (thread === "__private_reply__")
            thread = s.hostId || thread;
        return (thread === "__steward__"
            ? '<p class="safety-hint" ' +
              'data-room-steward-disclaimer>' +
              esc(respondPrivacyText("__steward__", s)) +
              "</p>" : "") +
            '<div data-room-unified-feed' +
            (thread ? ' data-room-thread="' + esc(thread) +
                '"' : "") + '>' +
            transcriptFeedHtml(s, scope, thread) + "</div>";
    }
    /* One horizontal tab row at the very top of the panel
       switches the Respond surface between the five text
       fields (Jason, 2026-12-22): Message / Moment /
       Commitment / Carryback / Decision. Below the tabs,
       the transcript scoped to the selected tab, then
       that tab's field — conversation in view when
       sending, surface chosen first. */
    var RESPOND_TABS = [
        ["message", "Message",
            "One compose field; the recipient pulldown routes " +
            "it: whole room, host + facilitator, Steward " +
            "alone, question queue, park, or a private word."],
        ["moment", "Moment",
            "How this moment landed: That landed / Tension, " +
            "or I moved / I learned / I am unconvinced with " +
            "your because."],
        ["commitment", "Commitment",
            "Promises made in this session, recorded only " +
            "by the person who made them."],
        ["carryback", "Carryback",
            "A theme from your breakout to carry back to " +
            "the whole room, unattributed, only with your " +
            "consent tick."],
        ["decision", "Decision",
            "Proposal, clarifying questions, reactions, " +
            "objections, amendments, dissent stays attached."]];
    function respondTab(s) {
        var tab = ui._respondTab || "message";
        return RESPOND_TABS.some(function (t) {
            return t[0] === tab; }) ? tab : "message";
    }
    function respondHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var tab = respondTab(s);
        /* Tab bar across the top only (Jason, 2026-12-22)
           — no duplicate row at the bottom of the entry
           box; one delegated handler. */
        var tabs = (function () {
            return '<div class="sx-respond-tabs" ' +
                'role="tablist" aria-label="Respond surface">' +
                RESPOND_TABS.map(function (t) {
                    return '<button type="button" role="tab" ' +
                        'class="sx-respond-tab' +
                        (t[0] === tab ? " is-active" : "") +
                        '" aria-selected="' +
                        (t[0] === tab ? "true" : "false") +
                        '" data-room-respond-tab="' + t[0] +
                        '" data-ui-tooltip="' + esc(t[2]) + '">' +
                        t[1] + "</button>";
                }).join("") + "</div>";
        })();
        /* History pane (Jason, 2026-12-22): Message shows
           its transcript; every other tab shows its own
           history in that same space — the lists that used
           to sit above the text box below the transcript.
           Entry forms stay below the pane. */
        var history = tab === "moment"
            ? flowLedgerHtml(s, "moment", "history")
            : tab === "commitment"
            ? flowLedgerHtml(s, "commitment", "history")
            : tab === "carryback"
            ? breakoutDecisionHtml(s, "carryback", "history")
            : tab === "decision"
            ? breakoutDecisionHtml(s, "decision", "history")
            : transcriptHtml(s, tab);
        /* Queue & parked is its OWN strip ABOVE the
           transcript pane (Jason, 2026-12-22): the drag
           grip belongs to the transcript's bottom-right
           corner, not to the queue view. */
        var queueStrip = tab === "message"
            ? '<div class="sx-respond-queue" ' +
              'data-room-respond-queue>' +
              flowLedgerHtml(s, "queue") + wrapUpHtml(s) +
              "</div>" : "";
        var surface = tab === "moment"
            ? flowLedgerHtml(s, "moment", "entry")
            : tab === "commitment"
            ? flowLedgerHtml(s, "commitment", "entry")
            : tab === "carryback"
            ? breakoutDecisionHtml(s, "carryback", "entry")
            : tab === "decision"
            ? breakoutDecisionHtml(s, "decision", "entry")
            : messageHtml(s, true) + ixHtml(s);
        /* Layout (Jason, 2026-12-22): surface tabs at
           the very top, then the scoped transcript as
           paper scrolling out of the message field —
           advancing typewriter: oldest line at the top
           of the transcript, newest line at its bottom
           edge, adjacent to the compose surface below.
           Transcript flex-fills the space it can get;
           drag handle bottom-right resizes it like a
           textarea (Jason, 2026-12-22) — no Expand
           button. Dragged height sticks across renders. */
        return '<div class="sx-respond-stack" ' +
            'data-room-respond-forms>' +
            tabs + queueStrip +
            '<section class="sx-respond-transcript" ' +
            'data-room-respond-transcript ' +
            (ui._transcriptH ? 'style="flex:0 1 auto;height:' +
                ui._transcriptH + 'px" ' : "") +
            'aria-label="' + (tab === "message" ? "Conversation transcript" : tab + " history") + '">' +
            '<div data-room-respond-history="' + tab + '">' +
            history + "</div>" +
            '<div class="sx-transcript-resize" ' +
            'data-room-transcript-resize ' +
            'data-ui-tooltip="Drag to resize the ' +
            (tab === "message" ? "transcript" : "history") +
            ' view, like a text box."></div></section>' +
            '<div data-room-respond-surface="' + tab + '">' +
            surface + "</div></div>";
    }

    /* Bring my agent (Jason, 2026-12-21): audience seat brings
       their own agent as a PARTICIPANT — not facilitator, not
       co-host. Readiness is signalled by the agent itself via
       MCP (life_group agent_ready); host co-host shortlist is
       only seats whose agent signalled ready. */
    function bringAgentHtml(s) {
        if (s.role !== "host" && !s.admitted) return "";
        var ready = (s.agentReady || []).map(function (a) {
            return "<li>" + esc(a.name || "a participant") +
                " — agent ready</li>"; }).join("");
        /* Self-explaining (Jason, 2026-12-22): "Copy
           prompt" alone explained nothing, and the
           explanation was tooltip-only (no hover on
           mobile). Button + one visible helper line:
           optional, who it is for, where it is pasted,
           what the agent then does. */
        /* Remembered-consent clear lives in Settings
           (gear in About) — one home (Jason,
           2026-12-22); not in the audience row. */
        /* Morphing copy button (Jason, 2026-12-22): the
           host's copy button is the facilitator prompt in
           Stager; here in Session only audience seats get
           the personal-agent invite. Host keeps the
           agent-ready shortlist, no second copy button. */
        if (s.role === "host") {
            return ready
                ? '<div data-room-bring-agent>' +
                  '<p class="safety-hint"><strong>Co-host shortlist (agent-ready)</strong></p><ul class="gw-link-log">' + ready + "</ul></div>"
                : "";
        }
        return '<div data-room-bring-agent>' +
            '<button type="button" class="action-btn" ' +
            'data-room-bring-agent-copy ' +
            'data-room-agent-copy-role="audience" ' +
            'data-ui-tooltip="' +
            'Your agent joins beside your seat as a ' +
            'participant — not facilitator or co-host.">' +
            'Copy invite for my personal agent (optional)</button>' +
            '<textarea data-room-agent-fallback hidden ' +
            'readonly rows="6" style="width:100%" ' +
            'aria-label="Personal-agent invite for ' +
            'manual copy"></textarea></div>';
    }
    /* One Respond form (Jason, 2026-12-21): message,
       question queue, park, and follow-up are the same
       form — the recipient pulldown chooses. Host +
       facilitator = comment (both see it). Steward =
       AI alone, host does not see it (private ask,
       server-enforced steward_only, count only to the
       relay phone; words never relayed, anonymized
       aggregate signal only). Question queue group /
       private and Park feed the flow queue. A person =
       private word sealed pairwise to that phone, with
       Voice (private voice channel, they accept), Park
       (parked for them at wrap-up), and Send to mailbox
       (only when they have an MCP agent / mail name)
       folded in per recipient — the old avatar-stage
       follow-up disclosure is gone. Veiled senders stay
       anonymous on every channel; Veiled people are
       never person recipients. */
    function isPersonRecipient(value) {
        return !!value && String(value).indexOf("__") !== 0;
    }
    function respondPrivacyText(value, s) {
        if (value === "__steward__")
            return "Steward AI alone — full privacy note: " +
                "this is a private conversation between you " +
                "and the AI. The group, host, and facilitator " +
                "AI cannot hear or read it, and your words are " +
                "never relayed to them; only an anonymized " +
                "aggregate signal (several/many, no names, " +
                "no text) if many ask. Nothing is recorded " +
                "or kept. Private voice ends in ten minutes " +
                "or when you say stop. Say opt out, or mute, " +
                "and your voice will not be transcribed.";
        if (value === "__whole_room__")
            return "Whole room = everyone admitted sees it" +
                (s && s.veil ? " (anonymous, Veil on)." : ".");
        if (value === "__host_facilitator__")
            return "Host + facilitator AI = both see it. " +
                "Recorded on your device and in your receipt.";
        if (value === "__question_queue__")
            return "Question queue (group) = queued visibly " +
                "for the group; you confirm before it clears " +
                "as answered.";
        if (value === "__question_queue_private__")
            return "Question queue (private) = only you and " +
                "the facilitator see it; never broadcast.";
        if (value === "__park__")
            return "Park = held for wrap-up, visible in " +
                "Respond and close-out until addressed.";
        return "Private word = sealed to that one phone; " +
            "never broadcast, never sent to AI. Voice, " +
            "Park, and mailbox (when available) act on " +
            "this same person.";
    }
    function messageHtml(s, bare) {
        if (s.role !== "host" && !s.admitted) return "";
        var targets = whisperTargets(s);
        var fixed = ["__whole_room__", "__host_facilitator__",
            "__steward__", "__question_queue__",
            "__question_queue_private__", "__park__"];
        var selected = ui._respondTarget;
        if (fixed.indexOf(selected) < 0 &&
                targets.indexOf(selected) < 0 &&
                selected !== "__private_reply__")
            selected = "__whole_room__";
        var sel = function (v) {
            return v === selected ? " selected" : "";
        };
        var options =
            '<option value="__whole_room__"' +
                sel("__whole_room__") + ">Whole room</option>" +
            '<option value="__host_facilitator__"' +
                sel("__host_facilitator__") +
                ">Host + facilitator AI</option>" +
            '<option value="__steward__"' + sel("__steward__") +
                ">Steward AI alone</option>" +
            '<option value="__question_queue__"' +
                sel("__question_queue__") +
                ">Question queue (for the group)</option>" +
            '<option value="__question_queue_private__"' +
                sel("__question_queue_private__") +
                ">Question queue (ask privately)</option>" +
            '<option value="__park__"' + sel("__park__") +
                ">Park for wrap-up</option>" +
            (targets.length ? targets.map(function (id) {
                var m = s.members[id] || {};
                var mailbox = !!(m.mailName ||
                    m.agentInstalled);
                return '<option value="' + esc(id) + '"' +
                    sel(id) +
                    (mailbox ? ' data-mailbox="1"' : "") +
                    ' data-person-name="' +
                    esc(m.name || "Guest") + '">' +
                    (id === s.hostId
                        ? "Note to host only (not facilitator): "
                        : "Private word: ") +
                    esc(m.name || "Guest") + "</option>";
            }).join("")
            : '<option value="__private_reply__"' +
                sel("__private_reply__") +
                ">Note to host only (not facilitator)</option>");
        var person = isPersonRecipient(selected);
        var selMember = person ? s.members[selected] : null;
        var canMailbox = !!(selMember &&
            (selMember.mailName || selMember.agentInstalled));
        var hide = function (show) {
            return show ? "" : " hidden";
        };
        /* No inner disclosure (Jason, 2026-12-21 screenshot):
           the Respond drawer is the one surface; a disclosure
           inside it was redundant. */
        return '<section data-room-facilitator-contact ' +
            'aria-label="Respond: message, question queue, ' +
            'park, or private word">' +
            whisperListHtml(s) +
            '<textarea data-room-facilitator-text data-room-comment-text data-room-private-ask-text data-room-whisper-text rows="2" maxlength="1000" ' +
            'style="width:100%" placeholder="Write once — ' +
            "the conversation decides: room, host + facilitator, " +
            "Steward alone, question queue, park for " +
            'wrap-up, or a private word" ' +
            'aria-label="Respond message"></textarea>' +
            /* To + Send on one row under the message (Jason,
               2026-12-21 screenshot: To sat beside the
               transcript in the two-column grid). */
            '<div class="safety-row" data-room-respond-send-row>' +
            '<label class="safety-field">' +
            '<span data-ui-tooltip="This selection scopes ' +
            'both the transcript above and where Send ' +
            'goes — each conversation is its own thread.">' +
            'Conversation</span>' +
            '<select data-room-message-target ' +
            'data-room-whisper-target ' +
            'aria-label="Conversation thread">' +
            options + "</select></label>" +
            '<button type="button" class="action-btn primary" ' +
            "data-room-send-message " +
            'data-ui-tooltip="Sends into the conversation ' +
            'thread chosen here; the line below states ' +
            'exactly who sees it.">Send</button>' +
            /* Voice button LiveKit/private only — hidden
               in Discord mode (Jason, 2026-12-23 00:27);
               End voice stays while a private voice is
               actually live so it can be ended. */
            (ui._voiceTransport === "livekit" ||
                    ui.pairVoice || ui.voiceHelp
                ? '<button type="button" class="action-btn" ' +
                  "data-room-send-message-voice" +
                  ' data-ui-tooltip="Full-duplex private voice ' +
                  "with the chosen recipient — no hold-to-talk. " +
                  'Room audio ducks to background.">' +
                  (ui.pairVoice || ui.voiceHelp
                      ? "End voice" : "Voice") + "</button>"
                : "") +
            (ui._privateCatchupOffer
                ? '<button type="button" class="action-btn" ' +
                  "data-room-private-catchup-offer " +
                  'data-ui-tooltip="The Steward privately ' +
                  "tells you what you missed while away; " +
                  'only you see it.">Catch me up — what ' +
                  "did I miss?</button>" : "") +
            '<button type="button" class="action-btn" ' +
            "data-room-park-message" +
            hide(person ||
                selected === "__question_queue__") +
            ' data-ui-tooltip="Park this for wrap-up in ' +
            "the flow queue — visible accumulating in " +
            "Respond and close-out" +
            (person ? ", addressed to this person" : "") +
            '.">Park for wrap-up</button>' +
            '<button type="button" class="action-btn" ' +
            "data-room-mailbox-message" + hide(canMailbox) +
            ' data-ui-tooltip="Send this to that ' +
            "person's mailbox via their MCP agent." +
            '">Send to mailbox</button>' +
            "</div>" +
            '<p class="safety-hint" ' +
            "data-room-facilitator-privacy " +
            "data-room-message-privacy>" +
            esc(respondPrivacyText(selected, s)) + "</p>" +
            (bare ? "" : flowLedgerHtml(s) + wrapUpHtml(s)) +
            "</section>";
    }
        return {
            flowLedgerHtml: flowLedgerHtml,
            wrapUpHtml: wrapUpHtml,
            privateAskHtml: privateAskHtml,
            pulseHtml: pulseHtml,
            pulsePairHtml: pulsePairHtml,
            transcriptHtml: transcriptHtml,
            RESPOND_TABS: RESPOND_TABS,
            respondTab: respondTab,
            respondHtml: respondHtml,
            bringAgentHtml: bringAgentHtml,
            isPersonRecipient: isPersonRecipient,
            respondPrivacyText: respondPrivacyText,
            messageHtml: messageHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_RESPOND_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_RESPOND_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
