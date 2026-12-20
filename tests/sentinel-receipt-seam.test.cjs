"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const receiptModule = require("../app/js/modules/10h3-sentinel-receipt.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

// Seam 4 (2026-12-20): own export receipt, extracted verbatim from
// 10h-sentinel-room.js behind create(deps). Fabricated deps stand in
// for the room-internal names. The receipt is this phone's own
// active-profile export only: unrated topics/flanks stay absent
// (never zero, never neutral), flanks stay separate.
const statuses = [];
const uiStub = { session: null, root: null };
let identity = { recording: true, pid: "p1", uuid: "u1", name: "Own Person" };
let consoleOnly = false;
const ratings = {
  xqu0001: { a: 40, b: null },
  xse0002: { give: { soft: 70 }, receive: { soft: -20 } },
  xqu0003: null,
};
const receipt = receiptModule.create({
  developmentExportText: () => "",
  flankLabels: () => ["Advocacy", "Receptivity"],
  homeMapAddress: (skin) => skin,
  isConsoleOnly: () => consoleOnly,
  ownProfileIdentity: () => identity,
  ownRatingRecord: (topicId) => ratings[topicId] || null,
  roomSkin: () => "questcapades",
  status: (msg, isError) => statuses.push([msg, !!isError]),
  topicLabel: (id) => "Label " + id,
  ui: uiStub,
  uniq: (list) => [...new Set(list)],
});

test("seam 4 receipt: receiptNum / receiptBagText formatting", () => {
  assert.equal(receipt.receiptNum(12.3456), 12.35);
  assert.equal(receipt.receiptNum(-0.004), -0);
  assert.equal(receipt.receiptBagText(null), "");
  assert.equal(receipt.receiptBagText("nope"), "");
  assert.equal(
    receipt.receiptBagText({ b: 2.5, a: 1, skip: "x", nan: NaN }),
    "a=1, b=2.5", "finite numbers only, sorted by pole key");
});

test("seam 4 receipt: rating parts keep flanks separate, missing absent", () => {
  const labels = ["Advocacy", "Receptivity"];
  assert.deepEqual(receipt.receiptRatingParts(42.5, labels), ["value: 42.5"]);
  assert.deepEqual(receipt.receiptRatingParts(null, labels), [],
    "missing rating = no position, no parts");
  assert.deepEqual(receipt.receiptRatingParts({}, labels), []);
  assert.deepEqual(
    receipt.receiptRatingParts({ a: 40, b: null }, labels),
    ["advocacy: 40"], "missing receptivity flank is absent, not zero");
  assert.deepEqual(
    receipt.receiptRatingParts({ a: null, b: -10 }, labels),
    ["receptivity: -10"]);
  assert.deepEqual(
    receipt.receiptRatingParts(
      { give: { soft: 70 }, receive: { soft: -20 } }, ["Give", "Receive"]),
    ["give: soft=70", "receive: soft=-20"],
    "give/receive bags stay separate flanks");
  assert.deepEqual(
    receipt.receiptRatingParts(
      { advocacy: { yes: 5 }, receptivity: { yes: 6 } }, labels),
    ["advocacy: yes=5", "receptivity: yes=6"]);
  assert.deepEqual(
    receipt.receiptRatingParts(
      { give: 60, giveIntensity: 80, receive: null }, ["Give", "Receive"]),
    ["give: 60, intensity=80"], "scalar give/receive with intensity");
  assert.deepEqual(
    receipt.receiptRatingParts({ yes: 33 }, labels),
    ["advocacy: yes=33"],
    "legacy flat bag is the first flank only; no second flank invented");
});

test("seam 4 receipt: ratingSummary says no position for a missing flank", () => {
  const labels = ["Advocacy", "Receptivity"];
  assert.equal(receipt.ratingSummary(null, labels), "");
  assert.equal(receipt.ratingSummary(7, labels), " · 7");
  assert.equal(receipt.ratingSummary({ a: 40, b: null }, labels),
    " · Advocacy 40 / Receptivity no position");
  assert.equal(receipt.ratingSummary({ a: null, b: null }, labels),
    " · Advocacy no position / Receptivity no position");
  assert.equal(
    receipt.ratingSummary({ give: { soft: 70 }, receive: -20 }, labels),
    " · give (soft 70) / receive -20");
  assert.equal(receipt.ratingSummary({}, labels), " · rated");
});

test("seam 4 receipt: buildOwnReceipt omits unrated topics entirely", () => {
  const out = receipt.buildOwnReceipt({
    skin: "questcapades", profileName: "Own Person", profileId: "u1",
    labels: ["Advocacy", "Receptivity"],
    topics: [
      { id: "xqu0001", label: "One", rating: { a: 40, b: null } },
      { id: "xqu0003", label: "Three", rating: null },
      { id: "xse0002", label: "Two",
        rating: { give: { soft: 70 }, receive: { soft: -20 } } },
    ],
    comments: [{ topicId: "xqu0001", text: "line one\nline two" }],
  });
  assert.equal(out.rated, 2);
  assert.equal(out.text, [
    "<<<ROOM_RECEIPT>>>",
    "map: questcapades",
    "profile: Own Person",
    "profile_id: u1",
    "topic: xqu0001 | One | advocacy: 40",
    "topic: xse0002 | Two | give: soft=70 | receive: soft=-20",
    "comment: xqu0001 | line one line two",
    "<<<ROOM_RECEIPT_END>>>",
  ].join("\n"));
  assert.ok(!out.text.includes("xqu0003"), "unrated topic absent");
});

