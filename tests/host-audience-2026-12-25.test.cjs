const fs=require('fs'),assert=require('assert');
const read=p=>fs.readFileSync(p,'utf8');
const relay=read('site-tree/public_html/hosted/api/relay.php');
assert(relay.includes("room_cohosts")&&relay.includes("set_cohosts"));
assert(relay.includes("The host seat cannot be removed"));
assert(relay.includes("moderation_refusals"));
assert(relay.includes("Only the host or a co-host can admit or remove"));
const rej=read('app/js/modules/10h49-sentinel-focus-advance.js');
assert(rej.indexOf('s.post("reject"')<rej.indexOf('delete s.members[id]'),'relay confirms before local delete');
const start=read('app/js/modules/10h48-sentinel-start-lookup-join.js');
assert(start.includes('var hostCanRate = !!(hostIdent && hostIdent.recording && hostIdent.pid)') &&
  start.includes('s.ratingParticipation = true') &&
  start.includes('s.ratingParticipation = false'));
assert(start.includes('hostConsoleOnly: !s.ratingParticipation'));
const bind=read('app/js/modules/10h43-sentinel-mcp-binding.js');
assert(bind.includes('LOCAL-ONLY VOICE')&&bind.includes('Do NOT call speak_to_room'));
assert(read('app/js/modules/10h36-sentinel-config.js').includes('voice_scope'));
assert(read('site-tree/public_html/mcp-server/lib-rooms-setup.php').includes("'voice_scope' => ['local'"));
assert(read('app/js/modules/10g0-cast-builder-group-builder.js').includes('closest("[data-group-add-profile]")'));
assert(read('app/js/modules/10h18-sentinel-respond-render.js').includes('Note to host only (not Sage)'));
assert(read('app/js/modules/10h1-sentinel-door.js').includes('gate.manual = gated'));
assert(read('app/js/modules/10g0-cast-builder-group-builder.js').includes('data-group-admit'));
assert(read('app/js/modules/03e4b-paint-generator-tapers-markup-build.js').includes('catNeed'));
console.log('host-audience 2026-12-25: PASS');
