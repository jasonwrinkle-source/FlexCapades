const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const { roomSource } = require("./helpers/family-source.cjs");
const read=p=>fs.readFileSync(p,'utf8');
test('room finder below widget, talk under widget, banner demoted',()=>{
 const s=roomSource();
 assert.match(s,/html = topicHtml \+ floorHtml\(s\) \+ pulsePairHtml\(s\) \+ topicFinderHtml\(s\) \+ identityHtml/);
 assert.doesNotMatch(s,/data-room-find-topic/);assert.doesNotMatch(s,/data-room-choose-topic/);
 assert.match(s,/I want to talk about this/);
 assert.doesNotMatch(s,/>Your widget</);assert.doesNotMatch(s,/Who is speaking<\/strong>/);
 assert.doesNotMatch(s,/profile <code>/);assert.match(s,/Rating as <strong>/);
 assert.doesNotMatch(s,/data-room-join-qr-top/); // room QR out of Session (Jason 2026-12-22 23:48), Stager is its home
 assert.match(s,/copyPromptForAi/);
 assert.doesNotMatch(s,/data-room-join-qr-side/);
 assert.doesNotMatch(s,/<div data-room-qr><\/div>/); // big Room-controls QR removed
 assert.match(s,/data-room-session-qr-disclosure/);assert.match(s,/updateJoinQrTop/);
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
 const gwCss=(read('app/css/components/03a-sentinel-gibberwear-layout-editor.css') + read('app/css/components/03b-room-drawers-respond-consent.css'));
 assert.match(gwCss,/\.gw-drawer\{[^}]*position:fixed[^}]*transform:translateX\(-105%\)/);
 assert.match(gwCss,/\.gw-drawer\.is-open\{transform:translateX\(0\)/);
 assert.match(gwCss,/\.gw-drawer-wrap\{display:contents\}/); // no layout space closed
 assert.match((read('app/js/scene-sentinel/02a-watch-journal-drawers.js') + read('app/js/scene-sentinel/02b-watch-mic-ble-link.js')),/sxWireLeftDrawer/);
 assert.match((read('app/js/modules/10g0-cast-builder-group-builder.js') + read('app/js/modules/10g-cast-builder-evaluate.js')),/data-group-connect-ai/);
 assert.doesNotMatch((read('app/js/modules/10g0-cast-builder-group-builder.js') + read('app/js/modules/10g-cast-builder-evaluate.js')),/data-view-target="safety"/); // hosting stays in Stager; copy opens Session (Jason 2026-12-22)
});
test('one paste-back, no windows, interview MCP-first',()=>{
 const hot=read('app/html/02-hot-list.html');
 assert.doesNotMatch(hot,/sxHotListPasteback|Paste by hand/);
 assert.ok(hot.indexOf('interviewMeButton')<hot.indexOf('doneOutlineButton'));
 assert.match(hot,/outline-main-actions/);
 const talk=(read('app/js/modules/05b3a-zero-profile-selection.js') + read('app/js/modules/05b3b-zero-profile-pasteback-parse.js') + read('app/js/modules/05b3c-zero-profile-pending-write.js'));
 assert.match(talk,/return sxClipboardPasteReceipt\(null, null, null\)/);
 assert.match(talk,/No receipt found on the clipboard\./);
 assert.doesNotMatch(talk,/Paste by hand below instead/);
 const iv=read('app/js/modules/05b5-interview-me.js');
 assert.match(iv,/createRoomShell\(\)[\s\S]*copyPromptForAi\(pressedBtn\)/);
 assert.doesNotMatch(read('app/html/03-views.html'),/interviewMeDialog/);
});

test('no scan-to-join QR in Session, guide drawer combined',()=>{
 const css=(read('app/css/components/03a-sentinel-gibberwear-layout-editor.css') + read('app/css/components/03b-room-drawers-respond-consent.css'));
 assert.doesNotMatch(css,/data-room-join-qr-top/); // QR out of Session (Jason 2026-12-22 23:48)
 assert.doesNotMatch(css,/sx-room-qr-btn/);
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
 assert.match(css,/\.guide-drawer-handle\{top:33\.33dvh\}/); // handle ladder rung
 const js=(read('app/js/scene-sentinel/02a-watch-journal-drawers.js') + read('app/js/scene-sentinel/02b-watch-mic-ble-link.js'));
 assert.match(js,/sxWireLeftDrawer\("gwDrawerHandle"/);
 assert.match(js,/sxWireLeftDrawer\("gwGuideDrawerHandle"/);
 assert.match(js,/other\.setOpen\(false, false\)/); // opening one closes the other
});
