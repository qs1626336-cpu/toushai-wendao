



(()=>{
'use strict';
/*@RULES*/
const $=id=>document.getElementById(id);
let s,run,checkpoint;
function draw(k){if(s.pool.length<k)throw Error('骰池数量不足');return s.pool.splice(s.pool.length-k,k)}
/*@ITEMS*/
let history=[],busy=false,modal='',focusBack=null,lastHit=null;
const isEnd=()=>['lost','cleared'].includes(s.phase);
const txt=(id,v)=>$(id).textContent=v;
const diceText=arr=>arr.map(d=>d.el+d.n).join('　');
const scoreText=r=>{
 const items=[
  r.pScore||r.pMult?r.pName+'('+r.pScore+'点+'+r.pMult+'倍)':'',
  r.eScore||r.eMult?r.eName+'(+'+r.eScore+'点+'+r.eMult+'倍)':'',
  r.pipScore?'骰面 +'+r.pipScore+'点':'',
  r.markChips?'灵印 +'+r.markChips+'点':'',
  r.markMult?'灵/术 +'+r.markMult+'倍':'',
  r.markXMult>1?'仙骰 ×'+fmtMult(r.markXMult):'',
  r.bonus?'复合 +'+r.bonus+'倍':'',
  ...r.effects.map(e=>CHARMS[e.id].name+(e.label?' '+e.label:''))
 ].filter(Boolean).join(' ＋ ');
 return items+' ＝ '+r.chips+' × '+fmtMult(r.mult)+' ＝ '+r.total;
};
function fit(){
 const screen=$('screen');
 const ratio=Math.min(screen.clientWidth/1489,screen.clientHeight/818);
 if(ratio>0)$('game').style.setProperty('--fit',ratio);
}
new ResizeObserver(fit).observe($('screen'));window.addEventListener('resize',fit);fit();
// 像素画布。采用不透明 GPU 画布直接绘制解码后的秘境底图，零离屏 bg 拷贝与零 getImageData 回读阻塞。
const scene=$('scene'),ctx=scene.getContext('2d',{alpha:false});
let g=ctx,seedNum=1,stagePaint=-1,action=null,lanterns=[],embers=[];
const {sin,cos,PI,floor,round,abs,max,min,sqrt}=Math,tau=PI*2;
function random(){seedNum=(Math.imul(seedNum,1664525)+1013904223)>>>0;return seedNum/4294967296}
const R=(a,b)=>a+floor(random()*(b-a+1)),pickOne=a=>a[R(0,a.length-1)];
function rect(c,x,y,w=1,h=1){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function line(c,x,y,u,v,w=1){
 const rx=round(x),ry=round(y),ru=round(u),rv=round(v),hw=w/2-.5;
 if(rx===ru){rect(c,rx-hw,min(ry,rv)-hw,w,abs(rv-ry)+w);return}
 if(ry===rv){rect(c,min(rx,ru)-hw,ry-hw,abs(ru-rx)+w,w);return}
 const dist=max(1,Math.ceil(max(abs(x-u),abs(y-v)))),step=max(1,floor(w*.75));
 g.fillStyle=c;
 for(let i=0;i<=dist;i+=step)g.fillRect(round(x+(u-x)*i/dist-hw),round(y+(v-y)*i/dist-hw),w,w);
 g.fillRect(round(u-hw),round(v-hw),w,w);
}
function path(c,w,...a){for(let i=2;i<a.length;i+=2)line(c,a[i-2],a[i-1],a[i],a[i+1],w)}
function poly(c,...a){
 let lo=1e3,hi=-1e3;
 for(let i=1;i<a.length;i+=2){lo=min(lo,a[i]);hi=max(hi,a[i])}
 for(let y=Math.ceil(lo);y<hi;y++){
  let xs=[];
  for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
   let p=a[i+1],q=a[j+1];if((p>y)!=(q>y))xs.push(round(a[i]+(a[j]-a[i])*(y-p)/(q-p)))
  }
  xs.sort((a,b)=>a-b);for(let j=0;j+1<xs.length;j+=2)rect(c,xs[j],y,max(1,xs[j+1]-xs[j]))
 }
}
function oval(c,x,y,w,h=w){h=max(1,round(h));for(let j=-h;j<=h;j++){let dx=round(w*sqrt(1-j*j/h/h));rect(c,x-dx,y+j,2*dx+1)}}
const glowCache=new Map();
function glowSprite(c){
 const key=c.slice(0,7);
 let sp=glowCache.get(key);if(sp)return sp;
 sp=document.createElement('canvas');sp.width=sp.height=48;
 const gc=sp.getContext('2d'),gr=gc.createRadialGradient(24,24,0,24,24,24);
 gr.addColorStop(0,key);gr.addColorStop(1,key+'00');
 gc.fillStyle=gr;gc.fillRect(0,0,48,48);
 if(glowCache.size>=28){const fk=glowCache.keys().next().value;const old=glowCache.get(fk);old.width=old.height=0;glowCache.delete(fk)}
 glowCache.set(key,sp);return sp
}
function glow(x,y,r,c,amt=1){
 if(amt<=.01||r<=.5)return;
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=amt;
 g.drawImage(glowSprite(c),x-r,y-r,r*2,r*2);g.restore()
}
function roof(x,y,w,c,top){
 poly(c,x-w,y-4,x-w+5,y-1,x-6,y-6,x,y-11,x+5,y-6,x+w-4,y-1,x+w,y-4,x+w-2,y+1,x+6,y+4,x-6,y+4,x-w+2,y+1);
 path(top,1,x-w,y-4,x-w+5,y-1,x-5,y-6,x,y-11,x+5,y-6,x+w-5,y-1,x+w,y-4);
 for(let i=-w+4;i<w-3;i+=4)rect(c,x+i,y+2,1,2)
}
function tower(x,y,n,c){
 rect(c,x-1,y-13*n-14,2,20);
 for(let i=0;i<n;i++){let w=19-i*2,k=y-i*13;rect(c,x-w*.5,k-12,w,15);roof(x,k-10,w,c,'#789890');for(let j=-1;j<=1;j++)rect('#ffdf94',x+j*4,k-5,1,3)}
}
function bush(x,y,r,c){
 for(let i=0;i<r*2;i++){let dx=R(-r,r),dy=R(-r*.42,r*.42);rect(c,x+dx,y+dy,R(1,5),R(1,3))}
}
function tree(x,y,len,angle,w,dep,col,leaf){
 let ex=x+cos(angle)*len,ey=y+sin(angle)*len,mx=(x+ex)*.5+R(-3,3),my=(y+ey)*.5+R(-2,2);
 path(col,w,x,y,mx,my,ex,ey);
 if(w>3)path('#64847a55',1,x+w*.33,y,mx+w*.3,my,ex+w*.3,ey);
 if(dep>0){for(let d of [-1,1])tree(ex,ey,len*(.54+random()*.33),angle+d*(.19+random()*.65),max(1,round(w*.67)),dep-1,col,leaf)}
 else if(leaf){bush(ex,ey,R(4,14),leaf)}
}
function stone(x,y,h,w){
 let k=y-h;
 poly('#1e3038',x-w,y,x-w,k+3,x-w+3,k,x+w-3,k,x+w,k+3,x+w,y);
 rect('#435953',x-w+1,k+4,w*2-3,h-4);rect('#789084',x-w+2,k+2,w*2-5,2);rect('#92a489',x-w+1,k+4,1,h-4);
 for(let j=6;j<h-3;j+=4){rect('#243938',x-2,k+j,4);rect('#243938',x+R(-2,1),k+j-1,1,3)}
 rect('#203538',x-w-3,y-3,w*2+6,4);rect('#687864',x-w-2,y-3,w*2+3)
}
function lamp(x,y){
 rect('#14212b',x-3,y-21,7,21);rect('#465056',x-2,y-18,2,17);
 rect('#0c1825',x-7,y-3,15,4);rect('#78837a',x-6,y-3,12);
 rect('#121a26',x-8,y-18,17,4);rect('#9d7044',x-7,y-18,14);
 rect('#14232a',x-6,y-29,13,11);rect('#ff842e',x-4,y-27,9,9);rect('#ffec92',x-3,y-26,6,7);rect('#6f3826',x,y-26,1,8);
 roof(x,y-28,11,'#15212a','#6a7868');rect('#ba804a',x-1,y-41,3,3);lanterns.push([x,y-22]);
}
function drawBackdrop(sceneId){
 const img=sceneImgs[sceneId];
 if(img&&img.naturalWidth){
  g.drawImage(img,0,0,500,150);
  stagePaint=sceneId;
 }else{
  const sky=g.createLinearGradient(0,0,0,150);
  sky.addColorStop(0,'#0e1b2a');sky.addColorStop(1,'#182d3a');
  rect(sky,0,0,500,150);
  stagePaint=-1;
 }
}
// 8 大秘境专属实时动态层：水面波纹、青火灯笼、悬棺幽光、香炉青烟、血月花轿、逆流飞瀑、星裂苍龙、幽冥鬼火与血雾
function flameTongue(x,y,h,cOut,cMid,cCore,seed,t){
 const sway=sin(t*7.5+seed)*1.4,flick=sin(t*13+seed*2.3)*.9;
 const hh=max(2,round(h+flick));
 rect(cOut,x-2+sway*.3,y-hh,4,hh);
 rect(cMid,x-1+sway*.6,y-hh+1,2,max(1,hh-1));
 rect(cCore,x+sway*.4,y-max(1,round(hh*.55)),1,max(1,round(hh*.45)));
 if(sin(t*11+seed*3)>.2)rect(cMid,x+sway*1.2,y-hh-2-((t*18+seed*5)%5),1,1);
}
function mistBand(y0,ySpan,speed,count,col,wMin,wMax,h,t){
 g.save();g.fillStyle=col;
 for(let i=0;i<count;i++){
  const w=wMin+((i*37)%(wMax-wMin+1));
  const x=((i*97+t*speed*(1+(i%3)*.22))%(500+w))-w;
  const y=y0+((i*23)%ySpan)+sin(t*.9+i)*1.5;
  g.fillRect(round(x),round(y),w,h);
 }
 g.restore();
}
function drawSceneLive(id,t,endless){
 const fast=reducedMotion(),tt=fast?0:t;
 if(id===0){
  // 01 忘川渡口：直接从解码后的原图切片做轻柔水波（零离屏 bg 依赖），乌篷船独立图层随水微幅起伏
  const s0=sceneImgs[0];
  if(!fast&&s0&&s0.naturalWidth){
   const sx=s0.naturalWidth/500,sy=s0.naturalHeight/150;
   for(let y=70;y<124;y+=4){
    const dx=round(sin(tt*2.1+y*.52)*.95);
    if(dx)ctx.drawImage(s0,176*sx,y*sy,212*sx,4*sy,176+dx,y,212,4);
   }
  }
  // 远处巨佛前飘过轻雾
  g.save();g.beginPath();g.rect(168,54,230,28);g.clip();
  mistBand(56,22,6,5,'rgba(146,216,214,0.13)',42,96,3,tt);
  g.restore();
  // 独立乌篷船（完整 1:1 不变形，随河水极轻柔上下起伏 ±1px）
  const bob=fast?0:round(sin(tt*1.55)*.9);
  if(boatImg.naturalWidth){
   g.imageSmoothingEnabled=false;
   g.drawImage(boatImg,178,76+bob);
  }
  // 船头船尾暖灯随船体同步微晃 + 水面金色灯影
  for(const [lx,ly,r,s0] of [[191,95+bob,13,2.4],[260,96+bob,12,4.1],[111,86,16,1]]){
   glow(lx,ly,r+sin(tt*5.2+s0)*1.8,'#ff9a3c',.34+sin(tt*5.8+s0)*.07);
   flameTongue(lx,ly+1,2,'#ff7a24','#ffd25a','#fffbe0',s0,tt);
  }
  for(let k=0;k<6;k++){
   const y=114+k*1.7,w=5+sin(tt*3.6+k)*3;
   rect('#ffcf6e55',191-w/2+sin(tt*2.8+k)*1.5,y,w,1);
   rect('#ffcf6e44',260-w/2+cos(tt*2.7+k)*1.5,y,w*.8,1);
  }
  for(const [lx,ly,s0] of [[148,84,1],[166,90,2],[359,92,3],[377,86,4]]){
   glow(lx,ly,9+sin(tt*2.4+s0)*1.5,'#c4f6ff',.28+sin(tt*2.4+s0)*.07);
  }
  for(let i=0;i<16;i++){
   const p=(tt*(.10+(i%4)*.022)+i*.173)%1;
   const x=(i*37+p*135+sin(tt*1.8+i)*8)%500,y=6+p*134;
   rect(i%3?'#fff6ea':'#ffd8de',x,y,2,1);
  }
 }else if(id===1){
  // 02 百鬼夜市：精确坐标青火灯笼跳动 + 红灯呼吸 + 湿石板倒影 + 牌楼鬼雾 + 纸钱飞舞
  g.save();g.beginPath();g.rect(256,80,104,46);g.clip();
  mistBand(84,36,5,4,'rgba(116,196,216,0.14)',38,80,3,tt);
  g.restore();
  for(const [lx,ly,s0] of [[223,52,1.2],[391,61,3.7]]){
   glow(lx,ly,16+sin(tt*6.2+s0)*2.4,'#32f5e6',.42+sin(tt*6.8+s0)*.08);
   flameTongue(lx,ly+2,3,'#18b8b8','#5cfcf0','#e8ffff',s0,tt);
   rect('#42f5e644',lx-8+sin(tt*3.6+s0)*1.5,132+(s0>2?2:0),16,1);
  }
  for(const [lx,ly,r,s0] of [[123,56,16,1],[206,74,11,2],[240,92,9,3],[287,83,9,4],[325,86,9,5],[350,86,10,6],[358,99,11,7]]){
   glow(lx,ly,r+sin(tt*4.5+s0)*1.6,'#ff5a2b',.28+sin(tt*4.9+s0)*.06);
  }
  for(let k=0;k<5;k++){
   const rx=[128,210,290,355,392][k],w=8+sin(tt*3.4+k*1.7)*3;
   rect(k===4?'#4ff5e638':'#ff8a4738',rx-w/2,131+(k%3)*3,w,1);
  }
  for(let i=0;i<22;i++){
   const p=(tt*(.13+(i%5)*.02)+i*.217)%1;
   const x=(520-((i*51+p*180)%540))+sin(tt*3.1+i)*5,y=4+p*136;
   const flip=sin(tt*5.6+i*2.1)>0;
   rect(i%4?'#f0dca8cc':'#ddb66ecc',x,y,flip?3:2,flip?2:1);
  }
 }else if(id===2){
  // 03 悬棺绝壁：深渊云海仅在崖间峡谷中流动（不盖住前景山岩！）+ 悬棺缝隙幽绿鬼光与绿烟
  g.save();g.beginPath();g.rect(182,58,204,68);g.clip();
  mistBand(64,56,9,7,'rgba(148,186,204,0.16)',48,116,4,tt);
  mistBand(90,32,-6,5,'rgba(176,214,224,0.13)',42,96,3,tt);
  g.restore();
  for(const [cx,cy,w,s0] of [[150,62,16,1],[162,95,10,2.3],[196,44,8,3.8],[408,66,10,5.1],[402,96,10,6.4]]){
   const pulse=.42+sin(tt*2.6+s0)*.24;
   glow(cx,cy,10+pulse*6,'#3df59a',pulse*.48);
   rect('#9effc8aa',cx-w/3,cy,round(w*.66),1);
   for(let k=0;k<2;k++){
    const u=(tt*.38+k*.5+s0*.17)%1;
    rect(k%2?'#52f2a2bb':'#c9ffe299',cx+sin(tt*2.8+k*2+s0)*(w*.26),cy-u*15,1,2);
   }
  }
  for(const [lx,ly,s0] of [[225,96,1],[342,96,2.5],[344,34,4]]){
   glow(lx,ly,9+sin(tt*4.8+s0)*1.5,'#ffaa42',.36);
   rect('#fff0a8',lx,ly,2,1);
  }
 }else if(id===3){
  // 04 无面神庙：香炉连续像素青烟袅袅上升 + 千手黑影微弱阴暗呼吸 + 精致祭坛烛火摇曳
  glow(251,42,56,'#174556',.16+sin(tt*1.8)*.08);
  for(let k=0;k<22;k++){
   const u=(tt*.26+k/22)%1;
   const sx=251+sin(u*8-tt*2.2)*(1.8+u*7)+u*8,sy=106-u*68;
   const a=sin(u*PI)*.38;
   g.fillStyle='rgba(195,226,228,'+a.toFixed(2)+')';
   g.fillRect(round(sx),round(sy),2+round(u*2),2);
  }
  for(const [lx,ly,s0] of [[201,100,1],[308,100,2.7]]){
   glow(lx,ly,14+sin(tt*5.6+s0)*2,'#ff9b38',.38);
   flameTongue(lx,ly+1,2,'#ff7722','#ffd866','#fffbe6',s0,tt);
  }
  for(const [cx,cy,s0] of [[152,104,1],[218,108,2],[224,106,3],[278,108,4],[285,106,5],[362,107,6]]){
   glow(cx,cy,6+sin(tt*7.5+s0)*1.2,'#ffab3b',.30);
   rect('#ffe88a',cx+round(sin(tt*9+s0)*.5),cy,1,2);
  }
  for(let i=0;i<14;i++){
   const p=(tt*.11+i*.19)%1;
   rect(i%2?'#ffe6a377':'#ffad5c55',96+(i*29+sin(tt+i)*10)%310,124-p*106,1,1);
  }
 }else if(id===4){
  // 05 红月荒村：圆润血月妖晕与暗云掠月 + 路中红花轿柔和心跳红光（保留木雕细节！）+ 门前白烛 + 血雾
  const beat=.5+.5*sin(tt*2.6);
  glow(319,25,36+beat*6,'#ff282e',.26+beat*.12);
  g.save();g.beginPath();g.rect(282,4,76,42);g.clip();
  mistBand(10,26,6,3,'rgba(36,14,44,0.28)',26,56,3,tt);
  g.restore();
  glow(277,101,18+beat*8,'#ff2432',.36+beat*.24);
  for(let k=0;k<4;k++)rect('#ff384444',269+k*2+sin(tt*2.8+k)*1.5,131+k*3,14-k*2,1);
  for(let k=0;k<4;k++){
   const u=(tt*.44+k*.25)%1;
   rect(k%2?'#ff5e66bb':'#ffc2c799',277+sin(tt*3.6+k*2)*6,100-u*20,1,2);
  }
  for(const [lx,ly,s0] of [[122,100,1],[139,73,2],[183,105,3],[201,79,4],[364,81,5],[391,106,6]]){
   glow(lx,ly,9+sin(tt*6.2+s0)*1.6,'#ff9c42',.34);
   rect('#ffe894',lx,ly,1,2);
  }
  mistBand(108,18,-8,5,'rgba(176,34,62,0.14)',48,116,3,tt);
  for(let i=0;i<16;i++){
   const p=(tt*(.14+(i%3)*.03)+i*.17)%1;
   rect(i%2?'#ff525ecc':'#d62839bb',(i*43+p*115+sin(tt*2.4+i)*7)%500,8+p*130,2,1);
  }
 }else if(id===5){
  // 06 倒悬天宫：5 道瀑布向天逆流飞升 + 浮空主殿与星盘流光 + 云海缓流 + 仙花光尘
  mistBand(88,32,8,7,'rgba(196,238,255,0.16)',52,124,4,tt);
  for(const [wx,yTop,yBot,w] of [[215,42,102,4],[252,48,96,3],[286,38,94,3],[302,36,96,4],[326,2,52,5]]){
   const span=yBot-yTop;
   for(let k=0;k<7;k++){
    const u=(tt*(.72+(k%3)*.16)+k/7)%1;
    const py=yBot-u*span; // 严格向上逆流！
    rect(k%2?'#e0ffffcc':'#82f0ffaa',wx+(k%w)-Math.floor(w/2),py,1,3);
   }
   glow(wx,yTop+3,8,'#98f5ff',.22);
  }
  glow(295,32,20+sin(tt*2.4)*2.5,'#ffe38a',.28);
  glow(288,76,10+sin(tt*4)*2.2,'#fff099',.34);
  sparkle(288+sin(tt*2.2)*5,76,2,'#fff7c2');
  glow(99,88,13+sin(tt*4.8)*1.8,'#ffaa42',.36);
  flameTongue(99,89,2,'#ff8224','#ffd86b','#fffbe6',1.5,tt);
  for(let i=0;i<18;i++){
   const p=(tt*(.11+(i%4)*.02)+i*.19)%1;
   if(i%2===0)rect('#fff6eecc',(i*39+p*105+sin(tt*2+i)*7)%500,4+p*130,2,1);
   else rect('#aef7ff99',(i*47)%500,124-p*110,1,2);
  }
 }else if(id===6){
  // 07 星陨剑墟（兼无尽模式主场）：紫金星裂柔光星屑 + 苍龙星象顺次流光 + 断剑裂纹金焰 + 游曳灵魄
  const rPulse=.38+.22*sin(tt*3.0);
  for(const [rx,ry,s0] of [[274,14,1],[298,28,2],[320,40,3],[340,52,4]]){
   glow(rx,ry,16,'#b86bff',rPulse*.34);
   if(sin(tt*5.4+s0*1.9)>.55)sparkle(rx+sin(tt*3+s0)*4,ry+cos(tt*2+s0)*3,2,'#f2d6ff');
  }
  const stars=[[332,16],[344,24],[355,34],[366,28],[377,17],[390,14],[402,22]];
  stars.forEach(([sx,sy],i)=>{
   const lit=.35+.65*max(0,sin(tt*3.4-i*.7));
   glow(sx,sy,5+lit*4,'#ffe696',lit*.58);
   if(lit>.76)sparkle(sx,sy,2,'#fffbe0');
  });
  for(const [sx,sy,s0] of [[416,44,1],[407,62,2],[398,78,3],[390,92,4]]){
   glow(sx,sy,9+sin(tt*4.2+s0)*2.2,'#ffab3b',.30+sin(tt*4.2+s0)*.12);
  }
  for(const [fx,fy,s0] of [[192,104,1],[338,94,2],[380,96,3]]){
   glow(fx,fy,10+sin(tt*6.8+s0)*1.6,'#ff8029',.34);
   flameTongue(fx,fy+1,2,'#ff5e1f','#ffd462','#fff9d6',s0,tt);
  }
  for(let k=0;k<5;k++){
   const base=[252,276,316,356,422][k];
   const wx=base+sin(tt*1.05+k*1.9)*11,wy=48+(k%3)*14+cos(tt*1.6+k*2.3)*7;
   glow(wx,wy,7,'#7ef2ff',.40);rect('#e8ffff',wx,wy,2,2);
   rect('#7ef2ff88',wx+sin(tt*3.8+k)*1.5,wy+3,1,3);
  }
  if(endless){
   for(let k=0;k<2;k++){
    const u=(tt*.40+k*.5)%1;
    if(u<.34){
     const p=u/.34,sx=460-p*260-k*90,sy=4+p*56;
     line(k?'#ffe28a88':'#df9cff88',sx,sy,sx+20,sy-5,2);rect('#ffffff',sx,sy,2,2);
    }
   }
   for(let i=0;i<18;i++){
    const p=(tt*.17+i*.19)%1;
    rect(i%2?'#ffe696cc':'#d79cffbb',(i*43)%500,130-p*120,1,2);
   }
  }
 }else{
  // 08 幽冥鬼殿：翻涌猩红血雾（仅在殿底阶梯流淌）+ 7 处精致幽绿鬼火 + 宝座符轮微闪 + 火星
  mistBand(104,22,10,8,'rgba(196,42,68,0.18)',48,124,4,tt);
  mistBand(112,16,-8,5,'rgba(230,68,92,0.13)',42,102,3,tt);
  glow(250,58,26+sin(tt*2.1)*3,'#3ef59c',.16+sin(tt*2.1)*.06);
  for(const [fx,fy,h,s0] of [[112,70,3,1],[388,70,3,2],[199,86,5,3],[302,86,5,4],[228,63,3,5],[250,49,5,6],[273,63,3,7]]){
   glow(fx,fy-1,11+sin(tt*6.2+s0)*2,'#30f291',.34+sin(tt*6.8+s0)*.08);
   flameTongue(fx,fy+1,h,'#149e66','#47ffa8','#e4fff0',s0,tt);
  }
  for(const [cx,cy,s0] of [[181,102,1],[220,94,2],[282,94,3],[320,102,4]]){
   glow(cx,cy,7+sin(tt*7+s0)*1.3,'#ffaa38',.32);
   rect('#ffe688',cx,cy,1,2);
  }
  for(let i=0;i<18;i++){
   const p=(tt*(.19+(i%4)*.035)+i*.17)%1;
   rect(i%3===0?'#52ffa8bb':i%2?'#ff6338aa':'#ffd570aa',(i*37+sin(tt*2.2+i)*9)%500,132-p*116,1,2);
  }
 }
}
// 按参考图的像素格切出动件，独立绘制衣摆、拂尘、长戟和飘带。
const ART=/*@ART*/null;
function spriteImage(url){const img=new Image();img.src=url;return img}
const figures={tao:spriteImage(ART.tao),demon:spriteImage(ART.demon)};
const foeImgs=(ART.foes||[]).map(spriteImage);
const sceneImgs=(ART.scenes||[]).map(spriteImage);
const boatImg=ART.boat?spriteImage(ART.boat):new Image();
const rigs={};
function makeRig(key){
 const src=figures[key];if(!src.naturalWidth)return;
 const w=src.width,h=src.height, make=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const sheets=Array.from({length:6},make),base=sheets[0].getContext('2d');
 base.drawImage(src,0,0);
 const data=base.getImageData(0,0,w,h),parts=sheets.map(c=>base.createImageData(w,h));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=(y*w+x)*4,n=0;if(!data.data[i+3])continue;
  if(key==='tao'){
   if(y<16&&x<=17&&data.data[i]>132)n=1;
   if(x<=9&&y>=18&&y<41)n=2;
   if(x>=39&&y>=30)n=3;
   if(y>=62)n=4;
   if(y>=44&&y<62&&x<14)n=5
  }else{
   if(x<14&&y>=29&&y<47)n=1;
   if(y>=20&&y<37&&x>=51)n=2;
   if(x>=38&&y<30&&x+y*.81>63&&n===0)n=3;
   if(y>=65)n=4;
   if(y>=48&&y<65&&x<14)n=5
  }
  parts[n].data.set(data.data.subarray(i,i+4),i)
 }
 sheets.forEach((c,i)=>c.getContext('2d').putImageData(parts[i],0,0));
 return rigs[key]=sheets
}
const rigLayer=document.createElement('canvas'),rigSil=document.createElement('canvas');
const taoBaked=document.createElement('canvas'),foeBaked=document.createElement('canvas');
rigLayer.width=rigSil.width=taoBaked.width=foeBaked.width=116;
rigLayer.height=rigSil.height=taoBaked.height=foeBaked.height=104;
let rigG=rigLayer.getContext('2d'),silG=rigSil.getContext('2d'),taoBG=taoBaked.getContext('2d'),foeBG=foeBaked.getContext('2d');
let taoBakeKey='',foeBakeKey='',lastPaintAt=0;
function ensureOffscreen(){
 if(rigLayer.width!==116||rigLayer.height!==104){rigLayer.width=116;rigLayer.height=104;rigG=rigLayer.getContext('2d')}
 if(rigSil.width!==116||rigSil.height!==104){rigSil.width=116;rigSil.height=104;silG=rigSil.getContext('2d')}
 if(taoBaked.width!==116||taoBaked.height!==104){taoBaked.width=116;taoBaked.height=104;taoBG=taoBaked.getContext('2d');taoBakeKey=''}
 if(foeBaked.width!==116||foeBaked.height!==104){foeBaked.width=116;foeBaked.height=104;foeBG=foeBaked.getContext('2d');foeBakeKey=''}
}
function bakeRigOutline(dstG,alpha){
 silG.clearRect(0,0,116,104);silG.drawImage(rigLayer,0,0);silG.globalCompositeOperation='source-in';silG.fillStyle='#0a101c';silG.fillRect(0,0,116,104);silG.globalCompositeOperation='source-over';
 dstG.clearRect(0,0,116,104);dstG.imageSmoothingEnabled=false;
 dstG.save();dstG.globalAlpha=alpha;
 for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]])dstG.drawImage(rigSil,dx,dy);
 dstG.restore();dstG.drawImage(rigLayer,0,0);
}
function recoverSurfaces(){
 stagePaint=-1;taoBakeKey='';foeBakeKey='';lastPaintAt=0;
 ensureOffscreen();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)recoverSurfaces()});
