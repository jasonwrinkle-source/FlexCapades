// Discord TTS synthesis & Kokoro daemon runtime.
// Female voices only, but clearly two different women
// (Jason 2026-12-22): facilitator af_heart (higher, warm,
// conversational) vs Steward af_sarah (clear, brisker).
// Nicole was retired the same night: superseded everywhere
// (env, picker, stored choice), not merely re-defaulted.
import { execFile, spawn } from 'node:child_process';
import net from 'node:net';
import { existsSync, statSync, readFileSync, openSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planSpeech, normalizeTtsCmd } from './remainder.js';

export const SUPERSEDED_STEWARD_VOICES = new Set([
  'af_bella', 'af_kore', 'am_michael', 'af_nicole',
]);

// Host voice picker (Jason, 2026-12-22): the room host's
// pick from the app overrides env defaults for the next
// spoken line. Picker list is female-only; anything else
// is ignored. Explicit pick may reuse bella/kore (the
// superseded-env guard only blocks stale .env).
export const PICKER_VOICES = new Set([
  'af_heart', 'af_bella', 'af_kore', 'af_sarah', 'af_aoede',
]);

export function femaleKokoroVoice(value, fallback) {
  const set = String(value || '').trim();
  return /^[a-z]f_[a-z0-9_]+$/i.test(set) ? set : fallback;
}

