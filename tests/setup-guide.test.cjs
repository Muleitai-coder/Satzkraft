const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(new URL('../src/app/setup-guide.js', `file://${__filename}`), 'utf8');

function harness() {
  const storage = new Map(), timers = new Map(), shown = [], surfaces = {}, modals = [];
  let blocked = false, failWrites = false, nextTimer = 0;
  const context = {
    externalAiWish: '', externalAiMode: 'transfer', importInputText: '', importSourceName: '',
    pendingProgramImport: null, importIssue: null, resumedPendingWorkoutSwaps: false,
    loadIssueText: '', backupRestorePending: false, personalDraft: null,
    S: { active: 'default', workout: null }, localWriterDirty: false, storageErrorShown: false,
    localWriteBlocked: () => blocked, programWriteLocked: () => !!context.S.workout,
    active: () => !!context.S.workout, editorHasUnsavedChanges: () => false,
    hasExistingTrainingData: () => !!context.S.workout,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => { if (failWrites) throw Error('disk full'); storage.set(key, value); },
      removeItem: key => { if (failWrites) throw Error('disk full'); storage.delete(key); }
    },
    setTimeout: fn => { timers.set(++nextTimer, fn); return nextTimer; },
    clearTimeout: id => timers.delete(id),
    document: { addEventListener() {}, getElementById: id => surfaces[id] ||= { innerHTML: '', textContent: '', style: { display: 'none' }, children: [], classList: { contains: () => false, remove() {} } } },
    window: { addEventListener() {} },
    esc: value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), icon: () => '',
    focusSurface() {}, showProgramWriteLocked() { shown.push('locked'); },
    openLib: () => shown.push('library'), closeLib: () => shown.push('close-library'),
    renderImportEntry: () => { shown.push('import'); context.rememberPlanSetup('import'); },
    renderExternalAiCreate: () => { shown.push('text'); context.rememberPlanSetup('ai-text'); },
    closeProtocol() {}, closeReport() {}, unlockSurfaceScroll() {}, renderView() {}, renderBar() {}, updateSurfaceIsolation() {},
    startWorkout: () => assert.fail('The setup flow must never start training'),
    showModal: (title, body, actions) => modals.push({ title, body, actions }),
    externalAiPrompt: text => `Prompt: ${text}`, copyText: () => Promise.resolve(false)
  };
  vm.createContext(context); vm.runInContext(source, context);
  return { context, storage, shown, modals, surfaces, block: () => { blocked = true; }, fail: () => { failWrites = true; }, recover: () => { failWrites = false; } };
}

test('persists both AI-mode drafts and the pasted answer before leaving for another app', () => {
  const h = harness(), c = h.context;
  c.externalAiWish = 'Montag: Kniebeugen 3 × 8'; c.rememberPlanSetup('ai-text');
  c.chooseExternalAiMode('create');
  c.externalAiWish = 'Zwei Tage mit Kurzhanteln'; c.rememberPlanSetup('ai-text');
  c.importEntryFromAi = true; c.importInputText = '{"name":"Antwort"}'; c.importSourceName = 'antwort.json'; c.rememberPlanSetup('import');
  assert.equal(c.flushPlanSetupDraft(), true);
  const fresh = harness(); fresh.storage.set(c.PLAN_SETUP_KEY, h.storage.get(c.PLAN_SETUP_KEY));
  fresh.context.restorePlanSetupDraft();
  assert.equal(fresh.context.externalAiMode, 'create');
  assert.equal(fresh.context.externalAiWish, 'Zwei Tage mit Kurzhanteln');
  assert.equal(fresh.context.planSetupDrafts.transfer, 'Montag: Kniebeugen 3 × 8');
  assert.equal(fresh.context.importInputText, '{"name":"Antwort"}');
  assert.equal(fresh.context.importSourceName, 'antwort.json');
  assert.equal(fresh.context.maybeResumePlanSetup(), true);
  assert.deepEqual(fresh.shown, ['library', 'import']);
  assert.equal(c.importEntryFromAi, true, 'return to the AI step survives restoration');
  c.importEntryFromAi = false; c.rememberPlanSetup('import'); c.flushPlanSetupDraft();
  c.importEntryFromAi = true; c.restorePlanSetupDraft();
  assert.equal(c.importEntryFromAi, false, 'direct import must not jump to a previous AI draft');
});

