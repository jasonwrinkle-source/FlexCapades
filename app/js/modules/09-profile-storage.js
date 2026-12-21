/* ---- module: profile-storage (folded from patches.js) ---- */

window.SX.sxInit(function () {
(function () {
  var storageKey = "sexcapades_2x_remembered_profiles";
  // Profile storage schema version (2026-11-28): every payload written
  // carries { v: PROFILE_STORAGE_VERSION, ... }. Readers run the payload
  // through migrateStoredProfilePayload, which is THE place future format
  // changes hang their migrations (one case per version step).
  var PROFILE_STORAGE_VERSION = 18;
  window.SX.sxMigrateBatch6 = sxMigrateBatch6;
  window.SX.sxMigrateBatch4 = sxMigrateBatch4;
  window.SX.sxMigrateBatch3 = sxMigrateBatch3;
  var rememberFlagKey = "sexcapades_2x_remember_on";
  var rememberEnabled = false;
  var saveTimer = null;

  function checkbox() {
    return SexcapadesRuntime.DOM.byId("rememberProfileCheckbox2x");
  }

  function profilesApi() {
    return window.Sexcapades2xProfiles || null;
  }

  var storageEverLoaded = false;
  var isRestoring = false;
  // In-flight restore, for saves requested while it runs: they
  // wait for it instead of being refused (Jason, 2026-12-21 —
  // turning Remember on started the async restore and the save
  // button's immediate saveNow() failed on isRestoring alone).
  var restorePromise = null;
  var restoreDoneResolve = null;
  // Restore fail-safe (2026-12-20 Quest banner): a profile that fails
  // to restore stays in storage untouched. saveNow must never prune
  // it just because it is not open, and the bottom restore prompt
  // must not re-offer what the banner already reported.
  var failedRestoreIds = {};
  var restoreAttempted = false;

  function migrateStoredProfilePayload(payload) {
    if (!payload || typeof payload !== "object") return payload;
    var v = typeof payload.v === "number" ? payload.v : 0;
    if (v > PROFILE_STORAGE_VERSION) return payload; // written by a newer build; leave it alone
    while (v < PROFILE_STORAGE_VERSION) {
      if (v === 0) {
        // v0 -> v1: pre-version payloads were either the v1 wrapper without
        // the stamp, or a bare profiles map. Normalize both to the wrapper.
        if (!payload.profiles) payload = { profiles: payload };
        payload.v = 1;
      }
      if (v === 1) {
        // v1 -> v2: Matter pole renames (item 55, 2026-11-29) — the
        // Expectations poles hype / reality became breakthrough-near /
        // oversold, and the Fusion pole pursue-both became
        // multi-concept-portfolio. Rewrite the old pole keys inside
        // every stored profile's ratings so saved Matter profiles keep
        // those ratings on the current poles (the import path runs the
        // same remap in sxMigrateMatterPoleRenames). A value already
        // stored under the new key wins.
        var renames = {
          xma0011: { hype: "breakthrough-near", reality: "oversold" },
          xma0013: { "pursue-both": "multi-concept-portfolio" }
        };
        var profiles = payload.profiles || {};
        Object.keys(profiles).forEach(function (pid) {
          var ratings = profiles[pid] && profiles[pid].ratings;
          if (!ratings || typeof ratings !== "object") return;
          Object.keys(renames).forEach(function (tid) {
            var entry = ratings[tid];
            if (!entry || typeof entry !== "object") return;
            ["advocacy", "receptivity"].forEach(function (flank) {
              var f = entry[flank];
              if (!f || typeof f !== "object") return;
              Object.keys(renames[tid]).forEach(function (oldKey) {
                if (!Object.prototype.hasOwnProperty.call(f, oldKey)) return;
                var newKey = renames[tid][oldKey];
                if (!Object.prototype.hasOwnProperty.call(f, newKey)) f[newKey] = f[oldKey];
                delete f[oldKey];
              });
            });
          });
        });
        payload.v = 2;
      }
      if (v === 2) {
        // v2 -> v3: Quest rating-coherence shapes (owner order
        // 2026-11-30, implementing the Quest audit fixes). Three line
        // topics became triangles (Loot, Advancement, Build
        // optimisation — the last also reordered, which a bare line
        // position cannot survive); Teaching and Moral dilemmas became
        // give/receive pairs; the Phones and Character death singles
        // were replaced by multi-pole topics whose scales cannot carry
        // the old single number, so those two ratings retire to
        // unrated. A line position converts to pole weights exactly:
        // a position is an adjacent mix of the three poles. The import
        // path runs the same transforms in
        // sxMigrateQuestCoherenceShapes. Pre-rename Quanta profiles
        // are skipped — their xqu keys are not Quest topics.
        var lineTopics = {
          xqu0080: ["the-point", "incidental", "a-tool"],
          xqu0081: ["xp-based", "milestone-based", "skill-based"],
          xqu0082: ["optimised", "expressive", "balanced"]
        };
        var pairTopics = ["xqu0064", "xqu0044"];
        var retireTopics = ["xqu0063", "xqu0032"];
        var lineToWeights = function (val, keys) {
          var p = Math.max(-100, Math.min(100, Math.round(Number(val) || 0)));
          var w = {};
          if (p >= 0) { w[keys[0]] = 0; w[keys[1]] = 100 - p; w[keys[2]] = p; }
          else { w[keys[0]] = -p; w[keys[1]] = 100 + p; w[keys[2]] = 0; }
          return w;
        };
        var convertEntry = function (entry, keys) {
          if (!entry || typeof entry !== "object") return entry;
          if (Number.isFinite(Number(entry.line))) {
            var w = lineToWeights(entry.line, keys);
            delete entry.line;
            Object.keys(w).forEach(function (k) { entry[k] = w[k]; });
          }
          ["advocacy", "receptivity"].forEach(function (flank) {
            var f = entry[flank];
            if (!f || typeof f !== "object") return;
            if (!Number.isFinite(Number(f.line))) return;
            var fw = lineToWeights(f.line, keys);
            delete f.line;
            Object.keys(fw).forEach(function (k) {
              if (!Object.prototype.hasOwnProperty.call(f, k)) f[k] = fw[k];
            });
          });
          return entry;
        };
        var profiles3 = payload.profiles || {};
        Object.keys(profiles3).forEach(function (pid) {
          var prof = profiles3[pid];
          if (!prof || typeof prof !== "object") return;
          if (String(prof.skin || "").toLowerCase() === "quantacapades") return;
          var ratings = prof.ratings;
          if (!ratings || typeof ratings !== "object") return;
          retireTopics.forEach(function (tid) { delete ratings[tid]; });
          pairTopics.forEach(function (tid) {
            if (typeof ratings[tid] === "number") {
              ratings[tid] = { give: ratings[tid], receive: ratings[tid] };
            }
          });
          Object.keys(lineTopics).forEach(function (tid) {
            if (ratings[tid]) ratings[tid] = convertEntry(ratings[tid], lineTopics[tid]);
          });
        });
        payload.v = 3;
      }
      if (v === 3) {
        // v3 -> v4: Quest Character voices & accents (xqu0041) became
        // a give/receive pair (owner ruling 2026-11-30, ChatGPT's
        // proposal adopted): a stored single number lands on both
        // flanks, the same rule the v3 step applied to Teaching and
        // Moral dilemmas. The import path runs the same transform in
        // sxMigrateQuestCoherenceShapes. Pre-rename Quanta profiles
        // are skipped — their xqu keys are not Quest topics.
        var profiles4 = payload.profiles || {};
        Object.keys(profiles4).forEach(function (pid) {
          var prof4 = profiles4[pid];
          if (!prof4 || typeof prof4 !== "object") return;
          if (String(prof4.skin || "").toLowerCase() === "quantacapades") return;
          var ratings4 = prof4.ratings;
          if (!ratings4 || typeof ratings4 !== "object") return;
          if (typeof ratings4.xqu0041 === "number") {
            ratings4.xqu0041 = { give: ratings4.xqu0041, receive: ratings4.xqu0041 };
          }
        });
        payload.v = 4;
      }

      if (v === 4) {
        // v4 -> v5: widget-fit shape changes (owner rulings,
        // 2026-11-30). Trilinear-line topics converted to triangles:
        // a stored line position becomes pole weights exactly.
        // Trilinear-line topics whose middle and end poles swapped:
        // positions at p >= 0 remap to 100 - p exactly; positions at
        // p < 0 become pole weights under the old pole order. Lingua
        // topics that carried the legacy widget name "line" held
        // per-pole cross-slider values; the line position keeps the
        // balance between the first two poles. The import path runs
        // the same transforms in sxMigrateWidgetFitShapes.
        var WF_TRI = {
          techcapades: { xte0034: ["safety-issue", "justice-issue", "price-worth-paying"], xte0037: ["commons-threat", "safety-tool", "technically-impossible"], xte0038: ["ban", "commons-problem", "inevitable"], xte0039: ["exploitation", "efficiency", "power-problem"], xte0040: ["break-up", "earned", "concentration-danger"] },
          vocapades: { xvo0029: ["trap", "security", "responsibility"], xvo0031: ["duty", "cost", "part-of-mission"], xvo0033: ["rivals", "allies", "fellow-travellers"] },
          simulcapades: { xsi0041: ["brute-force-long-unbiased-trajectories", "enhanced-biasing-metadynamics-umbrella", "path-sampling-and-markov-state-models"] },
          chemcapades: { xch0041: ["design", "supply", "geopolitical"] },
          poliscapades: { xpo0091: ["foreign-aid", "military-intervention", "non-intervention"] },
          expericapades: { xex0032: ["generously", "sparingly", "differently"] },
          mattercapades: { xma0031: ["manageable", "unmanageable", "proliferation"] },
          forescapades: { xfo0048: ["sunday-is-kept-holy", "rest-from-labor", "sunday-is-for-worship"] },
          dancecapades: { xda0084: ["ronda", "jam-circle", "lanes"], xda0085: ["part-of-the-dance", "irrelevant", "identity"], xda0086: ["drilling", "social", "improvisation"] },
          flexcapades: { xfl0001: ["placard-first", "map-first", "hot-list-first"], xfl0005: ["cross-play", "straight-talk", "circle-minus-indaba"], xfl0012: ["after", "before", "dont-write"], xfl0019: ["count-every-visit", "count-nothing", "no-opinion"] },
          biocapades: { xbi0042: ["instrumental", "intrinsic", "material"], xbi0043: ["selected-effect", "organizational", "designable"] },
          aesthcapades: { xae0039: ["singular-physical-aura", "open-remix-collage", "generative-co-creation"], xae0049: ["catharsis", "affirmation", "impossible-now"], xae0050: ["superiority", "incongruity", "relief"] },
          philoscapades: { xph0025: ["regular-succession", "real-powers", "manipulability"], xph0026: ["psychological", "bodily", "no-self"], xph0030: ["concrete-worlds", "only-actual", "ersatz"] },
          quantacapades: { xqa0033: ["testable", "untestable", "question-misposed"] },
          linguacapades: { xli0016: ["english", "auxiliary", "machine"], xli0029: ["immersion", "grammar-first", "both-in-turn"], xli0036: ["true-universals", "no-universals", "stylistic-universals"], xli0037: ["speech-primary", "writing-primary", "both-realisations"] },
          dharmacapades: { xdh0041: ["equal", "restricted", "sect-dependent"] }
        };
        var WF_RE = {
          poliscapades: { xpo0090: ["stand-with-israel", "palestinian-self-determination", "two-state-negotiated-settlement"], xpo0108: ["official", "not-official", "accommodation"] },
          expericapades: { xex0009: ["general", "specialized", "hybrid"] },
          mattercapades: { xma0030: ["reduction", "irreducible", "grounded"] },
          forescapades: { xfo0116: ["accept", "specially-created", "soul-added"] },
          theoricapades: { xth0032: ["revisable", "not-revisable", "revisable-in-form"] },
          philoscapades: { xph0027: ["realist", "instrumentalist", "structural-realist"] },
          vocapades: { xvo0030: ["required", "wasteful", "bounded"] },
          fastcapades: { xfa0029: ["does-not-count", "counts", "depends-on-intention"] },
          flexcapades: { xfl0002: ["leaning-is-the-rating", "appetite-is-the-rating", "both-every-time"] },
          biocapades: { xbi0018: ["instinct-leads", "learning-leads", "instincts-to-learn"] },
          aesthcapades: { xae0046: ["gives-knowledge", "no-knowledge", "emotional-knowledge"] }
        };
        var WF_LINGUA = { xli0001: ["standard", "register", "descriptivism"], xli0010: ["mentalese", "framing", "determinism"] };
        var wfLineToWeights = function (val, keys) {
          var p = Math.max(-100, Math.min(100, Math.round(Number(val) || 0)));
          var w = {};
          if (p >= 0) { w[keys[0]] = 0; w[keys[1]] = 100 - p; w[keys[2]] = p; }
          else { w[keys[0]] = -p; w[keys[1]] = 100 + p; w[keys[2]] = 0; }
          return w;
        };
        var wfConvertEntry = function (entry, keys) {
          if (!entry || typeof entry !== "object") return;
          if (Number.isFinite(Number(entry.line))) {
            var w = wfLineToWeights(entry.line, keys);
            delete entry.line;
            Object.keys(w).forEach(function (k) { entry[k] = w[k]; });
          }
          ["advocacy", "receptivity"].forEach(function (flank) {
            var f = entry[flank];
            if (!f || typeof f !== "object") return;
            if (!Number.isFinite(Number(f.line))) return;
            var fw = wfLineToWeights(f.line, keys);
            delete f.line;
            Object.keys(fw).forEach(function (k) {
              if (!Object.prototype.hasOwnProperty.call(f, k)) f[k] = fw[k];
            });
          });
        };
        var wfRemapEntry = function (entry, keys) {
          if (!entry || typeof entry !== "object") return;
          var remap = function (holder) {
            if (!holder || typeof holder !== "object") return;
            if (!Number.isFinite(Number(holder.line))) return;
            var p = Math.max(-100, Math.min(100, Math.round(Number(holder.line))));
            if (p >= 0) {
              holder.line = 100 - p;
              if (Number.isFinite(Number(holder.intensity))) holder.intensity = holder.line;
            } else {
              var w = wfLineToWeights(p, keys);
              delete holder.line;
              Object.keys(w).forEach(function (k) {
                if (!Object.prototype.hasOwnProperty.call(holder, k)) holder[k] = w[k];
              });
              var best = null;
              [keys[0], keys[2], keys[1]].forEach(function (k) {
                if (Number.isFinite(Number(holder[k])) && (null === best || Math.abs(holder[k]) > Math.abs(holder[best]))) best = k;
              });
              if (null !== best) holder.intensity = holder[best];
            }
          };
          remap(entry);
          ["advocacy", "receptivity"].forEach(function (flank) { remap(entry[flank]); });
        };
        var profiles5 = payload.profiles || {};
        Object.keys(profiles5).forEach(function (pid) {
          var prof = profiles5[pid];
          if (!prof || typeof prof !== "object") return;
          var skin = String(prof.skin || "").toLowerCase();
          var ratings = prof.ratings;
          if (!ratings || typeof ratings !== "object") return;
          var tri = WF_TRI[skin] || {};
          Object.keys(tri).forEach(function (tid) {
            if (ratings[tid]) wfConvertEntry(ratings[tid], tri[tid]);
          });
          var re = WF_RE[skin] || {};
          Object.keys(re).forEach(function (tid) {
            if (ratings[tid]) wfRemapEntry(ratings[tid], re[tid]);
          });
          if ("linguacapades" === skin) {
            Object.keys(WF_LINGUA).forEach(function (tid) {
              var entry = ratings[tid];
              if (!entry || typeof entry !== "object") return;
              var keys = WF_LINGUA[tid];
              var conv = function (holder) {
                if (!holder || typeof holder !== "object") return;
                if (Number.isFinite(Number(holder.line))) return;
                var a = Number(holder[keys[0]]), b = Number(holder[keys[1]]);
                if (!Number.isFinite(a) && !Number.isFinite(b)) return;
                var pos = Math.max(-100, Math.min(100, Math.round(((Number.isFinite(b) ? b : 0) - (Number.isFinite(a) ? a : 0)) / 2)));
                delete holder[keys[0]]; delete holder[keys[1]]; delete holder[keys[2]];
                holder.line = pos;
              };
              conv(entry);
              ["advocacy", "receptivity"].forEach(function (flank) { conv(entry[flank]); });
            });
          }
        });
        payload.v = 5;
      }
      if (v === 5) {
        // v5 -> v6: widget-fit strict-opposites conversions (owner
        // ruling relayed as YOBICHE-2026-11-30-WIDGET-001, built
        // 2026-12-01). Two-pole topics whose poles are opposite ends
        // of one dimension moved from the switchbox to the trilinear
        // line: a stored per-pole flank becomes the line position,
        // keeping the balance between the poles ((b - a) / 2) — the
        // same transform the v5 Lingua case applies. One Fores topic
        // moved to a monopole slider: its dropped pole was the bare
        // negation of the kept one, so the key is simply removed.
        // The import path runs the same transforms in
        // sxMigrateWidgetFitShapes.
        var WF_BIPOLAR = {
          poliscapades: { xpo0094: ["expert-agency-autonomy", "elected-executive-control"], xpo0095: ["counter-majoritarian-checks", "direct-popular-mandate"], xpo0096: ["procedural-state-neutrality", "substantive-moral-formation"], xpo0105: ["popular-election-of-senators", "state-legislatures-choose-senators"], xpo0111: ["winner-take-all", "proportional-representation"] },
          techcapades: { xte0021: ["tools-carry-built-in-logic", "humans-shape-every-outcome"], xte0025: ["human-provenance-copyright", "open-training-synthesis"], xte0027: ["user-serviceable-rootable", "sealed-appliance-security"], xte0029: ["age-gated-delay-bans", "guided-early-digital-literacy"], xte0030: ["continuous-sensor-tracking", "unmeasured-somatic-intuition"], xte0031: ["ar-vr-spatial-worlds", "screen-light-physical-presence"], xte0032: ["centralized-mega-scale", "distributed-micro-resilience"], xte0033: ["censorship-resistant-ledgers", "regulated-sovereign-money"] },
          vocapades: { xvo0023: ["high-savings-minimalism", "present-tense-generosity"], xvo0024: ["individual-merit-negotiation", "collective-union-solidarity"], xvo0025: ["compressed-egalitarian-pay", "steep-performance-differentiation"] },
          nouscapades: { xno0042: ["non-conscious-signaling", "slow-vegetative-awareness"], xno0043: ["desirable-digital-continuance", "uncanny-copy-trap"], xno0044: ["brain-state-without-content", "window-into-ground-of-being"], xno0045: ["cognitive-perturbation", "epistemic-insight-tool"], xno0046: ["continuous-scale-of-selves", "sharp-neural-threshold"], xno0047: ["non-physical-form-attractors", "purely-emergent-physical-dynamics"], xno0048: ["stored-anatomical-set-point", "local-neighbor-rules-only"], xno0049: ["plasticity-leads-genetic-fixation", "random-mutation-remains-primary"], xno0050: ["embrace-hybrid-collective-minds", "guard-individual-biological-boundaries"] },
          philoscapades: { xph0017: ["person-affecting-focus", "longtermist-aggregation"], xph0018: ["internalist-mental-content", "externalist-world-hooked"], xph0020: ["epicurean-tranquility", "fierce-refusal-grief"], xph0021: ["naturalized-continuity", "autonomous-first-philosophy"], xph0023: ["epiphenomenal-passenger", "downward-mental-causation"] },
          linguacapades: { xli0004: ["historical", "phonemic"], xli0005: ["borrowing", "purism"], xli0006: ["norm", "vernacular"], xli0008: ["distinct", "translanguaging"], xli0011: ["innate", "usage"], xli0018: ["immersion", "heritage-maintenance"], xli0023: ["plain", "baroque"], xli0031: ["foreignizing", "domesticating"] },
          dancecapades: { xda0075: ["feather-light-sensitivity", "grounded-elastic-tension"], xda0077: ["earthy-downward-pulse", "buoyant-lifted-suspension"], xda0080: ["clean-minimalist-lines", "expressive-solo-flair"], xda0081: ["earnest-romantic-focus", "cheeky-mischief-sabotage"], xda0082: ["zero-unsolicited-teaching", "welcoming-real-time-tweaks"], xda0083: ["rooted-cultural-lineage", "borderless-hybrid-fusion"] },
          flexcapades: { xfl0003: ["two-lines-one-puck-each", "one-number-is-enough"], xfl0007: ["lower-wins", "higher-wins"] },
          forescapades: { xfo0096: ["right-belief-primary", "right-practice-primary"], xfo0108: ["one-god", "many-gods"], xfo0109: ["refuse", "permit"], xfo0111: ["eternal", "ends-at-death"], xfo0115: ["only-144000", "open-to-all"] },
          biocapades: { xbi0003: ["fully-alive-agents", "non-living-parasites"] },
          fastcapades: { xfa0032: ["part-of-the-fast", "separate"] }
        };
        var WF_MONOPOLE = {
          forescapades: { xfo0110: ["exaltation", "not-possible"] }
        };
        var wfBipolarEntry = function (entry, keys) {
          if (!entry || typeof entry !== "object") return;
          var conv = function (holder) {
            if (!holder || typeof holder !== "object") return;
            if (Number.isFinite(Number(holder.line))) return;
            var a = Number(holder[keys[0]]), b = Number(holder[keys[1]]);
            if (!Number.isFinite(a) && !Number.isFinite(b)) return;
            var pos = Math.max(-100, Math.min(100, Math.round(((Number.isFinite(b) ? b : 0) - (Number.isFinite(a) ? a : 0)) / 2)));
            delete holder[keys[0]]; delete holder[keys[1]];
            holder.line = pos;
          };
          conv(entry);
          ["advocacy", "receptivity"].forEach(function (flank) { conv(entry[flank]); });
        };
        var wfMonopoleEntry = function (entry, keep, drop) {
          if (!entry || typeof entry !== "object") return;
          var strip = function (holder) {
            if (!holder || typeof holder !== "object") return;
            delete holder[drop];
            // intensity was the signed strongest pole, often the
            // dropped negation's value; with one pole left it is
            // that pole's value (or nothing, if unrated).
            if (Number.isFinite(Number(holder.intensity))) {
              if (Number.isFinite(Number(holder[keep]))) holder.intensity = holder[keep];
              else delete holder.intensity;
            }
          };
          strip(entry);
          ["advocacy", "receptivity"].forEach(function (flank) { strip(entry[flank]); });
        };
        var profiles6 = payload.profiles || {};
        Object.keys(profiles6).forEach(function (pid) {
          var prof = profiles6[pid];
          if (!prof || typeof prof !== "object") return;
          var skin = String(prof.skin || "").toLowerCase();
          var ratings = prof.ratings;
          if (!ratings || typeof ratings !== "object") return;
          var bip = WF_BIPOLAR[skin] || {};
          Object.keys(bip).forEach(function (tid) {
            if (ratings[tid]) wfBipolarEntry(ratings[tid], bip[tid]);
          });
          var mono = WF_MONOPOLE[skin] || {};
          Object.keys(mono).forEach(function (tid) {
            if (ratings[tid]) wfMonopoleEntry(ratings[tid], mono[tid][0], mono[tid][1]);
          });
        });
        payload.v = 6;
      }
      if (v === 6) {
        // v6 -> v7: the held widget-fit topics ruled on 2026-12-01
        // (relayed as YOBICHE-2026-12-01-WIDGET-005, confirmed by the
        // owner in chat). Three Lingua topics convert from per-pole
        // sliders to the trilinear line, and Dry fasting (xfa0007)
        // converts the same way alongside its pole rewording; the
        // transform is the v6 one. The import path runs the same
        // transforms in sxMigrateWidgetFitShapes.
        var WF7_BIPOLAR = {
          linguacapades: { xli0024: ["trust-the-drift", "hold-the-line"], xli0025: ["adopt-early", "make-them-earn-it"], xli0030: ["a-real-window", "a-soft-slope"] },
          fastcapades: { xfa0007: ["always-hydrate-generously", "dawn-to-dusk-or-short-dry-fasts"] }
        };
        var wf7BipolarEntry = function (entry, keys) {
          if (!entry || typeof entry !== "object") return;
          var conv = function (holder) {
            if (!holder || typeof holder !== "object") return;
            if (Number.isFinite(Number(holder.line))) return;
            var a = Number(holder[keys[0]]), b = Number(holder[keys[1]]);
            if (!Number.isFinite(a) && !Number.isFinite(b)) return;
            var pos = Math.max(-100, Math.min(100, Math.round(((Number.isFinite(b) ? b : 0) - (Number.isFinite(a) ? a : 0)) / 2)));
            delete holder[keys[0]]; delete holder[keys[1]];
            holder.line = pos;
          };
          conv(entry);
          ["advocacy", "receptivity"].forEach(function (flank) { conv(entry[flank]); });
        };
        var profiles7 = payload.profiles || {};
        Object.keys(profiles7).forEach(function (pid) {
          var prof = profiles7[pid];
          if (!prof || typeof prof !== "object") return;
          var skin = String(prof.skin || "").toLowerCase();
          var ratings = prof.ratings;
          if (!ratings || typeof ratings !== "object") return;
          var bip = WF7_BIPOLAR[skin] || {};
          Object.keys(bip).forEach(function (tid) {
            if (ratings[tid]) wf7BipolarEntry(ratings[tid], bip[tid]);
          });
        });
        payload.v = 7;
      }
      if (v === 7) {
        // v7 -> v8: Priesthood and race (xfo0118) was re-poled on
        // 2026-12-01 (owner ruling). The old poles (excluded /
        // admitted) were historical states; the new poles
        // (revelation / social-pressure) are causes, so a stored
        // rating on the old poles cannot be carried onto the new
        // ones. The rating is dropped; the topic can be re-rated in
        // its new form. The import path drops it the same way in
        // sxMigrateWidgetFitShapes.
        var profiles8 = payload.profiles || {};
        Object.keys(profiles8).forEach(function (pid) {
          var prof = profiles8[pid];
          if (!prof || typeof prof !== "object") return;
          if (String(prof.skin || "").toLowerCase() !== "forescapades") return;
          if (prof.ratings) delete prof.ratings.xfo0118;
        });
        payload.v = 8;
      }
      if (v === 8) {
        // v8 -> v9: Nous architecture batch (2026-12-16). Re-poled,
        // narrowed, split, and retired Nous topics archive their exact
        // old rating and provenance in droppedKeys and return unrated;
        // nothing is averaged or silently reinterpreted. Current saves
        // wrap each profile as {data: {...}, savedAt}, so unwrap that
        // shape (and tolerate a bare profile). The import path runs
        // the same archive in sxMigrateNousArchitectureBatch, keyed by
        // taxonomyVersion so post-batch ratings are never archived.
        var nousArchive = {
          xno0002: "Cognitive light cone: reach of concern",
          xno0008: "Where a self ends",
          xno0010: "The size of a self's goals",
          xno0030: "The expanding moral circle",
          xno0035: "Your own light cone",
          xno0040: "Large Language Models",
          xno0042: "Plants & Fungal Networks",
          xno0043: "Mind Uploading & Digital Afterlives",
          xno0044: "Meditation & Pure Awareness",
          xno0045: "Psychedelics & Ego Dissolution",
          xno0046: "Cognitive light cone: continuity and threshold",
          xno0047: "Platonic Space of Patterns",
          xno0048: "Target Morphology & Anatomical Homeostasis",
          xno0050: "Redrawing the Human Cognitive Light Cone",
          xno0051: "Ethics of Synthetic Morphology",
          xno0052: "Qualia, real or illusion?",
          xno0053: "Does cognition need feeling?",
          xno0054: "The combination problem",
          xno0055: "Free will"
        };
        var profiles9 = payload.profiles || {};
        Object.keys(profiles9).forEach(function (pid) {
          var entry = profiles9[pid];
          var prof = entry && typeof entry === "object" && entry.data && typeof entry.data === "object"
            ? entry.data : entry;
          if (!prof || typeof prof !== "object" || prof.sampleProfile) return;
          var skin = String(prof.skin || "").toLowerCase();
          if (skin && skin !== "nouscapades") return;
          if (!skin && !(prof.ratings && Object.keys(prof.ratings).some(function (k) { return /^xno\d+$/.test(k); }))) return;
          if (!Array.isArray(prof.droppedKeys)) prof.droppedKeys = [];
          Object.keys(nousArchive).forEach(function (tid) {
            ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"].forEach(function (section) {
              var map = prof[section];
              if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, tid)) return;
              var rec = {
                key: tid,
                section: section,
                value: map[tid],
                kind: "retired",
                label: nousArchive[tid]
              };
              var exists = prof.droppedKeys.some(function (old) {
                return old && old.key === rec.key && old.section === rec.section &&
                  JSON.stringify(old.value) === JSON.stringify(rec.value);
              });
              if (!exists) prof.droppedKeys.push(rec);
              delete map[tid];
            });
          });
          var history9 = prof.conversationHistory;
          if (history9 && typeof history9 === "object") {
            [ "entries", "futureQuestions" ].forEach(function (section) {
              if (!Array.isArray(history9[section])) return;
              var kept9 = [];
              history9[section].forEach(function (entry) {
                var tid = entry && entry.topic;
                if (tid && Object.prototype.hasOwnProperty.call(nousArchive, tid)) {
                  var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: nousArchive[tid] };
                  var exists = prof.droppedKeys.some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                      JSON.stringify(old.value) === JSON.stringify(rec.value);
                  });
                  if (!exists) prof.droppedKeys.push(rec);
                } else kept9.push(entry);
              });
              history9[section] = kept9;
            });
            if (history9.fatigue && typeof history9.fatigue === "object") {
              Object.keys(nousArchive).forEach(function (tid) { delete history9.fatigue[tid]; });
            }
          }
          if (prof.conversationFatigue && typeof prof.conversationFatigue === "object" && prof.conversationFatigue.topics) {
            Object.keys(nousArchive).forEach(function (tid) { delete prof.conversationFatigue.topics[tid]; });
          }
          prof.taxonomyVersion = "2026-12-16";
        });
        payload.v = 9;
      }
      if (v === 9) {
        // v9 -> v10: geometry splits/merges (Jason approved
        // 2026-12-16). Crossed-axis ratings archive in droppedKeys
        // and the four end poles start at no position; the lumped
        // ultralight pole archives alone, other dark-matter poles
        // keep theirs; Sex merge ratings carry to the survivor only
        // when the survivor is unrated, otherwise the retired rating
        // archives. Never averaged. Import path:
        // sxMigrateGeometrySplitsMerges, taxonomyVersion 2026-12-16.1.
        var geoSplits = {
          praxicapades: { xpr0069: "Cognitive Working Style" },
          simulcapades: { xsi0074: "Flagship Community Codes vs. Bespoke Research Scripts" },
          quantacapades: { xqa0065: "Toy Models vs. Realistic Complexity & Analytic vs. Symbolic Tools" },
          chemcapades: { xch0075: "Human Craftsmanship vs. Automated & ML-Driven Labs", xch0047: "Retrosynthetic Design Philosophy" },
          theoricapades: { xth0043: "Examples vs. Axioms & Computation vs. Functoriality" }
        };
        var geoMerges = { t0155: ["t0154", "Vinyl"], t0312: ["t0089", "Urethral"] };
        var geoSections = ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"];
        var profiles10 = payload.profiles || {};
        Object.keys(profiles10).forEach(function (pid) {
          var entry = profiles10[pid];
          var prof = entry && typeof entry === "object" && entry.data && typeof entry.data === "object"
            ? entry.data : entry;
          if (!prof || typeof prof !== "object" || prof.sampleProfile) return;
          if (typeof prof.taxonomyVersion === "string" && prof.taxonomyVersion >= "2026-12-16.1") return;
          var skin = String(prof.skin || "").toLowerCase();
          if (!Array.isArray(prof.droppedKeys)) prof.droppedKeys = [];
          var archive10 = function (tid, section, value, label) {
            var rec = { key: tid, section: section, value: value, kind: "retired", label: label };
            var exists = prof.droppedKeys.some(function (old) {
              return old && old.key === rec.key && old.section === rec.section &&
                JSON.stringify(old.value) === JSON.stringify(rec.value);
            });
            if (!exists) prof.droppedKeys.push(rec);
          };
          Object.keys(geoSplits).forEach(function (splitSkin) {
            if (skin && skin !== splitSkin) return;
            Object.keys(geoSplits[splitSkin]).forEach(function (tid) {
              geoSections.forEach(function (section) {
                var map = prof[section];
                if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, tid)) return;
                archive10(tid, section, map[tid], geoSplits[splitSkin][tid]);
                delete map[tid];
              });
            });
          });
          if (!skin || skin === "quantacapades") {
            var dm = prof.ratings && prof.ratings.xqa0050;
            if (dm && typeof dm === "object") {
              ["advocacy", "receptivity"].forEach(function (flank) {
                var f = dm[flank];
                if (f && typeof f === "object" && Object.prototype.hasOwnProperty.call(f, "ultralight-wave-fuzzy-axions")) {
                  archive10("xqa0050", "ratings." + flank + ".ultralight-wave-fuzzy-axions",
                    f["ultralight-wave-fuzzy-axions"], "Ultralight Wave / Fuzzy Axions");
                  delete f["ultralight-wave-fuzzy-axions"];
                }
              });
            }
          }
          if (!skin || skin === "sexcapades") {
            Object.keys(geoMerges).forEach(function (retiredId) {
              var survivorId = geoMerges[retiredId][0], label = geoMerges[retiredId][1];
              geoSections.forEach(function (section) {
                var map = prof[section];
                if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, retiredId)) return;
                if (!Object.prototype.hasOwnProperty.call(map, survivorId)) map[survivorId] = map[retiredId];
                else archive10(retiredId, section, map[retiredId], label);
                delete map[retiredId];
              });
            });
          }
          prof.taxonomyVersion = "2026-12-16.1";
        });
        payload.v = 10;
      }
      if (v === 10) {
        // v10 -> v11: Polis unified integration (2026-12-17).
        // Changed-meaning Polis topics archive exact old ratings
        // in droppedKeys and return unrated; never averaged or
        // invented. Import path: sxMigratePolisUnified,
        // taxonomyVersion 2026-12-17.
        var polisArchive = {
          xpo0013: "Minimum wage",
          xpo0015: "Income tax rates",
          xpo0017: "Federal Spending",
          xpo0022: "Economic rivalry",
          xpo0023: "Monetary Policy",
          xpo0028: "Housing affordability",
          xpo0032: "Behavioral Health",
          xpo0036: "Climate Change",
          xpo0040: "Electric vehicles",
          xpo0042: "Land stewardship",
          xpo0044: "Border Enforcement",
          xpo0045: "Deportation",
          xpo0054: "Voting Systems",
          xpo0056: "Political status",
          xpo0057: "Supreme Court",
          xpo0058: "Judicial appointments",
          xpo0063: "Free Speech",
          xpo0066: "Reproductive Care",
          xpo0068: "LGBTQ+ rights",
          xpo0069: "Religious liberty",
          xpo0074: "Drug Policy",
          xpo0081: "Curriculum",
          xpo0083: "College Affordability",
          xpo0090: "The Middle East",
          xpo0091: "Foreign Aid",
          xpo0098: "The income tax",
          xpo0099: "Section 230 and platform liability",
          xpo0102: "The monetary standard",
          xpo0103: "International institutions",
          xpo0107: "Term limits for Congress",
          xpo0109: "Net neutrality",
          xpo0110: "Federal funding of abortion",
          xpo0111: "Proportional representation"
        };
        var polisSections = ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"];
        var profiles11 = payload.profiles || {};
        Object.keys(profiles11).forEach(function (pid) {
          var entry = profiles11[pid];
          var prof = entry && typeof entry === "object" && entry.data && typeof entry.data === "object"
            ? entry.data : entry;
          if (!prof || typeof prof !== "object" || prof.sampleProfile) return;
          if (typeof prof.taxonomyVersion === "string" && prof.taxonomyVersion >= "2026-12-17") return;
          var skin = String(prof.skin || "").toLowerCase();
          if (skin && skin !== "poliscapades") return;
          if (!skin && !(prof.ratings && Object.keys(prof.ratings).some(function (k) { return /^xpo\d+$/.test(k); }))) return;
          if (!Array.isArray(prof.droppedKeys)) prof.droppedKeys = [];
          Object.keys(polisArchive).forEach(function (tid) {
            polisSections.forEach(function (section) {
              var map = prof[section];
              if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, tid)) return;
              var rec = { key: tid, section: section, value: map[tid],
                kind: "retired", label: polisArchive[tid] };
              var exists = prof.droppedKeys.some(function (old) {
                return old && old.key === rec.key && old.section === rec.section &&
                  JSON.stringify(old.value) === JSON.stringify(rec.value);
              });
              if (!exists) prof.droppedKeys.push(rec);
              delete map[tid];
            });
          });
          var history11 = prof.conversationHistory;
          if (history11 && typeof history11 === "object") {
            [ "entries", "futureQuestions" ].forEach(function (section) {
              if (!Array.isArray(history11[section])) return;
              var kept11 = [];
              history11[section].forEach(function (entry) {
                var tid = entry && entry.topic;
                if (tid && Object.prototype.hasOwnProperty.call(polisArchive, tid)) {
                  var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: polisArchive[tid] };
                  var exists = prof.droppedKeys.some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                      JSON.stringify(old.value) === JSON.stringify(rec.value);
                  });
                  if (!exists) prof.droppedKeys.push(rec);
                } else kept11.push(entry);
              });
              history11[section] = kept11;
            });
            if (history11.fatigue && typeof history11.fatigue === "object") {
              Object.keys(polisArchive).forEach(function (tid) { delete history11.fatigue[tid]; });
            }
          }
          if (prof.conversationFatigue && typeof prof.conversationFatigue === "object" && prof.conversationFatigue.topics) {
            Object.keys(polisArchive).forEach(function (tid) { delete prof.conversationFatigue.topics[tid]; });
          }
          prof.taxonomyVersion = "2026-12-17";
        });
        payload.v = 11;
      }
      if (v === 11) {
        // v11 -> v12: Nous pilot-rulings reconciliation
        // (2026-12-17.1). Topics whose meaning or ID shifted
        // between the retained Nous line and the rulings line
        // archive exact old ratings in droppedKeys and return
        // unrated; never averaged or reinterpreted. Import path:
        // sxMigrateNousArchitectureBatch retained-line stage.
        var nousRulingsArchive = {
          xno0002: "How far a self can reach",
          xno0030: "Should the moral circle keep expanding?",
          xno0035: "How far should your concern reach?",
          xno0040: "What is happening inside large language models?",
          xno0042: "Do plants and fungal networks experience anything?",
          xno0043: "Would an upload still be you?",
          xno0046: "Is the cognitive light cone a good measure of a self?",
          xno0047: "Platonic Space of Patterns",
          xno0050: "Should we merge our minds with our tools?",
          xno0053: "Does cognition need feeling?",
          xno0054: "The combination problem",
          xno0055: "Free will",
          xno0061: "Precaution for possible machine sentience",
          xno0062: "Would you choose to upload?",
          xno0063: "What is mind, fundamentally?",
          xno0064: "What makes a being count morally?",
          xno0065: "Can a collective be a self?",
          xno0066: "Consent to being reprogrammed"
        };
        var nousSections = ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"];
        var profiles12 = payload.profiles || {};
        Object.keys(profiles12).forEach(function (pid) {
          var entry = profiles12[pid];
          var prof = entry && typeof entry === "object" && entry.data && typeof entry.data === "object"
            ? entry.data : entry;
          if (!prof || typeof prof !== "object" || prof.sampleProfile) return;
          if (typeof prof.taxonomyVersion === "string" && prof.taxonomyVersion >= "2026-12-17.1") return;
          var skin = String(prof.skin || "").toLowerCase();
          if (skin && skin !== "nouscapades") return;
          if (!skin && !(prof.ratings && Object.keys(prof.ratings).some(function (k) { return /^xno\d+$/.test(k); }))) return;
          if (!Array.isArray(prof.droppedKeys)) prof.droppedKeys = [];
          Object.keys(nousRulingsArchive).forEach(function (tid) {
            nousSections.forEach(function (section) {
              var map = prof[section];
              if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, tid)) return;
              var rec = { key: tid, section: section, value: map[tid],
                kind: "retired", label: nousRulingsArchive[tid] };
              var exists = prof.droppedKeys.some(function (old) {
                return old && old.key === rec.key && old.section === rec.section &&
                  JSON.stringify(old.value) === JSON.stringify(rec.value);
              });
              if (!exists) prof.droppedKeys.push(rec);
              delete map[tid];
            });
          });
          var history12 = prof.conversationHistory;
          if (history12 && typeof history12 === "object") {
            [ "entries", "futureQuestions" ].forEach(function (section) {
              if (!Array.isArray(history12[section])) return;
              var kept12 = [];
              history12[section].forEach(function (entry) {
                var tid = entry && entry.topic;
                if (tid && Object.prototype.hasOwnProperty.call(nousRulingsArchive, tid)) {
                  var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: nousRulingsArchive[tid] };
                  var exists = prof.droppedKeys.some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                      JSON.stringify(old.value) === JSON.stringify(rec.value);
                  });
                  if (!exists) prof.droppedKeys.push(rec);
                } else kept12.push(entry);
              });
              history12[section] = kept12;
            });
            if (history12.fatigue && typeof history12.fatigue === "object") {
              Object.keys(nousRulingsArchive).forEach(function (tid) { delete history12.fatigue[tid]; });
            }
          }
          if (prof.conversationFatigue && typeof prof.conversationFatigue === "object" && prof.conversationFatigue.topics) {
            Object.keys(nousRulingsArchive).forEach(function (tid) { delete prof.conversationFatigue.topics[tid]; });
          }
          prof.taxonomyVersion = "2026-12-17.1";
        });
        payload.v = 12;
      }
      if (v === 12) {
        // v12 -> v13: Sex appropriateness Batch 1 (2026-12-17.2,
        // Jason rulings 2026-12-17). 88 Sex topics were re-poled,
        // split, refocused, or retired (20 tombstones), so a
        // pre-batch rating cannot be carried onto the new meaning.
        // Archive the exact old rating and provenance in
        // droppedKeys and return unrated; never averaged or
        // reinterpreted. Import path: sxMigrateSexBatch1.
        var sexBatch1Archive = {
          t0004: "Reward & correction",
          t0017: "Female Supremacy",
          t0021: "Pro Domme",
          t0036: "Speech restriction",
          t0049: "Waterbondage",
          t0081: "Ball Kicking",
          t0082: "Ballbusting",
          t0084: "Cock and Ball Torture",
          t0086: "Knife Play",
          t0098: "Temperature",
          t0101: "Electrical Play",
          t0121: "ABDL",
          t0122: "DDlg",
          t0124: "Infantilism",
          t0125: "Caregiver",
          t0126: "Mommy/girl",
          t0127: "Authority roles",
          t0129: "Doctor/patient",
          t0130: "Medical",
          t0132: "Gor",
          t0136: "Pet",
          t0140: "Creature fantasy",
          t0142: "Historical",
          t0143: "Pirates",
          t0148: "Robots",
          t0166: "Heels & boots",
          t0167: "High Heels",
          t0168: "Pumps",
          t0176: "Uniforms (general)",
          t0181: "Lingerie",
          t0195: "Inflatables",
          t0196: "Harnesses",
          t0206: "Bald Girls",
          t0212: "Depilation",
          t0230: "BBC",
          t0237: "Body worship",
          t0239: "Degradation",
          t0244: "Fear",
          t0245: "Fear Play",
          t0246: "Interrogation",
          t0247: "Military Interrogation",
          t0263: "Dirty talk",
          t0266: "Watching & being watched",
          t0267: "Private Media",
          t0268: "Performance for a partner",
          t0269: "Public Play",
          t0271: "Sexting",
          t0275: "Fetish Models",
          t0278: "Threesomes",
          t0279: "Group encounters",
          t0280: "Swinging",
          t0281: "Bull / Hotwife / Cuckold",
          t0286: "FMF threesomes",
          t0287: "Interracial Sex",
          t0306: "Penetration",
          t0309: "Stretching",
          t0311: "Pumping",
          t0316: "Squirting",
          t0318: "Cowgirl",
          t0319: "Doggystyle",
          t0321: "Reverse cowgirl",
          t0322: "Spooning",
          t0326: "Orgasm control",
          t0334: "Edge Play",
          t0336: "Tease & Denial",
          t0346: "Liquor",
          t0347: "Douching",
          t0359: "Acts of service",
          t0370: "French Maids",
          t0371: "Maid",
          t0379: "Mythical creatures",
          t0380: "Aliens",
          t0384: "Gender Play",
          t0385: "Crossdressing",
          t0406: "Cuckqueen / stag / vixen",
          t0407: "Top / bottom / side",
          t0409: "Sensation / power / intimacy",
          t0414: "Orgasm dynamics",
          t0415: "Intimacy geometry",
          t0418: "Erotic intimacy languages",
          t0423: "BDSM archetypes",
          t0424: "Sensory modalities",
          t0430: "Exclusivity & Openness",
          t0433: "Compersion",
          t0434: "24/7 or scene-only",
          t0435: "Financial domination",
          t0436: "MMF threesomes",
          t0437: "Race play"
        };
        var sexSections = ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"];
        var profiles13 = payload.profiles || {};
        Object.keys(profiles13).forEach(function (pid) {
          var entry = profiles13[pid];
          var prof = entry && typeof entry === "object" && entry.data && typeof entry.data === "object"
            ? entry.data : entry;
          if (!prof || typeof prof !== "object" || prof.sampleProfile) return;
          if (typeof prof.taxonomyVersion === "string" && prof.taxonomyVersion >= "2026-12-17.2") return;
          var skin = String(prof.skin || "").toLowerCase();
          if (skin && skin !== "sexcapades") return;
          if (!skin && !(prof.ratings && Object.keys(prof.ratings).some(function (k) { return /^t\d{4}$/.test(k); }))) return;
          if (!Array.isArray(prof.droppedKeys)) prof.droppedKeys = [];
          Object.keys(sexBatch1Archive).forEach(function (tid) {
            sexSections.forEach(function (section) {
              var map = prof[section];
              if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, tid)) return;
              var rec = { key: tid, section: section, value: map[tid],
                kind: "retired", label: sexBatch1Archive[tid] };
              var exists = prof.droppedKeys.some(function (old) {
                return old && old.key === rec.key && old.section === rec.section &&
                  JSON.stringify(old.value) === JSON.stringify(rec.value);
              });
              if (!exists) prof.droppedKeys.push(rec);
              delete map[tid];
            });
          });
          var history13 = prof.conversationHistory;
          if (history13 && typeof history13 === "object") {
            [ "entries", "futureQuestions" ].forEach(function (section) {
              if (!Array.isArray(history13[section])) return;
              var kept13 = [];
              history13[section].forEach(function (entry) {
                var tid = entry && entry.topic;
                if (tid && Object.prototype.hasOwnProperty.call(sexBatch1Archive, tid)) {
                  var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: sexBatch1Archive[tid] };
                  var exists = prof.droppedKeys.some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                      JSON.stringify(old.value) === JSON.stringify(rec.value);
                  });
                  if (!exists) prof.droppedKeys.push(rec);
                } else kept13.push(entry);
              });
              history13[section] = kept13;
            });
            if (history13.fatigue && typeof history13.fatigue === "object") {
              Object.keys(sexBatch1Archive).forEach(function (tid) { delete history13.fatigue[tid]; });
            }
          }
          if (prof.conversationFatigue && typeof prof.conversationFatigue === "object" && prof.conversationFatigue.topics) {
            Object.keys(sexBatch1Archive).forEach(function (tid) { delete prof.conversationFatigue.topics[tid]; });
          }
          prof.taxonomyVersion = "2026-12-17.2";
        });
        payload.v = 13;
      }
      if (v === 13) {
        // v13 -> v14: Sex profile labels + gap topics
        // (2026-12-17.3, Jason rulings 2026-12-17). BDSM
        // archetypes (t0423), Top / bottom / side (t0407), and
        // Erotic love styles (t0420) retired as rated topics;
        // their poles are now unrated self-declared profile
        // labels. Archive the exact old rating in droppedKeys
        // and return unrated; never averaged, never silently
        // converted into a label (the editor suggests, the
        // person confirms). Import: sxMigrateSexProfileLabels.
        var sexLabelsArchive = {
          t0407: "Top / bottom / side",
          t0420: "Erotic love styles",
          t0423: "BDSM archetypes"
        };
        var sexLabelsSections = ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"];
        var profiles14 = payload.profiles || {};
        Object.keys(profiles14).forEach(function (pid) {
          var entry = profiles14[pid];
          var prof = entry && typeof entry === "object" && entry.data && typeof entry.data === "object"
            ? entry.data : entry;
          if (!prof || typeof prof !== "object" || prof.sampleProfile) return;
          if (typeof prof.taxonomyVersion === "string" && prof.taxonomyVersion >= "2026-12-17.3") return;
          var skin = String(prof.skin || "").toLowerCase();
          if (skin && skin !== "sexcapades") return;
          if (!skin && !(prof.ratings && Object.keys(prof.ratings).some(function (k) { return /^t\d{4}$/.test(k); }))) return;
          if (!Array.isArray(prof.droppedKeys)) prof.droppedKeys = [];
          Object.keys(sexLabelsArchive).forEach(function (tid) {
            sexLabelsSections.forEach(function (section) {
              var map = prof[section];
              if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, tid)) return;
              var rec = { key: tid, section: section, value: map[tid],
                kind: "retired", label: sexLabelsArchive[tid] };
              var exists = prof.droppedKeys.some(function (old) {
                return old && old.key === rec.key && old.section === rec.section &&
                  JSON.stringify(old.value) === JSON.stringify(rec.value);
              });
              if (!exists) prof.droppedKeys.push(rec);
              delete map[tid];
            });
          });
          var history14 = prof.conversationHistory;
          if (history14 && typeof history14 === "object") {
            [ "entries", "futureQuestions" ].forEach(function (section) {
              if (!Array.isArray(history14[section])) return;
              var kept14 = [];
              history14[section].forEach(function (entry) {
                var tid = entry && entry.topic;
                if (tid && Object.prototype.hasOwnProperty.call(sexLabelsArchive, tid)) {
                  var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: sexLabelsArchive[tid] };
                  var exists = prof.droppedKeys.some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                      JSON.stringify(old.value) === JSON.stringify(rec.value);
                  });
                  if (!exists) prof.droppedKeys.push(rec);
                } else kept14.push(entry);
              });
              history14[section] = kept14;
            });
            if (history14.fatigue && typeof history14.fatigue === "object") {
              Object.keys(sexLabelsArchive).forEach(function (tid) { delete history14.fatigue[tid]; });
            }
          }
          if (prof.conversationFatigue && typeof prof.conversationFatigue === "object" && prof.conversationFatigue.topics) {
            Object.keys(sexLabelsArchive).forEach(function (tid) { delete prof.conversationFatigue.topics[tid]; });
          }
          prof.taxonomyVersion = "2026-12-17.3";
        });
        payload.v = 14;
      }
      if (v === 14) {
        // v14 -> v15: Batch 5 appropriateness (2026-12-17.4).
        // Archive exact old ratings on re-pole/split/merge topics
        // across Meta/Sage/Discourse/Aesth/Bio/Dharma; additive and
        // wording topics keep ratings; Sage departing brand poles
        // archive pole-level. Import: sxMigrateBatch5.
        var batch5Archive = {
                "metaindabacapades": {
                                "xmi0005": "Sequence",
                                "xmi0020": "Revision disclosure",
                                "xmi0025": "Consent",
                                "xmi0038": "Authority",
                                "xmi0043": "Reasons",
                                "xmi0046": "Longitudinal records",
                                "xmi0049": "Failure",
                                "xmi0052": "The promise",
                                "xmi0053": "Broadcast",
                                "xmi0054": "The audience",
                                "xmi0055": "Surprised by itself",
                                "xmi0056": "The name",
                                "xmi0057": "The map itself"
                },
                "discoursecapades": {
                                "xdi0015": "Emotion",
                                "xdi0017": "Silence",
                                "xdi0019": "Speaking opportunity",
                                "xdi0023": "Transparency",
                                "xdi0045": "Reconciliation",
                                "xdi0047": "Exclusion",
                                "xdi0049": "When dialogue should stop",
                                "xdi0050": "Bad faith",
                                "xdi0051": "Reading a departure"
                },
                "sagecapades": {
                                "xsa0006": "Best model for images (and media)",
                                "xsa0010": "Free-tier limits",
                                "xsa0014": "API versus chat",
                                "xsa0015": "Open weights",
                                "xsa0016": "Running models locally",
                                "xsa0022": "Hallucinations",
                                "xsa0030": "Switching cost",
                                "xsa0031": "Ecosystem lock-in",
                                "xsa0036": "Model memory"
                },
                "aesthcapades": {
                                "xae0008": "Fiction",
                                "xae0009": "Story focus",
                                "xae0011": "Enhancement",
                                "xae0013": "Fashion",
                                "xae0028": "Keto",
                                "xae0036": "Surface vs. Depth",
                                "xae0038": "Truth to Materials",
                                "xae0041": "Ambiguity vs. Closure",
                                "xae0046": "What art knows",
                                "xae0047": "Craft and the useful arts",
                                "xae0048": "Can taste be learned?"
                },
                "biocapades": {
                                "xbi0002": "Origin of life",
                                "xbi0003": "Viruses & borderline entities",
                                "xbi0004": "Extremophiles",
                                "xbi0005": "Synthetic life",
                                "xbi0009": "Contingency vs. convergence",
                                "xbi0010": "The pace of change",
                                "xbi0011": "Genetic drift",
                                "xbi0023": "Why sex exists",
                                "xbi0028": "Synthetic biology & mirror life",
                                "xbi0031": "Cloning",
                                "xbi0036": "Keystone species",
                                "xbi0038": "Life's probability",
                                "xbi0041": "Finding life changes us",
                                "xbi0046": "Is evolution going anywhere?"
                },
                "dharmacapades": {
                                "xdh0001": "Karma",
                                "xdh0011": "Selfhood",
                                "xdh0022": "Ahimsa: Three Schools",
                                "xdh0028": "Way of life",
                                "xdh0029": "Innate Purity vs. Gradual Purification",
                                "xdh0038": "Liberation for whom?",
                                "xdh0041": "Women's spiritual equality"
                }
};
        var batch5Sections = ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"];
        var profiles15 = payload.profiles || {};
        Object.keys(profiles15).forEach(function (pid) {
          var entry = profiles15[pid];
          var prof = entry && typeof entry === "object" && entry.data && typeof entry.data === "object" ? entry.data : entry;
          if (!prof || typeof prof !== "object" || prof.sampleProfile) return;
          if (typeof prof.taxonomyVersion === "string" && prof.taxonomyVersion >= "2026-12-17.4") return;
          var skin = String(prof.skin || "").toLowerCase();
          if (!skin && prof.ratings) {
            var prefixes = {xmi:"metaindabacapades",xdi:"discoursecapades",xsa:"sagecapades",xae:"aesthcapades",xbi:"biocapades",xdh:"dharmacapades"};
            Object.keys(prof.ratings).some(function (k) { var p=prefixes[k.slice(0,3)]; if (p) { skin=p; return true; } return false; });
          }
          var archive = batch5Archive[skin];
          if (!archive) return;
          if (!Array.isArray(prof.droppedKeys)) prof.droppedKeys = [];
          var pushRec = function (rec) {
            var exists = prof.droppedKeys.some(function (old) { return old && old.key === rec.key && old.section === rec.section && JSON.stringify(old.value) === JSON.stringify(rec.value); });
            if (!exists) prof.droppedKeys.push(rec);
          };
          Object.keys(archive).forEach(function (tid) {
            batch5Sections.forEach(function (section) {
              var map = prof[section];
              if (!map || typeof map !== "object" || !Object.prototype.hasOwnProperty.call(map, tid)) return;
              pushRec({ key: tid, section: section, value: map[tid], kind: "retired", label: archive[tid] });
              delete map[tid];
            });
          });
          if (skin === "sagecapades") {
            [["xsa0002",["deepseek","grok"]],["xsa0005",["grok"]]].forEach(function (pair) {
              ["ratings","actualRatings"].forEach(function (section) {
                var rec0 = prof[section] && prof[section][pair[0]];
                if (!rec0 || typeof rec0 !== "object") return;
                ["advocacy","receptivity"].forEach(function (flank) {
                  var bag = rec0[flank]; if (!bag || typeof bag !== "object") return;
                  pair[1].forEach(function (pole) {
                    if (!Object.prototype.hasOwnProperty.call(bag,pole)) return;
                    pushRec({key:pair[0],section:section+"."+flank+"."+pole,value:bag[pole],kind:"retired",label:pair[0]+" "+pole});
                    delete bag[pole];
                  });
                });
              });
            });
          }
          var history15 = prof.conversationHistory;
          if (history15 && typeof history15 === "object") {
            [ "entries", "futureQuestions" ].forEach(function (section) {
              if (!Array.isArray(history15[section])) return;
              var kept15 = [];
              history15[section].forEach(function (entry) {
                var tid = entry && entry.topic;
                if (tid && Object.prototype.hasOwnProperty.call(archive, tid)) pushRec({ key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: archive[tid] });
                else kept15.push(entry);
              });
              history15[section] = kept15;
            });
            if (history15.fatigue && typeof history15.fatigue === "object") Object.keys(archive).forEach(function (tid) { delete history15.fatigue[tid]; });
          }
          if (prof.conversationFatigue && typeof prof.conversationFatigue === "object" && prof.conversationFatigue.topics) Object.keys(archive).forEach(function (tid) { delete prof.conversationFatigue.topics[tid]; });
          prof.taxonomyVersion = "2026-12-17.4";
        });
        payload.v = 15;
      }
      if (v === 15) {
        for (const entry of Object.values(payload.profiles || {})) {
          const profile = entry && entry.data && typeof entry.data === "object" ? entry.data : entry;
          if (!profile || typeof profile !== "object") continue;
          const records = Array.isArray(profile.droppedKeys) ? profile.droppedKeys : [];
          sxMigrateBatch3(profile, [], records);
          if (records.length) profile.droppedKeys = records;
        }
        payload.v = 16;
      }
      if (v === 16) {
        for (const entry of Object.values(payload.profiles || {})) {
          const profile = entry && entry.data && typeof entry.data === "object" ? entry.data : entry;
          if (!profile || typeof profile !== "object") continue;
          const records = Array.isArray(profile.droppedKeys) ? profile.droppedKeys : [];
          sxMigrateBatch6(profile, [], records);
          if (records.length) profile.droppedKeys = records;
        }
        payload.v = 17;
      }
      if (v === 17) {
        for (const entry of Object.values(payload.profiles || {})) {
          const profile = entry && entry.data && typeof entry.data === "object" ? entry.data : entry;
          if (!profile || typeof profile !== "object") continue;
          const records = Array.isArray(profile.droppedKeys) ? profile.droppedKeys : [];
          sxMigrateBatch4(profile, [], records);
          if (records.length) profile.droppedKeys = records;
        }
        payload.v = 18;
      }
      v = payload.v;
    }
    return payload;
  }


  // Batch 3. Replacements reuse some IDs, so keep the previous meaning
  // alongside each archived value. Shared by storage and file import.
  function sxMigrateBatch3(profile, parked, dropped) {
    if (!profile || typeof profile !== "object" || profile.taxonomyVersion >= "2026-12-19.1") return;
    const labels = {
      "xda0020": "Mambo",
      "xda0047": "Zydeco & Cajun",
      "xda0069": "Dance weekends & exchanges",
      "xda0049": "Declining a dance",
      "xda0054": "Floorcraft",
      "xda0055": "Dips",
      "xda0076": "Role Dialogue",
      "xda0082": "Feedback on the social floor",
      "xda0083": "Tradition vs. Fusion",
      "xda0044": "Square Dancing",
      "xda0045": "Contra Dancing",
      "xsi0010": "Continuity",
      "xsi0017": "Hardware",
      "xsi0019": "Language",
      "xsi0022": "Error bars",
      "xsi0029": "Role",
      "xsi0030": "Are we living in a computer simulation?",
      "xsi0033": "Looking for glitches",
      "xsi0035": "Determinism underneath",
      "xsi0039": "Physics-Based \"Digital Twins\": Genuine Paradigm or Buzzword Hype?",
      "xsi0064": "Algorithmic Innovation vs. Hardware/GPU Scaling",
      "xsi0018": "Processor",
      "xch0011": "Experimentation",
      "xch0014": "Discovery source",
      "xch0015": "Chemistry's identity",
      "xch0016": "The Branches of Chemistry",
      "xch0022": "Chemistry in the Public Eye",
      "xch0024": "Dual-Use Responsibility",
      "xch0026": "Reactivity roles",
      "xch0027": "Systems Chemistry",
      "xch0030": "Nomenclature",
      "xch0031": "Pedagogy",
      "xch0041": "Critical elements",
      "xch0065": "Lipinski's Rule of 5 vs. Beyond-Rule-of-5 Modalities",
      "xch0028": "Catalysis",
      "xpr0018": "Values",
      "xpr0020": "Model complexity",
      "xpr0022": "Habitat",
      "xpr0033": "Information Theory & MDL as Universal Organizing Principle",
      "xpr0049": "Causal Inference Framework Allegiance",
      "xpr0061": "Statistical Data Visualization: Minimalist Integrity vs. Exploratory Interactivity"
    };
    const own = (map, id) => map && typeof map === "object" && Object.prototype.hasOwnProperty.call(map, id);
    let touched = false;
    function archive(id, section, value) {
      touched = true;
      const same = r => r && r.key === id && r.section === section && JSON.stringify(r.value) === JSON.stringify(value);
      if (!parked.some(same) && !dropped.some(same))
        dropped.push({ key: id, section, value, kind: "superseded", label: labels[id] });
    }
    function move(map, section) {
      for (const id of Object.keys(labels)) {
        if (!own(map, id)) continue;
        archive(id, section, map[id]);
        delete map[id];
      }
    }
    for (const section of ["ratings", "actualRatings", "ratingSources", "annotations", "notes", "noteShared",
      "fantasyOnly", "alreadyTried", "profileReasonWeights", "reasonWeights"]) move(profile[section], section);
    const history = profile.conversationHistory;
    if (history) {
      for (const section of ["entries", "futureQuestions"]) {
        if (!Array.isArray(history[section])) continue;
        history[section] = history[section].filter(entry => {
          if (!entry || !own(labels, entry.topic)) return true;
          archive(entry.topic, "conversationHistory." + section, entry);
          return false;
        });
      }
      move(history.fatigue, "conversationHistory.fatigue");
    }
    move(profile.conversationFatigue && profile.conversationFatigue.topics, "conversationFatigue.topics");
    if (touched) profile.taxonomyVersion = "2026-12-19.1";
  }

  // Batch 6 shares one migration between local storage and file imports.
  function sxMigrateBatch6(profile, parked, dropped) {
    if (!profile || typeof profile !== "object" || profile.taxonomyVersion >= "2026-12-20.1") return;
    const labels = {
      "xfa0005": "The evidence question",
      "xfa0006": "Purity of the fast",
      "xfa0007": "Dry fasting",
      "xfa0010": "Cadence & duration",
      "xfa0013": "Autophagy timing",
      "xfa0017": "Sex, cycle & life-stage",
      "xfa0019": "Refeeding syndrome risk",
      "xfa0025": "The shape of hunger",
      "xfa0030": "What breaks a fast?",
      "xfa0033": "Sleep and the fast",
      "xfl0012": "Scribe",
      "xfl0017": "The veil",
      "xfl0019": "Analytics",
      "xfl0020": "The gate",
      "xfl0024": "The guide's shape",
      "xfl0025": "The DJ view",
      "xfl0027": "The civilizational octad",
      "xfl0028": "Who sees what",
      "xfl0030": "Branch ratings and limits",
      "xli0007": "African American English",
      "xli0013": "Bilingual minds",
      "xli0015": "Revival",
      "xli0019": "Dead languages",
      "xli0022": "Emoji",
      "xli0029": "Immersion vs grammar-first",
      "xli0033": "Animal & AI language",
      "xli0034": "Sign languages",
      "xli0036": "Are there true universals?",
      "xli0038": "What counts as a language?",
      "xli0039": "Can a native speaker be wrong?",
      "xoi0001": "Tenure",
      "xoi0007": "Generations",
      "xoi0009": "Care provision",
      "xoi0011": "Daily transport",
      "xoi0018": "Household labor",
      "xoi0019": "Provisioning",
      "xoi0028": "Food pattern",
      "xoi0032": "Mutual aid",
      "xph0001": "The Agrippan Trilemma",
      "xph0002": "Epistemic Grounds",
      "xph0004": "The Mind-Body Ontology Matrix",
      "xph0005": "Free Will & Agency",
      "xph0009": "Meta-Ethics Compass",
      "xph0013": "The Four Theories of Justice",
      "xph0016": "Scope of Moral Circle",
      "xph0019": "Logic & Paradox",
      "xph0022": "Leading Neural Theory",
      "xph0024": "God and the supernatural",
      "xte0022": "Hard Atoms vs. Digital Bits",
      "xte0024": "AI Governance & Safety",
      "xte0034": "Energy and climate cost of compute",
      "xte0035": "Moral status of machine minds",
      "xte0036": "Speech and moderation",
      "xte0037": "Government backdoors",
      "xte0038": "AI weapons and military use",
      "xte0039": "Algorithmic management at work",
      "xte0040": "Platform power and antitrust",
      "xvo0006": "Breadth",
      "xvo0007": "Workplace",
      "xvo0014": "Work Models",
      "xvo0025": "Pay Transparency & Spread",
      "xvo0031": "Mentoring the next generation",
      "xvo0032": "Prestige of the field",
      "xvo0036": "Autonomy at work",
      "xvo0037": "Creative freedom",
      "xvo0038": "Phased retirement"
    };
    const own = (map, id) => map && typeof map === "object" && Object.prototype.hasOwnProperty.call(map, id);
    let touched = false;
    function archive(id, section, value) {
      touched = true;
      const same = r => r && r.key === id && r.section === section && JSON.stringify(r.value) === JSON.stringify(value);
      if (!parked.some(same) && !dropped.some(same))
        dropped.push({ key: id, section, value, kind: "superseded", label: labels[id] || (id === "xfl0023" ? "Roster hosting" : "Eastern stacks") });
    }
    // Named flanks survive a dropped abstention. A line coordinate
    // belongs to the old three-point scale and cannot be reinterpreted.
    for (const [id, key] of [["xfl0023", "dont-care"], ["xfl0026", "not-my-question"]]) {
      for (const section of ["ratings", "actualRatings"]) {
        const map = profile[section];
        if (!own(map, id)) continue;
        const prior = map[id], clean = {};
        for (const side of ["advocacy", "receptivity"]) {
          const bag = prior && prior[side];
          if (!bag || typeof bag !== "object" || own(bag, "line")) continue;
          const next = {...bag};
          delete next[key];
          delete next.intensity;
          const values = Object.values(next).filter(Number.isFinite);
          if (values.length) clean[side] = {...next, intensity: Math.max(...values.map(Math.abs))};
        }
        archive(id, section, prior);
        if (Object.keys(clean).length) map[id] = clean;
        else delete map[id];
      }
    }
    function move(map, section) {
      for (const id of Object.keys(labels)) {
        if (!own(map, id)) continue;
        archive(id, section, map[id]);
        delete map[id];
      }
    }
    for (const section of ["ratings", "actualRatings", "ratingSources", "annotations", "notes", "noteShared",
      "fantasyOnly", "alreadyTried", "profileReasonWeights", "reasonWeights"]) move(profile[section], section);
    const history = profile.conversationHistory;
    if (history) {
      for (const section of ["entries", "futureQuestions"]) {
        if (!Array.isArray(history[section])) continue;
        history[section] = history[section].filter(entry => {
          if (!entry || !own(labels, entry.topic)) return true;
          archive(entry.topic, "conversationHistory." + section, entry);
          return false;
        });
      }
      move(history.fatigue, "conversationHistory.fatigue");
    }
    move(profile.conversationFatigue && profile.conversationFatigue.topics, "conversationFatigue.topics");
    if (touched) profile.taxonomyVersion = "2026-12-20.1";
  }

  // Batch 4 (Jason rulings 2026-12-20): Theorica/Experi/Matter/Quanta
  // questions whose meaning changed, split, or retired. Old answers
  // archive whole; split children and reframed questions start blank.
  // Never infer, divide, or reinterpret a prior rating. A-class
  // wording-only and K-class kept topics are not listed and survive.
  function sxMigrateBatch4(profile, parked, dropped) {
    if (!profile || typeof profile !== "object" || profile.taxonomyVersion >= "2026-12-20.2") return;
    const labels = {
      "xth0001": "Foundations of Mathematics: schools",
      "xth0006": "Infinity",
      "xth0034": "One true mathematics or many?",
      "xth0037": "Adopting New Axioms Beyond ZFC",
      "xth0071": "What Do Gödel's Incompleteness Theorems Mean?",
      "xth0017": "Computer Proof",
      "xth0019": "Axiom of Choice (AC) Stance",
      "xth0025": "Hardy's stance",
      "xth0050": "AI & Automated Theorem Proving in Pure Math",
      "xth0063": "Classical Manifolds vs. Noncommutative & Synthetic Metric Spaces",
      "xth0073": "Authorship & Credit in Collaboration",
      "xth0032": "Can mathematics be revised?",
      "xth0021": "Proof",
      "xth0013": "The Quadrivium of Pure Mathematics",
      "xex0034": "How Experiments End (Closure Criterion)",
      "xex0008": "The Four Detection Modalities",
      "xex0014": "Null Results",
      "xex0025": "Collaboration",
      "xex0059": "Dark Matter Search Complementarity Strategy",
      "xex0013": "Discovery standard",
      "xex0017": "Anomaly status",
      "xex0026": "Credit",
      "xex0051": "Commissioning Risk & Schedule Philosophy",
      "xex0032": "Big Science funding",
      "xma0003": "TRL horizon",
      "xma0037": "Critical Minerals & Material Circularity Constraint",
      "xma0006": "Miniaturization",
      "xma0039": "Integrated Frequency Combs & Thin-Film Lithium Niobate Photonics",
      "xma0011": "Expectations",
      "xma0013": "Fusion",
      "xma0014": "Baseload",
      "xma0031": "Nuclear waste, safety, and proliferation",
      "xma0057": "Solid-State Cooling & Waste-Heat Recovery (Thermoelectrics & Caloric Materials)",
      "xma0018": "2D materials",
      "xma0022": "Semiconductors",
      "xma0024": "Medical physics",
      "xma0028": "Intellectual property",
      "xma0012": "Energy",
      "xma0001": "Applied goal",
      "xqa0003": "Measurement",
      "xqa0005": "Bell's theorem",
      "xqa0033": "Can your interpretation be tested?",
      "xqa0007": "Spacetime",
      "xqa0008": "Supersymmetry (SUSY) Stance",
      "xqa0011": "Ambition",
      "xqa0045": "Cosmic Censorship Conjecture (Weak & Strong)",
      "xqa0012": "Cosmic origin",
      "xqa0018": "Time",
      "xqa0026": "Black hole information",
      "xqa0058": "Mechanism of Color Confinement in QCD",
      "xqa0063": "Non-Empirical Theory Assessment vs. Strict Falsifiability",
      "xqa0009": "Singularities",
      "xqa0065": "Toy Models vs. Realistic Complexity & Analytic vs. Symbolic Tools",
      "xqa0016": "Universes"
    };
    const own = (map, id) => map && typeof map === "object" && Object.prototype.hasOwnProperty.call(map, id);
    let touched = false;
    function archive(id, section, value) {
      touched = true;
      const same = r => r && r.key === id && r.section === section && JSON.stringify(r.value) === JSON.stringify(value);
      if (!parked.some(same) && !dropped.some(same))
        dropped.push({ key: id, section, value, kind: "superseded", label: labels[id] });
    }
    function move(map, section) {
      for (const id of Object.keys(labels)) {
        if (!own(map, id)) continue;
        archive(id, section, map[id]);
        delete map[id];
      }
    }
    for (const section of ["ratings", "actualRatings", "ratingSources", "annotations", "notes", "noteShared",
      "fantasyOnly", "alreadyTried", "profileReasonWeights", "reasonWeights"]) move(profile[section], section);
    const history = profile.conversationHistory;
    if (history) {
      for (const section of ["entries", "futureQuestions"]) {
        if (!Array.isArray(history[section])) continue;
        history[section] = history[section].filter(entry => {
          if (!entry || !own(labels, entry.topic)) return true;
          archive(entry.topic, "conversationHistory." + section, entry);
          return false;
        });
      }
      move(history.fatigue, "conversationHistory.fatigue");
    }
    move(profile.conversationFatigue && profile.conversationFatigue.topics, "conversationFatigue.topics");
    if (touched) profile.taxonomyVersion = "2026-12-20.2";
  }

  function readStoredProfilePayload() {
    try {
      var stored = SexcapadesRuntime.Storage.local.get(storageKey);
      return migrateStoredProfilePayload((stored && JSON.parse(stored)) || null);
    } catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
      return null;
    }
  }

  function readStoredProfiles() {
    var payload = readStoredProfilePayload();
    return (payload && payload.profiles) || {};
  }

  function readRememberFlag() {
    try { return SexcapadesRuntime.Storage.local.get(rememberFlagKey) === "1"; }
    catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
      return false;
    }
  }

  function writeRememberFlag(on) {
    try {
      // "0" records an explicit opt-out so a first-run default (below)
      // never overrides a user who deliberately turned remembering off.
      if (on) SexcapadesRuntime.Storage.local.set(rememberFlagKey, "1");
      else SexcapadesRuntime.Storage.local.set(rememberFlagKey, "0");
    } catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
    }
  }

  function flushStoredProfiles() {
    if (saveTimer) {
      try { SexcapadesRuntime.TimerManager.clear(saveTimer); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("timer-clear", error); }
      saveTimer = null;
    }
    try { SexcapadesRuntime.Storage.local.remove(storageKey); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
    writeRememberFlag(false);
  }

  function showSaveError() {
    rememberEnabled = false;
    writeRememberFlag(false);
    var control = checkbox();
    if (control) control.checked = false;
    if (SexcapadesRuntime.DOM.byId("rememberProfilesSaveError")) return;

    var banner = document.createElement("aside");
    banner.id = "rememberProfilesSaveError";
    banner.setAttribute("role", "alert");
    banner.setAttribute("aria-live", "assertive");
    banner.style.cssText = "position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483647;width:min(680px,calc(100vw - 24px));box-sizing:border-box;background:#4b171b;color:#fff;border:2px solid #ff9a9a;border-radius:10px;padding:16px 48px 16px 18px;box-shadow:0 12px 36px rgba(0,0,0,.58);font:600 16px/1.45 'Source Sans 3',system-ui,sans-serif;";

    var title = document.createElement("strong");
    title.style.cssText = "display:block;font-size:20px;margin-bottom:4px;";
    title.textContent = "Profiles were not saved";
    var message = document.createElement("span");
    message.textContent = "This browser could not store them on this device. Keep this tab open and export your profiles before leaving, or free browser storage and turn Remember on again.";
    var close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss save error");
    close.textContent = "×";
    close.style.cssText = "position:absolute;top:8px;right:10px;border:0;background:transparent;color:#fff;font:700 28px/1 system-ui,sans-serif;cursor:pointer;padding:4px 8px;";
    close.addEventListener("click", function () { banner.remove(); });

    banner.appendChild(title);
    banner.appendChild(message);
    banner.appendChild(close);
    document.body.appendChild(banner);
    close.focus({ preventScroll: true });
  }

  function showRestoreError(failedCount, details) {
    // Do NOT turn Remember off here: that rewrote the user's flag,
    // made the bottom "Found N saved profiles" prompt re-offer the
    // same failed restore, and hid the real error. The stored copy
    // is preserved by failedRestoreIds in saveNow.
    if (SexcapadesRuntime.DOM.byId("rememberProfilesRestoreError")) return;

    var banner = document.createElement("aside");
    banner.id = "rememberProfilesRestoreError";
    banner.setAttribute("role", "alert");
    banner.setAttribute("aria-live", "assertive");
    banner.style.cssText = "position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483647;width:min(680px,calc(100vw - 24px));box-sizing:border-box;background:#4b171b;color:#fff;border:2px solid #ff9a9a;border-radius:10px;padding:16px 48px 16px 18px;box-shadow:0 12px 36px rgba(0,0,0,.58);font:600 16px/1.45 'Source Sans 3',system-ui,sans-serif;";

    var title = document.createElement("strong");
    title.style.cssText = "display:block;font-size:20px;margin-bottom:4px;";
    title.textContent = "Saved profiles could not be restored";
    var message = document.createElement("span");
    message.textContent = failedCount + (failedCount === 1 ? " saved profile" : " saved profiles") + " on this device could not be restored. Nothing was deleted; the saved copy stays on this device. Keep any open profiles exported before leaving.";
    var detail = document.createElement("span");
    detail.style.cssText = "display:block;margin-top:6px;font-size:13px;font-weight:400;opacity:.92;word-break:break-word;";
    detail.textContent = "Detail: " + ((details && details.length) ? details.join(" · ") : "unknown restore error (see error log)");
    var close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss restore error");
    close.textContent = "×";
    close.style.cssText = "position:absolute;top:8px;right:10px;border:0;background:transparent;color:#fff;font:700 28px/1 system-ui,sans-serif;cursor:pointer;padding:4px 8px;";
    close.addEventListener("click", function () { banner.remove(); });

    banner.appendChild(title);
    banner.appendChild(message);
    banner.appendChild(detail);
    banner.appendChild(close);
    document.body.appendChild(banner);
    close.focus({ preventScroll: true });
  }

  function writeStoredProfiles(profiles, duringUnload) {
    try {
      var api = profilesApi();
      var activeId = api && typeof api.getActiveId === "function" ? api.getActiveId() : null;
      SexcapadesRuntime.Storage.local.set(storageKey, JSON.stringify({
        v: PROFILE_STORAGE_VERSION,
        savedAt: Date.now(),
        activeProfileId: activeId,
        profiles: profiles
      }));
      return true;
    } catch (error) {
      if (!duringUnload) showSaveError();
      return false;
    }
  }

  function saveNow(duringUnload) {
    if (!rememberEnabled || isRestoring) return false;
    var api = profilesApi();
    if (!api) return false;

    try {
      var payload = readStoredProfilePayload();
      var storedProfiles = (payload && payload.profiles) || {};
      var currentProfiles = api.getAll();
      var changed = false;
      var savedAt = Date.now();

      if (storageEverLoaded) {
        Object.keys(storedProfiles).forEach(function (profileId) {
          if (failedRestoreIds[profileId]) return; // unrestored != deleted
          if (!Object.prototype.hasOwnProperty.call(currentProfiles, profileId)) {
            delete storedProfiles[profileId];
            changed = true;
          }
        });
      }

      Object.keys(currentProfiles).forEach(function (profileId) {
        var profile = currentProfiles[profileId];
        try {
          var serialized = JSON.stringify(profile);
          var existing = storedProfiles[profileId];
          if (!existing || JSON.stringify(existing.data) !== serialized) {
            storedProfiles[profileId] = { data: JSON.parse(serialized), savedAt: savedAt };
            changed = true;
          }
        } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-parse", error); }
      });

      return !changed || writeStoredProfiles(storedProfiles, duringUnload);
    } catch (error) {
      if (!duringUnload) showSaveError();
      return false;
    }
  }

  // Save that survives a restore in flight: wait for the restore
  // to land, then save for real. A plain saveNow() during restore
  // returns false without attempting anything, which the unsaved-
  // changes prompt reported as "could not save" (2026-12-21).
  function saveNowAsync() {
    if (!isRestoring || !restorePromise) {
      return Promise.resolve(saveNow());
    }
    var settle = function () { return saveNow(); };
    return restorePromise.then(settle, settle);
  }

  function saveOne(profileId) {
    var api = profilesApi();
    if (!api || !profileId) return false;
    try {
      var current = api.getAll();
      var profile = current[profileId];
      if (!profile) return false;
      var stored = readStoredProfiles();
      stored[profileId] = { data: JSON.parse(JSON.stringify(profile)), savedAt: Date.now() };
      if (!writeStoredProfiles(stored)) return false;
      syncSavedMenu();
      return true;
    } catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
      showSaveError();
      return false;
    }
  }


  // Selectable-skins bundle import: profiles for OTHER maps cannot
  // ingest here (cross-map import is identity-only, ratings would be
  // dropped), so park each in remembered storage under a deterministic
  // key. Switching to that skin restores it with ratings intact via
  // the remember-restore path. Explicit import = explicit consent to
  // store, even if Remember is off for ordinary profiles.
  function stashBundleProfiles(payloads) {
    var stored = readStoredProfiles();
    var count = 0;
    (payloads || []).forEach(function (data) {
      if (!data || typeof data !== "object" || !data.ratings) return;
      var skin = String(data.skin || "sexcapades").toLowerCase();
      var uuid = String((data.identity && data.identity.id) || data.profileUuid || "unknown").toLowerCase();
      stored["bundle-" + uuid + "-" + skin] = { data: JSON.parse(JSON.stringify(data)), savedAt: Date.now() };
      count++;
    });
    if (count) {
      try {
        SexcapadesRuntime.Storage.local.set(storageKey, JSON.stringify({ v: PROFILE_STORAGE_VERSION, savedAt: Date.now(), profiles: stored }));
      } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); return 0; }
      syncSavedMenu();
    }
    return count;
  }

  window.Sexcapades2xRememberProfiles = {
    stashBundleProfiles: stashBundleProfiles,
    saveNow: saveNow,
    saveNowAsync: saveNowAsync,
    saveOne: saveOne,
    flush: flushStoredProfiles,
    isEnabled: function () {
      var control = checkbox();
      return Boolean(rememberEnabled && (!control || control.checked));
    }
  };

  /* Restore ordering (2026-12-13, Hot List refresh defect):
     importData is ASYNC until the importers pack has loaded — it
     returns a promise for the imported id, not the id. The old
     synchronous loop counted that promise as a finished import and
     activated the remembered profile before it existed, so
     activation silently no-oped; the profile landed a moment later
     with nothing active, and a Hot List refreshed onto #app/list
     stayed on the empty "New profile" preview (0 rated) until the
     view was re-entered. Await every import, THEN activate: the
     activation re-opens an already-open Hot List for the restored
     profile, so ratings display without re-entering the view. */
  function restoreErrorText(error) {
    return String((error && error.message) || error || "unknown error").slice(0, 240);
  }

  // Second-chance restore: strip the sections most likely to throw
  // in ingest (imported children, local topics, history, loader
  // state) and retry with identity + ratings + notes intact. The
  // stored original is never modified; a successful fallback still
  // counts as restored, and saveNow then rewrites from the live
  // profile. Ratings are never invented or reinterpreted here.
  function sanitizedRestoreData(data) {
    var copy = JSON.parse(JSON.stringify(data));
    delete copy.importedChildren;
    delete copy.localTopics;
    delete copy.conversationHistory;
    delete copy.conversationFatigue;
    delete copy.loaderState;
    delete copy.importAttention;
    delete copy.blind; // a stored reveal flag must not block local restore
    if (!copy.ratings || typeof copy.ratings !== "object" || Array.isArray(copy.ratings)) copy.ratings = {};
    return copy;
  }

  async function loadStoredProfiles() {
    var api = profilesApi();
    if (!api || !api.importData) {
      var unavailable = new Error("Stored profiles could not be restored: the profile store is unavailable.");
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", unavailable);
      showRestoreError(1, [restoreErrorText(unavailable)]);
      return 0;
    }
    if (isRestoring) return restorePromise || 0;
    isRestoring = true;
    restorePromise = new Promise(function (resolve) {
      restoreDoneResolve = resolve;
    });
    restoreAttempted = true;
    var loaded = 0;
    var failed = 0;
    var details = [];
    var restoredIds = [];
    try {
      var payload = readStoredProfilePayload();
      var storedProfiles = (payload && payload.profiles) || {};
      var preferredActiveId = (payload && payload.activeProfileId) || null;
      try {
        var rawStored = SexcapadesRuntime.Storage.local.get(storageKey);
        if (rawStored) JSON.parse(rawStored);
      } catch (error) {
        if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
        failed++;
        details.push(restoreErrorText(error));
      }
      for (const profileId of Object.keys(storedProfiles)) {
        var entry = storedProfiles[profileId];
        var data = entry && typeof entry === "object" && "data" in entry ? entry.data : entry;
        if (!data || typeof data !== "object") {
          failed++;
          failedRestoreIds[profileId] = true;
          details.push(profileId + ": no data to restore");
          if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", new Error("Stored profile " + profileId + " has no data to restore."));
          continue;
        }
        var imported = null;
        var lastError = null;
        // Attempt 1 as stored; attempt 2 after a beat (skin/importers
        // may still be settling on first load); attempt 3 sanitized.
        for (var attempt = 0; attempt < 3 && !imported; attempt++) {
          try {
            if (attempt === 1) await new Promise(function (resolve) { SexcapadesRuntime.TimerManager.setTimeout(resolve, 1200); });
            imported = await api.importData(profileId, attempt === 2 ? sanitizedRestoreData(data) : data, { rememberRestore: true });
            if (!imported) lastError = new Error("importData returned false");
          } catch (error) {
            lastError = error;
            if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", error);
          }
        }
        if (imported) {
          loaded++;
          delete failedRestoreIds[profileId];
          restoredIds.push(typeof imported === "string" ? imported : profileId);
        } else {
          failed++;
          failedRestoreIds[profileId] = true;
          details.push((data.profileName || profileId) + ": " + restoreErrorText(lastError));
          if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", new Error("Stored profile " + profileId + " could not be restored: " + restoreErrorText(lastError)));
        }
      }

      storageEverLoaded = true;

      if (restoredIds.length > 0 && typeof api.activate === "function") {
        var targetId = (preferredActiveId && restoredIds.indexOf(preferredActiveId) !== -1)
          ? preferredActiveId
          : restoredIds[0];
        if (targetId) {
          api.activate(targetId);
        }
      }

      if (failed) showRestoreError(failed, details);
      return loaded;
    } finally {
      isRestoring = false;
      // Restore touches profiles (ingest/activate) and any save
      // attempted mid-restore was refused, so restored profiles
      // could sit dirty with no new ratings and prompt on the
      // next refresh (Jason, 2026-12-21). Persist once here and
      // clear exactly the restored profiles' dirty marks; a
      // failed save keeps them dirty and shows its own error.
      if (rememberEnabled && saveNow() &&
          api && typeof api.markSaved === "function") {
        restoredIds.forEach(function (id) { api.markSaved(id); });
      }
      syncSavedMenu();
      if (restoreDoneResolve) restoreDoneResolve(loaded);
      restorePromise = null;
      restoreDoneResolve = null;
    }
  }

  function savedMenuEl() { return SexcapadesRuntime.DOM.byId("profileSavedMenu"); }
  function savedChoiceEl() { return SexcapadesRuntime.DOM.byId("loadSavedProfileChoice"); }

  function savedProfileName(entry) {
    var data = entry && typeof entry === "object" && "data" in entry ? entry.data : entry;
    var name = data && typeof data.profileName === "string" && data.profileName.trim() ? data.profileName.trim()
      : data && data.identity && typeof data.identity.defaultName === "string" ? data.identity.defaultName.trim() : "";
    return name && !/^unknown$/i.test(name) ? name : "Untitled profile";
  }

  function syncSavedMenu() {
    var choice = savedChoiceEl();
    if (!choice) return;
    var stored = readStoredProfiles();
    var ids = Object.keys(stored);
    choice.disabled = ids.length === 0;
    choice.setAttribute("aria-disabled", String(ids.length === 0));
    var rows = SexcapadesRuntime.DOM.byId("profileSavedRows");
    if (!rows) return;
    rows.textContent = "";
    var api = profilesApi();
    ids.forEach(function (profileId) {
      var name = savedProfileName(stored[profileId]);
      var loaded = Boolean(api && api.has && api.has(profileId));
      var row = document.createElement("div");
      row.className = "saved-profile-row";
      var load = document.createElement("button");
      load.type = "button";
      load.className = "saved-profile-choice";
      load.setAttribute("role", "menuitem");
      load.dataset.savedProfile = profileId;
      load.disabled = loaded;
      load.setAttribute("aria-disabled", String(loaded));
      var strong = document.createElement("strong");
      strong.textContent = name;
      var small = document.createElement("small");
      small.textContent = loaded ? "Loaded" : "Saved on this device";
      load.appendChild(strong);
      load.appendChild(small);
      load.addEventListener("click", function () { loadOneSavedProfile(profileId); });
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "saved-profile-remove";
      remove.textContent = "✕";
      remove.setAttribute("aria-label", "Remove " + name + " from this device");
      remove.title = "Remove from this device";
      remove.addEventListener("click", function () { removeOneSavedProfile(profileId); });
      row.appendChild(load);
      row.appendChild(remove);
      rows.appendChild(row);
    });
  }

  function closeSavedMenu() {
    var menu = savedMenuEl();
    if (menu) {
      menu.hidden = true;
      menu.classList.remove("is-submenu");
    }
    var choice = savedChoiceEl();
    if (choice) choice.setAttribute("aria-expanded", "false");
  }

  function openSavedMenu() {
    var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
    var choice = savedChoiceEl();
    var menu = savedMenuEl();
    if (!addMenu || addMenu.hidden || !choice || !menu || choice.disabled) return;
    syncSavedMenu();
    if (choice.disabled) return;
    var sampleMenu = SexcapadesRuntime.DOM.byId("profileSampleMenu");
    if (sampleMenu) sampleMenu.hidden = true;
    var sampleChoice = SexcapadesRuntime.DOM.byId("loadSampleProfileChoice");
    if (sampleChoice) sampleChoice.setAttribute("aria-expanded", "false");
    menu.hidden = false;
    menu.classList.add("is-submenu");
    choice.setAttribute("aria-expanded", "true");
    var addButton = document.querySelector("[data-add-profile]");
    if (addButton) addButton.setAttribute("aria-expanded", "true");
    var rect = choice.getBoundingClientRect();
    var width = menu.offsetWidth;
    var height = menu.offsetHeight;
    var left, top;
    if (window.innerWidth <= (window.SX.sxSmallScreenMax || 620)) {
      left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left));
      var below = rect.bottom + 6;
      var above = rect.top - height - 6;
      top = below + height <= window.innerHeight - 8 ? below : above >= 8 ? above : Math.max(8, window.innerHeight - height - 8);
    } else {
      left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.right + 6));
      top = Math.max(8, Math.min(window.innerHeight - height - 8, rect.top));
    }
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    var first = menu.querySelector(".saved-profile-choice:not(:disabled)");
    if (first) first.focus({ preventScroll: true });
  }

  async function loadOneSavedProfile(profileId) {
    var api = profilesApi();
    if (!api || !api.importData) return;
    var stored = readStoredProfiles();
    var entry = stored[profileId];
    if (!entry) { syncSavedMenu(); return; }
    var data = entry && typeof entry === "object" && "data" in entry ? entry.data : entry;
    if (!data) return;
    var result = null;
    try {
      result = await api.importData(profileId, data, {autoSelect: !0, rememberRestore: true});
      if (!result) result = await api.importData(profileId, sanitizedRestoreData(data), {autoSelect: !0, rememberRestore: true});
    } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", error); }
    closeSavedMenu();
    var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
    if (addMenu) addMenu.hidden = true;
    var addButton = document.querySelector("[data-add-profile]");
    if (addButton) addButton.setAttribute("aria-expanded", "false");
    if (!result) {
      failedRestoreIds[profileId] = true;
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", new Error("Saved profile " + profileId + " could not be loaded (importData returned false)."));
      showRestoreError(1, [profileId + ": importData returned false"]);
      return;
    }
    delete failedRestoreIds[profileId];
    var loadedId = typeof result === "string" ? result : profileId;
    var tab = document.querySelector('[data-view="' + loadedId + '"]');
    if (tab) tab.click();
    syncSavedMenu();
  }

  function removeOneSavedProfile(profileId) {
    var stored = readStoredProfiles();
    if (!Object.prototype.hasOwnProperty.call(stored, profileId)) return;
    delete stored[profileId];
    try {
      if (Object.keys(stored).length) {
        SexcapadesRuntime.Storage.local.set(storageKey, JSON.stringify({ v: PROFILE_STORAGE_VERSION, savedAt: Date.now(), profiles: stored }));
      } else {
        SexcapadesRuntime.Storage.local.remove(storageKey);
      }
    } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
    syncSavedMenu();
    if (!Object.keys(readStoredProfiles()).length) closeSavedMenu();
  }

  function setupSavedMenu() {
    var choice = savedChoiceEl();
    if (!choice) return;
    syncSavedMenu();
    var hoverTimer = 0;
    function clearHover() {
      if (hoverTimer) {
        try { SexcapadesRuntime.TimerManager.clear(hoverTimer); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("timer-clear", error); }
        hoverTimer = 0;
      }
    }
    function scheduleClose() {
      clearHover();
      hoverTimer = SexcapadesRuntime.TimerManager.setTimeout(function () {
        var menu = savedMenuEl();
        var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
        if (menu && !menu.matches(":hover") && !(addMenu && addMenu.matches(":hover"))) closeSavedMenu();
      }, 180);
    }
    choice.addEventListener("pointerenter", function () { clearHover(); openSavedMenu(); });
    choice.addEventListener("focus", function () { openSavedMenu(); });
    choice.addEventListener("click", function (event) { event.preventDefault(); openSavedMenu(); });
    var sampleChoice = SexcapadesRuntime.DOM.byId("loadSampleProfileChoice");
    if (sampleChoice) {
      sampleChoice.addEventListener("pointerenter", closeSavedMenu);
      sampleChoice.addEventListener("focus", closeSavedMenu);
      sampleChoice.addEventListener("click", closeSavedMenu);
    }
    var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
    if (addMenu) {
      addMenu.addEventListener("pointerleave", scheduleClose);
      addMenu.addEventListener("pointerenter", clearHover);
      if (window.MutationObserver) {
        new MutationObserver(function () { if (!addMenu.hidden) syncSavedMenu(); }).observe(addMenu, { attributes: true, attributeFilter: ["hidden"] });
      }
    }
    var menu = savedMenuEl();
    if (menu) {
      menu.addEventListener("pointerleave", scheduleClose);
      menu.addEventListener("pointerenter", clearHover);
    }
    var back = SexcapadesRuntime.DOM.byId("backToProfileAddMenuFromSaved");
    if (back) {
      back.addEventListener("click", function () {
        closeSavedMenu();
        choice.focus({ preventScroll: true });
      });
    }
    var addButton = document.querySelector("[data-add-profile]");
    if (addButton) {
      addButton.addEventListener("click", function () {
        var menuNow = savedMenuEl();
        if (menuNow && !menuNow.hidden) closeSavedMenu();
        syncSavedMenu();
      });
    }
    window.addEventListener("pointerdown", function (event) {
      var menuNow = savedMenuEl();
      if (!menuNow || menuNow.hidden) return;
      var addMenuNow = SexcapadesRuntime.DOM.byId("profileAddMenu");
      if (menuNow.contains(event.target) || addMenuNow && addMenuNow.contains(event.target) || event.target.closest && event.target.closest("[data-add-profile]")) return;
      closeSavedMenu();
    }, true);
    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeSavedMenu();
    });
  }

  var suppressRememberChange = false;

  function init() {
    var control = checkbox();
    if (!control) return;
    control.addEventListener("change", function () {
      if (suppressRememberChange) return;
      rememberEnabled = control.checked;
      writeRememberFlag(rememberEnabled);
      if (rememberEnabled) {
        // Restore is async; saving synchronously here was refused
        // by isRestoring every time. Wait for it, then save.
        Promise.resolve(loadStoredProfiles())
          .then(function () { saveNow(); });
      } else {
        try { SexcapadesRuntime.Storage.local.remove(storageKey); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
        if (saveTimer) {
          try { SexcapadesRuntime.TimerManager.clear(saveTimer); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("timer-clear", error); }
          saveTimer = null;
        }
      }
    });
    suppressRememberChange = true;
    control.checked = false;
    var storedRememberFlag = null;
    try { storedRememberFlag = SexcapadesRuntime.Storage.local.get(rememberFlagKey); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
    if (storedRememberFlag === null) {
      // M1 (usability Wave 1A): first run on this device — remember by
      // default so anonymous and sample-profile ratings survive a reload
      // instead of vanishing silently. Storage stays local-only; the
      // checkbox remains the opt-out and flushes stored profiles.
      control.checked = true;
      rememberEnabled = true;
      writeRememberFlag(true);
    } else if (readRememberFlag()) {
      control.checked = true;
      rememberEnabled = true;
    }
    suppressRememberChange = false;
    if (rememberEnabled) {
      var restoreTries = 0;
      var restoreTimer = SexcapadesRuntime.TimerManager.setInterval(function () {
        restoreTries++;
        var api = profilesApi();
        if (api && api.importData) {
          SexcapadesRuntime.TimerManager.clear(restoreTimer);
          loadStoredProfiles();
        } else if (restoreTries > 40) {
          SexcapadesRuntime.TimerManager.clear(restoreTimer);
        }
      }, 100);
    }
    var flushButton = SexcapadesRuntime.DOM.byId("flushProfilesBtn2x");
    if (flushButton) {
      flushButton.addEventListener("click", function () {
        flushStoredProfiles();
        rememberEnabled = false;
        control.checked = false;
      });
    }
    window.addEventListener("beforeunload", function () { saveNow(true); });

    var previousCount = -1;
    SexcapadesRuntime.TimerManager.setInterval(function () {
      if (!rememberEnabled) return;
      var api = profilesApi();
      if (!api) return;
      var count = api.getIds().length;
      if (count !== previousCount) {
        previousCount = count;
        if (saveTimer) SexcapadesRuntime.TimerManager.clear(saveTimer);
        saveTimer = SexcapadesRuntime.TimerManager.setTimeout(saveNow, 800);
      }
    }, 2000);

    SexcapadesRuntime.TimerManager.setTimeout(function () {
      if (rememberEnabled || restoreAttempted) return;
      var count = Object.keys(readStoredProfiles()).length;
      if (count > 0 && !SexcapadesRuntime.DOM.byId("rememberProfilesPrompt")) {
        var prompt = document.createElement("div");
        prompt.id = "rememberProfilesPrompt";
        prompt.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:1000;background:var(--paper-2,#222);border:1px solid var(--line-strong,#555);border-radius:8px;padding:10px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,.4);font-size:14px;";
        var message = document.createElement("span");
        message.textContent = "Found " + count + " saved profile" + (count === 1 ? "" : "s") + ". Restore " + (count === 1 ? "it" : "each one") + " as " + (count === 1 ? "a separate profile tab?" : "separate profile tabs?");
        var load = document.createElement("button");
        load.textContent = count === 1 ? "Restore profile" : "Restore profiles";
        load.style.cssText = "padding:6px 14px;border-radius:6px;border:1px solid var(--line-strong);background:var(--accent,#4a9);color:#fff;cursor:pointer;font-weight:600;";
        load.onclick = function () {
          loadStoredProfiles();
          prompt.remove();
        };
        var dismiss = document.createElement("button");
        dismiss.textContent = "✕";
        dismiss.setAttribute("aria-label", "Dismiss");
        dismiss.style.cssText = "padding:4px 8px;border:0;background:transparent;cursor:pointer;opacity:.6;font-size:16px;";
        dismiss.onclick = function () { prompt.remove(); };
        prompt.appendChild(message);
        prompt.appendChild(load);
        prompt.appendChild(dismiss);
        document.body.appendChild(prompt);
      }
    }, 2000);
  }

  setupSavedMenu();
  init();
})();
});
