"use strict";
/* Wire click action map (2026-12-22): the card click handler
   in 10h41-sentinel-wire.js is a declarative ordered
   [selector, handler] map replacing the former if/else-if
   chain. These tests behavior-test dispatch through the
   real wire() with a fake card/target (order, session gate,
   fallthrough of the custom [null, step] entries, matched
   handler stops), and pin the full entry order against the
   sequence recorded from the former chain. "@..." entries
   are the custom steps: @gate = if (!ui.session) return;
   @agenda = handleAgendaControlClick(t); @reason = reason
   chip closest; @closest:<sel> = t.closest(<sel>) branch. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const EXPECTED = [
  "[data-room-facilitator-mode]",
  "[data-room-confirm-join]",
  "[data-room-go-group]",
  "[data-room-steward-byok-manage]",
  "@gate",
  "[data-room-rate-here]",
  "[data-room-console-only]",
  "[data-room-all-people-stager]",
  "[data-room-followup-speaker]",
  "[data-room-private-question]",
  "[data-room-respond-tab]",
  "[data-room-sources-toggle]",
  "[data-room-signal-reasons]",
  "[data-room-review-prev],[data-room-review-next],[data-room-review-live]",
  "@agenda",
  "[data-room-ghost-confirm]",
  "[data-room-ghost-dismiss]",
  "@reason",
  "[data-room-leave]",
  "[data-room-sync-keep]",
  "[data-room-sync-take]",
  "[data-room-enroll-device]",
  "[data-room-invite-roster]",
  "[data-room-admit]",
  "[data-room-reject]",
  "[data-room-remove-person]",
  "[data-room-remove-staged]",
  "[data-room-use-window]",
  "[data-room-verify-window]",
  "[data-room-promote-topic]",
  "[data-room-veto-topic]",
  "[data-room-allow-config]",
  "[data-room-reject-config]",
  "[data-room-set-first-topic]",
  "[data-room-suggest-facilitator]",
  "[data-room-nudge-stay]",
  "[data-room-nudge-next]",
  "[data-room-nudge-wrapup]",
  "[data-room-nudge-topic]",
  "[data-room-nudge-clear]",
  "[data-room-repair]",
  "[data-room-steelman-offered]",
  "[data-room-steelman-completed]",
  "[data-room-followup-schedule]",
  "[data-room-followup-cancel]",
  "[data-room-followup-return]",
  "[data-room-pause]",
  "[data-room-resume]",
  "[data-room-breakout-start]",
  "[data-room-breakout-reconvene]",
  "[data-room-breakout-copy]",
  "[data-room-canonical-offer]",
  "[data-room-canonical-copy]",
  "[data-room-voice-enable]",
  "[data-room-voice-disable]",
  "[data-room-voice-setup-submit]",
  "[data-room-discord-qr-dismiss]",
  "[data-room-voice-transport]",
  "[data-room-voice-reveal]",
  "[data-room-voice-key-copy]",
  "[data-room-voice-key-forget]",
  "[data-room-voice-toggle]",
  "[data-room-voice-mute]",
  "[data-room-voice-help]",
  "[data-room-voice-mix-mode]",
  "[data-room-voice-mix-resume]",
  "[data-room-facilitator-bridge]",
  "@closest:[data-room-mcp-copy]",
  "@closest:[data-room-interview-me]",
  "[data-room-mcp-stop]",
  "[data-room-private-catchup]",
  "[data-room-im-lost]",
  "[data-room-doorbell-copy]",
  "[data-room-doorbell-dismiss]",
  "[data-conv-misheard],[data-conv-private-channel],[data-conv-mode],[data-conv-changed],[data-conv-carryover-save],[data-conv-carryover-open],[data-conv-follow],[data-conv-charter-confirm],[data-conv-charter-clear],[data-conv-captions-toggle],[data-conv-evidence-btn],[data-conv-decided-set],[data-conv-propose-close],[data-conv-close-confirm],[data-conv-close-decline],[data-conv-session-publish],[data-conv-session-revoke],[data-group-repair-step],[data-group-repair-let-go]",
  "[data-lg-cong-create],[data-lg-group-create],[data-lg-join],[data-lg-surface],[data-lg-optin],[data-lg-leave],[data-lg-share],[data-lg-vote],[data-lg-culminate],[data-lg-park],[data-lg-agent-invite],[data-lg-flag],[data-lg-cong-rename-save],[data-lg-reconvene],[data-lg-share-default]",
  "[data-av-hide],[data-av-swap],[data-av-fullscreen],[data-av-fullscreen-close]",
  "[data-flow-marker]",
  "[data-flow-asker-confirm]",
  "[data-flow-record-commitment]",
  "[data-flow-commitment-response]",
  "[data-carryback-add]",
  "[data-carryback-share]",
  "[data-decision-reaction]",
  "[data-decision-input-send]",
  "[data-decision-propose]",
  "[data-decision-owner-save]",
  "[data-decision-advance]",
  "[data-room-mod-mute]",
  "[data-room-mod-nudge]",
  "[data-room-pulse-clear]",
  "[data-room-private-catchup-offer]",
  "[data-room-voice-accept]",
  "[data-room-send-message-voice]",
  "[data-room-wrapup-text]",
  "[data-room-wrapup-voice]",
  "[data-room-park-message]",
  "[data-room-mailbox-message]",
  "[data-room-send-message]",
  "[data-private-answer]",
  "[data-ix-action]",
  "[data-room-tabletop-choice]",
  "[data-room-tabletop-free-send]",
  "[data-room-tabletop-roll]",
  "[data-room-tabletop-physical-send]",
  "[data-room-refresh-expected]",
  "[data-room-prereg-confirm]",
  "[data-room-prereg-confirm-select]",
  "[data-room-own-receipt]",
  "[data-room-share-choice]",
  "[data-room-share-revoke]",
];

test("source pin: entry order preserved, gate/agenda/reason in sequence", () => {
  const src = fs.readFileSync(
    "app/js/modules/10h41-sentinel-wire.js", "utf8");
  const start = src.indexOf("var clickActions = [");
  assert.ok(start >= 0, "clickActions map present");
  const end = src.indexOf("\n        ];", start);
  assert.ok(end > start, "clickActions map closes");
  const region = src.slice(start, end);
  const seq = [];
  const re = /^\s+\["([^"]+)", function|^\s+\[null, function/gm;
  let m;
  while ((m = re.exec(region)) !== null) {
    if (m[1]) { seq.push(m[1]); continue; }
    const ahead = region.slice(m.index, m.index + 400);
    if (ahead.includes("return !ui.session")) seq.push("@gate");
    else if (ahead.includes("handleAgendaControlClick"))
      seq.push("@agenda");
    else if (ahead.includes("[data-room-reason]"))
      seq.push("@reason");
    else if (ahead.includes("[data-room-mcp-copy]"))
      seq.push("@closest:[data-room-mcp-copy]");
    else if (ahead.includes("[data-room-interview-me]"))
      seq.push("@closest:[data-room-interview-me]");
    else assert.fail("unclassified [null, step] entry: " +
      ahead.slice(0, 120));
  }
  assert.deepEqual(seq, EXPECTED);
  /* Gate position: exactly the four pre-gate branches above
     it; agenda after the review entry, reason after ghost. */
  assert.equal(seq.indexOf("@gate"), 4);
  assert.equal(seq[seq.indexOf("@agenda") - 1],
    "[data-room-review-prev],[data-room-review-next]," +
    "[data-room-review-live]");
  assert.equal(seq[seq.indexOf("@reason") - 1],
    "[data-room-ghost-dismiss]");
});