window.addEventListener('pageshow',recoverSurfaces);
function playRig(key,t,x,y,a,hurt,scale){
 ensureOffscreen();
 const p=rigs[key]||makeRig(key);if(!p){
  const src=figures[key];
  if(src?.naturalWidth){g.save();g.translate(round(x),round(y));g.scale(key==='demon'?-scale:scale,scale);g.drawImage(src,-floor(src.width/2),-src.height);g.restore()}
  return;
 }
 const enemy=key==='demon',h=p[0].height,w=p[0].width;
 if(!enemy){
  const hz=a||hurt?30:12,bk=floor(t*hz)+'|'+round(a*24)+'|'+round(hurt*24);
  if(bk===taoBakeKey){
   g.save();g.translate(round(x),round(y));g.scale(scale,scale);g.drawImage(taoBaked,-58,-92);g.restore();return;
  }
  taoBakeKey=bk;
 }
 const breath=round(sin(t*(enemy?2.6:3.1)+(enemy?1:0))*.85);
 const sway=sin(t*4.1),lead=round(a*(enemy?8:5)-hurt*4);
 const world=g;g=rigG;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,116,104);g.imageSmoothingEnabled=false;
 g.save();g.translate(58-floor(w/2),92-h);
 function strip(n,from,to,fn,dy=0){
  for(let j=from;j<to;j++){
   let k=round(fn(j));g.drawImage(p[n],0,j,w,1,k,j+dy,w,1)
  }
 }
 g.drawImage(p[4],0,0);
 const join=enemy?65:62;
 const lift=breath-round(a*2)+round(hurt*2);
 // 鞋底固定，腰部以下随步法压缩。上半身整体移动，面部保持原像素。
 const drape=j=>lead*min(1,(join-j)/25);
 g.drawImage(p[0],0,0,w,41,lead,lift,w,41);
 for(let j=41;j<join;j++){
  const y1=round(lift*(join-j)/(join-41)),y2=round(lift*(join-j-1)/(join-41));
  if(1+y2-y1>0)g.drawImage(p[0],0,j,w,1,round(drape(j)),j+y1,w,1+y2-y1)
 }
 strip(5,42,join,j=>drape(j)+sin(t*4.5-j*.24)*1.15,0);
 g.translate(lead,lift);
 if(enemy){
  strip(1,29,47,j=>((j-29)/17)*(sin(t*4-j*.3)*2-3*a));
  const reach=round(a*5);g.drawImage(p[3],reach,-round(a*2));
  strip(2,20,37,j=>reach+sin(t*4.4-j*.27)*(j-20)*.13-a*(j-20)*.24,-round(a*2));
  for(const ex of [31,34]){glow(ex+.5,13.5,3.5,'#ff280e',.26+sin(t*3)*.15+a*.4);rect(a>.4?'#fff5b3':'#fa3340',ex,13)}
 }else{
  strip(1,5,16,j=>sin(t*5+j*.51)*(j-6)*.15-a);
  strip(2,18,41,j=>sin(t*3-j*.13)*(j-18)*.088-a*(j-18)*.14);
  strip(3,30,41,j=>sway*(j-30)*.14-a*(j-30)*.32);
  if(a>.05){
   g.save();g.translate(31,35);g.rotate(-1.1*a);
   line('#844a28',0,0,16,0,2);line('#ffcf5a',13,-4,13,4,2);line('#3a8e9f',15,-1,40,0,3);line('#fffcd8',15,-1,43,-1,2);g.restore()
  }
 }
 g.restore();g=world;
 if(!enemy){
  bakeRigOutline(taoBG,.66);
  g.save();g.translate(round(x),round(y));g.scale(scale,scale);g.drawImage(taoBaked,-58,-92);g.restore();
 }else{
  silG.clearRect(0,0,116,104);silG.drawImage(rigLayer,0,0);silG.globalCompositeOperation='source-in';silG.fillStyle='#0a101c';silG.fillRect(0,0,116,104);silG.globalCompositeOperation='source-over';
  g.save();g.translate(round(x),round(y));g.scale(-scale,scale);
  g.save();g.globalAlpha*=.66;for(let [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]])g.drawImage(rigSil,-58+dx,-92+dy);g.restore();
  g.drawImage(rigLayer,-58,-92);g.restore()
 }
}
function hero(t,x,y,swing,hurt){playRig('tao',t,x,y,swing,hurt,1)}
// 10 只新怪物各自的配置：比例、朝向(flip=-1原图朝右需翻转, flip=1原图已朝左)、阴影宽度、光晕与冲刺步幅
const FOE_CFG=[
 {scale:1.38,flip:-1,sh:19,glow:'#7be35e',gy:18,adv:34}, // 0 刀魈
 {scale:1.35,flip:-1,sh:27,glow:'#e84848',gy:21,adv:40}, // 1 噬骨犬
 {scale:1.08,flip:-1,sh:20,glow:'#79b4ff',gy:34,adv:26}, // 2 符枪骷
 {scale:1.30,flip:-1,sh:28,glow:'#d49a42',gy:24,adv:36}, // 3 怨轮尸
 {scale:1.20,flip:-1,sh:36,glow:'#62d46e',gy:46,adv:24}, // 4 青面夜叉 (BOSS①)
 {scale:1.32,flip: 1,sh:25,glow:'#7596d4',gy:34,adv:20}, // 5 鸦骨煞 (原图已朝左)
 {scale:1.15,flip:-1,sh:18,glow:'#b08cff',gy:44,adv:16}, // 6 四臂鬼姬 (悬空)
 {scale:1.16,flip:-1,sh:24,glow:'#ff4952',gy:38,adv:34}, // 7 玄甲鬼将
 {scale:1.44,flip:-1,sh:35,glow:'#8de342',gy:36,adv:20}, // 8 腐腹灯魔
 {scale:1.37,flip: 1,sh:38,glow:'#ff4c2e',gy:46,adv:30}  // 9 赤牛鬼王 (BOSS②，原图头朝左)
];
// 无断层弹性像素绘制：上半身完整移动、腰腿段无缝拉伸衔接、脚底稳踏地面，数学上彻底杜绝 1px 裂纹/黑条！
function elasticDraw(img,ox,oy,w,h,topY,botY,lift,dxFn){
 for(let r=0;r<topY;r++){
  g.drawImage(img,0,r,w,1,ox+round(dxFn(r)),oy+r+lift,w,1);
 }
 const span=max(1,botY-topY);
 for(let r=topY;r<botY;r++){
  const y1=oy+r+round(lift*(botY-r)/span);
  const y2=oy+r+1+round(lift*(botY-r-1)/span);
  if(y2>y1)g.drawImage(img,0,r,w,1,ox+round(dxFn(r)),y1,w,y2-y1);
 }
 if(botY<h){
  g.drawImage(img,0,botY,w,h-botY,ox+round(dxFn(botY)),oy+botY,w,h-botY);
 }
}
function drawFoe(id,t,x,y,rage,hit,realm){
 ensureOffscreen();
 const img=foeImgs[id];
 if(!img||!img.naturalWidth){playRig('demon',t,x,y,rage,0,1);return}
 const cfg=FOE_CFG[id]||FOE_CFG[0],w=img.width,h=img.height;
 const ox=58-floor(w/2),oy=92-h,dir=-cfg.flip;
 const floatY=id===6?(10+sin(t*2.4)*4+rage*6):0;
 // 脚下阴影随怪物体型与悬空高度变化
 const shScale=id===6?max(.55,1-floatY*.022):1;
 oval('#091125a4',x,134,round(cfg.sh*shScale),3);
 // 高周目（第 11 局起）或 BOSS 专属底层光环与余烬
 if(s.enemyHP){
  if(id===4||id===9||realm>0){
   const n=id===9?16:id===4?12:8;
   for(let k=0;k<n;k++){
    const u=(k*.37+t*(id===9?.46:.34))%1;
    rect(k%2?cfg.glow:'#ffe082',x+sin(k*11+u*5)*(cfg.sh*.95),y-u*(h*cfg.scale*.95),1+(k%3===0?1:0),2);
   }
  }
  if(id===9){ring(x,133,36+sin(t*3)*3,'#ff4a33aa',48,.16);glow(x,y-cfg.gy,56,'#ff3822',.32+sin(t*3.2)*.08)}
  else if(id===4){glow(x,y-cfg.gy,52,'#5ae06b',.24+sin(t*2.4)*.06)}
  else glow(x,y-cfg.gy-floatY,42,cfg.glow,.20);
 }
 // 逐只定制无缝待机与扑击动作（12Hz 待机 / 30Hz 攻防量化烘焙缓存，大幅削减 GPU 逐行绘制与 source-in 冲刷！）
 const fHz=rage||hit?30:12,fKey=id+'|'+floor(t*fHz)+'|'+round(rage*24)+'|'+round(hit*24);
 if(fKey!==foeBakeKey){
  foeBakeKey=fKey;
  const world=g;g=rigG;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,116,104);g.imageSmoothingEnabled=false;
  const lunge=round((rage*6-hit*4)*dir);
  if(id===0){
   const hop=round(Math.pow(max(0,sin(t*4.8)),3)*3+sin(rage*PI)*11);
   const crouch=hop>0?0:round(max(0,-sin(t*4.8))*1.2);
   const lean=lunge+round(sin(t*2.6)*.8*dir);
   elasticDraw(img,ox,oy-hop,w,h,10,21,crouch,r=>r<21?lean*(1-r/21):0);
   const gl=(t*.9)%2.2;
   if(gl<.35){const p=gl/.35;rect('#fff6d1',ox+w-10+p*7,oy+h-13+p*6-hop,2,2)}
  }else if(id===1){
   const jump=round(sin(rage*PI)*7),pant=round(sin(t*4.4)*1.1);
   elasticDraw(img,ox,oy-jump,w,h,13,25,pant,r=>r<25?(lunge+sin(t*4.4)*.7*dir)*(1-r/25):0);
   rect(rage>.3?'#fff0a8':'#ff2d3c',ox+w-9+lunge,oy+12+pant-jump,2,1);
  }else if(id===2){
   const shiver=sin(t*7.2)*.35,sway=sin(t*2.2)*.9,lift=round(sin(t*2.5)*.9);
   elasticDraw(img,ox,oy,w,h,34,58,lift,r=>r<58?(lunge+(sway+shiver)*dir)*(1-r/58):0);
   const gl=(t*.75)%2.6;
   if(gl<.4)sparkle(ox+w-4+lunge,oy+7+lift,2,'#9ef6ff');
  }else if(id===3){
   const wheelRock=round((sin(t*2.6)+sin(t*5.2)*.35)*1.5);
   const neckTwitch=sin(t*6.4)*.9;
   elasticDraw(img,ox+wheelRock,oy,w,h,16,32,round(sin(t*5.2)*.7),r=>r<18?(neckTwitch+lunge):(r<32?lunge*.4:0));
  }else if(id===4){
   const breath=round(sin(t*1.9)*1.5);
   const slam=rage>0?(rage<.45?-round(rage*12):round((rage-.45)*6)):0;
   elasticDraw(img,ox,oy,w,h,36,64,breath+slam,r=>r<64?lunge*(1-r/64):0);
  }else if(id===5){
   const lift=round(sin(t*4.8)*1.5+sin(rage*PI)*9);
   const tilt=round(sin(t*2.4)*.8*dir);
   elasticDraw(img,ox,oy-lift,w,h,26,43,round(sin(t*4.8+.8)*.8),r=>r<43?(lunge+tilt)*(1-r/43):0);
  }else if(id===6){
   const sway=sin(t*2.1)*1.1;
   for(let r=0;r<h;r++){
    const hem=r>38?sin(t*3.8-r*.22)*(r-38)*.11:0;
    const dx=round(sway+lunge*(r<42?1:.5)+hem);
    g.drawImage(img,0,r,w,1,ox+dx,oy+r,w,1);
   }
  }else if(id===7){
   const breath=round(sin(t*2.1)*.9);
   elasticDraw(img,ox,oy,w,h,34,57,breath,r=>{
    const flagWave=r<20?sin(t*6.4-r*.28)*(20-r)*.11:0;
    return (r<57?lunge*(1-r/57):0)+flagWave;
   });
   const gl=(t*.85)%2.5;
   if(gl<.38){const p=gl/.38;rect('#ffffff',ox+16+p*21,oy+45+p*12+breath,2,2)}
  }else if(id===8){
   const squish=round(sin(t*2.5)*1.2);
   elasticDraw(img,ox,oy,w,h,18,44,squish,r=>{
    const belly=r>=18&&r<40?sin(t*3.2+r*.16)*1.0:0;
    return (r<44?lunge*(1-r/44):0)+belly;
   });
  }else{
   const breath=round(sin(t*2.0)*1.6)-round(rage*3);
   const trem=rage>.1?sin(t*36)*1.2:sin(t*14)*.2;
   elasticDraw(img,ox,oy,w,h,34,57,breath,r=>r<57?(lunge+trem)*(1-r/57):0);
  }
  g=world;
  bakeRigOutline(foeBG,.68);
 }
 const drawY=y-floatY;
 g.save();g.translate(round(x),round(drawY));g.scale(cfg.flip*cfg.scale,cfg.scale);
 g.drawImage(foeBaked,-58,-92);g.restore();
 // 怪物专属前置环境粒子（贴合每只造型！）
 if(!s.enemyHP)return;
 if(id===1){
  // 噬骨犬：口鼻阴冷血雾
  for(let k=0;k<3;k++){const p=(t*.85+k*.33)%1;rect(k%2?'#d67070':'#a8c4cf',x-24-p*14,y-22-p*7+sin(t*4+k)*2,2,1)}
 }else if(id===2){
  // 符枪骷：绕骨上升的幽蓝磷火
  for(let k=0;k<5;k++){const p=(t*.55+k*.21)%1;rect(k%2?'#8ef2ff':'#b692ff',x+sin(t*2.8+k*2.1)*18,y-8-p*62,1,2)}
 }else if(id===3){
  // 怨轮尸：口中滴落腐血与怨烟
  for(let k=0;k<4;k++){const p=(t*.9+k*.25)%1;rect(k%2?'#b53b2c':'#c9a24c',x-18+sin(k*3)*4,y-36+p*28,1,2)}
 }else if(id===5){
  // 鸦骨煞：飘落黑羽
  for(let k=0;k<5;k++){const p=(t*.45+k*.21)%1;const fx=x+sin(t*2+k*1.9)*28,fy=y-56+p*52;rect('#151c2e',fx,fy,3,1);rect('#708bb5',fx,fy,1,1)}
 }else if(id===6){
  // 四臂鬼姬：四团公转幽火
  for(let k=0;k<4;k++){
   const a=t*1.9+k*PI*.5,wx=x+cos(a)*28,wy=drawY-36+sin(a)*14;
   const col=k%2?'#7cf6ff':'#f7a3ff';
   glow(wx,wy,8,col,.55);rect(col,wx-1,wy-1,2,2);rect('#ffffff',wx,wy,1,1);
  }
 }else if(id===8){
  // 腐腹灯魔：挂灯暖黄摇曳火光 + 肩头飘散翠绿毒孢子
  const lx=x-31,ly=y-49+sin(t*2.7)*1.5;
  glow(lx,ly,16+sin(t*7)*2,'#ffae3d',.65);rect('#fff3b0',lx,ly,2,2);
  for(let k=0;k<6;k++){const p=(t*.48+k*.17)%1;rect(k%2?'#99f249':'#d9ff70',x+6+sin(t*2+k*2)*16,y-54-p*26,2,2)}
 }else if(id===9){
  // 赤牛鬼王（朝左不翻转）：双角赤金魔焰精准落在两只弯角尖端
  for(const oxH of [-15,5]){
   const hx=x+oxH,hy=y-81+sin(t*2.0)*1.5;
   glow(hx,hy,12,'#ff4a24',.58);
   for(let k=0;k<3;k++){const p=(t*1.4+k*.33+(oxH>0?.5:0))%1;rect(k%2?'#ff7526':'#fff08a',hx+sin(t*8+k)*3,hy-p*14,2,2)}
  }
 }
}
function ghost(t,x,y,lv,rage){drawFoe(stageAt(s.index).foeId,t,x,y,rage,0,floor(s.index/FOES.length))}

