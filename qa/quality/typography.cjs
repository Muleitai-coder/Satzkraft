// Compare the text the user sees with the semantic roles in the design source.
const { webkit } = require('@playwright/test');
const { typography } = require('../../docs/design/design-tokens.json');
const { createStaticServer } = require('../playwright/static-server.cjs');
const { reportState, openWithPersistedState } = require('../playwright/helpers/workout-fixtures.cjs');
const { newLiteralSizes } = require('./changed-type-sizes.cjs');

async function check() {
  const baseOption = process.argv.indexOf('--base');
  const base = baseOption < 0 ? 'HEAD' : process.argv[baseOption + 1];
  if (!base) throw Error('--base requires a Git revision');
  const server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  let browser;
  try {
    browser = await webkit.launch();
    const page = await browser.newPage({
      baseURL: 'http://127.0.0.1:' + server.address().port,
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      locale: 'de-DE', serviceWorkers: 'block'
    });
    page.setDefaultTimeout(5000);
    const state = reportState((data, program, store) => {
      // The archive keeps the original eight-week example for the block report and its exercise trends.
      data.programs.typografiearchiv = { ...structuredClone(program), id: 'typografiearchiv', name: 'Typografie-Archiv', archived: true };
      data.store.typografiearchiv = structuredClone(store);
      const example = store.history[0];
      const end = Date.now();
      const start = Math.max(new Date(end).setHours(0,0,0,0), end - example.dur * 1000);
      store.history = [{ ...example, start, end, dur: Math.floor((end - start) / 1000) }];
    });
    await openWithPersistedState(page, state);
    const literals = await newLiteralSizes(page, base);
    for (const finding of literals) console.log('NEUE FESTE SCHRIFTGRÖSSE ' + finding);
    await page.evaluate(() => document.fonts.ready);
    let scale = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)) / typography.basePx;
    let checks = 0, regressions = 0;
    function roleStyle(name) {
      const role = typography.roles[name];
      return [typography.families[role.family], role.sizePx * scale, role.lineHeightPx * scale, role.weight].join(' / ');
    }
    async function compare(label, locator, role, textPattern) {
      await locator.waitFor({ state: 'visible' });
      const actual = await locator.evaluate((element, pattern) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const expression = pattern && new RegExp(pattern);
        const subjects = new Set();
        const range = document.createRange();
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent.trim() || (expression && !expression.test(node.textContent))) continue;
          const parent = node.parentElement;
          if (getComputedStyle(parent).visibility !== 'visible') continue;
          let hidden = false;
          for (let ancestor = parent; ancestor; ancestor = ancestor.parentElement) {
            const style = getComputedStyle(ancestor);
            if (style.opacity === '0' || style.contentVisibility === 'hidden') { hidden = true; break; }
          }
          if (hidden) continue;
          range.selectNodeContents(node);
          if ([...range.getClientRects()].some(rect => rect.width > 0 && rect.height > 0)) subjects.add(parent);
        }
        if (!subjects.size) throw Error('Missing visible text' + (pattern ? ' matching ' + pattern : ''));
        const styles = [...subjects].map(subject => {
          const style = getComputedStyle(subject);
          const family = style.fontFamily.split(',')[0].trim().replace(/["']/g, '');
          return [family, parseFloat(style.fontSize), parseFloat(style.lineHeight), style.fontWeight].join(' / ');
        });
        return [...new Set(styles)].join(' + ');
      }, textPattern);
      checks++;
      const expected = roleStyle(role);
      if (actual === expected) return;
      regressions++;
      console.log('ABWEICHUNG ' + label + ': ' + actual + ' (Soll ' + expected + ')');
    }
    async function navigation(surface) {
      for (const name of ['Training', 'Pläne', 'Aktivität']) {
        const button = surface.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name, exact: true });
        await compare('Tab ' + name, button.locator('span'), 'navigation');
      }
    }
    const app = page.locator('#app'), plans = page.locator('#lib'), report = page.locator('#report');
    await navigation(app);
    await app.getByRole('button', { name: 'Pläne', exact: true }).click();
    await compare('Titel Pläne', plans.getByRole('heading', { name: 'Pläne', exact: true }), 'pageTitle');
    await navigation(plans);
    await plans.locator('[data-edit]').first().click();
    for (const name of ['Training', 'Wochen', 'Details']) {
      await compare('Programmeditor ' + name, plans.getByRole('tab', { name, exact: true }), 'button');
    }
    await plans.locator('#editorback').click();
    await plans.getByRole('button', { name: 'Aktivität', exact: true }).click();
    await compare('Titel Aktivität', report.getByRole('heading', { name: 'Aktivität', exact: true }), 'pageTitle');
    await navigation(report);
    for (const id of ['overview', 'workouts']) {
      await compare('Aktivitätsansicht ' + id, report.locator('#activity-view-' + id), 'button');
    }
    for (const [id,label] of [['workouts','Workouts'],['volume','Trainingsvolumen'],['sets','Sätze']]) {
      await compare('Gesamtbilanz ' + label, report.locator('#activity-lifetime-' + id + ' .activity-value'), 'compactMeasurement', '[0-9]');
    }
    await report.locator('#activity-view-workouts').click();
    const picker = report.locator('#activity-plan');
    await compare('Trainingsplan wählen', picker.locator('.choice-value'), 'input');
    await picker.click();
    await compare('Offener Planfilter, Optionsname', report.locator('#activity-plan-options .choice-option-label').first(), 'input');
    await picker.press('Escape');
    await compare('Planname in der Workoutliste', report.locator('.activity-group h3').first(), 'itemTitle');
    await compare('Wochentag und Workoutname', report.locator('.activity-workout-title').first(), 'body');
    await compare('Auswahl als PDF exportieren', report.locator('#activity-pdf'), 'button');
    await compare('Einheit der Workoutdauer', report.locator('.activity-duration .rvalsuf').first(), 'secondary');
    await report.getByRole('button', { name: 'Pläne', exact: true }).click();
    await plans.locator('#plan-section-archive').click();
    await plans.locator('[data-report-program="typografiearchiv"]').click();
    const weight = report.locator('.rmetric-weight .rval'), time = report.locator('.rmetric-time .rval');
    await compare('Gewichtszahl', weight, 'compactMeasurement', '[0-9]');
    await compare('Gewichtseinheit', weight, 'secondary', '\\bkg\\b');
    await compare('Zeitwert', time, 'compactMeasurement', '[0-9]');
    for (const unit of ['Std', 'Min']) {
      await compare('Zeiteinheit ' + unit, time, 'secondary', '\\b' + unit + '\\b');
    }
    await report.locator('#repexercises').click();
    await report.locator('[data-report-exercise]').filter({hasText:'Bankdrücken'}).first().click();
    const detail = report.locator('.report-exercise-detail');
    for (const factor of [1,2]) {
      await page.evaluate(value => { document.documentElement.style.fontSize = value * 100 + '%'; }, factor);
      scale = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)) / typography.basePx;
      await compare('Entwicklung ' + factor, detail.locator('.rexpill'), 'metadata');
      await compare('Ausgangswert ' + factor, detail.locator('.rfrom'), 'secondary');
      await compare('Aktueller Wert ' + factor, detail.locator('.rto'), 'compactMeasurement');
    }
    await report.locator('#repexercisesback').click();
    await report.locator('#repoverview').click();
    await report.locator('#repback').click();
    await plans.getByRole('button', { name: 'Einstellungen', exact: true }).click();
    await compare('Titel Einstellungen', page.locator('#modal').getByRole('heading', { name: 'Einstellungen', exact: true }), 'pageTitle');
    console.log(checks + ' Rollenvergleiche, ' + regressions + ' Rollenabweichungen. Neue feste CSS-Größen gegenüber ' + base + ': ' + literals.length + '.');
    if (regressions || literals.length) process.exitCode = 1;
  } finally {
    try { if (browser) await browser.close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
