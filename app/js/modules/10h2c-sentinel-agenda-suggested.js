/* ================================================================
   10h2c-sentinel-agenda-suggested.js — Session room, verbatim split batch (2026-12-22):
   suggested ratings (ghost proposals in code).
   Bodies moved verbatim from the facade module named in the
   facade header; deps passed in, api destructured back under
   the same names there. Loaded before the facade in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var breakoutActive = deps.breakoutActive,
            ensureOwnRecordingProfile = deps.ensureOwnRecordingProfile,
            esc = deps.esc,
            flankLabels = deps.flankLabels,
            foreignTopicRecord = deps.foreignTopicRecord,
            homeProfilePid = deps.homeProfilePid,
            isBreakoutFacilitator = deps.isBreakoutFacilitator,
            isConsoleOnly = deps.isConsoleOnly,
            mcpPost = deps.mcpPost,
            memberLabel = deps.memberLabel,
            ownBreakoutGroup = deps.ownBreakoutGroup,
            pairwiseKey = deps.pairwiseKey,
            queueCanonicalSend = deps.queueCanonicalSend,
            refreshPoleTipReasons = deps.refreshPoleTipReasons,
            renderLive = deps.renderLive,
            status = deps.status,
            topicCatalog = deps.topicCatalog,
            topicLabel = deps.topicLabel,
            ui = deps.ui,
            updateReasonPanel = deps.updateReasonPanel,
            reasonHighlightKey = deps.reasonHighlightKey,
            normalizeReasonRef = deps.normalizeReasonRef,
            topicReasonGroups = deps.topicReasonGroups,
            validateReasonHighlights = deps.validateReasonHighlights,
            proposedTopicRecord = deps.proposedTopicRecord,
            displayedTopicId = deps.displayedTopicId;

    function normalizeGhostProposal(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var clientId = String(raw.client_id || raw.clientId || "").trim();
        var topicId = String(raw.topic_id || raw.topicId || "").trim();
        var participant = String(raw.participant || "").replace(/\s+/g, " ").trim().slice(0, 80);
        var basis = String(raw.basis || "").replace(/\s+/g, " ").trim().slice(0, 300);
        if (!/^[A-Za-z0-9_.:-]{1,80}$/.test(clientId)) return null;
        if (!/^[A-Za-z0-9_.:-]+$/.test(topicId)) return null;
        if (!participant || !basis) return null;
        if (["a participant", "anonymous", "veiled", "guest", "participant",
             "unknown", "someone"].indexOf(participant.toLowerCase()) >= 0) return null;
        var rawFlanks = raw.flanks && typeof raw.flanks === "object" ? raw.flanks : raw;
        var flanks = {}, vocab = null;
        var ok = true;
        ["advocacy", "receptivity", "give", "receive"].forEach(function (flank) {
            if (!ok || rawFlanks[flank] == null) return;
            var side = (flank === "give" || flank === "receive") ? "give-receive" : "stance";
            if (vocab && vocab !== side) { ok = false; return; }
            vocab = side;
            var value = rawFlanks[flank];
            if (!value || typeof value !== "object") { ok = false; return; }
            if (value.poles && typeof value.poles === "object") {
                var poles = {};
                Object.keys(value.poles).forEach(function (key) {
                    var v = Number(value.poles[key]);
                    if (!/^[A-Za-z0-9_.:-]+$/.test(key) || !Number.isFinite(v) ||
                        v < -100 || v > 100) { ok = false; return; }
                    poles[key] = Math.round(v);
                });
                var intensity = value.intensity == null ? 100 : Number(value.intensity);
                if (!Object.keys(poles).length || !Number.isFinite(intensity) ||
                    intensity < -100 || intensity > 100) { ok = false; return; }
                flanks[flank] = { poles: poles, intensity: Math.round(intensity) };
            } else {
                var leaning = Number(value.leaning), appetite = Number(value.appetite);
                if (!Number.isFinite(leaning) || !Number.isFinite(appetite) ||
                    leaning < -100 || leaning > 100 ||
                    appetite < -100 || appetite > 100) { ok = false; return; }
                flanks[flank] = { leaning: Math.round(leaning),
                                  appetite: Math.round(appetite) };
            }
        });
        if (!ok) return null;
        var reasons = [], seen = {};
        var rawReasons = Array.isArray(raw.reasons) ? raw.reasons : [];
        if (rawReasons.length > 24) return null;
        for (var i = 0; i < rawReasons.length; i++) {
            var ref = normalizeReasonRef({
                reasonId: rawReasons[i] && (rawReasons[i].reason_id || rawReasons[i].reasonId),
                poleKey: rawReasons[i] && (rawReasons[i].pole_key || rawReasons[i].poleKey),
                flank: rawReasons[i] && rawReasons[i].flank,
                state: "discussed"
            });
            if (!ref) return null;
            var side2 = (ref.flank === "give" || ref.flank === "receive")
                ? "give-receive" : "stance";
            if (vocab && vocab !== side2) return null;
            vocab = side2;
            var key = reasonHighlightKey(ref);
            if (seen[key]) continue;
            seen[key] = true;
            reasons.push({ reasonId: ref.reasonId, poleKey: ref.poleKey,
                           flank: ref.flank, included: true });
        }
        if (!Object.keys(flanks).length && !reasons.length) return null;
        return {
            clientId: clientId, topicId: topicId, participant: participant,
            skin: raw.skin ? String(raw.skin).slice(0, 40) : null,
            flanks: flanks, reasons: reasons, basis: basis,
            provenance: "facilitator-inference",
            adjusted: null, at: raw.at || null
        };
    }
    function validateGhostProposal(raw) {
        var proposal = normalizeGhostProposal(raw);
        if (!proposal) return null;
        if (!topicCatalog().some(function (t) { return t.id === proposal.topicId; }) &&
            !proposedTopicRecord(proposal.topicId) &&
            !topicReasonGroups(proposal.topicId).length) return null;
        // Shape proposals must name exact poles of this topic.
        try {
            var info = typeof window !== "undefined" && window.SX &&
                typeof window.SX.sxCanonicalTopicInfo === "function"
                ? window.SX.sxCanonicalTopicInfo(proposal.topicId) : null;
            var poleKeys = info && info.topic && Array.isArray(info.topic.poles)
                ? info.topic.poles.map(function (pole) { return pole.key; }) : [];
            if (poleKeys.length) {
                var badPole = false;
                Object.keys(proposal.flanks).forEach(function (flank) {
                    var value = proposal.flanks[flank];
                    if (!value.poles) return;
                    // Sole-pole alias (m110): self/give/named key all
                    // name the one pole; a one-entry poles object is
                    // that pole, not an unknown-pole rejection.
                    if (poleKeys.length === 1 &&
                        Object.keys(value.poles).length === 1) return;
                    Object.keys(value.poles).forEach(function (key) {
                        if (poleKeys.indexOf(key) < 0) badPole = true;
                    });
                    poleKeys.forEach(function (key) {
                        if (!(key in value.poles)) badPole = true;
                    });
                });
                if (badPole) return null;
            }
        } catch (e) { /* server validation already ran; host re-check is best-effort */ }
        if (proposal.reasons.length && !validateReasonHighlights({
            topicId: proposal.topicId, mode: "add",
            reasons: proposal.reasons.map(function (r) {
                return { reasonId: r.reasonId, poleKey: r.poleKey,
                         flank: r.flank, state: "discussed" };
            })
        })) return null;
        return proposal;
    }
    function ownGhostProposal(topicId) {
        var s = ui.session;
        if (!s || !topicId) return null;
        return (s.ghostProposals || {})[topicId] || null;
    }
    function ghostWidgetOverlay(proposal) {
        if (!proposal) return null;
        var overlay = { label: "Suggested rating — unconfirmed" };
        if (proposal.flanks.advocacy || proposal.flanks.give) {
            overlay.advocacy = proposal.flanks.advocacy || proposal.flanks.give;
        }
        if (proposal.flanks.receptivity || proposal.flanks.receive) {
            overlay.receptivity = proposal.flanks.receptivity || proposal.flanks.receive;
        }
        return overlay.advocacy || overlay.receptivity ? overlay : null;
    }
    function applyGhostProposalAsParticipant(raw) {
        var s = ui.session;
        var proposal = validateGhostProposal(raw);
        if (!s || !proposal) return { ok: false, error: "invalid-ghost" };
        if (s.veil) return { ok: false, error: "veiled" };
        s.ghostProposals = s.ghostProposals || {};
        // A newer proposal for the same topic replaces the
        // unconfirmed ghost in place; the confirmed marker and
        // profile are untouched until Confirm. If the person had
        // adjusted the old ghost by dragging, remount so the puck
        // reverts to the confirmed marker under the new ghost.
        var hadAdjusted = !!(s.ghostProposals[proposal.topicId] &&
            s.ghostProposals[proposal.topicId].adjusted);
        s.ghostProposals[proposal.topicId] = proposal;
        if (s.focus && s.focus.topicId === proposal.topicId && hadAdjusted) {
            renderLive(true);
        } else if (s.focus && s.focus.topicId === proposal.topicId) {
            if (!updateGhostPanel()) renderLive(true);
            updateReasonPanel(true);
            status("A suggested rating is showing beside your confirmed marker — " +
                "confirm, drag to adjust then confirm, or dismiss it. Nothing is recorded yet.");
        } else {
            status("A suggested rating arrived for " + topicLabel(proposal.topicId) +
                "; it will show when that topic is on screen. Nothing is recorded yet.");
        }
        return { ok: true, proposal: proposal };
    }
    function dispatchGhostAsHost(raw) {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) {
            return Promise.resolve({ ok: false, error: "not-host" });
        }
        var proposal = validateGhostProposal(raw);
        if (!proposal) {
            status("Facilitator suggested rating was rejected — unknown topic, pole, or reason; nothing was shown.", true);
            return Promise.resolve({ ok: false, error: "invalid-ghost" });
        }
        s._ghostDispatched = s._ghostDispatched || {};
        if (s._ghostDispatched[proposal.clientId]) {
            return Promise.resolve({ ok: true, deduped: true, proposal: proposal });
        }
        var wanted = proposal.participant.toLowerCase();
        var ghostScope = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var matches = Object.keys(s.members).filter(function (id) {
                return !ghostScope || ghostScope.memberIds.indexOf(id) >= 0;
            }).map(function (id) { return s.members[id]; })
            .filter(function (m) {
                return m && m.admitted && !m.veil &&
                    (String(m.name || "").trim().toLowerCase() === wanted ||
                     memberLabel(s, m).trim().toLowerCase() === wanted);
            });
        var member = matches.length === 1 ? matches[0] : null;
        if (!member && matches.length > 1 && s.floor && s.floor.holder) {
            // Same username on two devices (host + phone is the
            // common case): tap-to-identify names the device whose
            // testimony this is. Without that, ambiguity stays a
            // plain rejection rather than guessing a recipient.
            member = matches.filter(function (m) {
                return m.id === s.floor.holder.id;
            })[0] || null;
        }
        if (!member) {
            status("Suggested rating could not be delivered — the participant is " +
                "Veiled, unnamed, not admitted, or ambiguous; nothing was shown.", true);
            return Promise.resolve({ ok: false,
                error: matches.length > 1 ? "participant-ambiguous"
                    : "participant-not-addressable" });
        }
        s._ghostDispatched[proposal.clientId] = true;
        if (member.id === s.me) {
            var local = applyGhostProposalAsParticipant(proposal);
            if (!local.ok) delete s._ghostDispatched[proposal.clientId];
            return Promise.resolve(local.ok
                ? { ok: true, proposal: proposal, local: true } : local);
        }
        if (!member.pub) {
            delete s._ghostDispatched[proposal.clientId];
            status("Suggested rating could not be delivered — that phone has no pairwise key yet; nothing was shown.", true);
            return Promise.resolve({ ok: false, error: "participant-not-addressable" });
        }
        return pairwiseKey(s.pair.privateKey, member.pub).then(function (k) {
            return s.post("ghost", { action: "ghost-proposal", proposal: proposal },
                member.id, k);
        }).then(function () {
            // Host sees delivery only, never the guest's ghost
            // values, reasons, or basis on screen.
            status("Suggested rating delivered privately to its participant; " +
                "nothing is recorded unless they confirm it.");
            return { ok: true, proposal: proposal };
        }).catch(function (e) {
            delete s._ghostDispatched[proposal.clientId];
            status((e && e.error) || "Suggested rating could not be delivered; nothing was shown.", true);
            return { ok: false, error: (e && e.error) || "ghost-send-failed" };
        });
    }
    function forwardGhostStateToMcp(clientId, state) {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s))) return Promise.resolve(null);
        if (!m || !m.bindingId || m.stopped) {
            s._ghostStateQueue = s._ghostStateQueue || [];
            if (!s._ghostStateQueue.some(function (q) { return q.clientId === clientId; })) {
                s._ghostStateQueue.push({ clientId: clientId, state: state });
            }
            return Promise.resolve(null);
        }
        return mcpPost({
            action: "host_ghost_state", binding_id: m.bindingId,
            room_id: m.bindingId, host_secret: m.hostSecret,
            client_id: clientId, state: state
        }).catch(function () {
            // Queue for the next flush (binding creation / poll)
            // rather than losing the participant's count.
            s._ghostStateQueue = s._ghostStateQueue || [];
            if (!s._ghostStateQueue.some(function (q) { return q.clientId === clientId; })) {
                s._ghostStateQueue.push({ clientId: clientId, state: state });
            }
            return null;
        });
    }
    function flushGhostStatesToMcp() {
        var s = ui.session;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !(s._ghostStateQueue || []).length) {
            return Promise.resolve(null);
        }
        var queue = s._ghostStateQueue.slice();
        s._ghostStateQueue = [];
        var chain = Promise.resolve(null);
        queue.forEach(function (q) {
            chain = chain.then(function () {
                return forwardGhostStateToMcp(q.clientId, q.state);
            });
        });
        return chain;
    }
    function sendGhostState(clientId, state) {
        var s = ui.session;
        if (!s) return Promise.resolve(null);
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            return forwardGhostStateToMcp(clientId, state);
        }
        // Counts only travel back: no values, reasons, or basis.
        var group = breakoutActive(s) ? ownBreakoutGroup(s) : null;
        var targetId = group ? group.facilitatorId : s.hostId;
        var target = s.members[targetId];
        var targetPub = group && target ? target.pub : s.info.hostPub;
        if (!targetPub) return Promise.resolve(null);
        return pairwiseKey(s.pair.privateKey, targetPub).then(function (k) {
            return s.post("ghost", { action: "ghost-state",
                clientId: clientId, state: state }, targetId, k);
        }).catch(function () { return null; });
    }
    function toggleGhostReason(ref) {
        var s = ui.session;
        if (!s || !ref) return false;
        var proposal = ownGhostProposal(displayedTopicId(s));
        if (!proposal) return false;
        var reasonId = ref.reasonId || ref.reason_id;
        var flank = ref.flank;
        var found = null;
        proposal.reasons.forEach(function (r) {
            if (r.reasonId === reasonId && r.flank === flank) found = r;
        });
        if (!found) return false;
        found.included = found.included === false;
        status(found.included
            ? "Inferred reason included in the suggested rating — still unconfirmed, nothing recorded."
            : "Inferred reason excluded from the suggested rating — nothing recorded.");
        updateGhostPanel();
        updateReasonPanel(true);
        refreshPoleTipReasons();
        return true;
    }
    function confirmGhost() {
        var s = ui.session;
        if (!s) return { ok: false, error: "no-room" };
        var topicId = displayedTopicId(s);
        var proposal = ownGhostProposal(topicId);
        if (!proposal) return { ok: false, error: "no-ghost" };
        if (isConsoleOnly(s)) {
            status("Console only — choose Rate on this device before confirming a suggested rating.", true);
            return { ok: false, error: "console-only" };
        }
        var identity = ensureOwnRecordingProfile(s.name);
        if (!identity.pid) {
            status("Not recording — load your own profile before confirming a suggested rating.", true);
            return { ok: false, error: "not-recording" };
        }
        var hasRating = !!proposal.adjusted ||
            Object.keys(proposal.flanks).length > 0;
        var actions = [];
        if (hasRating) {
            if (typeof window === "undefined" || !window.SX || typeof window.SX.sxApplyCanonicalCandidate !== "function") {
                status("The rating widget is unavailable; the suggested rating was not confirmed.", true);
                return { ok: false, error: "widget-unavailable" };
            }
            var candidate = proposal.adjusted
                ? { raw: proposal.adjusted.raw, detail: proposal.adjusted.detail }
                : { flanks: proposal.flanks };
            var foreign = foreignTopicRecord(topicId);
            actions = window.SX.sxApplyCanonicalCandidate(topicId,
                foreign ? homeProfilePid(foreign.skin) : identity.pid, candidate,
                foreign ? { foreignTopic: foreign } : undefined);
            if (actions == null) {
                status("That suggested rating could not be applied; nothing was confirmed.", true);
                return { ok: false, error: "apply-failed" };
            }
        }
        var tagged = 0;
        proposal.reasons.forEach(function (r) {
            if (r.included === false) return;
            if (typeof window !== "undefined" &&
                typeof window.__sxSetReasonWeight === "function" &&
                window.__sxSetReasonWeight(identity.pid, topicId, r.reasonId,
                    100, "manual", r.flank)) tagged += 1;
        });
        try {
            if (typeof window !== "undefined" && window.SX && window.SX.State &&
                typeof window.SX.State.appendNote === "function") {
                window.SX.State.appendNote(identity.pid, topicId,
                    ("[suggested rating confirmed] Facilitator inference confirmed by participant" +
                     (proposal.adjusted ? " after adjustment" : "") +
                     "; basis: " + proposal.basis).slice(0, 255), false);
            }
        } catch (e) { /* rating + reasons already committed */ }
        delete s.ghostProposals[topicId];
        sendGhostState(proposal.clientId, "confirmed");
        if (hasRating) queueCanonicalSend(topicId);
        renderLive(true);
        status("Suggested rating confirmed — saved to your own profile" +
            (tagged ? " with " + tagged + " influential reason" +
                (tagged === 1 ? "" : "s") : "") +
            ". Sharing follows your existing opt-in only.");
        return { ok: true, actions: actions, tagged: tagged };
    }
    function dismissGhost() {
        var s = ui.session;
        if (!s) return { ok: false, error: "no-room" };
        var topicId = displayedTopicId(s);
        var proposal = ownGhostProposal(topicId);
        if (!proposal) return { ok: false, error: "no-ghost" };
        delete s.ghostProposals[topicId];
        sendGhostState(proposal.clientId, "dismissed");
        // Remount reverts any provisional adjustment drag.
        renderLive(true);
        status("Suggested rating dismissed — nothing was recorded.");
        return { ok: true };
    }
    function ghostPanelHtml(s, topicId) {
        var proposal = s && topicId ? (s.ghostProposals || {})[topicId] : null;
        if (!proposal || isConsoleOnly(s) || (s.role !== "host" && !s.admitted)) return "";
        var labels = flankLabels();
        var flankName = function (flank) {
            if (flank === "give") return "Give";
            if (flank === "receive") return "Receive";
            if (flank === "receptivity") return labels[1];
            return labels[0];
        };
        var flankBits = Object.keys(proposal.flanks).map(function (flank) {
            var v = proposal.flanks[flank];
            if (v.poles) {
                var keys = Object.keys(v.poles);
                if (keys.length === 1) return flankName(flank) + ": " + v.poles[keys[0]];
                return flankName(flank) + ": " + keys.map(function (k) {
                    return k + " " + v.poles[k];
                }).join(" · ");
            }
            return flankName(flank) + " leaning " + v.leaning +
                ", appetite " + (v.appetite > 0 ? "+" : "") + v.appetite;
        });
        var reasonBits = proposal.reasons.map(function (r) {
            var text = r.reasonId;
            topicReasonGroups(topicId).forEach(function (g) {
                g.reasons.forEach(function (reason) {
                    if (reason.reasonId === r.reasonId) text = reason.text;
                });
            });
            return "◐ " + text + " (" + flankName(r.flank) + ", " +
                (r.included === false ? "excluded" : "included") + ")";
        });
        return '<section data-room-ghost aria-label="Suggested rating" ' +
            'style="border:2px dashed #c084fc;border-radius:10px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0"><strong>◐ Suggested rating — unconfirmed.</strong> ' +
            'The facilitator inferred this from what you said: ' + esc(proposal.basis) + '</p>' +
            (flankBits.length
? '<p class="safety-hint"><strong tabindex="0" ' +
                  'data-ui-tooltip="The dashed violet suggested rating ' +
                  "sits beside your solid confirmed marker; " +
                  "the violet line shows the movement. An " +
                  "unsuggested flank stays exactly as it " +
                  'is." aria-label="Suggested: ' +
                  esc(flankBits.join(" · ")) + ". The dashed " +
                  "violet suggested rating sits beside your solid " +
                  "confirmed marker; the violet line shows " +
                  "the movement. An unsuggested flank stays " +
                  'exactly as it is.">Suggested:</strong> ' +
                  esc(flankBits.join(" · ")) + ".</p>"
                : '') +
            (reasonBits.length
? '<p class="safety-hint"><strong tabindex="0" ' +
                  'data-ui-tooltip="Tap a pole label to ' +
                  "include or exclude any of them before " +
                  'confirming." aria-label="Inferred ' +
                  "influential reasons: " +
                  esc(reasonBits.join("; ")) + ". Tap a pole " +
                  "label to include or exclude any of them " +
                  'before confirming.">Inferred influential ' +
                  "reasons:</strong> " +
                  esc(reasonBits.join("; ")) + ".</p>"
                : '') +
            '<p class="safety-hint">' + (proposal.adjusted
                ? 'Adjusted — Confirm saves your version; Dismiss discards the suggested rating and the adjustment.'
                : 'Drag the puck to adjust first if you like — dragging alone records nothing.') +
            ' Only Confirm records anything, on your own profile.</p>' +
            '<div class="safety-row">' +
            '<button type="button" class="action-btn primary" data-room-ghost-confirm>' +
            (proposal.adjusted ? "Confirm my adjusted rating" : "Confirm suggested rating") + '</button>' +
            '<button type="button" class="action-btn" data-room-ghost-dismiss>Dismiss suggested rating</button>' +
            '</div></section>';
    }
    function updateGhostPanel() {
        var s = ui.session;
        if (!s || !ui.root || !displayedTopicId(s)) return false;
        var topicId = displayedTopicId(s);
        var proposal = ownGhostProposal(topicId);
        var widgetHost = ui.root.querySelector("[data-room-canonical-widget]");
        if (widgetHost && typeof widgetHost.__sxSetGhost === "function") {
            try { widgetHost.__sxSetGhost(ghostWidgetOverlay(proposal)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:2413", e); }
        }
        var panel = ui.root.querySelector("[data-room-ghost]");
        var html = ghostPanelHtml(s, topicId);
        if (!html) {
            if (panel) panel.remove();
            return true;
        }
        if (panel) {
            var wrap = document.createElement("div");
            wrap.innerHTML = html;
            panel.replaceWith(wrap.firstElementChild);
        } else if (widgetHost) {
            widgetHost.insertAdjacentHTML("afterend", html);
        } else return false;
        return true;
    }

    /* LLM-proposed topics (Tiers 1+2, Jason 2026-12-17): surface
       directly on every phone, host veto after; any participant
       promotes into their own local skin. */
        return {
        normalizeGhostProposal: normalizeGhostProposal,
            validateGhostProposal: validateGhostProposal, ownGhostProposal: ownGhostProposal,
            ghostWidgetOverlay: ghostWidgetOverlay,
            applyGhostProposalAsParticipant: applyGhostProposalAsParticipant,
            dispatchGhostAsHost: dispatchGhostAsHost,
            forwardGhostStateToMcp: forwardGhostStateToMcp,
            flushGhostStatesToMcp: flushGhostStatesToMcp, sendGhostState: sendGhostState,
            toggleGhostReason: toggleGhostReason, confirmGhost: confirmGhost,
            dismissGhost: dismissGhost, ghostPanelHtml: ghostPanelHtml,
            updateGhostPanel: updateGhostPanel
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_AGENDA_SUGGESTED = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_AGENDA_SUGGESTED = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
