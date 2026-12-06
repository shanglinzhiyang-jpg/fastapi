// 年間の試合数の設定（130試合制など）。node off_games.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
// 台本どおりに選ぶ画面（pick の i 番目の答えを返し、見出し・項目・注記を記録）
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : ''))/* 全部の項目（O39：メニューが増えて最後の3つでは足りなくなった） */, note: (opt && opt.note || '').slice(0, 60) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  const B = await boot(file, { seed: 161 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(B.p, { team: 'T', league: { T: 2004 } });
  // 既定：これまでどおり（年代に合わせる）
  const a0 = await B.ev(`(()=>{ const N=CUR_N,S=scSeason(N); return { hasS: !!N.S, y:S.y, N:S.N, I:S.I, base:gamesFor(S.y), val:gmVal(N), label:gmLabel(N), cfgGames: npbCfg(N).games===undefined?'未設定':npbCfg(N).games }; })()`);
  rec('GM-DEFAULT', a0.N === a0.base && a0.val === 'auto' && a0.cfgGames === '未設定' ? 'PASS' : 'FAIL', a0);
  // 開幕前に「130試合制」を選ぶ（球場・リーグ設定の画面の流れ：14番目の項目 → 130試合制）
  const a1 = await B.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), log = []; const sc = eval(SC)([13, 1, -1], log); await ev('npbStadiumMenu')(sc, window.__game, N); return { log: log.slice(0, 4), hasS: !!N.S, label: ev('gmLabel')(N), pre: ev('scSeason')(N).N }; }, SC);
  await days(B.p, 1);
  const a1b = await B.ev(`(()=>{ const N=CUR_N,S=N.S; return { y:S.y, N:S.N, I:S.I, done:S.done, gmv:S.gmv, awQual:awQual(S), ilv:S.ilv, day: window.__game.state.day }; })()`); a1.after = a1b;
  rec('GM-MENU-PRE', !a1.hasS && a1.pre === 130 && a1b.N === 130 && a1b.done > 0 && a1b.gmv && a1b.gmv.g === 130 && a1.label === '130試合制' && a1b.awQual === 403 && a1.log[0].items.some(s => /年間の試合数/.test(s)) && a1.log.some(x => x.info && /開幕から反映/.test(x.L.join(''))) ? 'PASS' : 'FAIL', a1);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('npbStadiumMenu')(sc, G, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/games_menu.png` });
    await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('gmMenu')(sc, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/games_pick.png` });
    await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); }
  // 1シーズンを最後まで（自動の試合）。各球団がちょうど130試合を行い、日程が9月で終わる
  await B.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`);
  let guard = 0, st; for (;;) { await days(B.p, 20); st = await B.ev(`(()=>{ const N=CUR_N,S=N.S; return { day: window.__game.state.day, done:S.done, N:S.N, post: !!S.post, y:S.y }; })()`); if (st.done >= st.N || ++guard > 14) break; }
  const a2 = await B.ev(`(()=>{ const N=CUR_N,S=N.S; const per={}; for(const t of TEAMS){ const s=S.st[t.id]; per[t.id]=s[0]+s[1]+s[2]; } const games=(S.log||[]).filter(e=>e&&e.k==='R').length; const ids=new Set((S.log||[]).filter(e=>e&&e.k==='R').map(e=>e.r)); const last=rdMD(S,S.N-1); const reg=Math.floor(S.N*3.1); const bat=Object.entries(S.bs).filter(([id,b])=>b[B.PA]>=reg).length; const tg=Object.keys(tmSeason(N).games||{}).filter(k=>tmSeason(N).games[k].k==='R').length; return { y:S.y, N:S.N, done:S.done, per, games, uniq: ids.size, ledger: tg, lastDate: last.m+'/'+last.d, regPA: reg, qualified: bat, day: window.__game.state.day }; })()`);
  const allP = Object.values(a2.per).every(v => v === 130);
  rec('GM-SEASON-130', a2.N === 130 && a2.done === 130 && allP && a2.games === 130 && a2.ledger === 780 && /^(9|10)\//.test(a2.lastDate) && a2.regPA === 403 && a2.qualified > 0 ? 'PASS' : 'FAIL', a2);
  // シーズン中（または終わった後）に変えると、今季は変えずに翌年から。年代に合わせるに戻すと元どおり
  const a3 = await B.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), S = N.S, log = []; const before = S.N;
    await ev('gmMenu')(eval(SC)([4], log), N); const after = S.N, nx = ev('newSeason')(N, S.y + 1).N, info = log.find(x => x.info);
    await ev('gmMenu')(eval(SC)([0], log), N); const nxAuto = ev('newSeason')(N, S.y + 1).N, base = ev('gamesFor')(S.y + 1);
    await ev('gmMenu')(eval(SC)([1], log), N); const nx130 = ev('newSeason')(N, 2020); return { before, after, nx143: nx, nxAuto, base, info: info && info.L, y2020: { N: nx130.N, I: nx130.I, base: ev('gamesFor')(2020), il: ev('interFor')(2020) } }; }, SC);
  rec('GM-NEXT-YEAR', a3.before === 130 && a3.after === 130 && a3.nx143 === 143 && a3.nxAuto === a3.base && a3.y2020.N === 130 && a3.y2020.I === a3.y2020.il && /次のシーズン/.test((a3.info || []).join('')) ? 'PASS' : 'FAIL', a3);
  // 交流戦の設定との組み合わせ：「交流戦の分を追加」なら130＋交流戦の分（年代の交流戦の分は差し引く）
  const a4 = await B.ev(`(()=>{ const N=CUR_N,c=ilCfg(N),keep=JSON.stringify(c); c.mode='24'; c.total='add'; const p1=ilPlan(N,2020); c.total='keep'; const p2=ilPlan(N,2020); c.mode='auto'; const p3=ilPlan(N,2020); Object.assign(c, JSON.parse(keep)); return { add: [p1.N,p1.I], keep: [p2.N,p2.I], auto: [p3.N,p3.I], il2020: interFor(2020) }; })()`);
  rec('GM-INTERLEAGUE', a4.add[0] === 130 - a4.il2020 + 24 && a4.add[1] === 24 && a4.keep[0] === 130 && a4.keep[1] === 24 && a4.auto[0] === 130 && a4.auto[1] === a4.il2020 ? 'PASS' : 'FAIL', a4);
  // セーブと読み込み：設定が残る。古いセーブ（設定なし）は「年代に合わせる」
  const json = await B.p.evaluate(() => JSON.stringify(window.__game.state)); await B.b.close().catch(() => { });
  const C = await boot(file, { seed: 162 });
  const a5 = await C.p.evaluate(async (j) => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); await new Promise(r => setTimeout(r, 300)); const ev = window.__tmEval, N = ev('CUR_N'); const v1 = ev('gmVal')(N), n1 = ev('newSeason')(N, N.S.y + 1).N;
    delete ev('npbCfg')(N).games; const v0 = ev('gmVal')(N), n0 = ev('newSeason')(N, N.S.y + 1).N, base = ev('gamesFor')(N.S.y + 1); return { v1, n1, v0, n0, base, curN: N.S.N }; }, json);
  rec('GM-SAVE', a5.v1 === 130 && a5.n1 === 130 && a5.v0 === 'auto' && a5.n0 === a5.base && a5.curN === 130 ? 'PASS' : 'FAIL', a5);
  const D = await boot(file, { seed: 163 }); await newMgrGame(D.p, { team: 'T', league: { T: 2004 } });
  const a6 = await D.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), log = []; const y = ev('scSeason')(N).y; N.S = ev('newSeason')(N, y); const n0 = N.S.N; await ev('gmMenu')(eval(SC)([1], log), N); return { y, n0, n1: N.S.N, I: N.S.I, gmv: N.S.gmv, info: (log.find(x => x.info) || {}).L }; }, SC);
  rec('GM-MENU-NOW', a6.n0 === 140 && a6.n1 === 130 && a6.gmv && a6.gmv.g === 130 && /今季の日程に反映/.test((a6.info || []).join('')) ? 'PASS' : 'FAIL', a6);
  rec('PAGE-ERR', B.errs.length + C.errs.length + D.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.concat(C.errs, D.errs).slice(0, 3));
  process.exit(0);
})();
