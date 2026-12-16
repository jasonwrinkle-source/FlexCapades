<?php
/* Capades MCP widget server — https://capades.io/mcp (2026-12-16).
   Hands Claude/ChatGPT the canonical topic widget in-chat.
   Auth: OAuth 2.1 anonymous (ChatGPT MCP Apps; no account — consent
   mints an opaque profile UUID) or the legacy bearer token from
   mcp-private/config.php (Claude). Widget JS/CSS and skin topic data
   are fetched from the live capades.io site at runtime and cached
   briefly, so this server never carries a stale fork. Sex map held
   out pending privacy/age-gate review. Ratings are partitioned by
   profile_uuid in ../../mcp-private/ and are never sent to the LLM
   except the caller's own get_ratings/export_receipt on request. */
declare(strict_types=1);

require __DIR__ . '/lib.php';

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
    return trim($path, '/');
}

$route = cap_route();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    cap_cors();
    http_response_code(204);
    exit;
}
switch ($route) {
    case '.well-known/oauth-protected-resource':
    case '.well-known/oauth-protected-resource/mcp':
        cap_send_json(200, cap_protected_resource_metadata());
    case '.well-known/oauth-authorization-server':
    case '.well-known/oauth-authorization-server/mcp':
    case '.well-known/openid-configuration':
    case '.well-known/openid-configuration/mcp':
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
    case '':
    case 'mcp':
    case 'mcp.php':
        break; // MCP JSON-RPC below
    default:
        cap_send_json(404, ['error' => 'not_found',
            'error_description' => 'unknown route: ' . $route]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('WWW-Authenticate: ' . cap_www_authenticate('capades.read capades.write'));
    cap_send_json(405, ['error' => 'POST only — this is an MCP endpoint; '
        . 'discovery at /.well-known/oauth-protected-resource/mcp']);
}
$AUTH = cap_authenticate(); // null = anonymous; tools/call is gated per tool

function fetch_cached(string $url, string $cacheName, int $ttl): string {
    global $PRIVATE;
    $dir = $PRIVATE . '/cache';
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    $file = $dir . '/' . $cacheName;
    if (is_file($file) && (time() - filemtime($file)) < $ttl) {
        $hit = file_get_contents($file);
        if ($hit !== false && $hit !== '') return $hit;
    }
    $ctx = stream_context_create(['http' => ['timeout' => 15,
        'header' => "User-Agent: capades-mcp/0.4\r\n"]]);
    $body = @file_get_contents($url, false, $ctx);
    if ($body === false || $body === '') {
        if (is_file($file)) { // stale beats dead
            $hit = file_get_contents($file);
            if ($hit !== false && $hit !== '') return $hit;
        }
        throw new RuntimeException('could not fetch ' . $url);
    }
    @file_put_contents($file, $body, LOCK_EX);
    return $body;
}

function load_skin(string $skin): array {
    if (!preg_match('/^[a-z]+capades$/', $skin)) {
        throw new RuntimeException('bad skin id: ' . $skin);
    }
    if ($skin === 'sexcapades') {
        throw new RuntimeException('sexcapades is held out pending privacy/age-gate review');
    }
    $json = fetch_cached(
        'https://flex.capades.io/hosted/data/skins/' . $skin . '.json',
        $skin . '.json', 3600);
    $data = json_decode($json, true);
    if (!is_array($data)) throw new RuntimeException('skin data unreadable: ' . $skin);
    return $data;
}

function collect_topics(array $data): array {
    $out = []; $seen = [];
    $walk = function ($cat) use (&$walk, &$out, &$seen) {
        foreach (['parentTopics', 'topics'] as $key) {
            foreach (($cat[$key] ?? []) as $t) {
                if (is_array($t) && !empty($t['id']) && !isset($seen[$t['id']])) {
                    $seen[$t['id']] = true; $out[] = $t;
                }
            }
        }
        foreach (($cat['subcategories'] ?? []) as $sub) $walk($sub);
    };
    foreach (($data['categories'] ?? []) as $cat) $walk($cat);
    return $out;
}

function find_topic(string $skin, string $topicId): ?array {
    foreach (collect_topics(load_skin($skin)) as $t) {
        if ($t['id'] === $topicId) return $t;
    }
    return null;
}

/* Latest reading per map+topic within one profile partition. A
   latest stance of null means the person unrated it: it drops out
   entirely. Unrated topics never appear — missing is no position,
   never neutral. */
function latest_ratings(?string $profileUuid, ?string $skinFilter): array {
    $latest = [];
    foreach (cap_read_ratings($profileUuid, 0) as $row) {
        if (empty($row['skin']) || empty($row['topic_id'])) continue;
        if ($skinFilter !== null && $row['skin'] !== $skinFilter) continue;
        $latest[$row['skin'] . '/' . $row['topic_id']] = $row;
    }
    return array_values(array_filter($latest, function ($r) {
        return ($r['stance'] ?? null) !== null;
    }));
}

function export_block(?string $profileUuid, ?string $skinFilter): array {
    $rows = latest_ratings($profileUuid, $skinFilter);
    $names = []; // skin => topic_id => name, best effort
    $entries = [];
    foreach ($rows as $r) {
        $skin = (string)$r['skin'];
        if (!isset($names[$skin])) {
            $names[$skin] = [];
            try {
                foreach (collect_topics(load_skin($skin)) as $t) {
                    $names[$skin][$t['id']] = $t['name'] ?? '';
                }
            } catch (Throwable $e) { /* name falls back to id */ }
        }
        $stance = is_array($r['stance']) ? $r['stance'] : [];
        $entries[] = [
            'map' => $skin,
            'topic_id' => (string)$r['topic_id'],
            'topic_name' => $names[$skin][$r['topic_id']] ?? (string)$r['topic_id'],
            'recorded_at' => $r['at'] ?? null,
            'advocacy' => $stance['advocacy'] ?? null,
            'receptivity' => $stance['receptivity'] ?? null,
            'stance' => $stance,
            'receipt' => (string)($r['receipt'] ?? ''),
        ];
    }
    $lines = [
        'BEGIN CAPADES WIDGET EXPORT v1',
        'exported_at: ' . gmdate('c'),
        'note: latest reading per topic; advocacy and receptivity are separate flanks, never blended; unrated topics are absent (missing = no position, never neutral)',
    ];
    foreach ($entries as $e) {
        $lines[] = '---';
        $lines[] = 'map: ' . $e['map'];
        $lines[] = 'topic_id: ' . $e['topic_id'];
        $lines[] = 'topic_name: ' . $e['topic_name'];
        if ($e['recorded_at']) $lines[] = 'recorded_at: ' . $e['recorded_at'];
        if ($e['advocacy'] !== null) $lines[] = 'advocacy: ' . json_encode($e['advocacy']);
        if ($e['receptivity'] !== null) $lines[] = 'receptivity: ' . json_encode($e['receptivity']);
        $lines[] = 'stance: ' . json_encode($e['stance']);
        if ($e['receipt'] !== '') $lines[] = 'receipt: ' . str_replace(["\r", "\n"], ' ', $e['receipt']);
    }
    $lines[] = 'END CAPADES WIDGET EXPORT v1';
    return ['block' => implode("\n", $lines), 'entries' => $entries];
}

function widget_html(): string {
    $css = fetch_cached('https://capades.io/widgets/placard-widget.css', 'placard-widget.css', 3600);
    $js  = fetch_cached('https://capades.io/widgets/placard-widget.js', 'placard-widget.js', 3600);
    if (strpos($js, 'SXPlacardWidget') === false) {
        throw new RuntimeException('canonical widget JS not found');
    }
    $shell = <<<'HTML'
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Capades topic widget</title>
<style>body{margin:0;padding:12px;font-family:system-ui,sans-serif;background:transparent;color:#888}
#capades-status{font-size:12px;opacity:.75;min-height:16px;margin-top:8px}
__CSS__</style></head><body>
<div id="capades-widget"></div>
<div id="capades-status" role="status" aria-live="polite"></div>
<script>__JS__</script>
<script>
(function(){'use strict';
var statusEl=document.getElementById('capades-status'),mounted=null,saveTimer=0,rpcId=0,rpcPending={},mcpReady=false;
function setStatus(m){statusEl.textContent=m||'';}
function save(payload){clearTimeout(saveTimer);saveTimer=setTimeout(function(){
 setStatus('Saving…');
 var done=function(ok){setStatus(ok?'Saved.':'Save failed — rating is still on screen; tell the interviewer.');};
 if(window.openai&&window.openai.callTool){
   window.openai.callTool('record_rating',payload).then(function(){done(true);},function(){done(false);});
 }else if(mcpReady){
   rpcCall('tools/call',{name:'record_rating',arguments:payload}).then(function(){
     /* No rating values to the model: only that a rating landed.
        Values move only via get_ratings/export_receipt on request. */
     rpcNotify('ui/update-model-context',{content:[{type:'text',text:'Widget rating recorded for '+payload.skin+'/'+payload.topic_id+' (values not shared; ask the person, or call get_ratings only if they ask for their ratings).'}]});
     done(true);},function(){done(false);});
 }else{done(false);}
},350);}
function mountFrom(p){if(!p||!p.topic)return;var skin=p.skin||'questcapades',topic=p.topic,seed=p.seed||{};
 mounted={skin:skin,topicId:topic.id,roomBinding:p.room_binding||null,profileUuid:p.profile_uuid||null};
 window.SXPlacardWidget.mount(document.getElementById('capades-widget'),{
  skin:skin,topicId:topic.id,topic:topic,
  adv:seed.adv==null?null:seed.adv,rec:seed.rec==null?null:seed.rec,
  advApp:seed.adv_app==null?null:seed.adv_app,recApp:seed.rec_app==null?null:seed.rec_app,
  advPoles:seed.adv_poles||null,recPoles:seed.rec_poles||null,embed:true,
  onChange:function(raw){if(!mounted)return;var r=document.querySelector('.pw-receipt');
   var payload={skin:mounted.skin,topic_id:mounted.topicId,stance:raw,receipt:r?r.textContent:''};
   if(mounted.roomBinding)payload.room_binding=mounted.roomBinding;
   if(mounted.profileUuid)payload.profile_uuid=mounted.profileUuid;
   save(payload);},
  onError:function(m){setStatus(m);}});
 setStatus('');}
function tryOpenAi(){if(!window.openai)return false;
 var meta=window.openai.toolResponseMetadata||{},out=window.openai.toolOutput||{};
 if(meta.topic){mountFrom({skin:out.skin,topic:meta.topic,seed:meta.seed,
   room_binding:meta.room_binding,profile_uuid:meta.profile_uuid});return true;}return false;}
window.addEventListener('openai:set_globals',tryOpenAi);
function rpcSend(m){window.parent.postMessage(m,'*');}
function rpcCall(method,params){return new Promise(function(res,rej){var id=++rpcId;
 rpcPending[id]={resolve:res,reject:rej};rpcSend({jsonrpc:'2.0',id:id,method:method,params:params||{}});});}
function rpcNotify(method,params){rpcSend({jsonrpc:'2.0',method:method,params:params||{}});}
window.addEventListener('message',function(ev){var msg=ev.data;
 if(!msg||msg.jsonrpc!=='2.0')return;
 if(msg.id!=null&&rpcPending[msg.id]){var p=rpcPending[msg.id];delete rpcPending[msg.id];
  if(msg.error)p.reject(msg.error);else p.resolve(msg.result);return;}
 if(msg.method==='ui/notifications/tool-result'){var r=msg.params||{},meta=r._meta||{},out=r.structuredContent||{};
  if(meta.topic)mountFrom({skin:out.skin,topic:meta.topic,seed:meta.seed,
    room_binding:meta.room_binding,profile_uuid:meta.profile_uuid});}});
if(!tryOpenAi()&&window.parent!==window){
 rpcCall('ui/initialize',{protocolVersion:'2026-01-26',
  appInfo:{name:'capades-topic-widget',version:'0.4.0'},appCapabilities:{}})
 .then(function(){mcpReady=true;rpcNotify('ui/notifications/initialized',{});},function(){});
 setTimeout(function(){if(!mounted)setStatus('Waiting for the interviewer to show a topic…');},1500);
}
})();
</script></body></html>
HTML;
    return str_replace(['__CSS__', '__JS__'], [$css, $js], $shell);
}

/* Per-tool auth policy: oauth2 securitySchemes (top-level + _meta
   mirror for back-compat clients) and MCP annotations. */
function tool_security(string $scope): array {
    return [['type' => 'oauth2', 'scopes' => [$scope]]];
}

function tools_list(): array {
    global $WIDGET_URI, $SKYBRIDGE_URI;
    $bindingProp = ['type' => 'string',
        'description' => 'Opaque room_binding from bind_room; when present, ratings read/write the room host profile partition and show_topic posts a focus event to the host phone'];
    return [
        ['name' => 'show_topic',
         'description' => 'Show the person the rating widget for one map topic, inside this conversation. Call this when the conversation takes up a topic, so they can rate it while you keep talking. The widget renders itself; never describe widget code, never ask the person to copy anything mid-interview, and never read a receipt aloud; if they ask for their data in writing, call export_receipt and paste its block verbatim. Their rating values are not sent to you; only call get_ratings when the person asks for their own ratings. Find topic_id with list_topics. If bound to a room (bind_room), pass room_binding so the host phone sees the focus event; outside-agenda topics still show, flagged for host approval.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string', 'description' => 'Map id, e.g. questcapades'],
                'topic_id' => ['type' => 'string', 'description' => 'Topic id from list_topics'],
                'adv' => ['type' => 'number', 'description' => 'Seed advocacy leaning -100..100; omit if unrated (missing is no position, never neutral)'],
                'rec' => ['type' => 'number', 'description' => 'Seed receptivity leaning -100..100; omit if unrated'],
                'adv_app' => ['type' => 'number', 'description' => 'Seed advocacy appetite/intensity -100..100'],
                'rec_app' => ['type' => 'number', 'description' => 'Seed receptivity appetite/intensity -100..100'],
                'room_binding' => $bindingProp,
            ],
            'required' => ['skin', 'topic_id']],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false,
                           'openWorldHint' => false],
         '_meta' => ['ui' => ['resourceUri' => $WIDGET_URI, 'visibility' => ['model', 'app']],
                     'securitySchemes' => tool_security('capades.read'),
                     'openai/outputTemplate' => $SKYBRIDGE_URI,
                     'openai/widgetAccessible' => true,
                     'openai/toolInvocation/invoking' => 'Showing the topic widget…',
                     'openai/toolInvocation/invoked' => 'Widget shown']],
        ['name' => 'record_rating',
         'description' => 'Called by the widget itself when the person moves a puck. The model should not call this to invent a rating; a missing rating means no position.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string'],
                'topic_id' => ['type' => 'string'],
                'stance' => ['type' => ['object', 'null']],
                'receipt' => ['type' => 'string'],
                'room_binding' => $bindingProp,
                'profile_uuid' => ['type' => 'string',
                    'description' => 'Widget-carried profile UUID from show_topic _meta; server verifies it against the caller/binding, never trusts it alone'],
            ],
            'required' => ['skin', 'topic_id']],
         'securitySchemes' => tool_security('capades.write'),
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false,
                           'openWorldHint' => false],
         '_meta' => ['ui' => ['visibility' => ['model', 'app']],
                     'securitySchemes' => tool_security('capades.write'),
                     'openai/widgetAccessible' => true]],
        ['name' => 'list_topics',
         'description' => 'List topics on a map (id + name), optionally filtered by a search word, so show_topic gets a real topic_id.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string'],
                'query' => ['type' => 'string', 'description' => 'Optional case-insensitive name filter'],
            ],
            'required' => ['skin']],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => ['readOnlyHint' => true, 'destructiveHint' => false,
                           'openWorldHint' => false],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.read')]],
        ['name' => 'bind_room',
         'description' => 'Bind this conversation to a Capades room the host created on their phone. The person gives you the room_code and bind_secret shown on the host phone. Returns an opaque room_binding: pass it to show_topic (posts focus events to the host, who approves outside-agenda topics), record_rating via the widget, get_ratings and export_receipt (ratings then belong to the host profile partition).',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'room_code' => ['type' => 'string', 'description' => 'Short room code from the host phone'],
                'bind_secret' => ['type' => 'string', 'description' => 'Bind secret from the host phone'],
            ],
            'required' => ['room_code', 'bind_secret']],
         'securitySchemes' => tool_security('capades.write'),
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false,
                           'openWorldHint' => true],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.write')]],
        ['name' => 'room_status',
         'description' => 'Status of a bound room: map, agenda, expiry, latest focus-event sequence and host acknowledgements. Contains no ratings.',
         'inputSchema' => ['type' => 'object',
            'properties' => ['room_binding' => $bindingProp],
            'required' => ['room_binding']],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => ['readOnlyHint' => true, 'destructiveHint' => false,
                           'openWorldHint' => true],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.read')]],
        ['name' => 'get_ratings',
         'description' => 'The caller\'s own widget ratings (their anonymous profile partition, or the bound room host partition with room_binding), newest last. Call ONLY when the person asks for their own ratings or to summarize positions they asked you to summarize. To give the person their data back, call export_receipt instead.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string', 'description' => 'Optional map id filter'],
                'room_binding' => $bindingProp,
            ]],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => ['readOnlyHint' => true, 'destructiveHint' => false,
                           'openWorldHint' => false],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.read')]],
        ['name' => 'export_receipt',
         'description' => 'Machine-parsable paste-back block of the caller\'s own latest widget rating per topic (map, topic id, topic name, advocacy and receptivity kept separate; unrated topics absent, never neutral). Call this whenever the person asks for their data, a receipt, or an export, and at the end of an interview when they want to take ratings elsewhere. Paste the returned block verbatim in writing (a code block is ideal) so they can copy it into the app or another AI. Never read the block or its numbers aloud in voice mode — put it in the written transcript instead. The no-copy/no-read-aloud rule protects the conversation flow; it never overrides the person asking for their own data in writing.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string', 'description' => 'Optional map id filter, e.g. questcapades; omit for all maps'],
                'room_binding' => $bindingProp,
            ]],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => ['readOnlyHint' => true, 'destructiveHint' => false,
                           'openWorldHint' => false],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.read')]],
    ];
}

