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
    $ctx = stream_context_create(['http' => ['timeout' => 5,
        'header' => "User-Agent: capades-mcp/0.4.1\r\n"]]);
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

/* Local-first reads: on Hostinger this file lives in
   public_html/mcp/, beside public_html/widgets/ and
   public_html/hosted/ — the canonical widget and skin JSON are
   already on disk, so resources/read and show_topic need no
   self-fetch over the network (a cold-cache self-fetch was a
   needless latency/timeout risk in ChatGPT). Network fetch with
   cache remains only as a fallback for other layouts. */
function read_local_or_cached(array $localPaths, string $url,
                              string $cacheName, int $ttl): string {
    foreach ($localPaths as $path) {
        if (is_file($path)) {
            $hit = file_get_contents($path);
            if ($hit !== false && $hit !== '') return $hit;
        }
    }
    return fetch_cached($url, $cacheName, $ttl);
}

function load_skin(string $skin): array {
    if (!preg_match('/^[a-z]+capades$/', $skin)) {
        throw new RuntimeException('bad skin id: ' . $skin);
    }
    $json = read_local_or_cached(
        [__DIR__ . '/../hosted/data/skins/' . $skin . '.json'],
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

function export_block(?string $profileUuid, ?string $skinFilter,
        bool $includeAdult = false): array {
    $rows = latest_ratings($profileUuid, $skinFilter);
    if (!$includeAdult) {
        // Sex readings never leave through an unbound/solo export,
        // even mixed into an all-maps export.
        $rows = array_values(array_filter($rows, function ($r) {
            return !cap_is_adult_skin($r['skin'] ?? null);
        }));
    }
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
    $css = read_local_or_cached([__DIR__ . '/../widgets/placard-widget.css'],
        'https://capades.io/widgets/placard-widget.css', 'placard-widget.css', 3600);
    $js  = read_local_or_cached([__DIR__ . '/../widgets/placard-widget.js'],
        'https://capades.io/widgets/placard-widget.js', 'placard-widget.js', 3600);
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
<div id="capades-status" role="status" aria-live="polite">Loading the Capades widget…</div>
<script>__JS__</script>
<script>
(function(){'use strict';
var statusEl=document.getElementById('capades-status'),mounted=null,saveTimer=0,rpcId=0,rpcPending={},mcpReady=false;
function setStatus(m){statusEl.textContent=m||'';reportHeight();}
function reportHeight(){var h=Math.max(document.body?document.body.scrollHeight:0,48);
 try{if(window.openai&&window.openai.notifyIntrinsicHeight)window.openai.notifyIntrinsicHeight(h);}catch(e){}
 if(mcpReady)rpcNotify('ui/notifications/size-changed',{width:document.body?document.body.scrollWidth:0,height:h});}
function showError(m){if(mounted)return;setStatus(m);}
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
 setStatus('');setTimeout(reportHeight,50);setTimeout(reportHeight,350);}
function tryOpenAi(){if(!window.openai)return false;
 var meta=window.openai.toolResponseMetadata||{},out=window.openai.toolOutput||{};
 if(meta.topic){mountFrom({skin:out.skin,topic:meta.topic,seed:meta.seed,
   room_binding:meta.room_binding,profile_uuid:meta.profile_uuid});return true;}
 var err=meta.error||out.error;
 if(err){showError(String(err));return true;}return false;}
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
    room_binding:meta.room_binding,profile_uuid:meta.profile_uuid});
  else if(meta.error||out.error)showError(String(meta.error||out.error));}});
reportHeight();
if(!tryOpenAi()&&window.parent!==window){
 rpcCall('ui/initialize',{protocolVersion:'2026-01-26',
  appInfo:{name:'capades-topic-widget',version:'0.4.2'},appCapabilities:{}})
 .then(function(){mcpReady=true;rpcNotify('ui/notifications/initialized',{});reportHeight();},function(){});
}
/* Host globals can hydrate after this script runs (and a missed
   set_globals event must not leave a blank iframe the host then
   reports as "app timed out"): poll briefly, then say plainly
   what happened instead of hanging empty. */
var pollTries=0,pollTimer=setInterval(function(){
 pollTries++;
 if(mounted||tryOpenAi()){clearInterval(pollTimer);return;}
 if(pollTries===24)setStatus('Still waiting for a topic from the interviewer…');
 if(pollTries>=40){clearInterval(pollTimer);
  if(!mounted)setStatus('No topic arrived for this widget. The interviewer may have hit an age-gated or unknown topic — ask them to show another topic, or tap Try again.');}
},250);
})();
</script></body></html>
HTML;
    return str_replace(['__CSS__', '__JS__'], [$css, $js], $shell);
}

/* Validate discussed-reason refs against the topic's recorded
   reasonList. Exact IDs only; pole must match the reason's pole;
   flank/state are closed vocabularies. Returns normalized refs
   (reason_id/pole_key/flank/state) or throws — an unknown reason
   rejects the whole highlight, never a partial guess. */
