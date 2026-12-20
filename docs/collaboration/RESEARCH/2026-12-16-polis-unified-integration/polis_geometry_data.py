"""Structured, verified geometry & editorial updates for the unified
Poliscapades integration pass (2026-12-16, owner-affirmed).

Every new or rewritten pole includes:
- >= 2 steelmanned holder-voice reasons
- A verified pole-aligned statistic from primary authoritative sources
  (zero "No reliable statistic found." markers)
- An authentic holder-voice `move` line

Categories of operations applied in strict deterministic order:
1. BATCH_A_EDITS: editorial anchors & hovertip fixes (zero rating moves)
2. ADDITIVE_UPDATES: existing pole keys preserved verbatim; new poles added
   (Veterans xpo0087, Rights & Freedoms xpo0077/0078/0079/0067,
    Batch B additive xpo0003/0005/0052)
3. UNFLATTEN_TRIANGLE: trilinear-line -> triangle (xpo0028, xpo0058, xpo0090)
4. REPOLE_UPDATES: 15 Batch B re-poles / sharpenings
5. MERGE_UPDATES: 3 Batch C merges retiring xpo0098, xpo0022, xpo0102
6. SPLIT_AND_REFOCUS: refocus xpo0032 + 9 splits creating xpo0112-xpo0120
"""

# ---------------------------------------------------------------------------
# 1. Batch A editorial anchors (zero rating moves, zero pole-key changes)
# ---------------------------------------------------------------------------
BATCH_A_EDITS = {
    "xpo0007": {
        "question": "How strongly should society prioritize each of these five vital civic investments?",
        "hovertip_issue": "How strongly should society prioritize each of these five vital civic investments?",
    },
    "xpo0016": {
        "hovertip_pole_updates": {
            "Cut corporate taxes": "Cut corporate taxes to keep investment and jobs at home.",
        },
    },
    "xpo0043": {
        "pole_label_updates": {
            "support-farmers-reform": "Support farmers & reform toward soil and resilience",
        },
        "hovertip_pole_updates": {
            "Support farmers & reform": "Support farmers while redirecting subsidies toward soil health, resilience, and small producers.",
        },
    },
    "xpo0049": {
        "question": "Whether children born in the US to non-citizen parents are citizens.",
        "hovertip_issue": "Whether children born in the US to non-citizen parents are citizens.",
    },
    "xpo0093": {
        "hovertip_pole_updates": {
            "Pressure, open channel": "Targeted sanctions paired with an open diplomatic channel.",
        },
    },
}

# ---------------------------------------------------------------------------
# 2. Additive updates (existing pole keys & their ratings preserved verbatim)
# ---------------------------------------------------------------------------
ADDITIVE_UPDATES = {
    # Section 2: Veterans (monopole-slider -> triangle)
    "xpo0087": {
        "widget": "triangle",
        "archetype": "simplex",
        "remove_type": True,
        "question": "How the US should deliver and scope health care and benefits for veterans.",
        "hovertip_issue": "How the US should deliver and scope health care and benefits for veterans.",
        "existing_pole_updates": {
            "veterans": {
                "label": "Direct public VA care & expanded entitlement",
                "hover_label": "Direct public VA care",
                "hover_text": "Strengthen, fully staff, and expand the public VA hospital and benefits system as the primary provider for all veterans.",
                "move": "evidence that direct VA clinics chronically left veterans waiting while private community networks delivered equal clinical outcomes faster and at lower cost.",
            },
        },
        "add_poles": [
            {
                "key": "veteran-choice-community-care",
                "label": "Veteran choice & private community care",
                "hover_label": "Veteran choice",
                "hover_text": "Expand portable private-sector vouchers and community care so veterans choose any doctor rather than relying primarily on VA facilities.",
                "reasons": [
                    "veterans should be able to see a doctor near home on time instead of waiting on a distant VA clinic",
                    "portable care lets veterans choose the providers who serve them best and puts competitive pressure on VA hospitals to improve",
                    "rural and specialty needs are often better met by local health systems than by building duplicate federal facilities everywhere.",
                ],
                "statistic": "VA paid $44.8 billion to private community providers in FY2026 (27.7% of VA medical spending), and community care delivered 68.1 million of VA's 150.8 million completed appointments — roughly 45% (US Department of Veterans Affairs, 2026).",
                "move": "evidence that expanding private community care fragmented veteran-specific trauma and mental health treatment or drained direct VA hospitals of capacity needed for complex war injuries.",
            },
            {
                "key": "targeted-service-connected-care",
                "label": "Targeted service-connected care & fiscal discipline",
                "hover_label": "Targeted service-connected care",
                "hover_text": "Concentrate federal VA spending on combat-wounded, disabled, and low-income veterans while curbing open-ended benefit expansion.",
                "reasons": [
                    "the nation's first duty is to veterans injured in service and those in genuine need, and spreading finite budgets across every general condition dilutes care for the worst-wounded",
                    "rapidly rising mandatory disability outlays demand clear medical causation standards and means-testing for non-service-connected care so the system stays solvent.",
                ],
                "statistic": "VA disability compensation paid over $195 billion to more than 6.9 million veterans and families in FY2025 (GAO-26-109137, July 2026), and CBO projects total mandatory veterans' outlays rising 20% to $301 billion in FY2026 (CBO, February 2026).",
                "move": "evidence that tightening eligibility or causation standards routinely denied legitimate toxic-exposure or invisible-injury claims from veterans harmed by service.",
            },
        ],
    },

    # Section 3A: Disability rights (monopole-slider -> triangle)
    "xpo0077": {
        "widget": "triangle",
        "archetype": "simplex",
        "remove_type": True,
        "question": "How law and public policy should advance accessibility, support, and independence for people with disabilities.",
        "hovertip_issue": "How law and public policy should advance accessibility, support, and independence for people with disabilities.",
        "existing_pole_updates": {
            "disability-rights": {
                "label": "Strong ADA mandates & expanded public support",
                "hover_label": "Strong ADA & public support",
                "hover_text": "Broaden federal accessibility enforcement, caregiving funding, and disability benefits as a civil-rights floor.",
                "move": "evidence that rigid compliance rules or poorly structured benefit expansions discouraged hiring or priced small community businesses out of existence without improving disabled people's daily access.",
            },
        },
        "add_poles": [
            {
                "key": "targeted-accommodation-work-incentives",
                "label": "Targeted accommodation & work incentives",
                "hover_label": "Work incentives & targeted aid",
                "hover_text": "Focus public aid on severe disability while reforming benefit cliffs and using tax credits and incentives to boost employment.",
                "reasons": [
                    "fixing SSDI and Medicaid asset limits and benefit cliffs lets working-age disabled adults take jobs and build savings without losing essential health coverage",
                    "targeting public funds toward severe impairment while rewarding employers for workplace accommodation advances independence more effectively than passive income dependency.",
                ],
                "statistic": "Only 38.1% of working-age US adults (ages 16–64) with a disability were employed in 2025 compared with 74.8% of non-disabled adults, and their unemployment rate of 8.3% was roughly double the 4.1% non-disabled rate (US Bureau of Labor Statistics, March 2026).",
                "move": "evidence that work-incentive reforms and employer tax credits barely moved disabled employment while stricter benefit targeting left vulnerable people without income or care.",
            },
            {
                "key": "flexible-standards-reduce-litigation",
                "label": "Flexible standards & compliance-cost relief",
                "hover_label": "Flexible standards",
                "hover_text": "Balance accessibility goals against small-business compliance burdens, state/local flexibility, and curbs on serial ADA litigation.",
                "reasons": [
                    "giving small businesses clear notice-and-cure periods and flexible technical standards fixes real physical and digital barriers faster than drive-by litigation that enriches lawyers",
                    "one-size-fits-all federal mandates impose steep retrofit costs on small firms and local nonprofits that tailored local solutions and voluntary compliance could avoid.",
                ],
                "statistic": "Plaintiffs filed 8,667 federal ADA Title III lawsuits in 2025 — more than triple the 2,722 filed in 2013 — including 3,117 federal website-accessibility suits, up 27% from 2024 (Seyfarth Shaw LLP, March 2026).",
                "move": "evidence that notice-and-cure rules or weaker private enforcement led businesses to ignore accessibility obligations indefinitely until forced by court order.",
            },
        ],
    },

    # Section 3A: Women's equality (monopole-slider -> triangle)
    "xpo0078": {
        "widget": "triangle",
        "archetype": "simplex",
        "remove_type": True,
        "question": "How the Constitution, law, and policy should address sex equality, work, and family roles.",
        "hovertip_issue": "How the Constitution, law, and policy should address sex equality, work, and family roles.",
        "existing_pole_updates": {
            "womens-equality": {
                "label": "Constitutional ERA & active equity policy",
                "hover_label": "ERA & active equity",
                "hover_text": "Enshrine explicit constitutional equality (ERA) and enact pay-transparency, childcare, and anti-discrimination mandates to close structural gaps.",
                "move": "evidence that existing statutes already delivered equal pay for equal work and that further mandates mainly reduced workplace flexibility or harmed the women they aimed to help.",
            },
        },
        "add_poles": [
            {
                "key": "equal-opportunity-existing-law",
                "label": "Equal legal rights & opportunity under existing law",
                "hover_label": "Equal opportunity",
                "hover_text": "Enforce current sex-discrimination statutes (Title VII, Title IX, Equal Pay Act) strictly on individual merit without quotas or new constitutional amendments.",
                "reasons": [
                    "federal statutes already guarantee equal pay for equal work and ban sex discrimination, so enforcing individual merit fairly beats outcome quotas or open-ended constitutional litigation",
                    "overall earnings averages largely reflect differences in occupation, hours, and career flexibility choices rather than employer bias, and treating every gap as discrimination distorts hiring.",
                ],
                "statistic": "When controlling for job title, education, experience, and compensable factors, US women earned $0.99 per $1.00 earned by men in 2025 versus $0.83 uncontrolled (Payscale, 2025), while BLS 2025 data show women ages 16–24 earned 90.1% of men's median weekly pay before parenthood divergence (BLS, 2026; Claudia Goldin, AER, 2024).",
                "move": "evidence of widespread, systematic pay or hiring discrimination against women performing identical roles that existing statutory enforcement consistently failed to reach.",
            },
            {
                "key": "complementarity-family-choice",
                "label": "Complementarity & family-choice valuation",
                "hover_label": "Complementarity & family choice",
                "hover_text": "Respect biological and chosen differences in work/family roles, avoiding policies that penalize single-earner families or override sex-separated spaces.",
                "reasons": [
                    "equal dignity does not require identical social roles — policy should honor caregiving and single-earner families instead of treating market wages as the only measure of women's worth",
                    "recognizing real biological differences protects women's safety, privacy, and fairness in sports, maternal care, and single-sex spaces.",
                ],
                "statistic": "55% of US adults say children with two parents are better off when one parent stays home to focus on family (Pew Research Center, February 2025), and 45% of US children age 5 and under had no regular weekly nonparental care (NCES Early Childhood Program Participation Survey, 2023).",
                "move": "evidence that legal frameworks anchored in role complementarity systematically restricted women's economic independence or trapped women who wanted careers or needed to leave unsafe marriages.",
            },
        ],
    },

    # Section 3A: Tribal nations (monopole-slider -> triangle)
    "xpo0079": {
        "widget": "triangle",
        "archetype": "simplex",
        "remove_type": True,
        "question": "How federal and state governments should treat Tribal Nations, treaty rights, and jurisdiction.",
        "hovertip_issue": "How federal and state governments should treat Tribal Nations, treaty rights, and jurisdiction.",
        "existing_pole_updates": {
            "tribal-nations": {
                "label": "Full tribal sovereignty & treaty fulfillment",
                "hover_label": "Full sovereignty & treaties",
                "hover_text": "Enforce treaties strictly, expand tribal jurisdiction and land/water rights, and permanently fund federal trust obligations.",
                "move": "evidence that expanding exclusive tribal jurisdiction without joint state coordination left reservation residents worse off on public safety, infrastructure, or economic opportunity.",
            },
        },
        "add_poles": [
            {
                "key": "cooperative-federalism-economic-development",
                "label": "Cooperative federalism & economic self-determination",
                "hover_label": "Cooperative federalism",
                "hover_text": "Emphasize tribal–state compacts, regulatory streamlining, and private investment to raise reservation living standards alongside existing trust frameworks.",
                "reasons": [
                    "practical tribal–state compacts on gaming, taxation, energy, and policing deliver revenue and services faster than endless jurisdictional litigation",
                    "easing federal Bureau of Indian Affairs red tape and unlocking private capital on tribal lands builds lasting prosperity owned by tribal communities.",
                ],
                "statistic": "Tribal gaming operations operating largely under IGRA tribal–state compacts generated a record $46.2 billion in gross gaming revenue in FY2025 across 545 facilities owned by 246 Tribes in 29 states — up 5.3% from $43.9 billion in FY2024 (National Indian Gaming Commission, July 2026).",
                "move": "evidence that state compact negotiations systematically leveraged state vetoes to extract unfair concessions or undercut tribal self-government.",
            },
            {
                "key": "uniform-constitutional-jurisdiction",
                "label": "Uniform constitutional jurisdiction & individual equality",
                "hover_label": "Uniform jurisdiction",
                "hover_text": "Prioritize uniform state/federal legal standards and equal individual citizenship rights where overlapping tribal/state jurisdictions create disputes.",
                "reasons": [
                    "every citizen living inside a state's borders should live under uniform constitutional rights and predictable criminal and civil jurisdiction rather than a patchwork of overlapping courts",
                    "concurrent state authority closes public-safety gaps when federal prosecutors are distant and tribal courts lack jurisdiction over non-tribal defendants.",
                ],
                "statistic": "In Oklahoma v. Castro-Huerta (597 U.S. 629, June 2022), the Supreme Court ruled 5–4 that states and the federal government share concurrent jurisdiction to prosecute crimes committed by non-Indians against Indians in Indian country, treating reservation land as part of the surrounding state.",
                "move": "evidence that extending state jurisdiction onto reservation lands eroded lawful treaty promises or produced discriminatory enforcement against tribal citizens.",
            },
        ],
    },

    # Section 3B: Marriage & Family (xy-switchbox -> triangle, purely additive)
    "xpo0067": {
        "widget": "triangle",
        "archetype": "simplex",
        "add_poles": [
            {
                "key": "traditional-man-woman-marriage",
                "label": "Traditional man–woman marriage",
                "hover_label": "Traditional marriage",
                "hover_text": "Law and public policy should recognize and support marriage specifically as the union of one man and one woman as the foundational social unit for raising children.",
                "reasons": [
                    "across cultures and centuries, marriage has been the public institution uniting a mother and a father to raise the children their union brings into the world",
                    "redefining civil marriage severs the institution from biological parenthood and weakens the public norm that children deserve both a mother and a father whenever possible",
                    "law inevitably teaches a moral vision of family, and the state has a legitimate public interest in encouraging the traditional marital household.",
                ],
                "statistic": "32% of Americans say marriages between same-sex couples should not be legally recognized (Gallup, May 2026, up from 29% in 2022–2023), while married-couple households remain the largest US family structure at roughly 47% of all households (US Census Bureau, 2025 CPS).",
                "move": "evidence that civil recognition of same-sex marriage caused no measurable harm to child well-being, marriage stability, or religious institutions' freedom to teach their own doctrines.",
            },
        ],
    },

    # Section 4A: Theories of Distributive Justice (triangle -> diamond + held Batch 2 label fix on Pole 3)
    "xpo0003": {
        "name": "Theories of Distributive Justice",
        "widget": "diamond",
        "archetype": "simplex",
        "existing_pole_updates": {
            "strict-equality-egalitarian": {
                "label": "Equality & Fairness (Egalitarian / Rawlsian)",
                "hover_label": "Equality & Fairness",
                "hover_text": "Equal moral worth implies equal shares or Rawls's Difference Principle — inequalities are fair only when they benefit the worst-off.",
            },
        },
        "add_poles": [
            {
                "key": "entitlement-voluntary-transfer-libertarian",
                "label": "Entitlement / Voluntary Transfer (Libertarian)",
                "hover_label": "Entitlement / Voluntary Transfer",
                "hover_text": "Any distribution resulting from just acquisition and free voluntary exchange is just, regardless of end-state pattern.",
                "reasons": [
                    "justice in holdings depends on how resources were acquired and voluntarily exchanged, not on forcing society to match an end-state pattern",
                    "maintaining any patterned distribution requires continuous coercive interference with peaceful gifts, trades, and the fruits of one's own labor",
                    "respecting self-ownership means people keep what they justly earn or receive freely, even when outcomes are unequal.",
                ],
                "statistic": "In representative fairness experiments, Americans were far more willing than Norwegians to accept unredistributed inequality arising from both merit and voluntary risk/luck, with 37.5% classified as meritocrats and a substantial libertarian-entitlement share rejecting patterned redistribution altogether (Almås, Cappelen & Tungodden, Journal of Political Economy, 2020).",
                "move": "proof that real-world property holdings rest so pervasively on historical coercion, enclosure, and rent-seeking that pure entitlement theory cannot validate existing distributions without prior rectification.",
            },
        ],
    },

    # Section 4A: Decision Ecology (quad-sliders -> star-radar)
    "xpo0005": {
        "widget": "star-radar",
        "archetype": "simplex",
        "question": "Who should decide, and how — executive, experts, assembly, consensus, or representative legislature?",
        "hovertip_issue": "Who should decide, and how — executive, experts, assembly, consensus, or representative legislature?",
        "add_poles": [
            {
                "key": "representative-legislature-rule-of-law",
                "label": "Representative Legislature & Rule of Law",
                "hover_label": "Representative Legislature",
                "hover_text": "Elected lawmakers debating under constitutional checks, separated powers, and judicial review.",
                "reasons": [
                    "elected legislatures combine democratic accountability with time for deliberation, compromise across factions, and durable statutory law",
                    "constitutional checks and balances prevent executive overreach, technocratic insulation, and momentary majoritarian passions alike",
                    "representation scales self-government to millions of citizens who cannot all sit in permanent assembly.",
                ],
                "statistic": "Across 24 nations surveyed by Pew Research Center (February 2024; n=30,861), a median 77% of respondents viewed representative democracy as a good way to govern — higher than direct democracy (70%), rule by experts (58%), or a strong leader (26%).",
                "move": "evidence that representative legislatures had become so captured by donors, party polarization, or gridlock that they systematically failed to translate public majorities into workable law.",
            },
        ],
    },

    # Section 4A: Campaign finance (trilinear-line -> diamond)
    "xpo0052": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How money in politics should be governed — public funding, strict private limits, disclosure, or unrestricted financing.",
        "hovertip_issue": "How money in politics should be governed — public funding, strict private limits, disclosure, or unrestricted financing.",
        "add_poles": [
            {
                "key": "strict-private-limits-disclosure",
                "label": "Strict private limits & disclosure (no public funding)",
                "hover_label": "Strict private limits",
                "hover_text": "Cap private contributions and require full disclosure without forcing taxpayers to finance political campaigns.",
                "reasons": [
                    "firm contribution caps and real-time disclosure curb big-donor corruption while keeping campaigns voluntarily funded by citizens rather than tax dollars",
                    "taxpayers should not be compelled to bankroll candidates and parties whose views they oppose, yet unchecked mega-donations still distort representation",
                    "relying on small-to-moderate private donations forces candidates to earn broad grassroots support without building a taxpayer-funded incumbency subsidy.",
                ],
                "statistic": "Total 2024 federal election spending reached $15.9 billion — including $5.1 billion raised across 2,502 super PACs operating outside base candidate contribution limits (OpenSecrets, 2025) — illustrating why reformers seek strict private caps paired with disclosure without taxpayer financing.",
                "move": "evidence that private contribution limits without public matching simply drove money into independent expenditures and favored self-funded billionaires over working-class challengers.",
            },
        ],
    },
}

