// 封面使用关卡的原生绘图函数和两个动件组，山水和题字只生成一次，进入对局后立即释放 GPU 显存。
const titlePlate=document.createElement('canvas'),titleCtx=$('night').getContext('2d');
let coverWired=false;
const reducedMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function buildCoverPlate(){
 const n=$('night');if(n.width!==992||n.height!==546){n.width=992;n.height=546}
 titlePlate.width=496;titlePlate.height=273;
 const target=g;g=titlePlate.getContext('2d');g.imageSmoothingEnabled=false;seedNum=70806;
 const sky=g.createLinearGradient(0,0,0,204);
 ['#071523','#11314a','#22637b','#72b1aa','#e8bd78'].forEach((v,i)=>sky.addColorStop(i/4,v));
 rect(sky,0,0,496,273);
 for(let i=0;i<400;i++)rect(pickOne(['#759b9d','#fae7ae','#9edbda']),R(0,495),R(0,122));
 glow(373,66,112,'#f6ae56',.44);oval('#e4b46d',373,66,40);oval('#f9db90',373,65,39);oval('#fff1ae',373,64,38);
 for(let i=0;i<95;i++){
  let a=random()*tau,r=R(11,32);oval('#eac17435',373+cos(a)*r,64+sin(a)*r,R(1,5),R(1,3))
 }
 for(let j=0;j<16;j++){
  const x=R(20,480),y=R(24,127);
  for(let i=0;i<9;i++)rect(i<2?'#ffecb052':'#cceab42b',x+R(-52,52),y+R(-5,5),R(6,49),R(1,2))
 }
 function ridge(y,amp,col,edge,shift){
  let h=0;
  for(let x=0;x<496;x++){
   h=h*.78+R(-2,2);
   const peak=.43*cos(x*.039+shift)+.2*sin(.083*x)+.1*sin(.29*x)+.05*cos(.56*x+shift);
   const k=round(y+amp*peak+h-abs(x-248)*.21);
   rect(col,x,k,1,240-k);rect(edge,x,k,1,R(1,4));
   if(x%4===2)rect(edge,x,k+5,1,R(1,10))
  }
 }
 ridge(139,37,'#337889','#5f9695',3);
 ridge(150,29,'#245969','#407c83',1.2);
 tower(390,122,5,'#1b3b49');tower(105,121,3,'#214656');
 for(let i=0;i<4;i++)roof(350+i*17,126-(i%2)*6,15,'#204152','#68938a');
 for(let i=0;i<110;i++)rect('#d6f4c425',R(-10,485),R(116,157),R(4,90),R(1,2));
 ridge(181,20,'#163440','#335d60',4);
 for(let i=0;i<40;i++){
  const x=R(0,495);tree(x,198-abs(x-248)*.24,R(8,25),-1.55+random()*.3,3,3,'#112c38','#173441')
 }
 const ink='#081420';
 for(const [x,d] of [[4,1],[490,-1]]){
  tree(x,204,53,-1.58+.47*d,12,5,ink,'#0a1a27');
  for(let j=0;j<9;j++)tree(x+d*R(0,25),R(97,184),R(22,54),-1.59+d*random(),5,4,ink,'#0b1c28')
 }
 rect('#101d2d',0,195,496,80);
 // 近景石阶、山门和散落的朱叶
 for(let i=0,y=171;i<11;i++){
  const h=3+floor(i*1.45),w=27+i*6;
  for(let x=248-w*7-i%2*17;x<496;x+=w){
   const top=pickOne(['#263e48','#2c4249','#193342','#334951']),low=i>5?'#0f202e':'#152b37';
   rect(low,x,y,w-1,h);rect(top,x,y,w-1,h*.6);rect('#56706a',x+1,y,w-3,1);
   for(let k=0;k<4;k++)rect(low,x+R(2,w-7),y+R(1,h),R(2,6))
  }
  y+=h
 }
 for(let x of [32,148,347,465]){
  const y=x===32||x===465?217:185;
  stone(x,y,32,7);roof(x,y-33,15,'#122735','#5c7873');rect('#eba048',x-4,y-30,8,11);rect('#ffe597',x-2,y-30,3,10);
  for(let i=0;i<3;i++)rect(ink,x-5+i*5,y-30,1,12);
  rect(ink,x-7,y-19,14,2);glow(x,y-25,32,'#ff7828',.44)
 }
 for(let i=0;i<440;i++){
  let x=R(0,495),y=R(209,272);
  if(abs(x-248)>R(145,260)-(y-218)*1.4){
   bush(x,y,6,pickOne([ink,'#122737','#081724']));rect(pickOne(['#3f4d45','#76382d','#a14b35']),x,y-3,R(1,4))
  }
 }
 for(const [x,d] of [[0,1],[496,-1]]){
  g.save();g.translate(x,0);g.scale(d,1);
  poly(ink,0,0,121,0,115,5,84,8,58,18,43,18,40,24,28,26,23,34,0,34);
  path('#875038',2,0,26,29,18,54,15,102,0);
  for(let i=0;i<10;i++)line('#4f342b',i*9,14-i*2,i*9+4,21-i*2,3);
  for(let j=0;j<2;j++){
   let z=37+j*38,k=j===0?62:34,r=j===0?12:7;
   rect('#462527',z,6,1,k-6);oval('#852631',z,k,r,r+4);oval('#df4026',z,k,r-2,r+3);oval('#ff9333',z,k,r*.6,r+3);
   oval('#ffca47',z,k,3,r+3);
   for(let u of [-1,1]){
    rect(ink,z-r*.7,k+u*(r+3)-1,1.4*r,4);rect('#b2793e',z-r*.65,k+u*(r+3),1.3*r,1);
    rect('#af3220',z-r,k+u*(r-4),2*r,1);
   }
   rect('#fbb34a',z-1,k+r+6,3,5);rect('#962323',z-2,k+r+11,5,12);rect('#fb6133',z-1,k+r+11,2,9)
  }
  g.restore()
 }
 // 金漆题字。字模逐字错落，暗描边和高光在像素网格上刻出。
 const face=document.createElement('canvas');face.width=236;face.height=84;
 const t=face.getContext('2d');t.fillStyle='#fff';t.font='900 53px "STKaiti","KaiTi","Noto Serif CJK SC",serif';t.textBaseline='middle';
 [...'投骰问道'].forEach((c,i)=>{t.save();t.translate(7+i*56,[43,40,44,40][i]);t.transform(1,-.055,-.08,1,0,0);t.fillText(c,0,0);t.restore()});
 const data=t.getImageData(0,0,236,84),mark=[];
 face.width=face.height=0;
 for(let i=0;i<data.data.length;i+=4)if(data.data[i+3]>78)mark.push([130+(i/4)%236,28+floor(i/944)]);
 for(let [w,dy,col] of [[3,3,'#071420'],[2,1,'#081623'],[1,3,'#9a4825'],[1,1,'#592f21'],[0,-1,'#fff4b6']]){
  for(const [x,y] of mark)rect(col,x-w,y-w+dy,w*2+1,w*2+1)
 }
 for(const [x,y] of mark)rect(y<61?'#fff6c7':y<74?'#ffe39a':y<85?'#ffc265':'#ed9239',x,y);
 for(let [x,y] of [[144,54],[214,85],[302,55],[338,91]])glow(x,y,14,'#ffe082',.24);
 g=target;
 if(!coverWired){
  coverWired=true;
  pixelText($('subtitle').firstChild,38,'#ffdf9a',6);pixelText($('start').firstChild,40,'#3f2419',3);
  ELEMENTS.forEach((el,i)=>{const img=spriteImage(ART.dices[el+'-'+[5,3,1,4,2][i]]);img.alt='';img.style.animationDelay=-i*.67+'s';$('elements').append(img)});
  $('start').onclick=()=>{unlockSound();tick(2,true);newRun()};$('how').onclick=()=>details('rules');
  if($('inspectBtn'))$('inspectBtn').onclick=()=>{unlockSound();tick(2,true);openInspector()}
 }
}
function initCover(){buildCoverPlate()}
function releaseCoverGpu(){
 const n=$('night');if(n){n.width=0;n.height=0}
 titlePlate.width=0;titlePlate.height=0;
}
function showCover(){
 if(typeof closeInspector==='function')closeInspector(true);
 if(titlePlate.width!==496||$('night').width!==992)buildCoverPlate();
 run=freshRun();resetLevel(0);$('cover').hidden=false;dismiss();$('board').inert=true;
 $('toast').hidden=true;if(typeof syncSceneMusic==='function')syncSceneMusic()
}
function paintCover(now){
 if(titlePlate.width!==496||$('night').width!==992)buildCoverPlate();
 const t=reducedMotion()?0:now/1000;
 g=titleCtx;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;g.drawImage(titlePlate,0,0);
 for(let x of [37,459])glow(x,62,34+2*sin(t*4),'#ff7328',.5);
 oval('#081422cc',88,222,58,6);oval('#081422cc',413,223,57,6);
 glow(83,168,84,'#36c9e9',.22);glow(407,152,82,'#ff431c',.26);
 playRig('tao',t,88,222,0,0,1.89);playRig('demon',t,412,220,0,0,1.84);
 for(let i=0;i<118;i++){
  const x=(i*139+sin(t+i)*4+t*9)%496,y=258-((t*(8+i%7)+i*71.42)%166);
  if(y<139&&abs(x-248)<124)continue;
  const c=i%4?'#ffba57':'#fa5530';rect(c,x,y,i%3?1:2,1);if(i%3===1)glow(x,y,6,c,.5)
 }
 for(let i=0;i<6;i++){
  const x=[155,211,262,334,189,280][i],y=[55,87,62,89,49,92][i],q=max(0,sin(t*2+i*7)-.83)*26;
  if(q>0){line('#fffad3',x-q,y,x+q,y);line('#fffcec',x,y-q,x,y+q);glow(x,y,11,'#fff0ad',q/7)}
 }
 g=ctx
}
