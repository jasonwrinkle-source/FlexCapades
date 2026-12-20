/* ---- Flexcapades Skin Catalog (Single Source of Truth) ----
   Defines the authoritative catalog of all 28 hypermap skins:
   - 3 Activity Maps (dancecapades, questcapades, sexcapades)
   - 24 Stance Maps (aesth, bio, chem, dharma, discourse, experi, fast, fores, lingua, matter,
     meta, meta-indaba, nous, oikos, philo, polis, praxi, quanta, responsa, sage, simul, tech, theori, trip, voca)
   Provides unified resolution for hostnames, subdomains, preload links,
   initial tab title painting, analytics skin tagging, and menu rendering.
*/
(function () {
  "use strict";
  // SX registry stub (2026-12-06 call-site migration): view-nav and the
  // skin loader can execute before the streamed bootstrap installs the
  // forwarding accessors (01-dispatcher). A plain object here lets their
  // window.SX.<name> assignments land; the dispatcher later upgrades
  // this same object with accessors and seeds window.__<name> from any
  // values already set.
  window.SX = window.SX || {};

  var SKINS = {
    // Activity Maps (alphabetical)
    dancecapades: { id: "dancecapades", prefix: "dance", name: "Dancecapades", desc: "lead, follow, and move together", type: "activity" },
    questcapades: { id: "questcapades", prefix: "quest", name: "Questcapades", desc: "the tales a table tells", type: "activity" },
    sexcapades: { id: "sexcapades", prefix: "sex", name: "Sexcapades", desc: "kink & sexuality (18+)", type: "activity", isAdult: true },
    // Stance Maps (alphabetical)
    aesthcapades: { id: "aesthcapades", prefix: "aesth", name: "Aesthcapades", desc: "aesthetics & taste", type: "stance" },
    biocapades: { id: "biocapades", prefix: "bio", name: "Biocapades", desc: "life itself", type: "stance" },
    chemcapades: { id: "chemcapades", prefix: "chem", name: "Chemcapades", desc: "chemistry", type: "stance" },
    dharmacapades: { id: "dharmacapades", prefix: "dharma", name: "Dharmacapades", desc: "eastern religions", type: "stance" },
    discoursecapades: { id: "discoursecapades", prefix: "discourse", name: "DiscourseCapades", desc: "philosophies of dialogue", type: "stance" },
    expericapades: { id: "expericapades", prefix: "experi", name: "Expericapades", desc: "experimental physics", type: "stance" },
    fastcapades: { id: "fastcapades", prefix: "fast", name: "Fastcapades", desc: "the discipline of not eating", type: "stance" },
    forescapades: { id: "forescapades", prefix: "fores", name: "Forescapades", desc: "religion — Abrahamic faiths", type: "stance" },
    linguacapades: { id: "linguacapades", prefix: "lingua", name: "Linguacapades", desc: "the tongues we think in", type: "stance" },
    mattercapades: { id: "mattercapades", prefix: "matter", name: "Mattercapades", desc: "applied physics", type: "stance" },
    flexcapades: { id: "flexcapades", prefix: "flex", name: "Flexcapades", desc: "how you use Flexcapades, and how you want it to grow", type: "stance" },
    metaindabacapades: { id: "metaindabacapades", prefix: "meta-indaba", name: "Meta-IndabaCapades", desc: "the Indaba itself", type: "stance" },
    nouscapades: { id: "nouscapades", prefix: "nous", name: "Nouscapades", desc: "what counts as a mind", type: "stance" },
    oikoscapades: { id: "oikoscapades", prefix: "oikos", name: "Oikos", desc: "ways of inhabiting the world", type: "stance" },
    philoscapades: { id: "philoscapades", prefix: "philo", name: "Philoscapades", desc: "philosophy", type: "stance" },
    poliscapades: { id: "poliscapades", prefix: "polis", name: "Poliscapades", desc: "politics", type: "stance" },
    praxicapades: { id: "praxicapades", prefix: "praxi", name: "Praxicapades", desc: "applied mathematics", type: "stance" },
    quantacapades: { id: "quantacapades", prefix: "quanta", name: "Quantacapades", desc: "theoretical physics", type: "stance" },
    responsacapades: { id: "responsacapades", prefix: "responsa", name: "Responsacapades", desc: "how would you like your AI to respond?", type: "stance" },
    sagecapades: { id: "sagecapades", prefix: "sage", name: "Sagecapades", desc: "the AI models themselves", type: "stance" },
    simulcapades: { id: "simulcapades", prefix: "simul", name: "Simulcapades", desc: "computational physics", type: "stance" },
    techcapades: { id: "techcapades", prefix: "tech", name: "Techcapades", desc: "technology", type: "stance" },
    theoricapades: { id: "theoricapades", prefix: "theori", name: "Theoricapades", desc: "pure mathematics", type: "stance" },
    tripcapades: { id: "tripcapades", prefix: "trip", name: "Trip", desc: "the psychedelic experience", type: "stance" },
    vocapades: { id: "vocapades", prefix: "voca", name: "Vocapades", desc: "vocation & work", type: "stance" }
  };

  var HOSTNAME_TO_SKIN = {};
  var SKIN_TO_PREFIX = {};
  var SKIN_IDS = [];
  var GATE_SKINS = {};

  for (var id in SKINS) {
    if (Object.prototype.hasOwnProperty.call(SKINS, id)) {
      var item = SKINS[id];
      HOSTNAME_TO_SKIN[item.prefix] = id;
      SKIN_TO_PREFIX[id] = item.prefix;
      SKIN_IDS.push(id);
      GATE_SKINS[item.prefix] = [
        item.name,
        item.prefix.charAt(0).toUpperCase() + item.prefix.slice(1) + ".Capades.IO"
      ];
    }
  }


  // Responsacapades (accepted 2026-12-20; normal public skin per
  // Jason 13:06 CST — no pilot gate/hiding): five
  // contexts reuse the same topic IDs, so ratings MUST be namespaced by
  // context or a confidant choice would overwrite a research choice.
  // "Confidant" (Jason 2026-12-20 13:19 CST) names the role, not a
  // clinical service or a privilege; honest retention copy stays.
  // "counseling" was the pre-rename label: kept as an alias so old
  // links and stored keys keep working, migrated on read.
  var RESPONSA_CONTEXTS = ["confidant", "research", "instruction", "creative", "everyday"];
  var RESPONSA_CONTEXT_ALIASES = { counseling: "confidant" };
  function responsaNormalizeContext(context) {
    var c = RESPONSA_CONTEXT_ALIASES[context] || context;
    return RESPONSA_CONTEXTS.indexOf(c) >= 0 ? c : null;
  }
  function responsaRatingKey(context, topicId) {
    var c = responsaNormalizeContext(context);
    if (!c) return null;
    return "responsa:" + c + ":" + String(topicId || "");
  }
  // Reply brief for one context: only recorded (non-blank) choices in that
  // context. A current instruction overrides stored preference; "stop"
  // overrides everything. Positive receptivity is never standing
  // permission and no rating waives safeguards (encoded in skin privacy block).
  function responsaBrief(ratings, context, currentInstruction) {
    var c = responsaNormalizeContext(context) || context;
    if (typeof currentInstruction === "string" && currentInstruction.trim().toLowerCase() === "stop") {
      return { stopped: true, context: c, choices: [] };
    }
    // Canonical keys win; pre-rename alias keys (responsa:counseling:*)
    // are read as confidant so stored ratings survive the rename.
    var byTopic = {};
    Object.keys(ratings || {}).sort().forEach(function (k) {
      var m = /^responsa:([^:]+):(.+)$/.exec(k);
      if (!m || responsaNormalizeContext(m[1]) !== c) return;
      if (ratings[k] === null || ratings[k] === undefined || ratings[k] === "") return;
      if (m[1] === c || !(m[2] in byTopic)) byTopic[m[2]] = ratings[k];
    });
    var choices = Object.keys(byTopic).sort().map(function (t) {
      return { topic: t, value: byTopic[t] };
    });
    return { stopped: false, context: c, override: currentInstruction || null, choices: choices };
  }

  // Current Responsacapades context: blank (null) until explicitly
  // chosen via ?context= or SX_RESPONSA_SET_CONTEXT. Blank is
  // unanswered — rating writes without a context are refused, so a
  // choice can never land in an unnamed context.
  var responsaContext = null;
  try {
    if (typeof location !== "undefined") {
      var ctxParam = new URLSearchParams(location.search || "").get("context");
      responsaContext = responsaNormalizeContext(ctxParam);
    }
  } catch (_) { responsaContext = null; }
  function responsaGetContext() { return responsaContext; }
  function responsaSetContext(context) {
    responsaContext = responsaNormalizeContext(context);
    return responsaContext;
  }
  // Storage key for a topic on the active skin: namespaced for
  // Responsacapades (null = refuse write, no context chosen), the bare
  // topic id everywhere else.
  function responsaStorageKey(topicId) {
    var active = (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "";
    if (active !== "responsacapades") return topicId;
    return responsaRatingKey(responsaContext, topicId);
  }
  // Extra protection for a confidant-type map (Jason 2026-12-20
  // 13:08): real answers are excluded from shared artifacts by
  // default. Strip Responsacapades keys from a profile-shaped record
  // in place (share-mode serializer / compact QR call this; local
  // save and explicit Backup keep them). Returns keys removed.
  var RESPONSA_SECTIONS = ["ratings", "ratingSources", "annotations", "notes",
    "noteShared", "fantasyOnly", "alreadyTried", "actualRatings",
    "profileReasonWeights", "droppedKeys", "topicNames", "importedChildren"];
  function stripResponsa(record) {
    if (!record || typeof record !== "object") return 0;
    var removed = 0;
    var isResponsa = record.skin === "responsacapades";
    RESPONSA_SECTIONS.forEach(function (section) {
      var bag = record[section];
      if (!bag || typeof bag !== "object") return;
      Object.keys(bag).forEach(function (k) {
        if (k.indexOf("responsa:") === 0 || (isResponsa && /^xra\d{4}$/.test(k))) {
          delete bag[k]; removed++;
        }
      });
    });
    return removed;
  }
  // Deletion that actually deletes: clear one context's answers from a
  // ratings bag (other contexts untouched).
  function responsaClearContext(ratings, context) {
    var c = responsaNormalizeContext(context);
    if (!ratings || !c) return 0;
    var removed = 0;
    Object.keys(ratings).forEach(function (k) {
      var m = /^responsa:([^:]+):/.exec(k);
      if (m && responsaNormalizeContext(m[1]) === c) { delete ratings[k]; removed++; }
    });
    return removed;
  }

  function skinForHostname(hostname) {
    var host = (hostname || (typeof location !== "undefined" ? location.hostname : "") || "").toLowerCase();
    if (host === "sexcapades.io" || host === "www.sexcapades.io") return "sexcapades";
    if (host === "flex.capades.io" || host === "www.flex.capades.io" || host === "capades.io" || host === "www.capades.io") return "flexcapades";
    var prefix = /\.capades\.io$/.test(host) ? host.split(".")[0] : "";
    if (prefix && HOSTNAME_TO_SKIN[prefix]) return HOSTNAME_TO_SKIN[prefix];
    // Unknown/new host (e.g. philia.capades.io before its skin exists):
    // default Flexcapades, not Sexcapades (Jason, 2026-12-20).
    return "flexcapades";
  }

  function skinPrefixFor(skinId) {
    var sid = String(skinId || "");
    if (SKIN_TO_PREFIX[sid]) return SKIN_TO_PREFIX[sid];
    return "flex";
  }

  function skinFromUrl() {
    try {
      if (typeof location === "undefined") return null;
      var q = new URLSearchParams(location.search || "").get("skin");
      if (q && SKINS[q]) return q;
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("skin-catalog.js:89", _); }
    return null;
  }

  function targetBootSkin(hostname) {
    return skinFromUrl() || skinForHostname(hostname);
  }

  function activeOrDefaultSkin(hostname) {
    return (typeof window !== "undefined" && ((window.SX && window.SX.SX_ACTIVE_SKIN) || window.__SX_ACTIVE_SKIN)) || targetBootSkin(hostname);
  }

  // Dynamic DOM renderer for .skin-menu (Activity vs Stance, alphabetical)
  function renderSkinMenu(menuEl, currentActiveSkin) {
    if (!menuEl) return;
    var active = currentActiveSkin || activeOrDefaultSkin();
    var html = [];

    html.push('<div class="skin-menu-section-header" role="presentation">Activity Maps</div>');
    SKIN_IDS.forEach(function (sid) {
      var s = SKINS[sid];
      if (s.type !== "activity") return;
      var isCur = (sid === active);
      html.push('<button aria-checked="' + (isCur ? "true" : "false") + '" class="view-nav-item' + (isCur ? " is-current" : "") + '" data-skin="' + s.id + '" role="menuitemradio" type="button"><span class="skin-label"><span class="skin-name">' + s.name + '</span><span class="skin-desc">' + s.desc + '</span></span></button>');
    });

    html.push('<div class="view-nav-divider skin-menu-divider" aria-hidden="true"></div>');

    html.push('<div class="skin-menu-section-header" role="presentation">Stance Maps</div>');
    SKIN_IDS.forEach(function (sid) {
      var s = SKINS[sid];
      if (s.type !== "stance") return;
      var isCur = (sid === active);
      html.push('<button aria-checked="' + (isCur ? "true" : "false") + '" class="view-nav-item' + (isCur ? " is-current" : "") + '" data-skin="' + s.id + '" role="menuitemradio" type="button"><span class="skin-label"><span class="skin-name">' + s.name + '</span><span class="skin-desc">' + s.desc + '</span></span></button>');
    });

    menuEl.innerHTML = html.join("");
  }

  // Tab title setter: sets the document title before first paint to eliminate tab flash
  function setInitialTabTitle() {
    try {
      if (typeof document === "undefined") return;
      var sid = targetBootSkin();
      var s = SKINS[sid];
      if (!s) return;
      var p = s.prefix;
      var domain = p.charAt(0).toUpperCase() + p.slice(1) + ".Capades.IO";
      if (sid === "sexcapades") {
        document.title = "Sex.Capades.IO";
      } else {
        document.title = domain + " \u2014 " + s.name;
      }
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("skin-catalog.js:142", _); }
  }

  // Preload link injector: injects link rel="preload" for non-default skin taxonomy
  function injectPreloadLink() {
    try {
      if (typeof document === "undefined") return;
      var host = (location.hostname || "").toLowerCase();
      var sid = skinFromUrl() || skinForHostname(host);
      if (sid && sid !== "sexcapades") {
        var l = document.createElement("link");
        l.rel = "preload";
        l.as = "fetch";
        l.href = "data/skins/" + sid + ".json";
        l.crossOrigin = "anonymous";
        document.head.appendChild(l);
      }
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("skin-catalog.js:159", _); }
  }

  // Export onto window and window.SX (early scripts such as skin-loader.js
  // read window.SX.* before 01-dispatcher.js installs the forwarding accessors).
  if (typeof window !== "undefined") {
    var exportsMap = {
      SX_SKINS: SKINS,
      SX_SKIN_IDS: SKIN_IDS,
      SX_HOSTNAME_SKINS: HOSTNAME_TO_SKIN,
      SX_SKIN_SUBDOMAIN: SKIN_TO_PREFIX,
      SX_GATE_SKINS: GATE_SKINS,
      SX_SKIN_FOR_HOSTNAME: skinForHostname,
      SX_SKIN_PREFIX_FOR: skinPrefixFor,
      SX_SKIN_FROM_URL: skinFromUrl,
      SX_TARGET_SKIN: targetBootSkin,
      SX_RESOLVE_SKIN: activeOrDefaultSkin,
      SX_RENDER_SKIN_MENU: renderSkinMenu,
      SX_SET_INITIAL_TITLE: setInitialTabTitle,
      SX_INJECT_PRELOAD: injectPreloadLink,
      SX_RESPONSA_CONTEXTS: RESPONSA_CONTEXTS,
      SX_RESPONSA_RATING_KEY: responsaRatingKey,
      SX_RESPONSA_BRIEF: responsaBrief,
      SX_RESPONSA_GET_CONTEXT: responsaGetContext,
      SX_RESPONSA_SET_CONTEXT: responsaSetContext,
      SX_RESPONSA_STORAGE_KEY: responsaStorageKey,
      SX_STRIP_RESPONSA: stripResponsa,
      SX_RESPONSA_CLEAR_CONTEXT: responsaClearContext
    };
    window.SX = window.SX || {};
    for (var exportKey in exportsMap) {
      if (Object.prototype.hasOwnProperty.call(exportsMap, exportKey)) {
        window["__" + exportKey] = exportsMap[exportKey];
        window.SX[exportKey] = exportsMap[exportKey];
      }
    }
    if (typeof document !== "undefined" && document.head) {
      setInitialTabTitle();
      injectPreloadLink();
    }
  }
})();
