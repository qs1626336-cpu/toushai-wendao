const STAGES=[['游魂',900],['野鬼',1200],['怨灵',1450],['魇鬼',1650],['鬼王',1950]];
const ELEMENTS=['金','木','水','火','土'];
const POINTS=[['五同点',100,10],['四同点',70,7],['三带二',45,4],['顺子',40,4],['三同点',30,3],['两对',25,2],['一对',15,2],['散点',5,1]];
const ATTRS=[['五同属性',70,6],['四同属性',50,4],['属性三带二',35,3],['五行齐全',25,2],['三同属性',15,1],['无',0,0]];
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
 const pn=POINTS[pi],el=ATTRS[ei],hasE=el[1]>0;
 const base=pi===7&&hasE?0:pn[1], pMult=pi===7&&hasE?0:pn[2];
 const attr=el[1], eMult=el[2];
 const bonus=pi!==7&&hasE?2:0;
 let pipScore=0;
 for(const d of dice){
  const inP=pi===3?true:pi===7?!hasE:p[d.n]>=2;
  const inE=!hasE?false:(ei===2||ei===3||e[d.e]>=3);
  if(inP||inE)pipScore+=d.n;
 }
 const chips=base+attr+pipScore, mult=pMult+eMult+bonus;
 return {points:pn[0],base,pMult,element:el[0],attr,eMult,pipScore,bonus,chips,mult,total:Math.round(chips*mult)}
}
const CHOICES=[];
for(let i=0;i<256;i++){let indices=[0,1,2,3,4,5,6,7].filter(j=>i&(1<<j));if(indices.length===5)CHOICES.push(indices)}
function best(hand){
 let max=-1,choice;
 for(const c of CHOICES){const dice=c.map(i=>hand[i]),v=score(dice).total;if(v>max){max=v;choice=dice}}
 return choice
}
