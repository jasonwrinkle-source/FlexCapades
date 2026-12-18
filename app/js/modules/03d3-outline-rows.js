        function sxBuildOutlineRow(e, t) {
            const n = document.createElement("div"), i = sxWidgetConfig(e.id, t), a = Boolean(e.expandable);
            n.className = "outline-row" + ("Imported" === e.kind ? " is-imported" : ""), n.dataset.outlineId = e.id, 
            e.parentId && (n.dataset.outlineParent = e.parentId);
            const r = document.createElement("div");
            r.className = "outline-topic-meta";
            // Question number (2026-12-12 owner order): Hot List
            // page order, same number Interview Me references.
            // Number comes from the Guided Ladder flattening — the
            // page's own order — cached per skin.
            try {
                const skinKey = (window.SX && window.SX.SX_ACTIVE_SKIN) || "";
                if (!window.__sxRowNumberCache || window.__sxRowNumberCache.skin !== skinKey) {
                    const map = {};
                    const lad = (window.SX && typeof window.SX.SX_GUIDED_LADDER === "function") ? window.SX.SX_GUIDED_LADDER() : null;
                    let n = 0;
                    ((lad && lad.phases) || []).forEach(ph => (ph.ids || []).forEach(id => { if (!(id in map)) map[id] = ++n; }));
                    window.__sxRowNumberCache = { skin: skinKey, map };
                }
                const num = window.__sxRowNumberCache.map[e.id];
                if (num) {
                    const numEl = document.createElement("span");
                    numEl.className = "outline-row-number";
                    numEl.textContent = String(num);
                    numEl.setAttribute("aria-label", `Question ${num}`);
                    r.append(numEl);
                    n.dataset.outlineNumber = String(num);
                }
            } catch (err) { /* number is a marker; never break the row */ }
            const o = sxTopicIcon(e.label, e.branch);
            r.insertAdjacentHTML("beforeend", sxPracticeIconMarkup(o));
            const s = r.querySelector(":scope>.glance-tooltip-practice-icon"), l = sxPopularityTooltipText(e);
            s && (s.dataset.popularityTooltip = l, s.tabIndex = 0, s.setAttribute("aria-hidden", "false"), 
            s.setAttribute("role", "img"), s.setAttribute("aria-label", `Popularity details for ${e.label}`));
            const c = document.createElement("div");
            c.className = "outline-topic-copy";
            const d = document.createElement("span");
            if (d.className = "outline-topic-label outline-description-trigger", d.textContent = e.label, 
            d.tabIndex = 0, d.setAttribute("role", "button"), d.setAttribute("aria-label", `${e.label}. ${a ? "Expand or collapse nested topics. " : ""}Press and hold for description.`), 
            d.dataset.outlineDescription = sxPlacardAboutText(e), a && (d.dataset.outlineExpandable = "true", 
            d.setAttribute("aria-expanded", String(Boolean(e.expanded)))), c.append(d), e.showBreadcrumb && e.branch) {
                // The grey subtitle is the topic's question (owner
                // order 2026-12-12), not the branch breadcrumb —
                // the breadcrumb rides as the subtitle's hovertip.
                const crumb = document.createElement("small");
                crumb.className = "outline-topic-crumb outline-topic-question";
                const catalog = (typeof window !== "undefined" && window.SX && window.SX.SX_SKIN_TOPICS) || null;
                const entry = Array.isArray(catalog) ? catalog.find(x => x && x.id === e.id) : null;
                const question = entry && entry.question ? String(entry.question).replace(/\s+/g, " ").trim() : "";
                crumb.textContent = question || (e.subName ? `${e.branch} › ${e.subName}` : e.branch);
                if (question) {
                    crumb.setAttribute("data-ui-tooltip", e.subName ? `${e.branch} › ${e.subName}` : e.branch);
                    crumb.setAttribute("data-tooltip-name", e.label);
                }
                c.append(crumb);
            }
            // Explicit handoff of public topic IDs only. Never copy profile state.
            const sourceMap = window.SX?.SX_ACTIVE_SKIN;
            const sourceInfo = window.__SX_SKINS?.[sourceMap];
            if (sourceInfo && !sourceInfo.isAdult && sourceInfo.prefix !== "sex" &&
                e.kind !== "Imported" && window.SX.SX_SKIN_TOPICS?.some?.(topic => topic?.id === e.id)) {
                const pathLink = document.createElement("a");
                pathLink.href = "https://capades.io/#path/" + sourceMap + "/" + encodeURIComponent(e.id);
                pathLink.target = "_blank";
                pathLink.rel = "noopener noreferrer";
                pathLink.textContent = "Start a path here ↗";
                pathLink.addEventListener("click", event => event.stopPropagation());
                c.append(pathLink);
            }
            // Mentioned status is a compact marker, not a grey
            // paragraph (2026-12-12): only topics the paste-back
            // explicitly listed as mentioned carry it.
            try {
                const pending = (typeof window !== "undefined" && window.SX && typeof window.SX.sxMapTalkPending === "function") ? window.SX.sxMapTalkPending(t) : null;
                if (pending && Array.isArray(pending.mentioned) && pending.mentioned.indexOf(e.id) >= 0) {
                    const chip = document.createElement("span");
                    chip.className = "outline-mentioned-chip";
                    chip.textContent = "Mentioned";
                    chip.setAttribute("data-ui-tooltip", "Mentioned in the talk, not yet rated — it came up, but no position was expressed, so it waits for a hand rating.");
                    chip.setAttribute("data-tooltip-name", e.label);
                    chip.tabIndex = 0;
                    c.append(chip);
                }
            } catch (err) { /* marker only; never break the row */ }
            if ("Imported" === e.kind) {
                const e = document.createElement("small");
                e.className = "outline-imported-note", e.textContent = "added topic", c.append(e);
            }
            r.append(c);
            const u = document.createElement("span");
            u.className = "outline-marks", [ "favorite", "notinterested", "limit" ].forEach(t => {
                const m = sxMarkLabel(t);
                if (!m) return;
                const a = document.createElement("button");
                a.type = "button", a.className = "outline-mark", a.dataset.outlineMark = t, a.textContent = m.symbol,
                a.title = m.tooltip, a.setAttribute("aria-label", `${m.tooltip}: ${e.label}`), a.setAttribute("aria-pressed", "false"),
                u.append(a);
            }), [ "fantasy", "tried" ].forEach(t => {
                const m = sxMarkLabel(t);
                if (!m) return;
                const a = document.createElement("button");
                a.type = "button", a.className = "outline-mark", a.dataset.outlineFlag = t, a.textContent = m.symbol,
                a.title = m.tooltip, a.setAttribute("aria-label", `${m.tooltip}: ${e.label}`), a.setAttribute("aria-pressed", "false"),
                u.append(a);
            });
            const p = document.createElement("button");
            p.type = "button", p.className = "outline-mark", p.dataset.outlineNote = "", p.dataset.hasNote = "false", 
            p.textContent = "📝", p.title = "Add or edit note", p.setAttribute("aria-label", `Add or edit note: ${e.label}`), 
            p.setAttribute("aria-expanded", "false"), u.append(p), r.append(u), n.append(r);
            const h = document.createElement("div");
            h.className = "outline-rating-group";
            /* Hot List rating form is the canonical widget, compact
               (2026-12-16): same renderer as placard/Sentinel/library
               for every shape. Row head already names the topic. */
            const canonicalHost = document.createElement("div");
            canonicalHost.className = "outline-canonical-host";
            h.append(canonicalHost);
            n.__sxCanonicalHost = canonicalHost;
            n.__sxCanonicalTopic = e.id;
            window.SX.sxMountCanonicalWidget(canonicalHost, e.id, t, {
                compact: true,
                onRelease: () => { sxSyncOutlineRow(n); }
            });
            n.append(h);
            const g = document.createElement("label");
            g.className = "outline-note-editor", g.hidden = !0;
            const m = document.createElement("span");
            m.textContent = `Note about ${e.label}`;
            const f = document.createElement("textarea");
            f.rows = 2, f.maxLength = 255, f.title = "Notes are limited to 255 characters", f.dataset.outlineNoteInput = "", f.placeholder = "Add context, preferences, or anything you want to remember…";
            // Gap 2 (2026-11-30): share toggle, unchecked (private) by
            // default. Sharing is per string (privacy fix 2026-12-11);
            // this editor joins the topic's strings, so the toggle is
            // the explicit whole-topic choice and reads checked only
            // when every string on the topic is shared.
            const sh = document.createElement("span");
            sh.className = "outline-note-share";
            const cb = document.createElement("input");
            cb.type = "checkbox", cb.checked = !1, cb.dataset.outlineNoteShared = "", cb.setAttribute("aria-label", "Share notes on this topic"), cb.title = "Share every note on this topic (off keeps them private on this device)";
            const cl = document.createElement("span");
            cl.textContent = "Share notes on this topic";
            sh.append(cb, cl);
            return g.append(m, f, sh), n.append(g), sxSyncOutlineRow(n), n;
        }
