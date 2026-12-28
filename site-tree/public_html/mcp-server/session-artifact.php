<?php
/* Shareable session artifact (Jason, 2026-12-27): a hosted,
   unguessable page for one session, under that map's
   subdirectory — https://capades.io/<map>/sessions/<hash>.html
   — with playback beats, common ground, and the open question.

   Storage choice (deploy-safe): the page bytes and metadata
   live OUTSIDE the docroot in capades-data/sessions/<map>/,
   the deploy-preserved tree (deploy-pull.sh backs it up and
   restores it; package-deploy.py never carries runtime files
   from it), and session-page.php serves them through the
   document-root rewrite. A static file written into
   public_html/<map>/sessions/ would survive today's overlay
   deploy, but a mirror-style deploy (the 2026-12-23 wipe)
   would silently kill every shared link, and a static file
   cannot enforce expiry or make revocation bite against a
   cache. The URL shape is exactly the map-subdirectory shape
   Jason asked for; only the bytes live in the protected tree.

   Privacy law, fail-closed at every step (hardened
   2026-12-27, Jason: participant tap, ever-private block,
   exact preview, 30-day TTL, participant withdraw):
   - Publish is explicit opt-in by the host (host_secret holder
     only, via cap_room_host_action) AND every NAMED
     non-host participant must have tapped consent on their
     own device for the EXACT preview (server consent ledger
     bound to the preview hash). A publish_consent flag in the
     host's payload means nothing on its own. Anyone who has
     not tapped, or who declined, cannot be named; the host
     may leave them unnamed in the aggregate instead. The
     host must be named too — a public page always has an
     accountable publisher, and opening the consent request
     is the host's own tap on the exact preview.
   - A room that EVER ran confidant/companion or a breakout
     never publishes, even after coercion back to everyday
     or reconvening whole-room: content shaped in a private
     phase cannot be laundered by a later mode.
   - Each consenting participant's device holds a withdraw
     secret (only its hash reaches the server); presenting
     it deletes the page without the host. Consent is
     withdrawable by the person who gave it.
   - Pages live at most 30 days.
   - Named seats must exist in the server-side participants
     snapshot (host_floor forwards it), must not be anonymous
     or console-only, and the printed name is the server-side
     seat name, never a payload-supplied string.
   - Veiled people are never named, never counted, never in
     any aggregate. Others are one aggregate count, derived
     server-side from the seats snapshot, and printed only
     when at least three (below that, "others joined too").
   - Confidant/companion (private reply modes) — current or
     ever — breakouts (current or ever), and the adult map
     never publish. A public link is not age-gated and not
     a private context.
   - Content is an allowlist: title, common ground, open
     question, agreements, commitments, parked questions,
     playback beats. Forbidden keys anywhere in the payload
     (transcript, ratings, profile, veiled/private/confidant/
     companion markers, emotion inference, contact details)
     reject the whole publish loudly, carryover-style.
   - The filename hash is 128 bits of randomness; the page is
     noindex, no-referrer, no-store. Anyone with the link can
     read it — the publish UI says so plainly. Revoke (host
     action, the one-time revoke token after the room is
     gone, or any named participant's withdraw secret)
     deletes the bytes; expiry deletes on next read. */

const CAP_SESSION_DEFAULT_TTL_DAYS = 30;
const CAP_SESSION_MAX_TTL_DAYS = 30;
const CAP_SESSION_MAX_ITEMS = 20;
const CAP_SESSION_MAX_BEATS = 40;
const CAP_SESSION_MAX_TEXT = 500;
const CAP_SESSION_MAX_BEAT_TEXT = 2000;
const CAP_SESSION_FORBIDDEN = ['transcript', 'raw_transcript',
    'rawTranscript', 'ratings', 'rating', 'profile', 'profiles',
    'profile_uuid', 'veiled', 'veil', 'private', 'confidant',
    'companion', 'emotion', 'emotions', 'sentiment', 'mood',
    'inferred_emotion', 'tone_score', 'contact', 'email',
    'about', 'basics', 'labels', 'ageLocation', 'terms'];
const CAP_SESSION_PRIVATE_VALUES = ['private', 'veiled',
    'confidant', 'companion'];

function cap_session_data_dir(): string {
    $override = getenv('CAP_SESSION_DATA_DIR');
    if (is_string($override) && $override !== '') return $override;
    return __DIR__ . '/../../capades-data/sessions';
}

function cap_session_valid_hash($v): bool {
    return is_string($v)
        && (bool)preg_match('/^[0-9a-f]{32}$/', $v);
}

function cap_session_paths(string $map, string $hash): array {
    $dir = cap_session_data_dir() . '/' . $map;
    return [$dir . '/' . $hash . '.html',
        $dir . '/' . $hash . '.json'];
}

