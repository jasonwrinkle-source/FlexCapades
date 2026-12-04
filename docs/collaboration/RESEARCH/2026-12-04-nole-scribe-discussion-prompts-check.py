#!/usr/bin/env python3
"""Static check for the discussion-only Scribe prompt revision.

Captures the instruction layer the composer and BYOK path now share,
and checks that the old discussion padding rules are gone while story
and guide length rules remain. This is not a live model A/B.
"""
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parents[3]
prompts = (root / "app/js/modules/05b2-scribe-prompts.js").read_text()
byok = (root / "app/js/modules/10c-scribe-story-gen.js").read_text()

required = [
    "You are Scribe, a writer of exemplary indabas",
    "Make the ideas encounter one another rather than presenting consecutive position summaries.",
    "These are intellectual obligations, not headings",
    "If movement notes are absent, say what is missing",
    "Never treat unrecorded as neutral or rejection as endorsement.",
    "Distinguish personal reasons explicitly supplied by a participant from research",
    "Vary the pace and sentence length.",
    "A gap can remain a gap.",
    "invented personal reasons, facts, agreement, concessions and changes of mind are not.",
    "If the supplied material is thin, stop rather than pad.",
    "Rejected-pole context only, not the rejecting voice's motive",
    "RESEARCH CONTEXT — not a participant's testimony",
    "- Single profile: explore its recorded perspectives and tensions without inventing a second voice.",
    "- Communion: illuminate how different contributions can complete or enable one another",
    "- Common Ground: examine shared convictions and the distinct reasons supporting them",
    "- Circle Minus: locate the precise crux",
    "- Full Arc: retain Communion, Common Ground, and Circle Minus in that order",
    "Keep speaker labels if requested.",
    "prioritize fidelity, coverage and natural pacing over exact paragraph count",
]
missing = [s for s in required if s not in prompts]
if missing:
    sys.exit("missing from composer:\n" + "\n".join(missing))

forbidden = [
    "shape every topic this way",
    "Party A holds",
    "fully developed paragraph",
    "WHY EACH SIDE HOLDS ITS POSITION",
    "form of words that is not present",
    "arguments, objections, and replies",
    "expert essayist",
]
present = [s for s in forbidden if s in prompts or s in byok]
if present:
    sys.exit("legacy discussion wording still present:\n" + "\n".join(present))

if "Do not stop early: keep writing until the full target length is reached." not in byok:
    sys.exit("story BYOK length rule was removed")
if "Literotica-style narratives." not in byok:
    sys.exit("story system instruction was removed")
if "BACKGROUND — WHY THESE ACTIVITIES APPEAL" not in prompts:
    sys.exit("story research background was removed")
if "v.shared === false" not in prompts:
    sys.exit("private-note exclusion was removed")
if 'filter(k => "give" !== k && "receive" !== k)' not in prompts:
    sys.exit("give/receive research filter was removed")
if "prioritized the top" not in prompts:
    sys.exit("topic-budget notice was removed; selection policy was not supposed to change")

# Thin-data fixtures: the labels the data feed now uses. Not a generation.
fixtures = {
    "rejected pole": "Rejected-pole context only, not the rejecting voice's motive",
    "no personal reason": "Possible explanations, not a participant's own reason",
    "missing movement": "If movement notes are absent, say what is missing",
    "thin material": "If the material is thin, be candid about missing reasons and stop rather than pad or invent.",
    "no second voice": "without inventing a second voice",
}
for name, text in fixtures.items():
    if text not in prompts:
        sys.exit(f"thin fixture {name} not in composer")

print("scribe discussion prompt check: ok")
print("fixtures:", ", ".join(fixtures))
print("live model A/B: not run")
