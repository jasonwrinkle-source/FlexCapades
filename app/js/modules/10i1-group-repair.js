/* ================================================================
   10i1-group-repair.js — Group repair protocol (Slice C).
   Jason, 2026-12-21: group fold-in; converge with YoBiche's
   privacy line. Built disjoint from 10h-sentinel-room.js so it
   restacks cleanly over the MCP/private-voice union; the room
   wiring contract is in docs/collaboration/GROUP-REPAIR.md.

   A repair step is offered when, and only when, someone
   explicitly asks for one:
     - "tension"          a participant taps the tension signal
                          (their own explicit self-report, in
                          their own words, on their own phone)
     - "private-help"     a participant asks privately for help
                          and chooses a repair step
     - "facilitator-offer" the host/facilitator offers one

   NO EMOTION INFERENCE, ever. Nothing here reads pulse, Heat,
   silence, ratings, voice, word choice, or pace to decide that
   anyone feels anything. Inferred triggers are rejected by
   name. The protocol also never names who triggered it: the
   options are shown privately to the person who asked, the
   group sees only the chosen step in generic words, and the
   state below holds no seat, no name, and no free text from
   the triggerer. Words spoken inside a step (a restatement,
   an apology, a boundary) are never stored — only that the
   step happened, like the steelman counters in 10h.

   The one public name allowed is a parked topic's owner: the
   owner volunteers (usually the host) to bring the topic back,
   so naming the owner is the point. The owner is never taken
   from the triggerer; parking without a volunteered owner and
   a revisit point is refused, so "park" cannot become a
   quiet drop.
   ================================================================ */
