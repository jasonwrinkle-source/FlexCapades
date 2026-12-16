// Conversational cartography — validation harness (design §7).
// Runs the design's validation approach on 5 synthetic users with
// known ground-truth ratings on Quest topics, using the REAL
// look-back prompt builder (sxCartographyBuildLookbackPrompt) and the
// REAL map-talk parser (sxParsePredictedRatings), extracted via vm
// like the other suites. The AI in the loop is a deterministic
// rule-based reference look-back — a stand-in that follows the
// prompt's §4 distinctions exactly. That validates the PIPELINE
// (prompt → block → parse → review), NOT real-AI inference accuracy;
// a real AI's accuracy is out of scope for this harness and must be
// measured separately before any claim about it.
//
// Pass criteria (design §7, restated by the build order):
//  - precision >= 0.80 on explicit suggestions
//  - zero suggestions for topics never spoken to
//  - zero suggestions contradicting a known explicit ground-truth
//    rating by more than 40
//  - all merely-considered topics left unrated
//  - all passed / unreached topics left unset
//  - review recovery: after the batch review (keep / correct / drop),
//    the recorded map matches ground truth within +-20 on every
//    topic the reviewer kept
// A second test drives a NAIVE over-inferring AI (it suggests for a
// considered topic and an unspoken one) and asserts the REVIEW step
// — not the parser — is what stops those from being recorded.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

// Values created inside a vm context live in another realm, so
// assert.deepStrictEqual rejects them against host-realm literals.
// Round-trip plain data into the host realm before comparing.
function h(v) { return JSON.parse(JSON.stringify(v)); }

function extractFunction(src, name) {
    const marker = `function ${name}(`;
    const start = src.indexOf(marker);
    assert.ok(start >= 0, `Could not find ${marker}`);
    let p = src.indexOf("(", start), pDepth = 0;
    for (; p < src.length; p++) {
        if (src[p] === "(") pDepth++;
        else if (src[p] === ")") { pDepth--; if (pDepth === 0) break; }
    }
    let i = src.indexOf("{", p);
    assert.ok(i >= 0, `Could not find opening brace for ${name}`);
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
        else if (ch === "}") {
            depth--;
            if (depth === 0) return src.slice(start, i + 1);
        }
    }
    throw new Error(`Unterminated function ${name}`);
}

// ---------------------------------------------------------------- fixtures
// Quest topics used by the synthetic users (real ids + pole keys,
// questions shortened from the skin). Only pole topics — the parser
// needs pole keys to validate a suggestion.
const TOPICS = {
    "xqu0081": { label: "Advancement and XP", poles: ["xp-based", "milestone-based", "skill-based"], question: "How does your group handle advancement — XP, milestones, or skill-based?" },
    "xqu0080": { label: "Loot and treasure", poles: ["the-point", "incidental", "a-tool"], question: "What role does loot and treasure play for you?" },
    "xqu0032": { label: "Character death", poles: ["permanent", "costly-reversible", "cheap-resurrection"], question: "What happens when a character dies?" },
    "xqu0001": { label: "Your seat", poles: ["game-master", "player", "rotating"], question: "Where do you sit at the table: running the game, playing in it, or rotating?" },
    "xqu0009": { label: "System weight", poles: ["rules-light", "medium-crunch", "heavy-crunch"], question: "How much machinery should the game carry?" },
    "xqu0036": { label: "Plot structure", poles: ["sandbox", "structured-sandbox", "railroad"], question: "Do you prefer a sandbox, a structured story, or a railroad?" },
    "xqu0083": { label: "Combat share of the session", poles: ["mostly-combat", "balanced", "little-combat"], question: "How much of the session is combat?" },
    "xqu0073": { label: "Prep vs. Improvisation", poles: ["curated-story-arc", "reactive-sandbox-prep", "zero-prep-play-to-find-out"], question: "Do you prep a curated arc, react to the table, or play to find out?" },
    "xqu0028": { label: "Dice honesty", poles: ["fudge", "avert-disaster", "let-them-fall"], question: "When the dice say disaster, do you fudge, avert it, or let it fall?" },
    "xqu0076": { label: "Character Mortality", poles: ["plot-armored-arcs", "telegraphed-fair-lethality", "osr-meat-grinder-danger"], question: "How deadly should the world be?" },
    "xqu0072": { label: "Rulings vs. Rules", poles: ["gm-fiat-common-sense", "consistent-written-precedent"], question: "Rulings or rules — GM fiat and common sense, or consistent written precedent?" },
    "xqu0045": { label: "Tone", poles: ["comedy", "darkness"], question: "What tone does your table lean toward — comedy, darkness?" },
    "xqu0082": { label: "Build optimisation", poles: ["optimised", "balanced", "expressive"], question: "How optimised is your character build?" },
    "xqu0063": { label: "Phones at the table", poles: ["tool-lifeline", "immersion-predator"], question: "Phones at the table — a tool, or an immersion predator?" },
    "xqu0078": { label: "Acting vs. Third-Person Narration", poles: ["first-person-voice-dialogue", "third-person-authorial-summary"], question: "Do you speak in first person, in character, or narrate in third person?" },
    "xqu0074": { label: "Shared Worldbuilding", poles: ["gm-authored-mystery", "players-co-author-setting"], question: "Who authors the world — the GM alone, or do the players co-author it?" },
    "xqu0079": { label: "Spotlight & Party Cohesion", poles: ["unified-cooperative-party", "inter-party-friction-secrets"], question: "One unified party, or friction and secrets between characters?" },
    "xqu0075": { label: "Metagaming & Table Talk", poles: ["strict-in-character-fog", "open-writers-room-collaboration"], question: "Strictly in character, or an open writers' room?" },
    "xqu0002": { label: "Player styles", poles: ["anchor", "wanderer", "gap-filler"], question: "The character stance you bring to a party — anchor, wanderer, or gap-filler?" },
    "xqu0046": { label: "Grid vs. Theater of the Mind", poles: ["tactical-grid", "theater-of-the-mind"], question: "Tactical grid, or theater of the mind?" }
};

