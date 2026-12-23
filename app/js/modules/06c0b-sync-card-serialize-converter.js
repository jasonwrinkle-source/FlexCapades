            serialize(e, t = {}) {
                if (!SX_SERIALIZE_KINDS.has(e)) throw new Error(`Unsupported profile export: ${e}`);
                let n;
                const personId = t.person || Mt || (window.Sexcapades2xProfiles ? window.Sexcapades2xProfiles.getIds()[0] : null);
                if ("profile" === e) n = sxBuildProfileRecord(personId); else if ("viewport" === e) n = sxSerializeProfileOut(personId, t.visibleIds, t.displayName || ""); else if ("export" === e) n = sxShareProfileSubset(personId, t.visibleIds, Boolean(t.includeProfileInfo), t.displayName || "", Boolean(t.blind)); else if ("sync-card" === e) n = serializeSyncCard(personId, t.visibleIds, t.displayName || "", Boolean(t.includeProfileInfo), Boolean(t.blind)); else {
                    if ("compact" === e) return this.validate("compact", function(e, t = sxRatedNodeSet(e), n = !0, i = !1, strip = !1, includeActual = !1) {
                        const keepId = n && !strip;
                        // Gap 2 (2026-11-30) + Package B Phase 1 (2026-12-04): the compact record is a share
                        // (QR / share-link data), so Veiled topics are stripped at egress and its notes are
                        // shared-only. `pid` captures the profile id because the filters below shadow `e`.
                        const pid = e;
                        const idk = k => ("undefined" != typeof Vw && Vw[k]) ? Vw[k] : k;
                        let veilAllowed = "function" == typeof sxVeilFilterAllowedIds ? sxVeilFilterAllowedIds(pid, t) : t;
                        // Responsacapades: compact QR is a shared
                        // artifact; real answers excluded by default.
                        if (veilAllowed && typeof veilAllowed.forEach === "function") {
                            const gated = new Set();
                            veilAllowed.forEach(id => {
                                if (String(id).indexOf("responsa:") !== 0 && !/^xra\d{4}$/.test(String(id))) gated.add(id);
                            });
                            veilAllowed = gated;
                        }
                        const a = id => !veilAllowed || veilAllowed.has(idk(id)), r = sxNormalizeContactRecord(ut[e]), o = Object.values(at[e] || {}).filter(e => a(e.id)), s = new Map(o.map((e, t) => [ e.id, t ])), l = e => { const k = idk(e); return hu.has(k) ? hu.get(k) : cu.length + s.get(k); }, c = e => "number" == typeof e && Number.isFinite(e) ? Math.round(e) : null;
                        // Compact v8 (2026-12-13): the back-QR encoder used to
                        // carry only numeric give/receive entries, silently
                        // dropping stance advocacy/receptivity, pole-keyed,
                        // line, and bare-number ratings (16.6% of sample
                        // entries survived; median stance sample kept zero).
                        // Every rating shape now rides: numeric give/receive
                        // stays in `r`; everything else goes in `x` as
                        // [index, code, ...] with pole values in the topic's
                        // declared pole order (the decoder reads the same
                        // skin catalog), so no pole-key strings are sent.
                        // Codes: 1 bare number, 2 line, 3 flat poles,
                        // 4 advocacy/receptivity, 5 give/receive placements.
                        // An object whose keys are not the declared poles
                        // falls back to a literal {g:{...}} record, exact
                        // values preserved. Oversize still refuses loudly
                        // via the card fit check - never a silent drop.
                        const sxCatalog = (window.SX && window.SX.SX_SKIN_TOPICS) || [];
                        const sxDeclaredPoles = id => {
                            const hit = sxCatalog.find(t => t.id === id);
                            if (hit && hit.poles && hit.poles.length) return hit.poles.map(pl => pl.key);
                            if ("function" == typeof sxWidgetConfig) {
                                const w = sxWidgetConfig(id, pid);
                                const ks = (w && (w.poleKeys || w.keys)) || [];
                                if (ks.length) return ks;
                            }
                            return [];
                        };
                        const sxEncObj = (id, o) => {
                            if (!o || "object" != typeof o) return null;
                            const ks = Object.keys(o).filter(k => "number" == typeof o[k] && Number.isFinite(o[k]));
                            if (!ks.length) return null;
                            const declared = sxDeclaredPoles(id);
                            const poleKs = ks.filter(k => "intensity" !== k && "line" !== k);
                            if (declared.length && poleKs.every(k => declared.includes(k))) {
                                return [ declared.map(k => c(o[k])), c(o.intensity), c(o.line) ];
                            }
                            const g = {};
                            ks.forEach(k => { g[k] = o[k]; });
                            return { g };
                        };
                        const d = [], sxX = [];
                        Object.entries(vt[e] || {}).forEach(([rawId, t]) => {
                            const id = idk(rawId);
                            if (isCatId(id) || !a(rawId) || null == t) return;
                            const idx = l(id);
                            if (!Number.isInteger(idx)) return;
                            if ("number" == typeof t) {
                                if (Number.isFinite(t)) sxX.push([ idx, 1, Math.round(t) ]);
                                return;
                            }
                            if ("object" != typeof t) return;
                            const rest = Object.assign({}, t);
                            if ("number" == typeof t.give || "number" == typeof t.receive) {
                                d.push([ idx, c(t.give), c(t.receive) ]);
                                delete rest.give;
                                delete rest.receive;
                            }
                            const restKeys = Object.keys(rest);
                            if (!restKeys.length) return;
                            if (1 === restKeys.length && "number" == typeof rest.line) {
                                sxX.push([ idx, 2, Math.round(rest.line) ]);
                                return;
                            }
                            if (rest.advocacy || rest.receptivity) {
                                const other = Object.assign({}, rest);
                                delete other.advocacy;
                                delete other.receptivity;
                                sxX.push([ idx, 4, sxEncObj(id, rest.advocacy), sxEncObj(id, rest.receptivity),
                                    Object.keys(other).length ? sxEncObj(id, other) : null ]);
                                return;
                            }
                            if ((rest.give && "object" == typeof rest.give) || (rest.receive && "object" == typeof rest.receive)) {
                                const other = Object.assign({}, rest);
                                delete other.give;
                                delete other.receive;
                                sxX.push([ idx, 5, sxEncObj(id, rest.give), sxEncObj(id, rest.receive),
                                    Object.keys(other).length ? sxEncObj(id, other) : null ]);
                                return;
                            }
                            const flat = sxEncObj(id, rest);
                            if (flat) sxX.push([ idx, 3, flat ]);
                        });
                        const u = Object.entries(Qe[e] || {}).filter(([e]) => a(e) && Number.isInteger(l(e))).map(([e, t]) => [ l(e), "favorite" === t ? 1 : "notinterested" === t ? 3 : 2 ]), p = Object.keys(Je[e] || {}).filter(e => a(e) && Number.isInteger(l(e))).map(e => l(e)), h = Object.keys(et[e] || {}).filter(e => a(e) && Number.isInteger(l(e))).map(e => l(e)), g = keepId ? Object.keys(tt[e] || {}).filter(e => a(e) && Number.isInteger(l(e))).map(e => [ l(e), sxNoteStringsFailSafe("sxSharedNoteStrings", pid, e).join(" ") ]).filter(e => e[1]) : [], m = o.map(e => [ e.label, hu.get(e.parentId) ]).filter(e => Number.isInteger(e[1])), f = sxNormalizeGenders(rt[e]), j = String(pz[e] || ""), y = sxNormalizeOrientations(ot[e]), b = sxNormalizeRoles(st[e]), v = sxNormalizeAgeText(lt[e]), w = sxNormalizeLocationText(ct[e]), k = String(nt[e] || ""), x = String(it[e] || ""), S = {
                            a: "capades",
                            v: 8,
                            tv: "2026-12-20.2",
                            n: n ? wt[e] || "Profile" : "Shared profile",
                            r: d
                        };
                        // Sync card (strip, not blind): the bio and terms ride truncated
                        // to the card budget (2026-11-17, ruled 3:1, v18, ~1300 combined:
                        // bio 975, terms 325). A blind card stays anonymous - no bio or
                        // terms. Everything else stays stripped.
                        i && (S.k = 1), keepId && f.length && (S.g = f), keepId && j && (S.p = j), keepId && y.length && (S.s = y), keepId && b.length && (S.w = b), keepId && !i && "function" == typeof sxNormalizeSelfLabels && sxNormalizeSelfLabels(sxSelfLabels[e]).length && (S.sl = sxNormalizeSelfLabels(sxSelfLabels[e])), 
                        keepId && v && (S.y = v), keepId && w && (S.l = w), keepId && sxCountFilledContacts(r) && (S.c = r), keepId && k && (S.b = k), 
                        keepId && x && (S.u = x), strip && !i && k && (S.b = k.slice(0, 975)), strip && !i && x && (S.u = x.slice(0, 325)), keepId && (S.e = sxClampVeilLevel(vpt[e]), vht[e] && (S.f = 1), S.j = sxClampVeilLevel(vpt[e]), vht[e] && (S.z = 1)), m.length && (S.d = m), 
                        sxX.length && (S.x = sxX), u.length && (S.m = u), p.length && (S.h = p), h.length && (S.i = h), g.length && (S.t = g);
                        const $ = keepId ? sxNormalizeTimers(mt[e]) : {};
                        Object.keys($).length && (S.q = $);
                        // Compact v9 (2026-12-13): actual-experience
                        // placements ride only under the explicit D028
                        // sharing control (owner-authorized for QR);
                        // omitted unless included, Veil-scoped, never
                        // on a blind card. `ac` rows are
                        // [index, anchorVersion, position] - lossless,
                        // absence stays absence. v9 is emitted only
                        // when actuals are present, so older readers
                        // refuse loudly instead of silently dropping
                        // the layer; without actuals the payload stays
                        // v8 exactly as before.
                        if (includeActual && !i && "function" == typeof sxActualAttach) {
                            const sxHolder = {};
                            sxActualAttach(sxHolder, pid, {mode:"qr", includeActual:true, allowedIds:(veilAllowed instanceof Set ? veilAllowed : t), passesVeil:id=>sxTopicPassesVeil(id,pid)});
                            const sxAc = Object.entries(sxHolder.actualRatings || {})
                                .filter(([id]) => a(id) && Number.isInteger(l(id)))
                                .map(([id, v]) => [ l(id), v.anchorVersion, v.position ]);
                            if (sxAc.length) { S.ac = sxAc; S.v = 9; }
                        }
                        // Cross-map identity (2026-12-16): pi carries
                        // [profileUuid, defaultName, defaultAbout] and
                        // sk the map these ratings belong to, so a
                        // card scanned on another map creates/selects
                        // the same-ID empty profile instead of importing
                        // other-map ratings. Gender/pronouns already
                        // ride as g/p. Additive fields: older readers
                        // ignore them, version unchanged. Never on a
                        // blind or identity-stripped card.
                        if (keepId && !i && "function" == typeof sxProfileIdentity) {
                            const sxIdent = sxProfileIdentity(pid);
                            if (sxIdent && sxIdent.id) {
                                S.pi = [ sxIdent.id, sxIdent.defaultName, sxIdent.defaultAbout ];
                                S.sk = ("undefined" != typeof profileSkins && profileSkins[pid]) || (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "sexcapades";
                            }
                        }
                        return S;
                    }(t.person, t.allowedIds, !1 !== t.includeProfileInfo, Boolean(t.blind), Boolean(t.stripIdentity), Boolean(t.includeActual)));
                    if ("bundle" === e) n = function(e, t, n = {}) {
                        return sxShareEnvelope(e, t.map(e => sxBuildProfileRecord(e)), n);
                    }(t.bundleKind, t.ids || [], t.extra || {}); else {
                        if ("envelope" !== e) throw new Error(`Unsupported profile export: ${e}`);
                        n = sxShareEnvelope(t.bundleKind, t.profiles || [], t.extra || {});
                    }
                }
                return this.validate("bundle" === e || "envelope" === e ? "shared" : "profile", n);
            },
            errorMessage: (e, t = "Profile import failed.") => (e && "string" == typeof e.message ? e.message.trim() : "") || t
        });
        // DECISION (sharing-sync refactor F5): sync cards NEVER
        // carry photos. serializeSyncCard is the one place that
        // rule lives: it serializes exactly like an export (Ju)
        // and then empties the photos array, because a printed
        // card is scanned back in public contexts where attached
        // photos must not travel. Do not duplicate Ju here, and
        // do not "fix" the empty photos array - it is the rule,
        // not a bug. Callers reach it via yx.serialize("sync-card")
        // or the vx wrapper below.
        function serializeSyncCard(e, t, n = "", i = !1, a = !1) {
            const r = sxShareProfileSubset(e, t, i, n, a);
            return r.photos = [], r;
        }
        function sxSerializeExportPayload(e, t, n = !1, i = "", a = !1) {
            return yx.serialize("export", {
                person: e,
                visibleIds: t,
                includeProfileInfo: n,
                displayName: i,
                blind: a
            });
        }
        function sxSerializeCardPayload(e, t, n = "", i = !1, a = !1) {
            return yx.serialize("sync-card", {
                person: e,
                visibleIds: t,
                displayName: n,
                includeProfileInfo: i,
                blind: a
            });
        }
        function sxMergeAsProfile(e, t = {}) {
            return yx.merge("profile", e, t);
        }
        function sxMergeAsShared(e, t = {}) {
            return yx.merge("shared", e, t);
        }
        function sxSwitchTestOrPaste(e) {
            const t = "kinktest" === Gk || "checklist" === Gk;
            Nk.hidden = !0, _k.hidden = !t, Dk.hidden = !t, _k.setAttribute("aria-pressed", String("test" === e)), 
            Dk.setAttribute("aria-pressed", String("paste" === e)), Rk.hidden = "test" !== e, 
            Ek.hidden = "paste" !== e, Ak.hidden = "paste" !== e, "test" === e ? (sxRenderTestQuestions(), sxArmTestTicker()) : requestAnimationFrame(() => $k.focus());
        }
        function sxChoiceButtonMarkup(e, t, n, i) {
            return `<button type="button" data-test-group="${n}" data-test-index="${i}" data-test-value="${t}" aria-pressed="false">${e}</button>`;
        }
        function sxRenderTestQuestions() {
            Xk = Object.assign({}, Xk || {}), Kk = null, Ck.hidden = !0, Lk.disabled = !0, Pk.textContent = "", 
            e.byId("previewTestAnswers").hidden = !1, "kinktest" === Gk ? (Hk.hidden = !0, 
            jk.textContent = "KinkTest · 71 activities", n(qk, 'Uses KinkTest.co.uk’s four-point scale: 1 never, 2 not my thing, 3 enjoy, 4 really enjoy or really want to try. The 71 activities run across 8 pages — answer every question on a page to unlock the next. Questions sourced from <a href="https://kinktest.co.uk/survey" target="_blank" rel="noopener noreferrer">KinkTest.co.uk</a>.'), 
            ktPage = 0, ktRender()) : (Hk.hidden = !0, jk.textContent = "Yes / No / Maybe activities", n(qk, 'Rate each item 0&ndash;5: <b>0</b> is a hard no, <b>5</b> is an enthusiastic yes. Each answer applies to both give and receive, scaled across the slider gradient (0 red &rarr; 5 green). Add optional notes per item &mdash; they import as that topic\u2019s notes. Based on the classic Yes / No / Maybe checklist.'), 
            n(Ok, (() => { let h = "", q = ""; ax.forEach((e, t) => { const c = axCat[e] || "Yes / No / Maybe"; c !== q && (q = c, h += `<h4 class="test-cat-head">${sxEscapeHtmlText(c)}</h4>`); h += `<article class="test-question ynm-q"><div class="test-question-text">${sxEscapeHtmlText(e)}</div><div class="test-answer-groups"><div class="test-choice-group ynm-scale" role="group" aria-label="Rate ${sxEscapeHtmlText(e)} from 0 to 5">${sxChoiceButtonMarkup("0", "0", "answer", t)}${sxChoiceButtonMarkup("1", "1", "answer", t)}${sxChoiceButtonMarkup("2", "2", "answer", t)}${sxChoiceButtonMarkup("3", "3", "answer", t)}${sxChoiceButtonMarkup("4", "4", "answer", t)}${sxChoiceButtonMarkup("5", "5", "answer", t)}</div></div><input type="text" class="test-note-input" data-test-note="${t}" placeholder="Notes for this item (optional)" aria-label="Notes for ${sxEscapeHtmlText(e)}"></article>`; }); return h; })())),
            Object.entries(Xk).forEach(([e, t]) => { if (!t) return; if (t.answer) { const n = Ok.querySelector(`[data-test-index="${e}"][data-test-value="${t.answer}"]`); n && n.setAttribute("aria-pressed", "true"); } if (t.note) { const i = Ok.querySelector(`[data-test-note="${e}"]`); i && (i.value = t.note); } }), sxWriteTestProgress();
        }
        function sxWriteTestProgress() {
            const e = "kinktest" === Gk ? ix.length : ax.length, t = Object.values(Xk).filter(e => e.answer).length;
            Bk.textContent = `${sxClockText(sxElapsedTestSeconds())} elapsed · ${t} of ${e} answered`;
            ktPagerState();
        }
        function sxOpenResultConverter(t, i = "auto", sxTargetId) {
            // No silent fallback (firm spec, owner ruling 2026-10-27
            // 02:47, reaffirmed 08:49; the 08:02 reversal is withdrawn):
            // a converter invoked with no recorded target gets NO
            // session target - zk stays null, the title stays neutral,
            // and nothing is prefilled from whoever happens to be on
            // screen. The active profile is never quietly used as the
            // target. sxConverterOrigin likewise keeps ONLY a recorded
            // (pressed-from) target. An explicit choice in the
            // generic-entry chooser is the only way a no-origin session
            // acquires a target, and the merge itself refuses with a
            // visible error if it is ever reached with no target at
            // all. If no profile is on screen at all, zk stays null
            // for the same reason: the merge/Load paths show a message
            // instead of ever creating a profile.
            sxClearTestTicker(), Gk = t, Kk = null, zk = sxTargetId && vt[sxTargetId] ? sxTargetId : null, sxConverterOrigin = sxTargetId && vt[sxTargetId] ? sxTargetId : null, sxFlFields = null;
            const a = function(e, t) {
                return gt[e] && gt[e][t] || null;
            }(zk, t);
            Vk = a?.fetLifeSource ?? null, Yk = a?.fetLifeDisplay ?? null, Xk = a && a.answers && "object" == typeof a.answers ? Object.assign({}, a.answers) : {}, 
            Ck.hidden = !0, Lk.disabled = !0, Pk.textContent = "", $k.value = a && "string" == typeof a.input ? a.input : "", 
            Tk.hidden = "fetlife" !== t, e.byId("fetlifeGuide") && (e.byId("fetlifeGuide").hidden = "fetlife" !== t), Sk.textContent = "Paste results", vk.classList.toggle("checklist-layout", "checklist" === t), 
            Uk.textContent = "checklist" === t ? "Preview results" : "Preview matches";
            const r = zk ? wt[zk] || "this profile" : null;
            Lk.textContent = "Load into a profile", "kinktest" === t ? (wk.textContent = r ? `Load KinkTest.co.uk results into ${r}` : "Load KinkTest.co.uk results", 
            kk.textContent = "Answer all or part of KinkTest’s 71-activity survey here.", n(xk, 'Choose 1–4 for each activity, then preview the direct topic and give/receive mappings before loading. New answers update values previously loaded from a test. KinkTest’s 1 · Never maps directly to <b>Hard Limit</b>, 2 · Not my thing maps to <b>Not Interested</b>, and 3–4 remain positive slider ratings. A manual slider rating changes only when the test moves it to a different camp; everything else stays unchanged. <a href="https://kinktest.co.uk/survey" target="_blank" rel="noopener noreferrer">KinkTest survey</a>')) : "checklist" === t ? (wk.textContent = r ? `Load Yes / No / Maybe into ${r}` : "Load Yes / No / Maybe results", 
            kk.textContent = "Paste completed results, or answer the checklist below.", n(xk, "Paste one answer per line as <b>Item: 3</b> (0&ndash;5; Yes/Maybe/No also work). Or answer the complete checklist below and tap <b>Preview answers</b> to preview the mappings. Answers scale across the slider gradient on both give and receive: 0 is red, 5 is green. Names under <b>Limits:</b> map directly to <b>Hard Limit</b>. The labels Favorite, Neutral, Fantasy Only, and Already Tried are also recognized when included in a pasted result. New answers update values previously loaded from a test; everything else stays unchanged.")) : "bdsmtest" === t ? (wk.textContent = r ? `Load BDSMtest.org results into ${r}` : "Load BDSMtest.org results", 
            kk.textContent = "Paste the role scores from the results page.", Sk.textContent = "Paste the BDSMtest result list", 
            n(xk, "Copy the result lines that look like <b>100% Dominant</b>, paste them below, then preview the mappings. Positive percentages remain slider affinity values; an exact 0% maps directly to <b>Neutral</b>. Each role maps to give, receive, or both; missing roles stay unrated. This loader never creates negative ratings or Limits. New scores update values previously loaded from a test; everything else stays unchanged.")) : (wk.textContent = r ? `Load FetLife fetishes into ${r}` : "Load FetLife fetishes", 
            kk.textContent = "Build a hypermap from a profile’s Fetishes section without sharing your FetLife password.", 
            n(xk, 'Choose the saved page file below, or paste its HTML into the box — then preview the matches. <b>Load example</b> loads a sample saved page so you can see the whole flow first. Full detail: <b>How FetLife import works</b>, just below.')), 
            sxCloseModalDialog(kg), sxOpenModalDialog(vk), "kinktest" !== t && "checklist" !== t || "test" !== i ? "kinktest" !== t && "checklist" !== t || "paste" !== i ? "kinktest" === t ? sxSwitchTestOrPaste("test") : "checklist" === t ? (Nk.hidden = !1, 
            Ek.hidden = !1, Ak.hidden = !1, Rk.hidden = !1, sxRenderTestQuestions(), sxArmTestTicker(), requestAnimationFrame(() => $k.focus())) : (Nk.hidden = !0, 
            Ek.hidden = !1, Ak.hidden = !1, Rk.hidden = !0, requestAnimationFrame(() => $k.focus())) : sxSwitchTestOrPaste("paste") : sxSwitchTestOrPaste("test"), 
            a && requestAnimationFrame(() => {
                ("kinktest" === t || "checklist" === t) && Object.keys(Xk).length ? e.byId("previewTestAnswers").click() : "kinktest" !== t && "checklist" !== t && $k.value.trim() && Uk.click();
            });
        }
        function sxRenderMatchPreview(e) {
            Kk = e, window.SX.sxUnmappedShare = "fetlife" === Gk ? (() => {
                const sxShare = [ ...(Array.isArray(Kk.unmappedFetishes) ? Kk.unmappedFetishes : []), ...(Array.isArray(Kk.suggestions) ? Kk.suggestions : []).map(s => ({
                    fetish_name: s.name,
                    list_type: "curious" === s.section ? "curious" : "into",
                    suggestion: !0,
                    parent_path: s.parentPath
                })) ];
                return sxShare.length ? sxShare : null;
            })() : null;
            const t = Object.keys(Kk.ratings).length, sxBranchRated = Object.keys(Kk.ratings).filter(e => isCatId(e) || isSubId(e)).length, sxTopicRated = t - sxBranchRated, sxSugCount = (Kk.suggestions || []).length, i = Object.keys(Kk.annotations || {}).length, a = new Set([ ...Object.keys(Kk.fantasyOnly || {}), ...Object.keys(Kk.alreadyTried || {}), ...Object.keys(Kk.neutralNodes || {}) ]).size, r = Object.keys(Kk.notes || {}).length, o = Object.keys(Kk.children || {}).length;
            Mk.textContent = `Matched ${Kk.mappedLines} of ${Kk.totalLines} result lines · ${sxTopicRated} slider-rated topics · ${sxBranchRated} slider-rated branches · ${i + a} discrete labels${sxSugCount ? ` · ${sxSugCount} suggested new ${1 === sxSugCount ? "topic" : "topics"}` : ""}${o ? ` · ${o} specific child ${1 === o ? "node" : "nodes"}` : ""}${r ? ` · ${r} with imported notes` : ""}`;
            const s = [], vaMsg = (Kk.warnings || []).find(e => /^We found “View all” links/.test(e));
            vaMsg && s.push({
                kind: "viewall",
                text: vaMsg
            }), (Kk.previewNotes || []).forEach(e => s.push({
                kind: "note",
                text: e
            })), (Kk.warnings || []).forEach(e => e !== vaMsg && s.push({
                kind: "unmatched",
                text: e
            })), (Kk.mappings || []).forEach(e => {
                const t = "string" == typeof e ? {
                    text: e,
                    tertiary: !1
                } : e;
                s.push({
                    kind: t.tertiary ? "tertiary" : "match",
                    text: t.text
                });
            }), (Kk.suggestions || []).forEach(e => {
                s.push({
                    kind: "suggestion",
                    text: `${e.name} — suggested under ${e.parentPath}`
                });
            }), Kk.bestFit.length && s.push({
                kind: "note",
                text: `${Kk.bestFit.length} best-fit mapping${1 === Kk.bestFit.length ? "" : "s"}: ${Kk.bestFit.slice(0, 6).join(" ")}`
            }), n(Ik, s.map(e => `<li class="preview-${e.kind}">${sxEscapeHtmlText(e.text)}</li>`).join("")), 
            Ck.hidden = !1, Lk.disabled = 0 === t && 0 === i && 0 === a && 0 === r, Pk.textContent = Lk.disabled ? "Nothing matched. Check the expected format above." : "";
        }
        function sxRunConverterPreview() {
            try {
                if (zk && !vt[zk]) return void (Pk.textContent = "The profile these results were opened for is no longer available.");
                const e = "fetlife" === Gk && null !== Vk && $k.value === Yk ? Vk : $k.value;
                if ("fetlife" === Gk && !sxFlFields) sxFlFields = sxScrapeFetLifeProfile(e);
                sxRenderMatchPreview(yx.parse(Gk, e));
            } catch (t) {
                try {
                    Pk.textContent = "Preview failed: " + (t && t.message || t);
                } catch (e) { window.SX.sxErrLog("preview-label", e); }
            }
        }
        function sxRatingCampText(e) {
            return e > 35 ? "for" : e >= 0 ? "curious" : "against";
        }
        function sxCloseResultConverter() {
            sxClearTestTicker(), sxCloseModalDialog(vk);
        }
        async function sxInflatePngProfile(e) {
            if ("DecompressionStream" in window) try {
                const t = new Blob([ e ]).stream().pipeThrough(new DecompressionStream("deflate"));
                return new Uint8Array(await new Response(t).arrayBuffer());
            } catch (e) { window.SX.sxErrLog("app", e); }
            return function(e) {
                if (e.length < 6 || (e[0] << 8 | e[1]) % 31 != 0 || 8 != (15 & e[0]) || 32 & e[1]) throw new Error("The PNG profile data is not readable.");
                let t = 2, n = [], i = 0, a = !1;
                for (;!a; ) {
                    if (t + 5 > e.length - 4) throw new Error("The PNG profile data is incomplete.");
                    const r = e[t++];
                    if (a = Boolean(1 & r), r >>> 1 & 3) throw new Error("The PNG profile data needs a newer browser.");
                    const o = e[t] | e[t + 1] << 8, s = e[t + 2] | e[t + 3] << 8;
                    if (t += 4, 65535 & (o ^ ~s) || t + o > e.length - 4) throw new Error("The PNG profile data is incomplete.");
                    const l = e.slice(t, t + o);
                    n.push(l), i += l.length, t += o;
                }
                const r = new Uint8Array(i);
                let o = 0;
                n.forEach(e => {
                    r.set(e, o), o += e.length;
                });
                // Rank 5: the zlib stream ends in an Adler-32 checksum
                // over the decompressed bytes - the integrity check the
                // format already carries. The old code reserved those
                // four bytes in its bounds checks but never compared
                // them, so a stream with a damaged checksum could still
                // inflate here after DecompressionStream refused it.
                let sxAdlerA = 1, sxAdlerB = 0;
                for (let sxK = 0; sxK < r.length; sxK++) sxAdlerA = (sxAdlerA + r[sxK]) % 65521, sxAdlerB = (sxAdlerB + sxAdlerA) % 65521;
                const sxAdlerWant = (e[e.length - 4] << 24 | e[e.length - 3] << 16 | e[e.length - 2] << 8 | e[e.length - 1]) >>> 0;
                if ((sxAdlerB << 16 | sxAdlerA) >>> 0 !== sxAdlerWant) throw new Error("The PNG profile data is damaged or incomplete.");
                return r;
            }(e);
        }
        function sxCloseContactDialog() {
            Tf && URL.revokeObjectURL(Tf), Tf = null, Fg.removeAttribute("href"), Fg.removeAttribute("download"), 
            Tg.replaceChildren(), Ng.textContent = "", sxCloseModalDialog(Lg);
        }
        function sxApplyImportedVcard(t, i) {
            const a = function(e) {
                const t = String(e || "").replace(/\r\n[ \t]/g, "").split(/\r?\n/), n = sxNormalizeContactRecord({}), i = Object.fromEntries(Object.entries(Kv).map(([e, t]) => [ t, e ]));
                let a = "";
                return t.forEach(e => {
                    const t = e.indexOf(":");
                    if (t < 1) return;
                    const r = e.slice(0, t).toUpperCase().split(";")[0], o = sxUnescapeVcardText(e.slice(t + 1).trim());
                    if ("FN" === r) a = o; else if (i[r]) n[i[r]] = o; else if ("TEL" === r) n.phone = o; else if ("EMAIL" === r) n.email = o; else if ("X-CUSTOM-SITE" === r) {
                        const e = o.split("~~~");
                        3 === e.length && n.customSites.push({
                            site: sxUnescapeVcardText(e[0]),
                            url: sxUnescapeVcardText(e[1]),
                            username: sxUnescapeVcardText(e[2])
                        });
                    } else if ("URL" === r) {
                        const e = _v.find(e => {
                            const t = sxBuildProfileSiteUrl(e, "").replace(/\/$/, "");
                            return t && o.toLowerCase().startsWith(t.toLowerCase());
                        });
                        e && (n[e] = o);
                    }
                }), {
                    name: a,
                    contact: sxNormalizeContactRecord(n)
                };
            }(t), r = a.contact;
            if (!i || !sxCountFilledContacts(r)) return;
            ut[i] = r, Tf && URL.revokeObjectURL(Tf), Tf = URL.createObjectURL(new Blob([ t ], {
                type: "text/vcard;charset=utf-8"
            }));
            const o = [], s = new Map;
            [ [ "telegram", "Telegram" ], [ "linktree", "linktr.ee" ], [ "fetlife", "FetLife" ], [ "chaturbate", "Chaturbate" ], [ "stripchat", "Stripchat" ], [ "myfreecams", "MyFreeCams" ], [ "pornhub", "PornHub" ], [ "xvideos", "XVideos" ], [ "xhamster", "xHamster" ], [ "onlyfans", "OnlyFans" ], [ "reddit", "Reddit" ], [ "x", "X" ] ].forEach(([e, t]) => {
                const n = r[e];
                if (!n) return;
                const i = n.toLowerCase();
                s.has(i) || s.set(i, {
                    sites: [],
                    user: n,
                    at: !1
                });
                const a = s.get(i);
                a.sites.push({
                    label: t,
                    href: sxBuildProfileSiteUrl(e, n)
                }), "telegram" === e && (a.at = !0);
            }), (r.customSites || []).forEach(e => {
                if (!e.username) return;
                const t = e.username.toLowerCase();
                s.has(t) || s.set(t, {
                    sites: [],
                    user: e.username,
                    at: !1
                }), s.get(t).sites.push({
                    label: e.site,
                    href: e.url
                });
            }), s.forEach(e => {
                const t = e.sites.map(e => `<a href="${sxEscapeHtmlText(e.href)}" target="_blank" rel="noopener noreferrer"><strong>${sxEscapeHtmlText(e.label)}</strong></a>`).join(", ");
                o.push(`<div class="imported-contact-row"><span>${t}</span><span>${sxEscapeHtmlText((e.at ? "@" : "") + e.user)}</span></div>`);
            }), r.phone && o.push(`<div class="imported-contact-row"><strong>Phone</strong><a href="${sxEscapeHtmlText("tel:" + r.phone.replace(/[^+\d]/g, ""))}" target="_blank" rel="noopener noreferrer">${sxEscapeHtmlText(r.phone)}</a></div>`), 
            r.email && o.push(`<div class="imported-contact-row"><strong>Email</strong><a href="${sxEscapeHtmlText("mailto:" + r.email)}" target="_blank" rel="noopener noreferrer">${sxEscapeHtmlText(r.email)}</a></div>`), 
            n(Tg, o.join("")), e.byId("importedContactTitle").textContent = `Contact info for ${a.name || wt[i] || "profile"}`, 
            Fg.href = Tf, Fg.download = `${String(a.name || wt[i] || "contact").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").trim() || "contact"}.vcf`, 
            Ng.textContent = "", sxOpenModalDialog(Lg);
        }
