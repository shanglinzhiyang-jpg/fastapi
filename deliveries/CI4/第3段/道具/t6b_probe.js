// CI4 第3段.1 S3-T6b-mid・S3-T5 の原因の調べ（判定に使わない）。書いた時刻はファイルの保存の時刻を見ること。
// node t6b_probe.js <新 headlessDir> <前 headlessDir> <作業フォルダ> <out.json>
//   (1) 試合采配の試合の記録（N.plog の G）：試合ID・ホーム・ビジター・日が付くか（いまの版でも前の版でも）。行の bat/fld。
//   (2) 試合の途中のセーブ（ilsSave、3回表の頭）から続けたときと、そのまま最後まで進めたときで、その試合とあくる日の列（前からある欄）が同じか：
//       前の版だけ（oo）・新しい版だけ（nn）・そのまま（refO・refN）。
const fs = require('fs'), path = require('path');
const [hdNew, hdOld, wd, outF] = process.argv.slice(2);
const NEW = require(path.resolve(hdNew) + '/headless-api.js').DotHeadless, OLD = require(path.resolve(hdOld) + '/headless-api.js').DotHeadless;
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const V = H => H._live && H._live.V;
const Yof = H => { const N = H._N(); return N.plog && N.plog.y ? N.plog.y[String(N.S.y)] : null; };
const BASE = ['g', 'd', 'h', 'a', 'pid', 'cid', 'bid', 'pa', 'inn', 'bottom', 'outs', 'run', 'side', 'diff', 'pc', 't', 'z', 'rt', 'rz', 'k', 'c', 'b', 's', 'ibb'];
const pick = (rs, ks) => rs.map(r => ks.map(k => r[k] === undefined ? null : r[k]));
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) return { i, a: x[i] === undefined ? null : x[i], b: y[i] === undefined ? null : y[i] }; return null; };
function rows(H) { const N = H._N(), Cc = H.ev('plogCols')(N, N.S.y), f = H.ev('plogRow'); if (!Cc) return []; const all = []; for (let i = 0; i < Cc.np; i++) all.push(f(Cc, i)); return all; }
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 600); i++) { if (pred && pred(r)) return r; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return r; } return r; };
const atInn4 = r => r && r.decision && r.decision.inning >= 4;
const Gsum = G => G && { g: G.g, d: G.d, h: G.h, a: G.a, n: G.n, sl: G.s ? G.s.length : 0, x: typeof G.x === 'string' ? G.x.length : null, xo: G.xo, xb: G.xb };
const qGames = H => { const Y = Yof(H); return Y ? Y.g.filter(G => G && /-\?-/.test(G.g)).map(Gsum) : null; };
const hist = H => { try { const N = H._N(), Z = N.tm && N.tm.y ? N.tm.y[String(N.S.y)] : null; return Z ? Object.keys(Z).slice(0, 12) : null; } catch (e) { return String(e); } };
async function base(Ctor, f) { const H = new Ctor({ seed: 21, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'ns'); must(await run(H, 'advanceGames', { n: 2 }), 'adv'); must(await run(H, 'exportSave', { path: f }), 'exp'); return H; }
async function opened(Ctor, f) { const H = new Ctor({ seed: 21, quiet: true }); must(await run(H, 'loadSave', { path: f }), 'load ' + f); return H; }
async function ilsSaveTo(H, f) { const k = V(H).ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom); let saved = null; const g0 = H.G.save; H.G.save = async () => { saved = H.saveText(); return true; }; try { await H.ev('ilsSave')(V(H), k); } finally { H.G.save = g0; } fs.writeFileSync(f, saved); return k; }
const out = {}; const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
(async () => {
  fs.mkdirSync(wd, { recursive: true }); const F = n => path.join(wd, 'p6_' + n + '.json');
  await base(NEW, F('f0n')); await base(OLD, F('f0o'));
  // そのまま最後まで → あくる日
  const straight = async (Ctor, f, nm) => { const H = await opened(Ctor, f); let r = must(await run(H, 'liveStart', { notify: ['every'] }), nm + ' liveStart'); r = await liveTo(H, null, 1200); const done = !!(r && r.done); const q1 = qGames(H), rs1 = rows(H); must(await run(H, 'advanceGames', { n: 1 }), nm + ' adv1'); const q2 = qGames(H), rs2 = rows(H); return { done, q1, q2, n1: rs1.length, rs1, rs2, err: (H.errors || []).length }; };
  // 4回表の頭まで → ilsSave（3回表の頭）→ 同じ版（または別の版）で開いて続ける → あくる日
  const viaSave = async (C1, C2, f, nm) => { let H = await opened(C1, f); let r = must(await run(H, 'liveStart', { notify: ['every'] }), nm + ' liveStart'); r = await liveTo(H, atInn4); const qAt4 = qGames(H); const k = await ilsSaveTo(H, F(nm + '_mid')); H = await opened(C2, F(nm + '_mid'));
    r = must(await run(H, 'liveStart', { notify: ['every'] }), nm + ' resume'); const at = r.decision ? [r.decision.inning, r.decision.half, r.decision.outs] : null; r = await liveTo(H, null, 1200); const done = !!(r && r.done); const q1 = qGames(H), rs1 = rows(H);
    must(await run(H, 'advanceGames', { n: 1 }), nm + ' adv1'); const q2 = qGames(H), rs2 = rows(H); return { k, at, done, qAt4, q1, q2, n1: rs1.length, rs1, rs2, err: (H.errors || []).length }; };
  const refO = await straight(OLD, F('f0o'), 'refO'), refN = await straight(NEW, F('f0n'), 'refN');
  const oo = await viaSave(OLD, OLD, F('f0o'), 'oo'), nn = await viaSave(NEW, NEW, F('f0n'), 'nn'), no = await viaSave(NEW, OLD, F('f0n'), 'no'), on = await viaSave(OLD, NEW, F('f0o'), 'on');
  const sm = (o) => ({ k: o.k, at: o.at, done: o.done, err: o.err, qAt4: o.qAt4, q1: o.q1, q2: o.q2, n1: o.n1, n2: o.rs2.length });
  out.paths = { refO: sm(refO), refN: sm(refN), oo: sm(oo), nn: sm(nn), no: sm(no), on: sm(on) };
  const live = (o) => o.rs1.filter(x => /-\?-/.test(x.g));
  out.liveRowSample = live(refN).slice(0, 2);
  out.liveRowsHaveTeam = { refN: live(refN).filter(x => x.h || x.a || x.bat || x.fld).length, refNn: live(refN).length };
  const cmp = (a, b, nm) => { out.cmp = out.cmp || {}; out.cmp[nm] = { live: same(pick(live(a), BASE), pick(live(b), BASE)), liveN: [live(a).length, live(b).length], day1: same(pick(a.rs1, BASE), pick(b.rs1, BASE)), day2: same(pick(a.rs2, BASE), pick(b.rs2, BASE)), diff2: firstDiff(pick(a.rs2, BASE), pick(b.rs2, BASE)), diffLive: firstDiff(pick(live(a), BASE), pick(live(b), BASE)) }; console.log('CMP', nm, JSON.stringify(out.cmp[nm]).slice(0, 700)); };
  cmp(refO, refN, 'refO_vs_refN'); cmp(oo, refO, 'oo_vs_refO'); cmp(nn, refN, 'nn_vs_refN'); cmp(nn, oo, 'nn_vs_oo'); cmp(no, refO, 'no_vs_refO'); cmp(no, oo, 'no_vs_oo'); cmp(on, oo, 'on_vs_oo');
  const ADD = ['hx', 'at', 'az', 'it', 'iz', 'src', 'rej'];
  out.liveAdd = { refN: live(refN).filter(x => x.hx === 1).length, nn: live(nn).filter(x => x.hx === 1).length, on: live(on).filter(x => x.hx === 1).length, onN: live(on).length, onSameAddAsRefN: same(pick(live(on), ADD), pick(live(refN), ADD)), nnSameAddAsRefN: same(pick(live(nn), ADD), pick(live(refN), ADD)) };
  console.log('LIVEADD', JSON.stringify(out.liveAdd)); console.log('PATHS', JSON.stringify(out.paths).slice(0, 1500)); put(); console.log('T6B_PROBE_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); out.err = String(e.stack).slice(0, 800); put(); process.exit(1); });
