import {chromium} from 'playwright-core';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const b=await chromium.launch({executablePath:process.env.CHROME_BIN});
try{const p=await b.newPage({viewport:{width:320,height:640},hasTouch:true});await p.goto(pathToFileURL(resolve('.cache/galaxy-delivery/Infinity-Galaxy.html')).href);await p.locator('.portable-language select').selectOption('el-GR');await p.locator('[data-night-story="secret-beads"]:visible').tap();console.log(JSON.stringify(await p.locator('[data-weigh]').evaluate(el=>({viewportHeight:innerHeight,top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom}))))}finally{await b.close()}
