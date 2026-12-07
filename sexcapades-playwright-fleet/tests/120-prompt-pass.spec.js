const { test, expect } = require("./fixtures");
const path = require("path");
const { openApp } = require("./helpers");

// Squad 12 — Scribe story prompt pass (2026-11-30, owner-ordered after
// a cold open whose Setter->Scribe story contained no dialogue and
// narrated the negotiation framework as its opening scene).
//
// Two prompt changes in 05b2 are pinned here:
//  1. Every story variant now requires real spoken dialogue in
//     quotation marks throughout (so multi-voice narration has
//     characters to cast, not only a narrator).
//  2. When a Scene Setter brief is present AND the output is a story,
//     the finisher adds a BRIEF FRAMEWORK note: the brief's negotiation
//     framework binds the story silently and must not be narrated as
//     story events. The note is gated on isStory in sxFinishScribePrompt
//     and on the brief being present — with the brief cleared, the
//     story prompt must not carry it.

test.describe("Squad 12 — story prompt dialogue + brief framework", () => {
  test("S12-01 story prompt with a brief carries the dialogue rule and the framework note; without a brief the note is gone", async ({ page }) => {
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

      genBtn.click();
      await sleep(700);
      const withBrief = promptText();

      const briefEl = document.getElementById("scribeGuideBrief");
      briefEl.value = "";
      briefEl.dispatchEvent(new Event("input", { bubbles: true }));
      genBtn.click();
      await sleep(700);
      const withoutBrief = promptText();

      return {
        setupFailed: false,
        withLen: withBrief.length,
        withoutLen: withoutBrief.length,
        withDialogue: withBrief.includes("real spoken dialogue in quotation marks"),
        withNote: withBrief.includes("BRIEF FRAMEWORK — BINDING, NOT STORY CONTENT"),
        withBriefText: withBrief.includes("FRAMEWORK: red yellow green scale"),
        withoutDialogue: withoutBrief.includes("real spoken dialogue in quotation marks"),
        withoutNote: withoutBrief.includes("BRIEF FRAMEWORK — BINDING, NOT STORY CONTENT")
      };
    });

    expect(out.setupFailed).toBe(false);
    expect(out.withLen).toBeGreaterThan(500);
    expect(out.withBriefText).toBe(true);
    expect(out.withDialogue).toBe(true);
    expect(out.withNote).toBe(true);
    expect(out.withoutLen).toBeGreaterThan(500);
    expect(out.withoutDialogue).toBe(true);
    expect(out.withoutNote).toBe(false);
  });
});
