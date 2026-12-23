/* ---- module: ui-wiring (folded from patches.js) ---- */

var SX_SHELL_COLLECT_URL = '/hosted/api/collect.php';
function sxShellOnLiveHost() {
  return location.hostname === 'sexcapades.io' || location.hostname === 'www.sexcapades.io';
}

/* ---- visitor-counter ---- */
window.SX.sxInit(function () {
(function() {
  function counterElements() {
    return document.querySelectorAll('#appAboutDialog .about-visitor-count');
  }

  function renderUnavailable() {
    counterElements().forEach(function(el) {
      el.replaceChildren();
      el.textContent = '—';
      el.classList.add('is-unavailable');
      el.setAttribute('aria-label', 'Site visitors unavailable');
      el.title = 'Visitor count unavailable';
    });
  }

  function renderCount(value) {
    var number = Number(value);
    if (!Number.isFinite(number) || number < 0) throw new Error('Invalid visitor count');
    var digits = String(Math.floor(number)).padStart(6, '0');
    counterElements().forEach(function(el) {
      var fragment = document.createDocumentFragment();
      digits.split('').forEach(function(ch) {
        var digit = document.createElement('span');
        digit.className = 'odo-digit';
        digit.textContent = ch;
        fragment.appendChild(digit);
      });
      el.replaceChildren(fragment);
      el.classList.remove('is-unavailable');
      el.setAttribute('aria-label', number + ' site visitors');
      el.removeAttribute('title');
    });
  }

  function resolveCurrentSkin() {
    try {
      if (typeof window.SX.SX_RESOLVE_SKIN === 'function') {
        var r = window.SX.SX_RESOLVE_SKIN(location.hostname);
        if (r) return String(r).toLowerCase();
      }
      if (typeof window.SX.sxAnalyticsSkin === 'function') {
        var s = window.SX.sxAnalyticsSkin();
        if (s) return String(s).toLowerCase();
      }
    } catch (e) { window.SX.sxErrLog("08-ui-wiring:54", e); }
    return 'sexcapades';
  }

  function fetchCount() {
    var skinId = resolveCurrentSkin();
    fetch(SX_SHELL_COLLECT_URL + '?action=get_stats&skin=' + encodeURIComponent(skinId))
      .then(function(response) {
        if (!response.ok) throw new Error('Visitor count request failed');
        return response.json();
      })
      .then(function(data) {
        renderCount(data && data.unique_visitors);
      })
      .catch(function() {
        renderUnavailable();
      });
  }

  function initCounter() {
    var about = SexcapadesRuntime.DOM.byId('appAboutDialog');
    if (!about || about.querySelector('.about-visitor-count')) return;

    var wrap = document.createElement('div');
    wrap.className = 'about-counter-wrap';
    var label = document.createElement('div');
    label.className = 'about-counter-label';
    label.textContent = 'Site visitors';
    var count = document.createElement('div');
    count.className = 'about-visitor-count is-unavailable';
    count.setAttribute('role', 'status');
    count.setAttribute('aria-live', 'polite');
    count.setAttribute('aria-label', 'Site visitors unavailable');
    count.title = 'Visitor count unavailable';
    count.textContent = '—';
    wrap.appendChild(label);
    wrap.appendChild(count);
    about.appendChild(wrap);

    var lastFetchedSkin = '';
    function requestWhenOpen() {
      if (!about.open) return;
      var curSkin = resolveCurrentSkin();
      if (lastFetchedSkin === curSkin && !count.classList.contains('is-unavailable')) return;
      lastFetchedSkin = curSkin;
      fetchCount();
    }
    var observer = new MutationObserver(requestWhenOpen);
    observer.observe(about, {attributes: true, attributeFilter: ['open']});
    requestWhenOpen();
  }

  initCounter();
})();
});


