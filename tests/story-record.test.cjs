const assert=require('node:assert/strict');const fs=require('node:fs');const test=require('node:test');
test('story record coded private backup-only',()=>{
 const h=fs.readFileSync('app/js/modules/02j2-conversation-history.js','utf8');
 assert.match(h,/storyBeats/);assert.match(h,/sxRecordStoryBeat/);assert.match(h,/sxStoryPlayback/);
 assert.match(h,/never a transcript|not a transcript/);assert.match(h,/offsetSec/);assert.match(h,/snapshotId/);
 assert.match(h,/delete payload\.conversationHistory/); // share strips beats with history
 const p=fs.readFileSync('app/js/modules/05b3b-zero-profile-pasteback-parse.js','utf8');
 assert.match(p,/STORY_BEATS_START/);assert.match(p,/sxParseStoryBeats/);
 const c=fs.readFileSync('app/js/modules/05b0b-prompt-core.js','utf8');
 assert.match(c,/coded story record kept privately/);assert.match(c,/fantasy is not testimony/);
 const a=fs.readFileSync('app/js/modules/05b3c-zero-profile-pending-write.js','utf8');
 assert.match(a,/sxRecordStoryBeat/);assert.match(a,/story-beat/);
 const s=fs.readFileSync('app/js/modules/05b3a-zero-profile-selection.js','utf8');
 assert.match(s,/story beat \[/);
});
