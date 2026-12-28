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

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var sxLocalStore = _sxHelpers.sxLocalStore,
        sxDisclosureHtml = _sxHelpers.sxDisclosureHtml,
        sxTooltipAttr = _sxHelpers.sxTooltipAttr;
    var MODES = ["explore", "decide", "repair", "close"];
    /* esc: canonical family escaper from 10h0 (Phase 1
       slice D). The local copy omitted ' -> &#39;; output is
       render-identical, safer in attributes. */
    var esc = _sxHelpers.esc;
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
            sessionArtifact: null,
            repairOpen: false, privateChannel: null, decreeDecided: null };
        try {
            var raw = sxLocalStore().get(storeKey(s));
            if (raw) Object.assign(st, JSON.parse(raw));
        } catch (e) { /* device-local only */ }
        s._conv = st;
        return st;
    }
    /* Remember consent on this device (Jason, 2026-12-22):
       opt-in checkbox on the charter popup skips it in
       future rooms; clearable from the audience row. */
    var CONSENT_REMEMBER_KEY = "sx_consent_remember_v1";
    function consentRemembered() {
        try { return sxLocalStore().get(CONSENT_REMEMBER_KEY) === "1"; }
        catch (e) { return false; }
    }
    function setConsentRemembered(on) {
        try {
            if (on) sxLocalStore().set(CONSENT_REMEMBER_KEY, "1");
            else sxLocalStore().remove(CONSENT_REMEMBER_KEY);
        } catch (e) { /* device-local only */ }
    }
    function saveState(s) {
        try { sxLocalStore().set(storeKey(s),
            JSON.stringify(s._conv)); } catch (e) { /* ignore */ }
    }
    function list(items, empty) {
        if (!items.length) return '<p class="safety-hint">' +
            esc(empty) + "</p>";
        return '<ul class="gw-link-log">' + items.map(function (t) {
            return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    }
    function closeOutData(s, st) {
        /* One canonical record (duplication audit,
           2026-12-27): commitments/questions live in the
           structured record (record_conversation) AND the
           older flow ledger. Close-out — and therefore the
           carryover packet built from it — reads both,
           deduped by normalized text, so a Sage-recorded
           commitment is never lost to carryover and never
           doubled. Done/answered structured items close,
           they do not carry. */
        function dedupeTexts(list) {
            var seen = {}, out = [];
            list.forEach(function (t) {
                var text = String(t || "").trim();
                var key = text.toLowerCase()
                    .replace(/\s+/g, " ");
                if (!text || seen[key]) return;
                seen[key] = true; out.push(text);
            });
            return out;
        }
        var structured = s.structuredRecord || [];
        var parked = dedupeTexts(
            (s.flowGroupQuestions || s.flowQuestions || [])
            .filter(function (q) { return q.status !== "answered"; })
            .map(function (q) { return q.text; })
            .concat(structured
                .filter(function (r) {
                    return r && r.kind === "question"
                        && r.status !== "answered"
                        && r.status !== "done"; })
                .map(function (r) { return r.text; })));
        var commitments = dedupeTexts(
            (s.flowCommitments || [])
            .map(function (c) { return c.text; })
            .concat(structured
                .filter(function (r) {
                    return r && r.kind === "commitment"
                        && r.status !== "done"; })
                .map(function (r) { return r.text; })));
        var agreements = [];
        if (s.flowMarkers && s.flowMarkers.agreement)
            agreements.push("Agreement moment signalled (" +
                s.flowMarkers.agreement.band + ", aggregate)");
        (st.carryover && st.carryover.items || [])
            .filter(function (i) { return i.kind === "agreement"; })
            .forEach(function (i) { agreements.push(i.text); });
        return { agreements: agreements,
            commitments: commitments, parked: parked,
            /* Only group-audience, unwithdrawn, unveiled
               entries ride close-out/carryover (2026-12-27
               capture audit: private/Veiled leaked here). */
            changedMinds: (st.changedMinds || [])
                .filter(function (e) {
                    return e && !e.withdrawn && !e.veiled &&
                        e.audience === "group"; })
                .map(function (e) {
                    return e.kind + ": " + e.because +
                        (e.mattered && e.mattered.reasonId
                            ? " [reason " + e.mattered.reasonId + "]"
                            : ""); }) };
    }
    function icsFor(decided) {
        if (!decided || !decided.start) return "";
        var start = new Date(decided.start);
        if (isNaN(start)) return "";
        var end = new Date(start.getTime() + 60 * 60 * 1000);
        function fmt(d) { return d.toISOString()
            .replace(/[-:]/g, "").split(".")[0] + "Z"; }
        var ics = ["BEGIN:VCALENDAR", "VERSION:2.0",
            "PRODID:-//FlexCapades//Decree//EN", "BEGIN:VEVENT",
            "UID:" + start.getTime() + "@capades.io",
            "DTSTAMP:" + fmt(new Date()),
            "DTSTART:" + fmt(start), "DTEND:" + fmt(end),
            "SUMMARY:" + String(decided.title ||
                "FlexCapades session").replace(/\n/g, " "),
            "END:VEVENT", "END:VCALENDAR"].join("\r\n");
        return "data:text/calendar;charset=utf-8," +
            encodeURIComponent(ics);
    }
    /* Narrative layer (Jason, 2026-12-27 01:32): the record
       a participant keeps. Own moves in full, in their own
       confirmed words; everyone else only as aggregate bands
       (no names, no exact counts, floor applies). Veiled
       entries are private: shown only to their owner, never
       in any aggregate. Silence is not a position. */
    function narrativeHtml(s, st) {
        var cm = typeof window !== "undefined" && window.SX &&
            window.SX.sxChangedMind;
        var entries = cm ? cm.normalizeChangedMindEntries(
            st.changedMinds || []) : (st.changedMinds || []);
        var me = s.me || null;
        var own = entries.filter(function (e) {
            return !e.withdrawn &&
                (!e.participantKey || e.participantKey === me); });
        var others = entries.filter(function (e) {
            return e.participantKey && e.participantKey !== me; });
        var ownLines = own.map(function (e) {
            var line = e.topicId + " — " + e.kind +
                (e.because ? " because " + e.because : "") +
                (e.mattered && (e.mattered.text || e.mattered.reasonId)
                    ? " (mattered: " +
                      (e.mattered.text || e.mattered.reasonId) + ")"
                    : "") +
                (e.veiled ? " [Veiled — yours only]" : "");
            return line; });
        var bandLines = cm ? cm.changedMindBands(others).map(
            function (row) {
                return row.topicId + " — moved " + row.bands.moved +
                    " · learned " + row.bands.learned +
                    " · unconvinced " + row.bands.unconvinced;
            }) : [];
        return '<div data-conv-narrative>' +
            '<p class="safety-hint"><strong>Narrative record</strong> ' +
            "— your moves in full; everyone else in aggregate " +
            "only. Veiled stays yours alone.</p>" +
            '<p class="safety-hint">Who moved — and what reason ' +
            "mattered? Answer only if you want it recorded: " +
            "write your because, then I moved / I learned / " +
            "I am unconvinced.</p>" +
            "<p class=\"safety-hint\"><strong>Your moves</strong></p>" +
            list(ownLines, "None recorded yet.") +
            "<p class=\"safety-hint\"><strong>The room, in " +
            "aggregate</strong></p>" +
            list(bandLines,
                "Too few shared moves to report in aggregate.") +
            "</div>";
    }

    /* Commitment export (Jason, 2026-12-27): dated commitments
       go to task/calendar programs like the .ics meeting; the
       person chooses the destination by choosing the format.
       A download they import where they like -- nothing is
       sent anywhere, no obligation silently created. */
    function commitmentExportHtml(s) {
        var sx = typeof window !== "undefined" && window.SX;
        if (!sx || typeof sx.sxCommitmentExportText !== "function") return "";
        var rows = (s.structuredRecord || []).map(function (r) {
            return { kind: r.kind, text: r.text, topic: r.topicId || "",
                reason: r.reason || "", status: r.status, due: r.due || null,
                at: r.at }; });
        var open = rows.filter(function (r) {
            return r.kind === "commitment" && r.status !== "done"; });
        if (!open.length) return "";
        var formats = [
            ["ics", "commitments.ics", "text/calendar",
             "Calendar/tasks (.ics, dated only)"],
            ["todoist", "commitments-todoist.csv", "text/csv",
             "Todoist (.csv)"],
            ["markdown", "commitments.md", "text/markdown",
             "Checklist (.md)"],
            ["json", "commitments.json", "application/json", "JSON"]];
        var links = formats.map(function (f) {
            var text = sx.sxCommitmentExportText(rows, f[0]);
            if (!text) return "";
            return '<a class="action-btn" data-commitment-export="' + f[0] +
                '" download="' + f[1] + '" href="data:' + f[2] +
                ';charset=utf-8,' + encodeURIComponent(text) + '">' +
                f[3] + "</a>";
        }).filter(Boolean).join(" ");
        if (!links) return "";
        return '<p class="safety-hint"><strong>Take commitments ' +
            "with you</strong> — pick where they live; nothing is " +
            'sent anywhere.</p><div class="safety-row">' + links +
            "</div>";
    }

    /* Carryover resurfacing (Jason, 2026-12-27): packets are
       indexed by the exact set of people, not the room code,
       so the next session with the same people finds them.
       Veiled seats are never named or keyed; console-only
       seats are not people. Identity is profile UUID where
       known, else display name. */
    var CARRYOVER_INDEX_KEY = "sx_carryover_by_people_v1";
    function carryoverPeople(s) {
        var seen = {}, out = [];
        Object.keys((s && s.members) || {}).forEach(function (id) {
            var m = s.members[id];
            if (!m || !m.admitted || m.veil || m.consoleOnly) return;
            var pid = String(m.profileUuid || m.name || "")
                .trim().toLowerCase();
            if (!pid || seen[pid]) return;
            seen[pid] = true;
            out.push({ id: pid, name: String(m.name || "Guest") });
        });
        return out;
    }
    function carryoverIndex() {
        try {
            var raw = sxLocalStore().get(CARRYOVER_INDEX_KEY);
            var idx = raw ? JSON.parse(raw) : {};
            return (idx && typeof idx === "object") ? idx : {};
        } catch (e) { return {}; }
    }
    function saveCarryoverPacket(packet) {
        if (!packet || !packet.people_key) return false;
        var idx = carryoverIndex(), now = Date.now();
        Object.keys(idx).forEach(function (k) {
            var pk = idx[k];
            if (!pk || pk.revoked || now >= pk.expires_at) {
                delete idx[k];
            }
        });
        idx[packet.people_key] = packet;
        try {
            sxLocalStore().set(CARRYOVER_INDEX_KEY,
                JSON.stringify(idx));
            return true;
        } catch (e) { return false; }
    }
    /* Approved recap for Sage's opening prompt, or "".
       Exact-people match only (see 10h7 recapLines):
       expired, revoked, subset, and newcomer rooms get
       silence, never another group's words. */
    function carryoverRecapText(s) {
        var cg = typeof window !== "undefined" &&
            window.__SX_GROUP_CARRYOVER;
        if (!cg || !cg.recapLines) return "";
        var people = carryoverPeople(s);
        if (!people.length) return "";
        var packet = carryoverIndex()[cg.peopleKey(
            people.map(function (x) { return x.id; }))];
        var lines = cg.recapLines(packet,
            people.map(function (x) { return x.id; }));
        if (!lines.length) return "";
        return "\n\nLAST TIME WITH THESE PEOPLE (carryover "
            + "recap, participant-approved words from the "
            + "previous session with exactly this group; "
            + "open by briefly recapping where you left off "
            + "in plain words, then take up a parked "
            + "question or commitment before new ground; "
            + "never treat this as a transcript or infer "
            + "feelings from it):\n"
            + lines.map(function (l) {
                return "- " + l; }).join("\n");
    }
    /* Shareable session artifact (Jason, 2026-12-27):
       host-only publish section in close-out. Consent is
       ticked fresh per publish and never persisted: one box
       per nameable participant means "name them — they
       agreed to be named on a public link"; unticked stays
       aggregate. Plus the host's own explicit opt-in. The
       server re-validates everything fail-closed. */
    /* Shareable session page (hardened 2026-12-27): exact
       preview with per-item toggles; the host opens a
       consent request and every named participant taps
       consent on their own device — the host cannot tick
       for anyone. 30-day expiry; any named participant can
       withdraw the page with the secret their device kept. */
    function sessionConsentStatusHtml(st) {
        var c = st.sessionConsent;
        if (!c) return "";
        var waiting = (c.named_seat_ids || []).filter(
            function (id) {
                return (c.consented_seat_ids || [])
                    .indexOf(id) < 0
                    && (c.declined_seat_ids || [])
                        .indexOf(id) < 0;
            });
        return '<p class="safety-hint" '
            + 'data-conv-session-consent-status>Consent '
            + 'request open for this exact preview — '
            + (c.consented_seat_ids || []).length
            + " consented"
            + ((c.declined_seat_ids || []).length
                ? ", " + c.declined_seat_ids.length
                    + " declined (leave them unnamed or "
                    + "re-open without them)" : "")
            + (waiting.length
                ? ", waiting on " + waiting.length
                    + " tap(s) from their own device(s)"
                : " — everyone named has consented")
            + ".</p>";
    }
    function sessionArtifactHtml(s, st, ctx) {
        var sa = typeof window !== "undefined" && window.SX &&
            window.SX.sxSessionArtifact;
        if (!sa) return "";
        if (s.role !== "host") {
            /* Participant side: informed tap + withdraw. */
            var req = st.sessionConsentRequest;
            var html = '<div data-conv-session-artifact>'
                + '<p class="safety-hint"><strong>Share '
                + "this session</strong> — if the host "
                + "proposes a public session page naming "
                + "you, you decide here, on your device. "
                + "Nobody can consent for you, and you can "
                + "take the page down later.</p>"
                + '<div class="safety-row"><button '
                + 'type="button" class="action-btn" '
                + 'data-conv-session-check>Check for a '
                + "share request</button></div>";
            if (req && req.preview
                    && (req.named_seat_ids || [])
                        .indexOf(s.me) >= 0) {
                var pv = req.preview;
                var items = []
                    .concat(pv.common_ground || [])
                    .concat(pv.agreements || [])
                    .concat(pv.commitments || [])
                    .concat(pv.parked || [])
                    .concat((pv.beats || []).map(
                        function (b) {
                            return b.title + ": " + b.text;
                        }));
                html += '<p class="safety-hint">Exact '
                    + "preview — this, and only this, would "
                    + "be public for up to 30 days, naming: "
                    + esc((pv.named || []).map(function (n) {
                        return n.name; }).join(", "))
                    + ".</p>" + list(items, "Nothing.")
                    + '<div class="safety-row"><button '
                    + 'type="button" class="action-btn" '
                    + 'data-conv-session-consent-tap>I '
                    + "consent to be named on this exact "
                    + 'page</button><button type="button" '
                    + 'class="action-btn" '
                    + 'data-conv-session-decline>Decline'
                    + "</button></div>";
            }
            if (st.sessionWithdraw
                    && st.sessionWithdraw.secret) {
                html += '<div class="safety-row"><button '
                    + 'type="button" class="action-btn" '
                    + 'data-conv-session-withdraw>Withdraw '
                    + "the published page</button></div>";
            }
            return html + "</div>";
        }
        var blocker = sa.publishBlocker(s, ctx.skin || null);
        var head = '<div data-conv-session-artifact>' +
            '<p class="safety-hint"><strong>Share this ' +
            'session</strong> — a hosted page under this ' +
            "map's subdirectory with playback, common " +
            'ground, and the open question. Anyone with ' +
            'the link can read it; it is not listed or ' +
            'indexed, it expires in 30 days, and you or ' +
            'anyone named can take it down any time. ' +
            'Every named person taps consent on their ' +
            'own device for the exact preview below — ' +
            'you cannot consent for them.</p>';
        if (blocker) {
            return head + '<p class="safety-hint">' +
                esc(blocker) + "</p></div>";
        }
        var live = st.sessionArtifact;
        var liveHtml = "";
        if (live && live.url) {
            liveHtml = '<p class="safety-hint">Published: ' +
                '<a href="' + esc(live.url) +
                '" target="_blank" rel="noopener noreferrer">' +
                esc(live.url) + "</a>" +
                (live.expires_at ? " · expires " +
                    esc(new Date(live.expires_at * 1000)
                        .toLocaleDateString()) : "") +
                '</p><div class="safety-row">' +
                '<button type="button" class="action-btn" ' +
                'data-conv-session-revoke>Revoke this page' +
                "</button></div>";
        }
        var askBoxes = sa.namedCandidates(s).map(function (c) {
            return '<label class="safety-pre-item">' +
                '<input type="checkbox" ' +
                'data-conv-session-ask="' + esc(c.seatId) +
                '"' + (c.isHost ? " checked disabled" : "") +
                "> <span>Name " + esc(c.name) +
                (c.isHost ? " (you, the host)"
                    : " — ask them to tap consent on "
                        + "their own device") +
                "</span></label>";
        }).join("");
        var itemBoxes = sa.previewItems(s, {
            closeout: closeOutData(s, st) }).map(
            function (item) {
                return '<label class="safety-pre-item">' +
                    '<input type="checkbox" checked ' +
                    'data-conv-session-item="' +
                    esc(item.id) + '"> <span><strong>' +
                    esc(item.label) + ":</strong> " +
                    esc(item.text) + "</span></label>";
            }).join("");
        return head + liveHtml
            + '<p class="safety-hint"><strong>Exact '
            + "preview</strong> — untick anything that "
            + "should not be public. Changing the preview "
            + "after consent voids everyone's tap.</p>"
            + (itemBoxes || '<p class="safety-hint">'
                + "Nothing to publish yet.</p>")
            + askBoxes
            + '<label class="safety-pre-item">' +
            '<input type="checkbox" ' +
            'data-conv-session-optin> <span>I opt in to ' +
            'publishing this exact preview, knowing anyone ' +
            'with the link can read it for up to 30 days. ' +
            'Veiled and unnamed people stay aggregate; ' +
            'nothing private rides along.</span></label>'
            + sessionConsentStatusHtml(st)
            + '<div class="safety-row">' +
            '<button type="button" class="action-btn" ' +
            'data-conv-session-consent-open>Open consent ' +
            "request</button>" +
            '<button type="button" class="action-btn" ' +
            'data-conv-session-check>Refresh consent ' +
            "status</button>" +
            '<button type="button" class="action-btn" ' +
            'data-conv-session-publish>' +
            (live && live.url ? "Republish (new link, " +
                "old page deleted)" : "Publish session page") +
            "</button></div></div>";
    }
    function panelHtml(s, ctx) {
        ctx = ctx || {};
        var st = loadState(s);
        var isHost = s.role === "host" || !!ctx.isFacilitator;
        var co = closeOutData(s, st);
        /* Room mode (Jason, 2026-12-21): who sees / who
           controls was unclear. Everyone sees the mode; only
           host/co-host (ctx.canControlMode) changes it. The
           facilitator conducts for the mode. State is still
           per-device plus a [ROOM MODE] comment to the
           facilitator — not yet shared room state. */
        var MODE_HINTS = {
            explore: "open exploration — map the territory, no decision forced",
            decide: "converge on a decision the group can own",
            repair: "slow down and repair misunderstanding or harm before building on it",
            close: "wrap up — agreements, commitments, parked questions"
        };
        var canMode = !!ctx.canControlMode;
        var modeChip = '<div data-conv-mode-chip>' +
            (canMode
                ? '<div class="safety-row">' + MODES.map(function (m) {
                    return '<button type="button" class="action-btn" ' +
                        'data-conv-mode="' + m + '"' +
                        (st.mode === m ? ' aria-pressed="true"' : "") +
                        sxTooltipAttr("Conversation mode — " +
                            MODE_HINTS[m] + ". Host/co-host sets " +
                            "it; everyone sees it; the Sage " +
                            "conducts for it.") + ">" +
                        m[0].toUpperCase() + m.slice(1) +
                        "</button>"; }).join("") + "</div>"
                : "") +
            '<p class="safety-hint">Conversation mode: ' +
            '<strong tabindex="0" data-ui-tooltip="' +
            esc(MODE_HINTS[st.mode] || "") +
            ". Set by the host/co-host; everyone sees it; " +
            'the Sage conducts for it." ' +
            'aria-label="Conversation mode ' + esc(st.mode) +
            ": " + esc(MODE_HINTS[st.mode] || "") +
            '. Set by the host/co-host; everyone sees it.">' +
            esc(st.mode[0].toUpperCase() + st.mode.slice(1)) +
            "</strong>" +
            (canMode ? "" : " · set by host/co-host") +
            "</p></div>";
        var repair = "";
        if (st.repairOpen && typeof window !== "undefined" &&
                window.SX && window.SX.sxGroupRepair) {
            repair = window.SX.sxGroupRepair.privateOptionsHtml();
        }
        var closePrompt = "";
        if (st.closeProposed && !st.closeConfirmed) {
            closePrompt = '<p class="safety-hint"><strong>' +
                "Sage proposes closing</strong> (" +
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
            aggregate = sxDisclosureHtml({
                attrs: "data-conv-aggregate",
                summaryHtml: "Sage view",
                bodyHtml:
                '<p class="safety-hint" tabindex="0" ' +
                'data-ui-tooltip="Invitation cue only — ' +
                "silence is not a position, nobody is " +
                'named or pressured." aria-label="' +
                members.length + " admitted, " + quiet +
                " have not commented yet. Invitation cue " +
                "only: silence is not a position, nobody " +
                'is named or pressured.">' +
                members.length +
                " admitted · " + quiet + " haven't commented yet · " +
                co.parked.length + " parked · " +
                co.commitments.length + " commitments.</p>" +
                '<p class="safety-hint"><strong tabindex="0" ' +
                'data-ui-tooltip="Scheduling is voice-only: ' +
                "say candidate dates, the Sage reads " +
                "them back, you confirm, then the decree " +
                "fires and lands here for participants to " +
                'answer." aria-label="Decided time, when a ' +
                "decree closes: scheduling is voice-only. " +
                "Say candidate dates, the Sage reads " +
                "them back, you confirm, then the decree " +
                "fires and lands here for participants to " +
                'answer.">Decided time</strong> (when a ' +
                'decree closes): <input type="datetime-local" ' +
                'data-conv-decided-time aria-label="Decided ' +
                'time"> <button type="button" ' +
                'class="action-btn" data-conv-decided-set>' +
                "Set decided time</button></p>" +
                '<div class="safety-row"><button type="button" ' +
                'class="action-btn" data-conv-propose-close>' +
                "Propose closing</button></div>"});
        }
        var topicId = s.focus && s.focus.topicId;
        /* Closeout timing (Jason, 2026-12-21): parked
           questions stay visible as they accumulate; the
           rest of close-out hides in a disclosure that is
           closed initially and auto-opens for everyone at
           wrap-up (close mode, closing proposed, or
           close-out confirmed). */
        var wrapUp = st.mode === "close" || !!st.closeProposed ||
            !!st.closeConfirmed;
        var parkedVisible = co.parked.length
            ? '<div data-conv-parked-visible>' +
              '<p class="safety-hint"><strong>Parked ' +
              'questions (' + co.parked.length + ')</strong></p>' +
              list(co.parked, "Queue empty.") + "</div>"
            : "";
        var closeout = sxDisclosureHtml({
            attrs: "data-conv-closeout",
            open: wrapUp,
            summaryHtml: "Close-out — what we're leaving with",
            bodyHtml:
            "<p class=\"safety-hint\"><strong>Agreements</strong></p>" +
            list(co.agreements, "None recorded yet.") +
            "<p class=\"safety-hint\"><strong>Commitments</strong></p>" +
            list(co.commitments, "None recorded yet.") +
            commitmentExportHtml(s) +
            "<p class=\"safety-hint\"><strong>Parked questions" +
            "</strong></p>" + list(co.parked, "Queue empty.") +
            '<p class="safety-hint"><strong tabindex="0" ' +
            'data-ui-tooltip="Only if the room wants one — ' +
            "scheduling is not the closing ritual. Decrees " +
            "are stored server-side and surface here for " +
            "participants to answer; agents see them next " +
            "time they connect or check mail (no push to " +
            'offline agents)." aria-label="Next meeting: ' +
            "only if the room wants one. Scheduling is " +
            "not the closing ritual. Decrees are stored " +
            "server-side and surface here for participants " +
            "to answer; agents see them next time they " +
            "connect or check mail, no push to offline " +
            'agents.">Next meeting</strong></p>' +
            /* Return trigger (Jason, 2026-12-27): a date is
               the weakest reason to return. What actually
               happened since — answered, rated, recap —
               waits in Session instead; no reminders. */
            '<p class="safety-hint">A date is optional. If a ' +
            "parked question gets answered, a partner rates " +
            "more, or a recap is ready, it will be waiting " +
            "in Session when you return — no reminders " +
            "sent.</p>" +
            narrativeHtml(s, st) +
            '<div class="safety-row"><button type="button" ' +
            'class="action-btn" data-conv-carryover-save>' +
            "Save carryover for next time</button>" +
            '<button type="button" class="action-btn" ' +
            'data-conv-carryover-open>Open carryover</button>' +
            "</div>" + sessionArtifactHtml(s, st, ctx) +
            carry});
        return '<div data-conv-panel>' + modeChip + closePrompt +
            repair + parkedVisible + closeout +
            (st.decreeDecided && icsFor(st.decreeDecided)
                ? '<p class="safety-hint"><strong>Decided:</strong> ' +
                  esc(st.decreeDecided.title || "Next session") +
                  " — " + esc(new Date(st.decreeDecided.start)
                      .toLocaleString()) +
                  ' <a class="action-btn" download="flexcapades.ics" href="' +
                  icsFor(st.decreeDecided) +
                  '">Add to calendar (.ics)</a></p>'
                : "") +
            (typeof window !== "undefined" && window.SX &&
             window.SX.sxLifeGroups
                ? window.SX.sxLifeGroups.panelHtml(s, ctx) : "") +
            aggregate + "</div>";
    }
    function handle(action, el, card, s, ctx) {
        ctx = ctx || {};
        var st = loadState(s);
        var say = ctx.status || function () {};
        var render = ctx.render || function () {};
        var comment = ctx.sendComment || function () {
            return Promise.resolve({ ok: false }); };
        if (action === "mode") {
            if (!ctx.canControlMode) {
                say("Conversation mode is set by the host/co-host; everyone sees it.");
                return;
            }
            st.mode = el.getAttribute("data-conv-mode");
            saveState(s); render();
            comment("[ROOM MODE] " + st.mode);
        } else if (action === "misheard") {
            st.repairOpen = true; saveState(s); render();
            comment("[REPAIR] I don't think you understood me — " +
                "please restate my position back and check it " +
                "before we build on it.");
            say("Repair options are open below, just for you. " +
                "The Sage will restate and check.");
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
            if (!because) {
                say("For I moved / I learned / I am unconvinced " +
                    "on this topic: write your because in the " +
                    "box above those buttons first.", true);
                if (ta) { ta.scrollIntoView({ block: "center" });
                    ta.focus(); ta.style.outline = "2px solid #f59e0b"; }
                return; }
            var shareBox = card && card.querySelector(
                "[data-conv-changed-share]");
            var curHl = s.focus && s.reasonHighlights &&
                s.reasonHighlights[s.focus.topicId];
            var curReason = curHl && curHl.currentReasons &&
                curHl.currentReasons.length
                ? curHl.currentReasons[curHl.currentReasons.length - 1]
                : null;
            var entry = { kind: el.getAttribute("data-conv-changed"),
                because: because.slice(0, 500), confirmed: true,
                /* Private by default; group only on the
                   participant's own tick (2026-12-27). */
                audience: s.veil ? "private"
                    : (shareBox && shareBox.checked
                        ? "group" : "private"),
                veiled: !!s.veil,
                participantKey: s.me || null,
                clientId: "cm-" + Date.now().toString(36),
                at: new Date().toISOString(),
                sessionId: s.code || null,
                poleId: curReason ? curReason.poleKey : null,
                mattered: curReason ? { type: "reason",
                    reasonId: curReason.reasonId, text: "" }
                    : { type: "other", reasonId: null, text: "" },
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
            say(entry.audience === "group"
                ? "Recorded in your words — shared with the "
                    + "group and carried to next time."
                : "Recorded in your words — private, yours only.");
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
            var people = carryoverPeople(s);
            var hostName = people.length ? people[0].name
                : "Host";
            items.forEach(function (i) {
                i.author_seat = hostName;
                i.approved_by = [hostName];
                i.parties = i.kind === "agreement"
                    ? [hostName]
                    : people.map(function (x) {
                        return x.name; });
                delete i.approved;
            });
            try {
                st.carryover = cg && people.length
                    ? cg.createPacket({
                        room_code: s.code || "",
                        participants: people.map(function (x) {
                            return x.name; }),
                        people_ids: people.map(function (x) {
                            return x.id; }),
                        items: items })
                    : { items: items };
            } catch (e) { st.carryover = { items: items }; }
            var indexed = saveCarryoverPacket(st.carryover);
            saveState(s); render();
            say(indexed
                ? "Carryover saved — Sage will recap it "
                    + "next time these same people meet."
                : "Carryover saved on this device for "
                    + "next time.");
            /* Parked async wire (2026-12-27): mirror the
               packet to the server so answer_parked_question
               has a packet to answer. Local recap stays the
               fallback; failure is said plainly. */
            if (ctx.post && ctx.mcp && ctx.mcp.hostSecret
                    && st.carryover && st.carryover.items) {
                ctx.post({ action: "host_carryover",
                    binding_id: ctx.mcp.bindingId,
                    room_id: ctx.mcp.bindingId,
                    host_secret: ctx.mcp.hostSecret,
                    carryover: {
                        participants: people.map(function (x) {
                            return x.name; }),
                        items: st.carryover.items,
                        ttl_days: 14 } })
                .then(function (res) {
                    if (res && !res.error) {
                        say("Parked questions are live on the "
                            + "server — Sage can take answers "
                            + "between sessions.");
                    } else {
                        say("Carryover is on this device only; "
                            + "the server copy was refused.", true);
                    }
                }).catch(function () {
                    say("Carryover is on this device only; "
                        + "the server copy did not land.", true);
                });
            }
        } else if (action === "carryover-open") {
            render();
            say(st.carryover ? "Carryover is open in Close-out."
                : "No carryover saved yet.");
        } else if (action === "session-check"
                || action === "session-consent-tap"
                || action === "session-decline"
                || action === "session-withdraw") {
            /* Participant device actions: direct to the room
               server, never through the host's consent. */
            var postDirect = ctx.post || function () {
                return Promise.reject(new Error("no post")); };
            if (action === "session-check") {
                postDirect({ action: "session_consent_status",
                    room_code: s.code || "" })
                .then(function (res) {
                    if (res && !res.error) {
                        st.sessionConsent = res.session_consent;
                        st.sessionConsentRequest =
                            res.session_consent;
                        if (res.published && st.sessionWithdraw) {
                            st.sessionWithdraw.map =
                                res.published.map;
                            st.sessionWithdraw.hash =
                                res.published.hash;
                        }
                        saveState(s); render();
                        say(res.session_consent
                            ? "Share request is open — preview "
                                + "below; your tap decides."
                            : "No share request open right now.");
                    } else {
                        say("Could not check for a share "
                            + "request.", true);
                    }
                }).catch(function () {
                    say("Could not check for a share "
                        + "request.", true);
                });
                return;
            }
            if (action === "session-withdraw") {
                var wd = st.sessionWithdraw || {};
                if (!wd.secret || !wd.map || !wd.hash) {
                    say("No withdraw secret on this device "
                        + "for a published page. Check for a "
                        + "share request first.", true);
                    return;
                }
                postDirect({ action: "session_withdraw",
                    map: wd.map, hash: wd.hash,
                    seat_id: s.me,
                    withdraw_secret: wd.secret })
                .then(function (res) {
                    if (res && !res.error) {
                        st.sessionWithdraw = null;
                        saveState(s); render();
                        say("Withdrawn — the page is down.");
                    } else {
                        say("Withdraw did not land; the page "
                            + "may already be gone.", true);
                    }
                }).catch(function () {
                    say("Withdraw did not reach the server.",
                        true);
                });
                return;
            }
            var req2 = st.sessionConsentRequest;
            if (!req2 || !req2.preview_hash) {
                say("Check for a share request first.", true);
                return;
            }
            var declined = action === "session-decline";
            var secretBytes = new Uint8Array(32);
            (window.crypto || {}).getRandomValues
                && window.crypto.getRandomValues(secretBytes);
            var secret = Array.prototype.map.call(secretBytes,
                function (b) {
                    return ("0" + b.toString(16)).slice(-2);
                }).join("");
            var tapBody = { action: "session_consent_tap",
                room_code: s.code || "", seat_id: s.me,
                preview_hash: req2.preview_hash,
                declined: declined };
            var sendTap = function (withdrawHash) {
                if (withdrawHash) {
                    tapBody.withdraw_hash = withdrawHash;
                }
                postDirect(tapBody).then(function (res) {
                    if (res && !res.error) {
                        if (!declined) {
                            st.sessionWithdraw = {
                                secret: secret, map: null,
                                hash: null };
                        }
                        st.sessionConsentRequest =
                            res.session_consent;
                        saveState(s); render();
                        say(declined
                            ? "Declined — you will not be "
                                + "named on that page."
                            : "Consented to that exact page. "
                                + "Your withdraw secret stays "
                                + "on this device.");
                    } else {
                        say("That tap did not land: "
                            + ((res && (res.error_description
                                || res.error))
                                || "no readable reply"), true);
                    }
                }).catch(function () {
                    say("That tap did not reach the server.",
                        true);
                });
            };
            if (declined) { sendTap(null); return; }
            window.crypto.subtle.digest("SHA-256",
                new TextEncoder().encode(secret))
            .then(function (buf) {
                sendTap(Array.prototype.map.call(
                    new Uint8Array(buf), function (b) {
                        return ("0" + b.toString(16))
                            .slice(-2);
                    }).join(""));
            }).catch(function () {
                say("Could not prepare your withdraw secret.",
                    true);
            });
        } else if (action === "session-consent-open"
                || action === "session-publish"
                || action === "session-revoke") {
            var sa2 = typeof window !== "undefined" &&
                window.SX && window.SX.sxSessionArtifact;
            if (!sa2 || !ctx.post || !ctx.mcp
                    || !ctx.mcp.bindingId
                    || !ctx.mcp.hostSecret) {
                say("Publishing needs the host phone's room "
                    + "connection to the server; connect Sage "
                    + "or reopen the room first.", true);
                return;
            }
            if (action === "session-revoke") {
                var live2 = st.sessionArtifact || {};
                ctx.post({ action: "host_session_revoke",
                    binding_id: ctx.mcp.bindingId,
                    room_id: ctx.mcp.bindingId,
                    host_secret: ctx.mcp.hostSecret,
                    map: live2.map || null,
                    hash: live2.hash || null })
                .then(function (res) {
                    if (res && !res.error) {
                        st.sessionArtifact = null;
                        saveState(s); render();
                        say("Session page revoked — the link "
                            + "is dead.");
                    } else {
                        say("Revoke did not land: "
                            + ((res && (res.error_description
                                || res.error))
                                || "no readable reply"), true);
                    }
                }).catch(function () {
                    say("Revoke did not reach the server; "
                        + "the page is still live.", true);
                });
                return;
            }
            var namedIds = [], include = {};
            if (card) {
                card.querySelectorAll(
                    "[data-conv-session-ask]")
                .forEach(function (box) {
                    if (box.checked) {
                        namedIds.push(box.getAttribute(
                            "data-conv-session-ask"));
                    }
                });
                card.querySelectorAll(
                    "[data-conv-session-item]")
                .forEach(function (box) {
                    if (!box.checked) {
                        include[box.getAttribute(
                            "data-conv-session-item")] = false;
                    }
                });
            }
            var optin = card && card.querySelector(
                "[data-conv-session-optin]");
            var built = sa2.buildPayload(s, {
                skin: ctx.skin || null,
                hostOptIn: !!(optin && optin.checked),
                namedIds: namedIds, include: include,
                closeout: closeOutData(s, st) });
            if (!built.ok) { say(built.error, true); return; }
            if (action === "session-consent-open") {
                ctx.post({ action: "host_session_consent_open",
                    binding_id: ctx.mcp.bindingId,
                    room_id: ctx.mcp.bindingId,
                    host_secret: ctx.mcp.hostSecret,
                    session_artifact: built.payload })
                .then(function (res) {
                    if (res && res.session_consent) {
                        st.sessionConsent = res.session_consent;
                        saveState(s); render();
                        say("Consent request open for this "
                            + "exact preview. Each named person "
                            + "taps on their own device; publish "
                            + "when everyone has consented.");
                    } else {
                        say("Consent request refused: "
                            + ((res && (res.error_description
                                || res.error))
                                || "no readable reply"), true);
                    }
                }).catch(function () {
                    say("Consent request did not reach the "
                        + "server.", true);
                });
                return;
            }
            ctx.post({ action: "host_session_publish",
                binding_id: ctx.mcp.bindingId,
                room_id: ctx.mcp.bindingId,
                host_secret: ctx.mcp.hostSecret,
                session_artifact: built.payload })
            .then(function (res) {
                var art = res && res.session_artifact;
                if (art && art.url) {
                    st.sessionArtifact = art;
                    st.sessionConsent = null;
                    saveState(s); render();
                    say("Published: " + art.url
                        + " — anyone with the link can read "
                        + "it for up to 30 days; you or anyone "
                        + "named can take it down.");
                } else {
                    say("Publish refused: "
                        + ((res && (res.error_description
                            || res.error))
                            || "no readable reply"), true);
                }
            }).catch(function () {
                say("Publish did not reach the server; "
                    + "nothing was published.", true);
            });
        } else if (action === "follow") {
            var id = el.getAttribute("data-conv-follow");
            st.followThrough[id] = !st.followThrough[id];
            saveState(s); render();
        } else if (action === "charter-confirm") {
            var pop = el && el.closest
                ? el.closest("[data-room-consent-popup]") : null;
            var rem = pop && pop.querySelector
                ? pop.querySelector("[data-conv-charter-remember]")
                : null;
            if (rem && rem.checked) setConsentRemembered(true);
            st.charterConfirmed = true; saveState(s); render();
            comment("[CHARTER] Confirmed the consent charter.");
        } else if (action === "charter-clear") {
            setConsentRemembered(false); render();
            say("Remembered consent cleared — the charter " +
                "will ask again next room.");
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
            say("Asked the Sage for sources.");
        } else if (action === "decided-set") {
            var di = card && card.querySelector(
                "[data-conv-decided-time]");
            if (!di || !di.value) { say("Pick the decided " +
                "time first.", true); return; }
            st.decreeDecided = { title: "FlexCapades session",
                start: new Date(di.value).toISOString() };
            saveState(s); render();
            comment("[DECREE DECIDED] " + st.decreeDecided.start +
                " — Add-to-calendar .ics is surfaced in the " +
                "room and close-out card.");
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
            comment("[CLOSE PROPOSED] Sage proposes " +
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
    function charterTipText() {
        return "Consent charter — consent, not rules: recording off, " +
            "quoting none, contact only as agreed, carry-out agreed " +
            "summary only — most restrictive until everyone " +
            "confirms a change. Anyone may tighten, pause, or " +
            "stop at any time, no reason owed. Veiled material " +
            "is never recorded, quoted, or carried out. Group " +
            "voice is heard live by the Sage so it does " +
            "not talk over anyone — that is hearing, not " +
            "recording; Veiled seats are heard anonymously, " +
            "and a private word belongs in a side " +
            "conversation.";
    }
    var api = { MODES: MODES, charterTipText: charterTipText, lostThreshold: lostThreshold,
        lostAction: lostAction, closureSignals: closureSignals,
        closureProposal: closureProposal, closeOutData: closeOutData,
        panelHtml: panelHtml, handle: handle, icsFor: icsFor,
        loadState: loadState, carryoverPeople: carryoverPeople,
        carryoverRecapText: carryoverRecapText,
        saveCarryoverPacket: saveCarryoverPacket,
        consentRemembered: consentRemembered,
        setConsentRemembered: setConsentRemembered };
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxConvergence = api;
    }
    if (typeof module !== "undefined" && module.exports)
        module.exports = api;
})();
