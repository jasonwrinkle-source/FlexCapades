const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('app/html/03-views.html','utf8');
const js=fs.readFileSync('app/js/scene-sentinel/03-guide.js','utf8');
assert(!/id="gwDomPanel"[^>]*hidden|hidden[^>]*id="gwDomPanel"/.test(html),'play-by-play panel must not start hidden');
assert(html.includes('id="gwDomEmpty"')&&html.includes('No guide queued yet'),'empty state explains gating');
assert(/disabled="" id="gwPlayBtn"/.test(html),'Start playback disabled until guide queued');
for(const id of ['gwPlayBtn','gwPauseBtn','gwStopBtn','gwGuideClipboardBtn','gwGuideInput','gwGuideQueueBtn','gwGuideClearBtn','gwSceneClock','gwDomList'])
  assert(html.includes(`id="${id}"`),id+' present');
assert(js.includes('gwDomPanel.hidden = false'),'render keeps panel visible');
assert(js.includes('gwDomEmpty'),'render toggles empty state');
console.log('guide-drawer-empty-state ok');
