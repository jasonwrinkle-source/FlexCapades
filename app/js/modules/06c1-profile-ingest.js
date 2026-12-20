        // E3 (slug-gap build): post-import result dialog - the loud surface
        // for the loud-drop rule (assessment §9 L1+L2). States how many
        // ratings were imported and, only when profile.droppedKeys is
        // non-empty, names every dropped entry. Dismissible; the imported
        // profile is fully usable whether or not the dialog is open.
        // E4a: the topicNames carried by the file currently being
        // imported (null when the file does not describe itself). When
        // a best-guess label is needed for a dropped entry from that
        // file, the file's own label wins over the slug-tail guess -
        // the sender's meanings, not a reconstruction from the key.
        // Version-mix fail-safe (2026-12-12, same guard as the
        // scribe pack's 05b2): the per-string note helpers live in
        // the bootstrap (02j) and are exported on window.SX. This
        // pack revalidates at an unstamped URL, so after a deploy
        // it can be newer than a cached bootstrap that predates
        // the helpers — a bare reference then throws inside
        // with(scope). Resolve through window.SX; a missing
        // helper fails closed (no strings read as shared) and
        // warns visibly with a reload path.
        function sxNoteStringsFailSafe(name, pid, tid) {
            const sx = (typeof window !== "undefined" && window.SX) ? window.SX : null;
            const fn = (sx && typeof sx[name] === "function") ? sx[name] : null;
            if (fn) return fn(pid, tid);
            sxWarnMixedAppFiles();
            return [];
        }
        function sxWarnMixedAppFiles() {
            try {
                if (document.getElementById("sxMixedFilesNotice")) return;
                const bar = document.createElement("div");
                bar.id = "sxMixedFilesNotice";
                bar.setAttribute("role", "alert");
                bar.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147483647;max-width:min(92vw,560px);background:#2b1608;color:#ffe9d6;border:1px solid #b96a2c;border-radius:10px;padding:12px 14px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45)";
                bar.textContent = "This page is running mixed app files after an update, so some features are limited. Reload to finish updating. ";
                const btn = document.createElement("button");
                btn.type = "button";
                btn.textContent = "Reload now";
                btn.style.cssText = "margin-left:8px;padding:4px 10px;border-radius:6px;border:1px solid #b96a2c;background:#b96a2c;color:#fff;cursor:pointer;font:inherit";
                btn.addEventListener("click", () => location.reload());
                bar.appendChild(btn);
                (document.body || document.documentElement).appendChild(bar);
            } catch (_) { /* the warning must never break the feature */ }
        }
        let importTopicNames = null;
        function importDroppedGuess(key) {
            if (importTopicNames) {
                const own = importTopicNames[key], resolved = Vw[key] && importTopicNames[Vw[key]];
                if ("string" == typeof own && own) return own;
                if ("string" == typeof resolved && resolved) return resolved;
            }
            const parts = String(key).replace(/^topic-/, "").split("-").filter(Boolean), tail = parts.length > 2 ? parts.slice(2) : parts;
            return tail.join(" ") || String(key);
        }
        function importDroppedLine(rec) {
            let line = "superseded" === rec.kind ? `${rec.label || rec.key} — previous version archived. Rate the revised topic when ready.` :
                "retired" === rec.kind ? `${rec.key} — a retired topic` : "trimmed" === rec.kind ? `${rec.key} — a note over 255 characters, trimmed to fit` : "value" === rec.kind ? `${rec.key} — ${"notes" === rec.section ? "notes past the limit of 16 per topic" : "a value that isn't allowed"}` : `${rec.key} — best guess: “${importDroppedGuess(rec.key)}”`;
            if (rec.section && "ratings" !== rec.section) {
                const sectionNames = {
                    annotations: "annotations",
                    fantasyOnly: "fantasy-only list",
                    alreadyTried: "already-tried list",
                    ratingSources: "rating sources",
                    notes: "notes",
                    importAttention: "import attention"
                };
                line += ` (from ${sectionNames[rec.section] || rec.section})`;
            }
            return line;
        }
        function showImportResultDialog(name, ratingCount, dropped, retired) {
            const dlg = e.byId("importResultDialog"), summary = e.byId("importResultSummary"), box = e.byId("importResultDropped"), heading = e.byId("importResultDroppedHeading"), list = e.byId("importResultDroppedList");
            if (!dlg || !summary) return;
            summary.textContent = `${name} was imported with ${ratingCount} ${1 === ratingCount ? "rating" : "ratings"}.`;
            if (box && heading && list) {
                list.textContent = "";
                const entries = Array.isArray(dropped) ? dropped : [];
                entries.length ? (heading.textContent = `${entries.length} ${1 === entries.length ? "entry was" : "entries were"} kept out of the active profile. Details below.`,
                entries.forEach(rec => {
                    const li = document.createElement("li");
                    li.textContent = importDroppedLine(rec), list.append(li);
                }), box.hidden = !1) : (heading.textContent = "", box.hidden = !0);
            }
            // E4b: entries whose canonical id sits in the burial
            // registry were retired by ruling - an additional line of
            // their own, never part of the dropped list above and never
            // parked on the profile.
            const rBox = e.byId("importResultRetired"), rHeading = e.byId("importResultRetiredHeading"), rList = e.byId("importResultRetiredList");
            if (rBox && rHeading && rList) {
                rList.textContent = "";
                const rEntries = Array.isArray(retired) ? retired : [];
                rEntries.length ? (rHeading.textContent = `${rEntries.length} ${1 === rEntries.length ? "entry was" : "entries were"} retired by ruling and ${1 === rEntries.length ? "was" : "were"} not imported:`,
                rEntries.forEach(rec => {
                    const li = document.createElement("li");
                    li.textContent = `${rec.key} — ${BURIED_TOPIC_IDS[rec.key] || "Direction (topic deleted)"}`, rList.append(li);
                }), rBox.hidden = !1) : (rHeading.textContent = "", rBox.hidden = !0);
            }
            const uBox0 = e.byId("importResultUnmatched"), nBox0 = e.byId("importResultNotApplied");
            uBox0 && (uBox0.hidden = !0), nBox0 && (nBox0.hidden = !0);
            const closeBtn = e.byId("closeImportResult"), okBtn = e.byId("dismissImportResult");
            closeBtn && (closeBtn.onclick = () => sxCloseModalDialog(dlg)), okBtn && (okBtn.onclick = () => sxCloseModalDialog(dlg)), sxOpenModalDialog(dlg);
        }
        function showConverterResultDialog(name, ratingCount, unmatched, notApplied, dropped, sourceLabel) {
            const dlg = e.byId("importResultDialog"), summary = e.byId("importResultSummary");
            if (!dlg || !summary) return;
            summary.textContent = `${name} was loaded with ${ratingCount} ${1 === ratingCount ? "rating" : "ratings"} from ${sourceLabel || "FetLife"}.`;
            const rBox = e.byId("importResultRetired");
            rBox && (rBox.hidden = !0);
            // Importer rework Part A (R1 STRICT): strict-ingestion drops
            // from ANY converter feed are named here, in the same dropped
            // list the profile-file import dialog uses - not just FetLife
            // unmatched fetishes.
            const dBox = e.byId("importResultDropped"), dHeading = e.byId("importResultDroppedHeading"), dList = e.byId("importResultDroppedList");
            if (dBox && dHeading && dList) {
                dList.textContent = "";
                const entries = Array.isArray(dropped) ? dropped : [];
                entries.length ? (dHeading.textContent = `${entries.length} ${1 === entries.length ? "entry was" : "entries were"} not loaded because their topic keys match no current topic, or their values are not allowed:`, entries.forEach(rec => {
                    const li = document.createElement("li");
                    li.textContent = importDroppedLine(rec), dList.append(li);
                }), dBox.hidden = !1) : (dHeading.textContent = "", dBox.hidden = !0);
            }
            const uBox = e.byId("importResultUnmatched"), uHeading = e.byId("importResultUnmatchedHeading"), uList = e.byId("importResultUnmatchedList");
            if (uBox && uHeading && uList) {
                uList.textContent = "";
                const entries = Array.isArray(unmatched) ? unmatched : [];
                entries.length ? (uHeading.textContent = `${entries.length} ${1 === entries.length ? "fetish matched" : "fetishes matched"} no topic and ${1 === entries.length ? "was" : "were"} not imported:`, entries.forEach(rec => {
                    const li = document.createElement("li");
                    li.textContent = `${rec.fetish_name} (from your ${"curious" === rec.list_type ? "Curious about" : "Into"} list)`, uList.append(li);
                }), uBox.hidden = !1) : (uHeading.textContent = "", uBox.hidden = !0);
            }
            const nBox = e.byId("importResultNotApplied"), nHeading = e.byId("importResultNotAppliedHeading"), nList = e.byId("importResultNotAppliedList");
            if (nBox && nHeading && nList) {
                nList.textContent = "";
                const entries = Array.isArray(notApplied) ? notApplied : [];
                entries.length ? (nHeading.textContent = `${entries.length} ${1 === entries.length ? "entry was" : "entries were"} not applied because the name it matched is not a current topic:`, entries.forEach(rec => {
                    const li = document.createElement("li");
                    li.textContent = `“${rec.term}” matched ${rec.target}, which names no current topic, and was not applied.`, nList.append(li);
                }), nBox.hidden = !1) : (nHeading.textContent = "", nBox.hidden = !0);
            }
            const closeBtn = e.byId("closeImportResult"), okBtn = e.byId("dismissImportResult");
            closeBtn && (closeBtn.onclick = () => sxCloseModalDialog(dlg)), okBtn && (okBtn.onclick = () => sxCloseModalDialog(dlg)), sxOpenModalDialog(dlg);
        }
        // F3(a) (profiles-data refactor, Edit 3): the import path's
        // dropped/parked/retired bookkeeping, extracted from rk with
        // no behavior change. importRetiredRecord builds the retired
        // record that used to be written out twice (the parked-restore
        // loop and noteDropped). importDropBookkeeping runs the
        // carried-in parked restore, defines noteDropped (returned so
        // rk's section ingestions keep using it), and prunes
        // non-canonical ratings keys, in rk's original order.
        function importRetiredRecord(key, section, value) {
            return {
                key: key,
                section: section,
                value: value,
                kind: "retired"
            };
        }
        function importDropBookkeeping(e, r) {
            // E3 loud-drop rule (assessment §9 L1+L2): a ratings key that is
            // not a canonical topic id or a registered imported child is
            // still pruned from ratings (counting/display are canonical
            // only), but never silently - every pruned key is recorded in
            // profile.droppedKeys with its value and named in the
            // post-import result dialog. Broad-hit pseudo-ratings (cat- /
            // subcategory-…) are valid stored keys: never pruned, never
            // recorded. A record carried in from a previous export is kept,
            // so the history of what was dropped survives a round-trip.
            // E4a: a parked record carried in by the file (its own
            // droppedKeys) is restored onto the imported profile
            // verbatim - entries keep key, section, value and kind -
            // and is NOT a new drop: restored entries are not reported
            // in the result dialog below, they simply remain parked on
            // the profile. Only entries this import itself fails to
            // place (noteDropped) are fresh drops.
            const parked = [], retired = [];
            Array.isArray(e.droppedKeys) && e.droppedKeys.forEach(rec => {
                if (!rec || "string" != typeof rec.key || !rec.key || "string" != typeof rec.section) return;
                // Preserved-unknown must not re-export per-person
                // history (2026-12-13): parked history records are
                // dropped, never restored.
                if (rec.section === "conversationHistory" || rec.section === "conversationFatigue" || rec.key === "conversationHistory" || rec.key === "conversationFatigue") return;
                // E4b: a carried-in parked record whose key is a buried
                // canonical id is retired by ruling, not restored -
                // buried ids are never parked, even from an old file.
                if (Object.prototype.hasOwnProperty.call(BURIED_TOPIC_IDS, rec.key)) return void retired.push(importRetiredRecord(rec.key, rec.section, rec.value));
                const restored = {
                    key: rec.key,
                    section: rec.section,
                    value: rec.value,
                    kind: "string" == typeof rec.kind && rec.kind ? rec.kind : "unrecognized"
                };
                // E4b: keep the entry's own label when it carries one;
                // otherwise the file's topicNames (importTopicNames)
                // names it, so On Deck can show the sender's meaning.
                const ownLabel = "string" == typeof rec.label && rec.label ? rec.label : importTopicNames && "string" == typeof importTopicNames[rec.key] && importTopicNames[rec.key] ? importTopicNames[rec.key] : "";
                ownLabel && (restored.label = ownLabel), parked.push(restored);
            });
            const dropped = [];
            const noteDropped = (key, section, value, kindOverride) => {
                if ("string" != typeof key || !key || isCatId(key) || isSubId(key)) return;
                // E4b burial: a key whose canonical id is in the burial
                // registry was retired by ruling - it is collected for
                // the import result's retired line instead of being
                // stored or parked. Only the literal canonical id can
                // match; slug spellings fall through and park as usual.
                if (Object.prototype.hasOwnProperty.call(BURIED_TOPIC_IDS, key)) return void retired.push(importRetiredRecord(key, section, value));
                const rec = {
                    key: key,
                    section: section,
                    value: value,
                    kind: kindOverride || (/^t\d{4}$/.test(key) ? "retired" : "unrecognized")
                };
                // E4b: the parked entry carries its best-guess label
                // (the dialog's guess logic - the file's own topicNames
                // win while this import is being read) so the On Deck
                // unresolved section can name it later.
                const guessed = importDroppedGuess(key);
                "string" == typeof guessed && guessed && (rec.label = guessed), dropped.push(rec);
            };
            // Migrate pre-rename Quanta keys BEFORE the prune below, so a
            // pre-rename Quanta rating lands on its xqa topic instead of
            // being dropped as unrecognized (item 68).
            sxMigrateQuantaRenameKeys(e, r);
            sxMigrateMatterPoleRenames(e, r);
            sxMigrateQuestCoherenceShapes(e, r);
            sxMigrateNousArchitectureBatch(e, r, parked, dropped);
            sxMigrateGeometrySplitsMerges(e, r, parked, dropped);
            sxMigratePolisUnified(e, r, parked, dropped);
            sxMigrateSexBatch1(e, r, parked, dropped);
            sxMigrateSexProfileLabels(e, r, parked, dropped);
            sxMigrateBatch5(e, r, parked, dropped);
            window.SX.sxMigrateBatch3(e, parked, dropped);
            window.SX.sxMigrateBatch6(e, parked, dropped);
            window.SX.sxMigrateBatch4(e, parked, dropped);
            sxMigrateWidgetFitShapes(e, r);
            if (!e.ratings || "object" != typeof e.ratings || Array.isArray(e.ratings)) e.ratings = {};
            Object.keys(e.ratings).forEach(k => {
                if (!isCatId(k) && !isSubId(k) && !r.has(k)) noteDropped(k, "ratings", e.ratings[k]),
                delete e.ratings[k];
            });
            return {
                parked: parked,
                dropped: dropped,
                retired: retired,
                noteDropped: noteDropped
            };
        }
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
        // F3(b) (profiles-data refactor, Edit 3): ratings ingestion
        // for the import path, extracted from rk with no behavior
        // change - single vs. dual shape, clamping to [-100, 100],
        // and per-flank provenance from ratingSources, as before.
        // Fix 1, item 3: ONE rating-application path for the import
        // path and the converter, holding the rules both used to
        // implement separately - single vs. dual shape, clamping to
        // [-100, 100], unknown-topic skip, cat- rejection, and
        // unreadable-rating rejection. The callers differ only in
        // the options: the import path replaces the topic entry
        // wholesale with provenance from ratingSources (see
        // importProfileRatings below); the converter merges per
        // flank into the existing entry with test: provenance, and
        // keeps the documented manual-flip guard (a hand rating
        // changes only when the test moves it to a different camp -
        // the converter dialog's own copy). Guarded flanks are
        // reported in `flipped` so the converter can clear their
        // marks, as its old inline applier did; `changed` carries
        // the applied (clamped) values for the post-merge flash.
        function applyProfileRatings(c, ratings, opts) {
            opts = opts || {};
            const sourceFor = "function" == typeof opts.source ? opts.source : () => "unknown";
            const mergeFlanks = !!opts.mergeFlanks, guardManualFlip = !!opts.guardManualFlip;
            const changed = {}, flipped = [];
            const clamp = v => Math.max(-100, Math.min(100, Number(v)));
            // The xqu0047 -> xqu0046 legacy merge belongs to Quest only (Jason's
            // ruling, 2026-11-28): Quanta topics now use the xqa prefix, and a
            // pre-rename Quanta profile's xqu0047 is a live Quanta topic, never
            // the retired Quest one. ("quantacapades" does not contain "quest".)
            const sxProfileSkin = String(("undefined" != typeof profileSkins && profileSkins && profileSkins[c]) || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase();
            const isQuestProfile = sxProfileSkin.includes("quest");
            const existingFlankValue = (id, flank) => {
                const cur = vt[c][id];
                if ("number" == typeof cur) return cur;
                return cur && "object" == typeof cur ? cur[flank] : void 0;
            };
            const getTopicName = id => {
                const item = sxResolveNode(id, c);
                return (item && (item.label || item.name)) || id;
            };
            Object.entries(ratings).forEach(([origId, rating]) => {
                let id = origId;
                // Legacy remaps live in ONE place: LEGACY_NODE_IDS (02o1-node-engine),
                // applied through migrateNodeKey — the same table the viewport,
                // converter, sync card and FetLife importer use. The pole-level
                // follow-up handling below still keys off (id, origId), unchanged.
                // Sole exception: xqu0047 -> xqu0046 is the Quest Theater-of-the-Mind
                // merge, held back for non-Quest profiles, whose xqu0047 is a live
                // Quanta topic in pre-rename exports (Jason's ruling, 2026-11-28).
                if (id !== "xqu0047" || isQuestProfile) id = migrateNodeKey(id);
                // Quanta rename migration (item 68, 2026-11-29): pre-rename Quanta
                // profiles carry xqu ids, but Quanta topics now use the xqa prefix
                // (Quest kept xqu). Map xquNNNN -> xqaNNNN for Quanta profiles only,
                // and only when the xqa id is a current topic — so a stray xqu id
                // that is not a Quanta topic is still dropped, not invented.
                // Without this, a pre-rename Quanta profile imports with 0 ratings:
                // the guard above skips the Quest remap (correct) but nothing maps
                // the id to xqa, so it matches no current topic and is dropped.
                if (!isQuestProfile && /^xqu\d+$/.test(id)) {
                    var xqaId = "xqa" + id.slice(3);
                    if (Ke.has(xqaId)) id = xqaId;
                }
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id) && !(at[c] && at[c][id]) && !(window.SX.SEXCAPADES_TOPIC_CATALOG && window.SX.SEXCAPADES_TOPIC_CATALOG.labelForId(id))) {
                    if (typeof window.SX.SX_SKIN_LAYOUT_SYNC === "function") {
                        try { window.SX.SX_SKIN_LAYOUT_SYNC(); } catch (_) { window.SX.sxErrLog("06c1-profile-ingest:245", _); }
                    }
                    if (!Ke.has(id) && !isCatId(id) && !isSubId(id) && !(at[c] && at[c][id]) && !(window.SX.SEXCAPADES_TOPIC_CATALOG && window.SX.SEXCAPADES_TOPIC_CATALOG.labelForId(id))) return;
                }
                const topicName = getTopicName(id);
                const incoming = {};
                const shape = sxWidgetConfig(id, c);
                const flanks = shape.keys || [ "give", "receive" ];
                // Placement-shaped ratings (2026-11-22): stance skins store
                // { advocacy: {...poles, intensity}, receptivity: {...} } --
                // the shape sxPersistAdvocacyReceptivity writes and the 02o
                // parser reads. The flank copy below cannot see inside the
                // placements, so without this unwrap every placement payload
                // (the re-rated samples included) died as "unreadable".
                // Placements are coherent wholes: a supplied placement
                // replaces that side wholesale (per-pole mixing would blend
                // two distributions); pole values clamp to [-100, 100] like
                // flanks, placement intensity to the stored [-400, 400].
                // Classic skins carry the same shape under give/receive
                // for n-pole topics: { give: {...poles, intensity},
                // receive: {...} } (2026-11-22). A give/receive OBJECT is
                // only a placement on a multi-pole topic -- on a dual
                // topic those keys are the numeric flanks themselves.
                const hasStanceObj = rating && "object" == typeof rating && (rating.advocacy && "object" == typeof rating.advocacy || rating.receptivity && "object" == typeof rating.receptivity);
                const hasStanceNum = rating && "object" == typeof rating && (Number.isFinite(Number(rating.advocacy)) || Number.isFinite(Number(rating.receptivity)));
                const hasStancePl = hasStanceObj || hasStanceNum;
                const hasClassicPl = rating && "object" == typeof rating && flanks.length > 2 && (rating.give && "object" == typeof rating.give || rating.receive && "object" == typeof rating.receive);
                if (hasStancePl || hasClassicPl) {
                    const validKeys = new Set(flanks.concat(shape.poleKeys || []));
                    const cleanPlacement = pl => {
                        const out = {};
                        if (Number.isFinite(Number(pl))) {
                            const v = clamp(pl);
                            flanks.forEach(fk => { out[fk] = v; });
                            (shape.poleKeys || []).forEach(pk => { out[pk] = v; });
                            out.intensity = Math.max(-400, Math.min(400, Math.round(Number(pl))));
                            return out;
                        }
                        Object.entries(pl).forEach(([k, v]) => {
                            if (!Number.isFinite(Number(v))) return;
                            if ("intensity" === k) out.intensity = Math.max(-400, Math.min(400, Math.round(Number(v))));
                            else if (validKeys.has(k)) out[k] = clamp(v);
                        });
                        if (shape.single && out.give === void 0) {
                            const pks = (shape.poleKeys || []).concat(Object.keys(pl).filter(k => "intensity" !== k));
                            const fk = pks.find(k => Number.isFinite(Number(pl[k])));
                            if (fk !== void 0) out.give = clamp(pl[fk]);
                            else if (Number.isFinite(Number(out.intensity))) out.give = clamp(out.intensity);
                        }
                        if (1 === flanks.length && "line" === flanks[0] && out.line === void 0 && typeof sxDeriveTrilinearLine === "function") {
                            const derived = sxDeriveTrilinearLine(id, pl, shape);
                            if (null != derived) out.line = derived;
                        }
                        return out;
                    };
                    const placed = {};
                    if (rating.advocacy && "object" == typeof rating.advocacy || Number.isFinite(Number(rating.advocacy))) placed.advocacy = cleanPlacement(rating.advocacy);
                    if (rating.receptivity && "object" == typeof rating.receptivity || Number.isFinite(Number(rating.receptivity))) placed.receptivity = cleanPlacement(rating.receptivity);
                    rating.give && "object" == typeof rating.give && (placed.give = cleanPlacement(rating.give));
                    rating.receive && "object" == typeof rating.receive && (placed.receive = cleanPlacement(rating.receive));
                    Object.keys(placed).forEach(side => { if (!Object.keys(placed[side]).length) delete placed[side]; });
                    if (Object.keys(placed).length) {
                        const strongest = o => { let best = 0; Object.entries(o || {}).forEach(([k, v]) => { "intensity" !== k && Math.abs(v) > Math.abs(best) && (best = v); }); return best; };
                        let blocked = !1;
                        const writable = {};
                        Object.entries(placed).forEach(([side, obj]) => {
                            if (guardManualFlip && "manual" === sxFlankSource(c, id, side)) {
                                const cur = vt[c][id];
                                const curObj = cur && "object" == typeof cur ? cur[side] : null;
                                if (curObj && sxRatingCampText(strongest(curObj)) !== sxRatingCampText(strongest(obj))) return void (blocked = !0);
                            }
                            writable[side] = obj;
                        });
                        blocked && flipped.push(id);
                        if (Object.keys(writable).length) {
                            let next;
                            if (mergeFlanks) {
                                const cur = vt[c][id];
                                next = cur && "object" == typeof cur ? Object.assign({}, cur) : {};
                                Object.assign(next, writable);
                            } else next = writable;
                            Object.keys(writable).forEach(side => {
                                (changed[id] || (changed[id] = {}))[side] = writable[side];
                                sxSetFlankSource(c, id, side, sourceFor(id, side, side));
                            });
                            vt[c][id] = next;
                        }
                        return;
                    }
                }
                if (shape.single) {
                    const candidates = "number" == typeof rating ? [ [ "give", rating ] ] : Array.isArray(rating) ? rating.map(v => [ "give", v ]) : rating && "object" == typeof rating ? [ [ "give", rating.give ], [ "receive", rating.receive ], ...Object.entries(rating).filter(([k]) => "give" !== k && "receive" !== k).map(([, v]) => [ "give", v ]) ] : [];
                    const found = candidates.find(([, v]) => Number.isFinite(Number(v)));
                    if (!found) throw new Error(`This profile contains an unreadable rating for "${topicName}"`);
                    const value = clamp(found[1]), supplying = found[0];
                    if (guardManualFlip) {
                        const blocked = [ "give", "receive" ].some(flank => "manual" === sxFlankSource(c, id, flank) && Number.isFinite(Number(existingFlankValue(id, flank))) && sxRatingCampText(Number(existingFlankValue(id, flank))) !== sxRatingCampText(value));
                        if (blocked) return void flipped.push(id);
                    }
                    const before = existingFlankValue(id, "give");
                    vt[c][id] = value;
                    sxSetFlankSource(c, id, "give", sourceFor(id, "give", supplying)), sxSetFlankSource(c, id, "receive", sourceFor(id, "receive", supplying));
                    Number(before) !== value && (changed[id] = value);
                    return;
                }
                if (Number.isFinite(Number(rating))) flanks.forEach(flank => { incoming[flank] = clamp(rating); });
                else if (rating && "object" == typeof rating) {
                    flanks.forEach(flank => {
                        Object.prototype.hasOwnProperty.call(rating, flank) && Number.isFinite(Number(rating[flank])) && (incoming[flank] = clamp(rating[flank]));
                    });
                    // Per-flank appetites (2026-11-24): the cross slider
                    // stores giveIntensity / receiveIntensity beside the
                    // leanings; import keeps them, clamped to the arm's
                    // ±100, so a shared profile re-opens with its pucks
                    // coloured as rated.
                    ["giveIntensity", "receiveIntensity"].forEach(k => {
                        if (Object.prototype.hasOwnProperty.call(rating, k) && Number.isFinite(Number(rating[k]))) incoming[k] = clamp(Math.round(Number(rating[k])));
                    });
                    // Pole-key migration for subsumed phantom multi-pole topics:
                    // the old pole keys do not match the target's keys, so the
                    // copy above leaves incoming empty (or partial) and the
                    // generic positional fallback below would scramble them.
                    // Map the clear correspondences 1:1 (max when two old poles
                    // share one target pole); ambiguous poles are NOT invented -
                    // a rating with nothing mappable and no give/receive falls
                    // through to the whole-rating fallback (strongest pole
                    // value, all flanks), the same as a scalar rating.
                    if (origId === "t0413" || origId === "topic-power-matrix" || origId === "t0419" || origId === "topic-bdsm-archetypes" || origId === "t0417" || origId === "topic-somatosensory-palette" || origId === "t0421" || origId === "topic-impact-modalities") {
                        const pv = k => Number.isFinite(Number(rating[k])) ? clamp(rating[k]) : void 0;
                        const put = (k, v) => { if (v !== void 0) incoming[k] = incoming[k] === void 0 ? v : Math.max(incoming[k], v); };
                        if (origId === "t0413" || origId === "topic-power-matrix") {
                            put("sovereign", pv("master"));
                            put("caregiver", pv("mistress"));
                            // "slave" already exact-matches the target key via the copy above.
                            // "pet" is ambiguous (brat vs primal) - not pole-targeted.
                        } else if (origId === "t0419" || origId === "topic-bdsm-archetypes") {
                            put("sovereign", pv("master"));
                            put("caregiver", pv("nurturer"));
                            put("slave", pv("surrender"));
                            // "primal" and "brat" already exact-match the target keys.
                        } else if (origId === "t0417" || origId === "topic-somatosensory-palette") {
                            put("electric", pv("vibrational"));
                            put("scent", pv("olfactory"));
                            put("sound", pv("auditory"));
                            // "thermal" and "tactile" already exact-match the target keys.
                        } else if (origId === "t0421" || origId === "topic-impact-modalities") {
                            put("impact", pv("sting"));
                            put("impact", pv("thud"));
                            // "thermal" already exact-matches the target key.
                            // "clamp", "deprivation", "overload" have no target pole - not mapped.
                        }
                        if (!Object.keys(incoming).length) {
                            const hasDual = Number.isFinite(Number(rating.give)) || Number.isFinite(Number(rating.receive));
                            if (!hasDual) {
                                const vals = Object.values(rating).filter(Number.isFinite);
                                if (vals.length) {
                                    const m = clamp(Math.max.apply(null, vals));
                                    flanks.forEach(f => { incoming[f] = m; });
                                }
                            }
                        }
                    }
                    // Backwards compatibility migration for legacy dual {give, receive} rated on newly triadic topics
                    if (!Object.keys(incoming).length && (Object.prototype.hasOwnProperty.call(rating, "give") || Object.prototype.hasOwnProperty.call(rating, "receive"))) {
                        const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : 0;
                        const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : 0;
                        const maxVal = Math.max(gVal, rVal);

                        // Specific pole targeted migration for subsumed topics
                        if (id === "t0427") {
                            if (origId === "t0203" || origId === "t0204") incoming.hair = maxVal;
                            else if (origId === "t0208" || origId === "t0209" || origId === "t0210" || origId === "t0211") incoming.bodyhair = maxVal;
                            else if (origId === "t0231") incoming.muscles = maxVal;
                            else if (origId === "t0213") incoming.feet = maxVal;
                            else if (origId === "t0201" || origId === "t0202") incoming.hands = maxVal;
                            else if (origId === "t0220") incoming.breasts = maxVal;
                            else if (origId === "t0218") incoming.glutes = maxVal;
                            else if (origId === "t0222") incoming.pregnancy = maxVal;
                        } else if (id === "t0426") {
                            if (origId === "t0022") incoming.rope = maxVal;
                            else if (origId === "t0050") incoming.shibari = maxVal;
                            else if (origId === "t0025") incoming.cuffs = maxVal;
                            else if (origId === "t0029" || origId === "t0033") incoming.tape = maxVal;
                            else if (origId === "t0032" || origId === "t0039") incoming.mummification = maxVal;
                            else if (origId === "t0034") incoming.blindfold = maxVal;
                            else if (origId === "t0037" || origId === "t0038" || origId === "t0040") incoming.caging = maxVal;
                            else if (origId === "t0043") incoming.suspension = maxVal;
                        } else if (id === "t0425") {
                            if (origId === "t0008") incoming.companionate = maxVal;
                            else if (origId === "t0013") incoming.consummate = maxVal;
                            else if (origId === "t0375") incoming.romantic = maxVal;
                        } else if (id === "t0423") {
                            if (origId === "t0009") incoming.sovereign = maxVal;
                            else if (origId === "t0010") { incoming.sovereign = gVal; incoming.slave = rVal; }
                            else if (origId === "t0012") incoming.brat = maxVal;
                            else if (origId === "t0014") incoming.switch = maxVal;
                            else if (origId === "t0015") incoming.sovereign = maxVal;
                        } else if (id === "t0412" && (origId === "t0110" || origId === "topic-tantra-energy-play")) {
                            incoming.tantric = maxVal;
                        } else if (id === "xqu0046" && isQuestProfile && (origId === "xqu0046" || origId === "xqu0047")) {
                            if (origId === "xqu0047") incoming["theater-of-the-mind"] = maxVal;
                            else incoming["tactical-grid"] = maxVal;
                        }
                        // Preserve already populated poles if merging into existing multi-pole rating
                        const curRating = vt[c][id];
                        if (curRating && typeof curRating === "object") {
                            Object.keys(curRating).forEach(k => {
                                if (incoming[k] === undefined && Number.isFinite(Number(curRating[k]))) incoming[k] = curRating[k];
                            });
                        }

                        if (Object.keys(incoming).length) {
                            // Targeted pole mapped successfully
                        } else if (id === "t0281" || id === "t0288" || id === "topic-cuckold-hotwife" || id === "topic-hotwife" || id === "topic-bull-hotwife-cuckold") {
                            // t0281 legacy: give = outside-partner sex (hotwife / bull), receive = knowledge/view (cuckold)
                            const isFemale = rt[c] && (rt[c].includes("female") || rt[c].includes("woman") || rt[c].includes("f"));
                            if (id === "t0288" || id === "topic-hotwife" || origId === "t0288") {
                                incoming.hotwife = Math.max(gVal, rVal);
                                incoming.bull = 0;
                                incoming.cuckold = 0;
                            } else if (isFemale) {
                                incoming.hotwife = gVal;
                                incoming.bull = 0;
                                incoming.cuckold = 0;
                            } else {
                                incoming.bull = gVal;
                                incoming.cuckold = rVal;
                                incoming.hotwife = 0;
                            }
                        } else if (flanks.length === 3) {
                            if (Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give))) incoming[flanks[0]] = clamp(rating.give);
                            if (Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive))) incoming[flanks[1]] = clamp(rating.receive);
                            if (incoming[flanks[2]] === undefined) incoming[flanks[2]] = 0;
                        } else if (flanks.length === 4) {
                            // Orthogonal projection: give -> poles 0,1; receive -> poles 2,3
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                            }
                            if (rVal !== null) {
                                incoming[flanks[2]] = rVal;
                                incoming[flanks[3]] = rVal;
                            }
                        } else if (flanks.length === 5) {
                            // Orthogonal projection: give -> active/assertive poles (0,1); neutral -> (2); receive -> receptive/intimacy poles (3,4)
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                                incoming[flanks[2]] = Math.round((gVal + rVal) / 2);
                                incoming[flanks[3]] = rVal;
                                incoming[flanks[4]] = rVal;
                            } else if (gVal !== null) {
                                for (let k = 0; k < 5; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 5; k++) incoming[flanks[k]] = rVal;
                            }
                        } else if (flanks.length === 6) {
                            // Orthogonal projection to 6-pole hexad:
                            // Poles 0, 1: Active / Give / Initiator
                            // Pole 2: Middle / Shared
                            // Poles 3, 4: Receptive / Receive / Introverted
                            // Pole 5: Synthesis / Relational
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                                incoming[flanks[2]] = Math.round((2 * gVal + rVal) / 3);
                                incoming[flanks[3]] = rVal;
                                incoming[flanks[4]] = rVal;
                                incoming[flanks[5]] = Math.round((gVal + 2 * rVal) / 3);
                            } else if (gVal !== null) {
                                for (let k = 0; k < 6; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 6; k++) incoming[flanks[k]] = rVal;
                            }
                        } else if (flanks.length === 7) {
                            // Orthogonal projection to 7-pole heptad:
                            // Poles 0, 1: Active / Sovereign (give)
                            // Pole 2: Instinct / Primal
                            // Pole 3: Synthesis / Switch (average)
                            // Poles 4, 5: Receptive / Brat or Nurturer
                            // Pole 6: Submissive / Slave (receive)
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = Math.round((3 * gVal + rVal) / 4);
                                incoming[flanks[2]] = gVal;
                                incoming[flanks[3]] = Math.round((gVal + rVal) / 2);
                                incoming[flanks[4]] = rVal;
                                incoming[flanks[5]] = Math.round((gVal + 3 * rVal) / 4);
                                incoming[flanks[6]] = rVal;
                            } else if (gVal !== null) {
                                for (let k = 0; k < 7; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 7; k++) incoming[flanks[k]] = rVal;
                            }
                        } else if (flanks.length === 8) {
                            // Orthogonal projection to 8-pole octad:
                            // Diametric pairs (P0/P4, P1/P5, P2/P6, P3/P7)
                            // Poles 0, 1, 2, 3: Active / Give / Dynamic (top hemisphere)
                            // Poles 4, 5, 6, 7: Receptive / Receive / Grounded (bottom hemisphere)
                            const gVal = Object.prototype.hasOwnProperty.call(rating, "give") && Number.isFinite(Number(rating.give)) ? clamp(rating.give) : null;
                            const rVal = Object.prototype.hasOwnProperty.call(rating, "receive") && Number.isFinite(Number(rating.receive)) ? clamp(rating.receive) : null;
                            if (gVal !== null && rVal !== null) {
                                incoming[flanks[0]] = gVal;
                                incoming[flanks[1]] = gVal;
                                incoming[flanks[2]] = Math.round((3 * gVal + rVal) / 4);
                                incoming[flanks[3]] = Math.round((gVal + rVal) / 2);
                                incoming[flanks[4]] = rVal;
                                incoming[flanks[5]] = rVal;
                                incoming[flanks[6]] = Math.round((gVal + 3 * rVal) / 4);
                                incoming[flanks[7]] = Math.round((gVal + rVal) / 2);
                            } else if (gVal !== null) {
                                for (let k = 0; k < 8; k++) incoming[flanks[k]] = gVal;
                            } else if (rVal !== null) {
                                for (let k = 0; k < 8; k++) incoming[flanks[k]] = rVal;
                            }
                        }
                    }
                    // And backwards compatibility for triadic/tetradic/pentadic ratings on dual topics
                    if (!Object.keys(incoming).length && flanks.length >= 2) {
                        const vals = Object.values(rating).filter(Number.isFinite);
                        for (let k = 0; k < Math.min(flanks.length, vals.length); k++) {
                            incoming[flanks[k]] = clamp(vals[k]);
                        }
                    }
                    // LINE triad (2026-11-16 fix): a trilinear-line stores one
                    // scalar under the single key "line" (bind writes via
                    // shape.keys[0]), but archetype payloads carry one
                    // affinity per pole. Without a conversion the exact-key
                    // copy above finds no "line" key, the positional
                    // fallback requires >= 2 flanks, and the throw below
                    // aborts the whole load (the Polis Democrat landed 10
                    // of 38 ratings and no tab). Derive the position from
                    // the affinities using the line's own forward semantics
                    // (03e: middle weight = 1 - |V|/100, so |V| =
                    // (100 - middleAffinity) / 2); the direction is the
                    // more-liked end pole, a tie sits at 0. The middle pole
                    // is poles[1] - skins list their line poles in axis
                    // order [left, middle, right] - except the three topics
                    // whose mix pole is listed third (Health insurance:
                    // the ACA; Detector Design: Hybrid; Collaboration:
                    // Coopetition), where it is poles[2]. A missing or
                    // non-numeric pole falls through to the throw below:
                    // a partial affinity set is not silently guessed.
                    if (!Object.keys(incoming).length && 1 === flanks.length && "line" === flanks[0]) {
                        const pk = shape.poleKeys && 3 === shape.poleKeys.length ? shape.poleKeys : Object.keys(rating);
                        const midIdx = "xpo0029" === id || "xex0009" === id ? 2 : 1;
                        const aL = Number(rating[pk[0]]), aM = Number(rating[pk[midIdx]]), aR = Number(rating[pk[1 === midIdx ? 2 : 1]]);
                        if (Number.isFinite(aL) && Number.isFinite(aM) && Number.isFinite(aR)) {
                            const mag = (100 - clamp(aM)) / 2;
                            incoming.line = clamp(Math.round((aL > aR ? -1 : aR > aL ? 1 : 0) * mag));
                        }
                    }
                }
                // The (n+1) intensity is not a flank, so the exact-key
                // copy above never moves it; carry it explicitly when
                // the payload rates it (line topics included - their
                // stored intensity counts like any other topic's).
                if (!("intensity" in incoming) && flanks.indexOf("give") === -1 && rating && Number.isFinite(Number(rating.intensity))) incoming.intensity = clamp(Math.round(Number(rating.intensity)));
                if (!Object.keys(incoming).length) throw new Error(`This profile contains an unreadable rating for "${topicName}"`);
                const applied = {};
                let anyBlocked = !1;
                Object.entries(incoming).forEach(([flank, value]) => {
                    if (guardManualFlip && "manual" === sxFlankSource(c, id, flank) && Number.isFinite(Number(existingFlankValue(id, flank))) && sxRatingCampText(Number(existingFlankValue(id, flank))) !== sxRatingCampText(value)) return void (anyBlocked = !0);
                    applied[flank] = value;
                });
                anyBlocked && flipped.push(id);
                if (!Object.keys(applied).length) return;
                let next;
                if (mergeFlanks) {
                    const cur = vt[c][id];
                    next = "number" == typeof cur ? { give: cur, receive: cur } : cur && "object" == typeof cur ? Object.assign({}, cur) : {};
                    Object.assign(next, applied);
                } else next = applied;
                Object.keys(applied).forEach(flank => {
                    Number(existingFlankValue(id, flank)) !== applied[flank] && ((changed[id] || (changed[id] = {}))[flank] = applied[flank]);
                    sxSetFlankSource(c, id, flank, sourceFor(id, flank, flank));
                });
                vt[c][id] = next;
            });
            return { changed: changed, flipped: flipped };
        }
        // F3(b) (profiles-data refactor, Edit 3): ratings ingestion
        // for the import path, extracted from rk with no behavior
        // change - single vs. dual shape, clamping to [-100, 100],
        // and per-flank provenance from ratingSources, as before.
        // Fix 1, item 3: now a thin wrapper over
        // applyProfileRatings, the same path the converter uses.
        function importProfileRatings(c, e) {
            applyProfileRatings(c, e.ratings, { source: (topic, flank, supplying) => {
                const i = e.ratingSources && e.ratingSources[topic] && e.ratingSources[topic][supplying || flank];
                return "string" == typeof i && i.trim() ? i : "manual";
            } });
        }
        // Fix 1, item 2: the section ingestions rk used to write
        // twice - once for the load-into (pair) branch and once for
        // the create branch - now live here, once. The only
        // difference between the branches is notes: load-into merges
        // with the pair's existing notes, create starts from the
        // fresh (empty) lists, so mergeNotes selects it.
        function ingestProfileSections(c, e, noteDropped, mergeNotes) {
            e.annotations && "object" == typeof e.annotations && Object.entries(e.annotations).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void noteDropped(id, "annotations", value);
                // Importer rework Part A (R1 STRICT): only the three legal
                // annotation values (favorite / limit / notinterested) are
                // retained; any other value is dropped WITH RECORD via
                // noteDropped, never silently ignored.
                "favorite" !== value && "limit" !== value && "notinterested" !== value ? noteDropped(id, "annotations", value, "value") : (Qe[c][id] = value);
            }), e.fantasyOnly && "object" == typeof e.fantasyOnly && Object.entries(e.fantasyOnly).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void (value && noteDropped(id, "fantasyOnly", value));
                value && (Je[c][id] = !0);
            }), e.alreadyTried && "object" == typeof e.alreadyTried && Object.entries(e.alreadyTried).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void (value && noteDropped(id, "alreadyTried", value));
                value && (et[c][id] = !0);
            }), e.notes && "object" == typeof e.notes && Object.entries(e.notes).forEach(([id, value]) => {
                if (!Ke.has(id) && !isCatId(id) && !isSubId(id)) return void noteDropped(id, "notes", value);
                if (!Array.isArray(value)) return;
                // Importer fix package (2026-11-05): a note longer than
                // 255 characters is trimmed to 255 WITH RECORD (kind
                // "trimmed"), never silently shortened. Cap raised
                // 64 -> 255 by owner ruling 2026-12-11 ("lift it") so
                // 255-char annotations survive export/import round trip.
                // Per-string sharing (privacy fix 2026-12-11): the
                // payload's noteShared entry is true (every string
                // shared, legacy spelling), false/missing (none —
                // fail closed, Gap 2 / D020), or an array of the
                // exact shared strings (mixed topic). Track each
                // string's payload status through the 255 trim so a
                // trimmed shared string stays shared.
                const payloadShared = e.noteShared && Object.prototype.hasOwnProperty.call(e.noteShared, id) ? e.noteShared[id] : false;
                const pairs = value.filter(v => "string" == typeof v).map(v => v.trim()).filter(Boolean).map(v => ({
                    text: v.length > 255 ? (noteDropped(id, "notes", v, "trimmed"), v.slice(0, 255)) : v,
                    shared: payloadShared === true || (Array.isArray(payloadShared) && (payloadShared.includes(v) || payloadShared.includes(v.slice(0, 255))))
                }));
                const filtered = pairs.map(p => p.text);
                const existing = mergeNotes ? sxNoteStringsFailSafe("sxNoteStrings", c, id) : [];
                const existingShared = mergeNotes ? sxNoteStringsFailSafe("sxSharedNoteStrings", c, id) : [];
                const merged = [ ...new Set(existing.concat(filtered)) ];
                const capped = merged.slice(0, 16);
                // R1 STRICT, caps ruled 2026-11-05: notes are trimmed /
                // deduped / capped at 16 per topic; the excess over the
                // cap is dropped WITH RECORD as a value-drop (kind
                // "value") - the topic is current, only the extra
                // values are refused. Per-note character trim is 255
                // (raised from 64 by owner ruling 2026-12-11).
                merged.length > 16 && noteDropped(id, "notes", merged.slice(16), "value");
                if (capped.length) {
                    tt[c][id] = capped;
                    // Merge rule: strings already here keep their
                    // local status (an imported shared copy never
                    // exposes a local private string, and an imported
                    // private string never inherits a local shared
                    // topic); the payload status applies only to
                    // strings this import actually adds.
                    const finalShared = capped.filter(text => existing.includes(text)
                        ? existingShared.includes(text)
                        : pairs.some(p => p.text === text && p.shared));
                    sxWriteNoteSharedList(c, id, finalShared);
                }
            });
        }
        // ---- Import core (2026-11-28): the shared first steps of every
        // importer (06b FetLife, 06c1 ingest, 06c2 converter, 06e KinkTest).
        // Term normalization and label probing live here, in the ingest
        // module all importers feed, instead of inside one importer.
        // Probe a normalized-label map with a raw import label: exact
        // normalized hit first, then the parenthetical-stripped variant.
        // Returns { t, n, i, hit } so callers can run their own fallbacks
        // (plural/space variants, regex tables) on the same n/i.
        function sxImportProbe(map, e) {
            const t = sxCleanImportLabelText(e), n = sxNormalizeTermText(t);
            if (map && map[n]) return { t: t, n: n, i: n, hit: map[n] };
            const i = sxNormalizeTermText(t.replace(/\([^)]*\)/g, " "));
            return { t: t, n: n, i: i, hit: map && map[i] ? map[i] : null };
        }
        // Skin relation of an incoming profile (2026-12-16, Jason):
        // a profile from another map is no longer refused. Its
        // identity (profileUuid + default name/about/gender/pronouns)
        // creates or selects the same-ID record on the current map
        // with empty ratings; the other map's ratings never import.
        // This helper only reports the relation — sxIngestProfileFile
        // decides, because samples, reveal, pair merges, and the
        // remember-restore path each treat cross-map differently.
        // A payload with no skin tag is a legacy Sexcapades profile.
        function sxCheckSkinCompatibility(e) {
            const curSkin = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades").toLowerCase();
            if (!e || typeof e !== "object") return { currentSkin: curSkin, fileSkin: null, crossMap: false };
            const fileSkin = (typeof e.skin === "string" && e.skin.trim()) ? e.skin.trim().toLowerCase() : "sexcapades";
            return { currentSkin: curSkin, fileSkin: fileSkin, crossMap: fileSkin !== curSkin };
        }
        function sxIngestProfileFile(e, n = {}) {
            // Fail-safe restore (2026-12-20): a stored profile with a
            // missing/non-object ratings field is an empty profile,
            // not a restore failure. Normalize once at the door so
            // every migration below can assume an object.
            if (!e.ratings || "object" != typeof e.ratings || Array.isArray(e.ratings)) e.ratings = {};
            sxClearStatusToast();
            const i = ("string" == typeof e.profileName && e.profileName.trim() ? e.profileName : e.identity && "string" == typeof e.identity.defaultName ? e.identity.defaultName : "").trim().replace(/\s+/g, " ").slice(0, 40);
            if (!i) throw new Error("This profile file does not include a profile name.");
            const sxSkinInfo = sxCheckSkinCompatibility(e) || {};
            // Reveal authorization is an encounter commitment, never inferred
            // from a flag, profile selection or import alone. Static sender
            // agreement cannot be cryptographically verified.
            const reveal = e.blind === true;
            let revealIds = [], revealOp = null;
            if (reveal) {
                if (n.mergeIntoGroup) throw new Error("Reveal cannot load into a group profile. Import as a separate participant.");
                const group = sxActiveGroupRecord();
                const requested = Array.isArray(n.comparisonIds) ? n.comparisonIds : sxListLiveSelections();
                const source = requested.length ? requested : group?.sourceIds?.length ? group.sourceIds : [sxActiveProfileId()];
                revealIds = [...new Set(source.flatMap(id=>ft[id]?.kind==="group" ? ft[id].sourceIds || [] : [id]))].filter(id=>vt[id]);
                if (!revealIds.length) throw new Error("Reveal requires at least one existing participant and an agreed encounter.");
                revealOp = sxRevealOperation(n.revealOperation, group?.operation || group?.pairOp || (typeof sxTabsReg === "function" && sxTabsReg().stageOn ? sxcv.mode : null));
                if (!revealOp) throw new Error("Reveal operation unavailable.");
                const label = {cross:"Bow-tie / Communion",straight:"Common Ground",minus:"Circle Minus",full_arc:"Full Arc"}[revealOp];
                // One confirmation covers the selected operation, including
                // its divergence component. A changed cast/operation needs
                // a new confirmation. No background import may bypass this.
                if (n.quiet) throw new Error("Reveal requires an interactive encounter agreement.");
                const agreed = window.prompt("Reveal (local file filter) — selected: "+label+"\nCast: "+revealIds.map(id=>wt[id]||"Profile").concat(i).join(", ")+"\nThe file still contains its Veil-cleared ratings. This filter is not confidentiality.\nOnly if every participant has agreed to this cast, disclosure policy and operation, enter that operation (cross, straight, minus, full_arc). Cancel otherwise.", revealOp);
                if (agreed == null || agreed.trim() !== revealOp) throw new Error("Reveal cancelled: encounter agreement required.");
            }
            importTopicNames = e.topicNames && "object" == typeof e.topicNames ? e.topicNames : null;
            // Cross-map identity + same-ID dedupe (2026-12-16, Jason).
            // Runs after reveal authorization, before any rating is
            // read. Excluded, by design: reveal/blind (encounter
            // disclosure is not roster identity), samples/archetypes
            // (map material, not people), pair/group payloads, and
            // pair-tab merges. The remember-restore path
            // (opts.rememberRestore) is local persistence, not an
            // import: it restores the record on its own map with its
            // ratings, so it bypasses the cross-map branch — but a
            // same-ID record already loaded on that map still dedupes.
            const sxIsSamplePayload = !0 === e.sampleProfile || Boolean(e.archetype);
            const sxCrossMap = Boolean(sxSkinInfo.crossMap);
            if (!reveal && !sxIsSamplePayload && "group" !== e.pairKind && !(n && n.mergeIntoGroup)) {
                const sxIdentity = "function" == typeof sxIdentityFromPayload ? sxIdentityFromPayload(e) : null;
                const sxRestoreSkin = n && n.rememberRestore ? (sxSkinInfo.fileSkin || sxSkinInfo.currentSkin) : null;
                if (sxCrossMap && !sxRestoreSkin) {
                    // Identity only: sxCreateIdentityProfile reads no
                    // ratings, so the other map's ratings cannot ride
                    // in. Name/about/gender/pronouns prepopulate from
                    // the identity defaults (profileName/aboutMe are
                    // the other map's overrides and do not override
                    // the defaults here).
                    const sxCreatedId = sxCreateIdentityProfile(e, {
                        skin: sxSkinInfo.currentSkin,
                        select: n && void 0 !== n.select ? Boolean(n.select) : !(n && n.quiet)
                    });
                    if (!sxCreatedId) throw new Error("This profile file does not include a usable identity.");
                    sxCloseModalDialog(Sg);
                    if (!(n && n.quiet)) sxShowStatusToast(`${wt[sxCreatedId] || i} is on this map now with a fresh, empty profile — ratings from the other map were not imported.`, { persistent: !0 });
                    return sxCreatedId;
                }
                if (sxIdentity && sxIdentity.id) {
                    const sxExistingId = sxFindProfileByUuid(sxIdentity.id, { skin: sxRestoreSkin || sxSkinInfo.currentSkin });
                    if (sxExistingId) {
                        // Same ID, same map: select the existing record
                        // rather than duplicate it. Its ratings and
                        // per-map overrides stay exactly as they are;
                        // re-importing a file never silently overwrites
                        // local edits.
                        if (!(n && n.quiet) || (n && n.select)) sxSelectIdentityProfile(sxExistingId);
                        sxCloseModalDialog(Sg);
                        if (!(n && n.quiet)) sxShowStatusToast(`${wt[sxExistingId] || i} is already on this map — selected the existing profile instead of importing a duplicate.`, { persistent: !0 });
                        return sxExistingId;
                    }
                }
            } else if (sxCrossMap && !(n && n.rememberRestore)) {
                // Fail closed where identity creation would be wrong:
                // sample/archetype material and reveal stay on their
                // own map, and a pair merge never takes other-map
                // ratings.
                const sxSkinTitle = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : "Sexcapades";
                if (reveal) throw new Error("A blind/reveal profile from another map cannot be revealed here — reveal it on its own map, in the agreed encounter.");
                if (sxIsSamplePayload) throw new Error(`This sample is for the ${sxSkinTitle(sxSkinInfo.fileSkin)} map, not ${sxSkinTitle(sxSkinInfo.currentSkin)} — samples load on their own map.`);
                if (n && n.mergeIntoGroup) throw new Error("A profile from another map cannot be loaded into a pair here — its ratings belong to the other map. Import it as its own profile instead.");
                if ("group" === e.pairKind) throw new Error("A pair/group profile from another map cannot be imported here — its ratings belong to the other map.");
            }
            const a = {};
            e.importedChildren && "object" == typeof e.importedChildren && Object.values(e.importedChildren).forEach(e => {
                if (!e || "object" != typeof e) return;
                const t = sxCreateImportedTopic(a, e.label, e.parentId);
                if (!t || e.id !== t.id) throw new Error("This profile uses an unknown imported-topic ID.");
            });
            // LLM-proposed local topics in the file (Tiers 1+2):
            // importing someone else's local topic is opt-in per
            // topic. Declined topics' ratings park as dropped keys,
            // never silently absorbed. Quiet/restore imports keep
            // already-promoted topics without re-asking.
            const sxAcceptedLocalIds = [];
            if (Array.isArray(e.localTopics) && e.localTopics.length &&
                window.SX && typeof window.SX.sxRegisterRoomTopic === "function") {
                e.localTopics.forEach(t => {
                    const rec = window.SX.sxNormalizeLocalTopic ? window.SX.sxNormalizeLocalTopic(t) : null;
                    if (!rec) return;
                    const already = window.SX.sxIsPromotedLocalTopic && window.SX.sxIsPromotedLocalTopic(rec.id);
                    const accept = already || (n && n.quiet && n.rememberRestore) ||
                        (typeof window.confirm === "function" && window.confirm(
                            "This profile carries a local topic its owner kept in their own map: \u201c" +
                            rec.name + "\u201d — " + rec.question +
                            " Import it into your local skin too? Cancel leaves it out; its rating will not be absorbed."));
                    if (accept) {
                        window.SX.sxRegisterRoomTopic(rec);
                        if (window.SX.sxPromoteLocalTopic) window.SX.sxPromoteLocalTopic(rec.id, {});
                        sxAcceptedLocalIds.push(rec.id);
                    }
                });
            }
            const r = new Set([ ...Ke, ...Object.keys(a), ...sxAcceptedLocalIds ]);
            // F3(a): dropped/parked/retired bookkeeping lives in
            // importDropBookkeeping (above rk); noteDropped stays in
            // scope here for the section ingestions below.
            const { parked, dropped, retired, noteDropped } = importDropBookkeeping(e, r);
            // Pair-tab load (owner ruling, 2026-10-27): when the file
            // was chosen from a pair tab's Load menu, the load goes
            // INTO the active pair record - it never creates a
            // separate profile, never renames the pair, and never
            // touches its group record (the create path below deletes
            // ft for its fresh id; a merge must not). Ratings,
            // annotations, fantasy/tried flags, notes, and imported
            // children merge over the pair's existing data through
            // the same ingestion the create path uses. Merged values
            // are direct ratings written into the pair's computed
            // map: zt marks the pair dirty and sxMergeSaveNow then
            // saves the merged data to profile memory immediately
            // (split-center stage, 2026-10-27) - they do not wait on
            // the draft-autosave timer - and they survive
            // the session - but a later recompute (Rd, e.g. a
            // leniency change) rebuilds the pair from its source
            // profiles and replaces them, because the record cannot
            // distinguish merged values from computed ones.
            const sxMergeTarget = n && n.mergeIntoGroup && ft[n.mergeIntoGroup] && "group" === ft[n.mergeIntoGroup].kind && vt[n.mergeIntoGroup] ? n.mergeIntoGroup : null;
            if (sxMergeTarget) {
                const c = sxMergeTarget;
                // Switch-first-then-merge guard (load-target stage,
                // 2026-10-27): the merge enforces foreground = its
                // target itself, so the pressed-from rule holds even
                // if a future caller reaches this branch without the
                // Load menu's origin discipline.
                c !== Mt && sxLoadProfileMap(c);
                if (e.importedChildren && "object" == typeof e.importedChildren) {
                    const ma = Object.assign({}, at[c] || {});
                    Object.values(e.importedChildren).forEach(en => {
                        if (!en || "object" != typeof en) return;
                        const t = sxCreateImportedTopic(ma, en.label, en.parentId);
                        t && Ke.add(t.id);
                    }), at[c] = ma;
                }
                importProfileRatings(c, e), ingestProfileSections(c, e, noteDropped, !0), e.droppedKeys = parked.concat(dropped), droppedKeyRecords[c] = e.droppedKeys,
                sxPairLoadInto = null, sxCloseModalDialog(Sg), sxTouchProfile(c), sxMergeSaveNow(c), sxSel(c), sxSel(null, "dismiss"), sxRenderProfileTabs(), sxRequestMapPaint({
                    animate: !1,
                    forceRepaint: !0
                }), sxApplyMapFit(), n.quiet || sxShowStatusToast(`Loaded into ${wt[c]}: the file's ${Object.keys(e.ratings || {}).length} ratings merged with the pair's existing data.${dropped.length ? ` ${dropped.length} ${1 === dropped.length ? "entry was" : "entries were"} not loaded because their topic keys match no current topic.` : ""}`, {
                    persistent: !0
                });
                return c;
            }
            const o = function(e) {
                if (!sxFindProfileByName(e)) return e;
                let t = 2, n = "";
                do {
                    const i = ` (${t++})`;
                    n = e.slice(0, Math.max(1, 40 - i.length)).trimEnd() + i;
                } while (sxFindProfileByName(n));
                return n;
            }(i), c = sxAllocateProfileId(o);
            SX_PROFILE_RECORD_LISTS.forEach(e => e[c] = {}), wt[c] = o, profileUuids[c] = sxValidProfileUuid(e.identity && e.identity.id) ? String(e.identity.id).toLowerCase() : sxValidProfileUuid(e.profileUuid) ? String(e.profileUuid).toLowerCase() : makeProfileUuid(), sampleProfileFlags[c] = !0 === e.sampleProfile || Boolean(e.archetype), rt[c] = sxNormalizeGenders(null != e.gender ? e.gender : e.identity && e.identity.gender), pz[c] = String(null != e.pronouns ? e.pronouns : e.identity && e.identity.pronouns || "").trim().slice(0, 60),
            ot[c] = sxNormalizeOrientations(e.sexuality), st[c] = sxNormalizeRoles(e.roles || e.role), sxSelfLabels[c] = sxNormalizeSelfLabels(e.selfDeclaredLabels || e.selfLabels), lt[c] = sxNormalizeAgeText(e.age), ct[c] = sxNormalizeLocationText(e.location),
            dt[c] = sxSanitizePhotoRecords(e.photos), ut[c] = sxNormalizeContactRecord(e.contact), nt[c] = String(null != e.aboutMe ? e.aboutMe : e.identity && e.identity.defaultAbout || "").trim().slice(0, 1500),
            it[c] = String(e.termsOfService || "").trim().slice(0, 1500), vpt[c] = sxClampVeilLevel(null != e.veil ? e.veil : e.net),
            vht[c] = Boolean(null != e.veilEnabled ? e.veilEnabled : e.netEnabled), at[c] = a, gt[c] = e.loaderState && "object" == typeof e.loaderState ? e.loaderState : {},
            mt[c] = sxNormalizeTimers(e.completionTimes), delete ft[c], "group" === e.pairKind && (ft[c] = {
                kind: "group",
                pairOp: sxNormalizePairOp(e.pairOp)
            }), Object.keys(a).forEach(e => Ke.add(e)),
            /* Skin tag (2026-11-17): the skin this profile belongs to —
               the incoming file's own tag when it carries one (a Remember
               restore or a re-imported export), else the skin on screen
               right now. Jw() shows a tab only for the current skin
               (untagged = legacy, shows everywhere). */
            profileSkins[c] = "string" == typeof e.skin && e.skin ? e.skin : window.SX.SX_ACTIVE_SKIN || "sexcapades",
            sxProfileColor(c);
            // Identity defaults ride with the record (2026-12-16):
            // defaultName/defaultAbout from the payload identity when
            // carried, else this import's name/about become the
            // defaults. wt/nt above stay this map's overrides.
            profileIdentities[c] = {
                id: profileUuids[c],
                defaultName: sxCleanIdentityName(e.identity && e.identity.defaultName || i),
                defaultAbout: sxCleanIdentityAbout(e.identity && null != e.identity.defaultAbout ? e.identity.defaultAbout : nt[c]),
                gender: sxNormalizeGenders(e.identity && null != e.identity.gender ? e.identity.gender : rt[c]),
                pronouns: String(e.identity && null != e.identity.pronouns ? e.identity.pronouns : pz[c] || "").trim().slice(0, 60)
            };
            importProfileRatings(c, e), ingestProfileSections(c, e, noteDropped, !1), e.ratingSources && "object" == typeof e.ratingSources && Object.keys(e.ratingSources).forEach(k => {
                r.has(k) || noteDropped(k, "ratingSources", e.ratingSources[k]);
            });
            sxActualRestore(c, e, reveal);
            // Conversation history restore (2026-12-13 ruling): a
            // private Backup brings history back; a shared profile
            // brings fatigue only; reveal/blind and sample imports
            // receive neither (sxHistoryRestore fails closed).
            if ("function" == typeof sxHistoryRestore) sxHistoryRestore(c, e, reveal);
            const u = reveal ? sxBlindFilter(c, revealIds, revealOp) : null;
            if (reveal) { gt[c] = {}; mt[c] = {}; delete ft[c]; importTopicNames = null; }
            sxCloseModalDialog(Sg);
            const p = !reveal && Object.prototype.hasOwnProperty.call(e, "importAttention");
            !reveal && e.importAttention && "object" == typeof e.importAttention && [ "nodes", "newest" ].forEach(nm => {
                Array.isArray(e.importAttention[nm]) && e.importAttention[nm].forEach(id => {
                    if ("string" != typeof id || sxResolveNode(id) || a[id]) return;
                    noteDropped(id, "importAttention", id);
                });
            }), e.droppedKeys = reveal ? [] : parked.concat(dropped), droppedKeyRecords[c] = e.droppedKeys, n.quiet || reveal || !0 === e.sampleProfile || showImportResultDialog(o, Object.keys(vt[c]).length, dropped, retired);
            return (n.autoSelect ? sxAutoSelect(c) : sxClearSelectionColor(c)), sxLoadLanding(c, n), sxLandProfileOnMap(c, {
                ratings: vt[c],
                annotations: Qe[c],
                notes: tt[c],
                children: at[c]
            }, {
                noFlash: !0 === e.noFlash,
                hasAttentionState: p,
                attentionState: reveal ? null : e.importAttention
            }), (e.sampleProfile || e.archetype || sampleProfileFlags[c] ? sxClearProfileDirty(c) : (sxTouchProfile(c), sxMergeSaveNow(c))), (!reveal && sxAdoptDraftRatings(c)) && sxRequestMapPaint(), sxSetImportStatus(""), xg.textContent = "", n.quiet || (o !== i && sxShowStatusToast(`Imported as ${o}`),
            sxMissingDetailKeys(c).length && t.setTimeout(() => sxOpenProfileDetails(c), 0)), u && sxShowStatusToast(u.failed ? "Reveal comparison failed; no incoming topics were retained." : "Reveal kept "+u.kept+" qualifying incoming topics. The original static file is unchanged and still contains its Veil-cleared ratings.", {
                persistent: !0
            }), c;
        }
