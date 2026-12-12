/* Shared FlexCapades placard widget — ONE implementation, used by
   placard.html (single-topic address) and all.html (the widget
   library). Extracted from placard.html 2026-12-12; do not fork a
   second widget implementation in either page.

   Data flow (owner order 2026-12-12): whoever surfaces a widget
   supplies only the topic identity (skin + topic id) and the seeded
   values. The page itself populates the form — topic name, poles,
   question, hovertips, glyph — from the same-origin skin JSON the
   app itself uses (../hosted/data/skins/<skin>.json), in the app's
   exact wording. No pole or hovertip text is ever transcribed by
   the surfacing AI, and nothing is baked per page.

   Receipt grammar matches the paste-back: line topics write
   line@advocacy/line@receptivity, give/receive topics write
   give=/receive=, named-pole topics write pole@advocacy/
   pole@receptivity per pole (appetite weighted by leaning
   proximity to each pole). */
(function () {
"use strict";

/* The 27 skins (ids + display names only — topic data itself is
   always loaded same-origin from the skin JSON, never baked). */
var SKINS = [
  ["aesthcapades", "Aesthcapades"], ["biocapades", "Biocapades"],
  ["chemcapades", "Chemcapades"], ["dancecapades", "Dancecapades"],
  ["dharmacapades", "Dharmacapades"], ["discoursecapades", "DiscourseCapades"],
  ["expericapades", "Expericapades"], ["fastcapades", "Fastcapades"],
  ["flexcapades", "Flexcapades"], ["forescapades", "Forescapades"],
  ["linguacapades", "Linguacapades"], ["mattercapades", "Mattercapades"],
  ["metaindabacapades", "Meta-IndabaCapades"], ["nouscapades", "Nouscapades"],
  ["oikoscapades", "Oikos"], ["philoscapades", "Philoscapades"],
  ["poliscapades", "Poliscapades"], ["praxicapades", "Praxicapades"],
  ["quantacapades", "Quantacapades"], ["questcapades", "Questcapades"],
  ["sagecapades", "SageCapades"], ["sexcapades", "Sexcapades"],
  ["simulcapades", "Simulcapades"], ["techcapades", "Techcapades"],
  ["theoricapades", "Theoricapades"], ["tripcapades", "Trip"],
  ["vocapades", "Vocation"]
];

var skinCache = {};
function loadSkin(skin) {
  if (!skinCache[skin]) {
    skinCache[skin] = fetch("../hosted/data/skins/" + skin + ".json").then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  return skinCache[skin];
}

/* Every ratable topic on a skin, in map order: category topics and
   parent topics, then subcategory topics, recursively. Each entry
   carries its category path for catalogue search/display. */
function collectTopics(data) {
  var out = [], seen = {};
  function absorb(list, path) {
    (list || []).forEach(function (t) {
      if (!t || !t.id || seen[t.id]) return;
      seen[t.id] = true;
      out.push({ topic: t, category: path });
    });
  }
  function walkCat(cat, path) {
    var here = path ? path + " / " + (cat.name || "") : (cat.name || "");
    absorb(cat.parentTopics, here);
    absorb(cat.topics, here);
    (cat.subcategories || []).forEach(function (sub) { walkCat(sub, here); });
  }
  ((data && data.categories) || []).forEach(function (cat) { walkCat(cat, ""); });
  return out;
}

function findTopic(data, topicId) {
  var entries = collectTopics(data);
  for (var i = 0; i < entries.length; i++) {
    if (entries[i].topic.id === topicId) return entries[i].topic;
  }
  return null;
}

/* Poles for the form, populated from the topic record itself:
   named-pole topics carry their poles; activity topics are
   give/receive, labelled by the topic's own give/receive labels
   where it has them. */
function topicPoles(topic) {
  if (Array.isArray(topic.poles) && topic.poles.length) return topic.poles;
  return [
    { key: "give", label: topic.give_label || "Give" },
    { key: "receive", label: topic.receive_label || "Receive" }
  ];
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
var COLORS = ["#f87171", "#fbbf24", "#4ade80", "#63c2c8", "#c9a8e8", "#f0a35e", "#7fd4c1", "#e06f6a", "#d7bd55", "#9db4b8"];

var TEMPLATE =
'<div class="pw-head"><div class="pw-heading">' +
'<div aria-label="Topic marker" class="pw-toggle" role="radiogroup">' +
'<button aria-checked="false" data-mark="favorite" role="radio" type="button" data-tip-name="Champion" data-tip-def="Champion — a position I stand for fully and would defend. My strongest stance on this question." data-tip-color="#d7bd55"><b aria-hidden="true">★</b><span>Champion</span></button>' +
'<button aria-checked="true" data-mark="neutral" role="radio" type="button"><b aria-hidden="true">●</b><span>Neutral</span></button>' +
'<button aria-checked="false" data-mark="notinterested" role="radio" type="button" data-tip-name="No stake" data-tip-def="No stake — this question doesn\'t matter to me. Not a rejection (that\'s a red line), just no position here. Hidden, but it doesn\'t close the branch."><b aria-hidden="true">○</b><span>No stake</span></button>' +
'<button aria-checked="false" data-mark="limit" role="radio" type="button" data-tip-name="Red line" data-tip-def="Red line — a position I will not accept, full stop. Marks this whole branch off the table, not just this topic." data-tip-color="#e06f6a"><b aria-hidden="true">×</b><span>Red line</span></button>' +
'</div>' +
'<div aria-label="Topic experience markers" class="pw-flags">' +
'<button aria-pressed="false" data-flag="fantasy" type="button" data-tip-name="In principle only" data-tip-def="In principle only — an idea I entertain in my head, not a stance I\'d act on or live by. Kept out of practical plans." data-tip-color="#63c2c8"><b aria-hidden="true">☁</b><span>In principle only</span></button>' +
'<button aria-pressed="false" data-flag="tried" type="button" data-tip-name="Lived it" data-tip-def="Lived it — I\'ve actually lived by this position, or been in the situation it describes. Tested in practice, not just theoretical."><b aria-hidden="true">✓</b><span>Lived it</span></button>' +
'</div>' +
'<strong class="pw-title"><span data-pw="title"></span><span data-pw="glyph"></span></strong>' +
'</div>' +
'<button aria-label="Close topic details" class="pw-close" type="button">×</button>' +
'</div>' +
'<p class="pw-dim-hint" data-pw="hint"></p>' +
'<div class="pw-poles" data-pw="poles"></div>' +
'<div class="pw-xs" data-dir="advocacy"><div class="pw-xs-head"><span class="pw-xs-name"><span class="pw-xs-dot"></span><span data-pw="adv-name">Advocacy</span></span><span class="pw-xs-vals"></span></div><div class="pw-xs-stage"><div class="pw-xs-arm"><div class="rail"></div></div><div class="pw-xs-track"><div class="pw-xs-mid"></div><div class="pw-xs-puck" tabindex="0" role="slider" aria-valuemin="-100" aria-valuemax="100" aria-label="Advocacy leaning and appetite"></div></div><div class="pw-xs-bubble"></div><div class="pw-xs-scale"></div></div></div>' +
'<div class="pw-xs" data-dir="receptivity"><div class="pw-xs-head"><span class="pw-xs-name"><span class="pw-xs-dot"></span><span data-pw="rec-name">Receptivity</span></span><span class="pw-xs-vals"></span></div><div class="pw-xs-stage"><div class="pw-xs-arm"><div class="rail"></div></div><div class="pw-xs-track"><div class="pw-xs-mid"></div><div class="pw-xs-puck" tabindex="0" role="slider" aria-valuemin="-100" aria-valuemax="100" aria-label="Receptivity leaning and appetite"></div></div><div class="pw-xs-bubble"></div><div class="pw-xs-scale"></div></div></div>' +
'<label class="pw-note-field"><span>Your note</span><textarea maxlength="255" title="Notes are limited to 255 characters" placeholder="Add a note for this topic…"></textarea></label>' +
'<label class="pw-note-share"><input type="checkbox"> <span>Share notes on this topic</span><small>Unchecked by default (private on this device). Check to allow Scribe and shared profiles to read every note on this topic. A note already shared can\'t be unshared from copies already sent.</small></label>' +
'<p class="pw-description" data-pw="desc"></p>' +
'<pre class="pw-receipt" data-pw="receipt"></pre>' +
'<div class="pw-tip" data-pw="tip" hidden><span class="pw-tip-name" data-pw="tip-name"></span><span class="pw-tip-def" data-pw="tip-def"></span></div>';

/* Mount one topic's widget into `container`.
   opts: { skin, topicId, topic (pre-loaded record, optional),
           adv, rec, advApp, recApp (seeded leanings/appetites),
           onError(message), onReady(topic) }
   Returns a promise resolving to the topic record. */
function mount(container, opts) {
  opts = opts || {};
  var skin = String(opts.skin || "questcapades").toLowerCase();
  var topicId = opts.topicId || (opts.topic && opts.topic.id) || "";
  function num(v, fallback) {
    v = parseFloat(v);
    return isNaN(v) ? fallback : Math.max(-100, Math.min(100, Math.round(v)));
  }
  var state = { advocacy: num(opts.adv, 0), receptivity: num(opts.rec, 0) };
  state.advIntensity = num(opts.advApp, state.advocacy);
  state.recIntensity = num(opts.recApp, state.receptivity);
  container.innerHTML = "";
  function fail(msg) {
    container.innerHTML = '<p class="pw-error"></p>';
    container.firstChild.textContent = msg;
    if (opts.onError) opts.onError(msg);
    return null;
  }
  if (!/^[a-z]+capades$/.test(skin) || !topicId) {
    return Promise.resolve(fail("This widget needs a skin and topic, e.g. all.html?adv=-60&rec=5#questcapades/xqu0076"));
  }
  var ready = opts.topic ? Promise.resolve(opts.topic)
    : loadSkin(skin).then(function (data) { return findTopic(data, topicId); });
  return ready.then(function (topic) {
    if (!topic) return fail("Topic " + topicId + " was not found on the " + skin + " map.");
    render(container, topic, topicId, state);
    if (opts.onReady) opts.onReady(topic);
    return topic;
  }).catch(function () {
    return fail("Could not load the " + skin + " map data for this widget.");
  });
}

function render(container, topic, topicId, state) {
  var poles = topicPoles(topic);
  var isLine = topic.widget === "trilinear-line" || topic.archetype === "line";
  var isGiveReceive = !isLine && poles.length === 2 && poles[0].key === "give" && poles[1].key === "receive";
  var root = document.createElement("div");
  root.className = "pw";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", topic.name);
  root.innerHTML = TEMPLATE;
  container.innerHTML = "";
  container.appendChild(root);
  function $(name) { return root.querySelector('[data-pw="' + name + '"]'); }
  $("title").textContent = topic.name;
  if (topic.glyph) {
    $("glyph").innerHTML = '<svg class="pw-title-icon" viewBox="0 0 48 48" aria-hidden="true"><circle class="icon-ring-outline" cx="24" cy="24" r="23.5"></circle><circle class="icon-disc" cx="24" cy="24" r="22"></circle><circle class="icon-ring-outline" cx="24" cy="24" r="20.5"></circle><svg viewBox="0 0 24 24" width="29.76" height="29.76" x="9.12" y="9.12" overflow="visible"><path class="icon-glyph" d="' + esc(topic.glyph) + '"></path></svg></svg>';
  }
  $("hint").innerHTML = isGiveReceive
    ? "● <b>Give</b> = how much you want to give it · ○ <b>Receive</b> = how much you want to receive it"
    : "● <b>Adv</b> = how much you advocate it · ○ <b>Rec</b> = how receptive you are to it";
  if (isGiveReceive) {
    $("adv-name").textContent = "Give";
    $("rec-name").textContent = "Receive";
  }
  var tipPoles = (topic.hovertip && topic.hovertip.poles) || [];
  $("poles").innerHTML = poles.map(function (p, i) {
    var tip = tipPoles[i] || {};
    return '<span class="pw-pole" tabindex="0" style="color:' + COLORS[i % COLORS.length] + '" data-tip-name="' + esc(p.label || p.key) + '" data-tip-def="' + esc(tip.text || "") + '" data-tip-color="' + COLORS[i % COLORS.length] + '">' + esc(p.label || p.key) + "</span>";
  }).join("");
  var question = topic.question || (topic.hovertip && topic.hovertip.issue) || "";
  var desc = [question].concat(poles.map(function (p, i) {
    var t = tipPoles[i];
    return t && t.text ? (p.label || p.key) + " — " + t.text : "";
  }).filter(Boolean));
  $("desc").textContent = desc.join("\n");

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function crossColor(app) {
    var n = Math.min(1, Math.abs(app) / 100);
    var a = [215, 189, 85], b = app > 0 ? [61, 168, 116] : [189, 79, 81];
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * n) + "," + Math.round(a[1] + (b[1] - a[1]) * n) + "," + Math.round(a[2] + (b[2] - a[2]) * n) + ")";
  }
  var INSET = 38, sliders = {};
  function poleAt(lean) {
    if (poles.length === 1) return poles[0].label || poles[0].key;
    var pos = (clamp(lean, -100, 100) + 100) / 200 * (poles.length - 1);
    return poles[Math.round(pos)].label || poles[Math.round(pos)].key;
  }
  function makeSlider(dir, leanKey, appKey) {
    var el = root.querySelector('.pw-xs[data-dir="' + dir + '"]');
    var stage = el.querySelector(".pw-xs-stage"), track = el.querySelector(".pw-xs-track"),
        puck = el.querySelector(".pw-xs-puck"), arm = el.querySelector(".pw-xs-arm"),
        bubble = el.querySelector(".pw-xs-bubble"), vals = el.querySelector(".pw-xs-vals");
    [-100, -50, 0, 50, 100].forEach(function (t) {
      var d = document.createElement("div");
      d.className = "pw-xs-tick" + (t === 0 ? " zero" : "");
      d.dataset.tick = t;
      d.innerHTML = "<span>" + (t > 0 ? "+" + t : t) + "</span>";
      arm.appendChild(d);
    });
    var labels = document.createElement("div");
    labels.className = "pw-xs-arm-labels";
    labels.innerHTML = '<span class="up">Appetite</span><span class="down">Aversion</span>';
    arm.appendChild(labels);
    var drag = null;
    function armInner() { return Math.max(40, (arm.clientHeight || 192) - 32); }
    function renderSlider() {
      var lean = state[leanKey], app = state[appKey];
      var pct = (clamp(lean, -100, 100) + 100) / 2;
      puck.style.left = pct + "%";
      el.style.setProperty("--dir-color", crossColor(app));
      var stageW = stage.clientWidth || 0, stageH = stage.clientHeight || 54;
      var puckX = INSET + (pct / 100) * Math.max(40, stageW - INSET * 2);
      arm.style.left = puckX + "px";
      var inner = armInner(), pad = 16;
      arm.querySelectorAll(".pw-xs-tick").forEach(function (tk) {
        var t = parseInt(tk.dataset.tick, 10);
        tk.style.top = (pad + (1 - (t + 100) / 200) * inner) + "px";
      });
      var dragging = el.classList.contains("dragging");
      var dy = dragging ? (drag && drag.armEngaged ? -app * (inner / 200) : 0)
        : (el.classList.contains("arm-open") ? -app * (inner / 200) : 0);
      puck.style.setProperty("--puck-dy", dy + "px");
      bubble.innerHTML = (app > 0 ? "+" : "") + Math.round(app) + " <small>" + (app === 0 ? "neutral" : app > 0 ? "appetite" : "aversion") + "</small>";
      bubble.style.left = puckX + "px";
      bubble.style.top = (stageH / 2 + dy) + "px";
      bubble.style.transform = puckX > stageW - 130 ? "translate(calc(-100% - 26px),-50%)" : "translate(26px,-50%)";
      vals.innerHTML = "Leaning <b>" + Math.round(lean) + '</b> · Appetite <b class="' + (app < 0 ? "neg" : "") + '">' + (app > 0 ? "+" : "") + Math.round(app) + "</b>";
      puck.setAttribute("aria-valuenow", String(Math.round(lean)));
      puck.setAttribute("aria-valuetext", "toward " + poleAt(lean) + ", appetite " + (app > 0 ? "+" : "") + Math.round(app));
    }
    function commit(lean, app) {
      state[leanKey] = clamp(Math.round(lean), -100, 100);
      state[appKey] = clamp(Math.round(app), -100, 100);
      renderSlider();
      renderReceipt();
    }
    function start(e) {
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, startApp: state[appKey], armEngaged: false, rect: track.getBoundingClientRect() };
      el.classList.add("dragging");
      try { if (e.target && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } catch (err) {}
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerup", end, true);
      window.addEventListener("pointercancel", end, true);
      move(e);
      if (e.preventDefault) e.preventDefault();
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.armEngaged && Math.abs(e.clientY - drag.startY) > 10) drag.armEngaged = true;
      var app = drag.armEngaged ? clamp(drag.startApp + (drag.startY - e.clientY) * (200 / armInner()), -100, 100) : drag.startApp;
      var pct = clamp(((e.clientX - drag.rect.left) / drag.rect.width) * 100, 0, 100);
      commit(pct * 2 - 100, app);
    }
    function end(e) {
      if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      drag = null;
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
      el.classList.remove("dragging");
      renderSlider();
    }
    puck.addEventListener("pointerdown", start);
    track.addEventListener("pointerdown", function (e) { if (e.target === puck) return; start(e); });
    puck.addEventListener("lostpointercapture", function () { if (drag) end({ pointerId: drag.id }); });
    el.addEventListener("touchmove", function (e) { if (drag && e.preventDefault) e.preventDefault(); }, { passive: false });
    puck.addEventListener("mouseenter", function () { el.classList.add("arm-open"); renderSlider(); });
    puck.addEventListener("mouseleave", function () { el.classList.remove("arm-open"); renderSlider(); });
    puck.addEventListener("focus", function () { el.classList.add("arm-open"); renderSlider(); });
    puck.addEventListener("blur", function () { el.classList.remove("arm-open"); renderSlider(); });
    puck.addEventListener("wheel", function (e) {
      e.preventDefault(); e.stopPropagation();
      var step = (e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 1 : 5);
      el.classList.add("dragging");
      commit(state[leanKey], state[appKey] + step);
      clearTimeout(puck._wt);
      puck._wt = setTimeout(function () { el.classList.remove("dragging"); renderSlider(); }, 450);
    }, { passive: false });
    puck.addEventListener("keydown", function (e) {
      var lean = state[leanKey], app = state[appKey], handled = true;
      if (e.key === "ArrowRight") lean += 4;
      else if (e.key === "ArrowLeft") lean -= 4;
      else if (e.key === "ArrowUp") { app += 4; el.classList.add("dragging"); }
      else if (e.key === "ArrowDown") { app -= 4; el.classList.add("dragging"); }
      else handled = false;
      if (handled) {
        e.preventDefault();
        commit(lean, app);
        clearTimeout(puck._wt);
        puck._wt = setTimeout(function () { el.classList.remove("dragging"); renderSlider(); }, 450);
      }
    });
    sliders[dir] = { render: renderSlider };
    renderSlider();
  }
  function flankAssignments(lean, app, flank) {
    if (isLine) return ["line@" + flank + "=" + lean];
    if (isGiveReceive) return [(flank === "advocacy" ? "give" : "receive") + "=" + lean];
    return poles.map(function (p, i) {
      var at = poles.length === 1 ? 0 : -100 + 200 * i / (poles.length - 1);
      var span = poles.length === 1 ? 200 : 200 / (poles.length - 1);
      var w = Math.max(0, 1 - Math.abs(lean - at) / span);
      return p.key + "@" + flank + "=" + Math.round(app * w);
    });
  }
  function renderReceipt() {
    var parts = flankAssignments(state.advocacy, state.advIntensity, "advocacy")
      .concat(flankAssignments(state.receptivity, state.recIntensity, "receptivity"));
    $("receipt").textContent = "<<<PREDICTED_RATINGS_START>>>\n" + topicId + " | " + parts.join(", ") + " | confirmed on widget by hand\n<<<PREDICTED_RATINGS_END>>>";
  }
  makeSlider("advocacy", "advocacy", "advIntensity");
  makeSlider("receptivity", "receptivity", "recIntensity");
  renderReceipt();
  window.addEventListener("resize", function () {
    Object.keys(sliders).forEach(function (k) { sliders[k].render(); });
  });
  root.querySelectorAll(".pw-toggle button").forEach(function (b) {
    b.addEventListener("click", function () {
      root.querySelectorAll(".pw-toggle button").forEach(function (x) { x.setAttribute("aria-checked", "false"); });
      b.setAttribute("aria-checked", "true");
    });
  });
  root.querySelectorAll(".pw-flags button").forEach(function (b) {
    b.addEventListener("click", function () {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
    });
  });
  var tip = $("tip"), tipName = $("tip-name"), tipDef = $("tip-def");
  root.querySelectorAll("[data-tip-name]").forEach(function (el) {
    function show() {
      tipName.textContent = el.getAttribute("data-tip-name");
      tipName.style.color = el.getAttribute("data-tip-color") || "";
      tipDef.textContent = el.getAttribute("data-tip-def");
      tip.hidden = false;
      tip.style.display = "grid";
      var r = el.getBoundingClientRect(), rr = root.getBoundingClientRect();
      var x = Math.min(Math.max(12, r.left - rr.left), Math.max(12, rr.width - 352));
      tip.style.left = x + "px";
      tip.style.top = (r.bottom - rr.top + 8) + "px";
    }
    function hide() { tip.hidden = true; tip.style.display = "none"; }
    el.addEventListener("mouseenter", show);
    el.addEventListener("mouseleave", hide);
    el.addEventListener("focus", show);
    el.addEventListener("blur", hide);
  });
}

window.SXPlacardWidget = {
  SKINS: SKINS,
  loadSkin: loadSkin,
  collectTopics: collectTopics,
  findTopic: findTopic,
  mount: mount
};
})();
