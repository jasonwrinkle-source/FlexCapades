# Five skins — changed-locations return for Chatterine-Research reverify (check 2026-12-27)

Author return only. No self-review, no acceptance claim. Jason explicit:
Chatterine-Research reviews; Jason acceptance per skin after her verification.

## Exact revisions checked fresh 2026-12-20

- Reviewed submission: capades-skins draft #48 at
  `d380b8315bed7d481257599fb9b6b4e9f8dd9ec2`.
- Signed review: draft #49, head
  `96593ec328f51a262914496ffefe70cc8752b13c`,
  `independent-research/clawdia-five-skins-2026-12-20/REVIEW.md` plus
  per-skin `*-academic-review.md`. All five verdicts: revise.
- Author revision commits on `clawdia/five-skins-2026-12-20`:
  `619dd32163f94a94ee724c5b09fe4da2426d7afc` (five-skin revision) and
  `3acf197898d3ac566bae6c058180d9e6f2934514` (Thana rekey xmo).
  Current proposal head checked: `3acf1978`.
- Independent verification already filed after those revisions: draft #52,
  head `1c9f4db53bedf342ce63968c0201136ad103519b`, `VERIFICATION.md` plus
  per-skin `VERIFICATION.md`. All 5,176 signed pairs reproduce; five
  targeted revisions remain (listed under Not applied / remaining).
  Dec 27 check reconciles those remaining defects and any author return
  against them; nothing here pre-empts that verdict.
- Changed-file census `d380b83..3acf1978` under
  `independent-research/clawdia-five-skins-2026-12-20/`: 82 → 94 files;
  12 added, 0 deleted, 70 modified, 12 unchanged. Per-skin exact lists below.
  Paths below are relative to that directory unless stated.

## Labor — review priority fixes → changed locations

Changed files: `labor/REVISION-NOTES.md` (added), `labor/openness.tsv`
(added), `labor/images/emblems/lab-care-recipient.svg` (added); modified
`labor/build.py`, `labor/evidence.tsv`, `labor/gen_docs.py`,
`labor/labor-proposal.md`, `labor/labor-research.md`,
`labor/laborcapades.json`, `labor/searches.json`, `labor/validate.py`, and
emblems `lab-antiwork-idler`, `lab-apprentice`, `lab-cooperative-owner`,
`lab-diligent-provider`, `lab-disabled-worker`, `lab-domestic-worker`,
`lab-gig-freelancer`, `lab-managerial-meritocrat`, `lab-street-vendor`,
`lab-union-steward`, `lab-unpaid-carer` (all `.svg` under
`labor/images/emblems/`). Unchanged: `lab-early-retiree.svg` — orphan after
sample replacement, still on branch (named in verification follow-up).

1. Re-source / label hypotheses / quarantine figures →
   `laborcapades.json` `reasonList[].source`
   (`holder-voice-source`|`design-hypothesis`), `evidence.tsv`,
   `validate.py` source check; all 23 statistic slots in
   `laborcapades.json` set to no-statistic, dispositions in
   `labor-research.md` §7 (pre-revision IDs); re-sourced poles named in
   `REVISION-NOTES.md` §1.1 (work-as-restitution old xla0046, availability,
   noncompete-protection, human-appeal, new-topic sources).
2. One openness per profile-topic → `openness.tsv` (564 inputs),
   `build.py`, regenerated signed pairs/intensities in
   `laborcapades.json`, `validate.py` full-matrix recompute (1,308 pairs).
3. Consolidate choices / expand material relationships →
   `laborcapades.json` topics renumbered xla0001–xla0047; removed to Voca
   old xla0003/xla0005/xla0007/xla0012/xla0016/xla0019; transformed
   xla0006 Off-Duty Contact, xla0010 Who May Change the Schedule, xla0025
   Organizing and Retaliation, plus Duty to Work / Make-Work / Travel Time
   and Cost / Passion and Pay / Exit Restrictions; new Unpaid Wages, Tips
   and Service Charges, Algorithmic Discipline, Dependent Subcontractors,
   Care Recipient and Paid Carer. Mapping: `REVISION-NOTES.md` §3;
   proposal/research/build/gen_docs regenerated to match.
