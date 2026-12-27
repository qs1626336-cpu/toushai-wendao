// 八大秘境古风背景音乐引擎（0 忘川渡口与封面沿用 mountain.mp3，1–7 境实时合成专属古风五声编曲，零素材膨胀）
let activeSceneMusic=-1,synthMusicGain=null,synthIn=null,sceneMusicTimer=null,sceneMusicStep=0,sceneMusicNext=0;
const mHz=m=>440*Math.pow(2,(m-69)/12);

const SCENE_TRACKS={
 // 1 百鬼夜市：D羽调俏皮诡市 · 琵琶弹拨 + 梆子轻拍 + 鬼魅短笛
 1:{bpm:114,
  mel:[74,0,77,79,81,0,79,77,74,72,74,77,79,0,74,0,81,0,84,81,79,77,74,72,74,77,75,74,72,0,74,0],
  bass:[50,0,0,0,57,0,0,0,53,0,0,0,55,0,57,0,50,0,0,0,57,0,0,0,55,0,53,0,50,0,57,0],
  arp:[62,65,69,65,62,67,69,67],
  lead:'pluck',bright:4.1,drumPat:[1,0,0,0,0,0,1,0,1,0,0,1,0,0,0,0],woodPat:[0,0,1,0,2,0,0,1,0,0,1,0,2,0,1,0],
  bellNote:86,bellStep:0,pad:[50,57]
 },
 // 2 悬棺绝壁：E暗羽空谷 · 幽冷古琴散音 + 崖风低鸣 + 铜风铃
 2:{bpm:74,
  mel:[64,0,0,67,69,0,0,0,71,0,69,67,64,0,0,0,72,0,71,0,69,0,65,64,62,0,64,0,59,0,0,0],
  bass:[40,0,0,0,0,0,0,0,47,0,0,0,0,0,0,0,45,0,0,0,0,0,0,0,43,0,0,0,40,0,0,0],
  arp:[52,0,59,0,55,0,64,0],
  lead:'guqin',bright:2.3,drumPat:[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],woodPat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  bellNote:88,bellStep:8,bellAlt:83,pad:[40,47]
 },
 // 3 无面神庙：C羽古刹梵音 · 颂钵长鸣 + 木鱼叩击 + 庄严梵管
 3:{bpm:72,
  mel:[60,0,0,62,65,0,0,67,65,0,62,0,60,0,0,0,67,0,0,69,67,0,65,62,60,0,57,0,60,0,0,0],
  bass:[48,0,0,0,0,0,0,0,43,0,0,0,0,0,0,0,45,0,0,0,0,0,0,0,43,0,0,0,48,0,0,0],
  arp:[0,0,60,0,0,0,67,0],
  lead:'bow',bright:2.1,vibRate:4.2,vibDepth:4,
  drumPat:[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],woodPat:[1,0,1,0,1,0,2,1,1,0,1,0,1,0,2,0],
  bellNote:72,bellStep:0,bellAlt:67,pad:[48,55]
 },
 // 4 红月荒村：A诡异喜丧调 · 颤音二胡 + 迎亲闷鼓与梆子
 4:{bpm:88,
  mel:[69,0,72,74,75,74,72,0,76,0,74,72,69,0,0,0,72,0,74,76,79,76,75,74,72,74,72,69,64,0,69,0],
  bass:[45,0,0,0,52,0,0,0,50,0,0,0,52,0,0,0,45,0,0,0,52,0,0,0,50,0,48,0,45,0,52,0],
  arp:[57,0,64,0,60,0,64,0],
  lead:'erhu',bright:3.0,vibRate:5.8,vibDepth:9,
  drumPat:[1,0,0,0,0,1,0,0,1,0,0,0,0,0,1,0],woodPat:[0,0,2,0,0,0,2,0,0,0,2,0,0,0,2,1],
  bellNote:81,bellStep:16,pad:[45,52]
 },
 // 5 倒悬天宫：G宫云海仙阙 · 古筝流瀑琶音 + 青玉编钟 + 清越洞箫
 5:{bpm:92,
  mel:[79,0,81,83,86,0,83,81,79,0,76,79,81,0,0,0,86,0,88,86,83,81,79,76,74,76,79,81,79,0,0,0],
  bass:[55,0,0,0,62,0,0,0,59,0,0,0,62,0,0,0,52,0,0,0,59,0,0,0,57,0,62,0,55,0,0,0],
  arp:[67,69,71,74,76,74,71,69],
  lead:'xiao',bright:4.6,vibRate:4.8,vibDepth:5,
  drumPat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],woodPat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  bellNote:91,bellStep:0,bellAlt:86,pad:[55,62]
 },
 // 6 星陨剑墟（含无尽）：D羽悲壮剑魂 · 铿锵古琴扫弦 + 苍凉长笛 + 沉稳战鼓
 6:{bpm:102,
  mel:[74,0,74,77,81,0,79,77,74,0,72,74,77,0,0,0,81,0,84,81,79,77,74,72,69,72,74,77,74,0,0,0],
  bass:[50,0,50,0,57,0,57,0,53,0,53,0,55,0,57,0,50,0,50,0,55,0,55,0,53,0,52,0,50,0,57,0],
  arp:[62,69,65,69,62,67,69,65],
  lead:'xiao',bright:3.8,vibRate:5.0,vibDepth:6,
  drumPat:[1,0,0,0,0,0,1,0,1,0,0,0,0,1,0,0],woodPat:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
  bellNote:86,bellStep:0,bellAlt:81,pad:[50,57]
 },
 // 7 幽冥鬼殿：E暗羽终章决战 · 疾速琵琶轮指 + 雷霆战鼓 + 幽冥铜锣
 7:{bpm:122,
  mel:[76,76,79,76,83,0,82,83,86,83,79,76,74,76,79,0,83,83,86,83,88,0,86,83,82,79,76,74,76,0,71,0],
  bass:[40,40,47,40,43,43,47,43,45,45,47,45,43,42,40,47,40,40,47,40,45,45,48,45,46,45,43,42,40,0,47,0],
  arp:[64,67,71,67,64,70,71,67],
  lead:'pipa',bright:5.0,
  drumPat:[1,0,1,0,0,1,1,0,1,0,1,0,1,0,1,1],woodPat:[0,0,0,0,2,0,0,0,0,0,0,0,2,0,1,0],
  bellNote:52,bellStep:0,bellAlt:76,pad:[40,47]
 }
};

