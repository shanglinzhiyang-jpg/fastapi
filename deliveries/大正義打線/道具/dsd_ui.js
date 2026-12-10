// 大正義打線の設定画面の写真：node dsd_ui.js <html> <state.json> <out dir>
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const res = {};
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.setDefaultTimeout(180000);
    await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
    await p.waitForTimeout(3000);
    const r = {};
    r.open = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); sc.modal = null; window.__dsdP = ev('npbStadiumMenu')(sc, G, N); const m = sc.modal; if (!m) return 'nomodal'; m.idx = m.items.length - 1; return { title: m.title, n: m.items.length, last: m.items.at(-1) }; });
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/menu_${w}.png` });
    r.sub = await p.evaluate(async () => { const sc = window.__game.stack.at(-1); const m = sc.modal; m.res(m.items.length - 1); await new Promise(z => setTimeout(z, 300)); const m2 = sc.modal; return m2 ? { title: m2.title, items: m2.items.map(i => i.label + '|' + (i.right || '')), note: m2.note } : 'nomodal'; });
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/sub_${w}.png` });
    r.off = await p.evaluate(async () => { const ev = window.__tmEval, sc = window.__game.stack.at(-1), N = ev('CUR_N'); sc.modal.res(1); await new Promise(z => setTimeout(z, 300)); const m3 = sc.modal; return { cfg: ev('npbCfg')(N).dsd, title: m3 && m3.title, last: m3 && m3.items.at(-1) }; });
    await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/menu_off_${w}.png` });
    r.back = await p.evaluate(async () => { const ev = window.__tmEval, sc = window.__game.stack.at(-1), N = ev('CUR_N'); const m = sc.modal; m.res(m.items.length - 1); await new Promise(z => setTimeout(z, 300)); sc.modal.res(0); await new Promise(z => setTimeout(z, 300)); const c = ev('npbCfg')(N).dsd; sc.modal.res(-1); await new Promise(z => setTimeout(z, 300)); return { cfg: c, pickOwn: Object.prototype.hasOwnProperty.call(sc, 'pick'), modal: !!sc.modal }; });
    res[w] = { ...r, errs: errs.slice(0, 8) }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 2500)); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
