<?php
declare(strict_types=1);
// Always copy the library into a disposable tree. Never open a real store.
// Copy the WHOLE mcp/ directory (Phase 2 integration): lib.php
// require_once's fifteen sibling modules plus its oauth/rooms/
// ratings seams, so a hand-kept file list silently breaks — that
// is exactly how this script died before it was wired into the suite.
$dir = sys_get_temp_dir().'/ix-'.bin2hex(random_bytes(8));
mkdir($dir.'/public/mcp',0700,true);
foreach (glob(__DIR__.'/../site-tree/public_html/mcp-server/*.php') ?: [] as $src)
    copy($src,$dir.'/public/mcp/'.basename($src));
require $dir.'/public/mcp/lib.php';
register_shutdown_function(function () use ($dir) {
    foreach (['mcp-private','public/mcp'] as $sub) {
        foreach (glob($dir.'/'.$sub.'/*') ?: [] as $path) unlink($path);
        rmdir($dir.'/'.$sub);
    }
    rmdir($dir.'/public');
    rmdir($dir);
});
function check_ix($ok): void {
    if (!$ok) throw new Exception('Interaction test failed');
}
function refused(callable $fn): void {
    try { $fn(); } catch (RuntimeException $e) { return; }
    throw new Exception('Expected rejection');
}
function fixture_point($seat) {return str_repeat(strtoupper($seat[0]),43).'.'.str_repeat('X',43);}
function fixture_box($seat) {return ['sender'=>fixture_point($seat),'iv'=>str_repeat('A',16),'ct'=>str_repeat('B',80)];}
function make_device($seat): array {
    $id=['room_id'=>'session','seat_id'=>$seat];
    $ticket=ix_phone($id+['action'=>'ix_ticket','host_secret'=>'host']);
    $device=$id+['reader'=>bin2hex(random_bytes(32)),'recipient_code'=>cap_hash(fixture_point($seat))];
    $join=$device+$ticket+['action'=>'ix_join','protocol'=>'ix1'];
    check_ix(ix_phone($join)['joined']);
    refused(fn()=>ix_phone($join));
    return $device;
}
function get_cards($device): array {return ix_phone($device+['action'=>'ix_poll']);}
function write_ix($args): array {return ix_call('interaction_write',$args,['subject'=>'dm']);}
function events_ix($args): array {return ix_call('interaction_events',$args,['subject'=>'dm']);}
$room=['room_id'=>'session','room_code'=>'ABCD','host_secret_hash'=>cap_hash('host'),
    'skin'=>'questcapades','status'=>'open','expires_at'=>time()+3600,'agenda'=>[],
    'host_profile_uuid'=>cap_uuid(),'seq'=>0,'acked_seq'=>0,'created_at'=>time(),
    'participants'=>['seats'=>[['seat_id'=>'one'],['seat_id'=>'two'],['seat_id'=>'host']]]];
cap_store_update('rooms',function(&$s) use ($room) {
    $s['rooms']['session']=$room;
    foreach (['a','b'] as $id) $s['bindings'][cap_hash($id)]=[
        'subject'=>'dm','room_id'=>'session','expires_at'=>time()+3600];
});
$before=cap_room_public($room);
$a=make_device('one'); $b=make_device('two'); $host=make_device('host');
$private=['room_binding'=>'a','audience'=>'recipient','recipient_code'=>$a['recipient_code']];
$party=['room_binding'=>'a','audience'=>'party'];
$card=['op'=>'create','id'=>'clue','expected_revision'=>0,'request_id'=>'sendA',
    'title'=>'Only you','kind'=>'question','text'=>'hidden-canary'];
refused(fn()=>write_ix($private+$card));
$wire=array_diff_key($card,array_flip(['title','kind','text']))+['box'=>fixture_box('dm')];
$sent=write_ix($private+$wire);
check_ix($sent['revision']===1 && write_ix($private+$wire)===$sent);
refused(fn()=>write_ix(['text'=>'changed']+$private+$wire));
refused(fn()=>write_ix(['expected_revision'=>0,'op'=>'update','request_id'=>'upd']+$private+$wire));
refused(fn()=>write_ix($party+['recipient_code'=>$a['recipient_code']]+$card));
refused(fn()=>ix_call('interaction_events',$private,['subject'=>'unrelated']));
refused(fn()=>events_ix(['room_binding'=>'b']+$private));
refused(fn()=>get_cards(['reader'=>$host['reader']]+$a));
check_ix(get_cards($a)['recipient'][0]['box']===fixture_box('dm'));
check_ix(write_ix($private+['op'=>'status','id'=>'clue','expected_revision'=>1,'request_id'=>'st1'])['delivery']==='queued');
ix_phone($a+['action'=>'ix_ack','id'=>'clue','revision'=>1]);
check_ix(write_ix($private+['op'=>'status','id'=>'clue','expected_revision'=>1,'request_id'=>'st2'])['delivery']==='recipient_acked');
foreach ([$host,$b] as $other) check_ix(get_cards($other)===['party'=>[],'recipient'=>[]]);
$answer=['action'=>'ix_reply','op'=>'respond','request_id'=>'answerA',
    'audience'=>'recipient','id'=>'clue','expected_revision'=>1,'answer'=>'reply-canary','disclose_to'=>'facilitator'];
