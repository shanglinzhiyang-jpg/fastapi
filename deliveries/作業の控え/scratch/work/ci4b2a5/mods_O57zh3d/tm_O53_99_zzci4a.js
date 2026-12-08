// ---------------------------------------------------------------------------------------------
// CATCHER INTELLIGENCE 4.0 第1段：読むだけの配球の記録と理由の監査（2026-12-06）
//  計画：deliveries/計画/CI4_第1段_読むだけの配球の記録と理由の監査_計画と合格基準.md（C1〜C6）
//  ・すべて「記録を読むだけ」。1035 FINAL の区間・判断の経路（lead*）・試合・乱数・セーブは変えない。
//    - セーブに新しいキーを足さない。記録（q.final1035・N.plog・S.ai1035）に欄を足さない。見た目の状態はモジュールの変数と WeakMap。
//    - Math.random・RND・pick・ri・chance・gauss・zoneHot を呼ばない。並べ替えで同じ値のときは ID の順。
//    - ctx.onDecisionAudit・ctx.onLeadPitch を使わない。1035 の区間の関数は finalNegotiate だけを「元を先に呼んでから読む」形で包む
//      （生中継の画面で、投球の前に「捕手の要求（1035 の第1候補）」の球種・コースを出すため。試合中の画面のときだけ、候補の番号を球種・コースに直して WeakMap に置く）。
//  ・C1 理由の辞書の報告と文面の反復の計測　C2 生中継の「要求／最初のサイン／投手の対案／合意／実投球」を分けた表示
//    C3 中央の集計　C4 首振り・合意・要求の達成の表　C5 12 カウントの表　C6 理由の構造の検査（検査に通らない理由には印を付けるだけ）
//  ・切りかえ：window.__CI4_OFF が真なら、生中継の表示と AI戦略の監査の欄は元のまま（集計の関数・ヘッドレスの命令は読むだけなので残る）。
//  ・第2段.2c-1：球跡タブ・分析タブの画面の直し（凡例を行の頭の印に・合意の枠・十字の位置・行の名前と折り返し・表の左の列）。ヘッドレスの答えは同じ。
//  ・第2段.2c-2：分析タブの表で、左の列が6字までの名前（と形成中の印）だけの表は、左の列を中身の幅に合わせる（class ci4-short1。名前と印の間の空白で印を下の行に送れるよう、空白は名前の印の外に置く）。表示する言葉と数字・ヘッドレスの答えは同じ。
//  ・第2段.2c-3：分析タブの表で、隠れていた表が見えるようになったときにも「横に動かせます」の案内を付けなおす（ResizeObserver。無い環境では今のまま）。偶数の行の止める列を不透明の色（#172139）にして、横に動かしたとき下の文字が透けないようにする。表示する文字は同じ。
//  ・第2段.2b-4：cut は、行が600以上で pitches が数の型（number）で有限のときだけ真偽を出し、ほかは null（I-T11 の指摘4）。この注の言い方も直した（指摘3）。
//  ・第2段.2b-3：own の答えの source の文を「記録が詳しく残った試合の直近3つ（列は全球団で1つ。ふつうは自分の球団の試合だけが詳しく残る）」に直し、
//    cut は行が600以上で pitches が無い古い記録のとき null にした（G-T14 の指摘）。
//  ・第2段.2b-2（2026-12-07）：own の答えの source の文を足し（確定したサインだけ・試合の途中の球は入らない。記録の範囲の言い方は 2b-3 で直した）、
//    試合ごとの印 cut（600球の上限で行が切れた）と、game を渡したときの gameAsked・gameFound を足した。行の選び方・写し方は同じ。
//  ・第2段.2b（2026-12-07）：ヘッドレスの読むだけの命令 getOwnSignHistory のための枝 hlCi4(N,'own')。S.ai1035.recent から、自分の球団が守った球の行だけを
//    独立した写しで返す（自分の球団＝N.mgr.team、無ければ N.me.team。呼び出し側の team は自分の球団と同じときだけ受ける）。画面・検査・既存の答えは同じ。
//  ・第2段.2a（2026-12-07）：画面だけの直し。球跡タブの十字の凡例・※の注の折り返し・守る言葉の途中で折らない・リードの型の見出し・分析タブの表の左の列の短い名前を折らない。
//    検査・集計・ヘッドレスの答えは同じ（CI4_V は ci4-s2-1 のまま）。
//  ・第2段.1（2026-12-07）：finalEvidence（1035 の区間）も「元を先に呼んでから読む」形で包む。記録が詳しく残る試合（st.g.final.detail）だけ、
//    返った理由ごとに、その瞬間の判断の事実（r.f）で規則の条件の真偽と {finishPitch} の球種を写し、WeakMap（理由の物→写し）に置く。保存しない。
//    理由の構造の検査は、記録で決まらない条件をこの写しで確かめる。切りかえ：window.__CI4DEEP_OFF か ci4DeepCtl({ off: true })。
// ---------------------------------------------------------------------------------------------
const CI4_V = 'ci4-s2-1'; // CI4 第2段.1 O57ze1：深い事実性の検査（判断のときの事実）・分析タブの指摘8 // 前：'ci4-s1-2b' // CI4 第1段.2 O57zd3：B-8(a) の折り返しの続き（wrapT） // CI4 第1段.2（O57zd2）
// 最低の機会の数（これより少ない行は「形成中」。順位を付けない）。決めた値：計画 C4-b・C5-b（CI-080）
const CI4_MIN = { pitch: 200, count: 30, pair: 100, reason: 1 };
const CI4_OFF = () => { try { return typeof window !== 'undefined' && !!window.__CI4_OFF; } catch (e) { return false; } };
// CI4 第2段.1：判断のときの事実の写し（理由の物→{ c: [[条件の名前, 真偽]…], fin: {finishPitch} の球種, ph: 段階 }）。WeakMap なので、記録が消えれば消える。
//   セーブに入れない（読み込みなおすと理由は新しい物になり、写しは無い）。乱数・時計を使わない。数はモジュールの変数（ヘッドレスの試験用）。
// CI4 PRG2 PRG-0（計画 §10 D1）：生中継の試合（ctx.live）の g.final への参照。鍵＝その試合の ctx（WeakMap）。第2段.1 の finalEvidence の包みが置く。読むだけ（PRG2 の球跡タブの文が、同じ試合の前の行を読む）
const CI4_LIVE = new WeakMap();
// CI4 PRG2 PRG-1（計画 §10 D13 の追記）：生中継の試合で、finalEvidence が理由を作った瞬間の状態の写し。鍵＝返った理由の物（WeakMap）。読むだけ。
//   欄は記録の行（finalCommit の trace）と同じ名前と値。打席の球の数（n）は finalCommit の前に +1 されるので、判断のときの値に +1 する
const CI4_PRE = new WeakMap();
const CI4_DEEP = new WeakMap(), CI4_DEEPS = { off: false, calls: 0, reasons: 0, err: 0 };
const ci4DeepOff = () => { if (CI4_DEEPS.off) return true; try { return typeof window !== 'undefined' && !!window.__CI4DEEP_OFF; } catch (e) { return false; } };
const ci4DeepKey = () => ci4DeepOff() ? 'deep-off' : 'deep' + CI4_DEEPS.reasons;
function ci4DeepCtl(o) { const a = o || {}; if ('off' in a) CI4_DEEPS.off = !!a.off; return { off: ci4DeepOff(), calls: CI4_DEEPS.calls, reasons: CI4_DEEPS.reasons, err: CI4_DEEPS.err }; }
const ci4Pt = t => (t && PT_N[t]) || (t ? String(t) : '未記録');
const ci4Pz = (p, side) => p ? `${ci4Pt(p[0])}・${lvCourse(p[1], side === 'L' ? 'L' : 'R')}` : '未記録';
const ci4Eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const ci4Pop = n => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
// 95% の幅（Wilson）。少ない標本のときの不確実性を出す
function ci4Wilson(k, n) { if (!n) return null; const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - h), Math.min(1, c + h)]; }
const ci4Rate = (k, n) => ({ k, n, rate: n ? k / n : null, ci: ci4Wilson(k, n) });
const ci4Clone = o => o == null ? o : JSON.parse(JSON.stringify(o));

// ============================ C1：理由の辞書 ============================
// 辞書（FINAL_RULES と同じ形の配列）を静的に数える。作り物の辞書でも同じ関数で調べられる（C1-b）
function ci4DictStats(rules) {
  const R = Array.isArray(rules) ? rules : [], codes = new Map(), tids = new Map(), texts = new Map(), groups = new Set(), conds = new Set();
  const phase = {}, style = {}, slots = { pitch: 0, zone: 0, finishPitch: 0, prevPitch: 0, pitcher: 0, other: 0 }, tplPer = {}, bad = [];
  let templates = 0;
  R.forEach((r, i) => {
    if (!Array.isArray(r) || r.length < 7 || typeof r[0] !== 'string' || !Array.isArray(r[4]) || !Array.isArray(r[5]) || !Array.isArray(r[6])) { bad.push(i); return; }
    codes.set(r[0], (codes.get(r[0]) || 0) + 1); groups.add(r[1]); const sk = r[2] < 0 ? 'common' : 'style' + r[2]; style[sk] = (style[sk] || 0) + 1; phase[r[3]] = (phase[r[3]] || 0) + 1;
    for (const c of r[4]) conds.add(c); tplPer[r[6].length] = (tplPer[r[6].length] || 0) + 1;
    for (const tp of r[6]) { if (!Array.isArray(tp) || tp.length < 2) { bad.push(i); continue; } templates++; tids.set(tp[0], (tids.get(tp[0]) || 0) + 1); texts.set(tp[1], (texts.get(tp[1]) || 0) + 1);
      for (const m of String(tp[1]).matchAll(/\{(\w+)\}/g)) { if (m[1] in slots && m[1] !== 'other') slots[m[1]]++; else slots.other++; } }
  });
  const dup = m => [...m.entries()].filter(([, n]) => n > 1).sort((a, b) => String(a[0]) < String(b[0]) ? -1 : 1);
  const styles = Object.keys(style).filter(k => k !== 'common').length;
  return { rules: R.length, templates, groups: groups.size, conds: conds.size, phase, style: { common: style.common || 0, styled: R.length - (style.common || 0) - bad.length, styles }, templatesPerRule: tplPer, slots, dupCodes: dup(codes), dupTemplates: dup(tids), dupTexts: dup(texts).length, bad: [...new Set(bad)] };
}
// 今季の発火（S.ai1035.codes・templates：全球団の公式戦。手動・作戦・申告敬遠の球は 1035 が数えない）
function ci4DictFire(rules, book) {
  const R = Array.isArray(rules) ? rules : [], B = book || {}, codes = isObj(B.codes) ? B.codes : {}, tpl = isObj(B.templates) ? B.templates : {};
  const known = new Set(R.map(r => r[0])), knownT = new Set(), unfired = [], perGroup = {};
  let firedR = 0, firedT = 0, totalT = 0, uses = 0;
  R.forEach((r, i) => { const n = num(codes[r[0]]); if (n > 0) firedR++; else unfired.push({ i, code: r[0], group: r[1], style: r[2], phase: r[3], conds: r[4].slice() });
    const g = perGroup[r[1]] || (perGroup[r[1]] = { rules: 0, fired: 0, uses: 0 }); g.rules++; if (n > 0) g.fired++; g.uses += n;
    for (const tp of r[6]) { totalT++; knownT.add(tp[0]); if (num(tpl[tp[0]]) > 0) firedT++; } });
  for (const k of Object.keys(codes)) uses += num(codes[k]);
  const top = Object.entries(codes).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 15).map(([code, n]) => ({ code, n }));
  return { games: num(B.games), pitches: num(B.pitches), normal: num(B.normal), manual: num(B.manual), uses, rules: R.length, firedRules: firedR, unfiredRules: unfired.length, templates: totalT, firedTemplates: firedT,
    unknownCodes: Object.keys(codes).filter(k => !known.has(k)).sort(), unknownTemplates: Object.keys(tpl).filter(k => !knownT.has(k)).sort(), top, unfired, perGroup };
}
// 文面の反復（C1-c・CI-281）。単位は理由1件。範囲は 1035 の詳細な記録（S.ai1035.recent：直近3試合・その試合の両球団の全投球・各600球まで）
//  Repeat-8：同じ試合・同じ守備球団の直近8球（記録の行）に、同じ文面（または同じ規則＝同じ意味）があった理由の割合
function ci4Repeat(recent, opt) {
  const o = opt || {}, games = Array.isArray(recent) ? recent : [], tset = new Set(), cset = new Set();
  const c = { games: 0, pitches: 0, withReason: 0, items: 0, request: 0, agreement: 0, rep8T: 0, rep8C: 0, paT: 0, paC: 0, gameT: 0, gameC: 0 };
  for (const g of games) {
    const rows = Array.isArray(g && g.rows) ? g.rows : []; if (!rows.length) continue; c.games++;
    const win = {}, seenG = {}, seenPa = {};
    for (const x of rows) {
      if (o.team && x.team !== o.team) continue; c.pitches++;
      const W = win[x.team] || (win[x.team] = []), SG = seenG[x.team] || (seenG[x.team] = { t: new Set(), c: new Set() });
      const pk = x.team + '|' + x.pa, SP = seenPa[pk] || (seenPa[pk] = { t: new Set(), c: new Set() }), rs = Array.isArray(x.reason) ? x.reason : [];
      if (rs.length) c.withReason++;
      for (const r of rs) {
        c.items++; if (r.phase === 'agreement') c.agreement++; else c.request++; tset.add(r.template); cset.add(r.code);
        if (W.some(w => w.t.has(r.template))) c.rep8T++; if (W.some(w => w.c.has(r.code))) c.rep8C++;
        if (SP.t.has(r.template)) c.paT++; if (SP.c.has(r.code)) c.paC++; if (SG.t.has(r.template)) c.gameT++; if (SG.c.has(r.code)) c.gameC++;
      }
      const cur = { t: new Set(rs.map(r => r.template)), c: new Set(rs.map(r => r.code)) };
      for (const r of rs) { SP.t.add(r.template); SP.c.add(r.code); SG.t.add(r.template); SG.c.add(r.code); }
      W.push(cur); if (W.length > 8) W.shift();
    }
  }
  return { ...c, templates: tset.size, codes: cset.size, repeat8: ci4Rate(c.rep8T, c.items), repeat8Code: ci4Rate(c.rep8C, c.items), samePA: ci4Rate(c.paT, c.items), samePACode: ci4Rate(c.paC, c.items), sameGame: ci4Rate(c.gameT, c.items), sameGameCode: ci4Rate(c.gameC, c.items) };
}

// ============================ C3・C5：全試合の一球の記録（N.plog）から ============================
// 守備球団・捕手・投手で絞る（ID は記録の表の番号に直す）
function ci4PlogPred(C, f) {
  const F = f || {}, A = C.A, P = C.P, id = v => { const i = C.id.indexOf(v); return i < 0 ? -9 : i; }, T = [];
  if (F.team) T.push(i => { const a = P.pa[i], G = C.g[A.g[a]]; return (A.bot[a] ? G.a : G.h) === F.team; });
  if (F.c) { const k = id(F.c); T.push(i => A.c[P.pa[i]] === k); }
  if (F.p) { const k = id(F.p); T.push(i => A.p[P.pa[i]] === k); }
  return i => { for (const t of T) if (!t(i)) return false; return true; };
}
const ci4Key = (C, i, by) => { const a = C.P.pa[i], A = C.A; if (by === 'count') return C.P.b[i] + '-' + C.P.s[i]; if (by === 'c') return A.c[a] >= 0 ? C.id[A.c[a]] : '_'; if (by === 'p') return C.id[A.p[a]];
  if (by === 'team') { const G = C.g[A.g[a]]; return A.bot[a] ? G.a : G.h; } return 'all'; };
// C3：中央の集計（CI-215）。「要求」は 1035 の第1候補（記録 rt・rz。申告敬遠の球は除く）
function ci4Center(C, f, by) {
  if (!C) return null; const P = C.P, A = C.A, pred = ci4PlogPred(C, f), G = new Map(), mk = () => ({ n: 0, ibb: 0, reqN: 0, reqC: 0, actN: 0, actC: 0, offN: 0, offC: 0, cenN: 0, cenMiss: 0, pa3: 0, bb3: 0 });
  const grp = k => { let g = G.get(k); if (!g) { g = mk(); G.set(k, g); } return g; };
  const cBB = C.rk.map(s => String(s).split('/')[1] === 'BB');
  let curKey = null, cur = null;
  const closePa = () => { if (!cur) return; if (!cur.ibb && cur.three && cur.done) for (const g of cur.gs) { g.pa3++; if (cur.bb) g.bb3++; } cur = null; };
  for (let i = 0; i < C.np; i++) {
    const a = P.pa[i], pk = A.g[a] + ':' + A.no[a]; if (pk !== curKey) { closePa(); curKey = pk; cur = { ibb: false, three: false, done: false, bb: false, gs: [] }; }
    if (!pred(i)) continue;
    const gs = by && by !== 'all' ? [grp('all'), grp(ci4Key(C, i, by))] : [grp('all')]; for (const g of gs) if (!cur.gs.includes(g)) cur.gs.push(g);
    if (P.ibb[i]) { cur.ibb = true; for (const g of gs) g.ibb++; continue; }
    const rk = String(C.rk[P.rk[i]] || '/'), res = rk.split('/')[1] || ''; if (P.b[i] === 3) cur.three = true; if (res) { cur.done = true; cur.bb = cBB[P.rk[i]]; }
    const hasR = P.rt[i] < 30 && P.rz[i] < 13, hasZ = P.z[i] < 13;
    for (const g of gs) { g.n++;
      if (hasZ) { g.actN++; if (P.z[i] === 4) g.actC++; }
      if (hasR) { g.reqN++; if (P.rz[i] === 4) g.reqC++; if (hasZ) { if (P.rz[i] !== 4) { g.offN++; if (P.z[i] === 4) g.offC++; } else { g.cenN++; if (P.z[i] !== 4) g.cenMiss++; } } } }
  }
  closePa();
  const out = [...G.entries()].map(([k, g]) => ({ key: k, n: g.n, ibb: g.ibb, req: ci4Rate(g.reqC, g.reqN), actual: ci4Rate(g.actC, g.actN), offToCenter: ci4Rate(g.offC, g.offN), centerMissed: ci4Rate(g.cenMiss, g.cenN), threeBallWalk: ci4Rate(g.bb3, g.pa3), forming: k !== 'all' && g.reqN < (by === 'count' ? CI4_MIN.count : CI4_MIN.pitch) }));
  const all = out.find(r => r.key === 'all') || { key: 'all', n: 0, ibb: 0, req: ci4Rate(0, 0), actual: ci4Rate(0, 0), offToCenter: ci4Rate(0, 0), centerMissed: ci4Rate(0, 0), threeBallWalk: ci4Rate(0, 0), forming: false };
  const rows = out.filter(r => r.key !== 'all').sort((a, b) => by === 'count' ? (HRP_COUNTS.indexOf(a.key) - HRP_COUNTS.indexOf(b.key)) : (b.req.n - a.req.n || (a.key < b.key ? -1 : 1)));
  return { y: C.y, by: by || 'all', filter: { ...(f || {}) }, all, rows };
}
// C5：12 カウントの表（要求の球種・高低・内外・ゾーン内率・結果。要求のある球だけ、申告敬遠を除く）
function ci4Count12(C, f) {
  if (!C) return null; const P = C.P, A = C.A, pred = ci4PlogPred(C, f), M = new Map(HRP_COUNTS.map(k => [k, { key: k, n: 0, types: {}, high: 0, mid: 0, low: 0, inner: 0, middle: 0, outer: 0, zin: 0, center: 0, actZin: 0, actN: 0, k: {} }]));
  for (let i = 0; i < C.np; i++) {
    if (P.ibb[i] || !(P.rt[i] < 30 && P.rz[i] < 13) || !pred(i)) continue; const r = M.get(P.b[i] + '-' + P.s[i]); if (!r) continue;
    const z = P.rz[i], side = A.side[P.pa[i]] ? 'L' : 'R', t = C.tp[P.rt[i]], kk = String(C.rk[P.rk[i]] || '/').split('/')[0] || '_';
    r.n++; r.types[t] = (r.types[t] || 0) + 1; if (finalHigh(z)) r.high++; else if (finalLow(z)) r.low++; else r.mid++;
    if (finalInner(z, side)) r.inner++; else if (finalOuter(z, side)) r.outer++; else r.middle++; if (z < 9) r.zin++; if (z === 4) r.center++;
    if (P.z[i] < 13) { r.actN++; if (P.z[i] < 9) r.actZin++; } r.k[kk] = (r.k[kk] || 0) + 1;
  }
  const rows = [...M.values()].map(r => ({ ...r, types: Object.entries(r.types).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), zone: ci4Rate(r.zin, r.n), forming: r.n < CI4_MIN.count }));
  return { y: C.y, filter: { ...(f || {}) }, rows, n: rows.reduce((s, r) => s + r.n, 0) };
}

