// 修正41：AI戦略の投手・打者の画面。コース別投球分布が、その年の公式戦の全投球（保存中の試合の記録ではない）・球種別の成績の表・年を選べる
// node pq_ui.js <new.html> <old.html> <state.json> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot } = require('./lib');
const [fNew, fOld, st, outF, shotDir] = process.argv.slice(2); fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, d) => { R.push({ id, name, ok: !!ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(d).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
async function start(file) {
  const B = await boot(file, { seed: 61 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(400);
  B.W = ms => B.p.waitForTimeout(ms || 300);
  B.open = () => B.p.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  B.card = t => B.p.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const b = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (b) b.click(); return !!b; }, t);
  B.back = () => B.p.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click());
  return B;
}
// 一覧の選手（名前）ごとに、その年の全投球の数と、保存中の試合（1035の記録）の数
const listInfo = (B, role) => B.p.evaluate(role => {
  const ev = window.__tmEval, N = ev('CUR_N'), y = N.S.y, d = document.querySelector('#npb-ai-strategy'), A = ev('aiuiData')(N), ps = ev('finalPlayers')(N), Y = N.hrp.pc[String(y)] || {};
  return [...d.querySelectorAll('.aiui-pcard')].map((c, i) => { const nm = c.querySelector('strong').textContent, p = ps.find(q => q.n === nm); if (!p) return { i, nm };
    const a = role === 'p' ? (Y.p || {})[p.id] : (Y.b || {})[p.id], mine = A.rows.filter(e => (role === 'p' ? e.r.p : e.r.b) === p.id).length;
    return { i, nm, id: p.id, n: a ? a.n : 0, z: a && a.z ? a.z.reduce((s, v) => s + v, 0) : 0, mine }; });
}, role);
const pageInfo = B => B.p.evaluate(() => {
  const d = document.querySelector('#npb-ai-strategy'), box = d.querySelector('.pq-box'), P = d.querySelector('.aiui-pcharts');
  const hs = [...(P || d).querySelectorAll('.aiui-h span')].map(e => e.textContent);
  const tb = box ? box.querySelector('.pq-tbl table') : null, rows = tb ? [...tb.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent)) : [], head = tb ? [...tb.querySelectorAll('th')].map(e => e.textContent) : [];
  const sel = box ? box.querySelector('.pq-year select') : null;
  return { title: d.querySelector('h1').textContent, hs, head, rows, years: sel ? [...sel.options].map(o => o.textContent) : [], notes: box ? [...box.querySelectorAll('.aiui-note')].map(e => e.textContent) : [], wide: tb ? [tb.scrollWidth, tb.parentElement.clientWidth] : null };
});
const shot = async (B, sel, f) => { await B.p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); }, sel); await B.W(200); await B.p.screenshot({ path: path.join(shotDir, f) }); return f; };
(async () => {
  const B = await start(fNew); await B.open(); await B.card('投手戦略'); await B.W();
  const L = await listInfo(B, 'p'), pick = L.find(x => x.id && x.n > 0 && x.mine === 0) || L.find(x => x.id && x.n > 0);
  await B.p.evaluate(i => document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i].click(), pick.i); await B.W(500);
  const pg = await pageInfo(B);
  const want = await B.p.evaluate(id => { const N = window.__tmEval('CUR_N'), y = N.S.y, Y = N.hrp.pc[String(y)], a = Y.p[id], M = Y.pq[id] || {}, s = [0, 0, 0, 0, 0, 0, 0]; for (const v of Object.values(M)) v.forEach((x, i) => { s[i] += x; });
    const top = Object.entries(a.t).sort((u, v) => v[1] - u[1])[0]; return { y, n: a.n, z: a.z.reduce((u, v) => u + v, 0), z0: a.z0, s, avg: s[1] ? window.__tmEval('fmtAvg')(s[2] / s[1]) : '—', top, topPq: M[top[0]] || null, types: Object.keys(a.t).length, untyped: !!M._ }; }, pick.id);
  const zh = pg.hs.find(h => /コース別投球分布/.test(h)) || '', tot = pg.rows[pg.rows.length - 1] || [];
  const shots = [await shot(B, '#npb-ai-strategy .pq-zone', 'new_pitcher_zone.png'), await shot(B, '#npb-ai-strategy .pq-tbl', 'new_pitcher_table.png')];
  T('PQUI-01', `投手の画面のコース別投球分布が、その年の公式戦の全投球（${want.y}年・記録した${want.n}球）。保存中の試合（捕手リードAIの記録）にない投手でも0球にならない`,
    zh === `コース別投球分布（${want.y}年の公式戦・記録した${want.z.toLocaleString()}球）` && want.z === want.n && want.z > 0 && want.z0 === 0, { pitcher: pick, zoneHead: zh, want, heads: pg.hs, shots });
  T('PQUI-02', '球種別の被打成績の表：球種ごとの投球数・打数・被安打・被打率・被本塁打・奪三振・四死球。合計の行が記録と同じ',
    JSON.stringify(pg.head) === JSON.stringify(['球種', '投球数', '打数', '被安打', '被打率', '被本', '奪三振', '四死球']) && /合計/.test(tot[0]) && tot[1] === want.n.toLocaleString() && +tot[2] === want.s[1] && +tot[3] === want.s[2] && tot[4] === want.avg && +tot[5] === want.s[3] && +tot[6] === want.s[4] && +tot[7] === want.s[5] + want.s[6]
    && pg.rows.length === want.types + 1 + (want.untyped ? 1 : 0) && pg.rows[0][1] === want.top[1].toLocaleString() && (!want.topPq || +pg.rows[0][6] === want.topPq[4]), { head: pg.head, rows: pg.rows, want, tableWidth: pg.wide });
  // 年を選ぶ（前の年）
  const y0 = want.y, yr = pg.years;
  await B.p.evaluate(y => { const s = document.querySelector('#npb-ai-strategy .pq-year select'); if (s) { s.value = String(y); s.onchange(); } }, y0 - 1); await B.W(300);
  const pg2 = await pageInfo(B), w2 = await B.p.evaluate(([id, y]) => { const Y = window.__tmEval('CUR_N').hrp.pc[String(y)], a = Y && Y.p[id]; return a ? { n: a.n, z: a.z ? a.z.reduce((u, v) => u + v, 0) : null } : null; }, [pick.id, y0 - 1]);
  const zh2 = pg2.hs.find(h => /コース別投球分布/.test(h)) || ''; const s2 = await shot(B, '#npb-ai-strategy .pq-year', 'new_pitcher_prev_year.png');
  T('PQUI-03', '年を選ぶと、その年の記録で描きなおす（前の年の球種構成・コース・表）', yr.length >= 2 && yr[0] === `${y0}年` && yr.includes(`${y0 - 1}年`) && (!w2 || zh2 === `コース別投球分布（${y0 - 1}年の公式戦・記録した${w2.z.toLocaleString()}球）`) && pg2.years[0] === `${y0}年`, { years: yr, prev: w2, zoneHead: zh2, heads: pg2.hs, shot: s2, note: w2 ? '' : 'この投手は前の年に投げていない' });
  await B.back(); await B.W(); await B.back(); await B.W();
  // 打者
  await B.card('打者戦略'); await B.W(); const Lb = await listInfo(B, 'b'), pb = Lb.find(x => x.id && x.n > 0 && x.mine === 0) || Lb.find(x => x.id && x.n > 0);
  await B.p.evaluate(i => document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i].click(), pb.i); await B.W(500); const pgb = await pageInfo(B);
  const wb = await B.p.evaluate(id => { const N = window.__tmEval('CUR_N'), y = N.S.y, Y = N.hrp.pc[String(y)], a = Y.b[id], M = (Y.bq || {})[id] || {}, s = [0, 0, 0, 0, 0, 0, 0]; for (const v of Object.values(M)) v.forEach((x, i) => { s[i] += x; }); return { y, n: a.n, z: a.z.reduce((u, v) => u + v, 0), s }; }, pb.id);
  const zb = pgb.hs.find(h => /見た球のコース/.test(h)) || '', tb = pgb.rows[pgb.rows.length - 1] || []; const s3 = await shot(B, '#npb-ai-strategy .pq-zone', 'new_batter_zone.png'), s4 = await shot(B, '#npb-ai-strategy .pq-tbl', 'new_batter_table.png');
  T('PQUI-04', '打者の画面：見た球の球種・コースが、その年の公式戦の全投球。球種別の打撃成績の表（合計が記録と同じ）',
    zb === `見た球のコース（${wb.y}年の公式戦・記録した${wb.z.toLocaleString()}球）` && wb.z > 0 && pgb.head[4] === '打率' && /合計/.test(tb[0]) && +tb[2] === wb.s[1] && +tb[3] === wb.s[2] && +tb[6] === wb.s[4], { batter: pb, zoneHead: zb, heads: pgb.hs, total: tb, want: wb, shots: [s3, s4] });
  await B.back(); await B.W(); await B.back(); await B.W();
  // 捕手（変えない）
  await B.card('捕手リード'); await B.W(); await B.p.evaluate(() => document.querySelector('#npb-ai-strategy .aiui-pcard').click()); await B.W(500); const pgc = await pageInfo(B);
  T('PQUI-05', process.env.PQ_C46 ? '捕手の画面：要求の配球イメージは修正46 で公式戦の全投球から描く（環境変数 PQ_C46 のとき）' : '捕手の画面（リード傾向・要求の配球イメージ）は前と同じ（捕手リードAIの記録から描く）', (process.env.PQ_C46 ? pgc.hs.some(h => /^主な配球イメージ（要求のコース・\d+年の公式戦・記録した[\d,]+球）$/.test(h)) : pgc.hs.some(h => /^主な配球イメージ（要求・保存中の\d+球）$/.test(h)) && !pgc.rows.length), { heads: pgc.hs, c46: !!process.env.PQ_C46 });
  await B.back(); await B.W(); await B.back(); await B.W();
  // 横に広い画面：右の詳細にも同じグラフと表
  await B.p.setViewportSize({ width: 1000, height: 800 }); await B.card('投手戦略'); await B.W(500);
  const wd = await B.p.evaluate(() => { const d = document.querySelector('#npb-ai-strategy .aiui-detail'); return d ? { hs: [...d.querySelectorAll('.aiui-h span')].map(e => e.textContent), tbl: !!d.querySelector('.pq-tbl'), btn: !!d.querySelector('.aiui-btn.wide') } : null; });
  await B.p.screenshot({ path: path.join(shotDir, 'new_wide_detail.png') });
  T('PQUI-06', '横に広い画面の右の詳細にも、全投球のコース別投球分布と球種別の表（「くわしく見る・編集」のボタンも残る）', wd && wd.hs.some(h => /^コース別投球分布（\d+年の公式戦・記録した[\d,]+球）$/.test(h)) && wd.tbl && wd.btn, { wide: wd, shot: 'new_wide_detail.png' });
  const errN = B.errs.slice(); await B.b.close();
  // 前の版：同じセーブ・同じ投手
  const O = await start(fOld); await O.open(); await O.card('投手戦略'); await O.W(); const Lo = await listInfo(O, 'p'), po = Lo.find(x => x.nm === pick.nm);
  let pgo = null; if (po) { await O.p.evaluate(i => document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i].click(), po.i); await O.W(500); pgo = await pageInfo(O); await shot(O, '#npb-ai-strategy .aiui-pcharts', 'old_pitcher_zone.png'); }
  await O.b.close();
  T('PQUI-07', '前の版は、同じ投手のコース別投球分布が「保存中の○球」（捕手リードAIの直近の試合の記録だけ）', pgo && pgo.hs.some(h => h === `コース別投球分布（保存中の${pick.mine}球）`), { old: pgo && pgo.hs, mine: pick.mine, shot: 'old_pitcher_zone.png' });
  T('PQUI-ERR', 'ブラウザのエラーがない（新しい版）', errN.length === 0, errN.slice(0, 4));
  console.log(`${R.filter(r => r.ok).length}/${R.length} PASS`); console.log('EXIT 0'); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack); T('PQUI-CRASH', '試験が最後まで動く', false, String(e && e.stack).slice(0, 800)); process.exit(1); });
