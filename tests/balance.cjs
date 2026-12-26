// 不改浏览器、不给测试角色加分。用固定随机序列比较不同选骰策略的首次挑战。
const fs=require('fs');
let seed=242807;
const rng=Object.create(Math);
rng.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {basePool,shuffle,calcHand,stageAt,luck,victory,charms,market,create,dieCount,CHARMS,powerOf}=Function('Math',fs.readFileSync('src/rules.js','utf8')+
 ';return {basePool,shuffle,calcHand,stageAt,luck,victory,charms:charmChoices,market:SCROLLS,create:freshRun,dieCount,CHARMS,powerOf}')(rng);
const combos=[];
for(let v=0;v<256;v++){
 const ids=Array.from({length:8},(_,i)=>i).filter(i=>v&(1<<i));
 if(ids.length===5)combos.push(ids)
}
function sample(attempts,num=250){
 const outcomes=Array(31).fill(0),draws=[],earned=[],totals=[],sales=[],tiers=[0,0,0,0];
 for(let i=0;i<num;i++){
  const run=create();
  for(let lv=0;lv<30;lv++){
   if(!lv)run.charms.push(charms(run.charms)[0]);
   const pile=shuffle(basePool()),state={chain:0,pair:false,prev:''},before=run.coins;
   let h=pile.splice(0,3),damage=0,rounds=0;run.coins+=luck(h).value;
   while(run.hp>0){
    const f=pile.splice(0,5);run.coins+=luck(f).value;
    const all=h.concat(f);let best=null,ids;
    if(attempts<56)shuffle(combos);
    for(let t=0;t<attempts;t++){
     const group=combos[t],sc=calcHand(group.map(x=>all[x]),run,state);
     if(!best||best.total<sc.total){best=sc;ids=group}
    }
    h=[0,1,2,7,6,3,5,4].filter(j=>!ids.includes(j)).map(j=>all[j]);state.prev=best.pName;state.chain=best.chain;state.pair=dieCount(h,'n')>=2;
    if(best.grewShuangxiu)run.shuangxiu=best.nextShuangxiu;
    if(lv<3)tiers[powerOf(best.total)]++;damage+=best.total;rounds++;
    if(damage>=stageAt(lv).hp)break;
    run.hp--
   }
   if(!run.hp)break;
   const {base,bonus,bossBonus,nextHP}=victory(run.hp,stageAt(lv).boss);run.hp=nextHP;run.coins+=base+bonus+bossBonus;
   outcomes[lv+1]++;
   if(lv===2)earned.push(run.coins);
   if((lv+1)%3===0){
    const items=shuffle(market.slice()).slice(0,3).sort((a,b)=>[2,4,0,3,1,5].indexOf(a.id)-[2,4,0,3,1,5].indexOf(b.id));
    const pair=charms(run.charms).map(id=>CHARMS[id]).sort((a,b)=>b.cost-a.cost);
    if(lv===2)sales.push({both:run.coins>=Math.min(...items.map(q=>q.cost))+pair.at(-1).cost,
      spirit:run.coins>=21,rare:run.coins>=26,any:run.coins>=pair.at(-1).cost});
    const buy=pair.find(c=>c.cost<=run.coins);
    if(buy&&run.charms.length<3){run.coins-=buy.cost;run.charms.push(buy.id)}
    for(const item of items)if(run.coins>=item.cost){run.levels[item.id]++;run.coins-=item.cost}
   }
   if(lv<5){draws.push(rounds);totals.push(damage/rounds)}
  }
 }
 const mean=a=>+(a.reduce((m,n)=>m+n,0)/a.length).toFixed(2);
 const shares=Object.fromEntries(['both','spirit','rare','any'].map(k=>[k,mean(sales.map(q=>q[k]*100))]));
 earned.sort((a,b)=>a-b);
 console.log({tiers,shares,p10_p90:[.1,.9].map(f=>earned[Math.floor(f*earned.length)]),attempts,num,rounds1to5:mean(draws),avgHit1to5:mean(totals),firstMarket:mean(earned),cleared:outcomes.slice(1)})
}
for(const n of [8,20,56])sample(n,Number(process.argv[2])||250)
