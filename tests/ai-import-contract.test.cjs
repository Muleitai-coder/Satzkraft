const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const schema = JSON.parse(read('docs/formate/trainings-block-v2.schema.json'));
const example = JSON.parse(read('docs/formate/trainings-block-v2.minimal.json'));

function context() {
  const escape = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ctx = vm.createContext({
    programInputSizeError: require('../src/core/program-input.js').programInputSizeError,
    window: { SatzkraftProgression: require('../js/progression.js') },
    S: { programs: {}, store: {}, personalExercises: {} }, DATA_SCHEMA_VERSION: 5,
    esc: escape, attr: escape, icon: () => '', cloneJSON: clone
  });
  for (const file of ['config.js', 'default-program.js', 'program-contract.js', 'choice-field.js', 'program-editor.js', 'program-library.js', 'backup.js']) {
    vm.runInContext(read('src/app/' + file), ctx, { filename: file });
  }
  const warmup = read('src/app/warmup.js');
  vm.runInContext(warmup.slice(0, warmup.indexOf('var wucdList=')), ctx, { filename: 'warmup.js' });
  return ctx;
}

test('minimal documented plan matches the in-app example and remains executable after export', () => {
  const ctx = context();
  assert.deepEqual(clone(ctx.MINIMAL_PROGRAM_TEMPLATE), example);
  const result = ctx.prepareProgramImport(JSON.stringify(example), 'json');
  assert.equal(result.error, undefined);
  assert.equal(result.unsupportedFields.length, 0);
  assert.equal(result.program.days[0].ex[0].name, 'Meine Übung');
  assert.deepEqual(clone(result.program.days[0].ex[0].reps), [8, 12]);
  assert.equal(ctx.parseProgram(JSON.stringify(ctx.exportTranslate(result.program))).err, undefined);
});

test('free timed names survive import, editor changes, export and schema-4/schema-5 backup validation', () => {
  const ctx = context(), plan = clone(example);
  plan.days[0].warmup = [{ name: 'Eigene Mobilisation <sanft>', seconds: 15 }];
  plan.days[0].cooldown = [{ name: 'Meine Dehnung', seconds: 180 }];
  const imported = ctx.prepareProgramImport(JSON.stringify(plan), 'json');
  assert.equal(imported.error, undefined);
  assert.equal(imported.program.days[0].wu[0].name, plan.days[0].warmup[0].name);
  ctx.editorDraft = clone(imported.external);
  ctx.updateEditorInput({ type: 'text', value: 'Eigener Ablauf', dataset: { edWucd: 'warmup', edDay: '0', edWucdIndex: '0', edField: 'name' } });
  const edited = ctx.parseProgram(JSON.stringify(ctx.editorDraft));
  assert.equal(edited.err, undefined);
  assert.equal(edited.prog.days[0].wu[0].name, 'Eigener Ablauf');
  const exported = ctx.exportTranslate(edited.prog);
  assert.deepEqual(clone(exported.days[0].warmup), [{ name: 'Eigener Ablauf', seconds: 15 }]);
  assert.deepEqual(clone(exported.days[0].cooldown), plan.days[0].cooldown);
  for (const schemaVersion of [4, 5]) {
    const backup = {
      schemaVersion, active: 'own', programs: { own: edited.prog },
      store: { own: { tg: {}, logs: {}, history: [], week: 1, day: 'A' } }
    };
    assert.equal(ctx.validateBackupFile(clone(backup)), null);
    backup.programs.own.days[0].wu[0].sec = 181;
    assert.match(ctx.validateBackupFile(backup), /15 und 180/);
    backup.programs.own.days[0].wu[0].sec = 15;
  }
  const html = ctx.renderEditorWucdList(plan.days[0], 0, 'warmup', 'Warm-up');
  const field = html.match(/<input\b[^>]*type="text"[^>]*>/)[0];
  assert.match(field, /maxlength="80"/);
  assert.match(field, /value="Eigene Mobilisation &lt;sanft&gt;"/);
  assert.match(field, /role="combobox"/);
  const listId = field.match(/aria-controls="([^"]+)"/)[1];
  assert.ok(html.includes('id="' + listId + '"'));
  assert.ok(ctx.WUCD_LIB.warmup.includes('Armkreisen'));
});

