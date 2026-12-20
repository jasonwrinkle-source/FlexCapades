const { test, expect } = require("./fixtures");
const path = require("path");

// Personal-notes share toggle (updated for 2026-12-03 affirmative-sharing
// ruling): the placard's "Share this note" checkbox reflects each note's
// flag — explicit false = private (unchecked), explicit true = shared
// (checked), and a note with NO flag (pre-split legacy note) = private by
// default (unchecked), since sharing requires affirmative permission
// (02j-profile-state.js sxIsNoteShared, 03e1-mark-dialog.js). Flipping
// the toggle records the choice, and the choice + all note text survive
// a reload via remembered profiles (private notes are retained locally,
// never exported).
test("note share toggle: states, flip, reload survival", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 160)));
  await page.addInitScript(() => {
    try { localStorage.setItem("sexcapades_2x_remember_on", "1"); } catch (e) {}
  });
  await page.goto(`/qa/app.html?verified=1&utm_source=fleet&skin=sexcapades#app/list`);
  await page.waitForFunction(() => window.__SX_SKIN_WIDGETS && Object.keys(window.__SX_SKIN_WIDGETS).length > 10, null, { timeout: 60000 });

  const fixture = path.join(__dirname, "..", "fixtures", "note-probe.sexcapades.json");
  await page.locator("#fileInput").setInputFiles(fixture);
  await expect(page.locator("text=Profile imported")).toBeVisible({ timeout: 20000 });
  await page.locator("button", { hasText: /^OK$/ }).first().click();
  await page.waitForFunction(() => window.FlexcapadesStore && window.FlexcapadesStore.getActiveProfileId() === "profile-note-probe", null, { timeout: 20000 });

  const openPlacard = (id) => page.evaluate((tid) => {
    const row = document.querySelector('[data-outline-id="' + tid + '"]');
    if (!row) return false;
    row.scrollIntoView({ block: "center" });
    row.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    return true;
  }, id);
  const placardState = () => page.evaluate(() => {
    const cb = document.getElementById("markNoteShared");
    const ta = document.getElementById("markNoteInput");
    return { exists: Boolean(cb), checked: cb ? cb.checked : null, text: ta ? ta.value : null };
  });

  // Private note (explicit false): toggle present, unchecked, text shown.
  expect(await openPlacard("t0051")).toBe(true);
  await page.waitForTimeout(900);
  let st = await placardState();
  console.log("PROBE t0051 (private) " + JSON.stringify(st));
  expect(st.exists).toBe(true);
  expect(st.checked).toBe(false);
  expect(st.text).toContain("PRIVATE note text");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // Shared note (explicit true): toggle present, checked, text shown.
  expect(await openPlacard("t0052")).toBe(true);
  await page.waitForTimeout(900);
  st = await placardState();
  console.log("PROBE t0052 (shared) " + JSON.stringify(st));
  expect(st.exists).toBe(true);
  expect(st.checked).toBe(true);
  expect(st.text).toContain("SHARED note text");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // Legacy note (no flag): private by default -> checkbox UNCHECKED.
  expect(await openPlacard("t0053")).toBe(true);
  await page.waitForTimeout(900);
  st = await placardState();
  console.log("PROBE t0053 (legacy) " + JSON.stringify(st));
  expect(st.exists).toBe(true);
  expect(st.checked).toBe(false);
  expect(st.text).toContain("LEGACY note text");

  // Flip it to shared and close (closing saves note + flag).
  await page.locator("#markNoteShared").click();
  st = await placardState();
  expect(st.checked).toBe(true);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1500);

  // The remembered-profiles payload retains all notes locally, with
  // the flipped flag recorded as true and explicit flags preserved.
  const stored = await page.evaluate(() => {
    const raw = localStorage.getItem("sexcapades_2x_remembered_profiles");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const profs = parsed.profiles || {};
    const first = Object.values(profs)[0];
    return first ? first.data : null;
  });
  console.log("PROBE stored noteShared=" + JSON.stringify(stored && stored.noteShared) + " notes=" + JSON.stringify(stored && Object.keys(stored.notes || {})));
  expect(stored).not.toBeNull();
  expect(JSON.stringify(stored.notes)).toContain("LEGACY note text");
  expect(JSON.stringify(stored.notes)).toContain("SHARED note text");
  expect(JSON.stringify(stored.notes)).toContain("PRIVATE note text");
  expect(stored.noteShared.t0053).toBe(true);
  expect(stored.noteShared.t0052).toBe(true);
  expect(stored.noteShared.t0051).toBe(false);

  // Reload: profile restored, the flipped choice and the note survive.
  await page.reload();
  await page.waitForFunction(() => window.__SX_SKIN_WIDGETS && Object.keys(window.__SX_SKIN_WIDGETS).length > 10, null, { timeout: 60000 });
  await page.waitForFunction(() => window.FlexcapadesStore && window.FlexcapadesStore.getActiveProfileId() === "profile-note-probe", null, { timeout: 20000 });
  expect(await openPlacard("t0053")).toBe(true);
  await page.waitForTimeout(900);
  st = await placardState();
  console.log("PROBE t0053 after reload " + JSON.stringify(st));
  expect(st.checked).toBe(true);
  expect(st.text).toContain("LEGACY note text");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  expect(errors).toEqual([]);
});
