// 選手カードの3つの修正（tm_O53_99_zzzrisp.js）のブラウザの確かめ。ゲームのコードは変えない（ホストの newState・start と、ゲームの関数を呼ぶだけ）。
// node b2a5_ui.js <html> <outDir> <out.json> [--days 70] [--base]   --base：直す前の版で同じ確かめをして、直す前に FAIL になることを見る（参考）
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const a = process.argv.slice(2), [html, outDir, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 2 ? a[i + 1] : d; };
const DAYS = +opt('days', 70);
fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), checks: [] }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, ok, v) => { R.checks.push({ id, st: ok ? 'PASS' : 'FAIL', v }); console.log(ok ? 'PASS' : 'FAIL', id, JSON.stringify(v).slice(0, 700)); put(); };
const W = (p, ms) => p.waitForTimeout(ms);
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push((e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await W(p, 1500);
  await p.evaluate(async () => { const S = window.__solo, st = S.newState({ mode: 'mgr', family: '山田', given: '太郎', team: 'G', league: 2004 }); S.start(st, true).catch(e => console.error(e)); const G = window.__game, t0 = performance.now(); while (!(G.stack && G.stack.length) && performance.now() - t0 < 60000) await new Promise(r => setTimeout(r, 50)); });
  await W(p, 2500);
  for (let i = 0; i < 20; i++) { const m = await p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; if (!m) return false; sc.modal = null; try { m.res(0); } catch (e) { } return true; }); if (!m) break; await W(p, 400); }
  // シーズンを進める（二軍の成績・得点圏の打数がたまるまで）
  const done = await p.evaluate(async d => { const G = window.__game, ev = window.__tmEval; for (let i = 0; i < d; i++) { try { await G.soloNextDay(); } catch (e) { return { err: String(e), i }; } const sc = G.ui(); if (sc && sc.modal) { const m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } } } const N = G.state.npb; return { done: N.S.done }; }, DAYS);
  C('進めた', done.done >= 30, done);
  const info = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, N = G.state.npb, S = N.S, B = ev('B'), mv = ev('mv'), rispOf = ev('rispOf'), fmtAvg = ev('fmtAvg'), TEAM = ev('TEAM');
    const bats = Object.keys(S.bs).filter(id => id !== 'ME' && N.L.players[id] && N.L.players[id].pos !== 'P' && mv(S.bs[id], B.RAB) >= 40 && S.farm && S.farm[id] && S.farm[id].b);
    const small = Object.keys(S.bs).filter(id => id !== 'ME' && N.L.players[id] && N.L.players[id].pos !== 'P' && mv(S.bs[id], B.PA) > 30 && mv(S.bs[id], B.RAB) < 10);
    const out = { nQual: bats.length, nSmall: small.length, rows: [] };
    for (const id of bats.slice(0, 40)) { const a = S.bs[id], blk = ev('rkSummary')(N, S, id).find(x => x.t === 'tiles' && x.items.some(i => i.lab === '得点圏打率')), t = blk.items.find(i => i.lab === '得点圏打率');
      const mt = ev('mtPlayerBlocks')(N, S, id), pct = mt.filter(x => x.t === 'pct').flatMap(x => x.items).find(i => i.lab === '得点圏打率');
      out.rows.push({ id, tile: t.val, sub: t.sub, want: fmtAvg(rispOf(a)), cl: fmtAvg(mv(a, B.CLAB) ? mv(a, B.CLH) / mv(a, B.CLAB) : 0), rab: mv(a, B.RAB), mt: pct && [pct.val, pct.sub || pct.rk] }); }
    for (const id of small.slice(0, 5)) { const blk = ev('rkSummary')(N, S, id).find(x => x.t === 'tiles' && x.items.some(i => i.lab === '得点圏打率')); out.rows.push({ id, small: 1, sub: blk.items.find(i => i.lab === '得点圏打率').sub }); }
    out.pick = bats[0]; return out; });
  const q = info.rows.filter(r => !r.small), sm = info.rows.filter(r => r.small);
  C('1 タイルの値が得点圏打率（RAB／RH）', q.length > 0 && q.every(r => r.tile === r.want), { n: q.length, bad: q.filter(r => r.tile !== r.want).slice(0, 3), ex: q.slice(0, 2) });
  C('1b 終盤接戦の打率と取りちがえていない例がある', q.some(r => r.cl !== r.want && r.tile === r.want), { n: q.filter(r => r.cl !== r.want).length });
  C('2 得点圏40打数以上は「規定未満」と書かない（順位が出る）', q.length > 0 && q.every(r => /^(セ|パ)\d+位$/.test(r.sub)), { bad: q.filter(r => !/^(セ|パ)\d+位$/.test(r.sub)).slice(0, 3), n: info.nQual });
  C('2b 得点圏の打数が少ない選手は「規定未満」', sm.length === 0 || sm.every(r => r.sub === '規定未満'), { sm });
  // 3) 指標タブの二軍成績のタップ
  const t3 = await p.evaluate(async id => { const ev = window.__tmEval, G = window.__game, N = G.state.npb, S = N.S; const heads = bl => bl.findIndex(x => x && x.t === 'cards' && x.items && x.items[0] && /二軍成績/.test(x.items[0].title));
    const bl0 = ev('mtPlayerBlocks')(N, S, id), i0 = heads(bl0); if (i0 < 0) return { err: 'no farm head', n: bl0.length };
    const nTiles0 = bl0[i0 + 1] && bl0[i0 + 1].t === 'tiles' && /二軍/.test(JSON.stringify(bl0[i0].items[0].title)) && bl0[i0 + 1].items.length === 18 ? 1 : 0, title0 = bl0[i0].items[0].title;
    bl0[i0].items[0].on(); const bl1 = ev('mtPlayerBlocks')(N, S, id), i1 = heads(bl1), title1 = bl1[i1].items[0].title, tiles1 = bl1[i1 + 1] && bl1[i1 + 1].t === 'tiles' ? bl1[i1 + 1].items.length : 0;
    bl1[i1].items[0].on(); const bl2 = ev('mtPlayerBlocks')(N, S, id), i2 = heads(bl2), title2 = bl2[i2].items[0].title, tiles2 = bl2[i2 + 1] && bl2[i2 + 1].t === 'tiles' && /二軍/.test(bl2[i2].items[0].title) && bl2[i2 + 1].items.length > 6 && bl2[i2 + 1].items[0].lab === '試合' ? 1 : 0;
    return { title0, title1, title2, tiles1, len0: bl0.length, len1: bl1.length, len2: bl2.length }; }, info.pick);
  C('3 指標タブで二軍成績をタップすると開く・もう一度でとじる', !t3.err && t3.title0.startsWith('▶') && t3.title1.startsWith('▼') && t3.len1 > t3.len0 && t3.title2.startsWith('▶') && t3.len2 === t3.len0, t3);
  // 実際のカードの画面（能力・指標）の写真と、画面のタップ。日を進めたあとに出ている放送などの窓をとじてから開く
  for (let i = 0; i < 10; i++) { const m = await p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; if (!m) return null; const k = m.kind || m.title || '?'; sc.modal = null; try { m.res(0); } catch (e) { } return k; }); if (m == null) { await W(p, 500); if (!(await p.evaluate(() => !!(window.__game.ui() || {}).modal))) break; } else await W(p, 500); }
  await p.evaluate(id => { const ev = window.__tmEval, G = window.__game, sc = G.ui(), N = G.state.npb; ev('ptOpenCard')(sc, N, id)(); }, info.pick); await W(p, 1200);
  await p.mouse.move(195, 600); for (let k = 0; k < 2; k++) { await p.mouse.wheel(0, 420); await W(p, 300); } await W(p, 600);
  await p.screenshot({ path: `${outDir}/card_ability_risp.png` });
  await p.evaluate(() => { const sc = window.__game.ui(); if (sc.modal) sc.modal.pg = 7; }); await W(p, 1200);
  await p.mouse.move(195, 600); await p.mouse.wheel(0, 360); await W(p, 800);
  await p.screenshot({ path: `${outDir}/card_metrics_closed.png` });
  // 画面の「二軍成績」のカードの押せる所（ptHit）を探して、そのままタップする
  const tap = await p.evaluate(async () => { const ev = window.__tmEval, PT = ev('PT'); const hs = (PT.hits || []).filter(h => h.w > 300 && h.h > 40 && h.h < 100 && h.y > 160 && h.y < 700); if (!hs.length) return { n: 0 }; hs.sort((a, b) => a.y - b.y); hs[0].fn(); return { n: hs.length, y: Math.round(hs[0].y) }; }); await W(p, 1200);
  await p.screenshot({ path: `${outDir}/card_metrics_after_tap.png` });
  C('3b 画面の二軍成績のカードをタップした（写真で開いたのを見る）', tap.n > 0, tap);
  C('誤り 0', errs.length === 0, errs.slice(0, 3));
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
