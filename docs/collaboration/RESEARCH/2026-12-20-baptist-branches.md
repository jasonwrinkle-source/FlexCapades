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

## Evidence and limits of interpretation

The eight new examples cover 153 profile–topic pairs, up from 22. Each rated pole has a source, passage and scope under `ratingEvidence`. Some topics contain two supported poles. Receptivity and unrelated poles remain absent. None of the scores measures a respondent’s personal convictions or the percentage of adherents who agree.

* **Named source.** A fellowship, congregation, convention or board speaks within its own remit. A board supporting female pastors, for example, does not establish the practice of every congregation. Flint River supplies the Primitive example. The Mississippi worship account is regional.
* **Historical model.** [The confessional history](https://equip.sbts.edu/publications/magazine/a-confessing-people-a-brief-history-of-baptist-confessions-of-faith/) relates NBC USA to a modified New Hampshire text. The linked 1853 version models that inheritance. It cannot establish the precise wording of a later adaptation.
* **Alliance example.** The [BWA directory](https://baptistworld.org/members/) lists National Baptist Convention of America International, National Missionary and Progressive National separately. For these three profiles the 2005 Congress message supplies a shared illustrative voice. Directory membership alone implies no assent. The example for [National Missionary](https://www.nmbca.org/who-we-are) uses Alliance positions and a general Baptist description of communion. No scored pole is claimed as a distinctive official doctrine of that convention. Its documented mission priorities appear in the narrative. For NBCA, see [§2.01 and the commissions on orthodoxy and social justice](https://nbcainc.com/wp-content/uploads/2026/10/nbca-constitution-and-bylaws.pdf). For Progressive, separate resolutions describe capital punishment and freedom to leave or change religion.
* **Tradition example.** The NMBCA reference article describes a common understanding of communion. The card uses it illustratively and leaves frequency open.

The numbers are editorial settings for these constructed examples. A direct fit generally uses 90, a historical or approximate match 75, and an illustrative Alliance position 60. These weights are judgment calls. The linked documents contain no numerical scale. A nearby pole may include details beyond a source’s exact wording. In particular a commitment to the resurrection does not resolve every question about its manner, and the interpretation of women’s leadership concerns pastoral eligibility. Do not use this small sample to infer a person’s membership.

**Questions deliberately left open.** Naming original sin alone does not establish inherited guilt and baptismal removal. The Free Will statement locates accountability after inherited inclination. Primitive election does not settle reprobation. Both Primitive and Free Will sources include foot washing, so the two-ordinance pole would misrepresent them. A shared confession of Christ’s return does not determine a millennial timetable. No topic was added to force a match.

## Migration and checks

The old for-baptist key and its entire payload remain available for reference resolution. Its legacyOnly flag removes it from new selections and headline projection. The 1689, 1963 and 2000 keys retain their ratings and profile names. The first now belongs to Particular and the latter pair to Southern. Their ratings are inherited editorial work, without a fresh pole-by-pole audit. No saved profile is rewritten. Family grouping affects navigation only. Branch stacks continue to govern comparisons. The family offers no bulk load.

Run node tests/baptist-menu.test.cjs and python3 tests/baptist-navigation.py with Playwright Chromium. The browser harness isolates the production menu renderer with a simulated outer shell. Verify the full app on a phone before release. The catalog and renderer belong in the same release.

## Rating register

Chatterine-Work · 2026-12-20. Topic IDs refer to Fores. Open the cited passage to review each editorial mapping.

### Old School Primitive Baptist

This Old School example draws on Flint River’s articles and a Mississippi account of worship. God’s call takes effect and the elect endure. The congregation governs itself, yet a minister must receive the laying on of hands to administer ordinances. Foot washing joins baptism and the Supper.

| Source and passage | Topic and pole |
|---|---|
| [Flint River • articles of faith](https://flintriverpbc.org/our-beliefs/) · Flint River • God and Scripture | xfo0007 · The Trinity → One God in three persons (90)<br>xfo0108 · One God or many gods → One God (90)<br>xfo0015 · The authority of Scripture → Written text alone (90)<br>xfo0016 · The canon → The canon is the Christian Bible (90) |
| [Flint River • articles of faith](https://flintriverpbc.org/our-beliefs/) · Preservation of the saints | xfo0028 · Assurance and perseverance → Cannot be lost (eternal security) (90) |
| [Flint River • articles of faith](https://flintriverpbc.org/our-beliefs/) · Subjects of ordinances and ministerial authority | xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (90)<br>xfo0119 · Who may administer the Eucharist → Ordained-Only Presidency (90) |
| [Flint River • articles of faith](https://flintriverpbc.org/our-beliefs/) · General judgment and eternal punishment | xfo0061 · Hell → Eternal conscious torment (90) |
| [Flint River • Primitive Baptist practice](https://flintriverpbc.org/whatisaprimitivebaptist.htm) · Effectual calling and church government | xfo0025 · Grace → Irresistible grace (90)<br>xfo0031 · The Nature of the Church → People of God in congregations (90)<br>xfo0032 · Religious governance → Congregational (90) |
| [Flint River • Genesis 3:15](https://flintriverpbc.org/crushing-the-head-of-the-serpent/) · Genesis 3:15 sermon overview, incarnation and victory | xfo0009 · The person of Christ → True God and true man (75)<br>xfo0010 · The virgin birth → Conceived by the Holy Spirit (75)<br>xfo0027 · The atonement → Ransom (Christus Victor) (75) |
| [Mississippi Encyclopedia • Primitive Baptists](https://mississippiencyclopedia.org/entries/primitive-baptists/) · Worship services in Mississippi | xfo0054 · Music in worship → Voices only, no instruments (90) |

### American Baptist • women in ministry

This American Baptist example reads Scripture in community and leaves room for disagreement without requiring a binding human creed. It follows the Home Mission Societies on women pastors and the General Board’s opposition to capital punishment.

| Source and passage | Topic and pole |
|---|---|
| [ABCUSA • We Are American Baptists](https://www.abc-usa.org/we-are-american-baptists) · Opening affirmations on the triune God and incarnation | xfo0007 · The Trinity → One God in three persons (90)<br>xfo0108 · One God or many gods → One God (90)<br>xfo0009 · The person of Christ → True God and true man (75) |
| [ABCUSA • We Are American Baptists](https://www.abc-usa.org/we-are-american-baptists) · Opening paragraphs on Scripture and interpretation | xfo0015 · The authority of Scripture → Written text alone (90)<br>xfo0016 · The canon → The canon is the Christian Bible (90)<br>xfo0018 · Interpreting Scripture → The whole community interprets (75) |
| [ABCUSA • We Are American Baptists](https://www.abc-usa.org/we-are-american-baptists) · A Redeemed People and An Interdependent People | xfo0031 · The Nature of the Church → People of God in congregations (90)<br>xfo0031 · The Nature of the Church → One Church across many bodies (90)<br>xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (90)<br>xfo0081 · Conversion and religious identity → Baptism / faith in Christ (90) |
| [ABCUSA • history](https://www.abc-usa.org/our-history) · Baptist beginnings and local autonomy | xfo0032 · Religious governance → Congregational (90) |
| [ABCUSA • We Are American Baptists](https://www.abc-usa.org/we-are-american-baptists) · A Contemporary People, church and state | xfo0092 · Religion & State → Strict Secular Separation (90) |
| [American Baptist Home Mission Societies • women pastors](https://www.abc-usa.org/news-2023-06-statement-of-the-board-of-directors-of-american-baptist-home-mission-societies-affirming-women-pastors) · Home Mission Societies board statement on women pastors | xfo0033 · Women in religious leadership → Women lead and are ordained (75) |
| [ABCUSA • capital punishment](https://www.abc-usa.org/wp-content/uploads/2019/02/Capital-Punishment.pdf#page=1) · Capital punishment resolution, operative paragraphs | xfo0045 · Capital punishment → The death penalty is inadmissible (90) |
| [ABCUSA • Church and State](https://www.abc-usa.org/wp-content/uploads/2012/06/CHURCH-AND-STATE.pdf#page=12) · Church and State, p. 12, right to change religion | xfo0122 · Civil Penalties & Freedom to Leave → Full civil freedom of conscience (90) |

### Independent Baptist • BBFI

This fellowship links local self-government with cooperation in missions. It teaches that believers persevere and expects a visible return of Christ. Its rules for pastors and deacons describe the BBFI example alone.

| Source and passage | Topic and pole |
|---|---|
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · I • Scripture, original text and canon | xfo0015 · The authority of Scripture → Written text alone (90)<br>xfo0016 · The canon → The canon is the Christian Bible (90)<br>xfo0017 · Scriptural inerrancy → Scripture is without error (90) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · II • One God in three persons | xfo0007 · The Trinity → One God in three persons (90)<br>xfo0108 · One God or many gods → One God (90) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · V • Direct creation, marriage and sexual ethics | xfo0116 · Human origins → Specially created (90)<br>xfo0039 · Marriage → One man and one woman (75)<br>xfo0043 · Same-Sex Marriage & Inclusion → Traditional man–woman marriage only (90)<br>xfo0121 · Sex Outside Marriage → Reserved strictly to formal marriage (90) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · VII–VIII • Virgin birth, incarnation and substitution | xfo0010 · The virgin birth → Conceived by the Holy Spirit (75)<br>xfo0009 · The person of Christ → True God and true man (75)<br>xfo0027 · The atonement → Satisfaction (vicarious atonement) (90) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · X–XII • Free offer, justification, repentance and faith | xfo0115 · Who goes to heaven → Open to all the saved (75)<br>xfo0024 · Faith & Works / Justification → Sola Fide (Faith Alone) (90)<br>xfo0075 · Repentance → Repentance & faith in Christ (direct) (90) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · XIII • Congregation, officers and self-government | xfo0031 · The Nature of the Church → People of God in congregations (90)<br>xfo0032 · Religious governance → Congregational (90)<br>xfo0033 · Women in religious leadership → Leadership reserved to men (90) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · XIV • Baptism, membership and commemoration | xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (90)<br>xfo0081 · Conversion and religious identity → Baptism / faith in Christ (90)<br>xfo0120 · Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol → Symbolic testimony (90)<br>xfo0037 · The Lord's Supper → Memorial and symbol only (75) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · XV–XVI • Preservation and everlasting punishment | xfo0028 · Assurance and perseverance → Cannot be lost (eternal security) (90)<br>xfo0061 · Hell → Eternal conscious torment (90) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · XVIII • Bodily resurrection and visible return | xfo0011 · The resurrection of Christ → Christ truly rose bodily (75)<br>xfo0059 · The return of Christ → Literal visible return (75) |
| [BBFI • Articles of Faith](https://www.bbfi.org/articles-of-faith) · XX • Tithe as a commanded portion | xfo0049 · Tithing and giving → A fixed portion is obligatory (90) |

### National Baptist • USA

This example uses the 1853 New Hampshire confession as a historical model. The USA convention adapted that text. The model joins a free gospel invitation with perseverance and places baptism before church privileges and the Supper. Local practice can differ.

| Source and passage | Topic and pole |
|---|---|
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · I • Scripture as supreme standard without error | xfo0015 · The authority of Scripture → Written text alone (75)<br>xfo0017 · Scriptural inerrancy → Scripture is without error (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · II • The true God | xfo0007 · The Trinity → One God in three persons (75)<br>xfo0108 · One God or many gods → One God (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · IV • Human nature, divine perfections and atonement | xfo0009 · The person of Christ → True God and true man (75)<br>xfo0027 · The atonement → Satisfaction (vicarious atonement) (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · V–VI • Justification by faith and free gospel invitation | xfo0024 · Faith & Works / Justification → Sola Fide (Faith Alone) (75)<br>xfo0115 · Who goes to heaven → Open to all the saved (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · VIII • Repentance and faith | xfo0075 · Repentance → Repentance & faith in Christ (direct) (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · XI • Preservation of believers | xfo0028 · Assurance and perseverance → Cannot be lost (eternal security) (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · XIII–XIV • Local church, membership and ordinances | xfo0031 · The Nature of the Church → People of God in congregations (75)<br>xfo0081 · Conversion and religious identity → Baptism / faith in Christ (75)<br>xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (75)<br>xfo0120 · Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol → Symbolic testimony (75)<br>xfo0037 · The Lord's Supper → Memorial and symbol only (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · XV • First day set aside for worship | xfo0074 · The holy day → Sunday (75)<br>xfo0048 · Keeping the Sabbath → Dedicated worship & rest (75) |
| [New Hampshire confession • 1853](https://media.graceandtruthcommunity.org/1853-Revised-New-Hampshire-Baptist-Confession-of-faith.pdf) · XVIII • Descent of Christ and endless punishment | xfo0059 · The return of Christ → Literal visible return (75)<br>xfo0061 · Hell → Eternal conscious torment (75) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §5 • Congregational government, illustrative | xfo0032 · Religious governance → Congregational (60) |

### Free Will Baptist • conditional security

Grace makes salvation possible for everyone in this example. A person can reject faith deliberately. A lapse alone does not amount to apostasy. Foot washing is a third ordinance, and the association distinguishes a visible return from the disputed timing of the millennium.

| Source and passage | Topic and pole |
|---|---|
| [NAFWB • What We Believe](https://nafwb.org/site/about/what-we-believe/) · God and Jesus Christ | xfo0007 · The Trinity → One God in three persons (90)<br>xfo0108 · One God or many gods → One God (90)<br>xfo0009 · The person of Christ → True God and true man (75) |
| [NAFWB • What We Believe](https://nafwb.org/site/about/what-we-believe/) · The Bible | xfo0015 · The authority of Scripture → Written text alone (90)<br>xfo0016 · The canon → The canon is the Christian Bible (90)<br>xfo0017 · Scriptural inerrancy → Scripture is without error (90) |
| [NAFWB • What We Believe](https://nafwb.org/site/about/what-we-believe/) · Salvation and Who Can Be Saved? | xfo0025 · Grace → Resistible grace (90)<br>xfo0075 · Repentance → Repentance & faith in Christ (direct) (90)<br>xfo0095 · Scope of Salvation → Exclusive Path (90)<br>xfo0115 · Who goes to heaven → Open to all the saved (75) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · VI • Atonement and mediation | xfo0027 · The atonement → Satisfaction (vicarious atonement) (90)<br>xfo0030 · Mary and the saints → Christ alone Mediator (90) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · Appendix XIII • Faith rather than works | xfo0024 · Faith & Works / Justification → Sola Fide (Faith Alone) (90) |
| [NAFWB • What is a Free Will Baptist?](https://nafwb.org/site/what-is-a-free-will-baptist/) · Apostasy, return and congregational rule | xfo0028 · Assurance and perseverance → Lost only by final apostasy (90)<br>xfo0059 · The return of Christ → Literal visible return (75)<br>xfo0032 · Religious governance → Congregational (90) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · XIV • Christian Sabbath | xfo0074 · The holy day → Sunday (90)<br>xfo0048 · Keeping the Sabbath → Strict halakhic / Sabbatarian rest (90) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · XV • Local and universal church, admission | xfo0031 · The Nature of the Church → One Church across many bodies (90)<br>xfo0031 · The Nature of the Church → People of God in congregations (90)<br>xfo0081 · Conversion and religious identity → Baptism / faith in Christ (90) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · XVI–XVII • Tithing and ministry of the Word | xfo0049 · Tithing and giving → A fixed portion is obligatory (90)<br>xfo0023 · Ordination and the priesthood → Ordained ministry of Word (75) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · XVIII • Immersion and commemoration | xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (90)<br>xfo0120 · Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol → Symbolic testimony (90)<br>xfo0037 · The Lord's Supper → Memorial and symbol only (75) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · XXII • Retribution | xfo0061 · Hell → Eternal conscious torment (90) |
| [NAFWB • Treatise of Faith](https://nafwb.org/site/wp-content/uploads/2022/10/2016-FWB-Treatise.pdf) · Appendix on marriage, PDF p. 25 | xfo0039 · Marriage → One man and one woman (75)<br>xfo0043 · Same-Sex Marriage & Inclusion → Traditional man–woman marriage only (90)<br>xfo0121 · Sex Outside Marriage → Reserved strictly to formal marriage (90) |
| [NAFWB • What We Believe](https://nafwb.org/site/about/what-we-believe/) · Man • fallen nature and personal accountability | xfo0014 · Human nature and the Fall → Ancestral sin inherited (75) |

### National Baptist • America

The convention’s mission statement identifies baptized believers and affirms the death, burial and resurrection of Jesus. Its commissions address both doctrinal disagreement and social justice. Shared theology here models a Baptist World Alliance participant. Alliance statements do not bind the convention or its churches.

| Source and passage | Topic and pole |
|---|---|
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §1 • Hope for the new creation | xfo0062 · Heaven and the new creation → Heaven and the new creation (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§2–3 • Triune God and incarnation | xfo0108 · One God or many gods → One God (60)<br>xfo0007 · The Trinity → One God in three persons (60)<br>xfo0009 · The person of Christ → True God and true man (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§4–5 • Scripture and community interpretation | xfo0015 · The authority of Scripture → Written text alone (60)<br>xfo0016 · The canon → The canon is the Christian Bible (60)<br>xfo0018 · Interpreting Scripture → The whole community interprets (60)<br>xfo0032 · Religious governance → Congregational (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§7–9 • Churches and unity | xfo0031 · The Nature of the Church → One Church across many bodies (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §10 • Discipleship, faith and immersion | xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (60)<br>xfo0120 · Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol → Symbolic testimony (60)<br>xfo0075 · Repentance → Repentance & faith in Christ (direct) (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §12 • Substitution and victory over evil | xfo0027 · The atonement → Satisfaction (vicarious atonement) (60)<br>xfo0027 · The atonement → Ransom (Christus Victor) (60) |
| [NBCA • constitution and bylaws](https://nbcainc.com/wp-content/uploads/2026/10/nbca-constitution-and-bylaws.pdf) · Mission statement §2.01 • Baptized believers and resurrection | xfo0081 · Conversion and religious identity → Baptism / faith in Christ (90)<br>xfo0011 · The resurrection of Christ → Christ truly rose bodily (75) |
| [BWA • religious liberty resolution](https://baptistworld.org/bwa-resolutions/resolution-on-religious-liberty-human-rights-world-peace-and-public-morality/) · Religious liberty, freedom (a) • change of identity | xfo0122 · Civil Penalties & Freedom to Leave → Full civil freedom of conscience (60) |

### National Missionary Baptist • America

The convention links evangelism and Bible teaching with economic development and mental health education. Its public mission does not settle disputed teachings about election, ordination or the last days. Shared theology here models a Baptist World Alliance participant. Alliance statements do not bind the convention or its churches.

| Source and passage | Topic and pole |
|---|---|
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §1 • Hope for the new creation | xfo0062 · Heaven and the new creation → Heaven and the new creation (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§2–3 • Triune God and incarnation | xfo0108 · One God or many gods → One God (60)<br>xfo0007 · The Trinity → One God in three persons (60)<br>xfo0009 · The person of Christ → True God and true man (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§4–5 • Scripture and community interpretation | xfo0015 · The authority of Scripture → Written text alone (60)<br>xfo0016 · The canon → The canon is the Christian Bible (60)<br>xfo0018 · Interpreting Scripture → The whole community interprets (60)<br>xfo0032 · Religious governance → Congregational (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§7–9 • Churches and unity | xfo0031 · The Nature of the Church → One Church across many bodies (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §10 • Discipleship, faith and immersion | xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (60)<br>xfo0120 · Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol → Symbolic testimony (60)<br>xfo0075 · Repentance → Repentance & faith in Christ (direct) (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §12 • Substitution and victory over evil | xfo0027 · The atonement → Satisfaction (vicarious atonement) (60)<br>xfo0027 · The atonement → Ransom (Christus Victor) (60) |
| [BWA • religious liberty resolution](https://baptistworld.org/bwa-resolutions/resolution-on-religious-liberty-human-rights-world-peace-and-public-morality/) · Religious liberty, freedom (a) • change of identity | xfo0122 · Civil Penalties & Freedom to Leave → Full civil freedom of conscience (60) |
| [Janine Ungvarsky • NMBCA, EBSCO Research Starters](https://www.ebsco.com/research-starters/religion-and-philosophy/national-missionary-baptist-convention-america) · Beliefs and Practices • communion as a commemorative reenactment | xfo0037 · The Lord's Supper → Memorial and symbol only (75) |

### Progressive National Baptist • civil rights

The convention’s Women in Ministry initiative supports female pastors. Its 2023 resolutions call for abolition of capital punishment and protect the freedom to choose no religion. Shared theology here models a Baptist World Alliance participant. Alliance statements do not bind the convention or its churches.

| Source and passage | Topic and pole |
|---|---|
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §1 • Hope for the new creation | xfo0062 · Heaven and the new creation → Heaven and the new creation (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§2–3 • Triune God and incarnation | xfo0108 · One God or many gods → One God (60)<br>xfo0007 · The Trinity → One God in three persons (60)<br>xfo0009 · The person of Christ → True God and true man (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§4–5 • Scripture and community interpretation | xfo0015 · The authority of Scripture → Written text alone (60)<br>xfo0016 · The canon → The canon is the Christian Bible (60)<br>xfo0018 · Interpreting Scripture → The whole community interprets (60)<br>xfo0032 · Religious governance → Congregational (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §§7–9 • Churches and unity | xfo0031 · The Nature of the Church → One Church across many bodies (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §10 • Discipleship, faith and immersion | xfo0036 · Baptism — Subject: Infant vs. Believer's vs. None → Believer's baptism only (60)<br>xfo0120 · Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol → Symbolic testimony (60)<br>xfo0075 · Repentance → Repentance & faith in Christ (direct) (60) |
| [BWA • 2005 Congress message](https://baptistworld.org/bwa-resolutions/2005-bwa-world-congress-message-from-the-centenary-congress/) · §12 • Substitution and victory over evil | xfo0027 · The atonement → Satisfaction (vicarious atonement) (60)<br>xfo0027 · The atonement → Ransom (Christus Victor) (60) |
| [PNBC • Women in Ministry](https://pnbc.org/content/women-in-ministry-initiative/) · Women in Ministry initiative • mission | xfo0033 · Women in religious leadership → Women lead and are ordained (75) |
| [PNBC • capital punishment](https://pnbc.org/wp-content/uploads/2023/09/PNBC-2023-Resolution-on-the-American-Capital-Punishment-System.pdf#page=2) · Capital punishment resolution, p. 3, item iv | xfo0045 · Capital punishment → The death penalty is inadmissible (90) |
| [PNBC • freedom of religion](https://pnbc.org/wp-content/uploads/2023/09/RESOLUTION-ON-RELIGIOUS-FREEDOM-AND-WHITE-CHRISTIAN-NATIONALISM.pdf#page=1) · Religious freedom resolution, p. 2, first resolve | xfo0122 · Civil Penalties & Freedom to Leave → Full civil freedom of conscience (90) |
