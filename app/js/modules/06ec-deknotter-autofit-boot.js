        }, window.SX.SEXCAPADES_LAYOUT_API.anneal=window.SX.SEXCAPADES_LAYOUT_API.deknotter, Cn.classList.toggle("is-static", Boolean(mn.staticMap)), sxRenderProfileTabs();
        window.SX.sexcapades = {
            // yx arrives with the importer pack (A2); a getter keeps
            // this published surface live instead of capturing the
            // bridge sentinel.
            get ProfileIO() { return yx && yx.__sxPackStub ? undefined : yx; },
            profilePayload: function(e) {
                /* Sync once the importer pack is in; before that, queue
                   behind the pack load and return a promise for the
                   same payload instead of failing on the stub. */
                if (yx && !yx.__sxPackStub) return yx.serialize("profile", { person: e });
                return window.SX.sxLoadImporters().then(function() {
                    return yx.serialize("profile", { person: e });
                });
            },
            importPayload: sxMergeAsProfile,
            importSharedPayload: sxMergeAsShared,
            fullProfileDataNodeIds: sxCollectExportTopicIds,
            getActiveProfileId: function() {
                return Mt;
            }
        };

        if (window.SX.SX_HEADLESS) {
            document.documentElement.classList.remove("route-listview-pending");
            console.log("[Sexcapades] Headless test mode active — skipping interactive map boot.");
            return;
        }

        "function" == typeof sxInstallHypermapLaunchConsumer && sxInstallHypermapLaunchConsumer();

        bS ? (sxFollowMapRoute(), document.documentElement.classList.remove("route-listview-pending"),
        t.setTimeout(sxImportShareHash, 0)) : yS ? (function() {
            try {
                const e = sxListRouteHash();
                window.SX.SEXCAPADES_START_ROUTE = "", e ? !rS && (rS = !0, sxOpenHotList(Mt && vt[Mt] ? Mt : Et)) : rS = !1;
            } finally {
                // A throw inside the list open used to skip this and leave
                // the whole page visibility:hidden, including the list.
                if (!window.SX.SX_PENDING_OUTLINE_BOOT) {
                    document.documentElement.classList.remove("route-listview-pending");
                } else {
                    SexcapadesRuntime.TimerManager.setTimeout(() => {
                        if (window.SX.SX_PENDING_OUTLINE_BOOT) {
                            window.SX.SX_REBUILD_OUTLINE && window.SX.SX_REBUILD_OUTLINE();
                            document.documentElement.classList.remove("route-listview-pending");
                        }
                    }, 3000);
                }
            }
        }(), t.setTimeout(sxImportShareHash, 0)) : vS ? (sxFollowImportRoute(),
        document.documentElement.classList.remove("route-listview-pending"), t.setTimeout(sxImportShareHash, 0)) : (async () => {
            sxImportShareHash(), sxShowCompareRoute(), document.documentElement.classList.remove("route-listview-pending");
            if (Do.open) {
                sxCloseHotList(), sxFollowImportRoute();
            } else {
                let warmRestored = false;
                try {
                    warmRestored = await window.SexcapadesEngine?.Map?.tryRestoreWarmBoot?.();
                } catch (_) { window.SX.sxErrLog("06e-kinktest-routes:1071", _); }
                if (warmRestored) {
                    window.SX.SX_WARM_BOOT_RESTORED = true;
                    try { sxApplyMapFit(); } catch (_) { window.SX.sxErrLog("06e-kinktest-routes:1074", _); }
                    sxFollowImportRoute();
                } else {
                    // Delegated to bootSkin: bootSkin in skin-loader fetches the active/default
                    // skin JSON (sexcapades.json or the target domain's skin) and executes the
                    // single authoritative initial render with its baked layout.
                    sxFollowImportRoute();
                    t.setTimeout(() => {
                        if (!window.SX.SX_ACTIVE_SKIN && (!In || In.childNodes.length === 0)) {
                            sxRequestMapPaint({ animate: !1 });
                            sxApplyMapFit();
                        }
                    }, 2000);
                }
            }
        })();

        window.Sexcapades2xProfiles = {
            getAll: function() {
                const e = {};
                try {
                    Object.keys(vt).forEach(t => {
                        vt[t] && (e[t] = this.exportFullProfile(t));
                    });
                } catch (e) { window.SX.sxErrLog("profile-export", e); }
                return e;
            },
            getIds: function() {
                try {
                    return Object.keys(vt);
                } catch (e) {
                    return [];
                }
            },
            has: function(e) {
                try {
                    return !!vt[e];
                } catch (e) {
                    return !1;
                }
            },
            activate: function(e) {
                try {
                    if (!e || !vt[e]) return !1;
                    if (typeof sxLoadProfileMap === "function") sxLoadProfileMap(e);
                    else if (typeof sxActivateProfile === "function") sxActivateProfile(e);
                    return !0;
                } catch (err) {
                    window.SX.sxErrLog("profile-activate", err);
                    return !1;
                }
            },
            getActiveId: function() {
                return Mt || null;
            },
            isDirty: function(e) {
                try {
                    return !(void 0 === yt || !yt[e]);
                } catch (e) {
                    return !1;
                }
            },
            isSample: function(e) {
                try {
                    return !0 === sampleProfileFlags[e];
                } catch (e) {
                    return !1;
                }
            },
            getDraftRatings: function(e) {
                try {
                    const t = e || Mt;
                    return cloneProfileData(draftRatings[t] || yt[t] && vt[t] || {}) || {};
                } catch (e) {
                    return {};
                }
            },
            setDraftRatings: function(e, t) {
                try {
                    if (!e || !vt[e] || !t || "object" != typeof t || Array.isArray(t)) return !1;
                    const n = {};
                    Object.entries(t).forEach(([e, t]) => {
                        if (!Ke.has(e) && !isCatId(e) && !isSubId(e)) return;
                        if (Number.isFinite(Number(t))) n[e] = Math.max(-100, Math.min(100, Number(t))); else if (t && "object" == typeof t) {
                            const i = {};
                            [ "give", "receive" ].forEach(e => {
                                Object.prototype.hasOwnProperty.call(t, e) && Number.isFinite(Number(t[e])) && (i[e] = Math.max(-100, Math.min(100, Number(t[e]))));
                            }), Object.keys(i).length && (n[e] = i);
                        }
                    }), vt[e] = n, sxTouchProfile(e), e === Mt && (sxRequestMapPaint({
                        animate: !1,
                        forceRepaint: !0
                    }), sxApplyMapFit());
                    return !0;
                } catch (e) {
                    return !1;
                }
            },
            clearDraftRatings: function(e) {
                try {
                    const n = e || Mt;
                    return n && (delete draftRatings[n], draftSaveTimers[n] && (t.clear(draftSaveTimers[n]), delete draftSaveTimers[n])), 
                    !0;
                } catch (e) {
                    return !1;
                }
            },
            exportFullProfile: function(e) {
                try {
                    // Gap 2 (2026-11-30): local save ("remember profiles")
                    // keeps private notes + their flags, so a reload
                    // restores them. Shares use the default (shared only).
                    return vt[e] ? cloneProfileData(sxBuildProfileRecord(e, true)) : null;
                } catch (e) {
                    return null;
                }
            },
            markSaved: function(e) {
                try {
                    return e && vt[e] && (sxClearProfileDirty(e), !0);
                } catch (e) {
                    return !1;
                }
            },
            importData: function sxImportData(e, t, opts) {
                if (!window.SX.sxPackLoaded("importers")) {
                    return window.SX.sxLoadImporters().then(function() {
                        return sxImportData(e, t, opts);
                    }).catch(function(err) {
                        window.SX.sxErrLog("profile-import-pack-load", err);
                        return false;
                    });
                }
                try {
                    if (!t || "object" != typeof t || Array.isArray(t)) return !1;
                    let n = cloneProfileData(t);
                    const i = n && n.ratings && "object" == typeof n.ratings, a = n && ("sexcapades" === n.app || "capades" === n.app);
                    if (!a) n = i ? Object.assign({
                        app: "capades",
                        version: 16,
                        profileName: wt[e] || String(e || "Imported profile").replace(/^profile-/, "") || "Imported profile"
                    }, n) : {
                        app: "capades",
                        version: 16,
                        profileName: wt[e] || String(e || "Imported profile").replace(/^profile-/, "") || "Imported profile",
                        ratings: n
                    };
                    const rememberedName = String(wt[e] || "").trim();
                    (!n.profileName || /^unknown$/i.test(String(n.profileName).trim())) && (n.profileName = rememberedName && !/^unknown$/i.test(rememberedName) ? rememberedName : "Untitled profile"), n.version = 16, n.app = "capades";
                    // Same-ID dedupe (2026-12-16): if this identity is
                    // already loaded on its map, ingest selects that
                    // record and returns it. It is NOT a throwaway
                    // import, so the re-key move below must not move
                    // or clobber it under the stored id.
                    const sxPreExistingId = "function" == typeof sxFindProfileByUuid && n.identity && n.identity.id
                        ? sxFindProfileByUuid(n.identity.id, { skin: n.skin || window.SX.SX_ACTIVE_SKIN || "sexcapades" })
                        : "function" == typeof sxFindProfileByUuid && n.profileUuid
                            ? sxFindProfileByUuid(n.profileUuid, { skin: n.skin || window.SX.SX_ACTIVE_SKIN || "sexcapades" })
                            : null;
                    const r = sxMergeAsProfile(n, {
                        quiet: !0,
                        autoSelect: opts && opts.autoSelect,
                        rememberRestore: Boolean(opts && opts.rememberRestore)
                    }), o = sxPreExistingId && r === sxPreExistingId ? r : e || r;
                    if (o !== r) {
                        const t = Mt === r, n = It === r;
                        // F1: the re-key move carries EVERY list on the
                        // canonical list (this now includes the
                        // per-profile colors, tn). droppedKeyRecords
                        // rides along as an import-path extra: it was
                        // produced by the import that just ran under
                        // the throwaway id.
                        SX_PROFILE_FIELDS.forEach(e => {
                            Object.prototype.hasOwnProperty.call(e, r) ? e[o] = e[r] : delete e[o], Reflect.deleteProperty(e, r);
                        }), Object.prototype.hasOwnProperty.call(droppedKeyRecords, r) ? (droppedKeyRecords[o] = droppedKeyRecords[r], Reflect.deleteProperty(droppedKeyRecords, r)) : delete droppedKeyRecords[o], (t || (opts && opts.autoSelect)) && (Mt = o), (n || (opts && opts.autoSelect)) && (It = o);
                    }
                    return sxClearProfileDirty(o), sxRenderProfileTabs(), (Mt === o || (opts && opts.autoSelect)) && (Mt = o, It = o, sxRequestMapPaint({
                        animate: !1,
                        forceRepaint: !0
                    }), sxApplyMapFit()), o;
                } catch (e) {
                    // Fix 1, item 1: importData used to swallow its own
                    // failure and return false, so the restore callers'
                    // catch blocks never fired. Log it here; the
                    // return contract (false on failure) is unchanged.
                    window.SX.sxErrLog("profile-import", e);
                    return !1;
                }
            }
        };

        if (window.SexcapadesEngine && window.SexcapadesEngine.Profiles) {
            window.SexcapadesEngine.Profiles.io = window.SX.sexcapades;
            window.SexcapadesEngine.Profiles.manager = window.Sexcapades2xProfiles;
        }
    }();

    }();
});
