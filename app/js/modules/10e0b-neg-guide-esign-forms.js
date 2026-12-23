  // --------------------------------------------------------------------------
  // E-signature forms (queue item 54): a typed-name signature per
  // participant, with a date. The signed text is the dry, precise
  // written guide — nothing signed is warmed up. The form records
  // agreement; it does not assert legal enforceability. A signature
  // applies to the exact text that was current when it was made: if
  // the agreement or plan text changes afterwards, the signatures
  // are cleared and the participants sign the updated version.
  // --------------------------------------------------------------------------
  // Two distinct signed documents (Jason, 2026-11-28), THREE attestations:
  // the written guide carries "I agree to this guide" (the binding
  // record); the conversation-time document carries BOTH "adequate time
  // was given to discuss the guide's aspects" AND "the timings of the
  // verbal conversation were gone over" (Jason, 2026-11-28 — the
  // scene guide's timed steps are a third thing e-signed, to confirm
  // they were reviewed). Both documents are signed only at the end of
  // the conversation (see the gating below), but they attest different things.
  // NOTE (Jason, 2026-11-28): in the conversation this comment first
  // recorded, the playback gate was not the point — the core
  // requirement was the e-sign covering the timings. The gate was then
  // implemented under his per-profile ruling (see the agreement/
  // signature gate at negGuideSceneUnlockState): for the Sex skin, the
  // scene does not play until EACH participant has e-signed one or the
  // other form. A signature attests agreement with the guide and that
  // adequate discussion time was given — never consent to any act.
  // Ongoing consent during play is not verifiable in code; it lives in
  // the safeword/stop mechanism and the room, not in this gate, and the
  // gate's existence must never be read as covering it.
  function negGuideSignatureStatement(isPlan) {
    if (isPlan) return "By signing, I confirm that adequate time was given to discuss the aspects of the dry, precise written document, and that the timings of the verbal conversation (the timed steps in this document) were gone over, following this scene guide.";
    return setterIsModeration()
      ? "By signing, I confirm I have read this dry, precise written discussion agreement and agree to its terms and ground rules."
      : "By signing, I confirm I have read this dry, precise written negotiation guide and agree to its terms, limits, and safewords.";
  }
  function negGuideTodayISO() {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mm + "-" + dd;
  }
  function negGuideNowStamp() {
    var d = new Date();
    return d.toLocaleDateString() + " " + d.toLocaleTimeString();
  }
  // Conversation-complete gating (Jason, 2026-11-28): the e-signature is
  // the closing step of the conversation, not an "I agree" available any
  // time. The signature unlocks when the scene guide has played
  // through in Session, or when the participants mark the
  // conversation complete by hand (for talks held without the timer).
  // The completion is keyed to the exact text it covers: if the plan or
  // guide text changes afterwards, the completion is void and the
  // conversation must be completed again for the updated text.
  // Detection note: Session's elapsed clock reads 0 when playback is
  // off, so completion is caught while playing (elapsed at/past the
  // last step's end) or, on stop, from the furthest elapsed observed
  // while playing (within 2s of the end — one poll cycle of slack).
  var negGuideConversationDoneKey = "";
  var negGuidePlanMaxElapsed = 0;
  function negGuidePlanKey() { return "plan:" + (negGuideOutputs.plan || ""); }
  function negGuideGuideKey() {
    var p = document.getElementById("negotiationPanel");
    return "guide:" + (p ? (p.dataset.negotiationGuide || "") : "");
  }
  function negGuidePlayGuideKey() {
    var gt = document.getElementById("setterPlayGuideText");
    return "playguide:" + (gt ? String(gt.value || "").trim() : "");
  }
  function negGuideHasAnySignature() {
    return Object.keys(negGuideSigState).length > 0 || Object.keys(negGuidePlanSigState).length > 0;
  }
  function negGuideCaptureSignedBaseline() {
    if (!negGuideIsSexSkin()) return;
    var gt = document.getElementById("setterPlayGuideText");
    var cur = gt ? String(gt.value || "").trim() : "";
    if (cur && !negGuideSignedPlayGuideBaseline && negGuideHasAnySignature()) {
      negGuideSignedPlayGuideBaseline = cur;
    }
  }
  function negGuideVoidSignaturesForScopeExpansion(reasonText) {
    Object.keys(negGuideSigState).forEach(function(n) { delete negGuideSigState[n]; });
    Object.keys(negGuidePlanSigState).forEach(function(n) { delete negGuidePlanSigState[n]; });
    negGuideSignedPlayGuideBaseline = "";
    negGuideAmendments = [];
    negGuideStewardNoticeText = reasonText || "Scope expanded (Class 3) — active Scene Guide signatures cleared and Session paused. Re-sign before resuming.";
    var paused = false;
    if (typeof window.SX.sxPauseGuideIfRunning === "function") {
      try { paused = Boolean(window.SX.sxPauseGuideIfRunning()); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10e-setter-ai-byok.js:1036", _); }
    }
    var stEl = document.getElementById("setterPlayGuideStatus");
    if (stEl) stEl.textContent = negGuideStewardNoticeText;
    refreshNegGuideSignatures();
    refreshNegGuidePlanSignatures();
    return { signaturesVoided: true, pausedSentinel: paused, amendmentLogged: false };
  }
  function negGuideHandleGuideRevision(info) {
    var cfg = info && typeof info === "object" ? info : {};
    // Moderation / stance skins stay unsigned (D013 / Option A ruling).
    if (!negGuideIsSexSkin()) {
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false };
    }
    var mc = Number(cfg.mutationClass) || 1;
    if (mc === 4) {
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false, blocked: true };
    }
    negGuideCaptureSignedBaseline();
    var signed = negGuideHasAnySignature();
    if (mc === 3) {
      if (signed) {
        return negGuideVoidSignaturesForScopeExpansion("Scope expanded (Class 3, Rev " + (cfg.revision || 1) + ") — Sexcapades Scene Guide signatures cleared and Session paused. Re-sign before resuming.");
      }
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false };
    }
    if (mc === 2) {
      var entry = {
        at: new Date().toISOString(),
        rev: cfg.revision || (negGuideAmendments.length + 1),
        mutationClass: 2,
        summary: String(cfg.summary || "Pacing / narrowing adjustment"),
        changelog: Array.isArray(cfg.changelog) ? cfg.changelog.slice() : [],
        timingSupersedes: true
      };
      negGuideAmendments.push(entry);
      negGuideStewardNoticeText = "In-session Amendment logged (Rev " + entry.rev + ", Class 2) alongside immutable signed baseline.";
      var stEl = document.getElementById("setterPlayGuideStatus");
      if (stEl) stEl.textContent = negGuideStewardNoticeText;
      return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: true, amendment: entry };
    }
    return { signaturesVoided: false, pausedSentinel: false, amendmentLogged: false };
  }
  window.SX.sxHandleGuideRevision = negGuideHandleGuideRevision;
  window.SX.sxActiveSkinIsSex = function() { return negGuideIsSexSkin(); };
  window.SX.sxGetSignedPlayGuideState = function() {
    return {
      playGuideKey: negGuidePlayGuideKey(),
      signedBaseline: negGuideSignedPlayGuideBaseline,
      amendments: negGuideAmendments.slice(),
      sigCount: Object.keys(negGuideSigState).length + Object.keys(negGuidePlanSigState).length,
      unlock: negGuideSceneUnlockState()
    };
  };
  function negGuideIsConversationComplete() {
    if (!negGuideConversationDoneKey) return false;
    return negGuideConversationDoneKey === negGuidePlanKey() || negGuideConversationDoneKey === negGuideGuideKey();
  }
  function negGuideMarkConversationComplete(kind) {
    negGuideConversationDoneKey = kind === "guide" ? negGuideGuideKey() : negGuidePlanKey();
    refreshNegGuidePlanSignatures();
    refreshNegGuideSignatures();
  }
  function negGuideCheckPlanPlayedThrough(st) {
    if (!st || typeof negGuideOutputs === "undefined" || !negGuideOutputs) return;
    // Way B adoption (item 65, 2026-11-29): the scene guide was pasted
    // into Session directly (no BYOK key) rather than generated in
    // the negotiation guide, so the guide never learned it — the
    // conversation-record form stayed hidden, the attestation PDF had no
    // content, and auto-detection could never match. Adopt the queued
    // Session text as the scene guide so the form surfaces, the
    // attestation can be built, and playback completion is detected.
    // Only when the guide has no plan yet AND a written guide exists (the
    // conversation is about that guide). Never adopt the Setter's
    // own scene guide — that is a scene, not a scene guide.
    if ((!negGuideOutputs.plan || !negGuideOutputs.plan.trim()) && st.queuedText && st.queuedText.trim()) {
      var adoptPanel = document.getElementById("negotiationPanel");
      var adoptHasGuide = adoptPanel && (adoptPanel.dataset.negotiationGuide || "").trim();
      var adoptQueued = st.queuedText.trim();
      var adoptPlayGuide = (typeof guideText !== "undefined" && guideText && (guideText.value || "").trim()) || "";
      if (adoptHasGuide && !(adoptPlayGuide && adoptQueued === adoptPlayGuide)) {
        negGuideOutputs.plan = adoptQueued;
        if (negGuideText && negGuideOutputKind === "plan") negGuideText.value = negGuideOutputs.plan;
        if (negGuideContainer) negGuideContainer.hidden = false;
        if (negGuideStatus) negGuideStatus.textContent = "Scene guide — shown above. Generate again to replace it.";
        refreshNegGuidePlanSignatures();
      }
    }
    if (!negGuideOutputs.plan || !negGuideOutputs.plan.trim()) return;
    if (negGuideIsConversationComplete()) return;
    var planText = negGuideOutputs.plan.trim();
    var queued = (st.queuedText || "").trim();
    if (queued !== planText) { negGuidePlanMaxElapsed = 0; return; }
    if (!st.steps || !st.steps.length) return;
    var lastEnd = st.steps[st.steps.length - 1].end;
    if (st.on) {
      if (st.elapsedSec > negGuidePlanMaxElapsed) negGuidePlanMaxElapsed = st.elapsedSec;
      if (st.elapsedSec >= lastEnd) {
        negGuideConversationDoneKey = negGuidePlanKey();
        negGuidePlanMaxElapsed = 0;
        refreshNegGuidePlanSignatures();
        refreshNegGuideSignatures();
      }
    } else if (negGuidePlanMaxElapsed > 0 && negGuidePlanMaxElapsed >= lastEnd - 2) {
      // Playback stopped after reaching (within 2s of) the end — the
      // conversation ran through to its closing step.
      negGuideConversationDoneKey = negGuidePlanKey();
      negGuidePlanMaxElapsed = 0;
      refreshNegGuidePlanSignatures();
      refreshNegGuideSignatures();
    }
  }
  // Agreement/signature gate — PER-PROFILE (Jason, 2026-11-28, RULING,
  // supersedes the earlier per-form OR gate): EACH participant must have
  // signed ONE OR THE OTHER form — the written guide (form 1) OR the
  // conversation record (form 2: conversation-time attestation + the
  // timings gone over). The scene unlocks when EVERY profile has signed
  // at least one form. This is NOT "either form signed by all" — it is
  // "each person signed something." The girl (or the shyest/most
  // reserved one) can do the verbal going-over privately and sign the
  // conversation record, while others separately sign the written guide.
  // The verbal going-over itself does not require other participants to
  // be present — the conversation record can be signed by one person
  // after a private/one-on-one verbal going-over. The gate applies to
  // playing the SCENE (scene guide) only, not to the scene guide
  // (the conversation itself — gating it would deadlock, since the
  // signatures happen at its end), and not to moderation plans (which
  // are discussions, not scenes). If there is no written guide (no
  // negotiation happened), there is nothing to sign and the gate does
  // not block.
  function negGuideSceneUnlockState() {
    var names = (typeof negGuideParticipantNames === "function") ? negGuideParticipantNames() : [];
    var guideState = (typeof negGuideSigState !== "undefined" && negGuideSigState) || {};
    var planState = (typeof negGuidePlanSigState !== "undefined" && negGuidePlanSigState) || {};
    if (!names.length) return { unlocked: true, names: [], perProfile: [], missing: [] };
    var perProfile = names.map(function(n) {
      var guideSigned = !!guideState[n];
      var planSigned = !!planState[n];
      return {
        name: n,
        guideSigned: guideSigned,
        planSigned: planSigned,
        signed: guideSigned || planSigned,
        form: guideSigned ? (planSigned ? "both" : "guide") : (planSigned ? "plan" : "none")
      };
    });
    var missing = perProfile.filter(function(p) { return !p.signed; });
    return { unlocked: missing.length === 0, names: names, perProfile: perProfile, missing: missing };
  }
  /* PDF generation for Session Zero removed 2026-12-19 (Jason):
     Copy + Download (.txt) only. jsPDF remains shared with map
     export. Signature capture below stays as the agreement
     record; it no longer renders PDFs. */
  function negGuideAgreedPlanText() {
    // The generated Scene guide (timed steps + prompts) as the agreed
    // plan. For moderation skins this is the moderation plan — the same
    // panel holds it. The stored dataset copy is the PROMPT, not the
    // agreed plan, so only the generated text counts.
    var t = "";
    try {
      var gt = (typeof guideText !== "undefined" && guideText) ? guideText.value : "";
      t = (gt || "").trim();
    } catch (_) { t = ""; }
    return t;
  }
  function negGuideCaptureSigInputs(container) {
    var prev = {};
    if (!container) return prev;
    var rows = container.querySelectorAll("[data-sig-row]");
    rows.forEach(function(row) {
      var name = row.getAttribute("data-sig-row") || "";
      var typed = row.querySelector("[data-sig-typed]");
      var date = row.querySelector("[data-sig-date]");
      if (name) prev[name] = { typed: typed ? typed.value : "", date: date ? date.value : "" };
    });
    return prev;
  }
  function renderNegGuideSignatureBlock(container, opts) {
    if (!container) return;
    var names = opts.names || [];
    var state = opts.state || {};
    var prev = negGuideCaptureSigInputs(container);
    container.innerHTML = "";
    var title = document.createElement("h4");
    title.textContent = opts.title;
    title.style.cssText = "margin: 0 0 6px 0; color: #e2e8f0; font-size: 14px; font-weight: 700;";
    container.appendChild(title);
    var stmt = document.createElement("p");
    stmt.textContent = opts.statement;
    stmt.style.cssText = "font-size: 12px; color: #cbd5e1; margin: 0 0 10px 0;";
    container.appendChild(stmt);
    // Signing is not consent (philosophy Ruling 10; Active Queue item
    // 69): stated on both forms at the point of signing. A signature
    // records agreement with the guide; consent to acts is separate,
    // and during play it stays live, specific, and revocable through
    // the safeword/stop mechanism — the gate never covers it.
    var notConsent = document.createElement("p");
    notConsent.textContent = "Signing records agreement with this guide. It is not consent to any act. Consent during play must remain live, specific, and revocable at any time, through the safewords and stop signals in the guide and in the room.";
    notConsent.style.cssText = "font-size: 11px; color: #94a3b8; margin: 0 0 10px 0;";
    container.appendChild(notConsent);
    if (!names.length) {
      var empty = document.createElement("p");
      empty.textContent = "Select two profiles in Setter to sign.";
      empty.style.cssText = "font-size: 12px; color: #94a3b8; margin: 0;";
      container.appendChild(empty);
      return;
    }
    if (opts.locked) {
      // The signature is the closing step: it opens only once the
      // conversation is complete (plan played through in Scene
      // Session, or marked complete by hand). Show the statement and
      // the way to complete — no sign inputs yet.
      var lockNote = document.createElement("p");
      lockNote.textContent = opts.lockedNote || "Sign at the end of the conversation — play the scene guide in Session, or mark the conversation complete below.";
      lockNote.style.cssText = "font-size: 12px; color: #fbbf24; margin: 0 0 10px 0;";
      container.appendChild(lockNote);
      var markBtn = document.createElement("button");
      markBtn.type = "button";
      markBtn.textContent = "Mark conversation complete";
      markBtn.className = "action-btn primary";
      markBtn.style.cssText = "padding: 6px 14px; font-size: 13px; margin-bottom: 10px;";
      markBtn.addEventListener("click", function() {
        if (typeof opts.onMarkComplete === "function") opts.onMarkComplete();
      });
      container.appendChild(markBtn);
      var lockLegal = document.createElement("p");
      lockLegal.textContent = "This form records agreement; it does not assert legal enforceability.";
      lockLegal.style.cssText = "font-size: 11px; color: #94a3b8; margin: 0;";
      container.appendChild(lockLegal);
      return;
    }
    var list = document.createElement("div");
    list.style.cssText = "display: flex; flex-direction: column; gap: 8px;";
    names.forEach(function(name) {
      var signed = state[name] || null;
      var row = document.createElement("div");
      row.setAttribute("data-sig-row", name);
      row.style.cssText = "display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 8px 10px; background: rgba(15, 23, 42, 0.6); border: 1px solid #334155; border-radius: 6px;";
      var who = document.createElement("span");
      who.textContent = name;
      who.style.cssText = "font-size: 13px; font-weight: 600; color: #f8fafc; min-width: 90px;";
      row.appendChild(who);
      if (signed) {
        var done = document.createElement("span");
        done.textContent = "Signed ✓ " + signed.typed + " · " + signed.date + " · " + signed.stamp;
        done.style.cssText = "font-size: 12px; color: #4ade80; flex: 1;";
        row.appendChild(done);
        var undo = document.createElement("button");
        undo.type = "button";
        undo.textContent = "Undo";
        undo.className = "action-btn";
        undo.style.cssText = "padding: 4px 10px; font-size: 12px;";
        undo.addEventListener("click", function() {
          delete state[name];
          renderNegGuideSignatureBlock(container, opts);
        });
        row.appendChild(undo);
      } else {
        var typedInput = document.createElement("input");
        typedInput.type = "text";
        typedInput.setAttribute("data-sig-typed", "");
        typedInput.placeholder = "Type full name to sign";
        typedInput.value = (prev[name] && prev[name].typed) || "";
        typedInput.autocomplete = "off";
        typedInput.name = "capades-signature-typed-name";
        typedInput.style.cssText = "flex: 1 1 160px; min-width: 140px; padding: 6px 10px; background: #0f172a; border: 1px solid #334155; border-radius: 6px; color: #f8fafc; font-size: 13px;";
        row.appendChild(typedInput);
        var dateInput = document.createElement("input");
        dateInput.type = "date";
        dateInput.setAttribute("data-sig-date", "");
        dateInput.value = (prev[name] && prev[name].date) || negGuideTodayISO();
        dateInput.style.cssText = "padding: 6px 8px; background: #0f172a; border: 1px solid #334155; border-radius: 6px; color: #f8fafc; font-size: 13px;";
        row.appendChild(dateInput);
        var signBtn = document.createElement("button");
        signBtn.type = "button";
        signBtn.textContent = "Sign";
        signBtn.className = "action-btn primary";
        signBtn.style.cssText = "padding: 6px 14px; font-size: 13px;";
        signBtn.addEventListener("click", function() {
          var typed = (typedInput.value || "").trim();
          if (!typed) {
            typedInput.focus();
            if (opts.statusEl) opts.statusEl.textContent = "Type your full name to sign.";
            return;
          }
          state[name] = { typed: typed, date: dateInput.value || negGuideTodayISO(), stamp: negGuideNowStamp() };
          renderNegGuideSignatureBlock(container, opts);
        });
        row.appendChild(signBtn);
      }
      list.appendChild(row);
    });
    container.appendChild(list);
    var allSigned = names.length > 0 && names.every(function(n) { return Boolean(state[n]); });
    var foot = document.createElement("div");
    foot.style.cssText = "display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 10px;";
    if (allSigned) {
      var banner = document.createElement("span");
      banner.textContent = "Signed — all participants.";
      banner.style.cssText = "font-size: 12px; font-weight: 700; color: #4ade80;";
      foot.appendChild(banner);
    }
    var dlBtn = document.createElement("button");
    dlBtn.type = "button";
    dlBtn.textContent = opts.downloadLabel;
    dlBtn.className = "action-btn primary";
    dlBtn.style.cssText = "padding: 6px 12px; font-size: 12px;";
    dlBtn.disabled = !allSigned;
    dlBtn.style.opacity = allSigned ? "1" : "0.5";
    dlBtn.addEventListener("click", function() {
      var text = (typeof opts.getDocText === "function" ? opts.getDocText() : "") || "";
      if (!text.trim()) return;
      var sigLines = names.map(function(n) {
        var s = state[n];
        return s ? (s.typed + " — signed " + s.date + " " + s.stamp) : (n + " — not signed");
      });
      var full = text.trim() + "\n\nSIGNATURES\n" + opts.statement + "\n" + sigLines.join("\n") + "\nThis form records agreement; it does not assert legal enforceability.\n";
      var blob = new Blob([full], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = opts.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      SexcapadesRuntime.TimerManager.setTimeout(function() { URL.revokeObjectURL(url); }, 0);
      if (opts.statusEl) opts.statusEl.textContent = "Signed document downloaded.";
    });
    foot.appendChild(dlBtn);
    var note = document.createElement("span");
    note.textContent = "This form records agreement; it does not assert legal enforceability.";
    note.style.cssText = "font-size: 11px; color: #94a3b8;";
    foot.appendChild(note);
    container.appendChild(foot);
  }
  function negGuideSignedFilename(suffix) {
    var ids = negGuideParticipantIds();
    return negGuideSkinPrefix() + "-" + (ids.length ? ids.join("-") : "scene") + "-" + suffix + ".txt";
  }
  function refreshNegGuideSignatures() {
    if (!negGuideSigSection) return;
    if (!setterDialogOpen()) return; /* freeze guard: 1s tick, open Setter only */
    // E-sign is sex-only (item 64): never render the written-guide
    // signature block on another skin.
    if (!negGuideIsSexSkin()) {
      negGuideSigSection.hidden = true;
      negGuideSigSection.innerHTML = "";
      return;
    }
    // A talk about the map has no real signers: the dialog carries
    // the map's archetype list as "participants", so rendering here
    // would ask every archetype to sign. Never render in a
    // zero-profile talk.
    if (typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive()) {
      negGuideSigSection.hidden = true;
      negGuideSigSection.innerHTML = "";
      return;
    }
    var names = negGuideParticipantNames();
    var panel = document.getElementById("negotiationPanel");
    var guideText = panel ? (panel.dataset.negotiationGuide || "") : "";
    var key = names.join(" + ");
    var docChanged = guideText !== negGuideLastGuideText;
    if (docChanged) {
      // The agreement text changed — earlier signatures no longer apply,
      // and a completion keyed to the old text is void.
      if (negGuideConversationDoneKey === "guide:" + negGuideLastGuideText) negGuideConversationDoneKey = "";
      Object.keys(negGuideSigState).forEach(function(n) { delete negGuideSigState[n]; });
      negGuideLastGuideText = guideText;
    }
    var complete = negGuideIsConversationComplete();
    var completeChanged = negGuideConversationDoneKey !== negGuideLastCompleteKey;
    if (key === negGuideLastSigNames && !docChanged && !completeChanged && negGuideSigSection.children.length) return;
    negGuideLastSigNames = key;
    negGuideLastCompleteKey = negGuideConversationDoneKey;
    Object.keys(negGuideSigState).forEach(function(n) {
      if (names.indexOf(n) < 0) delete negGuideSigState[n];
    });
    renderNegGuideSignatureBlock(negGuideSigSection, {
      title: setterIsModeration() ? "Sign the discussion agreement" : "Sign the negotiation guide",
      statement: negGuideSignatureStatement(false),
      locked: !complete,
      lockedNote: "Sign at the end of the conversation — play the scene guide in Session, or mark the conversation complete below.",
      onMarkComplete: function() { negGuideMarkConversationComplete("guide"); },
      names: names,
      getDocText: function() {
        var p = document.getElementById("negotiationPanel");
        return p ? (p.dataset.negotiationGuide || "") : "";
      },
      filename: negGuideSignedFilename(setterIsModeration() ? "signed-discussion-agreement" : "signed-negotiation-guide"),
      downloadLabel: setterIsModeration() ? "Download signed discussion agreement" : "Download signed negotiation guide",
      state: negGuideSigState,
      statusEl: document.getElementById("negotiationGuideStatus")
    });
    negGuideCaptureSignedBaseline();
  }
  function refreshNegGuidePlanSignatures() {
    if (!negGuidePlanSigSection) return;
    // E-sign is sex-only (item 64): never render the conversation-record
    // signature block on another skin.
    if (!negGuideIsSexSkin()) {
      negGuidePlanSigSection.hidden = true;
      negGuidePlanSigSection.innerHTML = "";
      return;
    }
    // A talk about the map has no real signers: the dialog carries
    // the map's archetype list as "participants", so rendering here
    // would ask every archetype to sign. Never render in a
    // zero-profile talk.
    if (typeof window.SX.sxZeroProfileActive === "function" && window.SX.sxZeroProfileActive()) {
      negGuidePlanSigSection.hidden = true;
      negGuidePlanSigSection.innerHTML = "";
      return;
    }
    var names = negGuideParticipantNames();
    var planText = negGuideOutputs.plan || "";
    if (!planText.trim() || !names.length) {
      negGuidePlanSigSection.hidden = true;
      return;
    }
    var planChanged = planText !== negGuideLastPlanText;
    if (planChanged) {
      // The plan text changed — earlier signatures no longer apply, and
      // a completion keyed to the old text is void.
      if (negGuideConversationDoneKey === "plan:" + negGuideLastPlanText) negGuideConversationDoneKey = "";
      Object.keys(negGuidePlanSigState).forEach(function(n) { delete negGuidePlanSigState[n]; });
      negGuidePlanMaxElapsed = 0;
      negGuideLastPlanText = planText;
    }
    var complete = negGuideIsConversationComplete();
    var completeChanged = negGuideConversationDoneKey !== negGuideLastCompleteKey;
    var key = names.join(" + ");
    if (key === negGuidePlanSigNames && !planChanged && !completeChanged && negGuidePlanSigSection.children.length && !negGuidePlanSigSection.hidden) return;
    negGuidePlanSigNames = key;
    negGuideLastCompleteKey = negGuideConversationDoneKey;
    Object.keys(negGuidePlanSigState).forEach(function(n) {
      if (names.indexOf(n) < 0) delete negGuidePlanSigState[n];
    });
    negGuidePlanSigSection.hidden = false;
    renderNegGuideSignatureBlock(negGuidePlanSigSection, {
      title: "Sign the scene guide",
      statement: negGuideSignatureStatement(true),
      locked: !complete,
      lockedNote: "Sign at the end of the conversation — play this scene guide in Session, or mark the conversation complete below.",
      onMarkComplete: function() { negGuideMarkConversationComplete("plan"); },
      names: names,
      getDocText: function() { return negGuideOutputs.plan || ""; },
      filename: negGuideSignedFilename("signed-story-guide"),
      downloadLabel: "Download signed scene guide",
      state: negGuidePlanSigState,
      statusEl: negGuideStatus
    });
    negGuideCaptureSignedBaseline();
  }

  // Close the Scene Guide e-sign hash gap on manual edits to #setterPlayGuideText:
  // if Sexcapades is signed and a manual edit adds a new/changed activity (Class 3),
  // void signatures immediately and require re-signing.
  var playGuideTextareaEl = document.getElementById("setterPlayGuideText");
  if (playGuideTextareaEl) {
    playGuideTextareaEl.addEventListener("change", function() {
      if (!negGuideIsSexSkin() || !negGuideHasAnySignature()) return;
      if (!negGuideSignedPlayGuideBaseline) { negGuideCaptureSignedBaseline(); return; }
      var nextVal = String(playGuideTextareaEl.value || "").trim();
      if (nextVal === negGuideSignedPlayGuideBaseline) return;
      var eng = window.SX.sxStewardEngine;
      if (eng && typeof eng.extractDelimitedGuideBlock === "function" && typeof eng.diffPlayGuides === "function") {
        var oldParsed = eng.extractDelimitedGuideBlock(negGuideSignedPlayGuideBaseline).parsed;
        var newParsed = eng.extractDelimitedGuideBlock(nextVal).parsed;
        var diff = eng.diffPlayGuides(oldParsed.steps, newParsed.steps, { oldText: negGuideSignedPlayGuideBaseline, newText: nextVal });
        if (diff.mutationClass === 3 || diff.mutationClass === 4) {
          negGuideVoidSignaturesForScopeExpansion("Manual Scene Guide edit expanded scope (Class 3) — signatures cleared. Re-sign before playing.");
        }
      }
    });
  }
    return {
      negGuidePlayBtn: negGuidePlayBtn,
      negGuideProviderSelect: negGuideProviderSelect,
      negGuideModelSelect: negGuideModelSelect,
      negGuideKeyCtx: negGuideKeyCtx,
      playGuideTextareaEl: playGuideTextareaEl,
      negGuideRefreshKeyUILight: negGuideRefreshKeyUILight,
      negGuideLoadSavedKey: negGuideLoadSavedKey,
      negGuideSyncGenerateLabel: negGuideSyncGenerateLabel,
      negGuideSetMode: negGuideSetMode,
      negGuideParticipantIds: negGuideParticipantIds,
      negGuideParticipantNames: negGuideParticipantNames,
      negGuideSceneUnlockState: negGuideSceneUnlockState,
      negGuideCheckPlanPlayedThrough: negGuideCheckPlanPlayedThrough,
      refreshNegGuideSignatures: refreshNegGuideSignatures
    };
  }
  window.__sxNegGuide = { create: createNegGuide };
})();
