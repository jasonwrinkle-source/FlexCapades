// m111 (2026-12-26): facilitator prompt restructure, single paste,
// no extra host steps. Part 1 preparation before speaking, Part 2
// short prioritized live rules, Part 3 existing protocols/schemas/
// exceptions verbatim behind trigger headings.
// Simulated comparison (same 3-topic agenda, scripted checklist,
// NOT a live model): before, agenda exact IDs sat at char 38334 of
// 43014 with no preparation/live/reference structure, no reconnect
// rule, no per-step opening/example preparation; after, IDs at
// ~1410, Parts 1<2<3 in order, all checklist checks present.
// What this proves: structure, ordering, preservation of checks.
// What it cannot prove: real model transition delay, missed checks
// in live facilitation, or agenda recall under conversation load.
const test = require("node:test");
const assert = require("node:assert/strict");
const room = require("../app/js/modules/10h-sentinel-room.js");
const agenda = {
  topics: [
    { id: "xqu0076", label: "Character Mortality" },
    { id: "xqu0001", label: "Second Topic" },
    { id: "xqu0002", label: "Third Topic" },
  ],
  topicIds: ["xqu0076", "xqu0001", "xqu0002"], steps: [], source: "test",
};
const prompt = room.mcpPromptText("CODE-42", "questcapades", agenda, {});
test("parts in order, agenda exact IDs resolved in preparation", () => {
  const p1 = prompt.indexOf("PART 1"), p2 = prompt.indexOf("PART 2"),
        p3 = prompt.indexOf("PART 3");
  assert.ok(p1 >= 0 && p1 < p2 && p2 < p3, "Part 1 < 2 < 3");
  for (const id of agenda.topicIds) {
    const at = prompt.indexOf(id);
    assert.ok(at > p1 && at < p2, `${id} first appears in preparation`);
  }
  assert.match(prompt, /BEFORE SPEAKING/);
  assert.match(prompt, /brief opening line and one concrete everyday example/);
  assert.match(prompt, /adaptable, not a script/);
  assert.match(prompt, /pacing\/timing for each step/);
  assert.match(prompt, /bind_room with binding_code "CODE-42"/);
});
test("live rules: prioritized, host jump + reconnect, no narration", () => {
  const live = prompt.slice(prompt.indexOf("PART 2"), prompt.indexOf("PART 3"));
  for (const needle of [
    "PEOPLE FIRST", "PRIVACY AND CONSENT", "FOLLOW THE ROOM",
    "SYNC AND VERIFY THE WIDGET BEFORE DISCUSSING",
    "REASONS AND SUGGESTED RATINGS", "NO ROUTINE TRANSITION NARRATION",
    "host jumped", "On reconnect", "re-check confirmed topic",
    "do not restart, re-greet", "show_topic", "room_sync",
    "highlight_reasons", "missing rating is no position",
  ]) assert.ok(live.includes(needle), `live rules carry: ${needle}`);
  assert.ok(live.length < 6000, "live section stays short");
});
test("reference preserves capabilities and checks behind triggers", () => {
  const ref = prompt.slice(prompt.indexOf("PART 3"));
  for (const needle of [
    "OPEN ONLY WHEN ITS TRIGGER OCCURS",
    "MANDATORY TOPIC\u2013WIDGET SYNCHRONIZATION",
    "DISCUSSED-REASON HIGHLIGHTS", "SUGGESTED RATINGS",
    "LLM-PROPOSED TOPICS", "TAXOPOLEMICS STRUCTURE",
    "LIVE ROOM CONFIGURATION", "update_room_config",
    "export_receipt", "pending_host_approval is NOT applied",
    "Never claim a transition succeeded without confirmation",
    "silently correct it from the appendix/error and retry once",
    "FULL MAP",
  ]) assert.ok(ref.includes(needle), `reference preserves: ${needle}`);
});
test("marker route gets the same three parts", () => {
  const marker = room.focusInstruction(agenda, "Current step: 1");
  const p1 = marker.indexOf("PART 1"), p2 = marker.indexOf("PART 2"),
        p3 = marker.indexOf("PART 3");
  assert.ok(p1 >= 0 && p1 < p2 && p2 < p3);
  assert.ok(marker.indexOf("xqu0076") < p2, "agenda IDs in preparation");
  assert.match(marker, /ROOM_FOCUS|topic=<exact topic ID>/);
  assert.match(marker, /MANDATORY TOPIC\u2013WIDGET SYNCHRONIZATION/);
});
