const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

// Squad 5 — importer characterization tests.
//
// These pin the CURRENT behavior of the ProfileIO parsers (window.__
// sexcapades.ProfileIO.parse) for the kinktest, bdsmtest, fetlife, and
// checklist importers. They are characterization tests, not correctness
// tests: the expected values below were captured from the live build on
// 2026-11-28 (before/after the fetlife-import.json data extraction and
// the topic-toString dedup, whose outputs were verified identical), so a
// failure here means importer behavior CHANGED — update the expectations
// only when that change is deliberate.
//
// Sample inputs are the app's own built-in converter samples (the same
// strings the converter dialog offers), plus small hand-made inputs for
// the alias-table and unmapped-term paths.

const BDSMTEST_SAMPLE = "100% Dominant 82% Switch 64% Rigger 41% Rope bunny 18% Primal (Prey)";
const KINKTEST_SAMPLE = "Pleasure Control: 48% Dom, 36% sub\nRestraint: 0% Dom, 70% sub\nRoleplay: 19% Dom, 22% sub\nDegradation: 4% Dom, 22% sub\nPain: 8% Dom, 3% sub\nSensation: 0% Dom, 0% sub\nEdge Play: 0% Dom, 0% sub\nPotty Play: 0% Dom, 0% sub";
const FETLIFE_SAMPLE = "Into: Spanking — Everything to do with it, Rope bondage — Giving, Leather — Wearing Curious about: Pet play — Receiving Soft limits: Temperature play Hard limits: Choking";

async function parseAll(page, cases) {
  // Importer pipeline ships as a lazy pack (2026-12-06 A2); load it
  // before reading the parser API it publishes.
  await page.evaluate(() => window.SX.sxLoadImporters());
  return page.evaluate((cases) => {
    const api = window.__sexcapades && window.__sexcapades.ProfileIO;
    if (!api || typeof api.parse !== "function") return { unsupported: true };
    const out = {};
    for (const [name, kind, text] of cases) {
      try { out[name] = api.parse(kind, text); }
      catch (e) { out[name] = { threw: String(e && e.message || e) }; }
    }
    return out;
  }, cases);
}

