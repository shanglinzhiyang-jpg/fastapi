// dur4（納品131）：dur3 に、エンジンの試合の数（試行＋作りなおし＋残りを進めた試合。先読みは試行に入る）と、後半のヒープの傾き（MB／エンジンの試合）を足したもの。
// dur3（納品130a）：dur2 の、止まったキャンペーンを取り消してから確かめていた所を、確かめてから取り消すように直したもの。
// 耐久（実運用の流れ）：キャンペーン（探索・確定・翌日・再探索）を続け、終わったらセーブを読みなおして次のキャンペーン（種を変える）。
// 試行の合計が maxTries に届くまで。step 試行ごとに GC のあとのヒープ・RSS・時間を記録する。
// 使い方: node --expose-gc --max-old-space-size=M dur2.js <HD> <save> <spec.json> <dir> <out.json> <maxTries> [step=100]
'use strict';
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, DIR, OUT, MAXT, STEP] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const hr = () => Number(process.hrtime.bigint()) / 1e6; const MB = b => +(b / 1048576).toFixed(1);
(async () => {
  const t0 = hr(); const h = new DotHeadless({ seed: 1, quiet: true }); const spec0 = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
  const step = +(STEP || 100), maxT = +MAXT; const rows = [], camps = []; let peakRss = 0, base = 0, baseE = 0, k = 0, r = null; const eg = p => (p.tries || 0) + (p.rebuilds || 0) + ((h._camp && h._camp.playedOut) || 0);
  const iv = setInterval(() => { const x = process.memoryUsage().rss; if (x > peakRss) peakRss = x; }, 200);
  const save = done => fs.writeFileSync(OUT, JSON.stringify({ spec: spec0, rows, camps, peakRssMB: MB(peakRss), maxRssMB: MB(process.resourceUsage().maxRSS * 1024), done }, null, 0));
  const snap = (tag, p) => { if (global.gc) { global.gc(); global.gc(); } const m = process.memoryUsage(); const row = { tag, camp: k, tries: base + (p.tries || 0), eg: baseE + eg(p), la: p.lookahead ? p.lookahead.games : null, campTries: p.tries, games: p.gamesCommitted, status: p.status, heapMB: MB(m.heapUsed), rssMB: MB(m.rss), extMB: MB(m.external), sec: +((hr() - t0) / 1000).toFixed(1), pool: p.memory && p.memory.poolRecords, releases: p.memory && p.memory.releases }; rows.push(row); save(false); return row; };
  const begin = async () => { h.loadSave(SAVE); const spec = { ...spec0, seed: spec0.seed + k, maxTries: Math.min(spec0.maxTries, maxT - base) };
    const s = await h.run({ command: 'campaignStart', args: { ...spec, dir: DIR, overwrite: true, run: false } }); if (!s.ok) throw new Error(JSON.stringify(s.error)); snap('start', s); };
  await begin();
  while (true) {
    r = await h.run({ command: 'campaignStep', args: { tries: step } }); if (!r.ok) { rows.push({ tag: 'error', error: r.error }); break; }
    const row = snap('step', r); process.stdout.write(JSON.stringify(row) + '\n');
    if (base + r.tries >= maxT) break;
    if (['paused', 'running'].includes(r.status)) continue;
    // キャンペーンが終わった：確かめ（作りなおしなし）を記録して、セーブを読みなおして次へ
    const v = await h.run({ command: 'campaignVerify', args: {} }); // dur3：止まった（blocked・budget）キャンペーンも、取り消す前に確かめる（130 の 6章の12）
    if (['blocked', 'budget'].includes(r.status)) await h.run({ command: 'campaignCancel', args: {} });
    camps.push({ k, seed: spec0.seed + k, status: r.status, result: r.final && r.final.result, tries: r.tries, games: r.gamesCommitted, verify: v.checks ? v.checks.every(c => c.ok) : v.error });
    base += r.tries; baseE += eg(r); k++; await begin();
  }
  clearInterval(iv);
  const v = await h.run({ command: 'campaignVerify', args: {} });
  camps.push({ k, seed: spec0.seed + k, status: r && r.status, result: r && r.final && r.final.result, tries: r && r.tries, games: r && r.gamesCommitted, verify: v.checks ? v.checks.every(c => c.ok) : v.error, last: true });
  // ヒープの傾き（100 試行目から・GC のあと・最小二乗）と、キャンペーンの始め（読みなおした直後）のヒープ
  const pts = rows.filter(x => x.tag === 'step' && x.tries >= 100); const n = pts.length, sx = pts.reduce((a, x) => a + x.tries, 0), sy = pts.reduce((a, x) => a + x.heapMB, 0), sxx = pts.reduce((a, x) => a + x.tries * x.tries, 0), sxy = pts.reduce((a, x) => a + x.tries * x.heapMB, 0);
  const slope = n > 1 ? (n * sxy - sx * sy) / (n * sxx - sx * sx) : null;
  const at = t => { const x = rows.filter(y => y.tag === 'step' && y.tries >= t)[0]; return x ? { tries: x.tries, eg: x.eg, heapMB: x.heapMB, rssMB: x.rssMB, sec: x.sec } : null; };
  const lsq = (pp, kx) => { const n = pp.length; if (n < 2) return null; const sx = pp.reduce((a, x) => a + x[kx], 0), sy = pp.reduce((a, x) => a + x.heapMB, 0), sxx = pp.reduce((a, x) => a + x[kx] * x[kx], 0), sxy = pp.reduce((a, x) => a + x[kx] * x.heapMB, 0); return +((n * sxy - sx * sy) / (n * sxx - sx * sx)).toFixed(6); };
  const st = rows.filter(x => x.tag === 'step'), Emax = st.length ? st[st.length - 1].eg : 0, late = st.filter(x => x.eg >= Emax / 2);
  const fin = { spec: spec0, rows, camps, slopeMBperTry: slope != null ? +slope.toFixed(5) : null, engineGames: Emax, lateSlopeMBperEG: lsq(late, 'eg'), lateFrom: late.length ? late[0].eg : null, slopeMBperEG: lsq(st.filter(x => x.eg >= 100), 'eg'), startHeaps: rows.filter(x => x.tag === 'start').map(x => [x.camp, x.tries, x.heapMB, x.rssMB]), points: { 1000: at(1000), 3000: at(3000), 5000: at(5000), 10000: at(10000) }, peakRssMB: MB(peakRss), maxRssMB: MB(process.resourceUsage().maxRSS * 1024), errors: h.errors.slice(-5), done: true };
  fs.writeFileSync(OUT, JSON.stringify(fin, null, 0)); process.stdout.write('DONE ' + JSON.stringify({ lateSlopeMBperEG: fin.lateSlopeMBperEG, engineGames: fin.engineGames, slope: fin.slopeMBperTry, camps: camps.length, maxRssMB: fin.maxRssMB, points: fin.points }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
