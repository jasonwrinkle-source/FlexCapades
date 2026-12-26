const fs=require('fs'),assert=require('assert');
const render=fs.readFileSync('app/js/modules/10h19-sentinel-voice-render.js','utf8');
const live=fs.readFileSync('app/js/modules/10h15-sentinel-livekit.js','utf8');
const i=render.indexOf('data-room-steward-transport-note');
assert(i>0 && i<render.indexOf('Shared Steward brain'),'transport note returns before dormant brain UI');
assert(render.includes('No separate brain'));
assert(/function stewardModelChoice\(\) \{\s*\/\* Jason 2026-12-26[\s\S]*?return "";\s*\}/.test(live),'default choice no brain');
assert(live.includes('function handleByokRequest'),'brain code dormant, not deleted');
console.log('steward-brain-out ok');
