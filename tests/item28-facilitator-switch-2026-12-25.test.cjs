"use strict";
/* Item 28 (Jason, 2026-12-25 19:54 CST): host copies the
   facilitator prompt to >1 LLM to switch. One facilitator binding
   per room; newest bind replaces the old with a visible host
   notice (host sees who bound) and an explicit disconnected
   status for the old facilitator. Disconnect AI in Stager revokes
   the facilitator without closing the room; the room code
   advances only on Leave room / Start a new room.
   Behavioral proof: PHP double-bind simulation against the real
   server code + headless viewport (FetLife count/link on Sex,
   Carry click) run by the builder; this suite pins the contracts. */
const assert = require("node:assert");
const fs = require("node:fs");
const read = p => fs.readFileSync(p, "utf8");

// ---- server: one binding, replace, tombstone, disconnect ----
const host = read("site-tree/public_html/mcp-server/lib-rooms-host.php");
assert.match(host, /function cap_revoke_room_bindings/);
assert.match(host, /\['revoked_reason'\] = \$reason/);
assert.match(host, /cap_revoke_room_bindings\(\$store, \$roomId,\s*'replaced', \$name\)/,
  "new bind revokes older bindings (second wins)");
assert.match(host, /'facilitator' => cap_facilitator_public\(\$facilitator\)/,
  "bind records who bound for the host");
assert.match(host, /function cap_host_disconnect_facilitator/);
assert.match(host, /'host_disconnect',\s*null\)/,
  "Disconnect AI revokes with host_disconnect reason");
assert.match(host, /bind_secret_hash.*cap_hash\(\$newSecret\)/,
  "disconnect rotates bind secret so the old prompt dies");
assert.match(host, /'room_code_unchanged' => true/);
assert.match(host, /function cap_binding_disconnected_message/);
assert.match(host, /DISCONNECTED: you were replaced as facilitator/);
assert.match(host, /DISCONNECTED: the host pressed Disconnect AI/);
assert.match(host, /Do not rebind unless the host copies you a fresh/);
assert.match(host, /\(\$binding\['status'\] \?\? 'active'\) !== 'active'\) return null/,
  "revoked binding never resolves");
assert.match(host, /'host_disconnect_facilitator'/,
  "host action routed");
assert.doesNotMatch(host, /cap_host_disconnect_facilitator[\s\S]{0,900}room_code'\] =/,
  "disconnect never rewrites the room code");

const sync = read("site-tree/public_html/mcp-server/lib-rooms-sync.php");
assert.match(sync, /'facilitator' => cap_facilitator_public\(\$room\['facilitator'\] \?\? null\)/,
  "host poll / room_status names the bound facilitator");

const registry = read("site-tree/public_html/mcp-server/tool-registry.php");
assert.match(registry, /cap_binding_disconnected_message\(\$args\['room_binding'\]\)/,
  "any room tool returns the disconnected status to the old facilitator");

const tools = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
assert.match(tools, /\$args\['facilitator_name'\] \?\? null/);
assert.match(tools, /ONE facilitator/);
assert.match(tools, /you replaced/);

