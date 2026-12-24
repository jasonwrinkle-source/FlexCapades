"use strict";
/* PHP behavior harness (refactor Phase 2, slice B, 2026-12-21).
   Executes the real PHP entry points — MCP dispatch in
   site-tree/public_html/mcp-server/mcp.php and the hosted endpoints
   (voice-token.php plus the zero-test-mention completion.php,
   histogram.php, rung_times.php, counter.php) — inside the
   disposable production-shaped tree from helpers/php-harness.cjs,
   generalizing tests/interaction-runtime.php's copy-it-away
   pattern. Loopback only, fixture secrets only, nothing real is
   opened. Wired into the suite by the tests/*.test.cjs glob
   (`npm test`); php absence fails, never skips, unless
   CAP_ALLOW_NO_PHP=1 (same contract as mcp-php-parse).
   Tests share one tree/server and run in order: pre-seed refusals
   first, then the fixture seed, then the seeded behavior. */
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { requirePhp, makeDisposableTree, startPhpServer,
  request, runPhpScript } = require("./helpers/php-harness.cjs");

const php = requirePhp();
if (php === null) {
  test("php behavior harness waived (CAP_ALLOW_NO_PHP=1)",
    { skip: "no usable php on this lane" }, () => {});
} else {
  let tree, server, seed;
  const api = (name) => `/hosted/api/${name}`;
  const rpc = (method, params, headers) => request(
    server.base, "/mcp-server/mcp.php",
    { json: { jsonrpc: "2.0", id: 7, method, params }, headers });

  test.before(async () => {
    tree = makeDisposableTree();
    server = await startPhpServer(php, tree);
  });
  test.after(async () => {
    if (server) await server.stop();
    if (tree) tree.cleanup();
  });

  test("hosted endpoints refuse cleanly before any data exists",
    async () => {
      for (const [name, extra] of [
        ["completion.php", { count: 0 }],
        ["histogram.php?topic=harness_topic", { count: 0 }],
        ["rung_times.php", { total_sessions: 0 }],
      ]) {
        const r = await request(server.base, api(name));
        assert.strictEqual(r.status, 200, name);
        assert.deepStrictEqual(r.json,
          { ok: false, error: "no data yet", ...extra }, name);
      }
      const opt = await request(server.base, api("completion.php"),
        { method: "OPTIONS" });
      assert.strictEqual(opt.status, 200, "completion OPTIONS");

      const get = await request(server.base, api("voice-token.php"));
      assert.strictEqual(get.status, 405);
      assert.deepStrictEqual(get.json,
        { ok: false, error: "POST only" });
      const vopt = await request(server.base,
        api("voice-token.php"), { method: "OPTIONS" });
      assert.strictEqual(vopt.status, 200, "voice OPTIONS");
      const badJson = await request(server.base,
        api("voice-token.php"), { json: "not json" });
      assert.strictEqual(badJson.status, 400);
      assert.strictEqual(badJson.json.error, "JSON body required");
      const unknown = await request(server.base,
        api("voice-token.php"), { json: { action: "nope" } });
      assert.strictEqual(unknown.status, 400);
      assert.strictEqual(unknown.json.error, "Unknown action");
      const unconfigured = await request(server.base,
        api("voice-token.php"), { json: {
          action: "host_register",
          tenant_key: "harness-tenant-key-0123456789abcdef",
          room: "HARNESS1", host_seat: "seat-a" } });
      assert.strictEqual(unconfigured.status, 503);
      assert.strictEqual(unconfigured.json.code,
        "voice_not_configured");
    });

  test("seeded stats endpoints aggregate, isolate skins, " +
    "exclude fleet and duplicates", async () => {
    seed = JSON.parse(runPhpScript(php, "tests/php-harness-seed.php",
      [tree.legacyDataDir, tree.canonicalDataDir]));
    assert.strictEqual(seed.sex_surveys_deduped, 24);
    assert.strictEqual(seed.quest_surveys, 5);
    assert.strictEqual(seed.favorite_count, 12);
    assert.strictEqual(seed.pace_sessions, 6);

    const completion = await request(server.base,
      api("completion.php"));
    assert.strictEqual(completion.status, 200);
    assert.strictEqual(completion.json.ok, true);
    assert.strictEqual(completion.json.enough_data, true);
    assert.strictEqual(completion.json.skin, "sexcapades");
    assert.strictEqual(completion.json.total_surveys, 24,
      "duplicate profile + fleet rows excluded");
    assert.strictEqual(completion.json.bins.length, 10);
    assert.strictEqual(
      completion.json.bins.reduce((a, b) => a + b, 0), 24);
    assert.strictEqual(completion.json.topic_total, 370);
    assert.strictEqual(completion.json.avg_topics, seed.avg_topics);
    assert.strictEqual(completion.json.sessions.one,
      seed.session_users);
    assert.strictEqual(completion.json.sessions.total_users,
      seed.session_users);

    const quest = await request(server.base,
      api("completion.php?skin=quest"));
    assert.deepStrictEqual(quest.json, { ok: true,
      enough_data: false, count: 5, min_required: 20,
      skin: "questcapades" }, "prefix skin, isolated, below floor");

    const hist = await request(server.base,
      api("histogram.php?topic=harness_topic"));
    assert.strictEqual(hist.json.ok, true);
    assert.strictEqual(hist.json.enough_data, true);
    assert.strictEqual(hist.json.count, seed.histogram_count);
    assert.strictEqual(hist.json.respondents, 24);
    assert.strictEqual(hist.json.bins.length, 12);
    assert.strictEqual(hist.json.bins.reduce((a, b) => a + b, 0),
      24);
    assert.strictEqual(hist.json.markers.favorite.n,
      seed.favorite_count);
    assert.strictEqual(hist.json.markers.favorite.pct, 50);
    assert.ok(hist.json.markers.favorite.ci > 0);
    assert.strictEqual(hist.json.markers._surveys, 24);

    const histQuest = await request(server.base, api(
      "histogram.php?topic=harness_topic&skin=questcapades"));
    assert.strictEqual(histQuest.json.enough_data, false);
    assert.strictEqual(histQuest.json.count, 5);

    const unrated = await request(server.base,
      api("histogram.php?topic=unrated_topic"));
    assert.strictEqual(unrated.json.enough_data, false);
    assert.strictEqual(unrated.json.count, 0);
    assert.strictEqual(unrated.json.markers._surveys, 24,
      "marker denominator is the deduplicated respondent set");

    for (const bad of ["histogram.php", "histogram.php?topic=bad!"]) {
      const r = await request(server.base, api(bad));
      assert.strictEqual(r.status, 400, bad);
      assert.strictEqual(r.json.error, "missing or invalid topic");
    }

    const rung = await request(server.base, api("rung_times.php"));
    assert.strictEqual(rung.json.ok, true);
    assert.strictEqual(rung.json.enough_data, true);
    assert.strictEqual(rung.json.skin, "sexcapades");
    assert.strictEqual(rung.json.total_sessions,
      seed.pace_sessions, "fleet pace rows excluded");
    assert.strictEqual(rung.json.topics_per_minute,
      seed.topics_per_minute);
    const band = rung.json.bins.find((b) => b.n > 0);
    assert.deepStrictEqual(band,
      { range: "50-100", avg_min: 10, n: 6 });

    const rungQuest = await request(server.base,
      api("rung_times.php?skin=questcapades"));
    assert.strictEqual(rungQuest.json.enough_data, false);
    assert.strictEqual(rungQuest.json.total_sessions, 0);
  });

  test("counter counts a same-origin uuid once, refuses the rest",
    async () => {
      const get = await request(server.base, "/hosted/counter.php");
      assert.strictEqual(get.status, 405);
      const uuid = "123e4567-e89b-42d3-a456-426614174000";
      const foreign = await request(server.base,
        "/hosted/counter.php", { form: { uuid },
          headers: { origin: "https://evil.example" } });
      assert.strictEqual(foreign.status, 403);
      const own = { headers: { origin: "https://sexcapades.io" } };
      const first = await request(server.base, "/hosted/counter.php",
        { form: { uuid }, ...own });
      assert.deepStrictEqual(first.json, { visitors: 1 });
      const again = await request(server.base, "/hosted/counter.php",
        { form: { uuid }, ...own });
      assert.deepStrictEqual(again.json, { visitors: 1 },
        "same uuid counted once");
      const invalid = await request(server.base,
        "/hosted/counter.php",
        { form: { uuid: "not-a-uuid" }, ...own });
      assert.deepStrictEqual(invalid.json, { visitors: 1 },
        "invalid uuid never increments");
    });

  test("voice-token mints, spends and rotates capabilities",
    async () => {
      const voice = (json) => request(server.base,
        api("voice-token.php"), { json });
      const badKey = await voice({ action: "host_register",
        tenant_key: "wrong-tenant-key-0123456789abcdef",
        room: "HARNESS1", host_seat: "seat-a" });
      assert.strictEqual(badKey.status, 403);
      assert.strictEqual(badKey.json.code, "bad_tenant_key");

      const reg = await voice({ action: "host_register",
        tenant_key: seed.tenant_key, room: "HARNESS1",
        host_seat: "seat-a", skin: "questcapades" });
      assert.strictEqual(reg.status, 200, reg.text);
      assert.strictEqual(reg.json.ok, true);
      assert.strictEqual(reg.json.livekit_url, seed.livekit_url);
      assert.strictEqual(reg.json.max_participants, 12);
      assert.ok(!reg.text.includes(seed.tenant_key) &&
        !reg.text.includes(seed.livekit_secret),
        "tenant credentials never echoed");
      const session = { session_id: reg.json.session_id,
        host_secret: reg.json.host_secret };

      const badSession = await voice({ action: "issue",
        session_id: "nope", host_secret: "nope", scope: "whole",
        seats: [{ id: "seat-a" }] });
      assert.strictEqual(badSession.status, 403);
      assert.strictEqual(badSession.json.code, "bad_voice_session");

      const issued = await voice({ action: "issue", ...session,
        scope: "whole", skin: "questcapades", seats: [
          { id: "seat-a", name: "Harness Seat", consent: true },
          { id: "seat-b", name: "Second Seat" }] });
      assert.strictEqual(issued.status, 200, issued.text);
      assert.strictEqual(issued.json.capabilities.length, 2);
      const capA = issued.json.capabilities[0].capability;
      const capB = issued.json.capabilities[1].capability;

      const short = await voice({ action: "join_token",
        capability: "short" });
      assert.strictEqual(short.status, 400);
      const unknownCap = await voice({ action: "join_token",
        capability: "x".repeat(43) });
      assert.strictEqual(unknownCap.status, 403);
      assert.strictEqual(unknownCap.json.code, "bad_capability");

      const join = await voice({ action: "join_token",
        capability: capA });
      assert.strictEqual(join.status, 200, join.text);
      assert.strictEqual(join.json.ok, true);
      assert.strictEqual(join.json.voice_room,
        "capades-HARNESS1-whole");
      assert.strictEqual(join.json.identity, "seat-seat-a");
      assert.ok(join.json.capability_next &&
        join.json.capability_next !== capA, "rotation issued");
      assert.ok(!join.text.includes(seed.livekit_secret));

      const [head, body, sig] = join.json.token.split(".");
      const claims = JSON.parse(
        Buffer.from(body, "base64url").toString());
      assert.strictEqual(claims.iss, "harness-api-key");
      assert.strictEqual(claims.sub, "seat-seat-a");
      assert.strictEqual(claims.name, "Harness Seat");
      assert.deepStrictEqual(claims.video.canPublishSources,
        ["microphone"]);
      assert.strictEqual(claims.video.room,
        "capades-HARNESS1-whole");
      assert.strictEqual(claims.video.canPublishData, false);
      assert.strictEqual(claims.video.canUpdateOwnMetadata, false);
      assert.strictEqual(
        JSON.parse(claims.metadata).consent, true,
        "explicit consent carried into the token");
      const expectSig = crypto.createHmac("sha256",
        seed.livekit_secret).update(`${head}.${body}`)
        .digest("base64url");
      assert.strictEqual(sig, expectSig, "HS256 signature valid");

      const replay = await voice({ action: "join_token",
        capability: capA });
      assert.strictEqual(replay.status, 403);
      assert.strictEqual(replay.json.code, "capability_spent");
      const rotated = await voice({ action: "join_token",
        capability: join.json.capability_next });
      assert.strictEqual(rotated.status, 200, rotated.text);
      assert.strictEqual(rotated.json.identity, "seat-seat-a");

      const joinB = await voice({ action: "join_token",
        capability: capB });
      const claimsB = JSON.parse(Buffer.from(
        joinB.json.token.split(".")[1], "base64url").toString());
      assert.strictEqual(
        JSON.parse(claimsB.metadata).consent, false,
        "consent defaults off without an explicit grant");

      const closed = await voice({ action: "host_close",
        ...session });
      assert.deepStrictEqual(closed.json, { ok: true });
      const afterClose = await voice({ action: "issue", ...session,
        scope: "whole", seats: [{ id: "seat-a" }] });
      assert.strictEqual(afterClose.status, 403,
        "closed host session cannot issue");

      const dbBytes = fs.readFileSync(path.join(
        tree.canonicalDataDir, "voice_lane.db"), "utf8");
      for (const secret of ["Harness Seat", seed.tenant_key,
        seed.livekit_secret, capA, session.host_secret]) {
        assert.ok(!dbBytes.includes(secret),
          `voice_lane.db must not hold plaintext: ${secret}`);
      }
    });

  test("MCP dispatch: tools/list, unknown tool, scope refusal",
    async () => {
      const get = await request(server.base, "/mcp-server/mcp.php");
      assert.strictEqual(get.status, 405);
      assert.match(get.json.error, /POST only/);
      const opt = await request(server.base, "/mcp-server/mcp.php",
        { method: "OPTIONS" });
      assert.strictEqual(opt.status, 204);

      const init = await rpc("initialize",
        { protocolVersion: "2025-06-18" });
      assert.strictEqual(init.status, 200);
      assert.strictEqual(init.json.id, 7);
      assert.strictEqual(init.json.result.protocolVersion,
        "2025-06-18");
      assert.strictEqual(init.json.result.serverInfo.name,
        "capades-widget");
      assert.ok(init.json.result.capabilities.tools);

      const list = await rpc("tools/list", {});
      assert.strictEqual(list.status, 200, list.text);
      const tools = list.json.result.tools;
      assert.ok(Array.isArray(tools) && tools.length >= 42,
        `expected the full tool surface, got ${tools?.length}`);
      const names = tools.map((t) => t.name);
      assert.strictEqual(new Set(names).size, names.length,
        "tool names unique");
      for (const name of ["show_topic", "get_ratings",
        "interaction_write", "bind_room"]) {
        assert.ok(names.includes(name), `tools/list has ${name}`);
      }
      for (const tool of tools) {
        assert.ok(tool.description, `${tool.name} described`);
        assert.strictEqual(tool.inputSchema.type, "object",
          `${tool.name} inputSchema`);
      }
      const etag = list.headers.get("etag");
      assert.ok(etag, "tools/list is ETag-cacheable");
      const revalidated = await rpc("tools/list", {},
        { "if-none-match": etag });
      assert.strictEqual(revalidated.status, 304);
      assert.strictEqual(revalidated.text, "");

      const unknownTool = await rpc("tools/call",
        { name: "nope_tool", arguments: {} });
      assert.strictEqual(unknownTool.status, 200);
      assert.strictEqual(unknownTool.json.result.isError, true);
      assert.match(unknownTool.json.result.content[0].text,
        /unknown tool: nope_tool/);

      const unknownMethod = await rpc("nope/method", {});
      assert.strictEqual(unknownMethod.json.error.code, -32601);
      const notification = await request(server.base, "/mcp-server/mcp.php",
        { json: { jsonrpc: "2.0", method: "nope/method" } });
      assert.strictEqual(notification.status, 202);
      const parseError = await request(server.base, "/mcp-server/mcp.php",
        { json: "{oops" });
      assert.strictEqual(parseError.status, 400);
      assert.strictEqual(parseError.json.error.code, -32700);
      const batch = await request(server.base, "/mcp-server/mcp.php",
        { json: [
          { jsonrpc: "2.0", id: 1, method: "ping" },
          { jsonrpc: "2.0", id: 2, method: "tools/list" }] });
      assert.strictEqual(batch.status, 200);
      assert.strictEqual(batch.json.length, 2);
      assert.deepStrictEqual(batch.json[0].result, {});

      /* Scope refusal: anonymous and bad-bearer callers get the
         401 insufficient_scope challenge, for EVERY listed tool —
         the tools/list <-> tool_scope invariant, executed. A
         listed tool missing its scope entry would run instead. */
      for (const headers of [undefined,
        { authorization: "Bearer not-a-real-token" }]) {
        const refused = await rpc("tools/call",
          { name: "get_ratings", arguments: {} }, headers);
        assert.strictEqual(refused.status, 401);
        assert.strictEqual(refused.json.result.isError, true);
        assert.match(
          refused.headers.get("www-authenticate") || "",
          /insufficient_scope/);
        assert.match(JSON.stringify(
          refused.json.result._meta), /insufficient_scope/);
      }
      for (const name of names) {
        const refused = await rpc("tools/call",
          { name, arguments: {} });
        assert.strictEqual(refused.status, 401,
          `${name} must refuse anonymous callers`);
        assert.strictEqual(refused.json.result.isError, true,
          name);
      }
    });

  test("no PHP fatals reached the server log", () => {
    assert.ok(!/Fatal error|Parse error/.test(server.log()),
      server.log());
  });
}
