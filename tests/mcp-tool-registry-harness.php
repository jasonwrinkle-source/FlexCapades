<?php
/* Tool-registry harness (refactor Phase 2, slice A): exercises
   tool-registry.php directly — listed <=> scoped <=> dispatchable,
   drift detection, generated scope/dispatch — without the HTTP
   endpoint. Run by tests/mcp-tool-registry.test.cjs; also runnable
   standalone: php tests/mcp-tool-registry-harness.php
   Inline tool_* handlers live in mcp.php (the endpoint script, not
   includable), so missing handlers are stubbed here; module
   handlers are the real ones via lib.php. */
declare(strict_types=1);

$mcpDir = __DIR__ . '/../site-tree/public_html/mcp-server';
require $mcpDir . '/lib.php';
/* Same body as mcp.php's tool_security(); the schema file needs it
   at call time and mcp.php itself cannot be included. */
function tool_security(string $scope): array {
    return [['type' => 'oauth2', 'scopes' => CAP_SCOPES]];
}
require $mcpDir . '/tool-registry.php';

$fail = 0;
function check(bool $ok, string $label): void {
    global $fail;
    if (!$ok) { $fail++; fwrite(STDERR, "FAIL $label\n"); }
}
function throws(callable $fn, string $needle, string $label): void {
    try {
        $fn();
        check(false, "$label (no exception)");
    } catch (Throwable $e) {
        check(strpos($e->getMessage(), $needle) !== false,
            "$label (got: " . $e->getMessage() . ")");
    }
}

/* Stub endpoint-local handlers so dispatchability is real. */
foreach (cap_tool_table() as $row) {
    $handler = $row['handler'];
    if (!function_exists($handler)) {
        eval("function $handler(string \$name, array \$args, array \$auth): array"
            . " { return ['stub' => \$name]; }");
    }
}

$widgetUri = 'ui://capades/topic-widget.html';
$registry = cap_tool_registry($widgetUri);
$table = cap_tool_table();
$defs = cap_tool_defs_by_name($widgetUri);

check(count($registry) === 53, 'registry holds 53 tools (+search_topics)');
check(array_keys($registry) === array_keys($table),
    'registry order is table order');
check(array_keys($defs) !== [] && count($defs) === 53,
    '53 definitions across sources');
$listed = array_column(cap_tools_list($widgetUri), 'name');
check($listed === array_keys($table),
    'tools/list order is registry order');
foreach ($registry as $name => $row) {
    check(($row['def']['name'] ?? null) === $name, "def matches row: $name");
    check(in_array($row['scope'], CAP_SCOPES, true), "scope real: $name");
    check(is_callable($row['handler']), "dispatchable: $name");
}

/* Generated scope map spot checks across every source family. */
check(cap_tool_scope($widgetUri, 'show_topic') === 'capades.read', 'scope show_topic');
check(cap_tool_scope($widgetUri, 'bind_room') === 'capades.write', 'scope bind_room');
check(cap_tool_scope($widgetUri, 'mail_inbox') === 'capades.read', 'scope mail_inbox');
check(cap_tool_scope($widgetUri, 'gap_report') === 'capades.write', 'scope gap_report');
check(cap_tool_scope($widgetUri, 'reason_source') === 'capades.read', 'scope reason_source');
check(cap_tool_scope($widgetUri, 'interaction_events') === 'capades.write', 'scope interaction_events');
check(cap_tool_scope($widgetUri, 'no_such_tool') === null, 'scope unknown is null');

/* Generated dispatch: known tool reaches its handler, unknown
   tool keeps the pre-registry error wording. */
$out = cap_tool_dispatch($widgetUri, 'list_topics', [], []);
check(($out['stub'] ?? null) === 'list_topics', 'dispatch reaches handler');
throws(fn() => cap_tool_dispatch($widgetUri, 'no_such_tool', [], []),
    'unknown tool: no_such_tool', 'dispatch unknown tool');

/* Drift: each direction of listed <=> scoped <=> dispatchable. */
$extra = $defs;
$extra['bogus_tool'] = ['name' => 'bogus_tool'];
throws(fn() => cap_tool_registry_assert($extra, $table),
    'listed but not scoped/dispatchable: bogus_tool', 'drift extra def');

$missing = $defs;
unset($missing['bind_room']);
throws(fn() => cap_tool_registry_assert($missing, $table),
    'scoped/dispatchable but not listed: bind_room', 'drift missing def');

$badHandler = $table;
$badHandler['bind_room']['handler'] = 'no_such_handler_xyz';
throws(fn() => cap_tool_registry_assert($defs, $badHandler),
    'handler not callable for bind_room', 'drift bad handler');

$badScope = $table;
$badScope['bind_room']['scope'] = 'capades.admin';
throws(fn() => cap_tool_registry_assert($defs, $badScope),
    'unknown scope for bind_room', 'drift bad scope');

/* The clean registry itself passes the assert. */
try {
    cap_tool_registry_assert($defs, $table);
    check(true, 'clean assert passes');
} catch (Throwable $e) {
    check(false, 'clean assert passes: ' . $e->getMessage());
}

if ($fail > 0) {
    fwrite(STDERR, "mcp-tool-registry harness: $fail failure(s)\n");
    exit(1);
}
echo "ok mcp-tool-registry harness tools=" . count($registry) . "\n";
