'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {powerOf,stageAt,calcHand,dieCount,boosted,luck,victory,freshRun,transformDice,charmChoices,evaluate,healCost}=Function(fs.readFileSync('src/rules.js','utf8')+';return {powerOf,stageAt,calcHand,dieCount,boosted,luck,victory,freshRun,transformDice,charmChoices,evaluate,healCost}')();
assert.deepEqual([0,449,450,799,800,1199,1200,3713].map(powerOf),[0,0,1,1,2,2,3,3]);
const raw=a=>a.split(' ').map(t=>({n:+t[1],el:t[0],id:t[0]+'-'+t[1]}));
const score=(a,ids,state={chain:0})=>calcHand(raw(a),{...freshRun(),charms:ids},state);

// 散点无五行：5 颗点数均计入基础点
const bareHigh=evaluate(raw('金1 金2 木3 木4 水6'));
assert.equal(bareHigh.pName,'散点');assert.equal(bareHigh.pipScore,16);assert.equal(bareHigh.chips,21);assert.equal(bareHigh.mult,1);assert.equal(bareHigh.total,21);

// 顺子 + 五行齐全 + 复合：40+25+15=80点，4+2+2=8倍 → 640
const all='金1 木2 水3 火4 土5',high='金1 木2 水3 火4 土6',pair='金2 木2 木3 水6 水5';
assert.equal(evaluate(raw(all)).total,640);
// 双喜临门：一对(金2木2) 15+4=19点×2倍 → +20点 +1倍 = 39×3 = 117
assert.equal(score(pair,[0]).total,117);
// 双喜临门两对(金3金5金6木3木5 -> 属性三带二+两对3,5+复合):
// chips=25(两对)+35(属性三带二)+(3+5+6+3+5=22)+30=112; mult=2+3+2+2=9 -> 1008
assert.equal(score('金3 金5 金6 木3 木5',[0]).total,1008);
// 三花聚顶：三同点(2,2,2)+三同属性(无) -> chips=30+6=36, mult=3+3=6 -> 216
assert.equal(score('金1 水2 金2 木2 水5',[1]).total,216);
// 三花聚顶：四同点(1,1,1,1) -> chips=70+4=74, mult=7+5=12 -> 888
assert.equal(score('金1 水1 木1 火1 金4',[1]).total,888);
// 五气朝元：all -> (80+30)*(8+3)=110*11=1210
assert.equal(score(all,[2]).total,1210);
// 七星剑：all -> 80*(8+4)*1.5 = 80*18 = 1440
assert.equal(score(all,[4]).total,1440);
// 聚灵葫芦：四同属性金(金1金2金3金4火1 -> 一对1 + 四同金 + 复合):
// chips=15+50+(1+2+3+4+1=11)=76; mult=2+4+2+4=12 -> 912
assert.equal(score('金1 金2 金3 金4 火1',[5]).total,912);
// 藏锋诀：pair -> chips=19, mult=2*1.5=3 -> 57
assert.equal(score(pair,[6],{pair:true,chain:0}).total,57);
// 乘胜追击：pair 3连 -> chips=19, mult=2+6=8 -> 152
assert.equal(score(pair,[7],{chain:3,prev:'一对'}).total,152);
// 缩地成寸：high(1,2,3,4,6 五行齐全) -> 顺子(40,4)+五行(25,2)+复合(2)+pips(16)=81*8=648
assert.equal(score(high,[8]).total,648);
// 天地共鸣：all -> 80*(8*1.5)=960
assert.equal(score(all,[9]).total,960);
// 三符齐发 [2,4,9] 与乱序 [9,4,2] 完全等价：chips=110, mult=(8+3+4)*1.5*1.5=33.75 -> 3713
assert.equal(score(all,[2,4,9]).total,3713);
assert.equal(score(all,[9,4,2]).total,3713);

// 施法改造骰子参与计分 +2 倍率
const alteredHand=raw(pair);alteredHand[0].altered=true;alteredHand[4].altered=true; // 金2参与, 水5不参与
const altRes=calcHand(alteredHand,freshRun(),{chain:0});
assert.equal(altRes.spellMult,2);assert.equal(altRes.chips,19);assert.equal(altRes.mult,4);assert.equal(altRes.total,76);

// 递增疗伤定价
const hRun=freshRun();
assert.deepEqual([0,1,2,3].map(h=>healCost({...hRun,heals:h})),[14,17,20,23]);

// 翻出即牌型购买点奖励 & 命中骰子 ID
for(const [ids,money,hitCount] of [['金1 火1 水1',1,3],['木4 木5 木1',1,3],['火1 火2 火3 火4 水6',3,4],
 ['金2 木2 水2 火2 土2',11,5],['土1 土2 土3 土4 土5',8,5],[all,3,5],['木1 水2 火3',0,0],['金2 木2',0,0]]){
 const lk=luck(raw(ids));
 assert.equal(lk.value,money,ids);assert.equal(lk.ids.length,hitCount,ids);
}

// 道具骰炼化同时加点与加倍
const run=freshRun();run.levels[0]=2;assert.deepEqual(boosted('两对',run),[30,2]);
// 金1 金2 木1 木2 金3: 两对(1,2) + 属性三带二(3金2木) + 复合 + 双生骰×2(+30点,+2倍) + 双喜临门(+30点,+2倍)
// chips=25+30+35+9+30=129, mult=2+2+3+2+2=11 -> 1419
assert.equal(calcHand(raw('金1 金2 木1 木2 金3'),{...run,charms:[0]},{chain:0}).total,1419);

for(let i=1;i<=5;i++){
 assert.deepEqual(victory(i),{base:6,bonus:Math.max(0,i-2),nextHP:Math.min(5,i+2)})
}
for(let i=1;i<100000;i++)assert(stageAt(i).hp>stageAt(i-1).hp);
for(let i=0;i<60;i++){
 const pair=charmChoices([2,3,6]);
 assert.equal((new Set([2,3,6,...pair])).size,5)
}
const abc=raw('金1 木2 火3');
const tests=[
 [0,null,{'金-1':{n:2}}],
 [1,null,{'金-1':{n:6},'木-2':{n:5}}],
 [2,null,{'金-1':{n:2},'木-2':{n:1}}],
 [3,1,{'金-1':{n:2}}],[3,-1,{}],[4,'木',{'金-1':{el:'木'}}],
 [5,null,{'金-1':{el:'火'},'木-2':{el:'火'}}]
];
for(const [kind,val,expected] of tests)assert.deepEqual(transformDice(kind,abc.slice(0,kind===5?3:2),val),expected);
assert.deepEqual(abc,raw('金1 木2 火3'));
const source=fs.readFileSync('src/windows.js','utf8');
const examples=Function(source.slice(source.indexOf('const EXAMPLES'),source.indexOf('function scoreTable'))+';return EXAMPLES')();
assert.equal(Object.keys(examples).length,13);
for(const [key,[dice,num]] of Object.entries(examples)){
 const hand=raw(dice),r=evaluate(hand);assert([r.pName,r.eName].includes(key));
 const part=r.pName===key?'n':'el';
 const active=hand.map(d=>['顺子','散点','五行齐全','属性三带二'].includes(key)||hand.filter(x=>x[part]===d[part]).length>=(part==='n'?2:3));
 assert.deepEqual(active,[0,1,2,3,4].map(j=>j<num));
}
console.log('Items, Balatro scoring, escalating heal, luck IDs, progression and 13 hand examples OK');
