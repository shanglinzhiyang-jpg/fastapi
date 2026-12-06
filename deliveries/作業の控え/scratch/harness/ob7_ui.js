// O56b：追加したレジェンドOB（22シーズン）をブラウザのOBタブで確かめる（一覧・カード・くわしい画面）
// node ob7_ui.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const IDS = ['jojima2003', 'anderson2014', 'ochoa2007', 'yanoa2002', 'yanoa2003', 'yanoa2005', 'jojima2002', 'jojima2004', 'mlb_jojima2006', 'mlb_jojima2007', 'abe2015', 'abe2016', 'abe2017', 'abe2018', 'abe2019', 'tanishige2002', 'tanishige2004', 'tanishige2006', 'tanishige2008', 'tanishige2010', 'tanishige2015', 'nishiyama1996', 'nishiyama2000'];
const SHOT = new Set(['jojima2003', 'anderson2014', 'ochoa2007', 'yanoa2003', 'jojima2004', 'mlb_jojima2006', 'mlb_jojima2007', 'abe2019', 'tanishige2015', 'nishiyama1996']);
(async () => {
  const { b, p, errs } = await boot(file);
  await p.setViewportSize({ width: 960, height: 540 });
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'BW' });
  await p.waitForTimeout(5000);
  // ---- UI-01：OBタブの人数・一覧に6人
  const closeM = () => p.evaluate(() => { const G = window.__game; while (G.stack.length > 1) G.stack.pop(); const sc = G.stack[G.stack.length - 1]; if (sc) sc.modal = null; });
  await closeM(); const k = await p.evaluate(() => window.__ob.tab()); await p.waitForTimeout(600); await closeM(); await p.waitForTimeout(300);
  const g = await p.evaluate(() => { const L = window.__ob.groups({}); return { persons: window.__ob.persons(), n: L.length, mine: L.filter(o => ['アンダーソン', 'アレックス', '矢野燿大', '城島健司', '阿部慎之助', '谷繁元信', '西山秀二'].includes(o.k)).map(o => ({ k: o.k, id: o.id, vs: o.vs, c: o.c, ok: o.ok, st: o.st })) }; });
  const vsOf = k => (g.mine.find(o => o.k === k) || { vs: [] }).vs || [];
  T('OB7-UI-01', 'OBタブを開ける。人ごとの一覧に7人（アンダーソン・アレックス・矢野・城島・阿部・谷繁・西山）が出て、コストが付く。城島は新しい年（2002・2004・メジャー2006・2007）も選べ、阿部は2015〜2019も選べる', k >= 0 && g.mine.length === 7 && g.mine.every(o => o.c > 0) && ['jojima2002', 'jojima2004', 'mlb_jojima2006', 'mlb_jojima2007'].every(id => vsOf('城島健司').includes(id)) && ['abe2015', 'abe2019'].every(id => vsOf('阿部慎之助').includes(id)), g);
  await p.screenshot({ path: path.join(shotDir, 'ob7_tab.png') });
  // ---- UI-02：6人それぞれのくわしい画面（見本の能力・経歴）
  const det = [];
  for (const id of IDS) {
    await closeM(); await p.evaluate(id => { window.__ob.setSel(id); window.__ob.detail(id); }, id); await p.waitForTimeout(700);
    const pv = await p.evaluate(id => { const x = window.__ob.prev(id); const G = window.__game; return { n: x.n, ab: [x.con, x.pow, x.eye, x.spd, x.fld, x.arm], tr: x.tr, stack: G.stack.length }; }, id);
    const mk = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc && sc.modal; return m ? { kind: m.kind, title: m.title, lines: (m.lines || []).length, text: (m.lines || []).join('\n') } : null; });
    pv.modal = mk; det.push([id, pv]); if (SHOT.has(id)) await p.screenshot({ path: path.join(shotDir, `ob7_${id}.png`) });
    if (SHOT.has(id)) for (const sy of [14, 28]) { await p.evaluate(sy => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc && sc.modal; if (m) m.sy = sy; }, sy); await p.waitForTimeout(400); await p.screenshot({ path: path.join(shotDir, `ob7_${id}_s${sy}.png`) }); }
    if (id === 'mlb_jojima2006') pv.hasMb = /2006|マリナーズ|SEA/.test(pv.modal.text) ; pv.modal.text = undefined;
  }
  T('OB7-UI-02', '22シーズンそれぞれのくわしい画面を開ける（見本の選手の能力・特殊能力が出る。エラーなし。くらべる元は前からある城島2003）', det.every(d => d[1].n && d[1].ab.every(x => x > 0) && d[1].modal && d[1].modal.kind === 'info' && String(d[1].modal.title).startsWith(d[1].n) && d[1].modal.lines >= 6) && !errs.length, { det, errs: errs.slice(0, 3) });
  // ---- UI-03：入団（山川2017）→ 自分の球団の選手になる
  const sg = await p.evaluate(() => { const N = window.__game.state.npb; N.mgr.money = 5e10; const v = window.__tmEval('obVer')('jojima2004'); const why = window.__tmEval('obSign')(N, v); const S = window.__ob.st(); const g = S.got.find(x => x.id === 'jojima2004'); const pl = g && N.L.players[g.pid]; return { why, team: pl && pl.team, n: pl && pl.n, num: pl && pl.num, ob: pl && pl.ob, pow: pl && pl.pow }; });
  T('OB7-UI-03', '城島健司（2004年版）を入団させると、自分の球団（オリックス）の選手になる', !sg.why && sg.team === 'BW' && sg.ob === 'jojima2004', sg);
  await closeM(); await p.evaluate(() => window.__ob.tab()); await p.waitForTimeout(600); await closeM(); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shotDir, 'ob7_tab_signed.png') });
  T('OB7-UI-ERR', 'ブラウザのエラーがない', !errs.length, errs.slice(0, 5));
  await b.close(); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
})().catch(e => { console.error(e); T('OB7-UI-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
