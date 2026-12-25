'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {powerOf,stageAt,calcHand,dieCount,boosted,luck,victory,freshRun,transformDice,charmChoices,evaluate}=Function(fs.readFileSync('src/rules.js','utf8')+';return {powerOf,stageAt,calcHand,dieCount,boosted,luck,victory,freshRun,transformDice,charmChoices,evaluate}')();
assert.deepEqual([0,299,300,449,450,599,600,1203].map(powerOf),[0,0,1,1,2,2,3,3]);
const raw=a=>a.split(' ').map(t=>({n:+t[1],el:t[0],id:t[0]+'-'+t[1]}));
const score=(a,ids,state={chain:0})=>calcHand(raw(a),{...freshRun(),charms:ids},state);
function plus(a,id,v,state){
 const r=score(a,[id],state),bare=evaluate(raw(a));
 assert.equal(r.total-bare.total,v);
}
const all='金1 木2 水3 火4 土5',high='金1 木2 水3 火4 土6',pair='金2 木2 木3 水6 水5';
plus(pair,0,15);plus('金3 金5 金6 木3 木5',0,35);
plus('金1 水2 金2 木2 水5',1,40);plus('金1 水1 木1 火1 金4',1,75);
plus(all,2,45);plus(all,4,90);plus('金1 金2 金3 金4 火1',5,60);
plus(pair,6,50,{pair:true,chain:0});plus(pair,7,90,{chain:3,prev:'一对'});
assert.equal(score(high,[8]).total,430);plus(all,9,50);assert.equal(score(all,[2,4,9]).total,615);
for(const [ids,money] of [['金1 火1 水1',1],['木4 木5 木1',1],['火1 火2 火3 火4 水6',3],
 ['金2 木2 水2 火2 土2',11],['土1 土2 土3 土4 土5',8],[all,3],['木1 水2 火3',0],['金2 木2',0]]){
 assert.equal(luck(raw(ids)).value,money,ids)
}
const run=freshRun();run.levels[0]=2;assert.equal(boosted('两对',run),40);
assert.equal(calcHand(raw('金1 金2 木1 木2 金3'),{...run,charms:[0]},{chain:0}).total,520);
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
console.log('Items, payout, progression and 13 hand examples OK');
