/* ---- shell shared constants ---- */
/* Small-screen boundary, single source for shell JS: the 620px width
   below which shell layout switches to its narrow form. It is the JS
   form of the CSS @media (max-width:620px) rules (the dominant shell
   breakpoint); CSS cannot read a JS constant, so the two spellings
   must agree by this comment until a CSS/JS boundary token exists.
   The bundle's own 620/700 thresholds (map framing, popovers) are
   bundle-owned and deliberately not routed through this shell
   constant. */
window.SX.sxSmallScreenMax = 620;


/* ---- module: dialog-helpers ---- */
/* Shared dialog helpers: openDialog/closeDialog were defined once inside
   the old view-nav + Scene Sentinel block and used by both halves. They
   are pure functions of the dialog element passed in — no element lookups
   at definition time — so they are published on window.SX.sxDialog at parse
   time, before either consumer module boots on DOMContentLoaded. The
   bundle's Wi/Ui helpers delegate to this module (falling back to their
   own identical bodies if it is absent), so every dialog open/close in
   shell and bundle runs this one showModal/fallback implementation.
   Dialog registry (shell-ui single source): dialogIds() scans the live
   DOM for <dialog id="..."> elements, so the registry can never drift
   from the markup the way a hand-kept list would; get/openById/closeById
   are the id-based entry points. Call ids() only after the DOM exists.
   Dialogs created dynamically without an id (e.g. the converter target
   prompt) are opened/closed element-wise through open/close. */
