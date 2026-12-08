// CI4 本体 第A段の試験（ヘッドレス）：A-T3（shadow の非干渉：1シーズン）・A-T9（時間・記録の上限）・A-T10（shadow の値の報告。合否ではなく記録）。
// 計画：work/ci4h/CI4_BODY_A_PLAN.md §3・§6.8（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_shB.js <headlessDir> <out.json> [--years 2004,2011]
//   ・年ごとに legacy・shadow・shadow・legacy の順に4回（同じ種）。same_hl と同じ始め方（2004 巨人 種21・2011 日本ハム 種22）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: { runs: [] } }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
const run = (H, command, args) => H.run({ command, args: args || {} });
const stH = H => { const N = H._N(), S = N.S || {}; return hh([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()]); };
const saveH = H => { const st = H.G.state, N = st.npb; return hh(JSON.stringify(st, function (k, v) { return this === N && k === 'ci4Mode' ? undefined : v; })); };
const YRS = { 2004: ['2004年 巨人 1シーズン', { team: 'G' }, 21], 2011: ['2011年 日本ハム 1シーズン', { team: 'F', leagueYear: 2011 }, 22] };
const years = (opt('years') || '2004,2011').split(',');
(async () => {
  R.data.cond = { hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), years, order: ['legacy', 'shadow', 'shadow', 'legacy'], node: process.version, cpus: require('os').cpus().length };
  C('B-COND', '試験の条件', !!R.data.cond.engineSha256, R.data.cond);
  for (const y of years) {
    const [lbl, cfg, seed] = YRS[y], rows = [];
    for (const mode of ['legacy', 'shadow', 'shadow', 'legacy']) {
      let H = new DotHeadless({ seed, quiet: true }); const ns = await run(H, 'newSeason', cfg); if (ns.ok === false) throw new Error('newSeason ' + JSON.stringify(ns.error));
      if (mode === 'shadow') { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); }
      if (global.gc) global.gc();
      const m0 = process.memoryUsage().heapUsed, t0 = process.hrtime.bigint(); const fin = await run(H, 'finishSeason'); const ms = Number(process.hrtime.bigint() - t0) / 1e6, m1 = process.memoryUsage().heapUsed;
      const N = H._N(), S = N.S || {};
      const sh = await run(H, 'getCi4Shadow', { limit: 1 }), md = await run(H, 'getCi4Mode');
      const row = { y, mode, ok: fin.ok !== false, err: fin.ok === false ? fin.error : null, ms: Math.round(ms), heapMB: Math.round((m1 - m0) / 1048576), done: S.done, state: stH(H), rng: H._rngState(), clock: H.w.__detGet ? H.w.__detGet() : null, save: saveH(H), ai1035: hh(S.ai1035), plog: hh(N.plog), plogLen: JSON.stringify(N.plog || null).length,
        ci4Mode: N.ci4Mode === undefined ? '(無し)' : N.ci4Mode, modeNow: md.mode, summary: sh.ok ? sh.summary : null, recentGames: sh.ok ? sh.recentGames.length : null, engineErrors: (H.errors || []).length };
      rows.push(row); R.data.runs.push(row); put();
      console.log(`RUN ${y} ${mode} ${row.ms}ms state ${row.state} save ${row.save} n ${row.summary ? row.summary.n : '-'}`);
      H = null; if (global.gc) global.gc();
    }
    const L1 = rows[0], S1 = rows[1], S2 = rows[2], L2 = rows[3], keys = ['state', 'rng', 'clock', 'save', 'ai1035', 'plog', 'done'];
    const diff = (x, z) => keys.filter(k => JSON.stringify(x[k]) !== JSON.stringify(z[k]));
    const d = { L1S1: diff(L1, S1), L1S2: diff(L1, S2), L1L2: diff(L1, L2) };
    const sS = S1.summary || {}, okS = rows.every(r => r.ok) && !d.L1S1.length && !d.L1S2.length && !d.L1L2.length && sS.n > 0 && (S2.summary || {}).n === sS.n && L1.summary && L1.summary.n === 0 && L1.ci4Mode === '(無し)' && S1.ci4Mode === 'shadow';
    C('A-T3-' + y, `${lbl}：legacy と shadow（同じ種）で、試合の結果・成績・乱数の指紋・時計・セーブ（ci4Mode を除く）・1035 の記録（S.ai1035）・N.plog が同じ。shadow の記録は 0 件でない（legacy は 0 件）`, okS,
      { diff: d, legacy: { state: L1.state, save: L1.save, ai1035: L1.ai1035, plog: L1.plog, done: L1.done, n: L1.summary && L1.summary.n }, shadow: { state: S1.state, save: S1.save, ai1035: S1.ai1035, plog: S1.plog, done: S1.done, n: sS.n, err: sS.err }, shadow2n: (S2.summary || {}).n });
    const tl = (L1.ms + L2.ms) / 2, ts = (S1.ms + S2.ms) / 2, ratio = ts / tl;
    C('A-T9-' + y, `${lbl}：1シーズンの時間 shadow ÷ legacy が 1.5 以内（legacy 2回・shadow 2回の平均）。shadow の記録が上限（${sS.cap} 件）をこえない。誤り 0`, ratio <= 1.5 && sS.records <= sS.cap && (S2.summary || {}).records <= sS.cap && sS.err === 0 && (S2.summary || {}).err === 0,
      { ms: rows.map(r => [r.mode, r.ms]), legacyMean: Math.round(tl), shadowMean: Math.round(ts), ratio: Math.round(ratio * 1000) / 1000, perPitchUs: sS.timeUs, n: sS.n, records: sS.records, cap: sS.cap, dropped: sS.dropped, games: sS.games, heapMB: rows.map(r => [r.mode, r.heapMB]) });
    C('A-T10-' + y, `${lbl}：shadow の値（数を出すだけ。どちらがよいかは言わない）`, null,
      { n: sS.n, manual: sS.manual, reqN: sS.reqN, sameReqRate: sS.sameReqRate, sameTypeRate: sS.sameTypeRate, sameZoneRate: sS.sameZoneRate, agrN: sS.agrN, sameAgrRate: sS.sameAgrRate, depthChangedRate: sS.depthChangedRate, dqEdges: sS.dqEdges, dq: sS.dq, dqMean: sS.dqMean, dqAgr: sS.dqAgr, dqAgrMean: sS.dqAgrMean, nodesPer: sS.nodesPer, since: sS.since });
  }
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put();
  console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); C('B-ERR', '道具の誤り', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
