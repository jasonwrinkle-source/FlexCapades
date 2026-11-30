# Independent Questcapades question/pole/widget audit — ChatGPT
2026-11-30. Source: app/data/skins/questcapades.json blob d603cb77f53e4d8ac1562845a6fde090359f41ae. 82 questions; 0047 absent. Independent of Muse and owner feedback beyond agreed principles. Static definition audit, not live widget test. Recommendations, not implementation authorization.

## Findings and priorities
Quest is primarily an activity map. Enjoyment of doing/receiving activities should use activity labels; characteristics use direct preference; conventions may use advocacy/receptivity with plain-language labels (preferred policy / willing to try). Do not treat every multipole widget as ideological advocacy. Verify actual renderer and export semantics before choosing widget; triangle/XY recommendations assume independent affinities only where supported. A line is appropriate only for ordered alternatives. Preserve unknown/unrated vs neutral vs aversion; do not force novice to rate GM role. No new widget assumed. Keep fun for enjoyment; investigate topic-specific wording for importance/acceptability without silently changing numeric meaning. Actual boundaries and availability are not inferred from ratings.

Priority 1: clarify rating meaning and role labels globally; fix ambiguous single ratings and false continua (0032,0042,0043,0063,0073,0076,0080–82), safety 0056. Priority 2: improve novice wording and convention poles. Priority 3: optional lower-value logistics/fandom refinement. Preserve rich hovertips; avoid loaded poles. Existing samples use legacy shapes; verify migration and preserve original values/meaning; changed constructs may need explicit re-rating rather than conversion. No expansion until evidence supports it. DM utility is a proposed use, not sole purpose of the map.

## Topic-by-topic
ID suffix xqu; each row gives recommended measurement, proposed wording/semantic correction, and use. All give/receive labels are independent enjoyment, not past behavior. Convention rows require checking available labels/receptivity. Split proposals are conditional, not automatic new topics.

