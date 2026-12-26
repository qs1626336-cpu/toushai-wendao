const ELEMENTS=['金','木','水','火','土'];
// [牌型名, 基础点数, 基础倍率]
const POINT={
 five:['五同点',100,10],four:['四同点',70,7],full:['三带二',45,4],straight:['顺子',40,4],
 trips:['三同点',30,3],two:['两对',25,2],pair:['一对',15,2],high:['散点',5,1]
};
const ELEM={
 five:['五同属性',70,6],four:['四同属性',50,4],full:['属性三带二',35,3],
 all:['五行齐全',25,2],trips:['三同属性',15,1]
};
const basePool=()=>ELEMENTS.flatMap(e=>Array.from({length:6},(_,k)=>({id:e+'-'+(k+1),el:e,n:k+1})));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fmtMult=m=>Number.isInteger(m)?String(m):String(+m.toFixed(2));
function scoringIndices(hand,pName,eName){
 const validE=eName&&eName!=='无有效五行牌型';
 const nCnt=n=>hand.filter(d=>d.n===n).length;
 const eCnt=el=>hand.filter(d=>d.el===el).length;
 const out=[];
 hand.forEach((d,i)=>{
  const inP=pName==='顺子'?true:pName==='散点'?!validE:nCnt(d.n)>=2;
  const inE=!validE?false:(['五行齐全','属性三带二'].includes(eName)||eCnt(d.el)>=3);
  if(inP||inE)out.push(i);
 });
 return out;
}
function evaluate(hand,partsOnly=false){
 if(hand.length!==5)return null;
 const ns=hand.map(x=>x.n).sort((a,b)=>a-b), es=hand.map(x=>x.el);
 const nc=Array.from({length:6},(_,i)=>ns.filter(n=>n===i+1).length).filter(Boolean).sort((a,b)=>b-a);
 const ec=ELEMENTS.map(e=>es.filter(v=>e===v).length).filter(Boolean).sort((a,b)=>b-a);
 let p;if(nc[0]===5)p=POINT.five;else if(nc[0]===4)p=POINT.four;else if(nc[0]===3&&nc[1]===2)p=POINT.full;
 else if(ns.join('')==='12345'||ns.join('')==='23456')p=POINT.straight;
 else if(nc[0]===3)p=POINT.trips;else if(nc[0]===2&&nc[1]===2)p=POINT.two;
 else if(nc[0]===2)p=POINT.pair;else p=POINT.high;
 let e=null;if(ec[0]===5)e=ELEM.five;else if(ec[0]===4)e=ELEM.four;else if(ec[0]===3&&ec[1]===2)e=ELEM.full;
 else if(ec.length===5)e=ELEM.all;else if(ec[0]===3)e=ELEM.trips;
 const combo=p!==POINT.high&&!!e;
 const pScore=p===POINT.high&&e?0:p[1];
 const pMult=p===POINT.high&&e?0:p[2];
 const eName=e?.[0]||'无有效五行牌型';
 const eScore=e?.[1]||0, eMult=e?.[2]||0;
 const bonus=combo?2:0;
 const pipIndices=scoringIndices(hand,p[0],eName);
 const pipScore=pipIndices.reduce((sum,i)=>sum+hand[i].n,0);
 const chips=pScore+eScore+pipScore;
 const mult=pMult+eMult+bonus;
 return {pName:p[0],eName,pScore,pMult,eScore,eMult,pipScore,pipIndices,bonus,chips,mult,xMult:1,total:partsOnly?null:Math.round(chips*mult),combo};
}

