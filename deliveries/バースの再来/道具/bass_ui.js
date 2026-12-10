// 画面の試験：node bass_ui.js <html> <state.json> <out dir>
// 球場・リーグ設定 →「チーム特性：阪神のバースの再来」→ なし → もう一度開いて あり。390幅と320幅。
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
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
    const r = { steps: [] };
    const snap = async (name) => { await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${name}_${w}.png` }); return p.evaluate(() => { const m = window.__game.stack.at(-1).modal; return m ? { title: m.title, items: (m.items || []).map(i => i.label + (i.right ? '｜' + i.right : '')), note: m.note || (m.o && m.o.note) || null } : null; }); };
    const pick = async (i) => p.evaluate(async i => { const m = window.__game.stack.at(-1).modal; m.res(i); await new Promise(z => setTimeout(z, 400)); }, i);
    const open = () => p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); sc.modal = null; window.__smP = ev('npbStadiumMenu')(sc, G, N); return 1; });
    const cfg = () => p.evaluate(() => { const N = window.__tmEval('CUR_N'); return { on: window.__bass.on(N), eligible: window.__bass.eligible(), cfg: N.cfg && N.cfg.bass ? N.cfg.bass.on : null }; });
    r.before = await cfg();
    await open(); const m1 = await snap('1_settings'); r.steps.push(m1);
    const k = m1.items.findIndex(s => s.startsWith('チーム特性：阪神のバースの再来')); r.rowIndex = k;
    await pick(k); r.steps.push(await snap('2_bass')); await pick(1); await p.waitForTimeout(600); r.afterOff = await cfg(); r.steps.push(await snap('3_after_off'));
    // 設定の画面が続いていれば同じ行をもう一度
    let m = await p.evaluate(() => { const m = window.__game.stack.at(-1).modal; return m ? { title: m.title, items: (m.items || []).map(i => i.label + (i.right ? '｜' + i.right : '')) } : null; });
    if (!m || m.title !== '球場・リーグ設定') { if (m) await pick(0); await p.waitForTimeout(500); await open(); m = await snap('4_settings2'); } else r.steps.push(m);
    r.rowOff = m && m.items.find(s => s.startsWith('チーム特性：'));
    const k2 = m.items.findIndex(s => s.startsWith('チーム特性：阪神のバースの再来')); await pick(k2); r.steps.push(await snap('5_bass2')); await pick(0); await p.waitForTimeout(600); r.afterOn = await cfg();
    res[w] = { ...r, errs: errs.slice(0, 8) }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 6000)); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