/* ---- behavior harness: real wire(), fake card/target ---- */
global.document = {
  addEventListener() {},
  getElementById() { return null; },
  querySelector() { return null; }
};
global.window = { addEventListener() {} };
const wireApi = require("../app/js/modules/10h41-sentinel-wire.js");

function setup() {
  const ui = { session: null, root: null };
  const calls = [];
  const state = { agendaResult: false };
  const overrides = {
    handleAgendaControlClick: () => state.agendaResult,
    isCohost: () => false,
    sxTimers: () => ({ setTimeout: () => 0 }),
    sxLocalStore: () => ({ set() {}, get: () => null }),
    displayedTopicId: () => "t1",
    topicLabel: () => "Topic One",
    normalizeShareConsent: () => ({ scope: "agenda",
      detailFields: [], lifegroupShare: false }),
    refreshExpectedGroupToRoom: () => Promise.resolve()
  };
  const deps = new Proxy({}, {
    get(_target, prop) {
      if (prop === "ui") return ui;
      if (prop === "REVIEW_LONG_PRESS_MS") return 600;
      if (prop === "esc") return (s) => String(s == null ? "" : s);
      if (typeof prop !== "string") return undefined;
      return (...args) => {
        calls.push([prop, ...args]);
        return overrides[prop] ? overrides[prop](...args)
          : undefined;
      };
    }
  });
  const listeners = {};
  const stubEl = { addEventListener() {}, value: "", click() {} };
  const card = {
    addEventListener(type, fn) {
      (listeners[type] = listeners[type] || []).push(fn);
    },
    querySelector() { return stubEl; }
  };
  wireApi.create(deps).wire(card, {});
  function click(t) {
    const ev = { target: t, prevented: 0, stopped: 0,
      preventDefault() { ev.prevented++; },
      stopPropagation() { ev.stopped++; } };
    /* All card click listeners, registration order, as the
       browser would run them (QR-enlarge first, dispatch
       second). */
    for (const fn of listeners.click || []) fn(ev);
    return ev;
  }
  const named = (name) => calls.filter((c) => c[0] === name);
  return { ui, calls, state, card, click, named };
}

