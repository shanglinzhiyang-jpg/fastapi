// ---------------------------------------------------------------------------------------------
// 修正50：本塁打分析の「本塁打の球のコース」「方向と飛距離」を絞りこめるようにする（チーム全体・打者1人のどちらの画面も）
//  ・2つの図の上に絞り込みの欄を置く。選んだ条件は2つの図の両方にかかる（ほかの表・傾向の文はこれまでどおり全部の本塁打）。
//    条件：球種・投手の左右・打者の打席・カウント・コースの高さ・内外・方向・飛距離・回・走者・アウト・打つ前の点差・場面・相手球団・月・球場・
//    ラッキーゾーン／空調。
//  ・コース別の本塁打率（見た球1000球あたり）：絞り込んだときの母数（見た球）は、公式戦の全試合の一球記録（修正51）から同じ条件で数える。
//    一球の記録で決められない条件（方向・飛距離・場面・球場・ラッキーゾーン／空調）を選んだとき、
//    またはその年の一球記録がないときは、率を「—」にして理由を書く（作った数は出さない）。
//  ・本塁打の記録・数え方・試合の進み方は変えない。
// ---------------------------------------------------------------------------------------------
const HRBF_ST = { f: {}, open: null };
function hrbfOpp(N, r) { const m = String(r[0]).split('-'); if (m.length >= 5 && TEAM[m[3]] && TEAM[m[4]]) return r[3] ? m[4] : m[3]; const p = hrbP(N, r[7]); return p ? p.team : null; }
function hrbfDistBin(d) { return d < 100 ? '0' : d < 110 ? '100' : d < 120 ? '110' : d < 130 ? '120' : d < 140 ? '130' : '140'; }
const HRBF_DIST = [['0', '〜99m'], ['100', '100m台'], ['110', '110m台'], ['120', '120m台'], ['130', '130m台'], ['140', '140m〜']];
const HRBF_PITCH = new Set(['t', 'count', 'hl', 'io']); // 1球の記録が要る条件
const HRBF_NOLOG = { dir: '方向', dist: '飛距離', kind: '場面', park: '球場', help: 'ラッキーゾーン／空調' }; // 一球記録では母数を決められない条件
function hrbfTest(N, r, f) {
  const p = hrbP(N, r[7]);
  for (const k of Object.keys(f)) {
    const v = f[k]; if (v === '' || v == null) continue;
    if (HRBF_PITCH.has(k) && !r[19]) return false;
    switch (k) {
      case 't': if (r[9] !== v) return false; break;
      case 'pth': if (((p && p.th) || 'R') !== v) return false; break;
      case 'side': if ((r[18] || 'R') !== v) return false; break;
      case 'count': if (v === 's2' ? r[15] !== 2 : v === 'adv' ? !(r[14] > r[15]) : `${r[14]}-${r[15]}` !== v) return false; break;
      case 'hl': if (r[11] == null || hrbHL(r[11]) !== v) return false; break;
      case 'io': if (r[11] == null || hrbIO(r[11], r[18]) !== v) return false; break;
      case 'dir': if (hrbPull(r) !== v) return false; break;
      case 'dist': if (!Array.isArray(r[22]) || hrbfDistBin(num(r[22][0])) !== v) return false; break;
      case 'innG': { const i = num(r[2]); if (!(v === 'e' ? i <= 3 : v === 'm' ? i >= 4 && i <= 6 : v === 'l' ? i >= 7 && i <= 9 : i >= 10)) return false; break; }
      case 'run': { const m = num(r[5]); if (!(v === '0' ? m === 0 : v === 'on' ? m > 0 : v === 'risp' ? (m & 6) > 0 : m === 7)) return false; break; }
      case 'outs': if (num(r[4]) !== +v) return false; break;
      case 'bdiff': { const d = num(r[6]); if (!(v === 'lead' ? d > 0 : v === 'tie' ? d === 0 : d < 0)) return false; break; }
      case 'kind': if (!hrbKind(r).includes(v)) return false; break;
      case 'opp': if (hrbfOpp(N, r) !== v) return false; break;
      case 'month': if (plogMonth(r[1]) !== +v) return false; break;
      case 'park': if (!(r[23] && r[23].pk === v)) return false; break;
      case 'help': { const lz = !!(r[23] && r[23].in === 'lz'), ac = !!(r[23] && r[23].ac && r[23].ac.help); if (!(v === 'lz' ? lz : v === 'ac' ? ac : !lz && !ac)) return false; break; }
    }
  }
  return true;
}
// 一球記録の絞り込みの形に直す（打者側の条件）
function hrbfToPlog(f) {
  const o = {}; if (f.t) o.pitch = f.t; if (f.pth) o.pth = f.pth; if (f.side) o.side = f.side;
  if (f.count) o.count = f.count; if (f.hl) o.hl = f.hl; if (f.io) o.io = f.io; if (f.innG) o.innG = f.innG; if (f.run) o.mask = f.run === '7' ? '7' : f.run; if (f.outs !== undefined && f.outs !== '') o.outs = f.outs;
  if (f.bdiff) o.bdiff = f.bdiff; if (f.opp) o.team = f.opp; if (f.month) o.month = f.month; return o;
}
{
  const _vg = hrbViewGroup; hrbViewGroup = function (N, pane, s, go) {
    const ret = _vg.apply(this, arguments);
    try { hrbfAttach(N, pane, s); } catch (e) { console.error('[hrbf]', e); }
    return ret;
  };
}
function hrbfAttach(N, pane, s) {
  const G2 = [...pane.querySelectorAll(':scope>.aiui-2')].find(g => /本塁打の球のコース/.test((g.querySelector('.aiui-h') || {}).textContent || '')); if (!G2) return;
  const dlg = pane.closest('#npb-ai-strategy'); if (typeof plogCss === 'function') plogCss(dlg);
  const S = N.S, y0 = num(S && S.y), y = num(s.y) || y0, team = hrbMyTeam(N); if (!team) return;
  const ALL = hrbRecs(N, y, team), isB = s.v === 'bat', L0 = isB ? ALL.filter(r => r[8] === s.id) : ALL;
  const wrap = aiuiE('section', 'aiui-panel hrbf'); G2.before(wrap); const out = aiuiE('div'); G2.after(out);
  const draw = () => {
    wrap.replaceChildren(); out.replaceChildren(); const f = HRBF_ST.f, set = (k, v) => { if (v === '' || v == null) delete f[k]; else f[k] = v; draw(); };
    aiuiH(wrap, 'コース・方向と飛距離の絞り込み', 'search');
    const nF = Object.keys(f).filter(k => f[k] !== '' && f[k] != null).length, det = aiuiE('details', 'zpl-det', wrap); det.open = HRBF_ST.open != null ? HRBF_ST.open : nF > 0; det.ontoggle = () => { HRBF_ST.open = det.open; };
    aiuiE('summary', null, det, `条件を選ぶ（${nF ? `${nF}つの条件` : '条件なし'}）`);
    const bar = aiuiE('div', 'aifilters aiui-fbar', det), wp = L0.filter(r => r[19]);
    const uniq = (list, fn) => [...new Set(list.map(fn).filter(v => v != null && v !== ''))];
    plogSel(bar, '球種', [['', 'すべて'], ...uniq(wp, r => r[9]).map(t => [t, PT_N[t] || t])], f.t, v => set('t', v), 'ball');
    plogSel(bar, '投手', [['', '左右両方'], ['R', '右投手'], ['L', '左投手']], f.pth, v => set('pth', v));
    if (!isB) plogSel(bar, '打者の打席', [['', '左右両方'], ['R', '右打席'], ['L', '左打席']], f.side, v => set('side', v));
    plogSel(bar, 'カウント', [['', 'すべて'], ...HRP_COUNTS.map(k => [k, `${k[0]}ボール${k[2]}ストライク`]), ['s2', '2ストライク'], ['adv', '打者有利']], f.count, v => set('count', v));
    plogSel(bar, 'コースの高さ', [['', 'すべて'], ['高め', '高め'], ['真ん中の高さ', '真ん中の高さ'], ['低め', '低め']], f.hl, v => set('hl', v));
    plogSel(bar, 'コースの内外', [['', 'すべて'], ['内角', '内角'], ['真ん中', '真ん中'], ['外角', '外角']], f.io, v => set('io', v));
    plogSel(bar, '方向', [['', 'すべて'], ['引っぱり', '引っぱり'], ['センター', 'センター'], ['流し打ち', '流し打ち']], f.dir, v => set('dir', v), 'target');
    plogSel(bar, '飛距離', [['', 'すべて'], ...HRBF_DIST], f.dist, v => set('dist', v));
    plogSel(bar, '回', [['', 'すべて'], ['e', '序盤（1〜3回）'], ['m', '中盤（4〜6回）'], ['l', '終盤（7〜9回）'], ['x', '延長（10回〜）']], f.innG, v => set('innG', v));
    plogSel(bar, '走者', [['', 'すべて'], ['0', '走者なし'], ['on', '走者あり'], ['risp', '得点圏'], ['7', '満塁']], f.run, v => set('run', v));
    plogSel(bar, 'アウト', [['', 'すべて'], ['0', '0アウト'], ['1', '1アウト'], ['2', '2アウト']], f.outs, v => set('outs', v));
    plogSel(bar, '打つ前の点差', [['', 'すべて'], ['lead', 'リード'], ['tie', '同点'], ['behind', 'ビハインド']], f.bdiff, v => set('bdiff', v));
    plogSel(bar, '場面', [['', 'すべて'], ...['同点', '勝ち越し', '逆転', 'サヨナラ', '追加点', '反撃', '満塁', '初球'].map(k => [k, k])], f.kind, v => set('kind', v));
    plogSel(bar, '相手球団', [['', 'すべて'], ...uniq(L0, r => hrbfOpp(N, r)).filter(t => TEAM[t]).map(t => [t, TEAM[t].short])], f.opp, v => set('opp', v), 'flag');
    plogSel(bar, '月', [['', 'すべて'], ...uniq(L0, r => plogMonth(r[1])).sort((a, b) => a - b).map(m => [String(m), `${m}月`])], f.month, v => set('month', v), 'cal');
    plogSel(bar, '球場', [['', 'すべて'], ...uniq(L0, r => r[23] && r[23].pk).map(k => [k, k])], f.park, v => set('park', v));
    plogSel(bar, 'ラッキーゾーン・空調', [['', 'すべて'], ['lz', 'ラッキーゾーン'], ['ac', '空調で入った'], ['none', 'どちらでもない']], f.help, v => set('help', v));
    const act = Object.keys(f).filter(k => f[k] !== '' && f[k] != null);
    if (!act.length) { G2.classList.remove('zpl-hide'); aiuiE('p', 'aiui-note', wrap, `条件を選ぶと、下の2つの図（コース・方向と飛距離）がその本塁打だけになります（全${L0.length}本）。`); return; }
    const L = L0.filter(r => hrbfTest(N, r, f)); G2.classList.add('zpl-hide');
    const c = aiuiE('p', 'aiui-note', wrap); c.append('絞り込み：'); aiuiE('span', 'zpl-cnt', c, `${L.length}本`); c.append(`／全${L0.length}本`);
    const b = aiuiE('button', 'zpl-clear', wrap, '絞り込みをすべて解除'); b.type = 'button'; b.onclick = () => { for (const k of Object.keys(f)) delete f[k]; draw(); };
    // 2つの図（もとの画面と同じ部品で、絞りこんだ本塁打だけを描く）
    const G = aiuiE('div', 'aiui-2', out), wl = L.filter(r => r[19]);
    { const P = aiuiPanel(G, `本塁打の球のコース（捕手から見た位置・${wl.length}本）`, 'grid'), z = aiuiE('div', 'aiui-zrow', P); hrbSpots(z, wl); const parts = aiuiTop5(aiuiTypes(wl, r => r[9])); if (parts.length) aiuiLegend(z, parts, { n: 1 });
      if (L.length > wl.length) aiuiE('p', 'aiui-note', P, `1球の記録がない本塁打（${L.length - wl.length}本）は、コースの図に入れていません。`);
      hrbfRate(N, P, y, team, isB ? s.id : null, f, wl); }
    { const P = aiuiPanel(G, `方向と飛距離（${L.length}本）`, 'target'), ds = L.filter(r => Array.isArray(r[22])).map(r => num(r[22][0])); hrbField(P, L);
      aiuiE('p', 'aiui-note', P, '点の色は球種。黄色のふちはラッキーゾーン・空調で入った本塁打。方向の記録は左・中・右の3つなので、同じ方向の中は見やすく散らしている。');
      hrbBars(P, HRBF_DIST.map(([k, lab]) => [lab.replace('m台', '台').replace('m〜', '〜').replace('〜99m', '〜99'), ds.filter(d => hrbfDistBin(d) === k).length]));
      if (L.length > ds.length) aiuiE('p', 'aiui-note', P, `飛距離の記録がない本塁打：${L.length - ds.length}本。`); }
  };
  draw();
}
// コース別の本塁打率（絞りこんだ条件で、見た球を一球記録から数える）
function hrbfRate(N, P, y, team, bid, f, wl) {
  const nolog = Object.keys(HRBF_NOLOG).filter(k => f[k]);
  if (nolog.length) { aiuiE('p', 'aiui-note', P, `コース別の本塁打率：「${nolog.map(k => HRBF_NOLOG[k]).join('・')}」は投球の記録で決められない条件のため、見た球（母数）を数えられません。率は出していません（—）。`); return; }
  const Y = isObj(N.plog) && N.plog.y ? N.plog.y[String(y)] : null; if (!Y || !num(Y.n)) { aiuiE('p', 'aiui-note', P, `コース別の本塁打率：${y}年は公式戦の一球記録（修正51）がないため、絞り込んだ条件の見た球を数えられません（—）。`); return; }
  const C = plogPrep(plogCols(N, y)), pf = hrbfToPlog(f); if (bid) pf.b = bid; else pf.bteam = team;
  const R = plogCount(C, plogPred(N, C, pf), 'actual'), on = Y.on || {}, from = on.part && on.day != null ? on.day : null, num_ = wl.filter(r => from == null || num(r[1]) >= from), zc = aiuiZones(num_, r => [r[9], r[11]]);
  const cells = [4, 0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12].map(i => `${PLOG_ZN[i]} ${hrbRateTxt(zc[i], R.z[i])}`);
  aiuiE('p', 'aiui-note', P, `コース別の本塁打率（同じ条件で見た球1000球あたり）：${cells.join('・')}（見た球 ${R.n.toLocaleString()}球・本塁打 ${num_.length}本）。`);
  if (from != null) aiuiE('p', 'aiui-note', P, `率は、一球記録を始めた日（${tmDayLabel(from)}）からの本塁打で計算しています。`);
}
