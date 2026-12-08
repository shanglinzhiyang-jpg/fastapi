// CI4 第2段.2b-5 の試験（ヘッドレス）：README の直し（B5-T2）と、直した文が本物の記録と合うか（B5-T3a〜d）。
// 計画：deliveries/CI4/第2段.2b5/CI4_S2_2b5_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_own5.js <headlessDir> <out.json> --save <save.json> [--games 2] [--seed 31] [--from 2] [--days 15]
//   ・生中継は同じセーブ・同じ種で4回：po（ウエスト＝pitchout）、plan（配球の方針 waste を1打席）、ibb（敬遠）、none（指示なし）。
//     po は、--from 打席目以降で、自分の球団が守り・1塁か2塁に走者・2アウト未満（ブラウザの「ウエスト」を押せる場面）の最初の打席で出す。
//     plan は、--from 打席目以降で自分の球団が守る最初の打席で plan:'waste' を出し、次に自分の球団が守る打席で plan:null にもどす。
//   ・B5-T3d：別に開いた実行で、指示なしで1試合ずつ --days 回進め、新しく入った自分の球団の試合の行を集める（同じ試合は key で1回だけ）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const body = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return r; const { ms, requestId, ...x } = r; return x; };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), FROM = +(opt('from') || 2), games = +(opt('games') || 0), DAYS = +(opt('days') || 15), saveP = path.resolve(opt('save'));
async function open() { const H = new DotHeadless({ seed, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: saveP } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
  if (games > 0) { const s = await H.run({ command: 'advanceGames', args: { n: games } }); if (s.ok === false) throw new Error('advanceGames ' + JSON.stringify(s.error)); } return H; }
const isOwn = (g, my) => g && (g.home === my || g.away === my);
const own = (H, args) => H.run({ command: 'getOwnSignHistory', args: args || {} });
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const slim = r => ({ key: r._key, pa: r.pa, n: r.n, req: r.req, ag: r.ag, reject: r.reject, reason: r.reason, risk: r.risk, source: r.source, forced: r.forced, exception: r.exception, k: r.k, result: r.result });
const rowsOf = ans => [].concat(...(ans.games || []).map(g => (g.rows || []).map(r => ({ ...r, _key: g.key }))));
// MANUAL の行のまとまり（試合・打席ごと）：n が続いていて、その打席の最後の球まで MANUAL か
const manualGroups = rows => { const by = new Map(); for (const r of rows) { const k = r._key + '#' + r.pa; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const out = []; for (const [k, rs] of by) { const m = rs.filter(r => r.exception === 'MANUAL'); if (!m.length) continue; const ns = m.map(r => r.n).sort((x, y) => x - y), maxN = Math.max(...rs.map(r => r.n));
    const cont = ns.every((v, i) => i === 0 || v === ns[i - 1] + 1); out.push({ k, manual: m.length, rowsInPA: rs.length, ns, maxN, cont, toEnd: ns[ns.length - 1] === maxN, from1: ns[0] === 1 }); } return out; };
const manualOk = r => r.source === 'M' && r.forced === true && eq(r.req, r.ag) && r.reject === 0 && Array.isArray(r.reason) && r.reason.length === 0 && r.risk === null;
(async () => {
  R.data.cond = { seed, games, from: FROM, days: DAYS, save: path.basename(saveP), saveSha256: shaF(saveP), hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), liveSha256: shaF(path.join(hd, 'headless-live.js')), readmeSha256: shaF(path.join(hd, 'README.md')) };
  C('B5-COND', '試験の条件（種・セーブ・engine.js・headless-api.js・headless-live.js・README の sha256）', !!(R.data.cond.saveSha256 && R.data.cond.engineSha256 && R.data.cond.apiSha256), R.data.cond);
  // ---- B5-T2（README の第2段.2b の節） ----
  const rd = fs.readFileSync(path.join(hd, 'README.md'), 'utf8'), at = rd.indexOf('## CI4 第2段.2b：'), nx = at >= 0 ? rd.indexOf('\n## ', at + 5) : -1, sec = at >= 0 ? rd.slice(at, nx > 0 ? nx : undefined) : '';
  const W = ["'MANAGER'", '指示の範囲の中の第1候補', '相手のバント・スクイズの球', '`forced` を真にせず', '`liveCommand` の `plan`', '`exception` で見分ける', 'ゲームが自動で決めた敬遠', '投げた球の数だけ', '有限の数でない', '両球団の行の合計', 'NaN・Infinity', 'NO_GAME・NOT_MY_TEAM にならないときはいつも', '`team` を省いたとき', '2b-5 で説明を直した', 'NO_GAME・NOT_MY_TEAM にならないときは**いつも未対応'];
  const Nn = ['`team` が自分の球団と合うときはいつも', '数の型でない〔無い・文字など', '**申告敬遠・手動の球（', '先に NO_GAME・NOT_MY_TEAM が返ることがある'];
  C('B5-T2', 'README の第2段.2b の節に決めた言葉があり、消す言葉が無い', !!sec && W.every(w => sec.includes(w)) && Nn.every(w => !sec.includes(w)), { missing: W.filter(w => !sec.includes(w)), stillThere: Nn.filter(w => sec.includes(w)), secChars: sec.length });
  // ---- 生中継（po・plan・ibb・none） ----
  const live = async (mode) => { const L = await open(); const o = { mode, steps: 0 }; let st = await L.run({ command: 'liveStart', args: { notify: ['every'] } }); o.liveStart = { ok: st.ok, err: st.error, done: !!st.done };
    st = await L.run({ command: 'liveStatus', args: {} }); let k = 0, lc = null, planOn = false;
    while (st.ok !== false && st.active && k < 400) {
      const d = st.decision || {}, pa = st.pa || 0, fld = d.side === 'fielding', bases = (d.bases || []).map(x => x.base); let cmd = {};
      if (mode === 'po' && !o.mark && fld && pa >= FROM && (bases.includes(1) || bases.includes(2)) && (d.outs || 0) < 2) { cmd = { pitchout: true }; o.mark = { pa, inning: d.inning, half: d.half, outs: d.outs, bases }; }
      else if (mode === 'plan' && fld && planOn) { cmd = { plan: null }; planOn = false; o.planOff = { pa }; }
      else if (mode === 'plan' && !o.mark && fld && pa >= FROM) { cmd = { plan: 'waste' }; planOn = true; o.mark = { pa, inning: d.inning, half: d.half, outs: d.outs, bases }; }
      else if (mode === 'ibb' && !o.mark && fld && pa >= FROM) { cmd = { ibb: true }; o.mark = { pa, inning: d.inning, half: d.half, outs: d.outs, bases }; }
      lc = await L.run({ command: 'liveCommand', args: { command: cmd } }); if (lc.ok === false) { o.cmdErr = lc.error; break; } if (lc.done) break;
      st = await L.run({ command: 'liveStatus', args: {} }); k++; }
    o.steps = k; o.live = { ok: lc && lc.ok, done: !!(lc && lc.done), err: lc && lc.error }; o.save = hh(L.saveText()); o.rng = String(L._rngState());
    const ha = await own(L, {}), rc = (L._need().S.ai1035 || {}).recent || [], last = rc[rc.length - 1]; o.lastKey = last && last.key; o.lastOwn = isOwn(last, L._myTeam(L._need()));
    const lg = (ha.games || []).find(g => g.key === o.lastKey); o.rows = lg ? rowsOf({ games: [lg] }) : []; return o; };
  const PO = await live('po'), PL = await live('plan'), IB = await live('ibb'), NO = await live('none');
  const sumL = o => ({ mode: o.mode, mark: o.mark || null, planOff: o.planOff || null, live: o.live, cmdErr: o.cmdErr || null, lastKey: o.lastKey, lastOwn: o.lastOwn, rows: o.rows.length, manager: o.rows.filter(r => r.exception === 'MANAGER').length, manual: o.rows.filter(r => r.exception === 'MANUAL').length, forced: o.rows.filter(r => r.forced).length, save: o.save, rng: o.rng });
  R.data.live = { po: sumL(PO), plan: sumL(PL), ibb: sumL(IB), none: sumL(NO) };
  // B5-T3a：ウエスト
  if (!PO.mark) C('B5-T3a', 'ウエスト（pitchout）の球の行が README の文と合う', 'UNV', { why: 'ウエストを出せる場面（自分の球団の守り・1塁か2塁に走者・2アウト未満）に来なかった', po: R.data.live.po });
  else { const mg = PO.rows.filter(r => r.exception === 'MANAGER'), atPA = mg.filter(r => r.pa === PO.mark.pa), noneMg = NO.rows.filter(r => r.exception === 'MANAGER');
    C('B5-T3a', "ウエストを出した打席に exception:'MANAGER' の行が1つ以上あり、MANAGER の行はその打席だけで、どれも source 'M'・forced 真・req のコースが外す球（9〜12）。指示なしの実行（none）には MANAGER の行が無い",
      PO.live.done && PO.lastOwn && atPA.length > 0 && mg.length === atPA.length && mg.every(r => r.source === 'M' && r.forced === true && Array.isArray(r.req) && r.req[1] >= 9) && NO.live.done && noneMg.length === 0,
      { mark: PO.mark, managerRows: mg.map(slim), atPA: atPA.length, all: mg.length, noneManager: noneMg.length, otherRowsAtPA: PO.rows.filter(r => r.pa === PO.mark.pa && r.exception !== 'MANAGER').map(slim) }); }
  // B5-T3b：配球の方針（plan）
  if (!PL.mark) C('B5-T3b', '配球の方針（plan）の打席の行が README の文と合う', 'UNV', { why: '自分の球団が守る場面に来なかった', plan: R.data.live.plan });
  else { const at = PL.rows.filter(r => r.pa === PL.mark.pa), mgAll = PL.rows.filter(r => r.exception === 'MANAGER'), badF = at.filter(r => r.forced && !(r.exception === 'MANUAL' || ((r.source === 'C' || r.source === 'P') && r.exception !== 'MANAGER')));
    C('B5-T3b', "plan:'waste' を出した打席に行が1つ以上あり、試合の中に exception:'MANAGER' の行が無く、その打席の forced 真の行は MANUAL か source C・P だけ（source 'M' で MANUAL でない行が無い）",
      PL.live.done && PL.lastOwn && at.length > 0 && mgAll.length === 0 && badF.length === 0,
      { mark: PL.mark, planOff: PL.planOff, rowsAtPA: at.map(slim), forcedAtPA: at.filter(r => r.forced).length, managerInGame: mgAll.length, bad: badF.map(slim), noneRowsAtSamePA: NO.rows.filter(r => r.pa === PL.mark.pa).length }); }
  // B5-T3c：敬遠の命令
  if (!IB.mark) C('B5-T3c', '敬遠の命令の打席の行が README の文と合う', 'UNV', { why: '自分の球団が守る場面に来なかった', ibb: R.data.live.ibb });
  else { const mr = IB.rows.filter(r => r.exception === 'MANUAL'), atPA = mr.filter(r => r.pa === IB.mark.pa), gr = manualGroups(IB.rows).filter(g => g.k.endsWith('#' + IB.mark.pa));
    C('B5-T3c', "敬遠を出した打席に exception:'MANUAL' の行が1つ以上あり、試合の MANUAL の行はどれも source 'M'・forced 真・req と ag が同じ・reject 0・reason 空・risk null、その打席の MANUAL の行は n が続き、打席の最後の球まで",
      IB.live.done && IB.lastOwn && atPA.length > 0 && mr.every(manualOk) && gr.length === 1 && gr[0].cont && gr[0].toEnd,
      { mark: IB.mark, manualRows: mr.map(slim), atPA: atPA.length, group: gr }); }
  // ---- B5-T3d：指示なしで集めた自分の球団の行 ----
  { const H = await open(), my = H._myTeam(H._need()), seen = new Set(), rows = []; let noKey = 0;
    for (let d = 0; d < DAYS; d++) { const s = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (s.ok === false) { R.data.collectErr = s.error; break; }
      const h = await own(H, {}); for (const g of h.games || []) { if (g.key == null) { noKey++; continue; } if (seen.has(g.key)) continue; seen.add(g.key); for (const x of g.rows || []) rows.push({ ...x, _key: g.key }); } }
    const tally = {}; for (const x of rows) { const k = [x.forced, x.source, x.exception, x.risk === null ? 'riskNull' : 'risk'].join('|'); tally[k] = (tally[k] || 0) + 1; }
    const i1 = rows.filter(r => r.source === 'M' && r.exception !== 'MANAGER' && r.exception !== 'MANUAL'), i2 = rows.filter(r => r.exception === 'MANAGER' && !(r.source === 'M' && r.forced === true));
    const man = rows.filter(r => r.exception === 'MANUAL'), i3 = man.filter(r => !manualOk(r)), gr = manualGroups(rows), i4 = gr.filter(g => !(g.cont && g.toEnd));
    const fo = rows.filter(r => r.forced && r.exception !== 'MANAGER' && r.exception !== 'MANUAL'), i5 = fo.filter(r => !(r.source === 'C' || r.source === 'P'));
    R.data.collect = { my, days: DAYS, games: seen.size, noKey, rows: rows.length, tally, manual: man.length, manualGroups: gr, forcedOther: fo.length, forcedOtherSample: fo.slice(0, 8).map(slim) };
    const okAll = rows.length > 0 && !i1.length && !i2.length && !i3.length && !i4.length && !i5.length;
    const v = { games: seen.size, rows: rows.length, tally, manual: man.length, groups: gr.length, i1: i1.slice(0, 5).map(slim), i2: i2.slice(0, 5).map(slim), i3: i3.slice(0, 5).map(slim), i4, i5: i5.slice(0, 5).map(slim), forcedOther: fo.length, collectErr: R.data.collectErr || null };
    C('B5-T3d', "指示なしの試合の自分の球団の行で、(i) source 'M' の行は MANAGER か MANUAL だけ、(ii) MANAGER の行は source 'M'・forced 真、(iii) MANUAL の行はどれも source 'M'・forced 真・req と ag が同じ・reject 0・reason 空・risk null、(iv) MANUAL の行は打席ごとに n が続き打席の最後の球まで、(v) MANAGER・MANUAL でない forced 真の行は source C・P。MANUAL の行が1つ以上（ゲームが自動で決めた敬遠）",
      !okAll ? false : man.length === 0 ? 'UNV' : true, v);
    C('B5-T3e', 'MANAGER・MANUAL でない forced 真の行（相手のバント・スクイズの球）の数と例（数を出すだけ）', null, { forcedOther: fo.length, sample: fo.slice(0, 8).map(slim) }); }
  put(); console.log('CI4B5_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