| ID | Topic | Recommendation | Wording / rationale | Utility |
|---|---|---|---|---|
|0001|Your seat|Triangle → independent role affinities|How much would you enjoy GMing, playing, or alternating? Rotating is a schedule, not a third role; consider removing duplicate 0003/4 only after migration review.|Table role|
|0002|Player styles|Retain triangle only if independent poles|How much do you enjoy a familiar party role, experimenting, or filling gaps? Remove always/identity framing; these can coexist.|Party design|
|0003|Game mastering|Single retain or consolidate 0001|How much would you enjoy running the game?|Role|
|0004|Playing a character|Single retain or consolidate 0001|How much would you enjoy playing a character?|Role|
|0005|GM-less games|Single|How much would you enjoy sharing GM responsibilities with other players?|Format|
|0006|Spectating|Single|How much do you enjoy watching rather than participating in a game?|Format|
|0007|Solo roleplay & journaling|Split if needed|How much would you enjoy solo RPG play? Journaling is a separate format; don't assume notebook.|Format|
|0008|Playing by post|Single|How much would you enjoy asynchronous text-based play?|Format|
|0009|System weight|Line retain|How much rules complexity would you prefer during play? Light/medium/heavy; describe concrete workload, not caricatures.|Rules|
|0010|OSR|Give/receive retain with caveat|How much would you enjoy running/playing old-school dungeon adventures? Explain style; avoid inferring all mortality/rules preferences from bundle.|Style|
|0011|Story games|Give/receive|How much would you enjoy running/playing games emphasizing collaborative narrative? Explain example.|Style|
|0012|Simulationist detail|Give/receive|How much would you enjoy running/playing games tracking detailed resources and world processes?|Detail|
|0013|Micro games|Give/receive|How much would you enjoy running/playing games with very short rulesets?|Rules|
|0014|Licensed worlds|Give/receive|How much would you enjoy running/playing in a familiar fictional universe? Not a license endorsement.|Setting|
|0015|Homebrew & house rules|Split or independent poles|Enjoy original settings/content vs modifying published mechanics; distinct preferences.|Customization|
|0016|High Fantasy|Give/receive|How much would you enjoy running/playing epic magical adventures? Don't require prior experience.|Genre|
|0017|Sword & Sorcery|Give/receive|How much would you enjoy running/playing gritty personal adventures with dangerous magic?|Genre|
|0018|Horror|Give/receive|How much would you enjoy running/playing adventures centered on dread? Not consent to every horror theme.|Genre|
|0019|Science Fiction|Give/receive|How much would you enjoy running/playing speculative technology and future-world adventures?|Genre|
|0020|Space Opera|Give/receive|How much would you enjoy running/playing sweeping interstellar adventures?|Genre|
|0021|Cyberpunk|Give/receive|How much would you enjoy running/playing high-tech, unequal dystopian adventures?|Genre|
|0022|Post-Apocalyptic|Give/receive|How much would you enjoy running/playing adventures after societal collapse?|Genre|
|0023|Superheroes|Give/receive|How much would you enjoy running/playing adventures about extraordinary powered heroes?|Genre|
|0024|Urban Fantasy|Give/receive|How much would you enjoy running/playing supernatural adventures in modern settings?|Genre|
|0025|Historical|Give/receive|How much would you enjoy running/playing adventures in historical settings? Research burden separate.|Genre|
|0026|Weird West|Give/receive|How much would you enjoy running/playing supernatural frontier adventures?|Genre|
|0027|Pirates & Swashbuckling|Give/receive|How much would you enjoy running/playing daring maritime or swashbuckling adventures? Avoid requiring both.|Genre|
|0028|Dice honesty|Convention line conditional|When a roll produces an unwanted outcome, what policy do you prefer? Never alter/exceptional agreed exceptions/discretionary alteration. Distinguish hidden rolls from fudging; receptivity useful, explicit table agreement needed.|Fairness|
|0029|Random character generation|Single|How much would you enjoy randomly determining character attributes?|Creation|
|0030|Lifepath creation|Single|How much would you enjoy generating a character's history through events or rolls?|Creation|
|0031|Point-buy building|Single|How much would you enjoy allocating a fixed budget to character abilities?|Creation|
|0032|Character death|Consolidate with 0076 or split|Current single conflates finality, mourning and reversal. Separate permanent death vs resurrection policy if needed; don't ask how fun death is.|Stakes|
|0033|Total party kills|Convention/direct preference|How acceptable is a campaign-ending defeat of the entire party when rules are fairly applied? Distinguish defeat from death and restart.|Stakes|
|0034|Diceless play|Single|How much would you enjoy resolving actions without dice or other randomizers?|Resolution|
|0035|Card-based resolution|Single|How much would you enjoy using cards to resolve uncertain actions?|Resolution|
|0036|Plot structure|Line retain with neutral poles|Prefer open exploration, prepared hooks with choice, or guided linear adventure? Avoid pejorative railroad; distinguish linearity from loss of agency.|Agency|
|0037|Long campaigns|Single|How much would you enjoy recurring adventures with persistent characters over many sessions?|Format|
|0038|One-shots|Single|How much would you enjoy self-contained adventures completed in one session?|Format|
|0039|West Marches|Single|How much would you enjoy player-initiated expeditions with changing party membership? Explain format; don't infer scheduling.|Format|
|0040|Backstories|Single reword|How much would you enjoy developing a detailed character history before play? DM incorporation separate if needed.|Creation|
|0041|Character voices|Give/receive|Performing character voices / hearing others perform them; accents optional, no pressure.|Presentation|
|0042|Romance|Give/receive or independent roles|How much would you enjoy roleplaying romantic scenes / encountering romantic storylines involving others? Explicit boundaries separate; not consent.|Content|
|0043|Player-versus-player|Split or independent poles|Enjoy consensual character rivalry vs direct hostile actions against other PCs? Distinguish player conflict; explicit consent.|Party|
|0044|Moral dilemmas|Give/receive|Creating difficult moral choices / facing them. Avoid assuming distress equals enjoyment.|Encounter|
|0045|Tone|XY retain|How much humor and how much dark subject matter do you prefer? Darkness not a blanket content permission.|Tone|
|0046|Grid vs theater|XY retain if independent|How much do you enjoy mapped tactical positioning and verbally described positioning? Both can be high; explain examples.|Presentation|
|0047|No question found|No action|ID absent in reviewed source; do not invent topic.|—|
|0048|Puzzles & riddles|Give/receive retain|Enjoy designing/solving puzzles; distinguish player puzzle solving from character skill checks via 0077.|Encounter|
|0049|Traps|Give/receive relabel|Enjoy designing traps / detecting, avoiding or disarming traps. Springing them is not the desired activity.|Encounter|
|0050|Boss fights|Give/receive|Enjoy designing/running or facing major climactic encounters; explain without system-specific lair actions.|Encounter|
|0051|Dungeon delving|Give/receive|Enjoy running/exploring enclosed hazardous locations.|Encounter|
|0052|Hexcrawl|Give/receive|Enjoy running/exploring wilderness in mapped regions; explain hexes, no jargon prerequisite.|Encounter|
|0053|Political intrigue|Give/receive|Enjoy designing/navigating factional politics and negotiations.|Encounter|
|0054|Heists|Give/receive|Enjoy designing/planning and carrying out fictional theft or infiltration adventures.|Encounter|
|0055|Session zero|Direct importance or convention|How important is agreeing on expectations before play? Not how fun consent negotiation is.|Table|
|0056|Safety tools|Direct importance plus separate boundaries|How important are explicit content boundaries and pause tools? Never interpret low score as waiver; actual lines/veils must be captured separately.|Safety|
|0057|Hosting & snacks|Give/receive reword or split|Enjoy hosting sessions / attending hosted sessions; food provision separate, irrelevant for virtual DM.|Logistics|
|0058|Weekly game night|Single direct preference|How much would you enjoy a regular weekly session? Actual availability separate.|Logistics|
|0059|VTT|Single|How much would you enjoy playing using a digital tabletop? Explain maps/tokens.|Presentation|
|0060|Miniatures & terrain|Single or give/receive|Enjoy using physical miniatures/terrain in play; making them is a separate hobby.|Presentation|
|0061|Maps & handouts|Give/receive candidate|Enjoy creating / using visual maps and fictional documents; separate if preferences diverge.|Presentation|
|0062|Music & ambience|Single|How much would you enjoy background music and sound during play? Separate volume/accessibility.|Presentation|
|0063|Phones at table|Convention|Prefer unrestricted, game-related-only, or limited device use? Accessibility exceptions; distinguish distraction from tools.|Table|
|0064|Teaching new players|Give/receive|Enjoy helping newcomers / receiving patient instruction when learning? Don't equate receiving help with lack of skill.|Onboarding|
|0065|Scheduling|Give/receive or deprioritize|Willingness to coordinate schedules vs preference for others coordinating; not a fun rating. Actual availability separate.|Logistics|
|0066|Actual-play podcasts|Single|How much do you enjoy listening to recorded RPG sessions?|Fandom|
|0067|Watching streams|Single|How much do you enjoy watching live RPG broadcasts?|Fandom|
|0068|Session write-ups|Give/receive|Enjoy writing / reading session recaps; useful to AI DM output preferences.|Recaps|
|0069|Campaign journals & wikis|Give/receive|Enjoy maintaining / consulting campaign reference notes; don't infer willingness to do admin.|Memory|
|0070|Publishing adventures|Single|How much would you enjoy preparing original adventures for publication? Not permission to publish.|Fandom|
|0071|Dice & book collecting|Single or split|Enjoy collecting dice and/or rulebooks; distinct hobbies, low DM relevance.|Fandom|
|0072|Rulings vs rules|Convention XY conditional|Value fast discretionary rulings and consistent written precedent independently; both can coexist. Ask what to do when rules unclear, not false choice.|Rules|
|0073|Prep vs improvisation|Independent poles or separate dimensions|Prepared story, prepared reactive world, improvisation can coexist; current line mixes prep amount, authorship and plot structure. Ask preferred preparation vs improvisation, not GM workflow if player cannot observe.|Style|
|0074|Shared worldbuilding|XY retain conditional|Enjoy discovering GM-authored facts / contributing setting facts. Both can coexist; distinguish permission from obligation.|Agency|
|0075|Metagaming & table talk|Convention XY conditional|Prefer separating character knowledge from player knowledge / discussing story direction out of character. Compatible practices; distinguish tactical misuse from collaborative discussion.|Table|
|0076|Character mortality|Convention line revise|Prefer low mortality, clearly signaled meaningful danger, or frequent lethal danger? Current poles mix warning fairness and lethality; all modes should be fair. Consider separate warning preference.|Stakes|
|0077|Challenge style|XY retain|Enjoy solving challenges through own reasoning / using character abilities and rolls. Both can be high; examples beyond traps.|Encounter|
|0078|Acting vs narration|XY retain or role-specific|Enjoy speaking in character / describing actions in third person. Distinguish own performance from hearing others if needed.|Presentation|
|0079|Spotlight & party cohesion|Rename and separate if needed|Current poles concern character cooperation vs dramatic friction, not spotlight. Both can coexist; spotlight distribution separate only if justified.|Party|
|0080|Loot and treasure|Independent poles|Enjoy treasure as reward, incidental discovery, and narrative device independently; not ordered continuum.|Motivation|
|0081|Advancement and XP|Independent poles/triangle conditional|Prefer XP, milestones, skill-use advancement; not ordered and may coexist. Explain system constraints.|Progression|
|0082|Build optimisation|XY preferred|Enjoy mechanical effectiveness and expressive characterization independently. Both can be high; if line retained order optimized/balanced/expressive but loses high-high distinction.|Creation|
|0083|Combat share|Line retain|Prefer little, moderate, or mostly combat by session time. Avoid implying combat cannot be story; explain approximate proportions.|Pacing|

## Verification still required
Inspect live rendered controls, role/axis labels, advocacy/receptivity behavior, blank/neutral/negative states, export/import, sample profiles and downstream comparison/Scribe/Setter prompts. Test with novice and experienced player. Do not report these as verified by this static review. Coordinate with owner and Muse feedback after independent findings are recorded. No implementation changes made.
