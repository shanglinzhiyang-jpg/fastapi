// #123 の原因の調べ（判定に使わない。ゲームのコードは変えない）。書いた時刻はファイルの保存の時刻を見ること。
// 見こみ：試合の途中のセーブ（ilsSave）は、状態を「試合の前」にもどして書くが、ヘッドレスのセーブの meta.rng・meta.clock は「試合の途中」のもの。
//         その日のほかの試合は、自分の試合のあと（kmLiveRound → playRoundR）にエンジン全体の乱数で決まるので、続きから再開すると変わる。
// 確かめ方（3つの道すじ。どれも同じセーブ f0〔seed 21・2004 巨人・2日進めた〕から）：
//   A：そのまま最後まで。B：4回表の頭まで → ilsSave（3回表の頭）→ 開いて続ける（前の調べ t6b_probe の oo と同じ）。
//   C：B のセーブの meta.rng・meta.clock だけを、A の liveStart の直前の値に書きかえて開いて続ける。
//   それぞれで、playRoundR に入るときの乱数の状態・その日の全部の一球の記録（前からある欄）・あくる日の記録をくらべる。
// node i123_probe.js <headlessDir> <作業フォルダ> <out.json>
// 版3：版2の結果を読んで、道具の作りの誤りに気づいた。B・C の途中のセーブは H.saveText() で作ったので meta に seed が無く（rng・clock だけ）、
//   loadSave の「同じ種のときだけ乱数と時計を続きにする」（headless-api.js loadSave）が働かず、乱数・時計は開いたヘッドレスのはじめの値のままだった
//   （B と C の「開いた直後の乱数」が同じ 2364708844 になったのはそのため。C で meta.rng を書きかえても効かなかった）。
//   版3は、途中のセーブに meta.seed（21）を足した3つの写しで同じことをする：
//   D：rng・clock は保存したとき（4回表の頭）の値（exportSave がそのとき書く値と同じ）。
//   E：rng・clock は A の試合の前（開いた直後・liveStart の前）の値。
//   F：rng・clock は A の liveStart の直後の値。
//   ほかは版2と同じ（A・B・C も回す）。版2は i123_probe.v2.js。
// 版2：版1は playRoundR の包みの中で globalThis.__i123rec を呼んでいたが、エンジンの中の globalThis は node の本当の global で、H.w（エンジンの window）ではないので、
//   記録が1つも取れなかった（round が空）。版2は window.__i123rec を呼ぶ。あわせて、開いた直後・liveStart の直後の乱数と、試合ごとの一球の記録の数（g ごと）を書く。版1は i123_probe.v1.js。
const fs = require('fs'), path = require('path');
const [hd, wd, outF] = process.argv.slice(2);
const DH = require(path.resolve(hd) + '/headless-api.js').DotHeadless;
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const V = H => H._live && H._live.V;
const BASE = ['g', 'd', 'h', 'a', 'pid', 'cid', 'bid', 'pa', 'inn', 'bottom', 'outs', 'run', 'side', 'diff', 'pc', 't', 'z', 'rt', 'rz', 'k', 'c', 'b', 's', 'ibb'];
const pick = (rs, ks) => rs.map(r => ks.map(k => r[k] === undefined ? null : r[k]));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) return { i, a: x[i] === undefined ? null : x[i], b: y[i] === undefined ? null : y[i] }; return null; };
function rows(H) { const N = H._N(), Cc = H.ev('plogCols')(N, N.S.y), f = H.ev('plogRow'); if (!Cc) return []; const all = []; for (let i = 0; i < Cc.np; i++) all.push(f(Cc, i)); return all; }
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 1200); i++) { if (pred && pred(r)) return r; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return r; } return r; };
const atInn4 = r => r && r.decision && r.decision.inning >= 4;
/* playRoundR（自分の試合のあとに、その日のほかの試合をする）に入るときの乱数の状態を記録する。中身は変えない */
function hookRound(H) { const rec = []; H.__i123 = rec; H.ev('playRoundR = (function (f) { return function () { try { window.__i123rec && window.__i123rec(); } catch (e) { } return f.apply(this, arguments); }; })(playRoundR)'); H.w.__i123rec = () => rec.push({ rng: H._rngState(), clk: H.w.__detGet ? H.w.__detGet() : null }); return rec; }
async function opened(f) { const H = new DH({ seed: 21, quiet: true }); const r = must(await run(H, 'loadSave', { path: f }), 'load ' + f); H.__loadWarn = (r && (r.warnings || (r.result && r.result.warnings))) || null; H.__rngOp = H._rngState(); H.__clkOp = H.w.__detGet ? H.w.__detGet() : null; return H; }
async function startLive(H, w) { must(await run(H, 'liveStart', { notify: ['every'] }), w); H.__rngLS = H._rngState(); H.__clkLS = H.w.__detGet ? H.w.__detGet() : null; }
async function ilsSaveTo(H, f) { const k = V(H).ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom); let saved = null; const g0 = H.G.save; H.G.save = async () => { saved = H.saveText(); return true; }; try { await H.ev('ilsSave')(V(H), k); } finally { H.G.save = g0; } fs.writeFileSync(f, saved); return k; }
const out = {}; const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
(async () => {
  fs.mkdirSync(wd, { recursive: true }); const F = n => path.join(wd, 'i123_' + n + '.json');
  { const H = new DH({ seed: 21, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'ns'); must(await run(H, 'advanceGames', { n: 2 }), 'adv'); must(await run(H, 'exportSave', { path: F('f0') }), 'exp'); }
  const finish = async (H, nm, extra) => { const rec = H.__i123; let r = await liveTo(H, null); const done = !!(r && r.done); const rs1 = rows(H); must(await run(H, 'advanceGames', { n: 1 }), nm + ' adv1'); const rs2 = rows(H);
    const byG = rs => { const o = {}; for (const x of rs) o[x.g] = (o[x.g] || 0) + 1; return o; };
    return { nm, done, ...extra, round: rec.slice(), g1: byG(rs1), g2: byG(rs2), rngLiveStart: H.__rngLS, clkLiveStart: H.__clkLS, rngOpened: H.__rngOp, clkOpened: H.__clkOp, loadWarnings: H.__loadWarn, n1: rs1.length, n2: rs2.length, h1: sha(JSON.stringify(pick(rs1, BASE))), h2: sha(JSON.stringify(pick(rs2, BASE))), rs1, rs2, err: (H.errors || []).slice(0, 5) }; };
  // A：そのまま
  let H = await opened(F('f0')); hookRound(H); const rngA0 = H._rngState(), clkA0 = H.w.__detGet ? H.w.__detGet() : null;
  await startLive(H, 'A liveStart'); const A = await finish(H, 'A', { rngStart: rngA0, clkStart: clkA0 });
  // B：途中のセーブから
  H = await opened(F('f0')); const rngB0 = H._rngState(), clkB0 = H.w.__detGet ? H.w.__detGet() : null; await startLive(H, 'B liveStart'); await liveTo(H, atInn4);
  const rngAt4 = H._rngState(), clkAt4 = H.w.__detGet ? H.w.__detGet() : null; const k = await ilsSaveTo(H, F('mid'));
  const mid = JSON.parse(fs.readFileSync(F('mid'), 'utf8'));
  H = await opened(F('mid')); hookRound(H); await startLive(H, 'B resume'); const B = await finish(H, 'B', { k, rngStart: rngB0, rngAt4, clkAt4, midMeta: { rng: mid.meta.rng, clock: mid.meta.clock } });
  // C：B のセーブの meta.rng・meta.clock だけを、試合の前（liveStart の直前）の値にした写し
  mid.meta.rng = rngA0; mid.meta.clock = clkA0; fs.writeFileSync(F('midC'), JSON.stringify(mid));
  H = await opened(F('midC')); hookRound(H); await startLive(H, 'C resume'); const C = await finish(H, 'C', {});
  // D・E・F：meta に seed を足した写し（版3）
  const mk = (nm, rng, clk) => { const m = JSON.parse(fs.readFileSync(F('mid'), 'utf8')); m.meta = { seed: 21, rng, clock: clk }; fs.writeFileSync(F(nm), JSON.stringify(m)); };
  mk('midD', B.midMeta.rng, B.midMeta.clock); mk('midE', rngA0, clkA0); mk('midF', A.rngLiveStart, A.clkLiveStart);
  const resumeOf = async (nm, w) => { const H2 = await opened(F(nm)); hookRound(H2); const lw = H2.__loadWarn; await startLive(H2, w + ' resume'); return finish(H2, w, { loadWarnings: lw }); };
  const D = await resumeOf('midD', 'D'), E = await resumeOf('midE', 'E'), Fp = await resumeOf('midF', 'F');
  const live = o => o.rs1.filter(x => /-\?-|-L-|live/.test(String(x.g)) || x.h === 'G' || x.a === 'G');
  const cmp = (a, b) => ({ day1: a.h1 === b.h1, day2: a.h2 === b.h2, n1: [a.n1, b.n1], n2: [a.n2, b.n2], roundRng: [a.round.map(x => x.rng), b.round.map(x => x.rng)], roundRngSame: JSON.stringify(a.round.map(x => x.rng)) === JSON.stringify(b.round.map(x => x.rng)), myGameSame: JSON.stringify(pick(live(a), BASE)) === JSON.stringify(pick(live(b), BASE)), diff1: firstDiff(pick(a.rs1, BASE), pick(b.rs1, BASE)) });
  out.facts = { rngA0, clkA0, rngB0, rngAt4, clkAt4, midMetaRng: B.midMeta.rng, midMetaClock: B.midMeta.clock, midRngIsAt4: B.midMeta.rng === rngAt4, midRngIsStart: B.midMeta.rng === rngA0, k: B.k, done: [A.done, B.done, C.done, D.done, E.done, Fp.done], err: [A.err, B.err, C.err, D.err, E.err, Fp.err], clkA_LS: A.clkLiveStart };
  out.cmp = { A_vs_B: cmp(A, B), A_vs_C: cmp(A, C), B_vs_C: cmp(B, C), A_vs_D: cmp(A, D), A_vs_E: cmp(A, E), A_vs_F: cmp(A, Fp) };
  const gdiff = (a, b) => Object.keys(Object.assign({}, a, b)).filter(k => a[k] !== b[k]).map(k => [k, a[k] || 0, b[k] || 0]);
  out.games = { A_vs_B_day1: gdiff(A.g1, B.g1), A_vs_B_day2: gdiff(A.g2, B.g2), B_vs_C_day1: gdiff(B.g1, C.g1), A_vs_D_day1: gdiff(A.g1, D.g1), A_vs_E_day1: gdiff(A.g1, E.g1), A_vs_F_day1: gdiff(A.g1, Fp.g1), A_vs_E_day2: gdiff(A.g2, E.g2), A_vs_F_day2: gdiff(A.g2, Fp.g2) };
  out.rng = { A: { opened: A.rngOpened, liveStart: A.rngLiveStart, round: A.round }, B: { opened: B.rngOpened, liveStart: B.rngLiveStart, round: B.round }, C: { opened: C.rngOpened, liveStart: C.rngLiveStart, round: C.round }, D: { opened: D.rngOpened, liveStart: D.rngLiveStart, round: D.round, warn: D.loadWarnings }, E: { opened: E.rngOpened, liveStart: E.rngLiveStart, round: E.round, warn: E.loadWarnings }, F: { opened: Fp.rngOpened, liveStart: Fp.rngLiveStart, round: Fp.round, warn: Fp.loadWarnings }, Bwarn: B.loadWarnings };
  console.log('GAMES', JSON.stringify(out.games).slice(0, 1500)); console.log('RNG', JSON.stringify(out.rng).slice(0, 1500));
  for (const [k2, v] of Object.entries(out.cmp)) console.log('CMP', k2, JSON.stringify({ ...v, roundRng: undefined }).slice(0, 600));
  console.log('FACTS', JSON.stringify(out.facts).slice(0, 800)); put(); console.log('I123_PROBE_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); out.err = String(e.stack).slice(0, 800); put(); process.exit(1); });
