const { test, expect } = require("./fixtures");
const path = require("path");
const { openApp } = require("./helpers");

// Squad 9 — Scene Setter -> Scribe guide brief (2026-11-29).
//
// The Setter's guide (generated Story Guide, or the stored Negotiation
// Guide / discussion agreement) can be handed to Scribe as an optional
// creative brief: a "Send to Scribe" action in the Setter AI panel
// (10e, feature pack) calls the core bundle's bridge
// window.__sxSendGuideToScribe(ids, text, origin), which copies the
// guide text into the Scribe dialog's brief field (#scribeGuideBrief)
// and opens Scribe's normal choice view with the Setter's cast. The
// Prompt build reads the field into the prompt as a headed brief
// section (sxGuideBriefText in 05b2, prepended by the prompt
// finisher); an empty brief adds nothing, so Scribe's independent
// prompt is unchanged. The Setter's own guide is never moved.
//
// These tests pin the DOM surface and the bridge's guard contract.
// S9-04 imports the Adam Peasant fixture (the S1 pattern) to give
// the bridge a real cast, and pins the view-switch behaviour: the
// Setter is an app view and the view manager does not hide sibling
// views on open, so the handoff must close the Setter view itself -
// left open, Scribe renders stacked inside it (owner cold-open,
// 2026-11-29).

test.describe("Squad 9 — Setter guide brief for Scribe", () => {
  test("S9-01 brief field and Send to Scribe action exist in the shell", async ({ page }) => {
    await openApp(page);
    const surface = await page.evaluate(() => ({
      brief: !!document.getElementById("scribeGuideBrief"),
      briefIsTextarea: (document.getElementById("scribeGuideBrief") || {}).tagName === "TEXTAREA",
      sendBtn: !!document.getElementById("setterSendToScribeBtn"),
      detailsStillThere: !!document.getElementById("scribeDetails")
    }));
    expect(surface.brief).toBe(true);
    expect(surface.briefIsTextarea).toBe(true);
    expect(surface.sendBtn).toBe(true);
    expect(surface.detailsStillThere).toBe(true);
  });

  test("S9-02 bridge rejects an empty cast, unknown ids, and blank text", async ({ page }) => {
    await openApp(page);
    const out = await page.evaluate(() => {
      const bridge = window.__sxSendGuideToScribe;
      const before = document.getElementById("scribeGuideBrief").value;
      return {
        bridgeType: typeof bridge,
        emptyCast: bridge([], "Some guide text", "Story Guide"),
        unknownId: bridge(["no-such-profile"], "Some guide text", "Story Guide"),
        blankText: bridge(["no-such-profile"], "   ", "Story Guide"),
        notArray: bridge(null, "Some guide text", "Story Guide"),
        briefUntouched: document.getElementById("scribeGuideBrief").value === before
      };
    });
    expect(out.bridgeType).toBe("function");
    expect(out.emptyCast).toBe(false);
    expect(out.unknownId).toBe(false);
    expect(out.blankText).toBe(false);
    expect(out.notArray).toBe(false);
    expect(out.briefUntouched).toBe(true);
  });

  test("S9-03 Send to Scribe with no guide reports that instead of opening Scribe", async ({ page }) => {
    await openApp(page);
    const out = await page.evaluate(async () => {
      await window.__sxLoadFeatures();
      const btn = document.getElementById("setterSendToScribeBtn");
      const status = document.getElementById("setterPlayGuideStatus");
      const guideText = document.getElementById("setterPlayGuideText");
      if (guideText) guideText.value = "";
      btn.click();
      return { status: status ? status.textContent : "" };
    });
    expect(out.status).toMatch(/No guide to send yet/);
  });

  test("S9-04 handoff closes the Setter view and opens Scribe full-view with the brief loaded", async ({ page }) => {
    await openApp(page, "#app/map");
    const fixture = path.join(__dirname, "..", "fixtures", "adam-peasant.sexcapades.json");
    await page.locator("#fileInput").setInputFiles(fixture);
    await expect(page.locator("[data-profile-label]", { hasText: "Adam Peasant" })).toBeVisible({ timeout: 20000 });
    const out = await page.evaluate(async () => {
      await window.SX.sxLoadScribe();
      const tab = document.querySelector("button.profile-tab-button[data-view]");
      const id = tab ? tab.dataset.view : null;
      if (!id) return { setupFailed: true };
      window.__sxDialog.openById("negotiationDialog");
      const setterOpenBefore = !document.getElementById("negotiationDialog").hidden;
      const ok = window.__sxSendGuideToScribe([id], "GUIDE TEXT FOR TEST", "Story Guide");
      return {
        setupFailed: false,
        setterOpenBefore,
        ok,
        setterHiddenAfter: document.getElementById("negotiationDialog").hidden,
        scribeOpenAfter: !document.getElementById("scribeChoiceDialog").hidden,
        briefValue: document.getElementById("scribeGuideBrief").value,
        briefOrigin: document.getElementById("scribeGuideBrief").dataset.origin || "",
        activeView: document.body.dataset.sxView || ""
      };
    });
    expect(out.setupFailed).toBe(false);
    expect(out.setterOpenBefore).toBe(true);
    expect(out.ok).toBe(true);
    expect(out.setterHiddenAfter).toBe(true);
    expect(out.scribeOpenAfter).toBe(true);
    expect(out.briefValue).toBe("GUIDE TEXT FOR TEST");
    expect(out.briefOrigin).toBe("Story Guide");
    expect(out.activeView).toBe("scribe");
  });
});

