        // --- Two-Puck Pole-Space Switchbox (2026-12-01, Phase 1) ---
        // The pole-space reading of the pair geometry, ruled by the
        // owner on 2026-12-01: the axes of the plane are the topic's
        // two poles (pole[0] vertical, pole[1] horizontal), and each
        // flank gets its own puck whose position IS that flank's pair
        // of pole values -- so a puck's quadrant shows the relation
        // between the poles for that flank (holding both, against
        // both, one pole's ground), and the two pucks' separation
        // shows advocacy against receptivity at a glance. The solid
        // disc is advocacy, the open ring is receptivity (the puck
        // shapes settled 2026-11-23). A puck's colour is its flank's
        // intensity on the app's own interest scale (sxInterestColor),
        // the same red-to-green spectrum the cross-slider's pucks use.
        //
        // Rendering (Phase 2, owner direction 2026-12-01): the canvas
        // treatment is the legacy switchbox canvas's own (03f2's
        // sxDrawSwitchboxWidget) carried over to the two-puck
        // geometry -- the same quadrant tints, grid, diagonal and
        // crosshairs, the same disc/ring marker sizes and strokes,
        // the same parked ghosts and "Click or drag to rate" prompt,
        // axis labels in the old bold 9px at the old 9-unit offset,
        // and the plot pad of 22 the old draw used. What differs is
        // the plotting itself (two independent pucks, no shared
        // point to offset from) and the puck colour's meaning (the
        // flank's intensity, as ruled, where the old markers were
        // coloured per axis value).
        //
        // Data is frozen: this control reads through sxDecodeTopicStance
        // and writes through sxPersistAdvocacyReceptivity /
        // sxClearAdvocacyReceptivity, setting the flank's two pole
        // values and its intensity exactly as the placement storage
        // contract specifies. No storage version, no migration.
        //
        // Interactions (ruled): drag moves the grabbed puck (a press
        // grabs the nearest puck; pucks pass through each other);
        // dragging a puck off the plane's edge and releasing unrates
        // that flank only; the mouse wheel over a puck adjusts that
        // flank's intensity; Tab switches the focused puck and the
        // arrow keys move it (keyboard parity with the cross-slider);
        // + / - adjust the focused puck's intensity. An unrated
        // flank's puck parks ghosted at the centre, as the old canvas
        // parked its ghosts.
        //
        // The gate below limits this control to the topics that can
        // actually be drawn in pole space -- a per-pole pair of values
        // per flank in placement storage. Every other pair topic
        // (classic skin, Quest's flat topics, all others) keeps the
        // cross-slider exactly as before.
        // Pole-space gate (generated 2026-12-01 by script from
        // app/data/skins/*.json; do not hand-edit): the topics whose
        // declared xy-switchbox geometry has placement-form storage
        // (per-pole values per flank) -- the Phase 0 census's 177.
        // Only these topics get the two-puck pole-space placard
        // control; every other pair topic keeps the cross-slider.
        var SX_POLESPACE_TOPICS = {
            aesthcapades: ["xae0033", "xae0034", "xae0035", "xae0036", "xae0037", "xae0038", "xae0040", "xae0041",
                "xae0043", "xae0044"],
            biocapades: ["xbi0007", "xbi0008", "xbi0009", "xbi0016", "xbi0023", "xbi0024", "xbi0025", "xbi0026",
                "xbi0028", "xbi0029", "xbi0033"],
            chemcapades: ["xch0047", "xch0075"],
            dharmacapades: ["xdh0029", "xdh0030", "xdh0031", "xdh0032", "xdh0033", "xdh0034"],
            discoursecapades: ["xdi0001", "xdi0002", "xdi0003", "xdi0005", "xdi0006", "xdi0007", "xdi0008", "xdi0009",
                "xdi0010", "xdi0011", "xdi0012", "xdi0013", "xdi0014", "xdi0015", "xdi0016", "xdi0017",
                "xdi0018", "xdi0019", "xdi0020", "xdi0021", "xdi0022", "xdi0023", "xdi0024", "xdi0026",
                "xdi0027", "xdi0028", "xdi0029", "xdi0030", "xdi0031", "xdi0032", "xdi0033", "xdi0034",
                "xdi0035", "xdi0036", "xdi0037", "xdi0038", "xdi0039", "xdi0040", "xdi0041", "xdi0042",
                "xdi0043", "xdi0044", "xdi0045", "xdi0047", "xdi0048", "xdi0049", "xdi0050", "xdi0051"],
            expericapades: ["xex0045"],
            fastcapades: ["xfa0002", "xfa0003", "xfa0004", "xfa0008", "xfa0009", "xfa0011", "xfa0012", "xfa0014",
                "xfa0016", "xfa0017", "xfa0020", "xfa0021", "xfa0022", "xfa0023", "xfa0024", "xfa0026",
                "xfa0027", "xfa0033"],
            forescapades: ["xfo0065", "xfo0093", "xfo0094", "xfo0098", "xfo0118"],
            linguacapades: ["xli0026", "xli0027", "xli0033", "xli0040"],
            metaindabacapades: ["xmi0001", "xmi0002", "xmi0003", "xmi0004", "xmi0005", "xmi0006", "xmi0007", "xmi0008",
                "xmi0009", "xmi0010", "xmi0011", "xmi0012", "xmi0013", "xmi0014", "xmi0015", "xmi0016",
                "xmi0017", "xmi0018", "xmi0019", "xmi0020", "xmi0021", "xmi0022", "xmi0023", "xmi0024",
                "xmi0025", "xmi0026", "xmi0027", "xmi0028", "xmi0029", "xmi0030", "xmi0031", "xmi0032",
                "xmi0033", "xmi0034", "xmi0035", "xmi0036", "xmi0037", "xmi0038", "xmi0039", "xmi0040",
                "xmi0041", "xmi0042", "xmi0043", "xmi0044", "xmi0045", "xmi0046", "xmi0047", "xmi0048",
                "xmi0049", "xmi0050", "xmi0051", "xmi0052", "xmi0053", "xmi0054", "xmi0055", "xmi0056",
                "xmi0057"],
            nouscapades: ["xno0002"],
            philoscapades: ["xph0019"],
            poliscapades: ["xpo0024", "xpo0029", "xpo0046", "xpo0067"],
            praxicapades: ["xpr0069"],
            quantacapades: ["xqa0065"],
            sagecapades: ["xsa0008", "xsa0053"],
            simulcapades: ["xsi0017", "xsi0074"],
            theoricapades: ["xth0043"],
            vocapades: ["xvo0022", "xvo0026"]
        };
        function sxIsPoleSpaceTopic(topicId) {
            if (!topicId) return !1;
            var skin = "";
            try { skin = String(window.SX.SX_ACTIVE_SKIN || "").toLowerCase(); } catch (err) { skin = ""; }
            var list = SX_POLESPACE_TOPICS[skin];
            return Boolean(list && list.indexOf(topicId) !== -1);
        }
        function sxPoleSpaceClamp(v) { return Math.max(-100, Math.min(100, Math.round(Number(v) || 0))); }
        // The zone a puck sits in, from its flank's two pole values
        // (v0 = pole[0], vertical; v1 = pole[1], horizontal). Zone
        // names as ruled in the Phase 0 mockup.
        function sxPoleSpaceZone(v0, v1, label0, label1) {
            var s0 = v0 > 10 ? 1 : v0 < -10 ? -1 : 0;
            var s1 = v1 > 10 ? 1 : v1 < -10 ? -1 : 0;
            if (0 === s0 && 0 === s1) return "Uncommitted";
            if (s0 > 0 && s1 > 0) return "Holding both";
            if (s0 < 0 && s1 < 0) return "Against both";
            if (s0 > 0) return label0 + " ground";
            if (s1 > 0) return label1 + " ground";
            return "Against both";
        }
        // Instance factory, the shape sxCreateCrossSlider proved: one
        // instance binds one canvas; opts.get(dir) reads a flank as
        // { v0, v1, intensity } or null, opts.onChange(dir, state|null)
        // writes it (null unrates the flank), opts.onRelease() runs
        // when a gesture settles. opts.readout carries the placard's
        // readout elements ({ advVal, recVal, role, advName, recName })
        // or null. opts.pad overrides the plot padding (default 22,
        // the legacy canvas's pad; compact hosts pass less).
        // opts.enabled, when given, gates
        // the pointer/wheel/key handlers -- a host whose canvas is
        // shared across widget families (the Hot List popup) passes a
        // predicate that is true only while this control owns the
        // canvas. setContext points the instance at a topic.
        function sxCreatePoleSpaceSwitchbox(canvas, opts) {
            opts = opts || {};
            var get = opts.get || function () { return null; };
            var onChange = opts.onChange || function () {};
            var onRelease = opts.onRelease || function () {};
            var readout = opts.readout || null;
            var dirs = ["advocacy", "receptivity"];
            var labels = ["Pole 1", "Pole 2"];
            var flankNames = ["Advocacy", "Receptivity"];
            var focusDir = "advocacy";
            var drag = null;
            var PAD = (opts.pad != null && isFinite(Number(opts.pad))) ? Number(opts.pad) : 22;
            var enabledFn = "function" == typeof opts.enabled ? opts.enabled : null;
            function live() { return !enabledFn || enabledFn(); }
            function geom() {
                var w = canvas.width || 288, h = canvas.height || 288;
                return { w: w, h: h, cx: w / 2, cy: h / 2, r: Math.min(w, h) / 2 - PAD };
            }
            function interestColor(v) {
                if (typeof sxInterestColor === "function") return sxInterestColor(v);
                return v > 20 ? "#4ade80" : v < -20 ? "#f87171" : "#d7bd55";
            }
            function derivedIntensity(v0, v1) {
                // A flank rated for the first time carries the intensity
                // the storage contract derives for it when none is
                // stored: the signed strongest holding (the same
                // derivation sxPlacementIntensity applies on read).
                if (typeof sxSignedIntensity === "function") return sxPoleSpaceClamp(sxSignedIntensity([v0, v1]));
                return Math.abs(v0) >= Math.abs(v1) ? v0 : v1;
            }
            function puckPos(dir, st, g) {
                if (!st) {
                    // Unrated pucks park ghosted at the centre, the
                    // disc left and the ring right, as the old canvas
                    // parked its two markers (9 units either side).
                    return { x: g.cx + ("advocacy" === dir ? -9 : 9), y: g.cy };
                }
                return { x: g.cx + (st.v1 / 100) * g.r, y: g.cy - (st.v0 / 100) * g.r };
            }
            function fitText(ctx, text, maxW, basePx, weight) {
                var wgt = weight || "600";
                var px = basePx;
                ctx.font = wgt + " " + px + "px system-ui, sans-serif";
                while (px > 7 && ctx.measureText(text).width > maxW) {
                    px -= 0.5;
                    ctx.font = wgt + " " + px + "px system-ui, sans-serif";
                }
                var t = text;
                while (t.length > 3 && ctx.measureText(t).width > maxW) t = t.slice(0, -2);
                if (t !== text) t = t.slice(0, -1) + "…";
                return t;
            }
            function shortLabel(label) {
                if (typeof sxShortAxisWord === "function") return sxShortAxisWord(label);
                return String(label || "");
            }
            function drawPuck(ctx, dir, st, g, opts2) {
                var p = puckPos(dir, st, g);
                var grey = Boolean(opts2 && opts2.grey);
                if (!st) {
                    // Parked ghosts, the old canvas's own: dashed,
                    // the disc thinner and brighter than the ring.
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, "advocacy" === dir ? 7.5 : 8, 0, 2 * Math.PI);
                    ctx.setLineDash([3, 3]);
                    ctx.lineWidth = "advocacy" === dir ? 1.5 : 3;
                    ctx.strokeStyle = "advocacy" === dir ? "rgba(255, 255, 255, 0.55)" : "rgba(255, 255, 255, 0.45)";
                    ctx.stroke();
                    ctx.restore();
                    return;
                }
                var col = grey ? "#8a8a8a" : interestColor(st.intensity);
                ctx.save();
                if (grey) ctx.globalAlpha = 0.5;
                if ("advocacy" === dir) {
                    // Solid disc, the old marker: r 8.5, white rim.
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 8.5, 0, 2 * Math.PI);
                    ctx.fillStyle = col;
                    ctx.fill();
                    ctx.lineWidth = 1.8;
                    ctx.strokeStyle = "#ffffff";
                    ctx.stroke();
                } else {
                    // Open ring, the old marker: r 9 at 4.5 weight,
                    // with its thin white outer circle.
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 9, 0, 2 * Math.PI);
                    ctx.lineWidth = 4.5;
                    ctx.strokeStyle = col;
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 11.2, 0, 2 * Math.PI);
                    ctx.lineWidth = 1.2;
                    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
                    ctx.stroke();
                }
                if (dir === focusDir) {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 13, 0, 2 * Math.PI);
                    ctx.setLineDash([3, 3]);
                    ctx.lineWidth = 1.2;
                    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
                    ctx.stroke();
                }
                ctx.restore();
            }
            function render() {
                var ctx = (canvas && typeof canvas.getContext === "function") ? canvas.getContext("2d") : null;
                if (!ctx) return;
                var g = geom();
                var states = { advocacy: get("advocacy"), receptivity: get("receptivity") };
                ctx.clearRect(0, 0, g.w, g.h);
                // Quadrant tints: the old canvas's four, in pole-space
                // positions (TR both poles held, BL both refused).
                ctx.fillStyle = "rgba(34, 197, 94, 0.12)";
                ctx.fillRect(g.cx, g.cy - g.r, g.r, g.r);
                ctx.fillStyle = "rgba(59, 130, 246, 0.10)";
                ctx.fillRect(g.cx - g.r, g.cy - g.r, g.r, g.r);
                ctx.fillStyle = "rgba(239, 68, 68, 0.12)";
                ctx.fillRect(g.cx - g.r, g.cy, g.r, g.r);
                ctx.fillStyle = "rgba(234, 179, 8, 0.10)";
                ctx.fillRect(g.cx, g.cy, g.r, g.r);
                // Grid at +/- 50 and the equal-holding diagonal.
                ctx.save();
                ctx.lineWidth = 1;
                ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
                ctx.strokeRect(g.cx - g.r, g.cy - g.r, 2 * g.r, 2 * g.r);
                ctx.setLineDash([2, 2]);
                ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
                ctx.beginPath();
                ctx.moveTo(g.cx - g.r * 0.5, g.cy - g.r); ctx.lineTo(g.cx - g.r * 0.5, g.cy + g.r);
                ctx.moveTo(g.cx + g.r * 0.5, g.cy - g.r); ctx.lineTo(g.cx + g.r * 0.5, g.cy + g.r);
                ctx.moveTo(g.cx - g.r, g.cy - g.r * 0.5); ctx.lineTo(g.cx + g.r, g.cy - g.r * 0.5);
                ctx.moveTo(g.cx - g.r, g.cy + g.r * 0.5); ctx.lineTo(g.cx + g.r, g.cy + g.r * 0.5);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(g.cx - g.r, g.cy + g.r);
                ctx.lineTo(g.cx + g.r, g.cy - g.r);
                ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.beginPath();
                ctx.moveTo(g.cx - g.r, g.cy); ctx.lineTo(g.cx + g.r, g.cy);
                ctx.moveTo(g.cx, g.cy - g.r); ctx.lineTo(g.cx, g.cy + g.r);
                ctx.lineWidth = 1.2;
                ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(g.cx, g.cy, 4, 0, 2 * Math.PI);
                ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
                ctx.stroke();
                ctx.restore();
                // Zone names in the plane's corners.
                var s0 = shortLabel(labels[0]), s1 = shortLabel(labels[1]);
                ctx.save();
                ctx.font = "600 9px system-ui, sans-serif";
                ctx.fillStyle = "rgba(203, 213, 225, 0.75)";
                ctx.textBaseline = "top";
                ctx.textAlign = "left";
                ctx.fillText(fitText(ctx, s0 + " ground", g.r - 10, 9), g.cx - g.r + 5, g.cy - g.r + 4);
                ctx.textAlign = "right";
                ctx.fillText(fitText(ctx, "Holding both", g.r - 10, 9), g.cx + g.r - 5, g.cy - g.r + 4);
                ctx.textBaseline = "bottom";
                ctx.textAlign = "left";
                ctx.fillText(fitText(ctx, "Against both", g.r - 10, 9), g.cx - g.r + 5, g.cy + g.r - 4);
                ctx.textAlign = "right";
                ctx.fillText(fitText(ctx, s1 + " ground", g.r - 10, 9), g.cx + g.r - 5, g.cy + g.r - 4);
                ctx.restore();
                // Axis labels: pole[0] vertical, pole[1] horizontal --
                // the old canvas's placement: bold 9px, centred on the
                // axis, 9 units outside the plot edge, the side labels
                // rotated tangent. (The old negative labels carried a
                // "Limit" suffix from the give/receive frame; in pole
                // space a negative pole value is opposition, not a
                // limit, so the suffix does not carry over.)
                ctx.save();
                ctx.fillStyle = "#4ade80";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(fitText(ctx, "+ " + s0, g.w - 16, 9, "700"), g.cx, g.cy - g.r - 9);
                ctx.fillStyle = "#f87171";
                ctx.fillText(fitText(ctx, "- " + s0, g.w - 16, 9, "700"), g.cx, g.cy + g.r + 9);
                ctx.fillStyle = "#4ade80";
                ctx.textAlign = "left";
                ctx.save();
                ctx.translate(g.cx + g.r + 9, g.cy);
                ctx.rotate(Math.PI / 2);
                ctx.fillText(fitText(ctx, "+ " + s1, g.w - 16, 9, "700"), 0, 0);
                ctx.restore();
                ctx.fillStyle = "#f87171";
                ctx.textAlign = "right";
                ctx.save();
                ctx.translate(g.cx - g.r - 9, g.cy);
                ctx.rotate(Math.PI / 2);
                ctx.fillText(fitText(ctx, "- " + s1, g.w - 16, 9, "700"), 0, 0);
                ctx.restore();
                ctx.restore();
                // Pucks: the dragged one previews greyed at the clamped
                // edge while the pointer is off the plane.
                dirs.forEach(function (dir) {
                    var grey = Boolean(drag && drag.dir === dir && drag.offPlane);
                    drawPuck(ctx, dir, states[dir], g, { grey: grey });
                });
                // The old canvas's unrated prompt, verbatim, when
                // neither flank is rated.
                if (!states.advocacy && !states.receptivity) {
                    ctx.save();
                    ctx.font = "italic 10px system-ui, sans-serif";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
                    ctx.fillText("Click or drag to rate", g.cx, g.cy - 16);
                    ctx.restore();
                }
                // Readout + caption under the widget.
                if (readout) {
                    var fmt = function (st) {
                        if (!st) return "Unrated";
                        var sign = function (v) { return (v > 0 ? "+" : "") + v; };
                        return labels[0] + " " + sign(st.v0) + " · " + labels[1] + " " + sign(st.v1) + " · intensity " + sign(st.intensity);
                    };
                    if (readout.advVal) readout.advVal.textContent = fmt(states.advocacy);
                    if (readout.recVal) readout.recVal.textContent = fmt(states.receptivity);
                    if (readout.advName) readout.advName.textContent = flankNames[0];
                    if (readout.recName) readout.recName.textContent = flankNames[1];
                    if (readout.role) {
                        var zoneOf = function (st, i) {
                            return flankNames[i] + ": " + (st ? sxPoleSpaceZone(st.v0, st.v1, labels[0], labels[1]) : "Unrated");
                        };
                        readout.role.textContent = (drag && drag.offPlane)
                            ? "Release to unrate " + flankNames["advocacy" === drag.dir ? 0 : 1]
                            : zoneOf(states.advocacy, 0) + " · " + zoneOf(states.receptivity, 1);
                    }
                }
                canvas.setAttribute("aria-label", "Pole-space switchbox. " +
                    flankNames[0] + ": " + (states.advocacy ? (labels[0] + " " + states.advocacy.v0 + ", " + labels[1] + " " + states.advocacy.v1 + ", intensity " + states.advocacy.intensity) : "unrated") + ". " +
                    flankNames[1] + ": " + (states.receptivity ? (labels[0] + " " + states.receptivity.v0 + ", " + labels[1] + " " + states.receptivity.v1 + ", intensity " + states.receptivity.intensity) : "unrated") + ". " +
                    "Tab switches puck; arrow keys move the focused puck; plus and minus adjust its intensity.");
            }
            function toCanvasPos(e) {
                var rect = canvas.getBoundingClientRect();
                var clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
                var clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
                return {
                    x: (clientX - rect.left) * (canvas.width / rect.width),
                    y: (clientY - rect.top) * (canvas.height / rect.height)
                };
            }
            function posToValues(p, g) {
                var dx = p.x - g.cx, dy = g.cy - p.y;
                if (Math.hypot(p.x - g.cx, p.y - g.cy) < 6) { dx = 0; dy = 0; }
                return {
                    v0: sxPoleSpaceClamp((dy / g.r) * 100),
                    v1: sxPoleSpaceClamp((dx / g.r) * 100),
                    off: p.x < g.cx - g.r - 14 || p.x > g.cx + g.r + 14 || p.y < g.cy - g.r - 14 || p.y > g.cy + g.r + 14
                };
            }
            function start(e) {
                if (!live()) return;
                var g = geom();
                var p = toCanvasPos(e);
                // A press grabs the nearest puck -- rated position or
                // parked ghost -- and the pucks pass through each
                // other, so proximity is the only priority.
                var best = null, bestD = Infinity;
                dirs.forEach(function (dir) {
                    var pp = puckPos(dir, get(dir), g);
                    var d = Math.hypot(pp.x - p.x, pp.y - p.y);
                    if (d < bestD) { bestD = d; best = dir; }
                });
                if (!best) return;
                focusDir = best;
                drag = {
                    id: e.pointerId,
                    dir: best,
                    wasUnrated: !get(best),
                    moved: !1,
                    offPlane: !1,
                    startX: p.x,
                    startY: p.y
                };
                try { if (e.target && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } catch (err) { window.SX.sxErrLog("03f4-polespace-switchbox:start", err); }
                window.addEventListener("pointermove", move, true);
                window.addEventListener("pointerup", end, true);
                window.addEventListener("pointercancel", end, true);
                if (e.preventDefault) e.preventDefault();
                // A press on the plane places a RATED puck where it
                // lands (the old canvas's click-to-rate); an unrated
                // ghost is not rated by a mere grab -- it rates once
                // the press actually moves, as the cross-slider's
                // unrated puck does.
                if (!drag.wasUnrated) {
                    var vals = posToValues(p, g);
                    if (!vals.off) {
                        var cur = get(drag.dir);
                        drag.moved = !0;
                        onChange(drag.dir, { v0: vals.v0, v1: vals.v1, intensity: cur ? cur.intensity : derivedIntensity(vals.v0, vals.v1) });
                    }
                }
                render();
            }
            function move(e) {
                if (!drag || e.pointerId !== drag.id) return;
                var g = geom();
                var p = toCanvasPos(e);
                if (!drag.moved && Math.hypot(p.x - drag.startX, p.y - drag.startY) < 4) return;
                drag.moved = !0;
                var vals = posToValues(p, g);
                drag.offPlane = vals.off;
                if (vals.off) { render(); return; }
                var cur = get(drag.dir);
                // A puck being rated for the first time derives its
                // intensity from where it currently sits (the stored
                // intensity does not exist yet to preserve); a rated
                // puck keeps its intensity while it is repositioned.
                var intensity = (cur && !drag.wasUnrated) ? cur.intensity : derivedIntensity(vals.v0, vals.v1);
                onChange(drag.dir, { v0: vals.v0, v1: vals.v1, intensity: intensity });
                render();
            }
            function end(e) {
                if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
                var done = drag;
                drag = null;
                window.removeEventListener("pointermove", move, true);
                window.removeEventListener("pointerup", end, true);
                window.removeEventListener("pointercancel", end, true);
                // Releasing off the plane's edge unrates that flank
                // only; an unrated flank dragged off simply stays
                // unrated.
                if (done.offPlane && !done.wasUnrated) onChange(done.dir, null);
                render();
                onRelease();
            }
            canvas.addEventListener("pointerdown", start);
            canvas.addEventListener("pointermove", move);
            canvas.addEventListener("pointerup", end);
            canvas.addEventListener("pointercancel", end);
            canvas.addEventListener("lostpointercapture", function () {
                if (drag) end({ pointerId: drag.id });
            });
            canvas.addEventListener("touchmove", function (e) {
                if (drag && e.preventDefault) e.preventDefault();
            }, { passive: false });
            canvas.addEventListener("wheel", function (e) {
                if (!live()) return;
                var g = geom();
                var p = toCanvasPos(e);
                var best = null, bestD = Infinity;
                dirs.forEach(function (dir) {
                    var st = get(dir);
                    if (!st) return;
                    var pp = puckPos(dir, st, g);
                    var d = Math.hypot(pp.x - p.x, pp.y - p.y);
                    if (d < bestD) { bestD = d; best = dir; }
                });
                if (!best || bestD > 44) return; // the wheel turns a puck's intensity, nothing else
                if (e.preventDefault) e.preventDefault();
                if (e.stopPropagation) e.stopPropagation();
                var st = get(best);
                focusDir = best;
                var step = (e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 1 : 5);
                onChange(best, { v0: st.v0, v1: st.v1, intensity: sxPoleSpaceClamp(st.intensity + step) });
                render();
                clearTimeout(canvas._psWheelT);
                canvas._psWheelT = setTimeout(function () { render(); onRelease(); }, 450);
            }, { passive: false });
            canvas.addEventListener("keydown", function (e) {
                if (!live()) return;
                var dir = focusDir;
                var st = get(dir);
                var handled = !0;
                if ("Tab" === e.key) {
                    focusDir = "advocacy" === dir ? "receptivity" : "advocacy";
                } else if ("ArrowLeft" === e.key || "ArrowRight" === e.key || "ArrowUp" === e.key || "ArrowDown" === e.key) {
                    // Arrows re-rate an unrated flank from the centre,
                    // the cross-slider's mid-line parity.
                    var base = st || { v0: 0, v1: 0, intensity: 0 };
                    var nv = { v0: base.v0, v1: base.v1, intensity: base.intensity };
                    if ("ArrowLeft" === e.key) nv.v1 = sxPoleSpaceClamp(base.v1 - 4);
                    if ("ArrowRight" === e.key) nv.v1 = sxPoleSpaceClamp(base.v1 + 4);
                    if ("ArrowUp" === e.key) nv.v0 = sxPoleSpaceClamp(base.v0 + 4);
                    if ("ArrowDown" === e.key) nv.v0 = sxPoleSpaceClamp(base.v0 - 4);
                    if (!st) nv.intensity = derivedIntensity(nv.v0, nv.v1);
                    onChange(dir, nv);
                } else if ("+" === e.key || "=" === e.key || "PageUp" === e.key) {
                    if (!st) return;
                    onChange(dir, { v0: st.v0, v1: st.v1, intensity: sxPoleSpaceClamp(st.intensity + 4) });
                } else if ("-" === e.key || "_" === e.key || "PageDown" === e.key) {
                    if (!st) return;
                    onChange(dir, { v0: st.v0, v1: st.v1, intensity: sxPoleSpaceClamp(st.intensity - 4) });
                } else handled = !1;
                if (handled) {
                    if (e.preventDefault) e.preventDefault();
                    render();
                    clearTimeout(canvas._psKeyT);
                    canvas._psKeyT = setTimeout(function () { render(); onRelease(); }, 600);
                }
            });
            render();
            return {
                canvas: canvas,
                render: render,
                setContext: function (ctx2) {
                    if (ctx2) {
                        if (ctx2.labels && ctx2.labels.length >= 2) labels = [String(ctx2.labels[0] || "Pole 1"), String(ctx2.labels[1] || "Pole 2")];
                        if (ctx2.flankNames && ctx2.flankNames.length >= 2) flankNames = [String(ctx2.flankNames[0] || "Advocacy"), String(ctx2.flankNames[1] || "Receptivity")];
                    }
                    render();
                }
            };
        }
