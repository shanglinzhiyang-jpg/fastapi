// 参考の写し（判定に使わない。b12_t7r.js の結果を見たあとで書いた）：B12-T7r が両方の版で FAIL になった。記録の欄 us（評価にかかった時間。ヘッドレスは window.__rawNow の生の時計で測る＝時計の値）を、
// 道具が「全部の JSON」に入れて比べていたため。この写しは、ちがう欄の名前を数え、us だけを除いた比べも出す。ゲームのコードは変えない。判定（b12_judge.py）は元の b12_t7r.js の結果のまま。
// CI4 本体B-1-2 B12-T7 の追加（計画 deliveries/CI4/本体B/CI4_BODY_B12_PLAN.md §5 の B12-T7「イニングの保存から再開した試合の記録の lg と評価が、止めずに進めたときと同じ」）。
// shadow の記録はセーブに入らない（メモリだけ）ので、記録どうしを直接比べる。ゲームのコードは変えない（leadCommit を外から包んで、試合ごとの最初の球の lg を読むだけ）。
//   A：newSeason（種 --seed、巨人）→ shadow → advanceGames --pre → 生中継を最後まで。
//   R：A と同じに始めて、生中継のイニングが5つになるまで進め、liveRestoreInning（2回表・rng 'same'。本体A-3 の A3-T5c・本体A-5 と同じ）→ 最後まで。
//   比べる：生中継を始めたあとに増えた shadow の記録（鍵・値の全部の JSON）、試合ごとの最初の球の lg（同じ試合の鍵で、R は最後に読んだ値）、セーブの文字の sha256。
// node b12_t7r.js <headlessDir> <out.json> [--seed 31] [--pre 2]。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), [hd, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const seed = Number(opt('seed', 31)), pre = Number(opt('pre', 2));
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const readAll = async H => { const f = must(await run(H, 'getCi4Shadow', { limit: 500, offset: 0 }), 'getCi4Shadow'); let recs = f.records.slice();
  for (let off = 500; off < f.total; off += 500) { const p = must(await run(H, 'getCi4Shadow', { limit: 500, offset: off }), 'getCi4Shadow'); recs = recs.concat(p.records); }
  return { summary: f.summary, total: f.total, records: recs }; };
const HOOK = `(function(){ if (window.__B12R) return; const o = leadCommit; const W = window.__B12R = { list: [], seen: new WeakSet(), err: 0 };
  leadCommit = function (st) { try { const g = st && st.g; if (g && typeof g === 'object' && !W.seen.has(g) && st.ctx && st.ctx.N) { W.seen.add(g); let lg = null;
      try { const v = CI4SH_API._test.view(st, null, null); lg = v && v.lg ? JSON.parse(JSON.stringify(v.lg)) : null; } catch (e) { W.err++; lg = null; }
      W.list.push({ key: g.final && g.final.key != null ? String(g.final.key) : null, lg }); } } catch (e) { W.err++; } return o.apply(this, arguments); }; })()`;