function cap_session_url(string $map, string $hash): string {
    return 'https://capades.io/' . $map . '/sessions/'
        . $hash . '.html';
}

/* Recursive forbidden scan: a forbidden key, or an
   audience/context/mode field carrying a private value,
   anywhere in the payload refuses the publish. */
function cap_session_forbidden_hit($node): ?string {
    if (!is_array($node)) return null;
    foreach ($node as $k => $v) {
        if (is_string($k)
                && in_array($k, CAP_SESSION_FORBIDDEN, true)) {
            return $k;
        }
        if (is_string($k) && in_array($k,
                ['audience', 'context', 'mode', 'reply_mode'],
                true) && is_string($v)
                && in_array(strtolower($v),
                    CAP_SESSION_PRIVATE_VALUES, true)) {
            return $k . '=' . strtolower($v);
        }
        $hit = cap_session_forbidden_hit($v);
        if ($hit !== null) return $hit;
    }
    return null;
}

function cap_session_text($v, int $max): ?string {
    if (!is_string($v)) return null;
    $t = trim($v);
    if ($t === '' || mb_strlen($t) > $max) return null;
    return $t;
}

function cap_session_text_list($raw, int $maxItems,
        int $maxText): ?array {
    if ($raw === null) return [];
    if (!is_array($raw) || count($raw) > $maxItems) return null;
    $out = [];
    foreach ($raw as $item) {
        $t = cap_session_text($item, $maxText);
        if ($t === null) return null;
        $out[] = $t;
    }
    return $out;
}

/* Validate + normalize a publish payload against the room.
   Returns [artifact|null, error|null] where error is
   [code, error, description]. Pure apart from reading $room. */
