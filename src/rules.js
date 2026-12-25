const ELEMENTS=['金','木','水','火','土'];
const POINT={five:['五同点',400],four:['四同点',325],full:['三带二',275],straight:['顺子',240],trips:['三同点',195],two:['两对',120],pair:['一对',80],high:['散点',30]};
const ELEM={five:['五同属性',375],four:['四同属性',300],full:['属性三带二',250],all:['五行齐全',115],trips:['三同属性',80]};
const basePool=()=>ELEMENTS.flatMap(e=>Array.from({length:6},(_,k)=>({id:e+'-'+(k+1),el:e,n:k+1})));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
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
 return {pName:p[0],eName:e?.[0]||'无有效五行牌型',pScore,eScore:e?.[1]||0,bonus:combo?75:0,total:partsOnly?null:pScore+(e?.[1]||0)+(combo?75:0),combo};
}

// 纯规则层。下标用于内部存储，界面和奖励按从 1 开始的局数计算。
const FOES=['游魂','野鬼','怨灵','魇鬼','鬼王'];
const EARLY=[600,810,960,1030,1110,1140,1160,1180,1200,1250];
function stageAt(index){
 const n=index+1;
 return {name:FOES[index%5],boss:n%5===0,
  hp:EARLY[index]??(1250+(n-10)*17+Math.floor((n-10)/5)*15)};
}
const SPELLS=['飞剑','御剑阵','焚天诀','太虚止时'];
const powerOf=total=>total>=600?3:total>=450?2:total>=300?1:0;
const PRICE=[18,23,29];
const CHARMS=[
 ['双喜临门','一对伤害 +15，两对伤害 +35。'],
 ['三花聚顶','三同点或三带二 +40，四同点或五同点 +75。'],
 ['五气朝元','凑齐金、木、水、火、土时，伤害 +45。'],
 ['回风符','每局多 1 次重摇，合计 3 次。'],
 ['七星剑','顺子伤害 +45，同时五行齐全时再加 45。'],
 ['聚灵葫芦','同一五行最多有 3、4、5 颗时，分别 +25、60、100。'],
 ['藏锋诀','留下的 3 颗存骰有相同点数时，下一手伤害 +50。'],
 ['乘胜追击','连续打出相同点数牌型，每手多加 30，最高 +90。散点或换局中断。'],
 ['缩地成寸','五颗点数互不相同，就按顺子结算。'],
 ['天地共鸣','复合奖励额外 +50，从 75 提升到 125。']
].map(([name,desc],id)=>{
 const tier=id<4?0:id<8?1:2;
 return {name,desc,id,tier,cost:PRICE[tier]}
});
const GRADES=['凡品','灵品','仙品'];
const RELICS=[
 ['双生骰',16,{'一对':20,'两对':20},'让第一颗骰子复制第二颗的点数。'],
 ['聚星骰',16,{'三同点':30,'四同点':50,'五同点':50},'翻转一到两颗。1 ↔ 6、2 ↔ 5、3 ↔ 4。'],
 ['两仪骰',19,{'三带二':25,'属性三带二':25},'交换两颗骰子的点数，五行不变。'],
 ['步罡骰',18,{'顺子':40},'指定一颗骰子，点数加 1 或减 1。'],
 ['五行骰',18,{'五行齐全':35},'将一颗骰子的五行改为指定属性。'],
 ['归元骰',20,{'三同属性':30,'四同属性':50,'五同属性':50},'使前两颗骰子的五行与第三颗相同。']
].map(([name,cost,boost,spell],id)=>({name,cost,boost,spell,id,
 summary:Object.entries(boost).map(([key,val])=>key+' +'+val).join('、')}));
const freshRun=()=>({hp:5,coins:0,charms:[],bag:null,levels:[0,0,0,0,0,0]});
const boosted=(key,owner)=>RELICS.reduce((v,q)=>v+owner.levels[q.id]*(q.boost[key]||0),0);
const dieCount=(dice,key)=>Math.max(0,...dice.map(d=>dice.filter(x=>x[key]===d[key]).length));
function calcHand(dice,owner,state){
 const r=evaluate(dice),p=owner.charms;
 const effects=[];
 if(p.includes(8)&&r.pName==='散点'){
  r.pName='顺子';r.pScore=POINT.straight[1];r.combo=!!r.eScore;r.bonus=r.combo?75:0;
  effects.push({id:8,add:0});
 }
 r.pScore+=boosted(r.pName,owner);r.eScore+=boosted(r.eName,owner);
 const chain=r.pName!=='散点'&&state.prev===r.pName?Math.min(3,state.chain+1):0;
 const top=dieCount(dice,'el');
 for(const id of p){
  let v=0;
  switch(id){
   case 0:v=r.pName==='一对'?15:r.pName==='两对'?35:0;break;
   case 1:v=['三同点','三带二'].includes(r.pName)?40:['四同点','五同点'].includes(r.pName)?75:0;break;
   case 2:v=r.eName==='五行齐全'?45:0;break;
   case 4:v=r.pName==='顺子'?(r.eName==='五行齐全'?90:45):0;break;
   case 5:v=[0,0,0,25,60,100][top];break;
   case 6:v=state.pair?50:0;break;
   case 7:v=30*chain;break;
   case 9:v=r.combo?50:0;break;
  }
  if(v)effects.push({id,add:v});
 }
 const extra=effects.reduce((sum,x)=>sum+x.add,0);
 return {...r,chain,effects,extra,total:r.pScore+r.eScore+r.bonus+extra}
}
// 只算实际掷出的那一批。锁定、留存和施法产生的变化不能重复领奖。
function luck(dice){
 const rewards=[];
 if(dice.length>=3){
  for(const [field,label] of [['n','点'],['el','行']]){
   const n=dieCount(dice,field);
   if(n>=3)rewards.push([['','','','三','四','五'][n]+'同'+label,n===5?8:n===4?3:1]);
  }
  if(dice.length===5&&dieCount(dice,'el')===1)rewards.push(['五行齐全',3]);
 }
 return {names:rewards.map(x=>x[0]).join(' · '),value:rewards.reduce((a,x)=>a+x[1],0)}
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
