'use strict';
/* The Indaba / FlexCapades AI key broker — ai-keys.capades.io
   Keys are entered and stored ONLY on this origin. Allowlisted Capades
   origins may request a key over postMessage; the key is returned only to
   the requesting origin, never broadcast. Every served request is logged
   (origin, time, provider, model — never the key, never prompt content).
   Owner rulings: YOBICHE-2026-11-30-BYOK-001 (12 decisions, 2026-11-30). */

// ALLOWLIST-BEGIN — one origin per line; add new skins with add-skin-origin.py
const SX_BROKER_ALLOWLIST = [
  'https://sexcapades.io',
  'https://capades.io',
  'https://flex.capades.io',
  'https://indaba.capades.io',
  'https://aesth.capades.io',
  'https://bio.capades.io',
  'https://chem.capades.io',
  'https://dance.capades.io',
  'https://dharma.capades.io',
  'https://discourse.capades.io',
  'https://experi.capades.io',
  'https://fast.capades.io',
  'https://flex.capades.io',
  'https://fores.capades.io',
  'https://lingua.capades.io',
  'https://matter.capades.io',
  'https://meta-indaba.capades.io',
  'https://nous.capades.io',
  'https://philo.capades.io',
  'https://polis.capades.io',
  'https://praxi.capades.io',
  'https://quanta.capades.io',
  'https://quest.capades.io',
  'https://sage.capades.io',
  'https://sex.capades.io',
  'https://simul.capades.io',
  'https://tech.capades.io',
  'https://theori.capades.io',
  'https://voca.capades.io'
];
// ALLOWLIST-END

const KEYS_LS = 'sx_broker_keys_v1';
const SETTINGS_LS = 'sx_broker_settings_v1';
const LOG_LS = 'sx_broker_log_v1';
const RATE_MAX = 20;          // requests per origin per window
const RATE_WINDOW_MS = 60000; // sliding window
const rateSeen = new Map();   // origin -> [timestamps]

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}
function storeJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage full/blocked */ } }
function getKeys() { return loadJSON(KEYS_LS, {}); }
function getSettings() { return loadJSON(SETTINGS_LS, {}); }
function logUse(entry) {
  const log = loadJSON(LOG_LS, []);
  log.push(entry);
  while (log.length > 500) log.shift();
  storeJSON(LOG_LS, log);
}
function rateOk(origin) {
  const now = Date.now();
  const arr = (rateSeen.get(origin) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_MAX) { rateSeen.set(origin, arr); return false; }
  arr.push(now); rateSeen.set(origin, arr); return true;
}

window.addEventListener('message', event => {
  if (!SX_BROKER_ALLOWLIST.includes(event.origin)) return;      // not our origins: silence
  const d = event.data;
  if (!d || d.sxBroker !== 1 || typeof d.id !== 'string') return;
  const reply = payload => { if (event.source) event.source.postMessage(Object.assign({ sxBroker: 1, id: d.id }, payload), event.origin); };
  if (!rateOk(event.origin)) { reply({ type: 'error', error: 'rate-limited' }); return; }
  if (d.type === 'ping') { reply({ type: 'pong' }); return; }
  if (d.type === 'key') {
    const provider = String(d.provider || 'gemini');
    const key = getKeys()[provider] || null;
    logUse({ t: new Date().toISOString(), origin: event.origin, kind: 'key', provider, model: d.model || null, served: Boolean(key) });
    reply({ type: 'key', provider, key });
    return;
  }
  if (d.type === 'settings') {
    logUse({ t: new Date().toISOString(), origin: event.origin, kind: 'settings', provider: null, model: null, served: true });
    reply({ type: 'settings', settings: getSettings() });
  }
  if (d.type === 'setSettings') {
    // Narration settings only. Keys are NEVER settable over the wire —
    // they are entered on this page and nowhere else (ruling 3).
    if (d.settings && typeof d.settings === 'object') {
      storeJSON(SETTINGS_LS, d.settings);
      logUse({ t: new Date().toISOString(), origin: event.origin, kind: 'settings-write', provider: null, model: null, served: true });
      reply({ type: 'settingsSaved' });
    } else reply({ type: 'error', error: 'bad-settings' });
    return;
  }
});

/* ---- Vault UI (only when the page itself is opened directly) ---- */
document.addEventListener('DOMContentLoaded', () => {
  const rows = document.querySelectorAll('[data-provider]');
  if (!rows.length) return;
  const keys = getKeys();
  rows.forEach(row => {
    const provider = row.dataset.provider;
    const input = row.querySelector('input');
    const status = row.querySelector('.status');
    if (keys[provider]) { input.placeholder = 'A key is saved on this origin — paste to replace'; status.textContent = 'Saved.'; }
    row.querySelector('.save').addEventListener('click', () => {
      const v = input.value.trim(); if (!v) return;
      const k = getKeys(); k[provider] = v; storeJSON(KEYS_LS, k);
      input.value = ''; input.placeholder = 'A key is saved on this origin — paste to replace'; status.textContent = 'Saved.';
    });
    row.querySelector('.clear').addEventListener('click', () => {
      const k = getKeys(); delete k[provider]; storeJSON(KEYS_LS, k);
      input.value = ''; input.placeholder = ''; status.textContent = 'Removed.';
    });
  });
  const s = getSettings();
  const ttsModel = document.getElementById('tts-model');
  const ttsSpeed = document.getElementById('tts-speed');
  const cast = document.getElementById('cast-json');
  if (ttsModel) ttsModel.value = s.ttsModel || '';
  if (ttsSpeed) ttsSpeed.value = s.ttsSpeed || '';
  if (cast) cast.value = s.cast ? JSON.stringify(s.cast, null, 1) : '';
  const saveSettings = document.getElementById('save-settings');
  if (saveSettings) saveSettings.addEventListener('click', () => {
    const out = { ttsModel: ttsModel.value.trim(), ttsSpeed: ttsSpeed.value.trim() };
    try { out.cast = cast.value.trim() ? JSON.parse(cast.value) : {}; } catch { document.getElementById('settings-status').textContent = 'Cast is not valid JSON — settings not saved.'; return; }
    storeJSON(SETTINGS_LS, out);
    document.getElementById('settings-status').textContent = 'Settings saved.';
  });
  const logEl = document.getElementById('usage-log');
  if (logEl) {
    const log = loadJSON(LOG_LS, []);
    logEl.textContent = log.length
      ? log.slice(-50).reverse().map(e => e.t + '  ' + e.origin + '  ' + e.kind + (e.provider ? '  ' + e.provider : '') + (e.model ? '  ' + e.model : '') + (e.served ? '' : '  (no key saved)')).join('\n')
      : 'No requests served yet.';
    document.getElementById('clear-log').addEventListener('click', () => { storeJSON(LOG_LS, []); logEl.textContent = 'No requests served yet.'; });
  }
});
