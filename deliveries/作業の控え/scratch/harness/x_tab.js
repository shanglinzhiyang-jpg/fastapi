const { boot } = require('./lib'); const fs = require('fs');
const [html, save, dir] = process.argv.slice(2); const st = (j => JSON.stringify(j.state || j))(JSON.parse(fs.readFileSync(save, 'utf8')));
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, st); await B.p.waitForTimeout(1500);
  const shot = async n => { await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/${n}.png` }); };
  // 選手カード
  const id = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, S = N.S; const id = Object.keys(S.farm).find(id => N.L.players[id] && N.L.players[id].pos !== 'P' && (S.farm[id].b || []).length >= 17 && S.farm[id].b[1] > 150); ev('ptOpenCard')(sc, N, id)(); return id; });
  await B.p.waitForTimeout(800); await B.p.mouse.move(195, 600); await B.p.mouse.wheel(0, 60); await shot('card_closed');
  // 本当にタップ：タブのカードの位置を押す
  const tapped = await B.p.evaluate(async (id) => { const ev = window.__tmEval, PT = ev('PT'), N = window.__game.state.npb, S = N.S; const before = (ev('rkSummary')(N, S, id)).length; const hs = (PT.hits || []).filter(h => h.w > 300 && h.h >= 40 && h.h < 100 && h.y > 300).sort((a, b) => a.y - b.y); for (const h of hs) { h.fn(); await new Promise(r => setTimeout(r, 100)); const now = ev('rkSummary')(N, S, id).length; if (now > before) return { ok: true, y: h.y, before, now }; h.fn(); } return { ok: false, n: hs.length }; }, id);
  await shot('card_open');
  // 表彰の二軍タイトル
  await B.p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, A = N.H[N.H.length - 1]; sc.modal = null; sc.rich('表彰（ファーム・二軍タイトル）', () => { const bl = ev('awBlocks')(sc, N, N.S, A), i = bl.findIndex(b => b.t === 'sec' && b.title === 'ファーム'); return { blocks: bl.slice(i, i + 2).concat(bl.filter(b => b.t === 'cards' && /二軍タイトル/.test(b.items[0].title)).flatMap(b => { const k = bl.indexOf(b); return bl[k + 1] && bl[k + 1].t === 'tiles' ? [b, bl[k + 1]] : [b]; })) }; }); });
  await shot('aw_closed');
  const t2 = await B.p.evaluate(async () => { const ev = window.__tmEval, PT = ev('PT'); const hs = (PT.hits || []).filter(h => h.w > 300 && h.h >= 40 && h.h < 100 && h.y > 150).sort((a, b) => a.y - b.y); if (!hs[0]) return { ok: false }; hs[0].fn(); return { ok: true, y: hs[0].y, n: hs.length }; });
  await shot('aw_open_east');
  console.log(JSON.stringify({ id, tapped, t2, errs: B.errs.slice(0, 3) })); await B.b.close(); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