# ---------------------------------------------------------------------------
# 3. Section 4B: trilinear-line -> triangle un-flattenings (same 3 poles)
# ---------------------------------------------------------------------------
UNFLATTEN_TRIANGLE = {
    "xpo0028": {
        "widget": "triangle",
        "archetype": "simplex",
    },
    "xpo0058": {
        "widget": "triangle",
        "archetype": "simplex",
    },
    "xpo0090": {
        "widget": "triangle",
        "archetype": "simplex",
        "question": "What principles should guide US policy toward Israel and Palestinians in the Middle East?",
        "hovertip_issue": "What principles should guide US policy toward Israel and Palestinians in the Middle East?",
        "pole_updates": {
            "stand-with-israel": {
                "label": "Back Israel's security & alliance",
                "hover_label": "Back Israel's security",
                "hover_text": "Prioritize Israel's security and strategic partnership as a democratic ally in a hostile region.",
            },
            "two-state-negotiated-settlement": {
                "label": "Two-state negotiated settlement",
                "hover_label": "Two-state settlement",
                "hover_text": "Pursue a negotiated two-state peace balancing Israeli security and Palestinian statehood.",
            },
            "palestinian-self-determination": {
                "label": "Prioritize Palestinian self-determination",
                "hover_label": "Palestinian self-determination",
                "hover_text": "Center Palestinian rights, an end to occupation, and equal self-determination in US diplomacy.",
            },
        },
    },
}

