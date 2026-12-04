const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const privacy = fs.readFileSync(path.join(__dirname, '../src/app/privacy-settings.js'), 'utf8');
const dialogs = fs.readFileSync(path.join(__dirname, '../src/app/dialogs.js'), 'utf8');
function between(source, start, end) { return source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start))); }

function harness(originSection = 'app') {
  const calls = [], handlers = {}, classes = new Set();
  let locked = originSection !== 'app';
  const origin = { focus() { context.document.activeElement = origin; calls.push('focus-origin'); } };
  function button(dataset, text = '') {
    return { dataset, textContent: text, getBoundingClientRect: () => ({ width: 44, height: 44 }),
      focus() { context.document.activeElement = this; },
      click() { handlers.click({ target: { closest: () => this } }); }
    };
  }
  const modal = { style: {}, innerHTML: '', scrollTop: 0, inert: false,
    classList: { add: x => classes.add(x), remove: x => classes.delete(x), contains: x => classes.has(x), toggle(x, enabled) { enabled ? classes.add(x) : classes.delete(x); } },
    addEventListener(type, handler) { handlers[type] = handler; },
    querySelector(selector) {
      if (selector === '.settings-page') return this.innerHTML.includes('class="settings-page"') ? {} : null;
      const back = this.innerHTML.match(/data-settings-back="([^"]+)"/);
      if (selector === '[data-settings-back]') return back ? button({ settingsBack: back[1] }, 'Zurück') : null;
      return null;
    },
    querySelectorAll() { return []; },
    focus() { context.document.activeElement = this; }
  };
  const surfaces = Object.fromEntries(['app', 'bar', 'report', 'protocol', 'lib', 'wucd', 'windowNotice'].map(id => [id, {
    hidden: true, inert: false, classList: { contains: x => x === 'open' && id === originSection }
  }]));
  surfaces.modal = modal;
  const context = {
    document: { activeElement: origin, getElementById: id => surfaces[id], contains: () => true,
      querySelector: selector => modal.querySelector(selector.replace('#modal ', '')),
      querySelectorAll: () => Array.from(modal.innerHTML.matchAll(/<button[^>]*data-mi="(\d+)"[^>]*>(.*?)<\/button>/g), m => button({ mi: m[1] }, m[2]))
    },
    setTimeout: fn => fn(), getComputedStyle: () => ({ visibility: 'visible', display: 'block' }),
    lockSurfaceScroll() { if (locked) return false; locked = true; return true; },
    unlockSurfaceScroll() { locked = false; calls.push('unlock'); },
    esc: text => String(text), icon: () => '', currentTheme: () => context.theme,
    theme: 'dark', applyTheme: value => { context.theme = value; },
    programWriteLocked: () => context.workoutLocked, workoutLocked: false,
    backupStatusText: () => 'Noch kein Backup', APP_VERSION: '0.40.0',
    versionHistoryHtml: () => '<div class="versionhistory">Vorhandene Historie</div>',
    downloadFullBackup() { calls.push('backup'); return context.backupOk; }, backupOk: true,
    renderView() { throw new Error('Settings must not rerender workout'); },
    renderLib() { throw new Error('Settings must not rerender plans'); },
    clearLocalAppData() { calls.push('delete'); return true; },
    navigateAppSection: async () => true, renderFirstRunGuide() {},
    S: { workout: { running: true, start: 1234 }, logs: { squat: [8, 8] }, timeDrafts: { hold: '40' } }
  };
  vm.createContext(context);
  context.attr = context.attr || (value => String(value));
  vm.runInContext(fs.readFileSync(new URL('../src/app/page-layout.js', `file://${__filename}`), 'utf8'), context);
  vm.runInContext(dialogs.slice(0, dialogs.indexOf('var VERSION_HISTORY=')), context);
  vm.runInContext(between(privacy, 'function confirmClearAllLocalData()', 'function showExerciseMenu'), context);
  vm.runInContext(between(dialogs, 'function showVersionInfo()', 'var reorderDrag='), context);
  return { context, modal, origin, surfaces, calls, isLocked: () => locked,
    click: dataset => button(dataset).click() };
}

