const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('app/html/03-views.html','utf8');
const js=(fs.readFileSync('app/js/scene-sentinel/03a-guide-parse-playback.js', 'utf8') + fs.readFileSync('app/js/scene-sentinel/03b-guide-hotswap-import-boot.js', 'utf8'));
assert(!/id="gwDomPanel"[^>]*hidden|hidden[^>]*id="gwDomPanel"/.test(html),'play-by-play panel must not start hidden');
assert(html.includes('id="gwDomEmpty"')&&html.includes('No guide queued yet'),'empty state explains gating');
assert(/disabled="" id="gwPlayBtn"/.test(html),'Start playback disabled until guide queued');
for(const id of ['gwPlayBtn','gwStopBtn','gwGuideClipboardBtn','gwGuideInput','gwGuideQueueBtn','gwGuideClearBtn','gwSceneClock'])
  assert(html.includes(`id="${id}"`),id+' present');
assert(js.includes('gwDomPanel.hidden = false'),'render keeps panel visible');
assert(js.includes('gwDomEmpty'),'render toggles empty state');
assert(!html.includes('id="gwPauseBtn"'),'start/pause combined toggle');
assert(html.includes('▶ Cued')&&html.includes('⏹ Stop'),'cued/stop symbols (item 24: no redundant Start)');
assert(js.includes('sxStartGuidePlayback'),'bind cue starts playback');
assert(js.includes('⏸ Pause')&&js.includes('sxCueRoomStart'),'pause symbol + agenda cue');
console.log('guide-drawer-empty-state ok');
assert(!html.includes('id="gwDomList"')&&!html.includes('>Coming up<'),'no Coming up list: agenda is the one timed list');
assert(html.includes('id="gwRoomAgendaSlot"'),'agenda slot present');