test('free timer blocks preserve count, duration and name boundaries', () => {
  const ctx = context();
  const check = list => {
    const plan = clone(example); plan.days[0].warmup = list;
    return ctx.parseProgram(JSON.stringify(plan));
  };
  assert.equal(check(Array.from({ length: 8 }, () => ({ name: 'x'.repeat(80), seconds: 15 }))).err, undefined);
  for (const list of [
    [{ name: '', seconds: 30 }], [{ name: '   ', seconds: 30 }], [{ name: 'x'.repeat(81), seconds: 30 }],
    [{ name: 'Frei', seconds: 14 }], [{ name: 'Frei', seconds: 181 }], [{ name: 'Frei', seconds: 15.5 }],
    Array.from({ length: 9 }, () => ({ name: 'Frei', seconds: 30 }))
  ]) assert.ok(check(list).err, JSON.stringify(list));
  assert.deepEqual(clone(ctx.wucdSan([{ name: 'Freier Name', seconds: 75 }])), [{ name: 'Freier Name', sec: 75 }]);
});

test('unknown semantic fields are reported by path and omitted from the import copy without changing the source', () => {
  const ctx = context(), plan = clone(example);
  plan._anleitung = { beliebig: 'Nur Anleitung' };
  plan.$schema = './trainings-block-v2.schema.json';
  plan.unbekannt = true;
  plan.settings = { allowAutoDecrease: false, extraRule: 5 };
  plan.categories.frei.extraRest = 30;
  plan.weeks[0].progression = 'anders';
  plan.days[0].supersets = [[0]];
  plan.days[0].warmup = [{ name: 'Frei', seconds: 45, tempo: 'langsam' }];
  plan.days[0].exercises[0].tempo = '3-1-1';
  plan.days[0].exercises[0]['weird.field'] = 'value';
  const source = JSON.stringify(plan), state = JSON.stringify(ctx.S);
  const result = ctx.prepareProgramImport(source, 'json');
  assert.equal(result.error, undefined);
  assert.deepEqual(Array.from(result.unsupportedFields, value => value.path), [
    'unbekannt', 'settings.extraRule', 'categories.frei.extraRest', 'weeks[0].progression',
    'days[0].supersets', 'days[0].warmup[0].tempo', 'days[0].exercises[0].tempo', 'days[0].exercises[0]["weird.field"]'
  ]);
  assert.equal(result.warnings.length, 8);
  assert.ok(result.warnings.every(value => value.includes('nicht übernommen') && value.includes('nicht im Training ausgeführt')));
  assert.equal(result.sourceText, source);
  assert.equal(JSON.stringify(plan), source);
  assert.equal(JSON.stringify(ctx.S), state);
  assert.equal(result.external.settings.extraRule, undefined);
  assert.equal(result.external.settings.allowAutoDecrease, false);
  assert.equal(result.external.days[0].exercises[0].tempo, undefined);
  assert.equal(ctx.inspectProgramFields(result.external).unsupportedFields.length, 0);
});

test('personal definitions remain portable while extra fields are visibly excluded', () => {
  const ctx = context(), plan = clone(example), exercise = plan.days[0].exercises[0];
  exercise.exerciseId = 'custom_my_own';
  exercise.exerciseDefinition = {
    id: exercise.exerciseId, name: exercise.name, type: 'bodyweight', perSide: false,
    weightConvention: 'unspecified', equipment: '', technique: '', newMetric: 10
  };
  const result = ctx.prepareProgramImport(JSON.stringify(plan), 'json');
  assert.equal(result.error, undefined);
  assert.equal(result.unsupportedFields[0].path, 'days[0].exercises[0].exerciseDefinition.newMetric');
  assert.equal(result.external.days[0].exercises[0].exerciseDefinition.newMetric, undefined);
  assert.equal(result.external.days[0].exercises[0].exerciseId, exercise.exerciseId);
});