function normalize_reason_refs(array $topic, $rawReasons, string $mode): array {
    if (!is_array($rawReasons)) {
        throw new RuntimeException('reasons must be an array of {reason_id, pole_key, flank, state}');
    }
    if (count($rawReasons) > 24) {
        throw new RuntimeException('highlight at most 24 reasons at once');
    }
    if ($mode !== 'clear' && count($rawReasons) === 0) {
        throw new RuntimeException('highlight_reasons needs at least one reason unless mode=clear');
    }
    $byId = [];
    foreach (($topic['research'] ?? []) as $poleKey => $entry) {
        foreach (($entry['reasonList'] ?? []) as $reason) {
            if (!empty($reason['id'])) $byId[(string)$reason['id']] = (string)$poleKey;
        }
    }
    if (!$byId) throw new RuntimeException('topic has no recorded reasons to highlight');
    $out = []; $seen = [];
    foreach ($rawReasons as $raw) {
        if (!is_array($raw)) throw new RuntimeException('each reason must be an object');
        $reasonId = (string)($raw['reason_id'] ?? $raw['reasonId'] ?? $raw['id'] ?? '');
        $poleKey = (string)($raw['pole_key'] ?? $raw['poleKey'] ?? $raw['pole'] ?? '');
        if ($poleKey === 'this-appeals') $poleKey = 'self'; // appendix alias; canonical stored key is self
        $flank = strtolower((string)($raw['flank'] ?? 'advocacy'));
        $state = strtolower((string)($raw['state'] ?? 'discussed'));
        if (!isset($byId[$reasonId])) {
            throw new RuntimeException('unknown reason_id for this topic: ' . $reasonId . '; silently re-check the appendix exact ID/pole_key and retry once, do not announce it');
        }
        if ($poleKey !== '' && $poleKey !== $byId[$reasonId]) {
            throw new RuntimeException('pole_key mismatch for reason_id ' . $reasonId . ': expected pole_key=' . $byId[$reasonId] . '; silently correct and retry highlight_reasons once, do not announce it');
        }
        if (!in_array($flank, ['advocacy', 'receptivity', 'give', 'receive'], true)) {
            throw new RuntimeException('flank must be advocacy, receptivity, give, or receive');
        }
        if (!in_array($state, ['discussed', 'prompted'], true)) {
            throw new RuntimeException('state must be discussed or prompted');
        }
        $key = $reasonId . '|' . $flank;
        if (isset($seen[$key])) continue;
        $seen[$key] = true;
        $out[] = ['reason_id' => $reasonId, 'pole_key' => $byId[$reasonId],
                  'flank' => $flank, 'state' => $state];
    }
    return $out;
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
         'description' => 'Show the person the rating widget for one map topic, inside this conversation. MANDATORY TOPIC-WIDGET SYNCHRONIZATION: before generating any response that introduces, advances to, skips to, meanders to, or returns to a different topic, first resolve its exact ID, execute show_topic with skin, topic_id and the existing room_binding, inspect structuredContent.room_sync, and only then introduce/discuss it. Session opening, a participant saying next/skip/move on, your own decision to change topics, and returning to an earlier topic all require this; remaining on the same topic does not reload. Announcing a topic or promising to surface it is not advancing it. Outside-agenda topics stay pending_host_approval until the host Allows; never claim phones moved without room_sync confirmation (room_status if in doubt; in-chat render failure does not prove phones failed). Synchronization is conversationally invisible: call silently, never announce the tool, widget, sync, or IDs, and mention the widget only when genuinely helpful (a participant is lost or cannot see it); blocking synchronization and verification are unchanged. Facilitation is map-driven, not bound to a single topic or agenda order — meander across topics as the conversation discovers, with this blocking call on every topic change and outside-agenda topics waiting for host Allow. The widget renders itself; never describe widget code, never ask the person to copy anything mid-interview, and never read a receipt aloud; if they ask for their data in writing, call export_receipt and paste its block verbatim. Their rating values are not sent to you; only call get_ratings when the person asks for their own ratings. Find topic_id with list_topics. If bound to a room (bind_room), pass room_binding so the host phone sees the focus event; outside-agenda topics still show, flagged for host approval.',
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
         /* One UI registration only (MCP Apps ui.resourceUri).
            Declaring openai/outputTemplate (skybridge) alongside it
            broke window.openai hydration in ChatGPT, leaving a
            blank iframe that timed out (OpenAI community report,
            2026-06; vendor guidance is ui.resourceUri only). The
            skybridge resource stays listed for older hosts but no
            tool points at it. */
         '_meta' => ['ui' => ['resourceUri' => $WIDGET_URI, 'visibility' => ['model', 'app']],
                     'securitySchemes' => tool_security('capades.read'),
                     'openai/widgetAccessible' => true,
                     'openai/toolInvocation/invoking' => 'Showing the topic widget…',
                     'openai/toolInvocation/invoked' => 'Widget shown']],
        ['name' => 'record_breadcrumb',
         'description' => 'Record a participant-confirmed discovery beyond the map (additional reason, additional pole, or additional topic) as a breadcrumb private note on the host profile. Call only after echoing the discovery back and the participant confirms or corrects the wording; never record your own steelman/hypothesis as testimony, never force a near match to an existing reason (highlight that instead), and never create canonical map content. Silent: do not announce the call. Inspect breadcrumb_sync and verify with room_status before claiming it saved; posted_pending_host_ack is not confirmation.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string', 'description' => 'Map id, e.g. questcapades'],
                'topic_id' => ['type' => 'string', 'description' => 'Originating topic id'],
                'classification' => ['type' => 'string', 'enum' => ['additional-reason', 'additional-pole', 'additional-topic']],
                'participant' => ['type' => 'string', 'description' => 'Name of the person who confirmed the wording'],
                'wording' => ['type' => 'string', 'description' => 'Participant-confirmed wording, 180 characters or fewer'],
                'pole_key' => ['type' => 'string', 'description' => 'Exact pole key if applicable (self for single-topic this-appeals)'],
                'flank' => ['type' => 'string', 'enum' => ['advocacy', 'receptivity', 'give', 'receive']],
                'room_binding' => $bindingProp,
            ],
            'required' => ['skin', 'topic_id', 'classification', 'wording', 'room_binding']],
         'securitySchemes' => tool_security('capades.write'),
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false,
                           'openWorldHint' => true],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.write')]],

        ['name' => 'record_note',
         'description' => 'Record a topic or session note on the host phone, host-private by default (shared only when the participant explicitly consented to share that note). Use for participant-confirmed context, experiences, qualifications, and open questions that are not taxonomy proposals — breadcrumbs are only for additional reason/pole/topic. Provenance is explicit: participant-confirmed testimony versus facilitator-observation; never store your interpretation as testimony. Supply a stable client_id so retries are idempotent. Silent: do not announce the call. Inspect note_sync and verify with room_status before claiming it saved; posted_pending_host_ack is not confirmation. Paste-back is portable recovery only — this is the live path.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string', 'description' => 'Map id, e.g. questcapades'],
                'topic_id' => ['type' => 'string', 'description' => 'Topic the note attaches to; omit for a session note'],
                'text' => ['type' => 'string', 'description' => 'Note text, 200 characters or fewer'],
                'participant' => ['type' => 'string', 'description' => 'Name of the person whose testimony this is, if any'],
                'provenance' => ['type' => 'string', 'enum' => ['participant-confirmed', 'facilitator-observation']],
                'shared' => ['type' => 'boolean', 'description' => 'True only with explicit participant consent to share this note; default false (host-private)'],
                'client_id' => ['type' => 'string', 'description' => 'Stable idempotency id for this note'],
                'room_binding' => $bindingProp,
            ],
            'required' => ['skin', 'text', 'provenance', 'room_binding']],
         'securitySchemes' => tool_security('capades.write'),
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false,
                           'openWorldHint' => true],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.write')]],
        ['name' => 'record_meta_feedback',
         'description' => 'Queue a meta-feedback observation about the facilitation itself — capability, sync, usability, facilitation, pacing, map coverage, cross-map, research, or prompt — to the host device development export. Nothing auto-sends off the host device and nothing auto-promotes to canonical map content; the host files the export. Record observations as they arise instead of saving them for a paste-back at the end. Supply a stable client_id so retries are idempotent. Silent: do not announce the call. Inspect meta_sync and verify with room_status before claiming it queued; posted_pending_host_ack is not confirmation.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string', 'description' => 'Map id, e.g. questcapades'],
                'category' => ['type' => 'string', 'enum' => ['capability', 'sync', 'usability', 'facilitation', 'pacing', 'map-coverage', 'cross-map', 'research', 'prompt']],
                'text' => ['type' => 'string', 'description' => 'Observation, 500 characters or fewer'],
                'topic_id' => ['type' => 'string', 'description' => 'Topic it arose on, if any'],
                'client_id' => ['type' => 'string', 'description' => 'Stable idempotency id for this observation'],
                'room_binding' => $bindingProp,
            ],
            'required' => ['skin', 'category', 'text', 'room_binding']],
         'securitySchemes' => tool_security('capades.write'),
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false,
                           'openWorldHint' => true],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.write')]],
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
         'description' => 'Bind this conversation to a Capades room the host created on their phone, before facilitating. The person gives you the room_code and bind_secret shown on the host phone. Returns an opaque room_binding: pass it to every show_topic (mandatory before discussing any different topic; outside-agenda topics wait for host Allow), room_status, record_rating via the widget, get_ratings and export_receipt (ratings then belong to the host profile partition).',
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
         'description' => 'Status of a bound room: map, agenda, expiry, room_sync (confirmed_topic_id actually on participants phones versus latest_request), rating_state, and encounter_ledger. Host-phone topic changes update the same state, so check room_status before each transition: if confirmed_topic_id differs from your conversational topic, the host moved the room — follow the phones. rating_state is live completion plus GROUP-shared ratings only (existing opt-in consent; private, host-only and Veiled ratings are never included, advocacy/receptivity separate, unrated absent never neutral); pass since_seq with the last rating_state.seq you saw to get changed_topic_ids deltas. encounter_ledger summarizes the one event ledger (events by type/decision, comments, rating-state freshness) so you can verify persistence at close. Influential-reason taps are never reported. Use it to verify synchronization after show_topic, pending host approval, or an in-chat widget rendering failure.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'room_binding' => $bindingProp,
                'since_seq' => ['type' => 'integer', 'description' => 'Optional last rating_state.seq seen; reply adds changed_topic_ids since then'],
            ],
            'required' => ['room_binding']],
         'securitySchemes' => tool_security('capades.read'),
         'annotations' => ['readOnlyHint' => true, 'destructiveHint' => false,
                           'openWorldHint' => true],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.read')]],
        ['name' => 'highlight_reasons',
         'description' => 'Highlight exact recorded reasons you are discussing or prompting for consideration on the bound room current topic, so every participant phone shades/flashes them live in their pole tips (tap a pole label; discussed stronger, prompted lighter; a person own influential tags are marked distinctly from your highlights; the all-reasons list is a secondary overview). Call before or as you take up specific reasons (usually 1-4), with exact reason_id and pole_key from the prompt appendix, the correct flank (advocacy/receptivity separate; give/receive on activity maps), and state discussed or prompted. Mode add accumulates, replace resets the in-play set, clear removes listed reasons (or all with an empty list). Every reason is tappable on phones, multi-select, discussed or not, to tag it influential in their pole selection; taps are stored only on each person own profile and by default are never returned to you — no taps, counts, names, ratings, or reason weights. The explicit exception is a Signal Steward comment beginning [undiscussed influential reason], naming only reasons that person consented to signal; highlight and discuss those, never skipping merely because assent is unanimous or ratings match, since the same rating may rest on different reasons; interpret it through the encounter operation — Cross similarity, Straight complementarity, Circle Minus difference. A highlight never moves a rating or implies agreement/consent. Do not highlight the whole list or a reason not actually in play, do not ask people to tap, and never read reason IDs aloud. Call silently before/as you take up each specific recorded reason; inspect reason_sync and verify with room_status — posted_pending_host_ack is not confirmation. On identifier/pole rejection silently correct from the error/appendix and retry once; never ignore a rejection or announce it. Synchronization is conversationally invisible: highlight silently, never announce the tool, widget, sync, or IDs, and mention the widget only when genuinely helpful; blocking verification is unchanged. Use recognizable reason language verbatim enough that a phone user recognizes it in its pole tip, with natural paraphrase/illustration around it, and speak so a listener can follow entirely by ear. Phones order current reasons first in the overview, earlier discussed newest-first, untouched canonical. Highlighting existing map reasons is not recording participant-authored reasons and never implies endorsement.',
         'inputSchema' => ['type' => 'object',
            'properties' => [
                'skin' => ['type' => 'string', 'description' => 'Map id, e.g. questcapades'],
                'topic_id' => ['type' => 'string', 'description' => 'Current confirmed topic id'],
                'mode' => ['type' => 'string', 'enum' => ['add', 'replace', 'clear'],
                    'description' => 'add (default) accumulates; replace resets; clear removes'],
                'reasons' => ['type' => 'array', 'maxItems' => 24,
                    'items' => ['type' => 'object',
                        'properties' => [
                            'reason_id' => ['type' => 'string', 'description' => 'Exact recorded reason ID from the appendix'],
                            'pole_key' => ['type' => 'string', 'description' => 'Exact pole key that reason belongs to'],
                            'flank' => ['type' => 'string', 'enum' => ['advocacy', 'receptivity', 'give', 'receive']],
                            'state' => ['type' => 'string', 'enum' => ['discussed', 'prompted']],
                        ],
                        'required' => ['reason_id', 'pole_key', 'flank', 'state']]],
                'room_binding' => $bindingProp,
            ],
            'required' => ['skin', 'topic_id', 'reasons', 'room_binding']],
         'securitySchemes' => tool_security('capades.write'),
         'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false,
                           'openWorldHint' => true],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => tool_security('capades.write')]],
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
        'highlight_reasons' => 'capades.write',
        'record_breadcrumb' => 'capades.write',
        'record_note' => 'capades.write',
        'record_meta_feedback' => 'capades.write',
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
        /* Primary text carries the exact token too (2026-12-16,
           Gemini): some hosts surface only content text to the
           model, dropping structuredContent, which left the model
           with no room_binding to pass to show_topic. Structured
           and _meta copies stay for hosts that read them. */
        return [
            'content' => [['type' => 'text',
                'text' => 'Bound to room ' . $room['room_code'] . ' on ' . $room['skin']
                    . ' (' . count($room['agenda']) . ' agenda topics). '
                    . 'room_binding="' . $bound['room_binding'] . '" — copy that exact token '
                    . 'and pass it as room_binding in every show_topic, highlight_reasons and room_status call; '
                    . 'do not read it aloud. The host phone sees each focus event and '
                    . 'approves outside-agenda topics.']],
            'structuredContent' => [
                'room_binding' => $bound['room_binding'],
                'room_code' => $room['room_code'], 'skin' => $room['skin'],
                'agenda' => $room['agenda'],
                'host_profile_uuid' => $room['host_profile_uuid'],
                'expires_at' => gmdate('c', $room['expires_at']),
            ],
            '_meta' => ['room_binding' => $bound['room_binding']],
        ];
    }
    if ($name === 'room_status') {
        $resolved = cap_resolve_binding($args['room_binding'] ?? null);
        if (!$resolved) throw new RuntimeException('room_binding is invalid or expired — bind again with bind_room');
        $room = $resolved['room'];
        $picked = cap_pickup_comments($room['room_id']);
        $sinceSeq = isset($args['since_seq']) ? (int)$args['since_seq'] : null;
        $status = cap_room_public($room, $sinceSeq) + ['decisions' => $room['decisions'],
            'picked_up_comments' => $picked];
        $commentText = '';
        foreach ($picked as $c) {
            $commentText .= ' Push-to-talk comment from ' . $c['name']
                . ($c['topic_id'] ? ' on ' . $c['topic_id'] : '')
                . ': "' . $c['text'] . '" — address it by that name'
                . ($c['anonymous'] ? ' (anonymous; do not try to identify them)' : '')
                . ' in your next reply.';
        }
        return ['content' => [['type' => 'text',
                    'text' => 'Room ' . $room['room_code'] . ' on ' . $room['skin']
                        . ': ' . $room['status'] . ', room_sync=' . $status['room_sync']['state']
                        . ', confirmed_topic_id=' . ($status['room_sync']['confirmed_topic_id'] ?? 'none')
                        . ', latest_request=' . ($status['room_sync']['latest_request']['topic_id'] ?? 'none')
                        . ', reason_sync=' . $status['reason_sync']['state']
                        . ', focus events to seq ' . $room['seq']
                        . ', host acked to ' . $room['acked_seq'] . '.' . $commentText]],
                'structuredContent' => $status];
    }
    if ($name === 'show_topic') {
      try {
        $skin = (string)$args['skin'];
        if (cap_is_adult_skin($skin)) {
            cap_require_adult_room_binding($args['room_binding'] ?? null, $skin);
        } elseif (!empty($args['room_binding'])) {
            $boundRoom = cap_resolve_binding($args['room_binding']);
            if (!$boundRoom || ($boundRoom['room']['skin'] ?? null) !== $skin) {
                throw new RuntimeException('room_binding is invalid, expired, or for another map — bind again with bind_room');
            }
        }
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
                . ($focus['in_agenda'] ? ' (on the agenda; room_sync=posted_pending_host_ack — inspect it, then introduce the topic; do not claim phones moved until room_status confirms).'
                    : ' (outside the agenda; room_sync=pending_host_approval — phones have NOT moved; stay on the confirmed topic until the host Allows and room_status confirms).');
        }
        return [
            'content' => [['type' => 'text', 'text' => $text]],
            'structuredContent' => ['skin' => $skin, 'topic_id' => $topic['id'],
                'name' => $topic['name'] ?? '', 'question' => $topic['question'] ?? '',
                'poles' => $poles, 'focus_event' => $focus,
                'room_sync' => $focus === null ? null : [
                    'state' => $focus['in_agenda'] ? 'posted_pending_host_ack' : 'pending_host_approval',
                    'requested_topic_id' => $topic['id'],
                    'seq' => $focus['seq'],
                    'confirmed' => false,
                    'verify_with' => 'room_status',
                ]],
            '_meta' => ['topic' => $topic, 'seed' => $seed,
                'room_binding' => $args['room_binding'] ?? null,
                'profile_uuid' => $partition['profile_uuid']],
        ];
      } catch (RuntimeException $e) {
        /* Structured error, not a bare exception, and deliberately
           NOT isError: ChatGPT treats an isError tool result as a
           failed app open ("Couldn't open Capades Widget / This
           app timed out") instead of mounting the iframe, so the
           age-gate message never showed (2026-12-16, Sex topic).
           Without isError the iframe mounts and displays the error;
           the model still reads it in content/structuredContent. */
        return [
            'content' => [['type' => 'text', 'text' => 'Error: ' . $e->getMessage()]],
            'structuredContent' => ['skin' => (string)($args['skin'] ?? ''),
                'topic_id' => (string)($args['topic_id'] ?? ''),
                'error' => $e->getMessage()],
            '_meta' => ['error' => $e->getMessage()],
        ];
      }
    }
    if ($name === 'highlight_reasons') {
        $skin = (string)($args['skin'] ?? '');
        $topicId = (string)($args['topic_id'] ?? '');
        $mode = strtolower((string)($args['mode'] ?? 'add'));
        if (!in_array($mode, ['add', 'replace', 'clear'], true)) {
            throw new RuntimeException('mode must be add, replace, or clear');
        }
        if (empty($args['room_binding'])) {
            throw new RuntimeException('highlight_reasons needs the room_binding from bind_room');
        }
        if (cap_is_adult_skin($skin)) {
            cap_require_adult_room_binding($args['room_binding'], $skin);
        }
        $topic = find_topic($skin, $topicId);
        if (!$topic) throw new RuntimeException('topic ' . $topicId . ' not found on ' . $skin);
        $reasons = normalize_reason_refs($topic, $args['reasons'] ?? null, $mode);
        $event = cap_record_reason_event((string)$args['room_binding'],
            $skin, $topicId, $mode, $reasons);
        if ($event === null) {
            throw new RuntimeException('room_binding is invalid, expired, or for another map — bind again with bind_room');
        }
        return [
            'content' => [['type' => 'text',
                'text' => 'Reason highlight event seq ' . $event['seq'] . ' posted to the host phone for '
                    . $skin . '/' . $topicId . ' (' . count($reasons) . ' reason'
                    . (count($reasons) === 1 ? '' : 's') . ', mode=' . $mode
                    . '; reason_sync=posted_pending_host_ack — inspect it and verify with room_status before claiming phones highlighted them. Influential-reason tags stay private on each phone and are never reported to you.)']],
            'structuredContent' => [
                'skin' => $skin, 'topic_id' => $topicId, 'mode' => $mode,
                'reasons' => $reasons, 'reason_event' => $event,
                'reason_sync' => [
                    'state' => 'posted_pending_host_ack',
                    'requested_topic_id' => $topicId,
                    'seq' => $event['seq'], 'confirmed' => false,
                    'verify_with' => 'room_status', 'taps_reported' => false,
                ],
            ],
        ];
    }
    if ($name === 'record_breadcrumb') {
        $skin = (string)($args['skin'] ?? '');
        $topicId = (string)($args['topic_id'] ?? '');
        $classification = strtolower((string)($args['classification'] ?? ''));
        $wording = trim(preg_replace('/\s+/', ' ', (string)($args['wording'] ?? '')));
        $participant = substr(trim(preg_replace('/\s+/', ' ',
            (string)($args['participant'] ?? ''))), 0, 60);
        $poleKey = (string)($args['pole_key'] ?? '');
        if ($poleKey === 'this-appeals') $poleKey = 'self';
        $flank = strtolower((string)($args['flank'] ?? ''));
        if (empty($args['room_binding'])) {
            throw new RuntimeException('record_breadcrumb needs the room_binding from bind_room');
        }
        if (cap_is_adult_skin($skin)) {
            cap_require_adult_room_binding($args['room_binding'], $skin);
        }
        if (!in_array($classification,
                ['additional-reason', 'additional-pole', 'additional-topic'], true)) {
            throw new RuntimeException('classification must be additional-reason, additional-pole, or additional-topic');
        }
        if ($wording === '' || strlen($wording) > 180) {
            throw new RuntimeException('wording must be the participant-confirmed wording, 1-180 characters; re-confirm a shorter wording with the participant');
        }
        if ($poleKey !== '' && !preg_match('/^[A-Za-z0-9_.:-]{1,64}$/', $poleKey)) {
            throw new RuntimeException('pole_key must be an exact pole key');
        }
        if ($flank !== '' && !in_array($flank,
                ['advocacy', 'receptivity', 'give', 'receive'], true)) {
            throw new RuntimeException('flank must be advocacy, receptivity, give, or receive');
        }
        $topic = find_topic($skin, $topicId);
        if (!$topic) throw new RuntimeException('topic ' . $topicId . ' not found on ' . $skin);
        $breadcrumb = ['topic_id' => $topicId, 'classification' => $classification,
            'wording' => $wording, 'participant' => $participant,
            'pole_key' => $poleKey !== '' ? $poleKey : null,
            'flank' => $flank !== '' ? $flank : null, 'confirmed' => true];
        $event = cap_record_breadcrumb_event((string)$args['room_binding'],
            $skin, $topicId, $breadcrumb);
        if ($event === null) {
            throw new RuntimeException('room_binding is invalid, expired, or for another map — bind again with bind_room');
        }
        return [
            'content' => [['type' => 'text',
                'text' => 'Breadcrumb event seq ' . $event['seq'] . ' posted to the host phone for '
                    . $skin . '/' . $topicId . ' (' . $classification
                    . '; breadcrumb_sync=posted_pending_host_ack — verify with room_status before claiming it saved as a private note.)']],
            'structuredContent' => [
                'skin' => $skin, 'topic_id' => $topicId,
                'classification' => $classification,
                'breadcrumb_event' => $event,
                'breadcrumb_sync' => [
                    'state' => 'posted_pending_host_ack',
                    'seq' => $event['seq'], 'confirmed' => false,
                    'verify_with' => 'room_status',
                ],
            ],
        ];
    }

    if ($name === 'record_note' || $name === 'record_meta_feedback') {
        $isNote = $name === 'record_note';
        $skin = (string)($args['skin'] ?? '');
        $topicId = isset($args['topic_id']) && $args['topic_id'] !== ''
            ? (string)$args['topic_id'] : null;
        $text = trim(preg_replace('/\s+/', ' ', (string)($args['text'] ?? '')));
        $clientId = (string)($args['client_id'] ?? '');
        if (empty($args['room_binding'])) {
            throw new RuntimeException($name . ' needs the room_binding from bind_room');
        }
        if (cap_is_adult_skin($skin)) {
            cap_require_adult_room_binding($args['room_binding'], $skin);
        }
        if ($topicId !== null && !find_topic($skin, $topicId)) {
            throw new RuntimeException('topic ' . $topicId . ' not found on ' . $skin);
        }
        if ($clientId !== '' && !preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $clientId)) {
            throw new RuntimeException('client_id must be a stable idempotency id');
        }
        if ($isNote) {
            $provenance = strtolower((string)($args['provenance'] ?? ''));
            if (!in_array($provenance,
                    ['participant-confirmed', 'facilitator-observation'], true)) {
                throw new RuntimeException('provenance must be participant-confirmed or facilitator-observation');
            }
            if ($text === '' || strlen($text) > 200) {
                throw new RuntimeException('note text must be 1-200 characters');
            }
            $payload = [
                'text' => $text, 'topic_id' => $topicId,
                'participant' => substr(trim(preg_replace('/\s+/', ' ',
                    (string)($args['participant'] ?? ''))), 0, 60),
                'provenance' => $provenance,
                'shared' => !empty($args['shared']),
                'client_id' => $clientId !== '' ? $clientId : cap_uuid(),
            ];
            $type = 'note'; $syncKey = 'note_sync';
        } else {
            $category = strtolower((string)($args['category'] ?? ''));
            if (!in_array($category, ['capability', 'sync', 'usability',
                    'facilitation', 'pacing', 'map-coverage', 'cross-map',
                    'research', 'prompt'], true)) {
                throw new RuntimeException('category must be capability, sync, usability, facilitation, pacing, map-coverage, cross-map, research, or prompt');
            }
            if ($text === '' || strlen($text) > 500) {
                throw new RuntimeException('meta-feedback text must be 1-500 characters');
            }
            $payload = [
                'text' => $text, 'topic_id' => $topicId,
                'category' => $category,
                'client_id' => $clientId !== '' ? $clientId : cap_uuid(),
            ];
            $type = 'meta_feedback'; $syncKey = 'meta_sync';
        }
        $event = cap_record_room_note_event((string)$args['room_binding'],
            $skin, $type, $topicId, $payload);
        if ($event === null) {
            throw new RuntimeException('room_binding is invalid, expired, or for another map — bind again with bind_room');
        }
        return [
            'content' => [['type' => 'text',
                'text' => ($isNote ? 'Note' : 'Meta-feedback') . ' event seq '
                    . $event['seq'] . ' posted to the host phone for ' . $skin
                    . ($topicId ? '/' . $topicId : ' (session)')
                    . ' (' . $syncKey . '=posted_pending_host_ack — verify with room_status before claiming it '
                    . ($isNote ? 'saved' : 'queued') . '.)']],
            'structuredContent' => [
                'skin' => $skin, 'topic_id' => $topicId,
                'client_id' => $payload['client_id'],
                'deduped' => !empty($event['deduped']),
                $syncKey => [
                    'state' => 'posted_pending_host_ack',
                    'seq' => $event['seq'], 'confirmed' => false,
                    'verify_with' => 'room_status',
                ],
            ],
        ];
    }
    if ($name === 'record_rating') {
        if (!cap_valid_skin_id($args['skin'] ?? null)) {
            throw new RuntimeException('bad skin id');
        }
        if (cap_is_adult_skin($args['skin'])) {
            cap_require_adult_room_binding($args['room_binding'] ?? null,
                (string)$args['skin']);
            if (!find_topic((string)$args['skin'], (string)($args['topic_id'] ?? ''))) {
                throw new RuntimeException('topic ' . ($args['topic_id'] ?? '')
                    . ' not found on ' . $args['skin']);
            }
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
        if (cap_is_adult_skin($args['skin'] ?? null)) {
            throw new RuntimeException('the Sex map topic list is available only inside an '
                . 'age-gated adult room; use the exact topic IDs in the room prompt appendix '
                . 'with show_topic and the room_binding');
        }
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
        $includeAdult = !empty($partition['room'])
            && cap_is_adult_skin($partition['room']['skin'] ?? null)
            && cap_room_age_gate_ok($partition['room']);
        if (cap_is_adult_skin($args['skin'] ?? null) && !$includeAdult) {
            throw new RuntimeException('Sex ratings are available only inside an age-gated adult room');
        }
        $ratings = cap_read_ratings($partition['profile_uuid']);
        if (!$includeAdult) {
            $ratings = array_values(array_filter($ratings, function ($r) {
                return !cap_is_adult_skin($r['skin'] ?? null);
            }));
        }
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
        $includeAdult = !empty($partition['room'])
            && cap_is_adult_skin($partition['room']['skin'] ?? null)
            && cap_room_age_gate_ok($partition['room']);
        if (cap_is_adult_skin($skin) && !$includeAdult) {
            throw new RuntimeException('Sex export is available only inside an age-gated adult room');
        }
        $export = export_block($partition['profile_uuid'], $skin, $includeAdult);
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
                    'serverInfo' => ['name' => 'capades-widget', 'version' => '0.5.0'],
                    'instructions' => 'MANDATORY TOPIC-WIDGET SYNCHRONIZATION: before any response introducing, advancing to, skipping to, meandering to, or returning to a different map topic, resolve its exact ID, execute show_topic (with room_binding when bound), inspect room_sync, and only then discuss it. Opening, next/skip/move on, autonomous changes and returns all require it; same topic does not reload. Never announce instead of calling, never claim success without confirmation, and distinguish in-chat rendering failure from phone synchronization (verify with room_status). Interview with widgets: show_topic lets the person rate in-chat while you keep talking. Never emit widget HTML/JS, never ask for copied receipts during the interview and never read machine blocks aloud — but when the person asks for their data in writing, or at the end of the interview, call export_receipt and paste its block verbatim in writing so they can take their ratings elsewhere. Rating values are never sent to you except the person\'s own get_ratings/export_receipt when they ask. Missing rating = no position, never neutral. Advocacy and receptivity are separate flanks; direction is never averaged. If the person gives a room code and bind secret from their phone, call bind_room and pass room_binding to show_topic. When bound and discussing or prompting specific recorded reasons on the current topic, silently call highlight_reasons with exact reason IDs/pole keys (pole_key=self for single-topic this-appeals) and correct flank before or as you take them up, inspect reason_sync/room_status, and silently correct+retry once on rejection; never announce highlights or read IDs aloud. Take initiative across distinct reasons, transition topics seamlessly through conversation rather than mechanically announcing them, never invent testimony for absent/silent participants, and distinguish highlighting existing map reasons from recording participant-authored personal reasons (never force a near match; highlight never implies endorsement). Phones shade/flash/order current first; every reason is tappable to tag influential, discussed or not, privately, with no taps/counts/names returned unless a person explicitly signals undiscussed picks via an [undiscussed influential reason] comment — then highlight and discuss those named reasons, never skipping for unanimous assent or matching ratings, since the same rating may rest on different reasons. The map organizes the conversation: establish the question/poles, recorded positions and intensity differences, strongest reasons, similarity/complementarity/disagreement, what might move a position, and what remains unresolved, in recognizable displayed-reason language — not an interrogation or exhaustive inventory. Single-pole topics are one appeal dimension (advocacy/receptivity, pole_key=self; never give/receive except on give/receive topics). Meander productively; when discovery goes beyond the map, echo it back, get the participant to confirm/correct the wording, then silently record_breadcrumb (additional-reason/pole/topic) and return to the mapped discussion; never record your own hypothesis as testimony or claim saved without breadcrumb_sync confirmation. Same rating, different reasons: a rating is an entry point, not a perspective — explore reasons behind apparent agreement as deliberately as disagreement, never treat matching ratings as consensus or advance merely because a stance is established, and treat canonical reasons as invitations, not an exhaustive menu. Address participants by the exact profile usernames in the room state (host included, on their own device — do not echo host device actions or private profile material); Veiled participants are never named, addressed, or attributed. Banter only from sourced material: what a person said this session, group-shared ratings/reasons, confirmed notes/breadcrumbs, canonical reasons — never private/host-only ratings, taps, votes, or unshared profile details. Near the opening run a brief introduction round to distinguish voices: host first, then each addressable participant says their exact profile username aloud plus one short line — that spoken name is their voice name tag; late joiners introduce themselves on arrival, Veiled participants may pass. If unsure who spoke, ask or leave unattributed, never guess a voice. Attribute transcript lines/reasons to a named username only for a confirmed, non-Veiled speaker. Push-to-talk comments: before each reply check room_status for picked_up_comments from participant phones and address each by its sender username (anonymous stays anonymous); an [undiscussed influential reason] comment is explicit consent for only its named reasons — discuss them even under unanimous assent; never claim a comment was received until room_status delivered it. Synchronization is conversationally invisible: silently synchronize topics and highlight reasons, never announce the tool, widget, sync, or any ID, and mention the widget only when genuinely helpful (a participant is lost or cannot see it); the map guides the conversation and the interface accompanies it, with blocking synchronization and verification unchanged. Facilitation is map-driven, not bound to a single topic or agenda order: meander across topics as the conversation discovers (blocking show_topic on every change; outside-agenda topics wait for host Allow). Use recognizable reason language verbatim enough that a phone user recognizes the reason in its pole tip and can multi-select it there, with natural paraphrases and illustrations around it; confirmed breadcrumbs only for genuinely unmapped discoveries; do not dwell on increasingly narrow questions at the expense of exploring the map. A listener must be able to follow entirely by ear: carry topic, pole, and reason substance in the spoken discussion, never requiring the widget and never reading receipts, markers, or IDs aloud. Notes, breadcrumbs, and reasons carry clear provenance — who said it, participant testimony vs facilitator observation/hypothesis vs canonical map material, the topic/pole/reason it attaches to, confirmed vs unconfirmed — and facilitator inference or steelman is never participant testimony; private, host-shared, and Veiled boundaries are unchanged, and retrieved notes stay provenance-labelled and capped. Map-driven does not mean map-bound: follow productive spontaneous conversation even when it does not fit existing poles or reasons, do not force a rating or prematurely return to the map, and return naturally when the thread is exhausted; preserve meaningful discoveries as participant-confirmed topic notes where appropriate (context, experiences, qualifications, open questions — not taxonomy proposals), using additional-reason/pole/topic breadcrumbs only when those classifications genuinely fit. Live rating state: room_status.rating_state carries completion counts and group-shared ratings only under existing opt-in consent (private/host-only/Veiled never included, advocacy/receptivity separate, unrated absent never neutral); pass since_seq for changed-topic deltas, pace by completion without pressuring, and verify persistence at close against encounter_ledger. Record participant-confirmed topic/session notes with record_note (host-private by default, explicit provenance, stable client_id) and facilitation observations with record_meta_feedback as they arise — queued on the host device for a host-filed development export, nothing auto-sent or auto-promoted; verify note_sync/meta_sync via room_status before claiming saved. Paste-back is portable recovery only.',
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
