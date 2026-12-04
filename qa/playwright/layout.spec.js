const { test, expect } = require('@playwright/test');
const { reportState, openWithPersistedState } = require('./helpers/workout-fixtures.cjs');
for (const width of [320,390,430]) for (const theme of ['dark','light']) {
 test(`LAYOUT: stabile Kopfzeile ${width}px ${theme}, mit und ohne Safe Area`,async({page},testInfo)=>{
  test.setTimeout(60000);
  await page.setViewportSize({width,height:844});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await openWithPersistedState(page,reportState(),{theme});
  for(const safeTop of [0,59]){
   if(safeTop)await page.reload();
   await page.locator('#app .brand').waitFor();await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(top=>{for(const s of document.querySelectorAll('style'))s.textContent=s.textContent.replaceAll('env(safe-area-inset-top)',top+'px');},safeTop);
   await page.evaluate(()=>scrollTo(0,0));
   const baseline=await page.locator('#app .brand').boundingBox();
   expect(baseline.y).toBeGreaterThanOrEqual(safeTop+20);
   async function aligned(selector){
    const b=await page.locator(selector).boundingBox();
    expect(Math.abs(b.x-baseline.x)).toBeLessThan(.5);
    expect(Math.abs(b.y-baseline.y)).toBeLessThan(.5);
   }
   for(let round=0;round<2;round++){
    await page.locator('#libbtn').click();await aligned('#lib .brand');
    expect(await page.locator('#lib').evaluate(el=>el.scrollWidth<=innerWidth)).toBe(true);
    await page.locator('#lib').evaluate(el=>el.scrollTop=el.scrollHeight);
    await page.evaluate(()=>closeLib()); // verify restoring a scrolled overlay does not move the base page
    await aligned('#app .brand');
    await page.locator('#pdf').click();await aligned('#report .brand');
    expect(await page.locator('#report').evaluate(el=>el.scrollWidth<=innerWidth)).toBe(true);
    if(round===0&&safeTop===59)await page.screenshot({path:testInfo.outputPath('header-safe-area.png')});
    await page.locator('#repclose').click();await aligned('#app .brand');
   }
  }
  // Text enlargement remains possible and primary actions remain in the viewport.
  await page.locator('#libbtn').click();
  await page.addStyleTag({content:'.libbox{font-size:200%}.libbox .ptitle{font-size:2em;white-space:normal;overflow-wrap:anywhere}.libbox .brand{font-size:18px}'});
  expect(await page.locator('#lib').evaluate(el=>el.scrollWidth<=innerWidth)).toBe(true);
  expect(errors).toEqual([]);
 });
}