# ---------------------------------------------------------------------------
# 4. Section 4C: 15 Batch B re-poles & sharpenings (old ratings archived)
# ---------------------------------------------------------------------------
# Each entry specifies updated fields and `poles_spec`: a list of dicts where:
# - `keep_from`: existing pole key to carry reasons/stat/move from (optional)
# - `key`, `label`, `hover_label`, `hover_text`
# - `reasons` (list of strings, overrides or used when new pole)
# - `statistic`, `move` (overrides or used when new pole)
REPOLE_UPDATES = {
    "xpo0013": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Whether minimum wages should be set federally, left to states and localities, or left entirely to the market.",
        "hovertip_issue": "Whether minimum wages should be set federally, left to states and localities, or left entirely to the market.",
        "poles_spec": [
            {
                "keep_from": "higher-federal-floor",
                "key": "higher-federal-floor",
                "label": "Higher federal floor",
                "hover_label": "Higher federal floor",
                "hover_text": "Raise the national minimum wage substantially toward a living-wage standard.",
            },
            {
                "keep_from": "a-modest-federal-floor",
                "key": "a-modest-federal-floor",
                "label": "A modest federal floor",
                "hover_label": "Modest federal floor",
                "hover_text": "Keep a moderate national backstop while letting higher-cost states go further.",
            },
            {
                "key": "state-and-local-floors-only",
                "label": "State & local floors only",
                "hover_label": "State & local only",
                "hover_text": "End federal mandates and let states and cities set wage floors matched to local living costs.",
                "reasons": [
                    "a single national wage cannot fit both rural Mississippi and Manhattan, whereas states and cities can tailor floors to local prices and labor markets",
                    "thirty states and Washington, D.C. already adjust their own minimum wages above federal law, proving federalism works without a uniform Washington mandate",
                    "state-level variation creates natural policy experiments that show what wage levels raise pay without destroying entry-level jobs.",
                ],
                "statistic": "30 states plus the District of Columbia already set minimum wages above the $7.25 federal floor — ranging up to $17.13 in Washington state and $18.40 in D.C. (US Department of Labor, table effective September 30, 2026).",
                "move": "evidence that leaving wage floors solely to states triggered a race to the bottom that trapped low-wage workers in low-floor states in persistent poverty.",
            },
            {
                "key": "no-minimum-wage-market-sets-wages",
                "label": "No minimum wage (market sets wages)",
                "hover_label": "No minimum wage",
                "hover_text": "Abolish statutory wage floors at every level and let employers and workers negotiate pay freely.",
                "reasons": [
                    "legal wage floors price the least-skilled workers — teenagers, entry-level applicants, and the formerly incarcerated — out of the first jobs that build skills",
                    "voluntary employment agreements should be set by productivity and mutual consent rather than government price controls",
                    "the best anti-poverty policy is an accessible ladder of jobs, not a mandated wage for a job that gets automated or eliminated.",
                ],
                "statistic": "Five US states have no state minimum wage law (Alabama, Louisiana, Mississippi, South Carolina, and Tennessee; US Department of Labor), and a synthesis of post-1992 US studies found 79.2% of researchers' preferred employment-elasticity estimates were negative for affected low-skill groups (Neumark & Shirley, Industrial Relations, 2022).",
                "move": "credible long-run evidence that abolishing wage floors substantially depressed low-skill pay without expanding entry-level employment.",
            },
        ],
    },

    "xpo0036": {
        "widget": "triangle",
        "archetype": "simplex",
        "question": "How the government should respond to climate change and greenhouse-gas emissions.",
        "hovertip_issue": "How the government should respond to climate change and greenhouse-gas emissions.",
        "poles_spec": [
            {
                "keep_from": "urgent-action",
                "key": "urgent-action",
                "label": "Urgent regulatory & public action",
                "hover_label": "Urgent public action",
                "hover_text": "Use binding emissions mandates, rapid fossil-fuel phaseouts, and large-scale public investment to cut emissions fast.",
            },
            {
                "keep_from": "gradual-market-led-action",
                "key": "market-led-action",
                "label": "Market-led action & carbon pricing",
                "hover_label": "Market-led & carbon pricing",
                "hover_text": "Drive rapid or steady decarbonization through carbon pricing, permitting reform, and clean-tech innovation rather than top-down mandates.",
                "reasons": [
                    "a predictable carbon price and clean-technology competition cut emissions at lowest cost — whether fast or steady — without politicians picking winners or shocking energy prices",
                    "permitting reform and technology-neutral innovation scale nuclear, geothermal, and renewables faster than prescriptive mandates",
                    "durable transitions are built on clean technologies that outcompete fossil fuels on cost and reliability without permanent subsidy.",
                ],
                "move": "evidence that carbon pricing and clean-tech markets could not cut emissions fast enough on their own without binding sectoral mandates.",
            },
            {
                "keep_from": "no-government-action",
                "key": "no-government-action",
                "label": "No government emissions action",
                "hover_label": "No emissions action",
                "hover_text": "Prioritize affordable abundant energy and market-led adaptation rather than government climate mandates or carbon taxes.",
            },
        ],
    },

    "xpo0040": {
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Whether the government should mandate, subsidize, or stay out of electric vehicle adoption.",
        "hovertip_issue": "Whether the government should mandate, subsidize, or stay out of electric vehicle adoption.",
        "poles_spec": [
            {
                "keep_from": "incentivize-and-mandate-evs",
                "key": "incentivize-and-mandate-evs",
                "label": "Incentivize and mandate EVs",
                "hover_label": "Mandate & incentivize",
                "hover_text": "Use fleet emissions rules, phaseout deadlines, and buyer incentives to accelerate EV adoption.",
            },
            {
                "keep_from": "incentives-no-mandates",
                "key": "incentives-no-mandates",
                "label": "Incentives, no mandates",
                "hover_label": "Incentives only",
                "hover_text": "Offer tax credits and charging investment to speed EV adoption while preserving buyer choice of gas and hybrid cars.",
            },
            {
                "keep_from": "cancel-ev-mandates",
                "key": "market-led-no-mandates-or-subsidies",
                "label": "Market-led (no mandates or subsidies)",
                "hover_label": "No mandates or subsidies",
                "hover_text": "End both EV mandates and taxpayer subsidies; let electric, hybrid, and gas vehicles compete purely on merit.",
                "reasons": [
                    "mandates and taxpayer subsidies force or steer buyers toward pricier vehicles many drivers do not want and grids are not ready to charge",
                    "subsidizing EVs transfers public money disproportionately to wealthier buyers who could already afford new cars",
                    "electric vehicles should win drivers purely on price, range, and convenience without federal rules or tax-code favoritism.",
                ],
                "move": "evidence that temporary EV incentives and standards drove battery costs below gas cars faster while lowering total driving costs for working families.",
            },
        ],
    },

    "xpo0042": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Who should own and manage public lands — federal agencies, shared stewards, state governments, or private owners?",
        "hovertip_issue": "Who should own and manage public lands — federal agencies, shared stewards, state governments, or private owners?",
        "poles_spec": [
            {
                "keep_from": "federal-conservation",
                "key": "federal-conservation",
                "label": "Federal conservation",
                "hover_label": "Federal conservation",
                "hover_text": "Keep public lands under strong federal stewardship for ecosystems, watersheds, and all citizens.",
            },
            {
                "keep_from": "shared-stewardship",
                "key": "shared-stewardship",
                "label": "Shared stewardship",
                "hover_label": "Shared stewardship",
                "hover_text": "Manage public lands jointly across federal, state, tribal, local, and private partners.",
            },
            {
                "key": "transfer-to-states",
                "label": "Transfer to states (state public lands)",
                "hover_label": "Transfer to states",
                "hover_text": "Transfer non-park federal lands to state governments while keeping them public for local management, recreation, and school-trust revenue.",
                "reasons": [
                    "Western states are locked out of managing vast shares of their own territory by distant Washington agencies that overlook local wildfire, water, and grazing realities",
                    "state land boards answer directly to local voters and manage public trust lands to fund schools while keeping hunting and recreation access open",
                    "transferring federal multiple-use lands to states restores constitutional equal footing without selling the public estate to private billionaires.",
                ],
                "statistic": "The federal government owns 46.4% of all land across the 11 western states — including 80.1% of Nevada, 63.1% of Utah, and 61.9% of Idaho (Congressional Research Service, R42346, updated September 2026).",
                "move": "evidence that states lacked the firefighting and conservation budgets to manage transferred federal lands and had to sell them off or degrade watersheds.",
            },
            {
                "key": "privatize-public-lands",
                "label": "Privatize / sell to private owners",
                "hover_label": "Privatize public lands",
                "hover_text": "Sell non-core public lands into private ownership so market incentives and property rights drive stewardship and productive use.",
                "reasons": [
                    "private owners bear the direct long-term gains and losses of land stewardship, creating stronger incentives to maintain rangeland, timber, and habitat than government bureaucracies have",
                    "putting surplus federal land onto local tax rolls unlocks housing, energy, and grazing productivity while reducing federal management deficits",
                    "property rights and voluntary conservation easements protect ecological value more flexibly than political land battles in Congress.",
                ],
                "statistic": "The federal estate covers roughly 640 million acres — about 28% of total US land area (Congressional Research Service, R42346) — while Property and Environment Research Center analyses found state and private multiple-use lands generated far higher net revenue per dollar spent than federal agencies (PERC, 2015).",
                "move": "evidence that privatizing public lands systematically locked citizens out of outdoor access and led to short-term resource stripping rather than long-term care.",
            },
        ],
    },

    "xpo0044": {
        "widget": "linear-sliders",
        "archetype": None,
        "question": "How the southern border should be secured — physical barriers and hard enforcement, or technology, agents, and port enforcement.",
        "hovertip_issue": "How the southern border should be secured — physical barriers and hard enforcement, or technology, agents, and port enforcement.",
        "poles_spec": [
            {
                "keep_from": "wall-and-hard-enforcement",
                "key": "wall-and-hard-enforcement",
                "label": "Wall and hard enforcement",
                "hover_label": "Wall & hard enforcement",
                "hover_text": "Prioritize physical border barriers, strict deterrence, and maximum enforcement between ports.",
            },
            {
                "keep_from": "technology-agents-pathways",
                "key": "technology-agents-port-enforcement",
                "label": "Technology, agents & port enforcement",
                "hover_label": "Tech, agents & ports",
                "hover_text": "Focus border security on sensors, drones, additional Border Patrol agents, and inspection technology at official ports of entry.",
                "reasons": [
                    "sensors, drones, radar, and well-staffed Border Patrol sectors cover rugged terrain that static walls cannot seal",
                    "upgrading scanners and staffing at official ports of entry targets where the vast majority of fentanyl and commercial smuggling actually enters",
                    "smart enforcement concentrates resources on cartels and trafficking corridors instead of spending billions on fixed barriers in remote areas.",
                ],
                "statistic": "US Customs and Border Protection data show 87% of seized fentanyl arrives through official ports of entry rather than between them, while monthly Border Patrol apprehensions fell by roughly half between May (117,905) and October 2024 (~56,530) under tightened border rules and stepped-up operations (Congressional Research Service, IN12417, December 2024; US CBP).",
                "move": "evidence that technology- and port-led border enforcement repeatedly failed to deter unlawful crossings that physical barriers reliably stopped.",
            },
        ],
    },

    "xpo0045": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Whether and how unauthorized immigrants should be removed or legalized.",
        "hovertip_issue": "Whether and how unauthorized immigrants should be removed or legalized.",
        "poles_spec": [
            {
                "keep_from": "mass-deportation",
                "key": "mass-deportation",
                "label": "Mass deportation",
                "hover_label": "Mass deportation",
                "hover_text": "Remove unauthorized immigrants on a large scale through sweeping interior and border enforcement.",
            },
            {
                "keep_from": "prioritized-removal",
                "key": "prioritized-removal",
                "label": "Prioritized removal",
                "hover_label": "Prioritized removal",
                "hover_text": "Focus finite removal capacity on serious criminals, national-security threats, and recent border crossers.",
            },
            {
                "keep_from": "removal-after-fair-process",
                "key": "removal-after-fair-process",
                "label": "Removal only after full due process",
                "hover_label": "Due-process removal",
                "hover_text": "Enforce deportation only after individualized hearings, evidence, and judicial appeal.",
            },
            {
                "key": "legalization-no-general-removal",
                "label": "Legalization / no general removal",
                "hover_label": "Legalization / no removal",
                "hover_text": "Regularize long-term unauthorized residents through legal status or citizenship rather than pursuing general deportation.",
                "reasons": [
                    "long-term undocumented residents are embedded in American families, churches, and key industries, and mass removal would inflict severe humanitarian and economic harm",
                    "bringing established workers out of the shadows into formal legal status expands tax revenue, raises workplace standards, and lets law enforcement focus on violent crime",
                    "decades of interior removal drives have never eliminated the unauthorized population; pragmatic legalization resolves the status of people who have already built lives here.",
                ],
                "statistic": "Unauthorized immigrants paid $96.7 billion in federal, state, and local taxes in 2022, and granting work authorization would raise their annual tax contributions by $40.2 billion to $136.9 billion (Institute on Taxation and Economic Policy, 2024).",
                "move": "evidence that regularizing established unauthorized residents triggered a new wave of unlawful entry far larger than the population legalized.",
            },
        ],
    },

    "xpo0057": {
        "widget": "triangle",
        "archetype": "simplex",
        "question": "How the Supreme Court should be structured — expanded, term-limited, or kept at nine life-tenured justices.",
        "hovertip_issue": "How the Supreme Court should be structured — expanded, term-limited, or kept at nine life-tenured justices.",
        "poles_spec": [
            {
                "keep_from": "change-the-size",
                "key": "expand-the-court",
                "label": "Expand the Court",
                "hover_label": "Expand the Court",
                "hover_text": "Use Congress's statutory authority to add seats and rebalance or modernize the Supreme Court.",
            },
            {
                "keep_from": "term-limits",
                "key": "term-limits",
                "label": "Term limits & ethics reform",
                "hover_label": "Term limits & ethics",
                "hover_text": "Adopt staggered fixed terms (such as 18 years) and binding ethics rules while keeping a regular appointment cadence.",
            },
            {
                "keep_from": "keep-the-court-as-is",
                "key": "keep-the-court-as-is",
                "label": "Preserve nine life-tenured justices",
                "hover_label": "Keep 9 life-tenured",
                "hover_text": "Preserve the settled nine-justice Court and life tenure to safeguard judicial independence.",
            },
        ],
    },

    "xpo0063": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How far free speech should reach — and whether government should restrict incitement, obscenity, or hate speech and disinformation.",
        "hovertip_issue": "How far free speech should reach — and whether government should restrict incitement, obscenity, or hate speech and disinformation.",
        "poles_spec": [
            {
                "keep_from": "no-government-censorship",
                "key": "no-government-censorship",
                "label": "No government censorship",
                "hover_label": "No censorship",
                "hover_text": "Bar government from policing ideas or expression; answer bad speech with more speech.",
            },
            {
                "keep_from": "protect-speech-narrow-limits",
                "key": "protect-speech-narrow-limits",
                "label": "Protect speech, narrow limits",
                "hover_label": "Narrow First Amendment limits",
                "hover_text": "Defend broad First Amendment freedom with strict narrow exceptions only for incitement, true threats, and fraud.",
            },
            {
                "keep_from": "act-against-obscenity",
                "key": "act-against-obscenity",
                "label": "Act against obscenity",
                "hover_label": "Restrict obscenity",
                "hover_text": "Allow communities and legislatures to restrict obscenity and shield minors from explicit material.",
            },
            {
                "key": "restrict-hate-speech-disinformation",
                "label": "Restrict hate speech & harmful disinformation",
                "hover_label": "Restrict hate speech & disinfo",
                "hover_text": "Enact democratic-style legal rules against group-targeted hate speech, harassment, and coordinated election or health disinformation.",
                "reasons": [
                    "targeted hate speech and coordinated disinformation silence vulnerable minorities, erode democratic trust, and fuel real-world violence even short of immediate incitement",
                    "peer democracies across Europe and the Commonwealth maintain vibrant free presses while enforcing narrow statutory rules against hate speech and systemic platform falsehoods",
                    "algorithmic amplification turns false or dehumanizing speech into an industrial harm that counterspeech alone cannot outrun.",
                ],
                "statistic": "60% of Americans say tech companies should restrict false information online and 58% back restricting extremely violent content (Pew Research Center, 2025), while across ten democracies 79% back removing incitements to violence and only 17% favor permitting group-directed offensive speech — 29% in the US (Zilinsky et al., Oxford/TUM, 2025).",
                "move": "evidence that statutory hate-speech or disinformation rules were systematically weaponized by governments to silence political dissent or legitimate scientific debate.",
            },
        ],
    },

    "xpo0081": {
        "widget": "triangle",
        "archetype": "simplex",
        "question": "What curricular priority should guide public K–12 schools — systemic pluralist history, balanced civic consensus, or traditional parent-directed fundamentals?",
        "hovertip_issue": "What curricular priority should guide public K–12 schools — systemic pluralist history, balanced civic consensus, or traditional parent-directed fundamentals?",
        "poles_spec": [
            {
                "keep_from": "honest-inclusive-curriculum",
                "key": "systemic-pluralist-history",
                "label": "Systemic & pluralist history",
                "hover_label": "Systemic & pluralist",
                "hover_text": "Center diverse voices and full examination of slavery, race, and structural inequality alongside core academics.",
            },
            {
                "keep_from": "fundamentals-honestly-taught",
                "key": "balanced-civic-consensus",
                "label": "Balanced civic consensus & core academics",
                "hover_label": "Balanced civic consensus",
                "hover_text": "Focus squarely on reading, math, science, and non-ideological history that presents multiple viewpoints fairly.",
            },
            {
                "keep_from": "fundamentals-patriotic-civics",
                "key": "traditional-parent-directed-fundamentals",
                "label": "Traditional & parent-directed fundamentals",
                "hover_label": "Traditional & parent-directed",
                "hover_text": "Prioritize foundational academics, shared patriotic civics, and strong parental oversight over values-laden material.",
            },
        ],
    },

    "xpo0091": {
        "widget": "triangle",
        "archetype": "simplex",
        "name": "Foreign Aid",
        "question": "How much humanitarian and development foreign aid the US should send abroad, and on what terms.",
        "hovertip_issue": "How much humanitarian and development foreign aid the US should send abroad, and on what terms.",
        "poles_spec": [
            {
                "keep_from": "foreign-aid",
                "key": "foreign-aid",
                "label": "Expand humanitarian & development aid",
                "hover_label": "Expand aid",
                "hover_text": "Invest generously in global health, food security, and poverty reduction as both a moral duty and preventive diplomacy.",
            },
            {
                "key": "targeted-strategic-aid",
                "label": "Targeted strategic & accountable aid",
                "hover_label": "Targeted strategic aid",
                "hover_text": "Maintain focused humanitarian relief and high-return aid tied to measurable outcomes and US strategic interests.",
                "reasons": [
                    "focused programs like emergency famine relief and proven global-health initiatives save millions of lives at tiny budget cost when held to strict audit standards",
                    "aligning development grants with US strategic partnerships counters rival influence while cutting open-ended, unaccountable bureaucracy",
                    "aid works best when conditioned on transparency, host-country reform, and measurable self-sufficiency milestones.",
                ],
                "statistic": "US foreign assistance disbursements stood at roughly 1.2% of federal outlays in FY2023 ($71.9 billion) before falling to $47.3 billion in FY2025, while targeted flagship programs such as PEPFAR have saved an estimated 26 million lives (ForeignAssistance.gov / CRS, 2025–2026; State Department, 2025).",
                "move": "evidence that strategic conditionality routinely crippled life-saving humanitarian relief or failed to improve recipient governance compared with unconditional aid or full cuts.",
            },
            {
                "key": "cut-or-end-foreign-aid",
                "label": "Cut or end foreign aid",
                "hover_label": "Cut or end aid",
                "hover_text": "Sharply reduce or eliminate foreign aid to prioritize domestic taxpayers, reduce debt, and avoid foreign dependency.",
                "reasons": [
                    "a heavily indebted nation should direct taxpayer money to its own citizens, borders, and infrastructure before funding foreign governments and NGOs",
                    "decades of development aid have often bred recipient dependency, subsidized corrupt intermediaries, and failed to buy lasting goodwill",
                    "private charity, trade, and voluntary remittances help people abroad more effectively and accountably than federal aid agencies.",
                ],
                "statistic": "42% of Americans say the US spends too much on foreign aid, against 31% who say too little (Gallup, February 2026), and in every Gallup reading from 2001 to 2009 a 53%–65% majority said the US spent too much.",
                "move": "evidence that cutting foreign aid triggered preventable epidemics, refugee surges, or rival takeovers that ended up costing US taxpayers far more than the aid saved.",
            },
        ],
    },

    "xpo0099": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Should Section 230 platform immunity be repealed, conditioned on viewpoint neutrality, conditioned on safety duties, or kept as-is?",
        "hovertip_issue": "Should Section 230 platform immunity be repealed, conditioned on viewpoint neutrality, conditioned on safety duties, or kept as-is?",
        "poles_spec": [
            {
                "keep_from": "repeal-platforms-liable",
                "key": "repeal-platforms-liable",
                "label": "Repeal immunity; platforms liable",
                "hover_label": "Repeal Section 230",
                "hover_text": "End Section 230 protection so platforms face standard legal liability for user content they host and amplify.",
            },
            {
                "key": "neutrality-conditioned-immunity",
                "label": "Condition immunity on viewpoint neutrality",
                "hover_label": "Neutrality-conditioned",
                "hover_text": "Require dominant platforms to act as viewpoint-neutral common carriers with transparent appeals to keep Section 230 immunity.",
                "reasons": [
                    "dominant social platforms function as the modern public square and should not enjoy special statutory immunity while censoring lawful political viewpoints",
                    "conditioning immunity on viewpoint-neutral moderation and clear due-process appeals restores the original bargain separating neutral conduits from publishers",
                    "transparent moderation logs and user appeal rights prevent arbitrary deplatforming without destroying open hosting.",
                ],
                "statistic": "In Moody v. NetChoice (603 U.S. 707, July 2024), the Supreme Court reviewed Texas (HB 20) and Florida (SB 7072) social-media neutrality statutes enacted to curb perceived viewpoint suppression, while 62% of Americans report self-censoring political opinions (Cato/YouGov, 2020).",
                "move": "evidence that viewpoint-neutrality mandates forced platforms to host spam, abuse, and extremist propaganda that drove ordinary users away or violated the First Amendment.",
            },
            {
                "keep_from": "reform-condition-immunity",
                "key": "safety-conditioned-immunity",
                "label": "Condition immunity on safety & moderation duties",
                "hover_label": "Safety-conditioned",
                "hover_text": "Tie Section 230 immunity to enforceable duties against algorithmic harm, child exploitation, fraud, and illegal content.",
                "reasons": [
                    "immunity was meant to encourage responsible moderation, not shield platforms that knowingly profit from algorithmic amplification of harm to minors, scams, or illegal sales",
                    "requiring verifiable safety audits, risk mitigation, and transparency reporting holds giant platforms accountable for product design without making them liable for every benign post",
                    "structured transparency regimes show that large platforms can document moderation decisions at scale.",
                ],
                "move": "evidence that safety-conditioned immunity triggered massive defensive over-censorship of lawful speech and crushed smaller competitors unable to afford compliance teams.",
            },
            {
                "keep_from": "keep-platforms-set-own-rules",
                "key": "keep-platforms-set-own-rules",
                "label": "Keep Section 230; platforms set own rules",
                "hover_label": "Keep Section 230",
                "hover_text": "Preserve Section 230 so private platforms can host user speech and set their own community standards without litigation paralysis.",
            },
        ],
    },

    "xpo0107": {
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Should members of Congress face strict term limits, modest or committee-chair limits, or no term limits at all?",
        "hovertip_issue": "Should members of Congress face strict term limits, modest or committee-chair limits, or no term limits at all?",
        "poles_spec": [
            {
                "keep_from": "necessary",
                "key": "strict-term-limits",
                "label": "Strict congressional term limits",
                "hover_label": "Strict term limits",
                "hover_text": "Amend the Constitution to cap total House and Senate terms (e.g., 6–12 years) to end career incumbency.",
            },
            {
                "key": "modest-or-chair-limits",
                "label": "Modest or committee-chair limits",
                "hover_label": "Chair / modest limits",
                "hover_text": "Rotate committee chairs and leadership or set generous tenure caps without forcing experienced legislators out abruptly.",
                "reasons": [
                    "rotating committee chairmanships and leadership breaks entrenched seniority monopolies while retaining institutional expertise on complex budgets and oversight",
                    "generous caps or chamber-level rotation reduce career stagnation without handing the legislature to unelected staff and lobbyists the way short state term limits often do",
                    "combining leadership rotation with fair redistricting and competitive primaries addresses incumbency entrenchment more surgically than hard disqualifications.",
                ],
                "statistic": "At the start of the 119th Congress, average service was 8.6 years (4.3 terms) in the House and 11.2 years (1.9 terms) in the Senate, with 30.6% of House members and 20.0% of Senators serving two years or less (Congressional Research Service, R48535, January 2025) — while House Republicans already enforce 6-year committee-chair term limits.",
                "move": "evidence that chair limits and generous tenure caps left entrenched congressional careerism and safe-seat unresponsiveness unchanged.",
            },
            {
                "keep_from": "harmful",
                "key": "no-term-limits",
                "label": "No term limits (voters decide)",
                "hover_label": "No term limits",
                "hover_text": "Leave tenure entirely to voters at the ballot box; mandatory limits discard expertise and empower lobbyists and the executive.",
                "reasons": [
                    "voters already hold the only legitimate term limit, and barring citizens from reelecting a representative they trust overrides democratic choice",
                    "empirical studies of term-limited state legislatures show limits weaken legislative oversight and hand power to unelected staff, lobbyists, and governors",
                    "electoral competition should be improved through fair maps and open primaries rather than disqualifying experienced lawmakers on a schedule.",
                ],
                "move": "evidence that term-limited legislatures maintained strong independent oversight and produced measurably better governance without empowering lobbyists or executives.",
            },
        ],
    },

    "xpo0109": {
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "How internet service providers should be governed — Title II utility regulation, light-touch statutory rules, or market-led competition.",
        "hovertip_issue": "How internet service providers should be governed — Title II utility regulation, light-touch statutory rules, or market-led competition.",
        "poles_spec": [
            {
                "keep_from": "essential",
                "key": "title-ii-utility-regulation",
                "label": "Title II utility regulation",
                "hover_label": "Title II utility",
                "hover_text": "Classify broadband as a common-carrier utility under strict FCC neutrality rules barring blocking, throttling, and paid prioritization.",
            },
            {
                "key": "light-touch-statutory-rules",
                "label": "Light-touch statutory rules",
                "hover_label": "Light-touch statute",
                "hover_text": "Enact a clear bipartisan congressional statute banning blocking and throttling with transparency rules, without Title II rate-regulation risk.",
                "reasons": [
                    "a narrow federal statute banning blocking, throttling, and anti-competitive paid prioritization protects an open internet permanently instead of flip-flopping every FCC administration",
                    "statutory bright-line rules avoid Title II common-carrier baggage and rate-regulation uncertainty that could chill broadband buildout",
                    "clear congressional rules backed by FCC and FTC enforcement resolve the legal ambiguity underscored when courts struck down unilateral agency reclassification.",
                ],
                "statistic": "On January 2, 2025, the Sixth Circuit unanimously struck down the FCC's 2024 Title II order (Ohio Telecom Association v. FCC, 124 F.4th 993) — highlighting why bipartisan reformers argue only a targeted congressional statute can establish durable no-blocking and no-throttling rules.",
                "move": "evidence that light-touch statutory rules left loopholes allowing broadband gatekeepers to throttle rivals or extract unfair tolls from edge services.",
            },
            {
                "keep_from": "unnecessary",
                "key": "market-led-no-rules",
                "label": "Market-led (no net neutrality rules)",
                "hover_label": "Market-led",
                "hover_text": "Rely on multi-provider broadband competition, antitrust, and FTC consumer-protection enforcement rather than net neutrality mandates.",
                "reasons": [
                    "growing competition across fiber, cable, 5G fixed wireless, and satellite broadband disciplines providers alongside existing antitrust and FTC transparency enforcement",
                    "heavy-handed utility mandates risk chilling private infrastructure investment to solve hypothetical abuses that have rarely occurred in practice",
                    "flexible network management lets providers prioritize latency-sensitive traffic like telemedicine and real-time video without regulatory permission.",
                ],
                "move": "documented widespread cases of broadband providers exploiting local monopolies to block or throttle competing content or services after repeal.",
            },
        ],
    },

    "xpo0110": {
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Should federal funds cover abortion broadly, only under Hyde exceptions (rape, incest, life), or never?",
        "hovertip_issue": "Should federal funds cover abortion broadly, only under Hyde exceptions (rape, incest, life), or never?",
        "poles_spec": [
            {
                "keep_from": "allowed",
                "key": "allow-federal-funding",
                "label": "Allow federal funding (repeal Hyde)",
                "hover_label": "Allow funding",
                "hover_text": "Repeal the Hyde Amendment so Medicaid and federal health programs cover abortion on the same terms as other reproductive care.",
            },
            {
                "keep_from": "banned",
                "key": "hyde-exceptions-only",
                "label": "Hyde exceptions only (rape, incest, life)",
                "hover_label": "Hyde exceptions only",
                "hover_text": "Keep the Hyde Amendment compromise: bar routine federal abortion funding while permitting federal coverage in cases of rape, incest, or life endangerment.",
            },
            {
                "key": "no-federal-funding",
                "label": "No federal funding under any circumstance",
                "hover_label": "No federal funding ever",
                "hover_text": "Bar all federal taxpayer funding of abortion and organizations that provide it, with no routine statutory exceptions beyond emergency life-saving care.",
                "reasons": [
                    "if unborn human life carries full moral worth from conception, federal taxpayers should never be compelled to finance the intentional ending of that life — directly or through fungible grants to abortion providers",
                    "even narrow funding exceptions require federal dollars to pay for procedures millions of citizens regard as morally equivalent to killing",
                    "medical separation of an ectopic pregnancy or emergency maternal care is distinct from elective or induced abortion and does not justify federal abortion subsidies.",
                ],
                "statistic": "54% of Americans oppose using taxpayer funds to pay for abortions in the US (Knights of Columbus–Marist Poll, January 2026), and 39% of US adults view a human embryo as a person with rights from conception (Pew Research Center, January 2026).",
                "move": "evidence that eliminating rape, incest, and life exceptions caused preventable maternal deaths or denied emergency care to low-income women in medical crisis.",
            },
        ],
    },

    "xpo0111": {
        "name": "State Electoral Vote Allocation",
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "How a state should allocate its presidential electors — winner-take-all, by congressional district, or proportionally to the state popular vote.",
        "hovertip_issue": "How a state should allocate its presidential electors — winner-take-all, by congressional district, or proportionally to the state popular vote.",
        "poles_spec": [
            {
                "keep_from": "winner-take-all",
                "key": "winner-take-all",
                "label": "Winner-take-all",
                "hover_label": "Winner-take-all",
                "hover_text": "Award all of a state's electoral votes to the candidate who wins the statewide popular plurality.",
            },
            {
                "key": "congressional-district-method",
                "label": "Congressional district method (ME/NE)",
                "hover_label": "District method (ME/NE)",
                "hover_text": "Award one elector per congressional district winner plus two electors to the statewide popular-vote winner.",
                "reasons": [
                    "allocating electors by congressional district lets distinct urban and rural regions within a state express their presidential choice instead of erasing large local minorities",
                    "Maine and Nebraska have used the district method for decades, bringing real presidential campaigning and voter relevance to otherwise safe states",
                    "preserving two statewide at-large bonus electors still rewards statewide coalition-building while keeping Electoral College counts decisive.",
                ],
                "statistic": "Only 2 of 50 states — Maine (since 1972) and Nebraska (since 1992) — allocate presidential electors by congressional district plus two statewide, while 48 states and D.C. use statewide winner-take-all (National Conference of State Legislatures; Congressional Research Service).",
                "move": "evidence that adopting the district method nationwide simply transferred partisan gerrymandering directly into presidential elections and increased Electoral College–popular vote mismatches.",
            },
            {
                "key": "proportional-electors",
                "label": "Proportional electors",
                "hover_label": "Proportional electors",
                "hover_text": "Divide each state's electoral votes proportionally to each candidate's share of the statewide popular vote.",
                "reasons": [
                    "awarding electors proportionally ends the 'all-or-nothing' distortion where 49% of a state's voters receive zero Electoral College representation",
                    "proportional allocation gives every state — not just a handful of swing states — a reason for presidential campaigns to compete for every vote without needing a constitutional amendment",
                    "statewide proportional division avoids the gerrymandering vulnerability of congressional-district elector allocation while keeping the Electoral College intact.",
                ],
                "statistic": "48 states and D.C. currently award 100% of their electors winner-take-all (NCSL / CRS), meaning a candidate who wins 50.1% in a large state takes every elector — which proportional allocation would split in line with each state's actual popular vote.",
                "move": "evidence that proportional state elector allocation routinely prevented any candidate from reaching 270 electoral votes and threw presidential elections into the House of Representatives.",
            },
        ],
    },
}

