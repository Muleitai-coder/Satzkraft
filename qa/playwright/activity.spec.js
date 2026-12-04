const fs = require('node:fs/promises');
const { test, expect } = require('@playwright/test');
const { clone, compactWorkoutState, openWithPersistedState } = require('./helpers/workout-fixtures.cjs');

test('Fußleiste bleibt beim Wechseln und Scrollen auf derselben Höhe', async ({page}) => {
  await page.setViewportSize({width:390,height:650});
  const state=compactWorkoutState(2);
  const program=state.programs[state.active];
  for(let i=1;i<=5;i++){
    const id='plan-'+i;
    state.programs[id]={...clone(program),id,name:'Trainingsplan '+i};
    state.store[id]=clone(state.store[state.active]);
  }
  const end=Date.now();
  state.store[state.active].history.push({week:1,day:program.days[0].key,complete:true,start:end-1800000,end,dur:1800});
  await openWithPersistedState(page,state);
  await page.evaluate(()=>{
    for(const style of document.querySelectorAll('style')) {
      style.textContent=style.textContent.replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g,'34px');
    }
  });
  // The installed iPhone app may give an overlay less space than the root viewport.
  await page.addStyleTag({content:'#lib,#report{bottom:62px}'});
  const nav=page.getByRole('navigation',{name:'Hauptnavigation'});
  const original=await nav.elementHandle();
  const icons=nav.locator('.ico');
  await expect(icons).toHaveCount(3);
  const reference=await nav.boundingBox();
  const iconPositions=()=>icons.evaluateAll(items=>items.map(icon=>icon.getBoundingClientRect().toJSON()));
  const referenceIcons=await iconPositions();
  expect(reference.y+reference.height).toBe(650);
  await expect(nav).toHaveCSS('padding-bottom','34px');
  async function checkFooter(current){
    await expect(nav.getByRole('button',{name:current})).toHaveAttribute('aria-current','page');
    expect(await nav.evaluate((node,initial)=>node===initial,original)).toBe(true);
    expect(await nav.boundingBox()).toEqual(reference);
    expect(await iconPositions()).toEqual(referenceIcons);
  }
  async function checkScroll(id,current){
    const pane=page.locator('#'+id);
    expect(await pane.evaluate(el=>el.getBoundingClientRect().bottom)).toBe(588);
    await checkFooter(current);
    await pane.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    expect(await pane.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
    await checkFooter(current);
  }
  await checkFooter('Training');
  await nav.getByRole('button',{name:'Pläne'}).click();
  await checkScroll('lib','Pläne');
  const plans=page.locator('#lib');
  await plans.getByRole('button',{name:'Ansehen',exact:true}).first().click();
  await expect(plans.locator('#planoverviewback')).toBeVisible();
  await expect(page.locator('#appnav')).toBeHidden();
  await plans.locator('#planoverviewback').click();
  await checkFooter('Pläne');
  await nav.getByRole('button',{name:'Aktivität'}).click();
  const report=page.locator('#report');
  await expect(report).toHaveRole('main');
  await expect(report).not.toHaveAttribute('aria-modal','true');
  await report.getByRole('button',{name:'Einstellungen',exact:true}).click();
  await expect(page.locator('#modal')).toBeVisible();
  await expect(page.locator('#appnav')).toBeHidden();
  await page.locator('#modal [data-settings-back]').click();
  await checkFooter('Aktivität');
  await report.getByRole('button',{name:'Workouts',exact:true}).click();
  await checkScroll('report','Aktivität');
  await nav.getByRole('button',{name:'Training'}).click();
  await checkFooter('Training');
});

