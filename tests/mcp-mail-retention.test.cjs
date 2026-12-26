// MCP mail retention (Jason 2026-12-25): unacked never pruned;
// acked archives 1-2d after last ack, deletes 7d after it;
// owner-involved max 30d; ruling/decision exported to the repo
// (two-phase queue + confirm) before any deletion. Send limits
// unchanged. Behavior runs in the PHP harness; pins here keep
// the ruled numbers from drifting silently.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const D = "site-tree/public_html/mcp-server";
const mail = readFileSync(`${D}/mail.php`, "utf8");
const admin = readFileSync(`${D}/mail-admin.php`, "utf8");
const bridge = readFileSync(`${D}/mail-bridge.php`, "utf8");

test("retention constants match the ruling", () => {
  for (const k of [
    "CAP_MAIL_ACK_ARCHIVE_AFTER = 86400",
    "CAP_MAIL_ACK_DELETE_AFTER = 604800",
    "CAP_MAIL_OWNER_DELETE_AFTER = 2592000",
    "CAP_MAIL_KINDS = ['mail', 'ruling', 'decision']",
    "function cap_mail_prune_in_store",
    "function cap_mail_last_ack",
    "function cap_mail_is_ruling",
    "function cap_mail_ruling_export_queue",
    "function cap_mail_ruling_export_confirm",
    "docs/collaboration/MAIL-ARCHIVE/rulings/",
    "kept_unexported_ruling",
    "kept_unacked",
  ]) assert.ok(mail.includes(k), k);
  for (const k of ["'prune'", "--dry-run", "'ruling-export'",
                   "'ruling-export-confirm'"]) {
    assert.ok(admin.includes(k), "admin " + k);
  }
  assert.ok(bridge.includes("mail_kind"), "bridge carries kind");
});

test("send limits unchanged by the retention ruling", () => {
  for (const k of [
    "CAP_MAIL_BODY_MAX = 8000",
    "CAP_MAIL_COLLABORATOR_SEND_DAY = 500",
    "CAP_MAIL_STRANGER_BODY_MAX = 2000",
    "CAP_MAIL_STRANGER_SEND_DAY = 50",
    "CAP_MAIL_STRANGER_RECIPIENTS_MAX = 3",
    "CAP_MAIL_ENROLL_DAY = 30",
    "CAP_MAIL_VOUCH_DAY = 5",
  ]) assert.ok(mail.includes(k), k);
});

test("php harness: retention table + limits + export gate", (t) => {
  const php = process.env.PHP_BIN || "php";
  const probe = spawnSync(php, ["-v"], { encoding: "utf8" });
  if (probe.error && probe.error.code === "ENOENT") {
    t.skip("no php binary on this lane");
    return;
  }
  for (const f of ["mail.php", "mail-admin.php", "mail-bridge.php"]) {
    const lint = spawnSync(php, ["-l", `${D}/${f}`],
      { encoding: "utf8" });
    assert.equal(lint.status, 0, `${f} php -l: ${lint.stdout}${lint.stderr}`);
  }
  const r = spawnSync(php, ["tests/mcp-mail-retention-harness.php"],
    { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes("RETENTION-OK"), r.stdout);
});
