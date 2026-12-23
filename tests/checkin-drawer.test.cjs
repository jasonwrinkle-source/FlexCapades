const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('app/html/03-views.html','utf8');
const wire=(fs.readFileSync('app/js/scene-sentinel/02a-watch-journal-drawers.js', 'utf8') + fs.readFileSync('app/js/scene-sentinel/02b-watch-mic-ble-link.js', 'utf8'));
const checkin=fs.readFileSync('app/js/scene-sentinel/01-checkin.js','utf8');
const css=(fs.readFileSync('app/css/components/03a-sentinel-gibberwear-layout-editor.css', 'utf8') + fs.readFileSync('app/css/components/03b-room-drawers-respond-consent.css', 'utf8'));
// Drawer shell: handle, backdrop, panel, close, aria
assert.match(html,/id="safetyCheckinDrawerHandle"[^>]*aria-expanded="false"[^>]*aria-controls="safetyCheckinDrawerPanel"/);
assert.match(html,/id="safetyCheckinDrawerHandle"[^>]*data-sx-sex-only/,'handle Sex-only');
assert.match(html,/id="safetyCheckinDrawerPanel"[^>]*aria-hidden="true"[^>]*inert[^>]*data-sx-sex-only/,'panel Sex-only, closed state');
assert(html.includes('id="safetyCheckinDrawerBackdrop"')&&html.includes('id="safetyCheckinDrawerClose"'));
assert(html.includes('>Check-in</span>'),'handle labelled Check-in');
// Three sections inside drawer, in time order, before stewardRoom
const drawer=html.slice(html.indexOf('id="safetyCheckinDrawerPanel"'),html.indexOf('id="stewardRoom"'));
const pre=drawer.indexOf('id="safetyPreTitle"'),timer=drawer.indexOf('id="safetyCheckinTitle"'),post=drawer.indexOf('id="safetyPostTitle"');
assert(pre>-1&&timer>pre&&post>timer,'before/during/after order inside drawer');
// Every pre-existing control ID preserved exactly once
for(const id of ['safetyPreLimitsCheck','safetyPreLimitsText','safetyPreWordsCheck','safetyPreWordsText','safetyPreCareCheck','safetyPreCareText','safetyPreReady',
 'safetyNotifHint','safetyNotifEnable','safetyCheckinInterval','safetyCheckinToggle','safetyCheckinStatus','safetyCheckinDue','safetyCheckinOk','safetyCheckinMissed','safetyCheckinMissedText','safetyAlertActions','safetyCheckinAck',
 'safetyPostDelay','safetyPostSchedule','safetyPostNow','safetyPostStatus','safetyPostMoods','safetyPostMoodPrompt','safetyPostLog','safetyPostEmpty'])
  assert.strictEqual(html.split(`id="${id}"`).length-1,1,id+' present once');
// Sex-only scope on each section unchanged
for(const t of ['safetyPreTitle','safetyCheckinTitle','safetyPostTitle'])
  assert(new RegExp(`aria-labelledby="${t}" class="safety-card" data-sx-sex-only`).test(html),t+' Sex-only');
// Emergency contacts and safe signal NOT moved into check-in drawer
assert(!drawer.includes('id="safetyContactsTitle"')&&!drawer.includes('id="safetySignalTitle"'),'contacts/safe signal stay put');
assert(html.indexOf('id="safetyContactsTitle"')<html.indexOf('id="gwGuideDrawerPanel"'),'contacts still in GibberWear setup');
// Wiring: mutually exclusive left drawer set, Escape/backdrop via shared wirer
assert.match(wire,/sxWireLeftDrawer\("safetyCheckinDrawerHandle"/);
assert(wire.includes('sxLeftDrawers'),'shared mutual-exclusion set');
// Due/missed lights the handle; empty states explain themselves
assert(checkin.includes('renderCheckinDrawerAttention')&&checkin.includes('is-attention'));
assert(html.includes('Check-ins are off.')&&html.includes('No post-scene check-ins recorded yet.')&&html.includes('Not ready yet'));
assert.match(css,/\.checkin-drawer-handle\{top:83\.33dvh\}/); // handle ladder: check-in is the last (83.33dvh) rung
assert.match(css,/\.checkin-drawer-handle\.is-attention/);
assert.match(css,/\.checkin-drawer-handle\[hidden\]/);
console.log('checkin-drawer ok');
