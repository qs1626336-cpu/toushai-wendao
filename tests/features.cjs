'use strict';
// 仅在内存中建测试场景。发布文件没有增加物品、金钱或强制触发特效的入口。
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const raw=fs.readFileSync('投骰问道_山门夜战_v09.html','utf8');
const html=raw.replace('initCover();showCover();',`
 window.arrangeMarket=(coins)=>{
  $('cover').hidden=true;run={...freshRun(),charms:[0,1,2],coins};resetLevel(8);
  papers=[{id:7,sold:false},{id:5,sold:false}];stock=[1,2,5].map(id=>({id,sold:false}));
  shop();
 };
 window.arrangeCombat=(ids,dice)=>{
  $('cover').hidden=true;dismiss();run={...freshRun(),charms:ids};resetLevel(0);
  const take=d=>s.pool.splice(s.pool.findIndex(x=>x.id===d),1)[0];
  s.keep=dice.slice(0,3).map(take);s.fresh=dice.slice(3).map(take);s.phase='choose';render();
 };
 window.arrangeLastRoll=()=>{
  s.fresh=[];s.pool.length=7;s.phase='ready';s.redraw=1;s.used=4;s.warned=false;render()
 };
 window.audioStatus=()=>[musicOn,soundOn,...Object.keys(decoded).sort()];
 initCover();showCover();`);
(async()=>{
 const b=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:1490,height:818},offline:true});
  const logs=[];page.on('pageerror',e=>logs.push(e.stack));
  const click=sel=>page.locator(sel).first().click(),read=sel=>page.locator(sel).textContent(),money=async()=>Number(await read('#money'));
  const held=()=>page.locator('#charms .slot').evaluateAll(nodes=>nodes.map(el=>+el.dataset.id));
  const market=awaitValue=>page.evaluate(v=>window.arrangeMarket(v),awaitValue);
  const setup=(ids,dice)=>page.evaluate(args=>window.arrangeCombat(...args),[ids,dice]);
  fs.mkdirSync('test-results',{recursive:true});page.setDefaultTimeout(9600);await page.setContent(html);
  await page.waitForSelector('#start');
  await click('#titleFx');await page.waitForFunction(()=>window.audioStatus().length===6);
  assert.deepEqual(await page.evaluate(()=>window.audioStatus()),[true,false,'charm','freeze','mountain','spellSound']);
  await click('#titleMusic');await click('#titleFx');assert.deepEqual(await page.evaluate(()=>window.audioStatus().slice(0,2)),[false,true]);
  await market(22);assert.equal(await page.locator('.buyCharm:enabled').count(),0);
  await market(23);const overflow=await page.locator('#content').evaluate(e=>[e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth]);assert.deepEqual(overflow,[0,0]);
  await click('.buyCharm');await page.keyboard.press('Escape');assert.equal(await money(),23);assert.deepEqual(await held(),[0,1,2]);
  await click('.buyCharm');await click('#actions button');assert.equal(await money(),23);assert.deepEqual(await held(),[0,1,2]);
  await click('.buyCharm');await page.locator('.oldCard').nth(1).click();
  assert.equal(await money(),0);assert.deepEqual(await held(),[0,7,2]);assert.equal(await read('.buyCharm:first-of-type[data-charm="7"]'),'已售出');
  await click('#actions .primary');assert.equal(await read('#stageTitle'),'第 10 局');assert(await page.isHidden('#overlay'));
  const dice=['金-1','木-2','火-3','土-4','水-5','金-2','土-2','金-4'];
  await setup([2,4,9],dice);
  await page.evaluate(()=>{
   window.activations=[];new MutationObserver(rows=>{
    for(const r of rows)for(const el of r.addedNodes)if(el.classList?.contains('invocation'))window.activations.push(el.textContent);
   }).observe(document.getElementById('game'),{childList:true});
  });
  for(const id of dice.slice(0,5))await click('[data-die="'+id+'"]');
  await page.waitForSelector('#arena.frozen',{timeout:16000});
  assert.equal(await read('#score'),'615');assert.equal(await read('#ehp'),'600');
  assert.equal(await read('#spellName'),'太虚止时');
  assert.deepEqual(await page.evaluate(()=>window.activations),['五气朝元+45','七星剑+90','天地共鸣+50']);
  await page.waitForSelector('#overlay[data-type=result]');assert.equal(await read('#ehp'),'0');assert.equal(await read('#dealt'),'615');
  assert.equal(await page.locator('.invocation,.finalDamage,#arena.frozen').count(),0);
  await page.emulateMedia({reducedMotion:'reduce'});await setup([3],dice);
  for(const n of [2,1,0]){
   await click('#reroll');await page.waitForSelector('#reroll:visible');
   assert.equal(await read('#rerollLeft'),n+' / 3')
  }
  assert.equal((await page.evaluate(()=>window.activations)).at(-1),'回风符额外重摇');
  await page.evaluate(()=>window.arrangeLastRoll());await click('#wheel');await page.waitForSelector('#overlay[data-type=low]');
  assert.equal(await read('#pool'),'2 / 30');await page.screenshot({path:'test-results/low.png'});
  await click('#close');assert(await page.isHidden('#overlay'));
  await click('#reroll');await click('.spellTile');await click('#actions .primary');await page.waitForSelector('#reroll:visible');
  assert(await page.isHidden('#overlay'));assert.equal(await read('#pool'),'2 / 30');
  assert.deepEqual(logs,[]);console.log('Offline mixer, black market, cancellation, purchase, 3 simultaneous charms, 615 freeze, extra redraw and dismissible pool warning OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
