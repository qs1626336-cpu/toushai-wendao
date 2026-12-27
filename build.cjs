'use strict';
// 在工程根目录执行 node build.cjs。只用 Node 内置库。
// 默认生成离线单文件 dist/game.html；传入 --web 时生成异步加载音频的在线版 index.html。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
function embed(name){
 const pngPath=path.join(__dirname,'src/assets',name+'.png');
 if(fs.existsSync(pngPath)){
  const bytes=fs.readFileSync(pngPath);
  if(bytes.readUInt32BE(0)!==0x89504e47)throw Error(name+' 需要 PNG 文件');
  return 'data:image/png;base64,'+bytes.toString('base64')
 }
 const webpPath=path.join(__dirname,'src/assets',name+'.webp');
 if(fs.existsSync(webpPath)){
  return 'data:image/webp;base64,'+fs.readFileSync(webpPath).toString('base64')
 }
 throw Error('找不到素材文件: '+name);
}
const files=JSON.parse(read('src/art.json'));
const art=JSON.parse(JSON.stringify(files),(k,v)=>typeof v==='string'?embed(v):v);
const audio=Object.fromEntries(['mountain','spellSound','freeze','charm'].map(id=>[id,fs.readFileSync(path.join(__dirname,'src/audio/'+id+'.mp3')).toString('base64')]));
const webMixer=`// 在线版音频异步加载：不阻塞首屏渲染，进入封面后再静默拉取并解码。
const decoded={},audioCache={},started={};
function fetchClip(id){
 if(!audioCache[id]){
  audioCache[id]=fetch('src/audio/'+id+'.mp3').then(r=>{
   if(!r.ok)throw Error(r.status);
   return r.arrayBuffer()
  }).catch(()=>{delete audioCache[id];return null})
 }
 return audioCache[id]
}
let soundOn=true,musicOn=true,audioBus,noiseBuffer,fireNoiseBuffer,emberNoiseBuffer,fxBus,musicBus,duckBus,mountainGain;
function mix(){
 for(const [id,on,kind] of [['sound',soundOn,'音效'],['music',musicOn,'音乐'],['titleMusic',musicOn,'音乐'],['titleFx',soundOn,'音效'],['setMusic',musicOn,'音乐'],['setSound',soundOn,'音效']]){
  const el=$(id);if(!el)continue;
  el.title=(on?'关闭':'打开')+kind;
  el.setAttribute('aria-pressed',String(on));el.setAttribute('aria-label',el.title);
  if(id.startsWith('title')||id.startsWith('set'))el.textContent=kind+'　'+(on?'开':'关')
 }
 if(!audioBus)return;
 fxBus.gain.setTargetAtTime(soundOn?1:0,audioBus.currentTime,.01);
 musicBus.gain.setTargetAtTime(musicOn&&!document.hidden ? .42 : 0,audioBus.currentTime,.08);
 if(typeof syncSceneMusicPlayback==='function')syncSceneMusicPlayback();
 if(typeof syncFireAudioState==='function')syncFireAudioState()
}
function toggleSound(){soundOn=!soundOn;unlockSound();mix();if(soundOn)tick(0)}
function toggleMusic(){musicOn=!musicOn;unlockSound();mix()}
function unlockSound(){
 try{
  if(!audioBus){
   const a=audioBus=new (window.AudioContext||window.webkitAudioContext)();
   fxBus=a.createGain();musicBus=a.createGain();duckBus=a.createGain();mountainGain=a.createGain();
   musicBus.gain.value=0;mountainGain.gain.value=(typeof activeSceneMusic==='number'&&activeSceneMusic>0)?0:1;
   fxBus.connect(a.destination);mountainGain.connect(duckBus);duckBus.connect(musicBus);musicBus.connect(a.destination);
   noiseBuffer=a.createBuffer(1,Math.floor(a.sampleRate*.18),a.sampleRate);
   const x=noiseBuffer.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;
   const sr=a.sampleRate,fLen=Math.floor(sr*2.6);
   fireNoiseBuffer=a.createBuffer(1,fLen,sr);
   const fx=fireNoiseBuffer.getChannelData(0);let last=0;
   for(let i=0;i<fLen;i++){last=(last+.028*(Math.random()*2-1))/1.028;fx[i]=Math.max(-1,Math.min(1,last*3.8))}
   const fade=Math.floor(sr*.06);for(let i=0;i<fade;i++){const k=i/fade;fx[fLen-fade+i]=fx[fLen-fade+i]*(1-k)+fx[i]*k}
   emberNoiseBuffer=a.createBuffer(1,Math.floor(sr*.08),sr);
   const ex=emberNoiseBuffer.getChannelData(0);for(let i=0;i<ex.length;i++)ex[i]=(Math.random()*2-1)*Math.exp(-i/(sr*.008));
   if(typeof initSceneMusicAudio==='function')initSceneMusicAudio();
   mix()
  }
  if(audioBus.state==='suspended')audioBus.resume().then(()=>{if(typeof syncSceneMusicPlayback==='function')syncSceneMusicPlayback()}).catch(()=>{});
  else if(typeof syncSceneMusicPlayback==='function')syncSceneMusicPlayback();
  const a=audioBus;
  for(const id of ['charm','spellSound','freeze','mountain']){
   if(started[id]||decoded[id])continue;
   started[id]=true;
   fetchClip(id).then(buf=>{
    if(!buf){started[id]=false;return}
    a.decodeAudioData(buf.slice(0),buffer=>{
     decoded[id]=buffer;
     if(id==='mountain'){
      const src=a.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(mountainGain);src.start()
     }
    },()=>{started[id]=false;console.warn('未能解码',id)})
   }).catch(()=>{started[id]=false})
  }
 }catch{}
}
function sample(id,level=1,speed=1,dt=0){
 if(!audioBus||!soundOn||!decoded[id])return;
 const a=audioBus,src=a.createBufferSource(),vol=a.createGain();
 src.buffer=decoded[id];src.playbackRate.value=speed;vol.gain.value=level;
 src.connect(vol);vol.connect(fxBus);src.start(a.currentTime+dt)
}
function duck(level,sec){
 if(!duckBus)return;
 const t=audioBus.currentTime,v=duckBus.gain;
 v.cancelScheduledValues(t);v.setTargetAtTime(level,t,.035);v.setTargetAtTime(1,t+sec,.16)
}
window.addEventListener('pointerdown',unlockSound,{passive:true});
window.addEventListener('keydown',unlockSound);
document.addEventListener('visibilitychange',mix);
$('titleFx').onclick=toggleSound;
$('titleMusic').onclick=toggleMusic;
mix();
setTimeout(()=>{for(const id of ['charm','spellSound','freeze','mountain'])fetchClip(id)},250);`;

