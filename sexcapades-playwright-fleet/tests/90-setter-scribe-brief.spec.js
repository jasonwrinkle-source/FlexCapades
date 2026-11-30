const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

// Squad 9 — Scene Setter -> Scribe guide brief (2026-11-29).
//
// The Setter's guide (generated Play Guide, or the stored Negotiation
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
// The success path needs a loaded profile cast (vt), which the fleet
// boot state does not provide; it is covered by the bridge's own
// cast/text validation plus manual verification.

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
        emptyCast: bridge([], "Some guide text", "Play Guide"),
        unknownId: bridge(["no-such-profile"], "Some guide text", "Play Guide"),
        blankText: bridge(["no-such-profile"], "   ", "Play Guide"),
        notArray: bridge(null, "Some guide text", "Play Guide"),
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
});