function seal(x,y,r,a,col){
 const px=(i,k)=>[x+cos(a+i*tau/8)*r*k,y+sin(a+i*tau/8)*r*k];
 for(let i=0;i<8;i++){
  line(col,...px(i,1),...px(i+1,1));line(col,...px(i,.82),...px(i+3,.82));
  line('#fff8b2',...px(i,.95),...px(i,.85),2)
 }
}
function burst(x,y,q,col){
 glow(x,y,65,col,1-q);
 for(let i=0;i<72;i++){
  let a=i*8.35,d=(12+(i*89)%52)*Math.pow(q,.6);
  line(i%3?col:'#fff6c9',x+cos(a)*d,y+sin(a)*d*.72+q*q*13,x+cos(a)*d*(1.25-.25*q),y+sin(a)*d*(1.25-.25*q)*.72+q*q*13,i%4?1:2)
 }
}
/*@FX*/
function paint(now){
 requestAnimationFrame(paint);
 if(document.hidden)return;
 try{
 if(!$('cover').hidden){
  if(now-lastPaintAt<31)return;
  lastPaintAt=now;paintCover(now);return;
 }
 const activeFx=!!(action||still||proc||slabFlame||flame);
 // 全屏弹窗（黑市/教程/详情/设置等）完全遮挡战场时暂停背景画布重绘，彻底释放 GPU 与发热
 if(modal&&!activeFx&&!['offer','replace'].includes(modal))return;
 const stNow=stageAt(s.index),useScene=inspectState?inspectState.sceneId:stNow.sceneId,useEndless=inspectState?inspectState.endless:stNow.endless;
 // 战斗与火焰特效锁定 60fps（避免 120Hz 高刷屏双倍耗电降频）；待机像素动画锁定 30fps，丝滑省电零掉帧
 const minStep=activeFx?15:31;
 if(stagePaint===useScene&&now-lastPaintAt<minStep)return;
 lastPaintAt=now;
 g=ctx;ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;
 // 每帧先铺底清屏并直接绘制预解码秘境底图（零离屏回读、零黑屏闪动）
 ctx.fillStyle='#0f1926';ctx.fillRect(0,0,500,150);
 ensureOffscreen();
 const foeId=action?.foeId??(inspectState?inspectState.foeId:stNow.foeId),foeCfg=FOE_CFG[foeId]||FOE_CFG[0];
 const t=((still?.start??now)-pausedMs)/1000;
 let u=action?(now-action.start)/1000:-1;
 const span=(start,d)=>min(1,max(0,(u-start)/d)),pulse=(a,b)=>sin(PI*span(a,b));
 let slash=pulse(.13,.48),hit=pulse(.46,.32),counter=action?.counter?pulse(.82,.48):0,pain=action?.counter?pulse(1.08,.30):0;
 g.save();let shake=reducedMotion()?0:hit*(3+(action?.tier||0))+pain*(foeId===9?5:foeId===4?4:2.4);
 if(shake)g.translate(round(shake*sin(t*99)),round(shake*cos(t*132)));
 drawBackdrop(useScene);
 drawSceneLive(useScene,t,useEndless);
 oval('#081325ab',93,134,28,3);
 if(u>=0&&u<.7){
  const c=castPalette[action.tier];glow(109,96,67,c,.44);seal(109,96,31+sin(u*6)*11,t*2,c);
  if(action.tier>1)ring(101,127,39+18*sin(u*4),c,80,.2)
 }
 hero(t,93+slash*27-pain*10,134,slash,pain);
 
 g.save();if(!s.enemyHP)g.globalAlpha=action?1-span(.60,.40):0;
 drawFoe(foeId,t,404+hit*13-counter*foeCfg.adv,132,counter,hit,useEndless?1:floor(s.index/FOES.length));g.restore();
 if(action&&!action.counter&&u>.64&&u<1.08)for(let i=0;i<43;i++){
  let q=span(.64,.44),x=402+cos(i*9)*(23+q*27),y=85+sin(i*9)*28-48*q;
  rect(i%3?'#ffd875':'#fffade',x,y,2,3)
 }
 if(proc)drawProc(now);
 if(still)drawStill(now);
 if(slabFlame)drawSlabFlames(now);
 if(flame)drawFlame(now);
 if(action?.tier)drawSpell(action.tier,u,t);
 if(!action?.tier&&u>.18&&u<.58){
  let q=span(.18,.34),x=148+q*256;
  for(let j=0;j<5;j++)for(let k=0;k<42;k++){
   let a=q*8+j*1.25-k*.05;rect(j%2?'#ffad32':'#fff4a0',x-k*2,81+sin(a)*(4+8*(1-q))+k*.15,3,2)
  }
  glow(x,84,34,'#ffe169',.85);path('#fffad5',3,x-54,94,x+10,78,x-7,78);
 }
 if(!action?.tier&&u>.45&&u<.92){let q=span(.45,.47);burst(400,91,q,'#ffb734');if(q<.68){line('#f9a827',355,125,444,36,7);line('#ffffda',355,125,444,36,4);seal(400,91,29+q*31,t,'#fff59c')}}
 if(action?.counter)drawCounterFx(foeId,u,t,span);
 g.restore();
 }catch(e){console.error(e);recoverSurfaces()}
}

