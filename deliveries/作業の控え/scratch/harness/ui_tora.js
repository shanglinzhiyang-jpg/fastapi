// 虎の意地・お笑い球団の設定画面（台本）と縦画面の撮影。node ui_tora.js <html> <outDir>
const { boot, newMgrGame } = require('./lib'); const fs = require('fs');
(async () => { const [file, dir] = process.argv.slice(2); const out = {};
  for (const yr of [1987, 2004]) { const B = await boot(file, { seed: 5 }); await B.p.setViewportSize({ width: 390, height: 844 });
    const L = {}; for (const t of ['G','T','D','YB','C','S','H','L','F','M','Bu','BW']) L[t] = yr; await newMgrGame(B.p, { team: 'T', league: L });
    out[yr] = await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'); const log = []; const run = async picks => { let i = 0; const sc = { async pick(t, o, opt) { log.push([t, o.length, o[11] ? `${o[11].label}：${o[11].right}` : '', o[12] ? `${o[12].label}：${o[12].right}` : '', (opt && opt.note || '').slice(0, 80)]); return picks[i++]; }, say(s) { log.push(['say', s]); }, async info() { } }; await ev('npbStadiumMenu')(sc, window.__game, N); };
      const r0 = [ev('toraLabel')(N), ev('owaLabel')(N), ev('toraOn')(N), ev('owaOn')(N)];
      await run([11, 1, 12, 1, -1]); const r1 = [ev('toraLabel')(N), ev('owaLabel')(N), ev('npbCfg')(N).tora, ev('npbCfg')(N).owarai, ev('toraOn')(N), ev('owaOn')(N)];
      await run([11, 0, 12, 0, -1]); const r2 = [ev('toraOn')(N), ev('owaOn')(N)];
      return { initial: r0, afterOff: r1, afterOn: r2, log: log.slice(0, 8) }; });
    if (yr === 1987 && dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('npbStadiumMenu')(sc, G, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/tora_menu.png` });
      await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('toraMenu')(sc, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/tora_pick.png` });
      await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('owaMenu')(sc, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/owa_pick.png` }); }
    out[yr].errs = B.errs.slice(0, 3); await B.b.close().catch(() => { }); }
  console.log(JSON.stringify(out, null, 1).slice(0, 3000)); process.exit(0); })();
