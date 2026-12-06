// P6.1 CE-039 の参考：bp7_years.js と同じ。環境変数 BPY_MODE=legacy のときだけ physics-v1 を選ばない（legacy のまま同じ3シーズンのヒープ・セーブの大きさを測る）。legacy では BP7-40 は意味がない（モードの確かめで FAIL になる）
// P6：BP-137（複数シーズンのメモリ・保存の大きさの推移）・BP-141（公式成績の年度の更新のあとも、物理のログ・セーブの版が保たれる）
// node --expose-gc bp7_years.js <headless> <workDir> <out.json> [seasons=3] [seed=61]
// physics-v1 のペナントを、AI DIRECT COMMAND（ai-direct.js：コマンドライン ai-manager.mjs と同じ処理）でシーズンの終わり → オフ → 次の年の開幕の前、をくり返す
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hd, wdir, outF, nsA, seedA] = process.argv.slice(2); const NS = +nsA || 3, SEED = +seedA || 61;
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const HD = path.resolve(hd), { DotHeadless } = require(HD + '/headless-api.js'), { AiDirect } = require(HD + '/ai-direct.js');
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v).slice(0, 3000)}`); fs.writeFileSync(outF, JSON.stringify({ R }, null, 1)); };
const mem = () => { if (global.gc) { global.gc(); global.gc(); } const m = process.memoryUsage(); return { heapMB: +(m.heapUsed / 1048576).toFixed(1), rssMB: +(m.rss / 1048576).toFixed(1) }; };
const f = path.join(wdir, 'pv.json');
(async () => {
  const t0 = Date.now();
  { const H = new DotHeadless({ seed: SEED, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason');
    if (process.env.BPY_MODE !== 'legacy') { r = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!r.ok) throw new Error('mode'); } r = await H.run({ command: 'exportSave', args: { path: f } }); if (!r.ok) throw new Error('exportSave ' + JSON.stringify(r)); }
  const rows = []; let fails = [];
  const look = async () => { const H = new DotHeadless({ seed: SEED, quiet: true }); const l = await H.run({ command: 'loadSave', args: { path: f } }); const st = await H.run({ command: 'getPhysicsStatus' }); const N = H._N(); H._act();
    return { load: l.ok, y: H._y(N), done: N.S ? N.S.done : 0, phase: (N.S && N.S.phase) || null, // 開幕の前（試合が0）のペナントは N.S がない
      mode: st.mode, modeOk: st.modeOk, saveVer: st.saveVer, commit: st.commitModel, play: st.play, physics: st.physics, shadow: st.model, bpMode: N.bpMode, bpModeVer: N.bpModeVer, saveBytes: fs.statSync(f).size, years: Object.keys((N.hist && N.hist.y) || {}).length }; };
  rows.push({ step: 'start', ...(await look()), ...mem(), sec: 0 });
  for (let k = 1; k <= NS; k++) {
    const D = new AiDirect({ save: f, mode: 'continuous' });
    let ts = Date.now(), r, n = 0; do { r = await D.run('advance', { save: f, mode: 'continuous', until: 'season-end', report: 'none' }); n++; } while (r.ok && r.stopReason !== 'season-end' && n < 30);
    if (!r.ok) fails.push({ k, step: 'season', err: JSON.stringify(r.error || r).slice(0, 300) });
    const secS = (Date.now() - ts) / 1000; const a = await look(); rows.push({ step: `season${k}-end`, ...a, ...mem(), sec: +secS.toFixed(1), stop: r.stopReason, calls: n });
    ts = Date.now(); let ph = null; n = 0; for (; n < 40; n++) { r = await D.run('offseason', { save: f, mode: 'continuous', _: ['advance'], until: 'opening' }); ph = r.phase || (r.status && r.status.phase) || ph; if (!r.ok || ph === 'regularSeason' || ph === 'preseason' || /opening/.test(String(r.stopReason || ''))) break; }
    if (!r.ok) fails.push({ k, step: 'offseason', err: JSON.stringify(r.error || r).slice(0, 300) });
    const b = await look(); rows.push({ step: `year${k + 1}-opening`, ...b, ...mem(), sec: +((Date.now() - ts) / 1000).toFixed(1), stop: r.stopReason, phaseOut: ph, calls: n + 1 });
  }
  // 最後の年に数日進めて、物理の記録がその年のものとして増え、版が同じか
  const H = new DotHeadless({ seed: SEED, quiet: true }); await H.run({ command: 'loadSave', args: { path: f } }); const a1 = await H.run({ command: 'advanceGames', args: { n: 3 } });
  const sm = await H.run({ command: 'getPhysicsSummary' }); const cl = await H.run({ command: 'getContactLog', args: { limit: 3 } }); H._act(); const lg = H.ev('BP2_S.log') || []; const last = lg[lg.length - 1] || {};
  const after = { adv: a1.ok, n: sm.n, model: sm.model, physics: sm.physics, play: sm.play && sm.play.model, commit: sm.commit && sm.commit.model, since: sm.since, lastY: last.y, y: H._N().S.y, logOk: cl.ok };
  console.log(JSON.stringify(rows, null, 0));
  const y0 = rows[0].y, yN = rows[rows.length - 1].y;
  T('BP7-40', `BP-141：physics-v1 のまま ${NS} シーズン（シーズンの終わり → オフ → 次の年の開幕の前）。年度が変わっても、セーブのモード（physics-v1）と版（bpModeVer）・物理の各部の版が同じで、エラーにならない。次の年に進めた物理の記録はその年のもの`,
    !fails.length && yN === y0 + NS && rows.every(x => x.load && x.mode === 'physics-v1' && x.modeOk && x.bpModeVer === rows[0].bpModeVer && x.commit === rows[0].commit && x.play === rows[0].play && x.physics === rows[0].physics) && after.adv && after.lastY === after.y && after.n > 0 && after.model === rows[0].shadow,
    { years: [y0, yN], fails, versions: rows.map(x => [x.step, x.y, x.bpModeVer, x.commit, x.play, x.physics]), after });
  T('BP7-41', `BP-137：${NS} シーズンのセーブの大きさ・メモリ（ガベージコレクションのあとのヒープ・RSS）・かかった時間の推移（基準なし・記録）`, 'INFO',
    rows.map(x => ({ step: x.step, y: x.y, saveMB: +(x.saveBytes / 1048576).toFixed(2), heapMB: x.heapMB, rssMB: x.rssMB, sec: x.sec, histYears: x.years })));
  const grow = rows.filter(x => /opening/.test(x.step)).map(x => x.saveBytes);
  T('BP7-42', 'BP-137：年度が進むごとのセーブの増え方（開幕の前どうしの差）。物理の打球の記録（getContactLog）はメモリだけでセーブに入らないので、物理を選んでもセーブが打球の数だけ増えない（増えるのは公式成績の年度の記録）', 'INFO',
    { openingSaveMB: grow.map(b => +(b / 1048576).toFixed(2)), deltaMB: grow.slice(1).map((b, i) => +((b - grow[i]) / 1048576).toFixed(2)), totalSec: +((Date.now() - t0) / 1000).toFixed(0) });
  fs.writeFileSync(outF, JSON.stringify({ R, rows, after }, null, 1)); process.exit(0);
})().catch(e => { T('BP7-40', '例外', false, String(e && e.stack || e).slice(0, 1500)); process.exit(1); });