function cap_session_validate(array $room, array $body): array {
    $err = fn(int $code, string $e, string $d) =>
        [null, [$code, $e, $d]];
    if (!empty($room['breakout'])
            || !empty($room['ever_breakout'])) {
        return $err(403, 'session_publish_forbidden',
            'a room that ran a breakout never publishes a '
            . 'session page, even after reconvening: '
            . 'subgroup talk was not whole-room talk');
    }
    if (!empty($room['ever_private_mode'])) {
        return $err(403, 'ever_private_not_publishable',
            'this room ran confidant/companion earlier; a '
            . 'session shaped in a private mode never '
            . 'publishes, even after switching to everyday');
    }
    $map = $room['skin'] ?? null;
    if (!cap_valid_skin_id($map)) {
        return $err(400, 'invalid_map',
            'the room has no valid map to publish under');
    }
    if (cap_is_adult_skin($map)) {
        return $err(403, 'adult_map_not_publishable',
            'the adult map never publishes a public page: '
            . 'a shareable link is not age-gated');
    }
    $replyMode = $room['config']['reply_mode'] ?? null;
    if (in_array($replyMode, ['confidant', 'companion'], true)) {
        return $err(403, 'private_mode_not_publishable',
            'confidant/companion sessions are private and '
            . 'never publish');
    }
    $raw = $body['session_artifact'] ?? null;
    if (!is_array($raw)) {
        return $err(400, 'invalid_session_artifact',
            'host_session_publish needs session_artifact '
            . '{host_opt_in, named, common_ground, '
            . 'open_question, beats}');
    }
    if (($raw['ever_private_or_breakout'] ?? null) === true) {
        return $err(403, 'ever_private_not_publishable',
            'the host phone reports this room ran a private '
            . 'mode or a breakout; it never publishes');
    }
    $hit = cap_session_forbidden_hit($raw);
    if ($hit !== null) {
        return $err(403, 'forbidden_field',
            'session pages never carry ' . $hit
            . '; remove it and publish again');
    }
    if (($raw['host_opt_in'] ?? null) !== true) {
        return $err(403, 'host_opt_in_required',
            'publishing is explicit opt-in: host_opt_in must '
            . 'be true, knowing anyone with the link can read '
            . 'the page');
    }
    $seats = $room['participants']['seats'] ?? null;
    if (!is_array($seats) || !$seats) {
        return $err(409, 'seats_not_reported',
            'the server has no participants snapshot for this '
            . 'room yet; publish fails closed until the host '
            . 'phone reports seats');
    }
    $bySeat = [];
    foreach ($seats as $seat) {
        if (is_array($seat) && is_string($seat['seat_id'] ?? null)) {
            $bySeat[$seat['seat_id']] = $seat;
        }
    }
    $namedRaw = $raw['named'] ?? null;
    if (!is_array($namedRaw) || !$namedRaw
            || count($namedRaw) > 50) {
        return $err(400, 'invalid_named',
            'named must list at least the host; every other '
            . 'named seat must tap consent on their own '
            . 'device for the exact preview');
    }
    $named = []; $seen = []; $hostNamed = false;
    foreach ($namedRaw as $entry) {
        if (!is_array($entry)) {
            return $err(400, 'invalid_named',
                'each named entry is {seat_id, '
                . 'publish_consent}');
        }
        $seatId = $entry['seat_id'] ?? null;
        if (!is_string($seatId) || !isset($bySeat[$seatId])) {
            return $err(403, 'named_seat_unknown',
                'a named seat is not in this room; publish '
                . 'fails closed');
        }
        if (isset($seen[$seatId])) {
            return $err(400, 'duplicate_named_seat',
                'a seat is named twice');
        }
        $seen[$seatId] = true;
        $seat = $bySeat[$seatId];
        if (!empty($seat['anonymous'])
                || !empty($seat['console_only'])) {
            return $err(403, 'named_seat_not_nameable',
                'anonymous and console-only seats are never '
                . 'named on a public page');
        }
        /* A payload flag is not consent. Named non-host
           seats are checked against the participant-tap
           ledger at publish; here we only shape the list. */
        if (($seat['role'] ?? '') === 'host') $hostNamed = true;
        /* Server-side seat name is authoritative. */
        $named[] = ['seat_id' => $seatId,
            'name' => (string)($seat['name'] ?? 'a participant'),
            'role' => (string)($seat['role'] ?? 'participant')];
    }
    if (!$hostNamed) {
        return $err(403, 'host_must_be_named',
            'the host publishes under their own name; a '
            . 'public page always has an accountable '
            . 'publisher');
    }
    /* Aggregate others, server-derived: admitted seats who
       are not named, not console-only, and not anonymous.
       Veiled people ride the snapshot as anonymous seats and
       are never counted, in any aggregate, ever. */
    $others = 0;
    foreach ($seats as $seat) {
        if (!is_array($seat) || !empty($seat['console_only'])
                || !empty($seat['anonymous'])) {
            continue;
        }
        if (!isset($seen[$seat['seat_id'] ?? ''])) $others++;
    }
    $title = array_key_exists('title', $raw)
        ? cap_session_text($raw['title'], 120) : null;
    if (array_key_exists('title', $raw) && $title === null) {
        return $err(400, 'invalid_title',
            'title must be 1-120 characters');
    }
    $mapTitle = array_key_exists('map_title', $raw)
        ? cap_session_text($raw['map_title'], 80) : null;
    if (array_key_exists('map_title', $raw)
            && $mapTitle === null) {
        return $err(400, 'invalid_map_title',
            'map_title must be 1-80 characters');
    }
    $commonGround = cap_session_text_list(
        $raw['common_ground'] ?? null,
        CAP_SESSION_MAX_ITEMS, CAP_SESSION_MAX_TEXT);
    $agreements = cap_session_text_list(
        $raw['agreements'] ?? null,
        CAP_SESSION_MAX_ITEMS, CAP_SESSION_MAX_TEXT);
    $commitments = cap_session_text_list(
        $raw['commitments'] ?? null,
        CAP_SESSION_MAX_ITEMS, CAP_SESSION_MAX_TEXT);
    $parked = cap_session_text_list($raw['parked'] ?? null,
        CAP_SESSION_MAX_ITEMS, CAP_SESSION_MAX_TEXT);
    if ($commonGround === null || $agreements === null
            || $commitments === null || $parked === null) {
        return $err(400, 'invalid_items',
            'common_ground, agreements, commitments and '
            . 'parked are lists of short strings');
    }
    $openQuestion = null;
    if (array_key_exists('open_question', $raw)
            && $raw['open_question'] !== null) {
        $openQuestion = cap_session_text(
            $raw['open_question'], CAP_SESSION_MAX_TEXT);
        if ($openQuestion === null) {
            return $err(400, 'invalid_open_question',
                'open_question must be 1-500 characters');
        }
    }
    $beats = [];
    $beatsRaw = $raw['beats'] ?? [];
    if (!is_array($beatsRaw)
            || count($beatsRaw) > CAP_SESSION_MAX_BEATS) {
        return $err(400, 'invalid_beats',
            'beats is a list of at most '
            . CAP_SESSION_MAX_BEATS . ' playback beats');
    }
    foreach ($beatsRaw as $beat) {
        if (!is_array($beat)) {
            return $err(400, 'invalid_beats',
                'each beat is {title, text, topic?}');
        }
        $beatTitle = cap_session_text($beat['title'] ?? null,
            120);
        $beatText = cap_session_text($beat['text'] ?? null,
            CAP_SESSION_MAX_BEAT_TEXT);
        $beatTopic = null;
        if (array_key_exists('topic', $beat)
                && $beat['topic'] !== null) {
            $beatTopic = cap_session_text($beat['topic'], 120);
            if ($beatTopic === null) {
                return $err(400, 'invalid_beats',
                    'beat topic must be 1-120 characters');
            }
        }
        if ($beatTitle === null || $beatText === null) {
            return $err(400, 'invalid_beats',
                'each beat needs a title and text');
        }
        $beats[] = ['title' => $beatTitle, 'text' => $beatText,
            'topic' => $beatTopic];
    }
    if (!$commonGround && $openQuestion === null && !$beats
            && !$agreements && !$commitments && !$parked) {
        return $err(400, 'empty_artifact',
            'nothing to publish yet: add common ground, an '
            . 'open question, or playback beats');
    }
    $ttlDays = $raw['ttl_days'] ?? CAP_SESSION_DEFAULT_TTL_DAYS;
    if (!is_int($ttlDays) || $ttlDays < 1
            || $ttlDays > CAP_SESSION_MAX_TTL_DAYS) {
        return $err(400, 'ttl_out_of_range',
            'ttl_days must be 1-' . CAP_SESSION_MAX_TTL_DAYS);
    }
    return [[
        'map' => $map,
        'title' => $title,
        'map_title' => $mapTitle
            ?? (ucfirst(substr($map, 0, -7)) . 'capades'),
        'named' => $named,
        'others_count' => $others,
        'common_ground' => $commonGround,
        'open_question' => $openQuestion,
        'agreements' => $agreements,
        'commitments' => $commitments,
        'parked' => $parked,
        'beats' => $beats,
        'ttl_days' => $ttlDays,
    ], null];
}

