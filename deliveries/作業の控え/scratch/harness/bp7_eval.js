// P6：検証のシーズンの判定（P6_PLAN.md の基準。試験の前に決めた幅）。BP-129（同じ年代の legacy との分布）・BP-130（校正に使っていない種）・BP-131（球場）・BP-133（守備位置）
// node bp7_eval.js <dir（pv_*.json・leg_*.json）> <out.json> <out.md>
const fs = require('fs'), path = require('path');
const [dir, outJ, outM] = process.argv.slice(2);
const rd = f => { try { const j = JSON.parse(fs.readFileSync(path.join(dir, f + '.json'), 'utf8')); return j.stats ? j : null; } catch (e) { return null; } };
// 基準（P6_PLAN.md 3章）。abs：差の絶対値、rel：相対
const BAND = [
  ['AVG', '打率', 'abs', 0.010], ['BABIP', 'BABIP', 'abs', 0.015], ['HRPA', 'HR/PA', 'rel', 0.10], ['RperG', 'R/G', 'rel', 0.10],
  ['D2PA', '二塁打/PA', 'rel', 0.15], ['EperG', '失策/試合', 'rel', 0.20], ['GDPperG', '併殺/試合', 'rel', 0.15], ['D3PA', '三塁打/PA', 'rel', 0.50],
];
const REF = [['KPA', '三振/PA'], ['BBPA', '四球/PA'], ['SFperG', '犠飛/試合'], ['SBperG', '盗塁/試合'], ['IFHH', '内野安打/安打'], ['GBr', 'ゴロの割合（打球）'], ['SLG', '長打率'], ['ERA', '防御率']];
const val = (s, k) => k === 'SBperG' ? s.SB / s.games : k === 'IFHH' ? s.IFH / Math.max(1, s.H) : s[k];
const diff = (k, kind, p, l) => kind === 'abs' ? p - l : (p - l) / l;
const fmt = (kind, d) => kind === 'abs' ? (d >= 0 ? '+' : '') + d.toFixed(3) : (d >= 0 ? '+' : '') + (d * 100).toFixed(1) + '%';
const T975 = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447 };
const ci = a => { const n = a.length, m = a.reduce((s, x) => s + x, 0) / n; if (n < 2) return { n, mean: m, lo: null, hi: null }; const sd = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1)), h = T975[n - 1] * sd / Math.sqrt(n); return { n, mean: m, sd, lo: m - h, hi: m + h }; };
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return b[lo] + (b[hi] - b[lo]) * (i - lo); };
const PAIRS = [
  { g: '校正（2004年・巨人）', p: 'pv_2004_s101', l: 'leg_2004_s101' }, { g: '校正（2004年・巨人）', p: 'pv_2004_s102', l: 'leg_2004_s102' },
  { g: '検証：未使用の種（2004年・巨人）', p: 'pv_2004_s201', l: 'leg_2004_s201', v3: 1 }, { g: '検証：未使用の種（2004年・巨人）', p: 'pv_2004_s202', l: 'leg_2004_s202', v3: 1 }, { g: '検証：未使用の種（2004年・巨人）', p: 'pv_2004_s203', l: 'leg_2004_s203', v3: 1 },
  { g: '検証：別の年代（2010年・巨人・種201）', p: 'pv_2010_s201', l: 'leg_2010_s201', val: 1 }, { g: '検証：統一球の年（2011年・日本ハム・種202）', p: 'pv_2011F_s202', l: 'leg_2011F_s202', val: 1 },
];
// 2回目の検証（P6_PLAN.md 6章）：ROUND=2 のとき。校正の種（101・102）の legacy は1回目と同じ（legacy は物理の係数で変わらない）。参考（ref）は1回目の組を直したあとの値（合否にしない）
const PAIRS2 = [
  { g: '校正（2004年・巨人）', p: 'pv_2004_s101', l: 'leg_2004_s101' }, { g: '校正（2004年・巨人）', p: 'pv_2004_s102', l: 'leg_2004_s102' },
  { g: '検証2：未使用の種（2004年・巨人）', p: 'pv_2004_s401', l: 'leg_2004_s401', v3: 1 }, { g: '検証2：未使用の種（2004年・巨人）', p: 'pv_2004_s402', l: 'leg_2004_s402', v3: 1 }, { g: '検証2：未使用の種（2004年・巨人）', p: 'pv_2004_s403', l: 'leg_2004_s403', v3: 1 },
  { g: '検証2：別の年代（2010年・巨人・種401）', p: 'pv_2010_s401', l: 'leg_2010_s401', val: 1 }, { g: '検証2：統一球の年（2011年・日本ハム・種402）', p: 'pv_2011F_s402', l: 'leg_2011F_s402', val: 1 },
  { g: '参考：1回目の組を直したあと（2010年・種201）', p: 'ref_pv_2010_s201', l: 'leg_2010_s201', ref: 1 }, { g: '参考：1回目の組を直したあと（2011年・日本ハム・種202）', p: 'ref_pv_2011F_s202', l: 'leg_2011F_s202', ref: 1 },
];
if (process.env.ROUND === '2') { PAIRS.length = 0; PAIRS.push(...PAIRS2); }
const out = { band: BAND, pairs: [], v3: {}, quant: {}, parks: {}, pos: {}, tr: {}, verdict: {}, round: process.env.ROUND || '1' };
const md = [];
md.push(`# P6 検証の結果（${process.env.ROUND === '2' ? '2回目（P6_PLAN.md 6章）' : '1回目'}・自動の集計：bp7_eval.js）`, '', '基準は P6_PLAN.md（試験の前に決めた幅）。差は「physics-v1 − 同じ年代・球団・種の legacy」。', '');
md.push('## 1. 対ごとの差（BP-129・BP-130）', '', '| 組 | 種 | ' + BAND.map(b => b[1]).join(' | ') + ' | 判定 |', '|---|---|' + BAND.map(() => '---|').join('') + '---|');
for (const P of PAIRS) {
  const a = rd(P.p), b = rd(P.l); if (!a || !b) { md.push(`| ${P.g} | ${P.p} | ` + BAND.map(() => '—').join(' | ') + ' | **走っていない・読めない** |'); out.pairs.push({ ...P, missing: true }); continue; }
  const row = { ...P, seed: a.cfg.seed, year: a.cfg.leagueYear || 2004, team: a.cfg.team, games: [a.stats.games, b.stats.games], d: {}, ok: {}, ref: {} };
  for (const [k, , kind, lim] of BAND) { const d = diff(k, kind, a.stats[k], b.stats[k]); row.d[k] = d; row.ok[k] = Math.abs(d) <= lim + 1e-12; row[k] = [a.stats[k], b.stats[k]]; }
  for (const [k] of REF) { const pv = val(a.stats, k), lv = val(b.stats, k); row.ref[k] = [pv, lv]; }
  row.pass = Object.values(row.ok).every(Boolean);
  out.pairs.push(row);
  md.push(`| ${P.g} | ${row.seed} | ` + BAND.map(([k, , kind]) => `${fmt(kind, row.d[k])}${row.ok[k] ? '' : ' ✗'}`).join(' | ') + ` | ${row.pass ? '合格' : '**不合格**'} |`);
}
md.push('', '値（physics-v1 / legacy）：', '', '| 組 | 種 | ' + BAND.map(b => b[1]).join(' | ') + ' |', '|---|---|' + BAND.map(() => '---|').join(''));
for (const r of out.pairs.filter(x => !x.missing)) md.push(`| ${r.g} | ${r.seed} | ` + BAND.map(([k]) => `${(+r[k][0]).toFixed(4)} / ${(+r[k][1]).toFixed(4)}`).join(' | ') + ' |');
md.push('', '参考（基準なし。K・BB は1球の判定〈1035〉で決まり物理は変えない）：', '', '| 組 | 種 | ' + REF.map(b => b[1]).join(' | ') + ' |', '|---|---|' + REF.map(() => '---|').join(''));
for (const r of out.pairs.filter(x => !x.missing)) md.push(`| ${r.g} | ${r.seed} | ` + REF.map(([k]) => r.ref[k].map(x => x == null ? '—' : (+x).toFixed(3)).join(' / ')).join(' | ') + ' |');
// 2. 未使用の3つの種（2004年）：平均・種ごとの最小と最大・95% 信頼区間（t 分布・自由度2）
const V = out.pairs.filter(x => x.v3 && !x.missing);
md.push('', `## 2. 未使用の3つの種（2004年・巨人・種${process.env.ROUND === '2' ? '401〜403' : '201〜203'}）：差の平均・最小・最大・95% 信頼区間（t 分布）`, '', `種の数：${V.length}`, '', '| 指標 | 基準 | 平均 | 最小 | 最大 | 95% 信頼区間 | 平均が基準の中 |', '|---|---|---|---|---|---|---|');
for (const [k, nm, kind, lim] of BAND) {
  const a = V.map(r => r.d[k]); if (!a.length) continue; const c = ci(a);
  out.v3[k] = { ...c, min: Math.min(...a), max: Math.max(...a), lim, inBand: Math.abs(c.mean) <= lim };
  md.push(`| ${nm} | ±${kind === 'abs' ? lim.toFixed(3) : (lim * 100) + '%'} | ${fmt(kind, c.mean)} | ${fmt(kind, Math.min(...a))} | ${fmt(kind, Math.max(...a))} | ${c.lo == null ? '—' : fmt(kind, c.lo) + ' 〜 ' + fmt(kind, c.hi)} | ${out.v3[k].inBand ? 'はい' : '**いいえ**'} |`);
}
// 3. チームごとの分位点（未使用の3つの種の 36 チーム・シーズン）
const team = (f) => { const j = rd(f); if (!j || !j.stats.byTeam || j.stats.byTeam.err) return null; return Object.entries(j.stats.byTeam).map(([t, x]) => ({ t, AVG: x.H / Math.max(1, x.AB), RG: x.R / Math.max(1, x.G), HRPA: x.HR / Math.max(1, x.PA), WP: x.W / Math.max(1, x.W + x.L), D2PA: x.D / Math.max(1, x.PA), EG: x.E / Math.max(1, x.G) })); };
const TP = [], TL = []; let tN = 0;
for (const r of V) { const a = team(r.p), b = team(r.l); if (a && b) { TP.push(...a); TL.push(...b); tN++; } }
md.push('', `## 3. チームごとの成績の分位点（10・50・90%）：未使用の種のうちチーム別の記録があるもの ${tN} シーズン × 12 球団`, '');
if (tN) {
  md.push('| 指標 | physics-v1（10 / 50 / 90%） | legacy（10 / 50 / 90%） |', '|---|---|---|');
  for (const [k, nm, d] of [['AVG', '打率', 3], ['RG', '得点/試合', 2], ['HRPA', 'HR/PA', 4], ['D2PA', '二塁打/PA', 4], ['EG', '失策/試合', 2], ['WP', '勝率', 3]]) {
    const a = TP.map(x => x[k]), b = TL.map(x => x[k]); out.quant[k] = { p: [q(a, .1), q(a, .5), q(a, .9)], l: [q(b, .1), q(b, .5), q(b, .9)] };
    md.push(`| ${nm} | ${out.quant[k].p.map(x => x.toFixed(d)).join(' / ')} | ${out.quant[k].l.map(x => x.toFixed(d)).join(' / ')} |`);
  }
} else md.push('チーム別の記録がない（この版の集計の前に走った結果）。');
// 4. 球場（BP-131）：physics-v1 の試合の同じ打席で、物理の結果と、旧判定が出した結果（同じ打席・物理の前に決まっていたもの）をくらべる
md.push('', '## 4. 球場ごとの本塁打と長打（BP-131）', '', 'physics-v1 のシーズンの打球の記録（最大 20000 件・シーズンの後半）から。旧判定の列は、同じ打席で旧判定が出していた結果（物理が置きかえる前）。球場の名前は記録のまま。', '');
const pk = {}; for (const r of out.pairs.filter(x => !x.missing && /2004/.test(String(x.year)))) { const j = rd(r.p); const bp = j && j.balls && j.balls.byPark; if (!bp) continue; for (const [n, x] of Object.entries(bp)) { const A = pk[n] || (pk[n] = { n: 0, hr: 0, hrl: 0, tb: 0, tbl: 0, ab: 0, abl: 0 }); for (const k of Object.keys(A)) A[k] += x[k] || 0; } }
const rows = Object.entries(pk).filter(([, x]) => x.n >= 300).map(([n, x]) => ({ n, N: x.n, hr: x.hr / x.n, hrl: x.hrl / x.n, slg: x.tb / Math.max(1, x.ab), slgl: x.tbl / Math.max(1, x.abl) }));
const rank = (a, k) => { const s = a.map((x, i) => [x[k], i]).sort((p, q2) => p[0] - q2[0]); const r = new Array(a.length); s.forEach(([, i], j) => r[i] = j + 1); return r; };
const spear = (a, k1, k2) => { const n = a.length; if (n < 3) return null; const r1 = rank(a, k1), r2 = rank(a, k2); let d = 0; for (let i = 0; i < n; i++) d += (r1[i] - r2[i]) ** 2; return 1 - 6 * d / (n * (n * n - 1)); };
const mHr = rows.reduce((s, x) => s + x.hr * x.N, 0) / Math.max(1, rows.reduce((s, x) => s + x.N, 0)), mHrl = rows.reduce((s, x) => s + x.hrl * x.N, 0) / Math.max(1, rows.reduce((s, x) => s + x.N, 0));
out.parks = { rows, spearHR: spear(rows, 'hr', 'hrl'), spearSLG: spear(rows, 'slg', 'slgl'), meanHR: [mHr, mHrl] };
md.push(`2004年の physics-v1 のシーズン（校正・検証の 5 シーズン）を合わせた、打球の記録が 300 件以上の球場：${rows.length} 球場。`, '', '| 球場 | 打球 | 本塁打/打球（物理・旧） | 相対（球場÷全体：物理・旧） | 長打率のような値 TB/AB（物理・旧） |', '|---|---|---|---|---|');
for (const r of rows.sort((a, b) => b.hrl - a.hrl)) md.push(`| ${r.n} | ${r.N} | ${r.hr.toFixed(4)} / ${r.hrl.toFixed(4)} | ${(r.hr / mHr).toFixed(2)} / ${(r.hrl / mHrl).toFixed(2)} | ${r.slg.toFixed(3)} / ${r.slgl.toFixed(3)} |`);
md.push('', `球場の順位の相関（スピアマン）：本塁打 ${out.parks.spearHR == null ? '—' : out.parks.spearHR.toFixed(2)}、TB/AB ${out.parks.spearSLG == null ? '—' : out.parks.spearSLG.toFixed(2)}（1 に近いほど、旧判定と同じ球場の順。物理は球場の形とフェンス、旧判定はパークファクター）`);
// 5. 守備位置（BP-133）：選手の主な守備位置ごとの刺殺＋補殺・失策・併殺の割合（2004年の検証の3つの種を合わせる）
md.push('', '## 5. 守備位置ごとの機会・失策・併殺（BP-133）', '', '選手の主な守備位置（シーズンの途中で守った位置ではない）で集めた。2004年・未使用の3つの種の合計。', '', '| 位置 | 機会の割合（物理・旧） | 失策（物理・旧） | 失策/機会（物理・旧） | 併殺に加わった数（物理・旧） |', '|---|---|---|---|---|');
const PS = { p: {}, l: {} };
for (const r of V) for (const [w, f] of [['p', r.p], ['l', r.l]]) { const j = rd(f); const bp = j && j.stats.byPos; if (!bp) continue; for (const [ps, x] of Object.entries(bp)) { const A = PS[w][ps] || (PS[w][ps] = { PO: 0, A: 0, E: 0, DP: 0 }); for (const k of Object.keys(A)) A[k] += x[k] || 0; } }
const totCh = w => Object.values(PS[w]).reduce((s, x) => s + x.PO + x.A + x.E, 0);
const tp = totCh('p'), tl = totCh('l'); out.pos = PS;
for (const ps of ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'OF', 'IF', 'DH'].filter(x => PS.p[x] || PS.l[x])) {
  const a = PS.p[ps] || { PO: 0, A: 0, E: 0, DP: 0 }, b = PS.l[ps] || { PO: 0, A: 0, E: 0, DP: 0 }, ca = a.PO + a.A + a.E, cb = b.PO + b.A + b.E;
  md.push(`| ${ps} | ${(ca / Math.max(1, tp)).toFixed(3)} / ${(cb / Math.max(1, tl)).toFixed(3)} | ${a.E} / ${b.E} | ${(a.E / Math.max(1, ca)).toFixed(4)} / ${(b.E / Math.max(1, cb)).toFixed(4)} | ${a.DP} / ${b.DP} |`);
}
// 6. 打者の型ごとの打球（BP-132 のシーズンの側）
md.push('', '## 6. 打者の型（弾道の型）ごとの打球（BP-132・physics-v1 のシーズン）', '', '2004年の physics-v1 の 5 シーズンの打球の記録の合計。引っぱりは左打者の向きを反転して「引っぱり方向が正」にそろえた平均の角度。', '', '| 型 | 打球 | 初速の平均（km/h） | 角度の平均（度） | 方向の平均（度・引っぱりが正） | 本塁打/打球 |', '|---|---|---|---|---|---|');
const TR = {}; for (const r of out.pairs.filter(x => !x.missing && /2004/.test(String(x.year)))) { const j = rd(r.p); const bt = j && j.balls && j.balls.byTr; if (!bt) continue; for (const [t, x] of Object.entries(bt)) { const A = TR[t] || (TR[t] = { n: 0, v: 0, th: 0, ph: 0, hr: 0 }); for (const k of Object.keys(A)) A[k] += x[k] || 0; } }
out.tr = TR;
for (const [t, x] of Object.entries(TR).sort((a, b) => b[1].n - a[1].n)) md.push(`| ${t} | ${x.n} | ${(x.v / x.n).toFixed(1)} | ${(x.th / x.n).toFixed(1)} | ${(-x.ph / x.n).toFixed(1)} | ${(x.hr / x.n).toFixed(4)} |`);
// 判定
const vp = out.pairs.filter(x => (x.v3 || x.val) && !x.missing);
out.verdict = { validationPairs: vp.length, pairsPass: vp.filter(x => x.pass).length, failed: vp.filter(x => !x.pass).map(x => ({ p: x.p, bad: Object.keys(x.ok).filter(k => !x.ok[k]).map(k => k + ' ' + fmt(BAND.find(b => b[0] === k)[2], x.d[k])) })), v3MeansInBand: Object.values(out.v3).every(x => x.inBand), missing: out.pairs.filter(x => x.missing).map(x => x.p) };
md.push('', '## 7. 判定', '', `- 検証の組（未使用の種3・別の年代1・統一球の年1）：${out.verdict.pairsPass}/${out.verdict.validationPairs} 組がすべての指標で基準の中。`);
for (const f of out.verdict.failed) md.push(`  - **基準の外**：${f.p}：${f.bad.join('、')}`);
md.push(`- 未使用の3つの種の平均：${out.verdict.v3MeansInBand ? 'すべての指標で基準の中' : '**基準の外の指標がある**'}`);
if (out.verdict.missing.length) md.push(`- **走っていない・読めない結果**：${out.verdict.missing.join('、')}`);
fs.writeFileSync(outJ, JSON.stringify(out, null, 1)); fs.writeFileSync(outM, md.join('\n') + '\n');
console.log(md.join('\n'));
