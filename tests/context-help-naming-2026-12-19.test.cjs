const test = require("node:test");
const { roomSource } = require("./helpers/family-source.cjs");
const assert = require("node:assert");
const fs = require("fs");
const read = (p) => fs.readFileSync(p, "utf8");

test("? arms menu + click-to-help together, every view mapped", () => {
  const help = read("app/js/modules/06d6-context-help.js");
  for (const v of ["scout", "safety", "setter", "scribe", "map", "list"]) {
    assert.ok(help.includes(v + ":"), v);
  }
  assert.ok(help.includes("sx-help-mode"));
  assert.ok(help.includes("Click something to get help on it"));
  assert.ok(help.includes("ev.preventDefault()"));
  assert.ok(help.includes("sxHelpRequestToFacilitator"));
  assert.ok(read("app/data/build-bundle.py").includes("06d6-context-help.js"));
});

test("Companion has summary, per-view sections with TOCs, anchors routed", () => {
  const comp = read("app/companion.html");
  const guide = read("app/guide-assets/guide.js");
  for (const a of ["manual-summary", "view-stager", "view-sentinel",
    "view-setter", "view-scribe", "view-hypermap", "view-hot-list",
    "view-paste-back", "view-sentinel-qr", "view-sentinel-guide-drawer",
    "view-sentinel-connect-ai", "view-help"]) {
    assert.ok(comp.includes(`id="${a}"`), a);
    assert.ok(guide.includes(`'${a}':'views'`), a + " routed");
  }
  assert.ok(comp.includes("fastest bang-for-buck solo start"));
  assert.ok(read("app/quickstart.html").toLowerCase().includes("fastest bang-for-buck"));
});

test("Scene only as hierarchy header; short names; optional prep flush", () => {
  const talk = read("app/js/modules/06d5-talk-ui.js");
  assert.ok(talk.includes('{ label: "Scene", targets: ["scout", "safety"] }'));
  assert.ok(talk.includes('scout: "Stager"'));
  assert.ok(talk.includes("sx-talk-group-optional"));
  const html = read("app/html/03-views.html");
  assert.ok(!/Scene (Stager|Sentinel|Setter|Scribe|Steward)/.test(html));
  assert.ok(html.includes('<h2 class="sr-only" id="sceneScoutTitle"'));
});

test("chips everywhere but hypermap; Hot List chips unified", () => {
  const outline = (read("app/js/modules/03d0a-outline-state-hotlist-guided-ladder.js") + read("app/js/modules/03d0b-outline-state-progress-milestones-tabs.js"));
  assert.ok(outline.includes("sx-profile-chip"));
  assert.ok(outline.includes("data-outline-chip-add"));
  assert.ok(outline.includes("data-outline-chip-close"));
  assert.ok(!outline.includes('class="outline-profile-tab'));
});

test("minutes unit, no hours, default 30 minutes", () => {
  const html = read("app/html/03-views.html");
  assert.strictEqual((html.match(/value="minutes"/g) || []).length, 3);
  assert.ok(!html.includes('value="hours"'));
  assert.ok(html.includes('placeholder="30"'));
  assert.ok((read("app/js/modules/05da-setter-plan.js") + read("app/js/modules/05db-operation-stance.js") + read("app/js/modules/05dc-zero-profile-setter.js") + read("app/js/modules/05dd-steward-prompt.js"))
    .includes('lengthUnit: "minutes"'));
});

test("avatar click plays music again", () => {
  const tail = read("app/html/09-tail.html");
  assert.ok(tail.includes("js/avatar-music.js"));
  assert.ok(tail.includes("js/sx-songbook.js"));
  assert.ok(read("app/js/avatar-music.js").includes("ev.preventDefault()"));
  assert.ok(read("app/html/00-head.html").includes("Play the verse"));
});

test("LLM help request rides host+facilitator channel only", () => {
  const room = roomSource(); // seam 3: agenda/focus moved out
  assert.ok(room.includes("sxHelpRequestToFacilitator"));
  assert.ok(room.includes("[HELP REQUEST]"));
  assert.ok(room.includes("CONTEXT-SENSITIVE HELP"));
});

test("Session Zero PDF apparatus gone; copy/download in header; one AI set", () => {
  const html = read("app/html/03-views.html");
  const js = ((read("app/js/modules/10e0a-neg-guide-generate.js") + read("app/js/modules/10e0b-neg-guide-esign-forms.js")) + read("app/js/modules/10e-setter-ai-byok.js"));
  assert.ok(!html.includes("negGuideDownloadPdfsBtn"));
  assert.ok(!html.includes("Download PDFs"));
  assert.ok(!js.includes("negGuideDownloadBothPdfs"));
  assert.ok(!js.includes("getPdfDoc"));
  assert.ok(html.includes("sx-header-surfaced"));
  assert.ok(!html.includes('id="negGuideAiProvider"'));
  assert.ok(!html.includes('id="negGuideGeminiModel"'));
  assert.strictEqual((html.match(/id="setterAiProvider"/g) || []).length, 1);
  assert.ok(js.includes('getElementById("setterAiProvider")'));
  assert.ok(html.includes("Generate story guide with AI"));
  assert.ok(html.includes("Conversation guide"));
  assert.ok(html.includes('id="playGuideDetails"'));
});
