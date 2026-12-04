const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(new URL('../index.html', `file://${__filename}`), 'utf8');
const reportStart = html.indexOf('function reportFinite');
const reportEnd = html.indexOf('// ---------- Programm-Bibliothek', reportStart);
assert.ok(reportStart >= 0 && reportEnd > reportStart, 'Auswertungsfunktionen wurden nicht gefunden');

function weightedProgram(name, exerciseName, overrides) {
  return Object.assign({
    name,
    categories: { kraft: { label: 'Kraft', color: 'amber', rest: 90 } },
    weeks: [{ n: 1, phase: 'aufbau', label: 'Aufbau', sets: { kraft: 1 } }],
    days: [{
      key: 'A',
      wd: 'Montag',
      title: 'Kraft',
      ex: [{ id: 'squat', name: exerciseName, cat: 'kraft', w: true, unit: 'reps', sets: 1 }]
    }]
  }, overrides);
}

function reportStore(weight, start) {
  return {
    tg: {},
    logs: { '1|A|squat': { sets: [{ reps: '3', weight: String(weight) }] } },
    history: [{ week: 1, day: 'A', start, dur: 600, complete: true }],
    workout: null,
    week: 1,
    day: 'A'
  };
}

function loadReportContext() {
  const report = {
    innerHTML: '',
    classList: {
      values: new Set(),
      add(value) { this.values.add(value); },
      remove(value) { this.values.delete(value); },
      contains(value) { return this.values.has(value); }
    },
    focus() {}
  };
  const protocol = {
    innerHTML: '',
    classList: {
      values: new Set(),
      add(value) { this.values.add(value); },
      remove(value) { this.values.delete(value); },
      contains(value) { return this.values.has(value); }
    },
    focus() {}
  };
  const close = { focus() {} };
  const activeProgram = weightedProgram('Aktivblock', 'Aktive Übung');
  const archivedProgram = weightedProgram('Archivblock', 'Archiv-Kniebeuge', { archived: true });
  const context = {
    APP_VERSION: 'test',
    PROGRAM_LIBRARY: [],
    S: {
      active: 'active',
      programs: { active: activeProgram, archive: archivedProgram },
      store: { active: reportStore(999, 9999), archive: reportStore(40, 1111) },
      // Absichtlich widersprüchliche aktive Aliasse: Archivberichte dürfen sie nicht verwenden.
      logs: reportStore(999, 9999).logs,
      history: reportStore(999, 9999).history
    },
    esc: value => String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;'),
    attr: value => String(value == null ? '' : value).replace(/"/g, '&quot;'),
    icon: name => `[${name}]`,
    appNavHtml: section => `<nav data-section="${section}"></nav>`,
    fmtSeconds: value => `${value} Sek`,
    setsForExercise: exercise => exercise.sets == null ? 1 : exercise.sets,
    dDate: value => `Datum-${value}`,
    dClock: () => '12:00',
    lockSurfaceScroll() {},
    unlockSurfaceScroll() {},
    updateSurfaceIsolation() {},
    document: {
      activeElement: { id: 'origin' },
      title: 'Satzkraft',
      contains: () => true,
      getElementById(id) {
        if (id === 'report') return report;
        if (id === 'protocol') return protocol;
        if (id === 'repclose') return close;
        return null;
      }
    },
    window: {
      addEventListener() {},
      removeEventListener() {},
      print() {}
    },
    setTimeout() {}
  };
  context.PROG = () => context.S.programs[context.S.active];
  vm.createContext(context);
  context.attr = context.attr || (value => String(value));
  for (const name of ['activity-history','activity-view']) {
    vm.runInContext(fs.readFileSync(new URL('../src/app/'+name+'.js', `file://${__filename}`), 'utf8'), context);
  }
  vm.runInContext(fs.readFileSync(new URL('../src/app/page-layout.js', `file://${__filename}`), 'utf8'), context);
  vm.runInContext(html.slice(reportStart, reportEnd), context);
  return { context, report, protocol };
}

test('buildReport resolves an archived program and its own store instead of active aliases', () => {
  const { context, report, protocol } = loadReportContext();
  report.innerHTML = context.buildReport('archive', '', true);

  assert.match(report.innerHTML, /Archivblock/);
  assert.match(report.innerHTML, /Archiv-Kniebeuge/);
  assert.match(report.innerHTML, /id="repprotocol"/);
  assert.doesNotMatch(report.innerHTML, /Aktivblock|Aktive Übung|999/);

  context.buildProtocol('archive');
  assert.match(protocol.innerHTML, /Trainingsprotokoll/);
  assert.match(protocol.innerHTML, /Datum-1111/);
  assert.doesNotMatch(protocol.innerHTML, /Aktivblock|999/);
});

test('openReport forwards the requested program id through the read-only report path', () => {
  const { context, report } = loadReportContext();
  context.openReport('archive');

  assert.equal(report.classList.contains('open'), true);
  assert.match(report.innerHTML, /Archivblock/);
  assert.doesNotMatch(report.innerHTML, /Aktivblock/);
});

test('reportDetailedProtocol uses the supplied logs and history for arbitrary programs', () => {
  const { context } = loadReportContext();
  const program = weightedProgram('Fremder Block', 'Fremde Kniebeuge');
  const logs = { '1|A|squat': { sets: [{ reps: '5', weight: '70' }] } };
  const history = [{ week: 1, day: 'A', start: 4242, dur: 900, complete: true }];
  const protocol = context.reportDetailedProtocol(program, logs, history);

  assert.match(protocol, /Fremde Kniebeuge/);
  assert.match(protocol, /5 × 70 kg/);
  assert.match(protocol, /Datum-4242/);
  assert.doesNotMatch(protocol, /999/);
});

test('previousBlockMetrics follows archived parents by exact exercise name and type and renders the last trend value', () => {
  const { context } = loadReportContext();
  const oldest = weightedProgram('Block 0', 'Kniebeuge', { archived: true });
  const previous = weightedProgram('Block 1', 'Kniebeuge', { archived: true, parent: 'oldest' });
  const current = weightedProgram('Block 2', 'Kniebeuge', { parent: 'previous' });
  current.days[0].ex.push({ id: 'lowercase', name: 'kniebeuge', cat: 'kraft', w: true, unit: 'reps', sets: 1 });
  context.S.programs = { oldest, previous, current };
  context.S.store = {
    oldest: reportStore(60, 1000),
    previous: reportStore(75, 2000), // 75 kg × 3 Wdh. = 82,5 kg geschätztes 1RM
    current: reportStore(80, 3000)
  };
  context.S.active = 'current';

  const metrics = context.previousBlockMetrics('current');
  assert.equal(metrics['Kniebeuge|weight'].latest, 82.5);
  assert.equal(metrics['kniebeuge|weight'], undefined, 'Namensabgleich muss exakt bleiben');

  const currentMetric = context.buildReportData(current, context.S.store.current.logs, context.S.store.current.history)
    .exercises.find(metric => metric.name === 'Kniebeuge');
  const card = context.reportExerciseCard(currentMetric, metrics['Kniebeuge|weight']);
  assert.match(card, /Vorblock: 82,5 kg/);
});

test('uses the loaded alias canonicalization for comparisons across blocks', () => {
  const { context, report } = loadReportContext();
  const previous = weightedProgram('Block 1', 'Barbell Back Squat', { archived: true });
  const current = weightedProgram('Block 2', 'Langhantel-Kniebeuge', { parent: 'previous' });
  context.S.programs = { previous, current };
  context.S.store = { previous: reportStore(75, 2000), current: reportStore(80, 3000) };
  context.S.active = 'current';
  context.canonicalExerciseName = name => (
    name === 'Barbell Back Squat' || name === 'Langhantel-Kniebeuge'
      ? 'Langhantel-Kniebeuge'
      : name
  );

  report.innerHTML = context.buildReport('current', '', true);
  assert.match(report.innerHTML, /Vorblock: 82,5 kg/);
});

test('exportTranslate never exposes internal archive or parent-chain metadata', () => {
  const start = html.indexOf('function exportTranslate');
  const end = html.indexOf('function plainObject', start);
  assert.ok(start >= 0 && end > start, 'Exportfunktion wurde nicht gefunden');
  const source = html.slice(start, end);

  assert.doesNotMatch(source, /\barchived\b/);
  assert.doesNotMatch(source, /\bparent\b/);
});

test('same-name parent metrics remain separated by weight, seconds and weighted seconds', () => {
  const { context, report } = loadReportContext();
  const parent = weightedProgram('Vorblock', 'Carry', { archived: true });
  parent.days[0].ex.push(
    { id: 'hold', name: 'Carry', w: true, unit: 'seconds', sets: 1 },
    { id: 'plain', name: 'Carry', w: false, unit: 'seconds', sets: 1 }
  );
  const current = JSON.parse(JSON.stringify(parent));
  current.archived = false; current.parent = 'parent';
  const priorStore = reportStore(75, 2000);
  priorStore.logs['1|A|hold'] = { sets: [{ reps: '60', weight: '20' }] };
  priorStore.logs['1|A|plain'] = { sets: [{ reps: '30', weight: '' }] };
  const currentStore = JSON.parse(JSON.stringify(priorStore));
  currentStore.logs['1|A|hold'].sets[0] = { reps: '45', weight: '25' };
  context.S = { active: 'current', programs: { parent, current }, store: { parent: priorStore, current: currentStore } };
  const metrics = context.previousBlockMetrics('current');
  assert.equal(metrics['Carry|weight'].latest, 82.5);
  assert.equal(metrics['Carry|seconds'].latest, 30);
  assert.equal(metrics['Carry|weighted_seconds'].latest, null);
  assert.equal(metrics['Carry|weighted_seconds'].performances[0].sets[0].weight, 20);
  report.innerHTML = context.buildReport('current', '', true);
  assert.match(report.innerHTML, /Vorblock: 82,5 kg/);
  assert.match(report.innerHTML, /Vorblock: 60 Sek · 20 kg/);
  assert.match(report.innerHTML, /Vorblock: 30 Sek/);
});