function initSceneMusicAudio(){
 if(!audioBus||synthMusicGain)return;
 const a=audioBus;
 synthMusicGain=a.createGain();
 synthMusicGain.gain.value=activeSceneMusic>0?.86:0;
 synthMusicGain.connect(duckBus);
 // 温润古风空间混响（微低通 + 0.27s 山谷回声）
 const lpf=a.createBiquadFilter();lpf.type='lowpass';lpf.frequency.value=3900;lpf.Q.value=.6;
 const dly=a.createDelay(1);dly.delayTime.value=.27;
 const fb=a.createGain();fb.gain.value=.25;
 const wet=a.createGain();wet.gain.value=.24;
 synthIn=a.createGain();synthIn.gain.value=1;
 synthIn.connect(lpf);lpf.connect(synthMusicGain);
 lpf.connect(dly);dly.connect(fb);fb.connect(dly);dly.connect(wet);wet.connect(synthMusicGain);
 syncSceneMusicPlayback();
}

function smPluck(t,freq,dur,vol,bright=3.4){
 const a=audioBus;if(!a||!synthIn)return;
 const o1=a.createOscillator(),o2=a.createOscillator(),flt=a.createBiquadFilter(),g=a.createGain();
 o1.type='triangle';o1.frequency.setValueAtTime(freq,t);
 o2.type='sawtooth';o2.frequency.setValueAtTime(freq*2,t);
 const g2=a.createGain();g2.gain.value=.16;
 flt.type='lowpass';flt.frequency.setValueAtTime(Math.min(5200,freq*bright),t);
 flt.frequency.exponentialRampToValueAtTime(Math.max(260,freq*1.35),t+dur*.75);flt.Q.value=1.2;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o1.connect(flt);o2.connect(g2);g2.connect(flt);flt.connect(g);g.connect(synthIn);
 o1.start(t);o2.start(t);o1.stop(t+dur+.04);o2.stop(t+dur+.04);
}
function smBow(t,freq,dur,vol,vibRate=5,vibDepth=5,erhu=false){
 const a=audioBus;if(!a||!synthIn)return;
 const o=a.createOscillator(),lfo=a.createOscillator(),lg=a.createGain(),flt=a.createBiquadFilter(),g=a.createGain();
 o.type=erhu?'sawtooth':'triangle';o.frequency.setValueAtTime(freq*(erhu?.985:1),t);
 if(erhu)o.frequency.exponentialRampToValueAtTime(freq,t+Math.min(.11,dur*.3));
 lfo.frequency.value=vibRate;lg.gain.value=vibDepth;
 lfo.connect(lg);lg.connect(o.frequency);
 flt.type=erhu?'bandpass':'lowpass';flt.frequency.value=erhu?freq*2.2:Math.min(3000,freq*2.8);flt.Q.value=erhu?1.8:.9;
 const atk=Math.min(.14,dur*.32);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+atk);
 g.gain.setValueAtTime(vol*.88,t+dur*.74);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(flt);flt.connect(g);g.connect(synthIn);
 o.start(t);lfo.start(t);o.stop(t+dur+.05);lfo.stop(t+dur+.05);
}
function smBell(t,freq,dur,vol,ratio=2.01){
 const a=audioBus;if(!a||!synthIn)return;
 const o1=a.createOscillator(),o2=a.createOscillator(),g1=a.createGain(),g2=a.createGain();
 o1.type='sine';o1.frequency.setValueAtTime(freq,t);
 o2.type='sine';o2.frequency.setValueAtTime(freq*ratio,t);
 g1.gain.setValueAtTime(.0001,t);g1.gain.linearRampToValueAtTime(vol,t+.008);g1.gain.exponentialRampToValueAtTime(.0001,t+dur);
 g2.gain.setValueAtTime(.0001,t);g2.gain.linearRampToValueAtTime(vol*.38,t+.005);g2.gain.exponentialRampToValueAtTime(.0001,t+dur*.52);
 o1.connect(g1);g1.connect(synthIn);o2.connect(g2);g2.connect(synthIn);
 o1.start(t);o2.start(t);o1.stop(t+dur+.04);o2.stop(t+dur+.04);
}
function smDrum(t,f0,f1,dur,vol){
 const a=audioBus;if(!a||!synthIn)return;
 const o=a.createOscillator(),g=a.createGain();
 o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g);g.connect(synthIn);o.start(t);o.stop(t+dur+.03);
 if(noiseBuffer){
  const n=a.createBufferSource();n.buffer=noiseBuffer;
  const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=320;f.Q.value=1.4;
  const ng=a.createGain();ng.gain.setValueAtTime(vol*.28,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.06);
  n.connect(f);f.connect(ng);ng.connect(synthIn);n.start(t);n.stop(t+.07);
 }
}
function smWood(t,freq,vol){
 const a=audioBus;if(!a||!synthIn)return;
 const o=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();
 o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.88,t+.048);
 f.type='bandpass';f.frequency.value=freq;f.Q.value=7;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.058);
 o.connect(f);f.connect(g);g.connect(synthIn);o.start(t);o.stop(t+.068);
}
function smPad(t,freq,dur,vol){
 const a=audioBus;if(!a||!synthIn)return;
 const o=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();
 o.type='triangle';o.frequency.setValueAtTime(freq,t);
 f.type='lowpass';f.frequency.value=freq*2.1;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*.35);
 g.gain.linearRampToValueAtTime(.0001,t+dur);
 o.connect(f);f.connect(g);g.connect(synthIn);o.start(t);o.stop(t+dur+.05);
}

