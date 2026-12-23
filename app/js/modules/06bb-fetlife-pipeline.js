        // FetLife importer - FetLifeImporter pipeline module
        // (Refactor Step 2, Build 2026-10-18_0722.)
        //
        // The FetLife branch of yx.parse used to be one large inline
        // function. It is now four named stages plus a thin
        // orchestrator, with zero behavior change: same section and
        // direction tables, same qualifier edge cases, same warnings,
        // same category-hit (broadHits) tracking, same return shape.
        //
        //   parse(rawHtml)  - HTML extraction via px()/gx(), section
        //     splitting, subsection-scoped "View all" detection.
        //     Returns raw item records {section, dirDefault, rawText,
        //     lineNo} plus page metadata. (Only stage touching px/gx.)
        //   normalize(item) - pure, no DOM: splits the raw line into
        //     name + qualifier text, strips a trailing parenthetical
        //     qualifier off the name and merges it into the qualifier
        //     string (qualifier text is ck()-normalized: lowercased /
        //     trimmed; "as a top" / "as a bottom" resolve through the
        //     direction table in parse/rate). Returns {baseTerm,
        //     qualifier, rawName}.
        //   match(baseTerm, ctx) - pure lookup, no DOM: alias-map /
        //     pattern-fallback match via cx() (Step 1 alias structure
        //     untouched), resolution via pk(), category/subcategory
        //     hits recorded into ctx.broadHits. Returns {status,
        //     match, resolved} with status "matched" | "broad" |
        //     "unmapped".
        //   rate(normalized, matchResult, item, acc) - resolves the
        //     effective section (qualifier text first, then the
        //     item's section, default Into) and direction (qualifier,
        //     then the section's pending direction, then the match's
        //     own direction), then writes ratings / annotations /
        //     notes / flags into the accumulators.
        //   run(rawText) - orchestrator: parse → normalize → match →
        //     rate over the item list and assembles the exact result
        //     object the converter has always returned.
        //
        // Stage logging: each stage appends {stage, in, out,
        // examples} to FetLifeImporter.stageLog (reset per run);
        // set FetLifeImporter.DEBUG = true to also mirror entries to
        // console.debug.
        // ============================================================
        const FetLifeImporter = (() => {
            const SECTION_KINDS = {
                        into: {
                            kind: "into",
                            value: 100
                        },
                        interests: {
                            kind: "into",
                            value: 100
                        },
                        favorites: {
                            kind: "favorite",
                            value: null,
                            mark: "favorite"
                        },
                        favorite: {
                            kind: "favorite",
                            value: null,
                            mark: "favorite"
                        },
                        "curious about": {
                            kind: "curious",
                            value: 33
                        },
                        curious: {
                            kind: "curious",
                            value: 33
                        },
                        neutral: {
                            kind: "neutral",
                            value: null,
                            neutral: !0
                        },
                        "soft limits": {
                            kind: "soft",
                            value: null,
                            mark: "notinterested"
                        },
                        "soft limit": {
                            kind: "soft",
                            value: null,
                            mark: "notinterested"
                        },
                        "hard limits": {
                            kind: "hard",
                            value: null,
                            mark: "limit"
                        },
                        "hard limit": {
                            kind: "hard",
                            value: null,
                            mark: "limit"
                        },
                        "not into": {
                            kind: "not",
                            value: null,
                            mark: "notinterested"
                        },
                        "not interested": {
                            kind: "not",
                            value: null,
                            mark: "notinterested"
                        },
                        "fantasy only": {
                            kind: "fantasy",
                            value: null,
                            fantasy: !0
                        },
                        "already tried": {
                            kind: "tried",
                            value: null,
                            tried: !0
                        }
                    };
            const DIRECTION_KINDS = {
                        giving: {
                            direction: "give",
                            label: "giving"
                        },
                        "as a top": {
                            direction: "give",
                            label: "giving"
                        },
                        top: {
                            direction: "give",
                            label: "giving"
                        },
                        receiving: {
                            direction: "receive",
                            label: "receiving"
                        },
                        "as a bottom": {
                            direction: "receive",
                            label: "receiving"
                        },
                        bottom: {
                            direction: "receive",
                            label: "receiving"
                        },
                        both: {
                            direction: "both",
                            label: "giving and receiving"
                        },
                        switch: {
                            direction: "both",
                            label: "giving and receiving"
                        },
                        "giving and receiving": {
                            direction: "both",
                            label: "giving and receiving"
                        },
                        "giving receiving": {
                            direction: "both",
                            label: "giving and receiving"
                        },
                        "everything to do with it": {
                            direction: "both",
                            label: "everything to do with it",
                            everything: !0
                        },
                        watching: {
                            direction: null,
                            label: "watching"
                        },
                        wearing: {
                            direction: null,
                            label: "wearing"
                        },
                        "watching others wear": {
                            direction: null,
                            label: "watching others wear"
                        },
                        "watching others wearing": {
                            direction: null,
                            label: "watching others wear"
                        }
                    };
            const SKIP_TERMS = new Set([ "fetishes", "kinks", "fetish list", "kink list", "edit", "about", "activity", "interest", "role", "show more", "show less" ]);
            const PAGE_SECTIONS = [ "fetishes", "kinks", "about", "about me", "activity", "activity feed", "recent activity", "pictures", "photos", "videos", "events", "events attended", "writings", "journal entries", "posts", "relationships", "relationship status", "roles", "identity", "gender", "orientation", "pronouns", "groups", "places", "questions", "friends", "followers", "following", "looking for", "kinksters", "lists", "memberships", "wall", "status" ];
            const sectionFromQualifier = e => /\bhard limits?\b/.test(e) ? SECTION_KINDS["hard limit"] : /\bsoft limits?\b/.test(e) ? SECTION_KINDS["soft limit"] : /\b(?:not interested|not into|no)\b/.test(e) ? SECTION_KINDS["not into"] : /\bfantasy only\b/.test(e) ? SECTION_KINDS["fantasy only"] : /\balready tried\b/.test(e) ? SECTION_KINDS["already tried"] 
                : /\bneutral\b/.test(e) ? SECTION_KINDS.neutral : /\b(?:curious about|curious|maybe)\b/.test(e) ? SECTION_KINDS.curious : /\bfavorites?\b/.test(e) ? SECTION_KINDS.favorite : /\b(?:into|yes)\b/.test(e) ? SECTION_KINDS.into : null;
            const directionFromQualifier = e => /\beverything to do with it\b/.test(e) ? DIRECTION_KINDS["everything to do with it"] : /\bwatching others wear(?:ing)?\b/.test(e) ? DIRECTION_KINDS["watching others wear"] : /\bwatching\b/.test(e) ? DIRECTION_KINDS.watching : /\bwearing\b/.test(e) ? DIRECTION_KINDS.wearing : /\b(?:both|switch|giving and receiving|giving receiving)\b/.test(e) 
                ? DIRECTION_KINDS.both : /\b(?:giving|giver|top|topping|dominant|dom)\b/.test(e) ? DIRECTION_KINDS.giving : /\b(?:receiving|receiver|bottom|bottoming|submissive|sub)\b/.test(e) ? DIRECTION_KINDS.receiving : null;
            // Build 2026-10-18_1549 - watching / wearing qualifiers annotate
            // the topic (they never force a give/receive rating). The note
            // is worded with the topic's own specialized role labels where
            // the topic has them (Ge() labels - "admires" / "wears" /
            // "watches" and the like), falling back to the FetLife
            // qualifier's own words when it does not.
            const sxStance = (id, F) => {
                if (!F || null !== F.direction) return F ? F.label : "";
                const g = sxWidgetConfig(id);
                if (g.single) return F.label;
                if ("wearing" === F.label) return g.labels[1] && "receive" !== g.labels[1] ? g.labels[1] : F.label;
                if ("watching" === F.label || "watching others wear" === F.label) return g.labels[0] && "give" !== g.labels[0] ? g.labels[0] : F.label;
                return F.label;
            };
            const api = {
                DEBUG: !1,
                stageLog: []
            };
            function slog(stage, info) {
                api.stageLog.push(Object.assign({
                    stage: stage
                }, info)), api.DEBUG && console.debug(`[FetLifeImporter] ${stage}`, info);
            }
            function parse(rawHtml) {
                const extracted = sxFetishSectionFromPage(rawHtml), lines = sxLinesFromFetishPaste(extracted.text), items = [], viewAllSections = [];
                let section = null, sectionName = null, dirDefault = null;
                lines.forEach((e, t) => {
                    let s = e.replace(/ /g, " ").replace(/^[\s•·*]+|[\s•·*]+$/g, "").trim();
                    if (!s || /^[,;|]+$/.test(s)) return;
                    const f = sxNormalizeTermText(s), y = f.replace(/\s+\d+$/, "");
                    if (Object.prototype.hasOwnProperty.call(SECTION_KINDS, y)) return section = SECTION_KINDS[y], sectionName = y, void (dirDefault = null);
                    if (Object.prototype.hasOwnProperty.call(DIRECTION_KINDS, y)) return void (dirDefault = DIRECTION_KINDS[y]);
                    if (PAGE_SECTIONS.includes(y) || /^(?:latest\s+)?(?:pictures?|photos?|videos?|writings?)(?:\s*\(\d+\))?\s*:?$/.test(y)) return sectionName = null, void (dirDefault = null);
                    if (/^(?:view|show)\s+all(?:\s+fetishes?)?$/i.test(s) || /^view\s+all\b/i.test(s)) return void (sectionName && viewAllSections.push(sectionName));
                    if (SKIP_TERMS.has(f) || /^https?:\/\//i.test(s) || /^@?[a-z0-9_.-]+\s+on\s+fetlife$/i.test(s)) return;
                    items.push({
                        section: section,
                        dirDefault: dirDefault,
                        rawText: s,
                        lineNo: t + 1
                    });
                });
                return slog("parse", {
                    in: lines.length,
                    out: items.length,
                    examples: items.slice(0, 3).map(e => e.rawText)
                }), {
                    items: items,
                    viewAllSections: viewAllSections,
                    missingSection: extracted.missingSection,
                    sectionFound: extracted.sectionFound
                };
            }
            function normalize(item) {
                const s = item.rawText;
                let E = s.split(/\t+|\s*\|\s*|\s+[—–]\s+(?!\()/).map(e => e.trim()).filter(Boolean);
                if (1 === E.length) {
                    const e = s.match(/^(.+?):\s*(.+)$/);
                    e && /\b(?:into|curious|favorite|neutral|not interested|fantasy only|already tried|limit|giving|receiving|both|switch|top|bottom|watching|wearing|everything|yes|no|maybe)\b/i.test(e[2]) && (E = [ e[1], e[2] ]);
                }
                if (1 === E.length) {
                    const e = s.match(/\s+(?=(?:into|curious about|favorite|neutral|soft limits?|hard limits?|not interested|not into|fantasy only|already tried|everything to do with it|watching others wear(?:ing)?|watching|wearing|giving(?:\s*(?:and|&)\s*receiving)?|receiving|both|switch|top|bottom)\b)/i);
                    e && (E = [ s.slice(0, e.index), s.slice(e.index).trim() ]);
                }
                let A = (E.shift() || "").replace(/^[-*•·\d.)\s]+/, "").replace(/^(?:the|a|an)\s+/i, "").trim();
                let C = sxNormalizeTermText(E.join(" "));
                if (!A) return {
                    baseTerm: "",
                    qualifier: C,
                    rawName: A
                };
                const A0 = A, Aq = A.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
                if (Aq && Aq[1].trim()) {
                    const q = sxNormalizeTermText(Aq[2]);
                    q && /\b(?:giving|receiving|everything to do with it|watching|wearing|both|switch|top|bottom)\b/.test(q) && (A = Aq[1].trim(), 
                    C = (C ? C + " " : "") + q);
                }
                // Importer rework Part C: a LEADING parenthetical qualifier
                // ("(giving) Spanking", "(receiving) Flogging") carries the
                // same recoverable direction as the trailing form - mine it
                // into the qualifier string instead of dropping it. When the
                // parenthetical holds no direction word, the term is left
                // exactly as written (unrecoverable is stated by the match
                // warnings, never guessed).
                const AqLead = A.match(/^\(([^()]*)\)\s*(.+)$/);
                if (AqLead && AqLead[2].trim()) {
                    const q = sxNormalizeTermText(AqLead[1]);
                    q && /\b(?:giving|receiving|everything to do with it|watching|wearing|both|switch|top|bottom)\b/.test(q) && (A = AqLead[2].trim(), 
                    C = (C ? C + " " : "") + q);
                }
                return {
                    baseTerm: A,
                    qualifier: C,
                    rawName: A0
                };
            }
            function match(baseTerm, ctx) {
                const sxMR = sxImportMatchResolve(baseTerm, ctx.children, sxMatchPasteFetish);
                const M = sxMR.match;
                if (!M) return sxMR;
                const I = sxMR.resolved;
                if (!I) {
                    // Build 2026-10-18_1015: broadTerms is presentation-only
                    // tracking for the post-import summary dialog - the set
                    // of distinct FetLife terms that landed on each broad
                    // branch. broadHits recording below is unchanged.
                    if (M && M.id && (isCatId(M.id) || isSubId(M.id))) {
                        const bt = ctx.broadTerms || (ctx.broadTerms = {});
                        (bt[M.id] || (bt[M.id] = new Set)).add(baseTerm), ctx.broadHits.includes(M.id) || ctx.broadHits.push(M.id);
                    }
                    return {
                        status: "broad",
                        match: M,
                        resolved: null
                    };
                }
                if (!I.child && (isSubId(I.id) || isCatId(I.id))) {
                    const bt = ctx.broadTerms || (ctx.broadTerms = {});
                    (bt[I.id] || (bt[I.id] = new Set)).add(baseTerm), ctx.broadHits.includes(I.id) || ctx.broadHits.push(I.id);
                }
                return {
                    status: "matched",
                    match: M,
                    resolved: I
                };
            }
            function rate(normalized, matchResult, item, acc) {
                const A = normalized.baseTerm, C = normalized.qualifier, M = matchResult.match, I = matchResult.resolved, P = I.id, b = (e, n, i) => {
                    !Ke.has(e) && !isCatId(e) && !isSubId(e) && !acc.children[e] || (acc.ratings[e] || (acc.ratings[e] = {}), acc.ratings[e][n] = i);
                }, v = (e, t) => {
                    (Ke.has(e) || isCatId(e) || isSubId(e) || acc.children[e]) && t && (acc.notes[e] || (acc.notes[e] = []), acc.notes[e].includes(t) || acc.notes[e].push(t));
                }, L = sectionFromQualifier(C) || item.section || SECTION_KINDS.into, T = directionFromQualifier(C), F = T || item.dirDefault;
                let N = F ? F.direction : M.direction || "both", _ = L.value, D = L.mark || null;
                // Slug-gap fix: when P names no current topic (not a
                // canonical id in Ke, not a registered imported child),
                // every write below is declined or would be stored under
                // a dead key. Drop the hit loudly instead: record it on
                // acc.notApplied, name it in the warnings, and return !1
                // so run() excludes it from the matched / mapped counts
                // and no success line is rendered for it.
                if (!Ke.has(P) && !isCatId(P) && !isSubId(P) && !acc.children[P]) {
                    const droppedList = acc.notApplied || (acc.notApplied = []);
                    droppedList.some(e => e.term === A && e.target === P) || droppedList.push({
                        term: A,
                        target: P
                    }), acc.warnings.push(`Item ${item.lineNo}: “${A}” matched ${P}, which names no current topic, and was not applied.`);
                    return !1;
                }
                // Build 2026-10-18_1549 - "(everything to do with it)" carries
                // its own value by section instead of the section default:
                // 80 (4/5 positive) in Into, 33 (~1/3, deep yellow) in
                // Curious. On a single-slider topic it sets only that one
                // slider (stored under the "give" key, per Ge()); on a
                // dual-slider topic it sets both give and receive.
                const sxEverything = Boolean(F && F.everything), sxSingle = sxEverything && sxWidgetConfig(P).single;
                sxEverything && ("into" === L.kind ? _ = 80 : "curious" === L.kind && (_ = 33)), 
                "into" !== L.kind || "give" !== N && "receive" !== N || F && F.everything || (_ = 85), 
                "hard" === L.kind && (D = "limit", N = "both"), "soft" === L.kind && v(P, "Soft limit on FetLife"), 
                F && null === F.direction && v(P, `${"curious" === L.kind ? "Curious about" : "soft" === L.kind ? "Soft limit" : "hard" === L.kind ? "Hard limit" : "favorite" === L.kind ? "Favorite" : "Into"} on FetLife · ${sxStance(P, F)}`), 
                !Number.isFinite(_) || "give" !== N && "both" !== N || b(P, "give", _), !Number.isFinite(_) || "receive" !== N && "both" !== N || sxSingle || b(P, "receive", _), 
                ("limit" === D || "limit" !== acc.annotations[P] && D) && (acc.annotations[P] = D), L.neutral && (acc.neutralNodes[P] = !0), 
                L.fantasy && (acc.fantasyOnly[P] = !0), L.tried && (acc.alreadyTried[P] = !0), (D || L.neutral || L.fantasy || L.tried) && (acc.discreteNodes[P] = !0);
                const R = F && null === F.direction ? `annotation: ${F.label}` : sxEverything ? sxSingle ? "everything (single slider)" : "give + receive" : "both" === N ? "give + receive" : N, O = "into" === L.kind ? `into ${_}` : "curious" === L.kind ? sxEverything ? "curious 33" : "curious" : "soft" === L.kind ? "Not Interested (soft limit)" : "hard" === L.kind 
                    ? "Hard Limit" : "favorite" === L.kind ? "Favorite" : "neutral" === L.kind ? "Neutral" : "fantasy" === L.kind ? "Fantasy Only" : "tried" === L.kind ? "Already Tried" : "Not Interested";
                acc.mappings.push({
                    text: `${A} ⇒ ${sxNodePath(P)} · ${R} · ${O}`,
                    tertiary: !1
                }), I.suggestion && acc.suggestions.push({
                    name: I.suggestion.name,
                    parentId: P,
                    parentPath: sxNodePath(P),
                    section: L.kind,
                    direction: N,
                    value: _
                });
                return !0;
            }
            function run(rawText) {
                api.stageLog.length = 0;
                const acc = {
                    ratings: {},
                    annotations: {},
                    fantasyOnly: {},
                    alreadyTried: {},
                    neutralNodes: {},
                    discreteNodes: {},
                    notes: {},
                    children: {},
                    warnings: [],
                    unmappedFetishes: [],
                    bestFitNotes: [],
                    suggestions: [],
                    mappings: [],
                    notApplied: [],
                    broadHits: [],
                    broadTerms: {}
                };
                let mappedLines = 0, totalLines = 0;
                const parsed = parse(rawText), normExamples = [], matchExamples = [], rateExamples = [];
                let normCount = 0, matchedCount = 0, broadCount = 0, unmappedCount = 0, droppedCount = 0;
                parsed.missingSection && acc.warnings.push("No Fetishes section was found in this saved page, so nothing outside that section was scanned. The section isn't in this file: open the profile on FetLife, scroll to the Fetishes area and expand every subsection, then save the page again as 'Webpage, Single File' (.mhtml) — not 'HTML Only'. Or save the page at fetlife.com/<username>/profile/fetishes instead.");
                for (const item of parsed.items) {
                    const normalized = normalize(item);
                    if (!normalized.baseTerm) continue;
                    totalLines++, normCount++, normExamples.length < 3 && normExamples.push(`${normalized.rawName} → base “${normalized.baseTerm}” · qualifier “${normalized.qualifier}”`);
                    const matchResult = match(normalized.baseTerm, acc);
                    if ("unmapped" === matchResult.status) {
                        unmappedCount++, acc.unmappedFetishes.push({
                            fetish_name: normalized.rawName,
                            list_type: /\b(?:curious about|curious|maybe)\b/.test(normalized.qualifier) || item.section && "curious" === item.section.kind ? "curious" : "into"
                        }), acc.warnings.push(`Item ${item.lineNo}: “${normalized.rawName.slice(0, 70)}” was not recognized or has no matching topic.`);
                        continue;
                    }
                    if ("broad" === matchResult.status) {
                        broadCount++, acc.warnings.push(`Item ${item.lineNo}: “${normalized.rawName}” maps only to a broad branch, so it was skipped; rate its individual topics instead.`);
                        continue;
                    }
                    rate(normalized, matchResult, item, acc) ? (matchedCount++, mappedLines++, matchExamples.length < 3 && matchExamples.push(`${normalized.baseTerm} → ${matchResult.resolved.id}`), rateExamples.length < 3 && rateExamples.push(acc.mappings[acc.mappings.length - 1].text)) : droppedCount++;
                }
                if (slog("normalize", {
                    in: parsed.items.length,
                    out: normCount,
                    examples: normExamples
                }), slog("match", {
                    in: normCount,
                    out: matchedCount,
                    broad: broadCount,
                    unmapped: unmappedCount,
                    dropped: droppedCount,
                    examples: matchExamples
                }), slog("rate", {
                    in: matchedCount,
                    out: mappedLines,
                    examples: rateExamples
                }), parsed.viewAllSections.length) {
                    const e = [ ...new Set(parsed.viewAllSections) ].map(e => e.replace(/\b\w/g, e => e.toUpperCase())).join(" and ");
                    acc.warnings.unshift(`We found “View all” links in your saved page (${e}). Your FetLife profile shows more fetishes than what’s in this file — you’re only importing the truncated visible portion. Go back to FetLife, click all “View all” links in your Fetishes section, then save the page again for a complete import.`);
                }
                const previewNotes = parsed.sectionFound ? [ "Found the Fetishes section and ignored the rest of the saved profile page." ] : [];
                return {
                    ratings: acc.ratings,
                    annotations: acc.annotations,
                    fantasyOnly: acc.fantasyOnly,
                    alreadyTried: acc.alreadyTried,
                    neutralNodes: acc.neutralNodes,
                    discreteNodes: acc.discreteNodes,
                    notes: acc.notes,
                    children: acc.children,
                    mappedLines: mappedLines,
                    totalLines: totalLines,
                    warnings: acc.warnings,
                    unmappedFetishes: acc.unmappedFetishes,
                    bestFit: [ ...new Set(acc.bestFitNotes) ],
                    suggestions: acc.suggestions,
                    mappings: acc.mappings,
                    notApplied: acc.notApplied,
                    categoryHits: acc.broadHits,
                    categoryHitCounts: Object.fromEntries(Object.entries(acc.broadTerms).map(([e, t]) => [ e, t.size ])),
                    // Build 2026-10-18_1624 - the actual FetLife terms behind
                    // each broad-branch count, so the summary dialog's pills
                    // can list term → target instead of a bare number.
                    categoryHitTerms: Object.fromEntries(Object.entries(acc.broadTerms).map(([e, t]) => [ e, [ ...t ] ])),
                    previewNotes: previewNotes
                };
            }
            return api.parse = parse, api.normalize = normalize, api.match = match, api.rate = rate, api.run = run, api;
        })();

        // Build 2026-10-18_1015 - Post-FetLife-import summary dialog
        // (presentation layer only; no import logic lives here). Groups the
        // parse result's broad hits - the same deduped categoryHits list the
        // list view auto-expands from - into a Category → Subcategory tree
        // with the per-branch FetLife-term counts FetLifeImporter.match
        // recorded alongside (categoryHitCounts), and shows the tree in
        // #fetlifeBroadDialog over the list view the Load already opened.
        function showFetLifeBroadSummary(result) {
            const dlg = e.byId("fetlifeBroadDialog"), tree = e.byId("fetlifeBroadTree"), totalEl = e.byId("fetlifeBroadTotal");
            if (!dlg || !tree || !result) return;
            const hits = Array.isArray(result.categoryHits) ? [ ...new Set(result.categoryHits.filter(x => "string" == typeof x && (isCatId(x) || isSubId(x)))) ] : [];
            if (!hits.length) return;
            const counts = result.categoryHitCounts && "object" == typeof result.categoryHitCounts ? result.categoryHitCounts : {}, termLists = result.categoryHitTerms && "object" == typeof result.categoryHitTerms ? result.categoryHitTerms : {}, targetFor = id => {
                if (isCatId(id)) {
                    const c = h.find(c => catId(c.name) === id);
                    return (c ? c.name : id) + " (whole category)";
                }
                const s = sxFindSubcategoryNode(id);
                return s ? s.branch + " › " + s.label + " (subcategory)" : id;
            }, linesFor = id => (Array.isArray(termLists[id]) ? termLists[id] : []).map(term => ({
                term: term,
                target: targetFor(id)
            })), countFor = id => Math.max(linesFor(id).length, Math.max(1, Number(counts[id]) || 1)), byCat = new Map;
            hits.forEach(id => {
                if (isCatId(id)) {
                    const cat = h.find(c => catId(c.name) === id);
                    if (!cat) return;
                    const entry = byCat.get(cat.name) || { name: cat.name, direct: 0, directLines: [], subs: [] };
                    entry.direct += countFor(id), entry.directLines.push(...linesFor(id)), byCat.set(cat.name, entry);
                } else {
                    const sub = sxFindSubcategoryNode(id);
                    if (!sub) return;
                    const entry = byCat.get(sub.branch) || { name: sub.branch, direct: 0, directLines: [], subs: [] };
                    entry.subs.push({ name: sub.label, count: countFor(id), lines: linesFor(id) }), byCat.set(sub.branch, entry);
                }
            });
            if (!byCat.size) return;
            tree.textContent = "";
            let total = 0;
            // Build 2026-10-18_1624 - the count pill is now a button (when
            // the term list is known): its hover tooltip lists every
            // FetLife term behind the count as "Term → target", and
            // selecting it expands the same list inline under the row, so
            // a bare "1 term" can never be mistaken for a term that merely
            // passed through the branch on its way somewhere else.
            const mkRow = (label, count, lines, cls) => {
                const li = document.createElement("li");
                li.className = cls;
                const nm = document.createElement("span");
                nm.className = "fetlife-broad-name", nm.textContent = label;
                const badge = document.createElement(lines.length ? "button" : "span");
                badge.className = "fetlife-broad-count", badge.textContent = `${count} term${1 === count ? "" : "s"}`, li.append(nm, badge);
                if (lines.length) {
                    badge.type = "button", badge.title = lines.map(l => `${l.term} → ${l.target}`).join("\n"), 
                    badge.setAttribute("aria-expanded", "false"), badge.setAttribute("aria-label", `${count} FetLife term${1 === count ? "" : "s"}: ${lines.map(l => `${l.term} maps to ${l.target}`).join("; ")}. Activate to show or hide the list.`);
                    const detail = document.createElement("ul");
                    detail.className = "fetlife-broad-terms", detail.hidden = !0, lines.forEach(l => {
                        const d = document.createElement("li"), b = document.createElement("b");
                        b.textContent = l.term;
                        const a = document.createElement("span");
                        a.className = "fl-arrow", a.textContent = " → ";
                        const t = document.createElement("span");
                        t.textContent = l.target, d.append(b, a, t), detail.append(d);
                    }), li.append(detail), badge.addEventListener("click", () => {
                        detail.hidden = !detail.hidden, badge.setAttribute("aria-expanded", String(!detail.hidden));
                    });
                }
                return li;
            }, list = document.createElement("ul");
            list.className = "fetlife-broad-list", h.forEach(cat => {
                const entry = byCat.get(cat.name);
                if (!entry) return;
                const catTotal = entry.direct + entry.subs.reduce((a, s) => a + s.count, 0);
                total += catTotal;
                const catLines = entry.directLines.concat(entry.subs.reduce((a, s) => a.concat(s.lines), []));
                const li = mkRow(cat.name, catTotal, catLines, "fetlife-broad-cat");
                if (entry.direct || entry.subs.length) {
                    const subList = document.createElement("ul");
                    subList.className = "fetlife-broad-subs", entry.direct && subList.append(mkRow("The whole category", entry.direct, entry.directLines, "fetlife-broad-sub")), 
                    entry.subs.forEach(s => subList.append(mkRow(s.name, s.count, s.lines, "fetlife-broad-sub"))), li.append(subList);
                }
                list.append(li);
            }), tree.append(list), totalEl && (totalEl.textContent = `${total} FetLife term${1 === total ? "" : "s"} matched a broad area instead of a specific kink, so the rating was applied to that category or subcategory itself. ` +
                `Press “Rate the categories your kinks map to” and the list will show just ${1 === total ? "that area" : "those areas"}, most popular first and collapsed — ` +
                `expand one to rate its top topics. Each “N terms” pill lists the exact FetLife terms behind the count — ` +
                `hover it, or select it to expand the list — and shows where each term mapped.`);
            const closeBtn = e.byId("closeFetlifeBroad"), dismissBtn = e.byId("dismissFetlifeBroad");
            closeBtn && (closeBtn.onclick = () => sxCloseModalDialog(dlg)), dismissBtn && (dismissBtn.onclick = () => {
                sxCloseModalDialog(dlg), window.SX.sxFetLifeReview = new Set(hits), sxOutlineSortMode = "popularity";
                try {
                    Do.open ? sxRenderHotList() : location.hash = "#app/listview";
                } catch (e) { window.SX.sxErrLog("listview-open", e); }
            }), sxOpenModalDialog(dlg), 
            dismissBtn && requestAnimationFrame(() => dismissBtn.focus({ preventScroll: !0 }));
        }
