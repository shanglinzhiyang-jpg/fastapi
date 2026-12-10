// 固定打順の設定画面と、ブラウザで日を進める試験：node lnp_ui.js <html> <state.json> <out dir>
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(z => setTimeout(z, ms));
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const res = {};
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.setDefaultTimeout(300000);
    await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
    await p.waitForTimeout(3000);
    const r = {};
    r.open = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); sc.modal = null; ev('npbStadiumMenu')(sc, G, N); const m = sc.modal; if (!m) return 'nomodal'; m.idx = m.items.findIndex(i => i.label === "チーム特性：固定打順"); return { title: m.title, n: m.items.length, last: m.items.at(-1) }; });
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/menu_${w}.png` });
    r.sub = await p.evaluate(async () => { const sc = window.__game.stack.at(-1); const m = sc.modal; m.res(m.items.findIndex(i => i.label === "チーム特性：固定打順")); await new Promise(z => setTimeout(z, 300)); const m2 = sc.modal; return m2 ? { title: m2.title, items: m2.items.map(i => i.label + '|' + (i.right || '')), note: m2.note } : 'nomodal'; });
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/sub_${w}.png` });
    r.toggle = await p.evaluate(async () => { const ev = window.__tmEval, sc = window.__game.stack.at(-1), N = ev('CUR_N'); sc.modal.res(0); await new Promise(z => setTimeout(z, 300)); const a = ev('npbCfg')(N).lnp.g2004, m = sc.modal, it = m && m.items[0];
      m.res(3); await new Promise(z => setTimeout(z, 300)); const b2 = ev('npbCfg')(N).lnp.g2004; sc.modal.res(4); await new Promise(z => setTimeout(z, 300)); const c = ev('npbCfg')(N).lnp.g2004; const it2 = sc.modal.items[0];
      sc.modal.res(3); await new Promise(z => setTimeout(z, 300)); const d = ev('npbCfg')(N).lnp.g2004; sc.modal.res(-1); await new Promise(z => setTimeout(z, 400));
      return { afterToggle: a, row0: it && it.right, afterAllOn: b2, afterAllOff: c, row0off: it2 && it2.right, final: d, backTo: sc.modal && sc.modal.title }; });
    await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/back_${w}.png` });
    if (w === 390) {
      r.days = await p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1); if (sc.modal) { sc.modal.res(-1); await new Promise(z => setTimeout(z, 300)); }
        const N = ev('CUR_N'), st0 = N.S.st.G.slice(0, 3), L = []; for (let i = 0; i < 6; i++) { try { await G.soloNextDay(); } catch (e) { return { err: e.message }; } const M = ev('CUR_N').S.mgrNote; if (M && M.G) L.push(M.G.md + ':' + M.G.lineup.map(x => { const p = ev('CUR_N').L.players[x[0]]; const k = String(p && p.kkey || ''); return k ? k.slice(k.lastIndexOf('|') + 1) : x[0]; }).join(',') + ' | ' + (M.G.notes || []).join(' / ')); }
        const N2 = ev('CUR_N'); return { st0, st1: N2.S.st.G.slice(0, 3), L, status: window.__lnp.status(N2, 'g2004') }; });
    }
    res[w] = { ...r, errs: errs.slice(0, 8) }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 3000)); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
