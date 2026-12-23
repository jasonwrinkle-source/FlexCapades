const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync("app/js/skin-loader/03a-hostname-taxonomy-apply.js","utf8")+fs.readFileSync("app/js/skin-loader/03b-scribe-setter-panels-chips.js","utf8")+fs.readFileSync("app/js/skin-loader/03c-sample-roster-stack-menus.js","utf8");
const {samples}=JSON.parse(fs.readFileSync("app/data/skins/forescapades.json","utf8"));
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.attrs={};this.classList={remove(){}}}
  appendChild(node){node.remove();node.parentElement=this;this.children.push(node)}
  remove(){const p=this.parentElement;if(p)p.children=p.children.filter(c=>c!==this);this.parentElement=null}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,v){this[k]=v}
  all(){return this.children.flatMap(c=>[c,...c.all()])}
  querySelectorAll(s){return this.all().filter(c=>s.split(", ").some(k=>k[0]==="."?(c.className||"").split(" ").includes(k.slice(1)):c.tag===k))}
}
const root=new Element("main"), arch=new Element("div"), menu=new Element("div");
root.appendChild(arch);root.appendChild(menu);
const document={createElement:t=>new Element(t),getElementById:id=>({profileArchetypeMenu:arch,profileSampleMenu:menu})[id]};
let batch;
const SX={SX_LOAD_SAMPLES(m,k){batch=Array.from(k)},SX_WIRE_SAMPLE_SUBMENU(entry,m,back){entry.click=()=>m.hidden=false;back.click=()=>m.hidden=true}};
const ctx={document,window:{SX},currentSkinId:()=>"forescapades",ensureRosterAddActions(){}};
vm.runInNewContext(src.slice(src.indexOf("  function rebuildSampleMenu("),src.indexOf("  function ensureRosterAddActions(")),ctx);
const keys=m=>m.all().map(c=>c.attrs["data-sample-profile"]).filter(Boolean);
for(let i=0;i<2;i++){
  ctx.rebuildSampleMenu(samples);
  const panels=root.all().filter(c=>c.id==="profileStackMenu-for-baptist");
  assert.equal(panels.length,1);
  const panel=panels[0];
  assert.equal(panel.__sxTrigger.children[0].textContent,"Baptist");
  panel.__sxTrigger.click();assert.equal(panel.hidden,false);
  assert.equal(panel.querySelectorAll("details").length,5);
  assert.equal(panel.querySelectorAll(".sample-stack-load-all").length,0);
  assert.equal(keys(panel).length,21);
  assert(!keys(root).includes("for-baptist"));
  for(const d of panel.querySelectorAll("details")){
    const branch=d.children[0].textContent;
    for(const k of keys(d))assert.equal(samples[k].stack,branch);
    const dates=keys(d).map(k=>samples[k].date);
    assert.equal(dates.pop(),"present");
    assert(dates.length>=3);
    assert.deepEqual(dates,dates.slice().sort());
    d.querySelectorAll(".sample-branch-load-all")[0].click();
    assert.deepEqual(batch,keys(d));
  }
  panel.children[0].click();assert(panel.hidden);
}
ctx.rebuildSampleMenu({});assert.equal(SX.SX_SAMPLE_SUBMENUS.length,0);
delete SX.SX_WIRE_SAMPLE_SUBMENU;
ctx.rebuildSampleMenu(samples);assert.equal(arch.querySelectorAll("summary").length,5);
assert.equal(new Set(keys(root)).size,keys(root).length);
console.log("Branch menus, dated layers, repeated rebuilds, cleanup and fallback passed");
