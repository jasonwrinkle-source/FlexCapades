/* Unified Respond (Jason, 2026-12-21): one recipient
   pulldown; avatar follow-up disclosure gone; audience
   person recipients; park feeds flow queue; wrap-up list. */
const test = require("node:test");
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
/* Phase 3 Respond/Transcript seams (2026-12-22): panel
   rendering lives in 10h17/10h18; read room + seams as one
   source so these pins follow the bodies. */
const room = roomSource();
const avatar = fs.readFileSync(
  "app/js/modules/10l-avatar-stage.js", "utf8");
const views = fs.readFileSync("app/html/03-views.html", "utf8");
const av = require("../app/js/modules/10l-avatar-stage.js");
const roomApi = require("../app/js/modules/10h-sentinel-room.js");

function extract(name, nextName, sandbox) {
  const start = room.indexOf("function " + name);
  const end = room.indexOf("function " + nextName, start);
  assert.ok(start >= 0 && end > start, name + " extractable");
  vm.runInNewContext(
    room.slice(start, end) + "\nthis.fn = " + name + ";",
    sandbox);
  return sandbox.fn;
}

test("avatar stage: no follow-up disclosure or comment paths", () => {
  assert.ok(!avatar.includes("Follow up with someone"));
  assert.ok(!avatar.includes("data-av-followup"));
  assert.ok(!avatar.includes("data-av-voice"));
  assert.ok(!avatar.includes("data-av-park"));
  assert.ok(!avatar.includes("data-av-mail"));
  assert.ok(!avatar.includes("PARKED FOR AFTER"));
  assert.ok(!room.includes("data-av-park"));
  const s = { role: "host", me: "me", admitted: true,
    floor: { holder: { id: "a", name: "Sarah Lee" } },
    members: { a: { admitted: true, name: "Sarah Lee",
        mailName: "sarah" },
      b: { admitted: true, name: "Hidden", veil: true },
      me: { admitted: true, name: "Jason" } } };
  const html = av.panelHtml(s, {});
  assert.match(html, /data-av-speaker/);
  assert.doesNotMatch(html, /Hidden|Follow up/);
  const sent = [];
  for (const action of ["park", "mail", "voice"]) {
    av.handle(action, { getAttribute: () => "Sarah" }, null,
      { name: "Jason" },
      { status() {}, render() {},
        sendComment: (t) => sent.push(t) });
  }
  assert.deepEqual(sent, []);
  assert.equal(av.followUpOptions(
    { present: true, veil: true, mailName: "x" }, {}).park,
    false);
});

test("whisperTargets: audience, admitted non-Veiled, ordered", () => {
  const whisperTargets = extract(
    "whisperTargets", "whisperListHtml", {});
  const s = { role: "audience", admitted: true, me: "me",
    floor: { holder: { id: "zoe" } },
    _lastSpoken: { bob: 200, amy: 100 },
    members: {
      me: { admitted: true, name: "Me" },
      zoe: { admitted: true, name: "Zoe" },
      bob: { admitted: true, name: "Bob" },
      amy: { admitted: true, name: "Amy" },
      kim: { admitted: true, name: "Kim" },
      al: { admitted: true, name: "Al" },
      hidden: { admitted: true, name: "Hidden", veil: true },
      waiting: { admitted: false, name: "Waiting" } } };
  /* speaker, last-spoken desc, then alphabetical */
  assert.deepEqual([...whisperTargets(s)],
    ["zoe", "bob", "amy", "al", "kim"]);
  assert.deepEqual([...whisperTargets(
    { ...s, admitted: false })], []);
});

