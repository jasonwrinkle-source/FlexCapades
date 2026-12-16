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

const MCP_DIR = "site-tree/public_html/mcp";
const mcp = readFileSync(`${MCP_DIR}/mcp.php`, "utf8");
const lib = readFileSync(`${MCP_DIR}/lib.php`, "utf8");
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
};
const TOOL_ANNOTATIONS = {
    show_topic: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    record_rating: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    list_topics: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    bind_room: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    room_status: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
    get_ratings: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    export_receipt: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
};

test("discovery fixtures: protected-resource + authorization-server metadata", () => {
    for (const [k, v] of Object.entries(PROTECTED_RESOURCE_FIXTURE)) {
        assert.ok(lib.includes(`'${k}'`), `lib.php protected-resource field ${k}`);
        for (const s of [].concat(v)) assert.ok(lib.includes(s), `value ${s}`);
    }
    for (const k of Object.keys(AUTH_SERVER_FIXTURE)) {
        assert.ok(lib.includes(`'${k}'`), `lib.php auth-server field ${k}`);
    }
    assert.ok(lib.includes("CAP_ISSUER . '/authorize'"));
    assert.ok(lib.includes("CAP_ISSUER . '/token'"));
    assert.ok(lib.includes("CAP_ISSUER . '/register'"));
    // Well-known routes under /mcp/.well-known/... and at docroot.
    for (const doc of ["oauth-protected-resource", "oauth-authorization-server", "openid-configuration"]) {
        assert.ok(mcp.includes(`.well-known/${doc}`), `mcp.php route ${doc}`);
        assert.ok(mcpHt.includes(doc), `mcp/.htaccess ${doc}`);
        assert.ok(rootHt.includes(doc), `root .htaccess ${doc}`);
    }
    assert.ok(rootHt.includes("^mcp$"), "root .htaccess canonical /mcp");
    assert.ok(mcpHt.includes("^mcp$"), "legacy mcp.capades.io /mcp");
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
    assert.ok(lib.includes("$params['iss'] = CAP_ISSUER"), "RFC 9207 iss");
    assert.ok(lib.includes("cap_valid_resource"), "resource parameter checked");
    assert.ok(lib.includes("'aud' => CAP_RESOURCE"), "audience bound to resource");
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
        assert.ok(mcp.includes(`'${tool}' => '${scope}'`), `tool_scope ${tool}`);
        assert.ok(mcp.includes(`tool_security('${scope}')`), `securitySchemes ${scope}`);
    }
    assert.ok(mcp.includes("'type' => 'oauth2'"), "oauth2 scheme type");
    assert.ok(mcp.includes("'securitySchemes' => tool_security"), "top-level + _meta mirror");
    for (const [tool, ann] of Object.entries(TOOL_ANNOTATIONS)) {
        const at = mcp.indexOf(`'name' => '${tool}'`);
        const slice = mcp.slice(at, at + 4000);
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
    for (const action of ["create", "poll", "ack", "close"]) {
        assert.ok(lib.includes(`'${action}'`), `room action ${action}`);
    }
    assert.ok(room.includes("cap_handle_room"), "room.php delegates");
    assert.ok(lib.includes("host_secret_hash") && lib.includes("bind_secret_hash"),
        "secrets hashed at rest");
    assert.ok(lib.includes("cap_hash($hostSecret)") && lib.includes("cap_hash($bindSecret)"));
    assert.ok(lib.includes("CAP_ROOM_TTL_MAX"), "room expiry capped");
    assert.ok(lib.includes("host_profile_uuid"), "host profile UUID carried");
    assert.ok(lib.includes("cap_normalize_agenda"), "agenda normalized");
    assert.ok(lib.includes("since_seq"), "poll cursor");
    assert.ok(lib.includes("'decision'"), "ack approve/reject");
    assert.ok(lib.includes("Access-Control-Allow-Origin"), "CORS for host phone");
    assert.ok(mcp.includes("'name' => 'bind_room'") && mcp.includes("'name' => 'room_status'"));
    assert.ok(lib.includes("function cap_bind_room"), "bind_room logic");
    assert.ok(lib.includes("function cap_record_focus_event"), "focus events");
    assert.ok(lib.includes("'in_agenda'"), "outside-agenda flagged, still an event");
    assert.ok(lib.includes("'host_approval' => $inAgenda ? 'not_required' : 'pending'"),
        "host approves outside-agenda focus");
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

test("no ratings to the LLM except own get/export on request; Sex held out", () => {
    assert.ok(!mcp.includes("'stance' => $entry['stance']"), "record_rating does not echo stance");
    assert.ok(!mcp.includes("JSON.stringify(payload.stance)"),
        "widget model-context carries no stance values");
    assert.ok(mcp.includes("values not shared"), "widget says values not shared");
    assert.ok(mcp.includes("ONLY when the person asks"), "get_ratings on request only");
    assert.ok(lib.includes("$skin !== 'sexcapades'"), "room/agenda Sex held out");
    assert.ok(mcp.includes("sexcapades is held out"), "show_topic Sex held out");
    assert.ok(mcp.includes("export_receipt"), "production export_receipt carried over");
    assert.ok(mcp.includes("BEGIN CAPADES WIDGET EXPORT v1"), "export block format kept");
});

test("packaging gate includes MCP tree and forbids secrets", () => {
    assert.ok(packager.includes("def verify_mcp"), "verify_mcp gate exists");
    assert.ok(packager.includes("verify_mcp(tar, names)"), "gate called in verify-all");
    for (const f of ["mcp.php", "lib.php", "room.php", "index.html", ".htaccess"]) {
        assert.ok(packager.includes(`capades.io/public_html/mcp/${f}`), `gate requires ${f}`);
    }
    assert.ok(packager.includes("mcp-private"), "gate forbids private state in tar");
    assert.ok(packager.includes("mcp/config.php"), "gate forbids config in tar");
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
