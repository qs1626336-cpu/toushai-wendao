// 帧时间与战斗时间分开。止时期间只有法阵和飞剑受帧时间驱动。
let proc=null,still=null,flame=null,pausedMs=0;
const clamp01=v=>max(0,min(1,v));
const castPalette=['#ffd45b','#5cf3c6','#ff823d','#80edff'];
function ring(x,y,r,color,step=96,stretch=1,a=0){
 for(let i=0;i<step;i++){
  const u=a+i*tau/step,v=u+tau/step;
  line(color,x+r*cos(u),y+r*sin(u)*stretch,x+r*cos(v),y+r*sin(v)*stretch)
 }
}
function sparkle(x,y,w,c){
 path(c,1,x-w,y,x+w,y);path(c,1,x,y-w,x,y+w);rect('#fffddd',x,y,2,2)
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
// 每个火舌由不同相位的几条低分辨率色带组成。出手后即释放画布。
function ignite(banner,tier){
 const cv=document.createElement('canvas');cv.width=156;cv.height=55;cv.setAttribute('aria-hidden','true');
 banner.dataset.power=tier;banner.prepend(cv);flame={ctx:cv.getContext('2d'),tier};
 sound(390,.18,.18,.23,0,'noise');sound(147,.31,.09,.28)
}
function drawFlame(now){
 const {ctx:c,tier}=flame,t=(reducedMotion()?0:now/1000);
 const colors=tier===3?['#403bea','#018bea','#22efff','#f0ffec']:['#c12924','#ff521e','#ffae27','#fffb96'];
 c.clearRect(0,0,156,55);
 for(let x=6;x<150;x++){
  const shape=Math.pow(max(0,1-((x-78)/71)**2),.65);
  let y=round(46-6*(1-shape));
  const h=(17+abs(13*cos(x*.206+sin(t*10+x*.06))**5)+6*sin(x*.63-t*11)+6*sin(x*.3+t*19)+3*cos(x*1.27+t*5))*shape;
  for(let n=0;n<4;n++){
   const height=round(max(1,h*(1-n*.204)-n*.85));
   c.fillStyle=colors[n];c.fillRect(x,y-height,1,height)
  }
 }
 for(let i=0;i<42;i++){
  const q=(t*(.64+i%4*.15)+i*.761)%1;
  c.fillStyle=colors[i%3+1];c.fillRect(round(11+i*83%133+sin(9*q+i)*4),round(40-40*q),i%2+1,2)
 }
}
function castLabel(tier){
 const label=$('castLabel');label.hidden=false;label.dataset.power=tier;
 txt('spellName',SPELLS[tier]);label.style.setProperty('--light',castPalette[tier]);
 label.animate([{opacity:0,scale:'.8'},{opacity:1,scale:'1.1',offset:.7},{opacity:1,scale:'1'}],{duration:168,fill:'both'})
}
async function prepareSkill(tier){
 if(tier)castLabel(tier);
 if(tier===3){
  const duration=reducedMotion()?490:1180;
  still={start:performance.now(),duration};$('arena').classList.add('frozen');
  duck(.025,duration/1000+.15);sample('freeze',.84);sound(130,.59,.115,.19);
  await delay(duration);pausedMs+=performance.now()-still.start;still=null;$('arena').classList.remove('frozen')
 }
 if(tier===0)sound(1350,.16,.082,.2,.12,'noise');
 if(tier>0){
  sample('spellSound',[0,.46,.6,.83][tier],tier===1?1.16:tier===2 ? .88 : 1);
  if(tier>1){sound(115,.65,.128,.25,.2);sound(560,.17,.22,.24,.16,'noise')}
  if(tier===3)sample('spellSound',.42,.73,.145)
 }
}
function drawStill(now){
 const v=clamp01((now-still.start)/still.duration),p=clamp01(v*2.8),q=1-(1-p)**4;
 g.save();
 rect('#021937b0',0,0,500,150);const x=250,y=84;
 glow(x,y,130,'#076389',.67);
 const color='#91f5ef',gold='#ffdd84',r=53*q;
 ring(x,y,r+7,color);ring(x,y,r+4,'#4389bf');ring(x,y,r,'#fff7bf');ring(x,y,r*.69,'#84eef999');
 seal(x,y,r*.83,-q*PI/2,'#5caada');
 for(let j=0;j<60;j++){
  const a=tau*j/60-PI*.5,tick=j%5?3:7;
  line(j%5?color:gold,x+r*cos(a),y+r*sin(a),x+(r-tick)*cos(a),y+(r-tick)*sin(a),j%5?1:2);
  if(j%5===0)sparkle(x+(r+6)*cos(a),y+(r+6)*sin(a),2,gold)
 }
 for(const [a,d,c] of [[q*PI*2-PI/2,43,color],[q*.48+.23,30,gold]]){
  line(c,x,y,x+cos(a)*d*q,y+sin(a)*d*q,2)
 }
 oval('#ffc353',x,y,5);oval('#fffce0',x,y,3);
 // 八方剑悬停，最后一刻向虚空聚力。
 for(let i=0;i<8;i++){
  const left=i<4,j=i%4,dx=(left?-1:1)*(90+abs(j-1.5)*10+(1-q)*90),dy=(j-1.5)*23;
  const sx=x+dx,sy=y+dy;
  sword(sx,sy,Math.atan2(-dy,-dx),33+j*2,color,27*(1-q));
  sparkle(sx,sy,2,color)
 }
 for(let i=0;i<89;i++){
  const a=i*2.4,rad=73+(i*17%180)+(1-q)*65;
  rect(i%2?color:'#fffabe',x+cos(a)*rad,y+sin(a)*rad,1+i%2,1+i%2)
 }
 if(v>.83){
  const n=(v-.83)/.17;glow(x,y,135,'#59eaff',.98*n);
  line('#a2f9ff',x-240*n,y,x+240*n,y,round(4*n)+1);
  line('#ffffff',x-240*n,y,x+240*n,y)
 }
 g.restore()
}
function drawSpell(tier,u,t){
 if(u<0||u>.85)return;
 const c=castPalette[tier],f=clamp01(u/.19),p=clamp01((u-.16)/.315),q=clamp01((u-.45)/.4);
 if(tier===3&&u<.58)rect('#072e5566',0,0,500,150);
 if(u<.53){
  // 先列阵，后收束于同一命中点。
  const n=[0,3,5,9][tier];
  for(let i=0;i<n;i++){
   const j=i-(n-1)/2,dist=j/(n-1)*2,k=p**1.75;
   const x=114+48*f+242*k-abs(dist)*16*(1-k),y=85+dist*(38+9*sin(PI*p))*(1-k)*f;
   const a=Math.atan2(86-y,max(20,404-x));
   sword(x,y,a,round((j===0?42+tier*9:29+tier*3)*f+1),c,24+63*p);
   if(tier>1)glow(x-15,y,24,c,.28)
  }
  if(tier===2){
   for(let i=0;i<125;i++){
    const a=(i*.37+u*2)%1,y=84+sin(a*16+i*2)*a*40;
    rect(i%3?'#ff6326':'#ffef79',156+p*243-a*88,y,2+i%4,2)
   }
  }
  if(tier===3)for(let j=0;j<3;j++){
   const x=171+j*74;
   ring(x,82,46+8*sin(t*12+j),'#66dcea',50,.98);seal(x,82,37,t+j,c)
  }
 }
 if(u>.445){
  const y=87;burst(403,y,q,c);
  g.save();g.globalAlpha=1-q;
  if(tier>1){
   for(let i=0;i<17;i++){
    const x=341+i*8,h=max(2,(65+23*sin(i*2+u*44))*sin(PI*i/17));
    poly(c+'c4',x,129,x+11,129,x+sin(i*3)*17+9,round(129-h));
    poly('#ffe68a',x+2,128,x+7,128,x+5,round(127-h*.57))
   }
   ring(403,131,32+92*q,c,96,.145)
  }
  for(let j=0;j<tier*2-1;j++){
   let a=.79+j*2.05,dx=cos(a)*(69+q*47),dy=sin(a)*(69+q*47);
   line(c,403-dx,y-dy,403+dx,y+dy,j===0?7:3);line('#fffee1',403-dx,y-dy,403+dx,y+dy,j===0?3:1)
  }
  if(tier===3){
   // 斩击过后碎片仍沿冲击方向外扩。
   const x=403+q*22;
   poly('#c3ffff',110,116,x-26,84,496,71,x,91);
   for(let j=0;j<26;j++){
    const a=j*2.4,d=(20+(j%7)*15)*sqrt(q),sx=x+d*cos(a),sy=y+d*sin(a)*.83;
    poly(j%2?'#a4ebff':'#ffffff',sx,sy,sx+4,sy,sx+11*cos(a),sy+9*sin(a))
   }
  }
  seal(403,y,32+q*37,t,c);g.restore();
 }
}
