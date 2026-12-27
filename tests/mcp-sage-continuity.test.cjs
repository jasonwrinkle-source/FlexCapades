"use strict";
/* Sage continuity phase 1 (2026-12-27): Mcp-Session-Id mint/validate,
   bind stores session hash + OAuth client_id, dispatch injects an
   empty room_binding only for the sole active binding matching
   session+subject+client, last_tool_at reaches host status.
   Fail closed throughout: unknown/mismatched session 404s, zero or
   several matches inject nothing, revocation (host disconnect)
   kills injection and aliases with the binding.
   Static invariants always run; the behavioral half executes the
   real mcp.php in the disposable php-harness tree when php exists
   (same contract as php-behavior-harness: php absence fails unless
   CAP_ALLOW_NO_PHP=1). */
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { requirePhp, makeDisposableTree, startPhpServer,
  request } = require("./helpers/php-harness.cjs");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const MCP = "site-tree/public_html/mcp-server/";

test("continuity: static invariants", () => {
  const lib = read(MCP + "lib.php");
  const mcp = read(MCP + "mcp.php");
  const registry = read(MCP + "tool-registry.php");
  const roomTools = read(MCP + "mcp-room-tools-lib.php");
  const sync = read(MCP + "lib-rooms-sync.php");
  assert.ok(lib.includes("function cap_mcp_session_mint"), "mint in lib");
  assert.ok(lib.includes("function cap_mcp_session_validate"),
    "validate in lib");
  assert.ok(lib.includes("Access-Control-Expose-Headers: "
    + "WWW-Authenticate, Mcp-Session-Id"), "session header exposed");
  assert.ok(lib.includes("count($matches) !== 1"),
    "sole-match only, fail closed");
  assert.ok(lib.includes("'alias_of' => $origKey")
    || lib.includes("$alias['alias_of'] = $origKey"),
    "injection mints alias, original token stays hashed at rest");
  assert.ok(mcp.includes("cap_mcp_session_mint($AUTH)"),
    "mint at initialize");
  assert.ok(mcp.includes("Mcp-Session-Id unknown or expired"),
    "unknown session 404s for re-initialize");
  assert.ok(registry.includes("cap_continuity_inject_binding($auth)"),
    "dispatch injects");
  assert.ok(registry.includes("isset($schema['properties']['room_binding'])"),
    "only tools declaring room_binding gain one");
  assert.ok(roomTools.includes("cap_binding_attach_continuity"),
    "bind stamps session hash + client_id");
  assert.ok(sync.includes("$facilitator['last_tool_at']"),
    "host status carries last_tool_at");
});