function target(attrs, opts) {
  const o = opts || {};
  const set = new Set(attrs || []);
  const vals = o.vals || {};
  const closestMap = o.closest || {};
  const t = {
    matchCalls: [],
    closestCalls: [],
    disabled: false,
    matches(sel) {
      t.matchCalls.push(sel);
      return sel.split(",").some((s) => set.has(s.trim()));
    },
    getAttribute(name) {
      return name in vals ? vals[name]
        : set.has("[" + name + "]") ? "" : null;
    },
    hasAttribute(name) {
      return name in vals || set.has("[" + name + "]");
    },
    setAttribute() {},
    closest(sel) {
      t.closestCalls.push(sel);
      return closestMap[sel] || null;
    }
  };
  return t;
}

const SELECTORS = EXPECTED.filter((s) => !s.startsWith("@"));

test("pre-gate branch runs without session and stops dispatch", () => {
  const h = setup();
  const t = target(["[data-room-confirm-join]",
    "[data-room-rate-here]"]);
  h.click(t);
  assert.deepEqual(h.named("confirmJoin").map((c) => c[1]),
    [h.card]);
  assert.equal(h.named("setRatingParticipation").length, 0);
  assert.deepEqual(t.matchCalls, SELECTORS.slice(0, 2));
});

test("facilitator-mode (pre-gate) runs without session", () => {
  const h = setup();
  const t = target(["[data-room-facilitator-mode]"],
    { vals: { "data-room-facilitator-mode": "guide" } });
  h.click(t);
  assert.deepEqual(h.named("setFacilitatorMode"),
    [["setFacilitatorMode", "guide"]]);
});

test("gate: no session, post-gate branches never evaluated", () => {
  const h = setup();
  const t = target(["[data-room-rate-here]", "[data-room-leave]"]);
  h.click(t);
  assert.equal(h.calls.length, 0);
  /* Only the four pre-gate selectors were even tested. */
  assert.deepEqual(t.matchCalls, SELECTORS.slice(0, 4));
});

test("with session, early branch stops before agenda and chain", () => {
  const h = setup();
  h.ui.session = { role: "host" };
  const t = target(["[data-room-rate-here]", "[data-room-leave]"]);
  h.click(t);
  assert.deepEqual(h.named("setRatingParticipation"),
    [["setRatingParticipation", true]]);
  assert.equal(h.named("handleAgendaControlClick").length, 0);
  assert.equal(h.named("leaveRoom").length, 0);
});

