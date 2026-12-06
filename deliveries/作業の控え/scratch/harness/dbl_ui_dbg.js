// 修正33をブラウザで確かめる：(1) 体調のページのタイル「負担の大きい部位」が縦長の画面で切れない (2) ダブルヘッダーがオフのとき「次の試合へ」1回で1試合だけ（予備日の振替試合も）
// node dbl_ui.js <new.html> <old.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [fNew, fOld, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 900)); };
const hideTitle = p => p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
// tx と ptPanel の呼び出しを記録する（描いた文字・その幅・タイルの枠）
// （初回の試験は、カードの後ろの画面（ホームの見出しなど）の文字もタイルの枠の位置で拾ってしまい「全部おさまる」が不合格になった。タイルを描く処理（RB.tiles）の中で描いた文字だけを記録するように直した）
const HOOK = `(function(){ if (window.__HOOKED) return; window.__HOOKED = 1; const _tx = tx, _pp = ptPanel, _tl = RB.tiles; window.__INT = 0;
  RB.tiles = function () { window.__INT++; try { return _tl.apply(this, arguments); } finally { window.__INT--; } };
  tx = function (c, s, x, y, o) { const R = window.__REC; if (R && o && !(window.__INT > 0) && x === 128 && o.bold && (o.size || 12) <= 13) { try { R.h.push({ s: String(s), x: x, y: y, size: o.size || 12, w: tw(c, String(s), o.size || 12, true) }); } catch (e) { } } if (R && o && window.__INT > 0) { try { R.t.push({ s: String(s), x: x, y: y, size: o.size || 12, num: !!o.num, al: o.align || '', w: tw(c, String(s), o.size || 12, o.bold, o.num) }); } catch (e) { } } return _tx.apply(this, arguments); };
  ptPanel = function (c, x, y, w, h, o) { const R = window.__REC; if (R && o && window.__INT > 0 && o.r === 12 && o.fill === 'rgba(255,255,255,0.05)') R.p.push({ x: x, y: y, w: w, h: h }); return _pp.apply(this, arguments); };
})()`;
const uniq = a => { const m = new Map(); for (const v of a) m.set(JSON.stringify(v), v); return [...m.values()]; };
// タイルの枠の中に描いた文字が、枠の右の余白（10）より内側におさまるか
function judgeTiles(rec) {
  const P = uniq(rec.p), Tx = uniq(rec.t), out = [];
  for (const q of P) { const ins = Tx.filter(t => t.al !== 'center' && t.x >= q.x && t.x <= q.x + q.w && t.y >= q.y && t.y <= q.y + q.h); out.push({ x: q.x, w: q.w, texts: ins.map(t => ({ s: t.s, size: t.size, num: t.num, right: +(t.x + t.w).toFixed(1), limit: +(q.x + q.w - 10).toFixed(1), fits: t.x + t.w <= q.x + q.w - 10 + 0.5, cut: /…$/.test(t.s) })) }); }
  return out;
}
async function tileRun(file, tag) {
  const { b, p, errs } = await boot(file, { seed: 5 });
  await hideTitle(p); await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000); await days(p, 30); await p.waitForTimeout(600);
  await p.evaluate(h => window.__tmEval(h), HOOK);
  const openCard = (id, pg, scroll) => p.evaluate(([id, pg, scroll]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const N = window.__tmEval('CUR_N'); sc.card(N.L.players[id]); const m = sc.modal; if (m) { m.pg = pg; m.ys = 0; } window.__tmEval('PT').scroll['m:card:' + pg] = scroll || 0; return !!m; }, [id, pg, scroll]);
  const rec = async () => { await p.evaluate(() => { window.__REC = { t: [], p: [], h: [] }; }); await p.waitForTimeout(260); return p.evaluate(() => { const r = window.__REC; window.__REC = null; return r; }); };
  const ids = await p.evaluate(() => { const N = window.__tmEval('CUR_N'), T = N.L.teams.G; return [...T.bat, ...T.pit]; });
  const res = {};
  for (const [W, H] of [[390, 844], [360, 780]]) {
    await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(1200);
    const pt = await p.evaluate(() => !!window.__tmEval('ptWantN')(window.__tmEval('CUR_N')));
    const e0 = errs.length, cards = []; let hm = null;
    for (const id of ids) {
      await openCard(id, 8, 0); await p.waitForTimeout(140);
      const r = await rec(); const want = await p.evaluate(id => { const N = window.__tmEval('CUR_N'), x = window.__tmEval('bdPlayer')(N, id, {}); const ev = window.__tmEval, p = N.L.players[id], isP = p.pos === 'P', S = N.S, a = S && (isP ? S.ps[id] : S.bs[id]), B = ev('B'), Pp = ev('Pp'); let line = null; try { line = isP ? (a && a[Pp.OUT] ? `${a[Pp.W]}勝${a[Pp.L]}敗${a[Pp.SV] ? a[Pp.SV] + 'S' : ''}　防御率${ev('fmtERA')(ev('eraOf')(a))}　${a[Pp.K]}奪三振` : null) : (a && a[B.PA] ? `打率${ev('fmtAvg')(ev('avgOf')(a))}　${a[B.HR]}本　${a[B.RBI]}打点　OPS${ev('fmtAvg')(ev('obpOf')(a) + ev('slgOf')(a))}` : null); } catch (e) { line = 'ERR ' + e; }
        return { n: x.name, part: x.topPart ? window.__tmEval('BD_PN')[x.topPart.key] : '－', key: x.topPart && x.topPart.key, line }; }, id);
      const tiles = judgeTiles(r), all = tiles.flatMap(t => t.texts), lab = all.find(t => /負担/.test(t.s)), val = tiles.find(t => t.texts.some(q => /負担/.test(q.s)));
      const v = val && val.texts.find(q => q.num);
      const PW = await p.evaluate(() => window.__tmEval('PT').W); const hd = uniq(r.h || []).filter(t => /打率|防御率|登板|出場/.test(t.s)); const h0 = hd[0] || null;
      const hdr = h0 ? { s: h0.s, size: h0.size, right: +(h0.x + h0.w).toFixed(1), limit: PW - 32, fits: h0.x + h0.w <= PW - 32 + 0.5 && !/…$/.test(h0.s), full: want.line } : null;
      cards.push({ hdr, hdrOk: !!(hdr && hdr.fits && hdr.s === want.line), id, n: want.n, tiles: tiles.length, part: want.part, lab: lab && lab.s, labFits: !!(lab && lab.fits && !lab.cut), val: v && v.s, valRight: v && v.right, limit: v && v.limit, valFits: !!(v && v.fits && !v.cut && v.s === want.part), allFit: all.every(t => t.fits) });
      if (!hm && want.key === 'hm') { hm = id; await p.screenshot({ path: path.join(shotDir, `${tag}_${W}_hamstring.png`) }); }
    }
    if (!hm) { await openCard(ids[0], 8, 0); await p.waitForTimeout(400); await p.screenshot({ path: path.join(shotDir, `${tag}_${W}_card.png`) }); }
    // 部位の名前すべて（21）を、この画面の幅のタイルで描いてみる（ゲームのタイルを描く処理そのもの）
    const tileW = (() => { for (const c of cards) if (c.tiles >= 4) return c; return null; })();
    let synth = null;
    if (tileW) {
      const r0 = await (async () => { await openCard(tileW.id, 8, 0); await p.waitForTimeout(140); return rec(); })();
      const P = uniq(r0.p).sort((a, b) => a.y - b.y || a.x - b.x), w = P.length >= 2 ? (P[1].x + P[1].w) - P[0].x : null;
      synth = await p.evaluate(([w, lab]) => { const ev = window.__tmEval, RB = ev('RB'), PN = ev('BD_PN'), c = document.createElement('canvas').getContext('2d'); const names = Object.values(PN).concat(['登板なし', '中12日', '100', '絶好調']);
        window.__REC = { t: [], p: [], h: [] }; RB.tiles(c, { t: 'tiles', cols: 2, h: 74, vsize: 18, items: names.map(v => ({ lab, val: v, sub: '急性60・高い' })) }, 0, 0, w); const r = window.__REC; window.__REC = null; return { w, names, r }; }, [w, (cards.find(c => c.lab) || {}).lab || '負担の大きい部位']);
      synth.res = judgeTiles(synth.r); delete synth.r;
    }
    const hc = cards.filter(c => c.hdr && c.hdr.full); res[W] = { hdrN: hc.length, hdrOk: hc.filter(c => c.hdrOk).length, hdrCut: hc.filter(c => !c.hdrOk).slice(0, 3).map(c => ({ n: c.n, hdr: c.hdr })), hdrSizes: [...new Set(hc.map(c => c.hdr.size))], portrait: pt, errs: errs.slice(e0, e0 + 3), nCards: cards.length, withTiles: cards.filter(c => c.tiles >= 4).length, labOk: cards.filter(c => c.labFits).length, valOk: cards.filter(c => c.valFits).length, allOk: cards.filter(c => c.allFit).length, parts: [...new Set(cards.map(c => c.part))], bad: cards.filter(c => !(c.labFits && c.valFits && c.allFit)).slice(0, 4), hm: cards.find(c => c.id === hm) || null,
      synth: synth && { w: synth.w, n: synth.res.length, fit: synth.res.filter(t => t.texts.every(q => q.fits && !q.cut)).length, sizes: synth.res.map(t => { const v = t.texts.find(q => q.num); return v ? [v.s, v.size] : null; }), bad: synth.res.filter(t => !t.texts.every(q => q.fits && !q.cut)).slice(0, 3) } };
  }
  await b.close().catch(() => { });
  return res;
}
// ---------------- ダブルヘッダー：「次の試合へ」を押していく ----------------
const PRESS = async (p, max, stopAt) => p.evaluate(async ([max, stopAt]) => {
  const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], gDate = ev('gDate'); const D = window.__DH || (window.__DH = { log: [], i: 0 });
  sc.say = () => { }; let stop = null; const asked = D.asked || (D.asked = []);
  // 押したときに出る確認のまど（info・pick）は、待たずにすぐ閉じる（既定の選択）。出た題は記録する（初回はこれがなく、まどを待って止まった）
  sc.info = function (t) { asked.push(['info', D.i, String(t).slice(0, 40)]); return Promise.resolve(0); };
  sc.pick = function (t, items, o) { asked.push(['pick', D.i, String(t).slice(0, 40)]); return Promise.resolve(o && o.idx != null ? o.idx : 0); };
  try {
  for (let k = 0; k < max; k++) {
    if (k % 10 === 0) console.log('DHPROG ' + JSON.stringify({ i: D.i, day: G.state.day, done: G.state.npb.S ? G.state.npb.S.done : null }));
    // 開幕の日の「待ち」（N.mgr.hold）は消さない：ゲームの「次の日へ」の処理（修正・O50）がそのまま扱う（初回の試験はこれを消していて、最初の1回で4/1・4/2の2試合になった）
    const N = G.state.npb; sc.modal = null; sc.queue.length = 0; G.morningNotes = [];
    const S = N.S; if (S && S.done >= S.N) break;
    const tid = N.mgr.team, rainMy = S2 => S2 && S2.p5 ? (S2.p5.rain || []).filter(x => x.y === S2.y && (x.h === tid || x.a === tid)).length : 0;
    const L0 = S ? S.log.filter(e => e.k === 'R').length : 0, y0 = S ? S.y : null, fab = ev('kmFabText')(G, N), rain0 = rainMy(S), hold = !!(N.mgr && N.mgr.hold);
    let free = null; try { const fx = S ? ev('dhMyFreeDue')(N, S) : null; free = fx ? `${fx.D.m}/${fx.D.d}` : false; } catch (e) { free = null; }
    const day0 = G.state.day;
    await ev('soloNext')(sc, G, N, 1, false);
    const S1 = N.S, got = S1.log.filter(e => e.k === 'R').slice(S1.y === y0 ? L0 : 0);
    const q = sc.queue.filter(x => x && /の試合$/.test(String(x.title || ''))).map(x => ({ title: x.title, rep: [].concat(x.text || [])[0] === ev('KM_REP') }));
    const rep = N.mgr.rep; const rg = rep && rep.day === G.state.day ? rep.games.map(e => gDate(e)) : null;
    const rec = { i: D.i++, day0, day1: G.state.day, hold, fab: fab ? fab.s : null, fabT: fab ? fab.t : null, rain: rainMy(N.S) - (N.S.y === y0 ? rain0 : 0), free, n: got.length, d: got.map(e => gDate(e)), mk: got.map(e => e.rd ? 1 : 0), q, morning: (G.morningNotes || []).filter(t => /の試合】/.test(String(t))).map(t => String(t).split('\n')[0]) };
    D.log.push(rec);
    if (stopAt === 'free' && free) { stop = rec; break; }
    if (stopAt === 'multi' && got.length >= 2 && got.some(e => e.rd)) { stop = rec; break; }
  }
  } finally { delete sc.info; delete sc.pick; }
  const N = G.state.npb; return { stop, done: N.S ? N.S.done : null, N: N.S ? N.S.N : null, n: D.log.length, asked: asked.slice(0, 30), nAsked: asked.length };
}, [max, stopAt]);
// 結果の画面（縦長の画面の「昨日の試合」のまど）を開いて、試合のカードに「ダブルヘッダー」の印がつくかを記録・写真
async function openReport(p, shot) {
  await p.evaluate(() => { const ev = window.__tmEval; window.__CARDS = []; if (!window.__CHOOK) { window.__CHOOK = 1; ev(`(function(){ const _k = kmGameCard; kmGameCard = function (c, N, e, x, y, w, o) { try { if (window.__CARDS && o && o.more) window.__CARDS.push({ d: gDate(e), r: e.r, dh: !!(o && o.dh), mk: e.rd ? 1 : 0 }); } catch (er) { } return _k.apply(this, arguments); }; })()`); } });
  const info = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, rep = N.mgr.rep; if (!rep) return null; const ds = rep.games.map(e => ev('gDate')(e)); const title = ds.length > 1 && ds[0] !== ds[ds.length - 1] ? `${ds[0]}〜${ds[ds.length - 1]}の試合` : `${ds[0]}の試合`; window.__INFO = sc.info(title, [ev('KM_REP'), ...rep.games.map(e => ev('kmGameLine')(N, e))]); return { title, n: rep.games.length }; });
  await p.waitForTimeout(900); await p.screenshot({ path: shot });
  const cards = await p.evaluate(() => { const a = uniq0(window.__CARDS || []); window.__CARDS = null; const G = window.__game, sc = G.stack[G.stack.length - 1]; try { sc.endModal(0); } catch (e) { sc.modal = null; } return a; function uniq0(a) { const m = new Map(); for (const v of a) m.set(JSON.stringify(v), v); return [...m.values()]; } });
  await p.waitForTimeout(200);
  return { ...info, cards };
}
async function dhRun(file, tag, team, seed, stopAt) {
  const { b, p, errs } = await boot(file, { seed }); p.on('console', m => { const t = m.text(); if (t.startsWith('DHPROG')) console.log(tag + ' ' + t); });
  await hideTitle(p); await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team }); await p.waitForTimeout(5000);
  const st0 = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, N = G.state.npb; N.mgr.liveOff = true; return { dblh: ev('dblVal')(N), live: ev('kmLiveOn')(N), portrait: !!ev('ptWantN')(N) }; });
  const a = await PRESS(p, 200, stopAt); let report = null, after = null;
  if (a.stop) { report = await openReport(p, path.join(shotDir, `${tag}_report.png`)); after = await PRESS(p, 3, null); }
  const rest = await PRESS(p, 400, null);
  const log = await p.evaluate(() => window.__DH.log);
  const fin = await p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, S = N.S, L = S.log.filter(e => e.k === 'R'), dd = L.map(e => ev('tmDayOf')(S, 'R', e.r, null)), gd = L.map(e => ev('gDate')(e)); let chrono = true; const key = s => { const [m, d] = s.split('/').map(Number); return m * 40 + d; }; for (let i = 1; i < gd.length; i++) if (key(gd[i]) < key(gd[i - 1])) chrono = false; let fq = null; try { fq = (S.p5.fdq || []).length; } catch (e) { } let sch = null; try { const SL = ev('scList')(N, S, N.mgr.team), k = g => g.D.m * 100 + g.D.d; let c2 = true; for (let i = 1; i < SL.length; i++) if (k(SL[i]) < k(SL[i - 1])) c2 = false; const R2 = SL.filter(g => g.e && g.e.rd); sch = { n: SL.length, played: SL.filter(g => g.e).length, chrono: c2, pend: SL.filter(g => g.fq).length, ppd: SL.filter(g => g.ppd).length, mk: R2.length, mkDateOk: R2.every(g => `${g.D.m}/${g.D.d}` === g.e.rd), mkEx: R2.slice(0, 6).map(g => `${g.D.m}/${g.D.d}:${g.e.rd}`) }; } catch (e) { sch = { err: String(e) }; } return { games: L.length, N: S.N, done: S.done, chrono, dres: (S.p5 && S.p5.dres || []).length, fdq: fq, sch }; });
  const e = errs.slice(0, 3); await b.close().catch(() => { });
  return { st0, stop: a.stop, report, after: after, log, fin, errs: e, askedN: rest.nAsked, asked: rest.asked };
}
// 試合采配がオンのとき：予備日の振替試合を試合采配で行う（采配はすべて「おまかせ」で最後まで）
async function liveRun(file, team, seed) {
  const { b, p, errs } = await boot(file, { seed }); p.on('console', m => { const t = m.text(); if (t.startsWith('DHPROG')) console.log(t); });
  await hideTitle(p); await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team }); await p.waitForTimeout(5000);
  const r = await p.evaluate(async () => {
    const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, gDate = ev('gDate'); N.mgr.liveOff = true; sc.say = () => { };
    // 振替試合の直前まで「試合采配しない」で進める（確認のまどは待たずに既定で閉じる）
    sc.info = function () { return Promise.resolve(0); }; const pickD = function (t, items, o) { return Promise.resolve(o && o.idx != null ? o.idx : 0); }; sc.pick = pickD;
    let k = 0; for (; k < 220; k++) { if (k % 10 === 0) console.log('DHPROG live ' + k + ' ' + (N.S ? N.S.done : null)); sc.modal = null; sc.queue.length = 0; G.morningNotes = []; const S = N.S; if (S && S.done >= S.N) break; if (S && ev('dhMyFreeDue')(N, S)) break; await ev('soloNext')(sc, G, N, 1, false); }
    const S = N.S; if (!S || !ev('dhMyFreeDue')(N, S)) return { found: false, k };
    N.mgr.liveOff = false; const want = [ev('dhMyFreeDue')(N, S)].map(x => ({ o: x.h === N.mgr.team ? x.a : x.h, date: `${x.D.m}/${x.D.d}`, r0: x.r0 }));
    const fab = ev('kmFabText')(G, N), pend = ev('kmPending')(G, N), has = ev('S_hasMyGame')(N), L0 = S.log.filter(e => e.k === 'R').length, day0 = G.state.day;
    const pick0 = pickD; let boards = 0; sc.pick = async (t, ...rest) => { if (t === '試合前の作戦ボード') { boards++; const V = window.__lv; if (V && V.plan) V.plan.lim = 100; return 4; } return pick0.call(sc, t, ...rest); };
    window.__lv = null; const prom = ev('soloNext')(sc, G, N, 1, false);
    for (let i = 0; i < 4000 && !window.__lv; i++) await new Promise(r => setTimeout(r, 0));
    const V = window.__lv; if (!V) { sc.pick = pick0; return { found: true, live: false, fab, pend, has }; }
    for (let i = 0; i < 4000 && V.pre; i++) await new Promise(r => setTimeout(r, 0));
    const vDate = (() => { try { return V.date || V.md || null; } catch (e) { return null; } })();
    V.auto.bat = true; V.auto.pit = true; const lvCmdFor = ev('lvCmdFor');
    for (let g = 0; g < 20000 && !V.done; g++) V.pump(lvCmdFor(V, V.cur));
    const vDone = !!V.done; ev('lvFinish')(V); await prom; const ok = vDone; sc.pick = pick0;
    const S1 = N.S, got = S1.log.filter(e => e.k === 'R').slice(L0);
    const out = { found: true, live: true, ok, want, fab: fab && fab.s, pend, has, boards, n: got.length, games: got.map(e => ({ d: gDate(e), o: e.o, mk: e.rd ? 1 : 0, r: e.r })), day0, day1: G.state.day, fdqLeft: (S1.p5.fdq || []).filter(x => x.h === N.mgr.team || x.a === N.mgr.team).length, vDate };
    // 次の1回（試合采配）：ふつうの試合が1試合
    const L1 = S1.log.filter(e => e.k === 'R').length, fab2 = ev('kmFabText')(G, N); window.__lv = null; const prom2 = ev('soloNext')(sc, G, N, 1, false); sc.pick = async (t, ...rest) => { if (t === '試合前の作戦ボード') return 4; return pick0.call(sc, t, ...rest); };
    for (let i = 0; i < 4000 && !window.__lv; i++) await new Promise(r => setTimeout(r, 0));
    const V2 = window.__lv; let v2Done = false; if (V2) { for (let i = 0; i < 4000 && V2.pre; i++) await new Promise(r => setTimeout(r, 0)); V2.auto.bat = true; V2.auto.pit = true; for (let g = 0; g < 20000 && !V2.done; g++) V2.pump(lvCmdFor(V2, V2.cur)); v2Done = !!V2.done; ev('lvFinish')(V2); }
    await prom2; sc.pick = pick0; const got2 = N.S.log.filter(e => e.k === 'R').slice(L1);
    out.next = { dbg: { lg: N.S.log.slice(L1).map(e => ({k:e.k,d:gDate(e),o:e.o,rd:e.rd,h:e.h,a:e.a})).slice(0,12), day: G.state.day, fab2: fab2, V2: !!V2, pendNow: ev("kmPending")(G, N), has2: ev("S_hasMyGame")(N) }, live: !!V2 && v2Done, fab: fab2 && fab2.s, n: got2.length, d: got2.map(e => gDate(e)), mk: got2.map(e => e.rd ? 1 : 0) };
    return out;
  });
  const e = errs.slice(0, 3); await b.close().catch(() => { });
  return { ...r, errs: e };
}
(async () => {
  const OUT = {}; const ONLY = process.env.ONLY || 'tile,dh,live';
  // ===== (1) 体調のタイル =====
  if (ONLY.includes('tile')) { const tn = await tileRun(fNew, 'new'), to = await tileRun(fOld, 'old'); OUT.tile = { new: tn, old: to };
  for (const W of [390, 360]) {
    const a = tn[W], o = to[W];
    T(`DBUI-T${W}`, `縦長の画面（幅${W}）：選手カードの「体調」のページで、4つのタイルの見出しと値がすべて枠の中におさまる。「負担の大きい部位」は見出しが切れず、部位の名前（ハムストリングなど）がそのまま全部出る（前の版は見出しが「いちばん負担の大き…」と切れていた）。カードの上の今季の成績の1行（打率・本塁打・打点・OPS／勝敗・防御率・奪三振）も切れずに全部出る（前の版は「OPS.7…」と切れていた）（表示のエラーなし）`,
      a.portrait && !a.errs.length && a.withTiles === a.nCards && a.nCards >= 25 && a.labOk === a.nCards && a.valOk === a.nCards && a.allOk === a.nCards && a.synth && a.synth.fit === a.synth.n && a.hdrN >= 15 && a.hdrOk === a.hdrN,
      { new: { hdr: { n: a.hdrN, ok: a.hdrOk, sizes: a.hdrSizes, cut: a.hdrCut }, cards: a.nCards, labOk: a.labOk, valOk: a.valOk, allOk: a.allOk, parts: a.parts, hm: a.hm, synth: a.synth && { w: a.synth.w, fit: a.synth.fit, n: a.synth.n, sizes: a.synth.sizes }, bad: a.bad, errs: a.errs }, old: { hdr: { n: o.hdrN, ok: o.hdrOk, cut: o.hdrCut.slice(0, 2) }, cards: o.nCards, labOk: o.labOk, valOk: o.valOk, allOk: o.allOk, lab: (o.bad[0] || {}).lab, synthFit: o.synth && `${o.synth.fit}/${o.synth.n}`, bad: o.bad.slice(0, 2) } });
  }
  }
  // ===== (2) ダブルヘッダーがオフ：「次の試合へ」を押していく =====
  if (ONLY.includes('dh')) { const dn = await dhRun(fNew, 'new_dh', 'C', 7, 'free'), dold = await dhRun(fOld, 'old_dh', 'C', 7, 'multi'); OUT.dh = { new: dn, old: dold };
  const summ = L => ({ presses: L.length, gamePresses: L.filter(x => x.fab).length, multi: L.filter(x => x.n >= 2).map(x => ({ i: x.i, fab: x.fab, d: x.d, mk: x.mk, q: x.q.map(q => q.title) })), zero: L.filter(x => x.fab && x.n === 0).map(x => ({ i: x.i, fab: x.fab, rain: x.rain, day0: x.day0 })), free: L.filter(x => x.free).map(x => ({ i: x.i, fabT: x.fabT, fab: x.fab, freeDate: x.free, n: x.n, d: x.d, mk: x.mk, q: x.q.map(q => q.title) })), first: L[0] && { hold: L[0].hold, fab: L[0].fab, n: L[0].n, d: L[0].d, q: L[0].q.map(q => q.title) } });
  const sn = summ(dn.log), so = summ(dold.log);
  // ボタンの文字は後の版で「試合を1つ行う」になったので、日付はボタンでなく、押す前の予備日の振替の日付と比べる（初回の試験はボタンの日付と比べて不合格になった）
  const zeroRain = L => L.filter(x => x.fab && x.n === 0).every(x => x.rain >= 1);
  T('DBUI-01', 'ダブルヘッダーがオフ（既定）・試合采配しない・縦長の画面：「次の試合へ」を1回押すと1試合だけ（開幕の最初の1回もふくむ）。予備日の振替試合も1回で1試合で、日付は予備日、結果のまどの題は「m/dの試合」（日付が逆の「9/9〜9/8の試合」が出ない）。試合が0の回は自分の試合が雨で流れた回だけ。シーズンの140試合は日付の順。シーズンの終わりの試合日程の画面（scList）も日付の順で、140試合すべてに結果があり、予備日の振替は予備日の日付（O56j。前の版は振替のある日に1回で2試合・日付が逆）',
    dn.st0.dblh === 'off' && !dn.st0.live && dn.st0.portrait && dn.stop && dn.stop.n === 1 && dn.stop.mk[0] === 1 && sn.multi.length === 0 && sn.free.length >= 1 && sn.free.every(x => x.n === 1 && x.d[0] === x.freeDate && x.mk[0] === 1 && x.q.length === 1 && !/〜/.test(x.q[0])) && zeroRain(dn.log) && dn.fin.chrono && dn.fin.games === dn.fin.N && dn.fin.sch && dn.fin.sch.chrono && dn.fin.sch.played === dn.fin.N && dn.fin.sch.pend === 0 && dn.fin.sch.mk >= 1 && dn.fin.sch.mkDateOk && !dn.errs.length && so.multi.length >= 1,
    { new: { st0: dn.st0, presses: sn.presses, first: sn.first, free: sn.free, multi: sn.multi, zero: sn.zero, zeroAllRain: zeroRain(dn.log), fin: dn.fin, askedN: dn.askedN, asked: dn.asked, errs: dn.errs }, old: { presses: so.presses, first: so.first, multi: so.multi.slice(0, 8), nMulti: so.multi.length, zero: so.zero.slice(0, 5), zeroAllRain: zeroRain(dold.log), fin: dold.fin } });
  T('DBUI-02', '結果のまど（縦長の画面の「昨日の試合」）：予備日の振替試合は1試合のカードで「ダブルヘッダー」の印がつかない（前の版は2試合とも「ダブルヘッダー」の印）',
    dn.report && dn.report.n === 1 && dn.report.cards.length === 1 && dn.report.cards.every(c => !c.dh) && dn.report.cards[0].mk === 1 && !/〜/.test(dn.report.title) && dold.report && dold.report.cards.length === 2 && dold.report.cards.every(c => c.dh) && /〜/.test(dold.report.title),
    { new: dn.report, old: dold.report, shots: ['new_dh_report.png', 'old_dh_report.png'], newAfter: dn.after && dn.after.n });
  }
  // ===== (3) 試合采配がオン：振替試合を試合采配で =====
  if (ONLY.includes('live')) { const lv = await liveRun(fNew, 'C', 7); OUT.live = lv;
  T('DBUI-03', '試合采配がオン：予備日の振替試合は「次の試合へ」1回で、試合采配の1試合として行う（日付は予備日・振替の印）。そのあと進む試合はなく、次の1回はふつうの試合を試合采配で1試合',
    lv.found && lv.live && lv.ok && lv.n === 1 && lv.games[0].mk === 1 && lv.want && lv.games[0].d === lv.want[0].date && lv.fdqLeft === 0 && lv.next && lv.next.live && lv.next.n === 1 && lv.next.mk[0] === 0 && !lv.errs.length,
    lv); }
  fs.writeFileSync(outF, JSON.stringify({ results: R, data: OUT }, null, 1));
  console.log(`${R.filter(r => r.ok).length}/${R.length} PASS`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