// ============================ C4：首振り・合意・要求の達成 ============================
// 1035 の年の集計（S.ai1035.stat：全球団の公式戦）と、全試合の一球の記録（N.plog の要求と実投球）を、定義と分母をつけて1つの表にする
// 2026-12-07 06:24 U-2 の見なおし 指摘8：定義の文から開発用の名前（S.ai1035.stat・shake÷n・miss÷n・N.plog・finalFacts）を外した。数え方は変えていない。
const CI4_BAT_DEF = [
  ['球数', '捕手リードAIの年の集計の球数（手動・作戦・申告敬遠の球をふくむ全投球）'],
  ['首振り率', '首振りが1回以上あった球 ÷ 全投球（捕手リードAIの年の集計）'],
  ['首振りなし', '首振りなしで合意した球 ÷ 捕手リードAIが判断した球（手動・作戦を除く。組の行だけ）'],
  ['合意区画どおり', '実投球の区画が合意の区画と同じだった球 ÷ 全投球（＝1 − 合意の区画から外れた球 ÷ 全投球）'],
  ['要求どおり', '捕手の要求（捕手リードAIの第1候補）と実投球の球種・区画がどちらも同じ ÷ 要求の記録がある球（申告敬遠を除く。全試合の一球の記録）'],
  ['要求の区画どおり', '捕手の要求の区画と実投球の区画が同じ ÷ 要求の記録がある球（同上）']];
// 要求の達成（一球の記録の部分）：C と単位 K だけで決まる（P-1 のメモの対象。memo_ci4.js）。[鍵, { n, tz, z }] の並び
function ci4BatPlog(C, K) {
  const pl = new Map(); if (!C) return [];
  { const P = C.P, A = C.A; for (let i = 0; i < C.np; i++) { if (P.ibb[i] || !(P.rt[i] < 30 && P.rz[i] < 13) || !(P.t[i] < 30 && P.z[i] < 13)) continue; const a = P.pa[i], G = C.g[A.g[a]];
      const cid = A.c[a] >= 0 ? C.id[A.c[a]] : null, pid = C.id[A.p[a]], key = K === 'C' ? cid : K === 'P' ? pid : K === 'X' ? (cid ? cid + '|' + pid : null) : (A.bot[a] ? G.a : G.h); if (!key) continue;
      let o = pl.get(key); if (!o) { o = { n: 0, tz: 0, z: 0 }; pl.set(key, o); } o.n++; if (P.rz[i] === P.z[i]) { o.z++; if (P.rt[i] === P.t[i]) o.tz++; } } }
  return [...pl.entries()];
}
function ci4Battery(N, kind, y) {
  const K = ['C', 'P', 'X', 'T'].includes(kind) ? kind : 'C', S = N && N.S, book = S && S.ai1035, stat = book && isObj(book.stat) ? book.stat : {};
  const yy = y != null ? +y : num(S && S.y), C = typeof plogCols === 'function' ? plogCols(N, yy) : null, pl = new Map(C ? ci4BatPlog(C, K) : []);
  const rows = [];
  for (const [k, a] of Object.entries(stat)) { if (k[0] !== K) continue; const id = k.slice(1), q = pl.get(id) || { n: 0, tz: 0, z: 0 };
    rows.push({ id, n: num(a.n), normal: num(a.normal), shake: ci4Rate(num(a.shake), num(a.n)), noShake: K === 'X' ? ci4Rate(num(a.same), num(a.diagN)) : null, agreedZone: ci4Rate(num(a.n) - num(a.miss), num(a.n)),
      reqN: q.n, reqTZ: ci4Rate(q.tz, q.n), reqZ: ci4Rate(q.z, q.n), forming: num(a.n) < (K === 'X' ? CI4_MIN.pair : CI4_MIN.pitch) }); }
  rows.sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
  return { kind: K, y: yy, tuning: book ? book.tuning : null, games: book ? num(book.games) : 0, plogYear: C ? C.y : null, min: K === 'X' ? CI4_MIN.pair : CI4_MIN.pitch, def: CI4_BAT_DEF.map(x => x.slice()), rows };
}

// ============================ C6：理由の構造の検査 ============================
// 記録（S.ai1035.recent の行）から、1035 が理由を選んだときの状態（同じ試合の中の対戦の履歴 h）を作りなおし、
// 理由の規則の条件のうち「記録で決まるもの」が成り立っていたか・差し込みの文字・段階と主体・比較の候補を確かめる。
// 写しの元：finalSetup・finalCommit・finalMark・finalFacts・finalWords・finalEvidence・finalNegotiate（1035 FINAL。読むだけ）
const CI4_CHECKS = {
  'stage.request': { ci: ['CI-264', 'CI-267'], label: '要求の理由：捕手がサインを出した球だけ・理由の候補＝記録の捕手の要求' },
  'stage.agreement': { ci: ['CI-264', 'CI-265'], label: '合意の理由：首振りがあった球だけ・理由の候補＝記録の合意' },
  'stage.manual': { ci: ['CI-267'], label: '申告敬遠・手動の球に自動の理由が無い。作戦で決めた球（捕手リードAIは判断の理由を記録する）は、画面で捕手の判断と分けて出す' },
  'text.slots': { ci: ['CI-206', 'CI-207', 'CI-248', 'CI-253'], label: '文面の差し込み（球種・コース・前の球・投手）が記録と一致（前の球は実投球）' },
  'group.dup': { ci: ['CI-270'], label: '同じ球の同じ段階で、同じ群の理由を重ねない・同じ規則を重ねない' },
  'compare': { ci: ['CI-271'], label: '比べた候補がある（候補とちがう・寄与が正）' },
  'cond': { ci: ['CI-237', 'CI-239', 'CI-249', 'CI-259', 'CI-260', 'CI-261', 'CI-265'], label: '規則の条件のうち記録で決まるものが成り立つ' },
  // CI4 第2段.1：判断のときの事実（この起動のあいだに進めた、記録が詳しく残る試合だけ。保存しない）
  'cond.deep': { ci: ['CI-208', 'CI-236', 'CI-237', 'CI-238', 'CI-239', 'CI-240', 'CI-241', 'CI-243', 'CI-244', 'CI-249', 'CI-252', 'CI-259', 'CI-260', 'CI-261', 'CI-265'], label: '判断のときの事実で、規則の条件がすべて成り立っていた' },
  'cond.recon': { ci: ['CI-237', 'CI-239', 'CI-249', 'CI-259', 'CI-260', 'CI-261', 'CI-265'], label: '記録から作りなおした条件が、判断のときの事実と同じ' } };
// CI4 第1段.2 B-5：条件の名前（ヘッドレスの出力の名前）を、画面ではふつうの言葉で出す。どれも検査の事実の式（ci4Facts）から書いた。無い名前はそのまま出す
const CI4_COND_JP = {
  always: 'いつも',
  first: '打席の初球',
  sparse: 'この対戦の観測が5球未満',
  two: '2ストライク',
  three: '3ボール',
  full: '3ボール2ストライク',
  ahead: 'ストライクが先行',
  ballsAhead: 'ボールが先行',
  c00: '0ボール0ストライク',
  c01: '0ボール1ストライク',
  c02: '0ボール2ストライク',
  c10: '1ボール0ストライク',
  c11: '1ボール1ストライク',
  c12: '1ボール2ストライク',
  c22: '2ボール2ストライク',
  c30: '3ボール0ストライク',
  c32: '3ボール2ストライク',
  samples: 'この対戦の観測が4球以上',
  fastRead: '直球によく振る',
  breakRead: '変化球によく振る',
  innerRead: '内角によく振る',
  outerRead: '外角によく振る',
  lowRead: '低めによく振る',
  slowRead: '遅い球によく振る',
  last: 'この打席に前の球がある',
  whiff: '前の球が空振り',
  foul: '前の球がファウル',
  lateFast: '前の球が直球で振り遅れ',
  earlySlow: '前の球が直球以外で、振りが早い',
  hardFoul: '前の球が強いファウル',
  miss: '前の球が要求の区画を外れた',
  repeatedMiss: '前の2球が続けて要求の区画を外れた',
  whiffs: '空振りが多い',
  lastFast: '前の球が直球',
  lastFork: '前の球がフォーク',
  runFast: '直球が2球続いた',
  lastSlider: '前の球がスライダー',
  lastCurve: '前の球がカーブ',
  lastChange: '前の球がチェンジアップ',
  prevInner: '前の球が内角',
  prevOuter: '前の球が外角',
  prevHigh: '前の球が高め',
  prevLow: '前の球が低め',
  success: '前の球が空振りか見逃しのストライク',
  repeatGood: '同じ球種が2球続けて要求の区画どおり',
  repeated: '同じ球種が続いている',
  cycle: '球種が行って戻った（A→B→A）',
  finishOuter: '計画の決め球が外角',
  lastOK: '前の球が要求の区画どおり',
  lastGround: '前の球がゴロ',
  abort: '前の球の布石がうまくいかなかった（要求を外れた・ボール・ファウル）',
  missedSetup: '前の球の布石が要求の区画を外れた',
  investigated: '布石を試した（記録では決まらない）',
  priorOutside: '計画の決め球がゾーンの外',
  reached: '布石が要求どおりで2ストライクになった',
  pressure: '終盤の接戦か満塁',
  close: '7回以降で2点差以内',
  big: '3点以上リード',
  behind: 'リードされている',
  early: '3回まで',
  tieLate: '7回以降の同点',
  oneLead: '1点リード',
  walkoff: '9回以降の裏でサヨナラの走者が塁にいる',
  urgent: '終盤の接戦・満塁・2ボール以上・2ストライクのどれか',
  empty: '走者なし',
  runner: '走者あり',
  scoring: '得点圏に走者',
  firstBase: '一塁に走者',
  second: '二塁に走者',
  secondOnly: '走者は二塁だけ',
  third: '三塁に走者',
  loaded: '満塁',
  firstThird: '一・三塁',
  dp: '併殺がとれる（一塁に走者・2アウトまで）',
  noneOut: '0アウト',
  oneOut: '1アウト',
  twoOut: '2アウト',
  beforeTwo: '2アウトより前',
  tying: '同点の走者が塁にいる',
  abs: 'ストライクの判定が自動（ABS）',
  countSample: 'このカウントの観測が3球以上',
  countAdapt: '2ストライクで振り方が変わる',
  adapted: '前の前の球にストライクを取られた球種に、当ててきた',
  lostWeak: '同じ球種が続いて、当てられ始めた',
  lowAvoid: '低めの外れ球を振らない',
  highChase: '高めの外れ球を振る',
  chaseRecovered: '低めの外れ球を2球続けて見送った',
  speedAdapt: '同じ球種にタイミングを合わせて打った',
  checkSwing: '前の球がハーフスイング',
  foulKnown: '前のファウルの向きが分かる',
  foulPull: '前の球が引っぱったファウル',
  foulOppo: '前の球が流したファウル',
  foulUnknown: '前のファウルの向きが分からない',
  hardContact: '前の球が強い当たり',
  softContact: '前の球が弱い打球',
  takeCenter: '真ん中を見送った',
  lastTake: '前の球を見送った',
  lastCalled: '前の球が見逃しのストライク',
  missedWhiff: '要求の区画を外れた球で空振り',
  velocityLoss: '球速が落ちた（その球種の平均より2km/h超遅い）',
  newPitcher: '投手が代わった',
  knownWish: '投手の希望の球種が前に出ている',
  attack: '攻めの配球',
  caution: '慎重な配球',
  steady: '配球の方針が変わっていない',
  modeChanged: '配球の方針が変わった',
  runnerChanged: '計画のときから走者かアウトが変わった',
  variedSuccess: '同じ球種で結果が変わり、弱い打球か空振り',
  catcherRetain: '首振りのあと、捕手の要求どおりに合意',
  agreeEdge: '首振りのあと、投手の案（ゾーンの端）で合意',
  maxRounds: '首振り2回',
  zoneOnly: '首振りで、球種は同じでコースを変えた',
  pitchOnly: '首振りで、コースは同じで球種を変えた',
  agreeAlt: '首振りで、投手の案に変えた',
  rejectCommand: '投手の案に変えた（理由：制球への不安）',
  rejectQuality: '投手の案に変えた（理由：球種の不調）',
  rejectRead: '投手の案に変えた（理由：観測した打者の反応）',
  // CI4 第2段.1：判断のときの事実で確かめる条件の名前。どれも 1035 の finalFacts の式から書いた（work/ci4e/condexpr.txt）
  aged: '打者の個人の記録が前の年のもの',
  approveCenter: '真ん中の候補の損失が最小で、真ん中・高めのフォーク以外の候補より小さい',
  approveFork: '高めのフォークの損失が最小で、真ん中・高めのフォーク以外の候補より小さい',
  armMiss: '前の2球が続けて要求を外れ、投手の腕の側へずれた',
  badBlock: '捕手のブロッキングが低い（46未満）',
  breakLoss: '決め球（直球以外）の調子が落ちている',
  bunting: 'バントの構えか、バントの作戦がある',
  chases: 'ゾーンの外の球をよく振る（3球以上で28%超）',
  confirmed: '観測で打者の弱い所が分かり、この対戦の観測が8球以上',
  conflict: '事前の評価と、観測した反応が大きくちがう',
  contact: '打者がミート型（ミート62以上でパワーより高い）',
  deckDiff: '次の打者が投手か、強打者（ミートとパワーの平均63以上）',
  deepShift: '外野が深い守備',
  defenseChanged: '計画のときから守備の配置か守備の交代が変わった',
  directional: '前の2球が続けて要求を外れ、左右か上下の同じ向きにずれた',
  dpShift: '併殺の守備',
  driftCenter: '前の2球が続けて真ん中に入り、要求を外れた',
  dropWeapon: '決め球が落ちる球（フォーク・シンカー・チェンジアップ）',
  edgeTake: '前の球（ゾーンの端）を見送った',
  edgeTakeTwice: '前の2球（ゾーンの端）を続けて見送った',
  fastRunner: '一塁に足の速い走者（走力65以上・二塁は空き）',
  finishFast: '決め球が直球',
  finishLow: '決め球が落ちる球（フォーク・シンカー・チェンジアップ）',
  finishSlow: '決め球が直球以外',
  firstSwing: '初球をよく振る（初球の観測3球以上で58%超）',
  firstTake: '初球をあまり振らない（初球の観測3球以上で40%未満）',
  flyer: '投手のゴロを打たせる能力が42以下',
  gloveMiss: '前の2球が続けて要求を外れ、投手のグラブの側へずれた',
  goodBlock: '捕手のブロッキングが高い（60以上）',
  goodDefense: '守る球団の守備の値が高い（約64以上）',
  goodFrame: '捕手のフレーミングが高い（60以上）',
  grounder: '投手のゴロを打たせる能力が58以上',
  hasFork: '投手がフォークを持っている',
  hitterPark: '本塁打が出やすい球場',
  hot: '観測で打者の強い所が見つかった',
  hotCenter: '観測で打者が真ん中に強い',
  inShift: '内野が前進守備',
  investigating: '観測が少ない（5球未満か、弱い所が見つからず12球未満）',
  knownWeapon: '投手の持ち球が分かっている',
  lastWild: '前の球が要求を外れた（その球種のこの組の観測2球以上）',
  newPair: '投手と捕手の組の経験が少ない',
  noChase: 'ゾーンの外の球をあまり振らない（3球以上で25%未満）',
  opportunity: '制球が荒れておらず、内角をあまり振っていない',
  orderTurn: '打順が一巡した（2打席目以降）',
  overuse: '決め球を多く使った（5球以上で、この対戦の45%超）',
  pairKnown: '投手と捕手の組の経験がある',
  pinch: '打者が代打で出たばかり',
  platoon: '投手が左投げか、打者が左打席',
  power: '打者のパワーが高い（65以上）',
  prevWeapon: '前の球が決め球',
  prior: 'この打者との前の打席の記録がある',
  priorCount: '前の打席に同じカウントの記録がある',
  priorData: '打者の事前の評価がある',
  priorGoodHit: '前の打席の最後の球は安打だったが、要求どおりで、判断のときの予測の損失が小さかった',
  priorHit: '前の打席の最後の球が安打',
  priorLowTake: '前の打席の最後の球が、低めの直球以外で見送り',
  priorSetup: '前の打席の最後の球が布石',
  priorWhiff: '前の打席の最後の球が空振り',
  recovery: '前の前の球は要求を外れ、前の球は要求どおり',
  rejectedRisk: '首振りのあと、投手の案が選べる候補に入っていなかった',
  reliever: '投手が救援（先発でない）',
  secondWeapon: '投手の球種が3つ以上',
  setup: '布石を置ける（2ストライク前・3ボール前・球種2つ以上）',
  shift: '守備がふつうの配置でない',
  shortcut: '布石を置けるが、最善の候補で弱い打球のアウトの見込みが10%超',
  similarPitcher: '似た投手との対戦の記録がある',
  slowRunner: '一塁に足の遅い走者（走力45未満）',
  stable: '制球が安定（この組の観測4球以上で外れ39%未満）',
  takes: '打者がよく見送る（観測4球以上で振る割合45%未満）',
  thinPen: '控えの投手が残り2人以下',
  tie: '最善と次の候補の損失がほぼ同じ',
  tired: '投手の球数が78球以上',
  tiredCatcher: '捕手が受けた球が95球超',
  umpChanged: '球審の判定の傾向が変わった',
  umpHigh: '球審が高めの際をストライクにしやすい',
  umpLow: '球審が低めの際をストライクにしやすい',
  umpSide: '球審が左右の際をストライクにしやすい',
  umpSparse: '球審の判定の観測が6球未満',
  umpTight: '球審が際をストライクにしにくい（10球以上で30%未満）',
  unsafe: '候補の損失の差が許容の幅を超えた',
  unsafeCenter: '真ん中の候補が最善よりはっきり危険',
  unsafePlan: '計画の決め球の損失が許容の幅を超えた',
  unstable: '制球が荒れているか、決め球の調子が落ちている',
  verticalMiss: '前の球が要求を外れ、前の2球が同じ上下の向きに大きくずれた',
  weakCommand: '打者の弱い所が分かっているが、制球が荒れている',
  weakDefense: '守る球団の守備の値が低い（約58未満）',
  weakSeen: '観測で打者の弱い所が見つかった',
  weaponLoss: '決め球の調子が落ちている（観測3球以上）',
  weaponReady: '決め球の調子がよい（観測2球以上）',
  wild: '制球が荒れている（この組の観測3球以上で外れ57%超）',
  wind: '風で打球の飛びが変わる',
  young: '投手が24歳以下' };
