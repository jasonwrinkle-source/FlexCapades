// --------------------------------------------------------------------------
// In-app Steward room: local turns, explicit egress, human-reviewed
// revisions, live listening form, dictation/read-aloud, suggested-rating
// read-back. Extracted verbatim from 10e-setter-ai-byok.js (semantic
// extraction, 2026-12-22), where the room sat nested inside the Setter
// AI init; it is its own module now and registers its own sxInit.
// Load order: feature pack, immediately after 10e-setter-ai-byok.js
// (parts order in app/data/build-bundle.py; FEATURE_PARTS member).
// The five closure deps the room borrowed from the Setter init are
// re-bound below from the same DOM nodes / window.SX surfaces:
// core, guideText, modelSelect, getActiveProvider (via the Setter
// provider select, read live per call), and negGuideParticipantIds
// (copied verbatim from 10e; keep the two in sync if it changes).
// --------------------------------------------------------------------------
window.SX.sxInit(function initStewardRoomModule() {
  var core = window.SX.sxAiByokCore;
  var guideText = document.getElementById("setterPlayGuideText");
  var modelSelect = document.getElementById("setterGeminiModel");
  var providerSelect = document.getElementById("setterAiProvider");

  function getActiveProvider() {
    return core.getActiveProvider(providerSelect);
  }

  function negGuideParticipantIds() {
    var ids = typeof window.SX.sxSetterParticipantIds === "function" ? window.SX.sxSetterParticipantIds() : [];
    if (!ids || ids.length < 1) {
      var diag = document.getElementById("negotiationDialog");
      var pStr = diag ? diag.dataset.participants || "" : "";
      ids = pStr.split(",").filter(Boolean);
    }
    return ids || [];
  }

  // In-app Steward: local turns, explicit egress, human-reviewed revisions.
  (function initStewardRoom() {
    function el(id) { return document.getElementById("stewardRoom" + id); }
    var dlg = el(""), room = null, pending = null, serial = 0, recognition = null;
    var voiceInterview = false;
    if (!dlg) return;
    function status(s) { el("Status").textContent = s; }
    // Names the room's UI attributes turns and agreements to. A
    // personal room attributes them to the participants
    // (data.names). A zero-profile room attributes them to the one human
    // ("You" — data.humanNames): the archetype voices are recorded
    // positions, not people who can speak or agree. The prompt keeps
    // data.names = voices; only the UI uses this helper.
    function roomHumanNames(r) {
      if (r && r.data && Array.isArray(r.data.humanNames) && r.data.humanNames.length) return r.data.humanNames;
      return (r && r.data && Array.isArray(r.data.names)) ? r.data.names : [];
    }
    function render() {
      el("Transcript").textContent = room ? room.turns.map(function(t) {
        return (t.role === "assistant" ? "Steward: " : "") + t.content;
      }).join("\n\n") : "";
      var reviewBtn = el("Review"); if (reviewBtn) reviewBtn.disabled = !room || !room.proposal || !!pending || room.confirmed.size !== roomHumanNames(room).length; /* Review revised guide commented out 2026-12-18, dormant */
      el("CopyRoomPrompt").disabled = !room;
      ["Send","Pass","Ask","Synthesize"].forEach(function(k){el(k).disabled=!!pending;});
    }
    // Live listening (2026-12-12, owner-ordered): when a timed plan
    // exists, the Steward view carries a response form in hand —
    // widgets for the topics scheduled to be talked about, in plan
    // order, with the current step highlighted as the timing
    // advances. Timer + manual advance/retreat only; no auditory
    // triggering in this build. Entries write through the normal
    // profile record path as they move (no Save button), so a
    // live-entered rating is the person's own record.
    var live = { steps: [], idx: 0, running: false, startedAt: 0, accum: 0, timer: null, pid: null };
    function liveFmt(sec) {
      sec = Math.max(0, Math.round(sec || 0));
      var m = Math.floor(sec / 60), r = sec % 60;
      return m + ":" + (r < 10 ? "0" : "") + r;
    }
    function liveIsSample(pid) {
      try {
        var flags = window.SX && window.SX.State && window.SX.State.getSampleFlags();
        return !!(flags && flags[pid]);
      } catch (_) { return false; }
    }
    var liveRaterOverride = null;
    function liveOpenedHumanIds() {
      var store = window.FlexcapadesStore;
      var all = store && typeof store.getAllProfiles === "function" ? store.getAllProfiles() : null;
      if (!all) return [];
      return Object.keys(all).filter(function(id) { return id && !liveIsSample(id); });
    }
    function liveRaterId() {
      var store = window.FlexcapadesStore;
      if (liveRaterOverride && !liveIsSample(liveRaterOverride) && store && store.getProfile(liveRaterOverride)) return liveRaterOverride;
      var active = store && typeof store.getActiveProfileId === "function" ? store.getActiveProfileId() : null;
      if (active && !liveIsSample(active)) return active;
      var parts = negGuideParticipantIds().filter(function(id) { return id && !liveIsSample(id); });
      if (parts.length) return parts[0];
      try {
        var you = SexcapadesRuntime.Storage.local.get("sx_you_profile_id");
        if (you && !liveIsSample(you) && store && store.getProfile(you)) return you;
      } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e1-steward-room.js:97", _); }
      // An opened human profile records even when a sample/archetype
      // tab is the active one — archetypes are material, never the
      // recorder, and their being active must not silence the form.
      var opened = liveOpenedHumanIds();
      if (opened.length) return opened[0];
      return null;
    }
    function livePlanSteps() {
      // Plan source, smallest sensible default: the guide queued in
      // Session first (the same plan Session plays), else
      // the generated guide text in the Setter output.
      var play = (typeof window.SX.sxGetGuidePlayState === "function") ? window.SX.sxGetGuidePlayState() : null;
      if (play && Array.isArray(play.steps) && play.steps.length) {
        return { steps: play.steps, source: "Session", play: play };
      }
      if (guideText && guideText.value && typeof window.SX.sxParsePlayGuide === "function") {
        var parsed = window.SX.sxParsePlayGuide(guideText.value);
        if (parsed && parsed.steps && parsed.steps.length) return { steps: parsed.steps, source: "Setter", play: play };
      }
      return { steps: [], source: "", play: play };
    }
    function liveTopicIds() {
      var enc = (typeof window.SX.sxSetterEncounterPlan === "function") ? window.SX.sxSetterEncounterPlan() : null;
      if (enc && Array.isArray(enc.topicIds) && enc.topicIds.length) return enc.topicIds.slice();
      var mt = window.SX && window.SX.sxMapTalkContext;
      if (mt && Array.isArray(mt.topicIds) && mt.topicIds.length) return mt.topicIds.slice();
      return [];
    }
    function livePassesVeil(tid, pid) {
      if (!pid || typeof window.__sxTopicPassesVeil !== "function") return true;
      try { return window.__sxTopicPassesVeil(tid, pid) !== false; } catch (_) { return true; }
    }
    function liveTopicsByStep(steps, pid) {
      var byStep = steps.map(function() { return []; });
      var ids = liveTopicIds().filter(function(tid) { return livePassesVeil(tid, pid); });
      if (ids.length) {
        // Encounter-plan topics in plan order, spread across the
        // steps by elapsed-time share so each widget's time is the
        // step it sits in.
        var total = steps[steps.length - 1].end || 1;
        ids.forEach(function(tid, i) {
          var at = ((i + 0.5) / ids.length) * total;
          var si = steps.findIndex(function(st) { return at >= st.start && at < st.end; });
          if (si < 0) si = at < steps[0].start ? 0 : steps.length - 1;
          if (byStep[si].indexOf(tid) < 0) byStep[si].push(tid);
        });
        // Topics named in a step's own text join that step too, so a
        // question the plan explicitly schedules is never missing
        // from the form just because the encounter list omitted it.
        if (typeof window.SX.sxStewardLiveMatchTopics === "function") {
          var placed = {};
          byStep.forEach(function(a) { a.forEach(function(tid) { placed[tid] = true; }); });
          steps.forEach(function(st, si) {
            window.SX.sxStewardLiveMatchTopics(st.activity + " — " + (st.note || ""))
              .filter(function(tid) { return livePassesVeil(tid, pid) && !placed[tid]; })
              .forEach(function(tid) { placed[tid] = true; byStep[si].push(tid); });
          });
        }
        return byStep;
      }
      // No stored topic list: topics named in each step's own text.
      if (typeof window.SX.sxStewardLiveMatchTopics === "function") {
        steps.forEach(function(st, si) {
          byStep[si] = window.SX.sxStewardLiveMatchTopics(st.activity + " — " + (st.note || ""))
            .filter(function(tid) { return livePassesVeil(tid, pid); });
        });
      }
      return byStep;
    }
    function liveRecorded(pid, tid) {
      var store = window.FlexcapadesStore;
      var r = (pid && store && typeof store.getRating === "function") ? store.getRating(pid, tid) : null;
      return (r && (typeof r === "object" || typeof r === "number")) ? r : {};
    }
    /* Canonical widget adapter (owner order 2026-12-15): Scene
       Session mounts the widget-library widget — the same
       SXPlacardWidget the library page serves, inlined verbatim
       into the app bundle — instead of its old hand-rolled
       per-pole sliders, which ignored the declared shape (a Sage
       diamond topic rendered as four range inputs). The adapter
       owns only seeding and persistence; the widget owns the form.
       Writes are diffed per flank against the seed snapshot, so an
       unrated flank the widget renders with defaults is never
       persisted until the person actually moves it — missing
       stays "no position". */
    function liveTopicWidget(tid, pid) {
      var info = (typeof window.SX.sxStewardLiveTopicInfo === "function") ? window.SX.sxStewardLiveTopicInfo(tid) : null;
      if (!info) return null;
      var box = document.createElement("div");
      box.className = "steward-live-topic";
      box.setAttribute("data-live-topic", tid);
      box.style.cssText = "border:1px solid #1e293b;border-radius:6px;padding:8px;margin:6px 0;background:#020617";
      if (!pid) {
        var note = document.createElement("p");
        note.className = "steward-live-norater";
        note.style.cssText = "font-size:12px;color:#fbbf24;margin:2px 0 6px 0";
        note.textContent = "Not recording — load your profile above to answer this question.";
        box.appendChild(note);
      }
      var mountHost = document.createElement("div");
      mountHost.className = "steward-live-canonical";
      box.appendChild(mountHost);
      var generation = live.generation || 0;
      if (!window.SXPlacardWidget || typeof window.SXPlacardWidget.mount !== "function") {
        mountHost.textContent = info.label + " — widget library unavailable; answer from the Hot List.";
        return box;
      }
      var seeded = window.SX.sxLiveWidgetSeed(info, liveRecorded(pid, tid));
      var snap = seeded.snap;
      var opts = seeded.opts;
      opts.disabled = !pid;
      opts.onChange = function(raw, detail) {
        if (!pid || live.pid !== pid || (live.generation || 0) !== generation) return;
        var actions = window.SX.sxLiveWidgetWritePlan(info, snap, raw, detail);
        if (actions.length) window.SX.sxLiveApplyActions(pid, tid, snap, raw, detail, actions);
      };
      opts.onError = function(message) {
        mountHost.textContent = info.label + " — " + message;
      };
      window.SXPlacardWidget.mount(mountHost, opts);
      return box;
    }
    function liveElapsed() {
      return live.accum + (live.running ? (Date.now() - live.startedAt) / 1000 : 0);
    }
    function liveHighlight(scroll) {
      var wrap = document.getElementById("stewardLiveWidgets");
      if (!wrap || typeof wrap.querySelectorAll !== "function") return;
      wrap.querySelectorAll("[data-live-step]").forEach(function(sec, i) {
        var on = i === live.idx;
        sec.style.outline = on ? "2px solid #38bdf8" : "";
        sec.style.background = on ? "rgba(56,189,248,0.08)" : "";
        if (on) sec.setAttribute("aria-current", "step"); else sec.removeAttribute("aria-current");
        // Auto-scroll follows the highlight only while the widget
        // disclosure is open — never yank scroll when tucked away.
        var liveDisc = document.getElementById("stewardLiveDisclosure");
        if (on && scroll && (!liveDisc || liveDisc.open) && typeof sec.scrollIntoView === "function") sec.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      wrap.querySelectorAll("[data-live-question]").forEach(function(li) {
        var on = Number(li.getAttribute("data-live-question")) === live.idx;
        li.style.outline = on ? "2px solid #38bdf8" : "";
        li.style.background = on ? "rgba(56,189,248,0.12)" : "";
        if (on) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      var clock = document.getElementById("stewardLiveClock");
      if (clock && live.steps.length) {
        var st = live.steps[live.idx];
        clock.textContent = liveFmt(liveElapsed()) + " / " + liveFmt(live.steps[live.steps.length - 1].end)
          + " · step " + (live.idx + 1) + " of " + live.steps.length + (st ? " · " + st.activity : "");
      }
      var sp = document.getElementById("stewardLiveStartPause");
      if (sp) sp.textContent = live.running ? "Pause timer" : "Start timer";
    }
    function liveSetIdx(i, scroll) {
      if (!live.steps.length) return;
      live.idx = Math.max(0, Math.min(live.steps.length - 1, i));
      live.accum = live.steps[live.idx].start;
      if (live.running) live.startedAt = Date.now();
      liveHighlight(scroll !== false);
    }
    function liveTick() {
      if (!live.running || !live.steps.length) return;
      var at = liveElapsed();
      var idx = live.steps.findIndex(function(st) { return at >= st.start && at < st.end; });
      if (idx < 0) idx = at < live.steps[0].start ? 0 : live.steps.length - 1;
      if (idx !== live.idx) { live.idx = idx; liveHighlight(true); }
      else liveHighlight(false);
      if (at >= live.steps[live.steps.length - 1].end) liveStopTimer();
    }
    function liveStopTimer() {
      live.accum = liveElapsed();
      live.running = false;
      if (live.timer) { clearInterval(live.timer); live.timer = null; }
      liveHighlight(false);
    }
    var liveRenderedOnce = false;
    function renderLiveListening(forceOpen) {
      var statusEl = document.getElementById("stewardLiveStatus");
      var controls = document.getElementById("stewardLiveControls");
      var wrap = document.getElementById("stewardLiveWidgets");
      if (!statusEl || !controls || !wrap) return;
      if (live.timer) { clearInterval(live.timer); live.timer = null; }
      live = { steps: [], idx: 0, running: false, startedAt: 0, accum: 0, timer: null, pid: liveRaterId(), generation: (live.generation || 0) + 1 };
      wrap.replaceChildren();
      var plan = livePlanSteps();
      var liveDisc = document.getElementById("stewardLiveDisclosure");
      if (!plan.steps.length) {
        if (liveDisc) liveDisc.open = false;
        controls.hidden = true;
        statusEl.textContent = "The response form appears here when a timed plan is made in Setter or queued in Session.";
        return;
      }
      live.steps = plan.steps;
      // Widget disclosure defaults open when a timed plan populates
      // the form; a later re-render keeps the person's tuck-away
      // choice unless the room was explicitly opened (forceOpen).
      if (liveDisc && (forceOpen || !liveRenderedOnce)) liveDisc.open = true;
      liveRenderedOnce = true;
      var byStep = liveTopicsByStep(plan.steps, live.pid);
      var topicCount = byStep.reduce(function(n, a) { return n + a.length; }, 0);
      controls.hidden = false;
      var store = window.FlexcapadesStore;
      var raterName = live.pid && store && typeof store.getProfileName === "function" ? store.getProfileName(live.pid) : "";
      statusEl.textContent = "Timed plan from " + plan.source + " — " + plan.steps.length + " steps"
        + (topicCount ? ", " + topicCount + " questions to answer as they come up." : ".")
        + (live.pid ? " Recording as " + (raterName || "you") + "; answers save as you move them."
                    : " Load your profile to record responses.");
      if (!live.pid) {
        // Sliders must never look silently dead: say plainly at the
        // form why they are off, with one-tap load/select.
        var picker = document.createElement("div");
        picker.className = "steward-live-norater";
        picker.style.cssText = "border:1px solid #92400e;border-radius:8px;padding:10px;margin:8px 0;background:rgba(251,191,36,0.08);color:#fde68a;font-size:13px";
        var opened = liveOpenedHumanIds();
        var msg = document.createElement("p");
        msg.style.cssText = "margin:0 0 8px 0";
        msg.textContent = opened.length
          ? "These sliders are off because no recording profile is selected. Record as:"
          : "These sliders are off because no profile is loaded. Load your profile to record responses:";
        picker.appendChild(msg);
        opened.forEach(function(id) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "action-btn";
          b.setAttribute("data-live-rater", id);
          b.style.cssText = "padding:4px 12px;font-size:13px;margin:0 6px 6px 0;outline:2px solid #38bdf8";
          b.textContent = "Record as " + ((store && store.getProfileName(id)) || "profile");
          b.addEventListener("click", function() {
            liveRaterOverride = id;
            if (store && typeof store.setActiveProfileId === "function") store.setActiveProfileId(id);
            renderLiveListening(false);
          });
          picker.appendChild(b);
        });
        var load = document.createElement("button");
        load.type = "button"; load.className = "action-btn";
        load.setAttribute("data-live-rater", "load");
        load.style.cssText = "padding:4px 12px;font-size:13px;margin:0 6px 6px 0";
        load.textContent = "Load your profile";
        load.addEventListener("click", function() {
          var add = document.querySelector("[data-add-profile]");
          if (add) add.click();
        });
        picker.appendChild(load);
        wrap.appendChild(picker);
      }
      // Dual-tab question list (2026-12-12, owner ruling): the
      // session's questions named in order at the top of Session,
      // exact Hot List topic names, current step highlighted, so
      // the person can follow along in the second tab and find
      // each topic in the Hot List. Clicking jumps to that step.
      if (topicCount) {
        var qBox = document.createElement("nav");
        qBox.setAttribute("aria-label", "Questions for this session, in order");
        qBox.style.cssText = "border:1px solid #1e293b;border-radius:8px;padding:8px;margin:8px 0";
        var qHead = document.createElement("div");
        qHead.style.cssText = "font-size:13px;color:#e2e8f0;font-weight:600;margin-bottom:4px";
        qHead.textContent = "Questions for this session, in order — rate each in the Hot List tab as it comes up:";
        qBox.appendChild(qHead);
        var qOl = document.createElement("ol");
        qOl.style.cssText = "margin:0;padding-left:22px;font-size:13px;color:#cbd5e1";
        plan.steps.forEach(function(st, si) {
          byStep[si].forEach(function(tid) {
            var info = (typeof window.SX.sxStewardLiveTopicInfo === "function") ? window.SX.sxStewardLiveTopicInfo(tid) : null;
            var li = document.createElement("li");
            li.setAttribute("data-live-question", String(si));
            li.style.cssText = "border-radius:4px;padding:2px 6px;cursor:pointer";
            li.textContent = info ? info.label : tid;
            li.addEventListener("click", function() { liveSetIdx(si, true); });
            qOl.appendChild(li);
          });
        });
        qBox.appendChild(qOl);
        wrap.appendChild(qBox);
      }
      plan.steps.forEach(function(st, si) {
        var sec = document.createElement("section");
        sec.setAttribute("data-live-step", String(si));
        sec.style.cssText = "border:1px solid #1e293b;border-radius:8px;padding:8px;margin:8px 0";
        var head = document.createElement("div");
        head.style.cssText = "font-size:13px;color:#e2e8f0;font-weight:600";
        head.textContent = "[" + liveFmt(st.start) + "–" + liveFmt(st.end) + "] " + st.activity;
        sec.appendChild(head);
        if (st.note) {
          var note = document.createElement("p");
          note.style.cssText = "font-size:12px;color:#94a3b8;margin:2px 0 4px 0";
          note.textContent = st.note;
          sec.appendChild(note);
        }
        byStep[si].forEach(function(tid) {
          var w = liveTopicWidget(tid, live.pid);
          if (w) sec.appendChild(w);
        });
        wrap.appendChild(sec);
      });
      // Mirror Session playback when it is already running;
      // otherwise wait at the first step for Start timer / Next.
      if (plan.play && plan.play.on) {
        live.accum = plan.play.elapsedSec || 0;
        live.running = !plan.play.paused;
        live.startedAt = Date.now();
        if (live.running) live.timer = /* raw timer: must survive bfcache/pagehide — clock: live plan tick, re-arms only on play */ setInterval(liveTick, 500);
        var idx = plan.steps.findIndex(function(st) { return live.accum >= st.start && live.accum < st.end; });
        live.idx = idx < 0 ? 0 : idx;
      }
      liveHighlight(false);
    }
    window.SX.sxRenderStewardLiveListening = function() { renderLiveListening(false); };
    (function bindLiveControls() {
      var sp = document.getElementById("stewardLiveStartPause");
      var prev = document.getElementById("stewardLivePrev");
      var next = document.getElementById("stewardLiveNext");
      if (sp) sp.addEventListener("click", function() {
        if (live.running) { liveStopTimer(); return; }
        if (!live.steps.length) return;
        if (liveElapsed() >= live.steps[live.steps.length - 1].end) { live.accum = 0; live.idx = 0; }
        live.running = true;
        live.startedAt = Date.now();
        if (live.timer) clearInterval(live.timer);
        live.timer = /* raw timer: must survive bfcache/pagehide — clock: live plan tick, re-arms only on play */ setInterval(liveTick, 500);
        liveHighlight(false);
      });
      if (prev) prev.addEventListener("click", function() { liveSetIdx(live.idx - 1); });
      if (next) next.addEventListener("click", function() { liveSetIdx(live.idx + 1); });
    })();
    function resetConfirmations() {
      var box=el("Confirmations"); box.replaceChildren(); box.hidden=true;
      if(!room)return;
      room.confirmed.clear();
      if(!room.proposal)return;
      box.hidden=false;
      roomHumanNames(room).forEach(function(name){
        var label=document.createElement("label"), input=document.createElement("input");
        input.type="checkbox"; input.addEventListener("change",function(){
          if(!room)return; if(input.checked)room.confirmed.add(name);else room.confirmed.delete(name);render();
        });
        label.appendChild(input); label.appendChild(document.createTextNode(" "+name+" confirms this exact revision")); box.appendChild(label);
      });
    }
    function stopAudio(){
      if(recognition){try{recognition.abort();}catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e1-steward-room.js:437", _); }recognition=null;}
      if(window.speechSynthesis)window.speechSynthesis.cancel();
    }
    // Reason weights (Steward voice-driven weighting, 2026-12-07): the
    // Steward maps what participants say to the room's reason IDs and, on
    // request, emits a <<<REASON_WEIGHTS_START>>> block. The parser below
    // is strict, mirroring the guide-block contract: balanced markers,
    // every reason ID must be in the room's reasonTopics, every weight an
    // integer in [-100, 100], every basis stated|inferred, every name a
    // room participant. A malformed block or an unknown ID rejects the
    // WHOLE block (never a partial write). The read-back is a proposal
    // like the guide revision: it is shown for the owning participant to
    // correct and confirm, and weights are written to the profile store
    // only after that participant confirms. It is never persisted with
    // the transcript.
    function reasonLookup(data) {
      var map = {};
      (data.reasonTopics || []).forEach(function (t) {
        Object.keys(t.poles || {}).forEach(function (pk) {
          (t.poles[pk] || []).forEach(function (r) {
            if (r && r.id) map[r.id] = { topicId: t.topicId, text: r.text };
          });
        });
      });
      return map;
    }
    function extractReasonWeightsBlock(rawText, data) {
      var src = String(rawText || "");
      var openTag = "<<<REASON_WEIGHTS_START>>>", closeTag = "<<<REASON_WEIGHTS_END>>>";
      var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
      if (!starts && !ends) return { delimited: false, invalid: false, weights: [] };
      if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, weights: [] };
      var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
      if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, weights: [] };
      var body = src.slice(sIdx + openTag.length, eIdx).trim();
      if (!body) return { delimited: true, invalid: true, weights: [] };
      var lookup = reasonLookup(data);
      var names = data.names || [], castIds = data.castIds || [];
      var weights = [], invalid = false, seen = {};
      body.split(/\r?\n/).forEach(function (line) {
        if (invalid) return;
        line = line.trim();
        if (!line) return;
        var parts = line.split("|").map(function (p) { return p.trim(); });
        if (parts.length !== 4) { invalid = true; return; }
        var name = parts[0], rid = parts[1], wStr = parts[2], basis = parts[3];
        var ni = names.indexOf(name);
        if (ni < 0 || !castIds[ni]) { invalid = true; return; }
        var info = lookup[rid];
        if (!info) { invalid = true; return; }
        if (!/^-?\d+$/.test(wStr)) { invalid = true; return; }
        var w = parseInt(wStr, 10);
        if (w < -100 || w > 100) { invalid = true; return; }
        if (basis !== "stated" && basis !== "inferred") { invalid = true; return; }
        var key = castIds[ni] + "|" + rid;
        var entry = { name: name, profileId: castIds[ni], topicId: info.topicId, reasonId: rid, text: info.text, weight: w, basis: basis };
        if (seen[key] !== undefined) weights[seen[key]] = entry; else { seen[key] = weights.length; weights.push(entry); }
      });
      if (invalid || !weights.length) return { delimited: true, invalid: true, weights: [] };
      return { delimited: true, invalid: false, weights: weights };
    }
    function clearReasonReadback() {
      var box = el("ReasonWeights"); if (box) { box.replaceChildren(); box.hidden = true; }
      var btn = el("ApplyReasons"); if (btn) btn.disabled = true;
      if (room) room.reasonReadback = null;
    }
    function renderReasonReadback() {
      var box = el("ReasonWeights"), btn = el("ApplyReasons");
      if (!box || !btn) return;
      box.replaceChildren(); box.hidden = true; btn.disabled = true;
      if (!room || !room.reasonReadback || !room.reasonReadback.weights.length) return;
      box.hidden = false;
      var byName = {};
      room.reasonReadback.weights.forEach(function (w, i) {
        (byName[w.name] || (byName[w.name] = [])).push({ w: w, i: i });
      });
      Object.keys(byName).forEach(function (name) {
        var h = document.createElement("p");
        h.textContent = name + " — the Steward heard these reasons. Correct any weight, drop any reason that is not yours, then confirm.";
        box.appendChild(h);
        byName[name].forEach(function (item) {
          var w = item.w;
          var row = document.createElement("label");
          var num = document.createElement("input");
          num.type = "number"; num.min = "-100"; num.max = "100"; num.step = "25"; num.value = String(w.weight);
          num.setAttribute("data-rw-index", String(item.i));
          num.setAttribute("aria-label", "Weight for: " + w.text);
          var drop = document.createElement("input");
          drop.type = "checkbox"; drop.setAttribute("data-rw-drop", String(item.i));
          drop.setAttribute("aria-label", "Drop this reason");
          row.appendChild(document.createTextNode(w.text + " (" + w.basis + ") "));
          row.appendChild(num);
          row.appendChild(document.createTextNode(" "));
          row.appendChild(drop);
          row.appendChild(document.createTextNode(" drop"));
          box.appendChild(row);
        });
        var cl = document.createElement("label"), ci = document.createElement("input");
        ci.type = "checkbox"; ci.setAttribute("data-rw-confirm", name);
        ci.addEventListener("change", function () { syncReasonApplyButton(); });
        cl.appendChild(ci);
        cl.appendChild(document.createTextNode(" " + name + " confirms this read — apply these weights"));
        box.appendChild(cl);
      });
      syncReasonApplyButton();
    }
    function syncReasonApplyButton() {
      var btn = el("ApplyReasons"); if (!btn) return;
      var box = el("ReasonWeights"); if (!box) { btn.disabled = true; return; }
      var any = box.querySelector("input[data-rw-confirm]:checked");
      btn.disabled = !any;
    }
    // Persistence (2026-12-05, owner-ordered): the conversation is saved on
    // this device only when every named participant agrees to keep it. The
    // stored copy is keyed by a hash of the room's full context (participants,
    // guide text, operation, revision), so a different room never restores
    // another room's transcript. All storage access is guarded: when
    // localStorage is unavailable the room simply stays in-memory.
    function fnv1aHex(s) {
      var h = 0x811c9dc5, i;
      for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      return ("0000000" + h.toString(16)).slice(-8);
    }
    function roomStorageKey(d) { return "sx_steward_room_" + fnv1aHex(JSON.stringify(d)); }
    function storeGet(k) { try { if (typeof localStorage === "undefined") return null; return SexcapadesRuntime.Storage.local.get(k); } catch (_) { return null; } }
    function storeSet(k, v) { try { if (typeof localStorage === "undefined") return false; SexcapadesRuntime.Storage.local.set(k, v); return true; } catch (_) { return false; } }
    function storeRemove(k) { try { if (typeof localStorage === "undefined") return; SexcapadesRuntime.Storage.local.remove(k); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e1-steward-room.js:563", _); } }
    function persistKey() { return room ? roomStorageKey(room.data) : null; }
    function savePersisted() {
      if (!room || room.persistAgreed.size !== roomHumanNames(room).length) return false;
      var k = persistKey(); if (!k) return false;
      var payload = { v: 1, data: room.data, turns: room.turns.slice(0, 200), provider: room.provider, model: room.model, persistAgreed: Array.from(room.persistAgreed), savedAt: new Date().toISOString() };
      try { return storeSet(k, JSON.stringify(payload)); } catch (_) { return false; }
    }
    function clearStored() { var k = persistKey(); if (k) storeRemove(k); }
    function loadPersisted(r) {
      var k = roomStorageKey(r.data), raw = storeGet(k), p = null, i;
      if (!raw) return null;
      try { p = JSON.parse(raw); } catch (_) { storeRemove(k); return null; }
      if (!p || p.v !== 1 || !Array.isArray(p.turns) || !Array.isArray(p.persistAgreed) || !p.data) { storeRemove(k); return null; }
      if (JSON.stringify(p.data) !== JSON.stringify(r.data)) { storeRemove(k); return null; }
      var humanNames = roomHumanNames(r);
      if (p.persistAgreed.length !== humanNames.length) { storeRemove(k); return null; }
      for (i = 0; i < p.persistAgreed.length; i++) { if (humanNames.indexOf(p.persistAgreed[i]) < 0) { storeRemove(k); return null; } }
      return p;
    }
    function renderPersistBoxes() {
      var wrap = el("Persist"), box = el("PersistBoxes");
      box.replaceChildren(); wrap.hidden = true;
      if (!room) return;
      wrap.hidden = false;
      roomHumanNames(room).forEach(function(name) {
        var label = document.createElement("label"), input = document.createElement("input");
        input.type = "checkbox"; input.checked = room.persistAgreed.has(name);
        input.addEventListener("change", function() {
          if (!room) return;
          if (input.checked) room.persistAgreed.add(name); else room.persistAgreed.delete(name);
          if (room.persistAgreed.size === room.data.names.length) savePersisted(); else clearStored();
        });
        label.appendChild(input); label.appendChild(document.createTextNode(" " + name + " agrees to keep this conversation"));
        box.appendChild(label);
      });
    }
    function clear() {
      voiceInterview=false; var vib=el("VoiceInterview"); if(vib)vib.textContent="Start voice interview";
      stopAudio(); serial++; if(pending) pending.abort(); pending=null; room=null;
      el("Turn").value=""; el("Summary").value=""; el("CopyFallback").value=""; el("CopyFallback").hidden=true; resetConfirmations(); clearReasonReadback(); renderPersistBoxes(); el("Consent").checked=false; el("Consent").disabled=false;
      var illEl = el("Illustration"); if (illEl) illEl.disabled=false;
      el("Active").hidden=true; el("Start").disabled=false; render();
    }
    // The room merged into Session (2026-12-12): it is a
    // card inside the Session view, behind its own disclosure
    // triangle. Opening the room lands in Session with the room
    // disclosure open; closing collapses the room and stays in
    // Session. Leaving Session clears the live room (observer
    // below), as leaving the old Steward view did.
    function openRoomView() {
      var safety = document.getElementById("safetyDialog");
      if (safety && !safety.hasAttribute("open")) {
        if (window.SX.sxDialog && typeof window.SX.sxDialog.open === "function") window.SX.sxDialog.open(safety);
        else { safety.hidden = false; safety.setAttribute("open", ""); }
        if (window.SX.sxSentinelRenderAll) window.SX.sxSentinelRenderAll();
      }
      var disc = document.getElementById("stewardRoomSectionDisclosure");
      if (disc) disc.open = true;
      if (dlg && typeof dlg.scrollIntoView === "function") dlg.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    function closeRoomView() {
      var disc = document.getElementById("stewardRoomSectionDisclosure");
      if (disc) disc.open = false;
    }
    // Opening the room is an explicit mode switch: leave every
    // other view so Session is the one view open.
    function closeOtherViews() {
      if (!window.SX.sxDialog || typeof window.SX.sxDialog.closeById !== "function") return;
      ["sceneScoutDialog", "negotiationDialog", "scribeDialog", "scribeChoiceDialog", "outlineDialog"].forEach(function(id) {
        try { window.SX.sxDialog.closeById(id); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e1-steward-room.js:633", _); }
      });
    }
    // Scribe illustration (2026-12-07, owner-ordered): the talk the Scribe
    // prepared, pasted here for rooms opened outside Scribe. Writes back to
    // the session store on input (bound to the current Scribe prompt when
    // the room came from Scribe, unbound otherwise). The room's context is
    // fixed at open, so the field is disabled once the room starts.
    var roomIllustrationEl = el("Illustration");
    if (roomIllustrationEl) roomIllustrationEl.addEventListener("input", function(){
      if (typeof window.__sxSetScribeIllustration === "function") {
        window.__sxSetScribeIllustration(roomIllustrationEl.value, !!(room && room.fromScribe));
      }
    });
    function stop() {
      liveStopTimer();
      if(typeof window.SX.sxPauseGuideIfRunning==="function") window.SX.sxPauseGuideIfRunning();
      clearStored(); clear(); closeRoomView();
    }
    function closeKeep() {
      liveStopTimer();
      if(typeof window.SX.sxPauseGuideIfRunning==="function") window.SX.sxPauseGuideIfRunning();
      clear(); closeRoomView();
    }
    // One-flush pipeline (2026-12-16): opening the room from Setter
    // accumulates current Scribe details; opening from Scribe
    // accumulates the Setter guide. Neither stage is sent through
    // an LLM first — the facilitator evaluates both once, silently,
    // then starts the live session.
    function pipelineRoomOpts(fromScribe, guideTextValue, cast, rev) {
      var scribe = null;
      try {
        if (window.SX && typeof window.SX.sxScribeStewardContext === "function") {
          scribe = window.SX.sxScribeStewardContext();
        }
      } catch (_) { scribe = null; }
      var setterGuideText = String(guideTextValue || "").trim();
      var base = fromScribe && scribe ? Object.assign({}, scribe)
        : { guideText: setterGuideText, castIds: cast, rev: rev, includeHardExcluded: false };
      if (scribe) {
        base.castIds = Array.from(new Set([].concat(base.castIds || [], scribe.castIds || [])));
        base.topicIds = Array.from(new Set([].concat(base.topicIds || [], scribe.topicIds || [])));
        base.form = scribe.form || base.form;
        base.delivery = scribe.delivery || base.delivery;
        base.length = scribe.length || base.length;
        base.lengthUnit = scribe.lengthUnit || base.lengthUnit;
        base.detail = scribe.detail || base.detail;
        base.brief = scribe.brief || base.brief;
        base.illustration = scribe.illustration || base.illustration;
        base.scribePromptText = scribe.promptText || "";
        base.scribeScopeText = String(scribe.guideText || "").trim();
        if (!base.operation) base.operation = scribe.operation || "";
      }
      base.setterGuideText = setterGuideText;
      if (setterGuideText) {
        // Timed Setter guide is the conducting guide; Scribe scope
        // rides alongside in scribeScopeText, never replacing it.
        base.guideText = setterGuideText;
        if (fromScribe) base.discussionOnly = false;
      }
      base.rev = rev;
      base.includeHardExcluded = false;
      base.pipeline = { mode: "one-flush", intermediateLlm: false, stages: [
        { stage: "Setter", status: setterGuideText ? "guide carried" : "no guide text yet", detail: setterGuideText ? "timed guide" : "" },
        { stage: "Scribe", status: scribe ? "details carried" : "no Scribe scope yet", detail: scribe ? (scribe.form || "discussion") : "" },
        { stage: "Session room", status: "context carried", detail: "no intermediate LLM" },
        { stage: "MCP/voice Sage", status: "one flush", detail: "evaluate guide + Scribe silently, then start" }
      ]};
      return base;
    }
    function open(fromSentinel, fromScribe) {
      clear();
      renderLiveListening(true);
      closeOtherViews();
      // Pre-fill the illustration field from the session store (whatever the
      // Scribe staged — BYOK result via Send to Steward, or a paste-back).
      // The binding check in the getter withholds a stale illustration.
      var storedIll = (typeof window.__sxGetScribeIllustration === "function") ? window.__sxGetScribeIllustration() : "";
      var illField = el("Illustration"); if (illField) { illField.value = storedIll; illField.disabled = false; }
      el("Disclosure").textContent=""; el("Provider").textContent="";
      try{
        var engine=window.SX.sxStewardEngine, guide=fromSentinel&&engine?engine.getGuideState():null;
        var text=guide&&guide.text||(guideText&&guideText.value)||"", cast=negGuideParticipantIds();
        // Zero profiles, no selection yet (2026-12-09, owner ruling):
        // the room needs topics and voices to talk about — start the
        // default selection (the whole map) and re-open the room on
        // it. No picker. The room view itself stays closed until the
        // selection exists.
        if (typeof window.SX.sxZeroProfileSelected === "function" && window.SX.sxZeroProfileSelected()
            && !(typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive())) {
          if (typeof window.SX.sxMapTalkStartDefault === "function" && window.SX.sxMapTalkStartDefault()) open(fromSentinel, fromScribe);
          return;
        }
        // Zero-profile (2026-12-07, reworked; Gap 3): the room is
        // entered from a standard scene view with no profile loaded
        // — the Scribe's Send to Steward / Open room (fromScribe),
        // or the header menu while the zero-profile selection is in
        // effect. Baseline is the Scribe illustration (required);
        // the Setter outline is an enhancement when present.
        // Readiness: illustration + 1 human (the user) + operation
        // + model. Archetype voices are NOT a readiness requirement
        // — they are the material, not participants.
        var mtCtx = window.SX && window.SX.sxMapTalkContext;
        var isMapTalkRoom = !!(mtCtx && mtCtx.archetypeIds && mtCtx.archetypeIds.length && (fromScribe || (typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive())));
        if (isMapTalkRoom) {
          // The outline is the context's outline (recorded when the
          // Setter generated it) — never the textarea's possibly
          // stale personal guide. The illustration is the session
          // store's (Send to Steward stages it there).
          var mtOutline = String(mtCtx.outline || "").trim();
          var mtOpts = { mapTalk: mtCtx, guideText: mtOutline, illustration: storedIll, rev: ((guide&&guide.revision)||0)+1, topicIds: (mtCtx.topicIds || []).slice() };
          var mtData = window.SX.sxSceneStewardPromptData(mtOpts);
          var mtProvider = fromScribe ? core.getActiveProvider(document.getElementById("scribeAiProvider")) : getActiveProvider();
          var mtModel = fromScribe ? document.getElementById("scribeGeminiModel")?.value : modelSelect && modelSelect.value;
          var mtMissing = [];
          if (!mtData.illustration.trim()) mtMissing.push("a Scribe illustration — generate one in Scribe and send it to the room first");
          if (!mtData.operation) mtMissing.push("an operation");
          if (!mtModel) mtMissing.push("an AI model");
          if (mtData.names.length !== mtCtx.archetypeIds.length || new Set(mtData.names).size !== mtCtx.archetypeIds.length) mtMissing.push("a distinct name for every voice");
          if (mtMissing.length) {
            el("Start").disabled = true;
            status("Not ready yet — missing: " + mtMissing.join("; ") + ". Add what is missing, then reopen the room.");
            openRoomView(); return;
          }
          room = { opts: mtOpts, data: mtData, provider: mtProvider, model: mtModel, turns: [], proposal: "", reasonReadback: null, confirmed: new Set(), persistAgreed: new Set(), started: false, fromSentinel: fromSentinel, fromScribe: fromScribe, mapTalk: true };
          var mtSaved = loadPersisted(room);
          if (mtSaved) {
            room.turns = mtSaved.turns.slice(0, 200);
            mtSaved.persistAgreed.forEach(function(n){ room.persistAgreed.add(n); });
          }
          renderPersistBoxes(); render();
          el("Disclosure").textContent = mtData.disclosure + " · " + mtData.names.join(", ") + " · " + mtData.operation;
          el("Provider").textContent = mtProvider + " / " + mtModel;
          status(mtSaved && mtSaved.turns.length ? "Restored saved conversation (" + room.turns.length + " turns). Confirm group agreement before starting." : "Confirm group agreement before starting.");
          openRoomView(); return;
        }
        var opts=pipelineRoomOpts(fromScribe,text,cast,((guide&&guide.revision)||0)+1);
        if(!opts){el("Start").disabled=true;status("No eligible shared Scribe topics. Select two or more participants and review the scope.");openRoomView();return;}
        text=opts.guideText;cast=opts.castIds;
        var data=window.SX.sxSceneStewardPromptData(opts), provider=fromScribe?core.getActiveProvider(document.getElementById("scribeAiProvider")):getActiveProvider(), model=fromScribe?document.getElementById("scribeGeminiModel")?.value:modelSelect&&modelSelect.value;
        if(!text.trim()||cast.length<1||!data.operation||data.names.length!==cast.length||new Set(data.names).size!==cast.length||!model){
          el("Start").disabled=true;
          // Name what is actually missing instead of listing every
          // precondition: the old one-size message left users guessing
          // which of the four was absent (and a silent-looking room
          // when the missing piece was not obvious).
          var missing=[];
          if(!text.trim())missing.push(fromSentinel?"a guide queued in Session (or drafted in the Setter)":"a guide in the Setter");
          if(cast.length<1)missing.push("at least one selected participant");
          else if(data.names.length!==cast.length||new Set(data.names).size!==cast.length)missing.push("a distinct name for every participant (two participants share a name — rename one in its profile, then reopen)");
          if(!data.operation)missing.push("an operation");
          if(!model)missing.push("an AI model");
          status("Not ready yet — missing: "+missing.join("; ")+". Add what is missing, then reopen the room.");
          openRoomView(); return;
        }
        room={opts:opts,data:data,provider:provider,model:model,turns:[],proposal:"",reasonReadback:null,confirmed:new Set(),persistAgreed:new Set(),started:false,fromSentinel:fromSentinel,fromScribe:fromScribe};
        var saved=loadPersisted(room);
        if(saved){
          room.turns=saved.turns.slice(0,200);
          saved.persistAgreed.forEach(function(n){room.persistAgreed.add(n);});
        }
        renderPersistBoxes(); render();
        el("Disclosure").textContent=data.disclosure+" · "+data.names.join(", ")+" · "+data.operation;
        el("Provider").textContent=provider+" / "+model; status(saved&&saved.turns.length?"Restored saved conversation ("+room.turns.length+" turns). Confirm group agreement before starting.":"Confirm group agreement before starting.");
      }catch(_){
        clear(); el("Disclosure").textContent="";el("Provider").textContent="";
        el("Start").disabled=true; status("Could not prepare the room. Check the guide, participants and provider, then reopen.");
      }
      openRoomView();
    }
    el("Start").onclick=function(){
      if(!room||!el("Consent").checked)return status("Confirm everyone's agreement first.");
      // Sync the Scribe illustration into the room opts before starting.
      // The field writes back to the session store on input; the getter
      // applies the prompt-binding check, so a stale illustration never
      // starts a room. The field is disabled from here on: the room's
      // context is fixed at open, and changing it requires reopening.
      var illNow = (typeof window.__sxGetScribeIllustration === "function") ? window.__sxGetScribeIllustration() : "";
      if (illNow !== (room.opts.illustration || "")) {
        room.opts.illustration = illNow;
        room.data = window.__sxSceneStewardPromptData(room.opts);
        el("Disclosure").textContent = room.data.disclosure + " · " + room.data.names.join(", ") + " · " + room.data.operation;
      }
      var illEl = el("Illustration"); if (illEl) illEl.disabled = true;
      room.started=true; el("Start").disabled=true; el("Consent").disabled=true; el("Active").hidden=false;
      el("Speaker").replaceChildren(); roomHumanNames(room).forEach(function(name){var o=document.createElement("option");o.value=name;o.textContent=name;el("Speaker").appendChild(o);});
      el("Speaker").selectedIndex=-1; status("Select your own name before contributing.");
    };
    function add(pass){
      if(!room||!room.started||pending)return;
      var name=el("Speaker").value, value=pass?"Pass.":el("Turn").value.trim();
      if(!name||!value)return status("Select your name and enter a contribution.");
      if(room.turns.length>=200)return status("Local room limit reached. Start a fresh room from the reviewed guide.");
      room.turns.push({role:"user",content:name+": "+value});room.proposal="";resetConfirmations();clearReasonReadback();savePersisted();
      el("Turn").value="";el("Speaker").selectedIndex=-1;render();status("Added locally. Invite Steward when ready.");
    }
    el("Send").onclick=function(){add(false);};el("Pass").onclick=function(){add(true);};
    function currentContext(here){

      var engineNow=window.SX.sxStewardEngine, active=here.fromSentinel&&engineNow?engineNow.getGuideState():null;
      var currentText=active&&active.text||(guideText&&guideText.value)||"";
      // Zero-profile (2026-12-07, reworked): the room's context
      // is the selection (voices + outline), never the personal
      // participants or the Scribe's 2+ profile context. The
      // illustration is the session store's — the Start handler
      // syncs it into the opts, so the context check reads the same
      // store. A changed outline or illustration correctly fails the
      // match (the room's context is fixed at open) and the room
      // rejects with "Disclosure changed", as a personal room does.
      if (here.mapTalk) {
        var mt = window.SX && window.SX.sxMapTalkContext;
        if (!mt || !mt.archetypeIds || !mt.archetypeIds.length) return null;
        var mtIll = (typeof window.__sxGetScribeIllustration === "function") ? window.__sxGetScribeIllustration() : "";
        var mtOpts = { mapTalk: mt, guideText: String(mt.outline || "").trim(), illustration: mtIll, rev: ((active&&active.revision)||0)+1 };
        return window.SX.sxSceneStewardPromptData(mtOpts);
      }
      var currentOpts=pipelineRoomOpts(here.fromScribe,currentText,here.fromScribe?(here.opts.castIds||[]):negGuideParticipantIds(),((active&&active.revision)||0)+1);
      return currentOpts && window.SX.sxSceneStewardPromptData(currentOpts);
    }
    function contextMatches(here){
      try{return JSON.stringify(currentContext(here))===JSON.stringify(here.data);}catch(_){return false;}
    }
    function rejectContext(message){
      clearStored();clear();el("Start").disabled=true;el("Disclosure").textContent="";el("Provider").textContent="";status(message);
    }
    async function invite(synth){
      if(!room||!room.started||pending)return;
      var here=room,ticket=++serial;
      if(here.turns.length>=200)return status("Local room limit reached. End this room and start fresh.");
      if(!contextMatches(here))return rejectContext("Disclosure changed or could not be verified. Reopen and renew agreement.");
      here.proposal="";resetConfirmations();clearReasonReadback();
      var recent=here.turns.slice(-12), recap=el("Summary").value.trim();
      var messages=[];
      if(here.turns.length>recent.length)messages.push({role:"user",content:"Earlier turns omitted from this provider context. Do not infer their contents or consent. "+(recap?"Group-entered recap (not authorization): "+recap:"No recap supplied.")});
      else if(recap)messages.push({role:"user",content:"Group-entered recap (not authorization): "+recap});
      messages=messages.concat(recent.map(function(t){return {role:t.role,content:t.content};}));
      var roomBridge=window.SX.sxSentinelRoom;
      var roomState=roomBridge&&typeof roomBridge.roomStateForLlm==="function"?roomBridge.roomStateForLlm():null;
      messages.push({role:"user",content:(synth?"Human invitation: Synthesize.":"Human invitation: facilitate the next useful exchange.")+
        (roomState?"\n\nCURRENT MULTI-DEVICE ROOM STATE (host-supplied; values/completion only where disclosure permits):\n"+roomState+
          "\nMANDATORY TOPIC–WIDGET SYNCHRONIZATION: before this reply introduces, advances to, skips to, meanders to, or returns to any different topic, resolve its exact ID and " +
          "end the reply with exactly one ROOM_FOCUS marker for that destination topic; only then discuss it. A participant saying next/skip/move on, your own decision to change " +
          "topics, session opening, and returning to an earlier topic all require the marker first. Remaining on the same topic does not. You control the agenda (2026-12-25): advancing moves every seat at once, no host approval; outside-agenda topics need no host permission and join the agenda. Track conversational topic separately from last confirmed room topic and check they match before replying; never claim a transition " +
          "succeeded without confirmation.\nDISCUSSED-REASON HIGHLIGHTS: when this reply discusses or prompts specific recorded reasons on the current topic, also end it with " +
          "exactly one silent ROOM_REASONS marker: <<<ROOM_REASONS>>> then a line topic=<exact current topic ID> | mode=replace, then ONE reason line reason=<exact reason ID> | " +
          "pole=<exact pole key> | flank=advocacy or receptivity (give/receive on activity maps) | state=discussed or prompted, then <<<ROOM_REASONS_END>>>. Highlight only the few " +
          "reason you are talking about right now, never a batch or the whole list — everything flashing at once is unhelpful; phones shade/flash that one reason and pulse only its pole and every reason is tappable to tag influential in their pole selection, discussed or not, " +
          "privately on each own profile with no taps/counts/names returned to you — unless a person explicitly signals undiscussed picks, which arrives as an [undiscussed " +
          "influential reason] comment naming only those reasons; then highlight and discuss them, never skipping merely because assent is unanimous or ratings match, since the same " +
          "rating may rest on different reasons; read it through the encounter operation — Cross similarity, Straight complementarity, Circle Minus difference. Never vocalize IDs or " +
          "the marker, and highlight none if no recorded reason fits. Synchronization is conversationally invisible: silently synchronize topics and highlight reasons, never " +
          "announce the tool, marker, widget, sync, or any ID, and mention the widget only when genuinely helpful (a participant is lost or cannot see it); blocking synchronization " +
          "and verification are unchanged. Facilitation is map-driven, not bound to a single topic or agenda order: meander across topics as the conversation discovers " +
          "(outside-agenda topics need no host permission; host may veto after), use recognizable reason language verbatim enough that a phone user recognizes it in its pole tip and can multi-select " +
          "it there, with natural paraphrase and illustration around it, breadcrumb only genuinely unmapped discoveries after confirmation, and do not dwell on increasingly narrow " +
          "questions at the expense of exploring the map. Speak so a listener can follow entirely by ear, carrying topic, pole, and reason substance in the discussion itself. Notes, " +
          "breadcrumbs, and reasons carry provenance — who said it, participant testimony vs Sage observation/hypothesis vs canonical map material, topic/pole/reason, " +
          "confirmed vs unconfirmed — and Sage inference is never participant testimony; private/host-shared/Veiled boundaries unchanged.":"")});
      messages=messages.reduce(function(a,m){var last=a[a.length-1];if(last&&last.role===m.role)last.content+="\n"+m.content;else a.push(m);return a;},[]);
      while(messages.length>1 && messages[0].role==="assistant")messages.shift();
      if(messages.some(function(m){return m.content.length>24000;}))return status("Recent contributions exceed provider context; shorten your recap or start a new room.");
      pending=new AbortController();var signal=pending.signal,timer=/* raw timer: must survive bfcache/pagehide — watchdog: steward wait abort deadline */ setTimeout(function(){if(pending&&serial===ticket)pending.abort();},60000);
      render();status("Waiting for Steward…");
      try{
        var key=await core.resolveApiKey(null,here.provider);
        if(signal.aborted||serial!==ticket)return;
        if(!contextMatches(here))return rejectContext("Disclosure changed or could not be verified before sending. Reopen and renew agreement.");
        var result=await core.streamTextGeneration({provider:here.provider,model:here.model,apiKey:key,systemPrompt:window.SX.sxBuildSceneStewardPrompt(here.opts),messages:messages,fullPrompt:messages.map(function(m){return m.role+": "+m.content;}).join("\n\n"),useGeminiSystemInstruction:true,signal:signal,maxTokens:1600,temperature:0.5,logPrefix:"Steward"});
        if(serial!==ticket||signal.aborted)return;
        if(!contextMatches(here))return rejectContext("Disclosure changed or could not be verified while awaiting reply. Reopen and renew agreement.");
        var reply=String(result.totalText||"").trim();if(!reply)throw Error("Empty reply");
        var focusResult=null;
        if(roomBridge&&typeof roomBridge.applyLlmReply==="function"){
          focusResult=await roomBridge.applyLlmReply(reply,{source:"steward-byok"});
          if(focusResult&&typeof focusResult.text==="string"&&focusResult.text)reply=focusResult.text;
          else if(focusResult&&focusResult.delimited)reply=reply.replace(/<<<ROOM_(?:FOCUS|REASONS)>>>[\s\S]*?<<<ROOM_(?:FOCUS|REASONS)_END>>>/g,"").trim();
        }
        here.turns.push({role:"assistant",content:reply}); savePersisted();
        var engine=window.SX.sxStewardEngine,parsed=engine&&engine.extractDelimitedGuideBlock(reply);
        here.proposal=!here.fromScribe&&!result.hitTokenLimit&&parsed&&parsed.delimited&&parsed.revision===here.data.nextRev&&parsed.parsed.steps.length&&reply.includes("<<<SENTINEL_CHANGELOG_END>>>")?reply:"";
        resetConfirmations();
        var rw=extractReasonWeightsBlock(reply,here.data);
        var focusNote=focusResult&&focusResult.highlighted?" Discussed reasons highlighted on every phone; influential-reason tags stay private."
          :focusResult&&focusResult.moved?" Shared widget moved to the discussed topic on every phone."
          :focusResult&&focusResult.needsApproval?" Topic move needs attention in the phone room; widget has not moved yet."
          :focusResult&&focusResult.delimited&&focusResult.invalid?" Room-focus marker was invalid; widget stayed put."
          :focusResult&&focusResult.delimited&&focusResult.error?" "+focusResult.error:"";
        if (rw.delimited && rw.invalid) {
          clearReasonReadback();
          status("Steward replied, but its reason read-back could not be read — ask it to restate the reasons."+focusNote);
        } else if (rw.delimited && rw.weights.length) {
          here.reasonReadback={weights:rw.weights};
          renderReasonReadback();
          status("Steward replied. A reason read-back is ready below — each person corrects and confirms only their own."+(here.proposal?" A guide revision is also awaiting confirmation.":"")+focusNote);
        } else {
          clearReasonReadback();
          status((result.hitTokenLimit?"Reply truncated; no revision available.":"Steward replied. No guide change applied.")+focusNote);
        }
        if(voiceInterview&&room===here){
          // Speak the natural reply only; the focus marker was
          // already parsed silently and stripped from `reply`.
          pending=null;render();
          speakSteward(reply,function(){if(voiceInterview&&room===here)listenOnce();});
        }
      }catch(e){if(serial===ticket){status("Request failed or stopped. No revision applied.");if(voiceInterview){pending=null;listenOnce();}}}
      finally{clearTimeout(timer);if(serial===ticket){pending=null;render();}}
    }
    el("Summary").addEventListener("input",function(){if(room){room.proposal="";resetConfirmations();render();}});
    el("Ask").onclick=function(){invite(false);};el("Synthesize").onclick=function(){invite(true);};
    var applyPastebackBtn=el("ApplyPasteback");
    if(applyPastebackBtn)applyPastebackBtn.onclick=async function(){
      if(!room||!room.started)return status("Start the Steward room first.");
      var box=el("Pasteback"), text=box?String(box.value||"").trim():"";
      if(!text)return status("Paste the external Steward reply first.");
      var bridge=window.SX.sxSentinelRoom;
      if(!bridge||typeof bridge.applyLlmReply!=="function")return status("Phone-room bridge unavailable in this build.");
      var res=await bridge.applyLlmReply(text,{source:"steward-pasteback"});
      var clean=res&&typeof res.text==="string"&&res.text?res.text:text.replace(/<<<ROOM_(?:FOCUS|REASONS)>>>[\s\S]*?<<<ROOM_(?:FOCUS|REASONS)_END>>>/g,"").trim();
      if(clean){room.turns.push({role:"assistant",content:clean});savePersisted();render();}
      if(res&&res.moved){if(box)box.value="";status("External Steward reply applied. Shared widget moved on every phone.");}
      else if(res&&res.needsApproval)status("External Steward reply added. Topic move needs attention in the phone room.");
      else if(res&&res.delimited&&res.invalid)status(res.error||"Room-focus marker was invalid; widget stayed put.");
      else if(res&&!res.delimited)status("External Steward reply added, but it carried no room-focus marker; widget stayed put.");
      else status((res&&res.error)||"External Steward reply added; widget stayed put.");
    };
    /* Open-plan-as-phone-room button removed 2026-12-18: the agenda
       loads by default on entering Session (10h auto-agenda). */
    if (el("Review")) el("Review").onclick=function(){ /* dormant: button commented out 2026-12-18 */
      if(!room||!room.proposal||pending||room.confirmed.size!==room.data.names.length)return;
      if(!contextMatches(room))return rejectContext("Disclosure changed or could not be verified; reopen and renew agreement.");
      var proposal=room.proposal;
      clear();closeRoomView();var input=document.getElementById("stewardImportInput");
      if(input&&window.SX.sxStewardEngine){input.value=proposal;window.SX.sxStewardEngine.openImportDialog();}
    };
    el("ApplyReasons").onclick=function(){
      if(!room||!room.reasonReadback||pending)return;
      var box=el("ReasonWeights"); if(!box)return;
      var setFn=window.__sxSetReasonWeight, clearFn=window.__sxClearReasonWeight;
      if(typeof setFn!=="function")return status("Reason weights cannot be saved in this build.");
      var confirmed={};
      box.querySelectorAll("input[data-rw-confirm]:checked").forEach(function (c) { confirmed[c.getAttribute("data-rw-confirm")] = true; });
      var applied=0, dropped=0;
      room.reasonReadback.weights.forEach(function (w, i) {
        if (!confirmed[w.name]) return;
        var dropEl=box.querySelector('input[data-rw-drop="'+i+'"]');
        if (dropEl && dropEl.checked) {
          if (typeof clearFn === "function") clearFn(w.profileId, w.topicId, w.reasonId);
          dropped++;
          return;
        }
        var numEl=box.querySelector('input[data-rw-index="'+i+'"]');
        var val=w.weight;
        if (numEl) { var n=parseInt(numEl.value, 10); if (Number.isFinite(n)) val=Math.max(-100, Math.min(100, n)); }
        if (setFn(w.profileId, w.topicId, w.reasonId, val, "steward-" + w.basis, null, { confirmed: true })) {
          applied++;
          try {
            if (window.SX && typeof window.SX.sxRecordConversationHistory === "function")
              window.SX.sxRecordConversationHistory(w.profileId,
                { topic: w.topicId, reasons: [ w.reasonId ], source: "steward-confirmed" });
          } catch (_) {
            if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function")
              window.SX.sxErrLog("10e1-steward-room.js:995", _);
          }
        } // read-back checkbox is the person's explicit confirm
      });
      var names=Object.keys(confirmed);
      clearReasonReadback();
      status("Reason weights applied for " + (names.length ? names.join(", ") : "nobody") + " (" + applied + " kept, " + dropped + " dropped). Each person confirmed only their own read-back.");
    };
    el("CopyRoomPrompt").onclick=function(){
      if(!room)return status("Open the room first.");
      var text="";
      try{ text=(typeof window.SX.sxBuildSceneStewardRoomExport==="function")?window.SX.sxBuildSceneStewardRoomExport(room.opts):""; }catch(_){ text=""; }
      if(!text)return status("Could not build the room prompt. Check the guide and participants, then try again.");
      var box=el("CopyFallback"); box.value=text; box.hidden=false; if(typeof box.select==="function")box.select();
      var nav=(typeof navigator!=="undefined")?navigator:null;
      if(nav&&nav.clipboard&&typeof nav.clipboard.writeText==="function"){
        nav.clipboard.writeText(text).then(function(){ status("Room prompt copied. Paste it into any AI chat to run the room there."); }).catch(function(){ status("Clipboard copy blocked — the prompt is shown below; copy it manually."); });
      }else{
        status("Clipboard unavailable — the prompt is shown below; copy it manually.");
      }
    };
    // Voice interview: speak naturally; the app adds the turn,
    // invites the Steward (BYOK, no copy-paste), parses the silent
    // focus marker so every phone shows the topic widget, speaks
    // the reply aloud with the marker stripped, then reopens the
    // microphone. Say "stop voice interview" or tap the button.
    function speakSteward(text, onDone){
      var bridge=window.SX.sxSentinelRoom;
      if(bridge&&typeof bridge.speakText==="function")return bridge.speakText(text,onDone);
      var clean=String(text||"").replace(/<<<[A-Z_]+>>>[\s\S]*?<<<[A-Z_]+_END>>>/g," ").replace(/\s+/g," ").trim();
      if(!clean||!window.speechSynthesis||!window.SpeechSynthesisUtterance){if(onDone)onDone(false);return false;}
      stopAudio();
      var utt=new window.SpeechSynthesisUtterance(clean);
      var voice=window.speechSynthesis.getVoices().find(function(v){return v.localService;});
      if(voice)utt.voice=voice;
      utt.onend=function(){if(onDone)onDone(true);};
      utt.onerror=function(){if(onDone)onDone(false);};
      window.speechSynthesis.speak(utt);
      return true;
    }
    function voiceInterviewButton(){
      var b=el("VoiceInterview");
      if(b)b.textContent=voiceInterview?"Stop voice interview":"Start voice interview";
    }
    function stopVoiceInterview(note){
      voiceInterview=false; voiceInterviewButton(); stopAudio();
      if(note)status(note);
    }
    function listenOnce(){
      if(!voiceInterview||!room||!room.started||pending)return;
      var STT=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!STT)return stopVoiceInterview("Speech recognition unavailable in this browser; voice interview stopped.");
      if(!el("Speaker").value){
        var names=roomHumanNames(room);
        if(names.length)el("Speaker").value=names[0];
      }
      var here=room;
      recognition=new STT();recognition.interimResults=false;recognition.maxAlternatives=1;
      recognition.onresult=function(e){
        if(room!==here||!voiceInterview)return;
        var said=String(e.results[0][0].transcript||"").trim().slice(0,4000);
        if(!said){listenOnce();return;}
        if(/\bstop (the )?voice interview\b/i.test(said))return stopVoiceInterview("Voice interview stopped.");
        el("Turn").value=said;
        add(false);
        status("Heard you. Asking the Steward…");
        invite(false);
      };
      recognition.onerror=function(e){
        if(!voiceInterview)return;
        if(e&&(e.error==="no-speech"||e.error==="aborted")){listenOnce();return;}
        stopVoiceInterview("Microphone unavailable; voice interview stopped. Type instead, or start it again.");
      };
      recognition.onend=function(){recognition=null;};
      status("Listening — speak naturally. Say “stop voice interview” to end.");
      try{recognition.start();}catch(_){stopVoiceInterview("Microphone could not start; voice interview stopped.");}
    }
    var voiceInterviewBtn=el("VoiceInterview");
    if(voiceInterviewBtn)voiceInterviewBtn.onclick=function(){
      if(voiceInterview)return stopVoiceInterview("Voice interview stopped.");
      if(!room||!room.started)return status("Start the room first, then start the voice interview.");
      if(pending)return status("Wait for the Steward reply first.");
      var STT=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!STT)return status("Speech recognition unavailable in this browser.");
      if(!window.confirm("Voice interview: your speech may go to your browser's speech provider, each turn is sent to the selected AI provider, and replies are read aloud. The room-focus marker is silent and never spoken. Start?"))return;
      voiceInterview=true; voiceInterviewButton();
      // Open with the Steward taking up the current/first topic,
      // unless a conversation is already under way.
      if(!room.turns.length){status("Voice interview started. Asking the Steward to open…");invite(false);}
      else listenOnce();
    };
    el("Voice").onclick=function(){
      if(!room||!room.started||pending||!el("Speaker").value)return status("Select your name first.");
      var STT=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!STT)return status("Speech recognition unavailable in this browser.");
      if(!window.confirm("Speech recognition may send audio to your browser's speech provider. Dictate only your own contribution; review the text before adding it."))return;
      stopAudio(); var here=room, who=el("Speaker").value;
      recognition=new STT();recognition.interimResults=false;recognition.maxAlternatives=1;
      recognition.onresult=function(e){if(room===here&&el("Speaker").value===who)el("Turn").value=String(e.results[0][0].transcript||"").slice(0,4000);};
      recognition.onerror=function(){status("Dictation unavailable; type instead.");};
      try{recognition.start();}catch(_){status("Dictation unavailable; type instead.");}
    };
    el("Read").onclick=function(){
      if(!room||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return status("Read-aloud unavailable.");
      var last=room.turns.slice().reverse().find(t=>t.role==="assistant");
      if(!last)return status("No Steward reply yet.");
      // Marker/machine blocks are silent: never read them aloud.
      if(!speakSteward(last.content))return status("No local speech voice available.");
    };
    el("Silence").onclick=stopAudio;
    el("Retract").onclick=function(){stop();window.alert("Local conversation cleared. Provider records may remain. Binding limits are unchanged.");};
    el("Stop").onclick=stop;el("Close").onclick=closeKeep;
    // Leaving Session clears the live room and stops the form
    // timer, as leaving the old Steward view did: watch the
    // Session view's open attribute. clear() never touches it.
    var safetyEl = document.getElementById("safetyDialog");
    if (typeof MutationObserver === "function" && safetyEl) {
      try {
        new MutationObserver(function(records) {
          for (var i = 0; i < records.length; i++) {
            if (records[i].attributeName !== "open") continue;
            if (!safetyEl.hasAttribute("open")) { liveStopTimer(); clear(); break; }
          }
        }).observe(safetyEl, { attributes: true, attributeFilter: ["open"] });
      } catch (_) { window.SX.sxErrLog("steward-room-close-watch", _); }
    }
    var a=document.getElementById("setterOpenStewardRoom"),b=document.getElementById("gwOpenStewardRoom");
    if(a)a.onclick=function(){open(false);};if(b)b.onclick=function(){open(true);};
    var c=document.getElementById("scribeOpenStewardRoom");if(c)c.onclick=function(){open(false,true);};
    // Room entry: former Steward entry points land here, in
    // Session. Prefers a guide queued in Session, falls
    // back to the Setter's guide text.
    window.SX.sxOpenStewardRoom = function() { open(true); };
    /* Prepare-a-guide button removed 2026-12-18: it only pointed
       back to Setter, which the numbered view selector already carries. */
  })();
});
