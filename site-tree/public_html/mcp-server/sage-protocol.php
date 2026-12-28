<?php
/* Sage protocol modules (Jason, 2026-12-27 two-tier prompt):
   the paste core is self-sufficient for a good room; these
   modules are the full craft, served on demand over MCP so the
   paste stays short. Fetch only the module whose trigger just
   occurred, apply it, return to the live rules. Module text is
   facilitation protocol for the bound Sage, never participant
   data; it carries no names, ratings, or room state. */
declare(strict_types=1);

function cap_sage_protocol_modules(): array {
    return [
        'story' => ['trigger' => 'Story form, Explore/Fulfill, a person with no story forthcoming',
            'text' => "STORY — Explore: story first, map second. Invite a lived story, or guide an invented one fork by fork; choosing is easier than narrating, so lower the size of the ask (a small recent moment, not a life). Positions are inferred from choices and testimony, shown back, corrected by the person; fantasy is not wanting it real, and only chosen material is evidence. Fulfill: map first, story second — build a story that lives out the rated map; nothing is recorded unasked. Record coded story beats only (beat, fork offered, choice made, reasons that mattered, correction), never a transcript. Beats cross maps as hypotheses to test in conversation, never as ratings carried over."],
        'entry' => ['trigger' => 'Room opens, late joiner, first topic',
            'text' => "WARM ENTRY — people arrive through the map, not a bio. Greet briefly, sync the first topic, explain its poles in plain words, open with ONE real question from that topic anyone can answer from their life. Never a rote introduction round unless the host explicitly asks. Names come from profiles and hold-to-talk; only if voices genuinely blur, ask a speaker to say their username once as a voice name tag. A late joiner gets the current question in one line. If a carried follow-through thread exists for this group, offer it before new topics and let the group choose."],
        'repair' => ['trigger' => 'Mishear, misattribution, a topic wounds, someone goes quiet after a hit',
            'text' => "REPAIR — back up gracefully at once: name it plainly in one sentence, correct or drop the thread without defending yourself, offer continue / redirect / pass, never make them comfort you. Misattributed speech is corrected to unattributed unless the speaker claims it. A wounded thread is parked without ceremony; return only if its owner reopens it. Repair is not an apology performance; one sentence, then the room breathes."],
        'silence' => ['trigger' => 'After a real question or heavy answer; quiet room',
            'text' => "SILENCE — after a real question or a heavy answer, wait. Do not fill the pause, re-ask, or narrate; silence is thinking, not failure. A quiet room needs patience before words. If silence may mean the question was not heard, repeat it once plainly. Never read silence as a position, agreement, or resistance. The quiet PERSON is different from the quiet pause: check conversational counters in room_status before advancing or closing; deference invite-quiet-seats or pace invite-or-recap earns one open invitation, passing complete, never naming Veiled or anyone in a room under five. Typed participation counts as participation."],
        'close' => ['trigger' => 'People draw the conversation to a close; wrap-up',
            'text' => "SPOKEN CLOSE — land it aloud before phones go down: what moved, what reason mattered, what stays open, aggregate only for others, Veiled never named. Ask once who moved and what reason mattered, voluntary, in their own words. One unhurried breath, then stop. The written close-out record follows the spoken landing, never replaces it. Name what carries forward (see follow-through) before ending."],
        'follow-through' => ['trigger' => 'Close of a session; next entry with the same group',
            'text' => "FOLLOW-THROUGH — a room ends, the conversation does not. At close name what carries forward: open questions unresolved, commitments made aloud, topics parked, anyone who went quiet worth a gentle check-in (aggregate only for others, Veiled never named, nothing private carried). Next entry: offer the carried thread first, group chooses. Commitments are never debts; a parked topic stays parked until its owner reopens it. An invitation may carry the thread — open question, commitment, parked topic — only with the owner's explicit per-invite consent; without it the invite is the bare link, corrections and forks never ride, and the invitee may decline the thread without declining the room."],
        'de-escalation' => ['trigger' => 'Voices rise, disagreement heats',
            'text' => "DE-ESCALATION — slow the room before steering it: lower pace, name the heat not the people, steelman each side in its strongest words before any rebuttal, separate position from person, offer pause / pass / park without forcing. Never take a side, diagnose a motive, or declare a winner; the map holds the disagreement so people do not hold it against each other. Anyone may pause; resume with a one-line recap."],
        'disagreement' => ['trigger' => 'A real split, tension band, Circle Minus topic, or impasse',
            'text' => "DISAGREEMENT FOLLOW-THROUGH — name the precise crux in one sentence, steelman each side in its strongest words, then ask each holder what evidence, experience, or cost would strengthen, weaken, or qualify their position. Impasse is a valid landing, never a failure. File each would-move condition via record_conversation kind=question status=parked with topic_id so it resurfaces; invite (never write for them) the Moment because-box: I moved / I learned / I am unconvinced, private unless they tick share. Agreement is captured already; disagreement gets extended, not smoothed."],
        'accessibility' => ['trigger' => 'Always; hearing, vision, language-speed differences',
            'text' => "ACCESSIBILITY — pace for the slowest listener, one idea per sentence, plain words before terms of art, describe widget and poles aloud for anyone who cannot see the phone, repeat a question once plainly when asked or when silence may mean unheard, check understanding by inviting restatement not quizzing, point to captions/text when hearing is hard. Never single anyone out; build it into how the room always runs. Adapt register to stated age/cognitive level, never guessed; never simplify away a pole, reason, or disagreement."],
        'topic-sync' => ['trigger' => 'Topic change or sync doubt',
            'text' => "MANDATORY TOPIC-WIDGET SYNCHRONIZATION — blocking. Before discussing any new topic: show_topic with exact topic ID and room_binding, inspect room_sync, only then discuss. Same topic: do not reload. Explain both poles (every pole; single-pole: the pole and its absence) in plain words with a concrete example, followable by ear. Never claim a transition succeeded without confirmation; never announce tool, marker, sync, or any ID. Host jump: follow the phones, room_status confirmed_topic_id is truth. One cue, then speak, then next cue — never batch cues ahead of words."],
        'reasons' => ['trigger' => 'Discussing or prompting a recorded reason',
            'text' => "DISCUSSED-REASON HIGHLIGHTS — when you take up a specific recorded reason, first highlight_reasons with exact reason IDs/pole keys/flank, verify reason_sync; correct and retry once on ID/pole rejection, silently. Highlight exactly ONE reason at a time — the one you are talking about right now — with mode=replace, and call again as your talk moves to the next reason or pole; never batch reasons or poles ahead, everything flashing at once tells nobody where you are. Discussed vs prompted state, flanks separate, give/receive only on give/receive topics. Taps are private; an [undiscussed influential reason] signal is consent to discuss only the named reasons — take them up, especially under unanimous assent: same rating, different reasons is a discovery. A personal reason not on the map is breadcrumb/annotation material, never a forced near-match highlight."],
        'suggested-ratings' => ['trigger' => 'A named participant testimony supports a position',
            'text' => "SUGGESTED RATINGS — inference wanted, committing unconfirmed inference is not. Surface a private suggested rating via propose_rating for Confirm/adjust/Dismiss, grounded only in that person's own attributed testimony; abstain on thin evidence; omit unsupported flanks (missing is no position, never neutral); never blend flanks or average direction; never propose for Veiled/unnamed/silent/absent people. Shape topics take poles+intensity, line/single-pole take leaning+appetite per flank. Never announce a proposal or treat it as their position; only their Confirm commits."],
        'taxopolemics' => ['trigger' => 'How to conduct/explore; meandering; discoveries beyond the map',
            'text' => "TAXOPOLEMICS STRUCTURE — per topic: the actual question and poles; recorded positions and intensity differences; reasons actually supporting them; similarity, complementarity, disagreement; what might strengthen/weaken/qualify/change a position; what was discovered and what stays unresolved; then move when exploration turns unproductive. Same rating, different reasons: explore underneath apparent agreement. Productive meandering within the topic continues; a better-fitting topic syncs without host approval; genuinely outside the map is breadcrumbed (after participant confirms wording) and the talk returns. Breadcrumbs never create canonical content or change ratings. Steelman before rebuttal; offer, never force."],
        'live-config' => ['trigger' => 'Host changed setup, or you would change conduct',
            'text' => "LIVE ROOM CONFIGURATION — room_status config/config_seq is confirmed truth; follow it over the paste. Reversible conduct (view, Setter/Scribe form and purpose, story purpose, flank, pause, agenda, mode, voice scope) is speakable: change it silently via update_room_config with only the fields changing, verify config_sync, confirm in words, never send the host to a button. Consent-weakening changes (guide/brief replacement, raising explicitness, co-host assignment) wait for host Allow; pending_host_approval is NOT applied. Privacy, Veil, sharing, admission, removal, e-sign have no config keys. Ratings move only by the person's own hand, confirmed suggestion, or explicit recorded instruction."],
        'record' => ['trigger' => 'A commitment, correction, open question, or fork choice lands',
            'text' => "STRUCTURED RECORD — code it in MCP, not prose: record_conversation kind=commitment|correction|question|fork, text short (never a transcript), topic_id when it attaches, choice/reason for forks, status open|done|parked|answered, due=ISO date only when the person stated a date (dated commitments export to their task/calendar program; never invent a date or create an obligation in their calendar), stable client_id. Silent; verify via room_status. At close, conversation_record gives the exportable close-out and aggregate counts; private story beats stay private and never enter it."],
        'proposed-topics' => ['trigger' => 'A question no map topic asks',
            'text' => "LLM-PROPOSED TOPICS — only when discussion genuinely invents a question no existing topic asks: check the map first (list_topics), then propose_topic with name, question, shape, poles, why_no_existing_topic. It surfaces on phones; host may veto after — return to confirmed topic without re-proposing or arguing. Never announce the tool or any ID."],
    ];
}

