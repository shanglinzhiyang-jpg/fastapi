// CI4 第1段 K-4 の版3（2026-12-07 04:32。道具だけの直し。計画の K-4 の基準「既存の命令の出力が CI4 なしと同じ」は変えない）
// 版2（ci4_k34.js k4）の不合格の原因：ヘッドレスには一球ログの保存先（IndexedDB）が無く（headless-env.js で indexedDB: undefined）、
//   セーブを読みこんだだけでは過去の試合の一球ログを返せない。道具はシーズンの終わりのセーブで過去の試合の gameId を渡したので、
//   getPitchLog が CI4 あり・なしの両方で NO_LOG になり、一球ログの中身を比べられなかった（ほかの8つの命令は同じだった）。
// 版3：シーズンのはじめのセーブを読み、同じプロセスで試合を進める（一球ログはメモリの ALOG_MEM に最近の6試合まで残る）。
//   進めたあとの最後の2試合の gameId で getPitchLog を呼び、ほかの命令も同じものを呼んで、出力のハッシュを CI4 あり・なしで比べる。
// node ci4_k4v3.js run <headlessDir> <save> <mode: legacy|shadow|physics-v1> <out.json> [games=3]
// node ci4_k4v3.js cmp <out.json> <with1.json> <without1.json> [<with2.json> <without2.json> ...]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const stable = o => JSON.stringify(o, (k, v) => (k === 'ms' || k === 'elapsedMs' || k === 'tookMs') ? undefined : v);
const [cmd] = process.argv.slice(2);
const CMDS = [['getPitchLog', { gameId: '@last1' }], ['getPitchLog', { gameId: '@last2' }], ['searchPitches', {}], ['searchPitches', { team: 'G', limit: 200 }], ['getCatcherAnalysis', {}], ['getSplits', {}], ['getRecent', {}], ['getGameHighlights', {}], ['getState', {}], ['getTeamStats', {}]];
(async () => {
  if (cmd === 'run') {
    const [, hd, save, mode, outF, gA] = process.argv.slice(2); const G = +(gA || 3);
    const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 41, quiet: true });
    const o = JSON.parse(fs.readFileSync(save, 'utf8')); const st = o.state || o; const N0 = st.npb;
    delete N0.bpMode; delete N0.bpModeVer; delete N0.bpExtras; // いったん legacy にして読み、shadow・physics-v1 はゲームの命令 setPhysicsMode で選ぶ
    const tmp = outF.replace(/\.json$/, '') + '.in.json'; fs.writeFileSync(tmp, JSON.stringify(o));
    let r = await H.run({ command: 'loadSave', args: { path: path.resolve(tmp) } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
    const out = { hd: path.basename(hd), mode, games: G, cmds: {} };
    if (mode !== 'legacy') { const m = await H.run({ command: 'setPhysicsMode', args: { mode } }); out.setMode = { ok: m.ok !== false, err: m.error ? (m.error.code || String(m.error)) : null }; if (m.ok === false) throw new Error('setPhysicsMode ' + JSON.stringify(m.error)); }
    const ps = await H.run({ command: 'getPhysicsStatus', args: {} }); out.phys = ps && (ps.mode || (ps.status && ps.status.mode) || null);
    r = await H.run({ command: 'advanceGames', args: { n: G } }); out.adv = { ok: r.ok !== false, err: r.error ? (r.error.code || String(r.error)) : null };
    const N = H._need(); const A = (N.ai1035Arc && N.ai1035Arc.g) || []; const k1 = A.length ? A[A.length - 1].k : null, k2 = A.length > 1 ? A[A.length - 2].k : null; out.keys = [k1, k2]; out.arcN = A.length;
    for (const [c, a0] of CMDS) {
      const a = a0.gameId === '@last1' ? { gameId: k1 } : a0.gameId === '@last2' ? { gameId: k2 } : a0;
      const x = await H.run({ command: c, args: a }); const s = stable(x);
      out.cmds[c + JSON.stringify(a0)] = { ok: x.ok !== false, err: x.error ? (x.error.code || String(x.error)) : null, h: hash(s), len: s.length, rows: Array.isArray(x.rows) ? x.rows.length : undefined };
    }
    out.save = hash(H.saveText()); out.rng = String(H._rngState());
    fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 1500)); process.exit(0);
  }
  if (cmd === 'cmp') {
    const [, outF, ...fs2] = process.argv.slice(2); const checks = [];
    for (let i = 0; i + 1 < fs2.length; i += 2) {
      const A = JSON.parse(fs.readFileSync(fs2[i], 'utf8')), B = JSON.parse(fs.readFileSync(fs2[i + 1], 'utf8'));
      const diff = Object.keys(A.cmds).filter(k => !B.cmds[k] || A.cmds[k].h !== B.cmds[k].h);
      const okAll = Object.values(A.cmds).every(x => x.ok) && Object.values(B.cmds).every(x => x.ok);
      const rowsA = [A.cmds['getPitchLog{"gameId":"@last1"}'], A.cmds['getPitchLog{"gameId":"@last2"}']].map(x => x && x.rows);
      const pass = diff.length === 0 && okAll && rowsA.every(n => n > 0) && A.adv.ok && B.adv.ok && A.save === B.save && A.rng === B.rng;
      checks.push({ id: `K-4v3[${A.mode}]`, d: `既存の読む命令 ${Object.keys(A.cmds).length} 個の出力が CI4 あり（${A.hd}）・なし（${B.hd}）で同じ。試合を ${A.games} 進めたあとの最後の2試合の一球ログ（getPitchLog）を含む。道具の版3（基準は K-4 と同じ）`, st: pass ? 'PASS' : 'FAIL', v: { diff, okAll, rows: rowsA, keys: A.keys, keysB: B.keys, adv: [A.adv, B.adv], save: [A.save, B.save], rng: [A.rng, B.rng], phys: [A.phys, B.phys], errs: Object.entries(A.cmds).filter(([, x]) => !x.ok).map(([k, x]) => [k, x.err]) } });
      console.log(checks[checks.length - 1].st, checks[checks.length - 1].id, JSON.stringify(checks[checks.length - 1].v).slice(0, 600));
    }
    const sum = { pass: checks.filter(c => c.st === 'PASS').length, fail: checks.filter(c => c.st === 'FAIL').length };
    fs.writeFileSync(outF, JSON.stringify({ checks, summary: sum }, null, 1)); console.log('SUMMARY pass ' + sum.pass + ' fail ' + sum.fail); process.exit(0);
  }
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