// 纯规则层。下标用于内部存储，界面和奖励按从 1 开始的局数计算。
const FOES=['刀魈','噬骨犬','符枪骷','怨轮尸','青面夜叉','鸦骨煞','四臂鬼姬','玄甲鬼将','腐腹灯魔','赤牛鬼王'];
const FOE_MOVES=['恶刀斩','血爪裂','阴符贯刺','碾骨冲撞','碎山震地','黑羽箭雨','幽火噬魂','居合血斩','腐瘴喷吐','修罗焚天'];
const SCENES=['忘川渡口','百鬼夜市','悬棺绝壁','无面神庙','红月荒村','倒悬天宫','星陨剑墟','幽冥鬼殿'];
const CLEAR_STAGE=40; // 八重秘境 × 每幕 5 局 = 第 40 局主线通关，第 41 局起进入无尽模式
const EARLY=[900,1200,1450,1650,1950,2050,2200,2350,2500,2850];
function stageAt(index){
 const n=index+1,foeId=index%FOES.length,boss=n%5===0,endless=n>CLEAR_STAGE;
 const chapter=Math.floor(index/5),sceneId=endless?6:Math.min(SCENES.length-1,chapter);
 const sceneName=endless?'无尽 · '+SCENES[sceneId]:SCENES[sceneId];
 const name=FOES[foeId],move=FOE_MOVES[foeId];
 if(index<EARLY.length)return {name,foeId,move,boss,hp:EARLY[index],sceneId,sceneName,chapter,endless};
 const k=n-10;
 const hp=Math.round((2850+k*160+Math.floor(k/5)*250+Math.floor(k*k*4.5))/10)*10;
 return {name,foeId,move,boss,hp,sceneId,sceneName,chapter,endless};
}
const SPELLS=['飞剑','御剑阵','焚天诀','紫霄雷剑','太虚止时','九天剑域','万剑归墟'];
const powerOf=total=>total>=4500?6:total>=2800?5:total>=1800?4:total>=1200?3:total>=750?2:total>=400?1:0;
const HEAL_BASE=14,HEAL_STEP=3;
const healCost=owner=>HEAL_BASE+(owner.heals||0)*HEAL_STEP;
const PRICE=[16,21,26];
const CHARMS=[
 ['双喜临门',0,'一对 +20 基础点、+1 倍率；两对 +30 基础点、+2 倍率。'],
 ['三花聚顶',0,'三同点或三带二 +3 倍率；四同点或五同点 +5 倍率。'],
 ['五气朝元',0,'凑齐金、木、水、火、土时，+30 基础点、+3 倍率。'],
 ['回风符',0,'每局多 1 次重摇，合计 3 次。'],
 ['七星剑',1,'顺子 +4 倍率；同时五行齐全时，总倍率再 ×1.5。'],
 ['聚灵葫芦',1,'同一五行最多有 3、4、5 颗时，分别 +2、+4、+7 倍率。'],
 ['藏锋诀',1,'留下的 3 颗存骰有相同点数时，下一手总倍率 ×1.5。'],
 ['乘胜追击',1,'连续打出相同点数牌型，每手 +2 倍率，最高 +6 倍率。散点或换局中断。'],
 ['缩地成寸',2,'五颗点数互不相同，就按顺子结算。'],
 ['天地共鸣',2,'触发复合牌型时，最终总倍率 ×1.5。'],
 ['六阳真火',0,'计分骰中每有 1 颗 5 点或 6 点，+15 基础点、+1 倍率。'],
 ['聚宝盆',0,'当前每持有 10 购买点，出手 +2 倍率（最高 +10 倍率）。'],
 ['双修功',1,'每次打出两对，本轮试炼永久 +2 倍率；一对或两对均享受累积倍率。'],
 ['阴阳合璧',1,'打出的 5 颗骰子全为奇数或全为偶数时，+40 基础点、+6 倍率。'],
 ['一元复始',1,'打出属性三带二、四同属性或五同属性时，总倍率 ×1.5。'],
 ['万法归宗',1,'打出三带二时总倍率 ×1.5；四同点或五同点时总倍率 ×2。'],
 ['借假修真',2,'打出两对时，直接按三带二结算。'],
 ['五行归一',2,'手牌凑出 4 颗同五行时，直接按五同属性结算。']
].map(([name,tier,desc],id)=>({name,desc,id,tier,cost:PRICE[tier]}));
const GRADES=['凡品','灵品','仙品'];
// 6 卷悟道卷（独立消耗法宝，买了即永久升级对应牌型，不占槽位）
const SCROLLS=[
 ['双生卷',12,{'一对':[10,1],'两对':[15,1]}],
 ['步罡卷',13,{'顺子':[20,2]}],
 ['五行卷',13,{'五行齐全':[15,2]}],
 ['聚星卷',14,{'三同点':[15,1],'四同点':[25,2],'五同点':[30,2]}],
 ['两仪卷',14,{'三带二':[20,2],'属性三带二':[20,2]}],
 ['归元卷',15,{'三同属性':[15,1],'四同属性':[25,2],'五同属性':[30,2]}]
].map(([name,cost,boost],id)=>({name,cost,boost,id,
 summary:Object.entries(boost).map(([key,[c,m]])=>key+' +'+c+'点 +'+m+'倍').join('、')}));

