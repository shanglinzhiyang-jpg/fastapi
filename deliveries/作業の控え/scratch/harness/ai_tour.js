// AI戦略の画面めぐり（画面写真）。node ai_tour.js <html> <state.json> <shotDir> [saveState.json] [days]
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => {
  const [file, st, dir, saveTo, nd] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
  const B = await boot(file, { seed: 61 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  if (+nd) { for (let i = 0; i < +nd; i++) await days(B.p, 1); }
  if (saveTo) { const s = await B.p.evaluate(() => JSON.stringify(window.__game.state)); fs.writeFileSync(saveTo, s); }
  const info = await B.p.evaluate(() => { const N = window.__tmEval('CUR_N'), d = N.S.ai1035 || {}; return { recent: (d.recent || []).length, rows: (d.recent || []).reduce((s, g) => s + g.rows.length, 0), pitches: d.pitches, games: d.games, stat: Object.keys(d.stat || {}).length, team: N.mgr && N.mgr.team, y: N.S.y }; });
  console.log('DATA', JSON.stringify(info));
  await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 400)); });
  const shot = async (name) => { await B.p.waitForTimeout(250); await B.p.screenshot({ path: `${dir}/${name}.png` }); };
  const full = async (name) => { await B.p.waitForTimeout(250); const h = await B.p.evaluate(() => { const m = document.querySelector('#npb-ai-strategy main'); return m ? m.scrollHeight : 0; }); await B.p.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'); d.style.height = 'auto'; }); await B.p.setViewportSize({ width: 390, height: Math.min(6000, Math.max(844, h + 200)) }); await B.p.waitForTimeout(200); await B.p.screenshot({ path: `${dir}/${name}.png` }); await B.p.setViewportSize({ width: 390, height: 844 }); };
  const clickText = (sel, re) => B.p.evaluate(([sel, re]) => { const d = document.querySelector('#npb-ai-strategy'); const b = [...d.querySelectorAll(sel)].find(x => new RegExp(re).test(x.textContent)); if (b) { b.click(); return true; } return false; }, [sel, re]);
  const back = () => B.p.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click());
  await full('00_home');
  const pages = [['捕手リード', '01_c'], ['打者戦略', '02_b'], ['投手戦略', '03_p'], ['対戦研究', '04_study'], ['配球分析', '05_analysis'], ['配球記録', '06_log'], ['バッテリー', '07_pair'], ['AI育成', '08_train'], ['AI評価', '09_rank'], ['AI設定', '10_settings'], ['被本塁打', '11_hrp']];
  for (const [t, n] of pages) { const ok = await clickText('.aicards button', '^' + t); if (!ok) { console.log('nocard', t); continue; } await full(n);
    if (n === '01_c' || n === '03_p' || n === '02_b') { if (await clickText('td button', '.')) { await full(n + '_player'); await back(); } }
    if (n === '06_log') { if (await clickText('main>button', '日程')) { await full(n + '_game'); if (await clickText('main>button', '打席')) { await full(n + '_pa'); if (await clickText('main>button', '球目')) { await full(n + '_pitch'); await back(); } await back(); } await back(); } }
    await back(); }
  console.log('ERR', JSON.stringify(B.errs.slice(0, 3)));
  process.exit(0);
})();
