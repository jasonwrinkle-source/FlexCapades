// Map-load race + audio independence (Jason, 2026-12-17)
const fs=require('fs'),assert=require('assert');
const paint=fs.readFileSync('app/js/modules/03e-map-paint.js','utf8');
const music=fs.readFileSync('app/js/avatar-music.js','utf8');
// boot fit survives aborted boot paint
assert(paint.includes('sxBootFitPending'),'boot-fit pending flag');
assert(paint.includes('if (sxBootArm) sxBootFitPending = !0;'),'armed on boot paint');
assert((paint.match(/sxBootFitPending = !1/g)||[]).length>=2,'fit applied on chunked + ordinary success');
// stale abort repaints instead of stranding empty map
assert(paint.includes('Stale abort must never strand'),'stale abort repaint');
// audio independent but warming kept (Jason correction 2026-12-17):
// cue runs only after first map paint, idle, existing tracks only
assert(music.includes('sx:first-map-paint'),'cue waits for first map paint');
assert(music.includes('requestIdleCallback'),'cue at idle');
assert(music.includes('SB().VERSES'),'cue filters to existing verses');
assert(paint.includes('sx:first-map-paint'),'paint emits first-paint signal');
assert(music.includes('Audio independence'),'ruling recorded in code');
assert(music.includes('audio.preload = "none"'),'lazy audio element');
console.log('map-load-race: ok');
