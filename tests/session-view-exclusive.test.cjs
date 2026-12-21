"use strict";
/* Jason, 2026-12-21: participant phone in Session showed Hot
   List chrome (Interview me / Submit what you've got / Guided
   Ladder, first profile chip labelled Host) stacked over the
   session room. App views are exclusive: opening one view
   closes every other, whatever path opened it. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

function fakeEl(id) {
  const attrs = new Set();
  const classes = new Set();
  return {
    id,
    hidden: true,
    hasAttribute: (n) => attrs.has(n),
    setAttribute: (n) => attrs.add(n),
    removeAttribute: (n) => attrs.delete(n),
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
    },
  };
}

const ids = ["outlineDialog", "safetyDialog", "sceneScoutDialog",
  "negotiationDialog", "scribeChoiceDialog", "scribeDialog"];
const els = {};
ids.forEach((id) => { els[id] = fakeEl(id); });

const sandbox = {
  window: { SX: { sxErrLog: () => {} } },
  document: {
    body: { dataset: {} },
    getElementById: (id) => els[id] || null,
    querySelectorAll: () => [],
  },
  HTMLDialogElement: function () {},
  console,
};
sandbox.window.document = sandbox.document;
vm.createContext(sandbox);
const src = fs.readFileSync(
  path.join(__dirname, "..", "app", "js", "view-nav", "01-dialog-helpers.js"),
  "utf8");
vm.runInContext(src, sandbox);
const dlg = sandbox.window.SX.sxDialog;
assert.ok(dlg, "sxDialog published");

// Hot List open, then Session opens: Hot List must close.
dlg.openById("outlineDialog");
assert.strictEqual(els.outlineDialog.hidden, false, "hot list open");
dlg.openById("safetyDialog");
assert.strictEqual(els.safetyDialog.hidden, false, "session open");
assert.strictEqual(els.outlineDialog.hidden, true,
  "hot list closed when session opens (no Interview me / Host chip leak)");
assert.strictEqual(els.outlineDialog.hasAttribute("open"), false);
assert.strictEqual(sandbox.document.body.dataset.sxView, "safety");

// Leak already stacked, Session re-opened: stack is cleaned.
els.outlineDialog.hidden = false;
els.outlineDialog.setAttribute("open", "");
dlg.openById("safetyDialog");
assert.strictEqual(els.outlineDialog.hidden, true,
  "re-opening session clears an already-stacked hot list");

// Reverse direction stays exclusive too.
dlg.openById("outlineDialog");
assert.strictEqual(els.safetyDialog.hidden, true, "session closed by hot list");
assert.strictEqual(sandbox.document.body.dataset.sxView, "list");

// Non-view dialogs are untouched by view exclusivity.
const plain = fakeEl("someDialog");
plain.open = false;
plain.showModal = function () { this.open = true; };
dlg.open(plain);
assert.strictEqual(plain.open, true, "plain dialog opens");
assert.strictEqual(els.outlineDialog.hidden, false, "view stays open under plain dialog");

console.log("session-view-exclusive: PASS");