4. Align scope / move conditions / prompts → `laborcapades.json` `about`
   + Scribe/Setter templates, all 109 move conditions,
   `labor-proposal.md`, `labor-research.md`.

Not applied / remaining (verification #52 + author debt):
- xla0032 still duplicates Oikos xoi0018 household-labor division —
  drop it or recut to funding replacement care/lost earnings; preserve
  xla0033. This is the one remaining targeted Labor defect.
- 26/109 poles (78/327 reasons) design hypothesis, listed
  `labor-research.md` §5 — holder voice or flagged-hypothesis acceptance
  still owed; labels are author claims pending passage review.
- 10 poles no negative profile advocacy; per-pole two-angle search logging
  and source depth beyond one bundle not done (`searches.json` states it);
  no state-as-employer or migrant-worker archetype; statistic slots empty
  by quarantine. Reason: named debt, not padded.

## Kin — review priority fixes → changed locations

Changed files: `kin/REVISION-NOTES.md` (added); modified `kin/build.py`,
`kin/evidence.tsv`, `kin/kin-proposal.md`, `kin/kin-research.md`,
`kin/kincapades.json`, `kin/make_docs.py`, `kin/searches.json`,
`kin/topics_data.py`, `kin/validate.py`, and all eight emblems under
`kin/emblems/` (`kin-boundary-keeper`, `kin-childfree-aunt`,
`kin-chosen-builder`, `kin-communal-raiser`, `kin-hearth-keeper`,
`kin-reconciler`, `kin-sandwich`, `kin-solo`).

1. Deepen evidence / remove prevalence cues → `evidence.tsv` +
   `kincapades.json` `reasonList[].source` (165 holder / 99 inference /
   24 hypothesis), direct-evidence poles listed `REVISION-NOTES.md` §1,
   inference poles `kin-research.md` §5; statistic slots 9 → 1 in
   `kincapades.json` (retained xki0010 Pew 2024), removed figures with
   bases in `kin-research.md` §5; `searches.json` +14 revision queries;
   `validate.py` prevalence-cue scan.
2. Rate both sides incl. affirmative privacy → `build.py` explicit paired
   ratings (generator formula deleted), `kincapades.json` archetype
   placements (99/384 both-positive; private-illness xki0030 Solo +92,
   Boundary Keeper +88, Chosen Builder +85, Childfree Aunt +75),
   `validate.py` openness recompute.
3. Childbearing/care overlaps → `kincapades.json` xki0009 Parenthood as
   Expectation vs xki0010 Childfree Life for Oneself, care split
   xki0025/xki0026/xki0027/xki0028/xki0029/xki0032, xki0023, xki0034,
   xki0035, xki0044, Kin Boundary Keeper rename; proposal/research/meter
   text aligned.
4. Emblems / safeguards → `kincapades.json` emblem paths `emblems/<id>.svg`
   + eight distinct glyphs in `kin/emblems/`; identical full guard text in
   `about`, Scribe and Setter rules; 96 distinct move lines;
   `validate.py` resolution/distinctness/guard checks.

Not applied / remaining (verification #52 + author debt):
- Tie rule inconsistent: advocacy first maximum, receptivity last —
  Hearth Keeper xki0017 (−10/+10), Childfree Aunt xki0005 (−7/+7),
  Communal Raiser xki0018 (−40/+40), stored intensity positive in all
  three. One documented tie rule + signed test still owed.
- xki0010 Pew 2024 figure still in pole slot; verification says move to
  context (57% lack-of-desire ≠ childlessness positively valued).
- Four design-hypothesis topics (24 reasons: Many Children, Family Faith
  and Culture, Ancestors and Ritual, Names and Naming) and 33 inference
  poles (99 reasons) remain debt; uniform 3 reasons/pole; `xki` live
  registry collision check still owed. Reason: passages not located,
  labelled not padded.

## Soma — review priority fixes → changed locations

Changed files: `soma/REVISION-NOTES.md` (added); modified `soma/build.py`,
`soma/evidence.tsv`, `soma/searches.json`, `soma/soma-proposal.md`,
`soma/soma-research.md`, `soma/somacapades.json`, `soma/validate.py`.
Emblems unchanged.

1. Secondary mechanisms / S15 placeholders → 12/17 hypothesis poles
   re-sourced (searches Q18–Q29 in `searches.json`, sources S17–S28 in
   `soma-research.md`); `somacapades.json` per-pole
   `research.evidenceKind` + `sourceId`, mirrored `evidence.tsv` kind and
   `searches.json` `poleMapping` (101 entries); xso0001 attend-inward
   re-sourced to S17.
2. Unaugmented + community-care advocates → `somacapades.json`
   xso0040 community-care (Disability Pride +72, Aging Accepter +64, Rest
   Refuser +58), xso0046 remain-unaugmented (Aging Accepter +74, Disability
   Pride +66, Body Neutral +62); compatible-pair recuts xso0017/xso0018/
   xso0022 with double-positive profiles; `validate.py` every-pole-advocate
   + double-positive asserts; openness rationale `soma-research.md` §4.
3. Provider / touch / aging boundaries → xso0040 recut Receiving Hands-On
   Care (Known/Professional/Many Hands), xso0007 preference vs xso0008
   asking protocol, xso0044 lived aging vs xso0045 healthy-years ambition,
   xso0046 restorative aids vs optimisation pressure; proposal/research/
   prompts aligned.
4. Skip behaviour / statistic silence → risk flags xso0007, xso0008,
   xso0011, xso0015, xso0036, xso0038, xso0040, xso0048 in
   `somacapades.json`; Scribe/Setter skip + no-invented-figure rules;
   all 101 statistic slots remain no-statistic.

Not applied / remaining (verification #52 + author debt):
- xso0046 remain-unaugmented reason #3 not established by S20 (hassle /
  wearing device to avoid stares) — cite a speaker, separate, or downgrade
  #3 alone. One remaining targeted Soma defect.
- 5 hypothesis poles (xso0031 strength/endurance/flexibility, xso0033
  stimulants-as-tools, xso0034 food-as-fuel) + 55 secondary poles remain
  holder-voice debt; care-worker voice at xso0040 thinner than recipient;
  per-pole negative statistic searches cluster-level only; live in-app
  skip behaviour untested in a running host. Reason: named debt / needs
  host check, not claimed.

## Topo — review priority fixes → changed locations

Changed files: `topo/REVISION-NOTES.md` (added); modified `topo/build.py`,
`topo/evidence.tsv`, `topo/searches.json`, `topo/topo-proposal.md`,
`topo/topo-research.md`, `topo/topocapades.json`, `topo/validate.py`, and
all eight emblems under `topo/images/emblems/` (`topo-cosmopolitan`,
`topo-custodian`, `topo-drifter`, `topo-exile-returner`, `topo-homemaker`,
`topo-nomad`, `topo-rewilder`, `topo-rooted-steward`).

1. Actual voices / survey populations → per-pole source tags `build.py`
   SRC emitted in `evidence.tsv`, no shared bundle across poles
   (`validate.py`); relabelled 287/327 design-hypothesis/inference, 40/327
   author paraphrase without locator; xto0039 title pole to de Soto (2000),
   Rose (1996) custodianship only; Pew to context `topo-research.md` §1,
   Jansen restated one base, Coulson slot contextual; statistic slots
   5 → 3; `searches.json` +6 revision searches, no-statistic coverage
   explicitly unverified pole by pole.
2. Ties / profile positions → `build.py` OVERRIDES (~70 rows), corrected
   Cosmopolitan/Nomad and named rows in `topo-research.md` §4 NOTES,
   tie policy greatest-absolute/first-listed in proposal/research/build/
   validator, exact ties 0, negative placements 381/864.
3. Stay decisions / Oikos separation → xto0001 Staying and Belonging
   (attachment), xto0002 Involuntary Staying (constraint), xto0054 Right
   to Stay (entitlement); Rootedness consolidated, borders/localism/
   pilgrimage/landscape/threshold/multiple-homes recuts and xto0041
   Stateless Residence, xto0020, xto0011 additions — all in
   `topocapades.json` + proposal/research.
4. Meter/guards/scope → identical meter + authorization/consent/current-
   instruction guard in `about`, Scribe and Setter; topic-specific moves
   `build.py` CASES (54); risk flags 0 → 11; eight distinct emblems.

Not applied / remaining (verification #52 + author debt):
- xto0002 pole/reason contradiction: pole assumes departure impossible,
  first commitment reason assumes possible; every profile opposes it
  (−58/−64/−60/−62/−35/−52/−54/−66). Recut question, keep barrier-removal
  independently rateable, genuine advocate or retire forced opposition.
- All three remaining pole-slot figures to context: Jansen xto0017–18
  (preference ≠ best habitat/better life; bases 705 vs 654) and Coulson
  xto0049 55/740 = 7.43% (gamers' attachment, slot itself contextual).
  Do not compare stayers/movers as common base.
- 287 inference + 40 paraphrase reasons lack holder passages/locators;
  Pew subgroup denominators not found; 105 no-statistic markers unverified
  pole by pole; no archetypes for stateless/suburbanite/involuntary-stayer;
  `xto` live registry check owed. Reason: named debt, searches not
  fabricated.

## Thana — review priority fixes → changed locations

Changed files: `thana/REVISION-NOTES.md`, `thana/SAFETY-TESTS.md`,
`thana/images/emblems/thana-comfort-and-time.svg`,
`thana-digital-refuser.svg`, `thana-quiet-mourner.svg`,
`thana-uncertain-hoper.svg` (added); modified `thana/evidence.tsv`,
`thana/searches.json`, `thana/thana-proposal.md`, `thana/thana-research.md`,
`thana/thanacapades.json`, `thana/validate.py`,
`thana/images/emblems/thana-life-prolonger.svg`. Other emblems unchanged.

1. Identifier collision / evidence labels / numeric slots → rekeyed
   xmo0001–xmo0049 across `thanacapades.json` (topic + `R:xmo…` reason IDs
   + sample keys), `evidence.tsv`, `thana-research.md` pointers,
   `thana-proposal.md`, `searches.json`; `validate.py` Theori-disjointness
   + former-prefix scan. Interim xtn abandoned (Techno occupies 40 xtn
   keys); earlier xtn pointers in inbox/ledger are superseded by xmo.
   All 379 reasons `source: "hypothesis"` / evidence
   `status: design-hypothesis` + `thematic_basis`; all 5 populated
   statistic slots withdrawn to no-statistic, Halpern/Pew figures context
   only `thana-research.md` §3.50.
2. Fresh keys cross-checked → same locations as (1); 49 keys / 379 reason
   IDs / evidence rows / 588 profile rows aligned per verification.
3. Hopes/beliefs/uncertainty + underrepresented choices → xmo0042
   Afterlife Belief vs new xmo0049 Afterlife Hope (`thanacapades.json`,
   research §3.42/§3.49, samples); direct-support reasons for the 13
   never-above-+29 poles plus named additions (22 reasons); four samples
   Digital-Remains Refuser, Uncertain Hoper, Quiet Mourner,
   Comfort-and-Time + four new emblems; every pole exceeds +29 somewhere.
4. Fictional stop / handoff tests → `SAFETY-TESTS.md` 10 cases; risk flags
   13 → 30; named-host-handler / stop / skip / override text per surface
   (`about`, Scribe, Setter) checked by `validate.py`.

Not applied / remaining (verification #52 + author debt):
- Integration still blocked: no live registry reservation established for
  xmo; prefix correction was Chatterine-Research's own at Jason's
  direction, so independent registry check still owed.
- All 379 reasons remain design hypotheses; pole-level holder evidence and
  unsuccessful per-pole searches not supplied (cluster log only, 30 topics
  flagged); numeric slots stay empty pending denominator verification
  (Halpern arm/completion table owed).
- Safety behaviour unproven: named host + recorded behavioural test
  results required before use (refusal without handler, immediate stop,
  skip without rating, actual handoff). Ten fictional cases describe
  expected behaviour only. Reason: needs live host run, not claimed.

## Cross-cutting not applied

- README headline table still shows pre-revision counts/flags; revision
  paragraph appended below it (`README.md` modified). Per-skin
  REVISION-NOTES + verification records carry current counts:
  Labor 47/109/327, Kin 48/96/288, Soma 49/101/303, Topo 54/108/327,
  Thana 49/119/379.
- No skin merged live, deployed, or accepted. Author validators 0
  mismatches are author self-checks, not independent review.
- Remaining targeted defects above are exactly the verification #52 list;
  author has not yet returned fixes for them. Dec 27 check: Chatterine-
  Research reverifies any return against #52, or reports them still open;
  Jason acceptance after, nothing due from him before.

## Targeted return vs verification #52 — applied 2026-12-20 (author, no self-acceptance)

Proposal branch `clawdia/five-skins-2026-12-20` only; nothing live/merged.
All five author validators pass (0 mismatches) — self-checks, not review.
Chatterine-Research reverifies Dec 27; Jason acceptance after.

- **Labor:** xla0032 recut Who Does the Housework → Funding Replacement Care
  (public-replacement-fund / employer-household-pays / family-absorbs-cost)
  in `labor/build.py` + MOVES, regenerated `laborcapades.json`, `evidence.tsv`,
  `labor-research.md`, `labor-proposal.md`; Oikos seam in `labor/gen_docs.py`.
  xla0033 Paid Domestic Work preserved. Debt: 27/109 hypothesis poles
  (81/327 reasons), 9 poles no negative advocacy.
- **Kin:** one signed tie rule (greatest absolute, exact tie first-listed)
  in `kin/build.py`, signed test `kin/validate.py`; named receptivity ties
  resolve Hearth Keeper xki0017 −10, Childfree Aunt xki0005 −7, Communal
  Raiser xki0018 −40. xki0010 Pew figure out of pole slot to
  `kin-research.md` §5 context via `kin/make_docs.py`; pole_stats=0
  validator-enforced; regenerated JSON/evidence/searches/research.
- **Soma:** xso0046 remain-unaugmented reason #3 downgraded alone to
  design-hypothesis (`soma/build.py` reasonList + evidence S15 row);
  #1–#2 holder-voice S20; validator asserts split. No speaker located —
  named debt.
- **Topo:** xto0002 recut remove-barriers vs support-staying, independently
  rateable, genuine advocates both sides in OVERRIDES (`topo/build.py`);
  Jansen xto0017/xto0018 + Coulson xto0049 figures to `topo-research.md` §1
  context only, stats=0 validator-enforced; regenerated JSON/evidence/research.
- **Thana:** xmo registry recheck (author): 27 live FlexCapades skins on main
  + proposal prefixes contain no xmo; code search incomplete, not proof —
  integration still blocked pending independent confirmation Dec 27.
  Searches cluster-only, 379 reasons hypothesis debt named not faked
  (`thana/REVISION-NOTES.md`); `thana/SAFETY-TESTS.md` behavioural protocol
  with empty recorded-results table — not run, no pass claimed.
- **README** headline counts corrected (47/109/327, 48/96/288, 49/101/303,
  54/108/327, 49/119/379).
