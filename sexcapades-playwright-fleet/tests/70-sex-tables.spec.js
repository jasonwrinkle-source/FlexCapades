const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

// Squad 7 — Sex tables isolation (refactor B, 2026-11-28).
//
// The @@DATA datasets (alias tables, topic descriptions, FetLife import
// data) no longer inline into data-bootstrap.js. The build collects them
// into app/data/sex-tables.js as window.__SX_TABLES, shells load that
// script immediately before the bundle, and each token site in the
// bundle is now a (window.__SX_TABLES||{})["<file>.<key>"] lookup.
// These tests pin the dataset inventory and sizes so a future data edit
// that drops or renames a dataset fails loudly here, and pin one
// observed quirk: the Object.freeze token site in 02g1 freezes the
// shared alias-tables.Ee dataset itself.

test.describe("Squad 7 — sex tables isolation", () => {
  test("S7-01 __SX_TABLES carries exactly the 17 datasets at their pinned sizes", async ({ page }) => {
    await openApp(page);
    const shape = await page.evaluate(() => {
      const T = window.__SX_TABLES;
      if (!T) return { missing: true };
      const sizes = {};
      for (const k of Object.keys(T)) {
        const v = T[k];
        sizes[k] = Array.isArray(v) ? v.length : (v && typeof v === "object" ? Object.keys(v).length : typeof v);
      }
      return { keys: Object.keys(T).sort(), sizes };
    });
    expect(shape.missing).toBeFalsy();
    expect(shape.keys).toEqual([
      "alias-tables.Ce", "alias-tables.Ee", "alias-tables.Se", "alias-tables.he",
      "alias-tables.ie", "alias-tables.ue", "alias-tables.we",
      "fetlife-import.aliasBatches", "fetlife-import.htmlFetishCats",
      "fetlife-import.htmlFetishList", "fetlife-import.kinktestItems",
      "fetlife-import.sampleHtml", "fetlife-import.samples",
      "topic-descriptions.Be", "topic-descriptions.He",
      "topic-descriptions.je", "topic-descriptions.qe"
    ]);
    expect(shape.sizes["alias-tables.ie"]).toBe(87);
    expect(shape.sizes["alias-tables.ue"]).toBe(24);
    expect(shape.sizes["alias-tables.Ee"]).toBe(72);
    expect(shape.sizes["topic-descriptions.qe"]).toBe(419);
    expect(shape.sizes["topic-descriptions.He"]).toBe(154);
    expect(shape.sizes["fetlife-import.aliasBatches"]).toBe(153);
    expect(shape.sizes["fetlife-import.kinktestItems"]).toBe(71);
    expect(shape.sizes["fetlife-import.htmlFetishList"]).toBe(102);
    expect(shape.sizes["fetlife-import.sampleHtml"]).toBe("string");
  });

  test("S7-02 the freeze quirk and the sample payload survive the move", async ({ page }) => {
    await openApp(page);
    const q = await page.evaluate(() => {
      const T = window.__SX_TABLES;
      return {
        eeFrozen: Object.isFrozen(T["alias-tables.Ee"]),
        sampleHead: String(T["fetlife-import.sampleHtml"]).slice(0, 15),
        allNonEmpty: Object.values(T).every(v => v != null && (typeof v !== "object" || Object.keys(v).length > 0) && v !== "")
      };
    });
    // 02g1 wraps its Ee token in Object.freeze(...); with the lookup the
    // shared dataset object is what gets frozen. Pinned as observed.
    expect(q.eeFrozen).toBe(true);
    expect(q.sampleHead).toBe("<!DOCTYPE html>");
    expect(q.allNonEmpty).toBe(true);
  });
});
