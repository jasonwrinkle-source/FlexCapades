// Steward Doorbell Waker (m134 + m135, Jason 2026-12-27).
//
// Ruling:
//   - Default waking is MCP Events / server push wherever the Sage
//     client supports subscriptions.
//   - Where a bot runs and the Sage client cannot wake itself
//     (no active event subscription, or delivery failed), the Steward
//     bot acts as a DOORBELL ONLY: it watches the room's event log
//     and prods the Sage to check room_status.
//   - It NEVER parses conversation, decides meaning, calls an LLM,
//     or speaks as a second brain. That brain stays shut down.
//   - Private scopes (private-*) are hard-refused. Veiled names,
//     private words, and exact lost/pulse counts never enter any
//     prod payload or log.

export const DEFAULT_MCP_ROOM_URL = 'https://capades.io/mcp/room';
export const DEFAULT_DOORBELL_POLL_MS = 3000;
export const DEFAULT_DOORBELL_MIN_GAP_MS = 5000;

const ACTIONABLE_EVENTS = new Set([
  'room.signal_lost',
  'room.floor_claimed',
  'room.advance_confirmed',
  'room.voice_scope_changed',
]);

export function validDoorbellUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (/^https:\/\//i.test(s)) return s;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/i.test(s)) return s;
  return '';
}

export function resolveDoorbellConfig(env = {}) {
  const rawEnabled = String(env.CAPADES_DOORBELL_ENABLED ?? '').trim();
  // Enabled by default whenever a bot runs; explicit 0/false/off disables.
  const enabled = rawEnabled === ''
    ? true
    : !/^(0|false|no|off)$/i.test(rawEnabled);
  const roomUrl = String(env.CAPADES_MCP_ROOM_URL || DEFAULT_MCP_ROOM_URL).trim();
  const pollMs = Math.max(250,
    Math.floor(Number(env.CAPADES_DOORBELL_POLL_MS)) || DEFAULT_DOORBELL_POLL_MS);
  const minGapMs = Math.max(0,
    Number.isFinite(Number(env.CAPADES_DOORBELL_MIN_GAP_MS))
      ? Math.floor(Number(env.CAPADES_DOORBELL_MIN_GAP_MS))
      : DEFAULT_DOORBELL_MIN_GAP_MS);
  const prodUrl = validDoorbellUrl(env.CAPADES_DOORBELL_URL || '');
  const prodToken = String(env.CAPADES_DOORBELL_TOKEN || '').trim();
  const discordText = /^(1|true|yes|on)$/i.test(
    String(env.CAPADES_DOORBELL_DISCORD_TEXT || '').trim()
  );
  return { enabled, roomUrl, pollMs, minGapMs, prodUrl, prodToken, discordText };
}

