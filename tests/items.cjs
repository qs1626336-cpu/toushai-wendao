'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {powerOf,stageAt,calcHand,dieCount,boosted,luck,victory,freshRun,transformDice,charmChoices,curioChoices,evaluate,healCost,sellValue,nextSlotCost,makeSpiritDie,SCROLLS,RELICS}=Function(fs.readFileSync('src/rules.js','utf8')+';return {powerOf,stageAt,calcHand,dieCount,boosted,luck,victory,freshRun,transformDice,charmChoices,curioChoices,evaluate,healCost,sellValue,nextSlotCost,makeSpiritDie,SCROLLS,RELICS}')();
assert.deepEqual([0,399,400,749,750,1199,1200,1799,1800,2799,2800,4499,4500,9999].map(powerOf),[0,0,1,1,2,2,3,3,4,4,5,5,6,6]);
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

// 新增 8 张符箓（10..17）逐一验证（用无五行牌型的手牌精确隔离单符效果）
// 10 六阳真火：金5 木5 木6 水2 水1（一对5，计分骰 2 颗>=5）-> chips=(15+10)+30=55, mult=2+2=4 -> 220
assert.equal(score('金5 木5 木6 水2 水1',[10]).total,220);
// 11 聚宝盆：持有 35 点 -> +6 倍率；pair(19点, 2倍) -> 19*(2+6)=152
assert.equal(calcHand(raw(pair),{...freshRun(),coins:35,charms:[11]},{chain:0}).total,152);
// 12 双修功：两对(金1木1木2水2水4 -> 25+6=31点, 2倍) 首次打出成长 +2 -> 31*(2+2)=124；再打一对(19点, 2倍)也享 +2 -> 19*4=76
const sx1=calcHand(raw('金1 木1 木2 水2 水4'),{...freshRun(),charms:[12],shuangxiu:0},{chain:0});
assert.equal(sx1.grewShuangxiu,true);assert.equal(sx1.nextShuangxiu,2);assert.equal(sx1.total,124);
assert.equal(calcHand(raw(pair),{...freshRun(),charms:[12],shuangxiu:2},{chain:0}).total,76);
// 13 阴阳合璧：5颗全偶数 金2木2木4水6水6(两对2,6: 25+16=41点,2倍) + 40点 +6倍 -> 81*8=648
assert.equal(score('金2 木2 木4 水6 水6',[13]).total,648);
// 14 一元复始：四同属性金(金1金2金3金4火1: chips=76, base mult=8) -> 76*(8*1.5)=912
assert.equal(score('金1 金2 金3 金4 火1',[14]).total,912);
// 15 万法归宗：三带二(金2木2水2木4水4: 45+14=59, 4倍) *1.5=354；四同点(金1水1木1火1金4: 70+4=74, 7倍) *2=1036
assert.equal(score('金2 木2 水2 木4 水4',[15]).total,354);
assert.equal(score('金1 水1 木1 火1 金4',[15]).total,1036);
// 16 借假修真：两对(金1木1木2水2水4) 化作三带二 -> chips=45+(1+1+2+2+4=10)=55, mult=4 -> 220
const jia=score('金1 木1 木2 水2 水4',[16]);
assert.equal(jia.pName,'三带二');assert.equal(jia.total,220);
// 17 五行归一：四同属性(金1金2金3金4火1) 化作五同属性 -> chips=15(一对1)+70(五同属性)+11(5颗)=96, mult=2+6+2=10 -> 960
const gui=score('金1 金2 金3 金4 火1',[17]);
assert.equal(gui.eName,'五同属性');assert.equal(gui.total,960);

