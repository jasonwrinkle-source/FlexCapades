/* Shared FlexCapades placard widget — THE canonical widget
   implementation (owner order 2026-12-15). This file, dumped on
   the widget library page, is the single source: all.html and
   placard.html load it directly, the Indaba intro embeds it, and
   the app (including Scene Sentinel) consumes these exact bytes
   inlined verbatim by app/data/build-bundle.py. Do not fork a
   second widget implementation in any host.

   Data flow (owner order 2026-12-12): whoever surfaces a widget
   supplies only the topic identity (skin + topic id) and the seeded
   values. The page itself populates the form — topic name, poles,
   question, hovertips, glyph — from the same-origin skin JSON the
   app itself uses (../hosted/data/skins/<skin>.json), in the app's
   exact wording. No pole or hovertip text is ever transcribed by
   the surfacing AI, and nothing is baked per page.

   Receipt grammar matches the paste-back (authoritative grammar,
   2026-12-12): line topics write line@advocacy/line@receptivity,
   single topics write this-appeals@advocacy/this-appeals@receptivity
   pole, labelled "this appeals"; a named sole pole keeps its key),
   give/receive topics write give=/receive=, named-pole topics
   write pole@advocacy/pole@receptivity per pole — and every form
   carries its appetites in the grammar, never in the reason text:
   appetite@advocacy/appetite@receptivity beside the flank
   assignments (appetite@give/appetite@receive on give/receive
   topics), because leaning and appetite are separate numbers.
   The receipt block and the numbers row are hidden from the user
   (settled form 2026-12-12); the receipt stays in the DOM and a
   Copy receipt button puts it on the clipboard for the chat flow.


   Declared-shape rendering (owner order 2026-12-12, "Leave it how
   it was in the damn skin"): the widget renders the shape the
   topic declares, mirroring the app placard dispatch — triangle
   (equilateral, centred; advocacy disc + receptivity ring pucks,
   pole corners in the app's triad colours; dragging a puck off
   the triangle and releasing resets that flank to unrated, the
   puck itself never leaves the triangle while dragging), the
   radar family (diamond/star/hexad/heptad/octad/nonad/decad), quad
   compass, per-pole sliders (linear/trilinear/quad), monopole
   and single sliders, and the cross-sliders for line and pair
   topics. A declaration this library cannot render faithfully
   shows an explicit notice instead of a wrong-shaped widget —
   never a silent mis-render. Pole order is the skin's own,
   unchanged.

   Seeds: adv/rec + advApp/recApp as before for line/pair topics.
   Polygon and per-pole shapes also accept advPoles/recPoles —
   "pole-key:value,pole-key:value" with each value -100..100 in
   the receipt's own assignment values (triangle: weights are
   |value| shares, intensity the signed sum; radar/compass/
   sliders: the pole values themselves). advApp/recApp then seed
   that flank's intensity/appetite directly. */