/* ---- survey-consent ---- */
window.SX.sxInit(function () {
(function() {
  var surveyOptedIn = true;
  window.SX.sxSurveyOptedIn = function(){ return surveyOptedIn; };
  function applySurveyConsent(){
    document.querySelectorAll('[data-survey-consent]').forEach(function(control){ control.checked = surveyOptedIn; });
  }
  function wireSurveyConsent(control){
    if (control.__sxSurveyWired) { control.checked = surveyOptedIn; return; }
    control.__sxSurveyWired = true;
    control.checked = surveyOptedIn;
    control.addEventListener('change', function(){ surveyOptedIn = control.checked; applySurveyConsent(); });
  }
  function initSurveyConsent(){
    document.querySelectorAll('[data-survey-consent]').forEach(wireSurveyConsent);
    if (window.MutationObserver && document.body) {
      new MutationObserver(function(records){
        records.forEach(function(record){
          record.addedNodes.forEach(function(node){
            if (node.nodeType !== 1) return;
            if (window.SVGElement && node instanceof window.SVGElement) return;
            if (node.matches && node.matches('[data-survey-consent]')) wireSurveyConsent(node);
            if (node.querySelectorAll) node.querySelectorAll('[data-survey-consent]').forEach(wireSurveyConsent);
          });
        });
      }).observe(document.body, {childList: true, subtree: true});
    }
  }
  initSurveyConsent();
})();
});


/* ---- unmapped-fetish-share ---- */
window.SX.sxInit(function () {
(function() {
  var row = SexcapadesRuntime.DOM.byId('unmappedShareRow');
  var box = SexcapadesRuntime.DOM.byId('shareUnmappedFetishes');
  var preview = SexcapadesRuntime.DOM.byId('converterPreview');
  var guide = SexcapadesRuntime.DOM.byId('fetlifeGuide');
  var apply = SexcapadesRuntime.DOM.byId('applyConverter');
  if (!row || !box || !preview || !apply) return;
  function syncVisibility(){
    var fetlifeMode = !!(guide && !guide.hidden);
    var hasUnmapped = !!(window.SX.sxUnmappedShare && window.SX.sxUnmappedShare.length);
    row.hidden = !(fetlifeMode && !preview.hidden && hasUnmapped);
    var labelSpan = row.querySelector('span');
    var dlgTitle = SexcapadesRuntime.DOM.byId('converterTitle');
    var isBdsm = !!(dlgTitle && /bdsmtest/i.test(dlgTitle.textContent || ''));
    if (labelSpan) {
      labelSpan.textContent = isBdsm
        ? 'Help improve imports by sharing unmatched role names anonymously'
        : 'Help improve imports by sharing unmatched fetish names anonymously';
    }
    if (row.title) {
      row.title = isBdsm
        ? 'Sharing unmatched role names helps us improve the importer so it can handle more role lists.'
        : 'Sharing unmatched fetish names helps us improve the importer so it can handle more\'s fetish lists.';
    }
  }
  function observe(el){
    if (el && window.MutationObserver) new MutationObserver(syncVisibility).observe(el, {attributes: true, attributeFilter: ['hidden']});
  }
  observe(preview);
  observe(guide);
  document.addEventListener('click', function(){ SexcapadesRuntime.TimerManager.setTimeout(syncVisibility, 0); }, true);
  syncVisibility();
  var sentFor = null;
  apply.addEventListener('click', function(){
    if (!box.checked || row.hidden) return;
    if (!sxShellOnLiveHost()) return;
    var items = window.SX.sxUnmappedShare;
    if (!items || !items.length || sentFor === items) return;
    sentFor = items;
    var seen = {}, payload = [];
    items.forEach(function(item){
      if (!item || !item.fetish_name) return;
      var type = item.list_type === 'curious' ? 'curious' : 'into';
      var key = String(item.fetish_name).toLowerCase() + '|' + type;
      if (seen[key]) return;
      seen[key] = true;
      payload.push({name: item.fetish_name, list_type: type});
    });
    if (!payload.length) return;
    var uuid = '';
    try { uuid = typeof window.SX.sxAnonUuid === 'function' ? String(window.SX.sxAnonUuid() || '') : ''; } catch (e) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("anon-uuid", e); }
    try {
      fetch(SX_SHELL_COLLECT_URL + '?action=unmapped', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'unmapped', uuid: uuid, fetishes: payload}),
        keepalive: true
      }).catch(function (e) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("analytics-beacon", e); });
    } catch (e) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("analytics-beacon", e); }
  });
})();
});