test("one Respond surface: recipients, actions, no Write", () => {
  for (const v of ["__whole_room__", "__host_facilitator__",
      "__steward__", "__question_queue__",
      "__question_queue_private__", "__park__"]) {
    assert.ok(room.includes('value="' + v + '"'), v);
  }
  assert.ok(room.includes("Private word: "));
  assert.ok(room.includes("data-room-park-message"));
  assert.ok(room.includes("data-room-mailbox-message"));
  assert.ok(room.includes("data-room-send-message-voice"));
  assert.ok(!room.includes("data-room-send-message-question"),
    "Ask privately duplicate removed");
  assert.ok(room.includes("flowLedgerHtml(s) + wrapUpHtml(s)"),
    "queue + wrap-up inside the one Respond disclosure");
  assert.ok(!room.includes("data-room-write-disclosure"));
  assert.ok(!room.includes("data-flow-question-text"));
  assert.ok(!room.includes("data-flow-queue-question"));
  assert.ok(!room.includes("<strong>Write</strong>"));
  assert.ok(!views.includes("follow up with someone"));
  assert.ok(views.includes("Steward alone"));
  assert.ok(!room.includes("Type once"));
});

test("Steward-alone privacy preserved in copy and routing", () => {
  const privacy = extract(
    "respondPrivacyText", "messageHtml", {});
  assert.match(privacy("__steward__", {}),
    /never relayed to them/);
  assert.match(privacy("__steward__", {}),
    /anonymized aggregate signal/);
  assert.match(privacy("__steward__", {}),
    /full privacy note/);
  assert.match(privacy("__steward__", {}),
    /Nothing is recorded or kept/);
  assert.match(privacy("__steward__", {}),
    /ends in ten minutes/);
  assert.ok(room.includes("data-room-steward-disclaimer"),
    "full disclaimer written above Steward thread");
  assert.ok(room.includes('mto === "__steward__"'));
  assert.ok(room.includes("sendPrivateAsk(mtext)"));
});

test("park feeds flow queue: parked, addressed, broadcast", () => {
  assert.ok(room.includes("parked: true"));
  assert.ok(room.includes('status: opts.parked ? "parked"'));
  assert.ok(room.includes('msg.status === "parked"'));
  assert.ok(room.includes("forSeatId: q.forSeatId || null"),
    "parked addressed-to rides group broadcast");
  assert.ok(room.includes("for_seat_id: q.forSeatId || null"),
    "parked addressed-to rides Sage snapshot");
  assert.ok(room.includes("Question queue &amp; parked"));
  assert.ok(room.includes("data-flow-group-queue"),
    "parked accumulates visibly in Respond");
});

test("Sage parked prose lands in Question queue & parked", () => {
  /* Jason, 2026-12-22: typed answer said "parked: what is
     love — back after this topic" but the queue strip
     showed None — it renders only flow-ledger entries.
     Host processing must file the prose park as one. */
  const posts = [];
  const s = { role: "host", me: "host-seat", admitted: true,
    members: { "host-seat": { admitted: true, name: "Host" } },
    roomMessages: [], comments: [], focus: null,
    post: (kind, payload) => {
      posts.push({ kind, payload });
      return Promise.resolve({ ok: true });
    } };
  roomApi._ui.session = s;
  try {
    const ans = { id: "g-park-love", seat_id: "guest-1",
      audience: "group", relayed: true,
      answerText: "parked: what is love — back after " +
        "this topic" };
    roomApi.processTypedAnswers([ans]);
    roomApi.processTypedAnswers([ans]); /* replay dedupes */
    assert.equal(s.myFlowQuestions.length, 1);
    assert.equal(s.myFlowQuestions[0].text, "what is love");
    assert.equal(s.myFlowQuestions[0].status, "parked");
    assert.deepEqual(
      (s.flowGroupQuestions || []).map(
        (q) => [q.text, q.status]),
      [["what is love", "parked"]],
      "visible in the broadcast group queue Respond renders");
    assert.ok(posts.some((p) => p.kind === "flow-ledger" &&
      p.payload.questions.some(
        (q) => q.text === "what is love" &&
          q.status === "parked")),
      "parked entry broadcast to every phone");
  } finally {
    roomApi._ui.session = null;
  }
});