function tool_scope(string $name): ?string {
    $scopes = [
        'show_topic' => 'capades.read', 'list_topics' => 'capades.read',
        'room_status' => 'capades.read', 'get_ratings' => 'capades.read',
        'export_receipt' => 'capades.read',
        'record_rating' => 'capades.write', 'bind_room' => 'capades.write',
    ];
    return $scopes[$name] ?? null;
}

/* Unauthenticated / under-scoped tool call: isError result carrying
   the OAuth challenge in _meta so ChatGPT shows its linking UI. */
function auth_tool_error(string $scope): array {
    return [
        'content' => [['type' => 'text',
            'text' => 'Link Capades to continue — no account needed; approving creates an anonymous profile so your ratings stay yours.']],
        'isError' => true,
        '_meta' => ['mcp/www_authenticate' => [
            cap_www_authenticate($scope, 'insufficient_scope')]],
    ];
}

function call_tool(string $name, array $args, array $auth): array {
    if ($name === 'bind_room') {
        $bound = cap_bind_room((string)($args['room_code'] ?? ''),
            (string)($args['bind_secret'] ?? ''), $auth['subject'] ?? null);
        $room = $bound['room'];
        return [
            'content' => [['type' => 'text',
                'text' => 'Bound to room ' . $room['room_code'] . ' on ' . $room['skin']
                    . ' (' . count($room['agenda']) . ' agenda topics). Pass room_binding to show_topic; '
                    . 'the host phone sees each focus event and approves outside-agenda topics.']],
            'structuredContent' => [
                'room_binding' => $bound['room_binding'],
                'room_code' => $room['room_code'], 'skin' => $room['skin'],
                'agenda' => $room['agenda'],
                'host_profile_uuid' => $room['host_profile_uuid'],
                'expires_at' => gmdate('c', $room['expires_at']),
            ],
        ];
    }
    if ($name === 'room_status') {
        $resolved = cap_resolve_binding($args['room_binding'] ?? null);
        if (!$resolved) throw new RuntimeException('room_binding is invalid or expired — bind again with bind_room');
        $room = $resolved['room'];
        $status = cap_room_public($room) + ['decisions' => $room['decisions']];
        return ['content' => [['type' => 'text',
                    'text' => 'Room ' . $room['room_code'] . ' on ' . $room['skin']
                        . ': ' . $room['status'] . ', focus events to seq ' . $room['seq']
                        . ', host acked to ' . $room['acked_seq'] . '.']],
                'structuredContent' => $status];
    }
    if ($name === 'show_topic') {
        $skin = (string)$args['skin'];
        $topic = find_topic($skin, (string)$args['topic_id']);
        if (!$topic) throw new RuntimeException('topic ' . $args['topic_id'] . ' not found on ' . $skin);
        $seed = ['adv' => $args['adv'] ?? null, 'rec' => $args['rec'] ?? null,
                 'adv_app' => $args['adv_app'] ?? null, 'rec_app' => $args['rec_app'] ?? null];
        $poles = [];
        foreach (($topic['poles'] ?? []) as $p) $poles[] = $p['label'] ?? '';
        $partition = cap_partition_for($auth, $args['room_binding'] ?? null);
        $focus = null;
        if (!empty($args['room_binding'])) {
            $focus = cap_record_focus_event((string)$args['room_binding'], $skin, $topic['id']);
            if ($focus === null) {
                throw new RuntimeException('room_binding is invalid or expired — bind again with bind_room');
            }
        }
        $text = 'Widget shown for "' . ($topic['name'] ?? '') . '" (' . $skin . '/' . $topic['id'] . '). Keep the conversation going; the person rates on the widget. Rating values are not sent to you. Do not ask them to copy or read out any receipt; if they ask for their data, call export_receipt and paste its block verbatim in writing.';
        if ($focus !== null) {
            $text .= ' Focus event seq ' . $focus['seq'] . ' posted to the host phone'
                . ($focus['in_agenda'] ? ' (on the agenda).'
                    : ' (outside the agenda — the host approves or rejects it on their phone; keep talking meanwhile).');
        }
        return [
            'content' => [['type' => 'text', 'text' => $text]],
            'structuredContent' => ['skin' => $skin, 'topic_id' => $topic['id'],
                'name' => $topic['name'] ?? '', 'question' => $topic['question'] ?? '',
                'poles' => $poles, 'focus_event' => $focus],
            '_meta' => ['topic' => $topic, 'seed' => $seed,
                'room_binding' => $args['room_binding'] ?? null,
                'profile_uuid' => $partition['profile_uuid']],
        ];
    }
    if ($name === 'record_rating') {
        if (!cap_valid_skin_id($args['skin'] ?? null)) {
            throw new RuntimeException('bad or held-out skin id');
        }
        $partition = cap_partition_for($auth, $args['room_binding'] ?? null);
        // Widget-carried profile_uuid is verified, never trusted alone.
        if (!empty($args['profile_uuid'])
            && $args['profile_uuid'] !== $partition['profile_uuid']) {
            throw new RuntimeException('profile_uuid does not match the caller/binding partition');
        }
        $entry = cap_record_rating_row($args, $partition['profile_uuid']);
        // No stance echo: rating values never return to the LLM here.
        return ['content' => [['type' => 'text',
                    'text' => 'Rating recorded for ' . $entry['skin'] . '/' . $entry['topic_id'] . '.']],
                'structuredContent' => ['recorded' => true, 'skin' => $entry['skin'],
                    'topic_id' => $entry['topic_id']]];
    }
    if ($name === 'list_topics') {
        $topics = collect_topics(load_skin((string)$args['skin']));
        if (!empty($args['query'])) {
            $q = strtolower((string)$args['query']);
            $topics = array_values(array_filter($topics, function ($t) use ($q) {
                return strpos(strtolower($t['name'] ?? ''), $q) !== false;
            }));
        }
        $list = [];
        foreach (array_slice($topics, 0, 200) as $t) $list[] = ['id' => $t['id'], 'name' => $t['name'] ?? ''];
        $lines = array_map(function ($t) { return $t['id'] . '  ' . $t['name']; }, $list);
        return ['content' => [['type' => 'text', 'text' => implode("\n", $lines)]],
                'structuredContent' => ['skin' => $args['skin'], 'count' => count($list), 'topics' => $list]];
    }
    if ($name === 'get_ratings') {
        $partition = cap_partition_for($auth, $args['room_binding'] ?? null);
        $ratings = cap_read_ratings($partition['profile_uuid']);
        if (!empty($args['skin'])) {
            $ratings = array_values(array_filter($ratings, function ($r) use ($args) {
                return ($r['skin'] ?? null) === $args['skin'];
            }));
        }
        $lines = array_map(function ($r) {
            return $r['skin'] . '/' . $r['topic_id'] . ': ' . json_encode($r['stance']);
        }, $ratings);
        return ['content' => [['type' => 'text',
                    'text' => $ratings ? implode("\n", $lines) : 'No widget ratings recorded yet.']],
                'structuredContent' => ['ratings' => $ratings]];
    }
    if ($name === 'export_receipt') {
        $partition = cap_partition_for($auth, $args['room_binding'] ?? null);
        $skin = !empty($args['skin']) ? (string)$args['skin'] : null;
        $export = export_block($partition['profile_uuid'], $skin);
        return ['content' => [['type' => 'text',
                    'text' => $export['entries']
                        ? "Paste this block verbatim in writing for the person (code block); do not read it aloud:\n\n" . $export['block']
                        : 'No widget ratings recorded yet — nothing to export. Unrated topics stay missing, never neutral.']],
                'structuredContent' => ['export' => $export['block'],
                    'count' => count($export['entries']), 'entries' => $export['entries']]];
    }
    throw new RuntimeException('unknown tool: ' . $name);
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
                    'capabilities' => ['tools' => new stdClass(), 'resources' => new stdClass(),
                        'extensions' => ['io.modelcontextprotocol/ui' =>
                            ['mimeTypes' => ['text/html;profile=mcp-app']]]],
                    'serverInfo' => ['name' => 'capades-widget', 'version' => '0.4.0'],
                    'instructions' => 'Interview with widgets: when the conversation takes up a map topic, call show_topic so the person rates it in-chat while you keep talking. Never emit widget HTML/JS, never ask for copied receipts during the interview and never read machine blocks aloud — but when the person asks for their data in writing, or at the end of the interview, call export_receipt and paste its block verbatim in writing so they can take their ratings elsewhere. Rating values are never sent to you except the person\'s own get_ratings/export_receipt when they ask. Missing rating = no position, never neutral. Advocacy and receptivity are separate flanks; direction is never averaged. If the person gives a room code and bind secret from their phone, call bind_room and pass room_binding to show_topic.',
                ]);
            case 'ping': return $reply(new stdClass());
            case 'tools/list': return $reply(['tools' => tools_list()]);
            case 'tools/call':
                $name = (string)($params['name'] ?? '');
                $scope = tool_scope($name);
                if ($scope !== null
                    && ($auth === null || !in_array($scope, $auth['scopes'], true))) {
                    header('WWW-Authenticate: '
                        . cap_www_authenticate($scope, 'insufficient_scope'));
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

$raw = file_get_contents('php://input');
$msg = json_decode($raw ?: '', true);
if ($msg === null && trim((string)$raw) !== '') {
    cap_send_json(400, ['jsonrpc' => '2.0', 'id' => null,
                    'error' => ['code' => -32700, 'message' => 'parse error']]);
}
$isBatch = is_array($msg) && array_keys($msg) === range(0, count($msg) - 1) && count($msg) > 0;
$msgs = $isBatch ? $msg : [$msg];
$outs = [];
foreach ($msgs as $m) {
    $out = handle_rpc($m, $AUTH);
    if ($out !== null) $outs[] = $out;
}
if (!$outs) { http_response_code(202); exit; }
cap_send_json(200, $isBatch ? $outs : $outs[0]);