test('settings, about and version back paths preserve origin, workout and scroll lock', () => {
  for (const originSection of ['app', 'lib', 'report']) {
    const h = harness(originSection), before = JSON.stringify(h.context.S);
    h.context.showSettings();
    assert.equal(h.modal.classList.contains('settings-surface'), true);
    assert.equal(h.surfaces[originSection].inert, true);
    h.click({ settingsPage: 'about' });
    h.click({ settingsPage: 'versions' });
    assert.match(h.modal.innerHTML, /Vorhandene Historie/);
    h.context.modalDismissButton().click();
    assert.equal(h.context.settingsPage, 'about');
    h.context.modalDismissButton().click();
    assert.equal(h.context.settingsPage, 'main');
    h.context.modalDismissButton().click();
    assert.equal(h.modal.style.display, 'none');
    assert.equal(h.modal.classList.contains('settings-surface'), false);
    assert.equal(h.context.document.activeElement, h.origin);
    assert.equal(h.isLocked(), originSection !== 'app');
    assert.equal(JSON.stringify(h.context.S), before);
  }
});

test('theme and backup do not rerender or reset the underlying view', () => {
  const h = harness('lib');
  h.context.showSettings();
  h.click({ settheme: 'light' });
  assert.equal(h.context.theme, 'light');
  h.click({ settingsBackup: '1' });
  assert.equal(h.calls.filter(x => x === 'backup').length, 1);
  assert.equal(h.context.modalReturnFocus, h.origin);
  assert.equal(h.modal.classList.contains('settings-surface'), true);
});

test('a failed backup returns from a normal dialog to settings without losing origin', () => {
  const h = harness('report');
  h.context.showSettings();
  h.context.backupOk = false;
  h.click({ settingsBackup: '1' });
  assert.equal(h.modal.classList.contains('settings-surface'), false);
  h.click({ mi: '0' });
  assert.equal(h.modal.classList.contains('settings-surface'), true);
  h.click({ settingsBack: 'origin' });
  assert.equal(h.context.document.activeElement, h.origin);
});

test('canceling data deletion returns to settings and does not delete data', () => {
  const h = harness();
  h.context.showSettings();
  h.click({ settingsClearAll: '1' });
  assert.equal(h.modal.classList.contains('settings-surface'), false);
  h.context.modalDismissButton().click();
  assert.equal(h.context.settingsPage, 'main');
  assert.equal(h.modal.classList.contains('settings-surface'), true);
  assert.equal(h.calls.includes('delete'), false);
  h.click({ settingsBack: 'origin' });
  assert.equal(h.context.document.activeElement, h.origin);
});

test('backup restore remains unavailable while a workout locks program changes', async () => {
  const h = harness();
  h.context.workoutLocked = true;
  h.context.showSettings();
  assert.match(h.modal.innerHTML, /data-settings-restore="1" disabled/);
  h.context.navigateAppSection = () => { throw new Error('Locked restore navigated'); };
  h.context.openSettingsAction('restore');
  assert.equal(h.modal.style.display, 'flex');
});


test('restore chooses a file in settings without navigating or changing workout state', () => {
  const h = harness('report'), before = JSON.stringify(h.context.S);
  h.surfaces.backupfile = { value: 'previous.json', click() { h.calls.push('choose-backup'); } };
  h.context.navigateAppSection = () => { throw new Error('Restore must stay in settings'); };
  h.context.showSettings();
  h.click({ settingsRestore: '1' });
  assert.equal(h.calls.includes('choose-backup'), true);
  assert.equal(h.surfaces.backupfile.value, '');
  assert.equal(h.modal.classList.contains('settings-surface'), true);
  assert.equal(JSON.stringify(h.context.S), before);
});

test('oversized backup is rejected before reading and returns to settings', () => {
  const h = harness();
  h.context.backupFileTooLarge = size => size > 20000000;
  h.context.FileReader = function() { throw new Error('Oversized file must not be read'); };
  h.context.showSettings();
  h.context.readSettingsBackupFile({ files: [{ size: 20000001 }], value: 'large.json' });
  assert.match(h.modal.innerHTML, /größer als 20 MB/);
  h.click({ mi: '0' });
  assert.equal(h.modal.classList.contains('settings-surface'), true);
});
