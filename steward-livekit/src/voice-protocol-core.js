"use strict";
/* Shared voice assignment & typed-answer protocol core (P5).
   Pure CommonJS with zero external dependencies so both
   steward-livekit/src/worker.js and discord-bot/src/backup-poller.js
   (plus discord-bot/src/steward-session.js) share one canonical
   implementation of:
   - seat consent & Veil identity stripping (cleanSeats)
   - typed ask envelope extraction (typedAsksOf)
   - worker ID formatting & HTTPS/localhost URL validation
   - repend & typed-ask ack queue helpers
   - retry-safe, count+byte-chunked typed_answer outbox flushing */

const TYPED_ID_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
const PENDING_TYPED_CAP = 100;
const CONTROL_AUDIENCES = new Set([
  "byok_llm_result",
  "byok_llm_partial",
  "steward_model",
  "topic_context",
  "voice_choice",
]);

function isSafeVoiceUrl(url) {
  const s = String(url || "");
  return /^https:\/\//.test(s) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(s);
}

function formatWorkerId(baseId = "worker-1",
  { pid = process.pid, now = Date.now() } = {}) {
  const base = String(baseId || "worker-1")
    .replace(/[^A-Za-z0-9_.:-]/g, "-")
    .slice(0, 40);
  return `${base}-${pid}-${Number(now).toString(36)}`;
}

/* Consent normalization: explicit-true only. Truthy
   strings/numbers and absent records are off. Veiled is
   attribution, not a consent revocation (UI: "Facilitator
   hearing group voice; Veiled anonymous"): a Veiled seat with
   an explicit group-voice record is heard anonymously, and its
   name / name-sharing scopes are stripped so identity cannot
   reach the transcript or reply context. Private voice is the
   exception: it still refuses a Veiled owner, explicitly. */
function cleanSeats(seats) {
  const out = {};
  for (const [id, meta] of Object.entries(seats || {})) {
    const veiled = !!(meta && meta.veiled === true);
    const rec = {
      ...(meta || {}),
      veiled,
      consentGranted: !!(meta && meta.consentGranted === true),
    };
    if (veiled) {
      delete rec.name;
      delete rec.nameSharedScopes;
      delete rec.sharedScopes;
      delete rec.nameSharedScope;
    }
    out[id] = rec;
  }
  return out;
}

function typedAsksOf(src) {
  if (!src || typeof src !== "object") return [];
  const list = src.typed_asks || src.typedAsks ||
    src.private_asks || src.privateAsks ||
    src.typed_questions || src.typedQuestions;
  if (Array.isArray(list)) return list;
  if (src.typed_ask && typeof src.typed_ask === "object")
    return [src.typed_ask];
  if (src.typed && typeof src.typed === "object") return [src.typed];
  return [];
}

function queueRependEntry(list, id, nowMs, delayMs = 0) {
  if (!id) return;
  const at = nowMs + delayMs;
  const old = list.find((r) => r.id === id);
  if (old) old.at = Math.min(old.at, at);
  else list.push({ id, at });
}

function drainDueRependIds(list, nowMs) {
  const due = [];
  let writeIdx = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i].at <= nowMs) due.push(list[i].id);
    else list[writeIdx++] = list[i];
  }
  list.length = writeIdx;
  return due;
}

function queueTypedAskAckEntry(list, sessionId, scope, id) {
  if (!sessionId || !id) return false;
  const normScope = scope || "whole";
  if (list.some((a) =>
      a.session_id === sessionId && a.scope === normScope &&
      a.id === id))
    return false;
  list.push({ session_id: sessionId, scope: normScope, id });
  return true;
}

/* Deduplicated, bounded outbox insert. Optional priorityAudience
   (e.g. "byok_llm_request") inserts ahead of non-priority entries
   so generation-gating requests never head-of-line block behind
   voice transcripts or acks. */
