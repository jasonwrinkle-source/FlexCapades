// MCP OAuth + room-binding contract (2026-12-16, Builder B).
// No PHP binary on this VM, so this suite is: (1) protocol fixtures
// for the discovery/tool/security/room contract, (2) static checks
// that the PHP in the canonical site tree implements each fixture
// field, and (3) small executable simulations of the pure logic
// (PKCE S256, refresh rotation/reuse, rating partitions) mirroring
// lib.php. Run `php -l` on the server/CI where PHP exists.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { createHash } = require("node:crypto");

const MCP_DIR = "site-tree/public_html/mcp-server";
/* Refactor Phase 2 slice A: endpoint source spans mcp.php plus
   tool-schema.php (inline definitions) and tool-registry.php
   (scope+handler table); pins below read the three as one. */
const mcp = readFileSync(`${MCP_DIR}/mcp.php`, "utf8")
  + "\n" + readFileSync(`${MCP_DIR}/mcp-helpers-lib.php`, "utf8")
  + "\n" + readFileSync(`${MCP_DIR}/mcp-room-tools-lib.php`, "utf8")
  + "\n" + readFileSync(`${MCP_DIR}/mcp-record-tools-lib.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/tool-schema.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/tool-registry.php`, "utf8");
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib = readFileSync(`${MCP_DIR}/lib.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/lib-oauth.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/lib-rooms.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/lib-rooms-setup.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/lib-rooms-sync.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/lib-rooms-host.php`, "utf8")
    + "\n" + readFileSync(`${MCP_DIR}/lib-ratings.php`, "utf8");
const room = readFileSync(`${MCP_DIR}/room.php`, "utf8");
const mcpHt = readFileSync(`${MCP_DIR}/.htaccess`, "utf8");
const rootHt = readFileSync("site-tree/public_html/.htaccess", "utf8");
const packager = readFileSync("packaging-scripts/package-deploy.py", "utf8");
const index = readFileSync(`${MCP_DIR}/index.html`, "utf8");