(function () {
    "use strict";

    var OFFER_TTL_MS = 5 * 60 * 1000;
    var OFFER_COOLDOWN_MS = 60 * 1000;

    var TRIGGERS = ["tension", "private-help", "facilitator-offer"];

    /* Sources that must never start a repair offer. Listed so
       the refusal is explicit and testable, not accidental. */
    var INFERRED_TRIGGERS = ["pulse", "pulse-low", "heat",
        "silence", "quiet", "ratings", "voice", "sentiment",
        "pace", "engagement", "inferred", "detected"];

    var STEPS = [
        { id: "pause", label: "Pause",
          privateText: "Hold everything where it is. The " +
            "facilitator stops, the agenda holds, and we " +
            "resume with a one-line recap when ready.",
          publicText: "We're pausing here for a moment. " +
            "We'll pick up from this same point.",
          guidance: "Stop mid-thought, hold the topic, say " +
            "nothing new. On resume, recap your last point " +
            "in one line, then continue." },
        { id: "restate-confirm", label: "Restate and confirm",
          privateText: "Before anyone answers a point, they " +
            "restate it in their own words and its holder " +
            "confirms or corrects it. Declining is complete.",
          publicText: "Let's slow this exchange down: " +
            "restate the point you're answering, and check " +
            "its holder recognises it, before replying.",
          guidance: "Invite the restatement, wait for the " +
            "holder to confirm or correct, and only then let " +
            "the reply proceed. Offer, never force." },
        { id: "mediated-turn", label: "Mediated turns",
          privateText: "The facilitator runs short, " +
            "uninterrupted turns and paraphrases each one " +
            "neutrally before the next.",
          publicText: "We'll take short turns for a bit, " +
            "one voice at a time, with the facilitator " +
            "keeping the thread.",
          guidance: "Invite turns one at a time, protect " +
            "each from interruption, paraphrase neutrally, " +
            "and pass to anyone who wants a turn. Passing " +
            "is complete." },
        { id: "apology-amends", label: "Apology and amends",
          privateText: "Room for an apology or a concrete " +
            "amend, if someone wants to offer one. Nobody " +
            "is required to apologise, accept, or forgive.",
          publicText: "There's room here for an apology or " +
            "an amend, if anyone wants to offer one. " +
            "Nothing is required of anyone.",
          guidance: "Make the space, then stay out of it. " +
            "An apology names the act; an amend is concrete. " +
            "Accepting, declining, and deferring are all " +
            "complete answers." },
        { id: "boundary-reset", label: "Boundary reset",
          privateText: "Restate the agreements for this " +
            "conversation — topic, pace, sharing, limits — " +
            "and adjust them together before going on.",
          publicText: "Let's reset our agreements for this " +
            "conversation before we go on: topic, pace, " +
            "sharing, and limits.",
          guidance: "Restate the current agreements plainly, " +
            "invite adjustments, and confirm the revised set " +
            "before resuming. Tightening a boundary needs " +
            "no justification." },
        { id: "park", label: "Park it, with an owner",
          privateText: "Set this topic aside for now, with a " +
            "named owner who will bring it back at an agreed " +
            "point. Parked is not dropped.",
          publicText: "We're parking this topic for now. " +
            "It has an owner and a point where it comes back.",
          guidance: "Name the owner and the revisit point " +
            "out loud, note the parked topic, and move on. " +
            "The owner brings it back or reports why not." }
    ];

    var BOUNDARY_ITEMS = ["topic", "pace", "sharing", "limits"];

    function stepById(id) {
        for (var i = 0; i < STEPS.length; i++) {
            if (STEPS[i].id === id) return STEPS[i];
        }
        return null;
    }

    function createRepairState() {
        return {
            phase: "idle",        // idle|offered|active|closed
            trigger: null,        // trigger kind only, never who
            offeredAt: 0,
            lastOfferAt: 0,
            step: null,           // chosen step id
            stepState: null,      // per-step progress, no text
            parked: null,         // {owner, revisit} when parked
            outcome: null,        // resolved|parked|let-go
            counts: { offers: 0, steps: {}, outcomes: {} }
        };
    }

    function clone(state) {
        return JSON.parse(JSON.stringify(state));
    }

    /* Offer repair options privately. `input` may carry only a
       trigger kind; any identity/text fields a caller passes
       are dropped here, never copied into state. */
    function offerRepair(state, input, now) {
        now = now || Date.now();
        var trigger = input && input.trigger;
        if (INFERRED_TRIGGERS.indexOf(trigger) >= 0) {
            return { ok: false, error: "inferred-trigger",
                state: state };
        }
        if (TRIGGERS.indexOf(trigger) < 0) {
            return { ok: false, error: "unknown-trigger",
                state: state };
        }
        if (state.phase === "offered" || state.phase === "active") {
            return { ok: false, error: "repair-already-open",
                state: state };
        }
        if (state.lastOfferAt &&
                now - state.lastOfferAt < OFFER_COOLDOWN_MS) {
            return { ok: false, error: "cooldown", state: state };
        }
        var next = clone(state);
        next.phase = "offered";
        next.trigger = trigger;
        next.offeredAt = now;
        next.lastOfferAt = now;
        next.step = null;
        next.stepState = null;
        next.parked = null;
        next.outcome = null;
        next.counts.offers += 1;
        return { ok: true, state: next,
            privateOptions: privateOptions() };
    }

    /* The options shown on the asker's phone only. No option
       names the asker, and choosing one announces only the
       step, in the generic public words above. */
    function privateOptions() {
        return STEPS.map(function (s) {
            return { id: s.id, label: s.label,
                text: s.privateText };
        });
    }

    function chooseStep(state, stepId, opts, now) {
        now = now || Date.now();
        opts = opts || {};
        if (state.phase !== "offered") {
            return { ok: false, error: "no-open-offer",
                state: state };
        }
        if (now - state.offeredAt > OFFER_TTL_MS) {
            var expired = clone(state);
            expired.phase = "idle";
            expired.trigger = null;
            return { ok: false, error: "offer-expired",
                state: expired };
        }
        var step = stepById(stepId);
        if (!step) {
            return { ok: false, error: "unknown-step",
                state: state };
        }
        var next = clone(state);
        if (stepId === "park") {
            var owner = String(opts.owner || "").trim()
                .slice(0, 80);
            var revisit = String(opts.revisit || "").trim()
                .slice(0, 120);
            if (!owner || !revisit) {
                return { ok: false,
                    error: "park-needs-owner-and-revisit",
                    state: state };
            }
            next.parked = { owner: owner, revisit: revisit };
        }
        next.phase = "active";
        next.step = stepId;
        next.stepState = initialStepState(stepId);
        next.counts.steps[stepId] =
            (next.counts.steps[stepId] || 0) + 1;
        return { ok: true, state: next,
            publicText: publicAnnouncement(next),
            guidance: step.guidance };
    }

    function initialStepState(stepId) {
        switch (stepId) {
            case "pause": return { resumed: false };
            case "restate-confirm":
                return { stage: "awaiting-restatement",
                    rebuttalAllowed: false };
            case "mediated-turn":
                return { turnsTaken: 0, finished: false };
            case "apology-amends":
                return { apology: "open", amends: "open",
                    response: "open" };
            case "boundary-reset": {
                var items = {};
                BOUNDARY_ITEMS.forEach(function (k) {
                    items[k] = false;
                });
                return { items: items, confirmed: false };
            }
            case "park": return { parked: true };
            default: return {};
        }
    }

    /* Advance the active step. Events are acts, not words:
       the restatement/apology/boundary text itself is spoken
       in the room and never passed through or stored here. */
    function advanceRepair(state, event) {
        if (state.phase !== "active" || !state.step) {
            return { ok: false, error: "no-active-step",
                state: state };
        }
        var next = clone(state);
        var ss = next.stepState;
        function bad() {
            return { ok: false, error: "bad-event",
                state: state };
        }
        switch (next.step) {
            case "pause":
                if (event !== "resume") return bad();
                ss.resumed = true;
                return closeRepair(next, "resolved");
            case "restate-confirm":
                if (event === "restated" &&
                        ss.stage === "awaiting-restatement") {
                    ss.stage = "awaiting-confirmation";
                } else if ((event === "confirmed" ||
                        event === "corrected") &&
                        ss.stage === "awaiting-confirmation") {
                    ss.stage = event;
                    ss.rebuttalAllowed = true;
                } else if (event === "declined") {
                    /* Declining is complete: the exchange may
                       proceed without the restatement. */
                    ss.stage = "declined";
                    ss.rebuttalAllowed = true;
                } else if (event === "complete" &&
                        ss.rebuttalAllowed) {
                    return closeRepair(next, "resolved");
                } else return bad();
                break;
            case "mediated-turn":
                if (event === "turn-done") {
                    ss.turnsTaken += 1;
                } else if (event === "finish") {
                    ss.finished = true;
                    return closeRepair(next, "resolved");
                } else return bad();
                break;
            case "apology-amends":
                if (event === "apology-given") {
                    ss.apology = "given";
                } else if (event === "apology-declined") {
                    ss.apology = "declined";
                } else if (event === "amends-offered") {
                    ss.amends = "offered";
                } else if (event === "response-accepted" ||
                        event === "response-declined" ||
                        event === "response-deferred") {
                    ss.response = event.slice("response-".length);
                } else if (event === "complete") {
                    /* Complete from any state: nobody owes an
                       apology, an amend, or a response. */
                    return closeRepair(next, "resolved");
                } else return bad();
                break;
            case "boundary-reset":
                if (event && event.indexOf("check-") === 0) {
                    var item = event.slice("check-".length);
                    if (BOUNDARY_ITEMS.indexOf(item) < 0) {
                        return bad();
                    }
                    ss.items[item] = true;
                } else if (event === "confirm") {
                    ss.confirmed = true;
                    return closeRepair(next, "resolved");
                } else return bad();
                break;
            case "park":
                if (event === "parked") {
                    return closeRepair(next, "parked");
                }
                return bad();
            default:
                return bad();
        }
        return { ok: true, state: next };
    }

    function closeRepair(state, outcome) {
        var next = clone(state);
        next.phase = "closed";
        next.outcome = outcome;
        next.counts.outcomes[outcome] =
            (next.counts.outcomes[outcome] || 0) + 1;
        return { ok: true, state: next };
    }

    /* Let an offer or step go without choosing/completing.
       Always available; needing no reason is the point. */
    function letGo(state) {
        if (state.phase !== "offered" &&
                state.phase !== "active") {
            return { ok: false, error: "nothing-open",
                state: state };
        }
        return closeRepair(state, "let-go");
    }

    /* What the group hears. Generic step words only — never
       who asked, never why, never a feeling attributed to
       anyone. Parked topics name their volunteered owner and
       revisit point, which is public by design. */
    function publicAnnouncement(state) {
        if (state.phase !== "active" &&
                state.phase !== "closed") return "";
        var step = stepById(state.step);
        if (!step) return "";
        var text = step.publicText;
        if (state.step === "park" && state.parked) {
            text += " Owner: " + state.parked.owner +
                ". Back at: " + state.parked.revisit + ".";
        }
        return text;
    }

    /* Facilitator cue: step + counts only. No triggerer, no
       trigger kind beyond the fact a step was chosen, no
       emotion words, nothing to identify anyone from. */
    function facilitatorCue(state) {
        if (state.phase !== "active") return null;
        var step = stepById(state.step);
        return {
            step: state.step,
            guidance: step ? step.guidance : "",
            announcement: publicAnnouncement(state)
        };
    }

    /* Ledger/aggregate view: counts only, safe to record. */
    function repairAggregate(state) {
        return JSON.parse(JSON.stringify(state.counts));
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;",
                '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    /* Private options panel for the asker's phone. Rendered
       only there; the group never sees this list or who it
       was shown to. */
    function privateOptionsHtml() {
        var buttons = privateOptions().map(function (o) {
            return '<div class="safety-row">' +
                '<button type="button" class="action-btn" ' +
                'data-group-repair-step="' + escapeHtml(o.id) +
                '" data-ui-tooltip="' + escapeHtml(o.text) +
                '" aria-label="' + escapeHtml(o.label) + ": " +
                escapeHtml(o.text) + '">' +
                escapeHtml(o.label) + "</button></div>";
        }).join("");
        return '<div data-group-repair-panel>' +
            '<p class="safety-hint"><strong tabindex="0" ' +
            'data-ui-tooltip="Just for you. The group will ' +
            "only hear the step you pick, in plain words, " +
            'with no name attached. Picking none is fine ' +
            'too." aria-label="Repair options: just for ' +
            "you. The group will only hear the step you " +
            "pick, in plain words, with no name attached. " +
            'Picking none is fine too.">Repair options' +
            "</strong></p>" +
            buttons +
            '<div class="safety-row"><button type="button" ' +
            'class="action-btn" data-group-repair-let-go>' +
            "Not now</button></div></div>";
    }

    var api = {
        TRIGGERS: TRIGGERS,
        INFERRED_TRIGGERS: INFERRED_TRIGGERS,
        STEPS: STEPS,
        BOUNDARY_ITEMS: BOUNDARY_ITEMS,
        OFFER_TTL_MS: OFFER_TTL_MS,
        OFFER_COOLDOWN_MS: OFFER_COOLDOWN_MS,
        createRepairState: createRepairState,
        offerRepair: offerRepair,
        privateOptions: privateOptions,
        chooseStep: chooseStep,
        advanceRepair: advanceRepair,
        letGo: letGo,
        publicAnnouncement: publicAnnouncement,
        facilitatorCue: facilitatorCue,
        repairAggregate: repairAggregate,
        privateOptionsHtml: privateOptionsHtml
    };
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxGroupRepair = api;
    }
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
})();
