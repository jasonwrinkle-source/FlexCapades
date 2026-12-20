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
  function ownSource(value) {
    return /^(manual|own|expressed|participant)/.test(String(value));
  }
  function filterMaterial(items, participantId) {
    var authorized = [], excluded = [];
    (items || []).forEach(function (item) {
      if (!item) return;
      // Derived group/pair/sample/imported ratings are never the
      // participant's own material, whatever class the caller claims.
      // Unknown ownership (non-manual rating source, another owner, a
      // pseudo-profile record) is denied, not assumed to be the subject.
      var owner = item.ownerId || item.profileId || null;
      var derived = item.derived === true || item.groupDerived === true || item.imported === true ||
        item.isPseudoProfile === true || item.pairOp != null || item.sample === true ||
        item.archetype === true ||
        ["group", "pair", "sample", "reference", "archetype", "imported"].indexOf(item.kind) >= 0 ||
        (Array.isArray(item.sourceIds) && item.sourceIds.length >= 2) ||
        (Array.isArray(item.sourceProfiles) && item.sourceProfiles.length >= 2) ||
        (item.provenance && !ownSource(item.provenance)) ||
        (item.source && !ownSource(item.source)) ||
        (item.ratingSource && !ownSource(item.ratingSource)) ||
        (owner && participantId && owner !== participantId);
      var ok = !derived && item.authorized === true && ALLOWED_MATERIAL_CLASSES.indexOf(item.materialClass) >= 0 && !item.veilExcluded;
      if (ok) authorized.push({ topicId: item.topicId || null, label: String(item.label || item.topicId || ""), value: item.value == null ? null : item.value, materialClass: item.materialClass, snapshotKey: item.snapshotKey == null ? null : String(item.snapshotKey) });
      else if (item.label) excluded.push(String(item.label));
    });
    return { authorized: authorized, excludedLabels: excluded };
  }

  // Canonical digest of the authorized snapshot a request is bound to:
  // order-independent, over exactly the material that may be sent.
  function snapshotDigest(authorized) {
    var rows = (authorized || []).map(function (m) {
      return [m.topicId || "", m.label || "", m.value == null ? "" : m.value, m.materialClass || "", m.snapshotKey || ""].join("\u0001");
    }).sort();
    return digestOf(rows.join("\u0002"));
  }
  function authorizedSnapshot(items, participantId) {
    var filtered = filterMaterial(items, participantId);
    filtered.digest = snapshotDigest(filtered.authorized);
    return filtered;
  }

  // Snapshot-dependency identity for one authorized material row. The
  // whole row is the fingerprint: a label/value/class/key change is a
  // scope change for anything generated from the old row, because
  // generated text may encode any of it (paraphrases included).
  function materialKey(m) {
    return [m.topicId || "", m.label || "", m.value == null ? "" : m.value,
      m.materialClass || "", m.snapshotKey || ""].join("\u0001");
  }
  function materialKeys(material) {
    return (material || []).map(materialKey);
  }
  // Derived text (generated questions, syntheses) is stamped at
  // generation with every authorized material row in its snapshot and
  // every prior derived item in its prompt context: influence cannot
  // be narrowed after the fact, so dependency is snapshot-wide.
  // Unknown stamps (derived text predating dependency tracking) are
  // treated as dependent whenever scope is withdrawn — fresh context
  // over uncertain provenance.
  function derivedDependsOn(item, withdrawnKeys, invalidIds) {
    if (!item) return false;
    var materialDeps = item.dependsOnMaterialKeys;
    if (materialDeps === undefined && withdrawnKeys.length) return true;
    if ((materialDeps || []).some(function (k) { return withdrawnKeys.indexOf(k) >= 0; })) return true;
    return (item.dependsOnDerivedIds || []).some(function (id) { return invalidIds[id]; });
  }
  // Remove/invalidate every derived item dependent on withdrawn scope,
  // transitively: a question generated with a now-invalid question or
  // accepted synthesis in context falls with it, however it is worded.
  // Participant-expressed turns are preserved. Already-sent provider
  // data cannot be unreceived; this stops retransmission in future
  // prompts and receipts.
  function invalidateDerived(enc, withdrawnKeys) {
    if (!withdrawnKeys.length) return 0;
    var invalidIds = {}, removed = 0, changed = true;
    while (changed) {
      changed = false;
      enc.syntheses.forEach(function (s) {
        if (s.state !== "tentative" && s.state !== "accepted" && s.state !== "edited") return;
        if (derivedDependsOn(s, withdrawnKeys, invalidIds)) {
          s.state = "invalidated"; invalidIds[s.id] = true; removed += 1; changed = true;
        }
      });
      enc.turns = enc.turns.filter(function (t) {
        if (t.kind !== "question") return true;
        if (derivedDependsOn(t, withdrawnKeys, invalidIds)) {
          invalidIds[t.id] = true; removed += 1; changed = true; return false;
        }
        return true;
      });
    }
    return removed;
  }
  // Defence in depth for prompt/receipt construction: stamped derived
  // text travels only while its whole snapshot is still authorized.
  function derivedStillAuthorized(enc, item) {
    var deps = item.dependsOnMaterialKeys;
    if (deps === undefined) return true; // pruned at withdrawal time
    var current = materialKeys(enc.inquirySource === "map-led" ? enc.material : []);
    return deps.every(function (k) { return current.indexOf(k) >= 0; });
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
    var filtered = filterMaterial(opts.material, opts.participantId || null);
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
      material: source === "question-led" ? [] : filtered.authorized,
      materialDigest: snapshotDigest(source === "question-led" ? [] : filtered.authorized),
      excludedLabels: filtered.excludedLabels,
      reviewRequired: false,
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
    var candidate = material ? filterMaterial(material, enc.participantId)
      : { authorized: enc.material, excludedLabels: enc.excludedLabels };
    if (source === "map-led" && !candidate.authorized.length) return { ok: false, reason: "no-authorized-material" };
    // Question-led authorizes no map material, whatever was retained.
    var nextMaterial = source === "question-led" ? [] : candidate.authorized;
    var nextKeys = materialKeys(nextMaterial);
    var withdrawnKeys = materialKeys(enc.material).filter(function (k) {
      return nextKeys.indexOf(k) < 0;
    });
    enc.material = nextMaterial;
    enc.materialDigest = snapshotDigest(nextMaterial);
    enc.excludedLabels = candidate.excludedLabels;
    enc.inquirySource = source;
    // Scope withdrawal invalidates derived dialogue from the old
    // snapshot (questions, accepted syntheses, transitive dependents)
    // so Resume/manual switch can never retransmit withdrawn topics.
    var dependentRemoved = invalidateDerived(enc, withdrawnKeys);
    if (dependentRemoved) enc.reviewRequired = true;
    recordEvent(enc, "inquiry-source-switch",
      { inquirySource: source, dependentRemoved: dependentRemoved });
    enc.pendingRequest = null; // any in-flight reply is now stale (S6)
    return { ok: true, dependentRemoved: dependentRemoved };
  }

  function buildPrompt(enc) {
    var answers = enc.turns.filter(function (t) { return t.kind === "answer"; }).length;
    var synthesisDue = answers > 0 && answers % 3 === 0 &&
      !enc.syntheses.some(function (s) {
        return s.afterAnswers === answers && s.state !== "invalidated";
      });
    var system = [
      "You are facilitating Guided Socratic inquiry. Illumination is primary; challenge serves discovery, never a default adversarial posture.",
      "Ask one thoughtful question at a time about assumptions, values, origins, distinctions and tensions. Reinforced conviction and unresolved questions are valid outcomes.",
      // Conversation/pontificating mode (owner ruling 2026-12-17):
      // this inquiry records no ratings; rating capture is
      // Interview Me + Hot List, case-first.
      (typeof window !== "undefined" && window.SX && typeof window.SX.sxPontificatingInstructionText === "function")
        ? window.SX.sxPontificatingInstructionText()
        : "This conversation records no ratings; it is not a rating instrument.",
      "Never invent the participant's answers, and never narrate a concession, agreement or change of mind the participant did not make.",
      "Do not announce a presumed diagnosis or relationship. The map is a reason to ask, not a reason to presume the answer.",
      enc.questioner
        ? "You speak as " + enc.questioner.name + ", a fictional Ensemble questioner chosen by the participant. Your convictions inform curiosity, not the required destination; this is not a debate and reciprocity is not compulsory."
        : "You are a neutral facilitator; no Ensemble questioner was chosen.",
      synthesisDue
        ? "Before your next question, offer a tentative synthesis beginning with the exact prefix 'SYNTHESIS (tentative, inferred):' grounded only in the participant's expressed answers below, then invite correction. It is an inference, not their discovery."
        : "Ask the next question only; do not offer a synthesis this turn."
    ].join("\n");
    // Live rating-widget surfacing (2026-12-12, owner order):
    // a map-led inquiry is a conversation about the map and the
    // participant's profile, so it carries the canonical widget
    // instruction like every other conversation prompt. Only
    // authorized material topics may be surfaced — the closed
    // authorized list below bounds it. Canonical wording in
    // core (05b3); guarded so the engine stands alone in tests.
    if (enc.inquirySource === "map-led" && enc.material.some(function (m) { return m.topicId; })
        && typeof window !== "undefined" && window.SX
        && typeof window.SX.sxRatingWidgetInstructionText === "function") {
      system += "\n" + window.SX.sxRatingWidgetInstructionText()
        + "\nSurface widgets only for the authorized topics listed below, by their topic ids; never surface or name a topic outside that list.";
    }
    var lines = ["Inquiry source: " + enc.inquirySource + "."];
    if (enc.inquirySource === "map-led" && enc.material.length) {
      lines.push("Authorized material that may suggest a question (do not quote values back as a diagnosis):");
      enc.material.forEach(function (m) { lines.push("- " + m.label + (m.topicId ? " [" + m.topicId + "]" : "") + (m.value == null ? "" : " (" + m.value + ")")); });
    } else {
      lines.push("No map material is authorized for this encounter; inquire from the participant's own words only.");
    }
    enc.turns.forEach(function (t) {
      if (t.kind === "question") {
        if (derivedStillAuthorized(enc, t)) lines.push("Question: " + t.text);
      }
      else if (t.kind === "answer") lines.push("Participant: " + t.text);
      else if (t.kind === "pass" || t.kind === "decline") lines.push("Participant passed on that question; do not infer a position from the pass.");
    });
    enc.syntheses.forEach(function (s) {
      if ((s.state === "accepted" || s.state === "edited") && derivedStillAuthorized(enc, s))
        lines.push("Participant-accepted synthesis: " + s.text);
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
  // A request is bound to the participant, the canonical authorized
  // snapshot, the inquiry source and the provider/model selection live
  // when it began. `live`, when supplied, is the same binding recomputed
  // from current app state immediately before sending and again on
  // reply: a Veil/profile/source/provider/model/visibility change during
  // key resolution or provider wait makes the request stale, so stale
  // material is never sent and a stale reply is never accepted.
  function isRequestCurrent(enc, request, live) {
    if (!(enc && request && enc.status === "active" && !enc.reviewRequired && enc.pendingRequest &&
      enc.pendingRequest.id === request.id &&
      enc.pendingRequest.revision === request.revision &&
      enc.pendingRequest.digest === request.digest &&
      enc.revision === request.revision)) return false;
    if (request.participantId !== (enc.participantId || null)) return false;
    if (request.authorizedDigest !== snapshotDigest(enc.material)) return false;
    if (request.inquirySource !== enc.inquirySource) return false;
    if (live) {
      if ("participantId" in live && live.participantId !== request.participantId) return false;
      var liveDigest = "authorizedDigest" in live ? live.authorizedDigest : live.materialDigest;
      if (liveDigest !== undefined && liveDigest !== request.authorizedDigest) return false;
      if ("provider" in live && live.provider !== request.provider) return false;
      if ("model" in live && live.model !== request.model) return false;
      if ("inquirySource" in live && live.inquirySource !== request.inquirySource) return false;
      if ("visible" in live && live.visible !== request.visible) return false;
    }
    return true;
  }

  function beginRequest(enc, binding) {
    if (enc.status !== "active" || enc.pendingRequest || enc.reviewRequired) return null;
    binding = binding || {};
    if ("participantId" in binding && binding.participantId !== (enc.participantId || null)) return null;
    var authorizedDigest = snapshotDigest(enc.material);
    if ("authorizedDigest" in binding && binding.authorizedDigest !== authorizedDigest) return null;
    var prompt = buildPrompt(enc);
    enc.pendingRequest = {
      id: nextId("req"), revision: enc.revision,
      digest: digestOf(prompt.systemPrompt + "\n" + prompt.fullPrompt),
      synthesisDue: prompt.synthesisDue,
      participantId: enc.participantId || null,
      authorizedDigest: authorizedDigest,
      inquirySource: enc.inquirySource,
      provider: binding.provider == null ? null : binding.provider,
      model: binding.model == null ? null : binding.model,
      visible: binding.visible == null ? null : binding.visible
    };
    return { request: enc.pendingRequest, prompt: prompt };
  }

  // Provider failure / no key / local abort: clear only this request so
  // the participant can retry; never clear a newer request's pending.
  function failRequest(enc, requestId) {
    if (!enc || !enc.pendingRequest || enc.pendingRequest.id !== requestId) return { ok: false, reason: "not-pending" };
    enc.pendingRequest = null;
    return { ok: true };
  }
  function requireReview(enc, reason) {
    if (!enc || enc.status === "closed") return { ok: false, reason: "closed" };
    enc.pendingRequest = null;
    enc.reviewRequired = true;
    recordEvent(enc, "review-required", { reason: reason || null });
    return { ok: true };
  }
  function acknowledgeReview(enc) {
    if (!enc || !enc.reviewRequired) return { ok: false, reason: "not-required" };
    enc.reviewRequired = false;
    recordEvent(enc, "review-acknowledged", null);
    return { ok: true };
  }

  function acceptProviderReply(enc, reply, live) {
    var pending = enc.pendingRequest;
    if (!pending || !reply || reply.requestId !== pending.id) return { ok: false, reason: "stale-request" };
    if (reply.revision !== pending.revision || reply.revision !== enc.revision) return { ok: false, reason: "stale-revision" };
    if (reply.digest !== pending.digest) return { ok: false, reason: "stale-digest" };
    if (enc.status !== "active") return { ok: false, reason: "not-active" };
    if (!isRequestCurrent(enc, pending, live)) {
      enc.pendingRequest = null; // consumed: retry must rebind live scope
      return { ok: false, reason: "stale-live-binding" };
    }
    var text = String(reply.text || "").trim();
    if (!text) { enc.pendingRequest = null; return { ok: false, reason: "empty" }; }
    var leaks = checkNonDisclosure(text, enc.excludedLabels);
    if (leaks.length) { enc.pendingRequest = null; return { ok: false, reason: "non-disclosure", leaks: leaks }; }
    enc.pendingRequest = null;
    var dependsOn = enc.turns.filter(function (t) { return t.kind === "answer"; })
      .map(function (t) { return t.id; });
    // Snapshot dependencies: the authorized material and prior derived
    // dialogue in this request's prompt context. Withdrawal of any of
    // that scope later invalidates this reply's derived text.
    var materialDeps = enc.inquirySource === "map-led" ? materialKeys(enc.material) : [];
    var derivedDeps = enc.turns.filter(function (t) { return t.kind === "question"; })
      .map(function (t) { return t.id; })
      .concat(enc.syntheses
        .filter(function (s) { return s.state === "accepted" || s.state === "edited"; })
        .map(function (s) { return s.id; }));
    var synthesis = null;
    var m = text.match(/SYNTHESIS \(tentative, inferred\):\s*([\s\S]*?)(?:\n\s*\n|$)/);
    if (m) {
      synthesis = {
        id: nextId("synth"), text: m[1].trim(), state: "tentative",
        provenance: "inferred", dependsOnAnswerIds: dependsOn.slice(),
        dependsOnMaterialKeys: materialDeps.slice(),
        dependsOnDerivedIds: derivedDeps.slice(),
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
        dependsOnAnswerIds: dependsOn.slice(),
        dependsOnMaterialKeys: materialDeps.slice(),
        dependsOnDerivedIds: derivedDeps.concat(synthesis ? [synthesis.id] : [])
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
    // Derived material falls with its source, by dependency not by
    // wording: every question generated with the retracted answer in
    // context (paraphrases included) is removed, and every synthesis
    // built on it is invalidated (never prompt/receipt again).
    // Already-sent provider data cannot be unreceived; this stops
    // retransmission. Continuing requires the participant to review
    // the pruned transcript first (acknowledgeReview).
    var dependentRemoved = 0;
    enc.syntheses.forEach(function (s) {
      var depends = (s.dependsOnAnswerIds || []).indexOf(turnId) >= 0 ||
        (removedText && s.text.toLowerCase().indexOf(removedText) >= 0);
      if (depends && s.state !== "rejected") { s.state = "invalidated"; dependentRemoved += 1; }
    });
    enc.turns = enc.turns.filter(function (t) {
      if (t.kind !== "question") return true;
      var depends = (t.dependsOnAnswerIds || []).indexOf(turnId) >= 0 ||
        (removedText && t.text.toLowerCase().indexOf(removedText) >= 0);
      if (depends) dependentRemoved += 1;
      return !depends;
    });
    enc.pendingRequest = null;
    if (dependentRemoved) enc.reviewRequired = true;
    recordEvent(enc, "retract", { turnId: turnId, dependentRemoved: dependentRemoved });
    return { ok: true, dependentRemoved: dependentRemoved };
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
