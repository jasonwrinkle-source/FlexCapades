        function sxScrapeFetLifeProfile(raw) {
            try {
                const html = sxMimeHtmlText(String(raw || "")) || String(raw || "");
                if (!/<(?:html|body|main|section|article|div|h1)\b/i.test(html)) return null;
                const doc = (new DOMParser).parseFromString(html, "text/html");
                doc.querySelectorAll("script,style,noscript,svg,iframe").forEach(e => e.remove());
                const clean = s => String(s || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(), out = {};
                const h1 = doc.querySelector("h1");
                if (h1) for (const span of h1.querySelectorAll("span")) {
                    const m = clean(span.textContent).match(/^(\d{2,3})([A-Za-z]{1,3})\b/);
                    if (!m) continue;
                    const age = sxNormalizeAgeText(m[1]);
                    age && (out.age = age);
                    const gender = {
                        M: "man",
                        F: "woman",
                        GF: "genderfluid"
                    }[m[2].toUpperCase()];
                    gender && (out.gender = [ gender ]);
                    break;
                }
                const reserved = new Set([ "settings", "fetishes", "kinktionary", "search", "login", "join", "signup", "home", "explore", "kinksters", "users", "profile" ]);
                let username = "";
                for (const frame of doc.querySelectorAll("turbo-frame[src]")) {
                    const m = (frame.getAttribute("src") || "").match(/^\/([A-Za-z0-9_.-]+)\/profile\/fetishes/);
                    if (m) {
                        username = m[1];
                        break;
                    }
                }
                if (!username) {
                    const canon = doc.querySelector('link[rel="canonical"]'), og = doc.querySelector('meta[property="og:url"]'), url = canon && canon.getAttribute("href") || og && og.getAttribute("content") || "", m = url.match(/^https?:\/\/(?:www\.)?fetlife\.com\/([A-Za-z0-9_.-]+)\/?(?:[?#].*)?$/i);
                    m && (username = m[1]);
                }
                if (!username) for (const a of doc.querySelectorAll("a[href]")) {
                    const m = (a.getAttribute("href") || "").match(/^https?:\/\/(?:www\.)?fetlife\.com\/([A-Za-z0-9_.-]+)\/(?:activity|pictures|writings|events|groups|profile)\b/i);
                    if (m) {
                        username = m[1];
                        break;
                    }
                }
                username && !reserved.has(username.toLowerCase()) && (out.username = username);
                const rowTerms = label => {
                    for (const div of doc.querySelectorAll("div")) {
                        if (div.children.length || clean(div.textContent) !== label) continue;
                        const cell = div.nextElementSibling;
                        if (!cell) return null;
                        const clone = cell.cloneNode(!0);
                        clone.querySelectorAll("[data-popover-template]").forEach(e => e.remove());
                        const terms = [], seen = new Set;
                        return clone.textContent.split(",").forEach(piece => {
                            const term = clean(piece);
                            term && term.length <= 60 && !seen.has(term) && (seen.add(term), terms.push(term));
                        }), terms.length ? terms : null;
                    }
                    return null;
                }, pickValues = (selectEl, terms) => {
                    if (!selectEl || !terms) return null;
                    const vals = [], seen = new Set;
                    return terms.forEach(term => {
                        const key = sxNormalizeTermText(term), slug = term.toLowerCase().replace(/\s+/g, "-");
                        [ ...selectEl.options ].forEach(opt => {
                            const label = clean(opt.textContent).replace(/\s*\([^()]*\)\s*$/, "");
                            (sxNormalizeTermText(label) === key || opt.value === slug) && !seen.has(opt.value) && (seen.add(opt.value), vals.push(opt.value));
                        });
                    }), vals.length ? vals : null;
                };
                const orientation = pickValues(Ug, rowTerms("Orientation"));
                orientation && (out.orientation = orientation);
                const role = pickValues(Gg, rowTerms("Roles"));
                role && (out.role = role);
                const pronouns = rowTerms("Pronouns");
                pronouns && (out.pronouns = pronouns.join(", "));
                for (const h2 of doc.querySelectorAll("h2")) {
                    if (!/^about\b/i.test(clean(h2.textContent))) continue;
                    const siblings = [];
                    let story = null;
                    for (let sib = h2.nextElementSibling; sib; sib = sib.nextElementSibling) {
                        if (sib.matches("h2,h3") || sib.querySelector("h2,h3")) break;
                        sib.matches(".story__copy") && !story && (story = sib), siblings.push(sib);
                    }
                    const nodes = story ? [ story ] : siblings;
                    if (nodes.length) {
                        const text = nodes.map(src => {
                            const clone = src.cloneNode(!0);
                            return clone.querySelectorAll("br").forEach(br => br.replaceWith(doc.createTextNode("\n"))), 
                            clone.querySelectorAll("p").forEach(p => p.appendChild(doc.createTextNode("\n"))), clone.textContent;
                        }).join("\n").split(/\r\n|[\r\n]/).map(line => line.replace(/\u00a0/g, " ").replace(/[^\S\n]+/g, " ").trim()).filter(Boolean).join("\n");
                        text && (out.about = text.slice(0, 1500));
                    }
                    break;
                }
                return Object.keys(out).length ? out : null;
            } catch (err) {
                return window.SX.sxErrLog("fetlife-autopopulate-scrape", err), null;
            }
        }
        function sxStageFetLifeProfile(target, fields) {
            if (!sxOpenProfileDetails(target)) return;
            const sc = ut[target] || {}, filled = v => String(v || "").trim().length > 0;
            fields.gender && !sxNormalizeGenders(rt[target] || []).length && sxApplyGenderSelection(fields.gender), fields.orientation && !sxNormalizeOrientations(ot[target] || []).length && sxApplyOrientationSelection(fields.orientation), 
            fields.role && !sxNormalizeRoles(st[target] || []).length && sxApplyRoleSelection(fields.role), fields.age && !filled(lt[target]) && (Kg.value = fields.age), fields.about && !filled(nt[target]) && (im.value = fields.about), 
            fields.username && !filled(sc.fetlife) && stageContactUsername(fields.username), fields.pronouns && !filled(pz[target]) && (Pz.value = String(fields.pronouns).trim().slice(0, 60)), sxRefreshGenderPicker(), sxCloseGenderPicker(), sxCloseOrientationPicker(), sxRefreshRolePicker(), sxCloseRolePicker(), sxRefreshAboutCounts(), 
            sm.textContent = "Filled in from the FetLife page you loaded — check them over, then Save to keep them. Close without saving to discard them.";
        }
        function sxOpenStagedProfile(target, fields) {
            let tries = 0, clear = 0;
            const tick = () => {
                if (_g.open) return;
                if (++tries > 100) return;
                const rd = e.byId("importResultDialog"), bd = e.byId("fetlifeBroadDialog");
                if (clear = rd && rd.open || bd && bd.open ? 0 : clear + 1, clear >= 2) {
                    try {
                        sxStageFetLifeProfile(target, fields);
                    } catch (err) {
                        window.SX.sxErrLog("fetlife-autopopulate-stage", err);
                    }
                    return;
                }
                /* raw timer: must survive bfcache/pagehide — poll: dialog close then stage profile */ window.setTimeout(tick, 300);
            };
            /* raw timer: must survive bfcache/pagehide — poll: dialog close then stage profile */ window.setTimeout(tick, 350);
        }
        Ok.addEventListener("click", e => {
            const v = __sxClosestAction(e.target, "ktNav");
            if (v) return void ktNavGo(v.getAttribute("data-kt-nav"));
            const t = __sxClosestAction(e.target, "testIndex");
            if (!t) return;
            const n = t.dataset.testIndex, i = t.dataset.testGroup;
            Xk[n] || (Xk[n] = {}), Ok.addEventListener("input", e => { const t = __sxClosestAction(e.target, "testNote"); if (!t) return; const n = t.getAttribute("data-test-note"); Xk[n] || (Xk[n] = {}), Xk[n].note = t.value; }), Xk[n][i] = t.dataset.testValue, __sxClosestAction(t, "testChoiceGroup").querySelectorAll("button").forEach(e => e.setAttribute("aria-pressed", String(e === t))), 
            sxWriteTestProgress();
        }), _k.addEventListener("click", () => sxSwitchTestOrPaste("test")), Dk.addEventListener("click", () => sxSwitchTestOrPaste("paste")), 
        e.byId("previewTestAnswers") && e.byId("previewTestAnswers").addEventListener("click", () => {
            const e = function() {
                if ("kinktest" === Gk) {
                    const e = {}, t = {}, n = {}, i = [], a = [];
                    let r = 0;
                    return ix.forEach((o, s) => {
                        const l = Xk[s] && Xk[s].answer;
                        if (!l) return;
                        o.id = migrateNodeKey(o.id);
                        let c = "";
                        if ("1" === l) t[o.id] = "limit", n[o.id] = !0, c = "Hard Limit"; else if ("2" === l) t[o.id] = "notinterested", 
                        n[o.id] = !0, c = "Not Interested"; else {
                            const t = {
                                3: 33,
                                4: 100
                            }[l];
                            sxPushFlankSample(e, o.id, o.direction, t), c = String(t);
                        }
                        i.push(`#${o.number} ${o.question} → ${sxNodePath(o.id)} · ${o.direction} · ${c}`), r++;
                    }), sxMeanFlankRatings(e, {
                        annotations: t,
                        discreteNodes: n,
                        mappedLines: r,
                        totalLines: ix.length,
                        warnings: a,
                        bestFit: [],
                        mappings: i
                    });
                }
                const e = {}, t = {}, p = {}, n = {}, i = {}, a = [], r = [];
                let o = 0;
                const sxSug = [];
                const s = (t, n, i) => {
                    (e[t] || (e[t] = {}), e[t][n] = i);
                };
                const v = { "0": 0, "1": 20, "2": 40, "3": 60, "4": 80, "5": 100 };
                return ax.forEach((e, l) => {
                    const c = Xk[l] || {}, cc = axCat[e] || "Yes / No / Maybe",
                        ha = c.answer && void 0 !== v[c.answer], nt = c.note && c.note.trim();
                    if (!ha && !nt) return;
                    const sxMR = sxImportMatchResolve(e, i, sxMatchHtmlFetish);
                    const d = sxMR.match;
                    if (!d) return void (ha && r.push(`${cc} / “${e}” has no matching topic and was skipped.`));
                    const u = sxMR.resolved;
                    if (u) {
                        ha && (s(u.id, "give", v[c.answer]), s(u.id, "receive", v[c.answer]), a.push({
                            text: `${cc} / ${e} → ${sxNodePath(u.id)} · give + receive · ${v[c.answer]}`,
                            tertiary: !1
                        }), o++), u.suggestion && sxSug.push({
                            name: u.suggestion.name,
                            parentId: u.id,
                            parentPath: sxNodePath(u.id),
                            section: "",
                            direction: "both",
                            value: v[c.answer]
                        });
                        nt && (p[u.id] = (p[u.id] ? p[u.id] + " · " : "") + nt);
                    } else ha && r.push(`${cc} / “${e}” maps only to a broad branch, so it was skipped; rate its individual topics instead.`);
                }), {
                    ratings: e,
                    annotations: t,
                    discreteNodes: n,
                    children: i,
                    suggestions: sxSug,
                    notes: p,
                    mappedLines: o,
                    totalLines: ax.length,
                    warnings: r,
                    bestFit: [],
                    mappings: a
                };
            }();
            e.mappedLines ? (sxRenderMatchPreview(e), Ck.scrollIntoView({
                block: "nearest"
            })) : Pk.textContent = "Choose at least one answer first.";
        }), Wk.addEventListener("click", () => {
            const e = ax.map((e, t) => {
                const n = Xk[t] && Xk[t].answer;
                return n ? `${e}: ${n[0].toUpperCase() + n.slice(1)}, S` : "";
            }).filter(Boolean);
            e.length ? ($k.value = e.join("\n"), $k.dispatchEvent(new Event("input", {
                bubbles: !0
            })), sxRunConverterPreview(), Ck.scrollIntoView({
                block: "nearest"
            })) : Pk.textContent = "Choose at least one answer first.";
        }), e.all("[data-converter]").forEach(e => e.addEventListener("click", () => sxOpenResultConverter(e.dataset.converter, e.dataset.converterMode || "auto"))), 
        e.all("[data-test-choice]").forEach(t => t.addEventListener("click", () => {
            const n = Xy || Mt;
            sxCloseModalDialog(e.byId("testChooserDialog")), Xy = null, n && vt[n] && sxOpenResultConverter(t.dataset.testChoice, "test", n);
        })), e.byId("rateInListViewChoice") && e.byId("rateInListViewChoice").addEventListener("click", () => {
            const t = Xy || Mt;
            sxCloseModalDialog(e.byId("testChooserDialog")), Xy = null, t && vt[t] && (t !== Mt && sxLoadProfileMap(t), sxOpenHotList(t));
        }), e.byId("closeTestChooser") && e.byId("closeTestChooser").addEventListener("click", sxCloseTestChooser), e.byId("testChooserDialog") && e.byId("testChooserDialog").addEventListener("click", e => {
            "testChooserDialog" === e.target.id && sxCloseTestChooser();
        }), e.byId("testChooserDialog") && e.byId("testChooserDialog").addEventListener("cancel", e => {
            e.preventDefault(), sxCloseTestChooser();
        }), e.byId("closeConverter") && (e.byId("closeConverter").onclick = sxCloseResultConverter), vk.addEventListener("click", e => {
            e.target === vk && sxCloseResultConverter();
        }), vk.addEventListener("cancel", e => {
            e.preventDefault(), sxCloseResultConverter();
        }), e.byId("loadConverterExample") && (e.byId("loadConverterExample").onclick = () => {
            Vk = null, Yk = null, $k.value = "fetlife" === Gk ? fetlifeSampleHtml : "checklist" === Gk ? ax.map((e, t) => `${e}: ${t % 6}`).join("\n") : nx[Gk] || "", 
            Ck.hidden = !0, Lk.disabled = !0, Pk.textContent = "", "fetlife" === Gk && sxRunConverterPreview();
        }), Tk && (Tk.onclick = () => Fk.click()), Fk.addEventListener("change", e => {
            const t = e.target.files[0];
            if (!t) return;
            const n = new FileReader;
            n.onload = () => {
                const i = sxFetishSectionFromPage(String(n.result || ""));
                sxFlFields = sxScrapeFetLifeProfile(String(n.result || ""));
                Vk = i.text, Yk = function(e) {
                    const t = {
                        into: [],
                        curious: [],
                        soft: [],
                        hard: [],
                        favorite: [],
                        not: [],
                        neutral: [],
                        fantasy: [],
                        tried: []
                    }, n = {}, i = {
                        into: "Into",
                        curious: "Curious about",
                        soft: "Soft limits",
                        hard: "Hard limits",
                        favorite: "Favorites",
                        not: "Not into",
                        neutral: "Neutral",
                        fantasy: "Fantasy only",
                        tried: "Already tried"
                    }, a = {
                        into: "into",
                        interests: "into",
                        favorites: "favorite",
                        favorite: "favorite",
                        "curious about": "curious",
                        curious: "curious",
                        neutral: "neutral",
                        "soft limits": "soft",
                        "soft limit": "soft",
                        "hard limits": "hard",
                        "hard limit": "hard",
                        "not into": "not",
                        "not interested": "not",
                        "fantasy only": "fantasy",
                        "already tried": "tried"
                    }, r = {
                        giving: "giving",
                        "as a top": "giving",
                        top: "giving",
                        receiving: "receiving",
                        "as a bottom": "receiving",
                        bottom: "receiving",
                        both: "giving and receiving",
                        switch: "giving and receiving",
                        "giving and receiving": "giving and receiving",
                        "giving receiving": "giving and receiving",
                        "everything to do with it": "everything to do with it",
                        watching: "watching",
                        wearing: "wearing",
                        "watching others wear": "watching others wear",
                        "watching others wearing": "watching others wear"
                    };
                    let o = null, s = null;
                    sxLinesFromFetishPaste(String(e || "")).forEach(e => {
                        const i = e.replace(/\u00a0/g, " ").replace(/^[\s•·*]+|[\s•·*]+$/g, "").trim();
                        if (!i) return;
                        const l = sxNormalizeTermText(i), c = l.replace(/\s+\d+$/, "");
                        if (a[c]) return o = a[c], void (s = null);
                        if (r[c]) return void (s = r[c]);
                        if ([ "fetishes", "kinks", "fetish list", "kink list", "edit", "show more", "show less" ].includes(l) || /^(?:view|show)\s+all\b/i.test(i) || /^https?:\/\//i.test(i)) return;
                        let d = i.split(/\t+|\s*\|\s*|\s+[—–]\s+/).map(e => e.trim()).filter(Boolean);
                        if (1 === d.length) {
                            const e = i.match(/^(.+?):\s*(.+)$/);
                            e && (d = [ e[1], e[2] ]);
                        }
                        const u = (d.shift() || "").replace(/^[-*•·\d.)\s]+/, "").trim();
                        if (!u) return;
                        let p = d.join(" ").trim(), h = o;
                        const g = sxNormalizeTermText(p), m = Object.keys(a).sort((e, t) => t.length - e.length).find(e => new RegExp(`(?:^|\\b)${e.replace(/ /g, "\\s+")}(?:\\b|$)`, "i").test(g));
                        if (m && (h = a[m], p = p.replace(new RegExp(`(?:^|[·—–,;|\\s])${m.replace(/ /g, "\\s+")}(?=$|[·—–,;|\\s])`, "i"), " ").replace(/^[\s,;|·—–]+|[\s,;|·—–]+$/g, "").trim()), 
                        !h) return;
                        const f = Object.keys(r).find(e => new RegExp(`(?:^|\\b)${e.replace(/ /g, "\\s+")}(?:\\b|$)`, "i").test(sxNormalizeTermText(p))), y = p || (f ? r[f] : s), b = y ? `${u} — ${y}` : u, v = sxNormalizeTermText(b);
                        n[h] || (n[h] = new Set), n[h].has(v) || (t[h].push(b), n[h].add(v));
                    });
                    const l = [ "into", "curious", "soft", "hard" ], c = [ "favorite", "not", "neutral", "fantasy", "tried" ];
                    if ([ ...l, ...c ].some(e => t[e].length)) {
                        const e = l.map(e => `${i[e]}: ${t[e].join(", ")}`);
                        return c.filter(e => t[e].length).forEach(n => e.push(`${i[n]}: ${t[n].join(", ")}`)), 
                        e.join("  ");
                    }
                    return String(e || "").replace(/FETLIFE_SECTION_HEADING_[1-6]/gi, " ").split(/\r\n|[\r\n]/).map(e => e.replace(/\u00a0/g, " ").replace(/[^\S\n]+/g, " ").trim().replace(/^,+\s*|\s*,+$/g, "")).filter(Boolean).join(", ");
                }(i.text), $k.value = Yk, Ck.hidden = !0, Lk.disabled = !0, Kk = null, Pk.textContent = i.missingSection ? `Opened ${t.name}, but the Fetishes section isn't in this file, so nothing was loaded. FetLife keeps that section in a separate frame that only a single-file save captures: open the profile, scroll to the Fetishes area and expand every subsection, then save the page again as 'Webpage, Single File' (.mhtml) — not 'HTML Only' — and load the new file. Or open fetlife.com/<username>/profile/fetishes and save that page instead.` : `Opened ${t.name}${i.sectionFound ? " and isolated its Fetishes section" : ""}. Preview the matches before loading them.`, 
                e.target.value = "";
            }, n.onerror = () => {
                Pk.textContent = "Could not read that saved page.", e.target.value = "";
            }, n.readAsText(t);
        }), (e.byId("previewConverter") || {}).onclick = sxRunConverterPreview, Lk && (Lk.onclick = function() {
            if (Kk && !Lk.disabled) {
                const sxIds = Object.keys(wt).filter(e => Boolean(vt[e]) && !(ft[e] && "group" === ft[e].kind));
                if (!sxIds.length) return void (Pk.textContent = Object.keys(wt).some(e => Boolean(vt[e])) ? "Only pair/group profiles are open, and test results can't be loaded directly into a pair. Open one of the pair's own profiles first." : "No profile exists to load these results into.");
                // No second dialogue on a pressed-tab Load
                // (split-center stage, 2026-10-27): when this
                // converter session was opened from a profile tab's
                // Load menu, its origin is already the target - load
                // straight into it instead of asking again. Sessions
                // with no pressed-tab origin keep the chooser below.
                // Caller-tab re-import (owner ruling 2026-10-30): a
                // pair/group origin is NOT a direct target - the merge
                // itself refuses pair targets, so a direct load here
                // would strand the session on that refusal with no way
                // to pick a member profile. Pair origins fall through
                // to the chooser, which excludes pairs with its
                // explanation, exactly as the first-import prompt does.
                if (sxConverterOrigin && vt[sxConverterOrigin] && !(ft[sxConverterOrigin] && "group" === ft[sxConverterOrigin].kind)) {
                    const sxDirect = sxConverterOrigin;
                    try {
                        const sxMerged = yx.merge("converter", Kk, {
                            target: sxDirect,
                            type: Gk
                        });
                        if ("fetlife" === Gk && sxFlFields && vt[sxDirect]) {
                            const sxFields = sxFlFields;
                            sxFlFields = null, sxOpenStagedProfile(sxDirect, sxFields);
                        }
                        return sxMerged;
                    } catch (e) {
                        return void (Pk.textContent = yx.errorMessage(e, "Those results could not be loaded."));
                    }
                }
                const sxDlg = document.createElement("dialog");
                sxDlg.className = "converter-target-dialog";
                const sxClosePrompt = function() {
                    sxCloseModalDialog(sxDlg), sxDlg.remove();
                }, sxTitle = document.createElement("h3");
                sxTitle.textContent = "Load into which profile?", sxDlg.appendChild(sxTitle), Object.keys(wt).some(e => vt[e] && ft[e] && "group" === ft[e].kind) && (() => {
                    const sxNote = document.createElement("p");
                    sxNote.textContent = "Pair/group profiles are not listed: test results can't be loaded directly into a pair, because a pair's numbers are computed from its source profiles. Pick one of the pair's own profiles instead.", sxDlg.appendChild(sxNote);
                })();
                sxIds.forEach(sxId => {
                    const sxBtn = document.createElement("button");
                    // Neutral chooser (firm spec, reaffirmed
                    // 2026-10-27 08:49): every profile is listed by
                    // plain name only - no on-screen marking,
                    // no preselection, and no button is focused as a
                    // default. The list stays neutral until the user
                    // explicitly chooses; that explicit choice, not
                    // whoever is on screen, is the target.
                    sxBtn.type = "button", sxBtn.textContent = wt[sxId], sxBtn.onclick = function() {
                        sxClosePrompt();
                        try {
                            const sxMerged = yx.merge("converter", Kk, {
                                target: sxId,
                                type: Gk
                            });
                            if ("fetlife" === Gk && sxFlFields && sxId && vt[sxId]) {
                                const sxFields = sxFlFields;
                                sxFlFields = null, sxOpenStagedProfile(sxId, sxFields);
                            }
                            return sxMerged;
                        } catch (e) {
                            Pk.textContent = yx.errorMessage(e, "Those results could not be loaded.");
                        }
                    }, sxDlg.appendChild(sxBtn);
                });
                const sxCancel = document.createElement("button");
                sxCancel.type = "button", sxCancel.textContent = "Cancel", sxCancel.onclick = function() {
                    sxClosePrompt();
                }, sxDlg.appendChild(sxCancel), sxDlg.addEventListener("cancel", () => {
                    sxClosePrompt();
                }), sxDlg.addEventListener("close", () => {
                    sxDlg.remove();
                }), document.body.appendChild(sxDlg), sxOpenModalDialog(sxDlg);
            }
        }), $k.addEventListener("input", () => {
            sxFlFields = null, Vk = null, Yk = null, Ck.hidden = !0, Lk.disabled = !0, Kk = null, Pk.textContent = "";
        }), e.byId("closeImportedContact") && (e.byId("closeImportedContact").onclick = sxCloseContactDialog), e.byId("doneImportedContact") && (e.byId("doneImportedContact").onclick = sxCloseContactDialog), 
        Lg.addEventListener("click", e => {
            e.target === Lg && sxCloseContactDialog();
        }), Lg.addEventListener("cancel", e => {
            e.preventDefault(), sxCloseContactDialog();
        }), Fg.addEventListener("click", () => {
            Ng.textContent = "Your device will open or download the contact card.";
        });
        const Nx = e.byId("fileInput"), _x = e.byId("qrImageInput"), Dx = e.byId("qrCameraPanel"), Rx = e.byId("qrCameraVideo");
        let Ox = null, Bx = 0;
        function sxFilterQrLuma(e, t, n = 128) {
            const i = new Uint8ClampedArray(e.length);
            for (let a = 0; a < e.length; a += 4) {
                const r = .299 * e[a] + .587 * e[a + 1] + .114 * e[a + 2];
                let o;
                o = "contrast" === t ? Math.max(0, Math.min(255, 1.55 * (r - 128) + 128)) : r < n ? 0 : 255, 
                i[a] = i[a + 1] = i[a + 2] = o, i[a + 3] = 255;
            }
            return i;
        }
        function sxYieldToNextFrame() {
            return new Promise(e => requestAnimationFrame(() => t.setTimeout(e, 0)));
        }
        async function sxDecodeCanvasQr(e, t, n = 1 / 0) {
            const i = e.getImageData(0, 0, t.width, t.height), a = {
                inversionAttempts: "dontInvert"
            };
            await sxYieldToNextFrame();
            let r = jsQR(i.data, i.width, i.height, a);
            if (r && r.data) return r.data;
            if (performance.now() > n) return null;
            const o = sxFilterQrLuma(i.data, "contrast");
            if (await sxYieldToNextFrame(), r = jsQR(o, i.width, i.height, a), r && r.data) return r.data;
            if (performance.now() > n) return null;
            const s = sxFilterQrLuma(o, "threshold", function(e) {
                const t = new Uint32Array(256);
                let n = 0, i = 0;
                for (let a = 0; a < e.length; a += 4) {
                    const r = Math.round(.299 * e[a] + .587 * e[a + 1] + .114 * e[a + 2]);
                    t[r]++, i += r, n++;
                }
                let a = 0, r = 0, o = -1, s = 128;
                for (let e = 0; e < 256; e++) {
                    if (a += t[e], !a) continue;
                    const l = n - a;
                    if (!l) break;
                    r += e * t[e];
                    const c = r / a, d = (i - r) / l, u = a * l * (c - d) * (c - d);
                    u > o && (o = u, s = e);
                }
                return s;
            }(o));
            return await sxYieldToNextFrame(), r = jsQR(s, i.width, i.height, {
                inversionAttempts: "attemptBoth"
            }), r && r.data || null;
        }
        function sxParseScp4Chunk(e) {
            const t = String(e || "").match(/^SCP4:([0-9A-Z]+):(\d+):(\d+):([\s\S]*)$/);
            if (!t) return null;
            const n = Number(t[2]), i = Number(t[3]);
            return !Number.isInteger(n) || !Number.isInteger(i) || n < 1 || i < 2 || n > i || i > 99 ? null : {
                bundleId: t[1],
                index: n,
                total: i,
                data: t[4]
            };
        }
        async function sxScanProfileQrImage(e, t = !1) {
            if ("function" != typeof window.jsQR && (window.SX.loadQrScanner && await window.SX.loadQrScanner(), 
            "function" != typeof window.jsQR)) throw new Error("The QR reader did not load.");
            const n = e instanceof HTMLVideoElement, i = n ? e : "function" == typeof createImageBitmap && e instanceof Blob ? await createImageBitmap(e) : await sxLoadImageSrc(await sxBlobToDataUrl(e)), a = n ? e.videoWidth : i.naturalWidth || i.width, r = n ? e.videoHeight : i.naturalHeight || i.height, o = [], s = new Set, l = performance.now() + (n ? 900 : 8500), c = e => !(!e || s.has(e) || (s.add(e), 
            o.push(e), 0));
            if (!a || !r) return n || "function" != typeof i.close || i.close(), t ? [] : null;
            if ("function" == typeof BarcodeDetector) try {
                const e = new BarcodeDetector({
                    formats: [ "qr_code" ]
                }), n = await e.detect(i);
                for (const e of n || []) c(e.rawValue);
                if (o.length && !t) return o[0];
            } catch (e) { window.SX.sxErrLog("app", e); }
            const d = n ? [ [ 0, 0, a, r, 1100 ] ] : [ [ .755 * a, .69 * r, .235 * a, .235 * r, 1320 ], [ .72 * a, .62 * r, .28 * a, .38 * r, 1120 ], [ 0, .62 * r, .32 * a, .38 * r, 1120 ], [ 0, 0, .34 * a, .38 * r, 1120 ], [ .66 * a, 0, .34 * a, .38 * r, 1120 ], [ 0, 0, a, r, 1200 ], [ .5 * a, .5 * r, .5 * a, .5 * r, 1120 ], [ 0, .5 * r, .5 * a, .5 * r, 1120 ], [ .5 * a, 0, .5 * a, .5 * r, 1120 ], [ 0, 0, .5 * a, .5 * r, 1120 ] ], u = new Set, p = e => {
                const n = sxParseScp4Chunk(e);
                if (!t || !n || u.has(n.total)) return;
                u.add(n.total);
                const i = 1 === n.total ? 1 : n.total <= 6 ? 2 : 3, o = Math.ceil(n.total / i), s = .047 * a, l = .035 * r, c = n.total > 1 ? .045 * r : 0, p = .0275 * a, h = .021 * r, g = (a - 2 * s - p * (i - 1)) / i, m = (r - 2 * l - c - .082 * r - h * (o - 1)) / o;
                for (let e = 0; e < o; e++) for (let t = 0; t < i; t++) {
                    const n = s + t * (g + p), i = l + c + e * (m + h);
                    d.push([ n, i, g, m, 1120 ]);
                }
            };
            o.forEach(p);
            const h = document.createElement("canvas"), g = h.getContext("2d", {
                willReadFrequently: !0
            });
            try {
                for (const [e, o, s, u, m] of d) {
                    if (performance.now() > l) break;
                    const d = Math.max(0, Math.floor(e)), f = Math.max(0, Math.floor(o)), y = Math.max(1, Math.min(a - d, Math.ceil(s))), b = Math.max(1, Math.min(r - f, Math.ceil(u))), v = Math.max(y, b), w = 175e4, k = Math.min(n ? 1.35 : 3.25, m / v, Math.sqrt(w / (y * b)));
                    h.width = Math.max(1, Math.round(y * k)), h.height = Math.max(1, Math.round(b * k)), 
                    g.clearRect(0, 0, h.width, h.height), g.imageSmoothingEnabled = !1, g.filter = "none", 
                    g.drawImage(i, d, f, y, b, 0, 0, h.width, h.height);
                    const x = await sxDecodeCanvasQr(g, h, l);
                    if (x && (c(x), p(x), !t)) return x;
                    await sxYieldToNextFrame();
                }
            } finally {
                h.width = 1, h.height = 1, n || "function" != typeof i.close || i.close();
            }
            return t ? o : o[0] || null;
        }
        // chooseFile/chooseQrImage click handlers and fileInput/qrImageInput
        // change listeners live in core (06d-profile-sheet.js) so cold file
        // selections lazy-load this pack without double-binding.
        const Gx = new Map;
        async function sxImportNumberedQr(e, t = "") {
            const n = sxParseScp4Chunk(e);
            let i = String(e || ""), a = "";
            if (n) {
                let e = Gx.get(n.bundleId);
                if (e && e.total === n.total || (e = {
                    total: n.total,
                    parts: new Map
                }, Gx.set(n.bundleId, e)), e.parts.set(n.index, n.data), e.parts.size < e.total) return sxSetImportStatus(`Captured profile QR ${n.index}/${e.total} · ${e.parts.size} of ${e.total} collected. Scan the remaining numbered codes in any order.`, "busy"), 
                null;
                if (i = Array.from({
                    length: e.total
                }, (t, n) => e.parts.get(n + 1) || "").join(""), !i || sxChecksumCrc32((new TextEncoder).encode(i)).toString(36).toUpperCase() !== n.bundleId) throw Gx.delete(n.bundleId), 
                new Error("The numbered profile QR set is incomplete or damaged.");
                Gx.delete(n.bundleId), a = `Recovered all ${e.total} numbered profile QR codes.`;
            }
            const offerMatch = i.match(/profile-offer\/#([A-Za-z0-9_-]+)/);
            if (offerMatch) {
                // Load via Sentinel: the sync card itself. Sentinel seals
                // the profile to this device and it imports in one step.
                const got = await sxLoadFromDiscord(offerMatch[1]);
                const msg = `Loaded ${got.name || "profile"} via Sentinel QR key.`;
                Sg.open && sxCloseModalDialog(Sg);
                sxSetImportStatus(msg, "success"), sxShowStatusToast(msg);
                return got.id;
            }
            if (i.startsWith("CAPAUTH1:")) {
                const env = JSON.parse(i.slice(9));
                /* verifyDeviceAuth is the Sentinel pack's room API:
                   load it before judging the code, or a cold first
                   scan reads as a bad signature (YoBiche 2026-12-20). */
                if (!(window.SX && window.SX.sxSentinelRoom) && window.SX && window.SX.sxLoadSentinel) {
                    try { await window.SX.sxLoadSentinel(); }
                    catch (e) { throw new Error("Room tools could not be loaded to verify this code — check your connection, then scan again."); }
                }
                const api = window.SX && window.SX.sxSentinelRoom;
                if (!api || !api.verifyDeviceAuth)
                    throw new Error("Room tools unavailable to verify this code — reopen the app, then scan again.");
                const ok = await api.verifyDeviceAuth(env && env.profileUuid, env && env.device);
                if (!ok) throw new Error("QR authenticate signature did not verify — device not authenticated.");
                const o = `Device authenticated for ${env.name || "that profile"} via QR — this device may modify and join as that profile. (The profile itself travels by Discord share or file, not this code.)`;
                return Sg.open && sxCloseModalDialog(Sg), sxSetImportStatus(o, "success"), sxShowStatusToast(o), null;
            }
            const r = sxMergeAsShared(await yx.parse("qr", i)), o = a || t || `Imported ${wt[r]} from profile-data QR.`;
            return Sg.open && sxCloseModalDialog(Sg), sxSetImportStatus(o, "success"), (t || a) && sxShowStatusToast(o), r;
        }

        // QR authenticate (Jason, 2026-12-19): device signing
        // only, ONE code. The profile itself is shared via
        // Discord/file; this signed code authorizes the scanning
        // device to modify / join as the profile. No profile
        // data, no avatar, no sequence.
        async function sxQrAuthenticate(pid) {
            const api = window.SX && window.SX.sxSentinelRoom;
            if (!pid || !vt[pid]) return;
            if (!api || !api.signDeviceAuth) {
                /* signDeviceAuth is the Sentinel pack's room API. */
                if (window.SX && window.SX.sxLoadSentinel) {
                    try { await window.SX.sxLoadSentinel(); }
                    catch (e) { sxShowStatusToast("Room tools could not be loaded — QR authenticate not started. Check your connection, then tap again."); return; }
                }
            }
            const roomApi = window.SX && window.SX.sxSentinelRoom;
            if (!roomApi || !roomApi.signDeviceAuth) { sxShowStatusToast("Device signing unavailable — QR authenticate not started."); return; }
            const record = sxBuildProfileRecord(pid, true);
            const uuid = record.profileUuid || record.identity && record.identity.id;
            const device = await roomApi.signDeviceAuth(uuid);
            if (!device) { sxShowStatusToast("Device signing unavailable — QR authenticate not started."); return; }
            const payload = "CAPAUTH1:" + JSON.stringify({ v: 1, profileUuid: uuid, name: wt[pid] || "", device: device });
            const code = (await qrEncode(payload, { width: 900 }))[0];
            const dlg = document.createElement("dialog");
            dlg.className = "sx-qr-sync-dialog";
            dlg.innerHTML = `<h2>QR authenticate</h2>
                <p>On the other device: + → Scan / Import, point its camera here.
                One code, device signing only — no profile data rides it
                (share the profile itself via Discord or file first).
                Scanning authenticates that device to modify and join as this profile.
                Valid about ten minutes; treat it like a key while it is on screen.</p>
                <img alt="QR authenticate code" style="width:min(80vw,420px);height:auto;display:block;margin:0 auto"/>
                <div><button type="button" data-qr-auth-close>Done</button></div>`;
            document.body.appendChild(dlg);
            dlg.querySelector("img").src = code;
            dlg.querySelector("[data-qr-auth-close]").addEventListener("click", () => dlg.close());
            dlg.addEventListener("close", () => dlg.remove());
            dlg.showModal();
        }
        window.SX.sxQrAuthenticate = sxQrAuthenticate;
        // Discord profile offer QR (2026-12-19): ONE code joins the
        // Discord skin channel and offers the profile already shared
        // with Sentinel, sealed to the recipient's public key when one
        // is pasted (only that person can claim/open it), or as a
        // one-time bearer offer for a sync-card handout. The profile
        // itself never rides the QR — that frees the sync card.
        async function sxDiscordOfferViaQr(pid) {
            if (!pid || !vt[pid]) return;
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            if (!api || !api.signProfileOffer) { sxShowStatusToast("Device signing unavailable — offer not started."); return; }
            const skin = (window.FlexcapadesSkins && window.FlexcapadesSkins.active && window.FlexcapadesSkins.active())
                || window.SX.SX_ACTIVE_SKIN || "";
            if (/^sex/i.test(String(skin))) {
                sxShowStatusToast("Sex-map profiles are never offered on Discord — share that map privately.");
                return;
            }
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const dlg = document.createElement("dialog");
            dlg.className = "sx-qr-sync-dialog";
            dlg.innerHTML = `<h2>Discord profile offer QR</h2>
                <p>One code: scanning joins the capades.io Discord and offers this
                ${skin} profile — already shared with Sentinel via /profile share —
                sealed to the recipient. Paste their recipient key (from their
                Edit profile) and only that person can claim it. Leave it blank
                for a one-time bearer offer, e.g. printed on a sync card.
                First time: register your signing key with Sentinel (/profile key).</p>
                <label>Recipient key (optional)<input type="text" data-offer-key autocomplete="off"/></label>
                <p><button type="button" data-offer-make class="action-btn primary">Make offer QR</button>
                <button type="button" data-offer-copy-keys>Copy my key codes</button></p>
                <img alt="Discord profile offer QR code" style="width:min(72vw,360px);height:auto;display:none;margin:0 auto"/>
                <p class="sx-offer-status" role="status"></p>
                <div><button type="button" data-offer-download hidden>Download QR PNG</button>
                <button type="button" data-offer-close>Done</button></div>`;
            document.body.appendChild(dlg);
            const img = dlg.querySelector("img"), status = dlg.querySelector(".sx-offer-status");
            const dl = dlg.querySelector("[data-offer-download]");
            let qrUrl = "";
            dlg.querySelector("[data-offer-copy-keys]").addEventListener("click", async () => {
                const codes = await api.deviceKeyCodes();
                const text = `signing-key: ${codes.signing || ""}\nrecipient-key: ${codes.recipient || ""}`;
                try { await navigator.clipboard.writeText(text); status.textContent = "Key codes copied — register with Sentinel: /profile key"; }
                catch (e) { status.textContent = text; }
            });
            dlg.querySelector("[data-offer-make]").addEventListener("click", async () => {
                const keyText = dlg.querySelector("[data-offer-key]").value;
                const recipientPub = api.parseRecipientKeyCode(keyText);
                if (recipientPub === undefined) { status.textContent = "That recipient key does not parse — copy it from their Edit profile."; return; }
                const token = await api.signProfileOffer({ skin, profileId,
                    name: wt[pid] || "", recipientPub });
                if (!token) { status.textContent = "Could not sign the offer on this device."; return; }
                const url = "https://capades.io/profile-offer/#" + token;
                qrUrl = (await qrEncode(url, { width: 900 }))[0];
                img.src = qrUrl; img.style.display = "block"; dl.hidden = false;
                status.textContent = recipientPub
                    ? "Sealed to that recipient — only their device can open the claimed profile. Offer expires in 30 days, one claim."
                    : "Bearer offer — whoever scans claims it once, sealed to their key. Expires in 30 days.";
            });
            dl.addEventListener("click", () => {
                const a = document.createElement("a");
                a.href = qrUrl; a.download = "capades-discord-offer-qr.png"; a.click();
            });
            dlg.querySelector("[data-offer-close]").addEventListener("click", () => dlg.close());
            dlg.addEventListener("close", () => dlg.remove());
            dlg.showModal();
        }
        window.SX.sxDiscordOfferViaQr = sxDiscordOfferViaQr;

        // Share via Sentinel / Load via Sentinel / QR keys (2026-12-19):
        // preferred sharing path. Share pushes the profile (avatar +
        // attached images inside) directly to Sentinel's mailbox over
        // HTTPS, device-signed; auto-update re-pushes on change. QR
        // keys are many per profile: permanent sync-card keys
        // (reusable, revocable, different cards) and temporary
        // phone-display keys (hours, one claim). Minting pushes the
        // key to Sentinel at once; pushes queue in local storage and
        // retry while Sentinel/the VM is down. Load via Sentinel is
        // the sync card itself: scan/paste a QR key, Sentinel seals
        // the profile to this device, it imports in one step. No
        // recipient text key needed — the QR key is the secret, and
        // an optional recipient key key-seals it to one person so a
        // photographed QR (Charles) gets nothing.
        const SX_MAILBOX_URL = "https://capades.io/hosted/api/discord-profile.php";
        const SX_DISCORD_SHARE_KEY = "sxDiscordShareV1";
        const SX_QR_KEYS_KEY = "sxQrKeysV1";
        const SX_PUSH_QUEUE_KEY = "sxStewardPushQueueV1";
        function sxLocalJson(key, fallback) {
            try { return JSON.parse(SexcapadesRuntime.Storage.local.get(key) || "null") || fallback; }
            catch (e) { return fallback; }
        }
        function sxSaveLocalJson(key, value) {
            try { SexcapadesRuntime.Storage.local.set(key, JSON.stringify(value)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:689", e); }
        }
        // Sharing window (2026-12-19): the owner's standing terms,
        // set in Edit profile, surfaced in About, used as the
        // defaults in the Share via Sentinel dialog.
        const SX_SHARING_WINDOW_KEY = "sxSharingWindowV1";
        function sxSharingWindow() {
            const w = sxLocalJson(SX_SHARING_WINDOW_KEY, {});
            return { viewUntilHours: Number(w.viewUntilHours) || 0,
                keyLifetimeHours: Number(w.keyLifetimeHours) || 0 };
        }
        function sxSetSharingWindow(w) {
            sxSaveLocalJson(SX_SHARING_WINDOW_KEY, {
                viewUntilHours: Number(w.viewUntilHours) || 0,
                keyLifetimeHours: Number(w.keyLifetimeHours) || 0 });
        }
        window.SX.sxSharingWindow = sxSharingWindow;
        window.SX.sxSetSharingWindow = sxSetSharingWindow;
        // Local sharing summary for About/Edit: no network, just what
        // this device knows — share state, window, key counts.
        function sxSharingSummary(pid) {
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const mine = (sxLocalJson(SX_DISCORD_SHARE_KEY, {}))[profileId] || null;
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []).filter(k => k.profileId === profileId);
            return { profileId, shared: !!(mine && !mine.revokedAt),
                revokedAt: mine && mine.revokedAt || 0,
                scope: mine && mine.scope || "", viewUntil: mine && mine.viewUntil || 0,
                autoUpdate: !mine || mine.autoUpdate !== false,
                keysActive: keys.filter(k => !k.revoked && k.exp > Date.now() &&
                    (k.reusable || !k.claimedAt)).length,
                keysRevoked: keys.filter(k => k.revoked).length,
                keysTotal: keys.length, window: sxSharingWindow() };
        }
        window.SX.sxSharingSummary = sxSharingSummary;
        async function sxMailbox(payload) {
            const r = await fetch(SX_MAILBOX_URL, { method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(payload) });
            const j = await r.json().catch(() => null);
            if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || ("Sentinel mailbox failed (" + r.status + ")"));
            return j;
        }
        // Retry queue: signed pushes survive Sentinel/VM downtime and
        // flush on load, on reconnect, and after every new push.
        async function sxFlushStewardQueue() {
            const queue = sxLocalJson(SX_PUSH_QUEUE_KEY, []);
            if (!queue.length) return 0;
            const left = [];
            for (const item of queue) {
                try { await sxMailbox(item); }
                catch (e) { left.push(item); }
            }
            sxSaveLocalJson(SX_PUSH_QUEUE_KEY, left);
            return queue.length - left.length;
        }
        async function sxPushSteward(payload) {
            try { return await sxMailbox(payload); }
            catch (e) {
                const queue = sxLocalJson(SX_PUSH_QUEUE_KEY, []);
                queue.push(payload);
                sxSaveLocalJson(SX_PUSH_QUEUE_KEY, queue.slice(-50));
                throw new Error("Sentinel unreachable — queued, will retry automatically (" + e.message + ")");
            }
        }
        window.addEventListener("online", () => { sxFlushStewardQueue().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:754", e); }); });
        function sxActiveSkin() {
            return String((window.FlexcapadesSkins && window.FlexcapadesSkins.active && window.FlexcapadesSkins.active())
                || window.SX.SX_ACTIVE_SKIN || "").toLowerCase();
        }
        async function sxShareToDiscord(pid, opts) {
            opts = opts || {};
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const skin = sxActiveSkin();
            if (/^sex/.test(skin)) throw new Error("Sex-map profiles are never shared via Sentinel — share that map privately.");
            const record = sxBuildProfileRecord(pid, false);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const plainJson = JSON.stringify(record);
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            const mine = settings[profileId] || {};
            const scope = opts.scope || mine.scope || "private";
            const discordUserId = String(opts.discordUserId != null ? opts.discordUserId : mine.discordUserId || "").replace(/\D/g, "");
            const autoUpdate = opts.autoUpdate != null ? !!opts.autoUpdate : mine.autoUpdate !== false;
            const viewUntil = opts.viewUntil != null ? Number(opts.viewUntil) || 0
                : Number(mine.viewUntil) || 0;
            // Encrypted at rest with Sentinel too: the mailbox stores
            // ciphertext; claims seal that envelope to the recipient.
            const profileJson = JSON.stringify(await window.SX.sxProfileCrypto
                .encrypt(record, { viewUntil, skin }));
            const signed = await api.signDiscordShare({ action: "share", profileId, skin,
                skins: [skin], name: wt[pid] || "", scope, discordUserId,
                autoUpdate, viewUntil, profileJson, recipientPub: await api.recipientPub() });
            if (!signed) throw new Error("Device signing unavailable — share not started.");
            const out = await sxPushSteward(signed);
            settings[profileId] = { pid, skin, scope, discordUserId, autoUpdate, viewUntil,
                sharedAt: Date.now(), lastHash: plainJson.length + ":" + plainJson.slice(0, 64) };
            sxSaveLocalJson(SX_DISCORD_SHARE_KEY, settings);
            return out;
        }
        window.SX.sxShareToDiscord = sxShareToDiscord;
        // Auto-update: while the app is open, a shared profile whose
        // record changed re-pushes itself (debounced by the poll).
        /* raw timer: must survive bfcache/pagehide — poll: discord share auto-update, no pageshow re-arm */ window.setInterval(() => {
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            Object.keys(settings).forEach(profileId => {
                const mine = settings[profileId];
                if (!mine || mine.revokedAt || mine.autoUpdate === false || !mine.pid || !vt[mine.pid]) return;
                if (sxActiveSkin() !== mine.skin) return;
                try {
                    const json = JSON.stringify(sxBuildProfileRecord(mine.pid, false));
                    const hash = json.length + ":" + json.slice(0, 64);
                    if (hash !== mine.lastHash) {
                        sxShareToDiscord(mine.pid, {}).catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:802", e); });
                    }
                } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:804", e); }
            });
            sxFlushStewardQueue().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:806", e); });
        }, 60000);
        async function sxLoadFromDiscord(code) {
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const token = String(code || "").trim().replace(/^.*profile-offer\/#/, "")
                .replace(/^\/profile claim code:/, "").trim();
            if (!token) throw new Error("Paste or scan a QR key first.");
            // Import semantics (Jason, 2026-12-19): a scanned QR key
            // imports as its OWN profile. It never overwrites the
            // profile being edited, the profile on screen, or a
            // pair/group load target. Confirm BEFORE the mailbox
            // claim, so cancelling never spends a one-claim key.
            // Same profile ID already here: ingest selects that
            // existing profile unchanged instead of duplicating or
            // overwriting it.
            let offer = null;
            try {
                const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
                offer = JSON.parse(new TextDecoder().decode(
                    Uint8Array.from(atob(b64 + "=".repeat((4 - b64.length % 4) % 4)),
                        c => c.charCodeAt(0))));
            } catch (e) { offer = null; }
            const who = offer && offer.name ? offer.name : "this profile";
            const map = offer && offer.skin ? " (" + offer.skin + ")" : "";
            if (typeof window.confirm === "function" && !window.confirm(
                "Import " + who + map + " as a separate profile?\n\n" +
                "It will not overwrite the profile you were editing or merge into a pair/group. " +
                "If that same profile is already here, the existing copy is selected unchanged." +
                (offer && !offer.reusable ? "\n\nThis is a one-claim QR code; importing spends it." : "")))
                throw new Error("QR key import cancelled — the code was not spent.");
            sxPairLoadInto = null;
            sxLoadOriginId = null;
            const got = await sxMailbox({ action: "load", code: token,
                recipientPub: await api.recipientPub() });
            const plain = await api.openSealedProfile(got.sealed);
            if (!plain) throw new Error("This profile is key-sealed to a different recipient — only that person's device can load it.");
            const id = sxMergeAsShared(await yx.parse("json", plain));
            return { id, name: got.name, skin: got.skin };
        }
        window.SX.sxLoadFromDiscord = sxLoadFromDiscord;
        // QR capture (Jason, 2026-12-19): a QR key is a scannable
        // code, not text to cut and paste. The phone camera opens
        // capades.io/profile-offer/#<key>; that page's one button
        // lands here as #load-profile=<key> on the right map, and
        // the profile loads itself — no copying anywhere. The key
        // leaves the address bar before the load starts.
        (function sxQrKeyDeepLink() {
            const m = String(window.location.hash || "")
                .match(/^#load-profile=([A-Za-z0-9_-]+)$/);
            if (!m) return;
            try {
                window.history.replaceState(null, "",
                    window.location.pathname + window.location.search);
            } catch (e) { window.location.hash = ""; }
            const run = async () => {
                try {
                    sxSetImportStatus("Loading the profile from that QR code…", "busy");
                    const got = await sxLoadFromDiscord(m[1]);
                    const msg = `Loaded ${got.name || "profile"} via Sentinel QR code.`;
                    sxSetImportStatus(msg, "success"), sxShowStatusToast(msg);
                } catch (e) {
                    const msg = "That QR code did not load: " + (e.message || e);
                    sxSetImportStatus(msg, "error", true), sxShowStatusToast(msg);
                }
            };
            if (typeof window.SX.SX_WHEN_SKIN_READY === "function") {
                let done = false;
                window.SX.SX_WHEN_SKIN_READY(() => { if (!done) { done = true; run(); } });
                /* raw timer: must survive bfcache/pagehide — fallback: skin-ready guarantee */ window.setTimeout(() => { if (!done) { done = true; run(); } }, 8000);
            } else run();
        })();
        async function sxMintQrKey(pid, opts) {
            opts = opts || {};
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const skin = sxActiveSkin();
            if (/^sex/.test(skin)) throw new Error("Sex-map profiles are never offered via Sentinel.");
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const mode = opts.mode === "permanent" ? "permanent" : "temporary";
            const hours = Math.max(0, Math.min(24 * 3650, Number(opts.hours) || 0));
            const exp = hours
                ? Date.now() + hours * 60 * 60 * 1000
                : mode === "permanent"
                    ? Date.now() + 10 * 365 * 24 * 60 * 60 * 1000
                    : Date.now() + 4 * 60 * 60 * 1000;
            const keyId = "qrk-" + Array.from(crypto.getRandomValues(new Uint8Array(9)))
                .map(b => b.toString(16).padStart(2, "0")).join("");
            const label = String(opts.label || (mode === "permanent" ? "Sync card" : "Phone display")).slice(0, 60);
            const reusable = mode === "permanent";
            const recipientPub = opts.recipientKeyText
                ? api.parseRecipientKeyCode(opts.recipientKeyText) : null;
            if (recipientPub === undefined) throw new Error("That recipient key does not parse — copy it from their Edit profile, or leave it blank.");
            const token = await api.signProfileOffer({ skin, profileId, name: wt[pid] || "",
                recipientPub, keyId, mode, reusable, label, exp });
            if (!token) throw new Error("Could not sign the QR key on this device.");
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            const signed = await api.signQrKey({ action: "key", keyId, profileId, skin,
                name: wt[pid] || "", mode, exp, reusable, label, revoked: false,
                discordUserId: (settings[profileId] || {}).discordUserId || "" });
            let pushed = true, pushError = "";
            try { await sxPushSteward(signed); }
            catch (e) { pushed = false; pushError = e.message; }
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []);
            const entry = { keyId, profileId, skin, mode, label, exp, reusable,
                token, revoked: false, createdAt: Date.now(), pushed };
            keys.push(entry);
            sxSaveLocalJson(SX_QR_KEYS_KEY, keys);
            return Object.assign({}, entry, { pushError });
        }
        window.SX.sxMintQrKey = sxMintQrKey;
        // Revoke and un-revoke are the same signed key registration
        // with the flag flipped — Sentinel tracks the latest. An
        // un-revoked key works again unless it has also expired or
        // (temporary) already been claimed.
        async function sxSetQrKeyRevoked(entry, revoked) {
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const signed = await api.signQrKey({ action: "key", keyId: entry.keyId,
                profileId: entry.profileId, skin: entry.skin, name: "", mode: entry.mode,
                exp: entry.exp, reusable: entry.reusable, label: entry.label, revoked: !!revoked });
            try { await sxPushSteward(signed); } catch (e) { /* queued retry */ }
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []).map(k =>
                k.keyId === entry.keyId ? Object.assign({}, k, { revoked: !!revoked }) : k);
            sxSaveLocalJson(SX_QR_KEYS_KEY, keys);
        }
        window.SX.sxRevokeQrKey = entry => sxSetQrKeyRevoked(entry, true);
        window.SX.sxUnrevokeQrKey = entry => sxSetQrKeyRevoked(entry, false);
        // Revocation + claim list (2026-12-19): who got copies, and
        // pulling the whole share back. Revoking deletes Sentinel's
        // copy and revokes every QR key; copies already loaded into
        // someone's app cannot be clawed back (view-until governs
        // those), and the dialog says so plainly.
        async function sxDiscordOwnerAction(pid, action) {
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const signed = await api.signOwnerAction(action, profileId);
            if (!signed) throw new Error("Device signing unavailable.");
            return sxMailbox(signed);
        }
        async function sxDiscordClaims(pid) {
            return (await sxDiscordOwnerAction(pid, "claims")).claims || [];
        }
        window.SX.sxDiscordClaims = sxDiscordClaims;
        async function sxRevokeDiscordShare(pid) {
            const out = await sxDiscordOwnerAction(pid, "revoke-share");
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            if (settings[profileId]) settings[profileId].revokedAt = Date.now();
            sxSaveLocalJson(SX_DISCORD_SHARE_KEY, settings);
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []).map(k =>
                k.profileId === profileId ? Object.assign({}, k, { revoked: true }) : k);
            sxSaveLocalJson(SX_QR_KEYS_KEY, keys);
            return out;
        }
        window.SX.sxRevokeDiscordShare = sxRevokeDiscordShare;
        // Un-revoke the share: re-push the current profile under the
        // saved terms. Sentinel's tombstone only lets the same device
        // key restore it; QR keys stay revoked until un-revoked one
        // by one, so restoring the share alone reopens nothing.
        async function sxRestoreDiscordShare(pid) {
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const mine = (sxLocalJson(SX_DISCORD_SHARE_KEY, {}))[profileId] || {};
            return sxShareToDiscord(pid, { scope: mine.scope || "private",
                discordUserId: mine.discordUserId || "",
                viewUntil: mine.viewUntil && mine.viewUntil > Date.now() ? mine.viewUntil : 0,
                autoUpdate: mine.autoUpdate !== false });
        }
        window.SX.sxRestoreDiscordShare = sxRestoreDiscordShare;
        // One dialog: Share via Sentinel (preferred), QR keys tap-through
        // (permanent cards + temporary), Load via Sentinel.
        async function sxDiscordShareDialog(pid) {
            if (!pid || !vt[pid]) return;
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const settings = (sxLocalJson(SX_DISCORD_SHARE_KEY, {}))[profileId] || {};
            const dlg = document.createElement("dialog");
            dlg.className = "sx-qr-sync-dialog";
            dlg.innerHTML = `<h2>Share via Sentinel</h2>
                <p data-key-intro>Point the other phone's camera at this code.
                It loads this profile in one tap — no copying, no Discord login.</p>
                <img alt="QR key code" style="width:min(80vw,420px);height:auto;display:none;margin:0 auto"/>
                <p data-key-meta role="status"></p>
                <p><button type="button" data-key-new class="action-btn primary">Make a new QR code</button></p>
                <details>
                <summary>Advanced</summary>
                <label>Scope <select data-share-scope>
                    <option value="private">Private — load only with a QR key</option>
                    <option value="server">Server — members can /profile get</option>
                </select></label>
                <label>Your Discord user ID (optional, binds Sentinel's key list to you)
                    <input type="text" data-share-discord-id autocomplete="off" inputmode="numeric"/></label>
                <label><input type="checkbox" data-share-auto/> Auto-update Sentinel when this profile changes</label>
                <label>Shared copy viewable until <select data-share-view-until>
                    <option value="0">No expiry</option>
                    <option value="24">1 day</option>
                    <option value="168">7 days</option>
                    <option value="720">30 days</option>
                </select></label>
                <p>Sentinel stores the profile encrypted. After the view
                window, Sentinel stops serving it and the app refuses to
                open copies already loaded.</p>
                <p><button type="button" data-share-go class="action-btn">Share via Sentinel</button></p>
                <h3>QR keys</h3>
                <div data-key-list></div>
                <p><button type="button" data-key-prev>‹ Prev key</button>
                <span data-key-pos></span>
                <button type="button" data-key-next>Next key ›</button></p>
                <label>New key label <input type="text" data-key-label autocomplete="off" placeholder="Sync card / Phone display"/></label>
                <label>Key lifetime <select data-key-lifetime>
                    <option value="0">Default (permanent card / 4-hour temporary)</option>
                    <option value="1">1 hour</option>
                    <option value="4">4 hours</option>
                    <option value="24">1 day</option>
                    <option value="168">7 days</option>
                    <option value="720">30 days</option>
                    <option value="8760">1 year</option>
                </select></label>
                <label>Recipient key (optional — key-seals to one person)
                    <input type="text" data-key-recipient autocomplete="off"/></label>
                <p><button type="button" data-key-permanent class="action-btn">Mint permanent sync-card key</button>
                <button type="button" data-key-temporary class="action-btn">Mint temporary key (4 hours)</button>
                <button type="button" data-key-revoke>Revoke shown key</button>
                <button type="button" data-key-unrevoke>Un-revoke shown key</button>
                <button type="button" data-key-download hidden>Download QR PNG</button></p>
                <h3>Who got copies</h3>
                <div data-claim-list>Not checked yet.</div>
                <p><button type="button" data-claims-go class="action-btn">Who got copies?</button>
                <button type="button" data-revoke-share>Revoke Sentinel share</button>
                <button type="button" data-restore-share>Restore share (un-revoke)</button></p>
                <p>Revoking deletes Sentinel's copy and revokes every QR key.
                Copies already loaded into someone's app cannot be clawed
                back — a view-until window is what governs those.
                Restoring re-shares under your saved terms; QR keys stay
                revoked until you un-revoke them one by one.</p>
                <h3>Load via Sentinel</h3>
                <label>Paste a QR key instead (fallback)
                    <input type="text" data-load-code autocomplete="off"/></label>
                <p><button type="button" data-load-go class="action-btn">Load via Sentinel</button></p>
                </details>
                <p class="sx-offer-status" role="status"></p>
                <div><button type="button" data-share-close>Done</button></div>`;
            document.body.appendChild(dlg);
            const status = dlg.querySelector(".sx-offer-status");
            const img = dlg.querySelector("img");
            const dl = dlg.querySelector("[data-key-download]");
            dlg.querySelector("[data-share-scope]").value = settings.scope || "private";
            dlg.querySelector("[data-share-discord-id]").value = settings.discordUserId || "";
            dlg.querySelector("[data-share-auto]").checked = settings.autoUpdate !== false;
            dlg.querySelector("[data-share-view-until]").value = settings.viewUntil
                ? String(Math.max(0, Math.round((settings.viewUntil - Date.now()) / 3600000)))
                : String(sxSharingWindow().viewUntilHours || 0);
            dlg.querySelector("[data-key-lifetime]").value =
                String(sxSharingWindow().keyLifetimeHours || 0);
            let shown = Number.MAX_SAFE_INTEGER, qrUrl = "";
            async function renderKeys() {
                const keys = sxLocalJson(SX_QR_KEYS_KEY, [])
                    .filter(k => k.profileId === profileId);
                const list = dlg.querySelector("[data-key-list]");
                list.textContent = keys.length
                    ? keys.map(k => (k.revoked ? "✕ " : "• ") + k.label + " — " + k.mode +
                        (k.reusable ? ", reusable" : ", one claim") +
                        (k.revoked ? ", revoked" : k.exp < Date.now() ? ", expired"
                            : k.claimedAt && !k.reusable ? ", used" : ", active")).join("\n")
                    : "No QR keys yet — make one above.";
                list.style.whiteSpace = "pre-line";
                dlg.querySelector("[data-key-new]").textContent = keys.length
                    ? "Make a new QR code" : "Show a QR code to share";
                if (!keys.length) {
                    dlg.querySelector("[data-key-pos]").textContent = "";
                    dlg.querySelector("[data-key-intro]").textContent =
                        "One tap makes a QR code for this profile. The other phone just points its camera at it.";
                    dlg.querySelector("[data-key-meta]").textContent = "";
                    img.style.display = "none"; dl.hidden = true;
                    return;
                }
                shown = Math.max(0, Math.min(shown, keys.length - 1));
                const k = keys[shown];
                dlg.querySelector("[data-key-pos]").textContent =
                    "Key " + (shown + 1) + " of " + keys.length;
                const url = "https://capades.io/profile-offer/#" + k.token;
                qrUrl = (await qrEncode(url, { width: 900 }))[0];
                img.src = qrUrl; img.style.display = "block"; dl.hidden = false;
                dlg.querySelector("[data-key-meta]").textContent =
                    k.label + " — " + k.mode + (k.reusable ? ", reusable until revoked" : ", one claim") +
                    (k.revoked ? ", REVOKED" : k.claimedAt && !k.reusable
                        ? ", ALREADY USED — make a new QR code below"
                        : k.exp < Date.now() ? ", expired — make a new QR code below"
                        : k.mode === "temporary"
                        ? ", expires " + new Date(k.exp).toLocaleString() : ", permanent") +
                    (k.pushed === false ? " · Sentinel push queued (retrying)" : " · tracked by Sentinel");
                dlg.dataset.shownKeyId = k.keyId;
            }
            dlg.querySelector("[data-key-prev]").addEventListener("click", () => { shown--; renderKeys(); });
            dlg.querySelector("[data-key-next]").addEventListener("click", () => { shown++; renderKeys(); });
            dl.addEventListener("click", () => {
                const a = document.createElement("a");
                a.href = qrUrl; a.download = "capades-qr-key.png"; a.click();
            });
            dlg.querySelector("[data-share-go]").addEventListener("click", async () => {
                status.textContent = "Sharing to Discord…";
                try {
                    const vuH = Number(dlg.querySelector("[data-share-view-until]").value) || 0;
                    const out = await sxShareToDiscord(pid, {
                        scope: dlg.querySelector("[data-share-scope]").value,
                        discordUserId: dlg.querySelector("[data-share-discord-id]").value,
                        viewUntil: vuH ? Date.now() + vuH * 3600000 : 0,
                        autoUpdate: dlg.querySelector("[data-share-auto]").checked });
                    status.textContent = "Shared to Discord (" + out.scope + ") — Sentinel has the current copy" +
                        (dlg.querySelector("[data-share-auto]").checked ? " and auto-update is on." : ".");
                } catch (e) { status.textContent = e.message; }
            });
            async function mint(mode) {
                status.textContent = "Making your QR code…";
                try {
                    const vuH = Number(dlg.querySelector("[data-share-view-until]").value) || 0;
                    await sxShareToDiscord(pid, {
                        scope: dlg.querySelector("[data-share-scope]").value,
                        discordUserId: dlg.querySelector("[data-share-discord-id]").value,
                        viewUntil: vuH ? Date.now() + vuH * 3600000 : 0,
                        autoUpdate: dlg.querySelector("[data-share-auto]").checked });
                    const entry = await sxMintQrKey(pid, { mode,
                        hours: Number(dlg.querySelector("[data-key-lifetime]").value) || 0,
                        label: dlg.querySelector("[data-key-label]").value.trim() || undefined,
                        recipientKeyText: dlg.querySelector("[data-key-recipient]").value.trim() || undefined });
                    shown = Number.MAX_SAFE_INTEGER;
                    await renderKeys();
                    status.textContent = entry.pushed
                        ? "Ready — point the other phone's camera at the code."
                        : "Code ready; Sentinel push queued — it retries automatically. " + entry.pushError;
                } catch (e) { status.textContent = e.message; }
            }
            // Clear new-key path (Jason, 2026-12-19): a temporary
            // code is one claim, so once it is used the window must
            // offer a fresh one plainly — never just re-show the
            // spent code. This button always mints a new temporary
            // key; permanent sync cards stay under Advanced.
            dlg.querySelector("[data-key-new]").addEventListener("click", async () => {
                await mint("temporary");
            });
            // Mark one-claim keys Sentinel says were claimed, so a
            // used code reads USED instead of looking active. Best
            // effort: an unshared profile simply has no claims yet.
            async function refreshClaimedKeys() {
                try {
                    const claims = await sxDiscordClaims(pid);
                    const used = new Set(claims.map(c => c.keyId).filter(Boolean));
                    if (!used.size) return;
                    let changed = false;
                    const keys = sxLocalJson(SX_QR_KEYS_KEY, []).map(k => {
                        if (k.profileId === profileId && used.has(k.keyId) && !k.claimedAt) {
                            changed = true;
                            return Object.assign({}, k, { claimedAt: Date.now() });
                        }
                        return k;
                    });
                    if (changed) { sxSaveLocalJson(SX_QR_KEYS_KEY, keys); await renderKeys(); }
                } catch (e) { /* not shared yet / Sentinel down */ }
            }
            dlg.querySelector("[data-key-permanent]").addEventListener("click", () => mint("permanent"));
            dlg.querySelector("[data-key-temporary]").addEventListener("click", () => mint("temporary"));
            dlg.querySelector("[data-key-revoke]").addEventListener("click", async () => {
                const keys = sxLocalJson(SX_QR_KEYS_KEY, []).filter(k => k.profileId === profileId);
                const k = keys[Math.max(0, Math.min(shown, keys.length - 1))];
                if (!k) return;
                await sxRevokeQrKey(k);
                status.textContent = "Revoked " + k.label + " — Sentinel refuses it now.";
                renderKeys();
            });
            dlg.querySelector("[data-key-unrevoke]").addEventListener("click", async () => {
                const keys = sxLocalJson(SX_QR_KEYS_KEY, []).filter(k => k.profileId === profileId);
                const k = keys[Math.max(0, Math.min(shown, keys.length - 1))];
                if (!k) return;
                await window.SX.sxUnrevokeQrKey(k);
                status.textContent = "Un-revoked " + k.label + " — Sentinel honors it again" +
                    (k.exp < Date.now() ? ", though it has expired." : ".");
                renderKeys();
            });
            dlg.querySelector("[data-restore-share]").addEventListener("click", async () => {
                status.textContent = "Restoring Discord share…";
                try {
                    await sxRestoreDiscordShare(pid);
                    status.textContent = "Share restored — Sentinel has the current copy again. QR keys remain as they were.";
                    await renderKeys();
                } catch (e) { status.textContent = e.message; }
            });
            dlg.querySelector("[data-claims-go]").addEventListener("click", async () => {
                const list = dlg.querySelector("[data-claim-list]");
                list.textContent = "Checking with Sentinel…";
                try {
                    const claims = await sxDiscordClaims(pid);
                    list.style.whiteSpace = "pre-line";
                    list.textContent = claims.length ? claims.map(c =>
                        "• " + new Date(c.at).toLocaleString() + " — " +
                        (c.discordUserId ? "Discord user " + c.discordUserId
                            : c.recipientFp ? "device " + c.recipientFp : "a device") +
                        " via " + c.via + (c.label ? " (" + c.label + ")" : "") +
                        " · " + c.skin).join("\n")
                        : "Nobody has loaded a copy yet.";
                } catch (e) { list.textContent = e.message; }
            });
            dlg.querySelector("[data-revoke-share]").addEventListener("click", async () => {
                status.textContent = "Revoking Discord share…";
                try {
                    const out = await sxRevokeDiscordShare(pid);
                    status.textContent = "Revoked — Sentinel deleted its copy and revoked " +
                        out.revokedKeys + " QR key(s). Loaded copies stay governed by their view window.";
                    await renderKeys();
                } catch (e) { status.textContent = e.message; }
            });
            dlg.querySelector("[data-load-go]").addEventListener("click", async () => {
                status.textContent = "Loading from Discord…";
                try {
                    const got = await sxLoadFromDiscord(dlg.querySelector("[data-load-code]").value);
                    status.textContent = "Loaded " + (got.name || "profile") + " from Discord.";
                    sxShowStatusToast(status.textContent);
                } catch (e) { status.textContent = e.message; }
            });
            dlg.querySelector("[data-share-close]").addEventListener("click", () => dlg.close());
            dlg.addEventListener("close", () => dlg.remove());
            dlg.showModal();
            renderKeys();
            refreshClaimedKeys();
            sxFlushStewardQueue().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:1234", e); });
        }
        window.SX.sxDiscordShareDialog = sxDiscordShareDialog;

        async function sxHaltQrCamera() {
            Bx && cancelAnimationFrame(Bx), Bx = 0, Ox && (Ox.getTracks().forEach(e => e.stop()), 
            Ox = null), Rx.srcObject = null, Dx.hidden = !0;
        }
        async function sxWatchQrCamera() {
            if (Ox) {
                try {
                    const e = await sxScanProfileQrImage(Rx);
                    if (e && await sxImportNumberedQr(e)) return void await sxHaltQrCamera();
                } catch (e) {
                    sxSetImportStatus(`QR import failed: ${e.message || "That QR code could not be read."}`, "error", !0);
                }
                Bx = requestAnimationFrame(sxWatchQrCamera);
            }
        }
        async function sxOpenQrCamera() {
            sxSendEvent("scan_started");
            try {
                await sxHaltQrCamera(), Ox = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: {
                            ideal: "environment"
                        }
                    },
                    audio: !1
                }), Rx.srcObject = Ox, Dx.hidden = !1, await Rx.play(), sxSetImportStatus("Point the camera at a QR key code or a profile-data QR. A QR key imports as a separate profile after you confirm. For a numbered set, scan every code in any order.", "busy"), 
                sxWatchQrCamera();
            } catch (e) {
                sxSetImportStatus("Camera scanning is unavailable or permission was not granted.", "error", !0);
            }
        }
        e.byId("startQrCamera") && (e.byId("startQrCamera").onclick = sxOpenQrCamera), e.byId("stopQrCamera") && (e.byId("stopQrCamera").onclick = sxHaltQrCamera);
        let Zx = 0;
        async function sxImportEmbeddedQr(e, t, n) {
            if (n !== Zx) throw new Error("Import cancelled.");
            sxSetImportStatus("No embedded profile data found. Looking for a profile QR…", "busy"), await sxYieldToNextFrame();
            const i = await sxScanProfileQrImage(e, !0);
            if (n !== Zx) throw new Error("Import cancelled.");
            const a = i.filter(e => sxParseScp4Chunk(e) || /profile-offer\/#[A-Za-z0-9_-]+/.test(String(e || "")) || String(e || "").startsWith("SCP3:") || String(e || "").startsWith("SCP2J:"));
            if (!a.length) throw t;
            let r = null, o = null;
            for (const e of a) {
                o = sxParseScp4Chunk(e) || o;
                const t = await sxImportNumberedQr(e, "metadata has been stripped, data has been recovered from QR code.");
                t && (r = t), await sxYieldToNextFrame();
            }
            if (r) return r;
            if (o) {
                const e = Gx.get(o.bundleId), t = e ? e.parts.size : 0;
                throw new Error(`Found ${t} of ${o.total} numbered profile QR codes. Try the original image or scan the missing codes with the camera.`);
            }
            throw t;
        }
        function sxImportProfileFile(t, onDone) {
            if (!t) return;
            const n = ++Zx;
            sxSetImportStatus(`Reading ${t.name}…`, "busy");
            const i = new FileReader;
            i.onload = async () => {
                if (n !== Zx) return;
                const a = new Uint8Array(i.result), r = 137 === a[0] && 80 === a[1] && 78 === a[2] && 71 === a[3], o = "application/pdf" === t.type || /\.pdf$/i.test(t.name) || 37 === a[0] && 80 === a[1] && 68 === a[2] && 70 === a[3], s = "application/json" === t.type || "application/vnd.capades.profile" === t.type || /\.(?:json|hypermap|capadesio)(?:\s*\(\d+\))?$/i.test(t.name) || 123 === a.find(e => 32 !== e && 9 !== e && 10 !== e && 13 !== e && 239 !== e && 187 !== e && 191 !== e), l = "image/svg+xml" === t.type || /\.svg$/i.test(t.name), c = /\.svgz$/i.test(t.name) || 31 === a[0] && 139 === a[1], d = String(t.type || "").startsWith("image/") || r;
                let u = "read";
                try {
                    if (await sxYieldToNextFrame(), n !== Zx) return;
                    if (s) {
                        u = "json";
                        const text = (new TextDecoder).decode(a);
                        let sealed = null;
                        try { const j = JSON.parse(text); if (j && j.app === "capades-sealed-profile") sealed = j; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:1306", e); }
                        if (sealed) {
                            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
                            const plain = window.SX.sxSentinelRoom && window.SX.sxSentinelRoom.openSealedProfile
                                ? await window.SX.sxSentinelRoom.openSealedProfile(sealed) : null;
                            if (!plain) throw new Error("This profile is sealed to a different recipient key — only that person's device can open it.");
                            sxMergeAsShared(await yx.parse("json", plain));
                        } else sxMergeAsShared(await yx.parse("json", text));
                    } else if (o) u = "pdf", 
                    sxMergeAsShared(await yx.parse("pdf", a)); else if (l || c) {
                        u = c ? "svgz" : "svg";
                        let e = a;
                        if (c) {
                            if ("function" != typeof DecompressionStream) throw new Error("This browser cannot open SVGZ files. Import the uncompressed SVG instead.");
                            e = new Uint8Array(await new Response(new Blob([ a ]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
                        }
                        const i = (new DOMParser).parseFromString((new TextDecoder).decode(e), "image/svg+xml");
                        if (i.querySelector("parsererror") || !i.documentElement || "svg" !== i.documentElement.localName) throw new Error("This SVG file is not valid.");
                        const r = i.querySelector("metadata > sexcapades-profile, sexcapades-profile");
                        if (r && String(r.textContent || "").trim()) {
                            let e;
                            try {
                                e = JSON.parse(r.textContent);
                            } catch (e) {
                                throw new Error("The profile data embedded in this SVG is damaged or incomplete.");
                            }
                            u = "profile", sxMergeAsShared(await window.SX.sxProfileCrypto.maybeDecrypt(e));
                        } else {
                            if (c) throw new Error("This SVGZ does not contain embedded Sexcapades profile data.");
                            u = "qr", await sxImportEmbeddedQr(t, new Error("This SVG does not contain embedded Sexcapades profile data."), n);
                        }
                    } else {
                        if (!d) throw new Error("Choose a .CapadesIO file, or a current Sexcapades SVG, SVGZ, PNG, PDF, sync card or profile-QR image, or profile JSON file.");
                        if (r) {
                            let e = null;
                            try {
                                e = await yx.parse("png", a);
                            } catch (e) {
                                u = "qr", await sxImportEmbeddedQr(t, e, n);
                            }
                            if (e) {
                                u = "profile";
                                const t = sxMergeAsShared(e.payload);
                                e.vcard && sxApplyImportedVcard(e.vcard, t);
                            }
                        } else u = "qr", await sxImportEmbeddedQr(t, new Error("This image does not contain a readable Sexcapades profile-data QR code."), n);
                    }
                } catch (e) {
                    n === Zx && sxShowImportFailure(e, t, u);
                }
                "function" == typeof onDone && onDone();
            }, i.onerror = () => {
                n === Zx && sxShowImportFailure(new Error("The file could not be read."), t, "read"), "function" == typeof onDone && onDone();
            }, i.readAsArrayBuffer(t);
        }
        function sxImportSelectedFile(e) {
            const t = (e && e.sxCapturedFile) || (e && e.target && e.target.files && e.target.files[0]);
            t && sxImportProfileFile(t, () => {
                if (e && e.target) e.target.value = "";
            });
        }
        let sxLaunchQueueInstalled = !1;
        function sxWaitForActiveSkinReady(maxWaitMs = 4000) {
            return new Promise(resolve => {
                if (window.SX.SX_ACTIVE_SKIN) return void resolve();
                const started = Date.now(), timer = /* raw timer: must survive bfcache/pagehide — poll: wait-for-skin promise guarantee */ setInterval(() => {
                    if (window.SX.SX_ACTIVE_SKIN || Date.now() - started >= maxWaitMs) {
                        clearInterval(timer), resolve();
                    }
                }, 60);
            });
        }
        /* File-open skin stash (2026-11-27): the sessionStorage key the
           launch consumer reads on boot. A file bound for Sexcapades is
           stashed here BEFORE the gate redirect, so it survives the
           gate round-trip (same origin) and imports on return. Appends
           to any existing stash; never overwrites it. */
        function sxStashLaunchFile(name, text) {
            try {
                const key = "sx_launch_hypermap_files";
                let items = [];
                try {
                    const raw = window.sessionStorage && SexcapadesRuntime.Storage.session.get(key);
                    if (raw) { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) items = parsed; }
                } catch (e) { items = []; }
                items.push({ name: name, text: text });
                if (window.sessionStorage) SexcapadesRuntime.Storage.session.set(key, JSON.stringify(items));
            } catch (e) { /* stash is best-effort; the load still redirects */ window.SX.sxErrLog("06c-converter-pipeline:683", e); }
        }
        async function sxImportHypermapText(name, text) {
            await sxWaitForActiveSkinReady();
            try {
                const parsed = await yx.parse("json", String(text || ""));
                /* Open in the file's own skin (2026-11-27): a .hypermap
                   carries its skin id in parsed.skin. If it names a
                   known skin different from the current one, switch in
                   place first (FlexcapadesSkins.load), then import.
                   Trade-off: the browser URL / PWA shell stays on the
                   opening subdomain (e.g. flex.capades.io showing
                   Polis) — a cross-subdomain redirect would need
                   fragile file transport (sessionStorage is per-origin).
                   If the skin is missing/unknown, or the switch fails,
                   fall back to importing into the current skin. */
                const targetSkin = parsed && typeof parsed.skin === "string" ? parsed.skin : null;
                const currentSkin = (window.FlexcapadesSkins && typeof window.FlexcapadesSkins.active === "function")
                    ? window.FlexcapadesSkins.active()
                    : (window.SX.SX_ACTIVE_SKIN || null);
                const catalog = window.SX.SX_SKINS || null;
                const canSwitch = targetSkin && targetSkin !== currentSkin && catalog && catalog[targetSkin]
                    && window.FlexcapadesSkins && typeof window.FlexcapadesSkins.load === "function";
                if (canSwitch) {
                    if (targetSkin === "sexcapades" && window.SX.SX_HAS_GATE_PASS && !window.SX.SX_HAS_GATE_PASS()) {
                        /* Gate edge case: switching to Sexcapades without
                           a pass redirects to the gate, which would drop
                           this in-memory file. Stash it first, then load.
                           The gate round-trip stays on this origin, so the
                           stash survives and the file imports on return.
                           Do NOT await the load and do NOT fall through:
                           the redirect is synchronous, so awaiting would
                           run the merge below into the wrong skin before
                           navigation. */
                        sxStashLaunchFile(name, text);
                        try { window.FlexcapadesSkins.load(targetSkin); } catch (e) { /* stash covers the file */ window.SX.sxErrLog("06c-converter-pipeline:718", e); }
                        return;
                    }
                    try {
                        await window.FlexcapadesSkins.load(targetSkin);
                    } catch (err) {
                        window.SX.sxErrLog("launch-queue-skin-switch", err);
                        sxShowStatusToast("Could not switch to the file's skin — importing into the current skin.", {
                            tone: "error",
                            persistent: !0
                        });
                    }
                }
                const importedId = sxMergeAsShared(parsed);
                const label = importedId && sxProfileNames[importedId] ? sxProfileNames[importedId] : (name || "profile");
                if (importedId) sxShowStatusToast(`Imported ${label} from ${name || ".CapadesIO"}`);
            } catch (err) {
                const msg = yx.errorMessage(err, "The .CapadesIO file could not be imported.");
                sxShowStatusToast(`Import failed (${name || ".CapadesIO"}): ${msg}`, {
                    tone: "error",
                    persistent: !0
                });
            }
        }
        /* Roster sniff (2026-11-27): a roster pack is JSON with
           format "flexcapades-roster" (mirrors ROSTER_FORMAT in
           02-samples-rosters.js) and a samples array. */
        function sxIsRosterParsed(parsed) {
            return !!(parsed && parsed.format === "flexcapades-roster" && Array.isArray(parsed.samples));
        }
        async function sxImportRosterText(name, text) {
            await sxWaitForActiveSkinReady();
            let parsed = null;
            try {
                parsed = await yx.parse("json", String(text || ""));
            } catch (err) {
                const msg = yx.errorMessage(err, "That file could not be read as a roster pack.");
                sxShowStatusToast(`Import failed (${name || ".roster"}): ${msg}`, {
                    tone: "error",
                    persistent: !0
                });
                return;
            }
            if (!sxIsRosterParsed(parsed)) {
                /* Not a roster pack — importPack says so itself (its own
                   "That file is not a roster pack." toast). */
                if (window.SX.SX_ROSTER && typeof window.SX.SX_ROSTER.importPack === "function") {
                    window.SX.SX_ROSTER.importPack(parsed, "file");
                } else {
                    sxShowStatusToast("That file is not a roster pack.", {
                        tone: "error",
                        persistent: !0
                    });
                }
                return;
            }
            /* Skin switch (same pattern as the profile path): a roster
               only loads on its own skin, and importPack rejects a
               mismatched skin — so switch in place BEFORE importing. */
            const targetSkin = typeof parsed.skin === "string" ? parsed.skin : null;
            const currentSkin = (window.FlexcapadesSkins && typeof window.FlexcapadesSkins.active === "function")
                ? window.FlexcapadesSkins.active()
                : (window.SX.SX_ACTIVE_SKIN || null);
            const catalog = window.SX.SX_SKINS || null;
            const canSwitch = targetSkin && targetSkin !== currentSkin && catalog && catalog[targetSkin]
                && window.FlexcapadesSkins && typeof window.FlexcapadesSkins.load === "function";
            if (canSwitch) {
                if (targetSkin === "sexcapades" && window.SX.SX_HAS_GATE_PASS && !window.SX.SX_HAS_GATE_PASS()) {
                    /* Gate edge case: same as the profile path — stash
                       first, load WITHOUT awaiting (it redirects to the
                       gate), and return. The stash reader imports the
                       roster on return. */
                    sxStashLaunchFile(name, text);
                    try { window.FlexcapadesSkins.load(targetSkin); } catch (e) { /* stash covers the file */ window.SX.sxErrLog("06c-converter-pipeline:791", e); }
                    return;
                }
                try {
                    await window.FlexcapadesSkins.load(targetSkin);
                } catch (err) {
                    window.SX.sxErrLog("launch-queue-roster-skin-switch", err);
                    sxShowStatusToast("Could not switch to the roster's skin — importing into the current skin.", {
                        tone: "error",
                        persistent: !0
                    });
                }
            }
            if (window.SX.SX_ROSTER && typeof window.SX.SX_ROSTER.importPack === "function") {
                window.SX.SX_ROSTER.importPack(parsed, "file");
            } else {
                sxShowStatusToast("Roster packs are not available right now — reload and try again.", {
                    tone: "error",
                    persistent: !0
                });
            }
        }
        /* Shared file-open dispatch (2026-11-27): a launched file can be
           a profile (.hypermap / .capadesIO / .json) or a roster pack
           (.roster, or a .json whose content is a roster). A .roster
           file routes to the roster import (extension wins); a .json
           file is decided by the content sniff, so a roster .json is
           not misread as a profile. Used by BOTH the launchQueue
           consumer and the boot stash reader, so a stashed roster
           (gate case) routes correctly too. */
        async function sxImportLaunchFile(name, text) {
            const isRosterExt = /\.(?:roster)$/i.test(name || "");
            let parsed = null, parsedOk = false;
            try { parsed = await yx.parse("json", String(text || "")); parsedOk = true; } catch (e) { parsedOk = false; }
            if (isRosterExt || (parsedOk && sxIsRosterParsed(parsed))) {
                await sxImportRosterText(name, text);
                return;
            }
            /* Not a roster — the profile path (it parses again and
               reports its own errors for unreadable JSON). */
            await sxImportHypermapText(name, text);
        }
        function sxInstallHypermapLaunchConsumer() {
            if (sxLaunchQueueInstalled) return;
            sxLaunchQueueInstalled = !0;
            try {
                const stashed = window.sessionStorage && SexcapadesRuntime.Storage.session.get("sx_launch_hypermap_files");
                if (stashed) {
                    SexcapadesRuntime.Storage.session.remove("sx_launch_hypermap_files");
                    const items = JSON.parse(stashed);
                    Array.isArray(items) && items.forEach(item => {
                        item && "string" == typeof item.text && sxImportLaunchFile(item.name || "profile.hypermap", item.text);
                    });
                }
            } catch (err) {
                window.SX.sxErrLog("launch-queue-stash", err);
            }
            /* Android share_target stash: the service worker parked
               shared .CapadesIO file texts in a dedicated cache
               (Chrome for Android has no file_handlers association).
               Import once, then delete so a reload never re-imports. */
            try {
                if (window.caches && "function" == typeof window.caches.open) {
                    window.caches.open("sx-shared-files").then(async cache => {
                        const res = await cache.match("/__sx_shared_files");
                        if (!res) return;
                        await cache.delete("/__sx_shared_files");
                        const items = await res.json();
                        if (Array.isArray(items)) {
                            for (const item of items) {
                                if (item && "string" == typeof item.text) {
                                    await sxImportLaunchFile(item.name || "profile.CapadesIO", item.text);
                                }
                            }
                        }
                    }).catch(err => window.SX.sxErrLog("shared-files-stash", err));
                }
            } catch (err) {
                window.SX.sxErrLog("shared-files-stash", err);
            }
            if ("launchQueue" in window && window.launchQueue && "function" == typeof window.launchQueue.setConsumer) {
                window.launchQueue.setConsumer(async launchParams => {
                    if (!launchParams || !Array.isArray(launchParams.files) || !launchParams.files.length) return;
                    for (const handle of launchParams.files) {
                        try {
                            const file = await handle.getFile();
                            if (!file) continue;
                            if (/\.(?:hypermap|capadesio|roster|json)$/i.test(file.name) || "application/json" === file.type) {
                                const text = await file.text();
                                await sxImportLaunchFile(file.name, text);
                            } else {
                                sxImportProfileFile(file);
                            }
                        } catch (err) {
                            window.SX.sxErrLog("launch-queue-file", err);
                            sxShowStatusToast(`Could not open ${handle && handle.name ? handle.name : ".CapadesIO file"}.`, {
                                tone: "error",
                                persistent: !0
                            });
                        }
                    }
                });
            }
        }
        // sxClearStatusToast / sxShowStatusToast relocated to
        // 01-dispatcher.js (refactor A2, 2026-11-29): core modules show
        // toasts, so they live in the core bundle; this file ships in
        // the lazy importer pack.
        // Refactor A2 (2026-11-29): this file ships in the lazy
        // importer pack, so 06e's boot-time install call (guarded by
        // typeof) usually runs before the pack exists. Install the
        // launch consumer when the pack loads instead; the installer
        // is idempotent, so 06e's call remains a harmless no-op when
        // it lands second.
        sxInstallHypermapLaunchConsumer();
        Sg.addEventListener("close", () => {
            Zx++, sxHaltQrCamera(), sxPairLoadInto = null, sxLoadOriginId = null;
        });
