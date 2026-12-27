let stock=[],offers=[],papers=[],healedInShop=false,shopRerolls=0;
const SHOP_REROLL_BASE=4,SHOP_REROLL_STEP=2;
const shopRerollCost=()=>SHOP_REROLL_BASE+shopRerolls*SHOP_REROLL_STEP;
const TUT_KEY='toushai_tut_v1';
function hasSeenTutorial(){try{return localStorage.getItem(TUT_KEY)==='1'}catch{return false}}
function markTutorialSeen(){try{localStorage.setItem(TUT_KEY,'1')}catch{}}
function closeDialog(){
 if(!modal||['result','offer','shop'].includes(modal))return;
 if(modal==='tutorial'){
  const cb=tutDone;tutDone=null;markTutorialSeen();dismiss();if(cb)cb();return
 }
 if(['replace','pickEl','shopInfo','shopPool'].includes(modal)){shop();return}
 if(isEnd())result();else dismiss()
}
function newRun(){
 $('cover').hidden=true;if(typeof releaseCoverGpu==='function')releaseCoverGpu();run=freshRun();
 if(!hasSeenTutorial()){
  resetLevel(0);
  openTutorial(()=>enter(0,true));
 }else{
  enter(0,true);
 }
}
function enter(index,select=false){
 const prevIdx=s?s.index:-1;
 cancelDrag();dismiss();resetLevel(index);
 if(!select&&index>0&&prevIdx>=0&&stageAt(index).sceneId!==stageAt(prevIdx).sceneId)showArenaTransition(index);
 if(select){offers=charmChoices(run.charms);offer()}else begin()
}
function begin(){
 checkpoint=JSON.stringify(run);dismiss();resetLevel(s.index);
 $('seed').focus({preventScroll:true})
}
function acceptCharm(id){
 if(modal!=='offer'||s.index!==0||run.charms.length||!offers.includes(id))return;
 run.charms.push(id);offers=[];sample('charm',.46);begin()
}
function sellCharm(slot,inShop){
 const id=run.charms[slot];if(id===undefined)return;
 const q=CHARMS[id],refund=sellValue(q.cost);
 run.charms.splice(slot,1);
 if(id===12)run.shuangxiu=0;
 run.coins+=refund;tick(4,true);render();
 if(inShop)shop('已出售「'+q.name+'」，获得 +'+refund+' 购买点');
 else{dismiss();notify('已出售 '+q.name+'　购买点 +'+refund,1800)}
}
function sellRelic(inShop){
 const q=RELICS[run.bag];if(!q)return;
 const refund=sellValue(q.cost);
 run.bag=null;s.bagUsed=false;run.coins+=refund;tick(4,true);render();
 if(inShop)shop('已出售法器「'+q.name+'」，获得 +'+refund+' 购买点');
 else{dismiss();notify('已出售 '+q.name+'　购买点 +'+refund,1800)}
}
function maxCharmTradeIn(){
 return run.charms.length===3?Math.max(...run.charms.map(id=>sellValue(CHARMS[id].cost))):0;
}
function purchasePaper(item,slot){
 const {id}=item,q=CHARMS[id];
 if(!papers.includes(item)||item.sold||run.charms.includes(id))return;
 if(slot===undefined){
  if(modal!=='shop')return;
  if(run.charms.length===3){
   if(run.coins+maxCharmTradeIn()<q.cost)return;
   replaceCharm(item);return
  }
  if(run.coins<q.cost)return;
  run.coins-=q.cost;item.sold=true;run.charms.push(id);
  sample('charm',.5);render();shop('已购入「'+q.name+'」');return;
 }
 if(modal!=='replace'||run.charms.length!==3||!Number.isInteger(slot)||slot<0||slot>2)return;
 const old=run.charms[slot],refund=sellValue(CHARMS[old].cost),net=Math.max(0,q.cost-refund);
 if(run.coins<net)return;
 run.coins-=net;item.sold=true;
 if(old===12)run.shuangxiu=0;
 run.charms[slot]=id;
 sample('charm',.5);render();
 shop('已购入「'+q.name+'」，折抵「'+CHARMS[old].name+'」−'+refund+' 点，实付 '+net+' 点')
}
function decoTitle(){
 for(const e of $('content').querySelectorAll('.pixelName'))pixelText(e,30,'#ffe6ad')
}
function offer(){
 openDialog('offer','开局择符');
 const title='免费三选一 · 本次试炼仅赠此符，后续可在黑市购买';
 $('content').innerHTML='<div class="offerIntro">'+title+'</div><div id="choices"></div>';
 for(const id of offers){
  const q=CHARMS[id],b=button('choices','',()=>acceptCharm(id),'pickCard grade'+q.tier);
  b.dataset.charm=id;
  b.innerHTML='<div class="paperArt">'+pict('seal',id)+'</div><div class="paperCopy"><div class="gradeLabel">'+GRADES[q.tier]+'符箓</div><b class="pixelName">'+q.name+'</b><div class="charmDesc">'+q.desc+'</div><span class="take">收下符箓  ▸</span></div>';
 }
 decoTitle();

 $('choices').firstChild.focus({preventScroll:true})
}
function replaceCharm(item){
 const {id}=item,q=CHARMS[id];
 openDialog('replace','用「'+q.name+'」替换哪一张？');
 $('content').innerHTML='<p class="summary">新符原价 '+q.cost+' 点 · 旧符按原价 50% 折抵（余额 '+run.coins+' 点）。</p><div id="oldList"></div>';
 run.charms.forEach((key,i)=>{
  const oldQ=CHARMS[key],refund=sellValue(oldQ.cost),net=Math.max(0,q.cost-refund),can=run.coins>=net;
  const b=button('oldList','',()=>purchasePaper(item,i),'oldCard');
  b.disabled=!can;
  b.innerHTML=pict('seal',key)+'<b>'+oldQ.name+'</b><span>'+oldQ.desc+'</span><em class="'+(can?'tradeOk':'tradeNo')+'">折抵 −'+refund+' · '+(can?'实付 '+net+' 点':'还差 '+(net-run.coins)+' 点')+'</em>'
 });
 button('actions','返回黑市',()=>shop())
}
function miniDieHTML(el,n,mark='',muted=false,big=false,plain=false){
 const cls=muted?'muted':plain?'plainDie':'';
 return '<span class="miniDie'+(big?' big':'')+(mark?' markedDie':'')+'" data-mark="'+mark+'"><img'+(cls?' class="'+cls+'"':'')+' src="'+ART.dices[el+'-'+n]+'" alt="'+(plain?n+'点':el+n)+'"></span>'
}
const POINT_NAMES=new Set(Object.values(POINT).map(x=>x[0]));
function handDemoHTML(key){
 const ex=EXAMPLES[key];if(!ex)return '';
 const [dice,num]=ex,isPoint=POINT_NAMES.has(key);
 return '<div class="demoRow"><span class="demoTag">'+key+'</span><div class="demoDice">'+
  dice.split(' ').map((v,i)=>miniDieHTML(v[0],+v[1],'',i>=num,false,isPoint)).join('')+'</div></div>'
}
function charmDemoHTML(id){
 switch(id){
  case 0:return handDemoHTML('一对')+handDemoHTML('两对');
  case 1:return handDemoHTML('三同点')+handDemoHTML('四同点');
  case 2:return handDemoHTML('五行齐全');
  case 4:return handDemoHTML('顺子')+'<div class="demoRow"><span class="demoTag">顺子+五行齐全</span><div class="demoDice">'+
   ['金1','木2','水3','火4','土5'].map(v=>miniDieHTML(v[0],+v[1])).join('')+'</div></div>';
  case 5:return handDemoHTML('五同属性');
  case 8:return '<div class="demoRow"><span class="demoTag">五点互异</span><div class="demoDice">'+
   ['金1','木2','水3','火4','土6'].map(v=>miniDieHTML(v[0],+v[1],'',false,false,true)).join('')+'</div><span class="demoArrow">➔ 顺子</span></div>';
  case 10:return '<div class="demoRow"><span class="demoTag">高点加伤</span><div class="demoDice">'+
   miniDieHTML('金',5,'',false,false,true)+miniDieHTML('火',6,'',false,false,true)+miniDieHTML('水',5,'',false,false,true)+miniDieHTML('木',6,'',false,false,true)+'</div></div>';
  case 12:return handDemoHTML('两对');
  case 13:return '<div class="demoRow"><span class="demoTag">全奇 / 全偶</span><div class="demoDice">'+
   ['金1','木3','水5','火1','土3'].map(v=>miniDieHTML(v[0],+v[1],'',false,false,true)).join('')+'</div></div>';
  case 14:return handDemoHTML('属性三带二')+handDemoHTML('四同属性');
  case 15:return handDemoHTML('三带二')+handDemoHTML('四同点');
  case 16:return '<div class="demoRow"><span class="demoTag">两对转化</span><div class="demoDice">'+
   ['木1','土1','水5','金5','火3'].map((v,i)=>miniDieHTML(v[0],+v[1],'',i>=4,false,true)).join('')+'</div><span class="demoArrow">➔ 三带二</span></div>';
  case 17:return '<div class="demoRow"><span class="demoTag">四同转化</span><div class="demoDice">'+
   ['木1','木3','木4','木6'].map(v=>miniDieHTML(v[0],+v[1])).join('')+miniDieHTML('金',1,'',true)+'</div><span class="demoArrow">➔ 五同属性</span></div>';
  default:return '';
 }
}
function relicSpellDemoHTML(id){
 switch(id){
  case 0:return '<div class="demoRow"><span class="demoTag">复制点数</span>'+miniDieHTML('金',2,'',false,false,true)+miniDieHTML('火',6,'',false,false,true)+'<span class="demoArrow">➔</span>'+miniDieHTML('金',6,'玄',false,false,true)+miniDieHTML('火',6,'',false,false,true)+'</div>';
  case 1:return '<div class="demoRow"><span class="demoTag">翻转点数</span>'+miniDieHTML('金',1,'',false,false,true)+'<span class="demoArrow">↔</span>'+miniDieHTML('金',6,'术',false,false,true)+miniDieHTML('木',2,'',false,false,true)+'<span class="demoArrow">↔</span>'+miniDieHTML('木',5,'术',false,false,true)+miniDieHTML('水',3,'',false,false,true)+'<span class="demoArrow">↔</span>'+miniDieHTML('水',4,'术',false,false,true)+'</div>';
  case 2:return '<div class="demoRow"><span class="demoTag">互换(五行不变)</span>'+miniDieHTML('金',2)+miniDieHTML('水',6)+'<span class="demoArrow">➔</span>'+miniDieHTML('金',6,'术')+miniDieHTML('水',2,'术')+'</div>';
  case 3:return '<div class="demoRow"><span class="demoTag">点数 ±1</span>'+miniDieHTML('木',4,'',false,false,true)+'<span class="demoArrow">➔</span>'+miniDieHTML('木',3,'术',false,false,true)+' / '+miniDieHTML('木',5,'术',false,false,true)+'</div>';
  case 4:return '<div class="demoRow"><span class="demoTag">改五行</span>'+miniDieHTML('金',5)+miniDieHTML('木',4)+'<span class="demoArrow">➔</span>'+miniDieHTML('火',5,'术')+miniDieHTML('火',4,'术')+'</div>';
  case 5:return '<div class="demoRow"><span class="demoTag">归元</span>'+miniDieHTML('金',2)+miniDieHTML('木',4)+miniDieHTML('火',6)+'<span class="demoArrow">➔</span>'+miniDieHTML('火',6,'术')+miniDieHTML('火',4,'术')+miniDieHTML('火',6)+'</div>';
  default:return '';
 }
}
function armSellButton(label,fn){
 let armed=false,timer=0;
 const b=button('actions',label,()=>{
  if(!armed){
   armed=true;b.classList.add('armed');b.textContent='确认出售？';tick(0,true);
   clearTimeout(timer);timer=setTimeout(()=>{if(!b.isConnected)return;armed=false;b.classList.remove('armed');b.textContent=label},3000);
   return;
  }
  clearTimeout(timer);fn();
 },'sellAction');
 return b;
}
function inspectCharm(id){
 if(busy||modal||dragging)return;
 const slot=run.charms.indexOf(id),q=CHARMS[id],refund=sellValue(q.cost),demo=charmDemoHTML(id);
 openDialog('info',q.name,true);
 const extraNote=id===6?(s.pair?'已蓄势，下次出手总倍率 ×1.5':'留下一对存骰可蓄势')
  :id===7?('当前连击加成 +'+s.chain*2+' 倍率')
  :id===11?('当前持币加成 +'+Math.min(10,Math.floor((run.coins||0)/10)*2)+' 倍率')
  :id===12?('本轮试炼已永久累积 +'+(run.shuangxiu||0)+' 倍率'):'';
 $('content').innerHTML='<div class="insight grade'+q.tier+'">'+pict('seal',id)+'<div><b class="gradeLabel">'+GRADES[q.tier]+'符箓 · 原价 '+q.cost+' 点</b><p>'+q.desc+'</p>'+
 (extraNote?'<small>'+extraNote+'</small>':'')+'</div></div>'+(demo?'<div class="demoBox">'+demo+'</div>':'');
 if(slot>=0)armSellButton('出售 · +'+refund+' 点',()=>sellCharm(slot,false));
 button('actions','知道了',dismiss,'primary')
}
function inspectShopItem(kind,obj,ownedSlot){
 if(modal!=='shop')return;
 if(kind==='charm'){
  const id=ownedSlot!==undefined?run.charms[ownedSlot]:obj.id,q=CHARMS[id],demo=charmDemoHTML(id);
  openDialog('shopInfo',q.name,true);
  const extra=id===12?'本轮试炼已累积 +'+(run.shuangxiu||0)+' 倍率':id===11?'当前持币加成 +'+Math.min(10,Math.floor((run.coins||0)/10)*2)+' 倍率':'';
  $('content').innerHTML='<div class="insight grade'+q.tier+'">'+pict('seal',id)+'<div><b class="gradeLabel">'+GRADES[q.tier]+'符箓 · '+q.cost+' 点（回收 +'+sellValue(q.cost)+' 点）</b><p class="bigDesc">'+q.desc+'</p>'+(extra?'<small>'+extra+'</small>':'')+'</div></div>'+(demo?'<div class="demoBox">'+demo+'</div>':'');
  if(ownedSlot!==undefined){
   armSellButton('出售 · +'+sellValue(q.cost)+' 点',()=>sellCharm(ownedSlot,true));
  }
  button('actions','返回黑市',()=>shop());
  if(ownedSlot===undefined&&!obj.sold){
   const full=run.charms.length===3,canBuy=!run.charms.includes(id)&&(full?run.coins+maxCharmTradeIn()>=q.cost:run.coins>=q.cost);
   const b=button('actions',full?'折抵替换 ('+q.cost+' 点)':'购买 ('+q.cost+' 点)',()=>{modal='shop';purchasePaper(obj)},'primary');
   b.disabled=!canBuy;
  }
 }else if(kind==='scroll'){
  const q=SCROLLS[obj.id];
  const demos=Object.keys(q.boost).map(handDemoHTML).join('');
  openDialog('shopInfo',q.name,true);
  $('content').innerHTML='<div class="insight">'+pict('scroll',q.id)+'<div><b class="gradeLabel">悟道卷 · 消耗品 · '+q.cost+' 点</b><p class="bigDesc">购入后立即消耗，永久升级对应牌型（当前已研习 ×'+run.levels[q.id]+'）：<br><b>'+q.summary+'</b></p></div></div><div class="demoBox">'+demos+'</div>';
  button('actions','返回黑市',()=>shop());
  if(!obj.sold){
   const b=button('actions','悟道 · '+q.cost+' 点',()=>{
    if(obj.sold||run.coins<q.cost)return;
    run.coins-=q.cost;run.levels[q.id]++;obj.sold=true;tick(4,true);render();
    shop('已研习「'+q.name+'」：'+q.summary);
   },'primary');
   b.disabled=run.coins<q.cost;
  }
 }else if(kind==='relic'){
  const isOwned=ownedSlot==='owned',q=RELICS[isOwned?run.bag:obj.id];
  const sp=q.refineSpec,sampleN=Array.isArray(sp.n)?sp.n[0]:sp.n;
  const holding=RELICS[run.bag],oldRef=holding?sellValue(holding.cost):0,eqCost=Math.max(0,q.cost-oldRef);
  openDialog('shopInfo',q.name,true);
  $('content').innerHTML='<div class="insight grade'+q.tier+'">'+pict('gem',q.id)+'<div><b class="gradeLabel">'+GRADES[q.tier]+'法器 · '+q.cost+' 点（回收 +'+sellValue(q.cost)+' 点）</b>'+
   '<p class="bigDesc">购入时在「装备」与「炼化」中二选一。</p></div></div>'+
   '<div class="detailCard"><h4>✦ 装备为随身法器（每局免费施法 1 次）</h4><p>装备后每局战斗都可免费施法 1 次，下局自动恢复；不可再炼化，可随时半价出售（+'+sellValue(q.cost)+' 点）。<br><b>法术：</b>'+q.spell+'</p>'+relicSpellDemoHTML(q.id)+'</div>'+
   '<div class="detailCard refineCard"><h4>✦ 直接炼化入池（不占法器位 · 永久加入灵骰）</h4><div class="refinePreview">'+miniDieHTML('火',sampleN,sp.mark,false,true,false)+'<div><p>'+q.refineDesc+'</p><small>灵骰将永久加入你的试炼骰池，每次抽到并打出计分均自动触发灵印加成。</small></div></div></div>';
  if(isOwned){
   armSellButton('出售 · +'+sellValue(q.cost)+' 点',()=>sellRelic(true));
  }
  button('actions','返回黑市',()=>shop());
  if(!isOwned&&!obj.sold){
   const eqBtn=button('actions',(holding?'折抵换装':'装备')+' · '+eqCost+' 点',()=>{
    if(obj.sold||run.bag===q.id||run.coins<eqCost)return;
    run.coins-=eqCost;run.bag=q.id;s.bagUsed=false;obj.sold=true;tick(1,true);render();
    shop('已装备「'+q.name+'」，每局可免费施法 1 次。');
   },'primary');
   eqBtn.disabled=run.bag===q.id||run.coins<eqCost;
   const rfBtn=button('actions','炼化入池 · '+q.cost+' 点',()=>{
    if(obj.sold||run.coins<q.cost)return;
    pickSpiritElement(obj);
   },'buyRefine');
   rfBtn.disabled=run.coins<q.cost;
  }
 }
}
function result(){
 const lost=s.phase==='lost',n=s.index+1,st=stageAt(s.index),next=stageAt(n),r=s.receipt;
 const grandClear=!lost&&n===CLEAR_STAGE;
 openDialog('result',lost?'第 '+n+' 局 · 挑战失败':grandClear?'问道圆满 · 40 关通关！':'第 '+n+' 局 · 驱邪成功');
 const luckSum=s.gains.filter(g=>g.value>0).reduce((v,x)=>v+x.value,0);
 const clearBanner=grandClear?('<div class="grandClearBox"><div class="grandTitle">✦ 八重秘境尽破 · 证道功成 ✦</div><p>已历忘川渡口至幽冥鬼殿全部八重秘境，斩尽 40 关妖魔！</p><div class="grandStats"><span>最高单手伤害 <b>'+(run.bestHit||s.damage)+'</b></span><span>已装符箓 <b>'+run.charms.length+' / 3</b></span><span>试炼骰池 <b>'+(30+(run.extraDice||[]).length)+' 颗</b></span></div></div>'):'';
 $('content').innerHTML=clearBanner+'<p class="summary">'+(lost?st.name+' 还剩 '+s.enemyHP+' 血':'成功驱除'+st.name)+'</p>'+
 '<p>出手 '+s.used+' 次　累计伤害 '+s.damage+' / '+st.hp+'</p>'+
 (lost?'<p class="details">重试将恢复本局开战前的血量、购买点与物品，重新洗骰。</p>':
 '<div class="receipt"><div>过关 <b>+ '+r.base+'</b></div><div>余血奖励 <b>+ '+r.bonus+'</b></div>'+(r.bossBonus?'<div>鬼王悬赏 <b>+ '+r.bossBonus+'</b></div>':'')+'<div>摇骰奖励 <b>+ '+luckSum+'</b></div></div>'+
 '<p class="gainline"><span><i class="coin"></i> 购买点余额 '+run.coins+'</span><span>血量 '+s.hp+' → '+r.nextHP+' / 5</span></p>'+
 '<p class="details">'+(grandClear?'继续挑战将保留全部构筑进入「无尽模式 · 星陨剑墟」（第 41 局起）。':('下一局　'+next.name+' · '+next.hp+' 血'+(next.sceneId!==st.sceneId?' · 踏入新境【'+next.sceneName+'】':'')+(n%3===0?'　黑市现已开放':'')))+'</p>');
 for(const b of $('content').querySelectorAll('.receipt b'))pixelText(b,17,'#ffdb94',1);
 button('actions','本局详情',()=>details('log'));
 if(lost||grandClear)button('actions','重新开局',newRun);
 button('actions',lost?'重试本局':grandClear?'再入无尽 · 第 41 局':n%3===0?'前往黑市':'进入下一局',()=>{
  if(modal!=='result')return;
  if(lost){run=JSON.parse(checkpoint);enter(s.index);return}
  if(n%3===0){
   papers=charmChoices(run.charms).map(id=>({id,sold:false}));
   stock=curioChoices(run.shopSlots||3);
   healedInShop=false;shopRerolls=0;shop()}
  else enter(n)
 },'primary').focus({preventScroll:true})
}
function finishRefine(goods,chosenEl,chosenN){
 const q=RELICS[goods.id];
 if(goods.sold||run.coins<q.cost)return;
 run.coins-=q.cost;goods.sold=true;
 const die=makeSpiritDie(q.id,run,chosenEl,chosenN);
 run.extraDice=run.extraDice||[];run.extraDice.push(die);run.nextDieId=(run.nextDieId||1)+1;
 sample('charm',.48,1.15);tick(5,true);render();
 shop('炼化成功！已永久加入灵骰 '+die.el+die.n+'【'+die.mark+'】（骰池共 '+(30+run.extraDice.length)+' 颗，可在左侧查看）')
}
function pickSpiritElement(goods){
 const q=RELICS[goods.id],sp=q.refineSpec;
 let chosenN=sp.n;
 openDialog('pickEl','炼化「'+q.name+'」· '+(sp.chooseN?'自选点数与五行':'选择灵骰五行'),true);
 $('content').innerHTML='<div class="insight">'+pict('gem',q.id)+'<div><h3>'+GRADES[q.tier]+'法器 · 炼化入池</h3><p class="bigDesc">'+q.refineDesc+'</p><p class="details">花费 '+q.cost+' 点 · '+(sp.chooseN?'先选点数，再点击下方五行灵骰入池：':'点击下方想要加入骰池的真实灵骰：')+'</p></div></div>'+(sp.chooseN?'<div id="numPick"></div>':'')+'<div id="elPick"></div>';
 function drawElChoices(){
  const wrap=$('elPick');wrap.replaceChildren();
  for(const el of ELEMENTS){
   const b=button('elPick','',()=>finishRefine(goods,el,chosenN),'elChoice');
   b.dataset.el=el;
   b.innerHTML=miniDieHTML(el,chosenN,sp.mark,false,true)+'<span>'+el+' · '+chosenN+'点</span>';
  }
 }
 if(sp.chooseN){
  for(const num of sp.chooseN){
   const nb=button('numPick','',()=>{
    dieClickSfx('pick');chosenN=num;
    for(const x of $('numPick').children)x.classList.toggle('active',+x.dataset.n===chosenN);
    drawElChoices();
   },'numChoice'+(num===chosenN?' active':''));
   nb.dataset.n=num;
   nb.innerHTML=miniDieHTML('金',num,'',false,false,true)+'<span>'+num+'点</span>';
  }
 }
 drawElChoices();
 button('actions','返回黑市',()=>shop())
}
function openShopPool(){
 if(modal!=='shop')return;
 const extra=run.extraDice||[],pool=runPool(run);
 const markDesc=m=>m==='仙'?'独立 ×1.5':m==='玄'?'+25点 +3倍':'+2倍';
 openDialog('shopPool','当前试炼骰池 · 共 '+pool.length+' 颗');
 const addedHTML=extra.length
  ?'<div class="poolAddedGrid">'+extra.map(d=>'<div class="poolDieCard" data-mark="'+d.mark+'">'+miniDieHTML(d.el,d.n,d.mark,false,true)+'<div><b>'+d.el+d.n+'<em>【'+d.mark+'】</em></b><small>'+markDesc(d.mark)+'</small><span>'+d.origin+'</span></div></div>').join('')+'</div>'
  :'<p class="poolEmpty">暂未炼化新灵骰 · 可在黑市炼化法器，向骰池永久加入带灵印的专属灵骰。</p>';
 const rowsHTML=ELEMENTS.map(el=>{
  const list=pool.filter(d=>d.el===el).sort((a,b)=>a.n-b.n||(a.mark?1:0)-(b.mark?1:0));
  const extraCnt=list.filter(d=>d.mark).length;
  return '<div class="poolElemRow"><div class="poolElemTag" data-el="'+el+'"><b>'+el+'</b><small>'+list.length+' 颗'+(extraCnt?' (+'+extraCnt+')':'')+'</small></div><div class="poolElemDice">'+
   list.map(d=>miniDieHTML(d.el,d.n,d.mark||'',false,false,false)).join('')+'</div></div>';
 }).join('');
 $('content').innerHTML=
  '<div class="poolSection"><h3>✦ 已新加灵骰（'+extra.length+' 颗）</h3>'+addedHTML+'</div>'+
  '<div class="poolSection"><h3>✦ 完整试炼骰池分布（基础 30 颗 ＋ 新加 '+extra.length+' 颗）</h3><div class="poolRows">'+rowsHTML+'</div></div>'+
  '<p class="details poolHint">提示：骰池明细仅在黑市开放查看，便于规划炼化方向；战斗中仅显示剩余颗数。</p>';
 button('actions','返回黑市',()=>shop(),'primary').focus({preventScroll:true});
}
function shop(message=''){
 openDialog('shop','黑市 · 第 '+(s.index+1)+' 局后');
 const holding=RELICS[run.bag],hCost=healCost(run),slots=run.shopSlots||3,extraN=(run.extraDice||[]).length;
 const hpBars=[0,1,2,3,4].map(i=>'<i class="'+(i<run.hp?'live':'')+'"></i>').join('');
 $('content').innerHTML=
  '<div class="shopLayout">'+
   '<div id="shopSelf">'+
    '<div class="shopHero">'+
     '<div class="heroPortrait"><img alt="" src="'+ART.tao+'"></div>'+
     '<div class="heroStats">'+
      '<div class="heroRow"><strong>道士</strong><span>血量 '+run.hp+' / 5</span></div>'+
      '<div class="shopHpBar">'+hpBars+'</div>'+
      '<div class="heroPurse"><i class="coin"></i> <b>'+run.coins+'</b> <small>购买点</small></div>'+
      '<div class="heroDeckRow"><span class="heroDeck">骰池 '+(30+extraN)+' 颗'+(extraN?' <em>(+'+extraN+'灵)</em>':'')+'</span><button class="viewPoolBtn" type="button">查看骰池</button></div>'+
     '</div>'+
    '</div>'+
    '<div class="selfBlock"><h4><span>已装符箓</span><small>'+run.charms.length+' / 3 · 可半价出售</small></h4><div id="shopCharms"></div></div>'+
    '<div class="selfBlock"><h4><span>随身法器</span><small>'+(holding?GRADES[holding.tier]+' · 每局 1 次':'空置')+'</small></h4><div id="shopRelic"></div></div>'+
    '<div id="healLine">'+pict('pill',0)+'<div class="footInfo"><b>回春丹 +1 血</b><small>限购 1 次 · 购后 +'+HEAL_STEP+'</small></div></div>'+
   '</div>'+
   '<div id="shopShelf">'+
    '<div class="shelfHead">'+pict('lamp',0)+'<span>符箓货架（16 / 21 / 26 点 · 满槽可半价折抵）</span>'+pict('lamp',0)+'</div>'+
    '<div id="papers"></div>'+
    '<div class="shelfHead"><span>奇珍货架 · 悟道卷与法器混池（已开 '+slots+' / 5 槽）</span></div>'+
    '<div id="wares"></div>'+
    '<div id="marketMsg" role="status"></div>'+
   '</div>'+
  '</div>';
 txt('marketMsg',message);
 pixelText($('content').querySelector('.heroPurse b'),21,'#ffda7c',1);
 $('content').querySelector('.viewPoolBtn').onclick=openShopPool;

 // 左侧：已装符箓列表（点击看详情，右侧按钮随时半价出售）
 const sc=$('shopCharms');
 for(let i=0;i<3;i++){
  const id=run.charms[i];
  if(id===undefined){
   const empty=document.createElement('div');empty.className='ownedSlot empty';empty.textContent='空符槽';sc.append(empty);continue;
  }
  const q=CHARMS[id],ref=sellValue(q.cost),row=document.createElement('div');
  row.className='ownedSlot clickable grade'+q.tier;
  row.innerHTML=pict('seal',id)+'<div><b>'+q.name+'</b><small>'+GRADES[q.tier]+(id===12?' · 已积 +'+(run.shuangxiu||0)+'倍':' · 点看详情')+'</small></div>';
  row.onclick=e=>{if(!e.target.closest('button'))inspectShopItem('charm',null,i)};
  const sb=document.createElement('button');sb.className='sellCharmBtn';sb.dataset.slot=i;
  sb.textContent='售 +'+ref;sb.title='出售'+q.name+'，获得 '+ref+' 购买点';
  sb.onclick=()=>sellCharm(i,true);
  row.append(sb);sc.append(row);
 }

 // 左侧：随身法器状态（点击看详情，可半价出售，不可炼化）
 const sr=$('shopRelic');
 if(holding){
  const ref=sellValue(holding.cost),row=document.createElement('div');
  row.className='ownedRelic clickable grade'+holding.tier;
  row.innerHTML=pict('gem',holding.id)+'<div><b>'+holding.name+'</b><small>每局免费施法 1 次 · 点看详情</small></div>';
  row.onclick=e=>{if(!e.target.closest('button'))inspectShopItem('relic',null,'owned')};
  const sb=document.createElement('button');sb.className='sellRelicBtn';
  sb.textContent='售 +'+ref;sb.title='出售'+holding.name+'，获得 '+ref+' 购买点';
  sb.onclick=()=>sellRelic(true);
  row.append(sb);sr.append(row);
 }else{
  sr.innerHTML='<div class="ownedSlot empty">法器位空闲 · 装备后每局施法 1 次</div>';
 }

 // 左侧底：回春丹
 const healBtn=document.createElement('button');
 healBtn.className='buyHeal';
 healBtn.disabled=healedInShop||run.hp>=5||run.coins<hCost;
 healBtn.innerHTML=healedInShop?'已购':run.hp>=5?'满血':'<i class="coin"></i> '+hCost;
 healBtn.onclick=()=>{
  if(modal!=='shop'||healedInShop||run.hp>=5||run.coins<hCost)return;
  run.coins-=hCost;run.hp++;s.hp=run.hp;run.heals=(run.heals||0)+1;healedInShop=true;
  sample('charm',.42,1.18);tick(4,true);render();
  shop('已服下回春丹，血量恢复至 '+run.hp+' / 5（下次疗伤需 '+healCost(run)+' 点）');
 };
 $('healLine').append(healBtn);

 // 右侧上排：3 张符箓（点击卡片弹出大字详情 + 骰面示例）
 const maxTrade=maxCharmTradeIn();
 for(const item of papers){
  const q=CHARMS[item.id],box=document.createElement('div');
  box.className='paperSale clickable grade'+q.tier;box.style.setProperty('--hue',palettes[q.tier][2]);
  box.innerHTML=pict('seal',q.id)+'<div><h3>'+q.name+'</h3><small>'+GRADES[q.tier]+'符箓 · 点击看详情</small></div><p>'+q.desc+'</p>';
  box.onclick=e=>{if(!e.target.closest('button'))inspectShopItem('charm',item)};
  const full=run.charms.length===3;
  const canBuy=!item.sold&&!run.charms.includes(q.id)&&(full?run.coins+maxTrade>=q.cost:run.coins>=q.cost);
  const b=document.createElement('button');b.className='buyCharm';b.dataset.charm=q.id;b.disabled=!canBuy;
  b.innerHTML=item.sold?'已售出':'<i class="coin"></i> '+q.cost+'　'+(!canBuy?'点数不足':full?'折抵替换':'购买');
  b.onclick=()=>purchasePaper(item);box.append(b);$('papers').append(box);
 }

 // 右侧中排：5 列奇珍货架（缩略卡精简大字 + 点击看大字详情与骰面演示）
 for(const goods of stock){
  const box=document.createElement('div');
  if(goods.kind==='scroll'){
   const q=SCROLLS[goods.id];
   box.className='ware isScroll clickable';box.style.setProperty('--hue','#79efb6');
   box.innerHTML=pict('scroll',q.id)+'<div class="wareHead"><h3>'+q.name+'</h3><small>悟道卷 · 永久升级</small></div>'+
    '<p class="scrollDesc">'+q.summary+'</p><span class="tapHint">点击看牌型示例</span>';
   box.onclick=e=>{if(!e.target.closest('button'))inspectShopItem('scroll',goods)};
   const btn=document.createElement('button');
   btn.className='buy buyScroll';btn.dataset.scroll=q.id;
   btn.disabled=goods.sold||run.coins<q.cost;
   btn.innerHTML=goods.sold?'已售出':'<i class="coin"></i> '+q.cost+'　'+(run.coins<q.cost?'不足':'悟道');
   btn.onclick=()=>{
    if(modal!=='shop'||goods.sold||run.coins<q.cost)return;
    run.coins-=q.cost;run.levels[q.id]++;goods.sold=true;tick(4,true);render();
    shop('已研习「'+q.name+'」：'+q.summary);
   };
   box.append(btn);
  }else{
   const q=RELICS[goods.id],sp=q.refineSpec,sampleN=Array.isArray(sp.n)?sp.n[0]:sp.n;
   const refineTag=sp.chooseN?(sp.chooseN.length===2?'3/4点':'1~6点'):sampleN+'点';
   box.className='ware isRelic clickable grade'+q.tier;box.style.setProperty('--hue',palettes[q.tier][2]);
   box.innerHTML=pict('gem',q.id)+'<div class="wareHead"><h3>'+q.name+'</h3><small>'+GRADES[q.tier]+'法器</small></div>'+
    '<div class="relicBrief"><div><b>装备</b> 每局施法 1 次</div><div class="briefDie"><b>炼化</b> '+miniDieHTML('火',sampleN,sp.mark,false,false,false)+' <span>'+refineTag+'【'+sp.mark+'】</span></div></div>'+
    '<span class="tapHint">点击查看技能详情</span>';
   box.onclick=e=>{if(!e.target.closest('button'))inspectShopItem('relic',goods)};
   const btns=document.createElement('div');btns.className='wareBtns';
   const oldRef=holding?sellValue(holding.cost):0;
   const eqCost=Math.max(0,q.cost-oldRef);
   const eq=document.createElement('button');eq.className='buy buyEquip';eq.dataset.item=q.id;
   const sameHeld=run.bag===q.id;
   eq.disabled=goods.sold||sameHeld||run.coins<eqCost;
   eq.innerHTML=goods.sold?'已售':sameHeld?'已装':'<i class="coin"></i> '+eqCost+' '+(holding?'换装':'装备');
   eq.onclick=()=>{
    if(modal!=='shop'||goods.sold||run.bag===q.id||run.coins<eqCost)return;
    run.coins-=eqCost;run.bag=q.id;s.bagUsed=false;goods.sold=true;tick(1,true);render();
    shop('已装备「'+q.name+'」'+(holding?'（旧法器折抵 −'+oldRef+' 点，实付 '+eqCost+' 点）':'，每局可免费施法 1 次。'));
   };
   const rf=document.createElement('button');rf.className='buy buyRefine';rf.dataset.refine=q.id;
   rf.disabled=goods.sold||run.coins<q.cost;
   rf.innerHTML=goods.sold?'已售':'<i class="coin"></i> '+q.cost+' 炼化';
   rf.onclick=()=>{
    if(modal!=='shop'||goods.sold||run.coins<q.cost)return;
    pickSpiritElement(goods);
   };
   btns.append(eq,rf);box.append(btns);
  }
  $('wares').append(box);
 }
 // 锁定槽位（补齐至 5 列）
 for(let k=slots;k<5;k++){
  const box=document.createElement('div');box.className='ware lockedSlot';
  const isNext=k===slots,uCost=SLOT_UNLOCK_COST[k-3];
  box.innerHTML=pict('lock',0)+'<h3>秘宝封槽</h3><p>'+(isNext?'本轮试炼永久扩容至 '+(k+1)+' 格奇珍，并立刻刷出新货。':'解锁第 '+k+' 槽后可开启此槽位。')+'</p>';
  const btn=document.createElement('button');btn.className='unlockSlot';
  btn.disabled=!isNext||run.coins<uCost;
  btn.innerHTML=isNext?('<i class="coin"></i> '+uCost+' 解锁'):'暂未开启';
  btn.onclick=()=>{
   if(modal!=='shop'||run.shopSlots!==k||run.coins<uCost)return;
   run.coins-=uCost;run.shopSlots=k+1;
   const added=curioChoices(1,stock);
   stock.push(...added);
   sample('charm',.4,1.25);tick(5,true);render();
   shop('已永久解锁第 '+(k+1)+' 个奇珍货位，新奇珍已上架！');
  };
  box.append(btn);$('wares').append(box);
 }

 const rCost=shopRerollCost();
 const rerollBtn=button('actions','','','rerollShop');
 rerollBtn.innerHTML='刷新黑市 <i class="coin"></i> '+rCost;
 rerollBtn.disabled=run.coins<rCost;
 rerollBtn.onclick=()=>{
  if(modal!=='shop'||run.coins<rCost)return;
  run.coins-=rCost;shopRerolls++;
  papers=charmChoices(run.charms).map(id=>({id,sold:false}));
  stock=curioChoices(run.shopSlots||3);
  clatter();tick(3,true);render();
  shop('已刷新符箓与奇珍货架（下次刷新需 '+shopRerollCost()+' 点）');
 };
 button('actions','离开黑市 · 下一局',()=>enter(s.index+1),'primary');
 $('content').focus({preventScroll:true})
}
$('bag').onclick=()=>{
 if(busy||modal||dragging)return;
 const q=RELICS[run.bag];
 if(!q){details('items');return}
 const ref=sellValue(q.cost);
 openDialog('bag',q.name,true);
 $('content').innerHTML='<div class="insight grade'+q.tier+'">'+pict('gem',q.id)+'<div><b class="gradeLabel">'+GRADES[q.tier]+'法器 · 每局免费施法 1 次</b><h3>施法效果（仅本轮）</h3><p>'+q.spell+'</p><small>'+(s.bagUsed?'本局已施法，下一局自动恢复。':s.phase==='choose'?'当前可立即施法。':'摇出 5 颗新骰后可以施法。')+'</small></div></div><p class="details">已装备的法器不可炼化，每局可免费施法 1 次；不想要时可按半价出售。</p>';
 armSellButton('出售 · +'+ref+' 点',()=>sellRelic(false));
 button('actions','暂不使用',dismiss);
 button('actions',s.bagUsed?'本局已施法':'施法',()=>targetSpell(q),'primary castSpell').disabled=s.phase!=='choose'||s.bagUsed
};
function makeTiles(dice,click){
 const list=$('targetDice');
 for(const d of dice){
  const b=button('targetDice','',()=>{dieClickSfx('pick');click(d)},'spellTile');b.dataset.uid=d.id;
  const group=s.keep.some(x=>x.id===d.id)?'存骰':'新骰';
  b.innerHTML='<small>'+(s.selected.includes(d.id)?'已选':group)+'</small>'+miniDieHTML(d.el,d.n,d.mark||'',false,true)+'<span>'+d.el+d.n+'</span><i></i>';
 }
 list.firstChild?.focus({preventScroll:true})
}
function targetSpell(q){
 if(s.phase!=='choose'||run.bag!==q.id||s.bagUsed)return;
 openDialog('spell',q.name+' · 施法');
 const cap=[2,3,2,1,2,3][q.id],flex=q.id===1||q.id===4,group=[];
 let param=null,mods={};
 $('content').innerHTML='<div class="spellHead">'+relicSpellDemoHTML(q.id)+'</div><div id="targetDice"></div><div id="params"></div><div id="predict"></div><small class="details">每局免费施法 1 次（不消耗法器本身），仅本轮生效。</small>';
 button('actions','取消',dismiss);
 const apply=button('actions','确认施法',()=>{
  if(!Object.keys(mods).length||run.bag!==q.id||s.bagUsed)return;
  const logText=group.filter(d=>mods[d.id]).map(d=>{const out={...d,...mods[d.id]};return d.el+d.n+'→'+out.el+out.n}).join(' ');
  s.mods=mods;s.spell=q.name+'　'+logText;
  s.bagUsed=true;dismiss();render();tick(5,true);notify('施法成功 · '+q.name);
  for(const b of document.querySelectorAll('.die.altered'))bounce(b)
 },'primary applySpell');
 function update(){
  for(const b of $('targetDice').children){
   const i=group.findIndex(d=>d.id===b.dataset.uid);
   b.classList.toggle('marked',i>=0);b.lastChild.textContent=i<0?'':i+1;
  }
  $('params').replaceChildren();
  if(group.length&&(q.id===3||q.id===4)){
   for(const x of (q.id===3?[-1,1]:ELEMENTS)){
    const b=button('params','',()=>{dieClickSfx('pick');param=x;update()},'paramDie '+(param===x?'primary':''));
    if(q.id===3){
     const targetN=group[0].n+x;
     b.disabled=targetN<1||targetN>6;
     b.innerHTML=(x===1?'+1':'-1')+(b.disabled?'':miniDieHTML(group[0].el,targetN,'术'));
    }else{
     b.disabled=group.every(d=>d.el===x);
     b.innerHTML=miniDieHTML(x,group[0].n,'术')+'<span>'+x+'</span>';
    }
   }
  }
  const enough=(flex?group.length>0:group.length===cap)&&(![3,4].includes(q.id)||param!==null);
  mods=enough?transformDice(q.id,group,param):{};
  const pairs=group.filter(d=>mods[d.id]).map(d=>{
   const out={...d,...mods[d.id]},mk=out.tempMark==='强术'?'术':out.tempMark||out.mark||'';
   return '<span class="predPair">'+miniDieHTML(d.el,d.n,d.mark||'')+'<b class="demoArrow">➔</b>'+miniDieHTML(out.el,out.n,mk)+'</span>';
  });
  $('predict').innerHTML=pairs.length?pairs.join(''):
   '<span class="predHint">'+(enough?'骰面没有变化，请重新指定':(flex?group.length>0:group.length===cap)?'点选上方变化目标':'点选骰面目标　'+group.length+' / '+(flex?'1~'+cap:cap))+'</span>';
  apply.disabled=!pairs.length
 }
 makeTiles(s.keep.concat(s.fresh).map(visibleDie),d=>{
  const i=group.indexOf(d);
  if(i>=0)group.splice(i,1);else{if(group.length===cap)group.pop();group.push(d)}
  param=null;update()
 });update()
}
function warnLowPool(){
 const count=s.pool.length,maxN=30+(run.extraDice?.length||0),canWash=run.coins>=2;
 const reward=$('toast').hidden?'':$('toast').textContent;
 openDialog('low','骰池不足 5 颗',true);
 $('content').innerHTML='<div class="lowCount"><span>骰池剩余</span><strong>'+count+'</strong><span>/ '+maxN+' 颗</span></div>'+
 '<p>本轮 8 颗骰子已就位，可以继续选骰出手。'+
 (s.redraw?'普通重摇最多还能替换 '+count+' 颗新骰。':'普通重摇次数已用完。')+'</p>'+
 '<p class="details">全部重洗需 2 购买点，可重新投出 3 颗存骰与 5 颗新骰。当前余额 '+run.coins+' 点。</p>'+
 (reward?'<p class="raised">'+reward+'</p>':'');
 pixelText($('content').querySelector('.lowCount strong'),40,'#ffbd66',2);
 if(canWash)button('actions','全部重洗 · 2 点',()=>{dismiss();$('wash').click()},'washNow');
 button('actions','继续选骰',dismiss,'primary').focus({preventScroll:true})
}
function limitedReroll(loose){
 openDialog('limited','选择要重摇的新骰');
 const ids=[];
 $('content').innerHTML='<p>骰池只剩 '+s.pool.length+' 颗，请选 1 至 '+s.pool.length+' 颗重摇。也可以取消后使用「全部重洗」。</p><div id="targetDice"></div>';
 button('actions','取消',dismiss);
 const go=button('actions','重摇',()=>{if(ids.length){s.pickReroll=ids;dismiss();shakeCup('reroll')}},'primary');
 go.disabled=true;
 makeTiles(loose.map(visibleDie),d=>{
  if(ids.includes(d.id))ids.splice(ids.indexOf(d.id),1);
  else if(ids.length<s.pool.length)ids.push(d.id);
  for(const b of $('targetDice').children)b.classList.toggle('marked',ids.includes(b.dataset.uid));
  go.disabled=!ids.length;
 })
}
$('wash').onclick=()=>{
 if(busy||modal||dragging||run.coins<2)return;
 const maxN=30+(run.extraDice?.length||0);
 openDialog('wash','全部重洗',true);
 $('content').innerHTML='<p>花费 <b>2 购买点</b>，将全部 '+maxN+' 颗骰子放回池中，重新投 3 颗存骰和 5 颗新骰。</p><p class="details">清除当前选骰与临时法术。保留血量、伤害、符箓、法器冷却与普通重摇次数。余额 '+run.coins+' → '+(run.coins-2)+'</p>';
 button('actions','取消',dismiss);
 button('actions','确认重洗',async()=>{
  if(busy||modal!=='wash'||run.coins<2)return;
  run.coins-=2;s.gains.push({source:'全部重洗',value:-2,names:'洗骰费用'});
  s.keep=[];s.fresh=[];s.selected=[];s.mods={};s.spell=null;s.pool=shuffle(runPool(run));s.phase='seed';
  dismiss();await shakeCup('seed');await shakeCup('roll')
 },'primary')
};