test.describe("Squad 5 — importer characterization", () => {
  test("S5-01 BDSMtest roles map to pinned topics, directions, and warnings", async ({ page }) => {
    await openApp(page);
    const r = await parseAll(page, [
      ["sample", "bdsmtest", BDSMTEST_SAMPLE + "\n0% Submissive\n50% Wizard"]
    ]);
    test.skip(r.unsupported, "ProfileIO parser API is not exposed on this build");
    const s = r.sample;
    expect(s.threw).toBeUndefined();
    expect(s.ratings).toEqual({
      c0001: { give: 100 },
      t0022: { give: 64, receive: 41 },
      t0408: { receive: 18 }
    });
    // A 0% score marks the role's node neutral + discrete even when the
    // same node also carries a rating from another role (Submissive 0%
    // lands on c0001, which Dominant already rated).
    expect(s.neutralNodes).toEqual({ c0001: true });
    expect(s.discreteNodes).toEqual({ c0001: true });
    expect(s.mappedLines).toBe(5);
    expect(s.totalLines).toBe(7);
    expect(s.warnings).toEqual([
      "Result 2: “Switch” has no close Sexcapades topic and was skipped.",
      "Result 7: “Wizard” is not one of the 25 BDSMtest roles."
    ]);
    expect(s.mappings).toEqual([
      "Dominant → POWEREX · give · 100",
      "Rigger → BONDAGE›Restraint · give · 64",
      "Rope bunny → BONDAGE›Restraint · receive · 41",
      "Primal (Prey) → PSYCHOL›Sensual / primal / humiliation · receive · 18",
      "Submissive → POWEREX · receive · Neutral"
    ]);
  });

  test("S5-02 KinkTest results paste maps all eight categories", async ({ page }) => {
    await openApp(page);
    const r = await parseAll(page, [["sample", "kinktest", KINKTEST_SAMPLE]]);
    test.skip(r.unsupported, "ProfileIO parser API is not exposed on this build");
    const s = r.sample;
    expect(s.threw).toBeUndefined();
    expect(s.ratings).toEqual({
      c0013: { give: -4, receive: -28 },
      c0002: { give: -100, receive: 40 },
      c0005: { give: -62, receive: -56 },
      c0008: { give: -92, receive: -56 },
      c0003: { give: -92, receive: -97 },
      c0004: { give: -100, receive: -100 },
      c0014: { give: -100, receive: -100 }
    });
    expect(s.mappedLines).toBe(8);
    expect(s.totalLines).toBe(8);
    expect(s.warnings).toEqual([]);
    expect(s.mappings[0]).toBe("Pleasure Control → ORGASM · give 48% · receive 36%");
    expect(s.mappings[7]).toBe("Potty Play → FLUIDS · give 0% · receive 0%");
  });

  test("S5-03 KinkTest Q&A format records favorites and hard limits as annotations", async ({ page }) => {
    await openApp(page);
    const r = await parseAll(page, [
      ["qa", "kinktest", "Bondage: 85% dom, 30% sub\n#1: favorite\n#2: hard limit"]
    ]);
    test.skip(r.unsupported, "ProfileIO parser API is not exposed on this build");
    const s = r.qa;
    expect(s.threw).toBeUndefined();
    expect(s.ratings).toEqual({ c0002: { give: 70, receive: -40 } });
    expect(s.annotations).toEqual({ t0327: "favorite", t0360: "limit" });
    expect(s.discreteNodes).toEqual({ t0327: true, t0360: true });
    expect(s.mappedLines).toBe(3);
    expect(s.totalLines).toBe(3);
  });

  test("S5-04 FetLife paste sample maps spanking, rope bondage, and the leather limit", async ({ page }) => {
    await openApp(page);
    const r = await parseAll(page, [["sample", "fetlife", FETLIFE_SAMPLE]]);
    test.skip(r.unsupported, "ProfileIO parser API is not exposed on this build");
    const s = r.sample;
    expect(s.threw).toBeUndefined();
    expect(s.ratings).toEqual({
      t0056: { give: 80, receive: 80 },
      c0002: { give: 85 }
    });
    expect(s.annotations).toEqual({ t0153: "limit" });
    expect(s.discreteNodes).toEqual({ t0153: true });
    expect(s.unmappedFetishes).toEqual([]);
    expect(s.notApplied).toEqual([]);
    expect(s.mappedLines).toBe(3);
    expect(s.mappings.map(m => m.text)).toEqual([
      "Spanking ⇒ IMPACT›Hand spanking›Hand spanking · give + receive · into 80",
      "Rope bondage ⇒ BONDAGE · give · into 85",
      "Leather ⇒ CLOTHNG›Materials›Leather · annotation: wearing · Hard Limit"
    ]);
  });

  test("S5-05 FetLife alias table resolves batch aliases to their topic (extracted data)", async ({ page }) => {
    await openApp(page);
    const r = await parseAll(page, [
      ["alias", "fetlife", "Into: Blow Jobs — Everything to do with it"]
    ]);
    test.skip(r.unsupported, "ProfileIO parser API is not exposed on this build");
    const s = r.alias;
    expect(s.threw).toBeUndefined();
    // "Blow Jobs" is the first entry of the first alias batch in
    // app/data/fetlife-import.json (aliasBatches), mapped to t0291.
    expect(s.ratings).toEqual({ t0291: { give: 80, receive: 80 } });
    expect(s.suggestions).toEqual([{
      name: "Blow Jobs",
      parentId: "t0291",
      parentPath: "SEXACTS›Oral›Oral sex",
      section: "into",
      direction: "both",
      value: 80
    }]);
    expect(s.mappedLines).toBe(1);
  });

  test("S5-06 FetLife unrecognized term is reported, not dropped", async ({ page }) => {
    await openApp(page);
    const r = await parseAll(page, [
      ["unmapped", "fetlife", "Into: Zqxjkvbnm — Everything to do with it"]
    ]);
    test.skip(r.unsupported, "ProfileIO parser API is not exposed on this build");
    const s = r.unmapped;
    expect(s.threw).toBeUndefined();
    expect(s.ratings).toEqual({});
    expect(s.unmappedFetishes).toEqual([{ fetish_name: "Zqxjkvbnm", list_type: "into" }]);
    expect(s.warnings).toEqual(["Item 2: “Zqxjkvbnm” was not recognized or has no matching topic."]);
    expect(s.mappedLines).toBe(0);
    expect(s.totalLines).toBe(1);
  });

  test("S5-07 Checklist Yes/No/Maybe lines map with pinned values", async ({ page }) => {
    await openApp(page);
    const r = await parseAll(page, [
      ["list", "checklist", "Spanking: Yes\nBondage: No\nTickling: Maybe"]
    ]);
    test.skip(r.unsupported, "ProfileIO parser API is not exposed on this build");
    const s = r.list;
    expect(s.threw).toBeUndefined();
    expect(s.ratings).toEqual({
      t0056: { give: 100, receive: 100 },
      t0100: { give: 35, receive: 35 }
    });
    expect(s.annotations).toEqual({ c0002: "notinterested" });
    expect(s.discreteNodes).toEqual({ c0002: true });
    expect(s.mappedLines).toBe(3);
    expect(s.totalLines).toBe(3);
    expect(s.mappings).toEqual([
      "Spanking → IMPACT›Hand spanking›Hand spanking · give + receive · 100",
      "Bondage → BONDAGE · give + receive · Not Interested",
      "Tickling → SENSATN›Touch & temperature›Tickling · give + receive · 35"
    ]);
  });
});
