/* ================================================================
   10h6-changed-mind.js — group changed-mind capture, Slice F
   (Jason group fold-in, 2026-12-21; converge YoBiche privacy).

   A participant may say, in their own confirmed words, one of:
     "I moved because ..."        (kind: moved)
     "I learned ... because ..."  (kind: learned)
     "I'm unconvinced because ..." (kind: unconvinced)
   and name the reason or evidence that mattered to them.

   Privacy contract (fail-closed, same shape as the room's
   participant-confirmed notes and the conversation-history
   normalizer):
   - Participant-confirmed ONLY. An entry exists only when the
     participant confirmed it; facilitator observation, rating
     deltas, and any inferred state never create one. There is
     deliberately no auto-detection from rating movement.
   - No emotion inference. Emotion/sentiment/mood fields in an
     incoming record are dropped, never stored or re-exported;
     this module computes no affect label for anyone.
   - Private by default. Audience is private unless the
     participant chose host or group; Veiled forces private and
     excludes the entry from every aggregate and artifact group
     section. Withdrawal and audience downgrade are honored by
     every later aggregate/artifact built from the entries.
   - Group-facing output is aggregate BANDS, never exact counts
     and never names: below the respondent floor the only band
     is "too few to report".
   - A session artifact carries the viewer's OWN entries
     verbatim, group bands for group-audience entries, and
     carryover hooks derived only from the viewer's own entries.

   Deferred (named hooks, not wired here): room UI prompt at
   session close, server sync of entries, and feeding carryover
   hooks into conversation-history future questions. This module
   is pure and standalone: window-mediated in the sentinel pack,
   required directly under Node tests.
   ================================================================ */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));

    var KINDS = ["moved", "learned", "unconvinced"];
    var AUDIENCES = ["private", "host", "group"];
    var MATTERED_TYPES = ["reason", "evidence", "example", "question", "other"];
    // Distinct group-audience respondents required before any
    // band other than "too few to report" may be shown.
    var BAND_FLOOR = 3;
    var CAP = 200;

    function cleanText(value, max) {
        return String(value == null ? "" : value)
            .replace(/\s+/g, " ").trim().slice(0, max || 500);
    }
    /* cleanId: slug variant, shared verbatim from 10h0
       (Phase 1 slice D); see variant table there. */
    var cleanId = _sxHelpers.cleanIdSlug;

    /* Fail-closed normalization: only the ruled fields survive.
       Returns null unless the participant confirmed the entry
       themselves — provenance guesses never upgrade. */
    function normalizeChangedMindEntry(raw) {
        if (!raw || typeof raw !== "object") return null;
        // Confirmation is the participant's own assertion: the
        // live flag, or the stored provenance it was recorded
        // under. Any other provenance never upgrades.
        if (raw.confirmed !== true &&
                raw.provenance !== "participant-confirmed") return null;
        if (raw.provenance != null &&
                raw.provenance !== "participant-confirmed") return null;
        var kind = KINDS.indexOf(raw.kind) >= 0 ? raw.kind : null;
        var topicId = cleanId(raw.topicId || raw.topic_id);
        if (!kind || !topicId) return null;
        var because = cleanText(raw.because, 500);
        var matteredRaw = raw.mattered && typeof raw.mattered === "object"
            ? raw.mattered : {};
        var mattered = {
            type: MATTERED_TYPES.indexOf(matteredRaw.type) >= 0
                ? matteredRaw.type : "other",
            // The reason/evidence that mattered, by reference when
            // the participant picked one from the map, and/or in
            // their own words. Never a person: who persuaded whom
            // is not recorded.
            reasonId: cleanId(matteredRaw.reasonId || matteredRaw.reason_id) || null,
            text: cleanText(matteredRaw.text, 300)
        };
        if (!because && !mattered.reasonId && !mattered.text) return null;
        var veiled = raw.veiled === true;
        var audience = AUDIENCES.indexOf(raw.audience) >= 0
            ? raw.audience : "private";
        if (veiled) audience = "private";
        var at = Number.isNaN(Date.parse(raw.at))
            ? null : new Date(raw.at).toISOString();
        return {
            v: 1,
            clientId: cleanId(raw.clientId || raw.client_id) || null,
            sessionId: cleanId(raw.sessionId || raw.session_id) || null,
            // Opaque local seat key, for own-entry matching and
            // respondent counting only; never rendered group-side.
            participantKey: cleanId(raw.participantKey || raw.participant_key) || null,
            kind: kind,
            topicId: topicId,
            poleId: cleanId(raw.poleId || raw.pole_id) || null,
            because: because,
            mattered: mattered,
            audience: audience,
            veiled: veiled,
            withdrawn: raw.withdrawn === true,
            provenance: "participant-confirmed",
            at: at
        };
    }

    function normalizeChangedMindEntries(rawList) {
        var out = [], seen = Object.create(null);
        (Array.isArray(rawList) ? rawList : []).forEach(function (raw) {
            var entry = normalizeChangedMindEntry(raw);
            if (!entry) return;
            if (entry.clientId) {
                if (seen[entry.clientId]) return;
                seen[entry.clientId] = true;
            }
            out.push(entry);
        });
        return out.slice(-CAP);
    }

    /* Withdrawal / audience change: returns a new list; the
       changed entry stops counting everywhere from then on. */
    function withdrawChangedMindEntry(entries, clientId) {
        return normalizeChangedMindEntries(entries).map(function (entry) {
            if (clientId && entry.clientId === clientId) {
                entry = Object.assign({}, entry,
                    { withdrawn: true, audience: "private" });
            }
            return entry;
        });
    }
    function setChangedMindAudience(entries, clientId, audience) {
        if (AUDIENCES.indexOf(audience) < 0) audience = "private";
        return normalizeChangedMindEntries(entries).map(function (entry) {
            if (clientId && entry.clientId === clientId && !entry.veiled) {
                entry = Object.assign({}, entry, { audience: audience });
            }
            return entry;
        });
    }

    function bandFor(count, respondents) {
        if (respondents < BAND_FLOOR) return "too few to report";
        if (!count) return "none";
        var share = count / respondents;
        if (share < 0.25) return "a few";
        if (share < 0.5) return "some";
        if (share < 0.75) return "about half";
        return "most";
    }

    /* Aggregate bands per topic over group-audience, confirmed,
       non-withdrawn, non-Veiled entries. Exact counts and
       participant keys never leave this function. */
    function changedMindBands(entries) {
        var byTopic = Object.create(null);
        normalizeChangedMindEntries(entries).forEach(function (entry) {
            if (entry.withdrawn || entry.veiled ||
                    entry.audience !== "group") return;
            var bucket = byTopic[entry.topicId] ||
                (byTopic[entry.topicId] = {
                    respondents: Object.create(null),
                    kinds: { moved: Object.create(null),
                        learned: Object.create(null),
                        unconvinced: Object.create(null) }
                });
            // Anonymous entries still count as a respondent each;
            // keyed entries count once per participant per topic.
            var key = entry.participantKey ||
                ("anon:" + (entry.clientId || Math.random()));
            bucket.respondents[key] = true;
            bucket.kinds[entry.kind][key] = true;
        });
        return Object.keys(byTopic).sort().map(function (topicId) {
            var bucket = byTopic[topicId];
            var respondents = Object.keys(bucket.respondents).length;
            var bands = {};
            KINDS.forEach(function (kind) {
                bands[kind] = bandFor(
                    Object.keys(bucket.kinds[kind]).length, respondents);
            });
            return { topicId: topicId, bands: bands };
        });
    }

    /* Carryover hooks from the viewer's OWN entries only:
       unconvinced/learned entries suggest a revisit; a named
       reason suggests re-reading that reason next time. Shape is
       a descriptor for the deferred wiring (conversation-history
       future questions / next-session agenda), not a write. */
    function changedMindCarryover(entries, viewerKey) {
        if (!viewerKey) return [];
        var hooks = [];
        normalizeChangedMindEntries(entries).forEach(function (entry) {
            if (entry.withdrawn || entry.participantKey !== viewerKey) return;
            if (entry.kind === "unconvinced" || entry.kind === "learned") {
                hooks.push({
                    type: "revisit-topic",
                    topicId: entry.topicId,
                    prompt: entry.kind === "unconvinced"
                        ? "Still unconvinced? Revisit what would change it."
                        : "Revisit what you learned and whether it held."
                });
            }
            if (entry.mattered.reasonId) {
                hooks.push({
                    type: "reason-revisit",
                    topicId: entry.topicId,
                    reasonId: entry.mattered.reasonId,
                    prompt: "Re-read the reason that mattered to you."
                });
            }
        });
        return hooks;
    }

    /* Session artifact: own entries verbatim (any audience —
       they are the viewer's), group bands, own carryover hooks.
       Other participants appear only inside the bands. */
    function buildChangedMindArtifact(entries, options) {
        options = options || {};
        var viewerKey = cleanId(options.viewerKey) || null;
        var normalized = normalizeChangedMindEntries(entries);
        return {
            v: 1,
            kind: "changed-mind-session",
            sessionId: cleanId(options.sessionId) || null,
            own: viewerKey ? normalized.filter(function (entry) {
                return !entry.withdrawn &&
                    entry.participantKey === viewerKey;
            }) : [],
            groupBands: changedMindBands(normalized),
            carryover: changedMindCarryover(normalized, viewerKey)
        };
    }

    var KIND_LABEL = {
        moved: "I moved",
        learned: "I learned",
        unconvinced: "I'm unconvinced"
    };

    function changedMindArtifactText(artifact) {
        if (!artifact || artifact.kind !== "changed-mind-session") return "";
        var lines = ["<<<CHANGED_MIND_SESSION>>>"];
        (artifact.own || []).forEach(function (entry) {
            var line = "own: " + entry.topicId + " | " +
                KIND_LABEL[entry.kind];
            if (entry.because) line += " because " + entry.because;
            if (entry.mattered && entry.mattered.reasonId) {
                line += " | mattered: " + entry.mattered.type +
                    " " + entry.mattered.reasonId;
            } else if (entry.mattered && entry.mattered.text) {
                line += " | mattered: " + entry.mattered.type +
                    " " + entry.mattered.text;
            }
            lines.push(line);
        });
        (artifact.groupBands || []).forEach(function (row) {
            lines.push("group: " + row.topicId +
                " | moved " + row.bands.moved +
                " | learned " + row.bands.learned +
                " | unconvinced " + row.bands.unconvinced);
        });
        (artifact.carryover || []).forEach(function (hook) {
            lines.push("carryover: " + hook.type + " " + hook.topicId +
                (hook.reasonId ? " " + hook.reasonId : "") +
                " | " + hook.prompt);
        });
        lines.push("<<<END_CHANGED_MIND_SESSION>>>");
        return lines.join("\n");
    }

    var api = {
        KINDS: KINDS.slice(),
        AUDIENCES: AUDIENCES.slice(),
        BAND_FLOOR: BAND_FLOOR,
        normalizeChangedMindEntry: normalizeChangedMindEntry,
        normalizeChangedMindEntries: normalizeChangedMindEntries,
        withdrawChangedMindEntry: withdrawChangedMindEntry,
        setChangedMindAudience: setChangedMindAudience,
        changedMindBands: changedMindBands,
        changedMindCarryover: changedMindCarryover,
        buildChangedMindArtifact: buildChangedMindArtifact,
        changedMindArtifactText: changedMindArtifactText
    };
    if (typeof window !== "undefined") {
        window.__SX_CHANGED_MIND = api;
        window.SX = window.SX || {};
        window.SX.sxChangedMind = api;
    }
    if (typeof globalThis !== "undefined") globalThis.__SX_CHANGED_MIND = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
