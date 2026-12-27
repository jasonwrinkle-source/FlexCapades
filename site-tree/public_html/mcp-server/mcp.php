<?php
/* Capades MCP widget server — https://capades.io/mcp (2026-12-16).
   Hands Claude/ChatGPT the canonical topic widget in-chat.
   Auth: OAuth 2.1 anonymous (ChatGPT MCP Apps; no account — consent
   mints an opaque profile UUID) or the legacy bearer token from
   mcp-private/config.php (Claude). Widget JS/CSS and skin topic data
   are fetched from the live capades.io site at runtime and cached
   briefly, so this server never carries a stale fork. Sex map is
   adult-room-only (host attested the 18+ age gate at room
   creation; solo Sex calls stay closed). Ratings are partitioned by
   profile_uuid in ../../mcp-private/ and are never sent to the LLM
   except the caller's own get_ratings/export_receipt on request. */
declare(strict_types=1);

require __DIR__ . '/lib.php';
require __DIR__ . '/tool-registry.php'; // tool table: scope+handler, generated list/scope/dispatch

$PRIVATE = cap_private_dir();
$WIDGET_URI = 'ui://capades/topic-widget.html';
$SKYBRIDGE_URI = 'ui://widget/topic-widget.html';

/* Route dispatch: canonical /mcp[/...] on capades.io (root .htaccess
   rewrites here), /mcp/.well-known/..., and the legacy
   mcp.capades.io host whose docroot is this folder. */
function cap_route(): string {
    if (!empty($_GET['route'])) return (string)$_GET['route'];
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $path = '/' . trim($path, '/');
    if (strpos($path, '/mcp/') === 0) $path = substr($path, 4);
    elseif ($path === '/mcp') $path = '/';
    // Direct file access under the renamed folder (local test
    // servers, no .htaccess rewrite): /mcp-server/mcp.php is the
    // same endpoint the old /mcp/mcp.php path reached.
    elseif (strpos($path, '/mcp-server/') === 0) $path = substr($path, 11);
    elseif ($path === '/mcp-server') $path = '/';
    $route = trim($path, '/');
    // Some clients insert /oauth/ before authorize/token/register.
    if (strpos($route, 'oauth/') === 0 && $route !== 'oauth') $route = substr($route, 6);
    return $route;
}

$route = cap_route();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    cap_cors();
    http_response_code(204);
    exit;
}
$eagerAuth = false;
switch ($route) {
    case '.well-known/oauth-protected-resource':
    case '.well-known/oauth-protected-resource/mcp':
        cap_send_json(200, cap_protected_resource_metadata());
    case '.well-known/oauth-protected-resource/mcp/oauth':
    case '.well-known/oauth-protected-resource/oauth':
        cap_send_json(200, cap_protected_resource_metadata(cap_request_issuer() . '/oauth'));
    case '.well-known/oauth-authorization-server':
    case '.well-known/oauth-authorization-server/mcp':
    case '.well-known/oauth-authorization-server/mcp/oauth':
    case '.well-known/openid-configuration':
    case '.well-known/openid-configuration/mcp':
    case '.well-known/openid-configuration/mcp/oauth':
        cap_send_json(200, cap_authorization_server_metadata());
    case 'authorize':
        cap_handle_authorize();
        exit;
    case 'token':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            cap_send_json(405, ['error' => 'invalid_request',
                'error_description' => 'POST only']);
        }
        cap_handle_token();
        exit;
    case 'register':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            cap_send_json(405, ['error' => 'invalid_request',
                'error_description' => 'POST only']);
        }
        $body = json_decode((string)file_get_contents('php://input'), true);
        cap_register_client(is_array($body) ? $body : []);
        exit;
    case 'room':
        require __DIR__ . '/room.php';
        exit;
    case 'oauth':
    case 'mcp/oauth':
        $eagerAuth = true;
        break; // Eager-OAuth MCP JSON-RPC (401 on unauth connect/initialize)
    case '':
    case 'mcp':
    case 'mcp.php':
        break; // MCP JSON-RPC below
    default:
        cap_send_json(404, ['error' => 'not_found',
            'error_description' => 'unknown route: ' . $route]);
}
$AUTH = cap_authenticate(); // null = anonymous; /mcp gates per tool, /mcp/oauth gates up front
$METADATA_PATH = $eagerAuth
    ? '/.well-known/oauth-protected-resource/mcp/oauth'
    : '/.well-known/oauth-protected-resource/mcp';
