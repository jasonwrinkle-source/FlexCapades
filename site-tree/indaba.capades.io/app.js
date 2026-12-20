'use strict';
const LS_KEY = 'indaba-visitor-v1';
let skin = null, topics = {}, encounters = [], enc = null, encIdx = 0;
let state = loadState();
let pendingRating = null;

function loadState() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || { ratings: {}, done: [] }; }
  catch { return { ratings: {}, done: [] }; }
}
function saveState() { localStorage.setItem(LS_KEY, JSON.stringify(state)); }

function indexTopics(s) {
  const out = {};
  const walk = list => (list || []).forEach(t => { out[t.id] = t; });
  (s.categories || []).forEach(c => { walk(c.topics); walk(c.parentTopics); (c.subcategories || []).forEach(sc => walk(sc.topics)); });
  return out;
}
function show(id) {
  document.querySelectorAll('.stage').forEach(s => { s.hidden = s.id !== id; });
  const h = document.querySelector('#' + id + ' h1, #' + id + ' h2');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }
  window.scrollTo(0, 0);
}
function archetype(id) { return skin.samples[id]; }

function renderEncounter() {
  enc = encounters[encIdx];
  const t = topics[enc.topicId], host = archetype(enc.hostArchetypeId);
  document.getElementById('host-line').textContent = 'Your host: ' + host.name + ' — a perspective from the map';
  document.getElementById('q-name').textContent = t.question || t.name;
  document.getElementById('q-framing').textContent = enc.framing;
  document.getElementById('q-context').textContent = (t.hovertip && t.hovertip.issue) ? t.hovertip.issue : '';
  const n = Object.keys(state.ratings).length;
  const note = document.getElementById('resume-note');
  if (n > 0) { note.hidden = false; note.textContent = 'Welcome back — you have rated ' + n + ' question' + (n === 1 ? '' : 's') + ' so far. Your ratings are still only in this browser.'; }
  show('stage-encounter');
}

/* Seed for the library widget from a stored raw stance: appetite is
   the flank intensity (else its signed largest pole value); leaning
   is the pole values read back as weights along the line. */
function flankSeed(raw, flank, keys) {
  const p = raw && raw[flank];
  if (!p) return { lean: 0, app: 0 };
  const vals = keys.map(k => Number(p[k]) || 0);
  let app = Number.isFinite(Number(p.intensity)) ? Number(p.intensity)
    : vals.reduce((best, v) => Math.abs(v) > Math.abs(best) ? v : best, 0);
  app = Math.max(-100, Math.min(100, Math.round(app)));
  if (!app) return { lean: 0, app: 0 };
  const w = vals.map(v => Math.max(0, Math.min(1, v / app)));
  const sum = w.reduce((a, b) => a + b, 0);
  if (!sum) return { lean: 0, app };
  const pos = w.reduce((a, wi, i) => a + wi * (-100 + 200 * i / (keys.length - 1)), 0) / sum;
  return { lean: Math.max(-100, Math.min(100, Math.round(pos))), app };
}

function buildWidget() {
  const t = topics[enc.topicId], box = document.getElementById('widget');
  box.innerHTML = '';
  const existing = state.ratings[enc.topicId] || null;
  pendingRating = existing;
  /* One widget implementation everywhere (owner order 2026-12-12):
     the shared placard-widget library from capades.io, embedded.
     The topic record is passed pre-loaded, so no cross-origin data
     fetch; onChange returns the raw stance in the house shape. */
  const keys = t.poles.map(pole => pole.key);
  const adv = flankSeed(existing, 'advocacy', keys);
  const rec = flankSeed(existing, 'receptivity', keys);
  window.SXPlacardWidget.mount(box, {
    skin: 'metaindabacapades',
    topicId: t.id,
    topic: t,
    embed: true,
    adv: adv.lean, advApp: adv.app,
    rec: rec.lean, recApp: rec.app,
    onChange: raw => { pendingRating = raw; }
  });
}