function compile(web=false){
 let game=read('src/game.js');
 if(web)game=game.replace('initCover();showCover();requestAnimationFrame(paint);','initCover();showCover();document.getElementById(\'bootTip\')?.remove();requestAnimationFrame(paint);');
 const script=game
  .replace('/*@RULES*/',()=>read('src/rules.js'))
  .replace('/*@ITEMS*/',()=>read('src/items.js'))
  .replace('/*@WINDOWS*/',()=>read('src/windows.js'))
  .replace('/*@AUDIO*/',()=>(web?webMixer:read('src/mixer.js').replace('/*@CLIPS*/null',()=>JSON.stringify(audio)))+'\n'+read('src/scene_music.js'))
  .replace('/*@FX*/',()=>read('src/cover.js')+'\n'+read('src/combat.js'))
  .replace('/*@ART*/null',()=>JSON.stringify(art));
 new Function(script); // 仅做语法检查
 let css=read('src/style.css')+'\n'+read('src/expansion.css')+'\n'+read('src/fx.css');
 if(web)css+='\n#bootTip{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#0b1723;color:#ffdf9a;font:700 22px/1.5 SimHei,\'Microsoft YaHei\',sans-serif;letter-spacing:4px}';
 let tmpl=read('src/index.template.html');
 if(web)tmpl=tmpl.replace('<div id="screen"><main id="game"','<div id="screen"><div id="bootTip">山门开启中…</div><main id="game"');
 const html=tmpl
  .replace(/\{\{png:([^}]+)\}\}/g,(_,p)=>embed(p))
  .replace('/*@CSS*/',()=>css)
  .replace('/*@GAME*/',()=>script);
 assert.ok(html.includes('const ART={"tao":')&&html.includes('window.TouShaiDemo')&&!html.includes('/*@CSS*/'),'请核对模板和内嵌素材标记');
 return html;
}

const offlineHtml=compile(false);
if(process.argv.includes('--check')){
 assert.deepEqual(Buffer.from(offlineHtml).equals(fs.readFileSync(path.join(__dirname,'投骰问道_山门夜战_v14.html'))),true,'与发布版存在差异。已修改源码时这是正常情况。');
 console.log('v14 OK · 与离线发布版逐字节一致');
}else{
 fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
 fs.writeFileSync(path.join(__dirname,'dist/game.html'),offlineHtml);
 console.log('已生成 dist/game.html');
 if(process.argv.includes('--release')){
  fs.writeFileSync(path.join(__dirname,'投骰问道_山门夜战_v14.html'),offlineHtml);
  fs.writeFileSync(path.join(__dirname,'index.html'),compile(true));
  console.log('已更新 投骰问道_山门夜战_v14.html 与 index.html（在线异步音频版）');
 }
}