/* ---- scribe-gate ---- */
window.SX.sxInit(function () {
(function() {
  function ratingCount(){
    var counter = SexcapadesRuntime.DOM.byId('ratedCount');
    if(!counter) return 0;
    var match = String(counter.textContent || '').replace(/,/g, '').match(/\d+/);
    return match ? Number(match[0]) : 0;
  }
  function syncScribeGate(){
    var hasRatings = ratingCount() > 0;
    var tabs = SexcapadesRuntime.DOM.byId('profileTabs');
    var hasTab = tabs && tabs.querySelector('.profile-tab-button,button');
    var show = hasRatings || !!hasTab;
    var zone = document.querySelector('.scribe-zone');
    var separator = document.querySelector('.scribe-separator');
    if(zone) zone.hidden = !show;
    if(separator) separator.hidden = !show;
  }
  function initScribeGate(){
    var counter = SexcapadesRuntime.DOM.byId('ratedCount');
    syncScribeGate();
    if(counter) new MutationObserver(syncScribeGate).observe(counter, {childList: true, characterData: true, subtree: true});
  }
  initScribeGate();
})();
});


/* ---- sentinel-toolbar-gate ---- */
window.SX.sxInit(function () {
(function() {
  var sentinelBtn = document.getElementById('openSentinel');
  var setterBtn = document.getElementById('openNegotiation');
  if(!sentinelBtn) return;
  function syncSentinelGate(){
    if(setterBtn) sentinelBtn.hidden = !!setterBtn.hidden;
  }
  sentinelBtn.addEventListener('click', function() {
    if(window.SX.sxOpenSentinel) window.SX.sxOpenSentinel();
  });
  syncSentinelGate();
  if(setterBtn && typeof MutationObserver === "function"){
    new MutationObserver(syncSentinelGate).observe(setterBtn, {attributes: true, attributeFilter: ["hidden"]});
  }
  var tabs = document.getElementById('profileTabs');
  if(tabs && typeof MutationObserver === "function"){
    new MutationObserver(function(){ try{ SexcapadesRuntime.TimerManager.setTimeout(syncSentinelGate, 0); } catch(e){ syncSentinelGate(); } }).observe(tabs, {childList: true, subtree: true});
  }
})();
});


