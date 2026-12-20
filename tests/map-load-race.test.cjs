// Map-load race + songbook demotion (Jason, 2026-12-17)
const fs=require('fs'),assert=require('assert');
const paint=fs.readFileSync('app/js/modules/03e-map-paint.js','utf8');
const tail=fs.readFileSync('app/html/09-tail.html','utf8');
const head=fs.readFileSync('app/html/00-head.html','utf8');
const songbook=fs.readFileSync('site-tree/public_html/songbook/index.html','utf8');
// boot fit survives aborted boot paint
assert(paint.includes('sxBootFitPending'),'boot-fit pending flag');
assert(paint.includes('if (sxBootArm) sxBootFitPending = !0;'),'armed on boot paint');
assert((paint.match(/sxBootFitPending = !1/g)||[]).length>=2,'fit applied on chunked + ordinary success');
// stale abort repaints instead of stranding empty map
assert(paint.includes('Stale abort must never strand'),'stale abort repaint');
// songbook demoted to its own page (Jason, 2026-12-17 ~17:52): no in-app
// player or cueing on the boot path, avatar is a plain /songbook/ link,
// cache-warming for the seven existing tracks lives on the songbook page
// itself, after load at idle, failure-silent.
// Avatar music restored (Jason 2026-12-19: clicking YoBiche's
// avatar is supposed to play music and was not) — boot loads
// the songbook + avatar-music again, avatar still links /songbook/.
assert(tail.includes('avatar-music.js'),'app boot loads avatar-music (restored 2026-12-19)');
assert(tail.includes('sx-songbook.js'),'app boot loads sx-songbook (restored 2026-12-19)');
assert(head.includes('href="/songbook/"'),'avatar links to songbook page');
assert(head.includes('Play the verse'),'avatar verse player surfacing restored');
assert((songbook.match(/<audio /g)||[]).length===7,'songbook page carries seven tracks');
assert(songbook.includes('requestIdleCallback'),'warming at idle on songbook page');
assert(songbook.includes('preload="none"'),'tracks lazy until play/warm');
console.log('map-load-race: ok');
// watchdog + node-less cache guards (Jason 2026-12-17 profile-pic-only)
const vault=fs.readFileSync('app/js/modules/03c-map-vault.js','utf8');
assert(paint.includes('sxMapWatchdogArm'),'map watchdog');
assert(paint.includes('SX_FORCE_UNRATED_TREE = !0'),'watchdog recovery bypasses early return');
assert(vault.includes('sxMapMarkupHasNodes'),'node-less markup guard');
assert(vault.includes('markupSnapshot'),'warmboot captures validated markup at schedule time');
assert(vault.includes('Poisoned cache'),'warmboot rejects avatar-only cache');
// picker mojibake: CSS content glyphs escaped + @charset first bytes
const skinsCss=fs.readFileSync('app/css/components/04-header-navigation-skins.css','utf8');
assert(skinsCss.includes('content:"\\2713 "'),'checkmark escaped in CSS');
assert(!/content:"[^"]*[^\x00-\x7f]/.test(skinsCss),'no raw non-ascii CSS content');
const buildCss=fs.readFileSync('packaging-scripts/build-css.py','utf8');
assert(buildCss.includes('@charset "UTF-8"'),'css bundle declares charset');
console.log('map-watchdog+mojibake: ok');
