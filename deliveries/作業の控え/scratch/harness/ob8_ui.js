// O56m：追加したレジェンドOB（78シーズン）をブラウザのOBタブで確かめる（一覧・くわしい画面・入団）
// node ob8_ui.js <built.html> <ob8.json> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame } = require('./lib');
const [file, jsF, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const J = JSON.parse(fs.readFileSync(jsF, 'utf8'));
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1200)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const IDS = J.data.map(v => v.id), KS = [...new Set(J.data.map(v => v.k))];
const SHOT = new Set(['nioka2008', 'cromartie1986', 'ponce1987', 'howell1992', 'larocca2004', 'kanemoto2012', 'matsuih1995', 'mlb_wagner1999', 'mlb_kimbrel2012', 'mlb_hoffman2009', 'mlb_willingham2012', 'mlb_matsuih2008']);
(async () => {
  const { b, p, errs } = await boot(file);
  await p.setViewportSize({ width: 960, height: 540 });
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'BW' });
  await p.waitForTimeout(5000);
  const closeM = () => p.evaluate(() => { const G = window.__game; while (G.stack.length > 1) G.stack.pop(); const sc = G.stack[G.stack.length - 1]; if (sc) sc.modal = null; });
  // ---- UI-01：OBタブ・人ごとの一覧に36人
  await closeM(); const k = await p.evaluate(() => window.__ob.tab()); await p.waitForTimeout(600); await closeM(); await p.waitForTimeout(300);
  const g = await p.evaluate(KS => { const L = window.__ob.groups({}); return { persons: window.__ob.persons(), n: L.length, mine: L.filter(o => KS.includes(o.k)).map(o => ({ k: o.k, vs: o.vs, c: o.c })) }; }, KS);
  const vsOf = k => (g.mine.find(o => o.k === k) || { vs: [] }).vs || [];
  const newIn = KS.map(k => [k, J.data.filter(v => v.k === k).every(v => vsOf(k).includes(v.id))]);
  T('OB8-UI-01', 'OBタブを開ける。人ごとの一覧に36人が出て、コストが付く。それぞれ、追加したシーズン（金本1993〜2012・松井1994〜2001とメジャー2005/2006/2008・ワグナー1999/2010 など）を選べる',
    k >= 0 && g.mine.length === 36 && g.mine.every(o => o.c > 0) && newIn.every(x => x[1]), { persons: g.persons, n: g.n, mine: g.mine.length, missingVersions: newIn.filter(x => !x[1]), sample: g.mine.slice(0, 6) });
  await p.screenshot({ path: path.join(shotDir, 'ob8_tab.png') });
  // ---- UI-02：78シーズンそれぞれのくわしい画面（見本の能力・経歴）
  const det = []; let nioka = null, mlbP = null, matsui95 = null;
  for (const id of IDS) {
    await closeM(); await p.evaluate(id => { window.__ob.setSel(id); window.__ob.detail(id); }, id); await p.waitForTimeout(450);
    const pv = await p.evaluate(id => { const x = window.__ob.prev(id); return { n: x.n, pos: x.pos, ab: x.pos === 'P' ? [x.ctl, x.sta, x.brk, x.vel] : [x.con, x.pow, x.eye, x.spd, x.fld, x.arm], tr: x.tr }; }, id);
    const mk = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc && sc.modal; return m ? { kind: m.kind, title: m.title, lines: (m.lines || []).length, text: (m.lines || []).join('\n') } : null; });
    pv.modal = mk; det.push([id, pv]);
    if (SHOT.has(id)) { await p.screenshot({ path: path.join(shotDir, `ob8_${id}.png`) }); for (const sy of [14, 28, 42]) { await p.evaluate(sy => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc && sc.modal; if (m) m.sy = sy; }, sy); await p.waitForTimeout(350); await p.screenshot({ path: path.join(shotDir, `ob8_${id}_s${sy}.png`) }); } }
    if (id === 'nioka2008' && mk) nioka = { hasAffair: /不倫/.test(mk.text) && /山本モナ/.test(mk.text), excerpt: (mk.text.match(/.{0,40}不倫.{0,40}/) || [''])[0] };
    if (id === 'mlb_wagner1999' && mk) mlbP = { hasMlbRows: /HOU|アストロズ/.test(mk.text), excerpt: mk.text.slice(0, 200) };
    if (id === 'matsuih1995' && mk) matsui95 = { line: (mk.text.split('\n').find(l => /1995/.test(l)) || '').slice(0, 160) };
    if (mk) mk.text = undefined;
  }
  const okDet = det.filter(d => d[1].n && d[1].ab.every(x => x > 0) && d[1].modal && d[1].modal.kind === 'info' && String(d[1].modal.title).startsWith(d[1].n) && d[1].modal.lines >= 6);
  T('OB8-UI-02', '78シーズンそれぞれのくわしい画面を開ける（見本の選手の能力・特殊能力・経歴が出る。エラーなし）。二岡2008の画面に不倫スキャンダルの文章が出る',
    okDet.length === IDS.length && nioka && nioka.hasAffair && !errs.length, { ok: okDet.length, of: IDS.length, bad: det.filter(d => !okDet.includes(d)).map(d => [d[0], d[1].n, d[1].modal && d[1].modal.title, d[1].modal && d[1].modal.lines]), nioka, mlbP, matsui95, errs: errs.slice(0, 3) });
  // ---- UI-03：入団 → 自分の球団の選手になる（日本の外国人選手・メジャーの抑え投手）
  const sg = await p.evaluate(() => { const N = window.__game.state.npb; N.mgr.money = 5e10; const out = [];
    for (const id of ['cromartie1986', 'mlb_kimbrel2012']) { const v = window.__tmEval('obVer')(id); const why = window.__tmEval('obSign')(N, v); const S = window.__ob.st(); const g = S.got.find(x => x.id === id); const pl = g && N.L.players[g.pid]; out.push({ id, why, team: pl && pl.team, n: pl && pl.n, pos: pl && pl.pos, ob: pl && pl.ob, vel: pl && pl.vel }); }
    return out; });
  T('OB8-UI-03', 'クロマティ1986・キンブレル2012を入団させると、自分の球団（オリックス）の選手になる', sg.every(x => !x.why && x.team === 'BW' && x.ob === x.id), sg);
  await closeM(); await p.evaluate(() => window.__ob.tab()); await p.waitForTimeout(600); await closeM(); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shotDir, 'ob8_tab_signed.png') });
  T('OB8-UI-ERR', 'ブラウザのエラーがない', !errs.length, errs.slice(0, 5));
  await b.close(); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
})().catch(e => { console.error(e); T('OB8-UI-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
