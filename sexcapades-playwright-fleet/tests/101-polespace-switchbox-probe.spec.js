const { test, expect } = require("./fixtures");

// Pole-space switchbox probe (Phase 1, 2026-12-01): the gated
// placement-form pair topics (the census's 177) get the two-puck
// pole-space canvas on the placard; every other pair topic keeps the
// cross-slider. The readout under the canvas is written from
// sxDecodeTopicStance on every sync, so its values are the stored
// placement record read back through the app's own decode: a drag
// that stored the wrong shape would read back Unrated or wrong.
async function openPlacard(page, topicId) {
  const opened = await page.evaluate((id) => {
    const row = document.querySelector('[data-outline-id="' + id + '"]');
    if (!row) return false;
    row.scrollIntoView({ block: "center" });
    row.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    return true;
  }, topicId);
  expect(opened).toBe(true);
  await page.waitForTimeout(900);
}

async function gotoSkin(page, skin) {
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 160)));
  await page.goto(`/qa/app.html?verified=1&utm_source=fleet&skin=${skin}#app/list`);
  await page.waitForFunction(() => window.__SX_SKIN_WIDGETS && Object.keys(window.__SX_SKIN_WIDGETS).length > 10, null, { timeout: 60000 });
  return errors;
}

// Canvas geometry: the pole-space canvas is 288x288 with a 22-unit
// pad (the legacy switchbox canvas's pad), so the plot half-size is
// 122 units and the centre is (144,144).
function planeMath(box) {
  const scale = box.width / 288;
  return { scale, cx: box.x + 144 * scale, cy: box.y + 144 * scale, r: 122 * scale };
}
function atValue(m, v0, v1) {
  return { x: m.cx + (v1 / 100) * m.r, y: m.cy - (v0 / 100) * m.r };
}
function parseReadout(text) {
  const nums = (String(text).match(/[+-]?\d+/g) || []).map(Number);
  return nums;
}

test("gated topic: two-puck canvas, drag writes placement values, drag-off unrates one flank", async ({ page }) => {
  const errors = await gotoSkin(page, "metaindabacapades");
  await openPlacard(page, "xmi0001");

  // The pole-space stage shows; the cross-slider host is hidden.
  await expect(page.locator("#markPoleSpaceStage")).toBeVisible();
  await expect(page.locator("#markPoleSpaceCanvas")).toBeVisible();
  await expect(page.locator("#markCrossSliderHost")).toBeHidden();
  await expect(page.locator("#markPoleSpaceAdvVal")).toHaveText("Unrated");
  await expect(page.locator("#markPoleSpaceRecVal")).toHaveText("Unrated");

  const box = await page.locator("#markPoleSpaceCanvas").boundingBox();
  const m = planeMath(box);

  // Drag the advocacy ghost (parked left of centre) to
  // pole0 +60 / pole1 +40. Derived intensity = strongest holding.
  await page.mouse.move(m.cx - 10 * m.scale, m.cy);
  await page.mouse.down();
  const advTarget = atValue(m, 60, 40);
  await page.mouse.move(advTarget.x, advTarget.y, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const advText = await page.locator("#markPoleSpaceAdvVal").textContent();
  const advNums = parseReadout(advText);
  console.log("PROBE advocacy readout=" + advText);
  expect(Math.abs(advNums[0] - 60)).toBeLessThanOrEqual(3);
  expect(Math.abs(advNums[1] - 40)).toBeLessThanOrEqual(3);
  expect(Math.abs(advNums[2] - 60)).toBeLessThanOrEqual(3);
  await expect(page.locator("#markPoleSpaceRole")).toContainText("Holding both");

  // Drag the receptivity ghost (parked right of centre) to
  // pole0 -30 / pole1 -20: the Against both quadrant.
  await page.mouse.move(m.cx + 10 * m.scale, m.cy);
  await page.mouse.down();
  const recTarget = atValue(m, -30, -20);
  await page.mouse.move(recTarget.x, recTarget.y, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const recText = await page.locator("#markPoleSpaceRecVal").textContent();
  const recNums = parseReadout(recText);
  console.log("PROBE receptivity readout=" + recText);
  expect(Math.abs(recNums[0] - -30)).toBeLessThanOrEqual(3);
  expect(Math.abs(recNums[1] - -20)).toBeLessThanOrEqual(3);
  await expect(page.locator("#markPoleSpaceRole")).toContainText("Against both");
  // Advocacy survived the receptivity write.
  const advText2 = await page.locator("#markPoleSpaceAdvVal").textContent();
  expect(Math.abs(parseReadout(advText2)[0] - 60)).toBeLessThanOrEqual(3);

  // Drag the advocacy puck off the top edge and release: advocacy
  // unrates, receptivity keeps its values.
  await page.mouse.move(advTarget.x, advTarget.y);
  await page.mouse.down();
  await page.mouse.move(m.cx, box.y - 60, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await expect(page.locator("#markPoleSpaceAdvVal")).toHaveText("Unrated");
  const recText2 = await page.locator("#markPoleSpaceRecVal").textContent();
  console.log("PROBE after drag-off receptivity readout=" + recText2);
  expect(Math.abs(parseReadout(recText2)[0] - -30)).toBeLessThanOrEqual(3);
  expect(Math.abs(parseReadout(recText2)[1] - -20)).toBeLessThanOrEqual(3);

  // Close and reopen: the stored record reads back the same way.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await openPlacard(page, "xmi0001");
  await expect(page.locator("#markPoleSpaceStage")).toBeVisible();
  await expect(page.locator("#markPoleSpaceAdvVal")).toHaveText("Unrated");
  const recText3 = await page.locator("#markPoleSpaceRecVal").textContent();
  expect(Math.abs(parseReadout(recText3)[0] - -30)).toBeLessThanOrEqual(3);
  expect(errors).toEqual([]);
});

test("classic pair topic keeps the cross-slider", async ({ page }) => {
  const errors = await gotoSkin(page, "sexcapades");
  await openPlacard(page, "t0051");
  await expect(page.locator("#markSwitchboxWrap")).toBeVisible();
  await expect(page.locator("#markCrossSliderHost")).toBeVisible();
  await expect(page.locator("#markCrossSliderHost .xs")).toHaveCount(2);
  await expect(page.locator("#markPoleSpaceStage")).toBeHidden();
  expect(errors).toEqual([]);
});

test("quest flat pair topic keeps the cross-slider", async ({ page }) => {
  const errors = await gotoSkin(page, "questcapades");
  await openPlacard(page, "xqu0045");
  await expect(page.locator("#markSwitchboxWrap")).toBeVisible();
  await expect(page.locator("#markCrossSliderHost")).toBeVisible();
  await expect(page.locator("#markCrossSliderHost .xs")).toHaveCount(2);
  await expect(page.locator("#markPoleSpaceStage")).toBeHidden();
  expect(errors).toEqual([]);
});
