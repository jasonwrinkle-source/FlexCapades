// Directory vanilla endpoint (2026-12-21): general-audience
// edition at https://mcp.capades.io/directory/mcp, 15-tool
// allowlist, edition-bound OAuth/tokens/bindings, scrubbed
// descriptions/instructions/consent, behavior gates.
// No PHP binary on this VM (same limit as the other MCP suites):
// static pins on the PHP contract + executable simulations of
// the pure logic. Run `php -l` where PHP exists before merge.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const MCP_DIR = "site-tree/public_html/mcp";
const mcp = readFileSync(`${MCP_DIR}/mcp.php`, "utf8");
const lib = readFileSync(`${MCP_DIR}/lib.php`, "utf8");
const mcpHt = readFileSync(`${MCP_DIR}/.htaccess`, "utf8");
const rootHt = readFileSync("site-tree/public_html/.htaccess", "utf8");
const packager = readFileSync("packaging-scripts/package-deploy.py", "utf8");

const ALLOWLIST = [
    "show_topic", "list_topics", "bind_room", "room_status",
    "update_room_config", "highlight_reasons", "propose_rating",
    "propose_topic", "record_rating", "get_ratings",
    "export_receipt", "speak_to_room", "record_breadcrumb",
    "record_note", "record_meta_feedback",
];
const BANNED = /sexcapades|\bsex\b|kink|explicitness|e-sign|give\/receive|give-receive|age-gat|\badult\b/i;

