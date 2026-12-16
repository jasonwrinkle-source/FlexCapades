# Owner-call implementation (local only, NO push) — Quest / Fores / Voca / Polis
2026-12-15. Ruling: YOBICHE-2026-12-15-GROUNDING-BATCHES-RULINGS (Jason accepted batches 1,2,4–8; batch 3 geometry NOT approved — no geometry/split/merge/monopole changes made; all pole keys and reason IDs unchanged, so no ratings migration).
Base: FlexCapades main `71837c1e1ac4ceeb44ec6abc165292553504e735`, `app/data/skins/*.json` fetched raw; grounding records at same commit under `docs/collaboration/RESEARCH/` (copies in `records/`, fresh skins in `fresh/`). SSH git still reset by egress proxy; fetched via GitHub connector + raw URLs it returned. Compact JSON formatting and trailing-newline convention per file preserved exactly.

## Applied
### Quest (`questcapades.json`)
- xqu0082 Build optimisation: pole label `Balanced` → **Table-fit (good enough)** (pole + hovertip; question reworded "…or one that fits the table?"). Key `balanced` kept.
- Item 5 (stat direction/dedup): xqu0081 xp-based statistic re-led with its own figure (21% XP, 66% milestone in parenthesis); previously identical sentence on both poles leading with milestone.
- Not touched: xqu0083 Combat share `Balanced` — not flagged in the record; there "balance" is the literal session-share middle. Flagged here in case Jason meant both.
- Already integrated on main, verified not re-applied: 86% milestone figure absent; Sly Flourish poll corrected wording present.

### Voca (`vocapades.json`)
- xvo0012 Management Philosophy: `Laissez-faire` → **Hands-off / Delegation** (pole + hovertip, hovertip text now delegation-with-context per record). Key kept.
- Absent-leadership statistic (Judge & Piccolo −.37) dropped → exact `No reliable statistic found.`

### Fores (`forescapades.json`) — holder-misstating label/hovertip fixes
- xfo0014: hovertip "with guilt" removed; CCC §405 noted.
- xfo0083: `Affirmed literally (Bila Kayfa)` → **Affirmed, without asking how (bila kayf)**; hovertips now show bila kayf on both Ash'ari/Maturidi and Athari sides, fault line = tafwid/ta'wil vs ithbat.
- xfo0084: `Protected from major sins only` → **Protected from major sins; minor slips only** (zallat noted).
- xfo0103: `…; no heavenly ministry` → **The cross finished the atonement** (intercession still affirmed, per hovertip).
- xfo0027: `Satisfaction (vicarious atonement)` → **Satisfaction / penal substitution**, hovertip distinguishes Anselmian vs Reformed.
- xfo0003: hovertips note remez≠allegory, sod≠anagogy exactly.
- xfo0005: hovertip discloses Agrippa III.24 second angel list (Sun/Mercury swap); topic follows first list.
- Already integrated on main, verified: Orthodox ~260M (Pew 2017) corrections, xfo0017 direction fix (49% nearest, no 69%), tradition-population/proxy disclosures (Protestant 801M, communion membership, Twelver/Shia). No exact-duplicate statistics remain in Fores/Voca.

### Polis (`poliscapades.json`) — ⚠ HOLD, provisional only
Skin on main is **pre-grounding** (only Gemineigh slices 1–3 records on main; shipped stats still e.g. Kahneman & Deaton 2010, Norway GPFG $1.98T). Grounding/integration still in progress in her lane, so this file must NOT land as-is; re-apply these 3 edits onto her integrated skin:
- xpo0098 pole 2: `Keep it; replace with a flat or consumption tax` → **Reform it: flat tax or consumption tax**.
- xpo0003: `Strict Equality (Egalitarian)` → **Equality & Fairness (Egalitarian / Rawlsian)**, hovertip aligned to difference principle.
- xpo0008 Ostrom statistic differentiated from xpo0001: replaced duplicate Nobel sentence with Rights and Resources Initiative (2023) 50%–65% / ~2.5B / ~18% figure exactly as proposed in slice-1 record.
- Item 8 (counter-pole replacements, disclosed proxies, vintage refreshes for Polis) NOT applied here — those are in Gemineigh's slice records and must land with her integration, not on the pre-grounding skin.

## Items 5–8 disposition (these four skins)
- 5 Statistic presentation: Quest dedup/direction above; Fores/Voca verified already disclosed/dated/direction-correct in integration; no undated exact duplicates found. 2026-dated stats present are dated in-sentence (Quest SessionKeeper 2026, Voca 2026 items) — kept per ruling.
- 6 Already-met move triggers: none identified in these four skins' records; no move lines changed (Polis xpo0023 inverted move is in Gemineigh slice 2 — hers to land with integration; flagged).
- 7 Additions/retirements: none outstanding for Quest/Fores/Voca beyond what integration already landed (counts/reason IDs unchanged here); Polis additions/retires ride with Gemineigh.
- 8 Proxy confirmations: Fores/Voca proxies already disclosed on main; Polis proxies confirmed in principle, application deferred to Gemineigh integration (above).

## Verification
Counts, bytes, md5 in `COUNTS.txt`; topics/poles/reasons and reason-ID sets identical fresh→integrated for all four; `apply.py` + `changes.json` reproduce/list every edit. Landing (when ordered): same bytes to all three FlexCapades copies + capades-skins root per skin, Polis only after Gemineigh integration. No push made.
