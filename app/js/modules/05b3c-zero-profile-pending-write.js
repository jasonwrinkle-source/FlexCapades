    // ---- On Deck pending predictions (owner ruling 2026-12-09) ----
    // A paste-back prediction is machine-sourced, awaiting hand
    // confirm — the same kind of thing as a converter seed rating.
    // So the On Deck completion queue (03d4) carries it in two
    // sections: (a) inferred — topics with a pending prediction,
    // shown with their predicted values for one-tap confirm from
    // the Hot List; (b) mentioned — topics the talk covered that
    // have no rating and no prediction, to rate from scratch via
    // the normal control. The pending state is NOT the profile's
    // ratings — nothing is recorded until the person confirms — it
    // is a session map keyed by profile id, holding the talk's
    // scope (the prompt's topic list, the reliable record of what
    // was covered) and the parsed predictions. A hard-limit topic
    // is never queued (owner ruling 2026-10-21), so the On Deck
    // membership excludes it from both new sections. The scope
    // survives the predictions being resolved (confirmed or
    // skipped): a mentioned topic stays on deck until it is rated.
    var __sxMapTalkPending = {};
    var __sxMapTalkPendingNew = "__new__";
    function sxMapTalkPending(profileId) {
        if (!profileId) return null;
        var e = __sxMapTalkPending[profileId];
        return e || null;
    }
    // Store a paste-back's predictions for a profile: the scope is
    // the talk's topic list; the ratings and reasons are the valid
    // parsed blocks only. A paste with no valid block clears the
    // entry (the paste-back is gone). Returns the entry or null.
    function sxMapTalkPendingSet(profileId, topicIds, ratingsRes, reasonsRes, annotationsRes, mentionedRes, futureRes, storyRes) {
        if (!profileId) return null;
        var hasRatings = !!(ratingsRes && ratingsRes.delimited && !ratingsRes.invalid && ratingsRes.predictions && ratingsRes.predictions.length);
        var hasReasons = !!(reasonsRes && reasonsRes.delimited && !reasonsRes.invalid && reasonsRes.weights && reasonsRes.weights.length);
        var hasAnnotations = !!(annotationsRes && annotationsRes.delimited && !annotationsRes.invalid && annotationsRes.annotations && annotationsRes.annotations.length);
        var hasMentioned = !!(mentionedRes && mentionedRes.delimited && !mentionedRes.invalid && mentionedRes.mentioned && mentionedRes.mentioned.length);
        var hasFuture = !!(futureRes && futureRes.delimited && !futureRes.invalid && futureRes.questions && futureRes.questions.length);
        var hasStory = !!(storyRes && storyRes.delimited && !storyRes.invalid && storyRes.beats && storyRes.beats.length);
        if (!hasRatings && !hasReasons && !hasAnnotations && !hasMentioned && !hasFuture && !hasStory) { delete __sxMapTalkPending[profileId]; return null; }
        var entry = __sxMapTalkPending[profileId] || { scope: [], ratings: {}, reasons: {}, annotations: {}, mentioned: [], futureQuestions: [] };
        // scope is the prompt's topic list, kept as a record of the
        // talk's range only — it never implies a topic was
        // mentioned (2026-12-12). entry.mentioned, from the
        // explicit MENTIONED block, is the only mentioned source.
        entry.scope = (topicIds || []).filter(Boolean).slice();
        entry.mentioned = hasMentioned ? mentionedRes.mentioned.map(function (m) { return m.topicId; }) : [];
        entry.ratings = {};
        entry.reasons = {};
        entry.annotations = {};
        entry.futureQuestions = hasFuture ? futureRes.questions.map(function (q) { return { topicId: q.topicId, label: q.label, question: q.question }; }) : [];
        entry.storyBeats = hasStory ? storyRes.beats.slice() : [];
        if (hasRatings) ratingsRes.predictions.forEach(function (p) {
            entry.ratings[p.topicId] = { poles: p.poles, receptivity: p.receptivity || {}, appetites: p.appetites || {}, label: p.label, reason: p.reason, basis: p.basis || null };
        });
        if (hasReasons) reasonsRes.weights.forEach(function (w) {
            entry.reasons[w.reasonId] = { topicId: w.topicId, weight: w.weight, basis: w.basis, text: w.text, label: w.label };
        });
        if (hasAnnotations) annotationsRes.annotations.forEach(function (a) {
            entry.annotations[sxAnnotationScopeKey(a.topicId, a.scope, a.target)] = { topicId: a.topicId, label: a.label, scope: a.scope, target: a.target, basis: a.basis, text: a.text, stored: a.stored };
        });
        __sxMapTalkPending[profileId] = entry;
        return entry;
    }
    function sxMapTalkClearPendingRating(profileId, topicId) {
        var e = profileId && __sxMapTalkPending[profileId];
        if (e && e.ratings) delete e.ratings[topicId];
    }
    function sxMapTalkClearPendingReason(profileId, reasonId) {
        var e = profileId && __sxMapTalkPending[profileId];
        if (e && e.reasons) delete e.reasons[reasonId];
    }
    function sxMapTalkClearPendingAnnotation(profileId, scopeKey) {
        var e = profileId && __sxMapTalkPending[profileId];
        if (e && e.annotations) delete e.annotations[scopeKey];
    }
    // Move predictions parked under a placeholder key onto a real
    // profile id (when the Hot List door creates the profile a
    // receipt named, or the first confirm mints "You"). The scope
    // from the parked entry is the latest talk; predictions merge
    // with any already stored under the id, parked ones winning.
    function sxMapTalkPendingAdoptFrom(fromKey, profileId) {
        if (!profileId || !fromKey || profileId === fromKey) return;
        var parked = __sxMapTalkPending[fromKey];
        if (!parked) return;
        delete __sxMapTalkPending[fromKey];
        var entry = __sxMapTalkPending[profileId] || { scope: [], ratings: {}, reasons: {}, annotations: {}, mentioned: [], futureQuestions: [] };
        if (parked.scope && parked.scope.length) entry.scope = parked.scope.slice();
        if (parked.mentioned && parked.mentioned.length) entry.mentioned = parked.mentioned.slice();
        Object.keys(parked.ratings || {}).forEach(function (k) { entry.ratings[k] = parked.ratings[k]; });
        Object.keys(parked.reasons || {}).forEach(function (k) { entry.reasons[k] = parked.reasons[k]; });
        Object.keys(parked.annotations || {}).forEach(function (k) { entry.annotations[k] = parked.annotations[k]; });
        if (parked.futureQuestions && parked.futureQuestions.length) entry.futureQuestions = parked.futureQuestions.slice();
        __sxMapTalkPending[profileId] = entry;
    }
    function sxMapTalkPendingAdopt(profileId) {
        sxMapTalkPendingAdoptFrom(__sxMapTalkPendingNew, profileId);
    }
    // The profile id a paste-back's pending state is stored under:
    // the stored "You" id when there is one, else the "__new__"
    // placeholder until the first confirm mints "You".
    function sxMapTalkPendingKey() {
        var t = sxRatingSuggestionsTarget();
        return (t && t.profileId) ? t.profileId : __sxMapTalkPendingNew;
    }

    // Write one confirmed prediction to the standard rating store
    // (the same store the next prompt reads as inference material —
    // that is what makes the rounds deepen). Stance skins record
    // advocacy and receptivity as flank objects (each seeded from
    // what is already recorded — flat keys seed advocacy — so
    // nothing drops, with intensity the signed largest-|value|
    // pole, the shape the placard/Steward sliders write); activity
    // skins record give/receive poles directly, and a receptivity
    // prediction on an n-pole activity topic records the receive
    // placement beside the give placement. A receptivity-only
    // prediction leaves advocacy exactly as recorded; an
    // advocacy-only prediction leaves receptivity exactly as
    // recorded. Nothing here runs before the person confirms.
    function sxWritePredictedRating(profileId, topicId, poles, skinType, receptivity, appetites) {
        if (!profileId || !topicId || (!poles && !receptivity)) return false;
        poles = poles || {}; receptivity = receptivity || {}; appetites = appetites || {};
        // Appetite is the flank's stored intensity. On a
        // give/receive topic the advocacy appetite is the give
        // intensity and the receptivity appetite the receive
        // intensity (giveIntensity / receiveIntensity, where the
        // cross slider writes them); on flank topics each
        // appetite is its flank object's intensity.
        var advApp = (typeof appetites.advocacy === "number") ? appetites.advocacy
            : (typeof appetites.give === "number" ? appetites.give : null);
        var recApp = (typeof appetites.receptivity === "number") ? appetites.receptivity
            : (typeof appetites.receive === "number" ? appetites.receive : null);
        var hasPoles = Object.keys(poles).length > 0 || advApp !== null;
        var hasRec = Object.keys(receptivity).length > 0 || recApp !== null;
        if (!hasPoles && !hasRec) return false;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.setRating !== "function") return false;
            var existing = (typeof store.getRating === "function" && store.getRating(profileId, topicId)) || {};
            if (!existing || typeof existing !== "object") existing = {};
            function seedFlank(obj) {
                var out = {};
                if (obj && typeof obj === "object") Object.keys(obj).forEach(function (k) {
                    if (k !== "known" && typeof obj[k] === "number" && Number.isFinite(obj[k])) out[k] = obj[k];
                });
                return out;
            }
            function seedFlat(exclude) {
                var out = {};
                Object.keys(existing).forEach(function (k) {
                    if (exclude.indexOf(k) >= 0) return;
                    if (typeof existing[k] === "number" && Number.isFinite(existing[k])) out[k] = existing[k];
                });
                return out;
            }
            function finishFlank(flank, predicted, appetite) {
                // A line topic's scalar is the whole flank position:
                // named spectrum affinities are not a second authority
                // beside it. A stated appetite is the intensity;
                // otherwise preserve a recorded intensity, or seed
                // it exactly as the placard line commit does.
                if (typeof predicted.line === "number" && Number.isFinite(predicted.line)) {
                    var lineIntensity = (typeof appetite === "number" && Number.isFinite(appetite)) ? appetite
                        : (typeof flank.intensity === "number" && Number.isFinite(flank.intensity))
                        ? flank.intensity : Math.max(40, Math.abs(predicted.line));
                    return { line: predicted.line, intensity: lineIntensity };
                }
                Object.keys(predicted).forEach(function (k) { flank[k] = predicted[k]; });
                if (typeof appetite === "number" && Number.isFinite(appetite)) { flank.intensity = appetite; return flank; }
                var best = null, bestAbs = -1;
                Object.keys(flank).forEach(function (k) {
                    if (k === "intensity" || k === "line") return;
                    if (Math.abs(flank[k]) > bestAbs) { bestAbs = Math.abs(flank[k]); best = flank[k]; }
                });
                if (best !== null) flank.intensity = best;
                return flank;
            }
            var valObj = {};
            // Classic activity (Sex) stores give/receive; the other
            // activity maps (Quest, Dance) are dual-placement skins
            // whose flanks are advocacy/receptivity objects, exactly
            // as the placard writes them. Callers pass the skin id
            // when they have it; legacy "activity" means classic.
            var classic = (skinType === "activity" || skinType === "sexcapades");
            if (classic && !Object.keys(receptivity).length && typeof poles.give === "number") {
                // Exactly as before: give/receive poles directly,
                // appetites as the per-direction intensities.
                Object.keys(poles).forEach(function (k) { valObj[k] = poles[k]; });
                if (advApp !== null) valObj.giveIntensity = advApp;
                if (recApp !== null) valObj.receiveIntensity = recApp;
            } else if (classic && typeof poles.give === "number") {
                // N-pole activity topic: give placement (seeded from
                // the recorded give object or the flat mirror) and
                // receive placement, flat keys mirroring give.
                var give = finishFlank(Object.keys(seedFlank(existing.give)).length ? seedFlank(existing.give) : seedFlat(["give", "receive", "advocacy", "receptivity", "giveIntensity", "receiveIntensity", "intensity"]), poles, advApp);
                var receive = finishFlank(seedFlank(existing.receive), receptivity, recApp);
                if (Object.keys(give).length) {
                    valObj.give = give;
                    Object.keys(give).forEach(function (k) { valObj[k] = give[k]; });
                }
                valObj.receive = receive;
            } else {
                if (hasPoles) {
                    var advSeed = seedFlank(existing.advocacy);
                    if (!Object.keys(advSeed).length) advSeed = seedFlat(["advocacy", "receptivity", "give", "receive", "giveIntensity", "receiveIntensity", "intensity"]);
                    var adv = finishFlank(advSeed, poles, advApp);
                    valObj.advocacy = adv;
                    Object.keys(adv).forEach(function (k) { valObj[k] = adv[k]; });
                }
                if (hasRec && Object.keys(receptivity).length) valObj.receptivity = finishFlank(seedFlank(existing.receptivity), receptivity, recApp);
                // Give/receive topic on a dual-placement skin: the
                // appetites also land as giveIntensity /
                // receiveIntensity, the per-direction homes the
                // cross slider reads — the receptivity appetite
                // has no receptivity flank to ride on here.
                if (typeof poles.give === "number" || typeof poles.receive === "number") {
                    if (advApp !== null) valObj.giveIntensity = advApp;
                    if (recApp !== null) valObj.receiveIntensity = recApp;
                }
            }
            store.setRating(profileId, topicId, valObj);
            // Confirmed paste-back = explored (2026-12-13): record
            // per-person history only now, on confirm — never on
            // generation or parse. Poles discussed ride the entry.
            try { if (window.SX && typeof window.SX.sxRecordConversationHistory === "function") window.SX.sxRecordConversationHistory(profileId, { topic: topicId, poles: Object.keys(poles).concat(Object.keys(receptivity)), source: "paste-back" }); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1781", e); }
            // Hand-confirmed: no flank of this topic still carries a
            // seed/test source. A confirmed prediction must leave the
            // On Deck seed/unreviewed queue — the converter's sources
            // are keyed give/receive, the stance hand-rating path
            // uses advocacy, so clear all of them (clearing an absent
            // key is a no-op). Without this, a topic imported with a
            // seed rating would stay on deck after the person
            // confirmed a paste-back prediction for it.
            if (typeof sxSetFlankSource === "function") {
                try {
                    sxSetFlankSource(profileId, topicId, "give", "manual");
                    sxSetFlankSource(profileId, topicId, "receive", "manual");
                    sxSetFlankSource(profileId, topicId, "advocacy", "manual");
                    sxSetFlankSource(profileId, topicId, "receptivity", "manual");
                } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1796", e); }
            }
            return true;
        } catch (e) { return false; }
    }

    // Combine rule (owner ruling 2026-12-09): a pasted-back
    // prediction never overwrites a rating the person already
    // entered — it is shown beside it, and only an explicit confirm
    // of that specific change records it. These helpers are the
    // comparison, unit-testable without the DOM.
    // Recorded pole values for a topic, flat { pole: value }, or
    // null when the person has no rating there. Stance skins store
    // advocacy (intensity stripped — it is derived, not a pole);
    // activity skins store the poles directly.
    function sxMapTalkRecordedPoles(profileId, topicId) {
        if (!profileId || !topicId) return null;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.getRating !== "function") return null;
            var r = store.getRating(profileId, topicId);
            if (!r || typeof r !== "object") return null;
            var src = (r.advocacy && typeof r.advocacy === "object") ? r.advocacy : r;
            if (typeof src.line === "number" && Number.isFinite(src.line)) return { line: src.line };
            var out = {}, any = false;
            Object.keys(src).forEach(function (k) {
                if (k === "intensity" || k === "line" || k === "known") return;
                if (typeof src[k] === "number" && Number.isFinite(src[k])) { out[k] = src[k]; any = true; }
            });
            return any ? out : null;
        } catch (e) { return null; }
    }

    // Recorded receptivity pole values for a topic, flat
    // { pole: value }, or null when none recorded. Stance skins
    // store the receptivity flank object; n-pole activity topics
    // store the receive placement. Intensity is derived; a line
    // scalar is the whole receptivity position on a line topic.
    function sxMapTalkRecordedReceptivity(profileId, topicId) {
        if (!profileId || !topicId) return null;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.getRating !== "function") return null;
            var r = store.getRating(profileId, topicId);
            if (!r || typeof r !== "object") return null;
            var src = (r.receptivity && typeof r.receptivity === "object") ? r.receptivity
                : (r.receive && typeof r.receive === "object") ? r.receive : null;
            if (!src) return null;
            if (typeof src.line === "number" && Number.isFinite(src.line)) return { line: src.line };
            var out = {}, any = false;
            Object.keys(src).forEach(function (k) {
                if (k === "intensity" || k === "line" || k === "known") return;
                if (typeof src[k] === "number" && Number.isFinite(src[k])) { out[k] = src[k]; any = true; }
            });
            return any ? out : null;
        } catch (e) { return null; }
    }

    // Compare a prediction against what the person already has.
    // recorded: flat { pole: value } or null. predicted: flat
    // { pole: value }. Returns { agree, changes }. agree means
    // every predicted pole already holds that value. changes lists
    // the poles that would move, with from null when the person has
    // nothing recorded on that pole yet.
    // Recorded appetites for a topic, flat { advocacy, receptivity,
    // give, receive } with only the homes actually stored, or null.
    // Mirrors sxWritePredictedRating's homes: flank intensity,
    // giveIntensity / receiveIntensity, flat intensity.
    function sxMapTalkRecordedAppetites(profileId, topicId) {
        if (!profileId || !topicId) return null;
        try {
            var store = window.FlexcapadesStore;
            if (!store || typeof store.getRating !== "function") return null;
            var r = store.getRating(profileId, topicId);
            if (!r || typeof r !== "object") return null;
            var out = {}, any = false;
            function put(k, v) { if (typeof v === "number" && Number.isFinite(v)) { out[k] = v; any = true; } }
            if (r.advocacy && typeof r.advocacy === "object") put("advocacy", r.advocacy.intensity);
            if (r.receptivity && typeof r.receptivity === "object") put("receptivity", r.receptivity.intensity);
            if (r.give && typeof r.give === "object") put("give", r.give.intensity);
            if (r.receive && typeof r.receive === "object") put("receive", r.receive.intensity);
            put("give", r.giveIntensity); put("receive", r.receiveIntensity);
            if (!any) put("advocacy", r.intensity);
            return any ? out : null;
        } catch (e) { return null; }
    }

    function sxMapTalkRatingChanges(recorded, predicted) {
        var changes = [];
        Object.keys(predicted || {}).forEach(function (k) {
            var from = (recorded && typeof recorded[k] === "number") ? recorded[k] : null;
            if (from !== predicted[k]) changes.push({ pole: k, from: from, to: predicted[k] });
        });
        return { agree: changes.length === 0, changes: changes };
    }

    // A recorded reason weight, or null when the person has none on
    // that reason. The store is the Steward reason-weight store
    // (02j), read through its window function.
    function sxMapTalkRecordedReasonWeight(profileId, topicId, reasonId) {
        if (!profileId || !topicId || !reasonId) return null;
        try {
            var getFn = (typeof window !== "undefined") ? window.__sxGetReasonWeights : null;
            if (typeof getFn !== "function") return null;
            var m = getFn(profileId, topicId) || {};
            var entry = m[reasonId];
            return (entry && typeof entry.weight === "number") ? entry.weight : null;
        } catch (e) { return null; }
    }

    // Compare a predicted reason weight against the recorded one.
    // Returns { kind: "new" | "keep" | "change", from, to }.
    function sxMapTalkReasonChange(recordedWeight, predictedWeight) {
        if (recordedWeight === null || recordedWeight === undefined) return { kind: "new", from: null, to: predictedWeight };
        if (recordedWeight === predictedWeight) return { kind: "keep", from: recordedWeight, to: predictedWeight };
        return { kind: "change", from: recordedWeight, to: predictedWeight };
    }

    // Write one confirmed reason weight to the Steward reason-weight
    // store (the same store the next prompt reads as inference
    // material — that is what makes the rounds deepen on reasons).
    // The source tag is the Steward one: steward-stated or
    // steward-inferred.
    function sxWritePredictedReason(profileId, entry) {
        if (!profileId || !entry || !entry.topicId || !entry.reasonId) return false;
        try {
            var setFn = (typeof window !== "undefined") ? window.__sxSetReasonWeight : null;
            if (typeof setFn !== "function") return false;
            var ok = !!setFn(profileId, entry.topicId, entry.reasonId, entry.weight, "steward-" + (entry.basis === "stated" ? "stated" : "inferred"), entry.flank || null, { confirmed: true });
            if (ok) { try { if (window.SX && typeof window.SX.sxRecordConversationHistory === "function") window.SX.sxRecordConversationHistory(profileId, { topic: entry.topicId, reasons: [ entry.reasonId ], source: "paste-back" }); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1925", e); } }
            return ok;
        } catch (e) { return false; }
    }

    // Write one confirmed annotation to the profile notes store (the
    // same store the next prompt reads as inference material — that is
    // what makes the rounds deepen on annotations too). The stored
    // text carries the scope tag for pole/reason annotations, so the
    // scope survives in the plain-string notes. Appends — never
    // replaces — so notes already on the topic are preserved; an
    // exact duplicate is not duplicated. The Share choice applies to
    // THIS string only and travels with the write (privacy fix
    // 2026-12-11): private unless the person ticks Share at confirm
    // time, and ticking it never exposes the topic's other strings.
    // The note store caps new notes at 255 characters (owner ruling
    // 2026-12-11); the parser already enforces it, and this is the
    // second gate — an overlength write is refused, never truncated.
    function sxWritePendingAnnotation(profileId, topicId, storedText, shared) {
        if (!profileId || !topicId) return false;
        try {
            // Notes live on SX.State (SexcapadesEngine.State), not on
            // FlexcapadesStore (a small 16-method object without
            // getNotes/appendNote) — the Store path never worked, so a
            // confirmed annotation silently failed to record.
            var st = (window.SX && window.SX.State) || null;
            if (st && typeof st.appendNote === "function") return !!st.appendNote(profileId, topicId, storedText, shared === true);
            var store = window.FlexcapadesStore;
            if (!store || typeof store.appendNote !== "function") return false;
            return !!store.appendNote(profileId, topicId, storedText, shared === true);
        } catch (e) { return false; }
    }

    // Signed value for the comparison lines: +90, -80, 0.
    function sxMapTalkSigned(n) {
        return (n > 0 ? "+" : "") + String(n);
    }

    // The confirm list: one row per prediction. Each row shows the
    // topic, the predicted values, and the AI's reason; per-pole
    // number inputs let the person correct a prediction before
    // confirming; Confirm records it (one tap) and Skip drops it.
    // NOTHING is recorded until Confirm — a suggestion is never
    // silently written. Mirrors the Steward read-back pattern
    // (correct, drop, confirm, then apply).
    //
    // Combine rule (owner ruling 2026-12-09): when the person
    // already has a rating on the topic, the row shows it beside
    // the prediction — recorded and predicted, pole by pole — and
    // the Confirm button names the change ("Confirm change" when
    // the values differ, "Keep" when they agree). A paste-back
    // never overwrites a live rating on its own; only an explicit
    // confirm of that specific change records it.
    // "Go to Hot List" (owner ruling 2026-12-09): the dialog confirm
    // list is gone — On Deck (the Hot List queue) is the single
    // confirm surface. After a successful paste-back parse the dialog
    // shows this button instead; one tap makes sure the "You" profile
    // exists and is the active profile (so the queue has a home),
    // turns on the On Deck queue, and opens the Hot List. The tap
    // itself records nothing — the predictions stay pending until the
    // person confirms them on deck. The Hot List can resume its
    // previous render instead of re-rendering (or bounce the hash
    // first), so the On Deck queue is re-asserted after the view
    // settles. targetProfileId (optional): when the paste-back
    // belongs to a multi-person conversation, open the Hot List for
    // that participant directly — a real profile, already in the
    // store — instead of creating a "You" profile. The other
    // participants are reached by switching profile tabs; the same
    // paste-back's predictions wait under each profile's id.
    function sxGoToHotListOnDeck(targetProfileId, receiptPeople) {
        // Receipt-named new people (2026-12-13): this door is the
        // explicit act that creates their profiles — real tabs,
        // parked predictions adopted, joined to the selection —
        // before On Deck opens, so confirming there always has a
        // profile to record into. Creation failure leaves the
        // predictions parked under their placeholder keys.
        if (Array.isArray(receiptPeople)) {
            receiptPeople.forEach(function (person) {
                if (person && (person.isNew || person.isYou)) {
                    var wasTarget = targetProfileId && person.id === targetProfileId;
                    var created = sxCreateReceiptProfile(person);
                    if (wasTarget && created) targetProfileId = created;
                    // Auto-apply the parked receipt onto the profile
                    // just created (2026-12-14): creation was the
                    // only gate; uncertain lines stay pending.
                    var realId = created || (person.id && String(person.id).indexOf("__new__") !== 0 ? person.id : null);
                    if (realId) {
                        var pend = sxMapTalkPending(realId);
                        if (pend) {
                            var applied = sxAutoApplyReceipt(realId, {
                                ratings: Object.keys(pend.ratings || {}).map(function (tid) {
                                    var r = pend.ratings[tid];
                                    return { topicId: tid, label: r.label, poles: r.poles, receptivity: r.receptivity, appetites: r.appetites, reason: r.reason, basis: r.basis };
                                }),
                                weights: Object.keys(pend.reasons || {}).map(function (rid) {
                                    var w = pend.reasons[rid];
                                    return { topicId: w.topicId, label: w.label, reasonId: rid, text: w.text, weight: w.weight, basis: w.basis };
                                }),
                                annotations: Object.keys(pend.annotations || {}).map(function (k) { return pend.annotations[k]; }),
                                futureQuestions: pend.futureQuestions || [], storyBeats: pend.storyBeats || []
                            });
                            applied.waiting.forEach(function () {});
                            Object.keys(pend.ratings || {}).forEach(function (tid) {
                                if (!applied.waiting.some(function (w) { return w.topicId === tid; })) delete pend.ratings[tid];
                            });
                            pend.reasons = {};
                            pend.annotations = {};
                            pend.futureQuestions = []; pend.storyBeats = [];
                        }
                    }
                }
            });
        }
        var targetOk = false;
        try {
            if (targetProfileId) {
                var store0 = window.FlexcapadesStore;
                if (store0 && typeof store0.getProfile === "function" && store0.getProfile(targetProfileId)) targetOk = true;
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2044", e); }
        try {
            if (targetOk) {
                var storeT = window.FlexcapadesStore;
                if (storeT && typeof storeT.setActiveProfileId === "function") storeT.setActiveProfileId(targetProfileId);
            } else {
                var pid = sxEnsureRatingProfile();
                if (pid) {
                    var store = window.FlexcapadesStore;
                    if (store && typeof store.setActiveProfileId === "function") store.setActiveProfileId(pid);
                }
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2056", e); }
        // The paste-back may have come from a dialog that sits on top
        // of the Hot List (the cartography dialog is a modal) — close
        // it, or the Hot List opens behind it and its rows are never
        // reachable. And the Hot List may already be open for a
        // different profile (the cartography entry lives on the Hot
        // List, opened for the empty-profile preview): goList()
        // early-returns when the list dialog is open, so the outline
        // would keep rendering for that profile and never see the
        // pending predictions, which live under the "You" id. Closing
        // it first makes goList() take the hash path and re-open the
        // list for the active ("You") profile — the hash router opens
        // for Mt, which setActiveProfileId just set. Both closes are
        // no-ops when the dialog in question is not open (the
        // Setter/Scribe flows), so this changes nothing for them.
        try {
            var closeDlg = (window.SX && window.SX.sxDialog && typeof window.SX.sxDialog.closeById === "function")
                ? function (id) { window.SX.sxDialog.closeById(id); }
                : function (id) { var d = document.getElementById(id); if (d && d.open && typeof d.close === "function") d.close(); };
            closeDlg("cartographyDialog");
            closeDlg("sxUniversalPastebackDialog");
            closeDlg("outlineDialog");
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2078", e); }
        try {
            var cb = document.getElementById("outlineShowOnDeck");
            if (cb) cb.checked = true;
            if (window.SX) window.SX.sxOnDeck = true;
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2083", e); }
        try {
            if (window.SX && typeof window.SX.sxOpenList === "function") window.SX.sxOpenList();
            else {
                var item = document.querySelector('#viewNavMenu [data-view-target="list"]');
                if (item) item.click();
                else location.hash = "#app/list";
            }
        } catch (e) {
            try { location.hash = "#app/list"; } catch (e2) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2092", e2); }
        }
        SexcapadesRuntime.TimerManager.setTimeout(function () {
            try {
                var cb2 = document.getElementById("outlineShowOnDeck");
                if (cb2) { cb2.checked = true; cb2.dispatchEvent(new Event("change", { bubbles: true })); }
                if (window.SX) window.SX.sxOnDeck = true;
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2099", e); }
        }, 300);
    }


    // Auto-apply (owner ruling 2026-12-14): explicit, inferred
    // and set-by-hand receipt lines apply on paste-back — the
    // person just talked; manual rating and per-topic
    // confirmation are gone. Review-after replaces gate-before:
    // every applied batch lands in a movement log (before ->
    // after, basis, reason) with one-tap undo per topic or for
    // the whole batch, restoring the exact prior rating object /
    // reason weight / note absence. Only uncertain: lines stay
    // pending On Deck. The log is session state; the ratings,
    // reasons, notes and future questions it records are profile
    // data and persist/export with the profile.
    var __sxMovementLog = {};
    var __sxMovementSeq = 0;
    function sxMovementLog(profileId) {
        return (profileId && __sxMovementLog[profileId]) || [];
    }
    function sxClonePlain(v) {
        if (v === null || v === undefined) return null;
        try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; }
    }
    // Apply one person's parsed receipt bucket to a real loaded
    // profile. bucket: { ratings, weights, annotations,
    // futureQuestions }. Returns { applied, waiting, batch } —
    // waiting holds the uncertain lines left pending.
    function sxAutoApplyReceipt(profileId, bucket) {
        var out = { applied: 0, waiting: [], batch: null };
        if (!profileId || !bucket) return out;
        var store = null;
        try { store = window.FlexcapadesStore; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2132", e); }
        if (!store || typeof store.getProfile !== "function" || !store.getProfile(profileId)) return out;
        var skinType = "stance";
        try { var sk = sxMapTalkSkin(); if (sk && (sk.id || sk.type)) skinType = sk.id || sk.type; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2135", e); }
        var items = [];
        (bucket.ratings || []).forEach(function (pred) {
            var basis = pred.basis || "inferred";
            if (basis === "uncertain") { out.waiting.push(pred); return; }
            var beforeRaw = sxClonePlain(store.getRating(profileId, pred.topicId));
            var before = {
                poles: sxMapTalkRecordedPoles(profileId, pred.topicId),
                receptivity: sxMapTalkRecordedReceptivity(profileId, pred.topicId),
                appetites: sxMapTalkRecordedAppetites(profileId, pred.topicId)
            };
            if (!sxWritePredictedRating(profileId, pred.topicId, pred.poles || {}, skinType, pred.receptivity || {}, pred.appetites || {})) { out.waiting.push(pred); return; }
            items.push({
                kind: "rating", topicId: pred.topicId, label: pred.label || pred.topicId,
                basis: basis, reason: pred.reason || "", before: before, beforeRaw: beforeRaw,
                after: { poles: pred.poles || {}, receptivity: pred.receptivity || {}, appetites: pred.appetites || {} },
                undone: false
            });
            out.applied += 1;
        });
        (bucket.weights || []).forEach(function (w) {
            var beforeW = sxMapTalkRecordedReasonWeight(profileId, w.topicId, w.reasonId);
            if (!sxWritePredictedReason(profileId, { topicId: w.topicId, reasonId: w.reasonId, weight: w.weight, basis: w.basis })) return;
            items.push({
                kind: "reason", topicId: w.topicId, label: w.label || w.topicId, reasonId: w.reasonId,
                text: w.text || w.reasonId, basis: w.basis || "inferred",
                before: beforeW, after: w.weight, undone: false
            });
            out.applied += 1;
        });
        (bucket.annotations || []).forEach(function (a) {
            var existing = [];
            try {
                var st = (window.SX && window.SX.State) || null;
                var all = st && typeof st.getNotes === "function" ? st.getNotes(profileId) || {} : {};
                if (Array.isArray(all[a.topicId])) existing = all[a.topicId].slice();
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2171", e); }
            var wasThere = existing.indexOf(a.stored) >= 0;
            if (!sxWritePendingAnnotation(profileId, a.topicId, a.stored, false)) return;
            items.push({
                kind: "annotation", topicId: a.topicId, label: a.label || a.topicId,
                basis: a.basis || "inferred", text: a.text || "", stored: a.stored,
                wasThere: wasThere, undone: false
            });
            out.applied += 1;
        });
        (bucket.futureQuestions || []).forEach(function (q) {
            var recorded = false;
            try {
                if (window.SX && typeof window.SX.sxRecordFutureQuestion === "function") {
                    recorded = !!window.SX.sxRecordFutureQuestion(profileId, { topic: q.topicId, question: q.question, source: "paste-back" });
                }
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2187", e); }
            if (!recorded) return;
            items.push({
                kind: "future-question", topicId: q.topicId, label: q.label || q.topicId,
                basis: "inferred", text: q.question, undone: false
            });
            out.applied += 1;
        });
        (bucket.storyBeats || []).forEach(function (b) {
            var recorded = false;
            try {
                if (window.SX && typeof window.SX.sxRecordStoryBeat === "function") {
                    recorded = !!window.SX.sxRecordStoryBeat(profileId, { topic: b.topicId, beat: b.beat, fork: b.fork, choice: b.choice, reasons: b.reasons, correction: b.correction, purpose: b.purpose, snapshotId: profileId });
                }
            } catch (e) { if (window.SX && window.SX.sxErrLog) window.SX.sxErrLog("05b3c:storyBeat", e); }
            if (!recorded) return;
            items.push({ kind: "story-beat", topicId: b.topicId, label: b.label || b.topicId, basis: "inferred", text: b.beat, undone: false });
            out.applied += 1;
        });
        if (items.length) {
            __sxMovementSeq += 1;
            var batch = { id: "batch-" + __sxMovementSeq, at: new Date().toISOString(), profileId: profileId, items: items };
            (__sxMovementLog[profileId] || (__sxMovementLog[profileId] = [])).unshift(batch);
            if (__sxMovementLog[profileId].length > 20) __sxMovementLog[profileId] = __sxMovementLog[profileId].slice(0, 20);
            out.batch = batch;
        }
        return out;
    }
    // Undo one movement-log item: restore the exact prior state.
    function sxUndoMovementItem(profileId, batchId, itemIndex) {
        var batches = __sxMovementLog[profileId] || [];
        var batch = null;
        batches.forEach(function (b) { if (b.id === batchId) batch = b; });
        if (!batch) return false;
        var item = batch.items[itemIndex];
        if (!item || item.undone) return false;
        var store = null;
        try { store = window.FlexcapadesStore; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2213", e); }
        try {
            if (item.kind === "rating") {
                if (!store || typeof store.getProfile !== "function") return false;
                var ratings = store.getProfile(profileId);
                if (!ratings) return false;
                if (item.beforeRaw === null) delete ratings[item.topicId];
                else ratings[item.topicId] = sxClonePlain(item.beforeRaw);
                if (typeof store.markDirty === "function") store.markDirty(profileId);
            } else if (item.kind === "reason") {
                if (item.before === null || item.before === undefined) {
                    if (typeof window.__sxClearReasonWeight !== "function") return false;
                    window.__sxClearReasonWeight(profileId, item.topicId, item.reasonId);
                } else {
                    if (typeof window.__sxSetReasonWeight !== "function") return false;
                    window.__sxSetReasonWeight(profileId, item.topicId, item.reasonId, item.before, "steward-inferred", null, { confirmed: true });
                }
            } else if (item.kind === "annotation") {
                if (!item.wasThere) {
                    var st = (window.SX && window.SX.State) || null;
                    var notes = st && st.raw && st.raw.notes ? st.raw.notes[profileId] : null;
                    if (notes && Array.isArray(notes[item.topicId])) {
                        notes[item.topicId] = notes[item.topicId].filter(function (n) { return n !== item.stored; });
                    }
                    if (store && typeof store.markDirty === "function") store.markDirty(profileId);
                }
            } else if (item.kind === "future-question") {
                if (window.SX && typeof window.SX.sxClearFutureQuestion === "function") {
                    window.SX.sxClearFutureQuestion(profileId, item.topicId, item.text);
                }
            } else return false;
        } catch (e) { return false; }
        item.undone = true;
        return true;
    }
    function sxUndoMovementBatch(profileId, batchId) {
        var batches = __sxMovementLog[profileId] || [];
        var batch = null;
        batches.forEach(function (b) { if (b.id === batchId) batch = b; });
        if (!batch) return 0;
        var n = 0;
        for (var i = batch.items.length - 1; i >= 0; i--) {
            if (sxUndoMovementItem(profileId, batchId, i)) n += 1;
        }
        return n;
    }

    // Parse a paste-back, auto-apply what it establishes, and show the "Go to Hot List" button when
    // it yields anything to confirm. Shared by the Setter and Scribe
    // paste fields. topicIds: the talk's topics (the map-talk
    // context). Both blocks are parsed independently and fail-closed
    // per block: a bad ratings block never voids a good reasons
    // block, or the reverse. Returns { ratings, reasons, profiles }.
    // A valid block stores its predictions in the On Deck pending
    // state and shows the button; an invalid block shows the error
    // and records nothing; no valid block shows no button. There is
    // no confirm list in the dialog — confirming happens on deck.
    // opts.participants (optional): [{ id, name }] for a personal
    // conversation's cast. Each person's predictions file under
    // their own profile id in the pending store — one paste-back
    // covers everyone; switching profile tabs shows that person's
    // pending predictions. Names the receipt carries beyond the
    // cast resolve the same way (loaded profile, new profile at
    // the door, or a warned-off archetype voice); a receipt naming
    // no one files under the "You" key, as before.
    // Local, opt-in readback of parsed receipt lines, never a new rating source.
    function sxReceiptReadback(row, topic) {
        const lead = row.basis === "explicit" ? "You said" :
            row.basis === "set-by-hand" ? "You marked" :
            row.basis === "uncertain" ? "This is a guess to check" : "My reading";
        const voice = [];
        const name = key => {
            const pole = (topic?.poles || []).find(p => p.key === key);
            return pole?.label || key.replace(/[-_]/g, " ");
        };
        for (const [key,value] of Object.entries(row.poles || {})) {
            if (key === "line") {
                const ends = topic?.poles || [];
                const end = ends[value < 0 ? 0 : ends.length-1]?.label;
                voice.push(value === 0 ? "at the midpoint" : end && ends.length === 2 ?
                    "leaning toward “" + end + "”" : "spectrum position " + value);
            } else if (key === "give" || key === "receive") {
                voice.push((value > 0 ? "drawn to " : value < 0 ? "disinclined toward " : "neutral about ") +
                    (key === "give" ? "giving" : "receiving"));
            } else {
                voice.push((value > 0 ? "in favor of " : value < 0 ? "against " : "neutral on ") + "“" + name(key) + "”");
            }
        }
        for (const [key,value] of Object.entries(row.receptivity || {})) {
            voice.push((value > 0 ? "open to hearing more" : value < 0 ? "reluctant to hear more" : "midpoint on openness") +
                (key === "line" ? " about this question" : " about “" + name(key) + "”"));
        }
        for (const [key,value] of Object.entries(row.appetites || {}))
            voice.push("appetite for " + name(key) + " rated " + value);
        const basis = String(row.reason || "").replace(/^(explicit|inferred|uncertain)\s*:\s*/i,"").trim();
        return (row.label || row.topicId) + " — " + lead + ": " + voice.join(", ") + "." +
            (basis ? " The receipt gives this reason: " + basis : " No reason was supplied.");
    }
    function sxAddReceiptReadback(container, rows) {
        if (!rows.length || typeof document === "undefined") return;
        // Never combine different people's summaries or publish to a room.
        const groups = new Map();
        for (const row of rows) {
            const who = row.profileName || "";
            if (!groups.has(who)) groups.set(who, []);
            groups.get(who).push(row);
        }
        const catalog = new Map((window.SX.SX_SKIN_TOPICS || []).map(t => [t.id,t]));
        for (const [who, items] of groups) {
            const panel = document.createElement("details");
            const title = document.createElement("summary");
            title.textContent = "Positions and reasons" + (who ? " · " + who : "");
            panel.appendChild(title);
            for (const row of items) {
                const line = document.createElement("p");
                line.textContent = sxReceiptReadback(row,catalog.get(row.topicId));
                panel.appendChild(line);
            }
            const note = document.createElement("p");
            note.textContent = "What fits? What would you change? Missing views stay open. Check pending items in the Hot List or undo applied changes in the movement log.";
            panel.appendChild(note);
            container.appendChild(panel);
        }
    }
    function sxHandleRatingPaste(rawText, topicIds, container, statusEl, opts) {
        var basePeople = (opts && Array.isArray(opts.participants)) ? opts.participants : [];
        // Receipt PROFILE resolution (2026-12-13): names the receipt
        // itself carries resolve against loaded profiles here, in
        // the one shared handler, so every door (Scribe, Setter,
        // universal paste-back, cartography, Interview Me) behaves
        // the same. A name with no visible loaded profile becomes a
        // new person whose profile the Hot List door creates; an
        // archetype/sample voice name becomes no one, with a warning.
        var receiptNames = sxReceiptProfileNames(rawText);
        var resolution = sxResolveReceiptPeople(receiptNames, basePeople);
        var people = resolution.people;
        var validNames = people.length ? people.map(function (p) { return p.name; }) : null;
        // Full map (2026-12-12): the discussion may range over any
        // topic on the map, so a predicted line for a discussed
        // topic outside the talk's opening list is valid — the
        // valid set is the whole map, not only the listed topics.
        var allTopicIds = sxMapTalkTopics().map(function (t) { return t.id; });
        var validIds = opts && opts.storyScope ? (topicIds || []).filter(id => allTopicIds.includes(id)) : (topicIds || []).concat(allTopicIds.filter(function (id) { return (topicIds || []).indexOf(id) < 0; }));
        var realIds = people.filter(function (p) { return p.id && String(p.id).indexOf("__new__") !== 0; }).map(function (p) { return p.id; });
        var valid = sxMapTalkValidTopics(validIds, realIds.length ? realIds : null);
        var res = sxParsePredictedRatings(rawText, valid, validNames);
        var lookup = sxMapTalkReasonLookup(validIds);
        var res2 = sxParsePredictedReasons(rawText, lookup, validNames);
        var res3 = sxParsePredictedAnnotations(rawText, valid, lookup, validNames);
        var res4 = sxParseMentionedTopics(rawText, valid, validNames);
        var res5 = sxParseFutureQuestions(rawText, valid, validNames);
        var res6 = sxParseStoryBeats(rawText, valid, validNames);
        // The paste-back's predictions become the On Deck pending
        // state, filed per person: a loaded profile's id, a new
        // person's placeholder key (adopted onto the created
        // profile at the door), or the "You" key when the receipt
        // names no one. Confirming or skipping a row on deck clears
        // that row's pending entry; nothing records before confirm.
        var pendingKey = sxMapTalkPendingKey();
        var byProfile = {};
        var bucketFor = function (profileName) {
            if (!profileName) return null;
            var hit = null;
            people.forEach(function (p) { if (String(p.name).toLowerCase() === String(profileName).toLowerCase()) hit = p; });
            return hit;
        };
        var bucket = function (person) {
            var id = person ? person.id : pendingKey;
            return byProfile[id] || (byProfile[id] = {
                id: id, name: person ? person.name : "You",
                isNew: !!(person && person.isNew), isYou: !!(person && person.isYou),
                ratings: [], weights: [], annotations: [], mentioned: [], futureQuestions: [], storyBeats: []
            });
        };
        (res.predictions || []).forEach(function (p) { bucket(bucketFor(p.profileName)).ratings.push(p); });
        (res2.weights || []).forEach(function (w) { bucket(bucketFor(w.name)).weights.push(w); });
        (res3.annotations || []).forEach(function (a) { bucket(bucketFor(a.profileName)).annotations.push(a); });
        (res4.mentioned || []).forEach(function (m) { bucket(bucketFor(m.profileName)).mentioned.push(m); });
        (res5.questions || []).forEach(function (q) { bucket(bucketFor(q.profileName)).futureQuestions.push(q); });
        (res6.beats || []).forEach(function (b) { bucket(bucketFor(b.profileName)).storyBeats.push(b); });
        var bucketIds = Object.keys(byProfile);
        // Auto-apply (2026-12-14): a bucket filed under a real
        // loaded profile applies now — explicit/inferred ratings,
        // reason weights, annotations, future questions — under
        // the movement log. Only uncertain lines stay pending.
        // A bucket parked under a placeholder (new person, or no
        // profile yet) stays pending whole and auto-applies when
        // the Hot List door creates the profile.
        var appliedCount = 0;
        bucketIds.forEach(function (pid) {
            var bk = byProfile[pid];
            bk.applied = 0;
            if (String(pid).indexOf("__new__") === 0) return;
            var store0 = null;
            try { store0 = window.FlexcapadesStore; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:2346", e); }
            if (!store0 || typeof store0.getProfile !== "function" || !store0.getProfile(pid)) return;
            var applied = sxAutoApplyReceipt(pid, bk);
            bk.applied = applied.applied;
            appliedCount += applied.applied;
            bk.ratings = applied.waiting;
            bk.weights = [];
            bk.annotations = [];
            bk.futureQuestions = []; bk.storyBeats = [];
        });
        if (!bucketIds.length) {
            sxMapTalkPendingSet(pendingKey, topicIds || [], res, res2, res3, res4, res5, res6);
            if (people.length === 1) sxMapTalkPendingSet(people[0].id, topicIds || [], res, res2, res3, res4, res5, res6);
        } else {
            bucketIds.forEach(function (pid) {
                var bk = byProfile[pid];
                sxMapTalkPendingSet(pid, topicIds || [],
                    { delimited: true, invalid: false, predictions: bk.ratings },
                    { delimited: true, invalid: false, weights: bk.weights },
                    { delimited: true, invalid: false, annotations: bk.annotations },
                    { delimited: true, invalid: false, mentioned: bk.mentioned || [] },
                    { delimited: true, invalid: false, questions: bk.futureQuestions || [] },
                    { delimited: true, invalid: false, beats: bk.storyBeats || [] });
            });
        }
        var waitingCount = bucketIds.reduce(function (n, pid) {
            var bk = byProfile[pid];
            return n + bk.ratings.length + bk.weights.length + bk.annotations.length + bk.mentioned.length + (bk.futureQuestions || []).length + (bk.storyBeats || []).length;
        }, 0);
        var newPeople = people.filter(function (p) { return p.isNew && byProfile[p.id]; });
        if (statusEl) {
            var msgs = [];
            resolution.voices.forEach(function (name) {
                msgs.push(name + " is an archetype/sample voice, not a person — nothing was filed under that name and no profile was created for it.");
            });
            if (res.delimited && res.invalid) msgs.push("Predicted ratings not used: " + (res.error || "the block could not be read."));
            else if (res.delimited && res.rejections && res.rejections.length) msgs.push("Some predicted-rating lines were not used: " + res.rejections.map(function (r) { return r.error; }).join(" "));
            if (res2.delimited && res2.invalid) msgs.push("Predicted reasons not used: " + (res2.error || "the block could not be read."));
            if (res3.delimited && res3.invalid) msgs.push("Annotations not used: " + (res3.error || "the block could not be read."));
            if (res5.delimited && res5.invalid) msgs.push("Future questions not used: " + (res5.error || "the block could not be read."));
            else if (res5.delimited && res5.rejections && res5.rejections.length) msgs.push("Some future-question lines were not used: " + res5.rejections.map(function (r) { return r.error; }).join(" "));
            if (!waitingCount && !appliedCount) {
                statusEl.textContent = msgs.join(" ");
            } else if (!waitingCount) {
                statusEl.textContent = (msgs.length ? msgs.join(" ") + " " : "")
                    + appliedCount + " item" + (appliedCount === 1 ? "" : "s") + " applied from the receipt — see the movement log On Deck to review or undo.";
            } else {
                var bits = [];
                bucketIds.forEach(function (pid) {
                    var bk = byProfile[pid];
                    var who = people.length ? " for " + bk.name : "";
                    if (bk.ratings.length) bits.push(bk.ratings.length + " predicted rating" + (bk.ratings.length === 1 ? "" : "s") + who);
                    if (bk.weights.length) bits.push(bk.weights.length + " predicted reason" + (bk.weights.length === 1 ? "" : "s") + who);
                    if (bk.annotations.length) bits.push(bk.annotations.length + " annotation" + (bk.annotations.length === 1 ? "" : "s") + who);
                    if ((bk.futureQuestions || []).length) bits.push(bk.futureQuestions.length + " future question" + (bk.futureQuestions.length === 1 ? "" : "s") + who);
                    if ((bk.storyBeats || []).length) bits.push(bk.storyBeats.length + " story beat" + (bk.storyBeats.length === 1 ? "" : "s") + who);
                });
                var notice = "";
                if (newPeople.length) {
                    notice = " No profile named " + newPeople.map(function (p) { return p.name; }).join(" or ")
                        + " is loaded on this map yet — going to the Hot List creates "
                        + (newPeople.length === 1 ? "one with that name" : "profiles with those names")
                        + " (rename or fill in details anytime) and the receipt applies then, under the movement log. Until then nothing is lost: it waits here.";
                }
                statusEl.textContent = (msgs.length ? msgs.join(" ") + " " : "")
                    + (appliedCount ? appliedCount + " item" + (appliedCount === 1 ? "" : "s") + " applied from the receipt (movement log On Deck, undo there). " : "")
                    + bits.join(" and ") + " are waiting on the Hot List" + (newPeople.length ? " for the new profile" : " — only uncertain lines wait for your decision") + "." + notice;
            }
        }
        if (container) {
            container.replaceChildren();
            if (!waitingCount && !appliedCount) {
                container.hidden = true;
            } else {
                container.hidden = false;
                var btn = document.createElement("button");
                btn.type = "button";
                btn.className = "action-btn";
                btn.setAttribute("data-sx-goto-hotlist", "1");
                btn.textContent = newPeople.length === 1
                    ? "Create profile " + newPeople[0].name + " and go to Hot List"
                    : newPeople.length > 1 ? "Create profiles and go to Hot List" : "Go to Hot List";
                // Open the Hot List for the first person (in receipt
                // order) who has anything to confirm. The others are
                // reached by switching profile tabs — the same
                // paste-back's predictions wait under each profile.
                var targetId = null;
                for (var i = 0; i < people.length; i++) {
                    var bk3 = byProfile[people[i].id];
                    if (bk3 && ((bk3.ratings.length + bk3.weights.length + bk3.annotations.length + bk3.mentioned.length + (bk3.futureQuestions || []).length + (bk3.applied || 0)) > 0)) { targetId = people[i].id; break; }
                }
                btn.addEventListener("click", function () { sxGoToHotListOnDeck(targetId, people); });
                sxAddReceiptReadback(container, res.predictions || []);
                container.appendChild(btn);
            }
        }
        return { ratings: res, reasons: res2, annotations: res3, mentioned: res4, futureQuestions: res5, storyBeats: res6, applied: appliedCount, profiles: byProfile, people: people, voices: resolution.voices };
    }

    SX.sxMapTalkReference = null;
    SX.sxMapTalkContext = null;
    SX.sxMapTalkSkin = sxMapTalkSkin;
    SX.sxMapTalkTopics = sxMapTalkTopics;
    SX.sxMapTalkArchetypes = sxMapTalkArchetypes;
    SX.sxMapTalkSetReference = sxMapTalkSetReference;
    SX.sxMapTalkClearReference = sxMapTalkClearReference;
    SX.sxMapTalkHasContext = sxMapTalkHasContext;
    SX.sxZeroProfileSelected = sxZeroProfileSelected;
    SX.sxZeroProfileActive = sxZeroProfileActive;
    SX.sxMapTalkStart = sxMapTalkStart;
    SX.sxMapTalkStartDefault = sxMapTalkStartDefault;
    SX.sxMapTalkEnd = sxMapTalkEnd;
    SX.sxMapTalkLadderRankMap = sxMapTalkLadderRankMap;
    SX.sxMapTalkSettledTopicIds = sxMapTalkSettledTopicIds;
    SX.sxMapTalkOrderItems = sxMapTalkOrderItems;
    SX.sxMapTalkLadderRatingOrder = sxMapTalkLadderRatingOrder;
    SX.sxMapTalkKnownPositionsBlock = sxMapTalkKnownPositionsBlock;
    SX.sxMapTalkValidTopics = sxMapTalkValidTopics;
    SX.sxParsePredictedRatings = sxParsePredictedRatings;
    SX.sxMapTalkReasonTopics = sxMapTalkReasonTopics;
    SX.sxMapTalkReasonLookup = sxMapTalkReasonLookup;
    SX.sxMapTalkReasonIdsBlock = sxMapTalkReasonIdsBlock;
    SX.sxParsePredictedAnnotations = sxParsePredictedAnnotations;
    SX.sxAnnotationScopeKey = sxAnnotationScopeKey;
    SX.sxAnnotationStoredText = sxAnnotationStoredText;
    SX.sxWritePendingAnnotation = sxWritePendingAnnotation;
    SX.sxParsePredictedReasons = sxParsePredictedReasons;
    SX.sxParseMentionedTopics = sxParseMentionedTopics;
    SX.sxParseFutureQuestions = sxParseFutureQuestions;
    SX.sxParseStoryBeats = sxParseStoryBeats;
    SX.sxAutoApplyReceipt = sxAutoApplyReceipt;
    SX.sxClipboardPasteReceipt = sxClipboardPasteReceipt;
    SX.sxWrapCopyPasteFields = sxWrapCopyPasteFields;
    SX.sxMovementLog = sxMovementLog;
    SX.sxUndoMovementItem = sxUndoMovementItem;
    SX.sxUndoMovementBatch = sxUndoMovementBatch;
    SX.sxMapTalkRecordedPoles = sxMapTalkRecordedPoles;
    SX.sxMapTalkRecordedReceptivity = sxMapTalkRecordedReceptivity;
    SX.sxMapTalkRecordedAppetites = sxMapTalkRecordedAppetites;
    SX.sxMapTalkRatingChanges = sxMapTalkRatingChanges;
    SX.sxMapTalkSigned = sxMapTalkSigned;
    SX.sxMapTalkRecordedReasonWeight = sxMapTalkRecordedReasonWeight;
    SX.sxMapTalkReasonChange = sxMapTalkReasonChange;
    SX.sxWritePredictedReason = sxWritePredictedReason;
    SX.sxRatingYouProfileId = sxRatingYouProfileId;
    SX.sxRatingSuggestionsTarget = sxRatingSuggestionsTarget;
    SX.sxEnsureRatingProfile = sxEnsureRatingProfile;
    SX.sxWritePredictedRating = sxWritePredictedRating;
    SX.sxMapTalkPending = sxMapTalkPending;
    SX.sxMapTalkPendingSet = sxMapTalkPendingSet;
    SX.sxMapTalkPendingKey = sxMapTalkPendingKey;
    SX.sxMapTalkClearPendingRating = sxMapTalkClearPendingRating;
    SX.sxMapTalkClearPendingReason = sxMapTalkClearPendingReason;
    SX.sxMapTalkClearPendingAnnotation = sxMapTalkClearPendingAnnotation;
    SX.sxMapTalkPendingAdopt = sxMapTalkPendingAdopt;
    SX.sxMapTalkPendingAdoptFrom = sxMapTalkPendingAdoptFrom;
    SX.sxReceiptProfileNames = sxReceiptProfileNames;
    SX.sxResolveReceiptPeople = sxResolveReceiptPeople;
    SX.sxCreateReceiptProfile = sxCreateReceiptProfile;
    SX.sxHandleRatingPaste = sxHandleRatingPaste;
    if (typeof sxOpenUniversalPasteback === "function") SX.sxOpenUniversalPasteback = sxOpenUniversalPasteback;
    SX.sxGoToHotListOnDeck = sxGoToHotListOnDeck;
})();