test('schema documents the same supported fields, enums and limits as the application', () => {
  const ctx = context();
  for (const kind of ['program', 'settings', 'category', 'week', 'day', 'timed', 'exercise', 'definition']) {
    const definition = kind === 'program' ? schema : schema.$defs[kind];
    assert.deepEqual(Object.keys(definition.properties).sort(), Array.from(ctx.programFieldNames(kind)).sort(), kind);
    assert.equal(definition.additionalProperties, false, kind);
  }
  assert.equal(schema.properties.days.maxItems, ctx.LIMITS.maxDays);
  assert.equal(schema.properties.weeks.maxItems, ctx.LIMITS.maxWeeks);
  assert.equal(schema.properties.name.maxLength, ctx.LIMITS.maxNameLen);
  assert.equal(schema.$defs.day.properties.exercises.maxItems, ctx.LIMITS.maxExPerDay);
  assert.equal(schema.$defs.sets.maximum, ctx.LIMITS.maxSets);
  assert.deepEqual(schema.$defs.category.properties.color.enum, Array.from(ctx.CAT_COLORS));
  assert.deepEqual(schema.$defs.exercise.properties.progressionMode.enum, Array.from(ctx.VALID_PROGRESSION_MODES));
  assert.deepEqual(schema.properties.bereich.enum, Array.from(ctx.BEREICHE));
  assert.deepEqual(schema.$defs.day.properties.weekday.enum, Array.from(ctx.WD_CANON));
  assert.equal(schema.$defs.timedBlock.maxItems, 8);
  assert.equal(schema.$defs.name80.maxLength, 80);
  assert.equal(schema.$defs.timed.properties.seconds.minimum, 15);
  assert.equal(schema.$defs.timed.properties.seconds.maximum, 180);
});

test('all bundled programs import without unknown-field warnings', () => {
  const ctx = context();
  for (const item of ctx.PROGRAM_LIBRARY) {
    const prepared = ctx.prepareProgramImport(read(item.file), 'library', item.name);
    assert.equal(prepared.error, undefined, item.file);
    assert.equal(prepared.unsupportedFields.length, 0, item.file);
  }
});

test('transfer and creation prompts use the short contract and preserve the user input', () => {
  const ctx = context(), input = 'Dienstag: Meine Übung, 4 × 6–9. Keine Deload-Woche.';
  const transfer = ctx.externalAiPrompt(input), create = ctx.externalAiPrompt(input, 'create');
  assert.match(transfer, /MEIN VORHANDENER PLAN/);
  assert.match(transfer, /Optimiere oder periodisiere ihn nicht ungefragt/);
  assert.match(create, /MEIN TRAININGSWUNSCH/);
  assert.match(create, /Erstelle aus meinem Trainingswunsch/);
  for (const prompt of [transfer, create]) {
    assert.ok(prompt.includes(input));
    assert.ok(prompt.includes(JSON.stringify(ctx.MINIMAL_PROGRAM_TEMPLATE, null, 2)));
    assert.match(prompt, /Fehlen notwendige Angaben/);
    assert.match(prompt, /Erfinde keine fehlenden Gewichte/);
    assert.doesNotMatch(prompt, /trainings_richtlinien|10-20 Arbeitssaetze|2-3 Aufbauwochen/);
    assert.ok(prompt.length < 5000, `Prompt should remain short, got ${prompt.length}`);
  }
});

test('repair prompt includes original JSON and precise errors without mutating saved data', () => {
  const ctx = context(), plan = clone(example);
  plan.days[0].exercises[0].weighted = 'false';
  plan.days[0].exercises[0].tempo = '3-1-1';
  const source = JSON.stringify(plan), state = JSON.stringify(ctx.S);
  const issue = ctx.prepareProgramImport(source, 'json');
  assert.ok(issue.error);
  const prompt = ctx.externalAiRepairPrompt(issue);
  assert.ok(prompt.includes(source));
  assert.match(prompt, /days\[0\]\.exercises\[0\]\.weighted/);
  assert.match(prompt, /days\[0\]\.exercises\[0\]\.tempo/);
  assert.match(prompt, /Bewahre alle übrigen/);
  assert.equal(JSON.stringify(ctx.S), state);
  const invalidJSON = ctx.prepareProgramImport('{invalid', 'json');
  assert.match(ctx.externalAiRepairPrompt(invalidJSON), /Kein gültiges JSON/);
});

