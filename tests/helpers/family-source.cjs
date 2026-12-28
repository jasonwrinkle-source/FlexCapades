/* Family source for source-text pins (refactor lane C, 2026-12-22).
   The Dec 22 carves split monoliths (10h-sentinel-room.js is now a
   163-line shell; the code lives in the 10h* seam modules) into
   numbered family modules. Pins that read only the old monolith
   file went stale en masse and hid real regressions behind noise.

   familySource(dir, pattern) concatenates every matching module in
   shipped load order (first occurrence in app/data/build-bundle.py,
   which is the bundle manifest; unlisted files last, alphabetical),
   each preceded by a marker comment naming its file. A pin against
   the family therefore still proves the string/regex/order exists
   in the shipped code of that family -- same coverage, current
   address -- and survives the next verbatim carve without another
   repoint batch. It deliberately reads the module sources, never a
   generated bundle, so a stale bundle cannot make pins pass.

   Prefer behavior assertions where a harness exists; this helper is
   for pins whose subject is genuinely source shape (copy, wiring
   order, absence of a removed control). */
"use strict";
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");

let manifestOrder = null;
function loadManifestOrder() {
  if (manifestOrder) return manifestOrder;
  manifestOrder = new Map();
  try {
    const build = fs.readFileSync(
      path.join(ROOT, "app/data/build-bundle.py"), "utf8");
    for (const m of build.matchAll(/"([^"/]+\.(?:js|css|html))"/g)) {
      if (!manifestOrder.has(m[1]))
        manifestOrder.set(m[1], manifestOrder.size);
    }
  } catch (e) { /* alphabetical fallback below */ }
  return manifestOrder;
}

function familyFiles(relDir, pattern) {
  const order = loadManifestOrder();
  return fs.readdirSync(path.join(ROOT, relDir))
    .filter((f) => pattern.test(f))
    .sort((a, b) => {
      const oa = order.has(a) ? order.get(a) : Number.MAX_SAFE_INTEGER;
      const ob = order.has(b) ? order.get(b) : Number.MAX_SAFE_INTEGER;
      return oa - ob || a.localeCompare(b, undefined, { numeric: true });
    });
}

function familySource(relDir, pattern) {
  return familyFiles(relDir, pattern).map((f) =>
    `\n/* ==== ${relDir}/${f} ==== */\n` +
    fs.readFileSync(path.join(ROOT, relDir, f), "utf8")).join("\n");
}

/* The whole session-room family: shell + every 10h* seam module. */
function roomSource() {
  return familySource("app/js/modules", /^10h.*\.js$/);
}

/* The whole MCP server lib family: lib.php + lib-*.php seam modules. */
function mcpLibSource() {
  return familySource("site-tree/public_html/mcp-server", /^lib(?:-[a-z0-9-]+)?\.php$/);
}

/* The whole MCP endpoint family: mcp.php + mcp-*-lib.php + tool-schema + tool-registry. */
function mcpEndpointSource() {
  return familySource(
    "site-tree/public_html/mcp-server",
    /^(?:mcp(?:-[a-z0-9-]+)?|tool-schema|tool-registry)\.php$/
  );
}

/* The whole voice-token family: front controller + core/typed/store/action libs. */
function voiceTokenSource() {
  return familySource(
    "site-tree/public_html/hosted/api",
    /^voice-(?:token|typed-asks)(?:-[a-z0-9-]+)?\.php$/
  );
}

/* The whole Discord bot composition family: bot.js + bot-*.js runtimes. */
function discordBotSource() {
  return familySource(
    "discord-bot/src",
    /^bot(?:-[a-z0-9-]+)?\.js$/
  );
}

module.exports = { ROOT, familyFiles, familySource, roomSource, mcpLibSource, mcpEndpointSource, voiceTokenSource, discordBotSource };