test("seam 4 receipt: roomTopicList dedupes agenda + focus, tags foreign skin", () => {
  const s = {
    agenda: { topicIds: ["xqu0001", "xqu0001", "xse0002"] },
    focus: { topicId: "xqu0009", skin: "sexcapades" },
    questions: [
      { id: "xqu0001", skin: "questcapades" },
      { id: "xse0002", skin: "sexcapades" },
    ],
  };
  assert.deepEqual(receipt.roomTopicList(s), [
    { id: "xqu0001", skin: "questcapades", label: "Label xqu0001" },
    { id: "xse0002", skin: "sexcapades",
      label: "Label xse0002 [sexcapades]" },
    { id: "xqu0009", skin: "sexcapades",
      label: "Label xqu0009 [sexcapades]" },
  ]);
  assert.deepEqual(receipt.roomTopicList(null), []);
});

test("seam 4 receipt: ownReceiptText exports own ratings only, via stub deps", async () => {
  uiStub.session = {
    name: "Own Person",
    agenda: { skin: "questcapades",
              topicIds: ["xqu0001", "xse0002", "xqu0003"] },
    info: { skin: "questcapades" },
    focus: null,
    questions: [
      { id: "xqu0001", skin: "questcapades" },
      { id: "xse0002", skin: "questcapades" },
      { id: "xqu0003", skin: "questcapades" },
    ],
    myComments: [],
  };
  global.window = {}; // no profile exporter: built-in receipt path
  try {
    const out = await receipt.ownReceiptText();
    assert.equal(out.rated, 2, "unrated xqu0003 absent, not neutral");
    assert.match(out.text,
      /<<<ROOM_RECEIPT>>>\nmap: questcapades\nprofile: Own Person\nprofile_id: u1\n/);
    assert.match(out.text, /topic: xqu0001 \| Label xqu0001 \| advocacy: 40/);
    assert.ok(!out.text.includes("xqu0003"));
    identity = { recording: false };
    assert.equal(await receipt.ownReceiptText(), null,
      "not recording = no receipt");
    identity = { recording: true, pid: "p1", uuid: "u1", name: "Own Person" };
    uiStub.session = null;
    assert.equal(await receipt.ownReceiptText(), null, "no room = no receipt");
  } finally {
    delete global.window;
    uiStub.session = null;
  }
});

test("seam 4 receipt: copyOwnReceipt guards console-only / not recording", async () => {
  statuses.length = 0;
  consoleOnly = true;
  assert.equal(await receipt.copyOwnReceipt(null), null);
  assert.match(statuses[0][0], /Console only/);
  consoleOnly = false;
  identity = { recording: false };
  assert.equal(await receipt.copyOwnReceipt(null), null);
  assert.match(statuses[1][0], /Not recording/);
  identity = { recording: true, pid: "p1", uuid: "u1", name: "Own Person" };
});

test("seam 4 receipt: copyTextWithFallback blocked path fills fallback box", async () => {
  const box = { value: "", hidden: true, selected: false,
                select() { this.selected = true; } };
  const card = { querySelector: (sel) =>
    sel === "[data-x]" ? box : null };
  const out = await receipt.copyTextWithFallback(
    card, "receipt text", "[data-x]", "done", "blocked");
  // Node has no clipboard writeText here, so the blocked path runs;
  // if a clipboard existed, copied:true with the done status is fine.
  if (!out.copied) {
    assert.equal(box.value, "receipt text");
    assert.equal(box.hidden, false);
    assert.equal(box.selected, true);
    assert.equal(statuses[statuses.length - 1][0], "blocked");
  }
  assert.equal(out.text, "receipt text");
});

test("seam 4: bundle order and room re-exports unchanged", () => {
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h2-sentinel-agenda.js") <
            build.indexOf("10h3-sentinel-receipt.js"),
            "agenda module loads before the receipt module in the bundle");
  assert.ok(build.indexOf("10h3-sentinel-receipt.js") <
            build.indexOf("10h-sentinel-room.js"),
            "receipt module loads before the room module in the bundle");
  for (const name of ["buildOwnReceipt", "ownReceiptText"]) {
    assert.equal(typeof room[name], "function", "room re-exports " + name);
  }
  assert.deepEqual(
    room.buildOwnReceipt({ skin: "questcapades", profileName: "A",
      topics: [{ id: "xqu0001", label: "One", rating: { a: 40, b: null } }] }),
    receipt.buildOwnReceipt({ skin: "questcapades", profileName: "A",
      topics: [{ id: "xqu0001", label: "One", rating: { a: 40, b: null } }] }));
  assert.deepEqual(Object.keys(receipt).sort(), [
    "buildOwnReceipt", "copyOwnReceipt", "copyTextWithFallback",
    "ownReceiptText", "ratingSummary", "receiptBagText", "receiptNum",
    "receiptRatingParts", "roomTopicList",
  ], "all 9 section names are returned by create()");
});
