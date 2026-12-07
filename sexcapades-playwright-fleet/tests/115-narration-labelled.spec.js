const { test, expect } = require("./fixtures");
const path = require("path");
const { openApp } = require("./helpers");

// Squad 11.5 — Phase 1.5 labelled output (2026-12-02).
//
// Opt-in setting sx_scribe_labelled_output (default off), toggled by the
// "Labelled turns" checkbox in the narration bar (10d). When on:
//  - the Scribe finisher (05b2) appends a SPEAKER LABELS instruction to
//    story/discussion prompts, and
//  - sxParseNarrationScript splits blocks on label lines, so turns
//    separated by single newlines are attributed by their labels.
// When off, both paths must behave exactly as before Phase 1.5.

const SINGLE_NEWLINE_SCRIPT = [
  "Maya: We go north at dawn.",
  "Jonas: And if the pass is closed?",
  "Maya: Then we improvise."
].join("\n");

const NARRATOR_SCRIPT = [
  "NARRATOR: The road was older than the map.",
  "Maya: We go north at dawn."
].join("\n");

async function loadNarration(page) {
  await openApp(page);
  await page.evaluate(async () => { await window.__sxLoadFeatures(); });
  await page.waitForFunction(() => !!(window.__sxScribeNarrate && window.__sxScribeNarrate.parseScript), null, { timeout: 20000 });
}

test.describe("Squad 11.5 — labelled output (Phase 1.5)", () => {
  test("S115-01 parser: flag off keeps legacy single-block behaviour; flag on splits on label lines", async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    await loadNarration(page);
    const out = await page.evaluate((args) => {
      const api = window.__sxScribeNarrate;
      const names = ["Maya", "Jonas"];
      localStorage.removeItem("sx_scribe_labelled_output");
      const off = api.parseScript(args.single, names);
      localStorage.setItem("sx_scribe_labelled_output", "1");
      const on = api.parseScript(args.single, names);
      const narr = api.parseScript(args.narrator, names);
      localStorage.removeItem("sx_scribe_labelled_output");
      const shape = s => s.turns.map(t => t.speakerId + "|" + t.text);
      return { off: shape(off), on: shape(on), narr: shape(narr) };
    }, { single: SINGLE_NEWLINE_SCRIPT, narrator: NARRATOR_SCRIPT });

    // Off: one block, first label wins, later labels remain literal text.
    expect(out.off.length).toBe(1);
    expect(out.off[0]).toContain("spk-maya|We go north at dawn.");
    expect(out.off[0]).toContain("Jonas: And if the pass is closed?");

    // On: three turns, attributed by label, no label residue in text.
    expect(out.on).toEqual([
      "spk-maya|We go north at dawn.",
      "spk-jonas|And if the pass is closed?",
      "spk-maya|Then we improvise."
    ]);
    // On: NARRATOR label lands on the narrator.
    expect(out.narr).toEqual([
      "narrator|The road was older than the map.",
      "spk-maya|We go north at dawn."
    ]);
    expect(errors).toEqual([]);
  });

  test("S115-02 prompt: SPEAKER LABELS instruction present only when the setting is on", async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    await openApp(page, "#app/map");
    const fixture = path.join(__dirname, "..", "fixtures", "adam-peasant.sexcapades.json");
    await page.locator("#fileInput").setInputFiles(fixture);
    await expect(page.locator("[data-profile-label]", { hasText: "Adam Peasant" })).toBeVisible({ timeout: 20000 });

    const out = await page.evaluate(async () => {
      await window.SX.sxLoadScribe();
      const tab = document.querySelector("button.profile-tab-button[data-view]");
      const id = tab ? tab.dataset.view : null;
      if (!id) return { setupFailed: true };
      const ok = window.__sxSendGuideToScribe([id], "FRAMEWORK: red yellow green scale; double-tap stops everything.", "Story Guide");
      if (!ok) return { setupFailed: true, stage: "bridge" };
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const promptText = () => (document.getElementById("scenePromptText") || {}).value || "";
      const genBtn = document.getElementById("generateScribePrompt");
      if (!genBtn) return { setupFailed: true, stage: "no-gen-btn" };

      localStorage.removeItem("sx_scribe_labelled_output");
      genBtn.click();
      await sleep(700);
      const offPrompt = promptText();

      localStorage.setItem("sx_scribe_labelled_output", "1");
      genBtn.click();
      await sleep(700);
      const onPrompt = promptText();
      localStorage.removeItem("sx_scribe_labelled_output");
      return { setupFailed: false, offPrompt, onPrompt };
    });

    expect(out.setupFailed).toBe(false);
    expect(out.offPrompt.length).toBeGreaterThan(100);
    expect(out.offPrompt).not.toContain("SPEAKER LABELS");
    expect(out.onPrompt).toContain("SPEAKER LABELS — BINDING");
    expect(out.onPrompt).toContain("NARRATOR:");
    expect(errors).toEqual([]);
  });
});
