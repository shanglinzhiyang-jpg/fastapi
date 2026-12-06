// S1-A（zoneHot のキャッシュ）：修正後の決定論的再現性の試験 Z-1〜Z-7・Z-11、修正前の版での確かめ Z-12（S1_PLAN.md 3章）
// node s1_zh.js <headlessDir> <workDir> <out.json> [days=30] [modes=legacy,shadow,physics-v1] [old=0]
//   old=1：修正前の版（ZS1 が無い。O57v）で、生成順序・削除の時点を変えると結果が変わるか（Z-12。合否はつけない）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, wdir, outF, daysA, modesA, oldA] = process.argv.slice(2), HD = path.resolve(hdir);
const DAYS = +(daysA || 30), MODES = (modesA || 'legacy,shadow,physics-v1').split(','), OLD = oldA === '1';
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const { DotHeadless } = require(HD + '/headless-api.js');
const R = []; const rec = (id, d, ok, ev) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v: ev }); fs.writeSync(1, `${st} ${id} ${d} ${JSON.stringify(ev).slice(0, 1200)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const SEED = 31, mk = () => new DotHeadless({ seed: SEED, quiet: true });
const run = (H, c, a) => H.run({ command: c, args: a || {} });
const fin = H => { const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave; const pl = j.state && j.state.npb && j.state.npb.plog; return { state: h(j.state), rng: j.meta.rng, clock: j.meta.clock, plog: h(pl || null) }; };
const same = (a, b) => a.state === b.state && a.rng === b.rng && a.clock === b.clock && a.plog === b.plog;
// 試験のための差しこみ（ヘッドレスの ev はゲームの中のスコープで評価する。セーブには入らない）
const knob = (H, o) => { if (OLD) return; H.ev(`zs1Clear(); ZS1.off = ${!!o.off}; ZS1.cap = ${o.cap == null ? 3000 : o.cap}; ZS1.mode = '${o.mode || 'clear'}'; zs1Reset();`); };
const clearEvery = (H, k) => { // k 回呼ぶごとに全部消す（任意の時点の削除）。修正前の版では ZH_CACHE を消す
  H.ev(`(function(){ const f = zoneHot; let c = 0; zoneHot = function (a, b) { if (++c % ${k} === 0) { ${OLD ? 'for (const q in ZH_CACHE) delete ZH_CACHE[q];' : 'zs1Clear();'} } return f(a, b); }; })()`); };
const prewarm = (H, how) => { // 開始前に全選手の値を先に作る（作る順を変える）。'ui' は試合の画面と同じ呼び方。'old' は少し前の能力で先に作る（画面が能力の変わる前に呼んだ場合）
  const ids = Object.keys(H._N().L.players); if (how === 'rev') ids.reverse();
  const N = H._N();
  for (const id of ids) { const p = N.L.players[id]; if (!p) continue;
    if (how === 'old') H.ev('zoneHot')(id, { ...p, pow: Math.max(0, Number(p.pow) - 3), con: Math.max(0, Number(p.con) - 3) });
    else H.ev('zoneHot')(id, p); } };
const stats = H => { try { return OLD ? { size: Object.keys(H.ev('ZH_CACHE')).length } : H.ev('zs1Stats()'); } catch (e) { return null; } };
async function caseRun(base, o) {
  const H = mk(); let r = await run(H, 'loadSave', { path: base }); if (!r.ok) throw new Error('load ' + JSON.stringify(r.error));
  knob(H, o); if (o.prewarm) prewarm(H, o.prewarm); if (o.every) clearEvery(H, o.every);
  for (let d = 0; d < DAYS; d++) {
    if (o.clearDay && !OLD) H.ev('zs1Clear()'); else if (o.clearDay && OLD) H.ev('for (const q in ZH_CACHE) delete ZH_CACHE[q]');
    if (o.mutate && d === Math.floor(DAYS / 2)) o.mutate(H);
    H._day();
  }
  const out = { ...fin(H), zs: stats(H) };
  if (o.check) out.check = o.check(H);
  return out;
}
(async () => {
  for (const mode of MODES) {
    const base = path.join(wdir, `base_${mode}.json`);
    { const H = mk(); let r = await run(H, 'newSeason', { team: 'G' }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r.error));
      if (mode !== 'legacy') { r = await run(H, 'setPhysicsMode', { mode }); if (!r.ok) throw new Error('mode ' + JSON.stringify(r.error)); }
      r = await run(H, 'exportSave', { path: base }); if (!r.ok) throw new Error('export ' + JSON.stringify(r.error)); }
    const T0 = Date.now();
    const ref = await caseRun(base, { off: true });          // キャッシュなし（正本）
    const on = await caseRun(base, {});                      // キャッシュあり（既定）
    if (!OLD) rec(`Z-2[${mode}]`, `キャッシュなし（正本）とあり：${DAYS}日`, same(ref, on), { ref, on });
    const tag = OLD ? 'Z-12' : 'Z-3';
    for (const k of [7, 997]) { const x = await caseRun(base, { every: k }); rec(`${tag}[${mode}] every${k}`, `${k} 回呼ぶごとに全部消す`, OLD ? null : same(ref, x), { x, sameAsOn: same(on, x) }); }
    { const x = await caseRun(base, { clearDay: true }); rec(`${tag}[${mode}] day`, '毎日の初めに全部消す', OLD ? null : same(ref, x), { x, sameAsOn: same(on, x) }); }
    const tag4 = OLD ? 'Z-12' : 'Z-4';
    for (const how of ['fwd', 'rev', 'old']) { const x = await caseRun(base, { prewarm: how }); rec(`${tag4}[${mode}] prewarm-${how}`, `開始前に全選手の値を先に作る（${how}）`, OLD ? null : same(ref, x), { x, sameAsOn: same(on, x) }); }
    if (!OLD) {
      for (const [cap, m] of [[1, 'clear'], [10, 'clear'], [100, 'clear'], [3000, 'clear'], [1, 'lru'], [10, 'lru'], [100, 'lru'], [3000, 'lru'], [3000, 'none']]) {
        const x = await caseRun(base, { cap, mode: m }); rec(`Z-5[${mode}] ${m}${cap}`, `上限 ${cap}・${m}`, same(ref, x), { x });
      }
      // Z-6：能力の変化（途中で全選手の pow・con を少し変える。丸めの区間の中の変化をふくむ）。変えたあとの値が正本と同じ・結果が キャッシュなしと同じ
      const mutate = H => { const N = H._N(); let i = 0; for (const p of Object.values(N.L.players)) { if (!p || p.pos === 'P') continue; const dv = (i++ % 5) - 2; p.pow = Number(p.pow) + dv * 0.7; p.con = Number(p.con) - dv * 0.4; } };
      const check = H => { const N = H._N(); let bad = 0, n = 0; for (const [id, p] of Object.entries(N.L.players)) { if (!p) continue; const a = H.ev('zoneHot')(id, p), b = H.ev('zs1Calc')(id, Number(p.pow) || 0, Number(p.con) || 0, p.bt === 'L'); n++; if (JSON.stringify(a) !== JSON.stringify(b)) bad++; } return { n, bad }; };
      const m0 = await caseRun(base, { off: true, mutate }), m1 = await caseRun(base, { mutate, check }), m2 = await caseRun(base, { mutate, prewarm: 'fwd', every: 997 });
      rec(`Z-6[${mode}]`, '途中で能力を変える：キャッシュなし・あり・先に作る＋消すで同じ。変えたあとの値が正本と同じ', same(m0, m1) && same(m0, m2) && m1.check.bad === 0, { m0, m1, m2 });
      // Z-11：最後にキャッシュの全部の値を正本で計算しなおして比べる（値を書きかえていない）
      { const H = mk(); await run(H, 'loadSave', { path: base }); knob(H, { mode: 'none', cap: 1e9 }); for (let d = 0; d < DAYS; d++) H._day();
        const bad = H.ev(`(function(){ let n = 0, bad = 0; for (const [k, v] of ZS1_MAP) { const a = k.split('|'); const id = a.slice(0, a.length - 3).join('|'); const w = zs1Calc(id, Number(a[a.length - 3]), Number(a[a.length - 2]), a[a.length - 1] === 'L'); n++; if (w.length !== v.length || w.some((x, i) => !Object.is(x, v[i]))) bad++; } return { n, bad }; })()`);
        rec(`Z-11[${mode}]`, `${DAYS}日のあと、キャッシュの全部の値＝正本の計算（書きかえられていない）`, bad.n > 0 && bad.bad === 0, bad); }
    }
    rec(`T[${mode}]`, '時間', null, { sec: Math.round((Date.now() - T0) / 1000) });
  }
  // Z-1：純粋さ（同じ丸めの区間の中のちがう能力、両打ち、id の型）
  if (!OLD) { const H = mk(); await run(H, 'newSeason', { team: 'G' }); knob(H, {}); const zh = H.ev('zoneHot'), calc = H.ev('zs1Calc'); let n = 0, bad = 0; const ex = [];
    for (const id of ['p1', 'p557', 12, '12', 'ME']) for (const pow of [61, 64, 65.5, 64.999, 0, 100, 37.25]) for (const con of [49.9, 50, 50.0001, 33]) for (const bt of ['R', 'L', 'S', undefined]) {
      const v1 = zh(id, { pow, con, bt }), v2 = zh(id, { pow, con, bt }), w = calc(id, pow, con, bt === 'L'); n++; if (v1 !== v2 || v1.some((x, i) => !Object.is(x, w[i]))) { bad++; if (ex.length < 5) ex.push([id, pow, con, bt]); } }
    // 前の版の鍵では同じだった組（pow 61 と 64）が、ちがう値になること（丸めない鍵）
    const a = zh('p1', { pow: 61, con: 50, bt: 'R' }), b = zh('p1', { pow: 64, con: 50, bt: 'R' });
    rec('Z-1', '純粋さ：キャッシュの値＝正本（ビット単位）、同じ丸めの区間のちがう能力は別の値', bad === 0 && JSON.stringify(a) !== JSON.stringify(b), { n, bad, ex }); }
  const np = R.filter(x => x.st === 'PASS').length, nf = R.filter(x => x.st === 'FAIL').length;
  fs.writeSync(1, `SUMMARY ${JSON.stringify({ pass: np, fail: nf })}\n`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