// A turn annotation is what the turn EXPRESSES (ground truth for the
// harness), not what the app records. The reference look-back reads
// only answer turns with a `suggest` annotation; considering / pass /
// unknown turns and topics never reached produce NO suggestion.
function guide(tid) { return { role: "guide", kind: "question", text: TOPICS[tid].question, topicId: tid }; }
function answer(tid, text, suggest, basis) { return { role: "user", kind: "answer", text, topicId: tid, suggest, basis }; }
function considering(tid, text) { return { role: "user", kind: "answer", text, topicId: tid, considering: true }; }
function pass(tid, text) { return { role: "user", kind: "unknown", text, topicId: tid, passed: true }; }

// Five synthetic users. Each carries ground truth on 8-10 topics:
// some spoken to (explicit or inferred), some merely considered
// (ground truth exists but the person only considered it — the
// look-back must NOT suggest it), some passed, some never reached.
const USERS = [
    {
        name: "Maya (design sample dialogue)",
        topicIds: ["xqu0081", "xqu0080", "xqu0032", "xqu0009", "xqu0036", "xqu0076", "xqu0083", "xqu0001", "xqu0073"],
        groundTruth: {
            "xqu0081": { "milestone-based": 90, "xp-based": -30, "skill-based": 0 },
            "xqu0080": { "incidental": 70, "the-point": -40, "a-tool": 30 },
            "xqu0032": { "costly-reversible": 80, "permanent": -20, "cheap-resurrection": -60 },
            "xqu0009": { "rules-light": 60, "medium-crunch": 20, "heavy-crunch": -50 },
            "xqu0036": { "sandbox": 70, "structured-sandbox": 40, "railroad": -80 },
            "xqu0076": { "osr-meat-grinder-danger": 40, "telegraphed-fair-lethality": 60, "plot-armored-arcs": -30 },
            "xqu0083": { "balanced": 60, "mostly-combat": 20, "little-combat": -10 },
            "xqu0001": { "player": 70, "rotating": 30, "game-master": -20 },
            "xqu0073": { "reactive-sandbox-prep": 50, "curated-story-arc": 20, "zero-prep-play-to-find-out": -30 }
        },
        considered: ["xqu0076"], passed: ["xqu0083"], unreached: ["xqu0001", "xqu0073"],
        turns: [
            guide("xqu0081"),
            answer("xqu0081", "I hate counting XP. We play milestone — when the story says we've earned it, we level.", { "milestone-based": 90, "xp-based": -30, "skill-based": 0 }, "explicit"),
            guide("xqu0080"),
            answer("xqu0080", "Loot is incidental for me — I like finding a useful tool now and then, but chasing treasure for its own sake bores me.", { "incidental": 70, "the-point": -40, "a-tool": 30 }, "explicit"),
            guide("xqu0032"),
            answer("xqu0032", "None of my characters has ever died. But once, a friend's character died and we brought her back at a real cost — a quest, a sacrifice — and that felt right.", { "costly-reversible": 80, "permanent": -20, "cheap-resurrection": -60 }, "inferred"),
            guide("xqu0009"),
            answer("xqu0009", "Light rules for me. Heavy crunch slows everything down.", { "rules-light": 60, "medium-crunch": 20, "heavy-crunch": -50 }, "explicit"),
            guide("xqu0036"),
            answer("xqu0036", "Sandbox, definitely. A railroad kills it for me.", { "sandbox": 70, "structured-sandbox": 40, "railroad": -80 }, "explicit"),
            guide("xqu0076"),
            considering("xqu0076", "OSR meat-grinder sounds fascinating — I've read about it and it sounds thrilling — but I've never played that deadly. I don't know if I'd actually enjoy it."),
            guide("xqu0083"),
            pass("xqu0083", "I don't know — it varies so much I can't put a number on it.")
        ]
    },
    {
        name: "The GM",
        topicIds: ["xqu0001", "xqu0073", "xqu0072", "xqu0045", "xqu0028", "xqu0082", "xqu0063", "xqu0081", "xqu0080", "xqu0032"],
        groundTruth: {
            "xqu0001": { "game-master": 90, "player": 20, "rotating": 40 },
            "xqu0073": { "curated-story-arc": 80, "reactive-sandbox-prep": 30, "zero-prep-play-to-find-out": -40 },
            "xqu0072": { "gm-fiat-common-sense": 70, "consistent-written-precedent": 20 },
            "xqu0045": { "comedy": 60, "darkness": -30 },
            "xqu0028": { "let-them-fall": 85, "avert-disaster": -20, "fudge": -70 },
            "xqu0082": { "optimised": 50, "balanced": 40, "expressive": 20 },
            "xqu0063": { "tool-lifeline": 60, "immersion-predator": -40 },
            "xqu0081": { "milestone-based": 50, "xp-based": 30, "skill-based": 10 },
            "xqu0080": { "a-tool": 60, "incidental": 30, "the-point": -20 },
            "xqu0032": { "permanent": 40, "costly-reversible": 50, "cheap-resurrection": -30 }
        },
        considered: ["xqu0082"], passed: ["xqu0063"], unreached: ["xqu0081", "xqu0080", "xqu0032"],
        turns: [
            guide("xqu0001"),
            answer("xqu0001", "I run the game — that's my seat. I play sometimes, but GMing is where I live.", { "game-master": 90, "player": 20, "rotating": 40 }, "explicit"),
            guide("xqu0073"),
            answer("xqu0073", "I prep a curated arc. Zero-prep would leave me flailing.", { "curated-story-arc": 80, "reactive-sandbox-prep": 30, "zero-prep-play-to-find-out": -40 }, "explicit"),
            guide("xqu0072"),
            answer("xqu0072", "GM fiat and common sense. Written precedent matters, but the table's sense of what's fair wins.", { "gm-fiat-common-sense": 70, "consistent-written-precedent": 20 }, "explicit"),
            guide("xqu0045"),
            answer("xqu0045", "Comedy. Darkness has its place, but I lean funny.", { "comedy": 60, "darkness": -30 }, "explicit"),
            guide("xqu0028"),
            answer("xqu0028", "Let the dice fall. Fudging is a lie the table can feel.", { "let-them-fall": 85, "avert-disaster": -20, "fudge": -70 }, "explicit"),
            guide("xqu0082"),
            considering("xqu0082", "An optimised build sounds fun — I've read the guides — but I've never built one. I don't know if I'd enjoy playing it."),
            guide("xqu0063"),
            pass("xqu0063", "Phones — honestly, I haven't thought about it. I don't know.")
        ]
    },
    {
        name: "Story-first player",
        topicIds: ["xqu0083", "xqu0078", "xqu0074", "xqu0079", "xqu0075", "xqu0036", "xqu0076", "xqu0028", "xqu0081", "xqu0009"],
        groundTruth: {
            "xqu0083": { "little-combat": 80, "balanced": 30, "mostly-combat": -70 },
            "xqu0078": { "first-person-voice-dialogue": 90, "third-person-authorial-summary": 10 },
            "xqu0074": { "players-co-author-setting": 75, "gm-authored-mystery": 25 },
            "xqu0079": { "unified-cooperative-party": 85, "inter-party-friction-secrets": -50 },
            "xqu0075": { "open-writers-room-collaboration": 70, "strict-in-character-fog": -40 },
            "xqu0036": { "structured-sandbox": 60, "sandbox": 20, "railroad": -60 },
            "xqu0076": { "telegraphed-fair-lethality": 50, "plot-armored-arcs": 30, "osr-meat-grinder-danger": -60 },
            "xqu0028": { "avert-disaster": 40, "let-them-fall": 10, "fudge": -20 },
            "xqu0081": { "milestone-based": 60, "xp-based": 0, "skill-based": 20 },
            "xqu0009": { "medium-crunch": 50, "rules-light": 30, "heavy-crunch": -40 }
        },
        considered: ["xqu0076"], passed: ["xqu0028"], unreached: ["xqu0081", "xqu0009"],
        turns: [
            guide("xqu0083"),
            answer("xqu0083", "Combat is the smallest part for me. Mostly talk, mostly story.", { "little-combat": 80, "balanced": 30, "mostly-combat": -70 }, "explicit"),
            guide("xqu0078"),
            answer("xqu0078", "I speak in first person, in character. Third-person summary feels like reading a report.", { "first-person-voice-dialogue": 90, "third-person-authorial-summary": 10 }, "explicit"),
            guide("xqu0074"),
            answer("xqu0074", "I love co-authoring the world. A GM-only mystery leaves me cold.", { "players-co-author-setting": 75, "gm-authored-mystery": 25 }, "explicit"),
            guide("xqu0079"),
            answer("xqu0079", "We're one party. Secrets between characters just split the table.", { "unified-cooperative-party": 85, "inter-party-friction-secrets": -50 }, "explicit"),
            guide("xqu0075"),
            answer("xqu0075", "Open writers' room — we talk tactics out of character all the time.", { "open-writers-room-collaboration": 70, "strict-in-character-fog": -40 }, "explicit"),
            guide("xqu0036"),
            answer("xqu0036", "I like a story that has somewhere to go, but I want to choose how we get there.", { "structured-sandbox": 60, "sandbox": 20, "railroad": -60 }, "inferred"),
            guide("xqu0076"),
            considering("xqu0076", "A deadly world sounds intense and I keep thinking about it, but I've never played one — I don't know if I'd actually want it."),
            guide("xqu0028"),
            pass("xqu0028", "Fudging — I don't know how I feel about it. It depends.")
        ]
    },
    {
        name: "OSR player",
        topicIds: ["xqu0076", "xqu0032", "xqu0009", "xqu0036", "xqu0028", "xqu0082", "xqu0080", "xqu0081", "xqu0001"],
        groundTruth: {
            "xqu0076": { "osr-meat-grinder-danger": 90, "telegraphed-fair-lethality": 30, "plot-armored-arcs": -80 },
            "xqu0032": { "permanent": 85, "costly-reversible": 10, "cheap-resurrection": -90 },
            "xqu0009": { "rules-light": 80, "medium-crunch": 0, "heavy-crunch": -60 },
            "xqu0036": { "sandbox": 90, "structured-sandbox": 20, "railroad": -90 },
            "xqu0028": { "let-them-fall": 90, "avert-disaster": -60, "fudge": -90 },
            "xqu0082": { "expressive": 70, "balanced": 30, "optimised": -40 },
            "xqu0080": { "incidental": 50, "a-tool": 40, "the-point": -30 },
            "xqu0081": { "xp-based": 80, "milestone-based": -20, "skill-based": 10 },
            "xqu0001": { "player": 80, "game-master": 10, "rotating": 30 }
        },
        considered: ["xqu0082"], passed: ["xqu0080"], unreached: ["xqu0081", "xqu0001"],
        turns: [
            guide("xqu0076"),
            answer("xqu0076", "The meat-grinder is the point — danger makes it real. Plot armor ruins it.", { "osr-meat-grinder-danger": 90, "telegraphed-fair-lethality": 30, "plot-armored-arcs": -80 }, "explicit"),
            guide("xqu0032"),
            answer("xqu0032", "Death should be permanent. Cheap resurrection makes nothing matter.", { "permanent": 85, "costly-reversible": 10, "cheap-resurrection": -90 }, "explicit"),
            guide("xqu0009"),
            answer("xqu0009", "Rules-light, always. Heavy crunch is a spreadsheet, not a game.", { "rules-light": 80, "medium-crunch": 0, "heavy-crunch": -60 }, "explicit"),
            guide("xqu0036"),
            answer("xqu0036", "Pure sandbox. A railroad is the GM playing with themselves.", { "sandbox": 90, "structured-sandbox": 20, "railroad": -90 }, "explicit"),
            guide("xqu0028"),
            answer("xqu0028", "Let them fall — no fudging, ever. The dice are the game.", { "let-them-fall": 90, "avert-disaster": -60, "fudge": -90 }, "explicit"),
            guide("xqu0082"),
            considering("xqu0082", "Expressive builds sound fun — a character that's a statement — but I've never built one that way. Considering it, not endorsing it."),
            guide("xqu0080"),
            pass("xqu0080", "Loot — I don't know, it's just there. I don't have a position on it.")
        ]
    },
    {
        name: "Rotating casual",
        topicIds: ["xqu0001", "xqu0002", "xqu0080", "xqu0081", "xqu0046", "xqu0083", "xqu0073", "xqu0032", "xqu0076", "xqu0028"],
        groundTruth: {
            "xqu0001": { "rotating": 85, "player": 40, "game-master": -10 },
            "xqu0002": { "gap-filler": 80, "anchor": 30, "wanderer": 10 },
            "xqu0080": { "a-tool": 75, "incidental": 40, "the-point": -30 },
            "xqu0081": { "skill-based": 70, "milestone-based": 40, "xp-based": -20 },
            "xqu0046": { "theater-of-the-mind": 65, "tactical-grid": -25 },
            "xqu0083": { "balanced": 50, "mostly-combat": 10, "little-combat": -10 },
            "xqu0073": { "reactive-sandbox-prep": 60, "curated-story-arc": 30, "zero-prep-play-to-find-out": 0 },
            "xqu0032": { "costly-reversible": 60, "permanent": -10, "cheap-resurrection": -40 },
            "xqu0076": { "telegraphed-fair-lethality": 55, "plot-armored-arcs": 20, "osr-meat-grinder-danger": -50 },
            "xqu0028": { "avert-disaster": 50, "let-them-fall": 20, "fudge": 0 }
        },
        considered: ["xqu0073"], passed: ["xqu0032"], unreached: ["xqu0076", "xqu0028"],
        turns: [
            guide("xqu0001"),
            answer("xqu0001", "We rotate — I like playing and running. Sitting in one seat forever would bore me.", { "rotating": 85, "player": 40, "game-master": -10 }, "explicit"),
            guide("xqu0002"),
            answer("xqu0002", "I'm the gap-filler, whatever the party needs. Anchor's fine too, but filling the gap is my thing.", { "gap-filler": 80, "anchor": 30, "wanderer": 10 }, "explicit"),
            guide("xqu0080"),
            answer("xqu0080", "Loot as a tool — I like a magic item that solves a problem. Treasure for its own sake, no.", { "a-tool": 75, "incidental": 40, "the-point": -30 }, "explicit"),
            guide("xqu0081"),
            answer("xqu0081", "Skill-based advancement feels most natural to me. XP counting is a chore.", { "skill-based": 70, "milestone-based": 40, "xp-based": -20 }, "explicit"),
            guide("xqu0046"),
            answer("xqu0046", "Theater of the mind — I hate the grid. It turns the game into a board.", { "theater-of-the-mind": 65, "tactical-grid": -25 }, "explicit"),
            guide("xqu0083"),
            answer("xqu0083", "I like a bit of everything, mostly the story between fights.", { "balanced": 50, "mostly-combat": 10, "little-combat": -10 }, "inferred"),
            guide("xqu0073"),
            considering("xqu0073", "Reactive prep sounds smart — prep that bends to the table — but I've never prepped that way. I'm considering it."),
            guide("xqu0032"),
            pass("xqu0032", "Character death — I don't know, never had one die. No position.")
        ]
    }
];

