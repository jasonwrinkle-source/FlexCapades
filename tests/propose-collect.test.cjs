"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { requirePhp } = require("./helpers/php-harness.cjs");

test("wiring: flat additive tool, full description, charter", () => {
  /* Phase 2 slice A: endpoint source = mcp.php + tool-schema.php + tool-registry.php. */
  const mcp = fs.readFileSync("site-tree/public_html/mcp-server/mcp.php", "utf8")
    + fs.readFileSync("site-tree/public_html/mcp-server/tool-schema.php", "utf8")
    + fs.readFileSync("site-tree/public_html/mcp-server/tool-registry.php", "utf8");
  const pc = fs.readFileSync(
    "site-tree/public_html/mcp-server/propose-collect.php", "utf8");
  const cal = fs.readFileSync("site-tree/public_html/mcp-server/calendar.php", "utf8");
  assert.ok(mcp.includes("cap_propose_collect_tool_defs()"));
  assert.ok(mcp.includes("'propose_collect' => ['scope' => 'capades.write'"));
  assert.ok(pc.includes("never auto-canonical"));
  assert.ok(pc.includes("aggregate themes only"));
  assert.ok(pc.includes("subject_topics") && pc.includes("skin_draft"));
  // calendar is a specialization of the shared core
  assert.ok(cal.includes("cap_pc_tally") && cal.includes("cap_pc_answers"));
  // existing calendar tools untouched in name
  for (const n of ["calendar_availability", "calendar_decree",
                   "calendar_respond"])
    assert.ok(cal.includes(`'name' => '${n}'`), n);
});

test("lifecycle: propose, collect, filter up, rule, aggregate", () => {
  const script = `
    $GLOBALS['__dir'] = sys_get_temp_dir() . '/pctest' . getmypid();
    @mkdir($GLOBALS['__dir'], 0700, true);
    function cap_ensure_private() { return $GLOBALS['__dir']; }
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
    function cap_mail_member($s, $sub) { return null; }
    define('CAP_SCOPES', ['capades.read','capades.write']);
    require 'site-tree/public_html/mcp-server/propose-collect.php';
    require 'site-tree/public_html/mcp-server/calendar.php';
    $auth = ['subject' => 'person-1'];
    $auth2 = ['subject' => 'person-2'];
    // map proposal needs labeled depth
    try { cap_pc_propose($auth, ['kind'=>'map','title'=>'Grief map']);
      assert(false); } catch (RuntimeException $e) {}
    $m = cap_pc_propose($auth, ['kind'=>'map','depth'=>'subject',
      'title'=>'Grief and mourning','origin'=>'Table 4']);
    assert($m['depth'] === 'subject' && $m['level'] === 'subgroup');
    $t = cap_pc_propose($auth, ['kind'=>'topic','skin'=>'questcapades',
      'title'=>'Trust at the table','detail'=>'What builds it?']);
    $pid = $t['proposal_id'];
    cap_pc_respond($auth, ['proposal_id'=>$pid,'role'=>'cohost',
      'answers'=>[['candidate'=>0,'state'=>'yes','reason'=>'keeps surfacing']]]);
    $v = cap_pc_respond($auth2, ['proposal_id'=>$pid,
      'answers'=>[['candidate'=>0,'state'=>'maybe']]]);
    assert($v['candidates'][0]['weighted_score'] === 2.5);
    // cannot rule from subgroup
    try { cap_pc_rule($auth, ['proposal_id'=>$pid,
      'decision'=>'accepted_as_proposal']); assert(false); }
    catch (RuntimeException $e) {}
    $v = cap_pc_advance($auth, ['proposal_id'=>$pid]);
    assert($v['level'] === 'large_group' && $v['responses'] === 0);
    assert($v['history'][1]['tally'][0]['yes'] === 1);
    cap_pc_advance($auth, ['proposal_id'=>$pid]);
    $v = cap_pc_advance($auth, ['proposal_id'=>$pid]);
    assert($v['level'] === 'curator');
    try { cap_pc_advance($auth, ['proposal_id'=>$pid]); assert(false); }
    catch (RuntimeException $e) {}
    $v = cap_pc_rule($auth, ['proposal_id'=>$pid,
      'decision'=>'accepted_as_proposal','note'=>'file it']);
    assert($v['status'] === 'ruled');
    assert(strpos($v['note'], 'nothing here lands') !== false);
    // aggregate: themes only, no names/titles/bodies
    $agg = cap_pc_list(['aggregate'=>true]);
    assert($agg['open_proposals'] === 1);
    assert($agg['by_kind']['map'] === 1 && $agg['map_depths']['subject'] === 1);
    $json = json_encode($agg);
    assert(strpos($json, 'Grief') === false);
    assert(strpos($json, 'connector user') === false);
    // calendar specialization still works atop the core
    $d = cap_cal_decree($auth, ['action'=>'propose','title'=>'Meet',
      'role'=>'host','candidates'=>[['start'=>'2026-12-28T18:00:00Z',
      'end'=>'2026-12-28T19:00:00Z']]]);
    $r = cap_cal_respond($auth2, ['decree_id'=>$d['decree_id'],
      'answers'=>[['candidate'=>0,'state'=>'yes']]]);
    assert($r['candidates'][0]['yes'] === 1);
    assert(!isset($r['candidates'][0]['maybe']));
    echo "OK";
  `;
  const phpExec = requirePhp();
  if (!phpExec) { console.log("propose-collect php lifecycle waived (CAP_ALLOW_NO_PHP=1)"); return; }
  const out = execFileSync(phpExec, ["-r", script], { encoding: "utf8" });
  assert.ok(out.includes("OK"), out);
});
