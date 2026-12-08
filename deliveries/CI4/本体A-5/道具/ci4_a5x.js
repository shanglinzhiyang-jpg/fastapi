// CI4 本体A-5 の追加の確かめ（ヘッドレス）。本体A-4 の審査 A4-T12 の新しい指摘1 を受けて足した。**本体A-5 の合格の基準（計画 §2）には入れない**（結果は計画 §5 と報告に別に書く）。
// 書いた時刻はファイルの保存の時刻を見ること。
// node ci4_a5x.js <headlessDir> <out.json> [--seed 31]
//   x1：shadow で、試合采配の前に1日進めて記録を作る → liveStart → 5 イニングの頭まで進める → liveRestoreInning（2回表の頭から、rng same）
//       → 20 命令進める → liveAbort。liveAbort のあとの記録（records と summary）が、liveStart の前の記録と JSON で同じか。
//       審査の読み：headless157 では liveRestoreInning が新しい試合采配に元の pre を付けなおすが、その印の gen は再開のときの reset より前の物なので、
//       liveAbort の rollback が gen のちがいで記録を空にする。headless158（E1）では reset が起きないので、もどるはず（ここで確かめる）。
//   ・ゲームの関数は包まない。試合采配の失敗のもどし（_liveFail）の道は、失敗を起こす方法が無いので試さない（報告に「試していない」と書く）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), PARTS = (opt('parts') || 'xi,t3b,t6b,ri').split(','), has = p => PARTS.includes(p);
const run = (H, command, args) => H.run({ command, args: args || {} });
const ecode = r => r && r.ok === false && r.error ? r.error.code : null;
const hh = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const fresh = async () => { const H = new DotHeadless({ seed, quiet: true }); const r = await run(H, 'newSeason', { team: 'G' }); if (r.ok === false) throw new Error('newSeason ' + JSON.stringify(r.error)); return H; };
const shadowOn = async H => { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); };
const readAll = async H => { const f = await run(H, 'getCi4Shadow', { limit: 500, offset: 0 }); if (!f.ok) throw new Error('getCi4Shadow ' + JSON.stringify(f.error)); let recs = f.records.slice();
  for (let off = 500; off < f.total; off += 500) { const p = await run(H, 'getCi4Shadow', { limit: 500, offset: off }); recs = recs.concat(p.records); }
  return { summary: f.summary, total: f.total, records: recs }; };
const totalOf = async H => { const f = await run(H, 'getCi4Shadow', { limit: 1, offset: 0 }); return f.ok ? f.total : -1; };
const liveTo = async (H, pred, max, cmd) => { let r = null; for (let i = 0; i < (max || 400); i++) { if (pred && pred(r, i)) return { r, i, stop: true }; r = await run(H, 'liveCommand', { command: cmd ? cmd(r) : {} }); if (r.ok === false || r.done) return { r, i, stop: false }; } return { r, i: max, stop: false }; };
const startLive = async H => { let ls = await run(H, 'liveStart', { notify: ['every'] }); for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && ecode(ls) !== 'NO_GAME') break; await run(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: ['every'] }); } return ls; };
const hasCi4m = x => !!(x && x.base && Object.prototype.hasOwnProperty.call(x.base, 'ci4m'));
const innN = H => { try { return (H._live && H._live.innings || []).length; } catch (e) { return 0; } };
const innerMark = H => { try { return !!(H._live && H._live.base && H._live.base.ci4m); } catch (e) { return null; } };

(async () => {
  const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 });
  const P0 = await readAll(H), j0 = hh(JSON.stringify(P0.records)), s0 = hh(JSON.stringify(P0.summary));
  const ls = await startLive(H);
  if (ls.ok === false || ls.done) { C('A5-X1', 'liveRestoreInning のあとの liveAbort', 'UNV', { why: '試合采配を始められなかった' }); }
  else {
    await liveTo(H, () => innN(H) >= 5, 300); const n1 = await totalOf(H);
    const ri = await run(H, 'liveRestoreInning', { inning: 2, half: 'top', rng: 'same' }); const n2 = await totalOf(H);
    await liveTo(H, (r, i) => i >= 20, 30); const n3 = await totalOf(H);
    const ab = await run(H, 'liveAbort', {}); const PA = await readAll(H);
    const v = { before: { total: P0.total, records: j0, summary: s0 }, atRestore: { beforeRestore: n1, afterRestore: n2, after20: n3 }, restore: { ok: ri.ok !== false, err: ri.ok === false ? ri.error : null },
      abort: { ok: ab.ok !== false, err: ab.ok === false ? ab.error : null }, afterAbort: { total: PA.total, records: hh(JSON.stringify(PA.records)), summary: hh(JSON.stringify(PA.summary)) } };
    v.sameRecords = v.afterAbort.records === j0; v.sameSummary = v.afterAbort.summary === s0;
    R.data.x1 = v;
    C('A5-X1', 'liveRestoreInning（rng same）→ 20 命令 → liveAbort のあとの記録と要約が、liveStart の前と JSON で同じ（合格の基準の外の追加の確かめ）', ri.ok !== false && ab.ok !== false ? (v.sameRecords && v.sameSummary) : 'UNV', v);
  }
  put(); console.log('CI4A5X_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
