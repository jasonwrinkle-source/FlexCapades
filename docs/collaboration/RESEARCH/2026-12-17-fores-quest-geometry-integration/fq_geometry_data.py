"""
Deterministic data definitions for the Owner-Approved & Plan-Gate-Cleared
Forescapades (48 items) + Questcapades (6 items) Geometry Integration Pass.

Author: Gemineigh (Gemini)
Date: 2026-12-17
Plan: docs/collaboration/RESEARCH/2026-12-16-gemineigh-fores-quest-geometry-migration-plan.md
Clearance: YOBICHE-2026-12-17-FORES-QUEST-PLAN-CLEARED / CLAWDIA-2026-12-17-BATCH2-RULINGS / Owner "approve"
"""

# ---------------------------------------------------------------------------
# 1. QUESTCAPADES (6 items: 4 Batch A + 2 Batch B; 82 -> 82 topics)
# ---------------------------------------------------------------------------

QUEST_BATCH_A = {
    "xqu0033": {
        "question": "Total party kills: how much appetite do you have for a campaign where the whole party can genuinely die and end the story?",
    },
    "xqu0042": {
        "question": "Romance in game: how much appetite do you have for love stories between characters at the table?",
    },
    "xqu0065": {
        "question": "Scheduling the game: how willing are you to be the one who herds five adult calendars so the campaign actually meets?",
        "hovertip_issue": "Scheduling the game: how willing are you to be the one who herds five adult calendars so the campaign actually meets?",
    },
    "xqu0079": {
        "name": "Party Cohesion",
    },
}

QUEST_ARCHIVED_IDS = ["xqu0068", "xqu0073"]

QUEST_XQU0068_GIVE_RECEIVE = {
    "type": "give_receive",
    "give_label": "write & share recaps",
    "receive_label": "read & enjoy recaps",
    "question": "Session write-ups: the campaign retold in prose after the fact — how much do you want to write them? How much do you want to read them? Both can be high, both can be low.",
    "research": {
        "give": {
            "reasons": [
                "I write the recap so the GM remembers what happened — with prep and busy lives, the players remember the details the GM forgot, and a recap two days before the session lets those threads back into the game.",
                "Online I cannot read the room, so I write up what the players missed — the clue that got lost in the cross-talk, the villain's detail nobody caught — and put it back in front of them before next week.",
                "I write the campaign up for strangers, not just my table — a serial story other people follow, chapter by chapter, like a novel that happens to have dice in it.",
                "Writing the session down turns a messy four-hour evening into an authored chronicle I can polish, keep, and hand back to my friends.",
            ],
            "statistic": "In Sly Flourish's March 2026 poll of 2,200 GMs and players, 76% said players should summarize the previous session — recapping is expected work, whoever holds the pen (oral summary, not written write-ups).",
            "move": "a write-up practice so thorough it became a second, unpaid campaign for its author.",
        },
        "receive": {
            "reasons": [
                "Write-ups are the campaign's afterlife: the session becomes a story I can read back, and the table becomes its own historian.",
                "The written record is how absent players catch up cleanly and how future nostalgia is served long after the campaign wraps.",
                "Reading the recap is how the next session starts — it cuts through the pre-game chat, gets everyone back in character, and shows whose character had the spotlight last week.",
                "We retell the tale in character from the recap, over drinks at the inn, and arguing over who really slew the ogre makes bonds and rivalries the dice alone never could.",
            ],
            "statistic": "In Sly Flourish's March 2026 poll of 2,200 GMs and players, 76% said players should summarize the previous session — recapping is expected work, whoever holds the pen (oral summary, not written write-ups).",
            "move": "a chronicle so long and dense that nobody read it before the session started.",
        },
    },
}

QUEST_XQU0073_REPOLE = {
    "widget": "trilinear-line",
    "archetype": "line",
    "question": "How much advance preparation should the GM do before a session starts?",
    "hovertip": {
        "issue": "How much advance preparation should the GM do before a session starts?",
        "poles": [
            {
                "label": "Heavy advance prep",
                "text": "Hours of pre-session craft — bespoke maps, stat blocks, handouts, and multi-session foreshadowing built before anyone sits down.",
            },
            {
                "label": "Modular light prep",
                "text": "One to two hours of lean prep — key NPCs, secrets, and reusable situations ready to flex at the table.",
            },
            {
                "label": "Zero-prep improv",
                "text": "Sit down with minimal or no pre-written notes and discover the entire session live through prompts, tables, and player choices.",
            },
        ],
    },
    "poles": [
        {"key": "heavy-advance-prep", "label": "Heavy advance prep"},
        {"key": "modular-light-prep", "label": "Modular light prep"},
        {"key": "zero-prep-improv", "label": "Zero-prep improv"},
    ],
    "research": {
        "heavy-advance-prep": {
            "reasons": [
                "Heavy advance prep is craft: foreshadowing planted in session two paying off in session thirty is a pleasure no improvisation reliably manufactures.",
                "Bespoke prep is the GM's love language, and custom maps, props, and handouts are its poetry.",
                "Thorough prep lets me give every villain a real motive — the crime lord whose father was hanged for a theft he never committed — so the world feels deep before a single die rolls.",
                "Prepping detailed encounters, contingencies, and cliffhangers ahead of time lets me run at full confidence at the table instead of stalling while I invent stats.",
            ],
            "statistic": "In Sly Flourish's 2016 survey of 6,600 DMs, 36% spent three hours or more preparing a single session (14% three hours, 8% four, 14% more than four) — the heavy-prep end; a 2020 poll of 3,663 DMs found 29% at three hours or more.",
            "move": "a ten-hour prep centerpiece the party walked right past in nine minutes, permanently.",
        },
        "modular-light-prep": {
            "reasons": [
                "Modular light prep is my middle way: sketch key NPCs, situations, and a page of flexible hooks so the prep generates sessions without locking them down.",
                "Prepping situations instead of scripts means the players' solution is always a surprise — I judge the session by how they surprised me, not how closely they followed my notes.",
                "Light prep is the only kind that survives contact with players — I bring reusable building blocks, they break the expected plan, and nothing gets wasted.",
                "A focused hour of modular notes lets me run a rich campaign on a working adult's schedule without burning out between weeks.",
            ],
            "statistic": "The working middle is the modal answer: in Sly Flourish's April 2020 poll of 3,663 DMs, 61% spent one to two hours preparing a roughly four-hour game (33% about an hour, 28% about two) — the modular light-prep range between zero-prep and heavy-prep extremes.",
            "move": "a thin prep sheet that left me scrambling for names, motives, and stats the moment the party went off-script.",
        },
        "zero-prep-improv": {
            "reasons": [
                "Zero-prep improv makes the GM a player too: nobody at the table knows what happens next, and the surprise is shared property.",
                "Zero prep is the only way I can GM at all — with a job and a family, 'prep three hours ahead' means 'don't run a game,' and improv means the game actually happens.",
                "When I improvise live, contradictions can become mysteries — we reason our way to an explanation together, and that detective work is fun I never could have pre-written.",
                "Zero prep keeps me honest — if I can't fall back on a binder of pre-written scenes, I have to actually listen to what the players want tonight.",
            ],
            "statistic": "Only 2% of DMs in Sly Flourish's 2016 survey of 6,600 reported preparing nothing at all for a session — zero-prep as a practice is a small minority, though a further 14% spent 30 minutes or less.",
            "move": "a zero-prep campaign that kept producing the same three improvised twists in different hats.",
        },
    },
}


# ---------------------------------------------------------------------------
# 2. FORESCAPADES — STAGE A: BATCH A ANCHORS + 5 LEAKED REVIEWER NOTES CLEANED
#    (ZERO rating moves; existing pole keys 100% preserved)
# ---------------------------------------------------------------------------

FORES_LEAKED_NOTE_FIXES = {
    ("xfo0001", "judaism-yahwism-covenant-of-the-torah", "R:xfo0001:judaism-yahwism-covenant-of-the-torah#1"):
        "The Torah is given at Sinai to a whole nation in public revelation — 'Did ever a people hear the voice of God speaking out of the midst of the fire, as thou hast heard, and live?' (Deuteronomy 4:33) — and Halevi's Kuzari argument rests the covenant on that national witness, not on one recipient's private report.",
    ("xfo0001", "judaism-yahwism-covenant-of-the-torah", "R:xfo0001:judaism-yahwism-covenant-of-the-torah#3"):
        "Judaism needs nothing later to be complete: covenant, law, land, prayer and repentance form a whole way of life, and its own confession — Maimonides' principle that the Torah is from heaven and will not be changed — closes the canon from inside.",
    ("xfo0001", "islam-tawhid-final-prophethood", "R:xfo0001:islam-tawhid-final-prophethood#2"):
        "The Qur'an is the final and preserved revelation: where earlier scriptures were altered in transmission, this one is guarded by God himself — 'Indeed, We sent down the Reminder, and indeed, We will be its guardian' (15:9) — and is recited today as it was delivered.",
    ("xfo0001", "islam-tawhid-final-prophethood", "R:xfo0001:islam-tawhid-final-prophethood#3"):
        "Muhammad is the Seal of the Prophets (33:40), the final brick in the house of prophecy in his own image (Sahih al-Bukhari 3535): the sequence reaches its intended close, and the community founded on it carries Abraham's submission as a universal, not tribal, message.",
    ("xfo0078", "not-required", "R:xfo0078:not-required#3"):
        "The covenant's own trajectory points inward: 'circumcise the foreskin of your heart' (Deuteronomy 10:16), Jeremiah's charge that Israel is 'uncircumcised in heart' (9:26), and the promise that God himself will circumcise the heart (Deuteronomy 30:6) show the sign aimed at a reality God now gives, in Paul's words, as circumcision 'of the heart, by the Spirit' (Romans 2:29).",
    ("xfo0087", "particular-hereditary-covenant", "R:xfo0087:particular-hereditary-covenant#2"):
        "Particularity is unmerited and unexplained in the text itself: Israel is chosen not for number or virtue — 'the smallest of peoples', 'stiff-necked' — but because God loved the fathers and kept his oath (Deuteronomy 7:7–8; 9:6); a God who elects everyone in general elects no one in particular.",
    ("xfo0088", "new-revelation-completely-supersedes", "R:xfo0088:new-revelation-completely-supersedes#3"):
        "Muhammad is named 'Seal of the Prophets' (Qur'an 33:40): the sequence of revelation reaches its intended close, and the final, guarded revelation (15:9) is the criterion by which everything before it is read.",
}