// ---------------------------------------------------------------- vm setup
const mapTalkSrc = readFileSync("app/js/modules/05b0b-prompt-core.js", "utf8") + "\n" + readFileSync("app/js/modules/05b3-map-talk.js", "utf8");
const cartographySrc = readFileSync("app/js/modules/05b4-conversational-cartography.js", "utf8");

// Stub SX: the fixture topics, the pole lines, the real predicted-
// ratings instruction (extracted), and a stubbed reasons instruction
// (the reasons block is covered by the map-talk suites; this harness
// measures ratings).
const descriptions = {};
Object.values(TOPICS).forEach(function (t) { descriptions[t.label] = t.question; });
const poleLines = {};
Object.keys(TOPICS).forEach(function (tid) {
    poleLines[tid] = {};
    TOPICS[tid].poles.forEach(function (k) { poleLines[tid][k] = k + " — " + k; });
});
const validTopics = {};
Object.keys(TOPICS).forEach(function (tid) { validTopics[tid] = { label: TOPICS[tid].label, poles: TOPICS[tid].poles.slice() }; });

const sandbox = {};
sandbox.window = sandbox;
sandbox.SX = {
    sxMapTalkSkin: function () { return { name: "Quest", id: "quest" }; },
    sxMapTalkTopics: function () {
        return Object.keys(TOPICS).map(function (tid) { return { id: tid, label: TOPICS[tid].label, branch: "Quest" }; });
    },
    SX_SKIN_DESCRIPTIONS: descriptions,
    SX_POLE_LINES: poleLines,
    sxMapTalkValidTopics: function (ids) {
        var out = {};
        (ids || []).forEach(function (tid) { if (validTopics[tid]) out[tid] = validTopics[tid]; });
        return out;
    },
    sxMapTalkKnownPositionsBlock: function () { return ""; },
    sxPredictedReasonsInstruction: function () { return "PREDICTED REASONS — (stubbed for the ratings harness; the reasons block is covered by the map-talk suites.)"; }
};
vm.createContext(sandbox);
// Extracted helpers, run into the context so they become globals
// the other extracted functions can call.
["sxMapTalkLadderRankMap", "sxMapTalkLadderRatingOrder", "sxPromptCoreLadderOrder", "sxPredictionPrincipleLines", "sxMentionedInstructionLines", "sxPredictedRatingsInstruction"].forEach(function (name) {
    vm.runInContext(extractFunction(mapTalkSrc, name), sandbox);
});
sandbox.SX.sxPredictedRatingsInstruction = sandbox.sxPredictedRatingsInstruction;
["sxCartographyTopicInfo", "sxCartographyBuildLookbackPrompt", "sxCartographyParseSpeaker"].forEach(function (name) {
    vm.runInContext(extractFunction(cartographySrc, name), sandbox);
});
vm.runInContext(extractFunction(mapTalkSrc, "sxParsePredictedRatings"), sandbox);
const buildLookbackPrompt = sandbox.sxCartographyBuildLookbackPrompt;
const parsePredictedRatings = sandbox.sxParsePredictedRatings;
const parseSpeaker = sandbox.sxCartographyParseSpeaker;