# ---------------------------------------------------------------------------
# 5. Section 4D: 3 Batch C merges (retire xpo0098, xpo0022, xpo0102)
# ---------------------------------------------------------------------------
RETIRED_TOPIC_IDS = {"xpo0098", "xpo0022", "xpo0102"}

MERGE_UPDATES = {
    # xpo0015 + xpo0098 -> xpo0015 (4-pole diamond Federal Income Tax)
    "xpo0015": {
        "name": "Federal Income Tax",
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How the federal income tax should be structured — progressive top rates, a flat income tax, a consumption tax, or broadly lower taxes / abolition.",
        "hovertip_issue": "How the federal income tax should be structured — progressive top rates, a flat income tax, a consumption tax, or broadly lower taxes / abolition.",
        "merged_from": "xpo0098",
        "poles_spec": [
            {
                "keep_from": ("xpo0015", "higher-taxes-on-the-wealthy"),
                "append_from": [("xpo0098", "keep-raise-rates-on-wealthy", [0, 3])],
                "key": "progressive-higher-top-rates",
                "label": "Progressive rates (raise top rates)",
                "hover_label": "Progressive / higher top rates",
                "hover_text": "Keep a progressive federal income tax and raise rates on high earners and capital income.",
            },
            {
                "keep_from": ("xpo0015", "moderate-flatter-rates"),
                "append_from": [("xpo0098", "keep-replace-flat-or-consumption-tax", [1, 2])],
                "key": "flat-income-tax",
                "label": "Flat income tax (broad base, single rate)",
                "hover_label": "Flat income tax",
                "hover_text": "Replace complex brackets and deductions with a simple, broad-based flat or flatter income tax.",
            },
            {
                "keep_from": ("xpo0098", "keep-replace-flat-or-consumption-tax"),
                "key": "replace-with-consumption-tax",
                "label": "Replace with consumption tax (VAT / sales)",
                "hover_label": "Consumption tax",
                "hover_text": "Shift federal taxation from earnings and savings onto consumption through a national sales tax or VAT (with a rebate for necessities).",
                "reasons": [
                    "taxing consumption rather than earnings stops penalizing work, saving, and capital investment",
                    "every other advanced OECD economy raises substantial revenue through a consumption tax, leaving the US an outlier reliant on complex income audits",
                    "pairing a broad consumption tax with a universal rebate protects low-income households on necessities while taxing luxury spending cleanly.",
                ],
            },
            {
                "keep_from": ("xpo0015", "lower-taxes-across-the-board"),
                "append_from": [("xpo0098", "abolish-it-entirely", [0, 1, 4])],
                "key": "lower-taxes-or-abolish",
                "label": "Cut rates broadly or abolish income tax",
                "hover_label": "Cut broadly / abolish",
                "hover_text": "Sharply reduce federal income tax rates across the board — or repeal the income tax altogether in favor of a smaller federal state.",
            },
        ],
    },

    # xpo0022 -> xpo0089 (China — keep xpo0089's 3 poles & ratings verbatim, fold unique xpo0022 reasons!)
    "xpo0089": {
        "name": "China",
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "How the US should handle China as an economic and strategic rival.",
        "hovertip_issue": "How the US should handle China as an economic and strategic rival.",
        "merged_from": "xpo0022",
        "preserve_existing_ratings": True,
        "append_reasons_to_existing": {
            "managed-competition": [
                ("xpo0022", "managed-competition", [1, 3]),  # guardrails; goal is outcompete not destroy
            ],
            "compete-without-decoupling": [
                ("xpo0022", "selective-decoupling", [0, 2]),  # strategic goods vulnerability; scalpel not sledgehammer
            ],
            "confrontation-decoupling": [
                ("xpo0022", "economic-decoupling", [0, 1]),  # trade funds military/tech base; separation cheaper than dependence
            ],
        },
    },

    # xpo0102 -> xpo0023 (Monetary Policy — 4-pole diamond)
    "xpo0023": {
        "name": "Monetary Policy",
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Who should control the money supply and what should back it — an independent central bank, a rules-bound Fed, a gold/commodity standard, or competing private currencies?",
        "hovertip_issue": "Who should control the money supply and what should back it — an independent central bank, a rules-bound Fed, a gold/commodity standard, or competing private currencies?",
        "merged_from": "xpo0102",
        "poles_spec": [
            {
                "keep_from": ("xpo0023", "independent-central-bank"),
                "append_from": [("xpo0102", "fiat-money-central-bank", [0, 3])],
                "key": "independent-central-bank",
                "label": "Independent central bank (discretionary fiat)",
                "hover_label": "Independent Fed",
                "hover_text": "Preserve an insulated central bank managing flexible fiat currency to stabilize prices and respond to crises.",
            },
            {
                "keep_from": ("xpo0023", "constrain-the-fed"),
                "key": "constrain-the-fed",
                "label": "Rules-based central bank",
                "hover_label": "Rules-based Fed",
                "hover_text": "Bind the Federal Reserve to transparent statutory rules, audits, and a narrower price-stability mandate.",
            },
            {
                "keep_from": ("xpo0102", "gold-or-commodity-standard"),
                "key": "gold-or-commodity-standard",
                "label": "Gold or commodity standard",
                "hover_label": "Gold / commodity standard",
                "hover_text": "Anchor the currency to gold or a commodity basket that governments cannot print at will.",
            },
            {
                "keep_from": ("xpo0102", "free-banking-competing-currencies"),
                "append_from": [("xpo0023", "abolish-the-fed", [0, 3])],
                "key": "competing-private-currencies",
                "label": "Competing private currencies (abolish Fed)",
                "hover_label": "Competing currencies",
                "hover_text": "End the state money monopoly and allow competing private currencies and free banking without legal-tender coercion.",
            },
        ],
    },
}

