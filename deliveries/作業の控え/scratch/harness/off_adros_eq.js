// 区切り3：選手の移動の、ブラウザ版（通常の画面）とヘッドレス版の一致。
// ブラウザ版は、画面のボタンが呼ぶ関数（kmSwap・trRecs/trEval/trDo・offFmScout・kmFrSign・offWaiver）をそのまま呼ぶ。
// ヘッドレス版は、AI用の操作（hlRosAct）を呼ぶ。同じセーブ・同じ乱数・同じ操作で、日を進めた結果がまったく同じか。
// node off_adros_eq.js <html> <headlessDir> <save.json（4月末など・トレードの期間）> <out.json> [seed]
const { boot, days } = require('./lib'); const fs = require('fs'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
/* 対象の選手の選び方（両方で同じ式をゲームの中で評価する） */
const PICK = `(()=>{ const N = CUR_N, my = tmMyTeam(N), T = N.L.teams[my], P = id => N.L.players[id];
  const up = (T.fb || []).filter(id => P(id) && !P(id).fr && !num(P(id).inj) && !P(id).ikusei).sort((a, b) => ovrOf(P(b)) - ovrOf(P(a)))[0];
  const down = T.bat.filter(id => P(id) && P(id).pos !== 'C').sort((a, b) => ovrOf(P(a)) - ovrOf(P(b)))[0];
  const wv = (T.fp || []).filter(id => P(id) && !P(id).fr).sort((a, b) => ovrOf(P(a)) - ovrOf(P(b)))[0];
  const fc = (N.mgr.frc || []).filter(c => tmFrCost(c) != null && (!c.fm || c.fm.asked)).sort((a, b) => tmFrCost(a) - tmFrCost(b))[0];
  return { up, down, wv, fc: fc ? fc.id : null, sc: (N.mgr.frc || [])[0] ? N.mgr.frc[0].id : null }; })()`;
const SNAP = N => ({ teams: JSON.stringify(Object.fromEntries(Object.entries(N.L.teams).map(([t, T]) => [t, [T.bat, T.pit, T.fb || [], T.fp || []]]))), players: JSON.stringify(Object.keys(N.L.players).sort()), money: String(N.mgr.money), st: JSON.stringify(N.S.st), done: String(N.S.done) });
(async () => {
  const [html, hdir, save, out, seedA] = process.argv.slice(2); const seed = seedA ? +seedA : 7; const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw); const D = 6;
  // ---- ブラウザ版 ----
  const B = await boot(html, { seed, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET());
  const b1 = await B.p.evaluate(PICK => { const ev = window.__tmEval, N = window.__game.state.npb, my = ev('tmMyTeam')(N); const k = ev(PICK);
    const r = [];
    r.push(ev('kmSwap')(N, k.down, k.up) === '');                                                  /* 二軍との入れかえ（kmFarmMenu） */
    const rec = ev(`(()=>{ TR_NC = {}; try { const R = trRecs(CUR_N); const x = R.find(r => r.ev && r.ev.ok); if (!x) return null; const E = trEval(CUR_N, tmMyTeam(CUR_N), x.other, x.give, x.take); TR_NC = null; if (!E.ok) return null; const d = trDo(CUR_N, tmMyTeam(CUR_N), x.other, x.give, x.take, { rel: E.rel, origin: 'user' }); return [x.other, x.give.map(p => p.id), x.take.map(p => p.id), d.txt]; } finally { TR_NC = null; } })()`); r.push(rec); /* 編成部のおすすめ → 成立（trRecMenu・trNegoMenu と同じ順） */
    if (k.sc) r.push(!!ev('offFmScout')(N, k.sc).ok);                                               /* 外国人の調査（offFxFlow） */
    if (k.fc) { const i = ev('kmFrCands')(N).findIndex(x => x.id === k.fc); r.push(ev('kmFrSign')(N, i) === ''); }
    r.push(!!ev('offWaiver')(N, my, k.wv).ok);                                                       /* ウエイバー公示（offWvFlow） */
    return { k, r }; }, PICK);
  await days(B.p, D);
  const b = await B.p.evaluate(src => { const N = window.__game.state.npb; return (new Function('N', 'return (' + src + ')(N)'))(N); }, SNAP.toString()); const errsB = B.errs.slice(0, 3); await B.b.close();
  // ---- ヘッドレス版 ----
  const { DotHeadless } = require(hdir + '/headless-api.js');
  const H = new DotHeadless({ seed, det: true }); H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng();
  const act = a => H.ev('hlRosAct')(H._N(), a); const k = H.ev(PICK); const h1 = [];
  h1.push(act({ type: 'roster.swap', up: k.up, down: k.down }).ok);
  const rc = act({ type: 'trade.recs', limit: 40 }); /* AI用：おすすめを作る（trRecs を1回）→ 見こみが成立の案を申し込む（trEval → trDo） */
  const x = rc.ok ? (rc.result.recs || []).find(r => r.eval && r.eval.ok) : null; const pr = x ? act({ type: 'trade.propose', team: x.team, give: x.give.map(p => p.id).join(','), take: x.take.map(p => p.id).join(',') }) : null;
  h1.push(x && pr && pr.ok ? [x.team, x.give.map(p => p.id), x.take.map(p => p.id), pr.result.txt] : null);
  if (k.sc) h1.push(act({ type: 'foreign.scout', id: k.sc }).ok);
  if (k.fc) h1.push(act({ type: 'foreign.sign', id: k.fc }).ok);
  h1.push(act({ type: 'waiver.post', player: k.wv }).ok);
  for (let i = 0; i < D; i++) H._day();
  const h = SNAP(H._N()); const keys = Object.keys(h), diff = keys.filter(kk => String(b[kk]) !== String(h[kk]));
  const R = { same: diff.length === 0 && JSON.stringify(b1.r) === JSON.stringify(h1), diff, actions: { browser: b1.r, headless: h1, picked: k }, days: D, browser: Object.fromEntries(keys.map(kk => [kk, hash(b[kk])])), headless: Object.fromEntries(keys.map(kk => [kk, hash(h[kk])])), browserErrors: errsB, headlessErrors: H.errors.slice(0, 5),
    note: 'おすすめの案：ブラウザ版は trRecs → trEval → trDo、AI用は trade.recs（trRecs）→ trade.propose（trEval → trDo）。乱数を使うのは trRecs の1回で、どちらも同じ' };
  console.log(JSON.stringify(R)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
