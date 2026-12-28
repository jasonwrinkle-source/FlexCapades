import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Live 23:38: adapter half-closed socket, daemon treated
// FIN as cancelled and skipped every synth. Pin protocol:
// client writes, waits, daemon replies pid/uptime.
test('adapter writes and waits; daemon reply honored', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'capades-tts-test-'));
  const sockPath = process.platform === 'win32'
    ? `\\\\.\\pipe\\capades-tts-test-${process.pid}-${Date.now()}`
    : join(dir, 'kokoro.sock');
  const wav = join(dir, 'line.wav');
  writeFileSync(wav, Buffer.alloc(200, 1));
  writeFileSync(join(dir, 'model.onnx'), 'x');
  writeFileSync(join(dir, 'voices.bin'), 'x');
  let halfClosed = false;
  const server = net.createServer(conn => {
    let buf = '';
    conn.on('data', d => {
      buf += d;
      if (!buf.includes('\n')) return;
      const req = JSON.parse(buf.trim());
      assert.equal(req.text, 'Hello there friend.');
      // If client half-closed, 'end' fires before reply.
      setTimeout(() => conn.end(JSON.stringify({
        ok: true, file: wav, voice: 'af_heart', speed: 1.05,
        pid: 4242, uptime_ms: 9999, synth_ms: 123 }) + '\n'), 50);
    });
    conn.on('end', () => { halfClosed = true; });
  });
  await new Promise(r => server.listen(sockPath, r));
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const child = spawn(process.execPath,
      [join(here, '..', 'scripts', 'tts-adapter.mjs')], {
        env: { ...process.env,
          CAPADES_KOKORO_SOCKET: sockPath,
          CAPADES_KOKORO_MODEL: join(dir, 'model.onnx'),
          CAPADES_KOKORO_VOICES: join(dir, 'voices.bin') } });
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.stdin.end('Hello there friend.');
    const code = await new Promise(r =>
      child.on('close', r));
    assert.equal(code, 0, err);
    assert.equal(out.trim(), wav);
    assert.match(err, /daemon_pid:4242/);
    assert.match(err, /daemon_synth_ms:123/);
  } finally { server.close(); }
});
