        // --- Cross Slider: the pair-topic control (2026-11-24) ---
        // Ported from the ruled mockup (ts-spaces/cross-slider-mockup).
        // One long line, two pucks on it (owner ruling 2026-12-12,
        // superseding the two close-spaced lines): sxMountCrossPair
        // overlays the two flank instances on a single shared line,
        // the settled widget-library form. The giving flank
        // (give on the classic skin, advocacy on stance skins) is a
        // filled disc, the receiving flank (receive / receptivity) an
        // open ring with a hollow transparent centre.
        // Puck position along the line is the leaning; drag up/down and
        // the same puck rides a vertical appetite arm that overlays the
        // other line and reserves no layout space. Puck colour is the
        // appetite on the app's own interest scale (zi). Drag a puck
        // off either end of the line and release to unrate that flank
        // — the unrate is implied by the action, not spelled out: there
        // are no "off" labels and no faded run-off extensions at the
        // ends (2026-11-25). The unrated puck ghosts charcoal at the
        // centre of its own line, never at an end. Vertical travel
        // never unrates, not even into aversion.
        //
        // Scale note: the app stores leanings signed (-100..+100) and
        // the line shows them as 0..100 (lean = (appLean + 100) / 2),
        // so "Lean out" is the left end (-100) and "Lean in" the right
        // (+100). Appetite is the per-flank (n+1)th number, -100..+100,
        // stored per flank as <flank>Intensity (giveIntensity /
        // receiveIntensity on the classic skin, advocacyIntensity /
        // receptivityIntensity on stance skins) and read stored-first,
        // derived only when missing (the derivation is
        // the signed strongest holding of the single flank value --
        // the leaning itself). The 2D switchbox canvas this replaces
        // coupled both flanks into one drag, coloured by leaning, and
        // had no appetite dimension at all.
        function sxCrossClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
        function sxCrossLeanToPct(lean) { return (sxCrossClamp(Number(lean) || 0, -100, 100) + 100) / 2; }
        function sxCrossPctToLean(pct) { return sxCrossClamp(Math.round(pct * 2 - 100), -100, 100); }
        function sxCrossColor(app) {
            if (typeof sxInterestColor === "function") return sxInterestColor(app);
            var v = Number(app) || 0, n = Math.min(1, Math.abs(v) / 100);
            var a = [215, 189, 85], b = v > 0 ? [61, 168, 116] : [189, 79, 81];
            return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * n) + "," + Math.round(a[1] + (b[1] - a[1]) * n) + "," + Math.round(a[2] + (b[2] - a[2]) * n) + ")";
        }
        // Read one flank from a parsed record (ca): { lean, app } or
        // null when the flank is unrated. Appetite is the stored
        // per-flank intensity first; without one it derives from the
        // leaning, the way sxPlacementIntensity derives a missing
        // placement intensity (signed strongest holding).
        // A placement flank (stance skins, and classic n-pole topics)
        // stores one OBJECT per flank -- {poleA, poleB, intensity} --
        // not a single number, so Number(rec[dir]) is NaN and reads 0.
        // With keys (the shape's two pole keys) the leaning is the
        // spectrum position between the poles: (v1 - v0) / 2, so
        // keys[0] sits on the LEFT (-100) and keys[1] sits on the
        // RIGHT (+100), matching trilinear-line and hovertip order.
        // Appetite is the placement's stored intensity.
        function sxCrossFlankState(rec, dir, keys) {
            if (!rec || !rec[dir + "Known"]) return null;
            if (keys && keys.length >= 2 && rec[dir] && typeof rec[dir] === "object") {
                var v0 = Number(rec[dir][keys[0]]) || 0, v1 = Number(rec[dir][keys[1]]) || 0;
                var lean = sxCrossClamp(Math.round((v1 - v0) / 2), -100, 100);
                var app = null, appKnown = false;
                // Deliberate appetite only when intensity was stored
                // on the placement itself. The decode mirror marks a
                // DERIVED intensity known too, so dirIntensityKnown
                // cannot tell deliberate from derived -- and treating
                // derived as deliberate froze the puck colour at the
                // first small value of a horizontal set (2026-12-13).
                if (Number.isFinite(Number(rec[dir].intensity))) { app = sxCrossClamp(Number(rec[dir].intensity), -100, 100); appKnown = true; }
                else if (typeof sxSignedIntensity === "function") app = sxCrossClamp(sxSignedIntensity([lean]), -100, 100);
                else app = lean;
                return { lean: lean, app: app, appKnown: appKnown };
            }
            var lean = sxCrossClamp(Number(rec[dir]) || 0, -100, 100);
            var app = null, appKnown = false;
            if (rec[dir + "IntensityKnown"] && Number.isFinite(Number(rec[dir + "Intensity"]))) { app = sxCrossClamp(Number(rec[dir + "Intensity"]), -100, 100); appKnown = true; }
            else if (typeof sxSignedIntensity === "function") app = sxCrossClamp(sxSignedIntensity([lean]), -100, 100);
            else app = lean;
            return { lean: lean, app: app, appKnown: appKnown };
        }
        // Write one flank through the flat setters. A null value clears
        // the flank: leaning and its stored appetite both go, so a
        // slide-off unrate leaves no orphan intensity behind.
        // A placement flank (keys + a dual-placement topic) writes
        // through the placement persister, not the flat setters: the
        // flat setter would store a bare number under the flank key and
        // destroy the per-pole placement object on re-read. The write
        // preserves the placement's common level -- c = (v0 + v1) / 2 --
        // and moves only the spectrum position (left = keys[0],
        // right = keys[1]), so a drag never silently drops how much
        // the user holds both poles.
        function sxCrossWriteFlank(topicId, dir, value, profileId, keys) {
            if (!topicId) return;
            var isPlacement = !!(keys && keys.length >= 2 && typeof sxDualPlacements === "function" && sxDualPlacements(topicId));
            if (value === null || value === undefined) {
                if (isPlacement && typeof sxClearAdvocacyReceptivity === "function") { sxClearAdvocacyReceptivity(topicId, dir, profileId || null); return; }
                if (typeof sxClearTopicRating === "function") { sxClearTopicRating(topicId, dir, !1, profileId || null); sxClearTopicRating(topicId, dir + "Intensity", !1, profileId || null); }
                return;
            }
            var lean = sxCrossClamp(Math.round(Number(value.lean) || 0), -100, 100);
            var app = sxCrossClamp(Math.round(Number(value.app) || 0), -100, 100);
            if (isPlacement && typeof sxPersistAdvocacyReceptivity === "function" && typeof sxDecodeTopicStance === "function") {
                var cur = null;
                try { cur = sxDecodeTopicStance(topicId, profileId || null); } catch (err) { cur = null; }
                var placement = cur && cur[dir] && typeof cur[dir] === "object" ? cur[dir] : null;
                var c0 = placement ? (Number(placement[keys[0]]) || 0) : 0;
                var c1 = placement ? (Number(placement[keys[1]]) || 0) : 0;
                var common = (c0 + c1) / 2;
                var vals = {};
                vals[keys[0]] = sxCrossClamp(Math.round(common - lean), -100, 100);
                vals[keys[1]] = sxCrossClamp(Math.round(common + lean), -100, 100);
                // Derived appetite (appKnown false) is not stored:
                // storing it froze puck colour at the first value
                // of a horizontal set. Absent intensity re-derives
                // from the leaning on every read, live and reload.
                sxPersistAdvocacyReceptivity(topicId, dir, vals, value.appKnown === false ? null : app, profileId || null);
                return;
            }
            if (typeof sxStoreFlankRating !== "function") return;
            sxStoreFlankRating(topicId, dir, lean, !1, profileId || null);
            if (value.appKnown === false) { if (typeof sxClearTopicRating === "function") sxClearTopicRating(topicId, dir + "Intensity", !1, profileId || null); }
            else sxStoreFlankRating(topicId, dir + "Intensity", app, !1, profileId || null);
        }

        // --- Trilinear-line topics wear the cross slider too
        // (2026-12-12, owner order). A line topic stores ONE scalar
        // per flank -- {line, intensity} on the advocacy /
        // receptivity placement (stance skins), or a flat "line"
        // (classic). The puck position is that scalar (left pole
        // -100, centre pole 0, right pole +100); the vertical arm
        // is the placement intensity, the same number the detached
        // vertical slider used to write. No format change: reads
        // and writes go through the placement persister exactly as
        // sxCommitLinePlacement did, preserving any extra keys.
        function sxCrossLineFlankState(rec, dir) {
            if (!rec) return null;
            var bag = rec[dir];
            if (bag && typeof bag === "object" && Number.isFinite(Number(bag.line))) {
                var lean = sxCrossClamp(Math.round(Number(bag.line)), -100, 100);
                var app = null, appKnown = false;
                if (Number.isFinite(Number(bag.intensity))) { app = sxCrossClamp(Math.round(Number(bag.intensity)), -100, 100); appKnown = true; }
                else app = lean;
                return { lean: lean, app: app, appKnown: appKnown };
            }
            if (dir === "give" && rec.lineKnown && Number.isFinite(Number(rec.line))) {
                var flatLean = sxCrossClamp(Math.round(Number(rec.line)), -100, 100);
                var flatKnown = Boolean(rec.intensityKnown && Number.isFinite(Number(rec.intensity)));
                var flatApp = flatKnown ? sxCrossClamp(Math.round(Number(rec.intensity)), -100, 100) : flatLean;
                return { lean: flatLean, app: flatApp, appKnown: flatKnown };
            }
            return null;
        }
        function sxCrossWriteLineFlank(topicId, dir, value, profileId) {
            if (!topicId) return;
            var dual = typeof sxDualPlacements === "function" && sxDualPlacements(topicId);
            if (value === null || value === undefined) {
                if (dual && typeof sxClearAdvocacyReceptivity === "function") { sxClearAdvocacyReceptivity(topicId, dir, profileId || null); return; }
                if (typeof sxClearTopicRating === "function") { sxClearTopicRating(topicId, "line", !1, profileId || null); sxClearTopicRating(topicId, "intensity", !1, profileId || null); }
                return;
            }
            var lean = sxCrossClamp(Math.round(Number(value.lean) || 0), -100, 100);
            var app = sxCrossClamp(Math.round(Number(value.app) || 0), -100, 100);
            if (dual && typeof sxWritePlacement === "function") {
                var extra = {};
                try {
                    var rec = typeof sxDecodeTopicStance === "function" ? sxDecodeTopicStance(topicId, profileId || null) : null;
                    var bag = rec && rec[dir] && typeof rec[dir] === "object" ? rec[dir] : null;
                    if (bag) Object.keys(bag).forEach(function (k) { if (k !== "line" && k !== "intensity" && k !== "known") extra[k] = bag[k]; });
                } catch (err) { extra = {}; }
                extra.line = lean;
                if (value.appKnown !== false) extra.intensity = app;
                sxWritePlacement(topicId, dir, extra, profileId || null);
                return;
            }
            if (typeof sxStoreFlankRating !== "function") return;
            sxStoreFlankRating(topicId, "line", lean, !1, profileId || null);
            if (value.appKnown === false) { if (typeof sxClearTopicRating === "function") sxClearTopicRating(topicId, "intensity", !1, profileId || null); }
            else sxStoreFlankRating(topicId, "intensity", app, !1, profileId || null);
        }
        // Header/scale labels for a line topic: Advocacy disc +
        // Receptivity ring spanning left pole .. right pole, centre
        // pole named at the middle when the line has exactly three.
        function sxCrossLineConfigFor(topicId, shape) {
            var dual = typeof sxDualPlacements === "function" && sxDualPlacements(topicId);
            var labels = (shape && shape.labels) || [];
            var poleKeys = (shape && shape.poleKeys) || (shape && shape.keys) || [];
            var last = Math.max(0, labels.length - 1);
            return {
                stance: dual,
                line: true,
                single: !dual,
                flanks: dual ? ["advocacy", "receptivity"] : ["give", "receive"],
                keys: [poleKeys[0] || null, poleKeys[last] || null],
                centerKey: labels.length === 3 ? (poleKeys[1] || null) : null,
                firstLabel: dual ? "Advocacy" : "Position",
                secondLabel: "Receptivity",
                leftLabel: labels[0] || "Lean out",
                centerLabel: labels.length === 3 ? (labels[1] || "") : "",
                rightLabel: labels[last] || "Lean in",
                isPoles: true,
                firstTipKey: null,
                secondTipKey: null
            };
        }

        // Resolve header labels, track-end pole labels, and tooltip keys
        // for any pair topic across all three surfaces (Hot List row,
        // placard, Hot List widget popup). On stance skins each row is
        // Advocacy / Receptivity spanning pole[0] (left) .. pole[1] (right).
        // On classic skins each row is the give / receive role label
        // spanning Lean out (left) .. Lean in (right).
        function sxCrossSliderConfigFor(topicId, shape) {
            var stance = typeof sxDualPlacements === "function" && sxDualPlacements(topicId);
            var fl = stance ? ["advocacy", "receptivity"] : ["give", "receive"];
            var keys = (shape && shape.keys && shape.keys.length >= 2) ? shape.keys : fl;
            var labels = (shape && shape.labels && shape.labels.length >= 2) ? shape.labels : null;
            if (stance) {
                var left = (labels && labels[0]) || keys[0] || "Lean out";
                var right = (labels && labels[1]) || keys[1] || "Lean in";
                return {
                    stance: true,
                    flanks: fl,
                    keys: keys,
                    firstLabel: "Advocacy",
                    secondLabel: "Receptivity",
                    leftLabel: left,
                    rightLabel: right,
                    isPoles: Boolean(labels && (labels[0] || labels[1])),
                    firstTipKey: null,
                    secondTipKey: null
                };
            }
            var l0 = labels && labels[0] ? (labels[0] === "give" ? "Give" : labels[0]) : "Give";
            var l1 = labels && labels[1] ? (labels[1] === "receive" ? "Receive" : labels[1]) : "Receive";
            return {
                stance: false,
                flanks: fl,
                keys: keys,
                firstLabel: l0,
                secondLabel: l1,
                leftLabel: "Lean out",
                rightLabel: "Lean in",
                isPoles: false,
                firstTipKey: keys[0] || "give",
                secondTipKey: keys[1] || "receive"
            };
        }

        // ONE arm open at a time, globally (owner hard rule
        // 2026-12-13: both cross sliders opening at once caused
        // numerous problems). Every instance registers its closer;
        // openHover -- the single entry for hover, drag, wheel,
        // keyboard and focus -- closes every other registered arm
        // immediately, pair peer or another row/widget alike.
        var sxCrossArmClosers = new Set();
        function sxCreateCrossSlider(opts) {
            opts = opts || {};
            var dir = (typeof opts.dir === "string" && opts.dir) ? opts.dir : "give";
            var compact = !!opts.compact;
            var get = opts.get || function () { return null; };
            var onChangeRaw = opts.onChange || function () {};
            var onChange = function (v) {
                // Active flank for the pole hovertip reason multi-select:
                // last-moved puck wins (2026-12-13).
                try { (window.__sxLastFlank = window.__sxLastFlank || {})[opts.topicId || "*"] = dir; } catch (_) {}
                onChangeRaw(v);
            };
            var onRelease = opts.onRelease || function () {};
            var label = opts.label || (dir.charAt(0).toUpperCase() + dir.slice(1));
            var leftLabel = opts.leftLabel || "Lean out";
            var rightLabel = opts.rightLabel || "Lean in";
            var scaleIsPoles = !!opts.isPoles;
            var centerLabel = opts.centerLabel || "";
            var inset = compact ? 34 : 38;
            var overW = compact ? 24 : 28; // overshoot allowance past the track end (px) — no visible run-off is drawn; the drag past the end is what unrates.
            var root = document.createElement("div");
            root.className = "xs" + (compact ? " compact" : "");
            root.dataset.dir = dir;
            root.innerHTML =
                '<div class="xs-head">' +
                    '<span class="xs-name"><span class="xs-dot"></span><span class="xs-label"></span></span>' +
                    '<span class="xs-vals"></span>' +
                '</div>' +
                '<div class="xs-stage">' +
                    '<div class="xs-arm"><div class="rail"></div><div class="xs-arm-marker"></div></div>' +
                    '<div class="xs-track"><div class="xs-fill"></div><div class="xs-mid"></div>' +
                        '<div class="xs-puck" tabindex="0" role="slider"></div>' +
                    '</div>' +
                    '<div class="xs-bubble"></div>' +
                    '<div class="xs-scale"><span class="xs-scale-left"></span><span class="xs-scale-center"></span><span class="xs-scale-right"></span></div>' +
                '</div>';
            var stage = root.querySelector(".xs-stage");
            var track = root.querySelector(".xs-track");
            var fill = root.querySelector(".xs-fill");
            var puck = root.querySelector(".xs-puck");
            puck.setAttribute("aria-valuemin", "-100");
            puck.setAttribute("aria-valuemax", "100");
            var arm = root.querySelector(".xs-arm");
            var bubble = root.querySelector(".xs-bubble");
            var armMarker = root.querySelector(".xs-arm-marker");
            var vals = root.querySelector(".xs-vals");
            var labelEl = root.querySelector(".xs-label");
            // Compact inline legend abbreviates Advocacy/Receptivity
            // to Adv/Rec (owner, 2026-12-12 -- full words repeated
            // everywhere); full words live in the hovertip and aria.
            // Give/Receive are already short and stay whole.
            function paintLabel() {
                var short = compact ? ({ Advocacy: "Adv", Receptivity: "Rec" }[label] || label) : label;
                labelEl.textContent = short;
                if (short !== label) {
                    var tip = label + (label === "Advocacy" ? " — the filled disc: how much you advocate this. Slide along the line to lean; pull up/down for appetite." : " — the ring: how receptive you are to this. Slide along the line to lean; pull up/down for appetite.");
                    labelEl.setAttribute("data-ui-tooltip", tip);
                    labelEl.setAttribute("data-tooltip-name", label);
                    labelEl.setAttribute("data-tooltip-definition", tip.slice(label.length + 3));
                    labelEl.tabIndex = 0;
                } else {
                    labelEl.removeAttribute("data-ui-tooltip");
                    labelEl.removeAttribute("data-tooltip-name");
                    labelEl.removeAttribute("data-tooltip-definition");
                }
            }
            var scaleEl = root.querySelector(".xs-scale");
            var leftScaleEl = root.querySelector(".xs-scale-left");
            var rightScaleEl = root.querySelector(".xs-scale-right");
            var centerScaleEl = root.querySelector(".xs-scale-center");
            function clearTipAttrs(el) {
                if (!el) return;
                el.removeAttribute("data-ui-tooltip");
                el.removeAttribute("data-tooltip-name");
                el.removeAttribute("data-tooltip-definition");
                el.removeAttribute("data-tooltip-tap-first");
                el.removeAttribute("data-tooltip-name-color");
                el.removeAttribute("tabindex");
                delete el.dataset.ratingTooltip;
            }
            function syncPuckAriaLabel() {
                puck.setAttribute("aria-label", scaleIsPoles ? (label + ": " + leftLabel + " to " + rightLabel + ", and appetite") : (label + " leaning and appetite"));
            }
            function applyScale(left, right, scaleOpts) {
                scaleOpts = scaleOpts || {};
                leftLabel = left || "Lean out";
                rightLabel = right || "Lean in";
                scaleIsPoles = !!scaleOpts.isPoles;
                leftScaleEl.textContent = leftLabel;
                rightScaleEl.textContent = rightLabel;
                if (centerScaleEl) {
                    centerLabel = scaleOpts.centerLabel || "";
                    centerScaleEl.textContent = centerLabel;
                    centerScaleEl.hidden = !scaleOpts.centerLabel;
                    if (scaleOpts.centerLabel && scaleOpts.topicId && scaleOpts.centerKey && typeof sxSetPoleTip === "function") {
                        sxSetPoleTip(centerScaleEl, scaleOpts.topicId, scaleOpts.centerKey);
                        centerScaleEl.tabIndex = 0;
                    } else clearTipAttrs(centerScaleEl);
                }
                scaleEl.classList.toggle("is-poles", scaleIsPoles);
                // Pole colours: sxPoleColor is the single source of
                // truth (03f1) — the end/centre labels take the same
                // colour the hovertip name paints, never a CSS
                // position palette (owner report 2026-12-12: Tactical
                // Grid was green in the hovertip, red under the
                // slider). The widget pack ships this module without
                // 03f1; its mount is pair topics only, so the fallback
                // mirrors sxPoleColor's two-pole default.
                var paintPoleLabel = function (el, key, fallback) {
                    var col = null;
                    if (scaleIsPoles && scaleOpts.topicId && key && typeof sxPoleColor === "function") col = sxPoleColor(scaleOpts.topicId, key);
                    if (!col && scaleIsPoles) col = fallback;
                    el.style.color = col || "";
                };
                paintPoleLabel(leftScaleEl, scaleOpts.keys && scaleOpts.keys[0], "#22c55e");
                paintPoleLabel(rightScaleEl, scaleOpts.keys && scaleOpts.keys[1], "#3b82f6");
                if (centerScaleEl) paintPoleLabel(centerScaleEl, scaleOpts.centerKey, "#fbbf24");
                if (scaleIsPoles && scaleOpts.topicId && scaleOpts.keys && scaleOpts.keys.length >= 2 && typeof sxSetPoleTip === "function") {
                    sxSetPoleTip(leftScaleEl, scaleOpts.topicId, scaleOpts.keys[0]);
                    sxSetPoleTip(rightScaleEl, scaleOpts.topicId, scaleOpts.keys[1]);
                    leftScaleEl.tabIndex = 0;
                    rightScaleEl.tabIndex = 0;
                } else {
                    clearTipAttrs(leftScaleEl);
                    clearTipAttrs(rightScaleEl);
                }
                syncPuckAriaLabel();
            }
            paintLabel();
            applyScale(leftLabel, rightLabel, { isPoles: scaleIsPoles, topicId: opts.topicId, keys: opts.poleKeys, centerLabel: opts.centerLabel, centerKey: opts.centerKey });
            [-100, -50, 0, 50, 100].forEach(function (t) {
                var el = document.createElement("div");
                el.className = "xs-tick" + (t === 0 ? " zero" : "");
                el.dataset.tick = t;
                el.innerHTML = ""; // tick marks only, no numbers (owner 2026-12-12)
                arm.appendChild(el);
            });
            var labels = document.createElement("div");
            labels.className = "xs-arm-labels";
            labels.innerHTML = '<span class="up">Appetite</span><span class="down">Aversion</span>';
            arm.appendChild(labels);

            // --- Stable hover expansion (2026-12-12). The arm used
            // to exist only while dragging, and the demo hover form
            // flickered: the arm is pointer-events:none and overflows
            // the root, so puck-hover -> arm-area -> root-leave ->
            // close -> puck-hover retriggered in a loop, and the
            // wheel/key timers collapsed the arm under a resting
            // pointer. Now hover state is tracked at the root with
            // a window watch over the union of stage + expanded arm
            // bounds and a short close grace: opens once, stays open
            // anywhere on puck/track/arm, closes cleanly on leave,
            // and a live drag pins it open regardless of pointer.
            var hoverOpen = false, hoverCloseT = null, hoverWatching = false;
            var pairPeer = null; // set by sxMountCrossPair: the other flank on the shared line
            function hoverBoundsContains(x, y) {
                var sr = stage.getBoundingClientRect();
                if (x >= sr.left - 6 && x <= sr.right + 6 && y >= sr.top - 6 && y <= sr.bottom + 6) return true;
                var armLeft = sr.left + (parseFloat(arm.style.left) || sr.width / 2) - 45;
                var cy = sr.top + sr.height / 2, armH = arm.clientHeight || 192;
                return x >= armLeft && x <= armLeft + 90 && y >= cy - armH / 2 - 6 && y <= cy + armH / 2 + 6;
            }
            // Anchor the appetite popup on the puck's LIVE centre
            // (owner report 2026-12-13, Quest row 54: popup opened
            // far left of the puck, not under the cursor). The old
            // left was computed in render() from stage.clientWidth
            // at render time -- a row rendered while its phase was
            // collapsed measured ~0 width, parked the arm at the
            // track's left end, and openHover never re-anchored.
            // Reading the puck rect at open/drag time cannot go
            // stale; the centre is clamped so the popup stays in
            // the viewport at the track ends.
            function anchorArm() {
                var sr = stage.getBoundingClientRect(), pr = puck.getBoundingClientRect();
                if (!sr.width || !pr.width) return null;
                var half = (arm.offsetWidth || 78) / 2 + 4;
                var cx = pr.left + pr.width / 2;
                cx = Math.max(half, Math.min(window.innerWidth - half, cx));
                var x = cx - sr.left;
                arm.style.left = x + "px";
                bubble.style.left = x + "px";
                return x;
            }
            // Nearest-flank arbitration (2026-12-13, Character Death
            // report): both stages share one grid cell, so root /
            // stage / puck pointerenter each used to open their OWN
            // flank and the two arms fought -- hovering the line
            // activated BOTH cross sliders. Every hover entry point
            // now runs the same nearest-puck decision, so the triple
            // firing is idempotent and only the nearest flank opens.
            function puckCentreDist(el, x, y) {
                var r = el.getBoundingClientRect();
                return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
            }
            function openNearestHover(e) {
                if (pairPeer && pairPeer.puck && pairPeer.openHover && !pairPeer.root.hidden &&
                    puckCentreDist(pairPeer.puck, e.clientX, e.clientY) < puckCentreDist(puck, e.clientX, e.clientY)) {
                    pairPeer.openHover();
                    return;
                }
                openHover();
            }
            function hoverWatch(e) {
                if (drag) return;
                // Hand off while sliding along the line: crossing the
                // midpoint toward the peer puck switches the open arm
                // to that flank (4px hysteresis, no midpoint flicker).
                // Only inside the stage band -- hovering a head keeps
                // that head's flank.
                if (hoverOpen && pairPeer && pairPeer.puck && pairPeer.openHover && !pairPeer.root.hidden) {
                    var sr = stage.getBoundingClientRect();
                    if (e.clientX >= sr.left && e.clientX <= sr.right && e.clientY >= sr.top && e.clientY <= sr.bottom &&
                        puckCentreDist(pairPeer.puck, e.clientX, e.clientY) + 4 < puckCentreDist(puck, e.clientX, e.clientY)) {
                        pairPeer.openHover();
                        return;
                    }
                }
                if (hoverOpen) anchorArm();
                if (hoverBoundsContains(e.clientX, e.clientY)) { if (hoverCloseT) { clearTimeout(hoverCloseT); hoverCloseT = null; } }
                else scheduleHoverClose();
            }
            function openHover() {
                if (hoverCloseT) { clearTimeout(hoverCloseT); hoverCloseT = null; }
                sxCrossArmClosers.forEach(function (entry) {
                    if (entry.root === root) return;
                    if (!entry.root.isConnected) { sxCrossArmClosers.delete(entry); return; }
                    entry.close();
                });
                if (pairPeer && pairPeer.closeHover) pairPeer.closeHover();
                if (!hoverOpen) {
                    hoverOpen = true;
                    root.classList.add("arm-open");
                    if (!hoverWatching) { hoverWatching = true; window.addEventListener("pointermove", hoverWatch, true); }
                }
                anchorArm();
            }
            function closeHover() {
                if (hoverCloseT) { clearTimeout(hoverCloseT); hoverCloseT = null; }
                hoverOpen = false;
                root.classList.remove("arm-open");
                if (hoverWatching) { hoverWatching = false; window.removeEventListener("pointermove", hoverWatch, true); }
            }
            sxCrossArmClosers.add({ root: root, close: closeHover });
            function scheduleHoverClose() {
                if (drag || hoverCloseT) return;
                hoverCloseT = setTimeout(function () { hoverCloseT = null; if (!drag) closeHover(); }, 160);
            }
            function hoverEnter(e) {
                if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
                openNearestHover(e);
            }
            puck.addEventListener("pointerenter", hoverEnter);
            // Hovering anywhere on the stage opens the arm
            // (2026-12-12: puck-only hover was so hard to trigger
            // the popup seemed gone). Paired on one line, the
            // NEAREST puck's arm opens, so the shared line never
            // opens the wrong flank.
            stage.addEventListener("pointerenter", function (e) {
                if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
                openNearestHover(e);
            });
            stage.addEventListener("pointermove", function (e) {
                if (drag || (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen")) return;
                openNearestHover(e);
            });
            root.addEventListener("pointerenter", function (e) {
                if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
                // A head hover names its flank outright; anywhere on
                // the shared line the nearest puck wins.
                if (e.target && e.target.closest && e.target.closest(".xs-head")) openHover();
                else openNearestHover(e);
            });
            root.addEventListener("pointerleave", function (e) {
                if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
                if (!hoverBoundsContains(e.clientX, e.clientY)) scheduleHoverClose();
            });
            puck.addEventListener("focus", openHover);
            puck.addEventListener("blur", scheduleHoverClose);

            function render() {
                var s = get();
                var stageW = stage.clientWidth || 0;
                var stageH = stage.clientHeight || 48;
                var h = arm.clientHeight || 192;
                var pad = 16, inner = Math.max(40, h - pad * 2);
                var ticks = arm.querySelectorAll(".xs-tick");
                for (var ti = 0; ti < ticks.length; ti++) {
                    var t = parseInt(ticks[ti].dataset.tick, 10);
                    ticks[ti].style.top = (pad + (1 - (t + 100) / 200) * inner) + "px";
                }
                if (!s) {
                    root.classList.add("unrated");
                    root.style.setProperty("--dir-color", "#57534a");
                    if (!root.classList.contains("dragging")) {
                        puck.style.left = "50%";
                        puck.style.filter = "";
                        puck.style.opacity = "";
                    }
                    puck.style.setProperty("--puck-dy", "0px");
                    fill.style.width = "0%";
                    var parkX = inset + Math.max(40, stageW - inset * 2) / 2;
                    if (anchorArm() == null) { arm.style.left = parkX + "px"; bubble.style.left = parkX + "px"; }
                    bubble.textContent = label + " \u00b7 unrated \u2014 drag along the line";
                    if (armMarker) armMarker.style.top = (pad + inner / 2) + "px";
                    bubble.style.top = (stageH / 2) + "px";
                    // W1B-3 (usability Wave 1B, fix 2026-12-09): keep
                    // aria-valuenow present even when unrated. The puck
                    // rests at the centre (0) and aria-valuetext carries
                    // the "Unrated" state, so a screen reader announces
                    // the state, not a missing value; the gate requires
                    // valuenow/min/max on every .xs-puck.
                    puck.setAttribute("aria-valuenow", "0");
                    puck.setAttribute("aria-valuetext", "Unrated. Drag along the line to rate.");
                    vals.textContent = "Unrated";
                    return;
                }
                root.classList.remove("unrated");
                var lean = s.lean, app = s.app;
                var pct = sxCrossLeanToPct(lean);
                puck.style.left = pct + "%";
                fill.style.width = pct + "%";
                root.style.setProperty("--dir-color", sxCrossColor(app));
                puck.style.setProperty("--dir-color", sxCrossColor(app));
                var leanText = scaleIsPoles
                    ? (lean < 0 ? (Math.abs(Math.round(lean)) + " toward " + leftLabel) : lean > 0 ? (Math.round(lean) + " toward " + rightLabel) : ("Balanced between " + leftLabel + " and " + rightLabel))
                    : ("Leaning " + Math.round(lean) + " of 100");
                puck.setAttribute("aria-valuenow", String(Math.round(lean)));
                puck.setAttribute("aria-valuetext", leanText + ", appetite " + (app > 0 ? "+" : "") + Math.round(app));
                var puckX = inset + (pct / 100) * Math.max(40, stageW - inset * 2);
                var anchoredX = anchorArm();
                if (anchoredX != null) puckX = anchoredX; else arm.style.left = puckX + "px";
                if (!root.classList.contains("off-end")) {
                    puck.style.filter = "";
                    puck.style.opacity = "";
                }
                // The puck centre stays ON the line at all times
                // (2026-12-13, Character Death report: the puck left
                // the line while moving and the hand lost the
                // setting). --puck-dy is always 0; appetite reads
                // from the marker riding the arm rail, the puck
                // colour, and the bubble naming flank + appetite
                // word + lean (words only, no numbers -- owner
                // 2026-12-12).
                puck.style.setProperty("--puck-dy", "0px");
                if (armMarker) armMarker.style.top = (pad + (1 - (app + 100) / 200) * inner) + "px";
                var appWord = app === 0 ? "neutral" : app > 0 ? "appetite" : "aversion";
                var leanWord = scaleIsPoles
                    ? (lean <= -34 ? "toward " + leftLabel : lean >= 34 ? "toward " + rightLabel : (centerLabel || ("between " + leftLabel + " and " + rightLabel)))
                    : (lean <= -34 ? "leaning out" : lean >= 34 ? "leaning in" : "balanced");
                bubble.textContent = label + " \u00b7 " + appWord + " \u00b7 " + leanWord;
                bubble.style.left = puckX + "px";
                bubble.style.top = (stageH / 2) + "px";
                bubble.style.transform = puckX > stageW - (bubble.offsetWidth || 130) - 40 ? "translate(calc(-100% - 26px), -50%)" : "translate(26px, -50%)";
                if (root.classList.contains("off-end")) vals.textContent = "Release to unrate";
                else vals.textContent = ""; // numbers not reported on widgets (owner 2026-12-12); aria/hovertip keep them
            }

            var drag = null;
            function overPct(rect) { return (overW / rect.width) * 100; }
            function armInner() {
                var h = arm.clientHeight || 192;
                return Math.max(40, h - 32);
            }
            function start(e, fromLine, source) {
                var rect = track.getBoundingClientRect();
                var cur = get();
                drag = {
                    id: e.pointerId,
                    startX: e.clientX,
                    startY: e.clientY,
                    startApp: cur ? cur.app : 0,
                    startAppKnown: cur ? cur.appKnown !== false : false,
                    startLean: cur ? cur.lean : 0,
                    moved: false,
                    wasUnrated: !cur,
                    fromLine: !!fromLine,
                    // Drag-source axis lock (owner report 2026-12-13
                    // 19:47: dragging the main-line puck grabbed the
                    // little appetite marker instead). A line grab is
                    // lean-only; a marker grab is appetite-only; a
                    // main-puck grab stays undecided until the hand
                    // declares an axis (see move()).
                    source: source || (fromLine ? "line" : "puck"),
                    axisMode: source === "marker" ? "appetite" : (fromLine ? "lean" : "undecided"),
                    offEnd: false,
                    armEngaged: source === "marker",
                    rect: rect
                };
                root.classList.add("dragging");
                root.classList.remove("off-end");
                if (hoverCloseT) { clearTimeout(hoverCloseT); hoverCloseT = null; }
                openHover(); // closes the peer arm: one flank active while dragging
                // Pointer capture is a convenience, never a load-bearing
                // wall: some engines throw or quietly drop it for touch.
                // The drag ALSO listens on window (capture phase) for the
                // whole gesture, so moves keep arriving and the release
                // ALWAYS reaches end() no matter what element the browser
                // retargets events to, at either end of the line.
                try { if (e.target && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } catch (err) { window.SX.sxErrLog("03f3-cross-slider:330", err); }
                window.addEventListener("pointermove", move, true);
                window.addEventListener("pointerup", end, true);
                window.addEventListener("pointercancel", end, true);
                // No move(e) here: a press must not jump the puck to
                // the mouse (2026-12-12). Drags are offset-preserved
                // (puck moves the mouse's delta, synced 1:1 from the
                // grab point -- the browser cannot move the mouse to
                // the puck, so the offset is preserved instead).
                // Click-to-position happens on release of a
                // deliberate, unmoved track/stage click (see end).
                if (e.preventDefault) e.preventDefault();
            }
            function move(e) {
                if (!drag || e.pointerId !== drag.id) return;
                var rect = drag.rect;
                if (Math.abs(e.clientX - drag.startX) >= 4 || Math.abs(e.clientY - drag.startY) >= 4) drag.moved = true;
                // Offset-preserved: puck pct = start pct + mouse delta.
                var rawPct = sxCrossLeanToPct(drag.startLean) + ((e.clientX - drag.startX) / rect.width) * 100;
                // Axis lock (2026-12-13): the old rule engaged the
                // appetite arm on ANY >10px vertical drift, so a
                // main-line drag with incidental vertical wander
                // started moving the little arm marker and the hand
                // felt it had grabbed that instead of the puck.
                // Now the first declared axis wins the gesture:
                // horizontal-first locks lean-only (marker cannot
                // hijack), vertical-dominant-first engages appetite
                // deliberately. A marker grab is appetite-only and
                // a line grab lean-only from the press.
                var dxTravel = e.clientX - drag.startX;
                var dyTravel = e.clientY - drag.startY;
                if (drag.axisMode === "undecided") {
                    if (Math.abs(dyTravel) >= 14 && Math.abs(dyTravel) > Math.abs(dxTravel) * 1.25) {
                        drag.axisMode = "appetite";
                        drag.armEngaged = true;
                    } else if ((Math.abs(dxTravel) >= 10 && Math.abs(dxTravel) >= Math.abs(dyTravel)) ||
                               Math.max(Math.abs(dxTravel), Math.abs(dyTravel)) >= 28) {
                        drag.axisMode = "lean";
                    }
                }
                if (drag.axisMode === "appetite" && drag.source === "puck") drag.armEngaged = true;
                var vTravel = drag.startY - e.clientY;
                var vEff = drag.source === "marker" ? vTravel :
                    (Math.abs(vTravel) > 10 ? vTravel - Math.sign(vTravel) * 10 : 0);
                if (drag.axisMode === "appetite" && drag.source === "marker") rawPct = sxCrossLeanToPct(drag.startLean);
                var leanNow = sxCrossPctToLean(sxCrossClamp(rawPct, 0, 100));
                // No deliberate appetite yet: appetite derives from
                // the leaning, so the puck colours by the value
                // being set, live. The arm makes it deliberate.
                var app = drag.armEngaged ? sxCrossClamp(drag.startApp + vEff * (200 / armInner()), -100, 100) : (drag.startAppKnown ? drag.startApp : leanNow);
                var rp = overPct(rect);
                if (drag.wasUnrated) {
                    // The unrated puck rests ON the line at its centre, so
                    // a mere grab must not rate it: nothing happens until
                    // the finger has actually moved a few px. Then dragging
                    // it anywhere along the line rates it; past the end
                    // it stays unrated, following the finger so the drag
                    // can be felt the whole way.
                    if (!drag.moved) return;
                    if (rawPct >= 0 && rawPct <= 100) {
                        drag.wasUnrated = false;
                        onChange({ lean: sxCrossPctToLean(rawPct), app: Math.round(app), appKnown: drag.armEngaged || drag.startAppKnown });
                    } else {
                        puck.style.left = sxCrossClamp(rawPct, -rp, 100 + rp) + "%";
                        puck.style.setProperty("--puck-dy", "0px");
                    }
                    render();
                    return;
                }
                if (rawPct < 0 || rawPct > 100) {
                    // Past the end: preview only -- nothing is committed
                    // until release, and dragging back on cancels it. The
                    // puck travels past the end cap from the moment it
                    // crosses it, greying out progressively the further
                    // past the end it goes. No run-off is drawn; the
                    // unrate is implied by the drag itself (2026-11-25).
                    if (!drag.offEnd) { drag.offEnd = true; root.classList.add("off-end"); }
                    var over = rawPct < 0 ? -rawPct : rawPct - 100;
                    var t = sxCrossClamp(over / rp, 0, 1);
                    puck.style.left = sxCrossClamp(rawPct, -rp, 100 + rp) + "%";
                    puck.style.filter = "grayscale(" + t + ")";
                    puck.style.opacity = String(1 - 0.55 * t);
                    puck.style.setProperty("--puck-dy", "0px"); // centre stays on the line even past the end
                    if (anchorArm() == null) arm.style.left = (inset + (sxCrossClamp(rawPct, -rp, 100 + rp) / 100) * rect.width) + "px";
                    vals.textContent = "Release to unrate";
                    return;
                }
                if (drag.offEnd) {
                    drag.offEnd = false;
                    root.classList.remove("off-end");
                    puck.style.filter = "";
                    puck.style.opacity = "";
                }
                onChange({ lean: sxCrossPctToLean(rawPct), app: Math.round(app), appKnown: drag.armEngaged || drag.startAppKnown });
                render();
            }
            function end(e) {
                if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
                var wasOffEnd = drag.offEnd;
                // Deliberate track/stage click (press+release, no
                // drag): position at the click point. A drag start
                // never jumps the puck; only this unmoved click does.
                if (!drag.moved && drag.fromLine && e && Number.isFinite(e.clientX)) {
                    var clickPct = ((e.clientX - drag.rect.left) / drag.rect.width) * 100;
                    if (clickPct >= 0 && clickPct <= 100) { var clickLean = sxCrossPctToLean(clickPct); onChange({ lean: clickLean, app: Math.round(drag.startAppKnown ? drag.startApp : clickLean), appKnown: drag.startAppKnown }); }
                }
                drag = null;
                window.removeEventListener("pointermove", move, true);
                window.removeEventListener("pointerup", end, true);
                window.removeEventListener("pointercancel", end, true);
                root.classList.remove("dragging");
                root.classList.remove("off-end");
                puck.style.filter = "";
                puck.style.opacity = "";
                if (e && Number.isFinite(e.clientX) && !hoverBoundsContains(e.clientX, e.clientY)) scheduleHoverClose();
                else if (!hoverWatching && hoverOpen) { hoverWatching = true; window.addEventListener("pointermove", hoverWatch, true); }
                // The app's slide-off, preserved: releasing off the end
                // of the line clears this flank to unrated.
                if (wasOffEnd) onChange(null);
                render();
                onRelease(get());
            }
            puck.addEventListener("pointerdown", function (e) {
                // Coincident pucks on the shared line: the ring rides
                // on top, so its hollow centre would swallow the
                // disc's grab. A press in the ring's centre while
                // the pucks coincide grabs the disc; the ring band
                // itself still grabs the ring.
                if (pairPeer && pairPeer.puck && !pairPeer.root.hidden && root.dataset.xsPaired === "second") {
                    var mine = puck.getBoundingClientRect(), theirs = pairPeer.puck.getBoundingClientRect();
                    var cx = mine.left + mine.width / 2, cy = mine.top + mine.height / 2;
                    var coincident = Math.abs(cx - (theirs.left + theirs.width / 2)) <= 6 && Math.abs(cy - (theirs.top + theirs.height / 2)) <= 6;
                    if (coincident && Math.hypot(e.clientX - cx, e.clientY - cy) <= mine.width * 0.28) { pairPeer.startDrag(e); return; }
                }
                start(e);
            });
            if (armMarker) armMarker.addEventListener("pointerdown", function (e) {
                // Deliberate arm interaction only: grabbing the marker
                // away from the line adjusts appetite alone. Where it
                // overlaps a main puck (appetite near neutral, pucks
                // coincident), the MAIN puck wins the press.
                var mine = puck.getBoundingClientRect();
                var inRect = function (r) { return e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4; };
                if (inRect(mine)) { start(e, false, "puck"); return; }
                if (pairPeer && pairPeer.puck && !pairPeer.root.hidden && inRect(pairPeer.puck.getBoundingClientRect())) { pairPeer.startDrag(e, false, "puck"); return; }
                if (!get()) { start(e, false, "puck"); return; }
                if (e.stopPropagation) e.stopPropagation();
                start(e, false, "marker");
            });
            track.addEventListener("pointerdown", function (e) {
                if (e.target && e.target.closest && e.target.closest(".xs-arm")) return;
                if (e.target === puck || (puck.contains && puck.contains(e.target))) return;
                // Shared line: a press on the line grabs the NEAREST
                // puck (ties to the filled disc, so coincident pucks
                // stay reachable even though the ring rides on top).
                if (pairPeer && pairPeer.puck && !pairPeer.root.hidden) {
                    var mine = puck.getBoundingClientRect(), theirs = pairPeer.puck.getBoundingClientRect();
                    var dMine = Math.abs(e.clientX - (mine.left + mine.width / 2));
                    var dTheirs = Math.abs(e.clientX - (theirs.left + theirs.width / 2));
                    if (dTheirs < dMine) { pairPeer.startDrag(e, true); return; }
                }
                start(e, true);
            });
            // The whole stage is the grab surface, not just the 8px
            // line: a press anywhere in the stage row grabs the nearest
            // puck and positions it there, then drags as usual.
            stage.addEventListener("pointerdown", function (e) {
                if (e.target && e.target.closest && e.target.closest(".xs-arm")) return;
                if (e.target === puck || e.target === track) return;
                if (puck.contains && puck.contains(e.target)) return;
                if (track.contains && track.contains(e.target)) return;
                if (pairPeer && pairPeer.puck && !pairPeer.root.hidden) {
                    var mine = puck.getBoundingClientRect(), theirs = pairPeer.puck.getBoundingClientRect();
                    var dMine = Math.abs(e.clientX - (mine.left + mine.width / 2));
                    var dTheirs = Math.abs(e.clientX - (theirs.left + theirs.width / 2));
                    if (dTheirs < dMine || (dTheirs === dMine && root.dataset.xsPaired === "second")) { pairPeer.startDrag(e, true); return; }
                }
                start(e, true);
            });
            puck.addEventListener("pointermove", move);
            track.addEventListener("pointermove", move);
            puck.addEventListener("pointerup", end);
            puck.addEventListener("pointercancel", end);
            track.addEventListener("pointerup", end);
            track.addEventListener("pointercancel", end);
            // If capture is lost without an up (engine quirk), treat it
            // as the release at wherever the puck currently sits.
            puck.addEventListener("lostpointercapture", function () {
                if (drag) end({ pointerId: drag.id });
            });
            // While a drag is live, stop the page scroll from taking the
            // gesture over (the takeover is what cancels a finger drag
            // mid-travel on engines without touch-action support).
            root.addEventListener("touchmove", function (e) {
                if (drag && e.preventDefault) e.preventDefault();
            }, { passive: false });

            puck.addEventListener("wheel", function (e) {
                if (e.preventDefault) e.preventDefault();
                if (e.stopPropagation) e.stopPropagation();
                var s = get();
                if (!s) return; // unrated: the wheel does not rate -- drag onto the line
                var step = (e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 1 : 5);
                root.classList.add("dragging");
                openHover();
                onChange({ lean: s.lean, app: sxCrossClamp(Math.round(s.app + step), -100, 100), appKnown: true });
                render();
                clearTimeout(puck._wheelT);
                puck._wheelT = setTimeout(function () { root.classList.remove("dragging"); render(); onRelease(get()); if (!hoverOpen) scheduleHoverClose(); }, 450);
            }, { passive: false });

            puck.addEventListener("keydown", function (e) {
                var s = get() || { lean: 0, app: 0, appKnown: false }; // arrows re-rate an unrated flank from mid-line
                var handled = true;
                if (e.key === "ArrowRight") { var nl = sxCrossClamp(s.lean + 4, -100, 100); s = { lean: nl, app: s.appKnown === false ? nl : s.app, appKnown: s.appKnown !== false }; }
                else if (e.key === "ArrowLeft") { var nl2 = sxCrossClamp(s.lean - 4, -100, 100); s = { lean: nl2, app: s.appKnown === false ? nl2 : s.app, appKnown: s.appKnown !== false }; }
                else if (e.key === "ArrowUp") { s = { lean: s.lean, app: sxCrossClamp(s.app + 4, -100, 100), appKnown: true }; root.classList.add("dragging"); }
                else if (e.key === "ArrowDown") { s = { lean: s.lean, app: sxCrossClamp(s.app - 4, -100, 100), appKnown: true }; root.classList.add("dragging"); }
                else handled = false;
                if (handled) {
                    if (e.preventDefault) e.preventDefault();
                    openHover(); // keyboard: this arm only, closes every other
                    onChange({ lean: Math.round(s.lean), app: Math.round(s.app), appKnown: s.appKnown !== false });
                    render();
                    clearTimeout(puck._keyT);
                    puck._keyT = setTimeout(function () { root.classList.remove("dragging"); render(); onRelease(get()); if (document.activeElement !== puck) scheduleHoverClose(); }, 600);
                }
            });

            render();
            return {
                root: root,
                puck: puck,
                closeHover: closeHover,
                openHover: openHover,
                startDrag: function (e, fromLine, source) { start(e, fromLine, source); },
                setPairPeer: function (peer) { pairPeer = peer; },
                labelEl: labelEl,
                leftScaleEl: leftScaleEl,
                rightScaleEl: rightScaleEl,
                render: render,
                setLabel: function (name) {
                    label = name || label;
                    paintLabel();
                    syncPuckAriaLabel();
                },
                setScale: function (left, right, scaleOpts) {
                    applyScale(left, right, scaleOpts);
                },
                // Re-point this instance at a different flank (the
                // placard creates one pair and re-points it on every
                // sync, so a classic pair topic followed by a stance
                // pair topic re-uses the same two sliders with new
                // dirs, getters, and writers). The label is left
                // alone -- the caller sets it via setLabel.
                setDir: function (newDir, newGet, newOnChange) {
                    dir = newDir;
                    root.dataset.dir = newDir;
                    if (typeof newGet === "function") get = newGet;
                    if (typeof newOnChange === "function") onChange = newOnChange;
                    // Re-point reset (2026-12-02, FIX 3): this slider
                    // pair is re-used across topics, so a topic change
                    // must cancel any in-progress drag from the previous
                    // topic and clear the dragging/off-end classes.
                    // Otherwise render() below can leave the previous
                    // topic's puck/vals on screen for a flank the user
                    // dragged there — the unrated branch's puck reset is
                    // guarded by !dragging, and a stale drag object
                    // would keep feeding the old flank's position.
                    // (A drag is never in progress when a sync runs
                    // except across a topic change, so this is a no-op
                    // on ordinary re-renders.)
                    if (drag) {
                        drag = null;
                        window.removeEventListener("pointermove", move, true);
                        window.removeEventListener("pointerup", end, true);
                        window.removeEventListener("pointercancel", end, true);
                    }
                    root.classList.remove("dragging");
                    root.classList.remove("off-end");
                    closeHover();
                    puck.style.filter = "";
                    puck.style.opacity = "";
                    render();
                }
            };
        }

        // Mount a cross-slider pair on ONE long line with two pucks
        // (owner ruling 2026-12-12): the two flank instances keep
        // their own heads (label + values), appetite arms centred on
        // their pucks, drag/keyboard/wheel handling and write paths;
        // only the stages overlay, so the filled disc and the ring
        // ride the same line and the pole labels show once, under
        // it. The second instance's track line and scale are hidden
        // by the .xs-pair rules; its track takes no pointer events,
        // so the ring puck is the handle and the shared line itself
        // grabs the nearest puck. A hidden second root (single-flank
        // topics) collapses to the one head and line.
        function sxMountCrossPair(host, first, second) {
            var pair = document.createElement("div");
            pair.className = "xs-pair";
            first.root.dataset.xsPaired = "first";
            second.root.dataset.xsPaired = "second";
            if (first.setPairPeer) first.setPairPeer(second);
            if (second.setPairPeer) second.setPairPeer(first);
            pair.appendChild(first.root);
            pair.appendChild(second.root);
            if (host) host.appendChild(pair);
            return pair;
        }