test('retains an unsaved setup draft on storage failure and can save it after recovery', () => {
  const h = harness(), c = h.context;
  c.externalAiWish = 'Mein noch nicht gesicherter Plan'; c.rememberPlanSetup('ai-text'); h.fail();
  assert.equal(c.flushPlanSetupDraft(), false);
  assert.equal(c.planSetupDirty, true); assert.equal(c.planSetupSaveFailed, true);
  assert.match(h.surfaces['setup-save-status'].textContent, /Kopiere ihn/);
  assert.equal(c.externalAiWish, 'Mein noch nicht gesicherter Plan');
  h.recover(); assert.equal(c.flushPlanSetupDraft(), true); assert.equal(c.planSetupDirty, false);
  assert.match(h.storage.get(c.PLAN_SETUP_KEY), /Mein noch nicht gesicherter Plan/);
});

test('does not open startup guides over training, an import, recovery or a protected writer', () => {
  const guards = [c => { c.S.workout = { running: true }; }, c => { c.pendingProgramImport = {}; },
    c => { c.importIssue = {}; }, c => { c.loadIssueText = 'recovery'; }, c => { c.resumedPendingWorkoutSwaps = true; }];
  for (const guard of guards) {
    const h = harness(); h.context.planSetupView = 'import'; guard(h.context);
    assert.equal(h.context.maybeResumePlanSetup(), false); assert.equal(h.context.maybeShowFirstRunGuide(), false);
    assert.deepEqual(h.shown, []);
  }
  const blocked = harness(); blocked.context.planSetupView = 'import'; blocked.block();
  assert.equal(blocked.context.maybeResumePlanSetup(), false); assert.equal(blocked.context.maybeShowFirstRunGuide(), false);
});

test('an active native training shortcut keeps the workout unchanged and does not show onboarding', () => {
  const h = harness(); h.context.S.workout = { running: true, startedAt: 123, accrued: 17 };
  const before = JSON.stringify(h.context.S);
  assert.equal(h.context.openTrainingFromNative(), true);
  assert.equal(JSON.stringify(h.context.S), before);
  assert.deepEqual(h.shown, []);
});

test('a native shortcut protects an unsaved editor draft even before first-run completion', () => {
  const h = harness(); h.context.editorHasUnsavedChanges = () => true;
  assert.equal(h.context.openTrainingFromNative(), false);
  assert.deepEqual(h.shown, []);
  assert.equal(h.modals[0].title, 'Dein Entwurf ist noch offen');
});

test('a personal exercise blocks window replacement and the training shortcut only after an edit', () => {
  const h=harness(), c=h.context;
  h.storage.set(c.FIRST_RUN_KEY,'1');
  const library=fs.readFileSync(new URL('../src/app/library-view.js', `file://${__filename}`),'utf8');
  const windows=fs.readFileSync(new URL('../src/app/window-coordination.js', `file://${__filename}`),'utf8');
  vm.runInContext(library.slice(library.indexOf('function syncPersonalExerciseForm'),library.indexOf('function leavePersonalExerciseForm')),c);
  vm.runInContext(windows.slice(windows.indexOf('function localWindowHasDraft'),windows.indexOf('function renderLocalWindowNotice')),c);
  c.personalDraft={id:'fixture',name:'Kniebeuge',type:'weight',weightConvention:'unspecified',equipment:'',technique:'',perSide:false};
  for(const [field,value] of Object.entries(c.personalDraft)){
    if(field!=='id')h.surfaces['personal-'+field]=field==='perSide'?{checked:value}:{value};
  }
  c.personalInitialJSON=JSON.stringify(c.personalDraft);
  assert.equal(c.localWindowHasDraft(),false);
  assert.equal(c.openTrainingFromNative(),true);
  h.surfaces['personal-name'].value='Kniebeuge mit Hantel';
  assert.equal(c.localWindowHasDraft(),true);
  assert.equal(c.openTrainingFromNative(),false);
  assert.equal(h.modals.at(-1).title,'Dein Entwurf ist noch offen');
  h.surfaces['personal-name'].value='Kniebeuge';
  assert.equal(c.localWindowHasDraft(),false);
});

