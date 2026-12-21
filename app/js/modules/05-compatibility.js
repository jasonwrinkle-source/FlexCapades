        function sxMintPairGroup(pairOp) {
            // Pair kind (2026-10-27): "straight" mints a ⊙ pair; every
            // other call is the original bowtie mint, unchanged. The
            // kind drives the name join below (⋈ vs ⊙), the pairOp
            // field on the group record, and - through that field -
            // Rd's compute dispatch.
            const sxPairOp = sxNormalizePairOp(pairOp);
            const t = (qd.length ? qd : sxScoringProfileIds()).filter(e => vt[e]);
            if (t.length < 2) return !1;
            const n = t.map(e => ({
                name: wt[e],
                ratings: sxCloneProfileRecord(vt[e]),
                annotations: sxCloneProfileRecord(Qe[e]),
                fantasyOnly: sxCloneProfileRecord(Je[e]),
                alreadyTried: sxCloneProfileRecord(et[e]),
                importedChildren: sxCloneProfileRecord(at[e]),
                genders: sxNormalizeGenders(rt[e]),
                orientations: sxNormalizeOrientations(ot[e]),
                veil: sxClampVeilLevel(vpt[e]),
                veilEnabled: Boolean(vht[e]),
                net: sxClampVeilLevel(vpt[e]),
                netEnabled: Boolean(vht[e])
            }));
            const a = t.map(e => String(wt[e] || "Profile").trim()).join(sxPairJoin(sxPairOp));
            const o = sxAllocateProfileId(a);
            const opName = "straight" === sxPairOp ? "straight" : "minus" === sxPairOp ? "minus" : "cross";
            // Match-tab fix (2026-10-26): saving CLOSES the match view.
            // Every match tab is torn down and the stage deactivated
            // before the strip rebuilds below, so post-save the screen is
            // the new group profile's own map with the group as the
            // active profile - no match chrome left on screen (the old
            // code left the tab active and visible, which made the new
            // group tab a guaranteed no-op click and read as being
            // trapped on the comparison tab). The teardown is shared
            // with the auto-create select-existing path.
            sxTeardownMatchTabs();
            return vt[o] = {}, Ze[o] = {}, Qe[o] = {}, Je[o] = {}, et[o] = {}, tt[o] = {}, sxNoteShared[o] = {}, at[o] = {}, 
            gt[o] = {}, mt[o] = {}, wt[o] = a, profileSkins[o] = window.SX.SX_ACTIVE_SKIN || "sexcapades", rt[o] = [ "couple" ], ot[o] = [ "mixed" ], st[o] = [], 
            lt[o] = "", ct[o] = "", dt[o] = [], ut[o] = {}, pz[o] = "", nt[o] = "", it[o] = "", vpt[o] = 50, 
            vht[o] = !1, ft[o] = {
                kind: "group",
                pairOp: sxPairOp,
                isPseudoProfile: !0,
                operation: opName,
                sourceIds: t.slice(),
                sourceNames: t.map(e => wt[e] || "Profile"),
                sourceProfiles: n,
                fingerprint: typeof sxSourcesFingerprint === "function" ? sxSourcesFingerprint(t) : "",
                recipe: {
                    operation: opName,
                    sourceProfileIds: t.slice(),
                    sourceNames: t.map(e => wt[e] || "Profile")
                },
                percent: 0,
                things: 0,
                clicks: 0,
                limits: 0,
                matchDetails: {},
                results: {
                    matches: [],
                    curiousAbout: [],
                    mismatched: []
                }
            }, sxRefreshGroupScore(o), sxProfileColor(o), Mt = o, It = o, sxSel(null, "clear"), qd = [], Wd = null, sxHoldExpansion(), sxExpandGroupMap(), 
            // Save marking (2026-10-26): Rd marks EVERY recompute dirty
            // (zt at its tail) - that recompute-marking, not the save
            // itself, is why a freshly saved group tab still read
            // "unsaved changes" live. Zd IS the save (and, since
            // auto-create, creation and save are the same act), so the
            // new group must not arrive marked by its own creation: the
            // flag is cleared here, the same end state saveActiveProfile
            // leaves via Vt. It is cleared directly rather than through
            // Vt so the draft-autosave timer Rd's zt queued - the
            // Remember-on-this-device persist path - still fires and
            // persists the group like any other profile; that timer's
            // own Vt then finishes the cleanup. Later edits re-mark
            // through zt as usual.
            delete yt[o], sxSyncUnsavedFlag(), sxRenderProfileTabs(), sxRequestMapPaint(), !0; /* viewport preserved */
        }
        // Drop a Setter handoff and return Scribe to its independent
        // brief (2026-12-09, owner ruling): clearing the Scene Guide
        // brief field, or the Disconnect from Setter button, releases
        // the piped-in operation and topic scope. The brief help text
        // has always said clearing the field returns Scribe to its
        // independent brief; before this fix it only cleared the text
        // while the handoff object stayed live, so the operation guard
        // kept firing. The handoff binding is shared with the Scribe
        // pack (pack transform sentinel), so nulling it here releases
        // the prompt builder's topic scope too.
        // Sync the Scribe operation section from the current cast and
        // handoff (2026-12-09, owner ruling): a single-profile cast
        // shows the section greyed out — the operation does not apply
        // to one profile, but the user can see it exists. A handoff
        // carrying a real operation locks the radios. Otherwise the
        // radios are free. Reads the cast from scribeCastIds /
        // scribeLeadId (set on every Scribe open) and the shared
        // handoff binding.
        // Mode hierarchy (owner ruling 2026-12-16): Form
        // (Discussion/Story) beside Mode (Co-explore the map /
        // Explore each other); Cross / Straight / Circle Minus are
        // subordinate to Explore each other only. Pre-existing
        // ratings influence the default mode: no profile, blank,
        // single-rating, or any sparse participant defaults to
        // Co-explore the map — the same exploration journey at
        // every sparsity. Two or more participants each carrying
        // recorded positions default to Explore each other. An
        // explicit mode choice stands until Scribe is reopened on
        // a cast; a Setter handoff carrying an operation locks
        // Explore each other with that operation.
        function sxScribeRatingCounts(ids) {
            return (ids || []).map(function (id) {
                var ratings = vt[id] || {};
                return Object.keys(ratings).filter(function (k) { return ratings[k] != null; }).length;
            });
        }
        function sxScribeMode() {
            return window.SX.__sxScribeMode || "co_explore";
        }
        window.SX.sxScribeMode = sxScribeMode;
        // Mode & operation live in Setter only (2026-12-18,
        // owner ruling): Scribe carries no duplicate Mode/Operation
        // controls and the hypermap carries no operation icons.
        // Scribe follows the Setter operation stored for its cast
        // (sparse casts default Co-explore there); a Setter handoff
        // operation wins while the brief is connected. The Scribe
        // panel shows the inherited setting read-only.
        function sxSyncScribeOperationField() {
            const handoffOp = (scribeEncounterHandoff && !scribeEncounterHandoff.legacy && [ "cross", "straight", "minus", "full_arc", "exploration" ].includes(scribeEncounterHandoff.operation)) ? scribeEncounterHandoff.operation : null;
            var voiceIds = (scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(function (x) { return vt[x]; });
            var op = handoffOp || (typeof window.SX.sxSetterOperationFor === "function"
                ? window.SX.sxSetterOperationFor(voiceIds) : "exploration");
            if (voiceIds.length < 2) op = "exploration";
            scribeOperation = op;
            window.SX.__sxScribeMode = op === "exploration" ? "co_explore" : "explore_each_other";
            const label = e.byId("scribeOperationFromSetter");
            if (label) {
                const opName = { exploration: "Co-explore the map", cross: "Explore each other · Communion (⋈)", straight: "Explore each other · Common ground (⊙)", minus: "Explore each other · Circle Minus (⊖)", full_arc: "Explore each other · Full arc (⋈⊙⊖)" }[op] || op;
                label.textContent = "Mode & operation (Setter): " + opName;
            }
        }
        window.SX.sxSyncScribeOperationField = sxSyncScribeOperationField;
        function sxDropScribeHandoff() {
            scribeEncounterHandoff = null;
            const ta = e.byId("scribeGuideBrief");
            if (ta) { ta.value = ""; delete ta.dataset.origin; }
            if (window.SX.sxSyncGuideBriefLabel) window.SX.sxSyncGuideBriefLabel();
            const sd = e.byId("scribeDetails");
            if (sd && sd.dataset.fromSetter && String(sd.value || "").trim() === String(sd.dataset.fromSetter || "").trim()) {
                sd.value = "";
                delete sd.dataset.fromSetter;
                sd.dispatchEvent(new Event("input", { bubbles: true }));
            }
            // Re-sync the operation section: a single-profile cast
            // stays greyed out; a multi-profile cast frees the radios.
            sxSyncScribeOperationField();
            const discBtn = e.byId("scribeBriefDisconnectBtn");
            if (discBtn) discBtn.hidden = true;
        }
        // M2 (usability Wave 1A): join cast names with " + ", expanding any
        // first-word name that collides within the cast to the full name.
        function sxCollisionAwareCastText(ids) {
            var short = ids.map(e => sxCastNameText(e));
            var counts = {};
            short.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
            return ids.map((e, i) => {
                if (counts[short[i]] < 2) return short[i];
                var full = String(wt[e] || "").trim();
                if (/^profile\s*1$/i.test(full)) full = "Jason";
                return full || short[i];
            }).join(" + ");
        }

        // Scribe form chooser sync (2026-12-14 story restoration):
        // Discussion / Story on every map, skin genre preselects
        // the default only; delivery choice shows inside Story.
        function sxSyncScribeFormField() {
            const form = typeof sxScribeForm === "function" ? sxScribeForm() : (window.SX.__sxScribeFormChoice || (window.SX.SX_SCRIBE && "story" === window.SX.SX_SCRIBE.genre ? "story" : "discussion"));
            document.querySelectorAll('input[name="scribeForm"]').forEach(r => { r.checked = r.value === form; });
            const delivery = typeof sxScribeDelivery === "function" ? sxScribeDelivery() : (window.SX.__sxScribeDeliveryChoice || "oneshot");
            document.querySelectorAll('input[name="scribeDelivery"]').forEach(r => { r.checked = r.value === delivery; });
            const wrap = e.byId("scribeDeliveryWrap");
            if (wrap) wrap.hidden = "story" !== form;
            // Presentation, delivery, and length are Story
            // sub-options (Jason, 2026-12-18): indented under Story,
            // visible only when Story is chosen, hidden for
            // Discussion. Length reads "Estimated end length" for
            // dramatized presentation, plain "Length" narrated.
            const storyOptions = e.byId("scribeStoryOptions");
            if (storyOptions) storyOptions.hidden = "story" !== form;
            const presChecked = document.querySelector('input[name="scribePresentation"]:checked');
            const lengthLegend = e.byId("scribeLengthLegend");
            if (lengthLegend) lengthLegend.textContent = presChecked && "dramatized" === presChecked.value ? "Estimated end length" : "Length";
            // Form chooser (owner direction 2026-12-16): Discussion
            // and Story are one compact segmented control on every
            // map — no disclosure triangle hiding Story (it hid less
            // than it took). On Sex the Story segment reads
            // "Story — custom literotica"; both forms first-class.
            const isSex = typeof sxScribeExplicitCeiling === "function" && sxScribeExplicitCeiling();
            const storyLabel = e.byId("scribeFormStoryLabel");
            const storyText = e.byId("scribeFormStoryText");
            if (storyText) storyText.textContent = isSex ? "Story — custom literotica" : "Story";
            if (storyLabel) storyLabel.title = isSex
                ? "Story — custom literotica built from the map: ratings as narrative weight, limits excluded."
                : "Story — narrative fiction built from the map: stances lived by characters, reasons as motivation.";
            const formHelp = e.byId("scribeFormLegend");
            if (formHelp) formHelp.title = formHelp.dataset.uiTooltip = isSex
                ? "Off keeps the guide with no script; Discussion and Story — custom literotica — are both first-class forms here."
                : "Off keeps the guide with no script; Discussion and Story on every map — the map only sets the default.";
            // Restore the segments if an older build's disclosure
            // moved them, and drop that disclosure for good.
            const formField = e.byId("scribeFormField");
            const discLabel = e.byId("scribeFormDiscussionLabel");
            const controls = (discLabel && discLabel.parentElement) ||
                (formField && formField.querySelector(".sx-form-segmented"));
            if (controls && storyLabel && storyLabel.parentElement !== controls) {
                controls.appendChild(storyLabel);
            }
            if (wrap && storyOptions && wrap.parentElement !== storyOptions) storyOptions.appendChild(wrap);
            const storyDisc = e.byId("scribeStoryDisclosure");
            if (storyDisc) storyDisc.remove();
            const desc = e.byId("scribeModeDescription");
            if (desc) desc.textContent = "off" === form
                ? "Scribe off: no script or document is written. The Setter guide still rides unless Setter is also switched off — the two switches are independent, both on by default."
                : "discussion" === form
                ? "Discussion (indaba): voices state their positions with reasons, meeting points and gaps are named — same position, different reasons is itself a discovery. On this map too — reasons people hold their stances, in the open."
                : (typeof sxScribeExplicitCeiling === "function" && sxScribeExplicitCeiling()
                    ? "Story: custom literotica built from the map — ratings as narrative weight, limits excluded, fantasy-only as fantasy. One-shot whole, or installments with prompting where you take part."
                    : "Story: narrative fiction built from this map — stances lived by characters, reasons as motivation. One-shot whole, or installments with prompting where you take part.");
            const scope = e.byId("scribeEncounterScope");
            if (scope) scope.hidden = "discussion" !== form || Boolean(scribeEncounterHandoff);
        }
        // Audience presentation lives in Scribe only (Jason,
        // 2026-12-21 control homes); same stored state the room
        // prompt reads (sxPresentationLevel).
        const audiencePresentationSelect = e.byId("audiencePresentationSelect");
        if (audiencePresentationSelect) {
            const syncAudiencePresentation = () => {
                let v = "infer";
                try {
                    const api = window.SX && window.SX.sxSentinelRoom;
                    if (api && api.currentPresentationLevel) v = api.currentPresentationLevel();
                    else v = SexcapadesRuntime.Storage.local.get("sxPresentationLevel") || "infer";
                } catch (_) { /* storage unavailable: keep Infer */ }
                if ([...audiencePresentationSelect.options].some(o => o.value === v)) audiencePresentationSelect.value = v;
            };
            syncAudiencePresentation();
            audiencePresentationSelect.addEventListener("focus", syncAudiencePresentation);
            audiencePresentationSelect.addEventListener("change", () => {
                const api = window.SX && window.SX.sxSentinelRoom;
                if (api && api.setPresentationLevel) api.setPresentationLevel(audiencePresentationSelect.value);
                else { try { SexcapadesRuntime.Storage.local.set("sxPresentationLevel", audiencePresentationSelect.value); } catch (_) { /* storage unavailable: choice applies this session only via select */ } }
            });
        }
        document.querySelectorAll('input[name="scribeForm"], input[name="scribeDelivery"]').forEach(r => {
            r.addEventListener("change", () => {
                if (!r.checked) return;
                const form = document.querySelector('input[name="scribeForm"]:checked')?.value;
                const delivery = document.querySelector('input[name="scribeDelivery"]:checked')?.value;
                if (window.SX.sxSetScribeForm) window.SX.sxSetScribeForm(form, delivery);
                else { window.SX.__sxScribeFormChoice = form; window.SX.__sxScribeDeliveryChoice = delivery; }
                sxSyncScribeFormField();
                sxSyncScribeOperationField();
            });
        });
        function sxOpenScribeChoice(t, handoff = null) {
            // Visiting Scribe changes nothing: Scribe is on
            // by default and only its explicit Off segment stops it.
            scribeEncounterHandoff = handoff; scribePrivateScope = null;
            if (!handoff || ![ "cross", "straight", "minus", "full_arc", "exploration" ].includes(handoff.operation || "")) window.SX.__sxScribeModeExplicit = false;
            if (typeof window.SX.sxSyncPrivateIndabaButton === "function") window.SX.sxSyncPrivateIndabaButton();
            if (!handoff) {
                const field = e.byId("scribeGuideBrief"); if (field) { field.value = ""; delete field.dataset.origin; }
                const bd = e.byId("scribeBriefDetails"); if (bd) bd.open = false;
                const sd = e.byId("scribeDetails");
                if (sd && sd.dataset.fromSetter && sd.value.trim() === sd.dataset.fromSetter.trim()) {
                    sd.value = "";
                    delete sd.dataset.fromSetter;
                    sd.dispatchEvent(new Event("input", { bubbles: true }));
                }
            }
            if (typeof window.SX.sxSyncScribePresentation === "function") window.SX.sxSyncScribePresentation(!1);
            const i = t[0];
            const valid = t.filter(e => vt[e]);
            if (!valid.length) {
                // Zero profiles (owner ruling 2026-12-09): Scribe
                // opens as Scribe, with an empty cast — never the
                // map-talk picker. The cast line says so plainly;
                // Generate talks about the map itself (see the
                // Generate handler and sxBuildScribePrompt).
                scribeCastIds = [], scribeLeadId = null;
                if (e.byId("scribeChoiceProfiles")) e.byId("scribeChoiceProfiles").textContent = "No profiles selected";
                if (e.byId("scribeProfiles")) e.byId("scribeProfiles").textContent = "No profiles selected";
            } else {
                scribeCastIds = t.slice(), scribeLeadId = i;
                const castText = sxCollisionAwareCastText(valid);
                if (e.byId("scribeChoiceProfiles")) e.byId("scribeChoiceProfiles").textContent = castText;
                if (e.byId("scribeProfiles")) e.byId("scribeProfiles").textContent = castText;
            }
            scribePartnerId = 2 === t.length ? t[1] : null;
            if (typeof window.__sxResponsaRefreshScribeChip === "function") window.__sxResponsaRefreshScribeChip();
            const a = t.filter(e => vt[e]).length > 1, l = e.byId("generateScribePrompt"), c = e.byId("scribeLengthUnit");
            // Mode & operation come from Setter only.
            sxSyncScribeOperationField();
            // The Disconnect button shows whenever a handoff is active,
            // legacy or not — the piped brief is what it drops.
            const discBtn = e.byId("scribeBriefDisconnectBtn");
            if (discBtn) discBtn.hidden = !handoff;
            // Reset wiring (property assignment, so re-opening never
            // stacks handlers): clearing the brief field, or the
            // Disconnect button, drops the handoff and frees Scribe.
            const briefTa = e.byId("scribeGuideBrief");
            if (briefTa) briefTa.oninput = function() {
                if (!String(briefTa.value || "").trim() && scribeEncounterHandoff) sxDropScribeHandoff();
            };
            if (discBtn) discBtn.onclick = function() { sxDropScribeHandoff(); };
            // The panel copy comes from the active skin's `scribe`
            // section (window.SX.SX_SCRIBE, set by the loader). The
            // loader swaps the same strings at boot; this re-applies
            // them on open with the cast's real single/multi form. On a
            // vanilla skin there is no Setter pointer and no
            // Literotica copy - the spec's discussion copy replaces it.
            if (window.SX.SX_SET_SCRIBE_PANEL) window.SX.SX_SET_SCRIBE_PANEL(window.SX.SX_SCRIBE, a);
            else {
                const o = e.byId("scribeModeDescription"), s = e.byId("scribeChoiceIntro"), d = e.byId("scribePageCountHelp");
                o && (o.textContent = a ? "Scribe turns your selected profiles into a Literotica-style erotic story featuring all partners’ shared desires and dynamics. For a practical play checklist and negotiation guide, use Setter." : "One profile creates a Literotica-style erotic story for fantasy and enjoyment—not a real-world plan. For a practical play checklist and negotiation guide, use Setter."),
                d && (d.textContent = "Story length in word count, paragraphs, pages, chapters, or minutes. Enter one number or a range; blank defaults to 30 minutes."),
                s && (s.textContent = a ? "Multiple profiles selected: Scribe will create a Literotica-style erotic Story featuring all selected partners." : "One profile selected: Scribe will create a Literotica-style erotic Story.");
            }
            // Zero profiles: Scribe talks about the map itself, from
            // the archetypes' recorded positions, guided by the brief
            // below and the operation. The intro says so plainly
            // instead of claiming "one profile" or asking for a
            // profile tab.
            if (!valid.length && e.byId("scribeChoiceIntro")) e.byId("scribeChoiceIntro").textContent = "No profiles selected: Generate talks about the map itself — its archetypes' recorded positions and the questions they raise. Use the brief below to guide it.";
            sxSyncScribeFormField();
            // (Pre-existing syntax repair, 2026-12-07: the Scout
            // promotion put this `const` in the middle of a comma
            // expression, which is a syntax error and broke the whole
            // bundle. Terminating the expression with `;` so the `const`
            // starts its own statement; behavior unchanged.)
            c && (c.disabled = !1);
            const scoutEl = e.byId("sceneScoutDialog");
            l && (l.textContent = "Prompt"), kg.open && sxCloseModalDialog(kg),
            Sg.open && sxCloseModalDialog(Sg), Oc.open && sxCloseModalDialog(Oc), jc.open && sxCloseModalDialog(jc),
            scoutEl && scoutEl.open && sxCloseModalDialog(scoutEl), sxOpenModalDialog(Bc);
            // Optional explicit scope: automatic ranking remains the default.
            let scope = e.byId("scribeEncounterScope");
            if (!scope && l) {
                scope = document.createElement("details"); scope.id = "scribeEncounterScope";
                const summary = document.createElement("summary"); summary.textContent = "Choose specific topics (optional)";
                scope.append(summary);
                // Keep the disclosure in normal flow above the sticky
                // action row: inserted before the Prompt button it became
                // a flex item inside that row and floated over the Scribe
                // controls beneath it while scrolling (owner report
                // 2026-12-06).
                (l.closest(".action-row") || l).insertAdjacentElement("beforebegin", scope);
                scope.addEventListener("toggle", () => { if (scope.open) sxRefreshScribeScope(); });
                document.querySelectorAll('input[name="setterOperation"], input[name="setterMode"]').forEach(r => r.addEventListener("change", () => { sxSyncScribeOperationField(); if (scope.open) sxRefreshScribeScope(); }));
            }
            if (scope && l && scope.parentElement === l.closest(".action-row")) l.closest(".action-row").insertAdjacentElement("beforebegin", scope);
            if (scope) { scope.hidden = !sxScribeIsDiscussion() || Boolean(handoff); scope.open = false; scope.querySelectorAll("label,p,.scribe-scope-group").forEach(x=>x.remove()); }
            // Reopening Scribe shows the live selection count and
            // keeps the hypermap marking in sync.
            if (window.SX.sxApplyScopeMarking)
                window.SX.sxApplyScopeMarking();
        }
        // Setter -> Scribe handoff (feature pack 10e calls
        // this): the Setter's guide enters Scribe as an optional
        // creative brief (sxGuideBriefText in 05b2). The guide text
        // is copied into the brief field - the Setter's own copy is
        // untouched - and Scribe opens on its normal choice view
        // with the Setter's cast. Returns false when the cast or
        // the guide text is unusable, so the caller can say so.
        // The Setter is an app view and the view manager does not
        // hide sibling views on open, so the handoff must close
        // the Setter view itself: left open, Scribe renders stacked
        // inside it (owner cold-open, 2026-11-29). Validation runs
        // first, so a failed handoff never strands the user
        // viewless.
        function sxRefreshScribeScope() {
            const scope = e.byId("scribeEncounterScope");
            if (!scope || scope.hidden) return;
            // Preserve checked topics across rebuilds (operation/mode
            // change refreshes this list; the selection is the user's).
            const wasChecked = new Set(Array.from(
                scope.querySelectorAll("input:checked"), x => x.value));
            // Map selection mode shares this set both ways.
            if (window.SX.sxScopeSelectedIds)
                window.SX.sxScopeSelectedIds.forEach(id => wasChecked.add(id));
            scope.querySelectorAll("label,p,.scribe-scope-group")
                .forEach(x=>x.remove());
            sxSyncScribeOperationField();
            const raw = sxEncounterMatchData(scribeCastIds, scribeOperation);
            const intro = document.createElement("p");
            intro.textContent = "Leave all unchecked for automatic selection. Checked topics are included even if the length target is short.";
            scope.append(intro);
            // Hierarchical presentation (Jason, 2026-12-20): topics
            // grouped category -> subcategory -> topic in taxonomy
            // order, matching the hypermap's structure, instead of
            // one flat list. Selection behavior is unchanged: the
            // same checkbox inputs, read the same way at Generate.
            const eligible = new Map();
            raw.established.concat(raw.curious)
                .filter(x=>!x.fantasyOnly)
                .forEach(x=>{ if (!eligible.has(x.id)) eligible.set(x.id, x); });
            // Map branch taps can sweep in ineligible topics
            // (Veiled/fantasy/excluded/unrated): prune the shared
            // set to eligible so both surfaces count one selection.
            if (scribeCastIds.length && window.SX.sxPruneScopeToEligible)
                window.SX.sxPruneScopeToEligible(eligible.keys());
            const topicLabel = x => {
                const label = document.createElement("label");
                const cb = document.createElement("input");
                cb.type = "checkbox"; cb.value = x.id;
                cb.checked = wasChecked.has(x.id);
                cb.addEventListener("change", () => {
                    const set = window.SX.sxScopeSelectedIds;
                    if (set) cb.checked ? set.add(x.id) : set.delete(x.id);
                    if (window.SX.sxApplyScopeMarking)
                        window.SX.sxApplyScopeMarking();
                });
                label.className = "scribe-scope-topic";
                label.append(cb, document.createTextNode(" " + x.label));
                return label;
            };
            const group = (name, cls) => {
                const d = document.createElement("details");
                d.className = "scribe-scope-group " + cls;
                const s = document.createElement("summary");
                s.textContent = name;
                s.dataset.sxScopeName = name;
                d.append(s);
                return d;
            };
            const placed = new Set();
            const topicIdOf = t => {
                try { return sxResolveTopicId(t); } catch (_) { return null; }
            };
            const take = topics => (topics || [])
                .map(t => eligible.get(topicIdOf(t)))
                .filter(x => x && !placed.has(x.id) && placed.add(x.id));
            (Array.isArray(h) ? h : []).forEach(cat => {
                const subs = (cat.subcategories || []).map(sub => ({
                    name: sub.name, items: take(sub.topics)
                })).filter(s => s.items.length);
                const subTopicIds = new Set((cat.subcategories || [])
                    .flatMap(sub => (sub.topics || [])
                        .map(topicIdOf)));
                const direct = take((cat.parentTopics || []).concat(
                    (cat.topics || []).filter(
                        t => !subTopicIds.has(topicIdOf(t)))));
                if (!direct.length && !subs.length) return;
                const catEl = group(cat.name, "scribe-scope-category");
                const chosen = direct.concat(subs.flatMap(s => s.items))
                    .filter(x => wasChecked.has(x.id)).length;
                if (chosen) catEl.querySelector("summary").textContent =
                    cat.name + " (" + chosen + " selected)";
                catEl.open = true;
                direct.forEach(x => catEl.append(topicLabel(x)));
                subs.forEach(sub => {
                    const subEl = group(sub.name, "scribe-scope-subcategory");
                    const n = sub.items
                        .filter(x => wasChecked.has(x.id)).length;
                    if (n) subEl.querySelector("summary").textContent =
                        sub.name + " (" + n + " selected)";
                    subEl.open = true;
                    sub.items.forEach(x => subEl.append(topicLabel(x)));
                    catEl.append(subEl);
                });
                scope.append(catEl);
            });
            const rest = Array.from(eligible.values())
                .filter(x => !placed.has(x.id));
            if (rest.length) {
                const other = group("Other topics", "scribe-scope-category");
                other.open = true;
                rest.forEach(x => other.append(topicLabel(x)));
                scope.append(other);
            }
        }
        window.SX.sxSendGuideToScribe = function(ids, text, origin, operation, encounter, setterDetails) {
            const t = (Array.isArray(ids) ? ids : []).filter(e => vt[e]);
            // A talk about the map legitimately has no cast: Scribe
            // opens with "No profiles selected" and Generate talks
            // about the map. The archetype voices are the talk's
            // voices, never the cast, so an empty cast is not a
            // failed handoff here — the voices already live in the
            // map-talk context Scribe reads.
            const isMapTalkHandoff = typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive();
            if ((!t.length && !isMapTalkHandoff) || !String(text || "").trim()) return !1;
            const rawSetterDetails = typeof setterDetails === "string"
                ? setterDetails.trim()
                : String(e.byId("setterDetails")?.value || "").trim();
            /* Option B gate (2026-12-07): the handoff opens Scribe,
               whose panel lives in the lazy Scribe pack. If the pack
               has not landed yet, queue the handoff behind its load
               and report acceptance — the same queued-intent shape
               as the Steward room bridge — instead of composing
               against pack load-stubs. Validation above still runs
               first, so an unusable handoff returns false at once. */
            if (window.SX.sxPackLoaded && !window.SX.sxPackLoaded("scribe")) {
                window.SX.sxLoadScribe().then(() => {
                    window.SX.sxSendGuideToScribe(ids, text, origin, operation, encounter, rawSetterDetails);
                }).catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05-compatibility.js:471", e); });
                return !0;
            }
            const ta = e.byId("scribeGuideBrief");
            ta && (ta.value = String(text), ta.dataset.origin = String(origin || ""));
            if (window.SX.sxSyncGuideBriefLabel) window.SX.sxSyncGuideBriefLabel();
            const bd = e.byId("scribeAdvancedDetails");
            bd && (bd.open = true);
            // Carry Setter's talk-type chips and details into
            // Scribe's details box so Scribe honors Setter's framing
            // automatically when using Setter as input (2026-12-07).
            const sd = e.byId("scribeDetails");
            if (sd) {
                const carried = rawSetterDetails
                    ? (typeof window.SX.sxTranslateSetterDetailsToScribe === "function"
                        ? window.SX.sxTranslateSetterDetailsToScribe(rawSetterDetails)
                        : rawSetterDetails)
                    : "";
                const cur = String(sd.value || "").trim();
                const prevCarried = String(sd.dataset.fromSetter || "").trim();
                if (carried) {
                    if (!cur || (prevCarried && cur === prevCarried)) {
                        sd.value = carried;
                    } else if (!cur.includes(carried)) {
                        sd.value = carried + "\n" + cur;
                    }
                    sd.dataset.fromSetter = carried;
                    sd.dispatchEvent(new Event("input", { bubbles: true }));
                } else if (prevCarried && cur === prevCarried) {
                    sd.value = "";
                    delete sd.dataset.fromSetter;
                    sd.dispatchEvent(new Event("input", { bubbles: true }));
                }
            }
            // Handoff operation rides the encounter; Scribe sync adopts it.
            const nd = e.byId("negotiationDialog");
            nd && sxCloseModalDialog(nd);
            return sxOpenScribeChoice(t, encounter || {operation:operation, topicIds:null, legacy:true}), !0;
        };
        function sxEnterScribeCast(e) {
            // Pack gate (2026-12-11): the Scribe panel prep reads
            // pack functions synchronously (cast names, discussion
            // genre). Before the lazy Scribe pack
            // lands those names are load-and-reinvoke stubs that
            // return Promises, so a first entry against a slow pack
            // opened a half-prepped panel and the Prompt button
            // then died silently. Await the pack first — with a
            // visible loading toast, so the click registers — the
            // same Option B gate Setter entry already carries.
            if (window.SX.sxPackLoaded && !window.SX.sxPackLoaded("scribe") && window.SX.sxLoadScribe) {
                sxShowStatusToast("Loading Scribe…", { persistent: !0 });
                window.SX.sxLoadScribe().then(function() {
                    sxClearStatusToast();
                    sxEnterScribeCast(e);
                }).catch(function() {
                    sxShowStatusToast("Scribe could not be loaded — check your connection and try again.", {
                        tone: "error",
                        persistent: !0
                    });
                });
                return;
            }
            // Zero profiles (owner ruling 2026-12-09): Scribe opens
            // as Scribe, with an empty cast — never the map talk.
            // The map-talk picker and the map-talk dialog prep are
            // not offered here; the owner does not want to see that
            // interface in Scribe at all. (Supersedes the 2026-12-07
            // zero-profile map-talk routing.)
            if (typeof window.SX.sxZeroProfileSelected === "function" && window.SX.sxZeroProfileSelected()) {
                sxOpenScribeChoice([]);
                return;
            }
            const t = sxScoringProfileIds(), n = t[0] || Mt;
            if (!n || !vt[n]) return;
            const i = 1 === t.length && "group" === ft[n]?.kind ? ft[n] : null, a = i && Array.isArray(i.sourceIds) ? i.sourceIds.filter(e => vt[e]) : [], r = a.length >= 2 ? a : t.length ? t.slice() : [ n ];
            // Scribe fallback, redesigned (owner ruling, 2026-10-27):
            // this state CAN still occur through the button doorway -
            // the multi-select set (Yi) can hold two or more profiles
            // while Xi() resolves to fewer than two (the selection is
            // not the active comparison, e.g. the overlay was toggled
            // off after selecting). The old route called the leniency
            // setter, which recomputed the active pair as a side
            // effect of merely opening Scribe, then retried. The retry
            // now resolves the cast straight from the live multi-select
            // and opens the Scribe choice directly - no recompute, no
            // recursion, no side effect.
            if (r.length < 2 && sxListLiveSelections().length >= 2) return sxGroupLeniency = 50, sxWriterLeniency = 50, sxCompareIds = sxListLiveSelections().filter(e => vt[e]), void sxOpenScribeChoice(sxCompareIds);
            if (r.length < 1) return void sxShowStatusToast("Scribe needs at least 1 profile in the multi-select. Select a profile tab — Ctrl+click (Cmd+click on Mac) profile tabs to build a multi-select — then open Scribe again.", {
                tone: "error",
                persistent: !0
            });
            if (a.length >= 2) return sxGroupLeniency = Number.isFinite(Number(i.leniency)) ? Number(i.leniency) : 50, sxWriterLeniency = sxGroupLeniency, void sxOpenScribeChoice(r);
            sxGroupLeniency = 50, sxWriterLeniency = 50, sxCompareIds = r.slice(), sxOpenScribeChoice(r);
        }
        function sxDrawWrappedLines(e, t, n, i, a, r, o = 99) {
            const s = String(t || "").split(/\s+/), l = [];
            let c = "";
            return s.forEach(t => {
                const n = c ? c + " " + t : t;
                e.measureText(n).width > a && c ? (l.push(c), c = t) : c = n;
            }), c && l.push(c), l.slice(0, o).forEach((t, a) => e.fillText(t + (a === o - 1 && l.length > o ? "…" : ""), n, i + a * r)), 
            i + Math.min(l.length, o) * r;
        }
        function sxRatedNodeSet(e) {
            const t = new Set, veilOn = "function" == typeof sxIsVeilEnabled && sxIsVeilEnabled(e);
            return h.forEach(n => {
                if (!sxIsBranchVeilShown(n, e)) return;
                const i = catId(n.name);
                let a = !1;
                n.topics.forEach(n => {
                    const id = sxResolveTopicId(n);
                    if (sxIsLimitOrUninterested(id, e)) return;
                    const r = k => sxHasKnownRating(k, e) || Boolean(Qe[e]?.[k]) || Boolean(Je[e]?.[k]) || Boolean(et[e]?.[k]) || Boolean(tt[e]?.[k]?.length);
                    const topicVisible = r(id) && (!veilOn || sxTopicPassesVeil(id, e));
                    const o = sxListImportedChildIds(id, e).filter(k => r(k) && !sxIsLimitOrUninterested(k, e) && (!veilOn || sxTopicPassesVeil(k, e)));
                    if (topicVisible) t.add(id), a = !0;
                    if (o.length) o.forEach(k => t.add(k)), a = !0;
                }), a && t.add(i);
            }), !t.size && !veilOn && sxHasNoRatedCategory(e) && h.forEach(e => t.add(catId(e.name))), t;
        }
        // F8 companion note (sharing-sync refactor): nu performs the
        // same solo-switch / collect / restore shape as the export
        // opener Jf - it snapshots the selection state at entry,
        // switches the live map to solo, collects, and restores
        // inline at the end. Checked during the F8 pass: the restore
        // here is inline and NOT wrapped in try/finally, and the
        // guard was deliberately NOT generalized from Jf to nu in
        // that pass (Jf's comment records the decision). Any future
        // hardening of this pattern should cover both sites or
        // neither, and say which.
        async function sxRenderExportMap(t, n, i = {}) {
            const a = sxListLiveSelections(), r = [ ...rn ], o = [ ...on ], s = new Map(un), l = Lt, c = Nt, d = Mt, u = It, p = Pt, g = Tt, m = $n, f = En, y = Boolean(i.profileFill), b = Math.max(.25, Math.min(1, Number(i.outputScale) || 1)), v = Math.max(320, Number(i.outputWidth) || (y ? 3600 : 1800)), w = Math.max(320, Number(i.outputHeight) || (y ? 3600 : 1240)), k = Math.round(v * b), x = Math.round(w * b);
            n && vt[n] && (Mt = n, It = n), Pt = "all", Tt = "", sxSel(t, "set"), 
            t.length < 2 && sxSel(null, "clear"), rn.clear(), r.forEach(e => rn.add(e)), on.clear(), o.forEach(e => on.add(e)),
            Lt = null, Nt = null, En = !1;
            const S = i.allowedIds instanceof Set ? new Set(i.allowedIds) : new Set(Array.isArray(i.allowedIds) ? i.allowedIds : []);
            i.allowedIds || t.forEach(e => sxRatedNodeSet(e).forEach(e => S.add(e))), S.forEach(e => {
                const t = sxNodeRegistry[e] || sxNodeById(e) || (at[n] || {})[e];
                t?.parentId && (on.add(t.parentId), un.set(t.parentId, "all"));
            }), $n = S, sxRequestMapPaint({
                animate: !1
            });
            const $ = function(e, t = !1, n = !1) {
                const i = ".direction-hit,.rating-rail,.rating-track-hit,.slider-thumb,.rating-clear,.concept-hit,.center-hit,.topic-pulse";
                let a = 1 / 0, r = 1 / 0, o = -1 / 0, s = -1 / 0;
                const l = In.getCTM();
                if (l) {
                    let t = null;
                    try {
                        t = l.inverse();
                    } catch (e) { window.SX.sxErrLog("matrix-inverse", e); }
                    t && In.querySelectorAll("path,text,circle,ellipse,rect,line,polyline,polygon,use").forEach(e => {
                        if (e.matches(i) || __sxClosestAction(e, "hiddenState") || __sxClosestAction(e, i)) return;
                        const n = getComputedStyle(e), l = Number(n.opacity);
                        if ("none" !== n.display && "hidden" !== n.visibility && 0 !== l && ("none" !== n.fill && "rgba(0, 0, 0, 0)" !== n.fill && "transparent" !== n.fill || "none" !== n.stroke && "rgba(0, 0, 0, 0)" !== n.stroke && "transparent" !== n.stroke)) try {
                            const n = e.getBBox(), i = e.getCTM();
                            if (!i || !Number.isFinite(n.x) || !Number.isFinite(n.y) || n.width < 0 || n.height < 0) return;
                            const l = t.multiply(i);
                            [ [ n.x, n.y ], [ n.x + n.width, n.y ], [ n.x, n.y + n.height ], [ n.x + n.width, n.y + n.height ] ].forEach(([e, t]) => {
                                const n = new DOMPoint(e, t).matrixTransform(l);
                                a = Math.min(a, n.x), r = Math.min(r, n.y), o = Math.max(o, n.x), s = Math.max(s, n.y);
                            });
                        } catch (e) { window.SX.sxErrLog("app", e); }
                    });
                }
                if (!Number.isFinite(a) || !Number.isFinite(r) || !Number.isFinite(o) || !Number.isFinite(s) || o <= a || s <= r) try {
                    const e = In.getBBox();
                    a = e.x, r = e.y, o = e.x + e.width, s = e.y + e.height;
                } catch (e) {
                    a = -1100, r = -758, o = 2900, s = 1998;
                }
                const c = t ? 72 : 70;
                a -= c, o += c, r -= c, s += c;
                let d = Math.max(1, o - a), u = Math.max(1, s - r);
                if (n) {
                    const t = pr.centerX, n = pr.centerY, i = Math.max(t - a, o - t), l = Math.max(n - r, s - n);
                    d = Math.max(2 * i, 2 * l * e), u = d / e, a = t - d / 2, r = n - u / 2;
                } else if (d / u < e) {
                    const t = u * e;
                    a -= (t - d) / 2, d = t;
                } else {
                    const t = d / e;
                    r -= (t - u) / 2, u = t;
                }
                return `${a.toFixed(1)} ${r.toFixed(1)} ${d.toFixed(1)} ${u.toFixed(1)}`;
            }(k / x, !0, Boolean(i.centerOnMap)), E = y ? " .topic-stem:not(.no-hanky-code-line){stroke-width:10px} .node-group.import-added .topic-stem:not(.no-hanky-code-line),.node-group.import-updated .topic-stem:not(.no-hanky-code-line){stroke-width:20px} .node-group.import-newest .topic-stem:not(.no-hanky-code-line){stroke-width:28px}" : "", A = Cn.cloneNode(!0), C = document.createElementNS("http://www.w3.org/2000/svg", "style");
            C.textContent = Array.from(e.all("style")).map(e => e.textContent).join(" ") + " #mapSvg{background:" + ("transparent" === i.background ? "transparent" : "white" === i.background ? "#ffffff" : "#151816") + "} #mapSvg .node-group .topic-pulse{display:none} .node-group.import-added .topic-stem,.node-group.import-updated .topic-stem{animation:none;opacity:1;stroke:var(--profile-color,var(--focus));stroke-width:10px;filter:drop-shadow(0 0 7px var(--profile-color,var(--focus)))} .node-group.import-added .node-label-underline,.node-group.import-updated .node-label-underline{animation:none;opacity:1;stroke:var(--profile-color,var(--focus));stroke-width:5px;filter:drop-shadow(0 0 7px var(--profile-color,var(--focus)))} .node-group.import-newest .topic-stem{animation:none;opacity:1;stroke:var(--profile-color,var(--focus));stroke-width:14px;filter:drop-shadow(0 0 8px var(--profile-color,var(--focus)))} .node-group.import-newest .node-label-underline{animation:none;opacity:1;stroke:var(--profile-color,var(--focus));stroke-width:7px;filter:drop-shadow(0 0 8px var(--profile-color,var(--focus)))} #mapSvg .node-group>.branch-icon,#mapSvg .node-group>.topic-icon{display:inline;visibility:visible;opacity:1} .favorite-halo,.limit-halo{animation:none;opacity:.3}" + E;
            try {
                var M = document.createElementNS("http://www.w3.org/2000/svg", "style"), I = getComputedStyle(document.documentElement), P = ":root{";
                [ "--panel", "--ink", "--focus", "--profile-color", "--muted", "--paper" ].forEach(function(e) {
                    var t = I.getPropertyValue(e).trim();
                    t && (P += e + ":" + t + ";");
                }), P += "}", M.textContent = P, A.insertBefore(M, A.firstChild);
            } catch (e) { window.SX.sxErrLog("svg-style-inject", e); }
            A.insertBefore(C, A.firstChild), A.setAttribute("xmlns", "http://www.w3.org/2000/svg"), 
            A.setAttribute("viewBox", $), A.setAttribute("preserveAspectRatio", "xMidYMid meet"), 
            A.setAttribute("width", String(k)), A.setAttribute("height", String(x)), A.style.background = "transparent" === i.background ? "transparent" : "white" === i.background ? "#ffffff" : "#151816";
            const L = A.querySelector("#viewport");
            L && L.removeAttribute("transform");
            const [T, F, N, _] = $.split(/\s+/).map(Number), D = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            D.setAttribute("x", String(T)), D.setAttribute("y", String(F)), D.setAttribute("width", String(N)), 
            D.setAttribute("height", String(_)), "transparent" !== i.background && (D.setAttribute("fill", "white" === i.background ? "#ffffff" : "#151816"), 
            A.insertBefore(D, L || A.firstChild)), i.displayName && function(e, t) {
                e.querySelectorAll(".center-name-arc-text textPath").forEach(e => {
                    e.textContent = sxFirstWordText(t);
                });
            }(A, i.displayName), i.nativeTooltips && function(t, n, i = {}) {
                if (!t || !n || !vt[n]) return;
                const a = (e, t) => {
                    if (!e || !t) return;
                    Array.from(e.children || []).filter(e => "title" === e.localName).forEach(e => e.remove());
                    const n = document.createElementNS("http://www.w3.org/2000/svg", "title");
                    n.textContent = String(t).trim(), e.insertBefore(n, e.firstChild);
                }, r = e => sxNodeRegistry[e] || sxNodeById(e) || (at[n] || {})[e] || sxCollectAllImports().find(t => t.id === e), o = (e, t) => String(t?.querySelector(".category-label,.map-label")?.textContent || r(e)?.label || e || "Topic").trim();
                t.querySelectorAll(".node-group[data-layout-key]").forEach(e => {
                    const t = e.getAttribute("data-layout-key"), i = o(t, e), s = r(t);
                    if (!t || !i) return;
                    const l = sxFillAncestorFlanks(t, n), c = [ i, `Give: ${l.giveKnown ? Math.round(l.give) : "unrated"} · Receive: ${l.receiveKnown ? Math.round(l.receive) : "unrated"}` ];
                    s && c.push(sxPlacardAboutText(s));
                    const d = [], u = sxAnnotationState(t, n), _fm = sxMarkLabel(u);
                    _fm && d.push(_fm.label),
                    Boolean(Je[n]?.[t]) && d.push(sxMarkLabel("fantasyonly").label), Boolean(et[n]?.[t]) && d.push(sxMarkLabel("alreadytried").label), 
                    Boolean(tt[n]?.[t]?.length) && d.push("Has note"), d.length && c.push(d.join(" · ")), 
                    a(e, c.join("\n"));
                }), t.querySelectorAll(".direction-control[data-id][data-direction]").forEach(e => {
                    const t = e.getAttribute("data-id"), i = e.getAttribute("data-direction");
                    if (!t || !i || "group" === i) return;
                    const s = sxRatingRecord(t, n), l = Boolean(s[i + "Known"]), c = l ? Math.round(s[i]) : "unrated", d = r(t), u = o(t, e), p = sxRoleLabelText(t, i), h = sxGiveReceiveNounText(t, i), g = l && s[i + "Derived"] ? ` · rolled up from ${s[i + "RatedChildren"]} of ${s.childCount} child topics` : "";
                    a(e, `${d?.label || u} · ${p}${h ? ` ${h}` : ""}: ${c}${g}`);
                });
                const s = t.querySelector(".center-hit"), l = s && s.parentElement;
                if (l) {
                    const e = sxGlanceBucketsFor(n), r = sxTallyComparedRatings([ n ]), o = sxRingValuesForProfile(sxProfileById(n)), s = String(t.querySelector(".center-name-arc-text textPath,.center-label")?.textContent || i.displayName || "Profile").trim(), c = (e.green.length, 
                    e.yellow.length, e.red.length, [ s, `${r.percent}% filled · ${r.rated} of over 400 topics rated`, `Want to do: ${e.percentages.green}% (${e.green.length} ${1 === e.green.length ? "topic" : "topics"}) · Curious about: ${e.percentages.yellow}% (${e.yellow.length}) · No: ${e.percentages.red}% (${e.red.length})`, `Charted: ${sxPctText(o?.outer)}` ]);
                    if (i.includeProfileInfo) {
                        const e = String(nt[n] || "").trim(), t = String(it[n] || "").trim();
                        e && c.push(`About Me: ${e}`), t && c.push(`Terms: ${t}`);
                    }
                    a(l, c.join("\n"));
                }
                t.querySelectorAll(".center-glance-ring").forEach((t, n) => {
                    const i = t.querySelector("[data-center-glance-index]"), r = pc[Number(i?.getAttribute("data-center-glance-index") ?? n)];
                    if (!r) return;
                    const o = e.byId(r.sourceId)?._glanceTooltip, s = [ `${r.label}: ${r.percent}% · ${r.count} ${1 === r.count ? "topic" : "topics"}` ], l = Array.isArray(o?.rows) ? o.rows : [], c = l.length ? l.map(e => {
                        const t = [];
                        return e.giveKnown && t.push(`give ${Math.round(e.give)}`), e.receiveKnown && t.push(`receive ${Math.round(e.receive)}`), 
                        `${e.label}${t.length ? ` — ${t.join(", ")}` : ""}`;
                    }) : Array.isArray(o?.labels) ? o.labels : [];
                    c.length ? s.push(c.join("\n")) : o?.text && s.push(o.text), a(t, s.join("\n"));
                });
            }(A, n, i);
            const R = (new XMLSerializer).serializeToString(A);
            Mt = d, It = u, Pt = p, Tt = g, $n = m, En = f, sxSel(a, "set"), 
            rn.clear(), r.forEach(e => rn.add(e)), on.clear(), o.forEach(e => on.add(e)), un.clear(), 
            s.forEach((e, t) => un.set(t, e)), Lt = l, Nt = c, sxRequestMapPaint({
                animate: !1
            });
            const O = new Blob([ R ], {
                type: "image/svg+xml;charset=utf-8"
            }), B = URL.createObjectURL(O), j = new Image;
            return await new Promise((e, t) => {
                j.onload = e, j.onerror = t, j.src = B;
            }), URL.revokeObjectURL(B), j.sexcapadesNodeIds = Array.from(S).sort(), j.sexcapadesSvgMarkup = R, 
            window.lastExportSvgMarkup = R, j;
        }
        function sxChecksumCrc32(e) {
            sxChecksumCrc32.table || (sxChecksumCrc32.table = Array.from({
                length: 256
            }, (e, t) => {
                let n = t;
                for (let e = 0; e < 8; e++) n = 1 & n ? 3988292384 ^ n >>> 1 : n >>> 1;
                return n >>> 0;
            }));
            let t = 4294967295;
            for (const n of e) t = sxChecksumCrc32.table[255 & (t ^ n)] ^ t >>> 8;
            return (4294967295 ^ t) >>> 0;
        }
        function sxPngChunkBytes(e, t) {
            const n = (new TextEncoder).encode(e), i = new Uint8Array(t.length + 12), a = new DataView(i.buffer);
            return a.setUint32(0, t.length), i.set(n, 4), i.set(t, 8), a.setUint32(t.length + 8, sxChecksumCrc32(i.slice(4, t.length + 8))), 
            i;
        }
        // ===== Picture restore guard + save-to-re-read round-trip (Rank 5, 2026-10-30) =====
        // A picture export is a PNG carrying the profile payload in a
        // zTXt chunk (keyword "Sexcapades", zlib-stored deflate) plus,
        // when contact info is included, a vCard iTXt chunk. The format
        // already carries integrity checks - a CRC32 over every PNG
        // chunk (written by au() via iu()) and an Adler-32 over the
        // zlib stream (checked in Lx's fallback) - and the restore side
        // ignored both, while the save side checked only presence of
        // the chunk on the full-map path and nothing at all on the
        // compact size-reduction loop (which re-embeds through ru() on
        // every iteration). No new format is invented here: the checks
        // below read only what the format already carries, and a sound
        // picture passes them unchanged.
        // sxPngChunkCrc: CRC32 check for one chunk, using iu().
        function sxPngChunkCrc(bytes, off, len) {
            const typeAndData = new Uint8Array(4 + len);
            typeAndData.set(bytes.slice(off + 4, off + 8), 0);
            typeAndData.set(bytes.slice(off + 8, off + 8 + len), 4);
            const stored = new DataView(bytes.buffer, bytes.byteOffset + off + 8 + len, 4).getUint32(0);
            return sxChecksumCrc32(typeAndData) === stored;
        }
        // sxVerifyPngRoundTrip: save-side re-read. Walks the finished
        // PNG, verifies every chunk CRC, requires IEND, decompresses
        // the embedded payload and compares it byte-for-byte with the
        // text that was written (and the vCard text, when one was
        // written). Any failure throws, so a picture whose embedded
        // data does not read back exactly is never offered as a
        // successful export. ru() calls this on every picture it
        // builds, which covers the full-map path, the compact loop,
        // and the card/sheet pictures alike.
        async function sxVerifyPngRoundTrip(blob, expectedText, expectedVcard) {
            const sxSaveMsg = "The finished PNG did not read back the embedded profile data exactly, so it was not offered for download.";
            const bytes = new Uint8Array(await blob.arrayBuffer());
            if (![ 137, 80, 78, 71, 13, 10, 26, 10 ].every((b, k) => bytes[k] === b)) throw new Error(sxSaveMsg);
            let off = 8, sawIend = false, payloadText = null, vcardText = "";
            for (; off + 12 <= bytes.length; ) {
                const len = new DataView(bytes.buffer, bytes.byteOffset + off, 4).getUint32(0), end = off + 12 + len;
                if (end > bytes.length) throw new Error(sxSaveMsg);
                const type = String.fromCharCode(...bytes.slice(off + 4, off + 8));
                if (!sxPngChunkCrc(bytes, off, len)) throw new Error(sxSaveMsg);
                const data = bytes.slice(off + 8, off + 8 + len);
                if ("zTXt" === type) {
                    const nul = data.indexOf(0), keyword = nul > 0 ? (new TextDecoder("latin1")).decode(data.slice(0, nul)) : "";
                    if ("Sexcapades" === keyword || "vCard" === keyword) {
                        if (0 !== data[nul + 1]) throw new Error(sxSaveMsg);
                        let decoded;
                        try { decoded = (new TextDecoder).decode(await sxInflatePngProfile(data.slice(nul + 2))); } catch (err) { throw new Error(sxSaveMsg); }
                        if ("Sexcapades" === keyword) {
                            if (null !== payloadText) throw new Error(sxSaveMsg);
                            payloadText = decoded;
                        } else vcardText = decoded;
                    }
                } else if ("iTXt" === type) {
                    const nul = data.indexOf(0), keyword = nul > 0 ? (new TextDecoder("latin1")).decode(data.slice(0, nul)) : "";
                    if ("vCard" === keyword) {
                        const compressed = 1 === data[nul + 1], langEnd = data.indexOf(0, nul + 3), transEnd = langEnd >= 0 ? data.indexOf(0, langEnd + 1) : -1;
                        if (langEnd < 0 || transEnd < 0 || 0 !== data[nul + 2]) throw new Error(sxSaveMsg);
                        const raw = data.slice(transEnd + 1);
                        try { vcardText = (new TextDecoder).decode(compressed ? await sxInflatePngProfile(raw) : raw); } catch (err) { throw new Error(sxSaveMsg); }
                    }
                }
                if ("IEND" === type) { sawIend = true; break; }
                off = end;
            }
            if (!sawIend || null === payloadText || payloadText !== expectedText) throw new Error(sxSaveMsg);
            if (expectedVcard && vcardText !== expectedVcard) throw new Error(sxSaveMsg);
        }
        async function sxEmbedProfilePng(e, t, n = "", i = null) {
            i && await i(76, "Encoding PNG", "Compressing the high-resolution hypermap into a PNG…");
            const a = await new Promise(t => e.toBlob(t, "image/png"));
            if (!a) throw new Error("PNG creation failed");
            if ("image/png" !== a.type) throw new Error("PNG encoder returned the wrong file type.");
            i && await i(88, "Embedding profile data", "Adding the re-importable profile data to the PNG…");
            const r = new Uint8Array(await a.arrayBuffer());
            if ([ 255, 216, 255 ].every((e, t) => r[t] === e)) throw new Error("PNG encoder returned JPEG bytes.");
            if (![ 137, 80, 78, 71, 13, 10, 26, 10 ].every((e, t) => r[t] === e)) throw new Error("PNG creation failed");
            let o = 8;
            for (;o + 12 <= r.length; ) {
                const e = new DataView(r.buffer, r.byteOffset + o, 4).getUint32(0);
                if ("IDAT" === String.fromCharCode(...r.slice(o + 4, o + 8))) break;
                if (o + 12 + e > r.length) throw new Error("PNG creation failed");
                o += 12 + e;
            }
            const sxWrittenText = JSON.stringify(await sxEncryptProfilePayload(t)), s = (new TextEncoder).encode("Sexcapades"), l = function(e) {
                const t = Math.max(1, Math.ceil(e.length / 65535)), n = new Uint8Array(2 + 5 * t + e.length + 4);
                let i = 0, a = 0, r = 1, o = 0;
                n[a++] = 120, n[a++] = 1;
                for (let s = 0; s < t; s++) {
                    const l = Math.min(65535, e.length - i), c = s === t - 1;
                    n[a++] = c ? 1 : 0, n[a++] = 255 & l, n[a++] = l >>> 8;
                    const d = 65535 & ~l;
                    n[a++] = 255 & d, n[a++] = d >>> 8, n.set(e.subarray(i, i + l), a);
                    for (let t = 0; t < l; t++) r = (r + e[i + t]) % 65521, o = (o + r) % 65521;
                    i += l, a += l;
                }
                const s = (o << 16 | r) >>> 0;
                return n[a++] = s >>> 24, n[a++] = s >>> 16 & 255, n[a++] = s >>> 8 & 255, n[a] = 255 & s, 
                n;
            }((new TextEncoder).encode(sxWrittenText)), c = new Uint8Array(s.length + 2 + l.length);
            c.set(s), c[s.length] = 0, c[s.length + 1] = 0, c.set(l, s.length + 2);
            const d = [ sxPngChunkBytes("zTXt", c) ];
            n && d.push(function(e, t) {
                const n = (new TextEncoder).encode("vCard"), i = (new TextEncoder).encode(t), a = new Uint8Array(n.length + 5 + i.length);
                return a.set(n), a.set([ 0, 0, 0, 0, 0 ], n.length), a.set(i, n.length + 5), sxPngChunkBytes("iTXt", a);
            }(0, n));
            const u = new Blob([ r.slice(0, o), ...d, r.slice(o) ], {
                type: "image/png"
            });
            // Rank 5 round-trip: re-read the finished picture and
            // compare its embedded data with what was written, before
            // any caller can offer it as a successful export. A
            // mismatch throws here, through the callers' existing
            // export-failure reporting, instead of looking saved.
            await sxVerifyPngRoundTrip(u, sxWrittenText, n);
            return i && await i(96, "Finalizing export", "Checking the finished file and preparing its preview…"), 
            u;
        }
        async function sxSaveExportPng(e, t, n = {}) {
            if (!(e instanceof Blob) || "image/png" !== e.type) throw new Error("Export creation did not produce a PNG.");
            if (void 0 !== window.lastExportSvgMarkup && window.lastExportSvgMarkup && !n.svgMarkup) {
                var i = window.lastExportSvgMarkup;
                try {
                    if (n.profileId && vt[n.profileId]) {
                        var a = n.allowedIds instanceof Set ? n.allowedIds : new Set(n.allowedIds || []), r = sxSerializeExportPayload(n.profileId, a, Boolean(n.includeProfileInfo), "", Boolean(n.blind)), o = JSON.stringify(await sxEncryptProfilePayload(r, { viewUntil: n.viewUntil })), s = btoa(unescape(encodeURIComponent(o)));
                        i = i.replace(/<svg([^>]*)>/, "<svg$1>\x3c!--sexcapades-profile:" + s + "--\x3e");
                    }
                } catch (e) { window.SX.sxErrLog("svg-embed", e); }
                n.svgMarkup = i, n.svgFilename = String(t || "Sexcapades-export").replace(/\.png$/i, "") + ".svg", 
                n.pdfFilename = String(t || "Sexcapades-export").replace(/\.png$/i, "") + ".pdf", 
                window.lastExportSvgMarkup = null;
            }
            sxPresentExportBlob(e, /\.png$/i.test(String(t || "")) ? String(t) : String(t || "Sexcapades-export").replace(/\.[^.]+$/, "") + ".png", n);
        }
        // The scenePromptText textarea is the single source of truth
        // for the current Scribe prompt (refactor F9): the user can
        // edit it after generation, so every read goes through this
        // getter; scribePromptCache is only the fallback. The build
        // and the dialog prep keep the two in sync at write points.
        window.SX.sxPrivateIndabaInput = function() {
            if (!scribePrivateScope || !sxScribeIsDiscussion() || scribeCastIds.length !== 1 || scribeCastIds[0] !== scribePrivateScope.profileId) return null;
            return {profileName:sxCastNameText(scribePrivateScope.profileId),
                notes:sxPrivateEncounterNotes(scribePrivateScope.profileId, scribePrivateScope.topicIds)};
        };
        function currentScribePrompt() {
            return String(e.byId("scenePromptText")?.value || scribePromptCache || "");
        }
        // Mode-aware background brief (Jason, 2026-12-20): appended at
        // copy/download time as its own headed section; the prompt
        // textarea and session framing chips stay untouched.
        function responsaScribeCastIds() {
            return (scribeCastIds.length ? scribeCastIds : [scribeLeadId])
                .filter(function (id) { return vt[id]; });
        }
        function renderResponsaScribeChip(castIds) {
            var chip = document.querySelector('[data-responsa-mode-chip="scribe"]');
            if (chip && window.SX &&
                typeof window.SX.SX_RESPONSA_RENDER_MODE_CHIP === "function")
                window.SX.SX_RESPONSA_RENDER_MODE_CHIP(chip, "scribe",
                    { group: castIds.length >= 2 });
        }
        function responsaScribePrompt() {
            var text = currentScribePrompt();
            if (!text || !window.SX) return text;
            // Responsa group leak fix (YoBiche 2026-12-20 verdicts
            // section 3): cast >= 2 is a group surface, so the brief
            // entry carries group:true and the core withholds
            // Confidant/Companion briefs there. Solo Scribe keeps
            // its private brief.
            var castIds = responsaScribeCastIds();
            renderResponsaScribeChip(castIds);
            if (typeof window.SX.SX_RESPONSA_APPEND_BRIEF === "function")
                text = window.SX.SX_RESPONSA_APPEND_BRIEF(text, "scribe",
                    { group: castIds.length >= 2 });
            // Roster brief: cast profiles are local here, so shared
            // ground / facilitation tensions can be derived without
            // anything leaving the device. Veiled topics excluded.
            if (castIds.length >= 2 &&
                typeof window.SX.SX_RESPONSA_APPEND_ROSTER_BRIEF === "function") {
                text = window.SX.SX_RESPONSA_APPEND_ROSTER_BRIEF(text,
                    castIds.map(function (id) {
                        return { name: wt[id] || id, ratings: vt[id] };
                    }), "scribe", { veilCheck: function (idx, topicId) {
                        var pid = castIds[idx];
                        return !(typeof sxIsVeilEnabled === "function" &&
                            sxIsVeilEnabled(pid)) ||
                            (typeof sxTopicPassesVeil === "function" &&
                                sxTopicPassesVeil(topicId, pid));
                    } });
            }
            return text;
        }
        (function () {
            // Chip follows the cast: private modes disabled when
            // cast >= 2 (refreshed on Scribe open and at copy time).
            window.__sxResponsaRefreshScribeChip = function () {
                try {
                    renderResponsaScribeChip(responsaScribeCastIds());
                } catch (_) {
                    // Cast not readable yet (lazy module order):
                    // fail closed, private modes disabled until a
                    // solo cast is actually known.
                    renderResponsaScribeChip([null, null]);
                }
            };
            window.__sxResponsaRefreshScribeChip();
        })();
        // Filename slug shared by the Scribe and Setter
        // downloads (refactor F3).
        function sxFilenameSlug(text, fallback) {
            return String(text || fallback).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60) || fallback;
        }
        // Copy helper shared by the Scribe, NovelAI, opener, and
        // Setter copy sites (refactor F3): copies through the
        // existing clipboard helper ku(), then reports on the status
        // element and returns whether the copy succeeded. With no
        // opts.ta it uses a scratch textarea appended to hostEl (or
        // the body), as the Setter handlers did; with opts.ta
        // it copies through the caller's own textarea, as the
        // Scribe, NovelAI, and opener handlers did. An empty text
        // reports failure without touching the clipboard unless
        // opts.throughOnEmpty is set - the NovelAI and opener
        // handlers copy even an empty field - matching the handlers
        // this replaces in each case.
        async function sxCopyText(text, statusEl, okText, failText, hostEl, opts) {
            if (!text && !(opts && opts.throughOnEmpty)) return void (statusEl && (statusEl.textContent = failText)), !1;
            const ownTa = !(opts && opts.ta), ta = ownTa ? document.createElement("textarea") : opts.ta;
            ownTa && (ta.value = text, ta.setAttribute("readonly", ""), ta.style.position = "fixed", ta.style.opacity = "0", (hostEl || document.body).appendChild(ta));
            const ok = await sxCopyClipboardText(text, ta);
            return ownTa && ta.remove(), statusEl && (statusEl.textContent = ok ? okText : failText), ok;
        }
        e.byId("generateScribePrompt") && e.byId("generateScribePrompt").addEventListener("click", async function(ev) {
            // Pack gate (2026-12-11): this handler composes
            // synchronously against Scribe-pack functions (match
            // data, mode resolution, prompt build). Before the pack
            // lands those are load-and-reinvoke stubs returning
            // Promises; the handler fed a Promise in as match data
            // and the reinvoked builders threw async TypeErrors —
            // the click did nothing visible, the prompt stayed
            // empty, and Generate then said to generate a prompt
            // first. Await the pack (the Setter Option B
            // gate) and name the wait in the availability line.
            if (window.SX.sxPackLoaded && !window.SX.sxPackLoaded("scribe") && window.SX.sxLoadScribe) {
                if (e.byId("sceneAvailability")) e.byId("sceneAvailability").textContent = "Loading Scribe…";
                try {
                    await window.SX.sxLoadScribe();
                } catch (_) {
                    if (e.byId("sceneAvailability")) e.byId("sceneAvailability").textContent = "Scribe could not be loaded — check your connection, then click Prompt again.";
                    return;
                }
            }
            // Fail loud (2026-12-12): a compose throw — e.g. a fresh
            // scribe pack running against a cached older bootstrap
            // that lacks a helper the pack references — used to
            // escape this async handler as an unhandled rejection:
            // the click showed nothing at all, and Generate then
            // said to generate a prompt first. Catch it and name
            // the reload path in the availability line.
            try {
            // Zero profiles (owner ruling 2026-12-09): Generate
            // builds a talk about the map itself, from the dialog's
            // own controls — no picker, no extra interface. The
            // zero-profile branch below captures the brief and
            // length, then runs the dialog's own builder.
            const t = function() {
                const t = (scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(e => vt[e]);
                return {
                    participantIds: t,
                    topicData: t.map(e => ({
                        id: e,
                        ratings: vt[e],
                        markers: Qe[e],
                        fantasyOnly: Je[e],
                        alreadyTried: et[e]
                    })),
                    details: String(e.byId("scribeDetails")?.value || "").trim(),
                    guideBrief: String(e.byId("scribeGuideBrief")?.value || "").trim(),
                    guideBriefOrigin: String(e.byId("scribeGuideBrief")?.dataset.origin || "").trim(),
                    explicitness: Math.min(5, Math.max(1, Number(e.byId("scribeExplicitness")?.value) || 4)),
                    pageCount: String(e.byId("scribePageCount")?.value || "").trim()
                };
            }();
            if (!t.participantIds.length) {
                // Zero profiles (owner ruling 2026-12-09): Scribe
                // talks about the map itself, from the archetypes'
                // recorded positions, driven by the standard Scribe
                // controls (operation, brief, scope, length,
                // presentation). No picker, no extra interface. The
                // brief and length are captured first so the builder
                // can use them, then the dialog's own builder runs.
                scribeRequestText = t.details, scribeGuideBriefText = t.guideBrief, scribeGuideBriefOrigin = t.guideBriefOrigin;
                const lenUnit = e.byId("scribeLengthUnit"), lenDetail = e.byId("scribeDetailLevel"), lenCount = e.byId("scribePageCount");
                if (lenUnit) scribeLengthUnit = [ "words", "paragraphs", "pages", "minutes", "chapters" ].includes(String(lenUnit.value || "")) ? lenUnit.value : "paragraphs";
                if (lenDetail) scribeDetailLevel = [ "concise", "balanced", "detailed" ].includes(String(lenDetail.value || "")) ? lenDetail.value : "balanced";
                if (lenCount) { const n = String(lenCount.value || "").trim(); scribeLengthValue = n || "30"; scribeLengthDisplay = n || "~30"; }
                const runMapTalk = async function () {
                    const b = window.SX && window.SX.sxBuildMapDiscussionFromDialog;
                    if (typeof b === "function") await b();
                    else if (e.byId("sceneAvailability")) e.byId("sceneAvailability").textContent = "Scribe could not load. Close and reopen Scribe to try again.";
                };
                if (window.SX && typeof window.SX.sxBuildMapDiscussionFromDialog === "function") await runMapTalk();
                else if (window.SX && window.SX.sxLoadScribe) await window.SX.sxLoadScribe().then(runMapTalk).catch(function () { if (e.byId("sceneAvailability")) e.byId("sceneAvailability").textContent = "Scribe could not load. Close and reopen Scribe to try again."; });
                else await runMapTalk();
                if (ev && ev.isTrusted && currentScribePrompt() && window.SX.sxAutoCopyPrompt) {
                    await window.SX.sxAutoCopyPrompt(responsaScribePrompt(), { label: "Prompt", statusEl: e.byId("sceneDownloadStatus"), disclosure: e.byId("scribeManualPath"), textarea: e.byId("scenePromptText"), copyBtn: e.byId("copyScenePrompt") });
                }
                return;
            }
            const sxPromptBuilt = t.participantIds.length && t.topicData.length ? (scribeRequestText = t.details, scribeGuideBriefText = t.guideBrief, scribeGuideBriefOrigin = t.guideBriefOrigin, function(t, n) {
                const i = e.byId("scribePageCount"), u = e.byId("scribeLengthUnit"), d = e.byId("scribeDetailLevel"), a = function() {
                    const t = e.byId("scribePageCount"), n = String(t?.value || "").trim().replace(/[–—]/g, "-");
                    if (!n) return t && t.setCustomValidity(""), "5";
                    const i = n.match(/^(\d{1,5}(?:\.\d)?)(?:\s*-\s*(\d{1,5}(?:\.\d)?))?$/);
                    if (!i) return t && (t.setCustomValidity("Use a number such as 5 or a range such as 5–7."), 
                    t.reportValidity()), null;
                    const o = {
                        words: [ 10, 2e4 ],
                        paragraphs: [ 1, 100 ],
                        pages: [ 1, 50 ],
                        minutes: [ 1, 600 ],
                        chapters: [ 1, 50 ]
                    }[String(u?.value || "pages")] || [ 1, 100 ], s = o[0], l = o[1];
                    let a = Math.max(s, Math.min(l, Number(i[1]))), r = i[2] ? Math.max(s, Math.min(l, Number(i[2]))) : null;
                    return null !== r && r < a && ([a, r] = [ r, a ]), t && t.setCustomValidity(""), 
                    null === r ? String(a) : `${a}–${r}`;
                }();
                if (!a) return false;
                scribeLengthUnit = [ "words", "paragraphs", "pages", "minutes", "chapters" ].includes(String(u?.value || "")) ? u.value : "paragraphs", scribeDetailLevel = [ "concise", "balanced", "detailed" ].includes(String(d?.value || "")) ? d.value : "balanced",
                scribeLengthValue = a, scribeLengthDisplay = String(i?.value || "").trim() ? a.replace(/–/g, "-") : "~30";
                const r = `Projected: ${scribeLengthDisplay} ${scribeLengthUnit}`;
                e.byId("scenePageProjection").textContent = r, e.byId("novelAiPageProjection").textContent = r, 
                ({ target: scribeTarget, mode: scribeMode } = sxResolveScribeMode(n, t));
                // On a vanilla skin the Explicitness slider is the Depth
                // slider: its value (1-5) is the discussion's rigor
                // (the composer turns it into dissertation-defense
                // material at 5), and the AI target is always the
                // general AI - the story tones (strictai, suggestive,
                // explicit) are Sexcapades-only and never apply to a
                // discussion.
                if (sxScribeIsDiscussion()) scribeRigor = Math.min(5, Math.max(1, Number(e.byId("scribeExplicitness")?.value) || 4));
                sxSyncScribeOperationField();
                // Handoff coherence: a piped-in operation binds Scribe
                // to it — but only when it is one of the four operation
                // radios. A single-profile encounter carries operation
                // "single", which has no radio and no operation choice
                // to cohere with, so it never blocks Generate.
                if (scribeEncounterHandoff && !scribeEncounterHandoff.legacy && [ "cross", "straight", "minus", "full_arc" ].includes(scribeEncounterHandoff.operation) && scribeEncounterHandoff.operation !== scribeOperation) {
                    alert("The imported encounter was planned for a different operation. Return to Setter or open direct Scribe to change it."); return false;
                }
                const sxSharedIds = (scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(e => vt[e]), sxSharedData = sxSharedIds.length ? sxScribeMatchData(sxSharedIds, 1 === sxSharedIds.length) : null;
                const o = "porn" === scribeMode, s = e.byId("scribeTitle"), l = e.byId("scribeModeSummary");
                if (s) s.textContent = o ? (sxScribeIsDiscussion() ? "Scribe — Discussion" : "Scribe — Story") : "Scribe — Scene Guide";
                if (l) l.textContent = o ? (sxScribeIsDiscussion() && window.SX.SX_SCRIBE && window.SX.SX_SCRIBE.panel && window.SX.SX_SCRIBE.panel.summary ? window.SX.SX_SCRIBE.panel.summary : "Fictional storytelling for enjoyment and fantasy — not a real-world plan.") : "Practical coordination guidance for real-world use — not fiction; confirm every activity together.";
                sxNovelAiFields = null;
                sxPrepScribeDialog(sxSharedData, !0);
                sxBuildScribePrompt(sxSharedData);
                if ("novelai" === scribeTarget && currentScribePrompt() && sxNovelAiFields) {
                    Object.entries({
                        genre: "novelAiGenre",
                        title: "novelAiTitleField",
                        characterName: "novelAiCharacterName",
                        personality: "novelAiPersonality",
                        world: "novelAiWorld",
                        prompt: "novelAiPrompt"
                    }).forEach(([t, n]) => {
                        e.byId(n).value = sxNovelAiFields[t] || "";
                    });
                    e.all("[data-copy-novelai]").forEach(e => e.textContent = "Copy");
                    e.byId("novelAiCopyStatus").textContent = "";
                    sxCloseModalDialog(Bc);
                    sxOpenModalDialog(jc), requestAnimationFrame(() => jc.querySelector("[data-copy-novelai]")?.focus()); return "novelai";
                }
                const castNamesText = sxCollisionAwareCastText((scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(e => vt[e]));
                if (e.byId("scribeProfiles")) e.byId("scribeProfiles").textContent = castNamesText;
                if (e.byId("scribeChoiceProfiles")) e.byId("scribeChoiceProfiles").textContent = castNamesText;
                const genBtn = e.byId("generateScribePrompt");
                if (genBtn) genBtn.textContent = "Prompt";
                const briefEl = e.byId("sceneBrief");
                if (briefEl && !briefEl.hidden) {
                    try { briefEl.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) { window.SX.sxErrLog("05-compatibility:583", _); }
                }
                return true;
            }("porn", sxScribeIsDiscussion() || !(typeof sxScribeExplicitCeiling === "function" && sxScribeExplicitCeiling()) ? "grok" : ({ 1: "strictai", 2: "suggestive", 3: "explicit", 4: "uninhibited", 5: "extreme" })[t.explicitness] || "grok")) : false;
            if (ev && ev.isTrusted && sxPromptBuilt && window.SX.sxAutoCopyPrompt) {
                if ("novelai" === sxPromptBuilt) {
                    const np = e.byId("novelAiPrompt");
                    if (np && np.value) await window.SX.sxAutoCopyPrompt(np.value, { label: "NovelAI prompt", statusEl: e.byId("novelAiCopyStatus"), textarea: np });
                } else if (currentScribePrompt()) {
                    await window.SX.sxAutoCopyPrompt(responsaScribePrompt(), { label: "Prompt", statusEl: e.byId("sceneDownloadStatus"), disclosure: e.byId("scribeManualPath"), textarea: e.byId("scenePromptText"), copyBtn: e.byId("copyScenePrompt") });
                }
            }
            } catch (err) {
                try { window.SX.sxErrLog("scribe-prompt-click", err); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05-compatibility.js:1083", _); }
                if (e.byId("sceneAvailability")) e.byId("sceneAvailability").textContent = "The prompt could not be generated — this page may be running mixed app files after an update. Reload the page, then click Prompt again.";
            }
        }), e.byId("scribeExplicitness") && e.byId("scribeExplicitness").addEventListener("input", t => { const n = Math.min(5, Math.max(1, Number(t.currentTarget.value) || 4)), i = e.byId("scribeExplicitnessLabel"), lv = window.SX.SX_SCRIBE && window.SX.SX_SCRIBE.explicitness && window.SX.SX_SCRIBE.explicitness.levels ? window.SX.SX_SCRIBE.explicitness.levels : [ "Tame", "Suggestive", "Explicit", "Uninhibited", "Extreme" ]; i && (i.textContent = `${n} · ${lv[n - 1] || ""}`); }), e.byId("scribePageCount") && e.byId("scribePageCount").addEventListener("input", e => e.currentTarget.setCustomValidity("")),
        document.querySelectorAll('input[name="setterOperation"], input[name="setterMode"]').forEach(r => {
            r.addEventListener("change", () => {
                if (!r.checked) return;
                sxSyncScribeOperationField();
                const scope = e.byId("scribeEncounterScope");
                if (scope && !scope.hidden && !scope.open) scope.querySelectorAll("label,p,.scribe-scope-group").forEach(x => x.remove());
                const briefEl = e.byId("sceneBrief");
                if (briefEl && !briefEl.hidden) {
                    const sxSharedIds = (scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(x => vt[x]);
                    if (sxSharedIds.length) { sxPrepScribeDialog(null, true); sxBuildScribePrompt(); }
                }
            });
        }),
        (function sxWireScribePresentation() {
            function syncPresentation(rebuildIfVisible) {
                let isDramatized = !1;
                try { isDramatized = "1" === SexcapadesRuntime.Storage.local.get("sx_scribe_labelled_output"); } catch (_) { isDramatized = !1; }
                const rNarr = e.byId("scribePresNarrated"), rDram = e.byId("scribePresDramatized"), cb = e.byId("scribeLabelledOutput");
                if (rNarr) rNarr.checked = !isDramatized;
                if (rDram) rDram.checked = isDramatized;
                if (cb) cb.checked = isDramatized;
                const lengthLegend = e.byId("scribeLengthLegend");
                if (lengthLegend) lengthLegend.textContent = isDramatized ? "Estimated end length" : "Length";
                if (rebuildIfVisible) {
                    const briefEl = e.byId("sceneBrief");
                    if (briefEl && !briefEl.hidden) {
                        const sxSharedIds = (scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(x => vt[x]);
                        if (sxSharedIds.length) {
                            sxPrepScribeDialog(null, true);
                            sxBuildScribePrompt();
                            const status = e.byId("sceneDownloadStatus");
                            if (status) status.textContent = "Presentation updated (" + (isDramatized ? "Dramatized" : "Narrated") + ").";
                        }
                    }
                }
            }
            window.SX.sxSyncScribePresentation = syncPresentation;
            document.querySelectorAll('input[name="scribePresentation"]').forEach(r => {
                r.addEventListener("change", () => {
                    if (!r.checked) return;
                    const isDramatized = "dramatized" === r.value;
                    try { SexcapadesRuntime.Storage.local.set("sx_scribe_labelled_output", isDramatized ? "1" : "0"); } catch (_) { window.SX.sxErrLog("05-compatibility:presentation-save", _); }
                    syncPresentation(!0);
                });
            });
            syncPresentation(!1);
        })(),
        sxWirePhaseToggles("scribe"), sxWirePhaseToggles("setter"),
        e.byId("setterSetup") && e.byId("setterSetup").addEventListener("input", async ev => {
            /* Option B gate (2026-12-07): Setter prefs/guide storage
               live in the lazy Scribe pack; never run this handler
               against a pack load-stub. The Setter panel only opens
               behind the pack gate, so this is a safety net. */
            if (window.SX.sxPackLoaded && !window.SX.sxPackLoaded("scribe")) {
                try { await window.SX.sxLoadScribe(); } catch (_) { return; }
            }
            const ids = String(e.byId("negotiationDialog")?.dataset.participants || "").split(",").filter(Boolean);
            if (ids.length < 1) return;
            const st = sxSceneCastPrefs(ids), tg = ev.target, isNegotiationLength = "setterNegotiationLength" === tg.id || "setterNegotiationLengthUnit" === tg.id;
            if ("setterLength" === tg.id) st.length = String(tg.value || "30").trim() || "30"; else if ("setterLengthUnit" === tg.id) st.lengthUnit = String(tg.value || "minutes"); else if ("setterDetailLevel" === tg.id) st.detail = String(tg.value || "balanced"); else if ("setterNegotiationLength" === tg.id) st.negotiationLength = String(tg.value || "1").trim() || "1"; else if ("setterNegotiationLengthUnit" === tg.id) st.negotiationLengthUnit = String(tg.value || "pages"); else if ("setterOperation" === tg.name) st.operation = String(tg.value || ""); else if ("setterMode" === tg.name) st.operation = tg.value === "co_explore" ? "exploration" : (typeof sxSetterOperationDefault === "function" ? sxSetterOperationDefault() : "cross"); else return;
            sxStoreSceneGuide(ids), isNegotiationLength ? e.byId("negotiationGuideStatus") && (e.byId("negotiationGuideStatus").textContent = sxSetterIsModeration() ? "Discussion agreement length saved." : "Negotiation guide length saved.") : e.byId("negotiationCopyStatus") && (e.byId("negotiationCopyStatus").textContent = sxSetterIsModeration() ? "Scene guide settings saved." : "Scene guide settings saved.");
        }), 
        e.byId("copyScenePrompt") && e.byId("copyScenePrompt").addEventListener("click", async function() {
            const n = e.byId("scenePromptText"), i = e.byId("sceneDownloadStatus"), a = e.byId("copyScenePrompt"), r = responsaScribePrompt();
            if (!r) return void (i.textContent = "Generate a prompt first.");
            const o = await sxCopyText(r, i, "Prompt copied.", "Could not copy automatically. Select the text and copy it manually.", null, {
                ta: n
            });
            a.textContent = o ? "Copied" : "Retry", o && t.setTimeout(() => {
                a.textContent = "Copy prompt";
            }, 1600);
        }), e.byId("downloadScenePrompt") && e.byId("downloadScenePrompt").addEventListener("click", function() {
            const n = e.byId("scenePromptText"), i = e.byId("sceneDownloadStatus"), a = responsaScribePrompt();
            if (!a) return void (i.textContent = "Generate a prompt first.");
            const r = sxFilenameSlug((scribeCastIds.length ? scribeCastIds : [ scribeLeadId ]).filter(e => vt[e]).map(e => wt[e]).join("-"), "profile"), o = sxScribeIsDiscussion() ? "discussion-prompt" : "porn" === scribeMode ? "story-prompt" : "story-guide-prompt", skinPrefix = window.SX.SX_ACTIVE_SKIN ? window.SX.SX_ACTIVE_SKIN.charAt(0).toUpperCase() + window.SX.SX_ACTIVE_SKIN.slice(1) : "Sexcapades", s = new Blob([ a + "\n" ], {
                type: "text/plain;charset=utf-8"
            }), l = URL.createObjectURL(s), c = document.createElement("a");
            c.href = l, c.download = `${skinPrefix}-${r}-${o}.txt`, c.hidden = !0, document.body.appendChild(c), 
            c.click(), c.remove(), t.setTimeout(() => URL.revokeObjectURL(l), 0), i.textContent = "Prompt downloaded.";
        });
        const su = "https://sexcapades.io/#companion", lu = "https://sexcapades.io/#app", cu = [], du = [];
        h.forEach(e => {
            const t = catId(e.name);
            cu.push(t), du.push(t), e.topics.forEach(t => {
                cu.push(sxResolveTopicId(t)), du.push(sxBuildTopicSlugId(e.name, sxName(t)));
            });
        });
        const uu = du.filter(e => "topic-sensation-atmosphere-tantra-energy-play" !== e && "topic-service-ritual-spiritual-play" !== e), pu = uu.reduce((e, t) => ("topic-impact-pain-body-modification-whips" === t || e.push("topic-impact-pain-body-modification-riding-crops" === t ? "topic-impact-pain-body-modification-whipping" : t), 
        e), []), hu = new Map(cu.map((e, t) => [ e, t ]));
        function sxBase64UrlText(e) {
            let t = "";
            for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
            return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        }
        function sxDecodeBase64Url(e) {
            const t = String(e).replace(/-/g, "+").replace(/_/g, "/"), n = atob(t + "=".repeat((4 - t.length % 4) % 4)), i = new Uint8Array(n.length);
            for (let e = 0; e < n.length; e++) i[e] = n.charCodeAt(e);
            return i;
        }
        const fu = cu.filter(e => Boolean(topicLabelById[e])), yu = sxChecksumCrc32((new TextEncoder).encode(fu.join(" ")));
        function sxQuantizeRating(e) {
            return Number.isFinite(Number(e)) ? 1 + Math.max(0, Math.min(14, Math.round(14 * (Number(e) + 100) / 200))) : 0;
        }
        function sxRatingFromSlot(e) {
            return e ? Math.round(200 * (e - 1) / 14 - 100) : null;
        }
        // wu: the token builder for this format (name, ratings, marks
        // in the inner function below). Its only live caller is the
        // anonymous survey send, which keeps includeName/includeMarks
        // false - a privacy property, not an oversize policy, and
        // unchanged by the framework. Oversize handling for this
        // format lives on the receiving side in Nu, which states the
        // format-derived limit; there is no share-link creation
        // caller in this bundle to warn at send time.
        function sxSurveyShareToken(e) {
            const t = function(e, t = {}) {
                if (!vt[e] && e !== Et) throw new Error("Choose a profile before making a link.");
                const n = !1 !== t.includeName, i = !1 !== t.includeMarks, a = n ? (new TextEncoder).encode(String(wt[e] || "Shared hypermap").slice(0, 40)) : new Uint8Array(0), r = [];
                fu.forEach((t, n) => {
                    const a = sxDecodeTopicStance(t, e), o = sxQuantizeRating(a.giveKnown ? a.give : null), s = sxQuantizeRating(a.receiveKnown ? a.receive : null), l = i ? ("favorite" === Qe[e]?.[t] ? 1 : "limit" === Qe[e]?.[t] ? 2 : "notinterested" === Qe[e]?.[t] ? 16 : 0) | (Je[e]?.[t] ? 4 : 0) | (et[e]?.[t] ? 8 : 0) : 0;
                    (o || s || l) && r.push(n, o << 4 | s, l);
                });
                const o = new Uint8Array(9 + a.length + r.length), s = new DataView(o.buffer);
                return o.set([ 83, 88, 1 ], 0), s.setUint32(3, yu), o[7] = a.length, o[8] = r.length / 3, 
                o.set(a, 9), o.set(r, 9 + a.length), sxBase64UrlText(o);
            }(e, {
                includeName: !1,
                includeMarks: !1
            }), n = sxNormalizeTimers(mt[e]).outline;
            return n && n.timerRan ? `${t};t=${n.durationSeconds}` : t;
        }
        async function sxCopyClipboardText(e, t) {
            let n = !1;
            try {
                navigator.clipboard && navigator.clipboard.writeText && (await navigator.clipboard.writeText(e), 
                n = !0);
            } catch (e) { window.SX.sxErrLog("clipboard", e); }
            if (!n) {
                const i = t || document.createElement("textarea"), a = !t;
                a && (i.value = e, i.style.position = "fixed", i.style.opacity = "0", document.body.appendChild(i));
                try {
                    i.focus(), i.select(), n = document.execCommand("copy");
                } catch (e) {
                    n = !1;
                }
                a && i.remove();
            }
            return n;
        }
        e.all("[data-copy-novelai]").forEach(t => t.addEventListener("click", async () => {
            const n = t.dataset.copyNovelai, i = __sxClosestAction(t, "novelAiField"), a = i?.querySelector("textarea"), r = i?.querySelector("h3")?.textContent || "Field", o = sxNovelAiFields?.[n] || a?.value || "", s = await sxCopyText(o, e.byId("novelAiCopyStatus"), `${r} copied. Paste it into NovelAI, then return for the next field.`, `Could not copy ${r}. Select the text and copy it manually.`, null, {
                ta: a,
                throughOnEmpty: !0
            });
            e.all("[data-copy-novelai]").forEach(e => e.textContent = "Copy"), t.textContent = s ? "Copied" : "Retry";
        }));
        function sxOpenerUrl() {
            const prefix = window.SX.SX_SKIN_PREFIX || (typeof window.SX.sxGetSkin === "function" ? window.SX.sxGetSkin() : null) || "sex";
            return "https://" + prefix + ".capades.io";
        }
        const Su = [ `Found this comparison tool. Want to compare hypermaps?`, `I mapped my stances on this thing. Dying to see how we overlap — compare hypermaps?`, `Ever wondered where our views line up with someone else’s? Compare hypermaps?`, `I put my whole map together. Compare hypermaps? Let’s see what happens:`, `This site maps stances and compares them with a partner’s. Compare hypermaps?`, `What if you could see exactly where your views overlap with someone? Compare hypermaps?`, `I wonder how compatible we really are… compare hypermaps? Let’s find out:`, `Map your views, compare with mine. Compare hypermaps?` ];
        let $u = -1;
        function sxFillOpenerMessage() {
            e.byId("openerMessage").value = function() {
                let e = Math.floor(Math.random() * Su.length);
                Su.length > 1 && e === $u && (e = (e + 1 + Math.floor(Math.random() * (Su.length - 1))) % Su.length), 
                $u = e;
                const t = Su[e], url = sxOpenerUrl();
                return `${t} ${url}`;
            }(), e.byId("openerCopyStatus").textContent = "";
        }
