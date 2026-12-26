<?php
declare(strict_types=1);
/* MCP endpoint helpers (verbatim split from mcp.php, 2026-12-22;
 * maintainability only, zero behavior change). Cached/local reads,
 * skin and topic loading (incl. facilitator-proposed topics),
 * latest-ratings and export-block shaping, the topic-widget HTML
 * shell, discussed-reason ref validation, and the ghost
 * suggested-rating helpers for the mcp.php endpoint, in their
 * original relative order. Function declarations only -- no
 * top-level statements, no output -- so a direct web request to
 * this file defines functions and does nothing else (mcp/.htaccess
 * denial for this file is parent's integration step, same as the
 * lib-*.php seams). strict_types matches the endpoint file these
 * bodies came from, so call coercion inside them is unchanged.
 * __DIR__ uses below resolve to this same mcp/ directory, exactly
 * as they did inside mcp.php; the $PRIVATE global fetch_cached()
 * reads is still assigned by mcp.php before any call. */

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
   public_html/mcp-server/, beside public_html/widgets/ and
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

/* A facilitator-proposed room topic resolves from the bound
   room record, exactly like a canonical topic, for show/ghost/
   highlight/record. No binding, no local topic: fail closed. */
function find_topic_or_proposed(string $skin, string $topicId, $bindingToken): ?array {
    $topic = find_topic($skin, $topicId);
    if ($topic) return $topic;
    if (!str_starts_with($topicId, 'local:') || empty($bindingToken)) return null;
    $resolved = cap_resolve_binding($bindingToken);
    if (!$resolved || ($resolved['room']['skin'] ?? null) !== $skin
        || !cap_room_age_gate_ok($resolved['room'])) return null;
    $local = $resolved['room']['proposed_topics'][$topicId] ?? null;
    return is_array($local) ? $local : null;
}

/* Validate a facilitator-proposed topic (Tiers 1+2, Jason
   2026-12-17). Shape from the canonical widget library, pole
   count matching shape, flank vocabulary by shape: give/receive
   only for the give-receive shape, advocacy/receptivity else.
   The why-no-existing-topic statement is required: breadcrumbs
   grown up, not a shortcut around the map. */
