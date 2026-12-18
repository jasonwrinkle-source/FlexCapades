import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertVanillaRoom, anonymizeSignal, tallySignals, assignSubgroups, RecordingGate, Floor, advanceTopic } from '../src/core.js';

test('vanilla law blocks sex-map rooms', () => {
  assert.throws(() => assertVanillaRoom({ skin: 'sexcapades' }), /vanilla-law/);
  assert.equal(assertVanillaRoom({ skin: 'poliscapades', text: 'town hall' }), true);
});
test('veiled counted, never named', () => {
  const s = anonymizeSignal({ vote: 'next', userId: '1', displayName: 'X', veiled: true });
  assert.equal(s.userId, undefined); assert.equal(s.displayName, undefined);
  assert.equal(tallySignals([s, { vote: 'stay' }]).veiledCounted, 1);
});
test('split respects host size, deterministic', () => {
  const m = Array.from({ length: 20 }, (_, i) => ({ id: String(i), viewpoint: i % 2 ? 'a' : 'b' }));
  const g = assignSubgroups(m, { size: 8 });
  assert.deepEqual(g.map(x => x.length), [8, 8, 4]);
  assert.deepEqual(g, assignSubgroups(m, { size: 8 }));
});
test('recording needs announcement first', () => {
  const g = new RecordingGate();
  assert.throws(() => g.start(), /announcement/);
  g.announce(); g.start(); assert.equal(g.visible, true);
});
test('floor steal reported', () => {
  const f = new Floor(); f.hold('a');
  assert.deepEqual(f.hold('b'), { holder: 'b', stolenFrom: 'a' });
});
test('announcing is not advancing: MCP failure blocks announce', async () => {
  let announced = false;
  await assert.rejects(advanceTopic({ callTool: async () => { throw new Error('down'); } },
    async () => { announced = true; }, 't1'));
  assert.equal(announced, false);
  const ok = await advanceTopic({ callTool: async () => ({ title: 'T' }) }, async () => { announced = true; }, 't1');
  assert.equal(ok.title, 'T'); assert.equal(announced, true);
});
