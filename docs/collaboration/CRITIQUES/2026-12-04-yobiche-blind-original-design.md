# Blind: the original design, the current code, and where they part

Investigation for `CHATTERINE-2026-12-04-BLIND-ORIGINAL-DESIGN`, at the owner's
request. Research only — no redesign, no code changed.

## Headline: the owner's memory is half right

Jason remembers Blind as preventing a recipient from ever receiving undisclosed
sender ratings. The original design did intend that the recipient's imported
copy never hold undisclosed ratings — non-matching data is "permanently
deleted during import — not merely hidden", and the guide calls that "genuinely
blind". But the original design never prevented the bytes from travelling. The
guide says, in the same section: "The export still contains the full profile
data, plus a marker telling Sexcapades to process it as blind." The protection
was always recipient-side, import-time, and conditional on the recipient having
a comparison group selected first. Imported with no group selected, the full
profile always loaded — the guide says so, and the code still does it.

So there is no lost sender-side exclusion to recover. Blind never had one.
What drifted is the *story* about Blind, not Blind itself — and one real leak
in a neighbouring path (see §4).

## 1. The original design

There is no separate Blind design document in the repo, and Blind predates the
git history — it arrived in the first import. The original specification is the
guide, in the owner's own words, and it is still there word for word
(`app/guide.html`, "Blind Comparison" section; identical text in the archived
November syncing guide).

The guide draws a sharp line between two features that share a name:

**Blind Mode — the view filter.** "Blind hides topics that do not match across
the selected profiles while leaving the underlying ratings intact. It is a
visibility filter, separate from exporting a profile for Blind Comparison."
Display only. Nothing is deleted; the ratings stay in the profile.

**Blind Comparison — the export/import feature.** "Use Blind Comparison when
people want to find their overlap without revealing their full hypermaps. The
order matters":

1. "Set up the group comparison first. Select every profile that will be part
   of the comparison and create the group before importing the blind profile."
2. "The person sharing their map exports the profile with the blind flag
   enabled. The export still contains the full profile data, plus a marker
   telling Sexcapades to process it as blind."
3. "With that group comparison active, import the blind-flagged profile.
   Sexcapades computes the mutual match across all profiles in the group."
4. "Anything in the blind profile that is not a mutual match is permanently
   deleted during import — not merely hidden. The comparison keeps only the
   overlaps, so neither person sees the other's full ratings."

And the two sentences that settle the question:

- "This cannot be undone. The discarded ratings are gone from the imported
  profile, which is what makes Blind Comparison genuinely blind. Keep the
  original export if you may need the full profile later."
- "If a blind-flagged profile is imported when there is no active group
  comparison, it loads normally with all of its data. Set up the group first
  if you want the blind import to take effect."

The export dialog says the same thing today, in words identical to the first
import (`app/html/05-export.html`): "Marks this file for blind comparison.
When the receiver imports it, they should select a comparison group first —
only topics that everyone in the group has rated will load. Everything else
stays in the file; they can re-import it later without selecting a group to
see your full profile." The import help (`app/html/04-profile.html`) matches:
"Only green / Want to do topics shared by the incoming profile and everyone
already selected are kept in the imported copy; its other ratings, markers,
notes, and imported subtopics are permanently discarded from memory. The
original file keeps its full data. Without a group selected before import, the
full profile is loaded."

Two further original-design facts worth having on the record. First, the Blind
checkbox in the export dialog has been checked by default ("recommended")
since the first import — blind export is the default, not an opt-in the sender
must remember. Second, the guide's "the export still contains the full profile
data" is about the blind flag, not the export's topic set: the export dialog
has always limited embedded data to what is visible on the sender's map (see
§3), a separate mechanism that also predates git.

## 2. What the code does today

**Export — the blind flag adds a marker and prunes nothing.**
`app/js/modules/06d1-export-dialog.js` (`sxOpenProfileExport`) collects the
visible topic IDs from the live map, plus ancestors, into a set (`xf`) and
passes it as `allowedIds` to all six export formats. The blind checkbox
(default on) only sets `blind: true` on the payload
(`app/js/modules/05c-share-qr.js`, `sxShareProfileSubset`; compact QR carries
it as `S.k = 1`). Blind itself never removes a topic from an export.

**Import — the filter runs on the recipient's side, in memory, conditionally.**
`app/js/modules/06c1-profile-ingest.js` (lines ~1162, ~1182): the blind filter
runs only when the file carries `blind: true` *and* the recipient already has
a comparison group of two or more profiles selected. Then
`app/js/modules/05b1a-sync-metrics.js:776` (`sxBlindFilter`) deletes, from the
imported copy in memory, every topic that is not a mutual match — ratings,
annotations, marks, notes, imported subtopics. The file itself is untouched.
The toast says so plainly: "permanently discarded … from memory. The shared
file is unchanged." If no group is selected, the full profile loads and a
persistent toast tells the recipient to select a group first and re-import.

