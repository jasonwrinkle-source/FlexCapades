const assert=require('assert');const fs=require('fs');const path=require('path');
const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'app/html/03-views.html'),'utf8');const css=fs.readFileSync(path.join(root,'app/css/components/06-compare-views-dialogs.css'),'utf8');
for(const id of ['scribeAdvancedDetails'])assert(html.includes(`id="${id}"`),id);
assert(html.includes('narration-voice-details'));
assert(!/<details[^>]+id="setterDetailsWrap"[^>]*\bopen=/.test(html),'setter details closed by default');
const buttons=[...html.matchAll(/<button\b[^>]*>/g)].map(m=>m[0]);
assert(buttons.length>100);assert(buttons.every(t=>/title=|data-ui-tooltip=/.test(t)),'every AI-view button has a hovertip');
const selects=[...html.matchAll(/<select\b[^>]*>/g)].map(m=>m[0]);
assert(selects.every(t=>/title=|data-ui-tooltip=/.test(t)),'every AI-view select has a hovertip');
assert((html.match(/sx-ai-disclosure/g)||[]).length>=12,'disclosures present (nested triangles streamlined out 2026-12-16)');
assert(!/<details[^>]+id="setterDetailsWrap"/.test(html),'no nested scene-details triangle');
assert(!/<details[^>]+id="scribeBriefDetails"/.test(html),'no nested brief triangle');
assert(css.includes('.sx-ai-disclosure>summary'));
for(const file of ['site-tree/public_html/picker.html','app/gate.html']){const picker=fs.readFileSync(path.join(root,file),'utf8');const stance=picker.indexOf('Belief and ultimate questions');const trip=picker.indexOf('data-skin="tripcapades"');assert(stance>=0&&trip>stance,file+' Trip under Belief cluster');for(const h of ['Action maps — give / receive','Science and math','Society, tech and dialogue','Everyday life'])assert(picker.includes(h),file+' cluster '+h);assert.equal((picker.match(/data-skin=/g)||[]).length,27,file+' static menu lists every skin');assert(picker.includes('<span class="skin-name">Trip</span><span class="skin-desc">the psychedelic experience</span>'),file+' Trip label');}
console.log(`ai-disclosure-hovertips PASS buttons=${buttons.length} selects=${selects.length}`);
