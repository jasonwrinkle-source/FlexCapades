// Wiring guard (YoBiche defect YOBICHE-2026-12-20-RESPONSA-MODE-BRIEF-DEFECT):
// a private Confidant/Companion brief must never reach a multi-profile
// Setter or a cast >= 2 Scribe, and the chips must disable there.
// Core withholding is behavioral-tested in responsacapades-integration;
// this pins the call sites that pass the group flag into that core.
const assert = require("node:assert");
const fs = require("node:fs");
const read = (p) => fs.readFileSync(p, "utf8");

// No call site may append a brief or render a mode chip with empty opts.
for (const p of ["app/js/modules/06d1-export-dialog.js",
                 "app/js/modules/05-compatibility.js",
                 "app/js/modules/10g-cast-builder-evaluate.js"]) {
  const src = read(p);
  assert.ok(!/SX_RESPONSA_APPEND_BRIEF\([^)]*,\s*\{\}\)/.test(src),
    p + ": brief append without group flag");
  assert.ok(!/SX_RESPONSA_RENDER_MODE_CHIP\([^;]*,\s*\{\}\)/.test(src),
    p + ": mode chip without group flag");
}

// Setter is multi-profile by construction: group:true on brief + chip.
const setter = read("app/js/modules/06d1-export-dialog.js");
assert.match(setter, /SX_RESPONSA_APPEND_BRIEF\(text, "setter", \{ group: true \}\)/,
  "Setter brief carries group:true");
assert.match(setter, /SX_RESPONSA_RENDER_MODE_CHIP\(chip, "setter", \{ group: true \}\)/,
  "Setter chip disables Confidant/Companion");

// Scribe: group derives from live cast size, on brief and chip alike,
// and the chip refreshes when the cast opens/changes.
const scribe = read("app/js/modules/05-compatibility.js");
assert.match(scribe, /SX_RESPONSA_APPEND_BRIEF\(text, "scribe",\s*\{ group: castIds\.length >= 2 \}\)/,
  "Scribe brief withheld at cast >= 2");
assert.match(scribe, /SX_RESPONSA_RENDER_MODE_CHIP\(chip, "scribe",\s*\{ group: responsaScribeCastIds\(\)\.length >= 2 \}\)/,
  "Scribe chip disables Confidant/Companion at cast >= 2");
assert.ok((scribe.match(/__sxResponsaScribeModeChip\(\)/g) || []).length >= 2,
  "Scribe chip refresh wired on cast open");

// Core still withholds private modes under group/shared and disables
// their chip buttons (the behavior the flags above feed).
const core = read("app/js/skin-catalog.js");
assert.match(core, /\(m === "confidant" \|\| m === "companion"\) && \(opts\.shared \|\| opts\.group\)\) return "";/,
  "core brief withheld in group/shared");
assert.match(core, /\(m === "confidant" \|\| m === "companion"\) && \(opts\.shared \|\| opts\.group\)\) \{\s*b\.disabled = true;/,
  "core chip buttons disabled in group/shared");

console.log("responsa-mode-brief-group-guard: PASS");
