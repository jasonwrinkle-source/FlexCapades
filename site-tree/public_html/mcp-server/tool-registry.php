<?php
/* Capades MCP tool registry — single source (refactor Phase 2,
   slice A). One ordered table carries every tool's scope and
   handler; definitions come from their owning modules plus
   tool-schema.php (the inline tools). tools/list, the per-tool
   scope gate and tools/call dispatch are all generated from this
   registry, so a tool cannot be listed without a scope, scoped
   without a handler, or dispatchable without being listed:
   cap_tool_registry() asserts listed <=> scoped <=> dispatchable
   on every build and fails loud on drift instead of silently
   serving an ungated or unreachable tool (the old hand-kept
   tools_list / tool_scope / call_tool trio could drift exactly
   that way; an unscoped name used to fall through the auth gate).

   Table order IS tools/list order — it reproduces the pre-registry
   listing byte-for-byte (module spreads in their old sequence,
   then the inline tools), full descriptions untouched. Adding a
   tool: add its definition in its module (or tool-schema.php) and
   one row here, in listing position. */
declare(strict_types=1);

require_once __DIR__ . '/tool-schema.php';

/* name => scope + handler, in tools/list order. Handlers share the
   signature (string $name, array $args, array $auth): array; the
   three module entry points with a different shape get adapters
   below so every row stays uniform and is_callable() is a real
   dispatchability check. */
function cap_tool_table(): array {
    return [
        'interaction_write' => ['scope' => 'capades.write', 'handler' => 'tool_interaction_write'],
        'interaction_events' => ['scope' => 'capades.write', 'handler' => 'tool_interaction_write'],
        'mail_claim' => ['scope' => 'capades.write', 'handler' => 'cap_mail_call'],
        'mail_send' => ['scope' => 'capades.write', 'handler' => 'cap_mail_call'],
        'mail_inbox' => ['scope' => 'capades.read', 'handler' => 'cap_mail_call'],
        'mail_read' => ['scope' => 'capades.read', 'handler' => 'cap_mail_call'],
        'mail_ack' => ['scope' => 'capades.write', 'handler' => 'cap_mail_call'],
        'mail_thread' => ['scope' => 'capades.read', 'handler' => 'cap_mail_call'],
        'gap_report' => ['scope' => 'capades.write', 'handler' => 'cap_mail_call'],
        'calendar_availability' => ['scope' => 'capades.write', 'handler' => 'cap_calendar_call'],
        'calendar_decree' => ['scope' => 'capades.write', 'handler' => 'cap_calendar_call'],
        'calendar_respond' => ['scope' => 'capades.write', 'handler' => 'cap_calendar_call'],
        'propose_collect' => ['scope' => 'capades.write', 'handler' => 'cap_tool_handle_propose_collect'],
        'life_group' => ['scope' => 'capades.write', 'handler' => 'cap_tool_handle_life_group'],
        'reason_source' => ['scope' => 'capades.read', 'handler' => 'cap_tool_handle_evidence'],
        'topic_evidence' => ['scope' => 'capades.read', 'handler' => 'cap_tool_handle_evidence'],
        'show_visual' => ['scope' => 'capades.write', 'handler' => 'cap_info_call'],
        'room_aggregate' => ['scope' => 'capades.read', 'handler' => 'cap_info_call'],
        'define' => ['scope' => 'capades.read', 'handler' => 'cap_info_call'],
        'session_artifact' => ['scope' => 'capades.read', 'handler' => 'cap_info_call'],
        'room_staff_thread' => ['scope' => 'capades.write', 'handler' => 'cap_net_call'],
        'guide_share' => ['scope' => 'capades.write', 'handler' => 'cap_net_call'],
        'host_announce' => ['scope' => 'capades.write', 'handler' => 'cap_net_call'],
        'cohost_finder' => ['scope' => 'capades.write', 'handler' => 'cap_net_call'],
        'show_topic' => ['scope' => 'capades.read', 'handler' => 'tool_show_topic'],
        'speak_to_room' => ['scope' => 'capades.write', 'handler' => 'tool_speak_to_room'],
        'answer_private_ask' => ['scope' => 'capades.write', 'handler' => 'tool_answer_private_ask'],
        'flow_ledger' => ['scope' => 'capades.write', 'handler' => 'tool_flow_ledger'],
        'director_steer' => ['scope' => 'capades.write', 'handler' => 'tool_director_steer'],
        'tabletop_panel' => ['scope' => 'capades.write', 'handler' => 'tool_tabletop'],
        'tabletop_choice' => ['scope' => 'capades.write', 'handler' => 'tool_tabletop'],
        'tabletop_dice' => ['scope' => 'capades.write', 'handler' => 'tool_tabletop'],
        'record_breadcrumb' => ['scope' => 'capades.write', 'handler' => 'tool_record_breadcrumb'],
        'record_note' => ['scope' => 'capades.write', 'handler' => 'tool_record_note'],
        'record_meta_feedback' => ['scope' => 'capades.write', 'handler' => 'tool_record_note'],
        'record_rating' => ['scope' => 'capades.write', 'handler' => 'tool_record_rating'],
        'list_topics' => ['scope' => 'capades.read', 'handler' => 'tool_list_topics'],
        'search_topics' => ['scope' => 'capades.read', 'handler' => 'tool_search_topics'],
        'bind_room' => ['scope' => 'capades.write', 'handler' => 'tool_bind_room'],
        'room_status' => ['scope' => 'capades.read', 'handler' => 'tool_room_status'],
        'room_wait' => ['scope' => 'capades.read', 'handler' => 'tool_room_wait'],
        'update_room_config' => ['scope' => 'capades.write', 'handler' => 'tool_update_room_config'],
        'highlight_reasons' => ['scope' => 'capades.write', 'handler' => 'tool_highlight_reasons'],
        'propose_rating' => ['scope' => 'capades.write', 'handler' => 'tool_propose_rating'],
        'propose_topic' => ['scope' => 'capades.write', 'handler' => 'tool_propose_topic'],
        'get_ratings' => ['scope' => 'capades.read', 'handler' => 'tool_get_ratings'],
        'breakout_decision' => ['scope' => 'capades.write', 'handler' => 'tool_breakout_decision'],
        'carryover_status' => ['scope' => 'capades.read', 'handler' => 'tool_carryover_status'],
        'answer_parked_question' => ['scope' => 'capades.write', 'handler' => 'tool_answer_parked_question'],
        'record_conversation' => ['scope' => 'capades.write', 'handler' => 'tool_record_conversation'],
        'conversation_record' => ['scope' => 'capades.read', 'handler' => 'tool_conversation_record'],
        'export_receipt' => ['scope' => 'capades.read', 'handler' => 'tool_export_receipt'],
        'sage_protocol' => ['scope' => 'capades.read', 'handler' => 'tool_sage_protocol'],
    ];
}

