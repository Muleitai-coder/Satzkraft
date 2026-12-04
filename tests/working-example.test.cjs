const test = require('node:test');
const assert = require('node:assert/strict');
const fixture = require('../TESTBACKUP-AUSWERTUNG.json');
const helper = import('../qa/preview/example-data.js');
const marker = 'satzkraft-working-example-v1';
const novemberMarker = 'satzkraft-working-example-v2';

function harness() {
  const keys = new Map();
  const app = {
    location: { origin: 'http://localhost:4198' },
    localStorage: { getItem: key => keys.get(key) ?? null, setItem: (key, value) => keys.set(key, value) },
    S: {
      active: 'eigen',
      programs: { eigen: { id: 'eigen', name: 'Eigener Plan' } },
      store: { eigen: { history: [{ week: 2, day: 'A', dur: 42 }], logs: {} } }
    },
    fetches: 0,
    writes: 0,
    async fetch(url) {
      assert.equal(url, '/TESTBACKUP-AUSWERTUNG.json');
      app.fetches++;
      return Response.json(fixture);
    },
    validateBackupFile: () => null,
    programWriteLocked: () => false,
    localWriteBlocked: () => false,
    localWindowHasDraft: () => false,
    persist() { app.writes++; return true; },
    document: { querySelector: () => null },
    genId: () => 'freier_testplatz'
  };
  app.top = app;
  return app;
}

function expectNovemberExamples(app) {
  const examples = {};
  for (const [id, entry] of Object.entries(app.S.programs)) {
    if (['november-basis-v1', 'november-aufbau-v1'].includes(entry.workingExample)) {
      assert.equal(examples[entry.name], undefined, 'one example per plan');
      examples[entry.name] = id;
    }
  }
  assert.deepEqual(Object.keys(examples).sort(), ['Ganzkörper · Basis', 'Kraftaufbau']);
  const firstSix = fixture.store[fixture.active].history.slice(0, 6);
  for (const [name, days] of [
    ['Ganzkörper · Basis', [2, 4, 6, 9, 11, 13]],
    ['Kraftaufbau', [16, 18, 20, 23, 25, 27]]
  ]) {
    const store = app.S.store[examples[name]];
    assert.deepEqual(store.history.map(entry => {
      const date = new Date(entry.start);
      assert.equal(date.getFullYear(), 2026);
      assert.equal(date.getMonth(), 10);
      return date.getDate();
    }), days);
    for (const [i, entry] of store.history.entries()) {
      const original = firstSix[i];
      assert.equal(entry.complete, true);
      assert.equal(entry.dur, original.dur);
      assert.equal(entry.end - entry.start, original.end - original.start);
    }
    const slots = new Set(firstSix.map(e => e.week + '|' + e.day));
    const logs = fixture.store[fixture.active].logs;
    const relevant = Object.entries(logs).filter(([key]) => slots.has(key.split('|').slice(0, 2).join('|')));
    assert.deepEqual(store.logs, Object.fromEntries(relevant));
  }
  return Object.values(examples);
}

test('New profiles receive all 33 recorded example workouts while existing plans and the active plan survive', async () => {
  const { ensureWorkingExample } = await helper;
  const app = harness();
  const occupied = 'beispiel_auswertung_v1';
  app.S.programs[occupied] = { id: occupied, name: 'Ein anderer Plan' };
  app.S.store[occupied] = { logs: {}, history: [] };
  const before = structuredClone(app.S);
  await ensureWorkingExample(app, marker);
  const id = app.localStorage.getItem(marker);
  assert.ok(id && !before.programs[id]);
  assert.equal(app.S.active, before.active);
  for (const oldId of Object.keys(before.programs)) {
    assert.deepEqual(app.S.programs[oldId], before.programs[oldId]);
    assert.deepEqual(app.S.store[oldId], before.store[oldId]);
  }
  assert.equal(Object.keys(app.S.programs).length, Object.keys(before.programs).length + 3);
  assert.equal(app.S.store[id].history.length, 21);
  assert.deepEqual(app.S.store[id], fixture.store[fixture.active]);
  assert.deepEqual(app.S.programs[id].days, fixture.programs[fixture.active].days);
  assert.deepEqual(app.S.programs[id].weeks, fixture.programs[fixture.active].weeks);

  const november = expectNovemberExamples(app);
  assert.equal([id, ...november].flatMap(key => app.S.store[key].history).length, 33);
  assert.ok(app.localStorage.getItem(novemberMarker));
  const first = structuredClone(app.S);
  await ensureWorkingExample(app, marker);
  assert.deepEqual(app.S, first);
  for (const removed of [id, ...november]) {
    delete app.S.programs[removed]; delete app.S.store[removed];
  }
  await ensureWorkingExample(app, marker);
  assert.deepEqual(app.S, before);
  assert.equal(app.fetches, 1);
  assert.equal(app.writes, 1);
});

