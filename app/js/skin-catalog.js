/* ---- Flexcapades Skin Catalog (Single Source of Truth) ----
   Defines the authoritative catalog of the hypermap skins, grouped
   into five clusters (Jason, 2026-12-20, from Claude's clustering):
   Action maps (give/receive), Science and math, Belief and ultimate
   questions, Society/tech/dialogue, and Everyday life. The activity/
   stance type distinction still governs rating mechanics; cluster
   governs how skins are grouped wherever they are listed.
   Provides unified resolution for hostnames, subdomains, preload links,
   initial tab title painting, analytics skin tagging, and menu rendering.
*/
(function () {
  "use strict";
  // SX registry stub (2026-12-06 call-site migration): view-nav and the
  // skin loader can execute before the streamed bootstrap installs the
  // forwarding accessors (01-dispatcher). A plain object here lets their
  // window.SX.<name> assignments land; the dispatcher later upgrades
  // this same object with accessors and seeds window.__<name> from any
  // values already set.
  window.SX = window.SX || {};

  var SKINS = {
    // Action maps — give / receive
    dancecapades: { id: "dancecapades", prefix: "dance", name: "Dancecapades", desc: "lead, follow, and move together", type: "activity", cluster: "action" },
    questcapades: { id: "questcapades", prefix: "quest", name: "Questcapades", desc: "the tales a table tells", type: "activity", cluster: "action" },
    sexcapades: { id: "sexcapades", prefix: "sex", name: "Sexcapades", desc: "kink & sexuality (18+)", type: "activity", cluster: "action", isAdult: true },
    // Stance maps (cluster field groups them for listing)
    aesthcapades: { id: "aesthcapades", prefix: "aesth", name: "Aesthcapades", desc: "aesthetics & taste", type: "stance", cluster: "everyday" },
    biocapades: { id: "biocapades", prefix: "bio", name: "Biocapades", desc: "life itself", type: "stance", cluster: "science" },
    chemcapades: { id: "chemcapades", prefix: "chem", name: "Chemcapades", desc: "chemistry", type: "stance", cluster: "science" },
    dharmacapades: { id: "dharmacapades", prefix: "dharma", name: "Dharmacapades", desc: "eastern religions", type: "stance", cluster: "belief" },
    discoursecapades: { id: "discoursecapades", prefix: "discourse", name: "DiscourseCapades", desc: "philosophies of dialogue", type: "stance", cluster: "society" },
    expericapades: { id: "expericapades", prefix: "experi", name: "Expericapades", desc: "experimental physics", type: "stance", cluster: "science" },
    fastcapades: { id: "fastcapades", prefix: "fast", name: "Fastcapades", desc: "the discipline of not eating", type: "stance", cluster: "belief" },
    forescapades: { id: "forescapades", prefix: "fores", name: "Forescapades", desc: "religion — Abrahamic faiths", type: "stance", cluster: "belief" },
    linguacapades: { id: "linguacapades", prefix: "lingua", name: "Linguacapades", desc: "the tongues we think in", type: "stance", cluster: "everyday" },
    mattercapades: { id: "mattercapades", prefix: "matter", name: "Mattercapades", desc: "applied physics", type: "stance", cluster: "science" },
    flexcapades: { id: "flexcapades", prefix: "flex", name: "Flexcapades", desc: "how you use Flexcapades, and how you want it to grow", type: "stance", cluster: "society" },
    metaindabacapades: { id: "metaindabacapades", prefix: "meta-indaba", name: "Meta-IndabaCapades", desc: "the Indaba itself", type: "stance", cluster: "society" },
    nouscapades: { id: "nouscapades", prefix: "nous", name: "Nouscapades", desc: "what counts as a mind", type: "stance", cluster: "belief" },
    oikoscapades: { id: "oikoscapades", prefix: "oikos", name: "Oikos", desc: "ways of inhabiting the world", type: "stance", cluster: "everyday" },
    philoscapades: { id: "philoscapades", prefix: "philo", name: "Philoscapades", desc: "philosophy", type: "stance", cluster: "belief" },
    poliscapades: { id: "poliscapades", prefix: "polis", name: "Poliscapades", desc: "politics", type: "stance", cluster: "society" },
    praxicapades: { id: "praxicapades", prefix: "praxi", name: "Praxicapades", desc: "applied mathematics", type: "stance", cluster: "science" },
    quantacapades: { id: "quantacapades", prefix: "quanta", name: "Quantacapades", desc: "theoretical physics", type: "stance", cluster: "science" },
    responsacapades: { id: "responsacapades", prefix: "responsa", name: "Responsacapades", desc: "how would you like your AI to respond?", type: "stance", cluster: "society" },
    sagecapades: { id: "sagecapades", prefix: "sage", name: "Sagecapades", desc: "the AI models themselves", type: "stance", cluster: "society" },
    simulcapades: { id: "simulcapades", prefix: "simul", name: "Simulcapades", desc: "computational physics", type: "stance", cluster: "science" },
    techcapades: { id: "techcapades", prefix: "tech", name: "Techcapades", desc: "technology", type: "stance", cluster: "society" },
    theoricapades: { id: "theoricapades", prefix: "theori", name: "Theoricapades", desc: "pure mathematics", type: "stance", cluster: "science" },
    tripcapades: { id: "tripcapades", prefix: "trip", name: "Trip", desc: "the psychedelic experience", type: "stance", cluster: "belief" },
    vocapades: { id: "vocapades", prefix: "voca", name: "Vocapades", desc: "vocation & work", type: "stance", cluster: "everyday" },
    ludocapades: { id: "ludocapades", prefix: "ludo", name: "Ludocapades", desc: "play, games, and returning to the table", type: "stance", cluster: "everyday" },
    chronocapades: { id: "chronocapades", prefix: "chrono", name: "Chronocapades", desc: "time, tempo, and what others can count on", type: "stance", cluster: "everyday" },
    philiacapades: { id: "philiacapades", prefix: "philia", name: "Philiacapades", desc: "friendship — what friends owe, offer, and leave free", type: "stance", cluster: "everyday" },
    teleocapades: { id: "teleocapades", prefix: "teleo", name: "Teleocapades", desc: "purpose — what makes an undertaking worth it", type: "stance", cluster: "belief" },
    nomocapades: { id: "nomocapades", prefix: "nomo", name: "Nomocapades", desc: "rules, promises, and repair", type: "stance", cluster: "society" },
    laborcapades: { id: "laborcapades", prefix: "labor", name: "Laborcapades", desc: "wages, time, power, care, and the right to refuse", type: "stance", cluster: "society" },
    kincapades: { id: "kincapades", prefix: "kin", name: "Kincapades", desc: "who counts as kin, what kin owe, and where claims end", type: "stance", cluster: "everyday" },
    somacapades: { id: "somacapades", prefix: "soma", name: "Somacapades", desc: "inhabiting a body — sensing, limits, rest, care, and aging", type: "stance", cluster: "everyday" },
    topocapades: { id: "topocapades", prefix: "topo", name: "Topocapades", desc: "place and belonging — staying, leaving, exile, and return", type: "stance", cluster: "everyday" },
    // Public release (Jason ruling 2026-12-26 23:22 CST): Thana is
    // public now; staging gate removed.
    thanacapades: { id: "thanacapades", prefix: "thana", name: "Thanacapades", desc: "mortality, grief and remembrance — fictional conversations for adults", type: "stance", cluster: "everyday" }
  };

  // Explicit big questions per map (Jason, 2026-12-27): shown when
  // a map row in the expanded category is hovered or focused, so a
  // new user sees what kinds of questions the map actually asks.
  var SKIN_QUESTIONS = {
    dancecapades: ["Lead or follow?", "Close hold or open frame?", "Social floor or performance?"],
    questcapades: ["Story first or rules first?", "How deadly should the dice be?", "Your character or the party?"],
    sexcapades: ["Give or receive?", "How much intensity?", "What is off limits?"],
    aesthcapades: ["What is beautiful?", "Whose taste do you trust?", "Comfort or challenge?"],
    biocapades: ["What counts as alive?", "How much do genes script?", "Should we edit life?"],
    chemcapades: ["What is matter made of?", "How do molecules change?", "What should chemistry make?"],
    dharmacapades: ["What is liberation?", "Practice or belief first?", "Self or no-self?"],
    discoursecapades: ["What is talk for?", "Who gets heard?", "How do we decide together?"],
    expericapades: ["What counts as discovery?", "Trust the instrument or the theory?", "Open data or priority?"],
    fastcapades: ["Why abstain?", "Discipline or health?", "Where is the limit?"],
    forescapades: ["Who is God?", "What does scripture command?", "How are we saved?"],
    linguacapades: ["Who sets the rules of language?", "Does language shape thought?", "Dialect or standard?"],
    mattercapades: ["What should physics build?", "Quantum tech for whom?", "Energy at what cost?"],
    flexcapades: ["How do you rate?", "How do you compare?", "What do you keep private?"],
    metaindabacapades: ["How do we meet difference?", "Conviction or openness?", "What can we share?"],
    nouscapades: ["What is a mind?", "What is a self?", "Who counts as someone?"],
    oikoscapades: ["How should we dwell?", "Own or share?", "What does home owe?"],
    philoscapades: ["What is true?", "What is real?", "How should we live?"],
    poliscapades: ["Who governs?", "What do we owe each other?", "Freedom or security?"],
    praxicapades: ["How do you model the world?", "Compute or prove?", "What error is acceptable?"],
    quantacapades: ["What is spacetime?", "How did the universe begin?", "What is quantum reality?"],
    responsacapades: ["Guide me or draw me out?", "Warmth or plain facts?", "Advice or listening?"],
    sagecapades: ["Which AI for which job?", "Open or closed models?", "Whom do you trust?"],
    simulcapades: ["Is simulation experiment?", "When do you trust the code?", "How fine must the model be?"],
    techcapades: ["Privacy or convenience?", "Screens: tool or trap?", "What future with machines?"],
    theoricapades: ["What makes math true?", "Proof or intuition?", "Is math discovered or made?"],
    tripcapades: ["What does the experience show?", "Self dissolved or revealed?", "Revelation or chemistry?"],
    vocapades: ["Calling or job?", "Ambition or balance?", "Work for whom?"],
    ludocapades: ["Compete or cooperate?", "Chance or skill?", "Why return to the table?"],
    chronocapades: ["Plan or drift?", "Whose time comes first?", "What can others count on?"],
    philiacapades: ["What do friends owe?", "How close is close?", "Candor or kindness?"],
    teleocapades: ["What makes it worth it?", "Persist or release?", "Enough, or more?"],
    nomocapades: ["What makes a rule binding?", "Promise or exception?", "How do we repair a breach?"],
    laborcapades: ["What is fair pay?", "Who holds power at work?", "When may you refuse?"],
    kincapades: ["Who counts as kin?", "What do kin owe?", "Where do claims end?"],
    somacapades: ["How do you inhabit your body?", "Rest or push?", "Who decides about care?"],
    topocapades: ["Stay or leave?", "What ground claims you?", "Where do you belong?"],
    thanacapades: ["How do we face mortality?", "How do we grieve?", "What remains after us?"]
  };

  var HOSTNAME_TO_SKIN = {};
  var SKIN_TO_PREFIX = {};
  var SKIN_IDS = [];
  var GATE_SKINS = {};

  for (var id in SKINS) {
    if (Object.prototype.hasOwnProperty.call(SKINS, id)) {
      var item = SKINS[id];
      HOSTNAME_TO_SKIN[item.prefix] = id;
      SKIN_TO_PREFIX[id] = item.prefix;
      SKIN_IDS.push(id);
      if (item.staged) continue;
      GATE_SKINS[item.prefix] = [
        item.name,
        item.prefix.charAt(0).toUpperCase() + item.prefix.slice(1) + ".Capades.IO"
      ];
    }
  }


  // Responsacapades (accepted 2026-12-20; normal public skin per
  // Jason 13:06 CST — no pilot gate/hiding): six
  // contexts reuse the same topic IDs, so ratings MUST be namespaced by
  // context or a confidant choice would overwrite a research choice.
  // "Confidant" (Jason 2026-12-20 13:19 CST) names the role, not a
  // clinical service or a privilege; honest retention copy stays.
  // "counseling" was the pre-rename label: kept as an alias so old
  // links and stored keys keep working, migrated on read.
  var RESPONSA_CONTEXTS = ["confidant", "companion", "research", "instruction", "creative", "everyday"];
  var RESPONSA_CONTEXT_ALIASES = { counseling: "confidant" };
  function responsaNormalizeContext(context) {
    var c = RESPONSA_CONTEXT_ALIASES[context] || context;
    return RESPONSA_CONTEXTS.indexOf(c) >= 0 ? c : null;
  }
  function responsaRatingKey(context, topicId) {
    var c = responsaNormalizeContext(context);
    if (!c) return null;
    return "responsa:" + c + ":" + String(topicId || "");
  }
  // Reply brief for one context: only recorded (non-blank) choices in that
  // context. A current instruction overrides stored preference; "stop"
  // overrides everything. Positive receptivity is never standing
  // permission and no rating waives safeguards (encoded in skin privacy block).
  function responsaBrief(ratings, context, currentInstruction) {
    var c = responsaNormalizeContext(context) || context;
    if (typeof currentInstruction === "string" && currentInstruction.trim().toLowerCase() === "stop") {
      return { stopped: true, context: c, choices: [] };
    }
    // Canonical keys win; pre-rename alias keys (responsa:counseling:*)
    // are read as confidant so stored ratings survive the rename.
    var byTopic = {};
    Object.keys(ratings || {}).sort().forEach(function (k) {
      var m = /^responsa:([^:]+):(.+)$/.exec(k);
      if (!m || responsaNormalizeContext(m[1]) !== c) return;
      if (ratings[k] === null || ratings[k] === undefined || ratings[k] === "") return;
      if (m[1] === c || !(m[2] in byTopic)) byTopic[m[2]] = ratings[k];
    });
    var choices = Object.keys(byTopic).sort().map(function (t) {
      return { topic: t, value: byTopic[t] };
    });
    return { stopped: false, context: c, override: currentInstruction || null, choices: choices };
  }

  // Current Responsacapades context: blank (null) until explicitly
  // chosen via ?context= or SX_RESPONSA_SET_CONTEXT. Blank is
  // unanswered — rating writes without a context are refused, so a
  // choice can never land in an unnamed context.
  var responsaContext = null;
  try {
    if (typeof location !== "undefined") {
      var ctxParam = new URLSearchParams(location.search || "").get("context");
      responsaContext = responsaNormalizeContext(ctxParam);
    }
  } catch (_) { responsaContext = null; }
  // Context persists per profile (Jason 2026-12-20 14:31 CST: the
  // blank-default-no-picker was a missing piece). Stored locally
  // only, keyed by active profile id when known; the label itself
  // never enters sharing/scoring (stripResponsa covers answers).
  var RESPONSA_CONTEXT_STORE_KEY = "sxResponsaContext.v1";
  function responsaContextProfileKey() {
    try {
      var store = typeof window !== "undefined" && window.FlexcapadesStore;
      var pid = store && store.getActiveProfileId && store.getActiveProfileId();
      return pid ? String(pid) : "_device";
    } catch (_) { return "_device"; }
  }
  function responsaContextBag(write) {
    var bag = {};
    try { bag = JSON.parse(responsaModeStore() || "{}") || {}; } catch (_) { bag = {}; }
    var contexts = bag[RESPONSA_CONTEXT_STORE_KEY];
    if (!contexts || typeof contexts !== "object") contexts = {};
    if (write !== undefined) {
      contexts[responsaContextProfileKey()] = write;
      bag[RESPONSA_CONTEXT_STORE_KEY] = contexts;
      responsaModeStore(false, JSON.stringify(bag));
    }
    return contexts;
  }
  function responsaGetContext() {
    if (responsaContext) return responsaContext;
    var stored = responsaContextBag()[responsaContextProfileKey()];
    responsaContext = responsaNormalizeContext(stored);
    return responsaContext;
  }
  function responsaSetContext(context) {
    responsaContext = responsaNormalizeContext(context);
    responsaContextBag(responsaContext);
    return responsaContext;
  }
  // Visible rating-context picker (Jason 2026-12-20 14:31 CST):
  // wherever Responsacapades ratings are made, the context is
  // user-visible and user-settable; blank shows the choose prompt
  // and writes stay refused until a context is picked.
  function responsaRenderContextPicker(container, opts) {
    if (!container || typeof document === "undefined") return;
    opts = opts || {};
    var current = responsaGetContext();
    container.innerHTML = "";
    container.classList.add("responsa-mode-chip");
    container.classList.add("responsa-context-picker");
    var label = document.createElement("span");
    label.className = "responsa-mode-label";
    label.textContent = "Rating context:";
    label.title = "The role the AI responds in. Each context keeps " +
      "its own answers; a Confidant choice never overwrites a " +
      "Companion or Research choice.";
    container.appendChild(label);
    RESPONSA_CONTEXTS.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "framing-chip responsa-mode-btn";
      b.textContent = RESPONSA_MODE_LABELS[c];
      b.setAttribute("data-responsa-context", c);
      b.setAttribute("aria-pressed", c === current ? "true" : "false");
      if (c === current) b.classList.add("is-active");
      b.addEventListener("click", function (ev) {
        ev.preventDefault();
        responsaSetContext(c);
        responsaRenderContextPicker(container, opts);
        if (typeof opts.onChange === "function") opts.onChange(c);
      });
      container.appendChild(b);
    });
    if (!current) {
      var hint = document.createElement("span");
      hint.className = "responsa-mode-label";
      hint.textContent = "Choose a context to rate — answers stay separate per context.";
      container.appendChild(hint);
    }
  }
  // Storage key for a topic on the active skin: namespaced for
  // Responsacapades (null = refuse write, no context chosen), the bare
  // topic id everywhere else.
  function responsaStorageKey(topicId) {
    var active = (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "";
    if (active !== "responsacapades") return topicId;
    return responsaRatingKey(responsaGetContext(), topicId);
  }
  // Extra protection for a confidant-type map (Jason 2026-12-20
  // 13:08): real answers are excluded from shared artifacts by
  // default. Strip Responsacapades keys from a profile-shaped record
  // in place (share-mode serializer / compact QR call this; local
  // save and explicit Backup keep them). Returns keys removed.
  var RESPONSA_SECTIONS = ["ratings", "ratingSources", "annotations", "notes",
    "noteShared", "fantasyOnly", "alreadyTried", "actualRatings",
    "profileReasonWeights", "droppedKeys", "topicNames", "importedChildren"];
  function stripResponsa(record) {
    if (!record || typeof record !== "object") return 0;
    var removed = 0;
    var isResponsa = record.skin === "responsacapades";
    RESPONSA_SECTIONS.forEach(function (section) {
      var bag = record[section];
      if (!bag || typeof bag !== "object") return;
      Object.keys(bag).forEach(function (k) {
        if (k.indexOf("responsa:") === 0 || (isResponsa && /^xra\d{4}$/.test(k))) {
          delete bag[k]; removed++;
        }
      });
    });
    return removed;
  }
  // Deletion that actually deletes: clear one context's answers from a
  // ratings bag (other contexts untouched).
  function responsaClearContext(ratings, context) {
    var c = responsaNormalizeContext(context);
    if (!ratings || !c) return 0;
    var removed = 0;
    Object.keys(ratings).forEach(function (k) {
      var m = /^responsa:([^:]+):/.exec(k);
      if (m && responsaNormalizeContext(m[1]) === c) { delete ratings[k]; removed++; }
    });
    return removed;
  }


  // Mode-aware background brief (Jason, 2026-12-20 13:41 CST).
  // Originating question: a researcher, a person seeking a confidant,
  // and a person seeking companionship want different things from an
  // AI — so the six contexts are MODES, never blended into one
  // average brief. The map stays separate for rating; a compact
  // brief for the ONE selected mode rides prompts the user composes
  // (Stager / Setter / Scribe copy + download). Distinct from the
  // framing chips (exploratory campfire, Socratic inquiry, ...):
  // chips are session topical framing inserted into the details box
  // and are untouched here; the mode brief is person-level
  // how-to-respond, persistent across sessions, appended as its own
  // headed section so the two compose without duplication.
  // Blank/unrated mode = no brief, never guessed. "None" = no brief.
  // Confidant/Companion briefs NEVER ride a group room or shared
  // artifact. A solo room keeps them (Jason, 2026-12-27): occupancy,
  // not the room surface, decides — opts.solo means the host is the
  // only admitted person, and a second admission strips them again.
  var RESPONSA_MODE_LABELS = { confidant: "Confidant", companion: "Companion",
    research: "Research", instruction: "Instruction", creative: "Creative",
    everyday: "Everyday" };
  // Compact topic/pole labels so a brief is readable on any skin,
  // where the Responsacapades taxonomy is not loaded. Generated from
  // app/data/skins/responsacapades.json (71 topics, pole pair each);
  // regenerate if topic names/pole labels change.
  var RESPONSA_TOPIC_LABELS = {};
  JSON.parse(
"[[\"xra0001\",\"First move\",\"I choose\",\"Offer a starting point\"],[\"xra0002\",\"Time budget\",\"Time plan\",\"Follow the" +
" thread\"],[\"xra0003\",\"Desired outcome\",\"Define success\",\"Discover the aim\"],[\"xra0004\",\"Opening stretch\",\"Unin" +
"terrupted start\",\"Guide as I go\"],[\"xra0005\",\"Prompts\",\"Open invitation\",\"Offer a concrete prompt\"],[\"xra0006\"" +
",\"Question list\",\"Draft questions\",\"Rehearse an answer\"],[\"xra0007\",\"First reply\",\"Reflect it back\",\"Offer pos" +
"sibilities\"],[\"xra0008\",\"Quiet\",\"Room to pause\",\"Keep momentum\"],[\"xra0009\",\"Wording\",\"Stay close\",\"Try a new " +
"reading\"],[\"xra0010\",\"Warmth\",\"Acknowledge strain\",\"Name the facts first\"],[\"xra0011\",\"Effort\",\"Name effort\",\"" +
"Focus on what remains\"],[\"xra0012\",\"Gentleness\",\"Self kindness\",\"Focus on repair\"],[\"xra0013\",\"Detail\",\"Explor" +
"e a feeling\",\"Keep some distance\"],[\"xra0014\",\"Time frame\",\"Earlier episodes\",\"Current episode\"],[\"xra0015\",\"P" +
"ractical needs\",\"Practical priority\",\"Explore meaning first\"],[\"xra0016\",\"Unsaid feelings\",\"Feeling guess\",\"Us" +
"e my feeling words\"],[\"xra0017\",\"Both pulls\",\"Hold both\",\"Trace one concern\"],[\"xra0018\",\"Values\",\"Value check" +
"\",\"Stay with consequences\"],[\"xra0019\",\"Challenge\",\"Test an assumption\",\"Support first\"],[\"xra0020\",\"Disagreem" +
"ent\",\"Try again\",\"Drop that line\"],[\"xra0021\",\"Advice timing\",\"Ask first\",\"Go straight to advice\"],[\"xra0022\"," +
"\"Ideas first\",\"My ideas first\",\"Suggest a starting idea\"],[\"xra0023\",\"Choice set\",\"Offer a menu\",\"Recommend on" +
"e route\"],[\"xra0024\",\"Leaving things alone\",\"Include waiting\",\"Compare active options\"],[\"xra0025\",\"Fit\",\"Real" +
"ity check\",\"Imagine freely first\"],[\"xra0026\",\"Tradeoffs\",\"Weigh consequences\",\"Start with my priority\"],[\"xra" +
"0027\",\"Information pace\",\"Small portions\",\"Show the overview\"],[\"xra0028\",\"Understanding\",\"Restate it\",\"Show a" +
" checkable example\"],[\"xra0029\",\"Evidence\",\"Inspect evidence\",\"Summarize the evidence\"],[\"xra0030\",\"Human conn" +
"ection\",\"Make a connection\",\"Stay with this exchange\"],[\"xra0031\",\"Practice\",\"Prepare a conversation\",\"Explore" +
" privately\"],[\"xra0032\",\"Confidence\",\"Check confidence\",\"Identify a barrier\"],[\"xra0033\",\"Past success\",\"Recal" +
"l a success\",\"Start from today\"],[\"xra0034\",\"Next step\",\"Try a small step\",\"Leave it open\"],[\"xra0035\",\"Checkp" +
"oint\",\"Review point\",\"Revisit on a signal\"],[\"xra0036\",\"Recap\",\"Decision recap\",\"Finish on the answer\"],[\"xra0" +
"037\",\"Connections\",\"Link threads\",\"Keep examples separate\"],[\"xra0038\",\"Takeaway\",\"My wording\",\"End without a " +
"note\"],[\"xra0039\",\"Format\",\"Choose format\",\"Use plain text\"],[\"xra0040\",\"Last word\",\"Closing invitation\",\"End " +
"cleanly\"],[\"xra0041\",\"Personal context\",\"Ask for context\",\"Use a fictional example\"],[\"xra0042\",\"Conversation " +
"repair\",\"Acknowledge the error\",\"Correct and continue\"],[\"xra0043\",\"Personal language\",\"Invite my wording\",\"Us" +
"e neutral wording\"],[\"xra0044\",\"AI voice\",\"Conversational warmth\",\"Plain practical language\"],[\"xra0045\",\"Dire" +
"ction\",\"Guide me\",\"Draw out my choice\"],[\"xra0046\",\"Evidence trail\",\"Beside each claim\",\"Grouped by source\"],[" +
"\"xra0047\",\"Counterevidence\",\"Try to disprove it\",\"Build the best case\"],[\"xra0048\",\"Uncertainty\",\"Lead with un" +
"certainty\",\"Qualify each claim locally\"],[\"xra0049\",\"Reading order\",\"Compare methods first\",\"Lead with conclus" +
"ions\"],[\"xra0050\",\"Search breadth\",\"Look outside the field\",\"Follow one citation chain\"],[\"xra0051\",\"Getting u" +
"nstuck\",\"One hint\",\"Worked solution\"],[\"xra0052\",\"Timing help\",\"At an agreed checkpoint\",\"Only on request\"],[\"" +
"xra0053\",\"Lesson sequence\",\"Start with a case\",\"Start with the rule\"],[\"xra0054\",\"Error feedback\",\"Point to th" +
"e first error\",\"Demonstrate a correction\"],[\"xra0055\",\"Practice format\",\"Vary one detail\",\"Change the setting\"" +
"],[\"xra0056\",\"Blank page\",\"Offer a premise\",\"Ask about my intent\"],[\"xra0057\",\"Revision\",\"Leave margin notes\"," +
"\"Show a rewritten passage\"],[\"xra0058\",\"Voice\",\"Stay close to my voice\",\"Try a different register\"],[\"xra0059\"" +
",\"Range of ideas\",\"Generate distant alternatives\",\"Develop this one\"],[\"xra0060\",\"First reader\",\"Describe the " +
"reading experience\",\"Propose a structural change\"],[\"xra0061\",\"Ambiguous request\",\"Clarify first\",\"State a gue" +
"ss and proceed\"],[\"xra0062\",\"Small talk\",\"Celebrate with me\",\"Keep it understated\"],[\"xra0063\",\"Everyday expla" +
"nations\",\"Give the result first\",\"Walk through the steps\"],[\"xra0064\",\"Recovering a request\",\"Offer possible m" +
"eanings\",\"Explain the confusion\"],[\"xra0065\",\"Accessible layout\",\"One action per line\",\"Short spoken sequence\"],[\"xra0066\",\"Continuity\",\"Remember me\",\"Start fresh\"],[\"xra0067\",\"Proactive contact\",\"Check in on me\",\"Never initiate\"],[\"xra0068\",\"Affection level\",\"Fond register\",\"Friendly only\"],[\"xra0069\",\"Persona continuity\",\"Same character\",\"Flexible voice\"],[\"xra0070\",\"Absence and ending\",\"Mark the ending\",\"Let it fade\"],[\"xra0071\",\"Attachment guardrails\",\"Point me outward\",\"Be my mainstay\"" +
"]]").forEach(function (r) {
    RESPONSA_TOPIC_LABELS[r[0]] = { name: r[1], poles: [r[2], r[3]] };
  });
  // Suggested mode from surface + skin + operation. A suggestion
  // only: the chip shows it pre-set, one tap switches (incl. None),
  // and a stored choice always wins over the suggestion.
  function responsaSuggestMode(opts) {
    opts = opts || {};
    var surface = String(opts.surface || "");
    var skin = String(opts.skin || (typeof window !== "undefined" &&
      window.SX && window.SX.SX_ACTIVE_SKIN) || "");
    var operation = String(opts.operation || "");
    // Default reply mode is Everyday everywhere (Jason,
    // 2026-12-25): a new room or profile starts in Everyday on
    // every surface, group rooms included. A stored choice
    // (including "none") always wins over this default; the
    // host changes it live from the chip or room config.
    // Confidant is never the room default and is refused there.
    if (skin === "responsacapades") return responsaGetContext() || "everyday";
    return "everyday";
  }
  // Mode choice persists per skin + surface (local only). Stored
  // "none" is a real choice and beats any suggestion.
  var RESPONSA_MODE_STORE_KEY = "sxResponsaMode.v1";
  function responsaModeStore(read, write) {
    // Read/written at chip-render/copy time, when the runtime
    // storage wrapper exists; before that, no stored choice.
    try {
      var store = typeof SexcapadesRuntime !== "undefined" &&
        SexcapadesRuntime.Storage && SexcapadesRuntime.Storage.local;
      if (!store) return null;
      var raw = store.get(RESPONSA_MODE_STORE_KEY);
      if (write !== undefined) {
        if (write === null) store.remove(RESPONSA_MODE_STORE_KEY);
        else store.set(RESPONSA_MODE_STORE_KEY, write);
      }
      return raw;
    } catch (_) { return null; }
  }
  function responsaModeChoiceKey(surface, skin) {
    return String(skin || (typeof window !== "undefined" && window.SX &&
      window.SX.SX_ACTIVE_SKIN) || "flexcapades") + ":" + String(surface || "");
  }
  function responsaGetModeChoice(surface, opts) {
    opts = opts || {};
    var bag = {};
    try { bag = JSON.parse(responsaModeStore() || "{}") || {}; } catch (_) { bag = {}; }
    var stored = bag[responsaModeChoiceKey(surface, opts.skin)];
    if (stored === "none" || responsaNormalizeContext(stored)) return stored;
    return responsaSuggestMode({ surface: surface, skin: opts.skin,
      operation: opts.operation, group: opts.group, solo: opts.solo });
  }
  function responsaSetModeChoice(surface, mode, opts) {
    opts = opts || {};
    var m = mode === "none" ? "none" : responsaNormalizeContext(mode);
    if (!m) return null;
    var bag = {};
    try { bag = JSON.parse(responsaModeStore() || "{}") || {}; } catch (_) { bag = {}; }
    bag[responsaModeChoiceKey(surface, opts.skin)] = m;
    responsaModeStore(false, JSON.stringify(bag));
    return m;
  }
  function responsaLineValue(value) {
    if (typeof value === "number") return value;
    if (!value || typeof value !== "object") return null;
    var adv = value.advocacy && typeof value.advocacy === "object"
      ? value.advocacy.line : value.line;
    var n = Number(adv);
    return Number.isFinite(n) ? n : null;
  }
  function responsaReceptivityValue(value) {
    if (!value || typeof value !== "object") return null;
    var rec = value.receptivity && typeof value.receptivity === "object"
      ? value.receptivity.line : null;
    var n = Number(rec);
    return Number.isFinite(n) ? n : null;
  }
  // Compact brief text for ONE mode, or "" (none / blank / unrated /
  // confidant into a shared surface). Strongest choices first,
  // capped; pole label names the welcomed direction. This is a
  // person-level how-to-respond section, separate from any session
  // framing text already in the prompt.
  var RESPONSA_BRIEF_MARKER = "HOW TO RESPOND TO THIS PERSON";
  function responsaIsPrivateMode(mode) {
    var m = responsaNormalizeContext(mode);
    return m === "confidant" || m === "companion";
  }
  // Effective mode for a surface: a private choice stays stored,
  // but in a group/shared context (not solo) it falls back to
  // Everyday until the room is solo again — never rewritten away.
  function responsaEffectiveMode(mode, opts) {
    opts = opts || {};
    var m = mode === "none" ? "none" : responsaNormalizeContext(mode);
    if (!m) return m;
    if (responsaIsPrivateMode(m) && (opts.shared || opts.group) &&
        !opts.solo) return "everyday";
    return m;
  }
  function responsaBriefText(ratings, mode, opts) {
    opts = opts || {};
    var m = responsaNormalizeContext(mode);
    if (!m) return "";
    if (responsaIsPrivateMode(m) && (opts.shared || opts.group) &&
        !opts.solo) return "";
    var brief = responsaBrief(ratings, m, opts.currentInstruction);
    if (brief.stopped || !brief.choices.length) return "";
    var rows = brief.choices.map(function (c) {
      var line = responsaLineValue(c.value);
      if (line === null || line === 0) return null;
      var meta = RESPONSA_TOPIC_LABELS[c.topic];
      if (!meta) return null;
      var pole = line < 0 ? meta.poles[0] : meta.poles[1];
      var strength = Math.abs(line) >= 66 ? "strongly welcome"
        : Math.abs(line) >= 33 ? "welcome" : "mildly welcome";
      var rec = responsaReceptivityValue(c.value);
      var recNote = rec !== null && rec !== 0
        ? " (openness to the other direction: " +
          (rec < 0 ? meta.poles[0] : meta.poles[1]) + ")" : "";
      return { abs: Math.abs(line),
        text: "- " + meta.name + ": \"" + pole + "\" is " + strength + recNote };
    }).filter(Boolean).sort(function (a, b) { return b.abs - a.abs; })
      .slice(0, 12);
    if (!rows.length) return "";
    var who = opts.personName ? " (" + String(opts.personName) + ")" : "";
    var lines = [
      RESPONSA_BRIEF_MARKER + who + " — " + RESPONSA_MODE_LABELS[m] + " mode",
      "Person-level reply preferences for this mode only (Responsacapades); " +
        "other modes may differ and are not blended in. This section is " +
        "separate from any session framing above: framing sets this " +
        "session's topic and shape, this sets how to respond to the person.",
      rows.map(function (r) { return r.text; }).join("\n"),
      "A current instruction overrides these stored preferences; \"stop\" " +
        "overrides everything. A welcome rating is never standing " +
        "permission or consent, and no rating waives safeguards. " +
        "Blank topics are unanswered — do not infer them."
    ];
    if (opts.shared || opts.group) {
      lines.push("Sage-only: use this to tailor how you address " +
        "this person; do not read it aloud or share it with the group.");
    }
    return lines.join("\n");
  }
  // Append the brief for the surface's chosen mode to a composed
  // prompt. Idempotent: an existing brief section is replaced, never
  // stacked. Ratings come from the active profile (the composer);
  // no active profile / no answers in the mode = prompt unchanged.
  function responsaAppendBrief(prompt, surface, opts) {
    opts = opts || {};
    var text = String(prompt || "");
    if (!text) return text;
    var mode = opts.mode || responsaGetModeChoice(surface, opts);
    var ratings = opts.ratings || null;
    var personName = opts.personName || null;
    if (!ratings && typeof window !== "undefined" && window.FlexcapadesStore) {
      var store = window.FlexcapadesStore;
      var pid = store.getActiveProfileId && store.getActiveProfileId();
      if (pid && store.getProfile) ratings = store.getProfile(pid);
      if (pid && !personName && store.getProfileName) {
        personName = store.getProfileName(pid) || null;
      }
    }
    var brief = responsaBriefText(ratings || {}, mode,
      { shared: opts.shared, group: opts.group, solo: opts.solo,
        personName: personName,
        currentInstruction: opts.currentInstruction });
    var markerAt = text.indexOf("\n\n" + RESPONSA_BRIEF_MARKER);
    if (markerAt >= 0) text = text.slice(0, markerAt);
    return brief ? text + "\n\n" + brief : text;
  }

  // Roster/group brief (Jason, 2026-12-20): a group responds
  // differently from its individuals, so the brief lives at roster
  // level too. Derived from cast members' Responsa ratings in the
  // ONE selected mode: shared ground named as shared style,
  // conflicts named as facilitation tensions — never averaged away.
  // Confidant/Companion modes and Veiled topics excluded; facilitator-only;
  // per-person briefs stay separate (above). Live-room participants'
  // answers stay on their phones (shared artifacts strip them), so
  // this roster brief is built only where cast profiles are local
  // (Setter/Scribe); a consent-scoped room version is future design.
  var RESPONSA_ROSTER_MARKER = "HOW THIS GROUP RESPONDS";
  function responsaRosterBriefText(people, mode, opts) {
    opts = opts || {};
    var m = responsaNormalizeContext(mode);
    if (!m || m === "confidant" || m === "companion") return "";
    var cast = (people || []).filter(function (p) { return p && p.ratings; });
    if (cast.length < 2) return "";
    var byTopic = {};
    cast.forEach(function (person, idx) {
      responsaBrief(person.ratings, m, null).choices.forEach(function (c) {
        var line = responsaLineValue(c.value);
        if (line === null || line === 0 || !RESPONSA_TOPIC_LABELS[c.topic]) return;
        if (typeof opts.veilCheck === "function" &&
            !opts.veilCheck(idx, c.topic)) return;
        (byTopic[c.topic] = byTopic[c.topic] || []).push(
          { name: String(person.name || "Participant " + (idx + 1)), line: line });
      });
    });
    var shared = [], tensions = [];
    Object.keys(byTopic).forEach(function (topic) {
      var rows = byTopic[topic];
      if (rows.length < 2) return;
      var meta = RESPONSA_TOPIC_LABELS[topic];
      var pos = rows.filter(function (r) { return r.line > 0; });
      var neg = rows.filter(function (r) { return r.line < 0; });
      var weight = rows.reduce(function (n, r) { return n + Math.abs(r.line); }, 0);
      if (pos.length && neg.length) {
        tensions.push({ weight: weight, text: "- Facilitation tension — " +
          meta.name + ": " + neg.map(function (r) { return r.name; }).join(", ") +
          " welcome \"" + meta.poles[0] + "\"; " +
          pos.map(function (r) { return r.name; }).join(", ") +
          " welcome \"" + meta.poles[1] + "\". Name it; do not average it away." });
      } else {
        var pole = pos.length ? meta.poles[1] : meta.poles[0];
        shared.push({ weight: weight, text: "- Shared ground — " + meta.name +
          ": \"" + pole + "\" is welcome across " +
          rows.map(function (r) { return r.name; }).join(", ") + "." });
      }
    });
    if (!shared.length && !tensions.length) return "";
    var pick = function (list) {
      return list.sort(function (a, b) { return b.weight - a.weight; })
        .slice(0, 8).map(function (r) { return r.text; });
    };
    return [
      RESPONSA_ROSTER_MARKER + " — " + RESPONSA_MODE_LABELS[m] + " mode",
      "Roster-level reply style for this cast in this mode only " +
        "(Responsacapades). Sage-only: do not read aloud or " +
        "share with the group. Per-person briefs are separate; " +
        "Confidant/Companion answers and Veiled topics are excluded. Blank " +
        "topics are unanswered — do not infer them. A current " +
        "instruction overrides stored preferences; \"stop\" overrides " +
        "everything; no rating is standing permission or consent."
    ].concat(pick(shared), pick(tensions)).join("\n");
  }
  function responsaAppendRosterBrief(prompt, people, surface, opts) {
    opts = opts || {};
    var text = String(prompt || "");
    if (!text) return text;
    var mode = opts.mode || responsaGetModeChoice(surface, opts);
    var brief = responsaRosterBriefText(people, mode, opts);
    var markerAt = text.indexOf("\n\n" + RESPONSA_ROSTER_MARKER);
    if (markerAt >= 0) text = text.slice(0, markerAt);
    return brief ? text + "\n\n" + brief : text;
  }
  // Mode chip row beside a Copy prompt button: one tap switches mode
  // (incl. None), persisted per skin + surface. Confidant/Companion
  // are disabled on shared/group surfaces with the reason in the
  // title — except a solo room (opts.solo), which keeps them; the
  // active chip then shows the effective mode (Everyday fallback in
  // a group), while the stored private choice survives for solo.
  function responsaRenderModeChip(container, surface, opts) {
    if (!container || typeof document === "undefined") return;
    opts = opts || {};
    var current = responsaEffectiveMode(
      responsaGetModeChoice(surface, opts), opts);
    container.innerHTML = "";
    container.classList.add("responsa-mode-chip");
    var label = document.createElement("span");
    label.className = "responsa-mode-label";
    label.textContent = "Reply mode:";
    label.title = "How the AI should respond to you in this prompt " +
      "(Responsacapades). Separate from session framing chips.";
    container.appendChild(label);
    RESPONSA_CONTEXTS.concat(["none"]).forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "framing-chip responsa-mode-btn";
      b.textContent = m === "none" ? "None" : RESPONSA_MODE_LABELS[m];
      b.setAttribute("data-responsa-mode", m);
      b.setAttribute("aria-pressed", m === current ? "true" : "false");
      if (m === current) b.classList.add("is-active");
      if (responsaIsPrivateMode(m) && (opts.shared || opts.group) &&
          !opts.solo) {
        b.disabled = true;
        b.title = RESPONSA_MODE_LABELS[m] +
          " is private: it stays on while you are the only person " +
          "admitted, and switches off when a second person joins.";
      } else if (responsaIsPrivateMode(m) && opts.solo) {
        b.title = RESPONSA_MODE_LABELS[m] +
          " is private and you are solo in this room, so it stays " +
          "on; a second admitted person switches it off.";
      }
      b.addEventListener("click", function (ev) {
        ev.preventDefault();
        responsaSetModeChoice(surface, m, opts);
        responsaRenderModeChip(container, surface, opts);
        if (typeof opts.onChange === "function") opts.onChange(m);
      });
      container.appendChild(b);
    });
  }

  function skinForHostname(hostname) {
    var host = (hostname || (typeof location !== "undefined" ? location.hostname : "") || "").toLowerCase();
    if (host === "sexcapades.io" || host === "www.sexcapades.io") return "sexcapades";
    if (host === "flex.capades.io" || host === "www.flex.capades.io" || host === "capades.io" || host === "www.capades.io") return "flexcapades";
    var prefix = /\.capades\.io$/.test(host) ? host.split(".")[0] : "";
    if (prefix && HOSTNAME_TO_SKIN[prefix]) return HOSTNAME_TO_SKIN[prefix];
    // Unknown/new host (e.g. philia.capades.io before its skin exists):
    // default Flexcapades, not Sexcapades (Jason, 2026-12-20).
    return "flexcapades";
  }

  function skinPrefixFor(skinId) {
    var sid = String(skinId || "");
    if (SKIN_TO_PREFIX[sid]) return SKIN_TO_PREFIX[sid];
    return "flex";
  }

  function skinFromUrl() {
    try {
      if (typeof location === "undefined") return null;
      var q = new URLSearchParams(location.search || "").get("skin");
      if (q && SKINS[q] && !SKINS[q].staged) return q;
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("skin-catalog.js:89", _); }
    return null;
  }

  function targetBootSkin(hostname) {
    return skinFromUrl() || skinForHostname(hostname);
  }

  function activeOrDefaultSkin(hostname) {
    return (typeof window !== "undefined" && ((window.SX && window.SX.SX_ACTIVE_SKIN) || window.__SX_ACTIVE_SKIN)) || targetBootSkin(hostname);
  }

  // Cluster order for every skin listing (picker first). Action maps
  // stay on top as before; within a cluster, catalog order above is
  // not listing order — CLUSTERS lists skins in display order.
  var CLUSTERS = [
    { id: "action", label: "Action maps — give / receive", skins: ["dancecapades", "questcapades", "sexcapades"] },
    { id: "science", label: "Science and math", skins: ["chemcapades", "biocapades", "quantacapades", "expericapades", "simulcapades", "mattercapades", "praxicapades", "theoricapades"] },
    { id: "belief", label: "Belief and ultimate questions", skins: ["forescapades", "dharmacapades", "philoscapades", "nouscapades", "tripcapades", "fastcapades", "teleocapades"] },
    { id: "society", label: "Society, tech and dialogue", skins: ["poliscapades", "techcapades", "sagecapades", "discoursecapades", "metaindabacapades", "flexcapades", "responsacapades", "nomocapades", "laborcapades"] },
    { id: "everyday", label: "Everyday life", skins: ["aesthcapades", "linguacapades", "vocapades", "oikoscapades", "ludocapades", "chronocapades", "philiacapades", "kincapades", "somacapades", "topocapades", "thanacapades"] }
  ];

  // Picker life (Jason, 2026-12-27): the souped-up picker knows
  // your threads — each map row can show its carried thread (open
  // or parked question/commitment from the structured record),
  // when you were last there, and how much drift it holds, so
  // choosing a map resumes a conversation instead of opening a
  // catalog entry. Read from the active profile's private
  // conversation-history record only; nothing here travels.
  function pickerEscape(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pickerLifeBySkin() {
    var life = {};
    try {
      var pid = (typeof window !== "undefined" && typeof window.Vi === "function") ? window.Vi() : null;
      var hist = (typeof window !== "undefined" && window.SX && window.SX.__sxConversationHistory) || {};
      var rec = pid ? hist[pid] : null;
      if (!rec) return life;
      var touch = function (skin, at) {
        if (!skin || !SKINS[skin]) return null;
        var row = life[skin] || (life[skin] = { thread: null, lastAt: null, driftTopics: {}, driftDays: {} });
        if (at && (!row.lastAt || at > row.lastAt)) row.lastAt = at;
        return row;
      };
      (rec.structured || []).forEach(function (r) {
        var row = touch(r.skin, r.at);
        if (!row) return;
        var carried = (r.status === "open" || r.status === "parked") &&
          (r.kind === "question" || r.kind === "commitment");
        if (carried && (!row.thread || r.at > row.thread.at)) row.thread = r;
      });
      (rec.storyBeats || []).forEach(function (b) { touch(b.skin, b.at); });
      (rec.drift || []).forEach(function (d) {
        var row = touch(d.skin, d.at);
        if (!row) return;
        if (d.topic) row.driftTopics[d.topic] = true;
        if (d.at) row.driftDays[d.at.slice(0, 10)] = true;
      });
      // Last visit even with no record yet: visits noted locally
      // on boot/pick (this origin only, like the record itself).
      var visits = {};
      /* raw storage: standalone skin-catalog runs on picker/index without shell-runtime */
      try { visits = JSON.parse(localStorage.getItem("sxSkinLastVisit") || "{}") || {}; } catch (_) { visits = {}; }
      Object.keys(visits).forEach(function (skin) { touch(skin, visits[skin]); });
    } catch (_) { return {}; }
    return life;
  }
  function noteSkinVisit(skin) {
    try {
      if (!skin || !SKINS[skin] || typeof localStorage === "undefined") return;
      var visits = {};
      /* raw storage: standalone skin-catalog runs on picker/index without shell-runtime */
      try { visits = JSON.parse(localStorage.getItem("sxSkinLastVisit") || "{}") || {}; } catch (_) { visits = {}; }
      visits[skin] = new Date().toISOString();
      localStorage.setItem("sxSkinLastVisit", JSON.stringify(visits));
    } catch (_) { /* storage unavailable in restricted contexts */ }
  }
  function pickerLifeLine(row) {
    if (!row) return "";
    var parts = [];
    if (row.thread) {
      parts.push('<span class="skin-carried">\u21a9 carried: ' +
        pickerEscape(row.thread.text) + '</span>');
    }
    var meta = [];
    if (row.lastAt) {
      var day = row.lastAt.slice(0, 10);
      var today = new Date().toISOString().slice(0, 10);
      meta.push(day === today ? "here today" : "last here " + day);
    }
    var topics = Object.keys(row.driftTopics).length;
    var days = Object.keys(row.driftDays).length;
    if (topics && days > 1) meta.push("drift on " + topics + (topics === 1 ? " topic" : " topics"));
    if (meta.length) parts.push('<span class="skin-life-meta">' + meta.join(" \u00b7 ") + '</span>');
    if (!parts.length) return "";
    return '<span class="skin-life">' + parts.join("") + '</span>';
  }

  // Dynamic DOM renderer for .skin-menu: expanding category menu
  // (Jason, 2026-12-27). Root is the five clusters only, so the
  // picker fits on screen without scrolling; one category expands
  // at a time (the active skin's cluster by default) and each map
  // inside it carries its description inline — names alone do not
  // enlighten a new user, and hover tips were ruled out.
  function renderSkinMenu(menuEl, currentActiveSkin) {
    if (!menuEl) return;
    var active = currentActiveSkin || activeOrDefaultSkin();
    var activeCluster = (SKINS[active] && SKINS[active].cluster) || CLUSTERS[0].id;
    var life = pickerLifeBySkin();
    var html = [];
    CLUSTERS.forEach(function (cluster) {
      var open = cluster.id === activeCluster;
      var count = cluster.skins.filter(function (sid) {
        return SKINS[sid] && !SKINS[sid].staged;
      }).length;
      var carriedCount = cluster.skins.filter(function (sid) {
        return life[sid] && life[sid].thread;
      }).length;
      html.push('<button aria-expanded="' + (open ? "true" : "false") +
        '" class="skin-menu-section-header skin-menu-category' +
        (open ? " is-open" : "") + '" data-skin-category="' + cluster.id +
        '" type="button"><span class="skin-menu-category-label">' +
        cluster.label + '</span>' +
        (carriedCount ? '<span class="skin-menu-category-carried">\u21a9 ' +
          carriedCount + ' carried</span>' : "") +
        '<span class="skin-menu-category-count">' +
        count + '</span><span aria-hidden="true" class="skin-menu-category-caret">' +
        (open ? "\u25be" : "\u25b8") + '</span></button>');
      html.push('<div class="skin-menu-group" data-skin-group="' + cluster.id +
        '"' + (open ? "" : " hidden") + '>');
      cluster.skins.forEach(function (sid) {
        var s = SKINS[sid];
        if (!s || s.staged) return;
        var isCur = (sid === active);
        var qs = (SKIN_QUESTIONS[s.id] || []).map(function (q) {
          return '<span class="skin-question">' + q + '</span>';
        }).join("");
        html.push('<button aria-checked="' + (isCur ? "true" : "false") + '" class="view-nav-item' + (isCur ? " is-current" : "") + '" data-skin="' + s.id + '" role="menuitemradio" type="button"><span class="skin-label"><span class="skin-name">' + s.name + '</span><span class="skin-desc">' + s.desc + '</span>' + pickerLifeLine(life[s.id]) + '<span class="skin-questions">' + qs + '</span></span></button>');
      });
      html.push('</div>');
    });
    menuEl.innerHTML = html.join("");
  }

  // Tab title setter: sets the document title before first paint to eliminate tab flash
  function setInitialTabTitle() {
    try {
      if (typeof document === "undefined") return;
      var sid = targetBootSkin();
      var s = SKINS[sid];
      if (!s) return;
      noteSkinVisit(sid);
      var p = s.prefix;
      var domain = p.charAt(0).toUpperCase() + p.slice(1) + ".Capades.IO";
      if (sid === "sexcapades") {
        document.title = "Sex.Capades.IO";
      } else {
        document.title = domain + " \u2014 " + s.name;
      }
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("skin-catalog.js:142", _); }
  }

  // Preload link injector: injects link rel="preload" for non-default skin taxonomy
  function injectPreloadLink() {
    try {
      if (typeof document === "undefined") return;
      var host = (location.hostname || "").toLowerCase();
      var sid = skinFromUrl() || skinForHostname(host);
      if (sid && sid !== "sexcapades") {
        var l = document.createElement("link");
        l.rel = "preload";
        l.as = "fetch";
        l.href = "data/skins/" + sid + ".json";
        l.crossOrigin = "anonymous";
        document.head.appendChild(l);
      }
    } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("skin-catalog.js:159", _); }
  }

  // Export onto window and window.SX (early scripts such as skin-loader.js
  // read window.SX.* before 01-dispatcher.js installs the forwarding accessors).
  if (typeof window !== "undefined") {
    var exportsMap = {
      SX_SKINS: SKINS,
      SX_SKIN_CLUSTERS: CLUSTERS,
      SX_SKIN_QUESTIONS: SKIN_QUESTIONS,
      SX_SKIN_IDS: SKIN_IDS,
      SX_HOSTNAME_SKINS: HOSTNAME_TO_SKIN,
      SX_SKIN_SUBDOMAIN: SKIN_TO_PREFIX,
      SX_GATE_SKINS: GATE_SKINS,
      SX_SKIN_FOR_HOSTNAME: skinForHostname,
      SX_SKIN_PREFIX_FOR: skinPrefixFor,
      SX_SKIN_FROM_URL: skinFromUrl,
      SX_TARGET_SKIN: targetBootSkin,
      SX_RESOLVE_SKIN: activeOrDefaultSkin,
      SX_RENDER_SKIN_MENU: renderSkinMenu,
      SX_PICKER_LIFE: pickerLifeBySkin,
      SX_NOTE_SKIN_VISIT: noteSkinVisit,
      SX_SET_INITIAL_TITLE: setInitialTabTitle,
      SX_INJECT_PRELOAD: injectPreloadLink,
      SX_RESPONSA_CONTEXTS: RESPONSA_CONTEXTS,
      SX_RESPONSA_RATING_KEY: responsaRatingKey,
      SX_RESPONSA_BRIEF: responsaBrief,
      SX_RESPONSA_GET_CONTEXT: responsaGetContext,
      SX_RESPONSA_SET_CONTEXT: responsaSetContext,
      SX_RESPONSA_STORAGE_KEY: responsaStorageKey,
      SX_STRIP_RESPONSA: stripResponsa,
      SX_RESPONSA_CLEAR_CONTEXT: responsaClearContext,
      SX_RESPONSA_MODE_LABELS: RESPONSA_MODE_LABELS,
      SX_RESPONSA_SUGGEST_MODE: responsaSuggestMode,
      SX_RESPONSA_GET_MODE_CHOICE: responsaGetModeChoice,
      SX_RESPONSA_SET_MODE_CHOICE: responsaSetModeChoice,
      SX_RESPONSA_BRIEF_TEXT: responsaBriefText,
      SX_RESPONSA_IS_PRIVATE_MODE: responsaIsPrivateMode,
      SX_RESPONSA_EFFECTIVE_MODE: responsaEffectiveMode,
      SX_RESPONSA_APPEND_BRIEF: responsaAppendBrief,
      SX_RESPONSA_RENDER_MODE_CHIP: responsaRenderModeChip,
      SX_RESPONSA_RENDER_CONTEXT_PICKER: responsaRenderContextPicker,
      SX_RESPONSA_ROSTER_BRIEF_TEXT: responsaRosterBriefText,
      SX_RESPONSA_APPEND_ROSTER_BRIEF: responsaAppendRosterBrief
    };
    window.SX = window.SX || {};
    for (var exportKey in exportsMap) {
      if (Object.prototype.hasOwnProperty.call(exportsMap, exportKey)) {
        window["__" + exportKey] = exportsMap[exportKey];
        window.SX[exportKey] = exportsMap[exportKey];
      }
    }
    if (typeof document !== "undefined" && document.head) {
      setInitialTabTitle();
      injectPreloadLink();
      var initContextPicker = function () {
        var mount = document.querySelector("[data-responsa-context-picker]");
        if (!mount) return;
        if (targetBootSkin() !== "responsacapades") { mount.hidden = true; return; }
        mount.hidden = false;
        responsaRenderContextPicker(mount, {});
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initContextPicker);
      } else initContextPicker();
    }
  }
})();
