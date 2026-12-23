  // S5: participant is principal author — accept, edit, or reject.
  function resolveSynthesis(enc, synthesisId, action, editedText) {
    var s = enc.syntheses.find(function (x) { return x.id === synthesisId; });
    if (!s || s.state !== "tentative") return { ok: false, reason: "not-tentative" };
    if (action === "accept") s.state = "accepted";
    else if (action === "edit") {
      var clean = String(editedText || "").trim();
      if (!clean) return { ok: false, reason: "empty-edit" };
      s.text = clean; s.state = "edited"; s.provenance = "participant-edited";
    } else if (action === "reject") s.state = "rejected";
    else return { ok: false, reason: "bad-action" };
    enc.pendingRequest = null;
    recordEvent(enc, "synthesis-" + s.state, { synthesisId: s.id });
    return { ok: true, synthesis: s };
  }

  // Receipt carries expressed turns and participant-accepted/edited
  // synthesis only; tentative and rejected synthesis never travel (S5/S8).
  function buildReceipt(enc) {
    return {
      id: enc.id, revision: enc.revision,
      experience: enc.experience, role: enc.role, inquirySource: enc.inquirySource,
      delivery: enc.delivery, questioner: enc.questioner,
      turns: enc.turns.filter(function (t) { return t.kind === "answer"; })
        .map(function (t) { return { text: t.text, provenance: "expressed" }; }),
      syntheses: enc.syntheses.filter(function (s) {
        return (s.state === "accepted" || s.state === "edited") && derivedStillAuthorized(enc, s);
      })
        .map(function (s) { return { text: s.text, provenance: s.provenance, state: s.state }; }),
      events: enc.events.map(function (e) { return e.type; })
    };
  }

  var api = {
    ALLOWED_MATERIAL_CLASSES: ALLOWED_MATERIAL_CLASSES,
    filterMaterial: filterMaterial, checkNonDisclosure: checkNonDisclosure,
    snapshotDigest: snapshotDigest, authorizedSnapshot: authorizedSnapshot,
    failRequest: failRequest, requireReview: requireReview,
    acknowledgeReview: acknowledgeReview,
    createEncounter: createEncounter, start: start,
    switchInquirySource: switchInquirySource, buildPrompt: buildPrompt,
    isRequestCurrent: isRequestCurrent,
    beginRequest: beginRequest, acceptProviderReply: acceptProviderReply,
    answer: answer, pass: pass, retract: retract,
    yieldEncounter: yieldEncounter, resume: resume, close: close,
    resolveSynthesis: resolveSynthesis, buildReceipt: buildReceipt
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window === "undefined") return;
  window.__sxGuidedSocratic = api;

  // ---- UI: panel injected into the Scribe choice dialog ----
  function profileState() {
    return window.SexcapadesEngine && window.SexcapadesEngine.State;
  }
  function activeProfileId() {
    var state = profileState();
    return state && typeof state.getActiveProfileId === "function" ? state.getActiveProfileId() : null;
  }
  // Canonical pseudo-profile check first (bridge, then sync engine),
  // then the comparison record itself: group/pair/sample/reference
  // records are derived or public material, never a human subject.
  function isDerivedProfile(state, id) {
    if (typeof window.__sxIsPseudoProfile === "function" && window.__sxIsPseudoProfile(id)) return true;
    var engine = window.__SEXCAPADES_SYNC_ENGINE;
    if (engine && typeof engine.isPseudoProfile === "function" && engine.isPseudoProfile(id)) return true;
    var raw = state && state.raw;
    if (raw && raw.sampleFlags && raw.sampleFlags[id]) return true;
    if (window.SEXCAPADES_SAMPLE_PROFILES && window.SEXCAPADES_SAMPLE_PROFILES[id]) return true;
    var rec = state && typeof state.getComparisons === "function" ? state.getComparisons(id) : null;
    if (!rec) return false;
    return !!(rec.pairOp != null || rec.isPseudoProfile || rec.sample || rec.archetype ||
      ["group", "pair", "sample", "reference", "archetype"].indexOf(rec.kind) >= 0 ||
      (Array.isArray(rec.sourceIds) && rec.sourceIds.length >= 2) ||
      (Array.isArray(rec.sourceProfiles) && rec.sourceProfiles.length >= 2));
  }
  function collectMaterialFor(id) {
    var state = profileState();
    if (!state || !id || typeof state.getRatings !== "function") return [];
    if (isDerivedProfile(state, id)) return [];
    var ratings = state.getRatings(id) || {};
    var veilEnabled = typeof state.getVeilEnabled === "function" ? !!state.getVeilEnabled(id) : false;
    var raw = state.raw || {};
    var sources = raw.sources && raw.sources[id];
    var imported = raw.importedChildren && raw.importedChildren[id];
    return Object.keys(ratings).map(function (topicId) {
      // Ownership-safe metadata: taxonomy first, then only this
      // participant's imported children; never the painted shared
      // registry, where another profile's same-ID private import
      // could substitute its label at the egress boundary.
      var meta = typeof window.__sxMeta === "function"
        ? window.__sxMeta(topicId, [{ id: id, importedChildren: imported || {} }]) : null;
      if (!meta || !meta.label) return null; // eligible, readable labels only
      // Canonical provenance: absent rating source means manual (own);
      // any recorded non-manual source, or a topic definition that only
      // exists as an imported child, is unknown ownership — denied.
      var topicSources = sources && sources[topicId];
      var unknownOwnership = !!(imported && imported[topicId]) ||
        (topicSources && Object.keys(topicSources).some(function (flank) {
          return !/^(manual|own|expressed|participant)/.test(String(topicSources[flank]));
        }));
      var passes = typeof window.__sxTopicPassesVeil === "function"
        ? !!window.__sxTopicPassesVeil(topicId, id)
        : !veilEnabled; // fail closed when canonical Veil is unavailable
      return {
        topicId: topicId, label: String(meta.label), value: null,
        materialClass: "own-rating", authorized: true, provenance: "own",
        ownerId: id, derived: unknownOwnership,
        veilExcluded: veilEnabled && !passes
      };
    }).filter(Boolean);
  }
  // Live authorized snapshot for the active participant, recomputed at
  // request begin, immediately before send, and on reply.
  function collectSnapshot(source) {
    var id = activeProfileId();
    var material = source === "map-led" ? collectMaterialFor(id) : [];
    return {
      participantId: id || null, material: material,
      authorizedDigest: api.authorizedSnapshot(material, id || null).digest
    };
  }

  function initUi() {
    var host = document.querySelector("#scribeChoiceDialog .dialog-body");
    if (!host || document.getElementById("guidedSocraticPanel")) return;
    var panel = document.createElement("details");
    panel.id = "guidedSocraticPanel";
    panel.innerHTML =
      '<summary style="cursor:pointer;font-size:13px;color:#a5f3fc;padding:4px 0;">Guided Socratic (stage 1)</summary>' +
      '<p style="font-size:12px;color:#94a3b8;">Illumination before challenge. Map-led uses only your authorized, Veil-passing ratings; question-led uses none. Synthesis is tentative and inferred until you accept it.</p>' +
      '<label style="font-size:12px;color:#e2e8f0;"><input type="radio" name="gsSource" value="map-led" checked> Map-led</label> ' +
      '<label style="font-size:12px;color:#e2e8f0;"><input type="radio" name="gsSource" value="question-led"> Question-led</label> ' +
      '<input id="gsQuestioner" type="text" placeholder="Ensemble questioner (optional, fictional)" style="margin-left:8px;">' +
      '<div style="margin:8px 0;display:flex;gap:6px;flex-wrap:wrap;">' +
      '<button type="button" class="action-btn" id="gsStart">Begin</button>' +
      '<button type="button" class="action-btn" id="gsPass">Pass</button>' +
      '<button type="button" class="action-btn" id="gsDecline">Decline</button>' +
      '<button type="button" class="action-btn" id="gsRetract">Retract last answer</button>' +
      '<button type="button" class="action-btn" id="gsYield">Yield</button>' +
      '<button type="button" class="action-btn" id="gsResume">Resume</button>' +
      '<button type="button" class="action-btn" id="gsClose">Close</button></div>' +
      '<div id="gsTranscript" aria-live="polite" style="font-size:13px;color:#e2e8f0;white-space:pre-wrap;"></div>' +
      '<div id="gsSynthesis" style="font-size:13px;color:#fde68a;"></div>' +
      '<textarea id="gsAnswer" rows="3" placeholder="Your answer" style="width:100%;"></textarea>' +
      '<button type="button" class="action-btn" id="gsAnswerBtn">Answer</button> ' +
      '<span id="gsStatus" role="status" style="font-size:12px;color:#94a3b8;"></span>';
    host.appendChild(panel);

    var enc = null;
    var $ = function (id) { return document.getElementById(id); };
    function render() {
      if (!enc) return;
      $("gsTranscript").textContent = enc.turns.map(function (t) {
        return t.kind === "question" ? (enc.questioner ? enc.questioner.name + " (fictional): " : "Q: ") + t.text
          : t.kind === "answer" ? "You: " + t.text : "(passed)";
      }).join("\n\n");
      var pending = enc.syntheses.find(function (s) { return s.state === "tentative"; });
      $("gsSynthesis").innerHTML = "";
      if (pending) {
        var span = document.createElement("span");
        span.textContent = "Tentative synthesis (inferred, not yet yours): " + pending.text + " ";
        $("gsSynthesis").appendChild(span);
        [["Accept", "accept"], ["Edit", "edit"], ["Reject", "reject"]].forEach(function (pair) {
          var btn = document.createElement("button");
          btn.type = "button"; btn.className = "action-btn"; btn.textContent = pair[0];
          btn.addEventListener("click", function () {
            if (pair[1] === "edit") {
              var edited = window.prompt("Edit the tentative synthesis in your own words:", pending.text);
              if (edited != null) api.resolveSynthesis(enc, pending.id, "edit", edited);
            } else api.resolveSynthesis(enc, pending.id, pair[1]);
            render();
          });
          $("gsSynthesis").appendChild(btn);
        });
      }
      $("gsStatus").textContent = enc.status + " · " + enc.inquirySource + " · revision " + enc.revision;
    }
    var abortController = null;
    var askSeq = 0;
    function abortPending() {
      if (abortController) { abortController.abort(); abortController = null; }
    }
    function visibilityToken() {
      var dialog = document.getElementById("scribeChoiceDialog");
      return [dialog ? String(dialog.hidden) : "-", dialog ? String(dialog.open) : "-",
        String(panel.isConnected)].join("|");
    }
    function liveBinding(encounter, core) {
      var snapshot = collectSnapshot(encounter.inquirySource);
      var modelEl = document.getElementById("scribeGeminiModel");
      return {
        participantId: snapshot.participantId,
        authorizedDigest: snapshot.authorizedDigest,
        provider: core.getActiveProvider(document.getElementById("scribeAiProvider")),
        model: modelEl ? modelEl.value : null,
        inquirySource: encounter.inquirySource,
        visible: visibilityToken(),
        snapshot: snapshot
      };
    }
    // Live scope moved under a request: never send/accept on the old
    // binding. Participant change closes the encounter (its subject is
    // gone); authorized-scope change refreshes material to the live
    // snapshot; provider/model/visibility change just drops the
    // request. All paths require explicit review (Resume) to retry.
    function invalidateForLiveChange(encounter, live, phase) {
      var sent = phase === "reply" ? " Reply discarded." : " Nothing was sent.";
      if (live.participantId !== encounter.participantId) {
        api.close(encounter);
        return "Active profile changed; encounter closed." + sent;
      }
      if (live.authorizedDigest !== api.snapshotDigest(encounter.material)) {
        var snap = live.snapshot, switched = null;
        if (encounter.inquirySource === "map-led" &&
            api.authorizedSnapshot(snap.material, encounter.participantId).authorized.length) {
          switched = api.switchInquirySource(encounter, "map-led", snap.material);
        } else if (encounter.inquirySource === "map-led") {
          switched = api.switchInquirySource(encounter, "question-led", []);
          var radio = panel.querySelector('input[name="gsSource"][value="question-led"]');
          if (radio) radio.checked = true;
        }
        api.requireReview(encounter, "authorized-scope-changed");
        var pruned = switched && switched.dependentRemoved
          ? " Dependent dialogue removed from future prompts." : "";
        return "Authorized scope changed; request invalidated." + sent + pruned +
          " Review, then Resume to retry.";
      }
      api.requireReview(encounter, "provider-model-or-visibility-changed");
      return "Provider, model or panel visibility changed; request invalidated." + sent + " Review, then Resume to retry.";
    }
    async function askNext() {
      var encounter = enc; // capture, never the mutable panel global
      if (!encounter) return;
      var core = window.__sxAiByokCore || (window.SX && window.SX.sxAiByokCore);
      if (!core) { render(); $("gsStatus").textContent = "AI provider core unavailable."; return; }
      // Rebind check before beginning: scope may have moved since the
      // encounter's material was collected (e.g. Veil toggled between
      // answers). Refresh/close instead of prompting from stale scope.
      var preLive = liveBinding(encounter, core);
      if (encounter.status === "active" && !encounter.pendingRequest && !encounter.reviewRequired &&
          (preLive.participantId !== encounter.participantId ||
           preLive.authorizedDigest !== api.snapshotDigest(encounter.material))) {
        var preNotice = invalidateForLiveChange(encounter, preLive, "pre-send");
        render(); $("gsStatus").textContent = preNotice;
        return;
      }
      var begun = api.beginRequest(encounter, {
        participantId: preLive.participantId, authorizedDigest: preLive.authorizedDigest,
        provider: preLive.provider, model: preLive.model, visible: preLive.visible
      });
      if (!begun) { render(); return; }
      var seq = ++askSeq;
      // Per-request controller: an older request finishing must never
      // clear, abort or render over a newer request's controller/state.
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      abortController = controller;
      var notice = null;
      // Request deadline (house standard: the 120s fetch timers in
      // 10c/10e; the Steward room aborts at 60s). This panel used to
      // have NO deadline and no in-flight indication at all, so a
      // stalled stream left the request pending forever: no follow-up,
      // no error, and Resume could not retry because beginRequest
      // refuses while a request is pending. The timer aborts this
      // request only; the catch below then clears just this request
      // (failRequest) so Resume can rebind and retry. Tests may
      // shorten the deadline via window.__SX_SOCRATIC_REQUEST_TIMEOUT_MS.
      var timeoutMs = Number(typeof window !== "undefined" && window.__SX_SOCRATIC_REQUEST_TIMEOUT_MS) > 0
        ? Number(window.__SX_SOCRATIC_REQUEST_TIMEOUT_MS) : 120000;
      var timedOut = false;
      // The deadline is a race, not just an abort: aborting only
      // helps if the transport honours the signal, and a stalled
      // stream may never settle at all. On timeout the request is
      // failed locally (catch below) and any late reply is dropped
      // unread — acceptProviderReply would refuse it anyway, since
      // failRequest has cleared the pending request it answers.
      var fireTimeout = null;
      var timeoutPromise = new Promise(function (_, reject) {
        fireTimeout = function () {
          timedOut = true;
          if (controller) controller.abort();
          var te = new Error("Guided Socratic generation timed out.");
          te.name = "TimeoutError";
          reject(te);
        };
      });
      timeoutPromise.catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10f-guided-socratic.js:775", e); });
      var timer = /* raw timer: must survive bfcache/pagehide — watchdog: questioner timeout */ setTimeout(function () { if (fireTimeout) fireTimeout(); }, timeoutMs);
      $("gsStatus").textContent = "Waiting for the questioner…";
      try {
        var keyPromise = Promise.resolve(core.resolveApiKey(null, begun.request.provider));
        keyPromise.catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10f-guided-socratic.js:780", e); });
        var apiKey = await Promise.race([keyPromise, timeoutPromise]);
        // Egress gate: participant/Veil/source/provider/model/visibility
        // or Close/yield/retract during the pending key invalidates the
        // request; nothing is sent on a stale binding.
        var live = liveBinding(encounter, core);
        if (enc !== encounter) return;
        if (!api.isRequestCurrent(encounter, begun.request, live)) {
          if (encounter.pendingRequest && encounter.pendingRequest.id === begun.request.id)
            notice = invalidateForLiveChange(encounter, live, "pre-send");
          return;
        }
        if (!apiKey) {
          // Broker-only users: no per-origin key, but the broker may
          // hold one — streamTextGeneration routes through it with an
          // empty apiKey (results-only), like every other surface.
          if (typeof core.sxBrokerStatus === "function") {
            var brokerStatus = await Promise.race([Promise.resolve(core.sxBrokerStatus()), timeoutPromise]);
            if (enc !== encounter) return;
            var liveAfterBroker = liveBinding(encounter, core);
            if (!api.isRequestCurrent(encounter, begun.request, liveAfterBroker)) {
              if (encounter.pendingRequest && encounter.pendingRequest.id === begun.request.id)
                notice = invalidateForLiveChange(encounter, liveAfterBroker, "pre-send");
              return;
            }
            if (!(brokerStatus && brokerStatus.hasKey && brokerStatus.hasKey[begun.request.provider]) &&
                !(typeof core.brokerHasKey === "function" && core.brokerHasKey(begun.request.provider))) {
              api.failRequest(encounter, begun.request.id);
              notice = "No AI key available. Resume to retry.";
              return;
            }
          } else {
            api.failRequest(encounter, begun.request.id);
            notice = "No AI key available. Resume to retry.";
            return;
          }
        }
        var streamPromise = Promise.resolve(core.streamTextGeneration({
          provider: begun.request.provider, apiKey: apiKey, model: begun.request.model,
          systemPrompt: begun.prompt.systemPrompt, fullPrompt: begun.prompt.fullPrompt,
          temperature: 0.6, maxTokens: 800, logPrefix: "Guided Socratic",
          signal: controller && controller.signal
        }));
        streamPromise.catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10f-guided-socratic.js:823", e); });
        var result = await Promise.race([streamPromise, timeoutPromise]);
        live = liveBinding(encounter, core);
        if (enc !== encounter) return;
        if (!api.isRequestCurrent(encounter, begun.request, live)) {
          if (encounter.pendingRequest && encounter.pendingRequest.id === begun.request.id)
            notice = invalidateForLiveChange(encounter, live, "reply");
          return;
        }
        var accepted = api.acceptProviderReply(encounter, {
          requestId: begun.request.id, revision: begun.request.revision,
          digest: begun.request.digest, text: result && result.totalText
        }, live);
        if (!accepted.ok) notice = "Reply not accepted (" + accepted.reason + "). Resume to retry.";
      } catch (err) {
        // Clear only this request so retry is possible; a newer
        // request's pending state is untouched.
        api.failRequest(encounter, begun.request.id);
        if (timedOut)
          notice = "Generation timed out after " + Math.round(timeoutMs / 1000) + "s; nothing was recorded. Resume to retry.";
        else if (!(controller && controller.signal.aborted))
          notice = "Generation failed: " + (err && err.message ? err.message : err) + " Resume to retry.";
      } finally {
        if (timer) clearTimeout(timer);
        if (abortController === controller) abortController = null;
        if (enc === encounter && seq === askSeq) {
          render();
          if (notice) $("gsStatus").textContent = notice;
        }
      }
    }
    panel.querySelectorAll('input[name="gsSource"]').forEach(function (radio) {
      radio.addEventListener("change", function () {
        if (!enc || enc.status === "closed" || enc.status === "idle") return;
        if (activeProfileId() !== enc.participantId) {
          abortPending(); api.close(enc); render();
          $("gsStatus").textContent = "Active profile changed; encounter closed. Nothing was sent.";
          return;
        }
        var snapshot = collectSnapshot(radio.value);
        var r = api.switchInquirySource(enc, radio.value,
          radio.value === "map-led" ? snapshot.material : []);
        if (!r.ok) {
          panel.querySelector('input[name="gsSource"][value="' + enc.inquirySource + '"]').checked = true;
          render(); $("gsStatus").textContent = "Source switch refused (" + r.reason + "); nothing changed.";
        } else { abortPending(); api.acknowledgeReview(enc); render(); askNext(); }
      });
    });
    $("gsStart").addEventListener("click", function () {
      abortPending();
      if (enc && enc.status !== "closed") api.close(enc);
      var source = (panel.querySelector('input[name="gsSource"]:checked') || {}).value || "map-led";
      var name = $("gsQuestioner").value.trim();
      var snapshot = collectSnapshot(source);
      enc = api.createEncounter({
        inquirySource: source,
        participantId: snapshot.participantId,
        questioner: name ? { name: name } : null,
        material: snapshot.material
      });
      var radio = panel.querySelector('input[name="gsSource"][value="' + enc.inquirySource + '"]');
      if (radio) radio.checked = true;
      api.start(enc); render(); askNext();
    });
    function continueAfterReview() { if (enc) api.acknowledgeReview(enc); }
    $("gsAnswerBtn").addEventListener("click", function () {
      if (!enc) return;
      continueAfterReview();
      var r = api.answer(enc, $("gsAnswer").value);
      if (r.ok) { abortPending(); $("gsAnswer").value = ""; render(); askNext(); }
    });
    $("gsPass").addEventListener("click", function () { if (enc) { continueAfterReview(); if (api.pass(enc).ok) { abortPending(); render(); askNext(); } } });
    $("gsDecline").addEventListener("click", function () { if (enc) { continueAfterReview(); if (api.pass(enc, "decline").ok) { abortPending(); render(); askNext(); } } });
    $("gsRetract").addEventListener("click", function () {
      if (!enc) return;
      var last = enc.turns.filter(function (t) { return t.kind === "answer"; }).at(-1);
      if (last && api.retract(enc, last.id).ok) {
        abortPending(); render();
        $("gsStatus").textContent = "Answer retracted; dependent questions removed. Review the transcript, then Resume or Answer to continue. Already-sent provider data cannot be unreceived.";
      }
    });
    $("gsYield").addEventListener("click", function () { if (enc) { abortPending(); api.yieldEncounter(enc); render(); } });
    $("gsResume").addEventListener("click", function () {
      if (!enc || enc.status === "closed") return;
      if (enc.status === "yielded") api.resume(enc);
      continueAfterReview();
      render(); askNext(); // also the retry path after failure/invalidation
    });
    $("gsClose").addEventListener("click", function () { if (enc) { abortPending(); api.close(enc); render(); } });
  }

  // UI unmounted (owner instruction, 2026-12-07): Guided Socratic belongs
  // as a Scribe prompt output (for voice AI chat), not an in-app Q&A widget
  // inside Scribe's view. Engine API stays on window.__sxGuidedSocratic;
  // mountUi is exposed only for explicit callers.
  api.mountUi = initUi;
})();
