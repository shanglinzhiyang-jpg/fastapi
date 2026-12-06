// 区切り2：オフシーズンの操作の、ブラウザ版（通常の画面）とヘッドレス版の一致。
// ブラウザ版は、編成センターのボタンが呼ぶ関数（offFaStayOffer・offAdSubmit・offRenOffer など）をそのまま呼ぶ。
// ヘッドレス版は、AI用の操作（hlOffAct）を呼ぶ。同じセーブ・同じ乱数・同じ操作で、日を進めた結果がまったく同じか。
// node off_adoff_eq.js <html> <headlessDir> <save.json（オフの表彰のあと）> <out.json> [seed]
const { boot, days } = require('./lib'); const fs = require('fs'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const SNAP = `(()=>{ const G = window.__game, N = G.state.npb, S = N.S, ev = window.__tmEval; const Z = ev('tmLeague')(N); const teams = {}; for (const t in N.L.teams) { const T = N.L.teams[t]; teams[t] = [T.bat, T.pit, T.fb || [], T.fp || []]; }
  return { day: G.state.day, off: JSON.stringify(Z.off || null), teams: JSON.stringify(teams), S: JSON.stringify({ st: S.st, y: S.y, done: S.done, curMd: S.curMd }), players: JSON.stringify(Object.keys(N.L.players).sort()) }; })()`;
(async () => {
  const [html, hdir, save, out, seedA] = process.argv.slice(2); const seed = seedA ? +seedA : 7; const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw);
  const D1 = 4, D2 = 10;
  // ---- ブラウザ版：画面のボタンと同じ関数 ----
  const B = await boot(html, { seed, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET());
  const b1 = await B.p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, my = ev('tmMyTeam')(N), y = ev('num')(N.S.y);
    const r1 = ev('offFaStayOffer')(N, 'p75', 160000000, 2); /* FA：残留条件（offFaStayFlow） */
    const a = ev('offAdAuto')(N, my, y); const r2 = ev('offAdSubmit')(N, my, a.ids, '監督（AIの案を採用）', a.why); /* 現役ドラフト：AIの案で提出（offAdFlow） */
    return [r1.ok, r2.ok]; });
  await days(B.p, D1);
  const b2 = await B.p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, my = ev('tmMyTeam')(N);
    const L = ev('offRenList')(N); const r = L.find(x => x.pid === 'p75') || L[0]; const base = ev('offRenBasis')(r); const x1 = ev('offRenOffer')(N, r.id, { sal: base, yrs: 2 }); /* 契約更改：2年契約で提示（offRenPlayer） */
    let n = 0; for (const q of ev('offRenList')(N)) { if (!['未提示', '反対提案', '提示済み'].includes(q.cst)) continue; const x = q.A.offer != null ? ev('offRenOffer')(N, q.id, { sal: ev('offRenBasis')(q), yrs: 1 }) : null; if (x && x.ok) n++; } /* 全員に査定案を提示（offRenFlow の一括） */
    return [r.id, x1.ok, n, L.length]; });
  await days(B.p, D2);
  const b = await B.p.evaluate(s => eval(s), SNAP); const errsB = B.errs.slice(0, 3); await B.b.close();
  // ---- ヘッドレス版：AI用の操作（hlOffAct） ----
  const { DotHeadless } = require(hdir + '/headless-api.js');
  const H = new DotHeadless({ seed, det: true }); H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng();
  const act = a => H.ev('hlOffAct')(H._N(), a);
  const h1 = [act({ type: 'fa.stay', player: 'p75', salary: 160000000, years: 2 }).ok, act({ type: 'adraft.auto' }).ok];
  for (let i = 0; i < D1; i++) H._day();
  const L = H.ev('offRenList')(H._N()); const rr = L.find(x => x.pid === 'p75') || L[0];
  const x1 = act({ type: 'renew.offer', case: rr.pid, years: 2 }), x2 = act({ type: 'renew.offerAll' });
  const h2 = [rr.id, x1.ok, x2.result && (x2.result.signed + x2.result.counter + x2.result.hold + x2.result.approval), L.length];
  for (let i = 0; i < D2; i++) H._day();
  const Nh = H._N(), Z = H.ev('tmLeague')(Nh), teams = {}; for (const t in Nh.L.teams) { const T = Nh.L.teams[t]; teams[t] = [T.bat, T.pit, T.fb || [], T.fp || []]; }
  const h = { day: H.G.state.day, off: JSON.stringify(Z.off || null), teams: JSON.stringify(teams), S: JSON.stringify({ st: Nh.S.st, y: Nh.S.y, done: Nh.S.done, curMd: Nh.S.curMd }), players: JSON.stringify(Object.keys(Nh.L.players).sort()) };
  const keys = ['day', 'off', 'teams', 'S', 'players'], diff = keys.filter(k => String(b[k]) !== String(h[k]));
  const R = { same: diff.length === 0 && JSON.stringify(b1) === JSON.stringify(h1) && JSON.stringify(b2) === JSON.stringify(h2), diff, actions: { browser: [b1, b2], headless: [h1, h2] }, days: [D1, D2], browser: Object.fromEntries(keys.map(k => [k, k === 'day' ? b[k] : hash(b[k])])), headless: Object.fromEntries(keys.map(k => [k, k === 'day' ? h[k] : hash(h[k])])), md: JSON.parse(h.S).curMd, year: JSON.parse(h.S).y, browserErrors: errsB, headlessErrors: H.errors.slice(0, 5) };
  if (diff.includes('off')) { const A1 = JSON.parse(b.off), A2 = JSON.parse(h.off); R.offKeysDiff = Object.keys({ ...A1, ...A2 }).filter(k => JSON.stringify(A1[k]) !== JSON.stringify(A2[k])); }
  console.log(JSON.stringify(R)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
