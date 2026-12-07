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
// ---------------------------------------------------------------------------------------------
const CI4_V = 'ci4-s1-1';
// 最低の機会の数（これより少ない行は「形成中」。順位を付けない）。決めた値：計画 C4-b・C5-b（CI-080）
const CI4_MIN = { pitch: 200, count: 30, pair: 100, reason: 1 };
const CI4_OFF = () => { try { return typeof window !== 'undefined' && !!window.__CI4_OFF; } catch (e) { return false; } };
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
  ['球数', '1035 の年の集計の球数（手動・作戦・申告敬遠の球をふくむ全投球）'],
  ['首振り率', '首振りが1回以上あった球 ÷ 全投球（捕手リードAIの年の集計）'],
  ['首振りなし', '首振りなしで合意した球 ÷ 1035 が判断した球（手動・作戦を除く。組の行だけ：same÷diagN）'],
  ['合意区画どおり', '実投球の区画が合意の区画と同じだった球 ÷ 全投球（＝1 − 合意の区画から外れた球 ÷ 全投球）'],
  ['要求どおり', '捕手の要求（1035 の第1候補）と実投球の球種・区画がどちらも同じ ÷ 要求の記録がある球（申告敬遠を除く。全試合の一球の記録）'],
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
  'stage.manual': { ci: ['CI-267'], label: '手動・作戦・申告敬遠の球に、自動の理由が無い' },
  'text.slots': { ci: ['CI-206', 'CI-207', 'CI-248', 'CI-253'], label: '文面の差し込み（球種・コース・前の球・投手）が記録と一致（前の球は実投球）' },
  'group.dup': { ci: ['CI-270'], label: '同じ球の同じ段階で、同じ群の理由を重ねない・同じ規則を重ねない' },
  'compare': { ci: ['CI-271'], label: '比べた候補がある（候補とちがう・寄与が正）' },
  'cond': { ci: ['CI-237', 'CI-239', 'CI-249', 'CI-259', 'CI-260', 'CI-261', 'CI-265'], label: '規則の条件のうち記録で決まるものが成り立つ' } };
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
    abort: !!forecast && forecast.endZ >= 9, missedSetup: !!l && l.hyp === '布石' && (!l.ok || l.k === 'ball' || l.k === 'foul'), investigated: miss && l.hyp === '布石', reached: !!l && l.ok && l.hyp === '布石' && s === 2,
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
function ci4Render(tpl, labels) {
  const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), any = '(?:' + Object.values(PT_N).map(esc).join('|') + ')';
  let re = '', i = 0; const line = String(tpl);
  for (const m of line.matchAll(/\{(\w+)\}/g)) { re += esc(line.slice(i, m.index)); const k = m[1]; re += k === 'finishPitch' || labels[k] === undefined ? any : esc(labels[k]); i = m.index + m[0].length; }
  re += esc(line.slice(i)); return new RegExp('^' + re + '$');
}
let CI4_TPL = null;
function ci4TplIndex() { if (CI4_TPL) return CI4_TPL; const m = new Map(); FINAL_RULES.forEach((r, i) => { for (const tp of r[6]) m.set(tp[0], { i, rule: r, text: tp[1] }); }); CI4_TPL = m; return m; }
function ci4Audit(N, opt) {
  const o = opt || {}, S = N && N.S, book = S && S.ai1035, games = book && Array.isArray(book.recent) ? book.recent : [], rulesBy = new Map(FINAL_RULES.map((r, i) => [r[0], i])), TI = ci4TplIndex();
  const chk = {}; for (const k of Object.keys(CI4_CHECKS)) chk[k] = { id: k, label: CI4_CHECKS[k].label, ci: CI4_CHECKS[k].ci.slice(), n: 0, fail: 0, skip: 0, ex: [] };
  const cond = {}, flagged = [], pname = id => { const p = N && N.L && N.L.players && N.L.players[id]; return p ? p.n : undefined; };
  let rows = 0, reasons = 0, gcount = 0;
  const failAt = (k, x, r, why) => { const c = chk[k]; c.fail++; if (c.ex.length < 8) c.ex.push({ game: x.id ? String(x.id).split(':')[0] : null, row: x.id, code: r ? r.code : null, template: r ? r.template : null, text: r ? r.text : null, why }); };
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
        if (x.forced || x.exception === 'MANUAL') { chk['stage.manual'].n++; if (rs.length) { failAt('stage.manual', x, rs[0], x.exception === 'MANUAL' ? '申告敬遠・手動の球に自動の理由' : '手動・作戦の球（forced）に自動の理由'); bad.add('stage.manual'); } }
        // 同じ群・同じ規則
        if (rs.length > 1) { chk['group.dup'].n++; let dup = false; for (const ph of ['request', 'agreement']) { const gs = rs.filter(r => (r.phase === 'agreement') === (ph === 'agreement')).map(r => r.group); if (new Set(gs).size !== gs.length) dup = true; }
          if (new Set(rs.map(r => r.code)).size !== rs.length) dup = true; if (dup) { failAt('group.dup', x, rs[0], '同じ群または同じ規則の理由が重なった'); bad.add('group.dup'); } }
        for (const r of rs) {
          reasons++; const ri = rulesBy.get(r.code), rule = ri == null ? null : FINAL_RULES[ri];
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
            // 条件
            chk.cond.n++; let cf = false;
            for (const c of rule[4]) { const st = cond[c] || (cond[c] = { cond: c, ci: CI4_COND_CI[c] || null, n: 0, fail: 0, skip: 0, ex: [] }), val = F ? F[c] : undefined;
              if (val === undefined) { st.skip++; continue; } st.n++; if (!val) { st.fail++; cf = true; if (st.ex.length < 4) st.ex.push({ row: x.id, code: r.code, text: r.text }); } }
            if (cf) { failAt('cond', x, r, '条件が記録と合わない（' + rule[4].filter(c => F && F[c] === false).join('・') + '）'); bad.add('cond'); }
            if (rule[4].some(c => !F || F[c] === undefined)) chk.cond.skip++;
          }
        }
        if (bad.size) flagged.push({ row: x.id, team: x.team, pa: x.pa, n: x.n, checks: [...bad] });
      }
      ci4Commit(x, h, G);
    }
  }
  const conds = Object.values(cond).sort((a, b) => b.fail - a.fail || b.n - a.n || (a.cond < b.cond ? -1 : 1));
  return { v: CI4_V, games: gcount, rows, reasons, team: o.team || null, checks: Object.values(chk), conds, flagged, scope: '捕手リードAIの詳細な記録（直近3試合・各600球まで）。判断のときの事実（打者の読み・疲れの内訳など）は記録に残らないので、記録で決まる条件だけを検査する' };
}
// 1球の行の印（画面用）：検査に通らなかった検査の名前
const CI4_FLAG = new WeakMap();
function ci4FlagMap(N) { const S = N && N.S, book = S && S.ai1035; if (!book) return new Map(); const c = CI4_FLAG.get(book); const sig = (book.recent || []).map(g => g.key + ':' + (g.rows || []).length).join('|');
  if (c && c.sig === sig) return c.m; const A = ci4Audit(N, {}), m = new Map(A.flagged.map(f => [f.row, f.checks])); CI4_FLAG.set(book, { sig, m, audit: A }); return m; }

