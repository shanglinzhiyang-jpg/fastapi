// S1-B の B-6（計画 S1 §3 の B-6：ドラフトの画面・命令の表示・戻り値がいままでと同じ。記録の時点の値を出すところは、記録の時点の値）の材料を作る。2026-12-06。
// 比べるのは s1_b6cmp.js（基準は計画のまま。ここでは値を書き出すだけ）。
// node --expose-gc s1_b6.js <headlessDir> <baseSave(season end)> <workDir> <out.json> [step=7] [days=2]
// ・シーズンの終わりのセーブから、オフを step 日ずつ（開幕の前の日で止まる）進め、そのあと公式戦を days 日進める。
//   (U) 常駐（1つのエンジンで最後まで）と、(P) 1回ごとにセーブを読みなおす（1回ごとに新しいエンジン）の2通り。止まる日は同じ。
// ・止まるたびに、次を記録する（どれも読むだけ）：
//   tab  … オフの画面のドラフトのタブ（offDrTab：画面に描くブロックの中身。画面はこのブロックをそのまま描く）
//   list … ヘッドレスの一覧（hlOffList(N,'draft')：AI DIRECT COMMAND の draft --list が使う関数）
//   cmd  … AI DIRECT COMMAND の draft（一覧）の戻り値（timingMs・savePath を除く）
//   sdraft … 元のゲームの方式のドラフト（N.S.draft）の候補の記録の中身（あれば）
//   shared … いまの年のドラフトの記録の候補で、記録の p が選手と同じオブジェクトの数
//   readChanged … 上を読んだ前後で状態のハッシュが変わったか（変われば試験の道具が状態を変えたことになる）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, base, wdir, outF, stepA, daysA] = process.argv.slice(2), HD = path.resolve(hdir), STEP = +(stepA || 7), DAYS = +(daysA || 2);
fs.rmSync(wdir, { recursive: true, force: true });
const { AiDirect } = require(HD + '/ai-direct.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const cp = to => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const f of fs.readdirSync(path.dirname(base))) { const s = path.join(path.dirname(base), f); if (fs.statSync(s).isFile()) fs.copyFileSync(s, path.join(path.dirname(to), f)); } };
const out = { hdir, base, step: STEP, days: DAYS, U: [], P: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
const num = v => (v == null || isNaN(+v) ? 0 : +v);
const gc = () => { try { if (global.gc) global.gc(); } catch (e) { } };
const strip = x => { if (!x || typeof x !== 'object') return x; const o = JSON.parse(JSON.stringify(x)); delete o.timingMs; delete o.savePath; return o; };
function views(H) {
  const N = H._N(), S = N.S, st0 = h(H.G.state), r = { y: num(S.y), date: H._date(), done: num(S.done) };
  try { r.active = !!H.ev('offDrActive')(N); } catch (e) { r.activeErr = String(e).slice(0, 200); }
  const D = N.tm && N.tm.off && N.tm.off.dr, R = D && D[String(S.y)];
  r.stage = R ? R.st : null; r.nCands = R && R.cands ? Object.keys(R.cands).length : 0;
  r.shared = R && R.cands ? Object.values(R.cands).filter(c => c && c.p && N.L.players[c.p.id] === c.p).length : 0;
  r.joined = R && R.cands ? Object.values(R.cands).filter(c => c && c.p && N.L.players[c.p.id] && N.L.players[c.p.id].team).length : 0;
  try { r.tab = JSON.parse(JSON.stringify(H.ev('offDrTab')(N))); } catch (e) { r.tabErr = String(e).slice(0, 300); }
  try { r.list = JSON.parse(JSON.stringify(H.ev('hlOffList')(N, 'draft', { limit: 400 }))); } catch (e) { r.listErr = String(e).slice(0, 300); }
  try { const SD = S.draft; r.sdraft = SD && SD.cands ? Object.fromEntries(Object.entries(SD.cands).map(([k, c]) => [k, c && c.p ? { n: c.p.n, pos: c.p.pos, age: c.p.age, team: c.p.team || null, in: c.in || 0, h: h(c.p) } : null])) : null; r.sdraftShared = SD && SD.cands ? Object.values(SD.cands).filter(c => c && c.p && N.L.players[c.p.id] === c.p).length : 0; } catch (e) { r.sdraftErr = String(e).slice(0, 300); }
  r.readChanged = h(H.G.state) !== st0;
  return r;
}
async function stopAt(D, file, tag, arr, lastReason) {
  const H = D._cache && D._cache.H; if (!H) throw new Error('no resident engine (' + tag + ')');
  const v = views(H); v.tag = tag; v.stopReason = lastReason;
  const c = await D.run('draft', { save: file, mode: 'continuous', limit: 400 }); v.cmd = strip(c);
  v.cmdOk = !!(c && c.ok); v.cmdReadOnly = !!(c && c.readOnly);
  arr.push(v); put(); return v;
}
(async () => {
  const UA = path.join(wdir, 'u', 'cur.json'), PA = path.join(wdir, 'p', 'cur.json'); cp(UA); cp(PA);
  // (U) 常駐
  { const DU = new AiDirect({ save: UA, mode: 'continuous', resident: true, diag: () => { } });
    await DU.run('status', { save: UA, mode: 'continuous' }).catch(() => null);
    if (!DU._cache) await DU.run('draft', { save: UA, mode: 'continuous', limit: 400 });
    await stopAt(DU, UA, 'U0', out.U, 'start');
    for (let k = 1; k <= 60; k++) {
      const x = await DU.run('offseason', { save: UA, mode: 'continuous', _: ['advance'], days: STEP, until: 'days' });
      const reason = x.ok ? x.stopReason : 'ERR:' + (x.error && x.error.code);
      await stopAt(DU, UA, 'U' + k, out.U, reason);
      if (!x.ok || reason === 'opening' || reason === 'regular-season') break;
    }
    const a = await DU.run('advance', { save: UA, mode: 'continuous', days: DAYS, report: 'none' });
    await stopAt(DU, UA, 'U-after', out.U, a.ok ? 'advance' : 'ERR:' + (a.error && a.error.code));
    DU._cache = null; }
  gc();
  // (P) 1回ごとに読みなおす（止まる日は U と同じ：同じ step 日ずつ）
  const nStops = out.U.length - 2; // U0 と U-after を除いた、オフの止まりの数
  { let D = new AiDirect({ save: PA, mode: 'continuous', resident: true, diag: () => { } });
    await D.run('draft', { save: PA, mode: 'continuous', limit: 400 }); await stopAt(D, PA, 'P0', out.P, 'start'); D._cache = null; D = null; gc();
    for (let k = 1; k <= nStops; k++) {
      D = new AiDirect({ save: PA, mode: 'continuous', resident: true, diag: () => { } });
      const x = await D.run('offseason', { save: PA, mode: 'continuous', _: ['advance'], days: STEP, until: 'days' });
      const reason = x.ok ? x.stopReason : 'ERR:' + (x.error && x.error.code);
      await stopAt(D, PA, 'P' + k, out.P, reason); D._cache = null; D = null; gc();
      if (!x.ok) break;
    }
    D = new AiDirect({ save: PA, mode: 'continuous', resident: true, diag: () => { } });
    const b = await D.run('advance', { save: PA, mode: 'continuous', days: DAYS, report: 'none' });
    await stopAt(D, PA, 'P-after', out.P, b.ok ? 'advance' : 'ERR:' + (b.error && b.error.code)); D._cache = null; D = null; gc(); }
  out.summary = { U: out.U.map(v => [v.tag, v.y, v.date, v.stopReason, v.stage, v.nCands, v.joined, v.shared, v.readChanged ? 'CHANGED' : '']), P: out.P.map(v => [v.tag, v.y, v.date, v.stopReason, v.stage, v.nCands, v.joined, v.shared, v.readChanged ? 'CHANGED' : '']) };
  put(); console.log(JSON.stringify(out.summary)); console.log('S1_B6_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); out.err = String(e && e.stack || e); put(); process.exit(1); });
