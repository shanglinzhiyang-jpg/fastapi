// 試合ごとの比べ（使い方: node pergame.js a.json b.json ...）。tried・結果・モード・止めた理由・defer の理由・先読み
const fs=require('fs');const R=process.argv.slice(2).map(f=>({f:f.split('/').pop().replace(/.*__/,'').replace('.json',''),j:JSON.parse(fs.readFileSync(f))}));
for(const r of R){const s=r.j.start||{};console.log(r.f,'status',s.status,'E',JSON.stringify(r.j.E),'tries',s.tries,'rebuilds',s.rebuilds,'la',JSON.stringify(s.lookahead||{}).slice(0,120));}
const n=Math.max(...R.map(r=>(r.j.ledger||[]).length));
for(let i=0;i<n;i++){const row=R.map(r=>{const g=(r.j.ledger||[])[i];if(!g)return '-';const a=g.asc||{};const la=g.la&&typeof g.la==='object'?`LA${g.la.games}${g.la.changed?'*':''}`:'';return `${String(g.tried).padStart(4)} ${g.res}${g.rs}-${g.ra} ${(a.m||'').slice(0,4)} ${(g.how||'')}${a.cw?'/'+a.cw:''}${a.dfr&&a.dfr.length?'['+a.dfr.join(',')+']':''} ${la}`;});console.log(String(i+1).padStart(2),row.join(' | '));}
process.exit(0);
