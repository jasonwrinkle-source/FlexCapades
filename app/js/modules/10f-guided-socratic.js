// Guided Socratic — stage 1 of the shared responsive Socratic build
// (owner-approved 2026-12-05; isolated branch, no merge/deployment implied).
//
// Reconciles the creative specification with Clawdia's Socratic review:
//  S1 authorized-material classes + non-disclosure check on generated text
//  S2 role (guided) and inquiry source are recorded state; switching the
//     inquiry source is a revision event, never a silent setting change
//  S4 optional manually chosen Ensemble questioner, fictional label carried
//     on every questioner contribution; participant owns yield/resume
//  S5 tentative synthesis is labelled inferred until the participant
//     accepts or edits it; rejected synthesis never enters the receipt;
//     no narrated concessions (prompt rule + receipt only carries expressed
//     turns and participant-accepted synthesis)
//  S6 pass/decline, retraction, yield/resume, close from any state, and
//     stale provider replies rejected by request/revision/digest binding
// Stages 2 (Playing Socrates) and 3 (recommended questioners, portable
// Discovery Receipts, continuation) are designed-for via the recorded
// role/inquiry-source fields, not built here.
(function () {
  "use strict";

  var ALLOWED_MATERIAL_CLASSES = ["own-rating", "own-shared-note", "explicit-topic"];
  var seq = 0;
  function nextId(prefix) { seq += 1; return prefix + "-" + Date.now().toString(36) + "-" + seq; }
  function digestOf(text) {
    var h = 5381, s = String(text || "");
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  // S1: only explicitly authorized material of an allowed class may inform
  // inquiry. Private notes, Veil-excluded topics, other participants'
  // material, D028 actual-layer material and Uncharted material are dropped
  // here, before any prompt is built, and remembered only as excluded
  // labels for the non-disclosure check.
  function filterMaterial(items) {
    var authorized = [], excluded = [];
    (items || []).forEach(function (item) {
      if (!item) return;
      // Derived group/imported ratings are never the participant's own
      // material, whatever class the caller claims for them.
      var derived = item.derived === true || item.groupDerived === true || item.imported === true ||
        (item.provenance && !/^(own|expressed|participant)/.test(String(item.provenance)));
      var ok = !derived && item.authorized === true && ALLOWED_MATERIAL_CLASSES.indexOf(item.materialClass) >= 0 && !item.veilExcluded;
      if (ok) authorized.push({ topicId: item.topicId || null, label: String(item.label || item.topicId || ""), value: item.value == null ? null : item.value, materialClass: item.materialClass });
      else if (item.label) excluded.push(String(item.label));
    });
    return { authorized: authorized, excludedLabels: excluded };
  }

  // S1 non-disclosure test: generated questions/syntheses must not name
  // excluded material. Returns the leaked labels (empty = pass).
  function checkNonDisclosure(text, excludedLabels) {
    var hay = String(text || "").toLowerCase();
    return (excludedLabels || []).filter(function (label) {
      return label && hay.indexOf(String(label).toLowerCase()) >= 0;
    });
  }

  function createEncounter(opts) {
    opts = opts || {};
    var filtered = filterMaterial(opts.material);
    // Map-led is the default only inside an authorized scope (S1); with no
    // authorized material, question-led is the only available form.
    var source = opts.inquirySource === "question-led" ? "question-led" : "map-led";
    if (source === "map-led" && !filtered.authorized.length) source = "question-led";
    return {
      id: nextId("socratic"),
      experience: "socratic",
      role: "guided", // S2 recorded state; stage 2 adds "playing"
      inquirySource: source,
      delivery: "responsive",
      participantId: opts.participantId || null,
      questioner: opts.questioner && opts.questioner.name
        ? { name: String(opts.questioner.name), fictional: true, chosenBy: "participant" }
        : null,
      material: filtered.authorized,
      excludedLabels: filtered.excludedLabels,
      status: "idle", // idle | active | yielded | closed
      revision: 0,
      turns: [], // {id, kind: question|answer|pass|decline, text, provenance}
      syntheses: [], // {id, text, state: tentative|accepted|edited|rejected, provenance:"inferred"}
      events: [], // revision events (source switch, yield, resume, retract...)
      pendingRequest: null
    };
  }

  function recordEvent(enc, type, detail) {
    enc.revision += 1;
    enc.events.push({ type: type, revision: enc.revision, detail: detail || null });
    return enc.revision;
  }

  function start(enc) {
    if (enc.status !== "idle") return { ok: false, reason: "not-idle" };
    enc.status = "active";
    recordEvent(enc, "start", { inquirySource: enc.inquirySource });
    return { ok: true };
  }

  // S2: switching inquiry source changes what material may inform
  // generation, so it is a revision event; switching to map-led requires
  // authorized material to exist.
  function switchInquirySource(enc, source, material) {
    if (enc.status === "closed") return { ok: false, reason: "closed" };
    if (source !== "map-led" && source !== "question-led") return { ok: false, reason: "bad-source" };
    // Atomic: validate the proposed state before committing anything, so
    // a failed switch leaves material, revision and any pending request
    // exactly as they were (its reply stays bound to the real context).
    var candidate = material ? filterMaterial(material)
      : { authorized: enc.material, excludedLabels: enc.excludedLabels };
    if (source === "map-led" && !candidate.authorized.length) return { ok: false, reason: "no-authorized-material" };
    enc.material = candidate.authorized;
    enc.excludedLabels = candidate.excludedLabels;
    enc.inquirySource = source;
    recordEvent(enc, "inquiry-source-switch", { inquirySource: source });
    enc.pendingRequest = null; // any in-flight reply is now stale (S6)
    return { ok: true };
  }

  function buildPrompt(enc) {
    var answers = enc.turns.filter(function (t) { return t.kind === "answer"; }).length;
    var synthesisDue = answers > 0 && answers % 3 === 0 &&
      !enc.syntheses.some(function (s) { return s.afterAnswers === answers; });
    var system = [
      "You are facilitating Guided Socratic inquiry. Illumination is primary; challenge serves discovery, never a default adversarial posture.",
      "Ask one thoughtful question at a time about assumptions, values, origins, distinctions and tensions. Reinforced conviction and unresolved questions are valid outcomes.",
      "Never invent the participant's answers, and never narrate a concession, agreement or change of mind the participant did not make.",
      "Do not announce a presumed diagnosis or relationship. The map is a reason to ask, not a reason to presume the answer.",
      enc.questioner
        ? "You speak as " + enc.questioner.name + ", a fictional Ensemble questioner chosen by the participant. Your convictions inform curiosity, not the required destination; this is not a debate and reciprocity is not compulsory."
        : "You are a neutral facilitator; no Ensemble questioner was chosen.",
      synthesisDue
        ? "Before your next question, offer a tentative synthesis beginning with the exact prefix 'SYNTHESIS (tentative, inferred):' grounded only in the participant's expressed answers below, then invite correction. It is an inference, not their discovery."
        : "Ask the next question only; do not offer a synthesis this turn."
    ].join("\n");
    var lines = ["Inquiry source: " + enc.inquirySource + "."];
    if (enc.inquirySource === "map-led" && enc.material.length) {
      lines.push("Authorized material that may suggest a question (do not quote values back as a diagnosis):");
      enc.material.forEach(function (m) { lines.push("- " + m.label + (m.value == null ? "" : " (" + m.value + ")")); });
    } else {
      lines.push("No map material is authorized for this encounter; inquire from the participant's own words only.");
    }
    enc.turns.forEach(function (t) {
      if (t.kind === "question") lines.push("Question: " + t.text);
      else if (t.kind === "answer") lines.push("Participant: " + t.text);
      else if (t.kind === "pass" || t.kind === "decline") lines.push("Participant passed on that question; do not infer a position from the pass.");
    });
    enc.syntheses.forEach(function (s) {
      if (s.state === "accepted" || s.state === "edited") lines.push("Participant-accepted synthesis: " + s.text);
    });
    return { systemPrompt: system, fullPrompt: lines.join("\n"), synthesisDue: synthesisDue };
  }

  // S6 stale-reply binding: a provider reply is accepted only for the exact
  // pending request, at the current revision, with a matching prompt digest,
  // while the encounter is active.
  // A request is current only while its encounter is active at the same
  // revision with that exact request still pending. The UI rechecks this
  // after key resolution and before sending, so Close/yield/retract
  // during a pending key can never produce a provider call.
  function isRequestCurrent(enc, request) {
    return !!(enc && request && enc.status === "active" && enc.pendingRequest &&
      enc.pendingRequest.id === request.id &&
      enc.pendingRequest.revision === request.revision &&
      enc.pendingRequest.digest === request.digest &&
      enc.revision === request.revision);
  }

  function beginRequest(enc) {
    if (enc.status !== "active" || enc.pendingRequest) return null;
    var prompt = buildPrompt(enc);
    enc.pendingRequest = {
      id: nextId("req"), revision: enc.revision,
      digest: digestOf(prompt.systemPrompt + "\n" + prompt.fullPrompt),
      synthesisDue: prompt.synthesisDue
    };
    return { request: enc.pendingRequest, prompt: prompt };
  }

  function acceptProviderReply(enc, reply) {
    var pending = enc.pendingRequest;
    if (!pending || !reply || reply.requestId !== pending.id) return { ok: false, reason: "stale-request" };
    if (reply.revision !== pending.revision || reply.revision !== enc.revision) return { ok: false, reason: "stale-revision" };
    if (reply.digest !== pending.digest) return { ok: false, reason: "stale-digest" };
    if (enc.status !== "active") return { ok: false, reason: "not-active" };
    var text = String(reply.text || "").trim();
    if (!text) return { ok: false, reason: "empty" };
    var leaks = checkNonDisclosure(text, enc.excludedLabels);
    if (leaks.length) return { ok: false, reason: "non-disclosure", leaks: leaks };
    enc.pendingRequest = null;
    var dependsOn = enc.turns.filter(function (t) { return t.kind === "answer"; })
      .map(function (t) { return t.id; });
    var synthesis = null;
    var m = text.match(/SYNTHESIS \(tentative, inferred\):\s*([\s\S]*?)(?:\n\s*\n|$)/);
    if (m) {
      synthesis = {
        id: nextId("synth"), text: m[1].trim(), state: "tentative",
        provenance: "inferred", dependsOnAnswerIds: dependsOn.slice(),
        afterAnswers: dependsOn.length
      };
      enc.syntheses.push(synthesis);
      text = text.replace(m[0], "").trim();
    }
    var turn = null;
    if (text) {
      turn = {
        id: nextId("turn"), kind: "question", text: text,
        provenance: enc.questioner ? "fictional-questioner:" + enc.questioner.name : "facilitator",
        dependsOnAnswerIds: dependsOn.slice()
      };
      enc.turns.push(turn);
    }
    return { ok: true, turn: turn, synthesis: synthesis };
  }

  function answer(enc, text) {
    if (enc.status !== "active") return { ok: false, reason: "not-active" };
    var clean = String(text || "").trim();
    if (!clean) return { ok: false, reason: "empty" };
    var turn = { id: nextId("turn"), kind: "answer", text: clean, provenance: "expressed" };
    enc.turns.push(turn);
    enc.pendingRequest = null;
    recordEvent(enc, "answer", { turnId: turn.id });
    return { ok: true, turn: turn };
  }

  // Pass/decline records only that it happened — never a position (S1/S6).
  function pass(enc, kind) {
    if (enc.status !== "active") return { ok: false, reason: "not-active" };
    var turn = { id: nextId("turn"), kind: kind === "decline" ? "decline" : "pass", text: "", provenance: "expressed" };
    enc.turns.push(turn);
    enc.pendingRequest = null;
    recordEvent(enc, turn.kind, { turnId: turn.id });
    return { ok: true, turn: turn };
  }

  function retract(enc, turnId) {
    var idx = enc.turns.findIndex(function (t) { return t.id === turnId && t.kind === "answer"; });
    if (idx < 0) return { ok: false, reason: "not-found" };
    var removedText = String(enc.turns[idx].text || "").toLowerCase();
    enc.turns.splice(idx, 1);
    // Derived material falls with its source: any synthesis built on the
    // retracted answer is invalidated (never prompt/receipt again), and
    // follow-up questions quoting it are dropped. Already-sent provider
    // data cannot be unreceived; this stops retransmission.
    enc.syntheses.forEach(function (s) {
      var depends = (s.dependsOnAnswerIds || []).indexOf(turnId) >= 0 ||
        (removedText && s.text.toLowerCase().indexOf(removedText) >= 0);
      if (depends && s.state !== "rejected") s.state = "invalidated";
    });
    enc.turns = enc.turns.filter(function (t) {
      if (t.kind !== "question") return true;
      var depends = (t.dependsOnAnswerIds || []).indexOf(turnId) >= 0;
      return !(depends && removedText && t.text.toLowerCase().indexOf(removedText) >= 0);
    });
    enc.pendingRequest = null;
    recordEvent(enc, "retract", { turnId: turnId });
    return { ok: true };
  }

  // Yield/resume is intentional and participant-owned (S4/S6). A reply that
  // arrives while yielded is stale and rejected by acceptProviderReply.
  function yieldEncounter(enc) {
    if (enc.status !== "active") return { ok: false, reason: "not-active" };
    enc.status = "yielded";
    enc.pendingRequest = null;
    recordEvent(enc, "yield", null);
    return { ok: true };
  }
  function resume(enc) {
    if (enc.status !== "yielded") return { ok: false, reason: "not-yielded" };
    enc.status = "active";
    enc.pendingRequest = null;
    recordEvent(enc, "resume", null);
    return { ok: true };
  }
  function close(enc) {
    if (enc.status === "closed") return { ok: false, reason: "closed" };
    enc.status = "closed";
    enc.pendingRequest = null;
    recordEvent(enc, "close", null);
    return { ok: true };
  }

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
      syntheses: enc.syntheses.filter(function (s) { return s.state === "accepted" || s.state === "edited"; })
        .map(function (s) { return { text: s.text, provenance: s.provenance, state: s.state }; }),
      events: enc.events.map(function (e) { return e.type; })
    };
  }

  var api = {
    ALLOWED_MATERIAL_CLASSES: ALLOWED_MATERIAL_CLASSES,
    filterMaterial: filterMaterial, checkNonDisclosure: checkNonDisclosure,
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
  function collectMaterial() {
    var state = window.SexcapadesEngine && window.SexcapadesEngine.State;
    if (!state || typeof state.getActiveProfileId !== "function") return [];
    var id = state.getActiveProfileId();
    if (!id) return [];
    // A pair/group profile's ratings are derived from its sources; it is
    // not a human subject and its ratings are never own material.
    var comparisons = typeof state.getComparisons === "function" ? state.getComparisons(id) : null;
    if (comparisons && comparisons.kind === "group") return [];
    var ratings = state.getRatings(id) || {};
    var veilEnabled = typeof state.getVeilEnabled === "function" ? !!state.getVeilEnabled(id) : false;
    return Object.keys(ratings).map(function (topicId) {
      var meta = typeof window.__sxMeta === "function" ? window.__sxMeta(topicId) : null;
      if (!meta || !meta.label) return null; // eligible, readable labels only
      var passes = typeof window.__sxTopicPassesVeil === "function"
        ? !!window.__sxTopicPassesVeil(topicId, id)
        : !veilEnabled; // fail closed when canonical Veil is unavailable
      return {
        topicId: topicId, label: String(meta.label), value: null,
        materialClass: "own-rating", authorized: true, provenance: "own",
        veilExcluded: veilEnabled && !passes
      };
    }).filter(Boolean);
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
    function abortPending() {
      if (abortController) { abortController.abort(); abortController = null; }
    }
    async function askNext() {
      var encounter = enc; // capture, never the mutable panel global
      if (!encounter) return;
      var begun = api.beginRequest(encounter);
      if (!begun) { render(); return; }
      var core = window.__sxAiByokCore;
      var notice = null;
      if (!core) { encounter.pendingRequest = null; notice = "AI provider core unavailable."; render(); $("gsStatus").textContent = notice; return; }
      var provider = core.getActiveProvider(document.getElementById("scribeAiProvider"));
      var modelEl = document.getElementById("scribeGeminiModel");
      abortController = typeof AbortController !== "undefined" ? new AbortController() : null;
      try {
        var apiKey = await core.resolveApiKey(null, provider);
        // Egress gate: Close/yield/retract/switch during the pending key
        // invalidates the request; nothing is sent for a stale encounter.
        if (enc !== encounter || !api.isRequestCurrent(encounter, begun.request)) return;
        if (!apiKey) { encounter.pendingRequest = null; notice = "No AI key available."; return; }
        var result = await core.streamTextGeneration({
          provider: provider, apiKey: apiKey, model: modelEl && modelEl.value,
          systemPrompt: begun.prompt.systemPrompt, fullPrompt: begun.prompt.fullPrompt,
          temperature: 0.6, maxTokens: 800, logPrefix: "Guided Socratic",
          signal: abortController && abortController.signal
        });
        if (enc !== encounter || !api.isRequestCurrent(encounter, begun.request)) return;
        var accepted = api.acceptProviderReply(encounter, {
          requestId: begun.request.id, revision: begun.request.revision,
          digest: begun.request.digest, text: result && result.totalText
        });
        if (!accepted.ok) notice = "Reply not accepted (" + accepted.reason + ").";
      } catch (err) {
        if (!(abortController && abortController.signal.aborted))
          notice = "Generation failed: " + (err && err.message ? err.message : err);
      } finally {
        abortController = null;
        render();
        if (notice) $("gsStatus").textContent = notice;
      }
    }
    panel.querySelectorAll('input[name="gsSource"]').forEach(function (radio) {
      radio.addEventListener("change", function () {
        if (!enc || enc.status === "closed" || enc.status === "idle") return;
        var r = api.switchInquirySource(enc, radio.value,
          radio.value === "map-led" ? collectMaterial() : undefined);
        if (!r.ok) {
          panel.querySelector('input[name="gsSource"][value="' + enc.inquirySource + '"]').checked = true;
          render(); $("gsStatus").textContent = "Source switch refused (" + r.reason + "); nothing changed.";
        } else { abortPending(); render(); askNext(); }
      });
    });
    $("gsStart").addEventListener("click", function () {
      abortPending();
      var source = (panel.querySelector('input[name="gsSource"]:checked') || {}).value || "map-led";
      var name = $("gsQuestioner").value.trim();
      enc = api.createEncounter({
        inquirySource: source,
        questioner: name ? { name: name } : null,
        material: source === "map-led" ? collectMaterial() : []
      });
      api.start(enc); render(); askNext();
    });
    $("gsAnswerBtn").addEventListener("click", function () {
      if (!enc) return;
      var r = api.answer(enc, $("gsAnswer").value);
      if (r.ok) { abortPending(); $("gsAnswer").value = ""; render(); askNext(); }
    });
    $("gsPass").addEventListener("click", function () { if (enc && api.pass(enc).ok) { abortPending(); render(); askNext(); } });
    $("gsDecline").addEventListener("click", function () { if (enc && api.pass(enc, "decline").ok) { abortPending(); render(); askNext(); } });
    $("gsRetract").addEventListener("click", function () {
      if (!enc) return;
      var last = enc.turns.filter(function (t) { return t.kind === "answer"; }).at(-1);
      if (last && api.retract(enc, last.id).ok) { abortPending(); render(); }
    });
    $("gsYield").addEventListener("click", function () { if (enc) { abortPending(); api.yieldEncounter(enc); render(); } });
    $("gsResume").addEventListener("click", function () { if (enc && api.resume(enc).ok) { render(); askNext(); } });
    $("gsClose").addEventListener("click", function () { if (enc) { abortPending(); api.close(enc); render(); } });
  }

  if (typeof window.__sxInit === "function") window.__sxInit(initUi);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initUi);
  else initUi();
})();