window.SX.sxDialog = (function () {
  var VIEW_IDS = {
    outlineDialog: "list",
    safetyDialog: "safety",
    sceneScoutDialog: "scout",
    negotiationDialog: "setter",
    scribeChoiceDialog: "scribe",
    scribeDialog: "scribe",
    stewardRoom: "steward"
  };
  function isViewEl(d) {
    return !!(d && d.id && VIEW_IDS[d.id]);
  }
  function ensureViewOpenProp(d) {
    if (!d || d.__sxViewOpenWired) return;
    if (typeof HTMLDialogElement !== "undefined" && d instanceof HTMLDialogElement) return;
    d.__sxViewOpenWired = true;
    try {
      Object.defineProperty(d, "open", {
        configurable: true,
        enumerable: true,
        get: function () { return d.hasAttribute("open") && !d.hidden; },
        set: function (v) { if (v) openDialog(d); else closeDialog(d); }
      });
    } catch (e) { window.SX.sxErrLog("01-dialog-helpers:50", e); }
  }
  function syncActiveViewAttr() {
    var active = "map";
    var order = ["sceneScoutDialog", "negotiationDialog", "scribeChoiceDialog", "scribeDialog", "safetyDialog", "outlineDialog", "stewardRoom"];
    for (var i = 0; i < order.length; i++) {
      var el = document.getElementById(order[i]);
      if (el) {
        ensureViewOpenProp(el);
        if (el.hasAttribute("open") && !el.hidden) {
          active = VIEW_IDS[order[i]];
          break;
        }
      }
    }
    if (document.body) {
      if (active === "map") {
        delete document.body.dataset.sxView;
      } else {
        document.body.dataset.sxView = active;
      }
    }
  }
  function openDialog(d) {
    if (!d) return;
    if (isViewEl(d)) {
      ensureViewOpenProp(d);
      if (d.hasAttribute("open") && !d.hidden) { syncActiveViewAttr(); return; }
      d.hidden = false;
      d.setAttribute("open", "");
      d.classList.add("fallback-open");
      syncActiveViewAttr();
      if (typeof window.SX.sxSyncViewButton === "function") window.SX.sxSyncViewButton();
      return;
    }
    if (d.open) return;
    try { if (typeof d.showModal === "function") d.showModal(); else { d.setAttribute("open", ""); d.classList.add("fallback-open"); } }
    catch (e) { d.setAttribute("open", ""); d.classList.add("fallback-open"); }
  }
  function closeDialog(d) {
    if (!d) return;
    if (isViewEl(d)) {
      ensureViewOpenProp(d);
      d.removeAttribute("open");
      d.hidden = true;
      d.classList.remove("fallback-open");
      syncActiveViewAttr();
      if (typeof window.SX.sxSyncViewButton === "function") window.SX.sxSyncViewButton();
      return;
    }
    try { if (typeof d.close === "function" && d.open) d.close(); else d.removeAttribute("open"); }
    catch (e) { d.removeAttribute("open"); }
    d.classList.remove("fallback-open");
  }
  function getDialog(id) {
    var el = id ? document.getElementById(id) : null;
    if (el && isViewEl(el)) ensureViewOpenProp(el);
    return el;
  }
  function dialogIds() { return Array.prototype.map.call(document.querySelectorAll("dialog[id], .sx-app-view[id]"), function (d) { return d.id; }).sort(); }
  function openDialogById(id) { openDialog(getDialog(id)); }
  function closeDialogById(id) { closeDialog(getDialog(id)); }
  return { open: openDialog, close: closeDialog, get: getDialog, ids: dialogIds, openById: openDialogById, closeById: closeDialogById, isView: isViewEl, syncView: syncActiveViewAttr };
})();
/* ---- module: view-nav ---- */
window.SX.sxInit(function () {
/* View navigation dropdown: the view selector is the app's main
   navigation — a pull-down menu (not a modal) listing only Sync Map,
   Popularity List, and Scene Sentinel. Every view carries the
   same button naming the current view; clicking it opens the menu under the
   button, arrow keys move through the options, and Enter or a tap selects.
   The bundle's direct-to-list handler on the header button is intercepted
   in the capture phase so the menu always wins. Scribe and Scene Setter
   are NOT menu entries (owner ruling, 2026-10-27; sweep completed by the
   shell-ui stage): they are reached only by clicking their toolbar
   buttons, so they keep the bundle's own gating and open paths; this
   menu only ever leaves them (map / list / safety entries), as do Escape
   and backdrop clicks. Opening Scene Sentinel opens its dialog through the shared
   dialog helpers (window.SX.sxDialog) and lets the scene-sentinel module
   render it (window.SX.sxSentinelRenderAll); this module also publishes
   window.SX.sxOpenSentinel for the notification deep-link. Everything in
   this module runs inside boot(), gated on DOMContentLoaded through the
   shared window.SX.sxInit queue: every element lookup and listener attachment
   waits until the DOM exists, so a build pipeline that splits or reorders
   script execution can never make the shared byId helper capture a null
   and crash on addEventListener. Every listener attachment is additionally
   null-guarded. */
(function () {
  function boot() {
  var openDialog = window.SX.sxDialog.open;
  var closeDialog = window.SX.sxDialog.close;
  function syncBtn() { if (typeof window.SX.sxSyncViewButton === "function") window.SX.sxSyncViewButton(); }

  var menu = SexcapadesRuntime.DOM.byId("viewNavMenu");
  var listDlg = window.SX.sxDialog.get("outlineDialog");
  var safetyDlg = window.SX.sxDialog.get("safetyDialog");
  var scribeDlg = window.SX.sxDialog.get("scribeDialog");
  var scribeChoiceDlg = window.SX.sxDialog.get("scribeChoiceDialog");
  var scoutDlg = window.SX.sxDialog.get("sceneScoutDialog");
  var setterDlg = window.SX.sxDialog.get("negotiationDialog");
  var stewardDlg = window.SX.sxDialog.get("stewardRoom");
  var menuBtn = null;

  function currentView() {
    // Map Talk (2026-12-07): when a map-talk view is the active
    // view, the menu checkmark and the header label read "Map Talk"
    // — not the individual view (Setter/Scribe/Steward/Sentinel) the
    // talk happens to be in. The uniform rule: every scene view is
    // available at every profile count, and a map talk is a mode, not
    // a profile count.
    if (typeof window.SX.sxMapTalkIsActive === "function" && window.SX.sxMapTalkIsActive()) return "maptalk";
    if (scoutDlg && scoutDlg.open) return "scout";
    if (setterDlg && setterDlg.open) return "setter";
    if ((scribeDlg && scribeDlg.open) || (scribeChoiceDlg && scribeChoiceDlg.open)) return "scribe";
    if (safetyDlg && safetyDlg.open) return "safety";
    if (stewardDlg && stewardDlg.open) return "steward";
    if (listDlg && listDlg.open) return "list";
    return "map";
  }
  function closeListViaRoute() {
    if (!listDlg || !listDlg.open) return;
    if (String(location.hash || "") !== "#app/map") location.hash = "#app/map";
    else listDlg.dispatchEvent(new Event("cancel"));
  }
  function clickClose(id) { var b = SexcapadesRuntime.DOM.byId(id); if (b) b.click(); }
  function closeScribe() {
    if (scribeDlg && scribeDlg.open) closeDialog(scribeDlg);
    if (scribeChoiceDlg && scribeChoiceDlg.open) closeDialog(scribeChoiceDlg);
  }
  function closeScout() {
    if (scoutDlg && scoutDlg.open) closeDialog(scoutDlg);
  }
  function closeSetter() {
    if (setterDlg && setterDlg.open) closeDialog(setterDlg);
  }
  function closeSteward() {
    if (stewardDlg && stewardDlg.open) closeDialog(stewardDlg);
  }
  function goMap() {
    closeMenu();
    if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
    closeScout();
    closeScribe();
    closeSetter();
    closeSteward();
    closeListViaRoute();
    syncBtn();
  }
  function goList() {
    closeMenu();
    if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
    closeScout();
    closeScribe();
    closeSetter();
    closeSteward();
    if (listDlg && listDlg.open) { syncBtn(); return; }
    var h = String(location.hash || "");
    if (h === "#app/list" || h === "#app/listview") {
      location.hash = "#app/map";
      SexcapadesRuntime.TimerManager.setTimeout(function () { location.hash = "#app/list"; }, 80);
    } else {
      location.hash = "#app/list";
    }
    syncBtn();
  }
  function goSafety() {
    closeMenu();
    closeScout();
    closeScribe();
    closeSetter();
    closeSteward();
    closeListViaRoute();
    if (safetyDlg && safetyDlg.open) { syncBtn(); return; }
    // A fresh Sentinel visit starts a new Steward room epoch: any
    // queued intent or outstanding load callback from an earlier
    // visit is stale from this moment and can neither complete nor
    // fail under this visit (see the bridge below).
    stewardRoomEpoch++;
    var stewardVisitEpoch = stewardRoomEpoch;
    // The Sentinel view hosts the Steward room's open button, whose
    // handler lives in the lazy AI feature pack. Load the pack as
    // Sentinel opens so the first click on that button is never
    // swallowed by an unloaded pack (the pack's own first-interaction
    // autoload fires on pointerdown, but that click itself would
    // already be lost).
    if (window.__sxLoadFeatures) { try { window.__sxLoadFeatures().catch(function(err) { stewardRoomLoadFailed(err, stewardVisitEpoch); }); } catch (e) { __sxErrLog("sentinel-feature-load", e); } }
    // Option B (2026-12-07): the Steward prompt builders ride in the
    // lazy Scribe pack (05d moved there), so a Sentinel visit kicks
    // that load too — the room must never open against their absence.
    if (window.__sxLoadScribe) { try { window.__sxLoadScribe().catch(function(err) { stewardRoomLoadFailed(err, stewardVisitEpoch); }); } catch (e) { __sxErrLog("sentinel-scribe-load", e); } }
    // Map Talk (2026-12-07, uniform rule): when a map-talk context
    // exists, the Sentinel IS the map-talk monitor — it reads the
    // outline the Setter generated. The active view reads "safety"
    // so the header reads "Map Talk" and the Steward room (entered
    // from here) opens in map-talk mode. The Sentinel's own close
    // clears the active view (the observer below).
    if ((typeof window.SX.sxMapTalkHasContext === "function") ? window.SX.sxMapTalkHasContext() : false) {
      if (typeof window.SX.sxMapTalkSetActiveView === "function") window.SX.sxMapTalkSetActiveView("safety");
    }
    openDialog(safetyDlg);
    if (window.SX.sxSentinelNotifInit) window.SX.sxSentinelNotifInit();
    if (window.SX.sxSentinelRenderAll) window.SX.sxSentinelRenderAll();
    syncBtn();
  }
  window.SX.sxOpenSentinel = goSafety;

  /* Steward room queued-intent bridge (2026-12-06, retest follow-up).
     The room button lives in the Sentinel dialog, but its real click
     handler is assigned by the lazy AI feature pack (10e) only when
     the pack finishes loading. goSafety kicks the pack load, yet a
     slow pack still leaves a window where a click on the button hits
     no handler and is lost silently, and a failed load surfaces
     nowhere. This bridge is bound at boot, before any pack load:
     while the pack handler is absent, a click is kept as a pending
     intent, the button shows a loading state, and the intent
     completes automatically when the pack lands — no second click.
     A failed load restores the button as a retry and names the
     failure in the dialog's status line instead of swallowing it.
     Cancellation (bridge retest follow-up): the intent belongs to
     one Sentinel visit. Leaving Sentinel — by any path, Escape and
     backdrop included, since every close removes the dialog's open
     attribute — cancels it on the spot and restores the button, and
     a monotonic epoch, bumped on every departure and every fresh
     visit, makes the outstanding load callbacks stale: an intent
     recorded under one visit can never complete, or fail, under a
     later one, even if the user left and re-entered before the
     pack resolved. */
  var stewardRoomIntent = false;
  var stewardRoomBtnLabel = null;
  var stewardRoomFlushWaits = 0;
  var stewardRoomEpoch = 0;
  function stewardRoomBtn() { return SexcapadesRuntime.DOM.byId("gwOpenStewardRoom"); }
  function stewardRoomHandlerReady() {
    var b = stewardRoomBtn();
    return !!(b && typeof b.onclick === "function");
  }
  function stewardRoomStatus(msg) {
    var s = SexcapadesRuntime.DOM.byId("gwGuideStatus");
    if (s) s.textContent = msg;
  }
  function stewardRoomPaint(state) {
    var b = stewardRoomBtn();
    if (!b) return;
    if (stewardRoomBtnLabel === null) stewardRoomBtnLabel = b.textContent;
    if (state === "loading") { b.disabled = true; b.textContent = "Loading Scene Steward room…"; }
    else if (state === "failed") { b.disabled = false; b.textContent = "Open Scene Steward room — tap to retry"; }
    else { b.disabled = false; b.textContent = stewardRoomBtnLabel; }
  }
  function stewardRoomLoadFailed(err, epoch) {
    __sxErrLog("steward-room-feature-load", err);
    // A failure reported for an earlier visit must not paint over a
    // later one: the epoch check comes before any visible effect.
    if (typeof epoch === "number" && epoch !== stewardRoomEpoch) return;
    if (!stewardRoomIntent) return;
    stewardRoomIntent = false;
    stewardRoomFlushWaits = 0;
    stewardRoomPaint("failed");
    stewardRoomStatus("The Scene Steward room could not be loaded. Check your connection, then tap the room button again to retry.");
  }
  function stewardRoomCancelIntent() {
    // Departure retires the visit: bump the epoch first so the
    // outstanding load callbacks are stale whatever order they fire
    // in, then restore the button immediately.
    stewardRoomEpoch++;
    if (!stewardRoomIntent) return;
    stewardRoomIntent = false;
    stewardRoomFlushWaits = 0;
    stewardRoomPaint("idle");
    stewardRoomStatus("");
  }
  function stewardRoomDeparture(records) {
    if (!safetyDlg) return;
    var departed = !safetyDlg.open;
    if (!departed && records) {
      // Leave and re-enter can land in one observer batch, leaving
      // the dialog open at delivery time; a record whose pre-change
      // value had the open attribute, followed by an absent value,
      // still marks the departure.
      for (var i = 0; i < records.length; i++) {
        if (records[i].attributeName !== "open") continue;
        var before = records[i].oldValue;
        if (before === null || typeof before === "undefined") continue; // was absent: an opening
        var after = (i + 1 < records.length) ? records[i + 1].oldValue
          : (safetyDlg.hasAttribute && safetyDlg.hasAttribute("open") ? "" : null);
        if (after === null) { departed = true; break; }
      }
    }
    if (departed) stewardRoomCancelIntent();
  }
  function stewardRoomFlush(epoch) {
    if (!stewardRoomIntent) return;
    // The intent belongs to the visit that recorded it: if the epoch
    // has moved on (departure and/or a fresh visit), this completion
    // is stale and must not fire under the new visit.
    if (typeof epoch === "number" && epoch !== stewardRoomEpoch) return;
    if (!stewardRoomHandlerReady()) {
      // The pack promise resolves on script load and the room handler
      // is assigned during that same execution; allow a short grace
      // period rather than dropping the intent on a scheduling edge.
      stewardRoomFlushWaits++;
      if (stewardRoomFlushWaits <= 20) { setTimeout(function () { stewardRoomFlush(epoch); }, 50); return; }
      stewardRoomLoadFailed(new Error("feature pack loaded without the Steward room handler"), epoch);
      return;
    }
    stewardRoomIntent = false;
    stewardRoomFlushWaits = 0;
    stewardRoomPaint("idle");
    // The loading notice is spent whether the room opens or the
    // intent is dropped: clear it here so it never outlives the
    // completed click (YoBiche canary: the line still read "Loading
    // the Scene Steward room…" after a queued open completed).
    stewardRoomStatus("");
    // Complete the intent only while the originating view is still
    // up: if the user left Sentinel while the pack loaded, drop the
    // click rather than opening a room over another view.
    if (!safetyDlg || !safetyDlg.open) return;
    var b = stewardRoomBtn();
    if (b && typeof b.onclick === "function") b.onclick();
  }
  function onStewardRoomClick() {
    if (stewardRoomHandlerReady()) return; // the pack handler owns this click
    if (stewardRoomIntent) return; // one intent at a time (button is disabled meanwhile)
    stewardRoomIntent = true;
    stewardRoomFlushWaits = 0;
    stewardRoomPaint("loading");
    stewardRoomStatus("Loading the Scene Steward room…");
    var epoch = stewardRoomEpoch;
    if (!window.__sxLoadFeatures) { stewardRoomLoadFailed(new Error("feature loader unavailable"), epoch); return; }
    // Option B (2026-12-07): the queued intent completes only when
    // BOTH lazy packs are in — the feature pack carries the room
    // handler, the Scribe pack carries the Steward prompt builders.
    var stewardLoads = [window.__sxLoadFeatures()];
    if (window.__sxLoadScribe) stewardLoads.push(window.__sxLoadScribe());
    try { Promise.all(stewardLoads).then(function () { stewardRoomFlush(epoch); }, function (err) { stewardRoomLoadFailed(err, epoch); }); }
    catch (e) { stewardRoomLoadFailed(e, epoch); }
  }
  (function bindStewardRoomBridge() {
    var b = stewardRoomBtn();
    if (b) b.addEventListener("click", onStewardRoomClick);
    // Every departure from Sentinel removes the dialog's open
    // attribute (the shared dialog helpers are the only close path),
    // so one observer covers menu navigation, Escape and backdrop
    // closes alike — the same pattern the view-label sync uses.
    if (safetyDlg && window.MutationObserver) {
      try {
        new window.MutationObserver(stewardRoomDeparture).observe(safetyDlg, { attributes: true, attributeFilter: ["open"], attributeOldValue: true });
      } catch (e) { __sxErrLog("steward-room-departure-watch", e); }
    }
  })();

  // Map Talk (2026-12-07): leaving the Sentinel pauses the map talk
  // — the context persists for resume, the active view clears (the
  // header stops reading "Map Talk" until the talk is re-entered).
  // Same observer pattern as the Steward-room departure watch above.
  (function bindMapTalkSentinelClose() {
    if (!safetyDlg || !window.MutationObserver) return;
    try {
      new window.MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) {
          if (records[i].attributeName !== "open") continue;
          if (!safetyDlg.hasAttribute("open")) {
            if (typeof window.SX.sxMapTalkGetActiveView === "function" && window.SX.sxMapTalkGetActiveView() === "safety") {
              if (typeof window.SX.sxMapTalkClearActiveView === "function") window.SX.sxMapTalkClearActiveView();
            }
            break;
          }
        }
      }).observe(safetyDlg, { attributes: true, attributeFilter: ["open"] });
    } catch (e) { __sxErrLog("map-talk-sentinel-close-watch", e); }
  })();

  /* Scene Scout (owner ruling, 2026-12-07): dedicated cast-builder view
     (Evaluate stage today; Complete/Build room ahead). Lives in the lazy
     features pack (10g-cast-builder-evaluate.js), so opening the view
     awaits __sxLoadFeatures() and mounts the panel inside #sceneScoutDialog
     with explicit handoffs to Scene Setter and Scene Scribe. */
  async function goScout() {
    closeMenu();
    if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
    closeScribe();
    closeSetter();
    closeSteward();
    closeListViaRoute();
    if (scoutDlg) openDialog(scoutDlg);
    var st = SexcapadesRuntime.DOM.byId("sceneScoutStatus");
    if (window.__sxLoadFeatures && !document.getElementById("castBuilderEvaluatePanel")) {
      if (st) st.textContent = "Loading Scene Scout…";
      try {
        await window.__sxLoadFeatures();
        if (window.__sxCastBuilder && typeof window.__sxCastBuilder.mountPanel === "function") {
          window.__sxCastBuilder.mountPanel();
        }
        if (st) st.textContent = "";
      } catch (err) {
        if (window.SX.sxErrLog) window.SX.sxErrLog("scout-view-load", err);
        if (st) st.textContent = "Scene Scout could not be loaded — check your connection, then reopen this view to retry.";
      }
    } else if (window.__sxCastBuilder && typeof window.__sxCastBuilder.mountPanel === "function") {
      window.__sxCastBuilder.mountPanel();
      if (st) st.textContent = "";
    }
    syncBtn();
  }
  window.SX.sxOpenScout = goScout;
  (function bindSceneScoutHandoffs() {
    var toSetter = SexcapadesRuntime.DOM.byId("sceneScoutToSetter");
    if (toSetter) toSetter.addEventListener("click", function () { goSetter(); });
    var toScribe = SexcapadesRuntime.DOM.byId("sceneScoutToScribe");
    if (toScribe) toScribe.addEventListener("click", function () { goScribe(); });
  })();

  function goSetter() {
    closeMenu();
    // Map Talk (2026-12-07, uniform rule): when a map-talk context
    // exists, the Setter IS the map-talk Setter — the picker is not
    // the only way in. The Scribe pack carries the open function, so
    // it is awaited first (the Option B gate).
    if ((typeof window.SX.sxMapTalkHasContext === "function") ? window.SX.sxMapTalkHasContext() : false) {
      if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
      closeScout();
      closeScribe();
      closeSteward();
      closeListViaRoute();
      (async function () {
        try { if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe(); } catch (e) { if (window.SX.sxErrLog) window.SX.sxErrLog("map-talk-setter-load", e); }
        if (typeof window.SX.sxOpenMapTalkSetter === "function") window.SX.sxOpenMapTalkSetter();
        syncBtn();
      })();
      return;
    }
    if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
    closeScout();
    closeScribe();
    closeSteward();
    closeListViaRoute();
    if (setterDlg && setterDlg.open) { syncBtn(); return; }
    var btn = SexcapadesRuntime.DOM.byId("openNegotiation");
    if (btn) btn.click();
    else if (setterDlg) openDialog(setterDlg);
    syncBtn();
  }

  function goScribe() {
    closeMenu();
    // Map Talk (2026-12-07, uniform rule): when a map-talk context
    // exists, the Scribe IS the map-talk Scribe.
    if ((typeof window.SX.sxMapTalkHasContext === "function") ? window.SX.sxMapTalkHasContext() : false) {
      if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
      closeScout();
      closeSetter();
      closeSteward();
      closeListViaRoute();
      (async function () {
        try { if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe(); } catch (e) { if (window.SX.sxErrLog) window.SX.sxErrLog("map-talk-scribe-load", e); }
        if (typeof window.SX.sxOpenMapTalkScribe === "function") window.SX.sxOpenMapTalkScribe();
        syncBtn();
      })();
      return;
    }
    if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
    closeScout();
    closeSetter();
    closeSteward();
    closeListViaRoute();
    if ((scribeDlg && scribeDlg.open) || (scribeChoiceDlg && scribeChoiceDlg.open)) { syncBtn(); return; }
    var btn = SexcapadesRuntime.DOM.byId("scribeTab");
    if (btn) btn.click();
    else if (scribeChoiceDlg) openDialog(scribeChoiceDlg);
    syncBtn();
  }

  /* Scene Steward as its own view (2026-12-07): the live facilitation
     room, openable directly from the header without going through
     Setter or Scribe first. The Steward prompt builders ride in the
     lazy Scribe pack and the room wiring in the feature pack, so both
     loads are awaited before the room opens (the Option B gate pattern
     from openNegotiation) — a first click must never meet a pack
     load-stub, which is the Scribe Generate race on main. A failed
     load opens the view with a visible failure status instead of a
     half-open room, so the user can retry by reopening the view. The
     room itself opens with open(true): it prefers a guide queued in
     Scene Sentinel and falls back to the Scene Setter's guide text.
     With no guide anywhere, the room shows its not-ready state (Start
     disabled, missing pieces named) plus a Prepare-a-guide button —
     it never silently runs a room with no guide. */
  async function goSteward() {
    closeMenu();
    try {
      var loads = [];
      if (window.__sxLoadFeatures) loads.push(window.__sxLoadFeatures());
      if (window.__sxLoadScribe) loads.push(window.__sxLoadScribe());
      await Promise.all(loads);
    } catch (err) {
      if (window.SX.sxErrLog) window.SX.sxErrLog("steward-view-load", err);
      if (stewardDlg) openDialog(stewardDlg);
      var st = SexcapadesRuntime.DOM.byId("stewardRoomStatus");
      if (st) st.textContent = "Scene Steward could not be loaded — check your connection, then reopen this view to retry.";
      var startBtn = SexcapadesRuntime.DOM.byId("stewardRoomStart");
      if (startBtn) startBtn.disabled = true;
      syncBtn();
      return;
    }
    // Map Talk (2026-12-07, uniform rule): when a map-talk context
    // exists, the room opens in map-talk mode. The room's own
    // readiness branch reads the active view, so it is set to
    // "steward" here, before the room opens.
    if ((typeof window.SX.sxMapTalkHasContext === "function") ? window.SX.sxMapTalkHasContext() : false) {
      if (typeof window.SX.sxMapTalkSetActiveView === "function") window.SX.sxMapTalkSetActiveView("steward");
    }
    if (typeof window.SX.sxOpenStewardRoom === "function") window.SX.sxOpenStewardRoom();
    else if (stewardDlg) openDialog(stewardDlg);
    syncBtn();
  }
  window.SX.sxOpenSteward = goSteward;

  /* -------- Map Talk picker (2026-12-07) --------
     The Map Talk entry point (owner ruling Q1): a talk about the map
     itself, with no profile anywhere in it. The picker is a dialog
     (not a view): it chooses the topics, the archetype voices, the
     operation, and the Setter-outline format, then lands the talk in
     the Setter (structured outline) or the Scribe (straight to the
     talk). It never closes the underlying view — the picker sits
     above it, and the destination open function takes over from
     there. A paused map talk (context exists, no view open) shows
     Resume / Change / End instead of the pickers. */
  var mapTalkPickerDlg = null;
  var mapTalkResumeView = null;
  function mapTalkSkinLine() {
    var skin = null;
    try { skin = (typeof window.SX.sxMapTalkSkin === "function") ? window.SX.sxMapTalkSkin() : null; } catch (e) { skin = null; }
    var topics = [], voices = [];
    try { topics = (typeof window.SX.sxMapTalkTopics === "function") ? window.SX.sxMapTalkTopics() : []; } catch (e) { topics = []; }
    try { voices = (typeof window.SX.sxMapTalkArchetypes === "function") ? window.SX.sxMapTalkArchetypes() : []; } catch (e) { voices = []; }
    var name = (skin && skin.name) || "This map";
    return { skin: skin, name: name, topicCount: topics.length, voiceCount: voices.length, topics: topics, voices: voices };
  }
  function mapTalkBuildPicker() {
    if (!mapTalkPickerDlg) {
      var dlg = document.createElement("dialog");
      dlg.id = "mapTalkPickerDialog";
      dlg.className = "map-talk-picker";
      document.body.appendChild(dlg);
      mapTalkPickerDlg = dlg;
    }
    var info = mapTalkSkinLine();
    var ctx = window.SX.sxMapTalkContext || null;
    var isActivity = !!(info.skin && info.skin.type === "activity");
    var dlg = mapTalkPickerDlg;
    dlg.innerHTML = "";
    var h = document.createElement("h2");
    h.textContent = "Map Talk";
    dlg.appendChild(h);
    var skinLine = document.createElement("p");
    skinLine.className = "map-talk-skin-line";
    skinLine.textContent = info.name + " · " + info.topicCount + " topics · " + info.voiceCount + " archetypes";
    dlg.appendChild(skinLine);
    var intro = document.createElement("p");
    intro.className = "map-talk-intro";
    intro.textContent = "A talk about this map itself — the map's recorded voices, carried by a narrator. No profile needed; the archetypes' recorded positions are the material.";
    dlg.appendChild(intro);
    // Paused state: a context exists (a talk was started and left).
    if (ctx) {
      var paused = document.createElement("div");
      paused.className = "map-talk-paused";
      var pausedLine = document.createElement("p");
      pausedLine.textContent = "Paused map talk — " + (ctx.skinName || info.name) + ", " + (ctx.topicIds || []).length + " topics, " + (ctx.archetypeIds || []).length + " voices.";
      paused.appendChild(pausedLine);
      var resumeBtn = document.createElement("button");
      resumeBtn.type = "button";
      resumeBtn.className = "action-btn primary";
      resumeBtn.textContent = "Resume";
      resumeBtn.addEventListener("click", function () { mapTalkResume(); });
      paused.appendChild(resumeBtn);
      var changeBtn = document.createElement("button");
      changeBtn.type = "button";
      changeBtn.className = "action-btn";
      changeBtn.textContent = "Change topics & voices";
      changeBtn.addEventListener("click", function () { mapTalkShowPickers(true); });
      paused.appendChild(changeBtn);
      var endBtn = document.createElement("button");
      endBtn.type = "button";
      endBtn.className = "action-btn";
      endBtn.textContent = "End Map Talk";
      endBtn.addEventListener("click", function () { mapTalkEnd(); });
      paused.appendChild(endBtn);
      dlg.appendChild(paused);
    }
    // Pickers: shown when there is no context, or when the user
    // asked to Change the selection of a paused talk.
    var pickers = document.createElement("div");
    pickers.className = "map-talk-pickers";
    if (ctx) pickers.hidden = true;
    pickers.id = "mapTalkPickers";
    // Operation radios (Q8: cross is the default).
    var opField = document.createElement("fieldset");
    var opLegend = document.createElement("legend");
    opLegend.textContent = "Operation";
    opField.appendChild(opLegend);
    var ops = [["cross", "Communion (⋈)"], ["straight", "Common ground (⊙)"], ["minus", "Circle Minus (⊖)"], ["full_arc", "Full arc (⋈⊙⊖)"]];
    var curOp = (ctx && ctx.operation) || "cross";
    ops.forEach(function (op) {
      var label = document.createElement("label");
      var radio = document.createElement("input");
      radio.type = "radio"; radio.name = "mapTalkOp"; radio.value = op[0];
      if (op[0] === curOp) radio.checked = true;
      label.appendChild(radio);
      label.appendChild(document.createTextNode(" " + op[1]));
      opField.appendChild(label);
    });
    pickers.appendChild(opField);
    // Topic checklist, grouped by branch, in map order. Pre-select
    // the first 5 (or the paused talk's topics when changing).
    var topicField = document.createElement("fieldset");
    var topicLegend = document.createElement("legend");
    topicLegend.textContent = "Topics";
    topicField.appendChild(topicLegend);
    var curTopics = ctx ? (ctx.topicIds || []) : info.topics.slice(0, 5).map(function (t) { return t.id; });
    var byBranch = {};
    var branchOrder = [];
    info.topics.forEach(function (t) {
      var b = t.branch || "Topics";
      if (!byBranch[b]) { byBranch[b] = []; branchOrder.push(b); }
      byBranch[b].push(t);
    });
    branchOrder.forEach(function (b) {
      var bHead = document.createElement("div");
      bHead.className = "map-talk-branch";
      bHead.textContent = b;
      topicField.appendChild(bHead);
      byBranch[b].forEach(function (t) {
        var label = document.createElement("label");
        var cb = document.createElement("input");
        cb.type = "checkbox"; cb.setAttribute("data-topic-id", t.id);
        if (curTopics.indexOf(t.id) >= 0) cb.checked = true;
        label.appendChild(cb);
        label.appendChild(document.createTextNode(" " + t.label));
        topicField.appendChild(label);
      });
    });
    pickers.appendChild(topicField);
    // Voice checklist. Pre-select the first 2 (or the paused talk's
    // voices when changing).
    var voiceField = document.createElement("fieldset");
    var voiceLegend = document.createElement("legend");
    voiceLegend.textContent = "Voices";
    voiceField.appendChild(voiceLegend);
    var curVoices = ctx ? (ctx.archetypeIds || []) : info.voices.slice(0, 2).map(function (v) { return v.id; });
    info.voices.forEach(function (v) {
      var label = document.createElement("label");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.setAttribute("data-voice-id", v.id);
      if (curVoices.indexOf(v.id) >= 0) cb.checked = true;
      label.appendChild(cb);
      label.appendChild(document.createTextNode(" " + v.name));
      voiceField.appendChild(label);
    });
    pickers.appendChild(voiceField);
    // Setter-outline format: discussion plan on every map; play
    // guide only on activity skins (owner ruling).
    var kindField = document.createElement("fieldset");
    var kindLegend = document.createElement("legend");
    kindLegend.textContent = "Setter outline format";
    kindField.appendChild(kindLegend);
    var curKind = (ctx && ctx.kind) || "discussion";
    var kindDisc = document.createElement("label");
    var kindDiscRadio = document.createElement("input");
    kindDiscRadio.type = "radio"; kindDiscRadio.name = "mapTalkKind"; kindDiscRadio.value = "discussion";
    if (curKind !== "play") kindDiscRadio.checked = true;
    kindDisc.appendChild(kindDiscRadio);
    kindDisc.appendChild(document.createTextNode(" Discussion plan"));
    kindField.appendChild(kindDisc);
    if (isActivity) {
      var kindPlay = document.createElement("label");
      var kindPlayRadio = document.createElement("input");
      kindPlayRadio.type = "radio"; kindPlayRadio.name = "mapTalkKind"; kindPlayRadio.value = "play";
      if (curKind === "play") kindPlayRadio.checked = true;
      kindPlay.appendChild(kindPlayRadio);
      kindPlay.appendChild(document.createTextNode(" Play guide"));
      kindField.appendChild(kindPlay);
    }
    pickers.appendChild(kindField);
    // Destination buttons (Q1: where it lands depends on how much
    // written structure the talk wants).
    var actions = document.createElement("div");
    actions.className = "map-talk-actions";
    var setterBtn = document.createElement("button");
    setterBtn.type = "button";
    setterBtn.className = "action-btn primary";
    setterBtn.textContent = "Outline in Setter";
    setterBtn.addEventListener("click", function () { mapTalkConfirm("setter"); });
    actions.appendChild(setterBtn);
    var scribeBtn = document.createElement("button");
    scribeBtn.type = "button";
    scribeBtn.className = "action-btn primary";
    scribeBtn.textContent = "Prepare in Scribe";
    scribeBtn.addEventListener("click", function () { mapTalkConfirm("scribe"); });
    actions.appendChild(scribeBtn);
    if (ctx) {
      var endBtn2 = document.createElement("button");
      endBtn2.type = "button";
      endBtn2.className = "action-btn";
      endBtn2.textContent = "End Map Talk";
      endBtn2.addEventListener("click", function () { mapTalkEnd(); });
      actions.appendChild(endBtn2);
    }
    pickers.appendChild(actions);
    var status = document.createElement("p");
    status.className = "map-talk-status";
    status.id = "mapTalkPickerStatus";
    pickers.appendChild(status);
    dlg.appendChild(pickers);
    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "action-btn";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", function () { mapTalkClosePicker(); });
    dlg.appendChild(closeBtn);
  }
  function mapTalkShowPickers(show) {
    var pickers = mapTalkPickerDlg ? mapTalkPickerDlg.querySelector("#mapTalkPickers") : null;
    if (pickers) pickers.hidden = !show;
    var paused = mapTalkPickerDlg ? mapTalkPickerDlg.querySelector(".map-talk-paused") : null;
    if (paused) paused.hidden = !!show;
  }
  function mapTalkReadSelection() {
    if (!mapTalkPickerDlg) return null;
    var topicIds = [];
    mapTalkPickerDlg.querySelectorAll("[data-topic-id]:checked").forEach(function (cb) { topicIds.push(cb.getAttribute("data-topic-id")); });
    var archetypeIds = [];
    mapTalkPickerDlg.querySelectorAll("[data-voice-id]:checked").forEach(function (cb) { archetypeIds.push(cb.getAttribute("data-voice-id")); });
    var opEl = mapTalkPickerDlg.querySelector('input[name="mapTalkOp"]:checked');
    var kindEl = mapTalkPickerDlg.querySelector('input[name="mapTalkKind"]:checked');
    var info = mapTalkSkinLine();
    return {
      skinId: (info.skin && info.skin.id) || "",
      skinName: info.name,
      topicIds: topicIds,
      archetypeIds: archetypeIds,
      operation: opEl ? opEl.value : "cross",
      kind: kindEl ? kindEl.value : "discussion"
    };
  }
  async function mapTalkConfirm(dest) {
    var sel = mapTalkReadSelection();
    if (!sel) return;
    var status = mapTalkPickerDlg ? mapTalkPickerDlg.querySelector("#mapTalkPickerStatus") : null;
    if (!sel.topicIds.length || !sel.archetypeIds.length) {
      if (status) status.textContent = "Pick at least one topic and at least one voice.";
      return;
    }
    var started = null;
    try { started = (typeof window.SX.sxMapTalkStart === "function") ? window.SX.sxMapTalkStart(sel) : null; } catch (e) { started = null; }
    if (!started) {
      if (status) status.textContent = "Could not start the map talk — check the selection and try again.";
      return;
    }
    // The talk is started; the destination takes over. The Scribe
    // pack carries both open functions, so it is awaited first (the
    // Option B gate) — a first click must never meet a pack stub.
    mapTalkClosePicker();
    closeScout();
    try { if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe(); } catch (e) { if (window.SX.sxErrLog) window.SX.sxErrLog("map-talk-scribe-load", e); }
    if (dest === "setter") {
      if (typeof window.SX.sxOpenMapTalkSetter === "function") window.SX.sxOpenMapTalkSetter();
    } else {
      if (typeof window.SX.sxOpenMapTalkScribe === "function") window.SX.sxOpenMapTalkScribe();
    }
    syncBtn();
  }
  async function mapTalkResume() {
    // Resume the paused talk in the view it was last in. The
    // underlying view may still be open underneath the picker (menu
    // entry while a map-talk view was open) — closing the picker is
    // enough then. Otherwise re-open the last view.
    mapTalkClosePicker();
    closeScout();
    var view = mapTalkResumeView || (window.SX.sxMapTalkContext && window.SX.sxMapTalkContext.lastView) || "scribe";
    if (view === "setter") {
      try { if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe(); } catch (e) {}
      if (typeof window.SX.sxOpenMapTalkSetter === "function") window.SX.sxOpenMapTalkSetter();
    } else if (view === "steward") {
      if (typeof window.SX.sxMapTalkSetActiveView === "function") window.SX.sxMapTalkSetActiveView("steward");
      goSteward();
    } else if (view === "safety") {
      goSafety();
    } else {
      try { if (window.SX.sxLoadScribe) await window.SX.sxLoadScribe(); } catch (e) {}
      if (typeof window.SX.sxOpenMapTalkScribe === "function") window.SX.sxOpenMapTalkScribe();
    }
    syncBtn();
  }
  function mapTalkEnd() {
    try { if (typeof window.SX.sxMapTalkEnd === "function") window.SX.sxMapTalkEnd(); } catch (e) {}
    mapTalkResumeView = null;
    mapTalkClosePicker();
    syncBtn();
  }
  function mapTalkClosePicker() {
    if (!mapTalkPickerDlg) return;
    try {
      if (window.SX.sxDialog && typeof window.SX.sxDialog.close === "function") window.SX.sxDialog.close(mapTalkPickerDlg);
      else if (typeof mapTalkPickerDlg.close === "function" && mapTalkPickerDlg.open) mapTalkPickerDlg.close();
    } catch (e) {}
  }
  function goMapTalk() {
    closeMenu();
    // Capture the view the talk was last in before the picker opens,
    // so Resume can return to it. The picker never closes the
    // underlying view — it sits above it, and the destination open
    // function takes over from there.
    try { mapTalkResumeView = (typeof window.SX.sxMapTalkGetActiveView === "function") ? window.SX.sxMapTalkGetActiveView() : null; } catch (e) { mapTalkResumeView = null; }
    if (!mapTalkResumeView && window.SX.sxMapTalkContext) mapTalkResumeView = window.SX.sxMapTalkContext.lastView || null;
    mapTalkBuildPicker();
    if (window.SX.sxDialog && typeof window.SX.sxDialog.open === "function") window.SX.sxDialog.open(mapTalkPickerDlg);
    else if (mapTalkPickerDlg && typeof mapTalkPickerDlg.showModal === "function") { try { mapTalkPickerDlg.showModal(); } catch (e) { mapTalkPickerDlg.setAttribute("open", ""); } }
    syncBtn();
  }
  window.SX.sxOpenMapTalk = goMapTalk;

  /* Scan or Import is an ACTION, not a view: it opens the import flow
     through the same entry point the Add menu's Scan or Import button
     uses (#importProfileChoice → ww() in 06d-profile-sheet.js), so the
     origin handling (ordinary create-a-profile import, no pair origin)
     is identical. It must never become the "current view": currentView()
     never returns "import", so no checkmark lands on it and
     currentLabel() never renames the button to it. */
  function goImport() {
    closeMenu();
    if (safetyDlg && safetyDlg.open) closeDialog(safetyDlg);
    closeScout();
    closeScribe();
    closeSetter();
    closeSteward();
    closeListViaRoute();
    var btn = SexcapadesRuntime.DOM.byId("importProfileChoice");
    if (btn) btn.click();
    syncBtn();
  }

  function getMultiSelectCount() {
    try {
      if (window.SexcapadesEngine && window.SexcapadesEngine.State) {
        if (typeof window.SexcapadesEngine.State.getMultiSelectCount === "function") {
          return window.SexcapadesEngine.State.getMultiSelectCount();
        }
        if (typeof window.SexcapadesEngine.State.getMultiSelectIds === "function") {
          var ids = window.SexcapadesEngine.State.getMultiSelectIds();
          if (Array.isArray(ids)) return ids.length;
        }
      }
    } catch (e) { window.SX.sxErrLog("02-view-menu:147", e); }
    var selected = document.querySelectorAll("#profileTabs .profile-tab-button.is-selected, #profileTabs .profile-tab-button.is-multiselected");
    if (selected.length > 0) return selected.length;
    var allTabs = document.querySelectorAll("#profileTabs .profile-tab-button");
    if (allTabs.length === 1) return 1;
    return 0;
  }

  /* -------- View navigation dropdown (pull-down menu, not a modal) -------- */
  function menuItems() {
    return menu ? Array.prototype.slice.call(menu.querySelectorAll("[data-view-target]")) : [];
  }
  function itemEnabled(it) { return !it.classList.contains("is-disabled"); }
  function refreshMenu() {
    var cur = currentView();
    var count = getMultiSelectCount();
    menuItems().forEach(function (it) {
      var v = it.getAttribute("data-view-target");
      /* "import" is an action, not a view: it never carries a checkmark
         (the ✓ comes from aria-checked="true"), and aria-checked is
         invalid on role="menuitem", so leave the attribute off it. */
      if (v !== "import") it.setAttribute("aria-checked", v === cur ? "true" : "false");
      var disabled = false;
      var reason = "";
      // Uniform rule (2026-12-07): the multi-select count gating
      // does not apply inside map-talk mode. When a map-talk context
      // exists (active or paused), the scene views are the map-talk
      // views — available at zero profiles — and the go* functions
      // route to them. The personal gating below runs only when
      // there is no map talk at all.
      var inMapTalk = (typeof window.SX.sxMapTalkHasContext === "function") ? window.SX.sxMapTalkHasContext() : false;
      if (!inMapTalk && (v === "scribe" || v === "steward" || v === "setter" || v === "safety")) {
        if (count < 1) {
          disabled = true;
          reason = "Requires at least 1 profile in multi-select";
        }
      }
      if (disabled) {
        it.classList.add("is-disabled");
        it.setAttribute("aria-disabled", "true");
        it.setAttribute("title", reason);
      } else {
        it.classList.remove("is-disabled");
        it.removeAttribute("aria-disabled");
        it.removeAttribute("title");
      }
    });
  }
  function positionMenu(btn) {
    var r = btn.getBoundingClientRect();
    menu.style.visibility = "hidden";
    menu.hidden = false;
    var mw = menu.offsetWidth, mh = menu.offsetHeight;
    var left = Math.max(8, Math.min(r.left, window.innerWidth - mw - 8));
    var top = r.bottom + 4;
    if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 4);
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    menu.style.visibility = "";
  }
  function focusItem(it) {
    menuItems().forEach(function (x) {
      x.classList.toggle("is-active", x === it);
      x.tabIndex = x === it ? 0 : -1;
    });
    if (it) { try { it.focus({ preventScroll: true }); } catch (e) { it.focus(); } }
  }
  function openMenu(btn) {
    if (!menu || !btn) return;
    if (menu.parentNode !== document.body) document.body.appendChild(menu);
    menuBtn = btn;
    refreshMenu();
    positionMenu(btn);
    btn.setAttribute("aria-expanded", "true");
    var cur = menu.querySelector('[data-view-target="' + currentView() + '"]');
    var enabled = menuItems().filter(itemEnabled);
    focusItem(cur && itemEnabled(cur) ? cur : enabled[0]);
  }
  function closeMenu(refocus) {
    if (!menu) { menuBtn = null; return; }
    var btn = menuBtn;
    menu.hidden = true;
    menuBtn = null;
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      if (refocus) { try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); } }
    }
  }
  function choose(it) {
    if (!it || !itemEnabled(it)) return;
    var btn = menuBtn;
    var v = it.getAttribute("data-view-target");
    if (v === "map") goMap();
    else if (v === "list") goList();
    else if (v === "scout") goScout();
    else if (v === "setter") goSetter();
    else if (v === "safety") goSafety();
    else if (v === "scribe") goScribe();
    else if (v === "steward") goSteward();
    else if (v === "maptalk") goMapTalk();
    else if (v === "import") goImport();
    if (btn && document.contains(btn)) {
      try { btn.focus({ preventScroll: true }); } catch (e) { window.SX.sxErrLog("focus", e); }
    }
  }
  if (menu) menu.addEventListener("click", function (ev) {
    var it = ev.target && ev.target.closest ? ev.target.closest("[data-view-target]") : null;
    if (it && menu.contains(it)) choose(it);
  });
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var btn = t.closest(".view-nav-btn");
    if (btn) {
      ev.preventDefault();
      ev.stopPropagation();
      if (menu && !menu.hidden && menuBtn === btn) closeMenu();
      else openMenu(btn);
      return;
    }
    if (menu && !menu.hidden && !t.closest("#viewNavMenu")) closeMenu();
  }, true);
  document.addEventListener("keydown", function (ev) {
    if (menu && !menu.hidden) {
      if (ev.key === "Escape") { ev.preventDefault(); closeMenu(true); return; }
      if (ev.key === "Tab") { closeMenu(); return; }
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp" || ev.key === "Home" || ev.key === "End") {
        ev.preventDefault();
        var en = menuItems().filter(itemEnabled);
        if (!en.length) return;
        var active = document.activeElement;
        var idx = active ? en.indexOf(active) : -1;
        var nxt;
        if (ev.key === "Home") nxt = en[0];
        else if (ev.key === "End") nxt = en[en.length - 1];
        else if (idx === -1) nxt = ev.key === "ArrowDown" ? en[0] : en[en.length - 1];
        else nxt = ev.key === "ArrowDown" ? en[(idx + 1) % en.length] : en[(idx - 1 + en.length) % en.length];
        focusItem(nxt);
        return;
      }
      if ((ev.key === "Enter" || ev.key === " ") && document.activeElement && menu.contains(document.activeElement)) {
        ev.preventDefault();
        choose(document.activeElement);
        return;
      }
    } else {
      var b = ev.target && ev.target.closest ? ev.target.closest(".view-nav-btn") : null;
      if (b && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) {
        ev.preventDefault();
        openMenu(b);
      }
    }
  }, true);
  window.addEventListener("resize", function () { closeMenu(); });
  window.addEventListener("scroll", function () { if (menu && !menu.hidden) closeMenu(); }, true);
  }
  boot();
})();
});


