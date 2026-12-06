const { chromium } = require('playwright');
const file = process.argv[2];
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=4096'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  p.on('requestfailed', r => errs.push('reqfail: ' + r.url().slice(0, 120)));
  await p.goto('file://' + file, { waitUntil: 'load', timeout: 180000 });
  console.log('loaded in', Date.now() - t0, 'ms');
  await p.waitForTimeout(3000);
  const info = await p.evaluate(() => ({
    simGame: typeof simGame, prepTeam: typeof prepTeam, mgrPrep: typeof mgrPrep, AI1035: typeof AI1035,
    game: typeof window.__game, keys: Object.keys(window).filter(k => k.startsWith('__')).slice(0, 40),
  }));
  console.log(JSON.stringify(info));
  await p.screenshot({ path: file.replace(/[^/]+$/, '') + '../out/boot.png' });
  console.log(errs.slice(0, 30).join('\n'));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
