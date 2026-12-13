/* Actual-only pilot: separate semantic anchors, not numeric equivalence
 * to endorsement. Canonical topic IDs from Oikos and Nous; no taxonomy
 * wording, rating or comparison engine mutation. */
(function(root){
"use strict";
const line=(skin,prompt,labels,choices)=>Object.freeze({skin,actualEnabled:true,anchorVersion:"actual-v1",geometry:"line",axes:["line"],zeroMeaningful:choices.some(c=>c.value===0)?["line"]:[],comparable:false,prompt,labels:{line:labels},choices:{line:choices}});
const choices=(...labels)=>labels.length===2?[{value:-100,label:labels[0]},{value:100,label:labels[1]}]:labels.map((label,i)=>({value:(i-1)*100,label}));
const catalog=Object.freeze({
 xoi0002:line("oikoscapades","What kind of building do you currently live in?","Building form",choices("Detached home","Attached home")),
 xoi0006:line("oikoscapades","How is your present household arranged?","Household sharing",choices("Separate household","Shared household")),
 xoi0007:line("oikoscapades","If multiple adult generations are relevant to your household, how do you currently live?","Generations",choices("Separate homes","Multigenerational household")),
 xoi0010:line("oikoscapades","Are companion animals part of your current household?","Household animals",choices("Animals present","Animal-free")),
 xoi0011:line("oikoscapades","In your typical recent everyday trips, how do you travel?","Transport practice",choices("Mainly private car","Mixed reliance","Mainly shared or active travel")),
 xoi0028:line("oikoscapades","What is your typical recent food pattern?","Food pattern",choices("Predominantly plants","Regular plant and animal foods")),
 xno0035:line("nouscapades","In your ordinary recent life, how far does your felt concern extend?","Experienced reach of concern",choices("Mainly people I encounter","Beings I affect","Beings I may never encounter")),
 xno0038:line("nouscapades","In ordinary recent life, how does your sense of self feel to you?","Felt sense of self",choices("Mostly unified","Coordinating different parts","Mostly plural or many-sided")),
 xno0044:line("nouscapades","During meditation experiences you choose to describe, what was your experienced mental content like?","Experienced mental content",choices("Ordinary mental content","Markedly reduced content","Experienced contentless awareness")),
 xno0045:line("nouscapades","During a past psychedelic experience you choose to describe, how did your sense of self feel?","Experienced self-boundaries",choices("Ordinary boundaries","Softened boundaries","Experienced dissolution"))
});
function forSkin(skin){return Object.fromEntries(Object.entries(catalog).filter(([,v])=>v.skin===skin));}
const api=Object.freeze({catalog,forSkin});
if(typeof module==="object"&&module.exports)module.exports=api;else root.SXActualAnchors=api;
})(typeof window==="object"?window:globalThis);