FORES_BATCH_A = {
    "xfo0001": {
        "question": "Among the three largest Abrahamic faiths — Judaism, Christianity, and Islam — which carries the true covenant? (Other Abrahamic traditions such as Bahá'í, Samaritan, Druze, and Rastafari stand outside this three-way comparison.)",
    },
    "xfo0078": {
        "pole_labels": {
            "required-or-recommended-practice": "Sunnah / fitra (Islamic)",
        },
        "hovertip_pole_labels": {
            1: "Sunnah / fitra (Islamic)",
        },
    },
    "xfo0007": {
        "question": "Is God one being in three persons, one indivisible God, or three separate embodied beings?",
    },
    "xfo0023": {
        "question": "Is religious ministry a sacramental priesthood in holy orders, an ordained ministry of Word and sacrament, or a community with no priestly caste?",
    },
    "xfo0031": {
        "name": "The Nature of the Church",
        "question": "What is the Church — one visible communion, one Church across many bodies, or the people of God gathered in local congregations?",
    },
    "xfo0037": {
        "pole_labels": {
            "truly-present-body-and-blood": "Real presence as mystery (Eastern / Anglican)",
        },
        "hovertip_pole_labels": {
            0: "Real presence as mystery (Eastern / Anglican)",
        },
    },
    "xfo0046": {
        "question": "May believers bear arms and wage war in a just cause, or is war always evil?",
    },
    "xfo0049": {
        "question": "Is a fixed religious portion (such as a tithe or zakat) obligatory, an obligatory minimum floor, or is giving wholly voluntary and proportionate to means?",
    },
    "xfo0054": {
        "question": "Does music — and instrumental accompaniment — belong in worship, voices only, or should music be excluded from worship?",
    },
    "xfo0071": {
        "question": "For Jews, is halakha — Jewish law from Torah and rabbinic tradition — binding?",
    },
    "xfo0104": {
        "name": "Post-Biblical Christian Scripture & Prophetic Writings",
        "question": "Is Christian scripture closed on the Bible alone, or does it admit post-biblical prophetic writings or further canonical scripture?",
    },
    "xfo0114": {
        "pole_labels": {
            "may-or-should": "May marry (celibacy optional)",
        },
        "hovertip_pole_labels": {
            2: "May marry (celibacy optional)",
        },
    },
    "xfo0116": {
        "pole_labels": {
            "accept": "Whole-person evolution",
            "soul-added": "Soul-infused dualism",
        },
        "hovertip_poles_override": {
            0: {
                "label": "Whole-person evolution",
                "text": "Humans evolved body and soul as one continuous creation — no separate special infusion of the soul.",
            },
            1: {
                "label": "Soul-infused dualism",
                "text": "The body evolved biologically, while God specially created and infused the rational, immortal soul.",
            },
        },
    },
}


# ---------------------------------------------------------------------------
# 3. FORESCAPADES — STAGE B2: 6 ADDITIVE triangle -> diamond ADDITIONS
#    (Existing 3 poles & sample ratings KEPT 100% VERBATIM!)
# ---------------------------------------------------------------------------

FORES_ADDITIVE_DIAMONDS = {
    "xfo0027": {
        "question": "How does atonement reconcile humanity to God — through vicarious satisfaction, victory over evil, transformative love, or direct repentance and good deeds?",
        "new_pole": {
            "key": "moral-influence-transformative-love",
            "label": "Moral influence / transformative love",
            "hovertip_text": "Christ's self-giving love on the cross melts human fear and alienation, awakening repentance and transforming hearts toward God.",
            "reasons": [
                "God does not need blood to become willing to forgive: in Peter Abelard's account, the cross reveals a love so costly and unshakeable that it overcomes our distrust and draws us back to God from the inside out.",
                "Salvation is relational healing before it is a legal ledger: seeing God absorb human violence without retaliating breaks the cycle of sin and teaches believers to live by the same self-giving love.",
                "Moral-influence holders point to the parable of the prodigal son — where the father runs to embrace the returning child with no payment demanded — as Christ's own picture of divine mercy.",
            ],
            "statistic": "No reliable statistic found.",
            "move": "a showing that Christ's death is repeatedly spoken of in Scripture as a sacrifice and ransom 'for our sins' — objective work done before we feel moved — rather than only a demonstration aimed at our hearts.",
        },
    },
    "xfo0066": {
        "question": "Has the Messiah come, is a personal Messiah still to come, or is redemption a messianic age rather than a single person?",
        "new_pole": {
            "key": "messianic-age-no-personal-messiah",
            "label": "Messianic age (no personal Messiah)",
            "hovertip_text": "Redemption is a perfected era of universal peace and justice brought through human partnership with God (tikkun olam), not a single personal king.",
            "reasons": [
                "The prophets' enduring vision is the state of the world — swords beaten into plowshares, justice rolling down like waters, knowledge of God filling the earth — rather than a supernatural monarch who solves history from outside.",
                "Classical Reform and Reconstructionist Judaism recast the messianic hope as a messianic age: waiting passively for one figure to rescue the world risks abdicating the covenant duty of tikkun olam, repairing the world here and now.",
                "Focusing on a redeemed era keeps prophetic ethics central across generations while avoiding the repeated trauma of false messiahs from Bar Kokhba to Sabbatai Zevi.",
            ],
            "statistic": "No reliable statistic found.",
            "move": "a case that an impersonal messianic age loses the covenant's concrete promise of Davidic kingship and leaves history's worst evils dependent solely on fragile human progress.",
        },
    },
    "xfo0068": {
        "question": "What is the Torah — eternal divine law, fulfilled in Christ, superseded by the Qur'an, or divinely inspired yet humanly mediated?",
        "new_pole": {
            "key": "divinely-inspired-humanly-mediated",
            "label": "Divinely inspired, humanly mediated",
            "hovertip_text": "The Torah is Israel's sacred, divinely inspired record of encounter with God, shaped through human language, history, and generations of interpretation.",
            "reasons": [
                "Revelation is an encounter between God and Israel rather than mechanical dictation: as Abraham Joshua Heschel and Franz Rosenzweig argued, Torah is heaven's call answered in human words and historical memory.",
                "Historical-critical study of the Pentateuch's layers and dialects does not empty the Torah of holiness; instead it shows a living covenant people wrestling with God across centuries and preserving that testimony as scripture.",
                "Recognizing human mediation lets communities revere Torah as their foundational sacred text while honestly engaging moral and historical development in how its laws are applied today.",
            ],
            "statistic": "No reliable statistic found.",
            "move": "a case that once the Torah is treated as humanly mediated rather than directly given at Sinai, its binding authority dissolves into whichever passages each generation prefers.",
        },
    },
    "xfo0070": {
        "question": "Did prophecy end with the Hebrew prophets, Jesus, or Muhammad — or does living prophecy continue?",
        "new_pole": {
            "key": "continuing-prophecy-living-revelation",
            "label": "Continuing prophecy / living revelation",
            "hovertip_text": "God has not fallen silent: prophetic gifts, living prophets, or progressive cycles of revelation continue to guide believers today.",
            "reasons": [
                "The Spirit still gives prophecy as a gift for the church's upbuilding (1 Corinthians 14), and classical Pentecostal and charismatic traditions hold that living prophetic speech continues under Scripture's testing.",
                "A living God does not retire from speaking to new centuries: whether through Latter-day Saint living prophets (Amos 3:7), Ahmadi subordinate prophethood, or Bahá'í progressive revelation, holders argue each age needs fresh divine guidance.",
                "Communities that expect living revelation point to its fruit — renewed mission, moral clarity on modern dilemmas, and direct spiritual vitality — as evidence that God's voice was never sealed inside an ancient archive.",
            ],
            "statistic": "Pentecostal and charismatic Christians — who hold that the Spirit's prophetic gifts continue today — numbered about 584 million worldwide in 2010 (Pew Research Center, Global Christianity, Dec 2011), and The Church of Jesus Christ of Latter-day Saints, which teaches living authoritative prophets, reported 17,887,212 members worldwide at Dec 31, 2025 (LDS Statistical Report, 2025) — disclosed proxies on distinct definitions, not summed.",
            "move": "a failed prophetic claim or a showing from Scripture that the final revelation — in Christ or in the Seal of the Prophets — closes authoritative prophecy once for all.",
        },
    },
    "xfo0074": {
        "question": "Which day is holy — Shabbat, Sunday, Friday, or are all days alike with no special weekly holy day?",
        "new_pole": {
            "key": "all-days-alike-no-weekly-holy-day",
            "label": "All days alike (no weekly holy day)",
            "hovertip_text": "Every day belongs equally to God; no single day of the week carries special sacred status over the others.",
            "reasons": [
                "Paul states the liberty plainly: 'One person esteems one day as better than another, while another esteems all days alike' (Romans 14:5) and warns against letting anyone pass judgment regarding a Sabbath (Colossians 2:16).",
                "In the historic Quaker testimony, consecrating one day of the week risks treating the other six as profane — holiness belongs to all time, and worship is lived every day rather than confined to a calendar slot.",
                "Gathering on a shared day is a practical convenience for community life, not a divine holiness attached to Saturday, Sunday, or Friday.",
            ],
            "statistic": "The Religious Society of Friends (Quakers), the best-known Christian tradition holding that all days are equally holy, numbered about 378,000 worldwide (Friends World Committee for Consultation, 2017) — a disclosed proxy for one tradition holding this view, not a global count of all non-Sabbatarian believers.",
            "move": "a showing that when every day is called equally holy in theory, rest and corporate worship are quietly swallowed by work in practice — leaving no day actually set apart for God.",
        },
    },
    "xfo0097": {
        "question": "How should faith respond when innocent suffering seems to contradict divine goodness and power?",
        "new_pole": {
            "key": "self-limited-open-future-god",
            "label": "Self-limited / Open-future God",
            "hovertip_text": "God voluntarily limits power or creates an genuinely open future — through love, kenosis, or tzimtzum — rather than decreeing or controlling every tragedy.",
            "reasons": [
                "If God does not micro-manage every event — because God voluntarily contracted space for a genuinely free creation (Lurianic tzimtzum, kenotic creation, or Open Theism) — then horrific tragedies are real ruptures God grieves and opposes, not secret moves in a divine script.",
                "Process and open-future theologians argue that a persuasive love which lures creation toward good without coercing it resolves the classic contradiction between omnipotence and innocent suffering without excusing evil.",
                "Holders find deeper pastoral honesty here: instead of telling a grieving parent that a child's death was secretly planned, faith confesses a God who suffers alongside creatures and fights evil with them in an unscripted future.",
            ],
            "statistic": "No reliable statistic found.",
            "move": "a showing that a self-limited or non-omnipotent God cannot guarantee the final triumph of justice and resurrection — leaving evil with a real chance of the last word.",
        },
    },
}


# ---------------------------------------------------------------------------
# 4. FORESCAPADES — STAGE C1: RETIRED TOPICS & MERGE APPEND REASONS
# ---------------------------------------------------------------------------

FORES_RETIRED_IDS = [
    "xfo0005",  # Batch D Option 1 retirement (archived to JSON for future esoteric skin)
    "xfo0002",  # Merged into xfo0024 (diamond preserving Theosis)
    "xfo0019",  # Merged into xfo0015 (unchanged 3-pole survivor)
    "xfo0029",  # Merged into xfo0063 (unchanged 4-pole diamond survivor)
    "xfo0085",  # Merged into xfo0080 (expanded 4-pole diamond survivor)
    "xfo0102",  # Merged into xfo0070 (4th pole) + xfo0104 (LDS pole)
    "xfo0107",  # Merged into xfo0020 (expanded 4-pole diamond survivor)
]

