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
