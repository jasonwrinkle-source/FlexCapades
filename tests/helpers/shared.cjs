/* Shared test helpers (refactor Phase 0, 2026-12-21).
   One home for the extract/read/pin/vm-sandbox utilities that had
   been copy-pasted across 13 suites. extractFunction is the
   superset variant: paren-depth parameter scan, string- and
   comment-aware brace matching. New suites import from here
   instead of re-rolling these. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

/* Source-text pin: assert `needle` (string or RegExp) is present. */
function pin(text, needle, label) {
  const ok = needle instanceof RegExp ? needle.test(text)
    : text.includes(needle);
  assert.ok(ok, label || `pin missing: ${String(needle).slice(0, 120)}`);
}

function extractFunction(src, name) {
  const marker = `function ${name}(`;
  const start = src.indexOf(marker);
  assert.ok(start >= 0, `Could not find ${marker}`);
  let p = src.indexOf("(", start), pDepth = 0;
  for (; p < src.length; p++) {
    if (src[p] === "(") pDepth++;
    else if (src[p] === ")") { pDepth--; if (pDepth === 0) break; }
  }
  let i = src.indexOf("{", p);
  assert.ok(i >= 0, `Could not find opening brace for ${name}`);
  let depth = 0, inStr = null, esc = false;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === "\\") { esc = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
    if (ch === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) break; continue; }
    if (ch === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; if (i <= 0) break; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`Unterminated function ${name}`);
}

/* Run extracted/source code in a fresh vm sandbox; returns sandbox. */
function vmRun(code, sandbox) {
  const box = sandbox || {};
  vm.createContext(box);
  vm.runInContext(code, box);
  return box;
}

const { spawnSync } = require("node:child_process");

/* PHP binary for suites that shell out: PHP_BIN wins, else `php`.
   Never hard-code a versioned name (php8.3) in a suite. */
function phpBin() {
  return process.env.PHP_BIN || "php";
}

/* Python binary for suites that shell out: PYTHON_BIN wins, else
   first working `python3` / `python` (skips Windows Store 9009 stub). */
let _cachedPython = null;
function pythonBin() {
  if (_cachedPython) return _cachedPython;
  if (process.env.PYTHON_BIN) return (_cachedPython = process.env.PYTHON_BIN);
  for (const cand of ["python3", "python"]) {
    const r = spawnSync(cand, ["--version"], { encoding: "utf8" });
    if (!r.error && r.status === 0) return (_cachedPython = cand);
  }
  return "python3";
}

module.exports = { ROOT, read, pin, extractFunction, vmRun, phpBin, pythonBin };
