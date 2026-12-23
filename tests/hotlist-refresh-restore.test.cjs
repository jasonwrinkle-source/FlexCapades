// Hot List refresh restore (2026-12-13, Jason report): refreshing
// #app/list "started someone over" — the list showed the empty
// "New profile" preview at 0 rated until the view was re-entered,
// even though the remembered profile restored fine. Two ordering
// defects: (1) loadStoredProfiles treated importData's promise
// (importers pack not yet loaded) as a finished import and activated
// before the profile existed; (2) the pending outline boot captured
// the empty preview before restore and rebuilt for it afterwards.
// Behavioral proof is the headless probe; these pin the mechanism.
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const test = require("node:test");

const storage = (readFileSync("app/js/modules/09a-profile-storage-migrations.js", "utf8") + readFileSync("app/js/modules/09b-profile-storage-live.js", "utf8") + readFileSync("app/js/modules/09c-profile-storage-menu.js", "utf8"));
const render = (readFileSync("app/js/modules/03d5a-outline-render-guided-hotlist.js", "utf8") + readFileSync("app/js/modules/03d5b-outline-render-open-close-tooltip-arm.js", "utf8"));

test("restore awaits each import before activating", () => {
    assert.ok(storage.includes("async function loadStoredProfiles()"));
    assert.ok(storage.includes("imported = await api.importData(profileId, attempt === 2 ? sanitizedRestoreData(data) : data, { rememberRestore: true });"));
    // Activation happens after the awaited loop, never inside it.
    const loopAt = storage.indexOf("for (const profileId of Object.keys(storedProfiles))");
    const activateAt = storage.indexOf("api.activate(targetId);");
    assert.ok(loopAt !== -1 && activateAt > loopAt);
});

test("pending outline boot yields empty preview to restored active profile", () => {
    assert.ok(render.includes("if ((!pendingArg || pendingArg === Et) && Mt && vt[Mt]) pendingArg = Mt;"));
});
