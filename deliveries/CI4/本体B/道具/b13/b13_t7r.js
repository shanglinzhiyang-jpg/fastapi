// CI4 本体B-1-3 の D1（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §3 の D1・§5 の B13-T7）。b12_t7r.js の写し。ゲームのコードは変えない
// （leadCommit を外から包んで、試合ごとの最初の球の lg を読むだけ。観察 E では、道具の側でヘッドレスの _day を包む）。
//   A：newSeason（種 --seed、巨人）→ shadow → advanceGames --pre → 生中継を最後まで。
//   R：A と同じに始めて、生中継のイニングが5つになるまで進め、liveRestoreInning（2回表・rng 'same'）→ 最後まで。
//   判定（B13-T7 の D1）：生中継を始めたあとに増えた shadow の記録を、**欄 us を除いた全部の欄**で比べる（us は評価にかかった時間＝生の時計の値なので除く。
//     除いた欄の名前を出力に書く）。us が全部の記録にあるかも数える。あわせて、試合ごとの最初の球の lg、セーブの文字の sha256、増えた記録の数、最後まで進んだこと、包みの誤り 0。
//     参考：全部の欄（us をふくむ）の比べの結果も書く（判定に使わない）。
//   観察 E（判定に使わない。計画 §1 の「残る弱いところ」）：A と同じに始め、自分の試合が終わって、その日のほかの試合を進める直前（ヘッドレスの _day の前）に、
//     セーブの文字を書き出して読みこむ（ブラウザで「自分の試合のあとにセーブして読みこみなおし、それから日を進める」形をまねる）。
//     試合ごとの最初の球の lg を A と比べ、ちがう試合の数・鍵・相対の差の最大を書く。読みこみが起きなかったら（その日に自分の試合のあと _day が呼ばれない形）「未確認」。
// node b13_t7r.js <headlessDir> <out.json> [--seed 31] [--pre 2] [--noE]。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), [hd, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const seed = Number(opt('seed', 31)), pre = Number(opt('pre', 2)), doE = !a.includes('--noE');
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const EXCL = ['us'];
const strip = x => { const y = {}; for (const k of Object.keys(x)) if (!EXCL.includes(k)) y[k] = x[k]; return JSON.stringify(y); };
const readAll = async H => { const f = must(await run(H, 'getCi4Shadow', { limit: 500, offset: 0 }), 'getCi4Shadow'); let recs = f.records.slice();
  for (let off = 500; off < f.total; off += 500) { const p = must(await run(H, 'getCi4Shadow', { limit: 500, offset: off }), 'getCi4Shadow'); recs = recs.concat(p.records); }
  return { summary: f.summary, total: f.total, records: recs }; };
const HOOK = `(function(){ if (window.__B13R) return; const o = leadCommit; const W = window.__B13R = { list: [], seen: new WeakSet(), err: 0 };
  leadCommit = function (st) { try { const g = st && st.g; if (g && typeof g === 'object' && !W.seen.has(g) && st.ctx && st.ctx.N) { W.seen.add(g); let lg = null;
      try { const v = CI4SH_API._test.view(st, null, null); lg = v && v.lg ? JSON.parse(JSON.stringify(v.lg)) : null; } catch (e) { W.err++; lg = null; }
      W.list.push({ key: g.final && g.final.key != null ? String(g.final.key) : null, done: st.ctx.S ? st.ctx.S.done : null, lg }); } } catch (e) { W.err++; } return o.apply(this, arguments); }; })()`;
