#!/usr/bin/env node
/* MCP mail <-> git boxes bridge runner (2026-12-21).
   Single-message single-file mailbox: MAIL/<recipient>/
   {new,claimed,done}/<time-sort-id>.md, immutable content,
   header sender/date/needs/status, claimed/done by git mv,
   reply file = ack, stale >24h flagged, holds/releases as
   header kind files. Legacy INBOX/*.md is frozen archive in
   dual-run and is never written or scanned here.

   Modes (run on a lane with a repo checkout; server side is
   mail-admin.php bridge-* over ssh):
     export      stdin/file = bridge-export JSON; writes files,
                 dedupes by entry id anywhere in new/claimed/
                 done, prints confirm ids + next_cursor. Caller
                 commits+pushes, then bridge-confirm.
     import-scan prints JSONL of origin: git rows for
                 bridge-import (server dedupes by entry id;
                 origin: mcp files are never emitted: no loops).
     status      stale new/ (>24h), claimed, holds, invalid.
   Usage: node tools/mail-bridge.mjs <mode> [--repo DIR]
          [--export-json FILE] [--now ISO] */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LANES = { 'Gemineigh-PC': 'gemineigh-pc', Gemineigh: 'gemineigh',
  Gemini: 'gemini', Grok: 'grok', Nole: 'nole' };
const STATES = ['new', 'claimed', 'done'];
const STALE_MS = 24 * 3600 * 1000;

export function parseHeader(text) {
  if (!text.startsWith('---\n')) return null;
  const end = text.indexOf('\n---\n', 4);
  if (end < 0) return null;
  const head = {};
  for (const line of text.slice(4, end).split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) head[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { head, body: text.slice(end + 5).replace(/^\n+/, '') };
}

export function scanMail(repo) {
  const rows = [];
  for (const dir of Object.keys(LANES)) {
    for (const state of STATES) {
      const abs = path.join(repo, 'MAIL', dir, state);
      if (!fs.existsSync(abs)) continue;
      for (const name of fs.readdirSync(abs).sort()) {
        if (!name.endsWith('.md')) continue;
        const rel = `MAIL/${dir}/${state}/${name}`;
        const parsed = parseHeader(fs.readFileSync(path.join(abs, name), 'utf8'));
        rows.push({ rel, dir, state, name,
          head: parsed?.head ?? null, body: parsed?.body ?? '' });
      }
    }
  }
  return rows;
}

export function exportFiles(repo, payload) {
  /* Dedupe identity is per recipient (YoBiche FAIL-narrow
     2026-12-21): key entry+recipient, so one message to two
     lanes writes both copies even if a payload ever carries
     the same entry id twice. Confirm ids are the recipient-
     qualified entry ids the server now issues. */
  const existing = new Map();
  for (const r of scanMail(repo)) {
    if (r.head?.id) {
      existing.set(`${r.head.id}|${r.head.recipient || LANES[r.dir]}`, r.rel);
    }
  }
  const written = [], skipped = [], confirm = [];
  for (const f of payload.files ?? []) {
    confirm.push(f.entry_id);
    const key = `${f.entry_id}|${f.recipient}`;
    if (existing.has(key)) { skipped.push(f.entry_id); continue; }
    const abs = path.join(repo, f.path);
    if (fs.existsSync(abs)) {
      throw new Error(`immutable path exists with other entry: ${f.path}`);
    }
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, f.content, { flag: 'wx' });
    written.push(f.path);
    existing.set(key, f.path);
  }
  return { written, skipped, confirm_ids: [...new Set(confirm)],
    next_cursor: payload.next_cursor };
}

export function importRows(repo) {
  const rows = [], invalid = [];
  for (const r of scanMail(repo)) {
    if (!r.head) { invalid.push(r.rel); continue; }
    if (r.head.origin === 'mcp') continue; /* no loops */
    if (r.head.origin !== 'git') { invalid.push(r.rel); continue; }
    const from = LANES[r.dir];
    if (r.head.from && r.head.from !== from) { invalid.push(r.rel); continue; }
    if (!r.head.id) { invalid.push(r.rel); continue; }
    const kind = r.head.kind || 'mail';
    if (kind === 'hold' || kind === 'release') {
      rows.push({ entry_id: r.head.id, from, kind,
        thread: r.head.thread || '', body: r.body.trim() });
      continue;
    }
    /* body: drop the leading '# subject' heading if present */
    const body = r.body.replace(/^# .*\n+/, '').trim();
    rows.push({ entry_id: r.head.id, from, kind: 'mail',
      to: (r.head.to || '').split(',').map(s => s.trim()).filter(Boolean),
      subject: r.head.subject || '', body,
      needs: r.head.needs || 'reply',
      in_reply_to: r.head.in_reply_to || '' });
  }
  return { rows, invalid };
}

export function status(repo, now = Date.now()) {
  const stale = [], claimed = [], holds = [], invalid = [];
  let fresh = 0;
  for (const r of scanMail(repo)) {
    if (!r.head) { invalid.push(r.rel); continue; }
    if (r.head.kind === 'hold') holds.push(r.rel);
    if (r.state === 'claimed') claimed.push(r.rel);
    if (r.state === 'new') {
      const t = Date.parse(r.head.date || '');
      if (Number.isFinite(t) && now - t > STALE_MS) {
        stale.push({ path: r.rel, id: r.head.id || '',
          age_hours: Math.round((now - t) / 360000) / 10 });
      } else fresh++;
    }
  }
  return { stale_over_24h: stale, fresh_new: fresh, claimed, holds, invalid };
}

function main(argv) {
  const mode = argv[2];
  const arg = (k, d) => { const i = argv.indexOf(k);
    return i >= 0 ? argv[i + 1] : d; };
  const repo = arg('--repo', '.');
  if (mode === 'export') {
    const src = arg('--export-json', '-');
    const text = src === '-' ? fs.readFileSync(0, 'utf8')
      : fs.readFileSync(src, 'utf8');
    console.log(JSON.stringify(exportFiles(repo, JSON.parse(text))));
  } else if (mode === 'import-scan') {
    const { rows, invalid } = importRows(repo);
    for (const r of rows) console.log(JSON.stringify(r));
    if (invalid.length) console.error('invalid (skipped): ' + invalid.join(', '));
  } else if (mode === 'status') {
    const now = arg('--now', null) ? Date.parse(arg('--now')) : Date.now();
    console.log(JSON.stringify(status(repo, now), null, 2));
  } else {
    console.error('usage: mail-bridge.mjs export|import-scan|status [--repo DIR]');
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main(process.argv);
