  var scribePanelOriginal = null;
  function setScribe(scribe) {
    /* Per-skin Scribe contract (2026-11-16): the skin JSON's `scribe`
       section is the single source for Scribe's genre and copy.
       Sexcapades keeps its erotic-story contract (genre "story");
       every vanilla skin is a stance/belief map, so Scribe writes an
       informed discussion between the stances (genre "discussion"),
       with the Explicitness slider relabeled as depth/rigor. The spec
       is exposed on window.SX.SX_SCRIBE for the prompt composer, the
       panel setter, and the Generate handler. The loader also swaps
       the panel's static copy at boot (setScribePanel), so the dialog
       reads in the active skin's genre before it is ever opened; the
       open handler (05-compatibility) re-applies the same strings
       with the single/multi cast form. A skin with no `scribe`
       section leaves the Sexcapades copy in place — honest, not stale. */
    window.SX.SX_SCRIBE = (scribe && typeof scribe === "object") ? scribe : null;
    setScribePanel(window.SX.SX_SCRIBE);
  }

  var GUIDED_SOCRATIC_CHIPS = {
    scribe: {
      label: "Guided Socratic (voice AI)",
      text: "Run this as a live Guided Socratic voice conversation with the user (not a pre-written transcript): illumination before challenge; ask one concise, spoken-friendly question at a time and wait for the user's answer before continuing; no walls of text or bullet dumps; treat the map as a reason to ask rather than quoting scores back as a diagnosis; never invent the user's answers or narrate concessions; respect passes, retractions, or pauses without inferring a position; offer occasional tentative syntheses and invite correction."
    },
    setter: {
      label: "Guided Socratic (voice AI)",
      text: "Frame this for a live Guided Socratic voice conversation with the user (not a pre-written transcript): illumination before challenge; ask one concise, spoken-friendly question at a time and wait for the user's answer before continuing; no walls of text or bullet dumps; treat the map as a reason to ask rather than quoting scores back as a diagnosis; never invent answers or narrate concessions; respect passes, retractions, or pauses without inferring a position; offer occasional tentative syntheses and invite correction."
    }
  };

  var DEFAULT_DETAILS_CHIPS = {
    discussionScribe: [
      { label: "Exploratory campfire", text: "Write this as an exploratory campfire conversation: curious and unhurried, nobody has to win, and interesting threads are worth following." },
      { label: "Socratic inquiry", text: "Write this as Socratic inquiry: the voices proceed by questions, define their terms before arguing them, and test each claim against its strongest counterexample." },
      GUIDED_SOCRATIC_CHIPS.scribe,
      { label: "Structured indaba", text: "Write this as a structured indaba: steelman every voice in its own terms before any reply, and name disagreements precisely rather than smoothing them over." },
      { label: "Asymmetry of stakes", text: "Keep the asymmetry of stakes in view: some voices are arguing about their own standing or safety, not an abstract question, and that deserves weight." }
    ],
    moderationSetter: [
      { label: "Exploratory campfire", text: "Frame this as an exploratory campfire conversation: curious and unhurried, nobody has to win, and interesting threads are worth following." },
      { label: "Socratic inquiry", text: "Frame this as Socratic inquiry: proceed by questions, define the key terms before arguing them, and test each claim against its strongest counterexample." },
      GUIDED_SOCRATIC_CHIPS.setter,
      { label: "Structured indaba", text: "Frame this as a structured indaba: every position is steelmanned in its holders' own terms before any response, and disagreements are named precisely rather than smoothed over." },
      { label: "Asymmetry of stakes", text: "Keep the asymmetry of stakes in view: some participants are arguing about their own standing or safety, not an abstract question, and that deserves weight." }
    ],
    sexScribe: [
      { label: "Cabin trip", text: "Setting: a rainy weekend cabin trip \u2014 nowhere to go, nothing to rush." },
      { label: "Slow build", text: "A slow build: stretch the anticipation across the whole story." },
      { label: "Teasing & denial", text: "Focus on teasing and denial: build, edge, and make them wait." }
    ],
    sexSetter: [
      { label: "Slow build", text: "A slow build: take time warming up and let anticipation do the work; don't rush to the main event." },
      { label: "Teasing & denial", text: "Focus on teasing and denial: build arousal, edge it, and make them wait." },
      { label: "At home", text: "Setting: at home, unhurried, with nowhere to be afterwards." },
      { label: "Gentle finish", text: "End with quiet cuddling and aftercare, winding down slowly." }
    ],
    danceScribe: [
      { label: "Slow start", text: "A slow start at a milonga: ease into the night and don't peak early." },
      { label: "One perfect tanda", text: "Build toward one perfect tanda \u2014 the set the whole night is remembered by." },
      { label: "Home by midnight", text: "Home by midnight: a short, sweet night with no after-party drift." }
    ],
    danceSetter: [
      { label: "Beginner-friendly", text: "A beginner-friendly social: a welcoming floor and patient partners, nothing intimidating." },
      { label: "Mostly swing", text: "Mostly swing tonight: keep the music and the dances in that pocket." },
      { label: "No aerials", text: "No aerials or lifts: keep the dancing grounded." }
    ]
  };

  var _activeChipLists = { setter: [], scribe: [] };

  function normalizeDetailsChips(chips) {
    if (!Array.isArray(chips)) return [];
    var out = [];
    chips.forEach(function (c) {
      if (typeof c === "string") {
        var s = c.trim();
        if (s) out.push({ label: s, text: s });
      } else if (c && c.label && c.text) {
        out.push({ label: String(c.label), text: String(c.text) });
      }
    });
    return out;
  }

  function resolveDetailsChips(panelChips, surface, isDiscussionOrMod) {
    var explicit = normalizeDetailsChips(panelChips);
    var resolved;
    if (explicit.length) {
      resolved = explicit.slice();
      if (isDiscussionOrMod && !resolved.some(function (c) { return /guided socratic/i.test(c.label); })) {
        resolved.push(surface === "setter" ? GUIDED_SOCRATIC_CHIPS.setter : GUIDED_SOCRATIC_CHIPS.scribe);
      }
    } else if (isDiscussionOrMod) {
      resolved = (surface === "setter" ? DEFAULT_DETAILS_CHIPS.moderationSetter : DEFAULT_DETAILS_CHIPS.discussionScribe).slice();
    } else {
      var active = String(window.SX.SX_ACTIVE_SKIN || "").toLowerCase();
      if (active === "dancecapades") {
        resolved = (surface === "setter" ? DEFAULT_DETAILS_CHIPS.danceSetter : DEFAULT_DETAILS_CHIPS.danceScribe).slice();
      } else {
        resolved = (surface === "setter" ? DEFAULT_DETAILS_CHIPS.sexSetter : DEFAULT_DETAILS_CHIPS.sexScribe).slice();
      }
    }
    _activeChipLists[surface === "setter" ? "setter" : "scribe"] = resolved;
    return resolved;
  }

  window.SX.sxTranslateSetterDetailsToScribe = function (rawText) {
    var out = String(rawText || "").trim();
    if (!out) return "";
    var setterList = _activeChipLists.setter.length ? _activeChipLists.setter : DEFAULT_DETAILS_CHIPS.moderationSetter;
    var scribeList = _activeChipLists.scribe.length ? _activeChipLists.scribe : DEFAULT_DETAILS_CHIPS.discussionScribe;
    var byLabel = {};
    scribeList.forEach(function (c) { byLabel[c.label.toLowerCase()] = c.text; });
    setterList.forEach(function (c) {
      var target = byLabel[c.label.toLowerCase()];
      if (target && target !== c.text && out.indexOf(c.text) !== -1) {
        out = out.split(c.text).join(target);
      }
    });
    return out;
  };

  function renderDetailsChips(boxId, textareaId, chips) {
    /* One-tap framing chips above a details box (Gemini's proposal,
       owner-dispatched 2026-11-30). The active skin supplies the
       presets as panel.detailsChips label/text pairs (or plain
       strings), falling back to genre-appropriate defaults so a
       skin sync never leaves the details box chip-less. Tapping a
       chip toggles its text in the textarea (appends when absent,
       removes when present), keeping it fully editable and visibly
       highlighted when active. */
    var box = document.getElementById(boxId), area = document.getElementById(textareaId);
    if (!box || !area) return;
    box.innerHTML = "";
    var list = normalizeDetailsChips(chips);
    if (!list.length) { box.hidden = true; return; }
    var buttons = [];
    function syncActive() {
      var cur = area.value || "";
      buttons.forEach(function (item) {
        var on = cur.indexOf(item.text) !== -1;
        item.btn.classList.toggle("is-active", on);
        item.btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    list.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "framing-chip";
      b.textContent = c.label;
      b.title = c.text;
      b.setAttribute("data-ui-tooltip", c.text);
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var cur = area.value || "";
        if (cur.indexOf(c.text) !== -1) {
          area.value = cur.split(c.text).join(" ").replace(/[ \t]{2,}/g, " ").replace(/\n[ \t]+/g, "\n").trim();
        } else {
          area.value = cur.trim() ? (/\s$/.test(cur) ? cur : cur + " ") + c.text : c.text;
        }
        area.dispatchEvent(new Event("input", { bubbles: true }));
        /* Chips may live in a collapsed disclosure header
           (Discussion details): toggling must not expand it
           or focus the hidden text field. */
        if (area.offsetParent !== null) area.focus();
      });
      buttons.push({ btn: b, text: c.text });
      box.appendChild(b);
    });
    area._sxSyncChips = syncActive;
    if (!area._sxChipsInputBound) {
      area._sxChipsInputBound = true;
      area.addEventListener("input", function () {
        if (typeof area._sxSyncChips === "function") area._sxSyncChips();
      });
    }
    syncActive();
    box.hidden = false;
  }

  /* Discussion details single surface (Jason, 2026-12-20): Stager
     owns the block; Setter/Scribe show a one-line summary and tap
     through. Hidden setter/scribe textareas stay as prompt anchors,
     synced from the one Stager text (Scribe gets the translated
     wording), so every prompt path reads the same state. */
  function syncDiscussionDetails() {
    var src = document.getElementById("stagerDiscussionDetails");
    if (!src) return;
    var setter = document.getElementById("setterDetails");
    var scribe = document.getElementById("scribeDetails");
    if (setter && setter.value !== src.value) { setter.value = src.value; setter.dispatchEvent(new Event("input", { bubbles: true })); }
    var translated = window.SX.sxTranslateSetterDetailsToScribe ? window.SX.sxTranslateSetterDetailsToScribe(src.value) : src.value;
    if (scribe && scribe.value !== translated) { scribe.value = translated; scribe.dispatchEvent(new Event("input", { bubbles: true })); }
    var list = _activeChipLists.setter.length ? _activeChipLists.setter : DEFAULT_DETAILS_CHIPS.moderationSetter;
    var active = list.filter(function (c) { return src.value.indexOf(c.text) !== -1; }).map(function (c) { return c.label; });
    var label = "Discussion details: " + (active.length ? active.join(" \u00b7 ") : (src.value.trim() ? "custom" : "none")) + " \u2014 edit in Stager";
    ["setterDiscussionSummary", "scribeDiscussionSummary"].forEach(function (id) {
      var b = document.getElementById(id); if (b) b.textContent = label;
    });
  }
  window.SX.sxSyncDiscussionDetails = syncDiscussionDetails;
  function syncGuideBriefLabel() {
    var ta = document.getElementById("scribeGuideBrief");
    var sum = document.getElementById("scribeGuideBriefSummary");
    if (!ta || !sum) return;
    var has = String(ta.value || "").trim().length > 0;
    sum.textContent = has ? "Scene guide brief \u2014 riding in the prompt" : "Scene guide brief \u2014 none";
  }
  window.SX.sxSyncGuideBriefLabel = syncGuideBriefLabel;
  function syncOperationDocName(op) {
    var names = { minus: "Statement of differences", straight: "Agreements", cross: "Communion" };
    var name = names[op] || "Agreements";
    var legend = document.getElementById("setterNegotiationLegend");
    if (legend) legend.textContent = name + " length";
    var title = document.getElementById("negotiationGuideOutputTitle");
    if (title && !title.dataset.sxSkinTitle) title.textContent = name;
    var copy = document.getElementById("copyNegotiationGuide");
    if (copy) copy.textContent = "Copy " + name;
    var dl = document.getElementById("downloadNegotiationGuide");
    if (dl) dl.textContent = "Download " + name + " (.txt)";
  }
  window.SX.sxSyncOperationDocName = syncOperationDocName;
  if (typeof document !== "undefined" && !document._sxDiscussionBound) {
    document._sxDiscussionBound = true;
    document.addEventListener("input", function (ev) {
      if (ev.target && ev.target.id === "stagerDiscussionDetails") syncDiscussionDetails();
      if (ev.target && ev.target.id === "scribeGuideBrief") syncGuideBriefLabel();
      if (ev.target && ev.target.id === "scribeExplicitness") ev.target.dataset.sxDepthTouched = "1";
    });
    document.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t && t.matches && t.matches("[data-operation-pulldown]")) syncOperationDocName(t.value);
      if (t && /^setterPhase/.test(t.id || "")) {
        var twin = document.getElementById(t.id.replace("setterPhase", "scribePhase"));
        if (twin) { if (t.type === "checkbox") twin.checked = t.checked; else twin.value = t.value; twin.dispatchEvent(new Event("change", { bubbles: true })); }
        var preset = document.getElementById("setterPhasePreset");
        var label = preset && preset.options[preset.selectedIndex] ? preset.options[preset.selectedIndex].textContent : "Custom";
        document.querySelectorAll("[data-phases-summary]").forEach(function (b) { b.textContent = "Phases: " + label + " \u2014 edit in Stager"; });
      }
    });
    document.addEventListener("click", function (ev) {
      var pb = ev.target && ev.target.closest && ev.target.closest("[data-phases-summary]");
      if (pb && window.SX.sxDialog && window.SX.sxDialog.openById) {
        window.SX.sxDialog.openById("sceneScoutDialog");
        var pw = document.getElementById("stagerPhasesDetails");
        if (pw) { pw.open = true; pw.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
        return;
      }
      var b = ev.target && ev.target.closest && ev.target.closest("[data-discussion-summary]");
      if (b && window.SX.sxDialog && window.SX.sxDialog.openById) {
        window.SX.sxDialog.openById("sceneScoutDialog");
        var wrap = document.getElementById("stagerDiscussionDetailsWrap");
        if (wrap) { wrap.open = true; wrap.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      }
    });
  }

  function setScribePanel(spec, isMulti) {
    /* Boot-time swap of the Scribe panel's static copy. The Sexcapades
       originals are captured on first call and restored whenever the
       active spec is a story (or absent), so switching back from a
       vanilla skin puts the erotic copy back byte-for-byte. The
       mode/intro lines take their SINGLE- or MULTI-profile form from
       the isMulti flag; the boot call passes none (single), and the
       dialog's open handler (05-compatibility Qd) re-applies with the
       cast's real form. The explicitness output label is re-rendered
       from the slider's current value, so a mid-value slider reads
       "4 · Rigorous" on a vanilla skin, not the stale Sexcapades
       level name. Exposed as window.SX.SX_SET_SCRIBE_PANEL so the
       open handler can re-apply the same swap. */
    var el = function (id) { return document.getElementById(id); };
    var mode = el("scribeModeDescription"), intro = el("scribeChoiceIntro"),
        detailsLabel = el("scribeDetailsLabel"), details = el("scribeDetails"),
        detailsHelp = el("scribeDetailsHelp"), lengthHelp = el("scribePageCountHelp"),
        summary = el("scribeModeSummary"), phasesLegend = el("scribePhasesLegend"),
        warmup = el("scribePhaseWarmupLabel"), main = el("scribePhaseMainLabel"),
        cooldown = el("scribePhaseCooldownLabel"), phasesHelp = el("scribePhasesHelp"),
        expLegend = el("scribeExplicitnessLegend"), expLevels = el("scribeExplicitnessLevels"),
        expOut = el("scribeExplicitnessLabel"), expSlider = el("scribeExplicitness"),
        expHelp = el("scribeExplicitnessHelp"), briefIntro = el("sceneBriefIntro"),
        cooldownStyle = el("scribePhaseCooldownStyle"),
        viewSwitchTip = el("mapListViewButton"), scribeTabTip = el("scribeTab"),
        scribeNavTip = el("scribeViewNavItem");
    if (!mode && !intro && !details) return;
    if (!scribePanelOriginal) {
      scribePanelOriginal = {
        mode: mode ? mode.textContent : "",
        intro: intro ? intro.textContent : "",
        detailsLabel: detailsLabel ? detailsLabel.innerHTML : "",
        detailsPlaceholder: details ? details.placeholder : "",
        detailsHelp: detailsLabel ? (detailsLabel.getAttribute("title") || "") : "",
        lengthHelp: lengthHelp ? lengthHelp.textContent : "",
        summary: summary ? summary.textContent : "",
        phasesLegend: phasesLegend ? phasesLegend.textContent : "",
        warmup: warmup ? warmup.textContent : "",
        main: main ? main.textContent : "",
        cooldown: cooldown ? cooldown.textContent : "",
        phasesHelp: phasesLegend ? (phasesLegend.getAttribute("title") || "") : "",
        expLegend: expLegend ? expLegend.textContent : "",
        expLevels: expLevels ? expLevels.innerHTML : "",
        expOut: expOut ? expOut.textContent : "",
        expSliderLabel: expSlider ? expSlider.getAttribute("aria-label") : "",
        expHelp: expLegend ? (expLegend.getAttribute("title") || "") : "",
        briefIntro: briefIntro ? briefIntro.textContent : "",
        cooldownStyle: cooldownStyle ? cooldownStyle.innerHTML : "",
        viewSwitchTip: viewSwitchTip ? viewSwitchTip.getAttribute("data-ui-tooltip") : "",
        scribeTabTip: scribeTabTip ? scribeTabTip.getAttribute("data-ui-tooltip") : "",
        scribeNavTip: scribeNavTip ? scribeNavTip.getAttribute("data-ui-tooltip") : ""
      };
    }
    var o = scribePanelOriginal;
    var isDiscussion = !!(spec && spec.genre === "discussion");
    var p = (spec && spec.panel) || null,
        ph = (spec && spec.phases) || null,
        ex = (spec && spec.explicitness) || null;
    var text = function (node, value) { if (node) node.textContent = value; };
    // The mode/intro lines come from the spec's panel for BOTH genres
    // (the Sexcapades JSON carries the exact single/multi strings the
    // old setter used verbatim); the captured HTML originals are only
    // the fallback when a skin carries no `scribe` section at all.
    // (The HTML's static mode/intro text is a generic placeholder and
    // is NOT what the setter used to display — restoring it on
    // Sexcapades would regress the single/multi wording.)
    text(mode, p ? (isMulti && p.modeMulti ? p.modeMulti : p.modeSingle || o.mode) : o.mode);
    text(intro, p ? (isMulti && p.introMulti ? p.introMulti : p.introSingle || o.intro) : o.intro);
    if (detailsLabel) detailsLabel.innerHTML = isDiscussion ? "Discussion details <small>Optional</small>" : o.detailsLabel;
    if (details) details.placeholder = isDiscussion && p && p.detailsPlaceholder ? p.detailsPlaceholder : o.detailsPlaceholder;
    renderDetailsChips("scribeDetailsChips", "scribeDetails", resolveDetailsChips(p && p.detailsChips, "scribe", isDiscussion));
    if (detailsLabel) detailsLabel.title = detailsLabel.dataset.uiTooltip = isDiscussion && p && p.detailsHelp ? p.detailsHelp : o.detailsHelp;
    var presHelp = el("scribePresentationHelp");
    if (presHelp) presHelp.textContent = isDiscussion
      ? "Narrated writes continuous prose in one narrator voice. Dramatized uses speaker-labelled turns (NARRATOR + cast) for recorded positions, with narrator-led research."
      : "Narrated writes continuous story prose. Dramatized uses speaker-labelled turns (NARRATOR + cast) for multi-voice narration.";
    text(lengthHelp, isDiscussion && p && p.lengthHelp ? p.lengthHelp : o.lengthHelp);
    text(summary, isDiscussion && p && p.summary ? p.summary : o.summary);
    text(phasesLegend, isDiscussion && ph && ph.legend ? ph.legend : o.phasesLegend);
    text(warmup, isDiscussion && ph && ph.warmup ? ph.warmup : o.warmup);
    text(main, isDiscussion && ph && ph.main ? ph.main : o.main);
    text(cooldown, isDiscussion && ph && ph.cooldown ? ph.cooldown : o.cooldown);
    if (phasesLegend) phasesLegend.title = phasesLegend.dataset.uiTooltip = isDiscussion && ph && ph.help ? ph.help : o.phasesHelp;
    text(expLegend, isDiscussion && ex && ex.label ? ex.label : o.expLegend);
    if (expLegend) expLegend.title = expLegend.dataset.uiTooltip = isDiscussion && ex && ex.help ? ex.help : o.expHelp;
    text(briefIntro, isDiscussion && p && p.downloadIntro ? p.downloadIntro : o.briefIntro);
    // The three Scribe tooltips outside the dialog (view switch, Scribe
    // tab, view-nav item) carry the same Literotica copy; swap them
    // with the discussion wording on vanilla skins.
    var tip = function (node, value) { if (node) node.setAttribute("data-ui-tooltip", value); };
    tip(viewSwitchTip, isDiscussion ? "Switch views: Hypermap for the visual hypermap, Hot List for rating topic by topic, Setter for a moderated scene guide, Session for safe signals, check-in timers, and emergency contacts, or Scribe for an informed discussion between the recorded stances." : o.viewSwitchTip);
    tip(scribeTabTip, isDiscussion ? "Write an informed discussion between the recorded stances from one profile, or from a multi-select." : o.scribeTabTip);
    tip(scribeNavTip, isDiscussion ? "Generate an informed discussion between the recorded stances, based on selected profiles." : o.scribeNavTip);
    if (expLevels) {
      if (isDiscussion) {
        var depthLevels = ["Overview", "Engaged", "Thorough", "Rigorous", "Dissertation defense"];
        expLevels.innerHTML = depthLevels.map(function (lv, i) {
          return "<span>" + (i + 1) + " \u00b7 " + lv + "</span>";
        }).join("");
        if (expSlider && !expSlider.dataset.sxDepthTouched) expSlider.value = "3";
        if (expOut && expSlider) expOut.textContent = expSlider.value + " \u00b7 " + depthLevels[parseInt(expSlider.value, 10) - 1];
        if (expLegend) expLegend.textContent = "Depth";
      } else if (isDiscussion && ex && ex.levels) {
        expLevels.innerHTML = ex.levels.map(function (lv, i) {
          return "<span>" + (i + 1) + " · " + lv + "</span>";
        }).join("");
      } else expLevels.innerHTML = o.expLevels;
    }
    if (cooldownStyle) {
      if (isDiscussion && ph && ph.cooldownStyles) {
        cooldownStyle.innerHTML = ph.cooldownStyles.map(function (st, i) {
          return "<option" + (i === 0 ? " selected=\"\"" : "") + " value=\"" + st + "\">" + st + "</option>";
        }).join("");
      } else cooldownStyle.innerHTML = o.cooldownStyle;
    }
    if (expSlider) expSlider.setAttribute("aria-label", isDiscussion && ex && ex.label ? ex.label + " level" : o.expSliderLabel);
    if (expOut) {
      if (isDiscussion && ex && ex.levels && expSlider) {
        var v = Math.max(1, Math.min(5, parseInt(expSlider.value, 10) || 1));
        expOut.textContent = v + " · " + ex.levels[v - 1];
      } else expOut.textContent = o.expOut;
    }
  }
  // The open handler (05-compatibility Qd) re-applies this swap with
  // the cast's real single/multi form.
  window.SX.SX_SET_SCRIBE_PANEL = setScribePanel;

  var sceneSetterPanelOriginal = null;
  function setSceneSetter(sceneSetter) {
    /* Per-skin Setter contract (2026-11-16): the skin JSON's
       `sceneSetter` section is the single source for Setter's
       genre and copy. Sexcapades keeps its play-checklist contract
       (genre "play"); every vanilla skin is a stance/belief map, so
       Setter moderates a discussion between the stances (genre
       "moderation"), with the scene guide becoming a scene guide
       and the negotiation guide becoming a discussion agreement. The
       spec is exposed on window.SX.SX_SETTER for the prompt composer,
       the panel setter, and the Generate handler. The loader also
       swaps the panel's static copy at boot (setSceneSetterPanel), so
       the dialog reads in the active skin's genre before it is ever
       opened. A skin with no `sceneSetter` section leaves the
       Sexcapades copy in place — honest, not stale. The subtitle is
       NOT swapped here: the dialog's open handler (06d) sets it with
       the participants' names plus the spec's subtitleSuffix. The
       Play buttons and the Generate label are NOT swapped here either:
       patches.js rewrites them on a 500ms sync (syncSentinelPlayStatus
       / setterSyncGenerateLabel), so they branch on the spec there. */
    window.SX.SX_SETTER = (sceneSetter && typeof sceneSetter === "object") ? sceneSetter : null;
    setSceneSetterPanel(window.SX.SX_SETTER);
  }

  function setSceneSetterPanel(spec) {
    /* Boot-time swap of the Setter panel's static copy. The
       Sexcapades originals are captured on first call and restored
       whenever the active spec is a scene guide (or absent), so
       switching back from a vanilla skin puts the play-checklist copy
       back byte-for-byte. The view-switch tooltip is NOT swapped here:
       setScribePanel owns it (it names both Scribe and Setter)
       and already carries the moderated-discussion wording on vanilla
       skins. Exposed as window.SX.SX_SET_SETTER_PANEL so the dialog's
       open handler can re-apply the same swap. */
    var el = function (id) { return document.getElementById(id); };
    var detailsLabel = el("setterDetailsLabel"), details = el("setterDetails"),
        detailsHelp = el("setterDetailsHelp"),
        playGuideLegend = el("setterPlayGuideLegend"), playGuideHelp = el("setterLengthHelp"),
        negotiationLegend = el("setterNegotiationLegend"), negotiationHelp = el("setterNegotiationLengthHelp"),
        phasesLegend = el("setterPhasesLegend"),
        warmup = el("setterPhaseWarmupLabel"), main = el("setterPhaseMainLabel"),
        cooldown = el("setterPhaseCooldownLabel"), phasesHelp = el("setterPhasesHelp"),
        cooldownStyle = el("setterPhaseCooldownStyle"),
        outputsTitle = el("setterOutputsTitle"), outputsIntro = el("setterOutputsIntro"),
        negotiationTitle = el("negotiationGuideOutputTitle"), negotiationDesc = el("negotiationGuideOutputDesc"),
        playGuideTitle = el("playGuideOutputTitle"), playGuideDesc = el("playGuideOutputDesc"),
        copyNegotiation = el("copyNegotiationGuide"), downloadNegotiation = el("downloadNegotiationGuide"),
        copyPlayGuide = el("copyNegotiation"), downloadPlayGuide = el("downloadPlayGuide"),
        aiNote = el("setterAiNote"), playGuideText = el("setterPlayGuideText"),
        openNegotiation = el("openNegotiation"), viewNav = el("setterViewNavItem"),
        legendRow = el("legendSceneSetterRow");
    if (!details && !playGuideLegend && !negotiationTitle) return;
    if (!sceneSetterPanelOriginal) {
      sceneSetterPanelOriginal = {
        detailsLabel: detailsLabel ? detailsLabel.innerHTML : "",
        detailsPlaceholder: details ? details.placeholder : "",
        detailsHelp: detailsHelp ? detailsHelp.textContent : "",
        playGuideLegend: playGuideLegend ? playGuideLegend.textContent : "",
        playGuideHelp: playGuideHelp ? playGuideHelp.textContent : "",
        negotiationLegend: negotiationLegend ? negotiationLegend.textContent : "",
        negotiationHelp: negotiationHelp ? negotiationHelp.textContent : "",
        phasesLegend: phasesLegend ? phasesLegend.textContent : "",
        warmup: warmup ? warmup.textContent : "",
        main: main ? main.textContent : "",
        cooldown: cooldown ? cooldown.textContent : "",
        phasesHelp: phasesHelp ? phasesHelp.textContent : "",
        cooldownStyle: cooldownStyle ? cooldownStyle.innerHTML : "",
        outputsTitle: outputsTitle ? outputsTitle.textContent : "",
        outputsIntro: outputsIntro ? outputsIntro.textContent : "",
        negotiationTitle: negotiationTitle ? negotiationTitle.textContent : "",
        negotiationDesc: negotiationDesc ? negotiationDesc.innerHTML : "",
        playGuideTitle: playGuideTitle ? playGuideTitle.textContent : "",
        playGuideDesc: playGuideDesc ? playGuideDesc.innerHTML : "",
        copyNegotiation: copyNegotiation ? copyNegotiation.textContent : "",
        downloadNegotiation: downloadNegotiation ? downloadNegotiation.textContent : "",
        copyPlayGuide: copyPlayGuide ? copyPlayGuide.textContent : "",
        downloadPlayGuide: downloadPlayGuide ? downloadPlayGuide.textContent : "",
        aiNote: aiNote ? aiNote.innerHTML : "",
        playGuideTextPlaceholder: playGuideText ? playGuideText.placeholder : "",
        openNegotiationTip: openNegotiation ? openNegotiation.getAttribute("data-ui-tooltip") : "",
        viewNavTip: viewNav ? viewNav.getAttribute("data-ui-tooltip") : "",
        legendRow: legendRow ? legendRow.innerHTML : ""
      };
    }
    var o = sceneSetterPanelOriginal;
    var isModeration = !!(spec && spec.genre === "moderation");
    var p = (spec && spec.panel) || null,
        ph = (spec && spec.phases) || null;
    var text = function (node, value) { if (node) node.textContent = value; };
    var html = function (node, value) { if (node) node.innerHTML = value; };
    if (detailsLabel) detailsLabel.innerHTML = isModeration && p && p.detailsLabel ? p.detailsLabel : o.detailsLabel;
    if (details) details.placeholder = isModeration && p && p.detailsPlaceholder ? p.detailsPlaceholder : o.detailsPlaceholder;
    renderDetailsChips("setterDetailsChips", "setterDetails", resolveDetailsChips(p && p.detailsChips, "setter", isModeration));
    renderDetailsChips("stagerDiscussionChips", "stagerDiscussionDetails", _activeChipLists.setter);
    syncDiscussionDetails();
    text(detailsHelp, isModeration && p && p.detailsHelp ? p.detailsHelp : o.detailsHelp);
    text(playGuideLegend, isModeration && p && p.playGuideLegend ? p.playGuideLegend : o.playGuideLegend);
    text(playGuideHelp, isModeration && p && p.playGuideHelp ? p.playGuideHelp : o.playGuideHelp);
    text(negotiationLegend, isModeration && p && p.negotiationLegend ? p.negotiationLegend : o.negotiationLegend);
    text(negotiationHelp, isModeration && p && p.negotiationHelp ? p.negotiationHelp : o.negotiationHelp);
    text(phasesLegend, isModeration && ph && ph.legend ? ph.legend : o.phasesLegend);
    text(warmup, isModeration && ph && ph.warmup ? ph.warmup : o.warmup);
    text(main, isModeration && ph && ph.main ? ph.main : o.main);
    text(cooldown, isModeration && ph && ph.cooldown ? ph.cooldown : o.cooldown);
    text(phasesHelp, isModeration && ph && ph.help ? ph.help : o.phasesHelp);
    text(outputsTitle, isModeration && p && p.outputsTitle ? p.outputsTitle : o.outputsTitle);
    text(outputsIntro, isModeration && p && p.outputsIntro ? p.outputsIntro : o.outputsIntro);
    text(negotiationTitle, isModeration && p && p.negotiationTitle ? p.negotiationTitle : o.negotiationTitle);
    html(negotiationDesc, isModeration && p && p.negotiationDesc ? p.negotiationDesc : o.negotiationDesc);
    text(playGuideTitle, isModeration && p && p.playGuideTitle ? p.playGuideTitle : o.playGuideTitle);
    html(playGuideDesc, isModeration && p && p.playGuideDesc ? p.playGuideDesc : o.playGuideDesc);
    text(copyNegotiation, isModeration && p && p.copyNegotiationGuide ? p.copyNegotiationGuide : o.copyNegotiation);
    text(downloadNegotiation, isModeration && p && p.downloadNegotiationGuide ? p.downloadNegotiationGuide : o.downloadNegotiation);
    text(copyPlayGuide, isModeration && p && p.copyPlayGuide ? p.copyPlayGuide : o.copyPlayGuide);
    text(downloadPlayGuide, isModeration && p && p.downloadPlayGuide ? p.downloadPlayGuide : o.downloadPlayGuide);
    html(aiNote, isModeration && p && p.aiNote ? p.aiNote : o.aiNote);
    if (playGuideText) playGuideText.placeholder = isModeration && p && p.playGuideTextPlaceholder ? p.playGuideTextPlaceholder : o.playGuideTextPlaceholder;
    var tip = function (node, value) { if (node) node.setAttribute("data-ui-tooltip", value); };
    tip(openNegotiation, isModeration && p && p.openNegotiationTip ? p.openNegotiationTip : o.openNegotiationTip);
    tip(viewNav, isModeration && p && p.viewNavTip ? p.viewNavTip : o.viewNavTip);
    html(legendRow, isModeration && p && p.legendRow ? p.legendRow : o.legendRow);
    if (cooldownStyle) {
      if (isModeration && ph && ph.cooldownStyles) {
        cooldownStyle.innerHTML = ph.cooldownStyles.map(function (st, i) {
          return "<option" + (i === 0 ? " selected=\"\"" : "") + " value=\"" + st + "\">" + st + "</option>";
        }).join("");
      } else cooldownStyle.innerHTML = o.cooldownStyle;
    }
    // The Generate button's label is JS-managed by patches.js
    // (setterSyncGenerateLabel), so the copy swap above does not
    // reach it — re-sync it here on every skin switch. patches.js
    // loads before this file and exposes the sync on window; the
    // guard covers a boot where it has not run yet.
    if (typeof window.SX.sxSetterSyncGenerateLabel === "function") window.SX.sxSetterSyncGenerateLabel();
    // Documents defaults closed on every skin (Jason, 2026-12-20).
  }
  window.SX.SX_SET_SETTER_PANEL = setSceneSetterPanel;

