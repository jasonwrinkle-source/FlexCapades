"use strict";
/* Former mock entry point, now the real session core (session.js)
   with real adapters (livekit-adapter.js, providers.js, mcp-client.js)
   wired by worker.js. Kept so existing imports keep working. */
module.exports = require("./session");
