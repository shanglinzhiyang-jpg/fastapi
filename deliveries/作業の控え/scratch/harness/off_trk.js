// 投球の間合い・守備の反応時間・ファン投票の記録（O40）
// node off_trk.js <O39 headlessDir> <O40 headlessDir> <O40 html> <workDir> <out.json> [shotDir]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [h39, h40, html40, wdir, outF, shot] = process.argv.slice(2);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, ok ? 'PASS' : 'FAIL', JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const res = H => { const N = H._N(), S = N.S; return hash([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.k, e.s, e.ls, e.w, e.l, e.sv]), N.hrp && N.hrp.y, S.apa]); };
(async () => {
  const A = require(path.resolve(h39) + '/headless-api.js'), Bm = require(path.resolve(h40) + '/headless-api.js');
  // ---- 1. 試合の結果は変わらない（O39 と O40 で同じ） ----
  const X = new A.DotHeadless({ seed: 7 }), Y = new Bm.DotHeadless({ seed: 7 });
  X.newSeason({ team: 'T', year: 1995, luckyZone: true }); Y.newSeason({ team: 'T', year: 1995, luckyZone: true });
  for (let i = 0; i < 20; i++) { X._day(); Y._day(); }
  rec('TRK-SAME', res(X) === res(Y), { note: '同じ種・同じ新しいシーズンで20日。順位・成績・試合記録・本塁打の記録・分析の記録が O39 と同じ（記録を足しても試合は変わらない）', o39: res(X), o40: res(Y), rngO39: X._rngState(), rngO40: Y._rngState() });
  // ---- 2. 間合い ----
  const N = Y._N(), S = N.S, yr = String(S.y), T = N.trk && N.trk.y && N.trk.y[yr];
  const tps = T ? Object.entries(T.tp) : [], hp = N.hrp && N.hrp.pc && N.hrp.pc[yr] ? N.hrp.pc[yr].p : {};
  let nT = 0, nAll = 0, both = 0, onLonger = 0, lo = 99, hi = 0; for (const [id, a] of tps) { nT += a[0]; const av = a[1] / a[0]; lo = Math.min(lo, av); hi = Math.max(hi, av); if (a[2] >= 20 && a[4] >= 20) { both++; if (a[5] / a[4] > a[3] / a[2]) onLonger++; } } for (const v of Object.values(hp)) nAll += v.n;
  let bf = 0; for (const a of Object.values(S.ps || {})) bf += Number(a && a[15]) || 0;
  rec('TRK-TEMPO', tps.length > 100 && nT > 0 && nT < nAll && Math.abs(nT - (nAll - bf)) <= nAll * 0.05 && lo >= 8 && hi <= 30 && onLonger >= both * 0.9, { note: '全球団の投手の間合いを記録。数＝全部の球−打席の最初の球（±5%）。平均は8〜30秒。走者ありのほうが長い投手が9割以上', pitchers: tps.length, tempoPitches: nT, allPitches: nAll, battersFaced: bf, avgRange: [+lo.toFixed(1), +hi.toFixed(1)], runnersLonger: `${onLonger}/${both}`, sample: Y.ev('trkTempoOf')(N, S.y, tps[0] && tps[0][0]) });
  // ---- 3. 守備の反応 ----
  const rx = T ? Object.entries(T.rx) : []; let ch = 0, inf = [0, 0], of = [0, 0]; const dv = [];
  for (const [id, a] of rx) { ch += a.n; const pos = Object.entries(a.pos).sort((x, z) => z[1] - x[1])[0][0], av = a.t / a.n; if (['LF', 'CF', 'RF'].includes(pos)) { of[0] += a.t; of[1] += a.n; } else if (pos !== 'P' && pos !== 'C') { inf[0] += a.t; inf[1] += a.n; } const p = N.L.players[id]; if (p && a.n >= 15 && pos !== 'P') dv.push([Y.ev('defOf')(p), av, pos]); }
  let bip = 0; for (const a of Object.values(S.bs || {})) { const g = k => Number(a && a[Y.ev('B')[k]]) || 0; bip += g('AB') - g('K') - g('HR') + g('SH') + g('SF'); }
  const ofA = of[0] / of[1], infA = inf[0] / inf[1];
  const byPos = {}; for (const [d, av, pos] of dv) (byPos[pos] = byPos[pos] || []).push([d, av]); let neg = 0, cmp = 0; for (const L of Object.values(byPos)) { if (L.length < 4) continue; const m = L.reduce((s, x) => s + x[0], 0) / L.length, mv = L.reduce((s, x) => s + x[1], 0) / L.length; let c = 0; for (const [d, av] of L) c += (d - m) * (av - mv); cmp++; if (c < 0) neg++; }
  rec('TRK-RX', rx.length > 100 && Math.abs(ch - bip) <= bip * 0.03 && ofA > infA && infA > 0.2 && ofA < 1.0 && neg === cmp && cmp > 0, { note: '打球を処理した野手の反応時間を記録。数＝前に飛んだ打球（打数−三振−本塁打＋犠打＋犠飛・±3%）。外野＞内野。同じ守備位置では、守備力が高いほど反応が短い（すべての守備位置で）', fielders: rx.length, chances: ch, ballsInPlay: bip, infield: +infA.toFixed(3), outfield: +ofA.toFixed(3), posCheckedNegative: `${neg}/${cmp}`, sample: Y.ev('trkReactionOf')(N, S.y, rx[0] && rx[0][0]) });
  // ---- 4. ファン投票（球宴の投票が終わるところまで進める） ----
  let guard = 0; while (!(N.fanv && N.fanv[yr] && N.fanv[yr].st && N.fanv[yr].st[3]) && guard++ < 60) Y._day();
  const FV = N.fanv && N.fanv[yr], Q = Y.ev('p2St')(N.S);
  let grow = 0, cmpG = 0; if (FV && FV.st[1] && FV.st[3]) for (const lg of ['C', 'P']) for (const [cat, L] of Object.entries(FV.st[3].res[lg] || {})) for (const [id, v] of L) { const p1 = ((FV.st[1].res[lg] || {})[cat] || []).find(x => x[0] === id); if (p1) { cmpG++; if (v > p1[1]) grow++; } }
  const fanSame = FV && JSON.stringify((FV.fan || []).slice().sort()) === JSON.stringify((Q.asFan || []).slice().sort());
  rec('TRK-FAN', !!FV && [1, 2, 3].every(k => FV.st[k]) && fanSame && grow === cmpG && cmpG > 10, { note: '中間発表2回と最終結果を、回ごとに全部残す。選ばれた選手＝ゲームの選出と同じ。同じ選手の票は回ごとに増える', stages: FV ? Object.keys(FV.st) : null, mdOfStages: FV ? Object.values(FV.st).map(x => x.md) : null, selected: FV && FV.fan ? FV.fan.length : 0, sameAsGame: fanSame, votesGrow: `${grow}/${cmpG}`, daysToFinal: guard });
  // ---- 5. 決まった値（2回やって同じ）・セーブして読みこんでも残る ----
  const Z = new Bm.DotHeadless({ seed: 7 }); Z.newSeason({ team: 'T', year: 1995, luckyZone: true }); for (let i = 0; i < 20; i++) Z._day();
  const sv = path.join(wdir, 'trk.json'); Y.exportSave(sv); const W = new Bm.DotHeadless({ seed: 7 }); W.loadSave(sv);
  const t20a = hash((Y._N().trk || {}).y && null), same2 = hash(Z._N().trk) === hash((() => { const V = new Bm.DotHeadless({ seed: 7 }); V.newSeason({ team: 'T', year: 1995, luckyZone: true }); for (let i = 0; i < 20; i++) V._day(); return V._N().trk; })());
  rec('TRK-DET', same2 && hash(W._N().trk) === hash(Y._N().trk) && hash(W._N().fanv) === hash(Y._N().fanv), { note: '同じ種・同じ進め方なら、間合い・反応時間の記録は毎回同じ。セーブして読みこんでも記録は同じ（セーブに入る）', sameTwice: same2, savedTrk: hash(W._N().trk) === hash(Y._N().trk), savedFanv: hash(W._N().fanv) === hash(Y._N().fanv) });
  // ---- 6. ヘッドレスの命令 ----
  const ps = await Y.run({ command: 'getPlayerStats', args: { team: 'T' } }), fv = await Y.run({ command: 'getFanVotes', args: {} });
  const pt = (ps.players || []).find(x => x.type === 'pit' && x.tempo), bt = (ps.players || []).find(x => x.type === 'bat' && x.defenseReaction);
  rec('TRK-HL', ps.ok && !!pt && !!bt && pt.tempo.estimated === true && fv.ok && Array.isArray(fv.votes) && fv.votes.length >= 1, { note: '選手の成績に間合い（投手）・守備の反応時間をそえる（estimated: true）。getFanVotes でファン投票の記録', pitcher: pt && { name: pt.name, tempo: pt.tempo }, fielder: bt && { name: bt.name, reaction: bt.defenseReaction }, fanVoteYears: fv.votes && fv.votes.map(v => v.year) });
  // ---- 7. 画面（ブラウザ） ----
  const bsave = path.join(wdir, 'browser.json'); Y.exportBrowserSave(bsave);
  const { boot } = require('./lib'); const B = await boot(html40, { seed: 57 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const j = fs.readFileSync(bsave, 'utf8'); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300);
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = ev('CUR_N'); ev('finalCenter')(sc, N); const W = () => new Promise(r => setTimeout(r, 400)); await W(); const d = document.querySelector('#npb-ai-strategy'); const out = {};
    for (const id of ['trk', 'fanv']) { const b = d.querySelector('#apg-' + id); if (!b) { out[id] = { card: false }; continue; } b.click(); await W(); const tbs = [...d.querySelectorAll('main table')]; out[id] = { card: true, title: d.querySelector('h1').textContent, tables: tbs.length, rows: tbs.map(t => t.querySelectorAll('tbody tr').length), first: tbs[0] ? [...tbs[0].querySelectorAll('tbody tr')].slice(0, 2).map(tr => [...tr.children].map(td => td.textContent)) : null, over: [...d.querySelectorAll('main .aiui-tbl')].filter(w => w.scrollWidth > w.clientWidth + 2).length }; d.querySelector('header>button').click(); await W(); }
    return out; });
  rec('TRK-UI', ui.trk.card && ui.trk.tables >= 4 && ui.trk.rows[0] > 0 && ui.fanv.card && ui.fanv.tables >= 8 && ui.fanv.rows.every(n => n >= 1), { note: 'AI戦略に「間合いと守備の反応」「ファン投票の記録」のカード。表に行がある', ...ui });
  if (shot) { for (const [id, f] of [['trk', 'trk_tempo'], ['fanv', 'trk_fanvote']]) { await B.p.evaluate(async id => { const d = document.querySelector('#npb-ai-strategy'); d.querySelector('#apg-' + id).click(); await new Promise(r => setTimeout(r, 400)); }, id); const h = await B.p.evaluate(() => document.querySelector('#npb-ai-strategy main').scrollHeight); await B.p.setViewportSize({ width: 390, height: Math.min(7000, h + 220) }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: path.join(shot, f + '.png') }); await B.p.evaluate(async () => { document.querySelector('#npb-ai-strategy header>button').click(); await new Promise(r => setTimeout(r, 300)); }); await B.p.setViewportSize({ width: 390, height: 844 }); } }
  rec('TRK-PAGE-ERR', B.errs.length === 0, B.errs.slice(0, 3));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
