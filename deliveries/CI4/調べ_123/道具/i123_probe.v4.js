// #123 の調べ 版4（判定に使わない。ゲームのコードは変えない）。書いた時刻はファイルの保存の時刻を見ること。
// 版3（i123_probe.v3.js）で、ゲームの「イニングの保存」（ilsSave → 開く → ilsLoad の作りなおし）は、セーブに種を足して乱数・時計を戻しても、
// 止めずに進めたとき（A）と同じにならないことがわかった。ただし、ヘッドレスはこの道（ゲームのイニングの保存のファイル）を使わない（G.save は何もしない）。
// ヘッドレスの途中再開は、自前の liveRestoreInning（同じエンジンの中）と liveExportInning → liveResume（書き出した記録から。別のエンジンでも開ける）。
// 版4は、このヘッドレスの道で、乱数 'same' を選んだときに、自分の試合の残り・その日のほかの試合・あくる日が A と同じになるかを見る。
//   A：f0（版3と同じ作り方：種 21・2004 巨人・2日進めたセーブ）を開いて、生中継で最後まで。
//   G：A と同じに始めて4回表の頭まで進め、liveRestoreInning（3回表・rng 'same'）→ 最後まで。
//   X：A と同じに始めて4回表の頭まで進め、liveExportInning（3回表）を JSON に書く → 新しいエンジン（セーブを開かない）で liveResume（rng 'same'）→ 最後まで。
//   R：G と同じで rng に決まった数（12345）。乱数を入れかえるので、自分の試合の残りが変わる（作りのとおり）ことの対照。
// node i123_probe.v4.js <headlessDir> <作業フォルダ> <out.json>
const fs = require('fs'), path = require('path');
const [hd, wd, outF] = process.argv.slice(2);
const DH = require(path.resolve(hd) + '/headless-api.js').DotHeadless;
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const BASE = ['g', 'd', 'h', 'a', 'pid', 'cid', 'bid', 'pa', 'inn', 'bottom', 'outs', 'run', 'side', 'diff', 'pc', 't', 'z', 'rt', 'rz', 'k', 'c', 'b', 's', 'ibb'];
const pick = (rs, ks) => rs.map(r => ks.map(k => r[k] === undefined ? null : r[k]));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) return { i, a: x[i] === undefined ? null : x[i], b: y[i] === undefined ? null : y[i] }; return null; };
function rows(H) { const N = H._N(), Cc = H.ev('plogCols')(N, N.S.y), f = H.ev('plogRow'); if (!Cc) return []; const all = []; for (let i = 0; i < Cc.np; i++) all.push(f(Cc, i)); return all; }
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 1200); i++) { if (pred && pred(r)) return r; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return r; } return r; };
const atInn4 = r => r && r.decision && r.decision.inning >= 4;
function hookRound(H) { const rec = []; H.__i123 = rec; H.ev('playRoundR = (function (f) { return function () { try { window.__i123rec && window.__i123rec(); } catch (e) { } return f.apply(this, arguments); }; })(playRoundR)'); H.w.__i123rec = () => rec.push({ rng: H._rngState(), clk: H.w.__detGet ? H.w.__detGet() : null }); return rec; }
async function opened(f) { const H = new DH({ seed: 21, quiet: true }); must(await run(H, 'loadSave', { path: f }), 'load ' + f); return H; }
const out = {}; const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
(async () => {
  fs.mkdirSync(wd, { recursive: true }); const F = n => path.join(wd, 'i123v4_' + n + '.json');
  { const H = new DH({ seed: 21, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'ns'); must(await run(H, 'advanceGames', { n: 2 }), 'adv'); must(await run(H, 'exportSave', { path: F('f0') }), 'exp'); }
  const finish = async (H, nm, extra) => { const rec = H.__i123 || []; let r = await liveTo(H, null); const done = !!(r && r.done); const rs1 = rows(H); must(await run(H, 'advanceGames', { n: 1 }), nm + ' adv1'); const rs2 = rows(H);
    const byG = rs => { const o = {}; for (const x of rs) o[x.g] = (o[x.g] || 0) + 1; return o; };
    return { nm, done, err: r && r.ok === false ? r.error : null, ...extra, round: rec.slice(), g1: byG(rs1), g2: byG(rs2), n1: rs1.length, n2: rs2.length, h1: sha(JSON.stringify(pick(rs1, BASE))), h2: sha(JSON.stringify(pick(rs2, BASE))), rs1, rs2, rngEnd: H._rngState(), save: sha(H.saveText()) }; };
  // A
  let H = await opened(F('f0')); hookRound(H); must(await run(H, 'liveStart', { notify: ['every'] }), 'A liveStart'); const A = await finish(H, 'A', {});
  // G：同じエンジンの中で 3回表から（rng same）
  H = await opened(F('f0')); hookRound(H); must(await run(H, 'liveStart', { notify: ['every'] }), 'G liveStart'); await liveTo(H, atInn4);
  const inn = must(await run(H, 'liveInnings', {}), 'G innings'); const gr = await run(H, 'liveRestoreInning', { inning: 3, half: 'top', rng: 'same' });
  const G = gr.ok === false ? { nm: 'G', err: gr.error } : await finish(H, 'G', { innings: inn.innings, restored: { inning: gr.restoredInning, rng: gr.rng, done: gr.done } });
  // X：書き出した記録から、新しいエンジンで（rng same）
  H = await opened(F('f0')); must(await run(H, 'liveStart', { notify: ['every'] }), 'X liveStart'); await liveTo(H, atInn4);
  const ex = must(await run(H, 'liveExportInning', { inning: 3, half: 'top' }), 'X export'); fs.writeFileSync(F('xinn'), JSON.stringify(ex.live));
  let X; { const H2 = new DH({ seed: 21, quiet: true }); hookRound(H2); const xr = await run(H2, 'liveResume', { live: JSON.parse(fs.readFileSync(F('xinn'), 'utf8')), rng: 'same' });
    X = xr.ok === false ? { nm: 'X', err: xr.error } : await finish(H2, 'X', { resumed: { rng: xr.rng, done: xr.done } }); }
  // R：G と同じで rng 12345（対照）
  H = await opened(F('f0')); hookRound(H); must(await run(H, 'liveStart', { notify: ['every'] }), 'R liveStart'); await liveTo(H, atInn4);
  const rr = await run(H, 'liveRestoreInning', { inning: 3, half: 'top', rng: 12345 });
  const Rr = rr.ok === false ? { nm: 'R', err: rr.error } : await finish(H, 'R', { restored: { inning: rr.restoredInning, rng: rr.rng } });
  const live = o => (o.rs1 || []).filter(x => x.h === 'G' || x.a === 'G');
  const cmp = (a, b) => b.rs1 ? ({ day1: a.h1 === b.h1, day2: a.h2 === b.h2, n1: [a.n1, b.n1], n2: [a.n2, b.n2], roundRngSame: JSON.stringify(a.round.map(x => x.rng)) === JSON.stringify(b.round.map(x => x.rng)),
    myGameSame: JSON.stringify(pick(live(a), BASE)) === JSON.stringify(pick(live(b), BASE)), myGameN: [live(a).length, live(b).length], rngEndSame: a.rngEnd === b.rngEnd, saveSame: a.save === b.save, diff1: firstDiff(pick(a.rs1, BASE), pick(b.rs1, BASE)) }) : { err: b.err };
  const gdiff = (a, b) => Object.keys(Object.assign({}, a, b)).filter(k => a[k] !== b[k]).map(k => [k, a[k] || 0, b[k] || 0]);
  out.cmp = { A_vs_G: cmp(A, G), A_vs_X: cmp(A, X), A_vs_R: cmp(A, Rr) };
  out.games = { A_vs_G_day1: G.g1 ? gdiff(A.g1, G.g1) : G.err, A_vs_X_day1: X.g1 ? gdiff(A.g1, X.g1) : X.err, A_vs_R_day1: Rr.g1 ? gdiff(A.g1, Rr.g1) : Rr.err, A_vs_G_day2: G.g2 ? gdiff(A.g2, G.g2) : null, A_vs_X_day2: X.g2 ? gdiff(A.g2, X.g2) : null };
  out.meta = { done: [A.done, G.done, X.done, Rr.done], err: [A.err, G.err, X.err, Rr.err], restoredG: G.restored || null, resumedX: X.resumed || null, restoredR: Rr.restored || null, round: { A: A.round, G: G.round, X: X.round, R: Rr.round } };
  for (const [k2, v] of Object.entries(out.cmp)) console.log('CMP', k2, JSON.stringify(v).slice(0, 700));
  console.log('GAMES', JSON.stringify(out.games).slice(0, 1200)); console.log('META', JSON.stringify(out.meta).slice(0, 900));
  put(); console.log('I123_PROBE_DONE'); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); out.err = String(e && e.stack || e); put(); process.exit(1); });
