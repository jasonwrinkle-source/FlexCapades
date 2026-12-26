"use strict";
/* Items 25-27 (Jason, 2026-12-25):
   25 facilitator sees a host map/skin switch (room_status
      skin_switch + prompt), explicit new-room signal — the room
      does not migrate maps.
   26 Start room is a toggle in Stager: tap to leave, tap again
      to start new, Join a different room — no reload.
   27 fresh maps ship baked annealed defaults (defaultLayout with
      branch overrides + positions) so they open annealed. */
const assert = require("node:assert");
const fs = require("node:fs");
const read = p => fs.readFileSync(p, "utf8");

// ---- 25 server surface ----
const sync = read("site-tree/public_html/mcp-server/lib-rooms-sync.php");
assert.match(sync, /function cap_skin_switch_state/);
assert.match(sync, /'skin_switch' => cap_skin_switch_state\(\$room\)/);
assert.match(sync, /'action' => \$switched \? 'new_room_required' : 'none'/);
assert.match(sync, /cap_wandering_allowed\(\$room, \$hostSkin\)/,
  "wandering allowance respects vanilla law");

const host = read("site-tree/public_html/mcp-server/lib-rooms-host.php");
assert.match(host, /'host_skin' => \$skin, 'host_skin_reported_at'/,
  "room creation initializes host_skin to the room map");
assert.match(host, /function cap_host_skin_switch/);
assert.match(host, /host_skin_switch.*cap_host_skin_switch|cap_host_skin_switch\(\$store, \$room, \$roomId, \$body\)/);
assert.match(host, /cap_valid_skin_id\(\$body\['host_skin'\] \?\? null\)/,
  "poll records a validated host_skin report");

const tools = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
assert.match(tools, /MAP SWITCH: the host phone now shows/);
assert.match(tools, /skin_switch\.action=/);
assert.match(tools, /start a new room on/);
assert.match(tools, /\$hostSkinNow !== \$hostSkinSeen/,
  "room_wait wakes on a host map switch");

const schema = read("site-tree/public_html/mcp-server/tool-schema.php");
assert.match(schema, /skin_switch \(room map vs the map the host phone currently shows/);

// ---- 25 client report + prompt ----
const binding = read("app/js/modules/10h43-sentinel-mcp-binding.js");
assert.match(binding, /host_skin: \(window\.SX && window\.SX\.SX_ACTIVE_SKIN\) \|\| null/,
  "host poll carries the current map");
assert.match(binding, /function reportHostSkinSwitch/);
assert.match(binding, /action: "host_skin_switch"/);
assert.match(binding, /SX_REPORT_HOST_SKIN_SWITCH = reportHostSkinSwitch/);

const menu = read("app/js/view-nav/03-skin-menu.js");
assert.match(menu, /SX_REPORT_HOST_SKIN_SWITCH/,
  "skin menu reports the switch before navigating away");

const protocol = read("app/js/modules/10h2e-sentinel-agenda-protocol-config.js");
assert.match(protocol, /MAP SWITCH/);
assert.match(protocol, /room_status\.skin_switch/);
assert.match(protocol, /new_room_required/);
assert.match(protocol, /Never claim the room followed the switch/);

// ---- 26 Stager toggle ----
const stager = read("app/js/modules/10g0-cast-builder-group-builder.js");
assert.match(stager, /data-group-create-room aria-pressed="false"[^>]*>Start room</);
assert.match(stager, /tap to leave/,
  "in a room, Start room toggles to leave");
assert.doesNotMatch(stager, /startBtn\.disabled = !!\(shell \|\| sessState\)/,
  "Start room is no longer disabled while a room is open");
assert.match(stager, /Join a different room/);
assert.match(stager, /Toggle off \(item 26\)/);
assert.match(stager, /Tap Start room for a new room, or Join a room/);

// ---- 27 baked annealed defaults on the fresh maps ----
const fresh = ["chronocapades", "kincapades", "laborcapades",
  "ludocapades", "nomocapades", "oikoscapades", "philiacapades",
  "responsacapades", "somacapades", "teleocapades", "topocapades",
  "tripcapades"];
for (const skin of fresh) {
  const data = JSON.parse(read(`app/data/skins/${skin}.json`));
  const dl = data.defaultLayout;
  assert.ok(dl && dl.settings && dl.positions,
    skin + " ships a baked defaultLayout");
  assert.strictEqual(dl.positions.skin, skin,
    skin + " baked positions name their own map");
  const cats = (data.categories || []).map(c => c.name);
  const bo = dl.settings.branchOverrides || {};
  for (const name of cats) {
    assert.ok(bo[name] && typeof bo[name].length === "number" &&
      bo[name].length > 0 && bo[name].length < 2,
      skin + " branch annealed: " + name);
  }
  assert.strictEqual((dl.positions.branches || []).length, cats.length,
    skin + " baked positions cover every branch");
  assert.ok(typeof dl.hash === "string" && dl.hash.startsWith("#layout-"),
    skin + " layout hash present");
}
console.log("items25-27-skin-switch-toggle-anneal: ok");
