/* ================================================================
   10h12-sentinel-arrange.js — author drag-arrange secret mode
   (Jason, 2026-12-21): pseudo-secret like the layout editor
   (Ctrl+Shift+L there, Ctrl+Shift+A here for Arrange), and
   deliberately NOT documented for users. Jason drags session
   room panels by their handle, they snap left / full / right,
   the layout is remembered on this device, and Export gives
   him layout JSON to hand back so it can be cemented below as
   the shipped default for everyone. Host or audience either
   way — it only rearranges this device's room surface.
   Loaded before 10h in the bundle; required directly under Node
   for the pure layout helpers.
   ================================================================ */
(function () {
    "use strict";

    var STORAGE_KEY = "sxRoomArrangeLayoutV1";

    /* Cemented shipped default: paste an exported layout's
       panels array here and every device without its own saved
       layout gets Jason's arrangement. Empty = the built-in
       packed two-column flow, unchanged. */
    var DEFAULT_LAYOUT = { version: 1, panels: [] };

    var FULL_IDS = {
        "host-room-controls": 1, "audience-room-controls": 1,
        "subgroup-room-controls": 1, "topic-widget": 1,
        "floor": 1, "pulse-pair": 1, "identity": 1,
        "talk-about": 1
    };

    function slug(text) {
        return String(text || "").toLowerCase()
            .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
            .slice(0, 48) || "panel";
    }

    /* Stable panel id from what the panel is, not where it sits,
       so a saved layout survives re-renders and role changes. */
    function panelId(el, seen) {
        var id = null;
        var summary = el.querySelector ? el.querySelector(":scope > summary") : null;
        var summaryText = summary ? summary.textContent : "";
        if (el.hasAttribute && el.hasAttribute("data-room-audience-controls")) id = "audience-room-controls";
        else if (el.hasAttribute && el.hasAttribute("data-room-details")) id = "audience-room-controls";
        else if (el.hasAttribute && el.hasAttribute("data-room-host-live-strip")) id = "host-room-controls";
        else if (el.hasAttribute && el.hasAttribute("data-room-subgroup-live-strip")) id = "subgroup-room-controls";
        else if (el.hasAttribute && el.hasAttribute("data-room-widget-disclosure")) id = "topic-widget";
        else if (el.hasAttribute && el.hasAttribute("data-room-floor-panel")) id = "floor";
        else if (el.classList && el.classList.contains("sx-pulse-pair")) id = "pulse-pair";
        else if (el.hasAttribute && el.hasAttribute("data-room-talk-about")) id = "talk-about";
        else if (el.hasAttribute && el.hasAttribute("data-room-tabletop")) id = "tabletop";
        else if (el.hasAttribute && el.hasAttribute("data-room-identity")) id = "identity";
        if (!id && el.attributes) {
            for (var i = 0; i < el.attributes.length; i++) {
                var name = el.attributes[i].name;
                if (name.indexOf("data-room-") === 0) { id = slug(name.slice(10)); break; }
            }
        }
        if (!id) id = slug(summaryText ||
            (el.querySelector && el.querySelector("strong,h3,h4")
                ? el.querySelector("strong,h3,h4").textContent : "") ||
            el.className || el.tagName);
        if (seen) {
            var base = id, n = 2;
            while (seen[id]) id = base + "-" + (n++);
            seen[id] = 1;
        }
        return id;
    }

    function panelLabel(el, id) {
        var summary = el.querySelector ? el.querySelector(":scope > summary") : null;
        var text = summary ? summary.textContent.replace(/\s+/g, " ").trim() : "";
        return text || id.replace(/-/g, " ");
    }

    function cleanLayout(raw) {
        if (!raw || !Array.isArray(raw.panels)) return null;
        var panels = [], seen = {};
        raw.panels.forEach(function (p) {
            if (!p || typeof p.id !== "string" || seen[p.id]) return;
            seen[p.id] = 1;
            panels.push({
                id: p.id,
                label: typeof p.label === "string" ? p.label : p.id,
                col: p.col === 1 || p.col === 2 ? p.col : 0
            });
        });
        return (panels.length || raw.nested) ? { version: 1, panels: panels, nested: raw.nested || null } : null;
    }

    /* Pure merge: saved order/columns first, panels the layout
       does not know keep their natural place after, in DOM
       order. Returns [{id, col}] in display order. */
    function mergeLayout(layout, domIds) {
        var byId = {};
        (layout && layout.panels || []).forEach(function (p) { byId[p.id] = p; });
        var out = [], placed = {};
        (layout && layout.panels || []).forEach(function (p) {
            if (domIds.indexOf(p.id) >= 0 && !placed[p.id]) {
                placed[p.id] = 1;
                out.push({ id: p.id, col: p.col });
            }
        });
        domIds.forEach(function (id) {
            if (!placed[id]) {
                placed[id] = 1;
                out.push({ id: id, col: byId[id] ? byId[id].col : (FULL_IDS[id] ? 0 : 1) });
            }
        });
        return out;
    }

    var api = {
        STORAGE_KEY: STORAGE_KEY,
        DEFAULT_LAYOUT: DEFAULT_LAYOUT,
        panelId: panelId,
        cleanLayout: cleanLayout,
        mergeLayout: mergeLayout
    };
    if (typeof window !== "undefined") window.__SX_SENTINEL_ARRANGE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_ARRANGE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    if (typeof document === "undefined") return;

    var arranging = false;

    function store() {
        try {
            var rt = window.SexcapadesRuntime;
            if (rt && rt.Storage && rt.Storage.local) return rt.Storage.local;
        } catch (e) { /* raw storage: fall through to localStorage when runtime absent */ }
        return {
            get: function (k) { return window.localStorage.getItem(k); },
            set: function (k, v) { window.localStorage.setItem(k, v); },
            remove: function (k) { window.localStorage.removeItem(k); }
        };
    }

    function savedLayout() {
        try { return cleanLayout(JSON.parse(store().get(STORAGE_KEY) || "null")); }
        catch (e) { return null; }
    }

    function liveEl() {
        var live = document.querySelector("#sxSentinelRoom [data-room-live]");
        return live && !live.hidden ? live : null;
    }

    function panels(live) {
        var seen = {}, out = [];
        Array.prototype.forEach.call(live.children, function (el) {
            if (el.hasAttribute("data-arrange-bar")) return;
            var id = panelId(el, seen);
            el.setAttribute("data-arrange-id", id);
            out.push(el);
        });
        return out;
    }

    function currentLayout(live) {
        return {
            version: 1,
            panels: panels(live).map(function (el) {
                return {
                    id: el.getAttribute("data-arrange-id"),
                    label: panelLabel(el, el.getAttribute("data-arrange-id")),
                    col: Number(el.getAttribute("data-arrange-col") || 0)
                };
            })
        };
    }

    function save(live) {
        var layout = currentLayout(live);
        /* Keep panels not on this surface (other role) in the
           saved layout so cementing one export covers both. */
        var old = savedLayout();
        if (old) {
            var have = {};
            layout.panels.forEach(function (p) { have[p.id] = 1; });
            old.panels.forEach(function (p) {
                if (!have[p.id]) layout.panels.push(p);
            });
        }
        try { store().set(STORAGE_KEY, JSON.stringify(layout)); } catch (e) { /* private mode */ }
        return layout;
    }

    function apply(live) {
        if (!live) return;
        var els = panels(live);
        var layout = savedLayout() || cleanLayout(DEFAULT_LAYOUT);
        if (layout || arranging) {
            var merged = mergeLayout(layout, els.map(function (el) {
                return el.getAttribute("data-arrange-id");
            }));
            var byId = {};
            els.forEach(function (el) { byId[el.getAttribute("data-arrange-id")] = el; });
            merged.forEach(function (p) {
                var el = byId[p.id];
                el.setAttribute("data-arrange-col", String(p.col));
                live.appendChild(el);
            });
            live.classList.add("sx-arranged");
        } else {
            live.classList.remove("sx-arranged");
        }
        applyNested();
        if (arranging) decorate(live);
    }
    /* Nested arrange (Jason, 2026-12-21): outer panels were
       wrong granularity — items INSIDE panels/drawers drag too,
       reordering within their own container. Saved per
       container in the same layout JSON (nested map). */
    function nestedContainers() {
        var out = [];
        document.querySelectorAll(
            "#sxSentinelRoom [data-room-live] details, " +
            "#sxSentinelRoom [data-room-live] section, " +
            "#sxSentinelRoom .sentinel-disclosure, " +
            ".respond-drawer [data-room-respond-forms], " +
            ".respond-drawer .sentinel-disclosure, " +
            ".respond-drawer details, .respond-drawer section, " +
            "#gwGuideDrawerPanel, #gwDrawerPanel, " +
            "#gwGuideDrawerPanel details, #gwDrawerPanel details").forEach(function (c) {
            if (c.children && c.children.length > 1) out.push(c);
        });
        return out;
    }
    function nestedItems(container) {
        var seen = {}, out = [];
        Array.prototype.forEach.call(container.children, function (el) {
            if (el.hasAttribute("data-arrange-bar") ||
                el.hasAttribute("data-arrange-handle") ||
                el.tagName === "SUMMARY" || el.hidden) return;
            var id = panelId(el, seen);
            el.setAttribute("data-arrange-nested-id", id);
            out.push(el);
        });
        return out;
    }
    function containerKey(c) {
        return c.id || c.getAttribute("data-arrange-id") ||
            panelId(c, null);
    }
    function applyNested() {
        var layout = savedLayout();
        if (!layout || !layout.nested) return;
        nestedContainers().forEach(function (c) {
            var order = layout.nested[containerKey(c)];
            if (!order) return;
            var items = nestedItems(c), byId = {};
            items.forEach(function (el) {
                byId[el.getAttribute("data-arrange-nested-id")] = el; });
            order.forEach(function (id) {
                if (byId[id]) c.appendChild(byId[id]); });
            items.forEach(function (el) {
                if (order.indexOf(el.getAttribute(
                    "data-arrange-nested-id")) < 0) c.appendChild(el); });
        });
    }
    function saveNested() {
        var layout = savedLayout() || { version: 1, panels: [] };
        layout.nested = layout.nested || {};
        nestedContainers().forEach(function (c) {
            layout.nested[containerKey(c)] = nestedItems(c).map(
                function (el) {
                    return el.getAttribute("data-arrange-nested-id"); });
        });
        try { store().set(STORAGE_KEY, JSON.stringify(layout)); }
        catch (e) { /* private mode */ }
    }
    function decorateNested() {
        nestedContainers().forEach(function (c) {
            nestedItems(c).forEach(function (el) {
                if (el.querySelector(
                    ":scope > [data-arrange-nested-handle]")) return;
                var h = document.createElement("button");
                h.type = "button";
                h.className = "sx-arrange-handle sx-arrange-nested-handle";
                h.setAttribute("data-arrange-nested-handle", "");
                h.setAttribute("data-ui-tooltip",
                    "Drag to reorder inside this panel.");
                h.textContent = "\u283f Drag: " + panelLabel(el,
                    el.getAttribute("data-arrange-nested-id"));
                el.insertBefore(h, el.firstChild);
            });
        });
    }

    function decorate(live) {
        decorateNested();
        panels(live).forEach(function (el) {
            if (el.querySelector(":scope > [data-arrange-handle]")) return;
            var handle = document.createElement("button");
            handle.type = "button";
            handle.className = "sx-arrange-handle";
            handle.setAttribute("data-arrange-handle", "");
            handle.setAttribute("data-ui-tooltip",
                "Drag to move this panel. Drop on the left or right " +
                "for a half-width column, center for full width. " +
                "Arrow keys work too.");
            handle.textContent = "⠿ " + panelLabel(el, el.getAttribute("data-arrange-id"));
            el.insertBefore(handle, el.firstChild);
        });
        if (!live.querySelector("[data-arrange-bar]")) {
            var bar = document.createElement("div");
            bar.className = "sx-arrange-bar";
            bar.setAttribute("data-arrange-bar", "");
            bar.innerHTML =
                "<strong>Arrange room</strong>" +
                "<span>Drag panels by their handle. Left / center / " +
                "right sets half / full / half width. Saved on this " +
                "device; export to cement it for everyone.</span>" +
                '<button type="button" class="action-btn" data-arrange-export>Export layout</button>' +
                '<button type="button" class="action-btn" data-arrange-reset>Reset</button>' +
                '<button type="button" class="action-btn" data-arrange-done>Done</button>' +
                '<textarea data-arrange-json rows="6" hidden readonly ' +
                'aria-label="Exported room layout JSON"></textarea>' +
                '<span data-arrange-note role="status"></span>';
            live.insertBefore(bar, live.firstChild);
            decorateNested();
            bar.addEventListener("click", function (ev) {
                if (ev.target.closest("[data-arrange-done]")) setArranging(false);
                else if (ev.target.closest("[data-arrange-reset]")) reset(live);
                else if (ev.target.closest("[data-arrange-export]")) exportLayout(live);
            });
        }
    }

    function undecorate(live) {
        document.querySelectorAll("[data-arrange-handle],[data-arrange-nested-handle],[data-arrange-bar]")
            .forEach(function (el) { el.remove(); });
    }

    function reset(live) {
        try { store().remove(STORAGE_KEY); } catch (e) { /* ignore */ }
        undecorate(live);
        apply(live);
        decorate(live);
        note(live, "Reset to the shipped layout on this device.");
    }

    function note(live, text) {
        var el = live.querySelector("[data-arrange-note]");
        if (el) el.textContent = text;
    }

    function exportLayout(live) {
        var layout = save(live);
        var json = JSON.stringify(layout, null, 2);
        var box = live.querySelector("[data-arrange-json]");
        if (box) { box.hidden = false; box.value = json; box.select(); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(json).then(function () {
                note(live, "Layout JSON copied — hand it to Clawdia to cement.");
            }, function () {
                note(live, "Copy the layout JSON above and hand it to Clawdia to cement.");
            });
        } else {
            note(live, "Copy the layout JSON above and hand it to Clawdia to cement.");
        }
        try {
            var blob = new Blob([json], { type: "application/json" });
            var a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "room-layout.json";
            a.click();
            /* raw timer: one-shot object-URL revoke, must fire even if page hidden */ setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        } catch (e) { /* clipboard/textarea still carry it */ }
    }

    function setArranging(on) {
        var live = liveEl();
        if (!live) { arranging = false; return; }
        arranging = !!on;
        live.classList.toggle("sx-arranging", arranging);
        if (arranging) apply(live);
        else { undecorate(live); apply(live); }
    }

    /* Drag by handle: pointer capture, live reorder preview,
       column from drop x (left third / center / right third). */
    var drag = null;
    document.addEventListener("pointerdown", function (ev) {
        if (!arranging) return;
        var nhandle = ev.target.closest &&
            ev.target.closest("[data-arrange-nested-handle]");
        if (nhandle) {
            ev.preventDefault();
            drag = { el: nhandle.parentElement, nested: true,
                live: liveEl() };
            drag.el.classList.add("sx-arrange-dragging");
            if (nhandle.setPointerCapture) {
                try { nhandle.setPointerCapture(ev.pointerId); }
                catch (e) { /* ignore */ }
            }
            return;
        }
        var handle = ev.target.closest && ev.target.closest("[data-arrange-handle]");
        if (!handle) return;
        var live = liveEl();
        if (!live) return;
        ev.preventDefault();
        drag = { el: handle.parentElement, live: live };
        drag.el.classList.add("sx-arrange-dragging");
        if (handle.setPointerCapture) {
            try { handle.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        }
    });
    document.addEventListener("pointermove", function (ev) {
        if (!drag) return;
        if (drag.nested) {
            var parent = drag.el.parentElement;
            if (!parent) return;
            var sibs = nestedItems(parent).filter(function (el) {
                return el !== drag.el; });
            var beforeN = null;
            for (var j = 0; j < sibs.length; j++) {
                var rr = sibs[j].getBoundingClientRect();
                if (ev.clientY < rr.top + rr.height / 2) {
                    beforeN = sibs[j]; break; }
            }
            if (beforeN) parent.insertBefore(drag.el, beforeN);
            else parent.appendChild(drag.el);
            return;
        }
        var live = drag.live, rect = live.getBoundingClientRect();
        var ratio = rect.width ? (ev.clientX - rect.left) / rect.width : 0.5;
        drag.el.setAttribute("data-arrange-col",
            ratio < 0.38 ? "1" : ratio > 0.62 ? "2" : "0");
        var siblings = panels(live).filter(function (el) { return el !== drag.el; });
        var before = null;
        for (var i = 0; i < siblings.length; i++) {
            var r = siblings[i].getBoundingClientRect();
            if (ev.clientY < r.top + r.height / 2) { before = siblings[i]; break; }
        }
        if (before) live.insertBefore(drag.el, before);
        else live.appendChild(drag.el);
    });
    function endDrag() {
        if (!drag) return;
        drag.el.classList.remove("sx-arrange-dragging");
        if (drag.nested) saveNested(); else save(drag.live);
        note(drag.live, "Saved on this device.");
        drag = null;
    }
    document.addEventListener("pointerup", endDrag);
    document.addEventListener("pointercancel", endDrag);

    document.addEventListener("keydown", function (ev) {
        var k = (ev.key || "").toLowerCase();
        if (ev.ctrlKey && ev.shiftKey && (k === "a" || ev.code === "KeyA")) {
            if (!liveEl()) return;
            ev.preventDefault();
            setArranging(!arranging);
            return;
        }
        if (!arranging) return;
        if (ev.key === "Escape") { setArranging(false); return; }
        var handle = ev.target.closest && ev.target.closest("[data-arrange-handle]");
        if (!handle) return;
        var live = liveEl(), el = handle.parentElement;
        if (!live || !el) return;
        var col = Number(el.getAttribute("data-arrange-col") || 0);
        if (ev.key === "ArrowLeft") col = col === 2 ? 0 : 1;
        else if (ev.key === "ArrowRight") col = col === 1 ? 0 : 2;
        else if (ev.key === "ArrowUp" && el.previousElementSibling &&
                 !el.previousElementSibling.hasAttribute("data-arrange-bar")) {
            live.insertBefore(el, el.previousElementSibling);
        } else if (ev.key === "ArrowDown" && el.nextElementSibling) {
            live.insertBefore(el.nextElementSibling, el);
        } else return;
        ev.preventDefault();
        el.setAttribute("data-arrange-col", String(col));
        save(live);
        handle.focus();
    });

    api.apply = apply;
    api.toggle = function () { setArranging(!arranging); };
    api.isArranging = function () { return arranging; };
})();
