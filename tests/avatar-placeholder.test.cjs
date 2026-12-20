// Avatar ruling (owner, 2026-12-13): no generated avatar pictures
// for user profiles — supplied image or plain initial only. A stored
// generated anon face reads as no photo. Archetype/sample emblems
// are separate source material and keep their generated emblem.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const src = readFileSync("app/js/modules/05b0-score-terms.js", "utf8");
function extract(name) {
    const marker = `function ${name}(`;
    const start = src.indexOf(marker);
    assert.ok(start >= 0, name);
    let i = src.indexOf("{", start), depth = 0, str = null, esc = false;
    for (; i < src.length; i++) {
        const c = src[i];
        if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === str) str = null; continue; }
        if (c === '"' || c === "'" || c === "`") { str = c; continue; }
        if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
        if (c === "{") depth++;
        else if (c === "}") { depth--; if (!depth) return src.slice(start, i + 1); }
    }
    throw new Error(name);
}

const ctx = {
    window: { SX: { SX_ACTIVE_SKIN: "nouscapades" }, SEXCAPADES_SAMPLE_PROFILES: {
        "nous-keeper": { kind: "archetype", name: "The Keeper of the Dish" }
    } },
    Xe: { "profile-yobiche": "YoBiche", "profile-generated": "Generated Face", "profile-supplied": "Supplied Face" },
    dt: {
        "profile-generated": [{ data: "assets/avatar-anon.webp", width: 1600, height: 1600 }],
        "profile-supplied": [{ data: "data:image/png;base64,iVBORw0KGgo=", width: 10, height: 10 }]
    },
    sampleProfileFlags: {},
    profileSkins: {},
    sxMakeArchetypePhoto: (name) => ({ data: "data:image/svg+xml;emblem:" + name, width: 512, height: 512 })
};
vm.createContext(ctx);
for (const fn of ["sxIsGeneratedAvatarData", "sxInitialPlaceholderPhoto", "sxIsSampleProfileId", "sxProfileAvatarPhoto"]) {
    vm.runInContext(extract(fn), ctx);
}

const fresh = ctx.sxProfileAvatarPhoto("profile-yobiche");
assert.equal(fresh.initialPlaceholder, true, "new user profile: plain initial, no generated picture");
assert.ok(decodeURIComponent(fresh.data).includes(">YO<"), "initial placeholder carries the initials");
assert.ok(!fresh.data.includes("avatar-anon"), "no generated anon face");

const generated = ctx.sxProfileAvatarPhoto("profile-generated");
assert.equal(generated.initialPlaceholder, true, "existing generated avatar now shows initial");

const supplied = ctx.sxProfileAvatarPhoto("profile-supplied");
assert.ok(supplied.data.startsWith("data:image/png"), "user-supplied image still shows");

const archetype = ctx.sxProfileAvatarPhoto("nous-keeper");
assert.ok(archetype.data.includes("emblem:The Keeper of the Dish"), "archetype emblem kept (separate boundary)");

console.log("avatar-placeholder: all assertions passed");
