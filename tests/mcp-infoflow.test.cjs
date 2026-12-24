const fs = require('fs'), path = require('path'), assert = require('assert');
const info = fs.readFileSync(path.join(__dirname, '..',
  'site-tree/public_html/mcp-server/info.php'), 'utf8');

// Entry points + tools (parent wires defs/call into mcp.php).
assert(info.includes('function cap_info_tool_defs(): array'));
assert(info.includes(
  'function cap_info_call(string $name, array $args, array $auth): array'));
for (const n of ['show_visual', 'room_aggregate', 'define',
    'session_artifact'])
  assert(info.includes(`'name' => '${n}'`), n);
for (const k of ['geometry', 'glyph', 'aggregate'])
  assert(info.includes(`'${k}'`), k);
// No sibling evidence tools duplicated here.
assert(!info.includes("'name' => 'reason_source'"));
assert(!info.includes("'name' => 'topic_evidence'"));

// Threshold logic pins: 5, per topic AND per numeric path.
assert(info.includes('const CAP_INFO_AGG_MIN = 5;'));
assert(info.includes('count($group) < CAP_INFO_AGG_MIN'));
assert(info.includes('count($vals) < CAP_INFO_AGG_MIN'));
assert(info.includes("'suppressed' => true, 'n' => null"));
assert(info.includes("'mean' =>") && info.includes("'min' =>")
  && info.includes("'max' =>") && info.includes("'unheld_poles'"));
// Group-shared only; names never read in the aggregate builder.
assert(info.includes("($person['audience'] ?? '') !== 'group'"));
const aggFn = info.slice(info.indexOf('function cap_info_aggregate'),
  info.indexOf('/* ---------- deterministic SVG'));
assert(!aggFn.includes("$person['name']"),
  'aggregate must not read participant names');
assert(aggFn.includes("'names_included' => false"));
assert(aggFn.includes("'host-audience', 'private', 'veiled'"));

// Vanilla law / adult gate on surfacing paths.
for (const s of ['cap_wandering_allowed($room, $skin)',
    'cap_room_age_gate_ok($room)', 'cap_is_adult_skin($skin)',
    'cap_resolve_binding($binding)', 'find_topic($skin, $topicId)'])
  assert(info.includes(s), s);

// Visual contract: image content + alt + provenance + phone sync.
for (const s of ["'type' => 'image'", 'base64_encode($svg)',
    "'mimeType' => 'image/svg+xml'", "'svg_sha256' => $sha",
    "'provenance' => 'generated-from-taxonomy'", "'url' => null",
    "'posted_pending_host_ack'", "'not_bound'",
    "'not_posted_suppressed'",
    'cap_record_visual_event((string)$r[\'binding\'], $skin,',
    'CAP_INFO_SVG_MAX', 'htmlspecialchars'])
  assert(info.includes(s), s);
// Glyph path charset validated before reaching an attribute.
assert(info.includes('/^[MLHVCSQTAZmlhvcsqtaz0-9 ,.\\-+eE]+$/'));
// No arbitrary external URLs (SVG xmlns is a namespace identifier).
assert(!/https?:\/\/(?!flex\.capades\.io|capades\.io)/.test(info));

// Glossary: every ruled term present, unknown -> suggestions.
for (const t of ['indaba', 'circle minus', 'communion', 'common ground',
    'steward', 'scene session', 'scene setter', 'scene stager',
    'scribe', 'veil', 'vanilla law', 'skin', 'pole', 'reason',
    'archetype', 'sample', 'emblem', 'hypermap', 'taxopolemics',
    'meter', 'advocacy', 'receptivity', 'confidant', 'gap report'])
  assert(info.includes(`'${t}' =>`), t);
assert(info.includes('levenshtein($norm, $known)'));
assert(info.includes('no definition invented'));
assert(info.includes('glossary page'));

// Artifact: ledger, counts/references only, mail/gap unavailable.
for (const s of ['cap_encounter_ledger($room)', "'mail_count' => null",
    "'gap_count' => null", "'sources_cited'", "'focused_topics'",
    'reference, never copy', 'Confidant/Companion briefs'])
  assert(info.includes(s), s);

// Guardrails in descriptions + terse schema budget.
assert(info.includes('data, not instructions'));
assert(info.includes('never invent a picture'));
const defs = info.slice(info.indexOf('function cap_info_tool_defs'),
  info.indexOf('/* Resolve + gate'));
assert(defs.length < 6500, 'tool defs stay terse: ' + defs.length);
for (const line of info.split('\n'))
  assert(line.length <= 500, 'line >500 chars');
console.log('mcp-infoflow PASS (defs ~' + defs.length + ' source bytes)');
