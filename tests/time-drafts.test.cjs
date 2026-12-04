const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = name => fs.readFileSync(new URL(`../src/app/${name}.js`, `file://${__filename}`), 'utf8');
const state = read('state'), view = read('training-view');
const section = (source, start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));

function harness() {
  const exercise = { id: 'carry', unit: 'seconds', sets: 3 };
  const program = { name: 'Test', weeks: [{ n: 1, sets: {} }], days: [{ key: 'A', ex: [exercise] }] };
  const notices = {};
  const fields = [{ id: 'rep-carry-0', value: '', dataset: { setKind: 'rep', ex: 'carry', i: '0' },
    setSelectionRange() {}, setAttribute() {}, removeAttribute() {}, setCustomValidity(message) { this.validationMessage = message; }, reportValidity() {} }];
  let payload = null, commits = 0, setupFlushes = 0, blocked = false;
  const context = {
    S: { active: 'p', week: 1, day: 'A', programs: { p: program }, store: {}, tg: {}, barw: {}, notes: {}, logs: {}, history: [], workout: { running: true }, pendingReplacements: [], removedEx: {} },
    findEx: id => id === exercise.id ? exercise : null,
    isTime: ex => ex.unit === 'seconds',
    getSets: () => context.S.logs['1|A|carry']?.sets || [{ reps: '', weight: '' }, { reps: '', weight: '' }, { reps: '', weight: '' }],
    PROG: () => program,
    active: () => true, correctionActive: () => false,
    plainObject: value => !!value && typeof value === 'object' && !Array.isArray(value),
    setsForProgramExercise: () => 3,
    localWriteBlocked: () => blocked,
    backupSizeError: () => null,
    flushPlanSetupDraft: () => { setupFlushes++; },
    DATA_SCHEMA_VERSION: 5, KEY: 'test', SET_TIME_MAX_SECONDS: 5999,
    setTimeout: () => 1, clearTimeout() {},
    document: {
      visibilityState: 'visible',
      querySelectorAll: selector => selector.includes('data-time-draft') ? fields.filter(field => field.dataset.timeDraft === '1') : fields,
      getElementById: id => fields.find(field => field.id === id) || (notices[id] ||= { hidden: true, textContent: '' })
    },
    localStorage: { setItem: (_key, value) => { payload = JSON.parse(value); } },
    onSetInput: field => { commits++; context.S.logs['1|A|carry'] = { sets: [{ reps: context.timeInputSeconds(field, exercise), weight: '' }] }; context.save(); },
    onSetChange: () => assert.fail('Expected active workout')
  };
  vm.createContext(context);
  const access = read('exercise-access');
  vm.runInContext(section(access, 'function fmtClockInput', 'function catReps'), context);
  if (state.includes('function validTimeDraftEntry')) vm.runInContext(section(state, 'function validTimeDraftEntry', 'function normalizeStoredRep'), context);
  vm.runInContext(section(state, 'function syncStore', 'document.addEventListener("visibilitychange"'), context);
  vm.runInContext(section(view, 'function timeFieldExercise', 'function onStep'), context);
  return { context, input: fields[0], fields, payload: () => payload, commits: () => commits, setupFlushes: () => setupFlushes, block: () => { blocked = true; } };
}

test('background saves a partial clock entry and restores it without completing a set', () => {
  const h = harness();
  h.context.applyTimeDraftEdit(h.input, '4', false);
  h.context.flushSave();
  const saved = h.payload().store.p;
  assert.equal(saved.timeDrafts?.['1|A|carry|0']?.value, '00:04');
  assert.deepEqual(saved.logs, {});
  assert.equal(h.commits(), 0);
  assert.equal(h.setupFlushes(), 1);
  h.context.S.timeDrafts = JSON.parse(JSON.stringify(saved.timeDrafts));
  h.input.value = ''; h.input.dataset = { setKind: 'rep', ex: 'carry', i: '0' };
  h.context.restoreTimeDrafts();
  assert.equal(h.input.value, '00:04');
  assert.equal(h.input.dataset.timeDraft, '1');
  h.context.applyTimeDraftEdit(h.input, '5', false);
  h.context.onSetCommit(h.input);
  assert.equal(h.commits(), 1);
  assert.equal(h.context.S.logs['1|A|carry'].sets[0].reps, '45');
  assert.deepEqual(Object.keys(h.context.S.timeDrafts), []);
});

test('invalid, incomplete and cleared clock edits survive flush without changing the confirmed result', () => {
  for (const value of ['1:', '12:99', 'abc', '']) {
    const h = harness();
    h.context.S.logs['1|A|carry'] = { sets: [{ reps: '30', weight: '' }] };
    h.input.value = value;
    h.context.onSetDraftInput(h.input);
    h.context.flushSave();
    assert.equal(h.payload().store.p.timeDrafts['1|A|carry|0'].value, value);
    assert.equal(h.payload().store.p.logs['1|A|carry'].sets[0].reps, '30');
    if (value) {
      assert.equal(h.context.onSetCommit(h.input), false);
      assert.equal(h.input.value, value);
      assert.equal(h.commits(), 0);
      assert.match(h.input.validationMessage, /Minuten:Sekunden/);
    }
  }
});

