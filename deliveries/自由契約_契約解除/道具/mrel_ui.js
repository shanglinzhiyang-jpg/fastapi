// 画面の試験：node mrel_ui.js <html> <state.json> <out dir>
// 編成センター →「シーズン途中の自由契約・契約解除」→ 区分 → 選手 → する事 → 決める → 結果。390幅と320幅。
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(z => setTimeout(z, ms));
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const res = {};
  for (const [w, h, grp, act] of [[390, 844, 0, 0], [320, 640, 4, 2]]) { // 390：一軍の野手を自由契約（すぐに）、320：外国人を契約解除
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.setDefaultTimeout(300000);
    await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
    await p.waitForTimeout(3000);
    const r = { steps: [] };
    r.hub = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); sc.modal = null; const L = ev('tmHubItems')(sc, G, N); const it = L.find(x => x.lab === '編成センター'); if (!it) return 'no hub item'; const e = (it.extra || []).find(x => x[0] === 'シーズン途中の自由契約・契約解除'); if (!e) return { extras: (it.extra || []).map(x => x[0]) }; window.__mrelP = e[1](); return { extras: (it.extra || []).map(x => x[0]), done: N.S.done }; });
    const snap = async (name) => { await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${name}_${w}.png` }); return p.evaluate(() => { const m = window.__game.stack.at(-1).modal; return m ? { title: m.title, items: (m.items || []).map(i => i.label + (i.right ? '｜' + i.right : '')), text: m.text || m.body || m.msg || null } : null; }); };
    const pick = async (i) => p.evaluate(async i => { const m = window.__game.stack.at(-1).modal; m.res(i); await new Promise(z => setTimeout(z, 400)); }, i);
    r.steps.push(await snap('1_group')); await pick(grp);
    const list = await snap('2_list'); r.steps.push(list);
    const pid = await p.evaluate(g => { const ev = window.__tmEval, N = ev('CUR_N'), my = ev('tmMyTeam')(N), T = N.L.teams[my]; const f = [T => T.bat, T => T.pit, T => T.fb, T => T.fp, T => [...T.bat, ...T.pit, ...T.fb, ...T.fp].filter(id => N.L.players[id] && N.L.players[id].fr)][g]; return f(T).filter(id => id !== 'ME' && N.L.players[id]).sort((a, b) => ev('ovrOf')(N.L.players[a]) - ev('ovrOf')(N.L.players[b]))[0]; }, grp);
    await pick(0); r.steps.push(await snap('3_action')); await pick(act); r.steps.push(await snap('4_confirm')); await pick(0); r.steps.push(await snap('5_result'));
    r.after = await p.evaluate(pid => { const ev = window.__tmEval, N = ev('CUR_N'), my = ev('tmMyTeam')(N), T = N.L.teams[my], pl = N.L.players[pid], r = ev('offP2')(N).rel[pid]; return { pid, name: pl.n, team: pl.team, rel: r ? r.st : null, bat: T.bat.length, pit: T.pit.length }; }, pid);
    // 結果を閉じ、区分の画面にもどってから、もどるで終わる
    await pick(0); await p.waitForTimeout(500); const back = await snap('6_back'); r.back = back && back.title; await pick(-1); await p.waitForTimeout(500);
    r.closed = await p.evaluate(async () => { const v = await Promise.race([window.__mrelP.then(() => 'resolved'), new Promise(z => setTimeout(() => z('pending'), 1500))]); return v; });
    res[w] = { ...r, errs: errs.slice(0, 8) }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 5000)); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
