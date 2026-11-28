const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

test("S4-01 listview route loads and renders content", async ({ page }) => {
  await openApp(page, "#app/listview");
  await expect(page).toHaveURL(/#app\/listview/);
  await expect(page.locator("body")).not.toContainText("NaN");
  await expect(page.locator("body")).not.toContainText("Infinity");
  // The Hot List is a <section aria-label="Hot List" id="outlineDialog">,
  // not a dialog element — the old getByRole("dialog") selector could
  // never match it (found 2026-11-28: the route opens the section with
  // its full row set; the spec was looking for the wrong role).
  const dialog = page.locator("#outlineDialog");
  await expect(dialog).toBeVisible();
  // body.innerText is empty on some headless captures even after the dialog
  // is in the accessibility tree. Read the dialog text in the page.
  const visibleText = (await dialog.evaluate(el => el.innerText || el.textContent || "")).trim();
  expect(visibleText.length).toBeGreaterThan(50);
});
