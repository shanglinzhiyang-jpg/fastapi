// AI戦略の新しい画面（O33）の試験。node off_aiui.js <html> <state.json> <out.json> [shotDir]
const { boot } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
(async () => {
  const [file, st, out, dir] = process.argv.slice(2); OUT = out;
  const B = await boot(file, { seed: 61 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const W = ms => B.p.waitForTimeout(ms || 250);
  const open = async () => { await B.p.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); }); };
  const ev = f => B.p.evaluate(f);
  const card = t => B.p.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const b = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (b) b.click(); return !!b; }, t);
  const title = () => B.p.evaluate(() => document.querySelector('#npb-ai-strategy h1').textContent);
  const back = () => B.p.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click());
  await open();
  // ホーム
  const h = await ev(() => { const d = document.querySelector('#npb-ai-strategy'), N = window.__tmEval('CUR_N'); const cards = [...d.querySelectorAll('.aicards button')]; return { aiui: d.classList.contains('aiui'), cards: cards.length, icons: cards.filter(b => b.querySelector('.aiui-cic')).length, hero: (d.querySelector('.aiui-hero h2 b') || {}).textContent, last: N.S.ai1035.last.pitches, prog: d.querySelectorAll('.aiui-prog i.on').length, progAll: d.querySelectorAll('.aiui-prog i').length, done: N.S.done, N: N.S.N, lead: !!d.querySelector('.aiui-lights'), expCards: 11 + (typeof window.__tmEval('hrbAttach') === 'function' ? 1 : 0) + (window.__tmEval('typeof APG') === 'object' ? window.__tmEval('APG').length : 0) }; });
  rec('AIUI-HOME', h.aiui && h.cards === h.expCards && h.icons === h.expCards && Number(String(h.hero).replace(/,/g, '')) === h.last && h.progAll === 20 && h.prog === Math.round(20 * Math.min(1, h.done / h.N)) ? 'PASS' : 'FAIL', h);
  // 一覧（捕手・打者・投手）：顔・名前が元の表と一致・カードで選手の画面が開く
  const ros = {};
  for (const [t, role] of [['捕手リード', 'c'], ['打者戦略', 'b'], ['投手戦略', 'p']]) {
    await card(t); await W();
    const a = await ev(() => { const d = document.querySelector('#npb-ai-strategy'); const trs = [...d.querySelectorAll('.aitable tbody tr')]; const cards = [...d.querySelectorAll('.aiui-pcard')]; return { rows: trs.length, cards: cards.length, faces: d.querySelectorAll('.aiui-pcard .aiui-face').length, same: cards.every((c, i) => c.querySelector('strong').textContent === trs[i].querySelector('td button').textContent), tblHidden: d.querySelector('.aitable').hidden, side: !!d.querySelector('.aiui-side .aiui-detail'), name: cards[0] && cards[0].querySelector('strong').textContent }; });
    await ev(() => document.querySelector('#npb-ai-strategy .aiui-pcard').click()); await W(); a.opened = await title(); a.charts = await ev(() => !!document.querySelector('#npb-ai-strategy .aiui-pcharts') && !!document.querySelector('#npb-ai-strategy .aiui-ptop .aiui-face'));
    await back(); await W(); a.backTo = await title(); await back(); await W(); ros[role] = a;
  }
  rec('AIUI-ROSTER', Object.values(ros).every(a => a.rows > 0 && a.cards === a.rows && a.faces === a.rows && a.same && a.tblHidden && a.side && a.opened === a.name && a.charts) && ros.c.backTo === '捕手リード' && ros.p.backTo === '投手戦略' ? 'PASS' : 'FAIL', ros);
  // 横に広い画面：カードで詳細が変わり、「›」で選手の画面
  await B.p.setViewportSize({ width: 1000, height: 800 }); await card('投手戦略'); await W();
  const wd = await ev(async () => { const d = document.querySelector('#npb-ai-strategy'); const cs = [...d.querySelectorAll('.aiui-pcard')]; const cols = getComputedStyle(d.querySelector('.aiui-split')).gridTemplateColumns.split(' ').length; const t0 = d.querySelector('.aiui-detail .aiui-h').textContent; cs[2].click(); await new Promise(r => setTimeout(r, 100)); const t1 = d.querySelector('.aiui-detail .aiui-h').textContent, on = cs[2].classList.contains('on'), ttl = d.querySelector('h1').textContent; cs[2].querySelector('.aiui-chev').click(); await new Promise(r => setTimeout(r, 200)); return { cols, t0, t1, on, stay: ttl, opened: d.querySelector('h1').textContent, name: cs[2].querySelector('strong').textContent }; });
  if (dir) await B.p.screenshot({ path: `${dir}/aiui_wide_player.png` });
  await back(); await W(); if (dir) await B.p.screenshot({ path: `${dir}/aiui_wide_p.png` }); await back(); await W();
  rec('AIUI-WIDE', wd.cols === 2 && wd.t0 !== wd.t1 && wd.on && wd.stay === '投手戦略' && wd.opened === wd.name ? 'PASS' : 'FAIL', wd);
  await card('配球記録'); await W(); if (dir) await B.p.screenshot({ path: `${dir}/aiui_wide_log.png` }); await back(); await W();
  await B.p.setViewportSize({ width: 390, height: 844 });
  // 配球記録：試合を選ぶと詳細、ボタンで打席一覧
  await card('配球記録'); await W();
  const lg = await ev(async () => { const d = document.querySelector('#npb-ai-strategy'), N = window.__tmEval('CUR_N'); const rows = [...d.querySelectorAll('.aiui-grow')]; const det0 = d.querySelector('.aiui-gdet .aiui-h small').textContent; rows[1].click(); await new Promise(r => setTimeout(r, 100)); const det1 = d.querySelector('.aiui-gdet .aiui-h small').textContent; const n1 = d.querySelector('.aiui-gdet .aiui-donut-c strong').textContent; const g = N.S.ai1035.recent.slice().reverse()[1];
    const tiles = [...d.querySelectorAll('.aiui-tiles b')].map(b => b.textContent); const vis = [...d.querySelectorAll('main>button')].filter(b => /日程/.test(b.textContent) && b.offsetParent).length;
    d.querySelector('.aiui-gdet .aiui-btn').click(); await new Promise(r => setTimeout(r, 200)); return { rows: rows.length, det0, det1, n1, gRows: g.rows.length, tiles, visibleOld: vis, opened: d.querySelector('h1').textContent }; });
  await back(); await W(); await back(); await W();
  rec('AIUI-LOG', lg.rows === 3 && lg.det0 !== lg.det1 && lg.n1 === lg.gRows + '球' && lg.visibleOld === 0 && lg.opened === '打席一覧' ? 'PASS' : 'FAIL', lg);
  // バッテリー：開く・たたむ・一球記録へ
  await card('バッテリー'); await W();
  const pr = await ev(async () => { const d = document.querySelector('#npb-ai-strategy'); const cs = [...d.querySelectorAll('.aiui-bcard')], trs = d.querySelectorAll('.aitable tbody tr'); const o0 = cs.filter(c => c.classList.contains('open')).length; cs[1].querySelector('.aiui-bhead').click(); const o1 = cs[1].classList.contains('open'); const ring = cs[0].querySelector('.aiui-ring strong').textContent, orig = trs[0].children[2].textContent; cs[0].querySelector('.aiui-bbody .aiui-btn').click(); await new Promise(r => setTimeout(r, 200)); return { cards: cs.length, rows: trs.length, o0, o1, ring, orig, opened: d.querySelector('h1').textContent }; });
  await back(); await W(); await back(); await W();
  rec('AIUI-PAIR', pr.cards === pr.rows && pr.o0 === 1 && pr.o1 && pr.orig.startsWith(pr.ring) && pr.opened === '配球記録' ? 'PASS' : 'FAIL', pr);
  // AI育成：行で選手の画面
  await card('AI育成'); await W();
  const tr = await ev(async () => { const d = document.querySelector('#npb-ai-strategy'); const rs = [...d.querySelectorAll('.aiui-xrow')], tc = d.querySelectorAll('.aiui-tcards button').length; const nm = rs[0].querySelector('strong').textContent; rs[0].click(); await new Promise(r => setTimeout(r, 200)); return { rows: rs.length, tc, nm, opened: d.querySelector('h1').textContent }; });
  await back(); await W(); await ev(() => { const b = [...document.querySelectorAll('#npb-ai-strategy .aiui-tcards button')][2]; if (b) b.click(); }); await W(); tr.trainP = await title(); await back(); await W(); await back(); await W();
  rec('AIUI-TRAIN', tr.rows > 0 && tr.tc === 3 && tr.opened === tr.nm && tr.trainP === '投手戦略' ? 'PASS' : 'FAIL', tr);
  // 配球分析：追加の分析は元と同じ対象の球数、絞り込みを変えても追う
  await card('配球分析'); await W();
  const an = await ev(async () => { const d = document.querySelector('#npb-ai-strategy'); const get = () => { const t = [...d.querySelectorAll('main>p')].map(p => /対象\s*(\d+)球/.exec(p.textContent)).find(Boolean); const m = d.querySelector('.aiui-match small'); return { n: t ? +t[1] : -1, match: m ? m.textContent : null, sum: d.querySelectorAll('.aiui-sum>div:not(.aiui-sumh)').length, checks: d.querySelectorAll('.aiui-checks li').length, cells: d.querySelectorAll('.aiui-cell').length }; };
    const a = get(); const lab = [...d.querySelectorAll('details .aifilters label')].find(l => /^打席/.test(l.textContent.trim())); const se = lab && lab.querySelector('select'); if (se) { se.value = 'R'; se.dispatchEvent(new Event('change')); se.onchange && se.onchange(); } await new Promise(r => setTimeout(r, 200)); const b = get(); return { a, b, side: !!se }; });
  await back(); await W();
  rec('AIUI-ANALYSIS', an.a.cells === 13 && an.a.sum === 5 && an.a.checks >= 3 && an.a.match && an.b.n > 0 && an.b.n < an.a.n && an.b.sum === 5 ? 'PASS' : 'FAIL', an);
  // 対戦研究：投手レポートの表と、ボタン
  await card('対戦研究'); await W();
  const sd = await ev(() => { const d = document.querySelector('#npb-ai-strategy'); return { tbl: d.querySelectorAll('.aiui-tblw tbody tr').length, hiddenP: [...d.querySelectorAll('main>p')].filter(p => p.hidden && /観測不足|球種の偏り|観測結果/.test(p.textContent)).length, btns: d.querySelectorAll('.aiui-btns button').length, next: (d.querySelector('.aiui-next strong') || {}).textContent }; });
  await back(); await W();
  rec('AIUI-STUDY', sd.tbl > 0 && sd.tbl === sd.hiddenP && sd.btns >= 4 && /次の対戦/.test(sd.next || '') ? 'PASS' : 'FAIL', sd);
  // 被本塁打：数字が集計と一致・年度・ほかの画面へ
  await card('被本塁打'); await W(400);
  const hr = await ev(async () => { const d = document.querySelector('#npb-ai-strategy'), ev = window.__tmEval, N = ev('CUR_N'); const t = N.mgr.team, A = ev('hrpAgg')(N, N.S.y, ev('hrpTeamPids')(N, t)); const b = [...d.querySelectorAll('.aiui-hrtiles b')].map(x => x.firstChild.textContent);
    const years = [...d.querySelectorAll('.aiui-fbar label')].find(l => /年度/.test(l.textContent)).querySelectorAll('option').length; const tables = d.querySelectorAll('.aiui-tbl').length; const det = d.querySelector('.aiui-mini'); let seq = null; if (det) { det.click(); await new Promise(r => setTimeout(r, 200)); seq = { title: d.querySelector('h1').textContent, rows: d.querySelectorAll('.aiui-tbl tbody tr').length }; d.querySelector('header>button').click(); await new Promise(r => setTimeout(r, 200)); }
    const nav = [...d.querySelectorAll('.aiui-btns button')].find(x => /配球分析/.test(x.textContent)); nav.click(); await new Promise(r => setTimeout(r, 300)); return { tiles: b, R: A.R.length, n: A.n, rate: ev('hrpRate')(A.hn, A.n), years, tables, seq, nav: d.querySelector('h1').textContent, open: !!document.querySelector('#npb-ai-strategy') }; });
  if (dir) { await back(); await W(); await card('被本塁打'); await W(400); await B.p.screenshot({ path: `${dir}/aiui_hrp.png` }); }
  rec('AIUI-HRP', hr.tiles[0] === String(hr.R) && hr.tiles[1] === hr.n.toLocaleString() && hr.tiles[2] === hr.rate && hr.years >= 1 && hr.tables >= 5 && (!hr.seq || (hr.seq.title === '被本塁打の配球' && hr.seq.rows > 0)) && hr.nav === '配球分析' && hr.open ? 'PASS' : 'FAIL', hr);
  // ほかの画面（デザインなし）も同じ見た目：AI評価・AI設定・一球の記録
  await open(); const oth = {};
  for (const t of ['AI評価', 'AI設定']) { await card(t); await W(); oth[t] = await ev(() => { const d = document.querySelector('#npb-ai-strategy'); return { lead: !!d.querySelector('.aiui-lead'), lights: !!d.querySelector('.aiui-lights'), page: d.dataset.page }; }); await back(); await W(); }
  rec('AIUI-OTHER', Object.values(oth).every(a => a.lead && a.lights) && oth['AI評価'].page === 'rank' && oth['AI設定'].page === 'settings' ? 'PASS' : 'FAIL', oth);
  // 元の見た目に戻す（window.__AIUI_OFF）：元の画面のまま動く
  const off = await ev(async () => { window.__AIUI_OFF = true; const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); const d = document.querySelector('#npb-ai-strategy'); const r = { aiui: d.classList.contains('aiui'), cards: d.querySelectorAll('.aicards button').length, expCards: 11 + (typeof ev('hrbAttach') === 'function' ? 1 : 0) + (ev('typeof APG') === 'object' ? ev('APG').length : 0) }; window.__AIUI_OFF = false; return r; });
  rec('AIUI-OFF', !off.aiui && off.cards === off.expCards ? 'PASS' : 'FAIL', off);
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  process.exit(0);
})();
