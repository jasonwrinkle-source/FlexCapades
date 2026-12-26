/* ================================================================
   10h24-sentinel-group-overlay-render.js — Session room, Phase 3 UI
   render seam (Group overlay panel, 2026-12-22): group-shared positions overlay
   (flatten/build/topic html/summary tip/panel update)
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
        var sanitizeRatingForSteward = deps.sanitizeRatingForSteward;
        var flankLabels = deps.flankLabels;
        var agendaTopicIds = deps.agendaTopicIds;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var shareScopeAllows = deps.shareScopeAllows;
        var ownSharedRatings = deps.ownSharedRatings;
        var topicLabel = deps.topicLabel;

    function flattenRatingLeaves(rating, labels) {
        var clean = sanitizeRatingForSteward(rating);
        var leaves = [];
        function walk(value, path) {
            if (typeof value === "number" && Number.isFinite(value)) {
                leaves.push({ path: path.join(" · "), value: value });
                return;
            }
            if (!value || typeof value !== "object") return;
            Object.keys(value).sort().forEach(function (k) {
                var label = k === "a" ? labels[0] : k === "b" ? labels[1] :
                    k === "give" ? "Give" : k === "receive" ? "Receive" :
                    k === "advocacy" ? labels[0] : k === "receptivity" ? labels[1] : k;
                walk(value[k], path.concat([label]));
            });
        }
        walk(clean, []);
        return leaves;
    }
    function buildGroupOverlay(s) {
        if (!s) return { contributors: 0, topics: [] };
        var labels = flankLabels();
        var topicIds = agendaTopicIds(s);
        if (s.focus && s.focus.topicId && topicIds.indexOf(s.focus.topicId) < 0) {
            topicIds.push(s.focus.topicId);
        }
        var eligible = Object.keys(s.members || {}).map(function (id) {
            return { id: id, member: s.members[id] };
        }).filter(function (x) {
            if (!x.member || !x.member.admitted || x.member.veil) return false;
            var consent = normalizeShareConsent(
                x.id === s.me ? s.share : x.member.share, s.info);
            return !consent.veiled && consent.audience === "group";
        });
        var own = {};
        var ownConsent = normalizeShareConsent(s.share, s.info);
        if (!s.veil && ownConsent.audience === "group" && !ownConsent.veiled) {
            try { own = ownSharedRatings(s, ownConsent) || {}; } catch (e) { own = {}; }
        }
        var topics = topicIds.map(function (tid) {
            var byPath = {}, contributors = {};
            eligible.forEach(function (x) {
                var consent = normalizeShareConsent(
                    x.id === s.me ? s.share : x.member.share, s.info);
                if (!shareScopeAllows(s, consent, tid)) return;
                var rating = x.id === s.me && own[tid] != null ? own[tid] :
                    (x.member.ratings ? x.member.ratings[tid] : null);
                if (rating == null) return;
                var leaves = flattenRatingLeaves(rating, labels);
                if (!leaves.length) return;
                contributors[x.id] = true;
                leaves.forEach(function (leaf) {
                    byPath[leaf.path] = byPath[leaf.path] || [];
                    byPath[leaf.path].push(leaf.value);
                });
            });
            return {
                topicId: tid,
                label: topicLabel(tid),
                contributors: Object.keys(contributors).length,
                series: Object.keys(byPath).sort().map(function (path) {
                    var values = byPath[path].slice().sort(function (a, b) { return a - b; });
                    var sum = values.reduce(function (a, b) { return a + b; }, 0);
                    return { path: path, values: values, n: values.length,
                        mean: Math.round((sum / values.length) * 10) / 10,
                        min: values[0], max: values[values.length - 1] };
                })
            };
        });
        return { contributors: eligible.length, topics: topics };
    }
    function groupOverlayTopicHtml(topic) {
        if (!topic || !topic.series.length) {
            return '<p class="safety-hint" tabindex="0" ' +
                'data-ui-tooltip="Private, host-only and ' +
                'Veiled ratings never enter the overlay." ' +
                'aria-label="No group-shared positions on ' +
                esc(topic ? topic.label : "this topic") +
                " yet. Private, host-only and Veiled " +
                'ratings never enter the overlay.">' +
                "No group-shared positions on " +
                esc(topic ? topic.label : "this topic") +
                " yet.</p>";
        }
        /* Multi-pole topics (Jason, 2026-12-25): the radar and
           its intensity controls are the surface. The per-pole
           advocacy/receptivity readout rows below the widget
           (~16 lines on a 4-pole topic once mirrored leaves
           flatten) have no control surface and only duplicate
           the graphic, so they are not rendered. The overlay
           header and contributor count stay. Detection: three
           or more distinct pole leaves under the flanks. */
        var poleNames = {};
        topic.series.forEach(function (series) {
            var parts = String(series.path || "").split(" · ");
            var leaf = parts[parts.length - 1];
            if (parts.length > 1 && leaf !== "intensity" &&
                leaf !== "line") poleNames[leaf] = true;
        });
        var multiPole = Object.keys(poleNames).length >= 3;
        var topicTip = topic.label + ": " + topic.contributors +
            " group-shared position" +
            (topic.contributors === 1 ? "" : "s") +
            " from people who opted in to group sharing. " +
            (multiPole
                ? "Per-pole rows are not listed under a " +
                  "multi-pole widget; the graphic is the readout. "
                : "Each row is one pole/flank: dots are individual " +
                  "positions, the tick is their mean, spread is " +
                  "lowest to highest. ") +
            "No reasons are shown here, " +
            "and opening this changes nothing.";
        var html = '<p class="safety-hint" style="margin:4px 0" ' +
            'tabindex="0" data-ui-tooltip="' + esc(topicTip) +
            '" aria-label="' + esc(topicTip) + '"><strong>' +
            esc(topic.label) + '</strong> · ' + topic.contributors +
            ' group-shared position' + (topic.contributors === 1 ? "" : "s") + '</p>';
        if (multiPole) return html;
        topic.series.forEach(function (series) {
            var lo = series.values.every(function (v) { return v >= 0; }) ? 0 : -100;
            var pct = function (v) {
                return Math.max(0, Math.min(100, ((v - lo) / (100 - lo)) * 100));
            };
            var seriesTip = series.path + " on " + topic.label +
                ": " + series.n + " group-shared position" +
                (series.n === 1 ? "" : "s") + ", mean intensity " +
                series.mean + ", spread " + series.min +
                " to " + series.max + " on the " +
                (lo === 0 ? "0 to 100" : "-100 to 100") +
                " scale for this pole/flank. Dots are " +
                "individual positions (no names), the tick " +
                "is the mean; missing means no position, " +
                "never neutral. Reasons are not shown.";
            html += '<div data-room-overlay-series="' + esc(series.path) +
                '" tabindex="0" data-ui-tooltip="' +
                esc(seriesTip) + '" aria-label="' +
                esc(seriesTip) +
                '" style="margin:6px 0"><div class="safety-hint" style="display:flex;justify-content:space-between;gap:8px"><span>' +
                esc(series.path) + '</span><span>n=' + series.n + ' · mean ' + series.mean +
                ' · spread ' + series.min + '… ' + series.max + '</span></div>' +
                '<div role="img" aria-label="' + esc(series.path + ": " + series.n +
                    " positions, mean " + series.mean + ", spread " + series.min + " to " + series.max) +
                '" style="position:relative;height:14px;border:1px solid #334155;border-radius:999px;background:rgba(148,163,184,.14)">' +
                '<span style="position:absolute;left:' + pct(series.mean) +
                '%;top:-2px;width:2px;height:16px;background:#38bdf8" title="Mean"></span>' +
                series.values.map(function (v) {
                    return '<span style="position:absolute;left:calc(' + pct(v) +
                        '% - 4px);top:3px;width:8px;height:8px;border-radius:50%;background:#facc15;opacity:.9"></span>';
                }).join("") + '</div></div>';
        });
        return html;
    }
    function groupPositionsSummaryTip(rest) {
        var populated = rest.filter(function (t) {
            return t.series && t.series.length;
        });
        var positions = populated.reduce(function (a, t) {
            return a + (t.contributors || 0);
        }, 0);
        var means = [], lows = [], highs = [];
        populated.forEach(function (t) {
            t.series.forEach(function (series) {
                means.push(series.mean);
                lows.push(series.min);
                highs.push(series.max);
            });
        });
        var tip = "Group positions on other topics: " +
            populated.length + " of " + rest.length +
            " other topics have group-shared positions, " +
            positions + " position" +
            (positions === 1 ? "" : "s") + " in the poll";
        if (means.length) {
            tip += "; row means " +
                Math.min.apply(null, means) + " to " +
                Math.max.apply(null, means) +
                ", spread " + Math.min.apply(null, lows) +
                " to " + Math.max.apply(null, highs);
        }
        return tip + ". Group-shared opt-ins only; private, " +
            "host-only and Veiled excluded. No reasons are " +
            "shown, and opening this changes nothing — " +
            "no topic moves.";
    }
    function groupOverlayHtml(s) {
        if (!s || (s.role !== "host" && !s.admitted)) return "";
        var overlay = buildGroupOverlay(s);
        var currentId = s.focus ? s.focus.topicId :
            (s.step >= 0 && s.questions[s.step] ? s.questions[s.step].id : null);
        var current = overlay.topics.filter(function (t) {
            return t.topicId === currentId;
        })[0] || overlay.topics[0] || null;
        var rest = overlay.topics.filter(function (t) {
            return !current || t.topicId !== current.topicId;
        });
        return '<section data-room-group-overlay aria-label="Group overlay" ' +
            'style="border:1px solid #1e293b;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint" style="margin-top:0"><strong data-ui-tooltip="Group-shared opt-ins only; private, host-only and Veiled excluded.">Group overlay</strong> · ' +
            overlay.contributors + ' sharing with the group</p>' +
            (current ? groupOverlayTopicHtml(current)
                : '<p class="safety-hint">No agenda topic yet.</p>') +
            (rest.length
                ? '<details data-room-overlay-all>' +
                  '<summary tabindex="0" data-ui-tooltip="' +
                  esc(groupPositionsSummaryTip(rest)) +
                  '" aria-label="' +
                  esc(groupPositionsSummaryTip(rest)) +
                  '">Group positions on other topics</summary>' +
                  rest.map(groupOverlayTopicHtml).join("") +
                  '</details>'
                : "") +
            '</section>';
    }
    function updateGroupOverlayPanel() {
        var s = ui.session;
        if (!s || !ui.root) return;
        var panel = ui.root.querySelector("[data-room-group-overlay]");
        if (!panel) return;
        var wasOpen = !!(panel.querySelector("[data-room-overlay-all]") &&
            panel.querySelector("[data-room-overlay-all]").open);
        var wrap = document.createElement("div");
        wrap.innerHTML = groupOverlayHtml(s);
        if (!wrap.firstElementChild) return;
        panel.replaceWith(wrap.firstElementChild);
        var details = ui.root.querySelector("[data-room-overlay-all]");
        if (details && wasOpen) details.open = true;
    }
        return {
            flattenRatingLeaves: flattenRatingLeaves,
            buildGroupOverlay: buildGroupOverlay,
            groupOverlayTopicHtml: groupOverlayTopicHtml,
            groupPositionsSummaryTip: groupPositionsSummaryTip,
            groupOverlayHtml: groupOverlayHtml,
            updateGroupOverlayPanel: updateGroupOverlayPanel
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_GROUP_OVERLAY_RENDER = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_GROUP_OVERLAY_RENDER = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
