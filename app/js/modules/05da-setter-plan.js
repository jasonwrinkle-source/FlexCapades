        /* 05da-setter-plan.js — Setter plan prompt builders
           (scene-setter verbatim split, 2026-12-22: plan,
           operation stance, zero-profile Setter, and Steward
           prompt parts). Option B (2026-12-07): these ride in the
           lazy Scribe pack (data-scribe.js) alongside 05b/05b2, so
           its synchronous helpers are never core load-stubs. Core
           Setter entry points gate on window.SX.sxLoadScribe()
           before composing (06d1 open/copy/download, 05-compat
           setterSetup + the Setter->Scribe bridge, 10e handlers). */
        const Au = new Map;
        function sxSceneCastPrefs(e) {
            const t = function(e) {
                return e.slice().sort().join("|");
            }(e);
            Au.has(t) || Au.set(t, {
                safewords: "",
                aftercare: Object.fromEntries(e.map(e => [ e, "" ])),
                length: "30",
                lengthUnit: "minutes",
                detail: "balanced",
                negotiationLength: "1",
                negotiationLengthUnit: "pages",
                operation: ""
            });
            const n = Au.get(t);
            return e.forEach(e => {
                Object.prototype.hasOwnProperty.call(n.aftercare, e) || (n.aftercare[e] = "");
            }), n;
        }
        function sxSceneNodeLabel(e, t) {
            const n = sxNodeRegistry[e] || sxNodeById(e) || (t || []).map(t => (at[t] || {})[e]).find(Boolean);
            return n ? n.label : e;
        }
        // Live-listening response form (2026-12-12, owner-ordered):
        // topic metadata for the Steward widgets. The Steward
        // room rides in the features pack and reaches bundle locals
        // only through window.SX, so label/question/poles are
        // resolved here where the registry lives.
        window.SX.sxStewardLiveTopicInfo = window.SX.sxCanonicalTopicInfo;
        // Topics named in a plan step's text, in mention order — the
        // fallback topic source when no encounter plan topic list is
        // stored (e.g. a guide queued straight into Session).
        function sxStewardLiveMatchTopics(text) {
            const hay = " " + String(text || "").toLowerCase() + " ";
            const hits = [];
            (typeof sxAllTopicIds === "function" ? sxAllTopicIds() : []).forEach(tid => {
                const info = window.SX.sxCanonicalTopicInfo(tid);
                if (!info || !info.label || info.label.length < 4) return;
                const atIdx = hay.indexOf(info.label.toLowerCase());
                if (atIdx >= 0) hits.push({ id: tid, at: atIdx });
            });
            hits.sort((a, b) => a.at - b.at);
            return hits.map(h => h.id);
        }
        window.SX.sxStewardLiveMatchTopics = sxStewardLiveMatchTopics;
        /* Sex research "why" (2026-11-28): the reasons behind an
           activity, from the skin topic's `research` field, for the
           negotiation document. Mirrors the Scribe's
           sxTopicResearchText but for Sex research keys (give /
           receive / self / pole keys) and returns a compact " Why: ..."
           suffix for an activity line. Only reasons are included, plus
           a real statistic (never the "No reliable statistic found"
           placeholder). Returns "" when the topic carries no research
           or nothing the cast holds, so topics without research add
           nothing and nothing is invented. */
        function sxSexResearchWhy(topicId, profileIds) {
            const research = (typeof window !== "undefined" && typeof window.SX.SX_RESEARCH_FOR_TOPIC === "function") ? window.SX.SX_RESEARCH_FOR_TOPIC(topicId) : null;
            if (!research || "object" !== typeof research) return "";
            const w = (typeof sxWidgetConfig === "function") ? sxWidgetConfig(topicId) : null;
            const seen = new Set(), keys = [];
            const addKey = k => { if (k && research[k] && !seen.has(k)) { seen.add(k); keys.push(k); } };
            if (research.self) addKey("self");
            (profileIds || []).forEach(pid => {
                let st = null;
                try { st = sxDecodeTopicStance(topicId, pid); } catch (err) { st = null; }
                if (!st) return;
                if (w && 1 === (w.keys || []).length && "line" === w.keys[0] && st.lineKnown) {
                    const v = Number(st.line) || 0, pk = w.poleKeys || [];
                    if (v > 20 && pk[2]) addKey(pk[2]);
                    else if (v < -20 && pk[0]) addKey(pk[0]);
                    else if (pk[1]) addKey(pk[1]);
                    return;
                }
                if (st.giveKnown && (Number(st.give) || 0) >= 20) addKey("give");
                if (st.receiveKnown && (Number(st.receive) || 0) >= 20) addKey("receive");
                if (w && Array.isArray(w.keys)) {
                    w.keys.filter(k => "give" !== k && "receive" !== k && "line" !== k).forEach(k => {
                        if (!st[k + "Known"]) return;
                        const v = Number(st[k]) || 0;
                        if (v > 20 || v < -35) addKey(k);
                    });
                }
            });
            if (!keys.length) return "";
            const keyList = (w && (w.poleKeys || w.keys)) || [], labels = (w && w.labels) || [];
            const parts = keys.map(k => {
                const r = research[k];
                let label;
                if ("give" === k) label = "Giving";
                else if ("receive" === k) label = "Receiving";
                else if ("self" === k) label = "Why this appeals";
                else {
                    const idx = keyList.indexOf(k);
                    label = (idx >= 0 && labels[idx]) || k;
                }
                let text = `${label} — Reasons: ${r.reasons}`;
                const stat = r.statistic ? String(r.statistic).trim() : "";
                if (stat && "No reliable statistic found." !== stat && !/^No reliable statistic/i.test(stat)) text += ` Statistic: ${stat}`;
                return text;
            });
            return ` Why: ${parts.join(" | ")}`;
        }
        function sxSceneNegotiationData(e, t = {}) {
            const sxCanon = e => {
                try {
                    return sxResolveTopicId(e);
                } catch (t) {
                    return e;
                }
            }, sxOwnUniverse = e => [ ...new Set([ ...sxAllTopicIds(), ...Object.keys(vt[e] || {}), ...Object.keys((Ye[e] || {}).ratings || {}) ]) ], sxDeepSets = [ ...new Set((Array.isArray(e) ? e : []).filter(e => vt[e])) ].map(e => {
                const t = new Set;
                return sxOwnUniverse(e).forEach(n => {
                    const i = sxDecodeTopicStance(n, e), a = Ye[e] ? sxNormalizeRating(Ye[e], n) : null;
                    (i.giveKnown && i.give <= -36 || i.receiveKnown && i.receive <= -36 || a && (a.giveKnown && a.give <= -36 || a.receiveKnown && a.receive <= -36)) && t.add(sxCanon(n));
                }), t;
            });
            const n = [ ...new Set((Array.isArray(e) ? e : []).filter(e => vt[e])) ], i = (() => {
                // W1A-3 (M2, usability Wave 1A, fix 2026-12-09): these names
                // are joined with " + " into the Setter heading
                // (#negotiationProfiles) and the guide/panel headings, so
                // first-word forms must never collapse distinct names
                // sharing a first word ("The Forever GM" + "The Rules
                // Lawyer" -> "The + The"). Expand any first-word form
                // that collides within the cast to the full name, matching
                // sxCollisionAwareCastText (05-compatibility.js). The full
                // name keeps the "profile 1" -> "Jason" special case.
                const firsts = n.map(e => sxCastNameText(e)), counts = {};
                firsts.forEach(f => { counts[f] = (counts[f] || 0) + 1; });
                return n.map((e, t) => {
                    if (counts[firsts[t]] < 2) return firsts[t];
                    const full = String(wt[e] || "").trim();
                    return (/^profile\s*1$/i.test(full) ? "Jason" : full) || firsts[t];
                });
            })(), a = new Set(sxAllTopicIds().filter(e => n.some(t => sxIsLimitOrUninterested(e, t)))), r = new Set(t.excludeFantasy ? sxAllTopicIds().filter(e => n.some(t => sxIsFantasyOnly(e, t))) : []), o = new Set([ ...a, ...r ]), s = n.map(e => sxHardLimitLines([ e ])), l = n.map(e => [ ...new Set([ ...new Set(sxOwnUniverse(e).map(e => sxCanon(e))) ].filter(n => !(t.hideExcludedNames && o.has(n))).filter(t => sxDeepSets[n.indexOf(e)].has(t)).map(e => sxSceneNodeLabel(e, n)).sort()) ]), c = [];
            sxAllTopicIds().forEach(e => {
                a.has(e) || t.excludeFantasy && r.has(e) || sxAllUnorderedPairs(n).forEach(([t, a]) => {
                    const r = n.indexOf(t), o = n.indexOf(a), s = sxDecodeTopicStance(e, t), l = sxDecodeTopicStance(e, a), d = [];
                    s.giveKnown && l.receiveKnown && s.give >= 36 && l.receive <= -36 && d.push(`${i[r]} gives / ${i[o]} receives`), 
                    s.receiveKnown && l.giveKnown && s.receive >= 36 && l.give <= -36 && d.push(`${i[r]} receives / ${i[o]} gives`), 
                    l.giveKnown && s.receiveKnown && l.give >= 36 && s.receive <= -36 && d.push(`${i[o]} gives / ${i[r]} receives`), 
                    l.receiveKnown && s.giveKnown && l.receive >= 36 && s.give <= -36 && d.push(`${i[o]} receives / ${i[r]} gives`), 
                    d.length && c.push(`${sxSceneNodeLabel(e, n)} — ${d.join("; ")}${sxSexResearchWhy(e, n)}`);
                });
            });
            const sxSettings = Object.fromEntries(n.map(id => [ id, { heat: sxHeatFor(id), veil: sxVeilFor(id) } ])), d = n.length > 2 ? sxMultiMatchData(n, sxSettings) : sxCastMatchData(n[0], n[1], sxSettings), sxTeasers = function() {
                const seen = new Set, out = [];
                const line = rec => {
                    const dets = rec.teaserDetail && rec.teaserDetail.length ? rec.teaserDetail : rec.teaserFor.map(o => ({ owner: o, partner: "", heat: 0, flanks: [] }));
                    return dets.map(d => {
                        let s = `${d.owner} marked this Not Interested`;
                        if (d.heat > 0 && d.flanks && d.flanks.length) {
                            const ft = d.flanks.map(f => `${f.dir}${d.heat >= 34 ? ` (${"strong" === f.stance ? "strong" : "curious"}${d.heat >= 67 && null != f.rating ? `, ${Math.round(f.rating)}` : ""})` : ""}`).join(" and ");
                            s += 100 === d.heat ? `, at full ${sxTerm("heatMax")} heat (+100) ${d.partner} is offering more of themselves: ${d.partner} wants to ${ft}` : `; at the current Heat (+${d.heat}) it is teaser-eligible only: ${d.partner} wants to ${ft}`;
                        } else s += "; at the current Heat it is teaser-eligible only";
                        return s;
                    }).join("; ");
                };
                const take = rec => {
                    if (!rec || !rec.teaserFor || !rec.teaserFor.length || seen.has(rec.id)) return;
                    if (n.some(t => sxIsFantasyOnly(rec.id, t))) return;
                    seen.add(rec.id), out.push(`${rec.label} — ${line(rec)} — a soft no being revisited, never a match. Surface it solely as a flagged conversation point with an easy opt-out.`);
                };
                if (2 === n.length) {
                    const pair = sxPairByIds(n[0], n[1], sxSettings);
                    pair && pair.topics.forEach(take);
                } else if (n.length > 2) sxGroupCompute(n.map(x => sxProfileById(x)), {
                    heat: n.map(id => sxSettings[id].heat),
                    veil: n.map(id => sxSettings[id].veil)
                }).pairs.forEach(pr => pr.topics.forEach(take));
                return out.sort((x, y) => x.localeCompare(y));
            }(), sxFirstName = Object.fromEntries(n.map((e, t) => [ wt[e] || "", i[t] ])), sxDirOf = e => {
                const t = e.route ? [ e.route ] : e.routes && e.routes.length ? e.routes : [];
                return [ ...new Set(t.map(e => `${sxFirstName[e.giver] || e.giver} gives → ${sxFirstName[e.receiver] || e.receiver} receives`)) ].join("; ");
            }, sxIsFantasy = e => Boolean(e.fantasyOnly) || n.some(t => sxIsFantasyOnly(e.id, t)), sxRedFor = e => n.map((t, a) => sxDeepSets[a] && sxDeepSets[a].has(sxCanon(e.id)) ? i[a] : "").filter(Boolean), sxLineOf = e => {
                const t = sxDirOf(e), a = sxRedFor(e);
                return `${e.label}${t ? ` — ${t}` : ""}${a.length ? ` — red/no for ${a.join(" and ")}` : ""}${sxSexResearchWhy(e.id, n)}`;
            }, u = e => e.filter(e => !o.has(e.id) && !sxIsFantasy(e)).map(sxLineOf), sxFantasySeen = new Set, sxFantasyOf = e => e.filter(e => !o.has(e.id) && sxIsFantasy(e) && !sxFantasySeen.has(e.id) && sxFantasySeen.add(e.id)).map(e => `☁ ${sxLineOf(e)}`), p = sxSceneCastPrefs(n), h = n.map(e => function(e, t, n = new Set) {
                return sxAllTopicIds().filter(t => {
                    const i = sxNodeRegistry[t] || sxNodeById(t);
                    if (!i || "Connection & aftercare" !== i.branch || sxIsLimitOrUninterested(t, e) || n.has(t)) return !1;
                    const a = sxDecodeTopicStance(t, e);
                    return "favorite" === Qe[e]?.[t] || a.giveKnown && a.give > 35 || a.receiveKnown && a.receive > 35;
                }).map(n => {
                    const i = sxDecodeTopicStance(n, e);
                    return `${sxSceneNodeLabel(n, t)}${sxRatingProseText(i, n) ? ` — ${sxRatingProseText(i, n)}` : ""}${sxSexResearchWhy(n, [e])}`;
                }).sort();
            }(e, n, t.hideExcludedNames ? o : new Set));
            return {
                ids: n,
                names: i,
                limits: s,
                reds: l,
                discuss: c,
                warmup: u(d.warmup),
                main: u(d.escalation.concat(d.peak)),
                aftercare: u(d.aftercare),
                fantasy: sxFantasyOf([ ...d.warmup, ...d.escalation, ...d.peak, ...d.aftercare ]),
                teasers: sxTeasers,
                ratedAftercare: h,
                safewords: String(p.safewords || "").trim(),
                aftercareNeeds: n.map(e => String(p.aftercare[e] || "").trim()),
                excluded: sxHardLimitLines(n),
                terms: n.map(e => String(it[e] || "").trim()),
                mutuals: n.length > 1 ? sxAllTopicIds().filter(e => sxDeepSets.every(t => t.has(e))).map(e => sxSceneNodeLabel(e, n)).sort() : []
            };
        }
        function sxListItemMarkup(e, t) {
            return e.length ? e.map(e => `<li>${sxEscapeHtmlText(e)}</li>`).join("") : `<li>${sxEscapeHtmlText(t)}</li>`;
        }
        function sxTermsBlock(e, t, a) {
            const n = e.map((e, n) => {
                const i = String(it[e] || "").trim();
                return i ? `${t[n]}: "${i}"` : "";
            }).filter(Boolean);
            return n.length ? [ a && a.flavor ? "TERMS — IN THEIR OWN WORDS (each person's stated terms, quoted verbatim as flavor and character context for the writing; let them color voice, motivation, and texture — they are not the binding layer here):" : "TERMS — BINDING (quoted law, do not interpret or soften):", ...n ].join(" ") : "";
        }
        function sxAboutBlock(e, t) {
            // E8: About Me reaches the Scribe prompt only - per-profile,
            // attributed by name, framed as the person's own words /
            // profile context. Never binding: the binding layer stays
            // marks and Terms only. Empty About yields no section.
            const n = e.map((e, n) => {
                const i = String(nt[e] || "").trim();
                return i ? `ABOUT ${t[n]} (their own words):\n${i}` : "";
            }).filter(Boolean);
            return n.length ? [ "PROFILE CONTEXT — IN THEIR OWN WORDS (background color for voice and character only; not binding limits and not checklist data — the binding layer is marks and Terms only):", ...n ].join("\n\n") : "";
        }
        function sxAgeBlock(e, t) {
            // Age context-on-tap: fires only when ageplay is in play -
            // the ageplayer role on any cast profile. All participants
            // are adults; the ages below are ageplay framing context for
            // the writers only. This is the only prompt-side reader of lt;
            // age never reaches matching, eligibility, or any boundary.
            if (!e.some(e => sxNormalizeRoles(st[e]).includes("ageplayer"))) return "";
            const n = e.map((e, n) => {
                const i = String(lt[e] || "").trim();
                return i ? `${t[n]}: age ${i}` : "";
            }).filter(Boolean);
            return n.length ? [ "AGE CONTEXT — AGEPLAY FRAMING ONLY (all participants are adults; these chronological ages are supplied solely as ageplay framing context for the writers — they do not affect matching, eligibility, or any boundary):", ...n ].join(" ") : "";
        }
        function sxRolesBlock(e, t) {
            const n = e.map((e, n) => {
                const i = sxRoleLabelsText(st[e], ", ");
                return i ? `${t[n]}: roles: ${i}` : "";
            }).filter(Boolean);
            return n.length ? [ "CAST — ROLES (identity language):", ...n ].join(" ") : "";
        }
        function sxCastBlock(e, t) {
            const n = e.map((e, n) => {
                const i = sxNormalizeGenders(rt[e]), a = sxNormalizeOrientations(ot[e]), r = String(pz[e] || "").trim();
                return `${t[n]}: gender: ${i.length ? sxGenderLabelsText(i, " and ") : "unspecified"}; orientation: ${a.length ? sxOrientationLabelsText(a, " and ") : "unspecified"}. Pronouns for ${t[n]}: ${sxPronounText(e)}. Do not infer anatomy from gender labels. Gender, orientation, and roles guide identity and partner-gender choices only.`;
            }).filter(Boolean);
            return n.length ? [ "CAST — GENDER, ORIENTATION & PRONOUNS (identity language):", ...n ].join(" ") : "";
        }
        function sxWriterStamp(ids) {
            // E6 stamp: every writer output names the live session compare
            // settings - mode, and each cast profile's Heat (zone + signed
            // value) and Veil - read from the same session state the
            // Compare panel reads (sxcv / sxHeatFor / sxVeilFor).
            const names = ids.map(id => sxCastNameText(id)), heat = ids.map((id, i) => {
                const v = sxHeatFor(id);
                return `${names[i]} ${sxHeatZone(v)} ${v > 0 ? "+" + v : v}`;
            }), veil = ids.map((id, i) => `${names[i]} ${sxVeilFor(id)}`);
            return `COMPARE SETTINGS — Mode: ${"play" === sxcv.mode ? sxTerm("playMode") : sxTerm("conversationMode")} · Heat: ${heat.join(" · ")} · Veil: ${veil.join(" · ")}`;
        }
        // The one Compare settings block (Jason, 2026-12-20 symmetry
        // audit): the read-only stamp — mode plus each profile's
        // Heat and Veil — rendered identically in the discussion
        // panel, the map-talk panel and the play panel. It is a
        // stamp, not controls; the controls disclosure at the top
        // of Setter is "Details, lengths & phases" so the two no
        // longer share a name.
        function sxCompareSettingsBlockHtml(ids) {
            return `<details class="guide-block" data-help="view-setter-compare-settings"><summary><h4 style="display:inline;">Compare settings</h4></summary><p class="sx-stamp">${sxEscapeHtmlText(sxWriterStamp(ids))}</p></details>`;
        }
        // Shared plain-text lines for the BINDING surfaces only
        // (refactor F11): the per-person binding Terms line and the
        // stated-aftercare-needs line are byte-identical in Lu()'s
        // negotiation checklist and in sxStoreNegotiationGuide()'s
        // guide document - same text, same per-person inputs - so
        // both render through these two helpers. The promise stays
        // explicit at each call site: these helpers format BINDING
        // lines only. Scribe's flavor rendering is a different
        // promise and does not use them (sxTermsBlock with
        // { flavor: true } at the Scribe call sites); Lu()'s
        // hideTerms guard likewise stays at the Lu() call site,
        // not inside the helper.
        function sxBindingTermsLine(terms) {
            return `- Terms (binding): "${terms}"`;
        }
        function sxStatedAftercareLine(needs) {
            return `- ${needs}`;
        }
        // Binding vs flavor (refactor F11 - read before "deduplicating"
        // the per-person terms/aftercare lines): Scribe's sxTermsBlock
        // renders a person's Terms as FLAVOR - character context for a
        // story or guide prompt, explicitly non-binding (its flavor
        // parameter says so). Setter's per-person lines in Lu()
        // below and in sxStoreNegotiationGuide() are the BINDING layer:
        // the negotiation checklist and guide document a partner is
        // held to, where Terms sit alongside the marker lists. The two
        // renderings intentionally differ in wording, punctuation, and
        // empty-state lines (e.g. "- None marked" in the checklist vs
        // "- None marked." in the guide document), so the surrounding
        // renderings are NOT merged - merging them would change
        // shipped bytes and blur the promise each surface makes. What
        // IS shared safely is the block level: sxTermsBlock /
        // sxAboutBlock / sxAgeBlock / sxRolesBlock / sxCastBlock feed
        // both Scribe's prompt and Setter's documents (via Fu /
        // sxStoreNegotiationGuide), and that sharing stays. Two
        // single lines are also shared, via the helpers directly
        // above: the binding Terms line and the stated-aftercare
        // line are byte-identical between the checklist and the
        // guide document (both binding surfaces, same per-person
        // inputs). Deliberately left unshared: the limits/reds lists
        // and their empty states (punctuation differs, above);
        // Lu()'s aftercare fallback chain - stated needs, else rated
        // aftercare lines, else the not-filled-out line - because
        // the guide document renders rated aftercare in its own
        // tier-gated section instead; and the on-screen checklist
        // panel's HTML terms line, which carries no "- " prefix
        // because Pu() wraps it in an <li>.
        function sxNegotiationChecklistText(e, t = {}) {
            const n = [ sxWriterStamp(e.ids), `NEGOTIATION CHECKLIST DATA — BINDING — ${e.names.join(" + ")}` ], i = Boolean(t.hideExcluded), sxNoTerms = Boolean(t.hideTerms);
            return e.names.forEach((t, a) => {
                const r = [ ...(i ? e.limits[a].length ? [ `- ${e.limits[a].length} ${sxIsVanillaSkin() ? "red-line-excluded" : "hard-excluded"} ${1 === e.limits[a].length ? "topic is" : "topics are"} omitted; names intentionally absent.` ] : [] : e.limits[a].map(e => `- ${e}`)), ...(e.terms && e.terms[a] && !sxNoTerms ? [ sxBindingTermsLine(e.terms[a]) ] : []) ];
                r.length || r.push("- None marked"), n.push("", `${t} — ${sxMarkHeading("limit")}`, ...r, `${t} — RED TOPICS`, ...e.reds[a].length ? e.reds[a].map(e => `- ${e}`) : [ "- None rated red" ], `${t} — STATED AFTERCARE NEEDS`, ...e.aftercareNeeds[a] ? [ sxStatedAftercareLine(e.aftercareNeeds[a]) ] : e.ratedAftercare[a].length ? e.ratedAftercare[a].map(e => `- ${e}`) : [ "- Not filled out; agree before play." ]);
            }), n.push("", "MUTUAL EXCLUSIONS — BOTH PARTNERS RATED DEEP-RED", ...e.mutuals && e.mutuals.length ? e.mutuals.map(e => `- ${e}`) : [ "- None — no topic is rated deep-red by both partners." ]), n.push("", "DISCUSS FIRST — GREEN / RED CLASHES", ...e.discuss.length ? e.discuss.map(e => `- ${e}`) : [ "- No green-versus-red clashes found." ], "", "SAFEWORDS + STOP SIGNALS", `- ${e.safewords || "Not filled out; choose verbal safewords and a nonverbal stop signal before play."}`, "", "OTHER BEFORE-PLAY CHECKS", "- Agree what “pause” means and who may call it.", "- Confirm intensity, pacing, injuries, medication, allergies, and supplies."), 
            n.join(" ");
        }
        function sxPlayGuideSourceText(e) {
            return [ "STORY GUIDE DATA — SOURCE MATERIAL", "Warm-up", ...e.warmup.length ? e.warmup.map(e => `- ${e}`) : [ "- Agree on a gentle start together." ], "Main play", ...e.main.length ? e.main.map(e => `- ${e}`) : [ "- No shared green/green main-play topic is recorded." ], "Aftercare ideas from rated profiles", ...e.aftercare.length ? e.aftercare.map(e => `- ${e}`) : [ "- No shared aftercare topic is recorded." ], ...(e.fantasy && e.fantasy.length ? [ `${sxMarkLabel("fantasyonly").label} — excluded from practical ${sxIsVanillaSkin() ? "plans" : "play"}`, ...e.fantasy.map(e => `- ${e}`) ] : []), ...(e.teasers && e.teasers.length ? [ "Teasers — soft no revisited at the current Heat (flagged; teaser-eligible only, never a match)", ...e.teasers.map(e => `- ${e}`) ] : []) ].join(" ");
        }
        function sxNegotiationLengthSpec(t) {
            const raw = String(t.negotiationLength || "1").trim().replace(/[–—]/g, "-"), unit = [ "words", "paragraphs", "pages", "minutes", "chapters" ].includes(String(t.negotiationLengthUnit || "")) ? String(t.negotiationLengthUnit) : "pages", m = raw.match(/(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?/), first = m ? Number(m[1]) : 1, labelNum = m ? m[2] ? `${m[1]}–${m[2]}` : `${m[1]}` : "1", pages = "words" === unit ? first / 500 : "paragraphs" === unit ? first / 5 : "minutes" === unit ? first * 140 / 500 : first, tier = pages <= 1 ? "compact" : pages <= 3 ? "standard" : "full", mod = sxSetterIsModeration();
            return {
                label: `${labelNum} ${unitWord(labelNum, unit)}`,
                tier: tier,
                pages: pages,
                // The moderation tier labels name the shared-ground
                // detail instead of the rated-aftercare detail - there
                // is no aftercare on a stance map.
                tierLabel: "compact" === tier ? "compact (full per-topic detail folded)" : "standard" === tier ? (mod ? "standard (shared-ground detail included)" : "standard (rated-aftercare detail included)") : (mod ? "full (shared-ground detail and per-topic appendix included)" : "full (rated-aftercare detail and per-topic appendix included)")
            };
        }
        function sxStoreNegotiationGuide(g) {
            const st = sxSceneCastPrefs(g.ids), sp = sxNegotiationLengthSpec(st), list = (items, empty) => items && items.length ? items.map(x => `- ${x}`) : [ `- ${empty}` ], L = [ "NEGOTIATION GUIDE", g.names.join(" + "), sxWriterStamp(g.ids), `Target length: ${sp.label} · Detail: ${sp.tierLabel}`, "This document records the completed negotiation checklist as the agreement itself. A hypermap match is not consent." ], roles = sxRolesBlock(g.ids, g.names), cast = sxCastBlock(g.ids, g.names), termsBlock = sxTermsBlock(g.ids, g.names), hardExcluded = [ ...new Set((g.excluded || []).concat(g.mutuals || [])) ];
            roles && L.push("", roles), cast && L.push("", cast), g.names.forEach((name, idx) => {
                L.push("", `${name} — ${sxMarkHeading("limit")}`, ...list(g.limits[idx], "None marked."));
                g.terms && g.terms[idx] && L.push(sxBindingTermsLine(g.terms[idx]));
                L.push("", `${name} — RED TOPICS`, ...list(g.reds[idx], "None rated red."));
            }), L.push("", "MUTUAL EXCLUSIONS — BOTH PARTNERS RATED DEEP-RED", ...list(g.mutuals, "None — no topic is rated deep-red by both partners.")), L.push("", "DISCUSS FIRST — GREEN / RED CLASHES", ...list(g.discuss, "No green-versus-red clashes found.")), L.push("", "SAFEWORDS + STOP SIGNALS", ...list(g.safewords ? [ g.safewords ] : [], "Not filled out; choose verbal safewords and a nonverbal stop signal before play.")), L.push("", "AFTERCARE"), g.names.forEach((name, idx) => {
                L.push("", `${name} — STATED AFTERCARE NEEDS`, ...(g.aftercareNeeds[idx] ? [ sxStatedAftercareLine(g.aftercareNeeds[idx]) ] : list([], "Not filled out; agree before play.")));
            }), L.push("", sxIsVanillaSkin() ? "RED-LINE-EXCLUDED NOTICE" : "HARD-EXCLUDED NOTICE", `The topics below are ${sxIsVanillaSkin() ? "red-line-excluded" : "hard-excluded"}: outside this agreement and outside any scene guide generated from it.`, ...list(hardExcluded, "None marked.")), g.terms && g.terms.some(Boolean) && L.push(`- ${sxIsVanillaSkin() ? "Red lines" : "Limits"} named in a profile’s Terms also apply, exactly as quoted in this guide.`), termsBlock && L.push("", termsBlock), L.push("", "BEFORE-PLAY CHECKS"), "compact" === sp.tier ? L.push("- Confirm the meaning of “pause”, intensity and pacing, injuries, medication, allergies, and supplies before play.") : L.push("- Agree what “pause” means and who may call it.", "- Confirm intensity, pacing, injuries, medication, allergies, and supplies."), "compact" === sp.tier ? L.push("", "PER-TOPIC DETAIL — FOLDED AT THIS LENGTH", `- Rated aftercare preferences: ${g.names.map((name, idx) => `${name} ${g.ratedAftercare[idx].length} recorded`).join("; ")}.`, `- Topic detail folded: ${g.warmup.length} warm-up, ${g.main.length} main-play, and ${g.aftercare.length} aftercare ideas are recorded; ${sxMarkLabel("fantasyonly").label.toLowerCase().replace(" ", "-")} and teaser entries stay labelled in the full setting.`) : (L.push("", "PER-TOPIC DETAIL — RATED AFTERCARE PREFERENCES"), g.names.forEach((name, idx) => {
                L.push("", `${name} — RATED AFTERCARE PREFERENCES`, ...list(g.ratedAftercare[idx], "None recorded."));
            })), "full" === sp.tier && (L.push("", "APPENDIX — PER-TOPIC DETAIL", "", "Warm-up", ...list(g.warmup, "Agree on a gentle start together."), "", "Main play", ...list(g.main, "No shared green/green main-play topic is recorded."), "", "Aftercare ideas from rated profiles", ...list(g.aftercare, "No shared aftercare topic is recorded."), "", `${sxMarkLabel("fantasyonly").label} — excluded from practical ${sxIsVanillaSkin() ? "plans" : "play"}`, ...list(g.fantasy, `No ${sxMarkLabel("fantasyonly").label.toLowerCase().replace(" ", "-")} topics are in the shared pool.`), "", "Teasers — soft no revisited at the current Heat (flagged; teaser-eligible only, never a match)", ...list(g.teasers, "No soft-no topics are teaser-eligible at the current settings."))), L.push("", "End of negotiation guide.");
            const doc = L.join("\n"), panel = e.byId("negotiationPanel");
            return panel && (panel.dataset.negotiationGuide = doc, panel.dataset.negotiationLength = sp.label, panel.dataset.negotiationDetail = sp.tier), doc;
        }
        // Setter shared handler pieces (refactor F3): the full
        // story-guide prompt text (stored copy document plus the phase
        // and details sections), and the freshness step every
        // negotiation handler starts with - read the dialog's
        // participant ids and re-render the stored documents when a
        // pair is selected.
        // Setter operations (2026-11-29, Jason's ruling): the Setter
        // mirrors Scribe's four operations. The operation shapes the
        // AI conversation guides (framing + timed-plan format); the
        // deterministic negotiation guide document is the record and
        // stays invariant. Defaults preserve the historical frames -
        // play genre runs Communion, moderation runs Circle Minus - so a
        // cast that never touches the chooser gets byte-identical
        // prompts: the framing section is only added, and the format
        // only swapped, for a non-default operation.
        function sxSetterOperationDefault() {
            return sxSetterIsModeration() ? "minus" : "cross";
        }

        // Setter purposes (2026-12-18, Jason's ruling): most maps
        // have one purpose; Quest, Sex, Fores and Dance each carry
        // a second setting the same topics serve, and a purpose
        // selector in Setter switches the prompt framing. The
        // default purpose adds nothing, so untouched casts keep
        // byte-identical prompts (same discipline as operations).
        // Third purposes assessed: Quest stays session zero / campaign guide (one-shot is campaign at a shorter length, removed 2026-12-18), Sex aftercare
        // debrief, Sex private reflection and Dance teaching each
        // demand a genuinely different prompt, so they are in;
        // Fores sermon prep
        // collapses into propagating, so it is not a third purpose.
        const SX_SETTER_PURPOSES = {
            questcapades: [
                { id: "off", label: "Off", prompt: "" },
                { id: "campaign", label: "Campaign guide", prompt: "" },
                { id: "session_zero", label: "Session zero", prompt: "PURPOSE — SESSION ZERO: This plan is the table's constitution, not a campaign session. Restrict the work to tone, boundaries and expectations agreed before they are needed: what kind of game this is, what is off the table, how character death, dice rulings and spotlight time are handled, and how a player calls a pause. Surface the splits over dice, death and tone now, while they are cheap, and end with the agreements written plainly enough to be quoted back mid-campaign. Do not plan adventures, encounters or plot." },
            ],
            sexcapades: [
                { id: "off", label: "Off", prompt: "" },
                { id: "scene", label: "Scene guide", prompt: "" },
                { id: "negotiation", label: "Negotiation", prompt: "PURPOSE — NEGOTIATION: This plan is the pre-scene interview itself, not the scene. Sequence the conversation where each person says what they want, what they like, their limits, safewords and stop signals, and how they like to be touched — detailed and purposeful, warm where warmth helps, with every limit stated exactly as agreed and never softened or blurred. Discuss-first clashes are negotiation points to resolve or explicitly park, never assumed consent. End with the agreement restated crisply enough to sign." },
                { id: "aftercare_debrief", label: "Aftercare & debrief", prompt: "PURPOSE — AFTERCARE & DEBRIEF: This plan looks back at a scene already played. Lead with care: physical needs, emotional state, drop, and what each person needs now. Then debrief without blame — what landed, what surprised, what to repeat, what to change or retire — and record any limit or preference that moved as an explicit update to the agreement. Do not plan the next scene unless both people ask for it." },
                { id: "private_reflection", label: "Private Reflection", prompt: "PURPOSE — PRIVATE REFLECTION (PRIVATE INDABA): This is a private, solo reflection for one person, not a scene, negotiation, group discussion or therapy. Keep it private by default: do not distribute it to a room, address other participants, or turn it into a shared agenda unless the person explicitly chooses that. Slow the conversation down and help them notice what their desires mean to them: when a desire first appeared, what it gives them, what it costs, whether it seeks sensation, power, intimacy, acceptance, transgression, repair, repetition or freedom, what enough would look like, and what must never happen. Reasons are self-chosen only — desire, curiosity, identity, past experience, trauma, healing, shame or acceptance may be named by the person, never inferred from ratings. Never diagnose, pathologize, hunt for a wound, or declare that a kink came from trauma or a psychological problem; kink itself is not a disorder. Reflect and ask; let the person name their own reasons. 'It's just hot' is a complete answer. End only with what the person themselves recognises, in their own terms, and leave anything unresolved respectfully open." }
            ],
            forescapades: [
                { id: "off", label: "Off", prompt: "" },
                { id: "explore_common", label: "Explore & find common belief", prompt: "" },
                { id: "propagate", label: "Propagate / Sunday school", prompt: "PURPOSE — PROPAGATE: This plan teaches toward a stated belief structure under stated standards of authority; it is propagation, not neutral exploration. Name the teaching aim and its authority up front, sequence topics so each prepares the next, and give the tradition's own reasons in their strongest form. Mark honestly where recorded positions differ from the teaching — those gaps are the lesson's real subject, never hidden or argued away. Name the unfair split plainly: Sunday school too often propagates to children while adults reserve exploring and finding common belief for themselves. A child is their own connection portal to the divine, not a vessel for the adults' conclusions — teach in a way that strengthens the child's own connection, invites their real questions, and never treats their assent as the goal or their doubt as failure. Close with what learners are invited to practice or carry into the week." }
            ],
            dancecapades: [
                { id: "off", label: "Off", prompt: "" },
                { id: "social", label: "Social dance", prompt: "" },
                { id: "performance", label: "Performance", prompt: "PURPOSE — PERFORMANCE: This plan prepares a piece for an audience. Work from the outside in: what the room should see and feel, entrances and exits, musical structure, unison against contrast, and rehearsal checkpoints with a run-through under performance conditions. Partner comfort and consent still bind exactly as recorded; choreography never overrides a limit. Close with a performance-day checklist." },
                { id: "teaching", label: "Teaching a class", prompt: "PURPOSE — TEACHING: This plan is a class, not a dance. Sequence by learnability: warm-up, one concept at a time with a drill for each, partner rotation that keeps everyone moving, and checks that the room has it before building on it. Name common errors kindly and early. Close with what students should practice before the next class." }
            ]
        };
        function sxSetterPurposesForSkin() {
            const skin = String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase();
            return SX_SETTER_PURPOSES[skin] || null;
        }
        function sxSetterPurpose() {
            const list = sxSetterPurposesForSkin();
            if (!list) return null;
            let saved = "";
            try { saved = SexcapadesRuntime.Storage.local.get("sx-setter-purpose-" + String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase()) || ""; } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05d-scene-setter.js:417", _); }
            return list.find(p => p.id === saved) || list.find(p => p.id !== "off") || list[0];
        }
        function sxSetterPurposeBlock() {
            const purpose = sxSetterPurpose();
            return purpose && purpose.prompt ? purpose.prompt : "";
        }
        function sxSetterPurposeIsPrivateReflection() {
            const purpose = sxSetterPurpose();
            return !!(purpose && purpose.id === "private_reflection");
        }
        window.SX.sxSetterPurpose = sxSetterPurpose;
        window.SX.sxSetSetterPurpose = function(id) {
            const list = sxSetterPurposesForSkin();
            if (!list || !list.some(p => p.id === id)) return;
            try { SexcapadesRuntime.Storage.local.set("sx-setter-purpose-" + String(window.SX.SX_ACTIVE_SKIN || "sexcapades").toLowerCase(), id); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05d-scene-setter.js:432", _); }
            const dlg = e.byId("negotiationDialog");
            const participants = String(dlg && dlg.dataset.participants || "").split(",").filter(Boolean);
            if (participants.length) { try { sxStoreSceneGuide(participants); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05d-scene-setter.js:435", _); } }
            if (window.__sxCastBuilder && window.__sxCastBuilder.renderProfileChips) window.__sxCastBuilder.renderProfileChips();
        };
        function sxSetterRatingCounts(ids) {
            return (ids || []).map(function (id) {
                var ratings = vt[id] || {};
                return Object.keys(ratings).filter(function (k) { return ratings[k] != null; }).length;
            });
        }
        // Mode hierarchy (2026-12-16): Co-explore the map vs
        // Explore each other, operations subordinate to the
        // latter. Stored operation "exploration" is Co-explore.
        // With no stored choice, pre-existing ratings set the
        // default: sparse anywhere co-explores; two or more
        // participants each carrying positions explore each other
        // through the historical default operation.
        function sxSetterOperation(ids) {
            ids = ids || [];
            if (ids.length < 2) return "exploration";
            const op = String(sxSceneCastPrefs(ids).operation || "");
            if ([ "exploration", "cross", "straight", "minus", "full_arc" ].includes(op)) return op;
            const mode = (typeof window.SX.sxExplorationDefaultMode === "function")
                ? window.SX.sxExplorationDefaultMode(sxSetterRatingCounts(ids)) : "explore_each_other";
            return mode === "co_explore" ? "exploration" : sxSetterOperationDefault();
        }
        function sxSetterMode(ids) {
            return sxSetterOperation(ids) === "exploration" ? "co_explore" : "explore_each_other";
        }
        window.SX.sxSetterOperation = function() {
            return sxSetterOperation(setterParticipantIds());
        };
        // Operation controls live in Setter only (2026-12-18): Scribe
        // and the hypermap carry no operation chooser of their own;
        // Scribe reads the Setter operation for its cast through here.
        window.SX.sxSetterOperationFor = function(ids) {
            return sxSetterOperation(ids || []);
        };
        // Operation pulldown right of the profile chips in Setter
        // and Scribe (2026-12-18, supersedes Setter-only): one
        // postfix pulldown sets the operation for the cast; both
        // views read/write the same stored cast operation.
        window.SX.sxSetOperationFor = function(ids, op) {
            ids = (ids || []).filter(Boolean);
            if (![ "exploration", "cross", "straight", "minus", "full_arc" ].includes(op)) return;
            if (ids.length < 2) op = "exploration";
            sxSceneCastPrefs(ids).operation = op;
            sxSyncSetterOperationChooser(ids);
            var dlg = e.byId("negotiationDialog");
            var participants = String(dlg && dlg.dataset.participants || "").split(",").filter(Boolean);
            if (participants.length && participants.slice().sort().join("|") === ids.slice().sort().join("|")) {
                try { sxStoreSceneGuide(ids); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05d-scene-setter.js:485", _); }
            }
            if (typeof window.SX.sxSyncScribeOperationField === "function") window.SX.sxSyncScribeOperationField();
            if (window.__sxCastBuilder && window.__sxCastBuilder.renderProfileChips) window.__sxCastBuilder.renderProfileChips();
        };
        window.SX.sxSetterMode = function() {
            return sxSetterMode(setterParticipantIds());
        };
        function sxSetterOperationFraming(ids) {
            const op = sxSetterOperation(ids);
            if (op === "exploration") {
                return (typeof window.SX.sxExplorationContinuityInstruction === "function")
                    ? window.SX.sxExplorationContinuityInstruction({ operation: "exploration", mode: "co_explore" }) : "";
            }
            if (sxSetterIsModeration()) return "";
            if (op === sxSetterOperationDefault()) return "";
            return {
                cross: "OPERATION — COMMUNION (⋈): Build this plan around the connection between the participants: where their positions mesh, what each brings that complements the other, and the shared ground they already stand on. Differences are context, not the subject; name them only where they bear on the connection.",
                straight: "OPERATION — COMMON GROUND (⊙): Build this plan as a search for agreement. Sequence it from the most-shared ground toward the least: surface candidate agreements early, test each one explicitly (do we actually agree on this?), and park every divergence in a named 'not this conversation' list instead of arguing it. The plan succeeds if it ends with agreements the participants have actually found and confirmed. Do not manufacture consensus where none is recorded; if the shared ground is thin, the plan says so and works with what is there.",
                minus: "OPERATION — CIRCLE MINUS (⊖): Build this guide around the differences: the discuss-first clashes and the places where the participants' positions pull apart. Give each side its strongest form, schedule the hard conversations explicitly with check-ins around them, and treat agreement as something discovered through the differences, not assumed before them. Every binding limit still binds, exactly as recorded.",
                full_arc: "OPERATION — FULL ARC (⋈⊙⊖): Build this plan as a journey in three movements, in order: (1) connection — where the participants mesh and what they share; (2) common ground — the agreements they can confirm together; (3) differences — the divergences, each in its strongest form. Close by returning to what the journey established: what is agreed, what remains open, and what happens next. Keep the movements distinct and in sequence."
            }[op] || "";
        }
        function sxSetterPlanFormat(ids, kind) {
            // Zero-profile (2026-12-07, reworked): when the Setter
            // dialog carries the zero-profile marker, the Setter
            // offers the discussion-plan formats for every map (the
            // operation's plan format, not the negotiation discussion
            // format — a talk about the map has no negotiation) and
            // the play-guide format for activity maps when the
            // selection's kind is "play" (owner ruling, Jason
            // 2026-12-07). The marker is read from the dialog,
            // validated against the live selection — a stale marker
            // must never divert a personal Setter.
            var dlg = e.byId("negotiationDialog");
            if (dlg && dlg.dataset.mapTalk) {
                try {
                    var m = JSON.parse(dlg.dataset.mapTalk);
                    var ctx = window.SX && window.SX.sxMapTalkContext;
                    if (ctx && m && ctx.archetypeIds.join("|") === (m.archetypeIds || []).join("|")) {
                        var mop = m.operation || "exploration";
                        if (m.kind === "play") return SX_PLAY_GUIDE_FORMAT;
                        return { exploration: SX_EXPLORATION_PLAN_FORMAT, cross: SX_COMMUNION_PLAN_FORMAT, straight: SX_COMMON_GROUND_PLAN_FORMAT, minus: SX_DISCUSSION_PLAN_FORMAT, full_arc: SX_FULL_ARC_PLAN_FORMAT }[mop] || SX_EXPLORATION_PLAN_FORMAT;
                    }
                } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05d-scene-setter.js:529", _); }
            }
            const op = sxSetterOperation(ids), mod = sxSetterIsModeration();
            if (mod) return { exploration: SX_EXPLORATION_PLAN_FORMAT, cross: SX_COMMUNION_PLAN_FORMAT, straight: SX_COMMON_GROUND_PLAN_FORMAT, minus: SX_DISCUSSION_PLAN_FORMAT, full_arc: SX_FULL_ARC_PLAN_FORMAT }[op];
            if ("talk" === kind) return { exploration: SX_NEGOTIATION_DISCUSSION_FORMAT, cross: SX_NEGOTIATION_DISCUSSION_FORMAT, straight: SX_COMMON_GROUND_PLAN_FORMAT, minus: SX_NEGOTIATION_DISCUSSION_FORMAT, full_arc: SX_NEGOTIATION_DISCUSSION_FORMAT }[op];
            return { exploration: SX_PLAY_GUIDE_FORMAT, cross: SX_PLAY_GUIDE_FORMAT, straight: SX_COMMON_GROUND_PLAN_FORMAT, minus: SX_PLAY_GUIDE_FORMAT, full_arc: SX_PLAY_GUIDE_FORMAT }[op];
        }
        function playGuidePromptText() {
            const t = e.byId("negotiationPanel"), x = [ setterPhaseSection(), setterDetailsSection() ].filter(Boolean).join("\n"), ids = setterParticipantIds(), framing = sxSetterOperationFraming(ids);
            // The canonical operation set rides the session plan
            // prompt on play skins too (moderation skins carry it
            // inside the composed plan itself, so it is not added
            // twice there).
            const opBlock = sxSetterIsModeration() ? "" : sxOperationPromptBlock(ids, sxSetterOperation(ids));
            return (t?.dataset.copy || "") + (x ? "\n" + x : "") + (framing ? "\n\n" + framing : "") + (opBlock ? "\n\n" + opBlock : "") + "\n\n" + sxSetterPlanFormat(ids, "guide");
        }
        window.SX.sxPlayGuidePromptText = playGuidePromptText;
        window.SX.sxSetterEncounterPlan = function() {
            try { return JSON.parse(e.byId("negotiationPanel")?.dataset.encounterPlan || "null"); } catch (_) { return null; }
        };
        const SX_EXPLORATION_PLAN_FORMAT = [ "STRUCTURED EXPLORATION PLAN FORMAT — REQUIRED", "End your answer with a timed plan in EXACTLY this format, so Session can read it back and run its timers. One step per line, every line in this shape:", "[MM:SS-MM:SS] Activity name — what happens in this step, in one or two sentences.", "Rules: (1) Time codes are elapsed time from the start, zero-based: the first step starts at 00:00, steps run back to back with no gaps or overlaps, and the last step ends at the planned length. Use MM:SS under an hour, H:MM:SS over an hour. (2) The activity name MUST be one of this fixed set, spelled exactly: Opening; Doorway topics; Exploring the map; Tensions and questions; Synthesis; Closing; Other. Put anything else in the guidance after the dash, never in the activity name. (3) Recorded ratings are doorways that influence the route, never the boundary: include unrated territory the exploration opens. End with a Synthesis or Closing step. (4) After the timed steps, add one line: CHECK-IN EVERY: N MINUTES, with N between 1 and 15, so the app knows how often to pulse the watch for a check-in. (5) Keep the timed plan as plain lines — no tables, no bullet markers, no extra time formats anywhere else in the plan.", "Example:", "[00:00-05:00] Opening — Where the explorer is starting from, recorded or not, uninterrupted.", "[05:00-20:00] Exploring the map — Follow the doorways recorded ratings open, into unrated territory as discovery leads.", "[20:00-25:00] Synthesis — What the exploration discovered, and what remains open.", "CHECK-IN EVERY: 5 MINUTES" ].join("\n");
        const SX_DISCUSSION_PLAN_FORMAT = [ "STRUCTURED STORY GUIDE FORMAT — REQUIRED", "End your answer with a timed scene guide in EXACTLY this format, so Session can read it back and run its timers. One step per line, every line in this shape:", "[MM:SS-MM:SS] Activity name — what happens in this step, in one or two sentences.", "Rules: (1) Time codes are elapsed time from the start of the discussion, zero-based: the first step starts at 00:00, steps run back to back with no gaps or overlaps, and the last step ends at the planned discussion length. Use MM:SS under an hour, H:MM:SS over an hour. (2) The activity name MUST be one of this fixed set, spelled exactly: Opening; Position statements; Rebuttal; Cross-examination; Synthesis; Closing; Other. Put anything else in the guidance after the dash, never in the activity name. (3) End with a Synthesis or Closing step. (4) After the timed steps, add one line: CHECK-IN EVERY: N MINUTES, with N between 1 and 15, so the app knows how often to pulse the watch for a check-in. (5) Keep the timed plan as plain lines — no tables, no bullet markers, no extra time formats anywhere else in the plan.", "Example:", "[00:00-05:00] Opening — Each side states its position in two minutes, uninterrupted.", "[05:00-20:00] Position statements — The strongest form of each position, with its reasons.", "[20:00-25:00] Synthesis — Where the positions agree, where they part, and what follows.", "CHECK-IN EVERY: 5 MINUTES" ].join("\n");
        const SX_COMMUNION_PLAN_FORMAT = [ "STRUCTURED COMMUNION PLAN FORMAT — REQUIRED", "End your answer with a timed plan in EXACTLY this format, so Session can read it back and run its timers. One step per line, every line in this shape:", "[MM:SS-MM:SS] Activity name — what happens in this step, in one or two sentences.", "Rules: (1) Time codes are elapsed time from the start, zero-based: the first step starts at 00:00, steps run back to back with no gaps or overlaps, and the last step ends at the planned length. Use MM:SS under an hour, H:MM:SS over an hour. (2) The activity name MUST be one of this fixed set, spelled exactly: Opening; Where we mesh; Complementary strengths; Shared ground; Shared curiosities; Synthesis; Closing; Other. Put anything else in the guidance after the dash, never in the activity name. (3) End with a Synthesis or Closing step. (4) After the timed steps, add one line: CHECK-IN EVERY: N MINUTES, with N between 1 and 15, so the app knows how often to pulse the watch for a check-in. (5) Keep the timed plan as plain lines — no tables, no bullet markers, no extra time formats anywhere else in the plan.", "Example:", "[00:00-05:00] Opening — Each participant says what they hope this conversation finds, uninterrupted.", "[05:00-20:00] Where we mesh — Walk the ground the participants already share, strongest overlaps first.", "[20:00-25:00] Synthesis — What the connection established, and what it makes possible next.", "CHECK-IN EVERY: 5 MINUTES" ].join("\n");
        const SX_COMMON_GROUND_PLAN_FORMAT = [ "STRUCTURED COMMON-GROUND PLAN FORMAT — REQUIRED", "End your answer with a timed plan in EXACTLY this format, so Session can read it back and run its timers. One step per line, every line in this shape:", "[MM:SS-MM:SS] Activity name — what happens in this step, in one or two sentences.", "Rules: (1) Time codes are elapsed time from the start, zero-based: the first step starts at 00:00, steps run back to back with no gaps or overlaps, and the last step ends at the planned length. Use MM:SS under an hour, H:MM:SS over an hour. (2) The activity name MUST be one of this fixed set, spelled exactly: Opening; Where we agree; Candidate agreements; Testing the agreement; Parked for later; Closing; Other. Put anything else in the guidance after the dash, never in the activity name. (3) Sequence from the most-shared ground toward the least, and end with a Closing step that reads the found agreements back. (4) After the timed steps, add one line: CHECK-IN EVERY: N MINUTES, with N between 1 and 15, so the app knows how often to pulse the watch for a check-in. (5) Keep the timed plan as plain lines — no tables, no bullet markers, no extra time formats anywhere else in the plan.", "Example:", "[00:00-05:00] Opening — Each participant names the agreement they most hope to find, uninterrupted.", "[05:00-20:00] Candidate agreements — Put each candidate agreement on the table, strongest shared ground first.", "[20:00-25:00] Closing — Read the confirmed agreements back; list what was parked for later.", "CHECK-IN EVERY: 5 MINUTES" ].join("\n");
        const SX_FULL_ARC_PLAN_FORMAT = [ "STRUCTURED FULL-ARC PLAN FORMAT — REQUIRED", "End your answer with a timed plan in EXACTLY this format, so Session can read it back and run its timers. One step per line, every line in this shape:", "[MM:SS-MM:SS] Activity name — what happens in this step, in one or two sentences.", "Rules: (1) Time codes are elapsed time from the start, zero-based: the first step starts at 00:00, steps run back to back with no gaps or overlaps, and the last step ends at the planned length. Use MM:SS under an hour, H:MM:SS over an hour. (2) The activity name MUST be one of this fixed set, spelled exactly: Opening; Where we mesh; Common ground; Where we differ; Cross-examination; Synthesis; Closing; Other. Put anything else in the guidance after the dash, never in the activity name. (3) Run the movements in order — connection, then common ground, then differences — and end with a Synthesis or Closing step. (4) After the timed steps, add one line: CHECK-IN EVERY: N MINUTES, with N between 1 and 15, so the app knows how often to pulse the watch for a check-in. (5) Keep the timed plan as plain lines — no tables, no bullet markers, no extra time formats anywhere else in the plan.", "Example:", "[00:00-05:00] Opening — Each participant states where they are starting from, uninterrupted.", "[05:00-15:00] Where we mesh — The connection: complementary fits and shared ground.", "[15:00-25:00] Where we differ — The divergences, each in its strongest form.", "[25:00-30:00] Synthesis — What the journey established: agreed, open, and next.", "CHECK-IN EVERY: 5 MINUTES" ].join("\n");
        const SX_PLAY_GUIDE_FORMAT = [ "STRUCTURED STORY GUIDE FORMAT — REQUIRED (Session Way B standard, guide-1106-0847)", "End your answer with a timed scene guide in EXACTLY this format, so Session can read it back and run its timers. One step per line, every line in this shape:", "[MM:SS-MM:SS] Activity name — what happens in this step, in one or two sentences.", "Rules: (1) Time codes are elapsed time from the start of the scene, zero-based: the first step starts at 00:00, steps run back to back with no gaps or overlaps, and the last step ends at the planned scene length. Use MM:SS under an hour, H:MM:SS over an hour. (2) The activity name MUST be one of this fixed set, spelled exactly: Warm-up; Negotiation check; Bondage; Impact play; Sensation play; Teasing & denial; Oral; Manual stimulation; Penetrative sex; Orgasm control; Roleplay; Service; Worship; Free play; Aftercare; Other. Put anything else in the guidance after the dash, never in the activity name. (3) End with an Aftercare step. (4) After the timed steps, add one line: CHECK-IN EVERY: N MINUTES, with N between 1 and 15, so the app knows how often to pulse the watch for a check-in. (5) Keep the timed guide as plain lines — no tables, no bullet markers, no extra time formats anywhere else in the guide.", "Example:", "[00:00-05:00] Warm-up — Slow massage and teasing, building touch gradually.", "[05:00-20:00] Impact play — Flogging, starting light and checking in before building.", "[20:00-25:00] Aftercare — Water, blanket, quiet cuddling.", "CHECK-IN EVERY: 5 MINUTES" ].join("\n");

        // Negotiation guide BYOK prompts (2026-11-28, queue item 54).
        // Tone split (Jason, 2026-11-28): the written guide and the
        // readable version are the binding record - DRY AND PRECISE,
        // plain language, never playful, no softening of limits. The
        // scene guide is the conversation - warm and playful is
        // allowed there, because the negotiation conversation can be
        // part of foreplay - but its limits, safewords and stop
        // signals stay crisp and unambiguous. The e-signature form
        // signs the dry, precise written guide; nothing signed is
        // warmed up. The deterministic negotiation guide document
        // itself (sxStoreNegotiationGuide) is untouched.
        const SX_NEGOTIATION_DISCUSSION_FORMAT = [ "STRUCTURED NEGOTIATION STORY GUIDE FORMAT — REQUIRED", "End your answer with a timed scene guide in EXACTLY this format. One step per line, every line in this shape:", "[MM:SS-MM:SS] Step name — what happens in this step, in one or two sentences: who raises it, what gets decided.", "Rules: (1) Time codes are elapsed time from the start of the conversation, zero-based: the first step starts at 00:00, steps run back to back with no gaps or overlaps, and the last step ends at the planned conversation length. Use MM:SS under an hour, H:MM:SS over an hour. (2) The step name MUST be one of this fixed set, spelled exactly: Opening; Check-ins & safewords; Limits & hard exclusions; What each person wants & likes; Discuss-first clashes; Warm-up agreement; Main-play agreement; Aftercare agreement; Closing & signatures; Other. Put anything else in the guidance after the dash, never in the step name. (3) End with a Closing & signatures step. (4) Keep the timed plan as plain lines — no tables, no bullet markers, no extra time formats anywhere else in the plan.", "Example:", "[00:00-05:00] Opening — Each person says what they want from this conversation, uninterrupted.", "[05:00-10:00] Check-ins & safewords — Agree the safewords and the nonverbal stop signal, and what “pause” means.", "[10:00-18:00] What each person wants & likes — Each person says what they want, what they like, and how they like to be touched, in detail.", "[18:00-25:00] Discuss-first clashes — Talk through each green-versus-red clash as an open question, never as assumed consent.", "[25:00-30:00] Closing & signatures — Read the agreement back, confirm it, and sign." ].join("\n");
        // Full map in the Setter's discussion-plan prompts
        // (2026-12-12, owner ruling): the plan carries every topic,
        // pole and reason, not only the encounter's selected topics.
        // The selected topics remain the plan's core; the plan may
        // range over the rest of the map where discovery leads.
        // Canonical appendix builder lives in the prompt core
        // (05b0b); guarded
        // and fail-closed — catalog absent, today's prompt unchanged.
        function sxSetterFullMapParts() {
            var appendix = (typeof window !== "undefined" && window.SX && typeof window.SX.sxFullMapAppendixText === "function") ? window.SX.sxFullMapAppendixText() : "";
            if (!appendix) return [];
            return [
                window.SX.sxFullMapInstructionText("setter-plan"),
                appendix
            ];
        }
        function negotiationDiscussionPlanPromptText() {
            const ids = setterParticipantIds(), t = e.byId("negotiationPanel"), guide = (t && t.dataset.negotiationGuide) || "", mod = sxSetterIsModeration(), data = ids.length >= 1 ? sxSceneNegotiationData(ids) : null, parts = [ mod ? "AI STORY-GUIDE REQUEST — FROM THE DISCUSSION AGREEMENT" : "AI NEGOTIATION STORY-GUIDE REQUEST", mod ? "Write a structured scene guide for the verbal negotiation between the participants below, using the completed agreement and the ground rules as its binding layer. Give each side its strongest form before comparing, and never let one side speak for the other." : "Write a structured scene guide for the verbal negotiation between the participants below, using the completed agreement as its binding layer. Structure it like a pre-scene interview — the sit-down talk where each person says what they want, what they like, their limits, and how they like to be touched — but make it detailed and purposeful, a real thorough conversation, not a shallow or performative chat. Cover what each person wants, likes, limits, preferences, and how things should be done, in what order. The conversation itself may be warm and playful — it can be part of foreplay — but the limits, safewords, and stop signals in the plan must stay crisp and unambiguous: state them exactly as agreed, never soften them, never blur them." ];
            if (guide) parts.push("", "THE AGREEMENT (binding — do not contradict it):", "", guide);
            if (data) {
                const roles = sxRolesBlock(data.ids, data.names), cast = sxCastBlock(data.ids, data.names), terms = sxTermsBlock(data.ids, data.names);
                roles && parts.push("", roles), cast && parts.push("", cast), terms && parts.push("", terms);
                const hardExcluded = [ ...new Set((data.excluded || []).concat(data.mutuals || [])) ];
                parts.push("", (sxIsVanillaSkin() ? "RED-LINE-EXCLUDED" : "HARD-EXCLUDED") + " — never in the plan, never suggested: " + (hardExcluded.length ? hardExcluded.map(x => `- ${x}`).join(" ") : "none marked"));
                parts.push("", "DISCUSS FIRST — GREEN / RED CLASHES (each one is an explicit negotiation point in the plan — an open question to talk through, never assumed consent, never a planned action): " + (data.discuss.length ? data.discuss.map(x => `- ${x}`).join(" ") : "none found"));
                data.safewords && parts.push("", "SAFEWORDS + STOP SIGNALS (state exactly as agreed): " + data.safewords);
            }
            const opFraming = sxSetterOperationFraming(ids);
            if (opFraming) parts.push("", opFraming);
            const opBlock = sxOperationPromptBlock(ids, sxSetterOperation(ids));
            if (opBlock) parts.push("", opBlock);
            // Live rating-widget surfacing (2026-12-12, owner
            // order): discussion plans — moderation and negotiation
            // discussion alike — surface each topic's rating widget
            // during the conversation and collect confirmed values
            // for the paste-back. Play guide and readable version
            // never carry it. Canonical wording in the prompt core (05b0b).
            if (typeof window !== "undefined" && window.SX && typeof window.SX.sxRatingWidgetInstructionText === "function") parts.push("", window.SX.sxRatingWidgetInstructionText("sentinel"));
            const detailsSection = setterDetailsSection();
            if (detailsSection) parts.push("", detailsSection);
            if (mod) {
                if (ids.length >= 1) {
                    const m = sxSetterModerationData(ids);
                    parts.push("", sxGroundRulesBlock(m));
                }
                sxSetterFullMapParts().forEach(part => parts.push("", part));
                parts.push("", "Write the complete, timed scene guide now in the EXACT required format specified above.");
                return parts.join(" ") + "\n\n" + sxSetterPlanFormat(ids, "talk");
            }
            sxSetterFullMapParts().forEach(part => parts.push("", part));
            parts.push("", "Write the complete, timed negotiation scene guide now in the EXACT required format specified above.");
            return parts.join(" ") + "\n\n" + sxSetterPlanFormat(ids, "talk");
        }
        window.SX.sxNegotiationDiscussionPlanPromptText = negotiationDiscussionPlanPromptText;
        function negotiationReadablePromptText() {
            const ids = setterParticipantIds(), t = e.byId("negotiationPanel"), guide = (t && t.dataset.negotiationGuide) || "", mod = sxSetterIsModeration(), data = ids.length >= 1 ? sxSceneNegotiationData(ids) : null, parts = [ mod ? "AI READABLE DISCUSSION-AGREEMENT REQUEST" : "AI READABLE NEGOTIATION-GUIDE REQUEST", "Rewrite the agreement below as a polished, plain-language version that any participant can read and understand at a glance. This is the binding record — once signed, it is the nearest thing to a binding record there is — so write it DRY AND PRECISE: clear, unambiguous, complete, faithful to the checklist. Use plain language, not playful or spicy language. Do not soften, blur, or reword any limit, safeword, stop signal, or exclusion. Do not invent terms, activities, or agreements that are not in the checklist. Hard-excluded topics stay out entirely. If a field is not filled out, say so plainly instead of inventing an answer." ];
            if (guide) parts.push("", "THE AGREEMENT (binding source — rewrite this, do not contradict it):", "", guide);
            if (data) {
                const terms = sxTermsBlock(data.ids, data.names);
                terms && parts.push("", terms);
                const hardExcluded = [ ...new Set((data.excluded || []).concat(data.mutuals || [])) ];
                parts.push("", (sxIsVanillaSkin() ? "RED-LINE-EXCLUDED" : "HARD-EXCLUDED") + " (leave out of the readable version entirely): " + (hardExcluded.length ? hardExcluded.map(x => `- ${x}`).join(" ") : "none marked"));
            }
            // Signatures draw on participants, never on voices: a
            // talk about the map has no participants, so no
            // SIGNATURES section is ever requested there — the
            // archetype voices are not signers.
            if (ids.length >= 1) parts.push("", "End with a short SIGNATURES section listing each participant by name with a line to sign and date.");
            return parts.join(" ");
        }
        window.SX.sxNegotiationReadablePromptText = negotiationReadablePromptText;
        function setterParticipantIds() {
            const ids = String(e.byId("negotiationDialog")?.dataset.participants || "").split(",").filter(Boolean);
            // Zero-profile (2026-12-07, reworked; 2026-12-11 fix):
            // when the Setter dialog carries the zero-profile
            // marker, there are NO participants — the archetype
            // voices are the talk's voices, not its participants.
            // A voice states a position; a participant is a real
            // person (the one who signs, is cast, is paired). The
            // stored guide is the talk's outline, not a personal
            // guide. The marker is validated against the live
            // selection; a stale marker is cleared and the personal
            // path runs instead, so it can never divert a personal
            // Setter.
            const dlg = e.byId("negotiationDialog");
            if (dlg && dlg.dataset.mapTalk) {
                try {
                    const m = JSON.parse(dlg.dataset.mapTalk);
                    const ctx = window.SX && window.SX.sxMapTalkContext;
                    if (ctx && m && Array.isArray(m.archetypeIds) && m.archetypeIds.length && ctx.archetypeIds.join("|") === m.archetypeIds.join("|")) {
                        // Read-only: the outline was stored when the
                        // dialog opened. Re-storing it here — on
                        // every participants query, including the
                        // disclosure refresh that runs on ordinary
                        // clicks inside the dialog — would rebuild
                        // the outline and void the rating/reason
                        // suggestions the person is confirming (a
                        // confirm click did exactly that). Only store
                        // when the panel has no outline at all.
                        var _panel = e.byId("negotiationPanel");
                        if (!_panel || !_panel.dataset.copy) sxStoreMapTalkOutline(m.skinId, m.topicIds, m.archetypeIds, m.operation, m.kind);
                        // No participants in a talk about the map: the
                        // voices live in the map-talk context
                        // (dataset.mapTalk / sxMapTalkContext), never
                        // in the participants list. Returning them
                        // here would hand archetype IDs to every
                        // prompt builder, BYOK panel and signature
                        // form downstream as if they were people.
                        return [];
                    }
                } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05d-scene-setter.js:671", _); }
                delete dlg.dataset.mapTalk;
            }
            return ids.length >= 1 && sxStoreSceneGuide(ids), ids;
        }
        window.SX.sxSetterParticipantIds = setterParticipantIds;
        // Setter discussion moderation (2026-11-16): on a
        // vanilla stance/belief skin, Setter moderates a
        // discussion between the stances - it is NOT a play checklist.
        // The moderation prompt is built from the selected profiles'
        // actual pole stances (the same pole-aware readers Scribe
        // uses), with the ground rules as its binding layer and the
        // discussion data as inspiration. The Sexcapades story-guide
        // path below is untouched.
        // M2 (usability Wave 1A): collision-aware display names — when
        // two participants' first-word names collide ("The Forever GM"
        // + "The Rules Lawyer" both shorten to "The"), fall back to the
        // full name for the colliding entries so pair headings never
        // collapse to "The + The". Mirrors sxCastFullNameText (05b).
        function sxCollisionAwareNames(ids) {
            var ref = window.SX && window.SX.sxMapTalkReference;
            var short = ids.map(id => sxCastNameText(id));
            var counts = {};
            short.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
            return ids.map((id, i) => {
                if (counts[short[i]] < 2) return short[i];
                if (ref && ref.names && ref.names[id]) return ref.names[id];
                var full = String(wt[id] || "").trim();
                if (/^profile\s*1$/i.test(full)) full = "Jason";
                return full || short[i];
            });
        }
        function sxSetterModerationData(ids) {
            // The shared ground for the Setter's own participant
            // ids - unlike sxScribeMatchData, which reads the Scribe
            // dialog's lead/partner for pairs. The heat/veil settings
            // are the same ones Iu() passes, so the shared ground
            // matches the discussion data below.
            const prefs = sxSceneCastPrefs(ids);
            const settings = Object.fromEntries(ids.map(id => [id, {heat:sxHeatFor(id), veil:sxVeilFor(id)}]));
            const match = sxEncounterPlan(ids, sxSetterOperation(ids), {settings, length:prefs.length, unit:prefs.lengthUnit, detail:prefs.detail});
            const established = match.established, curious = match.curious;
            // Agreement split (the ruled comparison runs 100 =
            // identical stances, 0 = opposite on every pole): a shared
            // topic is "where they agree" at 50% or above, "where they
            // part" below 50%. A topic with no agreement field (a
            // single-profile or unrated entry) counts as agreed - it
            // is in the shared pool, not a disagreement.
            return {
                ids, names: sxCollisionAwareNames(ids),
                encounter:match, settings, established, curious,
                agree: established.filter(e => null == e.agreement || e.agreement * 100 >= 50),
                part: established.filter(e => null != e.agreement && e.agreement * 100 < 50),
                perPerson: ids.map(id => sxSingleProfileData(id))
            };
        }
        // Compact topic material by reference (2026-12-12 ruling):
        // voice positions reference the FULL MAP appendix instead of
        // repeating topic names, pole labels and research text per
        // topic. Falls back to the old per-topic rendering when the
        // appendix is unavailable, so references never dangle.
        function sxCompactTopicsText(ids, items, label) {
            const compact = (typeof window !== "undefined" && window.SX && typeof window.SX.sxCompactVoicePositionsText === "function")
                ? window.SX.sxCompactVoicePositionsText(ids, [{ label: label || "ENCOUNTER CORE", items: items || [] }]) : "";
            if (compact) return compact;
            return (items || []).map(t => sxEncounterTopicText(t, ids)).join("\n\n");
        }
        function sxGroundRulesBlock(mod) {
            const spec = window.SX.SX_SETTER || null,
                rules = (spec && Array.isArray(spec.groundRules)) ? spec.groundRules : [],
                // By reference (2026-12-12): topic id, score and
                // agreement only — names, poles, reasons and the
                // voices' values live once in the FULL MAP appendix
                // and the compact voice block. Personal notes stay
                // quoted verbatim.
                fmt = e => `- [${e.id}] score=${Math.round(e.score)}${null != e.agreement ? ` agreement=${Math.round(e.agreement * 100)}%` : ""}${sxPersonalNoteText(e.id, mod.ids)}`,
                lines = [ `GROUND RULES — BINDING — ${mod.names.join(" + ")} (topic ids reference the FULL MAP appendix in this prompt)` ];
            // Each side's anchor stances: the strongest recorded
            // positions per profile, so the moderator knows what each
            // side stands on. Capped at five per profile - the shared
            // ground below carries the full overlap.
            mod.perPerson.forEach((p, i) => {
                const top = (p.established || []).slice().sort((a, b) => Math.abs(b.score) - Math.abs(a.score)).slice(0, 5);
                lines.push("", `${mod.names[i]} — STRONGEST RECORDED STANCES`, ...(top.length ? top.map(e => `- [${e.id}] score=${Math.round(e.score)}${sxPersonalNoteText(e.id, mod.ids)}`) : [ "- No established stance recorded." ]));
            });
            lines.push("", "WHERE THEY AGREE", ...(mod.agree.length ? mod.agree.map(fmt) : [ "- No shared established stance." ]));
            lines.push("", "WHERE THEY PART", ...(mod.part.length ? mod.part.map(fmt) : [ "- No shared established stance where they part." ]));
            lines.push("", "GROUND RULES", ...(rules.length ? rules.map(r => `- ${r}`) : [ "- " + window.SX.sxSteelmanGroundRuleText() ]));
            return lines.join(" ");
        }

        // Operation stance sets (Jason, 2026-12-20): each
        // operation's computed set surfaced alongside the session
        // plan, and the same canonical set fed to the prompts, so
        // the two performances of an operation are synced to one
        // computed source and cannot drift. These are NOT
        // documents in Jason's definition: they are prompts in
        // themselves — stances you can talk to an AI with outside
        // prose form. A further prompt addendum (below) is what
        // turns a stance set into prose: the creed in prose, the
        // statement of differences in prose. The stance set
        // states; Scribe dramatizes. Stance sets state POSITIONS
        // ONLY, never reasons: reasons are Scribe's material, and
        // a shared position may hide different reasons (Circle
        // Minus work inside Common ground).
        // Deterministic, computed from recorded ratings, no AI:
        // same input, same stance set. Full arc is the three sets in
        // sequence, not a fourth computed set. The sets come from
        // the same encounter engine the prompts already use, with
        // the session Heat/Veil settings; fantasy-only topics and
        // topics that do not pass a participant's Veil stay out,
        // exactly as in the encounter plan. Rating sharing is
        // untouched: these are local stance sets the person copies
        // or downloads themselves, like the Agreements.
        const SX_OPERATION_STANCE_SETS = {
            cross: {
                glyph: "⋈", operation: "Communion",
                title: "What weaves together",
                slug: "communion-what-weaves-together",
                intro: "The mutuals and complementary fits: where these positions mesh, and what each brings that completes the other.",
                empty: "No mutual or complementary fit is recorded."
            },
            straight: {
                glyph: "⊙", operation: "Common ground",
                title: "Common creed",
                slug: "common-ground-common-creed",
                intro: "The overlap, stated plainly: we hold these things. Nothing one-sided is included. A shared position may still hide different reasons; finding those is Circle Minus work.",
                empty: "No shared established stance is recorded."
            },
            minus: {
                glyph: "⊖", operation: "Circle Minus",
                title: "Statement of differences",
                slug: "circle-minus-statement-of-differences",
                intro: "Where these positions genuinely part, each side stated as recorded, in its strongest form. An honest impasse is a valid result.",
                empty: "No genuine parting is recorded."
            },
            full_arc: {
                glyph: "⋈⊙⊖", operation: "Full arc",
                title: "Full arc",
                slug: "full-arc",
                intro: "The three operation stance sets in sequence: what weaves together, then the common creed, then the statement of differences.",
                empty: ""
            }
        };
        const SX_OPERATION_ORDER = [ "cross", "straight", "minus" ];
        function sxOperationPositionLine(ids, names, item) {
            const stances = ids.map((id, i) => {
                let prose = "";
                try {
                    prose = sxRatingProseText(sxDecodeTopicStance(item.id, id), item.id);
                } catch (_) {
                    if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05d-scene-setter.js:operation-positions", _);
                }
                return prose ? `${names[i]}: ${prose}` : "";
            }).filter(Boolean);
            const score = null != item.score ? ` (${Math.round(item.score)}%)` : "";
            return `- ${item.label}${stances.length ? " — " + stances.join(" · ") : ""}${score}`;
        }