**The keep rule.** A topic survives the blind import when no group member
limit-blocks it and *every* member of the group (incoming profile included)
sits at 36 or above on the give or the receive flank. The guide states this
only in words ("mutual match across all profiles in the group"); 36 is the
code's number. Whether 36 was the original threshold cannot be verified from
git — it predates the repo — but the code comment asserts the rule "moves
unchanged" from the pre-split inline version it replaced.

**What travels in each format** (Gemineigh's byte-test audit, Part 3 of her
Package B decisions entry, verified against live source with a hidden-topic
canary; code paths re-checked for this report):

| Format | Bytes carried |
|---|---|
| `.CapadesIO` JSON (hypermap) | Visible topics only (the `xf` set); blind flag; notes per the note-sharing rules |
| QR sheet | Same, compact form (`S.k = 1`) |
| SVG / SVGZ | Same (`xf`) |
| PNG / PNG-lowres | Same (`xf`) |
| PDF | Same (`xf`) |
| Sync Card Pages (10-up) | **Leaks**: `sxExportSyncCardPages` drops `allowedIds` (`app/js/modules/06a-export-renderers.js:449`), so the renderer falls back to the branch-level set and Veiled topics inside visible branches ride along |
| Share-link token | **Leaks the same way**: `sxEncodeShareToken` defaults to the branch-level set (`app/js/modules/05c-share-qr.js:69`) |
| Any direct serialise without `allowedIds` | Same branch-level fallback |

The leak in the last three rows is a Veil-path defect, not a Blind change: the
fallback set (`sxRatedNodeSet`, `app/js/modules/05-compatibility.js:224`)
checks Veil only at branch level, not per topic. Gemineigh's audit caught it
by byte-test in both Blind ON and Blind OFF. It is the same defect YoBiche's
Package B review found from the other side, and its fix belongs to the Veil
workstream, not to Blind.

## 3. The drift verdict

**Blind Comparison itself has not drifted.** Every checkable element matches
the first import: the guide text, the export-dialog wording, the default-on
checkbox, the visible-topic collection, the import filter's keep rule as the
code asserts it, the solo-import fallback with its warning toast. There is no
earlier implementation to recover that did sender-side exclusion, because the
first implementation already carried the full payload and deleted at import.

What *has* drifted, or been confused:

1. **Blind and the Veil got conflated.** Jason recalled Blind as truncating
   Veiled data. What truncates Veiled data on export is the separate
   visible-topic path (`xf`, built from the live map, which the tree builder
   already Veil-filters) — independent of the blind flag. Gemineigh traced
   this; the two mechanisms are orthogonal.
2. **Ruling 2 reads as if it governs Blind.** "Hidden data must actually be
   excluded" (consolidated rulings, decision 2) is a *Veil* ruling — selective
   disclosure and recipient preview. It is the sentence the Veil fix is held
   to. It does not describe Blind, whose design never excluded data from the
   file. But the sentence is easy to remember as a general principle, and it
   is the most likely source of the owner's memory.
3. **One word, four features.** "Blind" now names the view filter, the
   comparison export/import, blind casting (Production Guide: assignments
   concealed until reveal — owner-approved 2026-11-30), and blind
   rating/reveal in the show (hosts rate independently, then reveal — presumed
   by the Show Bible, not built). The guide distinguishes the first two; the
   other two are different features that happen to share the word. Any ruling
   that says "Blind" without saying which one will be misread.
4. **The Sync Card Pages leak** (§2) is a genuine regression in the Veil
   path, not a Blind change — but from the sender's point of view it looks
   like "the file carried more than I agreed to share", which is exactly the
   failure the owner remembers Blind as preventing.

## 4. The owner's questions, answered

**Sender-side truncation vs recipient-side matching.** Today both exist, but
they are different mechanisms doing different jobs. Sender-side: the export
dialog truncates to visible topics (Veil-driven, not Blind-driven). Blind
adds no sender-side pruning. Recipient-side: the blind filter deletes
non-mutuals from the imported copy, in memory, only when a group is selected
first. The sender's protection under Blind is therefore procedural and
cooperative: it works when the recipient follows the stated order, and the
recipient can always re-import solo and see everything. That is the original
design, stated openly in the guide and the dialog — not a bug that crept in.

**Solo import.** Loads the full profile (minus the visible-topic truncation
baked into the file) with a persistent warning toast. The recipient is told
how to do the blind comparison instead. Nothing stops them from reading the
file's bytes directly.

**Tentative interests.** Blind's keep rule requires 36+ on a flank from every
group member. Anything below 36 — curiosity, tentative interest, "maybe" —
is deleted at import. Blind can only ever reveal established mutual appetite,
never emerging interest.