/* ---- module: view-nav-labels & list-ondeck (folded from patches) ---- */
window.SX.sxInit(function () {
(function () {
  function boot() {
  var listDlg = SexcapadesRuntime.DOM.byId("outlineDialog");
  var safetyDlg = SexcapadesRuntime.DOM.byId("safetyDialog");
  var scribeDlg = SexcapadesRuntime.DOM.byId("scribeDialog");
  var scribeChoiceDlg = SexcapadesRuntime.DOM.byId("scribeChoiceDialog");
  var scoutDlg = SexcapadesRuntime.DOM.byId("sceneScoutDialog");
  var setterDlg = SexcapadesRuntime.DOM.byId("negotiationDialog");
  var stewardDlg = SexcapadesRuntime.DOM.byId("stewardRoom");
  function listLabel() {
    try {
      if (typeof window.SX.sxOnDeckTotal === "function") {
        var tab = document.querySelector('#profileTabs .profile-tab-button[aria-selected="true"][data-view]');
        var pid = tab ? tab.getAttribute("data-view") : "__empty-profile-preview__";
        if (pid && window.SX.sxOnDeckTotal(pid) > 0) return "On Deck";
      }
    } catch (e) { if (window.SX.sxErrLog) window.SX.sxErrLog("list-label", e); }
    return "Hot List";
  }
  function currentLabel() {
    // Map Talk (2026-12-07): the header reads "Map Talk" throughout
    // a map talk, whatever view the talk is in.
    if (typeof window.SX.sxMapTalkIsActive === "function" && window.SX.sxMapTalkIsActive()) return "Map Talk";
    if (scoutDlg && scoutDlg.open) return "Scene Scout";
    if (setterDlg && setterDlg.open) return "Scene Setter";
    if ((scribeDlg && scribeDlg.open) || (scribeChoiceDlg && scribeChoiceDlg.open)) return "Scene Scribe";
    if (safetyDlg && safetyDlg.open) return "Scene Sentinel";
    if (stewardDlg && stewardDlg.open) return "Scene Steward";
    if (listDlg && listDlg.open) return listLabel();
    if (/^#\/?(?:app\/)?compare\/?$/i.test(String(location.hash || ""))) return "Compare";
    return "Hypermap";
  }
  function sync() {
    var label = currentLabel() + " ▾";
    var btns = document.querySelectorAll(".view-nav-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].textContent = label;
      btns[i].setAttribute("aria-haspopup", "menu");
      btns[i].removeAttribute("aria-pressed");
    }
  }
  window.SX.sxSyncViewButton = sync;
  window.SX.sxCurrentViewLabel = currentLabel;
  window.SX.sxListLabel = listLabel;
  try {
    if (String(location.hash || '') === '#sentinel') {
      try { history.replaceState(null, '', '#app/map'); } catch (e) { window.SX.sxErrLog("sentinel-route", e); }
      setTimeout(function () { if (window.SX.sxOpenSentinel) window.SX.sxOpenSentinel(); }, 400);
    }
  } catch (e) { window.SX.sxErrLog("sentinel-open", e); }
  window.addEventListener('message', function (ev) {
    try {
      // Origin check (BYOK plan Phase 0.3): only this app's own origin —
      // the service worker's notification click — may open Scene Sentinel.
      if (!ev || ev.origin !== window.location.origin) return;
      if (ev.data && ev.data.type === 'sexcapades-open-sentinel' && window.SX.sxOpenSentinel) window.SX.sxOpenSentinel();
    } catch (e) { window.SX.sxErrLog("sentinel-message", e); }
  });
  if (window.MutationObserver) {
    var dlgs = [listDlg, safetyDlg, scribeDlg, scribeChoiceDlg, scoutDlg, setterDlg, stewardDlg];
    for (var j = 0; j < dlgs.length; j++) {
      if (dlgs[j]) new MutationObserver(sync).observe(dlgs[j], { attributes: true, attributeFilter: ["open"] });
    }
  }
  window.addEventListener("hashchange", sync);
  sync();

  // On Deck list item label following
  var item = document.querySelector('#viewNavMenu [data-view-target="list"]');
  if (item) {
    var queued = false;
    function refreshListLabel() {
      var label = (typeof window.SX.sxListLabel === "function") ? window.SX.sxListLabel() : "Hot List";
      if (item.textContent !== label) item.textContent = label;
      if (item.getAttribute("data-tooltip-name") !== label) item.setAttribute("data-tooltip-name", label);
    }
    function refreshSoon() {
      if (queued) return;
      queued = true;
      var tm = window.SexcapadesRuntime && SexcapadesRuntime.TimerManager;
      var raf = (tm && typeof tm.requestAnimationFrame === "function") ? function (cb) { return tm.requestAnimationFrame(cb); } : function (cb) { return window.requestAnimationFrame(cb); };
      raf(function () { queued = false; refreshListLabel(); });
    }
    refreshListLabel();
    var tabs = SexcapadesRuntime.DOM.byId("profileTabs");
    if (tabs && window.MutationObserver) new MutationObserver(refreshSoon).observe(tabs, { childList: true, subtree: true, attributes: true });
    var count = SexcapadesRuntime.DOM.byId("outlineHeaderCount");
    if (count && window.MutationObserver) new MutationObserver(function () {
      refreshSoon();
      if (typeof window.SX.sxSyncViewButton === "function") window.SX.sxSyncViewButton();
    }).observe(count, { childList: true, characterData: true, subtree: true });
    document.addEventListener("click", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest(".view-nav-btn")) refreshListLabel();
    }, true);
  }
  }
  boot();
})();
});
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

  function showNote(text) {
    if (!note) return;
    if (note.parentNode !== document.body) document.body.appendChild(note);
    note.textContent = text;
    note.hidden = false;
    if (noteTimer) clearTimeout(noteTimer);
    noteTimer = setTimeout(function () {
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
        var pagePath = window.location.pathname || "/hosted/app.html";
        window.location.href = "https://" + targetHost + pagePath + (window.location.hash || "");
        return;
      }
    }

    /* Local dev, localhost, file://, staging, or QA: use in-place runtime skin loading */
    var loader = window.FlexcapadesSkins;
    if (loader && typeof loader.load === "function") {
      loader.load(skin, skinName(item)).then(function () {
        markCurrent(skin);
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
      window.location.href = u.pathname + u.search + u.hash;
    } catch (_) {
      window.location.href = "?skin=" + encodeURIComponent(skin);
    }
  }
  menu.addEventListener("click", function (ev) {
    var it = ev.target && ev.target.closest ? ev.target.closest("[data-skin]") : null;
    if (it && menu.contains(it)) choose(it);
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
    brandClickTimer = setTimeout(function () {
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
  window.addEventListener("scroll", function () { if (menuOpen()) closeMenu(); }, true);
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
/* ---- module: app-docs-dropdown ----
   App banner "?" review callout toggles a skin-aware documentation menu.
   Includes submenu flyouts for Glossary and FAQ, skin-aware link routing,
   and hiding Compare on skins that don't support it. */
window.SX.sxInit(function () {
(function () {
  function boot() {
    var trigger = document.getElementById("reviewLink");
    var docsMenu = document.getElementById("appDocsMenu");
    if (!trigger || !docsMenu) return;

    var glossaryTrigger = document.getElementById("appDocsGlossaryTrigger");
    var glossaryFlyout = document.getElementById("appDocsGlossaryFlyout");
    var faqTrigger = document.getElementById("appDocsFaqTrigger");
    var faqFlyout = document.getElementById("appDocsFaqFlyout");
    var compareItem = document.getElementById("appCompareLinkItem");
    var openFlyoutEl = null;
    var openFlyoutTrigger = null;

    function detectActiveSkin() {
      if (typeof window.SX.SX_RESOLVE_SKIN === "function") {
        return window.SX.SX_RESOLVE_SKIN(window.location.hostname);
      }
      if (typeof window.SX.sxAnalyticsSkin === "function") {
        return window.SX.sxAnalyticsSkin();
      }
      return window.SX.SX_ACTIVE_SKIN || "sexcapades";
    }

    function updateSkinLinks(skinId) {
      var id = String(skinId || detectActiveSkin()).toLowerCase();
      var isPolis = id.indexOf("polis") !== -1;
      var isSex = id.indexOf("sex") !== -1;
      if (compareItem) {
        if (!isSex && !isPolis) {
          compareItem.style.display = "none";
        } else {
          compareItem.style.display = "";
          if (isPolis) compareItem.setAttribute("href", "/compare");
          else compareItem.setAttribute("href", "/hosted/compare.html");
        }
      }
      try {
        var sp = new URLSearchParams(window.location.search || "").get("skin");
        if (sp) {
          var links = docsMenu.querySelectorAll("a[href^='/hosted/'], a[href^='/']");
          links.forEach(function (a) {
            var href = a.getAttribute("href");
            if (href && href.indexOf("skin=") === -1) {
              var joiner = href.indexOf("?") === -1 ? "?" : "&";
              a.setAttribute("href", href + joiner + "skin=" + encodeURIComponent(sp));
            }
          });
          if (glossaryFlyout) {
            glossaryFlyout.querySelectorAll("a").forEach(function (a) {
              var href = a.getAttribute("href");
              if (href && href.indexOf("skin=") === -1) {
                var hashIdx = href.indexOf("#");
                var base = hashIdx === -1 ? href : href.slice(0, hashIdx);
                var frag = hashIdx === -1 ? "" : href.slice(hashIdx);
                var joiner = base.indexOf("?") === -1 ? "?" : "&";
                a.setAttribute("href", base + joiner + "skin=" + encodeURIComponent(sp) + frag);
              }
            });
          }
          if (faqFlyout) {
            faqFlyout.querySelectorAll("a").forEach(function (a) {
              var href = a.getAttribute("href");
              if (href && href.indexOf("skin=") === -1) {
                var hashIdx = href.indexOf("#");
                var base = hashIdx === -1 ? href : href.slice(0, hashIdx);
                var frag = hashIdx === -1 ? "" : href.slice(hashIdx);
                var joiner = base.indexOf("?") === -1 ? "?" : "&";
                a.setAttribute("href", base + joiner + "skin=" + encodeURIComponent(sp) + frag);
              }
            });
          }
        }
      } catch (e) { window.SX.sxErrLog("04-docs-dropdown-breadcrumbs:79", e); }
    }

    if (window.SX.SX_WHEN_SKIN_READY) {
      window.SX.SX_WHEN_SKIN_READY(updateSkinLinks);
    } else {
      updateSkinLinks();
    }

    function positionDocsMenu() {
      var r = trigger.getBoundingClientRect();
      docsMenu.style.visibility = "hidden";
      docsMenu.hidden = false;
      var mw = docsMenu.offsetWidth;
      var mh = docsMenu.offsetHeight;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var left = r.right - mw;
      if (left < 8) left = 8;
      if (left + mw > vw - 8) left = Math.max(8, vw - mw - 8);
      var top = r.bottom + 6;
      if (top + mh > vh - 8) top = Math.max(8, r.top - mh - 6);
      docsMenu.style.left = left + "px";
      docsMenu.style.top = top + "px";
      docsMenu.style.visibility = "";
    }

    function positionFlyout(trig, flyout) {
      var row = trig.getBoundingClientRect();
      var menu = docsMenu.getBoundingClientRect();
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      flyout.style.visibility = "hidden";
      flyout.hidden = false;
      var fw = flyout.offsetWidth;
      var fh = flyout.offsetHeight;
      var left = menu.left - fw - 4;
      if (left < 8) left = menu.right + 4;
      if (left + fw > vw - 8 && left < 8) {
        left = Math.max(8, (vw - fw) / 2);
      }
      var top = row.top;
      if (top + fh > vh - 8) top = Math.max(8, vh - fh - 8);
      flyout.style.left = left + "px";
      flyout.style.top = top + "px";
      flyout.style.visibility = "";
    }

    function closeFlyout(refocus) {
      if (!openFlyoutEl) return;
      var trig = openFlyoutTrigger;
      openFlyoutEl.hidden = true;
      if (trig) trig.setAttribute("aria-expanded", "false");
      openFlyoutEl = null;
      openFlyoutTrigger = null;
      if (refocus && trig) trig.focus();
    }

    function openFlyout(trig, flyout) {
      if (openFlyoutEl === flyout) { closeFlyout(false); return; }
      closeFlyout(false);
      flyout.hidden = false;
      trig.setAttribute("aria-expanded", "true");
      openFlyoutEl = flyout;
      openFlyoutTrigger = trig;
      positionFlyout(trig, flyout);
      var first = flyout.querySelector("a, button");
      if (first) first.focus();
    }

    function wireSubmenu(trig, flyout) {
      if (!trig || !flyout) return;
      trig.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openFlyout(trig, flyout);
      });
      trig.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
          ev.preventDefault();
          openFlyout(trig, flyout);
        }
      });
      flyout.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" || ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
          ev.preventDefault();
          ev.stopPropagation();
          closeFlyout(true);
        }
      });
    }

    wireSubmenu(glossaryTrigger, glossaryFlyout);
    wireSubmenu(faqTrigger, faqFlyout);

    function closeDocsMenu(refocus) {
      closeFlyout(false);
      docsMenu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (refocus) { try { trigger.focus(); } catch (e) { window.SX.sxErrLog("04-docs-dropdown-breadcrumbs:177", e); } }
    }

    function openDocsMenu() {
      updateSkinLinks();
      docsMenu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      positionDocsMenu();
      var first = docsMenu.querySelector("a, button");
      if (first) first.focus();
    }

    trigger.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (docsMenu.hidden) openDocsMenu();
      else closeDocsMenu();
    });

    trigger.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        if (docsMenu.hidden) openDocsMenu();
      }
    });

    document.addEventListener("click", function (ev) {
      if (docsMenu.hidden) return;
      var t = ev.target;
      if (t && (trigger.contains(t) || docsMenu.contains(t) || (openFlyoutEl && openFlyoutEl.contains(t)))) return;
      closeDocsMenu();
    }, true);

    document.addEventListener("keydown", function (ev) {
      if (docsMenu.hidden) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeDocsMenu(true);
      }
    }, true);

    window.addEventListener("resize", function () {
      if (!docsMenu.hidden) closeDocsMenu();
    });
    window.addEventListener("scroll", function () {
      if (!docsMenu.hidden) closeDocsMenu();
    }, true);
  }
  boot();
})();
});

