// Capades townhall Discord bot — core logic (no Discord dependency).
// Spec: docs/discord-bot-spec-2026-12-18.md. The MCP server is the brain;
// this bot is voice and hands. Nothing here creates accounts or tokens.

export const VOTES = ['stay', 'next', 'suggest'];

// Vanilla law: Discord townhall surfaces are vanilla. Sex-map rooms are
// age-gated and never Discord townhall material.
const NON_VANILLA = /\b(sexcapades|kink|fetish|bdsm|erotic)\b/i;
export function assertVanillaRoom({ skin = '', text = '' } = {}) {
  if (/^sex/i.test(skin) || NON_VANILLA.test(text)) {
    throw new Error('vanilla-law: sex-map / kink material is not Discord townhall material');
  }
  return true;
}

// Veiled participants are counted, never named. Strip identity before any
// forward to the facilitator or any log line.
export function anonymizeSignal(signal) {
  if (!signal?.veiled) return { ...signal };
  const { userId, displayName, username, ...rest } = signal;
  return { ...rest, veiled: true, countedOnly: true };
}
export function tallySignals(signals) {
  const tally = { stay: 0, next: 0, suggest: 0, comments: 0, influential: 0, veiledCounted: 0 };
  for (const s of signals.map(anonymizeSignal)) {
    if (s.veiled) tally.veiledCounted++;
    if (VOTES.includes(s.vote)) tally[s.vote]++;
    if (s.kind === 'comment') tally.comments++;
    if (s.kind === 'influential-reason') tally.influential++;
  }
  return tally;
}

// Split assignment: host-set size; primary key viewpoint mix or
// age/cognitive band. Deterministic round-robin within key so groups mix.
export function assignSubgroups(members, { size = 8, primary = 'viewpoint' } = {}) {
  if (!Number.isInteger(size) || size < 2) throw new Error('subgroup size must be >= 2');
  const key = primary === 'age-cognitive' ? 'band' : 'viewpoint';
  const sorted = [...members].sort((a, b) =>
    String(a[key] ?? '').localeCompare(String(b[key] ?? '')) ||
    String(a.id).localeCompare(String(b.id)));
  const groups = [];
  sorted.forEach((m, i) => {
    const g = Math.floor(i / size);
    (groups[g] ??= []).push(m.id);
  });
  return groups;
}

// Recording consent gate: announce in-channel before recording, visible
// while it runs; anyone may leave or mute instead. No announce, no record.
export class RecordingGate {
  constructor() { this.state = 'idle'; }
  announce() { this.state = 'announced'; return 'Recording will start shortly. Leave or mute if you do not consent.'; }
  start() {
    if (this.state !== 'announced') throw new Error('recording requires in-channel consent announcement first');
    this.state = 'recording';
    return '🔴 Recording — leave or mute to opt out.';
  }
  stop() { this.state = 'idle'; return 'Recording stopped.'; }
  get visible() { return this.state === 'recording'; }
}

// Hold-to-talk floor mirror with steal semantics (as in the app):
// holder known to facilitator; a steal takes the floor and is reported.
export class Floor {
  constructor() { this.holder = null; }
  hold(userId) {
    const stolenFrom = this.holder && this.holder !== userId ? this.holder : null;
    this.holder = userId;
    return { holder: userId, stolenFrom };
  }
  release(userId) { if (this.holder === userId) this.holder = null; return { holder: this.holder }; }
}

// Topic advance is mandatory synchronization via MCP show_topic.
// Announcing is not advancing: if show_topic fails, do not announce.
export async function advanceTopic(mcp, announce, topicId) {
  const shown = await mcp.callTool('show_topic', { topicId });
  await announce(`Now discussing: ${shown?.title ?? topicId}`);
  return shown;
}

// Facilitator presentation adaptation per subgroup.
export function presentationFor(subgroup = {}) {
  return {
    level: subgroup.level ?? 'inferred',
    control: subgroup.control ?? 'facilitator', // facilitator | co-facilitator | inference
  };
}