test('An earlier preview example is recognized after a name change and its data is preserved', async () => {
  const { ensureWorkingExample } = await helper;
  const app = harness(), id = 'beispiel_frueher';
  app.S.programs[id] = { id, name: 'Mein angepasster Beispielplan',
    description: 'Fiktive Trainingswerte für die Designvorschau: drei Tage, neun Übungen, sieben dokumentierte Wochen. Kein Trainingsvorschlag.' };
  app.S.store[id] = { logs: {}, history: [] };
  const before = structuredClone(app.S);
  await ensureWorkingExample(app, marker);
  assert.equal(app.localStorage.getItem(marker), id);
  assert.deepEqual(app.S.programs[id], before.programs[id]);
  assert.deepEqual(app.S.store[id], before.store[id]);
  assert.equal(Object.keys(app.S.programs).length, Object.keys(before.programs).length + 2);
  expectNovemberExamples(app);
});

test('Upgrading an existing profile preserves a renamed or deliberately removed full example', async () => {
  const { ensureWorkingExample } = await helper;
  for (const removed of [false, true]) {
    const app = harness(), id = 'beispiel_auswertung_v1';
    app.localStorage.setItem(marker, id);
    if (!removed) {
      app.S.programs[id] = { ...structuredClone(fixture.programs[fixture.active]), id, name: 'Mein angepasster Plan', workingExample: 'auswertung-v1' };
      app.S.store[id] = structuredClone(fixture.store[fixture.active]);
      app.S.store[id].history.pop();
    }
    app.S.programs.basis_demo = { id: 'basis_demo', name: 'Persönlicher Plan' };
    app.S.store.basis_demo = { logs: {}, history: [] };
    const before = structuredClone(app.S);
    await ensureWorkingExample(app, marker);
    assert.equal(app.S.active, before.active);
    assert.equal(Object.keys(app.S.programs).length, Object.keys(before.programs).length + 2);
    for (const key of Object.keys(before.programs)) {
      assert.deepEqual(app.S.programs[key], before.programs[key]);
      assert.deepEqual(app.S.store[key], before.store[key]);
    }
    if (removed) assert.equal(app.S.programs[id], undefined);
    expectNovemberExamples(app);
    const seeded = structuredClone(app.S);
    await ensureWorkingExample(app, marker);
    assert.deepEqual(app.S, seeded);
    assert.equal(app.writes, 1);
  }
});

test('Seeding the open workout view refreshes its history and list once', async () => {
  const { ensureWorkingExample } = await helper;
  const app = harness(), calls = [];
  app.document.querySelector = selector => selector === '#report.open .activity-views' ? {} : null;
  app.refreshActivityHistory = () => calls.push('history');
  app.activityRender = () => calls.push('list');
  await ensureWorkingExample(app, marker);
  await ensureWorkingExample(app, marker);
  assert.deepEqual(calls, ['history', 'list']);
});

test('A lock or an open draft appearing during the fetch prevents the import', async () => {
  const { ensureWorkingExample } = await helper;
  for (const guard of ['localWriteBlocked', 'programWriteLocked', 'localWindowHasDraft']) {
    const app = harness(), before = structuredClone(app.S);
    const fetch = app.fetch;
    app.fetch = async url => {
      const response = await fetch(url);
      app[guard] = () => true;
      return response;
    };
    await ensureWorkingExample(app, marker);
    assert.deepEqual(app.S, before);
    assert.equal(app.writes, 0);
    assert.equal(app.localStorage.getItem(marker), null);
  }
});

test('Unsuccessful persistence rolls back the added plan and permits a retry', async () => {
  const { ensureWorkingExample } = await helper;
  const app = harness(), before = structuredClone(app.S), persist = app.persist;
  app.persist = () => false;
  await assert.rejects(ensureWorkingExample(app, marker));
  assert.deepEqual(app.S, before);
  assert.equal(app.localStorage.getItem(marker), null);
  assert.equal(app.localStorage.getItem(novemberMarker), null);
  app.persist = persist;
  await ensureWorkingExample(app, marker);
  assert.equal(app.writes, 1);
  assert.ok(app.localStorage.getItem(marker));
});

test('Other origins and embedded app previews never load the working example', async () => {
  const { ensureWorkingExample } = await helper;
  for (const origin of ['http://127.0.0.1:4198', 'http://localhost:4203', 'https://localhost:4198', 'http://localhost:4198']) {
    const app = harness();
    app.location.origin = origin;
    if (origin === 'http://localhost:4198') app.top = {};
    const before = structuredClone(app.S);
    await ensureWorkingExample(app, marker);
    assert.deepEqual(app.S, before);
    assert.equal(app.fetches, 0);
    assert.equal(app.writes, 0);
    assert.equal(app.localStorage.getItem(marker), null);
  }
});
