    // An annotation is a free-text personal note —
    // what this person wants remembered about a topic, a pole, or a
    // reason — independent of predicted ratings and reason weights.
    // Three scopes, one line each:
    //   topic-id | stated | text
    //   topic-id | pole:<pole-key> | stated | text
    //   topic-id | reason:<reason-id> | stated | text
    // The block is optional: only annotations the talk actually drew
    // out. Each annotation is 255 characters or fewer, scope tag
    // included — an overlong one is rejected whole, never truncated.
    // Basis is stated if the person said it in their own words, or
    // inferred if it follows from what they said.


    // Predicted-annotations parser — the <<<ANNOTATIONS_START>>> /
    // <<<ANNOTATIONS_END>>> block. One line per annotation, in one of
    // three scopes:
    //   topic-id | stated | text                 (topic-level)
    //   topic-id | pole:<key> | stated | text    (pole-level)
    //   topic-id | reason:<id> | stated | text   (reason-level)
    // Strict, fail-closed, mirroring the ratings/reasons parsers: a
    // malformed block or an unknown id rejects the WHOLE block — never
    // a partial write. Returns { delimited, invalid, annotations,
    // error }. annotations: [{ topicId, label, scope, target, basis,
    // text, stored, profileName }]. scope is "topic" | "pole" |
    // "reason"; target is the pole key or reason id (null for topic).
    // stored is the note text as it will be written (scope tag +
    // text for pole/reason, plain text for topic). The stored note is
    // capped at 255 characters (owner ruling 2026-12-11): an
    // overlength annotation is rejected with an actionable error
    // naming the topic and the length — never silently truncated. A
    // duplicate scope keeps the last one, per person. A missing
    // annotation is not malformed — it just has no suggestion. The
    // block is independent: a bad annotations block never voids a
    // good ratings or reasons block, or the reverse. validProfiles
    // (optional): PROFILE sections, as in the ratings block.
    // reasonLookup (optional): reason id -> { topicId } for
    // validating reason-level annotations.
    function sxParsePredictedAnnotations(rawText, validTopics, reasonLookup, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<ANNOTATIONS_START>>>";
        var closeTag = "<<<ANNOTATIONS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, annotations: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, annotations: [], error: "The annotations block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, annotations: [], error: "The annotations block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        if (!body) return { delimited: true, invalid: true, annotations: [], error: "The annotations block is empty." };
        // Named form (2026-12-13): one named person may carry a
        // PROFILE section too (a receipt naming someone with no
        // loaded profile) — the section must name that person.
        // Unnamed lines still belong to the sole named person.
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var annotations = [], invalid = null, seen = {};
        var currentProfile = null;
        body.split(/\r?\n/).forEach(function (line) {
            if (invalid) return;
            line = line.trim();
            if (!line) return;
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { invalid = "A PROFILE line appears in a one-person talk — there is only one person here."; return; }
                var pname = pm[1].trim();
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pname.toLowerCase(); });
                if (hits.length !== 1) { invalid = "Unknown person in the annotations: " + pname + "."; return; }
                currentProfile = hits[0];
                return;
            }
            if (multi && !currentProfile) { invalid = "An annotation appears before any PROFILE line — each annotation must sit under the person who said it."; return; }
            var parts = line.split("|").map(function (p) { return p.trim(); });
            var tid, scope, target, basis, text;
            if (parts.length === 3) {
                tid = parts[0]; basis = parts[1]; text = parts[2];
                scope = "topic"; target = null;
            } else if (parts.length === 4) {
                tid = parts[0]; basis = parts[2]; text = parts[3];
                var scopePart = parts[1];
                var poleM = scopePart.match(/^pole\s*:\s*(.+)$/i);
                var reasonM = scopePart.match(/^reason\s*:\s*(.+)$/i);
                if (poleM) { scope = "pole"; target = poleM[1].trim(); }
                else if (reasonM) { scope = "reason"; target = reasonM[1].trim(); }
                else { invalid = "An annotation scope must be pole:<key> or reason:<id> (" + tid + ")."; return; }
            } else {
                invalid = "Each annotation line must have three or four parts: topic-id | stated | text, or topic-id | pole:<key> | stated | text, or topic-id | reason:<id> | stated | text.";
                return;
            }
            if (basis !== "stated" && basis !== "inferred") { invalid = "An annotation basis must be stated or inferred (" + tid + ")."; return; }
            var info = validTopics && validTopics[tid];
            if (!info) { invalid = "Unknown topic in the annotations: " + tid + "."; return; }
            if (scope === "pole" && (info.poles || []).indexOf(target) < 0) { invalid = "Unknown pole for " + tid + ": " + target + "."; return; }
            if (scope === "reason") {
                var rinfo = reasonLookup && reasonLookup[target];
                if (!rinfo || rinfo.topicId !== tid) { invalid = "Unknown reason for " + tid + ": " + target + "."; return; }
            }
            if (!text) { invalid = "An annotation is missing its text (" + tid + ")."; return; }
            var stored = (scope === "topic") ? text : ("[" + scope + ":" + target + "] " + text);
            if (stored.length > 255) { invalid = "An annotation for " + tid + " is " + stored.length + " characters — the limit is 255. Shorten it and paste again."; return; }
            var entry = { topicId: tid, label: info.label || tid, scope: scope, target: target, basis: basis, text: text, stored: stored, profileName: currentProfile || (named && !multi ? validProfiles[0] : null) };
            var dupKey = (entry.profileName || "") + "\0" + tid + "\0" + scope + "\0" + (target || "");
            if (seen[dupKey] !== undefined) annotations[seen[dupKey]] = entry; else { seen[dupKey] = annotations.length; annotations.push(entry); }
        });
        if (invalid) return { delimited: true, invalid: true, annotations: [], error: invalid };
        if (!annotations.length) return { delimited: true, invalid: true, annotations: [], error: "The annotations block has no usable lines." };
        return { delimited: true, invalid: false, annotations: annotations, error: null };
    }


    // Future-questions parser (owner ruling 2026-12-14) — the
    // <<<FUTURE_QUESTIONS_START>>> / <<<FUTURE_QUESTIONS_END>>>
    // block: questions for pondering from the close of the
    // conversation, recorded with the profile so the next
    // conversation (any AI) opens from them. One line per
    // question: topic-id | the question, under PROFILE sections
    // where the receipt carries them. Partial acceptance like
    // ratings: a bad line is rejected by name, good lines land.
    function sxParseFutureQuestions(rawText, validTopics, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<FUTURE_QUESTIONS_START>>>";
        var closeTag = "<<<FUTURE_QUESTIONS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, questions: [], rejections: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, questions: [], rejections: [], error: "The future-questions block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, questions: [], rejections: [], error: "The future-questions block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var questions = [], rejections = [], currentProfile = null;
        body.split(/\r?\n/).forEach(function (line) {
            line = line.trim();
            if (!line) return;
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { rejections.push({ error: "A PROFILE line appears in a one-person future-questions block." }); return; }
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pm[1].trim().toLowerCase(); });
                if (hits.length !== 1) { rejections.push({ error: "Unknown person in the future questions: " + pm[1].trim() + "." }); return; }
                currentProfile = hits[0];
                return;
            }
            if (multi && !currentProfile) { rejections.push({ error: "A future question appears before any PROFILE line." }); return; }
            var bar = line.indexOf("|");
            if (bar < 0) { rejections.push({ error: "Each future question must be topic-id | the question (" + line.slice(0, 60) + ")." }); return; }
            var tid = line.slice(0, bar).trim();
            var q = line.slice(bar + 1).trim().slice(0, 500);
            var info = validTopics && validTopics[tid];
            if (!info) { rejections.push({ error: "Unknown topic in the future questions: " + tid + "." }); return; }
            if (!q) { rejections.push({ error: "A future question for " + tid + " is empty." }); return; }
            questions.push({ topicId: tid, label: info.label || tid, question: q, profileName: currentProfile || (named && !multi ? validProfiles[0] : null) });
        });
        if (!questions.length) return { delimited: true, invalid: true, questions: [], rejections: rejections, error: rejections.length ? rejections[0].error : "The future-questions block is empty." };
        return { delimited: true, invalid: false, questions: questions, rejections: rejections, error: null };
    }

    // Story-beats parser (Jason, 2026-12-27 01:54): coded story
    // record, never a transcript. One line per beat:
    // topic-id | beat | fork: ... | choice: ... |
    // reasons: id,id | correction: ... | purpose: explore
    function sxParseStoryBeats(rawText, validTopics, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<STORY_BEATS_START>>>", closeTag = "<<<STORY_BEATS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, beats: [], rejections: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, beats: [], rejections: [], error: "The story-beats block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, beats: [], rejections: [], error: "The story-beats block is not properly closed." };
        var multi = !!(validProfiles && validProfiles.length > 1), named = !!(validProfiles && validProfiles.length);
        var beats = [], rejections = [], currentProfile = null;
        src.slice(sIdx + openTag.length, eIdx).split(/\r?\n/).forEach(function (line) {
            line = line.trim(); if (!line) return;
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { rejections.push({ error: "A PROFILE line appears in a one-person story-beats block." }); return; }
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pm[1].trim().toLowerCase(); });
                if (hits.length !== 1) { rejections.push({ error: "Unknown person in the story beats: " + pm[1].trim() + "." }); return; }
                currentProfile = hits[0]; return;
            }
            if (multi && !currentProfile) { rejections.push({ error: "A story beat appears before any PROFILE line." }); return; }
            var parts = line.split("|").map(function (x) { return x.trim(); });
            var tid = parts[0], info = validTopics && validTopics[tid];
            if (!info) { rejections.push({ error: "Unknown topic in the story beats: " + tid + "." }); return; }
            if (!parts[1]) { rejections.push({ error: "A story beat for " + tid + " is empty." }); return; }
            var b = { topicId: tid, label: info.label || tid, beat: parts[1].slice(0,240), fork: "", choice: "", reasons: [], correction: "", purpose: "explore", profileName: currentProfile || (named && !multi ? validProfiles[0] : null) };
            parts.slice(2).forEach(function (seg) {
                var m = seg.match(/^(fork|choice|reasons|correction|purpose)\s*:\s*(.*)$/i); if (!m) return;
                var k = m[1].toLowerCase(), v = m[2].trim();
                if (k === "reasons") b.reasons = v.split(",").map(function (x) { return x.trim().slice(0,160); }).filter(Boolean).slice(0,24);
                else if (k === "purpose") b.purpose = ["explore","fulfill","discussion"].includes(v.toLowerCase()) ? v.toLowerCase() : "explore";
                else b[k] = v.slice(0, k === "correction" ? 300 : 240);
            });
            beats.push(b);
        });
        if (!beats.length) return { delimited: true, invalid: true, beats: [], rejections: rejections, error: rejections.length ? rejections[0].error : "The story-beats block is empty." };
        return { delimited: true, invalid: false, beats: beats, rejections: rejections, error: null };
    }

    // The scope key for a pending annotation: topic + scope + target.
    // A topic may carry several pending annotations at once (one per
    // scope), so the pending map is keyed by this, not by topic id.
    function sxAnnotationScopeKey(topicId, scope, target) {
        return String(topicId || "") + "|" + String(scope || "topic") + "|" + String(target || "");
    }

    // The note text as it will be written for a pending annotation:
    // scope tag + text for pole/reason, plain text for topic. The tag
    // is what keeps the scope in the plain-string notes store.
    function sxAnnotationStoredText(scope, target, text) {
        var t = String(text == null ? "" : text).trim();
        if (scope === "pole" || scope === "reason") return "[" + scope + ":" + String(target || "") + "] " + t;
        return t;
    }

    // Valid topics for the predicted-ratings parser: the topic label
    // and the assignment keys its shape actually uses. Named-pole,
    // monopole, switchbox, slider and multi-pole topics use their
    // named pole keys; give/receive topics use give and receive; a
    // trilinear-line topic uses only "line" — its named appendix rows
    // are spectrum positions and reasons, not independent assignment
    // keys. Shape is authoritative over any stale recorded keys, so
    // the appendix, compact voice lines, instruction and parser all
    // teach and accept exactly the same grammar.
    function sxMapTalkValidTopics(topicIds, extraProfileIds) {
        var out = {};
        var topics = sxMapTalkTopics();
        var byId = {};
        topics.forEach(function (t) { byId[t.id] = t; });
        var catalog = (typeof window !== "undefined" && window.SX) ? window.SX.SX_SKIN_TOPICS : null;
        var catalogById = {};
        if (Array.isArray(catalog)) catalog.forEach(function (x) { if (x && x.id) catalogById[x.id] = x; });
        (topicIds || []).forEach(function (tid) {
            var t = byId[tid];
            if (!t) return;
            var entry = catalogById[tid] || null;
            var cfg = null;
            try { if (typeof sxWidgetConfig === "function") cfg = sxWidgetConfig(tid); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1004", e); }
            var widget = (cfg && cfg.widget) || (entry && entry.widget) || "";
            var poleSet = {};
            // Single topics (2026-12-12): one pole only — "self"
            // where the catalog names no pole (Quest/Dance/Sex
            // singles, research pole self, labelled "this
            // appeals"), else that one named pole. The shape is
            // authoritative: the give/receive fallback a bare
            // widget config supplies for these topics is wrong
            // and must never reach the grammar or the parser.
            var isSingle = widget !== "trilinear-line" &&
                (widget === "monopole-slider" || (!!entry && (entry.type === "single" || entry.widget === "monopole-slider")));
            if (widget === "trilinear-line") {
                poleSet.line = true;
            } else if (isSingle) {
                widget = "monopole-slider";
                var soleKey = (entry && entry.poles && entry.poles[0] && entry.poles[0].key) ||
                    (cfg && cfg.poleKeys && cfg.poleKeys[0]) || "self";
                poleSet[soleKey] = true;
            } else {
                var collectFrom = function (pid) {
                    try {
                        if (typeof sxDecodeTopicStance !== "function") return;
                        var stance = sxDecodeTopicStance(tid, pid);
                        if (stance && stance.shape && stance.shape.widget === "trilinear-line") {
                            widget = "trilinear-line";
                            poleSet = { line: true };
                            return;
                        }
                        if (widget === "trilinear-line") return;
                        var keys = (stance && stance.shape && stance.shape.poleKeys && stance.shape.poleKeys.length)
                            ? stance.shape.poleKeys
                            : ((stance && stance.shape && stance.shape.keys) || []);
                        keys.forEach(function (k) { if (k && k !== "line") poleSet[k] = true; });
                    } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1038", e); }
                };
                try {
                    var ref = SX.sxMapTalkReference;
                    if (ref && ref.ratings) Object.keys(ref.ratings).forEach(collectFrom);
                } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1043", e); }
                // Personal Scribe (owner order 2026-12-11): the cast are
                // real profiles, not archetype voices, so their recorded
                // stance shapes supply the valid pole keys too. The
                // widget config is the fallback for a topic a cast member
                // has not rated yet — its pole keys are the topic's own.
                (extraProfileIds || []).forEach(function (pid) { collectFrom(pid); });
                if (widget !== "trilinear-line") {
                    // Full map (2026-12-12): a topic nobody has rated still
                    // has its own assignment keys in the widget config —
                    // that is what makes a discussed-but-unrated topic
                    // predictable. Monopole config keys are ["give"], so
                    // its one named pole comes from poleKeys; every other
                    // named shape's keys are its assignment keys.
                    var cfgKeys = [];
                    if (cfg) cfgKeys = (cfg.widget === "monopole-slider" && cfg.poleKeys && cfg.poleKeys.length)
                        ? cfg.poleKeys : (cfg.keys || cfg.poleKeys || []);
                    cfgKeys.forEach(function (k) { if (k && k !== "line") poleSet[k] = true; });
                }
                // Activity topics carry no widget config; give/receive
                // are their pole keys (the catalog says so).
                if (!Object.keys(poleSet).length && entry) {
                    if (entry.type === "give_receive") { poleSet.give = true; poleSet.receive = true; }
                    else if (Array.isArray(entry.poles)) entry.poles.forEach(function (pl) { if (pl.key) poleSet[pl.key] = true; });
                }
            }
            out[tid] = { label: t.label, poles: Object.keys(poleSet), widget: widget, single: !!isSingle };
        });
        return out;
    }

    // Predicted-ratings parser — the <<<PREDICTED_RATINGS_START>>> /
    // <<<PREDICTED_RATINGS_END>>> block, one line per topic,
    // "topic-id | pole@advocacy=value, pole@receptivity=value,
    // appetite@advocacy=value, appetite@receptivity=value | reason"
    // (line@advocacy=value / line@receptivity=value on line topics;
    // this-appeals@advocacy=value / this-appeals@receptivity=value
    // on single topics,
    // whose one pole is self, labelled "this appeals" — never
    // give/receive; give=value, receive=value,
    // appetite@give=value, appetite@receive=value on give/receive
    // topics). Appetite is each flank's intensity, in the grammar;
    // reason-field "appetites adv +42 rec +8" from older receipts
    // is still parsed into the same appetites. Partial acceptance
    // (2026-12-12): a bad line rejects that line only, named in
    // rejections; valid lines still land on deck. invalid means
    // nothing usable survived. Returns { delimited, invalid,
    // predictions, rejections, error }. predictions: [{ topicId,
    // label, poles, receptivity, appetites, reason, profileName }].
    // A duplicate topic keeps the last one.
    // validProfiles (optional): when more than one user is in the
    // conversation, the block may carry PROFILE: <name> section
    // lines; each prediction is filed under that name
    // (entry.profileName, canonical case). Lines before any PROFILE
    // line are malformed, and an unknown PROFILE name is malformed,
    // fail-closed. Without validProfiles the form is exactly as
    // before (profileName null on every entry).
    function sxParsePredictedRatings(rawText, validTopics, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<PREDICTED_RATINGS_START>>>";
        var closeTag = "<<<PREDICTED_RATINGS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, predictions: [], rejections: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, predictions: [], rejections: [], error: "The predicted-ratings block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, predictions: [], rejections: [], error: "The predicted-ratings block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        if (!body) return { delimited: true, invalid: true, predictions: [], rejections: [], error: "The predicted-ratings block is empty." };
        // Partial acceptance (2026-12-12): one bad line rejects
        // that line only, named in rejections — the valid lines
        // still land on deck. invalid means nothing usable
        // survived (or the block structure itself is broken).
        var predictions = [], rejections = [], seen = {};
        // Named form (2026-12-13): validProfiles with one name is a
        // receipt that names its one person (matched, or new — a
        // profile is created for them at the Hot List door). Their
        // PROFILE section is accepted; unnamed lines are theirs.
        // Lines under an unknown/archetype PROFILE section reject
        // by name, never file under someone else.
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var currentProfile = null, profileBroken = false;
        body.split(/\r?\n/).forEach(function (rawLine) {
            var line = rawLine.trim();
            if (!line) return;
            function reject(msg) { rejections.push({ line: line, error: msg }); }
            var mm = line.match(/^MAP\s*:\s*(\S+)\s*$/i);
            if (mm) {
                var expected = "";
                try { expected = activeSkinId() || ""; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1132", e); }
                if (expected && mm[1].toLowerCase() !== String(expected).toLowerCase()) reject("Receipt names map " + mm[1] + " but this is " + expected + " — not applied to the wrong map.");
                return;
            }
            // PROFILE: <name> — starts that person's predictions.
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { reject("A PROFILE line appears in a one-person talk — there is only one person here."); profileBroken = true; currentProfile = null; return; }
                var pname = pm[1].trim();
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pname.toLowerCase(); });
                if (hits.length !== 1) { reject("Unknown person in the predicted ratings: " + pname + "."); profileBroken = true; currentProfile = null; return; }
                currentProfile = hits[0]; profileBroken = false;
                return;
            }
            if ((multi || profileBroken) && !currentProfile) { reject(profileBroken
                ? "A predicted rating sits under an unknown PROFILE line — it belongs to no one here."
                : "A predicted rating appears before any PROFILE line — each rating must sit under the person who said it."); return; }
            var parts = line.split("|").map(function (p) { return p.trim(); });
            if (parts.length !== 3) { reject("Each predicted-rating line must have three parts: topic-id | assignments | reason."); return; }
            var tid = parts[0], assign = parts[1], reason = parts[2];
            var info = validTopics && validTopics[tid];
            if (!info) { reject("Unknown topic in the predicted ratings: " + tid + "."); return; }
            if (!reason) { reject("A predicted rating is missing its reason (" + tid + ")."); return; }
            var poles = {}, receptivity = {}, appetites = {}, bad = null;
            var infoPoles = info.poles || [];
            var isGiveReceive = infoPoles.indexOf("give") >= 0 && infoPoles.indexOf("receive") >= 0 && !info.single;
            var isSingleTopic = !!info.single || info.widget === "monopole-slider" ||
                (infoPoles.length === 1 && infoPoles[0] === "self");
            function appetiteKey(name) {
                // Canonical: appetite@advocacy / appetite@receptivity
                // on flank topics, appetite@give / appetite@receive
                // on give/receive topics. The flank names on a
                // give/receive topic map adv->give, rec->receive
                // (the widget's two sliders), never dropped.
                if (isGiveReceive) {
                    if (name === "give" || name === "advocacy") return "give";
                    if (name === "receive" || name === "receptivity") return "receive";
                    return null;
                }
                if (name === "advocacy" || name === "receptivity") return name;
                return null;
            }
            var bits = assign.split(",").map(function (p) { return p.trim(); }).filter(Boolean);
            if (!bits.length) { reject("A predicted rating has no pole values (" + tid + ")."); return; }
            for (var i = 0; i < bits.length && !bad; i++) {
                var kv = bits[i].split("=");
                if (kv.length !== 2) { bad = "A pole assignment is not in pole@advocacy=value or pole@receptivity=value form (" + tid + " " + bits[i] + ")."; break; }
                var rawKey = kv[0].trim(), val = kv[1].trim();
                if (!/^[+-]?\d+$/.test(val)) { bad = "A predicted value is not a whole number (" + tid + " " + rawKey + ")."; break; }
                var n = parseInt(val, 10);
                if (n < -100 || n > 100) { bad = "A predicted value is outside -100..100 (" + tid + " " + rawKey + ")."; break; }
                var appMatch = rawKey.match(/^appetite@(advocacy|receptivity|give|receive)$/);
                if (appMatch) {
                    var aKey = appetiteKey(appMatch[1]);
                    if (!aKey) { bad = "An appetite does not belong on this topic's shape (" + tid + " " + rawKey + ") — use appetite@advocacy/appetite@receptivity, or appetite@give/appetite@receive on a give/receive topic."; break; }
                    if (aKey in appetites) { bad = "An appetite is listed twice (" + tid + " " + rawKey + ")."; break; }
                    appetites[aKey] = n;
                    continue;
                }
                if (/^appetite@/.test(rawKey)) { bad = "Unknown appetite in a predicted rating (" + tid + " " + rawKey + ") — only appetite@advocacy, appetite@receptivity, appetite@give and appetite@receive are allowed."; break; }
                // Explicit flank forms only (owner rulings
                // 2026-12-12): pole@advocacy=value and
                // pole@receptivity=value. Give/receive poles are
                // the exception: give=value / receive=value.
                var flankMatch = rawKey.match(/@(advocacy|receptivity)$/);
                var flank = flankMatch ? flankMatch[1] : null;
                var isRec = flank === "receptivity";
                var key = flank ? rawKey.slice(0, -("@" + flank).length).trim() : rawKey;
                if (!flank && rawKey.indexOf("@") >= 0) { bad = "Unknown flank in a predicted rating (" + tid + " " + rawKey + ") — only @advocacy and @receptivity are allowed."; break; }
                // Single topics: the taught receipt key is
                // "this-appeals" (the pole labelled "this
                // appeals"), mapping onto the stored sole-pole
                // key. Give and
                // receive are never a single topic's poles.
                if (key === "self") { bad = "Unknown pole for " + tid + ": self."; break; }
                if (isSingleTopic && key === "this-appeals" && infoPoles.length === 1) key = infoPoles[0];
                if (infoPoles.indexOf(key) < 0 || (info.widget === "trilinear-line" && key !== "line") || (info.widget && info.widget !== "trilinear-line" && key === "line")) { bad = "Unknown pole for " + tid + ": " + key + "."; break; }
                if (flank && (key === "give" || key === "receive")) { bad = "A give/receive pole already carries both flanks; @" + flank + " does not belong on it (" + tid + " " + key + ")."; break; }
                if (!flank && key !== "give" && key !== "receive") { bad = "A pole assignment is not in pole@advocacy=value or pole@receptivity=value form (" + tid + " " + rawKey + ")."; break; }
                var bag = isRec ? receptivity : poles;
                if (key in bag) { bad = "A pole is listed twice (" + tid + " " + rawKey + ")."; break; }
                bag[key] = n;
            }
            if (bad) { reject(bad); return; }
            // Reason-field appetites (receipts already in the
            // wild, e.g. "set by hand; appetites
            // adv +42 rec +8"): parsed into the same appetites,
            // never silently lost. Grammar appetites are the
            // canonical home; a conflict rejects the line by
            // name rather than dropping either value.
            var reasonApp = reason.match(/appetites?\s+adv(?:ocacy)?\s*[:=]?\s*([+-]?\d+)\s+rec(?:eptivity)?\s*[:=]?\s*([+-]?\d+)/i);
            if (reasonApp) {
                var advK = appetiteKey("advocacy"), recK = appetiteKey("receptivity");
                var advV = parseInt(reasonApp[1], 10), recV = parseInt(reasonApp[2], 10);
                if (advV < -100 || advV > 100 || recV < -100 || recV > 100) { reject("An appetite in the reason is outside -100..100 (" + tid + ")."); return; }
                if ((advK in appetites && appetites[advK] !== advV) || (recK in appetites && appetites[recK] !== recV)) {
                    reject("Appetites disagree between the assignments and the reason (" + tid + ") — write them once, in the grammar."); return;
                }
                appetites[advK] = advV; appetites[recK] = recV;
            }
            if (!Object.keys(poles).length && !Object.keys(receptivity).length && !Object.keys(appetites).length) {
                reject("A predicted rating has no pole values (" + tid + ")."); return;
            }
            var basisM = reason.match(/^(explicit|inferred|uncertain)\s*:/i);
            var entry = { topicId: tid, label: info.label || tid, poles: poles, receptivity: receptivity, appetites: appetites, reason: reason, basis: basisM ? basisM[1].toLowerCase() : (/set by hand/i.test(reason) ? "set-by-hand" : null), profileName: currentProfile || (named && !multi ? validProfiles[0] : null) };
            // A repeated topic keeps the last line, per person.
            var dupKey = (entry.profileName || "") + "\0" + tid;
            if (seen[dupKey] !== undefined) predictions[seen[dupKey]] = entry; else { seen[dupKey] = predictions.length; predictions.push(entry); }
        });
        if (!predictions.length) {
            return { delimited: true, invalid: true, predictions: [], rejections: rejections,
                error: rejections.length ? rejections[0].error : "The predicted-ratings block has no usable lines." };
        }
        return { delimited: true, invalid: false, predictions: predictions, rejections: rejections, error: null };
    }

    // Predicted-reasons parser — the Steward reason-weights block,
    // unchanged in format: <<<REASON_WEIGHTS_START>>> /
    // <<<REASON_WEIGHTS_END>>>, one line per reason, "name |
    // reason-id | weight | basis". Strict, fail-closed, mirroring
    // extractReasonWeightsBlock (10e): balanced markers, every
    // reason id in the lookup, every weight an integer in [-100,
    // 100], every basis stated|inferred. A malformed block or an
    // unknown id rejects the WHOLE block — never a partial write.
    // Returns { delimited, invalid, weights, error }. weights:
    // [{ name, topicId, reasonId, text, weight, basis }]. A
    // duplicate reason keeps the last one (same as the Steward
    // rule), per person. A missing reason is not malformed — it
    // just has no suggestion. The two blocks are independent: a
    // bad reasons block never voids a good ratings block, or the
    // reverse. The name is always "You" in a one-person talk.
    // validProfiles (optional): when more than one user is in the
    // conversation, the name must be exactly one of those people
    // (case-insensitive match, canonical case kept); any other name
    // is malformed, fail-closed. There is no "You" in a multi-person
    // reasons block.
    function sxParsePredictedReasons(rawText, reasonLookup, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<REASON_WEIGHTS_START>>>";
        var closeTag = "<<<REASON_WEIGHTS_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, weights: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        if (!body) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block is empty." };
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var weights = [], invalid = null, seen = {};
        body.split(/\r?\n/).forEach(function (line) {
            if (invalid) return;
            line = line.trim();
            if (!line) return;
            var parts = line.split("|").map(function (p) { return p.trim(); });
            if (parts.length !== 4) { invalid = "Each predicted-reason line must have four parts: name | reason-id | weight | basis."; return; }
            var name = parts[0], rid = parts[1], wStr = parts[2], basis = parts[3];
            if (named) {
                // One named person: their name, or the one-person
                // form's "You", both file under them. Anyone else
                // (an archetype voice included) rejects the block
                // by name — never silently reattributed.
                if (!multi && name === "You") name = validProfiles[0];
                else {
                    var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === name.toLowerCase(); });
                    if (hits.length !== 1) { invalid = "A predicted reason names someone who is not in this conversation: " + name + "."; return; }
                    name = hits[0];
                }
            } else if (name !== "You") { invalid = "A predicted reason names someone other than You: " + name + "."; return; }
            var info = reasonLookup && reasonLookup[rid];
            if (!info) { invalid = "Unknown reason in the predicted reasons: " + rid + "."; return; }
            if (!/^-?\d+$/.test(wStr)) { invalid = "A predicted reason weight is not a whole number (" + rid + ")."; return; }
            var w = parseInt(wStr, 10);
            if (w < -100 || w > 100) { invalid = "A predicted reason weight is outside -100..100 (" + rid + ")."; return; }
            if (basis !== "stated" && basis !== "inferred") { invalid = "A predicted reason basis must be stated or inferred (" + rid + ")."; return; }
            var entry = { name: name, topicId: info.topicId, label: info.label, reasonId: rid, text: info.text, weight: w, basis: basis };
            // A duplicate reason keeps the last one, per person.
            var dupKey = name + "\0" + rid;
            if (seen[dupKey] !== undefined) weights[seen[dupKey]] = entry; else { seen[dupKey] = weights.length; weights.push(entry); }
        });
        if (invalid) return { delimited: true, invalid: true, weights: [], error: invalid };
        if (!weights.length) return { delimited: true, invalid: true, weights: [], error: "The predicted-reasons block has no usable lines." };
        return { delimited: true, invalid: false, weights: weights, error: null };
    }

    // Mentioned-topics parser — the <<<MENTIONED_START>>> /
    // <<<MENTIONED_END>>> block: one topic-id per line, the topics
    // the discussion actually covered where the person expressed
    // no opinion. This explicit list is the ONLY source of
    // "mentioned" — the prompt's topic list never implies it
    // (owner report 2026-12-12: with the full map in the prompt,
    // scope-as-mentioned claimed nearly every unrated topic was
    // discussed). Partial acceptance like the ratings block: a
    // bad line rejects that line only, named in rejections; an
    // empty block is valid and means nothing was merely mentioned.
    // Multi-person form carries PROFILE: <name> sections.
    // Returns { delimited, invalid, mentioned, rejections, error };
    // mentioned: [{ topicId, label, profileName }], deduped.
    function sxParseMentionedTopics(rawText, validTopics, validProfiles) {
        var src = String(rawText || "");
        var openTag = "<<<MENTIONED_START>>>";
        var closeTag = "<<<MENTIONED_END>>>";
        var starts = src.split(openTag).length - 1, ends = src.split(closeTag).length - 1;
        if (!starts && !ends) return { delimited: false, invalid: false, mentioned: [], rejections: [], error: null };
        if (starts !== 1 || ends !== 1) return { delimited: true, invalid: true, mentioned: [], rejections: [], error: "The mentioned-topics block must appear exactly once." };
        var sIdx = src.indexOf(openTag), eIdx = src.indexOf(closeTag);
        if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) return { delimited: true, invalid: true, mentioned: [], rejections: [], error: "The mentioned-topics block is not properly closed." };
        var body = src.slice(sIdx + openTag.length, eIdx).trim();
        var multi = !!(validProfiles && validProfiles.length > 1);
        var named = !!(validProfiles && validProfiles.length);
        var mentioned = [], rejections = [], seen = {};
        var currentProfile = null, profileBroken = false;
        if (body) body.split(/\r?\n/).forEach(function (rawLine) {
            var line = rawLine.trim();
            if (!line) return;
            var pm = line.match(/^PROFILE\s*:\s*(.+)$/i);
            if (pm) {
                if (!named) { rejections.push({ line: line, error: "A PROFILE line appears in a one-person talk — there is only one person here." }); profileBroken = true; currentProfile = null; return; }
                var pname = pm[1].trim();
                var hits = validProfiles.filter(function (n) { return String(n).toLowerCase() === pname.toLowerCase(); });
                if (hits.length !== 1) { rejections.push({ line: line, error: "Unknown person in the mentioned topics: " + pname + "." }); profileBroken = true; currentProfile = null; return; }
                currentProfile = hits[0]; profileBroken = false;
                return;
            }
            if ((multi || profileBroken) && !currentProfile) { rejections.push({ line: line, error: profileBroken ? "Mentioned topic under an unknown PROFILE section: " + line + "." : "Mentioned topic before any PROFILE line: " + line + "." }); return; }
            var tid = line.split("|")[0].trim();
            var info = validTopics && validTopics[tid];
            if (!info) { rejections.push({ line: line, error: "Unknown topic in the mentioned topics: " + tid + "." }); return; }
            var who = currentProfile || (named && !multi ? validProfiles[0] : null);
            var key = (who || "") + "\0" + tid;
            if (seen[key]) return;
            seen[key] = true;
            mentioned.push({ topicId: tid, label: info.label || tid, profileName: who });
        });
        return { delimited: true, invalid: false, mentioned: mentioned, rejections: rejections, error: null };
    }

    // The profile confirmed ratings record onto: the persistent
    // "You" profile (by stored id), or a fresh one created on first
    // confirm. Returns { profileId, isNew }. isNew means the profile
    // does not exist yet and is created by the first confirm.
    function sxRatingSuggestionsTarget() {
        try {
            var pid = sxRatingYouProfileId();
            if (pid) {
                var store = window.FlexcapadesStore;
                if (store && typeof store.getProfile === "function" && store.getProfile(pid)) return { profileId: pid, isNew: false };
                if (store && typeof store.getRatings === "function" && store.getRatings(pid)) return { profileId: pid, isNew: false };
            }
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1381", e); }
        return { profileId: null, isNew: true };
    }

    // Create a real, persisted profile with this name — the same
    // registration as the profile-details dialog (record lists,
    // uuid, dirty for remember-autosave, tab rendered), editable
    // later like any profile. Falls back to the store's
    // saveProfile where the dialog module is absent (bare tests).
    function sxCreateNamedProfile(name) {
        var clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, 80) || "New profile";
        try {
            if (typeof SX.sxCreateBlankProfile === "function") return SX.sxCreateBlankProfile(clean);
            var store = window.FlexcapadesStore;
            if (!store || typeof store.saveProfile !== "function") return null;
            var id = "profile-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1296).toString(36);
            store.saveProfile(id, { ratings: {}, name: clean });
            return id;
        } catch (e) { return null; }
    }

    function sxEnsureRatingProfile() {
        var target = sxRatingSuggestionsTarget();
        if (target && target.profileId) {
            // "You" is one cross-map identity (its stored id is
            // global), so it must never carry a skin tag: tagged to
            // another map, its tab is filtered out here and
            // confirmed ratings land with no tab to show them
            // (owner report 2026-12-13). Untagging shows it
            // everywhere, like a dialog-created profile.
            try { if (typeof SX.sxClearProfileSkinTag === "function") SX.sxClearProfileSkinTag(target.profileId); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1411", e); }
            return target.profileId;
        }
        try {
            var id = sxCreateNamedProfile("You");
            if (!id) return null;
            sxRatingYouProfileIdSet(id);
            // Any predictions parked while "You" had no id move onto
            // the new profile, so they still show on deck.
            sxMapTalkPendingAdopt(id);
            // Deliberately NOT activated and NOT added to the scene's
            // selection: activating it would end the zero-profile
            // state the talk runs in.
            return id;
        } catch (e) { return null; }
    }

    // ---- Receipt PROFILE resolution (owner order 2026-12-13) ----
    // A receipt may name its person ("PROFILE: YoBiche") when no
    // loaded profile carries that name — a straight-to-Scribe talk
    // about the map, one question, paste back. Before this, the
    // PROFILE line was rejected as one-person malformed and the
    // ratings filed under "You" (or an invisible other-map
    // profile): confirmed on deck, then gone, no tab created.
    // Now every name a receipt carries resolves explicitly:
    //   - a loaded profile with that name whose tab shows on this
    //     map (untagged or tagged to this skin) receives it;
    //   - an archetype/sample voice name receives nothing and
    //     becomes no one — its lines reject by name with a warning
    //     (voices are source material, never people);
    //   - any other name is a new person: predictions park under a
    //     placeholder key, and the Go to Hot List door creates a
    //     real profile with that name (editable later), adopts the
    //     parked predictions onto it, and opens On Deck for it.
    //     Nothing is created or recorded at paste time; not
    //     clicking through loses nothing — the predictions stay
    //     parked and the pasted text stays in its box.
    function sxReceiptProfileNames(rawText) {
        var names = [], seen = {};
        var add = function (n) {
            var clean = String(n || "").trim().replace(/\s+/g, " ");
            if (!clean) return;
            var key = clean.toLowerCase();
            if (seen[key]) return;
            seen[key] = true;
            names.push(clean);
        };
        String(rawText || "").replace(/^PROFILE\s*:\s*(.+)$/gim, function (m, n) { add(n); return m; });
        // Reason-weight lines carry the name first; "You" is the
        // one-person form, not a named person.
        var src = String(rawText || "");
        var sIdx = src.indexOf("<<<REASON_WEIGHTS_START>>>"), eIdx = src.indexOf("<<<REASON_WEIGHTS_END>>>");
        if (sIdx >= 0 && eIdx > sIdx) {
            src.slice(sIdx, eIdx).split(/\r?\n/).forEach(function (line) {
                var parts = line.split("|");
                if (parts.length === 4 && /^R:/.test(parts[1].trim())) {
                    var n = parts[0].trim();
                    if (n && n !== "You") add(n);
                }
            });
        }
        return names;
    }
    function sxVoiceNames() {
        var out = {};
        try {
            sxMapTalkArchetypes().forEach(function (a) { out[String(a.name).toLowerCase()] = a.name; });
            var samples = samplesMap();
            Object.keys(samples).forEach(function (id) {
                var s = samples[id] || {};
                if (s.name) out[String(s.name).toLowerCase()] = s.name;
            });
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1483", e); }
        return out;
    }
    function sxNewProfilePendingKey(name) {
        return "__new__:" + String(name || "").trim().toLowerCase();
    }
    // basePeople: participants the caller already knows (a personal
    // cast) — they stay, and receipt names beyond them resolve the
    // same way instead of rejecting or filing under the cast.
    // Returns { people, voices, otherMap } — people entries
    // { id, name, isNew? }; a new person's id is its placeholder
    // pending key until the door creates the profile.
    function sxResolveReceiptPeople(names, basePeople) {
        var people = (basePeople || []).slice();
        var voices = [], otherMap = [];
        var have = {};
        people.forEach(function (p) { have[String(p.name).toLowerCase()] = true; });
        var voiceNames = sxVoiceNames();
        var store = null, all = {};
        try {
            store = window.FlexcapadesStore;
            all = (store && typeof store.getAllProfiles === "function" && store.getAllProfiles()) || {};
        } catch (e) { all = {}; }
        var curSkin = null;
        try { curSkin = SX.SX_ACTIVE_SKIN || null; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1507", e); }
        (names || []).forEach(function (name) {
            var key = String(name).toLowerCase();
            if (have[key]) return;
            if (key === "you") {
                people.push({ id: sxMapTalkPendingKey(), name: "You", isYou: true });
                have[key] = true;
                return;
            }
            var hits = Object.keys(all).filter(function (id) {
                return store && typeof store.getProfileName === "function"
                    && String(store.getProfileName(id) || "").toLowerCase() === key;
            });
            var isSample = function (id) {
                try { return typeof SX.sxProfileIsSample === "function" && SX.sxProfileIsSample(id); } catch (e) { return false; }
            };
            var visible = hits.filter(function (id) {
                if (isSample(id)) return false;
                var tag = null;
                try { tag = typeof SX.sxProfileSkinTag === "function" ? SX.sxProfileSkinTag(id) : null; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1526", e); }
                return !tag || !curSkin || tag === curSkin;
            });
            if (visible.length === 1) {
                people.push({ id: visible[0], name: store.getProfileName(visible[0]) });
                have[key] = true;
                return;
            }
            if (hits.length && hits.every(isSample)) { voices.push(name); return; }
            if (voiceNames[key]) { voices.push(name); return; }
            // No profile here with that name (or only one tagged to
            // another map, whose tab would never show here): a new
            // profile for this person, created at the door.
            if (hits.length) otherMap.push(name);
            people.push({ id: sxNewProfilePendingKey(name), name: name, isNew: true });
            have[key] = true;
        });
        return { people: people, voices: voices, otherMap: otherMap };
    }
    // Create the profile a new receipt person waits for, adopt
    // their parked predictions onto it, and join it to the
    // selection/scoring order. Returns the real id or null (the
    // predictions stay parked — nothing is lost on failure).
    function sxCreateReceiptProfile(person) {
        if (!person) return null;
        if (person.isYou) return sxEnsureRatingProfile();
        if (!person.isNew) return person.id || null;
        var id = sxCreateNamedProfile(person.name);
        if (!id) return null;
        sxMapTalkPendingAdoptFrom(person.id, id);
        try { if (typeof SX.sxJoinSelection === "function") SX.sxJoinSelection(id); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("05b3-map-talk.js:1556", e); }
        person.id = id;
        person.isNew = false;
        return id;
    }

