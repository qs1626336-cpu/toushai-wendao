let stock=[],offers=[],papers=[],healedInShop=false,shopRerolls=0;
const SHOP_REROLL_BASE=4,SHOP_REROLL_STEP=2;
const shopRerollCost=()=>SHOP_REROLL_BASE+shopRerolls*SHOP_REROLL_STEP;
function closeDialog(){
 if(!modal||['result','offer','shop'].includes(modal))return;
 if(modal==='replace'){shop();return}
 if(isEnd())result();else dismiss()
}
function newRun(){
 $('cover').hidden=true;run=freshRun();enter(0,true)
}
function enter(index,select=false){
 cancelDrag();dismiss();resetLevel(index);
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
function purchasePaper(item,slot){
 const {id}=item,q=CHARMS[id];
 if(!papers.includes(item)||item.sold||run.charms.includes(id)||run.coins<q.cost)return;
 if(slot===undefined){
  if(modal!=='shop')return;
  if(run.charms.length===3){replaceCharm(item);return}
 }else if(modal!=='replace'||run.charms.length!==3||!Number.isInteger(slot)||slot<0||slot>2)return;
 run.coins-=q.cost;item.sold=true;
 const old=run.charms[slot];run.charms[slot??run.charms.length]=id;
 sample('charm',.5);render();shop('已购入'+q.name+(old===undefined?'':'，替换了'+CHARMS[old].name))
}
function decoTitle(){
 for(const e of $('content').querySelectorAll('.pixelName'))pixelText(e,30,'#ffe6ad')
}
function offer(){
 openDialog('offer','开局择符');
 const title='免费选一张 · 本次试炼仅赠此符，后续可在黑市购买';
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
 const {id}=item;
 openDialog('replace','用「'+CHARMS[id].name+'」替换哪一张？');
 $('content').innerHTML='<p class="summary">将花费 '+CHARMS[id].cost+' 点，选中后旧符消失。</p><div id="oldList"></div>';
 run.charms.forEach((key,i)=>{
  const b=button('oldList','',()=>purchasePaper(item,i),'oldCard');
  b.innerHTML=pict('seal',key)+'<b>'+CHARMS[key].name+'</b><span>'+CHARMS[key].desc+'</span>'
 });
 button('actions','返回黑市',()=>shop())
}
function inspectCharm(id){
 if(busy||modal||dragging)return;
 const q=CHARMS[id];openDialog('info',q.name,true);
 $('content').innerHTML='<div class="insight grade'+q.tier+'">'+pict('seal',id)+'<div><b class="gradeLabel">'+GRADES[q.tier]+'符箓</b><p>'+q.desc+'</p>'+
 (id===6?'<small>'+(s.pair?'已蓄势，下次出手总倍率 ×1.5':'留下一对存骰可蓄势')+'</small>':id===7?'<small>当前连击加成 +'+s.chain*2+' 倍率</small>':'')+'</div></div>';
 button('actions','知道了',dismiss,'primary')
}
function result(){
 const lost=s.phase==='lost',n=s.index+1,st=stageAt(s.index),next=stageAt(n),r=s.receipt;
 openDialog('result',lost?'第 '+n+' 局 · 挑战失败':'第 '+n+' 局 · 驱邪成功');
 const luckSum=s.gains.filter(g=>g.value>0).reduce((v,x)=>v+x.value,0);
 $('content').innerHTML='<p class="summary">'+(lost?st.name+' 还剩 '+s.enemyHP+' 血':'成功驱除'+st.name)+'</p>'+
 '<p>出手 '+s.used+' 次　累计伤害 '+s.damage+' / '+st.hp+'</p>'+
 (lost?'<p class="details">重试将恢复本局开战前的血量、购买点与物品，重新洗骰。</p>':
 '<div class="receipt"><div>过关 <b>+ '+r.base+'</b></div><div>余血奖励 <b>+ '+r.bonus+'</b></div><div>摇骰奖励 <b>+ '+luckSum+'</b></div></div>'+
 '<p class="gainline"><span><i class="coin"></i> 购买点余额 '+run.coins+'</span><span>血量 '+s.hp+' → '+r.nextHP+' / 5</span></p>'+
 '<p class="details">下一局　'+next.name+' · '+next.hp+' 血'+(n%3===0?'　黑市现已开放':'')+'</p>');
 button('actions','本局详情',()=>details('log'));
 if(lost)button('actions','重新开局',newRun);
 button('actions',lost?'重试本局':n%3===0?'前往黑市':'进入下一局',()=>{
  if(modal!=='result')return;
  if(lost){run=JSON.parse(checkpoint);enter(s.index);return}
  if(n%3===0){
   papers=charmChoices(run.charms).map(id=>({id,sold:false}));
   stock=shuffle(RELICS.slice()).slice(0,3).map(q=>({id:q.id,sold:false}));
   healedInShop=false;shopRerolls=0;shop()}
  else enter(n)
 },'primary').focus({preventScroll:true})
}
function shop(message=''){
 openDialog('shop','黑市');
 const holding=RELICS[run.bag],hCost=healCost(run);
 $('content').innerHTML='<div class="marketTop">'+pict('lamp',0)+'<span>第 '+(s.index+1)+' 局后 · 血量 '+run.hp+'/5 · 符箓 '+run.charms.length+'/3 · 道具骰 '+(holding?1:0)+'/1</span><b><i class="coin"></i> '+run.coins+' 购买点</b>'+pict('lamp',0)+'</div><div id="papers"></div><div id="wares"></div><div id="shopFooter"><div id="healLine">'+pict('pill',0)+'<div class="footInfo"><b>回春丹 · 恢复 +1 血</b><small>每场限购 1 次 · 购后涨价 +'+HEAL_STEP+'</small></div></div><div id="bagLine">'+
 (holding?pict('gem',holding.id)+'<div class="footInfo"><b>已携带 '+holding.name+'</b><small>炼化可腾出骰位</small></div>':'<div class="footInfo"><b>道具骰位空闲</b><small>可携带一颗，或直接炼化</small></div>')+
 '</div></div><div id="marketMsg" role="status"></div>';
 txt('marketMsg',message);
 const healBtn=document.createElement('button');
 healBtn.className='buyHeal';
 healBtn.disabled=healedInShop||run.hp>=5||run.coins<hCost;
 healBtn.innerHTML=healedInShop?'本次已购':run.hp>=5?'血量已满':'<i class="coin"></i> '+hCost+'　'+(run.coins<hCost?'点数不足':'疗伤');
 healBtn.onclick=()=>{
  if(modal!=='shop'||healedInShop||run.hp>=5||run.coins<hCost)return;
  run.coins-=hCost;run.hp++;s.hp=run.hp;run.heals=(run.heals||0)+1;healedInShop=true;
  sample('charm',.42,1.18);tick(4,true);render();
  shop('已服下回春丹，血量恢复至 '+run.hp+' / 5（下次疗伤需 '+healCost(run)+' 点）');
 };
 $('healLine').append(healBtn);
 for(const item of papers){
  const q=CHARMS[item.id],box=document.createElement('div');
  box.className='paperSale grade'+q.tier;box.style.setProperty('--hue',palettes[q.tier][2]);
  box.innerHTML=pict('seal',q.id)+'<div><h3>'+q.name+' <small>'+GRADES[q.tier]+'符箓</small></h3><p>'+q.desc+'</p></div>';
  const b=document.createElement('button');b.className='buyCharm';b.dataset.charm=q.id;b.disabled=item.sold||run.coins<q.cost;
  b.innerHTML=item.sold?'已售出':'<i class="coin"></i> '+q.cost+'<br>'+(b.disabled?'点数不足':run.charms.length===3?'购入替换':'购买');
  b.onclick=()=>purchasePaper(item);box.append(b);$('papers').append(box);
 }
 for(const goods of stock){
  const q=RELICS[goods.id],box=document.createElement('div');box.className='ware';box.style.setProperty('--hue',gemHues[q.id]);
  box.innerHTML=pict('gem',q.id)+'<h3>'+q.name+'</h3><p><b>炼化</b> '+q.summary+'</p><p><b>施法</b> '+q.spell+'</p>';
  const btn=document.createElement('button');
  btn.className='buy';btn.dataset.item=q.id;
  btn.innerHTML=goods.sold?'已售出':'<i class="coin"></i> '+q.cost+'　'+(holding?'骰位已满':run.coins<q.cost?'点数不足':'购买');
  btn.disabled=goods.sold||!!holding||run.coins<q.cost;
  btn.onclick=()=>{
   if(modal!=='shop'||goods.sold||run.bag!==null||run.coins<q.cost)return;
   run.coins-=q.cost;run.bag=q.id;goods.sold=true;tick(1,true);render();shop('已购入'+q.name+'，可带入下一局施法。')
  };
  box.append(btn);$('wares').append(box)
 }
 if(holding)button('bagLine','炼化',()=>refine(true),'melt');
 const rCost=shopRerollCost();
 const rerollBtn=button('actions','','','rerollShop');
 rerollBtn.innerHTML='刷新黑市 <i class="coin"></i> '+rCost;
 rerollBtn.disabled=run.coins<rCost;
 rerollBtn.onclick=()=>{
  if(modal!=='shop'||run.coins<rCost)return;
  run.coins-=rCost;shopRerolls++;
  papers=charmChoices(run.charms).map(id=>({id,sold:false}));
  stock=shuffle(RELICS.slice()).slice(0,3).map(q=>({id:q.id,sold:false}));
  clatter();tick(3,true);render();
  shop('已刷新符箓与道具骰（下次刷新需 '+shopRerollCost()+' 点）');
 };
 button('actions','离开黑市 · 下一局',()=>enter(s.index+1),'primary');
 $('content').focus({preventScroll:true})
}
function refine(inShop){
 const q=RELICS[run.bag];if(!q)return;
 run.levels[q.id]++;run.bag=null;render();tick(4,true);
 const msg=q.name+'已炼化　'+q.summary;
 if(inShop)shop(msg);else{dismiss();notify(msg,2100)}
}
$('bag').onclick=()=>{
 if(busy||modal||dragging)return;
 const q=RELICS[run.bag];
 if(!q){details('items');return}
 openDialog('bag',q.name,true);
 $('content').innerHTML='<div class="insight">'+pict('gem',q.id)+'<div><h3>炼化　已炼 '+run.levels[q.id]+' 次</h3><p>'+q.summary+'</p><h3>施法　仅本轮</h3><p>'+q.spell+'</p></div></div><p class="details">二选一，使用后消耗。炼化可叠加，持续到重新开局。'+(s.phase==='choose'?'':'摇出 5 颗新骰后可以施法。')+'</p>';
 button('actions','暂不使用',dismiss);
 button('actions','炼化',()=>refine(false),'melt');
 button('actions','施法',()=>targetSpell(q),'primary castSpell').disabled=s.phase!=='choose'
};
function makeTiles(dice,click){
 const list=$('targetDice');
 for(const d of dice){
  const b=button('targetDice','',()=>click(d),'spellTile');b.dataset.uid=d.id;
  const group=s.keep.some(x=>x.id===d.id)?'存骰':'新骰';
  b.innerHTML='<small>'+(s.selected.includes(d.id)?'已选':group)+'</small><img alt="" src="'+createDieArt(d).face+'"><span>'+d.el+d.n+'</span><i></i>';
 }
 list.firstChild?.focus({preventScroll:true})
}
function targetSpell(q){
 if(s.phase!=='choose'||run.bag!==q.id)return;
 openDialog('spell',q.name+' · 施法');
 const cap=[2,2,2,1,1,3][q.id],group=[];
 let param=null,mods={};
 $('content').innerHTML='<p class="spellText">'+q.spell+' 点已选目标可取消。</p><div id="targetDice"></div><div id="params"></div><div id="predict"></div><small class="details">仅本轮生效。未打出的骰子会恢复原状，重摇换走的骰子会失去法术。</small>';
 button('actions','取消',dismiss);
 const apply=button('actions','确认施法',()=>{
  if(!Object.keys(mods).length||run.bag!==q.id)return;
  s.mods=mods;s.spell=q.name+'　'+$('predict').textContent;
  run.bag=null;dismiss();render();tick(5,true);notify('施法成功 · '+q.name);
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
    const b=button('params',x===1?'+1':String(x),()=>{param=x;update()},param===x?'primary':'');
    b.disabled=q.id===3?group[0].n+x<1||group[0].n+x>6:group[0].el===x;
   }
  }
  const enough=(group.length===cap||q.id===1&&group.length>0)&&(![3,4].includes(q.id)||param!==null);
  mods=enough?transformDice(q.id,group,param):{};
  const lines=group.filter(d=>mods[d.id]).map(d=>{
   const out={...d,...mods[d.id]};return d.el+d.n+' → '+out.el+out.n
  });
  txt('predict',lines.join('　')||(enough?'骰面没有变化，请重新指定':group.length===cap?'请选择变化方式':'按顺序点选目标　'+group.length+' / '+cap));
  apply.disabled=!lines.length
 }
 makeTiles(s.keep.concat(s.fresh).map(visibleDie),d=>{
  const i=group.indexOf(d);
  if(i>=0)group.splice(i,1);else{if(group.length===cap)group.pop();group.push(d)}
  param=null;update()
 });update()
}
function warnLowPool(){
 const count=s.pool.length,canWash=run.coins>=2;
 const reward=$('toast').hidden?'':$('toast').textContent;
 openDialog('low','骰池不足 5 颗',true);
 $('content').innerHTML='<div class="lowCount"><span>骰池剩余</span><strong>'+count+'</strong><span>/ 30 颗</span></div>'+
 '<p>本轮 8 颗骰子已就位，可以继续选骰出手。'+
 (s.redraw?'普通重摇最多还能替换 '+count+' 颗新骰。':'普通重摇次数已用完。')+'</p>'+
 '<p class="details">全部重洗需 2 购买点，可重新投出 3 颗存骰与 5 颗新骰。当前余额 '+run.coins+' 点。</p>'+
 (reward?'<p class="raised">'+reward+'</p>':'');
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
 openDialog('wash','全部重洗',true);
 $('content').innerHTML='<p>花费 <b>2 购买点</b>，将全部 30 颗骰子放回池中，重新投 3 颗存骰和 5 颗新骰。</p><p class="details">清除当前选骰与临时法术。保留血量、伤害、符箓、炼化与普通重摇次数。余额 '+run.coins+' → '+(run.coins-2)+'</p>';
 button('actions','取消',dismiss);
 button('actions','确认重洗',async()=>{
  if(busy||modal!=='wash'||run.coins<2)return;
  run.coins-=2;s.gains.push({source:'全部重洗',value:-2,names:'洗骰费用'});
  s.keep=[];s.fresh=[];s.selected=[];s.mods={};s.spell=null;s.pool=shuffle(basePool());s.phase='seed';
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
   const icons=dice.split(' ').map((v,i)=>'<img class="'+(i>=num?'muted':'')+'" src="'+ART.dices[v[0]+'-'+v[1]]+'" alt="'+v+(i>=num?'不参与该项':'')+'">').join('');
   const text=isElem?('+'+(n+upC)+'/+'+(m+upM)+'倍'):((n+upC)+'×'+(m+upM));
   return '<div class="scoreRow"><span>'+key+'</span><div>'+icons+'</div><b class="'+(up?'raised':'')+'">'+text+'</b></div>'
  }).join('')+footer+'</div>'
 }
 return '<div class="scoreGrid">'+rows('点数牌型（基础点×倍率）',POINT,false)+rows('五行牌型（追加点/倍率）',ELEM,true,
 '<div class="legend"><b>伤害 = 基础点数 × 总倍率</b>；<em>灰色</em>不参与。<br>计分骰将自身点数(1~6)加进左框；施法骰再 +2 倍。<br>点数成型且五行有效触发复合：+2 倍'+(run.charms.includes(9)?'（天地共鸣 ×1.5）':'')+'。<br>纯散点 5 颗皆计点；散点遇有效五行只计五行。'+(run.charms.includes(8)?'缩地成寸已生效。':'')+'</div>')+'</div>'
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
 const entries=[['log','骰子记录'],['table','牌型分值'],['items','符箓与道具骰'],['rules','玩法说明']];
 if(!$('cover').hidden)entries.splice(0,1);
 for(const [key,label] of entries)button('tabs',label,()=>details(key),key===tab?'active':'');
 $('content').dataset.tab=tab;
 const inventory=()=>'<h3>符箓　'+run.charms.length+' / 3</h3>'+run.charms.map(id=>'<div class="catalog">'+pict('seal',id)+'<b>'+CHARMS[id].name+'</b><span>'+CHARMS[id].desc+'</span></div>').join('')+
 '<h3>道具骰　'+(RELICS[run.bag]?.name||'空置')+'</h3><p class="details">每三局开放黑市。炼化可累加到重新开局，或在选骰阶段施法一次。</p>'+
 RELICS.map(q=>'<div class="catalog gemRow">'+pict('gem',q.id)+'<b>'+q.name+' ×'+run.levels[q.id]+'</b><span>炼化　'+q.summary+'<br>施法　'+q.spell+'</span></div>').join('');
 $('content').innerHTML=tab==='log'?recordHTML():tab==='table'?scoreTable():tab==='items'?inventory():
 '<h3>无尽试炼</h3><p>每局对战一名敌人，逢五局出现鬼王。最多 5 格血，敌人存活会反击扣 1 血，胜利后恢复 2 格。失败重试会回到本局开战前。</p>'+
 '<h3>八选五</h3><p>先投 3 颗存骰，再摇 5 颗新骰。点击选入或退回，拖动可替换或换位。第 5 颗入列自动出手，余下 3 颗留到下一轮。</p>'+
 '<h3>骰池与重洗</h3><p>每局有 30 颗不同的骰子，可重摇未选的新骰 2 次，回风符额外加 1 次。池中不足时可指定少量重摇。花 2 点可以全部重洗，重新投出 3 + 5 颗。</p>'+
 '<h3>计分方式（基础点 × 倍率）</h3><p>最终伤害 = 左侧基础点数 × 右侧总倍率。牌型决定基础点与倍率，参与计分的骰子把自身实际点数（1~6）加入左框（纯散点 5 颗皆计入）；经道具骰施法改动的骰子参与计分时额外 +2 倍率。点数成型且五行有效触发复合（+2 倍率）；高阶符箓还可触发 ×1.5 独立乘算。</p>'+
 '<h3>购买点与黑市</h3><p>过关 +6，剩余 3、4、5 血再奖 1、2、3 点。单次投出三同点或三同属性 +1，四同 +3，五同 +8，五行齐全 +3，触发时骰子亮起金边并飞入购买点。</p>'+
 '<p>开局免费选一张符箓。每过 3 局开放黑市，补充 2 张符箓、3 颗道具骰与 1 份回春丹。回春丹可恢复 1 格血（每场限购 1 次，首次 14 点，每次购买后涨价 +3 点）；可在黑市消耗购买点刷新符箓与道具骰（4 点起，本场每次 +2 点）。符箓每张 18 / 23 / 29 点，最多 3 张，满位可替换。道具骰最多携带 1 颗，炼化可同时永久提升对应牌型的基础点与倍率。</p><h3>道法威力</h3><p>按单次最终伤害施展招式。450 以下飞剑，450 起御剑阵，800 起焚天诀，1200 起太虚止时。时停不消耗额外出手次数。</p>';
 $('tabs').querySelector('.active').focus({preventScroll:true})
}
$('menu').onclick=()=>details('log');
$('guide').onclick=()=>details('table');
$('reset').onclick=()=>{
 openDialog('reset','重新开始',true);
 txt('content','将返回第一局，清空所有符箓、道具骰、炼化和购买点。');
 button('actions','继续游戏',dismiss).focus({preventScroll:true});button('actions','返回封面',showCover);button('actions','重新开局',newRun,'primary')
};