test('the writer coordinator treats a failed setup save as an unsaved local draft', () => {
  const h = harness(), c = h.context;
  const coordinator = fs.readFileSync(new URL('../src/app/window-coordination.js', `file://${__filename}`), 'utf8');
  vm.runInContext(coordinator.slice(coordinator.indexOf('function localWindowHasDraft'), coordinator.indexOf('function renderLocalWindowNotice')), c);
  c.externalAiWish = 'Diesen Text darf ein Reload nicht still verlieren'; c.rememberPlanSetup('ai-text'); h.fail();
  c.flushPlanSetupDraft();
  assert.equal(c.localWindowHasDraft(), true);
});

test('clipboard failure offers the complete escaped prompt without clearing the draft', async () => {
  const h = harness(); h.context.externalAiWish = 'Plan <Training>'; h.context.rememberPlanSetup('ai-copy');
  h.context.copySetupPrompt(); await Promise.resolve();
  assert.equal(h.modals[0].title, 'Text selbst kopieren');
  assert.match(h.modals[0].body, /Prompt: Plan &lt;Training&gt;/);
  assert.equal(h.context.externalAiWish, 'Plan <Training>');
});

test('writer reacquisition restores another window’s latest draft, including a removed or unreadable draft', async () => {
  for (const replacement of ['newer', 'removed', 'unreadable']) {
    const h = harness(), c = h.context;
    c.externalAiWish = 'Alter Entwurf aus Fenster A'; c.rememberPlanSetup('ai-text'); c.flushPlanSetupDraft();
    if (replacement === 'newer') h.storage.set(c.PLAN_SETUP_KEY, JSON.stringify({
      version: 1, view: 'import', mode: 'create', drafts: { transfer: '', create: 'Neuer Entwurf aus Fenster B' }, input: '{"name":"Neuer Plan"}', sourceName: 'neu.json'
    }));
    else if (replacement === 'removed') h.storage.delete(c.PLAN_SETUP_KEY);
    else h.storage.set(c.PLAN_SETUP_KEY, '{unreadable');
    const beforeTraining = JSON.stringify(c.S);
    Object.assign(c, {
      localWriterInitialized: true, localWriterRequest: 0, localWriterCompletion: Promise.resolve(),
      localWriterDraftSecured: false, RESET_GENERATION_KEY: 'generation',
      releaseLocalWriter() {}, renderLocalWindowNotice() {},
      navigator: { locks: { request: (_name, _options, callback) => callback({}) } },
      load: () => c.S, resetRestState() {}, clearRestFocus() {}, resetProgramEditorState() {},
      blockLocalWriter: reason => assert.fail(`Writer reacquisition unexpectedly failed: ${reason}`),
      initializeWritableApp: () => assert.fail('Reacquiring an existing window must not reinitialize startup guides')
    });
    const coordinator = fs.readFileSync(new URL('../src/app/window-coordination.js', `file://${__filename}`), 'utf8');
    vm.runInContext(coordinator.slice(coordinator.indexOf('function localWindowHasDraft'), coordinator.indexOf('function renderLocalWindowNotice')), c);
    vm.runInContext(coordinator.slice(coordinator.indexOf('function requestLocalWriter'), coordinator.indexOf('function replaceRecoveredState')), c);
    c.requestLocalWriter(); await new Promise(setImmediate);
    assert.equal(c.localWriterState, 'owner');
    assert.equal(c.externalAiWish, replacement === 'newer' ? 'Neuer Entwurf aus Fenster B' : '');
    assert.equal(c.importInputText, replacement === 'newer' ? '{"name":"Neuer Plan"}' : '');
    assert.equal(c.planSetupDirty, false);
    assert.equal(JSON.stringify(c.S), beforeTraining);
    assert.deepEqual(h.shown, []);
  }
});