window.SX.sxInit(function () {
(function () {
  var CODES = { "Power exchange": "POWEREX", "Bondage & restriction": "BONDAGE", "Impact, pain & body modification": "IMPACT", "Sensation & atmosphere": "SENSATN", "Roleplay & identity": "ROLEPLY", "Clothing, materials & objects": "CLOTHNG", "Body focus & appearance": "BODYFOCS", "Psychological dynamics": "PSYCHOL", "Watching, exposure & settings": "WATCHNG", "Partner configurations": "PARTNER", "Sex acts": "SEXACTS", "Positions": "POSITION", "Orgasm & reproductive play": "ORGASM", "Fluids & messy play": "FLUIDS", "Primal & pursuit": "PRIMAL", "Service & ritual": "SERVICE", "Fantasy & transformation": "FANTASY", "Connection & aftercare": "CONNECT" };
  var style = document.createElement("style");
  style.textContent = ".sx-path-line{display:block;color:var(--muted);font-size:11px;line-height:1.3;letter-spacing:.01em;white-space:normal}";
  document.head.appendChild(style);
  function branchTitle(details) {
    var el = details.querySelector(":scope > * > .outline-branch-title");
    return el ? el.textContent.trim() : "";
  }
  function pathFor(row) {
    var label = row.querySelector(".outline-topic-label");
    if (!label) return "";
    var name = label.textContent.trim();
    if (!name) return "";
    var titles = [], n = row.parentElement;
    while (n && n.id !== "outlineDialog") {
      /* Ladder phase branches are skipped (owner ruling, 2026-11-30):
         the phase heading already carries the phase and ladder names,
         so repeating them as a path line on every topic in the phase
         is noise. Category branches still contribute their codes. */
      if (n.matches && n.matches("details.outline-branch") && !n.matches("details.outline-phase-branch")) {
        var tt = branchTitle(n);
        if (tt && tt !== name) titles.unshift(CODES[tt] || tt);
      }
      n = n.parentElement;
    }
    if (!titles.length) return "";
    titles.push(name);
    return titles.join("\u203a");
  }
  function applyRow(row) {
    var path = pathFor(row);
    if (!path) {
      var copyEl = row.querySelector(".outline-topic-copy");
      var stale = copyEl && copyEl.querySelector(":scope > .sx-path-line");
      if (stale) stale.remove();
      return;
    }
    var label = row.querySelector(".outline-topic-label");
    /* No native title on the topic name (2026-11-19): the name already
       shows the shared description popup on hover, and a browser title
       would arrive ~a second later and overlap it. The path itself
       stays visible as the .sx-path-line under the name. */
    if (label && label.title) label.removeAttribute("title");
    var copy = row.querySelector(".outline-topic-copy");
    if (!copy) return;
    var line = copy.querySelector(":scope > .sx-path-line");
    if (!line) { line = document.createElement("small"); line.className = "sx-path-line"; copy.appendChild(line); }
    if (line.textContent !== path) line.textContent = path;
  }
  function scan(root) {
    (root || document).querySelectorAll(".outline-row").forEach(applyRow);
  }
  var dlg = document.getElementById("outlineDialog");
  if (!dlg) return;
  var pending = null;
  function schedule() {
    if (pending) return;
    pending = setTimeout(function () { pending = null; scan(dlg); }, 80);
  }
  try { new MutationObserver(schedule).observe(dlg, { childList: true, subtree: true }); } catch (e) { window.SX.sxErrLog("list-path-observe", e); }
  dlg.addEventListener("toggle", schedule, true);
  scan(dlg);
})();
});