const php = requirePhp();
if (php === null) {
  test("continuity behavior waived (CAP_ALLOW_NO_PHP=1)",
    { skip: "no usable php on this lane" }, () => {});
} else {
  const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
  const TOKENS = {
    one: "harness-token-one-0123456789abcdef",
    two: "harness-token-two-0123456789abcdef",
  };
  let tree, server, sessionId, room1, room2, binding1;
  const rpc = (method, params, headers) => request(
    server.base, "/mcp-server/mcp.php",
    { json: { jsonrpc: "2.0", id: 7, method, params }, headers });
  const call = (name, args, headers) => rpc("tools/call",
    { name, arguments: args }, headers);
  const auth1 = () => ({ authorization: `Bearer ${TOKENS.one}` });
  const withSession = () => ({ ...auth1(), "mcp-session-id": sessionId });
  const store = (name) => JSON.parse(fs.readFileSync(
    path.join(tree.privateDir, name + ".json"), "utf8"));
  const createRoom = async () => {
    const r = await request(server.base, "/mcp-server/room.php",
      { json: { action: "create", skin: "flexcapades",
        host_profile_uuid: null, agenda: [] } });
    assert.strictEqual(r.status, 201, r.text);
    return r.json;
  };
  const hostAction = (room, action) => request(
    server.base, "/mcp-server/room.php",
    { json: { action, room_id: room.room_id,
      host_secret: room.host_secret } });

  test.before(async () => {
    tree = makeDisposableTree();
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const access = {};
    access[sha(TOKENS.one)] = { subject: "subject-one",
      client_id: "client-one", scopes: ["capades.read", "capades.write"],
      exp, aud: "https://capades.io/mcp", iss: "https://capades.io/mcp" };
    access[sha(TOKENS.two)] = { subject: "subject-two",
      client_id: "client-two", scopes: ["capades.read", "capades.write"],
      exp, aud: "https://capades.io/mcp", iss: "https://capades.io/mcp" };
    fs.writeFileSync(path.join(tree.privateDir, "oauth.json"),
      JSON.stringify({ access, clients: {
        "client-one": { client_name: "Harness Sage" },
        "client-two": { client_name: "Other Sage" } } }));
    server = await startPhpServer(php, tree);
  });
  test.after(async () => {
    if (server) await server.stop();
    if (tree) tree.cleanup();
  });

  test("initialize mints a session for OAuth, none for anonymous",
    async () => {
      const r = await rpc("initialize",
        { protocolVersion: "2025-06-18" }, auth1());
      assert.strictEqual(r.status, 200, r.text);
      sessionId = r.headers.get("mcp-session-id");
      assert.match(sessionId || "", /^[A-Za-z0-9_-]{43}$/);
      assert.ok((r.headers.get("access-control-expose-headers") || "")
        .includes("Mcp-Session-Id"));
      const anon = await rpc("initialize",
        { protocolVersion: "2025-06-18" }, {});
      assert.strictEqual(anon.headers.get("mcp-session-id"), null);
      const sessions = store("mcp-sessions");
      assert.ok(sessions.sessions[sha(sessionId)], "stored hashed");
      assert.ok(!JSON.stringify(sessions).includes(sessionId),
        "plaintext session id never at rest");
    });

  test("empty room_binding injects nothing before any bind", async () => {
    const r = await call("room_status", { room_binding: "" },
      withSession());
    assert.strictEqual(r.json.result.isError, true, r.text);
  });

  test("bind stores session hash + client_id + last_tool_at", async () => {
    room1 = await createRoom();
    const r = await call("bind_room",
      { room_code: room1.room_code, bind_secret: room1.bind_secret,
        facilitator_name: "Harness Sage" }, withSession());
    assert.ok(!r.json.result.isError, r.text);
    binding1 = r.json.result.structuredContent.room_binding;
    assert.ok(binding1);
    assert.ok(r.json.result.structuredContent.facilitator.last_tool_at,
      "bind response facilitator carries last_tool_at");
    const rooms = store("rooms");
    const row = rooms.bindings[sha(binding1)];
    assert.ok(row, "binding keyed by token hash");
    assert.strictEqual(row.mcp_session_hash, sha(sessionId));
    assert.strictEqual(row.oauth_client_id, "client-one");
    assert.strictEqual(typeof row.last_tool_at, "number");
    assert.ok(!JSON.stringify(rooms).includes(binding1),
      "plaintext binding token never at rest");
  });

  test("sole matching session re-attaches an empty room_binding",
    async () => {
      const r = await call("room_status", { room_binding: "" },
        withSession());
      assert.ok(!r.json.result.isError, r.text);
      assert.strictEqual(
        r.json.result.structuredContent.room_code, room1.room_code);
      const rooms = store("rooms");
      const aliases = Object.values(rooms.bindings)
        .filter((b) => b.alias_of);
      assert.strictEqual(aliases.length, 1, "one alias minted");
      assert.strictEqual(aliases[0].alias_of, sha(binding1));
      assert.strictEqual(aliases[0].status, "active");
      const poll = await hostAction(room1, "poll");
      assert.strictEqual(poll.status, 200, poll.text);
      assert.ok(poll.json.facilitator.last_tool_at,
        "host poll facilitator carries last_tool_at");
    });

  test("no session, wrong identity, unknown session all fail closed",
    async () => {
      const noSession = await call("room_status",
        { room_binding: "" }, auth1());
      assert.strictEqual(noSession.json.result.isError, true);
      const wrongIdentity = await call("room_status",
        { room_binding: "" },
        { authorization: `Bearer ${TOKENS.two}`,
          "mcp-session-id": sessionId });
      assert.strictEqual(wrongIdentity.status, 404, wrongIdentity.text);
      const unknown = await call("room_status", { room_binding: "" },
        { ...auth1(), "mcp-session-id": "A".repeat(43) });
      assert.strictEqual(unknown.status, 404, unknown.text);
      const malformed = await call("room_status", { room_binding: "" },
        { ...auth1(), "mcp-session-id": "not a session" });
      assert.strictEqual(malformed.status, 404, malformed.text);
    });

  test("second bound room makes the match ambiguous: no injection",
    async () => {
      room2 = await createRoom();
      const bind = await call("bind_room",
        { room_code: room2.room_code, bind_secret: room2.bind_secret,
          facilitator_name: "Harness Sage" }, withSession());
      assert.ok(!bind.json.result.isError, bind.text);
      const r = await call("room_status", { room_binding: "" },
        withSession());
      assert.strictEqual(r.json.result.isError, true,
        "ambiguous sole-match fails closed");
      const rooms = store("rooms");
      const liveAliases = Object.values(rooms.bindings)
        .filter((b) => b.alias_of && b.status === "active"
          && b.mcp_session_hash === sha(sessionId));
      assert.strictEqual(liveAliases.length, 0,
        "aliases retired when sole match ends");
    });

  test("revocation respected: disconnect ends injection", async () => {
    const drop2 = await hostAction(room2, "host_disconnect_facilitator");
    assert.strictEqual(drop2.status, 200, drop2.text);
    const soleAgain = await call("room_status", { room_binding: "" },
      withSession());
    assert.ok(!soleAgain.json.result.isError, soleAgain.text);
    const drop1 = await hostAction(room1, "host_disconnect_facilitator");
    assert.strictEqual(drop1.status, 200, drop1.text);
    const after = await call("room_status", { room_binding: "" },
      withSession());
    assert.strictEqual(after.json.result.isError, true,
      "no injection after host disconnect");
    const explicit = await call("room_status",
      { room_binding: binding1 }, withSession());
    assert.strictEqual(explicit.json.result.isError, true);
    assert.ok(explicit.json.result.content[0].text
      .includes("DISCONNECTED"), explicit.text);
    const rooms = store("rooms");
    const liveAliases = Object.values(rooms.bindings)
      .filter((b) => b.alias_of && b.status === "active");
    assert.strictEqual(liveAliases.length, 0,
      "aliases revoked with the binding");
  });

  test("DELETE terminates the session; reuse 404s", async () => {
    const del = await request(server.base, "/mcp-server/mcp.php",
      { method: "DELETE", headers: withSession() });
    assert.strictEqual(del.status, 204, del.text);
    const reuse = await call("room_status", { room_binding: "" },
      withSession());
    assert.strictEqual(reuse.status, 404, reuse.text);
  });
}