// Squad 9b — the combined operations + declutter pass (2026-11-29,
// Jason's rulings): Setter operations mirroring Scribe's, expectation
// copy under both choosers, handoff operation pre-selection, the
// single app-wide AI key dialog, and the BYOK-first declutter
// (manual clipboard paths demoted into closed disclosures).

test.describe("Squad 9b — Setter operations, AI key dialog, declutter", () => {
  test("S9-05 Setter operation chooser exists and defaults to Communion on the play genre", async ({ page }) => {
    await openApp(page);
    const out = await page.evaluate(() => ({
      radios: document.querySelectorAll('input[name="setterOperation"]').length,
      expectationEl: !!document.getElementById("setterOperationExpectation"),
      opType: typeof window.__sxSetterOperation,
      defaultOp: typeof window.__sxSetterOperation === "function" ? window.__sxSetterOperation() : ""
    }));
    expect(out.radios).toBe(4);
    expect(out.expectationEl).toBe(true);
    expect(out.opType).toBe("function");
    expect(out.defaultOp).toBe("cross");
  });

  test("S9-06 Scribe chooser shows the operation expectation line on open", async ({ page }) => {
    await openApp(page, "#app/map");
    const fixture = path.join(__dirname, "..", "fixtures", "adam-peasant.sexcapades.json");
    await page.locator("#fileInput").setInputFiles(fixture);
    await expect(page.locator("[data-profile-label]", { hasText: "Adam Peasant" })).toBeVisible({ timeout: 20000 });
    const out = await page.evaluate(async () => {
      await window.SX.sxLoadScribe();
      const tab = document.querySelector("button.profile-tab-button[data-view]");
      const id = tab ? tab.dataset.view : null;
      if (!id) return { setupFailed: true };
      const ok = window.__sxSendGuideToScribe([id], "GUIDE TEXT", "Story Guide");
      return { setupFailed: false, ok, help: (document.getElementById("scribeOperationHelp") || {}).textContent || "" };
    });
    expect(out.setupFailed).toBe(false);
    expect(out.ok).toBe(true);
    expect(out.help).toMatch(/Communion \(⋈\)/);
  });

  test("S9-07 handoff pre-selects the Setter's operation in Scribe", async ({ page }) => {
    await openApp(page, "#app/map");
    const fixture = path.join(__dirname, "..", "fixtures", "adam-peasant.sexcapades.json");
    await page.locator("#fileInput").setInputFiles(fixture);
    await expect(page.locator("[data-profile-label]", { hasText: "Adam Peasant" })).toBeVisible({ timeout: 20000 });
    const out = await page.evaluate(async () => {
      await window.SX.sxLoadScribe();
      const tab = document.querySelector("button.profile-tab-button[data-view]");
      const id = tab ? tab.dataset.view : null;
      if (!id) return { setupFailed: true };
      const ok = window.__sxSendGuideToScribe([id], "GUIDE TEXT", "Story Guide · Indaba", "minus");
      const checked = document.querySelector('input[name="scribeOperation"]:checked');
      return { setupFailed: false, ok, checkedValue: checked ? checked.value : "" };
    });
    expect(out.setupFailed).toBe(false);
    expect(out.ok).toBe(true);
    expect(out.checkedValue).toBe("minus");
  });

  test("S9-08 one app-wide AI key dialog; panels keep only status + Manage", async ({ page }) => {
    await openApp(page);
    const out = await page.evaluate(async () => {
      await window.__sxLoadFeatures();
      const dialog = document.getElementById("aiKeyDialog");
      const before = {
        dialogExists: !!dialog,
        panelKeyInputs: ["scribeGeminiKey", "setterGeminiKey", "negGuideGeminiKey"].filter(id => document.getElementById(id)).length,
        manageButtons: document.querySelectorAll(".ai-key-manage-btn").length,
        statusSpans: ["scribeKeyStatus", "setterKeyStatus", "negGuideKeyStatus"].filter(id => document.getElementById(id)).length,
        openerType: typeof window.__sxOpenAiKeyDialog
      };
      if (typeof window.__sxOpenAiKeyDialog === "function") window.__sxOpenAiKeyDialog();
      before.dialogOpen = dialog ? dialog.open : false;
      return before;
    });
    expect(out.dialogExists).toBe(true);
    expect(out.panelKeyInputs).toBe(0);
    expect(out.manageButtons).toBe(3);
    expect(out.statusSpans).toBe(3);
    expect(out.openerType).toBe("function");
    expect(out.dialogOpen).toBe(true);
  });

  test("S9-09 copy/download buttons rest beside the 'No AI key?' text, outside the disclosures", async ({ page }) => {
    await openApp(page);
    const out = await page.evaluate(() => {
      const mp = document.getElementById("scribeManualPath");
      const sp = document.getElementById("setterManualPath");
      const brief = document.getElementById("scribeGuideBrief");
      const setterCopy = document.getElementById("copyNegotiation");
      const setterDownload = document.getElementById("downloadPlayGuide");
      const scribeCopy = document.getElementById("copyScenePrompt");
      const scribeDownload = document.getElementById("downloadScenePrompt");
      const inDetails = el => !!el && !!el.closest("details");
      const scribeRow = scribeCopy ? scribeCopy.closest(".action-row") : null;
      return {
        scribeManualIsDetails: !!mp && mp.tagName === "DETAILS",
        scribeManualClosed: !!mp && !mp.open,
        setterManualIsDetails: !!sp && sp.tagName === "DETAILS",
        briefWrapped: !!brief && !!brief.closest("details"),
        setterCopyInManualRow: !!setterCopy && !!setterCopy.closest("#setterManualPath"),
        setterCopyInDetails: inDetails(setterCopy),
        setterDownloadInDetails: inDetails(setterDownload),
        scribeCopyInDetails: inDetails(scribeCopy),
        scribeDownloadInDetails: inDetails(scribeDownload),
        scribeButtonsBesideText: !!scribeRow && !!mp && scribeRow.parentElement === mp.parentElement,
        promptInScribeManual: !!(document.getElementById("scenePromptText") || {}).closest ? !!document.getElementById("scenePromptText").closest("#scribeManualPath") : false
      };
    });
    expect(out.scribeManualIsDetails).toBe(true);
    expect(out.scribeManualClosed).toBe(true);
    expect(out.setterManualIsDetails).toBe(false);
    expect(out.briefWrapped).toBe(true);
    expect(out.setterCopyInManualRow).toBe(true);
    expect(out.setterCopyInDetails).toBe(false);
    expect(out.setterDownloadInDetails).toBe(false);
    expect(out.scribeCopyInDetails).toBe(false);
    expect(out.scribeDownloadInDetails).toBe(false);
    expect(out.scribeButtonsBesideText).toBe(true);
    expect(out.promptInScribeManual).toBe(true);
  });
});