const inn = H => { try { return (H._live && H._live.innings || []).length; } catch (e) { return 0; } };
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 1500); i++) { if (pred && pred()) return r; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return r; } return r; };
async function path1(restore) {
  const H = new DotHeadless({ seed, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'newSeason'); must(await run(H, 'setCi4Mode', { mode: 'shadow' }), 'setCi4Mode');
  if (pre > 0) must(await run(H, 'advanceGames', { n: pre }), 'advanceGames'); H.ev(HOOK);
  const P0 = await readAll(H), preKeys = new Set(P0.records.map(r => r.key)); must(await run(H, 'liveStart', { notify: ['every'] }), 'liveStart');
  let ri = null;
  if (restore) { await liveTo(H, () => inn(H) >= 5, 400); ri = await run(H, 'liveRestoreInning', { inning: 2, half: 'top', rng: 'same' }); if (ri.ok === false) return { err: ri.error }; }
  const r = await liveTo(H, null, 1500); const P1 = await readAll(H), added = P1.records.filter(x => !preKeys.has(x.key)), W = H.ev('window.__B12R');
  return { done: !!(r && r.done), liveErr: r && r.ok === false ? r.error : null, restored: ri ? { inning: ri.restoredInning, rng: ri.rng } : null, pre: P0.total, total: P1.total, added, dropped: P1.summary && P1.summary.dropped,
    lg: W.list, hookErr: W.err, save: sha(H.saveText()) };
}
(async () => {
  const A = await path1(false), R = await path1(true), o = { hd: path.basename(hd), seed, pre };
  if (A.err || R.err) { o.err = A.err || R.err; o.st = 'UNVERIFIED'; }
  else {
    const ja = A.added.map(x => JSON.stringify(x)), jr = R.added.map(x => JSON.stringify(x)); let first = null;
    for (let i = 0; i < Math.max(ja.length, jr.length); i++) if (ja[i] !== jr[i]) { first = { i, a: (ja[i] || '').slice(0, 400), r: (jr[i] || '').slice(0, 400) }; break; }
    const lastR = new Map(); for (const e of R.lg) lastR.set(e.key, e.lg);
    const lgBad = A.lg.filter(e => JSON.stringify(e.lg) !== JSON.stringify(lastR.has(e.key) ? lastR.get(e.key) : '無い')).map(e => ({ key: e.key, a: e.lg, r: lastR.get(e.key) }));
    const withLg = A.lg.filter(e => e.lg).length;
    o.v = { done: [A.done, R.done], restored: R.restored, pre: [A.pre, R.pre], total: [A.total, R.total], added: [A.added.length, R.added.length], addedSha: [sha(ja.join('\n')), sha(jr.join('\n'))], firstDiff: first,
      dropped: [A.dropped, R.dropped], lgGames: [A.lg.length, R.lg.length], lgWithValue: withLg, lgBad: lgBad.slice(0, 5), lgBadN: lgBad.length, hookErr: [A.hookErr, R.hookErr], save: [A.save, R.save], liveErr: [A.liveErr, R.liveErr] };
    const strip = x => { const y = Object.assign({}, x); Reflect.deleteProperty(y, 'us'); return JSON.stringify(y); };
    const keyN = {}; let nDiff = 0; for (let i = 0; i < Math.max(A.added.length, R.added.length); i++) { const p = A.added[i] || {}, q = R.added[i] || {}; let d = false;
      for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) if (JSON.stringify(p[k]) !== JSON.stringify(q[k])) { keyN[k] = (keyN[k] || 0) + 1; d = true; } if (d) nDiff++; }
    const sa = A.added.map(strip), sr = R.added.map(strip); let first2 = null; for (let i = 0; i < Math.max(sa.length, sr.length); i++) if (sa[i] !== sr[i]) { first2 = { i, a: (sa[i] || '').slice(0, 600), r: (sr[i] || '').slice(0, 600) }; break; }
    const usA = A.added.filter(x => x.us != null).length, usR = R.added.filter(x => x.us != null).length;
    o.ref = { diffKeys: keyN, recordsDiffering: nDiff, usPresent: [usA, usR], sameWithoutUs: !first2 && sa.length === sr.length, firstDiffWithoutUs: first2, shaWithoutUs: [sha(sa.join('\n')), sha(sr.join('\n'))] };
    o.st = A.done && R.done && A.added.length > 0 && !first && lgBad.length === 0 && A.lg.length > 0 && A.hookErr === 0 && R.hookErr === 0 && A.save === R.save ? 'PASS' : 'FAIL';
  }
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log(o.st, 'B12-T7r', JSON.stringify(o.v || o.err).slice(0, 600)); console.log('REF', JSON.stringify(o.ref || null).slice(0, 1500)); console.log('B12T7R_REF_DONE'); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); fs.writeFileSync(outF, JSON.stringify({ err: String(e && e.stack || e), st: 'UNVERIFIED' })); process.exit(1); });
