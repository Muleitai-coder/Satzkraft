const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function harness() {
  let ready, blocked = false;
  const shown = [];
  const permission = { permission: 'granted' };
  const c = {
    document: { visibilityState: 'hidden', addEventListener() {}, getElementById: () => null,
      body: { classList: { remove() {} } }, querySelectorAll: () => [] },
    window: { Notification: permission }, Notification: permission,
    navigator: { serviceWorker: { ready: new Promise(resolve => { ready = resolve; }) } },
    S: { active: 'test-plan', workout: { running: true, startedAt: Date.now(), accrued: 0 } },
    backupRestorePending: false, localWriteBlocked: () => blocked,
    applyAllLocks() {}, renderBar() {}, renderView() {}, maybeAskDone() {}, save() {},
    cancelAutoRest() {}, collapseDoneExcept() {}, requestAnimationFrame() {},
    findEx: id => ({ id, name: 'Neue Übung' }), getSets: () => [{}], firstOpenSet: () => 0,
    canStartRest: () => true, currentExerciseSwap: () => ''
  };
  vm.createContext(c);
  for (const name of ['device-capabilities', 'timers-workout']) {
    const source = fs.readFileSync(new URL(`../src/app/${name}.js`, `file://${__filename}`), 'utf8');
    // Exercise real timer transitions without starting the app-wide interval/UI.
    const boundary = name === 'timers-workout' ? source.indexOf('function backupJSON') : source.length;
    assert.ok(boundary > 0);
    vm.runInContext(source.slice(0, boundary), c);
  }
  c.restExerciseName = 'Kniebeuge'; c.restPhase = 'countdown'; c.restExId = 'squat';
  return { c, shown, block: () => { blocked = true; },
    ready: () => ready({ showNotification: (title, options) => { shown.push({ title, ...options }); return Promise.resolve(); } }) };
}

test('completed last rest retains its exercise name after clearing timer state', async () => {
  const h = harness(); h.c.restAfterExercise = true;
  h.c.endRest(); assert.equal(h.c.restExerciseName, '');
  h.ready(); await h.c.navigator.serviceWorker.ready; await Promise.resolve();
  assert.equal(h.shown.length, 1);
  assert.equal(h.shown[0].body, 'Kniebeuge – nächster Satz');
});

test('pending notification does not adopt a later mutable exercise label', async () => {
  const h = harness(), pending = h.c.notifyRestDone();
  h.c.restExerciseName = 'Andere Übung'; h.ready(); await pending;
  assert.equal(h.shown[0].body, 'Kniebeuge – nächster Satz');
});

for (const [name, change] of [
  ['a new rest starts', h => h.c.startRest(90, 'other', true)],
  ['the timer is canceled', h => h.c.stopRest()],
  ['workout is paused and resumed', h => { h.c.pauseWorkout(); h.c.resumeWorkout(); }],
  ['workout is replaced', h => { h.c.S.workout = { running: true }; }],
  ['program changes', h => { h.c.S.active = 'other'; }],
  ['local writing is blocked', h => h.block()],
  ['restore is pending', h => { h.c.backupRestorePending = true; }],
  ['app returns to foreground', h => { h.c.document.visibilityState = 'visible'; }],
  ['notification permission is revoked', h => { h.c.Notification.permission = 'denied'; }]
]) {
  test(`delayed rest notification is suppressed when ${name}`, async () => {
    const h = harness(), pending = h.c.notifyRestDone();
    change(h); h.ready(); await pending; assert.deepEqual(h.shown, []);
  });
}

test('notification delivery rejection is handled', async () => {
  const h = harness();
  h.c.navigator.serviceWorker.ready = Promise.resolve({ showNotification: () => Promise.reject(new Error('unavailable')) });
  await assert.doesNotReject(h.c.notifyRestDone());
});
