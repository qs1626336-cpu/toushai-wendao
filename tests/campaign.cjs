const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2]||pathToFileURL(path.resolve('dist/game.html')).href;
const options=process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'};
const out='test-results';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch(options);
 try{
  const page=await browser.newPage({viewport:{width:1490,height:818},hasTouch:true});
  page.setDefaultTimeout(6000);
  const fatal=[];page.on('pageerror',e=>{fatal.push(e.message);console.log('ERR',e.stack)});
  await page.addInitScript(()=>{
   const t0=performance.now(),get=performance.now.bind(performance),timer=window.setTimeout.bind(window),raf=window.requestAnimationFrame.bind(window),anim=Element.prototype.animate;
   const speed=18;
   performance.now=()=>t0+(get()-t0)*speed;
   window.setTimeout=(f,ms,...args)=>timer(f,Math.max(2,ms/speed),...args);
   window.requestAnimationFrame=fn=>raf(t=>fn(t0+(t-t0)*speed));
   Element.prototype.animate=function(a,b){const obj=anim.call(this,a,b);obj.playbackRate=speed;return obj};
  });
  const $=sel=>page.locator(sel).first(),click=sel=>$(sel).click(),read=sel=>$(sel).textContent(),shot=n=>page.screenshot({path:out+'/'+n+'.png'});
  const group=sel=>page.locator(sel+' .die').evaluateAll(list=>list.map(x=>x.dataset.die).filter(Boolean));
  const step=sel=>page.waitForSelector(sel,{state:'visible'});
  const state=()=>page.getAttribute('#overlay','data-type');
  async function roll(){
   await click('#wheel');await step('#reroll:visible');
   assert.equal((await group('#hold')).length,3);assert.equal((await group('#fresh')).length,5)
  }
  async function attack(low=false){
   const prev=Number(await read('#dealt')),hp=Number(await read('#ehp'));
   const pickBest=()=>page.evaluate(low=>{
    const all=Array.from(document.querySelectorAll('#hold [data-die],#fresh [data-die]')).map(d=>({id:d.dataset.die,n:+d.dataset.face[1],el:d.dataset.face[0]}));
    const options=[];
    for(let i=0;i<256;i++){
     const dice=all.filter((_,idx)=>i&(1<<idx));if(dice.length!==5)continue;
     options.push({score:window.TouShaiDemo.score(dice).total,keys:dice.map(d=>d.id)})
    }
    options.sort((a,b)=>a.score-b.score);
    const top=options[low?0:options.length-1];
    return {score:top.score,keys:top.keys,rest:[0,1,2,7,6,3,5,4].map(i=>all[i].id).filter(id=>!top.keys.includes(id))}
   },low);
   let chosen=await pickBest();
   while(!low&&chosen.score<560&&await $('#reroll').isEnabled()&&+(await read('#pool')).split('/')[0]>=5){
    await click('#reroll');await step('#reroll:visible');
    if(await $('#overlay').isVisible()&&await state()==='low')await click('#actions .primary');
    chosen=await pickBest();
   }
   const {keys,rest}=chosen;
   for(const id of keys)await click('[data-die="'+id+'"]');
   await page.waitForFunction(()=>!document.querySelector('#overlay').hidden||!document.querySelector('#wheel').hidden);
   const amount=+await read('#score');
   assert.equal(+await read('#dealt'),prev+amount);assert.equal(+await read('#ehp'),Math.max(0,hp-amount));
   assert.deepEqual(await group('#hold'),rest);
   assert.deepEqual(fatal,[]);return amount
  }
  await page.goto(url);await click("#start");
  let last=5,equipped=1,melted=false;
  for(let i=1;i<=10;i++){
   if(i===1){assert.equal(await page.locator('.pickCard').count(),2);await click('.pickCard')}
   assert.equal(await page.locator('.slot').count(),equipped);
   assert.equal(await page.locator('#bars .live').count(),last);
   assert.equal(await read('#stageTitle'),'第 '+i+' 局');
   const maxHP=+await read('#ehp'),scores=[];
   await click('#seed');
   if(i===3)await shot('three');
   while(+await read('#ehp')>0){
    await roll();
    if(await $('#overlay').isVisible()&&await state()==='low')await click('#actions .primary');
    if(i===2&&!scores.length){
     const rv=await read('#rerollLeft');
     await click('#wash');await click('#actions button:first-child');
     await click('#wash');await click('#actions .primary');await step('#reroll:visible');
     assert.equal(await read('#rerollLeft'),rv);assert.equal(await read('#pool'),'22 / 30');
     const saved=await group('#hold');await click('#reroll');await step('#reroll:visible');assert.deepEqual(await group('#hold'),saved)
    }
    if(i===4&&!scores.length){
     await shot('bag');await click('#bag');await click('.castSpell');
     let chosen=false;
     for(let d=0;d<8&&!chosen;d++){
      await page.locator('.spellTile').nth(d).click();
      if(await page.locator('#params button:enabled').count())await click('#params button:enabled');
      chosen=await $('.applySpell').isEnabled();
     }
     assert(chosen);await shot('spell');await click('.applySpell');
     assert.equal(await read('#bagSize'),'0 / 1');assert(await page.locator('.altered').count())
    }
    scores.push(await attack());if(await $('#overlay').isVisible())break;
   }
   console.log(i,maxHP,scores,await read('#title'),await read('#money'));
   assert.equal(+await read('#ehp'),0);assert.equal(await state(),'result');
   last=Math.min(5,last-scores.length+1+2);
   if(i===1)await shot('result');
   await click('#actions .primary');
   if(i%3===0){
    assert.equal(await state(),'shop');assert.equal(await page.locator('.ware').count(),3);
    if(i===3)await shot('market');
    if(last<=3&&await page.locator('.buyHeal:enabled').count()){
     await click('.buyHeal:enabled');last++;
    }
    if(i>3&&await page.locator('.buyCharm:enabled').count()){
     const old=+await read('#money'),cost=+(await $('.buyCharm:enabled').innerText()).trim().split(/\s/)[0];
     await click('.buyCharm:enabled');assert.equal(+await read('#money'),old-cost);equipped++
    }
    if(await page.locator('.buy:enabled').count()){
     const old=+await read('#money'),cost=+(await read('.buy:enabled')).trim().split(/\s/)[0];
     await click('.buy:enabled');assert.equal(+await read('#money'),old-cost);
     if(i===3)await shot('bought');
     if(i!==3){await click('#bagLine .melt');melted=true}
    }
    await click('#actions .primary');assert(await $('#overlay').isHidden());
   }
   if(melted){await click('#guide');await shot('boost');assert(await page.locator('.raised').count());await click('#close')}
  }
  assert.equal(await read('#stageTitle'),'第 11 局');
  const atStart=await read('#money');
  await click('#seed');
  while(await $('#overlay').isHidden()){
   await roll();
   if((await read('#pool'))==='2 / 30'){
    assert.equal(await state(),'low');await shot('low');await click('#close');assert(await $('#overlay').isHidden());
    await click('#reroll');assert.equal(await state(),'limited');await click('.spellTile');await click('#actions .primary');await step('#reroll:visible');
    assert.equal(await read('#pool'),'2 / 30');await shot('fifth');
   }
   await attack(true)
  }
  assert((await read('#title')).includes('失败'));await click('#actions .primary');
  assert.equal(await read('#stageTitle'),'第 11 局');assert.equal(await read('#money'),atStart);assert.equal(await read('#health'),last+' / 5');
  await click('#reset');await click('#actions .primary');assert.equal(await state(),'offer');assert.equal(await read('#money'),'0');
  assert.deepEqual(fatal,[]);console.log('Campaign test OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