const inn = H => { try { return (H._live && H._live.innings || []).length; } catch (e) { return 0; } };
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 1500); i++) { if (pred && pred()) return r; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return r; } return r; };
async function path1(kind) {
  const H = new DotHeadless({ seed, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'newSeason'); must(await run(H, 'setCi4Mode', { mode: 'shadow' }), 'setCi4Mode');
  if (pre > 0) must(await run(H, 'advanceGames', { n: pre }), 'advanceGames'); H.ev(HOOK);
  const P0 = await readAll(H), preKeys = new Set(P0.records.map(r => r.key)); must(await run(H, 'liveStart', { notify: ['every'] }), 'liveStart');
  let ri = null, reload = { armed: false, done: 0, err: null };
  if (kind === 'R') { await liveTo(H, () => inn(H) >= 5, 400); ri = await run(H, 'liveRestoreInning', { inning: 2, half: 'top', rng: 'same' }); if (ri.ok === false) return { err: ri.error }; }
  if (kind === 'E') { const tmp = outF + '.e_save.json', day0 = H._day;
    H._day = function () { if (reload.armed) { reload.armed = false; try { fs.writeFileSync(tmp, H.saveText()); H.loadSave(tmp); reload.done++; } catch (e) { reload.err = String(e && e.message || e); } }
      return day0.apply(this, arguments); };
    reload.armed = true; }
  const r = await liveTo(H, null, 1500); const W = H.ev('window.__B13R');
  if (kind === 'E') { try { fs.unlinkSync(outF + '.e_save.json'); } catch (e) { }
    return { done: !!(r && r.done), liveErr: r && r.ok === false ? r.error : null, reload, round: r && r.game ? r.game.round : null, lg: W.list, hookErr: W.err }; }
  const P1 = await readAll(H), added = P1.records.filter(x => !preKeys.has(x.key));
  return { done: !!(r && r.done), liveErr: r && r.ok === false ? r.error : null, restored: ri ? { inning: ri.restoredInning, rng: ri.rng } : null, pre: P0.total, total: P1.total, added, dropped: P1.summary && P1.summary.dropped,
    round: r && r.game ? r.game.round : null, lg: W.list, hookErr: W.err, save: sha(H.saveText()) };
}
const firstDiff = (xa, xr) => { for (let i = 0; i < Math.max(xa.length, xr.length); i++) if (xa[i] !== xr[i]) return { i, a: (xa[i] || '').slice(0, 600), r: (xr[i] || '').slice(0, 600) }; return null; };
(async () => {
  const A = await path1('A'), R = await path1('R'), o = { hd: path.basename(hd), seed, pre, excluded: EXCL };
  if (A.err || R.err) { o.err = A.err || R.err; o.st = 'UNVERIFIED'; }
  else {
    const sa = A.added.map(strip), sr = R.added.map(strip), f1 = firstDiff(sa, sr);
    const ja = A.added.map(x => JSON.stringify(x)), jr = R.added.map(x => JSON.stringify(x)), fFull = firstDiff(ja, jr);
    const keyN = {}; for (let i = 0; i < Math.max(A.added.length, R.added.length); i++) { const p = A.added[i] || {}, q = R.added[i] || {};
      for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) if (JSON.stringify(p[k]) !== JSON.stringify(q[k])) keyN[k] = (keyN[k] || 0) + 1; }
    const usA = A.added.filter(x => x.us != null).length, usR = R.added.filter(x => x.us != null).length;
    const lastR = new Map(); for (const e of R.lg) lastR.set(e.key, e.lg);
    const lgBad = A.lg.filter(e => JSON.stringify(e.lg) !== JSON.stringify(lastR.has(e.key) ? lastR.get(e.key) : '無い')).map(e => ({ key: e.key, a: e.lg, r: lastR.get(e.key) }));
    const keysNull = A.lg.filter(e => e.key == null).length;
    o.v = { done: [A.done, R.done], restored: R.restored, pre: [A.pre, R.pre], total: [A.total, R.total], added: [A.added.length, R.added.length],
      shaWithoutUs: [sha(sa.join('\n')), sha(sr.join('\n'))], firstDiffWithoutUs: f1, usPresent: [usA, usR],
      dropped: [A.dropped, R.dropped], lgGames: [A.lg.length, R.lg.length], lgWithValue: A.lg.filter(e => e.lg).length, lgKeyNull: keysNull, lgBad: lgBad.slice(0, 5), lgBadN: lgBad.length,
      hookErr: [A.hookErr, R.hookErr], save: [A.save, R.save], liveErr: [A.liveErr, R.liveErr], round: [A.round, R.round] };
    o.ref = { fullJsonSame: !fFull && ja.length === jr.length, diffKeysFull: keyN, firstDiffFull: fFull ? { i: fFull.i } : null };
    o.st = A.done && R.done && A.added.length > 0 && A.added.length === R.added.length && !f1 && lgBad.length === 0 && A.lg.length > 0 && keysNull === 0
      && A.hookErr === 0 && R.hookErr === 0 && A.save === R.save ? 'PASS' : 'FAIL';
  }
  if (doE && !A.err) {
    const E = await path1('E'); const mA = new Map(); for (const e of A.lg) mA.set(e.key, e);
    const diffs = []; let common = 0, onlyE = 0;
    for (const e of E.lg) { const p = mA.get(e.key); if (!p) { onlyE++; continue; } common++; if (JSON.stringify(p.lg) !== JSON.stringify(e.lg)) {
      let rel = 0; const per = {}; for (const k of ['bb', 'k', 'hbp', 'hr', 'babip']) { const x = p.lg && p.lg[k], y = e.lg && e.lg[k]; const d = Number.isFinite(x) && Number.isFinite(y) && x !== 0 ? Math.abs(y - x) / Math.abs(x) : null; per[k] = d; if (d != null) rel = Math.max(rel, d); }
      diffs.push({ key: e.key, done: e.done, paA: p.lg && p.lg.pa, paE: e.lg && e.lg.pa, maxRel: rel, rel: per }); } }
    const st = !E.done || E.reload.done !== 1 || E.reload.err ? '未確認' : '観察した';
    o.E = { st, done: E.done, reload: E.reload, liveErr: E.liveErr, round: E.round, ownRoundA: A.round, gamesE: E.lg.length, common, onlyE, differ: diffs.length,
      maxRel: diffs.reduce((m, d) => Math.max(m, d.maxRel), 0), diffs: diffs.slice(0, 20), hookErr: E.hookErr };
  }
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log(o.st, 'B13-T7r', JSON.stringify(o.v || o.err).slice(0, 1500));
  if (o.E) console.log('OBS_E', o.E.st, JSON.stringify({ reload: o.E.reload, round: o.E.round, gamesE: o.E.gamesE, common: o.E.common, differ: o.E.differ, maxRel: o.E.maxRel, first: o.E.diffs[0] || null }).slice(0, 1200));
  console.log('B13T7R_DONE'); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); fs.writeFileSync(outF, JSON.stringify({ err: String(e && e.stack || e), st: 'UNVERIFIED' })); process.exit(1); });
