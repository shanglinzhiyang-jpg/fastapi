// けがの調べの集計：自分の試合 1 つごとの inj の減り方、休んだ試合の数と、見こみ（版 2：floor((inj-1)/8)・日程：ceil(inj/減り方)）の比べ
const fs = require('fs'); const out = {};
for (const f of process.argv.slice(2)) { const D = JSON.parse(fs.readFileSync(f, 'utf8')), s = D.steps, my = D.my; const dec = {}, decMy = {}; let pairs = 0;
  for (let k = 0; k + 1 < s.length; k++) { const a = s[k], b = s[k + 1], dr = b.done - a.done, dd = b.day - a.day;
    for (const [id, v] of Object.entries(a.inj)) { if (!(v[0] > 0)) continue; const w = b.inj[id]; if (!w) continue; const d = v[0] - w[0]; if (w[0] === 0 && d < 3) continue; /* 0 で止まったものは減り方に数えない */ const key = `dr${dr}`; (dec[key] || (dec[key] = {}))[d] = ((dec[key] || {})[d] || 0) + 1; if (v[1] === my) { (decMy[key] || (decMy[key] = {}))[d] = ((decMy[key] || {})[d] || 0) + 1; } pairs++; } }
  /* 自分の球団の一軍の打者：けがを見つけた時点の inj と、その後に出なかった自分の試合の数（打席 G が増えるまで。期間の終わりまで出なければ打ち切り） */
  const miss = []; const seen = new Set();
  for (let k = 0; k < s.length; k++) for (const [id, v] of Object.entries(s[k].inj)) { if (seen.has(id) || !(v[0] > 0) || v[1] !== my) continue; seen.add(id); const g0 = v[2], p0 = v[3]; let m = 0, back = false;
    for (let j = k + 1; j < s.length; j++) { const w = s[j].inj[id]; const g = w ? w[2] : null, pg = w ? w[3] : null; if (w && (g > g0 || pg > p0)) { back = true; break; } m++; if (!w) { /* 記録から消えた＝ inj 0 のまま前にも 0。出たかどうか分からない */ break; } }
    const inj = v[0]; miss.push({ id, k, inj, isP: v[5], missed: m, back, v2: inj > 0 ? Math.floor((inj - 1) / 8) : 0, sch: Math.ceil(inj / 2) }); }
  out[D.save] = { my, pairs, dec, decMy, miss }; }
console.log(JSON.stringify(out, null, 0)); process.exit(0);
