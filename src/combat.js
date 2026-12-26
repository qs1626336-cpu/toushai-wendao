// 帧时间与战斗时间分开。止时期间只有法阵和飞剑受帧时间驱动。
let proc=null,still=null,flame=null,pausedMs=0;
const clamp01=v=>max(0,min(1,v));
const castPalette=['#ffd45b','#5cf3c6','#ff823d','#c98cff','#80edff','#ffe170','#f7a3ff'];
function ring(x,y,r,color,step=96,stretch=1,a=0){
 for(let i=0;i<step;i++){
  const u=a+i*tau/step,v=u+tau/step;
  line(color,x+r*cos(u),y+r*sin(u)*stretch,x+r*cos(v),y+r*sin(v)*stretch)
 }
}
function sparkle(x,y,w,c){
 path(c,1,x-w,y,x+w,y);path(c,1,x,y-w,x,y+w);rect('#fffddd',x,y,2,2)
}
function bolt(x1,y1,x2,y2,c,seed,w=2){
 let px=x1,py=y1;
 for(let i=1;i<=7;i++){
  const k=i/7,j=i<7?sin(seed+i*4.7)*12:0;
  const nx=x1+(x2-x1)*k+j,ny=y1+(y2-y1)*k+cos(seed+i*3.1)*(i<7?5:0);
  line(c,px,py,nx,ny,w);line('#ffffff',px,py,nx,ny,1);px=nx;py=ny;
 }
}
function sword(x,y,angle,L,c,trail=0){
 g.save();g.translate(round(x),round(y));g.rotate(angle);
 const a=round(-L*.7),size=L>60?3:2;
 if(trail>0){
  poly(c+'55',a-trail,0,a,-size*2,0,0,a,size*2);
  line(c+'cc',a-trail*.82,0,a,0);
 }
 poly('#071b29',a-1,-size-1,-6,-size-1,2,0,-6,size+2,a-1,size+2);
 poly(c,a,-size,-7,-size,1,0,-7,size+1,a,size+1);
 poly('#ffffdd',a,-size,-6,-size,0,0,a,1);
 line('#8c4031',-L,0,a,0,3);line('#ffe487',-L,0,a,0);
 path('#ffb43a',3,a+2,-size*3,a,0,a+2,size*3);line('#fff8bb',a,-size*2,a,size*2);
 rect(c,a-2,-1,3,3);rect('#ffb648',-L-1,-1,3,3);
 g.restore()
}
async function evoke(effect,order=0){
 const q=CHARMS[effect.id],slot=$('charms').querySelector('[data-id="'+q.id+'"]'),col=effect.xMult>1?'#ff9068':palettes[q.tier][2];
 const label=effect.label||(effect.add?'+'+effect.add:'化作顺子');
 const box=document.createElement('div');box.className='invocation';
 box.style.setProperty('--light',col);
 box.innerHTML=pict('seal',q.id)+'<div><b>'+q.name+'</b><strong>'+label+'</strong></div>';
 $('game').append(box);
 pixelText(box.querySelector('b'),41,'#fff0be',2);
 pixelText(box.querySelector('strong'),label.length>6?27:label.length>4?32:40,col,2);
 const art=box.firstChild,duration=reducedMotion()?380:840;
 if(slot){
  const origin=slot.firstChild.getBoundingClientRect(),dst=art.getBoundingClientRect(),scale=1489/$('game').getBoundingClientRect().width;
  const dx=(origin.x+origin.width/2-dst.x-dst.width/2)*scale,dy=(origin.y+origin.height/2-dst.y-dst.height/2)*scale;
  bounce(slot,1.4);starSpray(slot,col,18);
  if(!reducedMotion())art.animate([
   {transform:'translate('+dx+'px,'+dy+'px) scale(.55) rotate(-20deg)'},
   {transform:'translate('+(dx*.46)+'px,'+(dy*.22-63)+'px) scale(.95) rotate(17deg)',offset:.13},
   {transform:'scale(1.3) rotate(-8deg)',offset:.26,filter:'brightness(2.6)'},
   {transform:'scale(1)' ,offset:.39,filter:'brightness(1)'},{transform:'scale(1.08)',opacity:1,offset:.84},
   {transform:'translateY(-23px) scale(.7)',opacity:0}
  ],{duration,easing:'linear',fill:'forwards'})
 }
 proc={at:performance.now(),duration,col};
 box.lastChild.animate([{opacity:0,transform:'translateX(-35px)'},{opacity:1,transform:'none',offset:.18},{opacity:1,offset:.86},{opacity:0}],{delay:duration*.18,duration:duration*.82,fill:'both'});
 duck(.57,duration/1000*.75);sound(580,.17,.04,2.6,0,'noise');
 sample('charm',.5,1+order*.1,duration*.00016);sound(166,.28,.08,.4,duration*.00021);
 await delay(duration);proc=null;box.remove()
}
function drawProc(now){
 const {at,duration,col}=proc,p=clamp01((now-at)/duration),end=clamp01((1-p)*7);
 const k=clamp01((p-.075)*4.5),r=(1-(1-k)**3)*51;
 g.save();g.globalAlpha=k*end;
 rect('#060d2080',0,0,500,150);
 glow(200,84,92,col,.49*k*end);
 ring(200,84,r+5,col+'cc');seal(200,84,r,p*1.2,col);seal(200,84,r*.72,-p*.83,'#ffe29d');
 ring(200,84,r*1.33,col+'70',8,1,p*.57);
 for(let j=0;j<36;j++){
  const a=j*2.399,rad=r+(17+j%5*9)*p,dx=cos(a),dy=sin(a);
  const len=2+10*(1-p)**3;
  line(j%2?col:'#fff0b5',200+dx*rad,84+dy*rad,200+dx*(rad+len),84+dy*(rad+len),j%3?1:2);
 }
 for(let j=0;j<7;j++)sparkle(201+sin(p+j*7.1)*63,84+cos(p+j*7.1)*55,2,col);
 g.restore()
}
// 每个火舌由不同相位的几条低分辨率色带组成。按 2~6 档切换赤焰/紫雷/冰蓝/玄金/虚空紫金焰。
function ignite(banner,tier){
 const cv=document.createElement('canvas');cv.width=156;cv.height=55;cv.setAttribute('aria-hidden','true');
 banner.dataset.power=tier;banner.prepend(cv);flame={ctx:cv.getContext('2d'),tier};
 sound(390+tier*35,.18,.18,.23,0,'noise');sound(147+tier*12,.31,.09,.28)
}
const FLAME_PALETTES={
 2:['#c12924','#ff521e','#ffae27','#fffb96'],
 3:['#4d1f99','#8e3eff','#d78cff','#fff5ff'],
 4:['#403bea','#018bea','#22efff','#f0ffec'],
 5:['#b86814','#ffab26','#72ffbe','#fffee2'],
 6:['#6e168f','#e83bff','#ffcf56','#ffffff']
};
function drawFlame(now){
 const {ctx:c,tier}=flame,t=(reducedMotion()?0:now/1000);
 const colors=FLAME_PALETTES[tier]||FLAME_PALETTES[2];
 c.clearRect(0,0,156,55);
 for(let x=6;x<150;x++){
  const shape=Math.pow(max(0,1-((x-78)/71)**2),.65);
  let y=round(46-6*(1-shape));
  const boost=tier>=5?4:0;
  const h=(17+boost+abs(13*cos(x*.206+sin(t*10+x*.06))**5)+6*sin(x*.63-t*11)+6*sin(x*.3+t*19)+3*cos(x*1.27+t*5))*shape;
  for(let n=0;n<4;n++){
   const height=round(max(1,h*(1-n*.204)-n*.85));
   c.fillStyle=colors[n];c.fillRect(x,y-height,1,height)
  }
 }
 for(let i=0;i<42+(tier>=5?18:0);i++){
  const q=(t*(.64+i%4*.15)+i*.761)%1;
  c.fillStyle=colors[i%3+1];c.fillRect(round(11+i*83%133+sin(9*q+i)*4),round(40-40*q),i%2+1,2)
 }
}
function castLabel(tier){
 const label=$('castLabel');label.hidden=false;label.dataset.power=tier;
 txt('spellName',SPELLS[tier]);label.style.setProperty('--light',castPalette[tier]);
 label.animate([{opacity:0,scale:'.8'},{opacity:1,scale:'1.12',offset:.7},{opacity:1,scale:'1'}],{duration:180,fill:'both'})
}
async function prepareSkill(tier){
 if(tier)castLabel(tier);
 // 后三档（4:太虚止时, 5:九天剑域, 6:万剑归墟）全部触发逐级升级的时停！
 if(tier>=4){
  const normal=[1150,1360,1580][tier-4],short=[450,510,560][tier-4];
  const duration=reducedMotion()?short:normal;
  still={start:performance.now(),duration,tier};$('arena').classList.add('frozen');
  $('arena').dataset.still=tier;
  duck(.02,duration/1000+.18);
  sample('freeze',tier===6?.95:tier===5?.9:.84,tier===6?.86:tier===5?.94:1);
  sound(tier===6?96:tier===5?112:130,.68,.125,.18);
  if(tier>=5)sound(520,.25,.055,1.6,.22);
  if(tier===6){sound(240,.5,.09,.35,.45);sound(880,.22,.05,1.8,.75)}
  await delay(duration);
  pausedMs+=performance.now()-still.start;still=null;
  $('arena').classList.remove('frozen');delete $('arena').dataset.still
 }
 if(tier===0)sound(1350,.16,.082,.2,.12,'noise');
 if(tier>0){
  const vol=[0,.46,.6,.72,.82,.9,.98][tier],rate=[1,1.16,.88,1.06,1,.92,.84][tier];
  sample('spellSound',vol,rate);
  if(tier>=2){sound(115,.65,.128,.25,.2);sound(560,.17,.22,.24,.16,'noise')}
  if(tier===3){sound(920,.14,.11,.35,.1);sound(1420,.1,.09,.4,.22,'noise')}
  if(tier>=4)sample('spellSound',.46,.72,.145);
  if(tier>=5)sample('charm',.42,1.18,.26);
  if(tier===6){sample('spellSound',.55,.58,.29);sound(85,.72,.14,.22,.32)}
 }
}
function drawStill(now){
 const tier=still.tier||4,v=clamp01((now-still.start)/still.duration),p=clamp01(v*2.6),q=1-(1-p)**4;
 const x=250,y=80;
 g.save();
 if(tier===4){
  // 时停 ①：太虚止时（冰蓝星钟 + 八方寒剑）
  rect('#021937b2',0,0,500,150);
  glow(x,y,130,'#076389',.67);
  const color='#91f5ef',gold='#ffdd84',r=53*q;
  ring(x,y,r+7,color);ring(x,y,r+4,'#4389bf');ring(x,y,r,'#fff7bf');ring(x,y,r*.69,'#84eef999');
  seal(x,y,r*.83,-q*PI/2,'#5caada');
  for(let j=0;j<60;j++){
   const a=tau*j/60-PI*.5,tickLen=j%5?3:7;
   line(j%5?color:gold,x+r*cos(a),y+r*sin(a),x+(r-tickLen)*cos(a),y+(r-tickLen)*sin(a),j%5?1:2);
   if(j%5===0)sparkle(x+(r+6)*cos(a),y+(r+6)*sin(a),2,gold)
  }
  for(const [a,d,c] of [[q*PI*2-PI/2,43,color],[q*.48+.23,30,gold]])line(c,x,y,x+cos(a)*d*q,y+sin(a)*d*q,2);
  oval('#ffc353',x,y,5);oval('#fffce0',x,y,3);
  for(let i=0;i<8;i++){
   const left=i<4,j=i%4,dx=(left?-1:1)*(90+abs(j-1.5)*10+(1-q)*90),dy=(j-1.5)*23;
   const sx=x+dx,sy=y+dy;
   sword(sx,sy,Math.atan2(-dy,-dx),33+j*2,color,27*(1-q));sparkle(sx,sy,2,color)
  }
  for(let i=0;i<89;i++){const a=i*2.4,rad=73+(i*17%180)+(1-q)*65;rect(i%2?color:'#fffabe',x+cos(a)*rad,y+sin(a)*rad,1+i%2,1+i%2)}
  if(v>.82){
   const n=(v-.82)/.18;glow(x,y,135,'#59eaff',.98*n);
   line('#a2f9ff',x-240*n,y,x+240*n,y,round(4*n)+1);line('#ffffff',x-240*n,y,x+240*n,y)
  }
 }else if(tier===5){
  // 时停 ②：九天剑域（玄金双层反向星象罗盘 + 十二天剑环列苍穹）
  rect('#061918c8',0,0,500,150);
  glow(x,y,158,'#d48a24',.55);glow(x,y,95,'#38e8a8',.48);
  const gold='#ffe074',jade='#7affc9',r=58*q;
  ring(x,y,r+11,gold);ring(x,y,r+7,jade);ring(x,y,r,'#fff8c9');ring(x,y,r*.64,gold+'bb');ring(x,y,r*.36,jade);
  seal(x,y,r*.92,q*PI*.7,gold);seal(x,y,r*.62,-q*PI*1.1,jade);
  for(let j=0;j<24;j++){
   const a=tau*j/24+v*.4;
   line(j%2?gold:jade,x+r*cos(a),y+r*sin(a),x+(r+(j%2?5:10))*cos(a),y+(r+(j%2?5:10))*sin(a),j%2?1:2);
   if(j%3===0)sparkle(x+(r+13)*cos(a),y+(r+13)*sin(a),3,j%2?gold:jade)
  }
  // 十二天剑环列苍穹，朝向中心与敌方聚势
  for(let i=0;i<12;i++){
   const a=tau*i/12-PI/2+v*.35,rad=112+(1-q)*75,sx=x+cos(a)*rad*1.55,sy=y+sin(a)*rad*.58;
   sword(sx,sy,Math.atan2(y-sy,x-sx),36+(i%3)*4,i%2?gold:jade,30*(1-q));
   sparkle(sx,sy,2,i%2?gold:jade)
  }
  for(let i=0;i<120;i++){
   const a=i*2.39,rad=65+(i*23%210)+(1-q)*70;
   rect(i%3?gold:i%2?jade:'#ffffff',x+cos(a)*rad,y+sin(a)*rad*.72,1+i%2,1+i%2)
  }
  if(v>.78){
   const n=(v-.78)/.22;glow(x,y,165,'#ffe074',.95*n);
   line(jade,x-250*n,y-36*n,x+250*n,y+36*n,round(5*n)+1);
   line(gold,x-250*n,y+36*n,x+250*n,y-36*n,round(5*n)+1);
   line('#ffffff',x-250*n,y,x+250*n,y,2)
  }
 }else{
  // 时停 ③：万剑归墟（太初虚空三重日月星盘 + 空间裂纹闪电 + 十六仙剑绕阵 + 断层白金巨斩）
  rect('#0b0419dc',0,0,500,150);
  glow(x,y,185,'#a62eff',.6);glow(x,y,120,'#ffbf47',.52);
  const violet='#f3a2ff',gold='#ffe074',cyan='#8ff8ff',r=62*q;
  ring(x,y,r+14,violet);ring(x,y,r+9,gold);ring(x,y,r+3,cyan);ring(x,y,r*.74,'#ffffffcc');ring(x,y,r*.45,gold);
  seal(x,y,r*.98,q*PI,violet);seal(x,y,r*.72,-q*PI*1.3,gold);seal(x,y,r*.45,q*PI*1.8,cyan);
  // 中心旋转阴阳太极核
  oval(gold,x,y,round(12*q));oval('#120624',x,y,round(9*q));oval('#fffce8',x,y,round(4*q));
  // 虚空四方闪电裂纹
  if(v>.18){
   bolt(x,y,x-180*q,y-58*q,violet,v*16,2);bolt(x,y,x+185*q,y-52*q,cyan,v*16+2,2);
   bolt(x,y,x-170*q,y+58*q,gold,v*16+4,2);bolt(x,y,x+175*q,y+55*q,violet,v*16+6,2);
  }
  // 十六柄紫金/青金仙剑分内外双环悬空聚势
  for(let i=0;i<16;i++){
   const inner=i%2===0,a=tau*i/16+(inner?v*.65:-v*.45);
   const rx=(inner?115:178)+(1-q)*70,ry=(inner?46:66)+(1-q)*25;
   const sx=x+cos(a)*rx,sy=y+sin(a)*ry;
   const col=i%3===0?gold:i%3===1?violet:cyan;
   sword(sx,sy,Math.atan2(y-sy,x-sx),inner?34:44,col,34*(1-q));
   sparkle(sx,sy,3,col)
  }
  for(let i=0;i<150;i++){
   const a=i*2.4,rad=50+(i*29%230)+(1-q)*85;
   rect(i%3===0?'#ffffff':i%2?violet:gold,x+cos(a)*rad,y+sin(a)*rad*.75,2,2)
  }
  // 终结一瞬：横贯全屏的空间断层巨斩
  if(v>.74){
   const n=(v-.74)/.26;
   glow(x,y,210,'#f7a8ff',n);glow(x,y,140,'#ffffff',n*.85);
   poly('#f29eff88',0,y-14*n,500,y-4*n,500,y+14*n,0,y+4*n);
   line('#ffe17d',0,y-8*n,500,y+8*n,round(5*n)+1);
   line('#ffffff',0,y-2,500,y+2,round(4*n)+1);
  }
 }
 g.restore()
}
function drawSpell(tier,u,t){
 if(u<0||u>.88)return;
 const c=castPalette[tier],f=clamp01(u/.19),p=clamp01((u-.16)/.315),q=clamp01((u-.45)/.43);
 if(tier>=4&&u<.58)rect(tier===6?'#14042a77':tier===5?'#0a211866':'#072e5566',0,0,500,150);
 if(u<.53){
  // 先列阵，后收束于同一命中点。
  const n=[0,3,5,7,9,12,16][tier];
  for(let i=0;i<n;i++){
   const j=i-(n-1)/2,dist=j/(n-1)*2,k=p**1.75;
   const x=106+48*f+252*k-abs(dist)*(tier>=5?26:16)*(1-k),y=84+dist*(36+tier*3+9*sin(PI*p))*(1-k)*f;
   const a=Math.atan2(86-y,max(20,404-x));
   const sc=tier===6?(i%3===0?'#ffe074':i%3===1?'#f7a3ff':'#8cf7ff'):tier===5?(i%2?'#ffe170':'#76ffc6'):c;
   sword(x,y,a,round((j===0?42+tier*6:28+tier*2)*f+1),sc,24+65*p);
   if(tier>1)glow(x-15,y,24+tier*2,sc,.3)
  }
  if(tier===2){
   for(let i=0;i<125;i++){
    const a=(i*.37+u*2)%1,y=84+sin(a*16+i*2)*a*40;
    rect(i%3?'#ff6326':'#ffef79',156+p*243-a*88,y,2+i%4,2)
   }
  }
  if(tier===3){
   // 紫霄雷剑：飞行途中的紫色雷弧
   bolt(140+p*210,16,385+sin(t*30)*18,86,'#c98cff',t*20,2);
   for(let i=0;i<80;i++){
    const a=(i*.41+u*2.4)%1;
    rect(i%2?'#d79eff':'#fff5ff',150+p*248-a*90,82+sin(a*20+i)*36*a,2,2)
   }
  }
  if(tier>=4)for(let j=0;j<(tier>=5?4:3);j++){
   const x=152+j*(tier>=5?62:74);
   ring(x,82,42+tier*2+8*sin(t*12+j),tier===6?'#f29eff':tier===5?'#76ffc6':'#66dcea',50,.98);
   seal(x,82,34+tier*2,t*(j%2?1:-1)+j,c)
  }
 }
 if(u>.445){
  const y=87;burst(403,y,q,c);
  g.save();g.globalAlpha=1-q;
  if(tier===3){
   // 紫霄天雷直劈敌阵
   bolt(403,0,403,130,'#d093ff',t*26,4);bolt(378,0,403,95,'#9d66ff',t*26+3,2);bolt(428,0,403,95,'#ffffff',t*26+6,2);
  }
  if(tier>=2){
   for(let i=0;i<17+tier*2;i++){
    const x=335+i*7,h=max(2,(62+tier*5+23*sin(i*2+u*44))*sin(PI*i/(17+tier*2)));
    poly(c+'c4',x,129,x+11,129,x+sin(i*3)*17+9,round(129-h));
    poly('#ffe68a',x+2,128,x+7,128,x+5,round(127-h*.57))
   }
   ring(403,131,32+(86+tier*10)*q,c,96,.145)
  }
  for(let j=0;j<min(9,tier*2-1);j++){
   let a=.79+j*1.65,dx=cos(a)*(69+q*52),dy=sin(a)*(69+q*52);
   line(c,403-dx,y-dy,403+dx,y+dy,j===0?7:3);line('#fffee1',403-dx,y-dy,403+dx,y+dy,j===0?3:1)
  }
  if(tier>=4){
   // 斩击破空与碎片外扩；5/6 档叠加冲天灵柱与星河崩碎
   const x=403+q*22;
   poly(tier===6?'#ffd8ff':tier===5?'#fff2b0':'#c3ffff',95,118,x-26,84,498,68,x,92);
   if(tier>=5){
    const beamW=round((1-q)*(tier===6?56:36));
    if(beamW>1){
     rect(tier===6?'#f09bff88':'#ffe07488',403-beamW/2,0,beamW,134);
     rect('#ffffffcc',403-beamW/4,0,max(2,beamW/2),134);
    }
    if(tier===6){
     bolt(350,0,403,128,'#ffe074',t*30,3);bolt(456,0,403,128,'#8cf7ff',t*30+5,3);
     ring(403,y,48+q*88,'#ffe074',72,.55);
    }
   }
   for(let j=0;j<24+tier*4;j++){
    const a=j*2.4,d=(20+(j%7)*16)*sqrt(q),sx=x+d*cos(a),sy=y+d*sin(a)*.83;
    poly(j%3===0?'#ffffff':j%2?c:'#ffe68a',sx,sy,sx+4,sy,sx+12*cos(a),sy+10*sin(a))
   }
  }
  seal(403,y,34+q*(35+tier*4),t,c);g.restore();
 }
}
// 10 只怪物各自专属的反击音效与招式视觉特效
function counterSfx(id){
 if(id===0){sound(760,.11,.08,1.9,0,'triangle');sound(1320,.09,.07,.35,.06,'noise')}
 else if(id===1){sound(135,.22,.09,.45,0,'sawtooth');for(let k=0;k<3;k++)sound(920-k*140,.07,.08,.4,k*.055,'noise')}
 else if(id===2){sound(640,.18,.055,1.45,0,'sine');for(let k=0;k<3;k++)sound(1180+k*160,.07,.06,.5,k*.06,'triangle')}
 else if(id===3){sound(98,.3,.1,.32,0,'sawtooth');sound(310,.22,.08,.55,.04,'noise');sound(480,.14,.05,.72,.12,'square')}
 else if(id===4){sound(68,.42,.14,.22,0,'sawtooth');sound(115,.36,.12,.28,.04,'triangle');sound(380,.26,.11,.18,.06,'noise')}
 else if(id===5){sound(1460,.14,.06,.52,0,'sawtooth');for(let k=0;k<4;k++)sound(1240-k*90,.06,.05,.45,k*.04,'noise')}
 else if(id===6){sound(520,.32,.055,1.18,0,'sine');sound(780,.28,.04,.86,.05,'sine');sound(940,.22,.04,.32,.1,'noise')}
 else if(id===7){sound(1920,.14,.065,1.32,0,'triangle');sound(280,.18,.09,.25,.05,'noise');sound(135,.26,.09,.3,.08,'sawtooth')}
 else if(id===8){sound(165,.28,.08,.7,0,'sine');sound(250,.22,.07,1.4,.06,'triangle');sound(640,.26,.09,.22,.08,'noise')}
 else{sound(62,.48,.15,.2,0,'sawtooth');sound(108,.4,.12,.32,.05,'square');sound(1150,.18,.11,.35,.08,'noise');sound(820,.2,.08,.45,.15,'noise')}
}
function drawCounterFx(id,u,t,span){
 const fly=u>.82&&u<1.20,hit=u>1.08&&u<1.50;
 if(fly){
  const q=span(.82,.34),x=378-282*q;
  if(id===0){
   // 刀魈：旋转血锈飞刀
   const y=114-sin(q*PI)*24,ang=-t*28;
   glow(x,y,22,'#ff7440',.7);
   g.save();g.translate(round(x),round(y));g.rotate(ang);
   poly('#c95838',-9,-3,10,-4,12,2,-7,4);poly('#ffe7ba',-8,-3,9,-4,9,-1,-8,-1);rect('#5e3824',-12,-1,5,3);
   g.restore();
   for(let k=1;k<=6;k++)rect(k%2?'#ff9c54':'#c94932',x+k*8,y+sin(q*18+k)*4,3,2);
  }else if(id===1){
   // 噬骨犬：三道交叉血红利爪扑袭
   const y=104-sin(q*PI)*14;
   glow(x,y,28,'#e62938',.75);
   for(let k=-1;k<=1;k++){
    const cy=y+k*9;
    line('#8c101c',x-18,cy-5,x+28,cy+6,4);
    line('#ff4d5a',x-16,cy-4,x+24,cy+5,2);
    line('#ffd6cc',x-12,cy-3,x+14,cy+3,1);
   }
  }else if(id===2){
   // 符枪骷：三道幽蓝符纸枪芒贯刺
   for(let k=0;k<3;k++){
    const qq=clamp01((q-k*.09)/.82);if(qq<=0)continue;
    const bx=372-278*qq,by=72+k*16;
    glow(bx,by,20,'#76e6ff',.68);
    line('#6b48d6',bx-14,by,bx+44,by,5);line('#8ff4ff',bx-18,by,bx+32,by,2);
    rect('#ffeeb8',bx+14,by-4,4,8);rect('#d13b3b',bx+15,by-2,2,4);
   }
  }else if(id===3){
   // 怨轮尸：翻滚腐黄怨气弹 + 飞转木轮残影
   const y=112-abs(sin(q*PI*2))*10;
   glow(x,y,26,'#d8a43b',.72);
   ring(x,y,13,'#8f6532',24,1,-t*18);
   for(let k=0;k<6;k++){const a=-t*18+k*PI/3;line('#c9944a',x,y,x+cos(a)*12,y+sin(a)*12,1)}
   for(let k=0;k<18;k++){
    const bx=x+12+k*5,by=y+sin(t*14+k*.7)*8;
    rect(k%3?'#d6b252':'#b83a2d',bx,by,3,3);
   }
  }else if(id===4){
   // 青面夜叉 (BOSS①)：碎山震棒地裂冲击波
   const gx=368-274*q;
   glow(gx,126,34,'#7be86e',.72);
   line('#6ee87c',gx,132,374,132,4);line('#fff1a6',gx,131,374,131,2);
   for(let i=0;i<9;i++){
    const sx=gx+i*14;if(sx>378)continue;
    const h=max(3,(24-i*2)*sin(clamp01((378-sx)/40)*PI*.5));
    poly('#596957',sx-4,133,sx+5,133,sx+1,133-h);
    poly('#a8ff8a',sx-2,132,sx+2,132,sx,132-h*.85);
   }
   for(let k=0;k<16;k++)rect(k%2?'#c6ff8c':'#8a7e63',gx+cos(k*2.1+q*9)*16,126-abs(sin(k*1.7+q*8))*26,2,2);
  }else if(id===5){
   // 鸦骨煞：黑羽漫天箭雨
   for(let k=0;k<11;k++){
    const qq=clamp01((q-k*.028)/.76);if(qq<=0)continue;
    const fx=382-290*qq,fy=64+(k%5)*13+sin(qq*6+k)*5;
    line('#121826',fx-10,fy,fx+12,fy-2,3);line('#7993bf',fx-10,fy,fx+4,fy-1,1);
    rect('#e8f0ff',fx-11,fy,2,1);
   }
   glow(x,90,26,'#6882b8',.55);
  }else if(id===6){
   // 四臂鬼姬：六团螺旋幽火噬魂
   for(let k=0;k<6;k++){
    const qq=clamp01((q-k*.045)/.78);if(qq<=0)continue;
    const fx=378-286*qq,fy=86+sin(qq*PI*3+k*1.05)*(22*(1-qq*.5));
    const col=k%2?'#69f5ff':'#f28dff';
    glow(fx,fy,15,col,.75);
    oval(col,fx,fy,4,3);oval('#ffffff',fx-1,fy,2,2);
    rect(col,fx+6,fy+sin(t*16+k)*2,3,2);
   }
  }else if(id===7){
   // 玄甲鬼将：巨大弯月形居合血斩
   const y=92;
   glow(x,y,38,'#ff3842',.82);
   for(let a=-1.05;a<=1.05;a+=.11){
    const cx=x-cos(a)*22,cy=y+sin(a)*34;
    rect('#450912',cx+4,cy,7,4);rect('#ff2a3c',cx,cy,5,3);rect('#fff0e8',cx-2,cy,2,2);
   }
   for(let k=0;k<18;k++)rect(k%2?'#ff4a56':'#220a14',x+10+k*5,y+sin(k*1.3+t*14)*22,4,2);
  }else if(id===8){
   // 腐腹灯魔：翻滚翠绿毒雾弹与腐液气泡
   for(let k=0;k<9;k++){
    const qq=clamp01((q-k*.035)/.78);if(qq<=0)continue;
    const fx=372-280*qq,fy=96-sin(qq*PI)*(22+(k%3)*10)+(k%4-1.5)*6;
    const col=k%3===0?'#d9ff59':'#4ad649';
    glow(fx,fy,14,col,.65);
    oval('#1f5e24',fx,fy,5,4);oval(col,fx-1,fy-1,3,3);rect('#f2ffad',fx-2,fy-2,1,1);
   }
  }else{
   // 赤牛鬼王 (BOSS②)：修罗焚天血炎魔雷巨波
   const bx=372-282*q,y=86;
   glow(bx,y,46,'#ff2e1f',.92);glow(bx+24,y,36,'#ffaa33',.72);
   poly('#7a0c14cc',bx-16,y,bx+72,y-24,bx+72,y+24);
   poly('#ff3d24dd',bx-12,y,bx+56,y-14,bx+56,y+14);
   poly('#ffe68a',bx-6,y,bx+36,y-6,bx+36,y+6);
   bolt(bx+64,y-10,bx-12,y+sin(t*24)*8,'#ff5964',t*26,2);
   bolt(bx+64,y+10,bx-10,y-sin(t*22)*8,'#ffd266',t*26+4,1);
   for(let k=0;k<28;k++)rect(k%3?'#ff5226':'#ffeb85',bx+k*4,y+sin(k*2.1+t*20)*18,3,2);
  }
 }
 if(hit){
  const q=span(1.08,.40),hx=95,hy=91;
  const cols=['#ff8345','#ff3648','#7eeeff','#d9a941','#7cf072','#7e98c9','#b688ff','#ff384c','#6ee84f','#ff4426'];
  burst(hx,hy,q,cols[id]||'#ec5ca7');
  g.save();g.globalAlpha=1-q;
  if(id===1){
   // 血爪三连斜裂
   for(let k=-1;k<=1;k++){line('#ff2e44',hx-24+k*7,hy-20,hx+24+k*7,hy+20,3);line('#ffe0dc',hx-22+k*7,hy-19,hx+22+k*7,hy+19,1)}
  }else if(id===4){
   // 震地冲击环
   ring(hx,132,14+56*q,'#96ff78',48,.18);
  }else if(id===6){
   // 苍白鬼莲与鬼爪印
   seal(hx,hy,16+22*q,t*3,'#8ff8ff');
  }else if(id===7){
   // 居合一闪白红巨叉斩
   line('#ff243a',hx-36,hy+22,hx+38,hy-24,6);line('#ffffff',hx-36,hy+22,hx+38,hy-24,2);
  }else if(id===8){
   // 毒沼气泡
   for(let k=0;k<10;k++)oval(k%2?'#7cf24b':'#d8ff66',hx+cos(k*1.9)*26*q,hy+16-q*28+(k%3)*8,3,2);
  }else if(id===9){
   // 修罗血雷冲天柱
   const w=round((1-q)*26);
   if(w>1){rect('#ff352288',hx-w/2,12,w,122);rect('#ffe996cc',hx-w/4,12,max(2,w/2),122)}
   bolt(hx,14,hx+sin(t*30)*12,130,'#ff6961',t*24,3);
   ring(hx,132,18+66*q,'#ff5433',56,.2);
  }
  g.restore();
 }
}