// ============================ ヘッドレス：読むだけの入口（独立した写しを返す） ============================
function hlCi4(N, what, a) {
  const A = a || {}, S = N && N.S;
  if (what === 'dict') return ci4Clone({ v: CI4_V, dict: ci4DictStats(FINAL_RULES), fire: ci4DictFire(FINAL_RULES, S && S.ai1035), repeat: ci4Repeat(S && S.ai1035 && S.ai1035.recent, { team: A.team || null }) });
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
// 一球の段（画面用・試験用）。d＝投球前の判断（V.leadCall）、t＝投球のあとの記録（q.final1035）、q＝投球
function ci4LeadRows(d, t, q, side) {
  const S = { C: '捕手', P: '投手', M: '手動・作戦' }, rows = [];
  if (d) { const x = d.audit ? CI4_AUD.get(d.audit) : null, ini = d.initial ? [d.initial.t, d.initial.z] : null, ag = d.agreed ? [d.agreed.t, d.agreed.z] : null, top = d.pitcherTop ? [d.pitcherTop.t, d.pitcherTop.z] : null, rj = num(d.rejects);
    rows.push({ k: 'agreed', label: '合意', v: ci4Pz(ag, side) + '　首振り' + rj + '回' });
    rows.push({ k: 'req', label: '捕手の要求（1035の第1候補）', v: x && x.req ? ci4Pz(x.req, side) : '未記録' });
    rows.push({ k: 'first', label: `最初のサイン（${S[d.source] || '未記録'}）`, v: ci4Pz(ini, side) });
    rows.push({ k: 'alt', label: '投手の対案', v: rj > 0 && top ? ci4Pz(top, side) : 'なし' });
    const why = []; for (const r of (d.audit && d.audit.agreement) || []) why.push({ phase: 'agreement', text: r.text }); for (const r of (d.audit && d.audit.reason) || []) why.push({ phase: 'request', text: r.text });
    return { rows, why, hasAudit: !!d.audit, refusal: d.refusal || null };
  }
  if (t) { const rj = num(t.reject), rq0 = (Array.isArray(t.reason) ? t.reason : []).find(r => r.phase !== 'agreement' && r.ca), first = q && q.call ? [q.call.t, q.call.z] : rq0 ? rq0.ca : null;
    rows.push({ k: 'agreed', label: '合意', v: ci4Pz(t.ag, side) + '　首振り' + rj + '回' });
    rows.push({ k: 'req', label: '捕手の要求（1035の第1候補）', v: t.exception === 'MANUAL' ? '—（申告敬遠・手動）' : ci4Pz(t.req, side) });
    rows.push({ k: 'first', label: `最初のサイン（${S[t.lead || t.source] || '未記録'}）`, v: first ? ci4Pz(first, side) : '記録なし' });
    rows.push({ k: 'alt', label: '投手の対案', v: rj > 0 && t.prop ? ci4Pz(t.prop, side) : 'なし' });
    rows.push({ k: 'actual', label: '実投球', v: Array.isArray(t.actual) ? ci4Pz(t.actual, side) + (t.actual[2] ? `　${t.actual[2]}km/h` : '') : '未記録' });
    const rs = Array.isArray(t.reason) ? t.reason : [], why = [...rs.filter(r => r.phase === 'agreement'), ...rs.filter(r => r.phase !== 'agreement')].map(r => ({ phase: r.phase === 'agreement' ? 'agreement' : 'request', text: r.text }));
    return { rows, why, hasAudit: true, refusal: t.why || null };
  }
  return null;
}
