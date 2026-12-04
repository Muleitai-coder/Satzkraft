const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const navigationSource = fs.readFileSync(path.join(__dirname, '../src/app/app-navigation.js'), 'utf8');
const librarySource = fs.readFileSync(path.join(__dirname, '../src/app/library-view.js'), 'utf8');
const personalDraftGuardSource = librarySource.slice(librarySource.indexOf('function syncPersonalExerciseForm()'), librarySource.indexOf('function leavePersonalExerciseForm()'));
const closeLibrarySource = librarySource.slice(librarySource.indexOf('function closeLib(force)'), librarySource.indexOf('\ndocument.getElementById("lib").addEventListener("input"'));

function harness() {
  const surfaces = Object.fromEntries(['app', 'lib', 'report', 'protocol', 'modal', 'windowNotice', 'wucd'].map(id => {
    const classes = new Set();
    return [id, { hidden: true, style: {}, addEventListener() {}, classList: {
      add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value)
    } }];
  }));
  const calls = [];
  let finishLoad;
  const loading = new Promise(resolve => { finishLoad = resolve; });
  const context = {
    document: { getElementById: id => surfaces[id], contains: () => true },
    S: { active: 'plan', workout: { running: true, start: 1234 }, logs: { squat: { sets: [{ weight: 40, reps: 8 }] } }, timeDrafts: { hold: '30' } },
    EXERCISE_LIBRARY: [], backupRestorePending: false,
    personalDraft: null, personalFormSourceId: null, exerciseLibraryView: '', libReturnFocus: null,
    pendingProgramImport: null, importIssue: null, editorDirty: false,
    editorHasUnsavedChanges: () => context.editorDirty,
    confirmEditorExit: mode => calls.push(['editor-confirm', mode]),
    showSettings: () => { calls.push(["settings"]); surfaces.modal.style.display = "flex"; },
    showModal: (title, message, actions) => { calls.push(['modal', title, actions]); surfaces.modal.style.display = 'flex'; },
    rememberPlanSetup() {}, flushPlanSetupDraft() {}, resetProgramEditorState() {},
    updateSurfaceIsolation() {}, unlockSurfaceScroll() {},
    openLib: () => { calls.push(['open-lib']); surfaces.lib.classList.add('open'); },
    closeReport: () => { calls.push(['close-report']); surfaces.report.classList.remove('open'); },
    closeProtocol: () => { calls.push(['close-protocol']); surfaces.protocol.classList.remove('open'); },
    openReport: () => { calls.push(['open-report']); surfaces.report.classList.add('open'); },
    loadExerciseLibrary: () => loading,
    icon: name => name
  };
  vm.createContext(context);
  vm.runInContext(personalDraftGuardSource, context);
  vm.runInContext(closeLibrarySource, context);
  vm.runInContext(navigationSource, context);
  return { context, surfaces, calls, finishLoad };
}

test('switching app sections preserves running workout, entered sets and time drafts', async () => {
  const { context, surfaces } = harness();
  const before = JSON.stringify(context.S);
  assert.equal(await context.navigateAppSection('plans'), true);
  assert.equal(surfaces.lib.classList.contains('open'), true);
  assert.equal(await context.navigateAppSection('progress'), true);
  assert.equal(surfaces.lib.classList.contains('open'), false);
  assert.equal(surfaces.report.classList.contains('open'), true);
  assert.equal(await context.navigateAppSection('start'), true);
  assert.equal(surfaces.report.classList.contains('open'), false);
  assert.equal(JSON.stringify(context.S), before);
});

test('navigation respects existing personal-exercise and program-editor draft guards', async () => {
  for (const kind of ['personal', 'editor']) {
    const { context, surfaces, calls } = harness();
    surfaces.lib.classList.add('open');
    if (kind === 'personal') {
      context.personalInitialJSON = JSON.stringify({ name: '' });
      context.personalDraft = { name: 'Mein Entwurf' };
    } else context.editorDirty = true;
    assert.equal(await context.navigateAppSection('progress'), false);
    assert.equal(surfaces.lib.classList.contains('open'), true);
    assert.equal(surfaces.report.classList.contains('open'), false);
    assert.equal(calls[0][0], kind === 'personal' ? 'modal' : 'editor-confirm');
  }
});

test('a later tab selection cancels a pending report load', async () => {
  for (const destination of ['start', 'plans']) {
    const { context, surfaces, finishLoad } = harness();
    context.EXERCISE_LIBRARY = null;
    const pending = context.navigateAppSection('progress');
    await context.navigateAppSection(destination);
    finishLoad([]);
    assert.equal(await pending, false);
    assert.equal(surfaces.report.classList.contains('open'), false);
  }
});

test('a modal opened during loading prevents a report from taking focus', async () => {
  const { context, surfaces, finishLoad } = harness();
  context.EXERCISE_LIBRARY = null;
  const pending = context.navigateAppSection('progress');
  surfaces.modal.style.display = 'flex';
  finishLoad([]);
  assert.equal(await pending, false);
  assert.equal(surfaces.report.classList.contains('open'), false);
});

test('an editor opened through an existing library entry point cancels a pending report', async () => {
  const { context, surfaces, finishLoad } = harness();
  context.EXERCISE_LIBRARY = null;
  const pending = context.navigateAppSection('progress');
  context.openLib();
  context.editorDirty = true;
  finishLoad([]);
  assert.equal(await pending, false);
  assert.equal(surfaces.report.classList.contains('open'), false);
  assert.equal(surfaces.lib.classList.contains('open'), true);
});

test('starting a workout during report loading keeps the training screen in front', async () => {
  const { context, surfaces, finishLoad } = harness();
  context.S.workout = null;
  context.EXERCISE_LIBRARY = null;
  const pending = context.navigateAppSection('progress');
  const workout = { running: true, start: 5678 };
  context.S.workout = workout;
  finishLoad([]);
  assert.equal(await pending, false);
  assert.equal(surfaces.report.classList.contains('open'), false);
  assert.equal(context.S.workout, workout);
});

test('navigation does not bypass modal, second-window, warm-up or backup protections', async () => {
  for (const guard of ['modal', 'windowNotice', 'wucd', 'backupRestorePending']) {
    const { context, surfaces, calls } = harness();
    if (guard === 'modal') surfaces.modal.style.display = 'flex';
    if (guard === 'windowNotice') surfaces.windowNotice.hidden = false;
    if (guard === 'wucd') surfaces.wucd.classList.add('open');
    if (guard === 'backupRestorePending') context.backupRestorePending = true;
    assert.equal(await context.navigateAppSection('plans'), false);
    assert.deepEqual(calls, []);
  }
});

 test('shared settings entry leaves the underlying section mounted and cancels late progress opens', async () => {
  const { context, surfaces, calls, finishLoad } = harness();
  context.EXERCISE_LIBRARY = null;
  const pending = context.navigateAppSection('progress');
  context.handleAppSectionClick({ target: { closest: selector => selector.includes('data-app-settings') ? {} : null }, preventDefault() {} });
  assert.equal(calls.at(-1)[0], 'settings');
  surfaces.modal.style.display = 'none';
  finishLoad([]);
  assert.equal(await pending, false);
  assert.equal(surfaces.report.classList.contains('open'), false);
  surfaces.lib.classList.add('open');
  context.handleAppSectionClick({ target: { closest: selector => selector.includes('data-app-settings') ? {} : null }, preventDefault() {} });
  assert.equal(surfaces.lib.classList.contains('open'), true);
});
