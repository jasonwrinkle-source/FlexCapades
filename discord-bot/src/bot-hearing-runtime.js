// Discord local Whisper STT & voice receiver attachment/watchdog runtime.
// Per-user Opus -> prism decode -> 16 kHz WAV -> local whisper.cpp (base.en).
// Audio is a temp file only on CLI fallback, deleted after transcription;
// words are never logged.
import { execFile, spawn } from 'node:child_process';
import { existsSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import { join } from 'node:path';
import {
  hearingEnabled, pcm48StereoToWav16Mono,
  utteranceWorthTranscribing, cleanTranscript,
  transcriptPlausible, whisperArgs, whisperAudioCtx,
  receiverFrozenDecision, attachDiscordHearing,
} from './hearing.js';

export function createHearingRuntime({
  client,
  voiceApi,
  prism,
  voiceRuntime,
  getBackupChannel = () => null,
  getBackupPoller = () => null,
  getRecording = () => null,
  env = process.env,
  fetchImpl = fetch,
  log = (...a) => console.log(...a),
  error = (...a) => console.error(...a),
}) {
  const { EndBehaviorType, getVoiceConnection } = voiceApi;

  const listenOptOuts = new Set();
  const hearingStreams = new Map(); // userId -> {started}
  let whisperServer = null; // {proc, ready:Promise<boolean>, port}
  let whisperWarmed = false;
  let receiverWatchdogTimer = null;
  let receiverRecreateAt = 0;
  let receiverRecreating = false;

  function whisperBin() {
    return env.CAPADES_WHISPER_BIN || '/opt/whisper/whisper-cli';
  }
  function whisperModel() {
    return env.CAPADES_WHISPER_MODEL || '/opt/whisper/ggml-base.en-q5_1.bin';
  }
  function whisperServerBin() {
    return env.CAPADES_WHISPER_SERVER_BIN || '/opt/whisper/whisper-server';
  }
  function whisperThreads() {
    return Number(env.CAPADES_WHISPER_THREADS) ||
      Math.min(8, Math.max(2, availableParallelism?.() || 4));
  }

  function ensureWhisperServer() {
    if (/^(0|false|off|no)$/i.test(String(env.CAPADES_WHISPER_SERVER ?? '1')))
      return Promise.resolve(false);
    if (whisperServer) return whisperServer.ready;
    const bin = whisperServerBin();
    if (!existsSync(bin) || !existsSync(whisperModel())) {
      log('discord_hearing_whisper_server_unavailable',
        'bin_or_model_missing; per-utterance CLI fallback');
      whisperServer = { proc: null, ready: Promise.resolve(false) };
      return whisperServer.ready;
    }
    const port = Number(env.CAPADES_WHISPER_PORT) || 8917;
    const started = Date.now();
    const proc = spawn(bin, [
      '-m', whisperModel(),
      '-t', String(whisperThreads()),
      '--host', '127.0.0.1', '--port', String(port), '-l', 'en',
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    proc.stdout.on('data', () => {});
    proc.stderr.on('data', d => {
      const line = String(d).trim().split('\n').pop();
      if (/error|failed/i.test(line || ''))
        error('discord whisper-server:', line.slice(0, 300));
    });
    proc.on('exit', code => {
      error('discord whisper-server exited', 'code:' + code,
        'CLI fallback until restart');
      if (whisperServer?.proc === proc)
        whisperServer = { proc: null, ready: Promise.resolve(false) };
    });
    const ready = (async () => {
      const deadline = Date.now() + 20000;
      while (Date.now() < deadline) {
        try {
          const r = await fetchImpl(`http://127.0.0.1:${port}/`,
            { signal: AbortSignal.timeout(1000) });
          if (r.ok || r.status === 404) {
            log('discord whisper-server ready',
              `port:${port}`, `load_ms:${Date.now() - started}`,
              'model:' + whisperModel().split('/').pop());
            return true;
          }
        } catch { /* still loading model */ }
        await new Promise(r => setTimeout(r, 250));
      }
      error('discord whisper-server not ready in 20s; CLI fallback');
      return false;
    })();
    whisperServer = { proc, ready, port };
    return ready;
  }

  async function transcribeViaServer(wav, durationMs) {
    if (!await ensureWhisperServer()) return null;
    const port = whisperServer.port || Number(env.CAPADES_WHISPER_PORT) || 8917;
    const form = new FormData();
    form.append('file', new Blob([wav], { type: 'audio/wav' }), 'utterance.wav');
    form.append('response_format', 'json');
    form.append('temperature', '0.0');
    form.append('temperature_inc', '0.0');
    form.append('beam_size', '1');
    form.append('best_of', '1');
    form.append('language', 'en');
    form.append('audio_ctx', String(whisperAudioCtx(durationMs)));
    form.append('max_context', '0');
    form.append('token_timestamps', 'false');
    form.append('no_timestamps', 'true');
    form.append('suppress_non_speech', 'true');
    const r = await fetchImpl(`http://127.0.0.1:${port}/inference`, {
      method: 'POST', body: form,
      signal: AbortSignal.timeout(60000),
    });
    if (!r.ok) throw new Error('whisper_server_http_' + r.status);
    const j = await r.json().catch(() => null);
    if (!j || typeof j.text !== 'string')
      throw new Error('whisper_server_bad_shape');
    return j.text;
  }

  async function transcribePcm(pcm) {
    const { wav, durationMs, peak, rms } = pcm48StereoToWav16Mono(pcm);
    if (!utteranceWorthTranscribing({ durationMs, peak, rms })) {
      log('discord_hearing_skip_quiet',
        `duration_ms:${durationMs}`, `peak:${peak}`,
        `rms:${Math.round(rms)}`);
      return '';
    }
    const started = Date.now();
    let out = null, via = 'server';
    try {
      out = await transcribeViaServer(wav, durationMs);
    } catch (e) {
      error('discord_hearing_server_failed:', e.message,
        'CLI fallback this utterance');
    }
    if (out === null) {
      via = 'cli';
      const dir = mkdtempSync(join(tmpdir(), 'capades-stt-'));
      const file = join(dir, 'utterance.wav');
      try {
        writeFileSync(file, wav);
        out = await new Promise((resolve, reject) => {
          execFile(whisperBin(), whisperArgs({
            model: whisperModel(), file, durationMs,
            threads: whisperThreads(),
          }), { timeout: 60000 }, (e, stdout, stderr) => {
            if (e) reject(new Error(e.message + ' ' +
              String(stderr || '').slice(-300)));
            else resolve(stdout);
          });
        });
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
    let text = cleanTranscript(out);
    if (text && !transcriptPlausible(text, durationMs)) {
      log('discord_hearing_discard',
        'reason:implausible_transcript_density',
        `duration_ms:${durationMs}`, `chars:${text.length}`,
        `peak:${peak}`, `rms:${Math.round(rms)}`);
      text = '';
    }
    log('discord_hearing_transcribed',
      `duration_ms:${durationMs}`, `chars:${text.length}`,
      `raw_chars:${String(out || '').trim().length}`,
      `peak:${peak}`, `rms:${Math.round(rms)}`,
      `stt_ms:${Date.now() - started}`, 'via:' + via,
      `audio_ctx:${whisperAudioCtx(durationMs)}`);
    return text;
  }

  async function warmWhisper() {
    if (whisperWarmed) return;
    whisperWarmed = true;
    try {
      if (!await ensureWhisperServer()) return;
      const { wav } = pcm48StereoToWav16Mono(Buffer.alloc(48000 * 4 / 2));
      const t0 = Date.now();
      await transcribeViaServer(wav, 500);
      log('discord_hearing_whisper_warm', `stt_ms:${Date.now() - t0}`);
    } catch (e) {
      log('discord_hearing_whisper_warm_failed', String(e.message || e));
    }
  }

  function attachHearing(conn, channel) {
    return attachDiscordHearing(conn, channel, {
      enabled: hearingEnabled(env),
      streams: hearingStreams,
      selfId: () => client.user?.id,
      optOuts: listenOptOuts,
      activeCtx: () => {
        const backupChannel = getBackupChannel();
        return getBackupPoller()?.activeWholeCtx?.(
          channel?.id || backupChannel?.id || null);
      },
      backupChannelId: () => getBackupChannel()?.id,
      memberFor: userId => channel.members?.get?.(userId),
      afterSilenceBehavior: EndBehaviorType.AfterSilence,
      silenceMs: Number(env.CAPADES_HEARING_SILENCE_MS) || 240,
      endpointGraceMs: Number(env.CAPADES_HEARING_ENDPOINT_GRACE_MS) || 300,
      maxMs: Number(env.CAPADES_HEARING_MAX_MS) || 30000,
      createDecoder: () => new prism.opus.Decoder(
        { rate: 48000, channels: 2, frameSize: 960 }),
      bargeEnabled: !/^(0|false|off|no)$/i.test(String(env.CAPADES_BARGE_IN ?? '1')),
      botSpeaking: () => voiceRuntime.getBotSpeakingState(),
      interruptSpeech: reason => voiceRuntime.interruptSpeech(reason),
      isEchoTranscript: (t, overBot) =>
        voiceRuntime.recentSpeech.isEcho(t, { overBot }),
      transcribePcm,
      handleVoice: (ctx, turn) => {
        if (turn?.stage)
          voiceRuntime.setLastVoiceStage({ ...turn.stage, routedAt: Date.now() });
        return getBackupPoller().handleVoice(ctx, turn);
      },
      whisperLabel: whisperModel().split('/').pop(),
      onAttach: () => warmWhisper().catch(() => {}),
      statusMs: Number(env.CAPADES_HEARING_STATUS_MS) || 30000,
      channelSnapshot: () => {
        const me = channel.guild.members.me;
        const snap = voiceRuntime.listenerSnapshot(channel);
        return {
          humans: snap.humans, listeners: snap.listeners,
          deafenedHumans: snap.deafenedHumans,
          mutedHumans: snap.mutedHumans,
          botInChannel: me?.voice?.channelId === channel.id,
          botSelfDeaf: me?.voice?.selfDeaf === true,
          botServerDeaf: me?.voice?.serverDeaf === true,
          connStatus: getVoiceConnection(channel.guild.id)?.state?.status || 'none',
        };
      },
      ensureUndeafened: reason =>
        voiceRuntime.ensureBotUndeafened(channel, reason).catch(() => {}),
      decryptFailures: () => conn.__capadesDecryptFailures || 0,
    });
  }

  function startReceiverWatchdog() {
    if (receiverWatchdogTimer) return;
    receiverWatchdogTimer = setInterval(async () => {
      try {
        const channel = getBackupChannel();
        const recording = getRecording();
        if (!channel || receiverRecreating) return;
        if (recording && recording.session.channelId === channel.id) return;
        if (voiceRuntime.getBotSpeakingState().playing) return;
        const conn = getVoiceConnection(channel.guild.id);
        const stats = conn?.__capadesHearingStats?.();
        if (!conn || !stats) return;
        const me = channel.guild.members.me;
        const snap = voiceRuntime.listenerSnapshot(channel);
        const decision = receiverFrozenDecision({
          attachAgeMs: Date.now() - stats.attachAt,
          speakingEvents: stats.starts,
          lastSpeakingAgoMs: stats.lastSpeakingAt
            ? Date.now() - stats.lastSpeakingAt : null,
          humans: snap.humans,
          botSelfDeaf: me?.voice?.selfDeaf === true,
          botServerDeaf: me?.voice?.serverDeaf === true,
          connStatus: conn.state?.status || 'unknown',
          decryptFailures: conn.__capadesDecryptFailures || 0,
          udpPackets: stats.udpPackets ?? null,
          sinceLastRecreateMs: receiverRecreateAt
            ? Date.now() - receiverRecreateAt : Infinity,
        });
        if (!decision.frozen) return;
        receiverRecreating = true;
        receiverRecreateAt = Date.now();
        error('discord_hearing_receiver_frozen',
          channel.name, 'reason:' + decision.reason,
          `speaking_events:${stats.starts}`,
          `decrypt_failures:${conn.__capadesDecryptFailures || 0}`,
          'udp_packets:' + (stats.udpPackets ?? 'unknown'),
          `attach_age_ms:${Date.now() - stats.attachAt}`,
          `humans:${snap.humans}`,
          'action:fresh_connection');
        const fresh = await voiceRuntime.ensureVoiceConnection(channel,
          { forceNew: true });
        attachHearing(fresh, channel);
        log('discord_hearing_receiver_recreated',
          channel.name,
          'conn:' + (fresh.state?.status || 'unknown'));
      } catch (e) {
        error('discord_hearing_receiver_recreate_failed:', e.message);
      } finally {
        receiverRecreating = false;
      }
    }, 15000);
    receiverWatchdogTimer.unref?.();
  }

  return {
    listenOptOuts,
    whisperBin,
    whisperModel,
    whisperServerBin,
    whisperThreads,
    ensureWhisperServer,
    transcribeViaServer,
    transcribePcm,
    warmWhisper,
    attachHearing,
    startReceiverWatchdog,
  };
}