function scheduleSceneStep(id,step,t){
 const tr=SCENE_TRACKS[id];if(!tr)return;
 const stepDur=30/tr.bpm,i32=step%32,i16=step%16,i8=step%8;
 // 1. 主旋律（计算延音长度：直到下一个音符）
 const mn=tr.mel[i32];
 if(mn){
  let hold=1;for(let k=1;k<8&&!tr.mel[(i32+k)%32];k++)hold++;
  const dur=Math.max(stepDur*1.2,hold*stepDur*.95);
  const hz=mHz(mn);
  if(tr.lead==='pluck')smPluck(t,hz,Math.min(1.1,dur*1.2),.15,tr.bright);
  else if(tr.lead==='pipa'){
   smPluck(t,hz,Math.min(.75,dur*1.1),.16,tr.bright);
   if(hold>=2)smPluck(t+stepDur*.5,hz,.28,.09,tr.bright);
  }else if(tr.lead==='guqin')smPluck(t,hz,Math.min(2.4,dur*1.45),.17,tr.bright);
  else if(tr.lead==='erhu')smBow(t,hz,dur*1.04,.11,tr.vibRate,tr.vibDepth,true);
  else if(tr.lead==='xiao')smBow(t,hz,dur*1.05,.10,tr.vibRate,tr.vibDepth,false);
  else smBow(t,hz,dur*1.08,.11,tr.vibRate||4,tr.vibDepth||4,false);
 }
 // 2. 低音伴奏
 const bn=tr.bass[i32];
 if(bn)smPluck(t,mHz(bn),stepDur*(id===7?1.8:3.6),id===7?.14:.12,1.9);
 // 3. 古筝/琵琶分解织体
 const an=tr.arp[i8];
 if(an&&(id!==2||step%2===0))smPluck(t,mHz(an),stepDur*(id===5?2.8:1.9),id===5?.095:.062,id===5?4.6:3.0);
 // 4. 战鼓/闷鼓
 if(tr.drumPat[i16]){
  const heavy=i16===0||i16===8;
  smDrum(t,heavy?118:96,heavy?42:48,heavy?.28:.19,id===7?(heavy?.24:.16):(heavy?.18:.12));
 }
 // 5. 木鱼/梆子
 const wp=tr.woodPat[i16];
 if(wp){
  const f=id===3?(wp===2?640:510):(wp===2?1180:890);
  smWood(t,f,id===3?.095:.075);
 }
 // 6. 编钟/颂钵/风铃/青铜大锣
 if(i32===tr.bellStep){
  const ratio=id===2?2.76:id===7?2.75:id===6?2.42:2.01;
  smBell(t,mHz(tr.bellNote),id===3||id===2?3.4:2.2,id===7?.14:.085,ratio);
 }else if(tr.bellAlt&&i32===(tr.bellStep+16)%32){
  smBell(t,mHz(tr.bellAlt),2.1,.065,id===2?2.76:2.01);
 }
 // 7. 氛围长音垫底（每 16 步轻呼吸一次）
 if(i16===0&&tr.pad){
  const pDur=stepDur*16;
  for(const pn of tr.pad)smPad(t,mHz(pn),pDur,id===3||id===2?.055:.036);
 }
}

