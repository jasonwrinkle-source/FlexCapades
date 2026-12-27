const assert=require('node:assert/strict');const fs=require('node:fs');const test=require('node:test');
test('invitations carry threads only with explicit consent',()=>{
 const h=fs.readFileSync('app/js/modules/02j2-conversation-history.js','utf8');
 assert.match(h,/sxCarriedThreads/);assert.match(h,/sxInviteWithThreads/);
 assert.match(h,/consent !== true/); // bare link without consent
 assert.match(h,/r\.status === "parked"/);assert.match(h,/r\.status === "open"/);
 assert.match(h,/Carried from last time/);
 assert.doesNotMatch(h,/kind === "correction"\) \|\|[\s\S]{0,80}sxCarriedThreads/);
 const proto=fs.readFileSync('site-tree/public_html/mcp-server/sage-protocol.php','utf8');
 assert.match(proto,/invitation may carry the thread/);
 assert.match(proto,/explicit per-invite consent/);
});
