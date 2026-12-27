'use strict';
const path=require('node:path'),fs=require('fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,offline:true});
  const errors=[],requests=[];fs.mkdirSync('test-results',{recursive:true});p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  const html=fs.readFileSync(process.argv[2]||'dist/game.html','utf8');
  await p.setContent(html);
  const click=sel=>p.locator(sel).first().tap(),read=sel=>p.locator(sel).textContent();
  const dice=sel=>p.locator(sel+' .die').evaluateAll(nodes=>nodes.map(n=>n.dataset.die).filter(Boolean));
  const shot=n=>p.screenshot({path:'test-results/'+n+'.png'});
  const step=s=>p.waitForSelector('#circle[data-step="'+s+'"]');
  const id=x=>'[data-die="'+x+'"]';
  await p.waitForTimeout(300);await shot('mobile-title');await click('#titleMusic');await click('#how');await click('#close');
  await click('#start');
  await p.waitForSelector('#overlay[data-type="tutorial"]');await click('#tutSkip');
  await shot('mobile-offer');await click('.pickCard');
  await click('#settingsBtn');assert.equal(await p.getAttribute('#setMusic','aria-pressed'),'false');
  await click('#setSound');assert.equal(await p.getAttribute('#setSound','aria-pressed'),'false');
  await click('#close');
  await click('#guide');assert.equal(await p.locator('.scoreRow img').count(),65);
  assert.equal(await p.locator('.scoreRow .muted').count(),10);
  assert(await p.locator('#content').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  await shot('mobile-chart');await click('#close');
  await click('#seed');await step('scatter');const initial=await dice('#hold');
  assert.equal(initial.length,3);await step('ready');assert.deepEqual(initial,await dice('#hold'));
  await click('#wheel');await step('scatter');const fresh=await dice('#fresh');await step('ready');
  assert.deepEqual(fresh,await dice('#fresh'));assert.equal(await read('#pool'),'22 / 30');
  await click(id(fresh[2]));await click(id(initial[0]));await click(id(initial[1]));
  await p.dragAndDrop(id(fresh[1]),'#cast .die:first-child');assert.deepEqual(await dice('#cast'),[fresh[1],initial[0],initial[1]]);
  await click(id(initial[0]));assert.deepEqual(await dice('#cast'),[fresh[1],initial[1]]);
  await shot('mobile');await click('#reroll');await step('ready');
  assert.deepEqual(await dice('#cast'),[fresh[1],initial[1]]);
  assert((await dice('#fresh')).every(x=>!fresh.includes(x)));
  await click(id(fresh[1]));await click(id(initial[0]));await click(id(initial[2]));
  let f=await dice('#fresh');
  await click(id(f[0]));await click(id(f[1]));
  await p.waitForFunction(()=>!document.querySelector('#wheel').hidden||!document.querySelector('#overlay').hidden);
  assert.deepEqual((await dice('#hold')).sort(),f.slice(2).sort());
  assert.equal(await read('#score'),await read('#dealt'));
  await p.setViewportSize({width:390,height:844});assert(await p.locator('#turn').isVisible());
  await p.setViewportSize({width:844,height:390});await p.emulateMedia({reducedMotion:'reduce'});
  if(await p.locator('#overlay').isHidden()){await click('#wheel');await step('ready');assert.equal(await read('#pool'),'17 / 30')}
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log('Mobile, offline, score chart, swapping, reroll and collect OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
