const { boot } = require('./lib'); const fs = require('fs');
const [html, save, dir] = process.argv.slice(2); const st = (j => JSON.stringify(j.state || j))(JSON.parse(fs.readFileSync(save, 'utf8')));
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, st); await B.p.waitForTimeout(1500);
  await B.p.evaluate(() => { const ev = window.__tmEval, sc = window.__game.stack[window.__game.stack.length - 1]; sc.tab = ev('TABS').findIndex(t => t.id === 'lead'); sc.sub.lead = 2; }); await B.p.waitForTimeout(800);
  await B.p.mouse.move(195, 500); let found = null;
  for (let i = 0; i < 40 && !found; i++) { await B.p.mouse.wheel(0, 400); await B.p.waitForTimeout(250);
    found = await B.p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, A = N.H[N.H.length - 1]; const PT = ev('PT'); return (PT.hits || []).length && window.__ftY ? null : null; }); }
  // タブの位置：二軍タイトルのタブのカードを、文字の描画から探すかわりに、FT_OPEN が変わるヒットを順に押して探す
  const r = await B.p.evaluate(async () => { const ev = window.__tmEval, PT = ev('PT'), N = window.__game.state.npb, S = N.S, A = N.H[N.H.length - 1], sc = window.__game.stack[window.__game.stack.length - 1];
    const cnt = () => ev('awBlocks')(sc, N, S, A).filter(b => b.t === 'tiles').length; const c0 = cnt();
    const hs = (PT.hits || []).filter(h => h.w > 300 && h.h >= 40 && h.h < 100).sort((a, b) => a.y - b.y);
    for (const h of hs) { sc.modal = null; h.fn(); await new Promise(r => setTimeout(r, 120)); if (sc.modal) { sc.modal = null; continue; } if (cnt() > c0) return { ok: true, y: h.y, c0, c1: cnt() }; } return { ok: false, n: hs.length }; });
  await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/aw_page_open.png` }); console.log(JSON.stringify({ r, errs: B.errs.slice(0, 3) })); await B.b.close(); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
