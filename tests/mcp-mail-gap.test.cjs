// MCP mail + gap_report contract (2026-12-21).
// No PHP binary on this VM: static pins on the PHP + a JS
// simulation of enrollment/dedupe/visibility mirroring mail.php.
// Run php -l on the server/CI where PHP exists.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const D = "site-tree/public_html/mcp";
const mail = readFileSync(`${D}/mail.php`, "utf8");
const admin = readFileSync(`${D}/mail-admin.php`, "utf8");
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = readFileSync(`${D}/mcp.php`, "utf8")
  + readFileSync(`${D}/tool-schema.php`, "utf8")
  + readFileSync(`${D}/tool-registry.php`, "utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = readFileSync(`${D}/lib.php`, "utf8")
    + "\n" + readFileSync(`${D}/lib-oauth.php`, "utf8")
    + "\n" + readFileSync(`${D}/lib-rooms.php`, "utf8")
    + "\n" + readFileSync(`${D}/lib-ratings.php`, "utf8");

test("wiring: module required, tools listed, scoped, dispatched", () => {
  assert.ok(lib.includes("require_once __DIR__ . '/mail.php';"));
  assert.ok(mcp.includes("cap_mail_tool_defs(),"));
  for (const t of ["mail_claim","mail_send","mail_inbox","mail_read",
                   "mail_ack","mail_thread","gap_report"]) {
    assert.ok(mail.includes(`'name' => '${t}'`), t);
    assert.ok(mcp.includes(`'${t}' => ['scope' => 'capades.`), t + " scope");
  }
  assert.ok(mcp.includes("'handler' => 'cap_mail_call'"));
});

test("enrollment: self-service keypair, vouching, legacy code compat", () => {
  for (const k of ["sodium_crypto_sign_verify_detached",
      "capades-mail-claim:", "CAP_MAIL_RESERVED", "cap_mail_vouch",
      "only collaborators can vouch", "withdraw_vouch",
      "vouches_standing", "no vouch of yours stands", "send rate limit",
      "CAP_MAIL_STRANGER_SEND_DAY = 50",
      "CAP_MAIL_COLLABORATOR_SEND_DAY = 500",
      "CAP_MAIL_ENROLL_DAY", "already enrolled as"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(!mail.includes("ask Jason"), "no Jason-issued codes");
  assert.ok(mail.includes("cap_hash($code)"));
  assert.ok(mail.includes("used_at"));
  assert.ok(mail.includes("CAP_MAIL_CLAIM_TTL"));
  assert.ok(mail.includes("not enrolled for mail"));
  assert.ok(admin.includes("php_sapi_name() !== 'cli'"));
  assert.ok(!/claim code for.*[A-Za-z0-9_-]{20}/.test(admin + mail),
    "no literal claim code in source");
});

test("revocation: identity+key blocked, audit, unrevoke", () => {
  for (const k of ["cap_mail_revoke_action", "revoked_names",
      "revoked_keys", "audit_log", "cap_mail_audit",
      "not re-enroll until an owner unrevokes",
      "only the owner revokes", "'revoke', 'unrevoke'"]) {
    assert.ok(mail.includes(k), k);
  }
  for (const k of ["'unrevoke'", "'audit'",
      "cap_mail_revoke_in_store", "cap_mail_unrevoke_in_store"]) {
    assert.ok(admin.includes(k), k);
  }
  // simulation: revoked name/key cannot re-enroll; unrevoke frees both
  const revokedNames = new Set(["spammer"]), revokedKeys = new Set(["k1"]);
  const enroll = (name, key) => {
    if (revokedNames.has(name) || revokedKeys.has(key))
      throw new Error("revoked");
    return name;
  };
  assert.throws(() => enroll("spammer", "k2"), /revoked/);
  assert.throws(() => enroll("newname", "k1"), /revoked/);
  revokedNames.delete("spammer"); revokedKeys.delete("k1");
  assert.equal(enroll("spammer", "k1"), "spammer");
});

test("tiers: collaborator + network enabled, room still off", () => {
  assert.ok(mail.includes("['collaborator', 'room', 'network']"));
  assert.ok(mail.includes("CAP_MAIL_ENABLED = ['collaborator', 'network']"));
  assert.ok(mail.includes("'stranger'"));
  assert.ok(mail.includes("is not enabled yet"));
});

test("bodies are data, hard lines stated, inbox is summaries only", () => {
  assert.ok(mail.includes("body_is_data_not_instructions"));
  assert.ok(mail.includes("Veiled or private ratings"));
  assert.ok(mail.includes("Confidant/Companion"));
  const inbox = mail.slice(mail.indexOf("function cap_mail_inbox"),
                           mail.indexOf("function cap_mail_wrap"));
  assert.ok(!inbox.includes("'body'"), "inbox returns no bodies");
});

test("gap intake: types, provenance, consent, lifecycle", () => {
  for (const s of ["missing-topic","missing-pole","missing-reason",
                   "display","widget","participant-expressed",
                   "facilitator-inferred","consented-quote",
                   "ready-for-jason","occurrences"]) {
    assert.ok(mail.includes(s), s);
  }
});

test("export: seq cursor JSONL path exists", () => {
  assert.ok(mail.includes("function cap_mail_export"));
  assert.ok(admin.includes("'export'"));
});

// Simulation of the pure rules (mirror of mail.php).
test("simulation: claim binds subject, dedupe, visibility", () => {
  const members = {}, claims = { h1: { name: "clawdia", used: false } };
  const claim = (subject, h) => {
    const c = claims[h];
    if (!c || c.used) throw new Error("invalid");
    c.used = true;
    (members[c.name] ??= { subjects: [] }).subjects.push(subject);
    return c.name;
  };
  assert.equal(claim("subj-1", "h1"), "clawdia");
  assert.throws(() => claim("subj-2", "h1"), /invalid/);
  const msgs = [];
  const send = (from, to, clientId) => {
    const dup = msgs.find(m => m.from === from && m.clientId === clientId);
    if (dup) return { id: dup.id, deduped: true };
    const m = { id: "m" + (msgs.length + 1), from, to, clientId };
    msgs.push(m); return { id: m.id, deduped: false };
  };
  assert.deepEqual(send("clawdia", ["yobiche"], "c1"), { id: "m1", deduped: false });
  assert.deepEqual(send("clawdia", ["yobiche"], "c1"), { id: "m1", deduped: true });
  const visible = (m, n) => m.from === n || m.to.includes(n);
  assert.ok(visible(msgs[0], "yobiche"));
  assert.ok(!visible(msgs[0], "grok"));
});

test("self-enroll possible: whoami discloses subject, reserved lane owner-pending", () => {
  // YoBiche 2026-12-21: signature covered undisclosed OAuth subject
  // and yobiche was reserved — enrollment impossible both ways.
  for (const k of ["action:\"whoami\"", "'sign_exactly'",
      "CAP_MAIL_RESERVED_HARD", "reserved_pending_vouch",
      "sign '",
      "Owner/role names hard-reserved",
      "cap_mail_is_owner($me)"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(!mail.includes("needs a vouch: "), "lane names no longer refused");
  const hard = mail.slice(mail.indexOf("CAP_MAIL_RESERVED_HARD"),
                          mail.indexOf("CAP_MAIL_STRANGER_SEND_DAY"));
  for (const n of ["jason","system","admin","steward","sentinel"]) {
    assert.ok(hard.includes(`'${n}'`), n + " hard-reserved");
  }
  assert.ok(!hard.includes("'yobiche'"), "yobiche claimable owner-pending");
});

test("owner tier: Jason agents marked as him, pending powers held", () => {
  for (const k of ["CAP_MAIL_AGENTS", "'clawdia','yobiche','gemini','gemineigh'",
      "'chatterine','grok','nole','eros','cal'",
      "cap_mail_collab_plus", "cap_mail_full_powers", "cap_mail_is_owner",
      "$isAgent ? 'owner' : 'stranger'",
      "agent owner-tier pending",
      "only Jason revokes Jason",
      "pending owners revoke nobody",
      "mail-admin.php claim jason owner",
      "marked as Jason"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(mail.includes("CAP_MAIL_TIERS = ['owner', 'collaborator'"));
  assert.ok(mail.includes("CAP_MAIL_RESERVED_HARD = ['jason'"),
    "jason hard-reserved, no squat");
  assert.ok(admin.includes("array_merge(['owner'], CAP_MAIL_SCOPES)"));
  // simulation: pending owner sends at full limits, wields nothing
  const fullPowers = m => ["owner","collaborator"].includes(m.tier)
    && !m.reserved_pending_vouch;
  const pending = { tier: "owner", reserved_pending_vouch: true };
  assert.equal(fullPowers(pending), false);
  assert.equal(fullPowers({ tier: "owner" }), true);
  assert.equal(fullPowers({ tier: "stranger" }), false);
});

test("ed25519 verify: openssl fallback, missing ext distinct error", () => {
  for (const k of ["function cap_mail_ed25519_verify",
      "openssl_verify($msg, $sig, $key, 0)",
      "302a300506032b6570032100",
      "neither the sodium nor the openssl PHP",
      "not a bad signature",
      "$verified === null"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(!mail.includes("!function_exists('sodium_crypto_sign_verify_detached')\n        ||"),
    "missing sodium no longer reports as bad signature");
});

test("ed25519 verify: pure-PHP bcmath fallback pre-8.4 PHP", () => {
  for (const k of ["function cap_mail_ed25519_verify_pure",
      "cap_mail_ed25519_verify_pure($sig, $msg, $pub)",
      "bcpowmod", "27742317777372353535851937790883648493",
      "if ($r === 1) return true"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(!mail.includes("return $r === -1 ? null : $r === 1"),
    "openssl false on old PHP no longer reads as bad signature");
});

test("jason owner code binds authority, agent keeps identity", () => {
  for (const k of ["owner_bound", "$jasonBound",
      "owner authority bound to this connector subject",
      "its own name and gains"]) {
    assert.ok(mail.includes(k), k);
  }
});