function enqueueTypedAnswerEntry(list, entry,
  { cap = PENDING_TYPED_CAP, priorityAudience = null } = {}) {
  const dup = list.some((p) =>
    p.id === entry.id && p.scope === entry.scope &&
    (p.session_id === entry.session_id || !p.session_id ||
      !entry.session_id));
  if (!dup) {
    if (priorityAudience && entry.audience === priorityAudience) {
      const at = list.findIndex((p) => p.audience !== priorityAudience);
      if (at === -1) list.push(entry);
      else list.splice(at, 0, entry);
    } else {
      list.push(entry);
    }
  }
  let dropped = 0;
  if (list.length > cap) {
    dropped = list.length - cap;
    list.splice(0, dropped);
  }
  return { added: !dup, dropped };
}

/* Flush typed answers grouped by (session_id, scope), chunked by
   count (<= 20) and JSON byte size (<= 12000) to obey the
   voice-token.php typed_answer contract. Retires posted answers
   and their matching ask acks from target.pendingTypedAnswers /
   target.pendingTypedAskAcks only on {ok: true}. Never logs words. */
async function flushTypedAnswerOutbox(target, {
  url,
  workerKey,
  fetchImpl = null,
  timeoutMs = null,
  log = () => {},
  failedEvent = "typed_answer_post_failed",
  preserveErrorReason = false,
} = {}) {
  const doFetch = fetchImpl || ((...a) => fetch(...a));
  let posted = 0;
  let unroutable = 0;
  const groups = new Map();
  for (const e of target.pendingTypedAnswers) {
    if (!e.session_id) { unroutable += 1; continue; }
    const k = e.session_id + "\n" + e.scope;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  for (const entries of groups.values()) {
    let rest = entries;
    while (rest.length) {
      const chunk = [];
      let bytes = 256; /* envelope + worker key headroom */
      for (const e of rest) {
        const n = JSON.stringify(e).length + 1;
        if (chunk.length && (chunk.length >= 20 ||
            bytes + n > 12000)) break;
        chunk.push(e); bytes += n;
      }
      const acks = target.pendingTypedAskAcks.filter((a) =>
        a.session_id === chunk[0].session_id &&
        a.scope === chunk[0].scope);
      let ok = false, why = "";
      try {
        const reqInit = {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "typed_answer",
            worker_key: workerKey,
            session_id: chunk[0].session_id,
            scope: chunk[0].scope,
            typed_answers: chunk.map((e) => ({
              id: e.id,
              seat_id: e.seat_id,
              audience: e.audience,
              answerText: e.answerText,
              relayed: e.relayed,
            })),
            typed_ask_acks: acks.map((a) => a.id),
          }),
        };
        if (timeoutMs && typeof AbortSignal !== "undefined" &&
            typeof AbortSignal.timeout === "function")
          reqInit.signal = AbortSignal.timeout(timeoutMs);
        const r = await doFetch(url, reqInit);
        if (!r.ok) why = "typed_answer_http_" + r.status;
        else {
          const j = await r.json().catch(() => null);
          if (j && j.ok === true) ok = true;
          else why = "typed_answer_bad_shape";
        }
      } catch (e) {
        why = preserveErrorReason &&
          /^[a-z][a-z0-9_:-]{0,80}$/i.test(String(e && e.message || ""))
          ? String(e.message)
          : "typed_answer_post_error";
      }
      if (!ok) {
        log(failedEvent, chunk[0].scope, "count:" + chunk.length, why);
        break; /* keep this group queued; try other groups */
      }
      const done = new Set(chunk);
      target.pendingTypedAnswers =
        target.pendingTypedAnswers.filter((p) => !done.has(p));
      const ackDone = new Set(acks);
      target.pendingTypedAskAcks =
        target.pendingTypedAskAcks.filter((a) => !ackDone.has(a));
      posted += chunk.length;
      rest = rest.slice(chunk.length);
    }
  }
  return { posted, pending: target.pendingTypedAnswers.length, unroutable };
}

module.exports = {
  TYPED_ID_RE,
  PENDING_TYPED_CAP,
  CONTROL_AUDIENCES,
  isSafeVoiceUrl,
  formatWorkerId,
  cleanSeats,
  typedAsksOf,
  queueRependEntry,
  drainDueRependIds,
  queueTypedAskAckEntry,
  enqueueTypedAnswerEntry,
  flushTypedAnswerOutbox,
};