function barRow(label, v) {
  const row = document.createElement('div'); row.className = 'bar-row';
  const lab = document.createElement('span'); lab.textContent = label;
  const bar = document.createElement('div'); bar.className = 'bar' + (v < 0 ? ' neg' : '');
  const fill = document.createElement('i');
  const w = Math.abs(v) / 2;
  fill.style.left = v < 0 ? (50 - w) + '%' : '50%'; fill.style.width = w + '%';
  bar.appendChild(fill);
  const val = document.createElement('span'); val.textContent = v;
  row.append(lab, bar, val); return row;
}
function personCard(title, role, rating, about, keys, poles) {
  const card = document.createElement('article'); card.className = 'person';
  const h = document.createElement('h3'); h.textContent = title; card.appendChild(h);
  const r = document.createElement('p'); r.className = 'role'; r.textContent = role; card.appendChild(r);
  if (!rating) { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Unrated — which is not the same as neutral.'; card.appendChild(p); }
  else {
    poles.forEach(pole => {
      if (rating.advocacy && rating.advocacy[pole.key] !== undefined) card.appendChild(barRow(pole.label + ' — holds', rating.advocacy[pole.key]));
      if (rating.receptivity && rating.receptivity[pole.key] !== undefined) card.appendChild(barRow(pole.label + ' — open to', rating.receptivity[pole.key]));
    });
  }
  if (about) { const p = document.createElement('p'); p.textContent = about; card.appendChild(p); }
  return card;
}
function renderReveal() {
  const t = topics[enc.topicId], keys = t.poles.map(p => p.key), box = document.getElementById('reveal');
  box.innerHTML = '';
  const mine = state.ratings[enc.topicId];
  box.appendChild(personCard('You', 'Your stance, as you recorded it', mine || null, null, keys, t.poles));
  const host = archetype(enc.hostArchetypeId), con = archetype(enc.contrastArchetypeId);
  box.appendChild(personCard(host.name, 'Your host — a perspective from the map', host.payload.ratings[enc.topicId], host.payload.aboutMe, keys, t.poles));
  box.appendChild(personCard(con.name, 'A different perspective from the same map', con.payload.ratings[enc.topicId], con.payload.aboutMe, keys, t.poles));
  show('stage-discover');
}
function finishEncounter() {
  if (!state.done.includes(encIdx)) state.done.push(encIdx);
  saveState(); show('stage-explore');
}
function nextEncounter() {
  for (let i = 1; i <= encounters.length; i++) {
    const j = (encIdx + i) % encounters.length;
    if (!state.done.includes(j)) { encIdx = j; renderEncounter(); return; }
  }
  encIdx = (encIdx + 1) % encounters.length; renderEncounter();
}

async function init() {
  const [s, e] = await Promise.all([
    fetch('data/metaindabacapades.json').then(r => r.json()),
    fetch('data/encounters.json').then(r => r.json())
  ]);
  skin = s; topics = indexTopics(s); encounters = e.encounters;
  encIdx = encounters.findIndex((_, i) => !state.done.includes(i));
  if (encIdx < 0) encIdx = 0;
  renderEncounter();
  document.getElementById('btn-begin').addEventListener('click', () => { buildWidget(); show('stage-rate'); });
  document.getElementById('btn-another').addEventListener('click', nextEncounter);
  document.getElementById('btn-skip-q').addEventListener('click', finishEncounter);
  document.getElementById('btn-reveal').addEventListener('click', () => {
    if (pendingRating) state.ratings[enc.topicId] = pendingRating;
    else delete state.ratings[enc.topicId];
    saveState();
    renderReveal();
  });
  document.getElementById('btn-norate').addEventListener('click', renderReveal);
  document.getElementById('btn-clear').addEventListener('click', () => { delete state.ratings[enc.topicId]; saveState(); buildWidget(); });
  document.getElementById('btn-reflect').addEventListener('click', () => { buildWidget(); show('stage-rate'); });
  document.getElementById('btn-explore').addEventListener('click', finishEncounter);
  document.getElementById('btn-next').addEventListener('click', nextEncounter);
  document.getElementById('btn-reset').addEventListener('click', () => { localStorage.removeItem(LS_KEY); state = { ratings: {}, done: [] }; encIdx = 0; renderEncounter(); });
  document.getElementById('btn-transfer').addEventListener('click', () => {
    const payload = { app: 'sexcapades', version: 16, noFlash: true, profileName: 'Indaba visitor', archetype: '', aboutMe: '', skin: 'metaindabacapades', ratings: state.ratings };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    a.download = 'indaba-profile.json'; a.click(); URL.revokeObjectURL(a.href);
  });
}
init().catch(err => {
  document.getElementById('q-name').textContent = 'The question could not be loaded.';
  document.getElementById('q-framing').textContent = 'Please check your connection and reload. Nothing was recorded.';
  console.error(err);
});
