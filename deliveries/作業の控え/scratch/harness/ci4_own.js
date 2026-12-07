// CI4 第2段.2b の試験（ヘッドレス）：自分の球団だけのサインの履歴 getOwnSignHistory と、NOT_READY の getOwnBatterySign。
// 計画：work/ci4e/CI4_S2_2b_PLAN.md §2（F-T4〜F-T11。基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_own.js <headlessDir> <out.json> --save <save.json> [--games 2] [--seed 31]
// node ci4_own.js <headlessDir> <out.json> --save <save.json> --oldeng     （F-T11 の後半：新しい headless-api.js と古いエンジンの組み合わせ）
//   ・期待の値は、道具が S.ai1035.recent（記録）から別に数える（命令の答えを使わない）。
//   ・版2（2026-12-07）：終わりに process.exit を足した（検査の中身は同じ）。
//   ・版3（2026-12-07、第2段.2b-2 の G-T11）：--keys cut,… で、F-T4e の「試合の欄」に足してよい名前を渡せるようにした（渡さなければ版2と同じ）。
//   ・F-T6・F-T7 は記録や設定を書きかえるので、ほかの検査のあと・別の実行で行い、セーブしない（捨てる）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; }, flag = k => a.includes('--' + k);
const API = require(path.resolve(hd) + '/headless-api.js'), { DotHeadless } = API;
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const body = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return r; const { ms, requestId, ...x } = r; return x; };
const R = { hd: path.basename(hd), save: opt('save') ? path.basename(opt('save')) : null, checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const cp = o => JSON.parse(JSON.stringify(o));
const GAME_KEYS = ['key', 'y', 'round', 'day', 'home', 'away', 'score', 'n', 'rows'].concat(String(opt('keys') || '').split(',').filter(Boolean));
async function open(seed) {
  const H = new DotHeadless({ seed, quiet: true });
  const r = await H.run({ command: 'loadSave', args: { path: path.resolve(opt('save')) } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
  const g = +(opt('games') || 0); if (g > 0) { const s = await H.run({ command: 'advanceGames', args: { n: g } }); if (s.ok === false) throw new Error('advanceGames ' + JSON.stringify(s.error)); }
  return H;
}
// 期待の値（記録から別に数える）
function expect(N, my) {
  const rec = cp((N.S && N.S.ai1035 && N.S.ai1035.recent) || []); const e = { games: [], total: 0, opp: 0, noTeam: 0, otherGames: 0, oppTeams: new Set() };
  for (const g of rec) { if (!g) continue; if (my == null) continue;
    if (g.home !== my && g.away !== my) { e.otherGames++; continue; }
    const rows = []; for (const r of g.rows || []) { if (!r || r.team == null) { e.noTeam++; continue; } if (r.team !== my) { e.opp++; e.oppTeams.add(r.team); continue; } rows.push(r); }
    e.games.push({ key: g.key, rows }); e.total += rows.length; }
  return e;
}
(async () => {
  const seed = +(opt('seed') || 31);
  R.data.commands = { inCOMMANDS: ['getOwnSignHistory', 'getOwnBatterySign'].map(c => (API.COMMANDS || []).includes(c)), inRO: ['getOwnSignHistory', 'getOwnBatterySign'].map(c => (API.RO_METHODS || []).includes(c)) };
  if (flag('oldeng')) {   // F-T11 の後半
    const H = await open(seed); const r = await H.run({ command: 'getOwnSignHistory', args: {} });
    C('F-T11b', '古いエンジン（hlCi4 に own が無い）では誤りで、答えを作らない', r.ok === false && ['NOT_AVAILABLE', 'BAD_ARGS'].includes(r.error && r.error.code) && !('games' in r), { ok: r.ok, code: r.error && r.error.code, msg: r.error && String(r.error.message).slice(0, 80) });
    console.log('CI4_OWN_DONE'); process.exit(process.exitCode || 0);
  }
  const H = await open(seed); const N = () => H._need(), my = H._myTeam(N());
  R.data.my = my; R.data.recent = ((N().S.ai1035 || {}).recent || []).map(g => ({ key: g.key, home: g.home, away: g.away, rows: (g.rows || []).length }));
  const fp = () => ({ save: hh(H.saveText()), rng: String(H._rngState()), clk: String(H.w.__detGet ? H.w.__detGet() : null), ai: hh(N().S.ai1035 || null) });
  const f0 = fp(), ro0 = H.roChanged || 0;
  // ---- F-T4 ----
  const E = expect(N(), my); const r = await H.run({ command: 'getOwnSignHistory', args: {} }); R.data.answer = { ok: r.ok, team: r.team, total: r.total, games: (r.games || []).map(g => ({ key: g.key, n: g.n })), excluded: r.excluded, held: r.held };
  const rows = (r.games || []).flatMap(g => g.rows || []);
  C('F-T4a', '返した行のすべてで team が自分の球団', r.ok !== false && rows.every(x => x.team === my), { my, rows: rows.length, notMine: rows.filter(x => x.team !== my).length });
  const sameRows = r.games && r.games.length === E.games.length && r.games.every((g, i) => g.key === E.games[i].key && hh(g.rows) === hh(E.games[i].rows));
  C('F-T4b', '返した行の数が記録から数えた数と同じで、行の中身が記録と同じ', r.total === E.total && rows.length === E.total && sameRows, { answer: r.total, rows: rows.length, expect: E.total, sameRows });
  C('F-T4c', '相手の球団の守備の行 0', rows.filter(x => E.oppTeams.has(x.team)).length === 0 && rows.filter(x => x.team !== my).length === 0, { oppRows: rows.filter(x => x.team !== my).length, oppTeams: [...E.oppTeams] });
  C('F-T4d', 'excluded.opponent が記録から数えた相手の行の数と同じ', r.excluded && r.excluded.opponent === E.opp, { answer: r.excluded && r.excluded.opponent, expect: E.opp });
  const badKeys = (r.games || []).flatMap(g => Object.keys(g).filter(k => !GAME_KEYS.includes(k)));
  C('F-T4e', '返した試合の欄が key・y・round・day・home・away・score（と n・rows）だけ', badKeys.length === 0, { badKeys: [...new Set(badKeys)] });
  if (!(E.total >= 1)) C('F-T4n', '対象の行が 0（未確認）', 'UNV', { expect: E.total });
  // ---- F-T5 ----
  const opp = [...E.oppTeams][0] || (R.data.recent.map(g => g.home !== my ? g.home : g.away).find(t => t && t !== my));
  const r5a = await H.run({ command: 'getOwnSignHistory', args: { team: opp } }), r5b = await H.run({ command: 'getOwnSignHistory', args: { team: my } });
  C('F-T5a', '相手の球団を渡すと NOT_MY_TEAM（行が無い）', !!opp && r5a.ok === false && r5a.error && r5a.error.code === 'NOT_MY_TEAM' && !('games' in r5a), { opp, ok: r5a.ok, code: r5a.error && r5a.error.code });
  C('F-T5b', '自分の球団を渡すと、渡さないときと同じ答え（ms・requestId を除く）', hh(body(r5b)) === hh(body(r)), { a: hh(body(r)), b: hh(body(r5b)) });
  // ---- F-T10 ----
  const fb = fp(); const r10 = await H.run({ command: 'getOwnBatterySign', args: {} }); const fa = fp(); const msg = String(r10.error && r10.error.message || '');
  C('F-T10a', 'getOwnBatterySign が ok:false・NOT_READY。文に「投球の前で止まれない」「未対応」「getOwnSignHistory」', r10.ok === false && r10.error && r10.error.code === 'NOT_READY' && ['投球の前で止まれない', '未対応', 'getOwnSignHistory'].every(w => msg.includes(w)), { ok: r10.ok, code: r10.error && r10.error.code, msg });
  C('F-T10b', '呼ぶ前と後で、セーブ（日・試合の数をふくむ）・乱数・時計・1035 の記録が同じ', hh(fb) === hh(fa), { before: fb, after: fa });
  const r10c = await H.run({ command: 'getOwnBatterySign', args: { team: opp } });
  C('F-T10c', '相手の球団を渡すと NOT_MY_TEAM', r10c.ok === false && r10c.error && r10c.error.code === 'NOT_MY_TEAM', { code: r10c.error && r10c.error.code });
  // ---- F-T8 ----
  const f8a = fp(), ro8 = H.roChanged || 0; let bad = 0;
  for (let i = 0; i < 100; i++) { const x = await H.run({ command: 'getOwnSignHistory', args: {} }); if (hh(body(x)) !== hh(body(r))) bad++; await H.run({ command: 'getOwnBatterySign', args: {} }); }
  const f8b = fp();
  C('F-T8', '各 100 回：セーブ・乱数・時計・S.ai1035 が変わらない、roChanged 0、答えが毎回同じ', hh(f8a) === hh(f8b) && (H.roChanged || 0) === ro8 && bad === 0, { before: f8a, after: f8b, roChanged: (H.roChanged || 0) - ro8, differentAnswers: bad });
  // ---- F-T9 ----
  const d0 = H.getOwnSignHistory({}), h0 = hh(d0);
  if (d0.games && d0.games[0]) { if (d0.games[0].rows[0]) d0.games[0].rows[0].req = ['X', 99]; d0.games[0].rows.push({ fake: 1 }); d0.games.splice(0, 1); }
  const d1 = H.getOwnSignHistory({});
  C('F-T9', '答えを書きかえても、もう一度呼んだ答えと S.ai1035 は元のまま', hh(d1) === h0 && fp().ai === f0.ai, { first: h0, again: hh(d1), ai: [f0.ai, fp().ai] });
  // ---- F-T11 前半 ----
  const rm = fs.existsSync(path.join(hd, 'README.md')) ? fs.readFileSync(path.join(hd, 'README.md'), 'utf8') : '';
  C('F-T11a', 'COMMANDS と RO_METHODS に2つの命令、README に2つの行', R.data.commands.inCOMMANDS.every(Boolean) && R.data.commands.inRO.every(Boolean) && rm.includes('`getOwnSignHistory`') && rm.includes('`getOwnBatterySign`'), R.data.commands);
  const fEnd = fp(); C('F-T8z', '読むだけの検査の全体で、セーブ・乱数・時計・S.ai1035 が最初と同じ', hh(fEnd) === hh(f0) && (H.roChanged || 0) === ro0, { start: f0, end: fEnd, roChanged: (H.roChanged || 0) - ro0 });
  // ---- F-T6（記録を書きかえる。セーブしない） ----
  { const rec = N().S.ai1035.recent; let mineDel = 0, oppDel = 0;
    for (const g of rec) { if (g.home !== my && g.away !== my) continue; for (const x of g.rows || []) { if (x.team === my && mineDel < 3) { delete x.team; mineDel++; } else if (x.team != null && x.team !== my && oppDel < 2) { delete x.team; oppDel++; } } }
    const E6 = expect(N(), my), r6 = H.getOwnSignHistory({}), rows6 = r6.games.flatMap(g => g.rows);
    C('F-T6', 'team を消した行は返らず、held.noTeam に同じ数', r6.held.noTeam === E.noTeam + mineDel + oppDel && r6.total === E.total - mineDel && rows6.every(x => x.team === my), { removedMine: mineDel, removedOpp: oppDel, held: r6.held.noTeam, heldBefore: E.noTeam, total: r6.total, expectTotal: E.total - mineDel, expect6: E6.total }); }
  // ---- F-T7（別の実行：設定を書きかえる。セーブしない） ----
  { const H2 = await open(seed); const N2 = H2._need(), my2 = H2._myTeam(N2); N2.ai1035Log = 'all';
    const s = await H2.run({ command: 'advanceGames', args: { n: 1 } }); const rec2 = (N2.S.ai1035 || {}).recent || [];
    const r7 = H2.getOwnSignHistory({}); const E7 = expect(N2, my2);
    C('F-T7a', "N.ai1035Log='all' で1日進めた記録で、自分の球団が出ない試合の行が返らない", s.ok !== false && r7.excluded.otherGames === E7.otherGames && E7.otherGames >= 1 && r7.games.every(g => g.home === my2 || g.away === my2), { advance: s.ok !== false, recent: rec2.map(g => [g.home, g.away, (g.rows || []).length]), otherGames: r7.excluded.otherGames, expect: E7.otherGames, games: r7.games.map(g => [g.home, g.away, g.n]) });
    if (N2.mgr) N2.mgr.team = null; if (N2.me) N2.me.team = null;
    const r7b = H2.getOwnSignHistory({});
    C('F-T7b', '自分の球団を無しにすると、試合 0・球 0', r7b.team === null && r7b.games.length === 0 && r7b.total === 0, { team: r7b.team, games: r7b.games.length, total: r7b.total }); }
  console.log('CI4_OWN_DONE'); process.exit(process.exitCode || 0);   // 版2：ヘッドレスを開いたままだと Node が終わらない（1回目の own_152p で、検査がすべて終わったあとも残った）ので、明示的に終える
})().catch(e => { C('ERR', '道具の誤り', false, String(e && e.stack || e).slice(0, 600)); console.log('CI4_OWN_DONE'); process.exit(1); });
