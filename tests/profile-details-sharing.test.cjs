const assert=require('assert'),fs=require('fs'),path=require('path');

const api=require('../app/js/modules/10h-sentinel-room.js');
const raw={about:'hello',gender:['man'],pronouns:'he/him',orientation:['straight'],role:[],labels:['Dad'],age:'40',location:'TX',terms:'be kind',contact:{email:'a@b.c',bad_key:'x'}};
let d=api.sanitizeProfileDetails(raw,['about','basics']);
assert.strictEqual(d.about,'hello'); assert.deepStrictEqual(d.basics.gender,['man']);
assert(!d.labels&&!d.contact&&!d.ageLocation,'unconsented fields excluded');
d=api.sanitizeProfileDetails(raw,api.PROFILE_DETAIL_FIELDS);
assert(d.labels&&d.contact.email&&d.ageLocation.age==='40','full opt-in');
let c=api.normalizeShareConsent({audience:'host',detailFields:['about','nope','contact']},{sharing:{maxAudience:'host'}});
assert.deepStrictEqual(c.detailFields,['about','contact']);
c=api.normalizeShareConsent({audience:'group',veiled:true,detailFields:['about']},{sharing:{maxAudience:'group'}});
assert.deepStrictEqual(c.detailFields,[],'Veil clears details');
c=api.normalizeShareConsent({audience:'private',detailFields:['about']},null);
assert.deepStrictEqual(c.detailFields,[],'private clears details');
const room=require('./helpers/family-source.cjs').roomSource()
  +(fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2a-sentinel-agenda-core.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2b-sentinel-agenda-markers.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2d-sentinel-agenda-preview.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2c-sentinel-agenda-suggested.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2e-sentinel-agenda-protocol-config.js'),'utf8') + (fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2a-sentinel-agenda-core.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2b-sentinel-agenda-markers.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2d-sentinel-agenda-preview.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2c-sentinel-agenda-suggested.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2e-sentinel-agenda-protocol-config.js'),'utf8') + fs.readFileSync(path.join(__dirname,'..', 'app/js/modules/10h2-sentinel-agenda.js'),'utf8'))); // seam 3: agenda/focus moved out
assert(room.includes('data-room-share-detail'),'per-field UI');
assert(room.includes('participants.profiles'),'facilitator prompt reads profiles');
assert(room.includes('details: i === 0 ? ownProfileDetails(consent)'),'snapshot carries consented details');
/* Phase 2 slice D: lib.php seams (oauth/rooms/ratings) read as one. */
const lib=fs.readFileSync(path.join(__dirname,'..','site-tree/public_html/mcp-server/lib.php'),'utf8')
    + "\n" + fs.readFileSync(path.join(__dirname,'..','site-tree/public_html/mcp-server/lib-oauth.php'),'utf8')
    + "\n" + fs.readFileSync(path.join(__dirname,'..','site-tree/public_html/mcp-server/lib-rooms.php'),'utf8')
    + "\n" + fs.readFileSync(path.join(__dirname,'..','site-tree/public_html/mcp-server/lib-rooms-setup.php'),'utf8')
    + "\n" + fs.readFileSync(path.join(__dirname,'..','site-tree/public_html/mcp-server/lib-rooms-sync.php'),'utf8')
    + "\n" + fs.readFileSync(path.join(__dirname,'..','site-tree/public_html/mcp-server/lib-rooms-host.php'),'utf8')
    + "\n" + fs.readFileSync(path.join(__dirname,'..','site-tree/public_html/mcp-server/lib-ratings.php'),'utf8');
assert(lib.includes("'profiles' => $profiles"),'server keeps sanitized profiles');
console.log('profile-details-sharing PASS');
assert(room.includes('ADAPTABLE PRESENTATION'),'adaptable presentation prompt');
assert(room.includes('SAFEGUARDING MINORS'),'minor safeguarding');
assert(room.includes('never guess age or ability'),'no inferred age/ability');
assert(!room.includes('data-room-presentation-level'),'dead presentation renderer removed Phase 1');
assert(room.includes('setPresentationLevel'),'presentation setter stays live for Scribe-view select');
assert(room.includes('Infer from shared profiles (default)'),'inference default');
assert(room.includes('explicit control overrides inference'),'override wins');