const ISSUER = "https://capades.io/mcp";
const PROTECTED_RESOURCE_FIXTURE = {
    resource: ISSUER,
    authorization_servers: [ISSUER],
    scopes_supported: ["capades.read", "capades.write"],
    bearer_methods_supported: ["header"],
};
const AUTH_SERVER_FIXTURE = {
    issuer: ISSUER,
    authorization_endpoint: `${ISSUER}/authorize`,
    token_endpoint: `${ISSUER}/token`,
    registration_endpoint: `${ISSUER}/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: ["capades.read", "capades.write"],
    client_id_metadata_document_supported: true,
    authorization_response_iss_parameter_supported: true,
};
const TOOL_SCOPES = {
    show_topic: "capades.read", list_topics: "capades.read",
    room_status: "capades.read", get_ratings: "capades.read",
    export_receipt: "capades.read",
    record_rating: "capades.write", bind_room: "capades.write",
    highlight_reasons: "capades.write",
};
const TOOL_ANNOTATIONS = {
    show_topic: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    record_rating: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    list_topics: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    bind_room: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    room_status: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
    get_ratings: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    export_receipt: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    highlight_reasons: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
};

test("discovery fixtures: protected-resource + authorization-server metadata", () => {
    for (const [k, v] of Object.entries(PROTECTED_RESOURCE_FIXTURE)) {
        assert.ok(lib.includes(`'${k}'`), `lib.php protected-resource field ${k}`);
        for (const s of [].concat(v)) assert.ok(lib.includes(s), `value ${s}`);
    }
    for (const k of Object.keys(AUTH_SERVER_FIXTURE)) {
        assert.ok(lib.includes(`'${k}'`), `lib.php auth-server field ${k}`);
    }
    assert.ok(lib.includes("cap_request_issuer() . '/authorize'"));
    assert.ok(lib.includes("cap_request_issuer() . '/token'"));
    assert.ok(lib.includes("cap_request_issuer() . '/register'"));
    // Well-known routes under /mcp/.well-known/... and at docroot.
    for (const doc of ["oauth-protected-resource", "oauth-authorization-server", "openid-configuration"]) {
        assert.ok(mcp.includes(`.well-known/${doc}`), `mcp.php route ${doc}`);
        assert.ok(rootHt.includes(doc), `root .htaccess ${doc}`);
        assert.ok(rootHt.includes(doc), `root .htaccess ${doc}`);
    }
    assert.ok(rootHt.includes("^mcp$"), "root .htaccess canonical /mcp");
    assert.ok(rootHt.includes("/mcp-server/mcp.php"), "root rewrites into mcp-server/ (round 3 rename)");
    assert.ok(mcpHt.includes("THE_REQUEST"), "mcp-server direct-access guard");
    assert.ok(mcpHt.includes("HTTP_AUTHORIZATION"), "Authorization passthrough");
});

test("OAuth: DCR + CIMD public clients, code+PKCE S256, iss, resource/audience", () => {
    assert.ok(lib.includes("function cap_register_client"), "DCR");
    assert.ok(lib.includes("token_endpoint_auth_method"), "public client only");
    assert.ok(lib.includes("function cap_fetch_cimd"), "CIMD");
    assert.ok(lib.includes("client_id_metadata_document_supported"));
    assert.ok(lib.includes("FILTER_FLAG_NO_PRIV_RANGE"), "CIMD SSRF guard");
    assert.ok(lib.includes("'S256'"), "PKCE S256 only");
    assert.ok(lib.includes("code_challenge"), "PKCE challenge stored");
    assert.ok(lib.includes("hash('sha256', $verifier, true)"), "PKCE verify");
    assert.ok(lib.includes("$params['iss'] = $issuer ?? cap_request_issuer()"), "RFC 9207 iss");
    assert.ok(lib.includes("cap_valid_resource"), "resource parameter checked");
    assert.ok(lib.includes("'aud' => $resource"), "audience bound to resource");
    assert.ok(lib.includes("unset($store['codes']"), "codes single-use");
    assert.ok(lib.includes("cap_anon_cookie_subject"), "anonymous subject reuse");
    assert.ok(lib.includes("cap_uuid()"), "opaque anonymous profile UUID minted");
    assert.ok(lib.includes("no account"), "consent page says no account");
    assert.ok(lib.includes("refresh token reuse detected"), "rotation reuse revokes family");
    assert.ok(lib.includes("revoked_at"), "refresh rotation marks old token");
    // PKCE S256 executable fixture (RFC 7636 appendix B vector).
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    assert.equal(challenge, "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
});

test("refresh rotation simulation: rotate once, reuse revokes family", () => {
    const store = { refresh: { a: { family: "f", revoked: false } } };
    const rotate = (key) => {
        const row = store.refresh[key];
        if (!row) return "invalid_grant";
        if (row.revoked) {
            for (const r of Object.values(store.refresh))
                if (r.family === row.family) r.revoked = true;
            return "reuse";
        }
        row.revoked = true;
        const next = key + "'";
        store.refresh[next] = { family: row.family, revoked: false };
        return next;
    };
    assert.equal(rotate("a"), "a'");
    assert.equal(rotate("a"), "reuse");
    assert.equal(store.refresh["a'"].revoked, true, "family revoked on reuse");
});

test("tools: securitySchemes oauth2 + annotations per fixture", () => {
    for (const [tool, scope] of Object.entries(TOOL_SCOPES)) {
        assert.ok(mcp.includes(`'name' => '${tool}'`), `tool ${tool} listed`);
        assert.ok(mcp.includes(`'${tool}' => ['scope' => '${scope}'`), `registry scope ${tool}`);
        assert.ok(mcp.includes(`tool_security('${scope}')`), `securitySchemes ${scope}`);
    }
    assert.ok(mcp.includes("'type' => 'oauth2'"), "oauth2 scheme type");
    assert.ok(mcp.includes("'securitySchemes' => tool_security"), "top-level + _meta mirror");
    for (const [tool, ann] of Object.entries(TOOL_ANNOTATIONS)) {
        const at = mcp.indexOf(`'name' => '${tool}'`);
        const slice = mcp.slice(at, at + 9000); // window covers long tool descriptions
        for (const [k, v] of Object.entries(ann)) {
            assert.ok(slice.includes(`'${k}' => ${v}`), `${tool} annotation ${k}=${v}`);
        }
    }
    // Unauthenticated tool error carries the OAuth challenge.
    assert.ok(mcp.includes("'mcp/www_authenticate'"), "www_authenticate _meta");
    assert.ok(lib.includes("resource_metadata="), "challenge points at discovery");
    assert.ok(mcp.includes("insufficient_scope"), "challenge error");
    assert.ok(mcp.includes("auth_tool_error"), "unauth tool error path");
});

test("legacy bearer still works; no token/config in the tree", () => {
    assert.ok(lib.includes("mcp-private/config.php") || lib.includes("'/config.php'"));
    assert.ok(lib.includes("hash_equals((string)$cfg['token'], $token)"), "legacy bearer compare");
    assert.ok(lib.includes("'kind' => 'legacy'"), "legacy auth kind");
    assert.ok(!existsSync(`${MCP_DIR}/config.php`), "no config.php in tree");
    for (const [name, text] of [["mcp.php", mcp], ["lib.php", lib], ["room.php", room], ["index.html", index]]) {
        assert.ok(!/Bearer (?![a-z_]+=)[A-Za-z0-9_\-]{24,}/.test(text), `${name} embeds no bearer token`);
    }
    assert.ok(mcpHt.includes("lib|config"), "lib/config denied over web");
});

test("room contract: create/poll/ack/close, hashed secrets, expiry, agenda", () => {
    for (const action of ["create", "poll", "ack", "host_focus", "close"]) {
        assert.ok(lib.includes(`'${action}'`), `room action ${action}`);
    }
    assert.ok(room.includes("cap_handle_room"), "room.php delegates");
    assert.ok(lib.includes("host_secret_hash") && lib.includes("bind_secret_hash"),
        "secrets hashed at rest");
    assert.ok(lib.includes("cap_hash($hostSecret)") && lib.includes("cap_hash($bindSecret)"));
    assert.ok(lib.includes("CAP_ROOM_TTL_MAX"), "room expiry capped");
    assert.ok(lib.includes("host_profile_uuid"), "host profile UUID carried");
    assert.ok(lib.includes("host_profile_uuid must be a UUID or null for a console-only host"),
      "console-only host may connect facilitator with no profile");
    assert.ok(mcp.includes("console-only host room has no rating profile"),
      "profile tools fail closed for console-only binding");
    assert.ok(lib.includes("cap_normalize_agenda"), "agenda normalized");
    assert.ok(lib.includes("since_seq"), "poll cursor");
    assert.ok(lib.includes("'decision'"), "ack approve/reject");
    assert.ok(lib.includes("Access-Control-Allow-Origin"), "CORS for host phone");
    assert.ok(mcp.includes("'name' => 'bind_room'") && mcp.includes("'name' => 'room_status'"));
    assert.ok(lib.includes("function cap_bind_room"), "bind_room logic");
    assert.ok(lib.includes("function cap_record_focus_event"), "focus events");
    assert.ok(lib.includes("'in_agenda'"), "outside-agenda flagged, still an event");
    assert.ok(lib.includes("'host_approval' => 'not_required'"),
        "facilitator advance needs no host approval (Jason 2026-12-25)");
    assert.ok(!lib.includes("'pending_host_authorization'"),
        "no pending_host_authorization topic state");
    assert.ok(mcp.includes("facilitator_controls_agenda"),
        "show_topic names facilitator agenda control");
    assert.ok(mcp.includes("cap_record_focus_event((string)$args['room_binding']"),
        "show_topic records focus event when bound");
});

test("widget _meta carries binding/profile; record_rating verifies partition", () => {
    assert.ok(mcp.includes("'room_binding' => $args['room_binding'] ?? null"), "show_topic _meta binding");
    assert.ok(mcp.includes("'profile_uuid' => $partition['profile_uuid']"), "show_topic _meta profile");
    assert.ok(mcp.includes("payload.room_binding=mounted.roomBinding"), "widget save carries binding");
    assert.ok(mcp.includes("payload.profile_uuid=mounted.profileUuid"), "widget save carries profile");
    assert.ok(mcp.includes("profile_uuid does not match"), "server verifies, never trusts");
    assert.ok(lib.includes("function cap_partition_for"), "partition resolver");
    assert.ok(lib.includes("$resolved['room']['host_profile_uuid']"), "bound -> host partition");
});

test("ratings partitioned by profile_uuid; get/export only own; legacy only legacy rows", () => {
    assert.ok(lib.includes("'profile_uuid' => $profileUuid"), "rows stamped with partition");
    assert.ok(lib.includes("if ($rowProfile !== $profileUuid) continue"),
        "reads filter to own partition (null = legacy rows only)");
    assert.ok(mcp.includes("cap_read_ratings($partition['profile_uuid'])"), "get_ratings own partition");
    assert.ok(mcp.includes("export_block($partition['profile_uuid']"), "export own partition");
    // Executable partition fixture.
    const rows = [
        { profile_uuid: "alice", topic_id: "a" },
        { profile_uuid: "bob", topic_id: "b" },
        { profile_uuid: null, topic_id: "legacy" },
        { topic_id: "pre-partition" },
    ];
    const read = (p) => rows.filter((r) => (r.profile_uuid ?? null) === p).map((r) => r.topic_id);
    assert.deepEqual(read("alice"), ["a"]);
    assert.deepEqual(read(null), ["legacy", "pre-partition"]);
});

test("no ratings to the LLM except own get/export on request; Sex adult-room-only", () => {
    assert.ok(!mcp.includes("'stance' => $entry['stance']"), "record_rating does not echo stance");
    assert.ok(!mcp.includes("JSON.stringify(payload.stance)"),
        "widget model-context carries no stance values");
    assert.ok(mcp.includes("values not shared"), "widget says values not shared");
    assert.ok(mcp.includes("ONLY when the person asks"), "get_ratings on request only");
    assert.ok(!lib.includes("$skin !== 'sexcapades'"), "Sex skin no longer blanket-held-out");
    assert.ok(!mcp.includes("sexcapades is held out"), "no Sex holdout message remains");
    assert.ok(lib.includes("function cap_require_adult_room_binding"),
        "adult-room binding gate exists");
    assert.ok(lib.includes("'age_gate_required'"),
        "Sex room creation refused without host 18+ attestation");
    assert.ok(lib.includes("cap_wandering_allowed"),
        "vanilla law: Sex topic refused server-side in a vanilla room");
    assert.ok(mcp.includes("cap_require_adult_room_binding($args['room_binding'] ?? null, $skin)"),
        "show_topic Sex requires attested adult room");
    assert.ok(mcp.includes("Sex ratings are available only inside an age-gated adult room"),
        "solo Sex get_ratings closed");
    assert.ok(mcp.includes("Sex export is available only inside an age-gated adult room"),
        "solo Sex export closed");
    assert.ok(mcp.includes("bool $includeAdult = false"),
        "all-maps export excludes Sex unless adult room bound");
    assert.ok(mcp.includes("export_receipt"), "production export_receipt carried over");
    assert.ok(mcp.includes("BEGIN CAPADES WIDGET EXPORT v1"), "export block format kept");
});

test("packaging gate includes MCP tree and forbids secrets", () => {
    assert.ok(packager.includes("def verify_mcp"), "verify_mcp gate exists");
    assert.ok(packager.includes("verify_mcp(tar, names)"), "gate called in verify-all");
    for (const f of ["mcp.php", "lib.php", "room.php", "index.html", ".htaccess"]) {
        assert.ok(packager.includes(`capades.io/public_html/mcp-server/${f}`), `gate requires ${f}`);
    }
    assert.ok(packager.includes("mcp-private"), "gate forbids private state in tar");
    assert.ok(packager.includes("mcp-server/config.php"), "gate forbids config in tar");
    // 2026-12-23 deploy wipe: private OAuth/mail store must recover
    // from its last-good backup, and /mcp/oauth/* routes must alias.
    assert.ok(lib.includes("cap_store_decode_file($file . '.bak')"),
        "store read/update falls back to .bak");
    assert.ok(mcp.includes("strpos($route, 'oauth/') === 0"),
        "/mcp/oauth/* route alias");
    // Main eager-OAuth (2026-12-23): bare /mcp/oauth is its own
    // endpoint (401 unauth), not an alias prefix — a package built
    // from a stale tree 404'd it live. Pin route + htaccess + aliases.
    assert.ok(mcp.includes("case 'oauth':") && mcp.includes("$eagerAuth = true"),
        "eager-OAuth /mcp/oauth endpoint");
    assert.ok(lib.includes("CAP_ISSUER_ALIASES")
        && lib.includes("https://capades.io/mcp/oauth"),
        "oauth resource/issuer aliases");
    const rootHt = readFileSync("site-tree/public_html/.htaccess", "utf8");
    const mcpHt = readFileSync("site-tree/public_html/mcp-server/.htaccess", "utf8");
    assert.ok(rootHt.includes("^mcp/oauth/?$"), "root htaccess oauth route");
    assert.ok(mcpHt.includes("THE_REQUEST"), "mcp-server htaccess direct-access guard (round 3 rename)");
});

test("PHP structure sanity: balanced braces/parens outside strings/heredoc", () => {
    for (const [name, raw] of [["mcp.php", mcp], ["lib.php", lib], ["room.php", room]]) {
        let text = raw.replace(/<<<'HTML'[\s\S]*?\nHTML;/, "'';");
        // Mini-lexer: blank comments and string literals in one pass
        // (regex stripping breaks on https:// inside strings and
        // apostrophes inside comments).
        let out = "";
        for (let i = 0; i < text.length; i++) {
            const two = text.slice(i, i + 2);
            if (two === "/*") { const e = text.indexOf("*/", i); i = e < 0 ? text.length : e + 1; }
            else if (two === "//" || text[i] === "#") { const e = text.indexOf("\n", i); i = e < 0 ? text.length : e - 1; }
            else if (text[i] === "'" || text[i] === '"') {
                const q = text[i]; out += q + q;
                for (i++; i < text.length; i++) {
                    if (text[i] === "\\") i++;
                    else if (text[i] === q) break;
                }
            } else out += text[i];
        }
        text = out;
        for (const [open, close] of [["{", "}"], ["(", ")"], ["[", "]"]]) {
            const opens = text.split(open).length - 1;
            const closes = text.split(close).length - 1;
            assert.equal(opens, closes, `${name} balanced ${open}${close}: ${opens} vs ${closes}`);
        }
        assert.ok(text.startsWith("<?php"), `${name} opens with <?php`);
    }
});

test("ChatGPT timeout fix: single UI registration, never-blank shell, local-first reads", () => {
    // Dual openai/outputTemplate + ui.resourceUri broke window.openai
    // hydration in ChatGPT (blank iframe -> "app timed out").
    assert.ok(!mcp.includes("'openai/outputTemplate' =>"), "no skybridge outputTemplate on tools");
    assert.ok(mcp.includes("'resourceUri' => $widgetUri"), "MCP Apps resourceUri kept");
    assert.ok(mcp.includes("text/html+skybridge"), "skybridge resource still listed for older hosts");
    // Shell is never blank: placeholder, height reporting, globals
    // polling, plain no-topic message instead of hanging empty.
    assert.ok(mcp.includes("Loading the Capades widget"), "visible loading placeholder");
    assert.ok(mcp.includes("notifyIntrinsicHeight"), "ChatGPT height reporting");
    assert.ok(mcp.includes("ui/notifications/size-changed"), "MCP Apps size reporting");
    assert.ok(mcp.includes("pollTimer=setInterval"), "host globals polled");
    assert.ok(mcp.includes("No topic arrived for this widget"), "plain no-topic message");
    assert.ok(mcp.includes("meta.error||out.error"), "shell displays structured errors");
    // show_topic errors carry structuredContent/_meta error so the
    // iframe can say why (age-gated Sex, unknown topic, bad binding).
    assert.ok(mcp.includes("'error' => $e->getMessage()"), "structured show_topic error");
    assert.ok(mcp.includes("age-gated or unknown topic"), "Sex age-gate error reaches widget");
    // Local-first widget/skin reads: no cold-cache self-fetch latency.
    assert.ok(mcp.includes("function read_local_or_cached"), "local-first helper");
    assert.ok(mcp.includes("__DIR__ . '/../widgets/placard-widget.js'"), "widget JS local-first");
    assert.ok(mcp.includes("__DIR__ . '/../hosted/data/skins/'"), "skin JSON local-first");
    assert.ok(mcp.includes("'timeout' => 5"), "network fallback timeout capped at 5s");
    assert.ok(!mcp.includes("'timeout' => 15"), "no 15s fetch timeout");
    // show_topic errors must not carry isError: ChatGPT reads that
    // as a failed app open and never mounts the error message.
    assert.ok(!mcp.includes("'_meta' => ['error' => $e->getMessage()],\n            'isError'"),
        "show_topic error has no isError");
    // Sliding room expiry: host poll is a heartbeat (relay + MCP).
    assert.ok(lib.includes("host heartbeat: sliding expiry"), "MCP room sliding expiry");
});

test("mandatory topic-widget sync + bind_room token in primary text", () => {
    assert.ok(lib.includes("function cap_room_sync_state"), "room_sync derivation");
    assert.ok(lib.includes("'confirmed_topic_id'"), "confirmed topic separate from request");
    assert.ok(lib.includes("'pending_host_approval'"), "pending approval state");
    assert.ok(lib.includes("'posted_pending_host_ack'"), "posted-not-confirmed state");
    assert.ok(mcp.includes("MANDATORY TOPIC-WIDGET SYNCHRONIZATION"), "tool/instructions protocol");
    assert.ok(mcp.includes("'room_sync' => $focus === null ? null"), "show_topic room_sync result");
    assert.ok(mcp.includes("confirmed_topic_id actually on participants phones"), "room_status verification guidance");
    assert.ok(mcp.includes("'version' => '0.6.0'"), "MCP version bump");
    assert.ok(!mcp.includes("when the conversation takes up a map topic, call show_topic"),
        "weaker MCP instruction replaced");
    // Gemini may surface only content text: exact token there too,
    // structuredContent and _meta copies retained.
    assert.ok(mcp.includes("'room_binding=\"' . $bound['room_binding'] . '\" — copy that exact token '"),
        "bind_room primary text includes exact room_binding token");
    assert.ok(mcp.includes("'room_binding' => $bound['room_binding'],\n            'room_code'"),
        "bind_room structuredContent retained");
    assert.ok(mcp.includes("'_meta' => ['room_binding' => $bound['room_binding']]"),
        "bind_room _meta retained");
    // Host-phone topic changes unify into canonical room state:
    // host_focus writes an approved event + current_focus, a host
    // move supersedes undecided chat requests, late acks cannot
    // revert it, and retries dedupe on client_focus_seq.
    assert.ok(lib.includes("$action === 'host_focus'"), "host_focus endpoint");
    assert.ok(lib.includes("'current_focus' => null"), "canonical current focus field");
    assert.ok(lib.includes("$store['rooms'][$roomId]['current_focus'] = $event"),
        "host_focus sets confirmed topic");
    assert.ok(lib.includes("'superseded'"), "host move supersedes pending chat requests");
    assert.ok(lib.includes("$prior !== 'superseded'"), "late ack cannot revert host move");
    assert.ok(lib.includes("'deduped' => true"), "host_focus retry deduped");
    assert.ok(lib.includes("'pending_request' => $pick($pending)"),
        "pending request visible beside confirmed topic");
    assert.ok(lib.includes("function cap_append_focus_event"),
        "one append path for chat and host focus events");
    assert.ok(mcp.includes("Host-phone topic changes update the same state"),
        "room_status guidance covers manual host moves");
});

test("discussed-reason highlights: exact IDs, reason_sync, taps never reported", () => {
    const relay = readFileSync("site-tree/public_html/hosted/api/relay.php", "utf8");
    assert.ok(mcp.includes("'name' => 'highlight_reasons'"), "tool listed");
    assert.ok(mcp.includes("'highlight_reasons' => ['scope' => 'capades.write'"), "write scope");
    assert.ok(mcp.includes("function normalize_reason_refs"), "exact-ID validation");
    assert.ok(mcp.includes("unknown reason_id for this topic"), "unknown reason fails whole call");
    assert.ok(mcp.includes("pole_key mismatch for reason_id") && mcp.includes("expected pole_key=") && mcp.includes("silently correct and retry"), "wrong pole rejected with expected key + silent retry");
    assert.ok(mcp.includes("['advocacy', 'receptivity', 'give', 'receive']"), "flanks separate");
    assert.ok(mcp.includes("['discussed', 'prompted']"), "discussed/prompted states");
    assert.ok(mcp.includes("cap_record_reason_event((string)$args['room_binding']"));
    assert.ok(lib.includes("function cap_reason_sync_state"), "reason_sync separate from room_sync");
    assert.ok(lib.includes("'reason_sync' => cap_reason_sync_state($room)"));
    assert.ok(lib.includes("'taps_reported' => false"), "no tap reporting");
    assert.ok(lib.includes("'current_reasons'"), "confirmed highlight distinct from pending");
    assert.ok(lib.includes("($event['type'] ?? 'focus') !== 'focus'"),
        "room_sync considers focus events only");
    assert.ok(relay.includes("'reasons'"), "relay accepts sealed reason highlights");
    assert.ok(!lib.includes("influential_tags"), "server stores no influential tags");
});

test("breadcrumbs: record_breadcrumb tool, breadcrumb_sync, no focus theft", () => {
    assert.ok(mcp.includes("'name' => 'record_breadcrumb'"), "tool listed");
    assert.ok(mcp.includes("'record_breadcrumb' => ['scope' => 'capades.write'"), "write scope");
    assert.ok(mcp.includes("additional-reason', 'additional-pole', 'additional-topic"),
        "closed classification vocabulary");
    assert.ok(mcp.includes("cap_record_breadcrumb_event((string)$args['room_binding']"));
    assert.ok(lib.includes("function cap_breadcrumb_sync_state"), "breadcrumb_sync state");
    assert.ok(lib.includes("'breadcrumb_sync' => cap_breadcrumb_sync_state($room)"));
    assert.ok(lib.includes("($event['type'] ?? 'focus') === 'focus'"),
        "breadcrumb ack never becomes current_focus");
    assert.ok(mcp.includes("never record your own steelman/hypothesis as testimony"));
});

test("live room config Tier 1+2+3: one typed tool, Allow gates, consent keys impossible", () => {
    assert.ok(mcp.includes("'name' => 'update_room_config'"), "tool listed");
    assert.ok(mcp.includes("'update_room_config' => ['scope' => 'capades.write'"), "write scope");
    for (const field of ["facilitator_mode", "form", "operation", "mode", "delivery",
            "presentation", "length_unit", "detail", "explicitness", "timing_steps",
            "agenda_topic_ids", "agenda_add_topic_ids", "agenda_remove_topic_ids",
            "guide_text", "brief", "host_assignment"]) {
        assert.ok(lib.includes(`'${field}'`), "allowlisted field " + field);
        assert.ok(mcp.includes(`'${field}' =>`), "typed schema field " + field);
    }
    // Consent/identity are not configuration: no such keys anywhere
    // in the allowlist, unknown keys reject the whole update.
    assert.ok(lib.includes("unknown config field"), "unknown keys reject");
    assert.ok(lib.includes("sharing, Veil, admission and e-sign are never live-configurable"));
    const allowlist = lib.slice(lib.indexOf("const CAP_CONFIG_KEYS"), lib.indexOf("function cap_config_topic_ids"));
    for (const banned of ["sharing", "veil", "admission", "e_sign", "profile_uuid"]) {
        assert.ok(!allowlist.includes(banned), "no consent key " + banned);
    }
    // Host session only: binding required, age gate enforced,
    // agenda IDs must be real topics on the room map.
    assert.ok(mcp.includes("only the host session connected chat AI may write config"));
    assert.ok(mcp.includes("cap_room_age_gate_ok($room)"), "Sex gate on config");
    assert.ok(mcp.includes("find_topic_or_proposed($room['skin'], $tid"), "topic IDs validated");
    assert.ok(lib.includes("function cap_record_config_event"));
    assert.ok(lib.includes("function cap_config_needs_allow"));
    assert.ok(lib.includes("'host_approval' => $needsAllow ? 'pending' : 'pending_host_ack'"));
    // room_status carries config + seq + ack state.
    assert.ok(lib.includes("'config_sync' => cap_config_sync_state($room)"));
    assert.ok(lib.includes("'config_seq' => $room['config_seq'] ?? 0"));
    assert.ok(mcp.includes("config_sync=pending_host_approval"), "pending is not applied");
    // Host forward + create carry config; guide/brief bodies scrubbed.
    assert.ok(lib.includes("$action === 'host_config'"));
    assert.ok(lib.includes("cap_config_public($ev2['config'])"), "bodies scrubbed after ruling");
    assert.ok(lib.includes("guide/brief bodies stay on the host"));
    // A host focus move must not supersede a pending config request.
    assert.ok(lib.includes("if (($event['type'] ?? 'focus') !== 'focus') continue;"));
});

test("handler split: dispatchers stay thin, per-tool/per-action units exist", () => {
    // 2026-12-20 refactor: call_tool (783 lines) and cap_handle_room
    // (573) split into named units, bodies moved verbatim.
    for (const fn of ["tool_bind_room", "tool_room_status", "tool_show_topic",
        "tool_speak_to_room", "tool_tabletop", "tool_highlight_reasons",
        "tool_record_note", "tool_propose_rating", "tool_export_receipt"])
        assert.ok(mcp.includes(`function ${fn}(`), fn);
    for (const fn of ["cap_room_create", "cap_room_host_action", "cap_host_close",
        "cap_host_focus", "cap_host_floor", "cap_host_ack"])
        assert.ok(lib.includes(`function ${fn}(`), fn);
    const fnLines = (src, name) => {
        const start = src.indexOf(`function ${name}(`);
        const next = src.indexOf("\nfunction ", start + 1);
        return src.slice(start, next === -1 ? src.length : next).split("\n").length;
    };
    assert.ok(fnLines(mcp, "call_tool") < 30, "call_tool is a thin dispatcher");
    assert.ok(fnLines(lib, "cap_handle_room") < 30, "cap_handle_room is a thin dispatcher");
});
