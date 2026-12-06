// r94 の BP7-03・BP7-04 の確かめなおし（bp7_acc.js の2項目が不合格だったあとに書いた）
// BP7-04：読みこんだセーブには空の欄（npb.tm.off.tx={}・txOrder=[]）が足されるので、状態全体のハッシュは「空の入れ物」を除いて比べる（legacy だけで進めた対照も出す）
// BP7-03：障害の注入が、ダブルヘッダーなしの予備日の振替試合（[dbl] free play）の中で起きた日と、そうでない日を分けて出す
// node bp7_acc34.js <headless> <out.json>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hd, outF] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hd) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const norm = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) && !Object.keys(x).length) || (Array.isArray(x) && !x.length) ? undefined : x);
const fullN = H => hash(norm(H.G.state));
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v).slice(0, 2000)}`); fs.writeFileSync(outF, JSON.stringify({ R }, null, 1)); };
const adv = async (H, n) => { let f = 0; for (let i = 0; i < n; i++) { const r = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (!r.ok) f++; } return f; };
const mode = async (H, m) => { const r = await H.run({ command: 'setPhysicsMode', args: { mode: m } }); if (!r.ok) throw new Error('mode ' + JSON.stringify(r)); };
(async () => {
  const W = path.dirname(path.resolve(outF));
  // BP7-04
  const rows = {};
  for (const phys of [true, false]) {
    const H = new DN({ seed: 44, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'C' } });
    if (phys) await mode(H, 'physics-v1'); await adv(H, 3); if (phys) await mode(H, 'legacy');
    const f = path.join(W, `acc34_off_${phys}.save.json`); await H.run({ command: 'exportSave', args: { path: f } });
    const fa = await adv(H, 3); const st = await H.run({ command: 'getPhysicsStatus' });
    const H2 = new DN({ seed: 44, quiet: true }); await H2.run({ command: 'loadSave', args: { path: f } }); const fb = await adv(H2, 3);
    const raw = hash(JSON.stringify(H.G.state)) === hash(JSON.stringify(H2.G.state));
    rows[phys ? 'physToLegacy' : 'legacyOnly'] = { fails: [fa, fb], status: { mode: st.mode, inSave: st.inSave, decides: st.decides }, sameRaw: raw, sameNorm: fullN(H) === fullN(H2), rng: JSON.stringify(H._rngState()) === JSON.stringify(H2._rngState()), season: hash(JSON.stringify(H.G.state.npb.S)) === hash(JSON.stringify(H2.G.state.npb.S)) };
  }
  const p = rows.physToLegacy;
  T('BP7-04', 'BP-143：physics-v1 を legacy にもどしたあと、旧経路で3日進む（失敗 0）。セーブに物理のモードが残らない。同じセーブを読みこんで legacy で進めたものと状態が同じ（読みこみで足される空の欄は除いて比べる。legacy だけの対照も同じ扱い）。もどしたあとは物理は結果を決めない',
    p.fails[0] === 0 && p.fails[1] === 0 && p.status.mode === 'legacy' && p.status.inSave === false && p.status.decides === false && p.sameNorm && p.rng && p.season, rows);
  // BP7-03：注入した日に、どの経路でエラーが出たか
  const inj = [];
  for (const [seed, pre] of [[43, 2], [43, 0], [46, 1], [47, 3]]) {
    for (const pt of ['contact', 'resolve', 'commit']) {
      const H = new DN({ seed, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); await mode(H, 'physics-v1'); await adv(H, pre);
      const f0 = fullN(H), r0 = JSON.stringify(H._rngState()); H._act(); H.ev('BP4').inject(pt);
      const ce = console.error, msgs = []; console.error = (...a) => { msgs.push(a.map(x => x && x.message ? String(x.message) : String(x)).join(' ').slice(0, 200)); };
      let r; try { r = await H.run({ command: 'advanceGames', args: { n: 1 } }); } finally { console.error = ce; }
      H._act(); const hit = H.ev('BP4_S.inject') === null; H.ev('BP4').inject(null);
      const where = (msgs.find(m => /BP3_COMMIT/.test(m)) || '').slice(0, 30);
      inj.push({ seed, pre, pt, hit, where: where.replace(/BP3_COMMIT.*/, '').trim() || (r.ok ? '' : 'day'), failed: r.ok === false, bp3: /BP3_COMMIT/.test(JSON.stringify(r.error || {})), back: fullN(H) === f0 && JSON.stringify(H._rngState()) === r0 });
    }
  }
  const dbl = inj.filter(x => /\[dbl\]/.test(x.where)), other = inj.filter(x => x.hit && !/\[dbl\]/.test(x.where));
  T('BP7-03', 'BP-140：physics-v1 の途中の障害で、命令はエラー（BP3_COMMIT）で止まり、状態と乱数は命令の前にもどる（注入した経路ごと）。ダブルヘッダーなしの予備日の振替試合（[dbl] free play）の中の障害も同じでなければならない',
    inj.every(x => !x.hit || (x.failed && x.bp3 && x.back)), { dblSwallowed: dbl.filter(x => !x.failed).length, dbl, otherOk: other.filter(x => x.failed && x.bp3 && x.back).length, other: other.length, rows: inj });
  process.exit(0);
})().catch(e => { T('ERR', '例外', false, String(e && e.stack || e)); process.exit(1); });
