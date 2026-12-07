// CI4 第2段.2b-2 の試験（ヘッドレス）：自分の球団のサインの命令の説明・誤りの種類・新しい欄（G-T4〜G-T10・G-T13）。
// 計画：work/ci4e/CI4_S2_2b2_PLAN.md §2・§4（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_own2.js <headlessDir> <out.json> --save <save.json> [--games 2] [--seed 31]
// node ci4_own2.js <headlessDir> <out.json> --save <save.json> --oldeng   （G-T5d：新しい headless-api.js と、own の枝が無い古いエンジンの組み合わせ）
//   ・期待の値は、道具が S.ai1035.recent（記録）から別に数える（命令の答えを使わない）。
//   ・記録や設定を書きかえる検査（G-T5c・G-T7・G-T9b・G-T8）は、それぞれ別に開いた実行で行い、セーブしない（捨てる）。
//   ・G-T9b は**作った記録**（本物の試合の行を写して 600 行にし、pitches を書きかえる）の試験。
//   ・版2（2026-12-07、計画 §5）：--oldeng に --id G-T5d-2 を渡せるようにした（検査の名前だけ）。--g8c で G-T13 と G-T8c（'all' で1つ・元にもどして1つ、を混ざるまで 12 回まで）だけを行う。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; }, flag = k => a.includes('--' + k);
const API = require(path.resolve(hd) + '/headless-api.js'), { DotHeadless } = API;
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const body = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return r; const { ms, requestId, ...x } = r; return x; };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const cp = o => JSON.parse(JSON.stringify(o));
const seed = +(opt('seed') || 31), games = +(opt('games') || 0), saveP = path.resolve(opt('save'));
async function open() {
  const H = new DotHeadless({ seed, quiet: true });
  const r = await H.run({ command: 'loadSave', args: { path: saveP } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
  if (games > 0) { const s = await H.run({ command: 'advanceGames', args: { n: games } }); if (s.ok === false) throw new Error('advanceGames ' + JSON.stringify(s.error)); }
  return H;
}
const isOwn = (g, my) => g && (g.home === my || g.away === my);
function expect(N, my) {
  const rec = cp((N.S && N.S.ai1035 && N.S.ai1035.recent) || []); const e = { games: [], total: 0, opp: 0, noTeam: 0, otherGames: 0, oppTeams: new Set() };
  for (const g of rec) { if (!g || my == null) continue;
    if (!isOwn(g, my)) { e.otherGames++; continue; }
    const rows = []; for (const r of g.rows || []) { if (!r || r.team == null) { e.noTeam++; continue; } if (r.team !== my) { e.opp++; e.oppTeams.add(r.team); continue; } rows.push(r); }
    e.games.push({ key: g.key, rows }); e.total += rows.length; }
  return e;
}
const own = (H, args) => H.run({ command: 'getOwnSignHistory', args: args || {} });
const isErr = (r, code) => r && r.ok === false && r.error && r.error.code === code && !('games' in r) && !('rows' in r);
(async () => {
  // ---- G-T13：試験の条件 ----
  R.data.cond = { seed, games, save: path.basename(saveP), saveSha256: shaF(saveP), hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), mode: flag('oldeng') ? 'oldeng' : 'main' };
  C('G-T13', '出力に種・セーブ・エンジンと headless-api.js の sha256・ヘッドレスのフォルダを書いた', !!(R.data.cond.saveSha256 && R.data.cond.engineSha256 && R.data.cond.apiSha256), R.data.cond);
  if (flag('oldeng')) {   // G-T5d
    const H = await open(); const r = await own(H, {});
    C(opt('id') || 'G-T5d', '古いエンジン（hlCi4 に own が無い）では誤り NOT_AVAILABLE で、答えを作らない', isErr(r, 'NOT_AVAILABLE'), { ok: r.ok, code: r.error && r.error.code, msg: r.error && r.error.message, hasGames: 'games' in r });
    console.log('CI4_OWN2_DONE'); process.exit(process.exitCode || 0);
  }
  if (flag('g8c')) {   // G-T8c（計画 §5）
    const H3 = await open(); const N3 = H3._need(), my3 = H3._myTeam(N3), had = Object.prototype.hasOwnProperty.call(N3, 'ai1035Log'), orig = N3.ai1035Log;
    const recent = () => (N3.S.ai1035 || {}).recent || [], mixed = () => recent().some(g => isOwn(g, my3)) && recent().some(g => g && !isOwn(g, my3));
    const recSum = () => recent().map(g => [g.key, g.home, g.away, (g.rows || []).length]); const tries = []; let ok = false;
    for (let i = 0; i < 12 && !ok; i++) {
      N3.ai1035Log = 'all'; const s1 = await H3.run({ command: 'advanceGames', args: { n: 1 } });
      if (had) N3.ai1035Log = orig; else delete N3.ai1035Log; const s2 = await H3.run({ command: 'advanceGames', args: { n: 1 } });
      tries.push({ i, a: s1.ok !== false, b: s2.ok !== false, got: [s1.gamesAdvanced, s2.gamesAdvanced], recent: recSum() }); ok = mixed();
      if (s1.ok === false || s2.ok === false) break; }
    R.data.g8c = tries;
    if (ok) { const E8 = expect(N3, my3), r = await own(H3, {}), rows = (r.games || []).flatMap(g => g.rows || []);
      C('G-T8c', "'all' で1つ・元にもどして1つ進めて混ざった recent で1回呼ぶ：返す試合は自分の試合だけ・excluded.otherGames が数えた数と同じ・行はすべて自分の球団", r.ok !== false && E8.games.length >= 1 && E8.otherGames >= 1 && r.games.length === E8.games.length && r.games.every(g => isOwn(g, my3)) && r.excluded.otherGames === E8.otherGames && rows.every(x => x.team === my3) && r.total === E8.total,
        { tries: tries.length, recent: recSum(), games: (r.games || []).map(g => g.key), otherGames: r.excluded && r.excluded.otherGames, expectOther: E8.otherGames, total: r.total, expectTotal: E8.total });
      const other = recent().find(g => g && !isOwn(g, my3)), ro = await own(H3, { game: other.key });
      C('G-T8c2', 'ほかの試合の key を game に渡す → gameFound 真・試合 0・excluded.otherGames 1', ro.ok !== false && ro.gameFound === true && ro.games.length === 0 && ro.excluded.otherGames === 1, { key: other.key, gameFound: ro.gameFound, games: ro.games && ro.games.length, otherGames: ro.excluded && ro.excluded.otherGames });
    } else C('G-T8c', '12 回くり返しても混ざらなかった（未確認）', 'UNV', { tries });
    console.log('CI4_OWN2_DONE'); process.exit(process.exitCode || 0);
  }
  const H = await open(); const N = () => H._need(), my = H._myTeam(N());
  const fp = () => ({ save: hh(H.saveText()), rng: String(H._rngState()), clk: String(H.w.__detGet ? H.w.__detGet() : null), ai: hh(N().S.ai1035 || null) });
  const f0 = fp(), ro0 = H.roChanged || 0;
  const E = expect(N(), my), base = await own(H, {});
  R.data.my = my; R.data.recent = ((N().S.ai1035 || {}).recent || []).map(g => ({ key: g.key, home: g.home, away: g.away, rows: (g.rows || []).length, pitches: g.pitches }));
  R.data.base = { ok: base.ok, total: base.total, games: (base.games || []).map(g => ({ key: g.key, n: g.n, cut: g.cut })), excluded: base.excluded, held: base.held, source: base.source };
  const opp = [...E.oppTeams][0];
  // ---- G-T4 ----
  const fb = fp(), r4 = await H.run({ command: 'getOwnBatterySign', args: {} }), fa = fp(), msg = String(r4.error && r4.error.message || '');
  const words = ['未対応', '投球の前で止まれない', '生中継', '打席の前', 'getOwnSignHistory'];
  C('G-T4a', 'getOwnBatterySign が ok:false・NOT_READY。文に「未対応」「投球の前で止まれない」「生中継」「打席の前」「getOwnSignHistory」があり、「（試合は1試合単位で進む）」が無い', r4.ok === false && r4.error && r4.error.code === 'NOT_READY' && words.every(w => msg.includes(w)) && !msg.includes('（試合は1試合単位で進む）'), { code: r4.error && r4.error.code, msg, missing: words.filter(w => !msg.includes(w)) });
  C('G-T4b', '呼ぶ前と後で、セーブ・乱数・時計・1035 の記録が同じ', hh(fb) === hh(fa), { before: fb, after: fa });
  // ---- G-T5a・b ----
  const r5a = await own(H, { team: opp });
  C('G-T5a', '相手の球団を渡すと NOT_MY_TEAM（行が無い）', !!opp && isErr(r5a, 'NOT_MY_TEAM'), { opp, code: r5a.error && r5a.error.code });
  const lower = String(my).toLowerCase() !== String(my) ? String(my).toLowerCase() : String(my) + 'x';
  const shapes = [['小文字', lower], ['空文字', ''], ['数 0', 0], ['配列', [my]], ['物', { id: my }]], res5 = [];
  for (const [nm, v] of shapes) { const x = await own(H, { team: v }); res5.push({ nm, v, code: x.error && x.error.code, ok: isErr(x, 'NOT_MY_TEAM') }); }
  const rNull = await own(H, { team: null });
  C('G-T5b', "team が小文字・空文字・数・配列・物ならどれも NOT_MY_TEAM（行が無い）。null・省略なら自分の球団の答え", res5.every(x => x.ok) && hh(body(rNull)) === hh(body(base)) && base.ok !== false && base.team === my, { shapes: res5, nullSame: hh(body(rNull)) === hh(body(base)) });
  // ---- G-T6 ----
  const ownKey = E.games[0] && E.games[0].key;
  const r6a = await own(H, { game: ownKey }), r6b = await own(H, { game: 'no-such-key-xyz' }), r6c = await own(H, { game: 12345 });
  C('G-T6a', 'recent の自分の試合の key → その試合だけ・gameAsked がその key・gameFound 真・行が記録と同じ', ownKey != null && r6a.ok !== false && r6a.games.length === 1 && r6a.games[0].key === ownKey && r6a.gameAsked === ownKey && r6a.gameFound === true && hh(r6a.games[0].rows) === hh(E.games[0].rows) && r6a.total === E.games[0].rows.length, { ownKey, games: (r6a.games || []).map(g => g.key), gameAsked: r6a.gameAsked, gameFound: r6a.gameFound, total: r6a.total, expect: E.games[0] && E.games[0].rows.length });
  C('G-T6b', 'recent に無い key → 試合 0・gameFound 偽', r6b.ok !== false && r6b.games.length === 0 && r6b.gameFound === false && r6b.gameAsked === 'no-such-key-xyz' && r6b.total === 0, { games: r6b.games && r6b.games.length, gameFound: r6b.gameFound, gameAsked: r6b.gameAsked });
  C('G-T6c', '数の 12345 → 試合 0・gameFound 偽', r6c.ok !== false && r6c.games.length === 0 && r6c.gameFound === false && r6c.gameAsked === 12345, { games: r6c.games && r6c.games.length, gameFound: r6c.gameFound, gameAsked: r6c.gameAsked });
  C('G-T6d', '引数なし → gameAsked・gameFound の欄が無い', base.ok !== false && !('gameAsked' in base) && !('gameFound' in base), { keys: Object.keys(base) });
  // ---- G-T9a ----
  const recNow = N().S.ai1035.recent || [], cutRows = (base.games || []).map(g => { const rg = recNow.find(x => x && x.key === g.key) || {}; const n = (rg.rows || []).length; return { key: g.key, cut: g.cut, rows: n, pitches: rg.pitches, expect: n >= 600 && Number(rg.pitches) > n }; });
  C('G-T9a', '本物の記録のどの試合も、cut が「行が 600 に達し、かつ pitches が行より多い」と同じ', cutRows.length >= 1 && cutRows.every(x => typeof x.cut === 'boolean' && x.cut === x.expect), { games: cutRows });
  const fEnd = fp();
  C('G-ROz', '（追加）ここまでの読むだけの検査の全体で、セーブ・乱数・時計・S.ai1035 が最初と同じ、roChanged 0', hh(fEnd) === hh(f0) && (H.roChanged || 0) === ro0, { start: f0, end: fEnd, roChanged: (H.roChanged || 0) - ro0 });
  // ---- G-T7・G-T5c・G-T9b（別の実行。書きかえる。セーブしない） ----
  { const H2 = await open(); const N2 = H2._need(), my2 = H2._myTeam(N2), E2 = expect(N2, my2), opp2 = [...E2.oppTeams][0];
    R.data.shape = { mgr: !!N2.mgr, mgrTeam: N2.mgr ? N2.mgr.team : null, me: !!N2.me, meTeam: N2.me ? N2.me.team : null };
    const rA = await own(H2, {}); const mg = N2.mgr, me0 = N2.me;
    N2.mgr = null; N2.me = Object.assign({}, me0 || {}, { team: my2 });
    const rB = await own(H2, {}), myB = H2._myTeam(N2);
    C('G-T7a', 'N.mgr を無しにして N.me.team だけ → N.mgr.team のときと同じ答え', myB === my2 && rB.ok !== false && hh(body(rB)) === hh(body(rA)), { shape: R.data.shape, myB, same: hh(body(rB)) === hh(body(rA)), total: [rA.total, rB.total] });
    N2.mgr = mg; N2.me = Object.assign({}, me0 || {}, { team: opp2 });
    const rC = await own(H2, {}), rowsC = (rC.games || []).flatMap(g => g.rows || []);
    C('G-T7b', 'N.mgr.team と N.me.team が両方あって値がちがう → N.mgr.team の球団の行だけ（ヘッドレスと本体で同じ）', H2._myTeam(N2) === my2 && rC.ok !== false && rC.team === my2 && rowsC.every(x => x.team === my2) && hh(body(rC)) === hh(body(rA)), { mgrTeam: N2.mgr && N2.mgr.team, meTeam: opp2, team: rC.team, rows: rowsC.length, same: hh(body(rC)) === hh(body(rA)) });
    N2.me = me0;
    H2._myTeam = () => opp2; const rD = await own(H2, { team: opp2 }); delete H2._myTeam;
    C('G-T5c', 'ヘッドレスの _myTeam だけを別の球団にずらし、本体が NOT_MY_TEAM を返す形 → 命令の誤りが NOT_MY_TEAM（BAD_ARGS でない）で行が無い', isErr(rD, 'NOT_MY_TEAM'), { shifted: opp2, code: rD.error && rD.error.code, msg: rD.error && rD.error.message });
    // G-T9b（作った記録）
    const rec = N2.S.ai1035.recent, g0 = rec.find(g => isOwn(g, my2)); const r0 = g0.rows, p0 = g0.pitches;
    const pad = []; for (let i = 0; pad.length < 600; i++) pad.push(cp(r0[i % r0.length]));
    g0.rows = pad; g0.pitches = 650; const c1 = H2.getOwnSignHistory({ game: g0.key });
    g0.pitches = 600; const c2 = H2.getOwnSignHistory({ game: g0.key });
    g0.rows = r0; g0.pitches = 650; const c3 = H2.getOwnSignHistory({ game: g0.key });
    g0.pitches = p0;
    const cv = x => x && x.games && x.games[0] ? x.games[0].cut : 'none';
    C('G-T9b', '作った記録：行 600・pitches 650 → cut 真。行 600・pitches 600 → 偽。行が 600 未満・pitches 650 → 偽', cv(c1) === true && cv(c2) === false && cv(c3) === false, { key: g0.key, origRows: r0.length, cut600_650: cv(c1), cut600_600: cv(c2), cutOrig_650: cv(c3) }); }
  // ---- G-T8（別の実行。設定を書きかえる。セーブしない） ----
  { const H3 = await open(); const N3 = H3._need(), my3 = H3._myTeam(N3), had = Object.prototype.hasOwnProperty.call(N3, 'ai1035Log'), orig = N3.ai1035Log;
    const mixed = () => { const rec = (N3.S.ai1035 || {}).recent || []; return rec.some(g => isOwn(g, my3)) && rec.some(g => g && !isOwn(g, my3)); };
    const recSum = () => ((N3.S.ai1035 || {}).recent || []).map(g => [g.key, g.home, g.away, (g.rows || []).length]);
    const check8 = async (id, d) => { const E8 = expect(N3, my3), r = await own(H3, {}), rows = (r.games || []).flatMap(g => g.rows || []);
      C(id, d, r.ok !== false && E8.games.length >= 1 && E8.otherGames >= 1 && r.games.length === E8.games.length && r.games.every(g => isOwn(g, my3)) && r.excluded.otherGames === E8.otherGames && rows.every(x => x.team === my3) && r.total === E8.total,
        { recent: recSum(), games: (r.games || []).map(g => g.key), otherGames: r.excluded && r.excluded.otherGames, expectOther: E8.otherGames, total: r.total, expectTotal: E8.total }); };
    N3.ai1035Log = 'all'; let steps = 0;
    for (; steps < 10 && !mixed(); steps++) { const s = await H3.run({ command: 'advanceGames', args: { n: 1 } }); if (s.ok === false) { C('G-T8a', '進める命令の誤り', false, s.error); break; } }
    R.data.g8a = { steps, mixed: mixed(), recent: recSum() };
    if (mixed()) await check8('G-T8a', "N.ai1035Log='all' で自分の試合を1つずつ進め、混ざった recent で1回呼ぶ：返す試合は自分の試合だけ・excluded.otherGames が数えた数と同じ・行はすべて自分の球団");
    else C('G-T8a', "N.ai1035Log='all' で 10 回進めても、recent に自分の試合とほかの試合が混ざらなかった（未確認）", 'UNV', R.data.g8a);
    if (had) N3.ai1035Log = orig; else delete N3.ai1035Log;
    const s2 = await H3.run({ command: 'advanceGames', args: { n: 1 } });
    if (s2.ok !== false && mixed()) {
      await check8('G-T8b', 'N.ai1035Log を元にもどして自分の試合を1つ進めた recent（ほかの試合・自分の試合）で、(a) と同じ基準');
      const other = ((N3.S.ai1035 || {}).recent || []).find(g => g && !isOwn(g, my3)); const ro = await own(H3, { game: other.key });
      C('G-T8b2', 'ほかの試合の key を game に渡す → gameFound 真・試合 0・excluded.otherGames 1', ro.ok !== false && ro.gameFound === true && ro.games.length === 0 && ro.excluded.otherGames === 1, { key: other.key, gameFound: ro.gameFound, games: ro.games && ro.games.length, otherGames: ro.excluded && ro.excluded.otherGames });
    } else C('G-T8b', '元にもどして1つ進めても混ざらなかった（未確認）', 'UNV', { advance: s2.ok !== false, recent: recSum() }); }
  // ---- G-T10（生中継。同じセーブ・同じ種の2つの実行 A・B） ----
  { const live = async (withReads) => { const L = await open(); const o = { };
      const h0 = await own(L, {}); o.h0 = hh(body(h0)); o.h0keys = (h0.games || []).map(g => g.key);
      const ls = await L.run({ command: 'liveStart', args: { notify: ['every'] } }); o.liveStart = { ok: ls.ok, err: ls.error, decision: !!ls.decision, done: !!ls.done };
      if (withReads) { const hl = await own(L, {}), bl = await L.run({ command: 'getOwnBatterySign', args: {} }); o.hLive = hh(body(hl)); o.bLive = bl.error && bl.error.code; let bad = 0;
        for (let i = 0; i < 100; i++) { const x = await own(L, {}); if (hh(body(x)) !== o.hLive) bad++; const y = await L.run({ command: 'getOwnBatterySign', args: {} }); if (!(y.error && y.error.code === 'NOT_READY')) bad++; } o.badReads = bad; }
      let lc = await L.run({ command: 'liveCommand', args: { command: { auto: 'both', notify: [] } } }), n = 1;
      while (lc.ok !== false && !lc.done && n < 60) { lc = await L.run({ command: 'liveCommand', args: { command: { auto: 'both' } } }); n++; }
      o.live = { ok: lc.ok, done: !!lc.done, calls: n, err: lc.error }; o.game = hh(lc.game || body(lc)); o.gameView = lc.game ? { score: lc.game.score, used: lc.game.used } : null;
      o.save = hh(L.saveText()); o.rng = String(L._rngState());
      const ha = await own(L, {}), rec = (L._need().S.ai1035 || {}).recent || [], last = rec[rec.length - 1];
      o.lastKey = last && last.key; o.lastOwn = isOwn(last, L._myTeam(L._need())); o.afterKeys = (ha.games || []).map(g => g.key); return o; };
    const A = await live(true), B = await live(false); R.data.live = { A, B };
    C('G-T10a', '試合の結果（スコア・実際に出た選手）・終わったあとのセーブの文字のハッシュ・乱数が、生中継の最中に読んだ A と読まない B で同じ', A.liveStart.ok !== false && A.live.done && B.live.done && A.game === B.game && A.save === B.save && A.rng === B.rng, { A: { game: A.game, save: A.save, rng: A.rng, live: A.live, view: A.gameView }, B: { game: B.game, save: B.save, rng: B.rng, live: B.live } });
    C('G-T10b', '生中継の最中の getOwnSignHistory の答えは liveStart の前と同じ（途中の試合は入らない）。各 100 回で毎回同じ', A.liveStart.decision && A.hLive === A.h0 && A.badReads === 0, { h0: A.h0, hLive: A.hLive, decision: A.liveStart.decision, badReads: A.badReads });
    C('G-T10c', '生中継の最中の getOwnBatterySign は NOT_READY', A.bLive === 'NOT_READY', { code: A.bLive });
    C('G-T10d', '試合が終わったあとの答えに、その試合（自分の試合）が入る', A.live.done && A.lastOwn && A.afterKeys.includes(A.lastKey) && !A.h0keys.includes(A.lastKey), { lastKey: A.lastKey, lastOwn: A.lastOwn, before: A.h0keys, after: A.afterKeys }); }
  console.log('CI4_OWN2_DONE'); process.exit(process.exitCode || 0);
})().catch(e => { C('ERR', '道具の誤り', false, String(e && e.stack || e).slice(0, 600)); console.log('CI4_OWN2_DONE'); process.exit(1); });
