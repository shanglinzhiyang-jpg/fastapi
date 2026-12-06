const fs = require('fs'); const { boot } = require('./lib');
const [html, save, png, wA] = process.argv.slice(2); const W = Number(wA || 412);
(async () => { const B = await boot(html, { seed: 57 }); await B.p.setViewportSize({ width: W, height: 900 });
  const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw);
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300);
  const out = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = ev('CUR_N'); ev('finalCenter')(sc, N); const W2 = () => new Promise(r => setTimeout(r, 600)); await W2(); const d = document.querySelector('#npb-ai-strategy');
    const meas = () => { const h = d.querySelector('header h1'), box = h.parentElement; return { title: h.textContent, fs: getComputedStyle(h).fontSize, sw: h.scrollWidth, avail: box.clientWidth, fits: h.scrollWidth <= box.clientWidth }; };
    const res = { top: meas() }; const b = d.querySelector('#apg-spx'); if (!b) return { err: 'no card' }; b.click(); await W2(); res.spx = meas();
    // ほかの画面の見出しも：カードを順に開いて確かめる
    d.querySelector('header>button').click(); await W2(); const ids = [...d.querySelectorAll('main [id^="apg-"]')].map(x => x.id); res.others = [];
    for (const id of ids) { const c = d.querySelector('#' + id); if (!c) continue; c.click(); await W2(); res.others.push({ id, ...meas() }); d.querySelector('header>button').click(); await W2(); }
    b.scrollIntoView && 0; return res; });
  await B.p.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy'); d.querySelector('#apg-spx').click(); await new Promise(r => setTimeout(r, 600)); d.querySelector('main').scrollTop = 0; });
  await B.p.screenshot({ path: png, clip: { x: 0, y: 0, width: W, height: 420 } });
  console.log(JSON.stringify({ top: out.top, spx: out.spx, notFitting: (out.others || []).filter(x => !x.fits).map(x => [x.id, x.title, x.fs]), checked: (out.others || []).length, err: out.err, browserErrors: B.errs.slice(0, 2) })); await B.b.close(); process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
