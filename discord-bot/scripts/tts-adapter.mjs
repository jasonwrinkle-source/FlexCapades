#!/usr/bin/env node
// Bundled facilitator-TTS adapter for CAPADES_TTS_CMD.
// Contract: facilitator text on stdin, audio file path on stdout.
// Preferred: Kokoro-82M af_heart (warm American female), local
// persistent daemon so the model loads once. Fallbacks: Piper if
// configured/present, then espeak-ng/espeak/flite — a line is
// never lost to a voice-engine problem, but fallback is logged.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, statSync, openSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findTtsEngine, ttsSetupHint, validateTtsText } from '../src/remainder.js';

const text = validateTtsText(await new Promise(res => {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', d => { buf += d; });
  process.stdin.on('end', () => res(buf));
}));
const onPath = name => spawnSync('which', [name], { encoding: 'utf8' }).status === 0;
let out = join(mkdtempSync(join(tmpdir(), 'capades-tts-')), 'line.wav');
const socketPath = process.env.CAPADES_KOKORO_SOCKET ||
  '/tmp/capades-kokoro.sock';
// Per-line Kokoro voice + pace (bot.js sets both per
// facilitator vs steward line, so the roles stay distinct);
// unset voice = daemon default af_heart.
const kokoroVoice = String(process.env.CAPADES_KOKORO_VOICE || '')
  .trim() || null;
const rawSpeed = Number(process.env.CAPADES_KOKORO_SPEED);
const kokoroSpeed = Number.isFinite(rawSpeed) &&
  rawSpeed >= 0.7 && rawSpeed <= 1.2 ? rawSpeed : null;

function kokoroRequest(timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const sock = net.createConnection(socketPath);
    let buf = '';
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error('kokoro daemon timeout'));
    }, timeoutMs);
    // Write, never half-close: daemon reads the newline,
    // then treats a FIN before reply as cancelled synth.
    // sock.end() here made it skip every request (23:38).
    sock.on('connect', () => sock.write(JSON.stringify(
      { text, voice: kokoroVoice, speed: kokoroSpeed }) + '\n'));
    sock.on('data', d => { buf += d; });
    sock.on('error', e => { clearTimeout(timer); reject(e); });
    sock.on('end', () => {
      clearTimeout(timer);
      try {
        const reply = JSON.parse(buf.trim());
        if (!reply.ok) reject(new Error(reply.error || 'kokoro failed'));
        else resolve(reply);
      } catch (e) { reject(e); }
    });
  });
}
async function tryKokoro() {
  const model = process.env.CAPADES_KOKORO_MODEL ||
    '/opt/kokoro/kokoro-v1.0.onnx';
  const voices = process.env.CAPADES_KOKORO_VOICES ||
    '/opt/kokoro/voices-v1.0.bin';
  if (process.env.CAPADES_TTS_SKIP_KOKORO === '1')
    return null; // daemon timed out: fast fallback, no requeue
  if (!existsSync(model) || !existsSync(voices)) return null;
  try {
    return await kokoroRequest();
  } catch (first) {
    // Respawn daemon only when socket absent/refused.
    // Timeout/!ok means a daemon exists but is busy/hung;
    // spawning another steals its socket path and both
    // contend (live 23:21 cascade).
    if (!/ENOENT|ECONNREFUSED/.test(
        String(first.code || first.message)))
      throw first;
    const python = process.env.CAPADES_KOKORO_PYTHON ||
      '/opt/kokoro-venv/bin/python';
    const daemon = join(dirname(fileURLToPath(import.meta.url)),
      'kokoro-daemon.py');
    if (!existsSync(python) || !existsSync(daemon)) throw first;
    const logFd = openSync('/tmp/capades-kokoro.log', 'a');
    const child = spawn(python, [daemon], {
      detached: true, stdio: ['ignore', logFd, logFd],
      env: process.env });
    child.unref();
    // Model load + warmup: poll until socket answers (first line
    // after a rebuild pays this once, then every line is fast).
    const deadline = Date.now() + (Number(process.env.CAPADES_KOKORO_WAIT_MS) || 4000);
    let last = first;
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, 500));
      try { return await kokoroRequest(4000); }
      catch (e) { last = e; }
    }
    throw last;
  }
}
function tryPiper() {
  const bin = process.env.CAPADES_PIPER_BIN || '/opt/piper/piper';
  const voice = process.env.CAPADES_PIPER_VOICE ||
    '/opt/piper/voices/en_US-amy-medium.onnx';
  const binOk = existsSync(bin) || onPath(bin);
  if (!binOk || !existsSync(voice) || !existsSync(voice + '.json'))
    return null;
  execFileSync(bin, ['--model', voice, '--output_file', out],
    { input: text, encoding: 'utf8' });
  return 'piper:fallback';
}

let engine = null;
try {
  const reply = await tryKokoro();
  if (reply) {
    out = reply.file;
    engine = 'kokoro:' + (reply.voice || 'af_heart') +
      '@' + (reply.speed || kokoroSpeed || 'default') +
      ' daemon_pid:' + (reply.pid ?? 'unknown') +
      ' daemon_uptime_ms:' + (reply.uptime_ms ?? 'unknown') +
      ' daemon_synth_ms:' + (reply.synth_ms ?? 'unknown');
  }
} catch (e) {
  console.error(`tts-adapter kokoro failed (${e.message}); falling back`);
}
if (!engine) {
  try { engine = tryPiper(); }
  catch (e) {
    console.error(`tts-adapter piper failed (${e.message}); falling back`);
  }
}
if (!engine) {
  engine = findTtsEngine(n => n !== 'piper' && onPath(n));
  if (!engine) { console.error(ttsSetupHint()); process.exit(3); }
  if (engine === 'flite') execFileSync(engine, ['-t', text, '-o', out]);
  else execFileSync(engine, ['-w', out, text]);
}
const bytes = statSync(out).size;
console.error(`tts-adapter engine:${engine} chars:${text.length} ` +
  `file:${out} bytes:${bytes}`);
if (bytes <= 44) {
  console.error(`tts-adapter: ${engine} produced only ${bytes} bytes ` +
    '— no real audio; line not spoken');
  process.exit(4);
}
console.log(out);
