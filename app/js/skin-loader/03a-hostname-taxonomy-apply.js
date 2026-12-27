  /* ---- Hostname -> skin (flex.capades.io plan, 2026-11-16) ----
     One shared folder serves every capades.io host, and the app picks
     its skin from the hostname: <prefix>.capades.io loads that skin at
     boot, sexcapades.io (legacy) loads Sexcapades, and flex.capades.io /
     capades.io boot the default skin (Flexcapades) with the skin menu open (the "no
     skin picked" state). Anything else (localhost, unknown/new hosts
     such as philia.capades.io before its skin exists) boots Flexcapades
     (Jason, 2026-12-20). The ?skin= query param (see skinFromUrl)
     wins over the hostname: it carries a skin selection across the
     age-gate round-trip. */
  var HOSTNAME_SKINS = (typeof window !== "undefined" && window.SX.SX_HOSTNAME_SKINS) || {};
  var SKIN_IDS = (typeof window !== "undefined" && window.SX.SX_SKIN_IDS) || [];

  function skinForHostname(hostname) {
    if (typeof window !== "undefined" && typeof window.SX.SX_SKIN_FOR_HOSTNAME === "function" && window.SX.SX_SKIN_FOR_HOSTNAME !== skinForHostname) {
      return window.SX.SX_SKIN_FOR_HOSTNAME(hostname);
    }
    var host = (hostname || "").toLowerCase();
    if (host === "sexcapades.io" || host === "www.sexcapades.io") return "sexcapades";
    if (host === "flex.capades.io" || host === "www.flex.capades.io" || host === "capades.io" || host === "www.capades.io") return "flexcapades";
    var prefix = /\.capades\.io$/.test(host) ? host.split(".")[0] : "";
    if (prefix && HOSTNAME_SKINS[prefix]) return HOSTNAME_SKINS[prefix];
    return "flexcapades";
  }
  function skinPrefixFor(skinId) {
    if (typeof window !== "undefined" && typeof window.SX.SX_SKIN_PREFIX_FOR === "function" && window.SX.SX_SKIN_PREFIX_FOR !== skinPrefixFor) {
      return window.SX.SX_SKIN_PREFIX_FOR(skinId);
    }
    var id = String(skinId || "");
    for (var p in HOSTNAME_SKINS) {
      if (HOSTNAME_SKINS[p] === id) return p;
    }
    return "flex";
  }
  function setManifestForSkin(skinId) {
    var prefix = skinPrefixFor(skinId);
    try {
      var link = document.querySelector('link[rel="manifest"]');
      if (link) link.setAttribute("href", "/manifests/" + prefix + ".json");
    } catch (e) { /* keep the shared manifest */ window.SX.sxErrLog("03-taxonomy-loader-layout:39", e); }
    try {
      var touch = document.querySelector('link[rel="apple-touch-icon"]');
      if (touch) touch.setAttribute("href", "/icons/skins/" + prefix + "-apple-touch.png");
    } catch (e) { /* keep the shared apple-touch-icon */ window.SX.sxErrLog("03-taxonomy-loader-layout:43", e); }
  }
  /* Owner ruling (2026-12-01): undo the auto-open of the skin picker on
     Flex — the menu must never auto-open on boot; it opens on demand
     only. bootShouldOpenMenu now always returns false; the function and
     the window.SX.SX_BOOT_SHOULD_OPEN_MENU test hook stay intact. */
  function bootShouldOpenMenu(hostname) {
    return false;
  }
  function skinFromUrl() {
    if (typeof window !== "undefined" && typeof window.SX.SX_SKIN_FROM_URL === "function" && window.SX.SX_SKIN_FROM_URL !== skinFromUrl) {
      return window.SX.SX_SKIN_FROM_URL();
    }
    try {
      var q = new URLSearchParams(window.location.search || "");
      var s = q.get("skin");
      var stagedSkin = window.SX.SX_SKINS && window.SX.SX_SKINS[s] && window.SX.SX_SKINS[s].staged;
      if (s && !stagedSkin && s !== "thanacapades" && SKIN_IDS.indexOf(s) !== -1) return s; // thanacapades: nonpublic staging 2026-12-26, catalog-absent fallback must not boot it
    } catch (e) { /* no skin param */ window.SX.sxErrLog("03-taxonomy-loader-layout:57", e); }
    return null;
  }

  /* Gate-pass predicate, mirroring the gate page's hasPreviousGatePass
     (gate.html): the stored flag, the gate cookie, or a minted UUID.
     The app's inline gate script checks only the stored flag at boot;
     the gate itself accepts all three, so the switch-time check below
     accepts all three too — otherwise a visitor the gate would wave
     straight through gets gated twice. */
  function hasGatePass() {
    try {
      if (document.cookie.split(";").some(function (p) { return p.trim() === "sexcapades_age_verified=1"; })) return true;
    } catch (e) { /* no cookie */ window.SX.sxErrLog("03-taxonomy-loader-layout:70", e); }
    try {
      if (SexcapadesRuntime.Storage.local.get("sexcapades_age_verified") === "true") return true;
      if (SexcapadesRuntime.Storage.local.get("sexcapades_uuid")) return true;
    } catch (e) { /* no storage */ window.SX.sxErrLog("03-taxonomy-loader-layout:74", e); }
    if (window.SX.SEXCAPADES_MEMORY_ONLY) return true;
    return false;
  }

  /* Honor a ?verified=1 gate return on hosts where the app's inline
     gate script returns early (non-sex hosts): store the pass and clean
     the gate params, keeping any ?skin= for the boot below. On a sex
     host the inline script already did this, so this is a no-op there. */
  function handleVerifiedParam() {
    try {
      var q = new URLSearchParams(window.location.search || "");
      if (q.get("verified") !== "1") return;
      try { SexcapadesRuntime.Storage.local.set("sexcapades_age_verified", "true"); } catch (e) { window.SX.SEXCAPADES_MEMORY_ONLY = true; }
      q.delete("verified");
      q.delete("gate_attempt");
      var clean = window.location.pathname + (q.toString() ? "?" + q.toString() : "") + (window.location.hash || "");
      try { window.history.replaceState(null, "", clean); } catch (e) { /* keep URL */ window.SX.sxErrLog("03-taxonomy-loader-layout:91", e); }
    } catch (e) { /* no verified param */ window.SX.sxErrLog("03-taxonomy-loader-layout:92", e); }
  }

  /* Gate URL next to the app page (app/gate.html, hosted/gate.html,
     qa/gate.html — same directory in every tree), so the redirect works
     in the source, hosted, and QA trees alike. */
  function gateUrl(returnUrl) {
    var path = window.location.pathname || "/hosted/app.html";
    var dir = path.replace(/\/[^/]*$/, "/");
    return dir + "gate.html?return=" + encodeURIComponent(returnUrl);
  }
  function redirectToGateForSkin(skinId) {
    var params = new URLSearchParams(window.location.search || "");
    params.set("verified", "1");
    params.set("gate_attempt", "1");
    params.set("skin", skinId);
    var returnUrl = window.location.origin + window.location.pathname + "?" + params.toString() + (window.location.hash || "");
    window.location.replace(gateUrl(returnUrl));
  }

  function taxonomyCategories() {
    if (window.TaxonomyLoader && typeof window.TaxonomyLoader.loadTaxonomy === "function") {
      var tax = window.TaxonomyLoader.loadTaxonomy();
      if (tax && Array.isArray(tax.categories)) return tax.categories;
    }
    return [];
  }

  /* Build one category in the post-overlay (merged) shape the paint reads:
     topics (objects with a non-enumerable toString) + topicDetails keyed
     by topic name. Mirrors TaxonomyLoader's applySubcategoryOverlay:
     a category with subcategories keeps them (each with its own topics)
     and topics stays the flat list (parentTopics first, then subcategory
     topics in order). A flat category (no subcategories) is unchanged. */
  function mergedTopic(t) {
    var topic = { id: t.id, name: t.name, risk: !!t.risk };
    if (t.summaryOnly === true) topic.summaryOnly = true;
    if (t.type) topic.type = t.type;
    if (t.give_label) topic.give_label = t.give_label;
    if (t.receive_label) topic.receive_label = t.receive_label;
    if (t.note) topic.note = t.note;
    if (t.poleReading) topic.poleReading = t.poleReading;
    if (Array.isArray(t.poleEnemies)) topic.poleEnemies = t.poleEnemies;
    window.SX.sxAttachTopicToString(topic);
    return topic;
  }
  function topicDetailRow(t) {
    var row = {};
    if (t.type) row.type = t.type;
    if (t.give_label) row.give_label = t.give_label;
    if (t.receive_label) row.receive_label = t.receive_label;
    if (t.note) row.note = t.note;
    return row;
  }
  function mergedCategory(cat) {
    var topics = [];
    var details = {};
    function absorb(list) {
      (list || []).forEach(function (t) {
        topics.push(mergedTopic(t));
        var row = topicDetailRow(t);
        if (Object.keys(row).length) details[t.name] = row;
      });
    }
    var out = { id: cat.id, name: cat.name };
    var subs = cat.subcategories || [];
    if (subs.length) {
      if (Array.isArray(cat.parentTopics) && cat.parentTopics.length > 0) {
        var pbefore = topics.length;
        absorb(cat.parentTopics);
        out.parentTopics = topics.slice(pbefore);
      }
      out.subcategories = subs.map(function (sub) {
        var before = topics.length;
        absorb(sub.topics);
        return { id: sub.id, name: sub.name, topics: topics.slice(before) };
      });
    } else {
      absorb(cat.topics);
    }
    out.topics = topics;
    out.topicDetails = details;
    return out;
  }

  /* Ge()-shaped widget config for one skin topic. Pole-count flags mirror
     the Sexcapades Ge() returns (t0281 sets triangle:true beside
     widget:"trilinear-sliders"); the placard switch branches on the
     widget string, so the flags only feed the map-spoke taper paths.
     A LINE triad gets no triangle flag — it is not a triangle. */
  function widgetConfig(topic) {
    if (!topic || (!topic.widget && (!topic.poles || !topic.poles.length))) {
      return null;
    }
    var poles = topic.poles || [];
    var keys = poles.map(function (p) { return p.key; });
    var labels = poles.map(function (p) { return p.label; });
    var cfg = {
      single: topic.widget === "monopole-slider",
      widget: topic.widget || (poles.length === 1 ? "monopole-slider" : "xy-switchbox"),
      keys: keys.length ? keys : ["give", "receive"],
      labels: labels.length ? labels : ["give", "receive"]
    };
    if (topic.widget === "monopole-slider") {
      cfg.poleKeys = keys;
      cfg.keys = ["give"];
      cfg.labels = labels.length ? labels : ["this appeals"];
    }
    if (topic.widget === "xy-switchbox") {
      if (!cfg.keys || !cfg.keys.length) cfg.keys = ["give", "receive"];
      if (!cfg.labels || !cfg.labels.length) cfg.labels = ["give", "receive"];
    }
    /* LINE triad: one scalar on a single track, stored under the single key
       "line" — NOT under the first pole's key (the bind writes via
       keys[0], and a line position of -100 means "fully the left pole",
       which would read as "against the left pole" under a pole key). The
       three pole labels stay in cfg.labels for the spectrum label. */
    if (topic.widget === "trilinear-line") cfg.keys = ["line"];
    /* T1: compass axis captions come from the topic (xpo0004 carries
       ["Economic", "Authority"]); a compass topic without axes draws no
       captions rather than a wrong hardcoded pair. */
    if (topic.axes) cfg.axes = topic.axes.slice();
    /* T8: a LINE triad stores one scalar under "line", but its three pole
       labels still need their pole keys for per-pole hovertips. */
    if (topic.widget === "trilinear-line") cfg.poleKeys = keys;
    if (topic.archetype) cfg.archetype = topic.archetype;
    if (topic.widget !== "trilinear-line") {
      if (poles.length === 3) cfg.triangle = true;
      if (poles.length === 4) cfg.tetrad = true;
      if (poles.length === 5) cfg.pentad = true;
      if (poles.length === 6) cfg.hexad = true;
      if (poles.length === 7) cfg.heptad = true;
      if (poles.length === 8) cfg.octad = true;
      if (poles.length === 9) cfg.nonad = true;
      if (poles.length === 10) cfg.decad = true;
    }
    return cfg;
  }

  /* Hovertip text (Issue + one line per pole), the same text the briefing
     carries verbatim. Used as the placard About text for skin topics. */
  function formatHovertip(t) {
    var lines = [t.hovertip.issue];
    (t.hovertip.poles || []).forEach(function (p) {
      lines.push(p.label + " — " + p.text);
    });
    return lines.join("\n");
  }

  function applySkin(data) {
    bumpPaintGen();
    var cats = taxonomyCategories();
    if (!original) original = JSON.parse(JSON.stringify(cats));
    var merged = data.categories.map(mergedCategory);
    cats.length = 0;
    merged.forEach(function (c) { cats.push(c); });
    var count = registerWidgets(data);
    window.SX.SX_SKIN_TOPIC_COUNT = count;
    window.SX.SX_ACTIVE_SKIN = data.skin;
    window.SX.SX_SKIN_PREFIX = skinPrefixFor(data.skin);
    setManifestForSkin(data.skin);
    activeSkin = data.skin;
    setAboutDescription(data.name, data.about);
    setSamples(data.samples, data.skin);
    setScribe(data.scribe);
    setSceneSetter(data.sceneSetter);
    if (data.popularity) window.SX.SEXCAPADES_POPULARITY_DATA = data.popularity;
    if (data.prevalence) window.SX.SEXCAPADES_PREVALENCE = data.prevalence;
    /* Register the new category names in the solver's expanded-branch set,
       or frBuildTree skips every topic as collapsed (bare spokes). */
    if (typeof window.SX.SX_SKIN_LAYOUT_SYNC === "function") window.SX.SX_SKIN_LAYOUT_SYNC();
  }

  /* Build the Ge() widget registry + placard descriptions from one skin
     JSON. Shared by applySkin and the Sexcapades restore path.
     Returns the topic count. */
  function registerWidgets(data) {
    var widgets = {};
    var desc = {};
    var poleLines = {};
    var meterTopics = {};
    var communities = {};
    var popularity = {};
    var readings = {};
    var research = {};
    var topicCatalog = [];
    var topicGlyphs = {};
    var roleLabels = {};
    var count = 0;
    data.categories.forEach(function (cat) {
      var all = (cat.topics || []).concat(cat.parentTopics || []).map(function (t) { return { t: t, branch: cat.name || "" }; });
      (cat.subcategories || []).forEach(function (sub) {
        all = all.concat((sub.topics || []).concat(sub.parentTopics || []).map(function (t) {
          return { t: t, branch: (cat.name || "") + (sub.name ? " / " + sub.name : "") };
        }));
      });
      all.forEach(function (entry) {
        var t = entry.t;
        /* Full-map catalog (2026-12-12, owner ruling): every topic's
           name, question, branch and poles in map order, published
           for the discussion prompts' full-map appendix. Compact by
           design — no glyphs, layout, samples or ratings. */
        if (t.id) topicCatalog.push({
          id: t.id,
          name: t.name || t.id,
          question: t.question || (t.hovertip && t.hovertip.issue) || "",
          branch: entry.branch,
          type: t.type || "",
          widget: t.widget || "",
          poles: (t.poles || []).map(function (pl) { return { key: pl.key, label: pl.label || pl.key }; }),
          giveLabel: t.give_label || "",
          receiveLabel: t.receive_label || ""
        });
        var wc = widgetConfig(t);
        if (wc) widgets[t.id] = wc;
        /* Role labels (2026-12-02, FIX 2): give_receive topics carry
           their own give/receive labels (e.g. Flogging "flogs" /
           "is flogged") but widgetConfig returns null for them, so they
           never reach window.SX.SX_SKIN_WIDGETS and sxWidgetConfig falls back
           to generic "give"/"receive". Publish them here so
           sxSyncRoleLabels can merge them into the We role-label map. */
        if (t.type === "give_receive" && t.give_label && t.receive_label && t.id) roleLabels[t.id] = [t.give_label, t.receive_label];
        if (t.glyph) {
          var gEntry = t.glyphLabel ? { glyph: t.glyph, label: t.glyphLabel } : t.glyph;
          topicGlyphs[cat.name + "\0" + t.name] = gEntry;
          if (t.label && t.label !== t.name) topicGlyphs[cat.name + "\0" + t.label] = gEntry;
          if (t.id) topicGlyphs[t.id] = gEntry;
        }
        /* Topics without an authored hovertip still get one from
           their question (owner report, 2026-11-30: e.g. Quest's
           "Simulationist detail" showed only the "does not yet have
           authored About text" placeholder; hundreds of topics
           across the skins have a question but no hovertip field). */
        var descText = t.hovertip ? formatHovertip(t) : "";
        if (descText) desc[t.name] = descText;
        else if (t.question) desc[t.name] = t.question;
        /* Widget approachability: per-pole hovertip lines ("Label — text"),
           keyed by topic id then pole key; the placard attaches them to the
           readout spans (seam A) and the canvas hover hit-test (seam B). */
        if (t.hovertip && t.hovertip.poles) {
          var lines = {};
          var topicPoles = t.poles || [];
          (t.hovertip.poles || []).forEach(function (p, i) {
            /* Hovertip pole entries carry {label, text} only — the key
               lives on the topic's own poles[i] (same order). */
            var k = (topicPoles[i] && topicPoles[i].key) || p.key;
            if (k) lines[k] = p.label + " — " + p.text;
          });
          poleLines[t.id] = lines;
        }
        if (t.meter) meterTopics[t.id] = t.meter;
        /* Community + popularity (vanilla skins): per-topic communities
           and Polis popularity scores live on the skin topic objects.
           Published as registries keyed by topic id for the placard. */
        if (t.communities && t.communities.length) communities[t.id] = t.communities;
        if (t.popularity) popularity[t.id] = t.popularity;
        if (t.poleReading) readings[t.id] = { reading: t.poleReading, enemies: t.poleEnemies || [] };
        /* Research backing (Polis Scribe wiring, 2026-11-28): per-topic
           reasons/statistics from the skin topic's `research` field
           ({poleKey: {reasons, statistic, move}}). The Scribe reads it
           to ground each stance's reasons in the prompt; skins whose
           topics carry no research simply register nothing. */
        if (t.research) research[t.id] = t.research;
        count += 1;
      });
    });
    window.SX.SX_SKIN_WIDGETS = widgets;
    window.SX.SX_ROLE_LABELS = roleLabels;
    window.SX.SX_SKIN_DESCRIPTIONS = desc;
    window.SX.SX_POLE_LINES = poleLines;
    window.SX.SX_METER = { default: data.meter || null, topics: meterTopics };
    window.SX.SX_SKIN_COMMUNITIES = communities;
    window.SX.SX_SKIN_POPULARITY = popularity;
    window.SX.SX_POLE_READINGS = readings;
    window.SX.SX_TOPIC_RESEARCH = research;
    window.SX.SX_SKIN_TOPICS = topicCatalog;
    window.SX.SX_SKIN_TOPIC_GLYPHS = topicGlyphs;
    return count;
  }

  /* Widget approachability lookups. window.SX.SX_POLE_LINE_FOR returns one pole's
     "Label — text" line, or null. window.SX.SX_METER_FOR_TOPIC returns the topic's
     meter word, else its skin's default word, else null. */
  window.SX.SX_POLE_LINE_FOR = function (topicId, key) {
    var reg = window.SX.SX_POLE_LINES;
    if (reg && reg[topicId] && reg[topicId][key]) return reg[topicId][key];
    return null;
  };
  window.SX.SX_METER_FOR_TOPIC = function (topicId) {
    var m = window.SX.SX_METER;
    if (!m) return null;
    if (topicId && m.topics && m.topics[topicId]) return m.topics[topicId];
    return m.default || null;
  };

  /* Community + popularity lookups. window.SX.SX_COMMUNITIES_FOR_TOPIC returns
     the topic's community list, or null. window.SX.SX_POPULARITY_FOR_TOPIC
     returns the topic's popularity object, or null. Both read the
     registries registerWidgets builds from the active skin's topics. */
  window.SX.SX_COMMUNITIES_FOR_TOPIC = function (topicId) {
    var reg = window.SX.SX_SKIN_COMMUNITIES;
    if (reg && reg[topicId]) return reg[topicId];
    return null;
  };
  window.SX.SX_POPULARITY_FOR_TOPIC = function (topicId) {
    var reg = window.SX.SX_SKIN_POPULARITY;
    if (reg && reg[topicId]) return reg[topicId];
    return null;
  };

  /* Research lookup. window.SX.SX_RESEARCH_FOR_TOPIC returns the topic's
     research map ({poleKey: {reasons, statistic, move}}) from the
     skin JSON's topic `research` field, or null. The Scribe reads
     it to ground each stance's reasons and statistics in the
     prompt; a topic (or skin) without research returns null and
     the Scribe adds nothing. */
  window.SX.SX_RESEARCH_FOR_TOPIC = function (topicId) {
    var reg = window.SX.SX_TOPIC_RESEARCH;
    if (reg && reg[topicId]) return reg[topicId];
    return null;
  };

  /* Sexcapades fetch shared by restore and the failed-boot fallback.
     applySkin is the normal boot path and is the only category source.
     registerSexcapadesWidgets fills widgets, samples, scribe, and setter
     when that swap cannot run. It does not supply categories. */
  /* Fetch sexcapades.json (cached after the first load). Shared by the
     boot seam and the switch-back path. */
  function sexcapadesData() {
    if (cache["sexcapades"]) return Promise.resolve(cache["sexcapades"]);
    return fetch(SKIN_DIR + "sexcapades.json").then(function (r) {
      if (!r.ok) throw new Error("skin file not found: data/skins/sexcapades.json");
      return r.json();
    }).then(function (data) { cache["sexcapades"] = data; return data; });
  }

  function registerSexcapadesWidgets() {
    return sexcapadesData().then(function (data) {
      registerWidgets(data);
      setSamples(data.samples, "sexcapades");
      setScribe(data.scribe);
      setSceneSetter(data.sceneSetter);
    }).catch(function (err) {
      if (typeof console !== "undefined" && console.warn) console.warn("[FlexcapadesSkins] sexcapades.json not registered:", err);
    });
  }

  function restoreSexcapades() {
    bumpPaintGen();
    var cats = taxonomyCategories();
    cats.length = 0;
    var sexData = cache["sexcapades"];
    if (sexData && Array.isArray(sexData.categories)) {
      var merged = sexData.categories.map(mergedCategory);
      merged.forEach(function (c) { cats.push(c); });
    } else if (original) {
      JSON.parse(JSON.stringify(original)).forEach(function (c) { cats.push(c); });
    }
    /* The JSON round-trip above strips the non-enumerable toString the
       boot overlay attached to every topic object (and that mergedTopic
       attaches for vanilla skins): a bare topic object stringifies as
       "[object Object]". The outline, map, and match surfaces all
       coerce topic objects to strings (row labels, path lines, note
       captions, aria-labels), so without it every Hot List row reads
       "[object Object]" after a skin round-trip (1,143 occurrences:
       381 rows x label + path line + note caption, plus thousands
       more in aria-labels/titles). Re-attach the same name coercion
       to every topic object in the restored tree — flat list,
       subcategory lists, and parent lists (the JSON clone duplicates
       shared references, so walk all three; the Set skips repeats). */
    var sxRestoredTopics = new Set();
    function sxReattachTopicToString(list) {
      (list || []).forEach(function (t) {
        if (!t || typeof t !== "object" || sxRestoredTopics.has(t)) return;
        sxRestoredTopics.add(t);
        window.SX.sxAttachTopicToString(t);
      });
    }
    cats.forEach(function (c) {
      sxReattachTopicToString(c.topics);
      sxReattachTopicToString(c.parentTopics);
      (c.subcategories || []).forEach(function (sub) { sxReattachTopicToString(sub.topics); });
    });
    window.SX.SX_SKIN_WIDGETS = {};
    window.SX.SX_SKIN_DESCRIPTIONS = {};
    window.SX.SX_SKIN_TOPIC_COUNT = SEXCAPADES_TOPIC_COUNT;
    window.SX.SX_ACTIVE_SKIN = "sexcapades";
    window.SX.SX_SKIN_PREFIX = "sex";
    setManifestForSkin("sexcapades");
    activeSkin = "sexcapades";
    setAboutDescription("Sex.Capades.IO", null);
    /* Re-register widgets from the cached sexcapades.json. Synchronous
       when the file is already cached, async otherwise. registerWidgets
       replaces the placeholder topic count. */
    if (cache["sexcapades"]) { registerWidgets(cache["sexcapades"]); setSamples(cache["sexcapades"].samples); setScribe(cache["sexcapades"].scribe); setSceneSetter(cache["sexcapades"].sceneSetter); }
    else registerSexcapadesWidgets();
    /* Re-register the Sexcapades category names in the solver's
       expanded-branch set (same reason as in applySkin). */
    if (typeof window.SX.SX_SKIN_LAYOUT_SYNC === "function") window.SX.SX_SKIN_LAYOUT_SYNC();
  }

  function rerender() {
    var E = window.FlexcapadesEngine;
    if (E && E.Map) {
      E.Map.invalidateVault();
      var p = E.Map.render({ animate: false, forceRepaint: true });
      /* Re-fit the camera to the new map once the paint has landed — a
         plain render keeps the old zoom, which would leave the smaller
         Chem map tiny (or the restored Sexcapades map cropped). */
      return Promise.resolve(p).then(function () {
        if (typeof window.SX.SX_SKIN_REFIT === "function") window.SX.SX_SKIN_REFIT();
      });
    }
    return null;
  }

  /* Rebuild the open Hot List after a skin swap (2026-11-18, gate →
     Hot List defect): rerender() above repaints only the map, so a
     Hot List built at boot from the Sexcapades taxonomy — the
     #app/list boot route runs before this loader swaps the boot skin
     in — kept Sexcapades topics after the skin loaded. The bundle's
     window.SX.SX_REBUILD_OUTLINE hook (03d-outline.js) rebuilds the open
     dialog from the current taxonomy; a no-op when it is closed, and
     guarded here so an older bundle without the hook still loads
     skins fine. Called at the end of both loadSkin paths, after the
     layout apply, so the list rebuilds exactly once per swap. */
  function rebuildOutlineIfOpen() {
    try {
      if (typeof window.SX.SX_REBUILD_OUTLINE === "function") window.SX.SX_REBUILD_OUTLINE();
      /* The tick marks live in the header, not the topic rows, so they
         move even when the list itself is closed. */
      if (typeof window.SX.SX_SYNC_OUTLINE_LADDER === "function") window.SX.SX_SYNC_OUTLINE_LADDER();
    } catch (e) { /* the list keeps its pre-swap rows; the map is unaffected */ window.SX.sxErrLog("03-taxonomy-loader-layout:491", e); }
  }

  function setAboutDescription(displayName, aboutText) {
    /* Per-skin About description (2026-11-16): the skin JSON's `about`
       field holds the full description as the user reads it (name
       included). Render it with the name inside the .sx-brand span so
       setBrand keeps swapping the name on later switches; when a skin
       has no `about` field, restore the captured Sexcapades original
       (the static HTML copy — Sexcapades keeps its text unchanged). */
    var el = document.getElementById("appAboutDescription");
    if (!el) return;
    if (aboutOriginalHTML === null) aboutOriginalHTML = el.innerHTML;
    if (aboutText && typeof aboutText === "string") {
      var name = displayName || "";
      var tail = aboutText;
      if (name && tail.indexOf(name) === 0) tail = tail.slice(name.length);
      el.innerHTML = "";
      var span = document.createElement("span");
      span.className = "sx-brand";
      span.textContent = name;
      el.appendChild(span);
      el.appendChild(document.createTextNode(tail));
    } else if (aboutOriginalHTML) {
      el.innerHTML = aboutOriginalHTML;
    }
  }

  function setSamples(samples, skinId) {
    /* Per-skin archetypes and samples (2026-11-16): the skin JSON's
       `samples` section is the single source (the old inline
       __EMBEDDED_SAMPLE_PROFILES block is deleted from the entrypoints).
       Each entry carries a `kind` at the sample level — "archetype" or
       "sample" (Adam/Eve are samples; everything else is an archetype;
       entries with no kind default to archetype, so the fourteen
       vanilla skins need no kind field). The kind lives on the sample
       entry, NOT inside the import payload, so it never reaches the
       profile store. The object is mutated IN PLACE — never replaced —
       because 06d's Aw() caches the object on first use and reads keys
       from it at click time; replacing it would leave the cached
       promise pointing at the old set. Called under the same
       paint-generation bump as the taxonomy swap (the caller bumps
       first): the samples swap rides the same generation, so no second
       mid-paint swap can reintroduce the race the boot-race fix closed.
       A skin with no `samples` section leaves the menu empty — honest,
       not stale. Local samples (2026-11-18) merge in after the skin's
       own: only the ACTIVE skin's locals, so a Polis sample never shows
       on another skin. The rebuild reads the merged set, so locals show
       alongside the built-ins. */
    var target = window.SEXCAPADES_SAMPLE_PROFILES;
    if (!target || typeof target !== "object") { window.SEXCAPADES_SAMPLE_PROFILES = {}; target = window.SEXCAPADES_SAMPLE_PROFILES; }
    Object.keys(target).forEach(function (k) { delete target[k]; });
    var curSkin = skinId || currentSkinId();
    if (samples && typeof samples === "object") {
      Object.keys(samples).forEach(function (k) {
        var s = samples[k];
        if (s && typeof s === "object") {
          s.skin = s.skin || curSkin;
          if (s.payload && typeof s.payload === "object") {
            s.payload.skin = s.payload.skin || curSkin;
          }
        }
        target[k] = s;
      });
    }
    mergeLocalSamplesInto(target);
    rebuildSampleMenu(target);
    maybeLoadRosterFromHash();
  }