test('successful import copies clear the saved setup draft while failed writes keep it', () => {
  for (const succeeds of [false, true]) {
    const ctx = context(); let cleared = 0;
    ctx.pendingProgramImport = ctx.prepareProgramImport(JSON.stringify(example), 'json');
    ctx.clearSavedPlanSetupDraft = () => { cleared++; };
    ctx.newStore = () => ({ week: 1, day: 'A' });
    ctx.flushSave = () => succeeds;
    ctx.renderLib = () => {};
    const before=Object.keys(ctx.S.programs);
    const id = ctx.storeImportedProgram(false, true);
    if(!succeeds)assert.deepEqual(Object.keys(ctx.S.programs),before);
    assert.equal(!!id, succeeds);
    assert.equal(cleared, succeeds ? 1 : 0);
  }
});

test('editor saves clear only import-origin setup drafts after successful persistence', () => {
  for (const origin of ['import', 'preview', 'create', 'library']) {
    for (const succeeds of [false, true]) {
      const ctx = context(); let cleared = 0;
      ctx.editorDraft = clone(example); ctx.editorReturnView = origin;
      ctx.syncEditorForm = () => {};
      ctx.editorConfirmReferenceNames = () => true;
      ctx.newStore = () => ({ week: 1, day: 'A' });
      ctx.flushSave = () => succeeds;
      ctx.renderLib = () => {};
      ctx.clearSavedPlanSetupDraft = () => { cleared++; };
      const before=Object.keys(ctx.S.programs);
      ctx.editorStoreProgram(false, 'back', false);
      if(!succeeds)assert.deepEqual(Object.keys(ctx.S.programs),before);
      assert.equal(cleared, succeeds && ['import', 'preview'].includes(origin) ? 1 : 0, `${origin}, persisted=${succeeds}`);
    }
  }
});

test('import updates keep their draft until the replacement is confirmed and saved', () => {
  for (const succeeds of [false, true]) {
    const ctx = context(); let cleared = 0, actions;
    const existing = ctx.parseProgram(JSON.stringify(example)).prog;
    ctx.S.programs = { existing }; ctx.S.store = { existing: { week: 1, day: 'A', logs: {} } }; ctx.S.active = 'other';
    const changed = clone(example); changed.days[0].exercises[0].sets = 4;
    ctx.pendingProgramImport = ctx.prepareProgramImport(JSON.stringify(changed), 'json');
    ctx.currentTrainingWeekFor = () => 1;
    ctx.dayExercisesFor = day => day.ex;
    ctx.exerciseLibraryNamesMatch = (a, b) => a === b;
    ctx.syncEditorForm = () => {};
    ctx.editorConfirmReferenceNames = () => true;
    ctx.newStore = () => ({ week: 1, day: 'A' });
    ctx.flushSave = () => succeeds;
    ctx.renderLib = () => {};
    ctx.renderProgramEditor = () => {};
    ctx.showModal = (title, body, buttons) => { actions = buttons; };
    ctx.timelineProgramFromEdit = (before, after) => after;
    ctx.migrateReplaceStore = (before, store) => store;
    ctx.clearSavedPlanSetupDraft = () => { cleared++; };
    ctx.importUpdateExisting();
    assert.equal(ctx.editorReturnView, 'import');
    assert.equal(cleared, 0, 'preparing an update must not clear the resumable input');
    assert.ok(actions.some(action => action.label === 'Abbrechen'));
    actions[0].action();
    assert.equal(cleared, succeeds ? 1 : 0);
  }
});
