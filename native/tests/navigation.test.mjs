import test from 'node:test';
import assert from 'node:assert/strict';
import { bindTrainingLinks, isTrainingLink } from '../src/navigation.mjs';

test('Widget accepts only the training navigation route', () => {
  assert.equal(isTrainingLink('satzkraft://training'), true);
  assert.equal(isTrainingLink('satzkraft://training/'), true);
  for (const value of [undefined, null, {}, '', 'https://training', 'satzkraft://import',
    'satzkraft://training/restore', 'satzkraft://training?start=true', 'satzkraft://training#delete',
    'satzkraft://someone@training', 'satzkraft://training:1234', 'satzkraft:training']) {
    assert.equal(isTrainingLink(value), false, String(value));
  }
});

test('Widget cold launch navigates once, later widget taps still work', async () => {
  let listener, count = 0, clock = 0;
  await bindTrainingLinks({
    async addListener(name, callback) {
      assert.equal(name, 'appUrlOpen'); listener = callback;
      callback({ url: 'satzkraft://training' });
    },
    async getLaunchUrl() { return { url: 'satzkraft://training' }; }
  }, () => { count++; }, { now: () => clock });
  assert.equal(count, 1);
  clock += 2000; listener({ url: 'satzkraft://training' });
  assert.equal(count, 2);
  clock += 2000; listener({ url: 'satzkraft://training?restore=bad' });
  assert.equal(count, 2);
});

test('Widget cold launch fallback and ordinary launches are independent', async () => {
  let count = 0;
  for (const launch of [undefined, { url: 'satzkraft://training' }]) {
    await bindTrainingLinks({ async addListener() {}, async getLaunchUrl() { return launch; } }, () => { count++; });
  }
  assert.equal(count, 1);
});

test('Widget waits for bootstrap but never retries a protected user draft', async () => {
  let ready = false, count = 0, clock = 0;
  const queued = [];
  await bindTrainingLinks({
    async addListener() {}, async getLaunchUrl() { return { url: 'satzkraft://training' }; }
  }, () => { count++; return false; }, {
    isReady: () => ready, now: () => clock,
    schedule: callback => { queued.push(callback); return queued.length; }
  });
  assert.equal(count, 0);
  clock += 50; queued.shift()();
  assert.equal(count, 0);
  ready = true; clock += 50; queued.shift()();
  assert.equal(count, 1);
  assert.equal(queued.length, 0);
});

test('Widget abandons a stalled bootstrap without late navigation', async () => {
  let count = 0, clock = 0;
  const queued = [];
  await bindTrainingLinks({
    async addListener() {}, async getLaunchUrl() { return { url: 'satzkraft://training' }; }
  }, () => { count++; }, {
    isReady: () => false, now: () => clock,
    schedule: callback => { queued.push(callback); return queued.length; }
  });
  clock = 5000; queued.shift()();
  assert.equal(count, 0);
  assert.equal(queued.length, 0);
});
