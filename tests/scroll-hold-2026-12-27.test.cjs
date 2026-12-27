"use strict";
/* Jason, 2026-12-27: "Whenever I scroll, I get slung back
   up to the blinking widgets." Three slings, three holds:
   room re-render height collapse, reason panel replaced
   on every poll, profile-tab scrollIntoView dragging the
   page vertically. User scroll always wins. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");

test("room re-render reserves height and restores reader scroll", () => {
  const src = read("app/js/modules/10h55-sentinel-live-core.js");
  const capture = src.indexOf("pageScrollY");
  const rewrite = src.indexOf(
    "live.innerHTML = consentCharterPopupHtml(s) + html;");
  assert.ok(capture > -1 && capture < rewrite,
    "scroll captured before the panel rewrite");
  assert.ok(src.includes('live.style.minHeight = liveHeight + "px"'),
    "panel height reserved through widget remount");
  assert.ok(src.includes("window.scrollTo(pageScrollX, pageScrollY)"),
    "reader position restored after mount");
  assert.ok(src.includes("their newest scroll always wins"),
    "deferred restore never fights a fresh user scroll");
});

test("reason panel is not replaced when its html is unchanged", () => {
  const src = read("app/js/modules/10h34-sentinel-reason-actions.js");
  assert.ok(src.includes(
    "if (panel._sxReasonHtml === html) return true;"),
    "unchanged poll leaves the DOM (and reader) alone");
  assert.ok(src.includes("next._sxReasonHtml = html;"),
    "replacement carries the html it was built from");
});

test("profile tab travel moves the strip, never the page", () => {
  const src = read(
    "app/js/modules/08b-ui-wiring-fetlife-table-observers.js");
  const fn = src.slice(src.indexOf("function keepActiveInView"));
  const body = fn.slice(0, fn.indexOf("\n  }") + 4);
  assert.ok(!body.includes("active.scrollIntoView"),
    "no scrollIntoView: it scrolls the page to the strip");
  assert.ok(body.includes("tabs.scrollLeft +="),
    "strip scrolls horizontally itself");
});