function cap_session_esc(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE,
        'UTF-8');
}

function cap_session_list_html(array $items): string {
    if (!$items) return '';
    $lis = '';
    foreach ($items as $item) {
        $lis .= '<li>' . cap_session_esc($item) . '</li>';
    }
    return '<ul>' . $lis . '</ul>';
}

/* The static page. Self-contained: no external assets, no
   trackers, playback stepped by a small inline script and
   fully readable without it. */
function cap_session_render(array $a, int $createdAt,
        int $expiresAt): string {
    $mapTitle = cap_session_esc($a['map_title']);
    $title = cap_session_esc($a['title']
        ?? ('A ' . $a['map_title'] . ' session'));
    $date = gmdate('F j, Y', $createdAt);
    $expiry = gmdate('F j, Y', $expiresAt);
    $names = array_map(fn($n) => cap_session_esc($n['name']),
        $a['named']);
    $who = implode(', ', $names);
    if ($a['others_count'] >= 3) {
        $who .= ', and ' . $a['others_count']
            . ' others in aggregate';
    } elseif ($a['others_count'] > 0) {
        $who .= ', and others who joined too';
    }
    $sections = '';
    if ($a['common_ground']) {
        $sections .= '<section><h2>⊙ Common ground</h2>'
            . cap_session_list_html($a['common_ground'])
            . '</section>';
    }
    if ($a['open_question'] !== null) {
        $sections .= '<section><h2>The open question</h2>'
            . '<p class="open-q">'
            . cap_session_esc($a['open_question'])
            . '</p></section>';
    }
    foreach ([['agreements', 'Agreements'],
            ['commitments', 'Commitments'],
            ['parked', 'Parked questions']] as [$key, $label]) {
        if ($a[$key]) {
            $sections .= '<section><h2>' . $label . '</h2>'
                . cap_session_list_html($a[$key])
                . '</section>';
        }
    }
    $playback = '';
    if ($a['beats']) {
        $beatHtml = '';
        foreach ($a['beats'] as $i => $beat) {
            $beatHtml .= '<article class="beat" data-beat="'
                . $i . '"><p class="beat-kicker">Beat '
                . ($i + 1) . ' of ' . count($a['beats'])
                . ($beat['topic'] !== null
                    ? ' · ' . cap_session_esc($beat['topic'])
                    : '')
                . '</p><h3>'
                . cap_session_esc($beat['title']) . '</h3><p>'
                . cap_session_esc($beat['text'])
                . '</p></article>';
        }
        $playback = '<section><h2>Playback</h2>'
            . '<p class="hint">Step through how the '
            . 'conversation moved, one beat at a time.</p>'
            . '<div id="beats">' . $beatHtml . '</div>'
            . '<div class="controls" hidden id="controls">'
            . '<button type="button" id="prev">← Back</button>'
            . '<span id="progress" aria-live="polite"></span>'
            . '<button type="button" id="next">Next →</button>'
            . '</div></section>'
            . '<script>(function(){var beats=[].slice.call('
            . 'document.querySelectorAll(".beat"));'
            . 'if(beats.length<2)return;var i=0,'
            . 'c=document.getElementById("controls"),'
            . 'p=document.getElementById("progress"),'
            . 'prev=document.getElementById("prev"),'
            . 'next=document.getElementById("next");'
            . 'c.hidden=false;function show(n){'
            . 'i=Math.max(0,Math.min(beats.length-1,n));'
            . 'beats.forEach(function(b,j){b.hidden=j!==i;});'
            . 'p.textContent=(i+1)+" / "+beats.length;'
            . 'prev.disabled=i===0;'
            . 'next.disabled=i===beats.length-1;}'
            . 'prev.onclick=function(){show(i-1);};'
            . 'next.onclick=function(){show(i+1);};'
            . 'document.addEventListener("keydown",'
            . 'function(e){if(e.key==="ArrowLeft")show(i-1);'
            . 'if(e.key==="ArrowRight")show(i+1);});'
            . 'show(0);})();</script>';
    }
    return '<!DOCTYPE html><html lang="en"><head>'
        . '<meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width,'
        . ' initial-scale=1">'
        . '<meta name="robots" content="noindex,nofollow">'
        . '<meta name="referrer" content="no-referrer">'
        . '<title>' . $title . ' — ' . $mapTitle . '</title>'
        . '<style>body{font-family:Georgia,serif;'
        . 'background:#14101d;color:#ece7f5;margin:0;'
        . 'padding:2rem 1rem;line-height:1.6}'
        . 'main{max-width:42rem;margin:0 auto}'
        . 'h1{font-size:1.9rem;line-height:1.25}'
        . 'h2{font-size:1.15rem;margin-top:2.2rem;'
        . 'color:#c9b8ff}h3{margin:.2rem 0}'
        . '.kicker,.hint,.beat-kicker{color:#a79fc0;'
        . 'font-size:.9rem}.open-q{font-size:1.25rem;'
        . 'font-style:italic}.beat{background:#1e1830;'
        . 'border:1px solid #352b52;border-radius:.75rem;'
        . 'padding:1rem 1.25rem;margin:.75rem 0}'
        . '.controls{display:flex;gap:1rem;'
        . 'align-items:center;justify-content:space-between;'
        . 'margin-top:.75rem}button{background:#352b52;'
        . 'color:#ece7f5;border:0;border-radius:.5rem;'
        . 'padding:.5rem 1rem;cursor:pointer;font:inherit}'
        . 'button:disabled{opacity:.4;cursor:default}'
        . 'a{color:#c9b8ff}footer{margin-top:3rem;'
        . 'color:#a79fc0;font-size:.85rem}</style></head>'
        . '<body><main>'
        . '<p class="kicker">' . $mapTitle . ' · ' . $date
        . '</p><h1>' . $title . '</h1>'
        . '<p>With ' . $who . '.</p>'
        . '<p class="hint">Interactive perspective mapping '
        . 'for adaptive, AI-facilitated conversation — a room '
        . 'where a conversation can see and remember itself. '
        . 'This page is the part of one session its named '
        . 'participants agreed to share.</p>'
        . $sections . $playback
        . '<footer><p>Published with the consent of everyone '
        . 'named here — each person agreed to this exact '
        . 'page. Anyone with this link can read it; it is '
        . 'not listed or indexed. The host, or anyone named '
        . 'here, can take it down at any time, and it '
        . 'expires on ' . $expiry . '.</p>'
        . '<p><a href="https://capades.io/">FlexCapades</a>'
        . '</p></footer></main></body></html>';
}

