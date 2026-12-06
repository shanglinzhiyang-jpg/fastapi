// 修正13：ブラウザ版（ゲームの HTML）の試合采配で、采配メニューの「イニングのセーブ・やり直し」から
//  やり直し（同じ乱数・新しい乱数）・セーブ → 読みこみ直して試合采配を始めるとそのイニングの頭から、を確かめる
// node off_innsave_ui.js <html> <save.json> <out.json> [shot.png]
const { boot } = require('./lib'); const fs = require('fs'), crypto = require('crypto');
const h = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const [html, save, out, shot] = process.argv.slice(2);
const stJson = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
/* ブラウザの中：自分の試合まで進めて試合采配を始め、ふつうの指示（監督AIのまま）で n 打席。plan で途中の操作 */
const PLAY = async ({ st, n, plan }) => {
  const ev = window.__tmEval, G = window.__game; if (st) { G.state = JSON.parse(st); G.stack = []; G.morningNotes = []; ev('openNPB')(G); window.__TM_DET_RESET(); }
  const N = G.state.npb; for (let i = 0; i < 400; i++) { const p = ev('kmPending')(G, N); if (p >= 1 && ev('S_hasMyGame')(N)) break; if (p >= 2) ev('kmPlayOne')({ queue: [], say() { } }, G, N); else G.soloNextDay(); G.morningNotes = []; }
  const q = [], log = []; const sc = { queue: [], say(m) { log.push(['say', m]); }, toast() { }, info: async (t, s) => { log.push(['info', t, String(s).slice(0, 80)]); }, endModal() { }, card() { },
    pick: async (t, items) => { if (t === '試合前の作戦ボード') return 4; const want = q.shift(); log.push(['pick', t, (items || []).map(x => x.label + (x.right ? `｜${x.right}` : '') + (x.disabled ? '（不可）' : ''))]); if (want == null) return -1; const k = typeof want === 'number' ? want : (items || []).findIndex(x => x.label === want || String(x.label).startsWith(want)); return k; } };
  window.__lv = null; const prom = ev('kmLiveRound')(sc, G, N); let V = window.__lv; for (let i = 0; i < 4000 && (!V || V.pre); i++) { await new Promise(r => setTimeout(r, 0)); V = window.__lv; }
  const lvCmdFor = ev('lvCmdFor'), res = { start: V.cur ? { inn: V.cur.inn, bottom: V.cur.bottom, outs: V.outs, flash: V.flash && V.flash.t } : null };
  let pa = 0, last = null; const step = () => { const e = V.cur; if (e !== last) { last = e; pa++; } V.pump(lvCmdFor(V, e)); };
  for (let g = 0; g < 20000 && !V.done && pa < n; g++) step();
  if (plan) { res.plan = await (new Function('V', 'sc', 'q', 'ev', 'G', `return (async () => { ${plan} })()`))(V, sc, q, ev, G); last = null; }
  res.cks = V.ilJ ? V.ilJ.cks.map(c => `${c.inn}${c.bottom ? '裏' : '表'}`) : null; res.ilOff = V.ilOff || null;
  for (let g = 0; g < 40000 && !V.done; g++) step();
  ev('lvFinish')(V); const ok = await prom; const S = N.S, LL = (S.log || []).filter(e => e && e.k === 'R' && e.r === V.round && e.o === (V.h === V.my ? V.a : V.h)), L = LL.length === 1 ? LL[0] : { error: `自分の試合の記録が${LL.length}件` }; /* 試合の記録は自分の球団から見た形。その節の公式戦の記録 */
  return { ...res, ok, log: log.slice(-12), my: JSON.stringify(L), myOk: !L.error, score: V.res ? [V.res.hs, V.res.as] : null };
};
(async () => {
  const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, R[id].status, JSON.stringify(ev).slice(0, 1600)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); };
  const run = async (o) => { const B = await boot(html, { seed: 7, det: true }); try { const r = await B.p.evaluate(PLAY, o); r.errs = B.errs.slice(0, 3); return [B, r]; } catch (e) { await B.b.close(); throw e; } };
  // 止めずに最後まで（くらべる元）
  let [B0, c] = await run({ st: stJson, n: 0 }); await B0.b.close();
  // 60打席 → 采配メニュー → イニングのセーブ・やり直し → 3回表の頭 → ここからやり直す（同じ乱数）→ 最後まで
  const RESTORE = `q.push('イニングのセーブ・やり直し', '3回表の頭', 'ここからやり直す（同じ乱数）'); await ev('lvMenu')(V); return { at: V.cur && { inn: V.cur.inn, bottom: V.cur.bottom, outs: V.outs, hs: V.hs, as: V.as }, logTop: V.log.slice(0, 2).map(x => x.t), menu: sc ? null : null };`;
  let [B1, a] = await run({ st: stJson, n: 60, plan: RESTORE }); await B1.b.close();
  const menu = (a.log.find(x => x[0] === 'pick' && x[1] === '采配メニュー') || [])[2] || [], list = (a.log.find(x => x[0] === 'pick' && x[1] === 'イニングのセーブ・やり直し') || [])[2] || [];
  rec('IS-UI-RESTORE', a.ok && menu.some(s => s.startsWith('イニングのセーブ・やり直し')) && list.some(s => s.startsWith('3回表の頭')) && a.plan && a.plan.at && a.plan.at.inn === 3 && a.plan.at.bottom === false && a.plan.at.outs === 0 && a.myOk && c.myOk && a.my === c.my && !a.errs.length,
    { note: 'ブラウザ版：試合采配で60打席 → 采配メニューに「イニングのセーブ・やり直し」→ イニングの頭の一覧 → 3回表の頭 → ここからやり直す（同じ乱数）→ 3回表の頭（0アウト）の場面になる → 監督AIのままの指示で最後まで進めると、自分の試合の記録（スコア・ボックススコア）が止めずに進めたときと同じ', menuItems: menu, inningList: list.slice(0, 8), at: a.plan && a.plan.at, logTop: a.plan && a.plan.logTop, score: [a.score, c.score], sameMyGame: a.my === c.my, errors: a.errs });
  // 新しい乱数でやり直す → ちがう結果になりうる（同じ采配でも）
  const FRESH = `q.push('イニングのセーブ・やり直し', '3回表の頭', 'ここからやり直す'); await ev('lvMenu')(V); return { at: V.cur && { inn: V.cur.inn, bottom: V.cur.bottom, outs: V.outs }, reseeds: V.reseeds || 0 };`;
  let [B2, b] = await run({ st: stJson, n: 60, plan: FRESH }); await B2.b.close();
  rec('IS-UI-FRESH', b.ok && b.plan.at && b.plan.at.inn === 3 && b.plan.reseeds === 1 && b.myOk && c.myOk && b.my !== c.my && !b.errs.length, { note: 'ここからやり直す（既定：新しい乱数）→ 3回表の頭から、同じ指示でもちがう試合の結果', at: b.plan.at, score: [b.score, c.score], differs: b.my !== c.my, errors: b.errs });
  // セーブ → 読みこみ直して試合采配を始めると、3回表の頭から
  const SAVE = `let cap = null; const g0 = G.save.bind(G); G.save = async () => { cap = JSON.stringify(G.state); return true; }; q.push('イニングのセーブ・やり直し', '3回表の頭', 'ここでセーブする'); await ev('lvMenu')(V); G.save = g0; window.__ilsCap = cap; return { saved: !!cap, bytes: cap && cap.length, inMem: !!G.state.npb.ilSave, cur: V.cur && { inn: V.cur.inn, bottom: V.cur.bottom } };`;
  let [B3, s] = await run({ st: stJson, n: 60, plan: SAVE }); const cap = await B3.p.evaluate(() => window.__ilsCap); await B3.b.close();
  const capOk = !!cap && !!JSON.parse(cap).npb.ilSave;
  let [B4, d] = await run({ st: cap, n: 0 }); if (shot) { } await B4.b.close();
  rec('IS-UI-SAVE', s.ok && s.plan.saved && !s.plan.inMem && capOk && d.ok && d.start && d.start.inn === 3 && d.start.bottom === false && d.start.outs === 0 && /3回表の頭から再開/.test(d.start.flash || '') && d.myOk && c.myOk && d.my === c.my && !d.errs.length,
    { note: '采配メニュー → 3回表の頭 → ここでセーブする → セーブ（g.save）の中身にイニングの記録が入る（メモリの状態には残らない）→ そのセーブを新しいページで読みこんで試合采配を始めると、3回表の頭（0アウト）から「セーブした3回表の頭から再開」と出る → 監督AIのままで最後まで進めると、自分の試合の記録が止めずに進めたときと同じ', saveBytes: s.plan.bytes, recordNotInMemory: !s.plan.inMem, resumedAt: d.start, score: [d.score, c.score], sameMyGame: d.my === c.my, errors: d.errs });
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
