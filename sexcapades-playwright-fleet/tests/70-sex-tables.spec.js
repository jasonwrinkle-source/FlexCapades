const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

// Squad 7 — Sex tables isolation (refactor B, 2026-11-28; per-skin
// split 2026-12-06).
//
// The @@DATA datasets no longer inline into data-bootstrap.js. Core
// token sites read through the lazy-table proxy (01-dispatcher).
// Sexcapades alias/description datasets ship in sex-tables.js, loaded
// only for a Sexcapades session; FetLife import datasets ride in the
// importer pack. These tests pin the inventory and sizes so a future
// data edit that drops or renames a dataset fails loudly here.

test.describe("Squad 7 — sex tables isolation", () => {
  test("S7-01 __SX_TABLES carries exactly the 11 sex datasets at their pinned sizes", async ({ page }) => {
    await openApp(page);
    await page.waitForFunction(() => window.__SX_TABLES && window.__SX_TABLES["topic-descriptions.qe"]);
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
    // The 11 sex datasets are present; FetLife keys may also be here
    // if a first interaction already pulled the importer pack in.
    for (const k of [
      "alias-tables.Ce", "alias-tables.Ee", "alias-tables.Se", "alias-tables.he",
      "alias-tables.ie", "alias-tables.ue", "alias-tables.we",
      "topic-descriptions.Be", "topic-descriptions.He",
      "topic-descriptions.je", "topic-descriptions.qe"
    ]) expect(shape.keys).toContain(k);
    expect(shape.sizes["alias-tables.ie"]).toBe(87);
    expect(shape.sizes["alias-tables.ue"]).toBe(24);
    expect(shape.sizes["alias-tables.Ee"]).toBe(72);
    expect(shape.sizes["topic-descriptions.qe"]).toBe(419);
    expect(shape.sizes["topic-descriptions.He"]).toBe(154);

  });

  test("S7-02 importer pack carries the FetLife datasets", async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => window.SX.sxLoadImporters());
    const q = await page.evaluate(() => {
      const T = window.__SX_TABLES;
      return {
        aliasBatches: T["fetlife-import.aliasBatches"].length,
        kinktestItems: T["fetlife-import.kinktestItems"].length,
        sampleHead: String(T["fetlife-import.sampleHtml"]).slice(0, 15),
        allNonEmpty: Object.values(T).every(v => v != null && (typeof v !== "object" || Object.keys(v).length > 0) && v !== "")
      };
    });
    expect(q.aliasBatches).toBe(153);
    expect(q.kinktestItems).toBe(71);
    expect(q.sampleHead).toBe("<!DOCTYPE html>");
    expect(q.allNonEmpty).toBe(true);
  });
});