// 示例按实际骰面 ID 取图。各列按自身的计分范围标亮，互不混用。
const EXAMPLES={
 '五同点':['金4 木4 水4 火4 土4',5],'四同点':['金6 木6 水6 火6 土2',4],
 '三带二':['金3 水3 土3 木5 火5',5],'顺子':['水1 土2 木3 金4 火5',5],
 '三同点':['金2 火2 土2 木4 水6',3],'两对':['木1 土1 水5 金5 火3',4],
 '一对':['火6 水6 土1 木3 金4',2],'散点':['金1 金2 木3 木5 水6',5],
 '五同属性':['水1 水2 水3 水4 水5',5],'四同属性':['木1 木3 木4 木6 金1',4],
 '属性三带二':['土1 土2 土5 火2 火4',5],'五行齐全':['金5 木3 水6 火2 土5',5],
 '三同属性':['火1 火4 火6 金2 木2',3]
};
function scoreTable(){
 function rows(title,set,isElem=false,footer=''){
  return '<div class="scoreCol"><h3>'+title+'</h3>'+Object.values(set).map(([key,n,m])=>{
   const [dice,num]=EXAMPLES[key],[upC,upM]=boosted(key,run),up=upC||upM;
   const icons=dice.split(' ').map((v,i)=>{
    const cls=i>=num?'muted':isElem?'':'plainDie';
    return '<img'+(cls?' class="'+cls+'"':'')+' src="'+ART.dices[v[0]+'-'+v[1]]+'" alt="'+(isElem?v:v[1]+'点')+(i>=num?'不参与该项':'')+'">';
   }).join('');
   const text=isElem?('+'+(n+upC)+'/+'+(m+upM)):((n+upC)+'×'+(m+upM));
   return '<div class="scoreRow"><span>'+key+'</span><div>'+icons+'</div><b class="'+(up?'raised':'')+'">'+text+'</b></div>'
  }).join('')+footer+'</div>'
 }
 return '<div class="scoreGrid">'+rows('点数牌型（基础点×倍率）',POINT,false)+rows('五行牌型（+点 / +倍）',ELEM,true,
 '<div class="legend"><b>左列素色仅看点数，右列彩色看五行</b>，<em>暗灰</em>不参与。<br>计分骰将自身点数(1~6)加进左框；灵印【术】+2倍、【玄】+25点+3倍、【仙】×1.5。<br>点数成型且五行有效触发复合：+2 倍'+(run.charms.includes(9)?'（天地共鸣 ×1.5）':'')+'。<br>纯散点 5 颗皆计点；散点遇有效五行只计五行。'+(run.charms.includes(8)?'缩地成寸已生效。':'')+'</div>')+'</div>'
}
function recordHTML(){
 const list=history.map((h,i)=>'<section><h3>第 '+(i+1)+' 次出手　'+h.score.total+' 伤害</h3><div>'+scoreText(h.score)+'</div><div class="details">原存骰　'+diceText(h.kept)+'<br>新摇骰　'+diceText(h.fresh)+(h.spell?'<br>施法　'+h.spell:'')+'<br>已提交　'+diceText(h.dice)+'<br>留存骰　'+diceText(h.next)+'<br>敌方余血 '+h.enemy+'　道士余血 '+h.hp+'</div></section>').reverse();
 if(s.phase==='choose')list.unshift('<section><h3>本轮待提交</h3>存骰　'+diceText(s.keep.map(visibleDie))+'<br>新骰　'+diceText(s.fresh.map(visibleDie))+'</section>');
 else if(!history.length&&s.keep.length)list.push('<section>初始存骰　'+diceText(s.keep)+'</section>');
 const log=s.gains.map(g=>g.source+'　'+g.names+' '+(g.value>0?'+':'')+g.value).join('<br>');
 return '<h3><i class="coin"></i> 购买点 '+run.coins+'</h3>'+(log?'<p class="details">'+log+'</p>':'')+(list.join('')||'本局尚未出手。')
}
function details(tab){
 openDialog('details',$('cover').hidden?'对局信息 · 第 '+(s.index+1)+' 局':'试炼指南');
 const entries=[['log','骰子记录'],['table','牌型分值'],['items','行囊与灵骰'],['rules','玩法说明']];
 if(!$('cover').hidden)entries.splice(0,1);
 for(const [key,label] of entries)button('tabs',label,()=>details(key),key===tab?'active':'');
 $('content').dataset.tab=tab;
 const extra=run.extraDice||[];
 const inventory=()=>'<h3>已装符箓　'+run.charms.length+' / 3</h3>'+
  (run.charms.length?run.charms.map(id=>'<div class="catalog">'+pict('seal',id)+'<b>'+CHARMS[id].name+'</b><span>'+CHARMS[id].desc+'（可售 +'+sellValue(CHARMS[id].cost)+' 点）</span></div>').join(''):'<p class="details">暂未装备符箓。</p>')+
  '<h3>随身法器　'+(RELICS[run.bag]?RELICS[run.bag].name+'（'+GRADES[RELICS[run.bag].tier]+'）':'空置')+'</h3>'+
  (RELICS[run.bag]?'<div class="catalog gemRow">'+pict('gem',run.bag)+'<b>'+RELICS[run.bag].name+'</b><span>每局免费施法 1 次：'+RELICS[run.bag].spell+'（可售 +'+sellValue(RELICS[run.bag].cost)+' 点）</span></div>':'<p class="details">每三局在黑市装备法器，或在购入时直接炼化向骰池加入永久灵骰。</p>')+
  '<h3>试炼骰池　共 '+(30+extra.length)+' 颗</h3>'+
  '<p class="details">基础 30 颗，已额外炼入 '+extra.length+' 颗灵骰（仅在黑市购买界面可查看灵骰与骰池明细）。</p>'+
  '<h3>悟道卷强化（永久牌型升级）</h3>'+
  SCROLLS.map(q=>'<div class="catalog gemRow">'+pict('scroll',q.id)+'<b>'+q.name+' ×'+run.levels[q.id]+'</b><span>'+q.summary+'</span></div>').join('');
 $('content').innerHTML=tab==='log'?recordHTML():tab==='table'?scoreTable():tab==='items'?inventory():
 '<h3>问道主线与无尽试炼</h3><p>全程共八重秘境（忘川渡口、百鬼夜市、悬棺绝壁、无面神庙、红月荒村、倒悬天宫、星陨剑墟、幽冥鬼殿），每 5 局一幕、逢五出现镇关鬼王。击败第 40 局鬼王即主线通关，第 41 局起可保留全部构筑进入无尽模式。最多 5 格血，敌人存活会反击扣 1 血，胜利后恢复 2 格。</p>'+
 '<h3>八选五与计分（基础点 × 倍率）</h3><p>最终伤害 = 左侧基础点数 × 右侧总倍率。牌型决定基础点与倍率，计分骰把自身实际点数（1~6）加入左框（纯散点 5 颗皆计入）；灵印【术】+2 倍、【玄】+25 点 +3 倍、【仙】独立 ×1.5。复合 +2 倍率；高阶符箓可触发 ×1.5 / ×2 独立乘算。</p>'+
 '<h3>购买点与黑市</h3><p>过关 +7，击杀鬼王额外悬赏 +5，剩余 3、4、5 血再奖 1、2、3 点。单次投出三同 +2，四同 +4，五同 +8，五行齐全 +4，触发时骰子亮起金边并飞入购买点。</p>'+
 '<p>开局免费三选一获赠符箓（全池 18 张）。每 3 局开启全屏黑市：左侧实时展示你的行囊并支持随时按 50% 半价出售旧符或旧法器；右侧含 3 张符箓（16 / 21 / 26 点，满槽支持 50% 折抵替换）与 5 格奇珍货架（初开 3 格混刷悟道卷与凡/灵/仙三阶法器，另 2 格可花 5 / 8 点永久解锁），**点击黑市任意卡片可弹出大字详情与骰面演示**。悟道卷（12~15 点）即买即升牌型；法器（14 / 19 / 25 点）购入时二选一：装备后每局免费施法 1 次（不可再炼化），或直接炼化向骰池永久加入对应品阶的【术 / 玄 / 仙】灵骰！</p><h3>七档道法威力</h3><p>按单次最终伤害施展 7 档招式：400 以下飞剑，400 起御剑阵，750 起焚天诀，1200 起紫霄雷剑，1800 起太虚止时（时停 ①），2800 起九天剑域（时停 ②），4500 起万剑归墟（终极时停 ③）。</p>';
 $('tabs').querySelector('.active').focus({preventScroll:true});
 if(tab==='table')for(const b of $('content').querySelectorAll('.scoreRow b'))pixelText(b,16,b.classList.contains('raised')?'#80e7bf':'#ffdc8b',1);
}
$('menu').onclick=()=>details('log');
$('guide').onclick=()=>details('table');
function openResetConfirm(){
 openDialog('reset','重新开始',true);
 txt('content','将返回第一局，清空所有符箓、法器、灵骰、悟道卷和购买点。');
 button('actions','继续游戏',dismiss).focus({preventScroll:true});button('actions','返回封面',showCover);button('actions','重新开局',newRun,'primary')
}
let tutDone=null;
function openTutorial(onDone=null,step=0){
 tutDone=onDone;
 const die=(el,n,mark='')=>'<span class="miniDie'+(mark?' markedDie':'')+'"'+(mark?' data-mark="'+mark+'"':'')+'><img src="'+ART.dices[el+'-'+n]+'" alt="'+el+n+'"></span>';
 const steps=[
  {
   title:'① 摇骰凑牌 · 八选五出手',
   visual:
    '<div class="tutFlow">'+
     '<div class="tutBox"><span class="tutBadge">步骤 1</span><div class="tutGoldBtn">投骰</div><small>先投 3 颗存骰<br>再摇 5 颗新骰</small></div>'+
     '<span class="tutArrow">→</span>'+
     '<div class="tutBox"><span class="tutBadge">步骤 2</span><div class="tutDiceGroup">'+die('金',6)+die('金',6)+die('土',6)+die('火',5)+die('水',5)+'</div><small>从 8 颗里点选 5 颗<br>凑牌自动出手</small></div>'+
     '<span class="tutArrow">→</span>'+
     '<div class="tutBox"><span class="tutBadge">留存机制</span><div class="tutDiceGroup">'+die('木',4)+die('水',3)+die('土',2)+'</div><small>未选的 3 颗新骰<br>自动留作下轮存骰</small></div>'+
    '</div>',
   points:[
    '开局先点盘中金钮<b>「投骰」</b>掷出 3 颗存骰，再点一次摇出 5 颗新骰；存骰与新骰可自由混选凑满 5 颗出手。',
    '手气不佳时可点盘中<b>「重摇」</b>免费刷新未选新骰，或花 2 购买点点击<b>「全部重洗」</b>换一轮。'
   ]
  },
  {
   title:'② 点数 × 倍率 · 双牌型叠爆',
   visual:
    '<div class="tutFlow">'+
     '<div class="tutBox"><span class="tutBadge">点数 + 五行双成型</span><div class="tutDiceGroup">'+die('火',2)+die('火',3)+die('火',4)+die('火',5)+die('火',6)+'</div><small>顺子 + 五同色 + 复合加倍</small></div>'+
     '<span class="tutArrow">→</span>'+
     '<div class="tutBox tutMath"><div class="tutScorePair"><b class="tGold">156</b><em>×</em><b class="tRed">15</b></div><div class="tutEquals">= <b class="tIce">2,340</b> <span class="tutSpell">太虚止时</span></div><small>分越高火焰越旺 · 1800 起触发三档时停大招</small></div>'+
    '</div>',
   points:[
    '<b>最终伤害 = 基础点数 × 总倍率</b>；点数牌型与五行牌型同时生效，两者皆成触发<b>复合倍率加成</b>！',
    '摇出三同、四同、五同或五行齐全时，还会直接飘落并奖励<b>购买点</b>。'
   ]
  },
  {
   title:'③ 符箓、黑市与灵骰构筑',
   visual:
    '<div class="tutFlow">'+
     '<div class="tutBox"><span class="tutBadge">符箓（最多 3 张）</span><div class="tutIcons">'+pict('seal',0)+pict('seal',9)+pict('seal',15)+'</div><small>叠加点数、倍率<br>或独立 ×1.5 / ×2</small></div>'+
     '<div class="tutBox"><span class="tutBadge">悟道卷</span><div class="tutIcons">'+pict('scroll',0)+pict('scroll',3)+'</div><small>永久升级牌型<br>不占槽位</small></div>'+
     '<div class="tutBox"><span class="tutBadge">法器二选一</span><div class="tutIcons">'+pict('gem',1)+'<span class="tutArrow sm">→</span>'+die('金',6,'仙')+'</div><small>装备每局施法 1 次<br>或炼化为永久灵骰</small></div>'+
    '</div>',
   points:[
    '开局免费三选一获赠符箓；每 <b>3 局</b> 开启黑市，旧符与法器随时可 <b>50% 半价出售或折抵换新</b>。',
    '黑市点击任意卡片可看大字详情与骰面演示，残血时别忘了买<b>回春丹</b>回血。'
   ]
  },
  {
   title:'④ 五回合驱邪 · 八重秘境问道',
   visual:
    '<div class="tutFlow">'+
     '<div class="tutBox"><span class="tutBadge">道士血量 = 出手次数</span><div class="tutHp"><i></i><i></i><i></i><i></i><i></i></div><small>每局最多出手 5 次<br>未击杀遭反击 −1 血</small></div>'+
     '<span class="tutArrow">→</span>'+
     '<div class="tutBox"><span class="tutBadge">八重秘境 · 40 关</span><div class="tutPips"><b></b><b></b><b></b><b></b><b class="boss"></b></div><small>每 5 局镇压鬼王换境<br>破 40 关可战无尽模式</small></div>'+
    '</div>',
   points:[
    '过关自动回复 2 格血并获得购买点；余血越多奖励越高，击杀鬼王还有额外悬赏。',
    '随时可点左下角<b>「牌型规则」</b>查分值表，或在右上角<b>设置 ⚙</b> 重温本教程。'
   ]
  }
 ];
 const cur=steps[step];
 openDialog('tutorial','新手问道指南 · '+(step+1)+' / '+steps.length,true);
 $('content').innerHTML=
  '<div class="tutCard">'+
   '<h3 class="tutHead">'+cur.title+'</h3>'+
   cur.visual+
   '<ul class="tutPoints">'+cur.points.map(p=>'<li>'+p+'</li>').join('')+'</ul>'+
   '<div class="tutDots">'+steps.map((_,i)=>'<i class="'+(i===step?'on':'')+'"></i>').join('')+'</div>'+
  '</div>';
 const finish=()=>{const cb=tutDone;tutDone=null;markTutorialSeen();dismiss();if(cb)cb()};
 const skipBtn=button('actions','跳过教程',finish,'tutSkip');skipBtn.id='tutSkip';
 if(step>0)button('actions','上一步',()=>openTutorial(onDone,step-1));
 if(step<steps.length-1)button('actions','下一步',()=>openTutorial(onDone,step+1),'primary').focus({preventScroll:true});
 else button('actions',onDone?'开始问道':'我知道了',finish,'primary').focus({preventScroll:true});
}
function openSettings(){
 if(busy||modal||dragging)return;
 openDialog('settings','设置',true);
 $('content').innerHTML=
  '<div class="settingsList">'+
   '<div class="settingRow"><div><b>背景音乐</b><small>山门夜战古风配乐</small></div><button id="setMusic" type="button"></button></div>'+
   '<div class="settingRow"><div><b>战斗音效</b><small>摇骰、剑诀、燃火与怪物反击音效</small></div><button id="setSound" type="button"></button></div>'+
   '<div class="settingRow"><div><b>新手问道指南</b><small>图文速览摇骰、双牌型算分与黑市构筑</small></div><button id="setTut" type="button">查看教程</button></div>'+
  '</div>'+
  '<div class="settingsDanger">'+
   '<button id="setCover" type="button">返回封面</button>'+
   '<button id="setReset" type="button" class="dangerBtn">重新开始本轮试炼</button>'+
  '</div>';
 $('setMusic').onclick=toggleMusic;
 $('setSound').onclick=toggleSound;
 $('setTut').onclick=()=>openTutorial(null,0);
 $('setCover').onclick=showCover;
 $('setReset').onclick=openResetConfirm;
 mix();
 button('actions','继续游戏',dismiss,'primary').focus({preventScroll:true});
}
$('settingsBtn').onclick=openSettings;
