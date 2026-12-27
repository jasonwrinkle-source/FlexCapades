"use strict";
/* Story default path, not door (Jason correction 2026-12-26 23:10). */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const ctx={window:{}};vm.runInNewContext(read("app/js/view-nav/00-landing.js"),ctx);
const landing=ctx.window.SX.sxLandingView;
test("everything plain opens Stager at any profile count",()=>{
 for(const hash of ["","#","#app","#scribe","#whatever"]) for(const n of [0,1,2,5,null]) assert.equal(landing(hash,"",n),"stager");
 assert.equal(landing("#room=AB12&k=x","",1),"room");
 assert.equal(landing("#app/map","",1),"map");
});
test("single profile defaults Scribe Story Explore, explicit choice preserved in code",()=>{
 assert.match(read("app/js/modules/05ba-scribe-cast-match.js"),/sxLandingProfileCount\(\) === 1\) return "story"/);
 assert.match(read("app/js/modules/05-compat-a-scribe-dialog.js"),/cast\.length === 1\) return "explore"/);
 const menu=read("app/js/view-nav/02-view-menu.js");
 assert.doesNotMatch(menu,/door === "story"/);
 assert.match(menu,/if \(currentView\(\) === "map"\) goScout\(\);/);
 assert.doesNotMatch(read("app/js/view-nav/03-skin-menu.js"),/sxOpenStory\(\)/);
});
test("supersession recorded, companion Stager line remains true",()=>{
 assert.match(read("docs/collaboration/RULINGS.md"),/23:10 CST \| Story default path, not door/);
 assert.match(read("docs/collaboration/RULINGS.md"),/everything still opens on Stager/);
});