function stopSceneSynth(){
 if(sceneMusicTimer){clearInterval(sceneMusicTimer);sceneMusicTimer=null}
}
function syncSceneMusicPlayback(){
 if(!audioBus)return;
 const a=audioBus,t=a.currentTime,useSynth=activeSceneMusic>0;
 if(typeof mountainGain!=='undefined'&&mountainGain){
  mountainGain.gain.cancelScheduledValues(t);
  mountainGain.gain.setTargetAtTime(useSynth?0:1,t,.22);
 }
 if(synthMusicGain){
  synthMusicGain.gain.cancelScheduledValues(t);
  synthMusicGain.gain.setTargetAtTime(useSynth?.88:0,t,.22);
 }
 if(useSynth&&musicOn&&!document.hidden&&a.state==='running'){
  if(!sceneMusicTimer){
   sceneMusicNext=a.currentTime+.06;
   sceneMusicTimer=setInterval(()=>{
    if(!audioBus||!musicOn||document.hidden||activeSceneMusic<=0||audioBus.state!=='running'){stopSceneSynth();return}
    const tr=SCENE_TRACKS[activeSceneMusic];if(!tr){stopSceneSynth();return}
    const stepDur=30/tr.bpm,horizon=audioBus.currentTime+.22;
    if(sceneMusicNext<audioBus.currentTime-.15)sceneMusicNext=audioBus.currentTime+.04;
    while(sceneMusicNext<horizon){
     scheduleSceneStep(activeSceneMusic,sceneMusicStep++,sceneMusicNext);
     sceneMusicNext+=stepDur;
    }
   },90);
  }
 }else{
  stopSceneSynth();
 }
}
function setSceneMusic(sceneId){
 const target=typeof sceneId==='number'?sceneId:-1;
 if(target===activeSceneMusic){syncSceneMusicPlayback();return}
 activeSceneMusic=target;
 sceneMusicStep=0;
 if(audioBus)sceneMusicNext=audioBus.currentTime+.08;
 syncSceneMusicPlayback();
}
function syncSceneMusic(){
 if(!$('cover')?.hidden){setSceneMusic(-1);return}
 if(typeof inspectState!=='undefined'&&inspectState){setSceneMusic(inspectState.sceneId);return}
 if(typeof s!=='undefined'&&s){setSceneMusic(stageAt(s.index).sceneId);return}
 setSceneMusic(0);
}
window.sceneMusicInfo=()=>({scene:activeSceneMusic,playing:!!sceneMusicTimer});

