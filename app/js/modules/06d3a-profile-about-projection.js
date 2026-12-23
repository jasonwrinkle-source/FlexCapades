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
