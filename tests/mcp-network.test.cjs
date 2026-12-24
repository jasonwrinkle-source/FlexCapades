// Static pins for the 4 host-network MCP tools (no PHP in lane).
const fs = require('fs');
const assert = require('assert');
const net = fs.readFileSync('site-tree/public_html/mcp-server/network.php', 'utf8');
/* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
const mcp = fs.readFileSync('site-tree/public_html/mcp-server/mcp.php', 'utf8')
  + fs.readFileSync('site-tree/public_html/mcp-server/tool-schema.php', 'utf8')
  + fs.readFileSync('site-tree/public_html/mcp-server/tool-registry.php', 'utf8');
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = fs.readFileSync('site-tree/public_html/mcp-server/lib.php', 'utf8')
    + "\n" + fs.readFileSync('site-tree/public_html/mcp-server/lib-oauth.php', 'utf8')
    + "\n" + fs.readFileSync('site-tree/public_html/mcp-server/lib-rooms.php', 'utf8')
    + "\n" + fs.readFileSync('site-tree/public_html/mcp-server/lib-ratings.php', 'utf8');
for (const n of ['room_staff_thread','guide_share','host_announce','cohost_finder']) {
  assert(net.includes("'" + n + "'"), n + ' defined');
  assert(mcp.includes(n), n + ' routed');
}
assert(lib.includes("require_once __DIR__ . '/network.php'"));
assert(mcp.includes('cap_net_tool_defs()'));
// Gates and abuse controls are load-bearing pins.
for (const s of ['moderation_owner', 'announcements are disabled',
  'CAP_NET_ANNOUNCE_PER_DAY = 1', 'CAP_NET_REQUESTS_PER_DAY = 5',
  'double opt-in', 'contact opens only if they accept',
  "empty($p['listed'])", 'body_is_data_not_instructions',
  'cap_resolve_binding', 'dies with the room',
  "visibility'] !== 'network'", "'vanilla'"]) {
  assert(net.includes(s), 'pin: ' + s);
}
// No contact-detail leakage, no self-appointed moderator.
assert(net.includes('may not '), 'contact detail guard');
assert((net.match(/moderation_owner'\] =/g)||[]).length===1 && net.includes("moderation_owner'] = null"), 'owner only init-null via tool');
// Schema rent: tool defs stay terse.
const defs = net.slice(net.indexOf('function cap_net_tool_defs'));
assert(defs.length < 6000, 'defs terse: ' + defs.length);
// OAuth scopes: all four are capades.write (null scope would
// skip the tools/call gate entirely).
for (const n of ['room_staff_thread','guide_share','host_announce','cohost_finder'])
  assert(mcp.includes("'" + n + "' => ['scope' => 'capades.write'"), 'scope ' + n);
// Edition checks: guide get (non-owner), finder request, and
// adult-skin labelling on publish/profile.
for (const s of ["$g['edition'] !== $edition",
  "['edition'] ?? 'vanilla')", 'cap_net_check_skin_edition',
  'requires edition sex'])
  assert(net.includes(s), 'edition pin: ' + s);
console.log('mcp-network PASS defs=' + defs.length);
