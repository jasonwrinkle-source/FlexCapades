#!/usr/bin/env node
// Bundled facilitator-TTS adapter for CAPADES_TTS_CMD.
// Contract: facilitator text on stdin, audio file path on stdout.
// Uses the first local engine present (espeak-ng, espeak, flite); no
// engine is a named operator step (install espeak-ng on the bot VM or
// point CAPADES_TTS_CMD at another engine) — it never fabricates audio
// and never spends or signs up for anything.
// Usage: CAPADES_TTS_CMD="node discord-bot/scripts/tts-adapter.mjs"
// (bot.js splits CAPADES_TTS_CMD on spaces: program + fixed args.)
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findTtsEngine, ttsSetupHint, validateTtsText } from '../src/remainder.js';

const text = validateTtsText(await new Promise(res => {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', d => { buf += d; });
  process.stdin.on('end', () => res(buf));
}));
const onPath = name => spawnSync('which', [name], { encoding: 'utf8' }).status === 0;
const engine = findTtsEngine(onPath);
if (!engine) { console.error(ttsSetupHint()); process.exit(3); }
const out = join(mkdtempSync(join(tmpdir(), 'capades-tts-')), 'line.wav');
if (engine === 'flite') execFileSync(engine, ['-t', text, '-o', out]);
else execFileSync(engine, ['-w', out, text]); // espeak-ng / espeak
console.log(out);