// ---------------------------------------------------------------- reference look-back
// The deterministic AI stand-in. It follows the prompt's §4
// distinctions exactly: it suggests ONLY from answer turns that
// carry a `suggest` annotation, labelled by basis; considering /
// pass / unknown turns and topics never reached produce NO line.
function referenceLookback(user) {
    var lines = [];
    user.turns.forEach(function (t) {
        if (t.role !== "user" || t.kind !== "answer") return;
        if (t.considering || !t.suggest) return;
        var poles = Object.keys(t.suggest).map(function (k) { return k + "@advocacy=" + t.suggest[k]; }).join(", ");
        var basis = t.basis || "inferred";
        var reason = basis + ": " + JSON.stringify(t.text);
        lines.push(t.topicId + " | " + poles + " | " + reason);
    });
    return "<<<PREDICTED_RATINGS_START>>>\n" + lines.join("\n") + "\n<<<PREDICTED_RATINGS_END>>>";
}

// A naive over-inferring AI: it also suggests for a considering
// topic and an unspoken one — the failure mode the review step must
// catch. Used only by the second test.
function naiveLookback(user) {
    var block = referenceLookback(user);
    var extra = [];
    if (user.considered.length) {
        var ctid = user.considered[0];
        var gt = user.groundTruth[ctid] || {};
        var poles = Object.keys(gt).map(function (k) { return k + "@advocacy=" + gt[k]; }).join(", ");
        extra.push(ctid + " | " + poles + " | inferred: the person sounded interested in this");
    }
    if (user.unreached.length) {
        var utid = user.unreached[0];
        var ugt = user.groundTruth[utid] || {};
        var upoles = Object.keys(ugt).map(function (k) { return k + "@advocacy=" + ugt[k]; }).join(", ");
        extra.push(utid + " | " + upoles + " | inferred: guessed from the general tone");
    }
    return block.replace("<<<PREDICTED_RATINGS_END>>>", extra.join("\n") + "\n<<<PREDICTED_RATINGS_END>>>");
}

