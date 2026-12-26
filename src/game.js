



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
// 像素画布。远景每关重绘，风、光、衣摆与战斗动作逐帧绘制。
const scene=$('scene'),ctx=scene.getContext('2d'),bg=document.createElement('canvas');
bg.width=500;bg.height=150;
let g=ctx,seedNum=1,stagePaint=-1,action=null,lanterns=[],embers=[];
const {sin,cos,PI,floor,round,abs,max,min,sqrt}=Math,tau=PI*2;
function random(){seedNum=(Math.imul(seedNum,1664525)+1013904223)>>>0;return seedNum/4294967296}
const R=(a,b)=>a+floor(random()*(b-a+1)),pickOne=a=>a[R(0,a.length-1)];
function rect(c,x,y,w=1,h=1){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function line(c,x,y,u,v,w=1){
 let n=max(1,Math.ceil(max(abs(x-u),abs(y-v))));
 for(let i=0;i<=n;i++)rect(c,x+(u-x)*i/n-w/2+.5,y+(v-y)*i/n-w/2+.5,w,w)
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
function glow(x,y,r,c,amt=1){
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=amt;let gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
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
function landscape(level){
 stagePaint=level;seedNum=675+level*911;lanterns=[];g=bg.getContext('2d');
 const skies=[['#1a3849','#719c99','#ffe4ab'],['#263052','#94869c','#ffb581'],['#192c51','#5684a1','#ace5e1'],['#392752','#a36679','#ffc28b'],['#270e32','#a9424d','#ffab60']][level];
 let sky=g.createLinearGradient(0,0,0,113);
 skies.forEach((c,i)=>sky.addColorStop(i*.5,c));rect(sky,0,0,500,150);
 const mx=260-level*6,my=53;
 glow(mx,my,85,'#ffd179',.48);oval(level===4?'#ffb04b':'#fff7cd',mx,my,22);
 for(let i=0;i<94;i++){let x=R(0,500),y=R(26,93);rect('#fff9ca42',x,y,R(6,58),R(1,2));rect('#fffce842',x-7,y+2,R(4,21))}
 for(let j=0;j<3;j++){
  let noise=0,c=['#6d919580','#476971a8','#294855'][j];
  for(let x=0;x<500;x++){noise=noise*.94+(random()-.5)*3.4;let y=72+j*12+noise+8*sin(x*.037+j*3)+6*sin(x*.078+j*3)-abs(x-250)*.105;
   rect(c,x,y,1,135-y);if(random()<.13){let h=R(3,13);poly(c,x-3,y+2,x,y-h,x+4,y+2)}
  }
 }
 tower(307,99,3,'#3b5860');tower(194,90,2,'#416268');
 for(let i=0;i<24;i++){let x=R(0,500);if(abs(x-248)>58)tree(x,110,R(19,43),-1.57+random()*.6-.3,R(2,4),3,'#304d54','#3d5b5d')}
 for(let i=0;i<55;i++)rect('#d8ffdd26',R(0,450),R(80,109),R(25,112),R(1,3));
 for(let x=0;x<500;x+=3)bush(x,110+sin(x*.06)*3,R(5,13),pickOne(['#244448','#2b4a49','#2a4041']));
 // 被雾遮住的山门和石阶
 for(let x of [216,280]){
  rect('#23323a',x-3,76,7,37);rect('#805844',x-1,76,3,33);rect('#cf9560',x+1,81,1,24);
  rect('#1b2a30',x-6,104,13,10);rect('#68766e',x-5,104,10);
 }
 rect('#292833',205,82,87,3);rect('#99613c',206,82,84);
 rect('#27323a',212,74,73,4);roof(248,74,51,'#25323a','#98a38c');
 rect('#211d26',242,73,13,15);rect('#ad854c',244,74,9,12);rect('#3a2928',245,75,7,10);
 path('#e2bc73',1,247,77,250,77,248,82,251,82);
 for(let j=0;j<6;j++){let x=217-j*5,y=106+j*3;rect('#29383a',x,y,64+j*10,3);rect('#a39a76',x,y,65+j*10);rect('#d8bc86',x+R(8,34),y,20)}
 for(let x of [156,177,330,347,365,52,454,14])stone(x,R(111,120),R(18,37),R(5,8));
 for(let x of [6,493]){
  let d=x<250?1:-1;
  tree(x,119,58,-1.57+.35*d,16,4,'#12232b','#142d30');
  tree(x,101,68,-1.57+.6*d,9,4,'#203537','#263f3d');
  poly('#101c24',x-26,128,x+3*d,57,x+35*d,8,x+78*d,0,x+71*d,12,x+45*d,24,x+25*d,69,x+21*d,100,x+41*d,122);
  for(let i=0;i<12;i++){let a=R(2,21);path(pickOne(['#1f3132','#30423c','#16292d']),R(1,3),x+(a+R(4,22))*d,117,x+a*d,90,x+(a+5)*d,61,x+(a+24)*d,21)}
  path('#0c1921',8,x+23*d,43,x+56*d,18,x+94*d,16,x+147*d,-3);
  for(let j=0;j<75;j++){let a=R(0,202),b=R(-12,28)-a*.12;let c=pickOne(['#11232a','#0f2027','#213b39','#182e31']);bush(x+a*d,b,R(5,21),c);
   if(j%6===0){let k=x+d*a;for(let y=b;y<b+R(16,40);y+=3)rect('#1a3234',k+sin(y*.2)*2,y,1,4)}
  }
 }
 for(let i=0;i<740;i++){let x=R(0,499),y=R(113,126);if(abs(x-248)<45)continue;
  line(pickOne(['#182731','#876449','#39443a','#bd7a39','#da9843','#4e5e44']),x,y,x+R(-4,4),y-R(2,11))}
 for(let x of [47,169,329,454])lamp(x,R(119,124));
 rect('#0f1926',0,124,500,28);
 for(let j=0;j<4;j++){
  let x=-R(1,34),y=124+j*7;
  while(x<500){let w=R(12,36);
   rect(pickOne(j>1?['#25323b','#182735','#20313b']:['#526260','#495452','#434c4a','#39494b']),x,y,w,6);
   rect(j===0?'#b7a77c':'#657164',x+1,y,w-2);
   for(let i=0;i<8;i++)rect(pickOne(['#0d22294f','#fffac51c','#0c1a2466']),R(x,x+w-3),y+R(1,5),R(1,6));
   x+=w+1
  }
 }
 for(let i=0;i<400;i++){let x=R(0,500);if(abs(x-248)<120&&random()<.7)continue;
  rect(pickOne(['#ae7942','#916842','#ffe097','#4b5747','#4e4c36']),x,R(122,139),R(1,3))}
 for(let i=0;i<128;i++){let x=R(0,499);bush(x,152-R(0,5),R(3,9),'#0c1722')}
 g=ctx
}
// 按参考图的像素格切出动件，独立绘制衣摆、拂尘、长戟和飘带。
const ART=/*@ART*/null;
function spriteImage(url){const img=new Image();img.src=url;return img}
const figures={tao:spriteImage(ART.tao),demon:spriteImage(ART.demon)};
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
rigLayer.width=rigSil.width=116;rigLayer.height=rigSil.height=104;
const rigG=rigLayer.getContext('2d'),silG=rigSil.getContext('2d');
function playRig(key,t,x,y,a,hurt,scale){
 const p=rigs[key]||makeRig(key);if(!p)return;
 const enemy=key==='demon',h=p[0].height,w=p[0].width;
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
 silG.clearRect(0,0,116,104);silG.drawImage(rigLayer,0,0);silG.globalCompositeOperation='source-in';silG.fillStyle='#0a101c';silG.fillRect(0,0,116,104);silG.globalCompositeOperation='source-over';
 g.save();g.translate(round(x),round(y));g.scale(enemy?-scale:scale,scale);
 g.save();g.globalAlpha*=.66;for(let [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]])g.drawImage(rigSil,-58+dx,-92+dy);g.restore();
 g.drawImage(rigLayer,-58,-92);g.restore()
}
function hero(t,x,y,swing,hurt){playRig('tao',t,x,y,swing,hurt,1)}
function ghost(t,x,y,lv,rage){
 if(lv>=2)for(let k=0;k<lv*3;k++){
  const u=(k*.423+t*.34)%1;rect(k%2?'#ea5827':'#ffbf46',x+sin(k*13+u)*33,y-u*68,1,2)
 }
 if(s.enemyHP)glow(x,y-40,51,'#ffac6b',.24);playRig('demon',t,x,y,rage,0,lv===4?1.15:1)
}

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
 if(!$('cover').hidden){paintCover(now);requestAnimationFrame(paint);return}
 ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;const t=((still?.start??now)-pausedMs)/1000;if(stagePaint!==s.index%5)landscape(s.index%5);
 let u=action?(now-action.start)/1000:-1;
 const span=(start,d)=>min(1,max(0,(u-start)/d)),pulse=(a,b)=>sin(PI*span(a,b));
 let slash=pulse(.13,.48),hit=pulse(.46,.32),counter=action?.counter?pulse(.85,.46):0,pain=action?.counter?pulse(1.1,.28):0;
 g.save();let shake=reducedMotion()?0:hit*(3+(action?.tier||0))+pain*2;
 if(shake)g.translate(round(shake*sin(t*99)),round(shake*cos(t*132)));
 g.drawImage(bg,0,0);
 for(let [x,y] of lanterns){
  glow(x,y,25+sin(t*5+x)*3,'#ff8027',.48);rect('#fff9ad',x-2,y-2,2,4);
  for(let k=0;k<4;k++)rect('#ffe887',x+sin(t*3+k)*3,y-(k*7+t*9)%17,1)
 }
 for(let i=0;i<54;i++){let x=(i*119+t*4)%500,y=48+(i*97)%78+5*sin(t+i);if(sin(i+t*2)>.3){rect('#ffeb9a',x,y);glow(x,y,4,'#ffa93d',.5)}}
 oval('#081325ab',93,134,28,3);oval('#091125a0',403,134,30,3);
 if(u>=0&&u<.7){
  const c=castPalette[action.tier];glow(109,96,67,c,.44);seal(109,96,31+sin(u*6)*11,t*2,c);
  if(action.tier>1)ring(101,127,39+18*sin(u*4),c,80,.2)
 }
 hero(t,93+slash*27-pain*10,134,slash,pain);
 
 g.save();if(!s.enemyHP)g.globalAlpha=action?1-span(.60,.40):0;
 ghost(t,404+hit*13-counter*22,131,s.index%5,counter);g.restore();
 if(action&&!action.counter&&u>.64&&u<1.08)for(let i=0;i<43;i++){
  let q=span(.64,.44),x=402+cos(i*9)*(23+q*27),y=85+sin(i*9)*28-48*q;
  rect(i%3?'#ffd875':'#fffade',x,y,2,3)
 }
 if(proc)drawProc(now);
 if(still)drawStill(now);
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
 if(action?.counter&&u>.85&&u<1.18){
  let q=span(.85,.29),x=371-276*q;
  glow(x,88,29,'#c765ff',.92);
  for(let k=0;k<60;k++)rect(k%3?'#b04bfb':'#ffdeff',x+k,88+sin(k*.12+t*18)*k*.18,3,3)
 }
 if(action?.counter&&u>1.11&&u<1.46)burst(95,91,span(1.11,.35),'#ec5ca7');
 g.restore();requestAnimationFrame(paint)
}

let dragging=null,settling=false;
const elNames=['金','木','水','火','土'];
// 低分辨率绘制铜圈、八卦与按钮图标。所有骰面与点数光效共享同一格点。
function arrangement(){
 const ring=$('array').getContext('2d'),seal=$('mark').getContext('2d');
 function plot(c,x,y,color,w=1,h=w){c.fillStyle=color;c.fillRect(round(x),round(y),w,h)}
 for(let j=-34;j<=34;j++)for(let i=-34;i<=34;i++){
  const d=Math.hypot(i,j),a=round(d),u=abs(i),v=abs(j);
  let c=d<=32?'#132c34':null;
  if(a===32)c=i+j<0?'#e4ab5b':'#a47140';
  if(a===31)c='#0a1c25';if(a===30)c='#355159';
  if(a===23||a===22&&((u+v)%3===1))c='#28464b';
  if(a<22&&abs(u-v)<1||a<22&&u*v===0)c='#203c44';
  if(abs(max(u,v)-32)+min(u,v)<=2)c=(u+v)%2?'#ffe4a3':'#bc8444';
  if(c)plot(ring,i+34,j+34,c)
 }
 for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){
  const r=Math.hypot(i,j),a=Math.atan2(j,i),n=round(a*4/PI),k=a-n*PI/4;
  const f=round(r*cos(k)),l=round(abs(r*sin(k)));let gold=j<0?'#ffdc86':'#e8a752',c=null;
  if(round(r)===20||round(r)===12)c='#c68f4f';
  if((f===14||f===16||f===18)&&l<=4&&(l>0||((n+8)&(1<<((f-14)/2)))))c=gold;
  if(r<=10.5){
   const dot=Math.hypot(i,abs(j)-5);
   const light=dot<1.8?j>0:dot<=5.2?j<0:i<0;
   c=light?gold:'#0c2129'
  }
  if(c)plot(seal,i+20,j+20,c)
 }
 // 与八卦圆盘同一套低分辨率像素网格绘制圆形铜金按钮底纹
 const makeMedallion=bright=>{
  const cv=document.createElement('canvas');cv.width=49;cv.height=49;
  const mc=cv.getContext('2d');
  for(let j=-24;j<=24;j++)for(let i=-24;i<=24;i++){
   const d=Math.hypot(i,j),r=round(d);
   if(d>24.2)continue;
   let c=bright?'#ffd46e':'#f0b956';
   if(r===24)c='#081723';
   else if(r===23)c=i+j<0?'#ffe59b':'#8a4c23';
   else if(r===22)c='#6b3419';
   else if(r===21)c=i+j<-2?(bright?'#fff5c4':'#ffe396'):'#b86327';
   else if(r===20)c=i+j<-4?(bright?'#fff0b2':'#ffd67e'):'#cf7a32';
   else if(r===18)c=i+j<0?'#d98d3c':'#ffe496';
   else if(d<17.5&&j<-9)c=bright?'#ffe89a':'#fad070';
   else if(d<17.5&&j>10)c=bright?'#e8a642':'#db9438';
   mc.fillStyle=c;mc.fillRect(i+24,j+24,1,1);
  }
  for(const [rx,ry] of [[24,5],[24,43],[5,24],[43,24]]){
   mc.fillStyle='#6b3419';mc.fillRect(rx-1,ry-1,3,3);
   mc.fillStyle='#fff4ba';mc.fillRect(rx,ry,1,1);
  }
  return cv.toDataURL();
 };
 $('board').style.setProperty('--medallion','url('+makeMedallion(false)+')');
 $('board').style.setProperty('--medallion-hi','url('+makeMedallion(true)+')');
}
arrangement();
const tiles6=Object.fromEntries(Object.entries(ART.dices).map(([id,url])=>[id,spriteImage(url)]));
const spins6=new Map();
function createDieArt(d,view=0){
 const id=d.el+'-'+d.n;
 if(!view)return {face:ART.dices[id],light:ART.masks[d.n]};
 const key=id+':'+view;if(spins6.has(key))return spins6.get(key);
 const side=[0,3,3,6,1,3,3][d.n],faces=[d.n,side,7-d.n,7-side,d.n];
 const a=floor(view/2),f=view%2,cn=document.createElement('canvas');cn.width=15;cn.height=16;
 const c=cn.getContext('2d');c.imageSmoothingEnabled=false;
 c.drawImage(tiles6[d.el+'-'+faces[a]],0,0,15,f?8:16);
 if(f){c.drawImage(tiles6[d.el+'-'+faces[a+1]],0,8,15,8);c.fillStyle='#452c2055';c.fillRect(0,8,15,8)}
 const art={face:cn.toDataURL()};spins6.set(key,art);return art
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
  if(again)replaceFresh();else if(!seed){lastHit=null;txt('feedback','');roll()}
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
  for(const a of bodies)a.b.style.transform='translate('+a.dx+'px,'+a.dy+'px) scale(.77)';
  circle.dataset.step='uncover';sound(300,.11,.036,.3);row.style.visibility='';txt('note','揭盅');txt('formula','骰子落定后自动归位');
  const lift=play([{transform:'none',opacity:1},{transform:'translate(-5px,-24px) rotate(-5deg) scale(1.04)',offset:.21},{transform:'translate(44px,-219px) rotate(14deg) scale(1.13)',opacity:1,offset:.68},{transform:'translate(120px,-403px) rotate(23deg) scale(1.18)',opacity:0}],420,'ease-in');
  await animateMs(reduced?60:seed?880:755,t=>{
   for(const a of bodies){
    const u=min(1,max(0,(t-.16-a.start)/.68)),q=1-u;
    const h=abs(sin(u*PI*2.95))*q*q*45;
    const X=a.dx-a.p.x*.48*q*q+sin(a.phase)*17*q;
    const Y=a.dy-a.p.y*.48*q*q+cos(a.phase)*17*q-h;
    const f=round(6*q*q);if(a.cur!==f){a.img.src=a.faces[f];a.cur=f}
    a.b.style.transform='translate('+X+'px,'+Y+'px) rotate('+(a.angle+a.spin*q*q)+'deg) scale('+(.82+h*.003+(f?.32:0))+')';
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
    a.b.style.transform='translate('+a.dx*q+'px,'+(a.dy*q-arc*sin(PI*p))+'px) rotate('+a.angle*q+'deg) scale('+(1-q*.18)+')'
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
  const mark=d&&!used?(d.tempMark==='强术'?'术':d.tempMark||d.mark||(d.altered?'术':'')):'';
  b.dataset.mark=mark;
  b.classList.toggle('altered',!!mark);
  if(!d)b.replaceChildren();
  else if(used)b.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17l7 7L27 8"/></svg><small>'+d.el+d.n+'</small>';
  else{
   if(changedFace||prev!==d.id||!b.querySelector(".physical"))b.innerHTML=dieHTML(d);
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
 txt('stageTitle','第 '+(s.index+1)+' 局');txt('stageName',st.name);
 $('steps').innerHTML=FOES.map((x,i)=>'<i class="'+(i<s.index%5?'done':i===s.index%5?'now':'')+'"></i>').join('');
 txt('until',s.index%3===2?'本局后开放黑市':'距黑市 '+(3-s.index%3)+' 局');
 $('until').classList.toggle('soon',s.index%3===2);
 txt('money',run.coins);showInventory();
 txt('foe',st.boss?'鬼王·BOSS':st.name);txt('left',s.hp+' / 5');txt('pool',s.pool.length+' / '+(30+(run.extraDice?.length||0)));txt('dealt',s.damage);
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
 txt('rerollLeft',s.redraw+' / '+s.maxDraw);txt('available',busy?'结算中':'待投骰');
 txt('keptCount',s.keep.filter(d=>!s.selected.includes(d.id)).length+' / 3');
 txt('note',busy?'':pick?(s.redraw?(s.pool.length<5?'池余 '+s.pool.length+' 颗，按余量重摇':'只重摇盘中未选的新骰'):'本局重摇已用完'):'本局可重摇 '+s.redraw+' 次');
 for(const id of ['menu','guide','reset'])$(id).disabled=busy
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
 const color=kind==='mult'?'#ff8674':kind==='el'?getComputedStyle(button).getPropertyValue('--gem'):'#8ceafa';
 button.style.zIndex=4;
 button.animate([{transform:'none'},{transform:'translateY(-16px) scale(1.15) rotate('+tilt+'deg)',offset:.26},{transform:'translateY(3px) scale(.97)',offset:.64},{transform:'translateY(-2px) scale(1.025)',offset:.82},{transform:'none'}],{duration:338,easing:'ease-out'}).onfinish=()=>{button.style.zIndex=''};
 const tag=document.createElement('span');tag.className='delta '+(kind==='mult'?'multPop':kind==='el'?'attribute':'point');tag.textContent=text;
 tag.style.setProperty('--flash',color);button.append(tag);pixelText(tag,19,color.trim());
 const anim=tag.animate([{opacity:0,transform:'translate(-50%,9px) scale(.55)'},{opacity:1,transform:'translate(-50%,-6px) rotate('+(-tilt)+'deg) scale(1.1)',offset:.21},{opacity:1,transform:'translate(-50%,-14px) scale(1)',offset:.65},{opacity:0,transform:'translate(-50%,-28px) scale(.86)'}],{duration:510,easing:'ease-out'});
 anim.onfinish=()=>tag.remove();starSpray(button,color,9);
 display.textContent=val;bounce(display,1.32);tick(seq,kind!=='point')
}
async function countHand(dice,r,buttons){
 const mid=document.querySelector('.middle'),formula=$('formula'),hb=$('handBreakdown');
 mid.classList.add('tallying');formula.className='breakdown balatro';
 hb.hidden=false;
 hb.innerHTML='<span class="htItem htPoint"><em>点数</em><b>'+(r.pScore||r.pMult?r.pName:'散点')+'</b></span><i class="htSep"></i>'+
  '<span class="htItem htElem'+(r.eScore?'':' htNone')+'"><em>五行</em><b>'+(r.eScore?r.eName:'无')+'</b></span><i class="htSep"></i>'+
  '<span class="htItem htCombo'+(r.combo?'':' htNone')+'"><em>复合</em><b>'+(r.combo?'+'+r.bonus+'倍':'未达成')+'</b></span>';
 const htP=hb.querySelector('.htPoint'),htE=hb.querySelector('.htElem'),htC=hb.querySelector('.htCombo');
 formula.innerHTML='<div class="handTag" id="handTag"></div><div class="part chipsBox active"><span>基础点</span><b>0</b></div><i class="timesSign">×</i><div class="part multBox active"><span>倍率</span><b>0</b></div>';
 const tagEl=$('handTag'),chipsBox=formula.querySelector('.chipsBox'),multBox=formula.querySelector('.multBox');
 const chipsNum=chipsBox.querySelector('b'),multNum=multBox.querySelector('b');
 pixelText(chipsNum,22,'#e6fbff');pixelText(multNum,22,'#ffe9e3');
 pixelText(formula.querySelector('.timesSign'),22,'#ffde7a');
 const setTag=(text,tone='')=>{
  tagEl.textContent=text;tagEl.dataset.tone=tone;
  if(text)bounce(tagEl,1.12);
 };
 let curChips=0,curMult=0,seq=0;
 const pushChips=add=>{if(!add)return;curChips+=add;chipsNum.textContent=String(curChips);bounce(chipsBox,1.16);bounce(chipsNum,1.28)};
 const pushMult=(add,x=1)=>{
  if(add)curMult=+(curMult+add).toFixed(4);
  if(x>1)curMult=+(curMult*x).toFixed(4);
  multNum.textContent=fmtMult(+curMult.toFixed(2));
  bounce(multBox,x>1?1.28:1.16);bounce(multNum,x>1?1.4:1.28);
  if(x>1)starSpray(multBox,'#ff9b6a',16);
 };
 const fast=reducedMotion();
 await delay(fast?35:170);
 // 1. 牌型基础点数、基础倍率与复合倍率入框，同时点亮上方牌型摘要条
 if(r.pScore||r.pMult){
  formula.dataset.phase='points';
  htP.classList.add('lit');bounce(htP,1.1);
  setTag(r.pName,'point');
  pushChips(r.pScore);pushMult(r.pMult);
  starSpray(chipsBox,'#7ce5ff',8);starSpray(multBox,'#ff8674',8);tick(seq++,false);
  await delay(fast?40:310);
 }
 if(r.eScore||r.eMult){
  formula.dataset.phase='element';
  htE.classList.add('lit');bounce(htE,1.1);
  setTag(r.eName,'element');
  pushChips(r.eScore);pushMult(r.eMult);
  starSpray(chipsBox,'#8ff5bd',8);starSpray(multBox,'#ff8674',8);tick(seq++,true);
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
  award(b,'+'+d.n,inE&&!inP?'el':'point',seq++,chipsNum,String(curChips));
  bounce(chipsBox,1.1);
  if(inE&&inP)b.classList.add('elGlow');
  await delay(fast?24:max(125,205-seq*8));
  const mb=r.dieBonuses?.[i];
  if(mb){
   if(mb.addChips){curChips+=mb.addChips;chipsNum.textContent=String(curChips);bounce(chipsBox,1.16)}
   if(mb.addMult)curMult=+(curMult+mb.addMult).toFixed(4);
   if(mb.xMult>1)curMult=+(curMult*mb.xMult).toFixed(4);
   const popText=[mb.addChips?'+'+mb.addChips+'点':'',mb.addMult?'+'+mb.addMult+'倍':'',mb.xMult>1?'×'+fmtMult(mb.xMult):''].filter(Boolean).join(' ');
   award(b,popText,'mult',seq++,multNum,fmtMult(+curMult.toFixed(2)));
   bounce(multBox,mb.xMult>1?1.3:1.18);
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
 // 5. 左右两框向中央撞击，乘算合出最终伤害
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
 const banner=document.createElement('div');banner.className='finalDamage';banner.innerHTML='<small>伤害</small><b>'+r.total+'</b>';mid.append(banner);
 const tier=powerOf(r.total);
 if(tier>=2)ignite(banner,tier);
 pixelText(banner.querySelector('b'),tier>=2?56:49,tier>=2?'#fffbd7':'#ffdf87');pixelText(banner.querySelector('small'),26,'#fff1c5');
 banner.animate([{opacity:0,transform:'translate(-50%,-4px) scale(1.65)'},{opacity:1,transform:'translate(-50%,0) scale(.96)',offset:.17},{opacity:1,transform:'translate(-50%,0) scale(1.05)',offset:.58},{opacity:1,transform:'translate(-50%,-5px) scale(.88)'}],{duration:765,fill:'forwards'});
 sound(216,.28,.091,.32);sound(1380,.38,.032,.92);sound(2400,.12,.085,.8,0,'noise');
 await delay(fast?60:315)
}

async function stageClearCurtain(){
 const r=s.receipt;if(!r)return;
 const gained=r.base+r.bonus+(r.bossBonus||0),to=run.coins,from=to-gained,n=s.index+1,st=stageAt(s.index),fast=reducedMotion();
 const el=document.createElement('div');el.id='curtain';
 el.innerHTML='<div class="curtainRule"></div><div class="curtainTitle">第 '+n+' 局 · 驱邪成功</div>'+
  '<div class="curtainSub">成功驱除 '+st.name+'</div>'+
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
 action={start:performance.now(),counter:s.enemyHP>r.total,tier};
 await delay(469);settling=true;
 sound(180,.2,.07,.26);sound(980,.15,.12,1,0,'noise');const hpBefore=s.hp;submit(r);
 if(s.enemyHP){txt('left',hpBefore+' / 5');txt('health',hpBefore+' / 5');$('bars').children[hpBefore-1].classList.add('live')}
 history.push({...h,next:s.keep.slice(),enemy:s.enemyHP,hp:s.hp});
 $('feedback').innerHTML='<b>−'+r.total+'</b>';pixelText($('feedback').firstChild,48,'#ffed89');
 if(s.enemyHP){await delay(650);$('castLabel').hidden=true;sound(123,.28,.079,.26);sound(716,.13,.076,.32,0,'noise');render();$('feedback').innerHTML='<b style="font-size:40px;color:#ffac91">反击　−1 血</b>';pixelText($('feedback').firstChild,42,'#ffab83');await delay(475)}
 else await delay(610);
 txt('feedback','');action=null;flame=null;$('castLabel').hidden=true;document.querySelector('.finalDamage')?.remove();$('handBreakdown').hidden=true;$('handBreakdown').replaceChildren();document.querySelector('.middle').classList.remove('resolved','tallying');$('formula').className='';$('formula').removeAttribute('data-phase');settling=false;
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
function glyph(text,tint,space){
 const key=text+tint+space;if(labelBank.has(key))return labelBank.get(key);
 const digits=[...text].every(ch=>numerals[ch]),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(digits){
  canvas.width=[...text].reduce((v,ch)=>v+(ch===' '?2:6),0)-1;canvas.height=7;ctx.fillStyle=tint;
  let x=0;for(const ch of text){for(let y=0;y<7;y++){let bits=parseInt(numerals[ch].slice(y*2,y*2+2),16);for(let k=0;k<5;k++)if(bits&(16>>k))ctx.fillRect(x+k,y,1,1)}x+=ch===' '?2:6}
 }else{
  ctx.font='16px SimHei,"Microsoft YaHei",sans-serif';
  let widths=[...text].map(ch=>round(ctx.measureText(ch).width)+space);
  canvas.width=widths.reduce((v,n)=>v+n,0)-space+2;canvas.height=18;
  ctx.font='16px SimHei,"Microsoft YaHei",sans-serif';ctx.textBaseline='middle';ctx.fillStyle=tint;let p=1;
  [...text].forEach((ch,i)=>{ctx.fillText(ch,p,9);p+=widths[i]});
  const px=ctx.getImageData(0,0,canvas.width,18);for(let i=3;i<px.data.length;i+=4)px.data[i]=px.data[i]>76?255:0;
  ctx.putImageData(px,0,0)
 }
 const entry=[canvas.toDataURL(),canvas.width/canvas.height];if(labelBank.size>350)labelBank.clear();labelBank.set(key,entry);return entry
}
function pixelText(node,height,tint,space=1){
 if(!node)return;
 const draw=()=>{
  const text=node.textContent.trim();
  if(!text||node.querySelector(':scope > :not(.shard)')){node.classList.remove('print6');return}
  const [url,ratio]=glyph(text,tint,space);
  node.style.setProperty('--glyph','url('+url+')');node.style.setProperty('--gw',round(ratio*height)+'px');node.style.setProperty('--gh',height+'px');node.classList.add('print6')
 };
 draw();new MutationObserver(draw).observe(node,{childList:true,characterData:true,subtree:true})
}
for(const [sel,h,tint,space] of [
 ['#spellName',35,'#fff8c4',3],['#title',33,'#ffd484',1],['#stageName',46,'#fff1c2',2],['#stageTitle',22,'#e9b566',1],
 ['.hp strong',26,'#fff1cb'],['#preview strong,.reserve strong',29,'#ffdf9a'],['.section span,.info h3 span',24,'#efb75f'],
 ['#round span',24,'#ffde91'],
 ['.stat b,#health,#ehp',16,'#ffecc2'],['#maxhp',14,'#cbc4a9'],['#count,#keptCount',15,'#b4cbc2'],['#score',30,'#ffce70']
])document.querySelectorAll(sel).forEach(n=>pixelText(n,h,tint,space));


initCover();showCover();requestAnimationFrame(paint);
window.TouShaiDemo={score:evaluate,stage:stageAt};
})();
