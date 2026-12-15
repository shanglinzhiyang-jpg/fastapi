// 1 本の実行の要約：E・達成・試合ごとの試行（使い方: node sumrun.js file...）
const fs=require('fs');
for(const f of process.argv.slice(2)){let j;try{j=JSON.parse(fs.readFileSync(f))}catch(e){console.log(f,'ERR');continue}
const v=j.verify||{};const L=j.ledger||[];const tries=L.map(g=>g.tries!=null?g.tries:(g.t!=null?g.t:'?'));
const la=L.map(g=>g.laGames||g.la||0);
const conds=(v.conditions||v.conds||[]).map(c=>(c.id||c.key)+':'+(c.met?'1':'0')+(c.tier?c.tier[0]:''));
console.log(f.split('/').pop(),'E',JSON.stringify(j.E),'verify',v.pass,'\n tries',tries.join(','),'\n la',la.join(','),'\n',conds.join(' '));}
process.exit(0);
