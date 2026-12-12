import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { firstNecklace, finishBeads } from '../../tests/e2e/secret-beads-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from '../../tests/e2e/gulls-side-trip.mjs';
const ships=[JSON.stringify({version:1,difficulty:'explorer',code:threeBeaconMap}),JSON.stringify({version:1,code:'IG1-H-2-D',difficulty:'captain'}),null];
const keys=['comet','moon','sun'].map(s=>'math-adventure.desktop.flight.v1.'+s);
const url='https://game.math-adventure.invalid/index.html';
const html=await readFile(new URL('game.html',import.meta.url));
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
try{
for(const [locale,input,width] of [['de-DE','key',320],['en-GB','mouse',1024],['el-GR','touch',360]]) {
 const ctx=await browser.newContext({offline:true,viewport:{width,height:740},hasTouch:input==='touch',reducedMotion:'reduce'});
 await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:html}):r.abort());
 async function open(){const p=await ctx.newPage();await p.goto(url);await p.locator('[data-desktop-menu]').waitFor();return p;}
 let page=await open();
 await page.evaluate(({keys,ships})=>keys.forEach((k,i)=>{if(ships[i]) localStorage.setItem(k,ships[i]);}),{keys,ships});
 await page.close();
 page=await open();
 await page.locator('[data-desktop-locale]').selectOption(locale);
 const press=async el=>input==='touch'?el.tap():input==='key'?el.press('Enter'):el.click();
 const card=()=>page.locator('[data-night-story="secret-beads"]:visible');
 async function raw(){assert.deepEqual(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys),ships);}
 async function map(){await page.locator('[data-desktop-slot="comet"]').click();await page.locator('[data-desktop-continue]').click();await assertThreeBeacons(page);}
 for(const entry of ['title','map']){
 if(entry==='map')await map();
 await raw();
 await press(card());await firstNecklace(page,press);await page.close();
 page=await open();if(entry==='map')await map();
 await raw();await press(card());await firstNecklace(page,press);await finishBeads(page,press,entry==="map");
 await page.locator('.ragna').screenshot({path:'../ragna-proof/desktop-'+locale+'-'+entry+'.png'});
 await press(page.locator('[data-ragna-replay]'));await press(page.locator('[data-ragna-home]'));
 assert.ok(await card().evaluate(el=>el===document.activeElement));await raw();
 if(entry==='map'){await assertThreeBeacons(page);await page.locator('[data-expedition-visit="numeria"]').click();assert.deepEqual(await page.locator('[data-expedition-sequence] [data-station]').evaluateAll(els=>els.map(e=>e.dataset.station)),['4','5','?','7','8']);}
 console.log(locale,input,entry,'passed');
 }
 await ctx.close();
}
}finally{await browser.close();}
