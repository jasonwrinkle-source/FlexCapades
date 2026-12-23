import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSpeakableChannel, isStageChannel,
  findSpeakableChannel } from '../src/voice-channel.js';

test('stage channel (type 13) is speakable — townhall-indabas', () => {
  const stage = { type: 13, name: 'townhall-indabas' };
  assert.equal(isSpeakableChannel(stage), true);
  assert.equal(isStageChannel(stage), true);
});

test('voice channel (type 2) speakable, text (0) not', () => {
  assert.equal(isSpeakableChannel({ type: 2, name: 'General' }), true);
  assert.equal(isStageChannel({ type: 2, name: 'General' }), false);
  assert.equal(isSpeakableChannel({ type: 0, name: 'general' }), false);
  assert.equal(isSpeakableChannel(null), false);
});

test('find by name matches stage, skips same-name text channel', () => {
  const cache = new Map([
    ['1', { type: 0, name: 'townhall-indabas' }],
    ['2', { type: 13, name: 'townhall-indabas' }],
  ]);
  assert.equal(findSpeakableChannel(cache, 'townhall-indabas').type, 13);
  assert.equal(findSpeakableChannel(cache, 'nope'), null);
});
