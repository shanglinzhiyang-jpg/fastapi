// I12 画面：node ui.js <html> <state.json> <out dir>
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const res = {};
  for (const [w, hh] of [[390, 844], [320, 640]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: hh }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.setDefaultTimeout(300000);
    await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
    await p.waitForTimeout(3000);
    // ロゴを描いた記録（描画の関数を外から包むだけ）
    await p.evaluate(() => { window.__logo = []; window.__tmEval(`drawKeyLogo = (function(o){ return function(c, key){ const r = o.apply(this, arguments); try { window.__logo.push([key, !!r]); } catch(e){} return r; }; })(drawKeyLogo); 1`); });
    const r = { shots: [], logos: {}, steps: [] };
    const top = () => p.evaluate(() => { const m = window.__game.stack.at(-1).modal; if (!m) return null; const e = m.stack ? m.stack.at(-1) : null; return { kind: m.kind, depth: m.stack ? m.stack.length : 0, title: e && e.title, tab: e && e.st && e.st.tab }; });
    const shot = async (name) => { await p.waitForTimeout(900); const f = `${name}_${w}.png`; await p.screenshot({ path: `${OUT}/${f}` }); r.shots.push(f); const t = await top(); r.steps.push([name, t]); return t; };
    const tabs = () => p.evaluate(() => { const m = window.__game.stack.at(-1).modal, e = m.stack.at(-1); let pg = null; try { pg = e.page(e.st); } catch (er) { return ['ERR ' + er.message]; } return pg && pg.tabs ? pg.tabs.map(t => t.label) : []; });
    const setTab = k => p.evaluate(k => { const m = window.__game.stack.at(-1).modal, e = m.stack.at(-1); e.st.tab = k; e.cache = {}; return 1; }, k);
    const logoReset = () => p.evaluate(() => { window.__logo = []; });
    const logoGet = () => p.evaluate(() => window.__logo.slice());
    // 1) チームマネジメントセンターの「国際大会」（入口の項目から開く）
    r.hub = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); const L = ev('tmHubItems')(sc, G, N); const it = L.find(x => x.lab === '国際大会'); if (!it) return { ok: false }; sc.modal = null; sc.rich(it.lab, it.page, { sub: it.sub }); return { ok: true, sub: it.sub, page: typeof it.page }; });
    await shot('01_hub'); const ht = await tabs(); r.hubTabs = ht;
    for (let k = 1; k < ht.length; k++) { await setTab(k); await shot(`02_hub_tab${k}`); }
    // 2) 大会の画面（WBC・五輪・プレミア12・強化試合）
    const evs = await p.evaluate(() => { const N = window.__tmEval('CUR_N'); const L = (N.IH || []).map((e, i) => ({ i, y: e.y, kind: e.kind, v2: !!e.v2 })).filter(x => x.v2); const kx = ((window.__tmEval('tmLeague')(N).intl || {}).kx || []).map((e, i) => ({ i, y: e.y, kind: 'kyoka', kx: 1 })); return L.concat(kx); });
    r.events = evs;
    for (const e of evs) {
      await p.evaluate(e => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); const E = e.kx ? (ev('tmLeague')(N).intl.kx[e.i]) : N.IH[e.i]; sc.modal = null; window.__logo = []; ev('I3UI').openEvent(sc, N, E); }, e);
      const nm = `03_${e.y}${e.kind}`; await shot(nm); r.logos[nm] = await logoGet();
      const et = await tabs(); r.steps.push([nm + ' tabs', et]);
      for (let k = 1; k < et.length; k++) { await setTab(k); await shot(`${nm}_tab${k}`); }
      await setTab(0); await p.waitForTimeout(300);
      const op = await p.evaluate(() => { const m = window.__game.stack.at(-1).modal, en = m.stack.at(-1); const pg = en.page(en.st); const bl = pg.tabs[0].blocks.find(x => x.t === 'i3Games'); if (!bl || !bl.items.length) return false; bl.items[bl.items.length - 1].on(); return true; });
      if (op) await shot(`${nm}_game`);
    }
    // 3) 代表の編成（2013年WBC：代表監督を受けたあと）
    await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); window.__intl2.accept('2013:wbc', true); sc.modal = null; sc.rich('国際大会', () => ev('I3UI').hubPage(sc, N)); });
    await setTab(0); await shot('04_mgr_after_accept'); await setTab(1); await shot('05_sel_mine');
    res[w] = { ...r, errs: errs.slice(0, 10), nerr: errs.length }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { nerr: v.nerr, hub: v.hub, hubTabs: v.hubTabs, events: v.events.length, logos: Object.fromEntries(Object.entries(v.logos).map(([a, b]) => [a, b.filter(x => x[1]).map(x => x[0]).filter((x, i, A) => A.indexOf(x) === i)])) }])))); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