test("wrap-up list: voice/text per person plus parked text", () => {
  const esc = (v) => String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
  const wrapUpHtml = extract(
    "wrapUpHtml", "privateAskHtml",
    { esc, isBreakoutFacilitator: () => false });
  const s = { role: "audience", admitted: true, me: "me",
    members: {
      sarah: { admitted: true, name: "Sarah Lee" },
      hidden: { admitted: true, name: "Hidden", veil: true } },
    whispers: [
      { from: "sarah", name: "Sarah Lee", text: "that pole?" },
      { from: "hidden", name: "a participant", text: "quiet" }],
    flowGroupQuestions: [
      { id: "q1", status: "parked", text: "Parked text",
        forName: "Sarah Lee", name: "Jason" },
      { id: "q2", status: "open", text: "Not parked" }],
    myFlowQuestions: [
      { id: "q1", status: "parked", text: "Parked text" }] };
  const html = wrapUpHtml(s);
  assert.match(html, /data-room-wrapup-private-words/);
  assert.match(html, /data-room-wrapup-voice="sarah"/);
  assert.match(html, /data-room-wrapup-text="sarah"/);
  assert.match(html, /data-room-wrapup-parked/);
  assert.match(html, /Parked text — for Sarah Lee/);
  assert.doesNotMatch(html, /Hidden|Not parked/);
  assert.equal((html.match(/Parked text/g) || []).length, 1,
    "parked deduped between broadcast and mine");
});

test("follow-up preselect works for audience, Veiled gated", () => {
  assert.ok(room.includes("ui._respondTarget = personId"));
  assert.ok(room.includes("not a private-word "));
  assert.ok(room.includes("id !== s.me && m.admitted && !m.veil"),
    "roster Follow up only for named recipients");
  assert.ok(room.includes("holder.anonymous"),
    "speaker Follow up suppressed for Veiled speaker");
  /* audience send/receive of private words admitted */
  assert.ok(room.includes("var wAdmitted ="));
  assert.ok(!room.includes("if (msg.question && !wFromAuthority)"));
});

test("Respond drawer UI: no inner disclosure, To+Send row, clear", () => {
  const css = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
  assert.ok(!room.includes("data-room-respond-disclosure"),
    "disclosure inside drawer removed");
  assert.ok(!room.includes('">Private question</button>'),
    "Private question duplicate removed");
  assert.ok(!room.includes("Ask privately</button>"),
    "Ask privately duplicate removed");
  const row = room.indexOf("data-room-respond-send-row");
  const textarea = room.indexOf("data-room-whisper-text rows");
  const to = room.indexOf("data-room-message-target", row);
  const send = room.indexOf("data-room-send-message ", row);
  assert.ok(textarea >= 0 && row > textarea,
    "send row sits under the message, not beside transcript");
  assert.ok(to > row && send > to,
    "To and Send share the row, To first");
  assert.ok(room.includes('var mtext = mta.value;\n                    mta.value = "";'),
    "message clears before dispatch re-render");
  assert.ok(css.includes(
    ".respond-drawer [data-room-facilitator-contact]{" +
    "display:grid;grid-template-columns:minmax(0,1fr)"),
    "drawer single column");
  assert.ok(css.includes("[data-room-flow-ledger]"),
    "moment/commitments flush left rule present");
  assert.ok(room.includes("consentGranted:\n                                    voiceConsentRecord(s, seat.id)"),
    "issue seats carry consentGranted");
  assert.ok(room.includes("echoWorkerFacilitatorLines(res.facilitator_lines)"),
    "worker lines echo from host poll");
  assert.ok(room.includes('"typed_answers_ack"'),
    "typed answers acked after routing");
});

