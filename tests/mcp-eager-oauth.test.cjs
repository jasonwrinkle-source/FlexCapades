// Eager-OAuth MCP endpoint contract (/mcp/oauth, 2026-12-23).
// Connect-time OAuth clients (e.g., Android Studio) only launch browser
// OAuth when initialize/connect returns HTTP 401 with WWW-Authenticate.
// /mcp keeps unauthenticated initialize/tools/list for ChatGPT/Claude/Grok;
// /mcp/oauth requires OAuth up front with RFC 9728 resource metadata matching
// https://capades.io/mcp/oauth (and https://mcp.capades.io/mcp/oauth).
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const mcp = readFileSync("site-tree/public_html/mcp/mcp.php", "utf8");
const lib = readFileSync("site-tree/public_html/mcp/lib.php", "utf8");
const oauth = readFileSync("site-tree/public_html/mcp/lib-oauth.php", "utf8");
const rootHt = readFileSync("site-tree/public_html/.htaccess", "utf8");
const mcpHt = readFileSync("site-tree/public_html/mcp/.htaccess", "utf8");

test("rewrite rules expose /mcp/oauth and its RFC 9728 well-known path", () => {
    assert.ok(rootHt.includes("RewriteRule ^mcp/oauth/?$ /mcp/mcp.php?route=oauth [L,QSA]"));
    assert.ok(rootHt.includes("(/mcp(/oauth)?)?/?$ /mcp/mcp.php?route=.well-known/$1$2 [L,QSA]"));
    assert.ok(mcpHt.includes("RewriteRule ^(mcp/)?oauth/?$ mcp.php?route=oauth [L,QSA]"));
    assert.ok(mcpHt.includes("(/mcp(/oauth)?|/oauth)?/?$ mcp.php?route=.well-known/$1$2 [L,QSA]"));
});

test("eager-auth /mcp/oauth challenges unauthenticated connect with 401 and matching PRM", () => {
    assert.ok(mcp.includes("case 'oauth':"));
    assert.ok(mcp.includes("case 'mcp/oauth':"));
    assert.ok(mcp.includes("case '.well-known/oauth-protected-resource/mcp/oauth':"));
    assert.ok(mcp.includes("cap_protected_resource_metadata(cap_request_issuer() . '/oauth')"));
    assert.ok(mcp.includes("if ($eagerAuth && $AUTH === null)"));
    assert.ok(mcp.includes("cap_send_json(401,"));
    assert.ok(mcp.includes("'/.well-known/oauth-protected-resource/mcp/oauth'"));
});

test("resource aliases accept /mcp/oauth audience while issuers stay canonical", () => {
    assert.ok(lib.includes("const CAP_ISSUER_ALIASES = ['https://capades.io/mcp', 'https://mcp.capades.io/mcp'];"));
    assert.ok(lib.includes("'https://capades.io/mcp/oauth'"));
    assert.ok(lib.includes("'https://mcp.capades.io/mcp/oauth'"));
    assert.ok(oauth.includes("function cap_protected_resource_metadata(?string $resource = null): array"));
    assert.ok(oauth.includes("string $metadataPath = '/.well-known/oauth-protected-resource/mcp'"));
    assert.ok(oauth.includes("in_array($row['iss'] ?? '', CAP_ISSUER_ALIASES, true)"));
    assert.ok(oauth.includes("'[::1]'"));
});

test("default /mcp route preserves unauthenticated initialize/tools/list", () => {
    assert.ok(mcp.includes("$eagerAuth = false;"));
    assert.ok(mcp.includes("case 'initialize':"));
    assert.ok(mcp.includes("case 'tools/list':"));
    assert.ok(oauth.includes("cap_request_resource()"));
});
