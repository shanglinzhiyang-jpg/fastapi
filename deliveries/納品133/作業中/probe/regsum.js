// 回帰用の結果の表（使い方: node regsum.js <dir> [<dir2> ...]）。組ごと・方法ごとに 状態・E・HARD/HH/全部・1 試合の最大・先読みの試合/変えた数・作りなおし
const fs=require('fs');const rows=[];
for(const d of process.argv.slice(2))for(const f of fs.readdirSync(d)){const m=f.match(/^(.+)__([A-Za-z0-9\-]+)\.json$/);if(!m)continue;let j;try{j=JSON.parse(fs.readFileSync(d+'/'+f))}catch(e){continue}const s=j.start||{};const cs=s.conditions||[];
const ok=t=>cs.filter(c=>t.includes(c.tier)).every(c=>c.status==='met')?1:0;const tr=(j.ledger||[]).map(g=>g.tried||0);const la=s.lookahead||{};
rows.push({set:m[1],m:m[2],st:s.status,E:typeof j.E==='number'?j.E:(j.E&&j.E.total),h:ok(['HARD']),hh:ok(['HARD','HIGH']),a:ok(['HARD','HIGH','NORMAL','SOFT']),mx:Math.max(0,...tr),la:`${la.games||0}/${la.changed||0}`,rb:s.rebuilds,ver:j.verify&&j.verify.ok,miss:cs.filter(c=>c.status!=='met').map(c=>c.id+c.tier[0]).join(',')});}
rows.sort((a,b)=>a.set<b.set?-1:a.set>b.set?1:a.m<b.m?-1:1);
console.log('set'.padEnd(10),'m'.padEnd(8),'status'.padEnd(9),'E'.padStart(6),'H.HH.A','max'.padStart(5),'la'.padStart(8),'rb'.padStart(3),'ver','miss');
for(const r of rows)console.log(r.set.padEnd(10),r.m.padEnd(8),String(r.st).padEnd(9),String(r.E).padStart(6),`${r.h}.${r.hh}.${r.a}`.padEnd(6),String(r.mx).padStart(5),r.la.padStart(8),String(r.rb).padStart(3),String(r.ver).padEnd(4),r.miss);
process.exit(0);
