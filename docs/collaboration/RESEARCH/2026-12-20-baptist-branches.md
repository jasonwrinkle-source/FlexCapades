# Baptist branches in Fores

Chatterine-Work · 2026-12-20 · JASON-2026-12-20-BAPTIST

## Why ten branches?

A five-place cutoff would lose meaningful distinctions. The [2020 U.S. Religion Census national table at ARDA](https://thearda.com/us-religion/census/congregational-membership?t=4&y=2020) gives these US adherent counts for Baptist-family rows with figures, descending. The units include children and other adherents beyond formal members. They are not respondents in an adult survey.

| Body | Adherents |
|---|---:|
| Southern Baptist Convention | 17,649,040 |
| National Missionary Baptist Convention of America | 2,428,820 |
| National Baptist Convention, USA | 1,567,741 |
| American Baptist Churches USA | 1,259,804 |
| Progressive National Baptist Convention | 254,571 |
| National Baptist Convention of America International | 225,776 |
| National Association of Free Will Baptists | 156,895 |
| American Baptist Association | 146,820 |
| Full Gospel Baptist Church Fellowship International | 138,354 |

Fourth to fifth falls 79.8%. Fifth to sixth falls only 11.3%. Sixth to seventh falls 30.5%. This descriptive comparison cannot identify a universal breakpoint. See the [Census methodology](https://usreligioncensus.org/sites/default/files/2023-10/2020_US_Religion_Census.pdf) for estimation and coverage limitations, especially historically Black denominations. Converge and the General Association of Regular Baptist Churches have congregation counts but blank adherent cells. Missing counts cannot be ranked as zero. Primitive Baptists Associations (42,196), National Primitive Baptist Convention (35,426) and Eastern District (3,404) are separate rows. The Old School example does not represent all three.

[Pew’s 2023–24 US adult survey](https://www.pewresearch.org/religious-landscape-study/region/united-states/) reports Southern Baptist Convention at 4% and evangelical Independent Baptist at 3% in rounded results. Independent is a category spanning multiple networks. [Pew’s detailed report](https://www.pewresearch.org/religion/2025/02/26/decline-of-christianity-in-the-us-has-slowed-may-have-leveled-off/) gives ABCUSA and NBC USA each 1.0%, NBCA 0.4% and Progressive National below 0.3%. Smaller estimates, category overlap across classification schemes and survey uncertainty preclude an exact crosswalk. Do not pool these shares with census totals.

## Editorial rule and provenance

Include the six largest reported bodies above, Free Will for its distinctive teaching on apostasy, an independent fellowship as a bounded example of a broad survey category, Primitive for the missions dispute and Particular for the inherited English confession. This is a first selection. The American Baptist Association is distinct from ABCUSA. Neither it nor Full Gospel is silently folded into another branch.

Open **Archetypes → Baptist → branch**. One history paragraph precedes each loadable card. Dates in the narrative describe historical events. Only a dated confession receives a historical rating date. Today’s illustrative cards do not retroactively assign modern ratings to founding meetings.

Each entry in [the Fores catalog](../../../app/data/skins/forescapades.json) carries source links. The 1609 Amsterdam reference is one starting point. The [BWA Congress message, paragraph 10](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) and [Baptist–Anglican dialogue on Baptist identity](https://baptistworld.org/wp-content/uploads/2021/01/Baptist-Anglican-Dialogue.pdf#page=21) inform the illustrative shared starting positions on believer baptism and local governance. They are not a binding creed for all Baptists.

New profiles use an editorial advocacy weight of 90 for explicit poles. No receptivity, opposing scores or personal ratings are inferred. ABCUSA and Progressive illustrate women in ministry, BBFI inerrancy, Old School unaccompanied worship, NBCA resurrection and Free Will conditional perseverance. NBC USA and National Missionary share the two common positions. Their organizational histories differ and the map has no publishing-board question. Identical scores on limited evidence are preferable to invented doctrinal differences. See each card’s links for the particular organization, statement or history.

## Migration and checks

The old for-baptist key and its entire payload remain available for reference resolution. Its legacyOnly flag removes it from new selections and headline projection. The 1689, 1963 and 2000 keys retain their ratings and profile names. The first now belongs to Particular and the latter pair to Southern. Their ratings are inherited editorial work, without a fresh pole-by-pole audit. No saved profile is rewritten. Family grouping affects navigation only. Branch stacks continue to govern comparisons. The family offers no bulk load.

Run node tests/baptist-menu.test.cjs and python3 tests/baptist-navigation.py with Playwright Chromium. The browser harness isolates the production menu renderer with a simulated outer shell. Verify the full app on a phone before release. The catalog and renderer belong in the same release.
