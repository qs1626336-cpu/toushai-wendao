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
const FOES=['游魂','野鬼','怨灵','魇鬼','鬼王'];
const EARLY=[900,1200,1450,1650,1950,2050,2200,2350,2500,2850];
function stageAt(index){
 const n=index+1;
 if(index<EARLY.length)return {name:FOES[index%5],boss:n%5===0,hp:EARLY[index]};
 const k=n-10;
 const hp=Math.round((2850+k*160+Math.floor(k/5)*250+Math.floor(k*k*4.5))/10)*10;
 return {name:FOES[index%5],boss:n%5===0,hp};
}
const SPELLS=['飞剑','御剑阵','焚天诀','太虚止时'];
const powerOf=total=>total>=1200?3:total>=800?2:total>=450?1:0;
const HEAL_BASE=14,HEAL_STEP=3;
const healCost=owner=>HEAL_BASE+(owner.heals||0)*HEAL_STEP;
const PRICE=[18,23,29];
const CHARMS=[
 ['双喜临门','一对 +20 基础点、+1 倍率；两对 +30 基础点、+2 倍率。'],
 ['三花聚顶','三同点或三带二 +3 倍率；四同点或五同点 +5 倍率。'],
 ['五气朝元','凑齐金、木、水、火、土时，+30 基础点、+3 倍率。'],
 ['回风符','每局多 1 次重摇，合计 3 次。'],
 ['七星剑','顺子 +4 倍率；同时五行齐全时，总倍率再 ×1.5。'],
 ['聚灵葫芦','同一五行最多有 3、4、5 颗时，分别 +2、+4、+7 倍率。'],
 ['藏锋诀','留下的 3 颗存骰有相同点数时，下一手总倍率 ×1.5。'],
 ['乘胜追击','连续打出相同点数牌型，每手 +2 倍率，最高 +6 倍率。散点或换局中断。'],
 ['缩地成寸','五颗点数互不相同，就按顺子结算。'],
 ['天地共鸣','触发复合牌型时，最终总倍率 ×1.5。']
].map(([name,desc],id)=>{
 const tier=id<4?0:id<8?1:2;
 return {name,desc,id,tier,cost:PRICE[tier]}
});
const GRADES=['凡品','灵品','仙品'];
const RELICS=[
 ['双生骰',16,{'一对':[10,1],'两对':[15,1]},'让第一颗骰子复制第二颗的点数。'],
 ['聚星骰',16,{'三同点':[15,1],'四同点':[25,2],'五同点':[30,2]},'翻转一到两颗。1 ↔ 6、2 ↔ 5、3 ↔ 4。'],
 ['两仪骰',19,{'三带二':[20,2],'属性三带二':[20,2]},'交换两颗骰子的点数，五行不变。'],
 ['步罡骰',18,{'顺子':[20,2]},'指定一颗骰子，点数加 1 或减 1。'],
 ['五行骰',18,{'五行齐全':[15,2]},'将一颗骰子的五行改为指定属性。'],
 ['归元骰',20,{'三同属性':[15,1],'四同属性':[25,2],'五同属性':[30,2]},'使前两颗骰子的五行与第三颗相同。']
].map(([name,cost,boost,spell],id)=>({name,cost,boost,spell,id,
 summary:Object.entries(boost).map(([key,[c,m]])=>key+' +'+c+'点 +'+m+'倍').join('、')}));