function cap_session_write_atomic(string $path,
        string $bytes): bool {
    $dir = dirname($path);
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) return false;
    $tmp = $path . '.tmp.' . bin2hex(random_bytes(6));
    if (@file_put_contents($tmp, $bytes, LOCK_EX) === false) {
        return false;
    }
    @chmod($tmp, 0600);
    if (!@rename($tmp, $path)) {
        @unlink($tmp);
        return false;
    }
    return true;
}

function cap_session_delete(string $map, string $hash): bool {
    if (!cap_valid_skin_id($map)
            || !cap_session_valid_hash($hash)) return false;
    [$html, $meta] = cap_session_paths($map, $hash);
    $gone = true;
    foreach ([$html, $meta] as $file) {
        if (is_file($file) && !@unlink($file)) $gone = false;
    }
    return $gone;
}

function cap_session_read_meta(string $map,
        string $hash): ?array {
    if (!cap_valid_skin_id($map)
            || !cap_session_valid_hash($hash)) return null;
    [, $metaPath] = cap_session_paths($map, $hash);
    if (!is_file($metaPath)) return null;
    $meta = json_decode((string)file_get_contents($metaPath),
        true);
    return is_array($meta) ? $meta : null;
}


/* ---- Participant-tap consent ledger (2026-12-27) ----
   The host opens a consent request with the exact artifact
   they want to publish; the server normalizes it, hashes
   the normalized preview, and stores the ledger on the
   room. Each named non-host participant taps consent (or
   decline) from their own device against that hash, and
   their device keeps a withdraw secret whose hash rides
   the tap. Publish re-validates the artifact, recomputes
   the hash, and refuses unless it matches the ledger and
   every named seat consented. Changing any item, name, or
   the TTL changes the hash and voids prior taps. */
