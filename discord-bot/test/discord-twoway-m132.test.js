import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DiscordBackupPoller,
  DEFAULT_VOICE_TOKEN_URL,
} from '../src/backup-poller.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const GENERAL_ID = '1575815168275906724';
const NSFW_ID = '1576120752715997377';

const CONFIG = {
  enabled: true,
  workerKey: 'w'.repeat(24),
  url: DEFAULT_VOICE_TOKEN_URL,
  channelId: GENERAL_ID,
  guildId: '1575815167789244466',
  guildName: '',
  channelName: '',
  channelConfigured: true,
  pollMs: 2000,
  workerId: 'discord-m132-test',
  stewardBrainEnabled: false,
};

function makePoller(polls, overrides = {}) {
  let idx = 0;
  const logs = [];
  const closed = [];
  const relayed = [];
  const fetchImpl = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    if (body.action === 'typed_answer') {
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }
    const resp = polls[Math.min(idx++, polls.length - 1)];
    return { ok: true, status: 200, json: async () => resp };
  };
  const poller = new DiscordBackupPoller({
    config: { ...CONFIG, ...(overrides.config || {}) },
    fetchImpl,
    joinRoom: async () => ({ ok: true, hearing: true }),
    verifyDiscordChannel: async ({ discordChannelId }) => ({
      ok: true,
      channelId: discordChannelId || GENERAL_ID,
      nsfw: discordChannelId === NSFW_ID,
    }),
    sessionHandler: overrides.sessionHandler || {
      ensure: () => {},
      updateContext: () => {},
      close: (ctx) => closed.push(`${ctx.room}:${ctx.scope}`),
      relayVoiceTurn: (ctx, payload) => {
        relayed.push({ room: ctx.room, scope: ctx.scope, ...payload });
        return { ok: true, relayedToRoom: true };
      },
    },
    log: (...args) => logs.push(args.join(' ')),
  });
  return { poller, logs, closed, relayed };
}

test('m132: activeWholeCtx routes General hearing to newest active room (3SWV), never stale VQW7 or nsfw HGFG', async () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const { poller, relayed } = makePoller([
    {
      ok: true,
      server_time: nowSec,
      server_time_ms: nowSec * 1000,
      live_assignment_ids: ['asg-vqw7', 'asg-hgfg', 'asg-3swv'],
      assignments: [
        {
          assignment_id: 'asg-vqw7', room: 'VQW7', scope: 'whole',
          skin: 'teleocapades', transport: 'discord',
          discord_channel_id: GENERAL_ID, session_id: 's-vqw7',
          expires_at: nowSec + 600,
          mcp_binding: { binding_id: 'b-vqw7', host_secret: 'sec-vqw7' },
        },
        {
          assignment_id: 'asg-hgfg', room: 'HGFG', scope: 'whole',
          skin: 'sexcapades', transport: 'discord',
          discord_channel_id: NSFW_ID, session_id: 's-hgfg',
          expires_at: nowSec + 600,
          mcp_binding: { binding_id: 'b-hgfg', host_secret: 'sec-hgfg' },
        },
      ],
      updates: [],
    },
    {
      ok: true,
      server_time: nowSec + 2,
      server_time_ms: (nowSec + 2) * 1000,
      live_assignment_ids: ['asg-vqw7', 'asg-hgfg', 'asg-3swv'],
      assignments: [
        {
          assignment_id: 'asg-3swv', room: '3SWV', scope: 'whole',
          skin: 'teleocapades', transport: 'discord',
          discord_channel_id: GENERAL_ID, session_id: 's-3swv',
          expires_at: nowSec + 900,
          mcp_binding: { binding_id: 'b-3swv', host_secret: 'sec-3swv' },
        },
      ],
      updates: [],
    },
  ]);

  await poller.pollOnce();
  // Ensure strict monotonic timestamp separation between VQW7 and 3SWV
  await new Promise((r) => setTimeout(r, 15));
  await poller.pollOnce();

  const generalCtx = poller.activeWholeCtx(GENERAL_ID);
  assert.equal(generalCtx?.room, '3SWV', 'General hearing must pick newest room 3SWV, not stale VQW7');

  const nsfwCtx = poller.activeWholeCtx(NSFW_ID);
  assert.equal(nsfwCtx?.room, 'HGFG', 'nsfw-voice hearing must stay isolated to HGFG');

  // Voice turn routed via activeWholeCtx(GENERAL_ID) reaches 3SWV's waker relay
  const res = await poller.handleVoice(generalCtx, {
    text: 'Can you hear me loud and clear now?',
    userId: 'u-jason',
    name: 'Jason',
    complete: true,
  });
  assert.equal(res.ok, true);
  assert.equal(res.relayedToRoom, true);
  assert.equal(relayed.length, 1);
  assert.equal(relayed[0].room, '3SWV');
  assert.match(relayed[0].text, /loud and clear/);
});