function normalize_proposed_topic(array $args, string $roomCode): array {
    $clean = function ($v, int $max) {
        return mb_substr(trim(preg_replace('/\s+/', ' ', (string)$v)), 0, $max);
    };
    $question = $clean($args['question'] ?? '', 240);
    $name = $clean($args['name'] ?? $question, 90);
    $why = $clean($args['why_no_existing_topic'] ?? ($args['why'] ?? ''), 300);
    $shape = strtolower(trim((string)($args['shape'] ?? '')));
    $clientId = (string)($args['client_id'] ?? '');
    if ($question === '' || $name === '') {
        throw new RuntimeException('propose_topic needs a question (and a short name)');
    }
    if ($why === '') {
        throw new RuntimeException('propose_topic needs why_no_existing_topic: state why no existing map topic covers this question; if one does, show_topic that instead');
    }
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $clientId)) {
        throw new RuntimeException('client_id must be a stable idempotency id for this proposed topic');
    }
    $shapes = [
        'pair' => [2, 2, null], 'give-receive' => [2, 2, null],
        'triangle' => [3, 3, 'triangle'],
        'diamond' => [4, 4, 'diamond'],
        'quad-compass' => [4, 4, 'quad-compass'],
        'linear-sliders' => [2, 5, 'linear-sliders'],
        'star-radar' => [5, 5, 'star-radar'],
    ];
    if (!isset($shapes[$shape])) {
        throw new RuntimeException('shape must be one of pair, give-receive, triangle, diamond, quad-compass, linear-sliders, star-radar (canonical widget library shapes)');
    }
    [$minPoles, $maxPoles, $widget] = $shapes[$shape];
    $rawPoles = $args['poles'] ?? null;
    if (!is_array($rawPoles) || count($rawPoles) < $minPoles || count($rawPoles) > $maxPoles) {
        throw new RuntimeException('shape ' . $shape . ' takes ' . $minPoles
            . ($maxPoles !== $minPoles ? '-' . $maxPoles : '') . ' poles');
    }
    $poles = []; $seen = [];
    foreach ($rawPoles as $raw) {
        if (is_string($raw)) $raw = ['label' => $raw];
        if (!is_array($raw)) throw new RuntimeException('each pole is {key, label} or a label string');
        $label = $clean($raw['label'] ?? '', 80);
        $key = strtolower(trim((string)($raw['key'] ?? '')));
        if ($key === '') {
            $key = trim(preg_replace('/[^a-z0-9]+/', '_', strtolower($label)), '_');
            if ($key === '' || ctype_digit($key[0])) $key = 'pole_' . (count($poles) + 1);
            $key = substr($key, 0, 40);
        }
        if ($label === '' || !preg_match('/^[a-z][a-z0-9_]{0,39}$/', $key)) {
            throw new RuntimeException('each pole needs a label and a key matching [a-z][a-z0-9_]*');
        }
        if (isset($seen[$key])) throw new RuntimeException('duplicate pole key: ' . $key);
        $seen[$key] = true;
        $poles[] = ['key' => $key, 'label' => $label];
    }
    $isGiveReceive = $shape === 'give-receive';
    if ($isGiveReceive && array_column($poles, 'key') !== ['give', 'receive']) {
        throw new RuntimeException('give-receive shape poles must be exactly give then receive (labels carry the map words, e.g. lead/follow); other shapes take advocacy/receptivity, never give/receive');
    }
    if (!$isGiveReceive && (isset($seen['give']) || isset($seen['receive']))) {
        throw new RuntimeException('give/receive pole keys belong only to the give-receive shape; this shape takes advocacy/receptivity flanks');
    }
    $id = 'local:' . cap_uuid();
    $research = [];
    $rawReasons = $args['reasons'] ?? [];
    if ($rawReasons !== [] && !is_array($rawReasons)) {
        throw new RuntimeException('reasons must be an array of {pole_key, text} starter reasons');
    }
    if (count($rawReasons) > 24) throw new RuntimeException('at most 24 starter reasons');
    $n = 0;
    foreach ($rawReasons as $raw) {
        if (!is_array($raw)) throw new RuntimeException('each starter reason is {pole_key, text}');
        $poleKey = (string)($raw['pole_key'] ?? $raw['poleKey'] ?? '');
        $text = $clean($raw['text'] ?? '', 200);
        if (!isset($seen[$poleKey]) || $text === '') {
            throw new RuntimeException('starter reason pole_key must be one of the proposed poles, with text');
        }
        $n++;
        $research[$poleKey]['reasonList'][] = [
            'id' => 'R:' . str_replace(':', '-', $id) . '#r' . $n,
            'text' => $text,
        ];
    }
    return [
        'id' => $id, 'name' => $name, 'question' => $question,
        'type' => $isGiveReceive ? 'give_receive' : null,
        'widget' => $widget, 'poles' => $poles,
        'give_label' => $isGiveReceive ? $poles[0]['label'] : null,
        'receive_label' => $isGiveReceive ? $poles[1]['label'] : null,
        'research' => $research, 'local' => true,
        'provenance' => [
            'source' => 'facilitator-proposed', 'why' => $why,
            'roomCode' => $roomCode, 'at' => gmdate('c'),
            'client_id' => $clientId, 'lineage' => [],
        ],
    ];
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
        if ($e['map'] === 'flexcapades' && preg_match('/^xfl[0-9]{4}$/D', $e['topic_id'])) {
            $lines[] = 'advisory: For Jason to review. No automatic changes to defaults, configuration or order.';
        }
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
#capades-ghost{border:2px dashed #c084fc;border-radius:10px;padding:10px;margin-top:10px;color:#e9d5ff;background:rgba(192,132,252,.10);font-size:13px}
#capades-ghost button{margin:6px 6px 0 0;padding:7px 12px;border-radius:999px;border:1px solid #c084fc;background:transparent;color:#e9d5ff;cursor:pointer}
#capades-ghost button.primary{background:#7e22ce;color:#fff}
__CSS__</style></head><body>
<div id="capades-widget"></div>
<div id="capades-ghost" hidden></div>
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
var ghostBar=document.getElementById('capades-ghost');
function ghostReasonKey(r){return r.reason_id+'|'+r.flank;}
function renderGhostBar(){
 if(!mounted||!mounted.proposal){ghostBar.hidden=true;ghostBar.innerHTML='';return;}
 var prop=mounted.proposal;
 ghostBar.hidden=false;ghostBar.innerHTML='';
 var head=document.createElement('strong');
 head.textContent='◐ Suggested rating — unconfirmed. ';
 ghostBar.appendChild(head);
 ghostBar.appendChild(document.createTextNode(
  'The dashed violet suggested rating is a suggestion from what you said'+(prop.basis?': '+prop.basis:'')+
  '. Your solid marker is your confirmed position; nothing is recorded until you confirm. '+
  'Drag to adjust first if you like, tap pole labels to include or exclude inferred reasons (◐), or dismiss it.'));
 if(mounted.adjusted){
  var adj=document.createElement('div');
  adj.textContent='Adjusted — Confirm saves your version, Dismiss discards both the suggested rating and the adjustment.';
  ghostBar.appendChild(adj);
 }
 var confirm=document.createElement('button');
 confirm.type='button';confirm.className='primary';
 confirm.textContent=mounted.adjusted?'Confirm my adjusted rating':'Confirm suggested rating';
 confirm.addEventListener('click',confirmGhost);
 var dismiss=document.createElement('button');
 dismiss.type='button';dismiss.textContent='Dismiss suggested rating';
 dismiss.addEventListener('click',dismissGhost);
 ghostBar.appendChild(document.createElement('br'));
 ghostBar.appendChild(confirm);ghostBar.appendChild(dismiss);
 reportHeight();
}
function ghostFlankBag(topic,flank,value){
 if(value.poles){var bag={intensity:value.intensity==null?100:value.intensity};
  Object.keys(value.poles).forEach(function(k){bag[k]=value.poles[k];});return bag;}
 var lean=value.leaning,app=value.appetite;
 if(flank==='give')return{give:lean,giveIntensity:app,intensity:app};
 if(flank==='receive')return{receive:lean,receiveIntensity:app,intensity:app};
 var poles=(topic.poles&&topic.poles.length)?topic.poles:[{key:'self'}];
 var out={intensity:app};
 poles.forEach(function(pole,i){
  var at=poles.length===1?0:-100+200*i/(poles.length-1);
  var span=poles.length===1?200:200/(poles.length-1);
  var w=Math.max(0,1-Math.abs(lean-at)/span);
  out[pole.key]=poles.length===1?lean:Math.round(app*w);
 });
 return out;
}
function confirmGhost(){
 if(!mounted||!mounted.proposal)return;
 var prop=mounted.proposal,stance,detail;
 if(mounted.adjusted){stance=mounted.adjusted.raw;detail=mounted.adjusted.detail;}
 else{
  stance=prop.prior_stance?JSON.parse(JSON.stringify(prop.prior_stance)):{};
  detail={adv:mounted.seed.adv==null?null:mounted.seed.adv,
   rec:mounted.seed.rec==null?null:mounted.seed.rec,
   advApp:mounted.seed.adv_app==null?null:mounted.seed.adv_app,
   recApp:mounted.seed.rec_app==null?null:mounted.seed.rec_app};
  Object.keys(prop.flanks||{}).forEach(function(flank){
   var value=prop.flanks[flank];
   var bagKey=flank==='give'?'advocacy':flank==='receive'?'receptivity':flank;
   stance[bagKey]=ghostFlankBag(mounted.topic,flank,value);
   if(value.leaning!=null){
    if(bagKey==='advocacy'){detail.adv=value.leaning;detail.advApp=value.appetite;}
    else{detail.rec=value.leaning;detail.recApp=value.appetite;}
   }else if(value.poles&&Object.keys(value.poles).length===1){
    /* Sole-pole poles payload (m110): leaning is the pole value,
       appetite the intensity or the leaning itself. */
    var soleLean=value.poles[Object.keys(value.poles)[0]];
    var soleApp=value.intensity!=null?value.intensity:soleLean;
    if(bagKey==='advocacy'){detail.adv=soleLean;detail.advApp=soleApp;}
    else{detail.rec=soleLean;detail.recApp=soleApp;}
   }else if(value.intensity!=null){
    if(bagKey==='advocacy')detail.advApp=value.intensity;else detail.recApp=value.intensity;
   }
  });
 }
 var included=(prop.reasons||[]).filter(function(r){
  return mounted.reasonIncluded[ghostReasonKey(r)]!==false;});
 if(stance&&typeof stance==='object'){
  if(included.length)stance.influential_reasons=included;
  stance.ghost_provenance={source:'ghost-confirmed',client_id:prop.client_id,basis:prop.basis};
 }
 var payload={skin:mounted.skin,topic_id:mounted.topicId,stance:stance,detail:detail,
  receipt:'ghost confirmed by participant'};
 if(mounted.roomBinding)payload.room_binding=mounted.roomBinding;
 if(mounted.profileUuid)payload.profile_uuid=mounted.profileUuid;
 mounted.proposal=null;mounted.adjusted=null;renderGhostBar();
 save(payload);
 setStatus('Suggested rating confirmed — saving your rating.');
}
function dismissGhost(){
 if(!mounted||!mounted.proposal)return;
 var again=mounted.mountArgs;
 mounted.proposal=null;mounted.adjusted=null;
 mountFrom({skin:again.skin,topic:again.topic,seed:again.seed,
  room_binding:again.room_binding,profile_uuid:again.profile_uuid});
 setStatus('Suggested rating dismissed — nothing was recorded.');
}
function mountFrom(p){if(!p||!p.topic)return;var skin=p.skin||'questcapades',topic=p.topic,seed=p.seed||{};
 mounted={skin:skin,topicId:topic.id,topic:topic,seed:seed,
  roomBinding:p.room_binding||null,profileUuid:p.profile_uuid||null,
  proposal:p.proposal||null,adjusted:null,reasonIncluded:{},mountArgs:p};
 if(mounted.proposal)(mounted.proposal.reasons||[]).forEach(function(r){
  mounted.reasonIncluded[ghostReasonKey(r)]=true;});
 window.SXPlacardWidget.mount(document.getElementById('capades-widget'),{
  skin:skin,topicId:topic.id,topic:topic,
  adv:seed.adv==null?null:seed.adv,rec:seed.rec==null?null:seed.rec,
  advApp:seed.adv_app==null?null:seed.adv_app,recApp:seed.rec_app==null?null:seed.rec_app,
  advPoles:seed.adv_poles||null,recPoles:seed.rec_poles||null,embed:true,
  ghost:p.ghost||null,
  getReasonState:function(reasonId,poleKey,flank){
   if(!mounted||!mounted.proposal)return{};
   var found=null;
   (mounted.proposal.reasons||[]).forEach(function(r){
    if(r.reason_id===reasonId&&r.flank===flank)found=r;});
   return found?{inferred:true,
    inferredIncluded:mounted.reasonIncluded[ghostReasonKey(found)]!==false}:{};
  },
  onReasonToggle:function(ref){
   if(!mounted||!mounted.proposal)return false;
   var key=ref.reasonId+'|'+ref.flank,found=false;
   (mounted.proposal.reasons||[]).forEach(function(r){
    if(ghostReasonKey(r)===key)found=true;});
   if(!found)return false;
   mounted.reasonIncluded[key]=mounted.reasonIncluded[key]===false;
   return true;
  },
  onChange:function(raw,detail){if(!mounted)return;
   if(mounted.proposal){
    /* Adjusting a ghost is provisional too: dragging moves the
       candidate, Confirm alone commits it. */
    mounted.adjusted={raw:raw,detail:detail};renderGhostBar();return;
   }
   var r=document.querySelector('.pw-receipt');
   var payload={skin:mounted.skin,topic_id:mounted.topicId,stance:raw,detail:detail,receipt:r?r.textContent:''};
   if(mounted.roomBinding)payload.room_binding=mounted.roomBinding;
   if(mounted.profileUuid)payload.profile_uuid=mounted.profileUuid;
   save(payload);},
  onError:function(m){setStatus(m);}});
 renderGhostBar();
 setStatus(mounted.proposal?'A ghost suggestion is showing — confirm, adjust, or dismiss it.':'');
 setTimeout(reportHeight,50);setTimeout(reportHeight,350);}