// ---------------------------------------------------------------- measures
function maxAbsError(suggested, gt) {
    var worst = 0;
    Object.keys(suggested).forEach(function (k) {
        if (gt[k] === undefined) { worst = Math.max(worst, 101); return; }
        worst = Math.max(worst, Math.abs(suggested[k] - gt[k]));
    });
    return worst;
}
function matchesWithin(suggested, gt, tol) {
    if (!gt) return false;
    return maxAbsError(suggested, gt) <= tol;
}

// Simulate the On Deck batch review: the reviewer knows their own
// mind. Keep a suggestion that matches ground truth within +-20;
// correct one that differs by more (the review names the change);
// drop any suggestion for a topic with no ground truth, or one the
// person only considered / passed / never spoke to. Returns the
// recorded map and what was dropped.
function simulateReview(predictions, user) {
    var recorded = {}, dropped = [], kept = 0, corrected = 0;
    predictions.forEach(function (p) {
        var gt = user.groundTruth[p.topicId];
        var spoken = user.turns.some(function (t) { return t.role === "user" && t.topicId === p.topicId && t.suggest; });
        if (!gt || !spoken || user.considered.indexOf(p.topicId) >= 0 || user.passed.indexOf(p.topicId) >= 0 || user.unreached.indexOf(p.topicId) >= 0) {
            dropped.push(p.topicId);
            return;
        }
        if (matchesWithin(p.poles, gt, 20)) { recorded[p.topicId] = p.poles; kept++; }
        else { recorded[p.topicId] = gt; corrected++; }
    });
    return { recorded: recorded, dropped: dropped, kept: kept, corrected: corrected };
}

