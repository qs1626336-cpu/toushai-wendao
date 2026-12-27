// 音频内嵌于单文件。第一次用户手势解锁，曲目只解码、循环一次。
const clips=/*@CLIPS*/null,decoded={};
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
   // 2.6 秒无缝超柔棕噪声（方案 E 火舌呼吸暖焰底噪）+ 80ms 细微炭火火星瞬态
   const sr=a.sampleRate,fLen=Math.floor(sr*2.6);
   fireNoiseBuffer=a.createBuffer(1,fLen,sr);
   const fx=fireNoiseBuffer.getChannelData(0);let last=0;
   for(let i=0;i<fLen;i++){last=(last+.028*(Math.random()*2-1))/1.028;fx[i]=Math.max(-1,Math.min(1,last*3.8))}
   const fade=Math.floor(sr*.06);for(let i=0;i<fade;i++){const k=i/fade;fx[fLen-fade+i]=fx[fLen-fade+i]*(1-k)+fx[i]*k}
   emberNoiseBuffer=a.createBuffer(1,Math.floor(sr*.08),sr);
   const ex=emberNoiseBuffer.getChannelData(0);for(let i=0;i<ex.length;i++)ex[i]=(Math.random()*2-1)*Math.exp(-i/(sr*.008));
   if(typeof initSceneMusicAudio==='function')initSceneMusicAudio();
   for(const id of ['charm','spellSound','freeze','mountain']){
    const bytes=Uint8Array.from(atob(clips[id]),c=>c.charCodeAt(0));
    a.decodeAudioData(bytes.buffer,buffer=>{
     decoded[id]=buffer;
     if(id==='mountain'){
      const src=a.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(mountainGain);src.start()
     }
    },()=>console.warn('未能解码',id))
   }
   mix()
  }
  if(audioBus.state==='suspended')audioBus.resume().then(()=>{if(typeof syncSceneMusicPlayback==='function')syncSceneMusicPlayback()}).catch(()=>{});
  else if(typeof syncSceneMusicPlayback==='function')syncSceneMusicPlayback()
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
mix()
