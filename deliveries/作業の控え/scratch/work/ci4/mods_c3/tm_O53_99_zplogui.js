// ---------------------------------------------------------------------------------------------
// 修正51（画面）：配球分析・捕手の配球イメージを、公式戦の全試合の一球記録（N.plog）から描く。絞り込みができる。
//  ・配球分析：上に「記録の範囲」の切りかえを置く。
//      「公式戦の全試合（全投球の記録）」…この版の一球記録。既定はこちら。
//      「捕手リードAIの保存中の試合」…これまでどおりの 1035 FINAL の画面（直近3試合・各600球まで）。中身・計算は変えない。
//    全試合の表示：13区画（投球割合・空振り÷スイング・被打率）・球種別の表・要求と実投球の比較・主な傾向・配球傾向サマリー。
//    絞り込み：年度・リーグ・守備球団・捕手・投手・打者・実投球の球種・打席・投球前カウント・回・走者・アウト・守備側点差・投球・打席結果、
//    対象位置（実投球・捕手の要求）、指標。
//  ・捕手の画面（AI戦略の捕手）：主な配球イメージ（要求のコース）を、年・投手・打者の左右・球種・カウント・走者で絞りこめる。13区画の割合も出す。
//  ・数えるだけで、1035 FINAL の記録・判断・乱数は変えない。主な傾向の文は、数えた割合から決めた規則で作る（AIの考えを作るものではない）。
// ---------------------------------------------------------------------------------------------
const PLOG_KN = { ball: 'ボール', strike: '見逃し', swing: '空振り', foul: 'ファウル', inplay: '打球', hbp: '死球' };
const PLOG_CN = { K: '三振', BB: '四球', HBP: '死球', '1B': '単打', '2B': '二塁打', '3B': '三塁打', HR: '本塁打', GO: 'ゴロアウト', FO: 'フライアウト', LO: 'ライナーアウト', ROE: '失策で出塁', BUNT: 'バント', SF: '犠飛', SH: '犠打', DP: '併殺打', FC: '野手選択' };
const PLOG_HIT = new Set(['1B', '2B', '3B', 'HR']);
const PLOG_NOAB = new Set(['BB', 'HBP', 'BUNT', 'SF', 'SH', 'IBB', 'CI']);
const PLOG_ZN = ['左高', '中高', '右高', '左中', '中央', '右中', '左低', '中低', '右低', '上外', '下外', '左外', '右外'];
const PLOG_RUN = ['走者なし', '一塁', '二塁', '一・二塁', '三塁', '一・三塁', '二・三塁', '満塁'];
const plogMonth = d => d == null ? null : Math.floor((num(d) % 360) / 30) + 1;
// 列の形に、試合ごとの球団の番号と、選手の番号の索引を足す（一度だけ）
function plogPrep(C) {
  if (C.prep) return C; const T = [], ti = new Map(), tix = id => { if (id == null) return -1; let i = ti.get(id); if (i == null) { i = T.length; T.push(id); ti.set(id, i); } return i; };
  C.gh = new Int8Array(C.g.length); C.ga = new Int8Array(C.g.length); C.gm = new Int8Array(C.g.length);
  C.g.forEach((G, i) => { C.gh[i] = tix(G.h); C.ga[i] = tix(G.a); C.gm[i] = num(plogMonth(G.d)); });
  C.teams = T; C.tix = ti; C.idx = new Map(C.id.map((v, i) => [v, i]));
  C.rkK = C.rk.map(s => String(s).split('/')[0]); C.rkC = C.rk.map(s => String(s).split('/')[1] || '');
  // 役割ごとの球数（球団つき）
  const P = C.P, A = C.A, cnt = { p: new Map(), c: new Map(), b: new Map() };
  for (let a = 0; a < C.na; a++) { const g = A.g[a], fld = A.bot[a] ? C.ga[g] : C.gh[g], bat = A.bot[a] ? C.gh[g] : C.ga[g], n = A.n[a];
    for (const [r, id, tm] of [['p', A.p[a], fld], ['c', A.c[a], fld], ['b', A.bt[a], bat]]) { if (id < 0) continue; const k = id * 64 + tm; cnt[r].set(k, (cnt[r].get(k) || 0) + n); } }
  C.cnt = cnt; C.prep = 1; return C;
}
// 絞り込み（f のキーは下の PLOG_FK）→ 1球ずつの判定
function plogPred(N, C, f) {
  plogPrep(C); const P = C.P, A = C.A, T = [];
  const fldOf = a => A.bot[a] ? C.ga[A.g[a]] : C.gh[A.g[a]], batOf = a => A.bot[a] ? C.gh[A.g[a]] : C.ga[A.g[a]];
  const id = v => { const i = C.idx.get(v); return i == null ? -9 : i; }, tm = v => { const i = C.tix.get(v); return i == null ? -9 : i; };
  if (f.lg) { const ok = new Int8Array(C.teams.length); C.teams.forEach((t, i) => { ok[i] = TEAM[t] && TEAM[t].lg === f.lg ? 1 : 0; }); T.push(i => ok[fldOf(P.pa[i])] === 1); }
  if (f.team) { const k = tm(f.team); T.push(i => fldOf(P.pa[i]) === k); }
  if (f.bteam) { const k = tm(f.bteam); T.push(i => batOf(P.pa[i]) === k); }
  if (f.c) { const k = id(f.c); T.push(i => A.c[P.pa[i]] === k); }
  if (f.p) { const k = id(f.p); T.push(i => A.p[P.pa[i]] === k); }
  if (f.b) { const k = id(f.b); T.push(i => A.bt[P.pa[i]] === k); }
  if (f.pitch) { const k = C.tp.indexOf(f.pitch); T.push(i => P.t[i] === k); }
  if (f.rpitch) { const k = C.tp.indexOf(f.rpitch); T.push(i => P.rt[i] === k); }
  if (f.side) { const k = f.side === 'L' ? 1 : 0; T.push(i => A.side[P.pa[i]] === k); }
  if (f.pth) { const L = new Int8Array(C.id.length); C.id.forEach((v, i) => { const p = N.L.players[v] || (v === 'ME' && N.me ? N.me.p : null); L[i] = p && p.th === 'L' ? 1 : 0; }); const k = f.pth === 'L' ? 1 : 0; T.push(i => L[A.p[P.pa[i]]] === k); }
  if (f.count) { const m = /^(\d)-(\d)$/.exec(f.count); if (m) { const b = +m[1], s = +m[2]; T.push(i => P.b[i] === b && P.s[i] === s); } else if (f.count === 's2') T.push(i => P.s[i] === 2); else if (f.count === 'adv') T.push(i => P.b[i] > P.s[i]); else if (f.count === 'first') T.push(i => P.b[i] === 0 && P.s[i] === 0); }
  if (f.inn) { const v = +f.inn; T.push(v >= 10 ? (i => A.inn[P.pa[i]] >= 10) : (i => A.inn[P.pa[i]] === v)); }
  if (f.innG) { const g = f.innG; T.push(i => { const v = A.inn[P.pa[i]]; return g === 'e' ? v <= 3 : g === 'm' ? v >= 4 && v <= 6 : g === 'l' ? v >= 7 && v <= 9 : v >= 10; }); }
  if (f.mask !== undefined && f.mask !== '') { const v = String(f.mask); if (/^\d$/.test(v)) { const k = +v; T.push(i => A.run[P.pa[i]] === k); } else if (v === 'on') T.push(i => A.run[P.pa[i]] > 0); else if (v === 'risp') T.push(i => (A.run[P.pa[i]] & 6) > 0); }
  if (f.outs !== undefined && f.outs !== '') { const k = +f.outs; T.push(i => A.outs[P.pa[i]] === k); }
  if (f.diff !== undefined && f.diff !== '') { const v = String(f.diff), lo = v === 'm4' ? -99 : v === 'p4' ? 4 : +v, hi = v === 'm4' ? -4 : v === 'p4' ? 99 : +v; T.push(i => { const d = A.diff[P.pa[i]]; return d >= lo && d <= hi; }); }
  if (f.bdiff !== undefined && f.bdiff !== '') { const v = String(f.bdiff); T.push(i => { const d = -A.diff[P.pa[i]]; return v === 'lead' ? d > 0 : v === 'tie' ? d === 0 : d < 0; }); }
  if (f.result) { const [kind, v] = String(f.result).split(':'); if (kind === 'k') { const ks = new Int8Array(64); C.rkK.forEach((x, j) => { ks[j] = x === v ? 1 : 0; }); T.push(i => ks[P.rk[i]] === 1); } else { const cs = new Int8Array(64); C.rkC.forEach((x, j) => { cs[j] = x === v ? 1 : 0; }); T.push(i => cs[P.rk[i]] === 1); } }
  if (f.month) { const k = +f.month; T.push(i => C.gm[A.g[P.pa[i]]] === k); }
  if (f.hl) T.push(i => P.z[i] < 13 && hrbHL(P.z[i]) === f.hl);
  if (f.io) T.push(i => P.z[i] < 13 && hrbIO(P.z[i], A.side[P.pa[i]] ? 'L' : 'R') === f.io);
  if (f.zone !== undefined && f.zone !== '') { const k = +f.zone; T.push(i => P.z[i] === k); }
  if (!T.length) return () => true; if (T.length === 1) return T[0];
  return i => { for (let k = 0; k < T.length; k++) if (!T[k](i)) return false; return true; };
}
// 数える：13区画（実投球 or 要求）・球種・スイング・空振り・打数・安打・要求の一致
function plogCount(C, pred, mode) {
  const P = C.P, z = new Array(13).fill(0), sw = new Array(13).fill(0), wh = new Array(13).fill(0), ab = new Array(13).fill(0), h = new Array(13).fill(0), type = {};
  const rq = new Array(13).fill(0), ac = new Array(13).fill(0); let n = 0, nReq = 0, sameZ = 0, sameTZ = 0, noZ = 0, games = new Set(), pas = 0, lastPa = -1;
  const isSw = C.rkK.map(k => k === 'swing' || k === 'foul' || k === 'inplay' ? 1 : 0), isWh = C.rkK.map(k => k === 'swing' ? 1 : 0), isAB = C.rkC.map(c => c && !PLOG_NOAB.has(c) ? 1 : 0), isH = C.rkC.map(c => PLOG_HIT.has(c) ? 1 : 0);
  for (let i = 0; i < C.np; i++) {
    if (!pred(i)) continue; const t = P.t[i], zz = mode === 'req' ? P.rz[i] : P.z[i], tt = mode === 'req' ? P.rt[i] : t; if (mode === 'req' && P.rt[i] >= 30) continue;
    n++; const a = P.pa[i]; if (a !== lastPa) { pas++; lastPa = a; games.add(C.A.g[a]); }
    const k = P.rk[i], s1 = isSw[k] || 0, w1 = isWh[k] || 0, ab1 = isAB[k] || 0, h1 = isH[k] || 0;
    if (zz < 13) { z[zz]++; sw[zz] += s1; wh[zz] += w1; ab[zz] += ab1; h[zz] += h1; } else noZ++;
    const tk = tt < 30 ? C.tp[tt] : '_'; const o = type[tk] || (type[tk] = { n: 0, sw: 0, wh: 0, ab: 0, h: 0, req: 0, ok: 0 }); o.n++; o.sw += s1; o.wh += w1; o.ab += ab1; o.h += h1;
    if (P.rt[i] < 30) { nReq++; if (P.rz[i] < 13) rq[P.rz[i]]++; if (P.z[i] < 13) ac[P.z[i]]++; if (P.rz[i] === P.z[i]) sameZ++; if (P.rz[i] === P.z[i] && P.rt[i] === t) { sameTZ++; o.ok++; } o.req++; }
  }
  return { n, z, sw, wh, ab, h, type, rq, ac, nReq, sameZ, sameTZ, noZ, games: games.size, pas };
}
const plogNm = (N, id) => { const p = N.L.players[id] || (id === 'ME' && N.me ? N.me.p : null); return p ? shortName(p) : (id || '—'); };
const plogTm = t => TEAM[t] ? TEAM[t].short : (t || '—');
// 13区画の格子（1035 FINAL の配球分析と同じ並び・同じ数の出し方）
function plogGrid(parent, R, metric, side) {
  const grid = aiuiE('div', 'aiheat', parent), vals = [];
  for (const i of [9, 0, 1, 2, 11, 3, 4, 5, 12, 6, 7, 8, 10]) {
    const v = metric === 'whiff' ? [R.wh[i], R.sw[i]] : metric === 'avg' ? [R.h[i], R.ab[i]] : [R.z[i], R.n], c = aiuiE('div', null, grid); c.style.gridArea = 'z' + i; vals.push([c, v]);
    aiuiE('small', null, c, side ? lvCourse(i, side) : PLOG_ZN[i]); aiuiE('strong', null, c, v[1] ? (metric === 'avg' ? (v[0] / v[1]).toFixed(3) : Math.round(100 * v[0] / v[1]) + '%') : '—'); aiuiE('small', null, c, v[0] + '／' + v[1]);
  }
  const ratio = vals.map(([, v]) => v[1] ? v[0] / v[1] : 0), mx = Math.max(1e-9, ...ratio); vals.forEach(([c, v], k) => { c.style.background = v[1] ? aiuiHeatCol(ratio[k] / mx, 0.92) : '#0e1d44'; c.classList.add('aiui-cell'); });
  const w = aiuiE('div', 'aiui-heatw'); grid.before(w); w.append(grid); aiuiScale(w); return w;
}
function plogSel(bar, label, opts, val, on, icon) {
  const lab = aiuiE('label', 'aiui-field', bar); if (icon) lab.insertAdjacentHTML('afterbegin', aiuiSvg(icon)); lab.append(label); const sel = aiuiE('select', null, lab);
  for (const [v, t] of opts) { const o = aiuiE('option', null, sel, t); o.value = v; } sel.value = val == null ? '' : String(val); if (sel.value !== (val == null ? '' : String(val))) sel.value = ''; sel.onchange = () => on(sel.value); return sel;
}
// ---- 配球分析：記録の範囲の切りかえと、全試合の表示 ----
const PLOG_ST = { src: 'all', f: {}, zoneMode: 'actual', metric: 'share', y: null, open: null };
const PLOG_CSS = `#npb-ai-strategy .zpl-hide{display:none!important}
#npb-ai-strategy .zpl-src{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--panel,#0c1834);border:1px solid var(--edge,#2a3d66);border-radius:12px;padding:4px;margin:.2rem 0 .7rem}
#npb-ai-strategy .zpl-src button{min-height:44px;border-radius:9px;border:0;background:transparent;color:#cfe0ff;font-weight:800;font-size:.86rem;line-height:1.25;padding:.35rem .4rem}
#npb-ai-strategy .zpl-src button[aria-pressed="true"]{background:linear-gradient(180deg,#1f8f4a,#14663a);color:#fff;box-shadow:0 0 0 1px rgba(92,255,138,.55) inset}
#npb-ai-strategy .zpl-src button small{display:block;font-weight:600;font-size:.7rem;color:inherit;opacity:.85}
#npb-ai-strategy .zpl-box .aiui-fbar{display:grid;gap:.45rem .5rem}
#npb-ai-strategy .zpl-clear{min-height:40px;margin:.2rem 0 .4rem;padding:.3rem .8rem;border-radius:9px;border:1px solid var(--edge,#2a3d66);background:#13234a;color:#dfe8ff;font-weight:700}
#npb-ai-strategy .zpl-cnt{font-weight:800;color:#5cff8a}
#npb-ai-strategy details.zpl-det>summary{min-height:44px;display:flex;align-items:center;gap:.4rem;cursor:pointer;font-weight:800;color:#e8f0ff;padding:.2rem .1rem}
#npb-ai-strategy .pq-zf{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7.4rem),1fr));gap:.4rem .5rem;margin:.3rem 0 .5rem}
#npb-ai-strategy .pq-zf label{display:grid;font-size:.78rem;color:#dfe8ff;font-weight:700}
#npb-ai-strategy .pq-zf select{min-height:40px}`;
function plogCss(dlg) { if (dlg && !dlg.querySelector('style[data-zpl]')) { const s = document.createElement('style'); s.dataset.zpl = '1'; s.textContent = PLOG_CSS; dlg.append(s); } }
{
  const _an = AIUI_VIEW.analysis; AIUI_VIEW.analysis = function (N, sc, dlg, pane, St) {
    try { _an.apply(this, arguments); } catch (e) { console.error('[plog] analysis(1035)', e); }
    try { plogAnalysis(N, dlg, pane); } catch (e) { console.error('[plog] analysis', e); }
  };
}
function plogAnalysis(N, dlg, pane) {
  plogCss(dlg); for (const o of pane.querySelectorAll(':scope>.zpl-src,:scope>.zpl-box')) o.remove();
  const keep = new Set([...pane.querySelectorAll(':scope>.aiui-mark,:scope>.aiui-lead')]);
  const sw = aiuiE('div', 'zpl-src'); sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', '記録の範囲');
  const after = [...keep].pop(); if (after) after.after(sw); else pane.prepend(sw);
  const box = aiuiE('div', 'zpl-box'); sw.after(box);
  const apply = () => { for (const b of sw.children) b.setAttribute('aria-pressed', String(b.dataset.v === PLOG_ST.src)); for (const ch of [...pane.children]) { if (keep.has(ch) || ch === sw || ch === box || ch.tagName === 'STYLE') continue; ch.classList.toggle('zpl-hide', PLOG_ST.src === 'all'); } box.hidden = PLOG_ST.src !== 'all'; if (PLOG_ST.src === 'all') plogDraw(N, box); else box.replaceChildren(); };
  for (const [v, t, s] of [['all', '公式戦の全試合', '全投球の記録'], ['ai', '捕手リードAIの保存中の試合', '直近3試合・各600球まで']]) { const b = aiuiE('button', null, sw, t); b.type = 'button'; b.dataset.v = v; aiuiE('small', null, b, s); b.onclick = () => { if (PLOG_ST.src === v) return; PLOG_ST.src = v; apply(); }; }
  apply();
}
function plogDraw(N, box) {
  box.replaceChildren(); const ys = plogYears(N), y0 = num(N.S && N.S.y);
  if (!ys.length) { const P = aiuiPanel(box, '公式戦の全試合の記録', 'grid'); aiuiE('p', 'aiui-note', P, 'まだ記録がありません。この版で公式戦を進めると、すべての試合の投球が1球ずつ記録されます（自分の球団の試合も、ほかの球団どうしの試合も）。'); return; }
  const y = ys.includes(PLOG_ST.y) ? PLOG_ST.y : (ys.includes(y0) ? y0 : ys[0]); PLOG_ST.y = y;
  const C = plogPrep(plogCols(N, y)), f = PLOG_ST.f, set = (k, v) => { if (v === '' || v == null) delete f[k]; else f[k] = v; plogDraw(N, box); };
  // 絞り込みの欄
  const nF = Object.keys(f).length, det = aiuiE('details', 'zpl-det', box); det.open = PLOG_ST.open != null ? PLOG_ST.open : nF > 0; det.ontoggle = () => { PLOG_ST.open = det.open; };
  aiuiE('summary', null, det, `絞り込み（${nF ? `${nF}つの条件` : '条件なし'}・対象位置 ${PLOG_ST.zoneMode === 'req' ? '捕手の要求' : '実投球'}）`);
  const bar = aiuiE('div', 'aifilters aiui-fbar', det);
  plogSel(bar, '年度', ys.map(v => [String(v), `${v}年`]), y, v => { PLOG_ST.y = +v; plogDraw(N, box); }, 'cal');
  plogSel(bar, 'リーグ', [['', 'すべて'], ...[...new Set(C.teams.map(t => TEAM[t] && TEAM[t].lg).filter(Boolean))].map(l => [l, l === 'C' ? 'セ・リーグ' : l === 'P' ? 'パ・リーグ' : l])], f.lg, v => set('lg', v), 'flag');
  plogSel(bar, '守備球団', [['', 'すべて'], ...C.teams.filter(t => TEAM[t]).map(t => [t, plogTm(t)])], f.team, v => { delete f.c; delete f.p; set('team', v); }, 'flag');
  const role = (r, tmK) => { const m = new Map(); for (const [k, n] of C.cnt[r]) { const id = Math.floor(k / 64), tm = k % 64; if (tmK && C.teams[tm] !== tmK) continue; m.set(id, (m.get(id) || 0) + n); } return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([i, n]) => [C.id[i], `${plogNm(N, C.id[i])}（${n.toLocaleString()}球）`]); };
  plogSel(bar, '捕手', [['', 'すべて'], ...role('c', f.team)], f.c, v => set('c', v));
  plogSel(bar, '投手', [['', 'すべて'], ...role('p', f.team)], f.p, v => set('p', v));
  plogSel(bar, '打者', [['', 'すべて'], ...role('b', f.bteam || null)], f.b, v => set('b', v));
  plogSel(bar, '実投球の球種', [['', 'すべて'], ...C.tp.map(t => [t, PT_N[t] || t])], f.pitch, v => set('pitch', v));
  plogSel(bar, '打席', [['', '左右両方'], ['R', '右打席'], ['L', '左打席']], f.side, v => set('side', v));
  plogSel(bar, '投球前カウント', [['', 'すべて'], ...HRP_COUNTS.map(k => [k, `${k[0]}ボール${k[2]}ストライク`]), ['s2', '2ストライク'], ['adv', '打者有利（ボール＞ストライク）']], f.count, v => set('count', v));
  plogSel(bar, '回', [['', 'すべて'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [String(i), `${i}回`]), ['10', '延長（10回〜）']], f.inn, v => set('inn', v));
  plogSel(bar, '走者', [['', 'すべて'], ...PLOG_RUN.map((t, i) => [String(i), t]), ['on', '走者あり'], ['risp', '得点圏']], f.mask, v => set('mask', v));
  plogSel(bar, 'アウト', [['', 'すべて'], ['0', '0アウト'], ['1', '1アウト'], ['2', '2アウト']], f.outs, v => set('outs', v));
  plogSel(bar, '守備側点差', [['', 'すべて'], ['m4', '4点以上負け'], ['-3', '3点負け'], ['-2', '2点負け'], ['-1', '1点負け'], ['0', '同点'], ['1', '1点勝ち'], ['2', '2点勝ち'], ['3', '3点勝ち'], ['p4', '4点以上勝ち']], f.diff, v => set('diff', v));
  const kOpts = [...new Set(C.rkK)].filter(Boolean).map(k => [`k:${k}`, `投球：${PLOG_KN[k] || k}`]), cOpts = [...new Set(C.rkC)].filter(Boolean).map(c => [`c:${c}`, `打席：${PLOG_CN[c] || c}`]);
  plogSel(bar, '投球・打席結果', [['', 'すべて'], ...kOpts, ...cOpts], f.result, v => set('result', v));
  plogSel(bar, '対象位置', [['actual', '実投球'], ['req', '捕手の要求']], PLOG_ST.zoneMode, v => { PLOG_ST.zoneMode = v || 'actual'; plogDraw(N, box); });
  plogSel(bar, '指標', [['share', '投球割合'], ['whiff', '空振り／スイング'], ['avg', '被打率']], PLOG_ST.metric, v => { PLOG_ST.metric = v || 'share'; plogDraw(N, box); });
  if (Object.keys(f).length) { const b = aiuiE('button', 'zpl-clear', det, '絞り込みをすべて解除'); b.type = 'button'; b.onclick = () => { for (const k of Object.keys(f)) delete f[k]; plogDraw(N, box); }; }
  // 数える
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0, pred = plogPred(N, C, f), mode = PLOG_ST.zoneMode, R = plogCount(C, pred, mode), RA = mode === 'req' ? plogCount(C, pred, 'actual') : R;
  const Y = N.plog.y[String(y)], on = Y && Y.on;
  const T = aiuiE('div', 'aiui-tiles', box);
  for (const [ic, k, v, u] of [['ball', mode === 'req' ? '要求の記録がある球' : '対象の投球', R.n, '球'], ['layers', '打席', R.pas, '打席'], ['cal', '試合', R.games, '試合']]) { const c = aiuiE('div', null, T); c.innerHTML = aiuiSvg(ic); const d = aiuiE('div', null, c); aiuiE('small', null, d, k); const b = aiuiE('b', null, d, v.toLocaleString()); aiuiE('em', null, b, u); }
  aiuiE('p', 'aiui-note', box, `${y}年の公式戦の全試合（記録した ${C.np.toLocaleString()}球・${C.g.length.toLocaleString()}試合）から数えています。${on && on.part ? `この年は、この版にした日${on.day != null ? `（${tmDayLabel(on.day)}）` : ''}からの記録です（それより前の試合は入っていません）。` : ''}`);
  // 13区画
  const side = f.side || null;
  const P1 = aiuiPanel(box, `捕手から見た13区画（${mode === 'req' ? '捕手の要求' : '実投球'}）`, 'grid');
  aiuiE('p', 'aiui-note', P1, `${side === 'R' ? '右打者　画面左が内角' : side === 'L' ? '左打者　画面右が内角' : '左右両打席　画面左右は捕手視点'}　対象 ${R.n.toLocaleString()}球。${PLOG_ST.metric === 'whiff' ? '数は 空振り／スイング。' : PLOG_ST.metric === 'avg' ? '数は 安打／打数（打席の最後の球のコース）。' : '数は その区画の球数／対象の球数。'}色が赤いほど高い。`);
  plogGrid(P1, R, PLOG_ST.metric, side);
  if (R.noZ) aiuiE('p', 'aiui-note', P1, `コースの記録がない球：${R.noZ.toLocaleString()}球（区画には入れていません）。`);
  if (PLOG_ST.metric === 'avg') aiuiE('p', 'aiui-note', P1, '被打率：打席の最後の球の結果から数える。四球・死球・バントは打数に入れない。犠飛は一球の記録ではフライアウトと区別できないため、打数に入る（公式の打率とは少しずれることがある）。');
  // 球種別
  const P2 = aiuiPanel(box, `球種別 投球割合・空振り率（${mode === 'req' ? '要求の球種' : '実投球の球種'}）`, 'ball');
  const ts = Object.entries(R.type).sort((a, b) => b[1].n - a[1].n);
  if (ts.length) aiuiTbl(P2, ['球種', '球数', '割合', '空振り／スイング', '被打率', '要求どおり'], ts.map(([t, o]) => [`<i style="background:${aiuiPc(t)}"></i>${t === '_' ? '球種の記録なし' : (PT_N[t] || t)}`, o.n.toLocaleString(), aiuiF(o.n, R.n), aiuiF(o.wh, o.sw), o.ab ? (o.h / o.ab).toFixed(3) : '—', o.req ? aiuiF(o.ok, o.req) : '—']), true);
  else aiuiE('p', 'aiui-note', P2, '対象の投球がありません。');
  aiuiE('p', 'aiui-note', P2, '要求どおり：捕手の要求と、実際の投球の球種・区画がどちらも同じだった割合（要求の記録がある球のうち）。');
  // 要求と実投球の比較
  const P3 = aiuiPanel(box, '要求と実投球の比較（13区画）', 'grid');
  if (RA.nReq) {
    const g = aiuiE('div', 'aiui-cmp', P3), a = aiuiE('div', null, g); aiuiE('span', 'aiui-pill', a, '捕手の要求'); aiuiZoneCanvas(a, RA.rq, { w: 130, h: 110, m: 0.25 }); aiuiE('div', 'aiui-arrow', g, '⇄');
    const b = aiuiE('div', null, g); aiuiE('span', 'aiui-pill g', b, '実投球'); aiuiZoneCanvas(b, RA.ac, { w: 130, h: 110, m: 0.25 });
    const m = aiuiE('div', 'aiui-match', P3); aiuiE('span', null, m, '区画の一致率'); aiuiE('b', null, m, aiuiF(RA.sameZ, RA.nReq)); aiuiE('small', null, m, `（${RA.sameZ.toLocaleString()}／${RA.nReq.toLocaleString()}球）`);
    aiuiE('p', 'aiui-note', P3, `球種と区画がどちらも要求どおり：${aiuiF(RA.sameTZ, RA.nReq)}（${RA.sameTZ.toLocaleString()}球）。要求の記録がない球（${(RA.n - RA.nReq).toLocaleString()}球）は比べていません。`);
  } else aiuiE('p', 'aiui-note', P3, '要求の記録がある投球がありません。');
  // 主な傾向（数えた割合から決めた規則で作る文）・サマリー
  const z = RA.z, n = RA.n, sh = k => k.reduce((s, i) => s + z[i], 0), st = num(RA.type.st && RA.type.st.n), types = Object.entries(RA.type).filter(([t]) => t !== 'st' && t !== '_').sort((a, b) => b[1].n - a[1].n);
  const P4 = aiuiPanel(box, '主な傾向・分析（実投球）', 'clip'), ul = aiuiE('ul', 'aiui-checks', P4), add = t => aiuiE('li', null, ul, t);
  if (n) {
    const out = sh([11, 12]) / n, ctr = z[4] / n, lo = sh([6, 7, 8]) / n, hi = sh([0, 1, 2]) / n;
    if (out >= 0.18) add(`外角（左外・右外）の投球が多く（${aiuiF(sh([11, 12]), n)}）、外を広く使う組み立て。`); else if (out <= 0.08) add(`外角（左外・右外）のボール球は少なめ（${aiuiF(sh([11, 12]), n)}）。ゾーンで勝負する組み立て。`);
    if (st / n >= 0.45) add(`ストレート中心（${aiuiF(st, n)}）で、変化球は${types.slice(0, 2).map(q => PT_N[q[0]] || q[0]).join('・') || '少なめ'}が主軸。`); else add(`変化球が多く（${aiuiF(n - st, n)}）、${types.slice(0, 2).map(q => PT_N[q[0]] || q[0]).join('・')}が主軸。`);
    if (ctr <= 0.04) add(`真ん中への投球が少なく（${aiuiF(z[4], n)}）、失投のリスクを抑えている。`); else if (ctr >= 0.1) add(`真ん中への投球がやや多い（${aiuiF(z[4], n)}）。`);
    if (lo - hi >= 0.05) add(`低め（${aiuiF(sh([6, 7, 8]), n)}）が高め（${aiuiF(sh([0, 1, 2]), n)}）より多い。`); else if (hi - lo >= 0.05) add(`高め（${aiuiF(sh([0, 1, 2]), n)}）が低め（${aiuiF(sh([6, 7, 8]), n)}）より多い。`);
    if (RA.nReq) add(`捕手の要求した区画に投げられたのは${aiuiF(RA.sameZ, RA.nReq)}。`);
  } else add('対象の投球がありません。');
  aiuiE('p', 'aiui-note', P4, '文は、上の数えた割合から決まった規則で作っています（捕手リードAIの判断理由ではありません）。');
  const S2 = aiuiE('section', 'aiui-sum', box), sh2 = aiuiE('div', 'aiui-sumh', S2); sh2.innerHTML = aiuiSvg('target') + '<span>配球傾向サマリー</span>';
  for (const [k, v] of [['外角比率', sh([11, 12])], ['低め比率', sh([6, 7, 8])], ['高め比率', sh([0, 1, 2])], ['中央比率', z[4]], ['変化球比率', n - st]]) { const c = aiuiE('div', null, S2); aiuiE('small', null, c, k); aiuiE('b', null, c, aiuiF(v, n)); }
  box.dataset.ms = t0 ? String(Math.round(performance.now() - t0)) : '';
}
// ---- 捕手の画面：主な配球イメージの絞り込み ----
const PQC_ST = new Map(); // 捕手ごとの絞り込み（画面を開いている間）
{
  const _pd = pqcDraw; pqcDraw = function (N, box, p, yPick) {
    try { if (plogYears(N).length) return plogCatcher(N, box, p, yPick, _pd); } catch (e) { console.error('[plog] catcher', e); }
    return _pd.apply(this, arguments);
  };
}
function plogCatcher(N, box, p, yPick, fallback) {
  const st = PQC_ST.get(p.id) || { y: null, f: {}, mode: 'req' }; PQC_ST.set(p.id, st); if (yPick != null) st.y = yPick;
  const y0 = num(N.S && N.S.y), ysL = plogYears(N).filter(y => { const C = plogCols(N, y); if (!C) return false; plogPrep(C); const i = C.idx.get(p.id); if (i == null) return false; for (const k of C.cnt.c.keys()) if (Math.floor(k / 64) === i) return true; return false; });
  const ysQ = typeof pqcYears === 'function' ? pqcYears(N, p.id) : [], ys = [...new Set([...ysL, ...ysQ, y0])].sort((a, b) => b - a);
  const y = st.y != null && ys.includes(st.y) ? st.y : (ysL.includes(y0) || ysQ.includes(y0) || !ys.length ? y0 : ys[0]); st.y = y;
  if (!ysL.includes(y)) { // この年は一球記録がない：これまでの集計（修正46）で描き、絞り込みはできないと書く
    fallback(N, box, p, y); const sel = box.querySelector('.pq-year select');
    if (!sel && ys.length > 1) { const lab = aiuiE('label', 'aiui-field pq-year', null, '年 '), s2 = aiuiE('select', null, lab); for (const v of ys) { const o = aiuiE('option', null, s2, `${v}年`); o.value = String(v); } s2.value = String(y); s2.onchange = () => { st.y = +s2.value; pqcDraw(N, box, p, st.y); }; box.prepend(lab); }
    else if (sel) sel.onchange = () => { st.y = +sel.value; pqcDraw(N, box, p, st.y); };
    aiuiE('p', 'aiui-note', box, `${y}年は公式戦の一球記録（修正51）がないため、絞り込みはできません（要求の集計だけを出しています）。`); return;
  }
  box.replaceChildren(); plogCss(box.closest('#npb-ai-strategy'));
  const C = plogPrep(plogCols(N, y)), f = st.f, redraw = () => plogCatcher(N, box, p, null, fallback), set = (k, v) => { if (v === '' || v == null) delete f[k]; else f[k] = v; redraw(); };
  const fb = aiuiE('div', 'pq-zf', box), sel = (lab, opts, val, on) => { const l = aiuiE('label', null, fb, lab), s = aiuiE('select', null, l); for (const [v, t] of opts) { const o = aiuiE('option', null, s, t); o.value = v; } s.value = val == null ? '' : String(val); if (s.value !== (val == null ? '' : String(val))) s.value = ''; s.onchange = () => on(s.value); return s; };
  sel('年', ys.map(v => [String(v), `${v}年`]), y, v => { st.y = +v; redraw(); });
  const ci = C.idx.get(p.id), pm = new Map(); { const A = C.A; for (let a = 0; a < C.na; a++) if (A.c[a] === ci) pm.set(A.p[a], (pm.get(A.p[a]) || 0) + A.n[a]); }
  sel('投手', [['', 'すべて'], ...[...pm.entries()].sort((a, b) => b[1] - a[1]).map(([i, n]) => [C.id[i], `${plogNm(N, C.id[i])}（${n.toLocaleString()}球）`])], f.p, v => set('p', v));
  sel('打者の打席', [['', '左右両方'], ['R', '右打席'], ['L', '左打席']], f.side, v => set('side', v));
  sel('要求の球種', [['', 'すべて'], ...C.tp.map(t => [t, PT_N[t] || t])], f.rpitch, v => set('rpitch', v));
  sel('カウント', [['', 'すべて'], ...HRP_COUNTS.map(k => [k, `${k[0]}-${k[2]}`]), ['s2', '2ストライク'], ['adv', '打者有利']], f.count, v => set('count', v));
  sel('走者', [['', 'すべて'], ['0', '走者なし'], ['on', '走者あり'], ['risp', '得点圏']], f.mask, v => set('mask', v));
  sel('対象', [['req', '捕手の要求'], ['actual', '実投球']], st.mode, v => { st.mode = v || 'req'; redraw(); });
  if (Object.keys(f).length) { const b = aiuiE('button', 'zpl-clear', box, '絞り込みを解除'); b.type = 'button'; b.onclick = () => { st.f = {}; redraw(); }; }
  const pred0 = plogPred(N, C, Object.assign({}, f, { c: p.id })), mode = st.mode, R = plogCount(C, pred0, mode);
  // 球種構成（ドーナツ）
  const parts = aiuiTop5(Object.entries(R.type).filter(([t]) => t !== '_').map(([t, o]) => [t, o.n]).sort((a, b) => b[1] - a[1]));
  aiuiH(box, `${mode === 'req' ? '要求球' : '実投球'}の球種（${y}年の公式戦・${R.n.toLocaleString()}球）`, null); const g = aiuiE('div', 'aiui-zrow', box);
  if (R.n) { aiuiDonut(g, parts, R.n.toLocaleString() + '球'); aiuiLegend(g, parts); } else aiuiE('p', 'aiui-note', g, '条件に合う投球がありません。');
  // 主な配球イメージ（球種ごとの重ね描き）＋13区画の割合
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const tz = {}; { const P = C.P; for (let i = 0; i < C.np; i++) { if (!pred0(i)) continue; const tt = mode === 'req' ? P.rt[i] : P.t[i], zz = mode === 'req' ? P.rz[i] : P.z[i]; if (tt >= 30 || zz >= 13) continue; const t = C.tp[tt]; (tz[t] || (tz[t] = new Array(13).fill(0)))[zz]++; } }
  aiuiH(box, `主な配球イメージ（${mode === 'req' ? '要求' : '実投球'}のコース・${y}年の公式戦・${R.z.reduce((s, v) => s + v, 0).toLocaleString()}球）`, null); const g2 = aiuiE('div', 'aiui-zrow pq-zone', box);
  aiuiZoneCanvas(g2, new Array(13).fill(0), { w: 150, h: 170, layers: parts.filter(q => q[0] !== 'other').map(([t]) => [hex(aiuiPc(t)), (tz[t] || new Array(13).fill(0)).slice()]) });
  if (R.n) aiuiLegend(g2, parts);
  aiuiH(box, `13区画の割合（${mode === 'req' ? '要求' : '実投球'}）`, null); plogGrid(box, R, 'share', f.side || null);
  // 球種別
  const ts = Object.entries(R.type).filter(([t]) => t !== '_').sort((a, b) => b[1].n - a[1].n);
  if (ts.length) { const rows = ts.map(([t, o]) => [`<i style="background:${aiuiPc(t)}"></i>${aiuiPt(t)}`, o.n.toLocaleString(), aiuiF(o.n, R.n), o.req ? aiuiF(o.ok, o.req) : '—']); rows.push(['<b>合計</b>', R.n.toLocaleString(), R.n ? '100%' : '—', aiuiF(R.sameTZ, R.nReq)]); const T = aiuiTbl(box, ['球種', mode === 'req' ? '要求' : '投球', '割合', '要求どおり'], rows, true); T.classList.add('pq-tbl'); }
  aiuiE('p', 'aiui-note', box, `公式戦の全試合の一球記録から数えています（この捕手が受けた球）。要求は捕手リードAIの「捕手の要求球」（修正46 と同じ）。要求どおり：実際の投球の球種と区画が要求と同じだった割合。`);
  const Y = N.plog.y[String(y)]; if (Y && Y.on && Y.on.part) aiuiE('p', 'aiui-note', box, `${y}年の一球記録は、この版にした日${Y.on.day != null ? `（${tmDayLabel(Y.on.day)}）` : ''}からです。`);
}
if (typeof window !== 'undefined') window.__plogui = { pred: (y, f) => { try { const C = plogPrep(plogCols(CUR_N, y)); return plogCount(C, plogPred(CUR_N, C, f || {}), 'actual'); } catch (e) { return null; } } };