const CAP_SESSION_CONSENT_TTL_SECONDS = 1800;

function cap_session_preview_hash(array $artifact): string {
    $canonical = [
        'map' => $artifact['map'],
        'title' => $artifact['title'],
        'map_title' => $artifact['map_title'],
        'named' => array_map(fn($n) => [
            'seat_id' => $n['seat_id'], 'name' => $n['name'],
            'role' => $n['role']], $artifact['named']),
        'others_count' => $artifact['others_count'],
        'common_ground' => $artifact['common_ground'],
        'open_question' => $artifact['open_question'],
        'agreements' => $artifact['agreements'],
        'commitments' => $artifact['commitments'],
        'parked' => $artifact['parked'],
        'beats' => $artifact['beats'],
        'ttl_days' => $artifact['ttl_days'],
    ];
    return hash('sha256', (string)json_encode($canonical,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}

function cap_session_consent_state(array $room): ?array {
    $ledger = $room['session_consent'] ?? null;
    if (!is_array($ledger)
            || time() >= (int)($ledger['expires_at'] ?? 0)) {
        return null;
    }
    $consented = []; $declined = [];
    foreach (($ledger['consents'] ?? []) as $seatId => $c) {
        if (!empty($c['declined'])) $declined[] = $seatId;
        else $consented[] = $seatId;
    }
    return [
        'preview_hash' => $ledger['preview_hash'],
        'named_seat_ids' => $ledger['named_seat_ids'],
        'consented_seat_ids' => $consented,
        'declined_seat_ids' => $declined,
        'expires_at' => (int)$ledger['expires_at'],
        'preview' => $ledger['preview'],
    ];
}

/* Host opens (or re-opens) the consent request. Re-opening
   with different content voids every prior tap: consent
   was for the old preview, not this one. */
function cap_host_session_consent_open(array &$store,
        array $room, string $roomId, array $body): array {
    [$artifact, $error] = cap_session_validate($room, $body);
    if ($error !== null) {
        return ['_code' => $error[0], 'error' => $error[1],
            'error_description' => $error[2]];
    }
    $hash = cap_session_preview_hash($artifact);
    $prior = $room['session_consent'] ?? null;
    $consents = [];
    if (is_array($prior)
            && ($prior['preview_hash'] ?? null) === $hash
            && time() < (int)($prior['expires_at'] ?? 0)) {
        $consents = $prior['consents'] ?? [];
    }
    foreach ($artifact['named'] as $n) {
        if (($n['role'] ?? '') === 'host') {
            /* Opening the request on the exact preview is
               the host's own tap. */
            $consents[$n['seat_id']] = ['at' => time(),
                'via' => 'host_preview'];
        }
    }
    $ledger = [
        'preview_hash' => $hash,
        'named_seat_ids' => array_column($artifact['named'],
            'seat_id'),
        'preview' => $artifact,
        'consents' => $consents,
        'opened_at' => time(),
        'expires_at' => time()
            + CAP_SESSION_CONSENT_TTL_SECONDS,
    ];
    $store['rooms'][$roomId]['session_consent'] = $ledger;
    $state = cap_session_consent_state(
        $store['rooms'][$roomId]);
    return ['session_consent' => $state];
}

/* Participant tap, direct from their device (room_code is
   the room-membership gate every guest already holds).
   First tap per seat wins; a decline is final for this
   preview. The withdraw secret never leaves the device —
   only its sha256 hash is stored. */
function cap_session_consent_tap(array &$store, array $body): array {
    $code = (string)($body['room_code'] ?? '');
    $seatId = (string)($body['seat_id'] ?? '');
    $previewHash = (string)($body['preview_hash'] ?? '');
    $declined = ($body['declined'] ?? null) === true;
    $withdrawHash = $body['withdraw_hash'] ?? null;
    $roomId = null; $room = null;
    foreach (($store['rooms'] ?? []) as $id => $r) {
        if (($r['room_code'] ?? '') === $code
                && ($r['status'] ?? '') === 'open'
                && ($r['expires_at'] ?? 0) > time()) {
            $roomId = $id; $room = $r; break;
        }
    }
    $refuse = ['_code' => 403, 'error' => 'consent_refused',
        'error_description' => 'no open consent request '
            . 'matches this room, seat, and preview'];
    if ($room === null) return $refuse;
    $ledger = $room['session_consent'] ?? null;
    if (!is_array($ledger)
            || time() >= (int)($ledger['expires_at'] ?? 0)
            || !hash_equals((string)($ledger['preview_hash']
                ?? ''), $previewHash)
            || !in_array($seatId,
                $ledger['named_seat_ids'] ?? [], true)) {
        return $refuse;
    }
    if (isset($ledger['consents'][$seatId])) {
        return ['session_consent' => cap_session_consent_state(
            $room), 'deduped' => true];
    }
    if (!$declined
            && !(is_string($withdrawHash)
                && preg_match('/^[0-9a-f]{64}$/',
                    $withdrawHash))) {
        return ['_code' => 400, 'error' => 'invalid_withdraw_hash',
            'error_description' => 'a consent tap carries '
                . 'the sha256 hash of the withdraw secret '
                . 'your device keeps'];
    }
    $store['rooms'][$roomId]['session_consent']['consents']
        [$seatId] = $declined
        ? ['at' => time(), 'declined' => true]
        : ['at' => time(), 'via' => 'participant_tap',
            'withdraw_hash' => $withdrawHash];
    return ['session_consent' => cap_session_consent_state(
        $store['rooms'][$roomId])];
}

/* What a room member's device may read: the open consent
   preview (content destined for a public page, shown so
   the tap is informed) and the live artifact, if any, so
   a named participant can withdraw from their own device. */
function cap_session_consent_status(array $store,
        array $body): array {
    $code = (string)($body['room_code'] ?? '');
    foreach (($store['rooms'] ?? []) as $room) {
        if (($room['room_code'] ?? '') === $code
                && ($room['status'] ?? '') === 'open'
                && ($room['expires_at'] ?? 0) > time()) {
            $published = $room['session_artifact'] ?? null;
            return [
                'session_consent' =>
                    cap_session_consent_state($room),
                'published' => is_array($published) ? [
                    'map' => $published['map'] ?? null,
                    'hash' => $published['hash'] ?? null,
                    'url' => $published['url'] ?? null,
                    'expires_at' =>
                        $published['expires_at'] ?? null,
                ] : null,
            ];
        }
    }
    return ['_code' => 404, 'error' => 'room_not_found',
        'error_description' => 'no open room with that code'];
}

/* Participant withdraw after publish: the secret their
   device kept at consent time deletes the page, no host
   needed. Unknown page, unknown seat, and wrong secret
   answer identically. */
function cap_session_withdraw(string $map, string $hash,
        string $seatId, string $secret): bool {
    $meta = cap_session_read_meta($map, $hash);
    if ($meta === null || $secret === '') return false;
    $expected = $meta['withdraw_hashes'][$seatId] ?? null;
    if (!is_string($expected)
            || !hash_equals($expected, hash('sha256', $secret))) {
        return false;
    }
    return cap_session_delete($map, $hash);
}

/* Host publish. One live artifact per room: republishing
   mints a fresh hash and deletes the previous page, so a
   room never leaves orphan public pages behind. */
function cap_host_session_publish(array &$store, array $room,
        string $roomId, array $body): array {
    [$artifact, $error] = cap_session_validate($room, $body);
    if ($error !== null) {
        return ['_code' => $error[0], 'error' => $error[1],
            'error_description' => $error[2]];
    }
    /* Participant-tap ledger: the artifact must be the exact
       preview every named person consented to. */
    $ledger = $room['session_consent'] ?? null;
    $previewHash = cap_session_preview_hash($artifact);
    if (!is_array($ledger)
            || time() >= (int)($ledger['expires_at'] ?? 0)
            || !hash_equals((string)($ledger['preview_hash']
                ?? ''), $previewHash)) {
        return ['_code' => 403, 'error' => 'consent_preview_mismatch',
            'error_description' => 'open a consent request '
                . 'for this exact preview first; every named '
                . 'participant taps consent on their own '
                . 'device, and any change voids prior taps'];
    }
    $withdrawHashes = [];
    foreach ($artifact['named'] as $n) {
        $consent = $ledger['consents'][$n['seat_id']] ?? null;
        if (!is_array($consent) || !empty($consent['declined'])) {
            return ['_code' => 403, 'error' => 'consent_missing',
                'error_description' => $n['name']
                    . ' has not tapped consent for this exact '
                    . 'preview on their own device; leave '
                    . 'them unnamed or wait for their tap'];
        }
        if (is_string($consent['withdraw_hash'] ?? null)) {
            $withdrawHashes[$n['seat_id']] =
                $consent['withdraw_hash'];
        }
    }
    $now = time();
    $expiresAt = $now + $artifact['ttl_days'] * 86400;
    $hash = bin2hex(random_bytes(16));
    $revokeToken = cap_token(32);
    $html = cap_session_render($artifact, $now, $expiresAt);
    $meta = [
        'v' => 1,
        'map' => $artifact['map'],
        'hash' => $hash,
        'created_at' => $now,
        'expires_at' => $expiresAt,
        'room_id_hash' => cap_hash($roomId),
        'host_secret_hash' => $room['host_secret_hash'] ?? '',
        'revoke_token_hash' => cap_hash($revokeToken),
        'named_seat_ids' => array_column($artifact['named'],
            'seat_id'),
        'withdraw_hashes' => $withdrawHashes,
        'preview_hash' => $previewHash,
    ];
    [$htmlPath, $metaPath] = cap_session_paths(
        $artifact['map'], $hash);
    if (!cap_session_write_atomic($htmlPath, $html)
            || !cap_session_write_atomic($metaPath,
                (string)json_encode($meta))) {
        cap_session_delete($artifact['map'], $hash);
        return ['_code' => 500, 'error' => 'publish_failed',
            'error_description' => 'the session page could '
                . 'not be written; nothing was published'];
    }
    $prior = $room['session_artifact'] ?? null;
    if (is_array($prior)
            && is_string($prior['map'] ?? null)
            && is_string($prior['hash'] ?? null)
            && $prior['hash'] !== $hash) {
        cap_session_delete($prior['map'], $prior['hash']);
    }
    $url = cap_session_url($artifact['map'], $hash);
    unset($store['rooms'][$roomId]['session_consent']);
    $store['rooms'][$roomId]['session_artifact'] = [
        'map' => $artifact['map'], 'hash' => $hash,
        'url' => $url, 'expires_at' => $expiresAt,
    ];
    return ['session_artifact' => [
        'url' => $url,
        'map' => $artifact['map'],
        'hash' => $hash,
        'expires_at' => $expiresAt,
        /* Shown once: lets the host revoke after the room
           itself is gone. Stored only as a hash. */
        'revoke_token' => $revokeToken,
        'named' => array_column($artifact['named'], 'name'),
        'others_count' => $artifact['others_count'],
    ]];
}

/* Host revoke while the room lives. The hash may be omitted
   (the room's current artifact is revoked); a named hash
   must belong to this room. */
function cap_host_session_revoke(array &$store, array $room,
        string $roomId, array $body): array {
    $current = $room['session_artifact'] ?? null;
    $map = is_string($body['map'] ?? null) ? $body['map']
        : ($current['map'] ?? null);
    $hash = is_string($body['hash'] ?? null) ? $body['hash']
        : ($current['hash'] ?? null);
    if (!is_string($map) || !is_string($hash)
            || !cap_valid_skin_id($map)
            || !cap_session_valid_hash($hash)) {
        return ['_code' => 400, 'error' => 'invalid_revoke',
            'error_description' => 'host_session_revoke needs '
                . 'the artifact map and hash, or a room with '
                . 'a published artifact'];
    }
    $meta = cap_session_read_meta($map, $hash);
    if ($meta !== null
            && !hash_equals((string)($meta['room_id_hash']
                ?? ''), cap_hash($roomId))) {
        return ['_code' => 403, 'error' => 'not_your_artifact',
            'error_description' => 'that session page belongs '
                . 'to another room'];
    }
    cap_session_delete($map, $hash);
    if (is_array($current)
            && ($current['hash'] ?? null) === $hash) {
        unset($store['rooms'][$roomId]['session_artifact']);
    }
    return ['session_artifact' => ['revoked' => true,
        'map' => $map, 'hash' => $hash]];
}

/* Standalone revoke with the one-time token, for after the
   room has expired. Unknown hash and wrong token answer
   identically. */
function cap_session_revoke_with_token(string $map,
        string $hash, string $token): bool {
    $meta = cap_session_read_meta($map, $hash);
    if ($meta === null || $token === ''
            || !hash_equals((string)($meta['revoke_token_hash']
                ?? ''), cap_hash($token))) {
        return false;
    }
    return cap_session_delete($map, $hash);
}

/* Serve one page. Returns [status, html|null]; expired pages
   delete themselves on read. Unknown, revoked, and expired
   are indistinguishable. */
function cap_session_serve(string $map, string $hash): array {
    $meta = cap_session_read_meta($map, $hash);
    if ($meta === null) return [404, null];
    if (time() >= (int)($meta['expires_at'] ?? 0)) {
        cap_session_delete($map, $hash);
        return [404, null];
    }
    [$htmlPath] = cap_session_paths($map, $hash);
    if (!is_file($htmlPath)) return [404, null];
    $html = file_get_contents($htmlPath);
    return $html === false ? [404, null] : [200, $html];
}
