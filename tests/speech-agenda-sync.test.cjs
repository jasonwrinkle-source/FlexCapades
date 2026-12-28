"use strict";
/* Jason, 2026-12-21 live 1731: speak_to_room heard in room but
   invisible in facilitator text chat; agenda still 0
   facilitator-side (room X97W2J) after refresh/bind. */
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const { roomSource, mcpLibSource, mcpEndpointSource } = require("./helpers/family-source.cjs");
const lib = mcpLibSource();
const mcp = mcpEndpointSource();
const room = roomSource();

// Spoken lines ride speech_sync, not just counts.
assert.match(lib, /'recent_spoken' => \$recent/);
assert.match(lib, /\$recent = array_slice\(\$recent, -10\)/);
assert.match(mcp, /Sage spoke to room \(seq /);
assert.match(mcp, /\$speechText \. \$commentText/);

// Stale client seq + different config applies (refresh reuse);
// identical config still dedupes.
assert.match(lib, /A stale seq carrying a DIFFERENT config/);
assert.match(lib, /\$clientSeq = \$storedSeq \+ 1;/);
assert.match(lib, /'deduped' => true,\s*\n\s*'config_client_seq' => \$storedSeq/);

// Client: seq persisted/restored/adopted; agenda sig marked
// only after forward lands; restore forces one re-forward.
assert.match(room, /configClientSeq: m\.configClientSeq \|\| 0/);
assert.match(room, /configClientSeq: rec\.configClientSeq \|\| 0/);
assert.match(room, /res\.config_client_seq > \(m\.configClientSeq \|\| 0\)/);
assert.match(room, /return forwardConfigToMcp\(\)\.then\(function \(res\) \{\s*\n\s*if \(res && !res\.error\) \{\s*\n\s*m\.agendaSig = sig;/);
assert.match(room, /agendaSig: null,[\s\S]{0,160}configClientSeq:/);
console.log("speech-agenda-sync ok");
// Steward assignment expiry: dead row must not report updated.
const { voiceTokenSource } = require("./helpers/family-source.cjs");
const vt = voiceTokenSource();
assert.match(vt, /status IN \(\\'pending\\', \\'claimed\\'\)\s*\n\s*AND expires_at > :now/);
assert.match(vt, /THEN MAX\(expires_at, MIN\(:exp, :now \+ 900\)\)/);
assert.match(room, /restoreVoiceHost\(s\);/);
assert.match(room, /ui\._voiceRelayAt/);
console.log("steward-assignment-keepalive ok");