test("agenda handled (truthy) stops; falsy falls through", () => {
  const h = setup();
  h.ui.session = { role: "host" };
  h.state.agendaResult = true;
  h.click(target(["[data-room-ghost-confirm]"]));
  assert.equal(h.named("handleAgendaControlClick").length, 1);
  assert.equal(h.named("confirmGhost").length, 0);

  const h2 = setup();
  h2.ui.session = { role: "host" };
  h2.state.agendaResult = false;
  h2.click(target(["[data-room-ghost-confirm]"]));
  assert.equal(h2.named("handleAgendaControlClick").length, 1);
  assert.equal(h2.named("confirmGhost").length, 1);
});

test("reason chip closest hit stops; miss falls through to chain", () => {
  const h = setup();
  h.ui.session = { role: "host" };
  const btn = { id: "reason-btn" };
  const t = target(["[data-room-leave]"],
    { closest: { "[data-room-reason]": btn } });
  h.click(t);
  assert.deepEqual(h.named("toggleInfluentialReason"),
    [["toggleInfluentialReason", btn]]);
  assert.equal(h.named("leaveRoom").length, 0);

  const h2 = setup();
  h2.ui.session = { role: "host" };
  const t2 = target(["[data-room-leave]",
    "[data-room-voice-toggle]"]);
  h2.click(t2);
  assert.equal(h2.named("leaveRoom").length, 1);
  /* Else-if exclusivity: later matching branch not run, and
     no selector after the match was even evaluated. */
  assert.equal(h2.named("toggleVoice").length, 0);
  const upto = SELECTORS.slice(0,
    SELECTORS.indexOf("[data-room-leave]") + 1);
  assert.deepEqual(t2.matchCalls, upto);
});

test("closest mcp-copy hit stops before later match; miss falls through", () => {
  let disconnects = 0;
  const prevSX = global.window.SX;
  global.window.SX = { SX_DISCONNECT_FACILITATOR: () => { disconnects++; } };
  try {
    const h = setup();
    h.ui.session = { role: "host" };
    const el = { id: "mcp-copy-el" };
    const t = target(["[data-room-mcp-stop]"],
      { closest: { "[data-room-mcp-copy]": el } });
    h.click(t);
    assert.deepEqual(h.named("copyMcpPrompt"),
      [["copyMcpPrompt", h.card, el]]);
    assert.equal(disconnects, 0);
    assert.ok(!t.matchCalls.includes("[data-room-mcp-stop]"));

    const h2 = setup();
    h2.ui.session = { role: "host" };
    h2.click(target(["[data-room-mcp-stop]"]));
    assert.equal(h2.named("copyMcpPrompt").length, 0);
    assert.equal(disconnects, 1);
  } finally {
    global.window.SX = prevSX;
  }
});

test("no match: every selector evaluated once, in recorded order", () => {
  const h = setup();
  h.ui.session = { role: "host" };
  const t = target([]);
  h.click(t);
  assert.deepEqual(t.matchCalls, SELECTORS);
  /* Only the agenda custom step ran; no handler fired. */
  assert.deepEqual(h.calls.map((c) => c[0]),
    ["handleAgendaControlClick"]);
});

test("review multi-selector: tap dispatches, long-press click swallowed", () => {
  const h = setup();
  h.ui.session = { role: "host" };
  h.ui._reviewSuppressClickUntil = Date.now() + 10000;
  h.click(target(["[data-room-review-next]"]));
  assert.equal(h.named("applyReviewNavGesture").length, 0);
  assert.equal(h.named("handleAgendaControlClick").length, 0);

  const h2 = setup();
  h2.ui.session = { role: "host" };
  h2.click(target(["[data-room-review-next]"]));
  assert.deepEqual(h2.named("applyReviewNavGesture"),
    [["applyReviewNavGesture", "next", "tap"]]);
});

test("ev/card capture: voice-enable prevents default, enables on card", () => {
  const h = setup();
  h.ui.session = { role: "host" };
  const ev = h.click(target(["[data-room-voice-enable]"]));
  assert.equal(ev.prevented, 1);
  assert.equal(ev.stopped, 1);
  assert.deepEqual(h.named("enableVoice"),
    [["enableVoice", h.card]]);
});