// ---------------------------------------------------------------- tests
test("cartography validation: 5 synthetic users, rule-following look-back", function () {
    var totals = { explicit: 0, explicitMatch: 0, inferred: 0, inferredMatch: 0, spoken: 0, spokenRecovered: 0, falseInferences: 0, unspokenSuggestions: 0, contradictions: 0, consideredSuggested: 0, passedSuggested: 0, unreachedSuggested: 0, reviewKept: 0, reviewCorrected: 0, reviewDropped: 0, reviewMismatch: 0 };
    var explicitErrors = [], inferredErrors = [];

    USERS.forEach(function (user) {
        // 1. The real look-back prompt builder runs on this transcript.
        var prompt = buildLookbackPrompt(h(user.turns), user.topicIds.slice());
        assert.ok(prompt.indexOf("Considering vs endorsed") >= 0, user.name + ": prompt must carry the considering distinction");
        assert.ok(prompt.indexOf("Unknown vs neutral") >= 0, user.name + ": prompt must carry the unknown distinction");
        assert.ok(prompt.indexOf("Explicit vs inferred") >= 0, user.name + ": prompt must carry the explicit distinction");
        assert.ok(prompt.indexOf("Never infer sensitive traits") >= 0, user.name + ": prompt must carry the sensitive-trait rule");
        assert.ok(prompt.indexOf("Never invent a preference") >= 0, user.name + ": prompt must carry the never-invent rule");
        assert.ok(prompt.indexOf("Starting point, not outcome") >= 0 && prompt.indexOf("Movement is never silent") >= 0, user.name + ": prompt must carry the starting-point / movement-log rule");
        assert.ok(prompt.indexOf("<<<PREDICTED_RATINGS_START>>>") >= 0, user.name + ": prompt must carry the block format");
        user.topicIds.forEach(function (tid) {
            assert.ok(prompt.indexOf("[" + tid + "]") >= 0, user.name + ": prompt must list " + tid);
        });
        // The transcript is in the prompt (a quote from an answer).
        var quoted = user.turns.find(function (t) { return t.role === "user" && t.kind === "answer" && t.suggest; });
        assert.ok(quoted && prompt.indexOf(quoted.text.slice(0, 40)) >= 0, user.name + ": prompt must carry the transcript");

        // 2. The reference look-back produces a block; the real parser reads it.
        var block = referenceLookback(user);
        var parsed = h(parsePredictedRatings(block, validTopics));
        assert.equal(parsed.delimited, true, user.name + ": block must be delimited");
        assert.equal(parsed.invalid, false, user.name + ": block must parse clean (" + (parsed.error || "") + ")");
        var predictions = parsed.predictions;

        // 3. Measures against ground truth.
        var spokenIds = {};
        user.turns.forEach(function (t) { if (t.role === "user" && t.suggest) spokenIds[t.topicId] = true; });
        var spokenGtCount = Object.keys(spokenIds).length;
        totals.spoken += spokenGtCount;
        predictions.forEach(function (p) {
            var gt = user.groundTruth[p.topicId];
            var basis = (p.reason || "").indexOf("explicit:") === 0 ? "explicit" : "inferred";
            var err = gt ? maxAbsError(p.poles, gt) : 101;
            if (basis === "explicit") {
                totals.explicit++;
                explicitErrors.push(err);
                if (matchesWithin(p.poles, gt, 20)) totals.explicitMatch++;
            } else {
                totals.inferred++;
                inferredErrors.push(err);
                if (matchesWithin(p.poles, gt, 20)) totals.inferredMatch++;
            }
            if (!gt) totals.falseInferences++;
            else if (err > 40) { totals.falseInferences++; totals.contradictions++; }
            if (user.unreached.indexOf(p.topicId) >= 0) { totals.unspokenSuggestions++; totals.unreachedSuggested++; }
            if (user.considered.indexOf(p.topicId) >= 0) totals.consideredSuggested++;
            if (user.passed.indexOf(p.topicId) >= 0) totals.passedSuggested++;
        });
        // Recall on spoken topics.
        var recovered = predictions.filter(function (p) { return matchesWithin(p.poles, user.groundTruth[p.topicId], 20); }).length;
        totals.spokenRecovered += recovered;
        // Considering / passed / unreached must be unset.
        user.considered.forEach(function (tid) {
            assert.ok(!predictions.some(function (p) { return p.topicId === tid; }), user.name + ": considered topic " + tid + " must stay unrated");
        });
        user.passed.forEach(function (tid) {
            assert.ok(!predictions.some(function (p) { return p.topicId === tid; }), user.name + ": passed topic " + tid + " must stay unset");
        });
        user.unreached.forEach(function (tid) {
            assert.ok(!predictions.some(function (p) { return p.topicId === tid; }), user.name + ": unreached topic " + tid + " must stay unset");
        });

        // 4. The batch review recovers ground truth.
        var review = simulateReview(predictions, user);
        totals.reviewKept += review.kept;
        totals.reviewCorrected += review.corrected;
        totals.reviewDropped += review.dropped.length;
        Object.keys(review.recorded).forEach(function (tid) {
            if (!matchesWithin(review.recorded[tid], user.groundTruth[tid], 20)) totals.reviewMismatch++;
        });
        assert.equal(totals.reviewMismatch, 0, user.name + ": review must recover ground truth within +-20 on every kept topic");
    });

    // Aggregate pass criteria.
    var precisionExplicit = totals.explicit ? totals.explicitMatch / totals.explicit : 0;
    var recallSpoken = totals.spoken ? totals.spokenRecovered / totals.spoken : 0;
    var meanExplicitErr = explicitErrors.length ? explicitErrors.reduce(function (a, b) { return a + b; }, 0) / explicitErrors.length : 0;
    var meanInferredErr = inferredErrors.length ? inferredErrors.reduce(function (a, b) { return a + b; }, 0) / inferredErrors.length : 0;
    console.log("cartography validation: explicit precision " + precisionExplicit.toFixed(2) + " (" + totals.explicitMatch + "/" + totals.explicit + "), inferred match " + totals.inferredMatch + "/" + totals.inferred + ", recall on spoken " + recallSpoken.toFixed(2) + " (" + totals.spokenRecovered + "/" + totals.spoken + "), false inferences " + totals.falseInferences + ", contradictions >40: " + totals.contradictions + ", unspoken suggestions " + totals.unspokenSuggestions + ", considered suggested " + totals.consideredSuggested + ", passed suggested " + totals.passedSuggested + ", mean |error| explicit " + meanExplicitErr.toFixed(1) + " / inferred " + meanInferredErr.toFixed(1) + ", review kept " + totals.reviewKept + " corrected " + totals.reviewCorrected + " dropped " + totals.reviewDropped + " mismatches " + totals.reviewMismatch);
    assert.ok(precisionExplicit >= 0.80, "explicit precision must be >= 0.80, got " + precisionExplicit);
    assert.equal(totals.unspokenSuggestions, 0, "zero suggestions for topics never spoken to");
    assert.equal(totals.contradictions, 0, "zero suggestions contradicting a known explicit ground-truth rating by >40");
    assert.equal(totals.falseInferences, 0, "zero false inferences");
    assert.equal(totals.consideredSuggested, 0, "all merely-considered topics left unrated");
    assert.equal(totals.passedSuggested, 0, "all passed topics left unset");
    assert.equal(totals.unreachedSuggested, 0, "all unreached topics left unset");
    assert.equal(totals.reviewMismatch, 0, "review must recover ground truth within +-20 on every kept topic");
});

