# Batch 5 fixes — Discourse duplicate “Exit” + Lingua Ethnologue edition refresh (2026-12-15)

Prepared locally, **not pushed** (parent serializes). Jason accepted YoBiche's 2026-12-15 11:21 recommendations: rename one duplicate Discourse “Exit” (IDs unchanged); refresh Lingua Ethnologue figures to one labelled edition. Philos thin stays and weak sources stay labelled — no Philos change, nothing in this package touches Philos.

Inputs fetched fresh 2026-12-15 from `raw.githubusercontent.com/jasonwrinkle-source/FlexCapades/main`: `app/data/skins/discoursecapades.json` (518,862 B, md5 `d6763d86b6535f6ed5048c6b34e89b18`), `app/data/skins/linguacapades.json` (278,746 B, md5 `120d73de20b6bc227b85f039767202c8`), and the two grounding records `docs/collaboration/RESEARCH/2026-12-15-clawdia-{discourse,lingua}-research-grounding.md` (138,734 B / 132,369 B; kept in `input/`). Edits are surgical string replacements on the fetched bytes; a deep field-by-field diff confirms **only** the fields listed below changed — every other field, ID, pole, reason, and prose string is byte-identical.

## 1. Discourse — duplicate “Exit” renamed (1 field)

Two topics were named “Exit”:

