// 打順の機能性分析と、代わりの打順の比較（O42）
// node off_lnu.js <O41 headlessDir> <O42 headlessDir> <O42 html> <workDir> <out.json> [shotDir]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [h41, h42, html42, wdir, outF, shot] = process.argv.slice(2);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, ok ? 'PASS' : 'FAIL', JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const res = H => { const N = H._N(), S = N.S; return hash([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.k, e.s, e.ls, e.w, e.l, e.sv]), N.hrp && N.hrp.y, S.apa, S.cres, N.trk, N.fanv]); };
const DAYS = 20;
(async () => {
  const A = require(path.resolve(h41) + '/headless-api.js'), Bm = require(path.resolve(h42) + '/headless-api.js');
  // ---- 1. 試合の結果は変わらない（O41 と O42 で同じ） ----
  const X = new A.DotHeadless({ seed: 7 }), Y = new Bm.DotHeadless({ seed: 7 });
  X.newSeason({ team: 'T', year: 1995, luckyZone: true }); Y.newSeason({ team: 'T', year: 1995, luckyZone: true });
  for (let i = 0; i < DAYS; i++) { X._day(); Y._day(); }
  rec('LNU-SAME', res(X) === res(Y), { note: `同じ種・同じ新しいシーズンで${DAYS}日。順位・成績・試合記録・本塁打・分析・捕手リード・間合いの記録が O41 と同じ（記録を足しても試合は変わらない）`, o41: res(X), o42: res(Y) });
  const N = Y._N(), S = N.S, team = 'T';
  // ---- 2. 最近の試合の打順を記録 ----
  const L = (S.lnu && S.lnu.t) || {}, teams = Object.keys(L), cur = L[team];
  const hlLast = Y.ev('HL_LU') && Object.entries(Y.ev('HL_LU').by).filter(([k]) => k.split(':')[1] === 'R').sort((a, b) => Number(a[0].split(':')[2]) - Number(b[0].split(':')[2])).pop();
  rec('LNU-CUR', teams.length === 12 && teams.every(t => Array.isArray(L[t].lu) && L[t].lu.length === 9 && new Set(L[t].lu).size === 9) && !!cur && !!hlLast && JSON.stringify(cur.lu) === JSON.stringify(hlLast[1]), { note: '12球団すべての、最近の試合の先発の打順（9人・重複なし）を記録。自分の球団の打順は、ヘッドレスが試合ごとに記録した実際の打順（打順1〜9番の最初の打者）の最後の試合と同じ', teams: teams.length, current: cur, lastGameLineup: hlLast && hlLast[1] });
  // ---- 3. 打順の働きの数が合う ----
  const an = await Y.run({ command: 'getLineupAnalysis', args: { team } });
  const T = S.apa.t[team], slotPA = an.slots.reduce((a, r) => a + r.pa, 0), batPA = Object.values(S.apa.b).filter(b => b.team === team).reduce((a, b) => a + (b.pa || 0), 0);
  const prSum = Object.values(T.pr || {}).reduce((a, b) => a + b, 0), runsSum = an.slots.reduce((a, r) => a + r.runs, 0), chainOk = an.chain.every(c => c.byNext + c.byNext2 + c.self + c.byOthers <= c.runs && c.byNext <= c.runs);
  const sp = S.lnu.sp[team], mainOk = an.slots.every((r, i) => { const o = sp[i] || {}, mx = Math.max(...Object.values(o)); return r.main && o[r.main.id] === mx; }), spSum = sp.reduce((a, o) => a + Object.values(o || {}).reduce((x, y) => x + y, 0), 0);
  rec('LNU-SLOTS', an.ok && an.slots.length === 9 && slotPA === batPA && slotPA > 0 && spSum === slotPA && mainOk && prSum <= runsSum && chainOk && an.links.length > 0 && an.batters.length > 0, { note: '打順ごとの打席の和＝選手ごとの打席の和＝打順ごと・選手ごとの打席の記録の和。主な打者＝その打順でいちばん多く打席に立った打者。だれの出塁をだれが還したかの和は、打順ごとの得点以下（打点のつかない得点がある）。つながり（次の打者・2人あと・自分・ほか）は得点以下', slotPA, batPA, slotBatterPA: spSum, mains: an.slots.map(r => r.main && r.main.name), linkRuns: prSum, slotRuns: runsSum, chain: an.chain.slice(0, 3), links: an.links.slice(0, 3) });
  // ---- 4. 模型の比較：何度やっても同じ・ゲームの乱数と状態を変えない ----
  const rng0 = Y._rngState(), st0 = hash(Y.G.state), c1 = Y.ev('lnuCompare')(N, team, []), c2 = Y.ev('lnuCompare')(N, team, []), rng1 = Y._rngState(), st1 = hash(Y.G.state);
  rec('LNU-SIM-DET', JSON.stringify(c1) === JSON.stringify(c2) && JSON.stringify(rng0) === JSON.stringify(rng1) && st0 === st1, { note: '模型の比較は2回やっても同じ数字。ゲームの乱数の状態とゲームの状態は変わらない（模型は別の決まった乱数を使う）', plans: c1.plans.map(p => [p.label, p.runsPerGame, p.diff]), rngSame: JSON.stringify(rng0) === JSON.stringify(rng1), stateSame: st0 === st1 });
  // ---- 5. 模型のもっともらしさ：得点の水準・良い順と悪い順 ----
  const M = Y.ev('lnuModel')(N), ids = cur.lu.slice(), pit = ids.filter(id => N.L.players[id].pos === 'P'), bat = ids.filter(id => !pit.includes(id));
  const ops = id => { const m = M.of(id); return m.s + m.d + m.t + m.hr + m.bb + m.s + 2 * m.d + 3 * m.t + 4 * m.hr; };
  const best = bat.slice().sort((a, b) => ops(b) - ops(a)).concat(pit), worst = bat.slice().sort((a, b) => ops(a) - ops(b)).concat(pit);
  const rb = Y.ev('lnuSimLineup')(M, best, 6000, 99), rw = Y.ev('lnuSimLineup')(M, worst, 6000, 99);
  const games = (S.log || []).filter(e => e && e.k === 'R'), actual = games.reduce((a, e) => a + Number(e.s[0]), 0) / Math.max(1, games.length);
  rec('LNU-SIM-SANITY', c1.plans[0].runsPerGame > 2 && c1.plans[0].runsPerGame < 8 && Math.abs(c1.plans[0].runsPerGame - actual) < 1.5 && rb.runsPerGame > rw.runsPerGame, { note: '模型の1試合の得点は2〜8点で、実際のチームの1試合の得点との差が1.5点以内。OPSの良い順の打順は、悪い順より得点が多い', model: c1.plans[0].runsPerGame, actual: +actual.toFixed(3), games: games.length, bestOrder: +rb.runsPerGame.toFixed(3), worstOrder: +rw.runsPerGame.toFixed(3) });
  // ---- 6. ヘッドレス：ゲームと同じエンジンで代わりの打順を比べる（今のゲームは変えない） ----
  const st2 = hash(Y.G.state), rng2 = Y._rngState(), alt = c1.plans[1].ids;
  const cmp = await Y.run({ command: 'compareLineups', args: { lineups: [cur.lu, alt], days: 1, seeds: [1, 2] } });
  const st3 = hash(Y.G.state), rng3 = Y._rngState(), old = await X.run({ command: 'getLineupAnalysis', args: {} });
  const OL = new Bm.DotHeadless({ seed: 7, enginePath: path.resolve(h41, 'engine.js') }); OL.newSeason({ team: 'T', year: 1995 }); const oldE = await OL.run({ command: 'getLineupAnalysis', args: {} });
  rec('LNU-HL', cmp.ok && cmp.plans.length === 3 && cmp.plans.every(p => p.games > 0 && p.perSeed.every(x => !x.error)) && st2 === st3 && JSON.stringify(rng2) === JSON.stringify(rng3) && !oldE.ok && oldE.error.code === 'NOT_AVAILABLE', { note: 'compareLineups：ゲームと同じエンジンで、今の状態から打順だけを変えて進めた結果（監督AIのまま・打順1・打順2）。今のゲームの状態と乱数は変わらない。O42 の命令で O41 のエンジンを動かすと NOT_AVAILABLE', plans: cmp.plans && cmp.plans.map(p => [p.label, p.games, p.runsPerGame, p.wins, p.losses]), stateSame: st2 === st3, oldEngine: oldE.error, oldApi: old.error && old.error.code });
  // ---- 7. セーブして読みこんでも残る ----
  const sv = path.join(wdir, 'lnu.json'); Y.exportSave(sv); const W = new Bm.DotHeadless({ seed: 7 }); W.loadSave(sv);
  rec('LNU-SAVE', hash(W._N().S.lnu) === hash(S.lnu), { note: '最近の試合の打順の記録はセーブに入る', a: hash(S.lnu), loaded: hash(W._N().S.lnu) });
  // ---- 8. 画面（ブラウザ） ----
  const bsave = path.join(wdir, 'browser.json'); Y.exportBrowserSave(bsave);
  const { boot } = require('./lib'); const B = await boot(html42, { seed: 57 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const j = fs.readFileSync(bsave, 'utf8'); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300);
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = ev('CUR_N'); ev('finalCenter')(sc, N); const W = () => new Promise(r => setTimeout(r, 400)); await W(); const d = document.querySelector('#npb-ai-strategy'); const out = {};
    const b = d.querySelector('#apg-lnu'); if (!b) return { card: false }; b.click(); await W();
    const read = () => { const tbs = [...d.querySelectorAll('main table')]; return { title: d.querySelector('h1').textContent, tables: tbs.length, rows: tbs.map(t => t.querySelectorAll('tbody tr').length), plans: tbs[5] ? [...tbs[5].querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent)) : null, over: [...d.querySelectorAll('main .aiui-tbl')].filter(w => w.scrollWidth > w.clientWidth + 2).length, sels: [...d.querySelectorAll('main select')].length }; };
    out.card = true; out.a = read();
    const sels = [...d.querySelectorAll('main select')]; if (sels[2]) { sels[2].value = '4'; sels[2].dispatchEvent(new Event('change')); await W(); out.b = read(); }
    return out; });
  const lastPlan = ui.b && ui.b.plans ? ui.b.plans[ui.b.plans.length - 1] : null;
  rec('LNU-UI', ui.card && ui.a.tables >= 7 && ui.a.rows.every(n => n >= 1) && ui.a.over === 0 && !!lastPlan && /1番と4番/.test(lastPlan[0]) && ui.b.over === 0, { note: 'AI戦略に「打順の機能性」のカード。打順ごとの働き・つながり・だれがだれを還したか・チャンスを作った人と途切れさせた人・代わりの打順の比較（模型）の表。入れかえる打順を選ぶと、その案が比較に加わる。表は画面の幅に収まる', ...ui });
  if (shot && ui.card) { const h = await B.p.evaluate(() => document.querySelector('#npb-ai-strategy main').scrollHeight); await B.p.setViewportSize({ width: 390, height: Math.min(7000, h + 220) }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: path.join(shot, 'lnu_lineup.png') }); }
  rec('LNU-PAGE-ERR', B.errs.length === 0, B.errs.slice(0, 3));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
