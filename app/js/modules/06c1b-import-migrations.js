        // Quanta rename migration (item 68, 2026-11-29): pre-rename Quanta
        // profiles carry xqu ids, but Quanta topics now use the xqa prefix
        // (Quest kept xqu). Rewrite xquNNNN -> xqaNNNN on the ratings keys
        // for Quanta profiles BEFORE the prune above — otherwise every
        // pre-rename Quanta rating is dropped as "matches no current topic"
        // and deleted before applyProfileRatings ever sees it. Only when the
        // xqa id is a current topic (in r), so a stray xqu id is still
        // dropped, not invented. A key that already exists under xqa wins
        // (the current id is authoritative); the stale xqu copy is dropped.
        function sxMigrateQuantaRenameKeys(e, r) {
            if (!e || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (skin !== "quantacapades") return;
            Object.keys(e.ratings).forEach(function(k) {
                if (!/^xqu\d+$/.test(k)) return;
                var xqaId = "xqa" + k.slice(3);
                if (r && r.has(xqaId) && !Object.prototype.hasOwnProperty.call(e.ratings, xqaId)) {
                    e.ratings[xqaId] = e.ratings[k];
                }
                delete e.ratings[k];
            });
        }
        // Matter pole-rename migration (item 55, 2026-11-29): the
        // Expectations poles hype / reality were renamed for neutrality
        // (breakthrough-near / oversold, labels "Breakthrough near" /
        // "Oversold"; cautious-optimism unchanged) and the Fusion pole
        // pursue-both was renamed to match its label
        // (multi-concept-portfolio). Rewrite the old pole keys inside a
        // pre-rename Matter profile's ratings BEFORE the prune and
        // applyProfileRatings, so the values land on the current poles
        // instead of sitting under dead keys. The xma0011 / xma0013
        // topic ids exist only in the Matter skin, and the remap runs
        // only when the topic is a current topic (in r); a value
        // already stored under the new key wins, mirroring
        // sxMigrateQuantaRenameKeys above.
        // Quest rating-coherence shapes (owner order 2026-11-30,
        // implementing the Quest audit fixes; the stored-profile path
        // runs the same transforms as its v2 -> v3 step in
        // 09-profile-storage.js). Three line topics became triangles:
        // a stored line position converts to pole weights exactly (a
        // position is an adjacent mix of the three poles). Teaching
        // and Moral dilemmas became give/receive pairs: a single
        // number lands on both flanks. The Phones and Character death
        // singles were replaced by multi-pole topics whose scales
        // cannot carry the old number, so those ratings are dropped
        // here (they return as unrated, not converted).
        function sxMigrateQuestCoherenceShapes(e, r) {
            if (!e || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (skin && skin !== "questcapades") return;
            var lineTopics = {
                xqu0080: ["the-point", "incidental", "a-tool"],
                xqu0081: ["xp-based", "milestone-based", "skill-based"],
                xqu0082: ["optimised", "expressive", "balanced"]
            };
            var lineToWeights = function (val, keys) {
                var p = Math.max(-100, Math.min(100, Math.round(Number(val) || 0)));
                var w = {};
                if (p >= 0) { w[keys[0]] = 0; w[keys[1]] = 100 - p; w[keys[2]] = p; }
                else { w[keys[0]] = -p; w[keys[1]] = 100 + p; w[keys[2]] = 0; }
                return w;
            };
            ["xqu0063", "xqu0032"].forEach(function (tid) {
                if (r && !r.has(tid)) return;
                delete e.ratings[tid];
            });
            ["xqu0064", "xqu0044", "xqu0041"].forEach(function (tid) {
                if (r && !r.has(tid)) return;
                if (typeof e.ratings[tid] === "number") {
                    e.ratings[tid] = { give: e.ratings[tid], receive: e.ratings[tid] };
                }
            });
            Object.keys(lineTopics).forEach(function (tid) {
                if (r && !r.has(tid)) return;
                var entry = e.ratings[tid];
                if (!entry || "object" != typeof entry) return;
                var keys = lineTopics[tid];
                if (Number.isFinite(Number(entry.line))) {
                    var w = lineToWeights(entry.line, keys);
                    delete entry.line;
                    Object.keys(w).forEach(function (k) { entry[k] = w[k]; });
                }
                ["advocacy", "receptivity"].forEach(function (flank) {
                    var f = entry[flank];
                    if (!f || "object" != typeof f) return;
                    if (!Number.isFinite(Number(f.line))) return;
                    var fw = lineToWeights(f.line, keys);
                    delete f.line;
                    Object.keys(fw).forEach(function (k) {
                        if (!Object.prototype.hasOwnProperty.call(f, k)) f[k] = fw[k];
                    });
                });
            });
        }

        // Nous architecture batch (2026-12-16): Nous became a general
        // philosophy-of-mind map. Topics below were re-poled, narrowed,
        // split, or retired, so a pre-batch rating cannot be carried
        // onto the new meaning. Archive the exact old rating and its
        // provenance in droppedKeys (kind "retired", old label kept);
        // the topic returns unrated. Nothing is averaged or silently
        // reinterpreted. taxonomyVersion distinguishes a pre-batch
        // file from a post-batch export whose new ratings must stay.
        // Samples are authored against the current map and never
        // archive. Remembered profiles run the same archive as the
        // v8 -> v9 storage step in 09-profile-storage.js.
        function sxMigrateNousArchitectureBatch(e, r, parked, dropped) {
            if (!e || e.sampleProfile || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (skin && skin !== "nouscapades") return;
            if (!skin && !Object.keys(e.ratings).some(function (k) { return /^xno\d+$/.test(k); })) return;
            var taxonomyVersion = "string" == typeof e.taxonomyVersion ? e.taxonomyVersion : "";
            if (taxonomyVersion >= "2026-12-17.1") return;
            // Two-stage archive: pre-2026-12-16 files archive the
            // original batch list; retained-line files (2026-12-16
            // through 2026-12-17) archive only topics whose meaning
            // or ID shifted in the Nous pilot-rulings reconciliation
            // (xno0061-xno0066 changed meaning between the lines).
            var archive = taxonomyVersion >= "2026-12-16" ? {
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
            } : {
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
                xno0055: "Free will",
                xno0003: "Star radar",
                xno0016: "Levin evidence",
                xno0017: "Levin evidence",
                xno0018: "Levin evidence",
                xno0019: "Levin evidence",
                xno0020: "Levin evidence",
                xno0061: "Precaution for possible machine sentience",
                xno0062: "Would you choose to upload?",
                xno0063: "What is mind, fundamentally?",
                xno0064: "What makes a being count morally?",
                xno0065: "Can a collective be a self?",
                xno0066: "Consent to being reprogrammed"
            };
            var alreadyParked = function (rec) {
                return (parked || []).concat(dropped || []).some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                        JSON.stringify(old.value) === JSON.stringify(rec.value);
                });
            };
            Object.keys(archive).forEach(function (tid) {
                ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"].forEach(function (section) {
                    var map = e[section];
                    if (!map || "object" != typeof map || !Object.prototype.hasOwnProperty.call(map, tid)) return;
                    var rec = {
                        key: tid,
                        section: section,
                        value: map[tid],
                        kind: "retired",
                        label: archive[tid]
                    };
                    if (!alreadyParked(rec)) dropped.push(rec);
                    delete map[tid];
                });
            });
            // Words attached to a changed topic are archived with the
            // rating: a note/history entry about the old question must
            // not be fed to prompts as if it were about the new one.
            var history = e.conversationHistory;
            if (history && "object" == typeof history) {
                [ "entries", "futureQuestions" ].forEach(function (section) {
                    if (!Array.isArray(history[section])) return;
                    var kept = [];
                    history[section].forEach(function (entry) {
                        var tid = entry && entry.topic;
                        if (tid && Object.prototype.hasOwnProperty.call(archive, tid)) {
                            var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: archive[tid] };
                            if (!alreadyParked(rec)) dropped.push(rec);
                        } else kept.push(entry);
                    });
                    history[section] = kept;
                });
                if (history.fatigue && "object" == typeof history.fatigue) {
                    Object.keys(archive).forEach(function (tid) { delete history.fatigue[tid]; });
                }
            }
            if (e.conversationFatigue && "object" == typeof e.conversationFatigue && e.conversationFatigue.topics) {
                Object.keys(archive).forEach(function (tid) { delete e.conversationFatigue.topics[tid]; });
            }
            // Pre-batch files stamp 2026-12-16 so geometry/Polis
            // migrations later in the chain still run; retained-line
            // files already passed those and stamp current.
            e.taxonomyVersion = taxonomyVersion >= "2026-12-16" ? "2026-12-17.1" : "2026-12-16";
        }

        // Geometry splits/merges (Jason approved 2026-12-16): six
        // crossed-axis topics became four independent end poles and
        // the lumped ultralight pole split fuzzy/QCD. An axis rating
        // does not say how strongly each end is held, so it archives
        // in droppedKeys and the ends start at no position; the other
        // dark-matter poles keep their ratings. Sex merges: a rating
        // on only the retired topic carries to the survivor verbatim;
        // both rated, the survivor stands and the retired archives.
        // Never averaged, never converted. taxonomyVersion
        // 2026-12-16.1 distinguishes post-geometry exports.
        function sxMigrateGeometrySplitsMerges(e, r, parked, dropped) {
            if (!e || e.sampleProfile || !e.ratings || "object" != typeof e.ratings) return;
            var taxonomyVersion = "string" == typeof e.taxonomyVersion ? e.taxonomyVersion : "";
            if (taxonomyVersion >= "2026-12-16.1") return;
            var skin = String((e.skin || "")).toLowerCase();
            var splits = {
                praxicapades: { xpr0069: "Cognitive Working Style" },
                simulcapades: { xsi0074: "Flagship Community Codes vs. Bespoke Research Scripts" },
                quantacapades: { xqa0065: "Toy Models vs. Realistic Complexity & Analytic vs. Symbolic Tools" },
                chemcapades: { xch0075: "Human Craftsmanship vs. Automated & ML-Driven Labs", xch0047: "Retrosynthetic Design Philosophy" },
                theoricapades: { xth0043: "Examples vs. Axioms & Computation vs. Functoriality" }
            };
            var merges = { t0155: ["t0154", "Vinyl"], t0312: ["t0089", "Urethral"] };
            var sections = ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"];
            var alreadyParked = function (rec) {
                return (parked || []).concat(dropped || []).some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                        JSON.stringify(old.value) === JSON.stringify(rec.value);
                });
            };
            var archive = function (tid, section, value, label) {
                var rec = { key: tid, section: section, value: value, kind: "retired", label: label };
                if (!alreadyParked(rec)) dropped.push(rec);
            };
            Object.keys(splits).forEach(function (splitSkin) {
                if (skin && skin !== splitSkin) return;
                Object.keys(splits[splitSkin]).forEach(function (tid) {
                    sections.forEach(function (section) {
                        var map = e[section];
                        if (!map || "object" != typeof map || !Object.prototype.hasOwnProperty.call(map, tid)) return;
                        archive(tid, section, map[tid], splits[splitSkin][tid]);
                        delete map[tid];
                    });
                });
            });
            // Ultralight: archive only the lumped pole's values.
            if (!skin || skin === "quantacapades") {
                var dm = e.ratings.xqa0050;
                if (dm && "object" == typeof dm) {
                    ["advocacy", "receptivity"].forEach(function (flank) {
                        var f = dm[flank];
                        if (f && "object" == typeof f && Object.prototype.hasOwnProperty.call(f, "ultralight-wave-fuzzy-axions")) {
                            archive("xqa0050", "ratings." + flank + ".ultralight-wave-fuzzy-axions",
                                f["ultralight-wave-fuzzy-axions"], "Ultralight Wave / Fuzzy Axions");
                            delete f["ultralight-wave-fuzzy-axions"];
                        }
                    });
                }
                ["profileReasonWeights", "reasonWeights"].forEach(function (section) {
                    var weights = e[section] && e[section].xqa0050;
                    if (!weights || "object" != typeof weights) return;
                    Object.keys(weights).forEach(function (rid) {
                        if (rid.indexOf("ultralight-wave-fuzzy-axions") >= 0) {
                            archive("xqa0050", section + "." + rid, weights[rid], "Ultralight Wave / Fuzzy Axions");
                            delete weights[rid];
                        }
                    });
                });
            }
            if (!skin || skin === "sexcapades") {
                Object.keys(merges).forEach(function (retiredId) {
                    var survivorId = merges[retiredId][0], label = merges[retiredId][1];
                    sections.forEach(function (section) {
                        var map = e[section];
                        if (!map || "object" != typeof map || !Object.prototype.hasOwnProperty.call(map, retiredId)) return;
                        if (!Object.prototype.hasOwnProperty.call(map, survivorId)) {
                            map[survivorId] = map[retiredId];
                        } else {
                            archive(retiredId, section, map[retiredId], label);
                        }
                        delete map[retiredId];
                    });
                });
            }
            var history = e.conversationHistory;
            if (history && "object" == typeof history) {
                var splitIds = {};
                Object.keys(splits).forEach(function (s) {
                    if (!skin || skin === s) Object.keys(splits[s]).forEach(function (tid) { splitIds[tid] = splits[s][tid]; });
                });
                ["entries", "futureQuestions"].forEach(function (section) {
                    if (!Array.isArray(history[section])) return;
                    var kept = [];
                    history[section].forEach(function (entry) {
                        var tid = entry && entry.topic;
                        if (tid && Object.prototype.hasOwnProperty.call(splitIds, tid)) {
                            archive(tid, "conversationHistory." + section, entry, splitIds[tid]);
                        } else if (tid && merges[tid] && (!skin || skin === "sexcapades")) {
                            entry.topic = merges[tid][0];
                            kept.push(entry);
                        } else kept.push(entry);
                    });
                    history[section] = kept;
                });
                if (history.fatigue && "object" == typeof history.fatigue) {
                    Object.keys(splitIds).forEach(function (tid) { delete history.fatigue[tid]; });
                }
            }
            e.taxonomyVersion = "2026-12-16.1";
        }

