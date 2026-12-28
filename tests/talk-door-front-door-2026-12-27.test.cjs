const fs=require('fs');const assert=require('assert');
const read=p=>fs.readFileSync(p,'utf8');
const picker=read('site-tree/public_html/picker.html');
const gateJs=read('site-tree/public_html/hosted/gate-assets/gate.js');
const gateCss=read('site-tree/public_html/hosted/gate-assets/gate.css');
const config=read('app/js/modules/10h36-sentinel-config.js');
// Talk-first, not picker-over-art
assert(picker.includes('Talk to a map.'));
assert(picker.includes('__SX_TALK_DOOR'));
assert(!picker.includes('__SX_AUTO_OPEN_PICKER'));
assert(!picker.includes('mind-map-art'));
assert(picker.includes('data-talk-mode="companion"'));
assert(picker.includes('data-talk-mode="confidant"'));
assert(picker.includes('data-talk-mode="everyday"'));
assert(picker.includes('id="talkSearch"'));
assert(picker.includes('id="talkStart"'));
// Consistent picker: app markup rendered in-flow
assert(gateJs.includes('__SX_RENDER_SKIN_MENU'));
assert(gateJs.includes('skinMenuMount'));
assert(gateCss.includes('.talk-door .skin-menu'));
assert(gateCss.includes('@media (hover:hover) and (pointer:fine)'));
assert(gateCss.includes('@media (hover:none),(pointer:coarse)'));
// Few clicks: select + Start, double-click starts, talk mode rides URL
assert(gateJs.includes('&talk='));
assert(gateJs.includes('#stager'));
assert(gateJs.includes('dblclick'));
assert(config.includes('get("talk")'));
assert(config.includes('sxTalkMode'));
console.log('talk-door front door: pass');
