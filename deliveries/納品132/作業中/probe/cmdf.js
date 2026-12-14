// 納品132：最終評価用の結果（run3.js の出力）から、合格基準 CMD-01・02・03（最終の分）・04・05・07・08・09（後半）・10・11・16・17・19・20 を判定し、表を作る。
// 判定のしかたは 設計と合格基準_納品132.md §7 のとおり（結果を見たあとで変えない）。Gall（参考）は判定に使わず refGall に別に出す。
// 使い方: node cmdf.js <最終の結果のフォルダ> <sets.json> [out.json]
const fs = require('fs'); const [D, SJ, OUT] = process.argv.slice(2); const sets = JSON.parse(fs.readFileSync(SJ, 'utf8'));
const rd = (k, m) => { try { return JSON.parse(fs.readFileSync(`${D}/${k}__${m}.json`, 'utf8')); } catch (e) { return null; } };
const metOf = c => { const v = c.value, t = c.target; if (Array.isArray(t)) return (t[0] == null || v >= t[0] - 1e-12) && (t[1] == null || v <= t[1] + 1e-12); if (t && typeof t === 'object' && t.count != null) return (c.occurrences || 0) >= t.count; return null; };
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };
const one = r => {
  const st = r.start, f = st && st.final, used = r.used || {}, L = r.ledger || [];
  const vOk = !!(r.verify && r.verify.ok && (r.verify.checks || []).every(x => x.ok));
  const cs = (f && f.conditions) || (st && st.conditions) || []; let falseMet = 0, unknown = 0; for (const c of cs) { const m = metOf(c); if (m === null) unknown++; else if (c.status === 'met' && !m) falseMet++; }
  const b = f && f.byTier; const tries = L.map(g => g.tried);
  /* 版 4 の説明の記録（CMD-19）：全部の試合に m・why・la・b・cw があるか、b が台帳と合うか（b(前) − b = tried + 先読み − ru） */
  let ascRows = 0, ascMissing = 0, ascBad = 0, ascBytesMax = 0, ascBytesSum = 0, swMax = 0, swOver = 0; let prevB = r.spec && r.spec.maxTries;
  for (const g of L) { const a = g.asc; if (!a) continue; ascRows++; const by = Buffer.byteLength(JSON.stringify(a)); ascBytesSum += by; if (by > ascBytesMax) ascBytesMax = by;
    if (!a.m || !a.why || !a.la || typeof a.b !== 'number' || !a.cw) ascMissing++;
    const la = (g.la && g.la.games) || 0; if (prevB != null && prevB - (g.tried + la - (a.ru || 0)) !== a.b) ascBad++; if (a.la && a.la.startsWith('run:') && +a.la.split('/')[1] !== la) ascBad++; prevB = a.b;
    const n = (a.sw || []).length; if (n > swMax) swMax = n; swOver += a.swOver || 0; }
  return { status: st ? st.status : (r.plan && r.plan.status) || null, started: !!st, result: f ? f.result : null,
    hard: b && b[0].met === b[0].total ? 1 : 0, hh: b && b[0].met === b[0].total && b[1].met === b[1].total ? 1 : 0, all: f && f.result === 'achieved' ? 1 : 0,
    resultConsistent: f ? (f.result === 'achieved') === cs.every(c => c.status === 'met') : true,
    E: r.E || 0, ms: r.startMs || 0, planMs: used.planMs || 0, tries: used.tries || 0, la: used.la || 0, laChanged: used.laChanged || 0, laRuns: used.laRuns || 0, rebuilds: used.rebuilds || 0,
    eq: r.harnessEq, verify: vOk, falseMet, unknown, errors: (r.errors || []).length, rss: r.maxRssMB, games: L.length,
    tmax: tries.length ? Math.max(...tries) : 0, tp95: q(tries, 0.95), tmed: q(tries, 0.5), tmean: tries.length ? +(tries.reduce((x, y) => x + y, 0) / tries.length).toFixed(2) : 0, triesList: tries,
    iwWorse: r.asc && r.asc.iw ? r.asc.iw.worse : null, iw: r.asc ? r.asc.iw : null, mg: r.asc ? r.asc.mg : null, ascRows, ascMissing, ascBad, ascBytesMax, ascBytesMean: ascRows ? Math.round(ascBytesSum / ascRows) : null, swMax, swOver,
    unmet: cs.filter(c => c.status !== 'met').map(c => `${c.id}(${c.tier}):${c.status}`) };
};
const fams = ['FS', 'FD', 'FC', 'FE', 'FL', 'FF']; const M = ['A', 'B', 'C', 'D', 'E', 'F', 'G']; const rows = [];
for (const fam of [...fams, 'FG']) for (const x of sets[fam] || []) for (const m of M) { const r = rd(x.key, m); if (!r) continue; rows.push({ fam, key: x.key, tpl: x.tpl, m, ...one(r) }); }
const pick = (fs_, m, ks) => rows.filter(r => fs_.includes(r.fam) && r.m === m && (!ks || ks.includes(r.key)));
const keysBoth = (fs_, a, b) => { const ks = []; for (const fam of fs_) for (const x of sets[fam]) if (rd(x.key, a) && rd(x.key, b)) ks.push(x.key); return ks; };
const agg = rr => { const s = k => rr.reduce((a, r) => a + (r[k] || 0), 0); const all = rr.flatMap(r => r.triesList); return { n: rr.length, hard: s('hard'), hh: s('hh'), all: s('all'), E: s('E'), meanE: rr.length ? +(s('E') / rr.length).toFixed(1) : null, sec: Math.round(s('ms') / 1000), planMs: Math.round(s('planMs')), la: s('la'), laChanged: s('laChanged'), tmax: all.length ? Math.max(...all) : 0, tp95: q(all, 0.95), tmed: q(all, 0.5), tmean: all.length ? +(all.reduce((x, y) => x + y, 0) / all.length).toFixed(2) : 0, maxRss: Math.max(0, ...rr.map(r => r.rss || 0)) }; };
const out = { byFam: {}, cmd: {}, unmet: {} };
for (const fam of fams) { out.byFam[fam] = {}; for (const m of M) { const rr = pick([fam], m); if (rr.length) out.byFam[fam][m] = agg(rr); } }
const C = 'C', G = 'G';
{ const ks = keysBoth(fams, C, G), c = agg(pick(fams, C, ks)), g = agg(pick(fams, G, ks)); out.cmd['CMD-01'] = { n: ks.length, C: [c.hard, c.hh], G: [g.hard, g.hh], pass: g.hard >= c.hard && g.hh >= c.hh };
  out.cmd['CMD-02'] = { n: ks.length, C: c.all, G: g.all, pass: g.all >= c.all };
  out.cmd['CMD-05'] = { n: ks.length, EC: c.E, EG: g.E, ratio: +(g.E / c.E).toFixed(4), pass: g.E < c.E };
  out.cmd['CMD-20'] = { n: ks.length, secC: c.sec, secG: g.sec, ratio: +(g.sec / c.sec).toFixed(4), pass: g.sec <= c.sec }; }
{ const a = rows.filter(r => r.started); out.cmd['CMD-03(最終)'] = { n: a.length, verifyBad: a.filter(r => !r.verify).map(r => r.key + '__' + r.m), falseMet: a.reduce((s, r) => s + r.falseMet, 0), unknownCond: a.reduce((s, r) => s + r.unknown, 0), resultInconsistent: a.filter(r => !r.resultConsistent).map(r => r.key + '__' + r.m), pass: a.every(r => r.verify && r.resultConsistent) && a.reduce((s, r) => s + r.falseMet, 0) === 0 }; }
{ const ks = keysBoth(['FD', 'FC'], C, G), c = agg(pick(['FD', 'FC'], C, ks)), g = agg(pick(['FD', 'FC'], G, ks)); out.cmd['CMD-04'] = { n: ks.length, EC: c.E, EG: g.E, ratio: +(g.E / c.E).toFixed(4), pass: g.E <= 0.8 * c.E }; }
{ const ks = keysBoth(['FS'], C, G).filter(k => { const r = rows.find(x => x.key === k && x.m === C); return r && r.all === 1; }), c = agg(pick(['FS'], C, ks)), g = agg(pick(['FS'], G, ks)); out.cmd['CMD-07'] = { n: ks.length, EC: c.E, EG: g.E, ratio: c.E ? +(g.E / c.E).toFixed(4) : null, pass: g.E <= 1.1 * c.E }; }
{ const F4 = ['FD', 'FC', 'FE', 'FL'], ks = keysBoth(F4, 'D', G), d = agg(pick(F4, 'D', ks)), g = agg(pick(F4, G, ks)); out.cmd['CMD-08'] = { n: ks.length, D: { max: d.tmax, p95: d.tp95, med: d.tmed, mean: d.tmean }, G: { max: g.tmax, p95: g.tp95, med: g.tmed, mean: g.tmean }, pass: g.tmax <= d.tmax && g.tp95 <= d.tp95 }; }
{ const ks = keysBoth(fams, 'D', G), d = agg(pick(fams, 'D', ks)), g = agg(pick(fams, G, ks)); const rD = d.laChanged ? d.la / d.laChanged : null, rG = g.laChanged ? g.la / g.laChanged : (g.la ? Infinity : 0);
  out.cmd['CMD-09(最終)'] = { n: ks.length, D: { la: d.la, changed: d.laChanged, perChange: rD == null ? null : +rD.toFixed(2) }, G: { la: g.la, changed: g.laChanged, perChange: rG === Infinity ? 'inf' : +rG.toFixed(2) }, pass: d.laChanged ? rG <= rD : g.la <= d.la }; }
{ const ks = keysBoth(['FE'], C, G), c = agg(pick(['FE'], C, ks)), g = agg(pick(['FE'], G, ks)); out.cmd['CMD-10'] = { n: ks.length, EC: c.E, EG: g.E, hardC: c.hard, hardG: g.hard, pass: g.E <= c.E && g.hard >= c.hard }; }
{ const F3 = ['FS', 'FD', 'FC'], g = pick(F3, G); const pm = g.reduce((s, r) => s + r.planMs, 0), e = g.reduce((s, r) => s + r.E, 0); const allR = rows.filter(r => r.started);
  out.cmd['CMD-11'] = { n: g.length, planMsPerE: e ? +(pm / e).toFixed(3) : null, maxSwitchesPerGame: Math.max(0, ...allR.map(r => r.swMax)), swOver: allR.reduce((s, r) => s + r.swOver, 0), notFinished: allR.filter(r => !['achieved', 'partial', 'blocked', 'stopped', 'done', 'achievedHard', 'achievedHardHigh'].includes(r.status) && r.status !== null).map(r => r.key + '__' + r.m + ':' + r.status), errors: allR.reduce((s, r) => s + r.errors, 0), pass: e > 0 && pm / e <= 50 && Math.max(0, ...allR.map(r => r.swMax)) <= 3 && allR.reduce((s, r) => s + r.swOver, 0) === 0 }; }
{ const fg = (sets.FG || []).map(x => { const o = { key: x.key, tpl: x.tpl }; for (const m of [C, G]) { const r = rd(x.key, m); if (r) o[m] = { plan: r.plan && r.plan.status, started: !!r.start, tries: (r.used && r.used.tries) || 0, err: r.plan && r.plan.error && (r.plan.error.code || r.plan.error) }; } return o; });
  out.cmd['CMD-16'] = { rows: fg, pass: fg.length === 4 && fg.every(x => [C, G].every(m => x[m] && (x.tpl === 'FG4' ? x[m].started : !x[m].started && x[m].tries === 0))) }; }
{ const g = rows.filter(r => r.m === G && r.started); out.cmd['CMD-17'] = { n: g.length, bad: g.filter(r => r.eq !== true).map(r => r.key), pass: g.every(r => r.eq === true) }; }
{ const g = rows.filter(r => r.m === G && r.started); out.cmd['CMD-19'] = { n: g.length, games: g.reduce((s, r) => s + r.games, 0), rowsWithAsc: g.reduce((s, r) => s + r.ascRows, 0), missing: g.reduce((s, r) => s + r.ascMissing, 0), inconsistent: g.reduce((s, r) => s + r.ascBad, 0), bytesMax: Math.max(0, ...g.map(r => r.ascBytesMax)), bytesMeanMax: Math.max(0, ...g.map(r => r.ascBytesMean || 0)),
  pass: g.every(r => r.ascRows === r.games) && g.reduce((s, r) => s + r.ascMissing + r.ascBad, 0) === 0 && Math.max(0, ...g.map(r => r.ascBytesMax)) <= 1024 }; }
{ const g = rows.filter(r => r.m === G && r.started); out.injWait = { holds: g.reduce((s, r) => s + ((r.iw && r.iw.holds) || 0), 0), cands: g.reduce((s, r) => s + ((r.iw && r.iw.cands) || 0), 0), improved: g.reduce((s, r) => s + ((r.iw && r.iw.improved) || 0), 0), extra: g.reduce((s, r) => s + ((r.iw && r.iw.extra) || 0), 0), worse: g.reduce((s, r) => s + ((r.iw && r.iw.worse) || 0), 0) };
  const mg = {}; for (const r of g) for (const k in (r.mg || {})) mg[k] = (mg[k] || 0) + r.mg[k]; out.modeEngineGames = mg; }