function tryOpenAi(){if(!window.openai)return false;
 var meta=window.openai.toolResponseMetadata||{},out=window.openai.toolOutput||{};
 if(meta.topic){mountFrom({skin:out.skin,topic:meta.topic,seed:meta.seed,
   ghost:meta.ghost,proposal:meta.proposal,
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
    ghost:meta.ghost,proposal:meta.proposal,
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


/* Ghost suggested ratings (Dance inference ruling, 2026-12-17):
   inference is allowed, committing unconfirmed inference is not.
   propose_rating validates a provisional proposal against the
   topic's actual shape: give/receive only on give/receive topics,
   advocacy/receptivity elsewhere, the two flanks always separate,
   a missing flank stays unset (never neutral, never invented),
   shape topics take exact pole values, and inferred reasons are
   exact recorded reason IDs on their recorded pole/flank. */
function ghost_topic_kind(array $topic): string {
    $widget = (string)($topic['widget'] ?? '');
    $type = (string)($topic['type'] ?? '');
    $poles = is_array($topic['poles'] ?? null) ? $topic['poles'] : [];
    $keys = array_map(function ($pole) { return (string)($pole['key'] ?? ''); }, $poles);
    if ($type === 'give_receive' || $keys === ['give', 'receive']) return 'give_receive';
    if ($type === 'single') return 'single';
    /* m110: a one-pole monopole-slider IS a single-pole topic on the
       phone (placard shapeOf: monopole + 1 pole = single, drawn from
       leaning+appetite). Classifying it 'shape' here rejected
       leaning/appetite and accepted poles/intensity, which the phone
       then could not draw — panel showed, suggested puck missing. */
    if ($widget === 'monopole-slider' && count($keys) === 1) return 'single';
    if (in_array($widget, ['triangle', 'quad-compass', 'linear-sliders',
            'trilinear-sliders', 'quad-sliders', 'monopole-slider',
            'diamond', 'star-radar', 'hexad-radar', 'heptad-radar',
            'octad-radar', 'nonad-radar', 'decad-radar'], true)) return 'shape';
    return 'cross';
}

function ghost_number($raw, string $what): int {
    if (is_bool($raw) || !is_numeric($raw) || !is_finite((float)$raw)
        || (float)$raw < -100 || (float)$raw > 100) {
        throw new RuntimeException($what . ' must be a number from -100 to 100');
    }
    return (int)round((float)$raw);
}

function normalize_ghost_proposal(array $topic, array $args, bool $roomBound): array {
    $kind = ghost_topic_kind($topic);
    $participant = trim(preg_replace('/\s+/', ' ',
        (string)($args['participant'] ?? '')));
    $placeholder = in_array(strtolower($participant),
        ['', 'a participant', 'anonymous', 'veiled', 'guest',
         'participant', 'unknown', 'someone'], true);
    if ($roomBound && $placeholder) {
        throw new RuntimeException('propose_rating needs the exact profile username of a '
            . 'named, non-Veiled participant; a Veiled or unnamed participant cannot be '
            . 'addressed and no proposal was posted');
    }
    if (!$roomBound && $participant !== '' && $placeholder) {
        throw new RuntimeException('participant must be a real name or omitted in a solo chat');
    }
    if (mb_strlen($participant) > 80) {
        throw new RuntimeException('participant username is too long');
    }
    $clientId = (string)($args['client_id'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_.:-]{1,80}$/', $clientId)) {
        throw new RuntimeException('client_id must be a stable idempotency id for this proposal');
    }
    $basis = trim(preg_replace('/\s+/', ' ', (string)($args['basis'] ?? '')));
    if ($basis === '' || mb_strlen($basis) > 300) {
        throw new RuntimeException('basis must name the attributed testimony the inference '
            . 'rests on, 1-300 characters; on thin evidence abstain instead of proposing');
    }
    $provenance = strtolower((string)($args['provenance'] ?? 'facilitator-inference'));
    if ($provenance !== 'facilitator-inference') {
        throw new RuntimeException('provenance must be facilitator-inference; a proposal is '
            . 'never participant testimony until the participant confirms it');
    }
    $allowed = $kind === 'give_receive' ? ['give', 'receive'] : ['advocacy', 'receptivity'];
    $forbidden = $kind === 'give_receive' ? ['advocacy', 'receptivity'] : ['give', 'receive'];
    foreach ($forbidden as $flank) {
        if (isset($args[$flank])) {
            throw new RuntimeException($kind === 'give_receive'
                ? 'this is a give/receive topic: propose give and/or receive, never advocacy/receptivity'
                : 'this is not a give/receive topic: propose advocacy and/or receptivity, never give/receive');
        }
    }
    $poleKeys = [];
    foreach (($topic['poles'] ?? []) as $pole) {
        if (!empty($pole['key'])) $poleKeys[] = (string)$pole['key'];
    }
    $flanks = [];
    foreach ($allowed as $flank) {
        if (!isset($args[$flank])) continue; // unset flank stays unset
        $raw = $args[$flank];
        if (!is_array($raw)) {
            throw new RuntimeException($flank . ' must be an object with leaning+appetite'
                . ($kind === 'shape' ? ' or poles+intensity' : ''));
        }
        if ($kind === 'shape') {
            if (isset($raw['leaning']) || isset($raw['appetite'])) {
                throw new RuntimeException($flank . ' on this shape topic takes poles '
                    . '(exact pole keys) plus optional intensity, not leaning/appetite');
            }
            $rawPoles = $raw['poles'] ?? null;
            if (!is_array($rawPoles)) {
                throw new RuntimeException($flank . '.poles must give every pole an exact value');
            }
            $poles = [];
            foreach ($rawPoles as $key => $value) {
                if (!in_array((string)$key, $poleKeys, true)) {
                    throw new RuntimeException('unknown pole_key for this topic: ' . $key);
                }
                $poles[(string)$key] = ghost_number($value, $flank . ' pole ' . $key);
            }
            foreach ($poleKeys as $key) {
                if (!array_key_exists($key, $poles)) {
                    throw new RuntimeException($flank . '.poles is missing pole ' . $key
                        . '; give every pole or omit the flank entirely');
                }
            }
            $flanks[$flank] = ['poles' => $poles,
                'intensity' => isset($raw['intensity'])
                    ? ghost_number($raw['intensity'], $flank . ' intensity') : 100];
        } else {
            if (isset($raw['poles'])) {
                /* Accept poles+intensity on a line topic too and
                   normalize to leaning/appetite (m110): facilitators
                   who learned the shape form for a single-pole topic
                   must not strand an invisible suggestion. Sole pole
                   is the leaning; two poles lean by difference;
                   appetite is intensity, else the leaning itself. */
                $rawPoles = $raw['poles'];
                if (!is_array($rawPoles) || $rawPoles === []) {
                    throw new RuntimeException($flank . '.poles must give the pole value(s)');
                }
                $vals = [];
                foreach ($poleKeys as $key) {
                    if (array_key_exists($key, $rawPoles)) {
                        $vals[] = ghost_number($rawPoles[$key], $flank . ' pole ' . $key);
                    }
                }
                if (count($vals) !== count($rawPoles) && !(count($poleKeys) === 1 && count($rawPoles) === 1)) {
                    throw new RuntimeException('unknown pole_key for this topic');
                }
                if (count($vals) === 0 && count($rawPoles) === 1) {
                    $vals[] = ghost_number(reset($rawPoles), $flank . ' pole');
                }
                if (count($vals) === 0 || count($vals) > 2) {
                    throw new RuntimeException($flank . ' on this topic takes leaning+appetite');
                }
                $leaning = count($vals) === 1 ? $vals[0]
                    : (int)round(($vals[1] - $vals[0]) / 2);
                $flanks[$flank] = [
                    'leaning' => $leaning,
                    'appetite' => isset($raw['intensity'])
                        ? ghost_number($raw['intensity'], $flank . ' intensity')
                        : $leaning,
                ];
                continue;
            }
            if (!isset($raw['leaning']) || !isset($raw['appetite'])) {
                throw new RuntimeException($flank . ' needs both leaning and appetite, '
                    . 'or omit the flank entirely (missing is no position, never neutral)');
            }
            $flanks[$flank] = [
                'leaning' => ghost_number($raw['leaning'], $flank . ' leaning'),
                'appetite' => ghost_number($raw['appetite'], $flank . ' appetite'),
            ];
        }
    }
    $reasons = [];
    if (isset($args['reasons']) && $args['reasons'] !== []) {
        if (!is_array($args['reasons'])) {
            throw new RuntimeException('reasons must be an array of {reason_id, pole_key, flank}');
        }
        $withState = array_map(function ($r) {
            if (is_array($r) && !isset($r['state'])) $r['state'] = 'discussed';
            return $r;
        }, $args['reasons']);
        foreach (normalize_reason_refs($topic, $withState, 'add') as $ref) {
            if (!in_array($ref['flank'], $allowed, true)) {
                throw new RuntimeException($kind === 'give_receive'
                    ? 'inferred reasons on this topic take flank give or receive'
                    : 'inferred reasons on this topic take flank advocacy or receptivity');
            }
            $reasons[] = ['reason_id' => $ref['reason_id'],
                          'pole_key' => $ref['pole_key'],
                          'flank' => $ref['flank']];
        }
    }
    if (!$flanks && !$reasons) {
        throw new RuntimeException('propose at least one flank or one inferred reason; '
            . 'on thin evidence abstain (insufficient_evidence) instead');
    }
    return [
        'client_id' => $clientId,
        'participant' => $participant !== '' ? $participant : null,
        'flanks' => $flanks,
        'reasons' => $reasons,
        'basis' => $basis,
        'provenance' => $provenance,
        'kind' => $kind,
    ];
}

/* Solo ghost seed: the person's own latest confirmed reading, so
   the dashed ghost draws beside their solid marker and confirming
   one flank never erases the other. Detail (leaning/appetite per
   flank) rides record_rating going forward; older rows seed from
   their stance bags best-effort. Widget-only (_meta): rating
   values never enter the model-visible result. */
function ghost_solo_seed(array $topic, ?array $row): array {
    $seed = ['adv' => null, 'rec' => null, 'adv_app' => null, 'rec_app' => null,
             'adv_poles' => null, 'rec_poles' => null];
    if (!$row) return $seed;
    $detail = is_array($row['detail'] ?? null) ? $row['detail'] : null;
    if ($detail) {
        $seed['adv'] = $detail['adv'] ?? null;
        $seed['rec'] = $detail['rec'] ?? null;
        $seed['adv_app'] = $detail['advApp'] ?? null;
        $seed['rec_app'] = $detail['recApp'] ?? null;
        return $seed;
    }
    $stance = is_array($row['stance'] ?? null) ? $row['stance'] : [];
    $kind = ghost_topic_kind($topic);
    $poleKeys = [];
    foreach (($topic['poles'] ?? []) as $pole) {
        if (!empty($pole['key'])) $poleKeys[] = (string)$pole['key'];
    }
    foreach (['advocacy' => ['adv', 'adv_app', 'adv_poles'],
              'receptivity' => ['rec', 'rec_app', 'rec_poles']] as $flank => $fields) {
        $bag = is_array($stance[$flank] ?? null) ? $stance[$flank] : null;
        if (!$bag) continue;
        $poleVals = [];
        foreach ($bag as $k => $v) {
            if ($k !== 'intensity' && is_numeric($v)) $poleVals[(string)$k] = (int)round((float)$v);
        }
        if (!$poleVals) continue; // intensity-only bag = unrated flank
        if ($kind === 'shape') {
            $parts = [];
            foreach ($poleKeys as $key) {
                if (isset($poleVals[$key])) $parts[] = $key . ':' . $poleVals[$key];
            }
            $seed[$fields[2]] = $parts ? implode(',', $parts) : null;
            $seed[$fields[1]] = isset($bag['intensity']) ? (int)$bag['intensity'] : 100;
        } elseif ($kind === 'give_receive') {
            $own = $flank === 'advocacy' ? 'give' : 'receive';
            if (isset($poleVals[$own])) {
                $seed[$fields[0]] = $poleVals[$own];
                $seed[$fields[1]] = isset($bag['intensity'])
                    ? (int)$bag['intensity'] : $poleVals[$own];
            }
        } else {
            $app = isset($bag['intensity']) ? (int)$bag['intensity'] : 0;
            $seed[$fields[1]] = $app;
            if (isset($poleVals['line'])) {
                $seed[$fields[0]] = $poleVals['line'];
            } elseif ($app !== 0 && count($poleKeys) >= 2) {
                $num = 0.0; $den = 0.0;
                foreach ($poleKeys as $i => $key) {
                    $w = max(0.0, ($poleVals[$key] ?? 0) / $app);
                    $pos = count($poleKeys) === 1 ? 0
                        : -100 + 200 * $i / (count($poleKeys) - 1);
                    $num += $w * $pos; $den += $w;
                }
                $seed[$fields[0]] = $den > 0 ? (int)round($num / $den) : null;
            }
        }
    }
    return $seed;
}