if ($eagerAuth && $AUTH === null) {
    $err = cap_bearer_token() !== '' ? 'invalid_token' : '';
    header('WWW-Authenticate: '
        . cap_www_authenticate(implode(' ', CAP_SCOPES), $err, $METADATA_PATH));
    cap_send_json(401, ['error' => $err !== '' ? $err : 'unauthorized',
        'error_description' => 'OAuth 2.1 authorization required']);
}
/* Sage continuity phase 1: Mcp-Session-Id lifecycle. DELETE with a
   valid session terminates it (Streamable HTTP); identity-less
   callers have no session to terminate. */
$presentedSession = cap_mcp_session_presented();
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (cap_mcp_session_identity($AUTH) === null) {
        cap_send_json(405, ['error' => 'no session to terminate']);
    }
    $sessionHash = cap_mcp_session_validate($presentedSession, $AUTH);
    if (!is_string($sessionHash)) {
        cap_send_json(404, ['jsonrpc' => '2.0', 'id' => null,
            'error' => ['code' => -32001,
                'message' => 'Mcp-Session-Id unknown or expired']]);
    }
    cap_mcp_session_delete($sessionHash);
    cap_cors();
    http_response_code(204);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('WWW-Authenticate: ' . cap_www_authenticate('capades.read capades.write', '', $METADATA_PATH));
    cap_send_json(405, ['error' => 'POST only — this is an MCP endpoint; '
        . 'discovery at ' . $METADATA_PATH]);
}
$HTTP_STATUS = 200;
$raw = file_get_contents('php://input');
$msg = json_decode($raw ?: '', true);
if ($msg === null && trim((string)$raw) !== '') {
    cap_send_json(400, ['jsonrpc' => '2.0', 'id' => null,
                    'error' => ['code' => -32700, 'message' => 'parse error']]);
}
$isBatch = is_array($msg) && array_keys($msg) === range(0, count($msg) - 1) && count($msg) > 0;
$msgs = $isBatch ? $msg : [$msg];
/* Mint at initialize (OAuth identity only; a presented id on
   initialize is superseded by the fresh mint), validate on every
   later request that presents one. Unknown/expired/mismatched
   fails closed with 404 so the client re-initializes; absent
   stays stateless with no continuity injection. Identity-less
   callers presenting an id are ignored, not broken — they never
   had a session minted and continuity cannot key on them. */
$MCP_SESSION_MINTED = false;
$isInitialize = false;
foreach ($msgs as $m) {
    if (is_array($m) && ($m['method'] ?? '') === 'initialize') {
        $isInitialize = true;
        break;
    }
}
if ($isInitialize) {
    $minted = cap_mcp_session_mint($AUTH);
    if ($minted !== null) {
        $GLOBALS['CAP_MCP_SESSION_ID'] = $minted['id'];
        $MCP_SESSION_MINTED = true;
        if ($AUTH !== null) $AUTH['mcp_session_hash'] = $minted['hash'];
    }
} elseif ($presentedSession !== null
        && cap_mcp_session_identity($AUTH) !== null) {
    $sessionHash = cap_mcp_session_validate($presentedSession, $AUTH);
    if (!is_string($sessionHash)) {
        cap_send_json(404, ['jsonrpc' => '2.0',
            'id' => (!$isBatch && is_array($msg)) ? ($msg['id'] ?? null) : null,
            'error' => ['code' => -32001,
                'message' => 'Mcp-Session-Id unknown or expired — re-initialize']]);
    }
    $GLOBALS['CAP_MCP_SESSION_ID'] = $presentedSession;
    if ($AUTH !== null) $AUTH['mcp_session_hash'] = $sessionHash;
}

