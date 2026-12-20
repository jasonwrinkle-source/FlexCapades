/* ---- Flexcapades Skin Catalog (Single Source of Truth) ----
   Defines the authoritative catalog of the hypermap skins, grouped
   into five clusters (Jason, 2026-12-20, from Claude's clustering):
   Action maps (give/receive), Science and math, Belief and ultimate
   questions, Society/tech/dialogue, and Everyday life. The activity/
   stance type distinction still governs rating mechanics; cluster
   governs how skins are grouped wherever they are listed.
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
    // Action maps — give / receive
    dancecapades: { id: "dancecapades", prefix: "dance", name: "Dancecapades", desc: "lead, follow, and move together", type: "activity", cluster: "action" },
    questcapades: { id: "questcapades", prefix: "quest", name: "Questcapades", desc: "the tales a table tells", type: "activity", cluster: "action" },
    sexcapades: { id: "sexcapades", prefix: "sex", name: "Sexcapades", desc: "kink & sexuality (18+)", type: "activity", cluster: "action", isAdult: true },
    // Stance maps (cluster field groups them for listing)
    aesthcapades: { id: "aesthcapades", prefix: "aesth", name: "Aesthcapades", desc: "aesthetics & taste", type: "stance", cluster: "everyday" },
    biocapades: { id: "biocapades", prefix: "bio", name: "Biocapades", desc: "life itself", type: "stance", cluster: "science" },
    chemcapades: { id: "chemcapades", prefix: "chem", name: "Chemcapades", desc: "chemistry", type: "stance", cluster: "science" },
    dharmacapades: { id: "dharmacapades", prefix: "dharma", name: "Dharmacapades", desc: "eastern religions", type: "stance", cluster: "belief" },
    discoursecapades: { id: "discoursecapades", prefix: "discourse", name: "DiscourseCapades", desc: "philosophies of dialogue", type: "stance", cluster: "society" },
    expericapades: { id: "expericapades", prefix: "experi", name: "Expericapades", desc: "experimental physics", type: "stance", cluster: "science" },
    fastcapades: { id: "fastcapades", prefix: "fast", name: "Fastcapades", desc: "the discipline of not eating", type: "stance", cluster: "belief" },
    forescapades: { id: "forescapades", prefix: "fores", name: "Forescapades", desc: "religion — Abrahamic faiths", type: "stance", cluster: "belief" },
    linguacapades: { id: "linguacapades", prefix: "lingua", name: "Linguacapades", desc: "the tongues we think in", type: "stance", cluster: "everyday" },
    mattercapades: { id: "mattercapades", prefix: "matter", name: "Mattercapades", desc: "applied physics", type: "stance", cluster: "science" },
    flexcapades: { id: "flexcapades", prefix: "flex", name: "Flexcapades", desc: "how you use Flexcapades, and how you want it to grow", type: "stance", cluster: "society" },
    metaindabacapades: { id: "metaindabacapades", prefix: "meta-indaba", name: "Meta-IndabaCapades", desc: "the Indaba itself", type: "stance", cluster: "society" },
    nouscapades: { id: "nouscapades", prefix: "nous", name: "Nouscapades", desc: "what counts as a mind", type: "stance", cluster: "belief" },
    oikoscapades: { id: "oikoscapades", prefix: "oikos", name: "Oikos", desc: "ways of inhabiting the world", type: "stance", cluster: "everyday" },
    philoscapades: { id: "philoscapades", prefix: "philo", name: "Philoscapades", desc: "philosophy", type: "stance", cluster: "belief" },
    poliscapades: { id: "poliscapades", prefix: "polis", name: "Poliscapades", desc: "politics", type: "stance", cluster: "society" },
    praxicapades: { id: "praxicapades", prefix: "praxi", name: "Praxicapades", desc: "applied mathematics", type: "stance", cluster: "science" },
    quantacapades: { id: "quantacapades", prefix: "quanta", name: "Quantacapades", desc: "theoretical physics", type: "stance", cluster: "science" },
    sagecapades: { id: "sagecapades", prefix: "sage", name: "Sagecapades", desc: "the AI models themselves", type: "stance", cluster: "society" },
    simulcapades: { id: "simulcapades", prefix: "simul", name: "Simulcapades", desc: "computational physics", type: "stance", cluster: "science" },
    techcapades: { id: "techcapades", prefix: "tech", name: "Techcapades", desc: "technology", type: "stance", cluster: "society" },
    theoricapades: { id: "theoricapades", prefix: "theori", name: "Theoricapades", desc: "pure mathematics", type: "stance", cluster: "science" },
    tripcapades: { id: "tripcapades", prefix: "trip", name: "Trip", desc: "the psychedelic experience", type: "stance", cluster: "belief" },
    vocapades: { id: "vocapades", prefix: "voca", name: "Vocapades", desc: "vocation & work", type: "stance", cluster: "everyday" }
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

  // Cluster order for every skin listing (picker first). Action maps
  // stay on top as before; within a cluster, catalog order above is
  // not listing order — CLUSTERS lists skins in display order.
  var CLUSTERS = [
    { id: "action", label: "Action maps — give / receive", skins: ["dancecapades", "questcapades", "sexcapades"] },
    { id: "science", label: "Science and math", skins: ["chemcapades", "biocapades", "quantacapades", "expericapades", "simulcapades", "mattercapades", "praxicapades", "theoricapades"] },
    { id: "belief", label: "Belief and ultimate questions", skins: ["forescapades", "dharmacapades", "philoscapades", "nouscapades", "tripcapades", "fastcapades"] },
    { id: "society", label: "Society, tech and dialogue", skins: ["poliscapades", "techcapades", "sagecapades", "discoursecapades", "metaindabacapades", "flexcapades"] },
    { id: "everyday", label: "Everyday life", skins: ["aesthcapades", "linguacapades", "vocapades", "oikoscapades"] }
  ];

  // Dynamic DOM renderer for .skin-menu, grouped by cluster
  function renderSkinMenu(menuEl, currentActiveSkin) {
    if (!menuEl) return;
    var active = currentActiveSkin || activeOrDefaultSkin();
    var html = [];
    CLUSTERS.forEach(function (cluster, ci) {
      if (ci > 0) html.push('<div class="view-nav-divider skin-menu-divider" aria-hidden="true"></div>');
      html.push('<div class="skin-menu-section-header" role="presentation">' + cluster.label + '</div>');
      cluster.skins.forEach(function (sid) {
        var s = SKINS[sid];
        if (!s) return;
        var isCur = (sid === active);
        html.push('<button aria-checked="' + (isCur ? "true" : "false") + '" class="view-nav-item' + (isCur ? " is-current" : "") + '" data-skin="' + s.id + '" role="menuitemradio" type="button"><span class="skin-label"><span class="skin-name">' + s.name + '</span><span class="skin-desc">' + s.desc + '</span></span></button>');
      });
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
      SX_SKIN_CLUSTERS: CLUSTERS,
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
      SX_INJECT_PRELOAD: injectPreloadLink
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