let dragging=null,settling=false;
const elNames=['金','木','水','火','土'];
// 低分辨率一次性绘制玄铁八卦石盘、点亮引导层、太极徽章与冷铁镶边锻金圆钮，全部导出为不可被 iOS 回收的静态 PNG img！
function arrangement(){
 const ringCv=document.createElement('canvas'),glowC=document.createElement('canvas'),sealCv=document.createElement('canvas');
 ringCv.width=ringCv.height=glowC.width=glowC.height=139;sealCv.width=sealCv.height=41;
 const ring=ringCv.getContext('2d'),glowCv=glowC.getContext('2d'),seal=sealCv.getContext('2d');
 function plot(c,x,y,color,w=1,h=w){if(!c)return;c.fillStyle=color;c.fillRect(round(x),round(y),w,h)}
 ring.clearRect(0,0,139,139);glowCv.clearRect(0,0,139,139);
 // 139×139 玄铁石刻八卦五行圆盘
 for(let j=-69;j<=69;j++)for(let i=-69;i<=69;i++){
  const d=Math.hypot(i,j),r=round(d),u=abs(i),v=abs(j);
  if(d>68.6)continue;
  let c=null,gc=null;
  if(r===68)c='#0a1014';
  else if(r===67)c=i+j<-12?'#8c9fa8':i+j>16?'#44545c':'#657780';
  else if(r===66){c=i+j<0?'#6e818a':'#3b4a52';gc='#d9b25c'}
  else if(r===65)c='#10181d';
  else if(r===64)c='#3a4b54';
  else if(r===63)c='#141d23';
  else{
   const grain=((i*19+j*37)&15)===0;
   c=d<24?'#1d2830':d<46?(grain?'#1f2c34':'#1a242b'):(grain?'#182229':'#151e24');
   // 完整中枢圆环（r=15..18）接住全部 8 条射线，摇骰按钮隐藏时中央依然严丝合缝不断线！
   if(r===18){c='#0e161b'}
   else if(r===17){c=i+j<0?'#7c9099':'#4d5f68';gc='#ffe08a'}
   else if(r===16){c=i+j<0?'#9e8452':'#615135';gc='#f5c458'}
   else if(r===15){c='#0f171c'}
   else if(d<15){
    // 中央内凹阵眼（摇骰期间显露，含极克制的暗金太极/八方星印）
    c=r===11?'#2a3942':(r<=3?'#5e533c':'#121a20');
    if(r<11&&(u===0||v===0)&&d>4)c='#2b3a44';
   }else{
    // 八方细锐玄铁射线（从 r=18 中枢环无缝延伸至 r=62 外环）
    const onAxis=d>18&&d<62&&(u===0||v===0||abs(u-v)===0);
    const onAxisSh=d>18&&d<62&&((u===1&&j!==0)||(v===1&&i!==0)||(abs(u-v)===1&&u>v));
    if(onAxis){c='#4e626c';gc='#ffe18c'}
    else if(onAxisSh)c='#10171c';
    // 中环与外八卦刻纹环
    if(r===42&&!onAxis){c='#25343d';if((u+v)%2===0)gc='#b5944e'}
    if(r===58&&!onAxis)c='#202d35';
   }
  }
  if(c)plot(ring,i+69,j+69,c);
  if(gc)plot(glowCv,i+69,j+69,gc);
 }
 // 外圈八方卦象微刻（8 个扇区中心各刻三爻八卦暗纹，克制耐看）
 for(let sec=0;sec<8;sec++){
  const ang=sec*PI/4+PI/8,ca=cos(ang),sa=sin(ang),tx=-sa,ty=ca;
  for(let b=0;b<3;b++){
   const rad=51+b*3,solid=((sec>>b)&1)===1;
   for(let p=-4;p<=4;p++){
    if(!solid&&abs(p)<=1)continue;
    const px=69+ca*rad+tx*p,py=69+sa*rad+ty*p;
    plot(ring,px,py,b===1?'#54666e':'#44545c');
    plot(glowCv,px,py,'#d4b062');
   }
  }
 }
 // 五行灵珠微嵌（沿 5 颗新骰落点的五角方位嵌入金/木/水/火/土五色暗宝石点，保留五行灵魂而不抢戏）
 const fiveGems=[['#d9b252','#fff0b5'],['#4ab386','#a8ffd8'],['#4f9fcf','#b3e8ff'],['#c95c4e','#ffbaab'],['#9a74bd','#e5ccff']];
 for(let k=0;k<5;k++){
  const ang=-PI/2+k*tau/5,gx=round(69+cos(ang)*26),gy=round(69+sin(ang)*26);
  const [gMain,gHi]=fiveGems[k];
  plot(ring,gx-2,gy-2,'#0d1419',5,5);
  plot(ring,gx-1,gy-1,gMain,3,3);
  plot(ring,gx-1,gy-1,gHi,1,1);
  plot(glowCv,gx-1,gy-1,gHi,3,3);
 }
 // 四向精铸玄铁铆钉（上/下/左/右）
 for(const [rx,ry] of [[69,2],[69,136],[2,69],[136,69]]){
  plot(ring,rx-2,ry-2,'#0c1216',5,5);
  plot(ring,rx-1,ry-1,'#62757e',3,3);
  plot(ring,rx-1,ry-1,'#b5c8cf',1,1);
  plot(ring,rx,ry,'#8ca0a8',1,1);
 }
 // 左侧徽章：冷银金太极八卦
 for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){
  const r=Math.hypot(i,j),a=Math.atan2(j,i),n=round(a*4/PI),k=a-n*PI/4;
  const f=round(r*cos(k)),l=round(abs(r*sin(k)));let gold=j<0?'#f0d595':'#c9a259',c=null;
  if(round(r)===20||round(r)===12)c='#6b7d85';
  if((f===14||f===16||f===18)&&l<=4&&(l>0||((n+8)&(1<<((f-14)/2)))))c=gold;
  if(r<=10.5){
   const dot=Math.hypot(i,abs(j)-5);
   const light=dot<1.8?j>0:dot<=5.2?j<0:i<0;
   c=light?gold:'#10181e'
  }
  if(c)plot(seal,i+20,j+20,c)
 }
 // 57×57 玄铁镶边四铆钉 + 温润锻金中心圆钮（复刻参考图唯一暖金焦点）
 const makeMedallion=bright=>{
  const cv=document.createElement('canvas');cv.width=57;cv.height=57;
  const mc=cv.getContext('2d');
  for(let j=-28;j<=28;j++)for(let i=-28;i<=28;i++){
   const d=Math.hypot(i,j),r=round(d);
   if(d>28.3)continue;
   let c=null;
   if(r===28)c='#090e12';
   else if(r===27)c=i+j<-6?'#879aa3':i+j>8?'#3f4e57':'#61737c';
   else if(r===26)c=i+j<0?'#667982':'#38464e';
   else if(r===25)c='#1d262c';
   else if(r===24)c='#403119';
   else{
    // 温润锻金盘面（顶部柔和受光，底缘微沉，带细微金属锤纹）
    const grain=((i*13+j*29)&15)===0;
    if(r===23)c=i+j<0?(bright?'#fff2b5':'#f5d57a'):'#9c6c24';
    else if(r===22)c=i+j<-4?(bright?'#ffeca3':'#f0c966'):'#b8832e';
    else if(j<-10)c=bright?'#ffe488':(grain?'#f2cc68':'#ecc25c');
    else if(j>11)c=bright?'#e3ac42':(grain?'#c99432':'#d19c38');
    else c=bright?'#f5cb62':(grain?'#deb14b':'#e6ba52');
   }
   mc.fillStyle=c;mc.fillRect(i+28,j+28,1,1);
  }
  // 冷铁外环上的四颗精锻小铆钉
  for(const [rx,ry] of [[28,2],[28,54],[2,28],[54,28]]){
   mc.fillStyle='#0c1216';mc.fillRect(rx-2,ry-2,5,5);
   mc.fillStyle='#728690';mc.fillRect(rx-1,ry-1,3,3);
   mc.fillStyle='#cadbe0';mc.fillRect(rx-1,ry-1,1,1);
  }
  const url=cv.toDataURL();cv.width=cv.height=0;return url;
 };
 $('array').src=ringCv.toDataURL();
 $('arrayGlow').src=glowC.toDataURL();
 $('mark').src=sealCv.toDataURL();
 ringCv.width=ringCv.height=glowC.width=glowC.height=sealCv.width=sealCv.height=0;
 $('board').style.setProperty('--medallion','url('+makeMedallion(false)+')');
 $('board').style.setProperty('--medallion-hi','url('+makeMedallion(true)+')');
}
arrangement();
const tiles6=Object.fromEntries(Object.entries(ART.dices).map(([id,url])=>[id,spriteImage(url)]));
const spins6=new Map(),spinCv=document.createElement('canvas');
spinCv.width=15;spinCv.height=16;
const spinCtx=spinCv.getContext('2d');
function createDieArt(d,view=0){
 const id=d.el+'-'+d.n;
 if(!view)return {face:ART.dices[id],light:ART.masks[d.n]};
 const key=id+':'+view;if(spins6.has(key))return spins6.get(key);
 const side=[0,3,3,6,1,3,3][d.n],faces=[d.n,side,7-d.n,7-side,d.n];
 const a=floor(view/2),f=view%2;
 spinCtx.clearRect(0,0,15,16);spinCtx.imageSmoothingEnabled=false;
 spinCtx.drawImage(tiles6[d.el+'-'+faces[a]],0,0,15,f?8:16);
 if(f){spinCtx.drawImage(tiles6[d.el+'-'+faces[a+1]],0,8,15,8);spinCtx.fillStyle='#452c2055';spinCtx.fillRect(0,8,15,8)}
 const art={face:spinCv.toDataURL()};spins6.set(key,art);return art
}
function dieHTML(d){
 const art=createDieArt(d);
 return '<span class="physical"><img draggable="false" alt="" class="resin" src="'+art.face+'"><img alt="" draggable="false" class="shine" src="'+art.light+'"></span><span class="sealBadge">'+d.el+'</span>'
}