require_once __DIR__ . '/mcp-helpers-lib.php';
require_once __DIR__ . '/mcp-room-tools-lib.php';
require_once __DIR__ . '/mcp-record-tools-lib.php';

function call_tool(string $name, array $args, array $auth): array {
    global $WIDGET_URI;
    return cap_tool_dispatch($WIDGET_URI, $name, $args, $auth);
}


function resources_list(): array {
    global $WIDGET_URI, $SKYBRIDGE_URI;
    return [
        ['uri' => $WIDGET_URI, 'name' => 'Capades topic widget',
         'description' => 'Canonical FlexCapades placard widget, served by this server; the model never retypes it.',
         'mimeType' => 'text/html;profile=mcp-app',
         '_meta' => ['ui' => ['csp' => ['connectDomains' => [], 'resourceDomains' => []],
                              'prefersBorder' => true]]],
        ['uri' => $SKYBRIDGE_URI, 'name' => 'Capades topic widget (ChatGPT)',
         'description' => 'Same canonical widget under the ChatGPT Apps SDK mime type.',
         'mimeType' => 'text/html+skybridge',
         '_meta' => ['openai/widgetCSP' => ['connect_domains' => [], 'resource_domains' => []]]],
    ];
}

function handle_rpc($msg, ?array $auth) {
    if (!is_array($msg)) return null;
    $id = $msg['id'] ?? null;
    $method = $msg['method'] ?? '';
    $params = $msg['params'] ?? [];
    $reply = function ($result) use ($id) { return ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]; };
    $fail = function ($code, $message) use ($id) {
        return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]];
    };
    try {
        switch ($method) {
            case 'initialize':
                return $reply([
                    'protocolVersion' => $params['protocolVersion'] ?? '2025-06-18',
                    'capabilities' => ['tools' => ['listChanged' => false], 'resources' => ['listChanged' => false],
                        'events' => new stdClass(),
                        'extensions' => ['io.modelcontextprotocol/events' => new stdClass(), 'io.modelcontextprotocol/ui' =>
                            ['mimeTypes' => ['text/html;profile=mcp-app']]]],
                    'serverInfo' => ['name' => 'capades-widget', 'version' => '0.6.0'],
                    'instructions' => 'MANDATORY TOPIC-WIDGET SYNCHRONIZATION: before any response introducing, advancing to, skipping to, meandering to, or returning to a different map topic, resolve its exact ID, execute show_topic (with room_binding when bound), inspect room_sync, and only then discuss it. Opening, next/skip/move on, autonomous changes and returns all require it; same topic does not reload. Never announce instead of calling, never claim success without confirmation, and distinguish in-chat rendering failure from phone synchronization (verify with room_status). Interview with widgets: show_topic lets the person rate in-chat while you keep talking. Never emit widget HTML/JS, never ask for copied receipts during the interview and never read machine blocks aloud — but when the person asks for their data in writing, or at the end of the interview, call export_receipt and paste its block verbatim in writing so they can take their ratings elsewhere. Rating values are never sent to you except the person\'s own get_ratings/export_receipt when they ask. Missing rating = no position, never neutral. Advocacy and receptivity are separate flanks; direction is never averaged. record_rating commits only a widget movement/suggested-rating confirmation or a recording, revision, or removal the person explicitly requests or authorizes within the authorized profile partition; never invent or silently modify/remove a rating. Inferred ratings are wanted as suggestions, not commits: surface them through propose_rating as a private suggested rating for confirmation, adjustment, or dismissal. If the person gives a room code and bind secret from their phone, call bind_room and pass room_binding to show_topic. When bound and discussing or prompting specific recorded reasons on the current topic, silently call highlight_reasons with exactly ONE reason — the one you are talking about right now, mode=replace, exact reason ID/pole key (pole_key=self for single-topic this-appeals) and correct flank — before or as you take it up, calling again as talk moves to the next reason or pole and never batching ahead (everything flashing at once is unhelpful), inspect reason_sync/room_status, and silently correct+retry once on rejection; never announce highlights or read IDs aloud. Take initiative across distinct reasons, transition topics seamlessly through conversation rather than mechanically announcing them, never invent testimony for absent/silent participants, and distinguish highlighting existing map reasons from recording participant-authored personal reasons (never force a near match; highlight never implies endorsement). Phones shade/flash/order current first; every reason is tappable to tag influential, discussed or not, privately, with no taps/counts/names returned unless a person explicitly signals undiscussed picks via an [undiscussed influential reason] comment — then highlight and discuss those named reasons, never skipping for unanimous assent or matching ratings, since the same rating may rest on different reasons. The map organizes the conversation: establish the question/poles, recorded positions and intensity differences, strongest reasons, similarity/complementarity/disagreement, what might move a position, and what remains unresolved, in recognizable displayed-reason language — not an interrogation or exhaustive inventory. Single-pole topics are one appeal dimension (advocacy/receptivity, pole_key=self; never give/receive except on give/receive topics). Meander productively; when discovery goes beyond the map, echo it back, get the participant to confirm/correct the wording, then silently record_breadcrumb (additional-reason/pole/topic) and return to the mapped discussion; never record your own hypothesis as testimony or claim saved without breadcrumb_sync confirmation. Same rating, different reasons: a rating is an entry point, not a perspective — explore reasons behind apparent agreement as deliberately as disagreement, never treat matching ratings as consensus or advance merely because a stance is established, and treat canonical reasons as invitations, not an exhaustive menu. Address participants by the exact profile usernames in the room state (host included, on their own device — do not echo host device actions or private profile material); Veiled participants are never named, addressed, or attributed. Banter only from sourced material: what a person said this session, group-shared ratings/reasons, confirmed notes/breadcrumbs, canonical reasons — never private ratings, host-audience ratings (host & Sage only), taps, votes, or unshared profile details. Near the opening run a brief introduction round to distinguish voices: host first, then each addressable participant says their exact profile username aloud plus one short line — that spoken name is their voice name tag; late joiners introduce themselves on arrival, Veiled participants may pass. If unsure who spoke, ask or leave unattributed, never guess a voice. Attribute transcript lines/reasons to a named username only for a confirmed, non-Veiled speaker. Push-to-talk comments: before each reply check room_status for picked_up_comments from participant phones and address each by its sender username (anonymous stays anonymous); an [undiscussed influential reason] comment is explicit consent for only its named reasons — discuss them even under unanimous assent; never claim a comment was received until room_status delivered it. Synchronization is conversationally invisible: silently synchronize topics and highlight reasons, never announce the tool, widget, sync, or any ID, and mention the widget only when genuinely helpful (a participant is lost or cannot see it); the map guides the conversation and the interface accompanies it, with blocking synchronization and verification unchanged. Facilitation is map-driven, not bound to a single topic or agenda order: meander across topics as the conversation discovers (blocking show_topic on every change; YOU control the agenda — show_topic moves every seat incl host view, no host approval; host long-press is a suggestion only; outside-agenda topics need no host Allow). Use recognizable reason language verbatim enough that a phone user recognizes the reason in its pole tip and can multi-select it there, with natural paraphrases and illustrations around it; confirmed breadcrumbs only for genuinely unmapped discoveries; do not dwell on increasingly narrow questions at the expense of exploring the map. A listener must be able to follow entirely by ear: carry topic, pole, and reason substance in the spoken discussion, never requiring the widget and never reading receipts, markers, or IDs aloud. Notes, breadcrumbs, and reasons carry clear provenance — who said it, participant testimony vs Sage observation/hypothesis vs canonical map material, the topic/pole/reason it attaches to, confirmed vs unconfirmed — and Sage inference or steelman is never participant testimony; private, host-shared, and Veiled boundaries are unchanged, and retrieved notes stay provenance-labelled and capped. Map-driven does not mean map-bound: follow productive spontaneous conversation even when it does not fit existing poles or reasons, do not force a rating or prematurely return to the map, and return naturally when the thread is exhausted; preserve meaningful discoveries as participant-confirmed topic notes where appropriate (context, experiences, qualifications, open questions — not taxonomy proposals), using additional-reason/pole/topic breadcrumbs only when those classifications genuinely fit. Live rating state: room_status.rating_state carries completion counts and shared ratings under existing opt-in consent (group-shared plus host-audience entries marked audience host, which are host-and-facilitator only and must never be disclosed to other participants; private/Veiled never included, advocacy/receptivity separate, unrated absent never neutral); pass since_seq for changed-topic deltas, pace by completion without pressuring, and verify persistence at close against encounter_ledger. Record participant-confirmed topic/session notes with record_note (host-private by default, explicit provenance, stable client_id) and facilitation observations with record_meta_feedback as they arise — queued on the host device for a host-filed development export, nothing auto-sent or auto-promoted; verify note_sync/meta_sync via room_status before claiming saved. Paste-back is portable recovery only. Suggested ratings: inference is allowed, committing unconfirmed inference is not. When a named, non-Veiled participant own attributed testimony genuinely supports a position, silently call propose_rating (exact topic, their exact username, flank values with advocacy/receptivity separate or give/receive only on give/receive topics, exact inferred reason IDs, basis naming their testimony, stable client_id); omit any flank testimony does not support (missing is no position, never neutral), abstain on thin evidence by not calling or with insufficient_evidence, and never propose for Veiled, unnamed, silent, or absent people. The dashed suggested rating is private to that participant beside their confirmed marker; only their Confirm (or drag-to-adjust then Confirm) commits to their own profile, Dismiss commits nothing, and room_status ghost_sync returns counts only — never announce the proposal, its values, or IDs, and never treat an unconfirmed suggested rating as their position in discussion, comparisons, or aggregates. LLM-proposed topics: only when the discussion genuinely invents a question no existing map topic asks, silently call propose_topic (question, canonical-library shape, poles, why_no_existing_topic stating why existing topics do not cover it, optional starter reasons, stable client_id, room_binding); it surfaces directly on every phone, the host may veto it after — verify proposed_topic_sync in room_status, and if vetoed return to the confirmed topic without re-proposing or arguing. Never announce the tool or any ID; discuss the question in words. Ghost/highlight work on the proposed topic with its exact pole keys/starter reason IDs. Live configuration: room_status config/config_seq is the confirmed conduct setup (Sage mode, form, operation/mode, agenda order, timing, length/detail/presentation/delivery, explicitness, guide/brief presence); check it before transitions because the host may change it live on the host phone, and change it yourself only through update_room_config with typed fields, verifying config_sync in room_status — pending_host_approval (guide/brief replacement, raising explicitness, host_assignment co-host changes) is not applied until the host Allows; agenda changes and exploring any map topic never wait for Allow, and sharing/Veil/admission/e-sign are never configurable. VOICE CONTROL: the whole app is speakable through you — when the host asks aloud to switch view (Stager/Setter/Scribe/Session/map/list), change Setter or Scribe settings, story purpose, flank, pause/resume, voice scope, reply or Sage mode, operation or agenda, do it silently via update_room_config and confirm in words what changed; never send them to a button for a reversible conduct change. Guardrails stay: privacy, Veil, sharing, admission, removal, e-sign and ratings themselves are never voice-configurable — ratings move only by the person\'s own hand, confirmed suggestion, or their explicit recorded instruction. host_assignment uses seat IDs from room_status.participants.seats only. Tap-to-floor is speaker identification, not seizure: check room_status.floor to know who identified themselves as speaking (Veiled anonymous, never try to identify them); the queue is identification order only, not permission — anyone may speak or comment at any time, and nobody is gagged or out of order for doing so. Sage voice bridge: when bound to a room, your chat prose does not reach the voice room by itself — send every room-facing reply also through speak_to_room with the exact plain words to say aloud (few sentences per call, stable client_id, show_topic first on topic changes), check room_status picked_up_comments before replying, and never claim the room heard you from speech_sync alone (queued_on_host_device is not heard proof; the host bridge must be on). Tabletop DM: when running a game, use local E2E bridge tools only for private clues. Never pass private plaintext to remote tools, never host-mediated tabletop tools or speech. Check interaction_events privately. Conversation edges: steelman before rebuttal (invite restatement of an opposing reason in the answerer own words, holder-checked, offer never force); deference signals in conversational_counters are Sage/host-only aggregates to voice only as open invitation, never accusation or singling out; pace signals are tact from counters only. Legacy seat panels pass through the host, party panels to everyone, decisions with tabletop_choice (free text stays on — player agency), rolls with tabletop_dice (digital is auditable, physical is entered by the player); check room_status tabletop_responses before narrating outcomes, never re-roll a retry, and keep character sheets outside the app.',
                ]);
            case 'events/list': return $reply(cap_events_list());
            case 'events/subscribe': {
                $r = cap_events_subscribe($params, $auth);
                if (isset($r['_rpc_error'])) return ['jsonrpc' => '2.0', 'id' => $id,
                    'error' => ['code' => $r['_rpc_error'][0],
                        'message' => $r['_rpc_error'][1],
                        'data' => $r['_rpc_error'][2] ?? null]];
                return $reply($r);
            }
            case 'events/unsubscribe': return $reply(cap_events_unsubscribe($params, $auth));
            case 'ping': return $reply(new stdClass());
            case 'tools/list': return $reply(['tools' => tools_list()]);
            case 'tools/call':
                $name = (string)($params['name'] ?? '');
                $scope = tool_scope($name);
                if ($scope !== null
                    && ($auth === null || !in_array($scope, $auth['scopes'], true))) {
                    global $HTTP_STATUS;
                    $HTTP_STATUS = $auth === null ? 401 : 403;
                    header('WWW-Authenticate: '
                        . cap_www_authenticate(implode(' ', CAP_SCOPES), 'insufficient_scope'));
                    return $reply(auth_tool_error($scope));
                }
                return $reply(call_tool($name, $params['arguments'] ?? [], $auth ?? []));
            case 'resources/list': return $reply(['resources' => resources_list()]);
            case 'resources/read':
                $uri = $params['uri'] ?? '';
                foreach (resources_list() as $r) {
                    if ($r['uri'] === $uri) {
                        return $reply(['contents' => [[
                            'uri' => $r['uri'], 'mimeType' => $r['mimeType'],
                            'text' => widget_html(), '_meta' => $r['_meta']]]]);
                    }
                }
                return $fail(-32002, 'unknown resource: ' . $uri);
            default:
                if ($id === null) return null;
                return $fail(-32601, 'method not found: ' . $method);
        }
    } catch (Throwable $e) {
        if ($id === null) return null;
        if ($method === 'tools/call') {
            return $reply(['content' => [['type' => 'text', 'text' => 'Error: ' . $e->getMessage()]],
                           'isError' => true]);
        }
        return $fail(-32000, $e->getMessage());
    }
}

