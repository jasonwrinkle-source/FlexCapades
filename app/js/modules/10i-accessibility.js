// --------------------------------------------------------------------------
// Accessibility: live captions, plain language, text-only parity,
// reduced motion, keyboard / screen-reader audit fixes.
// Slice A, group additions 2026-12-21. Disjoint module: new file only,
// wiring (bundle parts list, caption sources, panel mount) is the
// coordinator's convergence step -- see
// docs/accessibility/GROUP-ACCESSIBILITY-2026-12-21.md.
//
// Privacy gates (hard rules, enforced here and in tests):
// - Captions carry verbatim text and an optional speaker label only.
//   No emotion, sentiment, tone, or intent inference is accepted,
//   stored, or rendered -- such fields are stripped on entry.
// - A Veiled / unnamed speaker is captioned as "A participant";
//   captions never unmask who spoke.
// - Accessibility preferences are device-local (localStorage only).
//   They are never written to a profile, room payload, QR card, or
//   any shared/synced surface.
// - Nothing here makes a network call.
// --------------------------------------------------------------------------
(function (global) {
  "use strict";

  var PREFS_KEY = "sx_a11y_prefs_v1";
  var CAPTION_LIMIT = 50;
  var CAPTION_KINDS = { speech: 1, narration: 1, system: 1, sound: 1 };
  // Fields that would smuggle inference into a caption. Stripped, always.
  var FORBIDDEN_FIELDS = [
    "emotion", "sentiment", "tone", "mood", "intent", "affect",
    "stress", "sincerity", "engagement", "confidence_score"
  ];
  var UNNAMED = { "": 1, "veiled": 1, "a participant": 1, "anonymous": 1 };

  var DEFAULT_PREFS = {
    captions: false,       // live caption overlay on/off
    plainLanguage: false,  // jargon -> plain words
    textOnly: false,       // text equivalents instead of visual widgets
    motion: "auto"         // "auto" | "reduce" | "full"
  };

  // ---- plain-language glossary -------------------------------------------
  // App jargon in the words a first-time participant would use. Plain
  // mode swaps the term; explain() gives the one-line meaning.
  var GLOSSARY = {
    "indaba": { plain: "group discussion",
      means: "A meeting where everyone explores where they stand " +
        "and what they share. It is not a debate." },
    "hypermap": { plain: "topic map",
      means: "The visual map of topics and where people stand on them." },
    "pole": { plain: "position",
      means: "One end of a topic: a view someone can hold." },
    "poles": { plain: "positions",
      means: "The views at each end of a topic." },
    "flank": { plain: "side",
      means: "One direction of a rating: what you want, or what " +
        "you are open to." },
    "advocacy": { plain: "what you want",
      means: "How much you want or lean toward something yourself." },
    "receptivity": { plain: "what you are open to",
      means: "How open you are to something, even if you do not " +
        "want it yourself." },
    "appetite": { plain: "how much you want it",
      means: "Strength of wanting, separate from which way you lean." },
    "leaning": { plain: "which way you lean",
      means: "Direction toward one position or the other." },
    "veiled": { plain: "kept private",
      means: "Hidden from the group. A veiled rating is never shared." },
    "ghost rating": { plain: "suggested rating",
      means: "A suggestion shown dashed. Nothing counts until the " +
        "person confirms it on their own phone." },
    "stance set": { plain: "summary of positions",
      means: "A short list of where the group stands, used to guide " +
        "the conversation." },
    "scribe": { plain: "story guide",
      means: "The part that turns the map into a readable guide " +
        "with voices." },
    "setter": { plain: "session planner",
      means: "The part that plans what the session will explore." },
    "sentinel": { plain: "room screen",
      means: "The shared screen that shows the room what is happening." },
    "skin": { plain: "topic set",
      means: "A themed collection of topics, like work, play, or family." },
    "archetype": { plain: "typical viewpoint",
      means: "A pattern of positions, like a character who tends to " +
        "see things a certain way." }
  };

  function explain(term) {
    var hit = GLOSSARY[String(term || "").toLowerCase().trim()];
    return hit ? hit.means : null;
  }

  // Swap known jargon for plain words, longest terms first so
  // "ghost rating" wins over any single-word match inside it.
  var PLAIN_TERMS = Object.keys(GLOSSARY).sort(function (a, b) {
    return b.length - a.length;
  });
  function plainText(text) {
    var out = String(text == null ? "" : text);
    PLAIN_TERMS.forEach(function (term) {
      var re = new RegExp("\\b" + term.replace(/ /g, "\\s+") + "\\b", "gi");
      out = out.replace(re, function (match) {
        var plain = GLOSSARY[term].plain;
        // Keep a leading capital when the original had one.
        if (/^[A-Z]/.test(match)) {
          return plain.charAt(0).toUpperCase() + plain.slice(1);
        }
        return plain;
      });
    });
    return out;
  }

  // ---- preferences (device-local only) ------------------------------------
  function normalizePrefs(raw) {
    var p = {};
    var src = raw && typeof raw === "object" ? raw : {};
    p.captions = src.captions === true;
    p.plainLanguage = src.plainLanguage === true;
    p.textOnly = src.textOnly === true;
    p.motion = ["auto", "reduce", "full"].indexOf(src.motion) >= 0
      ? src.motion : "auto";
    return p;
  }

  function loadPrefs(storage) {
    try {
      var store = storage ||
        (typeof localStorage !== "undefined" ? localStorage : null);
      if (!store) return normalizePrefs(null);
      return normalizePrefs(JSON.parse(store.getItem(PREFS_KEY) || "null"));
    } catch (e) {
      return normalizePrefs(null);
    }
  }

  function savePrefs(prefs, storage) {
    var clean = normalizePrefs(prefs);
    try {
      var store = storage ||
        (typeof localStorage !== "undefined" ? localStorage : null);
      if (store) store.setItem(PREFS_KEY, JSON.stringify(clean));
    } catch (e) { /* device-local only; failure just means no persist */ }
    return clean;
  }

  // Reduced motion: explicit pref wins, "auto" follows the OS setting.
  function reducedMotion(prefs, mediaMatches) {
    var p = normalizePrefs(prefs);
    if (p.motion === "reduce") return true;
    if (p.motion === "full") return false;
    if (typeof mediaMatches === "boolean") return mediaMatches;
    if (typeof global.matchMedia === "function") {
      return global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  }

  // ---- captions ------------------------------------------------------------
  // Verbatim text only. Interim lines (final:false) with the same id are
  // replaced by their final version, like live speech-to-text.
  function normalizeCaption(input) {
    if (!input || typeof input !== "object") return null;
    var text = String(input.text == null ? "" : input.text).trim();
    if (!text) return null;
    var kind = CAPTION_KINDS[input.kind] ? input.kind : "speech";
    var speaker = String(input.speaker == null ? "" : input.speaker).trim();
    if (UNNAMED[speaker.toLowerCase()]) speaker = "A participant";
    if (kind !== "speech") speaker = "";
    // Build a fresh object: forbidden inference fields never survive.
    return {
      id: input.id != null ? String(input.id) : null,
      kind: kind,
      speaker: speaker,
      text: text,
      final: input.final !== false,
      at: typeof input.at === "number" ? input.at : Date.now()
    };
  }

  function captionLine(cap) {
    if (!cap) return "";
    if (cap.kind === "sound") return "[" + cap.text + "]";
    if (cap.speaker) return cap.speaker + ": " + cap.text;
    return cap.text;
  }

  function createCaptionBus(options) {
    var opts = options || {};
    var limit = typeof opts.limit === "number" ? opts.limit : CAPTION_LIMIT;
    var lines = [];
    var listeners = [];
    function emit() {
      var snapshot = lines.slice();
      listeners.forEach(function (fn) { fn(snapshot); });
    }
    return {
      push: function (input) {
        var cap = normalizeCaption(input);
        if (!cap) return null;
        if (cap.id) {
          for (var i = lines.length - 1; i >= 0; i--) {
            if (lines[i].id === cap.id && !lines[i].final) {
              lines[i] = cap;
              emit();
              return cap;
            }
          }
        }
        lines.push(cap);
        while (lines.length > limit) lines.shift();
        emit();
        return cap;
      },
      lines: function () { return lines.slice(); },
      text: function () { return lines.map(captionLine).join("\n"); },
      clear: function () { lines = []; emit(); },
      onChange: function (fn) {
        listeners.push(fn);
        return function () {
          listeners = listeners.filter(function (f) { return f !== fn; });
        };
      }
    };
  }

  // ---- text-only parity -----------------------------------------------------
  // A rating widget as words. Unset is "no position set" -- never
  // neutral, never zero (same rule as the visual widget).
  function strengthWord(value) {
    var v = Math.abs(value);
    if (v < 15) return "slightly";
    if (v < 40) return "somewhat";
    if (v < 70) return "clearly";
    return "strongly";
  }

  function describeFlank(label, flank, poleNames) {
    if (!flank || typeof flank !== "object") {
      return label + ": no position set.";
    }
    var parts = [];
    if (typeof flank.leaning === "number") {
      var names = poleNames || {};
      var toward = flank.leaning >= 0 ? names.positive : names.negative;
      if (Math.abs(flank.leaning) < 5) {
        parts.push("leans neither way");
      } else if (toward) {
        parts.push("leans " + strengthWord(flank.leaning) +
          " toward " + toward);
      } else {
        parts.push("leans " + strengthWord(flank.leaning) +
          (flank.leaning >= 0 ? " one way" : " the other way"));
      }
    }
    if (typeof flank.appetite === "number") {
      parts.push("appetite " + strengthWord(flank.appetite) +
        " (" + Math.round(flank.appetite) + " of 100)");
    }
    if (!parts.length) return label + ": no position set.";
    return label + ": " + parts.join(", ") + ".";
  }

  // state: {topic, poles:{positive,negative}, advocacy, receptivity}
  // give/receive vocabulary is described in its own words, never
  // silently renamed to advocacy/receptivity.
  function describeWidget(state) {
    if (!state || typeof state !== "object") return "";
    var lines = [];
    lines.push("Topic: " + (state.topic || "untitled") + ".");
    if (state.give !== undefined || state.receive !== undefined) {
      lines.push(describeFlank("Giving", state.give, state.poles));
      lines.push(describeFlank("Receiving", state.receive, state.poles));
    } else {
      lines.push(describeFlank("What you want", state.advocacy, state.poles));
      lines.push(describeFlank("What you are open to",
        state.receptivity, state.poles));
    }
    return lines.join(" ");
  }

  function describeTopics(topics) {
    if (!Array.isArray(topics) || !topics.length) {
      return "No topics selected.";
    }
    return topics.map(function (t, i) {
      return (i + 1) + ". " + describeWidget(t);
    }).join("\n");
  }

  // ---- keyboard / screen-reader audit --------------------------------------
  // Pure scan over a DOM-like root (real DOM or test stub). Findings
  // only; fix() applies the safe, mechanical subset.
  function accessibleName(el) {
    if (!el) return "";
    var label = el.getAttribute && el.getAttribute("aria-label");
    if (label && label.trim()) return label.trim();
    var text = (el.textContent || "").trim();
    if (text) return text;
    var title = el.getAttribute && el.getAttribute("title");
    return title ? title.trim() : "";
  }

  function audit(root) {
    var findings = [];
    if (!root || typeof root.querySelectorAll !== "function") return findings;
    function add(rule, el, detail) {
      findings.push({
        rule: rule,
        tag: (el.tagName || "").toLowerCase(),
        id: el.id || "",
        detail: detail
      });
    }
    root.querySelectorAll("img").forEach(function (el) {
      if (!el.hasAttribute("alt")) add("img-alt", el, "image has no alt text");
    });
    root.querySelectorAll("button, [role='button']").forEach(function (el) {
      if (!accessibleName(el)) {
        add("button-name", el, "button has no accessible name");
      }
    });
    root.querySelectorAll("input, select, textarea").forEach(function (el) {
      var type = (el.getAttribute("type") || "").toLowerCase();
      if (type === "hidden") return;
      var labelled = accessibleName(el) ||
        (el.id && root.querySelector("label[for='" + el.id + "']")) ||
        (el.closest && el.closest("label"));
      if (!labelled) add("input-label", el, "field has no label");
    });
    root.querySelectorAll("[data-sx-clickable]").forEach(function (el) {
      var tag = (el.tagName || "").toLowerCase();
      if (tag !== "button" && tag !== "a" &&
          !el.hasAttribute("tabindex")) {
        add("clickable-keyboard", el,
          "clickable element is not keyboard reachable");
      }
    });
    root.querySelectorAll("[tabindex]").forEach(function (el) {
      if (parseInt(el.getAttribute("tabindex"), 10) > 0) {
        add("positive-tabindex", el,
          "positive tabindex breaks natural tab order");
      }
    });
    return findings;
  }

  // Safe fixes only: make [data-sx-clickable] keyboard operable and
  // give icon buttons their title as an accessible name. Anything
  // needing a human's words (alt text, labels) is reported, not invented.
  function fix(root) {
    var fixed = 0;
    if (!root || typeof root.querySelectorAll !== "function") return fixed;
    root.querySelectorAll("[data-sx-clickable]").forEach(function (el) {
      var tag = (el.tagName || "").toLowerCase();
      if (tag === "button" || tag === "a") return;
      if (!el.hasAttribute("tabindex")) {
        el.setAttribute("tabindex", "0");
        fixed++;
      }
      if (!el.hasAttribute("role")) el.setAttribute("role", "button");
      if (!el.__sxA11yKeys && el.addEventListener) {
        el.__sxA11yKeys = true;
        el.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            if (el.click) el.click();
          }
        });
      }
    });
    root.querySelectorAll("button").forEach(function (el) {
      var title = el.getAttribute && el.getAttribute("title");
      if (title && !(el.textContent || "").trim() &&
          !el.getAttribute("aria-label")) {
        el.setAttribute("aria-label", title);
        fixed++;
      }
    });
    return fixed;
  }

  // ---- DOM layer (browser only; every entry point guards) ------------------
  var bus = createCaptionBus();
  var prefs = loadPrefs();
  var livePolite = null;
  var liveAssertive = null;
  var captionEl = null;

  function ensureLiveRegions(doc) {
    if (livePolite || !doc || !doc.body) return;
    function region(priority) {
      var el = doc.createElement("div");
      el.className = "sx-sr-only";
      el.setAttribute("aria-live", priority);
      el.setAttribute("aria-atomic", "true");
      doc.body.appendChild(el);
      return el;
    }
    livePolite = region("polite");
    liveAssertive = region("assertive");
  }

  /* raw timer: fallback only when SexcapadesRuntime.TimerManager is absent (Node); browser routes through TimerManager */
  function sxTimers() {
    var rt = (typeof window !== "undefined" && window.SexcapadesRuntime) ||
      (typeof SexcapadesRuntime !== "undefined" ? SexcapadesRuntime : null);
    if (rt && rt.TimerManager) return rt.TimerManager;
    return { setTimeout: setTimeout, setInterval: setInterval };
  }

  function announce(message, priority) {
    if (typeof document === "undefined") return false;
    ensureLiveRegions(document);
    var el = priority === "assertive" ? liveAssertive : livePolite;
    if (!el) return false;
    el.textContent = "";
    var text = prefs.plainLanguage ? plainText(message) : String(message);
    // Clear-then-set so a repeated message is announced again.
    sxTimers().setTimeout(function () { el.textContent = text; }, 30);
    return true;
  }

  function renderCaptions() {
    if (typeof document === "undefined" || !document.body) return;
    if (!prefs.captions) {
      if (captionEl) captionEl.hidden = true;
      return;
    }
    if (!captionEl) {
      captionEl = document.createElement("div");
      captionEl.className = "sx-captions";
      captionEl.setAttribute("role", "log");
      captionEl.setAttribute("aria-label", "Live captions");
      captionEl.setAttribute("aria-live", "polite");
      document.body.appendChild(captionEl);
    }
    captionEl.hidden = false;
    var recent = bus.lines().slice(-3);
    captionEl.textContent = recent.map(captionLine).join("\n");
  }

  function applyPrefs(next) {
    prefs = savePrefs(next || prefs);
    if (typeof document !== "undefined" && document.documentElement) {
      var root = document.documentElement;
      root.classList.toggle("sx-plain-language", prefs.plainLanguage);
      root.classList.toggle("sx-text-only", prefs.textOnly);
      root.classList.toggle("sx-reduced-motion", reducedMotion(prefs));
      root.classList.toggle("sx-captions-on", prefs.captions);
    }
    renderCaptions();
    return prefs;
  }

  // Swap visible text for author-provided plain equivalents:
  // <span data-plain="what you want">advocacy</span>. Original text is
  // kept so turning plain mode off restores it exactly.
  function applyPlainLanguage(root, on) {
    if (!root || typeof root.querySelectorAll !== "function") return 0;
    var changed = 0;
    root.querySelectorAll("[data-plain]").forEach(function (el) {
      if (el.__sxOriginalText === undefined) {
        el.__sxOriginalText = el.textContent;
      }
      var next = on ? el.getAttribute("data-plain") : el.__sxOriginalText;
      if (el.textContent !== next) { el.textContent = next; changed++; }
    });
    return changed;
  }

  // Settings panel: real checkboxes, native keyboard behaviour,
  // plain words first. Mount point is the coordinator's choice.
  function mountPanel(el) {
    if (!el || typeof document === "undefined") return false;
    var rows = [
      ["captions", "Live captions",
        "Show spoken words as text at the bottom of the screen."],
      ["plainLanguage", "Plain language",
        "Use everyday words instead of app terms."],
      ["textOnly", "Text only",
        "Describe maps and ratings in words instead of pictures."],
      ["reduceMotion", "Reduce motion",
        "Turn off animation. Follows your device setting by default."]
    ];
    el.innerHTML = "";
    rows.forEach(function (row) {
      var key = row[0];
      var label = document.createElement("label");
      label.className = "sx-a11y-row";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.checked = key === "reduceMotion"
        ? reducedMotion(prefs) : prefs[key] === true;
      box.addEventListener("change", function () {
        var next = normalizePrefs(prefs);
        if (key === "reduceMotion") {
          next.motion = box.checked ? "reduce" : "auto";
        } else {
          next[key] = box.checked;
        }
        applyPrefs(next);
        if (key === "plainLanguage" && typeof document !== "undefined") {
          applyPlainLanguage(document, prefs.plainLanguage);
        }
      });
      var name = document.createElement("span");
      name.textContent = row[1];
      var hint = document.createElement("small");
      hint.textContent = row[2];
      label.appendChild(box);
      label.appendChild(name);
      label.appendChild(hint);
      el.appendChild(label);
    });
    return true;
  }

  bus.onChange(renderCaptions);

  var api = {
    PREFS_KEY: PREFS_KEY,
    FORBIDDEN_FIELDS: FORBIDDEN_FIELDS.slice(),
    GLOSSARY: GLOSSARY,
    explain: explain,
    plainText: plainText,
    normalizePrefs: normalizePrefs,
    loadPrefs: loadPrefs,
    savePrefs: savePrefs,
    reducedMotion: reducedMotion,
    normalizeCaption: normalizeCaption,
    captionLine: captionLine,
    createCaptionBus: createCaptionBus,
    describeWidget: describeWidget,
    describeTopics: describeTopics,
    audit: audit,
    fix: fix,
    announce: announce,
    applyPrefs: applyPrefs,
    applyPlainLanguage: applyPlainLanguage,
    mountPanel: mountPanel,
    captions: bus,
    getPrefs: function () { return normalizePrefs(prefs); }
  };

  global.SXAccessibility = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
