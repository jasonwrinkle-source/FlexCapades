const test = require("node:test");
const assert = require("node:assert");
const av = require("../app/js/modules/10l-avatar-stage.js");

test("avatar: photo when shared, initials otherwise, veiled anonymous", () => {
  assert.equal(av.avatarFor({name:"Jason Wrinkle", photo:"https://x.test/a.png"}).kind, "photo");
  assert.equal(av.avatarFor({name:"Jason Wrinkle"}).initials, "JW");
  const v = av.avatarFor({name:"Secret", veil:true, photo:"https://x.test/a.png"});
  assert.equal(v.kind, "anonymous"); assert.equal(v.src, "");
  assert.equal(av.avatarFor({name:"Eve", photo:"javascript:alert(1)"}).kind, "initials");
});
test("topic image corner + swap", () => {
  assert.equal(av.topicImageFor({image:"images/topics/x.svg"}), "images/topics/x.svg");
  assert.equal(av.topicImageFor({}), "");
  assert.equal(av.swapFocus("widget"), "image");
  assert.equal(av.swapFocus("image"), "widget");
});
test("follow-up routes", () => {
  assert.deepEqual(av.followUpOptions({present:true, mailName:"sarah"}, {}),
    {voice:true, mailbox:true, park:true});
  assert.deepEqual(av.followUpOptions({present:false}, {}),
    {voice:false, mailbox:false, park:true});
  assert.equal(av.followUpOptions({present:true, veil:true, mailName:"x"}, {}).voice, false);
});
test("panel: speaker corner, image thumb, follow-up, no veiled names", () => {
  const s = {role:"host", me:"me", name:"Jason", admitted:true,
    floor:{holder:{id:"a", name:"Sarah Lee", anonymous:false}},
    focus:{topicId:"t1"},
    members:{a:{admitted:true,name:"Sarah Lee",mailName:"sarah"},
             b:{admitted:true,name:"Hidden",veil:true},
             me:{admitted:true,name:"Jason"}}};
  const html = av.panelHtml(s, {topic:{id:"t1", image:"images/t.svg"}});
  assert.match(html, /data-av-speaker/); assert.match(html, /Sarah Lee/);
  assert.match(html, /data-av-swap/); assert.match(html, /data-av-voice/);
  assert.match(html, /data-av-mail/); assert.doesNotMatch(html, /Hidden/);
  av.handle("swap", {getAttribute:()=>null}, null, s, {render(){}});
  assert.match(av.panelHtml(s,{topic:{image:"images/t.svg"}}), /Show widget/);
  av.handle("fullscreen", {getAttribute:()=>null}, null, s, {render(){}});
  assert.match(av.panelHtml(s,{}), /data-av-fullscreen-view/);
});
test("park/mail/voice send directed comments", () => {
  const sent = [];
  const s = {name:"Jason"};
  const card = {querySelector:()=>({value:"Why that pole?"})};
  const el = n => ({getAttribute:()=>n});
  const ctx = {status(){}, render(){}, sendComment:t=>sent.push(t)};
  av.handle("park", el("Sarah"), card, s, ctx);
  av.handle("mail", el("Sarah"), card, s, ctx);
  av.handle("voice", el("Sarah"), card, s, ctx);
  assert.match(sent[0], /PARKED FOR AFTER.*Sarah/);
  assert.match(sent[1], /MAILBOX QUESTION.*Sarah/);
  assert.match(sent[2], /VOICE CHANNEL REQUEST.*Sarah.*confirms/);
});
test("vanilla rooms: only vanilla variant, flagged/hidden initials", () => {
  const p = {name:"Sarah Lee", avatar:"https://x.test/sex.png",
    avatars:{vanilla:"https://x.test/vanilla.png"}};
  assert.equal(av.avatarFor(p,{vanilla:true}).src,"https://x.test/vanilla.png");
  assert.equal(av.avatarFor(p,{vanilla:false}).src,"https://x.test/sex.png");
  const noVanilla = {name:"Sarah Lee", avatar:"https://x.test/sex.png"};
  assert.equal(av.avatarFor(noVanilla,{vanilla:true}).kind,"initials");
  assert.equal(av.avatarFor({...p,flagged:true},{vanilla:true}).kind,"initials");
  assert.equal(av.avatarFor(p,{vanilla:true,hidden:true}).kind,"initials");
});
test("avatar set per profile/atlas skin", () => {
  const p={name:"Sarah Lee",avatar:"https://x.test/global.png",
    avatars:{questcapades:"https://x.test/quest.png",
             sexcapades:"https://x.test/sex.png"}};
  assert.equal(av.avatarFor(p,{vanilla:true,skin:"questcapades"}).src,"https://x.test/quest.png");
  assert.equal(av.avatarFor(p,{vanilla:true,skin:"dancecapades"}).kind,"initials");
  assert.equal(av.avatarFor(p,{vanilla:false,skin:"sexcapades"}).src,"https://x.test/sex.png");
});
test("default set filters down; vanilla-safe default; profile override", () => {
  const p={name:"Sarah Lee",avatarVanillaSafe:true,
    avatars:{default:"https://x.test/default.png"}};
  assert.equal(av.avatarFor(p,{vanilla:true,skin:"questcapades"}).src,"https://x.test/default.png");
  assert.equal(av.avatarFor({...p,avatarVanillaSafe:false},{vanilla:true,skin:"questcapades"}).kind,"initials");
  const o={...p,avatars:{default:"https://x.test/default.png",questcapades:"https://x.test/quest.png"}};
  assert.equal(av.avatarFor(o,{vanilla:true,skin:"questcapades"}).src,"https://x.test/quest.png");
});
test("join avatar sanitize: variant, size cap, junk rejected", () => {
  const ok = av.sanitizeJoinAvatar({avatars:{questcapades:"https://x.test/q.png", "Bad Key":"https://x.test/b.png"}, avatarVanillaSafe:true});
  assert.deepEqual(ok, {avatars:{questcapades:"https://x.test/q.png"}, photos:["https://x.test/q.png"], avatarVanillaSafe:true, photosVanillaSafe:true});
  assert.equal(av.sanitizeJoinAvatar({avatars:{default:"data:image/png;base64,"+"a".repeat(200001)}}), null);
  assert.equal(av.sanitizeJoinAvatar({avatars:{default:"javascript:alert(1)"}}), null);
  assert.equal(av.sanitizeJoinAvatar(null), null);
  // receiver variant selection: vanilla room never shows sex variant
  const m = {name:"S", avatars: ok.avatars, avatarVanillaSafe:true};
  assert.equal(av.avatarFor(m,{vanilla:true,skin:"questcapades"}).kind,"photo");
});

test("whole photo set: caps, avatar first, vanilla gate", () => {
  const big = "data:image/png;base64," + "a".repeat(150000);
  const raw = {avatars:{questcapades:"https://x.test/1.png"},
    photos:["https://x.test/1.png","https://x.test/2.png",
      "javascript:alert(1)", big, big, big, big, big, big],
    avatarVanillaSafe:true};
  const ok = av.sanitizeJoinAvatar(raw);
  assert.equal(ok.photos[0], "https://x.test/1.png");
  assert.equal(ok.photos[1], "https://x.test/2.png");
  assert.ok(ok.photos.length <= 8);
  assert.ok(ok.photos.reduce((n,s)=>n+s.length,0) <= 800000);
  const m={name:"S",photos:ok.photos,avatarVanillaSafe:true};
  assert.deepEqual(av.photosFor(m,{vanilla:true}), ok.photos);
  assert.deepEqual(av.photosFor({...m,avatarVanillaSafe:false},{vanilla:true}), []);
  assert.deepEqual(av.photosFor({...m,veil:true},{vanilla:false}), []);
  assert.deepEqual(av.photosFor(m,{vanilla:false,hidden:true}), []);
});