**Complementarity.** The keep rule is per-member, not cross-member: each
member must be 36+ on *some* flank, but the flanks need not match. A topic
where one gives 90 and the other receives 90 survives. So a Bow-Tie
complement *can* survive a blind import — but only when both sides are
already at 36+. A one-sided offer, or a complement where one side is merely
curious, is deleted. Blind does not know what a complement is; it knows what
a mutual is.

**Disagreement.** Blind deletes all of it. A blind-imported profile cannot
support a Circle-Minus reading, because the differences are gone from memory
before any operation runs. The guide frames Blind as a way to "find their
overlap without revealing their full hypermaps" — overlap only, by design.

**Operation-specific discovery.** No. The keep rule is fixed and does not
vary by operation. Cross, Straight and Circle Minus change what the app
computes from loaded profiles, not what Blind discloses. A Circle-Minus
exploration from blind-imported profiles sees only the mutuals.

**Does limiting exposure to compatible matches undermine the call to
explore?** As built, yes, in the precise sense above: Blind is
compatibility-only, and a blind import destroys the material an indaba
explores — difference, tentativeness, one-sided offers. That is a real
tension with the indaba's purpose, and it is a design question, not a defect:
the guide presents Blind as a safety feature for people who want overlap
without exposure. Whether that trade is the right one for the community is
the owner's call, not something the code can settle.

## 5. Is genuine conditional disclosure possible?

Genuine conditional disclosure means: the recipient never receives
undisclosed ratings — not "receives them and deletes them", but never has the
bytes. Under the current architecture — a file the recipient possesses, no
server, no trusted intermediary — **no**. Any filter that runs in the
recipient's browser can be bypassed: re-import solo, read the file, open it
in another tool. The current design's protection is real but cooperative, and
it is honest about that in its own wording.

What genuine exclusion would take:

- **A round trip.** The recipient first sends the sender their rated-topic
  list (not their values); the sender's app truncates the export to the
  mutuals *before* creating the file. Technically possible in the app today
  — the sender's app can compute the intersection if it holds the recipient's
  topic list. Cost: a two-step exchange; the recipient discloses their topic
  list first; and it sits in tension with ruling 3 ("No bilateral approval
  workflow, tokens or artificial export barriers"), so it would need the
  owner's ruling.
- **A trusted intermediary.** The file goes to a broker that computes the
  mutuals and releases only those. Cost: a new server trust surface holding
  profile data — the project has avoided one (the BYOK broker is results-only
  for keys, not profiles), and it would need design, custody and consent
  decisions of its own.
- **Encryption with conditional key release.** The same trusted-party problem
  in a different shape; no advantage over a broker without one.
- **Friction on the solo-import bypass.** Warn louder, hide the re-import
  path. Not genuine prevention — the bytes are still in the file — and it
  would contradict the dialog's current promise ("they can re-import it later
  … to see your full profile"). Not recommended as a privacy measure.

## 6. Options, with tradeoffs

1. **Keep Blind as built.** The protection is procedural and cooperative,
   exactly as the guide describes. Cost: nothing. The owner's memory is
   corrected by the record, not by a rebuild. The Sync Card / share-link
   Veil leak still needs its own fix (separate workstream).
2. **Two-step mutual-first exchange.** Genuine sender-side exclusion; the
   file never carries undisclosed ratings. Cost: a round trip, the recipient's
   topic list disclosed first, and a ruling-3 tension to resolve.
3. **Broker-mediated comparison.** Genuine exclusion with no round trip for
   the users. Cost: a new trusted service holding profile data — the largest
   design and custody decision in this list.
4. **Operation-aware Blind.** Keep the file-based design, but let the sender
   choose what the import filter keeps — mutuals (today), complements
   (Bow-Tie), or differences (Circle Minus). Addresses the exploration
   question directly. Cost: a design decision about what blind import is
   for; still does not prevent receipt of the bytes.
5. **Rename the four Blinds.** View filter, Blind Comparison, blind casting,
   blind rating/reveal — give each its own name in the guide, the dialog and
   the rulings, so no future ruling can be misread as covering all of them.
   Cost: wording only; cheap, and worth doing whichever option above is
   chosen.
6. **Fix the Veil leak first, then re-ask.** The Sync Card Pages and
   share-link paths currently carry Veiled topics the sender did not agree to
   share. Until that is fixed, any discussion of Blind's guarantees is
   muddied by a neighbouring defect. Cost: the Veil workstream's time, not
   Blind's.

No option is recommended here — the owner's question is open, and the choice
between "overlap without exposure" and "exploration that needs difference" is
his to rule.

## Sources

- `app/guide.html`, "Blind Comparison" section (and the archived November
  syncing guide, identical text) — the original specification.
- `app/html/05-export.html` (export dialog) and `app/html/04-profile.html`
  (import help) — the user-facing wording, byte-identical to the first
  import.
- `app/js/modules/05b1a-sync-metrics.js:776` (`sxBlindFilter`), 
...[truncated 2219 chars]