test('Workout-Aktivität behält die Gesamtbilanz und exportiert genau den gewählten Verlauf', async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date('2026-03-19T12:00:00Z'));
  const state = compactWorkoutState(), current = state.active;
  const program = state.programs[current], store = state.store[current];
  program.name = 'Aktueller Kraftplan';
  program.weeks.push({ ...clone(program.weeks[1]), n: 3 });
  state.programs.alt = { ...clone(program), id: 'alt', name: 'Kraftplan vor dem Wechsel', archived: true };
  state.store.alt = clone(store);
  function seed(target, week, date, weight) {
    const day = program.days[0], position = day.ex[0], start = Date.parse(date);
    target.history.push({ start, end: start + 31000, dur: 31, week, day: day.key, complete: true });
    target.logs[week + '|' + day.key + '|' + position.id] = { sets: [{ reps: '7', weight: String(weight) }] };
  }
  seed(store, 1, '2026-03-17T11:00:00Z', 40);
  seed(store, 2, '2026-03-18T11:00:00Z', 41);
  seed(store, 3, '2026-03-19T11:00:00Z', 42);
  seed(state.store.alt, 1, '2025-12-29T11:00:00Z', 30);
  await openWithPersistedState(page, state);
  await page.getByRole('navigation',{name:'Hauptnavigation'}).getByRole('button',{name:'Aktivität'}).click();

  // Capture the data passed to the actual renderer so plan, date and set assertions
  // exercise the same button and PDF that a user saves.
  await page.evaluate(() => {
    const renderPdf = window.createActivityProtocolPdf;
    window.createActivityProtocolPdf = function (Pdf, font, payload, palette) {
      window.fixturePdfSelection = structuredClone(payload);
      return renderPdf(Pdf, font, payload, palette);
    };
    Object.defineProperty(navigator, 'canShare', {value: () => false, configurable: true});
  });
  const rows = page.locator('.activity-workout');
  const groups = page.locator('.activity-group h3');
  const comparison = page.locator('#activity-compare');
  const views = page.locator('.activity-views');
  const overview = views.getByRole('button', { name: 'Übersicht', exact: true });
  const workouts = views.getByRole('button', { name: 'Workouts', exact: true });
  async function expectLifetime() {
    await expect(page.locator('#activity-lifetime-workouts .activity-value')).toHaveText('4');
    await expect(page.locator('#activity-lifetime-sets .activity-value')).toHaveText('4');
    await expect(page.locator('#activity-lifetime-volume .activity-value')).toHaveText('1.071');
  }
  async function chooseBlock(id, block) {
    const trigger = page.locator('#' + id);
    await trigger.click();
    const list = page.locator('#' + id + '-options');
    const option = list.getByRole('option', {name:state.programs[block].name, exact:true});
    await option.click();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded','false');
    await expect(trigger.locator('.choice-value')).toHaveText(state.programs[block].name);
  }
  const pdf = page.locator('#activity-pdf');
  const header = page.locator('#report .page-head');
  const headerPdf = header.getByRole('button', { name: 'Ausgewählte Workouts als PDF exportieren', exact: true });
  async function downloadPdfSelection(trigger) {
    await trigger.click();
    const modal = page.locator('#modal');
    await expect(modal.locator('#modaltitle')).toHaveText('PDF bereit');
    const event = page.waitForEvent('download');
    await modal.getByRole('button', { name: 'PDF sichern' }).click();
    const download = await event, file = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(file);
    expect((await fs.readFile(file)).subarray(0, 5).toString()).toBe('%PDF-');
    await expect(trigger).toBeFocused();
    return { file, name: download.suggestedFilename(), data: await page.evaluate(() => window.fixturePdfSelection) };
  }

  await expect(views.getByRole('button')).toHaveCount(2);
  await expect(views.locator('svg, img')).toHaveCount(0);
  for (const button of [overview, workouts]) {
    expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await expect(overview).toHaveAttribute('aria-pressed', 'true');
  await expect(workouts).toHaveAttribute('aria-pressed', 'false');
  await expectLifetime();
  await expect(page.getByRole('heading', { name: 'Heute', exact: true })).toBeVisible();
  await expect(page.locator('.activity-today')).toBeVisible();
  await expect(page.locator('#activity-plan')).toBeHidden();
  await expect(headerPdf).toHaveCount(0);
  const health = page.locator('.activity-health');
  await expect(health.locator('figure')).toBeHidden();
  await health.locator('summary').click();
  await expect(health.locator('.activity-axis > span')).toHaveCount(7);
  await expect(health.locator('figure')).toContainText('Noch keine Schrittdaten');
  await health.getByRole('button', { name: 'Aktivitätskalorien' }).click();
  await expect(health.locator('figure')).toContainText('Noch keine Daten zu Aktivitätskalorien');

  await workouts.press('Enter');
  await expect(workouts).toBeFocused();
  await expect(workouts).toHaveAttribute('aria-pressed', 'true');
  await expect(overview).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#activity-total-title')).toBeHidden();
  await expect(page.locator('.activity-today')).toBeHidden();
  await expect(page.locator('.activity-calendar')).toContainText('2026');
  await expect(page.getByText('2026 · 3 Workouts', { exact: true })).toBeHidden();
  await expect(groups).toHaveText(['Aktueller Kraftplan']);
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(2)).toBeVisible();
  await expect(rows.first()).toContainText('31 Sek');
  await expect(page.locator('#activity-next')).toBeDisabled();

  const exportBounds = await headerPdf.boundingBox();
  const settingsBounds = await header.getByRole('button', { name: 'Einstellungen' }).boundingBox();
  expect(exportBounds.width).toBeGreaterThanOrEqual(44);
  expect(exportBounds.height).toBeGreaterThanOrEqual(44);
  expect(exportBounds.x + exportBounds.width).toBeLessThanOrEqual(settingsBounds.x);
  await expect(headerPdf.locator('svg')).toBeVisible();
  await page.locator('#period-month').click();
  await page.locator('#activity-prev').click();
  await expect(rows).toHaveCount(0);
  await expect(headerPdf).toBeDisabled();
  await expect(pdf).toBeDisabled();
  await page.locator('#period-year').click();

  await page.locator('#activity-prev').click();
  await expect(page.locator('.activity-calendar')).toContainText('2025');
  await expect(page.locator('#activity-prev')).toBeDisabled();
  await expect(rows).toHaveCount(1);
  await overview.click();
  await expectLifetime();
  await workouts.click();
  await expect(groups).toHaveText(['Kraftplan vor dem Wechsel']);
  await expect(rows).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Protokoll als PDF exportieren' })).toBeVisible();
  await expect(page.getByRole('button', { name: /JSON.*exportieren/ })).toHaveCount(0);
  const {name, data: year} = await downloadPdfSelection(headerPdf);
  expect(name).toMatch(/2025-01-01_2025-12-31\.pdf$/);
  expect(year.scope).toMatchObject({ type: 'year', startDate: '2025-01-01', endDate: '2025-12-31', blockIds: ['alt'] });
  expect(year.workouts.map(w => w.date)).toEqual(['2025-12-29']);

  await page.locator('#period-allRecorded').click();
  await expect(rows).toHaveCount(4);
  await expect(comparison).toBeHidden();
  await chooseBlock('activity-plan', 'alt');
  await expect(page.getByRole('button', { name: 'Gesamten Planblock ansehen' })).toBeHidden();
  await expect(rows).toHaveCount(1);
  await overview.click();
  await expectLifetime();
  await workouts.click();
  await expect(page.locator('#activity-plan .choice-value')).toHaveText('Kraftplan vor dem Wechsel');
  await expect(page.locator('#period-allRecorded')).toHaveAttribute('aria-pressed', 'true');
  await chooseBlock('activity-compare', current);
  await expect(groups).toHaveText(['Aktueller Kraftplan', 'Kraftplan vor dem Wechsel']);
  await expect(rows).toHaveCount(4);
  await expect(rows.last()).toBeVisible();
  const { data, file, name: comparisonName } = await downloadPdfSelection(pdf);
  expect(comparisonName).toMatch(/2025-12-29_2026-03-19\.pdf$/);
  expect(data.format).toBe('satzkraft.activity');
  expect(data.schemaVersion).toBe(1);
  expect(data.scope.type).toBe('planComparison');
  expect(data.scope.planId).toBeNull();
  expect(data.scope.blockIds.sort()).toEqual([current, 'alt'].sort());
  expect(data.workouts.map(w => [w.blockId, w.date, w.exercises[0].sets[0].load.value])).toEqual([
    ['alt', '2025-12-29', 30], [current, '2026-03-17', 40],
    [current, '2026-03-18', 41], [current, '2026-03-19', 42]
  ]);
  expect(new Set(data.workouts.map(w => w.sessionId)).size).toBe(4);
  await testInfo.attach('Workout-PDF zweier synthetischer Pläne', { path: file, contentType: 'application/pdf' });
  await page.locator('#period-year').click();
  await expect(comparison).toBeHidden();
  await expect(groups).toHaveText(['Kraftplan vor dem Wechsel']);
  await expect(rows).toHaveCount(1);
});