# ---------------------------------------------------------------------------
# 6. Section 4E: 10 Batch C splits & refocuses (refocus xpo0032 + 9 new IDs xpo0112-xpo0120)
# ---------------------------------------------------------------------------
SPLIT_AND_REFOCUS = {
    # 1) xpo0017 -> Federal Spending Level + xpo0112 Deficits & National Debt
    "xpo0017": {
        "update_parent": {
            "name": "Federal Spending Level",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How large a share of the economy federal public programs and investment should cover.",
            "hovertip_issue": "How large a share of the economy federal public programs and investment should cover.",
            "poles_spec": [
                {
                    "keep_from": ("xpo0017", "invest-generously"),
                    "key": "expand-public-investment",
                    "label": "Expand public programs & investment",
                    "hover_label": "Expand public programs",
                    "hover_text": "Invest generously in health, infrastructure, education, and R&D as foundations of shared prosperity.",
                    "reasons": [
                        "public investment in health, infrastructure, and research returns more than it costs over the long run",
                        "markets systematically underprovide public goods like basic science, clean grids, and universal social insurance",
                        "peer economies invest far more heavily in modern infrastructure and public R&D than the US currently does.",
                    ],
                },
                {
                    "keep_from": ("xpo0017", "spend-but-bend-the-curve"),
                    "key": "targeted-modernized-spending",
                    "label": "Targeted spending & cost reform",
                    "hover_label": "Targeted spending",
                    "hover_text": "Maintain core social commitments while slowing structural health and administrative cost growth.",
                    "reasons": [
                        "protecting essential public investment while reforming healthcare and entitlement cost drivers keeps the state effective without runaway expansion",
                        "periodic program audits and sunset reviews redirect money from obsolete subsidies into high-return priorities.",
                    ],
                },
                {
                    "keep_from": ("xpo0017", "cut-spending-to-balance"),
                    "key": "shrink-federal-scope",
                    "label": "Shrink federal spending & scope",
                    "hover_label": "Shrink federal scope",
                    "hover_text": "Substantially cut federal outlays and return functions to states, markets, and civil society.",
                    "reasons": [
                        "a federal government spending roughly 23% of GDP crowds out private investment, innovation, and local self-government",
                        "returning non-core programs to states and private households enforces discipline that Washington appropriations rarely achieve.",
                    ],
                },
            ],
        },
        "new_successor": {
            "id": "xpo0112",
            "name": "Deficits & National Debt",
            "glyph": "⚖️",
            "glyphLabel": "Deficits and debt",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How strictly the federal government should balance its budget and curb national debt.",
            "hovertip_issue": "How strictly the federal government should balance its budget and curb national debt.",
            "poles_spec": [
                {
                    "key": "counter-cyclical-deficits-acceptable",
                    "label": "Deficits acceptable for growth & crises",
                    "hover_label": "Deficits acceptable",
                    "hover_text": "Use deficit financing freely in recessions and for high-return public investment as long as inflation stays contained.",
                    "reasons": [
                        "a sovereign currency issuer should judge budgets by inflation and productive capacity rather than arbitrary balance rules",
                        "deficits that finance recession recovery or high-return infrastructure grow the economy faster than the debt ratio",
                        "premature austerity during weak demand shrinks GDP and often leaves the debt-to-GDP ratio worse.",
                    ],
                    "statistic": "Federal outlays were $6.75 trillion in FY2024 (23.4% of GDP) against $4.92 trillion in receipts, a $1.83 trillion deficit (Congressional Budget Office, 2024) — yet nominal GDP growth has kept debt service manageable when interest rates stay below growth rates.",
                    "move": "evidence that persistent deficits during full employment drove sustained inflation or crowded out productive private capital investment.",
                },
                {
                    "key": "stabilize-debt-to-gdp",
                    "label": "Stabilize debt-to-GDP over the cycle",
                    "hover_label": "Stabilize debt-to-GDP",
                    "hover_text": "Allow counter-cyclical borrowing in downturns, but pair spending restraint and revenue to bend the long-run debt curve.",
                    "reasons": [
                        "borrowing in genuine recessions makes sense only if budgets run tighter in expansions to keep debt-to-GDP from climbing endlessly",
                        "slowing long-run entitlement and interest trajectories now avoids sudden market-forced austerity later",
                        "a bipartisan mix of spending discipline and revenue reform stabilizes solvency without gutting core investments.",
                    ],
                    "statistic": "The Congressional Budget Office projects federal debt held by the public rising from 100% of GDP in 2025 to 118% by 2035 — surpassing the 1946 wartime peak of 106% (CBO, January 2025).",
                    "move": "evidence that gradual stabilization plans repeatedly failed in Congress while debt and interest costs compounded unabated.",
                },
                {
                    "key": "strict-balanced-budget",
                    "label": "Strict balanced-budget discipline",
                    "hover_label": "Balanced budget",
                    "hover_text": "Require balanced federal budgets (except declared war/emergency) and pay down the national debt.",
                    "reasons": [
                        "persistent deficits shift today's consumption bills onto future taxpayers who never voted for them",
                        "soaring federal interest payments buy zero public services while crowding out defense, infrastructure, and private borrowing",
                        "without a hard balanced-budget rule, elected officials will always borrow rather than make honest trade-offs.",
                    ],
                    "statistic": "Gross federal debt passed $36 trillion in November 2024 (US Department of the Treasury, Fiscal Data, 2024), with net interest outlays now exceeding annual defense or Medicare spending baselines.",
                    "move": "evidence that rigid balanced-budget rules deepened recessions by forcing tax hikes and spending cuts precisely when private demand collapsed.",
                },
            ],
        },
    },

    # 2) xpo0032 -> Refocus on Mental Health Care & Crisis Response (NO successor; drug enforcement lives in xpo0118)
    "xpo0032": {
        "update_parent": {
            "name": "Mental Health Care & Crisis Response",
            "widget": "triangle",
            "archetype": "simplex",
            "question": "How the government and communities should deliver mental health care and respond to severe psychiatric crises.",
            "hovertip_issue": "How the government and communities should deliver mental health care and respond to severe psychiatric crises.",
            "poles_spec": [
                {
                    "key": "public-community-care",
                    "label": "Expand public & community mental health care",
                    "hover_label": "Public & community care",
                    "hover_text": "Invest heavily in voluntary community clinics, 988 mobile crisis teams, supportive housing, and mental-health workforce expansion.",
                    "reasons": [
                        "nearly half of adults with mental illness go untreated largely because of cost and provider shortages, so scaling public clinics and mobile crisis teams saves lives and reduces ER and jail overload",
                        "voluntary community care paired with supportive housing treats mental illness as a health condition rather than criminalizing people in crisis",
                        "non-police crisis responders de-escalate psychiatric emergencies more safely and connect people to lasting care.",
                    ],
                    "statistic": "54.6 million US adults (20.6%) experienced any mental illness in 2025 — including 18.2 million with serious mental illness — and 26.9 million (49.3%) received no mental health treatment, with 61.4% citing cost as a barrier (SAMHSA, 2025 NSDUH, July 2026).",
                    "move": "evidence that well-funded voluntary community clinics still failed to reach severely psychotic individuals living untreated on the streets.",
                },
                {
                    "key": "insurance-parity-hybrid",
                    "label": "Insurance parity & public–private network",
                    "hover_label": "Insurance parity hybrid",
                    "hover_text": "Enforce mental-health insurance parity, expand telehealth and private provider capacity, and reserve public funding for safety-net gaps.",
                    "reasons": [
                        "strictly enforcing parity laws and higher reimbursement rates brings private therapists and psychiatrists into insurance networks without building a monolithic government system",
                        "telehealth, interstate licensing compacts, and employer-integrated care expand access rapidly for working families",
                        "public dollars should target severe, uninsured, and rural gaps while private insurers cover routine behavioral care.",
                    ],
                    "statistic": "In SAMHSA's 2025 NSDUH (July 2026), 27.8 million of 54.6 million US adults with mental illness received care (50.9%), while among untreated adults 40.3% reported inadequate insurance coverage and 39% lacked coverage altogether.",
                    "move": "evidence that commercial parity enforcement could not overcome severe psychiatrist shortages or serve people with chronic psychotic disorders who cannot hold jobs or insurance.",
                },
                {
                    "key": "private-family-and-involuntary-care",
                    "label": "Family-led care & stronger civil-commitment authority",
                    "hover_label": "Family & civil commitment",
                    "hover_text": "Prioritize family and community support alongside expanded inpatient psychiatric beds and clearer civil-commitment standards for severe crisis.",
                    "reasons": [
                        "leaving severely psychotic people who lack insight into their illness untreated on the street is abandonment, not compassion — states need workable inpatient beds and assisted-outpatient treatment",
                        "families and local communities know a loved one's deterioration earliest and need clearer legal pathways to secure crisis care before tragedy strikes",
                        "restoring public order and safe psychiatric facilities protects both gravely disabled patients and surrounding neighborhoods.",
                    ],
                    "statistic": "18.2 million US adults (6.9%) experienced serious mental illness in 2025, and 5.6 million of them (31.0%) received neither mental health treatment nor other support services — up from 29.2% in 2024 (SAMHSA, 2025 NSDUH, July 2026).",
                    "move": "evidence that expanding involuntary psychiatric commitment led to widespread rights abuses, institutional neglect, or worse long-term recovery than voluntary housing-first models.",
                },
            ],
        },
        "new_successor": None,
    },

    # 3) xpo0054 -> Ballot Method (RCV vs. Plurality/Runoff) + xpo0113 Primary Election Openness
    "xpo0054": {
        "update_parent": {
            "name": "Ballot Method (RCV vs. Plurality/Runoff)",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How general-election ballots should count votes — ranked-choice voting, majority runoffs, or single-choice plurality.",
            "hovertip_issue": "How general-election ballots should count votes — ranked-choice voting, majority runoffs, or single-choice plurality.",
            "poles_spec": [
                {
                    "keep_from": ("xpo0054", "reform-the-ballot"),
                    "key": "ranked-choice-voting",
                    "label": "Ranked-choice voting (RCV)",
                    "hover_label": "Ranked-choice voting",
                    "hover_text": "Let voters rank candidates in order of preference so winners earn broad majority support without spoiler effects.",
                    "reasons": [
                        "ranked-choice voting lets voters support their true first choice without fearing spoiler dynamics or wasting their ballot",
                        "requiring a majority across ranked preferences rewards candidates who build broader coalitions instead of winning with a small fractured plurality",
                        "instant runoffs achieve majority legitimacy in a single high-turnout election without the expense and drop-off of separate runoff dates.",
                    ],
                },
                {
                    "keep_from": ("xpo0054", "modest-reforms"),
                    "key": "two-round-majority-runoff",
                    "label": "Two-round runoff / modest ballot fixes",
                    "hover_label": "Runoff / modest fixes",
                    "hover_text": "Keep familiar single-choice ballots while using majority runoffs or practical administration upgrades where needed.",
                    "reasons": [
                        "familiar choose-one ballots preserve high public trust and simple counting while a top-two runoff guarantees a true majority when no one crosses 50%",
                        "targeted fixes — faster transparent counts, clean ballot access, and clear runoff thresholds — solve real distortions without complex ranking algorithms.",
                    ],
                },
                {
                    "keep_from": ("xpo0054", "keep-the-current-system"),
                    "key": "keep-plurality-voting",
                    "label": "Keep single-choice plurality",
                    "hover_label": "Single-choice plurality",
                    "hover_text": "Retain traditional choose-one plurality voting for clarity, speed, low error rates, and accountable single winners.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0113",
            "name": "Primary Election Openness",
            "glyph": "🗳️",
            "glyphLabel": "Primary elections",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "Who should be allowed to vote in party or qualifying primary elections — all voters on one ballot, unaffiliated/open access, or party members only?",
            "hovertip_issue": "Who should be allowed to vote in party or qualifying primary elections — all voters on one ballot, unaffiliated/open access, or party members only?",
            "poles_spec": [
                {
                    "key": "all-comers-nonpartisan-primaries",
                    "label": "All-comers / nonpartisan open primaries",
                    "hover_label": "All-comers primaries",
                    "hover_text": "Put every candidate on one single primary ballot open to all voters (top-two or top-four), ending taxpayer-funded party gates.",
                    "reasons": [
                        "in safe districts the primary is the decisive election, and taxpayers should not fund elections that lock out millions of independent voters",
                        "single-ballot top-two or top-four primaries force candidates to appeal beyond narrow ideological bases to the whole electorate",
                        "every registered voter deserves an equal voice in choosing who advances to the general election regardless of party registration.",
                    ],
                    "statistic": "Five states (Alaska, California, Louisiana, Nebraska, and Washington) currently use multi-party or nonpartisan single-ballot primaries, alongside 15 open-primary states where any voter may participate without party affiliation (National Conference of State Legislatures, May 2026).",
                    "move": "evidence that all-comers primaries failed to moderate polarization or routinely locked an entire major party out of the general-election ballot.",
                },
                {
                    "key": "open-to-unaffiliated-or-semi-open",
                    "label": "Open to unaffiliated / semi-open primaries",
                    "hover_label": "Semi-open / unaffiliated",
                    "hover_text": "Let independent voters choose one party's primary ballot while keeping registered party members in their own party's primary.",
                    "reasons": [
                        "opening primaries to unaffiliated voters includes independents in decisive contests while preventing organized cross-party raiding by rival partisans",
                        "semi-open rules balance political parties' associational identity with broader voter turnout and representation.",
                    ],
                    "statistic": "Eight states run primaries open to unaffiliated voters and nine more run partially closed primaries where parties may admit independents — together with five partially open states, 22 states use hybrid access rules (National Conference of State Legislatures, May 2026).",
                    "move": "evidence that semi-open rules either still suppressed independent participation or still permitted strategic party raiding.",
                },
                {
                    "key": "closed-party-primaries",
                    "label": "Closed party primaries",
                    "hover_label": "Closed primaries",
                    "hover_text": "Restrict each party's primary to registered members of that party so nominees genuinely represent their coalition.",
                    "reasons": [
                        "political parties are voluntary associations with a First Amendment right to let their own members choose their standard-bearers",
                        "closed primaries prevent strategic crossover voting by opponents trying to nominate a weak rival candidate",
                        "clear party nominees give general-election voters distinct, accountable platforms instead of blurred labels.",
                    ],
                    "statistic": "Eight states — including New York, Pennsylvania, Florida, and New Jersey — conduct closed primaries limited to registered party members, and nine additional states allow parties to keep primaries closed (National Conference of State Legislatures, May 2026).",
                    "move": "evidence that closed primaries systematically produced unrepresentative nominees rejected by majorities of general-election voters in uncompetitive districts.",
                },
            ],
        },
    },

    # 4) xpo0056 -> Washington, D.C. Status + xpo0114 Puerto Rico & U.S. Territories Status
    "xpo0056": {
        "update_parent": {
            "name": "Washington, D.C. Status",
            "widget": "triangle",
            "archetype": "simplex",
            "question": "How Washington, D.C. should be governed and represented — statehood, retrocession to Maryland, or federal district status.",
            "hovertip_issue": "How Washington, D.C. should be governed and represented — statehood, retrocession to Maryland, or federal district status.",
            "poles_spec": [
                {
                    "key": "dc-statehood",
                    "label": "D.C. statehood",
                    "hover_label": "D.C. statehood",
                    "hover_text": "Admit residential Washington, D.C. as the 51st state (retaining a small federal enclave) with full House and Senate representation.",
                    "reasons": [
                        "roughly 700,000 US citizens in Washington, D.C. pay full federal taxes and serve in the military without a single voting member of Congress",
                        "D.C. has a larger population than Wyoming or Vermont and voted overwhelmingly for statehood in its own referendum",
                        "shrinking the constitutional federal seat to the Capitol/Mall enclave lets Congress admit residential D.C. as a state while honoring Article I, Section 8.",
                    ],
                    "statistic": "Washington, D.C. has roughly 694,000 to 702,000 residents — more than Wyoming (~589,000) or Vermont (~645,000) — yet has zero voting representation in Congress (US Census Bureau, Vintage 2025).",
                    "move": "evidence that shrinking the federal district constitutionally requires an amendment rather than ordinary legislation, or that D.C. residents preferred retrocession.",
                },
                {
                    "key": "dc-retrocession-to-maryland",
                    "label": "Retrocession to Maryland",
                    "hover_label": "Retrocession to Maryland",
                    "hover_text": "Return residential D.C. neighborhoods to Maryland (as Alexandria was returned to Virginia in 1846) so residents gain voting representation without creating a city-state.",
                    "reasons": [
                        "returning residential D.C. to Maryland immediately gives residents full House and Senate representation on the exact precedent of the 1846 Virginia retrocession",
                        "retrocession solves taxation without representation without altering Senate balance by turning a single urban municipality into a state",
                        "the framers designed the capital district not to become a standalone state exerting leverage over the federal seat.",
                    ],
                    "statistic": "In 1846, Congress returned the portion of the District of Columbia south of the Potomac (Alexandria) to Virginia by statute — establishing historical precedent for resolving D.C. residents' representation via retrocession to Maryland (Congressional Research Service).",
                    "move": "evidence that neither Maryland nor D.C. voters would ever consent to retrocession, leaving statehood or enhanced home rule the only democratic options.",
                },
                {
                    "key": "keep-federal-district",
                    "label": "Keep federal district status",
                    "hover_label": "Federal district status",
                    "hover_text": "Preserve Washington, D.C. as a neutral federal district under Congress's Article I authority (with or without expanded home rule).",
                    "reasons": [
                        "the Constitution deliberately placed the national capital under federal jurisdiction so no single state could control or coerce the seat of government",
                        "D.C. already votes for president under the Twenty-Third Amendment and enjoys unique economic benefits as the nation's federal capital",
                        "changing the capital's constitutional status should require a full constitutional amendment rather than a partisan statutory workaround.",
                    ],
                    "statistic": "Article I, Section 8, Clause 17 of the Constitution grants Congress exclusive legislative authority over the federal seat of government, and the Twenty-Third Amendment (1961) granted D.C. three presidential electoral votes without congressional voting seats.",
                    "move": "evidence that maintaining federal district status routinely allowed Congress to override local D.C. self-governance in ways that violated basic democratic consent.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0114",
            "name": "Puerto Rico & U.S. Territories Status",
            "glyph": "🏝️",
            "glyphLabel": "Puerto Rico & territories",
            "widget": "triangle",
            "archetype": "simplex",
            "question": "What political status Puerto Rico and U.S. territories should pursue — statehood, sovereign free association / independence, or current territorial status.",
            "hovertip_issue": "What political status Puerto Rico and U.S. territories should pursue — statehood, sovereign free association / independence, or current territorial status.",
            "poles_spec": [
                {
                    "key": "territorial-statehood",
                    "label": "Statehood (by territorial self-determination)",
                    "hover_label": "Statehood",
                    "hover_text": "Grant full statehood when a territory's voters choose it in a binding, federally authorized plebiscite.",
                    "reasons": [
                        "over 3.2 million US citizens in Puerto Rico — more than 20 states — lack voting representation in Congress and cannot vote for president",
                        "binding self-determination should honor statehood if a clear majority of territorial voters choose equal standing in the Union",
                        "statehood brings equal federal program funding, constitutional certainty, and full democratic citizenship.",
                    ],
                    "statistic": "Puerto Rico has roughly 3.20 million US citizens — more than 20 US states (US Census Bureau, Vintage 2025) — and statehood won 58.61% of valid votes (620,782 votes) in Puerto Rico's November 2024 status plebiscite (Puerto Rico State Elections Commission, January 2025).",
                    "move": "a federally authorized, all-options vote in Puerto Rico or another territory clearly rejecting statehood.",
                },
                {
                    "keep_from": ("xpo0056", "free-association"),
                    "key": "free-association-or-independence",
                    "label": "Sovereign free association / independence",
                    "hover_label": "Free association / independence",
                    "hover_text": "Negotiate sovereign free association or full independence to respect distinct national, linguistic, and cultural identity.",
                },
                {
                    "keep_from": ("xpo0056", "keep-current-status"),
                    "key": "keep-territorial-status",
                    "label": "Keep current territorial / commonwealth status",
                    "hover_label": "Current territorial status",
                    "hover_text": "Maintain existing territorial autonomy, tax treatment, and US citizenship unless an unambiguous all-options mandate supports change.",
                },
            ],
        },
    },

    # 5) xpo0066 -> Contraception Access + xpo0115 IVF & Fertility Treatments
    "xpo0066": {
        "update_parent": {
            "name": "Contraception Access",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How broadly contraception should be legally protected, covered, or subject to conscience exemptions.",
            "hovertip_issue": "How broadly contraception should be legally protected, covered, or subject to conscience exemptions.",
            "poles_spec": [
                {
                    "keep_from": ("xpo0066", "guaranteed-access"),
                    "key": "guaranteed-access",
                    "label": "Guaranteed access & coverage",
                    "hover_label": "Guaranteed access",
                    "hover_text": "Guarantee legal access and insurance coverage for all FDA-approved contraception without employer or insurer vetoes.",
                    "reasons": [
                        "contraception is routine preventive medicine whose access should not depend on an employer's or insurer's theology",
                        "contraception is the most effective abortion-prevention measure that exists, reducing unintended pregnancies dramatically",
                        "people who cannot reliably plan pregnancy cannot plan education, work, or family stability.",
                    ],
                },
                {
                    "keep_from": ("xpo0066", "protected-with-conscience-carve-outs"),
                    "key": "protected-with-conscience-carve-outs",
                    "label": "Protected, with conscience carve-outs",
                    "hover_label": "Protected + conscience",
                    "hover_text": "Protect patients' legal access to contraception while granting narrow religious/conscience exemptions with referral safeguards.",
                },
                {
                    "key": "no-coverage-mandate-or-limits",
                    "label": "No public mandate / state-level limits",
                    "hover_label": "No mandate / limits",
                    "hover_text": "Reject federal contraception-coverage mandates and allow states or religious institutions to restrict methods they view as morally contested.",
                    "reasons": [
                        "there is no constitutional duty to compel objecting religious employers or taxpayers to subsidize contraceptive methods that conflict with their moral convictions",
                        "legal protections should preserve clear distinctions between standard barrier/hormonal contraception and emergency methods some citizens view as post-fertilization.",
                    ],
                    "statistic": "Sixteen states expressly permit healthcare providers or institutions to refuse contraception services on religious or moral grounds (Guttmacher Institute), and the Supreme Court upheld federal ACA religious employer exemptions in Burwell v. Hobby Lobby (2014) and Little Sisters of the Poor (2020).",
                    "move": "evidence that removing coverage mandates or widening refusal exemptions cut off ordinary contraception access for whole communities.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0115",
            "name": "IVF & Fertility Treatments",
            "glyph": "🧬",
            "glyphLabel": "IVF & fertility",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How in vitro fertilization (IVF) and embryo practices should be protected, regulated, or restricted.",
            "hovertip_issue": "How in vitro fertilization (IVF) and embryo practices should be protected, regulated, or restricted.",
            "poles_spec": [
                {
                    "key": "protect-and-expand-ivf",
                    "label": "Protect & expand IVF access",
                    "hover_label": "Protect & expand IVF",
                    "hover_text": "Guarantee full legal protection and broader insurance coverage for IVF and standard fertility medicine.",
                    "reasons": [
                        "IVF is safe, well-established fertility medicine that helps hundreds of thousands of families build wanted children",
                        "personhood statutes that treat frozen embryos as legal persons threaten standard fertility care and force clinics to shut down",
                        "expanding insurance coverage makes fertility treatment accessible to working families rather than only the wealthy.",
                    ],
                    "statistic": "Assisted reproductive technology clinics reported 100,158 US live-born infants from IVF cycles in 2024 — a record high representing over 2.5% of US births (Society for Assisted Reproductive Technology, March 2026).",
                    "move": "evidence that unregulated commercial IVF practices caused serious genetic, storage, or medical-safety harms requiring stricter statutory limits.",
                },
                {
                    "key": "protect-ivf-with-embryo-standards",
                    "label": "Protect IVF with ethical embryo standards",
                    "hover_label": "IVF + ethical standards",
                    "hover_text": "Keep IVF legal and accessible while adopting European-style limits on surplus embryo creation, genetic screening, and clinic accountability.",
                    "reasons": [
                        "society can support infertile families using IVF while setting reasonable ethical guardrails on embryo creation, storage, and disposition",
                        "several European democracies regulate IVF embryo counts and non-medical genetic selection without banning fertility care",
                        "clear clinic liability and safety standards protect families against catastrophic lab errors without threatening routine IVF.",
                    ],
                    "statistic": "In national polling, majorities support legal IVF access while 43% of US adults say destroying frozen IVF embryos is morally wrong (Gallup, May 2024) — reflecting broad public interest in ethical guardrails alongside access.",
                    "move": "evidence that European-style embryo limits significantly lowered live-birth success rates or raised costs enough to price out infertile couples.",
                },
                {
                    "keep_from": ("xpo0066", "restricted-or-unprotected"),
                    "key": "restrict-embryo-destruction-ivf",
                    "label": "Restrict IVF / protect human embryos",
                    "hover_label": "Protect embryos / restrict IVF",
                    "hover_text": "Restrict IVF practices that create, freeze, select, or destroy surplus human embryos, recognizing human embryos as deserving legal protection.",
                    "reasons": [
                        "human embryos created in IVF possess distinct human moral status, so routine creation, indefinite freezing, and destruction of surplus embryos raises grave ethical objections",
                        "states have legitimate authority to protect embryonic human life and favor restorative fertility medicine over commercial embryo selection",
                        "public money should not be compelled toward procedures many citizens regard as destroying human life.",
                    ],
                },
            ],
        },
    },

    # 6) xpo0068 -> Adult LGBTQ+ Civil Rights + xpo0116 Gender Identity in Sports, Schools & Youth Medicine
    "xpo0068": {
        "update_parent": {
            "name": "Adult LGBTQ+ Civil Rights & Non-Discrimination",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How federal and state law should protect adult LGBTQ+ people from discrimination in employment, housing, and public accommodations.",
            "hovertip_issue": "How federal and state law should protect adult LGBTQ+ people from discrimination in employment, housing, and public accommodations.",
            "poles_spec": [
                {
                    "keep_from": ("xpo0068", "full-equality-and-protection"),
                    "key": "explicit-federal-nondiscrimination",
                    "label": "Explicit federal & state nondiscrimination protections",
                    "hover_label": "Explicit protections",
                    "hover_text": "Enact explicit statutory protections (such as the Equality Act) banning sexual-orientation and gender-identity discrimination across jobs, housing, and public spaces.",
                },
                {
                    "key": "nondiscrimination-with-religious-exemptions",
                    "label": "Nondiscrimination with religious-freedom exemptions",
                    "hover_label": "Balanced exemptions",
                    "hover_text": "Protect adult LGBTQ+ citizens in jobs and housing while carving out clear exemptions for churches, religious schools, and expressive conscience.",
                    "reasons": [
                        "bipartisan frameworks like 'Fairness for All' secure enforceable workplace and housing protections for LGBTQ+ adults while safeguarding religious institutions and expressive speech",
                        "pluralistic democracies work best when civil-rights statutes protect both equal public participation and sincere religious liberty.",
                    ],
                    "statistic": "68% of Americans support nondiscrimination laws protecting LGBTQ+ people in jobs, housing, and public accommodations (PRRI, November 2026), while 60% also say business owners should not be compelled to provide expressive services conflicting with religious beliefs (Pew Research Center, June 2023).",
                    "move": "evidence that religious-freedom carve-outs expanded in practice into broad denials of ordinary housing, employment, or commercial services.",
                },
                {
                    "key": "state-local-or-freedom-of-association",
                    "label": "Leave to states & freedom of association",
                    "hover_label": "States & free association",
                    "hover_text": "Avoid adding new federal protected classes; rely on existing general laws, state choices, and private freedom of association.",
                    "reasons": [
                        "adding broad federal protected categories invites endless litigation against private employers, landlords, and faith-based charities",
                        "states and local communities should decide public-accommodation rules beyond the constitutional baseline of equal citizenship under existing law.",
                    ],
                    "statistic": "Under Bostock v. Clayton County (2020), Title VII covers workplace firing nationwide, yet states remain divided on broader public-accommodation and housing statutes, with roughly half enacting explicit statewide sexual-orientation and gender-identity protections (MAP, 2026).",
                    "move": "evidence that lacking explicit statutory protections left LGBTQ+ adults routinely denied basic housing, credit, or employment across large parts of the country.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0116",
            "name": "Gender Identity in Sports, Schools & Youth Medicine",
            "glyph": "⚖️",
            "glyphLabel": "Youth gender & sports",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How schools, sports bodies, and states should govern gender identity in youth athletics, school policies, and pediatric medical transition.",
            "hovertip_issue": "How schools, sports bodies, and states should govern gender identity in youth athletics, school policies, and pediatric medical transition.",
            "poles_spec": [
                {
                    "key": "affirm-access-and-inclusion",
                    "label": "Affirm trans youth care, school & sports inclusion",
                    "hover_label": "Affirm inclusion & care",
                    "hover_text": "Protect families' and doctors' access to gender-affirming youth care and allow transgender students to participate in school life and sports consistent with their gender identity.",
                    "reasons": [
                        "medical decisions for transgender youth belong to parents, patients, and licensed clinicians following major medical guidelines — not state legislators",
                        "inclusive school policies and sports participation reduce bullying, isolation, and severe mental-health distress among transgender youth",
                        "blanket state bans override parental rights and deny individualized care where doctors judge it medically necessary.",
                    ],
                    "statistic": "9.0% of US adults identified as LGBTQ+ in 2025 — including 23% of adults ages 18–29 (Gallup, February 2026) — and major US medical associations oppose blanket legislative bans on individualized pediatric gender care.",
                    "move": "rigorous long-term clinical evidence showing that standard pediatric transition protocols carried high regret or net medical harm outweighing mental-health benefits.",
                },
                {
                    "keep_from": ("xpo0068", "equal-treatment-limited-mandates"),
                    "key": "cautious-case-by-case-standards",
                    "label": "Cautious, case-by-case clinical & athletic standards",
                    "hover_label": "Case-by-case caution",
                    "hover_text": "Follow cautious European-style clinical oversight for youth medicine, parental notification in schools, and sport-by-sport fairness rules.",
                    "reasons": [
                        "fast-moving pediatric gender medicine calls for rigorous clinical trials, psychological assessment, and parental involvement rather than either blanket bans or uncritical affirmation",
                        "athletic governing bodies should set sport-by-sport eligibility standards that balance fair competition in female categories with respectful inclusion",
                        "blanket political mandates from either side freeze contested science into rigid law.",
                    ],
                },
                {
                    "keep_from": ("xpo0068", "restrictions"),
                    "key": "birth-sex-sports-and-youth-care-limits",
                    "label": "Birth-sex sports & restrict youth medical transition",
                    "hover_label": "Birth-sex & youth limits",
                    "hover_text": "Maintain biological-sex categories in female sports, protect parental rights in schools, and restrict medical transition procedures for minors.",
                },
            ],
        },
    },

    # 7) xpo0069 -> Free Exercise & Conscience Exemptions + xpo0117 Church–State Separation & Public Funding
    "xpo0069": {
        "update_parent": {
            "name": "Free Exercise & Conscience Exemptions",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How broadly religious and conscience exemptions should protect individuals and organizations from general laws.",
            "hovertip_issue": "How broadly religious and conscience exemptions should protect individuals and organizations from general laws.",
            "poles_spec": [
                {
                    "keep_from": ("xpo0069", "freedom-to-worship-act"),
                    "key": "broad-free-exercise-exemptions",
                    "label": "Broad free exercise & conscience exemptions",
                    "hover_label": "Broad exemptions",
                    "hover_text": "Protect believers' right to live and work by their convictions — requiring strict scrutiny whenever government burdens religious exercise.",
                },
                {
                    "keep_from": ("xpo0069", "accommodation-in-a-neutral-square"),
                    "key": "balanced-neutral-accommodations",
                    "label": "Balanced accommodations under neutral law",
                    "hover_label": "Balanced accommodations",
                    "hover_text": "Enforce neutral general laws with reasonable workplace and conscience accommodations that avoid imposing undue hardship on third parties.",
                },
                {
                    "key": "uniform-civil-law-no-special-exemptions",
                    "label": "Uniform civil law (minimal religious exemptions)",
                    "hover_label": "Uniform civil law",
                    "hover_text": "Apply general civil-rights, health, and labor laws uniformly to everyone so religious beliefs cannot override others' legal rights.",
                    "reasons": [
                        "religious freedom protects worship and belief, but should not grant a license to deny third parties equal service, healthcare, or civil rights under general law",
                        "granting special opt-outs only for religious claims privileges believers over secular citizens governed by the same statutes",
                        "uniform enforcement of neutral laws keeps a diverse democracy from fracturing into conflicting personal legal codes.",
                    ],
                    "statistic": "In Employment Division v. Smith (494 U.S. 872, 1990), the Supreme Court held that neutral, generally applicable laws do not violate the Free Exercise Clause — a uniform-law baseline that 30 states have since modified through state RFRAs while 20 states have not.",
                    "move": "evidence that applying neutral general laws without exemptions routinely targeted minority faiths or coerced believers on core religious practices with no third-party harm.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0117",
            "name": "Church–State Separation & Public Funding",
            "glyph": "🏛️",
            "glyphLabel": "Church & state",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How strictly government should separate church and state regarding public funding, religious schools, and public symbols.",
            "hovertip_issue": "How strictly government should separate church and state regarding public funding, religious schools, and public symbols.",
            "poles_spec": [
                {
                    "keep_from": ("xpo0069", "strict-separation"),
                    "key": "strict-church-state-separation",
                    "label": "Strict church–state separation",
                    "hover_label": "Strict separation",
                    "hover_text": "Bar taxpayer funding of religious schools and keep government neutral and secular in public institutions and symbols.",
                },
                {
                    "key": "equal-access-neutral-funding",
                    "label": "Equal access to neutral public programs",
                    "hover_label": "Equal neutral access",
                    "hover_text": "Exclude government endorsement of faith, but allow religious schools and charities to participate equally in neutral public benefit programs.",
                    "reasons": [
                        "barring religious schools or charities from generally available public grants or vouchers penalizes citizens solely for their religious identity",
                        "true neutrality means government neither establishes a faith nor discriminates against religious participants in open social or educational programs",
                        "faith-based charities and schools deliver vital community services alongside secular peers when judged on neutral performance criteria.",
                    ],
                    "statistic": "In Carson v. Makin (596 U.S. 767, 2022) and Trinity Lutheran v. Comer (2017), the Supreme Court ruled that once a state offers a generally available public benefit or tuition program, excluding participants solely because they are religious violates the Free Exercise Clause.",
                    "move": "evidence that neutral funding programs systematically funneled public tax dollars into coercive proselytizing or hollowed out secular public schools.",
                },
                {
                    "key": "public-recognition-religious-heritage",
                    "label": "Public recognition of religious heritage",
                    "hover_label": "Religious heritage",
                    "hover_text": "Welcome traditional religious expression, chaplaincies, and heritage symbols in civic life alongside full freedom for all faiths.",
                    "reasons": [
                        "American constitutional history embraced public prayer, religious heritage, and moral formation while forbidding a coercive national church",
                        "stripping every trace of religious heritage from schools and civic squares treats secularism as an official state orthodoxy rather than genuine neutrality",
                        "civic communities can honor historic faith traditions publicly while guaranteeing full religious liberty for minorities and non-believers.",
                    ],
                    "statistic": "In Kennedy v. Bremerton School District (597 U.S. 507, 2022), the Supreme Court retired the Lemon test in favor of historical practices and understandings — while Pew polling (May 2026) found 79% of Americans still oppose houses of worship endorsing political candidates.",
                    "move": "evidence that welcoming religious symbols or prayer in public schools systematically coerced minority-faith or non-religious students.",
                },
            ],
        },
    },

    # 8) xpo0074 -> Cannabis Legalization & Regulation + xpo0118 Opioids & Hard-Drug Policy
    "xpo0074": {
        "update_parent": {
            "name": "Cannabis Legalization & Regulation",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How cannabis should be governed — full legal adult-use regulation, medical/decriminalized access, or continued prohibition.",
            "hovertip_issue": "How cannabis should be governed — full legal adult-use regulation, medical/decriminalized access, or continued prohibition.",
            "poles_spec": [
                {
                    "key": "legalize-and-regulate-cannabis",
                    "label": "Legalize & regulate adult-use cannabis",
                    "hover_label": "Legalize adult use",
                    "hover_text": "End federal prohibition and regulate adult-use cannabis with age limits, testing, and taxation like alcohol.",
                    "reasons": [
                        "regulating cannabis for adults removes sales from illicit markets, ensures potency testing and age checks, and raises public tax revenue",
                        "criminalizing marijuana disproportionately burdens ordinary adults and wastes policing resources on a substance less lethal than alcohol or tobacco",
                        "federal descheduling aligns national law with the majority of states and Americans who already back legal adult access.",
                    ],
                    "statistic": "24 states and Washington, D.C. — home to 53% of Americans — have legalized recreational cannabis, and 55% of US adults favor legal medical and recreational use (Pew Research Center, May 2026).",
                    "move": "evidence that regulated adult-use legalization substantially increased youth addiction, traffic fatalities, or severe psychiatric emergencies beyond prohibition baselines.",
                },
                {
                    "key": "medical-and-decriminalized-cannabis",
                    "label": "Medical use & decriminalization only",
                    "hover_label": "Medical & decrim",
                    "hover_text": "Allow supervised medical cannabis and replace possession arrests with civil fines, without commercial recreational storefronts.",
                    "reasons": [
                        "patients with chronic pain, epilepsy, or chemotherapy nausea deserve legal medical cannabis without unleashing high-potency commercial marketing",
                        "decriminalizing personal possession ends life-altering criminal records while keeping commercial promotion and youth normalization in check",
                        "a medical-and-decrim middle path honors compassionate access while limiting commercialization.",
                    ],
                    "statistic": "Another 24 states permit medical cannabis without recreational legalization, and 33% of US adults favor legal medical marijuana only — bringing total support for at least medical access to 88% (Pew Research Center, May 2026).",
                    "move": "evidence that keeping retail sales illegal under decriminalization left a large unregulated illicit cannabis market operating with contaminated products.",
                },
                {
                    "key": "keep-cannabis-prohibited",
                    "label": "Keep cannabis prohibited",
                    "hover_label": "Keep prohibited",
                    "hover_text": "Maintain legal prohibition on recreational cannabis to deter youth use, high-potency dependency, and impaired driving.",
                    "reasons": [
                        "modern high-THC concentrates carry real risks of cannabis use disorder, adolescent brain harm, and impaired driving that commercial legalization normalizes",
                        "legal prohibition signals public disapproval and helps keep potent intoxicants out of schools and workplaces",
                        "commercial cannabis industries follow tobacco's playbook by profiting most from heavy daily users.",
                    ],
                    "statistic": "Only two states (Idaho and Kansas) prohibit both recreational and medical cannabis, and 11% of US adults say marijuana should not be legal in any form (Pew Research Center, May 2026) — a minority stance anchored in public-health caution over rising high-potency THC.",
                    "move": "evidence from long-term legal-state cohorts showing regulated cannabis caused no lasting rise in youth heavy use, dependency, or impaired-driving fatalities.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0118",
            "name": "Opioids & Hard-Drug Policy",
            "glyph": "💊",
            "glyphLabel": "Opioids & hard drugs",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How the US should respond to fentanyl, opioids, and hard drugs — harm reduction and treatment, decriminalize use while fighting trafficking, or hard criminal enforcement.",
            "hovertip_issue": "How the US should respond to fentanyl, opioids, and hard drugs — harm reduction and treatment, decriminalize use while fighting trafficking, or hard criminal enforcement.",
            "poles_spec": [
                {
                    "keep_from": ("xpo0074", "legalize-treat-as-health"),
                    "key": "harm-reduction-and-treatment",
                    "label": "Public-health treatment & harm reduction",
                    "hover_label": "Treatment & harm reduction",
                    "hover_text": "Treat addiction primarily as a medical condition with expanded MOUD, naloxone, safe-supply/harm-reduction tools, and voluntary care.",
                },
                {
                    "keep_from": ("xpo0074", "decriminalize-use-fight-supply"),
                    "key": "decriminalize-use-fight-supply",
                    "label": "Divert users to care, target traffickers",
                    "hover_label": "Divert users, fight supply",
                    "hover_text": "Avoid criminal records for personal possession through treatment diversion while prosecuting fentanyl traffickers and cartels aggressively.",
                },
                {
                    "keep_from": ("xpo0074", "keep-criminal-enforce-hard"),
                    "key": "keep-criminal-enforce-hard",
                    "label": "Keep criminal & enforce hard",
                    "hover_label": "Criminal enforcement",
                    "hover_text": "Maintain criminal penalties for hard-drug possession and dealing, pair court-mandated treatment with strong border/street interdiction, and protect public order.",
                },
            ],
        },
    },

    # 9) xpo0083 -> Public College Tuition & Funding + xpo0119 Student Debt Cancellation & Repayment
    "xpo0083": {
        "update_parent": {
            "name": "Public College Tuition & Funding",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "Who should pay for public higher education and how college tuition costs should be governed.",
            "hovertip_issue": "Who should pay for public higher education and how college tuition costs should be governed.",
            "poles_spec": [
                {
                    "key": "tuition-free-public-college",
                    "label": "Tuition-free public college & trade school",
                    "hover_label": "Tuition-free public college",
                    "hover_text": "Fund public universities, community colleges, and vocational programs as a tuition-free public good.",
                    "reasons": [
                        "a post-secondary credential has become a baseline job requirement while tuition tripled, locking working-class students out of mobility",
                        "public universities were once near-free in America and remain tuition-free across many peer economies",
                        "treating public college and trade training like public K–12 stops forcing young adults to mortgage their futures just to enter the workforce.",
                    ],
                    "statistic": "42.8 million Americans held $1.75 trillion in federal student loans at the end of FY2026 (averaging $40,834 per borrower; US Department of Education, December 2026) — a debt burden driven by decades of rising public tuition and declining per-student state appropriations.",
                    "move": "evidence that tuition-free public college primarily subsidized upper-income families while causing campus crowding or declining completion rates.",
                },
                {
                    "key": "targeted-aid-and-cost-discipline",
                    "label": "Targeted aid & tuition cost discipline",
                    "hover_label": "Targeted aid & discipline",
                    "hover_text": "Expand Pell grants and community-college support for low-income students while tying federal dollars to completion and price limits.",
                    "reasons": [
                        "focusing public subsidies on low- and middle-income students avoids taxing non-graduates to pay tuition for affluent families",
                        "tying federal aid to institutional price caps, graduation outcomes, and earnings accountability curbs administrative bloat without writing blank checks",
                        "investing equally in community colleges, apprenticeships, and trades widens opportunity beyond four-year degrees.",
                    ],
                    "statistic": "More than half of all federal borrowers — 23.2 million (51.6%) — owe less than $20,000, holding just 11.6% of total federal student debt (US Department of Education, Federal Student Aid, December 2026), supporting targeted aid rather than universal free tuition.",
                    "move": "evidence that targeted grants and federal price-accountability rules repeatedly failed to halt tuition inflation.",
                },
                {
                    "key": "market-priced-higher-ed",
                    "label": "Market-priced tuition & less federal subsidy",
                    "hover_label": "Market-priced tuition",
                    "hover_text": "Scale back open-ended federal higher-ed subsidies so price signals discipline universities and students weigh real return on investment.",
                    "reasons": [
                        "easy federal loan limits and subsidies let universities hike tuition and administrative overhead far faster than inflation",
                        "students who capture a substantial lifetime earnings premium from a degree should bear its cost rather than shifting tuition onto non-college taxpayers",
                        "transparent pricing and market competition encourage shorter, lower-cost degrees and alternative credentials.",
                    ],
                    "statistic": "Graduate degree holders earn a 119% lifetime earnings premium over high school graduates (Georgetown University Center on Education and the Workforce, 2025), yet graduate borrowers account for 46% of total federal loan volume entering repayment (Education Data Initiative, November 2025).",
                    "move": "evidence that cutting federal higher-ed subsidies priced talented low-income students out of university without actually lowering university sticker prices.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0119",
            "name": "Student Debt Cancellation & Repayment",
            "glyph": "🎓",
            "glyphLabel": "Student debt",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "What the federal government should do about existing student loan debt — broad cancellation, income-driven relief, or full repayment.",
            "hovertip_issue": "What the federal government should do about existing student loan debt — broad cancellation, income-driven relief, or full repayment.",
            "poles_spec": [
                {
                    "key": "broad-student-debt-cancellation",
                    "label": "Broad student debt cancellation",
                    "hover_label": "Broad cancellation",
                    "hover_text": "Cancel federal student loan balances broadly to relieve indebted generations and boost homeownership and family formation.",
                    "reasons": [
                        "a $1.75 trillion debt overhang delays homeownership, small-business creation, and family formation for tens of millions of borrowers",
                        "predatory interest capitalization leaves millions owing more than they originally borrowed even after years of steady payments",
                        "broad relief corrects a generation-wide policy failure of shifting public higher-ed funding onto individual youth debt.",
                    ],
                    "statistic": "42.8 million borrowers held $1.75 trillion ($1,747.7 billion) in federal student loans at the end of FY2026, averaging $40,834 per borrower — up from $1.64 trillion in FY2024 (US Department of Education, Federal Student Aid, December 2026).",
                    "move": "evidence that broad debt cancellation mainly enriched high-earning professionals while fueling inflation and encouraging future over-borrowing.",
                },
                {
                    "key": "targeted-income-driven-relief",
                    "label": "Targeted hardship & income-driven repayment",
                    "hover_label": "Targeted & IDR relief",
                    "hover_text": "Focus relief on distressed borrowers, defrauded students, public-service workers, and affordable income-driven repayment caps.",
                    "reasons": [
                        "income-driven repayment, interest caps, and targeted relief for low-income or defrauded borrowers fix genuine hardship without handing windfalls to affluent professionals",
                        "honoring public-service loan forgiveness rewards teachers, nurses, and public defenders while preserving basic repayment norms",
                        "limiting relief to real financial distress protects taxpayers while keeping debt from crushing non-completers.",
                    ],
                    "statistic": "The average combined Stafford loan balance was $27,113 in Q4 FY2026, and 51.6% of borrowers owe under $20,000 while concentrated hardship falls heavily on non-completers with small balances (US Department of Education, Federal Student Aid, December 2026).",
                    "move": "evidence that complex income-driven and targeted forgiveness programs routinely trapped borrowers in paperwork failure and runaway negative amortization.",
                },
                {
                    "key": "full-repayment-no-forgiveness",
                    "label": "Full contractual repayment (no cancellation)",
                    "hover_label": "Full repayment",
                    "hover_text": "Require borrowers to repay the loans they voluntarily signed without shifting private debt onto taxpayers who skipped or paid for college.",
                    "reasons": [
                        "student loans are voluntary contracts taken to acquire an asset that raises lifetime earnings, and cancelling them taxes non-graduates to subsidize graduates",
                        "blanket forgiveness penalizes families who sacrificed, worked, or chose cheaper schools to stay debt-free",
                        "retroactive cancellation creates severe moral hazard, signaling future students and colleges that borrowing limits do not matter.",
                    ],
                    "statistic": "The average debt borrowed for graduate school alone is $95,104 ($106,129 cumulative), and while 30% of graduate students borrow they hold 46% of total education debt entering repayment alongside a 119% lifetime earnings premium (Education Data Initiative, November 2025; Georgetown CEW, 2025).",
                    "move": "evidence that strict contractual repayment without safety valves pushed large numbers of ordinary working borrowers into lifelong default despite good-faith effort.",
                },
            ],
        },
    },

    # 10) xpo0103 -> NATO & Security Alliances + xpo0120 Global Multilateral Bodies (UN & WTO)
    "xpo0103": {
        "update_parent": {
            "name": "NATO & Security Alliances",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "How the United States should approach NATO and formal mutual-defense treaties — full commitment, strict burden-sharing, or stepping back.",
            "hovertip_issue": "How the United States should approach NATO and formal mutual-defense treaties — full commitment, strict burden-sharing, or stepping back.",
            "poles_spec": [
                {
                    "key": "full-nato-alliance-commitment",
                    "label": "Full NATO & treaty-alliance commitment",
                    "hover_label": "Full alliance commitment",
                    "hover_text": "Stand unconditionally behind NATO Article 5 and Indo-Pacific defense treaties as the bedrock of deterrence and peace.",
                    "reasons": [
                        "ironclad mutual-defense treaties like NATO Article 5 have prevented great-power war in Europe for nearly eighty years at far lower cost than fighting later",
                        "forward alliances multiply US strength, secure bases and intelligence, and deter nuclear proliferation among partners",
                        "doubting American treaty commitments invites aggression from rivals who test whether deterrence is hollow.",
                    ],
                    "statistic": "NATO's 32 allies pool an estimated $1.81 trillion in combined 2026 defense spending, amplifying US deterrence across Europe and the North Atlantic (NATO Defence Expenditure Report, July 2026).",
                    "move": "evidence that unconditional defense guarantees repeatedly drew the US into peripheral conflicts without deterring major rivals.",
                },
                {
                    "key": "conditional-burden-sharing-alliances",
                    "label": "Stay in alliances with strict burden-sharing",
                    "hover_label": "Strict burden-sharing",
                    "hover_text": "Remain in NATO and defense pacts while requiring wealthy allies to carry primary regional defense costs and meet spending targets.",
                    "reasons": [
                        "alliances are worth keeping only when wealthy European and Asian partners pay their fair share instead of free-riding on American taxpayers",
                        "conditioning US forward deployments on allied readiness strengthens collective deterrence rather than weakening it",
                        "shifting Europe's conventional defense chiefly onto Europe frees US forces for higher-priority threats.",
                    ],
                    "statistic": "While total NATO spending reached roughly $1.81 trillion in 2026, the United States still supplies a disproportionate share of alliance defense expenditure and strategic enablers — fueling bipartisan demands for strict European burden-sharing (NATO, July 2026).",
                    "move": "evidence that publicly conditioning Article 5 commitments undermined deterrence so sharply that adversaries tested alliance borders.",
                },
                {
                    "key": "step-back-from-entangling-pacts",
                    "label": "Step back / withdraw from formal defense pacts",
                    "hover_label": "Step back from pacts",
                    "hover_text": "Wind down permanent mutual-defense treaties like NATO and rely on case-by-case cooperation rather than automatic war commitments.",
                    "reasons": [
                        "permanent mutual-defense treaties risk pulling the United States into nuclear-armed wars over distant borders that are not vital US interests",
                        "wealthy democratic regions have the population and GDP to defend themselves without an indefinite American security protectorate",
                        "a sovereign republic can cooperate with partners case by case without signing blank checks to fight automatically.",
                    ],
                    "statistic": "US defense and international security commitments span 31 NATO allies plus bilateral treaties across the Pacific, even as US gross federal debt surpassed $36 trillion and allied European economies rival the US in combined population and output (US Treasury / NATO, 2026).",
                    "move": "evidence that US withdrawal from formal mutual-defense alliances triggered rapid nuclear proliferation or direct great-power conflict threatening US security.",
                },
            ],
        },
        "new_successor": {
            "id": "xpo0120",
            "name": "Global Multilateral Bodies (UN & WTO)",
            "glyph": "🌐",
            "glyphLabel": "UN & WTO",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "Should the United States participate fully in, reform and condition, or withdraw from global multilateral bodies like the UN and WTO?",
            "hovertip_issue": "Should the United States participate fully in, reform and condition, or withdraw from global multilateral bodies like the UN and WTO?",
            "poles_spec": [
                {
                    "keep_from": ("xpo0103", "full-participation-un-nato-wto"),
                    "key": "full-multilateral-participation",
                    "label": "Full participation in UN, WTO & global bodies",
                    "hover_label": "Full participation",
                    "hover_text": "Lead actively inside the UN, WTO, WHO, and multilateral agreements to write global rules and counter rival influence.",
                    "statistic": "The WTO's 166 members cover 98% of world trade — with US goods-and-services trade hitting a record $7.77 trillion in 2025 and the US winning roughly 91% of adjudicated WTO disputes it initiated (CRS IF10002, 2026; BEA, 2026).",
                },
                {
                    "keep_from": ("xpo0103", "participate-limits-burden-sharing"),
                    "key": "participate-demand-reform",
                    "label": "Participate with funding caps & reform demands",
                    "hover_label": "Conditional reform",
                    "hover_text": "Stay engaged in multilateral forums while capping disproportionate US dues, curbing judicial overreach, and demanding institutional reform.",
                },
                {
                    "keep_from": ("xpo0103", "withdraw-from-them"),
                    "key": "withdraw-from-global-bodies",
                    "label": "Withdraw & defund global bodies",
                    "hover_label": "Withdraw & defund",
                    "hover_text": "Exit and defund unaccountable international bureaucracies like UN agencies and the WTO in favor of bilateral sovereignty.",
                },
            ],
        },
    },
}

# Exact topic IDs whose sample ratings MUST be archived (removed from samples[*].payload.ratings)
# per the owner-affirmed Plain-Words Migration Plan (never invent, never average):
ARCHIVE_SAMPLE_RATINGS = {
    # Retired merged topics
    "xpo0098", "xpo0022", "xpo0102",
    # Merged topics whose pole geometry changed to 4-pole diamond
    "xpo0015", "xpo0023",
    # Section 4B: trilinear-line -> triangle un-flattenings
    "xpo0028", "xpo0058", "xpo0090",
    # Section 4C: 15 Batch B re-poles / sharpenings
    "xpo0013", "xpo0036", "xpo0040", "xpo0042", "xpo0044", "xpo0045",
    "xpo0057", "xpo0063", "xpo0081", "xpo0091", "xpo0099", "xpo0107",
    "xpo0109", "xpo0110", "xpo0111",
    # Section 4E: 10 Batch C splits & refocuses
    "xpo0017", "xpo0032", "xpo0054", "xpo0056", "xpo0066",
    "xpo0068", "xpo0069", "xpo0074", "xpo0083", "xpo0103",
}