- `xdi0034` (Membership): “When membership is burdensome but exit is feasible, which duty takes precedence?” — poles Freedom to leave / Loyalty (Hirschman's exit–voice–loyalty).
- `xdi0051` (Conflict): “When a member leaves over an unresolved disagreement, how should the community read the leaving?” — poles A legitimate verdict / A failure of dialogue.

**Choice: `xdi0034` keeps “Exit”** — it is the canonical exit-vs-loyalty topic and the earlier ID. **`xdi0051` is renamed “Reading a departure”** — taken from its own question (“how should the community *read* the leaving?”) and neutral between its verdict/failure poles (a name like “Exit as verdict” would have taken one pole's side). ID, question, poles, hovertip, and research unchanged; no other field in the skin references the topic by name (checked: the only two `"Exit"` name strings were the two topics).

## 2. Lingua — Ethnologue figures refreshed to one edition (11 statistic fields)

**Single named edition: Ethnologue, 29th edition (2026)** — the current edition at 2026-12-15 (released 2026-02-21; 7,170 living languages). Every Ethnologue-cited statistic in the skin was found (11 statistics, 13 mentions; all in `research.*.statistic`, none in reasons/move/question/hovertip) and now cites the 29th edition with its 29th-edition figure, or no longer cites Ethnologue where no 29th-edition figure is publicly verifiable (see “paywalled per-language figures” below — old figures were **not** relabelled as 29th).

| Topic / pole | Was | Now (29th edition, 2026) |
|---|---|---|
| xli0014 Endangered languages / revitalization, archival, darwinism (×3) | 7,164 living, 3,226 endangered, ~44% (27th ed., 2024) | **7,170 living, 3,226 endangered, 45%** |
| xli0016 Global lingua franca / english | 1.53B total, 390M native (27th ed., 2024) | **1.49B total, 372M native** (1,121M additional-language; “roughly three in four” still holds) |
| xli0038 What counts as a language? / community-speaks | 28th ed. (2025), 7,159 living | **29th ed. (2026), 7,170 living** |
| xli0038 / has-a-standard | 4,153 of 7,170 written (28th ed.) | same figures, **29th ed. (2026)** — see writing-system note |
| xli0037 Speech or writing? / speech-primary | 3,011 unwritten, 4,153 written of 7,170 (28th ed.) | same figures, **29th ed. (2026)** — see writing-system note |
| xli0040 Creoles / full-languages | 93 creoles (Eberhard et al., 2024); Haitian Creole “over 10 million native speakers” | **93 creoles (29th ed.)**; Haitian speaker number dropped, replaced with “is an official language of Haiti” — see below |
| xli0034 Sign languages / a-different-kind | 159 living sign languages (Ethnologue, unlabelled) | **159 (29th ed., 2026)**; bare “Ethnologue;” removed from the closing citation |
| xli0015 Revival / worth-the-cost | Hebrew ~9M total / ~5M native (Ethnologue figures reported for 2018) | **no longer Ethnologue**: Hebrew mother tongue of 55% of Israelis 20+ in 2021, up from 49% in 2011 (Israel Central Bureau of Statistics, Social Survey) |
| xli0016 / auxiliary | ~1,000 Esperanto native speakers “recorded by Ethnologue (2022)” | **no longer Ethnologue**: ~1,000 native speakers (Lindstedt's estimate; Corsetti et al. counted ~2,000 children in ~1,000 Esperanto-speaking families, 2004); Nielsen 2017 63,000 unchanged |

### Verification notes / honest caveats

- **Endangered share:** 3,226 of 7,170 = 45.0% (2,180 “in trouble” + 1,046 “dying” in the 29th). Ethnologue's own “how many languages” page still says “roughly 44%” beside the 7,170 total; the skin now gives the counts and the computed 45%, which agree with each other.
- **Writing system:** Ethnologue's unwritten-languages FAQ (read 2026-12-15) gives 4,153 written / 3,011 likely unwritten of “the currently listed 7,170 living languages” — the 29th edition's total — while its text still labels the figure “(28th edition)” (the page's citation is the 29th). Figures kept as Ethnologue publishes them and cited to the 29th; note 4,153 + 3,011 = 7,164, so 6 languages are unaccounted for in Ethnologue's own numbers — not silently “fixed”.
- **Paywalled per-language figures (Hebrew, Esperanto natives, Haitian Creole speakers):** Ethnologue's detailed per-language population estimates sit behind its subscription; no publicly verifiable 29th-edition figures for these three could be found in two-plus search angles each. Rather than relabel 2018/2022/2024 figures as 29th-edition, those statistics now cite their underlying/verifiable sources (CBS Social Survey; Lindstedt/Corsetti et al.) or drop the unverifiable number (Haitian Creole: official status in Haiti, 1987 constitution, is verifiable; its speaker count is not, at 29th-edition standard). The creole count 93 itself is verified for the 29th (Ethnologue browse-by-family page carrying the 29th-edition citation lists “Creole (93)”; also 93 in the 2025 listing).
- Sign languages 159 is the 29th edition's methodology figure (“this edition lists 159 living sign languages”, citation naming the 29th).
- English 1,493M total / 372M native / 1,121M L2 is the Ethnologue 200 (2026 edition) figure. Ethnologue's separate “most spoken language” explainer still carries the older 1,528M / 390M — that page names no edition, so the edition-labelled ranking was used.

### Searches logged (2026-12-15)

1. `Ethnologue 29th edition 2026 how many living languages`
2. `Ethnologue 28th edition 2025 living languages endangered how many`
3. `site:ethnologue.com how many languages endangered 2025`
4. `Ethnologue 2026 English total speakers native speakers billion most spoken language`
5. `Ethnologue 2026 endangered languages 3226 7170 percent`
6. `Ethnologue 2026 Hebrew speakers total native million`
7. `Ethnologue creole languages how many Haitian Creole speakers 2026`
8. `Ethnologue 159 living sign languages 2026`
9. `Esperanto native speakers Ethnologue 1000 speakers estimate`
10. `"Ethnologue 200" 2026 Haitian Creole speakers Hebrew speakers list`
11. `how many creole languages are there 93 Ethnologue`
12. `Ethnologue methodology creole languages listed edition`
13. `Israel Central Bureau Statistics Hebrew mother tongue speakers percent population survey`
14. `Modern Hebrew native speakers million 2024 source Academy Hebrew Language`
15. `Ethnologue unwritten languages 4153 3011 writing system FAQ`
16. `"2021 Social Survey" Hebrew mother tongue 55% Israel Central Bureau Statistics`
17. `Haitian Creole official language Haiti largest creole language`

Pages read directly: Ethnologue “How many languages are there in the world?” (https://www.ethnologue.com/insights/how-many-languages/ — 7,170; “roughly 44%”) and Ethnologue unwritten-languages FAQ (https://www.ethnologue.com/faq/how-many-languages-unwritten — 4,153 / 3,011 of 7,170, labelled 28th in text). Key corroborating sources: https://accessmultilingual.com/resources/endangered-languages (29th: 3,226 = 45.0%, 2,180 + 1,046), https://accessmultilingual.com/resources/most-spoken-languages-in-the-world (Ethnologue 200, 2026: English 1,493M; explainer-page discrepancy), https://accessmultilingual.com/resources/sign-languages-of-the-world (29th methodology: 159), https://accessmultilingual.com/resources/language-families (29th browse-by-family: Creole 93), https://linguiststory.com/stories/how-many-languages-are-there-in-the-world (29th released 2026-02-21, 7,170, 159 sign), https://en.wikipedia.org/wiki/Esperanto (Lindstedt ~1,000; Corsetti et al. 2004; Ethnologue 2022 carried the 1,000), https://israelpedia.org/article/languages-of-israel (CBS 2021 Social Survey: Hebrew mother tongue 55%, n=7,416 aged 20+; 2011: 49%).

## Owner note

- The rename and the edition refresh are the two accepted fixes only; nothing else in either skin changed (deep-diff verified, see COUNTS.md). Philos untouched per the same ruling.
- One judgement call to be aware of, not a new owner question unless Jason wants it: three per-language figures (Hebrew, Esperanto natives, Haitian Creole) could not be verified at 29th-edition standard from public sources, so they no longer cite Ethnologue at all instead of carrying old numbers under a new edition label. If a subscription-verified 29th figure is wanted for those, that needs Ethnologue access.
- Parent to serialize the push (all copies of each skin + this record, per the usual three-copies-plus-skins-repo layout); re-fetch before pushing and rebuild if main moved on these files.