// 施法与灵骰印记（术 / 强术 / 玄 / 仙）
const alteredHand=raw(pair);alteredHand[0].altered=true;alteredHand[4].altered=true; // 金2参与, 水5不参与
const altRes=calcHand(alteredHand,freshRun(),{chain:0});
assert.equal(altRes.spellMult,2);assert.equal(altRes.chips,19);assert.equal(altRes.mult,4);assert.equal(altRes.total,76);
// 玄灵骰 (+25点 +3倍) 与 仙灵骰 (独立 ×1.5)
const xuanHand=raw(pair);xuanHand[0].mark='玄';
assert.equal(calcHand(xuanHand,freshRun(),{chain:0}).total,(19+25)*(2+3)); // 44*5=220
const xianHand=raw(pair);xianHand[0].mark='仙';
assert.equal(calcHand(xianHand,freshRun(),{chain:0}).total,Math.round(19*(2*1.5))); // 57
// 50% 半价回收与奇珍槽位解锁价格
assert.deepEqual([16,21,26,14,19,25].map(sellValue),[8,10,13,7,9,12]);
assert.deepEqual([3,4,5].map(s=>nextSlotCost({...freshRun(),shopSlots:s})),[5,8,null]);
// 炼化产出灵骰（全部 6 件支持自选五行，步罡/五行/归元额外支持自选点数）
const spRun=freshRun();
const bugang=makeSpiritDie(3,spRun,'木',4);
assert.equal(bugang.el,'木');assert.equal(bugang.n,4);assert.equal(bugang.mark,'术');
const shuang=makeSpiritDie(0,spRun,'水');
assert.equal(shuang.el,'水');assert.equal(shuang.n,6);assert.equal(shuang.mark,'玄');
const chosenFire=makeSpiritDie(5,spRun,'火',3);
assert.equal(chosenFire.el,'火');assert.equal(chosenFire.n,3);assert.equal(chosenFire.mark,'仙');
// 奇珍混池抽样不重复
for(let i=0;i<30;i++){
 const pick=curioChoices(5);assert.equal(pick.length,5);
 assert.equal(new Set(pick.map(x=>x.kind+':'+x.id)).size,5);
}

// 递增疗伤定价
const hRun=freshRun();
assert.deepEqual([0,1,2,3].map(h=>healCost({...hRun,heals:h})),[14,17,20,23]);

// 翻出即牌型购买点奖励 & 命中骰子 ID
for(const [ids,money,hitCount] of [['金1 火1 水1',2,3],['木4 木5 木1',2,3],['火1 火2 火3 火4 水6',4,4],
 ['金2 木2 水2 火2 土2',12,5],['土1 土2 土3 土4 土5',8,5],[all,4,5],['木1 水2 火3',0,0],['金2 木2',0,0]]){
 const lk=luck(raw(ids));
 assert.equal(lk.value,money,ids);assert.equal(lk.ids.length,hitCount,ids);
}

// 道具骰炼化同时加点与加倍
const run=freshRun();run.levels[0]=2;assert.deepEqual(boosted('两对',run),[30,2]);
// 金1 金2 木1 木2 金3: 两对(1,2) + 属性三带二(3金2木) + 复合 + 双生骰×2(+30点,+2倍) + 双喜临门(+30点,+2倍)
// chips=25+30+35+9+30=129, mult=2+2+3+2+2=11 -> 1419
assert.equal(calcHand(raw('金1 金2 木1 木2 金3'),{...run,charms:[0]},{chain:0}).total,1419);

for(let i=1;i<=5;i++){
 assert.deepEqual(victory(i),{base:7,bonus:Math.max(0,i-2),bossBonus:0,nextHP:Math.min(5,i+2)});
 assert.deepEqual(victory(i,true),{base:7,bonus:Math.max(0,i-2),bossBonus:5,nextHP:Math.min(5,i+2)});
}
for(let i=1;i<100000;i++)assert(stageAt(i).hp>stageAt(i-1).hp);
for(let i=0;i<60;i++){
 const trio=charmChoices([2,3,6]);
 assert.equal(trio.length,3);
 assert.equal((new Set([2,3,6,...trio])).size,6)
}
const abc=raw('金1 木2 火3');
const tests=[
 [0,null,{'金-1':{n:2,tempMark:'玄'}}],
 [1,null,{'金-1':{n:6,tempMark:'强术'},'木-2':{n:5,tempMark:'强术'}}],
 [2,null,{'金-1':{n:2,tempMark:'术'},'木-2':{n:1,tempMark:'术'}}],
 [3,1,{'金-1':{n:2,tempMark:'术'}}],[3,-1,{}],
 [4,'木',{'金-1':{el:'木',tempMark:'术'}}],
 [5,null,{'金-1':{el:'火',n:3,tempMark:'术'},'木-2':{el:'火',tempMark:'术'}}]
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