# Unchanged-shape survivors that receive unique appended reasons (keeping existing ratings verbatim!)
FORES_MERGE_APPENDS = {
    ("xfo0015", "text-with-authoritative-tradition"): [
        "Trent and Vatican II alike confess Scripture and Tradition flowing from the same divine wellspring and to be honoured with equal devotion, so honouring Tradition is not adding to Scripture but receiving Scripture's own source in its full breadth.",
    ],
    ("xfo0015", "prima-scriptura"): [
        "This is the Vincentian instinct: what has been believed everywhere, always, and by all deserves weighty deference as evidence about the text, even where it cannot bind as a rival law over the text.",
    ],
    ("xfo0015", "written-text-alone"): [
        "Christ himself subordinated tradition to the word, charging the Pharisees with voiding God's commandment for the sake of their tradition (Mark 7:13), which serves as the pole's charter text.",
    ],
    ("xfo0063", "purification-before-heaven"): [
        "Holders cite Paul's image: the builder whose work burns away yet who is himself 'saved, but only as through fire' (1 Corinthians 3:15) is neither damned nor untouched — purified by loss.",
    ],
    ("xfo0063", "foretaste-awaiting-resurrection"): [
        "On this view purification is not a penal process measured in satisfactions: cleansing, where spoken of, is by conscience, longing and God's mercy answering the church's prayer, and cannot be quantified, indulgenced or shortened by transaction.",
    ],
    ("xfo0063", "heaven-or-hell-immediately"): [
        "Christ's work is complete and its application is not a process the grave continues: 'by a single offering he has perfected for all time those who are being sanctified' (Hebrews 10:14), leaving no waiting room of fire.",
    ],
    ("xfo0104", "bible-plus-further-scripture-book-of-mormon"): [
        "Amos's rule still holds — God does nothing without revealing his secret to his servants the prophets (Amos 3:7) — so a living prophet and open canon guide the church on modern questions no ancient text addresses directly.",
    ],
}


# ---------------------------------------------------------------------------
# 5. FORESCAPADES — ARCHIVED SAMPLE TOPIC IDS (30 total)
# ---------------------------------------------------------------------------

FORES_ARCHIVED_IDS = [
    # 4 broken 4-pole trilinear-line bug fixes
    "xfo0042", "xfo0059", "xfo0060", "xfo0061",
    # 1 Batch D trilinear-line -> triangle
    "xfo0108",
    # 14 remaining Batch B re-poles / widget fixes
    "xfo0017", "xfo0020", "xfo0021", "xfo0028", "xfo0035", "xfo0048", "xfo0075",
    "xfo0077", "xfo0080", "xfo0083", "xfo0096", "xfo0112", "xfo0117", "xfo0118",
    # 7 retired topics
    "xfo0005", "xfo0002", "xfo0019", "xfo0029", "xfo0085", "xfo0102", "xfo0107",
    # 1 geometry-changed merge survivor (trilinear-line -> diamond absorbing xfo0002)
    "xfo0024",
    # 3 split parents (creating xfo0120, xfo0121, xfo0122)
    "xfo0036", "xfo0043", "xfo0079",
]


# ---------------------------------------------------------------------------
# 6. FORESCAPADES — FULL SPECS FOR RE-POLED / WIDGET-FIXED / SPLIT TOPICS
#    Each pole can either:
#      - carry an existing pole's research verbatim via `inherit_from: (tid, pk)`
#        (with optional `append_reasons`, `override_stat`, `override_move`)
#      - OR provide fresh `reasons`, `statistic`, `move`.
#    Rule: if `(tid, pk)` matches its OWN baseline `(tid, pk)` with zero edits,
#    we keep its original `reasonList` IDs verbatim; if re-keyed or rewritten,
#    we mint clean canonical `R:<tid>:<pk>#1..N` IDs and rebuild `reasons`.
# ---------------------------------------------------------------------------

