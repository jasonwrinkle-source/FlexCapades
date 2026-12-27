/* ================================================================
   10h2b-sentinel-agenda-markers.js — Session room, verbatim split batch (2026-12-22):
   LLM focus/reason/breadcrumb/note/meta markers.
   Bodies moved verbatim from the facade module named in the
   facade header; deps passed in, api destructured back under
   the same names there. Loaded before the facade in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var sxLocalStore = _sxHelpers.sxLocalStore;

    function create(deps) {
        var ensureOwnRecordingProfile = deps.ensureOwnRecordingProfile,
            foreignTopicRecord = deps.foreignTopicRecord,
            isBreakoutFacilitator = deps.isBreakoutFacilitator,
            isConsoleOnly = deps.isConsoleOnly,
            roomSkin = deps.roomSkin,
            status = deps.status,
            topicCatalog = deps.topicCatalog,
            topicLabel = deps.topicLabel,
            ui = deps.ui;

    var FOCUS_OPEN = "<<<ROOM_FOCUS>>>";
    var FOCUS_CLOSE = "<<<ROOM_FOCUS_END>>>";
    var REASONS_OPEN = "<<<ROOM_REASONS>>>";
    var REASONS_CLOSE = "<<<ROOM_REASONS_END>>>";
    var BREADCRUMB_OPEN = "<<<ROOM_BREADCRUMB>>>";
    var BREADCRUMB_CLOSE = "<<<ROOM_BREADCRUMB_END>>>";
    var BREADCRUMB_CLASSES = ["additional-reason", "additional-pole", "additional-topic"];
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

    /* Discussed-reason highlights. A highlight is only a pointer
       to an exact recorded reason on the current topic, plus the
       flank whose hearing/arguing it belongs to and whether the
       facilitator is discussing it or prompting it for
       consideration. It records nobody's position. The person's
       tap is separate, local, and manual (below). */
    var REASON_FLANKS = ["advocacy", "receptivity", "give", "receive"];
    function reasonHighlightKey(ref) {
        return ref.reasonId + "|" + ref.flank;
    }
    function normalizeReasonRef(raw) {
        if (!raw || typeof raw !== "object") return null;
        var reasonId = String(raw.reasonId || raw.reason_id || raw.id || "").trim();
        var poleKey = String(raw.poleKey || raw.pole_key || raw.pole || "").trim();
        // Appendix prints single-topic pole as this-appeals; stored
        // canonical research key is self. Canonicalize alias rather
        // than rejecting a correct reason for a naming mismatch.
        if (poleKey === "this-appeals") poleKey = "self";
        var flank = String(raw.flank || "advocacy").trim().toLowerCase();
        var state = String(raw.state || "discussed").trim().toLowerCase();
        if (!/^R:[A-Za-z0-9_.:-]+#[A-Za-z0-9_-]+$/.test(reasonId)) return null;
        if (poleKey && !/^[A-Za-z0-9_.:-]+$/.test(poleKey)) return null;
        if (REASON_FLANKS.indexOf(flank) < 0) return null;
        if (["discussed", "prompted"].indexOf(state) < 0) return null;
        return { reasonId: reasonId, poleKey: poleKey || null, flank: flank, state: state };
    }
    function normalizeReasonHighlights(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var topicId = String(raw.topicId || raw.topic_id || "").trim();
        var mode = String(raw.mode || "replace").trim().toLowerCase();
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        if (["add", "replace", "clear"].indexOf(mode) < 0) return null;
        var list = Array.isArray(raw.reasons) ? raw.reasons : [];
        if (list.length > 24) return null;
        var seen = {}, reasons = [];
        for (var i = 0; i < list.length; i++) {
            var ref = normalizeReasonRef(list[i]);
            if (!ref) return null;
            var key = reasonHighlightKey(ref);
            if (seen[key]) continue;
            seen[key] = true; reasons.push(ref);
        }
        if (mode !== "clear" && !reasons.length) return null;
        var seq = Number(raw.seq);
        function refs(list) {
            var out = [], seen2 = {};
            (Array.isArray(list) ? list : []).forEach(function (item) {
                var ref = normalizeReasonRef(item);
                if (!ref) return;
                var k = reasonHighlightKey(ref);
                if (seen2[k]) return;
                seen2[k] = true;
                ref.addressedOrder = Number(item.addressedOrder) || 0;
                out.push(ref);
            });
            return out;
        }
        return {
            topicId: topicId, mode: mode, reasons: reasons,
            currentReasons: refs(raw.currentReasons),
            historyReasons: refs(raw.historyReasons),
            seq: Number.isFinite(seq) && seq > 0 ? Math.floor(seq) : null,
            source: String(raw.source || "facilitator").slice(0, 40),
            at: raw.at || null
        };
    }
    function topicReasonGroups(topicId) {
        var info = null;
        try {
            if (typeof window !== "undefined" && window.SX &&
                typeof window.SX.sxCanonicalTopicInfo === "function") {
                info = window.SX.sxCanonicalTopicInfo(topicId);
            }
        } catch (e) { info = null; }
        var topic = info && info.topic ? info.topic : null;
        var foreign = foreignTopicRecord(topicId);
        if (foreign) topic = foreign.topic;
        var research = topic && topic.research ? topic.research : {};
        var poleLabels = {}, poleColors = {};
        var POLE_PALETTE = ["#e06c5a", "#5a8fe0", "#57b47e", "#c9a227",
            "#9a6ee0", "#e08bb8", "#4fb3b3", "#d97b2f"];
        ((topic && topic.poles) || (info && info.poles) || []).forEach(function (pole, i) {
            if (pole && pole.key) {
                poleLabels[pole.key] = pole.label || pole.key;
                poleColors[pole.key] = pole.color ||
                    POLE_PALETTE[i % POLE_PALETTE.length];
            }
        });
        /* One group per distinct pole (Jason 2026-12-19): a
           single-pole topic's reasons may be filed under both
           "self" and its named pole — merge into ONE "This
           Appeals" group, reasons deduped by id, never three
           copies of the same pole. */
        var topicPoles = (topic && topic.poles) || (info && info.poles) || [];
        var singlePole = topicPoles.length === 1 ||
            (info && info.single) || (topic && topic.type === "single");
        var groups = [], byPole = {};
        Object.keys(research).forEach(function (poleKey) {
            var entry = research[poleKey] || {};
            var list = Array.isArray(entry.reasonList) ? entry.reasonList : [];
            var reasons = list.filter(function (r) {
                return r && r.id && r.text;
            }).map(function (r) {
                return { reasonId: String(r.id), poleKey: poleKey, text: String(r.text) };
            });
            if (!reasons.length) return;
            var groupKey = singlePole ? "__single__" : poleKey;
            var group = byPole[groupKey];
            if (!group) {
                /* Canonical single-pole key (live rejection
                   2026-12-20, Music & ambience): the app widget
                   config collapses a type-single topic's keys to
                   ["give"], so taking topicPoles[0].key made the
                   group expect pole_key=give and validateReason-
                   Highlights rejected the correct self/this-
                   appeals calls (reason_sync=rejected while focus
                   and speech approved). A named monopole pole
                   keeps its key; self/give/receive canonicalize
                   to the research key, else "self". Aliases ride
                   on the group so a legacy caller naming give/
                   receive is canonicalized, never rejected for a
                   naming mismatch on a correct reason. */
                var declaredKey = singlePole && topicPoles.length === 1
                    ? topicPoles[0].key : null;
                var canonicalKey = !singlePole ? poleKey
                    : declaredKey && ["give", "receive"].indexOf(declaredKey) < 0
                        ? declaredKey
                        : ["give", "receive"].indexOf(poleKey) < 0 ? poleKey : "self";
                group = byPole[groupKey] = {
                    poleKey: canonicalKey,
                    poleLabel: singlePole ? "This Appeals"
                        : (poleLabels[poleKey] || poleKey),
                    poleColor: poleColors[poleKey] ||
                        POLE_PALETTE[groups.length % POLE_PALETTE.length],
                    single: !!singlePole,
                    poleAliases: singlePole
                        ? ["self", "this-appeals", "give", "receive",
                           declaredKey, poleKey].filter(Boolean)
                        : [poleKey],
                    reasons: [], _seen: {}
                };
                groups.push(group);
            }
            reasons.forEach(function (r) {
                if (group._seen[r.reasonId]) return;
                group._seen[r.reasonId] = true;
                r.poleKey = group.poleKey;
                group.reasons.push(r);
            });
        });
        groups.forEach(function (g) { delete g._seen; });
        return groups;
    }
    function validateReasonHighlights(raw) {
        var msg = normalizeReasonHighlights(raw);
        if (!msg) return null;
        var groups = topicReasonGroups(msg.topicId);
        if (!groups.length) return null;
        var byId = {};
        groups.forEach(function (g) {
            g.reasons.forEach(function (r) {
                byId[r.reasonId] = { reason: r, group: g };
            });
        });
        var all = msg.reasons.concat(msg.currentReasons || [], msg.historyReasons || []);
        for (var i = 0; i < all.length; i++) {
            var ref = all[i], hit = byId[ref.reasonId];
            if (!hit) return null;
            var found = hit.reason, group = hit.group;
            if (ref.poleKey && ref.poleKey !== found.poleKey &&
                (group.poleAliases || []).indexOf(ref.poleKey) < 0) return null;
            ref.poleKey = found.poleKey;
            /* Single-pole flank vocabulary is advocacy/
               receptivity, never give/receive: a legacy caller
               (the old widget tip) naming give/receive flank on
               a single topic is canonicalized so phone-side
               apply matches the advocacy/receptivity tip,
               instead of landing where nothing reads it. Give/
               receive topics are untouched. */
            if (group.single && ref.flank === "give") ref.flank = "advocacy";
            if (group.single && ref.flank === "receive") ref.flank = "receptivity";
        }
        ["reasons", "currentReasons", "historyReasons"].forEach(function (k) {
            var seenKeys = {};
            msg[k] = (msg[k] || []).filter(function (ref) {
                var key = reasonHighlightKey(ref);
                if (seenKeys[key]) return false;
                seenKeys[key] = true;
                return true;
            });
        });
        return msg;
    }
    function extractRoomReasons(reply) {
        var src = String(reply || "");
        var starts = src.split(REASONS_OPEN).length - 1;
        var ends = src.split(REASONS_CLOSE).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, highlights: null, text: src };
        if (starts !== 1 || ends !== 1) {
            return { delimited: true, invalid: true, highlights: null, text: src,
                error: "Steward sent more than one room-reasons marker; none was applied." };
        }
        var a = src.indexOf(REASONS_OPEN), b = src.indexOf(REASONS_CLOSE);
        if (a < 0 || b <= a) {
            return { delimited: true, invalid: true, highlights: null, text: src,
                error: "Steward room-reasons marker was malformed; none was applied." };
        }
        var body = src.slice(a + REASONS_OPEN.length, b).trim();
        var text = (src.slice(0, a) + src.slice(b + REASONS_CLOSE.length))
            .replace(/\n{3,}/g, "\n\n").trim();
        var topicId = "", mode = "replace", reasons = [], bad = false;
        body.split(/\n/).map(function (line) { return line.trim(); })
            .filter(Boolean).forEach(function (line) {
                var fields = {};
                line.split("|").forEach(function (part) {
                    var i = part.indexOf("=");
                    if (i > 0) fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
                    else if (part.trim()) bad = true;
                });
                if (fields.reason || fields.reason_id || fields.id) {
                    reasons.push({
                        reasonId: fields.reason || fields.reason_id || fields.id,
                        poleKey: fields.pole || fields.pole_key || fields.poleKey,
                        flank: fields.flank || "advocacy",
                        state: fields.state || "discussed"
                    });
                } else if (fields.topic || fields.topic_id || fields.topicId || fields.mode) {
                    topicId = fields.topic || fields.topic_id || fields.topicId || topicId;
                    mode = fields.mode || mode;
                } else bad = true;
            });
        var highlights = bad ? null : normalizeReasonHighlights({
            topicId: topicId, mode: mode, reasons: reasons, source: "steward-marker"
        });
        if (!highlights) {
            return { delimited: true, invalid: true, highlights: null, text: text,
                error: "Steward room-reasons marker was malformed; none was applied." };
        }
        return { delimited: true, invalid: false, highlights: highlights, text: text };
    }

    function normalizeBreadcrumb(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var topicId = String(raw.topicId || raw.topic_id || "").trim();
        var classification = String(raw.classification || "").trim().toLowerCase();
        var wording = String(raw.wording || raw.text || "").replace(/\s+/g, " ").trim();
        var participant = String(raw.participant || "").replace(/\s+/g, " ").trim().slice(0, 60);
        var poleKey = String(raw.poleKey || raw.pole_key || raw.pole || "").trim();
        if (poleKey === "this-appeals") poleKey = "self";
        var flank = String(raw.flank || "").trim().toLowerCase();
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        if (BREADCRUMB_CLASSES.indexOf(classification) < 0) return null;
        if (!wording || wording.length > 180) return null;
        if (poleKey && !/^[A-Za-z0-9_.:-]+$/.test(poleKey)) return null;
        if (flank && REASON_FLANKS.indexOf(flank) < 0) return null;
        return { topicId: topicId, classification: classification,
            wording: wording, participant: participant,
            poleKey: poleKey || null, flank: flank || null,
            confirmed: raw.confirmed !== false };
    }
    function extractRoomBreadcrumb(reply) {
        var src = String(reply || "");
        var starts = src.split(BREADCRUMB_OPEN).length - 1;
        var ends = src.split(BREADCRUMB_CLOSE).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, breadcrumb: null, text: src };
        if (starts !== 1 || ends !== 1) {
            return { delimited: true, invalid: true, breadcrumb: null, text: src,
                error: "Steward sent more than one room-breadcrumb marker; none was applied." };
        }
        var a = src.indexOf(BREADCRUMB_OPEN), b = src.indexOf(BREADCRUMB_CLOSE);
        if (a < 0 || b <= a) {
            return { delimited: true, invalid: true, breadcrumb: null, text: src,
                error: "Steward room-breadcrumb marker was malformed; none was applied." };
        }
        var body = src.slice(a + BREADCRUMB_OPEN.length, b).trim();
        var text = (src.slice(0, a) + src.slice(b + BREADCRUMB_CLOSE.length))
            .replace(/\n{3,}/g, "\n\n").trim();
        var fields = {};
        body.split("|").forEach(function (part) {
            var i = part.indexOf("=");
            if (i > 0) fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
        });
        var crumb = normalizeBreadcrumb({
            topicId: fields.topic || fields.topic_id,
            classification: fields.classification || fields.class,
            wording: fields.wording || fields.text,
            participant: fields.participant,
            poleKey: fields.pole || fields.pole_key,
            flank: fields.flank
        });
        if (!crumb) {
            return { delimited: true, invalid: true, breadcrumb: null, text: text,
                error: "Steward room-breadcrumb marker was malformed; none was applied." };
        }
        return { delimited: true, invalid: false, breadcrumb: crumb, text: text };
    }
    /* Breadcrumb capture extends existing notes (2026-12-16): a
       private note in host custody (host profile when that device rates; host-device queue when console-only), structured prefix carrying
       classification/provenance. Participant-owned wording, host
       custody; never shared, never canonical map content. */
    function breadcrumbNoteText(crumb) {
        var bits = ["[breadcrumb:" + crumb.classification + "]", crumb.wording];
        var prov = [];
        if (crumb.participant) prov.push("confirmed by " + crumb.participant);
        if (crumb.poleKey) prov.push("pole " + crumb.poleKey);
        if (crumb.flank) prov.push(crumb.flank);
        prov.push("live encounter " + new Date().toISOString().slice(0, 10));
        return (bits.join(" ") + " (" + prov.join(", ") + ")").slice(0, 255);
    }
    function recordBreadcrumbAsHost(raw) {
        var s = ui.session;
        var crumb = normalizeBreadcrumb(raw);
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !crumb) return { ok: false, error: "invalid-breadcrumb" };
        if (!topicReasonGroups(crumb.topicId).length &&
            !topicCatalog().some(function (t) { return t.id === crumb.topicId; })) {
            return { ok: false, error: "unknown-topic" };
        }
        var note = breadcrumbNoteText(crumb);
        if (isConsoleOnly(s)) {
            s.breadcrumbs = s.breadcrumbs || [];
            s.breadcrumbs.push(Object.assign({}, crumb, { note: note, at: new Date().toISOString() }));
            status("Breadcrumb queued on this host device — no profile is claimed by this console.");
            return { ok: true, breadcrumb: crumb, note: note, queued: true };
        }
        var identity = ensureOwnRecordingProfile(s.name);
        if (!identity.pid) return { ok: false, error: "not-recording" };
        var ok = false;
        try {
            ok = !!(window.SX && window.SX.State &&
                typeof window.SX.State.appendNote === "function" &&
                window.SX.State.appendNote(identity.pid, crumb.topicId, note, false));
        } catch (e) { ok = false; }
        if (!ok) return { ok: false, error: "note-not-stored" };
        s.breadcrumbs = s.breadcrumbs || [];
        s.breadcrumbs.push(Object.assign({}, crumb, { note: note, at: new Date().toISOString() }));
        status("Breadcrumb saved as a private note: " + crumb.classification +
            " on " + topicLabel(crumb.topicId) + ".");
        return { ok: true, breadcrumb: crumb, note: note };
    }

    /* Notes + meta-feedback (Steward meta-feedback Phase B, Jason
       ruling 2026-12-17): topic notes store through the existing
       per-profile notes infrastructure, host-private by default;
       session notes and meta-feedback queue on the host device
       for the host-filed development export in the receipt.
       Nothing auto-sends off this device, nothing auto-promotes
       to canonical map content, provenance is explicit, and a
       stable client_id makes retries idempotent. */
    function normalizeRoomNote(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var text = String(raw.text || "").replace(/\s+/g, " ").trim().slice(0, 200);
        if (!text) return null;
        var provenance = raw.provenance === "facilitator-observation"
            ? "facilitator-observation" : "participant-confirmed";
        return {
            clientId: String(raw.client_id || raw.clientId || "").slice(0, 80),
            topicId: raw.topic_id || raw.topicId
                ? String(raw.topic_id || raw.topicId).slice(0, 64) : null,
            text: text,
            participant: String(raw.participant || "").replace(/\s+/g, " ").trim().slice(0, 60),
            provenance: provenance,
            shared: raw.shared === true
        };
    }
    function recordNoteAsHost(raw) {
        var s = ui.session;
        var note = normalizeRoomNote(raw);
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !note) return { ok: false, error: "invalid-note" };
        s.sessionNotes = s.sessionNotes || [];
        if (note.clientId && s.sessionNotes.some(function (n) {
            return n.clientId === note.clientId;
        })) return { ok: true, deduped: true, note: note };
        if (note.topicId) {
            if (!topicCatalog().some(function (t) { return t.id === note.topicId; }) &&
                !topicReasonGroups(note.topicId).length) {
                return { ok: false, error: "unknown-topic" };
            }
            if (isConsoleOnly(s)) {
                s.sessionNotes.push(Object.assign({}, note, { at: new Date().toISOString() }));
                status("Note queued on this host device — no profile is claimed by this console.");
                return { ok: true, note: note, queued: true };
            }
            var identity = ensureOwnRecordingProfile(s.name);
            if (!identity.pid) return { ok: false, error: "not-recording" };
            var prov = note.provenance === "facilitator-observation"
                ? "Sage observation" : "participant-confirmed" +
                    (note.participant ? " by " + note.participant : "");
            var stored = ("[note] " + note.text + " (" + prov + ", live encounter " +
                new Date().toISOString().slice(0, 10) + ")").slice(0, 255);
            var ok = false;
            try {
                ok = !!(window.SX && window.SX.State &&
                    typeof window.SX.State.appendNote === "function" &&
                    window.SX.State.appendNote(identity.pid, note.topicId, stored, note.shared));
            } catch (e) { ok = false; }
            if (!ok) return { ok: false, error: "note-not-stored" };
            note.stored = stored;
        }
        s.sessionNotes.push(Object.assign({}, note, { at: new Date().toISOString() }));
        status(note.topicId
            ? "Note saved " + (note.shared ? "shared" : "host-private") +
                " on " + topicLabel(note.topicId) + "."
            : "Session note saved host-private.");
        return { ok: true, note: note };
    }
    var STRUCTURED_KINDS = ["commitment", "correction", "question", "fork"];
    function normalizeStructuredRecord(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var kind = String(raw.kind || "").toLowerCase();
        var text = String(raw.text || "").replace(/\s+/g, " ").trim().slice(0, 300);
        if (!text || STRUCTURED_KINDS.indexOf(kind) < 0) return null;
        return {
            clientId: String(raw.client_id || raw.clientId || "").slice(0, 80),
            kind: kind, text: text,
            topicId: raw.topic_id || raw.topicId ? String(raw.topic_id || raw.topicId).slice(0, 64) : null,
            choice: String(raw.choice || "").replace(/\s+/g, " ").trim().slice(0, 240),
            reason: String(raw.reason || "").replace(/\s+/g, " ").trim().slice(0, 240),
            status: ["open","done","parked","answered"].indexOf(raw.status) >= 0 ? raw.status : "open",
            due: raw.due && !isNaN(Date.parse(raw.due)) ? new Date(raw.due).toISOString() : null
        };
    }
    function recordStructuredAsHost(raw) {
        var s = ui.session;
        var rec = normalizeStructuredRecord(raw);
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !rec) return { ok: false, error: "invalid-structured" };
        s.structuredRecord = s.structuredRecord || [];
        if (rec.clientId && s.structuredRecord.some(function (r) { return r.clientId === rec.clientId; }))
            return { ok: true, deduped: true, record: rec };
        var entry = Object.assign({}, rec, { skin: focus.skin || roomSkin(s), at: new Date().toISOString() });
        s.structuredRecord.push(entry);
        // Private beats preserved: profile-side record when a
        // recording profile exists; console-only queues on host.
        if (!isConsoleOnly(s)) {
            var identity = ensureOwnRecordingProfile(s.name);
            if (identity.pid && window.SX && typeof window.SX.sxRecordStructured === "function") {
                window.SX.sxRecordStructured(identity.pid, {
                    kind: rec.kind, text: rec.text, topic: rec.topicId || "",
                    choice: rec.choice, reason: rec.reason, status: rec.status, due: rec.due,
                    skin: entry.skin || "", at: entry.at });
            }
        }
        status("Structured record saved (" + rec.kind + "), private to this profile.");
        return { ok: true, record: entry };
    }
    var META_CATEGORIES = ["capability", "sync", "usability", "facilitation",
        "pacing", "map-coverage", "cross-map", "research", "prompt"];
    function normalizeMetaFeedback(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var text = String(raw.text || "").replace(/\s+/g, " ").trim().slice(0, 500);
        var category = String(raw.category || "").toLowerCase();
        if (!text || META_CATEGORIES.indexOf(category) < 0) return null;
        return {
            clientId: String(raw.client_id || raw.clientId || "").slice(0, 80),
            category: category, text: text,
            topicId: raw.topic_id || raw.topicId
                ? String(raw.topic_id || raw.topicId).slice(0, 64) : null
        };
    }
    function recordMetaFeedbackAsHost(raw) {
        var s = ui.session;
        var meta = normalizeMetaFeedback(raw);
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !meta) return { ok: false, error: "invalid-meta-feedback" };
        s.metaFeedback = s.metaFeedback || [];
        if (meta.clientId && s.metaFeedback.some(function (m) {
            return m.clientId === meta.clientId;
        })) return { ok: true, deduped: true, meta: meta };
        var entry = Object.assign({}, meta, {
            skin: focus.skin || roomSkin(s), roomCode: s.code || null,
            at: new Date().toISOString()
        });
        s.metaFeedback.push(entry);
        // Host-device queue survives the room closing; the host
        // files the development export from the receipt. Nothing
        // is sent anywhere by recording it.
        try {
            var key = "sxStewardMetaQueue";
            var queue = JSON.parse(sxLocalStore().get(key) || "[]");
            if (!Array.isArray(queue)) queue = [];
            if (!entry.clientId || !queue.some(function (q) {
                return q && q.clientId === entry.clientId;
            })) {
                queue.push(entry);
                sxLocalStore().set(key, JSON.stringify(queue.slice(-200)));
            }
        } catch (e) { /* session copy + receipt still carry it */ }
        status("Meta-feedback queued on this device (" + meta.category +
            ") for the development export.");
        return { ok: true, meta: meta };
    }
    /* Ghost suggested ratings (Dance inference ruling, 2026-12-17):
       inference is allowed, committing unconfirmed inference is
       not. The Steward may propose a rating + inferred influential
       reasons grounded in a named participant's attributed
       testimony. The host phone routes it sealed pairwise to that
       participant only (Veiled/unnamed cannot be addressed and is
       rejected plainly); it draws as a dashed ghost beside their
       confirmed marker, private to them, excluded from sharing,
       comparisons, aggregates, and rating-state forwarding. Drag
       adjusts provisionally; only Confirm commits through the
       existing placement path on their own phone (influential
       reasons included unless excluded); Dismiss commits nothing.
       The facilitator learns counts only (ghost_sync). */
        return {
        FOCUS_OPEN: FOCUS_OPEN, FOCUS_CLOSE: FOCUS_CLOSE, REASONS_OPEN: REASONS_OPEN,
            REASONS_CLOSE: REASONS_CLOSE, BREADCRUMB_OPEN: BREADCRUMB_OPEN,
            BREADCRUMB_CLOSE: BREADCRUMB_CLOSE, BREADCRUMB_CLASSES: BREADCRUMB_CLASSES,
            extractRoomFocus: extractRoomFocus, REASON_FLANKS: REASON_FLANKS,
            reasonHighlightKey: reasonHighlightKey, normalizeReasonRef: normalizeReasonRef,
            normalizeReasonHighlights: normalizeReasonHighlights,
            topicReasonGroups: topicReasonGroups,
            validateReasonHighlights: validateReasonHighlights,
            extractRoomReasons: extractRoomReasons, normalizeBreadcrumb: normalizeBreadcrumb,
            extractRoomBreadcrumb: extractRoomBreadcrumb, breadcrumbNoteText: breadcrumbNoteText,
            recordBreadcrumbAsHost: recordBreadcrumbAsHost, normalizeRoomNote: normalizeRoomNote,
            recordNoteAsHost: recordNoteAsHost, META_CATEGORIES: META_CATEGORIES,
            normalizeMetaFeedback: normalizeMetaFeedback,
            recordMetaFeedbackAsHost: recordMetaFeedbackAsHost,
            normalizeStructuredRecord: normalizeStructuredRecord,
            recordStructuredAsHost: recordStructuredAsHost
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA_MARKERS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA_MARKERS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
