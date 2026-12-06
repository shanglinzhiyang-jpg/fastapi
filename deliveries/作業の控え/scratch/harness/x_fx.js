const fs = require('fs'); const { chromium } = require('playwright'); const { boot } = require('./lib');
const [html, save, outDir] = process.argv.slice(2);
(async () => { const B = await boot(html, { seed: 57 }); await B.p.setViewportSize({ width: 412, height: 900 });
  const j = JSON.stringify((r => r.state || r)(JSON.parse(fs.readFileSync(save, 'utf8'))));
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300);
  await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game; ev('finalCenter')(G.stack[G.stack.length - 1], ev('CUR_N')); await new Promise(r => setTimeout(r, 700)); });
  await B.p.screenshot({ path: outDir + '/home.png' });
  const card = await B.p.evaluate(() => { const b = document.querySelector('#npb-ai-strategy .aicards button'); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: b.textContent.slice(0, 10), icon: !!b.querySelector('svg image') }; });
  await B.p.mouse.move(card.x, card.y); await B.p.mouse.down(); await B.p.waitForTimeout(60); await B.p.screenshot({ path: outDir + '/f1_press.png' });
  const r1 = await B.p.evaluate(() => ({ ripple: document.querySelectorAll('.aiui-ripple').length, press: document.querySelectorAll('#npb-ai-strategy .aiui-press').length }));
  await B.p.mouse.up(); await B.p.waitForTimeout(90); await B.p.screenshot({ path: outDir + '/f2_enter.png' });
  const r2 = await B.p.evaluate(() => ({ page: document.querySelector('#npb-ai-strategy').dataset.page, title: document.querySelector('#npb-ai-strategy h1').textContent, enter: document.querySelector('#npb-ai-strategy main').className }));
  await B.p.waitForTimeout(400); await B.p.screenshot({ path: outDir + '/f3_page.png' });
  await B.p.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click()); await B.p.waitForTimeout(120);
  const r3 = await B.p.evaluate(() => ({ page: document.querySelector('#npb-ai-strategy').dataset.page, cls: document.querySelector('#npb-ai-strategy main').className }));
  await B.p.screenshot({ path: outDir + '/f4_back.png' }); await B.p.waitForTimeout(700);
  // 動きを減らす設定
  await B.p.emulateMedia({ reducedMotion: 'reduce' }); const r4 = await B.p.evaluate(async () => { const b = document.querySelector('#npb-ai-strategy .aicards button'); const rc = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: rc.x + 5, clientY: rc.y + 5 })); return { ripple: document.querySelectorAll('.aiui-ripple').length }; });
  console.log(JSON.stringify({ card, r1, r2, r3, reduced: r4, errs: B.errs.slice(0, 3) })); await B.b.close(); process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
