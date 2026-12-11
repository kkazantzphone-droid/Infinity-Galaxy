import {chromium} from 'playwright-core';
import {enterPools,firstFill,finishPools} from './tests/e2e/siphon-pools-route.mjs';
import {enterDial,firstMark,finishDial} from './tests/e2e/sundial-picnic-route.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
try{
 for(const [id,enter,first,finish] of [['siphon-pools',enterPools,firstFill,finishPools],['sundial-picnic',enterDial,firstMark,finishDial]]){
 const context=await browser.newContext({offline:true,viewport:{width:360,height:740},hasTouch:true});
 const page=await context.newPage(); await page.goto(new URL('./.cache/galaxy-delivery/Infinity-Galaxy.html',import.meta.url).href);
 await page.locator('.portable-language select').selectOption('el-GR');
 const tap=el=>el.tap();await enter(page,tap);await first(page,tap);await finish(page,tap,false);
 await page.locator('dialog[open]').screenshot({path:'../'+id+'-end.png'});await context.close();
 }
}finally{await browser.close();}
