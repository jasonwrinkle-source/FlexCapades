const { test, expect } = require("./fixtures");

// Pole-space switchbox probe (Phase 2, 2026-12-01): the two-puck
// pole-space control extends to the Hot List popup and the outline /
// Hot List rows for the same gated topics as Phase 1 (the census's
// 177 placement-form pair topics); every other pair topic keeps the
// cross-slider on both surfaces. Verification reads back through the
// app's own decode: the popup's pole stat boxes are written from
// sxDecodeTopicStance on every redraw, and the row canvas's
// aria-label is written from the decoded record on every render, so
// a drag that stored the wrong shape reads back wrong here.
async function gotoSkin(page, skin) {
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 160)));
  await page.goto(`/qa/app.html?verified=1&utm_source=fleet&skin=${skin}#app/list`);
  await page.waitForFunction(() => window.__SX_SKIN_WIDGETS && Object.keys(window.__SX_SKIN_WIDGETS).length > 10, null, { timeout: 60000 });
  return errors;
}

function nums(text) {
  return (String(text).match(/[+-]?\d+/g) || []).map(Number);
}

test("gated topic: Hot List popup shows the two-puck canvas and a drag writes placement values", async ({ page }) => {
  const errors = await gotoSkin(page, "metaindabacapades");
  await page.evaluate(() => { window.sxOpenHotListWidgetPopup("xmi0001"); });
  await page.waitForTimeout(800);

  await expect(page.locator("#hotListWidgetDialog")).toBeVisible();
  await expect(page.locator("#hotListWidgetBadge")).toHaveText("Switchbox");
  await expect(page.locator("#hotListWidgetCanvas")).toBeVisible();
  await expect(page.locator("#hotListCrossSliderHost")).toBeHidden();
  await expect(page.locator("#hotListCrossSliderHost .xs")).toHaveCount(0);

  // Dialog canvas geometry: 240x240 with a 22-unit pad (the legacy
  // switchbox canvas's pad), so the plot half-size is 98 units and
  // the centre is (120,120).
  const box = await page.locator("#hotListWidgetCanvas").boundingBox();
  const scale = box.width / 240;
  const cx = box.x + 120 * scale, cy = box.y + 120 * scale, r = 98 * scale;

  // Drag the advocacy ghost (parked 10 units left of centre) to
  // pole0 +60 / pole1 +40.
  await page.mouse.move(cx - 10 * scale, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 0.40 * r, cy - 0.60 * r, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const statVals = await page.evaluate(() =>
    Array.from(document.querySelectorAll("#hotListWidgetReadout .mark-tri-stat b")).map(b => b.textContent));
  console.log("PROBE popup stat boxes=" + JSON.stringify(statVals));
  expect(statVals.length).toBe(2);
  expect(Math.abs(Number(statVals[0]) - 60)).toBeLessThanOrEqual(3);
  expect(Math.abs(Number(statVals[1]) - 40)).toBeLessThanOrEqual(3);

  // Drag the receptivity ghost (parked 10 units right of centre) to
  // pole0 -30 / pole1 -20; the canvas aria-label reads both flanks
  // back through the decode on every render.
  await page.mouse.move(cx + 10 * scale, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 0.20 * r, cy + 0.30 * r, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const aria = await page.locator("#hotListWidgetCanvas").getAttribute("aria-label");
  console.log("PROBE popup aria=" + aria);
  const recNums = nums(String(aria).split("Receptivity:")[1] || "");
  expect(Math.abs(recNums[0] - -30)).toBeLessThanOrEqual(3);
  expect(Math.abs(recNums[1] - -20)).toBeLessThanOrEqual(3);
  const advNums = nums(String(aria).split("Receptivity:")[0]);
  expect(Math.abs(advNums[0] - 60)).toBeLessThanOrEqual(3);
  expect(Math.abs(advNums[1] - 40)).toBeLessThanOrEqual(3);
  expect(errors).toEqual([]);
});

test("gated topic: outline row shows the two-puck canvas and a drag writes placement values", async ({ page }) => {
  const errors = await gotoSkin(page, "metaindabacapades");
  const row = page.locator('[data-outline-id="xmi0001"]');
  await row.scrollIntoViewIfNeeded();
  await expect(row.locator("canvas.outline-polespace-canvas")).toHaveCount(1);
  await expect(row.locator(".xs")).toHaveCount(0);

  // Row canvas geometry: 148x148 with a 12-unit pad, so the plot
  // half-size is 62 units and the centre is (74,74).
  const canvas = row.locator("canvas.outline-polespace-canvas");
  const box = await canvas.boundingBox();
  const scale = box.width / 148;
  const cx = box.x + 74 * scale, cy = box.y + 74 * scale, r = 62 * scale;

  // Drag the advocacy ghost (parked 10 units left of centre) to
  // pole0 +50 / pole1 +30.
  await page.mouse.move(cx - 10 * scale, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 0.30 * r, cy - 0.50 * r, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const aria = await canvas.getAttribute("aria-label");
  console.log("PROBE row aria=" + aria);
  const advNums = nums(String(aria).split("Receptivity:")[0]);
  expect(Math.abs(advNums[0] - 50)).toBeLessThanOrEqual(3);
  expect(Math.abs(advNums[1] - 30)).toBeLessThanOrEqual(3);
  expect(errors).toEqual([]);
});

test("classic pair topic: popup and row keep the cross-slider", async ({ page }) => {
  const errors = await gotoSkin(page, "sexcapades");
  const row = page.locator('[data-outline-id="t0051"]');
  await row.scrollIntoViewIfNeeded();
  await expect(row.locator(".outline-cross-host .xs")).toHaveCount(2);
  await expect(row.locator("canvas.outline-polespace-canvas")).toHaveCount(0);

  await page.evaluate(() => { window.sxOpenHotListWidgetPopup("t0051"); });
  await page.waitForTimeout(800);
  await expect(page.locator("#hotListWidgetDialog")).toBeVisible();
  await expect(page.locator("#hotListWidgetBadge")).toHaveText("Cross Slider");
  await expect(page.locator("#hotListWidgetCanvas")).toBeHidden();
  await expect(page.locator("#hotListCrossSliderHost")).toBeVisible();
  await expect(page.locator("#hotListCrossSliderHost .xs")).toHaveCount(2);
  expect(errors).toEqual([]);
});
