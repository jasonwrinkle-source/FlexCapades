/* ================================================================
   10h53-sentinel-followup-pause-llm.js — Session room, Phase 3 seam
   (Follow-up, pause, rating record, LLM reply, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var agendaElapsedSec = deps.agendaElapsedSec;
        var agendaFromPromptOpts = deps.agendaFromPromptOpts;
        var aiFocusTopic = deps.aiFocusTopic;
        var applyReasonHighlightsAsHost = deps.applyReasonHighlightsAsHost;
        var breakoutActive = deps.breakoutActive;
        var broadcastSyncEntry = deps.broadcastSyncEntry;
        var buildUi = deps.buildUi;
        var cloneJson = deps.cloneJson;
        var convLedger = deps.convLedger;
        var convRecord = deps.convRecord;
        var convText = deps.convText;
        var exportRoomKey = deps.exportRoomKey;
        var extractRoomBreadcrumb = deps.extractRoomBreadcrumb;
        var extractRoomFocus = deps.extractRoomFocus;
        var extractRoomReasons = deps.extractRoomReasons;
        var facilitatorBridgeState = deps.facilitatorBridgeState;
        var flankLabels = deps.flankLabels;
        var focusInstruction = deps.focusInstruction;
        var foreignTopicRecord = deps.foreignTopicRecord;
        var hostAssignmentOf = deps.hostAssignmentOf;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isConsoleOnly = deps.isConsoleOnly;
        var loadPreregistered = deps.loadPreregistered;
        var memberConsoleOnly = deps.memberConsoleOnly;
        var memberLabel = deps.memberLabel;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var nudgeSummaryText = deps.nudgeSummaryText;
        var open = deps.open;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ownProfileIdentity = deps.ownProfileIdentity;
        var ownRatingRecord = deps.ownRatingRecord;
        var pairwiseKey = deps.pairwiseKey;
        var postSharePayload = deps.postSharePayload;
        var preregisteredRosterText = deps.preregisteredRosterText;
        var pumpFacilitatorSpeech = deps.pumpFacilitatorSpeech;
        var queuePendingReasonHighlights = deps.queuePendingReasonHighlights;
        var ratingSummary = deps.ratingSummary;
        var ratingSurface = deps.ratingSurface;
        var recordBreadcrumbAsHost = deps.recordBreadcrumbAsHost;
        var renderLive = deps.renderLive;
        var roomShareCeiling = deps.roomShareCeiling;
        var roomSkin = deps.roomSkin;
        var sendShareSnapshot = deps.sendShareSnapshot;
        var shareConsentLabel = deps.shareConsentLabel;
        var shareScopeAllows = deps.shareScopeAllows;
        var stampSyncTopic = deps.stampSyncTopic;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var sxTimers = deps.sxTimers;
        var syncSkinOf = deps.syncSkinOf;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var useAgenda = deps.useAgenda;

    var FOLLOWUP_KEY = "sx-followup-checkins-v1";
    function followupApi() {
        return typeof window !== "undefined" && window.SX
            ? window.SX.sxFollowupCheckins : null;
    }
    function loadFollowups() {
        try {
            var raw = sxLocalStore().get(FOLLOWUP_KEY);
            var rows = raw ? JSON.parse(raw) : [];
            return Array.isArray(rows) ? rows.slice(0, 50) : [];
        } catch (e) { return []; }
    }
    function saveFollowups(rows) {
        try {
            sxLocalStore().set(FOLLOWUP_KEY,
                JSON.stringify((rows || []).slice(0, 50)));
        } catch (e) { /* host-device storage unavailable */ }
    }
    function scheduleFollowup() {
        var s = ui.session, api = followupApi();
        if (!s || s.role !== "host" || !api) {
            status("Only the host schedules follow-up check-ins, on this device.", true);
            return Promise.resolve({ ok: false, error: "not-host" });
        }
        var days = [];
        if (ui.root && ui.root.querySelector("[data-room-followup-2d]:checked")) days.push(2);
        if (ui.root && ui.root.querySelector("[data-room-followup-7d]:checked")) days.push(7);
        var consent = !!(ui.root &&
            ui.root.querySelector("[data-room-followup-consent]:checked"));
        var ledger = convLedger(s);
        var close = ledger ? ledger.closeOut(Date.now()) : null;
        var rec = api.createRecord({ consent: consent, days: days,
            roomSkin: roomSkin(s),
            topicsFocused: close ? close.topics_focused : 0,
            baselineMovement: close ? close.movement_totals_by_flank : {} });
        if (!rec) {
            status("Follow-up needs your explicit consent tick and at least one of 2 or 7 days. Nothing was scheduled.", true);
            return Promise.resolve({ ok: false, error: "consent-or-days" });
        }
        var rows = loadFollowups(); rows.push(rec); saveFollowups(rows);
        status("Follow-up check-in scheduled on this host device only (" +
            days.join(" and ") + " days). No server push and no message is sent — it surfaces here and in your host stats when due. Cancel any time below.");
        renderLive(true);
        return Promise.resolve({ ok: true, id: rec.id });
    }
    function cancelFollowup(id) {
        var api = followupApi();
        if (!api || !id) return Promise.resolve({ ok: false });
        saveFollowups(api.cancelRecord(loadFollowups(), id));
        status("Follow-up check-in cancelled and deleted from this device.");
        renderLive(true);
        return Promise.resolve({ ok: true });
    }
    function recordFollowupReturn(id) {
        var s = ui.session, api = followupApi();
        if (!s || s.role !== "host" || !api) return Promise.resolve({ ok: false });
        var rows = loadFollowups();
        var rec = rows.filter(function (r) { return r.id === id; })[0];
        if (!rec) return Promise.resolve({ ok: false, error: "not-found" });
        var due = api.dueRecords([rec], Date.now());
        var day = due.length ? rec.days.filter(function (d, i) {
            return rec.due_at[i] <= Date.now() &&
                !(rec.returns || []).some(function (r) { return r.day === d; });
        })[0] : rec.days.filter(function (d) {
            return !(rec.returns || []).some(function (r) { return r.day === d; });
        })[0];
        var ledger = convLedger(s);
        var close = ledger ? ledger.closeOut(Date.now()) : null;
        var admitted = Object.keys(s.members || {}).filter(function (mid) {
            return s.members[mid] && s.members[mid].admitted &&
                !memberConsoleOnly(s, mid);
        }).length;
        var ret = api.recordReturn(rec, { day: day,
            returnedSeats: admitted,
            currentMovement: close ? close.movement_totals_by_flank : {} });
        if (!ret) {
            status("That follow-up return was already recorded.", true);
            return Promise.resolve({ ok: false, error: "already-recorded" });
        }
        saveFollowups(rows);
        status("Follow-up return recorded in aggregate only: " +
            ret.returned_seats + " seats back, " +
            ret.drift.total_changes +
            " aggregate shared-rating changes since the baseline. No names, no private or Veiled material.");
        renderLive(true);
        return Promise.resolve({ ok: true, ret: ret });
    }
    function pauseGateSpeech(paused) {
        // Stop facilitator speech mid-thought: suspend the bridge
        // audio clock and browser synthesis; queued chunks hold.
        try {
            var b = facilitatorBridgeState();
            if (b.audioCtx) {
                if (paused && b.audioCtx.suspend) b.audioCtx.suspend();
                if (!paused && b.audioCtx.resume) b.audioCtx.resume();
            }
            if (typeof window !== "undefined" && window.speechSynthesis) {
                if (paused) window.speechSynthesis.pause();
                else window.speechSynthesis.resume();
            }
            if (!paused) pumpFacilitatorSpeech();
        } catch (e) { /* speech gate is best-effort */ }
    }
    function applyPauseRequest(action, fromId) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return false;
        s.pauseState = s.pauseState || { paused: false, by: null, at: 0 };
        if (action === "pause") {
            if (s.pauseState.paused) return false;
            s.pauseState = { paused: true, by: fromId || s.me, at: Date.now() };
            convRecord(function (ledger) { ledger.recordPause({}); });
        } else if (action === "resume") {
            if (!s.pauseState.paused) return false;
            // The pauser resumes their own pause; the host may
            // resume over anyone's.
            if (s.role !== "host" && fromId && s.pauseState.by !== fromId)
                return false;
            s.pauseState = { paused: false, by: null, at: Date.now() };
            convRecord(function (ledger) { ledger.recordResume({}); });
        } else return false;
        pauseGateSpeech(s.pauseState.paused);
        status(s.pauseState.paused
            ? "Paused — facilitator holds its place; clocks hold too."
            : "Resumed — facilitator recaps its last point, then continues.");
        if (s.post) s.post("pause_state",
            { paused: s.pauseState.paused, at: s.pauseState.at });
        renderLive(true);
        return true;
    }
    function sendPauseRequest(action) {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok: false, error: "no-room" });
        if (s.role !== "host" && !s.admitted) {
            status("Wait for host approval before pausing.", true);
            return Promise.resolve({ ok: false, error: "not-admitted" });
        }
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            applyPauseRequest(action, s.me);
            return Promise.resolve({ ok: true });
        }
        var pGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var pTargetId = pGroup ? pGroup.facilitatorId : s.hostId;
        var pTarget = s.members[pTargetId];
        var pPub = pGroup && pTarget ? pTarget.pub : s.info.hostPub;
        if (!pPub) return Promise.resolve({ ok: false, error: "facilitator-not-reachable" });
        return pairwiseKey(s.pair.privateKey, pPub).then(function (k) {
            return s.post("pause_request", { action: action, at: Date.now() },
                pTargetId, k);
        }).then(function () {
            status(action === "pause" ? "Pause sent to the facilitator."
                : "Resume sent — recap, then continue.");
            return { ok: true };
        }).catch(function (e) {
            status((e && e.error) || "Pause could not send.", true);
            return { ok: false, error: (e && e.error) || "send-failed" };
        });
    }
    function pauseCommandOf(text) {
        var t = String(text || "").trim().toLowerCase()
            .replace(/[.!?,]+$/g, "").trim();
        if (t === "pause" || t === "pause please") return "pause";
        if (t === "go on" || t === "resume" || t === "continue")
            return "resume";
        return null;
    }
    function sendRatingRecord(topicId, rating) {
        var s = ui.session;
        if (!s || !topicId) return Promise.resolve({ ok: false, error: "no-room" });
        if (isConsoleOnly(s)) {
            status("Console only — no rating was recorded on this device. Choose Rate on this device, or rate from your phone.", true);
            return Promise.resolve({ ok: false, error: "console-only", shared: false });
        }
        s.myRatings = s.myRatings || {};
        s.myRatings[topicId] = cloneJson(rating);
        var syncUuid = s.profileUuid || (ownProfileIdentity() || {}).uuid || null;
        if (syncUuid && !s.veil) {
            broadcastSyncEntry(s, syncUuid, topicId, rating,
                stampSyncTopic(syncUuid, syncSkinOf(s), topicId));
        }
        var self = s.member(s.me);
        self.ratings[topicId] = cloneJson(rating);
        self.share = cloneJson(normalizeShareConsent(s.share, s.info));
        self.veil = !!s.veil;
        if (!s.veil) self.done[topicId] = true;
        else delete self.done[topicId];
        var consent = normalizeShareConsent(s.share, s.info);
        var admitted = s.role === "host" || !!s.admitted;
        var mayShare = admitted && !s.veil && consent.audience !== "private" &&
            shareScopeAllows(s, consent, topicId);
        if (!mayShare) {
            // Default private, Veil, waiting-for-admission, and
            // out-of-scope topics send nothing at all — no value,
            // no completion signal, no profile snapshot.
            status(s.veil
                ? "Saved to your profile. Veil is on, so nothing was shared."
                : consent.audience === "private"
                    ? "Saved to your profile. Rating sharing is private, so nothing was sent."
                    : "Saved to your profile. This topic is outside your sharing scope, so nothing was sent.");
            renderLive();
            return Promise.resolve({ ok: true, shared: false, share: cloneJson(consent) });
        }
        var payload = { topicId: topicId, skin: (foreignTopicRecord(topicId) || {}).skin || roomSkin(s), rating: cloneJson(rating),
            veiled: false, share: cloneJson(consent) };
        return postSharePayload(s, "rating", payload).then(function () {
            return sendShareSnapshot(s);
        }).then(function () {
            status("Saved to your profile and shared sealed — " + shareConsentLabel(consent) + ".");
            renderLive();
            return { ok: true, shared: true, share: cloneJson(consent) };
        }).catch(function (e) {
            status((e && e.error) || "Saved to your profile, but the sealed shared copy could not send.", true);
            return { ok: false, shared: false, error: (e && e.error) || "share-send-failed" };
        });
    }

    function queueCanonicalSend(topicId) {
        try { if (typeof window !== "undefined" && window.SX && window.SX.sxStats) window.SX.sxStats.counter("room_rated"); } catch (e) { if (typeof window !== "undefined" && window.SX) window.SX.sxErrLog("stats-hook", e); }
        if (isConsoleOnly(ui.session)) return;
        if (ui.sendTimer) clearTimeout(ui.sendTimer);
        ui.sendTimer = sxTimers().setTimeout(function () {
            ui.sendTimer = null;
            var rec = ownRatingRecord(topicId);
            if (rec != null) sendRatingRecord(topicId, rec);
        }, 450);
    }

    function joinLink(s) {
        return exportRoomKey(s.key).then(function (raw) {
            // Keep the query string: ?skin=… (and friends) decide
            // which map the guest boots into. Dropping it landed
            // scanners on the default surface instead of the room.
            var base = window.location.origin + window.location.pathname + window.location.search;
            var link = base + "#room=" + encodeURIComponent(s.code) + "&k=" + raw;
            /* Single QR, two doors (Jason, 2026-12-23): only
               when Discord voice is the selected service does
               the room QR also carry the Discord prompt data.
               The guest joins the room first, then is prompted
               to open Discord; Local only/LiveKit QRs stay
               plain room links. The bot-relayed invite rides
               only if it has landed — the Stager Join Discord
               voice button remains the fallback either way. */
            var transport = ui && ui._voiceTransport;
            try {
                var stored = sxLocalStore()
                    .get("sxVoiceTransportDefault");
                if (stored === "discord" ||
                        stored === "livekit" ||
                        stored === "local")
                    transport = stored;
            } catch (e) { /* in-memory selection stands */ }
            if (transport === "discord") {
                link += "&voice=discord";
                var inv = ui && ui._discordInvite;
                var invUrl = String(inv && inv.url || "");
                if (/^https:\/\/(discord\.com|discord\.gg)\//
                        .test(invUrl)) {
                    link += "&discord=" +
                        encodeURIComponent(invUrl);
                    if (inv.channel)
                        link += "&channel=" +
                            encodeURIComponent(
                                String(inv.channel).slice(0, 80));
                }
            }
            return link;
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
        var members = Object.keys(s.members).filter(function (id) { return ratingSurface(s,id)===id; })
            .map(function (id) { return s.members[id]; }).filter(function (m) { return m.admitted && !m.consoleOnly; });
        var lines = [];
        lines.push("Device room: " + (s.role === "host" ? "host phone" : "joined phone") +
            "; client profiles relay to host by default (agenda scope), sharing ceiling=" +
            roomShareCeiling(s.info) +
            "; agenda=" + (s.agenda ? s.agenda.source : "manual questions") +
            (s.agenda && s.agenda.operation ? "; operation=" + s.agenda.operation : ""));
        if (step) {
            lines.push("Current step: " + (focus.stepIndex + 1) + " of " + s.agenda.steps.length +
                " — " + step.activity +
                (step.start != null ? " [" + fmtClock(step.start) + "–" + fmtClock(step.end) + "]" : "") +
                (elapsed != null ? "; elapsed " + fmtClock(elapsed) : ""));
            if (step.note) lines.push("Step note: " + step.note);
        }
        if (s.serverClock) {
            lines.push("Agenda clock: server-authoritative, "
                + (s.serverClock.running ? "running" : "paused")
                + ", elapsed " + fmtClock(s.serverClock.elapsed)
                + ", step " + (s.serverClock.step || "none")
                + " of " + s.serverClock.of
                + ". Pace events queue for your next turn; timed steps are a pacing guide, not a script — linger where discovery is happening, compress elsewhere; Stay/Next tallies advise, completion never measures success.");
        } else if (s.clockSource === "local") {
            lines.push("Agenda clock: host-device fallback timer (server clock unavailable).");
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
        var addressable = members.filter(function (m) { return !m.veil; })
            .map(function (m) { return memberLabel(s, m); });
        var veiledCount = members.filter(function (m) { return m.veil; }).length;
        lines.push(isConsoleOnly(s)
            ? "Host console: " + (s.name || "Host") + " is running the room from a console-only device with no rating profile on that device. Do not ask that device to rate, ghost-confirm, or export a receipt; the same person may rate from another phone if they joined there."
            : "Host username (copied from the host profile; the host is on their own device in this room): " + (s.name || "Host"));
        var cohostNames = hostAssignmentOf(s).cohostSeatIds.map(function (id) {
            var m = s.members[id];
            return m && m.admitted && !m.veil ? memberLabel(s, m) : null;
        }).filter(Boolean);
        if (cohostNames.length) lines.push("Checked co-hosts (explicit host selection; may advance/admit/set facilitator mode/private-word and inherit first, never receive host-only sharing): " + cohostNames.join(", ") + ".");
        lines.push("LIVE participants (actual joined seats; address them by exactly these names; a seat suffix means the same name/profile is joined on more than one device — use the full label so ghosts and comments land on the right phone): " +
            (addressable.join(", ") || "none yet"));
        lines.push("Source profiles named in the Setter/Scribe plan are material, not live participants, unless they also appear in the LIVE list above. Never attribute testimony, a ghost, or a rating to a source profile that has not joined.");
        var preregLine = preregisteredRosterText(
            (s.info && s.info.expectedGroup) || (s.role === "host" ? loadPreregistered() : []),
            s.members);
        if (preregLine) lines.push(preregLine);
        Object.keys(s.members).forEach(function (id) {
            var mm = s.members[id];
            if (mm && mm.prereg && mm.prereg.status === "mismatch") {
                lines.push("Profile mismatch warning for seat " + (mm.name || id) + ": " +
                    mm.prereg.warning + " Do not treat them as the expected person.");
            }
        });
        if (veiledCount) lines.push("Veiled participants: " + veiledCount +
            " — never name, address, or attribute anything to them individually; aggregate reference only.");
        (s.comments || []).slice(-10).forEach(function (c) {
            lines.push("Push-to-talk comment from " + c.name +
                (c.topicId ? " on " + c.topicId : "") + ": \"" + c.text +
                "\" — address it by that name" +
                (c.anonymous ? " (anonymous; do not identify them)" : "") + ".");
        });
        lines.push(nudgeSummaryText(s) +
            " Weigh the nudge; it does not move the widget by itself.");
        if (focus) {
            // Completion and values return to the LLM only for
            // people who opted in to GROUP sharing, or to
            // host-and-facilitator sharing, for this topic.
            // Private ratings never ride to the LLM; Veil
            // overrides and withholds completion/values.
            var groupShared = members.filter(function (m) {
                var consent = normalizeShareConsent(m.share, s.info);
                return !m.veil && (consent.audience === "group" ||
                    consent.audience === "host") &&
                    shareScopeAllows(s, consent, focus.topicId);
            });
            var done = groupShared.filter(function (m) { return m.done[focus.topicId]; })
                .map(function (m) { return m.name; });
            if (done.length) lines.push("Answered current topic (group / host-&-facilitator opt-ins only): " + done.join(", "));
            var sharedValues = groupShared.filter(function (m) {
                return m.ratings[focus.topicId] != null;
            });
            sharedValues.forEach(function (m) {
                lines.push(m.name + " current rating (" +
                    (normalizeShareConsent(m.share, s.info).audience === "host"
                        ? "host & facilitator only — never disclose to the group"
                        : "group-sharing opt-in") + ")" +
                    ratingSummary(m.ratings[focus.topicId], labels));
            });
            if (!sharedValues.length) {
                lines.push("No shared ratings for the current topic; private ratings are withheld from the Steward.");
            }
        }
        var convLine = convText(s);
        if (convLine) lines.push(convLine);
        return lines.join("\n");
    }
    function applyLlmReply(reply, opts) {
        opts = opts || {};
        var parsed = extractRoomFocus(reply);
        var reasonParsed = extractRoomReasons(parsed.text);
        var crumbParsed = extractRoomBreadcrumb(reasonParsed.text);
        var cleanText = crumbParsed.text;
        if (parsed.invalid || reasonParsed.invalid || crumbParsed.invalid) {
            var error = parsed.invalid ? parsed.error : (reasonParsed.invalid ? reasonParsed.error : crumbParsed.error);
            status(error, true);
            return Promise.resolve(Object.assign({}, parsed, {
                ok: false, moved: false, highlighted: false,
                delimited: parsed.delimited || reasonParsed.delimited || crumbParsed.delimited,
                invalid: true, error: error, text: cleanText,
                highlights: reasonParsed.highlights
            }));
        }
        if (!parsed.delimited && !reasonParsed.delimited && !crumbParsed.delimited) {
            return Promise.resolve(Object.assign({}, parsed, {
                ok: true, moved: false, highlighted: false, text: cleanText
            }));
        }
        if (!ui.session) {
            return Promise.resolve(Object.assign({}, parsed, {
                ok: false, moved: false, highlighted: false,
                error: "No multi-device room is open on the host phone; room marker was not applied.",
                text: cleanText, highlights: reasonParsed.highlights
            }));
        }
        var crumbResult = crumbParsed.delimited
            ? recordBreadcrumbAsHost(crumbParsed.breadcrumb) : null;
        var focusPromise = parsed.delimited
            ? aiFocusTopic(parsed.focus.topicId, {
                source: opts.source || "steward",
                stepIndex: parsed.focus.stepIndex,
                approvedOutside: !!opts.approvedOutside
            })
            : Promise.resolve({ ok: true, moved: false });
        return focusPromise.then(function (res) {
            var base = Object.assign({}, parsed, res, {
                moved: !!(parsed.delimited && res.ok),
                delimited: parsed.delimited || reasonParsed.delimited || crumbParsed.delimited,
                text: cleanText, highlights: reasonParsed.highlights,
                highlighted: false, breadcrumb: crumbResult,
                breadcrumbed: !!(crumbResult && crumbResult.ok)
            });
            if (!reasonParsed.delimited) return base;
            if (res.needsApproval || res.proposed) {
                queuePendingReasonHighlights(reasonParsed.highlights, null,
                    opts.source || "steward-marker");
                return Object.assign(base, { highlighted: false, highlightsPendingApproval: true });
            }
            if (parsed.delimited && !res.ok) return base;
            return applyReasonHighlightsAsHost(reasonParsed.highlights, {
                source: opts.source || "steward-marker"
            }).then(function (hres) {
                return Object.assign(base, hres, {
                    ok: !!(base.ok !== false && hres.ok),
                    moved: base.moved, highlighted: !!hres.ok,
                    text: cleanText, highlights: reasonParsed.highlights
                });
            });
        });
    }

    function openAgendaRoom() {
        buildUi();
        if (!ui.root) return null;
        var createBox = ui.root.querySelector("[data-room-create-box]");
        var joinBox = ui.root.querySelector("[data-room-join-box]");
        if (createBox) createBox.open = true;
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

        return {
            FOLLOWUP_KEY: FOLLOWUP_KEY, followupApi: followupApi, loadFollowups: loadFollowups,
            saveFollowups: saveFollowups, scheduleFollowup: scheduleFollowup, cancelFollowup: cancelFollowup,
            recordFollowupReturn: recordFollowupReturn, pauseGateSpeech: pauseGateSpeech, applyPauseRequest: applyPauseRequest,
            sendPauseRequest: sendPauseRequest, pauseCommandOf: pauseCommandOf, sendRatingRecord: sendRatingRecord,
            queueCanonicalSend: queueCanonicalSend, joinLink: joinLink, fmtClock: fmtClock,
            roomStateForLlm: roomStateForLlm, applyLlmReply: applyLlmReply, openAgendaRoom: openAgendaRoom,
            promptFocusInstruction: promptFocusInstruction
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_FOLLOWUP_PAUSE_LLM = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_FOLLOWUP_PAUSE_LLM = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
