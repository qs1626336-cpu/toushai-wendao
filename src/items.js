function resetLevel(index){
 const redraw=2+Number(run.charms.includes(3));
 s={index,redraw,maxDraw:redraw,pool:shuffle(runPool(run)),keep:[],fresh:[],selected:[],
    phase:'seed',hp:run.hp,enemyHP:stageAt(index).hp,damage:0,used:0,mods:{},chain:0,
    pair:false,warned:false,prev:'',gains:[],rolled:[],receipt:null,spell:null,pickReroll:null,bagUsed:false};
 history=[];lastHit=null;busy=false;settling=false;
 txt('feedback','');render();if(typeof syncSceneMusic==='function')syncSceneMusic()
}
const visibleDie=d=>s.mods[d.id]?{...d,...s.mods[d.id],altered:true}:d;
function toss(){
 if(s.phase!=='seed')return;
 s.keep=s.rolled=draw(3);s.phase='ready';render()
}
function roll(){
 if(s.phase!=='ready')return;
 s.fresh=s.rolled=draw(5);s.selected=[];s.phase='choose';render()
}
function submit(score){
 if(s.phase!=='choose'||s.selected.length!==5)return;
 // 存骰保留原相对次序；新骰按圆盘上的横坐标入列，避免飞行途中互穿。
 const leftToRight=[4,3,0,2,1].map(i=>s.fresh[i]);
 const kept=s.keep.concat(leftToRight).filter(d=>!s.selected.includes(d.id));
 s.keep=kept;s.fresh=[];s.selected=[];s.mods={};s.spell=null;
 s.prev=score.pName;s.chain=score.chain;s.pair=dieCount(kept,'n')>=2;
 if(score.grewShuangxiu)run.shuangxiu=score.nextShuangxiu;
 run.bestHit=Math.max(run.bestHit||0,score.total);
 s.used++;s.damage+=score.total;s.enemyHP=Math.max(0,stageAt(s.index).hp-s.damage);
 if(!s.enemyHP){
  const st=stageAt(s.index);
  s.phase='cleared';s.receipt=victory(s.hp,st.boss);
  run.coins+=s.receipt.base+s.receipt.bonus+s.receipt.bossBonus;run.hp=s.receipt.nextHP;
 }else{
  s.hp--;s.phase=s.hp?'ready':'lost'
 }
 render()
}
let toastTimer;
function notify(text,ms=1550){
 const box=$('toast');clearTimeout(toastTimer);box.hidden=false;
 box.textContent=text;
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
  box.animate([{translate:'0 9px',opacity:.1},{translate:'0 0',opacity:1}],{duration:165});
 toastTimer=setTimeout(()=>box.hidden=true,ms)
}
async function payLuck(mode){
 const r=luck(s.rolled);s.rolled=[];
 if(!r.value)return false;
 s.gains.push({...r,source:mode==='seed'?'初投':('第 '+(s.used+1)+' 手'+(mode==='reroll'?'重摇':'新骰'))});
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const row=$(mode==='seed'?'hold':'fresh');
 const allBtns=Array.from(row.children).filter(b=>b.dataset.die);
 const hitBtns=allBtns.filter(b=>r.ids.includes(b.dataset.die));
 const quietBtns=allBtns.filter(b=>!r.ids.includes(b.dataset.die));
 quietBtns.forEach(b=>b.classList.add('quiet'));
 // 结算处亮出醒目购买点奖励铭牌（像素数字）
 const formula=$('formula');
 formula.className='breakdown';
 formula.innerHTML='<div class="part luck active"><span>'+r.names+'</span><b class="luckWrap"><i class="coin"></i><em class="luckVal">+'+r.value+'</em></b></div>';
 const badge=formula.firstChild;
 pixelText(badge.querySelector('.luckVal'),21,'#ffea9e',1);
 bounce(badge,1.16);
 // 逐颗点亮触发奖励的骰子边缘，伴随星屑与递增音效
 for(let i=0;i<hitBtns.length;i++){
  const b=hitBtns[i],phys=b.querySelector('.physical')||b;
  b.classList.add('luckGlow');
  const resin=b.querySelector('.resin');
  if(resin&&!reduced)resin.animate([{transform:'scale(1)'},{transform:'scale(1.16) translateY(-5px)',offset:.35},{transform:'scale(1)'}],{duration:310,easing:'ease-out'});
  starSpray(phys,'#ffd966',10);tick(i+1,true);
  await delay(reduced?18:105);
 }
 await delay(reduced?24:220);
 // 从结算处（#formula）生成飞行光徽 + 金星拖尾，飞向左侧购买点（#money）
 const gameRect=$('game').getBoundingClientRect(),scale=1489/gameRect.width||1;
 const srcRect=badge.getBoundingClientRect(),dstRect=$('money').getBoundingClientRect();
 const sx=(srcRect.left+srcRect.width/2-gameRect.left)*scale,sy=(srcRect.top+srcRect.height/2-gameRect.top)*scale;
 const ex=(dstRect.left+dstRect.width/2-gameRect.left)*scale,ey=(dstRect.top+dstRect.height/2-gameRect.top)*scale;
 const mx=(sx+ex)/2,my=Math.min(sy,ey)-62;
 const fly=document.createElement('div');fly.className='coinFly';
 fly.innerHTML='<i class="coin"></i><b>+'+r.value+'</b>';
 fly.style.left=sx+'px';fly.style.top=sy+'px';
 $('game').append(fly);
 pixelText(fly.querySelector('b'),22,'#fff4b8',1);
 const trails=[];
 if(!reduced)for(let k=0;k<4;k++){
  const orb=document.createElement('i');orb.className='coinTrail';
  orb.style.left=sx+'px';orb.style.top=sy+'px';$('game').append(orb);
  trails.push(orb.animate([
   {transform:'translate(-50%,-50%) scale(.8)',opacity:.95},
   {transform:'translate(calc(-50% + '+(mx-sx)+'px),calc(-50% + '+(my-sy+((k%2?-1:1)*10))+'px)) scale(1.15)',opacity:.9,offset:.48},
   {transform:'translate(calc(-50% + '+(ex-sx)+'px),calc(-50% + '+(ey-sy)+'px)) scale(.25)',opacity:0}
  ],{duration:460,delay:36*(k+1),easing:'cubic-bezier(.28,.62,.35,1)',fill:'forwards'}).finished.then(()=>orb.remove()).catch(()=>orb.remove()));
 }
 const flyMs=reduced?45:510;
 sound(660,.14,.045,1.45);
 await fly.animate([
  {transform:'translate(-50%,-50%) scale(.88)',opacity:.95},
  {transform:'translate(calc(-50% + '+(mx-sx)+'px),calc(-50% + '+(my-sy)+'px)) scale(1.22)',opacity:1,offset:.46},
  {transform:'translate(calc(-50% + '+(ex-sx)+'px),calc(-50% + '+(ey-sy)+'px)) scale(.75)',opacity:1}
 ],{duration:flyMs,easing:'cubic-bezier(.32,.66,.35,1)',fill:'forwards'}).finished.catch(()=>{});
 fly.remove();await Promise.all(trails);
 // 飞抵瞬间入账，购买点跳涨并迸发金星
 run.coins+=r.value;txt('money',run.coins);
 bounce($('money'),1.48);starSpray($('money').parentElement,'#ffd966',16);
 sample('charm',.34,1.22);tick(5,true);
 notify(r.names+'　购买点 +'+r.value,1800);
 await delay(reduced?20:260);
 hitBtns.forEach(b=>b.classList.remove('luckGlow'));
 quietBtns.forEach(b=>b.classList.remove('quiet'));
 formula.className='';
 return true;
}
// 按同一套像素网格绘制符纸、法器和铜钱。小槽与择符页共用原图。
const iconCache=new Map();
const iconCv=document.createElement('canvas'),iconCtx=iconCv.getContext('2d');
const palettes=[
 ['#144544','#238775','#67e2b3','#e4ffb2'],
 ['#31295b','#604688','#bc9cff','#fff0c0'],
 ['#772e20','#ce5c2f','#ffbb43','#ffef9c']
];
const gemHues=['#72efbb','#97b5ff','#f09cde','#f5d372','#70e4f5','#fa9471'];
function icon(kind,id){
 const key=kind+id;if(iconCache.has(key))return iconCache.get(key);
 const can=iconCv,c=iconCtx;
 const paper=kind==='seal';
 can.width=paper?36:32;can.height=paper?66:32;
 c.clearRect(0,0,can.width,can.height);
 const ink='#081723',brass='#c6783c',gold='#ffce72',light='#fff3bf',red='#ff5745';
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const line=(x,y,u,v,col,w=1)=>{
  const len=Math.max(1,Math.abs(u-x),Math.abs(v-y));
  for(let j=0;j<=len;j++)rect(Math.round(x+(u-x)*j/len),Math.round(y+(v-y)*j/len),w,w,col);
 };
 const orb=(x,y,r,col)=>{for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));rect(x-w,y+j,w*2+1,1,col)}};
 const star=(x,y,col)=>{rect(x-2,y,5,1,col);rect(x,y-2,1,5,col);rect(x,y,1,1,light)};
 const square=(x,y,w,h,t,col)=>{rect(x+t,y,w-t*2,h,col);rect(x,y+t,w,h-t*2,col)};
 const coin=(x,y,r)=>{orb(x,y,r,ink);orb(x,y,r-1,brass);orb(x,y-1,r-2,gold);rect(x-2,y-2,5,5,brass);rect(x-1,y-1,3,3,ink)};
 if(paper){
  const [dark,mid,edge,hi]=palettes[CHARMS[id].tier];
  // 金轴、绢面、云纹、压印与吊穗
  rect(3,4,30,53,ink);rect(4,4,28,50,mid);rect(5,4,26,51,edge);rect(6,6,24,47,dark);
  rect(8,8,20,42,mid);rect(9,9,18,40,dark);
  for(let y of [1,52]){
   square(0,y,36,6,1,ink);rect(1,y+1,34,3,brass);rect(2,y+1,32,1,gold);rect(4,y,28,5,mid);
   rect(5,y,26,1,hi);rect(6,y+1,24,1,edge);rect(4,y+4,28,1,dark);
   for(let x of [3,30]){rect(x,y,3,5,brass);rect(x,y+1,3,2,light)}
  }
  for(const x of [7,25]){
   for(const y of [7,45]){rect(x,y,4,4,edge);rect(x+1,y+1,2,2,dark)}
   for(let y=16;y<42;y+=6)rect(x===7?7:28,y,1,3,mid)
  }
  rect(12,11,12,1,edge);rect(15,10,6,3,edge);
  rect(17,9,2,5,hi);orb(18,27,11,mid);orb(18,27,10,dark);
  rect(13,43,10,1,edge);rect(15,41,6,6,'#b84032');rect(16,42,4,1,light);
  rect(17,43,1,3,gold);rect(19,44,1,2,gold);rect(16,57,4,4,brass);
  rect(17,57,2,5,red);rect(15,61,6,3,'#b44030');rect(16,61,1,4,red);rect(19,61,1,5,red);
  switch(id){
   case 0: coin(14,25,6);coin(22,30,6);line(15,32,21,23,hi);star(23,19,light);break;
   case 1: for(let x of [12,18,24]){const y=x===18?22:29;line(18,34,x,y,edge);orb(x,y,4,mid);orb(x,y,3,gold);star(x,y,hi)}break;
   case 2: for(const [x,y,col] of [[18,19,gold],[25,25,'#5de58a'],[22,33,'#71cfff'],[14,33,red],[11,25,'#c5a0ff']]){orb(x,y,3,col);rect(x-1,y-1,2,2,hi)}star(18,26,hi);break;
   case 3: for(let j=0;j<3;j++){let y=21+j*5;line(10+j*2,y,22-j,y,hi,2);line(23-j,y,26-j,y-3,edge);line(26-j,y-3,23-j,y-4,edge)}break;
   case 4: line(11,34,25,18,hi,3);line(12,34,26,18,'#a3e8fc');line(10,28,18,35,gold,2);line(13,33,10,36,brass,2);star(23,29,gold);star(15,21,hi);break;
   case 5: orb(18,30,7,brass);orb(18,29,6,gold);orb(18,21,4,brass);orb(18,21,3,gold);rect(15,16,6,2,hi);rect(14,24,8,2,red);line(21,24,27,30,red);rect(15,27,2,3,hi);break;
   case 6: line(12,21,23,32,gold,3);line(12,33,24,20,hi,2);line(15,32,24,23,brass,3);line(17,22,22,27,red,2);star(15,18,hi);break;
   case 7: for(const y of [18,25,32]){line(11,y+4,18,y,gold,2);line(18,y,24,y+4,hi,2)}break;
   case 8: for(const x of [14,22]){line(x-3,22,x,18,hi,2);line(x,18,x+3,22,hi,2);line(x,22,x,34,edge,2)}rect(11,31,15,2,hi);star(18,26,gold);break;
   case 9: orb(18,27,9,hi);orb(18,27,8,ink);for(let y=-7;y<=7;y++)rect(18,27+y,Math.round(Math.sqrt(64-y*y)),1,hi);
    orb(18,23,4,hi);orb(18,31,4,ink);orb(18,23,1,ink);orb(18,31,1,hi);break;
   case 10: orb(18,29,7,red);orb(18,28,5,gold);orb(18,27,3,light);line(18,16,18,23,gold,2);line(12,21,15,25,red,2);line(24,21,21,25,red,2);star(18,17,hi);break;
   case 11: rect(10,27,16,7,brass);rect(11,28,14,5,gold);rect(12,33,12,2,brass);rect(9,25,18,2,hi);coin(14,23,4);coin(22,23,4);coin(18,20,4);star(18,14,light);break;
   case 12: orb(14,28,6,edge);orb(14,28,4,dark);orb(22,25,6,gold);orb(22,25,4,dark);line(14,28,22,25,hi,2);star(14,28,light);star(22,25,hi);break;
   case 13: for(const [x,y,col] of [[14,23,hi],[22,31,gold]]){line(x,y-5,x+5,y,col,2);line(x+5,y,x,y+5,col,2);line(x,y+5,x-5,y,col,2);line(x-5,y,x,y-5,col,2)}star(18,27,light);break;
   case 14: orb(18,27,9,edge);orb(18,27,7,dark);orb(18,27,5,hi);orb(18,27,3,gold);rect(17,26,2,2,light);star(18,17,hi);star(18,37,edge);break;
   case 15: for(const [dx,topY] of [[-6,20],[0,16],[6,20]]){line(18+dx,35,18+dx,topY,hi,2);rect(17+dx,topY,3,2,light);rect(16+dx,32,5,2,gold)}break;
   case 16: line(11,19,25,19,gold,2);line(11,35,25,35,gold,2);line(12,19,24,35,hi,2);line(24,19,12,35,edge,2);star(18,27,light);break;
   case 17: for(const [x,y,col] of [[18,18,gold],[25,24,'#5de58a'],[23,34,'#71cfff'],[13,34,red],[11,24,'#c5a0ff']]){line(x,y,18,27,edge);orb(x,y,2,col)}orb(18,27,4,gold);orb(18,27,2,light);break;
  }
 }else if(kind==='gem'){
  const hue=gemHues[id];
  square(1,2,30,30,4,ink);square(2,2,28,28,3,brass);square(2,1,28,26,3,gold);
  square(3,2,26,24,3,hue);square(4,3,24,22,2,ink);square(5,4,22,20,2,'#233648');
  rect(6,4,20,1,light);rect(7,25,18,1,hue);rect(7,27,18,1,'#7d472e');
  for(let x of [3,26])for(let y of [2,23]){rect(x,y,3,3,brass);rect(x,y,2,2,gold)}
  const spots=[[[15,14]],[[10,9],[20,19]],[[10,9],[15,14],[20,19]],[[10,9],[20,9],[10,19],[20,19]],
   [[10,9],[20,9],[15,14],[10,19],[20,19]],[[10,8],[20,8],[10,14],[20,14],[10,20],[20,20]]][id];
  for(const [x,y] of spots){const r=id?2:4;rect(x-r,y-r,r*2+1,r*2+1,ink);rect(x-r+1,y-r+1,r*2,r*2,hue);rect(x-r+1,y-r+1,2,2,light)}
  star(27,4,light)
 }else if(kind==='scroll'){
  // 像素悟道卷轴（玉轴 + 锦帛 + 篆印）
  const hue=gemHues[id%gemHues.length];
  rect(4,5,24,22,ink);rect(5,6,22,20,'#27414a');rect(6,7,20,18,'#f3dfae');rect(7,8,18,16,'#e3c485');
  for(const x of [2,26]){rect(x,3,4,26,ink);rect(x+1,4,2,24,brass);rect(x+1,4,1,24,gold);rect(x+1,2,2,2,light);rect(x+1,28,2,2,brass)}
  rect(9,10,14,2,hue);rect(9,14,12,2,'#6e4326');rect(9,18,14,2,'#6e4326');rect(18,21,5,3,red);
  star(26,5,light)
 }else if(kind==='lock'){
  // 像素秘宝铜锁
  rect(10,4,12,12,ink);rect(11,5,10,10,gold);rect(13,7,6,8,ink);rect(13,7,6,7,'#11242d');
  square(5,13,22,16,2,ink);square(6,14,20,14,2,brass);rect(7,15,18,12,gold);rect(8,16,16,10,'#9e5927');
  rect(8,15,16,2,light);orb(16,20,2,ink);rect(15,21,2,4,ink);star(24,10,light)
 }else if(kind==='pill'){
  // 像素丹瓶与翠绿回春丹
  rect(12,2,8,3,ink);rect(13,3,6,2,brass);rect(14,3,4,1,gold);
  rect(10,5,12,4,ink);rect(11,6,10,2,gold);rect(12,6,8,1,light);
  orb(16,19,11,ink);orb(16,19,10,'#175c4f');orb(16,18,9,'#2ea682');orb(16,17,7,'#5fe8af');
  orb(14,14,3,'#c8ffdd');rect(12,12,2,2,light);
  rect(14,15,4,10,'#fff5c8');rect(11,18,10,4,'#fff5c8');
  rect(15,16,2,8,'#60f2b5');rect(12,19,8,2,'#60f2b5');
  star(25,7,light)
 }else{
  rect(15,0,2,5,brass);rect(10,4,12,3,gold);square(6,7,20,16,3,'#89293a');
  square(7,7,18,14,3,'#de4634');rect(10,7,12,14,'#fc7939');rect(13,7,6,14,'#ffca67');
  for(let y of [10,17])rect(6,y,20,1,'#9d4227');rect(10,22,12,2,gold);
  rect(15,24,2,4,red);rect(13,28,6,3,red)
 }
 const out=can.toDataURL();iconCache.set(key,out);return out
}
function pict(kind,id,cls=''){return '<img draggable="false" class="'+cls+'" alt="" src="'+icon(kind,id)+'">'}
function showInventory(){
 txt('tally',run.charms.length+' / 3');txt('bagSize',run.bag===null?'0 / 1':'1 / 1');
 const box=$('charms'),tag=run.charms.join(',');
 if(box.dataset.held!==tag){
  box.dataset.held=tag;box.replaceChildren();
  for(let i=0;i<3;i++){
   const id=run.charms[i],q=CHARMS[id];
   if(!q){box.append(document.createElement('i'));continue}
   const el=button('charms','',()=>inspectCharm(id),'slot');
   el.dataset.id=id;el.title=q.name+' · '+q.desc;el.setAttribute('aria-label',q.name);
   el.innerHTML=pict('seal',id)+'<small>'+q.name.slice(0,2)+'</small>'
  }
 }
 for(let b of box.children)b.disabled=busy;
 const bag=$('bag'),q=RELICS[run.bag],bagKey=String(run.bag)+':'+(s.bagUsed?1:0);
 if(bag.dataset.held!==bagKey){
  bag.dataset.held=bagKey;
  bag.innerHTML=q?pict('gem',q.id)+'<div><strong>'+q.name+'</strong><small>'+(s.bagUsed?'本局已施法':'可施法 1/1')+'</small></div>':
   '<i class="emptygem"></i><div><strong>空置</strong><small>黑市装备法器</small></div>';
 }
 bag.classList.toggle('spent',!!q&&s.bagUsed);
 bag.disabled=busy;
}

