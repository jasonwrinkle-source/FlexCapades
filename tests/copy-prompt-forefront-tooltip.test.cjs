// Copy prompt forefront + single tooltip layer (Jason, 2026-12-20):
// buttons were pushed below QR heading/widget/finder and looked
// dead; black custom tooltip + white native title both fired.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
let fails = 0;
const check = (n, c) => { if (!c) { console.error("FAIL:", n); fails++; } };

const { roomSource } = require("./helpers/family-source.cjs");
const room = roomSource();
check("Host live controls strip carries mainPromptHtml ahead of topicHtml (Jason 2026-12-21/22)",
  room.includes("doorbellBannerHtml +\n                mainPromptHtml +") &&
  room.includes("html = controlsHtml + topicHtml"));
check("copy click via closest", room.includes('t.closest("[data-room-mcp-copy]")'));
check("interview click via closest", room.includes('t.closest("[data-room-interview-me]")'));
check("button feedback copied", room.includes('"Copied ✓"'));
check("button feedback connecting", room.includes('"Connecting…"'));
check("panel status aria-live", room.includes('data-room-mcp-status role="status"'));

// No element carries both native title and custom tooltip in the
// static sources (black custom layer only; white native removed).
for (const dir of ["app/html", "app/js/modules"]) {
  for (const f of fs.readdirSync(path.join(root, dir))) {
    if (!/\.(html|js)$/.test(f)) continue;
    const s = read(path.join(dir, f));
    for (const m of s.matchAll(/<[a-zA-Z][^<>]{0,1200}>/g)) {
      if (m[0].includes("data-ui-tooltip") && /\stitle=/.test(m[0])) {
        check(`double tooltip in ${f}: ${m[0].slice(0, 80)}`, false);
      }
    }
  }
}
if (fails) { console.error(fails + " failure(s)"); process.exit(1); }
console.log("copy-prompt-forefront-tooltip: PASS");