// 持续火焰燃烧循环与起火瞬态音效（随火势强弱平滑呼应，静音/切后台/清火立即收声）
let fireBedSrc=null,fireBedGain=null,fireBedFlt=null,fireCrackleTimer=null,fireTargetHeat=0;
function stopFireLoop(immediate=false){
 fireTargetHeat=0;
 if(fireCrackleTimer){clearInterval(fireCrackleTimer);fireCrackleTimer=null}
 if(fireBedGain&&audioBus){
  const t=audioBus.currentTime;
  fireBedGain.gain.cancelScheduledValues(t);
  fireBedGain.gain.setTargetAtTime(0,t,immediate?.01:.09);
 }
}
function ensureFireBed(){
 if(!audioBus||!fireNoiseBuffer||fireBedSrc)return;
 const a=audioBus;
 fireBedSrc=a.createBufferSource();fireBedSrc.buffer=fireNoiseBuffer;fireBedSrc.loop=true;
 fireBedFlt=a.createBiquadFilter();fireBedFlt.type='bandpass';fireBedFlt.frequency.value=480;fireBedFlt.Q.value=.85;
 const hiFlt=a.createBiquadFilter();hiFlt.type='bandpass';hiFlt.frequency.value=1650;hiFlt.Q.value=1.4;
 const hiGain=a.createGain();hiGain.gain.value=.34;
 fireBedGain=a.createGain();fireBedGain.gain.value=0;
 fireBedSrc.connect(fireBedFlt);fireBedFlt.connect(fireBedGain);
 fireBedSrc.connect(hiFlt);hiFlt.connect(hiGain);hiGain.connect(fireBedGain);
 fireBedGain.connect(fxBus);
 fireBedSrc.start();
}
function syncFireLoop(intensity){
 fireTargetHeat=Math.max(0,Math.min(1,intensity||0));
 if(!audioBus||!soundOn||document.hidden||fireTargetHeat<.08||audioBus.state!=='running'){
  if(fireCrackleTimer){clearInterval(fireCrackleTimer);fireCrackleTimer=null}
  if(fireBedGain&&audioBus){
   const t=audioBus.currentTime;
   fireBedGain.gain.cancelScheduledValues(t);
   fireBedGain.gain.setTargetAtTime(0,t,.08);
  }
  return;
 }
 ensureFireBed();
 if(!fireBedGain)return;
 const t=audioBus.currentTime;
 const targetVol=.048+fireTargetHeat*.115;
 fireBedGain.gain.cancelScheduledValues(t);
 fireBedGain.gain.setTargetAtTime(targetVol,t,.07);
 if(fireBedFlt)fireBedFlt.frequency.setTargetAtTime(380+fireTargetHeat*340,t,.1);
 if(!fireCrackleTimer){
  fireCrackleTimer=setInterval(()=>{
   if(!audioBus||!soundOn||document.hidden||fireTargetHeat<.08||audioBus.state!=='running'){stopFireLoop();return}
   if(Math.random()<.58+fireTargetHeat*.28){
    const freq=2200+Math.random()*2400;
    const vol=(.028+Math.random()*.042)*(.55+fireTargetHeat*.65);
    sound(freq,.018+Math.random()*.016,vol,1.25,0,'noise');
   }
  },110);
 }
}
function syncFireAudioState(){
 if(!soundOn||document.hidden)stopFireLoop(true);
 else if(fireTargetHeat>=.08)syncFireLoop(fireTargetHeat);
}
// 清晰的起火“轰燃”瞬态 + 火星噼啪（初次点亮与火势升档均触发）
function playFlameSfx(lvl=1){
 if(!audioBus||!soundOn||audioBus.state!=='running')return;
 const a=audioBus,t=a.currentTime,buf=fireNoiseBuffer||noiseBuffer;
 // 1. 暖厚点火低频轰鸣
 const sub=a.createOscillator(),sg=a.createGain();
 sub.type='triangle';sub.frequency.setValueAtTime(145+lvl*24,t);sub.frequency.exponentialRampToValueAtTime(58,t+.26+lvl*.04);
 sg.gain.setValueAtTime(.0001,t);sg.gain.linearRampToValueAtTime(.14+lvl*.035,t+.025);sg.gain.exponentialRampToValueAtTime(.0001,t+.28+lvl*.04);
 sub.connect(sg);sg.connect(fxBus);sub.start(t);sub.stop(t+.35+lvl*.04);
 // 2. 火焰腾起扫频风声（明显可闻）
 if(buf){
  const src=a.createBufferSource();src.buffer=buf;
  const flt=a.createBiquadFilter();flt.type='bandpass';
  flt.frequency.setValueAtTime(310+lvl*80,t);
  flt.frequency.exponentialRampToValueAtTime(1080+lvl*280,t+.22);
  flt.frequency.exponentialRampToValueAtTime(540+lvl*90,t+.38+lvl*.05);
  flt.Q.value=1.15;
  const g=a.createGain(),peak=.21+lvl*.05;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+.04);
  g.gain.exponentialRampToValueAtTime(.0001,t+.38+lvl*.06);
  src.connect(flt);flt.connect(g);g.connect(fxBus);src.start(t);src.stop(t+.46+lvl*.06);
 }
 // 3. 清脆爆裂火星声
 const pops=2+Math.min(3,lvl);
 for(let k=0;k<pops;k++){
  const dt=.025+k*.058+Math.random()*.028;
  sound(2150+k*560+Math.random()*420,.026,.065+lvl*.015,1.3,dt,'noise');
 }
}
