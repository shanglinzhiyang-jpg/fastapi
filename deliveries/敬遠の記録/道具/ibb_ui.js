// 敬遠の表示の写真：node ibb_ui.js <html> <state.json> <player id> <out dir> [dpr]
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, PID, OUT, DPR] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const res = {};
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +(DPR || 1) }); const p = await ctx.newPage(); p.setDefaultTimeout(180000); await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
    await p.waitForTimeout(3000);
    // カードの年度別（4 ページめ）・「選球・走塁」
    const r1 = await p.evaluate(id => { const ev = window.__tmEval, sc = window.__game.stack.at(-1); sc.modal = null; const N = ev('CUR_N'); const pl = N.L.players[id]; sc.card(pl); const m = sc.modal; if (!m) return 'nomodal'; m.pg = 4; m.ys = 0; const V = ev('ptYrvB')(N, pl), vi = V.findIndex(v => v.n === 'その他'); sc.sub = sc.sub || {}; sc.sub.yrv = vi; if (m.sub) m.sub.yrv = vi; ev('PT').scroll['m:card:4'] = 0; return { vi, n: pl.n }; }, PID);
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/year_${w}.png` });
    // 「成績をくわしく見る」（rich）：打撃の内訳
    const r2 = await p.evaluate(id => { const ev = window.__tmEval, sc = window.__game.stack.at(-1); sc.modal = null; const N = ev('CUR_N'); const pl = N.L.players[id]; sc.rich('成績', () => ev('rpPlayerStats')(N, pl)); const R = ev('rpPlayerStats')(N, pl); const t = R.tabs.find(q => q.label === '今季'); const tl = t.blocks.filter(q => q.t === 'tiles').map(q => q.items.map(i => i.lab + ':' + i.val).join(' ')); return tl; }, PID);
    await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/rich_${w}.png` });
    await p.mouse.wheel(0, 500); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/rich2_${w}.png` });

    // 年度別の表のいちばん下（注意書き）
    await p.evaluate(id => { const ev = window.__tmEval, sc = window.__game.stack.at(-1); sc.modal = null; const N = ev('CUR_N'); const pl = N.L.players[id]; sc.card(pl); const m = sc.modal; m.pg = 4; const V = ev('ptYrvB')(N, pl); sc.sub = sc.sub || {}; sc.sub.yrv = V.findIndex(v => v.n === 'その他'); ev('PT').scroll['m:card:4'] = 99999; }, PID);
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/yearnote_${w}.png` });
    // 記録 → 指標（mode 11）→ 選球
    const r3 = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1); sc.modal = null; const k = ev('TABS').findIndex(t => t.id === 'lead'); sc.setTab(k); sc.sub = sc.sub || {}; sc.sub.lead = 11; sc.sub.mtc = ev('MT_CATS').findIndex(c => c[0] === '選球'); sc.sub.mtm = ev('MT_B').filter(d => d[2] === '選球・スイング').findIndex(d => d[0] === 'bibb'); return [sc.sub.mtc, sc.sub.mtm]; });
    await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/mt_${w}.png` });
    await p.mouse.wheel(0, 3000); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/mt2_${w}.png` });
    const r4 = await p.evaluate(() => { const ev = window.__tmEval, sc = window.__game.stack.at(-1); sc.sub.mtc = ev('MT_CATS').findIndex(c => c[0] === '被打'); sc.sub.mtm = ev('MT_P').filter(d => d[2] === '被打・左右').findIndex(d => d[0] === 'pibb'); return [sc.sub.mtc, sc.sub.mtm]; });
    await p.mouse.wheel(0, -5000); await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/mtp_${w}.png` });
    res[w] = { r1, r2, r3, r4, errs: errs.slice(0, 8) }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 2000)); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
