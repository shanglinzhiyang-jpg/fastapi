// BASEBALL PHYSICS 1.0 — P6.1：CE-003（physics-v1 の決定性：同じ種で2回・途中でセーブと読みこみをはさんで1回）と CE-037（セーブの版）
// node p61_detsave.js <headless(P6.1)> <headless(P6：納品90の版)> <outDir>
// CE-003：同じ種・同じ操作で、状態・乱数・成績・物理の集計（打球の結果の数・反映の数）のハッシュが同じ。
//   物理の打球の記録（BP2_S.log）はメモリだけでセーブに入らない（P2 からの作り）。途中で読みこんだ回は、読みこんだあとの打球だけが記録に残るので、
//   物理の集計は「読みこんだあとに進めた分」を、通しで進めた回の同じ日の分（記録の後半）とくらべる。
// CE-037：新しい physics-v1 のセーブの版が bp-1.1。P6 の physics-v1 のセーブは明示のエラーで止まり状態が変わらない。P6 の legacy・shadow のセーブは
//   P6 の版で同じセーブを進めた結果と同じ結果で進む。選びなおすと新しい版。未知の版は明示のエラー。
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hNew, hOld, outDir] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hNew) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hOld) + '/headless-api.js');
fs.mkdirSync(outDir, { recursive: true });
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1200)}`); };
const sameCounts = (a, b) => { const ka = Object.keys(a || {}).filter(k => a[k]), kb = Object.keys(b || {}).filter(k => b[k]); return ka.length === kb.length && ka.every(k => a[k] === (b || {})[k]); };
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const stHash = H => hash(JSON.stringify(H.G.state));
const physAgg = H => { H._act(); const log = H.ev('BP2_S.log') || []; const c = {}; let n = 0; for (const x of log) { if (!x || x.kind !== 'R') continue; n++; const k = (x.play && x.play.code) || (x.phys && x.phys.code) || '?'; c[k] = (c[k] || 0) + 1; } return { n, codes: c }; };
const statsHash = H => { H._act(); const S = H._N().S; return hash(JSON.stringify([S.bs, S.ps, S.st, S.fs])); };
const snap = async H => { const sum = await H.run({ command: 'getPhysicsSummary' }); const c = sum && sum.commit ? JSON.stringify(sum.commit) : ''; return { st: stHash(H), rng: H._rngState(), stats: statsHash(H), commit: hash(c) }; };
(async () => {
  const SEED = 77, TEAM = 'G';
  // ---- CE-003
  try {
    const run = async (mid) => {
      const H = new DN({ seed: SEED, quiet: true }); await H.run({ command: 'newSeason', args: { team: TEAM } });
      const m = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!m.ok) throw new Error('mode ' + JSON.stringify(m.error));
      if (!mid) { await H.run({ command: 'advanceGames', args: { n: 2 } }); const a1 = physAgg(H); await H.run({ command: 'advanceGames', args: { n: 2 } }); return { H, half: a1, s: await snap(H), agg: physAgg(H) }; }
      await H.run({ command: 'advanceGames', args: { n: 2 } });
      const f = path.join(outDir, 'ce003_mid.json'); const e = await H.run({ command: 'exportSave', args: { path: f } }); if (!e.ok) throw new Error('exportSave');
      const H2 = new DN({ seed: SEED, quiet: true }); const l = await H2.run({ command: 'loadSave', args: { path: f } }); if (!l.ok) throw new Error('loadSave ' + JSON.stringify(l.error));
      await H2.run({ command: 'advanceGames', args: { n: 2 } }); return { H: H2, s: await snap(H2), agg: physAgg(H2), loadWarn: l.warnings };
    };
    const A = await run(false), B = await run(false), C = await run(true);
    const sameAB = JSON.stringify(A.s) === JSON.stringify(B.s) && JSON.stringify(A.agg) === JSON.stringify(B.agg);
    // 通しの回の後半（3〜4試合目）の打球の数え：全体 − 前半
    const tail = {}; for (const [k, v] of Object.entries(A.agg.codes)) { const d = v - (A.half.codes[k] || 0); if (d) tail[k] = d; }
    const sameAC = A.s.st === C.s.st && A.s.rng === C.s.rng && A.s.stats === C.s.stats && sameCounts(tail, C.agg.codes); // 2026-12-06：数の表を並び順によらずにくらべる（前は JSON の文字列どうしで、並び順まで比べていた）
    T('CE-003', '同じ種の physics-v1 を2回：状態・乱数・成績・物理の集計（打球の結果の数・反映）が同じ。途中（2試合）でセーブ・読みこみをはさんだ回：状態・乱数・成績が同じ・読みこんだあとの打球の結果の数が通しの回の後半と同じ',
      sameAB && sameAC, { A: A.s, B: B.s, C: C.s, aggA: A.agg.n, aggB: B.agg.n, tailA: tail, aggC: C.agg.codes, note: '物理の打球の記録はメモリだけ（セーブに入らない）。反映の数（commit）は読みこみで0から数えなおすので C は比べない', commitC: C.s.commit });
  } catch (e) { T('CE-003', '例外', false, String(e && e.stack || e)); }
  // ---- CE-037
  const ver = (() => { const H = new DN({ seed: 1, quiet: true }); H._act(); return H.ev('BP4_VER.model'); })(); // physics-v1 のセーブの版（反映の版 BP4_VER）。軌道の核の版 BP_VER は P6.1 で変えていない（bp-1.0-p6）
  for (const mode of ['legacy', 'shadow', 'physics-v1']) {
    try {
      const O = new DO({ seed: 41, quiet: true }); await O.run({ command: 'newSeason', args: { team: 'T' } });
      if (mode !== 'legacy') { const r = await O.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error('old mode ' + JSON.stringify(r.error)); }
      await O.run({ command: 'advanceGames', args: { n: 2 } });
      const f = path.join(outDir, `p6_${mode}.json`); const e = await O.run({ command: 'exportSave', args: { path: f } }); if (!e.ok) throw new Error('exportSave');
      const so = await O.run({ command: 'getPhysicsStatus' });
      if (mode !== 'physics-v1') {
        // P6 の版で同じセーブを進めた結果（くらべる相手）
        const O2 = new DO({ seed: 41, quiet: true }); await O2.run({ command: 'loadSave', args: { path: f } }); await O2.run({ command: 'advanceGames', args: { n: 3 } });
        const H = new DN({ seed: 41, quiet: true }); const l = await H.run({ command: 'loadSave', args: { path: f } }); const a = await H.run({ command: 'advanceGames', args: { n: 3 } }); const s = await H.run({ command: 'getPhysicsStatus' });
        const same = stHash(H) === stHash(O2) && H._rngState() === O2._rngState();
        T('CE-037-' + mode, `P6 の版（${so.saveVer || so.model || '-'}）の ${mode} のセーブ：新しい版で読めて、P6 の版で同じセーブを3試合進めた結果と状態・乱数が同じ`, l.ok && a.ok && same && s.mode === mode, { load: l.ok, adv: a.ok, same, mode: s.mode, saveVer: s.saveVer });
      } else {
        const H = new DN({ seed: 41, quiet: true }); const l = await H.run({ command: 'loadSave', args: { path: f } }); const s1 = await H.run({ command: 'getPhysicsStatus' });
        const f0 = stHash(H) + ':' + H._rngState(); const a = await H.run({ command: 'advanceGames', args: { n: 1 } }); const back = stHash(H) + ':' + H._rngState() === f0;
        const re = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); const s2 = await H.run({ command: 'getPhysicsStatus' }); const a2 = await H.run({ command: 'advanceGames', args: { n: 1 } });
        const f2 = path.join(outDir, 'p61_physics.json'); await H.run({ command: 'exportSave', args: { path: f2 } }); const saved = JSON.parse(fs.readFileSync(f2, 'utf8')).state.npb.bpModeVer;
        T('CE-037-physics-v1', `P6 の版（${so.saveVer}）の physics-v1 のセーブ：読める・「版がちがう」（物理で決めない）・進めると明示のエラーで止まり状態が前のまま・選びなおすと ${ver}・新しいセーブの版が ${ver}`,
          l.ok && s1.modeOk === false && a.ok === false && !!a.error && back && re.ok && s2.modeOk && s2.saveVer === ver && a2.ok && saved === ver && ver === 'bp-1.1',
          { load: l.ok, warn: (l.warnings || []).filter(w => /版/.test(w)), status: { ok: s1.modeOk, ver: s1.saveVer }, adv: { ok: a.ok, code: a.error && a.error.code, msg: String(a.error && a.error.message || '').slice(0, 160), back }, reselect: { ok: re.ok, ver: s2.saveVer, adv: a2.ok }, savedVer: saved });
        // 未知の版
        const j = JSON.parse(fs.readFileSync(f2, 'utf8')); j.state.npb.bpModeVer = 'bp-9.9-unknown'; const f3 = path.join(outDir, 'unknown_ver.json'); fs.writeFileSync(f3, JSON.stringify(j));
        const U = new DN({ seed: 41, quiet: true }); const lu = await U.run({ command: 'loadSave', args: { path: f3 } }); const su = await U.run({ command: 'getPhysicsStatus' });
        const g0 = stHash(U) + ':' + U._rngState(); const au = await U.run({ command: 'advanceGames', args: { n: 1 } }); const backU = stHash(U) + ':' + U._rngState() === g0;
        T('CE-037-unknown', '未知の版（bp-9.9-unknown）の physics-v1 のセーブ：「版がちがう」・進めると明示のエラーで止まり状態が前のまま（黙って新しい版や旧方式で進めない）',
          lu.ok && su.modeOk === false && au.ok === false && !!au.error && backU, { load: lu.ok, warn: (lu.warnings || []).filter(w => /版/.test(w)), status: { ok: su.modeOk, ver: su.saveVer }, adv: { ok: au.ok, code: au.error && au.error.code }, back: backU });
      }
    } catch (e) { T('CE-037-' + mode, '例外', false, String(e && e.stack || e)); }
  }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(path.join(outDir, 'p61_detsave.json'), JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERR ' + e.stack); process.exit(2); });