/* 参考：Gall（ASC の部品を全部入れた版 4）。合格基準の判定には使わない（調べ_132-3 §7 で流す前に決めた）。表と、すべての実行に当てる CMD-03・11 の値だけを別に出す */
{ const gr = []; for (const fam of [...fams, 'FG']) for (const x of sets[fam] || []) { const r = rd(x.key, 'Gall'); if (r) gr.push({ fam, key: x.key, tpl: x.tpl, m: 'Gall', ...one(r) }); }
  const ref = { byFam: {}, n: gr.length }; for (const fam of fams) { const rr = gr.filter(r => r.fam === fam); if (rr.length) ref.byFam[fam] = agg(rr); }
  const ks = gr.map(r => r.key).filter(k => rd(k, C) && rd(k, G)); ref.vsCG = { n: ks.length, C: agg(pick(fams, C, ks)), G: agg(pick(fams, G, ks)), Gall: agg(gr.filter(r => ks.includes(r.key))) };
  const st = gr.filter(r => r.started); ref.cmd03 = { n: st.length, verifyBad: st.filter(r => !r.verify).map(r => r.key), falseMet: st.reduce((s, r) => s + r.falseMet, 0), resultInconsistent: st.filter(r => !r.resultConsistent).map(r => r.key) };
  ref.cmd11 = { maxSwitchesPerGame: Math.max(0, ...st.map(r => r.swMax)), swOver: st.reduce((s, r) => s + r.swOver, 0), errors: st.reduce((s, r) => s + r.errors, 0), eqBad: st.filter(r => r.eq !== true).map(r => r.key) };
  ref.iw = { worse: st.reduce((s, r) => s + ((r.iw && r.iw.worse) || 0), 0) }; ref.unmet = st.filter(r => r.all !== 1).map(r => `${r.key}: ${r.result || r.status} [${r.unmet.join(' ')}]`); ref.rows = gr.map(r => { const { triesList, ...o } = r; return o; }); out.refGall = ref; }
