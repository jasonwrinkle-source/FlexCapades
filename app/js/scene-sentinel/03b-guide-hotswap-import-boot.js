  function guideHotSwap(rawText, opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var extracted = extractDelimitedGuideBlock(rawText);
    if (!extracted.parsed.steps.length) {
      return { ok: false, reason: "no_steps", extracted: extracted };
    }
    var setterBaseline = SexcapadesRuntime.DOM.byId("setterPlayGuideText");
    var baselineText = String(state.guide.text || (setterBaseline && setterBaseline.value) || "");
    var baselineSteps = state.guide.steps.length ? state.guide.steps : parsePlayGuide(baselineText).steps;
    var diff = diffPlayGuides(baselineSteps, extracted.parsed.steps, {
      oldText: baselineText,
      newText: extracted.guideText,
      oldPulseMin: state.guide.pulseMin,
      mapTalk: !!(state.guide && state.guide.mapTalk),
      newPulseMin: extracted.parsed.pulseMin || state.guide.pulseMin
    });
    if (diff.blocked) {
      return { ok: false, reason: "blocked_class4", extracted: extracted, diff: diff };
    }

    var nextRev = extracted.revision || ((+state.guide.revision || 0) + 1);
    var summary = extracted.changelog.length
      ? extracted.changelog.join("; ")
      : (diff.changes.length ? diff.changes.map(function (c) { return c.label; }).join("; ") : "Guide updated");
    var revisionResult = { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false };
    if (typeof window.SX.sxHandleGuideRevision !== "function") return { ok: false, reason: "revision_hook_missing", extracted: extracted, diff: diff };
    {
      try {
        revisionResult = window.SX.sxHandleGuideRevision({
          revision: nextRev,
          mutationClass: diff.mutationClass,
          newGuideText: extracted.guideText,
          summary: summary,
          changelog: extracted.changelog.slice(),
          diff: diff
        });
        if (!revisionResult || revisionResult.blocked) return { ok: false, reason: "revision_hook_rejected", extracted: extracted, diff: diff };
      } catch (e) { window.SX.sxErrLog("steward-rev-hook", e); return { ok: false, reason: "revision_hook_failed", extracted: extracted, diff: diff }; }
    }

    var preserveElapsed = !!cfg.preserveElapsed && guidePlay.on;
    state.guide.text = extracted.guideText;
    state.guide.steps = extracted.parsed.steps;
    state.guide.revision = nextRev;
    // Zero-profile (2026-12-07, reworked; Q7): the queued guide
    // is a talk-about-the-map outline when a zero-profile talk is in
    // effect at queue time. The flag rides with the guide (saved in
    // localStorage) and drives the progress-check wording until the
    // guide is cleared or replaced.
    state.guide.mapTalk = (typeof window.SX.sxZeroProfileActive === "function") ? window.SX.sxZeroProfileActive() : false;
    if (extracted.parsed.pulseMin) {
      state.guide.pulseMin = stewardSnapPulse(extracted.parsed.pulseMin, state.guide.pulseMin || 5);
      if (gwGuidePulseSel) gwGuidePulseSel.value = String(state.guide.pulseMin);
    }
    if (!Array.isArray(state.guide.amendments)) state.guide.amendments = [];
    if (diff.mutationClass === 2) {
      state.guide.amendments.push({ at: nowMs(), rev: nextRev, mutationClass: 2, summary: summary, changelog: extracted.changelog.slice() });
    }
    state.guide.queuedAt = nowMs();

    if (gwGuideInput) gwGuideInput.value = extracted.guideText;
    if (cfg.syncSetter !== false) {
      var setterTa = SexcapadesRuntime.DOM.byId("setterPlayGuideText");
      if (setterTa) setterTa.value = extracted.guideText;
    }

    if (revisionResult.signaturesVoided && guidePlay.on && !guidePlay.paused) {
      guidePlay.paused = true;
      guidePlay.pausedAt = nowMs();
      revisionResult.pausedSentinel = true;
    } else if (preserveElapsed) {
      // Keep startedAt, pausedAccum, pulses, and journal intact; re-index active step against live elapsed time.
      var curStep = guideStepAt(guideElapsedSec());
      guidePlay.stepIdx = curStep ? state.guide.steps.indexOf(curStep) : -1;
      if (extracted.parsed.pulseMin && !guidePlay.paused) {
        guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
      }
    } else {
      guidePlay.on = false;
      guidePlay.paused = false;
      guidePlay.stepIdx = -1;
      guidePlay.pulses = 0;
    }

    var jEntry = {
      id: "rev" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
      t: nowMs(),
      code: "GUIDE_REVISED",
      source: "steward",
      profileId: "",
      activity: "Guide revised (Rev " + nextRev + " · Class " + diff.mutationClass + ")",
      sched: summary,
      domEnjoy: null,
      domAt: 0
    };
    state.journal.unshift(jEntry);
    if (state.journal.length > 200) state.journal.length = 200;

    save();
    renderGuide();
    renderJournal();
    if (gwGuideStatus) {
      // Zero-profile (2026-12-07, reworked; Q7): the revision line
      // names the outline, not a scene guide. (The signatures branch
      // cannot fire for a talk about the map — there are no
      // signatures to void.) The flag is read inline from state so
      // guideHotSwap stays extractable by the Node suites without its
      // helper.
      var mtPrefix = (state.guide && state.guide.mapTalk) ? "Talk outline " : "";
      gwGuideStatus.textContent = revisionResult.signaturesVoided
        ? "Rev " + nextRev + " loaded (Class 3 — scope expanded). Sexcapades signatures were cleared and playback paused — re-sign before resuming."
        : (preserveElapsed
          ? mtPrefix + "Rev " + nextRev + " hot-swapped (" + diff.classLabel + ") — timer and scene journal preserved."
          : mtPrefix + "Rev " + nextRev + " queued (" + diff.classLabel + "): " + state.guide.steps.length + " steps ready.");
    }
    return {
      ok: true,
      revision: nextRev,
      preservedElapsed: preserveElapsed,
      elapsedSec: guideElapsedSec(),
      extracted: extracted,
      diff: diff,
      revisionResult: revisionResult,
      journalEntry: jEntry
    };
  }

  var gwGuideQueueBtn = SexcapadesRuntime.DOM.byId("gwGuideQueueBtn"), gwGuideClearBtn = SexcapadesRuntime.DOM.byId("gwGuideClearBtn");
  if (gwGuideQueueBtn) gwGuideQueueBtn.addEventListener("click", function () {
    var rawText = gwGuideInput ? gwGuideInput.value : "";
    var result = guideHotSwap(rawText, { preserveElapsed: false });
    if (!result.ok && gwGuideStatus) gwGuideStatus.textContent = (guideIsMapTalk() ? "Outline not queued: " : "Guide not queued: ") + (result.diff && result.diff.blockReason || result.reason);
    /* sentinel-density-1108-1545: no scrollIntoView here — queuing a guide must not yank the dialog's scroll position. */
    if (typeof window.SX.sxRenderStewardLiveListening === "function") window.SX.sxRenderStewardLiveListening();
  });
  if (gwGuideClearBtn) gwGuideClearBtn.addEventListener("click", function () {
    state.guide = { text: "", steps: [], pulseMin: state.guide.pulseMin || 5, queuedAt: 0, revision: 0, amendments: [], mapTalk: false };
    guidePlay.on = false; guidePlay.paused = false; guidePlay.stepIdx = -1; guidePlay.pulses = 0;
    save(); renderGuide();
    if (typeof window.SX.sxRenderStewardLiveListening === "function") window.SX.sxRenderStewardLiveListening();
  });
  if (gwGuidePulseSel) gwGuidePulseSel.addEventListener("change", function () {
    state.guide.pulseMin = +gwGuidePulseSel.value || 5;
    if (guidePlay.on) guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
    save(); renderGuidePlayback();
  });
  /* Cued playback controls (item 24, 2026-12-25): bind
     starts, Pause/Resume and Stop are the host controls.
     Stop also pauses the room agenda clock. */
  function startGuidePlayback(source) {
    if (!state.guide.steps.length) { renderGuidePlayback(); return false; }
    if (guidePlay.paused) {
      guidePlay.pausedAccum += nowMs() - guidePlay.pausedAt;
      guidePlay.paused = false;
      guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
    } else if (!guidePlay.on) {
      guidePlay.on = true; guidePlay.startedAt = nowMs();
      guidePlay.pausedAccum = 0; guidePlay.stepIdx = -1;
      guidePlay.pulses = 0;
      guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
      guideFirePulse(guideIsMapTalk() ? "talk start" : "scene start");
    }
    if (guidePlay.on && !guidePlay.paused &&
        typeof window.SX.sxCueRoomStart === "function")
      window.SX.sxCueRoomStart(source || "agenda-playback");
    renderGuidePlayback();
    if (typeof window.SX.sxRenderStewardLiveListening === "function") window.SX.sxRenderStewardLiveListening();
    return guidePlay.on && !guidePlay.paused;
  }
  function pauseGuidePlayback() {
    if (guidePlay.on && !guidePlay.paused) {
      guidePlay.paused = true;
      guidePlay.pausedAt = nowMs();
      renderGuidePlayback();
      return true;
    }
    return false;
  }
  function stopGuidePlayback() {
    var wasOn = guidePlay.on;
    guidePlay.on = false; guidePlay.paused = false;
    guidePlay.stepIdx = -1;
    if (gwGuideStatus) gwGuideStatus.textContent = guideIsMapTalk() ? "Playback stopped; agenda clock paused. The outline stays queued — Resume clock or a fresh facilitator bind starts it again." : "Playback stopped; agenda clock paused. The guide stays queued — Resume clock or a fresh facilitator bind starts it again.";
    try {
      var room = window.SX && window.SX.sxSentinelRoom;
      if (room && typeof room.pauseAgendaClock === "function")
        room.pauseAgendaClock();
    } catch (e) { /* playback stop stands alone */ }
    renderGuidePlayback();
    return wasOn;
  }
  window.SX.sxStartGuidePlayback = startGuidePlayback;
  window.SX.sxStopGuidePlayback = stopGuidePlayback;
  if (gwPlayBtn) gwPlayBtn.addEventListener("click", function () {
    if (guidePlay.on && !guidePlay.paused) pauseGuidePlayback();
    else startGuidePlayback("manual-start");
    renderGuidePlayback();
    if (typeof window.SX.sxRenderStewardLiveListening === "function") window.SX.sxRenderStewardLiveListening();
  });
  if (gwStopBtn) gwStopBtn.addEventListener("click", function () {
    stopGuidePlayback();
  });

  /* ---------------- Steward Import / Diff Dialog ---------------- */
  var stewardDlg = SexcapadesRuntime.DOM.byId("stewardImportDialog"),
      stewardCloseBtn = SexcapadesRuntime.DOM.byId("closeStewardImport"),
      stewardInput = SexcapadesRuntime.DOM.byId("stewardImportInput"),
      stewardBadge = SexcapadesRuntime.DOM.byId("stewardDiffBadge"),
      stewardMeta = SexcapadesRuntime.DOM.byId("stewardDiffMeta"),
      stewardDiffList = SexcapadesRuntime.DOM.byId("stewardDiffList"),
      stewardChangelogBox = SexcapadesRuntime.DOM.byId("stewardChangelogBox"),
      stewardSignNotice = SexcapadesRuntime.DOM.byId("stewardSignNotice"),
      stewardHotSwapBtn = SexcapadesRuntime.DOM.byId("stewardHotSwapBtn"),
      stewardReplaceBtn = SexcapadesRuntime.DOM.byId("stewardReplaceBtn"),
      stewardStatus = SexcapadesRuntime.DOM.byId("stewardImportStatus");

  function refreshStewardImportPreview() {
    if (!stewardInput) return;
    var raw = stewardInput.value || "";
    if (!raw.trim()) {
      if (stewardBadge) { stewardBadge.textContent = "Paste Muse / ChatGPT reply above"; stewardBadge.setAttribute("data-class", "0"); }
      if (stewardMeta) stewardMeta.textContent = "";
      if (stewardDiffList) stewardDiffList.innerHTML = "";
      if (stewardChangelogBox) { stewardChangelogBox.hidden = true; stewardChangelogBox.textContent = ""; }
      if (stewardSignNotice) { stewardSignNotice.hidden = true; stewardSignNotice.textContent = ""; }
      if (stewardHotSwapBtn) stewardHotSwapBtn.disabled = true;
      if (stewardReplaceBtn) stewardReplaceBtn.disabled = true;
      return;
    }
    var extracted = extractDelimitedGuideBlock(raw);
    if (!extracted.parsed.steps.length) {
      if (stewardBadge) { stewardBadge.textContent = "No timed steps detected"; stewardBadge.setAttribute("data-class", "0"); }
      if (stewardMeta) stewardMeta.textContent = "Expected <<<SENTINEL_GUIDE_START rev=N>>> … <<<SENTINEL_GUIDE_END>>> or timed [MM:SS-MM:SS] lines.";
      if (stewardDiffList) stewardDiffList.innerHTML = "";
      if (stewardChangelogBox) stewardChangelogBox.hidden = true;
      if (stewardSignNotice) stewardSignNotice.hidden = true;
      if (stewardHotSwapBtn) stewardHotSwapBtn.disabled = true;
      if (stewardReplaceBtn) stewardReplaceBtn.disabled = true;
      return;
    }
    var setterTa = SexcapadesRuntime.DOM.byId("setterPlayGuideText");
    var baseSteps = state.guide.steps.length ? state.guide.steps : (setterTa && setterTa.value ? parsePlayGuide(setterTa.value).steps : []);
    var baseText = state.guide.text || (setterTa ? setterTa.value : "");
    var diff = diffPlayGuides(baseSteps, extracted.parsed.steps, {
      oldText: baseText,
      newText: extracted.guideText,
      oldPulseMin: state.guide.pulseMin,
      mapTalk: !!(state.guide && state.guide.mapTalk),
      newPulseMin: extracted.parsed.pulseMin || state.guide.pulseMin
    });
    if (stewardBadge) {
      stewardBadge.textContent = diff.classLabel;
      stewardBadge.setAttribute("data-class", String(diff.mutationClass));
    }
    if (stewardMeta) {
      var totalSec = extracted.parsed.steps[extracted.parsed.steps.length - 1].end;
      stewardMeta.textContent = (extracted.delimited ? "Delimited block" : "Plain timed guide")
        + (extracted.revision ? " · Rev " + extracted.revision : "")
        + " · " + extracted.parsed.steps.length + " steps (" + guideFmtClock(totalSec) + " total)"
        + (extracted.parsed.pulseMin ? " · pulse every " + extracted.parsed.pulseMin + " min" : "");
    }
    if (stewardDiffList) {
      stewardDiffList.innerHTML = "";
      var items = diff.blocked ? [{ label: diff.blockReason }] : (diff.changes.length ? diff.changes : [{ label: "Matches current guide steps." }]);
      items.forEach(function (it) {
        var li = document.createElement("li");
        li.textContent = it.label;
        stewardDiffList.appendChild(li);
      });
    }
    if (stewardChangelogBox) {
      if (extracted.changelog.length) {
        stewardChangelogBox.hidden = false;
        stewardChangelogBox.textContent = "Changelog: " + extracted.changelog.join(" · ");
      } else {
        stewardChangelogBox.hidden = true;
        stewardChangelogBox.textContent = "";
      }
    }
    var isSex = (typeof window.SX.sxActiveSkinIsSex === "function") ? window.SX.sxActiveSkinIsSex() : (String(window.SX.SX_ACTIVE_SKIN || "sexcapades") === "sexcapades");
    if (stewardSignNotice) {
      if (diff.blocked) {
        stewardSignNotice.hidden = false;
        stewardSignNotice.textContent = diff.blockReason;
      } else if (isSex && diff.mutationClass === 3) {
        stewardSignNotice.hidden = false;
        stewardSignNotice.textContent = "Sexcapades Option A rule: Scope expansion (Class 3) clears active Scene Guide signatures, pauses Session if running, and requires fresh per-profile e-signing before resuming.";
      } else if (isSex && diff.mutationClass === 2) {
        stewardSignNotice.hidden = false;
        stewardSignNotice.textContent = "Sexcapades Option A rule: Pacing/narrowing adjustment (Class 2) logs a timestamped Amendment alongside your immutable signed baseline without voiding signatures.";
      } else {
        stewardSignNotice.hidden = true;
        stewardSignNotice.textContent = "";
      }
    }
    if (stewardHotSwapBtn) {
      stewardHotSwapBtn.disabled = diff.blocked || !guidePlay.on;
      stewardHotSwapBtn.title = guidePlay.on ? "Swap upcoming steps while keeping the live timer and scene journal" : "Available while Session playback is running";
    }
    if (stewardReplaceBtn) stewardReplaceBtn.disabled = diff.blocked;
  }

  function openStewardImportDialog() {
    if (!stewardDlg) return;
    if (stewardStatus) stewardStatus.textContent = "";
    refreshStewardImportPreview();
    if (typeof stewardDlg.showModal === "function") {
      try { stewardDlg.showModal(); } catch (_) { stewardDlg.setAttribute("open", ""); }
    } else {
      stewardDlg.setAttribute("open", "");
    }
    if (stewardInput) stewardInput.focus();
  }

  if (stewardInput) stewardInput.addEventListener("input", refreshStewardImportPreview);
  if (stewardCloseBtn) stewardCloseBtn.addEventListener("click", function () {
    if (stewardDlg && typeof stewardDlg.close === "function") stewardDlg.close();
    else if (stewardDlg) stewardDlg.removeAttribute("open");
  });
  function applyStewardImport(preserveElapsed) {
    if (!stewardInput) return;
    var res = guideHotSwap(stewardInput.value, { preserveElapsed: preserveElapsed });
    if (!res.ok) {
      if (stewardStatus) stewardStatus.textContent = res.diff && res.diff.blockReason ? res.diff.blockReason : "Could not import guide — check timed step formatting.";
      return;
    }
    if (stewardStatus) {
      stewardStatus.textContent = res.revisionResult && res.revisionResult.signaturesVoided
        ? "Imported Rev " + res.revision + " — signatures cleared and playback paused for fresh re-signing."
        : (res.preservedElapsed
          ? "Hot-swapped Rev " + res.revision + " — timer (" + guideFmtClock(res.elapsedSec) + ") and journal preserved."
          : "Queued Rev " + res.revision + " (" + res.diff.classLabel + ").");
    }
    stewardInput.value = "";
    if (stewardDlg && typeof stewardDlg.close === "function") stewardDlg.close();
    else if (stewardDlg) stewardDlg.removeAttribute("open");
  }
  if (stewardHotSwapBtn) stewardHotSwapBtn.addEventListener("click", function () { applyStewardImport(true); });
  if (stewardReplaceBtn) stewardReplaceBtn.addEventListener("click", function () { applyStewardImport(false); });

  var gwImportStewardBtn = SexcapadesRuntime.DOM.byId("gwImportStewardBtn"),
      gwStewardDisclosure = SexcapadesRuntime.DOM.byId("gwStewardDisclosure");
  if (gwImportStewardBtn) gwImportStewardBtn.addEventListener("click", openStewardImportDialog);
  /* Enter from clipboard (Jason, 2026-12-18): one button instead of
     nested paste disclosures. Fills the small box for Queue (delimited
     text queues through guideHotSwap extraction). Review revised guide
     commented out same day: nobody does mid-session AI revised-guide
     review; dialog code above kept dormant. Clipboard refusal falls
     back to the box. */
  var gwGuideClipboardBtn = SexcapadesRuntime.DOM.byId("gwGuideClipboardBtn");
  if (gwGuideClipboardBtn) gwGuideClipboardBtn.addEventListener("click", function () {
    function fallback(msg) {
      if (gwGuideStatus) gwGuideStatus.textContent = msg;
      if (gwGuideInput) gwGuideInput.focus();
    }
    if (typeof navigator === "undefined" || !navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
      fallback("Clipboard reading unavailable here — paste the guide into the box."); return;
    }
    navigator.clipboard.readText().then(function (text) {
      text = String(text || "");
      if (!text.trim()) { fallback("Clipboard is empty — copy a guide first, or paste into the box."); return; }
      if (gwGuideInput) gwGuideInput.value = text;
      if (gwGuideStatus) gwGuideStatus.textContent = "Guide entered from clipboard — Queue scene guide to load it.";
    }).catch(function () {
      fallback("Clipboard reading was blocked — paste the guide into the box.");
    });
  });

  /* ---------------- Close button + timers ---------------- */
  var lastMissBuzz = 0;
  SexcapadesRuntime.TimerManager.setInterval(function () {
    var ci = state.checkin, n = nowMs(), changed = false;
    if (ci.phase === "running" && ci.nextDue && n >= ci.nextDue) {
      ci.phase = "due"; ci.dueAt = n; changed = true;
      vibrate([180, 80, 180, 80, 180]);
      sentinelNotify('due');
    } else if (ci.phase === "due" && n > ci.dueAt + GRACE_MS) {
      ci.phase = "missed"; changed = true; lastMissBuzz = n;
      vibrate([300, 80, 300]);
      sentinelNotify('missed');
    } else if (ci.phase === "missed" && n - lastMissBuzz > 30000) {
      lastMissBuzz = n; vibrate([200, 60, 200]);
    }
    if (state.post.dueAt && n >= state.post.dueAt && safetyDlg && safetyDlg.open) renderPost();
    guideTick();
    if (changed) save();
    if (safetyDlg && safetyDlg.open && (ci.phase === "running" || ci.phase === "due" || ci.phase === "missed")) renderCheckin();
  }, 500);

  function renderAll() {
    /* Sex-only safety suite (Jason, 2026-12-18): emergency contacts,
       check-in timer, pre-scene checklist, post-scene check-in hide
       on vanilla skins. Unset skin counts as Sex (house convention). */
    var sexOnly = !window.SX.SX_ACTIVE_SKIN || window.SX.SX_ACTIVE_SKIN === "sexcapades";
    document.querySelectorAll("[data-sx-sex-only]").forEach(function (el) { el.hidden = !sexOnly; });
    renderSignals(); renderContacts(); hydratePre(); renderCheckin(); renderPost(); renderNotifHint(); renderJournal(); renderGuide();
    gwPopulateChkTargets();
    bleMaybeReconnect();
  }
  window.SX.sxSentinelRenderAll = renderAll;

  // Link Scene Guide playback between Setter and Session.
  // Playing a guide ENTERS Session (Jason report 2026-12-13:
  // "program still doesn't want to enter Session" — playback
  // started, status ticked in the Setter, but the Session view never
  // opened, so the timed plan ran hidden behind the Setter). Every
  // Play/Run handoff routes through here, so the entry lives here:
  // a successful queue + auto-start opens Session through the view
  // nav's opener (which closes the Setter and renders Session).
  function sxEnterSentinelForGuide() {
    if (typeof window.SX.sxOpenSentinel === "function") window.SX.sxOpenSentinel();
    else if (window.SX.sxDialog) window.SX.sxDialog.openById("safetyDialog");
  }
  window.SX.sxQueueAndPlayGuide = function (text, autoStart) {
    if (text) {
      var result = guideHotSwap(text, { preserveElapsed: false, syncSetter: false });
      if (!result.ok || result.revisionResult.signaturesVoided) return false;
    }
    if (autoStart) {
      startGuidePlayback("agenda-playback");
      sxEnterSentinelForGuide();
    }
    return true;
  };

  window.SX.sxPauseGuideIfRunning = function () {
    return pauseGuidePlayback();
  };

  window.SX.sxGetGuidePlayState = function () {
    var curActivity = guideCurrentSched();
    return {
      on: guidePlay.on,
      paused: guidePlay.paused,
      stepIdx: guidePlay.stepIdx,
      steps: state.guide.steps,
      currentActivity: curActivity,
      pulses: guidePlay.pulses,
      elapsedSec: guideElapsedSec(),
      queuedText: state.guide.text || "",
      revision: state.guide.revision || 0
    };
  };

  window.SX.sxToggleGuidePlay = function () {
    if (guidePlay.on && !guidePlay.paused) {
      pauseGuidePlayback();
    } else {
      startGuidePlayback("setter-toggle");
      // Resuming from the Setter enters Session too — the plan the
      // user just resumed is the live view, not a hidden timer.
      if (guidePlay.on && !guidePlay.paused) sxEnterSentinelForGuide();
    }
    return guidePlay.on && !guidePlay.paused;
  };

  window.SX.sxStewardEngine = {
    extractDelimitedGuideBlock: extractDelimitedGuideBlock,
    diffPlayGuides: diffPlayGuides,
    guideHotSwap: guideHotSwap,
    openImportDialog: openStewardImportDialog,
    getGuideState: function () { return state.guide; },
    getJournal: function () { return state.journal; },
    getPlayState: function () { return guidePlay; }
  };

  load();
  hydratePre();
  renderSignals();
  renderContacts();
  renderCheckin();
  renderPost();
  renderJournal();
  renderGuide();
  }
  boot();
})();
});