FORES_REBUILDS = {
    # --- Stage B1: 4 Broken 4-Pole trilinear-line Engine Bug Fixes ---
    "xfo0042": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Is abortion ever permitted, and on what moral threshold — protection from conception, grave exceptions, developmental ensoulment, or personal conscience?",
        "poles": [
            {
                "key": "protected-from-conception",
                "label": "Protected from conception",
                "hovertip_text": "Unborn human life holds full moral standing from conception; direct abortion is opposed, with only indirect life-saving medical care for the mother accepted.",
                "inherit_from": ("xfo0042", "opposed-except-to-save-life"),
            },
            {
                "key": "permitted-in-grave-exceptions",
                "label": "Permitted in grave exceptions",
                "hovertip_text": "Abortion is a grave moral loss permitted only in severe, tragic exceptions such as danger to the mother's life, rape, incest, or fatal anomaly.",
                "inherit_from": ("xfo0042", "permitted-in-grave-circumstances"),
            },
            {
                "key": "staged-ensoulment-developmental-threshold",
                "label": "Staged ensoulment / developmental threshold",
                "hovertip_text": "Moral standing develops across gestation (as in classical Jewish 40-day / birth thresholds and Islamic 40- or 120-day ensoulment jurisprudence), permitting earlier termination for serious cause while strictly forbidding it after ensoulment or viability.",
                "reasons": [
                    "Classical Jewish law (halakha) distinguishes stages of gestation — treating the early embryo under forty days as 'mere water' (Talmud Yevamot 69b) and granting the fetus full independent status only at birth, so the mother's life and severe distress take clear precedence before that threshold.",
                    "Classical Islamic jurisprudence widely distinguishes before and after ensoulment (nafkh al-ruh, traditionally placed at 120 days — or 40 days in stricter readings — on the basis of hadith), with several schools permitting earlier termination for valid cause while prohibiting it after ensoulment except to save the mother's life.",
                    "A developmental threshold matches both ancient casuistry and biological reality: moral claims grow across gestation rather than jumping from zero to absolute in a single undifferentiated leap.",
                ],
                "statistic": "50% of US adults say abortion should be legal only under certain circumstances (Gallup, 2024) — a broader survey category that includes both exception-based and gestational-threshold views without isolating classical ensoulment jurisprudence.",
                "move": "evidence that embryonic development is continuous with no decisive biological or scriptural moment of ensoulment — pressing the threshold either back to conception or forward to personal autonomy.",
            },
            {
                "key": "moral-autonomy-conscience",
                "label": "Moral autonomy / conscience",
                "hovertip_text": "The pregnant woman's conscience and bodily authority settle the decision; the law's role is safe access rather than rationing.",
                "inherit_from": ("xfo0042", "permitted-on-request"),
            },
        ],
    },

    "xfo0059": {
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Will Christ return visibly in glory, is his coming spiritual or already realized, or is return language symbolic?",
        "poles": [
            {
                "key": "literal-visible-return",
                "label": "Literal visible return",
                "hovertip_text": "Jesus will return visibly in glory to judge the living and the dead and consummate the kingdom.",
                "inherit_from": ("xfo0059", "jesus-will-return-in-glory"),
            },
            {
                "key": "spiritual-or-already-realized",
                "label": "Spiritual or already realized",
                "hovertip_text": "Christ's coming is hoped for or realized spiritually in his presence, ministry, and Spirit rather than asserted as a literal future spectacle.",
                "inherit_from": ("xfo0059", "not-affirmed"),
                "append_reasons": [
                    "Realized eschatology, in C. H. Dodd's form, reads the coming as already decisive: the kingdom arrived in Jesus' ministry, resurrection, and Spirit, and future coming-language expresses the eternal weight of that present reality rather than a further physical arrival.",
                ],
            },
            {
                "key": "symbolic-non-literal",
                "label": "Symbolic / non-literal",
                "hovertip_text": "Second-coming imagery reflects first-century apocalyptic expectation rather than a literal future event; faith is lived without awaiting a return.",
                "reasons": [
                    "On the Schweitzer-Weiss reading, the first expectation was imminent and did not arrive: Jesus and the earliest church awaited the end within their generation, and later doctrine was shaped by that deferral.",
                    "The expectation was dated by its own texts: 'this generation will not pass away until all these things take place' (Mark 13:30) — the generation passed, showing the imagery belongs to first-century apocalyptic idiom rather than a literal calendar.",
                    "Reading return language symbolically frees Christian ethics from timetable speculation so believers focus on justice, mercy, and faithfulness in history rather than scanning the clouds.",
                ],
                "statistic": "46% of Americans said Jesus will definitely or probably not return by 2050 (Pew Research Center, 2010) — a timing answer, not a never; 17% of US Christians said they do not believe in the Second Coming at all (Pew Research Center, 2006).",
                "move": "evidence that the delay parables taught open-ended waiting from the start, or a creedal case that stripping the return leaves history's injustices unvindicated.",
            },
        ],
    },

    "xfo0060": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How should the thousand-year reign (millennium) of Revelation 20 be understood — premillennial, postmillennial, amillennial, or outside a literal millennial framework?",
        "poles": [
            {
                "key": "premillennial",
                "label": "Premillennial",
                "hovertip_text": "Christ returns first to inaugurate a literal thousand-year reign (either on earth or with the saints in heaven while the earth lies desolate).",
                "inherit_from": ("xfo0060", "a-literal-thousand-year-reign"),
                "append_reasons": [
                    "In the Seventh-day Adventist premillennial variant, the redeemed spend the thousand years in heaven reviewing the judgment while the earth lies desolate (1 Thessalonians 4:17; Revelation 20:4, 12), completing theodicy before final execution.",
                ],
            },
            {
                "key": "postmillennial",
                "label": "Postmillennial",
                "hovertip_text": "The gospel progressively transforms history into a golden age of Christ's reign first, and Christ returns in glory afterward.",
                "inherit_from": ("xfo0060", "postmillennial"),
            },
            {
                "key": "amillennial",
                "label": "Amillennial",
                "hovertip_text": "There is no literal thousand-year earthly interregnum; Revelation 20 symbolizes Christ's present spiritual reign through the church age.",
                "inherit_from": ("xfo0060", "no-literal-millennium"),
            },
            {
                "key": "non-literal-outside-framework",
                "label": "Non-literal / outside framework",
                "hovertip_text": "Revelation's millennial schema is purely apocalyptic literature of its time or stands outside one's religious eschatology altogether.",
                "reasons": [
                    "Historical-critical readers treat Revelation 20 as first-century resistance literature written under Roman persecution, not a blueprint for predicting future geopolitical epochs.",
                    "Jewish and Islamic eschatologies expect divine judgment, resurrection, and renewal without adopting John of Patmos's thousand-year millennium framework at all.",
                    "Stepping outside millennial schemes spares communities from centuries of failed date-setting and sectarian division over a single disputed chapter of apocalyptic imagery.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "a showing that Revelation 20's sequence of resurrection and reign cannot be sidelined without detaching Christian hope from concrete historical vindication.",
            },
        ],
    },

    "xfo0061": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "What finally becomes of the condemned — eternal conscious torment, temporary purification (Gehenna), annihilation, or universal reconciliation?",
        "poles": [
            {
                "key": "hell-is-eternal",
                "label": "Eternal conscious torment",
                "hovertip_text": "Hell is everlasting conscious punishment for the finally condemned.",
                "inherit_from": ("xfo0061", "hell-is-eternal"),
            },
            {
                "key": "hell-is-temporary",
                "label": "Temporary / purifying (Gehenna)",
                "hovertip_text": "Punishment after death has a finite term and purifying purpose (as in Jewish Gehenna and mainstream Islamic teaching for sinful monotheists).",
                "inherit_from": ("xfo0061", "hell-is-temporary"),
            },
            {
                "key": "annihilation",
                "label": "Annihilationism",
                "hovertip_text": "The finally lost perish and cease to exist after proportionate judgment — neither endless torment nor universal release.",
                "inherit_from": ("xfo0061", "annihilation"),
            },
            {
                "key": "universal-restoration",
                "label": "Universal reconciliation",
                "hovertip_text": "In the end all souls are healed and reconciled to God; divine punishment is remedial and never God's final word.",
                "inherit_from": ("xfo0061", "universal-restoration"),
            },
        ],
    },

    # --- Stage B3: Batch D xfo0108 (2-pole trilinear-line -> 3-pole triangle) ---
    "xfo0108": {
        "widget": "triangle",
        "archetype": "simplex",
        "question": "Is there one God, many gods, or no god (or is the question unknowable)?",
        "poles": [
            {
                "key": "one-god",
                "label": "One God",
                "hovertip_text": "There is one ultimate, transcendent God.",
                "inherit_from": ("xfo0108", "one-god"),
            },
            {
                "key": "many-gods",
                "label": "Many gods",
                "hovertip_text": "There are genuinely many gods with distinct identities and domains.",
                "inherit_from": ("xfo0108", "many-gods"),
            },
            {
                "key": "no-god-agnostic",
                "label": "No god / Agnostic",
                "hovertip_text": "No deity exists, or the existence of any god is unverified and beyond human knowledge.",
                "reasons": [
                    "Extraordinary claims about a cosmic creator require public, repeatable evidence, and holders argue neither monotheism nor polytheism meets that burden better than natural explanation.",
                    "The vast diversity of mutually incompatible scriptures, miracles, and divine revelations across cultures looks more like human myth-making than a clear message from an all-powerful author.",
                    "Agnostic holders add intellectual humility: whether any ultimate deity exists exceeds what finite human minds can verify, so withholding assent is the most honest posture — while living ethically without appealing to divine command.",
                ],
                "statistic": "In the Pew Research Center 2023–24 Religious Landscape Study (n=36,908), 83% of US adults reported belief in God or a universal spirit, leaving roughly 17% who do not affirm either.",
                "move": "compelling philosophical evidence for a necessary ground of being, or an undeniable personal or historical encounter that naturalism could not plausibly explain.",
            },
        ],
    },

    # --- Stage B4: 14 Remaining Batch B Re-Poles & Widget Fixes ---
    "xfo0017": {
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Is Scripture errorless in every affirmation, infallible specifically in faith and practice, or an inspired human witness that can err?",
        "poles": [
            {
                "key": "scripture-is-without-error",
                "label": "Scripture is without error",
                "hovertip_text": "Scripture is completely without error in everything it affirms — theological, historical, and scientific.",
                "inherit_from": ("xfo0017", "scripture-is-without-error"),
            },
            {
                "key": "infallible-in-faith-and-practice",
                "label": "Infallible in faith & practice",
                "hovertip_text": "Scripture teaches saving truth and moral guidance without fail, while using the idiom, cosmology, and incidental historical frames of its writers.",
                "inherit_from": ("xfo0017", "without-error-in-what-it-teaches"),
                "append_reasons": [
                    "The Bible's infallibility matches its stated purpose — making the reader wise for salvation (2 Timothy 3:15) — without demanding that ancient poetry, chronicles, or genealogies meet modern journalistic precision.",
                ],
            },
            {
                "key": "inspired-human-witness-fallible",
                "label": "Inspired human witness (fallible)",
                "hovertip_text": "Scripture is a deeply inspired human testimony to encounter with God, capable of real historical, scientific, and even theological limitations that later discernment must test.",
                "reasons": [
                    "Holders point to irreconcilable discrepancies — differing creation orders, conflicting resurrection details, and ancient passages endorsing slavery or holy war — as clear signs of genuine human fallibility inside the canon.",
                    "The early church evangelised and worshipped for generations before canon lists settled and while manuscripts varied, showing the gospel's power rests on God's living witness rather than an errorless paper text.",
                    "Treating Scripture as an inspired yet fallible human witness allows believers to wrestle honestly with its hard texts — testing every passage against Christ's love, conscience, and lived wisdom — without resorting to strained harmonisations.",
                ],
                "statistic": "53% of US adults agreed the Bible contains ancient myths and is not literally true (Lifeway Research / Ligonier Ministries, State of Theology 2022, n=3,011) — a disclosed neighbouring figure that spans both fallible-witness and skeptical readers.",
                "move": "a demonstration that treating Scripture as fallible leaves every reader selectively crowning their own modern assumptions as the real authority above the text.",
            },
        ],
    },

    "xfo0020": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "What authority does the Bishop of Rome hold — universal jurisdiction and infallibility, primacy without infallibility, honorific presidency, or no papal primacy?",
        "poles": [
            {
                "key": "universal-jurisdiction-and-infallibility",
                "label": "Universal jurisdiction & infallibility",
                "hovertip_text": "The Pope holds full, supreme universal jurisdiction over the Church and teaches infallibly when defining faith and morals ex cathedra.",
                "inherit_from": ("xfo0020", "papal-primacy-of-jurisdiction"),
                "append_reasons": [
                    "Two millennia of pastorate — preserving creedal unity and defending the faith against empires and ideologies — witness that the Petrine office is a legitimate divine gift rather than a usurpation.",
                ],
            },
            {
                "key": "primacy-without-infallibility",
                "label": "Primacy without infallibility",
                "hovertip_text": "The Bishop of Rome may serve as a genuine focus of unity or pastoral primacy, yet remains accountable to councils and Scripture and cannot bind the Church unilaterally by Vatican I infallibility.",
                "reasons": [
                    "Conciliarist, Old Catholic, and ecumenical Anglican thinkers affirm Rome's historic calling as a visible center of Christian unity while rejecting Vatican I's 1870 definitions of universal ordinary jurisdiction and unilateral infallibility.",
                    "History shows popes have erred, reversed predecessors, or required correction by councils (as at Constance and in the Honorius controversy), proving the Petrine ministry functions healthily only in genuine synodal accountability.",
                    "Even within Catholic traditionalism, debates over whether a reigning pope can deviate from prior magisterium show that fidelity to the perennial deposit of faith stands above uncritical submission to every papal act.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "a case that a primacy without final binding authority cannot actually resolve schism — or the reverse, that any institutional primacy inevitably drifts back toward supremacy.",
            },
            {
                "key": "honorific-first-among-equals",
                "label": "Honorific first among equals",
                "hovertip_text": "Rome holds historic primacy of honour and presidency among sister patriarchates, with zero universal jurisdiction over other churches.",
                "inherit_from": ("xfo0020", "primacy-of-honor"),
            },
            {
                "key": "no-papal-primacy",
                "label": "No papal primacy",
                "hovertip_text": "The papacy is a human institutional development (or, in historicist Protestant critique, a prophetic distortion) with no divinely instituted primacy over the Church.",
                "inherit_from": ("xfo0020", "no-papal-jurisdiction"),
                "append_reasons": [
                    "The papacy grew as human institutions grow — from imperial prestige and medieval statecraft to Vatican I — fully explained by history without requiring either divine institution or apocalyptic rhetoric.",
                    "In the historicist Protestant tradition shared by early Reformers and Adventist pioneers, the papal system's claims to supreme spiritual authority were even read through Daniel 7 and Revelation as a prophetic distortion of Christ's sole headship.",
                ],
            },
        ],
    },

    "xfo0021": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Which ecumenical councils carry binding authority — all twenty-one, the first seven, the first three only, or none as an infallible rule over Scripture?",
        "poles": [
            {
                "key": "twenty-one-councils",
                "label": "Twenty-one councils",
                "hovertip_text": "All twenty-one ecumenical councils from Nicaea to Vatican II, confirmed by the Pope, teach authoritatively.",
                "inherit_from": ("xfo0021", "twenty-one-councils"),
            },
            {
                "key": "seven-councils-only",
                "label": "Seven councils only (Eastern Orthodox)",
                "hovertip_text": "Only the Seven Ecumenical Councils of the undivided first millennium (Nicaea 325 to Nicaea II 787) are received as ecumenical.",
                "inherit_from": ("xfo0021", "seven-councils-only"),
            },
            {
                "key": "first-three-councils-only",
                "label": "First three councils only (Oriental Orthodox)",
                "hovertip_text": "Only Nicaea (325), Constantinople (381), and Ephesus (431) are received; Chalcedon (451) is rejected to guard Cyril of Alexandria's unified Christology.",
                "reasons": [
                    "The Oriental Orthodox churches (Coptic, Ethiopian, Eritrean, Syriac, Armenian, and Malankara) receive Nicaea, Constantinople, and Ephesus as the full conciliar foundation of Nicene orthodoxy.",
                    "Following St. Cyril of Alexandria's formula — 'one incarnate nature of God the Word' (miaphysis) — Oriental Orthodox holders rejected Chalcedon's 'in two natures' phrasing out of conviction that it risked dividing Christ into two Nestorian subjects.",
                    "Modern joint christological declarations between Eastern and Oriental Orthodox theologians confirm that the ancient split hinged largely on terminology and imperial politics rather than on rejecting Christ's full divinity and full humanity.",
                ],
                "statistic": "Orthodox Christians numbered about 260 million worldwide in 2010, roughly four-fifths Eastern and one-fifth Oriental Orthodox — placing Oriental Orthodox churches at roughly 50–60 million adherents (Pew Research Center, Orthodox Christianity in the 21st Century, 2017, reporting 2010 data).",
                "move": "a demonstration that Chalcedon's 'in two natures' genuinely preserved Cyril's theology against Eutychian confusion — making the post-451 conciliar witness continuous rather than a betrayal.",
            },
            {
                "key": "councils-may-err",
                "label": "Councils may err",
                "hovertip_text": "General councils are assemblies of fallible humans that may err and remain strictly subordinate to Scripture.",
                "inherit_from": ("xfo0021", "councils-may-err"),
            },
        ],
    },

    "xfo0028": {
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Can salvation be lost once truly received — never lost, lost only by final apostasy, or forfeited by grave mortal sin?",
        "poles": [
            {
                "key": "cannot-be-lost-eternal-security",
                "label": "Cannot be lost (eternal security)",
                "hovertip_text": "True believers are eternally secure and cannot finally fall away; God preserves them to the end.",
                "inherit_from": ("xfo0028", "true-believers-cannot-finally-fall"),
                "append_reasons": [
                    "In the Reformed warnings-as-means formulation, God keeps every true believer securely by using Scripture's warnings as the very instrument that keeps them watchful and faithful.",
                ],
            },
            {
                "key": "lost-only-by-final-apostasy",
                "label": "Lost only by final apostasy",
                "hovertip_text": "Believers are secure against ordinary weakness and stumbling, yet retain real freedom to renounce Christ permanently through deliberate final unbelief.",
                "reasons": [
                    "Classical Arminian and Lutheran theology takes both the promises and the warnings at full face value: no outside force can snatch a believer from Christ's hand, yet a free person is never locked in against their own sustained, deliberate renunciation of faith.",
                    "Hebrews 6:4–6, Romans 11:20–22, and 1 Timothy 1:19 address genuine believers who tasted grace and can still make shipwreck of faith — real apostasy, not merely stumbling in a moment of weakness.",
                    "Distinguishing ordinary sin from settled apostasy protects believers from constant terror over every moral slip while refusing to treat perseverance as automatic regardless of unbelief.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "either a showing that John 10:28 guarantees no truly regenerate believer will ever commit final apostasy, or a Catholic case that any deliberate grave sin already severs charity with God.",
            },
            {
                "key": "can-be-forfeited-by-grave-sin",
                "label": "Can be forfeited by grave sin",
                "hovertip_text": "Sanctifying grace can be forfeited by deliberate mortal sin and restored through repentance and absolution.",
                "inherit_from": ("xfo0028", "salvation-can-be-lost"),
            },
        ],
    },

    "xfo0035": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How many outward sacraments did Christ institute — seven, two plus five sacramental rites, two only, or no outward sacraments at all?",
        "poles": [
            {
                "key": "seven-sacraments",
                "label": "Seven sacraments",
                "hovertip_text": "Seven sacraments instituted by Christ — baptism, confirmation, Eucharist, penance, anointing, orders, and matrimony.",
                "inherit_from": ("xfo0035", "seven-sacraments"),
            },
            {
                "key": "two-sacraments-five-sacramental-rites",
                "label": "Two plus five",
                "hovertip_text": "Two sacraments of the Gospel ordained by Christ, and five further rites honoured as sacramental.",
                "inherit_from": ("xfo0035", "two-sacraments-five-sacramental-rites"),
            },
            {
                "key": "two-sacraments-or-ordinances",
                "label": "Two sacraments (or ordinances)",
                "hovertip_text": "Two sacraments or ordinances: Baptism and the Lord's Supper.",
                "inherit_from": ("xfo0035", "two-sacraments-or-ordinances"),
            },
            {
                "key": "no-outward-sacraments",
                "label": "No outward sacraments (Quaker / spiritual)",
                "hovertip_text": "Christ's true baptism and communion are wholly inward and spiritual; no outward water or bread ritual is required, because all of life is sacramental.",
                "reasons": [
                    "Quakers and the Salvation Army hold that Christ fulfills and supersedes outward ceremonial shadows: true baptism is the inward cleansing of the Holy Spirit, and true communion is direct spiritual fellowship with Christ.",
                    "Centuries of bitter Christian division over water modes and Eucharistic metaphysics show, holders argue, how easily outward rites become stumbling blocks that obscure the inward reality they were meant to point toward.",
                    "Refusing fixed liturgical sacraments affirms a broader sacramental vision: every shared meal, every act of mercy, and every silent gathering in truth can mediate God's immediate presence.",
                ],
                "statistic": "The Religious Society of Friends (Quakers), the historic Christian tradition practising no outward sacraments, numbered about 378,000 worldwide (Friends World Committee for Consultation, 2017) — a disclosed proxy excluding the Salvation Army and non-denominational spiritualists.",
                "move": "a showing that Christ explicitly commanded water baptism and the Supper ('do this in remembrance of me') for embodied creatures who need physical signs, not disembodied spirituality.",
            },
        ],
    },

    "xfo0048": {
        "name": "Keeping the Sabbath",
        "widget": "triangle",
        "archetype": "simplex",
        "question": "How strictly must a weekly Sabbath or Lord's Day be kept — strict halakhic or Sabbatarian rest, dedicated worship and rest, or every day equally sacred with no special rest rule?",
        "poles": [
            {
                "key": "strict-halakhic-sabbatarian-rest",
                "label": "Strict halakhic / Sabbatarian rest",
                "hovertip_text": "The Sabbath or Lord's Day is strictly consecrated by halakhic or Sabbatarian boundaries — ceasing from prohibited labour, commerce, and servile work.",
                "inherit_from": ("xfo0048", "sunday-is-kept-holy"),
                "append_reasons": [
                    "In Jewish halakhic Shabbat observance, the 39 categories of creative work (melakha) build a sanctuary in time where neither commerce nor production can intrude, turning rest into a concrete weekly taste of redemption.",
                ],
            },
            {
                "key": "dedicated-worship-and-rest",
                "label": "Dedicated worship & rest",
                "hovertip_text": "The holy day is set apart for corporate worship, family, and ceasing from one's ordinary trade without a detailed legal code.",
                "inherit_from": ("xfo0048", "rest-from-labor"),
            },
            {
                "key": "everyday-sacred-no-special-rest-rule",
                "label": "Everyday-sacred / no special rest rule",
                "hovertip_text": "Corporate worship is cherished, yet no binding weekly work ban governs one day above the rest — all days belong alike to God.",
                "inherit_from": ("xfo0048", "sunday-is-for-worship"),
            },
        ],
    },

    "xfo0075": {
        "widget": "triangle",
        "archetype": "simplex",
        "question": "How is forgiveness received — by direct repentance, prayer and good deeds, by direct repentance and faith in Christ, or through sacramental confession and absolution?",
        "poles": [
            {
                "key": "repentance-prayer-good-deeds",
                "label": "Repentance, prayer, good deeds",
                "hovertip_text": "Forgiven directly by God's mercy through sincere repentance (teshuvah / tawba), prayer, restitution, and repaired deeds.",
                "inherit_from": ("xfo0075", "repentance-prayer-good-deeds"),
            },
            {
                "key": "repentance-and-faith-in-christ-direct",
                "label": "Repentance & faith in Christ (direct)",
                "hovertip_text": "Forgiven directly through personal repentance and living faith in Christ's atoning work — no priestly intermediary required.",
                "inherit_from": ("xfo0075", "repentance-and-faith-in-christ"),
                "append_reasons": [
                    "Living faith is never bare mental assent: it repents because it trusts, prays because it leans, and repairs wrongs because the one trusted is good — 'repentance toward God and faith in our Lord Jesus Christ' (Acts 20:21) are one indivisible turning.",
                ],
            },
            {
                "key": "sacramental-confession-and-absolution",
                "label": "Sacramental confession & absolution",
                "hovertip_text": "Christ entrusted the ministry of reconciliation to the Church; grave sins are ordinarily confessed and absolved through the sacrament of penance.",
                "reasons": [
                    "The risen Christ explicitly breathed the Spirit on the apostles and entrusted them with the keys of forgiveness: 'If you forgive the sins of any, they are forgiven them' (John 20:22–23), establishing a concrete ecclesial ministry of absolution.",
                    "Speaking one's sins aloud to a witness breaks self-deception in a way silent interior apologies rarely do, while hearing absolution spoken directly over one's name gives objective assurance of mercy.",
                    "Sin wounds not only one's private standing with God but the whole body of the Church, so reconciliation appropriately passes through the Church's ordained representative and pastoral penance.",
                ],
                "statistic": "The Catholic Church, which requires sacramental confession to a priest for grave or mortal sin, counted 1.405 billion baptized members worldwide (Vatican, Annuarium Statisticum Ecclesiae, data to June 30, 2023) — alongside Eastern and Oriental Orthodox churches that also practise sacramental confession.",
                "move": "a showing that only God can forgive sins directly (1 John 1:9) and that requiring a human confessor places a clerical barrier where Christ opened immediate access.",
            },
        ],
    },

    "xfo0077": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Which dietary laws bind believers — Kosher (Kashrut), Halal, Torah dietary law for Israel only, or no binding dietary law?",
        "poles": [
            {
                "key": "kosher-kashrut",
                "label": "Kosher (Kashrut)",
                "hovertip_text": "Torah and rabbinic kashrut laws — permitted species, shechita slaughter, and separation of meat and dairy — bind daily Jewish life.",
                "reasons": [
                    "The dietary laws are God's own words in Torah, given not as hygiene tips but as holiness: 'you shall be holy, for I am holy' is the stated reason for the distinctions themselves (Leviticus 11:44–45), and God's holiness does not expire.",
                    "Keeping kosher turns the most ordinary human act — eating three times a day — into continuous covenant awareness, binding body, kitchen, and community to Sinai.",
                    "Jewish dietary discipline — permitted animals, blood removal, shechita, and keeping meat and dairy separate — has preserved Jewish peoplehood across millennia of dispersion without a state.",
                ],
                "statistic": "17% of US Jews keep kosher at home (14% separate meat and dairy, and a further 3% are vegetarian or vegan) (Pew Research Center, Jewish Americans in 2020, survey fielded November 2019–June 2020).",
                "move": "a showing that kashrut's rabbinic fences outran Torah's plain text, or a Reform/Christian case that ethical intent supersedes ritual food boundaries.",
            },
            {
                "key": "halal-islamic-dietary-law",
                "label": "Halal",
                "hovertip_text": "Islamic dietary law (halal and tayyib) — prohibiting pork, alcohol, blood, and carrion, and requiring dhabihah slaughter in God's name — is binding.",
                "reasons": [
                    "The Qur'an explicitly commands believers to eat what is lawful and wholesome (halal and tayyib, 2:168) while forbidding carrion, blood, pork, and meat dedicated to anything other than God (2:173; 5:3).",
                    "Invoking God's name at slaughter (dhabihah) acknowledges that every animal life belongs to the Creator and may be taken only with reverence, mercy, and gratitude rather than mindless consumption.",
                    "Halal observance weaves submission into every meal and anchors global Muslim solidarity from neighborhood tables to international trade.",
                ],
                "statistic": "Muslims, whose scripture and jurisprudence establish halal dietary law, numbered about 2.02 billion, 25.6% of the world's population, in 2020 (Pew Research Center, 2025) — an affiliation total, not a global survey of strict observance.",
                "move": "jurisprudential debates over mechanical slaughter and meat of the People of the Book (Qur'an 5:5), or a case that spiritual intention outweighs ritual form.",
            },
            {
                "key": "binds-israel-not-the-nations",
                "label": "Binds Israel, not the nations",
                "hovertip_text": "The Torah dietary law binds Israel as its covenant marker; Gentile believers are exempt under the Acts 15 / Noahide settlement.",
                "inherit_from": ("xfo0077", "binds-israel-not-the-nations"),
            },
            {
                "key": "no-dietary-law",
                "label": "No binding dietary law",
                "hovertip_text": "All foods are clean and permitted with thanksgiving; dietary codes are not religiously binding.",
                "inherit_from": ("xfo0077", "no-dietary-law"),
            },
        ],
    },

    "xfo0080": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How is legitimate leadership and succession after Muhammad constituted — Twelver Imamate, Ismaili living Imam, Zaydi conditional Imamate, or communal consultation (Shura)?",
        "poles": [
            {
                "key": "imamate-is-a-principle-of-faith",
                "label": "Twelver Imamate (nass & infallibility)",
                "hovertip_text": "Twelve divinely designated (nass), infallible Imams from the Prophet's household carry unbroken guidance through the occultation of the Twelfth Imam.",
                "inherit_from": ("xfo0080", "imamate-is-a-principle-of-faith"),
                "append_reasons": [
                    "Election settles who is acceptable to men, not who is appointed by God — Twelver holders point to Saqifa overriding Ghadir Khumm as historical proof that divine designation (nass), not human politics, must guard the faith.",
                ],
            },
            {
                "key": "ismaili-living-imam",
                "label": "Ismaili living Imam",
                "hovertip_text": "An unbroken hereditary chain of present, living Imams (Imam of the Time) provides authoritative spiritual and practical guidance in every age.",
                "reasons": [
                    "God's mercy never leaves the earth without a present, accessible guide (Hadir Imam): whereas occultation defers living interpretation to jurists, Nizari Ismailism confesses an unbroken hereditary Imam who speaks directly to the community's present century.",
                    "Through the principle of ta'lim (authoritative teaching) and ta'wil (esoteric interpretation), the living Imam adapts outer practice to changing eras while keeping the inner spiritual truth of the Qur'an intact.",
                    "Ismaili holders point to the visible fruit of a living Imamate — global institutions for education, healthcare, pluralism, and development guided directly by the Aga Khan — as evidence of living guidance in action.",
                ],
                "statistic": "Shia Muslims overall make up 10–13% of the world's Muslims — 154–200 million in 2009 (Pew Research Center, Mapping the Global Muslim Population, Oct 2009); Ismailis are the second-largest Shia branch after Twelvers, though no official global census isolates their exact number.",
                "move": "a historical succession dispute over which son inherited the nass (as in the 765 and 1094 splits), or a case that living interpretive authority risks departing from classical sharia consensus.",
            },
            {
                "key": "imamate-without-infallibility-zaydi",
                "label": "Zaydi Imamate (conditional, non-infallible)",
                "hovertip_text": "A qualified descendant of the Prophet who rises in knowledge, piety, and justice against tyranny — neither hidden nor infallible.",
                "inherit_from": ("xfo0080", "imamate-without-infallibility-zaydi"),
            },
            {
                "key": "no-imamate",
                "label": "Communal consultation / no Imamate (Shura)",
                "hovertip_text": "No divinely appointed infallible Imamate exists; leadership is chosen and ratified by the ummah through consultation (shura) and pledge of allegiance (bay'ah).",
                "inherit_from": ("xfo0080", "no-imamate"),
                "append_reasons": [
                    "The Qur'an describes the believers as those 'whose affair is consultation among themselves' (42:38) and commands even the Prophet to consult his companions (3:159) — distributing accountability across the community through shura and bay'ah.",
                ],
            },
        ],
    },

    "xfo0083": {
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How should anthropomorphic descriptions of God (hands, face, throne) in scripture be understood?",
        "poles": [
            {
                "key": "purely-allegorical",
                "label": "Purely allegorical / apophatic",
                "hovertip_text": "Anthropomorphic terms are purely figurative human idiom or negations; God has no physical limbs or passions.",
                "inherit_from": ("xfo0083", "purely-allegorical"),
            },
            {
                "key": "bila-kayf-tafwid",
                "label": "Bila kayf / tafwid",
                "hovertip_text": "Revealed attributes are affirmed without likening God to creatures, while their specific meaning and modality are consigned to God alone (tafwid).",
                "reasons": [
                    "Classical Ash'ari and Maturidi tafwid affirms the revealed words as they stand — neither stripping them away nor likening God to a body — and consigns their exact reality to God under the Qur'anic rule 'nothing is like unto Him' (42:11).",
                    "Consigning the meaning (tafwid) avoids both rationalist overreach and crude literalism: finite creatures receive the text in awe without claiming to map God's essence.",
                    "Where the apparent literal sense would blatantly violate divine transcendence, guarded interpretation (ta'wil) remains a bounded tool within the scholarly tradition rather than arbitrary human license.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "a critique that consigning both meaning and modality reduces revealed words to empty sounds — pressing either toward analogical intelligibility or toward plain Athari affirmation.",
            },
            {
                "key": "analogical-predication",
                "label": "Analogical predication (Thomistic / classical)",
                "hovertip_text": "Scriptural language names God neither univocally (like creatures) nor equivocally (empty metaphor), but analogically — truly signifying divine perfection in a higher mode.",
                "reasons": [
                    "Following Thomas Aquinas's doctrine of analogy (Summa Theologiae I, q.13), words like wise, good, or seeing apply to God and creatures neither in the exact same sense (univocally) nor in unrelated senses (equivocally), but by analogy grounded in creatures' participation in their Creator.",
                    "Analogical predication distinguishes proper perfections (wisdom, mercy, power — literally in God pre-eminently) from bodily metaphors (arm, rock, throne — signifying God's real agency through created images) so theology speaks truthfully without turning God into a giant human.",
                    "Without analogy, holders argue, human language either collapses into idolatrous anthropomorphism or falls completely silent — leaving prayer and creed unable to say anything meaningful about God.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "the Scotist objection that valid syllogisms about God require some univocal core of meaning, or the apophatic objection that analogy still projects creaturely categories onto the transcendent.",
            },
            {
                "key": "affirmed-literally-bila-kayfa",
                "label": "Affirmed as stated (Hanbali / Athari)",
                "hovertip_text": "Revealed attributes are affirmed in their plain, known lexical sense befitting God's majesty, without asking how (bila kayf) and without figurative reinterpretation.",
                "inherit_from": ("xfo0083", "affirmed-literally-bila-kayfa"),
            },
        ],
    },

    "xfo0096": {
        "widget": "xy-switchbox",
        "archetype": None,
        "question": "How central are right belief (orthodoxy) and right practice (orthopraxy) to faithfulness? Both can be high, both can be low.",
        "poles": [
            {
                "key": "right-belief-primary",
                "label": "Right Belief (Orthodoxy)",
                "hovertip_text": "True confession, interior trust, and sound doctrine — outward ritual without true faith becomes empty legalism.",
                "inherit_from": ("xfo0096", "right-belief-primary"),
            },
            {
                "key": "right-practice-primary",
                "label": "Right Practice (Orthopraxy)",
                "hovertip_text": "Concrete daily obedience and shared commandments — embodied practice sanctifies ordinary time and anchors identity even when feelings waver.",
                "inherit_from": ("xfo0096", "right-practice-primary"),
            },
        ],
    },

    "xfo0112": {
        "name": "Origin of the Soul",
        "widget": "diamond",
        "archetype": "simplex",
        "question": "Where does a human soul come from — created with the body, a pre-existent created spirit, an eternal uncreated intelligence, or is there no detachable soul at all?",
        "poles": [
            {
                "key": "created",
                "label": "Created with the body",
                "hovertip_text": "Each soul is freshly created by God for and with this person's embodied life — no prior existence behind birth.",
                "inherit_from": ("xfo0112", "created"),
            },
            {
                "key": "pre-exist",
                "label": "Pre-existent created soul",
                "hovertip_text": "Souls were created by God prior to mortal birth and entered embodied life (as in Origenist, Platonic, or reincarnation traditions).",
                "inherit_from": ("xfo0112", "pre-exist"),
            },
            {
                "key": "eternal-uncreated-intelligence-lds",
                "label": "Eternal uncreated intelligence (LDS)",
                "hovertip_text": "The primal core of each person — 'intelligence' in Latter-day Saint scripture (or atman in Vedanta) — was never created out of nothing and is co-eternal with God.",
                "reasons": [
                    "Latter-day Saint scripture teaches that 'man was also in the beginning with God; intelligence, or the light of truth, was not created or made, neither indeed can be' (Doctrine and Covenants 93:29), grounding radical moral agency in an uncreated self.",
                    "An uncreated core resolves the creation problem of evil at its root: God does not manufacture persons from nothing like programmed artefacts, so human freedom is genuinely independent and eternal.",
                    "Outside the Abrahamic mainstream, Advaita and classical Vedanta echo the same metaphysical intuition — the innermost self (atman) was never born and cannot die (Katha Upanishad).",
                ],
                "statistic": "The Church of Jesus Christ of Latter-day Saints, which teaches uncreated eternal intelligence alongside pre-mortal spirit birth, reported 17,887,212 members worldwide (LDS Statistical Report, 2025, as of Dec 31, 2025) — alongside about 1.2 billion Hindus (Pew Research Center, 2025) whose broader tradition includes uncreated-self (atman) schools; disclosed proxies on distinct doctrines, not summed.",
                "move": "a demonstration that co-eternal uncreated selves compromise God's unique status as the sole uncreated Creator of all that exists.",
            },
            {
                "key": "embodied-monism-no-detachable-soul",
                "label": "No detachable soul (embodied monism)",
                "hovertip_text": "A human being is an indivisible living body animated by God's breath (Hebrew nephesh), not a detachable ghost inhabiting flesh.",
                "reasons": [
                    "In Genesis 2:7 God forms dust and breathes life so that the human becomes a 'living soul' (nephesh) — the Hebrew Bible describes a whole animated person, not a separable immaterial substance inserted into a shell.",
                    "Christian physicalists and holistic mortalists argue that mind-body dualism owes more to Plato than to Scripture: the biblical hope is bodily resurrection at the last day, not an immortal soul floating free of matter.",
                    "Modern neuroscience reinforces holistic unity: memory, personality, and conscience are deeply embodied, making resurrection of the whole person far more coherent than a disembodied spirit.",
                ],
                "statistic": "Seventh-day Adventists (about 23.7 million baptized members, end of 2024) and Jehovah's Witnesses (about 8.8 million average active publishers, 2024 service year) both teach holistic non-dualism of the human person without a detachable immortal soul (SDA 2025 Annual Statistical Report; Watch Tower 2024 Service Year Report) — disclosed proxies on distinct counting bases, not summed.",
                "move": "New Testament passages portraying conscious presence with Christ between death and resurrection (Luke 23:43; Philippians 1:23; 2 Corinthians 5:8), or a philosophical case that personal identity across death requires a non-physical continuant.",
            },
        ],
    },

    "xfo0117": {
        "widget": "triangle",
        "archetype": "simplex",
        "question": "How is holiness realized in the believer — entire sanctification possible in this life, lifelong progressive growth, or positional righteousness imputed in Christ?",
        "poles": [
            {
                "key": "possible",
                "label": "Possible in this life",
                "hovertip_text": "Entire sanctification — a heart cleansed and filled with perfect love — is genuinely possible now by grace.",
                "inherit_from": ("xfo0117", "possible"),
            },
            {
                "key": "progressive",
                "label": "Progressive (lifelong)",
                "hovertip_text": "Sanctification is real, lifelong transformation that grows throughout earthly life and is completed only in glory.",
                "inherit_from": ("xfo0117", "progressive"),
            },
            {
                "key": "imputed",
                "label": "Positional / imputed (simul iustus et peccator)",
                "hovertip_text": "The believer's standing of holiness before God is Christ's righteousness reckoned to them — simultaneously righteous in Christ and sinner in oneself throughout this life.",
                "inherit_from": ("xfo0117", "imputed"),
            },
        ],
    },

    "xfo0118": {
        "name": "Priesthood & Race (1978 Revelation)",
        "widget": "triangle",
        "archetype": "simplex",
        "question": "How should the 1978 LDS Official Declaration 2 — lifting the priesthood and temple restriction on Black members — be understood?",
        "poles": [
            {
                "key": "revelation",
                "label": "Divine revelation in God's time",
                "hovertip_text": "Official Declaration 2 was direct divine revelation lifting a restriction that stood until God's appointed time.",
                "inherit_from": ("xfo0118", "revelation"),
            },
            {
                "key": "revelation-correcting-human-error",
                "label": "Revelation correcting a human error",
                "hovertip_text": "The 1852 restriction arose from nineteenth-century human cultural prejudice rather than divine command, while the 1978 declaration was genuine revelation healing that error.",
                "reasons": [
                    "The Church's own 2013 Gospel Topics essay 'Race and the Priesthood' explicitly disavowed every past racial theory advanced to explain the ban and acknowledged that early Black members like Elijah Abel were ordained before Brigham Young announced the restriction in 1852.",
                    "Distinguishing a fallible nineteenth-century policy from a genuine 1978 revelation allows faithful Latter-day Saints to reject racism completely without rejecting prophetic guidance itself.",
                    "Holders read President Kimball's years of agonizing temple prayer and the unanimous spiritual witness of June 1, 1978 as God answering a repentant people's plea to undo a long-standing human mistake.",
                ],
                "statistic": "The Church of Jesus Christ of Latter-day Saints affirmed Official Declaration 2 on June 1, 1978, ending the 126-year restriction introduced in 1852, and in its December 2013 Gospel Topics essay 'Race and the Priesthood' formally disavowed past racial theories offered to justify the ban (LDS Official Declaration 2; LDS Church, 2013).",
                "move": "either the charge that admitting 126 years of prophetic error undermines trust in living prophets, or a historical case that the 1978 reversal itself was driven by institutional pressure rather than revelation.",
            },
            {
                "key": "social-pressure",
                "label": "Institutional adaptation to social pressure",
                "hovertip_text": "The 1978 change resulted primarily from civil-rights scrutiny, protests, global expansion in Brazil, and institutional pressures.",
                "inherit_from": ("xfo0118", "social-pressure"),
            },
        ],
    },

    # --- Stage C1: Geometry-Changed Merge Survivor xfo0024 (absorbs xfo0002) ---
    "xfo0024": {
        "name": "Faith & Works / Justification",
        "widget": "diamond",
        "archetype": "simplex",
        "question": "How is a person made right with God — by faith alone, faith formed by love, sacramental synergy of faith and works, or transforming union (theosis)?",
        "poles": [
            {
                "key": "made-right-by-faith-alone",
                "label": "Sola Fide (Faith Alone)",
                "hovertip_text": "Forensic justification by faith alone; good works follow as fruit and evidence, never as the ground of acceptance.",
                "inherit_from": ("xfo0024", "made-right-by-faith-alone"),
                "append_reasons": [
                    "Abraham is the test case Paul chooses: he 'believed God, and it was counted to him as righteousness' (Romans 4:3) before circumcision and before Isaac — establishing faith alone as the pattern for Jew and Gentile alike.",
                ],
            },
            {
                "key": "faith-formed-by-love",
                "label": "Faith formed by love",
                "hovertip_text": "Justified by living faith working through love (Galatians 5:6), reconciling Paul and James without turning grace into wages.",
                "inherit_from": ("xfo0024", "faith-formed-by-love"),
            },
            {
                "key": "made-right-by-faith-and-works",
                "label": "Sacramental synergy (Faith & Works)",
                "hovertip_text": "Cooperative grace received through faith, sacraments, and obedient deeds enabled and rewarded by God.",
                "inherit_from": ("xfo0024", "made-right-by-faith-and-works"),
                "append_reasons": [
                    "God justifies through concrete means he appointed — baptism, Eucharist, absolution, and mercy — so the believer in crisis points not to the shifting quality of inward feeling, but to the visible sacramental covenant received in the Church.",
                ],
            },
            {
                "key": "theosis-deification-by-grace",
                "label": "Theosis / divinization",
                "hovertip_text": "Eastern Orthodox transformation by grace — becoming partakers of the divine nature through God's uncreated energies rather than a merely legal verdict.",
                "inherit_from": ("xfo0002", "theosis-deification-by-grace"),
            },
        ],
    },

    # --- Stage C2: 3 Split Parents (xfo0036, xfo0043, xfo0079) ---
    "xfo0036": {
        "name": "Baptism — Subject: Infant vs. Believer's vs. None",
        "widget": "triangle",
        "archetype": "simplex",
        "question": "Who should receive water baptism — infants of believers, professing believers only, or should the church practise no outward water baptism?",
        "poles": [
            {
                "key": "infant-baptism",
                "label": "Infant baptism",
                "hovertip_text": "Infants of believing households are rightly baptized into the covenant community from the beginning of life.",
                "reasons": [
                    "Holders point to whole-household baptisms in Acts (Lydia, the Philippian jailer, Stephanas) and explicit testimony to infant baptism from the second century onward as apostolic continuity, not later invention.",
                    "In covenant theology, baptism succeeds circumcision as the sign placed on believers and their children (Acts 2:39), welcoming children inside the visible covenant family from infancy rather than treating them as outsiders.",
                    "Christ's welcome to little children and his teaching that the kingdom is received as a child show that grace precedes merit and speech — refusing infants water makes the sign stricter than the Lord who gave it.",
                ],
                "statistic": "The Catholic Church (1.405 billion baptized members, Vatican, June 30, 2023), the Orthodox churches (about 260 million in 2010 including Oriental Orthodox, Pew Research Center, 2017), and the World Communion of Reformed Churches (about 100 million stated members) all practise infant baptism — disclosed tradition proxies on distinct bases, not summed.",
                "move": "a showing that every explicit New Testament baptism follows personal repentance and confession of faith, leaving no clear infant case in Scripture.",
            },
            {
                "key": "believers-baptism-only",
                "label": "Believer's baptism only",
                "hovertip_text": "Water baptism belongs strictly to those who consciously repent and profess personal faith in Christ.",
                "inherit_from": ("xfo0036", "believers-baptism-by-immersion"),
            },
            {
                "key": "no-water-baptism",
                "label": "No water baptism (spiritual only)",
                "hovertip_text": "Christ baptizes inwardly with the Holy Spirit; outward water baptism was John's preparatory rite and is no longer required.",
                "reasons": [
                    "John the Baptist himself contrasted his water rite with Christ's greater baptism 'with the Holy Spirit and fire' (Matthew 3:11), and Quakers and the Salvation Army hold that the inward spiritual reality replaces the outward water shadow.",
                    "Paul thanks God he baptized almost none of the Corinthians and states Christ did not send him to baptize but to preach the gospel (1 Corinthians 1:14–17), showing water administration is not the essence of salvation.",
                    "Dropping outward water baptism eliminates centuries of division over age, formula, and immersion mode, focusing the community squarely on lived transformation in the Spirit.",
                ],
                "statistic": "The Religious Society of Friends (Quakers), the best-known Christian body practising spiritual baptism without water, numbered about 378,000 worldwide (Friends World Committee for Consultation, 2017) — a disclosed proxy excluding the Salvation Army.",
                "move": "the Great Commission's explicit command to baptize all nations (Matthew 28:19) and Peter ordering water baptism even after Cornelius's household had already received the Spirit (Acts 10:47).",
            },
        ],
    },

    "xfo0043": {
        "name": "Same-Sex Marriage & Inclusion",
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Should religious communities reserve marriage to a man and a woman, welcome same-sex attracted people without affirming same-sex marriage, or affirm same-sex marriage?",
        "poles": [
            {
                "key": "marriage-man-and-woman-only",
                "label": "Traditional man–woman marriage only",
                "hovertip_text": "Marriage is inherently the covenant union of one man and one woman; same-sex sexual unions are not permitted.",
                "inherit_from": ("xfo0043", "sex-only-in-marriage"),
            },
            {
                "key": "welcoming-not-affirming",
                "label": "Welcoming, not affirming",
                "hovertip_text": "Same-sex attracted persons are fully welcomed and loved in the community, while marriage remains defined as male–female.",
                "inherit_from": ("xfo0043", "welcoming-not-affirming"),
            },
            {
                "key": "same-sex-relationships-affirmed",
                "label": "Same-sex marriage affirmed",
                "hovertip_text": "Faithful, covenantal same-sex relationships and marriages are fully affirmed and blessed.",
                "inherit_from": ("xfo0043", "same-sex-relationships-affirmed"),
            },
        ],
    },

    "xfo0079": {
        "name": "Communal & Theological Status of Leaving",
        "widget": "trilinear-line",
        "archetype": "line",
        "question": "Theologically and communally, what happens when someone leaves the faith — indelible membership awaiting return, quiet voluntary exit, or formal exclusion from communion?",
        "poles": [
            {
                "key": "still-a-member-indelible",
                "label": "Indelible member; remedy is return",
                "hovertip_text": "Covenant or baptismal membership is indelible; one who leaves remains bound to the body and is called to return.",
                "inherit_from": ("xfo0079", "still-a-member"),
            },
            {
                "key": "voluntary-exit-no-formal-ban",
                "label": "Voluntary departure; open door",
                "hovertip_text": "Membership rests on ongoing voluntary confession; someone who leaves steps out peacefully without formal shunning or ecclesiastical ban.",
                "reasons": [
                    "Faith is a living personal assent, not an indelible legal brand: when someone honestly ceases to believe, acknowledging their peaceful exit respects both their conscience and the community's integrity.",
                    "Refusing formal shunning or public censure keeps family bonds and friendship intact, reflecting the hospitality of an open door rather than social coercion.",
                    "In pluralistic societies where millions switch or leave traditions over a lifetime, quiet voluntary departure prevents religious communities from weaponizing belonging against former members.",
                ],
                "statistic": "42% of American adults have a religious identity different from the one in which they were raised (34% excluding switching among Protestant traditions) (Pew Research Center, America's Changing Religious Landscape, 2015) — a disclosed measure of the scale of voluntary religious exit, not a survey of communal discipline policies.",
                "move": "a showing that without clear membership boundaries and discipline, a community loses any distinct identity or accountability for public renunciation of its core creed.",
            },
            {
                "key": "formal-exclusion-from-communion",
                "label": "Formal exclusion from communion",
                "hovertip_text": "One who renounces the faith is formally excluded from the table, rites, and membership of the community (purely spiritual discipline, not civil punishment).",
                "reasons": [
                    "The community's sanctions are spiritual because its kingdom is: formal exclusion from communion declares honestly that the departed has stepped outside the fellowship.",
                    "To be put out of the table, the prayers, and the name is a real and solemn boundary that guards the community's confession without borrowing state coercion.",
                    "Clear ecclesial discipline — patterned on Matthew 18 and 1 Corinthians 5 — aims ultimately at truth-telling and restoration rather than pretending renunciation makes no difference.",
                ],
                "statistic": "42% of American adults have a religious identity different from the one in which they were raised (34% excluding switching among Protestant traditions) — the scale of departure that spiritual boundary-marking addresses (Pew Research Center, America's Changing Religious Landscape, 2015).",
                "move": "evidence that formal exclusion and shunning shatter families and wound doubters who needed patient conversation rather than a public ban.",
            },
        ],
    },
}


# ---------------------------------------------------------------------------
# 7. FORESCAPADES — STAGE C2: 3 NEW SPLIT TOPICS (xfo0120, xfo0121, xfo0122)
# ---------------------------------------------------------------------------

FORES_NEW_SPLITS = [
    {
        "after_id": "xfo0036",
        "topic": {
            "id": "xfo0120",
            "glyph": "M12 3c-4 6-6 9-6 12a6 6 0 0 0 12 0c0-3-2-6-6-12zm-2 12a2 2 0 0 0 2 2",
            "glyphLabel": "baptismal water drop",
            "name": "Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol",
            "risk": False,
            "source": "2026-12-16-gemineigh-fores-quest-geometry-migration-plan.md (split from xfo0036)",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "What does baptism actually do — regenerate and wash away sin, serve as a covenant sign and seal, or function as a symbolic testimony of faith?",
            "communities": [
                {"network": "Stack Exchange", "name": "Christianity Stack Exchange", "url": "https://christianity.stackexchange.com/"},
                {"network": "Reddit", "name": "r/Christianity", "url": "https://www.reddit.com/r/Christianity/"},
            ],
        },
        "poles": [
            {
                "key": "baptism-regenerates",
                "label": "Regenerative (washes & gives new birth)",
                "hovertip_text": "Baptism truly washes away sin and confers spiritual rebirth as an effectual instrument of God's grace.",
                "reasons": [
                    "Baptism washes away sin and gives new birth ('born of water and the Spirit', John 3:5; 'baptism now saves you', 1 Peter 3:21), conveying the very grace it signifies rather than merely illustrating a past decision.",
                    "Because grace is God's act first, an effectual sacrament anchors assurance outside the believer's shifting emotions: in crisis, one looks back to God's objective promise sealed in the water.",
                    "Catholic, Eastern Orthodox, Oriental Orthodox, and classical Lutheran confessions all teach that God genuinely works through the water and word to unite the baptized to Christ's death and resurrection.",
                ],
                "statistic": "The Catholic Church (1.405 billion baptized members, Vatican, June 30, 2023), the Orthodox churches (about 260 million in 2010 including Oriental Orthodox, Pew Research Center, 2017), and the Lutheran World Federation (78.4 million members, 2023) all teach baptismal regeneration — disclosed tradition proxies on distinct bases, not summed.",
                "move": "a showing that equating water baptism with new birth risks treating the rite as mechanical magic when baptized lives show no faith or transformation.",
            },
            {
                "key": "covenant-sign-and-seal",
                "label": "Covenant sign & seal",
                "hovertip_text": "Baptism genuinely signs and seals God's covenant promise, whose promised grace is realized by the Holy Spirit in God's appointed time through faith.",
                "inherit_from": ("xfo0036", "infant-baptism-sign-and-seal"),
            },
            {
                "key": "symbolic-testimony-only",
                "label": "Symbolic testimony",
                "hovertip_text": "Salvation is received by faith before water; baptism is an obedient outward symbol picturing union with Christ's death and resurrection.",
                "reasons": [
                    "Salvation is by grace through faith alone (Ephesians 2:8–9), as proven by the penitent thief on the cross who entered paradise unbaptized — water baptism therefore testifies to a saving faith already received.",
                    "Romans 6 pictures baptism as burial and rising with Christ: like a wedding ring, the ordinance publicly declares and celebrates a covenant commitment without itself generating the love it displays.",
                    "Keeping water symbolic guards the gospel against ritualism, ensuring nobody trusts an outward ceremony in place of living personal trust in Christ.",
                ],
                "statistic": "The Baptist World Alliance counts 53 million baptized believers in 283 conventions and unions (Baptist World Alliance, 2025, excluding the Southern Baptist Convention and unbaptized children) — a disclosed proxy for the major Christian family holding baptism as symbolic ordinance.",
                "move": "New Testament passages linking baptism directly to forgiveness and new life (Acts 2:38; 22:16; Titus 3:5; 1 Peter 3:21) that sound stronger than bare outward symbolism.",
            },
        ],
    },
    {
        "after_id": "xfo0043",
        "topic": {
            "id": "xfo0121",
            "glyph": "M9 12a4 4 0 1 1 6 0l-3 5-3-5zm6-5a3 3 0 0 1 4 4",
            "glyphLabel": "covenant rings",
            "name": "Sex Outside Marriage",
            "risk": False,
            "source": "2026-12-16-gemineigh-fores-quest-geometry-migration-plan.md (split from xfo0043)",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "Is sexual intimacy reserved strictly to formal marriage, permissible within committed covenant relationships, or governed by mutual consent and care?",
            "communities": [
                {"network": "Reddit", "name": "r/religion", "url": "https://www.reddit.com/r/religion/"},
                {"network": "Reddit", "name": "r/DebateReligion", "url": "https://www.reddit.com/r/DebateReligion/"},
            ],
        },
        "poles": [
            {
                "key": "reserved-to-formal-marriage",
                "label": "Reserved strictly to formal marriage",
                "hovertip_text": "Sexual union belongs exclusively within formal, publicly covenanted marriage — never before or outside it.",
                "reasons": [
                    "Across historic Judaism, Christianity, and Islam, sexual union is the bodily enactment of a public, lifelong covenant; detaching one-flesh intimacy from marriage separates bodily giving from total personal commitment.",
                    "Reserving sex to formal marriage protects vulnerable partners and children with legal, communal, and spiritual accountability rather than leaving intimacy to private, easily revocable promises.",
                    "Chastity before marriage trains self-mastery and fidelity, teaching couples to love one another as whole persons before binding themselves sexually.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "the pastoral reality of long-delayed modern marriage ages and deeply faithful unmarried partnerships, pressing whether formal ceremony alone defines moral legitimacy.",
            },
            {
                "key": "committed-covenant-relationships",
                "label": "Committed covenant relationships",
                "hovertip_text": "Sexual intimacy is morally grounded in mutual fidelity, exclusivity, and covenantal love — even prior to or without a formal civil or religious wedding.",
                "reasons": [
                    "What makes sexual intimacy sacred is fidelity, exclusivity, and steadfast mutual care — not a state license or wedding ceremony that historically did not exist in its modern form for most of biblical history.",
                    "For couples genuinely committed to one another's flourishing in an age of delayed legal marriage, ethical faithfulness and honesty matter more than waiting for an institutional certificate.",
                    "Distinguishing committed, exclusive love from casual exploitation preserves the heart of scriptural sexual ethics — honoring the partner as covenant neighbor rather than object.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "evidence that private intentions without public vows blur easily under stress, leaving no clear line between covenant commitment and open-ended cohabitation.",
            },
            {
                "key": "governed-by-consent-and-care",
                "label": "Governed by mutual consent & care",
                "hovertip_text": "Sexual ethics is governed by free informed consent, honesty, non-exploitation, and mutual care rather than marital status.",
                "reasons": [
                    "Holders argue that religious bans on non-marital sex arose largely from ancient patriarchal property and paternity concerns; today, moral harm is measured by coercion, deceit, or callousness, not by wedding status.",
                    "Centering sexual ethics on enthusiastic consent, dignity, and genuine care protects people far more directly than shame-based purity rules that can leave even married consent unexamined.",
                    "Consensual adult intimacy outside marriage can be joyful, honest, and mutually enriching when both partners treat each other with full respect and responsibility.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "a showing that consent alone is a thin moral floor — that casual intimacy can still leave emotional wounds, asymmetry, and attachment injuries even when both parties formally agreed.",
            },
        ],
    },
    {
        "after_id": "xfo0079",
        "topic": {
            "id": "xfo0122",
            "glyph": "M12 3v18M5 8h14M7 8l-2 6h4l-2-6zm10 0l-2 6h4l-2-6z",
            "glyphLabel": "freedom of conscience scales",
            "name": "Civil Penalties & Freedom to Leave",
            "risk": False,
            "source": "2026-12-16-gemineigh-fores-quest-geometry-migration-plan.md (split from xfo0079)",
            "widget": "trilinear-line",
            "archetype": "line",
            "question": "Should leaving a religion carry full civil freedom, civil or family-law consequences without capital punishment, or severe legal penalties under religious law?",
            "communities": [
                {"network": "Reddit", "name": "r/religion", "url": "https://www.reddit.com/r/religion/"},
                {"network": "Reddit", "name": "r/DebateReligion", "url": "https://www.reddit.com/r/DebateReligion/"},
            ],
        },
        "poles": [
            {
                "key": "full-civil-freedom-to-leave",
                "label": "Full civil freedom of conscience",
                "hovertip_text": "The state has no authority to punish religious exit; freedom to leave or change one's faith is an inviolable civil right.",
                "reasons": [
                    "'No compulsion in religion' (Qur'an 2:256) and modern Christian and Jewish affirmations of religious liberty converge: coerced belief produces hypocrites, not believers, and the state must never police conscience.",
                    "A faith that relies on civil penalties to retain its members confesses it cannot persuade freely; full legal freedom to leave protects the sincerity of everyone who chooses to stay.",
                    "Universal freedom of conscience protects religious minorities everywhere — including believers of one's own tradition living as minorities in other lands.",
                ],
                "statistic": "42% of American adults have a religious identity different from the one in which they were raised (34% excluding switching among Protestant traditions) (Pew Research Center, America's Changing Religious Landscape, 2015) — reflecting a legal environment of full civil freedom to leave or change faith.",
                "move": "the classical communal argument that in a polity explicitly constituted by sacred law, public renunciation threatens social cohesion rather than merely private opinion.",
            },
            {
                "key": "civil-disabilities-not-capital",
                "label": "Civil or family-law consequences, no capital penalty",
                "hovertip_text": "Capital punishment for private apostasy is rejected, while leaving the faith still carries legal effects in religious personal-status law (such as marriage or inheritance).",
                "reasons": [
                    "Many modern jurists and reformist scholars read classical apostasy capital rules as wartime treason penalties, rejecting execution for peaceful change of belief while retaining religious personal-status boundaries in marriage, custody, and inheritance.",
                    "Where family law is administered by confessional courts, exiting the religion naturally alters jurisdiction and inheritance rules within that religious legal community without imposing criminal violence.",
                    "This middle position preserves legal coherence for faith-based family institutions while upholding the inviolability of life and rejecting state executions for belief.",
                ],
                "statistic": "No reliable statistic found.",
                "move": "human-rights evidence that stripping marriage, custody, or inheritance rights acts as de facto civil coercion against conscience — or the classical jurist's case that Scripture and consensus establish a fixed penal sanction.",
            },
            {
                "key": "severe-legal-penalty-classical-law",
                "label": "Severe legal penalty under classical law",
                "hovertip_text": "Public apostasy from the faith carries severe legal sanctions (up to capital punishment) under classical religious jurisprudence.",
                "inherit_from": ("xfo0079", "excluded-penalty-severe"),
            },
        ],
    },
]