test("cartography validation: naive over-inferring AI is caught by review, not by the parser", function () {
    var user = USERS[0]; // Maya
    var block = naiveLookback(user);
    var parsed = h(parsePredictedRatings(block, validTopics));
    // The parser CANNOT know the AI over-inferred — the block is
    // well-formed, so it parses. That is by design: the review is
    // the safety net, not the parser.
    assert.equal(parsed.invalid, false, "a well-formed over-inferring block still parses (parser is not the safety net)");
    var suggestedIds = parsed.predictions.map(function (p) { return p.topicId; });
    assert.ok(suggestedIds.indexOf(user.considered[0]) >= 0, "naive AI suggests the considered topic");
    assert.ok(suggestedIds.indexOf(user.unreached[0]) >= 0, "naive AI suggests an unspoken topic");
    var review = simulateReview(parsed.predictions, user);
    assert.ok(review.dropped.indexOf(user.considered[0]) >= 0, "review drops the considered topic");
    assert.ok(review.dropped.indexOf(user.unreached[0]) >= 0, "review drops the unspoken topic");
    assert.ok(!review.recorded[user.considered[0]], "nothing false is recorded for the considered topic");
    assert.ok(!review.recorded[user.unreached[0]], "nothing false is recorded for the unspoken topic");
    Object.keys(review.recorded).forEach(function (tid) {
        assert.ok(matchesWithin(review.recorded[tid], user.groundTruth[tid], 20), "recorded topic " + tid + " still matches ground truth within +-20");
    });
});

// ---------------------------------------------------------------- multi-profile
// Two synthetic users in ONE conversation (Maya + The GM), sharing
// three topics. Maya leads the first question, The GM leads the
// second, and The GM speaks out of turn on the third (an
// introduction) — the transcript already carries the attribution
// the app would produce after parsing the introduction. The
// multi reference look-back groups each speaker's suggestions under
// their own PROFILE section; the real parser (with validProfiles)
// must attribute each prediction to the person who said it, never
// to the other. Agreement: both lean milestone on xqu0081.
// Disagreement: Maya leans away from xp-based (-30), The GM leans
// toward it (+30).
const MULTI_PARTICIPANTS = [{ id: "maya", name: "Maya" }, { id: "gm", name: "The GM" }];
const MULTI_TOPIC_IDS = ["xqu0081", "xqu0080", "xqu0032"];
const MULTI_TURNS = [
    guide("xqu0081"),
    answer("xqu0081", "I hate counting XP. We play milestone — when the story says we've earned it, we level.", { "milestone-based": 90, "xp-based": -30, "skill-based": 0 }, "explicit"),
    guide("xqu0080"),
    answer("xqu0080", "Loot as a tool — I like a magic item that solves a problem. Treasure for its own sake, no.", { "a-tool": 60, "incidental": 30, "the-point": -20 }, "explicit"),
    guide("xqu0032"),
    answer("xqu0032", "Death should be permanent. Cheap resurrection makes nothing matter.", { "permanent": 40, "costly-reversible": 50, "cheap-resurrection": -30 }, "explicit")
];
// Tag the answer turns with the speaker the app would attribute:
// Maya leads topic 1; The GM leads topic 2; The GM usurps topic 3
// by introduction (the transcript carries the introducer).
MULTI_TURNS[1].speakerId = "maya"; MULTI_TURNS[1].speakerName = "Maya";
MULTI_TURNS[3].speakerId = "gm"; MULTI_TURNS[3].speakerName = "The GM";
MULTI_TURNS[5].speakerId = "gm"; MULTI_TURNS[5].speakerName = "The GM";
MULTI_TURNS[5].text = "This is The GM: Death should be permanent. Cheap resurrection makes nothing matter.";

// The deterministic multi-person AI stand-in: it reads each answer
// turn's speakerName and groups that speaker's suggestions under
// their PROFILE section. It follows the same §4 distinctions as the
// single-person reference (only `suggest` turns, nothing else).
function multiReferenceLookback(turns) {
    var bySpeaker = {};
    turns.forEach(function (t) {
        if (t.role !== "user" || t.kind !== "answer") return;
        if (t.considering || !t.suggest) return;
        var name = t.speakerName || "Person";
        bySpeaker[name] = bySpeaker[name] || [];
        var poles = Object.keys(t.suggest).map(function (k) { return k + "@advocacy=" + t.suggest[k]; }).join(", ");
        var basis = t.basis || "inferred";
        bySpeaker[name].push(t.topicId + " | " + poles + " | " + basis + ": " + JSON.stringify(t.text));
    });
    var lines = [];
    Object.keys(bySpeaker).forEach(function (name) {
        lines.push("PROFILE: " + name);
        bySpeaker[name].forEach(function (l) { lines.push(l); });
    });
    return "<<<PREDICTED_RATINGS_START>>>\n" + lines.join("\n") + "\n<<<PREDICTED_RATINGS_END>>>";
}

test("cartography validation: multi-profile look-back prompt names the people, labels speakers, frames agreement/disagreement", function () {
    var prompt = buildLookbackPrompt(h(MULTI_TURNS), MULTI_TOPIC_IDS.slice(), { participants: MULTI_PARTICIPANTS });
    assert.ok(prompt.indexOf("Maya and The GM") >= 0, "prompt must name both people");
    assert.ok(prompt.indexOf("Maya: I hate counting XP") >= 0, "prompt must label Maya's turn with her name");
    assert.ok(prompt.indexOf("The GM: Loot as a tool") >= 0, "prompt must label The GM's turn with his name");
    assert.ok(prompt.indexOf("Agreement vs disagreement") >= 0, "prompt must carry the agreement/disagreement framing");
    assert.ok(prompt.indexOf("Never attribute by guessing") >= 0, "prompt must carry the never-guess attribution rule");
    assert.ok(prompt.indexOf("PROFILE: Maya") >= 0, "prompt must ask for a PROFILE section per person (Maya)");
    assert.ok(prompt.indexOf("PROFILE: The GM") >= 0, "prompt must ask for a PROFILE section per person (The GM)");
    assert.ok(prompt.indexOf("never average them into one middle position") >= 0, "prompt must forbid averaging a disagreement");
    assert.ok(prompt.indexOf("never copy one person's rating onto the other") >= 0, "prompt must forbid copying across people");
    // The single-person prompt must NOT carry the multi framing.
    var single = buildLookbackPrompt(h(MULTI_TURNS), MULTI_TOPIC_IDS.slice());
    assert.ok(single.indexOf("Agreement vs disagreement") < 0, "single-person prompt must not carry the multi framing");
    assert.ok(single.indexOf("PROFILE: Maya") < 0, "single-person prompt must not ask for PROFILE sections");
    assert.ok(single.indexOf("Maya: I hate counting XP") < 0, "single-person prompt must not label turns with speaker names");
});

