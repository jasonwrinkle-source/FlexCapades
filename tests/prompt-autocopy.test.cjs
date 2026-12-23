// Prompt auto-copy (2026-12-14, Jason): hitting a button that
// generates a prompt also copies it to the clipboard, in addition
// to whatever else it does. Trusted clicks only, so programmatic
// prompt builds never clobber the clipboard. Success toasts;
// failure opens the fallback disclosure and selects the text.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
let fails = 0;
const check = (name, cond) => { if (!cond) { console.error("FAIL:", name); fails++; } };

const core = (read("app/js/modules/03d0a-outline-state-hotlist-guided-ladder.js") + read("app/js/modules/03d0b-outline-state-progress-milestones-tabs.js"));
check("helper defined", core.includes("async function sxAutoCopyPrompt"));
check("helper exported", core.includes("window.SX.sxAutoCopyPrompt = sxAutoCopyPrompt"));
check("helper writes clipboard", core.includes("navigator.clipboard.writeText(text)"));
check("helper toasts success", core.includes('sxShowStatusToast(label + " copied to clipboard.")'));
check("helper opens disclosure on failure", core.includes("opts.disclosure.open = true"));
check("helper selects fallback text", core.includes("opts.textarea.select()"));

const scribe = (read("app/js/modules/05-compat-a-scribe-dialog.js") + read("app/js/modules/05-compat-b-export-share.js"));
check("scribe Prompt handler takes event", scribe.includes('addEventListener("click", async function(ev)'));
check("scribe auto-copy trusted only", (scribe.match(/ev\.isTrusted && .*sxAutoCopyPrompt/g) || []).length >= 2);
check("scribe zero-profile auto-copy", scribe.includes('label: "Prompt", statusEl: e.byId("sceneDownloadStatus"), disclosure: e.byId("scribeManualPath")'));
check("novelai auto-copy", scribe.includes('label: "NovelAI prompt"'));

const interview = read("app/js/modules/05b5-interview-me.js");
check("interview open auto-copy trusted", interview.includes("ev.isTrusted") && interview.includes('label: "Interview prompt"'));

const carto = read("app/js/modules/05b4a-cartography-scope-start.js") + read("app/js/modules/05b4b-cartography-answer-lookback.js");
check("look-back auto-copy trusted", carto.includes("ev.isTrusted") && carto.includes('label: "Look-back prompt"'));
check("stop passes event", carto.includes("sxCartographyStop(ev)") && carto.includes("sxCartographyShowLookback(ev)"));

const pitch = read("app/js/pitch-pitcher.js");
check("pitch packet auto-copy via helper", pitch.includes('label: "Prompt packet"'));

const manual = read("app/companion.html");
check("manual says Prompt auto-copies", manual.includes("also copies it to your clipboard automatically"));

if (fails) { console.error(fails + " failure(s)"); process.exit(1); }
console.log("prompt-autocopy: PASS");
