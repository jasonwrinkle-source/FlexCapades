const { test, expect } = require("./fixtures");
const path = require("path");

// WIDGET-001 probe: two-pole trilinear-line topics (converted from
// xy-switchbox) must render their pole labels at the line's ends, decode
// {line} stances, migrate old switchbox-form ratings on import, and
// round-trip a fresh rating. xpo0111 is the arithmetic case.
test("registry: converted widgets", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 160)));
  await page.goto(`/qa/app.html?verified=1&utm_source=fleet&skin=poliscapades#app/list`);
  await page.waitForFunction(() => window.__SX_SKIN_WIDGETS && Object.keys(window.__SX_SKIN_WIDGETS).length > 10, null, { timeout: 60000 });
  const got = await page.evaluate(() => {
    const reg = window.__SX_SKIN_WIDGETS || {};
    const p = reg["xpo0111"] || {};
    return { widget: p.widget || null, labels: p.labels || null, keys: p.keys || null };
  });
  expect(got.widget).toBe("trilinear-line");
  expect(got.labels).toHaveLength(2);
  expect(errors).toEqual([]);
});

test("registry: fores monopole", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 160)));
  await page.goto(`/qa/app.html?verified=1&utm_source=fleet&skin=forescapades#app/list`);
  await page.waitForFunction(() => window.__SX_SKIN_WIDGETS && Object.keys(window.__SX_SKIN_WIDGETS).length > 10, null, { timeout: 60000 });
  const got = await page.evaluate(() => {
    const reg = window.__SX_SKIN_WIDGETS || {};
    const p = reg["xfo0110"] || {};
    return { widget: p.widget || null, single: p.single || null };
  });
  expect(got.widget).toBe("monopole-slider");
  expect(errors).toEqual([]);
});

test("placard: two-pole line labels, import migration, write round-trip", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 160)));
  await page.goto(`/qa/app.html?verified=1&utm_source=fleet&skin=poliscapades#app/list`);
  await page.waitForFunction(() => window.__SX_SKIN_WIDGETS && Object.keys(window.__SX_SKIN_WIDGETS).length > 10, null, { timeout: 60000 });
  const fixture = path.join(__dirname, "..", "fixtures", "widget-probe-oldform.sexcapades.json");
  await page.locator("#fileInput").setInputFiles(fixture);
  await expect(page.locator("[data-profile-label]", { hasText: "Widget Probe" })).toBeVisible({ timeout: 20000 });

  const labels = await page.evaluate(() => (window.__SX_SKIN_WIDGETS["xpo0111"] || {}).labels || []);
  // The outline node for this topic is a tall off-viewport container, so
  // a locator dblclick never becomes actionable; dispatch the event the
  // app listens for instead (same pattern the debug probe verified).
  const openPlacard = () => page.evaluate(() => {
    const row = document.querySelector('[data-outline-id="xpo0111"]');
    if (!row) return false;
    row.scrollIntoView({ block: "center" });
    row.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    return true;
  });
  expect(await openPlacard()).toBe(true);
  await page.waitForTimeout(900);

  const readDialog = () => page.evaluate(() => {
    const spans = [...document.querySelectorAll(".mark-trilinear-pole")].map(e => e.textContent);
    const ranges = [...document.querySelectorAll('[role="dialog"] input[type="range"]')]
      .filter(el => el.offsetParent).map(el => el.value);
    return { spans, ranges };
  });
  const first = await readDialog();
  console.log("PROBE placard spans=" + JSON.stringify(first.spans) + " ranges=" + JSON.stringify(first.ranges));
  expect(first.spans).toEqual([labels[0], "", labels[1]]);
  // imported old-form rating migrated: advocacy line (60 - -40)/2 = 50,
  // receptivity line (-20 - 10)/2 = -15
  expect(first.ranges.slice(0, 2)).toEqual(["50", "-15"]);

  // write round-trip: move the advocacy track to 30, close, reopen
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('[role="dialog"] input[type="range"]')].filter(e => e.offsetParent)[0];
    el.value = "30";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForTimeout(400);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  expect(await openPlacard()).toBe(true);
  await page.waitForTimeout(900);
  const second = await readDialog();
  console.log("PROBE round-trip ranges=" + JSON.stringify(second.ranges));
  expect(second.ranges[0]).toBe("30");
  expect(errors).toEqual([]);
});
