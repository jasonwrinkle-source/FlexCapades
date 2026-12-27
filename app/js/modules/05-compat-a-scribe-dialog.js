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
        function sxStoryDefault(cast, topics, ratings, visible) {
            // Single profile: Explore is the default first path.
            if (cast.length === 1) return "explore";
            // Require enough breadth for a story. A missing flank is never a vote.
            const need = Math.max(3, Math.ceil(topics.length / 5));
            return cast.length && cast.every(id => topics.filter(t =>
                ratings[id]?.[t.id] != null && visible(t.id, id)
            ).length >= need) ? "fulfill" : "explore";
        }
        function sxStoryControls(reset) {
            const box = e.byId("storyPurposeField");
            if (!box) return;
            const radios = Array.from(box.querySelectorAll('input[name="storyPurpose"]'));
            const door = e.byId("storyDoor");
            if (reset || !radios.some(r => r.checked)) {
                const topics = window.SX.SX_SKIN_TOPICS || [];
                const visible = (tid,id) => typeof window.__sxTopicPassesVeil === "function" && window.__sxTopicPassesVeil(tid,id);
                const choice = sxStoryDefault(scribeCastIds.filter(id => vt[id]), topics, vt, visible);
                radios.forEach(r => { r.checked = r.value === choice; });
                if (reset) door.value = "guide";
                box.dataset.suggested = choice;
            }
            const explore = radios.some(r => r.checked && r.value === "explore");
            const hint = e.byId("storyPurposeHint");
            hint.textContent = (box.dataset.suggested === "explore" ? "Suggested for a map with room to grow. " : "Suggested for a map with plenty to draw on. ");
            if (box.dataset.suggested !== (explore ? "explore" : "fulfill")) hint.textContent = "";
            hint.textContent += explore ? "Your choices shape a draft map. Correct it before bringing ratings back. Pasting a receipt applies ratings." : "Enjoy the story. Your choices won’t be turned into ratings.";
            e.byId("storyDoorHint").textContent = door.value === "tell"
                ? (explore ? "Start with a moment you still think about. What did you do next?" : "Tell us about a moment you’d like to relive or rewrite.")
                : (explore ? "Step into a scene. Choose what happens next, or invent another way." : "Give Sage a wish, or let your map set the scene.");
            if (window.SX.sxMapTalkSkin?.()?.id === "thanacapades") {
                e.byId("storyDoorHint").textContent = "Fictional scenes only. A named human safety handler must be present. Stop or skip at any time.";
            }
            const delivery = e.byId("scribeDeliveryWrap");
            if (delivery && explore && !box.hidden) delivery.hidden = true;
        }
        const storyBox = e.byId("storyPurposeField");
        if (storyBox) storyBox.addEventListener("change", () => {
            sxSyncScribeFormField();
            sxInvalidateStoryDraft();
        });
        function sxInvalidateStoryDraft() {
            scribePromptCache = "";
            window.SX.sxScribeRatingPasteContext = null;
            window.SX.storyReceiptMode = "inactive";
            const draft = e.byId("scenePromptText");
            if (draft) draft.value = "";
            const old = e.byId("scribeRatingSuggestions");
            if (old) { old.replaceChildren(); old.hidden = true; }
        }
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
            if (form === "story") sxStoryControls(false);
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
            if (desc && form === "story") desc.textContent = "Bring a moment from your life, or step into one you’ve never lived.";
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
                sxInvalidateStoryDraft();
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
            sxStoryControls(true);
            sxInvalidateStoryDraft();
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
            if (!valid.length && e.byId("scribeChoiceIntro")) e.byId("scribeChoiceIntro").textContent = "No profile needed. Choose Discussion to compare perspectives or Story to start with a moment of your own.";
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