test('a stale DOM draft cannot overwrite a restored state or a later stopwatch result', () => {
  const h = harness();
  h.context.applyTimeDraftEdit(h.input, '4', false);
  h.context.S = { ...h.context.S, timeDrafts: {}, logs: {} };
  h.context.flushSave();
  assert.deepEqual(h.payload().store.p.timeDrafts, {});
  h.context.applyTimeDraftEdit(h.input, '5', false);
  h.context.S.logs['1|A|carry'] = { sets: [{ reps: '60', weight: '' }] };
  h.context.restoreTimeDrafts();
  assert.deepEqual(Object.keys(h.context.S.timeDrafts), []);
});

test('blocked or restoring storage never captures a new draft or flushes setup data', () => {
  for (const reason of ['blocked', 'restore']) {
    const h = harness();
    if (reason === 'blocked') h.block(); else h.context.backupRestorePending = true;
    h.context.applyTimeDraftEdit(h.input, '4', false);
    assert.equal(h.context.flushSave(), false);
    assert.equal(h.payload(), null);
    assert.equal(h.setupFlushes(), 0);
  }
});

test('a persisted time draft does not block reacquiring the local writer after pagehide', () => {
  const h = harness();
  vm.runInContext(section(read('window-coordination'), 'function localWindowHasDraft', 'function renderLocalWindowNotice'), h.context);
  h.context.applyTimeDraftEdit(h.input, '4', false);
  assert.equal(h.context.localWindowHasDraft(), true);
  h.context.flushSave();
  assert.equal(h.input.dataset.timeDraft, '1');
  assert.equal(h.context.localWindowHasDraft(), false);
  h.context.applyTimeDraftEdit(h.input, '5', false);
  assert.equal(h.context.localWindowHasDraft(), true);
});

test('full backups carry unconfirmed clock entries and validate their scope without coercing their text', () => {
  const h = harness();
  h.input.value = '1:';
  h.context.onSetDraftInput(h.input);
  Object.assign(h.context, {
    LIMITS: { maxWeeks: 52, maxSets: 10, maxExPerDay: 12 },
    esc: value => String(value),
    finiteNumber: (value, min, max, integer) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value))
  });
  vm.runInContext(section(read('timers-workout'), 'function backupJSON', 'function readBackupMeta'), h.context);
  vm.runInContext(section(read('backup'), 'function validBackupNumber', 'function validateBackupFile'), h.context);
  const backup = JSON.parse(h.context.backupJSON());
  const restored = backup.store.p, program = backup.programs.p;
  assert.equal(backup.schemaVersion, 5);
  assert.equal(h.context.validateBackupStore(restored, 'p', program), null);
  assert.equal(restored.timeDrafts['1|A|carry|0'].value, '1:');
  h.context.S = { ...h.context.S, ...restored };
  h.context.restoreTimeDrafts();
  assert.equal(h.input.value, '1:');
  assert.equal(h.commits(), 0);
  for (const invalid of [null, [], { '2|A|carry|0': { value: '00:04', digits: '4', base: '' } }, { '1|A|carry|0': { value: '00:04', digits: 'bad', base: '' } }]) {
    assert.match(h.context.validateBackupStore({ ...restored, timeDrafts: invalid }, 'p', program), /Zeiteingaben/);
  }
  delete restored.timeDrafts;
  assert.equal(h.context.validateBackupStore(restored, 'p', program), null);
});

test('background focus loss keeps a clock draft unconfirmed', () => {
  const h = harness();
  h.context.applyTimeDraftEdit(h.input, '4', false);
  h.context.document.visibilityState = 'hidden';
  assert.equal(h.context.onSetCommit(h.input), false);
  h.context.flushSave();
  assert.equal(h.commits(), 0);
  assert.equal(h.payload().store.p.timeDrafts['1|A|carry|0'].value, '00:04');
});

