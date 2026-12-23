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