(function () {
"use strict";

/* The skins, grouped by cluster (ids, display names, cluster —
   topic data itself is always loaded same-origin from the skin
   JSON, never baked). */
var SKINS = [
  /* Action maps — give / receive */
  ["dancecapades", "Dancecapades", "Action maps — give / receive"], ["questcapades", "Questcapades", "Action maps — give / receive"],
  ["sexcapades", "Sexcapades", "Action maps — give / receive"],
  /* Science and math */
  ["chemcapades", "Chemcapades", "Science and math"], ["biocapades", "Biocapades", "Science and math"],
  ["quantacapades", "Quantacapades", "Science and math"], ["expericapades", "Expericapades", "Science and math"],
  ["simulcapades", "Simulcapades", "Science and math"], ["mattercapades", "Mattercapades", "Science and math"],
  ["praxicapades", "Praxicapades", "Science and math"], ["theoricapades", "Theoricapades", "Science and math"],
  /* Belief and ultimate questions */
  ["forescapades", "Forescapades", "Belief and ultimate questions"], ["dharmacapades", "Dharmacapades", "Belief and ultimate questions"],
  ["philoscapades", "Philoscapades", "Belief and ultimate questions"], ["nouscapades", "Nouscapades", "Belief and ultimate questions"],
  ["tripcapades", "Trip", "Belief and ultimate questions"], ["fastcapades", "Fastcapades", "Belief and ultimate questions"],
  /* Society, tech and dialogue */
  ["poliscapades", "Poliscapades", "Society, tech and dialogue"], ["techcapades", "Techcapades", "Society, tech and dialogue"],
  ["sagecapades", "SageCapades", "Society, tech and dialogue"], ["discoursecapades", "DiscourseCapades", "Society, tech and dialogue"],
  ["metaindabacapades", "Meta-IndabaCapades", "Society, tech and dialogue"], ["flexcapades", "Flexcapades", "Society, tech and dialogue"],
  /* Everyday life */
  ["aesthcapades", "Aesthcapades", "Everyday life"], ["linguacapades", "Linguacapades", "Everyday life"],
  ["vocapades", "Vocation", "Everyday life"], ["oikoscapades", "Oikos", "Everyday life"]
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

/* Reason quality (Jason, 2026-12-27): every reason in the pole tip
   carries a little inset — "§ Sourced" or "✎ Draft" — and tapping,
   hovering, or focusing the inset shows the source behind it.
   Honesty rule: a reason is Sourced only when a citation can
   actually be shown, either recorded on the reason itself
   (holder-voice: <url>) or in the skin's citation sidecar
   (../hosted/data/citations/<skin>.json, keyed by reason id, the
   same record the room's Sources panel reads). The skin data's
   source field alone never earns the label: thousands of reasons
   marked "research" have no stored citation yet, and those read
   Draft until one is recorded — authored-to-fit is a draft, never
   researched. Hypothesis classes (hypothesis, design-hypothesis,
   a design-hypothesis basis, unverified) are Draft outright and
   are never cited. While the sidecar loads the inset says
   "§ Source…"; if it cannot load it says "§ Source?" rather than
   guessing either way. */
var citationCache = {};
function loadCitations(skin) {
  if (!citationCache[skin]) {
    citationCache[skin] = fetch(
      "../hosted/data/citations/" + skin + ".json")
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (data) {
        return (data && data.citations) || {};
      });
  }
  return citationCache[skin];
}
/* Pure classification, exported for the Node suite.
   citationsState: "loaded" | "pending" | "unavailable".
   citation: the sidecar entry for this reason id, or null. */
function reasonQuality(reason, citation, citationsState) {
  var src = String((reason && reason.source) || "").trim();
  var basis = String((reason && reason.basis) || "").trim();
  var urlMatch = src.match(/https?:\/\/\S+/);
  var embeddedUrl = urlMatch ? urlMatch[0] : null;
  var cls = src.replace(/[:\s].*$/, "").toLowerCase();
  function draft(detail, url) {
    return { kind: "draft", label: "Draft", icon: "✎",
      detail: detail, citation: null, url: url || null };
  }
  if (/design hypothesis/i.test(basis) ||
      cls === "hypothesis" || cls === "design-hypothesis") {
    return draft("Draft — a design hypothesis, not researched " +
      "holder voice. No citation is claimed for it.");
  }
  if (cls === "unverified") {
    return draft("Draft — marked unverified in the skin data." +
      (embeddedUrl
        ? " A candidate source is recorded but not verified:"
        : " No stored citation."), embeddedUrl);
  }
  if (citation && citation.citation) {
    var lead = cls === "holder-voice" ||
        cls === "holder-voice-source"
      ? "Sourced — holder voice:"
      : cls === "source-informed-inference"
      ? "Sourced — inferred from sources, not a direct " +
        "holder quote:"
      : cls === "context-only"
      ? "Sourced for context — not holder voice for this pole:"
      : "Sourced — stored citation:";
    return { kind: "sourced", label: "Sourced", icon: "§",
      detail: lead, citation: String(citation.citation),
      url: citation.url || embeddedUrl || null };
  }
  if (embeddedUrl && (cls === "holder-voice" ||
      cls === "context-only")) {
    return { kind: "sourced", label: "Sourced", icon: "§",
      detail: cls === "context-only"
        ? "Sourced for context — not holder voice for this pole:"
        : "Sourced — holder voice, source recorded with " +
          "the reason:",
      citation: null, url: embeddedUrl };
  }
  if (citationsState === "pending") {
    return { kind: "checking", label: "Source…", icon: "§",
      detail: "Checking the stored citations for this map…",
      citation: null, url: null };
  }
  if (citationsState !== "loaded") {
    return { kind: "unavailable", label: "Source?", icon: "§",
      detail: "The citation record could not be loaded here, " +
        "so this reason's source cannot be shown. It is marked " +
        "“" + (src || "no source") + "” in the skin data — " +
        "not verified here.",
      citation: null, url: null };
  }
  if (cls === "research") {
    return draft("Draft — marked research in the skin data, " +
      "but no stored citation yet. Treat as unverified until " +
      "one is recorded.");
  }
  if (cls === "holder-voice-source" || cls === "holder-voice") {
    return draft("Draft — claimed holder voice, but no stored " +
      "citation yet. Treat as unverified until one is recorded.");
  }
  if (!src) {
    return draft("Draft — no source recorded for this reason.");
  }
  return draft("Draft — no stored citation; the recorded " +
    "source class “" + cls + "” is not a verified citation.");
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
   where it has them. A single/self topic has ONE pole — "this
   appeals" at the end of its line, lean toward it = more appeal,
   away = less (owner order 2026-12-12); give/receive poles must
   never be invented for it. */
function isSingleTopic(topic) {
  return topic.type === "single" || topic.widget === "monopole-slider" ||
    (Array.isArray(topic.poles) && topic.poles.length === 1);
}
function topicPoles(topic) {
  if (Array.isArray(topic.poles) && topic.poles.length) return topic.poles;
  if (isSingleTopic(topic)) return [{ key: "self", label: "this appeals" }];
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

/* Pole colours per declared shape, copied from the app widgets
   (03f1a/03f1b colour arrays; triad red/green/blue by pole order:
   pole 0 bottom-left, pole 1 apex, pole 2 bottom-right). */
var SHAPE_COLORS = {
  "triangle": ["#ef4444", "#22c55e", "#3b82f6"],
  "diamond": ["#22c55e", "#eab308", "#ef4444", "#3b82f6"],
  "quad-compass": ["#22c55e", "#eab308", "#ef4444", "#3b82f6"],
  "star-radar": ["#a855f7", "#06b6d4", "#f59e0b", "#ef4444", "#22c55e"],
  "hexad-radar": ["#22c55e", "#06b6d4", "#6366f1", "#ef4444", "#f97316", "#eab308"],
  "heptad-radar": ["#22c55e", "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f97316"],
  "octad-radar": ["#22c55e", "#10b981", "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f97316"],
  "nonad-radar": ["#22c55e", "#10b981", "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f97316", "#f59e0b"],
  "decad-radar": ["#22c55e", "#10b981", "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#f97316", "#f59e0b", "#14b8a6"]
};
var RADAR_SHAPES = ["diamond", "star-radar", "hexad-radar", "heptad-radar", "octad-radar", "nonad-radar", "decad-radar"];

/* Which library rendering a topic gets, from its own declaration —
   the same dispatch the app placard makes on topic.widget. */
function shapeOf(topic) {
  var w = (topic && topic.widget) || "";
  var n = (topic && Array.isArray(topic.poles)) ? topic.poles.length : 0;
  if (w === "triangle") return n === 3 ? "triangle" : "notice";
  if (RADAR_SHAPES.indexOf(w) >= 0) return n >= 3 ? w : "notice"; // 3-pole star-radar (Nous xno0008) renders as a 3-axis radar
  if (w === "quad-compass") return n === 4 ? w : "notice";
  if (w === "linear-sliders" || w === "trilinear-sliders" || w === "quad-sliders") {
    return n >= 2 ? "sliders" : "notice";
  }
  if (w === "monopole-slider") return n === 1 ? "single" : n > 1 ? "monopole" : "notice";
  if (w === "trilinear-line" || w === "xy-switchbox") return "cross";
  if (!w && topic && topic.type === "single") return "single";
  if (!w) return "cross";
  return "notice";
}

function isPolygonShape(shape) {
  return shape === "triangle" || shape === "quad-compass" || RADAR_SHAPES.indexOf(shape) >= 0;
}
function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* advPoles/recPoles seed: "pole-key:value,pole-key:value". */
function parsePoleSeeds(s) {
  if (!s) return null;
  var out = {}, any = false;
  String(s).split(",").forEach(function (part) {
    var m = /^\s*([^:=]+)[:=](-?\d+(?:\.\d+)?)\s*$/.exec(part);
    if (m) { out[m[1].trim()] = clampNum(parseFloat(m[2]), -100, 100); any = true; }
  });
  return any ? out : null;
}

/* Compass pole values from a point, the app's own derivation
   (sxCompassValuesFromPoint): quadrant shares of the intensity,
   residual folded into the largest so the four sum to it. */
function compassValues(u, v, intensity) {
  var I = clampNum(intensity, -100, 100);
  var vals = [
    Math.round((1 - u) * (1 - v) * I),
    Math.round(u * (1 - v) * I),
    Math.round(u * v * I),
    Math.round((1 - u) * v * I)
  ];
  var residual = Math.round(I) - (vals[0] + vals[1] + vals[2] + vals[3]);
  if (residual !== 0) {
    var maxIdx = 0;
    for (var k = 1; k < 4; k++) if (Math.abs(vals[k]) > Math.abs(vals[maxIdx])) maxIdx = k;
    vals[maxIdx] = clampNum(vals[maxIdx] + residual, -100, 100);
  }
  return vals;
}

/* Receipt assignments for one flank of a declared-shape topic, in
   the paste-back grammar (pole@advocacy / pole@receptivity, each
   -100..100). An unrated flank (triangle puck dragged off and
   reset) writes nothing. */
function shapeFlankAssignments(shape, poles, flank, st) {
  if (!st || st.rated === false) return [];
  var vals;
  if (shape === "triangle") {
    vals = st.vals.map(function (w) { return clampNum(Math.round(w * st.intensity), -100, 100); });
  } else if (RADAR_SHAPES.indexOf(shape) >= 0) {
    vals = st.vals.map(function (v) { return clampNum(Math.round(v / 100 * st.intensity), -100, 100); });
  } else if (shape === "quad-compass") {
    vals = compassValues(st.u, st.v, st.intensity);
  } else {
    vals = st.vals.map(function (v) { return clampNum(Math.round(v), -100, 100); });
  }
  var out = poles.map(function (p, i) { return p.key + "@" + flank + "=" + vals[i]; });
  /* The flank's intensity rides as its appetite assignment, the
     same grammar line/single receipts use (2026-12-12). */
  if (shape === "triangle" || shape === "quad-compass" || RADAR_SHAPES.indexOf(shape) >= 0) {
    out.push("appetite@" + flank + "=" + clampNum(Math.round(st.intensity), -100, 100));
  }
  return out;
}

/* Classic slider colouration (Jason 2026-12-19): red-yellow-
   green scale, same stops as the app sliders (sxInterestColor:
   curious yellow centre, green positive, red negative).
   frac -1..1; strength < 1 quiets the response (receptivity
   is subtler than advocacy). */
function interestColorAt(frac, strength) {
  var stops = { curious: [215, 189, 85], positive: [61, 168, 116],
                negative: [189, 79, 81] };
  var n = Math.min(1, Math.abs(frac)) * (strength == null ? 1 : strength);
  var a = frac > 0 ? stops.positive : stops.negative, c = stops.curious;
  return "rgb(" + Math.round(c[0] + (a[0] - c[0]) * n) + "," +
    Math.round(c[1] + (a[1] - c[1]) * n) + "," +
    Math.round(c[2] + (a[2] - c[2]) * n) + ")";
}

/* Single-pole cross slider geometry (Jason 2026-12-20, live
   Quest room, Music & ambience "this appeals"): the vertical
   is appeal (up = this appeals, down = less/aversion, missing
   = no position, never give/receive) and carries the appetite
   gradient, red at the bottom to green at the top; the
   horizontal is appetite (right) vs aversion (left), the same
   two numbers the receipt has always carried. Each puck sits
   at its own cross position and takes the gradient colour of
   its vertical position, live while dragging — filled disc
   advocacy at full strength, ring receptivity subtler, the
   three-pole widget's disc/ring grammar. Both puck centres
   ride the bar centreline (Jason 2026-12-25, superseding the
   base offset); the sticky flank selection decides which
   coincident puck a touch grabs. */
var SINGLE_CROSS = { basePx: 0, pxPerAppetite: 0.76 };
function singleCrossGeometry(dir, lean, appetite) {
  var app = clampNum(Number(appetite) || 0, -100, 100);
  var ln = clampNum(Number(lean) || 0, -100, 100);
  return {
    /* m102 (Jason 2026-12-25): both puck CENTRES ride the bar
       centreline, never tangent/offset; appetite is a separate
       number shown by colour/aria, it never pulls the puck off
       the track. Equal leanings align exactly. */
    xPx: 0,
    topPct: (100 - (ln + 100) / 2),
    color: interestColorAt(ln / 100, dir === "receptivity" ? 0.55 : 1)
  };
}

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
'<strong class="pw-title" data-pw="title-wrap" tabindex="0"><span data-pw="title"></span><span data-pw="glyph"></span></strong>' +
'</div>' +
'<button aria-label="Close topic details" class="pw-close" type="button">×</button>' +
'</div>' +
'<p class="pw-dim-hint" data-pw="hint"></p>' +
'<div class="pw-poles" data-pw="poles"></div>' +
'<div class="pw-flank-select" role="radiogroup" aria-label="Flank being edited">' +
'<button type="button" role="radio" data-flank-select="advocacy" aria-checked="true">● Advocacy</button>' +
'<button type="button" role="radio" data-flank-select="receptivity" aria-checked="false">○ Receptivity</button></div>' +
'<div class="pw-shape" data-pw="shape" hidden></div>' +
'<div class="pw-sliders">' +
'<div class="pw-xs" data-dir="advocacy"><div class="pw-xs-head"><span class="pw-xs-name"><span class="pw-xs-dot"></span><span data-pw="adv-name">Advocacy</span></span><span class="pw-xs-vals"></span></div><div class="pw-xs-stage"><div class="pw-xs-arm"><div class="rail"></div></div><div class="pw-xs-track"><div class="pw-xs-mid"></div><div class="pw-xs-puck" tabindex="0" role="slider" aria-valuemin="-100" aria-valuemax="100" aria-label="Advocacy: leaning along the line, appetite up and down"></div></div><div class="pw-xs-bubble"></div><div class="pw-xs-scale"></div></div></div>' +
'<div class="pw-xs" data-dir="receptivity"><div class="pw-xs-head"><span class="pw-xs-name"><span class="pw-xs-dot"></span><span data-pw="rec-name">Receptivity</span></span><span class="pw-xs-vals"></span></div><div class="pw-xs-stage"><div class="pw-xs-arm"><div class="rail"></div></div><div class="pw-xs-track"><div class="pw-xs-mid"></div><div class="pw-xs-puck" tabindex="0" role="slider" aria-valuemin="-100" aria-valuemax="100" aria-label="Receptivity: leaning along the line, appetite up and down"></div></div><div class="pw-xs-bubble"></div><div class="pw-xs-scale"></div></div></div>' +
'</div>' +
'<label class="pw-note-field"><span>Your note</span><textarea maxlength="255" title="Notes are limited to 255 characters" placeholder="Add a note for this topic…"></textarea></label>' +
'<label class="pw-note-share"><input type="checkbox"> <span>Share notes on this topic</span><small>Unchecked by default (private on this device). Check to allow Scribe and shared profiles to read every note on this topic. A note already shared can\'t be unshared from copies already sent.</small></label>' +
'<p class="pw-description" data-pw="desc"></p>' +
'<pre class="pw-receipt" data-pw="receipt" hidden></pre>' +
'<div class="pw-receipt-row"><button class="pw-copy-receipt" data-pw="copy-receipt" type="button">Copy receipt</button><span class="pw-copy-status" data-pw="copy-status" role="status" aria-live="polite"></span></div>' +
'<div class="pw-tip" data-pw="tip" hidden role="dialog"><span class="pw-tip-name" data-pw="tip-name"></span><button class="pw-tip-close" data-pw="tip-close" type="button" aria-label="Close pole reasons">\u00d7</button><span class="pw-tip-def" data-pw="tip-def"></span><div class="pw-tip-reasons-slot" data-pw="tip-reasons-slot"></div></div>';

/* Mount one topic's widget into `container`.
   opts: { skin, topicId, topic (pre-loaded record, optional),
           adv, rec, advApp, recApp (seeded leanings/appetites),
           advPoles, recPoles (seeded pole values, declared shapes),
           embed (host page owns the flow: no marks/note/receipt row),
           compact (row-sized: no title/hint, tighter stage),
           hideTitle (host already names the topic),
           onRelease(detail) (gesture settled: pointer up, key/wheel
           settle, shape drag end),
           adv/rec null (that flank is unrated: ghost puck at centre,
           omitted from the receipt until dragged; dragging a rated
           puck off either end and releasing unrates that flank),
           disabled (inert, dimmed; onChange never fires),
           flankLabels {advocacy, receptivity} (classic give/receive
           hosts), ghost {advocacy, receptivity} (provisional inferred
           overlay only; never receipt/onChange/profile data),
           getReasonState(reasonId, poleKey, flank) ->
           {selected, inferred, inferredIncluded, highlightState,
            current, earlier, flash},
           onReasonToggle({reasonId, poleKey, flank, text}) (pole-tip
           influential tagging; a tap sends nothing by itself),
           citations (optional preloaded citation-sidecar map for
           the reason-quality insets; otherwise fetched lazily
           for opts.skin on first pole-tip open),
           onChange(rawStance, detail), onError, onReady }
   onChange fires on every user change (never for the seed) with the
   raw stance in the app's house shape —
   { advocacy: {poleKey: value, ..., intensity},
     receptivity: {poleKey: value, ..., intensity} } —
   so a host page (the Indaba intro) records exactly what the
   widget shows. detail carries {adv, rec, advApp, recApp}.
   Returns a promise resolving to the topic record. */
function mount(container, opts) {
  opts = opts || {};
  var skin = String(opts.skin || "questcapades").toLowerCase();
  var topicId = opts.topicId || (opts.topic && opts.topic.id) || "";
  function num(v, fallback) {
    v = parseFloat(v);
    return isNaN(v) ? fallback : Math.max(-100, Math.min(100, Math.round(v)));
  }
  var state = { advocacy: num(opts.adv, 0), receptivity: num(opts.rec, 0),
                advRated: opts.adv !== null, recRated: opts.rec !== null };
  state.advIntensity = num(opts.advApp, state.advocacy);
  state.recIntensity = num(opts.recApp, state.receptivity);
  state.advAppSeed = opts.advApp == null || opts.advApp === "" ? null : num(opts.advApp, 0);
  state.recAppSeed = opts.recApp == null || opts.recApp === "" ? null : num(opts.recApp, 0);
  state.advPoles = parsePoleSeeds(opts.advPoles);
  state.recPoles = parsePoleSeeds(opts.recPoles);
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
    render(container, topic, topicId, state, opts);
    if (opts.onReady) opts.onReady(topic);
    return topic;
  }).catch(function () {
    return fail("Could not load the " + skin + " map data for this widget.");
  });
}

function render(container, topic, topicId, state, opts) {
  opts = opts || {};
  var shape = shapeOf(topic);
  var isCross = shape === "cross" || shape === "single";
  /* A single topic has no poles of its own; it is one appeal, not
     an invented give/receive pair. Its one pole is labelled
     "this appeals", and its receipt writes the human key
     this-appeals@advocacy / this-appeals@receptivity (stored
     pole key stays internal). */
  var poles = shape === "single"
    ? (Array.isArray(topic.poles) && topic.poles.length === 1
        ? topic.poles : [{ key: "self", label: "This Appeals" }])
    : topicPoles(topic);
  var isLine = topic.widget === "trilinear-line" || topic.archetype === "line";
  var isSingle = shape === "single";
  /* Canonical single-pole key: the app widget config collapses a
     type-single topic's keys to ["give"] (labelled "this
     appeals"), and that storage key must never leak into the
     receipt, the reason tip, or highlight matching as if the
     topic were give/receive (live rejection 2026-12-20: a
     highlight_reasons call naming pole_key=self was rejected
     because the phone expected "give"). A named monopole pole
     keeps its own key; self/give/receive all canonicalize to
     "self" here, receipted as this-appeals. */
  var singlePoleKey = isSingle
    ? (["self", "give", "receive"].indexOf(poles[0].key) >= 0
        ? "self" : poles[0].key)
    : null;
  var isGiveReceive = isCross && !isLine && !isSingle && poles.length === 2 && poles[0].key === "give" && poles[1].key === "receive";
  /* Pole colours mirror the app's sxPoleColor (03f1), the single
     source of truth: line topics wear the spectrum (red/amber/
     green, red/green for two poles); pair topics (xy-switchbox and
     give/receive) wear green/blue. Colouring cross topics by the
     generic COLORS position palette made Tactical Grid red here
     and green in the app hovertip (owner report 2026-12-12). */
  var poleColors = SHAPE_COLORS[shape] || (isLine
    ? (poles.length === 2 ? ["#f87171", "#4ade80"] : COLORS)
    : isSingle ? COLORS
    : ["#22c55e", "#3b82f6"]);
  function poleColor(i) { return poleColors[i % poleColors.length]; }
  var flankLabels = {
    advocacy: (opts.flankLabels && opts.flankLabels.advocacy) || "Advocacy",
    receptivity: (opts.flankLabels && opts.flankLabels.receptivity) || "Receptivity"
  };
  /* Provisional inferred ghost overlay (Dance inference,
     2026-12-17): a Steward proposal drawn beside the confirmed
     marker. It is display-only here — it never enters state,
     the receipt, onChange, comparisons, or a profile. The host
     room owns confirm/adjust/dismiss; only participant
     confirmation writes through the normal placement path. */
  function normalizeGhostFlank(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.poles && typeof raw.poles === "object") {
      var vals = poles.map(function (pole) {
        var v = Number(raw.poles[pole.key]);
        return Number.isFinite(v) ? Math.max(-100, Math.min(100, Math.round(v))) : null;
      });
      /* Single-pole alias (m110): the server may name the sole pole
         self/give or its own key while this widget canonicalizes it;
         a one-entry poles object is that sole pole either way. */
      if (poles.length === 1 && vals[0] === null) {
        var sole = Object.keys(raw.poles);
        if (sole.length === 1) {
          var sv = Number(raw.poles[sole[0]]);
          if (Number.isFinite(sv)) vals[0] = Math.max(-100, Math.min(100, Math.round(sv)));
        }
      }
      if (vals.some(function (v) { return v === null; })) return null;
      var intensity = Number(raw.intensity);
      var out = { poles: vals, intensity: Number.isFinite(intensity)
        ? Math.max(-300, Math.min(300, Math.round(intensity))) : 0 };
      /* Line payload (m110): single/cross draw from leaning+appetite,
         but a poles+intensity suggestion (the shape the MCP server
         accepted for monopole topics) carried neither, so the
         suggested puck never drew. Derive them: sole pole is the
         leaning; two poles lean by their difference; appetite is
         the intensity, or the leaning itself when none was sent
         (never an invented 100). Poles stay for shape drawing. */
      if (isSingle || isCross) {
        out.leaning = vals.length === 1 ? vals[0]
          : Math.max(-100, Math.min(100, Math.round((vals[1] - vals[0]) / 2)));
        out.appetite = Number.isFinite(intensity)
          ? Math.max(-100, Math.min(100, Math.round(intensity))) : out.leaning;
      }
      return out;
    }
    var leaning = Number(raw.leaning), appetite = Number(raw.appetite);
    if (!Number.isFinite(leaning) || !Number.isFinite(appetite)) return null;
    return {
      leaning: Math.max(-100, Math.min(100, Math.round(leaning))),
      appetite: Math.max(-100, Math.min(100, Math.round(appetite)))
    };
  }
  function normalizeGhost(raw) {
    if (!raw || typeof raw !== "object") return null;
    var out = {
      advocacy: normalizeGhostFlank(raw.advocacy || raw.give),
      receptivity: normalizeGhostFlank(raw.receptivity || raw.receive),
      label: String(raw.label || "Suggested rating — unconfirmed").slice(0, 120)
    };
    return out.advocacy || out.receptivity ? out : null;
  }
  var ghostState = normalizeGhost(opts.ghost);
  var shapeGhostDraw = null;
  var root = document.createElement("div");
  /* Settled form: every cross question except give/receive --
     line, pair (xy-switchbox) and single/self -- puts both pucks
     on ONE line (advocacy filled disc, receptivity ring), each
     keeping its own appetite arm centred on its puck, exactly as
     the app cross-slider renders it. Give/receive alone keeps two
     independent lines (no leaning, no tradeoff). Pair topics were
     missing here, so the library showed two stacked lines while
     the app showed one (owner report 2026-12-14, Indaba page). */
  root.className = "pw" + (isCross && !isGiveReceive ? " pw-one-line" : "") + (isSingle ? " pw-single pw-single-vertical" : "") + (opts.embed ? " pw-embed" : "") + (opts.compact ? " pw-compact" : "") + (opts.hideTitle ? " pw-hide-title" : "") + (opts.disabled ? " pw-disabled" : "");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", topic.name);
  /* Disabled (host console / no recording profile, Jason
     2026-12-19): only the rating controls are grayed and dead —
     pucks, intensity bar, sliders. Poles stay fully live: pulse,
     tap, and the reasons overlay work read-only. Never root.inert. */
  if (opts.disabled) root.setAttribute("aria-disabled", "true");
  root.innerHTML = TEMPLATE;
  container.innerHTML = "";
  container.appendChild(root);
  function $(name) { return root.querySelector('[data-pw="' + name + '"]'); }
  /* Sticky flank selection (Jason 2026-12-25, m99): explicit
     Advocacy/Receptivity selection stays put across every
     widget shape; only the selected flank's pucks/inputs
     respond to taps and drags, the other flank stays visible
     but locked. Touch proximity NEVER switches the selection
     (the old nearest-puck / alternate-on-coincident picks are
     gone). ONE selector only, the smaller centred form, on
     every shape (Jason 2026-12-25): the duplicate larger
     full-width selector and the radar stage's own second
     selector are both gone — the radar reads this same
     selection directly, so there is nothing to keep in sync
     but the redraw. */
  var selectedFlank = "advocacy";
  var shapeRedraw = null;
  function applyFlankSelection() {
    root.setAttribute("data-selected-flank", selectedFlank);
    root.querySelectorAll("[data-flank-select]").forEach(function (b) {
      b.setAttribute("aria-checked",
        b.getAttribute("data-flank-select") === selectedFlank ? "true" : "false");
    });
    root.querySelectorAll(".pw-xs[data-dir]").forEach(function (el) {
      var locked = el.getAttribute("data-dir") !== selectedFlank;
      el.classList.toggle("pw-flank-locked", locked);
      var puck = el.querySelector(".pw-xs-puck");
      if (puck) {
        puck.tabIndex = locked ? -1 : 0;
        puck.setAttribute("aria-disabled", locked ? "true" : "false");
      }
    });
    root.querySelectorAll(".pw-puck[data-flank],.pw-unipolar-puck[data-flank]").forEach(function (el) {
      var locked = el.getAttribute("data-flank") !== selectedFlank;
      el.classList.toggle("pw-flank-locked", locked);
      el.tabIndex = locked ? -1 : 0;
      el.setAttribute("aria-disabled", locked ? "true" : "false");
    });
    root.querySelectorAll("[data-intensity]").forEach(function (input) {
      input.disabled = input.getAttribute("data-intensity") !== selectedFlank;
    });
    root.querySelectorAll('input[type="range"][data-flank]').forEach(function (input) {
      input.disabled = input.getAttribute("data-flank") !== selectedFlank;
    });
  }
  function setSelectedFlank(flank) {
    if (flank !== "advocacy" && flank !== "receptivity") return;
    selectedFlank = flank;
    applyFlankSelection();
    /* Radar sync: the polygon stage has no selector of its
       own; it draws the selected flank's handles/emphasis
       from selectedFlank, so switching redraws it at once —
       the handles move to the newly selected flank without
       waiting for a drag. */
    if (shapeRedraw) shapeRedraw();
  }
  root.querySelectorAll("[data-flank-select]").forEach(function (b) {
    b.addEventListener("click", function () {
      setSelectedFlank(b.getAttribute("data-flank-select"));
    });
  });
  $("title").textContent = topic.name;
  if (topic.glyph) {
    $("glyph").innerHTML = '<svg class="pw-title-icon" viewBox="0 0 48 48" aria-hidden="true"><circle class="icon-ring-outline" cx="24" cy="24" r="23.5"></circle><circle class="icon-disc" cx="24" cy="24" r="22"></circle><circle class="icon-ring-outline" cx="24" cy="24" r="20.5"></circle><svg viewBox="0 0 24 24" width="29.76" height="29.76" x="9.12" y="9.12" overflow="visible"><path class="icon-glyph" d="' + esc(topic.glyph) + '"></path></svg></svg>';
  }
  /* Leaning vs appetite, kept visibly separate (2026-12-12:
     "how much do you like it, then how much do you like liking
     it" was muddy, worst on single-pole topics): along the line
     is the leaning — where you stand; up/down the arm is the
     appetite — how much you want it, a separate number. */
  $("hint").innerHTML = (shape === "triangle" || isPolygonShape(shape))
    ? "● <b>" + esc(flankLabels.advocacy) + "</b> · ○ <b>" + esc(flankLabels.receptivity) + "</b> — drag toward the poles each flank leans to; intensity below scales how strongly" + (shape === "triangle" ? "; drag a puck off the triangle and let go to reset it" : "")
    : shape === "triangle"
    ? "● <b>" + esc(flankLabels.advocacy) + "</b> disc · ○ <b>" + esc(flankLabels.receptivity) + "</b> ring — drag each puck toward the poles it leans to; drag a puck off the triangle and let go to reset it"
    : shape === "notice"
    ? "This topic declares a <b>" + esc(topic.widget || "unknown") + "</b> widget."
    : isSingle
    ? "● <b>" + esc(flankLabels.advocacy) + "</b> (filled) · ○ <b>" + esc(flankLabels.receptivity) + "</b> (ring) on one cross — <b>up the gradient: This Appeals</b> (down toward red = less appeal or aversion) · <b>sideways: appetite</b>, separate from appeal (right = appetite, left = aversion). Each puck moves on its own and takes the colour of its height; unrated stays unrated, drag a puck off the top or bottom and let go to unrate it."
    : isGiveReceive
    ? "Two <b>independent</b> appetites — <b>" + esc(poles[0].label || "Give") + "</b> and <b>" + esc(poles[1].label || "Receive") + "</b> do not trade off; both can be full. <b>Along each line:</b> how much that side appeals (right = more, left = less or aversion) · <b>pull a puck up/down:</b> its separate appetite arm"
    : "● <b>" + esc(flankLabels.advocacy) + "</b> (filled) · ○ <b>" + esc(flankLabels.receptivity) + "</b> (ring) — <b>along the line: leaning</b>, where you stand between the poles · <b>pull a puck up/down: appetite</b>, separate from leaning (up = appetite, down = aversion)";
  var baseHint = $("hint").innerHTML;
  function updateGhostHint() {
    $("hint").innerHTML = baseHint + (ghostState
      ? ' <span class="pw-ghost-legend">◐ dashed violet suggested rating = ' + esc(ghostState.label) +
        '; the solid marker is your confirmed position. The suggested rating changes nothing until you confirm it.</span>'
      : "");
  }
  updateGhostHint();
  root.querySelector('[data-flank-select="advocacy"]').textContent =
    "● " + (isGiveReceive ? (poles[0].label || "Give") : flankLabels.advocacy);
  root.querySelector('[data-flank-select="receptivity"]').textContent =
    "○ " + (isGiveReceive ? (poles[1].label || "Receive") : flankLabels.receptivity);
  if (isGiveReceive) {
    // Independent sliders labelled with the topic's own words
    // (granularity audit 2026-12-12): no leaning, no tradeoff.
    // State seeds keep their homes -- adv seed is the give value,
    // rec seed the receive value -- and the receipt grammar is
    // unchanged (give=/receive=, appetite@give/appetite@receive).
    $("adv-name").textContent = poles[0].label || "Give";
    $("rec-name").textContent = poles[1].label || "Receive";
    $("adv-name").style.color = poleColor(0);
    $("rec-name").style.color = poleColor(1);
    [["adv-name", poles[0]], ["rec-name", poles[1]]].forEach(function (pair) {
      var el = $(pair[0]); el.tabIndex = 0;
      el.setAttribute("data-tip-name", pair[1].label || pair[1].key);
      el.setAttribute("data-tip-def", "");
      el.setAttribute("data-tip-color", el.style.color);
      el.setAttribute("data-tip-pole", pair[1].key);
    });
  } else {
    $("adv-name").textContent = flankLabels.advocacy + " — leaning";
    $("rec-name").textContent = flankLabels.receptivity + " — leaning";
  }
  var tipPoles = (topic.hovertip && topic.hovertip.poles) || [];
  if (isSingle) {
    /* One pole at the end of the line: "this appeals" (a named
       monopole pole keeps its own label there). The far end is
       the same scale read the other way — less appeal — not a
       second pole and never give/receive. */
    var poleLabel = poles[0].label || poles[0].key;
    var endTip = ((tipPoles[0] && tipPoles[0].text) ? tipPoles[0].text + " " : "") +
      (singlePoleKey === "self" ? "" : poleLabel + " — ") +
      "Slide a puck up the gradient toward This Appeals for more appeal; down toward red for less or none. Filled disc = " + flankLabels.advocacy + ", ring = " + flankLabels.receptivity + "; sideways is appetite, separate from appeal. One reasons popover for this one pole.";
    /* One reasons popover per distinct pole (Jason 2026-12-19):
       single-pole topics get ONE "This Appeals", never three
       copies of the same pole. Less appeal is the same scale
       read downward, not a second pole, so it carries no tip. */
    $("poles").innerHTML =
      '<button type="button" class="pw-pole pw-single-appeals" style="color:' + COLORS[2] + '" data-tip-name="This Appeals" data-tip-def="' + esc(endTip) + '" data-tip-color="' + COLORS[2] + '" data-tip-pole="' + esc(singlePoleKey) + '">This Appeals</button>' +
      '<span class="pw-pole-less" aria-hidden="true">less appeal ↓</span>';
  } else if (isGiveReceive) {
    $("poles").innerHTML =
      '<button type="button" class="pw-pole pw-pole-less" data-tip-name="aversion" data-tip-def="Left end of each independent slider: aversion, or none. Each side is rated on its own — sliding one never moves the other.">aversion</button>' +
      '<button type="button" class="pw-pole" style="color:' + COLORS[2] + '" data-tip-name="appetite" data-tip-def="Right end of each independent slider: full appetite for that side. Both sides can sit at 100 at once.">appetite</button>';
  } else {
    $("poles").innerHTML = poles.map(function (p, i) {
      var tip = tipPoles[i] || {};
      return '<button type="button" class="pw-pole" style="color:' + poleColor(i) + '" data-tip-name="' + esc(p.label || p.key) + '" data-tip-def="' + esc(tip.text || "") + '" data-tip-color="' + poleColor(i) + '" data-tip-pole="' + esc(p.key) + '">' + esc(p.label || p.key) + "</button>";
    }).join("");
  }
  var question = topic.question || (topic.hovertip && topic.hovertip.issue) || "";
  if (question) {
    /* The question rides in the title's hovertip, not in a
       paragraph under the form (settled form). */
    var titleWrap = $("title-wrap");
    titleWrap.setAttribute("data-tip-name", topic.name);
    titleWrap.setAttribute("data-tip-def", question);
    titleWrap.setAttribute("aria-label", topic.name + " — " + question);
  }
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
  function crossLeft(xPx) {
    return "calc(50% " + (xPx < 0 ? "- " : "+ ") +
      Math.abs(xPx).toFixed(1) + "px)";
  }
  function poleAt(lean) {
    if (poles.length === 1) return poles[0].label || poles[0].key;
    var pos = (clamp(lean, -100, 100) + 100) / 200 * (poles.length - 1);
    return poles[Math.round(pos)].label || poles[Math.round(pos)].key;
  }
  function makeSlider(dir, leanKey, appKey, ratedKey) {
    var el = root.querySelector('.pw-xs[data-dir="' + dir + '"]');
    var stage = el.querySelector(".pw-xs-stage"), track = el.querySelector(".pw-xs-track"),
        puck = el.querySelector(".pw-xs-puck"), arm = el.querySelector(".pw-xs-arm"),
        bubble = el.querySelector(".pw-xs-bubble"), vals = el.querySelector(".pw-xs-vals");
    [-100, -50, 0, 50, 100].forEach(function (t) {
      var d = document.createElement("div");
      d.className = "pw-xs-tick" + (t === 0 ? " zero" : "");
      d.dataset.tick = t;
      d.setAttribute("aria-hidden", "true"); // tick marks only, no numeric labels (Jason 2026-12-19)
      arm.appendChild(d);
    });
    var ghostMove = document.createElement("div");
    ghostMove.className = "pw-xs-ghost-move";
    ghostMove.hidden = true;
    ghostMove.setAttribute("aria-hidden", "true");
    track.appendChild(ghostMove);
    var ghostPuck = document.createElement("div");
    ghostPuck.className = "pw-xs-ghost-puck";
    ghostPuck.hidden = true;
    ghostPuck.setAttribute("role", "img");
    track.appendChild(ghostPuck);
    var ghostAppetite = document.createElement("div");
    ghostAppetite.className = "pw-xs-ghost-appetite";
    ghostAppetite.hidden = true;
    ghostAppetite.setAttribute("aria-hidden", "true");
    arm.appendChild(ghostAppetite);
    var labels = document.createElement("div");
    labels.className = "pw-xs-arm-labels";
    labels.innerHTML = isSingle ? ""
      : '<span class="up">Appetite ↑</span><span class="down">Aversion ↓</span>';
    if (isSingle) puck.setAttribute("aria-orientation", "vertical");
    arm.appendChild(labels);
    var drag = null;
    /* Stable hover expansion, ported from the app cross-slider
       (03f3, 2026-12-12). The library arm used to open on puck
       mouseenter and close on mouseleave — but opening moves the
       puck up/down the arm by its appetite, off the cursor, so
       mouseleave closed it, the puck fell back under the cursor,
       mouseenter reopened it: flicker, worst with a strong
       appetite off-centre (reproduced headless 2026-12-12: 23
       open/close transitions under a near-still pointer). Now
       hover is tracked over the union of stage + expanded arm
       bounds with a short close grace, and a live drag pins it
       open. On a one-line form the two pucks share the stage, so
       opening one arm closes the other. */
    var hoverOpen = false, hoverCloseT = null, hoverWatching = false;
    function hoverBoundsContains(x, y) {
      var sr = stage.getBoundingClientRect();
      if (x >= sr.left - 6 && x <= sr.right + 6 && y >= sr.top - 6 && y <= sr.bottom + 6) return true;
      var armLeft = sr.left + (parseFloat(arm.style.left) || sr.width / 2) - 45;
      var cy = sr.top + sr.height / 2, armH = arm.clientHeight || 192;
      return x >= armLeft && x <= armLeft + 90 && y >= cy - armH / 2 - 6 && y <= cy + armH / 2 + 6;
    }
    function hoverWatch(e) {
      if (drag) return;
      if (hoverBoundsContains(e.clientX, e.clientY)) { if (hoverCloseT) { clearTimeout(hoverCloseT); hoverCloseT = null; } }
      else scheduleHoverClose();
    }
    function openHover() {
      if (hoverCloseT) { clearTimeout(hoverCloseT); hoverCloseT = null; }
      Object.keys(sliders).forEach(function (k) {
        if (k !== dir && sliders[k].closeHover) sliders[k].closeHover();
      });
      if (!hoverOpen) {
        hoverOpen = true;
        el.classList.add("arm-open");
        if (!hoverWatching) { hoverWatching = true; window.addEventListener("pointermove", hoverWatch, true); }
      }
      renderSlider();
    }
    function closeHover() {
      if (hoverCloseT) { clearTimeout(hoverCloseT); hoverCloseT = null; }
      if (hoverOpen) { hoverOpen = false; el.classList.remove("arm-open"); renderSlider(); }
      if (hoverWatching) { hoverWatching = false; window.removeEventListener("pointermove", hoverWatch, true); }
    }
    function scheduleHoverClose() {
      if (drag || hoverCloseT) return;
      hoverCloseT = setTimeout(function () { hoverCloseT = null; if (!drag) closeHover(); }, 160);
    }
    function hoverEnter(e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      openHover();
    }
    function armInner() { return Math.max(40, (arm.clientHeight || 192) - 32); }
    function renderSlider() {
      var lean = state[leanKey], app = state[appKey];
      var rated = state[ratedKey] !== false;
      el.classList.toggle("pw-xs-unrated", !rated);
      var pct = (clamp(lean, -100, 100) + 100) / 2;
      if (isSingle) {
        /* Single-pole cross slider (Jason 2026-12-20): up the
           gradient = This Appeals, down = less/aversion;
           sideways = appetite. Filled advocacy disc and ring
           receptivity sit at their own cross positions, base-
           offset either side of the vertical so neutral pucks
           never coincide, each taking the gradient colour of
           its height (disc full strength, ring subtler).
           Unrated puck stays ghosted at centre with no
           position and no colour claim. */
        var geo = singleCrossGeometry(dir, lean, app);
        puck.style.left = crossLeft(geo.xPx);
        puck.style.top = geo.topPct + "%";
        el.style.setProperty("--dir-color",
          rated ? geo.color : "#57534a");
        var sRect = stage.getBoundingClientRect(), pRect = puck.getBoundingClientRect();
        var puckY = sRect.height && pRect.height
          ? (pRect.top + pRect.height / 2 - sRect.top) : (stage.clientHeight || 260) * (100 - pct) / 100;
        arm.style.top = puckY + "px";
        arm.style.left = "50%";
        var armW = Math.max(80, (arm.clientWidth || 192) - 32);
        arm.querySelectorAll(".pw-xs-tick").forEach(function (tk) {
          var t = parseInt(tk.dataset.tick, 10);
          tk.style.left = (16 + (t + 100) / 200 * armW) + "px";
          tk.style.top = "";
        });
        var ghostS = ghostState && ghostState[dir];
        if (ghostS && Number.isFinite(ghostS.leaning)) {
          var gPct = (clamp(ghostS.leaning, -100, 100) + 100) / 2;
          var gGeo = singleCrossGeometry(dir, ghostS.leaning, ghostS.appetite);
          ghostPuck.hidden = false;
          ghostPuck.style.left = crossLeft(gGeo.xPx);
          ghostPuck.style.top = gGeo.topPct + "%";
          ghostPuck.style.transform = "translate(-50%,-50%)";
          ghostPuck.setAttribute("aria-label", (ghostState.label || "Suggested rating") +
            " for " + (dir === "advocacy" ? flankLabels.advocacy : flankLabels.receptivity) +
            ": provisional, unconfirmed" + (rated
              ? "; movement from your confirmed marker is shown by the violet line"
              : "; you have no confirmed position on this flank"));
          ghostAppetite.hidden = false;
          ghostAppetite.style.left = (16 + (clamp(ghostS.appetite, -100, 100) + 100) / 200 * armW) + "px";
          ghostAppetite.style.top = "";
          if (rated && Math.abs(gPct - pct) > 0.5) {
            ghostMove.hidden = false;
            ghostMove.style.top = Math.min(100 - pct, 100 - gPct) + "%";
            ghostMove.style.height = Math.abs(gPct - pct) + "%";
            ghostMove.style.left = "50%";
            ghostMove.style.width = "";
          } else ghostMove.hidden = true;
          el.classList.add("pw-xs-has-ghost");
          el.classList.toggle("pw-xs-ghost-unrated", !rated);
        } else {
          ghostPuck.hidden = true; ghostMove.hidden = true; ghostAppetite.hidden = true;
          el.classList.remove("pw-xs-has-ghost", "pw-xs-ghost-unrated");
        }
        bubble.textContent = app === 0 ? "neutral" : app > 0 ? "appetite" : "aversion";
        bubble.style.left = crossLeft(geo.xPx);
        bubble.style.top = puckY + "px";
        bubble.style.transform = geo.xPx > 40
          ? "translate(calc(-100% - 26px),-50%)" : "translate(26px,-50%)";
        vals.innerHTML = ""; // no numeric readouts (Jason 2026-12-19)
        puck.setAttribute("aria-valuenow", String(Math.round(lean)));
        puck.setAttribute("aria-valuetext", !rated
          ? "Unrated. Drag up the vertical track toward This Appeals to rate; drag sideways for appetite."
          : (lean > 0 ? "leaning toward This Appeals" : lean < 0 ? "leaning away from This Appeals (less appeal)" : "neutral on appeal") +
            "; appetite " + (app > 0 ? "toward appetite" : app < 0 ? "toward aversion" : "neutral") + " (separate sideways arm)");
        return;
      }
      puck.style.left = pct + "%";
      el.style.setProperty("--dir-color", crossColor(app));
      var stageW = stage.clientWidth || 0, stageH = stage.clientHeight || 54;
      var puckX = INSET + (pct / 100) * Math.max(40, stageW - INSET * 2);
      /* Anchor on the puck's live centre, viewport-clamped
         (owner report 2026-12-13: popup opened far from the
         puck when a stale stage width parked it). */
      var sr = stage.getBoundingClientRect(), pr = puck.getBoundingClientRect();
      if (sr.width && pr.width) {
        var half = (arm.offsetWidth || 78) / 2 + 4;
        puckX = Math.max(half, Math.min(window.innerWidth - half, pr.left + pr.width / 2)) - sr.left;
      }
      arm.style.left = puckX + "px";
      var inner = armInner(), pad = 16;
      arm.querySelectorAll(".pw-xs-tick").forEach(function (tk) {
        var t = parseInt(tk.dataset.tick, 10);
        tk.style.top = (pad + (1 - (t + 100) / 200) * inner) + "px";
      });
      var dragging = el.classList.contains("dragging");
      var dy = dragging ? (drag && drag.armEngaged ? -app * (inner / 200) : 0)
        : (el.classList.contains("arm-open") ? -app * (inner / 200) : 0);
      /* The puck stays on its track (owner order 2026-12-12): the
         appetite arm and bubble travel, the puck does not leave
         the track line during or after the drag. */
      puck.style.setProperty("--puck-dy", "0px");
      bubble.textContent = app === 0 ? "neutral" : app > 0 ? "appetite" : "aversion"; // word only, no number (owner 2026-12-12)
      bubble.style.left = puckX + "px";
      bubble.style.top = (stageH / 2 + dy) + "px";
      bubble.style.transform = puckX > stageW - 130 ? "translate(calc(-100% - 26px),-50%)" : "translate(26px,-50%)";
      var ghost = ghostState && ghostState[dir];
      if (ghost && Number.isFinite(ghost.leaning)) {
        var ghostPct = (clamp(ghost.leaning, -100, 100) + 100) / 2;
        ghostPuck.hidden = false;
        ghostPuck.style.left = ghostPct + "%";
        ghostPuck.style.transform = "translate(-50%, calc(-50% - " +
          Math.round(clamp(ghost.appetite, -100, 100) * 0.11) + "px))";
        ghostPuck.setAttribute("aria-label", (ghostState.label || "Suggested rating") +
          " for " + (dir === "advocacy" ? flankLabels.advocacy : flankLabels.receptivity) +
          ": provisional, unconfirmed" + (rated
            ? "; movement from your confirmed marker is shown by the violet line"
            : "; you have no confirmed position on this flank"));
        ghostAppetite.hidden = false;
        ghostAppetite.style.top = (pad + (1 - (clamp(ghost.appetite, -100, 100) + 100) / 200) * inner) + "px";
        if (rated && Math.abs(ghostPct - pct) > 0.5) {
          ghostMove.hidden = false;
          ghostMove.style.left = Math.min(pct, ghostPct) + "%";
          ghostMove.style.width = Math.abs(ghostPct - pct) + "%";
          ghostMove.classList.toggle("pw-xs-ghost-move--left", ghostPct < pct);
        } else ghostMove.hidden = true;
        el.classList.add("pw-xs-has-ghost");
        el.classList.toggle("pw-xs-ghost-unrated", !rated);
      } else {
        ghostPuck.hidden = true;
        ghostMove.hidden = true;
        ghostAppetite.hidden = true;
        el.classList.remove("pw-xs-has-ghost", "pw-xs-ghost-unrated");
      }
      vals.innerHTML = ""; // no numeric readouts (Jason 2026-12-19)
      puck.setAttribute("aria-valuenow", String(Math.round(lean)));
      puck.setAttribute("aria-valuetext", (isGiveReceive
        ? ((dir === "advocacy" ? (poles[0].label || "Give") : (poles[1].label || "Receive")) + (lean > 0 ? " toward appetite" : lean < 0 ? " toward aversion" : " neutral") + ", independent of the other side")
        : isSingle
        ? (lean > 0 ? "leaning toward this appeals" : lean < 0 ? "leaning away from this appeals (less appeal)" : "neutral on appeal")
        : "leaning toward " + poleAt(lean)) + "; appetite " + (app > 0 ? "toward appetite" : app < 0 ? "toward aversion" : "neutral") + " (separate up/down arm)");
      if (!rated) puck.setAttribute("aria-valuetext", "Unrated. Drag along the line to rate.");
    }
    function commit(lean, app) {
      state[ratedKey] = true;
      state[leanKey] = clamp(Math.round(lean), -100, 100);
      state[appKey] = clamp(Math.round(app), -100, 100);
      renderSlider();
      renderReceipt();
    }
    function start(e, fromLine) {
      if (dir !== selectedFlank) return; // locked flank never grabs
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, startApp: state[appKey], startLean: state[ratedKey] === false ? 0 : state[leanKey], moved: false, fromLine: !!fromLine, axisMode: fromLine ? "lean" : "undecided", armEngaged: false, wasUnrated: state[ratedKey] === false, offEnd: false, rect: track.getBoundingClientRect() };
      el.classList.add("dragging");
      openHover();
      try { if (e.target && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } catch (err) {}
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerup", end, true);
      window.addEventListener("pointercancel", end, true);
      /* No move(e): a press must not jump the puck to the pointer
         (app cross-slider, 2026-12-12). Drags are offset-preserved;
         click-to-position happens on release of a deliberate,
         unmoved track click (see end). */
      if (e.preventDefault) e.preventDefault();
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
      if (Math.abs(dx) >= 4 || Math.abs(dy) >= 4) drag.moved = true;
      /* Axis lock (app cross-slider, owner report 2026-12-13): the
         first declared axis wins. Horizontal-first locks lean-only
         so incidental vertical drift cannot hijack the gesture into
         the appetite marker; vertical-dominant-first engages
         appetite deliberately. A line grab is lean-only. */
      if (!isSingle && drag.axisMode === "undecided") {
        if (Math.abs(dy) >= 14 && Math.abs(dy) > Math.abs(dx) * 1.25) {
          drag.axisMode = "appetite"; drag.armEngaged = true;
        } else if ((Math.abs(dx) >= 10 && Math.abs(dx) >= Math.abs(dy)) ||
                   Math.max(Math.abs(dx), Math.abs(dy)) >= 28) {
          drag.axisMode = "lean";
        }
      }
      if (isSingle) {
        /* Vertical: up/down is appeal, sideways is appetite. */
        if (drag.axisMode === "undecided") {
          if (Math.abs(dx) >= 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            drag.axisMode = "appetite"; drag.armEngaged = true;
          } else if ((Math.abs(dy) >= 10 && Math.abs(dy) >= Math.abs(dx)) ||
                     Math.max(Math.abs(dx), Math.abs(dy)) >= 28) {
            drag.axisMode = "lean";
          }
        }
        var hEff = Math.abs(dx) > 10 ? dx - Math.sign(dx) * 10 : 0;
        /* Appetite follows the finger at the puck's own cross
           scale, so the puck stays under the thumb sideways. */
        var appS = drag.armEngaged ? clamp(drag.startApp + hEff / SINGLE_CROSS.pxPerAppetite, -100, 100) : drag.startApp;
        var rawPctS = (drag.startLean + 100) / 2 + (-dy / Math.max(1, drag.rect.height)) * 100;
        if (drag.wasUnrated && !drag.moved) return;
        if (rawPctS < 0 || rawPctS > 100) {
          drag.offEnd = true;
          el.classList.add("pw-xs-off-end");
          var overS = rawPctS < 0 ? -rawPctS : rawPctS - 100;
          var rpS = 38 / Math.max(1, drag.rect.height) * 100;
          var tS = clamp(overS / rpS, 0, 1);
          puck.style.top = (100 - clamp(rawPctS, 0, 100)) + "%"; // centre clamped to track endpoints
          var offGeo = singleCrossGeometry(dir,
            clamp(rawPctS, 0, 100) * 2 - 100, appS);
          puck.style.left = crossLeft(offGeo.xPx);
          el.style.setProperty("--dir-color", offGeo.color);
          puck.style.filter = "grayscale(" + tS + ")";
          puck.style.opacity = String(1 - 0.55 * tS);
          return;
        }
        if (drag.offEnd) { drag.offEnd = false; el.classList.remove("pw-xs-off-end"); puck.style.filter = ""; puck.style.opacity = ""; }
        commit(clamp(rawPctS, 0, 100) * 2 - 100, appS);
        return;
      }
      var vTravel = drag.startY - e.clientY;
      var vEff = Math.abs(vTravel) > 10 ? vTravel - Math.sign(vTravel) * 10 : 0;
      var app = drag.armEngaged ? clamp(drag.startApp + vEff * (200 / armInner()), -100, 100) : drag.startApp;
      var rawPct = (drag.startLean + 100) / 2 + (dx / drag.rect.width) * 100;
      if (drag.wasUnrated && !drag.moved) return;
      if (rawPct < 0 || rawPct > 100) {
        /* Past the end: preview only; releasing here unrates this
           flank (app cross-slider slide-off). Puck travels past the
           cap, greying, centre still on the line. */
        drag.offEnd = true;
        el.classList.add("pw-xs-off-end");
        var over = rawPct < 0 ? -rawPct : rawPct - 100;
        var rp = 38 / Math.max(1, drag.rect.width) * 100;
        var t = clamp(over / rp, 0, 1);
        puck.style.left = clamp(rawPct, 0, 100) + "%"; // centre clamped to track endpoints
        puck.style.filter = "grayscale(" + t + ")";
        puck.style.opacity = String(1 - 0.55 * t);
        return;
      }
      if (drag.offEnd) { drag.offEnd = false; el.classList.remove("pw-xs-off-end"); puck.style.filter = ""; puck.style.opacity = ""; }
      var pct = clamp(rawPct, 0, 100);
      commit(pct * 2 - 100, app);
    }
    function end(e) {
      if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      /* Off-end release unrates even when the drag started on the
         unrated ghost: the puck crossed the track on its way off,
         and those intermediate commits already wrote a value
         (2026-12-16 Hot List probe: ghost dragged off settled at
         -85). Clearing here writes the unrate through onChange;
         a ghost that never entered the track diffs clean in the
         host, so no spurious clear is stored. */
      var wasOffEnd = drag.offEnd;
      if (!drag.moved && drag.fromLine && e && Number.isFinite(e.clientX)) {
        var clickPct = isSingle
          ? clamp((1 - (e.clientY - drag.rect.top) / Math.max(1, drag.rect.height)) * 100, 0, 100)
          : clamp(((e.clientX - drag.rect.left) / drag.rect.width) * 100, 0, 100);
        commit(clickPct * 2 - 100, drag.startApp);
      }
      drag = null;
      el.classList.remove("pw-xs-off-end");
      puck.style.filter = ""; puck.style.opacity = "";
      if (wasOffEnd) { state[ratedKey] = false; renderSlider(); renderReceipt(); }
      if (typeof opts.onRelease === "function") opts.onRelease(detailOf());
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
      el.classList.remove("dragging");
      renderSlider();
      if (e && Number.isFinite(e.clientX) && !hoverBoundsContains(e.clientX, e.clientY)) scheduleHoverClose();
    }
    puck.addEventListener("pointerdown", function (e) {
      /* Sticky selection decides the grab, never proximity or
         which puck is on top (m99). */
      if (dir !== selectedFlank) return;
      start(e);
    });
    stage.addEventListener("pointermove", function (e) {
      if (drag || (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen")) return;
      if (dir !== selectedFlank) return; // hover never switches flank
      openHover();
    });
    track.addEventListener("pointerdown", function (e) { if (e.target === puck) return; start(e, true); });
    puck.addEventListener("lostpointercapture", function () { if (drag) end({ pointerId: drag.id }); });
    el.addEventListener("touchmove", function (e) { if (drag && e.preventDefault) e.preventDefault(); }, { passive: false });
    puck.addEventListener("pointerenter", hoverEnter);
    track.addEventListener("pointerenter", hoverEnter);
    el.addEventListener("pointerleave", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (!hoverBoundsContains(e.clientX, e.clientY)) scheduleHoverClose();
    });
    puck.addEventListener("focus", openHover);
    puck.addEventListener("blur", scheduleHoverClose);
    puck.addEventListener("wheel", function (e) {
      if (dir !== selectedFlank) return;
      e.preventDefault(); e.stopPropagation();
      if (state[ratedKey] === false) return;
      var step = (e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 1 : 5);
      el.classList.add("dragging");
      commit(state[leanKey], state[appKey] + step);
      clearTimeout(puck._wt);
      puck._wt = setTimeout(function () { el.classList.remove("dragging"); renderSlider(); if (typeof opts.onRelease === "function") opts.onRelease(detailOf()); if (!hoverOpen) scheduleHoverClose(); }, 450);
    }, { passive: false });
    puck.addEventListener("keydown", function (e) {
      if (dir !== selectedFlank) return;
      var lean = state[leanKey], app = state[appKey], handled = true;
      if (isSingle) {
        if (e.key === "ArrowUp") lean += 4;
        else if (e.key === "ArrowDown") lean -= 4;
        else if (e.key === "ArrowRight") { app += 4; el.classList.add("dragging"); }
        else if (e.key === "ArrowLeft") { app -= 4; el.classList.add("dragging"); }
        else handled = false;
      }
      else if (e.key === "ArrowRight") lean += 4;
      else if (e.key === "ArrowLeft") lean -= 4;
      else if (e.key === "ArrowUp") { app += 4; el.classList.add("dragging"); }
      else if (e.key === "ArrowDown") { app -= 4; el.classList.add("dragging"); }
      else handled = false;
      if (handled) {
        e.preventDefault();
        commit(lean, app);
        clearTimeout(puck._wt);
        puck._wt = setTimeout(function () { el.classList.remove("dragging"); renderSlider(); if (typeof opts.onRelease === "function") opts.onRelease(detailOf()); if (!hoverOpen) scheduleHoverClose(); }, 450);
      }
    });
    sliders[dir] = { render: renderSlider, closeHover: closeHover, openHover: openHover, puckEl: puck, startDrag: start };
    renderSlider();
  }
  function flankAssignments(lean, app, flank) {
    /* Returns [leaning assignments, appetite assignments]; the
       receipt writes leanings first, then appetites, matching the
       paste-back examples. Appetite always rides in the grammar —
       appetite@advocacy/appetite@receptivity, or appetite@give/
       appetite@receive on a give/receive topic — never in the
       reason text, and never silently dropped. */
    if (isLine) return [["line@" + flank + "=" + lean], ["appetite@" + flank + "=" + app]];
    if (isSingle) return [[(singlePoleKey === "self" ? "this-appeals" : singlePoleKey) + "@" + flank + "=" + lean], ["appetite@" + flank + "=" + app]];
    if (isGiveReceive) {
      var role = flank === "advocacy" ? "give" : "receive";
      return [[role + "=" + lean], ["appetite@" + role + "=" + app]];
    }
    return [poles.map(function (p, i) {
      var at = poles.length === 1 ? 0 : -100 + 200 * i / (poles.length - 1);
      var span = poles.length === 1 ? 200 : 200 / (poles.length - 1);
      var w = Math.max(0, 1 - Math.abs(lean - at) / span);
      return p.key + "@" + flank + "=" + Math.round(app * w);
    }), ["appetite@" + flank + "=" + app]];
  }
  /* Declared-shape rendering: triangle, radar family, quad
     compass, per-pole sliders, monopole/single, and the explicit
     notice for anything else. Returns the per-flank shape state
     the receipt reads. */

  /* Unipolar advocacy/receptivity bar (Jason 2026-12-19): the
     disc+ring design from the one-line cross widget, copied into
     the slot underneath the three-pole (triangular) widget,
     replacing the two stacked advocacy/receptivity intensity
     sliders. ONE bar, two pucks: filled disc = advocacy, ring =
     receptivity, each sliding independently; touching one never
     moves or invents the other, and an unrated flank's puck stays
     dashed at centre with no position. The sticky flank
     selection (m99) decides which puck a press drags — never
     proximity, never alternation — and the selected puck
     crosses the other freely (m101). No numeric readout. */
  function interestColor(frac, strength) {
    return interestColorAt(frac, strength);
  }
  function makeUnipolarBar(cfg) {
    var wrap = document.createElement("div");
    wrap.className = "pw-unipolar";
    wrap.setAttribute("data-unipolar", cfg.id);
    wrap.innerHTML =
      '<div class="pw-unipolar-head"><span class="pw-unipolar-name">' +
      esc(cfg.label) + '</span>' +
      '<span class="pw-unipolar-legend">● ' + esc(flankLabels.advocacy) +
      ' · ○ ' + esc(flankLabels.receptivity) + "</span></div>" +
      '<div class="pw-unipolar-track">' +
      '<span class="pw-unipolar-mid" aria-hidden="true"></span>' +
      '<span class="pw-unipolar-ghost is-disc" hidden role="img"></span>' +
      '<span class="pw-unipolar-ghost is-ring" hidden role="img"></span>' +
      '<button type="button" class="pw-unipolar-puck is-ring" data-flank="receptivity" role="slider"></button>' +
      '<button type="button" class="pw-unipolar-puck is-disc" data-flank="advocacy" role="slider"></button>' +
      "</div>";
    var track = wrap.querySelector(".pw-unipolar-track");
    var pucks = {
      advocacy: wrap.querySelector('[data-flank="advocacy"]'),
      receptivity: wrap.querySelector('[data-flank="receptivity"]')
    };
    var ghosts = {
      advocacy: wrap.querySelector(".pw-unipolar-ghost.is-disc"),
      receptivity: wrap.querySelector(".pw-unipolar-ghost.is-ring")
    };
    function pctOf(v) {
      return (clamp(v, cfg.min, cfg.max) - cfg.min) / (cfg.max - cfg.min) * 100;
    }
    function sync() {
      ["advocacy", "receptivity"].forEach(function (flank) {
        var st = cfg.get(flank), puck = pucks[flank];
        puck.style.left = pctOf(st.value) + "%";
        // Colour feedback as the puck moves (Jason 2026-12-19:
        // advocacy disc colour going in/out is "kind of nice,
        // I'll take it"; receptivity ring gets the same family
        // of response, quieter — "more subtle than advocacy").
        var frac = st.value / Math.max(1, Math.abs(cfg.max));
        if (flank === "advocacy") {
          puck.style.background = interestColor(frac, 1);
        } else {
          puck.style.borderColor = interestColor(frac, 0.55);
        }
        puck.classList.toggle("is-unrated", st.rated === false);
        puck.setAttribute("aria-valuemin", String(cfg.min));
        puck.setAttribute("aria-valuemax", String(cfg.max));
        puck.setAttribute("aria-valuenow", String(Math.round(st.value)));
        puck.setAttribute("aria-label", cfg.label + " — " +
          (flank === "advocacy" ? flankLabels.advocacy + " (filled disc)"
                                : flankLabels.receptivity + " (ring)"));
        puck.setAttribute("aria-valuetext", st.rated === false
          ? "Unrated. Drag along the bar to rate this flank; the other flank keeps its own position."
          : st.value > 0 ? "toward the strong end of the bar"
          : st.value < 0 ? "toward the aversion end of the bar"
          : "at the centre of the bar");
        var g = cfg.ghost ? cfg.ghost(flank) : null, gel = ghosts[flank];
        if (g == null) gel.hidden = true;
        else {
          gel.hidden = false;
          gel.style.left = pctOf(g) + "%";
          gel.setAttribute("aria-label", (ghostState ? ghostState.label : "Suggested rating") +
            " for " + flankLabels[flank] + " " + cfg.label.toLowerCase() +
            ": provisional, unconfirmed");
        }
      });
    }
    var drag = null;
    function valueAt(clientX) {
      var r = track.getBoundingClientRect();
      var f = r.width ? (clientX - r.left) / r.width : 0.5;
      return Math.round(cfg.min + clamp(f, 0, 1) * (cfg.max - cfg.min));
    }
    function startDrag(e, flank) {
      drag = { id: e.pointerId, flank: flank };
      wrap.classList.add("dragging");
      pucks[flank].classList.add("is-dragging");
      try { track.setPointerCapture(e.pointerId); } catch (err) {}
      cfg.set(flank, valueAt(e.clientX));
      sync();
      if (e.preventDefault) e.preventDefault();
    }
    track.addEventListener("pointerdown", function (e) {
      /* Sticky selection (m99) + crossing (m101): the selected
         puck tracks the finger continuously through the other
         puck in either direction; no proximity pick, no
         alternate-on-coincident, inactive puck never moves. */
      startDrag(e, selectedFlank);
    });
    track.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      cfg.set(drag.flank, valueAt(e.clientX));
      sync();
    });
    function endDrag(e) {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      pucks[drag.flank].classList.remove("is-dragging");
      drag = null;
      wrap.classList.remove("dragging");
      sync();
      if (typeof opts.onRelease === "function") opts.onRelease(detailOf());
    }
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    ["advocacy", "receptivity"].forEach(function (flank) {
      pucks[flank].addEventListener("keydown", function (e) {
        var step = (cfg.max - cfg.min) / (e.shiftKey ? 100 : 20);
        var v = cfg.get(flank).value, handled = true;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") v += step;
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") v -= step;
        else if (e.key === "Home") v = cfg.min;
        else if (e.key === "End") v = cfg.max;
        else handled = false;
        if (!handled) return;
        e.preventDefault();
        if (flank !== selectedFlank) return;
        cfg.set(flank, Math.round(clamp(v, cfg.min, cfg.max)));
        sync();
      });
    });
    sync();
    return { el: wrap, sync: sync };
  }
  function renderShapeWidget() {
    var host = $("shape");
    host.hidden = false;
    if (shape === "notice") {
      host.innerHTML = '<p class="pw-shape-notice">This topic declares a <b>' +
        esc(topic.widget || "unknown") + "</b> widget, which the widget library does not " +
        "render yet. It is shown as this notice rather than as a wrong-shaped widget; " +
        "rate it in the app, where its declared shape renders.</p>";
      return { advocacy: { vals: [], rated: false }, receptivity: { vals: [], rated: false } };
    }
    var isRadar = RADAR_SHAPES.indexOf(shape) >= 0;
    var isPolygon = shape === "triangle" || isRadar || shape === "quad-compass";

    function seedFlank(seedPoles, appSeed, fallbackIntensity) {
      var vals = poles.map(function (p) {
        return seedPoles && seedPoles[p.key] != null ? seedPoles[p.key] : null;
      });
      if (shape === "triangle") {
        var sumAbs = 0, sum = 0;
        vals.forEach(function (v) { if (v != null) { sumAbs += Math.abs(v); sum += v; } });
        return {
          vals: sumAbs > 0
            ? vals.map(function (v) { return Math.abs(v || 0) / sumAbs; })
            : [1 / 3, 1 / 3, 1 / 3],
          intensity: appSeed != null ? appSeed
            : sumAbs > 0 ? (sum < 0 ? -sumAbs : sumAbs) : fallbackIntensity,
          rated: true
        };
      }
      if (shape === "quad-compass") {
        var cv = vals.map(function (v) { return v || 0; });
        var total = cv[0] + cv[1] + cv[2] + cv[3];
        return {
          u: total !== 0 ? clamp((cv[1] + cv[2]) / total, 0, 1) : 0.5,
          v: total !== 0 ? clamp((cv[2] + cv[3]) / total, 0, 1) : 0.5,
          intensity: appSeed != null ? appSeed : total !== 0 ? clamp(total, -100, 100) : fallbackIntensity,
          rated: true
        };
      }
      if (isRadar) {
        /* Signed spokes (Batch 4 validation, 2026-12-20): a spoke
           value is the pole's own signed rating, so approval of one
           pole and opposition to another survive seeding, display,
           and save. The old magnitude-only state discarded every
           negative sign (80, -40, 0, 100, 70 seeded at intensity 80
           reported back 64, 32, 0, 80, 56). Intensity stays a shared
           scale on top; seeded pole values are already scaled, so
           with no appetite seed the identity intensity is 100. */
        var seeded = vals.some(function (v) { return v != null; });
        return {
          vals: vals.map(function (v) { return clamp(v || 0, -100, 100); }),
          intensity: appSeed != null ? appSeed : seeded ? 100 : fallbackIntensity,
          rated: true
        };
      }
      /* sliders / monopole / single: pole values are the rating. */
      return {
        vals: vals.map(function (v, i) {
          if (v != null) return v;
          if (shape === "single") return i === 0 ? state.advocacy : state.receptivity;
          return 0;
        }),
        intensity: appSeed != null ? appSeed : fallbackIntensity,
        rated: true
      };
    }
    shapeState = {
      advocacy: seedFlank(state.advPoles, state.advAppSeed, shape === "triangle" || shape === "quad-compass" ? 70 : 100),
      receptivity: seedFlank(state.recPoles, state.recAppSeed, shape === "triangle" || shape === "quad-compass" ? 70 : 100)
    };
    if (shape === "single") {
      /* One appeal, two flanks: advocacy and receptivity sliders. */
      shapeState.advocacy.vals = [state.advPoles && state.advPoles.self != null ? state.advPoles.self : state.advocacy];
      shapeState.receptivity.vals = [state.recPoles && state.recPoles.self != null ? state.recPoles.self : state.receptivity];
    }

    if (!isPolygon) {
      /* Per-pole sliders (linear/trilinear/quad), monopole, single:
         one slider per pole per flank, pole-coloured, hovertipped. */
      var groups = [["advocacy", "● " + flankLabels.advocacy], ["receptivity", "○ " + flankLabels.receptivity]];
      host.innerHTML = groups.map(function (g) {
        var rows = poles.map(function (p, i) {
          var tip = tipPoles[i] || {};
          var label = p.label || p.key;
          return '<div class="pw-pole-slider"><button type="button" class="pw-pole-slider-name" style="color:' +
            poleColor(i) + '" data-tip-name="' + esc(label) + '" data-tip-def="' + esc(tip.text || "") +
            '" data-tip-color="' + poleColor(i) + '" data-tip-pole="' + esc(p.key) + '" data-tip-flank="' + g[0] + '">' + esc(label) + '</button>' +
            '<span class="pw-pole-slider-track"><span class="pw-pole-ghost-move" hidden></span>' +
            '<span class="pw-pole-ghost" hidden role="img"></span>' +
            '<input type="range" min="-100" max="100" step="1" data-flank="' + g[0] + '" data-pole="' + i +
            '" aria-label="' + esc(g[1].slice(2) + " — " + label) + '"></span></div>';
        }).join("");
        return '<div class="pw-shape-group"><div class="pw-shape-group-name">' + g[1] + "</div>" + rows + "</div>";
      }).join("");
      function syncPoleGhosts() {
        host.querySelectorAll('input[type="range"]').forEach(function (input) {
          var flank = input.getAttribute("data-flank"), idx = parseInt(input.getAttribute("data-pole"), 10);
          var row = input.closest(".pw-pole-slider");
          var tick = row.querySelector(".pw-pole-ghost");
          var move = row.querySelector(".pw-pole-ghost-move");
          var ghost = ghostState && ghostState[flank];
          if (!ghost || !Array.isArray(ghost.poles)) {
            tick.hidden = true; move.hidden = true; return;
          }
          var confirmedPct = (clamp(shapeState[flank].vals[idx], -100, 100) + 100) / 2;
          var ghostPct = (clamp(ghost.poles[idx], -100, 100) + 100) / 2;
          tick.hidden = false;
          tick.style.left = ghostPct + "%";
          tick.setAttribute("aria-label", (ghostState.label || "Suggested rating") +
            ": suggested rating for " + (poles[idx].label || poles[idx].key) + ", unconfirmed");
          if (Math.abs(ghostPct - confirmedPct) > 0.5) {
            move.hidden = false;
            move.style.left = Math.min(confirmedPct, ghostPct) + "%";
            move.style.width = Math.abs(ghostPct - confirmedPct) + "%";
          } else move.hidden = true;
        });
      }
      shapeGhostDraw = syncPoleGhosts;
      host.querySelectorAll('input[type="range"]').forEach(function (input) {
        var flank = input.getAttribute("data-flank"), idx = parseInt(input.getAttribute("data-pole"), 10);
        function sync() {
          input.value = String(Math.round(shapeState[flank].vals[idx]));
          input.setAttribute("aria-valuetext",
            "Position set on the graphic; no numeric readout");
          input.style.setProperty("--pole-color", poleColor(idx));
          syncPoleGhosts();
        }
        input.addEventListener("input", function () {
          if (flank !== selectedFlank) { sync(); return; }
          shapeState[flank].vals[idx] = parseInt(input.value, 10);
          sync();
          renderReceipt();
        });
        sync();
      });
      return shapeState;
    }

    /* Polygon stage: equilateral triangle / regular radar polygon /
       compass square, centred — never stretched full-width. */
    var W = 540, H = shape === "triangle" ? 380 : 400;
    /* No flank selector in the stage (Jason 2026-12-25): the
       one smaller sticky selector above the shape serves
       radar/diamond too; a second one here was the duplicate. */
    host.innerHTML =
      '<div class="pw-stage"><canvas width="' + W + '" height="' + H + '"></canvas>' +
      '<div class="pw-shape-hit" aria-hidden="true"></div>' +
      poles.map(function (p, i) {
        var tip = tipPoles[i] || {};
        return '<button type="button" class="pw-corner" data-corner="' + i + '" style="color:' + poleColor(i) +
          '" data-tip-name="' + esc(p.label || p.key) + '" data-tip-def="' + esc(tip.text || "") +
          '" data-tip-color="' + poleColor(i) + '" data-tip-pole="' + esc(p.key) + '">' + esc(p.label || p.key) + "</button>";
      }).join("") +
      '<button type="button" class="pw-puck pw-puck-adv" data-flank="advocacy" aria-label="' + esc(flankLabels.advocacy) + ' puck"></button>' +
      '<button type="button" class="pw-puck pw-puck-rec" data-flank="receptivity" aria-label="' + esc(flankLabels.receptivity) + ' puck"></button>' +
      '<span class="pw-ghost-puck pw-ghost-puck-adv" hidden role="img"></span>' +
      '<span class="pw-ghost-puck pw-ghost-puck-rec" hidden role="img"></span>' +
      "</div>" +
      '<div class="pw-shape-readout" data-pw="shape-readout"></div>' +
      (shape === "triangle"
        ? '<div data-pw="intensity-bar"></div>'
        : ["advocacy", "receptivity"].map(function (flank) {
            return '<label class="pw-intensity"><span>' + (flank === "advocacy" ? "● " + esc(flankLabels.advocacy) : "○ " + esc(flankLabels.receptivity)) +
              ' intensity</span><input type="range" min="-100" max="100" step="1" data-intensity="' +
              flank + '"></label>';
          }).join(""));

    var stage = host.querySelector(".pw-stage");
    var canvas = host.querySelector("canvas");
    var ctx = canvas.getContext("2d");
    var puckEls = {
      advocacy: host.querySelector(".pw-puck-adv"),
      receptivity: host.querySelector(".pw-puck-rec")
    };
    var cornerEls = host.querySelectorAll(".pw-corner");
    var ghostPuckEls = {
      advocacy: host.querySelector(".pw-ghost-puck-adv"),
      receptivity: host.querySelector(".pw-ghost-puck-rec")
    };
    var readout = host.querySelector('[data-pw="shape-readout"]');
    if (isRadar) {
      /* Radar handles are drawn on the canvas for the sticky
         selected flank; the DOM pucks stay hidden. */
      puckEls.advocacy.hidden = true;
      puckEls.receptivity.hidden = true;
    }

    /* Geometry, mirroring the app: triangle vertices from
       sxGetTriVertices (equilateral, label bands top/bottom),
       radar vertices on a circle from the top, compass square
       with label room. */
    function triVertices() {
      var top = 44, bottom = 52, sidePad = 24;
      var availH = Math.max(0, H - top - bottom);
      var side = availH * 2 / Math.sqrt(3);
      var maxSide = Math.max(0, W - 2 * sidePad);
      if (side > maxSide) side = maxSide;
      var triH = side * Math.sqrt(3) / 2;
      var apexY = top + (availH - triH) / 2;
      var baseY = apexY + triH;
      var cx = W / 2, half = side / 2;
      return [{ x: cx - half, y: baseY }, { x: cx, y: apexY }, { x: cx + half, y: baseY }];
    }
    function radarVertices() {
      var cx = W / 2, cy = H / 2, r = Math.min(W, H) / 2 - 56;
      return poles.map(function (p, k) {
        var angle = -Math.PI / 2 + k * (2 * Math.PI / poles.length);
        return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), angle: angle, cx: cx, cy: cy, r: r };
      });
    }
    function compassSquare() {
      var s = Math.max(40, Math.min(W - 150, H - 110));
      return { cx: W / 2, cy: H / 2, s: s, x0: W / 2 - s / 2, y0: H / 2 - s / 2 };
    }
    /* Scroll vs rate (Jason 2026-12-19): only a drag starting
       INSIDE the shape controls the puck. The hit layer is clipped
       to the shape itself and owns touch-action:none; the rest of
       the placard stage scrolls the page (touch-action:pan-y). */
    (function clipShapeHit() {
      var hit = host.querySelector(".pw-shape-hit");
      if (!hit) return;
      var pts;
      if (shape === "triangle") pts = triVertices();
      else if (isRadar) pts = radarVertices();
      else {
        var sq = compassSquare();
        pts = [{ x: sq.x0, y: sq.y0 }, { x: sq.x0 + sq.s, y: sq.y0 },
               { x: sq.x0 + sq.s, y: sq.y0 + sq.s }, { x: sq.x0, y: sq.y0 + sq.s }];
      }
      hit.style.clipPath = "polygon(" + pts.map(function (p) {
        return (p.x / W * 100) + "% " + (p.y / H * 100) + "%";
      }).join(",") + ")";
    })();
    function barycentric(px, py, V) {
      var det = (V[1].y - V[2].y) * (V[0].x - V[2].x) + (V[2].x - V[1].x) * (V[0].y - V[2].y);
      var w0 = ((V[1].y - V[2].y) * (px - V[2].x) + (V[2].x - V[1].x) * (py - V[2].y)) / det;
      var w1 = ((V[2].y - V[0].y) * (px - V[2].x) + (V[0].x - V[2].x) * (py - V[2].y)) / det;
      var w2 = 1 - w0 - w1;
      return { raw: [w0, w1, w2], outside: w0 < -0.05 || w1 < -0.05 || w2 < -0.05 };
    }
    function clampedWeights(raw) {
      var w = raw.map(function (v) { return Math.max(0, v); });
      var sum = w[0] + w[1] + w[2];
      return sum > 0 ? w.map(function (v) { return v / sum; }) : [1 / 3, 1 / 3, 1 / 3];
    }
    function flankPoint(flank) {
      var st = shapeState[flank];
      if (shape === "triangle") {
        var V = triVertices(), w = st.rated === false ? [1 / 3, 1 / 3, 1 / 3] : st.vals;
        return {
          x: w[0] * V[0].x + w[1] * V[1].x + w[2] * V[2].x,
          y: w[0] * V[0].y + w[1] * V[1].y + w[2] * V[2].y
        };
      }
      var sq = compassSquare();
      return { x: sq.x0 + st.u * sq.s, y: sq.y0 + st.v * sq.s };
    }

    var gradCache = null;
    // Triangle shading follows active/last-active puck (Jason
    // 2026-12-19): moving advocacy shades advocacy mode, moving
    // receptivity switches to receptivity shading, and after the
    // drag it keeps the last-active flank until the other moves.
    var shadeFlank = "advocacy";
    function drawTriangle() {
      var V = triVertices();
      var intensity = shapeState[shadeFlank].rated === false ? 0 : shapeState[shadeFlank].intensity;
      var key = W + "x" + H + "x" + shadeFlank + "x" + Math.round(intensity);
      if (!gradCache || gradCache.key !== key) {
        var minX = Math.floor(Math.min(V[0].x, V[1].x, V[2].x));
        var maxX = Math.ceil(Math.max(V[0].x, V[1].x, V[2].x));
        var minY = Math.floor(Math.min(V[0].y, V[1].y, V[2].y));
        var maxY = Math.ceil(Math.max(V[0].y, V[1].y, V[2].y));
        var bw = maxX - minX, bh = maxY - minY;
        var off = document.createElement("canvas");
        off.width = bw; off.height = bh;
        var offCtx = off.getContext("2d");
        var img = offCtx.createImageData(bw, bh);
        var br = 0.28 + (shadeFlank === "receptivity" ? 0.4 : 0.72) *
          Math.min(1, Math.abs(intensity) / 100);
        var rgb = [[240, 35, 45], [25, 225, 70], [35, 70, 245]].map(function (c) {
          return intensity < 0 ? c.map(function (ch) { return 255 - ch; }) : c;
        });
        var det = (V[1].y - V[2].y) * (V[0].x - V[2].x) + (V[2].x - V[1].x) * (V[0].y - V[2].y);
        for (var y = minY; y < maxY; y++) {
          for (var x = minX; x < maxX; x++) {
            var w0 = ((V[1].y - V[2].y) * (x - V[2].x) + (V[2].x - V[1].x) * (y - V[2].y)) / det;
            var w1 = ((V[2].y - V[0].y) * (x - V[2].x) + (V[0].x - V[2].x) * (y - V[2].y)) / det;
            var w2 = 1 - w0 - w1;
            if (w0 >= -0.01 && w1 >= -0.01 && w2 >= -0.01) {
              var w = clampedWeights([w0, w1, w2]);
              var idx = ((y - minY) * bw + (x - minX)) * 4;
              img.data[idx] = Math.round((w[0] * rgb[0][0] + w[1] * rgb[1][0] + w[2] * rgb[2][0]) * br);
              img.data[idx + 1] = Math.round((w[0] * rgb[0][1] + w[1] * rgb[1][1] + w[2] * rgb[2][1]) * br);
              img.data[idx + 2] = Math.round((w[0] * rgb[0][2] + w[1] * rgb[1][2] + w[2] * rgb[2][2]) * br);
              img.data[idx + 3] = 230;
            }
          }
        }
        offCtx.putImageData(img, 0, 0);
        gradCache = { key: key, img: off, minX: minX, minY: minY };
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(V[0].x, V[0].y); ctx.lineTo(V[1].x, V[1].y); ctx.lineTo(V[2].x, V[2].y);
      ctx.closePath();
      ctx.clip();
      // Triangle straight-up coloured according to the poles at
      // all times (Jason 2026-12-19 final; black-at-rest reversed).
      ctx.drawImage(gradCache.img, gradCache.minX, gradCache.minY);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(V[0].x, V[0].y); ctx.lineTo(V[1].x, V[1].y); ctx.lineTo(V[2].x, V[2].y);
      ctx.closePath();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "rgba(21,24,22,0.55)";
      ctx.stroke();
      var cx = (V[0].x + V[1].x + V[2].x) / 3, cy = (V[0].y + V[1].y + V[2].y) / 3;
      ctx.beginPath();
      V.forEach(function (v) { ctx.moveTo(v.x, v.y); ctx.lineTo(cx, cy); });
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.stroke();
      ctx.setLineDash([]);
      V.forEach(function (v, i) {
        ctx.beginPath();
        ctx.arc(v.x, v.y, 4.5, 0, 2 * Math.PI);
        ctx.fillStyle = poleColor(i);
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      });
      return V;
    }
    function drawRadar() {
      var V = radarVertices(), cx = V[0].cx, cy = V[0].cy, r = V[0].r;
      [0.25, 0.5, 0.75, 1].forEach(function (frac) {
        ctx.beginPath();
        V.forEach(function (v, k) {
          var x = cx + r * frac * Math.cos(v.angle), y = cy + r * frac * Math.sin(v.angle);
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.lineWidth = frac === 1 ? 1.5 : 0.8;
        ctx.strokeStyle = frac === 1 ? "rgba(21,24,22,0.5)" : "rgba(21,24,22,0.18)";
        ctx.stroke();
      });
      ctx.beginPath();
      V.forEach(function (v) { ctx.moveTo(cx, cy); ctx.lineTo(v.x, v.y); });
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = "rgba(21,24,22,0.3)";
      ctx.stroke();
      ctx.setLineDash([]);
      [["advocacy", "rgba(61,168,116,0.35)", "#3da874"], ["receptivity", null, "#38bdf8"]].forEach(function (f) {
        var st = shapeState[f[0]];
        ctx.beginPath();
        V.forEach(function (v, k) {
          var s = clamp(st.vals[k], -100, 100) / 100;
          var x = cx + (v.x - cx) * s, y = cy + (v.y - cy) * s;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath();
        if (f[1]) { ctx.fillStyle = f[1]; ctx.fill(); }
        ctx.lineWidth = selectedFlank === f[0] ? 2.4 : 1.4;
        ctx.strokeStyle = f[2];
        ctx.stroke();
        if (selectedFlank === f[0]) {
          V.forEach(function (v, k) {
            var s = clamp(st.vals[k], -100, 100) / 100;
            ctx.beginPath();
            ctx.arc(cx + (v.x - cx) * s, cy + (v.y - cy) * s, 7, 0, 2 * Math.PI);
            /* Negative spoke: point sits across the centre from its
               pole; hollow handle so opposition reads at a glance. */
            ctx.fillStyle = st.vals[k] < 0 ? "#ffffff" : poleColor(k);
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = st.vals[k] < 0 ? poleColor(k) : "#ffffff";
            ctx.stroke();
          });
        }
      });
      V.forEach(function (v, i) {
        ctx.beginPath();
        ctx.arc(v.x, v.y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = poleColor(i);
        ctx.fill();
      });
      return V;
    }
    function drawCompass() {
      var sq = compassSquare();
      var quads = [
        [sq.x0, sq.y0], [sq.cx, sq.y0], [sq.cx, sq.cy], [sq.x0, sq.cy]
      ];
      quads.forEach(function (q, i) {
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = poleColor(i);
        ctx.fillRect(q[0], q[1], sq.s / 2, sq.s / 2);
        ctx.globalAlpha = 1;
      });
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(21,24,22,0.55)";
      ctx.strokeRect(sq.x0, sq.y0, sq.s, sq.s);
      ctx.beginPath();
      ctx.moveTo(sq.cx, sq.y0); ctx.lineTo(sq.cx, sq.y0 + sq.s);
      ctx.moveTo(sq.x0, sq.cy); ctx.lineTo(sq.x0 + sq.s, sq.cy);
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = "rgba(21,24,22,0.3)";
      ctx.stroke();
      ctx.setLineDash([]);
      return [
        { x: sq.x0, y: sq.y0 }, { x: sq.x0 + sq.s, y: sq.y0 },
        { x: sq.x0 + sq.s, y: sq.y0 + sq.s }, { x: sq.x0, y: sq.y0 + sq.s }
      ];
    }

    function placeCorners(V) {
      var rect = stage.getBoundingClientRect();
      var sx = rect.width / W, sy = rect.height / H;
      cornerEls.forEach(function (el, i) {
        var v = V[i];
        if (!v) { el.hidden = true; return; }
        var dx = v.x - W / 2, dy = v.y - H / 2;
        var len = Math.hypot(dx, dy) || 1;
        /* Percent positioning: px from a zero-size rect (widget
           mounted in a hidden panel, desktop host console) left
           every pole clustered top-left. */
        el.style.left = ((v.x + dx / len * 14) / W * 100) + "%";
        el.style.top = ((v.y + dy / len * 14) / H * 100) + "%";
        el.style.transform = "translate(" + (dx < -20 ? "-100%" : dx > 20 ? "0" : "-50%") + "," +
          (dy < -20 ? "-100%" : dy > 20 ? "0" : "-50%") + ")";
      });
    }
    function placePucks(dragPoint) {
      if (isRadar) return;
      var rect = stage.getBoundingClientRect();
      var sx = rect.width / W, sy = rect.height / H;
      ["advocacy", "receptivity"].forEach(function (flank) {
        var pt = dragPoint && dragPoint.flank === flank ? dragPoint : flankPoint(flank);
        var el = puckEls[flank];
        el.style.left = (pt.x / W * 100) + "%";
        el.style.top = (pt.y / H * 100) + "%";
        // Triangle markers wear the bar pucks' colours: ring far
        // into green => triangle ring green too (Jason 2026-12-19).
        // Triangle shading itself stays pole-coloured as now.
        var ifrac = (shapeState[flank].intensity || 0) / 300;
        if (flank === "advocacy") el.style.background = interestColor(ifrac, 1);
        else {
          el.style.borderColor = interestColor(ifrac, 0.55);
          el.style.borderWidth = (3 + 3 * Math.min(1, Math.abs(ifrac))) + "px";
        }
        el.classList.toggle("pw-puck-unrated", shapeState[flank].rated === false);
        el.classList.toggle("pw-puck-off", !!(dragPoint && dragPoint.flank === flank && dragPoint.outside));
      });
    }
    var intensityBar = null;
    function syncIntensity() {
      if (intensityBar) { intensityBar.sync(); return; }
      if (shape === "triangle") {
      // Exactly ONE disc/ring bar under the triangle (Jason
      // 2026-12-19 live bug: draw() calls syncIntensity on every
      // frame, and creating+appending here multiplied the bar
      // into 20-30 sliders). Create once; later calls only sync.
      intensityBar = makeUnipolarBar({
        id: "intensity", label: "Intensity", min: -300, max: 300,
        get: function (flank) {
          return { value: shapeState[flank].intensity,
                   rated: shapeState[flank].rated !== false };
        },
        set: function (flank, value) {
          shadeFlank = flank;
          shapeState[flank].intensity = value;
          if (shapeState[flank].rated === false && value !== 0) {
            shapeState[flank].rated = true;
          }
          draw();
          renderReceipt();
        },
        ghost: function (flank) {
          var g = ghostState && ghostState[flank];
          return g && Array.isArray(g.poles) ? g.intensity : null;
        }
      });
      var barSlot = host.querySelector('[data-pw="intensity-bar"]');
      barSlot.innerHTML = "";
      barSlot.appendChild(intensityBar.el);
    }
    host.querySelectorAll("[data-intensity]").forEach(function (input) {
        var flank = input.getAttribute("data-intensity");
        input.value = String(Math.round(shapeState[flank].intensity));
        input.setAttribute("aria-valuetext", shapeState[flank].rated === false
          ? "Unrated" : "Intensity set on the graphic; no numeric readout");
      });
    }
    function ghostPoint(flank) {
      var ghost = ghostState && ghostState[flank];
      if (!ghost || !Array.isArray(ghost.poles)) return null;
      if (shape === "triangle") {
        var V = triVertices();
        var abs = ghost.poles.map(function (v) { return Math.abs(v); });
        var total = abs.reduce(function (a, b) { return a + b; }, 0);
        var w = total > 0 ? abs.map(function (v) { return v / total; }) : [1 / 3, 1 / 3, 1 / 3];
        return {
          x: w[0] * V[0].x + w[1] * V[1].x + w[2] * V[2].x,
          y: w[0] * V[0].y + w[1] * V[1].y + w[2] * V[2].y
        };
      }
      if (shape === "quad-compass") {
        var cv = ghost.poles.map(function (v) { return v || 0; });
        var sum = cv[0] + cv[1] + cv[2] + cv[3];
        var sq = compassSquare();
        var u = sum !== 0 ? clamp((cv[1] + cv[2]) / sum, 0, 1) : 0.5;
        var v = sum !== 0 ? clamp((cv[2] + cv[3]) / sum, 0, 1) : 0.5;
        return { x: sq.x0 + u * sq.s, y: sq.y0 + v * sq.s };
      }
      return null;
    }
    function drawGhostOverlay(V) {
      ["advocacy", "receptivity"].forEach(function (flank) {
        var ghost = ghostState && ghostState[flank];
        var el = ghostPuckEls[flank];
        if (!ghost || !Array.isArray(ghost.poles)) {
          if (el) el.hidden = true;
          return;
        }
        ctx.save();
        ctx.strokeStyle = flank === "advocacy" ? "rgba(192,132,252,0.95)" : "rgba(232,121,249,0.95)";
        ctx.fillStyle = flank === "advocacy" ? "rgba(192,132,252,0.20)" : "rgba(232,121,249,0.16)";
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        if (isRadar) {
          var RV = radarVertices(), cx = RV[0].cx, cy = RV[0].cy;
          ctx.beginPath();
          RV.forEach(function (vertex, k) {
            var scale = clamp(ghost.poles[k], -100, 100) / 100;
            var x = cx + (vertex.x - cx) * scale;
            var y = cy + (vertex.y - cy) * scale;
            if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            var confirmedScale = clamp(shapeState[flank].vals[k], -100, 100) / 100;
            ctx.moveTo(cx + (vertex.x - cx) * confirmedScale,
              cy + (vertex.y - cy) * confirmedScale);
            ctx.lineTo(x, y);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (el) el.hidden = true;
        } else {
          var gp = ghostPoint(flank);
          var cp = flankPoint(flank);
          if (gp && shapeState[flank].rated !== false &&
              Math.hypot(gp.x - cp.x, gp.y - cp.y) > 3) {
            ctx.beginPath();
            ctx.moveTo(cp.x, cp.y);
            ctx.lineTo(gp.x, gp.y);
            ctx.stroke();
            var angle = Math.atan2(gp.y - cp.y, gp.x - cp.x);
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(gp.x, gp.y);
            ctx.lineTo(gp.x - 11 * Math.cos(angle - 0.45), gp.y - 11 * Math.sin(angle - 0.45));
            ctx.moveTo(gp.x, gp.y);
            ctx.lineTo(gp.x - 11 * Math.cos(angle + 0.45), gp.y - 11 * Math.sin(angle + 0.45));
            ctx.stroke();
          }
          if (el && gp) {
            var rect = stage.getBoundingClientRect();
            el.hidden = false;
            el.style.left = gp.x * (rect.width / W) + "px";
            el.style.top = gp.y * (rect.height / H) + "px";
            var size = 24 + Math.min(14, Math.abs(ghost.intensity || 0) / 10);
            el.style.width = size + "px";
            el.style.height = size + "px";
            el.setAttribute("aria-label", (ghostState.label || "Suggested rating") +
              " for " + flankLabels[flank] + ": provisional ghost, unconfirmed" +
              (shapeState[flank].rated === false
                ? "; no confirmed position on this flank"
                : "; violet dashed line shows movement from your confirmed marker"));
          } else if (el) el.hidden = true;
        }
        ctx.restore();
      });
    }
    shapeGhostDraw = function () { draw(); };
    /* The sticky selector's radar sync hook (see
       setSelectedFlank): switching flank redraws the stage. */
    shapeRedraw = function () { draw(); };
    function draw(dragPoint) {
      ctx.clearRect(0, 0, W, H);
      var V = shape === "triangle" ? drawTriangle() : isRadar ? drawRadar() : drawCompass();
      drawGhostOverlay(V);
      placeCorners(V);
      placePucks(dragPoint);
      syncIntensity();
      // No numeric pole values listed (Jason 2026-12-19): the
      // graphic is the readout; names and rated state only.
      readout.innerHTML = ["advocacy", "receptivity"].map(function (flank) {
        var rated = shapeState[flank].rated !== false;
        return "<span>" + (flank === "advocacy" ? "● " : "○ ") +
          esc(flankLabels[flank]) + (rated ? "" : " — unrated") + "</span>";
      }).join("") + (ghostState
        ? '<span class="pw-shape-ghost-readout">◐ ghost — unconfirmed</span>'
        : "");
    }

    host.querySelectorAll("[data-intensity]").forEach(function (input) {
      input.addEventListener("input", function () {
        var flank = input.getAttribute("data-intensity");
        if (flank !== selectedFlank) { draw(); return; }
        shapeState[flank].intensity = parseInt(input.value, 10);
        if (shapeState[flank].rated === false && shapeState[flank].intensity !== 0) {
          shapeState[flank].rated = true;
        }
        draw();
        renderReceipt();
      });
    });

    /* Dragging. The puck/handle is constrained to its track
       geometry throughout the drag — triangle edge, radar axis,
       compass square — so it can never strand off-track. For the
       triangle, releasing while the pointer is off the triangle
       (beyond the app's -0.05 barycentric margin) resets that
       flank to unrated, per the owner's ruling. */
    var drag = null;
    function stagePoint(e) {
      var rect = stage.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (W / rect.width),
        y: (e.clientY - rect.top) * (H / rect.height)
      };
    }
    function applyDrag(e) {
      var pt = stagePoint(e);
      if (shape === "triangle") {
        shadeFlank = drag.flank;
        var V = triVertices();
        var bary = barycentric(pt.x, pt.y, V);
        drag.outside = bary.outside;
        var w = clampedWeights(bary.raw);
        if (!bary.outside) {
          shapeState[drag.flank].vals = w;
          if (shapeState[drag.flank].rated === false) {
            shapeState[drag.flank].rated = true;
            if (!shapeState[drag.flank].intensity) shapeState[drag.flank].intensity = 70;
          }
        }
        draw({
          flank: drag.flank, outside: bary.outside,
          x: w[0] * V[0].x + w[1] * V[1].x + w[2] * V[2].x,
          y: w[0] * V[0].y + w[1] * V[1].y + w[2] * V[2].y
        });
      } else if (isRadar) {
        var RV = radarVertices(), v = RV[drag.vertex];
        var dot = (pt.x - v.cx) * Math.cos(v.angle) + (pt.y - v.cy) * Math.sin(v.angle);
        shapeState[drag.flank].vals[drag.vertex] = clamp(Math.round(dot / v.r * 100), -100, 100);
        draw();
      } else {
        var sq = compassSquare();
        shapeState[drag.flank].u = clamp((pt.x - sq.x0) / sq.s, 0, 1);
        shapeState[drag.flank].v = clamp((pt.y - sq.y0) / sq.s, 0, 1);
        draw();
      }
      renderReceipt();
    }
    function startDrag(e) {
      if (e.target && e.target.closest &&
          e.target.closest("[data-tip-name]")) return; // pole label tap opens its tip
      /* Outside the shape: not a rating drag — let the page
         scroll (no capture, no preventDefault). */
      if (!e.target || !e.target.closest ||
          !e.target.closest(".pw-shape-hit,.pw-puck")) return;
      var pt = stagePoint(e);
      /* Sticky selection (m99): the drag always edits the
         selected flank, wherever the finger lands; proximity
         to the other puck never switches it. */
      var flank = selectedFlank;
      if (isRadar) {
        var V = radarVertices();
        var best = 0, bestD = Infinity;
        V.forEach(function (v, k) {
          var s = clamp(shapeState[flank].vals[k], -100, 100) / 100;
          var d = Math.hypot(pt.x - (v.cx + (v.x - v.cx) * s), pt.y - (v.cy + (v.y - v.cy) * s));
          if (d < bestD) { bestD = d; best = k; }
        });
        drag = { id: e.pointerId, flank: flank, vertex: best, outside: false };
      } else {
        drag = { id: e.pointerId, flank: flank, outside: false };
      }
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      applyDrag(e);
      if (e.preventDefault) e.preventDefault();
    }
    function moveDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      applyDrag(e);
    }
    function endDrag(e) {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      if (shape === "triangle" && drag.outside) {
        /* Dragged off and released: reset that flank to unrated. */
        shapeState[drag.flank].vals = [1 / 3, 1 / 3, 1 / 3];
        shapeState[drag.flank].intensity = 0;
        shapeState[drag.flank].rated = false;
      }
      drag = null;
      draw();
      renderReceipt();
      if (typeof opts.onRelease === "function") opts.onRelease(detailOf());
    }
    stage.addEventListener("pointerdown", startDrag);
    stage.addEventListener("pointermove", moveDrag);
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);
    stage.addEventListener("touchmove", function (e) {
      if (drag && e.preventDefault) e.preventDefault();
    }, { passive: false });
    ["advocacy", "receptivity"].forEach(function (flank) {
      puckEls[flank].addEventListener("keydown", function (e) {
        if (flank !== selectedFlank) return;
        var step = e.shiftKey ? 0.02 : 0.06, handled = true;
        var pt = flankPoint(flank);
        if (e.key === "ArrowRight") pt.x += step * W;
        else if (e.key === "ArrowLeft") pt.x -= step * W;
        else if (e.key === "ArrowDown") pt.y += step * H;
        else if (e.key === "ArrowUp") pt.y -= step * H;
        else handled = false;
        if (!handled) return;
        e.preventDefault();
        drag = { id: -1, flank: flank, outside: false };
        var rect = stage.getBoundingClientRect();
        applyDrag({
          clientX: rect.left + pt.x * (rect.width / W),
          clientY: rect.top + pt.y * (rect.height / H)
        });
        drag = null;
        draw();
        renderReceipt();
      });
    });
    window.addEventListener("resize", function () { draw(); });
    draw();
    return shapeState;
  }

  var shapeState = null;
  var receiptSeeded = false;
  function detailOf() {
    return {
      adv: state.advRated === false ? null : state.advocacy,
      rec: state.recRated === false ? null : state.receptivity,
      advApp: state.advIntensity, recApp: state.recIntensity
    };
  }
  function rawStance() {
    function flank(lean, app, flankName, shapeSt) {
      if (isCross && lean === null) return { intensity: Math.round(app) };
      var out = { intensity: Math.round(!isCross && shapeSt ? shapeSt.intensity : app) };
      if (isCross) {
        poles.forEach(function (p, i) {
          var at = poles.length === 1 ? 0 : -100 + 200 * i / (poles.length - 1);
          var span = poles.length === 1 ? 200 : 200 / (poles.length - 1);
          var w = Math.max(0, 1 - Math.abs(lean - at) / span);
          out[p.key] = Math.round(app * w);
        });
      } else {
        shapeFlankAssignments(shape, poles, flankName, shapeSt).forEach(function (a) {
          var m = /^(.+)@(?:advocacy|receptivity)=(-?\d+)$/.exec(a);
          if (m && m[1] !== "appetite") out[m[1]] = parseInt(m[2], 10);
        });
      }
      return out;
    }
    return {
      advocacy: flank(state.advRated === false ? null : state.advocacy, state.advIntensity, "advocacy", shapeState && shapeState.advocacy),
      receptivity: flank(state.recRated === false ? null : state.receptivity, state.recIntensity, "receptivity", shapeState && shapeState.receptivity)
    };
  }
  function renderReceipt() {
    if (shape === "notice") {
      $("receipt").textContent = "No rating collected here — this widget shape is not rendered by the library yet.";
      return;
    }
    var parts;
    if (isCross) {
      var adv = state.advRated === false ? [[], []] : flankAssignments(state.advocacy, state.advIntensity, "advocacy");
      var rec = state.recRated === false ? [[], []] : flankAssignments(state.receptivity, state.recIntensity, "receptivity");
      parts = adv[0].concat(rec[0], adv[1], rec[1]);
    } else {
      parts = shapeFlankAssignments(shape, poles, "advocacy", shapeState.advocacy)
        .concat(shapeFlankAssignments(shape, poles, "receptivity", shapeState.receptivity));
    }
    if (!parts.length) {
      $("receipt").textContent = "Unrated — drag a puck into the triangle to rate. (Dragging a puck off the triangle resets that flank.)";
      if (receiptSeeded && !opts.disabled && typeof opts.onChange === "function") opts.onChange(null, null);
      receiptSeeded = true;
      return;
    }
    $("receipt").textContent = "<<<PREDICTED_RATINGS_START>>>\n" + topicId + " | " + parts.join(", ") + " | confirmed on widget by hand\n<<<PREDICTED_RATINGS_END>>>";
    if (receiptSeeded && !opts.disabled && typeof opts.onChange === "function") {
      opts.onChange(rawStance(), detailOf());
    }
    receiptSeeded = true;
  }
  if (isCross) {
    makeSlider("advocacy", "advocacy", "advIntensity", "advRated");
    makeSlider("receptivity", "receptivity", "recIntensity", "recRated");
  } else {
    root.querySelectorAll(".pw-xs").forEach(function (el) { el.hidden = true; });
    /* Polygon shapes label their own corners (with hovertips);
       the flat pole row would only duplicate them. */
    if (shape === "triangle" || RADAR_SHAPES.indexOf(shape) >= 0 || shape === "quad-compass") {
      $("poles").hidden = true;
    }
    shapeState = renderShapeWidget();
  }
  applyFlankSelection();
  renderReceipt();
  /* The receipt block is hidden; this button is how its values
     leave the form — copied to the clipboard for the chat flow,
     where they are confirmed by hand (settled form). */
  $("copy-receipt").addEventListener("click", function () {
    var text = $("receipt").textContent, status = $("copy-status"), btn = $("copy-receipt");
    function done(ok) {
      status.textContent = ok ? "Copied — paste it in the chat to confirm." : "Copy failed — your browser blocked the clipboard.";
      btn.textContent = ok ? "Copied" : "Copy receipt";
      clearTimeout(btn._ct);
      btn._ct = setTimeout(function () { btn.textContent = "Copy receipt"; status.textContent = ""; }, 3000);
    }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:absolute;left:-9999px;top:0";
        root.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        root.removeChild(ta);
        done(!!ok);
      } catch (err) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else fallback();
  });
  window.addEventListener("resize", function () {
    Object.keys(sliders).forEach(function (k) { sliders[k].render(); });
    if (shapeGhostDraw) shapeGhostDraw();
  });
  /* Live ghost update without remounting: evolving proposals move
     the overlay in place, preserving focus, scroll, pole-tip state,
     and the confirmed marker. No receipt/onChange fires. */
  function setGhost(raw) {
    ghostState = normalizeGhost(raw);
    root.classList.toggle("pw-has-ghost", !!ghostState);
    updateGhostHint();
    Object.keys(sliders).forEach(function (k) { sliders[k].render(); });
    if (shapeGhostDraw) shapeGhostDraw();
    if (typeof refreshTipReasons === "function") refreshTipReasons();
    return ghostState;
  }
  root.classList.toggle("pw-has-ghost", !!ghostState);
  container.__sxSetGhost = setGhost;
  root.__sxSetGhost = setGhost;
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
  var tip = $("tip"), tipName = $("tip-name"), tipDef = $("tip-def"),
      tipSlot = $("tip-reasons-slot"), tipClose = $("tip-close");
  var tipHideTimer = 0;
  /* Pole-tip reasons are the PRIMARY reason-selection interface
     (Steward Dance meta-feedback, 2026-12-17): each pole's tip
     carries that pole's own reasons, individually multi-selectable
     by click or mobile tap, with Steward highlights reflected live
     and kept visually/aria distinct from a person's own influential
     selections. A tap tags influential on that person's own profile
     only (host onReasonToggle) and sends nothing by itself; closing
     the tip preserves selections. Without a host handler the widget
     keeps selections internally for the mount's lifetime. */
  var internalReasonSel = {};
  var tipState = null; // {el, poleKey, flank, pinned}
  /* Reason-quality inset state: citations for this mount's skin,
     loaded lazily on first tip open (never at mount — a widget
     nobody opens a pole on fetches nothing extra). A host may
     pass opts.citations (the sidecar's citations map) preloaded.
     openSourceKeys pins a source panel open across the tip's
     rebuilds (highlight refresh, flank switch, tagging). */
  var citationSkin = /^[a-z]+capades$/.test(
    String(opts.skin || "").toLowerCase())
    ? String(opts.skin).toLowerCase() : null;
  var citationsState = opts.citations ? "loaded"
    : citationSkin ? "pending" : "unavailable";
  var citationsMap = opts.citations || null;
  var citationsRequested = false;
  var openSourceKeys = {};
  var sourcePanelSeq = 0;
  function ensureCitations() {
    if (citationsRequested || citationsState !== "pending") return;
    citationsRequested = true;
    loadCitations(citationSkin).then(function (map) {
      citationsMap = map;
      citationsState = "loaded";
    }).catch(function () {
      citationsState = "unavailable";
    }).then(function () {
      if (tipState && !tip.hidden) refreshTipReasons();
    });
  }
  function qualityOf(reason) {
    return reasonQuality(reason,
      citationsMap ? citationsMap[reason.id] || null : null,
      citationsState);
  }
  /* Citation text with its URLs as real links, built as DOM
     nodes so citation text is never interpreted as markup. */
  function appendLinkedText(parent, text) {
    String(text).split(/(https?:\/\/[^\s;,)]+)/g)
      .forEach(function (part) {
        if (!part) return;
        if (/^https?:\/\//.test(part)) {
          var a = document.createElement("a");
          a.href = part;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = part;
          parent.appendChild(a);
        } else {
          parent.appendChild(document.createTextNode(part));
        }
      });
  }
  function hideTip() {
    clearTimeout(tipHideTimer);
    tip.hidden = true; tip.style.display = "none";
    tip.classList.remove("pw-tip--reasons");
    tip.classList.remove("pw-tip--overlay");
    tipState = null;
  }
  function poleReasons(poleKey) {
    var research = topic.research || {};
    var entry = poleKey && (research[poleKey] || research.self);
    var reasons = entry && Array.isArray(entry.reasonList)
      ? entry.reasonList.filter(function (r) { return r && r.text && r.id; }) : [];
    return { reasons: reasons, topicLevel: !research[poleKey] && Boolean(research.self) && poleKey !== "self" };
  }
  function reasonStateOf(reason, poleKey, flank) {
    var st = null;
    if (typeof opts.getReasonState === "function") {
      try { st = opts.getReasonState(reason.id, poleKey, flank) || null; } catch (e) { st = null; }
    }
    if (!st) st = {};
    var selected = typeof st.selected === "boolean" ? st.selected
      : !!internalReasonSel[reason.id + "|" + flank];
    return {
      selected: selected,
      inferred: !!st.inferred,
      inferredIncluded: st.inferredIncluded !== false,
      highlightState: st.highlightState === "discussed" || st.highlightState === "prompted"
        ? st.highlightState : null,
      current: !!st.current, earlier: !!st.earlier, flash: !!st.flash,
      highlightSeq: st.highlightSeq != null ? st.highlightSeq : null
    };
  }
  function buildTipReasons() {
    tipSlot.innerHTML = "";
    if (!tipState || !tipState.poleKey) return;
    var found = poleReasons(tipState.poleKey);
    var reasons = found.reasons;
    tip.classList.toggle("pw-tip--reasons", reasons.length > 0);
    if (!reasons.length) return;
    if (reasons.some(function (r) {
      return qualityOf(r).kind === "checking";
    })) ensureCitations();
    var poleKey = tipState.poleKey;
    var wrap = document.createElement("div"); wrap.className = "pw-tip-reasons";
    var head = document.createElement("div"); head.className = "pw-tip-reasons-head";
    head.textContent = (found.topicLevel ? "Reasons people give for this topic" : "Reasons for this pole") +
      (opts.disabled ? " — read-only on this device" : "");
    wrap.appendChild(head);
    /* Legend/explanation is NOT in the window body (Jason,
       2026-12-19): it lives in the hover tip over the pole-name
       heading (title set in show()), so the window's space goes
       to the reasons. Reasons live ONLY here (triple-duplication
       cut); advocacy/receptivity switch with the flank toggle
       below — the same control on desktop hover and the mobile
       overlay — never a stacked advocacy-then-receptivity list.
       Discussed reasons are lifted to the top of their flank. */
    var flanks = (!isSingle && (poleKey === "give" || poleKey === "receive"))
      ? [[poleKey, poleKey === "give" ? "Give" : "Receive"]]
      : [["advocacy", flankLabels.advocacy],
         ["receptivity", flankLabels.receptivity]];
    if (!flanks.some(function (pair) { return pair[0] === tipState.flank; }))
      tipState.flank = flanks[0][0];
    if (flanks.length > 1) {
      var toggle = document.createElement("div");
      toggle.className = "pw-tip-flanks";
      toggle.setAttribute("role", "group");
      toggle.setAttribute("aria-label", "Reasons flank");
      flanks.forEach(function (pair) {
        var flankName = pair[0];
        var discussedHere = reasons.some(function (r) {
          return reasonStateOf(r, poleKey, flankName).current;
        });
        var tb = document.createElement("button");
        tb.type = "button";
        tb.className = "pw-tip-flank";
        tb.setAttribute("data-tip-flank-toggle", flankName);
        tb.setAttribute("aria-pressed",
          tipState.flank === flankName ? "true" : "false");
        tb.textContent = (flankName === "receptivity" ? "○ " : "● ") + pair[1] +
          (discussedHere ? " · discussing" : "");
        tb.addEventListener("click", function (ev) {
          ev.stopPropagation();
          clearTimeout(tipHideTimer);
          if (tipState.flank === flankName) return;
          tipState.flank = flankName;
          buildTipReasons();
          var next = tipSlot.querySelector(
            '[data-tip-flank-toggle="' + flankName + '"]');
          if (next) next.focus();
        });
        toggle.appendChild(tb);
      });
      wrap.appendChild(toggle);
    }
    var list = document.createElement("div"); list.className = "pw-tip-reasons-list";
    flanks.filter(function (pair) { return pair[0] === tipState.flank; })
    .forEach(function (pair) {
      var flank = pair[0];
      var ordered = reasons.map(function (r, i) {
        var st = reasonStateOf(r, poleKey, flank);
        return { r: r, i: i, st: st,
          bucket: st.current ? 0 : (st.inferred || st.highlightState || st.earlier) ? 1 : 2 };
      }).sort(function (a, b) { return a.bucket - b.bucket || a.i - b.i; });
      ordered.forEach(function (item) {
        var r = item.r, st = item.st;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pw-tip-reason" +
          (st.selected ? " is-selected" : "") +
          (st.inferred ? " is-inferred" + (st.inferredIncluded ? " is-inferred-included" : " is-inferred-excluded") : "") +
          (st.highlightState ? " is-highlighted is-highlighted-" + st.highlightState : "") +
          (st.current ? " is-current" : st.earlier ? " is-earlier" : "") +
          (st.flash ? " is-flash" : "");
        b.setAttribute("data-tip-reason-id", r.id);
        b.setAttribute("data-tip-reason-pole", poleKey);
        b.setAttribute("data-tip-reason-flank", flank);
        b.setAttribute("aria-pressed", String(st.selected || (st.inferred && st.inferredIncluded)));
        if (st.inferred) b.setAttribute("data-tip-reason-inferred", st.inferredIncluded ? "included" : "excluded");
        if (opts.disabled) b.disabled = true;
        var stateText = st.highlightState === "discussed"
          ? (st.current ? "Steward is discussing this now" : "Steward discussed this earlier")
          : st.highlightState === "prompted"
          ? (st.current ? "Steward is prompting this for consideration" : "Steward prompted this earlier")
          : "not discussed yet";
        var quality = qualityOf(r);
        b.setAttribute("data-tip-reason-quality", quality.kind);
        b.setAttribute("aria-label", r.text + " — " + stateText +
          (st.selected ? "; you tagged it influential"
            : st.inferred ? "; Steward inferred this may be influential, unconfirmed; tap to " +
              (st.inferredIncluded ? "exclude it from the ghost proposal" : "include it in the ghost proposal")
            : "; tap to tag influential") +
          "; " + (quality.kind === "sourced"
            ? "sourced, source available from the Sourced inset"
            : quality.kind === "draft"
            ? "draft, no stored citation; detail in the Draft inset"
            : quality.kind === "checking"
            ? "source being checked"
            : "source record unavailable here"));
        var mark = document.createElement("span");
        mark.className = "pw-tip-reason-mark"; mark.setAttribute("aria-hidden", "true");
        mark.textContent = st.selected ? "✓" : (st.inferred ? "◐" : (st.highlightState ? "●" : "○"));
        var text = document.createElement("span");
        text.className = "pw-tip-reason-text"; text.textContent = r.text;
        b.appendChild(mark); b.appendChild(text);
        /* Grey meta line only when it says something (Jason
           2026-12-20, live Quest room: a grey "not discussed yet"
           under every reason doubled the tip's height). The
           default state is already carried by the ○ mark and the
           absence of shading; discussed/prompted words stay (they
           distinguish discussed from prompted, now from earlier),
           as do selected/inferred confirmations. The aria-label
           above keeps the full state for assistive tech either
           way. */
        if (st.highlightState || st.selected || st.inferred) {
          var meta = document.createElement("span");
          meta.className = "pw-tip-reason-meta";
          meta.textContent = (st.highlightState ? stateText : "") +
            (st.selected
              ? (st.highlightState ? " · " : "") +
                "✓ influential in your pole selection"
              : st.inferred
              ? (st.highlightState ? " · " : "") +
                "◐ inferred influential — unconfirmed" +
                (st.inferredIncluded ? " · included in ghost"
                                     : " · excluded from ghost")
              : "");
          b.appendChild(meta);
        }
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          clearTimeout(tipHideTimer);
          var key = r.id + "|" + flank;
          if (typeof opts.onReasonToggle === "function") {
            opts.onReasonToggle({ reasonId: r.id, poleKey: poleKey, flank: flank, text: r.text });
          } else if (internalReasonSel[key]) delete internalReasonSel[key];
          else internalReasonSel[key] = true;
          refreshTipReasons();
        });
        /* Quality inset: a sibling of the reason button, never
           nested inside it, so showing a source can never tag
           the reason influential (and it stays live on a
           read-only device where tagging is disabled). Word +
           icon + border style carry the distinction, never
           colour alone: § Sourced solid, ✎ Draft dashed and
           striped, § Source…/Source? dotted. Hover or focus
           previews the source panel; tap/click/Enter pins it;
           tap again or Escape closes it. */
        var row = document.createElement("div");
        row.className = "pw-tip-reason-row";
        var sourceKey = r.id + "|" + flank;
        var panelId = "pw-tip-source-" + (++sourcePanelSeq);
        var inset = document.createElement("button");
        inset.type = "button";
        inset.className = "pw-tip-reason-quality is-" + quality.kind;
        inset.setAttribute("data-tip-source-for", r.id);
        inset.setAttribute("data-tip-source-flank", flank);
        inset.setAttribute("aria-expanded",
          openSourceKeys[sourceKey] ? "true" : "false");
        inset.setAttribute("aria-controls", panelId);
        inset.setAttribute("aria-label",
          (quality.kind === "sourced"
            ? "Show the source for this reason"
            : quality.kind === "draft"
            ? "Why this reason is a draft"
            : "About this reason's source") +
          ": " + r.text);
        var insetIcon = document.createElement("span");
        insetIcon.setAttribute("aria-hidden", "true");
        insetIcon.textContent = quality.icon + " ";
        inset.appendChild(insetIcon);
        inset.appendChild(document.createTextNode(quality.label));
        var panel = document.createElement("div");
        panel.className = "pw-tip-reason-source is-" + quality.kind;
        panel.id = panelId;
        panel.setAttribute("role", "note");
        panel.setAttribute("aria-label",
          quality.label + " — source detail for this reason");
        var detail = document.createElement("span");
        detail.textContent = quality.detail +
          (quality.citation || quality.url ? " " : "");
        panel.appendChild(detail);
        if (quality.citation) {
          appendLinkedText(panel, quality.citation);
        }
        if (quality.url &&
            !(quality.citation &&
              quality.citation.indexOf(quality.url) >= 0)) {
          if (quality.citation) {
            panel.appendChild(document.createTextNode(" "));
          }
          appendLinkedText(panel, quality.url);
        }
        function setSourceOpen(open, pin) {
          if (pin) {
            if (open) openSourceKeys[sourceKey] = true;
            else delete openSourceKeys[sourceKey];
          }
          row.classList.toggle("is-source-open", open);
          inset.setAttribute("aria-expanded",
            open ? "true" : "false");
        }
        if (openSourceKeys[sourceKey]) {
          row.classList.add("is-source-open");
        }
        inset.addEventListener("click", function (ev) {
          ev.stopPropagation();
          clearTimeout(tipHideTimer);
          setSourceOpen(!openSourceKeys[sourceKey], true);
        });
        inset.addEventListener("mouseenter", function () {
          clearTimeout(tipHideTimer);
          setSourceOpen(true, false);
        });
        row.addEventListener("mouseleave", function () {
          if (!openSourceKeys[sourceKey]) {
            setSourceOpen(false, false);
          }
        });
        inset.addEventListener("focus", function () {
          clearTimeout(tipHideTimer);
          setSourceOpen(true, false);
        });
        row.addEventListener("focusout", function (ev) {
          if (!openSourceKeys[sourceKey] &&
              !(ev.relatedTarget &&
                row.contains(ev.relatedTarget))) {
            setSourceOpen(false, false);
          }
        });
        row.addEventListener("keydown", function (ev) {
          if (ev.key === "Escape" &&
              row.classList.contains("is-source-open")) {
            ev.stopPropagation();
            setSourceOpen(false, true);
            inset.focus();
          }
        });
        row.appendChild(b);
        row.appendChild(inset);
        row.appendChild(panel);
        list.appendChild(row);
      });
    });
    wrap.appendChild(list);
    tipSlot.appendChild(wrap);
  }
  /* Live highlight refresh: rebuild the open tip's reason list in
     place (scroll + focus preserved) so Steward highlights land
     without closing/reopening. Hosts call this through the mount
     container handle. */
  function refreshTipReasons() {
    if (typeof syncPoleFlash === "function") syncPoleFlash();
    if (!tipState || tip.hidden) return false;
    var oldList = tipSlot.querySelector(".pw-tip-reasons-list");
    var scrollTop = oldList ? oldList.scrollTop : 0;
    var active = document.activeElement &&
      tip.contains(document.activeElement)
      ? document.activeElement : null;
    var focusId = active
      ? active.getAttribute("data-tip-reason-id") : null;
    var focusSourceId = active
      ? active.getAttribute("data-tip-source-for") : null;
    var focusFlank = active
      ? active.getAttribute("data-tip-source-flank") : null;
    buildTipReasons();
    var list = tipSlot.querySelector(".pw-tip-reasons-list");
    if (list) list.scrollTop = scrollTop;
    if (list && (focusId || focusSourceId)) {
      var next = focusSourceId
        ? list.querySelector('[data-tip-source-for="' +
            focusSourceId + '"][data-tip-source-flank="' +
            focusFlank + '"]')
        : list.querySelector(
            '[data-tip-reason-id="' + focusId + '"]');
      if (next) next.focus();
    }
    return true;
  }

  /* Facilitator pole pulse (Jason 2026-12-19, live-ratified):
     while the facilitator is talking about a pole — its reasons
     are the CURRENT highlight batch — that pole pulses
     continuously, so the participant sees at a glance which pole
     is being talked about. Only currently-discussed poles pulse:
     earlier highlighted reasons stay marked in the lists but
     their pole stops pulsing when discussion moves on, and a
     general discussion with no current pole pulses nothing.
     Tapping the pulsing pole pins its tip (discussed reasons
     lifted first there) and stops its pulse; a fresh highlight
     batch for that pole (new highlightSeq, e.g. re-highlighting
     the same reasons) pulses it again. Client-side only, from
     the existing getReasonState highlight state — no new server
     traffic. Reduced-motion gets a static outline instead.
     Live bug this replaces: a 3-cycle flash gated by a "seen"
     flag that a pole tap set permanently while the pole stayed
     highlighted, so re-highlights never pulsed again and the
     brief flash was simply never seen on the phone. */
  var poleFlashSeen = {};
  var polePulseEpisode = {};
  function syncPoleFlash() {
    var current = {};
    poles.forEach(function (pole) {
      var effKey = isSingle ? singlePoleKey : pole.key;
      var found = poleReasons(effKey);
      var episode = null;
      var hit = found.reasons.some(function (r) {
        return ["advocacy", "receptivity", "give", "receive"].some(function (flank) {
          var st = reasonStateOf(r, effKey, flank);
          if (!st.current) return false;
          episode = st.highlightSeq != null ? "seq:" + st.highlightSeq
            : "reasons:" + r.id + "|" + flank;
          return true;
        });
      });
      if (hit) current[effKey] = episode;
    });
    poles.forEach(function (pole) {
      var k = isSingle ? singlePoleKey : pole.key;
      if (!(k in current)) {
        delete poleFlashSeen[k];
        delete polePulseEpisode[k];
      } else if (polePulseEpisode[k] !== current[k]) {
        polePulseEpisode[k] = current[k];
        delete poleFlashSeen[k];
      }
    });
    root.querySelectorAll("[data-tip-pole]").forEach(function (el) {
      var k = el.getAttribute("data-tip-pole");
      var on = (k in current) && !poleFlashSeen[k];
      el.classList.toggle("is-pole-flash", on);
      if (on) {
        el.setAttribute("data-pole-flash", "true");
        var label = el.getAttribute("data-tip-name") || k;
        el.setAttribute("aria-label", label +
          " — the Sage is discussing reasons for this pole; tap to see them");
      } else {
        el.removeAttribute("data-pole-flash");
        el.removeAttribute("aria-label");
      }
    });
  }
  syncPoleFlash();
  container.__sxRefreshPoleTipReasons = refreshTipReasons;
  root.__sxRefreshPoleTipReasons = refreshTipReasons;
  tipClose.addEventListener("click", function (ev) { ev.stopPropagation(); hideTip(); });
  /* Tap the overlay's own surface (not a reason) to dismiss —
     but a scroll drag is not a tap: movement past a few px
     suppresses the click so scrolling never dismisses or tags. */
  var tipPress = null;
  tip.addEventListener("pointerdown", function (ev) {
    tipPress = { x: ev.clientX, y: ev.clientY };
  });
  tip.addEventListener("click", function (ev) {
    if (tipPress && Math.hypot(ev.clientX - tipPress.x,
        ev.clientY - tipPress.y) > 12) {
      ev.stopPropagation(); ev.preventDefault();
    }
  }, true);
  tip.addEventListener("click", function (ev) {
    if (tipPress && Math.hypot(ev.clientX - tipPress.x,
        ev.clientY - tipPress.y) > 12) {
      ev.stopPropagation(); ev.preventDefault(); tipPress = null; return;
    }
    tipPress = null;
    if (tipState && tipState.pinned &&
        tip.classList.contains("pw-tip--overlay") &&
        !ev.target.closest("button")) hideTip();
  });
  if (opts.disabled) {
    root.querySelectorAll(".pw-puck,.pw-unipolar-puck,input[type=\"range\"]")
      .forEach(function (el) { el.disabled = true; });
    root.querySelectorAll(".pw-xs-puck").forEach(function (el) {
      el.setAttribute("tabindex", "-1");
      el.setAttribute("aria-disabled", "true");
    });
  }
  tip.addEventListener("mouseenter", function () { clearTimeout(tipHideTimer); });
  tip.addEventListener("wheel", function () { clearTimeout(tipHideTimer); },
    { passive: true });
  tip.addEventListener("mouseleave", function () {
    if (tipState && tipState.pinned) return;
    /* Grace, not instant vanish: slipping off the edge while
       scrolling/reading must not kill the window. */
    clearTimeout(tipHideTimer);
    tipHideTimer = setTimeout(function () {
      if (!(tipState && tipState.pinned) && !tip.matches(":hover") &&
          !(document.activeElement && tip.contains(document.activeElement))) hideTip();
    }, 450);
  });
  root.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !tip.hidden) { ev.stopPropagation(); hideTip(); }
  });
  document.addEventListener("pointerdown", function (ev) {
    if (!root.isConnected || tip.hidden || !tipState || !tipState.pinned) return;
    if (tip.contains(ev.target) || (tipState.el && tipState.el.contains(ev.target))) return;
    hideTip();
  }, true);
  /* One reasons popover element serves every pole label: the
     poles-row label AND the triangle corner for the same pole
     both keep their tip wiring and open the same single tip
     (Jason 2026-12-19 live bug: stripping duplicate labels
     removed the corner buttons' tip attributes, so tapping a
     triangle pole fell through to stage drag and slung the
     rating puck instead of showing that pole's reasons). */
  root.querySelectorAll("[data-tip-name]").forEach(function (el) {
    function show(pin) {
      var poleKey = el.getAttribute("data-tip-pole");
      var flank = (!isSingle && (poleKey === "give" || poleKey === "receive")) ? poleKey
        : (el.getAttribute("data-tip-flank") || "advocacy");
      var same = tipState && tipState.el === el && !tip.hidden;
      tipState = { el: el, poleKey: poleKey, flank: same ? tipState.flank : flank,
        pinned: !!(pin || (same && tipState.pinned)) };
      tipName.textContent = el.getAttribute("data-tip-name");
      tipName.style.color = el.getAttribute("data-tip-color") || "";
      tipDef.textContent = el.getAttribute("data-tip-def");
      /* Legend home (Jason, 2026-12-19): the hover tip over the
         pole name — definition plus how to read the reasons —
         not the reasons window body. */
      tipName.title = [el.getAttribute("data-tip-def") || "",
        "Tap a reason to tag it influential in your pole selection " +
        "(private; a tap sends nothing). ● shaded = Steward is " +
        "discussing/prompting it · ◐ violet dashed = Steward inferred " +
        "it may be influential (unconfirmed) · ✓ = you tagged it " +
        "influential. A highlight or inference is not endorsement."]
        .filter(Boolean).join("\n\n");
      tip.setAttribute("aria-label", el.getAttribute("data-tip-name") || "Pole");
      var reasons = poleKey ? poleReasons(poleKey).reasons : [];
      /* Open on the flank being discussed, so discussed reasons
         are lifted in view, not hidden behind the toggle. */
      if (poleKey && reasons.length && !same) {
        ["advocacy", "receptivity"].forEach(function (fl) {
          if (reasons.some(function (r) {
            return reasonStateOf(r, poleKey, fl).current;
          })) tipState.flank = fl;
        });
      }
      buildTipReasons();
      tip.hidden = false;
      tip.style.display = "grid";
      clearTimeout(tipHideTimer);
      /* Pinned reasons = near-full-screen overlay covering the
         widget (Jason 2026-12-19): big, readable, clamped in the
         viewport, scrolls internally, tap to dismiss. Hover tips
         keep the small placement below. */
      /* A hover/focus re-show of the already-pinned tip (touch
         compat mouseenter after the tap) must not strip the
         overlay back to the hover window. */
      var overlay = !!((pin || (same && tipState.pinned)) &&
        reasons.length);
      tip.classList.toggle("pw-tip--overlay", overlay);
      if (overlay) {
        tip.style.left = ""; tip.style.top = "";
        return;
      }
      if (reasons.length) {
        /* Large fixed window (CSS .pw-tip--reasons): viewport-
           clamped for every pole, top pole included — no
           pole-anchored placement to fall half off screen. */
        tip.style.left = ""; tip.style.top = "";
        return;
      }
      var r = el.getBoundingClientRect(), rr = root.getBoundingClientRect();
      var tr2 = tip.getBoundingClientRect();
      var x = Math.min(Math.max(12, r.left - rr.left),
        Math.max(12, rr.width - tr2.width - 12));
      var y = r.bottom - rr.top + 8;
      var maxY = innerHeight - tr2.height - 8 - rr.top;
      if (y > maxY) y = Math.max(8 - rr.top, r.top - rr.top - tr2.height - 8);
      tip.style.left = x + "px";
      tip.style.top = y + "px";
    }
    function hide(ev) {
      if (tipState && tipState.pinned) return;
      if (ev && ev.relatedTarget && tip.contains(ev.relatedTarget)) return;
      // Reasons tip: 450ms grace to travel label -> tip, matching
      // the app hovertip; entering the tip cancels the hide.
      if (tip.classList.contains("pw-tip--reasons")) {
        clearTimeout(tipHideTimer);
        tipHideTimer = setTimeout(function () {
          if (!(tipState && tipState.pinned) && !tip.matches(":hover") &&
              !(document.activeElement && tip.contains(document.activeElement))) hideTip();
        }, 450);
        return;
      }
      hideTip();
    }
    /* Touch tap sequence (Jason 2026-12-20, live Quest room):
       compat mouseenter/focus fires between pointerup and click;
       opening the hover tip there covers the pole, so the click
       retargets onto a reason under the finger — tagging it
       influential unasked — and the tip never pins as the
       scrollable overlay. Suppress hover/focus show briefly
       after a touch press so the click lands on the pole and
       pins. Desktop hover (no touch press) is unchanged. */
    var touchPressAt = 0;
    function hoverShow() {
      if (Date.now() - touchPressAt < 800) return;
      show(false);
    }
    el.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "touch") touchPressAt = Date.now();
      ev.stopPropagation();
    });
    el.addEventListener("mouseenter", hoverShow);
    el.addEventListener("mouseleave", hide);
    el.addEventListener("focus", hoverShow);
    el.addEventListener("blur", hide);
    /* Mobile tap (and click) pins the pole tip open so reasons can
       be multi-selected; tapping the pole again closes it and
       selections are preserved either way. */
    el.addEventListener("click", function (ev) {
      // Tap/click reliably pins the tip (Jason 2026-12-19: pole
      // hovertips were almost impossible to activate on touch).
      ev.stopPropagation();
      var flashPole = el.getAttribute("data-tip-pole");
      if (flashPole && typeof syncPoleFlash === "function") {
        poleFlashSeen[flashPole] = true;
        syncPoleFlash();
      }
      if (tipState && tipState.el === el && tipState.pinned && !tip.hidden) hideTip();
      else show(true);
    });
  });
}

window.SXPlacardWidget = {
  SKINS: SKINS,
  loadSkin: loadSkin,
  loadCitations: loadCitations,
  reasonQuality: reasonQuality,
  collectTopics: collectTopics,
  findTopic: findTopic,
  mount: mount,
  /* Pure helpers, exposed for the Node census/receipt suite. */
  shapeOf: shapeOf,
  parsePoleSeeds: parsePoleSeeds,
  shapeFlankAssignments: shapeFlankAssignments,
  singleCrossGeometry: singleCrossGeometry
};
})();
