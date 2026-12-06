const path = require('path'); const [hdir, save] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 7, quiet: true }); await H.run({ command: 'loadSave', args: { path: save } }); const N = H._N();
  // 1. 抽選の分布（2000人ずつ）
  const roll = H.ev('frBustRoll'); const st = big => { let b = 0, bb = 0, sum = 0; for (let i = 0; i < 2000; i++) { const r = roll({ id: 'x' + i + (big ? 'B' : '') }, 2004, big); if (r.bust) { b++; if (r.big) bb++; sum += r.d.con + r.d.pow + r.d.eye; } } return { bustRate: b / 2000, bigRate: bb / 2000, avgDrop: +(sum / Math.max(1, b)).toFixed(1) }; };
  console.log('normal', JSON.stringify(st(false)), 'over2oku', JSON.stringify(st(true)));
  // 2. 阪神の監督が野手と契約（2億円をこえる値段にして）：獲得前の推定と、契約後の本当の能力
  N.mgr.money = 99e8; const T = N.L.teams[N.mgr.team]; const keys = ['con', 'pow', 'eye']; let shown = 0, res = [];
  for (let t = 0; t < 12 && res.length < 8; t++) { const C = H.ev('kmFrCands')(N); const k = C.findIndex(c => c.pos !== 'P' && !c.team && c.fm && c.fm.st === 'FA'); if (k < 0) break; const c = C[k]; c.cost = 25000 * 10000; if (c.fm) { c.fm.asked = true; c.fm.ask = c.cost; }
    const est = Object.fromEntries(keys.map(x => [x, c[x]])), tru = c.tmTrue ? Object.fromEntries(keys.map(x => [x, c.tmTrue[x]])) : null;
    // 枠を空ける
    while (T.fb.length && (T.bat.length + T.pit.length + T.fb.length + (T.fp || []).length) > 60) { const x = T.fb.pop(); delete N.L.players[x]; }
    const msg = H.ev('kmFrSign')(N, k); if (msg) { res.push({ msg }); continue; } const p = N.L.players[c.id];
    res.push({ n: p.n, team: p.team, est, trueBefore: tru, after: Object.fromEntries(keys.map(x => [x, p[x]])), bust: p.frBust }); }
  console.log('team', N.mgr.team, JSON.stringify(res.slice(0, 8)));
  // 3. ほかの球団（監督の球団を巨人にして同じことをする）では変わらない
  N.mgr.team = 'G'; const C2 = H.ev('kmFrCands')(N); const k2 = C2.findIndex(c => c.pos !== 'P' && !c.team && c.fm && c.fm.st === 'FA'); const c2 = C2[k2]; const tru2 = c2.tmTrue ? { ...c2.tmTrue } : null; c2.cost = 25000 * 10000; if (c2.fm) { c2.fm.asked = true; c2.fm.ask = c2.cost; }
  const T2 = N.L.teams.G; while ((T2.bat.length + T2.pit.length + T2.fb.length + (T2.fp || []).length) > 60) { const x = T2.fb.pop(); delete N.L.players[x]; }
  const m2 = H.ev('kmFrSign')(N, k2); const p2 = N.L.players[c2.id]; console.log('giants', m2 || 'ok', 'unchanged', !!p2 && tru2 && ['con', 'pow', 'eye'].every(x => p2[x] === tru2[x]), 'frBust', p2 && p2.frBust);
  process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