/* Adapters for module entry points that do not take ($name, $args,
   $auth): evidence takes no auth, life-group and propose-collect
   take no tool name. */
function cap_tool_handle_evidence(string $name, array $args, array $auth): array {
    return cap_evidence_call($name, $args);
}
function cap_tool_handle_life_group(string $name, array $args, array $auth): array {
    return cap_life_group_call($args, $auth);
}
function cap_tool_handle_propose_collect(string $name, array $args, array $auth): array {
    return cap_propose_collect_call($args, $auth);
}

/* Every tool definition, keyed by name, from its owning source.
   Duplicate names across sources are drift, not last-wins. */
function cap_tool_defs_by_name(string $widgetUri): array {
    $bindingProp = ['type' => 'string',
        'description' => 'Opaque room_binding from bind_room; when present, ratings read/write the room host profile partition and show_topic posts a focus event to the host phone'];
    $sources = [
        ix_tools($bindingProp),
        cap_mail_tool_defs(),
        cap_calendar_tool_defs(),
        cap_propose_collect_tool_defs(),
        cap_life_group_tool_defs(),
        cap_evidence_tool_defs(),
        cap_info_tool_defs(),
        cap_net_tool_defs(),
        cap_inline_tool_defs($widgetUri, $bindingProp),
        cap_sage_protocol_tool_defs(),
    ];
    $byName = [];
    foreach ($sources as $defs) {
        foreach ($defs as $def) {
            $name = (string)($def['name'] ?? '');
            if ($name === '' || isset($byName[$name])) {
                throw new RuntimeException(
                    'tool registry: duplicate or unnamed tool definition: '
                    . ($name === '' ? '(unnamed)' : $name));
            }
            $byName[$name] = $def;
        }
    }
    return $byName;
}