// Polis unified integration (2026-12-17): grounding +
        // geometry landed on main (111 -> 117 topics). Re-poled,
        // split/refocused, merged-survivor, unflattened, and retired
        // Polis topics changed meaning, so a pre-integration rating
        // archives in droppedKeys (kind "retired", old label kept)
        // and the topic returns unrated — never averaged, never
        // invented, survivor ratings included (sample ratings on
        // these topics were archived in the skin the same way).
        // taxonomyVersion 2026-12-17 marks post-integration exports.
        // Storage runs the same archive as v10 -> v11.
        function sxMigratePolisUnified(e, r, parked, dropped) {
            if (!e || e.sampleProfile || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (skin && skin !== "poliscapades") return;
            if (!skin && !Object.keys(e.ratings).some(function (k) { return /^xpo\d+$/.test(k); })) return;
            var taxonomyVersion = "string" == typeof e.taxonomyVersion ? e.taxonomyVersion : "";
            if (taxonomyVersion >= "2026-12-17") return;
            var archive = {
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
            var alreadyParked = function (rec) {
                return (parked || []).concat(dropped || []).some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                        JSON.stringify(old.value) === JSON.stringify(rec.value);
                });
            };
            Object.keys(archive).forEach(function (tid) {
                ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"].forEach(function (section) {
                    var map = e[section];
                    if (!map || "object" != typeof map || !Object.prototype.hasOwnProperty.call(map, tid)) return;
                    var rec = { key: tid, section: section, value: map[tid],
                        kind: "retired", label: archive[tid] };
                    if (!alreadyParked(rec)) dropped.push(rec);
                    delete map[tid];
                });
            });
            var history = e.conversationHistory;
            if (history && "object" == typeof history) {
                [ "entries", "futureQuestions" ].forEach(function (section) {
                    if (!Array.isArray(history[section])) return;
                    var kept = [];
                    history[section].forEach(function (entry) {
                        var tid = entry && entry.topic;
                        if (tid && Object.prototype.hasOwnProperty.call(archive, tid)) {
                            var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: archive[tid] };
                            if (!alreadyParked(rec)) dropped.push(rec);
                        } else kept.push(entry);
                    });
                    history[section] = kept;
                });
                if (history.fatigue && "object" == typeof history.fatigue) {
                    Object.keys(archive).forEach(function (tid) { delete history.fatigue[tid]; });
                }
            }
            if (e.conversationFatigue && "object" == typeof e.conversationFatigue && e.conversationFatigue.topics) {
                Object.keys(archive).forEach(function (tid) { delete e.conversationFatigue.topics[tid]; });
            }
            e.taxonomyVersion = "2026-12-17";
        }


        // Sex appropriateness Batch 1 (2026-12-17.2, Jason rulings
        // 2026-12-17): 88 Sex topics were re-poled, split,
        // refocused, or retired (20 tombstones; 368 -> 377 topics),
        // so a pre-batch rating archives in droppedKeys (kind
        // "retired", old label kept) and the topic returns unrated
        // -- never averaged, never reinterpreted. taxonomyVersion
        // 2026-12-17.2 marks post-batch exports. Storage runs the
        // same archive as v12 -> v13.
        function sxMigrateSexBatch1(e, r, parked, dropped) {
            if (!e || e.sampleProfile || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (skin && skin !== "sexcapades") return;
            if (!skin && !Object.keys(e.ratings).some(function (k) { return /^t\d{4}$/.test(k); })) return;
            var taxonomyVersion = "string" == typeof e.taxonomyVersion ? e.taxonomyVersion : "";
            if (taxonomyVersion >= "2026-12-17.2") return;
            var archive = {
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
            var alreadyParked = function (rec) {
                return (parked || []).concat(dropped || []).some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                        JSON.stringify(old.value) === JSON.stringify(rec.value);
                });
            };
            Object.keys(archive).forEach(function (tid) {
                ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"].forEach(function (section) {
                    var map = e[section];
                    if (!map || "object" != typeof map || !Object.prototype.hasOwnProperty.call(map, tid)) return;
                    var rec = { key: tid, section: section, value: map[tid],
                        kind: "retired", label: archive[tid] };
                    if (!alreadyParked(rec)) dropped.push(rec);
                    delete map[tid];
                });
            });
            var history = e.conversationHistory;
            if (history && "object" == typeof history) {
                [ "entries", "futureQuestions" ].forEach(function (section) {
                    if (!Array.isArray(history[section])) return;
                    var kept = [];
                    history[section].forEach(function (entry) {
                        var tid = entry && entry.topic;
                        if (tid && Object.prototype.hasOwnProperty.call(archive, tid)) {
                            var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: archive[tid] };
                            if (!alreadyParked(rec)) dropped.push(rec);
                        } else kept.push(entry);
                    });
                    history[section] = kept;
                });
                if (history.fatigue && "object" == typeof history.fatigue) {
                    Object.keys(archive).forEach(function (tid) { delete history.fatigue[tid]; });
                }
            }
            if (e.conversationFatigue && "object" == typeof e.conversationFatigue && e.conversationFatigue.topics) {
                Object.keys(archive).forEach(function (tid) { delete e.conversationFatigue.topics[tid]; });
            }
            e.taxonomyVersion = "2026-12-17.2";
        }

        // Sex profile labels + gap topics (2026-12-17.3, Jason
        // rulings 2026-12-17): BDSM archetypes (t0423), Top /
        // bottom / side (t0407), and Erotic love styles (t0420)
        // retired as rated topics; their poles live on as unrated
        // self-declared "I call myself" profile labels. A
        // pre-retirement rating archives exact in droppedKeys
        // (kind "retired", old label kept) and is NEVER silently
        // converted into a label — the profile editor suggests
        // labels from the archived rating and the person confirms.
        // Storage runs the same archive as v13 -> v14.
        function sxMigrateSexProfileLabels(e, r, parked, dropped) {
            if (!e || e.sampleProfile || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (skin && skin !== "sexcapades") return;
            if (!skin && !Object.keys(e.ratings).some(function (k) { return /^t\d{4}$/.test(k); })) return;
            var taxonomyVersion = "string" == typeof e.taxonomyVersion ? e.taxonomyVersion : "";
            if (taxonomyVersion >= "2026-12-17.3") return;
            var archive = {
                t0407: "Top / bottom / side",
                t0420: "Erotic love styles",
                t0423: "BDSM archetypes"
            };
            var alreadyParked = function (rec) {
                return (parked || []).concat(dropped || []).some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                        JSON.stringify(old.value) === JSON.stringify(rec.value);
                });
            };
            Object.keys(archive).forEach(function (tid) {
                ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"].forEach(function (section) {
                    var map = e[section];
                    if (!map || "object" != typeof map || !Object.prototype.hasOwnProperty.call(map, tid)) return;
                    var rec = { key: tid, section: section, value: map[tid],
                        kind: "retired", label: archive[tid] };
                    if (!alreadyParked(rec)) dropped.push(rec);
                    delete map[tid];
                });
            });
            var history = e.conversationHistory;
            if (history && "object" == typeof history) {
                [ "entries", "futureQuestions" ].forEach(function (section) {
                    if (!Array.isArray(history[section])) return;
                    var kept = [];
                    history[section].forEach(function (entry) {
                        var tid = entry && entry.topic;
                        if (tid && Object.prototype.hasOwnProperty.call(archive, tid)) {
                            var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: archive[tid] };
                            if (!alreadyParked(rec)) dropped.push(rec);
                        } else kept.push(entry);
                    });
                    history[section] = kept;
                });
                if (history.fatigue && "object" == typeof history.fatigue) {
                    Object.keys(archive).forEach(function (tid) { delete history.fatigue[tid]; });
                }
            }
            if (e.conversationFatigue && "object" == typeof e.conversationFatigue && e.conversationFatigue.topics) {
                Object.keys(archive).forEach(function (tid) { delete e.conversationFatigue.topics[tid]; });
            }
            e.taxonomyVersion = "2026-12-17.3";
        }


        // Batch 5 appropriateness (2026-12-17.4, Jason rulings
        // 2026-12-17): Meta/Sage/Discourse/Aesth/Bio/Dharma re-poles,
        // splits, merges archive exact old ratings, never averaged;
        // additive/wording topics keep ratings. Sage brand poles that
        // left (xsa0002 deepseek/grok, xsa0005 grok) archive pole-level,
        // staying brand poles keep ratings. Storage v14 -> v15 same.
        function sxMigrateBatch5(e, r, parked, dropped) {
            if (!e || e.sampleProfile || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            var all = {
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
            if (!skin) {
                var prefixes = {xmi:"metaindabacapades",xdi:"discoursecapades",xsa:"sagecapades",xae:"aesthcapades",xbi:"biocapades",xdh:"dharmacapades"};
                Object.keys(e.ratings).some(function (k) { var p=prefixes[k.slice(0,3)]; if (p) { skin=p; return true; } return false; });
            }
            var archive = all[skin];
            if (!archive) return;
            var taxonomyVersion = "string" == typeof e.taxonomyVersion ? e.taxonomyVersion : "";
            if (taxonomyVersion >= "2026-12-17.4") return;
            var alreadyParked = function (rec) {
                return (parked || []).concat(dropped || []).some(function (old) {
                    return old && old.key === rec.key && old.section === rec.section &&
                        JSON.stringify(old.value) === JSON.stringify(rec.value);
                });
            };
            Object.keys(archive).forEach(function (tid) {
                ["ratings", "ratingSources", "annotations", "notes", "noteShared", "fantasyOnly", "alreadyTried", "actualRatings", "profileReasonWeights", "reasonWeights"].forEach(function (section) {
                    var map = e[section];
                    if (!map || "object" != typeof map || !Object.prototype.hasOwnProperty.call(map, tid)) return;
                    var rec = { key: tid, section: section, value: map[tid], kind: "retired", label: archive[tid] };
                    if (!alreadyParked(rec)) dropped.push(rec);
                    delete map[tid];
                });
            });
            if (skin === "sagecapades") {
                [["xsa0002",["deepseek","grok"]],["xsa0005",["grok"]]].forEach(function (pair) {
                    var tid=pair[0];
                    ["ratings","actualRatings"].forEach(function (section) {
                        var rec0=e[section] && e[section][tid];
                        if (!rec0 || "object" != typeof rec0) return;
                        ["advocacy","receptivity"].forEach(function (flank) {
                            var bag=rec0[flank]; if (!bag || "object" != typeof bag) return;
                            pair[1].forEach(function (pole) {
                                if (!Object.prototype.hasOwnProperty.call(bag,pole)) return;
                                var rec={key:tid,section:section+"."+flank+"."+pole,value:bag[pole],kind:"retired",label:tid+" "+pole};
                                if (!alreadyParked(rec)) dropped.push(rec);
                                delete bag[pole];
                            });
                        });
                    });
                });
            }
            var history = e.conversationHistory;
            if (history && "object" == typeof history) {
                [ "entries", "futureQuestions" ].forEach(function (section) {
                    if (!Array.isArray(history[section])) return;
                    var kept = [];
                    history[section].forEach(function (entry) {
                        var tid = entry && entry.topic;
                        if (tid && Object.prototype.hasOwnProperty.call(archive, tid)) {
                            var rec = { key: tid, section: "conversationHistory." + section, value: entry, kind: "retired", label: archive[tid] };
                            if (!alreadyParked(rec)) dropped.push(rec);
                        } else kept.push(entry);
                    });
                    history[section] = kept;
                });
                if (history.fatigue && "object" == typeof history.fatigue) {
                    Object.keys(archive).forEach(function (tid) { delete history.fatigue[tid]; });
                }
            }
            if (e.conversationFatigue && "object" == typeof e.conversationFatigue && e.conversationFatigue.topics) {
                Object.keys(archive).forEach(function (tid) { delete e.conversationFatigue.topics[tid]; });
            }
            e.taxonomyVersion = "2026-12-17.4";
        }

        // Widget-fit shape migration (owner rulings, 2026-11-30):
        // topics whose stored stance form changed in the skin files.
        // triTopics: trilinear-line topics converted to triangles -- a
        // stored line position converts to pole weights exactly (the
        // Quest lineToWeights rule). reTopics: trilinear-line topics
        // whose middle and end poles swapped places -- a stored line
        // position at p >= 0 remaps exactly to 100 - p (the two swapped
        // poles stay adjacent); at p < 0 the position mixed the first
        // pole with the OLD middle, which are no longer adjacent, so it
        // converts to pole weights under the OLD pole order instead.
        // linguaLineTopics: Lingua topics that carried the legacy
        // widget name "line" -- the placard never recognised it, so
        // profiles hold per-pole cross-slider values for the first two
        // poles; the line position keeps the balance between them,
        // (second - first) / 2, and the third pole was never rateable.
        var WIDGET_FIT_TRI = {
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
        var WIDGET_FIT_RE = {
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
        var WIDGET_FIT_LINGUA = { xli0001: ["standard", "register", "descriptivism"], xli0010: ["mentalese", "framing", "determinism"] };
        var WIDGET_FIT_BIPOLAR = {
            poliscapades: { xpo0094: ["expert-agency-autonomy", "elected-executive-control"], xpo0095: ["counter-majoritarian-checks", "direct-popular-mandate"], xpo0096: ["procedural-state-neutrality", "substantive-moral-formation"], xpo0105: ["popular-election-of-senators", "state-legislatures-choose-senators"], xpo0111: ["winner-take-all", "proportional-representation"] },
            techcapades: { xte0021: ["tools-carry-built-in-logic", "humans-shape-every-outcome"], xte0025: ["human-provenance-copyright", "open-training-synthesis"], xte0027: ["user-serviceable-rootable", "sealed-appliance-security"], xte0029: ["age-gated-delay-bans", "guided-early-digital-literacy"], xte0030: ["continuous-sensor-tracking", "unmeasured-somatic-intuition"], xte0031: ["ar-vr-spatial-worlds", "screen-light-physical-presence"], xte0032: ["centralized-mega-scale", "distributed-micro-resilience"], xte0033: ["censorship-resistant-ledgers", "regulated-sovereign-money"] },
            vocapades: { xvo0023: ["high-savings-minimalism", "present-tense-generosity"], xvo0024: ["individual-merit-negotiation", "collective-union-solidarity"], xvo0025: ["compressed-egalitarian-pay", "steep-performance-differentiation"] },
            nouscapades: { xno0042: ["non-conscious-signaling", "slow-vegetative-awareness"], xno0043: ["desirable-digital-continuance", "uncanny-copy-trap"], xno0044: ["brain-state-without-content", "window-into-ground-of-being"], xno0045: ["cognitive-perturbation", "epistemic-insight-tool"], xno0046: ["continuous-scale-of-selves", "sharp-neural-threshold"], xno0047: ["non-physical-form-attractors", "purely-emergent-physical-dynamics"], xno0048: ["stored-anatomical-set-point", "local-neighbor-rules-only"], xno0049: ["plasticity-leads-genetic-fixation", "random-mutation-remains-primary"], xno0050: ["embrace-hybrid-collective-minds", "guard-individual-biological-boundaries"] },
            philoscapades: { xph0017: ["person-affecting-focus", "longtermist-aggregation"], xph0018: ["internalist-mental-content", "externalist-world-hooked"], xph0020: ["epicurean-tranquility", "fierce-refusal-grief"], xph0021: ["naturalized-continuity", "autonomous-first-philosophy"], xph0023: ["epiphenomenal-passenger", "downward-mental-causation"] },
            linguacapades: { xli0004: ["historical", "phonemic"], xli0005: ["borrowing", "purism"], xli0006: ["norm", "vernacular"], xli0008: ["distinct", "translanguaging"], xli0011: ["innate", "usage"], xli0018: ["immersion", "heritage-maintenance"], xli0023: ["plain", "baroque"], xli0031: ["foreignizing", "domesticating"], xli0024: ["trust-the-drift", "hold-the-line"], xli0025: ["adopt-early", "make-them-earn-it"], xli0030: ["a-real-window", "a-soft-slope"] },
            dancecapades: { xda0075: ["feather-light-sensitivity", "grounded-elastic-tension"], xda0077: ["earthy-downward-pulse", "buoyant-lifted-suspension"], xda0080: ["clean-minimalist-lines", "expressive-solo-flair"], xda0081: ["earnest-romantic-focus", "cheeky-mischief-sabotage"], xda0082: ["zero-unsolicited-teaching", "welcoming-real-time-tweaks"], xda0083: ["rooted-cultural-lineage", "borderless-hybrid-fusion"] },
            flexcapades: { xfl0003: ["two-lines-one-puck-each", "one-number-is-enough"], xfl0007: ["lower-wins", "higher-wins"] },
            forescapades: { xfo0096: ["right-belief-primary", "right-practice-primary"], xfo0108: ["one-god", "many-gods"], xfo0109: ["refuse", "permit"], xfo0111: ["eternal", "ends-at-death"], xfo0115: ["only-144000", "open-to-all"] },
            biocapades: { xbi0003: ["fully-alive-agents", "non-living-parasites"] },
            fastcapades: { xfa0032: ["part-of-the-fast", "separate"], xfa0007: ["always-hydrate-generously", "dawn-to-dusk-or-short-dry-fasts"] }
        };
        var WIDGET_FIT_MONOPOLE = {
            forescapades: { xfo0110: ["exaltation", "not-possible"] }
        };
        // Topics whose poles were replaced with a different axis
        // (owner ruling, 2026-12-01): Priesthood and race (xfo0118)
        // asked about historical states (excluded / admitted); its new
        // poles (revelation / social-pressure) ask about causes, so a
        // rating on the old poles cannot be carried onto the new ones
        // and is dropped on import. The stored-profile path drops it
        // the same way at PROFILE_STORAGE_VERSION 8.
        var WIDGET_FIT_DROP = {
            forescapades: ["xfo0118"]
        };

        function sxMigrateWidgetFitShapes(e, r) {
            if (!e || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (!skin) return;
            var lineToWeights = function (val, keys) {
                var p = Math.max(-100, Math.min(100, Math.round(Number(val) || 0)));
                var w = {};
                if (p >= 0) { w[keys[0]] = 0; w[keys[1]] = 100 - p; w[keys[2]] = p; }
                else { w[keys[0]] = -p; w[keys[1]] = 100 + p; w[keys[2]] = 0; }
                return w;
            };
            var convertFlank = function (f, fn) {
                if (!f || "object" != typeof f) return;
                if (!Number.isFinite(Number(f.line))) return;
                fn(f);
            };
            var tri = WIDGET_FIT_TRI[skin] || {};
            Object.keys(tri).forEach(function (tid) {
                if (r && !r.has(tid)) return;
                var entry = e.ratings[tid];
                if (!entry || "object" != typeof entry) return;
                var keys = tri[tid];
                if (Number.isFinite(Number(entry.line))) {
                    var w = lineToWeights(entry.line, keys);
                    delete entry.line;
                    Object.keys(w).forEach(function (k) { entry[k] = w[k]; });
                }
                ["advocacy", "receptivity"].forEach(function (flank) {
                    convertFlank(entry[flank], function (f) {
                        var fw = lineToWeights(f.line, keys);
                        delete f.line;
                        Object.keys(fw).forEach(function (k) {
                            if (!Object.prototype.hasOwnProperty.call(f, k)) f[k] = fw[k];
                        });
                    });
                });
            });
            var re = WIDGET_FIT_RE[skin] || {};
            Object.keys(re).forEach(function (tid) {
                if (r && !r.has(tid)) return;
                var entry = e.ratings[tid];
                if (!entry || "object" != typeof entry) return;
                var keys = re[tid];
                var remap = function (holder) {
                    if (!holder || "object" != typeof holder) return;
                    if (!Number.isFinite(Number(holder.line))) return;
                    var p = Math.max(-100, Math.min(100, Math.round(Number(holder.line))));
                    if (p >= 0) {
                        holder.line = 100 - p;
                        if (Number.isFinite(Number(holder.intensity))) holder.intensity = holder.line;
                    } else {
                        var w = lineToWeights(p, keys);
                        delete holder.line;
                        Object.keys(w).forEach(function (k) {
                            if (!Object.prototype.hasOwnProperty.call(holder, k)) holder[k] = w[k];
                        });
                        // intensity: signed largest-|value| pole value in
                        // the NEW declared order (first pole wins ties).
                        var best = null;
                        [keys[0], keys[2], keys[1]].forEach(function (k) {
                            if (Number.isFinite(Number(holder[k])) && (null === best || Math.abs(holder[k]) > Math.abs(holder[best]))) best = k;
                        });
                        if (null !== best) holder.intensity = holder[best];
                    }
                };
                remap(entry);
                ["advocacy", "receptivity"].forEach(function (flank) { remap(entry[flank]); });
            });
            if ("linguacapades" === skin) {
                Object.keys(WIDGET_FIT_LINGUA).forEach(function (tid) {
                    if (r && !r.has(tid)) return;
                    var entry = e.ratings[tid];
                    if (!entry || "object" != typeof entry) return;
                    var keys = WIDGET_FIT_LINGUA[tid];
                    var conv = function (holder) {
                        if (!holder || "object" != typeof holder) return;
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
            var bip = WIDGET_FIT_BIPOLAR[skin] || {};
            Object.keys(bip).forEach(function (tid) {
                if (r && !r.has(tid)) return;
                var entry = e.ratings[tid];
                if (!entry || "object" != typeof entry) return;
                var keys = bip[tid];
                var convB = function (holder) {
                    if (!holder || "object" != typeof holder) return;
                    if (Number.isFinite(Number(holder.line))) return;
                    var a = Number(holder[keys[0]]), b = Number(holder[keys[1]]);
                    if (!Number.isFinite(a) && !Number.isFinite(b)) return;
                    var pos = Math.max(-100, Math.min(100, Math.round(((Number.isFinite(b) ? b : 0) - (Number.isFinite(a) ? a : 0)) / 2)));
                    delete holder[keys[0]]; delete holder[keys[1]];
                    holder.line = pos;
                };
                convB(entry);
                ["advocacy", "receptivity"].forEach(function (flank) { convB(entry[flank]); });
            });
            var mono = WIDGET_FIT_MONOPOLE[skin] || {};
            Object.keys(mono).forEach(function (tid) {
                if (r && !r.has(tid)) return;
                var entry = e.ratings[tid];
                if (!entry || "object" != typeof entry) return;
                var keep = mono[tid][0];
                var drop = mono[tid][1];
                var strip = function (holder) {
                    if (!holder || "object" != typeof holder) return;
                    delete holder[drop];
                    // intensity was the signed strongest pole, often
                    // the dropped negation's value; with one pole left
                    // it is that pole's value (or nothing, if unrated).
                    if (Number.isFinite(Number(holder.intensity))) {
                        if (Number.isFinite(Number(holder[keep]))) holder.intensity = holder[keep];
                        else delete holder.intensity;
                    }
                };
                strip(entry);
                ["advocacy", "receptivity"].forEach(function (flank) { strip(entry[flank]); });
            });
            var drop = WIDGET_FIT_DROP[skin] || [];
            drop.forEach(function (tid) {
                if (r && !r.has(tid)) return;
                if (e.ratings) delete e.ratings[tid];
            });
        }
        function sxMigrateMatterPoleRenames(e, r) {
            if (!e || !e.ratings || "object" != typeof e.ratings) return;
            var skin = String((e.skin || "")).toLowerCase();
            if (!skin) {
                try { skin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase(); } catch (_) { skin = ""; }
            }
            if (skin && skin !== "mattercapades") return;
            var renames = {
                xma0011: { hype: "breakthrough-near", reality: "oversold" },
                xma0013: { "pursue-both": "multi-concept-portfolio" }
            };
            Object.keys(renames).forEach(function(tid) {
                var entry = e.ratings[tid];
                if (!entry || "object" != typeof entry) return;
                if (r && !r.has(tid)) return;
                ["advocacy", "receptivity"].forEach(function(flank) {
                    var f = entry[flank];
                    if (!f || "object" != typeof f) return;
                    Object.keys(renames[tid]).forEach(function(oldKey) {
                        if (!Object.prototype.hasOwnProperty.call(f, oldKey)) return;
                        var newKey = renames[tid][oldKey];
                        if (!Object.prototype.hasOwnProperty.call(f, newKey)) f[newKey] = f[oldKey];
                        delete f[oldKey];
                    });
                });
            });
        }