const schema = read("site-tree/public_html/mcp-server/tool-schema.php");
assert.match(schema, /'facilitator_name' => \['type' => 'string'/);
assert.match(schema, /ONE facilitator binds a room at a time/);

const oauth = read("site-tree/public_html/mcp-server/lib-oauth.php");
assert.match(oauth, /'client_name' => is_array\(\$clientRow\)/,
  "auth carries the MCP client name as facilitator fallback");

// ---- client: who bound, switch notice, Disconnect AI ----
const binding = read("app/js/modules/10h43-sentinel-mcp-binding.js");
assert.match(binding, /facilitator_name=/,
  "copied prompt asks the AI to name itself at bind");
assert.match(binding, /ONE facilitator binds this room at a time/);
assert.match(binding, /"Facilitator: " \+ fac\.name \+ " connected/,
  "host status line shows who is bound");
assert.match(binding, /Facilitator switched: /,
  "visible switch notice on generation change");
assert.match(binding, /is disconnected\. Room code /);
assert.match(binding, /function disconnectFacilitator/);
assert.match(binding, /action: "host_disconnect_facilitator"/);
assert.match(binding, /SX_DISCONNECT_FACILITATOR = disconnectFacilitator/);
assert.match(binding, /m\.bindingCode = res\.bind_secret/,
  "fresh secret adopted; next copy reuses the same room/code");
assert.doesNotMatch(binding, /disconnectFacilitator[\s\S]{0,1600}action: "close"/,
  "Disconnect AI never closes the room");

const wire = read("app/js/modules/10h41-sentinel-wire.js");
assert.match(wire, /SX_DISCONNECT_FACILITATOR\(\)/);
assert.doesNotMatch(wire, /data-room-mcp-stop[\s\S]{0,300}closeMcpBindingServer\(\)/,
  "Stager Disconnect AI no longer closes the server room");

const stager = read("app/js/modules/10g0-cast-builder-group-builder.js");
assert.match(stager, /data-room-mcp-stop[^>]*>Disconnect AI<\/button>/,
  "Disconnect AI button in Stager");

const persist = read("app/js/modules/10h46a-sentinel-own-profile.js");
assert.match(persist, /facilitator: m\.facilitator \|\| null/);
assert.match(persist, /aiDisconnected: !!rec\.aiDisconnected/);

// ---- FetLife (Sex-only) + Carry contracts ----
const placard = read("app/js/modules/03e1a-placard-sync.js");
assert.match(placard, /function sxFetlifeAllowed\(\) \{\s*return "sexcapades" ===/,
  "FetLife kinkster counts are Sex-only");
assert.match(placard, /kinksters list this interest|kinksters`/,
  "FetLife count rendered on the placard");
const mark = read("app/js/modules/03e1-mark-dialog.js");
assert.match(mark, /Discuss on FetLife|Discuss on " \+ \("fetlife" === n\.key \? "FetLife"/,
  "Discuss on FetLife trigger exists on Sex");
assert.match(mark, /gatedOrder = isVanilla \? order\.filter\(k => "fetlife" !== k\)/,
  "vanilla law: no FetLife link off the Sex skin");

const carry = read("app/js/modules/10h2e-sentinel-agenda-protocol-config.js");
assert.match(carry, /Carry into prompt/);
assert.match(carry, /function setCarry\(carry\)/);
assert.match(carry, /__sxCarryChoice = carry/,
  "Carry click records the choice that rides the prompt");

// ---- simulated host: poll sees switch, Disconnect AI keeps room ----
(async () => {
  global.window = { SX: { SX_ACTIVE_SKIN: "flexcapades" } };
  const bindingModule = require("../app/js/modules/10h43-sentinel-mcp-binding.js");
  const statuses = [];
  const posts = [];
  let pollFacilitator = { name: "ChatGPT", generation: 1, replaced_name: null };
  const ui = {
    session: { role: "host", code: "ROOM28", members: {}, focus: null,
      agenda: { topicIds: [] } },
    mcp: { bindingId: "room28", hostSecret: "hs", bindingCode: "old-secret",
      mcpRoomCode: "ROOM28", serverContract: true, afterSeq: 0,
      bound: false, stopped: false, facilitator: null, aiDisconnected: false },
    mcpTransport: (body) => {
      posts.push(body.action);
      if (body.action === "poll") return Promise.resolve({
        ok: true, room_id: "room28", room_code: "ROOM28", events: [],
        bound_clients: pollFacilitator ? 1 : 0, facilitator: pollFacilitator });
      if (body.action === "host_disconnect_facilitator") return Promise.resolve({
        ok: true, room_code: "ROOM28", room_code_unchanged: true,
        facilitator: null, disconnected_facilitator: "Grok",
        bind_secret: "fresh-secret" });
      return Promise.resolve({ ok: true });
    },
  };
  const noop = () => {};
  const deps = new Proxy({
    ui, status: (m) => statuses.push(m),
    isBreakoutFacilitator: () => false, breakoutActive: () => false,
    topicLabel: (id) => id, fmtClock: () => "0:00",
    sxTimers: () => ({ setTimeout, clearTimeout }),
  }, { get: (t, k) => (k in t ? t[k] : noop) });
  const api = bindingModule.create(deps);

  await api.pollMcpOnce();
  assert.strictEqual(ui.mcp.facilitator.name, "ChatGPT",
    "host sees who bound (ChatGPT)");
  assert.match(api.mcpStatusText(), /Facilitator: ChatGPT connected/);
  assert.ok(statuses.some(m => /Facilitator connected: ChatGPT/.test(m)),
    "visible connect notice");

  // Second LLM binds: generation advances, host sees the switch.
  pollFacilitator = { name: "Grok", generation: 2, replaced_name: "ChatGPT" };
  await api.pollMcpOnce();
  assert.strictEqual(ui.mcp.facilitator.name, "Grok", "second wins on host");
  assert.ok(statuses.some(m =>
    /Facilitator switched: Grok is now bound and ChatGPT is disconnected\. Room code ROOM28 unchanged/.test(m)),
    "visible switch notice naming winner, loser, unchanged code");
  assert.match(api.mcpStatusText(), /Facilitator: Grok connected/);

  // Disconnect AI: same room/code, fresh secret, no close action.
  await api.disconnectFacilitator();
  assert.ok(posts.includes("host_disconnect_facilitator"));
  assert.ok(!posts.includes("close"), "Disconnect AI never closes the room");
  assert.strictEqual(ui.mcp.mcpRoomCode, "ROOM28", "room code unchanged");
  assert.strictEqual(ui.mcp.bindingCode, "fresh-secret",
    "next copy carries the rotated secret under the same code");
  assert.strictEqual(ui.mcp.facilitator, null);
  assert.strictEqual(ui.mcp.aiDisconnected, true);
  assert.match(api.mcpStatusText(), /AI disconnected\. The room stays open under the same room code/);
  assert.ok(statuses.some(m => /Grok disconnected\. Room code ROOM28 unchanged/.test(m)));

  console.log("item28-facilitator-switch: ok");
})().catch((e) => { console.error(e); process.exit(1); });