const ci4CondJp = c => CI4_COND_JP[c] || c;
// 通らない例の理由（検査が記録する why）を画面の言葉にする。ヘッドレスの出力（why）は変えない（条件の名前のまま）。
const ci4WhyJp = w => String(w || '').replace(/^(条件が記録と合わない|判断のときに条件が成り立っていない|記録から作りなおした条件が判断のときとちがう)（(.*)）$/, (_, h, t) => h + '（' + t.split('・').map(ci4CondJp).join('・') + '）').replace('前の球が記録に無いのに {prevPitch} の文面', '前の球が記録に無いのに、前の球を書く文面');
// 記録の番号（年/R/日/試合/先攻/後攻:打席:球:…）を、画面では「チームの試合・打席・球」の言葉で出す
const ci4RowJp = r => { const a = String(r || '').split(':'), g = (a[0] || '').split('/'); if (g.length < 6 || !a[1]) return '記録の場所 不明'; const tm = t => typeof plogTm === 'function' ? plogTm(t) : t; return `${g[0]}年 ${tm(g[4])}－${tm(g[5])}の試合・${a[1]}打席目の${a[2]}球目`; };
// CI4 第2段.1（U-2 の見なおし4回目 指摘8）：ふつうの利用者が使えないモードへの案内（CI4_MORE）をやめ、その場で残りの行を開けるようにした
// 規則の番号のかわりに、辞書の最初の文面を出す（{球種} などの差し込みは「…」）
const ci4RuleJp = code => { const R = typeof FINAL_RULES !== 'undefined' ? FINAL_RULES.find(r => r[0] === code) : null, t = R && R[6] && R[6][0] ? String(R[6][0][1]) : ''; return t ? t.replace(/\{[^}]*\}/g, '…') : code; };
// 調整の版（記録の値 re24-1・re24-2）を、画面ではふつうの言葉で出す（re24-1 は 1035 の区間で前の作り legacy として扱う値）
const ci4TuneJp = t => t === 're24-2' ? 'いまの設定' : t === 're24-1' ? '前の設定' : t ? '設定 ' + t : '未記録';
// 条件と CI の対応（報告用）
const CI4_COND_CI = { c01: 'CI-237', ahead: 'CI-237', c10: 'CI-239', ballsAhead: 'CI-239', foul: 'CI-249', whiff: 'CI-249', lastCalled: 'CI-249', success: 'CI-249', foulKnown: 'CI-249', foulPull: 'CI-249', foulOppo: 'CI-249', foulUnknown: 'CI-249', hardFoul: 'CI-249',
  dp: 'CI-259', third: 'CI-260', scoring: 'CI-260', loaded: 'CI-261', three: 'CI-261', full: 'CI-261', zoneOnly: 'CI-265', pitchOnly: 'CI-265' };
function ci4NewH() { return { n: 0, pa: 0, last: null, prev: null, prior: null, repeat: 0, byType: {}, byZone: Array.from({ length: 13 }, () => [0, 0]), mode: 'balance', count: {}, priorCounts: null, plan: null, cycle: false, modeChanged: undefined }; }
// 判断のときの事実のうち、記録で決まるもの（undefined＝記録では決まらない）
function ci4Facts(x, h, G, first) {
  const l = h.last, v = h.prev, b = num(x.before && x.before[0]), s = num(x.before && x.before[1]), n = num(x.n) - 1, bit = num(x.mask), outs = num(x.outs), diff = num(x.diff), inn = num(x.inn), bottom = !!x.bt, side = x.side;
  const close = inn >= 7 && Math.abs(diff) <= 2, pressure = close || bit === 7, last = !!l, lastTake = last && !l.sw, whiff = l?.k === 'swing', foul = l?.k === 'foul', miss = last && !l.ok, sparse = h.n < 5, samples = h.n >= 4, lastFast = l?.t === 'st';
  const forecast = h.plan, cnt = h.count[b * 3 + s], bz10 = h.byZone[10], bz9 = h.byZone[9], bt = l ? h.byType[l.t] : null;
  const F = { always: true, first: n === 0, sparse, two: s === 2, three: b === 3, full: b === 3 && s === 2, ahead: s > b, ballsAhead: b > s, c00: !b && !s, c01: !b && s === 1, c02: !b && s === 2, c10: b === 1 && !s, c11: b === 1 && s === 1, c12: b === 1 && s === 2, c22: b === 2 && s === 2, c30: b === 3 && !s, c32: b === 3 && s === 2, samples,
    fastRead: h.fastSw >= 3 && h.fastSw * 2 > h.sw, breakRead: h.sw >= 4 && h.fastSw * 3 < h.sw, innerRead: h.innerSw >= 3 && h.innerSw * 2 > h.sw, outerRead: h.outerSw >= 3 && h.outerSw * 2 > h.sw, lowRead: h.lowSw >= 3 && h.lowSw * 2 > h.sw, slowRead: h.slowSw >= 3 && h.slowSw * 2 > h.sw,
    last, whiff, foul, lateFast: lastFast && l.motion === 'late', earlySlow: last && !lastFast && l.motion === 'early', hardFoul: foul && !!l.hard, miss, repeatedMiss: miss && !!v && !v.ok,
    whiffs: h.sw >= 4 && h.whiffs / h.sw > .25, lastFast, lastFork: l?.t === 'fk', runFast: lastFast && v?.t === 'st', lastSlider: l?.t === 'sl', lastCurve: l?.t === 'cv', lastChange: l?.t === 'ch',
    prevInner: last && finalInner(l.z, side), prevOuter: last && finalOuter(l.z, side), prevHigh: last && finalHigh(l.z), prevLow: last && finalLow(l.z), success: !!l && (whiff || l.k === 'strike'), repeatGood: !!v && l.t === v.t && l.ok && v.ok,
    repeated: h.repeat >= 2, cycle: !!h.cycle, finishOuter: !!forecast && finalOuter(forecast.endZ, side), lastOK: !!l && l.ok, lastGround: l?.result === 'GO',
    // CI4 第1段.2 B-1：abort・missedSetup・investigated は 1035（FinalFacts の引数の順）と1つずれて読んでいた（work/ci4b/factmap.py）。1035 と同じ式にした。
    //   priorOutside（計画の終わりのコースが 9 以上）を足した。investigated は 1035 では h.attempt で、記録からは作れないので「記録では決まらない」（undefined）。
    abort: !!l && l.hyp === '布石' && (!l.ok || l.k === 'ball' || l.k === 'foul'), missedSetup: miss && l.hyp === '布石', investigated: undefined, priorOutside: !!forecast && forecast.endZ >= 9, reached: !!l && l.ok && l.hyp === '布石' && s === 2,
    pressure, close, big: diff >= 3, behind: diff < 0, early: inn <= 3, tieLate: inn >= 7 && diff === 0, oneLead: diff === 1, walkoff: bottom && inn >= 9 && diff >= 0 && ci4Pop(bit) > diff, urgent: pressure || b >= 2 || s === 2,
    empty: bit === 0, runner: !!bit, scoring: !!(bit & 6), firstBase: !!(bit & 1), second: !!(bit & 2), secondOnly: bit === 2, third: !!(bit & 4), loaded: bit === 7, firstThird: bit === 5, dp: !!(bit & 1) && outs < 2,
    noneOut: outs === 0, oneOut: outs === 1, twoOut: outs === 2, beforeTwo: outs < 2, tying: diff > 0 && ci4Pop(bit) >= diff,
    abs: G.flags ? G.flags.aiStrikeJudge === 'abs' : undefined,
    countSample: num(cnt && cnt.n) >= 3, countAdapt: s === 2 && h.twoN >= 3 && Math.abs(h.twoSw / h.twoN - (h.sw || 0) / Math.max(1, h.n)) > .15,
    adapted: !!v && v.t === l.t && (v.k === 'swing' || v.k === 'strike') && (l.k === 'foul' || l.k === 'inplay'), lostWeak: !!l && (l.k === 'foul' || l.k === 'inplay') && h.repeat >= 2 && samples,
    lowAvoid: bz10[0] >= 3 && h.lowChase / bz10[0] < .25, highChase: bz9[0] >= 3 && h.highChase / bz9[0] > .35, chaseRecovered: !!v && l.z === 10 && v.z === 10 && !l.sw && !v.sw && h.lowChase > 0,
    speedAdapt: !!v && l.t === v.t && !!v.motion && l.motion !== v.motion && l.k === 'inplay', checkSwing: l?.motion === 'check',
    // 打球の向き（l.dir）は、打球の記録（flight）があるときだけ記録で決まる（無いときは結果の duelDirection で、記録に無い）
    foulKnown: !foul ? false : l.fl ? !!l.dir : undefined, foulPull: !foul ? false : l.fl ? l.dir === 'pull' : undefined, foulOppo: !foul ? false : l.fl ? l.dir === 'oppo' : undefined, foulUnknown: !foul ? false : l.fl ? !l.dir : undefined,
    hardContact: !!l && !!l.hard, softContact: l?.k === 'inplay' && !!l.soft, takeCenter: lastTake && l.z === 4, lastTake, lastCalled: l?.k === 'strike', missedWhiff: whiff && miss,
    velocityLoss: !!l && !!bt && bt[0] >= 3 && l.vel + 2 < bt[3] / bt[0], newPitcher: !!G.lastArm[x.team] && G.lastArm[x.team] !== x.p, knownWish: !!G.publicP[x.p],
    attack: h.mode === 'attack', caution: h.mode === 'caution', steady: !h.modeChanged, modeChanged: !!h.modeChanged, runnerChanged: !!forecast && (forecast.bit !== bit || forecast.outs !== outs),
    variedSuccess: !!v && l.t === v.t && l.k !== v.k && (!!l.soft || whiff) && h.repeat >= 2 };
  // 合意の段階の事実（finalNegotiate）：A＝最初のサイン（要求の理由の候補から分かるときだけ）、F＝合意、top＝捕手の要求、alt＝投手の第1希望
  const shook = num(x.reject) > 0, ag = x.ag, req = x.req, alt = x.prop, A = first, change = A ? !ci4Eq(A, ag) : undefined;
  Object.assign(F, { catcherRetain: shook && ci4Eq(ag, req) && !ci4Eq(ag, alt), agreeEdge: shook && ci4Eq(ag, alt) && ag[1] < 9 && ag[1] !== 4, maxRounds: num(x.reject) === 2,
    zoneOnly: A ? shook && change && A[0] === ag[0] : undefined, pitchOnly: A ? shook && change && A[1] === ag[1] : undefined, agreeAlt: A ? shook && change && ci4Eq(ag, alt) : undefined,
    rejectCommand: A ? shook && change && ci4Eq(ag, alt) && x.why === 'control' : undefined, rejectQuality: A ? shook && change && ci4Eq(ag, alt) && x.why === 'form' : undefined, rejectRead: A ? shook && change && ci4Eq(ag, alt) && x.why === 'read' : undefined });
  return F;
}
// 一球を確定したあとの履歴の更新（finalCommit・finalMark の写し。記録で分かる項目だけ）
function ci4Commit(x, h, G) {
  const special = x.exception === 'MANUAL', forced = !!x.forced, a = Array.isArray(x.actual) ? x.actual : [], q = { t: a[0], z: num(a[1]), vel: num(a[2]), k: x.k };
  if (!special && x.plan && G.learn) h.plan = { ...x.plan };
  if (!forced && G.learn) {
    const known = h.last, prev = h.prev, b = num(x.before && x.before[0]), s = num(x.before && x.before[1]), c = h.count[b * 3 + s] || (h.count[b * 3 + s] = { n: 0 }); c.n++;
    const sw = q.k === 'inplay' || q.k === 'foul' || q.k === 'swing', inc = k => { h[k] = (h[k] || 0) + 1; };
    if (sw) { inc('sw'); if (q.t === 'st') inc('fastSw'); if (((PT_M[q.t] && PT_M[q.t][0]) || 0) <= -8) inc('slowSw'); if (q.z === 10) inc('lowChase'); if (q.z === 9) inc('highChase');
      if (finalLow(q.z)) inc('lowSw'); if (finalInner(q.z, x.side)) inc('innerSw'); if (finalOuter(q.z, x.side)) inc('outerSw'); }
    if (q.k === 'swing') inc('whiffs'); if (s === 2) { inc('twoN'); if (sw) inc('twoSw'); }
    h.cycle = !!prev && !!known && prev.t === q.t && known.t !== q.t;
    const old = h.mode, ag = x.ag || [], ok = q.z === ag[1], aft = x.after || [0, 0], bt = h.byType[q.t] || (h.byType[q.t] = [0, 0, 0, 0, 0]);
    bt[0]++; bt[1] += Number(q.k === 'swing'); bt[2] += Number(ok); bt[3] += q.vel; bt[4] += Number(sw); if (h.byZone[q.z]) { h.byZone[q.z][0]++; h.byZone[q.z][1] += Number(q.k === 'swing'); }
    h.n++; h.repeat = h.last?.t === q.t ? h.repeat + 1 : 1; h.prev = h.last;
    h.last = { t: q.t, z: q.z, ask: ag[1], vel: q.vel, k: q.k, result: x.result || '', ok, sw, side: x.side, hyp: x.plan ? x.plan.intent : undefined, pa: x.pa };
    const close = num(x.inn) >= 7 && Math.abs(num(x.diff)) <= 2, bit = num(x.mask);
    h.mode = h.mode === 'caution' ? (num(x.diff) >= 3 && !bit ? 'attack' : 'caution') : bit && close ? 'caution' : num(aft[1]) > num(aft[0]) ? 'attack' : 'balance';
    h.modeChanged = old !== h.mode;
    if (x.flight) { Object.assign(h.last, x.flight); h.last.fl = 1; }
    if (x.prop) G.publicP[x.p] = x.prop[0];
  }
  G.lastArm[x.team] = x.p;
}
// 文面を記録から作りなおして比べる（finalWords の写し）。{finishPitch} は記録に無いので、どの球種でもよいとする
// CI4 第2段.1：labels に finishPitch（判断のときの値）を渡したときだけ、その球種の名前で照らす
function ci4Render(tpl, labels) {
  const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), any = '(?:' + Object.values(PT_N).map(esc).join('|') + ')';
  let re = '', i = 0; const line = String(tpl);
  for (const m of line.matchAll(/\{(\w+)\}/g)) { re += esc(line.slice(i, m.index)); const k = m[1]; re += labels[k] === undefined ? any : esc(labels[k]); i = m.index + m[0].length; }
  re += esc(line.slice(i)); return new RegExp('^' + re + '$');
}
let CI4_TPL = null;
function ci4TplIndex() { if (CI4_TPL) return CI4_TPL; const m = new Map(); FINAL_RULES.forEach((r, i) => { for (const tp of r[6]) m.set(tp[0], { i, rule: r, text: tp[1] }); }); CI4_TPL = m; return m; }
function ci4Audit(N, opt) {
  const o = opt || {}, S = N && N.S, book = S && S.ai1035, games = book && Array.isArray(book.recent) ? book.recent : [], rulesBy = new Map(FINAL_RULES.map((r, i) => [r[0], i])), TI = ci4TplIndex();
  const chk = {}; for (const k of Object.keys(CI4_CHECKS)) chk[k] = { id: k, label: CI4_CHECKS[k].label, ci: CI4_CHECKS[k].ci.slice(), n: 0, fail: 0, skip: 0, ex: [] };
  const cond = {}, flagged = [], pname = id => { const p = N && N.L && N.L.players && N.L.players[id]; return p ? p.n : undefined; };
  let rows = 0, reasons = 0, gcount = 0;
  // CI4 第2段.1：通らない例は、ふつう最初の 8 件（ヘッドレスの出力は前と同じ）。画面の「すべて出す」は o.ex で増やす
  const exMax = Math.max(8, Math.min(5000, num(o.ex) | 0)), deepOn = !ci4DeepOff(), dp = { on: deepOn, reasons: 0, missing: 0, conds: 0, condOnly: 0, condFail: 0, diff: 0, fin: 0, finFail: 0 };
  const failAt = (k, x, r, why) => { const c = chk[k]; c.fail++; if (c.ex.length < exMax) c.ex.push({ game: x.id ? String(x.id).split(':')[0] : null, row: x.id, code: r ? r.code : null, template: r ? r.template : null, text: r ? r.text : null, why }); };
  for (const g of games) {
    const R = Array.isArray(g && g.rows) ? g.rows : []; if (!R.length) continue; gcount++;
    const flags = g.flags || null, G = { flags, learn: flags ? !!flags.duelLearning : true, legacy: g.tuning === 're24-1', lastArm: {}, publicP: {} }, hist = new Map();
    for (const x of R) {
      if (o.team && x.team !== o.team) { /* 履歴は両球団とも作る（相手の球の確定も同じ試合の状態） */ }
      rows++; const key = [x.c, x.p, x.b, x.side].join('|'); let h = hist.get(key); if (!h) { h = ci4NewH(); hist.set(key, h); }
      if (h.pa !== x.pa) { h.priorCounts = h.count; h.count = {}; h.prior = h.last; if (!G.legacy) h.plan = null; h.prev = h.last = null; h.repeat = 0; h.pa = x.pa; }
      const rs = Array.isArray(x.reason) ? x.reason : [], show = !o.team || x.team === o.team, reqR = rs.filter(r => r.phase !== 'agreement'), agR = rs.filter(r => r.phase === 'agreement');
      const first = reqR.length && reqR[0].ca ? reqR[0].ca : null, F = show && rs.length ? ci4Facts(x, h, G, first) : null, bad = new Set();
      if (show) {
        // 段階と主体
        if (reqR.length) { chk['stage.request'].n++; if (x.source !== 'C' || reqR.some(r => r.ca && !ci4Eq(r.ca, x.req))) { failAt('stage.request', x, reqR[0], x.source !== 'C' ? '捕手のサインでない球に要求の理由' : '要求の理由の候補が記録の捕手の要求とちがう'); bad.add('stage.request'); } }
        if (agR.length) { chk['stage.agreement'].n++; if (!num(x.reject) || agR.some(r => r.ca && !ci4Eq(r.ca, x.ag))) { failAt('stage.agreement', x, agR[0], !num(x.reject) ? '首振りの無い球に合意の理由' : '合意の理由の候補が記録の合意とちがう'); bad.add('stage.agreement'); } }
        // CI4 第1段.2 B-2：1035 は作戦で決めた球（forced。申告敬遠などの特別な球を除く）にも判断の理由を記録する（1035 の区間の finalCommit。記録の作り）。
        //   台帳の CI-267 は「捕手の自動判断と分類しない」なので、作戦の球は、画面の段（ci4LeadRows）が「作戦・手動」と分けて出すかを確かめる。申告敬遠・手動の球に理由が無いことの確かめは前と同じ
        if (x.forced || x.exception === 'MANUAL') { chk['stage.manual'].n++; const lr = x.exception === 'MANUAL' ? null : ci4LeadRows(null, x, null, x.side);
          if (x.exception === 'MANUAL' ? rs.length : !(lr && lr.manual)) { failAt('stage.manual', x, rs[0] || null, x.exception === 'MANUAL' ? '申告敬遠・手動の球に自動の理由' : '作戦・手動で決めた球を、画面が捕手の判断と分けて出していない'); bad.add('stage.manual'); } }
        // 同じ群・同じ規則
        if (rs.length > 1) { chk['group.dup'].n++; let dup = false; for (const ph of ['request', 'agreement']) { const gs = rs.filter(r => (r.phase === 'agreement') === (ph === 'agreement')).map(r => r.group); if (new Set(gs).size !== gs.length) dup = true; }
          if (new Set(rs.map(r => r.code)).size !== rs.length) dup = true; if (dup) { failAt('group.dup', x, rs[0], '同じ群または同じ規則の理由が重なった'); bad.add('group.dup'); } }
        for (const r of rs) {
          reasons++; const ri = rulesBy.get(r.code), rule = ri == null ? null : FINAL_RULES[ri];
          // CI4 第2段.1：判断のときの事実の写し（この起動のあいだに 1035 が作った理由の物だけ）
          const D = deepOn && r && typeof r === 'object' ? CI4_DEEP.get(r) : undefined, dc = D ? new Map(D.c) : null; if (D) dp.reasons++; else dp.missing++;
          // 比べた候補
          chk.compare.n++; if (!(num(r.alternative, -1) >= 0 && r.alternative !== r.candidate && num(r.delta) > 0) || (r.ca && r.aa && ci4Eq(r.ca, r.aa))) { failAt('compare', x, r, '比べた候補が無い・同じ・寄与が正でない'); bad.add('compare'); }
          // 差し込み
          const T = TI.get(r.template); chk['text.slots'].n++;
          if (!rule || !T || T.rule !== rule) { failAt('text.slots', x, r, '辞書に無い規則・文面'); bad.add('text.slots'); }
          else {
            const pr = rule[0].startsWith('prior_') ? h.prior : h.last, lab = { pitch: r.ca ? PT_N[r.ca[0]] : undefined, zone: r.ca ? lvCourse(r.ca[1], x.side) : undefined, pitcher: pname(x.p), prevPitch: pr ? PT_N[pr.t] : undefined };
            const needPrev = /\{prevPitch\}/.test(T.text);
            if (needPrev && !pr) { failAt('text.slots', x, r, '前の球が記録に無いのに {prevPitch} の文面'); bad.add('text.slots'); }
            else if (!ci4Render(T.text, lab).test(String(r.text))) { failAt('text.slots', x, r, '差し込みが記録と合わない（期待：' + String(T.text).replace(/\{(\w+)\}/g, (_, k) => k === 'finishPitch' ? '（決め球）' : lab[k] || '？') + '）'); bad.add('text.slots'); }
            // CI4 第2段.1：{finishPitch} は、判断のときの値（finalEvidence と同じ決め方の球種）があれば、その名前で照らす
            else if (D && /\{finishPitch\}/.test(T.text)) { dp.fin++; const fl = D.fin != null ? PT_N[D.fin] : undefined;
              if (!fl || !ci4Render(T.text, { ...lab, finishPitch: fl }).test(String(r.text))) { dp.finFail++; failAt('text.slots', x, r, '決め球の差し込みが判断のときの値（' + (fl || '不明') + '）と合わない'); bad.add('text.slots'); } }
            // 条件
            chk.cond.n++; let cf = false, df = false, rf = false, rn = false;
            // CI4 第2段.1：記録で決まらない条件は、判断のときの値があればそれで決める（deep）。どちらでも決まらないものだけを skip に残す。
            //   記録で決まる条件に判断のときの値もあれば、2つが同じかを数える（diff：記録から作りなおした事実の確かめ）
            for (const c of rule[4]) { const st = cond[c] || (cond[c] = { cond: c, ci: CI4_COND_CI[c] || null, n: 0, fail: 0, skip: 0, deep: 0, deepFail: 0, diff: 0, ex: [] }), val = F ? F[c] : undefined, dv = dc && dc.has(c) ? dc.get(c) : undefined;
              if (dv !== undefined) { dp.conds++; if (dv === false) { st.deepFail++; dp.condFail++; df = true; if (st.ex.length < 4) st.ex.push({ row: x.id, code: r.code, text: r.text, deep: true }); } }
              if (val === undefined) { if (dv === undefined) st.skip++; else { st.deep++; dp.condOnly++; } continue; }
              st.n++; if (!val) { st.fail++; cf = true; if (st.ex.length < 4) st.ex.push({ row: x.id, code: r.code, text: r.text }); }
              if (dv !== undefined) { rn = true; if (dv !== !!val) { st.diff++; dp.diff++; rf = true; } } }
            if (cf) { failAt('cond', x, r, '条件が記録と合わない（' + rule[4].filter(c => F && F[c] === false).join('・') + '）'); bad.add('cond'); }
            if (rule[4].some(c => (!F || F[c] === undefined) && !(dc && dc.has(c)))) chk.cond.skip++;
            if (D) { chk['cond.deep'].n++; if (df) { failAt('cond.deep', x, r, '判断のときに条件が成り立っていない（' + rule[4].filter(c => dc.get(c) === false).join('・') + '）'); bad.add('cond.deep'); } } else chk['cond.deep'].skip++;
            if (D && rn) { chk['cond.recon'].n++; if (rf) { failAt('cond.recon', x, r, '記録から作りなおした条件が判断のときとちがう（' + rule[4].filter(c => F && F[c] !== undefined && dc.has(c) && dc.get(c) !== !!F[c]).join('・') + '）'); bad.add('cond.recon'); } } else if (!D) chk['cond.recon'].skip++;
          }
        }
        if (bad.size) flagged.push({ row: x.id, team: x.team, pa: x.pa, n: x.n, checks: [...bad] });
      }
      ci4Commit(x, h, G);
    }
  }
  const conds = Object.values(cond).sort((a, b) => (b.fail + b.deepFail) - (a.fail + a.deepFail) || (b.n + b.deep) - (a.n + a.deep) || (a.cond < b.cond ? -1 : 1));
  return { v: CI4_V, games: gcount, rows, reasons, team: o.team || null, checks: Object.values(chk), conds, flagged, deep: dp,
    scope: '捕手リードAIの詳細な記録（直近3試合・各600球まで）。規則の条件は、記録で決まるものを記録で確かめ、記録で決まらないもの（打者の読み・疲れの内訳など）は、判断のときの事実があればそれで確かめる。判断のときの事実は保存しないので、この起動のあいだに進めた自分の球団の試合（記録が詳しく残る試合）だけ' };
}
// 1球の行の印（画面用）：検査に通らなかった検査の名前
const CI4_FLAG = new WeakMap();
function ci4FlagMap(N) { const S = N && N.S, book = S && S.ai1035; if (!book) return new Map(); const c = CI4_FLAG.get(book); const sig = (book.recent || []).map(g => g.key + ':' + (g.rows || []).length).join('|') + '|' + ci4DeepKey();
  if (c && c.sig === sig) return c.m; const A = ci4Audit(N, {}), m = new Map(A.flagged.map(f => [f.row, f.checks])); CI4_FLAG.set(book, { sig, m, audit: A }); return m; }

