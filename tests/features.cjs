'use strict';
// 仅在内存中建测试场景。发布文件没有增加物品、金钱或强制触发特效的入口。
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const raw=fs.readFileSync(process.argv[2]||'dist/game.html','utf8');
const html=raw.replace('initCover();showCover();',`
 window.arrangeMarket=(coins,hp=5,heals=0)=>{
  $('cover').hidden=true;run={...freshRun(),charms:[0,1,2],coins,hp,heals};resetLevel(8);
  papers=[{id:7,sold:false},{id:5,sold:false}];stock=[1,2,5].map(id=>({id,sold:false}));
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
  const market=(v,hp=5,heals=0)=>page.evaluate(args=>window.arrangeMarket(...args),[v,hp,heals]);
  const setup=(ids,dice)=>page.evaluate(args=>window.arrangeCombat(...args),[ids,dice]);
  fs.mkdirSync('test-results',{recursive:true});page.setDefaultTimeout(9600);await page.setContent(html);
  await page.waitForSelector('#start');
  await click('#titleFx');await page.waitForFunction(()=>window.audioStatus().length===6);
  assert.deepEqual(await page.evaluate(()=>window.audioStatus()),[true,false,'charm','freeze','mountain','spellSound']);
  await click('#titleMusic');await click('#titleFx');assert.deepEqual(await page.evaluate(()=>window.audioStatus().slice(0,2)),[false,true]);
  await market(22);assert.equal(await page.locator('.buyCharm:enabled').count(),0);
  assert.equal(await page.locator('.buyHeal:enabled').count(),0); // 满血不可买
  // 受伤进黑市：测试递增定价（首次 14 点，买后限购且下次 17 点）与黑市刷新（4 点起 +2）
  await market(30,3,0);
  const overflow=await page.locator('#content').evaluate(e=>[e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth]);assert.deepEqual(overflow,[0,0]);
  await click('.buyHeal');
  assert.equal(await money(),16);assert.equal(await read('#health'),'4 / 5');
  assert.equal(await page.locator('.buyHeal:enabled').count(),0);
  assert.equal(await read('.buyHeal'),'本次已购');
  assert.equal(await read('.rerollShop'),'刷新黑市  4');
  await click('.rerollShop');
  assert.equal(await money(),12);assert.equal(await read('.rerollShop'),'刷新黑市  6');
  assert.equal(await read('.buyHeal'),'本次已购'); // 刷新不重置本场回春丹限购
  await page.screenshot({path:'test-results/shop-v9test.png'});
  await market(16,3,1); // 第二次需 17 点，16 点买不起
  assert.equal(await page.locator('.buyHeal:enabled').count(),0);
  await market(17,3,1); // 17 点正好可买
  await click('.buyHeal');assert.equal(await money(),0);assert.equal(await read('#health'),'4 / 5');

  await market(23);
  await click('.buyCharm');await page.keyboard.press('Escape');assert.equal(await money(),23);assert.deepEqual(await held(),[0,1,2]);
  await click('.buyCharm');await click('#actions button');assert.equal(await money(),23);assert.deepEqual(await held(),[0,1,2]);
  await click('.buyCharm');await page.locator('.oldCard').nth(1).click();
  assert.equal(await money(),0);assert.deepEqual(await held(),[0,7,2]);assert.equal(await read('.buyCharm:first-of-type[data-charm="7"]'),'已售出');
  await click('#actions .primary');assert.equal(await read('#stageTitle'),'第 10 局');assert(await page.isHidden('#overlay'));

  // 验证去掉 .brand、#until 在道具骰下、正方形空位、圆盘内圆形投存骰按钮
  await page.evaluate(()=>window.arrangeLuckySeed());
  assert.equal(await page.locator('.brand').count(),0);
  assert.equal(await page.locator('.items #until').count(),1);
  assert.equal(await page.locator('#circle #seed').count(),1);
  assert.equal(await page.locator('#hold .die.empty').count(),3);
  const layoutCheck=await page.evaluate(()=>{
   const c=document.querySelector('#cast .die.empty').getBoundingClientRect();
   const h=document.querySelector('#hold .die.empty').getBoundingClientRect();
   const s=document.querySelector('#seed'),sr=s.getBoundingClientRect();
   return {castSq:Math.abs(c.width-c.height)<1,holdSq:Math.abs(h.width-h.height)<1,seedSq:Math.abs(sr.width-sr.height)<1,seedRadius:getComputedStyle(s).borderRadius};
  });
  assert.deepEqual(layoutCheck,{castSq:true,holdSq:true,seedSq:true,seedRadius:'50%'});
  await page.screenshot({path:'test-results/table-seed.png'});
  // 测试翻出即牌型的购买点奖励动画（骰子金边亮起 + 飞向购买点）
  await page.evaluate(()=>{
   window.sawLuckGlow=false;window.sawCoinFly=false;
   new MutationObserver(()=>{
    if(document.querySelector('.die.luckGlow'))window.sawLuckGlow=true;
    if(document.querySelector('.coinFly'))window.sawCoinFly=true;
   }).observe(document.getElementById('game'),{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  });
  await click('#seed');
  await page.waitForSelector('#wheel:visible',{timeout:10000});
  assert.equal(await money(),11);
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
  assert.equal(await read('#spellName'),'太虚止时');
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
