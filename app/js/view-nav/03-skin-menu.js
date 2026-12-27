/* ---- module: skin-menu (Flexcapades prototype) ---- */
/* The skin picker opens from the brand title: a single click on the
   *capades name drops the menu down (double click opens About instead),
   so the Flexcapades engine can be tried on without a subdomain or a
   new domain. All skins load for real via window.FlexcapadesSkins
   (app/js/skin-loader.js) — picking a skin swaps its taxonomy in and
   re-renders the map; picking Sexcapades restores the kink map.
   Shift+Click is GONE too (2026-11-24, Jason's word): no hidden
   trigger opens the picker — tap opens it, double-tap opens About.
   Triple-click is GONE:
   counting taps fought the title's own About button and is removed
   entirely — no tap counting anywhere in this module. The long-press
   hold is GONE too (2026-11-24, Jason's word): the picker already
   opens on a tap, so there is no need for a hold to summon it. No
   visible button, hint, or icon for the picker beyond the title
   itself. Menu closes on item select, outside tap, or Escape. */
window.SX.sxInit(function () {
(function () {
  function boot() {
  var header = document.querySelector("header.intro");
  var menu = document.getElementById("skinMenu");
  var note = document.getElementById("skinNote");
  if (!header || !menu) return;
  if (typeof window.SX.SX_RENDER_SKIN_MENU === "function") {
    window.SX.SX_RENDER_SKIN_MENU(menu, window.SX.SX_ACTIVE_SKIN);
  }

  var noteTimer = null;

  function menuOpen() { return !menu.hidden; }

  /* Big-questions flyout (Jason, 2026-12-27): on hover-capable fine
     pointers the questions float in a card beside the Picker so rows
     never move while scanning; touch expands them inline instead
     (first tap reveals, second tap opens — see the click handler). */
  function fineHover() {
    try {
      return window.matchMedia("(hover:hover) and (pointer:fine)").matches;
    } catch (e) { return false; }
  }
  var flyout = document.createElement("div");
  flyout.className = "skin-questions-flyout";
  flyout.id = "skinQuestionsFlyout";
  flyout.setAttribute("role", "tooltip");
  flyout.hidden = true;
  document.body.appendChild(flyout);
  var flyoutTimer = null;
  var flyoutFor = null;
  function hideFlyout() {
    if (flyoutTimer) { clearTimeout(flyoutTimer); flyoutTimer = null; }
    flyoutFor = null;
    flyout.hidden = true;
  }
  function showFlyout(item) {
    if (!fineHover() || !menuOpen() || !item) return;
    if (item.closest && item.closest("[hidden]")) return;
    var qs = item.querySelectorAll(".skin-question");
    if (!qs.length) { hideFlyout(); return; }
    flyoutFor = item;
    flyout.textContent = "";
    var name = document.createElement("span");
    name.className = "skin-flyout-name";
    name.textContent = skinName(item);
    flyout.appendChild(name);
    qs.forEach(function (q) {
      var s = document.createElement("span");
      s.className = "skin-question";
      s.textContent = q.textContent;
      flyout.appendChild(s);
    });
    item.setAttribute("aria-describedby", flyout.id);
    flyout.hidden = false;
    var mr = menu.getBoundingClientRect();
    var ir = item.getBoundingClientRect();
    var fw = flyout.offsetWidth, fh = flyout.offsetHeight;
    var left = mr.right + 8;
    if (left + fw > window.innerWidth - 8) left = mr.left - fw - 8;
    if (left < 8) left = Math.max(8, window.innerWidth - fw - 8);
    var top = Math.max(8, Math.min(ir.top, window.innerHeight - fh - 8));
    flyout.style.left = left + "px";
    flyout.style.top = top + "px";
  }
  function queueFlyout(item) {
    if (flyoutFor === item && !flyout.hidden) return;
    if (flyoutTimer) clearTimeout(flyoutTimer);
    flyoutTimer = SexcapadesRuntime.TimerManager.setTimeout(function () {
      flyoutTimer = null;
      showFlyout(item);
    }, 180);
  }
  menu.addEventListener("mouseover", function (ev) {
    var it = ev.target && ev.target.closest
      ? ev.target.closest("[data-skin]") : null;
    if (it && menu.contains(it)) queueFlyout(it);
    else hideFlyout();
  });
  menu.addEventListener("mouseleave", hideFlyout);
  menu.addEventListener("scroll", hideFlyout);
  menu.addEventListener("focusin", function (ev) {
    var it = ev.target && ev.target.closest
      ? ev.target.closest("[data-skin]") : null;
    var keyboard = true;
    try { keyboard = it && it.matches(":focus-visible"); } catch (e) { /* :focus-visible unsupported in older browsers */ }
    if (it && menu.contains(it) && keyboard) showFlyout(it);
    else if (!it) hideFlyout();
  });
  menu.addEventListener("focusout", function (ev) {
    if (!ev.relatedTarget || !menu.contains(ev.relatedTarget)) hideFlyout();
  });

  function showNote(text) {
    if (!note) return;
    if (note.parentNode !== document.body) document.body.appendChild(note);
    note.textContent = text;
    note.hidden = false;
    if (noteTimer) clearTimeout(noteTimer);
    noteTimer = SexcapadesRuntime.TimerManager.setTimeout(function () {
      note.hidden = true;
      noteTimer = null;
    }, 5000);
  }
  if (note) note.addEventListener("click", function () {
    note.hidden = true;
    if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; }
  });

  function positionMenu(x, y) {
    menu.style.visibility = "hidden";
    menu.hidden = false;
    var mw = menu.offsetWidth, mh = menu.offsetHeight;
    var left = Math.max(8, Math.min(x, window.innerWidth - mw - 8));
    var top = y + 8;
    if (top + mh > window.innerHeight - 8) top = Math.max(8, y - mh - 8);
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    menu.style.visibility = "";
  }
  function openMenu(x, y, targetEl) {
    if (menu.parentNode !== document.body) document.body.appendChild(menu);

    var activeSkin = window.FlexcapadesSkins ? window.FlexcapadesSkins.active() : "sexcapades";
    if (typeof window.SX.SX_RENDER_SKIN_MENU === "function") {
      window.SX.SX_RENDER_SKIN_MENU(menu, activeSkin);
    }

    if (targetEl && isBrandTitle(targetEl) && targetEl.getBoundingClientRect) {
      var r = targetEl.getBoundingClientRect();
      x = r.left;
      y = r.bottom;
    }

    positionMenu(x, y);
    var cur = menu.querySelector('[data-skin="' + activeSkin + '"]') || menu.querySelector('[data-skin="sexcapades"]');
    if (cur) { try { cur.focus({ preventScroll: true }); } catch (e) { cur.focus(); } }
    markCurrent(activeSkin);
  }
  function closeMenu() {
    hideFlyout();
    if (!menuOpen()) return;
    menu.hidden = true;
  }
  /* Programmatic open for the flex.capades.io boot (skin-loader calls
     this once when the hostname picks no skin): opens just below the
     header, centred, with no click to swallow. */
  window.SX.SX_OPEN_SKIN_MENU = function () {
    var r = header.getBoundingClientRect();
    openMenu(Math.round(r.left + r.width / 2), Math.round(r.bottom));
  };
  function skinName(item) {
    var n = item.querySelector(".skin-name");
    return n ? n.textContent.trim() : (item.getAttribute("data-skin") || "That skin");
  }
  function markCurrent(skin) {
    menu.querySelectorAll("[data-skin]").forEach(function (it) {
      it.setAttribute("aria-checked", it.getAttribute("data-skin") === skin ? "true" : "false");
    });
  }
  /* Installed window: standalone, fullscreen, window-controls overlay,
     or an iOS home-screen app. A skin pick stays on this origin. A jump
     to another *.capades.io host leaves the manifest scope, and the
     browser draws its address bar over the app. A normal tab still jumps. */
  function sxInstalledApp() {
    try {
      if (window.matchMedia("(display-mode: standalone)").matches) return true;
      if (window.matchMedia("(display-mode: fullscreen)").matches) return true;
      if (window.matchMedia("(display-mode: window-controls-overlay)").matches) return true;
      if (window.navigator.standalone) return true;
    } catch (e) { window.SX.sxErrLog("03-skin-menu:108", e); }
    return false;
  }
  /* Skin id -> subdomain prefix: delegated to window.SX.SX_SKIN_SUBDOMAIN single source. */
  var SKIN_SUBDOMAIN = (typeof window !== "undefined" && window.SX.SX_SKIN_SUBDOMAIN) || {};
  function choose(item) {
    if (!item) return;
    var skin = item.getAttribute("data-skin");
    if (window.SX && typeof window.SX.SX_NOTE_SKIN_VISIT === "function") {
      window.SX.SX_NOTE_SKIN_VISIT(skin);
    }
    closeMenu();

    var host = "";
    try { host = String(location.hostname || "").toLowerCase(); } catch (e) { host = ""; }
    var isProductionDomain = /\.capades\.io$/.test(host) || host === "sexcapades.io" || host === "www.sexcapades.io";

    if (isProductionDomain && !sxInstalledApp()) {
      /* Production deployment: navigate cleanly to the dedicated subdomain URL */
      var prefix = (typeof window !== "undefined" && typeof window.SX.SX_SKIN_PREFIX_FOR === "function")
        ? window.SX.SX_SKIN_PREFIX_FOR(skin)
        : (SKIN_SUBDOMAIN[skin] || "sex");
      var targetHost = prefix + ".capades.io";
      if (host !== targetHost) {
        /* Item 25: tell the room server about the map switch
           BEFORE navigating — the new origin has no room session,
           so this report is the facilitator's only signal
           (room_status.skin_switch, new room required). Bounded
           wait inside the hook; navigation proceeds either way. */
        var reportSwitch = window.SX && window.SX.SX_REPORT_HOST_SKIN_SWITCH;
        if (typeof reportSwitch === "function") {
          var pagePath0 = window.location.pathname || "/hosted/app.html";
          Promise.resolve(reportSwitch(skin)).catch(function () { return null; })
            .then(function () {
              window.location.href = "https://" + targetHost + pagePath0 + ((window.SX && typeof window.SX.sxAtlasFragment === "function") ? window.SX.sxAtlasFragment() : "");
            });
          return;
        }
        var pagePath = window.location.pathname || "/hosted/app.html";
        /* Landing (Jason, 2026-12-20): picking a skin enters that
           skin on Stager. The current hash is leftover view/layout
           state from the skin being left, not picker intent, so it
           does not ride along — the new skin boots bare and lands
           on Stager. */
        window.location.href = "https://" + targetHost + pagePath + ((window.SX && typeof window.SX.sxAtlasFragment === "function") ? window.SX.sxAtlasFragment() : "");
        return;
      }
    }

    /* Local dev, localhost, file://, staging, or QA: use in-place runtime skin loading */
    /* Item 25: in-place switch — report it too (polls also carry
       host_skin, this just makes it immediate). */
    if (window.SX && typeof window.SX.SX_REPORT_HOST_SKIN_SWITCH === "function") {
      try { window.SX.SX_REPORT_HOST_SKIN_SWITCH(skin); } catch (e) { /* poll carries it */ }
    }
    var loader = window.FlexcapadesSkins;
    if (loader && typeof loader.load === "function") {
      loader.load(skin, skinName(item)).then(function () {
        markCurrent(skin);
        if (window.SX && typeof window.SX.sxAtlasArrive === "function") window.SX.sxAtlasArrive(skin);
        /* Landing (Jason, 2026-12-20): an in-place skin pick lands
           on Stager too, same as a fresh boot into that skin. */
        if (typeof window.SX.sxOpenScout === "function") window.SX.sxOpenScout();
        var n = window.SX.SX_SKIN_TOPIC_COUNT || 0;
        var cats = 0;
        try { cats = window.TaxonomyLoader.loadTaxonomy().categories.length; } catch (e) { cats = 0; }
        showNote(skinName(item) + " loaded — " + n + " topics across " + cats + " categories.");
        try {
          var u = new URL(window.location.href);
          u.searchParams.set("skin", skin);
          window.history.replaceState(null, "", u.pathname + u.search + u.hash);
        } catch (_) { window.SX.sxErrLog("03-skin-menu:148", _); }
      }, function (err) {
        showNote("Couldn't load " + skinName(item) + ": " + (err && err.message || err));
      });
      return;
    }
    try {
      var u = new URL(window.location.href);
      u.searchParams.set("skin", skin);
      /* No hash: the pick lands on Stager (see cross-host pick). */
      window.location.href = u.pathname + u.search;
    } catch (_) {
      window.location.href = "?skin=" + encodeURIComponent(skin);
    }
  }
  menu.addEventListener("click", function (ev) {
    var cat = ev.target && ev.target.closest
      ? ev.target.closest("[data-skin-category]") : null;
    if (cat && menu.contains(cat)) {
      // Expanding category menu (Jason, 2026-12-27): one category
      // open at a time; tapping the open one collapses to root.
      var id = cat.getAttribute("data-skin-category");
      var wasOpen = cat.getAttribute("aria-expanded") === "true";
      menu.querySelectorAll("[data-skin-category]").forEach(function (b) {
        var open = !wasOpen && b.getAttribute("data-skin-category") === id;
        b.setAttribute("aria-expanded", open ? "true" : "false");
        b.classList.toggle("is-open", open);
        var caret = b.querySelector(".skin-menu-category-caret");
        if (caret) caret.textContent = open ? "\u25be" : "\u25b8";
      });
      menu.querySelectorAll("[data-skin-group]").forEach(function (g) {
        g.hidden = wasOpen || g.getAttribute("data-skin-group") !== id;
      });
      hideFlyout();
      menu.querySelectorAll(".is-questions-open").forEach(function (b) {
        b.classList.remove("is-questions-open");
      });
      var r = menu.getBoundingClientRect();
      positionMenu(r.left, r.top - 8);
      return;
    }
    var it = ev.target && ev.target.closest ? ev.target.closest("[data-skin]") : null;
    if (it && menu.contains(it)) {
      /* Touch: no hover, so the first tap expands the big questions
         inline and the second tap opens the map. Fine pointers keep
         click-to-open; their questions ride the flyout. */
      if (!fineHover() && !it.classList.contains("is-questions-open")) {
        menu.querySelectorAll(".is-questions-open").forEach(function (b) {
          b.classList.remove("is-questions-open");
        });
        it.classList.add("is-questions-open");
        return;
      }
      choose(it);
    }
  });

  function isBrandTitle(el) {
    return !!(el && el.closest && el.closest("#openAppAbout, .app-title-button, [data-open-about], .sx-brand"));
  }

  var brandClickTimer = null;
  var BRAND_DBLCLICK_DELAY = 220;

  function triggerAppAbout() {
    var dlg = document.getElementById("appAboutDialog");
    if (!dlg) return;
    if (window.SX.sxDialog && window.SX.sxDialog.open) {
      window.SX.sxDialog.open(dlg);
    } else if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute("open", "");
      dlg.classList.add("fallback-open");
    }
    var closeBtn = document.getElementById("closeAppAbout");
    if (closeBtn) requestAnimationFrame(function () { closeBtn.focus(); });
  }

  /* Brand title click swap (2026-11-22):
     Single click on *capades brand title drops down / toggles the skin picker menu.
     Double click on *capades brand title opens the About dialog.
     Captured on document so normal click listeners on #openAppAbout / [data-open-about]
     do not immediately open the About dialog on single click. */
  document.addEventListener("click", function (ev) {
    if (ev.shiftKey) return;
    var t = ev.target;
    var hit = t && isBrandTitle(t) ? t.closest("#openAppAbout, .app-title-button, [data-open-about], .sx-brand") : null;
    if (!hit) return;

    ev.stopImmediatePropagation();
    ev.preventDefault();

    if (ev.detail >= 2) {
      if (brandClickTimer) {
        clearTimeout(brandClickTimer);
        brandClickTimer = null;
      }
      if (menuOpen()) closeMenu();
      triggerAppAbout();
      return;
    }

    if (brandClickTimer) clearTimeout(brandClickTimer);
    var clickX = ev.clientX, clickY = ev.clientY;
    var targetEl = hit;
    brandClickTimer = SexcapadesRuntime.TimerManager.setTimeout(function () {
      brandClickTimer = null;
      if (menuOpen()) {
        closeMenu();
      } else {
        openMenu(clickX, clickY, targetEl);
      }
    }, BRAND_DBLCLICK_DELAY);
  }, true);

  document.addEventListener("dblclick", function (ev) {
    var t = ev.target;
    var hit = t && isBrandTitle(t) ? t.closest("#openAppAbout, .app-title-button, [data-open-about], .sx-brand") : null;
    if (!hit) return;
    ev.stopImmediatePropagation();
    ev.preventDefault();
    if (brandClickTimer) {
      clearTimeout(brandClickTimer);
      brandClickTimer = null;
    }
    if (menuOpen()) closeMenu();
    triggerAppAbout();
  }, true);

  document.addEventListener("contextmenu", function (ev) {
    /* A touch long-press raises contextmenu while the menu is open —
       suppress the browser's own callout so the skin menu owns the
       gesture. Never suppressed when the skin menu is closed. */
    if (menuOpen()) ev.preventDefault();
  });
  window.addEventListener("scroll", function (ev) {
    /* Scrolling inside the bounded skin menu is how late-alphabet skins
       (Trip, Voca) are reached; only outside/page scroll dismisses it. */
    if (menuOpen() && !(ev.target && menu.contains(ev.target))) closeMenu();
  }, true);
  document.addEventListener("click", function (ev) {
    if (!menuOpen()) return;
    var t = ev.target;
    if (t && t.closest && !t.closest("#skinMenu")) closeMenu();
  }, true);
  document.addEventListener("keydown", function (ev) {
    if (menuOpen() && ev.key === "Escape") { ev.preventDefault(); closeMenu(); }
  }, true);
  window.addEventListener("resize", function () { if (menuOpen()) closeMenu(); });
  }
  boot();
})();
});