function rolledPositions(count){
 const pts=[],rand=Math.random;
 // 圆盘内采样，保留相邻圆角骰子对角线的空间。
 for(let attempt=0;attempt<24;attempt++){
  pts.length=0;
  for(let i=0;i<180&&pts.length<count;i++){
   let a=rand()*tau,r=sqrt(rand())*128;
   let x=cos(a)*r,y=sin(a)*r;
   if(pts.every(p=>Math.hypot(p.x-x,p.y-y)>94))pts.push({x,y})
  }
  if(pts.length===count)break
 }
 if(pts.length<count){
  let turn=rand()*tau;
  return Array.from({length:count},(_,i)=>i?{x:112*cos(turn+i*1.57),y:112*sin(turn+i*1.57)}:{x:0,y:0})
 }
 return pts
}
function animateMs(ms,fn){
 return new Promise(resolve=>{
  let start;
  function frame(t){if(start===undefined)start=t;const q=min(1,(t-start)/ms);fn(q);if(q===1)resolve();else requestAnimationFrame(frame)}
  requestAnimationFrame(frame)
 })
}
function rollingBodies(row,seed){
 const active=Array.from(row.children).filter(b=>s.rolled.some(d=>d.id===b.dataset.die));
 const scatter=rolledPositions(active.length),dice=seed?s.keep:s.fresh;
 // 存骰从盘内向左下方飞回。按这个方向排列落点，先飞最靠近存骰区的那颗。
 if(seed)scatter.sort((a,b)=>(a.x-.4*a.y)-(b.x-.4*b.y));
 const tray=seed?$('circle').getBoundingClientRect():null;
 const scale=tray ? (tray.width/$('circle').offsetWidth || 1) : 1;
 return active.map((button,i)=>{
  button.getAnimations().forEach(anim=>anim.cancel());
  const d=dice.find(v=>v.id===button.dataset.die),p=scatter[i];
  const b=seed?button.querySelector('.physical'):button;
  let dx,dy;
  if(seed){
   // 将两个区域之间的视口距离换算为棋盘内的距离，横屏缩放不改变轨迹。
   const home=b.getBoundingClientRect();
   dx=p.x+(tray.left-home.left+(tray.width-home.width)/2)/scale;
   dy=p.y+(tray.top-home.top+(tray.height-home.height)/2)/scale;
  }else{
   dx=p.x+195.5-b.offsetLeft-44;
   dy=p.y+195.5-b.offsetTop-44;
  }
  const angle=Math.random()*98-49,spin=(Math.random()>.5?1:-1)*(35+Math.random()*92);
  return {b,d,dx,dy,p,angle,spin,img:b.querySelector('.resin'),start:Math.random()*.16,phase:Math.random()*tau,faces:[createDieArt(d).face],bounces:0}
 });
}
async function shakeCup(mode){
 const seed=mode==='seed',again=mode==='reroll';
 const expected=seed?'seed':again?'choose':'ready';
 if(busy||modal||dragging||s.phase!==expected||(again&&s.redraw<1))return;
 const cup=$('cup'),circle=$('circle'),row=$(seed?'hold':'fresh');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let bodies=[];
 busy=true;circle.classList.add('inMotion');
 const play=async (frames,ms,easing='linear')=>{
  const a=cup.animate(frames,{duration:reduced?50:ms,fill:'forwards',easing});
  await a.finished;if(a.commitStyles)a.commitStyles();a.cancel()
 };
 if(again&&s.redraw===1&&run.charms.includes(3)){
  render();await evoke({id:3,label:'额外重摇'})
 }
 cup.hidden=false;cup.style.transform='none';cup.style.opacity='1';
 try{
  if(seed){
   // 初始骰盅已在盘上。只抽一次，直接移动存骰本身，不往新骰区放副本。
   $('table').classList.add('seeding');toss();txt('keptCount','0 / 3');
  }else{
   circle.dataset.step='cover';render();
   txt('formula',again?'保留已选骰，重摇其余新骰':'盖盅摇骰');txt('note','落盅');
   await play([{transform:'translate(85px,-305px) rotate(21deg) scale(1.22)',opacity:0},{opacity:1,offset:.38},{transform:'translateY(6px) scale(.985)',offset:.86},{transform:'translateY(0)'}],330,'ease-out');
  }
  row.style.visibility='hidden';circle.dataset.step='shake';txt('note','摇骰中');
  if(again)replaceFresh();else if(!seed){lastHit=null;clearFeedback();roll()}
  txt('formula',seed?'投出 3 颗存骰':again?'保留已选骰，重摇其余新骰':'摇骰中');txt('note','');
  bodies=rollingBodies(row,seed);
  if(again)for(const b of row.children){
   if(b.dataset.die&&!s.rolled.some(d=>d.id===b.dataset.die))b.style.visibility='hidden';
  }
  const jiggle=[{transform:'none'}],swings=seed?4:10;
  for(let i=0;i<swings;i++){
   const sgn=i%2?-1:1,k=sin((i+1)/(swings+1)*PI)*.52+.48;
   jiggle.push({transform:'translate('+sgn*26*k+'px,'+(-6+sin(i*2.12)*11*k)+'px) rotate('+sgn*k*9+'deg) scale(1.018)'})
  }
  jiggle.push({transform:'none'});
  clatter();const shaking=play(jiggle,seed?330:730,'ease-in-out');
  for(let v=1;v<=6;v++){
   for(const body of bodies)body.faces.push(createDieArt(body.d,v).face);
   await new Promise(cb=>requestAnimationFrame(cb))
  }
  await shaking;
  for(const a of bodies)a.b.style.transform='translate3d('+a.dx+'px,'+a.dy+'px,0) scale(.77)';
  circle.dataset.step='uncover';sound(300,.11,.036,.3);row.style.visibility='';txt('note','揭盅');txt('formula','骰子落定后自动归位');
  const lift=play([{transform:'none',opacity:1},{transform:'translate(-5px,-24px) rotate(-5deg) scale(1.04)',offset:.21},{transform:'translate(44px,-219px) rotate(14deg) scale(1.13)',opacity:1,offset:.68},{transform:'translate(120px,-403px) rotate(23deg) scale(1.18)',opacity:0}],420,'ease-in');
  await animateMs(reduced?60:seed?880:755,t=>{
   for(const a of bodies){
    const u=min(1,max(0,(t-.16-a.start)/.68)),q=1-u;
    const h=abs(sin(u*PI*2.95))*q*q*45;
    const X=a.dx-a.p.x*.48*q*q+sin(a.phase)*17*q;
    const Y=a.dy-a.p.y*.48*q*q+cos(a.phase)*17*q-h;
    const f=round(6*q*q);if(a.cur!==f){a.img.src=a.faces[f];a.cur=f}
    a.b.style.transform='translate3d('+X+'px,'+Y+'px,0) rotate('+(a.angle+a.spin*q*q)+'deg) scale('+(.82+h*.003+(f?.32:0))+')';
    if(!reduced){
     if(a.bounces===0&&u>=.33){a.bounces=1;dieLandSfx(0)}
     else if(a.bounces===1&&u>=.67){a.bounces=2;dieLandSfx(1)}
     else if(a.bounces===2&&u>=.97){a.bounces=3;dieLandSfx(2)}
    }
   }
  });
  if(reduced)dieLandSfx(0);
  await lift;cup.hidden=true;
  circle.dataset.step='scatter';txt('note',seed?'初始存骰':again?'重摇结果':'本轮新骰');
  const rewarded=await payLuck(mode);
  // 揭盅且最后一颗落定以后，展示结果再归位；若已播购买点飞行动画则缩短停顿。
  await delay(rewarded?(reduced?25:240):1000);
  circle.dataset.step='align';txt('note',seed?'存骰归位':'归位');
  if(seed)txt('formula','');
  const stagger=seed ? .10 : .026,travel=seed ? .80 : .89,arc=seed?32:7;
  await animateMs(reduced?50:seed?560:375,t=>{
   for(let i=0;i<bodies.length;i++){
    const a=bodies[i],p=min(1,max(0,(t-i*stagger)/travel)),q=1-p*p*(3-2*p);
    a.b.style.transform='translate3d('+a.dx*q+'px,'+(a.dy*q-arc*sin(PI*p))+'px,0) rotate('+a.angle*q+'deg) scale('+(1-q*.18)+')'
   }
  })
 }finally{
  cup.hidden=true;cup.getAnimations().forEach(a=>a.cancel());
  for(const a of bodies){
   a.b.style.transform='';
   if(a.img.getAttribute('src')!==a.faces[0])a.img.src=a.faces[0];
  }
  for(const b of row.children)b.style.visibility='';
  $('table').classList.remove('seeding');
  row.style.visibility='';circle.classList.remove('inMotion');circle.dataset.step='ready';busy=false;render();
  if(s.pool.length>=5)s.warned=false;
  else if(!s.warned&&s.phase==='choose'){s.warned=true;warnLowPool()}
 }
}

