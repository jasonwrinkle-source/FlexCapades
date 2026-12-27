/* ================================================================
   10h51-sentinel-lost-pulse.js — Session room, Phase 3 seam
   (Lost signal, engagement/depth pulse, private-answer dispatch, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var LOST_CUE_COOLDOWN_MS = deps.LOST_CUE_COOLDOWN_MS;
        var breakoutActive = deps.breakoutActive;
        var directPeer = deps.directPeer;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var mcpPost = deps.mcpPost;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var pairwiseKey = deps.pairwiseKey;
        var renderLive = deps.renderLive;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var ui = deps.ui;

    /* "I'm lost" aggregate signal: one tap, no text. Sealed
       pairwise to the facilitator phone, which counts DISTINCT
       seats in a 5-minute window in memory only (identity used
       solely to dedupe, never rendered/stored/relayed). Only
       when the threshold is crossed does an aggregate cue —
       no names, no exact count — reach host + facilitator.
       Per-seat cooldown 5 min; cue cooldown 10 min. Veiled
       seats may signal: nothing is transcribed or attributed. */
    var LOST_WINDOW_MS = 5 * 60 * 1000;
    var HOST_LOST_COOLDOWN_MS = 30 * 1000;
    function lostThreshold(admitted) {
        if (admitted <= 6) return Math.max(2, Math.ceil(admitted / 2));
        return Math.max(3, Math.ceil(admitted * 0.3));
    }
    function admittedCount(s) {
        return Object.keys(s.members || {}).filter(function (id) {
            return s.members[id] && s.members[id].admitted;
        }).length || 1;
    }
    /* m98 (Jason, 2026-12-24): host console "I'm lost" / "Say that again"
       must always reach the facilitator immediately (even in a 1-2 person
       room where the aggregate >=2 threshold previously swallowed it), while
       multi-guest aggregate privacy thresholds stay unchanged. */
    function noteLostSignal(seatId, opts) {
        var s = ui.session, m = ui.mcp;
        if (!s || !seatId) return false;
        opts = opts || {};
        var now = Date.now();
        s._lostSeats = s._lostSeats || {};
        Object.keys(s._lostSeats).forEach(function (id) {
            if (now - s._lostSeats[id] > LOST_WINDOW_MS) delete s._lostSeats[id];
        });
        s._lostSeats[seatId] = now;
        var count = Object.keys(s._lostSeats).length;
        var admitted = admittedCount(s);
        var hostDirect = !!(opts.hostDirect ||
            ((s.role === "host" || isBreakoutFacilitator(s)) && seatId === s.me));
        if (!hostDirect && admitted > 1 && count < lostThreshold(admitted)) return false;
        var cooldownMs = hostDirect ? HOST_LOST_COOLDOWN_MS : LOST_CUE_COOLDOWN_MS;
        var lastCueAt = hostDirect ? (s.hostLostCueAt || 0) : (s.lostCueAt || 0);
        if (now - lastCueAt < cooldownMs) return false;
        if (hostDirect) s.hostLostCueAt = now;
        else s.lostCueAt = now;
        s._localLostAt = now;
        s._localLostBand = hostDirect && count === 1
            ? "host" : (count >= 6 ? "many" : "several");
        s._localLostSeq = (s._localLostSeq || 0) + 1;
        s._doorbellDismissedSig = "";
        s._lostSeats = {};
        if (!hostDirect) {
            status("Several participants signalled they are lost — " +
                "consider a recap. No names are shown.");
        }
        renderLive(true);
        if (m && m.bindingId && !m.stopped) {
            mcpPost({ action: "host_lost_signal",
                binding_id: m.bindingId, room_id: m.bindingId,
                host_secret: m.hostSecret,
                count: count, admitted: admitted,
                host_direct: hostDirect
            }).catch(function () { return null; });
            return true;
        }
        return false;
    }
    function sendLostSignal() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !s.admitted)) {
            status("Wait for host approval first.", true);
            return Promise.resolve({ ok: false });
        }
        var now = Date.now();
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            if (now - (s.hostLostCueAt || 0) < HOST_LOST_COOLDOWN_MS) {
                status("Already signalled the Sage — a recap cue was just sent.");
                return Promise.resolve({ ok: false, error: "cooldown" });
            }
            s.lostSignalAt = now;
            var posted = noteLostSignal(s.me, { hostDirect: true });
            status(posted
                ? "Signalled the Sage that you're lost — a recap cue is on its way."
                : "Signalled locally — connect a Sage in Guide/Session so the recap cue reaches them.");
            renderLive(true);
            return Promise.resolve({ ok: true, forwarded: !!posted });
        }
        if (now - (s.lostSignalAt || 0) < LOST_WINDOW_MS) {
            status("Already counted — anonymously. Use " +
                "\u201cRe-explain / catch me up\u201d for a private recap.");
            return Promise.resolve({ ok: false, error: "cooldown" });
        }
        s.lostSignalAt = now;
        var done = function () {
            status("Counted anonymously. Nobody is named; the " +
                "Sage is cued only if enough people " +
                "signal within a few minutes.");
            renderLive(true);
            return { ok: true };
        };
        var lsGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var lsTargetId = lsGroup ? lsGroup.facilitatorId : s.hostId;
        var lsPub;
        try { lsPub = directPeer(s, lsTargetId); } catch (_) { lsPub = null; }
        if (!lsPub) {
            s.lostSignalAt = 0;
            status("Sage phone not reachable yet.", true);
            return Promise.resolve({ ok: false });
        }
        return pairwiseKey(s.pair.privateKey, lsPub).then(function (k) {
            return s.post("lost-signal", { at: now }, lsTargetId, k);
        }).then(done).catch(function () {
            s.lostSignalAt = 0;
            status("Lost signal could not send.", true);
            return { ok: false };
        });
    }

    /* Engagement pulse (Jason, 2026-12-21): how the
       discussion itself is going, independent of any topic
       widget or rating. Terms from the GibberWear spec:
       Enjoyment (E, Give/Enjoyment ring 1) stays Enjoyment
       here — no invented synonym (Jason, 2026-12-21);
       Receive/Capacity (N, ring 3), the endurance of
       the three-ring example "(enjoyment, heat, endurance)"
       RATE 80,60,-20. Its noun is skinned (Jason,
       2026-12-21): Endurance is the original-context word
       (enduring degradation/pain); discussion skins say
       Capacity — stamina to keep going, distinct from
       Enjoyment (liking this): a seat can enjoy the talk
       and be running low, or be enduring without enjoying.
       Terminology dictionary enduranceNoun via
       __SX_TERMS (Sex "Endurance", discussion "Capacity",
       skin override allowed); internal key stays
       "endurance". Heat/Intensity (H,
       ring 2) is the profile-level intensity, its noun
       skinned per skin (terminology dictionary heatNoun,
       e.g. Polis "Engagement", Fores "Devotion"), synced
       as the profile's current heat. Jason, 2026-12-21:
       surface it — the panel shows your own profile Heat
       (skinned noun, zone, value; read-only, set on the
       profile tab) as the third ring beside the sliders.
       It joins the facilitator aggregate ONLY on explicit
       per-seat opt-in (default off, Veiled never shares):
       Heat is profile/session intensity, not discussion
       pulse, so nobody's level leaves their phone by
       default, and the aggregate cue is bands only like
       the sliders.
       Two slim sliders live in the ONE Help & pulse panel
       with ask/re-explain/lost — no scattered buttons.
       UNSET until moved: missing is never neutral or zero,
       same law as ratings. Clear returns to unset.
       Transport mirrors lost-signal: sealed pairwise kind
       "pulse" to the facilitator phone, latest value per
       seat in memory only (identity solely to dedupe),
       expires ~10 min, Veiled allowed (nothing attributed,
       rendered, or stored). Aggregate only: median +
       share-low per slider; a cue fires only with enough
       distinct seats (lostThreshold) AND a low aggregate
       (median <= -40 or at least half <= -40) or a sharp
       drop. Cue carries bands only — no names, no exact
       count in small rooms — cooldown 10 min. Never in
       ratings, profile, export, record_note, or position
       aggregates. Facilitator guidance: pacing tact only,
       never name an emotion for a person, never single
       anyone out. */
    var PULSE_TTL_MS = 10 * 60 * 1000;
    var PULSE_CUE_COOLDOWN_MS = 10 * 60 * 1000;
    var PULSE_LOW = -40;
    var PULSE_DROP = 50;
    function pulseValue(v) {
        if (v === null || v === undefined) return null;
        var n = Number(v);
        if (!isFinite(n)) return null;
        return Math.max(-100, Math.min(100, Math.round(n)));
    }
    function pulseAggregate(values) {
        var vals = (values || []).map(pulseValue)
            .filter(function (v) { return v !== null; })
            .sort(function (a, b) { return a - b; });
        if (!vals.length) return null;
        var mid = Math.floor(vals.length / 2);
        var median = vals.length % 2 ? vals[mid]
            : (vals[mid - 1] + vals[mid]) / 2;
        var low = vals.filter(function (v) {
            return v <= PULSE_LOW;
        }).length;
        return { seats: vals.length, median: median,
            shareLow: low / vals.length };
    }
    function pulseMedianBand(median) {
        if (median <= -70) return "very_low";
        if (median <= PULSE_LOW) return "low";
        if (median < 0) return "dipping";
        return "steady";
    }
    function pulseShareBand(shareLow) {
        if (shareLow >= 0.75) return "most";
        if (shareLow >= 0.5) return "half";
        if (shareLow > 0) return "some";
        return "none";
    }
    function pulseCueDecision(agg, admitted, baselineMedian) {
        if (!agg) return null;
        if (agg.seats < lostThreshold(admitted)) return null;
        var low = agg.median <= PULSE_LOW || agg.shareLow >= 0.5;
        var drop = baselineMedian !== null &&
            baselineMedian !== undefined &&
            baselineMedian - agg.median >= PULSE_DROP &&
            agg.median <= 0;
        if (!low && !drop) return null;
        return { medianBand: pulseMedianBand(agg.median),
            shareBand: pulseShareBand(agg.shareLow),
            drop: !!drop, seats: agg.seats };
    }
    /* Depth signal (Jason, 2026-12-21): the Scribe's one
       1-5 control (scribeExplicitness) is skinned per skin
       -- Sex "Explicitness" (Tame..Extreme), discussion
       "Depth" (Overview..Dissertation defense; scribeRigor),
       Dance "Detail" -- plus a separate detail level
       (concise/balanced/detailed). Surface that control in
       the room: participants signal the level they WANT.
       Median desire low = talked over heads, simplify;
       high = too shallow, raise rigor/detail. Unset until
       moved; aggregate bands only, same threshold/privacy
       as pulse. */
    function depthValue(v) {
        if (v === null || v === undefined) return null;
        var n = Number(v);
        if (!isFinite(n)) return null;
        n = Math.round(n);
        return n >= 1 && n <= 5 ? n : null;
    }
    function depthAggregate(values) {
        var vals = (values || []).map(depthValue)
            .filter(function (v) { return v !== null; })
            .sort(function (a, b) { return a - b; });
        if (!vals.length) return null;
        var mid = Math.floor(vals.length / 2);
        var median = vals.length % 2 ? vals[mid]
            : (vals[mid - 1] + vals[mid]) / 2;
        var low = vals.filter(function (v) { return v <= 2; }).length;
        var high = vals.filter(function (v) { return v >= 4; }).length;
        return { seats: vals.length, median: median,
            shareLow: low / vals.length,
            shareHigh: high / vals.length };
    }
    function depthCueDecision(agg, admitted) {
        if (!agg) return null;
        if (agg.seats < lostThreshold(admitted)) return null;
        var direction = null, share = 0;
        if (agg.median <= 2 || agg.shareLow >= 0.5) {
            direction = "too_deep"; share = agg.shareLow;
        } else if (agg.median >= 4 || agg.shareHigh >= 0.5) {
            direction = "too_shallow"; share = agg.shareHigh;
        } else return null;
        return { direction: direction,
            medianBand: agg.median <= 2 ? "low"
                : agg.median >= 4 ? "high" : "mid",
            shareBand: pulseShareBand(share),
            seats: agg.seats };
    }
    function notePulse(seatId, msg) {
        var s = ui.session, m = ui.mcp;
        if (!s || !seatId || !msg) return;
        var now = Date.now();
        s._pulseSeats = s._pulseSeats || {};
        Object.keys(s._pulseSeats).forEach(function (id) {
            if (now - s._pulseSeats[id].at > PULSE_TTL_MS) {
                delete s._pulseSeats[id];
            }
        });
        s._pulseSeats[seatId] = {
            enjoyment: pulseValue(msg.enjoyment),
            endurance: pulseValue(msg.endurance),
            heat: pulseValue(msg.heat),
            depth: depthValue(msg.depth), at: now };
        var admitted = admittedCount(s);
        var cues = {};
        ["enjoyment", "endurance", "heat"].forEach(function (key) {
            var vals = Object.keys(s._pulseSeats)
                .map(function (id) { return s._pulseSeats[id][key]; });
            var agg = pulseAggregate(vals);
            if (!agg || agg.seats < lostThreshold(admitted)) return;
            s._pulseBaseline = s._pulseBaseline || {};
            var base = s._pulseBaseline[key];
            var decision = pulseCueDecision(agg, admitted,
                base ? base.median : null);
            if (!base || agg.median > base.median ||
                now - base.at > PULSE_TTL_MS / 2) {
                s._pulseBaseline[key] = { median: agg.median, at: now };
            }
            if (decision) cues[key] = decision;
        });
        var depthAgg = depthAggregate(Object.keys(s._pulseSeats)
            .map(function (id) { return s._pulseSeats[id].depth; }));
        var depthDecision = depthCueDecision(depthAgg, admitted);
        if (depthDecision) cues.depth = depthDecision;
        if (!Object.keys(cues).length) return;
        if (now - (s.pulseCueAt || 0) < PULSE_CUE_COOLDOWN_MS) return;
        s.pulseCueAt = now;
        s.pulseCue = cues;
        s._localPulseSeq = (s._localPulseSeq || 0) + 1;
        s._doorbellDismissedSig = "";
        var words = Object.keys(cues).map(function (key) {
            if (key === "depth") return "desired depth is " +
                (cues.depth.direction === "too_deep"
                    ? "lower (talked over heads)"
                    : "higher (too shallow)");
            return key +
                " is " + cues[key].medianBand.replace("_", " ");
        }).join(", ");
        status("Room pulse: " + words +
            " (aggregate only, no names) — consider pacing, " +
            "a pause, or a recap.");
        renderLive(true);
        if (m && m.bindingId && !m.stopped) {
            var seats = Math.max.apply(null, Object.keys(cues)
                .map(function (k) { return cues[k].seats; }));
            var body = { action: "host_pulse_signal",
                binding_id: m.bindingId, room_id: m.bindingId,
                host_secret: m.hostSecret,
                seats: seats, admitted: admitted };
            Object.keys(cues).forEach(function (key) {
                body[key] = key === "depth"
                    ? { direction: cues.depth.direction,
                        median_band: cues.depth.medianBand,
                        share_band: cues.depth.shareBand }
                    : { median_band: cues[key].medianBand,
                        share_band: cues[key].shareBand,
                        drop: cues[key].drop };
            });
            mcpPost(body).catch(function () { return null; });
        }
    }
    function ownProfileHeat(s) {
        try {
            if (typeof window !== "undefined" && window.SX &&
                typeof window.SX.sxOwnProfileHeat === "function") {
                return window.SX.sxOwnProfileHeat();
            }
        } catch (_) { /* no bridge: no readout, no share */ }
        return null;
    }
    function sendPulse() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !s.admitted)) {
            return Promise.resolve({ ok: false });
        }
        /* Engagement/Heat: anonymous aggregate only, no explicit
           opt-in option (Jason, 2026-12-21); Veiled never shares. */
        var heat = !s.veil ? ownProfileHeat(s) : null;
        var stale = pulseStale(s);
        var payload = { enjoyment: stale ? null : s.myPulse.enjoyment,
            endurance: stale ? null : s.myPulse.endurance,
            heat: heat ? pulseValue(heat.value) : null,
            depth: stale ? null : depthValue(s.myPulse && s.myPulse.depth),
            at: Date.now() };
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            notePulse(s.me, payload);
            return Promise.resolve({ ok: true });
        }
        var puGroup = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var puTargetId = puGroup ? puGroup.facilitatorId : s.hostId;
        var puPub;
        try { puPub = directPeer(s, puTargetId); } catch (_) { puPub = null; }
        if (!puPub) {
            status("Sage phone not reachable yet.", true);
            return Promise.resolve({ ok: false });
        }
        return pairwiseKey(s.pair.privateKey, puPub).then(function (k) {
            return s.post("pulse", payload, puTargetId, k);
        }).then(function () { return { ok: true }; })
          .catch(function () {
            status("Pulse could not send.", true);
            return { ok: false };
        });
    }
    function pulseStale(s) {
        return !!(s && s.myPulse && s.myPulse.focusSeq != null &&
            s.myPulse.focusSeq !== (s.focusSeq || 0) &&
            (s.myPulse.enjoyment != null || s.myPulse.endurance != null ||
             s.myPulse.depth != null));
    }
    function syncPulseToGibberWear(s) {
        /* Sync Enjoyment/Capacity/Depth with GibberWear when it
           is active (Jason, 2026-12-21): mirror locally + event;
           nothing leaves the device. */
        try {
            var active = (typeof window !== "undefined" &&
                (window.__SX_GW_ACTIVE ||
                 document.querySelector("#gwDrawerPanel")));
            if (!active || !s || !s.myPulse) return;
            var mirror = { enjoyment: s.myPulse.enjoyment,
                capacity: s.myPulse.endurance,
                depth: depthValue(s.myPulse.depth), at: Date.now() };
            sxLocalStore().set("sxGibberWearPulse", JSON.stringify(mirror));
            document.dispatchEvent(new CustomEvent("sx-pulse-sync",
                { detail: mirror }));
        } catch (e) { /* GibberWear absent: pulse stands alone */ }
    }
    function setPulse(key, value) {
        var s = ui.session;
        if (!s || (key !== "enjoyment" && key !== "endurance")) return;
        s.myPulse = s.myPulse ||
            { enjoyment: null, endurance: null, depth: null };
        s.myPulse[key] = pulseValue(value);
        s.myPulse.focusSeq = s.focusSeq || 0; s.myPulse.at = Date.now();
        syncPulseToGibberWear(s);
        status("Pulse noted anonymously — only an aggregate " +
            "can cue the Sage, and only if enough " +
            "people signal. Not a rating; nothing is stored.");
        sendPulse();
        renderLive(true);
    }
    function clearPulse() {
        var s = ui.session;
        if (!s) return;
        s.myPulse = { enjoyment: null, endurance: null,
            depth: null };
        s.shareHeat = false;
        status("Pulse cleared — unset again, not neutral.");
        sendPulse();
        renderLive(true);
    }
    function setShareHeat(on) {
        var s = ui.session;
        if (!s) return;
        s.shareHeat = !!on && !s.veil;
        status(s.shareHeat
            ? "Profile Heat will ride the anonymous pulse " +
              "aggregate only — bands, no names, nothing stored."
            : "Profile Heat stays on this device.");
        sendPulse();
        renderLive(true);
    }
    function setDepth(value) {
        var s = ui.session;
        if (!s) return;
        s.myPulse = s.myPulse ||
            { enjoyment: null, endurance: null, depth: null };
        s.myPulse.depth = depthValue(value);
        s.myPulse.focusSeq = s.focusSeq || 0; s.myPulse.at = Date.now();
        syncPulseToGibberWear(s);
        status("Depth noted anonymously — only an aggregate " +
            "can cue the Sage to adjust rigor, and " +
            "only if enough people signal. Nothing is stored.");
        sendPulse();
        renderLive(true);
    }
    function dispatchPrivateAnswerAsHost(pa) {
        var s = ui.session;
        if (!s || !pa || !pa.seat_id || !pa.text) {
            return Promise.resolve({ ok: false, error: "invalid-private-answer" });
        }
        /* Worker answers carry LiveKit seat identity
           "seat-<id>"; session seat ids are bare. Comparing
           raw made host's own Steward answer unreachable
           (direct texts ignored, live 2026-12-22). */
        var paSeat = String(pa.seat_id).replace(/^seat-/, "");
        if (paSeat === s.me) {
            var mine = (s.myPrivateAsks || []).find(function (a) {
                return a.clientId === pa.ask_id &&
                    (!a.answer || a.timedOut);
            });
            if (mine) {
                mine.answer = String(pa.text).slice(0, 2000);
                mine.timedOut = false;
                mine.answerAt = new Date().toISOString();
            }
            renderLive(true);
            return Promise.resolve({ ok: true });
        }
        var pub;
        try { pub = directPeer(s, paSeat); } catch (_) { pub = null; }
        if (!pub) return Promise.resolve({ ok: false, error: "seat-unreachable" });
        return pairwiseKey(s.pair.privateKey, pub).then(function (k) {
            return s.post("private-answer",
                { askId: pa.ask_id, text: String(pa.text).slice(0, 2000) },
                paSeat, k);
        }).then(function () { return { ok: true }; })
          .catch(function () { return { ok: false, error: "route-failed" }; });
    }

        return {
            LOST_WINDOW_MS: LOST_WINDOW_MS, lostThreshold: lostThreshold, admittedCount: admittedCount,
            noteLostSignal: noteLostSignal, sendLostSignal: sendLostSignal, PULSE_TTL_MS: PULSE_TTL_MS,
            PULSE_CUE_COOLDOWN_MS: PULSE_CUE_COOLDOWN_MS, PULSE_LOW: PULSE_LOW, PULSE_DROP: PULSE_DROP,
            pulseValue: pulseValue, pulseAggregate: pulseAggregate, pulseMedianBand: pulseMedianBand,
            pulseShareBand: pulseShareBand, pulseCueDecision: pulseCueDecision, depthValue: depthValue,
            depthAggregate: depthAggregate, depthCueDecision: depthCueDecision, notePulse: notePulse,
            ownProfileHeat: ownProfileHeat, sendPulse: sendPulse, pulseStale: pulseStale,
            syncPulseToGibberWear: syncPulseToGibberWear, setPulse: setPulse, clearPulse: clearPulse,
            setShareHeat: setShareHeat, setDepth: setDepth, dispatchPrivateAnswerAsHost: dispatchPrivateAnswerAsHost
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_LOST_PULSE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_LOST_PULSE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