test('m132: poll evicts expired/deleted zombie sessions absent from live_assignment_ids', async () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const { poller, logs, closed } = makePoller([
    {
      ok: true,
      server_time: nowSec,
      server_time_ms: nowSec * 1000,
      live_assignment_ids: ['asg-vqw7', 'asg-3swv'],
      assignments: [
        {
          assignment_id: 'asg-vqw7', room: 'VQW7', scope: 'whole',
          skin: 'teleocapades', transport: 'discord',
          discord_channel_id: GENERAL_ID, session_id: 's-vqw7',
          expires_at: nowSec + 60,
        },
        {
          assignment_id: 'asg-3swv', room: '3SWV', scope: 'whole',
          skin: 'teleocapades', transport: 'discord',
          discord_channel_id: GENERAL_ID, session_id: 's-3swv',
          expires_at: nowSec + 900,
        },
      ],
      updates: [],
    },
    {
      ok: true,
      server_time: nowSec + 10,
      server_time_ms: (nowSec + 10) * 1000,
      // VQW7 was expired & hard-deleted on server without a cancelled update
      live_assignment_ids: ['asg-3swv'],
      assignments: [],
      updates: [],
    },
  ]);

  await poller.pollOnce();
  assert.equal(poller.sessions.has('VQW7:whole'), true);
  assert.equal(poller.sessions.has('3SWV:whole'), true);

  await poller.pollOnce();
  assert.equal(poller.sessions.has('VQW7:whole'), false, 'expired zombie VQW7 must be evicted');
  assert.equal(poller.sessions.has('3SWV:whole'), true, 'live 3SWV must remain claimed');
  assert.deepEqual(closed, ['VQW7:whole']);
  assert.ok(logs.some((l) => l.includes('discord_backup_expired VQW7:whole reason:not_live_on_server')));
  assert.equal(poller.activeWholeCtx(GENERAL_ID)?.room, '3SWV');
});

test('m132 contracts: discord-bot speech never acks rejected-discord-selected-livekit-bridge-off and voice-token returns live_assignment_ids', () => {
  const mcpBindJs = fs.readFileSync(
    path.join(REPO_ROOT, 'app/js/modules/10h43-sentinel-mcp-binding.js'), 'utf8'
  );
  const roomsSyncPhp = fs.readFileSync(
    path.join(REPO_ROOT, 'site-tree/public_html/mcp-server/lib-rooms-sync.php'), 'utf8'
  );
  const voiceTokenPhp = [
    'voice-token.php',
    'voice-token-lib.php',
    'voice-typed-asks-lib.php',
    'voice-token-store-lib.php',
    'voice-token-session-actions-lib.php',
    'voice-token-facilitator-actions-lib.php',
    'voice-token-private-actions-lib.php',
  ].map((f) => fs.readFileSync(
    path.join(REPO_ROOT, 'site-tree/public_html/hosted/api', f), 'utf8'
  )).join('\n');
  const botJs = fs.readdirSync(path.join(REPO_ROOT, 'discord-bot/src'))
    .filter((f) => /^bot(?:-[a-z0-9-]+)?\.js$/.test(f))
    .map((f) => fs.readFileSync(path.join(REPO_ROOT, 'discord-bot/src', f), 'utf8'))
    .join('\n');

  // Host browser skips LiveKit queueFacilitatorSpeech for route=discord-bot
  assert.match(mcpBindJs, /if \(sp && sp\.route === "discord-bot"\)/);
  assert.match(mcpBindJs, /return ackMcpEvent\(seq, "applied"\)/);

  // Server cap_speech_sync_state keeps route=discord-bot as queued_for_discord_bot, never rejected
  assert.match(roomsSyncPhp, /\$isDiscordBot = \(\$route === 'discord-bot'\);/);
  assert.match(roomsSyncPhp, /\$isRejected = !\$isDiscordBot &&/);

  // voice-token.php poll_assignments returns live_assignment_ids & expires_at on updates
  assert.match(voiceTokenPhp, /'live_assignment_ids' => \$liveIds/);
  assert.match(voiceTokenPhp, /'expires_at' => intval\(\$row\['expires_at'\]\)/);

  // bot hearing runtime passes active channel ID into activeWholeCtx
  assert.match(botJs, /activeWholeCtx\?\.\(\s*channel\?\.id \|\| backupChannel\?\.id/);
});
