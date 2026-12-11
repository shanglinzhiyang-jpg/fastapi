// CPU プロファイル2つの、関数ごとの自分の時間（self）を比べる。node profdiff.js <old.cpuprofile> <new.cpuprofile>
const fs = require('fs'); const load = f => { const p = JSON.parse(fs.readFileSync(f, 'utf8')); const self = new Map(); const byId = new Map(p.nodes.map(n => [n.id, n]));
  const dt = p.timeDeltas; const cnt = new Map(); for (let i = 0; i < p.samples.length; i++) { const id = p.samples[i]; cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)); }
  let tot = 0; for (const [id, us] of cnt) { const n = byId.get(id); const cf = n.callFrame; const k = (cf.functionName || '(anon)') + ' ' + (cf.url || '').split('/').pop() + ':' + cf.lineNumber; self.set(k, (self.get(k) || 0) + us); tot += us; } return { self, tot }; };
const A = load(process.argv[2]), B = load(process.argv[3]); const keys = new Set([...A.self.keys(), ...B.self.keys()]);
const rows = [...keys].map(k => ({ k, a: (A.self.get(k) || 0) / 1000, b: (B.self.get(k) || 0) / 1000 })).map(r => ({ ...r, d: r.b - r.a }));
console.log('total ms', (A.tot / 1000).toFixed(0), (B.tot / 1000).toFixed(0));
console.log('--- 新しい方で増えた上位'); rows.sort((x, y) => y.d - x.d).slice(0, 25).forEach(r => console.log(r.d.toFixed(0).padStart(7), r.a.toFixed(0).padStart(7), r.b.toFixed(0).padStart(7), r.k.slice(0, 110)));
console.log('--- 新しい方で減った上位'); rows.sort((x, y) => x.d - y.d).slice(0, 12).forEach(r => console.log(r.d.toFixed(0).padStart(7), r.a.toFixed(0).padStart(7), r.b.toFixed(0).padStart(7), r.k.slice(0, 110)));
console.log('--- 新しい方の上位（self）'); rows.sort((x, y) => y.b - x.b).slice(0, 15).forEach(r => console.log(r.d.toFixed(0).padStart(7), r.a.toFixed(0).padStart(7), r.b.toFixed(0).padStart(7), r.k.slice(0, 110)));
process.exit(0);
