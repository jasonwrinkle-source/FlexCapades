const assert=require('node:assert/strict');const fs=require('node:fs');const test=require('node:test');
test('dated commitments export to task/calendar formats, person chooses destination',()=>{
 const h=fs.readFileSync('app/js/modules/02j2-conversation-history.js','utf8');
 assert.match(h,/sxCommitmentExportText/);assert.match(h,/BEGIN:VTODO/);
 assert.match(h,/only dated ones enter \.ics/);assert.match(h,/due: r\.due/);
 // exercise the generator directly
 const fn=h.match(/function sxCommitmentRows[\s\S]*?\n        function sxCommitmentExport\(/)[0]
   .replace(/\n        function sxCommitmentExport\($/,'');
 const gen=new Function(fn+';return sxCommitmentExportText;')();
 const rows=[{kind:'commitment',text:'Call mom, Sunday',topic:'family',reason:'',status:'open',due:'2027-01-03T00:00:00.000Z',at:'2026-12-27T00:00:00.000Z'},
  {kind:'commitment',text:'Someday thing',topic:'',reason:'',status:'open',due:null,at:'2026-12-27T00:00:00.000Z'},
  {kind:'commitment',text:'Done thing',topic:'',reason:'',status:'done',due:'2027-01-01T00:00:00.000Z',at:'2026-12-27T00:00:00.000Z'},
  {kind:'question',text:'Why?',topic:'',reason:'',status:'open',due:null,at:'2026-12-27T00:00:00.000Z'}];
 const ics=gen(rows,'ics');
 assert.match(ics,/BEGIN:VTODO/);assert.match(ics,/DUE:20270103T000000Z/);
 assert.match(ics,/SUMMARY:Call mom\\, Sunday/);
 assert.doesNotMatch(ics,/Someday|Done thing/); // undated stays in record, done closed
 assert.match(gen(rows,'markdown'),/- \[ \] Call mom, Sunday \(due 2027-01-03\)/);
 assert.match(gen(rows,'markdown'),/- \[ \] Someday thing/);
 assert.match(gen(rows,'todoist'),/"task","Call mom, Sunday"/);
 assert.equal(JSON.parse(gen(rows,'json')).length,2);
 const sch=fs.readFileSync('site-tree/public_html/mcp-server/tool-schema.php','utf8');
 assert.match(sch,/'due' =>/);assert.match(sch,/never invent one/);
 const lib=fs.readFileSync('site-tree/public_html/mcp-server/mcp-record-tools-lib.php','utf8');
 assert.match(lib,/'due' => \$due/);assert.match(lib,/due must be an ISO/);
 const conv=fs.readFileSync('app/js/modules/10j-convergence.js','utf8');
 assert.match(conv,/data-commitment-export/);assert.match(conv,/nothing is/);
 assert.match(conv,/Take commitments/);
});
