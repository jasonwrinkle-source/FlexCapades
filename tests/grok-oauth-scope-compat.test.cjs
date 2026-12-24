// Grok OAuth scope compatibility (2026-12-17).
// No PHP binary on this VM: executable simulation of cap_parse_scopes
// plus static pins that lib.php/mcp.php implement the same contract.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = readFileSync("site-tree/public_html/mcp-server/lib.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-oauth.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-rooms.php", "utf8")
    + "\n" + readFileSync("site-tree/public_html/mcp-server/lib-ratings.php", "utf8");
const mcp = readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8");
const registry = readFileSync(
  "site-tree/public_html/mcp-server/tool-registry.php", "utf8");
const guide = readFileSync("docs/mcp-room-host-guide-2026-12-16.md", "utf8");

const CAP_SCOPES = ["capades.read", "capades.write"];
const CAP_COMPAT_SCOPES = ["openid", "profile", "email", "offline_access",
  "name", "given_name", "family_name", "nickname", "picture",
  "created_at", "updated_at", "identities", "email_verified",
  "phone", "address"];

function parseScopes(raw) {
  if (raw == null || String(raw).trim() === "") return CAP_SCOPES;
  const scopes = [...new Set(String(raw).trim().split(/\s+/))];
  if (scopes.some((s) => ![...CAP_SCOPES, ...CAP_COMPAT_SCOPES].includes(s))) {
    return null;
  }
  return CAP_SCOPES;
}

test("any valid Capades authorization request grants the read/write bundle", () => {
  for (const raw of [
    null,
    "",
    "capades.read",
    "capades.write",
    "capades.read capades.write",
    "capades.write capades.read capades.write",
  ]) {
    assert.deepEqual(parseScopes(raw), CAP_SCOPES, String(raw));
  }
});

test("conventional identity scopes are accepted and stripped, not granted", () => {
  for (const raw of [
    "openid",
    "openid profile email offline_access",
    "openid capades.read",
    "capades.write offline_access",
    "openid profile email name given_name family_name nickname picture created_at identities capades.read capades.write",
  ]) {
    assert.deepEqual(parseScopes(raw), CAP_SCOPES, raw);
  }
});

test("unknown scopes still fail closed", () => {
  assert.equal(parseScopes("capades.admin"), null);
  assert.equal(parseScopes("capades.read admin"), null);
  assert.equal(parseScopes("https://example.com/scope"), null);
});

test("PHP implements bundle normalization and compat-scope stripping", () => {
  assert.ok(lib.includes("'name', 'given_name', 'family_name', 'nickname', 'picture'"));
  assert.ok(lib.includes("'created_at', 'updated_at', 'identities', 'email_verified'"));
  assert.ok(lib.includes("array_merge(CAP_SCOPES, CAP_COMPAT_SCOPES)"));
  assert.ok(lib.includes("Normalize any valid"));
  assert.ok(lib.includes("normalized at authentication and refresh"));
  assert.ok(lib.includes("'scope' => implode(' ', $scopes)"), "consent/token report granted bundle");
});

test("tool discovery and insufficient-scope challenges advertise both scopes", () => {
  assert.ok(mcp.includes("'scopes' => CAP_SCOPES"), "every tool scheme carries bundle");
  assert.ok(mcp.includes("advertising only capades.read on show_topic made"));
  assert.ok(mcp.includes("cap_www_authenticate(implode(' ', CAP_SCOPES), 'insufficient_scope')"));
  assert.ok(mcp.includes("one read/write permission bundle, so a linked connector can bind rooms"));
  // Enforcement classes remain distinct; only the grant is bundled.
  assert.ok(registry.includes("'bind_room' => ['scope' => 'capades.write'"));
  assert.ok(registry.includes("'show_topic' => ['scope' => 'capades.read'"));
});

test("consent and guide name the full bundle and reconnect path", () => {
  assert.ok(lib.includes("bind to a room you name; move its topic widget"));
  assert.ok(lib.includes("show and list topic widgets, check room status"));
  assert.ok(guide.includes("normalized server-side at"));
  assert.ok(guide.includes("No reconnect is"));
});

test("pre-bundle narrow tokens are normalized at authentication and refresh", () => {
  // Grok linked read-only before the bundle, then reused its refresh
  // token through disconnect/reconnect without re-authorizing: the
  // stored narrow scopes must not keep bind/write broken.
  assert.ok(lib.includes(
    "return ['kind' => 'oauth', 'subject' => $row['subject'], 'scopes' => CAP_SCOPES];"),
    "authentication treats any valid token as the bundle");
  assert.ok(!lib.includes("'scopes' => $row['scopes']"),
    "stored narrow scopes never reach enforcement");
  assert.ok(lib.includes("CAP_SCOPES, $row['family'], $row['aud']"),
    "refresh mints bundle tokens and reports the bundle scope");
});

test("mcp.capades.io metadata and unauthenticated challenge trigger OAuth", () => {
  assert.ok(lib.includes("function cap_request_issuer()"));
  assert.ok(lib.includes("'resource' => cap_request_resource()"));
  assert.ok(lib.includes("'authorization_servers' => [cap_request_issuer()]"));
  assert.ok(lib.includes("'issuer' => cap_request_issuer()"));
  assert.ok(lib.includes("in_array($row['aud'] ?? '', CAP_RESOURCE_ALIASES, true)"));
  assert.ok(mcp.includes("$HTTP_STATUS = $auth === null ? 401 : 403;"));
  assert.ok(mcp.includes("cap_send_json($HTTP_STATUS,"));
});

test("WWW-Authenticate challenge is strict ASCII for reqwest/Grok", () => {
  const fn = lib.slice(lib.indexOf("function cap_www_authenticate"),
    lib.indexOf("/* ---------- clients:"));
  assert.ok(!/[^\x00-\x7F]/.test(fn), "no UTF-8 punctuation in header builder");
  assert.ok(!fn.includes("error_description="), "minimal challenge only");
  assert.ok(fn.includes("preg_replace('/[^\\x20-\\x7E]/', '', $v)"));
});
