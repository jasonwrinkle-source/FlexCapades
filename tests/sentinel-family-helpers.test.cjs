"use strict";
/* Phase 1 slice D: shared helpers for the 10h/10j/10k/10l family
   live in 10h0-sentinel-helpers.js. These harness tests pin the
   helpers' behavior, including the three cleanId variants that
   were deliberately NOT unified (different semantics), and the
   byte-exact output of the disclosure/switch/tooltip builders
   against the hand-rolled constructions they replaced. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const h = require("../app/js/modules/10h0-sentinel-helpers.js");

test("esc: canonical family escaper, apostrophe included", () => {
  assert.equal(h.esc('<a href="x">&\''),
    "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  assert.equal(h.esc(null), "");
  assert.equal(h.esc(undefined), "");
  assert.equal(h.esc(42), "42");
  assert.equal(h.esc("plain"), "plain");
});

test("sxLocalStore: runtime Storage.local wins when present", () => {
  const calls = [];
  global.window = { SexcapadesRuntime: { Storage: { local: {
    get: (k) => { calls.push(["get", k]); return "v"; },
    set: (k, v) => calls.push(["set", k, v]),
    remove: (k) => calls.push(["remove", k])
  } } } };
  try {
    const store = h.sxLocalStore();
    assert.equal(store.get("k1"), "v");
    store.set("k2", "x");
    store.remove("k3");
    assert.deepEqual(calls,
      [["get", "k1"], ["set", "k2", "x"], ["remove", "k3"]]);
  } finally { delete global.window; }
});

test("sxLocalStore: raw localStorage fallback under Node", () => {
  const backing = {};
  global.localStorage = {
    getItem: (k) => (k in backing ? backing[k] : null),
    setItem: (k, v) => { backing[k] = String(v); },
    removeItem: (k) => { delete backing[k]; }
  };
  try {
    const store = h.sxLocalStore();
    assert.equal(store.get("missing"), null);
    store.set("a", "1");
    assert.equal(store.get("a"), "1");
    store.remove("a");
    assert.equal(store.get("a"), null);
  } finally { delete global.localStorage; }
});

test("cleanId variants: kept distinct, verbatim semantics", () => {
  const { cleanIdToken, cleanIdTrimmed, cleanIdSlug } = h;
  // Token (was 10h4 ledger): coercion, charset, 1-80, null.
  assert.equal(cleanIdToken("topic-1.2:a_b"), "topic-1.2:a_b");
  assert.equal(cleanIdToken("-leading"), "-leading");
  assert.equal(cleanIdToken(42), "42");
  assert.equal(cleanIdToken("has space"), null);
  assert.equal(cleanIdToken(""), null);
  assert.equal(cleanIdToken(null), null);
  assert.equal(cleanIdToken("x".repeat(81)), null);
  // Trimmed (was 10h5 charter): strings only, any content, null.
  assert.equal(cleanIdTrimmed("  topic one  "), "topic one");
  assert.equal(cleanIdTrimmed("has space"), "has space");
  assert.equal(cleanIdTrimmed(42), null);
  assert.equal(cleanIdTrimmed("   "), null);
  assert.equal(cleanIdTrimmed(null), null);
  assert.equal(cleanIdTrimmed("x".repeat(200)), "x".repeat(200));
  // Slug (was 10h6 changed-mind): collapse, 160 slice, "" reject.
  assert.equal(cleanIdSlug("  topic-1  "), "topic-1");
  assert.equal(cleanIdSlug("-leading"), "");
  assert.equal(cleanIdSlug("has space"), "");
  assert.equal(cleanIdSlug(42), "42");
  assert.equal(cleanIdSlug(null), "");
  assert.equal(cleanIdSlug("a" + "b".repeat(200)).length, 160);
  // The differences are the point: same input, three answers.
  assert.equal(cleanIdToken("-x"), "-x");
  assert.equal(cleanIdTrimmed("-x"), "-x");
  assert.equal(cleanIdSlug("-x"), "");
});

test("sxTooltipAttr: leading space, text escaped", () => {
  assert.equal(h.sxTooltipAttr('Say "hi" <now>'),
    ' data-ui-tooltip="Say &quot;hi&quot; &lt;now&gt;"');
  assert.equal(h.sxTooltipAttr("it's"),
    ' data-ui-tooltip="it&#39;s"');
});

test("sxDisclosureHtml: byte-exact vs hand-rolled form", () => {
  assert.equal(
    h.sxDisclosureHtml({ attrs: "data-conv-aggregate",
      summaryHtml: "Sage view", bodyHtml: "<p>x</p>" }),
    "<details data-conv-aggregate><summary>Sage view" +
    "</summary><p>x</p></details>");
  assert.equal(
    h.sxDisclosureHtml({ attrs: "data-lg-panel", open: true,
      summaryAttrs: h.sxTooltipAttr("tip"),
      summaryHtml: "Breakout groups", bodyHtml: "" }),
    '<details data-lg-panel open><summary ' +
    'data-ui-tooltip="tip">Breakout groups</summary></details>');
  assert.equal(
    h.sxDisclosureHtml({ attrs: 'class="sentinel-disclosure" ' +
        "data-room-agenda-preview",
      summaryAttrs: "data-room-agenda-summary" +
        h.sxTooltipAttr("Recommended topics."),
      summaryHtml: "<strong>Agenda</strong>", bodyHtml: "<ol></ol>" }),
    '<details class="sentinel-disclosure" ' +
    "data-room-agenda-preview><summary " +
    'data-room-agenda-summary data-ui-tooltip="Recommended ' +
    'topics."><strong>Agenda</strong></summary><ol></ol>' +
    "</details>");
});

test("sxSwitchHtml: byte-exact vs hand-rolled switches", () => {
  // Setter shape: header title, hinted buttons, raw labels.
  assert.equal(
    h.sxSwitchHtml({
      label: "Setter",
      headerTitleHtml: "Setter: On carries the guide.",
      ariaLabel: "Setter on or off",
      attr: "data-room-setter",
      options: [
        { key: "on", labelHtml: "On", active: true,
          hint: "Carry it." },
        { key: "off", labelHtml: "Off", active: false,
          hint: "Drop it." }
      ] }),
    '<p class="safety-hint"><strong title="Setter: On ' +
    'carries the guide.">Setter</strong></p>' +
    '<div class="safety-row" role="group" ' +
    'aria-label="Setter on or off">' +
    '<button type="button" class="action-btn primary" ' +
    'data-room-setter="on" aria-pressed="true" ' +
    'title="Carry it.">On</button>' +
    '<button type="button" class="action-btn" ' +
    'data-room-setter="off" aria-pressed="false" ' +
    'title="Drop it.">Off</button></div>');
  // Facilitator shape: no button titles, escaped labels.
  assert.equal(
    h.sxSwitchHtml({
      headerHtml: '<p class="safety-hint"><strong' +
        h.sxTooltipAttr("Host setup.") +
        ">Host setup</strong></p>",
      ariaLabel: "Sage mode",
      attr: "data-room-facilitator-mode",
      options: [{ key: "guide", label: "Guide <lead>",
        active: true }] }),
    '<p class="safety-hint"><strong ' +
    'data-ui-tooltip="Host setup.">Host setup</strong></p>' +
    '<div class="safety-row" role="group" ' +
    'aria-label="Sage mode">' +
    '<button type="button" class="action-btn primary" ' +
    'data-room-facilitator-mode="guide" aria-pressed="true">' +
    "Guide &lt;lead&gt;</button></div>");
});

test("family modules carry no local esc/cleanId/sxLocalStore", () => {
  const family = [
    "10h-sentinel-room.js", "10h1-sentinel-door.js",
    "10h2-sentinel-agenda.js", "10h4-conversational-ledger.js",
    "10h5-group-consent-charter.js", "10h6-changed-mind.js",
    "10j-convergence.js", "10k-life-groups.js",
    "10l-avatar-stage.js"
  ];
  for (const name of family) {
    const src = fs.readFileSync("app/js/modules/" + name, "utf8");
    assert.ok(!/function (esc|cleanId|sxLocalStore)\s*\(/.test(src),
      name + " still defines a local helper copy");
    // 10h-sentinel-room.js is now a thin wiring entry; 10h56 resolves 10h0-sentinel-helpers.js.
    const resolveSrc = name === "10h-sentinel-room.js"
      ? fs.readFileSync("app/js/modules/10h56-sentinel-wiring-a.js", "utf8")
      : src;
    assert.ok(resolveSrc.includes("10h0-sentinel-helpers.js"),
      name + " does not resolve the shared helpers");
  }
});