function setDice(id,dice,n){
 const row=$(id),target=id==='cast',pick=s.phase==='choose';
 if(!row.childElementCount)for(let i=0;i<n;i++){let b=document.createElement('button');b.className='die';row.append(b)}
 Array.from(row.children).forEach((b,i)=>{
  const d=dice[i]&&visibleDie(dice[i]),used=!target&&d&&s.selected.includes(d.id),prev=b.dataset.die;
  b.className='die'+(!d?' empty':used?' used':target?' chosen':'');
  b.disabled=!pick||busy||!d;b.dataset.die=d&&!used?d.id:'';b.dataset.source=used?d.id:'';b.dataset.el=d?.el||'';
  b.setAttribute('aria-label',d?(used||target?'退回':'选入')+d.el+d.n+'点':'空位');
  const face=d?d.el+d.n:'',changedFace=face!==b.dataset.face;b.dataset.face=face;
  const rawMark=d&&!used?(d.tempMark||d.mark||(d.altered?'术':'')):'';
  const mark=rawMark==='强术'?'术':rawMark;
  const badge=rawMark==='仙'?'仙×1.5':rawMark==='玄'?'玄+3':rawMark==='强术'?'术+3':rawMark==='术'?'术+2':'';
  b.dataset.mark=mark;
  b.dataset.badge=badge;
  b.classList.toggle('altered',!!mark);
  b.title=rawMark==='仙'?'仙品灵骰：计分时总倍率独立 ×1.5':rawMark==='玄'?'灵品灵骰：计分时 +25 基础点、+3 倍率':rawMark==='强术'?'强术灵印：计分时 +3 倍率':rawMark==='术'?'术品灵骰：计分时 +2 倍率':'';
  if(!d)b.replaceChildren();
  else if(used)b.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17l7 7L27 8"/></svg><small>'+d.el+d.n+'</small>';
  else{
   if(changedFace||prev!==d.id||!b.querySelector(".physical"))b.innerHTML=dieHTML(d);
   const phys=b.querySelector('.physical');
   if(phys)phys.dataset.badge=badge;
   if(prev!==d.id){b.animate?.(target?[{opacity:.25,transform:'translateY(16px) scale(.78)'},{opacity:1,transform:'none'}]:[{opacity:.2,transform:'rotate(-24deg) scale(.6)'},{opacity:1,transform:'none'}],{duration:target?150:215})}
  }
  b.onclick=e=>{if(!e.detail&&d&&!busy&&!dragging)selectOne(d.id)};
  b.onpointerdown=e=>{
   if(b.disabled||busy||modal||dragging||e.button!==0||!e.isPrimary)return;
   b.setPointerCapture(e.pointerId);dragging={b,id:d.id,x:e.clientX,y:e.clientY,p:e.pointerId,move:false,used,from:target?i:-1};
  };
 })
}
function selectedDice(){const hand=s.keep.concat(s.fresh);return s.selected.map(id=>visibleDie(hand.find(d=>d.id===id)))}
function selectOne(id){
 if(busy||modal||s.phase!=='choose')return;
 const n=s.selected.indexOf(id);
 if(n>=0){s.selected.splice(n,1);dieClickSfx('drop')}
 else if(s.selected.length<5){s.selected.push(id);dieClickSfx('pick')}
 changed()
}
function changed(){if(s.selected.length===5)resolveHand();else render()}
function hoverAt(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('.die')}
function cancelDrag(){
 if(!dragging)return;
 dragging.clone?.remove();dragging=null;
 document.querySelectorAll('.drop').forEach(b=>b.classList.remove('drop'))
}
window.addEventListener('pointermove',e=>{
 const d=dragging;if(!d||e.pointerId!==d.p)return;
 if(!d.move&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;
 if(!d.move){d.move=true;if(d.used)return;d.clone=d.b.cloneNode(true);d.clone.className='die dragcopy';d.clone.removeAttribute('data-die');$('game').append(d.clone)}
 if(!d.clone)return;
 const box=$('game').getBoundingClientRect(),k=1489/box.width;
 d.clone.style.left=(e.clientX-box.x)*k+'px';d.clone.style.top=(e.clientY-box.y)*k+'px';
 document.querySelectorAll('.drop').forEach(b=>b.classList.remove('drop'));
 const over=hoverAt(e);if(over&&over!==d.b&&(over.parentNode.id==='cast'||d.from>=0))over.classList.add('drop')
});
window.addEventListener('pointerup',e=>{
 const d=dragging;if(!d||d.p!==e.pointerId)return;
 const b=hoverAt(e);cancelDrag();if(busy||modal||s.phase!=='choose')return;
 if(!d.move){selectOne(d.id);return}
 if(!b||b===d.b||d.used)return;
 if(b.parentNode.id==='cast'){
  const i=Array.from($('cast').children).indexOf(b);
  if(d.from>=0){if(i<s.selected.length)[s.selected[d.from],s.selected[i]]=[s.selected[i],d.id];else s.selected.push(...s.selected.splice(d.from,1));dieClickSfx('swap')}
  else{if(i<s.selected.length)s.selected[i]=d.id;else s.selected.push(d.id);dieClickSfx('pick')}
 }else if(d.from>=0){
  if(b.dataset.die){s.selected[d.from]=b.dataset.die;dieClickSfx('swap')}else if(b.dataset.source===d.id){s.selected.splice(d.from,1);dieClickSfx('drop')}
 }
 changed()
});
for(const ev of ['blur','pointercancel','lostpointercapture'])window.addEventListener(ev,cancelDrag);
function render(){
 $('circle').classList.toggle('waiting',s.phase==='seed');
 const st=stageAt(s.index),pick=s.phase==='choose',count=s.selected.length;
 txt('stageTitle',(st.endless?'无尽 ':'')+'第 '+(s.index+1)+' 局');txt('stageName',st.name);
 txt('realmTag',st.sceneName);$('realmTag').classList.toggle('endless',st.endless);
 $('steps').innerHTML=[0,1,2,3,4].map(i=>'<i class="'+(i<s.index%5?'done':i===s.index%5?'now':'')+'"></i>').join('');
 txt('until',s.index%3===2?'本局后开放黑市':'距黑市 '+(3-s.index%3)+' 局');
 $('until').classList.toggle('soon',s.index%3===2);
 txt('money',run.coins);showInventory();
 txt('foe',st.boss?st.name+'·BOSS':st.name);txt('left',s.hp+' / 5');txt('pool',s.pool.length+' / '+(30+(run.extraDice?.length||0)));txt('dealt',s.damage);
 txt('health',s.hp+' / 5');txt('turn6','第 '+min(5,s.used+(isEnd()||settling?0:1))+' 回合');
 $('bars').innerHTML=[0,1,2,3,4].map(i=>'<i class="'+(i<s.hp?'live':'')+'"></i>').join('');
 txt('ehp',s.enemyHP);txt('maxhp',' / '+st.hp);$('enemyBar').style.width=s.enemyHP/st.hp*100+'%';
 if(!settling){
  setDice('fresh',s.fresh,5);setDice('hold',s.keep,3);setDice('cast',selectedDice(),5);
  txt('score',lastHit?.total??'—');txt('count',count+' / 5');txt('scoreTag',lastHit?'上次伤害':'本次伤害');
  $('formula').classList.remove('lit');
  txt('formula',pick?'点选或拖入骰子，满 5 颗自动出手':s.phase==='seed'?'先投出 3 颗存骰，再摇 5 颗新骰':isEnd()?'本局结束':'存骰已就位，点击右侧摇骰');
 }
 $('wash').hidden=busy||!(pick||s.phase==='ready'&&s.used>0);
 $('wash').disabled=busy||run.coins<2;$('wash').title=run.coins<2?'购买点不足，需 2 点':'用 2 点重洗全部 30 颗骰子';
 $('seed').hidden=s.phase!=='seed'||busy;$('seed').disabled=$('seed').hidden;
 $('wheel').hidden=s.phase!=='ready'||busy;$('wheel').disabled=$('wheel').hidden;
 $('reroll').hidden=!pick||busy;$('reroll').disabled=busy||!pick||s.redraw===0;
 $('trayLabel').hidden=!$('seed').hidden||!$('wheel').hidden||!$('reroll').hidden;
 // 阶段高亮引导：待投存骰时亮起存骰区边框；待摇新骰时点亮摇骰盘射线
 $('table').classList.toggle('guideHold',!busy&&s.phase==='seed');
 $('table').classList.toggle('guideWheel',!busy&&s.phase==='ready');
 txt('rerollLeft',s.redraw+' / '+s.maxDraw);txt('available',busy?'结算中':'待投骰');
 txt('keptCount',s.keep.filter(d=>!s.selected.includes(d.id)).length+' / 3');
 txt('note',busy?'':pick?(s.redraw?(s.pool.length<5?'剩余重摇 '+s.redraw+'/'+s.maxDraw+' 次 · 按余量重摇':'剩余重摇 '+s.redraw+'/'+s.maxDraw+' 次 · 只重摇未选新骰'):'本局重摇已用完'):'本局可重摇 '+s.redraw+' 次');
 for(const id of ['menu','guide','settingsBtn']){const el=$(id);if(el)el.disabled=busy}
}
function replaceFresh(){
 if(s.phase!=='choose'||!s.redraw)return;
 const replaced=s.fresh.filter(d=>!s.selected.includes(d.id)&&(!s.pickReroll||s.pickReroll.includes(d.id)));
 s.pickReroll=null;
 if(!replaced.length)return;
 // 先抽替补再把旧骰洗回，池中总量不变，已提交的骰子永不回池。
 for(const d of replaced)delete s.mods[d.id];
 const incoming=draw(replaced.length);s.rolled=incoming.slice();
 s.fresh=s.fresh.map(d=>replaced.includes(d)?incoming.shift():d);
 s.pool=shuffle(s.pool.concat(replaced));s.redraw--;render()
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
/*@AUDIO*/
function sound(freq,len,level,fall=.58,when=0,type='sine'){
 const a=audioBus;if(!a||!soundOn||a.state!=='running')return;
 const start=a.currentTime+when,env=a.createGain(),noise=type==='noise',o=noise?a.createBufferSource():a.createOscillator();
 if(noise){
  o.buffer=noiseBuffer;const eq=a.createBiquadFilter();eq.type='bandpass';eq.frequency.value=freq;eq.Q.value=1.8;o.connect(eq);eq.connect(env)
 }else{
  o.type=type;o.frequency.setValueAtTime(freq,start);o.frequency.exponentialRampToValueAtTime(freq*fall,start+len);o.connect(env)
 }
 env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(level,start+.003);env.gain.exponentialRampToValueAtTime(.0001,start+len);
 env.connect(fxBus);o.start(start);o.stop(start+len+.01)
}
// 仅覆盖右上方 #arena 对战区的黑屏场景切换转场（每 5 关跨境或步入无尽时触发）
function showArenaTransition(index){
 const arena=$('arena');if(!arena)return;
 arena.querySelector('#arenaCurtain')?.remove();
 const st=stageAt(index),prevCount=index,fast=reducedMotion();
 const el=document.createElement('div');el.id='arenaCurtain';
 const headText=st.endless?'已破四十关　·　步入无尽':'已过第 '+prevCount+' 关　·　踏入新境';
 const subText=st.endless?'第 41 局起　·　无尽问道试炼':'第 '+(index+1)+' – '+(index+5)+' 局　·　镇关妖主：'+stageAt(index+4).name;
 el.innerHTML='<div class="acRule"></div><div class="acHead">'+headText+'</div><div class="acTitle">'+st.sceneName+'</div><div class="acSub">'+subText+'</div><div class="acRule"></div>';
 arena.append(el);
 const hold=fast?160:1280,fadeOut=fast?120:460;
 el.animate([{opacity:1},{opacity:1,offset:hold/(hold+fadeOut)},{opacity:0}],{duration:hold+fadeOut,easing:'ease-out',fill:'forwards'}).onfinish=()=>el.remove();
}
function tick(i,element=false){
 const f=(element?785:495)*Math.pow(1.077,i);
 sound(f,.122,.046,.94);sound(f*2.16,.074,.016,.82);sound(2200,.032,.059,1,0,'noise')
}
function clatter(){
 sound(176,.17,.09,.38);
 for(let j=0;j<21;j++){const dt=.04+j*.033+Math.random()*.017;sound(1000+1800*Math.random(),.05,.082,1,dt,'noise');sound(375+Math.random()*445,.04,.022,.62,dt)}
}
// 骰子落地弹跳的实心台面撞击声（低沉厚实的台面闷响 + 极短玉石清脆瞬态，与骰盅空腔哗啦声明显区分）
function dieLandSfx(step=0){
 const gain=[.115,.062,.032][step]||.025,jitter=.92+Math.random()*.16;
 // 1. 实心青石/木台低频落点沉响
 sound((185+step*28)*jitter,.044-step*.008,gain,.46,0,'sine');
 // 2. 极短玉骨硬碰高音瞬态（清脆“嗒”一声）
 sound((2480+step*220)*jitter,.016,gain*.34,.62,0,'triangle');
 sound((3400)*jitter,.01,gain*.22,.8,0,'noise');
}
// 点选/退回/换位骰子的玉骨清脆敲击声
function dieClickSfx(mode='pick'){
 if(mode==='drop'){
  sound(480,.055,.048,.68,0,'triangle');sound(1180,.022,.032,.85,0,'noise');
 }else if(mode==='swap'){
  sound(580,.045,.045,1.15,0,'triangle');sound(760,.055,.042,.95,.035,'triangle');sound(1600,.02,.03,1,0,'noise');
 }else{
  sound(590,.06,.052,1.22,0,'triangle');sound(1850,.024,.038,1,0,'noise');
 }
}
function starSpray(parent,color,count=10){
 for(let i=0;i<count;i++){
  const chip=document.createElement('i');chip.className='shard';chip.style.background=color;parent.append(chip);
  const theta=2*PI*(i+Math.random()*.45)/count,dist=53+Math.random()*39,tx=cos(theta)*dist,ty=sin(theta)*dist;
  const at=(k,off)=>'translate('+tx*k+'px,'+(ty*k+off)+'px) rotate('+round(k*220)+'deg) scale('+(1.4-k)+')';
  const a=chip.animate([{transform:at(.43,0),opacity:0},{transform:at(.61,-3),opacity:1,offset:.18},{transform:at(1,9),opacity:0}],{duration:310+Math.random()*170,easing:'ease-out'});
  a.onfinish=()=>chip.remove()
 }
}
function bounce(el,magnitude=1.22){
 el.getAnimations().forEach(a=>a.cancel());
 el.animate([{transform:'scale(.93)'},{transform:'scale('+magnitude+') rotate(-3deg)',offset:.31},{transform:'scale(.98) rotate(1.4deg)',offset:.78},{transform:'none'}],{duration:245,easing:'ease-out'})
}
function award(button,text,kind,seq,display,val){
 const tilt=(seq%2?1:-1)*(4+Math.random()*3);
 button.classList.remove('quiet');
 button.classList.add(kind==='el'?'elGlow':'numGlow');
 const gem=getComputedStyle(button).getPropertyValue('--gem').trim()||'#8ff5bd';
 const color=kind==='mult'?'#ff7c63':kind==='el'?gem:'#f5cc62';
 button.style.zIndex=4;
 button.animate([{transform:'none'},{transform:'translateY(-16px) scale(1.15) rotate('+tilt+'deg)',offset:.26},{transform:'translateY(3px) scale(.97)',offset:.64},{transform:'translateY(-2px) scale(1.025)',offset:.82},{transform:'none'}],{duration:338,easing:'ease-out'}).onfinish=()=>{button.style.zIndex=''};
 // 纯发光浮动数字（静态 img 缓存渲染，零画布创建、彻底无底板）
 const tag=document.createElement('span');tag.className='delta '+(kind==='mult'?'multPop':kind==='el'?'attribute':'point');
 tag.style.setProperty('--flash',color);button.append(tag);
 if([...text].every(c=>CHUNKY_FONT[c])){
  const img=document.createElement('img');img.alt=text;tag.append(img);
  const pal=kind==='mult'
   ?{out:'#3b0909',sh:'#631212',top:'#fff5e8',mid:'#ff866b',bot:'#cc362b'}
   :kind==='el'
    ?{out:'#0a2420',sh:'#143d36',top:'#ffffff',mid:gem,bot:gem}
    :{out:'#331b05',sh:'#59300a',top:'#fffbe0',mid:'#f7cf68',bot:'#c98828'};
  setChunkyImg(img,text,{scale:3,outline:pal.out,shadow:pal.sh,depth:2,top:pal.top,mid:pal.mid,bot:pal.bot});
 }else{tag.textContent=text;pixelText(tag,22,color)}
 const anim=tag.animate([{opacity:0,transform:'translate(-50%,8px) scale(.45) rotate('+(-tilt*1.4)+'deg)'},{opacity:1,transform:'translate(-50%,-12px) rotate('+(-tilt)+'deg) scale(1.22)',offset:.22},{opacity:1,transform:'translate(-50%,-18px) scale(1.02)',offset:.64},{opacity:0,transform:'translate(-50%,-34px) scale(.86)'}],{duration:560,easing:'ease-out'});
 anim.onfinish=()=>tag.remove();starSpray(button,color,9);
 if(typeof display==='function')display(val);else{display.textContent=val;bounce(display,1.32)}
 tick(seq,kind!=='point')
}
async function countHand(dice,r,buttons){
 const mid=document.querySelector('.middle'),formula=$('formula'),hb=$('handBreakdown');
 mid.classList.add('tallying');formula.className='breakdown balatro';
 hb.hidden=false;
 hb.innerHTML='<span class="htItem htPoint"><em>点数</em><b>'+(r.pScore||r.pMult?r.pName:'散点')+'</b></span><i class="htSep"></i>'+
  '<span class="htItem htElem'+(r.eScore?'':' htNone')+'"><em>五行</em><b>'+(r.eScore?r.eName:'无')+'</b></span><i class="htSep"></i>'+
  '<span class="htItem htCombo'+(r.combo?'':' htNone')+'"><em>复合</em><b>'+(r.combo?'+'+r.bonus+'倍':'未达成')+'</b></span>';
 const htP=hb.querySelector('.htPoint'),htE=hb.querySelector('.htElem'),htC=hb.querySelector('.htCombo');
 formula.innerHTML=
  '<div class="scoreSlab chips chipsBox" data-heat="0"><b class="slabNum"><img alt="0"></b></div>'+
  '<i class="timesSign"><img alt="×"></i>'+
  '<div class="scoreSlab mult multBox" data-heat="0"><b class="slabNum"><img alt="0"></b></div>';
 const chipsBox=formula.querySelector('.chipsBox'),multBox=formula.querySelector('.multBox');
 const chipsNum=chipsBox.querySelector('.slabNum'),multNum=multBox.querySelector('.slabNum');
 const chipsImg=chipsNum.querySelector('img'),multImg=multNum.querySelector('img'),crossImg=formula.querySelector('.timesSign img');
 initSlabFlames(chipsBox,multBox,crossImg);
 // 基础点数与倍率随数值攀升渐进放大，带柔和上限（左上限 1.34×，右上限 1.36×，向外扩展不撞乘号与底线）
 const chipsGrow=v=>+(1+.34*clamp01(Math.pow(max(0,v-40)/360,.72))).toFixed(3);
 const multGrow=v=>+(1+.36*clamp01(Math.pow(max(0,v-4)/36,.72))).toFixed(3);
 const applyGrow=(box,num,flameCv,grow)=>{
  box.dataset.grow=String(grow);
  num.style.transform='scale('+grow+')';
  if(flameCv)flameCv.style.transform='scale('+(1+(grow-1)*.85).toFixed(3)+')';
 };
 const drawChipsVal=v=>{
  const str=String(v),grow=chipsGrow(Number(v)||0);
  setDigitText('chips',str);
  setChunkyImg(chipsImg,str,{scale:str.length>=5?3:4,outline:'#2e1905',shadow:'#4d2b0b',depth:3,top:'#fff6cf',mid:'#f2c65e',bot:'#c4852b'});
  applyGrow(chipsBox,chipsNum,poolChipsFlame,grow);
 };
 const drawMultVal=v=>{
  const str=String(v),grow=multGrow(Number(v)||0);
  setDigitText('mult',str);
  setChunkyImg(multImg,str,{scale:str.length>=5?3:4,outline:'#330a0a',shadow:'#571414',depth:3,top:'#ffe4d4',mid:'#e66855',bot:'#b0332e'});
  applyGrow(multBox,multNum,poolMultFlame,grow);
 };
 drawChipsVal(0);drawMultVal(0);
 const setTag=()=>{};
 const bumpSlab=(el,tilt,big=false)=>{
  if(reducedMotion())return;
  const num=el.querySelector('.slabNum');
  if(!num)return;
  num.getAnimations().forEach(a=>a.cancel());
  const base=+(el.dataset.grow||1);
  const sx=big?1.46:1.30,sy=big?1.52:1.36,dy=big?-10:-7,ang=big?tilt*1.75:tilt*1.4;
  num.animate([
   {transform:`scale(${base}) translateY(0) rotate(0)`,filter:'brightness(1)'},
   {transform:`scale(${(base*sx).toFixed(3)},${(base*sy).toFixed(3)}) translateY(${dy}px) rotate(${ang}deg)`,filter:`brightness(${big?1.75:1.45})`,offset:.28},
   {transform:`scale(${(base*.92).toFixed(3)},${(base*.95).toFixed(3)}) translateY(2px) rotate(${-ang*.35}deg)`,filter:'brightness(1.1)',offset:.68},
   {transform:`scale(${base}) translateY(0) rotate(0)`,filter:'brightness(1)'}
  ],{duration:big?310:255,easing:'cubic-bezier(.22,1.6,.36,1)'});
  burstDigitSparks(el===chipsBox?'chips':'mult',big?8:4);
 };
 let curChips=0,curMult=0,seq=0;
 const syncHeat=()=>setSlabHeat(calcSlabHeat(curChips,curMult,s.enemyHP),curChips*curMult);
 const pushChips=add=>{if(!add)return;curChips+=add;drawChipsVal(curChips);bumpSlab(chipsBox,-5,add>=40);syncHeat()};
 const pushMult=(add,x=1)=>{
  if(add)curMult=+(curMult+add).toFixed(4);
  if(x>1)curMult=+(curMult*x).toFixed(4);
  drawMultVal(fmtMult(+curMult.toFixed(2)));
  bumpSlab(multBox,x>1?6:5,x>1||add>=6);
  if(x>1)starSpray(multBox,'#f0a46e',16);
  syncHeat();
 };
 const fast=reducedMotion();
 await delay(fast?35:170);
 // 1. 牌型基础点数、基础倍率与复合倍率入框，同时点亮上方牌型摘要条
 if(r.pScore||r.pMult){
  formula.dataset.phase='points';
  htP.classList.add('lit');bounce(htP,1.1);
  setTag(r.pName,'point');
  pushChips(r.pScore);pushMult(r.pMult);
  starSpray(chipsBox,'#ebd07c',8);starSpray(multBox,'#de8d59',8);tick(seq++,false);
  await delay(fast?40:310);
 }
 if(r.eScore||r.eMult){
  formula.dataset.phase='element';
  htE.classList.add('lit');bounce(htE,1.1);
  setTag(r.eName,'element');
  pushChips(r.eScore);pushMult(r.eMult);
  starSpray(chipsBox,'#8ff5bd',8);starSpray(multBox,'#de8d59',8);tick(seq++,true);
  await delay(fast?40:310);
 }
 if(r.bonus){
  formula.dataset.phase='bonus';htC.classList.add('lit');bounce(htC,1.14);starSpray(htC,'#ffe287',10);
  setTag('复合 +'+r.bonus+'倍','bonus');
  pushMult(r.bonus);starSpray(multBox,'#ffe287',14);tick(seq++,true);
  await delay(fast?35:280);
 }
 // 2. 参与计分的骰子逐颗跳出实际点数 (+n)，若带灵印/施法印（术/玄/仙）立刻触发对应加成
 const nCnt=n=>dice.filter(o=>o.n===n).length, eCnt=el=>dice.filter(o=>o.el===el).length;
 buttons.forEach((b,i)=>{b.classList.toggle('quiet',!r.pipIndices.includes(i));b.classList.remove('numGlow','elGlow')});
 formula.dataset.phase='pips';
 setTag('骰面点数','point');
 await delay(fast?25:100);
 for(const i of r.pipIndices){
  const d=dice[i],b=buttons[i];
  const inP=r.pName==='顺子'?true:r.pName==='散点'?!r.eScore:nCnt(d.n)>=2;
  const inE=r.eScore>0&&(['五行齐全','属性三带二'].includes(r.eName)||eCnt(d.el)>=3);
  curChips+=d.n;
  award(b,'+'+d.n,inE&&!inP?'el':'point',seq++,v=>{drawChipsVal(v);bumpSlab(chipsBox,-3);syncHeat()},String(curChips));
  if(inE&&inP)b.classList.add('elGlow');
  await delay(fast?24:max(125,205-seq*8));
  const mb=r.dieBonuses?.[i];
  if(mb){
   if(mb.addChips){curChips+=mb.addChips;drawChipsVal(curChips);bumpSlab(chipsBox,-3.5)}
   if(mb.addMult)curMult=+(curMult+mb.addMult).toFixed(4);
   if(mb.xMult>1)curMult=+(curMult*mb.xMult).toFixed(4);
   const popText=[mb.addChips?'+'+mb.addChips+'点':'',mb.addMult?'+'+mb.addMult+'倍':'',mb.xMult>1?'×'+fmtMult(mb.xMult):''].filter(Boolean).join(' ');
   setTag(mb.xMult>1?'仙骰 ×'+fmtMult(mb.xMult):mb.addChips?'玄骰 +'+mb.addChips+'点 +'+mb.addMult+'倍':'术印 +'+mb.addMult+'倍',mb.xMult>1?'xmult':'charm');
   award(b,popText,'mult',seq++,v=>{drawMultVal(v);bumpSlab(multBox,mb.xMult>1?5:3.5);syncHeat()},fmtMult(+curMult.toFixed(2)));
   if(mb.xMult>1)starSpray(multBox,'#ffbf55',16);
   await delay(fast?24:190);
  }
 }
 await delay(fast?25:180);
 buttons.forEach(b=>b.classList.remove('quiet'));
 // 4. 符箓按序触发（加点 / +倍率 / 独立 ×倍率）
 for(const effect of r.effects){
  formula.dataset.phase='charm';
  setTag(CHARMS[effect.id].name,effect.xMult>1?'xmult':'charm');
  const visual=evoke(effect,r.effects.indexOf(effect));
  if(effect.addChips)pushChips(effect.addChips);
  if(effect.addMult||effect.xMult>1)pushMult(effect.addMult,effect.xMult);
  await visual
 }
 // 5. 左右两厚板向中央撞击，乘算合出最终伤害
 formula.dataset.phase='combine';
 const center=formula.getBoundingClientRect(),scale=1489/$('game').getBoundingClientRect().width;
 for(const node of [chipsBox,multBox]){
  const b=node.getBoundingClientRect(),dx=(center.left+center.width/2-b.left-b.width/2)*scale;
  node.animate([{transform:'none'},{transform:'translate('+dx+'px,-12px) scale(.72)',opacity:.28,offset:.62},{transform:'none',opacity:1}],{duration:fast?60:340})
 }
 await delay(fast?45:235);

 mid.classList.remove('tallying');mid.classList.add('resolved');
 txt('score',r.total);txt('scoreTag','本次伤害');formula.dataset.phase='total';
 bounce($('score'),1.5);starSpray($('score'),'#ffdf84',16);
 const banner=document.createElement('div');banner.className='finalDamage';mid.append(banner);
 const tier=powerOf(r.total);
 ignite(banner,tier,r.total);
 banner.animate([{opacity:0,transform:'translate(-50%,-4px) scale(1.75) rotate(-5deg)'},{opacity:1,transform:'translate(-50%,0) scale(.92) rotate(2deg)',offset:.18},{opacity:1,transform:'translate(-50%,0) scale(1.06) rotate(-1deg)',offset:.56},{opacity:1,transform:'translate(-50%,-4px) scale(.94) rotate(0)'}],{duration:765,fill:'forwards'});
 sound(216,.28,.091,.32);sound(1380,.38,.032,.92);sound(2400,.12,.085,.8,0,'noise');
 await delay(fast?60:315)
}

async function stageClearCurtain(){
 const r=s.receipt;if(!r)return;
 const gained=r.base+r.bonus+(r.bossBonus||0),to=run.coins,from=to-gained,n=s.index+1,st=stageAt(s.index),nxt=stageAt(n),fast=reducedMotion();
 const nextRealmNote=n===CLEAR_STAGE?'八重秘境尽破 · 问道圆满！':nxt.sceneId!==st.sceneId?('将入新境 · '+nxt.sceneName):'';
 const el=document.createElement('div');el.id='curtain';
 el.innerHTML='<div class="curtainRule"></div><div class="curtainTitle">'+(n===CLEAR_STAGE?'问道圆满 · 试炼通关':'第 '+n+' 局 · 驱邪成功')+'</div>'+
  '<div class="curtainSub">成功驱除 '+st.name+(nextRealmNote?'　·　'+nextRealmNote:'')+'</div>'+
  '<div class="curtainPurse"><i class="coin"></i><span class="curtainNum">'+from+'</span><span class="curtainGain">+'+gained+'</span></div>'+
  '<div class="curtainParts"><span>过关<b>+'+r.base+'</b></span>'+(r.bonus?'<span>余血奖励<b>+'+r.bonus+'</b></span>':'')+(r.bossBonus?'<span>鬼王悬赏<b>+'+r.bossBonus+'</b></span>':'')+'</div><div class="curtainRule"></div>';
 $('game').append(el);
 const numEl=el.querySelector('.curtainNum'),purse=el.querySelector('.curtainPurse'),gainEl=el.querySelector('.curtainGain');
 pixelText(el.querySelector('.curtainTitle'),34,'#ffe6a1',3);
 pixelText(numEl,38,'#ffe082',2);pixelText(gainEl,28,'#7cf2bb',2);
 for(const b of el.querySelectorAll('.curtainParts b'))pixelText(b,17,'#ffd97a',1);
 await el.animate([{opacity:0},{opacity:1}],{duration:fast?25:220,fill:'forwards'}).finished.catch(()=>{});
 await delay(fast?20:140);
 const steps=Math.max(1,gained);
 for(let i=1;i<=steps;i++){
  numEl.textContent=String(from+i);
  if(i===1||i===steps||i%2===0){bounce(numEl,1.22);tick(Math.min(7,i),true)}
  await delay(fast?4:Math.max(38,Math.floor(320/steps)));
 }
 bounce(purse,1.12);bounce(gainEl,1.28);starSpray(purse,'#ffd966',18);
 sample('charm',.38,1.15);
 await delay(fast?40:460);
 await el.animate([{opacity:1},{opacity:0}],{duration:fast?25:190,fill:'forwards'}).finished.catch(()=>{});
 el.remove();
}
async function resolveHand(){
 if(busy||s.selected.length!==5)return;
 busy=true;render();
 const h={kept:s.keep.slice(),fresh:s.fresh.slice(),dice:selectedDice(),spell:s.spell};
 const r=calcHand(h.dice,run,s),buttons=Array.from($('cast').children);
 await countHand(h.dice,r,buttons);
 h.score=r;lastHit=r;
 const tier=powerOf(r.total);
 await prepareSkill(tier);
 const stNow=stageAt(s.index);
 action={start:performance.now(),counter:s.enemyHP>r.total,tier,foeId:stNow.foeId};
 await delay(469);settling=true;
 sound(180,.2,.07,.26);sound(980,.15,.12,1,0,'noise');const hpBefore=s.hp;submit(r);
 if(s.enemyHP){txt('left',hpBefore+' / 5');txt('health',hpBefore+' / 5');$('bars').children[hpBefore-1].classList.add('live')}
 history.push({...h,next:s.keep.slice(),enemy:s.enemyHP,hp:s.hp});
 showHitFeedback(r.total,tier);
 if(s.enemyHP){await delay(630);$('castLabel').hidden=true;counterSfx(stNow.foeId);render();clearFeedback();$('feedback').innerHTML='<b style="font-size:38px;color:#ffac91">'+stNow.move+'　−1 血</b>';pixelText($('feedback').firstChild,38,'#ffab83');await delay(495)}
 else await delay(610);
 clearSlabFlames();clearFinalFlame();
 clearFeedback();action=null;$('castLabel').hidden=true;document.querySelector('.finalDamage')?.remove();$('handBreakdown').hidden=true;$('handBreakdown').replaceChildren();document.querySelector('.middle').classList.remove('resolved','tallying');$('formula').className='';$('formula').removeAttribute('data-phase');settling=false;
 if(!isEnd())await collectKeep();
 busy=false;render();if(isEnd()){
  if(s.phase==='cleared'){sample('charm',.32,.75);sound(900,.14,.05,.82,0,'noise');await stageClearCurtain()}
  else{sound(128,.46,.13,.21);sound(220,.17,.19,.45,.07,'noise')}
  result()
 }
}
$('seed').onclick=()=>shakeCup('seed');
$('wheel').onclick=()=>shakeCup('roll');
$('reroll').onclick=()=>{
 if(busy||modal||s.phase!=='choose'||!s.redraw)return;
 const loose=s.fresh.filter(d=>!s.selected.includes(d.id));
 if(loose.length>s.pool.length)limitedReroll(loose);
 else shakeCup('reroll');
};
function openDialog(type,title,small=false){
 if(!modal)focusBack=document.activeElement;
 modal=type;
 $('overlay').hidden=false;$('board').inert=true;$('cover').inert=true;
 $('dialog').classList.toggle('small',small);
 $('close').hidden=['result','offer','shop','replace'].includes(type);
 $('overlay').dataset.type=type;delete $('content').dataset.tab;$('toast').hidden=true;
 txt('title',title);
 for(const id of ['content','tabs','actions'])$(id).replaceChildren();
 $('content').scrollTop=0;
}
function button(where,label,fn,cls=''){
 const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;$(where).append(b);return b;
}
function dismiss(){
 modal='';$('overlay').hidden=true;$('board').inert=!$('cover').hidden;$('cover').inert=false;
 $('content').replaceChildren();$('tabs').replaceChildren();$('actions').replaceChildren();
 if(focusBack?.isConnected&&!focusBack.disabled)focusBack.focus({preventScroll:true});
}
/*@WINDOWS*/
$('close').onclick=closeDialog;
$('overlay').onclick=e=>{if(e.target===$('overlay'))closeDialog()};
document.addEventListener('keydown',e=>{
 if(!modal)return;
 if(e.key==='Escape')closeDialog();
 if(e.key==='Tab'){
  const fields=Array.from($('dialog').querySelectorAll('button:not([hidden]):not(:disabled),[tabindex="0"]'));
  const first=fields[0],last=fields[fields.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
});
// 保留可读文本和无障碍名称，同步绘制整数网格字形。数字用独立的 5×7 字模。
const numerals={
 '0':'0e11111111110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e','/':'01010204081010','−':'0000001f000000','-':'0000001f000000','—':'0000001f000000',' ':'00000000000000','+':'0004041f040400','×':'00110a040a1100','.':'00000000000c0c'
};
const labelBank=new Map();
const glyphCv=document.createElement('canvas'),glyphCtx=glyphCv.getContext('2d',{willReadFrequently:true});
function glyph(text,tint,space){
 const key=text+tint+space;if(labelBank.has(key))return labelBank.get(key);
 const digits=[...text].every(ch=>numerals[ch]),canvas=glyphCv,ctx=glyphCtx;
 if(digits){
  canvas.width=Math.max(1,[...text].reduce((v,ch)=>v+(ch===' '?2:6),0)-1);canvas.height=7;ctx.clearRect(0,0,canvas.width,7);ctx.fillStyle=tint;
  let x=0;for(const ch of text){for(let y=0;y<7;y++){let bits=parseInt(numerals[ch].slice(y*2,y*2+2),16);for(let k=0;k<5;k++)if(bits&(16>>k))ctx.fillRect(x+k,y,1,1)}x+=ch===' '?2:6}
 }else{
  ctx.font='16px SimHei,"Microsoft YaHei",sans-serif';
  let widths=[...text].map(ch=>round(ctx.measureText(ch).width)+space);
  canvas.width=Math.max(1,widths.reduce((v,n)=>v+n,0)-space+2);canvas.height=18;
  ctx.clearRect(0,0,canvas.width,18);
  ctx.font='16px SimHei,"Microsoft YaHei",sans-serif';ctx.textBaseline='middle';ctx.fillStyle=tint;let p=1;
  [...text].forEach((ch,i)=>{ctx.fillText(ch,p,9);p+=widths[i]});
  const px=ctx.getImageData(0,0,canvas.width,18);for(let i=3;i<px.data.length;i+=4)px.data[i]=px.data[i]>76?255:0;
  ctx.putImageData(px,0,0)
 }
 const entry=[canvas.toDataURL(),canvas.width/canvas.height];if(labelBank.size>=350)labelBank.delete(labelBank.keys().next().value);labelBank.set(key,entry);return entry
}
function pixelText(node,height,tint,space=1){
 if(!node)return;
 let prev=null;
 const draw=()=>{
  const text=node.textContent.trim();
  const hasOther=node.childElementCount>0&&!!node.querySelector(':scope > :not(.shard)');
  const sig=text+(hasOther?'\x01':'');
  if(sig===prev)return;
  prev=sig;
  if(!text||hasOther){node.classList.remove('print6');return}
  const [url,ratio]=glyph(text,tint,space);
  const effH=node.id==='stageName'?(text.length>=4?36:text.length===3?41:height)
   :node.id==='foe'?(text.length>=7?19:height)
   :node.matches('.stat b')?(text.length>=7?15:text.length>=5?17:height)
   :node.id==='stageTitle'||node.id==='turn6'?(text.length>=7?15:height)
   :height;
  node.style.setProperty('--glyph','url('+url+')');node.style.setProperty('--gw',round(ratio*effH)+'px');node.style.setProperty('--gh',effH+'px');node.classList.add('print6')
 };
 draw();new MutationObserver(draw).observe(node,{childList:true,characterData:true,subtree:true})
}
for(const [sel,h,tint,space] of [
 ['#title',33,'#ffd484',1],['#stageTitle',17,'#ffd986',1],['#turn6',17,'#ffd986',1],
 ['.hp strong',23,'#fff1cb'],['#preview strong,.reserve strong',26,'#ffdf9a'],['.section span',20,'#efb75f'],
 ['.stat b',19,'#fff0cc'],['#health,#ehp',17,'#ffecc2'],['#maxhp',14,'#cbc4a9'],['#count,#keptCount',15,'#b4cbc2'],['#score',26,'#ffce70']
])document.querySelectorAll(sel).forEach(n=>pixelText(n,h,tint,space));


let inspectState=null,inspectBusy=false;
function closeInspector(silent=false){
 inspectState=null;inspectBusy=false;action=null;still=null;clearSlabFlames();clearFinalFlame();
 $('castLabel').hidden=true;clearFeedback();
 const box=$('inspector');if(box){box.hidden=true;box.replaceChildren()}
 $('table').hidden=false;
 if(!silent)showCover();
}
function syncInspectorHUD(){
 if(!inspectState)return;
 const fId=inspectState.foeId,scId=inspectState.sceneId,endless=inspectState.endless;
 const boss=fId===4||fId===9;
 txt('stageTitle',endless?'无尽验收':'素材验收');
 txt('stageName',FOES[fId]);
 txt('realmTag',endless?'无尽 · '+SCENES[scId]:SCENES[scId]);
 $('realmTag').classList.toggle('endless',endless);
 txt('foe',boss?FOES[fId]+'·BOSS':FOES[fId]);
 s.enemyHP=9999;txt('ehp',9999);txt('maxhp',' / 9999');$('enemyBar').style.width='100%';
 txt('turn6','反击招：'+FOE_MOVES[fId]);
}
function openInspector(){
 $('cover').hidden=true;if(typeof releaseCoverGpu==='function')releaseCoverGpu();dismiss();$('board').inert=false;
 run=freshRun();resetLevel(0);
 inspectState={sceneId:0,foeId:0,endless:false};
 $('table').hidden=true;
 const box=$('inspector');box.hidden=false;
 box.innerHTML=
  '<div class="inspRow"><span class="inspLabel">秘境场景（8+无尽）</span><div class="inspBtns" id="inspScenes"></div></div>'+
  '<div class="inspRow"><span class="inspLabel">怪物待机与朝向（10只）</span><div class="inspBtns" id="inspFoes"></div></div>'+
  '<div class="inspRow"><span class="inspLabel">招式与大招演示</span><div class="inspBtns" id="inspActs"></div></div>';
 const refresh=()=>{
  box.querySelectorAll('[data-sc]').forEach(b=>b.classList.toggle('active',+b.dataset.sc===inspectState.sceneId&&(b.dataset.endless==='1')===inspectState.endless));
  box.querySelectorAll('[data-foe]').forEach(b=>b.classList.toggle('active',+b.dataset.foe===inspectState.foeId));
  syncInspectorHUD();
 };
 SCENES.forEach((nm,i)=>{
  const b=document.createElement('button');b.dataset.sc=i;b.dataset.endless='0';
  b.textContent=(i+1)+' '+nm;
  b.onclick=()=>{inspectState.sceneId=i;inspectState.endless=false;stagePaint=-1;tick(0,true);syncSceneMusic();refresh()};
  $('inspScenes').append(b);
 });
 {
  const b=document.createElement('button');b.dataset.sc=6;b.dataset.endless='1';
  b.textContent='无尽·星陨剑墟';
  b.onclick=()=>{inspectState.sceneId=6;inspectState.endless=true;stagePaint=-1;tick(0,true);syncSceneMusic();refresh()};
  $('inspScenes').append(b);
 }
 FOES.forEach((nm,i)=>{
  const b=document.createElement('button');b.dataset.foe=i;
  b.textContent=(i+1)+' '+nm+(i===4||i===9?'★':'');
  b.onclick=()=>{inspectState.foeId=i;tick(0,true);refresh()};
  $('inspFoes').append(b);
 });
 const playCounter=document.createElement('button');playCounter.className='inspPrimary';
 playCounter.textContent='▶ 演示当前怪物反击';
 playCounter.onclick=async()=>{
  if(inspectBusy||!inspectState)return;
  inspectBusy=true;const fId=inspectState.foeId;
  action={start:performance.now()-780,counter:true,tier:0,foeId:fId};
  await delay(300);counterSfx(fId);
  $('feedback').innerHTML='<b style="font-size:38px;color:#ffac91">'+FOE_MOVES[fId]+'　−1 血</b>';
  pixelText($('feedback').firstChild,38,'#ffab83');
  await delay(560);txt('feedback','');action=null;inspectBusy=false;
 };
 $('inspActs').append(playCounter);
 SPELLS.forEach((nm,tier)=>{
  const b=document.createElement('button');b.textContent=(tier+1)+'档 '+nm;
  b.onclick=async()=>{
   if(inspectBusy||!inspectState)return;
   inspectBusy=true;const fId=inspectState.foeId;
   await prepareSkill(tier);
   action={start:performance.now(),counter:false,tier,foeId:fId};
   await delay(470);sound(180,.2,.07,.26);sound(980,.15,.12,1,0,'noise');
   const dmg=[280,520,880,1450,2100,3200,5200][tier];
   showHitFeedback(dmg,tier);
   await delay(580);clearFeedback();$('castLabel').hidden=true;action=null;inspectBusy=false;
  };
  $('inspActs').append(b);
 });
 const clearBtn=document.createElement('button');clearBtn.textContent='✦ 预览40关通关';
 clearBtn.onclick=()=>{
  if(inspectBusy)return;
  s.index=39;s.phase='cleared';s.damage=13200;s.used=2;s.enemyHP=0;run.bestHit=12480;run.charms=[4,9,15];
  s.receipt=victory(5,true);result();
 };
 $('inspActs').append(clearBtn);
 const exitBtn=document.createElement('button');exitBtn.className='inspExit';exitBtn.textContent='✕ 返回封面';
 exitBtn.onclick=()=>closeInspector(false);
 $('inspActs').append(exitBtn);
 refresh();
}
initCover();showCover();requestAnimationFrame(paint);
if(new URLSearchParams(location.search).has('preview'))openInspector();
window.TouShaiDemo={score:evaluate,stage:stageAt};
})();
