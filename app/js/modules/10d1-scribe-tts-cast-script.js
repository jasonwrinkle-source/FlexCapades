// --------------------------------------------------------------------------
// Scribe TTS cast + script: Gemini voice catalog, persistent per-character
// voice store, prose/labelled script segmentation into speaker turns,
// turn chunking, deterministic auto-casting, per-participant voice
// variation, and the casting brief. Extracted verbatim from
// 10d-scribe-tts-narration.js (refactor split, 2026-12-22). Loaded
// immediately before 10d2/10d3/10d in the feature pack; exposes the
// internal window.__sxScribeTtsCastScript bridge only. The two closure
// deps the code borrowed from the 10d init are injected by 10d:
// labelledOutputOn (reads the sx_scribe_labelled_output setting) and
// brokerSyncOut (writes narration settings through to the AI key broker
// after a cast-store save). Storage keys are unchanged.
// --------------------------------------------------------------------------
(function () {
  function createCastScript(deps) {
  var sxLabelledOutputOn = deps.labelledOutputOn;
  var sxBrokerSyncOut = deps.brokerSyncOut;

  // ==========================================================================
  // Multi-character narration (Phase 1): script parsing, voice casting,
  // casting brief + panel, and per-turn sequenced playback.
  // Native Gemini multi-speaker was investigated and set aside for Phase 1:
  // it is capped at exactly two speakers and takes one request per script,
  // which cannot drive the streaming sentence pipeline or casts of 3+.
  // Per-turn sequencing reuses that pipeline unchanged for any cast size.
  // ==========================================================================

  // Gemini prebuilt voice catalog with published style qualities.
  var SX_GEMINI_VOICES = [
    { name: "Zephyr", qualities: ["bright", "clear"] },
    { name: "Puck", qualities: ["upbeat", "playful"] },
    { name: "Charon", qualities: ["informative", "measured"] },
    { name: "Kore", qualities: ["firm", "steady"] },
    { name: "Fenrir", qualities: ["excitable", "animated"] },
    { name: "Leda", qualities: ["youthful", "light"] },
    { name: "Orus", qualities: ["firm", "grounded"] },
    { name: "Aoede", qualities: ["breezy", "warm"] },
    { name: "Callirrhoe", qualities: ["easy-going", "relaxed"] },
    { name: "Autonoe", qualities: ["bright", "crisp"] },
    { name: "Enceladus", qualities: ["breathy", "soft"] },
    { name: "Iapetus", qualities: ["clear", "direct"] },
    { name: "Umbriel", qualities: ["easy-going", "mellow"] },
    { name: "Algieba", qualities: ["smooth", "polished"] },
    { name: "Despina", qualities: ["smooth", "even"] },
    { name: "Erinome", qualities: ["clear", "bright"] },
    { name: "Algenib", qualities: ["gravelly", "textured"] },
    { name: "Rasalgethi", qualities: ["informative", "precise"] },
    { name: "Laomedeia", qualities: ["upbeat", "cheerful"] },
    { name: "Achernar", qualities: ["soft", "gentle"] },
    { name: "Alnilam", qualities: ["firm", "resonant"] },
    { name: "Schedar", qualities: ["even", "balanced"] },
    { name: "Gacrux", qualities: ["mature", "seasoned"] },
    { name: "Pulcherrima", qualities: ["forward", "engaged"] },
    { name: "Achird", qualities: ["friendly", "warm"] },
    { name: "Zubenelgenubi", qualities: ["casual", "conversational"] },
    { name: "Vindemiatrix", qualities: ["gentle", "kind"] },
    { name: "Sadachbia", qualities: ["lively", "animated"] },
    { name: "Sadaltager", qualities: ["knowledgeable", "analytical"] },
    { name: "Sulafat", qualities: ["warm", "rich"] }
  ];
  var SX_VOICE_QUALITIES = {};
  SX_GEMINI_VOICES.forEach(function(v) { SX_VOICE_QUALITIES[v.name] = v.qualities; });

  var SX_NEUTRAL_AUDITION_LINES = [
    "The meeting is called to order, and everyone takes their seat.",
    "Let me tell you how this began, and why it matters.",
    "There are three things worth knowing before we start.",
    "The road ahead is longer than it looks on the map.",
    "Thank you. Now — where were we?"
  ];

  // --- Persistent voice assignments (a character keeps their voice) ---
  var SX_CAST_STORE_KEY = "sx_scribe_cast_v1";
  function sxCastLoadStore() {
    try {
      var raw = SexcapadesRuntime.Storage.local.get(SX_CAST_STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && parsed.voices && typeof parsed.voices === "object") return parsed;
    } catch (_) { window.SX.sxErrLog("10d-narration-cast:store-load", _); }
    return { voices: {} };
  }
  function sxCastSaveStore(store) {
    try { SexcapadesRuntime.Storage.local.set(SX_CAST_STORE_KEY, JSON.stringify(store)); } catch (_) { window.SX.sxErrLog("10d-narration-cast:store-save", _); }
    sxBrokerSyncOut();
  }

  function sxSpeakerKey(name) {
    return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  }
  function sxCastStoredVoice(name) {
    var store = sxCastLoadStore();
    return store.voices[sxSpeakerKey(name)] || "";
  }
  function sxCastStoreVoice(name, voice) {
    var store = sxCastLoadStore();
    if (voice) store.voices[sxSpeakerKey(name)] = voice;
    else delete store.voices[sxSpeakerKey(name)];
    sxCastSaveStore(store);
  }

  function sxKnownCastNames() {
    try {
      if (typeof window.SX.sxScribeCastNames === "function") {
        var names = window.SX.sxScribeCastNames();
        if (Array.isArray(names)) return names.map(function(n) { return String(n || "").trim(); }).filter(Boolean);
      }
    } catch (_) { window.SX.sxErrLog("10d-narration-cast:cast-names", _); }
    return [];
  }

  // --- Script parser: prose / indaba / labelled dialogue -> speaker turns ---
  var SX_ATTRIB_VERBS = "said|says|asked|asks|replied|replies|whispered|whispers|murmured|murmurs|muttered|answered|answers|added|adds|continued|called|calls|cried|cries|shouted|laughed|insisted|agreed|objected|noted|observed|remarked|exclaimed|declared|explained|admitted|suggested|warned|promised|began|nodded";
  var SX_NAME_PRONOUNS = { "he": 1, "she": 1, "they": 1, "it": 1, "we": 1, "i": 1, "you": 1, "his": 1, "her": 1, "their": 1, "the": 1 };
  var SX_LABEL_STOPWORDS = { "chapter": 1, "part": 1, "note": 1, "notes": 1, "rule": 1, "rules": 1, "step": 1, "warning": 1, "introduction": 1, "conclusion": 1, "summary": 1, "but": 1, "and": 1, "then": 1, "now": 1, "later": 1, "meanwhile": 1, "suddenly": 1, "finally": 1, "first": 1, "second": 1, "opening": 1, "closing": 1, "climax": 1, "escalation": 1, "title": 1, "scene": 1, "setting": 1, "remember": 1, "important": 1 };

  function sxNormalizeQuotes(text) {
    return String(text || "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  }

  function sxAttributionIn(segment) {
    if (!segment) return "";
    var m = segment.match(new RegExp("([A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2})\\s+(?:" + SX_ATTRIB_VERBS + ")\\b"));
    if (m && !SX_NAME_PRONOUNS[m[1].toLowerCase()]) return m[1];
    m = segment.match(new RegExp("\\b(?:" + SX_ATTRIB_VERBS + ")\\s+([A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2})"));
    if (m && !SX_NAME_PRONOUNS[m[1].toLowerCase()]) return m[1];
    m = segment.match(new RegExp("([A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2})[^.!?\"]{0,40}?\\b(?:" + SX_ATTRIB_VERBS + ")\\b[\\s,;:\\u2014-]*$"));
    if (m && !SX_NAME_PRONOUNS[m[1].toLowerCase()]) return m[1];
    return "";
  }

  // Segment one block of prose into turns. ctx: {register(name)->speakerId,
  // narratorId, lastDialogueSpeakerId}. Returns [{speakerId, text}].
  // Attribution clauses adjacent to a quote ("Maya said.", ", she whispered")
  // are stripped from the narration so the narrator never reads them aloud.
  function sxStripAttributionEdges(segment, stripLead, stripTail) {
    var out = segment;
    var subj = "(?:[A-Z][a-z]+(?:\\s+(?:[A-Z][a-z]+|the|of)){0,2}|he|she|they|He|She|They)";
    if (stripLead) {
      out = out.replace(new RegExp("^[\\s,;:\\u2014-]*" + subj + "\\s+(?:" + SX_ATTRIB_VERBS + ")\\b[^.!?]*?(?:[.!?](?:\\s+|$)|[\\s,;:\\u2014-]+)"), "");
      out = out.replace(new RegExp("^[\\s,;:\\u2014-]*(?:" + SX_ATTRIB_VERBS + ")\\s+" + subj + "\\b[^.!?]*?(?:[.!?](?:\\s+|$)|[\\s,;:\\u2014-]+)"), "");
    }
    if (stripTail) {
      out = out.replace(new RegExp("[\\s,;:\\u2014-]*(?:\\b(?:and|then)\\s+)?" + subj + "\\s+(?:" + SX_ATTRIB_VERBS + ")\\b[\\s,;:\\u2014-]*$"), "");
      out = out.replace(new RegExp("[\\s,;:\\u2014-]*(?:" + SX_ATTRIB_VERBS + ")\\s+" + subj + "\\b[\\s,;:\\u2014-]*$"), "");
      out = out.replace(new RegExp("[\\s,;:\\u2014-]*(?:\\b(?:and|then)\\s+)?(?:" + SX_ATTRIB_VERBS + ")\\b[\\s,;:\\u2014-]*$"), "");
    }
    return out.replace(/\s+([.!?,;:])/g, "$1").replace(/\s+/g, " ").trim();
  }

  function sxSegmentProseBlock(block, ctx) {
    var turns = [];
    var parts = block.split(/("[^"]*")/);
    function isQuotePart(x) { return x && x.charAt(0) === '"' && x.charAt(x.length - 1) === '"' && x.length >= 2; }
    var lastQuoteSpeaker = "";
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (!part) continue;
      if (isQuotePart(part)) {
        var spoken = part.slice(1, -1).trim();
        if (!spoken) continue;
        var prevSeg = i > 0 ? parts[i - 1] : "";
        var nextSeg = i + 1 < parts.length ? parts[i + 1] : "";
        var speaker = sxAttributionIn(nextSeg) || sxAttributionIn(prevSeg) || "";
        var speakerId = speaker ? ctx.register(speaker) : (lastQuoteSpeaker || ctx.narratorId);
        if (speaker) lastQuoteSpeaker = speakerId;
        turns.push({ speakerId: speakerId, text: spoken });
      } else {
        var narration = sxStripAttributionEdges(part, i > 0 && isQuotePart(parts[i - 1]), i + 1 < parts.length && isQuotePart(parts[i + 1]));
        if (!narration || !/[A-Za-z0-9]/.test(narration)) continue;
        turns.push({ speakerId: ctx.narratorId, text: narration });
      }
    }
    return turns;
  }

  function sxParseNarrationScript(rawText, knownNames) {
    var text = sxNormalizeQuotes(rawText || "");
    // Labelled mode (Phase 1.5, opt-in): a label line anywhere starts a
    // new turn, not only at a paragraph break. Split blocks on label
    // lines so each labelled turn reaches the block-start label path
    // below and is attributed by its label, never by heuristic.
    if (sxLabelledOutputOn()) {
      text = text.replace(/\n(?=[\s>*#-]*\**[A-Z][A-Za-z.'-]*(?:\s+(?:[A-Z][A-Za-z.'-]*|the|of|de|van|von)){0,3}\**\s*(?::|—|–)\s)/g, "\n\n");
    }
    var speakers = [];
    var byKey = {};
    var usedIds = {};
    var narrator = { id: "narrator", name: "Narrator", kind: "narrator" };
    speakers.push(narrator);
    byKey["narrator"] = narrator;
    usedIds["narrator"] = true;

    function register(name) {
      var clean = String(name || "").replace(/^\*+|\*+$/g, "").replace(/\s+/g, " ").trim();
      if (!clean) return narrator.id;
      var key = sxSpeakerKey(clean);
      if (key === "narrator") return narrator.id;
      if (byKey[key]) return byKey[key].id;
      var base = "spk-" + (key.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "voice");
      var id = base, n = 2;
      while (usedIds[id]) { id = base + "-" + n; n++; }
      usedIds[id] = true;
      var spk = { id: id, name: clean, kind: "character" };
      byKey[key] = spk;
      speakers.push(spk);
      return id;
    }

    var known = (knownNames || []).map(function(n) { return String(n || "").trim(); }).filter(Boolean);
    var knownKeys = {};
    known.forEach(function(n) { knownKeys[sxSpeakerKey(n)] = n; });

    var ctx = { register: register, narratorId: narrator.id, lastDialogueSpeakerId: "" };
    var turns = [];
    function pushTurns(list) {
      list.forEach(function(t) {
        if (!t.text || !t.text.trim()) return;
        var last = turns.length ? turns[turns.length - 1] : null;
        if (last && last.speakerId === t.speakerId) last.text += " " + t.text.trim();
        else turns.push({ speakerId: t.speakerId, text: t.text.trim() });
        if (t.speakerId !== narrator.id) ctx.lastDialogueSpeakerId = t.speakerId;
      });
    }

    var blocks = text.split(/\n\s*\n/);
    blocks.forEach(function(rawBlock) {
      var block = rawBlock.replace(/\s*\n\s*/g, " ").trim();
      if (!block) return;
      // Labelled turn: "Name:" / "**Name:**" / "NAME —" at block start.
      var labelMatch = block.match(/^[\s>*#-]*\**([A-Z][A-Za-z.'-]*(?:\s+(?:[A-Z][A-Za-z.'-]*|the|of|de|van|von)){0,3})\**\s*(?::|—|–)\s+(.+)$/s);
      var labelName = "";
      if (labelMatch) {
        var candidate = labelMatch[1].trim();
        var firstWord = candidate.split(/\s+/)[0].toLowerCase();
        if (knownKeys[sxSpeakerKey(candidate)] || !SX_LABEL_STOPWORDS[firstWord]) labelName = candidate;
      }
      if (labelName) {
        var rest = labelMatch[2].replace(/\[[^\]]*\]/g, "").trim();
        if (rest) pushTurns([{ speakerId: register(labelName), text: rest }]);
        return;
      }
      if (block.indexOf('"') !== -1) {
        pushTurns(sxSegmentProseBlock(block, ctx));
        return;
      }
      // Indaba paragraph attribution: exactly one cast member named early.
      var mentioned = [];
      known.forEach(function(n) {
        var idx = block.toLowerCase().indexOf(n.toLowerCase());
        if (idx !== -1) mentioned.push({ name: n, idx: idx });
      });
      if (mentioned.length >= 1) {
        mentioned.sort(function(a, b) { return a.idx - b.idx; });
        var secondIdx = mentioned.length > 1 ? mentioned[1].idx : Infinity;
        if (mentioned[0].idx <= 100 && secondIdx > 200) {
          pushTurns([{ speakerId: register(mentioned[0].name), text: block }]);
          return;
        }
      }
      pushTurns([{ speakerId: narrator.id, text: block }]);
    });

    return { speakers: speakers, turns: turns };
  }

  // Split a turn's text into speakable chunks (~80-700 chars, sentence-aligned).
  function sxChunkTurnText(text) {
    var chunks = [];
    var parts = String(text || "").split(/([.!?]+(?:\s+|$)|(?:\r?\n)+)/);
    var assembled = "";
    function flush() { if (assembled.trim()) chunks.push(assembled.trim()); assembled = ""; }
    for (var p = 0; p < parts.length; p += 2) {
      var sent = ((parts[p] || "") + (parts[p + 1] || "")).trim();
      if (!sent) continue;
      if (sent.length > 700) {
        flush();
        var rest = sent;
        while (rest.length > 700) {
          var cut = rest.lastIndexOf(" ", 700);
          if (cut < 200) cut = 700;
          chunks.push(rest.slice(0, cut).trim());
          rest = rest.slice(cut).trim();
        }
        if (rest) assembled = rest;
        continue;
      }
      if (assembled && (assembled.length + sent.length + 1 > 700 || assembled.length >= 160)) flush();
      assembled += (assembled ? " " : "") + sent;
      if (assembled.length >= 160) flush();
    }
    flush();
    return chunks;
  }

  // --- Auto-casting: deterministic, distinct, never keyed to stance ---
  function sxHashSpeakerKey(key) {
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }

  // --- Per-participant voice variation (owner order, 2026-12-07) ---
  // In narration mode each participant gets a slightly different
  // pitch, speed and volume of the given voice, so a multi-voice
  // narration sounds like distinct characters while staying
  // recognizably the same voice as its base. Deterministic: derived
  // from the participant's speaker key (the same FNV hash the
  // auto-cast uses), never from random state — the same participant
  // always gets the same variation across plays and sessions, and
  // the variation does not depend on cast order. Subtle by design:
  // pitch ±10%, speed ±6%, volume 0.92–1.00 — inside the range a
  // listener reads as the same voice with character, not a
  // different voice. The browser TTS path applies all three
  // (SpeechSynthesisUtterance exposes pitch, rate and volume); the
  // Gemini path applies the speed factor at playback (the WSOLA
  // time-scaler, which preserves pitch by design, and the audio
  // element, which preserves pitch too) on top of the distinct
  // voice name each participant already gets — the Gemini
  // synthesis API exposes only voiceName, so pitch cannot be set
  // at request time.
  function sxNarrationVoiceVariation(speakerName) {
    var key = sxSpeakerKey(speakerName);
    var hPitch = sxHashSpeakerKey(key);
    var hRate = sxHashSpeakerKey(key + "|rate");
    var hVol = sxHashSpeakerKey(key + "|volume");
    return {
      pitch: Math.round((1 + (((hPitch % 21) - 10) * 0.01)) * 100) / 100,
      rate: Math.round((1 + (((hRate % 13) - 6) * 0.01)) * 100) / 100,
      volume: Math.round((0.92 + ((hVol % 9) * 0.01)) * 100) / 100
    };
  }

  function sxBuildCast(script, narratorVoice) {
    var cast = [];
    var used = {};
    var nVoice = narratorVoice || "Aoede";
    used[nVoice] = true;
    script.speakers.forEach(function(spk) {
      if (spk.kind === "narrator") {
        cast.push({ speakerId: spk.id, name: spk.name, kind: spk.kind, voice: nVoice, qualities: SX_VOICE_QUALITIES[nVoice] || [] });
        return;
      }
      var voice = sxCastStoredVoice(spk.name);
      if (!voice || used[voice]) {
        var idx = sxHashSpeakerKey(sxSpeakerKey(spk.name)) % SX_GEMINI_VOICES.length;
        var guard = 0;
        while (used[SX_GEMINI_VOICES[idx].name] && guard < SX_GEMINI_VOICES.length) { idx = (idx + 1) % SX_GEMINI_VOICES.length; guard++; }
        voice = SX_GEMINI_VOICES[idx].name;
      }
      used[voice] = true;
      cast.push({ speakerId: spk.id, name: spk.name, kind: spk.kind, voice: voice, qualities: SX_VOICE_QUALITIES[voice] || [] });
    });
    return cast;
  }

  function sxCastVoiceMap(cast) {
    var map = {};
    cast.forEach(function(c) { map[c.speakerId] = c.voice; });
    return map;
  }

  function sxBuildCastingBrief(script, cast) {
    var lines = [];
    var turnCounts = {};
    script.turns.forEach(function(t) { turnCounts[t.speakerId] = (turnCounts[t.speakerId] || 0) + 1; });
    lines.push("CASTING BRIEF — " + cast.length + (cast.length === 1 ? " voice" : " voices"));
    cast.forEach(function(c) {
      var role = c.kind === "narrator" ? "Narrator" : "Character";
      var q = c.qualities && c.qualities.length ? " (" + c.qualities.join(", ") + ")" : "";
      var turns = turnCounts[c.speakerId] || 0;
      lines.push(c.name + " — " + role + " — voice: " + c.voice + q + " — " + turns + (turns === 1 ? " turn" : " turns"));
    });
    lines.push("Voices are assigned for vocal distinctness in order of appearance — never by a speaker's stance, side, or role in the discussion. Assignments persist per character across outputs; override any voice in the cast panel.");
    return lines.join("\n");
  }

  return {
    SX_GEMINI_VOICES: SX_GEMINI_VOICES,
    SX_VOICE_QUALITIES: SX_VOICE_QUALITIES,
    SX_NEUTRAL_AUDITION_LINES: SX_NEUTRAL_AUDITION_LINES,
    SX_CAST_STORE_KEY: SX_CAST_STORE_KEY,
    SX_LABEL_STOPWORDS: SX_LABEL_STOPWORDS,
    sxCastLoadStore: sxCastLoadStore,
    sxCastSaveStore: sxCastSaveStore,
    sxSpeakerKey: sxSpeakerKey,
    sxCastStoredVoice: sxCastStoredVoice,
    sxCastStoreVoice: sxCastStoreVoice,
    sxKnownCastNames: sxKnownCastNames,
    sxNormalizeQuotes: sxNormalizeQuotes,
    sxAttributionIn: sxAttributionIn,
    sxStripAttributionEdges: sxStripAttributionEdges,
    sxSegmentProseBlock: sxSegmentProseBlock,
    sxParseNarrationScript: sxParseNarrationScript,
    sxChunkTurnText: sxChunkTurnText,
    sxHashSpeakerKey: sxHashSpeakerKey,
    sxNarrationVoiceVariation: sxNarrationVoiceVariation,
    sxBuildCast: sxBuildCast,
    sxCastVoiceMap: sxCastVoiceMap,
    sxBuildCastingBrief: sxBuildCastingBrief
  };
  }

  /* Internal bridge for 10d3/10d, same pattern as
     __sxCastBuilderEvaluateCore: not a public surface. */
  window.__sxScribeTtsCastScript = { createCastScript: createCastScript };
})();