// 结算时旧画面还在。保留物理骰的位置，刷新后从原位飞到真实存骰槽。
async function collectKeep(){
 const row=$('hold'),bounds=$('game').getBoundingClientRect(),scale=bounds.width/1489||1;
 const old=s.keep.map(d=>{
  const source=document.querySelector('#fresh [data-die="'+d.id+'"] .physical,#hold [data-die="'+d.id+'"] .physical');
  return source?.getBoundingClientRect()
 });
 $('table').classList.add('collecting');row.dataset.step='return';
 render();txt('formula','');txt('note','存骰归位');txt('available','归位中');
 const motions=[];
 for(let i=0;i<3;i++){
  const b=row.children[i];b.getAnimations().forEach(a=>a.cancel());
  const dst=b.querySelector('.physical').getBoundingClientRect(),src=old[i];
  if(!src)continue;
  const dx=(src.x-dst.x)/scale,dy=(src.y-dst.y)/scale;
  if(Math.hypot(dx,dy)<2)continue;
  const fromTray=dx>200;
  const frame=(q,lift,tilt,k)=>({transform:'translate('+dx*q+'px,'+(dy*q-lift)+'px) rotate('+tilt+'deg) scale('+k+')'});
  const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?45:fromTray?540:350;
  const motion=b.animate([frame(1,0,0,1),{...frame(.61,fromTray?50:14,fromTray?-11:0,1.07),offset:.42},
   {...frame(.025,2,2,1),offset:.86},frame(0,0,0,1)],
   {duration,delay:duration<100?0:motions.length*68,fill:'backwards',easing:'ease-in-out'});
  motions.push(motion.finished.catch(()=>{}));
 }
 await Promise.all(motions);
 $('table').classList.remove('collecting');row.dataset.step='ready';
 if(motions.length)sound(225,.09,.032,.45);
 if(s.pair&&run.charms.includes(6))notify('藏锋诀　下次出手总倍率 ×1.5')
}
