// Conversation experience (Jason 2026-12-27): warm entry one map
// question, no rote introductions; repair; silence; spoken close.
const fs = require("fs");
const assert = require("assert");
const src = fs.readFileSync("app/js/modules/10h2e-sentinel-agenda-protocol-config.js", "utf8");
assert(src.includes("WARM ENTRY, REPAIR, SILENCE, SPOKEN CLOSE"), "part2 rule");
assert(src.includes("never run a rote introduction round"), "no rote intros");
assert(!src.includes("run a brief introduction round"), "old round gone");
assert(src.includes("continue, redirect, or pass"), "repair choice");
assert(src.includes("silence is thinking, not failure"), "silence");
assert(src.includes("land it aloud before phones go down"), "spoken close");
assert(src.includes("written close-out record follows the spoken landing"), "record after ritual");
console.log("conversation-experience ok");
// Follow-through, de-escalation, accessibility (Jason 2026-12-27 10:48).
assert(src.includes("FOLLOW-THROUGH, DE-ESCALATION, ACCESSIBILITY"), "rule 8");
assert(src.includes("open questions left unresolved, commitments people made aloud, topics parked"), "carry forward");
assert(src.includes("anyone who went quiet worth a gentle check-in"), "quiet check");
assert(src.includes("name the heat not the people"), "de-escalation");
assert(src.includes("never take a side, diagnose a motive, or declare a winner"), "no winner");
assert(src.includes("pace the slowest listener can follow"), "accessibility pace");
assert(src.includes("describe the widget and poles aloud"), "vision");
assert(src.includes("never single anyone out for needing it"), "no singling out");
console.log("follow-through ok");
