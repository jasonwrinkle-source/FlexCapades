  /* ---------------- Scene guide Way B: paste-back, Dom playback, GibberLink check-in pulse (guide-1106-0847) ----------------
     The Setter story-guide prompt now requires ONE structured format
     from every AI (see STRUCTURED STORY GUIDE FORMAT in the Setter prompt):
       [MM:SS-MM:SS] Activity name — guidance for the Dom
     Time codes are elapsed time from scene start (MM:SS or H:MM:SS).
     Activity names come from the fixed set the Setter prompt lists, so
     this parser reads any AI's guide the same way. Queueing a guide builds
     the step timers; while playback runs, the APP holds the clock and
     fires the check-in pulse — the watch is never asked to run a timer
     over GibberLink. Each pulse tries a real GGWave transmit of "CHK"
     (p=4, the same protocol the listener decodes) and always also pulses
     on this device (vibrate + tone + panel flash), and every watch tap or
     metric that lands is stamped with the step scheduled at that moment
     (entry.sched), which is how the journal fills in what was supposed to
     be happening. Playback state is session-only; the queued guide itself
     is saved with the rest of Sentinel's local state. */
  var GUIDE_ACTIVITIES = ["Warm-up","Negotiation check","Bondage","Impact play","Sensation play","Teasing & denial","Oral","Manual stimulation","Penetrative sex","Orgasm control","Roleplay","Service","Worship","Free play","Aftercare","Other"];
  function guideParseClock(tok) {
    var parts = String(tok || "").trim().split(":");
    if (parts.length < 2 || parts.length > 3) return null;
    var nums = [];
    for (var i = 0; i < parts.length; i++) { if (!/^\d{1,3}$/.test(parts[i])) return null; nums.push(parseInt(parts[i], 10)); }
    if (nums.length === 2) return nums[0] * 60 + nums[1];
    return nums[0] * 3600 + nums[1] * 60 + nums[2];
  }
  function guideFmtClock(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), r = sec % 60;
    var mm = (h > 0 && m < 10) ? "0" + m : String(m), ss = r < 10 ? "0" + r : String(r);
    return (h > 0 ? h + ":" : "") + mm + ":" + ss;
  }
  function parsePlayGuide(text) {
    var steps = [], skipped = 0, pulseMin = null;
    String(text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      var cm = /^CHECK-IN\s+EVERY:\s*(\d{1,2})\s*MIN/i.exec(line);
      if (cm) { var pv = parseInt(cm[1], 10); if (pv >= 1 && pv <= 15) pulseMin = pv; return; }
      var m = /^\[?\s*(?:T\s*\+?\s*)?(\d{1,3}:\d{2}(?::\d{2})?)(?:\s*(?:[-–—]|to)\s*(\d{1,3}:\d{2}(?::\d{2})?))?\s*\]?\s*[:\-–—]?\s*(.+)$/i.exec(line);
      if (!m) { skipped++; return; }
      var start = guideParseClock(m[1]), end = m[2] ? guideParseClock(m[2]) : null;
      if (start === null) { skipped++; return; }
      var rest = m[3].trim();
      var activity = rest, note = "";
      var dash = rest.indexOf(" — ");
      if (dash < 0) dash = rest.indexOf(" - ");
      if (dash > 0) { activity = rest.slice(0, dash).trim(); note = rest.slice(dash + 3).trim(); }
      else { var pipe = rest.indexOf("|"); if (pipe > 0) { activity = rest.slice(0, pipe).trim(); note = rest.slice(pipe + 1).trim(); } }
      if (!activity) { skipped++; return; }
      if (end !== null && end <= start) end = null;
      steps.push({ start: start, end: end, activity: activity.slice(0, 80), note: note.slice(0, 300) });
    });
    steps.sort(function (a, b) { return a.start - b.start; });
    for (var i = 0; i < steps.length; i++) { if (steps[i].end === null) steps[i].end = (i + 1 < steps.length) ? steps[i + 1].start : steps[i].start + 300; }
    return { steps: steps, skipped: skipped, pulseMin: pulseMin };
  }
  window.SX.sxParsePlayGuide = parsePlayGuide;
  var gwGuideInput = SexcapadesRuntime.DOM.byId("gwGuideInput"), gwGuideStatus = SexcapadesRuntime.DOM.byId("gwGuideStatus"),
      gwGuideSteps = SexcapadesRuntime.DOM.byId("gwGuideSteps"), gwGuidePulseSel = SexcapadesRuntime.DOM.byId("gwGuidePulseMin"),
      gwDomPanel = SexcapadesRuntime.DOM.byId("gwDomPanel"),
      gwNowActivity = SexcapadesRuntime.DOM.byId("gwNowActivity"), gwNowNote = SexcapadesRuntime.DOM.byId("gwNowNote"),
      gwNowCount = SexcapadesRuntime.DOM.byId("gwNowCount"), gwNowProgress = SexcapadesRuntime.DOM.byId("gwNowProgress"),
      gwNextActivity = SexcapadesRuntime.DOM.byId("gwNextActivity"), gwNextNote = SexcapadesRuntime.DOM.byId("gwNextNote"),
      gwSceneClock = SexcapadesRuntime.DOM.byId("gwSceneClock"), gwPulseStatus = SexcapadesRuntime.DOM.byId("gwPulseStatus"),
      gwDomList = SexcapadesRuntime.DOM.byId("gwDomList"),
      gwPlayBtn = SexcapadesRuntime.DOM.byId("gwPlayBtn"), gwPauseBtn = SexcapadesRuntime.DOM.byId("gwPauseBtn"), gwStopBtn = SexcapadesRuntime.DOM.byId("gwStopBtn");
  var guidePlay = { on: false, paused: false, startedAt: 0, pausedAt: 0, pausedAccum: 0, stepIdx: -1, nextPulseAt: 0, pulses: 0 };
  function guideElapsedSec() {
    if (!guidePlay.on) return 0;
    var end = guidePlay.paused ? guidePlay.pausedAt : nowMs();
    return Math.max(0, (end - guidePlay.startedAt - guidePlay.pausedAccum) / 1000);
  }
  function guideStepAt(sec) {
    var steps = state.guide.steps;
    for (var i = steps.length - 1; i >= 0; i--) { if (sec >= steps[i].start && sec < steps[i].end) return steps[i]; }
    return null;
  }
  function guideCurrentSched() {
    if (!guidePlay.on || !state.guide.steps.length) return "";
    var st = guideStepAt(guideElapsedSec());
    return st ? st.activity : "";
  }
  var gwTxDiag = "";
  function gwTxText(payload) {
    /* Best-effort real GibberLink transmit: reuse the loaded ggwave lib to
       encode the payload at p=4 and play it. Returns a Promise resolving true
       only when samples have actually finished playing to the audio output;
       anything else resolves false so a status line never claims a chirp
       that did not happen. The stage that failed is kept in gwTxDiag so the
       sender status can name it. */
    return new Promise(function (resolve) {
      try {
        if (!gwLib || typeof gwLib.encode !== "function") { gwTxDiag = "decoder not loaded"; return resolve(false); }
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) { gwTxDiag = "Web Audio not available in this browser"; return resolve(false); }
        if (!gwTxText.ctx) gwTxText.ctx = new AC();
        var ctx = gwTxText.ctx;
        if (ctx.state === "suspended") ctx.resume();
        var inst = gwInstance;
        var ownInst = null;
        if (inst === null || inst === undefined) {
          var params = gwLib.getDefaultParameters();
          params.sampleRateInp = ctx.sampleRate; params.sampleRateOut = ctx.sampleRate;
          ownInst = gwLib.init(params); inst = ownInst;
        }
        var samples = gwLib.encode(inst, String(payload), 4, 20);
        if (ownInst !== null && ownInst !== undefined) { try { gwLib.free(ownInst); } catch (e) { window.SX.sxErrLog("03-guide:106", e); } }
        if (!samples || !samples.length) { gwTxDiag = "encode returned no samples"; return resolve(false); }
        /* This ggwave build returns the waveform as an Int8Array of raw
           float32 bytes (a view into the WASM heap), not a Float32Array —
           reinterpret the bytes, or copyToChannel rejects it. */
        var f32;
        if (samples instanceof Float32Array) f32 = samples;
        else if (samples.buffer) f32 = new Float32Array(samples.buffer, samples.byteOffset || 0, Math.floor((samples.byteLength || 0) / 4));
        else f32 = Float32Array.from(samples);
        if (!f32.length) { gwTxDiag = "encode returned no samples"; return resolve(false); }
        var buf = ctx.createBuffer(1, f32.length, ctx.sampleRate);
        buf.copyToChannel(f32, 0);
        var srcNode = ctx.createBufferSource();
        srcNode.buffer = buf;
        srcNode.connect(ctx.destination);
        var durationSec = f32.length / ctx.sampleRate;
        var ended = false;
        function finish() {
          if (ended) return;
          ended = true;
          gwTxDiag = "";
          resolve(true);
        }
        srcNode.onended = finish;
        /* raw timer: must survive bfcache/pagehide — fallback: guide transmit finish guarantee */ setTimeout(finish, Math.ceil(durationSec * 1000) + 150);
        srcNode.start();
      } catch (e) {
        window.SX.sxErrLog("guide-tx", e);
        gwTxDiag = "error: " + (e && e.message ? e.message : String(e));
        resolve(false);
      }
    });
  }
  function gwSendPayload(payload) {
    /* Ultrasound send for the setup / check-in sender: unlike the guide
       pulse (which only reports a chirp when the listener already loaded
       the decoder), this loads the ggwave lib on demand so a setup can be
       sent without starting the microphone listener first. Resolves true
       only when samples were actually played. */
    if (gwLib) return Promise.resolve(gwTxText(payload));
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return Promise.resolve(false);
    try { if (!gwTxText.ctx) gwTxText.ctx = new AC(); } catch (e) { window.SX.sxErrLog("gw-tx-ctx", e); }
    var rate = gwTxText.ctx ? gwTxText.ctx.sampleRate : 48000;
    return gwEnsureDecoder(rate).then(function (ok) { return ok ? gwTxText(payload) : false; });
  }
  function guideTxPulse() {
    return gwTxText("CHK");
  }
  // Zero-profile (2026-12-07, reworked; Q7): when the queued guide
  // is a talk-about-the-map outline, the guide pulse is a
  // PROGRESS/SCOPE check, not a welfare check-in. The pulse
  // mechanism, interval, and watch are unchanged — only the wording.
  // The flag is set when the guide is queued (a zero-profile talk in
  // effect at queue time) and rides with the queued guide in
  // localStorage, so it survives a reload.
  function guideIsMapTalk() { return !!(state.guide && state.guide.mapTalk); }
  function guideFirePulse(reason) {
    guidePlay.pulses++;
    vibrate([160, 70, 160]);
    gwBeep();
    var sent = false;
    var bleStateVal = null;
    var sched = guideCurrentSched();
    var pulseNo = guidePlay.pulses, firedAt = fmtCT(nowMs());
    function showPulse() {
      if (!gwPulseStatus) return;
      gwPulseStatus.textContent = (guideIsMapTalk() ? "Progress check #" : "Check-in pulse #") + pulseNo + " fired " + firedAt + (reason ? " (" + reason + ")" : "") + (sched ? " — scheduled now: " + sched + "." : ".") + (sent ? " GibberLink chirp \u201CCHK\u201D sent over GGWave p=4." : " Watch chirp not sent (decoder not loaded — Start listening first); this device pulsed instead, and the watch's next tap will be matched to the schedule.") + (bleStateVal === true ? " Check-in pulse \u201CCHK\u201D also written over Bluetooth (GibberLink BLE)." : (bleStateVal === false ? " Bluetooth write failed — the watch may have dropped; reconnect runs automatically and GGWave carries the scene meanwhile." : ""));
    }
    showPulse();
    guideTxPulse().then(function (ok) {
      if (ok) { sent = true; showPulse(); }
    });
    /* Same pulse over BLE when connected (ble-1106-1405): bleSendText
       resolves null when Bluetooth is not connected, so the status line
       only ever claims a Bluetooth send that actually completed. */
    bleSendText("CHK").then(function (bleState) { if (bleState !== null) { bleStateVal = bleState; showPulse(); } });
    if (gwDomPanel) { gwDomPanel.classList.remove("gw-guide-pulse-flash"); void gwDomPanel.offsetWidth; gwDomPanel.classList.add("gw-guide-pulse-flash"); }
  }
  function renderGuide() {
    var g = state.guide;
    // Zero-profile (2026-12-07, reworked; Gap 5): when no guide is
    // queued but a talk outline exists, pre-fill the input with the
    // outline so the user queues it with one click. The Sentinel
    // reads the outline exactly as it reads a personal guide (guide
    // text) — the outline is stored the same way. No auto-queue:
    // the user still queues explicitly, and the not-ready state
    // shows until then.
    var mtOutline = (!g.text && (typeof window.SX.sxZeroProfileActive === "function") && window.SX.sxZeroProfileActive() && window.SX.sxMapTalkContext && window.SX.sxMapTalkContext.outline) ? String(window.SX.sxMapTalkContext.outline) : "";
    if (gwGuideInput && document.activeElement !== gwGuideInput && (!gwGuideInput.value || gwGuideInput.value === (g.text || "") || (mtOutline && gwGuideInput.value === mtOutline))) gwGuideInput.value = g.text || mtOutline || "";
    if (gwGuidePulseSel && document.activeElement !== gwGuidePulseSel) gwGuidePulseSel.value = String(g.pulseMin || 5);
    if (gwGuideSteps) {
      gwGuideSteps.innerHTML = "";
      g.steps.forEach(function (st) {
        var row = document.createElement("div"); row.className = "gw-guide-step";
        var tm = document.createElement("time"); tm.textContent = guideFmtClock(st.start) + "–" + guideFmtClock(st.end);
        var act = document.createElement("strong"); act.textContent = st.activity;
        var nt = document.createElement("span"); nt.textContent = st.note || "";
        row.appendChild(tm); row.appendChild(act); if (st.note) row.appendChild(nt);
        gwGuideSteps.appendChild(row);
      });
      gwGuideSteps.hidden = !g.steps.length;
    }
    if (gwGuideStatus && !guidePlay.on) {
      // Not-ready state (2026-12-07, reworked): when no outline is
      // queued but a zero-profile selection is in effect, name the
      // outline and where it comes from — the Sentinel needs an
      // outline to monitor. The live selection check (not the guide
      // flag) is used here because there is no queued guide to carry
      // a flag yet.
      var mtCtxLive = (typeof window.SX.sxZeroProfileActive === "function") ? window.SX.sxZeroProfileActive() : false;
      gwGuideStatus.textContent = g.steps.length
        ? (guideIsMapTalk() ? "Talk outline queued: " : "Scene guide queued: ") + g.steps.length + " timed step" + (g.steps.length === 1 ? "" : "s") + ", " + guideFmtClock(g.steps[g.steps.length - 1].end) + " total, " + (guideIsMapTalk() ? "progress check" : "check-in pulse") + " every " + g.pulseMin + " min. Press Start playback " + (guideIsMapTalk() ? "when the talk begins." : "in the play-by-play above when the scene begins.")
        : (mtCtxLive ? "No talk outline queued — generate one in the Setter first." : "No scene guide queued.");
    }
    if (gwDomPanel) gwDomPanel.hidden = false; /* always visible in Guide drawer: empty state explains itself (Jason 2026-12-20) */
    var gwDomEmpty = SexcapadesRuntime.DOM.byId("gwDomEmpty"); if (gwDomEmpty) gwDomEmpty.hidden = !!g.steps.length;
    if (gwPlayBtn && !g.steps.length) gwPlayBtn.disabled = true;
    renderGuidePlayback();
  }
  function renderGuidePlayback() {
    var g = state.guide, steps = g.steps;
    if (!steps.length) return;
    var elapsed = guideElapsedSec();
    var idx = -1;
    for (var i = steps.length - 1; i >= 0; i--) { if (elapsed >= steps[i].start && elapsed < steps[i].end) { idx = i; break; } }
    var cur = idx >= 0 ? steps[idx] : null, nxt = idx + 1 < steps.length ? steps[idx + 1] : null;
    if (gwSceneClock) gwSceneClock.textContent = guideFmtClock(elapsed) + (guidePlay.on ? (guidePlay.paused ? " · paused" : " · playing") : " · not started");
    if (gwNowActivity) gwNowActivity.textContent = !guidePlay.on ? "Queued — press Start playback" : (cur ? cur.activity : (elapsed < steps[0].start ? "Scene starts at " + guideFmtClock(steps[0].start) : "Guide finished"));
    if (gwNowNote) gwNowNote.textContent = cur ? (cur.note || "") : "";
    if (gwNowCount) gwNowCount.textContent = cur && guidePlay.on ? guideFmtClock(cur.end - elapsed) + " left in this step" : "";
    if (gwNowProgress) gwNowProgress.style.width = cur ? Math.min(100, Math.max(0, (elapsed - cur.start) / Math.max(1, cur.end - cur.start) * 100)) + "%" : "0%";
    if (gwNextActivity) gwNextActivity.textContent = nxt ? (guideFmtClock(nxt.start) + " — " + nxt.activity) : "Nothing after this step";
    if (gwNextNote) gwNextNote.textContent = nxt ? (nxt.note || "") : "";
    if (gwPulseStatus && !guidePlay.on) gwPulseStatus.textContent = (guideIsMapTalk() ? "Progress check" : "Check-in pulse") + ": armed when playback starts — every " + g.pulseMin + " min, plus at every step change. The app holds the timer; the watch holds none.";
    if (gwDomList) {
      gwDomList.innerHTML = "";
      steps.forEach(function (st, i2) {
        var li = document.createElement("li");
        li.textContent = guideFmtClock(st.start) + " " + st.activity;
        if (i2 === idx) li.setAttribute("data-active", "true");
        else if (guidePlay.on && elapsed >= st.end) li.setAttribute("data-done", "true");
        gwDomList.appendChild(li);
      });
    }
    if (gwPlayBtn) gwPlayBtn.disabled = guidePlay.on && !guidePlay.paused;
    if (gwPlayBtn) gwPlayBtn.textContent = guidePlay.paused ? "Resume playback" : "Start playback";
    if (gwPauseBtn) gwPauseBtn.disabled = !guidePlay.on || guidePlay.paused;
    if (gwStopBtn) gwStopBtn.disabled = !guidePlay.on;
  }
  function guideTick() {
    if (!guidePlay.on || guidePlay.paused) return;
    var elapsed = guideElapsedSec();
    var st = guideStepAt(elapsed);
    var idx = st ? state.guide.steps.indexOf(st) : -1;
    if (idx !== guidePlay.stepIdx) {
      var first = guidePlay.stepIdx === -1;
      guidePlay.stepIdx = idx;
      if (!first && st) guideFirePulse("step change — now: " + st.activity);
    }
    if (guidePlay.nextPulseAt && nowMs() >= guidePlay.nextPulseAt) {
      guideFirePulse(guideIsMapTalk() ? "scheduled progress check" : "scheduled check-in");
      guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
    }
    var last = state.guide.steps[state.guide.steps.length - 1];
    if (last && elapsed >= last.end) {
      guidePlay.on = false; guidePlay.paused = false;
      if (gwGuideStatus) gwGuideStatus.textContent = guideIsMapTalk() ? "Talk outline finished — " + state.guide.steps.length + " steps played, " + guidePlay.pulses + " progress checks fired. The journal below carries the scheduled activity for every tap." : "Scene guide finished — " + state.guide.steps.length + " steps played, " + guidePlay.pulses + " check-in pulses fired. The journal below carries the scheduled activity for every tap.";
      vibrate([200, 80, 200]);
    }
    if (safetyDlg && safetyDlg.open) renderGuidePlayback();
  }
  /* ---------------- Steward Phase 0: delimited parser, diff classifier, hot-swap ---------------- */
  function extractDelimitedGuideBlock(rawText) {
    var src = String(rawText || "");
    var tokenRe = /<<<SENTINEL_(GUIDE|CHANGELOG)_(START|END)(?:\s+rev=(\d+))?>>>/gi;
    var markers = src.match(/<<<SENTINEL_/gi) || [];
    var count = 0, open = null, lastGuide = null, lastLog = null, match, invalid = false;
    while ((match = tokenRe.exec(src)) !== null) {
      count++;
      var kind = match[1].toUpperCase(), edge = match[2].toUpperCase();
      if (edge === "START") {
        if (open || !match[3] || !Number.isSafeInteger(+match[3]) || +match[3] < 1) { invalid = true; break; }
        open = { kind: kind, rev: +match[3], offset: tokenRe.lastIndex };
      } else {
        if (!open || open.kind !== kind || match[3]) { invalid = true; break; }
        var block = { rev: open.rev, body: src.slice(open.offset, match.index).trim() };
        if (kind === "GUIDE") { lastGuide = block; lastLog = null; }
        else { if (!lastGuide || lastLog || block.rev !== lastGuide.rev) { invalid = true; break; } lastLog = block; }
        open = null;
      }
    }
    if (markers.length && (invalid || open || count !== markers.length || !lastGuide || !lastLog)) {
      return { delimited: true, invalid: true, revision: null, guideText: "", changelog: [], parsed: { steps: [], skipped: 0, pulseMin: null } };
    }
    var changelog = lastLog && lastLog.body
      ? lastLog.body.split(/\r?\n/).map(function (l) { return l.replace(/^\s*[-*•]\s*/, "").trim(); }).filter(Boolean)
      : [];
    var guideText = lastGuide ? lastGuide.body : src;
    var parsed = parsePlayGuide(guideText);
    return {
      delimited: !!lastGuide,
      revision: lastGuide && lastGuide.rev ? lastGuide.rev : (lastLog && lastLog.rev ? lastLog.rev : null),
      guideText: guideText,
      changelog: changelog,
      parsed: parsed
    };
  }

  function stewardNormTitle(s) {
    return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function diffPlayGuides(oldSteps, newSteps, opts) {
    var cfg = opts && typeof opts === "object" ? opts : {};
    var prev = Array.isArray(oldSteps) ? oldSteps : [];
    var next = Array.isArray(newSteps) ? newSteps : [];
    var oldText = String(cfg.oldText || "");
    var newText = String(cfg.newText || "");
    var changes = [];
    var addedSteps = [];
    var removedSteps = [];
    var timingChanges = [];
    var noteChanges = [];

    // Class 4 guard: removing or attempting to weaken declared hard limits or safewords is blocked.
    var class4Reason = "";
    var explicitWeakenRe = /\b(remove|drop|ignore|override|waive|disable)\s+(the\s+)?(hard\s+limits?|safewords?|red\s+lines?|stop\s+signals?)\b/i;
    var bindingLines = function(text) {
      return text.split(/\r?\n/).map(function(line) { return line.trim(); }).filter(function(line) {
        return /\b(safewords?|hard\s+limits?|red\s+lines?|stop\s+signals?)\b/i.test(line);
      });
    };
    var remainingBindings = bindingLines(newText);
    var missingBinding = bindingLines(oldText).some(function(line) {
      var idx = remainingBindings.indexOf(line);
      if (idx < 0) return true;
      remainingBindings.splice(idx, 1);
      return false;
    });
    if (explicitWeakenRe.test(newText) || missingBinding) {
      class4Reason = "Blocked (Class 4): binding safety language changed or was removed.";
    }

    var oldByTitle = Object.create(null);
    prev.forEach(function (st, idx) {
      var k = stewardNormTitle(st.activity);
      if (!oldByTitle[k]) oldByTitle[k] = [];
      oldByTitle[k].push({ step: st, idx: idx });
    });
    var newByTitle = Object.create(null);
    next.forEach(function (st, idx) {
      var k = stewardNormTitle(st.activity);
      if (!newByTitle[k]) newByTitle[k] = [];
      newByTitle[k].push({ step: st, idx: idx });
    });

    // Any new activity title not present in baseline -> Class 3 (conservative default).
    next.forEach(function (st) {
      var k = stewardNormTitle(st.activity);
      if (prev.length && !oldByTitle[k]) {
        addedSteps.push(st);
        changes.push({ kind: "added", label: "+ Added step: [" + guideFmtClock(st.start) + "-" + guideFmtClock(st.end) + "] " + st.activity });
      }
    });
    prev.forEach(function (st) {
      var k = stewardNormTitle(st.activity);
      if (!newByTitle[k]) {
        removedSteps.push(st);
        changes.push({ kind: "removed", label: "− Skipped/removed: [" + guideFmtClock(st.start) + "-" + guideFmtClock(st.end) + "] " + st.activity });
      }
    });
    var occurrences = Object.create(null), scopeChanged = false;
    next.forEach(function (st) {
      var k = stewardNormTitle(st.activity);
      var occurrence = occurrences[k] || 0;
      occurrences[k] = occurrence + 1;
      var matchList = oldByTitle[k];
      if (!matchList || !matchList.length) return;
      if (occurrence >= matchList.length) { scopeChanged = true; changes.push({kind: "added", label: "Additional occurrence: " + st.activity}); return; }
      var orig = matchList[occurrence].step;
      if (String(orig.note || "") !== String(st.note || "") || orig.activity !== st.activity) scopeChanged = true;
      if (orig.start !== st.start || orig.end !== st.end) {
        timingChanges.push({ activity: st.activity, oldStart: orig.start, oldEnd: orig.end, newStart: st.start, newEnd: st.end });
        changes.push({ kind: "timing", label: "⏱ Timing: " + st.activity + " (" + guideFmtClock(orig.start) + "-" + guideFmtClock(orig.end) + " → " + guideFmtClock(st.start) + "-" + guideFmtClock(st.end) + ")" });
      }
      if (String(orig.note || "").trim() !== String(st.note || "").trim()) {
        noteChanges.push({ activity: st.activity, oldNote: orig.note || "", newNote: st.note || "" });
        changes.push({ kind: "note", label: "✎ Note updated: " + st.activity });
      }
    });

    var oldPulse = cfg.oldPulseMin ? +cfg.oldPulseMin : null;
    var newPulse = cfg.newPulseMin ? +cfg.newPulseMin : null;
    if (oldPulse && newPulse && oldPulse !== newPulse) {
      // Zero-profile (2026-12-07, reworked; Q7): the pulse label
      // follows the guide being compared — cfg.mapTalk is set by the
      // callers
      // (guideHotSwap, refreshStewardImportPreview) from the queued
      // guide's flag, so this stays a pure function of its arguments.
      changes.push({ kind: "pulse", label: "⏱ " + (cfg.mapTalk ? "Progress check" : "Check-in pulse") + ": every " + oldPulse + " min → every " + newPulse + " min" });
    }

    var mutationClass = 1;
    if (class4Reason) mutationClass = 4;
    else if (addedSteps.length > 0 || scopeChanged) mutationClass = 3;
    else if (changes.length > 0) mutationClass = 2;

    var classLabel = mutationClass === 4 ? "Class 4 — Blocked (hard limit / safeword)"
      : mutationClass === 3 ? "Class 3 — Scope / activity expansion"
      : mutationClass === 2 ? "Class 2 — Pacing / narrowing adjustment"
      : "Class 1 — No structural changes";

    return {
      mutationClass: mutationClass,
      classLabel: classLabel,
      blocked: mutationClass === 4,
      blockReason: class4Reason,
      addedSteps: addedSteps,
      removedSteps: removedSteps,
      timingChanges: timingChanges,
      noteChanges: noteChanges,
      changes: changes
    };
  }

  function stewardSnapPulse(pulseMin, fallback) {
    if (!pulseMin) return fallback || 5;
    var opts = [1, 2, 5, 10, 15], snap = opts[0];
    opts.forEach(function (o) { if (Math.abs(o - pulseMin) < Math.abs(snap - pulseMin)) snap = o; });
    return snap;
  }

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
  if (gwPlayBtn) gwPlayBtn.addEventListener("click", function () {
    if (guidePlay.paused) {
      guidePlay.pausedAccum += nowMs() - guidePlay.pausedAt;
      guidePlay.paused = false;
      guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
    } else if (!guidePlay.on) {
      guidePlay.on = true; guidePlay.startedAt = nowMs(); guidePlay.pausedAccum = 0; guidePlay.stepIdx = -1; guidePlay.pulses = 0;
      guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
      guideFirePulse(guideIsMapTalk() ? "talk start" : "scene start");
    }
    renderGuidePlayback();
    if (typeof window.SX.sxRenderStewardLiveListening === "function") window.SX.sxRenderStewardLiveListening();
  });
  if (gwPauseBtn) gwPauseBtn.addEventListener("click", function () {
    if (!guidePlay.on || guidePlay.paused) return;
    guidePlay.paused = true; guidePlay.pausedAt = nowMs();
    renderGuidePlayback();
  });
  if (gwStopBtn) gwStopBtn.addEventListener("click", function () {
    guidePlay.on = false; guidePlay.paused = false; guidePlay.stepIdx = -1;
    if (gwGuideStatus) gwGuideStatus.textContent = guideIsMapTalk() ? "Playback stopped. The outline stays queued — press Start playback to run it from the top." : "Playback stopped. The guide stays queued — press Start playback to run it from the top.";
    renderGuidePlayback();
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
        stewardSignNotice.textContent = "Sexcapades Option A rule: Scope expansion (Class 3) clears active Scene Guide signatures, pauses Sentinel if running, and requires fresh per-profile e-signing before resuming.";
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
      stewardHotSwapBtn.title = guidePlay.on ? "Swap upcoming steps while keeping the live timer and scene journal" : "Available while Sentinel playback is running";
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

  // Link Scene Guide playback between Setter and Sentinel.
  // Playing a guide ENTERS Sentinel (Jason report 2026-12-13:
  // "program still doesn't want to enter Sentinel" — playback
  // started, status ticked in the Setter, but the Sentinel view never
  // opened, so the timed plan ran hidden behind the Setter). Every
  // Play/Run handoff routes through here, so the entry lives here:
  // a successful queue + auto-start opens Sentinel through the view
  // nav's opener (which closes the Setter and renders Sentinel).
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
      if (guidePlay.paused) {
        guidePlay.pausedAccum += nowMs() - guidePlay.pausedAt;
        guidePlay.paused = false;
        guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
      } else if (!guidePlay.on && state.guide.steps.length) {
        guidePlay.on = true; guidePlay.startedAt = nowMs(); guidePlay.pausedAccum = 0; guidePlay.stepIdx = -1; guidePlay.pulses = 0;
        guidePlay.nextPulseAt = nowMs() + state.guide.pulseMin * 60000;
        guideFirePulse(guideIsMapTalk() ? "talk start" : "scene start");
      }
      renderGuidePlayback();
      sxEnterSentinelForGuide();
    }
    return true;
  };

  window.SX.sxPauseGuideIfRunning = function () {
    if (guidePlay.on && !guidePlay.paused) {
      guidePlay.paused = true;
      guidePlay.pausedAt = nowMs();
      renderGuidePlayback();
      return true;
    }
    return false;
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
      if (gwPauseBtn) gwPauseBtn.click();
    } else {
      if (gwPlayBtn) gwPlayBtn.click();
      // Resuming from the Setter enters Sentinel too — the plan the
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
