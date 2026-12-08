// CI4 第2段.2b-7 の試験（ヘッドレス）：README の直し（B7-T2）と、直した文が本物の記録と合うか（B7-T3a〜c）。
// 計画：deliveries/CI4/第2段.2b7/CI4_S2_2b7_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_own7.js <headlessDir> <out.json> --save <save.json> [--seed 31] [--from 2] [--games 2,3]
//   ・B7-T3a（白箱）：生中継で、--from 打席目以降の自分の球団が守る打席ごとに、試験の道具がエンジンの中の V.cmd.sign（ブラウザの配球サインと同じ値。
//     ヘッドレスの命令には配球サインが無い）とウエスト（liveCommand の pitchout）を、決めた順（サイン 0〜12・ウエスト・サイン 3＋ウエスト）にくりかえし入れる。
//     --games の数ごとに、その数だけ試合を進めた所から1試合ずつ回す。
//   ・B7-T3b：別の1試合で、自分の球団が守る打席に ibb＋pitchout、次の打席は指示なし、その次の打席に V.cmd.sign=5 と auto:'pit'＋pitchout（auto は試合の終わりまで残る）。
//   ・B7-T3c：別の1試合で、試験の中だけで N.gopt.counterLead を 1 にしてから（セーブには書かない）、サイン 7・ウエスト・指示なしを入れる。
// ゲームのコードは変えない。セーブは書かない（試験の中の値は、node が終わると消える）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), FROM = +(opt('from') || 2), GAMES = String(opt('games') || '2,3').split(',').map(Number), saveP = path.resolve(opt('save'));
async function open(games) { const H = new DotHeadless({ seed, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: saveP } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
  if (games > 0) { const s = await H.run({ command: 'advanceGames', args: { n: games } }); if (s.ok === false) throw new Error('advanceGames ' + JSON.stringify(s.error)); } return H; }
const isOwn = (g, my) => g && (g.home === my || g.away === my);
const own = (H, args) => H.run({ command: 'getOwnSignHistory', args: args || {} });
const slim = r => ({ key: r._key, id: r.id, pa: r.pa, n: r.n, team: r.team, req: r.req, ag: r.ag, reject: r.reject, reason: r.reason, source: r.source, forced: r.forced, exception: r.exception, risk: r.risk === null ? null : Array.isArray(r.risk) ? 'arr' : typeof r.risk, k: r.k, result: r.result });
const rowsOf = ans => [].concat(...(ans.games || []).map(g => (g.rows || []).map(r => ({ ...r, _key: g.key }))));
const zOf = v => Array.isArray(v) ? v[1] : null;
const SEQ = [...Array(13).keys()].map(z => ({ kind: 's' + z, sign: z, po: false })).concat([{ kind: 'po', sign: null, po: true }, { kind: 'sp', sign: 3, po: true }]);
// 1試合を生中継で回す。plan(fieldingIndex, d, L) が {sign, cmd, mark} を返す（sign は undefined なら V.cmd.sign を変えない）。
async function liveGame(games, plan, pre) {
  const L = await open(games), o = { games, marks: [], steps: 0 }; if (pre) o.pre = pre(L);
  let st = await L.run({ command: 'liveStart', args: { notify: ['every'] } }); o.liveStart = { ok: st.ok, err: st.error, done: !!st.done };
  st = await L.run({ command: 'liveStatus', args: {} }); let k = 0, lc = null, fi = 0;
  while (st.ok !== false && st.active && k < 400) {
    const d = st.decision || {}, pa = st.pa || 0, fld = d.side === 'fielding'; let cmd = {};
    if (fld && pa >= FROM) { const p = plan(fi, d, L) || {}; fi++; const V = L._live && L._live.V;
      if (p.sign !== undefined) { if (!V || !V.cmd) { o.noV = true; break; } V.cmd.sign = p.sign; }
      cmd = p.cmd || {}; if (p.mark) o.marks.push({ pa, ...p.mark, inning: d.inning, half: d.half }); }
    lc = await L.run({ command: 'liveCommand', args: { command: cmd } }); if (lc.ok === false) { o.cmdErr = lc.error; break; } if (lc.done) break;
    st = await L.run({ command: 'liveStatus', args: {} }); k++; }
  o.steps = k; o.live = { ok: lc && lc.ok, done: !!(lc && lc.done), err: lc && lc.error }; o.save = hh(L.saveText()); o.rng = String(L._rngState());
  const N = L._need(), my = L._myTeam(N), ha = await own(L, {}), rc = (N.S.ai1035 || {}).recent || [], last = rc[rc.length - 1]; o.my = my; o.lastKey = last && last.key; o.lastOwn = isOwn(last, my);
  const lg = (ha.games || []).find(g => g.key === o.lastKey); o.rows = lg ? rowsOf({ games: [lg] }) : []; o.excluded = ha.excluded || null; return o; }
const sum = o => ({ games: o.games, pre: o.pre || null, marks: o.marks.length, noV: !!o.noV, live: o.live, cmdErr: o.cmdErr || null, my: o.my, lastKey: o.lastKey, lastOwn: o.lastOwn, rows: o.rows.length, excluded: o.excluded,
  manager: o.rows.filter(r => r.exception === 'MANAGER').length, manual: o.rows.filter(r => r.exception === 'MANUAL').length, srcM: o.rows.filter(r => r.source === 'M').length, save: o.save, rng: o.rng });
(async () => {
  R.data.cond = { seed, from: FROM, games: GAMES, save: path.basename(saveP), saveSha256: shaF(saveP), hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), liveSha256: shaF(path.join(hd, 'headless-live.js')), readmeSha256: shaF(path.join(hd, 'README.md')) };
  C('B7-COND', '試験の条件（種・セーブ・engine.js・headless-api.js・headless-live.js・README の sha256）', !!(R.data.cond.saveSha256 && R.data.cond.engineSha256 && R.data.cond.apiSha256), R.data.cond);
  // ---- B7-T2（README の第2段.2b の節） ----
  const rd = fs.readFileSync(path.join(hd, 'README.md'), 'utf8'), at = rd.indexOf('## CI4 第2段.2b：'), nx = at >= 0 ? rd.indexOf('\n## ', at + 5) : -1, sec = at >= 0 ? rd.slice(at, nx > 0 ? nx : undefined) : '';
  const W = ['2b-6・2b-7 で説明を直した', '両方を出したときは配球サインが先', 'AI設定の捕手リード（`N.gopt.counterLead`）が 2（既定）なら判断の監査があり', '同じ判断の処理を通る',
    '1035 の安全の判定は指示の範囲だけを見て、予算でも候補を外さない', '`reject` を 1 にする入れかえは起きない', "判断の監査があれば全部 'MANAGER'", "敬遠が先で、行は 'MANUAL'",
    "`auto:'pit'`（守りを監督AIにまかせる）を出したあとは、ウエストも配球サインも効かず", 'どちらの組み合わせも誤りにしない', "判断の監査があれば `exception:'MANAGER'`、無ければ `exception` null・`risk` null",
    '判断の監査が無い作戦の球（捕手リードの設定が 1 のとき）だけ', "`reject` 0（首振りをしない）", "`source` はいつも 'M'", '出した打席の全部の球にかかる'];
  const Nn = ['いまのエンジンでは自分の球団が守った行に出ない', "（その打席の自分の球団の行は全部 'MANAGER'）", "行の `exception` が 'MANAGER'・`source` が 'M'）にも判断の監査があり"];
  C('B7-T2', 'README の第2段.2b の節に決めた言葉があり、消す言葉が無い', !!sec && W.every(w => sec.includes(w)) && Nn.every(w => !sec.includes(w)), { missing: W.filter(w => !sec.includes(w)), stillThere: Nn.filter(w => sec.includes(w)), secChars: sec.length });
  // ---- B7-T3a：配球サイン 0〜12・ウエスト・サイン＋ウエスト ----
  { const runs = []; let off = 0;
    for (const g of GAMES) { const base = off; const o = await liveGame(g, (fi) => { const s = SEQ[(base + fi) % SEQ.length]; return { sign: s.sign, cmd: s.po ? { pitchout: true } : {}, mark: { kind: s.kind, sign: s.sign, po: s.po } }; }); off += o.marks.length; runs.push(o); }
    const per = [], badAll = [], outside = []; let rowsN = 0;
    for (const o of runs) { for (const m of o.marks) { const rs = o.rows.filter(r => r.pa === m.pa), inR = z => m.sign != null ? z === m.sign : z >= 9;
        const bad = rs.filter(r => !(r.exception === 'MANAGER' && r.source === 'M' && r.forced === true && r.reject === 0 && Array.isArray(r.reason) && r.reason.length === 0 && inR(zOf(r.req)) && inR(zOf(r.ag))));
        rowsN += rs.length; per.push({ g: o.games, pa: m.pa, kind: m.kind, rows: rs.length, bad: bad.length }); badAll.push(...bad.map(r => ({ kind: m.kind, ...slim(r) }))); }
      outside.push(...o.rows.filter(r => r.exception === 'MANAGER' && !o.marks.some(m => m.pa === r.pa)).map(slim)); }
    const cover = {}; for (const p of per) if (p.rows > 0) cover[p.kind] = (cover[p.kind] || 0) + 1;
    const missingKinds = SEQ.map(s => s.kind).filter(k => !cover[k]), okRun = runs.every(o => o.live.done && o.lastOwn && !o.noV && !o.cmdErr);
    R.data.t3a = { runs: runs.map(sum), per, cover };
    if (!okRun || runs.some(o => o.noV)) C('B7-T3a', '配球サイン 0〜12・ウエスト・サイン 3＋ウエストの行が README の文と合う', 'UNV', { why: '生中継が終わらなかったか、V.cmd に届かなかった', runs: runs.map(sum) });
    else C('B7-T3a', "印を付けた打席の自分の球団の行が、どれも exception 'MANAGER'・source 'M'・forced 真・reject 0・reason 空・req と ag のコースが指示の範囲（サインならそのコース、ウエストだけなら 9 以上）。15 種類の指示がどれも行のある打席を1つ以上持つ。MANAGER の行は印の打席だけ",
      badAll.length === 0 && missingKinds.length === 0 && outside.length === 0, { markedPA: per.length, rows: rowsN, cover, missingKinds, bad: badAll.slice(0, 20), badN: badAll.length, managerOutside: outside.slice(0, 20), managerOutsideN: outside.length }); }
  // ---- B7-T3b：ibb＋pitchout と auto:'pit'＋pitchout ----
  { let stp = 0;   // 敬遠の命令は一塁が空いているときだけ効く（engine の intentionalWalk）ので、ibb＋pitchout は一塁が空いている最初の打席に出す
    const o = await liveGame(GAMES[0], (fi, d) => { if (stp === 0) { if ((d.bases || []).some(b => b.base === 1)) return {}; stp = 1; return { sign: null, cmd: { ibb: true, pitchout: true }, mark: { kind: 'ibbpo' } }; }
      if (stp === 1) { stp = 2; return { sign: null, cmd: {}, mark: { kind: 'none' } }; } if (stp === 2) { stp = 3; return { sign: 5, cmd: { auto: 'pit', pitchout: true }, mark: { kind: 'autopo' } }; } return {}; });
    const mk = k => o.marks.find(m => m.kind === k), ib = mk('ibbpo'), au = mk('autopo');
    const ibRows = ib ? o.rows.filter(r => r.pa === ib.pa) : [], auPA = au ? au.pa : Infinity, after = o.rows.filter(r => r.pa >= auPA);
    const ibBad = ibRows.filter(r => !(r.exception === 'MANUAL' && r.source === 'M')), auBad = after.filter(r => r.exception === 'MANAGER' || (r.source === 'M' && r.exception !== 'MANUAL'));
    R.data.t3b = { run: sum(o), marks: o.marks, ibRows: ibRows.map(slim), afterAuto: after.length, afterAutoTally: after.reduce((t, r) => (t[[r.source, r.exception].join('|')] = (t[[r.source, r.exception].join('|')] || 0) + 1, t), {}) };
    if (!o.live.done || !o.lastOwn || o.noV || o.cmdErr || !ib || !au || !ibRows.length || !after.length) C('B7-T3b', "ibb＋pitchout の打席は 'MANUAL'、auto:'pit'＋pitchout のあとは 'MANAGER' にならない", 'UNV', { why: '打席が来なかったか、行が無かった', t3b: R.data.t3b });
    else C('B7-T3b', "ibb＋pitchout を出した打席の自分の球団の行は、どれも exception 'MANUAL'・source 'M'。V.cmd.sign=5 と auto:'pit'＋pitchout を出した打席から試合の終わりまでの行に、exception 'MANAGER' の行と、source 'M' で MANUAL でない行が無い",
      ibBad.length === 0 && auBad.length === 0, { ibbpo: { pa: ib.pa, rows: ibRows.length, bad: ibBad.map(slim) }, autopo: { pa: au.pa, rowsAfter: after.length, bad: auBad.slice(0, 20).map(slim), badN: auBad.length }, tally: R.data.t3b.afterAutoTally }); }
  // ---- B7-T3c：捕手リードの設定が 1（試験の中だけ） ----
  { const o = await liveGame(GAMES[0], (fi) => fi === 0 ? { sign: 7, cmd: {}, mark: { kind: 's7', sign: 7, po: false } } : fi === 1 ? { sign: null, cmd: { pitchout: true }, mark: { kind: 'po', sign: null, po: true } } : fi === 2 ? { sign: null, cmd: {}, mark: { kind: 'none' } } : {},
      L => { const N = L._need(); const before = N.gopt ? N.gopt.counterLead : undefined; N.gopt = { ...(N.gopt || {}), counterLead: 1 }; return { counterLeadBefore: before === undefined ? 'undefined' : before, counterLeadTest: N.gopt.counterLead }; });
    const per = o.marks.filter(m => m.kind !== 'none').map(m => { const rs = o.rows.filter(r => r.pa === m.pa), inR = z => m.sign != null ? z === m.sign : z >= 9;
      const bad = rs.filter(r => !(r.exception === null && r.source === 'M' && r.forced === true && r.risk === null && r.reject === 0 && inR(zOf(r.req)) && inR(zOf(r.ag)))); return { pa: m.pa, kind: m.kind, rows: rs.length, bad: bad.map(slim) }; });
    const mgAll = o.rows.filter(r => r.exception === 'MANAGER');
    R.data.t3c = { run: sum(o), marks: o.marks, per };
    if (!o.live.done || !o.lastOwn || o.noV || o.cmdErr || per.length < 2 || per.some(p => p.rows === 0)) C('B7-T3c', '捕手リードの設定が 1 のとき、作戦の球の行は exception null・source M', 'UNV', { why: '打席が来なかったか、行が無かった', t3c: R.data.t3c });
    else C('B7-T3c', "試験の中だけで N.gopt.counterLead を 1 にした試合で、サイン 7 とウエストの打席の自分の球団の行が、どれも exception null・source 'M'・forced 真・risk null・reject 0・req と ag のコースが指示の範囲。その試合に exception 'MANAGER' の行が無い",
      per.every(p => p.bad.length === 0) && mgAll.length === 0, { per, managerRows: mgAll.length }); }
  console.log('CI4B7_DONE', R.checks.filter(c => c.st === 'PASS').length, 'PASS', R.checks.filter(c => c.st === 'FAIL').length, 'FAIL', R.checks.filter(c => c.st === 'UNVERIFIED').length, 'UNVERIFIED');
  put(); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
