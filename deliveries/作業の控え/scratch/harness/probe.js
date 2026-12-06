const { chromium } = require('playwright');
const file = require('path').resolve(process.argv[2]), expr = process.argv[3];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 300)));
  await p.addInitScript(() => { window.__TM_TEST = 1; });
  await p.goto('file://' + file, { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1500);
  const r = await p.evaluate(e => { try { return JSON.stringify(window.__tmEval(e)); } catch (x) { return 'ERR ' + x.message; } }, expr);
  console.log(r && r.length > 4000 ? r.slice(0, 4000) + '…' : r); if (errs.length) console.log(errs.join('\n'));
  await b.close();
})();