function section(src, start, end) {
    const a = src.indexOf(start);
    assert.ok(a >= 0, `missing ${start}`);
    const b = src.indexOf(end, a);
    assert.ok(b > a, `missing ${end} after ${start}`);
    return src.slice(a, b);
}
function quotedList(src) {
    return [...src.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

test("A: edition detection is path-first and fail-closed to full", () => {
    const route = section(mcp, "function cap_route", "$route = cap_route()");
    assert.match(route, /directory/);
    assert.ok(route.indexOf("CAP_EDITION") < route.indexOf("$_GET['route']"),
        "path edition decided before ?route= is honored");
    assert.match(lib, /function cap_edition\(\): string \{\s*return \(\(\$GLOBALS\['CAP_EDITION'\] \?\? 'full'\) === 'directory'\)/);
    // Host room endpoints are not part of the directory edition.
    assert.match(mcp, /case 'room':\s*if \(cap_is_directory\(\)\)/);
    for (const ht of [mcpHt, rootHt]) {
        assert.ok(ht.includes("directory/mcp"), "directory endpoint rewrite");
        assert.ok(ht.includes("directory/mcp/(authorize|token|register)"),
            "directory OAuth rewrites");
        assert.ok(ht.includes("directory/\\.well-known/"),
            "directory discovery rewrites");
    }
});

test("B: OAuth resource identity, token edition binding, scrubbed consent", () => {
    assert.ok(lib.includes(
        "const CAP_DIRECTORY_RESOURCE = 'https://mcp.capades.io/directory/mcp'"));
    assert.match(lib, /function cap_valid_resource[\s\S]*?cap_resource_aliases\(\)/);
    assert.match(lib, /'edition' => cap_edition\(\), 'exp' => time\(\) \+ CAP_CODE_TTL/,
        "code row carries edition");
    assert.match(lib, /string \$edition = 'full'\)/, "issue_tokens edition param");
    assert.equal((lib.match(/'edition' => \$edition,/g) || []).length, 2,
        "access + refresh rows carry edition");
    assert.equal((lib.match(/\(\$row\['edition'\] \?\? 'full'\) !== cap_edition\(\)/g) || []).length, 2,
        "code grant and refresh grant reject cross-edition");
    assert.ok(lib.includes("if ($rowEdition !== cap_edition()) return null;"),
        "authenticate rejects cross-edition");
    assert.match(lib, /if \(!cap_is_directory\(\)\s*&& !empty\(\$cfg\['token'\]\)/,
        "legacy bearer never authenticates on directory");
    assert.match(lib, /cap_is_directory\(\)\s*\? '\/directory\/\.well-known\/oauth-protected-resource\/mcp'/,
        "WWW-Authenticate points at directory discovery");
    const consent = lib.match(
        /cap_is_directory\(\)\s*\? '(This edition[^']+)'/)[1];
    assert.ok(!BANNED.test(consent), "directory consent paragraph is scrubbed");
    assert.ok(consent.includes("general-audience maps and rooms only"));
});

test("C/E1: allowlist is exactly 15, titles cover all 43, descriptions scrubbed", () => {
    const allow = quotedList(section(mcp, "const CAP_DIRECTORY_TOOLS",
        "function cap_tool_titles"));
    assert.deepEqual(allow, ALLOWLIST);

    const titles = [...section(mcp, "function cap_tool_titles",
        "function cap_directory_descriptions")
        .matchAll(/'([a-z_]+)' => '([^']+)'/g)];
    assert.equal(titles.length, 43, "every tool has a title");
    const scopes = [...section(mcp, "function tool_scope",
        "function auth_tool_error")
        .matchAll(/'([a-z_]+)' => 'capades\./g)].map((m) => m[1]);
    assert.deepEqual(new Set(titles.map((t) => t[1])), new Set(scopes),
        "title map == scoped tool set");

    const descriptions = [...section(mcp,
        "function cap_directory_descriptions",
        "function cap_directory_scrub_schema")
        .matchAll(/'([a-z_]+)' => '((?:[^'\\]|\\.)*)'/g)];
    assert.deepEqual(descriptions.map((d) => d[1]).sort(),
        [...ALLOWLIST].sort(), "scrubbed description per allowlisted tool");
    for (const [, name, text] of descriptions) {
        assert.ok(!BANNED.test(text), `${name} description banned term`);
        assert.ok(!/\bgive\b|\breceive\b/i.test(text),
            `${name} description flank wording`);
    }
    // Schema scrub drops the other-surface fields/enum values.
    const scrub = section(mcp, "function cap_directory_scrub_schema",
        "function cap_directory_tools");
    assert.ok(scrub.includes("['explicitness', 'give', 'receive']"));
    assert.ok(scrub.includes("['give', 'receive', 'give-receive']"));
    // Corrected destructive hints on directory.
    const transform = section(mcp, "function cap_directory_tools",
        "function tools_list");
    for (const name of ["update_room_config", "highlight_reasons",
        "propose_topic", "record_rating", "speak_to_room"]) {
        assert.ok(transform.includes(`'${name}'`), `${name} destructive`);
    }
    assert.match(transform, /\['destructiveHint'\] = true/);
    // tools_list: titles on both editions, filter only on directory.
    assert.match(mcp, /return cap_is_directory\(\) \? cap_directory_tools\(\$tools\) : \$tools;/);
});

test("C: initialize instructions scrubbed on directory, full unchanged", () => {
    const instructions = section(mcp, "function cap_directory_instructions",
        "function call_tool");
    assert.ok(!BANNED.test(instructions), "directory instructions banned term");
    assert.ok(!/tabletop|private ask|private_ask/i.test(instructions),
        "no excluded-surface passages");
    assert.ok(instructions.includes("Missing rating means no position"));
    assert.ok(instructions.includes("Veiled participants are never named"));
    assert.match(mcp, /'instructions' => cap_is_directory\(\)\s*\? cap_directory_instructions\(\)/);
    // Widget fallback reworded on directory rendering.
    assert.ok(mcp.includes(
        "'The interviewer may have hit an unknown topic'"));
});

test("C/E2: non-allowlisted tools answer unknown before scope check", () => {
    const rpc = section(mcp, "case 'tools/call':", "case 'resources/list':");
    assert.ok(rpc.indexOf("CAP_DIRECTORY_TOOLS") < rpc.indexOf("tool_scope"),
        "allowlist rejection precedes scope check");
    assert.ok(rpc.includes("throw new RuntimeException('unknown tool: ' . $name)"));
    assert.match(mcp, /function call_tool[\s\S]*?if \(cap_is_directory\(\)\) cap_directory_gate/);
    // Simulation: directory dispatch vs full dispatch.
    const directoryCall = (name) =>
        ALLOWLIST.includes(name) ? "handler" : `unknown tool: ${name}`;
    for (const excluded of ["mail_send", "tabletop_dice", "define",
        "interaction_write", "cohost_finder", "session_artifact"]) {
        assert.equal(directoryCall(excluded), `unknown tool: ${excluded}`);
    }
    assert.equal(directoryCall("show_topic"), "handler");
});

test("D/E3-E4: behavior gates refuse other-surface maps, rooms, fields", () => {
    const gate = section(mcp, "function cap_directory_gate",
        "function cap_directory_instructions");
    assert.ok(gate.includes("cap_is_adult_skin($args['skin'])"));
    assert.ok(gate.includes("that map is not available on this edition"));
    assert.ok(gate.includes("array_key_exists('explicitness', $args)"));
    assert.ok(gate.includes("room not available on this edition"));
    assert.ok(!BANNED.test(gate.replace(/explicitness/g, "")
        .replace(/give-receive/g, "").replace(/'give', 'receive'/g, "")),
        "gate refusal wording is general-audience");
    // bind_room: one indistinguishable refusal on directory.
    const bind = section(lib, "function cap_bind_room",
        "function cap_resolve_binding");
    assert.ok(bind.includes(
        "throw new RuntimeException('room not available on this edition')"));
    assert.ok(bind.includes("cap_is_adult_skin($room['skin'] ?? null)"));
    assert.ok(bind.includes("'edition' => cap_edition(),"),
        "binding row carries edition");
    // Resolve: cross-edition and other-surface rooms do not resolve.
    const resolve = section(lib, "function cap_resolve_binding",
        "function cap_record_focus_event");
    assert.ok(resolve.includes("($binding['edition'] ?? 'full') !== cap_edition()"));
    assert.ok(resolve.includes(
        "cap_is_directory() && cap_is_adult_skin($room['skin'] ?? null)"));
    // get/export never include other-surface rows on directory.
    assert.equal((mcp.match(/\$includeAdult = !cap_is_directory\(\)/g) || []).length, 2);
    // room_status: no private-ask/tabletop pickup or surface.
    assert.ok(mcp.includes("$privateAsks = $directory ? []"));
    assert.ok(mcp.includes("$tabletopResponses = $directory ? []"));
    const roomPublic = section(lib, "function cap_room_public",
        "function cap_pickup_pace");
    for (const k of ["adult_only", "host_profile_uuid", "room_id",
        "tabletop_sync", "private_ask_sync", "flow_ledger"]) {
        assert.ok(roomPublic.includes(`'${k}'`), `room_public drops ${k}`);
    }
    assert.match(lib, /if \(cap_is_directory\(\)\) unset\(\$out\['explicitness'\]\);/);
    // Central error scrub.
    assert.ok(lib.includes("function cap_directory_error_message"));
    assert.ok(mcp.includes(
        "cap_directory_error_message($e->getMessage())"));
});

test("E5/E6: cross-edition tokens rejected; discovery + challenge placeholder", () => {
    // Simulation of the authenticate edition check.
    const authenticate = (rowEdition, edition) =>
        (rowEdition ?? "full") === edition;
    assert.equal(authenticate("directory", "full"), false);
    assert.equal(authenticate("full", "directory"), false);
    assert.equal(authenticate("directory", "directory"), true);
    assert.equal(authenticate(undefined, "full"), true, "legacy rows = full");
    assert.equal(authenticate(undefined, "directory"), false);
    // Discovery stays under /directory/... via edition-aware issuer.
    assert.match(lib, /cap_is_directory\(\)\) \{\s*return \$host === 'mcp\.capades\.io'\s*\? CAP_DIRECTORY_RESOURCE/);
    assert.ok(lib.includes("cap_request_issuer() . '/authorize'"));
    assert.ok(lib.includes("cap_request_issuer() . '/token'"));
    assert.ok(lib.includes("cap_request_issuer() . '/register'"));
    // Challenge route is a 404 placeholder; no token is invented.
    const challenge = section(mcp,
        "case '.well-known/openai-apps-challenge':", "case 'room':");
    assert.ok(challenge.includes("cap_send_json(404"));
    assert.ok(!/openai-apps-challenge[^']*'[A-Za-z0-9_-]{16,}'/.test(challenge),
        "no invented domain-challenge token");
});

test("E7: full endpoint unchanged except titles; packager carries the gate", () => {
    // Full tools/list path returns the same definitions + title.
    assert.ok(mcp.includes("'title' => $titles[$tool['name']]"));
    assert.ok(!/cap_is_directory\(\) \? cap_directory_tools/.test(
        section(mcp, "function cap_directory_tools", "function tools_list")),
        "transform itself is directory-only");
    for (const needle of ["cap_directory_tools", "CAP_DIRECTORY_TOOLS",
        "cap_directory_gate", "CAP_DIRECTORY_RESOURCE", "cap_edition",
        "^directory/mcp$"]) {
        assert.ok(packager.includes(needle), `packager gate ${needle}`);
    }
});
