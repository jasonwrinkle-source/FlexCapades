const assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const read = p => fs.readFileSync("app/js/modules/" + p + ".js","utf8");
const ui = read("05-compat-a-scribe-dialog"), composer = read("05bc-scribe-prompt-dialog");
const topics = Array.from({length:40},(_,i)=>({id:"t"+i,poles:[{key:"p"}]}));
const ratings = {a:Object.fromEntries(topics.slice(0,8).map(t=>[t.id,0])),b:{t0:80}};
const controls = [{value:"explore"},{value:"fulfill"}];
const nodes = {storyPurposeField:{dataset:{},querySelectorAll:()=>controls,querySelector:()=>controls.find(r=>r.checked)},
 storyDoor:{value:"guide"},storyDoorHint:{},storyPurposeHint:{}};
let story=true;
const SX={SX_SKIN_TOPICS:topics,sxMapTalkSkin:()=>({id:"questcapades"}),sxPastebackContractInstruction:()=>"contract"};
const c=vm.createContext({e:{byId:k=>nodes[k]},window:{SX,__sxTopicPassesVeil:()=>true},scribeEncounterHandoff:null,
 vt:ratings,scribeCastIds:["a"],sxScribeIsStoryForm:()=>story,sxTopicPassesVeil:id=>id!=="t0",sxCastNameText:id=>id});
vm.runInContext(ui.slice(ui.indexOf("function sxStoryDefault"),ui.indexOf("const storyBox ="))+
 composer.slice(0,composer.indexOf("function sxBuildScribePrompt")),c);
const pick=ids=>c.sxStoryDefault(ids,topics,ratings,()=>true);
assert.equal(pick([]),"explore");
assert.equal(pick(["a"]),"fulfill");
assert.equal(pick(["b"]),"explore");
assert.equal(pick(["a","b"]),"explore");
assert.equal(c.sxStoryDefault(["a"],topics,ratings,id=>id!=="t0"),"explore");
c.scribeCastIds.push("newcomer");
c.sxStoryControls(true);
assert.equal(c.sxStoryEntry().explore,true,"a selected newcomer has no ratings record");
c.scribeCastIds.pop();
c.sxStoryControls(true);
assert.equal(c.sxStoryEntry().explore,false);
controls[0].checked=true; controls[1].checked=false;
c.sxStoryControls(false); assert.equal(c.sxStoryEntry().explore,true);
story=false; assert.equal(c.sxStoryEntry(),null);
story=true;
for(const explore of [false,true]) for(const tell of [false,true]){
 const opt={explore,tell,skin:"questcapades",sex:false};
 const prompt=c.sxStoryFrame(opt);
 assert.match(prompt,tell?/TELL YOUR STORY/:/GUIDE A STORY/);
 assert.match(prompt,explore?/explicitly accepts/:/No measurement/);
 assert.doesNotMatch(prompt,/give and receive|adult fantasy/i);
 const result=c.sxStoryReturn(opt,["a"],["t0","t1"]);
 if(explore){assert.match(result,/contract/);assert.doesNotMatch(result,/\bt0\b/);}
 else {assert.equal(result,"");assert.equal(SX.sxScribeRatingPasteContext,null);}
}
assert.match(c.sxStoryFrame({explore:true,sex:true,skin:"sexcapades"}),/imagine-only/);
assert.equal(c.sxStoryReturn({explore:false},[],[]),"");
assert.equal(SX.sxScribeRatingPasteContext,null);
console.log("PASS: sparse, full, blank, mixed, override, discussion, doors, direction, receipt and Veil");
for (const explore of [true,false]) {
 const guard=c.sxStoryFrame({explore,tell:true,skin:"thanacapades"});
 assert.match(guard,/named human safety handler/);
 assert.doesNotMatch(guard,/lived choices/);
}

const paste=read("05b3c-zero-profile-pending-write");
vm.runInContext(paste.slice(paste.indexOf("function sxReceiptReadback"),paste.indexOf("function sxHandleRatingPaste")),c);
const result=c.sxReceiptReadback({basis:"inferred",label:"Belonging",poles:{join:45},receptivity:{join:-10},reason:"inferred: You chose a small circle."});
assert.match(result,/My reading.*in favor.*reluctant.*small circle/);
assert.doesNotMatch(result,/neutral/);
assert.match(c.sxReceiptReadback({basis:"uncertain",label:"Welcome",poles:{give:0,receive:50}}),/guess.*neutral about giving.*drawn to receiving/);
assert.match(read("05b0b-prompt-core"),/What fits, and what did I get wrong/);
assert.doesNotMatch(c.sxStoryFrame({explore:false,tell:false,skin:"poliscapades"}),/read back/);
console.log("PASS: conversational recap, distinct directions, uncertainty, Fulfill exclusion");
