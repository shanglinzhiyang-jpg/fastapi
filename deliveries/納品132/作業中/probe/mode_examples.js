// 納品132：モードの具体例を、流した結果の記録（ledger[].asc）から取り出す（作らない・書きかえない）。
// 使い方: node mode_examples.js <out.json> <dir>:<variant> [<dir>:<variant> ...]
const fs=require('fs'),path=require('path');const [OUT,...SRC]=process.argv.slice(2);const res={};
for(const sv of SRC){const [dir,v]=sv.split(':');const cnt={},ex={},risk={},rex={};let files=0;
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('__'+v+'.json')).sort()){let r;try{r=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));}catch(e){continue;}files++;const set=f.split('__')[0];
  for(const g of r.ledger||[]){const a=g.asc;if(!a)continue;cnt[a.m]=(cnt[a.m]||0)+1;for(const x of a.risk||[]){const l=x.split(':')[1][0];risk[l]=(risk[l]||0)+1;if((l==='C'||l==='I')&&!rex[l])rex[l]={set,g:g.g,date:g.date,how:g.how,tried:g.tried,res:g.res,asc:a};}
   const k=a.m+'|'+(a.why||'').replace(/\d+/g,'').split(':')[0];if(!ex[k])ex[k]={set,g:g.g,date:g.date,how:g.how,tried:g.tried,res:g.res,asc:a};}}
 res[sv]={files,modeGames:cnt,riskLetters:risk,examples:ex,riskExamples:rex};}
fs.writeFileSync(OUT,JSON.stringify(res,null,1));for(const [k,v] of Object.entries(res)){console.log(k,'files',v.files,JSON.stringify(v.modeGames),'risk',JSON.stringify(v.riskLetters));for(const [m,e] of Object.entries(v.examples))console.log('  ',m.padEnd(28),e.set,'g'+e.g,e.how,'tried',e.tried,'why',e.asc.why,'la',e.asc.la,'cw',e.asc.cw,e.asc.dfr?'dfr '+e.asc.dfr:'',e.asc.iw?'iw '+JSON.stringify(e.asc.iw):'');for(const [l,e] of Object.entries(v.riskExamples))console.log('   risk',l,e.set,'g'+e.g,e.how,'tried',e.tried,'mode',e.asc.m,JSON.stringify(e.asc.risk));}
process.exit(0);