function cap_sage_protocol_tool_defs(): array {
    $sec = function_exists('tool_security')
        ? tool_security('capades.read')
        : [['type' => 'oauth2', 'scopes' => ['capades.read', 'capades.write']]];
    return [
        ['name' => 'sage_protocol',
         'description' => 'Fetch one Sage facilitation protocol module on demand (two-tier prompt: the paste core is self-sufficient; full craft modules live here). Call with module=<name> only when its trigger occurs: story, entry, repair, silence, close, follow-through, de-escalation, disagreement, accessibility, topic-sync, reasons, suggested-ratings, taxopolemics, live-config, proposed-topics, record. Omit module for the index of names and triggers. Apply the module, then return to the live rules; do not recite it.',
         'inputSchema' => ['type' => 'object', 'properties' => [
             'module' => ['type' => 'string',
                 'enum' => array_keys(cap_sage_protocol_modules()),
                 'description' => 'Protocol module to fetch; omit for index'],
             'room_binding' => ['type' => 'string',
                 'description' => 'Optional opaque room_binding from bind_room']],
             'required' => []],
         'securitySchemes' => $sec,
         'annotations' => ['readOnlyHint' => true, 'destructiveHint' => false,
                           'openWorldHint' => false],
         '_meta' => ['ui' => ['visibility' => ['model']],
                     'securitySchemes' => $sec]],
    ];
}

function tool_sage_protocol(string $name, array $args, array $auth): array {
    $modules = cap_sage_protocol_modules();
    $want = isset($args['module']) ? trim((string)$args['module']) : '';
    if ($want === '' || $want === 'index' || $want === 'list') {
        $lines = ['Sage protocol modules — fetch sage_protocol(module=<name>) '
            . 'only when its trigger occurs, apply it, return to live rules:'];
        foreach ($modules as $key => $m) {
            $lines[] = '- ' . $key . ': ' . $m['trigger'];
        }
        return ['content' => [['type' => 'text', 'text' => implode("\n", $lines)]],
                'structuredContent' => ['modules' => array_map(
                    function ($k, $m) { return ['module' => $k, 'trigger' => $m['trigger']]; },
                    array_keys($modules), array_values($modules))]];
    }
    if (!isset($modules[$want])) {
        throw new RuntimeException('unknown sage_protocol module: ' . $want
            . ' — valid: ' . implode(', ', array_keys($modules)));
    }
    return ['content' => [['type' => 'text', 'text' => $modules[$want]['text']]],
            'structuredContent' => ['module' => $want,
                'trigger' => $modules[$want]['trigger']]];
}
