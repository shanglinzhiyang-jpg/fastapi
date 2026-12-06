// 修正14：二軍の成績の作り込みの試験（ヘッドレス＝ゲームと同じエンジン）
// node off_farm2.js <headlessDir（修正14）> <aprSave.json> <midSave.json> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, apr, mid, outF] = process.argv.slice(2);
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1800)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const mk = () => { const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js'); return new DotHeadless({ seed: 7, quiet: true }); };
(async () => {
  // ---- 1. 二軍の試合の記録が両チームで合う（打撃と投球・得点と失点・勝ち負け・順位の試合数） ----
  { const H = mk(); H.loadSave(apr); const N0 = H._N(), f0 = JSON.parse(JSON.stringify(N0.S.farm || {})), st0 = JSON.parse(JSON.stringify(N0.S.fst || {}));
    const tr = H.ev(`(() => { const o = duelTrain; window.__TR = []; duelTrain = function (p, k, N, a, why) { if (why === '二軍') window.__TR.push([N.S.farmDay, p.id, k]); return o.apply(this, arguments); }; })()`);
    for (let i = 0; i < 15; i++) H._day();
    const N = H._N(), S = N.S, FL = H.ev('FARM_LG'), res = {}; let ok = true;
    for (const lg of ['E', 'W']) { const teams = FL[lg], ids = Object.keys(S.farm).filter(id => N.L.players[id] && teams.includes(N.L.players[id].team));
      const d = (id, k, i) => ((S.farm[id][k] || [])[i] || 0) - (((f0[id] || {})[k] || [])[i] || 0), sb = i => ids.reduce((s, id) => s + d(id, 'b', i), 0), sp = i => ids.reduce((s, id) => s + d(id, 'p', i), 0);
      const tg = teams.reduce((s, t) => { const a = S.fst[t] || [0, 0, 0], b = st0[t] || [0, 0, 0]; return s + a[0] + a[1] + a[2] - b[0] - b[1] - b[2]; }, 0) / 2;
      const r = { games: tg, H: [sb(3), sp(6)], HR: [sb(4), sp(14)], BB: [sb(7), sp(7)], K: [sb(8), sp(8)], HBP: [sb(12), sp(16)], R: [sb(11), sp(15)], PA_BF: [sb(1), sp(13)], W_L: [sp(2), sp(3)], GS: sp(1), avg: (sb(3) / sb(2)).toFixed(3), obp: ((sb(3) + sb(7) + sb(12)) / (sb(2) + sb(7) + sb(12) + sb(13))).toFixed(3), era: (sp(9) * 27 / sp(5)).toFixed(2), runsPerTeamGame: (sb(11) / tg / 2).toFixed(2), d2b: sb(9), d3b: sb(10), sf: sb(13), sh: sb(14), cs: sb(15), gidp: sb(16), sv: sp(4), hld: sp(10), cg: sp(11) };
      r.maxGS = Math.max(...ids.map(id => d(id, 'p', 1))); r.maxW = Math.max(...ids.map(id => d(id, 'p', 2))); res[lg] = r; if (r.maxGS > Math.ceil(tg * 2 / 6 / 5) + 3) ok = false; /* 先発は5人以上で回る（1球団の試合数〈リーグの試合数×2÷6球団〉÷5＋3 まで） */ for (const k of ['H', 'HR', 'BB', 'K', 'HBP', 'R', 'PA_BF', 'W_L']) if (r[k][0] !== r[k][1]) ok = false; if (r.GS !== tg * 2) ok = false; }
    rec('FS-CONS', ok && H.errors.length === 0, { note: '2004年4月のセーブから15日：二軍の試合の記録が両チームで合う（打者の安打＝投手の被安打、本塁打・四球・三振・死球、得点＝失点、打席＝打者、勝ち＝負け、先発＝試合数×2＝順位の試合数）。先発は5人以上で回る（1人の先発の数は1球団の試合数÷5＋3まで）', ...res, errors: H.errors.slice(0, 3) });
    const lv = ['E', 'W'].every(lg => +res[lg].avg >= 0.23 && +res[lg].avg <= 0.29 && +res[lg].era >= 2.6 && +res[lg].era <= 4.8);
    rec('FS-LEVEL', lv, { note: '二軍らしい数字か（リーグ打率 .230〜.290・防御率 2.60〜4.80）', E: { avg: res.E.avg, obp: res.E.obp, era: res.E.era, runs: res.E.runsPerTeamGame }, W: { avg: res.W.avg, obp: res.W.obp, era: res.W.era, runs: res.W.runsPerTeamGame } });
    // 二軍での練習（成長）は毎日：その日に出られる野手の上位9人と、投手3人（もとと同じ選び方）
    const TR = H.ev('window.__TR'), byDay = {}; for (const [d0, id, k] of TR) { const o = byDay[d0] || (byDay[d0] = { b: 0, p: 0 }); o[k]++; }
    const days = Object.keys(byDay).length, perDay = Object.values(byDay);
    rec('FS-TRAIN', days >= 14 && perDay.every(x => x.b >= 90 && x.b <= 108 && x.p >= 30 && x.p <= 36), { note: '二軍での練習（duelTrain）は、これまでどおり毎日1回：12球団 × 野手9人（出られる人数が少なければその人数）・投手3人', days, perDay: perDay.slice(0, 5) });
    // 選手カード：二軍成績のタイル9つ
    const T = N.L.teams.G, bid = T.fb.find(id => S.farm[id] && S.farm[id].b && S.farm[id].b.length >= 17 && S.farm[id].b[1] > 20), pid = T.fp.find(id => S.farm[id] && S.farm[id].p && S.farm[id].p.length >= 18 && S.farm[id].p[0] > 2);
    /* 修正16〜：二軍成績はタブ（閉じているときはタイルを出さない。タップ〈on〉で開く） */
    const head = L => L.find(x => x.t === 'cards' && x.items && /二軍成績$/.test(x.items[0].title)), cb0 = H.ev('rkSummary')(N, S, bid), closedOk = !!head(cb0) && !cb0.some(x => x.t === 'tiles' && x.items.length === 15);
    head(cb0).items[0].on(); head(H.ev('rkSummary')(N, S, pid)).items[0].on();
    const cb = H.ev('rkSummary')(N, S, bid), cp = H.ev('rkSummary')(N, S, pid), tb = cb[cb.indexOf(head(cb)) + 1], tp = cp[cp.indexOf(head(cp)) + 1], secB = { sub: /イースタン・リーグ/.test(head(cb).items[0].sub) && closedOk ? 'イースタン・リーグ' : head(cb).items[0].sub };
    rec('FS-CARD', tb && tb.items.length === 15 && tb.items.every(x => !x.sub) && tp && tp.items.length === 18 && tp.items.every(x => !x.sub) && secB.sub === 'イースタン・リーグ', { note: '選手カードの二軍成績：補足の小さい字なしで、どの項目も同じ枠のタイル（打者15・投手18）。（以前は9つ（打者：試合・打率・本塁打・打点・盗塁・OPS・安打〈二塁打・三塁打〉・出塁率〈四死球〉・長打率〈三振〉／投手：登板・勝敗〈S・H〉・防御率・投球回〈完投〉・奪三振〈率〉・与四球〈死球〉・WHIP・被本塁打・被安打〈打者〉）。タブ（閉じているときはタイルなし・タップで開く）。タブに二軍のリーグ', batter: tb && tb.items.map(x => `${x.lab}:${x.val}${x.sub ? `(${x.sub})` : ''}`), pitcher: tp && tp.items.map(x => `${x.lab}:${x.val}${x.sub ? `(${x.sub})` : ''}`), league: secB && secB.sub });
    // 順位の「ファーム」：個人成績の上位・最近の試合
    const sc = { sub: { stand: 2 }, page: {}, act(f) { f(); }, card() { }, say() { }, rows() { return []; } }; const bl = H.ev('fsStandBlocks')(sc, N, S);
    const leaders = bl.filter(b => b.t === 'leader'), recent = bl.find(b => b.t === 'cards');
    rec('FS-STAND', leaders.length === 24 && leaders.every(b => b.rows.length === 3 || /打率|OPS|防御率|WHIP/.test(b.title)) && leaders.some(b => b.rows.length && typeof b.rows[0].on === 'function') && recent && recent.items.length === 8, { note: '順位の「ファーム」：イースタン・ウエスタンそれぞれ12部門（打率・本塁打・打点・安打・盗塁・OPS・防御率・勝利・セーブ・ホールド・奪三振・WHIP）の上位3人（タップで選手カード。率は規定以上）と、最近の二軍の試合8つ', example: leaders.slice(0, 3).map(b => `${b.title}：${b.rows.map(r => `${r.n}(${r.t})${r.v}`).join('・')}`), recent: recent && recent.items.slice(0, 2).map(x => `${x.title}｜${x.sub}`) });
    // セーブして読みこみ直しても、続けて進めたのと同じ
    const f = path.join(path.dirname(outF), 'farm2_mid.json'); H.exportSave(f); const B = mk(); B.loadSave(f); for (let i = 0; i < 5; i++) { H._day(); B._day(); }
    const fa = h(JSON.stringify([H._N().S.farm, H._N().S.fst, H._N().S.flog])), fb = h(JSON.stringify([B._N().S.farm, B._N().S.fst, B._N().S.flog]));
    rec('FS-SAVE', fa === fb, { note: '途中でセーブして読みこみ直し、5日進めた二軍の成績・順位・試合の記録が、続けて進めたときとまったく同じ（組み合わせ・先発の順番・試合の種はセーブに入っている）', continuous: fa, reloaded: fb });
  }
  // ---- 2. シーズンの終わり：二軍の成績を選手ごとに残す・表彰のIDを残す ----
  { const H = mk(); H.loadSave(mid); const y = H._N().S.y; const r1 = await H.run({ command: 'finishSeason' }); let r2 = { ok: true }; if (!(H._N().H || []).some(A => A.y === y)) r2 = await H.run({ command: 'runAwards' });
    const N = H._N(), A = (N.H || []).find(A => A.y === y) || null, ps = Object.values(N.L.players).filter(p => p.fxr && p.fxr[y] && (p.fxr[y].b || p.fxr[y].p));
    const one = ps.find(p => p.pos !== 'P' && p.fxr[y].b && p.fxr[y].b.length >= 17), rows = one ? H.ev('fsYearRows')(N, one) : [];
    rec('FS-SEASON', r1.ok && r2.ok && A && ps.length >= 150 && one && rows.length >= 1 && A.id && (A.t['E:fmvp'] ? !!A.id['E:fmvp'] : true) && (A.t['W:fmvp'] ? !!A.id['W:fmvp'] : true) && (A.t['X:sawamura'] ? !!A.id['X:sawamura'] : true) && A.farm,
      { note: '2004年のシーズンを最後まで進めて年間表彰：二軍で出た選手ごとに、その年の二軍の成績（球団・リーグ・くわしい成績）を残す（選手カードの「二軍の年度別成績」）。ファームMVP・沢村賞の選手のIDを表彰の記録に残す（タップで選手カード）', year: y, playersWithFarmYear: ps.length, example: one && { name: one.n, team: one.fxr[y].tm, lg: one.fxr[y].lg, b: one.fxr[y].b }, yearRows: rows.map(r => ({ y: r.y, t: r.t, G: r.a[0], now: !!r.now })), ids: A && A.id && { E: A.id['E:fmvp'], W: A.id['W:fmvp'], sawamura: A.id['X:sawamura'] }, texts: A && { E: A.t['E:fmvp'], W: A.t['W:fmvp'], sawamura: A.t['X:sawamura'] }, farmTitles: A && A.farm && Object.keys(A.farm.E || {}).length });
  }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
