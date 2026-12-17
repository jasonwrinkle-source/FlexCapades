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
// audio totally independent: no boot fetch/cue
assert(!music.includes('fetch(url)'),'no audio fetch cue');
assert(!/boot\(\) \{[^}]*scheduleCue\(\)/.test(music),'boot does not schedule audio cue');
assert(music.includes('audio independence'),'ruling recorded in code');
assert(music.includes('audio.preload = "none"'),'lazy audio element');
console.log('map-load-race: ok');
