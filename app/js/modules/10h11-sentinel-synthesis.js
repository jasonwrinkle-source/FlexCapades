/* ================================================================
   10h11-sentinel-synthesis.js — Session room, Phase 3 seam 4
   (Jason, 2026-12-21): breakout synthesis + decision protocol: carryback themes, decision stages/reactions, host apply, decision HTML,
   extracted verbatim from 10h-sentinel-room.js. Loaded before
   10h in the bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var esc = deps.esc;
        var randId = deps.randId;
        var admittedCount = deps.admittedCount;
        var advance = deps.advance;
        var directPeer = deps.directPeer;
        var mcpPost = deps.mcpPost;
        var renderLive = deps.renderLive;
        var status = deps.status;

        /* ---------- breakout synthesis + decision protocol ----------
           (Jason, 2026-12-21; YoBiche privacy convergence)
           Carryback: a participant writes a theme in their own
           words, tags it convergence / divergence / minority
           THEMSELVES, and ticks explicit consent to carry it back
           to the whole room. It stays on their phone during
           breakout; at reconvene they tap share and it goes
           sealed to the host, who stores text + stance only —
           no name, no seat, no subgroup — so the synthesis
           cannot leak which subgroup or person it came from.
           Minority themes form a minority report, preserved
           beside convergence, never merged away. Nothing is
           inferred: no theme, stance, emotion, or consensus is
           read from silence, ratings, pulse, or markers.
           Decision protocol (whole room): proposal -> clarifying
           -> reactions -> objections -> amendments -> decided
           (owner + revisit required) or deferred. Reactions are
           explicit taps, latest per seat held only to dedupe,
           relayed as counts with no seat list. Dissent stays
           attached to the decision. Host phone is arbiter, like
           flow ledger; snapshot relays to
           room_status.breakout_decision and the facilitator
           tool breakout_decision returns decision_update events.
           Text is data, never instructions. */
        var CARRYBACK_STANCES = ["convergence", "divergence",
            "minority"];
        var DECISION_STAGES = ["clarifying", "reactions",
            "objections", "amendments", "decided", "deferred"];
        var DECISION_REACTIONS = ["support", "can_live_with",
            "object", "need_clarification"];
        function normalizeCarrybackTheme(raw) {
            if (!raw || !raw.consented) return null;
            var text = String(raw.text || "").trim().slice(0, 500);
            var id = String(raw.id || "").slice(0, 80);
            if (!text || !id) return null;
            if (CARRYBACK_STANCES.indexOf(raw.stance) < 0) return null;
            return { id: id, text: text, stance: raw.stance,
                topicId: raw.topicId
                    ? String(raw.topicId).slice(0, 64) : null,
                at: raw.at || null };
        }
        function carrybackSynthesisText(themes) {
            var clean = (themes || [])
                .map(function (t) {
                    return normalizeCarrybackTheme(
                        Object.assign({ consented: true }, t));
                })
                .filter(Boolean);
            var lines = ["BREAKOUT SYNTHESIS — consent-based " +
                "carryback themes only, unattributed: no theme " +
                "belongs to a named person or subgroup, and a " +
                "subgroup that sent no theme is not represented " +
                "by silence. Minority themes are a minority " +
                "report; they stand beside convergence."];
            var heads = { convergence: "Convergence",
                divergence: "Divergence",
                minority: "Minority report" };
            CARRYBACK_STANCES.forEach(function (stance) {
                var mine = clean.filter(function (t) {
                    return t.stance === stance;
                });
                if (!mine.length) return;
                lines.push(heads[stance] + ":");
                mine.forEach(function (t) {
                    lines.push("- " + t.text);
                });
            });
            if (lines.length === 1) {
                lines.push("- No consented carryback themes yet; " +
                    "invite participants to write and share one " +
                    "rather than inferring what subgroups found.");
            }
            return lines.join("\n");
        }
        function normalizeDecisionList(raw) {
            return (Array.isArray(raw) ? raw : []).slice(0, 50)
                .map(function (item) {
                    if (!item) return null;
                    var text = String(item.text || "").trim()
                        .slice(0, 500);
                    var id = String(item.id || "").slice(0, 80);
                    if (!text || !id) return null;
                    var anon = !!item.anonymous;
                    var out = { id: id, text: text,
                        name: anon ? "a participant"
                            : String(item.name || "a participant")
                                .slice(0, 80),
                        anonymous: anon, at: item.at || null };
                    if (item.status) {
                        out.status = ["proposed", "accepted",
                            "declined"].indexOf(item.status) >= 0
                            ? item.status : "proposed";
                    }
                    return out;
                }).filter(Boolean);
        }
        function normalizeDecisionState(raw) {
            if (!raw) return null;
            var proposal = String(raw.proposal || "").trim()
                .slice(0, 1000);
            var id = String(raw.id || "").slice(0, 80);
            if (!proposal || !id) return null;
            var stage = DECISION_STAGES.indexOf(raw.stage) >= 0
                ? raw.stage : "clarifying";
            var owner = String(raw.owner || "").trim().slice(0, 80)
                || null;
            var revisit = String(raw.revisit || "").trim()
                .slice(0, 120) || null;
            if (stage === "decided" && (!owner || !revisit)) {
                stage = "amendments";
            }
            var reactions = {};
            DECISION_REACTIONS.forEach(function (k) {
                var n = raw.reactions && raw.reactions[k];
                reactions[k] = Number.isInteger(n) && n >= 0
                    ? Math.min(n, 10000) : 0;
            });
            return { id: id, proposal: proposal, stage: stage,
                owner: owner, revisit: revisit,
                reactions: reactions,
                clarifying: normalizeDecisionList(raw.clarifying),
                objections: normalizeDecisionList(raw.objections),
                amendments: normalizeDecisionList(raw.amendments),
                dissent: normalizeDecisionList(raw.dissent),
                at: raw.at || null };
        }
        function decisionStageAdvance(decision, stage) {
            if (!decision) return { ok: false,
                error: "no-open-decision" };
            if (DECISION_STAGES.indexOf(stage) < 0) {
                return { ok: false, error: "invalid-stage" };
            }
            var from = DECISION_STAGES.indexOf(decision.stage);
            var to = DECISION_STAGES.indexOf(stage);
            var open = decision.stage !== "decided" &&
                decision.stage !== "deferred";
            if (stage === "deferred") {
                return open ? { ok: true }
                    : { ok: false, error: "stage-out-of-order" };
            }
            if (to !== from + 1) {
                return { ok: false, error: "stage-out-of-order" };
            }
            if (stage === "decided" &&
                    (!decision.owner || !decision.revisit)) {
                return { ok: false,
                    error: "decided-needs-owner-revisit" };
            }
            return { ok: true };
        }
        function breakoutDecisionSnapshot(s) {
            return {
                seq: (s._bdSeq = (s._bdSeq || 0) + 1),
                themes: (s.carrybackThemes || []).map(function (t) {
                    return { id: t.id, text: t.text,
                        stance: t.stance, consented: true,
                        topic_id: t.topicId, at: t.at };
                }),
                decision: s.decisionState || null
            };
        }
        function relayBreakoutDecision() {
            var s = ui.session, m = ui.mcp;
            if (!s || s.role !== "host" || breakoutActive(s) ||
                !m || !m.bindingId || m.stopped || m.breakout) {
                return Promise.resolve(null);
            }
            return mcpPost({ action: "host_breakout_decision",
                binding_id: m.bindingId, room_id: m.bindingId,
                host_secret: m.hostSecret,
                breakout_decision: breakoutDecisionSnapshot(s)
            }).catch(function () { return null; });
        }
        function broadcastBreakoutDecision() {
            var s = ui.session;
            if (!s || s.role !== "host") return;
            s.post("breakout-decision", {
                themes: s.carrybackThemes || [],
                decision: s.decisionState || null
            }).catch(function (e) { sxErrLog("breakout-decision-broadcast", e); });
        }
        function breakoutDecisionChanged() {
            broadcastBreakoutDecision();
            relayBreakoutDecision();
            renderLive(true);
        }
        function applyCarrybackAsHost(msg) {
            var s = ui.session;
            if (!s || s.role !== "host" || breakoutActive(s)) return;
            var incoming = Array.isArray(msg && msg.themes)
                ? msg.themes : [msg];
            s.carrybackThemes = s.carrybackThemes || [];
            var added = false;
            incoming.slice(0, 20).forEach(function (raw) {
                var theme = normalizeCarrybackTheme(raw);
                if (!theme) return;
                if (s.carrybackThemes.some(function (t) {
                    return t.id === theme.id;
                })) return;
                if (s.carrybackThemes.length >= 100) return;
                s.carrybackThemes.push(theme);
                added = true;
            });
            if (added) breakoutDecisionChanged();
        }
        function recountDecisionReactions(s) {
            var counts = {};
            DECISION_REACTIONS.forEach(function (k) {
                counts[k] = 0;
            });
            Object.keys(s._decisionReactionSeats || {})
                .forEach(function (seatId) {
                    var k = s._decisionReactionSeats[seatId];
                    if (counts[k] !== undefined) counts[k]++;
                });
            if (s.decisionState) s.decisionState.reactions = counts;
        }
        function applyDecisionAsHost(seatId, msg) {
            var s = ui.session;
            if (!s || s.role !== "host" || !s.decisionState ||
                !msg || breakoutActive(s)) return;
            var member = s.members[seatId] || {};
            if (msg.kind === "reaction") {
                if (DECISION_REACTIONS.indexOf(msg.reaction) < 0) {
                    return;
                }
                s._decisionReactionSeats =
                    s._decisionReactionSeats || {};
                s._decisionReactionSeats[seatId] = msg.reaction;
                recountDecisionReactions(s);
                breakoutDecisionChanged();
                return;
            }
            var lists = { clarifying: "clarifying",
                objection: "objections", amendment: "amendments",
                dissent: "dissent" };
            var key = lists[msg.kind];
            if (!key) return;
            var text = String(msg.text || "").trim().slice(0, 500);
            var id = String(msg.id || "").slice(0, 80);
            if (!text || !id) return;
            var list = s.decisionState[key];
            if (list.some(function (x) { return x.id === id; })) {
                return;
            }
            var anon = !!msg.anonymous || !!member.veil;
            var entry = { id: id, text: text,
                name: anon ? "a participant"
                    : (member.name || "Guest"),
                anonymous: anon,
                at: new Date().toISOString() };
            if (key === "amendments") entry.status = "proposed";
            list.push(entry);
            breakoutDecisionChanged();
        }
        function sendSealedToHost(kind, payload) {
            var s = ui.session;
            if (!s || (s.role !== "host" && !s.admitted)) {
                status("Wait for host approval first.", true);
                return Promise.resolve({ ok: false });
            }
            var pub;
            try { pub = directPeer(s, s.hostId); }
            catch (_) { pub = null; }
            if (!pub) {
                status("Host phone not reachable yet.", true);
                return Promise.resolve({ ok: false });
            }
            return pairwiseKey(s.pair.privateKey, pub)
                .then(function (k) {
                    return s.post(kind, payload, s.hostId, k);
                }).then(function () { return { ok: true }; })
                .catch(function () {
                    status("Could not send.", true);
                    return { ok: false };
                });
        }
        /* Proximate feedback (Jason, 2026-12-21): theme buttons
           looked dead because every outcome went to the room
           status line at the card bottom, off-screen. Outcomes
           now also land in a status line directly under the
           buttons, and survive re-render via the session. */
        function themeStatus(msg, isError) {
            var s = ui.session;
            if (s) s._carrybackFeedback = { msg: msg, err: !!isError };
            var el = ui.root && ui.root.querySelector &&
                ui.root.querySelector("[data-carryback-feedback]");
            if (el) {
                el.textContent = msg;
                el.style.color = isError ? "#fca5a5" : "";
            }
            status(msg, isError);
        }
        function addCarrybackTheme(text, stance, consented) {
            var s = ui.session;
            text = String(text || "").trim().slice(0, 500);
            if (!text) {
                themeStatus("Write your theme in the box above first.", true);
                return Promise.resolve({ ok: false });
            }
            if (!consented) {
                themeStatus("Tick \u201cCarry this back\u201d first — " +
                    "nothing is carried back without your consent.", true);
                return Promise.resolve({ ok: false });
            }
            var theme = normalizeCarrybackTheme({
                id: randId("cb"), text: text, stance: stance,
                consented: true,
                topicId: s.focus ? s.focus.topicId : null,
                at: new Date().toISOString() });
            if (!theme) {
                themeStatus("Pick convergence, divergence, or " +
                    "minority.", true);
                return Promise.resolve({ ok: false });
            }
            s.myCarrybackThemes = s.myCarrybackThemes || [];
            s.myCarrybackThemes.push(theme);
            s._carrybackDraft = "";
            themeStatus(breakoutActive(s)
                ? "Theme saved on your phone. Share it when " +
                  "the whole room reconvenes."
                : "Theme saved. Share it to the whole room " +
                  "when ready.");
            renderLive(true);
            return Promise.resolve({ ok: true });
        }
        function shareCarrybackThemes() {
            var s = ui.session;
            var mine = (s.myCarrybackThemes || []).map(
                function (t) {
                    return Object.assign({ consented: true }, t);
                });
            if (!mine.length) {
                themeStatus("No theme saved yet — write one above and tap Save theme on my phone first.", true);
                return Promise.resolve({ ok: false });
            }
            if (breakoutActive(s)) {
                themeStatus("Saved. Themes cross back at reconvene, " +
                    "unattributed — share then.", true);
                return Promise.resolve({ ok: false });
            }
            if (s.role === "host") {
                applyCarrybackAsHost({ themes: mine });
                themeStatus("Your theme is in the synthesis, " +
                    "unattributed.");
                return Promise.resolve({ ok: true });
            }
            return sendSealedToHost("carryback",
                { themes: mine }).then(function (res) {
                    if (res.ok) {
                        themeStatus("Shared to the whole room, " +
                            "unattributed.");
                    }
                    return res;
                });
        }
        function sendDecisionInput(payload) {
            var s = ui.session;
            if (breakoutActive(s)) {
                status("Decisions are whole-room; they wait " +
                    "for reconvene.", true);
                return Promise.resolve({ ok: false });
            }
            if (s.role === "host") {
                applyDecisionAsHost(s.me, payload);
                return Promise.resolve({ ok: true });
            }
            return sendSealedToHost("decision", payload);
        }
        function proposeDecision(text, owner, revisit) {
            var s = ui.session;
            if (!s || s.role !== "host") {
                return Promise.resolve({ ok: false });
            }
            text = String(text || "").trim().slice(0, 1000);
            if (!text) {
                status("Write the proposal first.", true);
                return Promise.resolve({ ok: false });
            }
            s.decisionState = normalizeDecisionState({
                id: randId("dec"), proposal: text,
                stage: "clarifying",
                owner: String(owner || "").trim() || null,
                revisit: String(revisit || "").trim() || null,
                reactions: {}, clarifying: [], objections: [],
                amendments: [], dissent: [],
                at: new Date().toISOString() });
            s._decisionReactionSeats = {};
            status("Decision opened: clarifying questions first.");
            breakoutDecisionChanged();
            return Promise.resolve({ ok: true });
        }
        function advanceDecisionStage(stage) {
            var s = ui.session;
            if (!s || s.role !== "host" || !s.decisionState) {
                return Promise.resolve({ ok: false });
            }
            var check = decisionStageAdvance(s.decisionState,
                stage);
            if (!check.ok) {
                status(check.error ===
                    "decided-needs-owner-revisit"
                    ? "Decided needs an owner and a revisit " +
                      "point first."
                    : "Stages run in order: clarifying, " +
                      "reactions, objections, amendments, then " +
                      "decided or deferred.", true);
                return Promise.resolve({ ok: false });
            }
            s.decisionState.stage = stage;
            status("Decision stage: " + stage + ".");
            breakoutDecisionChanged();
            return Promise.resolve({ ok: true });
        }
        function applyDecisionUpdateAsHost(ev) {
            var s = ui.session;
            if (!s || s.role !== "host" || !ev ||
                breakoutActive(s)) {
                return Promise.resolve({ ok: false,
                    error: "breakout-decision" });
            }
            if (ev.action === "propose_decision") {
                return proposeDecision(ev.text, ev.owner,
                    ev.revisit).then(function (res) {
                        return res.ok ? res
                            : { ok: false, error: "proposal" };
                    });
            }
            if (ev.action === "propose_amendment") {
                if (!s.decisionState) {
                    return Promise.resolve({ ok: false,
                        error: "no-open-decision" });
                }
                var text = String(ev.text || "").trim()
                    .slice(0, 500);
                if (!text) {
                    return Promise.resolve({ ok: false,
                        error: "amendment" });
                }
                s.decisionState.amendments.push({
                    id: randId("amd"), text: text,
                    name: "facilitator proposal",
                    anonymous: false, status: "proposed",
                    at: new Date().toISOString() });
                breakoutDecisionChanged();
                return Promise.resolve({ ok: true });
            }
            if (ev.action === "advance_stage") {
                return advanceDecisionStage(ev.stage)
                    .then(function (res) {
                        return res.ok ? res
                            : { ok: false, error: "stage" };
                    });
            }
            return Promise.resolve({ ok: false,
                error: "decision-action" });
        }
        function breakoutDecisionHtml(s, part, zone) {
            if (s.role !== "host" && !s.admitted) return "";
            var themes = s.carrybackThemes || [];
            var heads = { convergence: "Convergence",
                divergence: "Divergence",
                minority: "Minority report" };
            var themeHtml = CARRYBACK_STANCES.map(
                function (stance) {
                    var mine = themes.filter(function (t) {
                        return t.stance === stance;
                    });
                    if (!mine.length) return "";
                    return "<p class=\"safety-hint\"><strong>" +
                        heads[stance] + "</strong></p>" +
                        "<ul class=\"gw-link-log\" " +
                        "data-carryback-" + stance + ">" +
                        mine.map(function (t) {
                            return "<li>" + esc(t.text) + "</li>";
                        }).join("") + "</ul>";
                }).join("");
            var myHtml = (s.myCarrybackThemes || []).map(
                function (t) {
                    return "<li>Your theme [" + esc(t.stance) +
                        "]: " + esc(t.text) + "</li>";
                }).join("");
            var html = "<p class=\"safety-hint\">" +
                '<strong tabindex="0" data-ui-tooltip="Only ' +
                "themes a participant consented to carry " +
                "back, with no name or subgroup attached. " +
                'Minority themes stand as a minority report." aria-label="' +
                "Breakout synthesis: only themes a " +
                "participant consented to carry back, with " +
                "no name or subgroup attached. Minority " +
                'themes stand as a minority report.">Breakout synthesis</strong>' +
                "</p>" + (zone === "entry" ? "" : themeHtml +
                (myHtml ? "<ul class=\"gw-link-log\">" + myHtml +
                    "</ul>" : "") +
                (themeHtml || myHtml ? "" :
                '<p class="safety-hint">No carryback themes yet.</p>')) +
                (zone === "history" ? "" :
                '<div data-carryback-form>' +
                '<p class="safety-hint"><strong tabindex="0" ' +
                'data-ui-tooltip="A theme is one point from your ' +
                'breakout, in your own words, that you choose to ' +
                'carry back to the whole room when everyone ' +
                'reconvenes. It is shared with no name and no ' +
                'subgroup attached. Saving keeps it on your phone ' +
                'only; sharing sends it to the whole room." ' +
                'aria-label="Carryback theme: one point from your ' +
                'breakout, in your own words, carried back to the ' +
                'whole room unattributed. Saving keeps it on your ' +
                'phone; sharing sends it.">Carryback theme</strong> ' +
                '— a point to bring back to the whole room</p>' +
                "<label class=\"safety-hint\">Your theme" +
                "<textarea data-carryback-text rows=\"2\" " +
                "maxlength=\"500\" style=\"width:100%\" " +
                "placeholder=\"One point from the breakout, in " +
                "your words\" aria-label=\"Your carryback theme\">" +
                esc(s._carrybackDraft || "") + "</textarea></label>" +
                "<div class=\"safety-row\">" +
                "<select data-carryback-stance " +
                "data-ui-tooltip=\"How this theme sits with the " +
                "room: convergence = we agree, divergence = we " +
                "differ, minority = a view few hold that should " +
                "still be heard. You tag it yourself.\" " +
                "aria-label=\"Theme stance: convergence, " +
                "divergence, or minority view\">" +
                "<option value=\"convergence\">Convergence — we agree" +
                "</option>" +
                "<option value=\"divergence\">Divergence — we differ" +
                "</option>" +
                "<option value=\"minority\">Minority view" +
                "</option></select>" +
                "<label class=\"safety-hint\" " +
                "data-ui-tooltip=\"Consent: only ticked themes are " +
                "carried back, and they arrive with no name and " +
                "no subgroup attached.\">" +
                "<input type=\"checkbox\" " +
                "data-carryback-consent> Carry this back to " +
                "the whole room, unattributed</label></div>" +
                "<div class=\"safety-row\">" +
                "<button type=\"button\" class=\"action-btn\" " +
                "data-ui-tooltip=\"Save this theme on your phone " +
                "only. Nothing is sent yet; share it when the " +
                "whole room reconvenes.\" " +
                "data-carryback-add>Save theme on my phone</button> " +
                "<button type=\"button\" class=\"action-btn\" " +
                "data-ui-tooltip=\"Send your saved themes to the " +
                "whole room synthesis, with no name and no " +
                "subgroup attached. Minority themes stand as a " +
                "minority report.\" " +
                "data-carryback-share>Share my themes to the " +
                "whole room</button></div>" +
                '<p class="safety-status" role="status" ' +
                'data-carryback-feedback' +
                (s._carrybackFeedback && s._carrybackFeedback.err
                    ? ' style="color:#fca5a5"' : "") + ">" +
                esc(s._carrybackFeedback
                    ? s._carrybackFeedback.msg : "") + "</p></div>");
            if (part === "carryback") return html;
            var d = s.decisionState;
            html = part === "decision" ? "" : html;
            html += "<p class=\"safety-hint\">" +
                '<strong tabindex="0" data-ui-tooltip="' +
                "Proposal, clarifying questions, reactions, " +
                "objections, amendments, then decided with " +
                "an owner and revisit point, or deferred. " +
                'Dissent stays attached." aria-label="Decision: proposal, ' +
                "clarifying questions, reactions, " +
                "objections, amendments, then decided with " +
                "an owner and revisit point, or deferred. " +
                'Dissent stays attached.">Decision</strong></p>';
            if (!d && zone === "history")
                html += '<p class="safety-hint">No decision open yet.</p>';
            if (d) {
                var total = DECISION_REACTIONS.reduce(
                    function (n, k) {
                        return n + (d.reactions[k] || 0);
                    }, 0);
                var reactionText = admittedCount(s) < 5
                    ? total + " reaction(s) recorded " +
                      "(breakdown withheld in a small room)"
                    : "support " + d.reactions.support +
                      " · can live with " +
                      d.reactions.can_live_with + " · object " +
                      d.reactions.object +
                      " · need clarification " +
                      d.reactions.need_clarification;
                var listHtml = function (label, list) {
                    if (!list.length) return "";
                    return "<p class=\"safety-hint\"><strong>" +
                        label + "</strong></p>" +
                        "<ul class=\"gw-link-log\">" +
                        list.map(function (x) {
                            return "<li>" + esc(x.text) + " — " +
                                esc(x.name) + "</li>";
                        }).join("") + "</ul>";
                };
                html += (zone === "entry" ? "" :
                    "<p class=\"safety-hint\" " +
                    "data-decision-proposal>[" + esc(d.stage) +
                    "] " + esc(d.proposal) + "<br>Owner: " +
                    esc(d.owner || "unset") + " · Revisit: " +
                    esc(d.revisit || "unset") + "<br>Reactions: " +
                    esc(reactionText) + "</p>" +
                    listHtml("Clarifying questions", d.clarifying) +
                    listHtml("Objections", d.objections) +
                    listHtml("Amendments", d.amendments) +
                    listHtml("Dissent / minority report",
                        d.dissent)) +
                    (zone === "history" ? "" :
                    "<div class=\"safety-row\">" +
                    DECISION_REACTIONS.map(function (k) {
                        return "<button type=\"button\" " +
                            "class=\"action-btn\" " +
                            "data-decision-reaction=\"" + k +
                            "\">" + k.replace(/_/g, " ") +
                            "</button>";
                    }).join(" ") + "</div>" +
                    "<textarea data-decision-input-text " +
                    "rows=\"2\" maxlength=\"500\" " +
                    "style=\"width:100%\" placeholder=\"" +
                    "Clarifying question, objection, amendment, " +
                    "or dissent\" aria-label=\"Decision input\">" +
                    "</textarea>" +
                    "<div class=\"safety-row\">" +
                    "<select data-decision-input-kind " +
                    "aria-label=\"Decision input kind\">" +
                    "<option value=\"clarifying\">Clarifying " +
                    "question</option>" +
                    "<option value=\"objection\">Objection" +
                    "</option>" +
                    "<option value=\"amendment\">Amendment" +
                    "</option>" +
                    "<option value=\"dissent\">Dissent" +
                    "</option></select>" +
                    "<label class=\"safety-hint\">" +
                    "<input type=\"checkbox\" " +
                    "data-decision-anonymous> Anonymous" +
                    "</label>" +
                    "<button type=\"button\" " +
                    "class=\"action-btn\" " +
                    "data-decision-input-send>Add</button>" +
                    "</div>");
                if (s.role === "host" && zone !== "history") {
                    var next = DECISION_STAGES[
                        DECISION_STAGES.indexOf(d.stage) + 1];
                    html += "<div class=\"safety-row\">" +
                        "<input data-decision-owner " +
                        "placeholder=\"Owner\" value=\"" +
                        esc(d.owner || "") + "\"> " +
                        "<input data-decision-revisit " +
                        "placeholder=\"Revisit when\" value=\"" +
                        esc(d.revisit || "") + "\"> " +
                        "<button type=\"button\" " +
                        "class=\"action-btn\" " +
                        "data-decision-owner-save>Save owner / " +
                        "revisit</button></div>" +
                        "<div class=\"safety-row\">" +
                        (next && next !== "deferred"
                            ? "<button type=\"button\" " +
                              "class=\"action-btn\" " +
                              "data-decision-advance=\"" + next +
                              "\">Advance to " + next +
                              "</button> " : "") +
                        "<button type=\"button\" " +
                        "class=\"action-btn\" " +
                        "data-decision-advance=\"deferred\">" +
                        "Defer</button></div>";
                }
            }
            if (s.role === "host" && zone !== "history") {
                html += "<textarea data-decision-proposal-text " +
                    "rows=\"2\" maxlength=\"1000\" " +
                    "style=\"width:100%\" placeholder=\"" +
                    "New decision proposal\" aria-label=\"" +
                    "Decision proposal\"></textarea>" +
                    "<div class=\"safety-row\">" +
                    "<input data-decision-new-owner " +
                    "placeholder=\"Owner\"> " +
                    "<input data-decision-new-revisit " +
                    "placeholder=\"Revisit when\"> " +
                    "<button type=\"button\" " +
                    "class=\"action-btn\" data-decision-propose>" +
                    "Open decision</button></div>";
            }
            return html;
        }

        return {
            CARRYBACK_STANCES: CARRYBACK_STANCES,
            DECISION_STAGES: DECISION_STAGES,
            DECISION_REACTIONS: DECISION_REACTIONS,
            normalizeCarrybackTheme: normalizeCarrybackTheme,
            carrybackSynthesisText: carrybackSynthesisText,
            normalizeDecisionList: normalizeDecisionList,
            normalizeDecisionState: normalizeDecisionState,
            decisionStageAdvance: decisionStageAdvance,
            breakoutDecisionSnapshot: breakoutDecisionSnapshot,
            relayBreakoutDecision: relayBreakoutDecision,
            broadcastBreakoutDecision: broadcastBreakoutDecision,
            breakoutDecisionChanged: breakoutDecisionChanged,
            applyCarrybackAsHost: applyCarrybackAsHost,
            recountDecisionReactions: recountDecisionReactions,
            applyDecisionAsHost: applyDecisionAsHost,
            sendSealedToHost: sendSealedToHost,
            addCarrybackTheme: addCarrybackTheme,
            shareCarrybackThemes: shareCarrybackThemes,
            sendDecisionInput: sendDecisionInput,
            proposeDecision: proposeDecision,
            advanceDecisionStage: advanceDecisionStage,
            applyDecisionUpdateAsHost: applyDecisionUpdateAsHost,
            breakoutDecisionHtml: breakoutDecisionHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_SYNTHESIS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_SYNTHESIS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
