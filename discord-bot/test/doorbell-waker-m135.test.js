// Regression tests for m134/m135 Steward doorbell waker:
//   - Watches room event log (room.php poll) and prods Sage to check room_status
//     when no active MCP Event subscription delivered the event.
//   - Doorbell ONLY: never parses conversation text, never calls an LLM, never
//     speaks as a second brain.
//   - Skips self-waking Sage clients (active subscription + delivered).
//   - Refuses private-* scopes and never leaks private words/names/counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  StewardDoorbellWaker,
  detectDoorbellSignals,
  resolveDoorbellConfig,
} from '../src/doorbell-waker.js';
import { DiscordBackupPoller, resolveBackupConfig } from '../src/backup-poller.js';

const BASE_CTX = {
  room: '3SWV',
  scope: 'whole',
  mcpBinding: { binding_id: 'bind-3swv', host_secret: 'sec-3swv-123456' },
};

test('m135: doorbell prods once on undelivered room.signal_lost, never speaks, posts to prodUrl', async () => {
  const prods = [];
  const webhookPosts = [];
  const logs = [];
  let nowMs = 10000;
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    if (url.includes('/mcp/room')) {
      assert.equal(body.action, 'poll');
      assert.equal(body.binding_id, 'bind-3swv');
      return {
        ok: true,
        status: 200,
        json: async () => ({
          room_code: 'A94S25',
          event_subscriptions: { active_count: 0, events: [] },
          event_deliveries: [
            {
              kind: 'event_fired',
              event_id: 'evt_lost_1',
              event_name: 'room.signal_lost',
              room_code: 'A94S25',
              seq: 1,
              matching_subscriptions: 0,
              outcome: 'no_matching_subscription',
            },
          ],
          lost_signal: { cue: true, band: 'host', seq: 1, picked_up: false },
          pending_comments: [],
        }),
      };
    }
    if (url === 'http://127.0.0.1:4123/prod') {
      webhookPosts.push({ headers: init.headers, body });
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }
    throw new Error('unexpected url: ' + url);
  };

  const waker = new StewardDoorbellWaker({
    config: resolveDoorbellConfig({
      CAPADES_DOORBELL_POLL_MS: '500',
      CAPADES_DOORBELL_MIN_GAP_MS: '0',
      CAPADES_DOORBELL_URL: 'http://127.0.0.1:4123/prod',
      CAPADES_DOORBELL_TOKEN: 'secret-doorbell-tok',
    }),
    fetchImpl,
    onProd: async prod => prods.push(prod),
    log: (...a) => logs.push(a.join(' ')),
    now: () => nowMs,
  });

  const r1 = await waker.tick([BASE_CTX]);
  assert.equal(r1.polled, 1);
  assert.equal(r1.prodded, 1);
  assert.equal(prods.length, 1);
  assert.equal(prods[0].kind, 'doorbell_prod');
  assert.equal(prods[0].room_code, 'A94S25');
  assert.equal(prods[0].signal, 'room.signal_lost');
  assert.equal(prods[0].action, 'check_room_status');
  assert.match(prods[0].message, /check room_status/i);
  assert.equal(webhookPosts.length, 1);
  assert.equal(webhookPosts[0].headers.authorization, 'Bearer secret-doorbell-tok');
  assert.ok(logs.some(l => l.includes('steward_doorbell_prod')));
  assert.ok(!logs.some(l => l.includes('secret-doorbell-tok')));

  // Second poll with same undelivered event is deduplicated — no duplicate prod.
  nowMs += 1000;
  const r2 = await waker.tick([BASE_CTX]);
  assert.equal(r2.polled, 1);
  assert.equal(r2.prodded, 0);
  assert.equal(prods.length, 1);
});

test('m135: skips prodding when self-waking Sage already received MCP Event (delivered)', async () => {
  const prods = [];
  const logs = [];
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      room_code: 'WORK01',
      event_subscriptions: { active_count: 2, events: ['room.signal_lost', 'room.floor_claimed'] },
      event_deliveries: [
        {
          kind: 'event_fired',
          event_id: 'evt_deliv_9',
          event_name: 'room.signal_lost',
          seq: 1,
          matching_subscriptions: 1,
          outcome: 'delivering',
        },
        {
          kind: 'delivery_attempt',
          event_id: 'evt_deliv_9',
          event_name: 'room.signal_lost',
          seq: 1,
          attempt: 1,
          status: 200,
          outcome: 'delivered',
        },
      ],
      lost_signal: { cue: true, band: 'several', seq: 1, picked_up: false },
      pending_comments: [{ client_comment_id: 'c1', text: 'do not parse me' }],
    }),
  });

  const waker = new StewardDoorbellWaker({
    config: resolveDoorbellConfig({ CAPADES_DOORBELL_POLL_MS: '250', CAPADES_DOORBELL_MIN_GAP_MS: '0' }),
    fetchImpl,
    onProd: async prod => prods.push(prod),
    log: (...a) => logs.push(a.join(' ')),
    now: () => 5000,
  });

  const r = await waker.tick([BASE_CTX]);
  assert.equal(r.polled, 1);
  assert.equal(r.prodded, 0);
  assert.equal(prods.length, 0);
  assert.ok(logs.some(l => l.includes('steward_doorbell_skipped') && l.includes('self_waking_delivered')));
});