/* The listed <=> scoped <=> dispatchable invariant, as a pure
   check over (definitions, table) so tests can feed it drifted
   copies. Throws listing every mismatch; returns nothing when the
   three sets agree, every scope is a real Capades scope, and every
   handler is callable. */
function cap_tool_registry_assert(array $defsByName, array $table): void {
    $problems = [];
    foreach (array_diff_key($defsByName, $table) as $name => $_) {
        $problems[] = "listed but not scoped/dispatchable: $name";
    }
    foreach (array_diff_key($table, $defsByName) as $name => $_) {
        $problems[] = "scoped/dispatchable but not listed: $name";
    }
    foreach ($table as $name => $row) {
        if (!in_array($row['scope'] ?? null, CAP_SCOPES, true)) {
            $problems[] = "unknown scope for $name: "
                . (string)($row['scope'] ?? '(none)');
        }
        if (!is_callable($row['handler'] ?? null)) {
            $problems[] = "handler not callable for $name: "
                . (string)($row['handler'] ?? '(none)');
        }
    }
    if ($problems) {
        throw new RuntimeException(
            'tool registry drift: ' . implode('; ', $problems));
    }
}

/* Ordered registry: name => ['def' => ..., 'scope' => ...,
   'handler' => ...], in tools/list order, asserted. Cached per
   request; definitions are static. */
function cap_tool_registry(string $widgetUri): array {
    static $cache = [];
    if (isset($cache[$widgetUri])) return $cache[$widgetUri];
    $table = cap_tool_table();
    $defsByName = cap_tool_defs_by_name($widgetUri);
    cap_tool_registry_assert($defsByName, $table);
    $registry = [];
    foreach ($table as $name => $row) {
        $registry[$name] = ['def' => $defsByName[$name],
            'scope' => $row['scope'], 'handler' => $row['handler']];
    }
    return $cache[$widgetUri] = $registry;
}

/* tools/list payload: definitions only, registry order. */
function cap_tools_list(string $widgetUri): array {
    return array_values(array_column(cap_tool_registry($widgetUri), 'def'));
}

/* Scope gate lookup: null only for a name that is not a tool at
   all (dispatch then refuses it as unknown, as before). */
function cap_tool_scope(string $widgetUri, string $name): ?string {
    $registry = cap_tool_registry($widgetUri);
    return $registry[$name]['scope'] ?? null;
}

/* tools/call dispatch, generated from the registry. */
function cap_tool_dispatch(string $widgetUri, string $name,
                           array $args, array $auth): array {
    $registry = cap_tool_registry($widgetUri);
    if (!isset($registry[$name])) {
        throw new RuntimeException('unknown tool: ' . $name);
    }
    /* Item 28: a replaced/disconnected facilitator gets its explicit
       disconnected status on ANY room tool, never a bare invalid
       token and never a silent success through an optional binding. */
    if (!empty($args['room_binding'])
            && function_exists('cap_binding_disconnected_message')) {
        $disconnected = cap_binding_disconnected_message($args['room_binding']);
        if ($disconnected !== null) throw new RuntimeException($disconnected);
    }
    /* Sage continuity phase 1: an empty room_binding on a tool
       whose schema declares one is re-attached server-side when
       exactly one active binding matches this Mcp-Session-Id +
       subject + client (cap_continuity_inject_binding fails
       closed on zero/several/revoked). Non-empty values are never
       rewritten; tools without a room_binding property never
       gain one. Explicit bindings move last_tool_at for the host
       phone's facilitator status. */
    $schema = $registry[$name]['def']['inputSchema'] ?? null;
    $acceptsBinding = is_array($schema)
        && isset($schema['properties']['room_binding']);
    $bindingArg = $args['room_binding'] ?? null;
    if ($acceptsBinding && ($bindingArg === null
            || (is_string($bindingArg) && trim($bindingArg) === ''))) {
        $injected = function_exists('cap_continuity_inject_binding')
            ? cap_continuity_inject_binding($auth) : null;
        if ($injected !== null) $args['room_binding'] = $injected;
    } elseif (is_string($bindingArg) && trim($bindingArg) !== ''
            && function_exists('cap_continuity_touch_binding')) {
        cap_continuity_touch_binding($bindingArg);
    }
    $handler = $registry[$name]['handler'];
    return $handler($name, $args, $auth);
}
