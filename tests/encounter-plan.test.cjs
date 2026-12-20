const {readFileSync}=require('node:fs');
const vm=require('node:vm'); const assert=require('node:assert/strict');
const src=readFileSync('app/js/modules/05b2-scribe-prompts.js','utf8');

function extractFunction(src, name) {
    const marker = `function ${name}(`;
    const start = src.indexOf(marker);
    assert.ok(start >= 0, `Could not find ${marker}`);
    let i = src.indexOf("{", src.indexOf(")", start));
    let depth = 0, inStr = null, esc = false;
    for (; i < src.length; i++) {
        const ch = src[i];
        if (inStr) {
            if (esc) { esc = false; continue; }
            if (ch === "\\") { esc = true; continue; }
            if (ch === inStr) inStr = null;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") { inStr = ch; continue; }
        if (ch === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) break; continue; }
        if (ch === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; if (i <= 0) break; continue; }
        if (ch === "{") depth++;
        else if (ch === "}") { depth--; if (depth === 0) return src.slice(start, i + 1); }
    }
    throw new Error(`Unterminated function ${name}`);
}
const context=vm.createContext({window:{SX:{}},sxAliasProfileOneText:x=>x,sxCastNameText:x=>x,tt:{},sxNoteShared:{}});
const stateSrc=readFileSync('app/js/modules/02j-profile-state.js','utf8');
['sxNoteStrings','sxSharedNoteStrings','sxPrivateNoteStrings'].forEach(fn=>vm.runInContext(extractFunction(stateSrc,fn),context));
// Version-mix fail-safe (2026-12-12): pack code resolves the note
// helpers through window.SX, as the bootstrap exports them.
context.window.SX.sxNoteStrings=context.sxNoteStrings;
context.window.SX.sxSharedNoteStrings=context.sxSharedNoteStrings;
context.window.SX.sxPrivateNoteStrings=context.sxPrivateNoteStrings;
vm.runInContext(readFileSync('app/js/modules/05b0b-prompt-core.js','utf8'),context);
vm.runInContext(src,context);
const item=(id,score,primaryOp)=>({id,label:id,score,primaryOp});
const a=item('a',90,'cross'), b=item('b',80,'straight'), c=item('c',70,'minus'), d=item('d',60,'minus'), f={...item('f',99,'cross'),fantasyOnly:true};
const raw={established:[a,b,c,d,f],curious:[],warmup:[a,f],movements:{communion:[a,f],commonGround:[b],dialectic:[c,d]}};
let p=context.sxEncounterPlan(['A','B'],'full_arc',{match:raw,length:540,unit:'words'});
assert.equal(p.established.length,3); assert.equal(p.movements.dialectic.length,1);assert.equal(p.movements.communion.length,1);assert.equal(p.budgeted,true);
p=context.sxEncounterPlan(['A','B'],'full_arc',{match:raw,length:1,selectedIds:['b','c']});
assert.equal(p.established.length,2);assert.equal(p.recommendLonger,true);
p=context.sxEncounterPlan(['A','B'],'full_arc',{match:raw,length:1,customizedBrief:true});
assert.equal(p.established.length,4);assert.equal(p.recommendLonger,true);
context.sxProfileNotes={A:{a:{text:'secret'}},B:{a:{text:'allowed'}},C:{a:['legacy']}}; context.tt=context.sxProfileNotes; context.sxNoteShared={A:{a:false},B:{a:true}};
const note=context.sxPersonalNoteText('a',['A','B','C']);assert.match(note,/allowed/);assert.doesNotMatch(note,/secret|legacy/);
console.log('Encounter selection, full-arc pruning, protected IDs, custom brief scope and explicit note sharing passed.');
context.sxDecodeTopicStance=(topic,id)=>({shape:{keys:['left','right']},advocacy:{left:80},receptivity:id==='A'?{right:50}:null,leftKnown:true,left:80});
context.sxWidgetConfig=()=>({keys:['left','right'],labels:['Left','Right']});
context.window.SX.SX_RESEARCH_FOR_TOPIC=()=>({left:{reasons:'possible reason',statistic:'No reliable statistic found.',move:'new evidence'}});
context.scribeOperation='minus';context.scribeRigor=5;context.scribeLengthValue='5';context.scribeLengthUnit='paragraphs';context.scribeDetailLevel='balanced';
const data=context.sxEncounterPlan(['A','B'],'minus',{match:{established:[a],curious:[]},length:5});
const prompt=context.sxComposeScribeDiscussion({castIds:['A','B'],isSingle:false,castNameList:'A and B',leadName:'A',promptMatchData:data,sections:{M:data.established,I:[],_:'none',j:'paragraphs'}});
assert.match(prompt,/receptivity \[\["right",50\]\]/);assert.match(prompt,/receptivity unrecorded/);assert.match(prompt,/possible reason/);assert.match(prompt,/new evidence/);assert.doesNotMatch(prompt,/secret|legacy|No reliable statistic found/);assert.match(prompt,/Equal standing|equal standing/);
console.log('Assembled discussion composer: research context, per-pole receptivity, missing data, explicit note sharing and literary guidance passed.');
p=context.sxEncounterPlan(['A','B'],'full_arc',{match:raw,length:10,unit:'paragraphs',selectedIds:['b'],exactScope:true,customizedBrief:true});
assert.deepEqual(Array.from(p.established,x=>x.id),['b']);
p=context.sxEncounterPlan(['A','B'],'full_arc',{match:raw,selectedIds:['f'],exactScope:true});
assert.deepEqual(Array.from(p.unavailableSelected),['f']);
context.sxProfileNotes={A:{a:['private'],b:['shared'],c:['legacy']},B:{a:['other']}}; context.tt=context.sxProfileNotes; context.sxNoteShared={A:{a:false,b:true}};
assert.match(context.sxPersonalNoteText('b',['A']),/shared/);
assert.equal(context.sxPersonalNoteText('a',['A']),'');
assert.equal(context.sxPersonalNoteText('c',['A']),'');
assert.deepEqual(Array.from(context.sxPrivateEncounterNotes('A',['a','b']),x=>x.text),['private']);
assert.deepEqual(Array.from(context.sxPrivateEncounterNotes('A',['b']),x=>x.text),[]);
console.log('Exact handoff scope, stale excluded selection, authoritative durable flags and private-only extraction passed.');
const polis = {"id":"xpo0007","label":"Civic Resource Allocation Pentad","research":{"healthcare-social-welfare":{"reasons":"health and a floor under income are preconditions for every other good; a society is judged by whether illness means ruin.","statistic":"No reliable statistic found.","move":"evidence that welfare spending at the margin bought less wellbeing than the same funds elsewhere."},"infrastructure-clean-energy":{"reasons":"roads, grids and water are the platform all private activity stands on; deferred maintenance compounds like debt.","statistic":"No reliable statistic found.","move":"audits showing infrastructure funds systematically wasted relative to other uses."},"education-science-frontier-rd":{"reasons":"knowledge compounds across generations and markets underfund research whose returns no firm can capture; education is the main ladder of mobility.","statistic":"No reliable statistic found.","move":"evidence that public R&D and education spending had stopped raising productivity or mobility."},"defense-border-security-resilience":{"reasons":"safety is the first public good, without which all others are hostage; deterrence is cheaper than war.","statistic":"No reliable statistic found.","move":"evidence that current security spending already exceeded any plausible threat by a wide margin."},"ecology-climate-biodiversity":{"reasons":"ecosystems are irreplaceable capital whose loss is irreversible; future generations cannot bid in today's markets.","statistic":"human-caused warming reached about 1.1 °C in 2011–2020 relative to 1850–1900 (IPCC AR6 Synthesis Report, 2023).","move":"evidence that ecological decline was reversing without public priority."}}};
const keys=Object.keys(polis.research);
context.sxWidgetConfig=()=>({keys,labels:keys});
context.window.SX.SX_RESEARCH_FOR_TOPIC=id=>id===polis.id?polis.research:null;
context.sxDecodeTopicStance=(topic,id)=>({shape:{keys},[keys[4]+'Known']:true,[keys[4]]:id==='A'?85:-80,advocacy:{[keys[4]]:id==='A'?85:-80},receptivity:{[keys[0]]:40}});
const rendered=context.sxEncounterTopicText({id:polis.id,label:polis.label,detail:'Synthetic test profiles; opposing recorded ratings'},['A','B']);
assert.match(rendered,/IPCC AR6 Synthesis Report/);assert.match(rendered,/not either voice's own reason/);assert.match(rendered,/ecological decline was reversing/);
console.log('Current canonical Polis research fixture: statistic, rejected-pole attribution and movement notes passed.');
context.sxWidgetConfig=()=>({keys:['left','right'],labels:['Left','Right']});
context.sxDecodeTopicStance=(topic,id)=>({shape:{keys:['left','right']},advocacy:{line:id==='A'?70:-40},receptivity:{line:25}});
const lineRendered=context.sxEncounterTopicText({id:'lineTopic',label:'Spectrum Topic',detail:'Line stance'},['A','B']);
assert.match(lineRendered,/advocacy \[\["line",70\]\]/);assert.match(lineRendered,/advocacy \[\["line",-40\]\]/);assert.match(lineRendered,/receptivity \[\["line",25\]\]/);
console.log('Trilinear-line numeric advocacy/receptivity serialization passed.');
assert.match(prompt,/CRAFT EXAMPLE/);
assert.match(prompt,/Fidelity means preserving the meaning/);
assert.doesNotMatch(prompt,/FULL ARC MOVEMENTS — STRUCTURE|RATED PREFERENCE DETAIL/);
assert.match(rendered,/RECORDED VOICES/);
console.log('Third-generation compact composer and craft example passed.');
assert.match(context.sxIndabaPresentationRule(false,['Democratic','Republican']),/No speaker labels, dialogue/);
const dramatized=context.sxIndabaPresentationRule(true,['Democratic','Republican']);
assert.match(dramatized,/NARRATOR: and DEMOCRATIC:, REPUBLICAN:/);
assert.match(dramatized,/NARRATOR alone presents research/);
assert.match(dramatized,/explicitly authorized personal reasons/);
console.log('Narrated default and dramatized speaker attribution rules passed.');
const viewsHtml=readFileSync('app/html/03-views.html','utf8');
assert.match(viewsHtml,/id="scribePresentationField"/);
assert.match(viewsHtml,/id="scribePresNarrated"[^>]*checked/);
assert.match(viewsHtml,/id="scribePresDramatized"/);
assert.doesNotMatch(viewsHtml,/id="setterDetailsWrap"[^>]*\bopen=/);
const briefIdx=viewsHtml.indexOf('id="scribeBriefDetails"');
const scribeChipsIdx=viewsHtml.indexOf('id="scribeDetailsChips"');
assert.ok(scribeChipsIdx>0 && briefIdx>scribeChipsIdx,'scribeDetailsChips must render outside collapsed scribeBriefDetails');
const loaderSrc=readFileSync('app/js/skin-loader/03-taxonomy-loader-layout.js','utf8');
assert.match(loaderSrc,/Exploratory campfire/);
assert.match(loaderSrc,/typeof c === "string"/);
assert.match(loaderSrc,/resolveDetailsChips/);
console.log('Visible-by-default framing chips, string-chip normalization and pre-generation Presentation controls passed.');
