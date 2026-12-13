// 納品131 CMC-18：けがで休む試合の数の見こみの誤差（版 2 の floor((inj−1)/8) と、版 3 の「これからの ceil(inj/2) 節の中の自分の試合の数」）
// 使い方: node inj_mae.js <inj.js の出力...>
// 本当の休んだ試合＝けがを見つけた（前の試合のあとは inj 0、この試合のあとは inj>0）自分の球団の選手について、そのあとの自分の試合 j のうち、試合の前（試合 j−1 のあと）に inj>0 だった試合の数。
// 記録の終わりまで治らなかったものは打ち切り（censored）として別に数える（誤差の平均には入れない。見こみが記録の残りより小さければ「少なすぎ」が確かなので数える）。
const fs = require('fs'); const rows = []; const out = {};
for (const f of process.argv.slice(2)) { const D = JSON.parse(fs.readFileSync(f, 'utf8')), s = D.steps, my = D.my; const schedMy = new Map(D.sched.map(([r, ts]) => [r, ts.includes(my) ? 1 : 0]));
  const ev = []; for (let k = 1; k < s.length; k++) for (const [id, v] of Object.entries(s[k].inj)) { if (v[1] !== my || !(v[0] > 0)) continue; const pv = s[k - 1].inj[id]; if (pv && pv[0] > 0) continue; /* 新しいけが */
    const inj = v[0]; let miss = 0, healed = false; for (let j = k + 1; j < s.length; j++) { const w = s[j - 1].inj[id]; if (w && w[0] > 0) miss++; else { healed = true; break; } } if (!healed) { const w = s[s.length - 1].inj[id]; if (!w || !(w[0] > 0)) healed = true; }
    const done = s[k].done, nr = Math.ceil(inj / 2); let v3 = 0; for (let r = done; r < done + nr; r++) v3 += schedMy.get(r) || 0;
    ev.push({ save: D.save, id, k, inj, isP: v[5], miss, healed, v2: Math.floor((inj - 1) / 8), v3, left: s.length - 1 - k }); }
  rows.push(...ev);
  const h = ev.filter(e => e.healed); const mae = key => h.length ? +(h.reduce((a, e) => a + Math.abs(e[key] - e.miss), 0) / h.length).toFixed(3) : null; const bias = key => h.length ? +(h.reduce((a, e) => a + (e[key] - e.miss), 0) / h.length).toFixed(3) : null;
  out[D.save] = { events: ev.length, healed: h.length, censored: ev.length - h.length, maeV2: mae('v2'), maeV3: mae('v3'), biasV2: bias('v2'), biasV3: bias('v3'), exactV3: h.filter(e => e.v3 === e.miss).length, censoredUnderV2: ev.filter(e => !e.healed && e.v2 < e.miss).length, censoredUnderV3: ev.filter(e => !e.healed && e.v3 < e.miss).length }; }
const h = rows.filter(e => e.healed); const tot = { events: rows.length, healed: h.length, maeV2: h.length ? +(h.reduce((a, e) => a + Math.abs(e.v2 - e.miss), 0) / h.length).toFixed(3) : null, maeV3: h.length ? +(h.reduce((a, e) => a + Math.abs(e.v3 - e.miss), 0) / h.length).toFixed(3) : null };
tot.pass = tot.maeV3 != null && tot.maeV3 < tot.maeV2; console.log(JSON.stringify({ perSave: out, total: tot, sample: h.filter(e => e.v3 !== e.miss).slice(0, 12) }, null, 1)); process.exit(0);
