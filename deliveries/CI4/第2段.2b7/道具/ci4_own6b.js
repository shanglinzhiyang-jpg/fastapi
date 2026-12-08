// ci4_own6b.js（CI4 第2段.2b-7）：ci4_own6.js の写しに、審査 B6-T7 の指摘4 の直し（自分の球団が打つ次の打席に aim:null をもどす）と、終わりの process.exit を足した。計画 deliveries/CI4/第2段.2b7/CI4_S2_2b7_PLAN.md §2 B7-T4。
// CI4 第2段.2b-6 の試験（ヘッドレス）：README の直し（B6-T2）と、直した文が本物の記録と合うか（B6-T3a〜c）。
// 計画：deliveries/CI4/第2段.2b6/CI4_S2_2b6_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_own6.js <headlessDir> <out.json> --save <save.json> [--games 2] [--seed 31] [--from 2] [--days 15]
//   ・sign（白箱）：生中継で、--from 打席目以降で自分の球団が守る最初の打席の前に、試験の道具がエンジンの中の V.cmd.sign を 7 にし、
//     自分の球団が守る次の打席の前に 10、その次の打席の前に null にもどす（ヘッドレスの命令に配球サインは無い。ブラウザの配球サインと同じ値を直接入れる。ゲームの命令ではない）。
//   ・aim：--from 打席目以降で自分の球団が打つ最初の打席に liveCommand の aim:'st'・hr:true。終わった試合の記録（S.ai1035.recent の rows）を道具が直接読む。
//   ・B6-T3c：別に開いた実行で、指示なしで1試合ずつ --days 回進め、新しく入った自分の球団の試合の行を集める（同じ試合は key で1回だけ）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), FROM = +(opt('from') || 2), games = +(opt('games') || 0), DAYS = +(opt('days') || 15), saveP = path.resolve(opt('save'));
async function open() { const H = new DotHeadless({ seed, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: saveP } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
  if (games > 0) { const s = await H.run({ command: 'advanceGames', args: { n: games } }); if (s.ok === false) throw new Error('advanceGames ' + JSON.stringify(s.error)); } return H; }
const isOwn = (g, my) => g && (g.home === my || g.away === my);
const own = (H, args) => H.run({ command: 'getOwnSignHistory', args: args || {} });
const slim = r => ({ key: r._key, id: r.id, pa: r.pa, n: r.n, team: r.team, req: r.req, ag: r.ag, reject: r.reject, reason: r.reason, source: r.source, forced: r.forced, exception: r.exception, k: r.k, result: r.result });
const rowsOf = ans => [].concat(...(ans.games || []).map(g => (g.rows || []).map(r => ({ ...r, _key: g.key }))));
const zOf = v => Array.isArray(v) ? v[1] : null;
(async () => {
  R.data.cond = { seed, games, from: FROM, days: DAYS, save: path.basename(saveP), saveSha256: shaF(saveP), hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), liveSha256: shaF(path.join(hd, 'headless-live.js')), readmeSha256: shaF(path.join(hd, 'README.md')) };
  C('B6-COND', '試験の条件（種・セーブ・engine.js・headless-api.js・headless-live.js・README の sha256）', !!(R.data.cond.saveSha256 && R.data.cond.engineSha256 && R.data.cond.apiSha256), R.data.cond);
  // ---- B6-T2（README の第2段.2b の節） ----
  const rd = fs.readFileSync(path.join(hd, 'README.md'), 'utf8'), at = rd.indexOf('## CI4 第2段.2b：'), nx = at >= 0 ? rd.indexOf('\n## ', at + 5) : -1, sec = at >= 0 ? rd.slice(at, nx > 0 ? nx : undefined) : '';
  const W = ['2b-5・2b-6 で説明を直した', 'ブラウザだけ。ヘッドレスの生中継には無い', "`source` はいつも 'M'", '`reject` 0（首振りをしない）', '`reason` 空', '出した打席の全部の球にかかる', '`forced` が真になるのは次の3つだけ',
    "(3) 相手のバント・スクイズの球（`source` は 'C' か 'P'", "'CENTER-02'・'FORK-HIGH'", 'いまのエンジンでは自分の球団が守った行に出ない', '`manualOther`', '相手の球団が守った行にだけ付く', '`excluded.opponent` に数える',
    '記録の `rows` の長さ', '守備の球団が無い行もふくむ', '自分の球団と同じ文字のとき', '`team` を渡すと〔どの値でも〕NOT_MY_TEAM'];
  const Nn = ['行の `forced` が真になるのは、(1) 監督の作戦の球、(2) 相手のバント', '両球団の行の合計', '自分の球団が無いセーブでも NOT_READY', '行の合計で見るので'];
  C('B6-T2', 'README の第2段.2b の節に決めた言葉があり、消す言葉が無い', !!sec && W.every(w => sec.includes(w)) && Nn.every(w => !sec.includes(w)), { missing: W.filter(w => !sec.includes(w)), stillThere: Nn.filter(w => sec.includes(w)), secChars: sec.length });
  // ---- 生中継（sign・aim） ----
  const live = async (mode) => { const L = await open(); const o = { mode, steps: 0, marks: [] }; let st = await L.run({ command: 'liveStart', args: { notify: ['every'] } }); o.liveStart = { ok: st.ok, err: st.error, done: !!st.done };
    st = await L.run({ command: 'liveStatus', args: {} }); let k = 0, lc = null, step = 0;
    while (st.ok !== false && st.active && k < 400) {
      const d = st.decision || {}, pa = st.pa || 0, fld = d.side === 'fielding', bat = d.side === 'batting'; let cmd = {};
      if (mode === 'sign' && fld && pa >= FROM && step < 3) { const V = L._live && L._live.V; const z = [7, 10, null][step];
        if (!V || !V.cmd) { o.noV = true; break; } V.cmd.sign = z; o.marks.push({ pa, sign: z, inning: d.inning, half: d.half, pitcher: d.pitcher && d.pitcher.id }); step++; }
      else if (mode === 'aim' && bat && pa >= FROM && step < 2) { if (step === 0) { cmd = { aim: 'st', hr: true }; o.marks.push({ pa, aim: 'st', hr: true, inning: d.inning, half: d.half }); } else { cmd = { aim: null }; o.reset = { pa, aim: null }; } step++; }
      lc = await L.run({ command: 'liveCommand', args: { command: cmd } }); if (lc.ok === false) { o.cmdErr = lc.error; break; } if (lc.done) break;
      st = await L.run({ command: 'liveStatus', args: {} }); k++; }
    o.steps = k; o.live = { ok: lc && lc.ok, done: !!(lc && lc.done), err: lc && lc.error }; o.save = hh(L.saveText()); o.rng = String(L._rngState());
    const N = L._need(), my = L._myTeam(N), ha = await own(L, {}), rc = (N.S.ai1035 || {}).recent || [], last = rc[rc.length - 1]; o.my = my; o.lastKey = last && last.key; o.lastOwn = isOwn(last, my);
    const lg = (ha.games || []).find(g => g.key === o.lastKey); o.rows = lg ? rowsOf({ games: [lg] }) : []; o.raw = last && Array.isArray(last.rows) ? last.rows.filter(Boolean).map(r => ({ ...r, _key: last.key })) : []; o.excluded = ha.excluded || null; return o; };
  const SG = await live('sign'), AM = await live('aim');
  const sumL = o => ({ mode: o.mode, marks: o.marks, reset: o.reset || null, noV: !!o.noV, live: o.live, cmdErr: o.cmdErr || null, my: o.my, lastKey: o.lastKey, lastOwn: o.lastOwn, rows: o.rows.length, raw: o.raw.length, excluded: o.excluded, manager: o.rows.filter(r => r.exception === 'MANAGER').length, manual: o.rows.filter(r => r.exception === 'MANUAL').length, save: o.save, rng: o.rng });
  R.data.live = { sign: sumL(SG), aim: sumL(AM) };
  // B6-T3a：配球サイン（白箱）
  { const m = SG.marks.filter(x => x.sign != null);
    if (m.length < 2 || SG.noV) C('B6-T3a', '配球サインの球の行が README の文と合う', 'UNV', { why: SG.noV ? 'エンジンの中の V.cmd に届かなかった' : '自分の球団が守る打席が2つ来なかった', sign: R.data.live.sign });
    else { const per = m.map(x => { const rs = SG.rows.filter(r => r.pa === x.pa); return { pa: x.pa, sign: x.sign, rows: rs.length, bad: rs.filter(r => !(r.exception === 'MANAGER' && r.source === 'M' && r.forced === true && zOf(r.req) === x.sign && zOf(r.ag) === x.sign && r.reject === 0 && Array.isArray(r.reason) && r.reason.length === 0)).map(slim), rowsSample: rs.slice(0, 6).map(slim) }; });
      const mg = SG.rows.filter(r => r.exception === 'MANAGER'), outside = mg.filter(r => !m.some(x => x.pa === r.pa)), cpMg = SG.rows.filter(r => r.exception === 'MANAGER' && (r.source === 'C' || r.source === 'P'));
      C('B6-T3a', "配球サイン（7・10）を入れた2打席に自分の球団の行がそれぞれ1つ以上あり、どれも exception 'MANAGER'・source 'M'・forced 真・req と ag のコースが指示のコース・reject 0・reason 空。MANAGER の行はその2打席だけ。source C・P で MANAGER の行が 0",
        SG.live.done && SG.lastOwn && per.every(p => p.rows > 0 && p.bad.length === 0) && outside.length === 0 && cpMg.length === 0,
        { marks: SG.marks, per, managerRows: mg.length, managerOutside: outside.map(slim), sourceCPManager: cpMg.length }); } }
  // B6-T3b：狙い球・進塁打（記録を直接読む）
  { const m = AM.marks[0];
    if (!m) C('B6-T3b', '狙い球・進塁打の球の行が相手の球団の行にだけ付く', 'UNV', { why: '自分の球団が打つ打席に来なかった', aim: R.data.live.aim });
    else { const rawAt = AM.raw.filter(r => r.pa === m.pa), ownIds = new Set(AM.rows.map(r => r.id)), bad = rawAt.filter(r => !(r.team != null && r.team !== AM.my && r.forced === true)), leaked = rawAt.filter(r => ownIds.has(r.id));
      C('B6-T3b', "aim:'st'・hr:true を出した打席の記録の行が1つ以上あり、どれも team が相手の球団・forced 真。その行の id が getOwnSignHistory の答えに1つも無い",
        AM.live.done && AM.lastOwn && rawAt.length > 0 && bad.length === 0 && leaked.length === 0,
        { mark: m, my: AM.my, rawAtPA: rawAt.map(slim), bad: bad.map(slim), leaked: leaked.map(slim), excluded: AM.excluded, ownRows: AM.rows.length }); } }
  // ---- B6-T3c：指示なしで集めた自分の球団の行 ----
  { const H = await open(), my = H._myTeam(H._need()), seen = new Set(), rows = []; let noKey = 0;
    for (let d = 0; d < DAYS; d++) { const s = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (s.ok === false) { R.data.collectErr = s.error; break; }
      const h = await own(H, {}); for (const g of h.games || []) { if (g.key == null) { noKey++; continue; } if (seen.has(g.key)) continue; seen.add(g.key); for (const x of g.rows || []) rows.push({ ...x, _key: g.key }); } }
    const tally = {}; for (const x of rows) { const k = [x.forced, x.source, x.exception].join('|'); tally[k] = (tally[k] || 0) + 1; }
    const i1 = rows.filter(r => r.source === 'M' && r.exception !== 'MANAGER' && r.exception !== 'MANUAL');
    const fo = rows.filter(r => r.forced && r.exception !== 'MANAGER' && r.exception !== 'MANUAL');
    const buntLike = r => ['ball', 'foul', 'inplay'].includes(r.k) && (r.k !== 'inplay' || r.result === 'BUNT');
    const i2 = fo.filter(r => !((r.source === 'C' || r.source === 'P') && [null, 'CENTER-02', 'FORK-HIGH'].includes(r.exception) && buntLike(r)));
    R.data.collect = { my, days: DAYS, games: seen.size, noKey, rows: rows.length, tally, forcedOther: fo.length, forcedOtherAll: fo.map(slim), err: R.data.collectErr || null };
    if (!rows.length) C('B6-T3c', '指示なしの自分の球団の行が README の文と合う', 'UNV', { why: '自分の球団の行が集まらなかった', collect: R.data.collect });
    else C('B6-T3c', "(i) source 'M' の行は MANAGER か MANUAL だけ。(ii) MANAGER・MANUAL でない forced 真の行は、どれも source C か P・exception が null・CENTER-02・FORK-HIGH・k が ball・foul・inplay で inplay なら result 'BUNT'",
      i1.length === 0 && i2.length === 0, { rows: rows.length, games: seen.size, i1: i1.map(slim), i2: i2.map(slim), forcedOther: fo.length, tally }); }
  console.log('CI4B6_DONE', R.checks.filter(c => c.st === 'PASS').length, 'PASS', R.checks.filter(c => c.st === 'FAIL').length, 'FAIL', R.checks.filter(c => c.st === 'UNVERIFIED').length, 'UNVERIFIED');
  put(); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