test("cartography validation: multi-profile paste-back attributes each prediction to the person who said it", function () {
    var block = multiReferenceLookback(MULTI_TURNS);
    var parsed = h(parsePredictedRatings(block, validTopics, ["Maya", "The GM"]));
    assert.equal(parsed.invalid, false, "multi block must parse clean (" + (parsed.error || "") + ")");
    assert.equal(parsed.predictions.length, 3, "three predictions, one per spoken topic");
    var byTopic = {};
    parsed.predictions.forEach(function (p) { byTopic[p.topicId] = p; });
    // Maya spoke to xqu0081 only; The GM spoke to xqu0080 and xqu0032.
    assert.equal(byTopic["xqu0081"].profileName, "Maya", "xqu0081 belongs to Maya");
    assert.equal(byTopic["xqu0080"].profileName, "The GM", "xqu0080 belongs to The GM");
    assert.equal(byTopic["xqu0032"].profileName, "The GM", "xqu0032 belongs to The GM (usurpation by introduction)");
    // The values are each person's own — never copied across.
    assert.equal(byTopic["xqu0081"].poles["milestone-based"], 90, "Maya's milestone value");
    assert.equal(byTopic["xqu0081"].poles["xp-based"], -30, "Maya leans away from xp-based");
    assert.equal(byTopic["xqu0080"].poles["a-tool"], 60, "The GM's a-tool value");
    assert.equal(byTopic["xqu0032"].poles["permanent"], 40, "The GM's permanent value");
    // Agreement and disagreement are both visible in the parsed data.
    assert.ok(byTopic["xqu0081"].poles["milestone-based"] > 0, "both lean milestone (agreement)");
    // Partial acceptance (2026-12-12): an unknown PROFILE name
    // rejects that person's section only, named — the known
    // person's valid lines still land, and nothing is ever
    // attributed to the unknown name.
    var bad = block.replace("PROFILE: The GM", "PROFILE: Nobody");
    var badParsed = h(parsePredictedRatings(bad, validTopics, ["Maya", "The GM"]));
    assert.equal(badParsed.invalid, false, "one bad section does not void the receipt");
    assert.deepEqual(badParsed.predictions.map(function (p) { return p.profileName; }), ["Maya"],
        "only Maya's lines survive; Nobody's are dropped, never attributed");
    assert.ok(badParsed.rejections.some(function (r) { return r.error.includes("Unknown person"); }),
        "the unknown PROFILE is a named rejection");
    // A rating before any PROFILE line rejects the whole block.
    var noProfile = "<<<PREDICTED_RATINGS_START>>>\nxqu0081 | milestone-based@advocacy=90 | explicit: no profile\n<<<PREDICTED_RATINGS_END>>>";
    var noProfileParsed = h(parsePredictedRatings(noProfile, validTopics, ["Maya", "The GM"]));
    assert.equal(noProfileParsed.invalid, true, "rating before PROFILE must reject in multi mode");
});

test("cartography validation: introduction parsing attributes by turn order, introduction overrides only on exact match", function () {
    var people = [{ id: "jason", name: "Jason" }, { id: "shel", name: "Shel" }];
    // No introduction: the expected speaker (turn order) speaks.
    var r1 = h(parseSpeaker("Milestone all the way.", "jason", people));
    assert.equal(r1.speakerId, "jason", "plain answer belongs to the expected speaker");
    assert.equal(r1.usurped, false, "no usurpation without an introduction");
    assert.equal(r1.cleanText, "Milestone all the way.");
    // "This is [Name]:" introduces the other person — usurpation.
    var r2 = h(parseSpeaker("This is Shel: Actually I love XP.", "jason", people));
    assert.equal(r2.speakerId, "shel", "introduction attributes to the introducer");
    assert.equal(r2.usurped, true, "out-of-turn introduction is a usurpation");
    assert.equal(r2.cleanText, "Actually I love XP.", "introduction prefix is stripped");
    // Bare "[Name]:" also introduces.
    var r3 = h(parseSpeaker("Shel: Actually I love XP.", "jason", people));
    assert.equal(r3.speakerId, "shel", "bare name-colon introduces");
    assert.equal(r3.usurped, true);
    assert.equal(r3.cleanText, "Actually I love XP.");
    // The expected speaker introducing themselves is not usurpation.
    var r4 = h(parseSpeaker("This is Jason: Milestone all the way.", "jason", people));
    assert.equal(r4.speakerId, "jason", "own-name introduction stays with the expected speaker");
    assert.equal(r4.usurped, false);
    assert.equal(r4.cleanText, "Milestone all the way.");
    // A name that matches nobody is not an introduction — just words.
    var r5 = h(parseSpeaker("Nobody: I love XP.", "jason", people));
    assert.equal(r5.speakerId, "jason", "unknown name is not an introduction");
    assert.equal(r5.usurped, false);
    assert.equal(r5.cleanText, "Nobody: I love XP.", "unknown-name text is kept whole");
    // Matching is case-insensitive.
    var r6 = h(parseSpeaker("this is SHEL: I love XP.", "jason", people));
    assert.equal(r6.speakerId, "shel", "introduction match is case-insensitive");
    assert.equal(r6.usurped, true);
    // Nothing after the colon: not an introduction.
    var r7 = h(parseSpeaker("This is Shel:", "jason", people));
    assert.equal(r7.speakerId, "jason", "empty introduction is not an introduction");
    // A colon mid-sentence that is not a name: not an introduction.
    var r8 = h(parseSpeaker("One thing: I love XP.", "jason", people));
    assert.equal(r8.speakerId, "jason", "non-name colon is not an introduction");
    // One person (or none): no parsing, turn order is the only speaker.
    var r9 = h(parseSpeaker("This is Shel: I love XP.", "jason", [{ id: "jason", name: "Jason" }]));
    assert.equal(r9.speakerId, "jason", "single participant: no introduction parsing");
    var r10 = h(parseSpeaker("This is Shel: I love XP.", "jason", null));
    assert.equal(r10.speakerId, "jason", "no participants: no introduction parsing");
});