const freshRun=()=>({hp:5,coins:0,charms:[],bag:null,levels:[0,0,0,0,0,0],heals:0});
const boosted=(key,owner)=>RELICS.reduce(([c,m],q)=>{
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
function calcHand(dice,owner,state){
 const r=evaluate(dice),p=owner.charms;
 const effects=[];
 if(p.includes(8)&&r.pName==='散点'){
  r.pName='顺子';r.pScore=POINT.straight[1];r.pMult=POINT.straight[2];
  r.combo=!!r.eScore;r.bonus=r.combo?2:0;
  r.pipIndices=[0,1,2,3,4];r.pipScore=dice.reduce((sum,d)=>sum+d.n,0);
  effects.push({id:8,addChips:0,addMult:0,xMult:1,label:'化作顺子'});
 }
 const [bpC,bpM]=boosted(r.pName,owner), [beC,beM]=boosted(r.eName,owner);
 r.pScore+=bpC;r.pMult+=bpM;r.eScore+=beC;r.eMult+=beM;
 const alteredIndices=r.pipIndices.filter(i=>dice[i].altered);
 const spellMult=alteredIndices.length*2;
 const chain=r.pName!=='散点'&&state.prev===r.pName?Math.min(3,state.chain+1):0;
 const top=dieCount(dice,'el');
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
  }
  if(addChips||addMult||xMult!==1){
   const ef={id,addChips,addMult,xMult};ef.label=effectLabel(ef);rawEffects.push(ef);
  }
 }
 // 按「加点/加倍 → 混合 → 纯乘算」排序，确保动画逐步演算与最终倍率完全一致。
 const rank=e=>(e.xMult>1?(e.addMult||e.addChips?1:2):0);
 rawEffects.sort((a,b)=>rank(a)-rank(b));
 effects.push(...rawEffects);
 let chips=r.pScore+r.eScore+r.pipScore;
 let mult=r.pMult+r.eMult+r.bonus+spellMult;
 let xMult=1;
 for(const e of effects){
  chips+=e.addChips;mult+=e.addMult;
  if(e.xMult>1){mult=+(mult*e.xMult).toFixed(4);xMult=+(xMult*e.xMult).toFixed(4)}
 }
 mult=+mult.toFixed(2);
 const total=Math.round(chips*mult);
 return {...r,alteredIndices,spellMult,chain,effects,chips,mult,xMult,total};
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
    rewards.push([['','','','三','四','五'][n]+'同'+label,n===5?8:n===4?3:1]);
    for(const d of dice)if(counts.get(d[field])===n)hit.add(d.id);
   }
  }
  if(dice.length===5&&dieCount(dice,'el')===1){
   rewards.push(['五行齐全',3]);
   for(const d of dice)hit.add(d.id);
  }
 }
 return {names:rewards.map(x=>x[0]).join(' · '),value:rewards.reduce((a,x)=>a+x[1],0),ids:[...hit],items:rewards}
}
function victory(hp){
 return {base:6,bonus:Math.max(0,hp-2),nextHP:Math.min(5,hp+2)}
}
function charmChoices(owned){
 const left=CHARMS.filter(c=>!owned.includes(c.id)),pair=[];
 while(pair.length<2){
  const tiers=[0,1,2].filter(k=>left.some(c=>c.tier===k));
  const w=[55,35,10];
  let x=Math.random()*tiers.reduce((sum,k)=>sum+w[k],0);
  const tier=tiers.find(k=>(x-=w[k])<0)??tiers[0];
  const card=shuffle(left.filter(c=>c.tier===tier))[0];
  left.splice(left.indexOf(card),1);pair.push(card.id);
 }
 return pair
}
// 不改实体 ID。法术只覆盖当轮的可见骰面，剩骰和回池沿用原始值。
function transformDice(kind,targets,param){
 const [a,b,c]=targets;
 const result={};
 switch(kind){
  case 0: result[a.id]={n:b.n};break;
  case 1: for(const d of targets)result[d.id]={n:7-d.n};break;
  case 2: result[a.id]={n:b.n};result[b.id]={n:a.n};break;
  case 3: if(a.n+param>=1&&a.n+param<=6)result[a.id]={n:a.n+param};break;
  case 4: if(ELEMENTS.includes(param))result[a.id]={el:param};break;
  case 5: result[a.id]={el:c.el};result[b.id]={el:c.el};break;
 }
 for(const d of targets)if(result[d.id]&&Object.entries(result[d.id]).every(([k,v])=>d[k]===v))delete result[d.id];
 return result
}