// Inspect one room.php poll snapshot and return purely factual,
// privacy-safe wake signals that were NOT already delivered to a
// self-waking Sage client. Never reads comment text or veiled names.
export function detectDoorbellSignals(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return [];
  const roomCode = String(snapshot.room_code || '').trim();
  const subs = snapshot.event_subscriptions && typeof snapshot.event_subscriptions === 'object'
    ? snapshot.event_subscriptions : {};
  const activeSubs = Math.max(0, Number(subs.active_count) || 0);
  const deliveries = Array.isArray(snapshot.event_deliveries)
    ? snapshot.event_deliveries : [];

  const deliveredEventIds = new Set();
  let maxRegainedLostSeq = 0;
  for (const d of deliveries) {
    if (!d || typeof d !== 'object') continue;
    if (d.kind === 'delivery_attempt' && d.outcome === 'delivered' && d.event_id) {
      deliveredEventIds.add(String(d.event_id));
    }
    if (d.event_name === 'room.signal_regained') {
      const sq = Number(d.seq) || 0;
      if (sq > maxRegainedLostSeq) maxRegainedLostSeq = sq;
    }
  }

  const lostState = snapshot.lost_signal && typeof snapshot.lost_signal === 'object'
    ? snapshot.lost_signal : null;
  const lostPickedUpSeq = lostState && lostState.picked_up
    ? (Number(lostState.seq) || 0) : 0;

  const out = [];
  const coveredKinds = new Set();

  // 1. Explicit undelivered / failed MCP Events from the server event log.
  for (const d of deliveries) {
    if (!d || typeof d !== 'object') continue;
    const evName = String(d.event_name || '');
    if (!ACTIONABLE_EVENTS.has(evName)) continue;
    const evId = String(d.event_id || '');
    const seq = Number(d.seq) || 0;
    if (evId && deliveredEventIds.has(evId)) continue;
    const undelivered =
      (d.kind === 'event_fired' && d.outcome === 'no_matching_subscription') ||
      (d.kind === 'delivery_attempt' && d.outcome === 'failed');
    if (!undelivered) continue;
    if (evName === 'room.signal_lost' &&
        (seq <= maxRegainedLostSeq || (lostPickedUpSeq > 0 && seq <= lostPickedUpSeq))) {
      continue;
    }
    const key = evId ? `evt:${evId}` : `evt:${evName}:${seq}`;
    out.push({
      key,
      roomCode,
      signal: evName,
      eventId: evId || null,
      seq,
      reason: String(d.outcome || 'no_matching_subscription'),
      message: `Room ${roomCode || '?'}: ${evName} — check room_status.`,
    });
    coveredKinds.add(evName);
  }

  // 2. Unpicked lost_signal fallback when server event log didn't already cover it
  //    and no active event subscription is handling the room.
  if (lostState && lostState.cue === true && !lostState.picked_up) {
    const seq = Number(lostState.seq) || 1;
    const band = String(lostState.band || 'several');
    if (!coveredKinds.has('room.signal_lost') && activeSubs === 0) {
      out.push({
        key: `lost:${seq}`,
        roomCode,
        signal: 'room.signal_lost',
        eventId: null,
        seq,
        band,
        reason: 'unpicked_no_subscription',
        message: `Room ${roomCode || '?'}: room.signal_lost (${band}) — check room_status.`,
      });
    }
  }

  // 3. Unpicked pulse_signal (aggregate bands only, no names, no exact counts).
  const pulseState = snapshot.pulse_signal && typeof snapshot.pulse_signal === 'object'
    ? snapshot.pulse_signal : null;
  if (pulseState && pulseState.cue === true && !pulseState.picked_up && activeSubs === 0) {
    const seq = Number(pulseState.seq) || 1;
    out.push({
      key: `pulse:${seq}`,
      roomCode,
      signal: 'room.pulse_signal',
      eventId: null,
      seq,
      reason: 'unpicked_no_subscription',
      message: `Room ${roomCode || '?'}: room.pulse_signal — check room_status.`,
    });
  }

  // 4. Unpicked comments waiting for Sage when no event subscription is active.
  //    Count & latest comment id only — NEVER reads or parses comment text.
  const pending = Array.isArray(snapshot.pending_comments)
    ? snapshot.pending_comments : [];
  if (pending.length > 0 && activeSubs === 0) {
    const latest = pending[pending.length - 1] || {};
    const cid = String(latest.client_comment_id || latest.at || pending.length);
    out.push({
      key: `comments:${cid}`,
      roomCode,
      signal: 'room.pending_comments',
      eventId: null,
      seq: pending.length,
      pendingCount: pending.length,
      reason: 'unpicked_no_subscription',
      message: `Room ${roomCode || '?'}: ${pending.length} room message(s) waiting — check room_status.`,
    });
  }

  return out;
}

export class StewardDoorbellWaker {
  constructor({ config = null, env = process.env, fetchImpl = null,
    onProd = null, log = (...a) => console.error(...a),
    now = () => Date.now() } = {}) {
    this.config = config || resolveDoorbellConfig(env);
    this.fetchImpl = fetchImpl || ((...a) => fetch(...a));
    this.onProd = onProd;
    this.log = log;
    this.now = now;
    this.rooms = new Map(); // room:scope -> { lastPollAt, lastProdAt, inflight, seen: Set }
  }

  _stateFor(key) {
    let st = this.rooms.get(key);
    if (!st) {
      st = { lastPollAt: 0, lastProdAt: 0, inflight: false, seen: new Set() };
      this.rooms.set(key, st);
    }
    return st;
  }

  forget(room, scope) {
    this.rooms.delete(`${room}:${scope}`);
  }

  clear() {
    this.rooms.clear();
  }

  async tick(sessions) {
    if (!this.config.enabled) return { polled: 0, prodded: 0, skipped: 0 };
    const list = Array.isArray(sessions) ? sessions : [...(sessions || [])];
    let polled = 0, prodded = 0, skipped = 0;
    for (const ctx of list) {
      if (!ctx || !ctx.room || !ctx.scope) continue;
      // Privacy lock: never watch or prod private scopes.
      if (String(ctx.scope).startsWith('private-')) { skipped += 1; continue; }
      const bind = ctx.mcpBinding;
      if (!bind || !bind.binding_id || !bind.host_secret) { skipped += 1; continue; }
      const key = `${ctx.room}:${ctx.scope}`;
      const st = this._stateFor(key);
      const t = this.now();
      if (st.inflight || (t - st.lastPollAt) < this.config.pollMs) {
        skipped += 1;
        continue;
      }
      st.inflight = true;
      st.lastPollAt = t;
      try {
        const r = await this.pollRoomOnce(ctx, st);
        polled += 1;
        prodded += r.prodded;
        skipped += r.skipped;
      } catch (e) {
        this.log('steward_doorbell_poll_failed', key,
          String(e?.message || e));
      } finally {
        st.inflight = false;
      }
    }
    return { polled, prodded, skipped };
  }

