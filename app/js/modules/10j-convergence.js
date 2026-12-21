/* 10j-convergence.js — conversation convergence pass
   (Jason approved 2026-12-21, per
   docs/conversation-completeness-audit-2026-12-21.md).
   Wires existing logic into the room UI in ONE panel with
   collapsed sections (declutter rulings stand): misheard
   repair, close-out card, carryover + follow-through,
   consent charter, accessibility captions, facilitator
   aggregate/quiet-voice, evidence line, mode chip, and the
   facilitator-proposes-close / host-confirms prompt path.
   Facilitator never unilaterally closes. No emotion
   inference; explicit signals only; Veiled never named. */
(function () {
    "use strict";
    var MODES = ["explore", "decide", "repair", "close"];
    function esc(v) {
        return String(v == null ? "" : v).replace(/[&<>"]/g,
            function (c) { return { "&": "&amp;", "<": "&lt;",
                ">": "&gt;", '"': "&quot;" }[c]; });
    }
    /* Share-of-room lost threshold (mirrors room law). */
    function lostThreshold(admitted) {
        admitted = Math.max(1, admitted || 1);
        if (admitted <= 6) return Math.max(2, Math.ceil(admitted / 2));
        return Math.max(3, Math.ceil(admitted * 0.3));
    }
    /* One lost seat -> private quiet clarification; threshold
       share -> facilitator asks speaker to restate publicly. */
    function lostAction(count, admitted) {
        if (!count) return "none";
        return count >= lostThreshold(admitted)
            ? "restate" : "private-clarify";
    }
    /* Closure proposal: facilitator may PROPOSE only, from
       explicit/aggregate signals; host/co-host confirms. */
    function closureSignals(sig) {
        sig = sig || {};
        var reasons = [];
        if (sig.saturated) reasons.push("no new reasons surfacing");
        if (sig.capacityDropping) reasons.push("room capacity dropping");
        if (sig.parkedEmpty) reasons.push("parked queue empty");
        if (sig.timerSoft) reasons.push("planned time reached");
        return reasons;
    }
    function closureProposal(sig) {
        var reasons = closureSignals(sig);
        return { propose: reasons.length >= 2, reasons: reasons,
            needsHostConfirm: true, unilateral: false };
    }
    function storeKey(s) {
        return "sx_convergence_" + String((s && s.code) || "room");
    }
    function loadState(s) {
        if (s._conv) return s._conv;
        var st = { mode: "explore", changedMinds: [],
            carryover: null, followThrough: {},
            charterConfirmed: false, captions: false,
            closeProposed: null, closeConfirmed: false,
            repairOpen: false, privateChannel: null, decreeDraft: null };
        try {
            var raw = window.SexcapadesRuntime.Storage.local.get(storeKey(s));
            if (raw) Object.assign(st, JSON.parse(raw));
        } catch (e) { /* device-local only */ }
        s._conv = st;
        return st;
    }
    function saveState(s) {
        try { window.SexcapadesRuntime.Storage.local.set(storeKey(s),
            JSON.stringify(s._conv)); } catch (e) { /* ignore */ }
    }
    function list(items, empty) {
        if (!items.length) return '<p class="safety-hint">' +
            esc(empty) + "</p>";
        return '<ul class="gw-link-log">' + items.map(function (t) {
            return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    }
    function closeOutData(s, st) {
        var parked = (s.flowGroupQuestions || s.flowQuestions || [])
            .filter(function (q) { return q.status !== "answered"; })
            .map(function (q) { return q.text; });
        var commitments = (s.flowCommitments || [])
            .map(function (c) { return c.text; });
        var agreements = [];
        if (s.flowMarkers && s.flowMarkers.agreement)
            agreements.push("Agreement moment signalled (" +
                s.flowMarkers.agreement.band + ", aggregate)");
        (st.carryover && st.carryover.items || [])
            .filter(function (i) { return i.kind === "agreement"; })
            .forEach(function (i) { agreements.push(i.text); });
        return { agreements: agreements,
            commitments: commitments, parked: parked,
            changedMinds: st.changedMinds.map(function (e) {
                return e.kind + ": " + e.because; }) };
    }
    function panelHtml(s, ctx) {
        ctx = ctx || {};
        var st = loadState(s);
        var isHost = s.role === "host" || !!ctx.isFacilitator;
        var co = closeOutData(s, st);
        var modeChip = '<div class="safety-row" data-conv-mode-chip>' +
            MODES.map(function (m) {
                return '<button type="button" class="action-btn" ' +
                    'data-conv-mode="' + m + '"' +
                    (st.mode === m ? ' aria-pressed="true"' : "") +
                    ">" + m[0].toUpperCase() + m.slice(1) +
                    "</button>"; }).join("") + "</div>" +
            '<p class="safety-hint">Room mode: <strong>' +
            esc(st.mode) + "</strong> — carried to the facilitator " +
            "so it facilitates for this, not past it.</p>";
        var repair = "";
        if (st.repairOpen && typeof window !== "undefined" &&
                window.SX && window.SX.sxGroupRepair) {
            repair = window.SX.sxGroupRepair.privateOptionsHtml();
        }
        var closePrompt = "";
        if (st.closeProposed && !st.closeConfirmed) {
            closePrompt = '<p class="safety-hint"><strong>' +
                "Facilitator proposes closing</strong> (" +
                esc(st.closeProposed.reasons.join("; ")) +
                "). Nothing closes until the host or a co-host " +
                "confirms.</p>" +
                (isHost ? '<div class="safety-row">' +
                    '<button type="button" class="action-btn" ' +
                    'data-conv-close-confirm>Confirm close-out' +
                    '</button><button type="button" ' +
                    'class="action-btn" data-conv-close-decline>' +
                    "Keep going</button></div>" : "");
        }
        var charter = '<p class="safety-hint">Recording off, ' +
            "quoting none, contact in-room only, carry-out agreed " +
            "summary only — most restrictive until everyone " +
            "confirms a change. Anyone may tighten, pause, or " +
            "stop at any time, no reason owed. Veiled material " +
            "is never recorded, quoted, or carried out.</p>" +
            (st.charterConfirmed
                ? '<p class="safety-hint">You confirmed this ' +
                  "charter.</p>"
                : '<div class="safety-row"><button type="button" ' +
                  'class="action-btn" data-conv-charter-confirm>' +
                  "Confirm charter</button></div>");
        var carry = "";
        if (st.carryover) {
            carry = list(st.carryover.items.map(function (i) {
                return i.kind + ": " + i.text; }),
                "Packet is empty.") +
                '<p class="safety-hint">Follow-through — ' +
                "commitments from last time:</p>" +
                (st.carryover.items
                    .filter(function (i) {
                        return i.kind === "commitment"; })
                    .map(function (i) {
                        var done = st.followThrough[i.id];
                        return '<div class="safety-row"><span>' +
                            esc(i.text) + "</span>" +
                            '<button type="button" class="action-btn" ' +
                            'data-conv-follow="' + esc(i.id) + '">' +
                            (done ? "Done ✓" : "Mark done") +
                            "</button></div>"; }).join("") ||
                    '<p class="safety-hint">None carried.</p>');
        }
        var aggregate = "";
        if (isHost) {
            var members = Object.keys(s.members || {})
                .filter(function (id) {
                    return s.members[id] && s.members[id].admitted; });
            var spoke = {};
            (s.comments || []).forEach(function (c) {
                if (c && c.seatId) spoke[c.seatId] = true; });
            var quiet = members.filter(function (id) {
                return !spoke[id] && id !== s.me; }).length;
            aggregate = '<details data-conv-aggregate><summary>' +
                "Facilitator view</summary>" +
                '<p class="safety-hint">' + members.length +
                " admitted · " + quiet + " haven't commented yet " +
                "(invitation cue only — silence is not a position, " +
                "nobody is named or pressured) · " +
                co.parked.length + " parked · " +
                co.commitments.length + " commitments.</p>" +
                '<textarea data-conv-decree-text rows="2" maxlength="500" ' +
                'style="width:100%" placeholder="Candidate dates, ' +
                'spoken or typed — e.g. Tue 7pm, Thu 7pm" ' +
                'aria-label="Candidate dates"></textarea>' +
                (st.decreeDraft
                    ? '<p class="safety-hint"><strong>Read back:</strong> ' +
                      esc(st.decreeDraft) + " — confirm before the " +
                      "decree fires.</p>" +
                      '<div class="safety-row"><button type="button" ' +
                      'class="action-btn" data-conv-decree-confirm>' +
                      "Confirm decree</button>" +
                      '<button type="button" class="action-btn" ' +
                      'data-conv-decree-cancel>Not yet</button></div>'
                    : '<div class="safety-row"><button type="button" ' +
                      'class="action-btn" data-conv-decree>Decree ' +
                      "candidate dates</button></div>") +
                '<div class="safety-row"><button type="button" ' +
                'class="action-btn" data-conv-propose-close>' +
                "Propose closing</button></div></details>";
        }
        var topicId = s.focus && s.focus.topicId;
        return '<div data-conv-panel>' + modeChip + closePrompt +
            repair +
            '<details data-conv-closeout><summary>Close-out — ' +
            "what we're leaving with</summary>" +
            "<p class=\"safety-hint\"><strong>Agreements</strong></p>" +
            list(co.agreements, "None recorded yet.") +
            "<p class=\"safety-hint\"><strong>Commitments</strong></p>" +
            list(co.commitments, "None recorded yet.") +
            "<p class=\"safety-hint\"><strong>Parked questions" +
            "</strong></p>" + list(co.parked, "Queue empty.") +
            '<p class="safety-hint">Next meeting: only if the room wants one — scheduling is not the closing ritual.</p>' +
            "<p class=\"safety-hint\"><strong>Changed minds" +
            "</strong></p>" +
            list(co.changedMinds, "None captured yet.") +
            '<div class="safety-row">' +
            ["moved", "learned", "unconvinced"].map(function (k) {
                return '<button type="button" class="action-btn" ' +
                    'data-conv-changed="' + k + '">I ' +
                    (k === "unconvinced" ? "am unconvinced" : k) +
                    "</button>"; }).join("") + "</div>" +
            '<textarea data-conv-changed-text rows="2" ' +
            'maxlength="500" style="width:100%" placeholder="' +
            'Because… (your words, confirmed by you)" ' +
            'aria-label="Changed mind because"></textarea>' +
            '<div class="safety-row"><button type="button" ' +
            'class="action-btn" data-conv-carryover-save>' +
            "Save carryover for next time</button>" +
            '<button type="button" class="action-btn" ' +
            'data-conv-carryover-open>Open carryover</button>' +
            "</div>" + carry + "</details>" +
            '<details data-conv-charter><summary>Consent charter' +
            "</summary>" + charter + "</details>" +
            '<details data-conv-access><summary>Accessibility' +
            "</summary><div data-conv-captions></div>" +
            '<div class="safety-row"><button type="button" ' +
            'class="action-btn" data-conv-captions-toggle>' +
            (st.captions ? "Captions on" : "Captions off") +
            "</button></div>" +
            '<p class="safety-hint">Captions are verbatim text ' +
            "with speaker label only; a Veiled speaker is " +
            "\u201cA participant\u201d. Preferences stay on this " +
            "device.</p></details>" +
            '<p class="safety-hint" data-conv-evidence>' +
            (topicId ? "Reasons on this topic are sourced; " +
                "ask for the source line any time." :
                "Reasons are sourced per topic.") +
            ' <button type="button" class="action-btn" ' +
            'data-conv-evidence-btn>Sources for this topic' +
            "</button></p>" + aggregate + "</div>";
    }
    function handle(action, el, card, s, ctx) {
        ctx = ctx || {};
        var st = loadState(s);
        var say = ctx.status || function () {};
        var render = ctx.render || function () {};
        var comment = ctx.sendComment || function () {
            return Promise.resolve({ ok: false }); };
        if (action === "mode") {
            st.mode = el.getAttribute("data-conv-mode");
            saveState(s); render();
            comment("[ROOM MODE] " + st.mode);
        } else if (action === "misheard") {
            st.repairOpen = true; saveState(s); render();
            comment("[REPAIR] I don't think you understood me — " +
                "please restate my position back and check it " +
                "before we build on it.");
            say("Repair options are open below, just for you. " +
                "The facilitator will restate and check.");
        } else if (action === "repair-step") {
            var step = el.getAttribute("data-group-repair-step");
            st.repairOpen = false; saveState(s); render();
            comment("[REPAIR STEP] " + step);
        } else if (action === "repair-let-go") {
            st.repairOpen = false; saveState(s); render();
        } else if (action === "private-channel") {
            st.privateChannel = "requested"; saveState(s);
            comment("[PRIVATE CHANNEL REQUEST] Side conversation " +
                "requested; opens only if both consent.");
            say("Requested — it opens only if they consent too.");
        } else if (action === "changed") {
            var ta = card && card.querySelector(
                "[data-conv-changed-text]");
            var because = ta ? ta.value.trim() : "";
            if (!because) { say("Add your because first.", true);
                return; }
            var entry = { kind: el.getAttribute("data-conv-changed"),
                because: because.slice(0, 500), confirmed: true,
                audience: s.veil ? "private" : "group",
                topicId: (s.focus && s.focus.topicId) || "room" };
            var cm = typeof window !== "undefined" && window.SX &&
                window.SX.sxChangedMind;
            if (cm) {
                var norm = cm.normalizeChangedMindEntry(entry);
                if (!norm) { say("Could not record that.", true);
                    return; }
                entry = norm;
            }
            st.changedMinds.push(entry); saveState(s); render();
            say("Recorded in your words.");
        } else if (action === "carryover-save") {
            var co = closeOutData(s, st);
            var items = [];
            co.commitments.forEach(function (t, i) {
                items.push({ id: "c" + i, kind: "commitment",
                    text: t, approved: true }); });
            co.parked.forEach(function (t, i) {
                items.push({ id: "q" + i, kind: "question",
                    text: t, approved: true }); });
            co.agreements.forEach(function (t, i) {
                items.push({ id: "a" + i, kind: "agreement",
                    text: t, approved: true }); });
            co.changedMinds.forEach(function (t, i) {
                items.push({ id: "m" + i, kind: "changed_mind",
                    text: t, approved: true }); });
            var cg = typeof window !== "undefined" &&
                window.__SX_GROUP_CARRYOVER;
            try {
                st.carryover = cg ? cg.createPacket(
                    { items: items }) : { items: items };
            } catch (e) { st.carryover = { items: items }; }
            saveState(s); render();
            say("Carryover saved on this device for next time.");
        } else if (action === "carryover-open") {
            render();
            say(st.carryover ? "Carryover is open in Close-out."
                : "No carryover saved yet.");
        } else if (action === "follow") {
            var id = el.getAttribute("data-conv-follow");
            st.followThrough[id] = !st.followThrough[id];
            saveState(s); render();
        } else if (action === "charter-confirm") {
            st.charterConfirmed = true; saveState(s); render();
            comment("[CHARTER] Confirmed the consent charter.");
        } else if (action === "captions-toggle") {
            st.captions = !st.captions; saveState(s);
            var ax = typeof window !== "undefined" &&
                window.SXAccessibility;
            if (ax && ax.savePrefs) {
                var prefs = ax.getPrefs();
                prefs.captions = st.captions;
                ax.savePrefs(prefs);
                if (ax.applyPrefs) ax.applyPrefs(prefs);
            }
            render();
        } else if (action === "evidence") {
            comment("[EVIDENCE] Please give the source line for " +
                "the reasons on the current topic" +
                (s.focus && s.focus.topicId
                    ? " (" + s.focus.topicId + ")" : "") + ".");
            say("Asked the facilitator for sources.");
        } else if (action === "decree") {
            var dt = card && card.querySelector(
                "[data-conv-decree-text]");
            var draft = dt ? dt.value.trim() : "";
            if (!draft) { say("Say or type the candidate " +
                "dates first.", true); return; }
            st.decreeDraft = draft.slice(0, 500);
            saveState(s); render();
            comment("[DECREE READ-BACK] Host proposes: " +
                st.decreeDraft + ". Read this back and wait " +
                "for host confirmation; do NOT fire " +
                "calendar_decree yet. If a breakout needs the " +
                "date first, decree before breakout.");
        } else if (action === "decree-confirm") {
            var confirmed = st.decreeDraft;
            st.decreeDraft = null; saveState(s); render();
            comment("[DECREE CONFIRMED] Host confirmed: " +
                confirmed + ". Fire calendar_decree now with " +
                "these candidates.");
            say("Decree confirmed — facilitator fires it now.");
        } else if (action === "decree-cancel") {
            st.decreeDraft = null; saveState(s); render();
        } else if (action === "propose-close") {
            var co2 = closeOutData(s, st);
            var proposal = closureProposal({
                saturated: !!ctx.saturated,
                capacityDropping: !!s.pulseCueAt,
                parkedEmpty: co2.parked.length === 0,
                timerSoft: !!ctx.timerSoft });
            st.closeProposed = { reasons: proposal.reasons.length
                ? proposal.reasons : ["host/facilitator judgement"],
                at: Date.now() };
            st.closeConfirmed = false; saveState(s); render();
            comment("[CLOSE PROPOSED] Facilitator proposes " +
                "closing (" + st.closeProposed.reasons.join("; ") +
                "). Awaiting host/co-host confirmation; not " +
                "closing unilaterally.");
        } else if (action === "close-confirm") {
            st.closeConfirmed = true; st.mode = "close";
            saveState(s); render();
            comment("[CLOSE CONFIRMED] Host/co-host confirmed " +
                "close-out. Run the close-out card and carryover.");
            say("Close-out confirmed — card is in Close-out below.");
        } else if (action === "close-decline") {
            st.closeProposed = null; saveState(s); render();
            comment("[CLOSE DECLINED] Keeping going.");
        }
    }
    var api = { MODES: MODES, lostThreshold: lostThreshold,
        lostAction: lostAction, closureSignals: closureSignals,
        closureProposal: closureProposal, closeOutData: closeOutData,
        panelHtml: panelHtml, handle: handle,
        loadState: loadState };
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxConvergence = api;
    }
    if (typeof module !== "undefined" && module.exports)
        module.exports = api;
})();