export function createTtsRuntime({
  env = process.env,
  getSpeechEpoch = () => 0,
  ttsChildren = new Map(),
  bundledTtsAdapter = join(
    dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'tts-adapter.mjs'),
  kokoroDaemonScript = join(
    dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'kokoro-daemon.py'),
  execFileImpl = execFile,
  spawnImpl = spawn,
  log = (...a) => console.log(...a),
  error = (...a) => console.error(...a),
} = {}) {
  const pickedVoices = { facilitator: null, steward: null };
  const ttsCmdNotesSeen = new Set();
  let envTtsBroken = false;
  let kokoroPrewarmPromise = null;
  let kokoroDaemonInfo = null;

  function setPickedVoices(choice = {}) {
    for (const role of ['facilitator', 'steward']) {
      const v = String(choice[role] || '').trim();
      if (PICKER_VOICES.has(v)) pickedVoices[role] = v;
    }
    log('discord voice choice applied',
      'facilitator_voice:' + kokoroVoiceFor('facilitator'),
      'steward_voice:' + kokoroVoiceFor('steward'));
  }

  function kokoroVoiceFor(voice) {
    if (voice === 'steward' && pickedVoices.steward)
      return pickedVoices.steward;
    if (voice !== 'steward' && pickedVoices.facilitator)
      return pickedVoices.facilitator;
    if (voice === 'steward') {
      const set = String(env.CAPADES_STEWARD_VOICE || '').trim();
      return set && !SUPERSEDED_STEWARD_VOICES.has(set)
        ? femaleKokoroVoice(set, 'af_sarah') : 'af_sarah';
    }
    return femaleKokoroVoice(
      env.CAPADES_FACILITATOR_VOICE || env.CAPADES_KOKORO_VOICE,
      'af_heart');
  }

  function kokoroSpeedFor(voice) {
    const raw = voice === 'steward'
      ? env.CAPADES_STEWARD_SPEED
      : (env.CAPADES_FACILITATOR_SPEED || env.CAPADES_KOKORO_SPEED);
    // Faster + distinct (Jason 2026-12-22): Steward Sarah clear @1.15
    // vs facilitator Heart higher/warm @1.05.
    const fallback = voice === 'steward' ? 1.15 : 1.05;
    const speed = Number(raw);
    const stale = voice === 'steward'
      ? [0.88, 0.9, 1.0, 1.12].includes(speed)
      : [0.98, 1.02].includes(speed);
    return Number.isFinite(speed) && speed >= 0.7 &&
      speed <= 1.25 && !stale ? speed : fallback;
  }

  function resolveTtsCmd(opts = {}) {
    const fromEnv = String(opts.ttsCmd ?? env.CAPADES_TTS_CMD ?? '').trim();
    if (fromEnv && /tts-adapter\.mjs/.test(fromEnv) &&
        existsSync(bundledTtsAdapter)) {
      if (!ttsCmdNotesSeen.has('stale-adapter')) {
        ttsCmdNotesSeen.add('stale-adapter');
        error('discord tts: CAPADES_TTS_CMD points at ' +
          'the bundled adapter; using bundled Kokoro path ' +
          '(unset CAPADES_TTS_CMD in .env)');
      }
      return { cmd: `node ${bundledTtsAdapter}`, source: 'bundled' };
    }
    if (fromEnv && envTtsBroken && existsSync(bundledTtsAdapter))
      return { cmd: `node ${bundledTtsAdapter}`, source: 'bundled_fallback' };
    if (fromEnv) {
      const { cmd, note } = normalizeTtsCmd(fromEnv, existsSync);
      if (note && !ttsCmdNotesSeen.has(note)) {
        ttsCmdNotesSeen.add(note);
        error('discord tts:', note);
      }
      return { cmd, source: 'env' };
    }
    if (opts.allowBundledTts && existsSync(bundledTtsAdapter))
      return { cmd: `node ${bundledTtsAdapter}`, source: 'bundled' };
    return { cmd: '', source: 'none' };
  }

  function runTtsCmd(cmd, text, voice = null, epoch = getSpeechEpoch(),
    timeoutMs = 5000, extraEnv = {}) {
    const [program, ...args] = cmd.trim().split(/\s+/);
    return new Promise((res, rej) => {
      const child = execFileImpl(program, args, {
        timeout: timeoutMs, killSignal: 'SIGTERM',
        env: {
          ...env, ...extraEnv,
          CAPADES_KOKORO_WAIT_MS: String(Math.max(1000, timeoutMs - 1000)),
          ...(voice ? {
            CAPADES_KOKORO_VOICE: kokoroVoiceFor(voice),
            CAPADES_KOKORO_SPEED: String(kokoroSpeedFor(voice)),
          } : {}),
        },
      }, (e, out, err) => {
        ttsChildren.delete(child);
        const diag = String(err || '').trim().split('\n')
          .filter(Boolean).slice(-3).join(' | ');
        if (diag) log('discord tts stderr:', diag.slice(0, 500));
        if (e) rej(new Error(e.message + (diag ? ` [${diag.slice(0, 300)}]` : '')));
        else res(out);
      });
      ttsChildren.set(child, epoch);
      child.stdin.end(text);
    });
  }

  function kokoroSocketPath() {
    return env.CAPADES_KOKORO_SOCKET || '/tmp/capades-kokoro.sock';
  }

  // One request to the warm daemon. Clients WRITE then wait
  // (never half-close): daemon treats FIN-before-reply as cancelled.
  function kokoroRequest(req, timeoutMs) {
    const sockPath = kokoroSocketPath();
    if (!existsSync(sockPath))
      return Promise.resolve({ error: 'absent' });
    return new Promise(resolve => {
      const sock = net.createConnection(sockPath);
      let buf = '', doneFlag = false;
      const done = v => {
        if (doneFlag) return;
        doneFlag = true; clearTimeout(timer);
        try { sock.destroy(); } catch {}
        resolve(v);
      };
      const timer = setTimeout(() => done({ error: 'timeout' }), timeoutMs);
      sock.on('connect', () => sock.write(JSON.stringify(req) + '\n'));
      sock.on('data', d => { buf += d; });
      sock.on('error', e => done({
        error: /ENOENT/.test(String(e.code || '')) ? 'absent'
          : /ECONNREFUSED/.test(String(e.code || '')) ? 'refused'
          : 'failed',
      }));
      sock.on('end', () => {
        try {
          const r = JSON.parse(buf.trim());
          done(r.ok ? r : { error: 'failed' });
        } catch { done({ error: 'failed' }); }
      });
    });
  }

  async function kokoroDirect(text, voice, epoch) {
    const cap = Math.min(6000, 2000 + String(text).length * 15);
    const r = await kokoroRequest({
      text,
      voice: kokoroVoiceFor(voice),
      speed: kokoroSpeedFor(voice),
    }, cap);
    if (r.error) return r;
    return r.file ? { ...r, path: 'direct' } : { error: 'failed' };
  }

  function spawnKokoroDaemon() {
    const python = env.CAPADES_KOKORO_PYTHON || '/opt/kokoro-venv/bin/python';
    if (!existsSync(python) || !existsSync(kokoroDaemonScript))
      return false;
    try {
      const logFd = openSync('/tmp/capades-kokoro.log', 'a');
      const child = spawnImpl(python, [kokoroDaemonScript], {
        detached: true, stdio: ['ignore', logFd, logFd], env,
      });
      child.unref();
      log('discord kokoro daemon spawned', 'spawn_pid:' + child.pid);
      return true;
    } catch (e) {
      error('discord kokoro daemon spawn failed:', e.message);
      return false;
    }
  }

  function prewarmKokoro(reason) {
    if (kokoroPrewarmPromise) return kokoroPrewarmPromise;
    const t0 = Date.now();
    kokoroPrewarmPromise = (async () => {
      let ping = await kokoroRequest({ ping: true }, 1500);
      if (ping.error === 'absent' || ping.error === 'refused') {
        spawnKokoroDaemon();
        const deadline = Date.now() + 60000;
        while (Date.now() < deadline) {
          await new Promise(r => setTimeout(r, 500));
          ping = await kokoroRequest({ ping: true }, 1500);
          if (!ping.error) break;
        }
      }
      if (ping.error) {
        error('discord kokoro daemon NOT warm',
          'reason:' + reason, 'ping:' + ping.error,
          'fallback voice will serve; check /tmp/capades-kokoro.log');
        kokoroPrewarmPromise = null;
        return false;
      }
      kokoroDaemonInfo = ping;
      log('discord kokoro daemon warm',
        'reason:' + reason,
        'daemon_pid:' + ping.pid,
        'daemon_uptime_ms:' + ping.uptime_ms,
        'model_loaded:' + ping.model_loaded);
      for (const voice of ['facilitator', 'steward']) {
        const r = await kokoroDirect('Ready.', voice, getSpeechEpoch())
          .catch(() => null);
        log('discord kokoro voice warmed',
          'voice:' + voice,
          'ok:' + !!(r && r.file),
          'daemon_pid:' + (r?.pid ?? 'unknown'),
          'synth_ms:' + (r?.synth_ms ?? 'unknown'));
      }
      log('discord kokoro prewarmed', 'reason:' + reason,
        `prewarm_ms:${Date.now() - t0}`);
      return true;
    })().catch(() => false);
    return kokoroPrewarmPromise;
  }

  async function validateEnvTts() {
    const fromEnv = String(env.CAPADES_TTS_CMD || '').trim();
    if (!fromEnv || /tts-adapter\.mjs/.test(fromEnv)) return;
    const t0 = Date.now();
    try {
      await runTtsCmd(fromEnv, 'Ready.', 'facilitator', getSpeechEpoch(), 5000);
      log('discord tts env cmd validated', `validate_ms:${Date.now() - t0}`);
    } catch (e) {
      envTtsBroken = true;
      error('discord tts env cmd FAILED validation;',
        'bundled Kokoro fallback:', e.message);
    }
  }

  async function synthChunk(text, voice, epoch, label) {
    const t0 = Date.now();
    const tts = resolveTtsCmd({ allowBundledTts: true });
    const customEnv = tts.source === 'env';
    if (!customEnv) {
      const direct = await kokoroDirect(text, voice, epoch)
        .catch(() => ({ error: 'failed' }));
      if (direct.file && existsSync(direct.file)) {
        log('discord tts direct', label,
          `chars:${text.length}`,
          'tts_path:direct',
          'daemon_pid:' + (direct.pid ?? 'unknown'),
          'daemon_uptime_ms:' + (direct.uptime_ms ?? 'unknown'),
          `synth_ms:${Date.now() - t0}`);
        return {
          spoken: true, file: direct.file, text,
          durationMs: direct.duration_ms ?? null,
          bytes: statSync(direct.file).size,
          synthMs: Date.now() - t0, source: 'kokoro_direct',
          ttsPath: 'direct', daemonPid: direct.pid ?? null,
        };
      }
      if (direct.error === 'timeout' || direct.error === 'failed') {
        error('discord kokoro direct failed', label,
          `chars:${text.length}`, 'error:' + direct.error,
          'tts_path:adapter_fallback_skip_kokoro');
        const plan = await planSpeech({
          text, ttsCmd: tts.cmd,
          run: (cmd, t) => runTtsCmd(cmd, t, voice, epoch,
            5000, { CAPADES_TTS_SKIP_KOKORO: '1' }),
          exists: existsSync, statFile: p => statSync(p),
          readFile: p => readFileSync(p), timeoutMs: 5000,
        }).catch(e => ({ spoken: false, fallback: 'text', reason: e.message }));
        return {
          ...plan, synthMs: Date.now() - t0,
          source: tts.source, ttsPath: 'adapter_fallback_skip_kokoro',
        };
      }
      prewarmKokoro('synth_absent');
    }
    const plan = await planSpeech({
      text, ttsCmd: tts.cmd,
      run: (cmd, t) => runTtsCmd(cmd, t, voice, epoch, 5000),
      exists: existsSync, statFile: p => statSync(p),
      readFile: p => readFileSync(p), timeoutMs: 5000,
    }).catch(e => ({ spoken: false, fallback: 'text', reason: e.message }));
    log('discord tts adapter', label,
      `chars:${text.length}`, 'tts_path:adapter',
      `synth_ms:${Date.now() - t0}`);
    return { ...plan, synthMs: Date.now() - t0, source: tts.source, ttsPath: 'adapter' };
  }

  return {
    pickedVoices,
    setPickedVoices,
    kokoroVoiceFor,
    kokoroSpeedFor,
    resolveTtsCmd,
    runTtsCmd,
    kokoroSocketPath,
    kokoroRequest,
    kokoroDirect,
    spawnKokoroDaemon,
    prewarmKokoro,
    validateEnvTts,
    synthChunk,
    getKokoroDaemonInfo: () => kokoroDaemonInfo,
  };
}
