'use strict';
// 仅在内存中建测试场景。发布文件没有增加物品、金钱或强制触发特效的入口。
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const raw=fs.readFileSync(process.argv[2]||'dist/game.html','utf8');
const html=raw.replace('initCover();showCover();',`
 window.arrangeMarket=(coins,hp=5,heals=0,shopSlots=3)=>{
  $('cover').hidden=true;run={...freshRun(),charms:[0,1,2],coins,hp,heals,shopSlots};resetLevel(8);
  papers=[{id:7,sold:false},{id:5,sold:false},{id:15,sold:false}];
  stock=[{kind:'scroll',id:0,sold:false},{kind:'relic',id:3,sold:false},{kind:'relic',id:5,sold:false}];
  healedInShop=false;shopRerolls=0;shop();
 };
 window.arrangeCombat=(ids,dice)=>{
  $('cover').hidden=true;dismiss();run={...freshRun(),charms:ids};resetLevel(0);
  const take=d=>s.pool.splice(s.pool.findIndex(x=>x.id===d),1)[0];
  s.keep=dice.slice(0,3).map(take);s.fresh=dice.slice(3).map(take);s.phase='choose';render();
 };
 window.arrangeLuckySeed=()=>{
  $('cover').hidden=true;dismiss();run={...freshRun(),coins:10};resetLevel(0);
  // 把三颗同点数放到池尾（draw从末尾弹出）
  const want=['金-6','木-6','水-6'].map(id=>s.pool.splice(s.pool.findIndex(x=>x.id===id),1)[0]);
  s.pool.push(...want);render();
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
  const market=(v,hp=5,heals=0,slots=3)=>page.evaluate(args=>window.arrangeMarket(...args),[v,hp,heals,slots]);
  const setup=(ids,dice)=>page.evaluate(args=>window.arrangeCombat(...args),[ids,dice]);
  fs.mkdirSync('test-results',{recursive:true});page.setDefaultTimeout(9600);await page.setContent(html);
  await page.waitForSelector('#start');
  await click('#titleFx');await page.waitForFunction(()=>window.audioStatus().length===6);
  assert.deepEqual(await page.evaluate(()=>window.audioStatus()),[true,false,'charm','freeze','mountain','spellSound']);
  await click('#titleMusic');await click('#titleFx');assert.deepEqual(await page.evaluate(()=>window.audioStatus().slice(0,2)),[false,true]);
  // 满 3 槽凡品（各折抵 8 点）：12 点买不起 21 点灵品（12+8=20<21）
  await market(12);assert.equal(await page.locator('.buyCharm:enabled').count(),0);
  assert.equal(await page.locator('.paperSale').count(),3);
  assert.equal(await page.locator('.lockedSlot').count(),2);
  assert.equal(await page.locator('.buyHeal:enabled').count(),0); // 满血不可买
  // 受伤进黑市：测试全屏零溢出、回春丹(14->17)、解锁第4/5槽(5/8)、悟道卷、法器装备+半价出售、炼化入池仙灵骰、刷新黑市
  await market(60,3,0,3);
  const overflow=await page.locator('#content').evaluate(e=>[e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth]);assert.deepEqual(overflow,[0,0]);
  await click('.buyHeal');
  assert.equal(await money(),46);assert.equal(await read('#health'),'4 / 5');
  assert.equal(await page.locator('.buyHeal:enabled').count(),0);
  assert.equal(await read('.buyHeal'),'已购');
  // 永久解锁第 4 槽（5 点）
  await click('.unlockSlot');assert.equal(await money(),41);assert.equal(await page.locator('.lockedSlot').count(),1);
  // 购买悟道卷（双生卷 12 点）
  await click('.buyScroll');assert.equal(await money(),29);
  // 炼化归元骰（仙品 25 点）→ 先点卡片看大字详情，再从详情进入自选点数+五行真实灵骰界面
  await page.locator('.ware.isRelic[class*="grade2"] .wareHead').first().click();
  await page.waitForSelector('#overlay[data-type=shopInfo]');
  await page.screenshot({path:'test-results/shop-detail-v10test.png'});
  await click('#actions .buyRefine');
  await page.waitForSelector('#overlay[data-type=pickEl]');
  await click('.numChoice[data-n="4"]');
  await page.screenshot({path:'test-results/pick-el-v10test.png'});
  await click('.elChoice[data-el="火"]');
  assert.equal(await money(),4);
  assert.equal(await read('.heroDeck'),'骰池 31 颗 (+1灵)');
  // 打开黑市专属「查看骰池」弹窗，确认能看到新加的火4【仙】灵骰及五行分布
  await click('.viewPoolBtn');
  await page.waitForSelector('#overlay[data-type=shopPool]');
  const poolOverflow=await page.locator('#content').evaluate(e=>[e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth]);
  assert.deepEqual(poolOverflow,[0,0]);
  assert.equal(await page.locator('.poolDieCard').count(),1);
  assert.ok((await read('.poolDieCard')).includes('火4'));
  await page.screenshot({path:'test-results/shop-pool-v11test.png'});
  await click('#actions .primary');
  await page.waitForSelector('#overlay[data-type=shop]');
  // 左侧直接半价出售一张凡品符（+8 点 -> 12 点），再用 4 点刷新黑市（-> 8 点，下次 6 点）
  await click('.sellCharmBtn');assert.equal(await money(),12);assert.deepEqual(await held(),[1,2]);
  assert.equal(await read('.rerollShop'),'刷新黑市  4');
  await click('.rerollShop');
  assert.equal(await money(),8);assert.equal(await read('.rerollShop'),'刷新黑市  6');
  assert.equal(await read('.buyHeal'),'已购'); // 刷新不重置本场回春丹限购
  await page.screenshot({path:'test-results/shop-fullscreen-v10test.png'});
  await market(16,3,1); // 第二次疗伤需 17 点，16 点买不起
  assert.equal(await page.locator('.buyHeal:enabled').count(),0);
  await market(17,3,1); // 17 点正好可买
  await click('.buyHeal');assert.equal(await money(),0);assert.equal(await read('#health'),'4 / 5');

  // 满 3 槽凡品（每张折抵 8 点）：只带 13 点即可折抵替换 21 点灵品符（21 - 8 = 13）
  await market(13);
  await click('.buyCharm');await page.keyboard.press('Escape');assert.equal(await money(),13);assert.deepEqual(await held(),[0,1,2]);
  await click('.buyCharm');await click('#actions button');assert.equal(await money(),13);assert.deepEqual(await held(),[0,1,2]);
  await click('.buyCharm');await page.locator('.oldCard').nth(1).click();
  assert.equal(await money(),0);assert.deepEqual(await held(),[0,7,2]);assert.equal(await read('.buyCharm:first-of-type[data-charm="7"]'),'已售出');
  await click('#actions .primary');assert.equal(await read('#stageTitle'),'第 10 局');assert(await page.isHidden('#overlay'));

  // 验证去掉 .brand、#until 在道具骰下、正方形空位、圆盘内像素圆形投存骰按钮
  await page.evaluate(()=>window.arrangeLuckySeed());
  assert.equal(await page.locator('.brand').count(),0);
  assert.equal(await page.locator('.items #until').count(),1);
  assert.equal(await page.locator('#circle #seed').count(),1);
  assert.equal(await page.locator('#hold .die.empty').count(),3);
  const layoutCheck=await page.evaluate(()=>{
   const c=document.querySelector('#cast .die.empty').getBoundingClientRect();
   const h=document.querySelector('#hold .die.empty').getBoundingClientRect();
   const s=document.querySelector('#seed'),sr=s.getBoundingClientRect();
   return {castSq:Math.abs(c.width-c.height)<1,holdSq:Math.abs(h.width-h.height)<1,seedSq:Math.abs(sr.width-sr.height)<1,hasMedallion:getComputedStyle(s).backgroundImage.includes('data:image/png')};
  });
  assert.deepEqual(layoutCheck,{castSq:true,holdSq:true,seedSq:true,hasMedallion:true});
  await page.screenshot({path:'test-results/table-seed-v10test.png'});
  // 测试翻出即牌型的购买点奖励动画（骰子金边亮起 + 飞向购买点，三同点 +2）
  await page.evaluate(()=>{
   window.sawLuckGlow=false;window.sawCoinFly=false;
   new MutationObserver(()=>{
    if(document.querySelector('.die.luckGlow'))window.sawLuckGlow=true;
    if(document.querySelector('.coinFly'))window.sawCoinFly=true;
   }).observe(document.getElementById('game'),{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  });
  await click('#seed');
  await page.waitForSelector('#wheel:visible',{timeout:10000});
  assert.equal(await money(),12);
  assert.equal(await page.evaluate(()=>window.sawLuckGlow),true);
  assert.equal(await page.evaluate(()=>window.sawCoinFly),true);

  const dice=['金-1','木-2','火-3','土-4','水-5','金-2','土-2','金-4'];
  await setup([2,4,9],dice);
  await page.evaluate(()=>{
   window.activations=[];window.sawBreakdown='';window.sawCurtain=false;
   new MutationObserver(rows=>{
    const hb=document.getElementById('handBreakdown');
    if(hb&&!hb.hidden&&hb.textContent)window.sawBreakdown=hb.textContent;
    if(document.getElementById('curtain'))window.sawCurtain=true;
    for(const r of rows)for(const el of r.addedNodes)if(el.classList?.contains('invocation'))window.activations.push(el.textContent);
   }).observe(document.getElementById('game'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  });
  for(const id of dice.slice(0,5))await click('[data-die="'+id+'"]');
  await page.waitForSelector('#handBreakdown .htCombo.lit',{timeout:8000});
  await page.screenshot({path:'test-results/tally-breakdown.png'});
  await page.waitForSelector('#arena.frozen',{timeout:16000});
  assert.equal(await read('#score'),'3713');assert.equal(await read('#ehp'),'900');
  assert.equal(await read('#spellName'),'九天剑域');
  assert.deepEqual(await page.evaluate(()=>window.activations),['五气朝元+30点 +3倍','七星剑+4倍 ×1.5','天地共鸣×1.5']);
  await page.waitForSelector('#overlay[data-type=result]',{timeout:16000});assert.equal(await read('#ehp'),'0');assert.equal(await read('#dealt'),'3713');
  assert(await page.evaluate(()=>window.sawBreakdown.includes('顺子')&&window.sawBreakdown.includes('五行齐全')&&window.sawBreakdown.includes('复合')&&window.sawBreakdown.includes('+2倍')));
  assert.equal(await page.evaluate(()=>window.sawCurtain),true);
  assert.equal(await page.locator('.invocation,.finalDamage,#arena.frozen,#curtain').count(),0);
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
  assert.deepEqual(logs,[]);console.log('Offline mixer, black market heal, cancellation, purchase, luck fly animation, 3 simultaneous charms, 3713 freeze, extra redraw and dismissible pool warning OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
