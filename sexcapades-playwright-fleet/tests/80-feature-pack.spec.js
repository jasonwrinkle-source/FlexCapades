const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

// Squad 8 — Lazy feature pack (refactor A, 2026-11-28).
//
// The AI modules (10b BYOK core, 10c Scribe story generation, 10d Scribe
// TTS narration, 10e Scene Setter AI) ship as data-features.js, loaded
// on demand by 01c-feature-loader.js via window.__sxLoadFeatures().
// They are window-mediated and register through __sxInit, whose late
// callbacks run immediately, so post-boot arrival is the designed path.
// S8-01 proves boot does not depend on the pack by aborting its request;
// S8-02 pins the loader contract; S8-03 pins the first-interaction
// auto-load.

test.describe("Squad 8 — lazy feature pack", () => {
  test("S8-01 boot completes with the feature pack unreachable", async ({ page }) => {
    await page.route("**/data-features.js", route => route.abort());
    await openApp(page);
    const state = await page.evaluate(() => ({
      loaderType: typeof window.__sxLoadFeatures,
      loadedFlag: typeof window.__sxFeaturesLoaded === "function" ? window.__sxFeaturesLoaded() : null,
      byokCore: typeof window.__sxAiByokCore,
      narrate: typeof window.__sxScribeNarrate
    }));
    expect(state.loaderType).toBe("function");
    expect(state.loadedFlag).toBe(false);
    expect(state.byokCore).toBe("undefined");
    expect(state.narrate).toBe("undefined");
    await page.unroute("**/data-features.js");
  });

  test("S8-02 __sxLoadFeatures injects the pack once and surfaces the AI globals", async ({ page }) => {
    await openApp(page);
    const out = await page.evaluate(async () => {
      const p1 = window.__sxLoadFeatures();
      const p2 = window.__sxLoadFeatures();
      const resolved = await p1;
      const narrate = window.__sxScribeNarrate;
      return {
        samePromise: p1 === p2,
        resolved,
        loadedFlag: window.__sxFeaturesLoaded(),
        byokCoreType: typeof window.__sxAiByokCore,
        narrateType: typeof narrate,
        narrateHasFunction: !!narrate && Object.values(narrate).some(v => typeof v === "function"),
        setterLabelType: typeof window.__sxSetterSyncGenerateLabel,
        scriptCount: document.querySelectorAll('script[src*="data-features.js"]').length
      };
    });
    expect(out.samePromise).toBe(true);
    expect(out.resolved).toBe(true);
    expect(out.loadedFlag).toBe(true);
    expect(out.byokCoreType).toBe("object");
    expect(out.narrateType).toBe("object");
    expect(out.narrateHasFunction).toBe(true);
    expect(out.setterLabelType).toBe("function");
    expect(out.scriptCount).toBe(1);
  });

  test("S8-03 pointer interaction auto-loads the pack", async ({ page }) => {
    // openApp may itself click the age gate (also a pointer interaction),
    // so the pre-state is not pinned; what is pinned is that after a
    // pointer interaction the pack arrives without any explicit call.
    await openApp(page);
    await page.mouse.click(8, 8);
    await page.waitForFunction(() => window.__sxFeaturesLoaded() === true, null, { timeout: 15000 });
  });
});
