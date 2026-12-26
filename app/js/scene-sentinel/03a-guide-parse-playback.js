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
     is saved with the rest of Session's local state. */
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
      gwPlayBtn = SexcapadesRuntime.DOM.byId("gwPlayBtn"), gwStopBtn = SexcapadesRuntime.DOM.byId("gwStopBtn");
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
    // outline so the user queues it with one click. The Session
    // reads the outline exactly as it reads a personal guide (guide
    // text) — the outline is stored the same way. No auto-queue:
    // the user still queues explicitly, and the not-ready state
    // shows until then.
    var mtOutline = (!g.text && (typeof window.SX.sxZeroProfileActive === "function") && window.SX.sxZeroProfileActive() && window.SX.sxMapTalkContext && window.SX.sxMapTalkContext.outline) ? String(window.SX.sxMapTalkContext.outline) : "";
    if (gwGuideInput && document.activeElement !== gwGuideInput && (!gwGuideInput.value || gwGuideInput.value === (g.text || "") || (mtOutline && gwGuideInput.value === mtOutline))) gwGuideInput.value = g.text || mtOutline || "";
    if (gwGuidePulseSel && document.activeElement !== gwGuidePulseSel) gwGuidePulseSel.value = String(g.pulseMin || 5);
    /* Steps once, in the agenda; no Coming up repeat (Jason, 2026-12-22). */
    if (gwGuideStatus && !guidePlay.on) {
      // Not-ready state (2026-12-07, reworked): when no outline is
      // queued but a zero-profile selection is in effect, name the
      // outline and where it comes from — the Session needs an
      // outline to monitor. The live selection check (not the guide
      // flag) is used here because there is no queued guide to carry
      // a flag yet.
      var mtCtxLive = (typeof window.SX.sxZeroProfileActive === "function") ? window.SX.sxZeroProfileActive() : false;
      gwGuideStatus.textContent = g.steps.length
        ? (guideIsMapTalk() ? "Talk outline queued: " : "Scene guide queued: ") + g.steps.length + " timed step" + (g.steps.length === 1 ? "" : "s") + ", " + guideFmtClock(g.steps[g.steps.length - 1].end) + " total, " + (guideIsMapTalk() ? "progress check" : "check-in pulse") + " every " + g.pulseMin + " min. Cued — playback and the scene clock start when the facilitator prompt is pasted and the facilitator binds; no extra Start press." 
        : (mtCtxLive ? "No talk outline queued — generate one in the Setter first." : "No scene guide queued.");
    }
    if (gwDomPanel) gwDomPanel.hidden = false; /* always visible in Guide drawer: empty state explains itself (Jason 2026-12-20) */
    var gwDomEmpty = SexcapadesRuntime.DOM.byId("gwDomEmpty"); if (gwDomEmpty) gwDomEmpty.hidden = !!g.steps.length;
    renderGuidePlayback();
  }
  /* Cued playback (item 24, Jason 2026-12-25): playback and
     the scene clock start when the facilitator prompt is
     pasted and the facilitator binds — no extra Start press.
     The old Start button is repurposed to Pause/Resume; in a
     live room awaiting bind it reads Cued and is disabled.
     Standalone (no room facilitator pending) it remains a
     manual Start fallback. Stop stops playback and pauses
     the agenda clock. */
  function guideRoomAwaitingBind() {
    try {
      var room = window.SX && window.SX.sxSentinelRoom;
      var ui = room && room._ui;
      return !!(ui && ui.session && ui.session.role === "host" &&
        ui.mcp && ui.mcp.bindingId && !ui.mcp.bound);
    } catch (e) { return false; }
  }
  function renderGuidePlayback() {
    var g = state.guide, steps = g.steps;
    if (!steps.length) {
      /* No guide steps: the scene clock mirrors the room
         agenda clock, which starts at facilitator bind. */
      var roomElapsed = null, roomPaused = false;
      try {
        var sess = window.SX && window.SX.sxSentinelRoom &&
          window.SX.sxSentinelRoom._ui &&
          window.SX.sxSentinelRoom._ui.session;
        if (sess && sess.agendaPausedElapsed != null) {
          roomElapsed = sess.agendaPausedElapsed; roomPaused = true;
        } else if (sess && sess.agendaStartedAt) {
          roomElapsed = Math.max(0,
            (Date.now() - sess.agendaStartedAt) / 1000);
        }
      } catch (e) { /* cued display stands */ }
      if (gwSceneClock) gwSceneClock.textContent =
        guidePlay.on ? guideFmtClock(guideElapsedSec()) +
          (guidePlay.paused ? " · paused" : " · playing")
          : roomElapsed != null ? guideFmtClock(roomElapsed) +
            (roomPaused ? " · paused" : " · playing")
          : "0:00 · cued";
      if (gwNowActivity && !guidePlay.on)
        gwNowActivity.textContent = roomElapsed != null
          ? (roomPaused ? "Agenda clock paused — Stop held it"
             : "Agenda running — facilitator controls the agenda")
          : "Cued — starts when the facilitator binds";
      if (gwPlayBtn) {
        gwPlayBtn.disabled = true;
        gwPlayBtn.textContent = "▶ Cued";
        gwPlayBtn.setAttribute("aria-label",
          "Playback cued; starts when the facilitator binds");
      }
      if (gwStopBtn) gwStopBtn.disabled = !guidePlay.on;
      return;
    }
    var elapsed = guideElapsedSec();
    var idx = -1;
    for (var i = steps.length - 1; i >= 0; i--) { if (elapsed >= steps[i].start && elapsed < steps[i].end) { idx = i; break; } }
    var cur = idx >= 0 ? steps[idx] : null, nxt = idx + 1 < steps.length ? steps[idx + 1] : null;
    if (gwSceneClock) gwSceneClock.textContent = guideFmtClock(elapsed) + (guidePlay.on ? (guidePlay.paused ? " · paused" : " · playing") : " · cued");
    if (gwNowActivity) gwNowActivity.textContent = !guidePlay.on ? "Cued — paste the facilitator prompt to start" : (cur ? cur.activity : (elapsed < steps[0].start ? "Scene starts at " + guideFmtClock(steps[0].start) : "Guide finished"));
    if (gwNowNote) gwNowNote.textContent = cur ? (cur.note || "") : "";
    if (gwNowCount) gwNowCount.textContent = cur && guidePlay.on ? guideFmtClock(cur.end - elapsed) + " left in this step" : "";
    if (gwNowProgress) gwNowProgress.style.width = cur ? Math.min(100, Math.max(0, (elapsed - cur.start) / Math.max(1, cur.end - cur.start) * 100)) + "%" : "0%";
    if (gwNextActivity) gwNextActivity.textContent = nxt ? (guideFmtClock(nxt.start) + " — " + nxt.activity) : "Nothing after this step";
    if (gwNextNote) gwNextNote.textContent = nxt ? (nxt.note || "") : "";
    if (gwPulseStatus && !guidePlay.on) gwPulseStatus.textContent = (guideIsMapTalk() ? "Progress check" : "Check-in pulse") + ": armed when playback starts on facilitator bind — every " + g.pulseMin + " min, plus at every step change. The app holds the timer; the watch holds none.";
    /* No Coming up list (Jason, 2026-12-22): the agenda below is the one timed list; guide step times duplicated it and disagreed. */
    if (gwPlayBtn) {
      var cued = !guidePlay.on && guideRoomAwaitingBind();
      gwPlayBtn.disabled = cued;
      gwPlayBtn.textContent = guidePlay.on && !guidePlay.paused ? "⏸ Pause" : guidePlay.paused ? "▶ Resume playback" : cued ? "▶ Cued" : "▶ Start playback";
      gwPlayBtn.setAttribute("aria-label", guidePlay.on && !guidePlay.paused ? "Pause playback" : guidePlay.paused ? "Resume playback" : cued ? "Playback cued; starts when the facilitator binds" : "Start playback");
    }
    if (gwStopBtn) gwStopBtn.disabled = !guidePlay.on;
  }
  function guideTick() {
    if (!guidePlay.on) { renderGuidePlayback(); return; }
    if (guidePlay.paused) return;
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
    /* Scene clock advances wherever it is shown (Guide
       drawer included), not only while the safety dialog is
       open — a stuck-at-zero clock was item 24. */
    renderGuidePlayback();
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

