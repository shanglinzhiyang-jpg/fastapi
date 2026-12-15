// 方法ごと・組の型ごとの E・HARD・HH・全部（使い方: node famtab.js <dir> [方法の正規表現]）
const fs=require('fs');const d=process.argv[2],re=new RegExp(process.argv[3]||'.');const T={},M=new Set();
const cls=s=>{const cs=s.conditions||[];const H=cs.filter(c=>c.tier==='HARD'),HH=cs.filter(c=>c.tier==='HARD'||c.tier==='HIGH');return {h:H.every(c=>c.status==='met')?1:0,hh:HH.every(c=>c.status==='met')?1:0,a:cs.every(c=>c.status==='met')?1:0};};
for(const f of fs.readdirSync(d)){const m=f.match(/^([A-Z0-9]+)_(.+)__([A-Za-z0-9\-]+)\.json$/);if(!m||!re.test(m[3]))continue;let j;try{j=JSON.parse(fs.readFileSync(d+'/'+f))}catch(e){continue}const s=j.start||{};const k=m[1];M.add(m[3]);T[k]=T[k]||{};const c=cls(s);const E=typeof j.E==='number'?j.E:(j.E&&j.E.total);const o=T[k][m[3]]||(T[k][m[3]]={n:0,E:0,h:0,hh:0,a:0});o.n++;o.E+=E;o.h+=c.h;o.hh+=c.hh;o.a+=c.a;}
const ms=[...M].sort();const tot={};console.log('fam'.padEnd(6),ms.map(m=>m.padStart(16)).join(''));
for(const k of Object.keys(T).sort()){console.log(k.padEnd(6),ms.map(m=>{const o=T[k][m];if(!o)return '-'.padStart(16);const t=tot[m]||(tot[m]={n:0,E:0,h:0,hh:0,a:0});for(const x in o)t[x]+=o[x];return `${o.E}/${o.h}.${o.hh}.${o.a}(${o.n})`.padStart(16);}).join(''));}
console.log('TOTAL'.padEnd(6),ms.map(m=>{const o=tot[m];return o?`${o.E}/${o.h}.${o.hh}.${o.a}(${o.n})`.padStart(16):'-'.padStart(16)}).join(''));process.exit(0);