// ============================ 第2段.2b（候補9）：自分の球団だけのサインの履歴（読むだけ） ============================
// 仕様 第118章：自分の球団かどうかは、試合の守備の球団（行の team）と監督の操作する球団を比べて決める。第126章：呼び出し側の teamId の申告だけで権限を与えない。
// 第127章：所有の球団が確定できない行は保留（返さず数だけ）。元は S.ai1035.recent（記録が詳しく残った試合の直近3つ。列は全球団で1つで、ふつうは自分の球団の試合だけが詳しく残る。各600球まで・確定したサインだけ。第2段.2b-3 で説明を直した）。行は記録のまま写す（欄を作らない）。
// 試合の欄は key・y・round・day・home・away・score だけ（その試合の両球団の集計 calls・flags・stat・pitches は返さない）。
function ci4MyTeam(N) { return (N && N.mgr && N.mgr.team) || (N && N.me && N.me.team) || null; }
function ci4OwnSigns(N, A) {
  const my = ci4MyTeam(N), S = N && N.S;
  if (A.team != null && A.team !== my) return { code: 'NOT_MY_TEAM', error: 'サインの履歴を読めるのは自分の球団だけ' };
  const rec = S && S.ai1035 && Array.isArray(S.ai1035.recent) ? S.ai1035.recent : [];
  const out = { v: CI4_V, team: my, source: 'S.ai1035.recent（記録が詳しく残った試合の直近3つ。列は全球団で1つ。ふつうは自分の球団の試合だけが詳しく残る。ai1035Log=\'all\' などでほかの試合も詳しく残ると、自分の試合が押し出される。各試合600球まで。確定したサインだけで、失効したサインは記録に無い。試合の途中の球は、試合が終わるまで入らない）', games: [], total: 0, excluded: { opponent: 0, otherGames: 0 }, held: { noTeam: 0 } };
  if (A.game != null) { out.gameAsked = A.game; out.gameFound = rec.some(g => g && g.key === A.game); }   // 第2段.2b-2：key の書き間違いと「recent に無い」を区別できるように（自分の球団が出ない試合でも真）
  if (my == null) return ci4Clone(out);   // 自分の球団が無い（相手の情報を返さない）
  for (const g of rec) {
    if (!g || (A.game != null && g.key !== A.game)) continue;
    if (g.home !== my && g.away !== my) { out.excluded.otherGames++; continue; }
    const rows = [], all = Array.isArray(g.rows) ? g.rows : [];
    for (const r of all) {
      if (!r || r.team == null) { out.held.noTeam++; continue; }
      if (r.team !== my) { out.excluded.opponent++; continue; }
      rows.push(r);
    }
    out.games.push({ key: g.key, y: g.y, round: g.round, day: g.day, home: g.home, away: g.away, score: g.score, n: rows.length, cut: all.length < 600 ? false : typeof g.pitches === 'number' && Number.isFinite(g.pitches) ? g.pitches > all.length : null, rows });   /* 第2段.2b-4：数の型で有限のときだけ（文字・真偽・配列などは null） */   // cut：600球の上限で行が切れた（第2段.2b-2。pitches そのものは返さない）。第2段.2b-3：行が600以上で pitches が数でない（古い記録）ときは null（分からない）
    out.total += rows.length;
  }
  return ci4Clone(out);   // 独立した写し（CI-323）
}

// ============================ ヘッドレス：読むだけの入口（独立した写しを返す） ============================
function hlCi4(N, what, a) {
  const A = a || {}, S = N && N.S;
  if (what === 'dict') return ci4Clone({ v: CI4_V, dict: ci4DictStats(FINAL_RULES), fire: ci4DictFire(FINAL_RULES, S && S.ai1035), repeat: ci4Repeat(S && S.ai1035 && S.ai1035.recent, { team: A.team || null }) });
  if (what === 'own') return ci4OwnSigns(N, A);   // 第2段.2b（候補9）：自分の球団だけのサインの履歴
  if (what === 'audit') { const r = ci4Clone(ci4Audit(N, { team: A.team || null })); if (!A.detail) r.flagged = r.flagged.slice(0, 50); return r; }   // P-1：写してから切る（メモの値を書きかえない）
  const ys = typeof plogYears === 'function' ? plogYears(N) : [], y = A.year != null ? +A.year : (ys.includes(num(S && S.y)) ? num(S.y) : ys[0]);
  const C = y != null && typeof plogCols === 'function' ? plogCols(N, y) : null, f = { team: A.team || null, c: A.catcher || A.c || null, p: A.pitcher || A.p || null };
  for (const k of Object.keys(f)) if (!f[k]) delete f[k];
  if (what === 'center') return ci4Clone({ v: CI4_V, years: ys, ...(ci4Center(C, f, A.by || 'all') || { y, empty: true }) });
  if (what === 'count') return ci4Clone({ v: CI4_V, years: ys, ...(ci4Count12(C, f) || { y, empty: true }) });
  if (what === 'battery') return ci4Clone({ v: CI4_V, ...ci4Battery(N, A.kind || 'C', A.year) });
  return { error: 'unknown ' + what };
}

