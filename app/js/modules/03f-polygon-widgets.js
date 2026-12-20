        /* Hot List / hypermap widget popup: canonical widget host
           (2026-12-16). One renderer for every declared shape; the
           dialog chrome (title, description, Clear, Done) stays. */
        window.sxOpenHotListWidgetPopup = function(topicId, profileId, root) {
            const dlg = root || e.byId("hotListWidgetDialog");
            if (!dlg || !topicId) return;
            let pId = profileId || sxActiveProfileId();
            const freshPid = () => (profileId && profileId !== Et) ? profileId : sxActiveProfileId();
            const item = sxNodeRegistry[topicId] || sxNodeById(topicId) || {};
            const pick = (id, sel) => root ? (dlg.matches && dlg.matches(sel) ? dlg : dlg.querySelector(sel)) : e.byId(id);
            const titleEl = pick("hotListWidgetTitle", ".outline-inline-title");
            const descEl = pick("hotListWidgetDesc", ".outline-inline-desc");
            const stage = pick("hotListWidgetStage", ".outline-canonical-host");
            const clearBtn = pick("hotListWidgetClear", ".outline-inline-clear");
            const closeBtn = pick("closeHotListWidgetBtn", ".outline-inline-close");
            const doneBtn = pick("doneHotListWidgetBtn", ".outline-inline-done");
            if (!stage) return;
            titleEl && (titleEl.textContent = item.label || item.name || topicId);
            descEl && (descEl.textContent = sxPlacardAboutText(item));
            const mount = () => window.SX.sxMountCanonicalWidget(stage, topicId, freshPid(), {
                hideTitle: true,
                onRelease: () => { sxRequestMapPaint(); }
            });
            mount();
            if (root) root.__sxRedraw = mount;
            if (clearBtn && !clearBtn.__sxCanonicalClear) {
                clearBtn.__sxCanonicalClear = true;
                clearBtn.addEventListener("click", () => {
                    const tid = stage.__sxCanonical && stage.__sxCanonical.topicId;
                    if (!tid) return;
                    window.SX.sxClearCanonicalTopic(tid, freshPid());
                    window.SX.sxMountCanonicalWidget(stage, tid, freshPid(), { hideTitle: true });
                    sxRequestMapPaint();
                });
            }
            const close = () => { if (dlg.close) dlg.close(); else dlg.hidden = true; };
            if (closeBtn && !closeBtn.__sxCanonicalClose) { closeBtn.__sxCanonicalClose = true; closeBtn.addEventListener("click", close); }
            if (doneBtn && !doneBtn.__sxCanonicalClose) { doneBtn.__sxCanonicalClose = true; doneBtn.addEventListener("click", close); }
            if (!root && dlg.showModal && !dlg.open) dlg.showModal();
        };