test("Respond transcript typewriter paper above composer", () => {
  const css = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
  const respond = room.indexOf("function respondHtml");
  const feed = room.indexOf("data-room-respond-transcript", respond);
  const compose = room.indexOf("data-room-respond-surface", respond);
  assert.ok(respond >= 0 && feed > respond && compose > feed,
    "transcript paper above composer, newest adjacent compose");
  assert.ok(room.includes("transcriptHtml(s, tab);") &&
    room.includes("data-room-respond-history") &&
    room.includes("data-room-respond-queue"),
    "Message transcript alone in pane, queue own strip");
  assert.ok(room.includes("return (x.atMs - y.atMs) || (x.seq - y.seq);"),
    "oldest line top, newest bottom of transcript (stable tie-breaker)");
  assert.ok(css.includes(".sx-respond-transcript{position:relative") && css.includes("flex:1 1 0;min-height:0") &&
    css.includes(".sx-respond-stack{display:flex;flex-direction:column"),
    "transcript flex-fills, mobile included");
  assert.ok(css.includes("[data-room-respond-history]>*{flex:1 0 auto") &&
    css.includes("[data-room-transcript-feed]{margin-top:auto}"),
    "inner data viewport fills pane, newest at bottom edge");
  assert.ok(css.includes("overflow:hidden;height:100dvh") &&
    css.includes("#gwRespondSlot{flex:1 1 auto;min-height:0") &&
    !css.includes("min-height:65vh"),
    "fits screen, no drawer scroll, others stay put");
  assert.ok(room.includes("never bump tabs/compose/Send off"),
    "drag capped so nothing leaves screen");
  assert.ok(css.includes("#safetyDialog .gw-link-log{max-height:88px") &&
    css.includes("#safetyDialog .sx-respond-transcript .gw-link-log") &&
    css.includes("max-height:none;overflow:visible"),
    "Respond feed escapes the generic 88px nested-scroller cap " +
    "(ID specificity), history pane is the one typewriter scroller");
});

test("Respond: one horizontal tab row, five fields", () => {
  for (const tab of ["message", "moment", "commitment",
      "carryback", "decision"])
    assert.ok(room.includes('["' + tab + '",'),
      tab + " tab present");
  assert.ok(room.includes('data-room-respond-tab="') &&
    room.includes("ui._respondTab ="),
    "tab click switches surface");
  assert.ok(!room.includes('tabsRow("bottom")') &&
    room.includes('aria-label="Respond surface">'),
    "tab bar across top only, no bottom row");
  for (const part of ["moment", "commitment"])
    assert.ok(room.includes('flowLedgerHtml(s, "' + part +
      '", "history")') && room.includes(
      'flowLedgerHtml(s, "' + part + '", "entry")'),
      part + " history in pane, entry below");
  for (const part of ["carryback", "decision"])
    assert.ok(room.includes('breakoutDecisionHtml(s, "' +
      part + '", "history")') && room.includes(
      'breakoutDecisionHtml(s, "' + part + '", "entry")'),
      part + " history in pane, entry below");
  const respond = room.indexOf("function respondHtml");
  const stack = room.indexOf("data-room-respond-forms", respond);
  const tabs = room.indexOf("tabs +", stack);
  const feed = room.indexOf("data-room-respond-transcript", stack);
  const surface = room.indexOf("data-room-respond-surface", stack);
  assert.ok(stack > respond && tabs > stack &&
    feed > tabs && surface > feed,
    "tabs top, history pane, field below");
  assert.ok(room.includes("transcriptHtml(s, tab)") &&
    room.includes('e.source === "Steward alone (only you)"'),
    "transcript on Message, Steward-alone only there");
  const css = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
  assert.ok(css.includes(".sx-respond-tabs{display:flex"),
    "horizontal tab row");
});