// ============================ C2：生中継の「捕手の要求」を投球の前に分かるようにする ============================
// finalNegotiate（1035 の区間）は、元を先に呼んでから読むだけ。試合中の画面（ctx.live）のときだけ、候補の番号を球種・コースに直して WeakMap に置く
const CI4_AUD = new WeakMap();
{
  const _fn = finalNegotiate; finalNegotiate = function (st, o, n, r) {
    const a = _fn.apply(this, arguments);
    try { if (a && st && st.ctx && st.ctx.live && o && Array.isArray(o.targets)) { const T = o.targets, pz = i => (i != null && i >= 0 && T[i]) ? [T[i].t, T[i].z] : null;
      CI4_AUD.set(a, { req: pz(a.requested), first: pz(a.initial), pitcher: pz(a.pitcher), agreed: pz(a.agreed), rc: (a.reason || []).map(x => pz(x.candidate)), gc: (a.agreement || []).map(x => pz(x.candidate)) }); } } catch (e) { }
    return a;
  };
}
// CI4 第2段.1（深い事実性の検査・候補1）：finalEvidence（1035 の区間）は、元を先に呼んでから読むだけ。返り値・引数・r を書きかえない。例外を外に出さない。
//   記録が詳しく残る試合（st.g.final.detail：自分の球団の試合・生中継など。finalCommit が理由を S.ai1035 に残す試合）だけ、返った理由ごとに
//   その瞬間の r.f で、規則の rule[4] の各条件の真偽（finalApplicable と同じく真か偽か）と、{finishPitch} の球種（finalEvidence と同じ決め方：
//   future ? future.t : r.f.weapon。future は r.work.continuations と finalNextId から）を写す。finalNextId は読むだけの関数。
{
  let ruleBy = null;
  const _fe = finalEvidence; finalEvidence = function (r, ids, chosen, other, phase) {
    const out = _fe.apply(this, arguments);
    try { const s0 = r && r.st; if (s0 && s0.ctx && s0.ctx.live && s0.g && s0.g.final) CI4_LIVE.set(s0.ctx, s0.g.final); } catch (e) { }   // CI4 PRG2 PRG-0 D1：参照を置くだけ（深い検査の切りかえに関係なく）
    try { const s0 = r && r.st; if (Array.isArray(out) && s0 && s0.ctx && s0.ctx.live && s0.cnt && s0.F && s0.F.T && s0.b && s0.p) { const sn = Object.freeze({ pa: s0.pa, n: (s0.cnt.n | 0) + 1, before: Object.freeze([s0.cnt.b, s0.cnt.s]), mask: s0.bit, outs: s0.outs, diff: s0.diff, inn: s0.inn, bt: +s0.bottom, side: s0.side, b: s0.b.id, p: s0.p.id, team: s0.F.T.id }); for (const x of out) if (x && typeof x === 'object') CI4_PRE.set(x, sn); } } catch (e) { }   // CI4 PRG2 PRG-1：写しを置くだけ
    try {
      if (Array.isArray(out) && out.length && !ci4DeepOff() && r && r.f && r.st && r.st.g && r.st.g.final && r.st.g.final.detail) {
        if (!ruleBy) ruleBy = new Map(FINAL_RULES.map(x => [x[0], x]));
        const f = r.f, w = r.work, fu = w && w.continuations && r.source && r.source.targets ? r.source.targets[finalNextId(w, chosen)] : null, fin = fu ? fu.t : f.weapon;
        for (const x of out) { const rule = x && typeof x === 'object' ? ruleBy.get(x.code) : null; if (!rule) continue; CI4_DEEP.set(x, { c: rule[4].map(c => [c, !!f[c]]), fin, ph: phase }); CI4_DEEPS.reasons++; }
        CI4_DEEPS.calls++;
      }
    } catch (e) { CI4_DEEPS.err++; }
    return out;
  };
}
// 一球の段（画面用・試験用）。d＝投球前の判断（V.leadCall）、t＝投球のあとの記録（q.final1035）、q＝投球
// CI4 第1段.3（U-2 の見なおし4回目 指摘1）：ext＝投球の前の作戦（{ sign: 配球サインのコース, pitchout }）。1035 の finalCommit は配球サイン・ウエストのある球を forced（手動・作戦）に数える。
//   配球サインのとき 1035 はそのコースの候補だけから第1候補を選ぶ（finalEligible・leadOptions）。最初のサインが指定コースに入っていれば出し手は「捕手」のまま残る（finalNegotiate）。だから出し手だけでなく ext でも手動・作戦と分ける。
const CI4_REQ_SIGN = '捕手の要求（指定したコースの中で選んだ球）', CI4_REQ_MAN = '捕手の要求（作戦・手動の指示のあとの記録）';
function ci4LeadRows(d, t, q, side, ext) {
  const S = { C: '捕手', P: '投手', M: '手動・作戦' }, rows = [];
  if (d) { const x = d.audit ? CI4_AUD.get(d.audit) : null, ini = d.initial ? [d.initial.t, d.initial.z] : null, ag = d.agreed ? [d.agreed.t, d.agreed.z] : null, top = d.pitcherTop ? [d.pitcherTop.t, d.pitcherTop.z] : null, rj = num(d.rejects);
    rows.push({ k: 'agreed', label: '合意', v: ci4Pz(ag, side) + '　首振り' + rj + '回' });
    const zs = !!(ext && ext.sign != null), man = d.source === 'M' || zs || !!(ext && ext.pitchout), pa = (x && x.pitcher) || top;
    rows.push({ k: 'req', label: zs ? CI4_REQ_SIGN : man ? CI4_REQ_MAN : '捕手の要求（捕手リードAIの第1候補）', v: x && x.req ? ci4Pz(x.req, side) : '未記録' });
    rows.push({ k: 'first', label: `最初のサイン（${S[d.source] || '未記録'}）`, v: ci4Pz(ini, side) });
    // CI4 第1段.2 B-4・B-6：見出しを理由の文の言葉「代案」にそろえた。最初のサインが投手のときは、代案ではない（「なし」と出していた）
    // CI4 第1段.3（指摘2）：1035 の理由の文は投手の案（監査の pitcher）を「投手の代案」と呼ぶ。最初のサインが投手で首振りがあるときも投手の案を出し、最初のサインと同じ球ならそう書く
    rows.push({ k: 'alt', label: '投手の代案', v: d.source === 'P' ? (rj > 0 && pa ? ci4Pz(pa, side) + (ini && ci4Eq(pa, ini) ? '（最初のサインと同じ）' : '') : '—（最初のサインが投手）') : rj > 0 && top ? ci4Pz(top, side) : 'なし' });
    const why = []; for (const r of (d.audit && d.audit.agreement) || []) why.push({ phase: 'agreement', text: r.text }); for (const r of (d.audit && d.audit.reason) || []) why.push({ phase: 'request', text: r.text });
    return { rows, why, hasAudit: !!d.audit, refusal: d.refusal || null, manual: man, sign: zs, src: d.source || null };
  }
  if (t) { const rj = num(t.reject), rq0 = (Array.isArray(t.reason) ? t.reason : []).find(r => r.phase !== 'agreement' && r.ca), first = q && q.call ? [q.call.t, q.call.z] : rq0 ? rq0.ca : null;
    rows.push({ k: 'agreed', label: '合意', v: ci4Pz(t.ag, side) + '　首振り' + rj + '回' });
    const src = t.lead || t.source, man = !!t.forced || src === 'M';
    rows.push({ k: 'req', label: man && t.exception !== 'MANUAL' ? CI4_REQ_MAN : '捕手の要求（捕手リードAIの第1候補）', v: t.exception === 'MANUAL' ? '—（申告敬遠・手動）' : ci4Pz(t.req, side) });
    rows.push({ k: 'first', label: `最初のサイン（${S[src] || '未記録'}）`, v: first ? ci4Pz(first, side) : '記録なし' });
    // CI4 第1段.2 B-4・B-6：「代案」にそろえた。最初のサインが投手のときは「—」。首振りが無くても、記録に投手の第1希望（prop）があれば出す（場面 C で投手の案が出なかった）
    rows.push({ k: 'alt', label: '投手の代案', v: src === 'P' ? (rj > 0 && t.prop ? ci4Pz(t.prop, side) + (first && ci4Eq(t.prop, first) ? '（最初のサインと同じ）' : '') : '—（最初のサインが投手）') : rj > 0 && t.prop ? ci4Pz(t.prop, side) : 'なし' });
    if (t.prop && !(rj > 0 && src !== 'P')) rows.push({ k: 'top', label: '投手の第1希望', v: ci4Pz(t.prop, side) });
    rows.push({ k: 'actual', label: '実投球', v: Array.isArray(t.actual) ? ci4Pz(t.actual, side) + (t.actual[2] ? `　${t.actual[2]}km/h` : '') : '未記録' });
    const rs = Array.isArray(t.reason) ? t.reason : [], why = [...rs.filter(r => r.phase === 'agreement'), ...rs.filter(r => r.phase !== 'agreement')].map(r => ({ phase: r.phase === 'agreement' ? 'agreement' : 'request', text: r.text }));
    // CI4 第1段.2 B-2（CI-267）：記録の forced（作戦・手動で決めた球）は、捕手の自動判断と分けて出す。1035 はこの球にも判断の理由を記録する（理由の文は変えない）
    return { rows, why, hasAudit: true, refusal: t.why || null, manual: man, sign: false, src: src || null };
  }
  return null;
}

// ============================ P-1：配球の監査の集計のメモ（キャッシュ）。work/s1/CACHE_PRINCIPLES.md の C1〜C10 に従う ============================
// 試験 P-1（ブラウザ）で、欄を開いたまま画面を開きなおす描きなおしが 100 ms を超えた（全試合の欄 223 ms・保存中の試合の欄 121 ms）。
// 測った時間（ヘッドレス、2004 年の記録 270,057 球）：中央 ci4Center 69〜131 ms・12カウント ci4Count12 83〜90 ms・要求の達成（ci4Battery の一球の記録の部分）9〜86 ms・
//   理由の検査 ci4Audit 38〜53 ms・文面の反復 ci4Repeat 13〜16 ms。辞書 ci4DictStats 1〜2 ms・今季の発火 ci4DictFire 1〜6 ms は安いのでメモしない（C9）。
// 鍵（C1・C2：値を決める入力を全部、丸めずに）：
//   ci4Center(C, f, by)・ci4Count12(C, f)・ci4BatPlog(C, K)：値は C（plogCols が作る列の物）と f・by・K、定数（CI4_MIN・HRP_COUNTS・finalHigh などの純粋な関数）だけで決まる。
//     C は作ったあと P・A・id・tp・rk・g を書きかえない（plogPrep が足すのは別の欄）。記録がふえると plogCols は新しい C を作るので、C の物そのものを鍵にする（WeakMap）。
//     f は全部のキーを、値の型と文字で鍵にする（物の値があるときはメモしないで数える）。
//   ci4Audit(N, opt)・ci4Repeat(recent, opt)：値は S.ai1035.recent の中身・その中の投手の名前（N.L.players[id].n。理由の文面の差し込み）・FINAL_RULES（1035 の定数）・opt だけで決まる。
//     鍵＝recent の JSON の文字そのもの＋投手の名前の JSON＋opt（試合の途中で行が足されても、文字が変わるので古い値は使われない）。
// C3：消すのは時間だけ。上限 CI4_MEMO.max 件（全部の合計）を超えたら全部消す（いちばん単純な方式）。recent の鍵の値は、検査と反復でそれぞれ1組だけ持つ（新しい鍵が来たら入れかえる）。
// C4：返す値は凍結する（呼び出し元が書きかえられない）。ヘッドレスは ci4Clone の写しを返す。
// C5：乱数・時計を使わない。C6・C7：セーブに入れない（モジュールの変数）。C10：ci4MemoCtl({ off: true }) か window.__CI4_MEMO_OFF で正本（メモなし）。
const CI4_MEMO = { off: false, max: 256, n: 0, hit: 0, miss: 0, purge: 0, skip: 0, byC: new WeakMap(), rec: { audit: null, repeat: null } };
const ci4MemoOff = () => { if (CI4_MEMO.off) return true; try { return typeof window !== 'undefined' && !!window.__CI4_MEMO_OFF; } catch (e) { return false; } };
const ci4Freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) ci4Freeze(o[k]); } return o; };
function ci4MemoPurge() { CI4_MEMO.byC = new WeakMap(); CI4_MEMO.rec = { audit: null, repeat: null }; CI4_MEMO.n = 0; CI4_MEMO.purge++; }
// 試験・測る用：{ off, max, purge, reset } を受けて、いまの数を返す（画面には出さない）
function ci4MemoCtl(o) { const a = o || {}; if ('off' in a) CI4_MEMO.off = !!a.off; if (a.max != null) { CI4_MEMO.max = Math.max(1, +a.max | 0); if (CI4_MEMO.n > CI4_MEMO.max) ci4MemoPurge(); } if (a.purge) ci4MemoPurge();
  if (a.reset) { CI4_MEMO.hit = CI4_MEMO.miss = CI4_MEMO.purge = CI4_MEMO.skip = 0; }
  return { off: CI4_MEMO.off, max: CI4_MEMO.max, n: CI4_MEMO.n, hit: CI4_MEMO.hit, miss: CI4_MEMO.miss, purge: CI4_MEMO.purge, skip: CI4_MEMO.skip, rec: Object.fromEntries(Object.entries(CI4_MEMO.rec).map(([k, r]) => [k, r ? { n: r.m.size, keyLen: r.key.length } : null])) }; }
// f の鍵：全部のキーを並べ、値の型と文字。物の値（文字・数・真偽・null 以外）があれば null（メモしない）
const ci4MemoKeyF = f => { if (f == null) return 'nil'; if (typeof f !== 'object') return null; const ks = Object.keys(f).sort(), out = [];
  for (const k of ks) { const v = f[k], t = v === null ? 'null' : typeof v; if (!(t === 'string' || t === 'number' || t === 'boolean' || t === 'null' || t === 'undefined')) return null; out.push(k + '\u0001' + t + '\u0001' + String(v)); } return out.join('\u0002'); };
const ci4MemoC = (C, key, calc) => {
  if (ci4MemoOff() || !C || typeof C !== 'object' || key == null) { CI4_MEMO.skip++; return calc(); }
  let m = CI4_MEMO.byC.get(C); if (m && m.has(key)) { CI4_MEMO.hit++; return m.get(key); }
  const v = ci4Freeze(calc()); CI4_MEMO.miss++;
  if (CI4_MEMO.n + 1 > CI4_MEMO.max) ci4MemoPurge();
  m = CI4_MEMO.byC.get(C); if (!m) { m = new Map(); CI4_MEMO.byC.set(C, m); } m.set(key, v); CI4_MEMO.n++; return v;
};
// recent の鍵：recent の JSON＋その中の投手の名前＋（呼び出しの種類と opt）
const ci4MemoRecKey = (N, recent) => { let pn = null; try { const ps = N && N.L && N.L.players, ids = new Set(); for (const g of (Array.isArray(recent) ? recent : [])) for (const x of (g && Array.isArray(g.rows) ? g.rows : [])) if (x && x.p != null) ids.add(x.p);
  pn = JSON.stringify([...ids].sort().map(id => [id, ps && ps[id] ? ps[id].n : undefined])); } catch (e) { pn = null; }
  let rj = null; try { rj = JSON.stringify(recent === undefined ? null : recent); } catch (e) { rj = null; } return rj == null || pn == null ? null : rj + '\u0003' + pn; };
const ci4MemoRec = (slot, key, sub, calc) => {
  if (ci4MemoOff() || key == null || sub == null) { CI4_MEMO.skip++; return calc(); }
  let r = CI4_MEMO.rec[slot]; if (r && r.key === key && r.m.has(sub)) { CI4_MEMO.hit++; return r.m.get(sub); }
  const v = ci4Freeze(calc()); CI4_MEMO.miss++;
  if (!r || r.key !== key) { if (r) CI4_MEMO.n -= r.m.size; r = CI4_MEMO.rec[slot] = { key, m: new Map() }; }
  if (CI4_MEMO.n + 1 > CI4_MEMO.max) { ci4MemoPurge(); r = CI4_MEMO.rec[slot] = { key, m: new Map() }; }
  r.m.set(sub, v); CI4_MEMO.n++; return v;
};
// 包み（元の関数＝正本を、メモの外れのときと off のときに呼ぶ）
{
  const _ce = ci4Center, _c12 = ci4Count12, _bp = ci4BatPlog, _au = ci4Audit, _rp = ci4Repeat;
  ci4Center = function (C, f, by) { const kf = ci4MemoKeyF(f); return ci4MemoC(C, kf == null ? null : 'center\u0004' + kf + '\u0004' + (typeof by) + ':' + String(by), () => _ce.call(this, C, f, by)); };
  ci4Count12 = function (C, f) { const kf = ci4MemoKeyF(f); return ci4MemoC(C, kf == null ? null : 'count12\u0004' + kf, () => _c12.call(this, C, f)); };
  ci4BatPlog = function (C, K) { return ci4MemoC(C, 'bat\u0004' + (typeof K) + ':' + String(K), () => _bp.call(this, C, K)); };
  // 理由の検査・文面の反復：S.ai1035.recent が同じ中身で、同じ opt なら同じ値
  ci4Audit = function (N, opt) { const S = N && N.S, book = S && S.ai1035, rec = book && Array.isArray(book.recent) ? book.recent : []; const ko = ci4MemoKeyF(opt);
    if (ci4MemoOff() || ko == null) { CI4_MEMO.skip++; return _au.call(this, N, opt); } return ci4MemoRec('audit', ci4MemoRecKey(N, rec), 'audit\u0004' + ko + '\u0004' + ci4DeepKey(), () => _au.call(this, N, opt)); };
  ci4Repeat = function (recent, opt) { const ko = ci4MemoKeyF(opt);
    if (ci4MemoOff() || ko == null) { CI4_MEMO.skip++; return _rp.call(this, recent, opt); }
    let rj = null; try { rj = JSON.stringify(recent === undefined ? null : recent); } catch (e) { rj = null; }
    return ci4MemoRec('repeat', rj, 'repeat\u0004' + ko, () => _rp.call(this, recent, opt)); };
}

