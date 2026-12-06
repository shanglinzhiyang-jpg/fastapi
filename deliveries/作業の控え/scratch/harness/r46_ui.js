// 修正46：AI戦略の捕手の画面。要求球（球種・コース・球種別の表）が、その年の公式戦の全投球（保存中の試合の記録ではない）
// node r46_ui.js <new.html> <old.html> <state(新しい版で作ったセーブ)> <oldstate(前の版のセーブ)> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot } = require('./lib');
const [fNew, fOld, st, stOld, outF, shotDir] = process.argv.slice(2); fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, d) => { R.push({ id, name, ok: !!ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(d).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
async function start(file, stf, W) {
  const B = await boot(file, { seed: 61 }); await B.p.setViewportSize({ width: W || 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stf, 'utf8')); await B.p.waitForTimeout(400);
  B.W = ms => B.p.waitForTimeout(ms || 300);
  B.open = () => B.p.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  B.card = t => B.p.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const b = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (b) b.click(); return !!b; }, t);
  B.back = () => B.p.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click());
  return B;
}
const setTeam = (B, t) => B.p.evaluate(t => { const s = document.querySelector('#npb-ai-strategy .aifilters select'); if (!s) return null; s.value = t; s.dispatchEvent(new Event('change', { bubbles: true })); s.dispatchEvent(new Event('input', { bubbles: true })); return s.value; }, t);
const listInfo = B => B.p.evaluate(() => {
  const ev = window.__tmEval, N = ev('CUR_N'), y = N.S.y, d = document.querySelector('#npb-ai-strategy'), A = ev('aiuiData')(N), ps = ev('finalPlayers')(N), Y = (N.hrp && N.hrp.pc && N.hrp.pc[String(y)]) || {};
  return [...d.querySelectorAll('.aiui-pcard')].map((c, i) => { const nm = c.querySelector('strong').textContent, p = ps.find(q => q.n === nm); if (!p) return { i, nm };
    const a = (Y.cq || {})[p.id]; return { i, nm, id: p.id, team: p.team, n: a ? a.n : 0, recv: num0((Y.c || {})[p.id]), mine: A.rows.filter(e => e.r.c === p.id).length }; function num0(v) { return +v || 0; } });
});
const pageInfo = B => B.p.evaluate(() => {
  const d = document.querySelector('#npb-ai-strategy'), P = d.querySelector('.aiui-pcharts') || d, box = d.querySelector('.pq-box');
  const hs = [...P.querySelectorAll('.aiui-h span')].map(e => e.textContent), tb = box ? box.querySelector('.pq-tbl table') : null;
  return { hs, head: tb ? [...tb.querySelectorAll('th')].map(e => e.textContent) : [], rows: tb ? [...tb.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent)) : [], radar: !!P.querySelector('canvas, svg'),
    years: box && box.querySelector('.pq-year select') ? [...box.querySelectorAll('.pq-year option')].map(o => o.textContent) : [], notes: box ? [...box.querySelectorAll('.aiui-note')].map(e => e.textContent) : [], wide: tb ? [tb.scrollWidth, tb.parentElement.clientWidth] : null,
    zone: box ? (() => { const c = box.querySelector('.pq-zone canvas'); return c ? [c.width, c.height] : null; })() : null };
});
const shot = async (B, sel, f) => { await B.p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); }, sel); await B.W(200); await B.p.screenshot({ path: path.join(shotDir, f) }); return f; };
const want = (B, id, y) => B.p.evaluate(([id, y]) => { const N = window.__tmEval('CUR_N'); y = y || N.S.y; const a = N.hrp.pc[String(y)].cq[id]; const top = Object.entries(a.t).sort((u, v) => v[1] - u[1]); return { y, n: a.n, z: a.z.reduce((u, v) => u + v, 0), ok: a.ok, top: top[0], types: top.length, x: a.x }; }, [id, y]);
(async () => {
  const B = await start(fNew, st); await B.open(); await B.card('捕手リード'); await B.W();
  const L0 = await listInfo(B), mineP = L0.find(x => x.id && x.mine > 0), my = mineP && mineP.team;
  const other = await B.p.evaluate(my => { const s = document.querySelector('#npb-ai-strategy .aifilters select'); return s ? [...s.options].map(o => o.value).filter(v => v && v !== my) : []; }, my);
  let L = [], pick = null, teamSet = null; for (const t of other) { teamSet = await setTeam(B, t); await B.W(400); L = await listInfo(B); pick = L.find(x => x.id && x.n > 0 && x.mine === 0 && x.team === t); if (pick) break; }
  await B.p.evaluate(i => document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i].click(), pick.i); await B.W(500);
  const pg = await pageInfo(B), w = await want(B, pick.id), zh = pg.hs.find(h => /主な配球イメージ/.test(h)) || '', th = pg.hs.find(h => /要求球の球種/.test(h)) || '', tot = pg.rows[pg.rows.length - 1] || [];
  const shots = [await shot(B, '#npb-ai-strategy .pq-box', 'new_catcher_type.png'), await shot(B, '#npb-ai-strategy .pq-zone', 'new_catcher_zone.png'), await shot(B, '#npb-ai-strategy .pq-tbl', 'new_catcher_table.png')];
  const fmtF = (a, b) => b ? (a * 100 / b).toFixed(1) + '%' : '—';
  T('R46UI-01', `捕手の画面の要求球（球種・配球イメージ）が、その年の公式戦の全投球（${w.y}年・記録した${w.n}球）。保存中の試合（捕手リードAIの直近の記録）にない捕手でも0球にならない`,
    th === `要求球の球種（${w.y}年の公式戦・記録した${w.n.toLocaleString()}球）` && zh === `主な配球イメージ（要求のコース・${w.y}年の公式戦・記録した${w.z.toLocaleString()}球）` && w.n > 0 && pick.mine === 0 && w.n === pick.recv && pick.team !== my && pg.radar && pg.hs[0] === 'リード傾向（型と習熟から見た目安）',
    { catcher: pick, myTeam: my, teamSet, heads: pg.hs, want: w, shots });
  T('R46UI-02', '球種別の要求の表：球種ごとの要求数・割合・要求どおりの割合。合計の行が記録と同じ',
    JSON.stringify(pg.head) === JSON.stringify(['球種', '要求', '割合', '要求どおり']) && /合計/.test(tot[0]) && tot[1] === w.n.toLocaleString() && tot[3] === fmtF(w.ok, w.n) && pg.rows.length === w.types + 1 && pg.rows[0][1] === w.top[1].toLocaleString() && (!pg.wide || pg.wide[0] <= pg.wide[1] + 1),
    { head: pg.head, rows: pg.rows, want: w, tableWidth: pg.wide });
  // 保存中の試合にも出ている捕手：全投球の数は保存中の数より多い
  let w3 = null, pg3 = null; if (mineP) { await B.back(); await B.W(); await setTeam(B, my); await B.W(400); await B.p.evaluate(i => document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i].click(), mineP.i); await B.W(500); pg3 = await pageInfo(B); w3 = await want(B, mineP.id); }
  T('R46UI-03', '保存中の試合に出ている捕手（自分のチーム）も、保存中の数（直近の試合）ではなく、全投球の数で描く', !!mineP && w3.n > mineP.mine && pg3.hs.some(h => h === `要求球の球種（${w3.y}年の公式戦・記録した${w3.n.toLocaleString()}球）`), { catcher: mineP, want: w3, heads: pg3 && pg3.hs });
  // 年を選ぶ（試験のため、その年の記録を前の年の記録として写して、年の切りかえの動きを確かめる。記録の中身は作らない＝写すだけ）
  await B.p.evaluate(() => { const N = window.__tmEval('CUR_N'), y = N.S.y; N.hrp.pc[String(y - 1)] = JSON.parse(JSON.stringify(N.hrp.pc[String(y)])); });
  await B.back(); await B.W(); await setTeam(B, pick.team); await B.W(400); await B.p.evaluate(i => document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i].click(), pick.i); await B.W(500);
  const pgy = await pageInfo(B); await B.p.evaluate(y => { const s = document.querySelector('#npb-ai-strategy .pq-year select'); if (s) { s.value = String(y); s.onchange(); } }, w.y - 1); await B.W(300);
  const pgy2 = await pageInfo(B); const sy = await shot(B, '#npb-ai-strategy .pq-year', 'new_catcher_year.png');
  T('R46UI-04', '年を選べる：前の年の記録があると年の選択が出て、選ぶとその年で描きなおす（試験では、その年の記録を前の年に写して確かめた）', pgy.years[0] === `${w.y}年` && pgy.years.includes(`${w.y - 1}年`) && pgy2.hs.some(h => h === `要求球の球種（${w.y - 1}年の公式戦・記録した${w.n.toLocaleString()}球）`), { years: pgy.years, heads: pgy2.hs, shot: sy });
  await B.p.evaluate(() => { const N = window.__tmEval('CUR_N'); delete N.hrp.pc[String(N.S.y - 1)]; });
  await B.back(); await B.W(); await B.back(); await B.W();
  // 投手・打者の画面は修正41 のまま
  await B.card('投手戦略'); await B.W(); await B.p.evaluate(() => document.querySelector('#npb-ai-strategy .aiui-pcard').click()); await B.W(400); const pp = await pageInfo(B);
  await B.back(); await B.W(); await B.back(); await B.W();
  T('R46UI-05', '投手の画面は修正41 のまま（コース別投球分布は公式戦の全投球・球種別の被打成績の表）', pp.hs.some(h => /^コース別投球分布（\d+年の公式戦・記録した[\d,]+球）$/.test(h)) && pp.head[3] === '被安打', { heads: pp.hs, head: pp.head });
  // 横に広い画面：右の詳細
  await B.p.setViewportSize({ width: 1000, height: 800 }); await B.card('捕手リード'); await B.W(500);
  const wd = await B.p.evaluate(() => { const d = document.querySelector('#npb-ai-strategy .aiui-detail'); return d ? { hs: [...d.querySelectorAll('.aiui-h span')].map(e => e.textContent), tbl: !!d.querySelector('.pq-tbl'), btn: !!d.querySelector('.aiui-btn.wide') } : null; });
  await B.p.screenshot({ path: path.join(shotDir, 'new_wide_catcher.png') });
  T('R46UI-06', '横に広い画面の右の詳細にも、全投球の要求球のグラフと表（「くわしく見る・編集」のボタンも残る）', wd && wd.hs.some(h => /^主な配球イメージ（要求のコース・\d+年の公式戦・記録した[\d,]+球）$/.test(h)) && wd.tbl && wd.btn, { wide: wd, shot: 'new_wide_catcher.png' });
  const errN = B.errs.slice(); await B.b.close();
  // 前の版のセーブ（要求の記録なし）を新しい版で：まだ記録がないと書く（隠さない・エラーなし）
  const C = await start(fNew, stOld); await C.open(); await C.card('捕手リード'); await C.W(); await C.p.evaluate(() => document.querySelector('#npb-ai-strategy .aiui-pcard').click()); await C.W(500);
  const pc = await pageInfo(C); await C.p.screenshot({ path: path.join(shotDir, 'new_oldsave_catcher.png') }); const errC = C.errs.slice(); await C.b.close();
  T('R46UI-07', '前の版のセーブを読んだ直後（まだ要求の記録がない）：「この捕手の要求の記録はまだありません」と出る（エラーなし）', pc.notes.some(t => /この捕手の要求の記録はまだありません/.test(t)) && !errC.length, { heads: pc.hs, notes: pc.notes, errs: errC.slice(0, 3) });
  // 前の版：同じセーブ・同じ捕手は「保存中の○球」
  const O = await start(fOld, st); await O.open(); await O.card('捕手リード'); await O.W(); await setTeam(O, pick.team); await O.W(400); await O.p.evaluate(i => document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i].click(), pick.i); await O.W(500);
  const po = await O.p.evaluate(() => [...document.querySelectorAll('#npb-ai-strategy .aiui-pcharts .aiui-h span, #npb-ai-strategy .aiui-h span')].map(e => e.textContent)); await O.p.screenshot({ path: path.join(shotDir, 'old_catcher.png') }); await O.b.close();
  T('R46UI-08', '前の版は、同じセーブ・同じ捕手の配球イメージが「保存中の0球」（捕手リードAIの直近の試合の記録だけ）', po.some(h => h === '主な配球イメージ（要求・保存中の0球）'), { old: po, shot: 'old_catcher.png' });
  T('R46UI-ERR', '表示のエラーなし', !errN.length, errN.slice(0, 5));
  console.log(`${R.filter(r => r.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
