        /* Canonical widget host (owner order 2026-12-16, Builder 2):
           the one app-side adapter every rating surface mounts --
           placard, Hot List rows + popup, hypermap chip popup, and
           Session (which keeps its own mount behaviour and
           calls the seed/write-plan exported here). The renderer is
           SXPlacardWidget, the widget-library files inlined verbatim;
           this module owns only topic info, seeding, per-flank diff
           and persistence through the existing placement-write path.
           Direction is never contracted: advocacy disc and
           receptivity ring diff and write as separate flanks, and
           touching one never invents the other. */
        function sxCanonicalTopicInfo(tid) {
            if (!tid) return null;
            const node = sxNodeRegistry[tid] || sxNodeById(tid);
            if (!node || node.kind !== "Topic") {
                // LLM-proposed / promoted local topic (Tiers 1+2):
                // same info shape, same widget host path.
                if (window.SX && typeof window.SX.sxLocalTopicInfo === "function") {
                    return window.SX.sxLocalTopicInfo(tid);
                }
                return null;
            }
            const w = (typeof sxWidgetConfig === "function") ? sxWidgetConfig(tid) : null;
            const keys = (w && Array.isArray(w.keys)) ? w.keys : [];
            const labels = (w && Array.isArray(w.labels)) ? w.labels : [];
            const poles = keys.map((k, i) => ({ key: k, label: labels[i] || k }));
            const desc = (window.SX && window.SX.SX_SKIN_DESCRIPTIONS) || {};
            // Trilinear (line) topics: widget keys collapse to one
            // "line" slider; carry the end-pole labels from the
            // full-map catalog so the slider names both ends, not
            // just the first pole.
            let lineEnds = null;
            if (keys.length === 1 && keys[0] === "line") {
                const catalog = (window.SX && window.SX.SX_SKIN_TOPICS) || [];
                const entry = catalog.find(t => t && t.id === tid);
                const cp = entry && Array.isArray(entry.poles) ? entry.poles : [];
                if (cp.length >= 2) lineEnds = [cp[0].label || cp[0].key, cp[cp.length - 1].label || cp[cp.length - 1].key];
            }
            // Canonical widget record (owner order 2026-12-15):
            // Session mounts the library widget with this
            // pre-loaded topic, built from the registries the skin
            // loader already publishes — no relative skin fetch.
            const catalog = (window.SX && window.SX.SX_SKIN_TOPICS) || [];
            const entry = catalog.find(t => t && t.id === tid) || {};
            const poleLines = (window.SX && window.SX.SX_POLE_LINES && window.SX.SX_POLE_LINES[tid]) || [];
            const glyphs = (window.SX && window.SX.SX_SKIN_TOPIC_GLYPHS) || {};
            const glyphRaw = glyphs[tid];
            let research = null;
            try {
                const rf = window.SX && (window.SX.SX_RESEARCH_FOR_TOPIC || window.__SX_RESEARCH_FOR_TOPIC);
                if (typeof rf === "function") research = rf(tid);
            } catch (err) { research = null; }
            // Give/receive topics declare no widget and no poles;
            // leave poles empty so the canonical widget invents
            // the give/receive pair with the topic's own words.
            const isGiveReceive = keys.length === 2 && keys[0] === "give" && keys[1] === "receive"
                && !(Array.isArray(entry.poles) && entry.poles.length);
            const topicPoles = isGiveReceive ? []
                : (Array.isArray(entry.poles) && entry.poles.length)
                ? entry.poles.map(pp => ({ key: pp.key, label: pp.label || pp.key }))
                : poles;
            const topic = {
                id: tid,
                name: entry.name || node.label || tid,
                question: entry.question || String(desc[node.label] || "").split("\n")[0].slice(0, 300),
                type: entry.type || null,
                widget: entry.widget || (w && w.widget) || null,
                poles: topicPoles,
                give_label: entry.giveLabel || entry.give_label || (isGiveReceive ? labels[0] : null),
                receive_label: entry.receiveLabel || entry.receive_label || (isGiveReceive ? labels[1] : null),
                glyph: (glyphRaw && typeof glyphRaw === "object") ? (glyphRaw.glyph || null) : (glyphRaw || null),
                hovertip: {
                    issue: entry.question || "",
                    poles: topicPoles.map((pp, i) => {
                        const line = String(poleLines[i] || "");
                        const at = line.indexOf(" — ");
                        return { key: pp.key, text: at >= 0 ? line.slice(at + 3) : line };
                    })
                },
                research: research || undefined
            };
            return {
                id: tid,
                label: node.label || tid,
                question: topic.question,
                poles: poles,
                lineEnds: lineEnds,
                single: !!(w && w.single),
                stance: typeof sxDualPlacements === "function" ? sxDualPlacements(tid) : false,
                skin: (window.SX && window.SX.SX_ACTIVE_SKIN) || null,
                widget: topic.widget,
                type: topic.type,
                topic: topic
            };
        }
    function liveClamp(v) { v = Math.round(Number(v) || 0); return Math.max(-100, Math.min(100, v)); }
    function liveBag(rec, flank) {
      if (!rec || typeof rec !== "object") return null;
      if (rec[flank] && typeof rec[flank] === "object") return rec[flank];
      return null;
    }
    function liveFlatBag(rec) {
      if (!rec || typeof rec !== "object") return null;
      var out = {}, any = false;
      Object.keys(rec).forEach(function(k) {
        if (typeof rec[k] === "number" && isFinite(rec[k])) { out[k] = rec[k]; any = true; }
      });
      return any ? out : null;
    }
    function liveWidgetSeed(info, rec) {
      var topic = info.topic || { id: info.id, name: info.label, widget: info.widget, poles: info.poles };
      var shape = (window.SXPlacardWidget && typeof window.SXPlacardWidget.shapeOf === "function")
        ? window.SXPlacardWidget.shapeOf(topic) : "notice";
      var classic = !info.skin || info.skin === "sexcapades";
      var poles = (topic.poles && topic.poles.length) ? topic.poles : info.poles;
      var keys = poles.map(function(p) { return p.key; });
      var giveReceive = shape === "cross" && keys.indexOf("give") >= 0 && keys.indexOf("receive") >= 0;
      var single = shape === "single" || !!info.single;
      var advBag = liveBag(rec, classic ? "give" : "advocacy") || liveFlatBag(rec);
      var recBag = liveBag(rec, classic ? "receive" : "receptivity");
      var opts = { embed: true, topic: topic, skin: info.skin, topicId: info.id };
      if (classic && !giveReceive && !single) opts.flankLabels = { advocacy: "Give", receptivity: "Receive" };
      var snap = { shape: shape, classic: classic, giveReceive: giveReceive, single: single,
                   keys: keys, advRaw: null, recRaw: null, advDetail: null, recDetail: null,
                   advCommon: 0, recCommon: 0 };
      function poleSeed(bag) {
        if (!bag) return null;
        var parts = [];
        keys.forEach(function(k) { if (typeof bag[k] === "number") parts.push(k + ":" + bag[k]); });
        return parts.length ? parts.join(",") : null;
      }
      if (shape === "cross" || single) {
        function crossSeed(bag, flatKey, intKey) {
          if (typeof rec === "number") return { lean: liveClamp(rec), app: liveClamp(rec) };
          if (bag && typeof bag.line === "number") {
            return { lean: liveClamp(bag.line), app: liveClamp(typeof bag.intensity === "number" ? bag.intensity : bag.line) };
          }
          if (rec && typeof rec === "object" && typeof rec[flatKey] === "number") {
            return { lean: liveClamp(rec[flatKey]),
                     app: liveClamp(typeof rec[intKey] === "number" ? rec[intKey] : rec[flatKey]) };
          }
          if (bag && keys.length === 2 && typeof bag[keys[0]] === "number" && typeof bag[keys[1]] === "number") {
            return { lean: liveClamp((bag[keys[1]] - bag[keys[0]]) / 2),
                     app: liveClamp(typeof bag.intensity === "number" ? bag.intensity : (bag[keys[1]] - bag[keys[0]]) / 2),
                     common: (bag[keys[0]] + bag[keys[1]]) / 2 };
          }
          if (bag && typeof bag.give === "number") {
            return { lean: liveClamp(bag.give), app: liveClamp(typeof bag.intensity === "number" ? bag.intensity : bag.give) };
          }
          /* Named sole pole (monopole): bag carries the pole key. */
          if (bag && keys.length === 1 && typeof bag[keys[0]] === "number") {
            return { lean: liveClamp(bag[keys[0]]),
                     app: liveClamp(typeof bag.intensity === "number" ? bag.intensity : bag[keys[0]]) };
          }
          return null;
        }
        var a = giveReceive ? crossSeed(null, "give", "giveIntensity")
              : single ? (crossSeed(advBag, "give", "giveIntensity") || crossSeed(null, "give", "giveIntensity"))
              : crossSeed(advBag, "line", "intensity");
        var r = giveReceive ? crossSeed(null, "receive", "receiveIntensity")
              : single ? crossSeed(recBag, "receive", "receiveIntensity")
              : crossSeed(recBag, "line", "intensity");
        if (a) { opts.adv = a.lean; opts.advApp = a.app; snap.advCommon = a.common || 0; }
        else opts.adv = null; // unrated flank: ghost puck, no position
        if (r) { opts.rec = r.lean; opts.recApp = r.app; snap.recCommon = r.common || 0; }
        else opts.rec = null;
        snap.advDetail = a ? { lean: a.lean, app: a.app } : null;
        snap.recDetail = r ? { lean: r.lean, app: r.app } : null;
      } else {
        var ap = poleSeed(advBag), rp = poleSeed(recBag);
        if (ap) opts.advPoles = ap;
        if (rp) opts.recPoles = rp;
        var isRadar = ["diamond","star","hexad","heptad","octad","nonad","decad"].indexOf(shape) >= 0;
        if (isRadar) { if (ap) opts.advApp = 100; if (rp) opts.recApp = 100; }
        // Snapshot what the widget will REPORT for the seed, so an
        // untouched flank diffs clean and is never rewritten:
        // unrated flanks report their rendered defaults (triangle
        // thirds at intensity 70, compass centre, zeros elsewhere);
        // radar reports are signed per spoke (Batch 4 validation:
        // magnitudes discarded opposition); triangle reports are
        // sign-of-sum times magnitudes.
        function reportedRaw(bag) {
          var out = {};
          if (!bag) {
            keys.forEach(function(k) {
              out[k] = shape === "triangle" ? 70 / 3 : shape === "quad-compass" ? 70 / 4 : 0;
            });
            out.intensity = (shape === "triangle" || shape === "quad-compass") ? 70 : 100;
            return out;
          }
          var sum = 0;
          keys.forEach(function(k) { sum += Number(bag[k]) || 0; });
          keys.forEach(function(k) {
            var v = Number(bag[k]) || 0;
            out[k] = isRadar ? v
              : shape === "triangle" ? (sum < 0 ? -Math.abs(v) : Math.abs(v))
              : v;
          });
          out.intensity = typeof bag.intensity === "number" ? bag.intensity : 100;
          return out;
        }
        snap.advRaw = reportedRaw(advBag);
        snap.recRaw = reportedRaw(recBag);
      }
      return { opts: opts, snap: snap };
    }
    function liveFlankDiffers(snapRaw, rawFlank, keys) {
      if (!rawFlank) return !!snapRaw;
      var poleKeys = Object.keys(rawFlank).filter(function(k) { return k !== "intensity"; });
      if (!poleKeys.length) return true; // dragged off: unrate this flank
      if (!snapRaw) return true;
      return keys.some(function(k) {
        var a = typeof snapRaw[k] === "number" ? Math.round(snapRaw[k]) : 0;
        var b = typeof rawFlank[k] === "number" ? Math.round(rawFlank[k]) : 0;
        return a !== b;
      });
    }
    function liveWidgetWritePlan(info, snap, raw, detail) {
      var actions = [];
      if (raw === null) { // both triangle flanks dragged off
        actions.push({ kind: "clear", flank: "advocacy" }, { kind: "clear", flank: "receptivity" });
        return actions;
      }
      if (snap.shape === "cross" || snap.single) {
        if (!detail) return actions;
        var sides = [
          { flank: "advocacy", lean: detail.adv, app: detail.advApp, was: snap.advDetail, common: snap.advCommon },
          { flank: "receptivity", lean: detail.rec, app: detail.recApp, was: snap.recDetail, common: snap.recCommon }
        ];
        sides.forEach(function(s) {
          if (s.lean === null || s.lean === undefined) {
            if (s.was) actions.push({ kind: "clear", flank: s.flank });
            return;
          }
          if (s.was && Math.round(s.was.lean) === Math.round(s.lean) && Math.round(s.was.app) === Math.round(s.app)) return;
          if (snap.giveReceive) {
            actions.push({ kind: "flat", flank: s.flank,
              values: s.flank === "advocacy"
                ? { give: liveClamp(s.lean), giveIntensity: liveClamp(s.app) }
                : { receive: liveClamp(s.lean), receiveIntensity: liveClamp(s.app) } });
          } else if (snap.single && snap.classic) {
            if (!actions.some(function(x) { return x.kind === "scalar"; })) {
              actions.push({ kind: "scalar", flank: s.flank, value: liveClamp(s.lean) });
            }
          } else if (snap.single) {
            var bag = { give: liveClamp(s.lean), intensity: liveClamp(s.app) };
            if (snap.keys.length) bag[snap.keys[0]] = liveClamp(s.lean);
            actions.push({ kind: "placement", flank: s.flank, bag: bag });
          } else if (snap.keys.length === 1 && snap.keys[0] === "line" || (info.topic && info.topic.widget === "trilinear-line")) {
            actions.push({ kind: "placement", flank: s.flank,
              bag: { line: liveClamp(s.lean), intensity: liveClamp(s.app) } });
          } else if (snap.keys.length === 2) {
            var bag2 = { intensity: liveClamp(s.app) };
            bag2[snap.keys[0]] = liveClamp(s.common - s.lean);
            bag2[snap.keys[1]] = liveClamp(s.common + s.lean);
            actions.push({ kind: "placement", flank: s.flank, bag: bag2, common: s.common });
          } else {
            actions.push({ kind: "placement", flank: s.flank,
              bag: { line: liveClamp(s.lean), intensity: liveClamp(s.app) } });
          }
        });
        return actions;
      }
      ["advocacy", "receptivity"].forEach(function(flank) {
        var rawFlank = raw ? raw[flank] : null;
        var snapRaw = flank === "advocacy" ? snap.advRaw : snap.recRaw;
        if (!liveFlankDiffers(snapRaw, rawFlank, snap.keys)) return;
        var poleKeys = rawFlank ? Object.keys(rawFlank).filter(function(k) { return k !== "intensity"; }) : [];
        if (!poleKeys.length) { actions.push({ kind: "clear", flank: flank }); return; }
        var bag = {};
        snap.keys.forEach(function(k) { bag[k] = liveClamp(rawFlank[k]); });
        var isRadar = ["diamond","star","hexad","heptad","octad","nonad","decad"].indexOf(snap.shape) >= 0;
        if (isRadar || snap.shape === "sliders" || snap.shape === "monopole") {
          var best = 0, bestAbs = -1;
          snap.keys.forEach(function(k) { if (Math.abs(bag[k]) > bestAbs) { bestAbs = Math.abs(bag[k]); best = bag[k]; } });
          bag.intensity = best;
        } else {
          bag.intensity = Math.max(-300, Math.min(300, Math.round(Number(rawFlank.intensity) || 0)));
        }
        actions.push({ kind: "placement", flank: flank, bag: bag });
      });
      return actions;
    }
    function liveApplyActions(pid, tid, snap, raw, detail, actions) {
      var store = window.FlexcapadesStore;
      actions.forEach(function(act) {
        if (act.kind === "placement" && typeof window.sxWritePlacement === "function") {
          window.sxWritePlacement(tid, act.flank, act.bag, pid);
        } else if (act.kind === "flat") {
          /* Through the flank setter so a fresh empty-template
             profile mints a real one on first write, as every
             app surface did before. */
          if (typeof sxStoreFlankRating === "function") {
            Object.keys(act.values).forEach(function(k) {
              sxStoreFlankRating(tid, k, act.values[k], false, pid);
            });
          } else if (store && typeof store.setRating === "function") {
            store.setRating(pid, tid, act.values);
          }
        } else if (act.kind === "scalar") {
          var ratings = window.SX.State && typeof window.SX.State.getRatings === "function"
            ? window.SX.State.getRatings(pid) : null;
          var sk = window.SX && typeof window.SX.SX_RESPONSA_STORAGE_KEY === "function"
            ? window.SX.SX_RESPONSA_STORAGE_KEY(tid) : tid;
          if (ratings && sk) { ratings[sk] = act.value; if (store && store.markDirty) store.markDirty(pid); }
        } else if (act.kind === "clear") {
          if (window.SX.sxClearAdvocacyReceptivity) window.SX.sxClearAdvocacyReceptivity(tid, act.flank, pid);
          var ratings = window.SX.State && typeof window.SX.State.getRatings === "function"
            ? window.SX.State.getRatings(pid) : null;
          var sk2 = window.SX && typeof window.SX.SX_RESPONSA_STORAGE_KEY === "function"
            ? window.SX.SX_RESPONSA_STORAGE_KEY(tid) : tid;
          if (ratings && sk2 && ratings[sk2] && typeof ratings[sk2] === "object") {
            if (act.flank === "advocacy") { delete ratings[sk2].give; delete ratings[sk2].giveIntensity; }
            else { delete ratings[sk2].receive; delete ratings[sk2].receiveIntensity; }
            if (store && store.markDirty) store.markDirty(pid);
          }
        }
        if (window.SX.sxSetFlankSource) {
          try { window.SX.sxSetFlankSource(pid, tid, act.flank, "manual"); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("03f0-canonical-widget-host.js:314", _); }
        }
      });
      // Advance the snapshot to what was just written so the next
      // diff is exact.
      if (raw === null) { snap.advRaw = null; snap.recRaw = null; return; }
      if (detail) {
        snap.advDetail = detail.adv === null ? null : { lean: detail.adv, app: detail.advApp };
        snap.recDetail = detail.rec === null ? null : { lean: detail.rec, app: detail.recApp };
      }
      if (raw) {
        if (raw.advocacy) snap.advRaw = Object.assign({}, raw.advocacy);
        if (raw.receptivity) snap.recRaw = Object.assign({}, raw.receptivity);
      }
    }
        window.SX = window.SX || {};
        window.SX.sxCanonicalTopicInfo = sxCanonicalTopicInfo;
        window.SX.sxStewardLiveTopicInfo = sxCanonicalTopicInfo;
        window.SX.sxLiveWidgetSeed = liveWidgetSeed;
        window.SX.sxLiveWidgetWritePlan = liveWidgetWritePlan;
        window.SX.sxLiveApplyActions = liveApplyActions;
        function sxCanonicalRecord(pid, tid) {
            var store = window.FlexcapadesStore;
            var r = (pid && store && typeof store.getRating === "function") ? store.getRating(pid, tid) : null;
            return (r && (typeof r === "object" || typeof r === "number")) ? r : {};
        }
        /* Mount the canonical widget for one topic into container.
           opts: { compact, hideTitle, disabled, onRelease, onWrite,
           ghost, getReasonState, onReasonToggle }. Ghost is a
           provisional inferred overlay only; it never writes.
           No recording profile: visible, inert, dimmed, never writes.
           Returns true when mounted. */
        /* Foreign-widget wandering (2026-12-19): a topic from
           another map, fetched by the room, mounts through the
           same canonical host. info is built from the home
           skin's own topic record; profileId is the rater's
           HOME-map partition record (same UUID), so writes
           never contaminate the room-map profile. */
        function sxForeignTopicInfo(skin, topic) {
            if (!skin || !topic || !topic.id) return null;
            var poles = (Array.isArray(topic.poles) ? topic.poles : [])
                .map(function (pp) { return { key: pp.key, label: pp.label || pp.key }; });
            var isGiveReceive = topic.widget === "give-receive" ||
                (poles.length === 2 && poles[0].key === "give" && poles[1].key === "receive");
            var rec = {
                id: topic.id,
                name: topic.name || topic.id,
                question: topic.question || "",
                type: topic.type || null,
                widget: topic.widget || null,
                poles: isGiveReceive && !poles.length ? [] : poles,
                give_label: topic.giveLabel || topic.give_label || null,
                receive_label: topic.receiveLabel || topic.receive_label || null,
                glyph: topic.glyph || null,
                hovertip: topic.hovertip && typeof topic.hovertip === "object"
                    ? topic.hovertip : { issue: topic.question || "", poles: [] },
                research: topic.research || undefined
            };
            return {
                id: topic.id, label: topic.name || topic.id,
                question: rec.question, poles: poles, lineEnds: null,
                single: poles.length === 1,
                stance: skin !== "sexcapades",
                skin: skin, widget: rec.widget, type: rec.type,
                topic: rec, foreign: true
            };
        }
        function sxMountCanonicalWidget(container, topicId, profileId, opts) {
            opts = opts || {};
            if (!container || !topicId) return false;
            var info = opts.foreignTopic
                ? sxForeignTopicInfo(opts.foreignTopic.skin, opts.foreignTopic.topic)
                : sxCanonicalTopicInfo(topicId);
            if (!info || !window.SXPlacardWidget || typeof window.SXPlacardWidget.mount !== "function") {
                container.textContent = (info ? info.label : topicId) + " — widget library unavailable.";
                return false;
            }
            var pid = profileId || null;
            var seeded = liveWidgetSeed(info, sxCanonicalRecord(pid, topicId));
            var snap = seeded.snap;
            var wopts = seeded.opts;
            wopts.ghost = opts.ghost || null;
            wopts.compact = !!opts.compact;
            wopts.hideTitle = !!opts.hideTitle;
            wopts.disabled = !!opts.disabled || !pid;
            wopts.onChange = function(raw, detail) {
                if (!pid || wopts.disabled) return;
                var actions = liveWidgetWritePlan(info, snap, raw, detail);
                /* Ghost adjust (2026-12-17): while a provisional
                   ghost proposal is pending, dragging is an
                   adjustment candidate, not a commit. The host
                   room owns Confirm/Dismiss; only Confirm applies
                   through sxApplyCanonicalCandidate below. */
                var defer = typeof opts.deferWrites === "function"
                    ? !!opts.deferWrites() : !!opts.deferWrites;
                if (defer) {
                    if (typeof opts.onProvisional === "function") {
                        opts.onProvisional(raw, detail, actions);
                    }
                    return;
                }
                if (actions.length) {
                    liveApplyActions(pid, topicId, snap, raw, detail, actions);
                    try { if (window.SX.sxStats) window.SX.sxStats.topicRated(topicId, opts.skin || undefined); } catch (e) { window.SX.sxErrLog("stats-rated", e); }
                    if (typeof opts.onWrite === "function") opts.onWrite(actions);
                }
            };
            wopts.onRelease = function(detail) {
                if (typeof opts.onRelease === "function") opts.onRelease(detail);
            };
            /* Pole-tip influential reasons (2026-12-17): the tip is
               the primary reason-selection surface. Default storage
               is the person's own profile manual weight on the named
               flank — a tap sends nothing and never moves a rating.
               A host (Session room) may override both hooks to add
               live Steward highlights and Signal Steward consent. */
            wopts.getReasonState = typeof opts.getReasonState === "function"
                ? opts.getReasonState
                : function(reasonId, poleKey, flank) {
                    try { if (window.SX.sxStats) window.SX.sxStats.reasonExposure(topicId, reasonId, poleKey, flank, "shown", opts.skin || undefined); } catch (e) { window.SX.sxErrLog("stats-reason", e); }
                    if (!pid || typeof window.__sxGetReasonWeights !== "function") return {};
                    var w = (window.__sxGetReasonWeights(pid, topicId) || {})[reasonId];
                    return { selected: !!(w && w.source === "manual" &&
                        Number(w.weight) > 0 && (!w.flank || w.flank === flank)) };
                };
            wopts.onReasonToggle = typeof opts.onReasonToggle === "function"
                ? opts.onReasonToggle
                : function(ref) {
                    if (!pid || wopts.disabled) return false;
                    var w = typeof window.__sxGetReasonWeights === "function"
                        ? (window.__sxGetReasonWeights(pid, topicId) || {})[ref.reasonId] : null;
                    var selected = !!(w && w.source === "manual" &&
                        Number(w.weight) > 0 && (!w.flank || w.flank === ref.flank));
                    if (selected) {
                        return typeof window.__sxClearReasonWeight === "function" &&
                            window.__sxClearReasonWeight(pid, topicId, ref.reasonId);
                    }
                    return typeof window.__sxSetReasonWeight === "function" &&
                        window.__sxSetReasonWeight(pid, topicId, ref.reasonId, 100, "manual", ref.flank);
                };
            container.innerHTML = "";
            // Identity clarity (2026-12-17): every host widget
            // states which profile it records into, in every view
            // (Session host/guest, Hot List, placard, map). A
            // sample/archetype or missing profile says Not
            // recording instead of silently writing nowhere.
            if (!opts.hideIdentity) {
                var badge = document.createElement("p");
                badge.className = "sx-widget-identity safety-hint";
                badge.setAttribute("data-recording-as", "");
                var store0 = window.FlexcapadesStore;
                var pname = pid && store0 && typeof store0.getProfileName === "function"
                    ? String(store0.getProfileName(pid) || "") : "";
                var puuid = pid && store0 && typeof store0.getProfileUuid === "function"
                    ? store0.getProfileUuid(pid) : null;
                badge.textContent = pid
                    ? "Recording as: " + (pname || "your profile") +
                      (puuid ? " · profile " + puuid : "")
                    : "Not recording — no own profile is active for this widget.";
                container.appendChild(badge);
            }
            var hostEl = document.createElement("div");
            hostEl.className = "sx-canonical-host";
            hostEl.setAttribute("data-canonical-topic", topicId);
            container.appendChild(hostEl);
            try { if (window.SX.sxStats) window.SX.sxStats.topicShown(topicId, opts.skin || undefined); } catch (e) { window.SX.sxErrLog("stats-shown", e); }
            window.SXPlacardWidget.mount(hostEl, wopts);
            container.__sxCanonical = { topicId: topicId, profileId: pid, snap: snap, info: info };
            container.__sxSetGhost = function(ghost) {
                return typeof hostEl.__sxSetGhost === "function"
                    ? hostEl.__sxSetGhost(ghost) : null;
            };
            container.__sxRefreshPoleTipReasons = function() {
                return typeof hostEl.__sxRefreshPoleTipReasons === "function"
                    ? hostEl.__sxRefreshPoleTipReasons() : false;
            };
            return true;
        }
        /* Confirm a ghost candidate (2026-12-17): apply ONLY the
           proposed/adjusted flanks through the existing placement
           write path. candidate is either an adjusted drag
           {raw, detail} or a proposal {flanks: {advocacy|
           receptivity|give|receive: {leaning, appetite} |
           {poles: {key: value}, intensity}}}. An unproposed flank
           keeps its confirmed value exactly (missing stays
           missing, never neutral); flanks are never blended.
           Returns the write actions applied (possibly empty when
           the ghost already matches the confirmed position). */
        function sxApplyCanonicalCandidate(topicId, profileId, candidate, opts) {
            if (!topicId || !profileId || !candidate) return null;
            var info = opts && opts.foreignTopic ? sxForeignTopicInfo(opts.foreignTopic.skin, opts.foreignTopic.topic) : sxCanonicalTopicInfo(topicId);
            if (!info) return null;
            var seeded = liveWidgetSeed(info, sxCanonicalRecord(profileId, topicId));
            var snap = seeded.snap;
            var raw = candidate.raw !== undefined ? candidate.raw : null;
            var detail = candidate.detail || null;
            if (!candidate.raw && candidate.flanks) {
                var flanks = candidate.flanks;
                var adv = flanks.advocacy || flanks.give || null;
                var rec = flanks.receptivity || flanks.receive || null;
                if (snap.shape === "cross" || snap.single) {
                    /* Poles+intensity suggestion on a line topic (m110):
                       derive leaning/appetite exactly as the renderer
                       draws it, so Confirm saves what was shown. An
                       omitted flank keeps its confirmed detail (or
                       stays unset) — never neutral, never invented. */
                    var lineFlank = function (flank) {
                        if (!flank) return null;
                        if (Number.isFinite(flank.leaning)) return flank;
                        if (flank.poles && typeof flank.poles === "object") {
                            var vals = snap.keys.map(function (k) {
                                return Number(flank.poles[k]);
                            });
                            if (vals.length === 1 && !Number.isFinite(vals[0])) {
                                var sole = Object.keys(flank.poles);
                                if (sole.length === 1) vals[0] = Number(flank.poles[sole[0]]);
                            }
                            if (vals.length && vals.every(Number.isFinite)) {
                                var lean = vals.length === 1 ? vals[0]
                                    : Math.round((vals[1] - vals[0]) / 2);
                                return { leaning: lean,
                                    appetite: Number.isFinite(flank.intensity)
                                        ? flank.intensity : lean };
                            }
                        }
                        return null;
                    };
                    adv = lineFlank(adv); rec = lineFlank(rec);
                    detail = {
                        adv: adv ? adv.leaning : (snap.advDetail ? snap.advDetail.lean : null),
                        advApp: adv ? adv.appetite : (snap.advDetail ? snap.advDetail.app : 0),
                        rec: rec ? rec.leaning : (snap.recDetail ? snap.recDetail.lean : null),
                        recApp: rec ? rec.appetite : (snap.recDetail ? snap.recDetail.app : 0)
                    };
                    raw = {
                        advocacy: { intensity: detail.advApp },
                        receptivity: { intensity: detail.recApp }
                    };
                } else {
                    function shapeRaw(flank, snapRaw) {
                        if (!flank) return Object.assign({}, snapRaw);
                        var out = { intensity: flank.intensity == null ? 100 : flank.intensity };
                        snap.keys.forEach(function(k) {
                            out[k] = flank.poles && typeof flank.poles[k] === "number"
                                ? flank.poles[k] : 0;
                        });
                        return out;
                    }
                    raw = {
                        advocacy: shapeRaw(adv, snap.advRaw),
                        receptivity: shapeRaw(rec, snap.recRaw)
                    };
                    detail = null;
                }
            }
            var actions = liveWidgetWritePlan(info, snap, raw, detail);
            if (actions.length) {
                liveApplyActions(profileId, topicId, snap, raw, detail, actions);
            }
            return actions;
        }
        window.SX.sxApplyCanonicalCandidate = sxApplyCanonicalCandidate;
        /* Clear both flanks of a topic through the same paths the
           widget writes (placement clearer + flat mirror). */
        function sxClearCanonicalTopic(topicId, profileId) {
            if (!topicId || !profileId) return;
            var info = sxCanonicalTopicInfo(topicId);
            var seeded = liveWidgetSeed(info || { id: topicId, poles: [] }, sxCanonicalRecord(profileId, topicId));
            liveApplyActions(profileId, topicId, seeded.snap, null, null, [
                { kind: "clear", flank: "advocacy" },
                { kind: "clear", flank: "receptivity" }
            ]);
        }
        window.SX.sxMountCanonicalWidget = sxMountCanonicalWidget;
        window.SX.sxForeignTopicInfo = sxForeignTopicInfo;
        window.SX.sxClearCanonicalTopic = sxClearCanonicalTopic;