test("Conversation threads scope transcript and send", () => {
  assert.ok(room.includes("Conversation</span>") &&
    room.includes('aria-label="Conversation thread"'),
    "To renamed Conversation");
  assert.ok(room.includes('thread: "__whole_room__"') &&
    room.includes('thread: "__host_facilitator__"') &&
    room.includes('thread: "__steward__"') &&
    room.includes("thread: w.from") &&
    room.includes('"__question_queue_private__"'),
    "entries tagged per conversation thread");
  assert.ok(room.includes("if (thread) return e.thread === thread;") &&
    room.includes("data-room-thread="),
    "Message transcript filtered to selected thread");
});

test("Transcript drag-resize handle, no Expand button", () => {
  assert.ok(!room.includes("data-room-transcript-expand") &&
    !room.includes("_transcriptExpanded"),
    "Expand button killed");
  assert.ok(room.includes("data-room-transcript-resize") &&
    room.includes("ui._transcriptH"),
    "drag handle, height sticks across renders");
  const css = (fs.readFileSync("app/css/components/03a-sentinel-gibberwear-layout-editor.css", "utf8") + fs.readFileSync("app/css/components/03b-room-drawers-respond-consent.css", "utf8"));
  assert.ok(css.includes(".sx-transcript-resize{position:absolute;right:2px;bottom:2px") &&
    css.includes("cursor:nwse-resize") &&
    !css.includes(".sx-transcript-expand") &&
    !css.includes(".sx-transcript-resize{position:sticky"),
    "grip absolute bottom-right of transcript pane, not sticky in queue");
  assert.ok(room.includes("tabs + queueStrip +"),
    "question queue & parked above transcript");
});

test("Other tabs: history in transcript space, not above textbox", () => {
  const synth = roomSource();
  assert.ok(room.includes('zone === "history"') &&
    room.includes('zone === "entry"'),
    "moment/commitment split history from entry");
  assert.ok(synth.includes('zone === "history"') &&
    synth.includes("No carryback themes yet.") &&
    synth.includes("No decision open yet."),
    "carryback/decision history pane with empty state");
  const respond = room.indexOf("function respondHtml");
  const hist = room.indexOf("data-room-respond-history", respond);
  const surface = room.indexOf("data-room-respond-surface", respond);
  assert.ok(hist > respond && surface > hist,
    "history pane above entry surface");
});

test("Enter sends, Shift+Enter newline, IME guard", () => {
  // Jason, 2026-12-23 00:26: all Respond compose
  // fields. Source pins on the wire keydown handler.
  const wire = fs.readFileSync(
    "app/js/modules/10h41-sentinel-wire.js", "utf8");
  assert.match(wire,
    /ev\.key !== "Enter" \|\| ev\.shiftKey \|\|\s*ev\.isComposing \|\| ev\.keyCode === 229/,
    "Shift+Enter newline; IME Enter never sends");
  for (const [field, btn] of [
    ["data-room-facilitator-text", "data-room-send-message"],
    ["data-flow-commitment-text",
      "data-flow-record-commitment"],
    ["data-carryback-text", "data-carryback-add"],
    ["data-decision-input-text",
      "data-decision-input-send"]]) {
    assert.ok(wire.includes(
      'ev.target.matches("[' + field + ']")') &&
      wire.includes('"[' + btn + ']"'),
      field + " Enter -> " + btn);
  }
  assert.match(wire, /ev\.preventDefault\(\);\s*btn\.click\(\)/,
    "Enter clicks the field's send button");
  assert.match(wire,
    /ev\.target\.matches\("\[data-conv-changed-text\]"\)/,
    "moment because-text Enter handled (focus markers)");
});

test("Respond Voice button hidden in Discord mode", () => {
  const src = fs.readFileSync(
    "app/js/modules/10h18-sentinel-respond-render.js",
    "utf8");
  assert.match(src,
    /ui\._voiceTransport === "livekit" \|\|\s*ui\.pairVoice \|\| ui\.voiceHelp/,
    "Voice only LiveKit or ending live private voice");
  assert.equal(
    (src.match(/data-room-send-message-voice/g) || [])
      .length, 1, "one Voice button home");
});