refused(fn()=>ix_phone($a+['disclose_to'=>'party']+$answer));
refused(fn()=>ix_phone($a+$answer));
$sealed=array_diff_key($answer,['answer'=>1])+['box'=>fixture_box('one')];
ix_phone($a+$sealed);
ix_phone($a+$sealed);
check_ix(events_ix($party)['events']===[]);
$feed=events_ix($private);
check_ix(count($feed['events'])===1 && $feed['events'][0]['answer']===fixture_box('one'));
check_ix(events_ix($private)===$feed);
refused(fn()=>events_ix($private+['ack_through'=>2]));
$stored=cap_store_read('rooms')['rooms']['session'];
check_ix(cap_room_public($stored)===$before);
foreach (['hidden-canary','reply-canary',$a['reader'],$a['recipient_code']] as $secret)
    check_ix(!str_contains(json_encode($stored),$secret));
check_ix(events_ix($private+['ack_through'=>1])['events']===[]);
write_ix($private+['op'=>'dismiss','request_id'=>'gone','id'=>'clue','expected_revision'=>1]);
check_ix(get_cards($a)['recipient']===[]);
$poll=['kind'=>'allocation','release'=>'together','expected_count'=>2,'rows'=>['East','West'],'budget'=>4,
    'id'=>'route','text'=>'Pick a route','title'=>'Route']+$card;
write_ix($party+$poll);
$vote=['audience'=>'party','id'=>'route','disclose_to'=>'party','answer'=>[1,3]]+$answer;
refused(fn()=>ix_phone($a+['answer'=>[4,1]]+$vote));
ix_phone($a+$vote);
check_ix(get_cards($host)['party'][0]['released']===[] && events_ix($party)['events']===[]);
ix_phone($a+['op'=>'withdraw','request_id'=>'undo']+$vote);
check_ix(!get_cards($a)['party'][0]['answered']);
ix_phone($a+['request_id'=>'again']+$vote);
ix_phone($b+['answer'=>[4,0]]+$vote);
check_ix(events_ix($party)['events']===[]);
check_ix(get_cards($host)['party'][0]['pending_count']===2);
write_ix($party+['id'=>'route','op'=>'close','request_id'=>'finish','expected_revision'=>1]);
check_ix(count(get_cards($host)['party'][0]['released'])===2);
check_ix(count(events_ix($party)['events'][0]['answers'])===2);
refused(fn()=>ix_phone($host+$vote));
$map=['id'=>'mapA','kind'=>'map','rows'=>['Source','Sink'],'points'=>[[20,30],[80,90]],
    'request_id'=>'mapSend','text'=>'Follow the stream']+$card;
write_ix($party+$map);
check_ix(write_ix(array_reverse($party+$map))['revision']===1);
refused(fn()=>write_ix(['op'=>'update','expected_revision'=>1,'request_id'=>'bounds','points'=>[[0,101],[0,0]]]+$party+$map));
check_ix(write_ix(['op'=>'update','expected_revision'=>1,'request_id'=>'edit','title'=>'Revised']+$party+$map)['revision']===2);
refused(fn()=>write_ix(['op'=>'update','expected_revision'=>1,'request_id'=>'late']+$party+$map));
write_ix(array_merge($party,$poll,['id'=>'second','request_id'=>'newPoll','expected_count'=>3]));
ix_phone(['id'=>'second','request_id'=>'secondAnswer']+$a+$vote);
cap_store_update('rooms',function(&$store){
    $r=&$store['rooms']['session']; $r['participants']['seats'][0]['anonymous']=true; ix_prune($r);
});
refused(fn()=>ix_phone(['id'=>'second','request_id'=>'hidden']+$a+$vote));
ix_phone(['id'=>'second','request_id'=>'onlyOne']+$b+$vote);
write_ix($party+['id'=>'second','op'=>'close','request_id'=>'closeSecond','expected_revision'=>1,'expected_count'=>2]);
check_ix(get_cards($host)['party'][2]['released']===[]);
cap_store_update('rooms',function(&$store){
    $r=&$store['rooms']['session'];
    array_shift($r['participants']['seats']); ix_prune($r);
});
refused(fn()=>get_cards($a));
refused(fn()=>events_ix($private));
$rev=ix_phone(['room_id'=>'session','seat_id'=>'host','action'=>'ix_revoke','host_secret'=>'host']);
check_ix($rev['revoked'] && $rev['purged_items']>=0);
refused(fn()=>get_cards($host));
cap_store_update('rooms',function(&$store){
    $r=&$store['rooms']['session']; $r['status']='closed'; ix_close($r);
});
refused(fn()=>get_cards($host));
refused(fn()=>events_ix($party));
check_ix(!str_contains(json_encode(cap_store_read('rooms')),'"ix_'));
echo "Interaction privacy, lifecycle, acknowledgements, consent and close passed on PHP ".PHP_VERSION."\n";
