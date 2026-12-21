// 06d3-profile-about.js - Profile about view, archetype projection, local samples, and details opener/saver
        function sxRenderTimingSummary(t) {
            const i = e.byId("profileTimingSummary"), a = e.byId("profileTimingList"), r = sxNormalizeTimers(mt[t]), o = Object.keys(kt).filter(e => r[e]).map(e => {
                const t = r[e], n = t.total ? ` · ${t.count}/${t.total}` : "";
                return `<li><strong>${sxEscapeHtmlText(kt[e])}</strong> · ${sxClockText(t.durationSeconds)} total${n} · saved ${sxEscapeHtmlText(function(e) {
                    const t = new Date(e);
                    return Number.isNaN(t.getTime()) ? "" : new Intl.DateTimeFormat(void 0, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit"
                    }).format(t);
                }(t.completedAt))}</li>`;
            });
            n(a, o.join("")), i.hidden = !o.length;
        }
        function sxResetCelebrationState(e) {
            e || sxDismissCompletion(), Ag.dataset.submitted = "false";
        }
        function sxSanitizeSurveyValue(val) {
            if ("number" === typeof val) return Number.isFinite(val) ? val : null;
            if (Array.isArray(val)) {
                const arr = val.map(sxSanitizeSurveyValue).filter(v => null !== v);
                return arr.length ? arr : null;
            }
            if (val && "object" === typeof val) {
                const out = {};
                let hasAny = !1;
                Object.keys(val).forEach(k => {
                    const clean = sxSanitizeSurveyValue(val[k]);
                    if (null !== clean) {
                        out[k] = clean;
                        hasAny = !0;
                    }
                });
                return hasAny ? out : null;
            }
            return null;
        }
        function sxBuildAnonymousSurveyPayload(profileId) {
            const veilActive = "function" === typeof sxIsVeilEnabled && sxIsVeilEnabled(profileId);
            const topicAllowed = cid => cid !== "xch0022" && cid !== "xvo0018" && !(typeof sxNodeById === "function" && (sxNodeById(cid) || {}).summaryOnly) && (!veilActive || "function" !== typeof sxTopicPassesVeil || sxTopicPassesVeil(cid, profileId));
            const ratings = {};
            const rawRatings = vt[profileId] || {};
            Object.keys(rawRatings).forEach(k => {
                if (!k || 0 === k.indexOf("subtopic-") || 0 === k.indexOf("cat-") || 0 === k.indexOf("sub-")) return;
                if ("function" === typeof isCatId && isCatId(k)) return;
                if ("function" === typeof isSubId && isSubId(k)) return;
                const clean = sxSanitizeSurveyValue(rawRatings[k]);
                if (null === clean) return;
                const cid = "function" === typeof migrateNodeKey ? migrateNodeKey(k) : k;
                if (!cid || 0 === cid.indexOf("subtopic-")) return;
                if (!topicAllowed(cid)) return;
                ratings[cid] = clean;
            });
            const marks = {};
            const addMark = (k, tok) => {
                if (!k || 0 === k.indexOf("subtopic-") || 0 === k.indexOf("cat-") || 0 === k.indexOf("sub-")) return;
                if ("function" === typeof isCatId && isCatId(k)) return;
                if ("function" === typeof isSubId && isSubId(k)) return;
                const cid = "function" === typeof migrateNodeKey ? migrateNodeKey(k) : k;
                if (!cid || 0 === cid.indexOf("subtopic-")) return;
                if (!topicAllowed(cid)) return;
                const list = marks[cid] || (marks[cid] = []);
                if (!list.includes(tok)) list.push(tok);
            };
            const hasFlag = v => Boolean(v) && ("object" !== typeof v || Object.values(v).some(Boolean));
            const ann = Qe[profileId] || {};
            Object.keys(ann).forEach(k => {
                const v = ann[k];
                if ("favorite" === v || "limit" === v || "notinterested" === v) addMark(k, v);
            });
            const fan = Je[profileId] || {};
            Object.keys(fan).forEach(k => {
                if (hasFlag(fan[k])) addMark(k, "fantasyonly");
            });
            const trd = et[profileId] || {};
            Object.keys(trd).forEach(k => {
                if (hasFlag(trd[k])) addMark(k, "alreadytried");
            });
            /* Reasons (Jason ruling 2026-12-20): IDs only, pole/flank,
               discussed flag, weight, source. No reason text, no free
               text, Veil-filtered like ratings. Pole derived from the
               topic reason list; orphaned IDs (not in current list)
               are dropped fail-closed. */
            const reasons = {};
            try {
                const rw = (typeof sxReasonWeights !== "undefined" && sxReasonWeights && sxReasonWeights[profileId]) || {};
                Object.keys(rw).forEach(tid => {
                    const cid = "function" === typeof migrateNodeKey ? migrateNodeKey(tid) : tid;
                    if (!cid || !topicAllowed(cid)) return;
                    let poleOf = {};
                    try {
                        const rl = "function" === typeof sxTopicReasonList ? sxTopicReasonList(cid) : null;
                        if (rl) Object.keys(rl).forEach(pk => (rl[pk] || []).forEach(r => { if (r && r.id) poleOf[r.id] = pk; }));
                    } catch (e) { window.SX.sxErrLog("survey-reasons", e); }
                    const list = [];
                    Object.keys(rw[tid] || {}).forEach(rid => {
                        const w = rw[tid][rid] || {};
                        if (!/^[a-zA-Z0-9_-]+$/.test(rid)) return;
                        if (Object.keys(poleOf).length && !poleOf[rid]) return;
                        list.push({ reason_id: rid, pole_key: poleOf[rid] || "",
                            flank: String(w.flank || "").slice(0, 16),
                            weight: Math.max(-100, Math.min(100, Math.round(Number(w.weight) || 0))),
                            source: String(w.source || "").slice(0, 24),
                            discussed: w.source !== "manual" ? 1 : 0 });
                    });
                    if (list.length) reasons[cid] = list;
                });
            } catch (e) { window.SX.sxErrLog("survey-reasons", e); }
            return { ratings, marks, reasons };
        }
        async function sxSendConsentedSurvey(e = "save", t = Go) {
            if ("save" !== e) return;
            if (!/^(www\.)?sexcapades\.io$|^([^.]+\.)*capades\.io$/.test(location.hostname) && !window.SX.SX_ALLOW_LOCAL_SURVEY_POST) return;
            const consent = window.SexcapadesRuntime.DOM.byId("surveyContributionConsent");
            if (!consent) window.SX.sxErrLog("survey-consent", new Error("The list-view survey consent control (surveyContributionConsent) is absent from the page; the survey send decision comes from the shell consent state instead."));
            if ("function" === typeof window.SX.sxSurveyOptedIn) {
                if (!window.SX.sxSurveyOptedIn()) return;
            } else {
                window.SX.sxErrLog("survey-consent", new Error("window.SX.sxSurveyOptedIn is unavailable; falling back to the list-view consent control read."));
                if (!consent || !consent.checked) return;
            }
            const n = t;
            if (!n) return;
            if (("undefined" !== typeof sampleProfileFlags && sampleProfileFlags[n]) || ("function" === typeof sxIsPseudoProfile && sxIsPseudoProfile(n))) return;
            const i = sxOutlineRatedCounts(n);
            const payload = sxBuildAnonymousSurveyPayload(n);
            const sentCount = new Set([ ...Object.keys(payload.ratings), ...Object.keys(payload.marks) ]).size;
            if (sentCount) try {
                const pUuid = ("undefined" !== typeof profileUuids && (profileUuids[n] || (profileUuids[n] = makeProfileUuid()))) || "";
                const skin = ("undefined" !== typeof profileSkins && profileSkins[n]) || ("function" === typeof sxAnalyticsSkin ? sxAnalyticsSkin() : "sexcapades");
                await sxPostCollect({
                    action: "survey",
                    uuid: sxAnonUuid(),
                    profile_uuid: pUuid,
                    skin,
                    ratings: JSON.stringify(payload.ratings),
                    marks: JSON.stringify(payload.marks),
                    reasons: JSON.stringify(payload.reasons || {}),
                    reason_set_version: (window.SX.sxStats ? window.SX.sxStats.catalogVersion(skin) : skin),
                    catalog_version: (window.SX.sxStats ? window.SX.sxStats.catalogVersion(skin) : skin),
                    app_version: "3.5",
                    app_build: document.querySelector('meta[name="sexcapades-build"]')?.getAttribute("content") || "",
                    topic_count: sentCount,
                    catalog_total: i.total || 0,
                    utm_source: "string" === typeof d ? d : ""
                });
            } catch (e) {
                xg.textContent = "Profile saved, but the anonymous ratings could not be shared.";
            }
        }
        let gw = "edit";
        function sxSetProfileDialogMode(t) {
            const archEl = e.byId("profileArchetypeResults");
            archEl && (archEl.innerHTML = "");
            gw = "about" === t ? "about" : "edit", Dg.dataset.profileMode = gw, _g.dataset.profileMode = gw,
            Rg.hidden = "about" !== gw, "about" === gw && Hy ? (function(t) {
                const i = String(nt[t] || "").trim(), a = String(it[t] || "").trim(), r = sxProfileAvatarPhoto(t), o = sxGlanceBucketsFor(t), s = o.green.length + o.yellow.length + o.red.length, l = sxNormalizeContactRecord(ut[t]), c = sxListContactLinks(l), sxAboutYear = (typeof window !== "undefined" && "function" === typeof window.SX.SX_SAMPLE_YEAR_BADGE) ? window.SX.SX_SAMPLE_YEAR_BADGE(t) : "";
                l.phone && c.unshift({
                    label: "Phone",
                    user: l.phone,
                    href: `tel:${l.phone.replace(/[^\d+*#,;]/g, "")}`
                }), l.email && c.unshift({
                    label: "Email",
                    user: l.email,
                    href: `mailto:${l.email}`
                }), Og.hidden = !r, n(Og, r ? `<span class="sx-emblem-wrap"><img src="${sxEscapeHtmlText(r.data)}" alt="${sxEscapeHtmlText(wt[t] || "Profile")} profile photo">` + (sxAboutYear ? `<span class="sx-emblem-year-badge" aria-hidden="true">${sxEscapeHtmlText(sxAboutYear)}</span>` : "") + `</span><svg class="profile-glance-rings" viewBox="0 0 120 120" role="img" aria-label="At a glance: ${o.percentages.green}% green, ${o.percentages.yellow}% yellow, ${o.percentages.red}% red"><title>${o.percentages.green}% green · ${o.percentages.yellow}% yellow · ${o.percentages.red}% red</title><circle class="ring-track" cx="60" cy="60" r="56"/><circle class="ring-green" cx="60" cy="60" r="56" pathLength="100" stroke-dasharray="${o.percentages.green} 100"/><circle class="ring-yellow" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${o.percentages.yellow} 100"/><circle class="ring-red" cx="60" cy="60" r="44" pathLength="100" stroke-dasharray="${o.percentages.red} 100"/></svg>` : ""),
                Bg.textContent = sxIdentityPlacardText(t), n(jg, `<span class="profile-dialog-rating-total">${s} rated topic${1 === s ? "" : "s"}</span>`);
                const d = e.byId("profileDialogAboutSection"), u = e.byId("profileDialogTermsSection"), p = e.byId("profileDialogContactSection");
                d.hidden = !i, e.byId("profileDialogAboutText").textContent = i, u.hidden = !a,
                e.byId("profileDialogTermsText").textContent = a, p.hidden = !c.length, qg.replaceChildren(),
                c.forEach(e => {
                    const t = document.createElement("div"), n = document.createElement("strong"), i = document.createElement("a");
                    t.className = "profile-dialog-site-group", n.textContent = e.label, i.href = e.href,
                    i.textContent = e.user, /^mailto:|^tel:/i.test(e.href) || (i.target = "_blank",
                    i.rel = "noopener noreferrer"), t.append(n, i), qg.append(t);
                });
            }(Hy), e.byId("profileDetailsTitle").textContent = "About Profile", _g.querySelector(".dialog-head p").textContent = `Profile: ${wt[Hy] || "Profile"}`) : (e.byId("profileDetailsTitle").textContent = Hy ? "Edit profile" : "New profile",
            _g.querySelector(".dialog-head p").textContent = Hy ? `Profile: ${wt[Hy] || "Profile"}` : "Name the profile and choose the identity language used by the scene builder.");
            if ("about" === gw && Hy) sxSyncLocalSampleBtn(), sxRenderSharingSurface(Hy);
        }
        // D027: identity resemblance only. Arm A; no compatibility, relevance,
        // rarity, heat or receptivity contributions. Full normalized records.
        function sxProjectionComponents(raw) {
            const out = {};
            const put = (key, value) => { if (Number.isFinite(value) && Math.abs(value) <= 100) out[key] = value; };
            if (raw.lineKnown) put("line", raw.line);
            else if (raw.polesKnown && raw.poles) Object.keys(raw.poles).forEach(k => put("pole:" + k, raw.poles[k]));
            else {
                if (raw.giveKnown) put("give", raw.give);
                if (raw.receiveKnown) put("receive", raw.receive);
            }
            return out;
        }
        function sxProjectionDispersion(pool, ids) {
            const result = {};
            for (const id of ids) {
                const vectors = pool.map(p => p[id]).filter(r => r && !r.blocked && !r.fantasy).map(r => r.components);
                const keys = new Set(vectors.flatMap(Object.keys)), vars = [];
                for (const k of keys) {
                    const values = vectors.filter(v => Object.hasOwn(v,k)).map(v => v[k]);
                    if (values.length < 2) continue;
                    const mean = values.reduce((a,b)=>a+b,0)/values.length;
                    vars.push(values.reduce((a,b)=>a+(b-mean)**2,0)/values.length/10000);
                }
                result[id] = vars.length ? vars.reduce((a,b)=>a+b,0)/vars.length : 0;
            }
            return result;
        }
        function sxProjectionKernel(user, arch, ids, shares, variance) {
            let rated=0; const rows=[];
            for (const id of ids) {
                const a=user[id], b=arch[id];
                if (!a || a.blocked || a.fantasy || b?.blocked || b?.fantasy) continue;
                const ak=Object.keys(a.components);
                if (ak.length) rated++;
                if (!b) continue;
                const keys=ak.filter(k=>Object.hasOwn(b.components,k));
                if (!keys.length) continue;
                let dot=0, minus=0, divergence=0, eu=0, ea=0;
                for (const k of keys) {
                    const x=a.components[k], y=b.components[k];
                    eu+=Math.abs(x)/100; ea+=Math.abs(y)/100;
                    if(x*y<0){const m=Math.min(Math.abs(x),Math.abs(y))/100;minus+=m;divergence=Math.max(divergence,m);}
                    else dot+=(1-Math.abs(x-y)/200)*Math.sqrt(Math.abs(x*y))/100;
                }
                const n=keys.length, base=(shares[id]||0)*(a.favorite||b.favorite?1.25:1);
                rows.push({id,base,variance:variance[id]||0,dot:dot/n,minus:minus/n,divergence,eu:eu/n,ea:ea/n});
            }
            if(!rows.length)return null;
            function aggregate(dispersion){
                let net=0,x=0,y=0;
                for(const r of rows){const w=r.base*(dispersion?Math.sqrt(r.variance):1);net+=w*(r.dot-r.minus);x+=w*r.eu;y+=w*r.ea;}
                const denom=Math.sqrt(x*y);return denom>0?net/denom:null;
            }
            let kernel=aggregate(true), fallback=false;
            if(kernel===null){kernel=aggregate(false);fallback=true;}
            if(kernel===null || !Number.isFinite(kernel))return null;
            const ramp=Math.min(1,rows.length/Math.min(8,Math.max(1,rated)));
            const raw=100*Math.max(-1,Math.min(1,kernel))*ramp;
            return {score:Math.round(raw)||0,raw,shared:rows.length,ramp,fallback,rows};
        }
        function sxProjectionReceipts(rows, means, label) {
            // Drivers are pool-relative excess, not absolute closeness:
            // a topic at/below the pool mean is never a distinctive
            // driver, however high its own dot value is.
            const drivers=rows.filter(r=>r.dot>=.10 && r.dot-(means[r.id]||0)>0).map(r=>({name:label(r.id),weight:(r.dot-(means[r.id]||0))*Math.sqrt(r.variance+1e-6)}));
            const divergence=rows.filter(r=>r.divergence>=.10).map(r=>({name:label(r.id),weight:r.divergence}));
            const sort=(a,b)=>b.weight-a.weight||a.name.localeCompare(b.name);
            return {drivers:drivers.sort(sort).slice(0,3).map(r=>r.name),divergences:divergence.sort(sort).slice(0,2).map(r=>r.name)};
        }
        // Projection privacy boundary: canonical taxonomy topics only.
        // The shared node registry is painted with every loaded
        // profile's imported children, so neither eligibility, labels,
        // branch/parent metadata, nor shares may be read from it (or
        // from sxAllTopicIds/sxTopicShares, which include imports).
        // A third profile repainting the registry therefore cannot
        // substitute a private same-ID label or move canonical shares.
        function sxProjectionCanonicalMeta(id) {
            const meta = typeof sxNodeById === "function" ? sxNodeById(id) : null;
            return meta && "Topic" === meta.kind && !meta.summaryOnly && id !== "xvo0018" ? meta : null;
        }
        function sxProjectionCanonicalCatalog() {
            const ids = [], metas = {};
            (typeof h !== "undefined" ? h : []).forEach(cat => (cat.topics || []).forEach(topic => {
                const id = sxResolveTopicId(topic), meta = sxProjectionCanonicalMeta(id);
                if (meta && !Object.hasOwn(metas, id)) { ids.push(id); metas[id] = meta; }
            }));
            const byBranch = new Map;
            ids.forEach(id => {
                const branch = metas[id].branch;
                if (!byBranch.has(branch)) byBranch.set(branch, []);
                byBranch.get(branch).push(id);
            });
            const shares = {}, nBranch = Math.max(1, byBranch.size);
            byBranch.forEach(list => {
                const peers = new Map;
                list.forEach(id => {
                    const key = metas[id].parentId || id;
                    if (!peers.has(key)) peers.set(key, []);
                    peers.get(key).push(id);
                });
                const peerShare = (1 / nBranch) / Math.max(1, peers.size);
                peers.forEach(members => {
                    const share = peerShare / Math.max(1, members.length);
                    members.forEach(id => { shares[id] = share; });
                });
            });
            return { ids, metas, shares };
        }
        function sxProjectionAncestorIds(profile, id, meta) {
            const ancestors = [], seen = new Set([id]);
            const addChain = startId => {
                let parentId = startId;
                while (parentId && !seen.has(parentId)) {
                    seen.add(parentId);
                    ancestors.push(parentId);
                    const ownParent = profile && profile.importedChildren ? profile.importedChildren[parentId] : null;
                    const canonicalParent = sxNodeById(parentId);
                    parentId = ownParent && ownParent.parentId ? ownParent.parentId : canonicalParent && canonicalParent.parentId;
                }
            };
            addChain(meta && meta.parentId);
            // A custom ancestor carried by this profile's own imported
            // record may bind this profile's marks; another profile's
            // registry/imported record is never consulted.
            const own = profile && profile.importedChildren ? profile.importedChildren[id] : null;
            if (own && own.parentId) addChain(own.parentId);
            if (meta && meta.branch) {
                try {
                    const branchId = catId(meta.branch);
                    if (branchId && !seen.has(branchId)) ancestors.push(branchId);
                } catch (_) { /* canonical branch id unavailable; parent chain already recorded */ }
            }
            return ancestors;
        }
        function sxProjectionAnnotationScope(profile, id, meta, value) {
            const annotations = profile && profile.annotations || {};
            const ancestors = sxProjectionAncestorIds(profile, id, meta);
            if ("favorite" === value && ("limit" === annotations[id] || ancestors.some(ancId => "limit" === annotations[ancId]))) return false;
            return annotations[id] === value || ancestors.some(ancId => annotations[ancId] === value);
        }
        function sxProjectionFantasyScope(profile, id, meta) {
            const store = profile && profile.fantasyOnly || {};
            return Boolean(store[id] || sxProjectionAncestorIds(profile, id, meta).some(ancId => store[ancId]));
        }
        function sxProjectionDisplayQualifier(result, tieCount) {
            const parts = [`${result.shared} shared topic${1 === result.shared ? "" : "s"}`];
            if (result.ramp < 1) parts.push(`insufficient evidence — sparse-overlap score attenuated to ${Math.round(result.ramp * 100)}%`);
            if (tieCount > 1) parts.push(`tied at ${result.score}%`);
            if (result.fallback) parts.push("share-weight fallback (zero dispersion)");
            return parts.join(" · ");
        }
        // Profile-to-archetype projection: signed resemblance using the
        // D027 kernel above. Headline and historical layers remain distinct.
        function sxArchetypeProjection() {
            const resultsEl = e.byId("profileArchetypeResults");
            if (!resultsEl) return;
            const engine = (window.SX && window.SX.SEXCAPADES_SYNC_ENGINE) || window.__SEXCAPADES_SYNC_ENGINE;
            const samples = window.SEXCAPADES_SAMPLE_PROFILES;
            if (!engine || !engine.profileById) {
                resultsEl.innerHTML = `<p class="profile-archetype-note">The match engine is not available right now — try again after the map finishes loading.</p>`;
                return;
            }
            if (!Hy || !vt[Hy]) {
                resultsEl.innerHTML = `<p class="profile-archetype-note">Open a profile first.</p>`;
                return;
            }
            const user = engine.profileById(Hy);
            const catalog = sxProjectionCanonicalCatalog();
            const userRated = catalog.ids.filter(id => Object.hasOwn(user.ratings || {}, id) && sxTopicPassesVeil(id,Hy)).length;
            if (!userRated) {
                resultsEl.innerHTML = `<p class="profile-archetype-note">Rate some topics first — the projection needs your ratings to find your closest archetype.</p>`;
                return;
            }
            if (!samples || typeof samples !== "object") {
                resultsEl.innerHTML = `<p class="profile-archetype-note">This map has no archetypes to compare against.</p>`;
                return;
            }
            // Palimpsest scoping (2026-11-22, Jason's ruling): entries
            // carrying stack fields are dated layers of ONE identity
            // (a party's platforms, a creed's documents), so a stack
            // must not flood the ranking with every era of itself.
            // Only each stack's TOP layer competes for the headline -
            // the "present" layer where the stack has one, else its
            // newest dated layer. Admission keys on stack membership,
            // not kind (2026-11-22: stacked entries are archetypes -
            // platforms, creeds - and join the pool by carrying stack
            // fields), while unstacked samples (Adam/Eve - real
            // profiles, not identities to project onto) stay out,
            // exactly as before. The best of the remaining layers is computed
            // separately and reported as the closest layer across
            // time; historical layers never enter the headline list.
            const stackGroups = {}, stackOrder = [], headlineKeys = [], histKeys = [];
            Object.keys(samples).forEach(key => {
                const entry = samples[key];
                if (!entry || entry.legacyOnly || !entry.payload || !entry.payload.ratings) return;
                const sk = entry.stackKey || entry.stack;
                if (sk) {
                    if (!stackGroups[sk]) { stackGroups[sk] = []; stackOrder.push(sk); }
                    stackGroups[sk].push(key);
                } else if (entry.kind !== "sample") headlineKeys.push(key);
            });
            const layerValue = entry => {
                const d = entry && entry.date != null ? String(entry.date).trim() : "";
                if (d.toLowerCase() === "present") return Infinity;
                const n = parseFloat(d);
                return isNaN(n) ? -Infinity : n;
            };
            let hasMultiLayerStack = false;
            stackOrder.forEach(sk => {
                const keys = stackGroups[sk];
                if (keys.length > 1) hasMultiLayerStack = true;
                let topKey = keys[0];
                keys.forEach(k => { if (layerValue(samples[k]) > layerValue(samples[topKey])) topKey = k; });
                headlineKeys.push(topKey);
                keys.forEach(k => { if (k !== topKey) histKeys.push(k); });
            });
            const ids = catalog.ids, shares = catalog.shares;
            const normalize = (profile, isUser) => Object.fromEntries(ids.map(id => {
                const meta = catalog.metas[id];
                if (isUser && !sxTopicPassesVeil(id, Hy)) return [id, null];
                return [id, {
                    components: sxProjectionComponents(sxNormalizeRating(profile, id)),
                    blocked: sxProjectionAnnotationScope(profile,id,meta,"limit"),
                    fantasy: sxProjectionFantasyScope(profile,id,meta),
                    favorite: sxProjectionAnnotationScope(profile,id,meta,"favorite")
                }];
            }));
            const userRows=normalize(user,true), cache={};
            for(const key of headlineKeys.concat(histKeys)) {
                const payload=samples[key].payload;
                cache[key]=normalize({...payload,id:"archetype:"+key},false);
            }
            const variance=sxProjectionDispersion(headlineKeys.map(key=>cache[key]),ids);
            const scoreEntry=key=>{
                const result=sxProjectionKernel(userRows,cache[key],ids,shares,variance);
                return result && {...result,key,name:samples[key].name||key,about:samples[key].about||""};
            };
            const scored=headlineKeys.map(scoreEntry).filter(Boolean);
            const histScored=hasMultiLayerStack?histKeys.map(scoreEntry).filter(Boolean):[];
            const means={},counts={};
            for(const s of scored)for(const r of s.rows){means[r.id]=(means[r.id]||0)+r.dot;counts[r.id]=(counts[r.id]||0)+1;}
            Object.keys(means).forEach(id=>means[id]/=counts[id]);
            for(const s of scored)Object.assign(s,sxProjectionReceipts(s.rows,means,id=>catalog.metas[id]?.label||id));
            if (!scored.length) {
                resultsEl.innerHTML = `<p class="profile-archetype-note">Projection unavailable — no comparable nonzero evidence after exclusions. Rate a few more topics and try again.</p>`;
                return;
            }
            scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
            const tieCounts = {};
            scored.forEach(s => { tieCounts[s.score] = (tieCounts[s.score] || 0) + 1; });
            const top = scored.slice(0, 5);
            const rows = top.map((s, i) => {
                const negativeExcessOnly = !s.drivers.length && s.rows.some(r => r.dot >= .10 && r.dot - (means[r.id] || 0) <= 0);
                const drivers = s.drivers.length ? `<p class="profile-archetype-drivers">Distinctive relative to pool: ${s.drivers.map(sxEscapeHtmlText).join(", ")}</p>` : negativeExcessOnly ? `<p class="profile-archetype-drivers">No pool-relative distinctive drivers.</p>` : "";
                // The definition is a hover tip on the row (shared
                // data-ui-tooltip popup), not inline text - it
                // cluttered the list. data-tooltip-tap-first lets
                // touch users tap once to read it; tabindex lets
                // keyboard users focus the row and read it the same way.
                const tip = s.about ? ` data-ui-tooltip="${sxEscapeHtmlText(s.about)}" data-tooltip-name="${sxEscapeHtmlText(s.name)}" data-tooltip-tap-first tabindex="0"` : "";
                const divergence = s.divergences.length ? `<details><summary>Why not higher?</summary><p class="profile-archetype-drivers">Diverges on: ${s.divergences.map(sxEscapeHtmlText).join(", ")}</p></details>` : "";
                return `<div class="profile-archetype-row"${tip}><div class="profile-archetype-row-top"><span class="profile-archetype-name">${i + 1}. ${sxEscapeHtmlText(s.name)}</span><span class="profile-archetype-score">${s.score}%</span></div><p class="profile-archetype-note">${sxProjectionDisplayQualifier(s, tieCounts[s.score])}</p>${drivers}${divergence}</div>`;
            }).join("");
            const best = top[0], bestTieCount = tieCounts[best.score] || 1;
            const bestText = bestTieCount > 1 ? `your closest result is tied at ${best.score}% among ${bestTieCount} archetypes` : `your closest archetype is ${sxEscapeHtmlText(best.name)} at ${best.score}%`;
            const catalogName = window.__SX_ACTIVE_SKIN || "current map", catalogRevision = "undefined" !== typeof TAXONOMY_VERSION && TAXONOMY_VERSION ? ` (taxonomy ${TAXONOMY_VERSION})` : "";
            let html = rows + `<p class="profile-archetype-note" data-ui-tooltip="Resemblance, not compatibility; sparse evidence shrinks toward zero.">Compared against ${scored.length} archetype${1 === scored.length ? "" : "s"} in the ${sxEscapeHtmlText(catalogName)} archetype catalog${sxEscapeHtmlText(catalogRevision)} · ${bestText} on ${best.shared} shared topic${1 === best.shared ? "" : "s"}${best.ramp < 1 ? ` · insufficient evidence (sparse-overlap attenuation ${Math.round(best.ramp * 100)}%)` : ""}${best.fallback ? " · share-weight fallback (zero dispersion)" : ""} · you rated ${userRated} canonical topic${1 === userRated ? "" : "s"}.</p>`;
            // Secondary readout: the best-matching historical layer
            // across every stack in the pool - which era of which
            // identity sits closest, even though only top layers
            // competed for the headline above.
            if (histScored.length) {
                histScored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
                const hb = histScored[0], histTieCount = histScored.filter(s => s.score === hb.score).length;
                html += `<p class="profile-archetype-note">${histTieCount > 1 ? `Closest layer across time is tied at ${hb.score}% among ${histTieCount} layers` : `Closest layer across time: ${sxEscapeHtmlText(hb.name)} at ${hb.score}%`} on ${hb.shared} shared topic${1 === hb.shared ? "" : "s"}${hb.ramp < 1 ? ` · insufficient evidence (sparse-overlap attenuation ${Math.round(hb.ramp * 100)}%)` : ""}${hb.fallback ? " · share-weight fallback (zero dispersion)" : ""}.</p>`;
            }
            resultsEl.innerHTML = html;
        }

        // Local samples (2026-11-18, Jason): "Add current profile as a
        // local sample" on the profile About view saves the open profile
        // on this device so it appears in the Samples menu and loads back
        // later - a chapter roster. The profile is serialized with the
        // same full-profile serializer the export path uses, then the
        // skin loader stores it per-skin (its store + menu rebuild) and
        // the button flips to "Update local sample" while a sample with
        // this name exists on this skin. Photos are stripped before
        // saving: they travel as data URLs and would eat the ~5MB
        // localStorage quota for a roster; the menu shows the name, which
        // is what makes a sample recognizable. noFlash is set so the
        // sample loader's validity check (name + count + noFlash) passes
        // exactly like a built-in sample. A profile with no ratings
        // cannot be a sample - there is nothing to load back.
        function sxLocalSampleSkin() { return window.SX.SX_ACTIVE_SKIN || "sexcapades"; }
        function sxLocalSampleBtn() { return e.byId("addLocalSampleBtn"); }
        function sxLocalSampleExists(name) {
            try {
                var api = window.SX.SX_LOCAL_SAMPLES;
                if (!api || typeof api.list !== "function") return false;
                var list = api.list(sxLocalSampleSkin()) || {};
                var want = String(name || "").trim().toLowerCase();
                return Object.keys(list).some(function (k) { return String((list[k] || {}).name || "").trim().toLowerCase() === want; });
            } catch (err) { return false; }
        }
        function sxSyncLocalSampleBtn() {
            var btn = sxLocalSampleBtn();
            if (!btn) return;
            if (!Hy || !vt[Hy]) { btn.hidden = true; return; }
            btn.hidden = false;
            var rated = Object.keys(vt[Hy] || {}).length;
            btn.disabled = rated < 1;
            btn.textContent = sxLocalSampleExists(wt[Hy]) ? "Update local sample" : "Add as local sample";
        }
        // Menu-description dialog (2026-11-22, Jason): saving a local
        // sample asks for an optional blurb - the hover tip in the
        // Samples menu, and the description a roster pack carries for
        // this member. Prefilled from the existing entry on update.
        function sxLocalSampleAboutDialog(name, existingAbout, onDone) {
            var dlg = e.byId("sxLocalSampleAboutDlg");
            if (!dlg) {
                // A native <dialog> shown modally: the profile details
                // dialog is itself a modal <dialog> (top layer), so a
                // plain overlay div would render under its hit-testing
                // and its buttons could never be clicked.
                dlg = document.createElement("dialog");
                dlg.id = "sxLocalSampleAboutDlg";
                dlg.style.cssText = "border:none;background:transparent;padding:0;max-width:92vw;";
                var st = document.createElement("style");
                st.textContent = "#sxLocalSampleAboutDlg::backdrop{background:rgba(8,10,12,.55);}";
                document.head.appendChild(st);
                dlg.innerHTML = '<div style="background:#171b1f;color:#f2f4f6;border:1px solid #3a4550;border-radius:12px;padding:18px;width:440px;max-width:92vw;box-sizing:border-box;box-shadow:0 12px 40px rgba(0,0,0,.5);font:14px/1.45 system-ui,sans-serif;">'
                    + '<div id="sxLsDlgTitle" style="font-weight:600;font-size:16px;margin-bottom:8px;"></div>'
                    + '<label for="sxLsDlgText" style="display:block;margin-bottom:6px;">Menu description <span style="opacity:.65">(optional)</span></label>'
                    + '<textarea id="sxLsDlgText" rows="3" maxlength="300" placeholder="One or two sentences — this is the hover tip in the Samples menu, and the blurb your roster carries." style="width:100%;box-sizing:border-box;background:#0f1214;color:#f2f4f6;border:1px solid #3a4550;border-radius:8px;padding:8px;font:inherit;resize:vertical;"></textarea>'
                    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">'
                    + '<button type="button" id="sxLsDlgCancel" style="padding:8px 14px;border-radius:8px;border:1px solid #3a4550;background:transparent;color:inherit;font:inherit;cursor:pointer;">Cancel</button>'
                    + '<button type="button" id="sxLsDlgSave" style="padding:8px 14px;border-radius:8px;border:1px solid #3a4550;background:#2b6cb0;color:#fff;font:inherit;cursor:pointer;">Save sample</button>'
                    + '</div></div>';
                document.body.appendChild(dlg);
                dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
            }
            e.byId("sxLsDlgTitle").textContent = "Local sample — " + name;
            var ta = e.byId("sxLsDlgText");
            ta.value = existingAbout || "";
            if (!dlg.open) dlg.showModal();
            e.byId("sxLsDlgSave").onclick = function () {
                var text = String(ta.value || "").trim();
                dlg.close();
                onDone(text);
            };
            e.byId("sxLsDlgCancel").onclick = function () { dlg.close(); };
            ta.focus();
        }
        async function sxSaveLocalSample() {
            if (!Hy || !vt[Hy]) return;
            try { await window.SX.sxLoadImporters(); } catch (err) {
                sxShowStatusToast("Could not read this profile to save it as a sample.", { tone: "error", persistent: true });
                return;
            }
            var name = String(wt[Hy] || "").trim() || "Profile";
            var payload;
            try {
                payload = yx.serialize("profile", { person: Hy });
            } catch (err) {
                sxShowStatusToast("Could not read this profile to save it as a sample.", { tone: "error", persistent: true });
                return;
            }
            if (!payload || !payload.ratings || !Object.keys(payload.ratings).length) {
                sxShowStatusToast("Rate at least one topic first — a sample needs ratings to load back.", { tone: "error", persistent: true });
                return;
            }
            payload.photos = [];
            payload.noFlash = true;
            var api = window.SX.SX_LOCAL_SAMPLES;
            var existingAbout = "";
            try {
                var list0 = (api && typeof api.list === "function") ? (api.list(sxLocalSampleSkin()) || {}) : {};
                Object.keys(list0).forEach(function (k) {
                    if (String((list0[k] || {}).name || "").trim().toLowerCase() === name.toLowerCase()) existingAbout = String(list0[k].about || "");
                });
            } catch (err) { existingAbout = ""; }
            sxLocalSampleAboutDialog(name, existingAbout, function (aboutText) {
                sxFinishLocalSampleSave(name, payload, aboutText);
            });
        }
        function sxFinishLocalSampleSave(name, payload, aboutText) {
            var entry = { kind: "sample", name: name, count: Object.keys(payload.ratings).length, payload: payload, identity: payload.identity || null, profileUuid: payload.profileUuid || (payload.identity && payload.identity.id) || null };
            if (aboutText) entry.about = aboutText;
            var api = window.SX.SX_LOCAL_SAMPLES;
            if (!api || typeof api.save !== "function") {
                sxShowStatusToast("Local samples are not available right now — reload and try again.", { tone: "error", persistent: true });
                return;
            }
            var saved;
            try { saved = api.save(sxLocalSampleSkin(), entry); } catch (err) { saved = null; }
            if (!saved) {
                sxShowStatusToast("This device could not store the sample — browser storage may be full.", { tone: "error", persistent: true });
                return;
            }
            sxShowStatusToast(saved.updated ? "Updated the local sample for " + name + "." : "Saved " + name + " as a local sample — find it in the Samples menu.");
            sxSyncLocalSampleBtn();
            sxMarkLoadedSamples();
        }
        /* Create a roster from ALL loaded profiles (2026-11-27, Jason):
           one action instead of the per-profile flow (load a sample,
           open About, add sample, close About, repeat). It lists every
           profile currently loaded on this skin, lets Jason type a
           one-liner per profile, saves them all as local samples tagged
           with one roster, and downloads the roster pack. The one-liner
           rides in entry.about, which the Samples menu (and each roster
           submenu) already shows as a hover tip (data-ui-tooltip) —
           never inline, so the menu stays uncluttered. Only real
           individual profiles are listed: group and pair
           pseudo-profiles are computed, not members, so they are
           excluded. The cap is enforced per new member through the
           freemium gate — which also closes the gap where a personal
           sample joining a roster would otherwise skip the gate in
           api.save (that gate only fires for a brand-new name). */
        function sxCreateRosterFromLoaded() {
            var skin = sxLocalSampleSkin();
            var api = window.SX.SX_LOCAL_SAMPLES;
            if (!api || typeof api.list !== "function" || typeof api.save !== "function") {
                sxShowStatusToast("Local samples are not available right now — reload and try again.", { tone: "error", persistent: true });
                return;
            }
            var engine = (window.SX && window.SX.SEXCAPADES_SYNC_ENGINE) || window.__SEXCAPADES_SYNC_ENGINE;
            var loaded = Object.keys(vt).filter(function (id) {
                var ratings = vt[id];
                if (!ratings || !Object.keys(ratings).length) return false;
                if (!String(wt[id] || "").trim()) return false;
                var pskin = profileSkins[id];
                if (pskin && pskin !== skin) return false;
                if (engine && typeof engine.isPseudoProfile === "function" && engine.isPseudoProfile(id)) return false;
                return true;
            }).map(function (id) {
                return { id: id, name: String(wt[id]).trim() };
            }).sort(function (a, b) { return a.name.localeCompare(b.name); });
            if (!loaded.length) {
                sxShowStatusToast("No profiles loaded on this map yet — load a profile first, then create a roster from it.", { tone: "error", persistent: true });
                return;
            }
            /* Prefill each one-liner from the existing local sample of
               the same name, and the roster name from the one roster
               these profiles already share (if any). */
            var existing = {};
            try {
                var list = api.list(skin) || {};
                Object.keys(list).forEach(function (k) {
                    var e = list[k] || {};
                    var nm = String(e.name || "").trim().toLowerCase();
                    if (nm && !(nm in existing)) existing[nm] = e;
                });
            } catch (err) { existing = {}; }
            var sharedRoster = null;
            loaded.forEach(function (p) {
                var e = existing[p.name.toLowerCase()];
                if (e && e.roster) {
                    if (sharedRoster === null) sharedRoster = String(e.roster);
                    else if (sharedRoster !== String(e.roster)) sharedRoster = "";
                }
            });
            sxRosterFromLoadedDialog(loaded, existing, sharedRoster || "", function (rosterName, oneLiners) {
                sxFinishRosterFromLoaded(skin, api, loaded, rosterName, oneLiners);
            });
        }
        function sxRosterFromLoadedDialog(loaded, existing, defaultRosterName, onDone) {
            var dlg = e.byId("sxRosterFromLoadedDlg");
            if (!dlg) {
                dlg = document.createElement("dialog");
                dlg.id = "sxRosterFromLoadedDlg";
                dlg.style.cssText = "border:none;background:transparent;padding:0;max-width:92vw;";
                var st = document.createElement("style");
                st.textContent = "#sxRosterFromLoadedDlg::backdrop{background:rgba(8,10,12,.55);}";
                document.head.appendChild(st);
                document.body.appendChild(dlg);
                dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
            }
            function escAttr(s) { return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
            function escText(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
            var rowsHtml = loaded.map(function (p, ix) {
                var about = "";
                var ex = existing[p.name.toLowerCase()];
                if (ex && ex.about) about = String(ex.about);
                return '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">'
                    + '<div style="min-width:110px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;" title="' + escAttr(p.name) + '">' + escText(p.name) + '</div>'
                    + '<input type="text" data-roster-oneliner="' + ix + '" maxlength="300" placeholder="One-liner — the hover tip in the Samples menu" value="' + escAttr(about) + '" style="flex:1;min-width:0;background:#0f1214;color:#f2f4f6;border:1px solid #3a4550;border-radius:8px;padding:7px 8px;font:inherit;">'
                    + '</div>';
            }).join("");
            dlg.innerHTML = '<div style="background:#171b1f;color:#f2f4f6;border:1px solid #3a4550;border-radius:12px;padding:18px;width:520px;max-width:92vw;box-sizing:border-box;box-shadow:0 12px 40px rgba(0,0,0,.5);font:14px/1.45 system-ui,sans-serif;">'
                + '<div style="font-weight:600;font-size:16px;margin-bottom:8px;">Create roster from loaded profiles</div>'
                + '<div style="opacity:.75;margin-bottom:12px;">' + loaded.length + ' profile' + (loaded.length === 1 ? "" : "s") + ' loaded on this map. Each one-liner is the hover tip in the Samples menu — it never shows inline, so the menu stays uncluttered.</div>'
                + '<label for="sxRflName" style="display:block;margin-bottom:6px;">Roster name</label>'
                + '<input type="text" id="sxRflName" maxlength="80" placeholder="Roster name — e.g. Friday Knights" value="' + escAttr(defaultRosterName) + '" style="width:100%;box-sizing:border-box;background:#0f1214;color:#f2f4f6;border:1px solid #3a4550;border-radius:8px;padding:8px;font:inherit;margin-bottom:12px;">'
                + '<div style="max-height:280px;overflow-y:auto;margin-bottom:4px;">' + rowsHtml + '</div>'
                + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">'
                + '<button type="button" id="sxRflCancel" style="padding:8px 14px;border-radius:8px;border:1px solid #3a4550;background:transparent;color:inherit;font:inherit;cursor:pointer;">Cancel</button>'
                + '<button type="button" id="sxRflSave" style="padding:8px 14px;border-radius:8px;border:1px solid #3a4550;background:#2b6cb0;color:#fff;font:inherit;cursor:pointer;">Create roster &amp; download pack</button>'
                + '</div></div>';
            if (!dlg.open) dlg.showModal();
            e.byId("sxRflSave").onclick = function () {
                var rosterName = String(e.byId("sxRflName").value || "").trim();
                if (!rosterName) {
                    sxShowStatusToast("Give the roster a name first.", { tone: "error" });
                    e.byId("sxRflName").focus();
                    return;
                }
                var oneLiners = {};
                loaded.forEach(function (p, ix) {
                    var inp = dlg.querySelector('[data-roster-oneliner="' + ix + '"]');
                    if (inp) oneLiners[p.id] = String(inp.value || "").trim();
                });
                dlg.close();
                onDone(rosterName, oneLiners);
            };
            e.byId("sxRflCancel").onclick = function () { dlg.close(); };
            e.byId("sxRflName").focus();
        }
        async function sxFinishRosterFromLoaded(skin, api, loaded, rosterName, oneLiners) {
            try { await window.SX.sxLoadImporters(); } catch (err) {
                sxShowStatusToast("Could not read the loaded profiles to save the roster — nothing was saved.", { tone: "error", persistent: true });
                return;
            }
            var rosterKey = String(rosterName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "roster";
            var fr = window.SX.SX_ROSTER_FREEMIUM;
            var currentCount = 0;
            try { currentCount = (fr && typeof fr.count === "function") ? (fr.count(skin, rosterKey) || 0) : 0; } catch (err) { currentCount = 0; }
            var rosterNames = {};
            try {
                var list0 = api.list(skin) || {};
                Object.keys(list0).forEach(function (k) {
                    var e = list0[k] || {};
                    if (e.rosterKey === rosterKey) rosterNames[String(e.name || "").trim().toLowerCase()] = true;
                });
            } catch (err) { /* roster membership read failed: treat all as new */ window.SX.sxErrLog("06d3-profile-about:555", err); }
            var savedN = 0, updatedN = 0, blocked = [], failed = [], skipped = [];
            var lastGate = null;
            loaded.forEach(function (p) {
                var payload;
                try { payload = yx.serialize("profile", { person: p.id }); } catch (err) { payload = null; }
                if (!payload || !payload.ratings || !Object.keys(payload.ratings).length) { skipped.push(p.name); return; }
                payload.photos = [];
                payload.noFlash = true;
                var entry = { kind: "sample", name: p.name, count: Object.keys(payload.ratings).length, payload: payload, roster: rosterName, rosterKey: rosterKey, identity: payload.identity || null, profileUuid: payload.profileUuid || (payload.identity && payload.identity.id) || null };
                var about = oneLiners[p.id] || "";
                if (about) entry.about = about;
                var isMember = Boolean(rosterNames[p.name.toLowerCase()]);
                if (!isMember && fr && typeof fr.ensureGate === "function") {
                    var g;
                    try { g = fr.ensureGate(skin, rosterKey, currentCount + 1); } catch (err) { g = null; }
                    if (g && !g.allowed) { lastGate = g; blocked.push(p.name); return; }
                }
                var saved = null;
                try { saved = api.save(skin, entry); } catch (err) { saved = null; }
                if (!saved) { failed.push(p.name); return; }
                if (!isMember) currentCount += 1;
                if (saved.updated) updatedN += 1; else savedN += 1;
            });
            /* The pack is the FULL roster (every local sample carrying
               this rosterKey), not just the profiles saved just now. */
            var members = [];
            try {
                var list1 = api.list(skin) || {};
                Object.keys(list1).forEach(function (k) {
                    var e = list1[k] || {};
                    if (e.rosterKey !== rosterKey) return;
                    var copy = JSON.parse(JSON.stringify(e));
                    delete copy.local;
                    if (!copy.identity && copy.payload && copy.payload.identity) copy.identity = copy.payload.identity;
                    if (!copy.profileUuid) copy.profileUuid = (copy.identity && copy.identity.id) || (copy.payload && copy.payload.profileUuid) || null;
                    members.push(copy);
                });
            } catch (err) { members = []; }
            if (members.length) {
                try {
                    var pack = { format: "flexcapades-roster", version: 1, skin: skin, name: rosterName, exportedAt: new Date().toISOString(), samples: members };
                    var blob = new Blob([JSON.stringify(pack, null, 2) + "\n"], { type: "application/json" });
                    var a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = skin + "-" + rosterKey + ".json";
                    document.body.appendChild(a);
                    a.click();
                    SexcapadesRuntime.TimerManager.setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
                } catch (err) { /* the roster is saved even if the download fails */ window.SX.sxErrLog("06d3-profile-about:602", err); }
            }
            var parts = [];
            if (savedN) parts.push(savedN + " added");
            if (updatedN) parts.push(updatedN + " updated");
            var msg = "Roster '" + rosterName + "' — " + (parts.length ? parts.join(", ") : "no members") + " (" + members.length + " total)" + (members.length ? ", pack downloaded." : ".");
            if (blocked.length) {
                msg += " " + blocked.length + " profile" + (blocked.length === 1 ? "" : "s") + " could not be added" + (lastGate && lastGate.reason ? " — " + lastGate.reason : " — the roster is at the free cap.");
            }
            if (failed.length) msg += " " + failed.length + " could not be saved — browser storage may be full.";
            if (skipped.length) msg += " " + skipped.length + " skipped (no ratings).";
            sxShowStatusToast(msg, (blocked.length || failed.length || skipped.length) ? { tone: "error" } : {});
            try { if (typeof api.refresh === "function") api.refresh(); } catch (err) { /* menu rebuild is best-effort */ window.SX.sxErrLog("06d3-profile-about:614", err); }
            sxSyncLocalSampleBtn();
            sxMarkLoadedSamples();
        }
        window.sxCreateRosterFromLoaded = sxCreateRosterFromLoaded;
        function sxRemoveLocalSample(key) {
            var api = window.SX.SX_LOCAL_SAMPLES;
            if (!api || typeof api.remove !== "function") return;
            /* (a) Removing a roster member is a membership change: if
               the roster is large / grandfathered, it needs an active
               registration window. Removing from a free roster is free. */
            var frRem = window.SX.SX_ROSTER_FREEMIUM;
            if (frRem && typeof frRem.gateRemove === "function" && typeof frRem.individualsOf === "function") {
                try {
                    var listR = (api.list && typeof api.list === "function") ? (api.list(sxLocalSampleSkin()) || {}) : {};
                    var entryR = listR[key];
                    if (entryR && entryR.rosterKey) {
                        var gRem = frRem.gateRemove(sxLocalSampleSkin(), String(entryR.rosterKey), frRem.individualsOf(entryR));
                        if (!gRem.allowed) {
                            if (typeof frRem.blockedToast === "function") frRem.blockedToast(gRem);
                            return;
                        }
                    }
                } catch (err) { /* a gate failure must not block a remove */ window.SX.sxErrLog("06d3-profile-about:637", err); }
            }
            var removedName;
            try { removedName = api.remove(sxLocalSampleSkin(), key); } catch (err) { removedName = false; }
            if (removedName) {
                sxShowStatusToast("Removed " + removedName + " from local samples.");
                sxSyncLocalSampleBtn();
                sxMarkLoadedSamples();
            }
        }
        let fw = !1;
        function sxDismissIndependentTip() {
            var t = e.byId("profileIndependentTip");
            t && (t.hidden = !0, t.style.display = "none"), fw = !0;
        }
        // DETAILS HARD BLOCK (owner ruling, 2026-10-27): the profile
        // details dialog opens ONLY for the profile of the tab active in
        // the viewport. bw() is the dialog's only opener, so the gate
        // lives here, ahead of every state change bw makes: a blocked
        // attempt opens nothing, changes no profile, writes nothing, and
        // never activates the target's tab - it refuses with a visible
        // toast naming the profile. While a pair (match) tab is active,
        // only that pair's own saved-group profile may open; its member
        // profiles may not. bw(null) is profile CREATION (not any existing
        // profile's details) and the transient guide profile has no tab
        // at all, so neither is a non-active profile's details; both pass.
        function sxDetailsBlocked(t) {
            const a = e.byId("toast"), r = e.byId("toastMessage");
            if (!a || !r) return;
            r.textContent = `Details for ${wt[t] || "that profile"} open only while its tab is the one on screen — switch to that tab first.`;
            a.dataset.tone = "error", a.setAttribute("role", "alert"), a.classList.add("is-persistent", "show");
        }
        // Sharing surfaced in About (2026-12-19): status at a
        // glance; Edit profile is where it is managed.
        function sxRenderSharingSurface(pid) {
            const text = e.byId("profileDialogSharingText"), btn = e.byId("profileDialogSharingManage");
            const section = e.byId("profileDialogSharingSection");
            if (!section || !text || !pid) return;
            section.hidden = true;
            text.textContent = "";
            if (btn && !btn.dataset.wired) {
                btn.dataset.wired = "1";
                btn.addEventListener("click", () => sxSetProfileDialogMode("edit"));
            }
            const fill = () => {
                if (Hy !== pid || !window.SX.sxSharingSummary) return;
                const sum = window.SX.sxSharingSummary(pid);
                const win = sum.window;
                section.hidden = false;
                text.textContent = (sum.shared
                    ? "Shared to Discord (" + (sum.scope || "private") + ")" +
                      (sum.viewUntil ? ", viewable until " + new Date(sum.viewUntil).toLocaleString() : ", no view expiry") +
                      (sum.autoUpdate ? ", auto-update on" : "") + ". "
                    : sum.revokedAt ? "Discord share revoked " + new Date(sum.revokedAt).toLocaleString() + " — restore it in Edit profile. "
                    : "Not shared to Discord. ") +
                    sum.keysActive + " active QR key(s)" +
                    (sum.keysRevoked ? ", " + sum.keysRevoked + " revoked" : "") + ". " +
                    "Sharing window: shared copies viewable " +
                    (win.viewUntilHours ? win.viewUntilHours + " hours" : "without expiry") +
                    "; new QR keys live " +
                    (win.keyLifetimeHours ? win.keyLifetimeHours + " hours" : "their default span") + ".";
            };
            if (window.SX.sxSharingSummary) fill();
            else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(fill).catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d3-profile-about.js:831", e); });
        }
        function sxRenderDeviceAuth(profileUuid, retried) {
            const host = e.byId("profileDeviceAuth");
            if (!host) return;
            host.innerHTML = "";
            const api = window.SX && window.SX.sxSentinelRoom;
            if (!profileUuid) return;
            if (!api || !api.authenticateThisDevice) {
                /* Room API ships in the Sentinel pack, not features:
                   loading features then recursing looped forever on
                   the cached promise (YoBiche 2026-12-20). Load the
                   right pack, retry once, then say so plainly. */
                if (!retried && window.SX.sxLoadSentinel) {
                    host.textContent = "Device authentication: loading room tools…";
                    window.SX.sxLoadSentinel()
                        .then(() => sxRenderDeviceAuth(profileUuid, true))
                        .catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d3-profile-about.js:840", e); host.textContent = "Device authentication unavailable — room tools could not be loaded. Reopen this profile to retry."; });
                } else {
                    host.textContent = "Device authentication unavailable — room tools did not register. Reopen this profile to retry.";
                }
                return;
            }
            const line = document.createElement("p");
            line.textContent = "Device authentication: checking this device…";
            host.appendChild(line);
            const syncRow = document.createElement("p");
            const syncBtn = document.createElement("button");
            syncBtn.type = "button"; syncBtn.className = "action-btn primary";
            syncBtn.textContent = "QR authenticate";
            syncBtn.title = "One signed QR code authenticates another device for this profile — device signing only, no profile data. Share the profile itself via Discord or file.";
            syncBtn.addEventListener("click", () => {
                if (window.SX.sxQrAuthenticate) window.SX.sxQrAuthenticate(Hy);
                else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(() => window.SX.sxQrAuthenticate && window.SX.sxQrAuthenticate(Hy));
            });
            syncRow.appendChild(syncBtn);
            const offerBtn = document.createElement("button");
            offerBtn.type = "button"; offerBtn.className = "action-btn";
            offerBtn.textContent = "Discord profile offer QR";
            offerBtn.title = "One QR code joins the capades.io Discord and offers this profile, sealed to the recipient's public key — no QR sequence, and the sync card keeps its room.";
            offerBtn.addEventListener("click", () => {
                if (window.SX.sxDiscordOfferViaQr) window.SX.sxDiscordOfferViaQr(Hy);
                else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(() => window.SX.sxDiscordOfferViaQr && window.SX.sxDiscordOfferViaQr(Hy));
            });
            syncRow.appendChild(offerBtn);
            const shareBtn = document.createElement("button");
            shareBtn.type = "button"; shareBtn.className = "action-btn primary";
            shareBtn.textContent = "Share via Sentinel";
            shareBtn.title = "Preferred sharing: push this profile to Sentinel, mint permanent sync-card or temporary QR keys, load profiles via Sentinel.";
            shareBtn.addEventListener("click", () => {
                if (window.SX.sxDiscordShareDialog) window.SX.sxDiscordShareDialog(Hy);
                else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(() => window.SX.sxDiscordShareDialog && window.SX.sxDiscordShareDialog(Hy));
            });
            syncRow.appendChild(shareBtn); host.appendChild(syncRow);
            // Sharing window, managed here in Edit profile: standing
            // terms the Share via Sentinel dialog starts from.
            const winRow = document.createElement("p");
            const winLabel = document.createElement("span");
            winLabel.textContent = "Sharing window — shared copy viewable ";
            const vuSel = document.createElement("select");
            [["0","without expiry"],["24","1 day"],["168","7 days"],["720","30 days"]]
                .forEach(([v,t]) => { const o=document.createElement("option"); o.value=v; o.textContent=t; vuSel.appendChild(o); });
            const keyLabel = document.createElement("span");
            keyLabel.textContent = "; new QR keys live ";
            const lifeSel = document.createElement("select");
            [["0","their default span"],["1","1 hour"],["4","4 hours"],["24","1 day"],["168","7 days"],["720","30 days"],["8760","1 year"]]
                .forEach(([v,t]) => { const o=document.createElement("option"); o.value=v; o.textContent=t; lifeSel.appendChild(o); });
            const applyWin = () => {
                if (!window.SX.sxSharingWindow) return;
                const w = window.SX.sxSharingWindow();
                vuSel.value = String(w.viewUntilHours || 0);
                lifeSel.value = String(w.keyLifetimeHours || 0);
            };
            const saveWin = () => {
                if (window.SX.sxSetSharingWindow) window.SX.sxSetSharingWindow({
                    viewUntilHours: Number(vuSel.value) || 0,
                    keyLifetimeHours: Number(lifeSel.value) || 0 });
            };
            vuSel.addEventListener("change", saveWin);
            lifeSel.addEventListener("change", saveWin);
            winRow.append(winLabel, vuSel, keyLabel, lifeSel);
            const winNote = document.createElement("p");
            winNote.textContent = "Share via Sentinel manages scope, QR keys (revoke and un-revoke), who got copies, and revoking or restoring the share. About shows the status.";
            host.append(winRow, winNote);
            if (window.SX.sxSharingWindow) applyWin();
            else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(applyWin).catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d3-profile-about.js:905", e); });
            const pending = api.pendingDeviceClaims ? api.pendingDeviceClaims(profileUuid) : [];
            pending.forEach(claim => {
                const row = document.createElement("p");
                row.textContent = `⚠ New device claiming this profile in the live room (${claim.name}${claim.admitted ? "" : ", waiting"}). Enroll only if it really is them — a shared profile file carries the ID, not authority. `;
                const btn = document.createElement("button");
                btn.type = "button"; btn.className = "action-btn primary";
                btn.textContent = "Enroll that device";
                btn.addEventListener("click", () => {
                    if (api.enrollPendingDevice(claim.seatId)) sxRenderDeviceAuth(profileUuid);
                });
                row.appendChild(btn); host.appendChild(row);
            });
            api.thisDeviceEnrolled(profileUuid).then(enrolled => {
                if (enrolled) { line.textContent = "Device authentication: this device is authenticated for this profile ✓"; return; }
                line.textContent = "Device authentication: this device is not yet authenticated for this profile. ";
                const btn = document.createElement("button");
                btn.type = "button"; btn.className = "action-btn";
                btn.textContent = "Authenticate this device";
                btn.title = "Enroll this device's signing key for this profile on this device. A host still approves a new device the first time it joins their room.";
                btn.addEventListener("click", () => {
                    api.authenticateThisDevice(profileUuid).then(() => sxRenderDeviceAuth(profileUuid));
                });
                line.appendChild(btn);
            });
        }
        function sxOpenProfileDetails(t = null, n = {}) {
            if (t && vt[t] && t !== ROXY_PROFILE_ID) {
                const sxTab = sxCurrentTab(), sxAllowed = sxTab ? t === (sxTab.groupId || null) : t === Mt;
                if (!sxAllowed) return sxDetailsBlocked(t), !1;
            }
            zy = null, sxCloseAddMenu(), sxCloseSampleSubmenus(), sxCloseModalDialog(kg), Hy = t && vt[t] ? t : null;
            const i = Hy ? sxNormalizeGenders(rt[Hy]) : [];
            Hg.value = Hy ? wt[Hy] : "", sxApplyGenderSelection(i), sxApplyOrientationSelection(Hy ? ot[Hy] : []), sxApplyRoleSelection(Hy ? st[Hy] : []), sxRenderSelfLabels(Hy), Pz.value = Hy ? String(pz[Hy] || "") : "",
            Kg.value = Hy ? sxNormalizeAgeText(lt[Hy]) : "", zg.value = Hy ? sxNormalizeLocationText(ct[Hy]) : "", sxFillContactFields(Hy ? ut[Hy] : null),
            im.value = Hy ? String(nt[Hy] || "") : "", rm.value = Hy ? String(it[Hy] || "") : "",
            sxRefreshAboutCounts(), Wy = Hy ? sxClonePhotoRecords(dt[Hy]) : [], lm.value = "", sxRenderPhotoThumbs(), sxRenderTimingSummary(Hy),
            // Cross-map identity (2026-12-16): name/About Me above are
            // THIS map's display overrides, prepopulated from the
            // identity defaults when the profile arrived from another
            // map. Show the profile ID and defaults; the checkbox is
            // the explicit way to promote this map's wording to the
            // defaults other maps prepopulate from.
            (function () {
                const box = e.byId("profileDetailsIdentity"), text = e.byId("profileDetailsIdentityText"), promote = e.byId("profileDetailsIdentityPromote");
                if (!box || !text || !promote) return;
                promote.checked = Boolean(Hy && sxProfileIdentity(Hy) && (sxProfileIdentity(Hy).defaultsSticky || (wt[Hy] === sxProfileIdentity(Hy).defaultName && String(nt[Hy] || "") === sxProfileIdentity(Hy).defaultAbout)));
                if (!Hy) { box.hidden = !0; text.textContent = ""; return; }
                const ident = sxProfileIdentity(Hy);
                box.hidden = !1;
                text.textContent = ident ? `Profile ID ${ident.id} — the same ID on every map, no account. Default name: ${ident.defaultName || "—"}. Name and About Me above are this map's wording; gender and pronouns carry to other maps as defaults.` : "";
                sxRenderDeviceAuth(ident ? ident.id : null);
            })(),
            sxRefreshGenderPicker(), sxCloseGenderPicker(), sxRefreshOrientationPicker(),
            sxCloseOrientationPicker(), sxRefreshRolePicker(), sxCloseRolePicker(), sxMarkFieldInvalid("profileDetailsNameField", "profileDetailsNameError", !1),
            sxMarkFieldInvalid("profileDetailsGenderField", "profileDetailsGenderError", !1), sxMarkFieldInvalid("profileDetailsSexualityField", "profileDetailsSexualityError", !1),
            sxMarkFieldInvalid("profileDetailsAgeField", "profileDetailsAgeError", !1), sm.textContent = "",
            Uy = sxEditorStateText(), Gy = sxClonePhotoRecords(Wy), e.byId("saveProfileDetails").textContent = Hy ? "Save changes" : "Create profile",
            e.byId("profileDetailsLoadersLabel").textContent = Hy ? "Tests and imported values" : "Start with a test or import",
            sxSetProfileDialogMode("about" === n.mode && Hy ? "about" : "edit");
            const a = e.byId("profileIndependentTip"), r = !Hy && Object.keys(vt).filter(e => e !== Et).length >= 1;
            a.hidden = !r || fw, a.hidden || (a.style.display = ""), r && !fw && (fw = !0);
            var o = e.byId("dismissProfileIndependentTip");
            o && !o.dataset.dpiBound && (o.dataset.dpiBound = "1", o.addEventListener("click", sxDismissIndependentTip)),
            sxOpenModalDialog(_g), requestAnimationFrame(() => {
                const t = _g.querySelector(".dialog-body");
                t && (t.scrollTop = 0);
                const i = "about" === gw ? e.byId("profileDialogEdit") : n.focusPhotos ? e.byId("chooseProfilePhotos") : Hg;
                n.focusPhotos && i.scrollIntoView({
                    block: "center"
                }), i.focus({
                    preventScroll: "about" === gw
                });
            });
            return !0;
        }
        function sxSaveProfileDetails(e = null, t = "auto") {
            sxScoringProfileIds();
            const typedName = Hg.value.trim().replace(/\s+/g, " "), n = typedName || "New profile", nameWasBlank = !typedName, i = sxReadGenderSelection(), a = sxReadOrientationSelection(), r = sxReadRoleSelection(), sxLabelsRead = sxReadSelfLabelSelection(), sxLabels = null === sxLabelsRead ? sxNormalizeSelfLabels(Hy ? sxSelfLabels[Hy] : []) : sxLabelsRead, o = sxNormalizeAgeText(Kg.value), s = sxNormalizeLocationText(zg.value), l = Hy, c = sxClonePhotoRecords(Wy), d = l ? sxClampVeilLevel(vpt[l]) : 50, u = readContactBlocks();
            if (Kg.value.trim() && !o) return sxMarkFieldInvalid("profileDetailsAgeField", "profileDetailsAgeError", !0, "Enter an age from 18 to 120."),
            sm.textContent = "Check the age and try again." + (jY ? ` Then your ${jY} opens.` : ""), void (Kg.focus(), jY && sm.scrollIntoView({ block: "nearest" }));
            sxMarkFieldInvalid("profileDetailsNameField", "profileDetailsNameError", !1), sxMarkFieldInvalid("profileDetailsGenderField", "profileDetailsGenderError", !1), sxMarkFieldInvalid("profileDetailsSexualityField", "profileDetailsSexualityError", !1);
            if (sm.textContent = "", u.error) return sm.textContent = u.error + (jY ? ` Then your ${jY} opens.` : ""), void (u.field.focus(), jY && sm.scrollIntoView({ block: "nearest" }));
            const p = u.contact, h = im.value.trim().slice(0, 975), g = rm.value.trim().slice(0, 325), m = sxFindProfileByName(n), q = Pz.value.trim().slice(0, 60), promoteBox = document.getElementById("profileDetailsIdentityPromote"), promoteIdentity = Boolean(promoteBox && promoteBox.checked);
            // NOTE: this function's first parameter is also named e
            // (the converter kind), shadowing the outer DOM helper —
            // e.byId here threw on every Save and no rename landed.
            if (!nameWasBlank && m && m !== l) return sm.textContent = `${n} already has a profile — rename this one differently, or switch to that profile.` + (jY ? ` Then your ${jY} opens.` : ""),
            sxMarkFieldInvalid("profileDetailsNameField", "profileDetailsNameError", !0, `${n} already has a profile.`), Hg.focus(),
            void (Hg.select(), Hg.scrollIntoView({ block: "nearest" }));
            const sxEditVy = id => { const b = Vy; Vy = null, jY = null, b && b(id); };
            const f = l && zy && zy.id === l ? zy : null;
            if (zy = null, sxCloseModalDialog(_g), queueMicrotask(() => {
                (_g.open || _g.hasAttribute("open")) && sxCloseModalDialog(_g);
            }), Hy = null, Wy = [], lm.value = "", Uy = "", Gy = [], l) {
                if (!vt[l]) return;
                const u = wt[l] !== n || JSON.stringify(sxNormalizeGenders(rt[l])) !== JSON.stringify(i) || JSON.stringify(sxNormalizeOrientations(ot[l])) !== JSON.stringify(a) || JSON.stringify(sxNormalizeRoles(st[l])) !== JSON.stringify(r) || JSON.stringify(sxNormalizeSelfLabels(sxSelfLabels[l])) !== JSON.stringify(sxLabels) || sxNormalizeAgeText(lt[l]) !== o || sxNormalizeLocationText(ct[l]) !== s || JSON.stringify(sxClonePhotoRecords(dt[l])) !== JSON.stringify(c) || JSON.stringify(sxNormalizeContactRecord(ut[l])) !== JSON.stringify(p) || String(nt[l] || "") !== h || String(it[l] || "") !== g || sxClampVeilLevel(vpt[l]) !== d || String(pz[l] || "") !== q;
                // Identity (2026-12-16): gender/pronouns are identity
                // defaults and always update; name/about are this
                // map's overrides and become the cross-map defaults
                // only when the person checked the promote box.
                const identBefore = sxProfileIdentity(l);
                profileIdentities[l] = {
                    id: identBefore ? identBefore.id : sxProfileUuid(l),
                    defaultName: promoteIdentity ? n : identBefore ? identBefore.defaultName : n,
                    defaultAbout: promoteIdentity ? h : identBefore ? identBefore.defaultAbout : h,
                    gender: i.slice(),
                    pronouns: q,
                    defaultsSticky: promoteIdentity
                };
                const identChanged = !identBefore || JSON.stringify(profileIdentities[l]) !== JSON.stringify(identBefore);
                return wt[l] = n, rt[l] = i, ot[l] = a, st[l] = r, sxSelfLabels[l] = sxLabels, pz[l] = q, lt[l] = o, ct[l] = s, dt[l] = c,
                ut[l] = p, nt[l] = h, it[l] = g, vpt[l] = d, (u || identChanged) && sxTouchProfile(l), sxSendConsentedSurvey("save", l), void requestAnimationFrame(() => {
                    sxRenderProfileTabs(), sxRequestMapPaint({
                        animate: !1
                    }), Cn.getBoundingClientRect(), Oc.open && sxPrepScribeDialog(), f ? f.action() : "outline" === e ? sxOpenHotList(l) : "testchooser" === e ? sxOpenTestChooser(l) : e ? sxOpenResultConverter(e, t, l) : sxEditVy(l);
                });
            }
            const y = sxAllocateProfileId(n);
            SX_PROFILE_RECORD_LISTS.forEach(e => e[y] = {}), wt[y] = n, rt[y] = i, ot[y] = a, st[y] = r, sxSelfLabels[y] = sxLabels, pz[y] = q, lt[y] = o, ct[y] = s,
            dt[y] = c, ut[y] = p, nt[y] = h, it[y] = g, vpt[y] = d, vht[y] = !1, profileUuids[y] = makeProfileUuid(), sampleProfileFlags[y] = !1,
            profileIdentities[y] = { id: profileUuids[y], defaultName: n, defaultAbout: h, gender: i.slice(), pronouns: q, defaultsSticky: promoteIdentity },
            sxTouchProfile(y), sxAdoptDraftRatings(y),
            sxAutoSelect(y), sxActivateProfile(y, {
                blankStart: !0
            }), sxSendConsentedSurvey("save", y);
            const b = Vy;
            Vy = null, jY = null, "outline" === e ? sxOpenHotList(y) : "testchooser" === e ? sxOpenTestChooser(y) : e ? sxOpenResultConverter(e, t, y) : b && b(y);
        }
