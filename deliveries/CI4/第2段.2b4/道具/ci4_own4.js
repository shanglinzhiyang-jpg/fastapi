// CI4 第2段.2b-4 の試験（ヘッドレス）：README の直し（J-T4）、手動の行が README と合うか（J-T5）、cut の型（J-T6）、頭の注（J-T7）、生中継の途中の記録の補い（J-T9）。
// 計画：work/ci4g/CI4_S2_2b4_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_own4.js <headlessDir> <out.json> --save <save.json> --html <dot-npb.html> [--games 2] [--seed 31] [--pa 15] [--ibbFrom 2]
//   ・J-T6 の作った記録は別に開いた実行で行い、セーブしない（捨てる）。
//   ・J-T5：同じセーブ・同じ種の2つの生中継。A は自分の球団が守る場面（--ibbFrom 打席目以降の最初のもの）で敬遠（ibb:true）を出し、B は出さない。
//   ・J-T9：生中継の途中（自分の試合の --pa 打席目以降で止まった所）で、止まった所までの「自分の球団が守った打席の数（判断の場面の side から数える）」と半回の数を記録し、途中で読む。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const body = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return r; const { ms, requestId, ...x } = r; return x; };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const cp = o => JSON.parse(JSON.stringify(o));
const seed = +(opt('seed') || 31), PA = +(opt('pa') || 15), IBB_FROM = +(opt('ibbFrom') || 2), games = +(opt('games') || 0), saveP = path.resolve(opt('save')), htmlP = opt('html') ? path.resolve(opt('html')) : null;
async function open() { const H = new DotHeadless({ seed, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: saveP } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
  if (games > 0) { const s = await H.run({ command: 'advanceGames', args: { n: games } }); if (s.ok === false) throw new Error('advanceGames ' + JSON.stringify(s.error)); } return H; }
const isOwn = (g, my) => g && (g.home === my || g.away === my);
const own = (H, args) => H.run({ command: 'getOwnSignHistory', args: args || {} });
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const kinds = ans => { const rows = [].concat(...(ans.games || []).map(g => (g.rows || []).map(r => ({ ...r, _key: g.key })))); const man = rows.filter(r => r.exception === 'MANUAL'), noAu = rows.filter(r => r.risk === null && r.exception !== 'MANUAL');
  return { rows: rows.length, manual: man.length, noAudit: noAu.length, manualRows: man.map(r => ({ key: r._key, pa: r.pa, n: r.n, b: r.b, req: r.req, ag: r.ag, reject: r.reject, reason: r.reason, risk: r.risk, source: r.source })), noAuditSample: noAu.slice(0, 5).map(r => ({ key: r._key, pa: r.pa, n: r.n, req: r.req, ag: r.ag, source: r.source, reject: r.reject })) }; };
(async () => {
  R.data.cond = { seed, games, pa: PA, ibbFrom: IBB_FROM, save: path.basename(saveP), saveSha256: shaF(saveP), hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), readmeSha256: shaF(path.join(hd, 'README.md')), html: htmlP && path.basename(htmlP), htmlSha256: htmlP && shaF(htmlP) };
  C('J-COND', '試験の条件（種・セーブ・エンジン・headless-api.js・README・HTML の sha256）', !!(R.data.cond.saveSha256 && R.data.cond.engineSha256 && R.data.cond.apiSha256), R.data.cond);
  const H = await open(); const N = () => H._need(), my = H._myTeam(N());
  const base = await own(H, {}); R.data.baseHash = hh(body(base)); R.data.baseKinds = kinds(base);
  // ---- J-T4（README） ----
  const rd = fs.readFileSync(path.join(hd, 'README.md'), 'utf8'), at = rd.lastIndexOf('## CI4 第2段.2b：'), sec = at >= 0 ? rd.slice(at) : '';
  const w4 = ["`exception:'MANUAL'`", '判断の監査が無い球', '`risk` が null', 'その球の最初のサイン', '`ag` と同じ', '専用の欄は記録に無い', '答えの形の見分けには使えない', '先に NO_GAME・NOT_MY_TEAM が返ることがある', '数の型'];
  const n4 = ['行の `req` は捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない', '答えの形の版', 'NOT_READY（getOwnBatterySign。いつも）'];
  C('J-T4', 'README の第2段.2b の節に決めた言葉があり、消す言葉が無い', !!sec && w4.every(w => sec.includes(w)) && n4.every(w => !sec.includes(w)), { missing: w4.filter(w => !sec.includes(w)), stillThere: n4.filter(w => sec.includes(w)), secChars: sec.length });
  // ---- J-T7（モジュールの頭の注） ----
  if (htmlP) { const ht = fs.readFileSync(htmlP, 'utf8'), m0 = ht.indexOf('CATCHER INTELLIGENCE 4.0 第1段：読むだけの配球の記録と理由の監査'), head = m0 >= 0 ? ht.slice(m0, ht.indexOf('const CI4_V', m0)) : '';
    C('J-T7', 'モジュールの頭の注に「全球団で共通の直近3試合」が無く、「第2段.2b-3」「第2段.2b-4」の行がある', !!head && !head.includes('全球団で共通の直近3試合') && head.includes('第2段.2b-3') && head.includes('第2段.2b-4'), { headChars: head.length, old: head.includes('全球団で共通の直近3試合'), b3: head.includes('第2段.2b-3'), b4: head.includes('第2段.2b-4') });
  } else C('J-T7', 'モジュールの頭の注（--html が無いので見ない）', 'UNV', {});
  // ---- J-T6（cut。作った記録。別の実行・セーブしない） ----
  { const H2 = await open(); const N2 = H2._need(), my2 = H2._myTeam(N2), rec2 = N2.S.ai1035.recent, g0 = rec2.find(g => isOwn(g, my2)), r0 = g0.rows, p0 = g0.pitches, hadP = 'pitches' in g0;
    const pad = n => { const x = []; for (let i = 0; x.length < n; i++) x.push(cp(r0[i % r0.length])); return x; }, cv = () => { const x = H2.getOwnSignHistory({ game: g0.key }); return x && x.games && x.games[0] ? x.games[0].cut : 'none'; };
    const res = {}; g0.rows = pad(600);
    g0.pitches = 650; res.n650 = cv(); g0.pitches = 600; res.n600 = cv(); delete g0.pitches; res.none = cv();
    for (const [k, v] of [['null', null], ['x', 'x'], ['s650', '650'], ['empty', ''], ['space', ' '], ['true', true], ['arr', []], ['nan', NaN], ['inf', Infinity]]) { g0.pitches = v; res[k] = cv(); }
    g0.rows = pad(599); delete g0.pitches; res.r599none = cv();
    g0.rows = r0; if (hadP) g0.pitches = p0; else delete g0.pitches;
    const nulls = ['none', 'null', 'x', 's650', 'empty', 'space', 'true', 'arr', 'nan', 'inf'];
    C('J-T6a', '作った記録：行 600 と pitches 650 → 真、600 → 偽、無い・null・\'x\'・\'650\'・\'\'・\' \'・true・[]・NaN・Infinity → null、行 599 と pitches 無し → 偽', res.n650 === true && res.n600 === false && nulls.every(k => res[k] === null) && res.r599none === false, { key: g0.key, ...res });
    const rec = (N().S.ai1035 || {}).recent || [], real = (base.games || []).map(g => ({ key: g.key, cut: g.cut })), recM = new Map(rec.map(g => [g.key, g]));
    const exp = real.map(g => { const s = recM.get(g.key), n = (s.rows || []).length; return n < 600 ? false : typeof s.pitches === 'number' && Number.isFinite(s.pitches) ? s.pitches > n : null; });
    R.data.realCut = { real, exp, pitchesTypes: rec.map(g => typeof g.pitches), rows: rec.map(g => (g.rows || []).length) };
    C('J-T6b', '本物の記録の試合の cut が、記録の行と球の数から決めた値と同じで、どれも偽（152s との一致は答えの hash を別に比べる）', real.length > 0 && real.every((g, i) => g.cut === exp[i] && g.cut === false), R.data.realCut); }
  // ---- J-T5・J-T9（生中継） ----
  const live = async (mode) => { const L = await open(); const o = { mode, steps: [] }; const h0 = await own(L, {}); o.h0 = hh(body(h0)); o.h0keys = (h0.games || []).map(g => g.key);
    const ls = await L.run({ command: 'liveStart', args: { notify: ['every'] } }); o.liveStart = { ok: ls.ok, err: ls.error, done: !!ls.done };
    let st = await L.run({ command: 'liveStatus', args: {} }), k = 0, lc = null, ibbDone = null, fieldPA = 0, stopped = false;
    while (st.ok !== false && st.active && k < 400) {
      const d = st.decision || {}; o.steps.push([st.pa, d.side, d.inning, d.half]);
      if (mode === 'mid' && !stopped && (st.pa || 0) >= PA) { stopped = true;
        const halvesDone = (() => { const V = L._live.V, home = V.h === V.my, inn = d.inning, top = d.half === 'top'; /* 終わった半回のうち自分の球団が守った数：後攻（home）は表を守る、先攻は裏を守る */ return home ? (top ? inn - 1 : inn) : inn - 1; })();
        o.mid = { pa: st.pa, journal: st.journal, steps: k, fieldingPAbefore: fieldPA, halvesFieldedDone: halvesDone, myHome: L._live.V.h === L._live.V.my, inning: d.inning, half: d.half, side: d.side };
        const hm = await own(L, {}); o.hMid = hh(body(hm)); o.midKeys = (hm.games || []).map(g => g.key); let bad = 0; for (let i = 0; i < 100; i++) { const x = await own(L, {}); if (hh(body(x)) !== o.hMid) bad++; } o.badReads = bad; }
      let cmd = {};
      if (mode === 'ibb' && !ibbDone && d.side === 'fielding' && (st.pa || 0) >= IBB_FROM) { cmd = { ibb: true }; ibbDone = { pa: st.pa, inning: d.inning, half: d.half, batter: d.batter && d.batter.id, outs: d.outs, bases: (d.bases || []).map(x => x.base) }; }
      if (mode === 'noibb' && !o.mark && d.side === 'fielding' && (st.pa || 0) >= IBB_FROM) o.mark = { pa: st.pa, inning: d.inning, half: d.half, batter: d.batter && d.batter.id };
      if (d.side === 'fielding') fieldPA++;
      lc = await L.run({ command: 'liveCommand', args: { command: cmd } }); if (lc.ok === false) { o.cmdErr = lc.error; break; } if (lc.done) break;
      st = await L.run({ command: 'liveStatus', args: {} }); k++; }
    o.ibb = ibbDone; o.live = { ok: lc && lc.ok, done: !!(lc && lc.done), steps: k, err: lc && lc.error }; o.save = hh(L.saveText()); o.rng = String(L._rngState());
    const ha = await own(L, {}), rc = (L._need().S.ai1035 || {}).recent || [], last = rc[rc.length - 1]; o.lastKey = last && last.key; o.lastOwn = isOwn(last, L._myTeam(L._need())); o.afterKeys = (ha.games || []).map(g => g.key);
    const lastG = (ha.games || []).find(g => g.key === o.lastKey); o.lastKinds = lastG ? kinds({ games: [lastG] }) : null; o.afterKinds = kinds(ha); o.steps = o.steps.length; return o; };
  const A = await live('ibb'), B = await live('noibb'), M = await live('mid'); R.data.live = { A, B, M };
  if (!A.ibb) C('J-T5a', '敬遠を出した生中継の試合の行に MANUAL の行があり、README の文と合う', 'UNV', { why: '敬遠を出せる場面（自分の球団の守り）に来なかった', A: { live: A.live, cmdErr: A.cmdErr } });
  else { const mr = (A.lastKinds || { manualRows: [] }).manualRows, atPA = mr.filter(r => r.pa === A.ibb.pa);
    C('J-T5a', '敬遠を出した生中継の試合の答えに exception:\'MANUAL\' の行が1つ以上あり、どれも req と ag が同じ・reject 0・reason が空・risk null', A.live.done && mr.length > 0 && atPA.length > 0 && mr.every(r => eq(r.req, r.ag) && r.reject === 0 && Array.isArray(r.reason) && r.reason.length === 0 && r.risk === null), { ibb: A.ibb, manualRows: mr, atIbbPA: atPA.length, lastKey: A.lastKey, cmdErr: A.cmdErr || null });
    const bm = (B.lastKinds || { manualRows: [] }).manualRows.filter(r => B.mark && r.pa === B.mark.pa);
    C('J-T5b', '敬遠を出さない同じ種の実行（B）の答えには、同じ打席の MANUAL の行が無い（A と B の行の数・MANUAL の数を記録）', B.live.done && !!B.mark && B.mark.pa === A.ibb.pa && bm.length === 0, { Bmark: B.mark, A: { rows: A.lastKinds && A.lastKinds.rows, manual: A.lastKinds && A.lastKinds.manual }, B: { rows: B.lastKinds && B.lastKinds.rows, manual: B.lastKinds && B.lastKinds.manual, manualAtPA: bm.length } }); }
  C('J-T5c', '本物の記録で、自分の球団の行の MANUAL の数・判断の監査が無い行の数（数を出すだけ）', null, { base: { rows: R.data.baseKinds.rows, manual: R.data.baseKinds.manual, noAudit: R.data.baseKinds.noAudit, noAuditSample: R.data.baseKinds.noAuditSample }, afterIbbLive: A.afterKinds && { rows: A.afterKinds.rows, manual: A.afterKinds.manual, noAudit: A.afterKinds.noAudit }, afterNoIbbLive: B.afterKinds && { rows: B.afterKinds.rows, manual: B.afterKinds.manual, noAudit: B.afterKinds.noAudit } });
  C('J-T9', `生中継の途中（自分の試合の ${PA} 打席目以降）で、止まった所までに自分の球団が守った打席・半回が1以上で、途中で読んだ答えが liveStart の前と同じ（途中の試合が無い）・100 回同じ`, !!M.mid && M.mid.fieldingPAbefore >= 1 && M.mid.halvesFieldedDone >= 1 && M.hMid === M.h0 && M.badReads === 0 && !M.midKeys.includes(M.lastKey) && M.live.done, { mid: M.mid, h0: M.h0, hMid: M.hMid, badReads: M.badReads, midKeys: M.midKeys, lastKey: M.lastKey, done: M.live.done });
  console.log('CI4_OWN4_DONE'); process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); R.error = String(e && e.stack || e); put(); process.exit(2); });
