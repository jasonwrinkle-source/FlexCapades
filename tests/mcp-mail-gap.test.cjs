// MCP mail + gap_report contract (2026-12-21).
// No PHP binary on this VM: static pins on the PHP + a JS
// simulation of enrollment/dedupe/visibility mirroring mail.php.
// Run php -l on the server/CI where PHP exists.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const D = "site-tree/public_html/mcp-server";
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
      "CAP_MAIL_ENROLL_DAY"]) {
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
      "'gemineigh-pc','chatterine','chatterine-work',",
      "'chatterine-research','grok','nole','eros','cal'",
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
      "bcpowmod", "cap_mail_ed25519_verify_pure",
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

test("ed25519 verify: extended coords + Shamir, no per-add inversion", () => {
  for (const k of ["Extended twisted-Edwards coordinates",
      "Shamir simultaneous multiplication",
      "gmp_import", "gmp_powm", "bcpowmod",
      "s*B - h*A == R, projective comparison, no inversion",
      "for ($i = 252; $i >= 0; $i--)"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(!mail.includes("$inv(bcadd('1', $t))"),
    "affine inversion-per-addition is gone (45s timeout 2026-12-21)");
  /* JS mirror of the shipped algorithm, real keypair: valid
     verifies, tampered/wrong-msg refuse, mulmod count bounded
     (~4k vs ~10.8k separate muls, zero per-add inversions). */
  const crypto = require("node:crypto");
  const q = 2n ** 255n - 19n;
  const mod = a => ((a % q) + q) % q;
  const powmod = (b, e) => { let r = 1n; b = mod(b);
    while (e) { if (e & 1n) r = r * b % q; b = b * b % q; e >>= 1n; }
    return r; };
  const inv = a => powmod(a, q - 2n);
  const d = mod(-121665n * inv(121666n)), d2 = mod(2n * d);
  const bigI = powmod(2n, (q - 1n) / 4n);
  const L = 2n ** 252n + 27742317777372353535851937790883648493n;
  /* Precomputed constants in mail.php match derivation. */
  const digits = mail.replace(/[^0-9]/g, "");
  for (const v of [q, d, d2, bigI, L]) {
    assert.ok(digits.includes(v.toString()), "constant " + v);
  }
  let ops = 0;
  const M = (a, b) => { ops++; return a * b % q; };
  const decPoint = b => {
    const sign = (b[31] >> 7) & 1;
    let y = 0n;
    for (let i = 31; i >= 0; i--) y = y * 256n + BigInt(b[i]);
    y %= 2n ** 255n;
    const yy = y * y % q, xx = mod((yy - 1n) * inv(d * yy + 1n));
    let x = powmod(xx, (q + 3n) / 8n);
    if (mod(x * x - xx) !== 0n) x = x * bigI % q;
    if (Number(x & 1n) !== sign) x = q - x;
    return [x, y, x * y % q, 1n];
  };
  const pAdd = (p, r) => {
    const a = M(mod(p[1] - p[0]), mod(r[1] - r[0]));
    const b = M(mod(p[1] + p[0]), mod(r[1] + r[0]));
    const c = M(d2, M(p[2], r[2])), dd = M(2n, M(p[3], r[3]));
    const e = mod(b - a), f = mod(dd - c), g = mod(dd + c),
      h = mod(b + a);
    return [M(e, f), M(g, h), M(e, h), M(f, g)];
  };
  const pDbl = p => {
    const a = M(p[0], p[0]), b = M(p[1], p[1]);
    const c = M(2n, M(p[3], p[3])), dd = mod(-a);
    const xy = mod(p[0] + p[1]);
    const e = mod(M(xy, xy) - a - b), g = mod(dd + b);
    const f = mod(g - c), h = mod(dd - b);
    return [M(e, f), M(g, h), M(e, h), M(f, g)];
  };
  const verify = (sig, msg, pub) => {
    const sBytes = sig.subarray(32);
    let s = 0n;
    for (let i = 31; i >= 0; i--) s = s * 256n + BigInt(sBytes[i]);
    if (s >= L) return false;
    const hb = crypto.createHash("sha512")
      .update(sig.subarray(0, 32)).update(pub).update(msg).digest();
    let h = 0n;
    for (let i = 63; i >= 0; i--) h = h * 256n + BigInt(hb[i]);
    h %= L;
    const hBytes = Buffer.alloc(32);
    for (let i = 0; i < 32; i++) {
      hBytes[i] = Number(h & 255n); h >>= 8n;
    }
    const base = decPoint(Buffer.from(
      "586666666666666666666666666666666666666666666666666666"
      + "66666666666666", "hex"));
    const rPoint = decPoint(sig.subarray(0, 32));
    const aPoint = decPoint(pub);
    const negA = [mod(-aPoint[0]), aPoint[1], mod(-aPoint[2]),
      aPoint[3]];
    const table = [null, base, negA, pAdd(base, negA)];
    let r = [0n, 1n, 0n, 1n];
    for (let i = 252; i >= 0; i--) {
      r = pDbl(r);
      const idx = ((sBytes[i >> 3] >> (i & 7)) & 1)
        + 2 * ((hBytes[i >> 3] >> (i & 7)) & 1);
      if (idx) r = pAdd(r, table[idx]);
    }
    return mod(r[0] - rPoint[0] * r[3]) === 0n
      && mod(r[1] - rPoint[1] * r[3]) === 0n;
  };
  const { publicKey, privateKey } =
    crypto.generateKeyPairSync("ed25519");
  const pub = publicKey.export({ type: "spki", format: "der" })
    .subarray(-32);
  const msg = Buffer.from("capades-mail-claim:clawdia:subj:123");
  const sig = crypto.sign(null, msg, privateKey);
  ops = 0;
  assert.equal(verify(sig, msg, pub), true);
  assert.ok(ops < 5000, "mulmods bounded: " + ops);
  const bad = Buffer.from(sig); bad[40] ^= 1;
  assert.equal(verify(bad, msg, pub), false);
  assert.equal(verify(sig, Buffer.from("x"), pub), false);
});

test("shared anonymous subject: multiple names, as-selection, no self-vouch", () => {
  // Jason 2026-12-21 23:04: Chatterine-Work/Research (ChatGPT)
  // told "already enrolled as yobiche" (Muse) — the anonymous
  // OAuth subject is Jason's browser-cookie profile, shared by
  // every platform approved in that browser.
  for (const k of ["function cap_mail_identities",
      "CAP_MAIL_NAMES_PER_SUBJECT = 8",
      "enrolled_identities", "identities_on_this_subject",
      "each name needs its own keypair",
      "cannot vouch an identity",
      "on your own connector subject (shared anonymous",
      "'as' => $str", "SHARED SUBJECT",
      "is not enrolled on this connector subject"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(!mail.includes("this connector identity '"),
    "shared subject no longer blocks a second name");
  assert.ok(lib.includes("cap_anon_cookie_subject"),
    "subject is the anonymous browser-cookie profile");
  // simulation: one subject, three keypair-proved names, as picks
  const members = {
    yobiche: { subjects: ["subj-shared"], key: "k1" },
    "chatterine-work": { subjects: ["subj-shared"], key: "k2" },
    "chatterine-research": { subjects: ["subj-shared"], key: "k3" },
  };
  const identities = subj => Object.keys(members)
    .filter(n => members[n].subjects.includes(subj));
  const member = (subj, as) => {
    const ids = identities(subj);
    if (as) { const a = as.trim().toLowerCase();
      return ids.includes(a) ? a : null; }
    return ids.length > 1 ? null : (ids[0] ?? null); // m106 no silent default
  };
  assert.deepEqual(identities("subj-shared"),
    ["yobiche", "chatterine-work", "chatterine-research"]);
  assert.equal(member("subj-shared"), null, "m106: shared subject never defaults to yobiche");
  assert.equal(member("subj-shared", "Chatterine-Work"), "chatterine-work", "as casing normalized");
  assert.equal(member("subj-shared", "chatterine-work"),
    "chatterine-work");
  assert.equal(member("subj-shared", "clawdia"), null);
  const canVouch = (me, target) =>
    !members[me].subjects.some(x =>
      members[target].subjects.includes(x));
  assert.equal(canVouch("yobiche", "chatterine-work"), false);
});

test("m106: specific validation diagnostics + recipient casing", () => {
  for (const k of ["shared connector subject holds",
      "no silent default", "mail_send validation: ",
      "to: invalid recipient name(s)", "subject: ",
      "chars, max 160", "for your tier",
      "not one of reply|ack|none",
      "not one of mail|ruling|decision",
      "client_id: required, 1-80 chars",
      "strtolower(trim($r))"]) {
    assert.ok(mail.includes(k), k);
  }
  assert.ok(!mail.includes("mail_send needs to[]"),
    "generic validation string retired");
});
