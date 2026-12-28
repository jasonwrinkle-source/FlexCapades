/* ================================================================
   10h34-sentinel-reason-actions.js — Session room, Phase 3 seam
   (Reason actions, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var esc = deps.esc;
        var status = deps.status;
        var ownProfileId = deps.ownProfileId;
        var topicLabel = deps.topicLabel;
        var ensureOwnRecordingProfile = deps.ensureOwnRecordingProfile;
        var sendRoomComment = deps.sendRoomComment;
        var isConsoleOnly = deps.isConsoleOnly;
        var displayedTopicId = deps.displayedTopicId;
        var isPersonRecipient = deps.isPersonRecipient;
        var reasonPanelHtml = deps.reasonPanelHtml;
        var normalizeReasonRef = deps.normalizeReasonRef;
        var toggleGhostReason = deps.toggleGhostReason;
        var topicReasonGroups = deps.topicReasonGroups;
        var validateReasonHighlights = deps.validateReasonHighlights;
        var reasonHighlightKey = deps.reasonHighlightKey;
        /* Citation fetch cache: this module owns it now.
           (In the room module the name was never declared,
           so fillDiscussedSources would have thrown under
           strict mode; extraction fixes that latent bug.) */
        var _citationCache = {};

    function ownReasonWeights(topicId) {
        var pid = ownProfileId();
        if (!pid || typeof window === "undefined" ||
            typeof window.__sxGetReasonWeights !== "function") return {};
        try { return window.__sxGetReasonWeights(pid, topicId) || {}; }
        catch (e) { return {}; }
    }
    function fillDiscussedSources(skin) {
        if (!skin || typeof fetch !== "function") return;
        if (!_citationCache[skin]) {
            _citationCache[skin] = fetch("../hosted/data/citations/" +
                encodeURIComponent(skin) + ".json")
                .then(function (r) { return r.ok ? r.json() : null; })
                .catch(function () { return null; });
        }
        _citationCache[skin].then(function (data) {
            var cites = (data && data.citations) || {};
            document.querySelectorAll("[data-source-for]").forEach(function (el) {
                var c = cites[el.getAttribute("data-source-for")];
                var text = c && c.citation ? String(c.citation)
                    : "No stored citation for this reason.";
                el.innerHTML = text.split(/(https?:\/\/[^\s;,)]+)/g).map(function (part) {
                    return /^https?:\/\//.test(part)
                        ? '<a href="' + esc(part) + '" target="_blank" rel="noopener noreferrer">' + esc(part) + "</a>"
                        : esc(part);
                }).join("");
            });
        });
    }
    function openMessageTo(s, personId) {
        var handle = document.querySelector(
            ".respond-drawer-handle");
        var panel = document.querySelector(".respond-drawer");
        if (handle && panel &&
                !panel.classList.contains("open") &&
                !panel.classList.contains("is-open") &&
                panel.hidden !== false) handle.click();
        else if (handle && panel &&
                typeof getComputedStyle === "function" &&
                getComputedStyle(panel).visibility === "hidden")
            handle.click();
        var sel = document.querySelector(
            "[data-room-message-target]");
        if (sel && personId) {
            var has = Array.prototype.some.call(
                sel.options || [], function (o) {
                    return o.value === personId;
                });
            if (has) {
                ui._respondTarget = personId;
                sel.value = personId;
                sel.dispatchEvent(new Event("change",
                    { bubbles: true }));
            } else {
                status("That person is not a private-word " +
                    "recipient (Veiled or not admitted).",
                    true);
            }
        }
        var text = document.querySelector(
            "[data-room-whisper-text]");
        if (text) {
            var topic = s && s.focus
                ? topicLabel(s.focus.topicId) : "";
            if (topic && !text.value &&
                    isPersonRecipient(personId))
                text.value = "[Follow-up on " + topic + "] ";
            text.focus();
        }
    }
    function refreshPoleTipReasons() {
        var host = ui.root && ui.root.querySelector("[data-room-canonical-widget]");
        if (host && typeof host.__sxRefreshPoleTipReasons === "function") {
            try { host.__sxRefreshPoleTipReasons(); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:13581", e); }
        }
    }
    function updateReasonPanel(force) {
        var s = ui.session;
        if (!s || !ui.root || !displayedTopicId(s)) return false;
        refreshPoleTipReasons();
        var panel = ui.root.querySelector("[data-room-reasons]");
        var html = reasonPanelHtml(s, displayedTopicId(s));
        if (!html) {
            if (panel) panel.remove();
            return true;
        }
        if (panel) {
            /* Unchanged html: leave the DOM alone (Jason,
               2026-12-27). Replacing the panel on every poll
               thrashes layout under a scrolled reader and
               drops focus; only a real change rewrites. */
            if (panel._sxReasonHtml === html) return true;
            var wrap = document.createElement("div");
            wrap.innerHTML = html;
            var next = wrap.firstElementChild;
            if (next) next._sxReasonHtml = html;
            panel.replaceWith(next);
        } else {
            var widget = ui.root.querySelector("[data-room-canonical-widget]");
            if (!widget) return false;
            widget.insertAdjacentHTML("afterend", html);
            var inserted = ui.root.querySelector("[data-room-reasons]");
            if (inserted) inserted._sxReasonHtml = html;
        }
        return true;
    }
    /* Undiscussed influential picks (2026-12-16): tagging any
       reason is private by default. Picks made before a reason
       has ever been discussed are remembered for this session so
       the person may explicitly Signal Steward about them; the
       signal (comment channel) is the consent boundary — only
       the named reasons and username (anonymous when Veiled)
       travel, never the rest of their tags or their rating. */
    function undiscussedReasonPicks(s, topicId) {
        var byTopic = (s && s._undiscussedReasonPicks) || {};
        var picks = byTopic[topicId] || {};
        return Object.keys(picks).map(function (k) { return picks[k]; });
    }
    function signalUndiscussedReasons() {
        var s = ui.session;
        if (!s || !s.focus) return Promise.resolve({ ok: false, error: "no-room" });
        var picks = undiscussedReasonPicks(s, s.focus.topicId)
            .filter(function (pick) { return !pick.signaled; });
        if (!picks.length) {
            status("No undiscussed picks to signal. Tag a not-yet-discussed reason first.", true);
            return Promise.resolve({ ok: false, error: "no-undiscussed-picks" });
        }
        var prefix = "[undiscussed influential reason] I tagged " +
            (picks.length === 1 ? "a reason" : "reasons") +
            " influential before discussion. Please consider discussing " +
            (picks.length === 1 ? "it" : "them") +
            ", even if assent looks unanimous: ";
        var included = [], text = prefix;
        picks.forEach(function (pick) {
            var item = "\u201c" + pick.text + "\u201d (" + pick.poleLabel +
                " \u00b7 " + pick.flank + ")";
            var next = text + (included.length ? "; " : "") + item;
            if (next.length <= 500) { text = next; included.push(pick); }
        });
        if (!included.length) {
            var first = picks[0];
            text = (prefix + "\u201c" + first.text + "\u201d (" +
                first.poleLabel + " \u00b7 " + first.flank + ")").slice(0, 500);
            included = [first];
        }
        return sendRoomComment(text).then(function (res) {
            if (res && res.ok) {
                included.forEach(function (pick) { pick.signaled = true; });
                status("Steward signaled about " + included.length +
                    " undiscussed pick" + (included.length === 1 ? "" : "s") +
                    (s.veil ? " anonymously" : " as " + (s.name || "Guest")) +
                    ". Only those named reasons were sent; your other tags and rating stay private.");
                updateReasonPanel(true);
            }
            return res;
        });
    }
    function toggleInfluentialReason(btn) {
        var s = ui.session;
        if (!s || !s.focus || !btn) return false;
        // Inferred ghost reasons toggle inclusion in the proposal
        // only — no manual tag is written until Confirm.
        var ghostRef = typeof btn.getAttribute !== "function" ? btn : {
            reasonId: btn.getAttribute("data-reason-id"),
            flank: btn.getAttribute("data-flank")
        };
        if (toggleGhostReason(ghostRef)) return true;
        var topicId = s.focus.topicId;
        var fromTip = typeof btn.getAttribute !== "function";
        var ref = normalizeReasonRef(fromTip ? {
            reasonId: btn.reasonId, poleKey: btn.poleKey,
            flank: btn.flank, state: "discussed"
        } : {
            reasonId: btn.getAttribute("data-reason-id"),
            poleKey: btn.getAttribute("data-pole-key"),
            flank: btn.getAttribute("data-flank"),
            state: btn.getAttribute("data-state") || "discussed"
        });
        if (!ref || !validateReasonHighlights({
            topicId: topicId, mode: "add", reasons: [ref]
        })) return false;
        var current = s.reasonHighlights[topicId];
        var discussedEver = !!(current &&
            (current.historyReasons || current.reasons).some(function (r) {
                return reasonHighlightKey(r) === reasonHighlightKey(ref);
            }));
        if (isConsoleOnly(s)) {
            status("Console only — choose Rate on this device before tagging a reason influential.", true);
            return false;
        }
        var identity = ensureOwnRecordingProfile(s.name);
        if (!identity.pid) {
            status("Not recording — load your own profile before tagging a reason influential.", true);
            return false;
        }
        var weights = ownReasonWeights(topicId);
        var prior = weights[ref.reasonId];
        var selected = !!(prior && prior.source === "manual" &&
            Number(prior.weight) > 0 && (!prior.flank || prior.flank === ref.flank));
        var ok = false;
        if (selected) {
            ok = typeof window.__sxClearReasonWeight === "function" &&
                window.__sxClearReasonWeight(identity.pid, topicId, ref.reasonId);
            if (ok) {
                var picksByTopic = s._undiscussedReasonPicks || {};
                var topicPicks = picksByTopic[topicId] || {};
                var wasSignaled = !!(topicPicks[reasonHighlightKey(ref)] &&
                    topicPicks[reasonHighlightKey(ref)].signaled);
                delete topicPicks[reasonHighlightKey(ref)];
                status("Influential tag removed from your own profile." +
                    (wasSignaled ? " The signal you already sent cannot be unsent." : ""));
            }
        } else {
            ok = typeof window.__sxSetReasonWeight === "function" &&
                window.__sxSetReasonWeight(identity.pid, topicId, ref.reasonId,
                    100, "manual", ref.flank);
            if (ok) {
                if (!discussedEver) {
                    var groups = topicReasonGroups(topicId), found = null;
                    groups.forEach(function (group) {
                        group.reasons.forEach(function (reason) {
                            if (reason.reasonId === ref.reasonId)
                                found = { text: reason.text, poleLabel: group.poleLabel };
                        });
                    });
                    s._undiscussedReasonPicks = s._undiscussedReasonPicks || {};
                    s._undiscussedReasonPicks[topicId] =
                        s._undiscussedReasonPicks[topicId] || {};
                    s._undiscussedReasonPicks[topicId][reasonHighlightKey(ref)] = {
                        reasonId: ref.reasonId, poleKey: ref.poleKey,
                        flank: ref.flank, text: found ? found.text : ref.reasonId,
                        poleLabel: found ? found.poleLabel : ref.poleKey,
                        signaled: false
                    };
                }
                s._influentialCaptures = s._influentialCaptures || [];
                s._influentialCaptures.push({ topicId: topicId,
                    reasonId: ref.reasonId, poleKey: ref.poleKey,
                    flank: ref.flank, discussed: discussedEver,
                    at: new Date().toISOString() });
                status("Tagged influential in your pole selection, on your own profile. Your rating did not move, and the tap was not sent anywhere. If it moved you, say so in Respond > Moment — I moved / I learned — and it can carry to next time." +
                    (discussedEver ? "" :
                        " It has not been discussed yet — use Signal Steward only if you want the Sage told."));
            }
        }
        if (ok) { updateReasonPanel(true); refreshPoleTipReasons(); }
        return !!ok;
    }
        return {
            ownReasonWeights: ownReasonWeights,
            fillDiscussedSources: fillDiscussedSources,
            openMessageTo: openMessageTo,
            refreshPoleTipReasons: refreshPoleTipReasons,
            updateReasonPanel: updateReasonPanel,
            undiscussedReasonPicks: undiscussedReasonPicks,
            signalUndiscussedReasons: signalUndiscussedReasons,
            toggleInfluentialReason: toggleInfluentialReason
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_REASON_ACTIONS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_REASON_ACTIONS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