const CI4_PCL = '球数';   // CI4 第2段.2c-1 H6(ii)：行の球数の名前（計画 H-T9(d)）
// ---- C2：球跡タブの配球の段（元：試合采配「球跡タブ：大きなコース図と配球」の包み。文字の段のほかは同じ。元の包みを写したもの）----
if (typeof lv4TrkTab === 'function') {
  const _ci4trk = lv4TrkTab;
  // 2026-12-07 06:24 U-2 の見なおし 指摘1：打席のあいだ（前の打席の球を図に出すとき）、図の内外・色が今の打者の向きで、前の打者への球と食いちがっていた（前からある。CI4 の行が正しくなって同じ欄で見えるようになった）。
  //   見るだけのとき：図の内外・色を、点を打った球の打者（前の打者）にそろえる。配球サインを選ぶとき（図をタップしてサイン）：サインは今の打者への球なので向きは変えず、図の下に「点＝前の打者／色・内外＝今の打者」と書く。
  // 2026-12-07 07:20 U-2 の見なおし2回目 指摘②：打席のあいだ、「前の打席」の見出しの下に、いまの投手・捕手・球数・カウントの行が出ていた（前の打席の球のカウントに見えた）。
  //   CI4 の段が前の打席を出すときは、その行を見出しの前に「いま　」を付けて出す（行の中身は同じ）。指摘①：図の下の「点＝…／色・内外＝…」を、いちばん弱い灰色から注意の色にした。
  //   切りかえ：window.__CI4ZONE_OFF（真なら前と同じ図）。lv4ZoneStats は渡した入れ物に __zs を書くので、V に書かないよう前の打者の入れ物はここで作る。
  const CI4_ZE = new WeakMap(), ci4ZoneE = L => { let o = CI4_ZE.get(L); if (!o || o.bid !== L.bid) { o = { bid: L.bid, pid: L.pid }; CI4_ZE.set(L, o); } return o; };
  lv4TrkTab = function (c, V, L, y, cw) {
    if ((typeof window !== 'undefined' && window.__DOT_OFF) || CI4_OFF()) return _ci4trk.apply(this, arguments);
    try {
      const e = V.cur, seq = V.seq && V.pi ? V.seq.slice(0, V.pi) : V.last && V.last.seq ? V.last.seq : [], bt = e ? V.ctx.P(e.bid) : V.last ? V.ctx.P(V.last.bid) : null, inLeft0 = !bt || leadSide(bt,V.ctx.P((e||V.last||{}).pid)||{})!=='L', last = seq[seq.length - 1];
      const myPit = !!(e && e.side === 'pit' && !V.auto.pit && !V.done), sign = myPit ? V.cmd.sign : null, y0 = y, G = { zw: 123, zh: 141, r: 24, zx: 8 + 24 + 4, zy: 34 + 20 + 24 };
      const zOn = !(typeof window !== 'undefined' && window.__CI4ZONE_OFF), zLast = zOn && !(V.seq && V.pi) && V.last && V.last.seq && V.last.seq.length ? V.last : null, zFlip = !!(zLast && !myPit), zbt = zFlip ? V.ctx.P(zLast.bid) : null,
        inLeft = zFlip ? (!zbt || leadSide(zbt, V.ctx.P(zLast.pid) || {}) !== 'L') : inLeft0, zE = zFlip ? ci4ZoneE(zLast) : (e || V.lastE), zNote = zLast && myPit && e && zLast.bid !== e.bid ? zLast : null;
      const own=(!e || e.side==='pit') && (V.seq && V.pi ? e && e.side==='pit' : V.last && !V.last.mine);
      const d=e && e.side==='pit'?V.leadCall:null, shown=d || (own && last && last.call ? {initial:last.call,agreed:last.agreed,reason:last.reason,rejects:last.rejects,source:last.source,style:last.style,stage:last.stage,refusal:last.refusal}:null);
      const detail=V.N && V.N.gopt && V.N.gopt.leadDetail===2;
      const ci4Last=!d&&!(V.seq&&V.pi)&&V.last&&V.last.seq?V.last:null, ci4B=ci4Last?V.ctx.P(ci4Last.bid):bt, ci4Hand=ci4B?leadSide(ci4B,V.ctx.P((ci4Last||e||V.last||{}).pid)||{}):'R', ci4L0=shown?ci4LeadRows(d, d?null:(last&&last.final1035)||null, last, ci4Hand, d&&myPit?{sign,pitchout:!!(V.sent&&V.sent.pitchout)}:null):null, ci4L=ci4L0&&typeof prg2LiveWhy==='function'?prg2LiveWhy(ci4L0, V, d, d?null:(last&&last.final1035)||null):ci4L0; /* CI4 PRG2 PRG-0 D5：理由の文だけを理由の生成 2.0 の文にする（切っているときは同じ物） */
      const key = `${(e || V.lastE || {}).bid || ''}|${seq.length}|${last ? `${last.t}${last.k}${last.u}${last.v}${last.bx}${last.hang ? 'h' : ''}` : ''}|${inLeft ? 1 : 0}|${myPit ? 1 : 0}|${sign}|${shown?shown.initial.t+shown.initial.z+shown.agreed.t+shown.agreed.z+shown.reason+shown.style+shown.stage+shown.refusal:''}|${detail}|${ci4L?JSON.stringify(ci4L.rows)+ci4L.why.length+(ci4L.prg2||''):''}|${ci4Last&&ci4L?ci4Last.bid:''}|${zFlip?'z'+zLast.bid:''}|${zNote?'n'+zNote.bid:''}`;
      y = dotPanel(c, V, 'trk', key, cw, y, K => {
        const P = DOT_PAL, W = K.W, zw = 123, zh = 141, r = 24, bx = 8, bw = zw + r * 2 + 8, zx = bx + r + 4, zy = 34 + 20 + r, listX = bx + bw + 8, listW = W - listX - 10, rowH = 40;
        if (!K.dry) K.win(0, 0, W, K.H, '投球コース', myPit ? (sign != null ? 'サイン中（タップで解除）' : '図をタップで配球サイン') : seq.length ? `${seq.length}球` : '', myPit ? NU.gold : null);
        K.text('高め', zx + zw / 2, 34, P.t2, { align: 'center' }); /* CI4 第1段.2 B-3（U-2 の3回目の指摘1）：前の打者への球の点を、今の打者の向きの図に出すとき（配球サインを選ぶとき）は、上の内外の文字に「※」を付けて注意の色にし、説明（※点＝…／※色・内外＝…）を図のすぐ下（低めの下）に出す。図の位置・大きさ・タップの範囲は変えない */ const zMk = zNote ? '※' : '', zInk = zNote ? P.warn : P.t3; K.text(`◀${inLeft ? '内' : '外'}${zMk}`, bx + 2, 34, zInk); K.text(`${zMk}${inLeft ? '外' : '内'}▶`, bx + bw - 2, 34, zInk, { align: 'right' });
        dotZone(K, V, zE, zx, zy, zw, zh, r, { nums: true, fade: seq.length ? 0.6 : 1 });
        K.text('低め', zx + zw / 2, zy + zh + r + 4, P.t2, { align: 'center' });
        let ly = zy + zh + r + 26; if (zNote) { /* CI4 第2段.2a（U-2 の見なおし5回目の指摘2）：注の名前を「…」で切らない。幅に入らないときは語の切れ目（まとまりの間）で次の行に送り、1つのまとまりが幅より長いときだけ字で折る。「※色・内外＝○○から」を「※色・内外は、いまの打者 ○○に合わせた」に言いかえた（意味は同じ：図の色・内外は今の打者の向き） */ const nW = bw - 4, nPut = tk => { const outL = []; let cur = ''; for (const t of tk) { if (cur && K.tw(cur + t, 16) > nW) { outL.push(cur); cur = ''; } if (!cur && K.tw(t, 16) > nW) { for (const ch of Array.from(t)) { if (cur && K.tw(cur + ch, 16) > nW) { outL.push(cur); cur = ''; } cur += ch; } } else cur += t; } if (cur) outL.push(cur); for (const l of outL) { K.text(l, bx + 4, ly, P.warn, { size: 16 }); ly += 20; } }; nPut(['※点＝', lvName(V, zNote.bid), 'への球']); nPut(['※色・内外は、', 'いまの打者 ', lvName(V, e.bid) + 'に合わせた']); /* CI4 第2段.2c-1 H5(ii)：「に合わせた」で行を始めない（名前とまとめる） */ ly += 2; } K.text('赤＝得意', bx + 4, ly, '#e86060'); K.text('青緑＝苦手', bx + bw - 2, ly, '#3fb7b7', { align: 'right' }); ly += 20;
        K.ring(bx + 8, ly + 8, '#aab6d6', 2); K.line(bx + 12, ly + 8, bx + 30, ly + 8, '#aab6d6', 2, 2); K.text('直球ならここ→実際', bx + 36, ly, P.t3, { size: 16 }); ly += 22;
        /* CI4 第2段.2a（第1段.3 C-T9 の中の指摘＝U-2 の見なおし5回目の指摘1）：図の十字の印の凡例。十字を描くとき（shown があるとき）だけ出す。黄色の破線の十字＝最初のサイン（CI4 の段が無いときの行の名前は「要求」なのでそれに合わせる）、水色の十字＝合意。2つが同じ区画のとき（十字が重なる）は「合意（同じ所）」。色・形は下の十字の描き方と同じ。図の位置・大きさ・タップの範囲は変えない */
        /* CI4 第2段.2c-1 H1・H4：十字の凡例の2行は、下の行（最初のサイン・合意）の頭の印に移した。ここには球の順の点線（dotPitches が描く灰色の1ドットの点線）の凡例を出す（2球以上のときだけ。色・形は同じ） */
        if (seq.length >= 2) { K.line(bx + 10, ly + 8, bx + 30, ly + 8, '#8c97b8', 1, 1); K.text('＝投げた順', bx + 36, ly, P.t3, { size: 16 }); ly += 22; }
        if (sign != null) { const s = sign; let rx, ry, rw, rh; if (s < 9) { rx = zx + (s % 3) * zw / 3; ry = zy + Math.floor(s / 3) * zh / 3; rw = zw / 3; rh = zh / 3; } else if (s === 9) { rx = zx; ry = zy - r; rw = zw; rh = r; } else if (s === 10) { rx = zx; ry = zy + zh; rw = zw; rh = r; } else if (s === 11) { rx = zx - r; ry = zy; rw = r; rh = zh; } else { rx = zx + zw; ry = zy; rw = r; rh = zh; }
          for (let k = 0; k < 3; k++) K.box(Math.round(rx) + k, Math.round(ry) + k, Math.round(rw) - k * 2, Math.round(rh) - k * 2, NU.gold); }
        if(shown) { /* CI4 第2段.2c-1 H2：合意＝その区画を囲む水色の枠（2 ドット、区画の内側に 3 ドットあけ、外と内に暗い縁）。区画の打率の数字を隠さない。最初のサイン＝黄色の破線の十字（暗い縁。横の腕は中心から 13〜17、縦の腕は 8〜12 で数字の外） */
          const OUT='#050914', cell=z=>{if(z<9)return[zx+(z%3)*zw/3,zy+Math.floor(z/3)*zh/3,zw/3,zh/3];if(z===9)return[zx,zy-r,zw,r];if(z===10)return[zx,zy+zh,zw,r];if(z===11)return[zx-r,zy,r,zh];return[zx+zw,zy,r,zh];};
          { const [cx0,cy0,cw0,ch0]=cell(shown.agreed.z).map(Math.round), i=cw0>=34?3:0; /* 幅 34 未満（左右の帯）は縁に描き、内側の暗い縁なし（数字にかからない） */ K.box(cx0+i-1,cy0+i-1,cw0-2*i+2,ch0-2*i+2,OUT); K.box(cx0+i,cy0+i,cw0-2*i,ch0-2*i,'#a5eeee'); K.box(cx0+i+1,cy0+i+1,cw0-2*i-2,ch0-2*i-2,'#a5eeee'); if(i)K.box(cx0+i+2,cy0+i+2,cw0-2*i-4,ch0-2*i-4,OUT); }
          { const [qx,qy,qw,qh]=cell(shown.initial.z).map(Math.round),x=Math.round(qx+qw/2),cy=Math.round(qy+qh/2); /* 十字の中心＝描いた区画の中心（合意の枠と同じ）。横の腕 14〜18（太さ 2 で数字の四角に入らない） */
            for(const [ink,th] of [[OUT,4],['#f5c956',2]])for(const dir of [-1,1]){K.line(x+dir*14,cy,x+dir*18,cy,ink,th);K.line(x,cy+dir*8,x,cy+dir*12,ink,th);} }
        }
        dotPitches(K, seq, zx, zy, zw, zh, r, { allArrows: true });
        // 配球（2行：球種・球速・結果／変化量）
        let ry = 34; K.text(seq.length ? '配球' : '配球（まだ）', listX, ry, P.warn); ry += 22;
        seq.forEach((q, i) => { const col = dotPitchCol(q), tcol = LV6_COL[q.t] || P.t2, lastP = i === seq.length - 1;
          K.ball(listX + 7, ry + 8, col, 7); K.text(String(i + 1), listX + 8, ry + 2, '#0a1020', { size: 12, align: 'center' });
          const res = q.ibb ? '敬遠' : (LV5_K2 && LV5_K2[q.k]) || DOT_K[q.k] || '', rw = K.tw(res) + 4;
          /* CI4 第1段.2 B-8(b)（2版目）：球種の名前を「…」で切らず、球速も消さない。1行目に「名前 球速」が入らないときは、1行目は名前だけにして、球速は2行目（変化量）の右に「◯◯km」で出す。2行目にも入らないときは、その球だけ3行目に球速を出す（その行だけ高くなる） */{ const qn = LV6_AB[q.t] || PT_N[q.t] || q.t, room = listW - 20 - rw, hasV = q.vel != null && q.vel !== '', full = hasV ? `${qn} ${q.vel}` : qn, v2 = hasV && K.tw(full) > room ? `${q.vel}km/h` : '', vcol = lastP ? P.ink : P.t2; K.text(K.fit(v2 ? qn : full, room), listX + 18, ry, vcol); K.text(res, listX + listW, ry, lastP ? col : P.t3, { align: 'right' }); const bw2 = listW - 26, brk = lv6BrkT(q, false); let extra = 0; K.rect(listX + 18, ry + 21, 3, 13, tcol); if (!v2) K.text(K.fit(brk, bw2), listX + 25, ry + 19, tcol); else if (K.tw(brk) + 6 + K.tw(v2) <= bw2) { K.text(brk, listX + 25, ry + 19, tcol); K.text(v2, listX + listW, ry + 19, vcol, { align: 'right' }); } else { K.text(K.fit(brk, bw2), listX + 25, ry + 19, tcol); K.text(v2, listX + 25, ry + 38, vcol); extra = 19; } ry += rowH + extra; } });
        if(e?.side==='bat'&&V.duelAim){const a=V.duelAim;ly=Math.max(ly,ry)+8;
          K.text(K.fit('自分の狙い　'+PT_N[a.t]+'・'+DUEL_GROUP[a.band],W-22),10,ly,P.warn);ly+=22;}
        if(shown&&d?.pitcherTop){ly=Math.max(ly,ry)+8;K.text(K.fit((ci4L?'投手の第1希望　':'投手の候補　')+PT_N[d.pitcherTop.t]+'・'+lvCourse(d.pitcherTop.z,bt?leadSide(bt,V.ctx.P(e.pid)):'R'),W-22),10,ly,P.t2);ly+=22;}
        if(shown){let y2=Math.max(ly,ry)+8;const NOHEAD='。、，．・：；！？）」』】〉》ー…',BRK='、。・／　）」』】〉》：；！？ ',/* CI4 第2段.2a（U-2 の見なおし5回目の指摘4）：画面の言葉（守る言葉）の途中では折らない。prtAt(a,i)＝配列 a の i 番目のあとで折ると守る言葉が分かれるなら、その言葉の始めの位置（無ければ -1） */PRTW=['最初のサイン','投手の代案','投手の第1希望','捕手リードAI','判断根拠'].map(x=>Array.from(x)),prtAt=(a,i)=>{for(const tm of PRTW){const n=tm.length;for(let p=Math.max(0,i-n+2);p<=i&&p+n<=a.length;p++){let ok=true;for(let q=0;q<n;q++)if(a[p+q]!==tm[q]){ok=false;break;}if(ok)return p;}}return -1;},/* CI4 第1段.2 B-8(a)：行があふれるとき、行の終わりの8文字の中に区切り（、。・／など）があれば、そのあとで折り返す（語の途中で切らない） */wrapT=(t,w,sz)=>{const out=[];let cur='';const AL=Array.from(String(t));for(let kk=0;kk<AL.length;kk++){const ch=AL[kk];if(cur&&K.tw(cur+ch,sz)>w){const ca=Array.from(cur);let bp=-1;const g0=kk-ca.length,PL=i=>{const p=prtAt(AL,g0+i);return p<0?-1:p-g0;};for(let i=ca.length-1;i>=Math.max(1,ca.length-8);i--){if(BRK.includes(ca[i])){bp=i;break;}}if(bp<0){/* CI4 第1段.2 O57zd3 B-8(a) の続き：区切りの字が無いときは、行の終わりの8文字の中で「ひらがなの次が漢字・カタカナ（ー を除く）」の所、または開きかっこの前で折り返す（語の途中で切らない）。どちらも無ければ前の切り方 */const HI=c=>c>='\u3041'&&c<='\u309f',KK=c=>!!c&&c!=='ー'&&((c>='\u4e00'&&c<='\u9fff')||(c>='\u3400'&&c<='\u4dbf')||c==='々'||(c>='\u30a1'&&c<='\u30fa')),OPN='「『（【〈《';for(let i=ca.length-1;i>=Math.max(1,ca.length-8);i--){const nx=i+1<ca.length?ca[i+1]:ch;if(((HI(ca[i])&&KK(nx))||OPN.includes(nx))&&PL(i)<0){bp=i;break;}}}if(bp<0){const ib=NOHEAD.includes(ch)&&cur.length>1?ca.length-2:ca.length-1,st=PL(ib);if(st>0)bp=st-1;}if(bp>=0&&bp<ca.length-1){out.push(ca.slice(0,bp+1).join(''));cur=ca.slice(bp+1).join('')+ch;}else if(NOHEAD.includes(ch)&&cur.length>1){const a=Array.from(cur),last=a.pop();out.push(a.join(''));cur=last+ch;}else{out.push(cur);cur=ch;}}else cur+=ch;}if(cur)out.push(cur);/* CI4 第1段.3（指摘7）：最後の行が2字以下になるときは、前の行の終わりの字（8字まで）を移して3字以上にする。区切りの字のあと→ひらがなと漢字・カタカナの境・開きかっこの前→いちばん少なく移す、の順。行頭に来てはいけない字は行頭にしない。幅を超えない */if(out.length>1){const la=Array.from(out[out.length-1]);if(la.length<=2){const pa=Array.from(out[out.length-2]),HI2=c=>c>='\u3041'&&c<='\u309f',KK2=c=>!!c&&c!=='ー'&&((c>='\u4e00'&&c<='\u9fff')||(c>='\u3400'&&c<='\u4dbf')||c==='々'||(c>='\u30a1'&&c<='\u30fa')),OPN2='「『（【〈《';let b1=-1,b2=-1,b3=-1;for(let j=1;j<=Math.min(8,pa.length-1);j++){const nl=pa.slice(pa.length-j).concat(la),pv=pa[pa.length-j-1];if(nl.length<3||NOHEAD.includes(nl[0])||K.tw(nl.join(''),sz)>w||prtAt(pa.concat(la),pa.length-j-1)>=0)continue;if(b3<0)b3=j;if(b1<0&&BRK.includes(pv))b1=j;if(b2<0&&((HI2(pv)&&KK2(nl[0]))||OPN2.includes(nl[0])))b2=j;}const k=b1>0?b1:b2>0?b2:b3;if(k>0){out[out.length-2]=pa.slice(0,pa.length-k).join('');out[out.length-1]=pa.slice(pa.length-k).concat(la).join('');}}}return out;};/* CI4 第1段.2 B-6：行の字の大きさ sz（省くと前と同じ 16・行の高さ 21） */const line=(t,col,sz)=>{for(const part of wrapT(t,W-22,sz)){K.text(part,10,y2,col||P.ink,sz?{size:sz}:undefined);y2+=sz?sz+5:21;}};const lineKV=(a,b,col,sz)=>{if(K.tw(a+'　'+b,sz)<=W-22)line(a+'　'+b,col,sz);else{line(a,col,sz);line('　'+b,col,sz);}};/* CI4 第2段.2c-1 H1：行の頭に図の印（first＝黄色の破線の十字、agreed＝水色の枠）を描き、文字は 30 ドットから。図の印と同じ色・形（小さくしたもの） */const ico=(k,cx,cy)=>{const OUT='#050914';if(k==='first'){for(const [ink,th] of [[OUT,4],['#f5c956',2]])for(const dir of [-1,1]){K.line(cx+dir*3,cy,cx+dir*7,cy,ink,th);K.line(cx,cy+dir*3,cx,cy+dir*7,ink,th);}}else if(k==='agreed'){K.box(cx-7,cy-7,15,15,OUT);K.box(cx-6,cy-6,13,13,'#a5eeee');K.box(cx-5,cy-5,11,11,'#a5eeee');K.box(cx-4,cy-4,9,9,OUT);}},lineI=(k,t,col,sz)=>{wrapT(t,W-42,sz).forEach((part,i)=>{if(i===0&&k)ico(k,18,y2+(sz?Math.round(sz/2):8)+1);K.text(part,30,y2,col||P.ink,sz?{size:sz}:undefined);y2+=sz?sz+5:21;});},lineKVI=(k,a,b,col,sz)=>{if(K.tw(a+'　'+b,sz)<=W-42)lineI(k,a+'　'+b,col,sz);else{lineI(k,a,col,sz);lineI(null,'　'+b,col,sz);}};/* CI4 第2段.2c-1（試しの写真のあと）：まとまりの間で折る行。次の行は「　」1つ下げる */const lineU=(k,us,col,sz)=>{const ux=k===false?10:30,uw=k===false?W-22:W-42,out=[];let cur='';for(let u of us){if(!u)continue;if(cur&&K.tw(cur+u,sz)>uw){out.push(cur);cur='';}if(!cur){u=u.replace(/^　+/,'');if(out.length)u='　'+u;}if(!cur&&K.tw(u,sz)>uw){const p=wrapT(u,uw,sz);for(let i=0;i<p.length-1;i++)out.push(p[i]);cur=p[p.length-1];}else cur+=u;}if(cur)out.push(cur);out.forEach((part,i)=>{if(i===0&&k)ico(k,18,y2+(sz?Math.round(sz/2):8)+1);K.text(part,ux,y2,col||P.ink,sz?{size:sz}:undefined);y2+=sz?sz+5:21;});};const ci4Ref=ci4L?(ci4L.refusal||shown.refusal||null):null;
          const hand=bt?leadSide(bt,V.ctx.P((e||V.last||{}).pid)||{}):'R';
          const who=e||V.lastE||{},fielding=who.F,batRow=pre=>{if(who.pid&&fielding){const catcher=leadCatcher(V.ctx,fielding);lineU(false,[pre+'投手 '+lvName(V,who.pid)+' × 捕手 '+(catcher?lvName(V,catcher):'未記録'),'　'+CI4_PCL+num(fielding.pc)+'　カウント'+num(V.cnt?.b)+'－'+num(V.cnt?.s)],P.t2);/* CI4 第2段.2c-1 H6(ii)：項目名を付けた（値は前と同じ） */}},nowFirst=!!(ci4L&&ci4Last);
          if(nowFirst)batRow('いま　');
          if(ci4L){if(ci4Last)lineU(false,['前の打席：'+lvName(V,ci4Last.bid)+'への最後の球','（内外は'+lvName(V,ci4Last.bid)+'から見て）'],P.t2);/* CI4 第2段.2c-1 H5(i)・H1：合意の行は水色（図の合意の枠と同じ）で頭に枠の印、最初のサインの行は頭に黄色の破線の十字。同じ区画なら合意の行に一言 */lineU('agreed',[(d?'次球の':'直近の')+ci4L.rows[0].label].concat(('　'+ci4L.rows[0].v).split(/(?=　)/),[shown.initial.z===shown.agreed.z?'（図では最初のサインと同じ所）':'']),'#a5eeee');for(const r of ci4L.rows.slice(1)){/* B-6：「投手の代案」の行は、16 ドットでは「案」の字が詰まって読めない。第2段.2c-1 H3：20 → 18（18 で読める。out/ci4b/font/daian_sizes_x3.png）。値が「なし」「—…」のときは灰色 */if(r.k==='first'){lineKVI('first',r.label,r.v,null);continue;}lineKV(r.label,r.v,r.k==='actual'?P.ink:r.k==='alt'&&/^(なし|—)/.test(r.v)?P.t2:null,r.k==='alt'?18:undefined);if(r.k==='alt'&&ci4Ref&&LEAD_REJECT[ci4Ref])lineKV('首振りの理由',LEAD_REJECT[ci4Ref],P.t2);}}
          else{/* CI4 第2段.2c-1 H1：CI4 の行が無いときも、行の頭に図の印 */lineI('first',(d?'次球':'直近')+'の要求　'+(PT_N[shown.initial.t]||shown.initial.t)+'・'+lvCourse(shown.initial.z,hand),P.warn);
          lineU('agreed',['合意','　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand),'　首振り'+shown.rejects+'回',shown.initial.z===shown.agreed.z?'（図では要求と同じ所）':''],'#a5eeee');}
          if(!nowFirst)batRow('');
          const stBid=ci4Last?ci4Last.bid:(e||V.lastE||V.last||{}).bid,stWho=stBid?lvName(V,stBid):'打者';/* CI4 第1段.2 B-7：どの打者の第N打席かを名前で出す（前の打席を出すときは前の打者） */
          if(LEAD_STYLES[shown.style]){/* CI4 第2段.2a（U-2 の見なおし5回目の指摘5）：見出し「リードの型」を付け、型の説明をかっこに入れた。第2段.2c-1 H6(i)：型と打席を2行に分けた（中身は同じ） */line('リードの型　'+LEAD_STYLES[shown.style][0]+'型（'+LEAD_STYLE_MSG[shown.style]+'）',P.t2);line('打席　'+stWho+'の第'+num(shown.stage,1)+'打席',P.t2);}
          if(ci4L&&ci4L.hasAudit){const ref='';/* CI4 第1段.2 B-2（CI-267）：作戦・手動で決めた球は、捕手の自動判断と分けて出す。B-8(c)：要求の理由が記録に無いときの一言 */
            if(ci4L.manual){/* CI4 第1段.3 指摘1 */line(ci4L.sign?'作戦・手動の球：コースは手動の指定。要求の球種は、捕手リードAIがそのコースの中から選んだ':'作戦・手動の指示がある球（捕手リードAIだけの判断ではない）',P.warn);if(ci4L.why.length)line('参考：捕手リードAIの判断の理由',P.t2);}
            if(!ci4L.why.length)line('判断根拠の記録なし'+ref,P.t2);else{ci4L.why.forEach((r,i)=>line((r.phase==='agreement'?'合意：':'要求：')+r.text+(i===ci4L.why.length-1?ref:''),P.t2));if(!ci4L.why.some(r=>r.phase!=='agreement'))line(ci4L.src==='P'?'要求：理由の記録なし（最初のサインが投手の球）':'要求：判断根拠の記録なし',P.t2);}}
          else {const why=shown.audit?shown.audit.reason||[]:null,ref=!ci4L&&shown.refusal?'　首振り　'+LEAD_REJECT[shown.refusal]:'';if(!why)line((LEAD_REASON[shown.reason]||'配球判断')+ref,P.t2);else if(!why.length)line('判断根拠の記録なし'+ref,P.t2);else why.forEach((r,i)=>line((why.length>1?(r.phase==='agreement'?'合意：':'要求：'):'')+r.text+(i===why.length-1?ref:''),P.t2));}
          if(detail && d){for(const a of d.candidates.slice(0,3))line('候補　'+PT_N[a.t]+'・'+lvCourse(a.z,hand)+(d.debug?'　推定 '+d.debug.candidates[d.candidates.indexOf(a)].toFixed(3):''),P.t2);
            const obs=d.candidates[0];
            if(obs){line('先頭候補の推定打率 '+obs.avg.toFixed(3)+'　有効打数 '+obs.ab.toFixed(1),P.t2);
              line('接触率 '+leadPercent(obs.contact,1)+'　当日観測の信頼度 '+leadPercent(obs.confidence,1),P.t2);
              line('球種の捕球 '+obs.caught+'球　制球推定 '+(obs.command>.12?'安定':obs.command<-.12?'ばらつき':'様子見'),P.t2);}
            line('直近の観測 '+d.observed+'球　破線は最初のサイン／実線は合意',P.t2);}
          if(d && d.debug){line('モデル '+LEAD_VERSION+' ／ 判断seed '+d.debug.seed,P.t2);
            line('ボール基準 '+d.debug.rates.ball.toFixed(3)+' ／ ストライク基準 '+d.debug.rates.strike.toFixed(3),P.t2);}
          ly=y2;
        }
        K.rect(0, Math.max(ly, ry) + 4, 1, 1, P.bg);
      });
      if (myPit) { // 配球サインのタップ（図の位置＝パネルの左上(6, y0)＋図の位置）
        const zx = 6 + G.zx, zy = y0 + G.zy, zw = G.zw, zh = G.zh, r = G.r, set = z => { V.cmd.sign = V.cmd.sign === z ? null : z; try { if (V.sw) lvReroll(V); } catch (er) { } }, o = { always: true, nofx: true };
        V.__ztrk = { zx, zy: zy + num(PT.oy), zw, zh, r };
        for (let z = 0; z < 9; z++) ptHit(zx + (z % 3) * zw / 3, zy + Math.floor(z / 3) * zh / 3, zw / 3, zh / 3, () => { tt.sfx('cursor'); set(z); }, o);
        ptHit(zx, zy - r, zw, r, () => { tt.sfx('cursor'); set(9); }, o); ptHit(zx, zy + zh, zw, r, () => { tt.sfx('cursor'); set(10); }, o);
        ptHit(zx - r, zy, r, zh, () => { tt.sfx('cursor'); set(11); }, o); ptHit(zx + zw, zy, r, zh, () => { tt.sfx('cursor'); set(12); }, o);
      } else V.__ztrk = null;
      y = lv6BrkPanel(c, V, L, y, cw);
      return lv4LastResult(c, V, L, y, cw, 0);
    } catch (er) { console.error('[ci4] trk', er); return _ci4trk.apply(this, arguments); }
  };
}


// ============================ AI戦略：配球の監査（記録を読むだけ） ============================
// 置き場所：分析タブ。「公式戦の全試合」では中央・12カウント（N.plog）、「捕手リードAIの保存中の試合」では首振り・合意・達成と理由の監査・辞書（S.ai1035）。
// 開いたときだけ数える（details）。見た目の状態は CI4_UI（モジュールの変数。セーブに入れない）。順位は付けない（球数の多い順に並べるだけ）。形成中の行は印を付ける。
const CI4_UI = { open: {}, by: 'team', kind: 'C', more: {} };   // more：「ほかのN行も出す」で開いた表（モジュールの変数。セーブに入れない）
const CI4_CSS = `#npb-ai-strategy .ci4-ci{display:block;font-size:.68rem;line-height:1.25;color:#9fb0d8;font-weight:600;white-space:nowrap}
#npb-ai-strategy .ci4-form{display:inline-block;padding:0 .35em;border-radius:6px;border:1px solid #8a6a1f;color:#ffd77a;font-size:.7rem;font-weight:800;white-space:nowrap}
#npb-ai-strategy .ci4-def{margin:.3rem 0 .2rem;padding-left:1.1rem;font-size:.74rem;color:#c9d6f5;line-height:1.45}
#npb-ai-strategy .ci4-def li{margin:.1rem 0}
#npb-ai-strategy .ci4-more{display:block;min-height:40px;margin:.2rem 0 .5rem;padding:.3rem .8rem;border-radius:9px;border:1px solid var(--edge,#2a3d66);background:#13234a;color:#dfe8ff;font-weight:700;font-size:.8rem}
#npb-ai-strategy .ci4-form-s{margin-left:.25em;vertical-align:1px}
#npb-ai-strategy .ci4-bad{color:#ff9a8a;font-weight:800}
#npb-ai-strategy .ci4-ok{color:#5cff8a;font-weight:800}
#npb-ai-strategy .ci4-ex{font-size:.74rem;color:#dfe8ff;margin:.15rem 0;padding:.25rem .4rem;border-left:3px solid #8a6a1f;background:#0e1a38;border-radius:4px}
#npb-ai-strategy .ci4-body .aiui-tbl{overflow-x:auto}
#npb-ai-strategy .ci4-body .aiui-tbl table{width:auto;min-width:100%}
#npb-ai-strategy .ci4-body .aiui-tbl th{white-space:normal;overflow-wrap:normal;word-break:normal;min-width:3.4em}
#npb-ai-strategy .ci4-body .aiui-tbl td{white-space:nowrap;overflow-wrap:normal;word-break:normal}
#npb-ai-strategy .ci4-body .aiui-tbl td:first-child,#npb-ai-strategy .ci4-body .aiui-tbl td.ci4-txt{white-space:normal;overflow-wrap:anywhere;min-width:4.6em;max-width:10em;text-align:left}
#npb-ai-strategy .ci4-body .aiui-tbl td:first-child{position:sticky;left:0;z-index:1;background:#101a33}
#npb-ai-strategy.aiui .ci4-body .aiui-tbl tbody tr:nth-child(even) td:first-child{background:#172139}
#npb-ai-strategy .ci4-body .aiui-tbl .ci4-ci{white-space:normal;overflow-wrap:normal;word-break:normal}
#npb-ai-strategy .ci4-body .aiui-tbl.ci4-wide1 td:first-child{min-width:7em}
#npb-ai-strategy .ci4-body .aiui-tbl.ci4-short1 td:first-child{min-width:0;width:1px}
#npb-ai-strategy .ci4-body .aiui-tbl.ci4-short1 th:first-child{min-width:0;white-space:nowrap}
#npb-ai-strategy .ci4-scroll{margin:.15rem 0;font-size:.7rem;color:#9fb0d8;text-align:right}
#npb-ai-strategy .ci4-nw{white-space:nowrap;font-size:.72rem;letter-spacing:-.01em}`;
function ci4Css(root) { try { if (root && !root.querySelector('style[data-ci4]')) { const s = document.createElement('style'); s.dataset.ci4 = '1'; s.textContent = CI4_CSS; root.append(s); } } catch (e) { } }
const ci4Esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ci4P1 = v => (v * 100).toFixed(1) + '%';
// 率のセル：率・分子／分母・95%の幅（Wilson）
const ci4Cell = r => !r || !r.n ? '—<small class="ci4-ci">分母 0</small>' : `${ci4P1(r.rate)}<small class="ci4-ci">${r.k.toLocaleString()}/${r.n.toLocaleString()}・幅 ${ci4P1(r.ci[0])}〜${ci4P1(r.ci[1])}</small>`;
const ci4Form = (on, why) => on ? `<span class="ci4-form">形成中</span><small class="ci4-ci">${ci4Esc(why)}</small>` : '';
// CI4 第2段.1（指摘8）：形成中の印を、表の左の列（止まる列）の名前の横にも付ける（右の列の印と理由は残す）
const ci4FormS = on => on ? ' <span class="ci4-form ci4-form-s">形成中</span>' : '';
// 「ほかのN行も出す」のボタン（開いた状態は CI4_UI.more。押したら欄を描きなおす）
function ci4MoreBtn(parent, key, label, run) { const b = aiuiE('button', 'ci4-more', parent, label); b.type = 'button'; b.onclick = () => { CI4_UI.more[key] = !CI4_UI.more[key]; run(); }; return b; }
function ci4MoreRows(parent, key, total, lim, run) { if (total <= lim) return; const on = !!CI4_UI.more[key];
  aiuiE('p', 'aiui-note', parent, on ? `球数の多い順に、全 ${total}行を出しています。` : `球数の多い順に ${lim}行を出しています。ほかに ${total - lim}行あります。`);
  ci4MoreBtn(parent, key, on ? `最初の${lim}行だけにする` : `ほかの${total - lim}行も出す`, run); }
function ci4Defs(parent, list) { const ul = aiuiE('ul', 'ci4-def', parent); for (const [k, v] of list) { const li = aiuiE('li', null, ul); aiuiE('b', null, li, k + '：'); li.append(document.createTextNode(v)); } return ul; }
// 表の幅（U-2 の指摘4）：数字は折らない。長い文のセル（対応する項目など）と左の列だけ折り返す。幅に収まらない表には「横に動かせます」の1行（左の列は止まる）
/* CI4 第2段.2c-3（N1）：ci4TblFit が見た表の箱を ResizeObserver 1つで見る（同じ箱は1回だけ）。箱の大きさが変わったとき（隠れていた表が見えるようになったときをふくむ）、
   箱が文書の中にあり幅が 0 より大きければ、横に動くなら前に案内が無いときだけ案内を足し、横に動かないなら前の案内を外す。文書から外れた箱は見るのをやめる。
   ResizeObserver か WeakSet が無い環境（ヘッドレスなど）では何もしない。 */
const CI4_RO_SEEN = typeof WeakSet === 'function' ? new WeakSet() : null; let CI4_RO = null;
function ci4HintSync(w) {
  try {
    if (!w) return; if (!w.isConnected) { if (CI4_RO) CI4_RO.unobserve(w); return; }
    if (!(w.clientWidth > 0)) return;
    const p = w.previousElementSibling, has = !!(p && p.classList.contains('ci4-scroll')), over = w.scrollWidth > w.clientWidth + 2;
    if (over && !has) w.before(aiuiE('p', 'ci4-scroll', null, '表は横に動かせます（左の列は固定）→')); else if (!over && has) p.remove();
  } catch (e) { }
}
function ci4HintWatch(w) {
  try {
    if (!w || !CI4_RO_SEEN || typeof ResizeObserver !== 'function' || CI4_RO_SEEN.has(w)) return;
    if (!CI4_RO) CI4_RO = new ResizeObserver(es => { for (const e of es) ci4HintSync(e.target); });
    CI4_RO_SEEN.add(w); CI4_RO.observe(w);
  } catch (e) { }
}
function ci4TblFit(body) {
  try {
    for (const w of body.querySelectorAll('.aiui-tbl')) {
      for (const tr of w.querySelectorAll('tbody tr')) Array.from(tr.children).forEach((td, j) => { const f = td.firstChild; if (j && f && f.nodeType === 3 && f.nodeValue.length > 14) td.classList.add('ci4-txt'); /* CI4 第2段.2a（U-2 の見なおし5回目の指摘6）：左の列の短い名前（6字まで：球団名・選手名・「同じ打席」など）を途中で折らない。形成中の印など後ろの部品はそのまま。表は横に動かせる（はみ出せば案内が出る）ので情報は消えない。2回目の呼び出しでは最初の子が印の span なので包みなおさない */ if (!j && f && f.nodeType === 3 && f.nodeValue.trim() && Array.from(f.nodeValue.trim()).length <= 6) { const v = f.nodeValue, t = v.trim(), i = v.indexOf(t), a = v.slice(0, i), z = v.slice(i + t.length); const sp = document.createElement('span'); sp.className = 'ci4-nw'; td.insertBefore(sp, f); sp.appendChild(f); f.nodeValue = t; if (a) td.insertBefore(document.createTextNode(a), sp); if (z) sp.after(document.createTextNode(z)); /* CI4 第2段.2c-2（L2）：前後の空白は名前の印の外に置く（印の中の空白では、形成中の印を名前の下の行に送れないため） */ } });
      if (w.querySelector('td.ci4-txt')) w.classList.add('ci4-wide1');
      /* CI4 第2段.2c-2（L1）：本文の行が1つ以上あり、どの行の最初のセルも td で、子が「名前の印 span.ci4-nw（0か1つ）・形成中の印 span.ci4-form（0か1つ、名前の印より後）・空白だけの文字」のほかを持たない表は、左の列を中身の幅に合わせる */
      { const rows = w.querySelectorAll('tbody tr'); let short = rows.length > 0;
        for (const tr of rows) { const td = tr.children[0]; if (!td || td.tagName !== 'TD') { short = false; break; } let nw = 0, fm = 0;
          for (const c of td.childNodes) { if (c.nodeType === 3 && !c.nodeValue.trim()) continue; const sp = c.nodeType === 1 && c.tagName === 'SPAN';
            if (sp && c.classList.contains('ci4-nw') && !nw && !fm) { nw = 1; continue; } if (sp && c.classList.contains('ci4-form') && !fm) { fm = 1; continue; } short = false; break; }
          if (!short) break; }
        w.classList.toggle('ci4-short1', short); }
      const p = w.previousElementSibling, has = p && p.classList.contains('ci4-scroll');
      if (!has && w.clientWidth > 0 && w.scrollWidth > w.clientWidth + 2) w.before(aiuiE('p', 'ci4-scroll', null, '表は横に動かせます（左の列は固定）→'));
      ci4HintWatch(w); // CI4 第2段.2c-3（N1）
    }
  } catch (e) { }
}
function ci4Lazy(parent, id, title, draw) {
  const det = aiuiE('details', 'zpl-det ci4-det', parent); det.dataset.ci4 = id; det.open = !!CI4_UI.open[id];
  aiuiE('summary', null, det, title); const body = aiuiE('div', 'ci4-body', det);
  const run = () => { body.replaceChildren(); try { draw(body, run); ci4TblFit(body); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => ci4TblFit(body)); } catch (e) { console.error('[ci4] ' + id, e); aiuiE('p', 'aiui-note', body, '集計できませんでした（' + String(e && e.message || e) + '）。記録は変えていません。'); } };
  det.ontoggle = () => { CI4_UI.open[id] = det.open; if (det.open && !body.childElementCount) run(); };
  if (det.open) run(); return det;
}
const ci4Who = (N, kind, id) => { try { if (kind === 'T' || kind === 'team') return plogTm(id); if (kind === 'count') return `${String(id)[0]}ボール${String(id)[2]}ストライク`; if (kind === 'X') { const [c, p] = String(id).split('|'); return `${plogNm(N, c)}×${plogNm(N, p)}`; } return plogNm(N, id); } catch (e) { return String(id); } };

// ---- 「公式戦の全試合」：中央・12カウント（C3・C5）----
function ci4PlogSection(N, box) {
  const ys = typeof plogYears === 'function' ? plogYears(N) : []; if (!ys.length || !box) return;
  const y = ys.includes(PLOG_ST.y) ? PLOG_ST.y : ys[0], C = plogCols(N, y); if (!C) return;
  ci4Css(box.closest('#npb-ai-strategy') || box.parentNode);
  const f0 = PLOG_ST.f || {}, f = {}; for (const k of ['team', 'c', 'p']) if (f0[k]) f[k] = f0[k];
  const used = [f.team ? `守備球団 ${plogTm(f.team)}` : null, f.c ? `捕手 ${plogNm(N, f.c)}` : null, f.p ? `投手 ${plogNm(N, f.p)}` : null].filter(Boolean), other = Object.keys(f0).filter(k => !['team', 'c', 'p'].includes(k) && f0[k]);
  ci4Lazy(box, 'plog', '配球の監査：中央・12カウント（全試合の一球の記録・読むだけ）', (body, run) => {
    aiuiE('p', 'aiui-note', body, `${y}年の公式戦の全試合の一球の記録から数えています。上の絞り込みのうち「守備球団・捕手・投手」だけを使います（いま：${used.length ? used.join('・') : '条件なし'}${other.length ? `。ほかの${other.length}つの条件はここでは使いません` : ''}）。「要求」は捕手の要求（捕手リードAIが選んだ第1候補）です。申告敬遠の球は除きます。自分の球団の試合で監督が球種・コースを指定した球（手動・作戦）は、一球の記録では区別できないため、「要求」に混ざることがあります。打球の判定のしかた（設定の物理エンジンの「従来の判定」「比べるだけ」「物理で決める」）は一球の記録に無いため、判定のしかたごとには分けられません（判定のしかたを切りかえたシーズンでは、四球など結果を使う値が混ざります）。`);
    // C3 中央
    const P1 = aiuiPanel(body, '中央（真ん中の区画）の要求と実投球', 'target');
    const bar = aiuiE('div', 'aifilters aiui-fbar', P1);
    plogSel(bar, '分け方', [['team', '守備球団別'], ['c', '捕手別'], ['p', '投手別'], ['count', '投球前カウント別']], CI4_UI.by, v => { CI4_UI.by = v || 'team'; ci4PlogRedraw(box); });
    const R = ci4Center(C, f, CI4_UI.by), min = CI4_UI.by === 'count' ? CI4_MIN.count : CI4_MIN.pitch;
    const rowOf = (name, r) => [ci4Esc(name) + ci4FormS(r.forming), r.n.toLocaleString(), ci4Cell(r.req), ci4Cell(r.actual), ci4Cell(r.offToCenter), ci4Cell(r.centerMissed), ci4Cell(r.threeBallWalk), ci4Form(r.forming, `要求 ${r.req.n}球＜${min}球`)];
    const shown = CI4_UI.more.center ? R.rows : R.rows.slice(0, 40);
    aiuiTbl(P1, ['', '球数', '要求が中央', '実投球が中央', '中央以外の要求→中央へ', '中央の要求→中央を外れた', '3ボールになった打席→四球', ''], [rowOf('全体', R.all), ...shown.map(r => rowOf(ci4Who(N, CI4_UI.by === 'team' ? 'T' : CI4_UI.by, r.key), r))], true);
    ci4MoreRows(P1, 'center', R.rows.length, 40, run);
    ci4Defs(P1, [['要求が中央', '要求の区画が真ん中 ÷ 要求の記録がある球'], ['実投球が中央', '実際の投球の区画が真ん中 ÷ コースの記録がある球'], ['中央以外の要求→中央へ', '要求が真ん中以外で、実投球が真ん中に入った球 ÷ 要求が真ん中以外で、両方の記録がある球（逆球・抜け球の目安）'],
      ['中央の要求→中央を外れた', '要求が真ん中で、実投球が真ん中でなかった球 ÷ 要求が真ん中で、両方の記録がある球'], ['3ボールになった打席→四球', '投球前に3ボールになり、結果まで記録された打席のうち四球で終わった打席（申告敬遠の打席を除く）'],
      ['幅', '95%の幅（Wilson）。球数が少ないと幅が広くなります'], ['形成中', `要求の球が ${min}球に届かない行。比べるには少なすぎるため、印を付けて順位は付けません`]]);
    // C5 12カウント
    const Q = ci4Count12(C, f), P2 = aiuiPanel(body, '12カウントの要求（球種・高さ・内外・ゾーン）', 'list');
    const pc = (a, n) => n ? Math.round(a * 100 / n) + '%' : '—';
    aiuiTbl(P2, ['投球前', '要求', '主な球種（要求）', '高・中・低', '内・真ん中・外', 'ゾーン内（要求）', '中央（要求）', 'ゾーン内（実投球）', ''], Q.rows.map(r => [
      `${r.key[0]}-${r.key[2]}`, r.n.toLocaleString(), r.types.slice(0, 3).map(([t, n]) => `${ci4Esc(PT_N[t] || t)} ${pc(n, r.n)}`).join('<br>') || '—',
      `${pc(r.high, r.n)}・${pc(r.mid, r.n)}・${pc(r.low, r.n)}`, `${pc(r.inner, r.n)}・${pc(r.middle, r.n)}・${pc(r.outer, r.n)}`, ci4Cell(r.zone), pc(r.center, r.n),
      r.actN ? `${pc(r.actZin, r.actN)}<small class="ci4-ci">${r.actZin}/${r.actN}</small>` : '—', ci4Form(r.forming, `要求 ${r.n}球＜${CI4_MIN.count}球`)]), true);
    ci4Defs(P2, [['要求', 'そのカウントで要求の記録がある球（申告敬遠を除く）'], ['高・中・低', '要求の区画の高さ（ゾーンの上段と上の外し＝高、下段と下の外し＝低）'], ['内・真ん中・外', '要求の区画の内外（打者の左右で内角を決める。左右の外しをふくむ）'],
      ['ゾーン内', 'ストライクゾーンの9区画のどれか'], ['形成中', `要求の球が ${CI4_MIN.count}球に届かないカウント`]]);
  });
}
// 分け方を変えたら、全試合の欄をまるごと描きなおす（絞り込みを変えたときと同じ道すじ）
function ci4PlogRedraw(box) { try { if (CI4_UI.lastN) plogDraw(CI4_UI.lastN, box); } catch (e) { console.error('[ci4] redraw', e); } }

// ---- 「捕手リードAIの保存中の試合」：首振り・合意・達成（C4）、理由の監査（C6）、理由の辞書（C1）----
function ci4AiSection(N, dlg, pane) {
  for (const o of pane.querySelectorAll(':scope>.ci4-ai')) o.remove();
  ci4Css(dlg || pane); const wrap = aiuiE('div', 'ci4-ai', pane); if (typeof PLOG_ST !== 'undefined' && PLOG_ST.src === 'all') wrap.classList.add('zpl-hide');
  const S = N && N.S, book = S && S.ai1035;
  if (!book) { aiuiE('p', 'aiui-note', wrap, '配球の監査：捕手リードAIの記録がまだありません。'); return; }
  // C4
  ci4Lazy(wrap, 'bat', '配球の監査：首振り・合意・要求の達成（読むだけ）', (body, run) => {
    const bar = aiuiE('div', 'aifilters aiui-fbar', body);
    plogSel(bar, '単位', [['C', '捕手'], ['P', '投手'], ['X', 'バッテリー（捕手×投手）'], ['T', '守備球団']], CI4_UI.kind, v => { CI4_UI.kind = v || 'C'; run(); });
    const B = ci4Battery(N, CI4_UI.kind), shown = CI4_UI.more.bat ? B.rows : B.rows.slice(0, 40), K = B.kind;
    aiuiE('p', 'aiui-note', body, `首振り・合意は捕手リードAIの年の集計（${ci4Esc(num(S.y))}年・全球団の公式戦・捕手リードAIの${ci4Esc(ci4TuneJp(B.tuning))}）、要求の達成は全試合の一球の記録（${B.plogYear != null ? B.plogYear + '年' : '記録なし'}）から数えます。2つは数える球の範囲がちがいます（下の定義）。物理エンジンのモードは記録に無いため分けていません。`);
    if (!B.rows.length) { aiuiE('p', 'aiui-note', body, 'この単位の記録がありません。'); return; }
    aiuiTbl(body, [K === 'C' ? '捕手' : K === 'P' ? '投手' : K === 'X' ? 'バッテリー' : '守備球団', '球数', '首振り率', ...(K === 'X' ? ['首振りなし'] : []), '合意区画どおり', '要求どおり', '要求の区画どおり', ''], shown.map(r => [
      ci4Esc(ci4Who(N, K, r.id)) + ci4FormS(r.forming), r.n.toLocaleString(), ci4Cell(r.shake), ...(K === 'X' ? [ci4Cell(r.noShake)] : []), ci4Cell(r.agreedZone), ci4Cell(r.reqTZ), ci4Cell(r.reqZ), ci4Form(r.forming, `球数 ${r.n}＜${B.min}`)]), true);
    ci4MoreRows(body, 'bat', B.rows.length, 40, run);
    ci4Defs(body, [...B.def.filter(d => K === 'X' || d[0] !== '首振りなし'), ['形成中', `球数が ${B.min}球に届かない行（順位を付けない）`]]);
  });
  // C6
  ci4Lazy(wrap, 'aud', '配球の監査：理由の構造の検査（読むだけ）', (body, run) => {
    const A = ci4Audit(N, CI4_UI.more.ex ? { ex: 5000 } : {}), dp = A.deep || {};
    aiuiE('p', 'aiui-note', body, `${A.games}試合・${A.rows.toLocaleString()}球・理由 ${A.reasons.toLocaleString()}件を検査しました。範囲：${A.scope}。理由の文面は変えていません（検査に通らない理由があっても、印を付けるだけです）。`);
    // CI4 第1段.2 B-5：台帳の番号（CI-…）の列は画面から外した（ヘッドレスの getReasonAudit には残る）
    // CI4 第2段.1：判断のときの事実で確かめた数（この起動のあいだだけ。保存しない）
    aiuiE('p', 'aiui-note', body, dp.on === false ? '判断のときの事実の検査は切ってあります。' : `判断のときの事実がある理由：${num(dp.reasons).toLocaleString()}件（無い理由 ${num(dp.missing).toLocaleString()}件）。判断のときの事実は保存しないので、この起動のあいだに進めた自分の球団の試合の理由だけにあります。読み込みなおした試合・この起動の前の試合の理由には無く、その理由は記録で決まる検査だけをします。`);
    aiuiTbl(body, ['検査', '対象', '通らない', '確かめられない'], A.checks.map(c => [ci4Esc(c.label), c.n.toLocaleString(), c.fail ? `<span class="ci4-bad">${c.fail}</span>` : '<span class="ci4-ok">0</span>', c.skip ? c.skip.toLocaleString() : '—']), true);
    ci4Defs(body, [['確かめられない（条件）', '記録でも判断のときの事実でも決まらない条件がある理由の数（合否を付けない）'], ['確かめられない（判断のときの事実）', '判断のときの事実が無い理由の数'],
      ['判断のときの事実', '捕手リードAIが理由の文を作った瞬間の判断の事実。理由の規則の条件がそのとき成り立っていたかと、文の「決め球」の球種を写す']]);
    // 2026-12-07 07:22 U-2 の見なおし2回目 指摘⑧：利用者に意味の分からない言葉（ヘッドレスの命令の名前・「記録」の後の番号・「調整」）を、「AI専用ヘッドレスモード」「記録の番号」「調整の版」にした（値は同じ）。
    // 2026-12-07 06:24 U-2 の見なおし 指摘3・8：札は通らない例の最初の8件まで。省いた件数を書く。見出しは「通らない例」とし、検査の名前を（）に入れる（あるべき状態の文が違反の見出しに読めたため）。
    for (const c of A.checks) { for (const x of c.ex) aiuiE('p', 'ci4-ex', body, `通らない例（${c.label}）：${x.text || (x.code ? ci4RuleJp(x.code) : '')}（${ci4WhyJp(x.why)}。${ci4RowJp(x.row)}）`);
      if (c.fail > c.ex.length) aiuiE('p', 'aiui-note', body, `「${c.label}」の通らない ${c.fail}件のうち、上に出したのは最初の ${c.ex.length}件です（ほか ${c.fail - c.ex.length}件）。`); }
    if (CI4_UI.more.ex || A.checks.some(c => c.fail > c.ex.length)) ci4MoreBtn(body, 'ex', CI4_UI.more.ex ? '通らない例を最初の8件だけにする' : '通らない例をすべて出す', run);
    const cs = A.conds.filter(c => c.n + c.skip + num(c.deep) > 0), bad = cs.filter(c => c.fail || c.deepFail), rest = cs.filter(c => !c.fail && !c.deepFail), top = CI4_UI.more.cond ? rest : rest.slice(0, 12);
    const P = aiuiPanel(body, '規則の条件（記録と、判断のときの事実で確かめる）', 'list');
    const badN = n => n ? `<span class="ci4-bad">${n}</span>` : '0';
    aiuiTbl(P, ['条件', '記録で確かめた', '記録で成り立たない', '判断のときの事実だけで確かめた', '判断のときに成り立たない', 'どちらでも決まらない'], [...bad, ...top].map(c => [ci4Esc(ci4CondJp(c.cond)), c.n.toLocaleString(), badN(c.fail), num(c.deep).toLocaleString(), badN(num(c.deepFail)), c.skip.toLocaleString()]), true);
    aiuiE('p', 'aiui-note', P, `使われた条件 ${cs.length}種のうち、成り立たなかったもの ${bad.length}種と、確かめた数の多いもの ${top.length}種を出しています${rest.length > top.length ? `（ほか ${rest.length - top.length}種）` : ''}。記録に残らない事実（打者の読み・疲れの内訳など）は、判断のときの事実があればそれで確かめます。どちらでも決まらない条件は合否を付けません。`);
    if (rest.length > 12) ci4MoreBtn(P, 'cond', CI4_UI.more.cond ? '確かめた数の多い12種だけにする' : `ほかの${rest.length - 12}種も出す`, run);
  });
  // C1
  ci4Lazy(wrap, 'dict', '配球の監査：理由の辞書と文面の反復（読むだけ）', (body, run) => {
    const D = ci4DictStats(FINAL_RULES), F = ci4DictFire(FINAL_RULES, book), RP = ci4Repeat(book.recent, {});
    aiuiTbl(body, ['項目', '数'], [['規則', D.rules], ['文面', D.templates], ['群', D.groups], ['条件の種類', D.conds], ['どの型でも使う規則／型ごとの規則', `${D.style.common}／${D.style.styled}（${D.style.styles}型）`],
      ['今季に使われた規則', `${F.firedRules}／${F.rules}`], ['今季に使われた文面', `${F.firedTemplates}／${F.templates}`], ['同じ番号の規則・文面', `${D.dupCodes.length}・${D.dupTemplates.length}`], ['辞書に無い番号（記録）', `${F.unknownCodes.length}・${F.unknownTemplates.length}`]].map(r => r.map(String)));
    aiuiE('p', 'aiui-note', body, `今季の使用：捕手リードAIの年の集計（全球団の公式戦 ${F.games.toLocaleString()}試合・理由 ${F.uses.toLocaleString()}件）。手動・作戦・申告敬遠の球は数えていません。`);
    aiuiTbl(body, ['よく使われた規則（辞書の最初の文面）', '回数'], F.top.map(t => [ci4Esc(ci4RuleJp(t.code)), t.n.toLocaleString()]), true);
    if (F.unfired.length) { aiuiE('p', 'aiui-note', body, `今季まだ使われていない規則：${F.unfired.length}件。`); ci4MoreBtn(body, 'unfired', CI4_UI.more.unfired ? '一覧を閉じる' : 'まだ使われていない規則の一覧を出す', run);
      if (CI4_UI.more.unfired) aiuiTbl(body, ['まだ使われていない規則（辞書の最初の文面）', '使う段階'], F.unfired.map(u => [ci4Esc(ci4RuleJp(u.code)), u.phase === 'agreement' ? '合意' : '要求']), true); }
    const P = aiuiPanel(body, '文面の反復（理由1件ごと）', 'layers');
    aiuiTbl(P, ['ものさし', '同じ文面', '同じ規則（同じ意味）'], [['直近8球（同じ試合・同じ守備球団）', ci4Cell(RP.repeat8), ci4Cell(RP.repeat8Code)], ['同じ打席', ci4Cell(RP.samePA), ci4Cell(RP.samePACode)], ['同じ試合', ci4Cell(RP.sameGame), ci4Cell(RP.sameGameCode)]], true);
    aiuiE('p', 'aiui-note', P, `範囲：捕手リードAIの詳細な記録（直近${RP.games}試合・${RP.pitches.toLocaleString()}球・理由 ${RP.items.toLocaleString()}件：要求 ${RP.request.toLocaleString()}・合意 ${RP.agreement.toLocaleString()}）。分母は理由の件数です。`);
  });
}
// 包み（元を先に呼ぶ。__CI4_OFF のときは足さない）
{
  if (typeof plogDraw === 'function') { const _pd = plogDraw; plogDraw = function (N, box) { const r = _pd.apply(this, arguments); try { CI4_UI.lastN = N; if (!CI4_OFF() && typeof document !== 'undefined') ci4PlogSection(N, box); } catch (e) { console.error('[ci4] plog', e); } return r; }; }
  if (typeof AIUI_VIEW !== 'undefined' && AIUI_VIEW && typeof AIUI_VIEW.analysis === 'function') { const _an = AIUI_VIEW.analysis; AIUI_VIEW.analysis = function (N, sc, dlg, pane, St) { const r = _an.apply(this, arguments); try { if (!CI4_OFF() && pane) ci4AiSection(N, dlg, pane); } catch (e) { console.error('[ci4] analysis', e); } return r; }; }
}