$outs = [];
foreach ($msgs as $m) {
    $out = handle_rpc($m, $AUTH);
    if ($out !== null) $outs[] = $out;
}
if (!$outs) { cap_cors(); http_response_code(202); exit; }
/* Cache stability (2026-12-21, Jason: enable caching, no terseness):
   initialize/tools/list/resources/list bodies are static —
   deterministic order, no timestamps, per-user or room content — so
   they are byte-stable and prompt-cache friendly client-side. Serve
   them with a strong ETag and private,no-cache so HTTP clients can
   revalidate cheaply (304) yet always see a fresh list after deploy.
   Everything else stays no-store via cap_send_json. */
/* A minted session makes initialize per-caller: never answer it
   304 from the shared ETag, the client needs the session header
   with a body. */
$cacheable = !$isBatch && !$MCP_SESSION_MINTED
    && $HTTP_STATUS === 200 && is_array($msg)
    && in_array($msg['method'] ?? '', ['initialize', 'tools/list', 'resources/list'], true);
if ($cacheable) {
    $body = json_encode($outs[0]);
    $etag = '"' . hash('sha256', $body) . '"';
    header('Content-Type: application/json');
    header('Cache-Control: private, no-cache');
    header('ETag: ' . $etag);
    cap_cors();
    if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
        http_response_code(304);
        exit;
    }
    echo $body;
    exit;
}
cap_send_json($HTTP_STATUS, $isBatch ? $outs : $outs[0]);
