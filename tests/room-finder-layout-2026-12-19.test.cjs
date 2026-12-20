const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('room finder below widget, talk under widget, banner demoted',()=>{
 const s=read('app/js/modules/10h-sentinel-room.js');
 assert.match(s,/html = topicHtml \+ floorHtml\(s\) \+ topicFinderHtml\(s\) \+ identityHtml/);
 assert.match(s,/data-room-find-topic/);assert.match(s,/data-room-choose-topic/);
 assert.match(s,/Suggest topic to facilitator/);assert.match(s,/data-room-find-result/);
 assert.doesNotMatch(s,/>Your widget</);assert.doesNotMatch(s,/Who is speaking<\/strong>/);
 assert.doesNotMatch(s,/profile <code>/);assert.match(s,/Rating as <strong>/);
 assert.match(s,/data-room-join-qr-side/);assert.match(s,/copyPromptForAi/);
 assert.match(s,/maxlength="500"/); // comment cap intentional, unchanged
});
test('search results label-first and tap acts in room',()=>{
 const s=read('app/js/modules/04-topic-picker.js');
 assert.ok(s.indexOf('class="match-label"')<s.indexOf('class="match-type"'));
 assert.match(s,/room\.chooseRoomTopic\(e\.id\)/);
 const css=read('app/css/components/04-header-navigation-skins.css');
 assert.doesNotMatch(css,/header-search-row \.topic-picker\{display:none\}/);
 assert.match(css,/#reviewLink\{display:inline-flex/);
});
test('desktop poles percent-positioned, interview prominent, gw drawer',()=>{
 const w=read('site-tree/public_html/widgets/placard-widget.js');
 assert.match(w,/el\.style\.left = \(\(v\.x \+ dx \/ len \* 14\) \/ W \* 100\) \+ "%"/);
 assert.match(read('app/html/02-hot-list.html'),/class="action-btn primary" id="interviewMeButton"/);
 assert.match(read('app/html/03-views.html'),/gw-drawer/);
 assert.match(read('app/js/modules/10g-cast-builder-evaluate.js'),/data-group-copy-prompt/);
 assert.match(read('app/js/modules/10g-cast-builder-evaluate.js'),/data-view-target="safety"/);
});
