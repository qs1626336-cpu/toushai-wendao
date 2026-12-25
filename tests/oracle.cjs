const STAGES=[['游魂',500],['野鬼',800],['怨灵',1100],['魇鬼',1400],['鬼王',1900]];
const ELEMENTS=['金','木','水','火','土'];
const POINTS=[['五同点',400],['四同点',325],['三带二',275],['顺子',240],['三同点',195],['两对',120],['一对',80],['散点',30]];
const ATTRS=[['五同属性',375],['四同属性',300],['属性三带二',250],['五行齐全',115],['三同属性',80],['无',0]];
const POOL=Array.from({length:30},(_,id)=>({id,n:id%6+1,e:Math.floor(id/6)}));
function shuffled(random=Math.random){
 const a=POOL.slice();
 for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function score(dice){
 if(dice.length!==5) return null;
 const p=[0,0,0,0,0,0,0],e=[0,0,0,0,0];
 for(const d of dice){p[d.n]++;e[d.e]++}
 const x=Math.max(...p),y=Math.max(...e);
 const pi=x===5?0:x===4?1:x===3?(p.includes(2)?2:4):x===2?(p.indexOf(2)!==p.lastIndexOf(2)?5:6):(!p[6]||!p[1]?3:7);
 const ei=y===5?0:y===4?1:y===3?(e.includes(2)?2:4):y===1?3:5;
 const pn=POINTS[pi],el=ATTRS[ei],base=pi===7&&el[1]?0:pn[1],bonus=pi!==7&&el[1]?75:0;
 return {points:pn[0],base,element:el[0],attr:el[1],bonus,total:base+el[1]+bonus}
}
const CHOICES=[];
for(let i=0;i<256;i++){let indices=[0,1,2,3,4,5,6,7].filter(j=>i&(1<<j));if(indices.length===5)CHOICES.push(indices)}
function best(hand){
 let max=-1,choice;
 for(const c of CHOICES){const dice=c.map(i=>hand[i]),v=score(dice).total;if(v>max){max=v;choice=dice}}
 return choice
}
