"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { phpBin } = require("./helpers/shared.cjs");
const lg = require("../app/js/modules/10k-life-groups.js");
const room = fs.readFileSync(
  "app/js/modules/10h-sentinel-room.js", "utf8");
const bundle = fs.readFileSync("app/data/build-bundle.py", "utf8");
const php = fs.readFileSync(
  "site-tree/public_html/mcp-server/life-groups.php", "utf8");

test("cast: life members paired, strangers never assigned in", () => {
  const roster = ["a","b","c","d","x1","x2","x3","x4","x5","x6"];
  const plan = lg.planCast(roster,
    [{ id: "lg1", label: "Table group",
       memberKeys: ["a","b","c","d"], guestKeys: [] }],
    { size: 3 });
  const life = plan.sessions.find(s => s.kind === "life");
  assert.deepEqual(life.memberKeys, ["a","b","c","d"]);
  for (const s of plan.sessions.filter(s => s.kind !== "life"))
    for (const k of s.memberKeys)
      assert.ok(!["a","b","c","d"].includes(k));
  const placed = plan.sessions.flatMap(s => s.memberKeys);
  assert.equal(new Set(placed).size, roster.length);
});
test("cast: thin groups merge, lone thin sits out, no strangers", () => {
  const plan = lg.planCast(
    ["a","b","c","d","e","x1","x2","x3"],
    [{ id: "lg1", label: "One", memberKeys: ["a","b"] },
     { id: "lg2", label: "Two", memberKeys: ["c"] },
     { id: "lg3", label: "Three", memberKeys: ["d","e"] }],
    { size: 3 });
  const merged = plan.sessions.find(s => s.kind === "life-merged");
  assert.ok(merged);
  assert.deepEqual(merged.groupIds, ["lg1","lg2"]);
  assert.equal(plan.sitOut.length, 1);
  assert.equal(plan.sitOut[0].groupId, "lg3");
  for (const s of plan.sessions)
    if (s.kind.startsWith("life"))
      for (const k of s.memberKeys)
        assert.ok(!k.startsWith("x"), "stranger in life session");
});
test("cast: invited guest rides along, spots honor preference", () => {
  const plan = lg.planCast(["a","b","c","guest1"],
    [{ id: "lg1", label: "G", memberKeys: ["a","b","c"],
       guestKeys: ["guest1"], preferredSpot: "Corner table" }],
    { size: 5, spots: [{ label: "Big room", capacity: 20 },
        { label: "Corner table", capacity: 6 }] });
  const life = plan.sessions.find(s => s.kind === "life");
  assert.deepEqual(life.guestKeys, ["guest1"]);
  assert.equal(life.spot, "Corner table");
});
test("panel: no vote on forming, opt-in quiet, park for after", () => {
  global.window = global.window || {};
  const s = { role: "participant", code: "T1", name: "Sam",
    _lg: { groupId: "lg-1", joinToken: "t", memberKey: "seat-1",
      view: { label: "G", kind: "breakout", status: "surfaced",
        member_count: 4, you_are: "visitor",
        intent_life: true, trial_sessions: 4,
        candidates: [{ start: "2026-12-28T18:00:00Z",
          place: "Chili's", mode: "hybrid" }], tally: [] } } };
  const html = lg.panelHtml(s, {});
  assert.ok(html.includes("data-lg-optin"));
  assert.ok(html.includes("Nobody votes on forming"));
  assert.ok(html.includes("data-lg-vote"));
  assert.ok(!html.includes("data-lg-form-vote"));
});
test("wiring: bundle twice, room clicks, convergence panel", () => {
  assert.equal(bundle.split("10k-life-groups.js").length - 1, 2);
  assert.ok(room.includes("data-lg-optin"));
  assert.ok(room.includes("sxLifeGroups.handle"));
  const conv = fs.readFileSync(
    "app/js/modules/10j-convergence.js", "utf8");
  assert.ok(conv.includes("sxLifeGroups.panelHtml"));
});
test("server: persistent record lifecycle via php", () => {
  const script = `
    $GLOBALS['__dir'] = sys_get_temp_dir() . '/lgtest' . getmypid();
    @mkdir($GLOBALS['__dir'], 0700, true);
    function cap_ensure_private() { return $GLOBALS['__dir']; }
    function cap_private_dir() { return $GLOBALS['__dir']; }
    function cap_token($b = 32) { return bin2hex(random_bytes($b)); }
    function cap_hash($s) { return hash('sha256', $s); }
    function cap_store_update($name, $fn) {
      $f = $GLOBALS['__dir'] . '/' . $name . '.json';
      $d = is_file($f) ? json_decode(file_get_contents($f), true) : [];
      if (!is_array($d)) $d = [];
      $r = $fn($d); file_put_contents($f, json_encode($d)); return $r;
    }
    function cap_store_read($name) {
      $f = $GLOBALS['__dir'] . '/' . $name . '.json';
      return is_file($f) ? (json_decode(file_get_contents($f), true) ?: []) : [];
    }
    define('CAP_SCOPES', ['capades.read','capades.write']);
    require 'site-tree/public_html/mcp-server/life-groups.php';
    $c = cap_lg_action(['action'=>'lg_congregation_create','label'=>'Assembly']);
    $g = cap_lg_action(['action'=>'lg_group_create',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key'],
      'label'=>'Table 4','intent_life'=>true]);
    assert($g['kind'] === 'breakout');
    $early = cap_lg_action(['action'=>'lg_optin','group_id'=>$g['group_id'],
      'join_token'=>$g['join_token'],'member_key'=>'seat-aaa','label'=>'Ana']);
    assert(isset($early['error'])); // not surfaced yet
    cap_lg_action(['action'=>'lg_spots_set',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key'],
      'spots'=>[['label'=>'Corner table','capacity'=>6]]]);
    cap_lg_action(['action'=>'lg_surface','group_id'=>$g['group_id'],
      'cohost_key'=>$g['cohost_key'],
      'candidates'=>[['start'=>'2026-12-28T18:00:00Z','place'=>"Chili's",'mode'=>'hybrid']]]);
    $v1 = cap_lg_action(['action'=>'lg_optin','group_id'=>$g['group_id'],
      'join_token'=>$g['join_token'],'member_key'=>'seat-aaa','label'=>'Ana']);
    $v2 = cap_lg_action(['action'=>'lg_optin','group_id'=>$g['group_id'],
      'join_token'=>$g['join_token'],'member_key'=>'seat-bbb','label'=>'Ben']);
    assert($v2['kind'] === 'life' && $v2['status'] === 'life');
    $guestBad = cap_lg_action(['action'=>'lg_guest_admit',
      'group_id'=>$g['group_id'],'member_key'=>'seat-xxx','label'=>'X']);
    assert(isset($guestBad['error'])); // uninvited stranger refused
    $guest = cap_lg_action(['action'=>'lg_guest_admit',
      'group_id'=>$g['group_id'],'member_key'=>'seat-ggg','label'=>'Gus',
      'invited_by'=>'seat-aaa']);
    assert($guest['you_are'] === 'guest' && !isset($guest['carryover']));
    cap_lg_action(['action'=>'lg_update','group_id'=>$g['group_id'],
      'member_key'=>'seat-aaa','carryover'=>['bring the map'],
      'commitments'=>['call Ben'],'share_profile'=>true]);
    cap_lg_action(['action'=>'lg_vote','group_id'=>$g['group_id'],
      'member_key'=>'seat-aaa',
      'answers'=>[['candidate'=>0,'state'=>'yes']]]);
    $done = cap_lg_action(['action'=>'lg_culminate',
      'group_id'=>$g['group_id'],'host_key'=>$c['host_key']]);
    assert($done['next_meeting']['place'] === "Chili's");
    cap_lg_action(['action'=>'lg_park','group_id'=>$g['group_id'],
      'member_key'=>'seat-bbb','text'=>'after?','to'=>'facilitator']);
    $parked = cap_lg_action(['action'=>'lg_parked',
      'group_id'=>$g['group_id'],'member_key'=>'seat-aaa']);
    assert(count($parked['parked']) === 1);
    $roster = cap_lg_action(['action'=>'lg_roster',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key']]);
    assert($roster['groups'][0]['member_count'] === 2);
    assert(!isset($roster['groups'][0]['carryover']));
    assert($roster['spots'][0]['label'] === 'Corner table');
    cap_lg_action(['action'=>'lg_spot_assign','group_id'=>$g['group_id'],
      'host_key'=>$c['host_key'],'spot'=>'Corner table','preferred'=>true]);
    $inv = cap_lg_action(['action'=>'lg_agent_invite',
      'group_id'=>$g['group_id'],'cohost_key'=>$g['cohost_key']]);
    $red = cap_lg_action(['action'=>'lg_agent_redeem',
      'group_id'=>$g['group_id'],'invite_token'=>$inv['invite_token']]);
    assert($inv['cohost_status'] === 'pending');
    assert(strpos($inv['copy_prompt'], 'agent_redeem') !== false);
    assert($red['role'] === 'cohost-agent');
    assert($red['cohost_status'] === 'confirmed');
    assert($red['phase'] === 'large_room');
    $ph = cap_lg_action(['action'=>'lg_agent_phase',
      'group_id'=>$g['group_id'],'cohost_key'=>$g['cohost_key'],
      'phase'=>'breakout']);
    assert(strpos($ph['scope'], 'narrowed') !== false);
    $ph = cap_lg_action(['action'=>'lg_agent_phase',
      'group_id'=>$g['group_id'],'cohost_key'=>$g['cohost_key'],
      'phase'=>'reconvene','themes'=>['trust surfaced'],
      'pulse_shape'=>'capacity dipping']);
    assert($ph['aggregate_report']['themes'][0] === 'trust surfaced');
    $aj = cap_lg_action(['action'=>'lg_agent_join',
      'group_id'=>$g['group_id'],'member_key'=>'seat-aaa',
      'agent_label'=>'Ana agent']);
    assert($aj['silent'] && $aj['disclosed']
      && $aj['scope'] === 'owner-seat');
    $pick = cap_lg_action(['action'=>'lg_cohost_picker',
      'group_id'=>$g['group_id'],'host_key'=>$c['host_key']]);
    assert(count($pick['candidates']) === 1);
    assert($pick['candidates'][0]['member_key'] === 'seat-aaa');
    $again = cap_lg_action(['action'=>'lg_agent_redeem',
      'group_id'=>$g['group_id'],'invite_token'=>$inv['invite_token']]);
    assert(isset($again['error']));
    $g2 = cap_lg_action(['action'=>'lg_group_create',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key'],
      'label'=>'Age group','group_type'=>'age']);
    cap_lg_action(['action'=>'lg_surface','group_id'=>$g2['group_id'],
      'cohost_key'=>$g2['cohost_key']]);
    $age = cap_lg_action(['action'=>'lg_optin','group_id'=>$g2['group_id'],
      'join_token'=>$g2['join_token'],'member_key'=>'seat-aaa','label'=>'Ana']);
    assert(!isset($age['error'])); // different type: fine
    $g3 = cap_lg_action(['action'=>'lg_group_create',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key'],
      'label'=>'Other general']);
    cap_lg_action(['action'=>'lg_surface','group_id'=>$g3['group_id'],
      'cohost_key'=>$g3['cohost_key']]);
    $dupe = cap_lg_action(['action'=>'lg_optin','group_id'=>$g3['group_id'],
      'join_token'=>$g3['join_token'],'member_key'=>'seat-aaa','label'=>'Ana']);
    assert(isset($dupe['error'])); // second general life group refused
    $sub = cap_lg_action(['action'=>'lg_subgroup_roster',
      'group_id'=>$g['group_id'],'cohost_key'=>$g['cohost_key']]);
    assert(count($sub['members']) === 2);
    $subBad = cap_lg_action(['action'=>'lg_subgroup_roster',
      'group_id'=>$g['group_id'],'member_key'=>'seat-aaa']);
    assert(isset($subBad['error']));
    cap_lg_action(['action'=>'lg_flag_misfit','group_id'=>$g['group_id'],
      'cohost_key'=>$g['cohost_key'],'member_key'=>'seat-bbb',
      'note'=>'misfit']);
    $flags = cap_lg_action(['action'=>'lg_flags',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key']]);
    assert(count($flags['flags']) === 1);
    $full = cap_lg_action(['action'=>'lg_full_roster',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key']]);
    assert(count($full['groups']) >= 3);
    $moved = cap_lg_action(['action'=>'lg_resort',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key'],
      'from_group_id'=>$g['group_id'],'to_group_id'=>$g3['group_id'],
      'member_key'=>'seat-bbb']);
    assert($moved['moved'] === true);
    $flags2 = cap_lg_action(['action'=>'lg_flags',
      'congregation_id'=>$c['congregation_id'],'host_key'=>$c['host_key']]);
    assert(count($flags2['flags']) === 0);
    cap_lg_action(['action'=>'lg_leave','group_id'=>$g['group_id'],
      'member_key'=>'seat-bbb']);
    $view = cap_lg_action(['action'=>'lg_get','group_id'=>$g['group_id'],
      'join_token'=>$g['join_token'],'member_key'=>'seat-aaa']);
    assert($view['member_count'] === 1);
    assert($view['spot'] === 'Corner table');
    echo "LG-OK\\n";
  `;
  const out = execFileSync(phpBin(),
    ["-d", "zend.assertions=1", "-d", "assert.exception=1",
     "-r", script], { encoding: "utf8" });
  assert.ok(out.includes("LG-OK"), out);
});
test("php lint + tool def", () => {
  execFileSync(phpBin(), ["-l",
    "site-tree/public_html/mcp-server/life-groups.php"]);
  assert.ok(php.includes("'life_group'"));
  assert.ok(php.includes("NO vote on forming") ||
    php.includes("no vote on forming"));
});

test("cast: split type filters pairing", () => {
  const plan = lg.planCast(["a","b","c","d","e","f"],
    [{ id: "age1", label: "Age", type: "age",
       memberKeys: ["a","b","c"] },
     { id: "proc1", label: "Proc", type: "processing",
       memberKeys: ["a","d","e"] }],
    { size: 3, splitType: "age" });
  const life = plan.sessions.filter(s => s.kind === "life");
  assert.equal(life.length, 1);
  assert.deepEqual(life[0].memberKeys, ["a","b","c"]);
});
