const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

// Squad 6 — DeKnotter cascade characterization.
//
// Pins the CONTRACT of the layout anneal (window.__SEXCAPADES_LAYOUT_API
// .deknotter, mirrored as .anneal) as of 2026-11-28, not exact geometry:
// sequential full runs in one session are NOT deterministic — a backed-
// out run still leaves the working geometry changed, so run 2 starts
// from a different state than run 1 (observed: backout at fit-branch-4
// with 26 phases, then fit-branch-1 with 23 phases, same branch, same
// session). What is pinned here is what a refactor must preserve: the
// API surface, the unknown-branch receipt, the cloud measurements, the
// run-report invariants, and the anneal-report diagnostic hook
// (window.__sxAnnealReport / #sx-anneal-report), which exists precisely
// so harnesses can capture a run receipt.

test.describe("Squad 6 — deknotter cascade characterization", () => {
  test("S6-01 layout API exposes the deknotter driver and its anneal mirror", async ({ page }) => {
    await openApp(page);
    const surface = await page.evaluate(() => {
      const api = window.__SEXCAPADES_LAYOUT_API;
      if (!api || !api.deknotter) return { unsupported: true };
      return {
        dkKeys: Object.keys(api.deknotter).sort(),
        annealKeys: api.anneal ? Object.keys(api.anneal).sort() : null,
        sameRun: !!(api.anneal && api.anneal.run === api.deknotter.run),
        idle: api.deknotter.active()
      };
    });
    test.skip(surface.unsupported, "Layout API is not exposed on this build");
    for (const key of ["run", "begin", "applyPhase", "end", "active", "measureCloud", "measureCloudsAll", "canonical", "gate", "snapshot", "restore", "log"]) {
      expect(surface.dkKeys, `deknotter.${key}`).toContain(key);
    }
    expect(surface.annealKeys).toEqual(surface.dkKeys);
    expect(surface.sameRun).toBe(true);
    expect(surface.idle).toBeFalsy();
  });

  test("S6-02 unknown branch returns the pinned refusal receipt", async ({ page }) => {
    await openApp(page);
    const r = await page.evaluate(async () => {
      const dk = window.__SEXCAPADES_LAYOUT_API.deknotter;
      const report = await dk.run("ZZZ-NO-SUCH-BRANCH");
      return {
        branch: report.branch,
        reason: report.reason,
        gate: report.gate,
        coverage: report.coverage,
        baseline: report.baseline,
        finalCloud: report.finalCloud,
        delta: report.delta,
        phases: report.phases,
        witnessVerdict: report.witness && report.witness.verdict,
        labelCheck: report.labelCheck
      };
    });
    expect(r.branch).toBe("ZZZ-NO-SUCH-BRANCH");
    expect(r.reason).toBe("unknown branch: ZZZ-NO-SUCH-BRANCH");
    expect(r.gate).toBe("reverted");
    expect(r.coverage).toEqual({ actedOn: 0, totalInBranch: 0 });
    expect(r.baseline).toEqual({ first: null, second: null, variance: null });
    expect(r.finalCloud).toBeNull();
    expect(r.delta).toBeNull();
    expect(r.phases).toEqual([]);
    expect(r.witnessVerdict).toBe("not-run");
    expect(r.labelCheck.unique).toBe(true);
  });

  test("S6-03 cloud measurements are finite and cover every branch", async ({ page }) => {
    await openApp(page);
    const m = await page.evaluate(async () => {
      const dk = window.__SEXCAPADES_LAYOUT_API.deknotter;
      const tax = window.TaxonomyLoader.loadTaxonomy();
      const names = tax.categories.map(c => c.name);
      const one = await dk.measureCloud(names[0]);
      const all = await dk.measureCloudsAll();
      return { names, one, allKeys: all ? Object.keys(all) : null, allValues: all ? Object.values(all) : null };
    });
    expect(m.names).toHaveLength(18);
    expect(Number.isFinite(m.one)).toBe(true);
    expect(m.one).toBeGreaterThanOrEqual(0);
    // measureCloudsAll covers every cloud: the 18 category clouds plus
    // the 45 subcategory clouds (63 total on the current Sex taxonomy).
    expect(m.allKeys).toHaveLength(63);
    for (const name of m.names) expect(m.allKeys).toContain(name);
    for (const v of m.allValues) {
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
    }
  });

  test("S6-04 a full run on Power exchange honors the report invariants and publishes its receipt", async ({ page }) => {
    await openApp(page);
    const out = await page.evaluate(async () => {
      const dk = window.__SEXCAPADES_LAYOUT_API.deknotter;
      const report = await dk.run("Power exchange");
      const hookNode = document.getElementById("sx-anneal-report");
      const hook = hookNode ? JSON.parse(hookNode.textContent || "{}") : null;
      return {
        branch: report.branch,
        labelUnique: report.labelCheck && report.labelCheck.unique,
        coverage: report.coverage,
        decider: report.metric && report.metric.decider,
        stageAtStart: report.stagedScoring && report.stagedScoring.stageAtStart,
        switchPoint: report.stagedScoring && report.stagedScoring.switchPoint,
        reportedNotGated: report.neighbors && report.neighbors.reportedNotGated,
        finalCloud: report.finalCloud,
        gate: report.gate,
        phaseNames: (report.phases || []).map(p => p.name),
        activeAfter: dk.active(),
        hookPending: hook ? hook.pending : null,
        hookBranch: hook && hook.report ? hook.report.branch : null,
        windowReportBranch: window.__sxAnnealReport ? window.__sxAnnealReport.branch : null,
        dkLogIsArray: Array.isArray(window.__sxDkLog)
      };
    });
    expect(out.branch).toBe("Power exchange");
    expect(out.labelUnique).toBe(true);
    expect(out.coverage).toEqual({ actedOn: 20, totalInBranch: 20 });
    expect(out.decider).toBe("crossingnumber");
    expect(out.stageAtStart).toBe("same-branch-only");
    expect(out.switchPoint).toBe("branch-shrink-entry");
    expect(out.reportedNotGated).toBe(true);
    expect(Number.isFinite(out.finalCloud)).toBe(true);
    expect(out.finalCloud).toBeGreaterThanOrEqual(0);
    expect(typeof out.gate).toBe("string");
    expect(out.gate.length).toBeGreaterThan(0);
    expect(out.phaseNames[0]).toBe("throw");
    expect(out.activeAfter).toBeFalsy();
    // The diagnostic hook mirrors the settled run on both surfaces.
    expect(out.hookPending).toBe(false);
    expect(out.hookBranch).toBe("Power exchange");
    expect(out.windowReportBranch).toBe("Power exchange");
    expect(out.dkLogIsArray).toBe(true);
  });
});