  async pollRoomOnce(ctx, st) {
    const bind = ctx.mcpBinding;
    const r = await this.fetchImpl(this.config.roomUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'poll',
        binding_id: bind.binding_id,
        room_id: bind.binding_id,
        host_secret: bind.host_secret,
        since_seq: 0,
      }),
      signal: AbortSignal.timeout?.(5000),
    });
    if (!r.ok) throw new Error('doorbell_poll_http_' + r.status);
    const snap = await r.json().catch(() => null);
    if (!snap || typeof snap !== 'object' || snap.error) {
      throw new Error('doorbell_poll_bad_shape');
    }

    const signals = detectDoorbellSignals(snap);
    if (!signals.length) {
      const deliveries = Array.isArray(snap.event_deliveries) ? snap.event_deliveries : [];
      const activeSubs = Number(snap.event_subscriptions?.active_count) || 0;
      if (activeSubs > 0 && deliveries.some(d => d?.outcome === 'delivered')) {
        const lastDeliv = [...deliveries].reverse().find(d => d?.outcome === 'delivered');
        const skipKey = `delivered:${lastDeliv?.event_id || lastDeliv?.seq || ''}`;
        if (!st.seen.has(skipKey)) {
          st.seen.add(skipKey);
          this._trimSeen(st);
          this.log('steward_doorbell_skipped', ctx.room, ctx.scope,
            'reason:self_waking_delivered',
            'event:' + String(lastDeliv?.event_name || 'unknown'),
            `subs:${activeSubs}`);
        }
      }
      return { prodded: 0, skipped: 1 };
    }

    const fresh = signals.filter(sig => !st.seen.has(sig.key));
    if (!fresh.length) return { prodded: 0, skipped: 1 };

    const t = this.now();
    if (st.lastProdAt > 0 && (t - st.lastProdAt) < this.config.minGapMs) {
      return { prodded: 0, skipped: fresh.length };
    }

    for (const sig of fresh) {
      st.seen.add(sig.key);
    }
    this._trimSeen(st);
    st.lastProdAt = t;

    const primary = fresh[0];
    const prod = {
      kind: 'doorbell_prod',
      room: ctx.room,
      scope: ctx.scope,
      room_code: primary.roomCode || ctx.room,
      signal: primary.signal,
      signals: fresh.map(s => ({
        signal: s.signal,
        event_id: s.eventId,
        seq: s.seq,
        reason: s.reason,
        ...(s.band ? { band: s.band } : {}),
        ...(s.pendingCount ? { pending_count: s.pendingCount } : {}),
      })),
      action: 'check_room_status',
      message: fresh.length === 1
        ? primary.message
        : `Room ${primary.roomCode || ctx.room}: ${fresh.map(s => s.signal).join(', ')} — check room_status.`,
      at: new Date(t).toISOString(),
    };

    this.log('steward_doorbell_prod', ctx.room, ctx.scope,
      'signal:' + prod.signal,
      `count:${fresh.length}`,
      'reason:' + primary.reason);

    if (this.config.prodUrl) {
      try {
        const headers = { 'content-type': 'application/json' };
        if (this.config.prodToken) {
          headers.authorization = 'Bearer ' + this.config.prodToken;
        }
        const pr = await this.fetchImpl(this.config.prodUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(prod),
          signal: AbortSignal.timeout?.(5000),
        });
        if (!pr.ok) {
          this.log('steward_doorbell_prod_url_failed', ctx.room,
            'http_' + pr.status);
        }
      } catch (e) {
        this.log('steward_doorbell_prod_url_failed', ctx.room,
          String(e?.message || e));
      }
    }

    if (typeof this.onProd === 'function') {
      try { await this.onProd(prod, ctx); }
      catch (e) {
        this.log('steward_doorbell_prod_hook_failed', ctx.room,
          String(e?.message || e));
      }
    }

    return { prodded: 1, skipped: 0 };
  }

  _trimSeen(st) {
    while (st.seen.size > 200) {
      st.seen.delete(st.seen.values().next().value);
    }
  }
}
