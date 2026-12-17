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
assert(!tail.includes('avatar-music.js'),'app boot loads no avatar-music');
assert(!tail.includes('sx-songbook.js'),'app boot loads no sx-songbook');
assert(head.includes('href="/songbook/"'),'avatar links to songbook page');
assert(!head.includes('Play the verse'),'no in-app verse player surfacing');
assert((songbook.match(/<audio /g)||[]).length===7,'songbook page carries seven tracks');
assert(songbook.includes('requestIdleCallback'),'warming at idle on songbook page');
assert(songbook.includes('preload="none"'),'tracks lazy until play/warm');
console.log('map-load-race: ok');
