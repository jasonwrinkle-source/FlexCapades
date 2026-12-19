"use strict";
/* Steward naming: user-facing labels only. Endpoint names, signed
   token formats, QR payloads and bot commands are preserved
   byte-for-byte; audit() proves a rename touched labels only. */
const RENAMES = [
  ["Scan to load from Discord", "Scan to load via Steward"],
  ["Share to Discord", "Share via Steward"],
  ["Load from Discord", "Load via Steward"],
  ["Revoke Discord share", "Revoke Steward share"],
];
const PRESERVED = [/api\/[a-z-]+\.php/g, /capades-[A-Za-z0-9-]+/g,
  /\/[a-z]+(?:\s|$)/g];
function renameLabels(text) {
  let out = text;
  for (const [from, to] of RENAMES) out = out.split(from).join(to);
  return out;
}
function audit(before, after) {
  for (const re of PRESERVED) {
    const a = before.match(re) || [], b = after.match(re) || [];
    if (JSON.stringify(a) !== JSON.stringify(b))
      return { ok: false, reason: "preserved_contract_changed", pattern: String(re) };
  }
  if (/Share to Discord|Load from Discord|load from Discord|Revoke Discord share/.test(after))
    return { ok: false, reason: "old_label_remains" };
  return { ok: true };
}
module.exports = { RENAMES, renameLabels, audit };