// 6 件法器（凡/灵/仙三品阶）：装备每局免费施法 1 次（不可再炼化，可半价出售）；购买时直接炼化则全部支持自选五行（部分更可自选点数）永久入池对应品阶灵骰。
// id 保留 0..5 对应宝石图标：0双生 1聚星 2两仪 3步罡 4五行 5归元
const RELIC_PRICE=[14,19,25];
const RELICS=[
 ['双生骰',1,'复制另 1 颗的点数，改后带「玄」印（+25点 +3倍）。','自选五行入池 1 颗 6点「玄」灵骰（+25点 +3倍）',{n:6,mark:'玄',chooseEl:true}],
 ['聚星骰',2,'翻转 1~3 颗（1↔6、2↔5、3↔4），每颗带强术 +3倍。','自选五行入池 1 颗 6点「仙」灵骰（独立 ×1.5）',{n:6,mark:'仙',chooseEl:true}],
 ['两仪骰',0,'交换 2 颗的点数，五行不变（2 颗均带术 +2倍）。','自选五行入池 1 颗 5点「术」灵骰（计分 +2倍）',{n:5,mark:'术',chooseEl:true}],
 ['步罡骰',0,'指定 1 颗点数 +1 或 -1（带术 +2倍）。','自选五行与 3/4 点入池 1 颗「术」灵骰（+2倍）',{n:3,mark:'术',chooseEl:true,chooseN:[3,4]}],
 ['五行骰',1,'将 1~2 颗的五行改为指定属性（均带术 +2倍）。','自选五行与 1~6 点入池 1 颗「玄」灵骰（+25点 +3倍）',{n:5,mark:'玄',chooseEl:true,chooseN:[1,2,3,4,5,6]}],
 ['归元骰',2,'前 2 颗五行同第 3 颗，且第 1 颗点数同步第 3 颗。','自选五行与 1~6 点入池 1 颗「仙」灵骰（独立 ×1.5）',{n:6,mark:'仙',chooseEl:true,chooseN:[1,2,3,4,5,6]}]
].map(([name,tier,spell,refineDesc,refineSpec],id)=>({
 name,tier,cost:RELIC_PRICE[tier],spell,refineDesc,refineSpec,id
}));
const sellValue=cost=>Math.floor(cost/2);
const SLOT_UNLOCK_COST=[5,8];
const nextSlotCost=owner=>owner.shopSlots<5?SLOT_UNLOCK_COST[owner.shopSlots-3]:null;
const freshRun=()=>({hp:5,coins:0,charms:[],bag:null,levels:[0,0,0,0,0,0],heals:0,shuangxiu:0,shopSlots:3,extraDice:[],nextDieId:1,bestHit:0});
const runPool=owner=>basePool().concat((owner.extraDice||[]).map(d=>({...d})));
const makeSpiritDie=(relicId,owner,chosenEl,chosenN)=>{
 const q=RELICS[relicId],sp=q.refineSpec;
 const el=ELEMENTS.includes(chosenEl)?chosenEl:ELEMENTS[Math.floor(Math.random()*ELEMENTS.length)];
 const n=sp.chooseN&&sp.chooseN.includes(chosenN)?chosenN:(Array.isArray(sp.n)?sp.n[Math.floor(Math.random()*sp.n.length)]:sp.n);
 const seq=owner.nextDieId||1;
 return {id:'灵-'+seq,el,n,mark:sp.mark,origin:q.name};
};
const boosted=(key,owner)=>SCROLLS.reduce(([c,m],q)=>{
 const b=q.boost[key],lv=owner.levels[q.id];
 return b&&lv?[c+lv*b[0],m+lv*b[1]]:[c,m];
},[0,0]);
const dieCount=(dice,key)=>Math.max(0,...dice.map(d=>dice.filter(x=>x[key]===d[key]).length));
function effectLabel(e){
 if(e.label)return e.label;
 const parts=[];
 if(e.addChips)parts.push('+'+e.addChips+'点');
 if(e.addMult)parts.push('+'+e.addMult+'倍');
 if(e.xMult&&e.xMult!==1)parts.push('×'+fmtMult(e.xMult));
 return parts.join(' ');
}
function dieMarkBonus(d){
 let addChips=0,addMult=0,xMult=1;
 const apply=m=>{
  if(m==='术')addMult+=2;
  else if(m==='强术')addMult+=3;
  else if(m==='玄'){addChips+=25;addMult+=3}
  else if(m==='仙')xMult=+(xMult*1.5).toFixed(4);
 };
 if(d.mark)apply(d.mark);
 if(d.tempMark)apply(d.tempMark);
 else if(d.altered)apply('术');
 return {addChips,addMult,xMult,has:Boolean(addChips||addMult||xMult!==1)};
}
function calcHand(dice,owner,state){
 const r=evaluate(dice),p=owner.charms;
 const effects=[],rawPName=r.pName;
 // 牌型转化类仙品符优先触发
 if(p.includes(8)&&r.pName==='散点'){
  r.pName='顺子';r.pScore=POINT.straight[1];r.pMult=POINT.straight[2];
  effects.push({id:8,addChips:0,addMult:0,xMult:1,label:'化作顺子'});
 }
 if(p.includes(16)&&r.pName==='两对'){
  r.pName='三带二';r.pScore=POINT.full[1];r.pMult=POINT.full[2];
  effects.push({id:16,addChips:0,addMult:0,xMult:1,label:'化作三带二'});
 }
 if(p.includes(17)&&r.eName==='四同属性'){
  r.eName='五同属性';r.eScore=ELEM.five[1];r.eMult=ELEM.five[2];
  effects.push({id:17,addChips:0,addMult:0,xMult:1,label:'化作五同'});
 }
 if(effects.length){
  const hasE=r.eName!=='无有效五行牌型';
  r.combo=r.pName!=='散点'&&hasE;
  r.bonus=r.combo?2:0;
  r.pipIndices=r.pName==='顺子'||r.pName==='三带二'||r.eName==='五同属性'?[0,1,2,3,4]:scoringIndices(dice,r.pName,r.eName);
  r.pipScore=r.pipIndices.reduce((sum,i)=>sum+dice[i].n,0);
 }
 const [bpC,bpM]=boosted(r.pName,owner), [beC,beM]=boosted(r.eName,owner);
 r.pScore+=bpC;r.pMult+=bpM;r.eScore+=beC;r.eMult+=beM;
 // 计分骰的永久灵印（术/玄/仙）与当轮施法印记
 let markChips=0,markMult=0,markXMult=1;
 const dieBonuses={};
 for(const i of r.pipIndices){
  const b=dieMarkBonus(dice[i]);
  if(b.has){
   dieBonuses[i]=b;markChips+=b.addChips;markMult+=b.addMult;
   if(b.xMult>1)markXMult=+(markXMult*b.xMult).toFixed(4);
  }
 }
 const spellMult=markMult;
 const chain=r.pName!=='散点'&&state.prev===r.pName?Math.min(3,state.chain+1):0;
 const top=dieCount(dice,'el');
 const highPips=r.pipIndices.filter(i=>dice[i].n>=5).length;
 const allOdd=dice.every(d=>d.n%2===1), allEven=dice.every(d=>d.n%2===0);
 const grewShuangxiu=p.includes(12)&&rawPName==='两对';
 const nextShuangxiu=(owner.shuangxiu||0)+(grewShuangxiu?2:0);
 const rawEffects=[];
 for(const id of p){
  let addChips=0,addMult=0,xMult=1;
  switch(id){
   case 0:if(r.pName==='一对'){addChips=20;addMult=1}else if(r.pName==='两对'){addChips=30;addMult=2}break;
   case 1:if(['三同点','三带二'].includes(r.pName))addMult=3;else if(['四同点','五同点'].includes(r.pName))addMult=5;break;
   case 2:if(r.eName==='五行齐全'){addChips=30;addMult=3}break;
   case 4:if(r.pName==='顺子'){addMult=4;if(r.eName==='五行齐全')xMult=1.5}break;
   case 5:addMult=[0,0,0,2,4,7][top];break;
   case 6:if(state.pair)xMult=1.5;break;
   case 7:addMult=2*chain;break;
   case 9:if(r.combo)xMult=1.5;break;
   case 10:if(highPips){addChips=highPips*15;addMult=highPips}break;
   case 11:addMult=Math.min(10,Math.floor((owner.coins||0)/10)*2);break;
   case 12:if(r.pName==='一对'||r.pName==='两对'||rawPName==='两对')addMult=nextShuangxiu;break;
   case 13:if(allOdd||allEven){addChips=40;addMult=6}break;
   case 14:if(['属性三带二','四同属性','五同属性'].includes(r.eName))xMult=1.5;break;
   case 15:if(r.pName==='三带二')xMult=1.5;else if(['四同点','五同点'].includes(r.pName))xMult=2;break;
  }
  if(addChips||addMult||xMult!==1){
   const ef={id,addChips,addMult,xMult};ef.label=effectLabel(ef);rawEffects.push(ef);
  }
 }
 // 按「加点/加倍 → 混合 → 纯乘算」排序；仙骰的 ×1.5 同样在加法倍率之后乘算，确保动画逐步演算与最终数值完全一致。
 const rank=e=>(e.xMult>1?(e.addMult||e.addChips?1:2):0);
 rawEffects.sort((a,b)=>rank(a)-rank(b));
 effects.push(...rawEffects);
 let chips=r.pScore+r.eScore;
 let mult=r.pMult+r.eMult+r.bonus;
 let xMult=1;
 for(const i of r.pipIndices){
  chips+=dice[i].n;
  const b=dieBonuses[i];
  if(b){
   chips+=b.addChips;mult+=b.addMult;
   if(b.xMult>1){mult=+(mult*b.xMult).toFixed(4);xMult=+(xMult*b.xMult).toFixed(4)}
  }
 }
 for(const e of effects){
  chips+=e.addChips;mult+=e.addMult;
  if(e.xMult>1){mult=+(mult*e.xMult).toFixed(4);xMult=+(xMult*e.xMult).toFixed(4)}
 }
 mult=+mult.toFixed(2);
 const total=Math.round(chips*mult);
 return {...r,dieBonuses,markChips,markMult,markXMult,spellMult,chain,nextShuangxiu,grewShuangxiu,effects,chips,mult,xMult,total};
}
// 只算实际掷出的那一批。锁定、留存和施法产生的变化不能重复领奖。
function luck(dice){
 const rewards=[],hit=new Set();
 if(dice.length>=3){
  for(const [field,label] of [['n','点'],['el','行']]){
   const counts=new Map();
   for(const d of dice)counts.set(d[field],(counts.get(d[field])||0)+1);
   const n=Math.max(0,...counts.values());
   if(n>=3){
    rewards.push([['','','','三','四','五'][n]+'同'+label,n===5?8:n===4?4:2]);
    for(const d of dice)if(counts.get(d[field])===n)hit.add(d.id);
   }
  }
  if(dice.length===5&&dieCount(dice,'el')===1){
   rewards.push(['五行齐全',4]);
   for(const d of dice)hit.add(d.id);
  }
 }
 return {names:rewards.map(x=>x[0]).join(' · '),value:rewards.reduce((a,x)=>a+x[1],0),ids:[...hit],items:rewards}
}
function victory(hp,boss=false){
 return {base:7,bonus:Math.max(0,hp-2),bossBonus:boss?5:0,nextHP:Math.min(5,hp+2)}
}
function charmChoices(owned,count=3){
 const left=CHARMS.filter(c=>!owned.includes(c.id)),picked=[];
 while(picked.length<count&&left.length){
  const tiers=[0,1,2].filter(k=>left.some(c=>c.tier===k));
  const w=[55,35,10];
  let x=Math.random()*tiers.reduce((sum,k)=>sum+w[k],0);
  const tier=tiers.find(k=>(x-=w[k])<0)??tiers[0];
  const card=shuffle(left.filter(c=>c.tier===tier))[0];
  left.splice(left.indexOf(card),1);picked.push(card.id);
 }
 return picked
}
// 黑市奇珍混池抽样：悟道卷与三阶法器混合随机，不重复同款。
function curioChoices(count,exclude=[]){
 const pool=[
  ...SCROLLS.map(q=>({kind:'scroll',id:q.id,w:24})),
  ...RELICS.map(q=>({kind:'relic',id:q.id,w:[22,16,10][q.tier]}))
 ].filter(x=>!exclude.some(e=>e.kind===x.kind&&e.id===x.id));
 const out=[];
 while(out.length<count&&pool.length){
  let x=Math.random()*pool.reduce((s,o)=>s+o.w,0);
  const pick=pool.find(o=>(x-=o.w)<0)??pool[0];
  pool.splice(pool.indexOf(pick),1);
  out.push({kind:pick.kind,id:pick.id,sold:false});
 }
 return out;
}
// 不改实体 ID。法术只覆盖当轮的可见骰面并附带对应品阶临时印记，剩骰和回池沿用原始值。
function transformDice(kind,targets,param){
 const [a,b,c]=targets;
 const result={};
 switch(kind){
  case 0: result[a.id]={n:b.n,tempMark:'玄'};break; // 双生骰（灵品）：复制点数 + 玄印
  case 1: for(const d of targets)result[d.id]={n:7-d.n,tempMark:'强术'};break; // 聚星骰（仙品）：翻转 1~3 颗 + 强术(+3倍)
  case 2: result[a.id]={n:b.n,tempMark:'术'};result[b.id]={n:a.n,tempMark:'术'};break; // 两仪骰（凡品）：交换点数
  case 3: if(a.n+param>=1&&a.n+param<=6)result[a.id]={n:a.n+param,tempMark:'术'};break; // 步罡骰（凡品）：±1
  case 4: if(ELEMENTS.includes(param))for(const d of targets)result[d.id]={el:param,tempMark:'术'};break; // 五行骰（灵品）：1~2 颗改五行
  case 5: result[a.id]={el:c.el,n:c.n,tempMark:'术'};result[b.id]={el:c.el,tempMark:'术'};break; // 归元骰（仙品）：前 2 颗同第 3 颗五行，且第 1 颗同步点数
 }
 for(const d of targets){
  const m=result[d.id];
  if(!m)continue;
  const changed=('n' in m&&m.n!==d.n)||('el' in m&&m.el!==d.el);
  if(!changed)delete result[d.id];
 }
 return result
}
