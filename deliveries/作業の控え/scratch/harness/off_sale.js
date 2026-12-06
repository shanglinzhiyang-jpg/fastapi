// 球団売却。node off_sale.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.sub ? '｜' + x.sub : '')).slice(0, 5), note: (opt && opt.note || '').slice(0, 120) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  const A = await boot(file, { seed: 191 }); await A.p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(A.p, { team: 'T', league: { T: 2004 } });
  // 開幕前（オフシーズン扱い）：買い手の申し出（3社）→ 球団名を変える申し出を選ぶ
  const s1 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), sc0 = window.__game.stack[window.__game.stack.length - 1]; const hub = ev('tmHubItems')(sc0, window.__game, N).map(x => x.lab);
    const F = ev('foOf')(N, 'T'), before = { owner: F.owner.n, budget: F.owner.budget, pat: F.owner.pat, name: ev('TEAM').T.name, short: ev('TEAM').T.short, money: Number(N.mgr.money), trust: Number(N.mgr.trust) };
    const X = ev('slOffers')(N, 'T'), j = X.list.findIndex(o => o.rename); const o = X.list[j]; const log = [];
    await ev('slMenu')(eval(SC)([0, j, 0, 2], log), N); const F2 = ev('foOf')(N, 'T'), y = ev('slYear')(N), fin = ev('offFin')(N, 'T'), r = fin.recv[`sale:${y}:T`];
    const again = []; await ev('slMenu')(eval(SC)([0, 2], again), N);
    return { hub: hub.includes('球団売却'), off: ev('slOff')(N), offers: X.list.map(x => ({ co: x.co, rename: x.rename, name: x.name, cash: x.cash, budget: x.budget, pat: x.pat })), j, before, after: { owner: F2.owner.n, budget: F2.owner.budget, pat: F2.owner.pat, name: ev('TEAM').T.name, short: ev('TEAM').T.short, money: Number(N.mgr.money), trust: Number(N.mgr.trust) }, o: { co: o.co, name: o.name, short: o.short, cash: o.cash, budget: o.budget, pat: o.pat }, ledger: r || null, p6: ev('p6N')(N).sale.slice(-1)[0], info: (log.find(x => x.info) || {}).L, again: again.filter(x => x.info).map(x => x.L.join('')) }; }, SC);
  const a = s1.after, b = s1.before, o = s1.o;
  rec('SALE-USER', s1.hub && s1.off && s1.offers.length === 3 && new Set(s1.offers.map(x => x.co)).size === 3 && s1.j >= 0 && a.owner === `${o.co}会長` && a.budget === o.budget && a.pat === o.pat && a.name === o.name && a.short === o.short && a.money === b.money + o.cash && s1.ledger && s1.ledger.got && a.trust === Math.round((b.trust + 50) / 2) && s1.p6 && s1.p6.by === 'user' && s1.p6.name === o.name && s1.again.some(x => /すでに売却/.test(x)) ? 'PASS' : 'FAIL', s1);
  if (dir) { await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('slMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/sale_menu.png` });
    await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); await A.p.waitForTimeout(900); await A.p.screenshot({ path: `${dir}/sale_home.png` }); }
  // シーズン中は買い手を探せない
  await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(A.p, 4);
  const s2 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), log = []; const k0 = Object.keys(ev('slStore')(N).off).length; await ev('slMenu')(eval(SC)([0, 2], log), N); return { done: N.S.done, off: ev('slOff')(N), info: log.filter(x => x.info).map(x => x.L.join('')), offers: Object.keys(ev('slStore')(N).off).length - k0 }; }, SC);
  rec('SALE-INSEASON', s2.done > 0 && !s2.off && s2.info.some(x => /シーズン中は買い手を探せない/.test(x)) && s2.offers === 0 ? 'PASS' : 'FAIL', s2);
  // CPUの球団の売却（元の出来事の処理）：球団名を変える場合と変えない場合。あなたの球団は名前を変えない
  const s3 = await A.ev(`(()=>{ const N=CUR_N,S=N.S,out=[]; for(const t of ['G','D','YB','C','S','H','L','F','M','Bu','BW']){ const F=foOf(N,t), b0=F.owner.budget, n0=TEAM[t].name, tail=slTail(TEAM[t].name, TEAM[t].short), fa0=offFaBudget(N,S.y,t).boost; const txt=slCpuSale(N,S,t,'佐藤ホールディングス'); const r=p6N(N).sale.slice(-1)[0]; out.push({ t, n0, tail, n1: TEAM[t].name, s1: TEAM[t].short, txt: txt.slice(0,60), by: r&&r.by, rec: r&&r.t===t, b0, b1: F.owner.budget, owner: F.owner.n, fa0, fa1: offFaBudget(N,S.y,t).boost }); }
    const mine=slCpuSale(N,S,'T','鈴木グループ'); return { out, mine, mineName: TEAM.T.name, src: /slCpuSale/.test(String(p6Plan)) }; })()`);
  const rn = s3.out.filter(x => x.n1 !== x.n0), kp = s3.out.filter(x => x.n1 === x.n0);
  rec('SALE-CPU', s3.src && rn.length > 0 && kp.length > 0 && rn.every(x => x.n1 === '佐藤' + x.tail && x.s1 === '佐藤' && /チーム名は「/.test(x.txt)) && s3.out.every(x => !/ダイエー|ハム|近鉄|ロッテ|ヤクルト/.test(x.tail)) && kp.every(x => /チーム名と本拠地は変わらない/.test(x.txt)) && s3.out.every(x => x.by === 'cpu' && x.rec && x.owner === '佐藤ホールディングス会長') && s3.out.some(x => x.b1 !== x.b0 && x.fa1 !== x.fa0) && /変わらない/.test(s3.mine) && s3.mineName === s1.after.name ? 'PASS' : 'FAIL', s3);
  // セーブと読み込み：新しい球団名・オーナーが残る
  const json = await A.p.evaluate(() => JSON.stringify(window.__game.state));
  const C = await boot(file, { seed: 192 });
  const s4 = await C.p.evaluate(async (j) => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); await new Promise(r => setTimeout(r, 600)); const ev = window.__tmEval, N = ev('CUR_N'), T = ev('TEAM'); return { T: [T.T.name, T.T.short], owner: ev('foOf')(N, 'T').owner.n, renamed: Object.keys(ev('npbCfg')(N).ted || {}).map(t => [t, T[t].name]), sales: ev('slStore')(N).done.length }; }, json);
  rec('SALE-SAVE', s4.T[0] === s1.after.name && s4.T[1] === s1.after.short && s4.owner === s1.after.owner && s4.renamed.length === rn.length + 1 && s4.renamed.every(([t, n]) => t === 'T' ? n === s1.after.name : n.startsWith('佐藤')) && s4.sales === 1 + s3.out.length ? 'PASS' : 'FAIL', s4);
  rec('PAGE-ERR', A.errs.length + C.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(C.errs).slice(0, 3));
  process.exit(0);
})();