/* ---- take-test & source tooltip wiring ---- */
window.SX.sxInit(function () {
(function () {
  var tip = SexcapadesRuntime.DOM.byId("sourceTip");
  var tipName = SexcapadesRuntime.DOM.byId("sourceTipName");
  var tipNote = SexcapadesRuntime.DOM.byId("sourceTipNote");
  var tipLink = SexcapadesRuntime.DOM.byId("sourceTipLink");
  var anchor = null, hideTimer = 0;
  function cancelHide() { if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; } }
  function hideTip() { cancelHide(); anchor = null; if (tip) tip.hidden = true; }
  function scheduleHide() { cancelHide(); hideTimer = SexcapadesRuntime.TimerManager.setTimeout(hideTip, 300); }
  function showTip(el) {
    if (!tip || !el) return;
    cancelHide();
    anchor = el;
    tipName.textContent = el.getAttribute("data-source-name") || "";
    tipNote.textContent = el.getAttribute("data-source-note") || "";
    var url = el.getAttribute("data-source-url") || "";
    if (url) {
      tipLink.hidden = false;
      tipLink.href = url;
      tipLink.textContent = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    } else {
      tipLink.hidden = true;
      tipLink.removeAttribute("href");
      tipLink.textContent = "";
    }
    var host = el.closest("dialog") || document.body;
    if (tip.parentNode !== host) host.appendChild(tip);
    tip.hidden = false;
    var r = el.getBoundingClientRect();
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = r.right + 12;
    if (left + tw > window.innerWidth - 8) left = Math.max(8, r.left - tw - 12);
    var top = r.top + (r.height - th) / 2;
    top = Math.max(8, Math.min(window.innerHeight - th - 8, top));
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }
  document.addEventListener("mouseover", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-source-name]") : null;
    if (el) { showTip(el); return; }
    if (tip && ev.target && tip.contains(ev.target)) cancelHide();
  });
  document.addEventListener("mouseout", function (ev) {
    if (!anchor) return;
    var to = ev.relatedTarget;
    if (to && (anchor.contains(to) || (tip && tip.contains(to)))) return;
    if (ev.target && (anchor.contains(ev.target) || (tip && tip.contains(ev.target)))) scheduleHide();
  });
  document.addEventListener("focusin", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-source-name]") : null;
    if (el) showTip(el);
  });
  document.addEventListener("focusout", function (ev) {
    if (!anchor) return;
    var to = ev.relatedTarget;
    if (to && (anchor.contains(to) || (tip && tip.contains(to)))) return;
    scheduleHide();
  });
  var sourceTfEl = null, sourceTfUntil = 0, sourceTfBlock = null;
  document.addEventListener("pointerdown", function (ev) {
    if (ev.pointerType === "mouse") return;
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-source-name][data-tooltip-tap-first]") : null;
    if (!el) return;
    var now = performance.now();
    if (sourceTfEl === el && now < sourceTfUntil) { sourceTfEl = null; sourceTfUntil = 0; sourceTfBlock = null; hideTip(); return; }
    sourceTfEl = el; sourceTfUntil = now + 3200; sourceTfBlock = el; showTip(el);
    ev.preventDefault(); ev.stopImmediatePropagation();
  }, true);
  document.addEventListener("click", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-source-name][data-tooltip-tap-first]") : null;
    if (el && sourceTfBlock === el) { sourceTfBlock = null; ev.preventDefault(); ev.stopImmediatePropagation(); }
  }, true);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") hideTip(); });
  if (tip) {
    tip.addEventListener("mouseenter", cancelHide);
    tip.addEventListener("mouseleave", scheduleHide);
  }
  var toggle = SexcapadesRuntime.DOM.byId("takeTestToggle");
  var menu = SexcapadesRuntime.DOM.byId("takeTestMenu");
  function closeMenu() {
    if (menu) menu.hidden = true;
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var willOpen = menu.hidden;
      menu.hidden = !willOpen;
      toggle.setAttribute("aria-expanded", String(willOpen));
    });
    menu.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-profile-details-converter]")) closeMenu();
    });
    document.addEventListener("click", function (ev) {
      if (!menu.hidden && !(ev.target && ev.target.closest && ev.target.closest("#takeTestDropdown"))) closeMenu();
    });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeMenu(); });
  }
})();
});


/* ---- references dialog wiring ---- */
window.SX.sxInit(function () {
(function () {
  var dlg = SexcapadesRuntime.DOM.byId("referencesDialog");
  function openRefs() { window.SX.sxDialog.open(dlg); }
  function closeRefs() { window.SX.sxDialog.close(dlg); }
  var closeBtn = SexcapadesRuntime.DOM.byId("closeReferences");
  if (closeBtn) closeBtn.addEventListener("click", closeRefs);
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target : null;
    if (!t) return;
    var opener = t.closest("[data-open-references]");
    if (opener) { ev.preventDefault(); openRefs(); }
    var conv = t.closest("[data-converter],[data-import-converter],[data-profile-details-converter]");
    var det = SexcapadesRuntime.DOM.byId("fetlifeHowDetails");
    if (conv && det) {
      var kind = conv.getAttribute("data-converter") || conv.getAttribute("data-import-converter") || conv.getAttribute("data-profile-details-converter");
      det.hidden = kind !== "fetlife";
    }
  });
  function checkHash() { if (/#\/?references\/?$/i.test(window.location.hash || "")) openRefs(); }
  window.addEventListener("hashchange", checkHash);
  checkHash();
})();
});


