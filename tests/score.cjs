const fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'dist/game.html','utf8');
const original=Function(html.slice(html.indexOf('const ELEMENTS'),html.indexOf('function resetLevel'))+';return {evaluate,basePool}')();
const independent=Function(fs.readFileSync('tests/oracle.cjs','utf8')+';return {score,POOL}')();
const all=original.basePool();let count=0;
for(let a=0;a<26;a++)for(let b=a+1;b<27;b++)for(let c=b+1;c<28;c++)for(let d=c+1;d<29;d++)for(let e=d+1;e<30;e++){
 const idx=[a,b,c,d,e];let r=original.evaluate(idx.map(i=>all[i])),s=independent.score(idx.map(i=>independent.POOL[i]));
 assert.equal(r.pName,s.points);assert.equal(r.pScore,s.base);assert.equal(r.pMult,s.pMult);
 assert.equal(r.eScore,s.attr);assert.equal(r.eMult,s.eMult);assert.equal(r.pipScore,s.pipScore);
 assert.equal(r.bonus,s.bonus);assert.equal(r.chips,s.chips);assert.equal(r.mult,s.mult);assert.equal(r.total,s.total);count++
}
console.log('verified',count,'hands');