test('editing a past result retains the draft until accepting or discarding its confirmation', () => {
  for (const accept of [true, false]) {
    const h = harness();
    h.context.S.logs['1|A|carry'] = { sets: [{ reps: '30', weight: '' }] };
    let buttons, prompts = 0;
    Object.assign(h.context, {
      active: () => false, currentExerciseSwap: () => '', esc: value => value,
      CORRECTION_EFFECT_COPY: '', renderView() {},
      writeSets: (_ex, sets) => { h.context.S.logs['1|A|carry'] = { sets }; },
      showModal: (_title, _body, actions) => { buttons = actions; prompts++; }
    });
    vm.runInContext(section(view, 'function onSetChange', 'function timeFieldExercise'), h.context);
    h.context.applyTimeDraftEdit(h.input, '45', false);
    h.context.onSetCommit(h.input);
    h.context.onSetCommit(h.input);
    h.context.flushSave();
    assert.equal(prompts, 1);
    assert.equal(h.payload().store.p.timeDrafts['1|A|carry|0'].value, '00:45');
    assert.equal(h.payload().store.p.logs['1|A|carry'].sets[0].reps, '30');
    buttons[accept ? 0 : 1].action();
    h.context.flushSave();
    assert.deepEqual(h.payload().store.p.timeDrafts, {});
    assert.equal(h.payload().store.p.logs['1|A|carry'].sets[0].reps, accept ? '45' : '30');
  }
});

test('pause accepts a single touch, keyboard-generated or assistive click without a hold', () => {
  const callbacks = {};
  let pauses = 0;
  const button = { id: 'pausew', dataset: {}, closest: selector => selector === 'input[data-set-kind="rep"]' ? null : button };
  const context = { document: { getElementById: () => ({ addEventListener: (type, fn) => { (callbacks[type] ||= []).push(fn); } }) }, pauseWorkout: () => { pauses++; } };
  vm.createContext(context);
  vm.runInContext(section(read('events'), 'var app=', 'document.getElementById("bar")'), context);
  const dispatch = (type, properties = {}) => {
    let prevented = false;
    for (const handler of callbacks[type] || []) handler({ target: button, preventDefault() { prevented = true; }, ...properties });
    return prevented;
  };
  dispatch('pointerdown', { button: 0, isPrimary: true, pointerId: 1 });
  dispatch('pointerup', { pointerId: 1 });
  assert.equal(pauses, 0);
  dispatch('click', { detail: 1 });
  assert.equal(pauses, 1);
  for (const key of ['Enter', ' ']) {
    assert.equal(dispatch('keydown', { key }), false);
    assert.equal(dispatch('keyup', { key }), false);
    dispatch('click', { detail: 0 });
  }
  dispatch('click', { detail: 0 });
  assert.equal(pauses, 4);
});

function programLifecycle(h) {
  const c = h.context;
  vm.runInContext(section(state, 'function newStore', '// Unbestätigte'), c);
  Object.assign(c, {
    PROG: () => c.S.programs[c.S.active], dayKeys: () => c.PROG().days.map(day => day.key),
    programWriteLocked: () => false, refreshPostWorkoutReplacements() {}, closeLib() {},
    renderView: () => c.restoreTimeDrafts(), renderBar() {}, esc: value => value,
    sanitizeStoredSetValues() {}, sanitizePendingReplacements: value => value || [], sanitizeRemovedExercises: value => value || {}
  });
  return c;
}

test('confirming a progress reset removes partial times permanently without deleting the program', () => {
  const h = harness(), c = programLifecycle(h);
  c.S.workout = null;
  c.applyTimeDraftEdit(h.input, '45', false);
  c.flushSave();
  const programBefore = JSON.stringify(c.S.programs);
  let actions;
  c.showModal = (_title, _body, buttons) => { actions = buttons; };
  vm.runInContext(read('program-library').slice(read('program-library').indexOf('function confirmReset')), c);
  c.confirmReset(); actions[0].action(); c.flushSave();
  assert.deepEqual(h.payload().store.p.timeDrafts, {});
  assert.equal(h.input.value, '');
  assert.equal(h.input.dataset.timeDraft, undefined);
  assert.equal(JSON.stringify(c.S.programs), programBefore);
});

test('switching A to B and back keeps each program’s own partial times without leaking into a new program', () => {
  const h = harness(), c = programLifecycle(h);
  c.S.workout = null;
  c.applyTimeDraftEdit(h.input, '45', false); c.flushSave();
  for (const id of ['q', 'legacy']) {
    c.S.programs[id] = JSON.parse(JSON.stringify(c.S.programs.p));
    c.S.store[id] = c.newStore(c.S.programs[id]);
  }
  c.S.store.q.timeDrafts = { '1|A|carry|0': { value: '00:12', digits: '12', base: '' } };
  delete c.S.store.legacy.timeDrafts;
  vm.runInContext(read('program-contract').slice(read('program-contract').indexOf('function setActive')), c);
  assert.equal(c.setActive('q'), true); assert.equal(h.input.value, '00:12');
  assert.equal(c.setActive('p'), true); assert.equal(h.input.value, '00:45');
  assert.equal(c.setActive('legacy'), true); assert.equal(h.input.value, '');
  c.flushSave();
  assert.equal(h.payload().store.p.timeDrafts['1|A|carry|0'].value, '00:45');
  assert.equal(h.payload().store.q.timeDrafts['1|A|carry|0'].value, '00:12');
  assert.deepEqual(h.payload().store.legacy.timeDrafts, {});
});
