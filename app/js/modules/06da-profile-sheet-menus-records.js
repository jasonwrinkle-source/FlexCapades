// 06d-profile-sheet.js - Tab strip coordinator, sample/archetype menus, and active profile selection
        function sxOpenProfileImport() {
            // Capture the Load menu's origin before kw() clears qy:
            // the origin is carried explicitly into this dialog -
            // a pair origin routes this dialog's file imports into
            // the pair (merge) and its converters onto the pair, any
            // other origin is the converters' target, and no origin
            // (the Add menu's Scan or Import) keeps the ordinary
            // create-a-profile import.
            sxLoadOriginId = qy && vt[qy] ? qy : null, sxPairLoadInto = qy && ft[qy] && "group" === ft[qy].kind ? qy : null, sxCloseLoadMenu(), sxCloseAddMenu(), sxCloseSampleSubmenus(), sxCloseModalDialog(kg), sxSetImportStatus(""), sxOpenModalDialog(Sg);
            if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d-profile-sheet.js:11", e); });
        }
        function sxCloseLoadMenu() {
            Oy.hidden = !0, qy = null, tl.querySelectorAll("[data-profile-load],[data-add-profile]").forEach(e => e.setAttribute("aria-expanded", "false"));
        }
        function sxCloseAddMenu() {
            By.hidden = !0;
            const e = tl.querySelector("[data-add-profile]");
            e && (!jy.hidden || jyA && !jyA.hidden) && e.setAttribute("aria-expanded", "false");
            /* Item 15: the Stager plus is a second trigger for this
               same menu; its expanded state resets with the menu. */
            document.querySelectorAll("[data-group-add-profile]").forEach(b => b.setAttribute("aria-expanded", "false"));
        }
        function sxCloseSampleSubmenus() {
            // Closes BOTH submenus: Samples (jy) and Archetypes (jyA) -
            // plus any roster submenus the skin loader registered on
            // window.SX.SX_SAMPLE_SUBMENUS (2026-11-22 fix: roster menus
            // opened through Iw but no close path knew about them, so
            // they would not dismiss).
            [ jy, jyA ].concat(window.SX.SX_SAMPLE_SUBMENUS || []).forEach(menu => menu && (menu.hidden = !0, menu.classList.remove("is-submenu"), menu.__sxTrigger && menu.__sxTrigger.setAttribute("aria-expanded", "false")));
            const t = tl.querySelector("[data-add-profile]"), n = e.byId("loadSampleProfileChoice"), a = e.byId("loadArchetypeChoice");
            t && t.setAttribute("aria-expanded", String(!By.hidden)), n && n.setAttribute("aria-expanded", "false"), a && a.setAttribute("aria-expanded", "false");
        }
        function sxCloseSiblingSubmenus(openMenu, trigger) {
            // Iw's closer: like Sw, but never closes the menu being
            // opened nor a menu that contains the trigger. A stack
            // parent row lives INSIDE the Samples/Archetypes submenu,
            // and Sw's blanket close hid that parent menu the moment
            // the row was hovered - the layers flyout opened into a
            // void and the parent was gone, so neither could be used
            // by mouse. The roster path never hit this: roster
            // triggers live in the add menu, which Sw does not close.
            // Sibling submenus (and their flyouts) still close, and
            // every other caller keeps Sw's full close.
            [ jy, jyA ].concat(window.SX.SX_SAMPLE_SUBMENUS || []).forEach(menu => {
                if (!menu || menu === openMenu || trigger && menu.contains && menu.contains(trigger)) return;
                menu.hidden = !0, menu.classList.remove("is-submenu"), menu.__sxTrigger && menu.__sxTrigger.setAttribute("aria-expanded", "false");
            });
            const t = tl.querySelector("[data-add-profile]"), n = e.byId("loadSampleProfileChoice"), a = e.byId("loadArchetypeChoice");
            t && t.setAttribute("aria-expanded", String(!By.hidden)), n && jy.hidden && n.setAttribute("aria-expanded", "false"), a && jyA && jyA.hidden && a.setAttribute("aria-expanded", "false");
        }
        function sxPlaceMenuAtTrigger(e, t) {
            if (e === Oy && innerWidth <= 620) return e.style.removeProperty("left"), void e.style.removeProperty("top");
            const n = t.getBoundingClientRect(), i = e.getBoundingClientRect();
            e.style.left = Math.max(8, Math.min(innerWidth - i.width - 8, n.right - i.width)) + "px", 
            e.style.top = Math.max(8, Math.min(innerHeight - i.height - 8, n.bottom + 7)) + "px";
        }
        function sxMarkLoadedSamples() {
            [ jy, jyA ].concat(window.SX.SX_SAMPLE_SUBMENUS || []).forEach(menu => menu && menu.querySelectorAll("[data-sample-profile]").forEach(e => {
                const t = e.dataset.sampleProfile, n = e.dataset.sampleName, i = Zy[t];
                i && !vt[i] && delete Zy[t];
                const a = Boolean(Zy[t] && vt[Zy[t]] || sxFindProfileByName(n) || sxFindProfileByName(`${n} (sample)`));
                e.disabled = a, e.setAttribute("aria-disabled", String(a));
                const r = e.querySelector("small");
                r && (r.textContent = a ? "Loaded" : `${e.dataset.sampleCount} rated topics`);
            }));
        }
        function sxLoadBundledSamples() {
            if (!Yy) {
                const e = window.SEXCAPADES_SAMPLE_PROFILES;
                Yy = e && "object" == typeof e ? Promise.resolve(e) : Promise.reject(new Error("The bundled samples could not be opened.")), 
                Yy = Yy.catch(e => {
                    throw Yy = null, e;
                });
            }
            return Yy;
        }
        e.byId("dismissProfileIndependentTip")?.addEventListener("click", sxDismissIndependentTip);
        const Cw = {};
        function sxFetchSamplePhoto(e) {
            if (!Cw[e]) {
                const t = jy.querySelector(`[data-sample-profile="${CSS.escape(e)}"] img`) || jyA && jyA.querySelector(`[data-sample-profile="${CSS.escape(e)}"] img`) || document.querySelector(`[data-sample-profile="${CSS.escape(e)}"] img`), n = t && (t.currentSrc || t.src);
                Cw[e] = n ? fetch(n).then(e => {
                    if (!e.ok) throw new Error("The bundled sample photo could not be opened.");
                    return e.blob();
                }).then(async e => {
                    const t = await sxBlobToDataUrl(e), n = await sxLoadImageSrc(t);
                    return {
                        data: t,
                        width: n.naturalWidth,
                        height: n.naturalHeight,
                        cropX: .5,
                        cropY: .5,
                        cropZoom: 1
                    };
                }).catch(t => {
                    throw delete Cw[e], t;
                }) : Promise.resolve(null);
            }
            return Cw[e];
        }
        function sxOpenSampleFlyout(t = {}, menu = jy, trigger = _w) {
            // Capture the trigger's rect BEFORE kw()/SwI() close the
            // sibling submenus: a trigger that lives inside a submenu
            // (a palimpsest stack's parent row inside Samples) is
            // positioned from its rect, and the sibling closes run
            // before the flyout is placed. Triggers in the add menu
            // are unaffected - the closer never hides that menu, so
            // their rect is the same either way.
            const triggerRect = trigger && trigger.getBoundingClientRect ? trigger.getBoundingClientRect() : null;
            sxCloseLoadMenu(), sxCloseSiblingSubmenus(menu, trigger);
            const n = tl.querySelector("[data-add-profile]"), i = trigger;
            if (!n || By.hidden || !menu) return;
            sxMarkLoadedSamples(), menu.hidden = !1, menu.classList.add("is-submenu"), n.setAttribute("aria-expanded", "true"), 
            i.setAttribute("aria-expanded", "true");
            const a = triggerRect || i.getBoundingClientRect(), r = menu.offsetWidth, o = menu.offsetHeight;
            let s, l;
            if (innerWidth <= 620) {
                s = Math.max(8, Math.min(innerWidth - r - 8, a.left));
                const e = a.bottom + 6, t = a.top - o - 6;
                l = e + o <= innerHeight - 8 ? e : t >= 8 ? t : Math.max(8, innerHeight - o - 8);
            } else s = Math.max(8, Math.min(innerWidth - r - 8, a.right + 6)), l = Math.max(8, Math.min(innerHeight - o - 8, a.top));
            if (menu.style.left = s + "px", menu.style.top = l + "px", t.focus) {
                const e = menu.querySelector("summary, [data-sample-profile]:not(:disabled)");
                e && e.focus({
                    preventScroll: !0
                });
            }
        }
        function sxToggleAddProfileMenu(e) {
            sxCloseLoadMenu(), jy.hidden && (!jyA || jyA.hidden) && (window.SX.SX_SAMPLE_SUBMENUS || []).every(m => !m || m.hidden) ? By.hidden ? (By.hidden = !1, e.setAttribute("aria-expanded", "true"), 
            sxPlaceMenuAtTrigger(By, e), By.querySelector("button").focus({
                preventScroll: !0
            })) : sxCloseAddMenu() : sxCloseSampleSubmenus();
        }
        /* Item 15 (Jason, 2026-12-25): Stager's plus opens this
           exact pop-down menu — one component, both triggers. */
        window.SX.SX_TOGGLE_ADD_PROFILE_MENU = sxToggleAddProfileMenu;
        function sxDismissClosePrompt() {
            wf = null, sxCloseModalDialog(ym);
        }
        Oy.querySelectorAll("[data-profile-converter]").forEach(e => e.addEventListener("click", () => {
            const sxOrigin = qy && vt[qy] ? qy : null;
            sxCloseLoadMenu(), sxOpenResultConverter(e.dataset.profileConverter, e.dataset.converterMode || "auto", sxOrigin);
        })), e.byId("importProfileFromTab") && (e.byId("importProfileFromTab").onclick = sxOpenProfileImport);
        // Loads one entry from either the Samples or the Archetypes
        // submenu (both carry [data-sample-profile] buttons; the
        // loader is the same for archetypes and samples).
        async function sxLoadSampleBtn(menu, sampleBtn) {
            if (!sampleBtn || !menu.contains(sampleBtn) || sampleBtn.disabled) return;
            const n = sampleBtn.dataset.sampleProfile, i = sampleBtn.dataset.sampleName, a = Number(sampleBtn.dataset.sampleCount), r = sampleBtn.querySelector("small");
            sampleBtn.disabled = !0, r && (r.textContent = "Loading…"), sxCloseSampleSubmenus(), sxCloseAddMenu();
            try {
                const [samplesMap, photo] = await Promise.all([ sxLoadBundledSamples(), sxFetchSamplePhoto(n) ]), r = samplesMap && samplesMap[n];
                if (!r || r.name !== i || r.count !== a || !r.payload || !0 !== r.payload.noFlash) throw new Error("The bundled sample is invalid.");
                const o = JSON.parse(JSON.stringify(r.payload));
                o.profileName = i, o.sampleProfile = !0, o.skin = o.skin || r.skin || sampleBtn.dataset.sampleSkin || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades";
                if (r.emblem && photo) {
                    // Emblem avatars (2026-11-23): the entry's emblem -
                    // fetched through its menu <img> by Mw, exactly like
                    // Adam/Eve's real photos - becomes the loaded
                    // profile's center photo. Stack layers share their
                    // stack's one emblem (the date does the talking).
                    o.photos = [ photo ];
                } else if (r.kind !== "sample" || !photo) {
                    const archPhoto = typeof sxMakeArchetypePhoto === "function" ? sxMakeArchetypePhoto(r.name || i, o.skin) : null;
                    if (archPhoto) o.photos = [ archPhoto ];
                    else if (photo) o.photos = [ photo ];
                } else if (photo) {
                    o.photos = [ photo ];
                }
                await window.SX.sxLoadImporters();
                const s = sxMergeAsProfile(o, {
                    autoSelect: !0
                });
                if (s && typeof sxClearProfileDirty === "function") { sxClearProfileDirty(s); }
                Zy[n] = s, sxMarkLoadedSamples();
            } catch (e) {
                sampleBtn.disabled = !1, r && (r.textContent = `${a} rated topics`), sxShowStatusToast(e.message || "Could not load that profile.", {
                    tone: "error",
                    persistent: !0
                });
            }
        }
        function sxSampleMenuClick(menu, e) {
            const sampleBtn = __sxClosestAction(e.target, "sampleProfile");
            if (sampleBtn) sxLoadSampleBtn(menu, sampleBtn);
        }
        // Whole-stack loading (2026-11-22): a palimpsest stack
        // submenu's "Load whole stack" item (created by the skin
        // loader) calls this hook with the stack's layer keys in date
        // order; each layer loads through the very same path as a
        // menu click on its button, one at a time, so the profile
        // tabs land in date order and each load's auto-select
        // settles before the next begins. Already-loaded layers are
        // skipped (Ew keeps their buttons disabled).
        window.SX.SX_LOAD_SAMPLES = async (menu, keys) => {
            if (!menu || !keys) return;
            for (const k of keys) {
                const btn = menu.querySelector(`[data-sample-profile="${CSS.escape(k)}"]`);
                if (btn && !btn.disabled) await sxLoadSampleBtn(menu, btn);
            }
        };
        const Tw = e.byId("newBlankProfile"), Fw = e.byId("newListProfile"), Nw = e.byId("importProfileChoice"), _w = e.byId("loadSampleProfileChoice"), _wA = e.byId("loadArchetypeChoice");
        e.byId("makeOwnMapButton") && e.byId("makeOwnMapButton").addEventListener("click", () => {
            Vy = null, sxOpenProfileDetails(null);
        });
        // Guide center: the unrated map renders Yolanda Biche as a normal profile
        // center node in the map renderer, and tapping it opens the standard
        // profile About dialog via roxyAbout() above (Build 2026-10-16_2206).
        // The old blocking center card was removed.
        (() => {
            const cta = e.byId("firstVisitCta"), dismiss = e.byId("dismissFirstVisitCta"), restore = e.byId("showFirstVisitCta");
            const setDismissed = value => {
                const url = new URL(location.href);
                value ? url.searchParams.set("hide-start-cta", "1") : url.searchParams.delete("hide-start-cta");
                history.replaceState(history.state, "", url.pathname + url.search + url.hash);
                if (cta) cta.hidden = value;
                if (restore) restore.hidden = !value || Boolean(Object.keys(vt).filter(id => Boolean(wt[id])).length);
            };
            dismiss?.addEventListener("click", () => setDismissed(true));
            restore?.addEventListener("click", () => setDismissed(false));
        })();
        Tw.addEventListener("click", () => {
            sxCloseAddMenu(), Vy = null, sxOpenProfileDetails(null);
        }), Fw.addEventListener("click", () => {
            sxCloseAddMenu(), Vy = e => sxOpenHotList(e), sxOpenProfileDetails(null);
        }), Nw.addEventListener("click", sxOpenProfileImport);
        // Core file-input bridge (2026-12-07): #fileInput and #qrImageInput
        // live in the shell DOM, while the importer pipeline (06c) ships in
        // the lazy data-importers.js pack. Wiring change and choose-button
        // clicks in core ensures file selections before the pack arrives
        // lazy-load data-importers.js and forward the captured File cleanly
        // without double-binding once 06c registers.
        (() => {
            const fileInput = e.byId("fileInput"), qrImageInput = e.byId("qrImageInput");
            const onFileChange = ev => {
                const input = ev && ev.target;
                const file = input && input.files && input.files[0];
                if (!file) return;
                if (window.SX.sxPackLoaded && window.SX.sxPackLoaded("importers")) {
                    sxImportSelectedFile(ev);
                    return;
                }
                window.SX.sxLoadImporters().then(() => {
                    sxImportSelectedFile({ target: input, sxCapturedFile: file });
                }).catch(err => {
                    window.SX.sxErrLog("file-import-pack-load", err);
                });
            };
            fileInput && fileInput.addEventListener("change", onFileChange);
            qrImageInput && qrImageInput.addEventListener("change", onFileChange);
            e.byId("chooseFile") && (e.byId("chooseFile").onclick = () => fileInput && fileInput.click());
            e.byId("chooseQrImage") && (e.byId("chooseQrImage").onclick = () => qrImageInput && qrImageInput.click());
        })();
        let Dw = 0;
        const Rw = () => {
            Dw && (t.clear(Dw), Dw = 0);
        }, Ow = () => {
            Rw(), Dw = t.setTimeout(() => {
                By.matches(":hover") || jy.matches(":hover") || jyA && jyA.matches(":hover") || (window.SX.SX_SAMPLE_SUBMENUS || []).some(m => m && m.matches(":hover")) || sxCloseSampleSubmenus();
            }, 180);
        };
        // Hover-open delay (2026-11-28): the stack/roster flyouts
        // opened the instant the pointer touched a parent row, so a
        // diagonal move to a lower layer crossed the next row and
        // swapped the flyout. A 200ms hover delay lets the pointer
        // pass over a row without opening it; focus/click stay
        // immediate. Only the hook below uses it (stack parents +
        // roster entries); the main Samples/Archetypes triggers keep
        // opening instantly.
        let Hw = 0;
        const Qw = () => {
            Hw && (t.clear(Hw), Hw = 0);
        }, Pw = fn => {
            Qw(), Hw = t.setTimeout(() => {
                Hw = 0, fn();
            }, 200);
        };
        _w.addEventListener("pointerenter", () => {
            Rw(), sxOpenSampleFlyout();
        }), _w.addEventListener("focus", () => sxOpenSampleFlyout()), _w.addEventListener("click", e => {
            e.preventDefault(), sxOpenSampleFlyout({
                focus: !0
            });
        }), _wA && _wA.addEventListener("pointerenter", () => {
            Rw(), sxOpenSampleFlyout({}, jyA, _wA);
        }), _wA && _wA.addEventListener("focus", () => sxOpenSampleFlyout({}, jyA, _wA)), _wA && _wA.addEventListener("click", e => {
            e.preventDefault(), sxOpenSampleFlyout({
                focus: !0
            }, jyA, _wA);
        }), By.addEventListener("pointerleave", Ow), By.addEventListener("pointerenter", Rw), 
        jy.addEventListener("pointerleave", Ow), jy.addEventListener("pointerenter", Rw), 
        jyA && jyA.addEventListener("pointerleave", Ow), jyA && jyA.addEventListener("pointerenter", Rw), 
        e.byId("backToProfileAddMenu") && e.byId("backToProfileAddMenu").addEventListener("click", () => {
            sxCloseSampleSubmenus(), _w.focus({
                preventScroll: !0
            });
        }), e.byId("backToProfileAddMenuFromArchetypes") && e.byId("backToProfileAddMenuFromArchetypes").addEventListener("click", () => {
            sxCloseSampleSubmenus(), _wA && _wA.focus({
                preventScroll: !0
            });
        }), jy.addEventListener("click", e => sxSampleMenuClick(jy, e)), jyA && jyA.addEventListener("click", e => sxSampleMenuClick(jyA, e)),
        // Roster submenus (2026-11-22, Jason): each imported or built-in
        // roster gets its OWN entry in the add menu, beside Archetypes
        // and Samples. The skin loader creates those entries and menus
        // dynamically (rosters come and go per skin and per import), so
        // it wires them through this hook - the same open/close, hover,
        // delegation, and local-remove treatment the two static
        // submenus get, from the same in-scope helpers.
        window.SX.SX_WIRE_SAMPLE_SUBMENU = (entry, menu, back) => {
            if (!entry || !menu) return;
            entry.addEventListener("pointerenter", () => {
                Rw(), Pw(() => sxOpenSampleFlyout({}, menu, entry));
            }), entry.addEventListener("pointerleave", Qw), entry.addEventListener("focus", () => {
                Qw(), sxOpenSampleFlyout({}, menu, entry);
            }), entry.addEventListener("click", e => {
                Qw(), e.preventDefault(), sxOpenSampleFlyout({
                    focus: !0
                }, menu, entry);
            }), menu.addEventListener("pointerleave", Ow), menu.addEventListener("pointerenter", Rw), menu.addEventListener("click", e => sxSampleMenuClick(menu, e)), menu.addEventListener("click", e => {
                const t = e.target && e.target.closest ? e.target.closest("[data-remove-local-sample]") : null;
                if (!t) return;
                e.stopPropagation();
                sxRemoveLocalSample(t.getAttribute("data-remove-local-sample"));
            }), back && back.addEventListener("click", () => {
                sxCloseSampleSubmenus(), entry.focus({
                    preventScroll: !0
                });
            });
        },
        // Local-sample removal (2026-11-18): the Remove button under a
        // local sample in the Samples menu. It is not a sample-load
        // action, so the loader above ignores it; this listener handles
        // it separately.
        jy.addEventListener("click", e => {
            const t = e.target && e.target.closest ? e.target.closest("[data-remove-local-sample]") : null;
            if (!t) return;
            e.stopPropagation();
            sxRemoveLocalSample(t.getAttribute("data-remove-local-sample"));
        }), vm && (vm.onclick = () => {
            const t = wf, n = e.byId("rememberProfileCheckbox2x"), i = window.Sexcapades2xRememberProfiles;
            t && n && n.checked && i && i.saveNow && i.saveNow() ? (wf = null, sxCloseModalDialog(ym), sxDeleteProfile(t)) : sxShowStatusToast("Could not save this profile on this device. Keep it open and try again.", {
                tone: "error",
                persistent: !0
            });
        }), e.byId("discardClosingProfile").onclick = () => {
            const e = wf;
            wf = null, sxCloseModalDialog(ym), e && sxDeleteProfile(e);
        }, ym.addEventListener("click", e => {
            e.target === ym && sxDismissClosePrompt();
        }), ym.addEventListener("cancel", sxDismissClosePrompt), /* Pointer dismissal: a pointerdown inside any OPEN registered submenu
            (roster + palimpsest stack flyouts, window.SX.SX_SAMPLE_SUBMENUS) counts as INSIDE.
            Those flyouts are siblings of the static menus, not children, so the jy/jyA/By
            containment tests alone read a layer-button press as an outside click and closed
            every menu on pointerdown — before mouseup, so the entry's click never fired and
            stack layers could not be loaded by mouse at all (2026-11-23). */ window.SX.sxOnPtr( e => {
            Oy.hidden || Oy.contains(e.target) || __sxClosestAction(e.target, "profileLoad") || sxCloseLoadMenu(), 
            By.hidden || By.contains(e.target) || (window.SX.SX_SAMPLE_SUBMENUS || []).some(m => m && !m.hidden && m.contains(e.target)) || __sxClosestAction(e.target, "addProfile") || e.target.closest && e.target.closest("[data-group-add-profile]") || sxCloseAddMenu(), 
            (jy.hidden || jy.contains(e.target)) && (!jyA || jyA.hidden || jyA.contains(e.target)) || (window.SX.SX_SAMPLE_SUBMENUS || []).some(m => m && !m.hidden && m.contains(e.target)) || __sxClosestAction(e.target, "addProfile") || e.target.closest && e.target.closest("[data-group-add-profile]") || sxCloseSampleSubmenus();
        }, !0), window.SX.sxOnKey( e => {
            "Escape" === e.key && (Oy.hidden || sxCloseLoadMenu(), By.hidden || sxCloseAddMenu(), jy.hidden || sxCloseSampleSubmenus(), !jyA || jyA.hidden || sxCloseSampleSubmenus());
        }), e.byId("closeTestResultLoader").onclick = () => sxCloseModalDialog(kg), kg.addEventListener("click", e => {
            e.target === kg && performance.now() - 0 > 500 && sxCloseModalDialog(kg);
        }), e.byId("closeProfileDetails").onclick = () => "about" === gw ? sxCloseModalDialog(_g) : sxPromptDiscardEdits(), 
        _g.addEventListener("cancel", e => {
            e.preventDefault(), "about" === gw ? sxCloseModalDialog(_g) : sxPromptDiscardEdits();
        }), e.byId("profileDialogEdit").onclick = () => {
            Hy && (sxSetProfileDialogMode("edit"), requestAnimationFrame(() => Hg.focus()));
        }, e.byId("addLocalSampleBtn") && e.byId("addLocalSampleBtn").addEventListener("click", sxSaveLocalSample), e.byId("profileArchetypeBtn") && e.byId("profileArchetypeBtn").addEventListener("click", sxArchetypeProjection), e.byId("keepEditingProfileDetails").onclick = sxResumeProfileEditor, e.byId("discardProfileDetails").onclick = sxDiscardProfileEdits, 
        wm.addEventListener("cancel", e => {
            e.preventDefault(), sxResumeProfileEditor();
        }), e.byId("saveProfileDetails").onclick = () => sxSaveProfileDetails(), e.byId("saveActiveProfile").onclick = () => {
            const e = Mt;
            if (!e || !vt[e]) return;
            const n = window.Sexcapades2xRememberProfiles;
            if (!n || "function" != typeof n.saveOne || !n.saveOne(e)) return void sxShowStatusToast("Could not save this profile on this device.", {
                tone: "error",
                persistent: !0
            });
            n.isEnabled && n.isEnabled() && n.saveNow && n.saveNow(), sxClearProfileDirty(e), sxShowStatusToast(`${wt[e]} saved on this device.`);
        };
        const Bw = e.byId("appAboutDialog");
        e.byId("openAppAbout") && e.byId("openAppAbout").addEventListener("click", () => {
            sxOpenModalDialog(Bw), requestAnimationFrame(() => e.byId("closeAppAbout").focus());
        }), e.byId("closeAppAbout") && e.byId("closeAppAbout").addEventListener("click", () => sxCloseModalDialog(Bw)), Bw.addEventListener("click", e => {
            e.target === Bw && sxCloseModalDialog(Bw);
        });
        /* Settings view (Jason, 2026-12-22): gear in About
           opens the one home for device choices — profiles
           remember/flush (moved out of the profile dialog),
           remembered-consent clear (moved out of the
           audience row), default voice service, shared AI
           key dialog, accessibility prefs, cache flush.
           Voice setup/voices/BYOK brain stay in Stager;
           Session keeps the live Discord/LiveKit toggle. */
        const settingsDlg = e.byId("appSettingsDialog");
        function sxSettingsGet(key) {
            try {
                return SexcapadesRuntime.Storage.local.get(key);
            } catch (err) { return null; }
        }
        function sxSettingsSet(key, value) {
            try {
                if (value == null)
                    SexcapadesRuntime.Storage.local.remove(key);
                else
                    SexcapadesRuntime.Storage.local.set(key, value);
            } catch (err) { /* device-local only */ }
        }
        function sxSyncSettings() {
            const remembered =
                sxSettingsGet("sx_consent_remember_v1") === "1";
            const consentStatus =
                e.byId("settingsConsentStatus");
            if (consentStatus) consentStatus.textContent =
                remembered
                    ? "Consent charter is remembered and " +
                      "skipped in future rooms."
                    : "Consent charter asks in each room.";
            const clearBtn = e.byId("settingsClearConsent");
            if (clearBtn) clearBtn.disabled = !remembered;
            const voiceSel = e.byId("settingsVoiceService");
            if (voiceSel) {
                const savedVoice =
                    sxSettingsGet("sxVoiceTransportDefault");
                voiceSel.value = savedVoice === "livekit" ||
                        savedVoice === "discord"
                    ? savedVoice : "local";
            }
            const a11y = e.byId("settingsAccessibility");
            if (a11y && window.SXAccessibility &&
                    window.SXAccessibility.mountPanel)
                window.SXAccessibility.mountPanel(a11y);
        }
        e.byId("openAppSettings") &&
            e.byId("openAppSettings")
                .addEventListener("click", () => {
                    sxSyncSettings();
                    sxOpenModalDialog(settingsDlg);
                    requestAnimationFrame(() =>
                        e.byId("closeAppSettings").focus());
                });
        e.byId("closeAppSettings") &&
            e.byId("closeAppSettings")
                .addEventListener("click", () =>
                    sxCloseModalDialog(settingsDlg));
        settingsDlg && settingsDlg.addEventListener(
            "click", ev => {
                ev.target === settingsDlg &&
                    sxCloseModalDialog(settingsDlg);
            });
        e.byId("settingsClearConsent") &&
            e.byId("settingsClearConsent")
                .addEventListener("click", () => {
                    sxSettingsSet("sx_consent_remember_v1", null);
                    sxSyncSettings();
                });
        e.byId("settingsVoiceService") &&
            e.byId("settingsVoiceService")
                .addEventListener("change", ev => {
                    sxSettingsSet("sxVoiceTransportDefault",
                        ev.target.value === "discord" ||
                                ev.target.value === "livekit"
                            ? ev.target.value : "local");
                });
        e.byId("settingsFlushCache") &&
            e.byId("settingsFlushCache")
                .addEventListener("click", async ev => {
                    const btn = ev.currentTarget;
                    const status = e.byId("settingsCacheStatus");
                    if (!window.caches || !caches.keys) {
                        if (status) status.textContent =
                            "No app cache on this device.";
                        return;
                    }
                    btn.disabled = true;
                    if (status) status.textContent = "Flushing…";
                    try {
                        const keys = await caches.keys();
                        /* App build caches only: a pending
                           shared-profile stash
                           (sx-shared-files) and everything in
                           localStorage — profiles, settings —
                           survive a cache flush. */
                        const mine = keys.filter(k =>
                            k.indexOf("sexcapades-v") === 0 ||
                            k.indexOf("sexcapades-qa-v") === 0);
                        await Promise.all(mine.map(k =>
                            caches.delete(k)));
                        if (status) status.textContent = mine.length
                            ? "Cache flushed — reload to fetch " +
                              "fresh files."
                            : "No app cache to flush.";
                    } catch (err) {
                        if (status) status.textContent =
                            "Cache flush failed on this device.";
                    }
                    btn.disabled = false;
                }); e.byId("closeCompletionCelebration") && e.byId("closeCompletionCelebration").addEventListener("click", sxDismissCompletion), e.byId("dismissCompletionCelebration") && e.byId("dismissCompletionCelebration").addEventListener("click", sxDismissCompletion), 
        completionCompare.addEventListener("click", () => openMilestoneDestination("compare")), completionExport.addEventListener("click", () => openMilestoneDestination("export")), 
        Eg.addEventListener("cancel", e => {
            e.preventDefault(), sxDismissCompletion();
        }), closeMilestone.addEventListener("click", closeMilestoneCelebration), milestoneContinue.addEventListener("click", closeMilestoneCelebration), 
        milestoneCompare.addEventListener("click", () => openMilestoneDestination("compare")), milestoneExport.addEventListener("click", () => openMilestoneDestination("export")), milestoneImport.addEventListener("click", () => openMilestoneDestination("import")), milestoneScribe.addEventListener("click", () => openMilestoneDestination("scribe")), 
        milestoneDialog.addEventListener("cancel", e => {
            e.preventDefault(), closeMilestoneCelebration();
        }), milestoneDialog.addEventListener("click", e => {
            e.target === milestoneDialog && closeMilestoneCelebration();
        });
        const jw = e.byId("outlinePayoffDialog");
        function sxCollectImportAttention(e, t = null) {
            const n = e => !t || t.has(e), i = t ? new Set([ ...t ].map(t => {
                const n = sxNodeRegistry[t] || sxNodeById(t) || (at[e] || {})[t];
                return n && n.branch || sxLookupNodeBranch(t);
            }).filter(Boolean)) : null, a = new Set([ ...cn[e] || [] ]), r = new Set([ ...ln[e] || [] ]);
            return Object.keys(vt[e] || {}).forEach(t => {
                if (!n(t) || sxIsManualSource(e, t)) return;
                a.add(t);
                const i = sxNodeRegistry[t] || sxNodeById(t) || (at[e] || {})[t], o = i && i.branch || sxLookupNodeBranch(t);
                o && r.add(o);
            }), {
                branches: [ ...r ].filter(e => !i || i.has(e)),
                nodes: [ ...a ].filter(n),
                newest: [ ...dn[e] || [] ].filter(n)
            };
        }
        function sxCollectExportTopicIds(e) {
            return new Set([ ...sxAllTopicIds(), ...Object.keys(vt[e] || {}), ...Object.keys(Qe[e] || {}), ...Object.keys(Je[e] || {}), ...Object.keys(et[e] || {}), ...Object.keys(tt[e] || {}), ...Object.keys(at[e] || {}), ...Object.values(at[e] || {}).map(e => e && e.parentId).filter(Boolean) ]);
        }
        function sxBuildProfileRecord(e, includePrivate = false) {
            // Gap 2 (2026-11-30): local saves pass includePrivate so
            // private notes + their flags survive a reload; every share
            // path uses the default (shared notes only).
            const t = sxSerializeProfileOut(e, sxCollectExportTopicIds(e), "", includePrivate);
            if (includePrivate) sxActualAttach(t, e, {mode:"local-backup"});
            return gt[e] && Object.keys(gt[e]).length && (t.loaderState = gt[e]), t;
        }
        function sxIsProfilePayload(e) {
            // App-identifier migration (2026-12-07, owner-ordered): the
            // profile payload `app` moved from "sexcapades" to "capades".
            // Accept both so old profiles keep loading; new exports write
            // "capades". Version stays 16 or 17, ratings object required.
            return e && ("sexcapades" === e.app || "capades" === e.app) && (16 === e.version || 17 === e.version) && e.ratings && "object" == typeof e.ratings;
        }
        e.byId("outlinePayoffStory") && e.byId("outlinePayoffStory").addEventListener("click", () => {
            const e = as;
            sxCloseOutlinePayoff(), e && vt[e] && sxOpenScribeChoice([ e ]);
        }), e.byId("outlinePayoffCard") && e.byId("outlinePayoffCard").addEventListener("click", () => {
            const e = as;
            sxCloseOutlinePayoff(), e && vt[e] && sxExportSyncCardPages(e);
        }), e.byId("outlinePayoffDismiss") && e.byId("outlinePayoffDismiss").addEventListener("click", sxCloseOutlinePayoff), jw.addEventListener("cancel", e => {
            e.preventDefault(), sxCloseOutlinePayoff();
        }), Hg.addEventListener("input", () => sxMarkFieldInvalid("profileDetailsNameField", "profileDetailsNameError", !1)), 
        im.addEventListener("input", sxRefreshAboutCounts), rm.addEventListener("input", sxRefreshAboutCounts), Wg.addEventListener("change", () => {
            sxMarkFieldInvalid("profileDetailsGenderField", "profileDetailsGenderError", !1), sxReadGenderSelection().length <= 3 && "Choose no more than three genders." === sm.textContent && (sm.textContent = "");
        }), Ug.addEventListener("change", () => sxMarkFieldInvalid("profileDetailsSexualityField", "profileDetailsSexualityError", !1)), 
        Kg.addEventListener("input", () => sxMarkFieldInvalid("profileDetailsAgeField", "profileDetailsAgeError", !1)), 
        e.byId("chooseProfilePhotos").onclick = () => lm.click(), lm.addEventListener("change", async e => {
            await async function(e) {
                const t = Math.max(0, 8 - Wy.length), n = [ ...e ].slice(0, t);
                if (!n.length) return void (sm.textContent = Wy.length >= 8 ? "A profile can hold up to 8 photos." : "");
                sm.textContent = `Preparing ${n.length} ${1 === n.length ? "photo" : "photos"}…`;
                let i = 0, a = 0;
                for (const t of n) try {
                    const e = await sxPrepareUploadedPhoto(t);
                    Wy.push(e), e.focusStatus && "detected" !== e.focusStatus && a++, i++;
                } catch (e) {
                    sm.textContent = e.message || "A photo could not be prepared.";
                }
                sxRenderPhotoThumbs(), i && (sm.textContent = a ? `${i} ${1 === i ? "photo" : "photos"} ready. Face auto-center was unavailable or found no face, so ${1 === a ? "the crop starts" : "those crops start"} centered.` : `${i} ${1 === i ? "photo" : "photos"} ready to save.`, 
                sxOpenPhotoCropper(Wy.length - i));
            }(e.target.files || []), e.target.value = "";
        }), cm.addEventListener("click", e => {
            const t = __sxClosestAction(e.target, "removePhoto"), n = __sxClosestAction(e.target, "movePhoto"), i = __sxClosestAction(e.target, "adjustPhoto");
            if (t) return Wy.splice(Number(t.dataset.removePhoto), 1), sxRenderPhotoThumbs(), void (sm.textContent = "Photo removed. Save changes to keep this update.");
            if (n) {
                const e = Number(n.dataset.movePhoto), t = e + Number(n.dataset.photoStep);
                if (e >= 0 && t >= 0 && e < Wy.length && t < Wy.length) {
                    const [n] = Wy.splice(e, 1);
                    Wy.splice(t, 0, n), sxRenderPhotoThumbs(), sm.textContent = `Photo moved to position ${t + 1}. The first photo is used in the center node.`;
                }
                return;
            }
            i && sxOpenPhotoCropper(Number(i.dataset.adjustPhoto));
        }), e.all("[data-get-ratings-list]").forEach(e => e.addEventListener("click", () => {
            sxOutlineSortMode = "popularity";
        })), e.all("[data-profile-details-converter]").forEach(n => n.addEventListener("click", () => {
            const kind = n.dataset.profileDetailsConverter, mode = n.dataset.converterMode || "auto";
            jY = ({ outline: "Hot list", kinktest: "KinkTest import", bdsmtest: "BDSMtest import", checklist: "Yes/No/Maybe checklist", fetlife: "FetLife import" })[kind] || "import", Vy = id => "outline" === kind ? sxOpenHotList(id) : sxOpenResultConverter(kind, mode, id), sxSaveProfileDetails();
        })), Hg.addEventListener("keydown", e => {
            "Enter" === e.key && (e.preventDefault(), sxSaveProfileDetails());
        }), e.byId("closeProfileImport") && (e.byId("closeProfileImport").onclick = () => sxCloseModalDialog(Sg)), Sg.addEventListener("click", e => {
            e.target === Sg && sxCloseModalDialog(Sg);
        }), e.all("[data-import-converter]").forEach(e => e.addEventListener("click", () => {
            const t = e.dataset.importConverter, sxOrigin = sxLoadOriginId && vt[sxLoadOriginId] ? sxLoadOriginId : null;
            sxCloseModalDialog(Sg);
            const n = e.dataset.converterMode || "auto";
            // Caller-tab routing keys ONLY on a recorded origin
            // (sxLoadOriginId, from a tab's Load menu). Mere
            // active-profile presence is never a target here: a
            // first import started from this dialog while a profile
            // is active must still reach the load-into chooser, not
            // land silently in the active profile (2026-10-30 ruling,
            // first-import prompt rule).
            sxOrigin ? sxOpenResultConverter(t, n, sxOrigin) : Mt && vt[Mt] ? sxOpenResultConverter(t, n) : (sxOpenProfileDetails(null), Vy = id => sxOpenResultConverter(t, n, id));
        }));