for (const m of M) out.unmet[m] = rows.filter(r => r.m === m && r.started && r.all !== 1).map(r => `${r.key}: ${r.result || r.status} [${r.unmet.join(' ')}]`);
for (const k in out.cmd) if (out.cmd[k].n === 0) out.cmd[k].pass = null; /* データがない基準は判定しない（合格にしない） */
out.rows = rows.map(r => { const { triesList, ...o } = r; return o; }); if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
for (const fam of fams) { const line = M.filter(m => out.byFam[fam][m]).map(m => { const a = out.byFam[fam][m]; return `${m}:n${a.n} H${a.hard} HH${a.hh} A${a.all} E${a.E} la${a.la}/${a.laChanged} max${a.tmax}`; }); console.log(fam.padEnd(3), line.join(' | ')); }
for (const k in out.cmd) { const o = { ...out.cmd[k] }; if (o.rows) o.rows = o.rows.map(x => x.tpl + ':' + JSON.stringify([x.C, x.G])); console.log(k, JSON.stringify(o).slice(0, 400)); }
if (out.refGall.n) { const v = out.refGall.vsCG; console.log('参考 Gall n', out.refGall.n, 'C/G/Gall', JSON.stringify([v.C, v.G, v.Gall].map(a => [a.n, a.hard, a.hh, a.all, a.E, a.sec])), 'cmd03', JSON.stringify(out.refGall.cmd03), 'cmd11', JSON.stringify(out.refGall.cmd11)); }
console.log('injWait', JSON.stringify(out.injWait), 'modeEngineGames', JSON.stringify(out.modeEngineGames));
process.exit(0);