test('m135: privacy locks — refuses private-* scopes and never leaks comment words or exact counts', async () => {
  const prods = [];
  let fetched = 0;
  const fetchImpl = async () => {
    fetched += 1;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        room_code: 'PRIV99',
        event_subscriptions: { active_count: 0, events: [] },
        event_deliveries: [],
        lost_signal: { cue: true, band: 'several', seq: 2, picked_up: true }, // already picked up
        pulse_signal: { cue: true, seq: 3, picked_up: false },
        pending_comments: [
          { client_comment_id: 'c-secret', name: 'Alice', text: 'SUPER_PRIVATE_WORDS_NEVER_PARSE' },
        ],
      }),
    };
  };

  const waker = new StewardDoorbellWaker({
    config: resolveDoorbellConfig({ CAPADES_DOORBELL_POLL_MS: '250', CAPADES_DOORBELL_MIN_GAP_MS: '0' }),
    fetchImpl,
    onProd: async prod => prods.push(prod),
    log: () => {},
    now: () => 9000,
  });

  // Private scope is refused before any HTTP fetch.
  const privRes = await waker.tick([{ ...BASE_CTX, scope: 'private-seat-7' }]);
  assert.equal(privRes.polled, 0);
  assert.equal(fetched, 0);

  // Whole scope prods for unpicked pulse + pending_comments without reading/leaking words or names.
  const wholeRes = await waker.tick([BASE_CTX]);
  assert.equal(wholeRes.polled, 1);
  assert.equal(wholeRes.prodded, 1);
  const serialized = JSON.stringify(prods[0]);
  assert.ok(!serialized.includes('SUPER_PRIVATE_WORDS_NEVER_PARSE'));
  assert.ok(!serialized.includes('Alice'));
  assert.ok(prods[0].signals.some(s => s.signal === 'room.pulse_signal'));
  assert.ok(prods[0].signals.some(s => s.signal === 'room.pending_comments'));
  // Already picked up lost_signal is not re-prodded.
  assert.ok(!prods[0].signals.some(s => s.signal === 'room.signal_lost'));
});

test('m135: regained event suppresses stale room.signal_lost delivery failure', () => {
  const signals = detectDoorbellSignals({
    room_code: 'TELEO1',
    event_subscriptions: { active_count: 0, events: [] },
    event_deliveries: [
      {
        kind: 'event_fired',
        event_id: 'evt_old_lost',
        event_name: 'room.signal_lost',
        seq: 4,
        outcome: 'no_matching_subscription',
      },
      {
        kind: 'event_fired',
        event_id: 'evt_regained',
        event_name: 'room.signal_regained',
        seq: 4,
        outcome: 'no_matching_subscription',
      },
    ],
    lost_signal: { cue: true, band: 'host', seq: 4, picked_up: true },
    pending_comments: [],
  });
  assert.equal(signals.length, 0);
});

test('m135: DiscordBackupPoller ticks doorbellWaker off-poll without speaking and forgets on cancel', async () => {
  const prods = [];
  const spoken = [];
  const nowSec = Math.floor(Date.now() / 1000);
  let pollNum = 0;

  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.action === 'assignment_poll') {
      pollNum += 1;
      if (pollNum === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            server_time: nowSec,
            server_time_ms: nowSec * 1000,
            live_assignment_ids: ['asg-doorbell-1'],
            assignments: [{
              assignment_id: 'asg-doorbell-1',
              room: 'DRBL',
              scope: 'whole',
              skin: 'teleocapades',
              session_id: 'sess-drbl',
              expires_at: nowSec + 3600,
              mcp_binding: { binding_id: 'bind-drbl', host_secret: 'sec-drbl-999' },
            }],
            updates: [],
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          server_time: nowSec + 1,
          server_time_ms: (nowSec + 1) * 1000,
          live_assignment_ids: [],
          assignments: [],
          updates: [{ room: 'DRBL', scope: 'whole', assignment_id: 'asg-doorbell-1', cancelled: true }],
        }),
      };
    }
    if (body.action === 'poll') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          room_code: 'TELEO9',
          event_subscriptions: { active_count: 0, events: [] },
          event_deliveries: [{
            kind: 'event_fired',
            event_id: 'evt_drbl_1',
            event_name: 'room.signal_lost',
            seq: 1,
            outcome: 'no_matching_subscription',
          }],
          lost_signal: { cue: true, band: 'host', seq: 1, picked_up: false },
          pending_comments: [],
        }),
      };
    }
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };

  const doorbellWaker = new StewardDoorbellWaker({
    config: resolveDoorbellConfig({ CAPADES_DOORBELL_POLL_MS: '250', CAPADES_DOORBELL_MIN_GAP_MS: '0' }),
    fetchImpl,
    onProd: async prod => prods.push(prod),
    log: () => {},
  });

  const poller = new DiscordBackupPoller({
    config: resolveBackupConfig({
      CAPADES_WORKER_KEY: 'wk-test',
      DISCORD_VOICE_CHANNEL_ID: '1575815168275906724',
    }),
    fetchImpl,
    doorbellWaker,
    speak: async text => { spoken.push(text); return { spoken: true }; },
    onClaim: async () => ({ channel: 'General', hearing: true }),
    log: () => {},
  });

  await poller.pollOnce();
  await Promise.allSettled([...poller.background]);

  assert.equal(prods.length, 1);
  assert.equal(prods[0].room_code, 'TELEO9');
  assert.equal(prods[0].action, 'check_room_status');
  assert.equal(spoken.length, 0, 'doorbell mode must NEVER speak as a second brain');
  assert.equal(doorbellWaker.rooms.has('DRBL:whole'), true);

  // Cancel cleans up doorbell room state.
  await poller.pollOnce();
  assert.equal(doorbellWaker.rooms.has('DRBL:whole'), false);
  await poller.stop();
});
