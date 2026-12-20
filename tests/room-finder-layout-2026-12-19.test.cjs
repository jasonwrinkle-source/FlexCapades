const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('room finder below widget, talk under widget, banner demoted',()=>{
 const s=read('app/js/modules/10h-sentinel-room.js');
 assert.match(s,/html = topicHtml \+ floorHtml\(s\) \+ topicFinderHtml\(s\) \+ identityHtml/);
 assert.match(s,/data-room-find-topic/);assert.match(s,/data-room-choose-topic/);
 assert.match(s,/Suggest topic to facilitator/);assert.match(s,/data-room-find-result/);
 assert.doesNotMatch(s,/>Your widget</);assert.doesNotMatch(s,/Who is speaking<\/strong>/);
 assert.doesNotMatch(s,/profile <code>/);assert.match(s,/Rating as <strong>/);
 assert.match(s,/data-room-join-qr-top/);assert.match(s,/copyPromptForAi/);
 assert.doesNotMatch(s,/data-room-join-qr-side/); // one QR only, top-right of heading
 assert.doesNotMatch(s,/<div data-room-qr><\/div>/); // big Room-controls QR removed
 assert.match(s,/Scan to join/);assert.match(s,/updateJoinQrTop/);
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
 const views=read('app/html/03-views.html');
 assert.match(views,/gw-drawer/);
 assert.doesNotMatch(views,/<details[^>]*gw-drawer/); // not a disclosure triangle
 assert.match(views,/id="gwDrawerHandle"[^>]*aria-expanded="false"[^>]*aria-controls="gwDrawerPanel"/);
 assert.match(views,/id="gwDrawerPanel"/);assert.match(views,/id="gwTitle">GibberWear listener/);
 const gwCss=read('app/css/components/03-scene-sentinel-layout-editor.css');
 assert.match(gwCss,/\.gw-drawer\{[^}]*position:fixed[^}]*transform:translateX\(-105%\)/);
 assert.match(gwCss,/\.gw-drawer\.is-open\{transform:translateX\(0\)/);
 assert.match(gwCss,/\.gw-drawer-wrap\{display:contents\}/); // no layout space closed
 assert.match(read('app/js/scene-sentinel/02-watch-link.js'),/sxWireLeftDrawer/);
 assert.match(read('app/js/modules/10g-cast-builder-evaluate.js'),/data-group-copy-prompt/);
 assert.match(read('app/js/modules/10g-cast-builder-evaluate.js'),/data-view-target="safety"/);
});
test('one paste-back, no windows, interview MCP-first',()=>{
 const hot=read('app/html/02-hot-list.html');
 assert.doesNotMatch(hot,/sxHotListPasteback|Paste by hand/);
 assert.ok(hot.indexOf('interviewMeButton')<hot.indexOf('doneOutlineButton'));
 assert.match(hot,/outline-main-actions/);
 const talk=read('app/js/modules/05b3-map-talk.js');
 assert.match(talk,/return sxClipboardPasteReceipt\(null, null, null\)/);
 assert.match(talk,/No receipt found on the clipboard\./);
 assert.doesNotMatch(talk,/Paste by hand below instead/);
 const iv=read('app/js/modules/05b5-interview-me.js');
 assert.match(iv,/createRoomShell\(\)[\s\S]*copyPromptForAi\(pressedBtn\)/);
 assert.doesNotMatch(read('app/html/03-views.html'),/interviewMeDialog/);
});

test('scan-to-join QR fills blank heading space, guide drawer combined',()=>{
 const css=read('app/css/components/03-scene-sentinel-layout-editor.css');
 assert.match(css,/\[data-room-join-qr-top\]\{flex:0 0 auto;width:min\(440px,48%\)/);
 assert.match(css,/@media\(max-width:620px\)\{\s*#sxSentinelRoom \[data-room-join-qr-top\]\{width:min\(200px,52%\)\}/);
 assert.match(css,/is-enlarged \.sx-room-qr-btn\{width:min\(760px,92vw,86vh\)\}/);
 const views=read('app/html/03-views.html');
 assert.match(views,/id="gwGuideDrawerHandle"[^>]*aria-expanded="false"[^>]*aria-controls="gwGuideDrawerPanel"/);
 assert.match(views,/id="gwGuideDrawerPanel"/);
 assert.match(views,/id="gwGuideDrawerTitle">Play-by-play &amp; scene guide</);
 // one combined panel: both sections inside the guide drawer, no disclosures
 const drawer=views.slice(views.indexOf('id="gwGuideDrawerPanel"'),views.indexOf('id="stewardRoom"'));
 assert.match(drawer,/id="gwDomPanel"/);assert.match(drawer,/id="gwGuideInput"/);
 assert.match(drawer,/id="gwPlayBtn"/);assert.match(drawer,/id="gwGuideQueueBtn"/);
 assert.doesNotMatch(views,/data-sentinel-hide="dom-panel"/);
 assert.doesNotMatch(views,/data-sentinel-hide="scene-guide"/);
 assert.match(css,/\.guide-drawer-handle\{top:calc\(46% \+ 148px\)/);
 const js=read('app/js/scene-sentinel/02-watch-link.js');
 assert.match(js,/sxWireLeftDrawer\("gwDrawerHandle"/);
 assert.match(js,/sxWireLeftDrawer\("gwGuideDrawerHandle"/);
 assert.match(js,/other\.setOpen\(false, false\)/); // opening one closes the other
});
