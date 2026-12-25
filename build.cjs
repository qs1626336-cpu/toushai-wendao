'use strict';
// 在接力包根目录执行 node build.cjs。只用 Node 内置库，永不覆盖 v09 试玩文件。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
function embed(name){
 const bytes=fs.readFileSync(path.join(__dirname,'src/assets',name+'.png'));
 if(bytes.readUInt32BE(0)!==0x89504e47)throw Error(name+' 需要 PNG 文件');
 return 'data:image/png;base64,'+bytes.toString('base64')
}
const files=JSON.parse(read('src/art.json'));
const art=JSON.parse(JSON.stringify(files),(k,v)=>typeof v==='string'?embed(v):v);
const audio=Object.fromEntries(['mountain','spellSound','freeze','charm'].map(id=>[id,fs.readFileSync(path.join(__dirname,'src/audio/'+id+'.mp3')).toString('base64')]));
const script=read('src/game.js')
 .replace('/*@RULES*/',()=>read('src/rules.js'))
 .replace('/*@ITEMS*/',()=>read('src/items.js'))
 .replace('/*@WINDOWS*/',()=>read('src/windows.js'))
 .replace('/*@AUDIO*/',()=>read('src/mixer.js').replace('/*@CLIPS*/null',()=>JSON.stringify(audio)))
 .replace('/*@FX*/',()=>read('src/cover.js')+'\n'+read('src/combat.js'))
 .replace('/*@ART*/null',()=>JSON.stringify(art));
new Function(script); // 仅做语法检查
const html=read('src/index.template.html')
 .replace(/\{\{png:([^}]+)\}\}/g,(_,p)=>embed(p))
 .replace('/*@CSS*/',()=>read('src/style.css')+'\n'+read('src/expansion.css')+'\n'+read('src/fx.css'))
 .replace('/*@GAME*/',()=>script);
assert.ok(html.includes('const ART={"tao":')&&html.includes('window.TouShaiDemo')&&!html.includes('/*@CSS*/'),'请核对模板和内嵌素材标记');
if(process.argv.includes('--check')){
 assert.deepEqual(Buffer.from(html).equals(fs.readFileSync(path.join(__dirname,'投骰问道_山门夜战_v09.html'))),true,'与原版存在差异。已修改源码时这是正常情况。');
 console.log('v09 OK · 与原版逐字节一致');
}else{
 fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
 fs.writeFileSync(path.join(__dirname,'dist/game.html'),html);
 console.log('已生成 dist/game.html');
}