/* ---- fetlife mapping editor ---- */
window.SX.sxInit(function () {
(function () {
  var dlg = SexcapadesRuntime.DOM.byId("fetlifeMapDialog");
  if (!dlg) return;
  var chooseEl = SexcapadesRuntime.DOM.byId("fetlifeMapChoose");
  var searchEl = SexcapadesRuntime.DOM.byId("fetlifeMapSearch");
  var resultEl = SexcapadesRuntime.DOM.byId("fetlifeMapResult");
  var addRowEl = SexcapadesRuntime.DOM.byId("fetlifeMapAddRow");
  var countEl = SexcapadesRuntime.DOM.byId("fetlifeMapCount");
  var tableBody = SexcapadesRuntime.DOM.byId("fetlifeMapRows");
  var downloadBtn = SexcapadesRuntime.DOM.byId("fetlifeMapDownload");
  var resetBtn = SexcapadesRuntime.DOM.byId("fetlifeMapReset");
  var editedEl = SexcapadesRuntime.DOM.byId("fetlifeMapEdited");
  var addTextEl = SexcapadesRuntime.DOM.byId("fetlifeMapAddText");
  var addBtn = SexcapadesRuntime.DOM.byId("fetlifeMapAddBtn");
  var editEl = SexcapadesRuntime.DOM.byId("fetlifeMapEdit");
  var editTitleEl = SexcapadesRuntime.DOM.byId("fetlifeMapEditTitle");
  var editNameEl = SexcapadesRuntime.DOM.byId("fetlifeMapEditName");
  var editTargetSearchEl = SexcapadesRuntime.DOM.byId("fetlifeMapEditTargetSearch");
  var editTargetEl = SexcapadesRuntime.DOM.byId("fetlifeMapEditTarget");
  var editTargetPathEl = SexcapadesRuntime.DOM.byId("fetlifeMapEditTargetPath");
  var editSideEl = SexcapadesRuntime.DOM.byId("fetlifeMapEditSide");
  var editMsgEl = SexcapadesRuntime.DOM.byId("fetlifeMapEditMsg");
  var editSaveBtn = SexcapadesRuntime.DOM.byId("fetlifeMapEditSave");
  var editCancelBtn = SexcapadesRuntime.DOM.byId("fetlifeMapEditCancel");
  var editRemoveBtn = SexcapadesRuntime.DOM.byId("fetlifeMapEditRemove");
  var editingKey = null;

  function openEditor() {
    window.SX.sxDialog.open(dlg);
    if (window.SX.fetlifeMap) { renderTable(); return; }
    if (countEl) countEl.textContent = "Loading mappings\u2026";
    if (window.SX.sxLoadImporters) {
      window.SX.sxLoadImporters().then(renderTable).catch(function (e) {
        if (countEl) countEl.textContent = "Mappings could not load.";
        if (window.SX.sxErrLog) window.SX.sxErrLog("08-ui-wiring:fetlifeMap", e);
      });
    }
  }
  function closeEditor() { window.SX.sxDialog.close(dlg); }

  var openBtn = SexcapadesRuntime.DOM.byId("openFetlifeMap");
  if (openBtn) openBtn.addEventListener("click", openEditor);
  var closeBtn = SexcapadesRuntime.DOM.byId("closeFetlifeMap");
  if (closeBtn) closeBtn.addEventListener("click", closeEditor);

  document.addEventListener("keydown", function (ev) {
    if (ev.ctrlKey && ev.shiftKey && (ev.key === "M" || ev.key === "m")) {
      ev.preventDefault();
      if (dlg.open) closeEditor(); else openEditor();
    }
  });

