/* ==== CI4 PRG2（理由の生成 2.0）PRG-1 — tm_O53_99_zzci4r.js ==== */
// =============================================================================================
//  配球の理由の文の作りなおし（PITCH REASON GENERATION 2.0）の仕組み。PRG-1：既存の 1035 FINAL の 415 規則・1,035 文面に、記録で確かめられる事実の原子を
//  requires に持つ新しい文面（既存の規則の R. と、規則にむすぶ新しい意味 C.・G.・F.）を足した辞書（計画 §10 D11・D11 の直し・D13）。
//  計画：deliveries/CI4/PRG2/CI4_PRG2_PLAN.md（§2・§3・§10 の D1〜D7・D11〜D13。実装の前に書いた）。
//  ・1035 FINAL の関数・FINAL_RULES・記録・セーブ・乱数に書かない（読むだけ）。乱数の関数を呼ばない。N・S・V に書かない。
//  ・1035 の区間の関数を包まない。生中継の試合の記録の行は、zzci4a の第2段.1 の包みが置く参照（CI4_LIVE。WeakMap 鍵＝試合の ctx）を読む。
//  ・文は表示のときに、その球の記録の理由（規則・文面・1035 が埋めた文）と、同じ試合の前の行から作る。結果は試合ごとにメモ（上限あり）。セーブしない。
//  ・選び方（§3.4）：点数＝FNV-1a（行の id｜段｜意味 ID｜文面 ID｜辞書の版）。同じ試合・同じ守備の球団の、記録の順で前の8行に出た文と同じ文を除き、
//    点数の小さい物。全部除かれるときは点数の小さい物（正しい文を使いまわす）。
//  ・差し込みの値（D4）：記録の文を、記録の文面に照らして読みもどす（1035 が埋めた値）。読みもどした値で記録の文面を埋めなおして記録の文と同じに
//    ならないときは、その理由は 1035 の記録の文を出す（数える）。ほかの文面は、その差し込みが読みもどせた物だけ選べる。
//  ・切りかえ：window.__PRG2_OFF（真なら今までの文）、端末の設定 localStorage['dotnpb_prg2']='1035'（今までの文）。試験だけの A：window.__PRG2_MODE='record'。
//  ・書いた時刻はファイルの保存の時刻（git の commit）を見ること。
// =============================================================================================
const PRG2_V = 'prg2-1.0';  // 1.0（O57zh3）：事実の原子（記録の行から作る）・行の欄の差し込み・新しい文面と規則にむすぶ新しい意味。0.1（O57zh2a）までの選び方・メモはそのまま
/* PRG2-DATA-BEGIN（prg2_build.py が書く。手で直さない） */
const PRG2_DICT = "prg2-d0";
const PRG2_BUILD = Object.freeze({"dict":"prg2-d0","existing":{"meanings":415,"variants":1035},"added":{"meanings":0,"variants":0},"invalid":0,"dupRejected":{"exact":0,"slot":0,"order":0,"jaccard":0},"existingDupPairs":{"withinRule":1350,"crossRule":0}});
const PRG2_NEW_MEANINGS = Object.freeze([]);
const PRG2_NEW_VARIANTS = Object.freeze([]);
/* PRG2-DATA-END */
const PRG2_WIN = 8;           // 直前の何球の文を除くか（§3.4）
const PRG2_MEMO_MAX = 8;      // メモに持つ試合の数（D2）
const PRG2_MEMO = new Map();  // 試合の鍵 → { key, ref（記録の行の WeakRef。無い環境では rows に強く持つ）, n, res: Map(行の id → 結果), win: Map(球団 → [文の集まり…]) }
const PRG2_WEAK = typeof WeakRef === 'function';
function prg2RowsOf(M) { return M.ref ? M.ref.deref() : M.rows; }
const PRG2_ST = { rows: 0, reasons: 0, changed: 0, kept: 0, fbSlots: 0, fbDict: 0, allExcluded: 0, live: 0, liveNoRef: 0, liveCut: 0, err: 0, newVariant: 0, newMeaning: 0, liveNoFacts: 0 };
function prg2Off() { try { return typeof window !== 'undefined' && !!window.__PRG2_OFF; } catch (e) { return false; } }
function prg2Pref() { try { return typeof localStorage !== 'undefined' && localStorage.getItem('dotnpb_prg2') === '1035' ? '1035' : 'new'; } catch (e) { return 'new'; } }
function prg2SetPref(v) { try { if (typeof localStorage !== 'undefined') localStorage.setItem('dotnpb_prg2', v === '1035' ? '1035' : 'new'); } catch (e) { } }
function prg2Mode() { try { return typeof window !== 'undefined' && window.__PRG2_MODE === 'record' ? 'record' : 'select'; } catch (e) { return 'select'; } }
function prg2On() { return !prg2Off() && prg2Pref() === 'new'; }
function prg2Fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
let PRG2_IDX = null;
function prg2Index() {
  if (PRG2_IDX) return PRG2_IDX;
  const rules = new Map(), tpl = new Map();
  FINAL_RULES.forEach((r, i) => { rules.set(r[0], { i, rule: r }); for (const tp of r[6]) tpl.set(tp[0], { i, rule: r, id: tp[0], text: tp[1], slots: [...tp[1].matchAll(/\{(\w+)\}/g)].map(m => m[1]) }); });
  const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pitch = '(' + Object.values(PT_N).map(esc).join('|') + ')';
  const zs = new Set(); for (let z = 0; z <= 12; z++) for (const s of ['L', 'R']) { try { zs.add(lvCourse(z, s)); } catch (e) { } }
  const zone = '(' + [...zs].sort((a, b) => b.length - a.length).map(esc).join('|') + ')';
  PRG2_IDX = { rules, tpl, esc, pat: { pitch, prevPitch: pitch, finishPitch: pitch, zone, pitcher: '([^。、「」]{1,20}?)' }, rx: new Map() };
  // PRG-1：新しい文面（R. は規則ごと、新しい意味は意味ごと）と、規則コード → むすんだ新しい意味（計画 §10 D11）
  const split = v => String(v || '').split(',').map(t => t.trim()).filter(Boolean), newR = new Map(), anchor = new Map(), newM = new Map();
  for (const m of PRG2_NEW_MEANINGS) { const o = { id: m.meaningId, phase: m.phase, req: split(m.requires), fb: split(m.forbids), mutex: split(m.mutex), anchor: split(m.anchor), vars: [] };
    newM.set(o.id, o); for (const c of o.anchor) { const L = anchor.get(c) || []; L.push(o); anchor.set(c, L); } }
  for (const v of PRG2_NEW_VARIANTS) { const o = { id: v.variantId, text: v.text, req: split(v.requires), slots: [...String(v.text).matchAll(/\{(\w+)\}/g)].map(m => m[1]) };
    if (String(v.meaningId).startsWith('R.')) { const L = newR.get(v.meaningId) || []; L.push(o); newR.set(v.meaningId, L); } else { const M = newM.get(v.meaningId); if (M) M.vars.push(o); } }
  Object.assign(PRG2_IDX, { newR, anchor, newM, newIds: new Set(PRG2_NEW_VARIANTS.map(v => v.variantId)) });
  return PRG2_IDX;
}
// 記録の文を文面に照らして、差し込みの値を読みもどす（D4）。同じ差し込みが2回出る文面は、2回目を前の値で照らす
function prg2Capture(T, text) {
  const X = prg2Index(); let c = X.rx.get(T.id);
  if (!c) { let re = '', i = 0; const keys = [], seen = new Map();
    for (const m of T.text.matchAll(/\{(\w+)\}/g)) { re += X.esc(T.text.slice(i, m.index)); const k = m[1];
      if (seen.has(k)) re += '\\' + seen.get(k); else if (X.pat[k]) { keys.push(k); seen.set(k, keys.length); re += X.pat[k]; } else { re = null; break; }
      i = m.index + m[0].length; }
    c = re == null ? { re: null, keys } : { re: new RegExp('^' + re + X.esc(T.text.slice(i)) + '$'), keys }; X.rx.set(T.id, c); }
  if (!c.re) return null; const m = c.re.exec(String(text)); if (!m) return null;
  const lab = {}; c.keys.forEach((k, j) => { lab[k] = m[j + 1]; }); return lab;
}
function prg2Fill(tplText, lab) { let ok = true; const s = tplText.replace(/\{(\w+)\}/g, (_, k) => { if (lab[k] == null) { ok = false; return ''; } return lab[k]; }); return ok ? s : null; }
// ---- PRG-1：事実の原子と行の欄の差し込み（計画 §10 D11 の直し・D13。記録の行から直接作る。試験の道具は別の実装で同じ値を作って照らす） ----
function prg2N(v) { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
const PRG2_RUN = { 1: '一塁', 2: '二塁', 4: '三塁', 3: '一・二塁', 5: '一・三塁', 6: '二・三塁', 7: '満塁' };
const PRG2_OUTS = ['無死', '一死', '二死'];
// x＝この行、pv＝同じ守備の球団・同じ打席の直前の行の写し、pv2＝その前の行の写し、lt＝同じ守備の球団の直前の行の写し（打者・投手）。
// この行の実投球・結果・あとの行は読まない（判断のときに無かった事実を使わない）
function prg2Atoms(x, pv, pv2, lt) {
  const A = new Set(), bf = Array.isArray(x.before) ? x.before : null, b = bf ? prg2N(bf[0]) : null, s = bf ? prg2N(bf[1]) : null;
  if (b != null && s != null) { A.add('cnt=' + b + '-' + s); if (s === 2) A.add('two'); if (b === 3) A.add('three'); if (s > b) A.add('ahead'); if (b > s) A.add('behind'); }
  if (prg2N(x.n) === 1) A.add('first');
  const bit = prg2N(x.mask), outs = prg2N(x.outs), inn = prg2N(x.inn), diff = prg2N(x.diff);
  if (bit != null) { if (bit & 1) A.add('r1'); if (bit & 2) A.add('r2'); if (bit & 4) A.add('r3'); if (bit === 7) A.add('loaded'); if ((bit & 1) && outs != null && outs < 2) A.add('dpPossible'); }
  if (outs != null) A.add('outs=' + outs);
  if (inn != null && inn >= 7) { A.add('late'); if (diff != null && Math.abs(diff) <= 2) A.add('close'); }
  if (diff != null) { if (diff === 0) A.add('tie'); if (diff >= 3) A.add('big'); }
  if (pv) { const z = pv.z; if (pv.t) A.add('prevType=' + pv.t);
    if (z != null) { if (finalHigh(z)) A.add('prevHigh'); if (finalLow(z)) A.add('prevLow'); if (finalInner(z, x.side)) A.add('prevInner'); if (finalOuter(z, x.side)) A.add('prevOuter'); }
    if (pv.k) A.add('prevResult=' + pv.k); if (z != null && pv.az != null && z !== pv.az) A.add('prevMissed');
    if (pv2 && pv.k === 'ball' && pv2.k === 'ball' && pv.t && pv.t === pv2.t && z != null && z === pv2.z && z >= 9) A.add('samePrevTake2'); }
  if (lt) { if (lt.b !== x.b) A.add('newBatter'); if (lt.p !== x.p) A.add('newPitcher'); }
  const rj = prg2N(x.reject), rq = Array.isArray(x.req) ? x.req : null, ag = Array.isArray(x.ag) ? x.ag : null;
  if (rj != null) { A.add('reject=' + rj); if (rj === 2) A.add('maxRounds');
    if (rj >= 1 && rq && ag) { if (rq[0] === ag[0] && rq[1] === ag[1]) A.add('kept'); else if (rq[1] === ag[1]) A.add('pitchOnly'); else if (rq[0] === ag[0]) A.add('zoneOnly'); } }
  if (typeof x.source === 'string' && x.source) A.add('src=' + x.source);
  // 監督の指定（forced）は投げる前の判断のときに分からないので原子にしない（計画 §10 D13 の追記。門も manual を使えない原子にしている）
  return A;
}
function prg2RowSlots(x) {
  const o = {}, bf = Array.isArray(x.before) ? x.before : null, b = bf ? prg2N(bf[0]) : null, s = bf ? prg2N(bf[1]) : null;
  if (b != null && s != null && (b || s)) o.count = b + 'ボール' + s + 'ストライク';
  const outs = prg2N(x.outs); if (outs != null && PRG2_OUTS[outs]) o.outs = PRG2_OUTS[outs];
  const bit = prg2N(x.mask); if (bit != null && PRG2_RUN[bit]) o.runners = PRG2_RUN[bit];
  const inn = prg2N(x.inn); if (inn != null && inn >= 1) o.inning = inn + '回' + (x.bt ? '裏' : '表');
  const ag = Array.isArray(x.ag) ? x.ag : null;
  if (ag) { if (PT_N[ag[0]]) o.agPitch = PT_N[ag[0]]; try { const z = lvCourse(ag[1], x.side); if (z) o.agZone = z; } catch (e) { } }
  return o;
}
// 1つの理由の文を作る。hist＝直前8行に出た文の集まり（Set）。rc＝行の事実（{ atoms, slots, usedT, usedM }。atoms が null の時は行の事実の要らない候補だけ）。
// 返り値は記録を書きかえない新しい物
function prg2Reason(r, rowId, hist, mode, rc) {
  const X = prg2Index(), code = r && r.code, phase = r && r.phase === 'agreement' ? 'agreement' : 'request', orig = r && typeof r.text === 'string' ? r.text : '';
  const base = { meaningId: 'R.' + code, variantId: r ? r.template : null, phase, actor: phase === 'agreement' ? 'P' : 'C', text: orig, orig, ok: false, why: null, cand: 0, excluded: false };
  const R = X.rules.get(code), T = r ? X.tpl.get(r.template) : null;
  if (!R || !T || T.rule !== R.rule) { PRG2_ST.fbDict++; return { ...base, why: 'dict' }; }
  const lab = prg2Capture(T, orig);
  if (!lab || prg2Fill(T.text, lab) !== orig) { PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }
  const cands = [], add = (mid, id, text, L) => { const t = prg2Fill(text, L); if (t == null) return; cands.push({ id, m: mid, t, h: prg2Fnv(rowId + '|' + phase + '|' + mid + '|' + id + '|' + PRG2_DICT) }); };
  for (const tp of R.rule[6]) { const V = X.tpl.get(tp[0]); if (!V.slots.every(k => lab[k] != null)) continue; add(base.meaningId, V.id, V.text, lab); }
  // PRG-1：同じ規則の新しい文面と、この規則にむすんだ新しい意味の文面（requires が全部成り立ち、差し込みの値がある物。新しい意味は段が同じで forbids が成り立たない物）
  const at = rc && rc.atoms ? rc.atoms : null, L2 = rc && rc.slots ? Object.assign({}, rc.slots, lab) : lab, usedM = rc && rc.usedM, usedT = rc && rc.usedT;
  const can = V => V.req.every(a => at && at.has(a)) && V.slots.every(k => L2[k] != null);
  for (const V of X.newR.get(base.meaningId) || []) if (can(V)) add(base.meaningId, V.id, V.text, L2);
  for (const M of X.anchor.get(code) || []) {
    if (M.phase !== phase || !M.req.every(a => at && at.has(a)) || (M.fb.length && (!at || M.fb.some(a => at.has(a))))) continue;
    if (usedM && (usedM.has(M.id) || M.mutex.some(z => usedM.has(z)) || [...usedM].some(u => { const U = X.newM.get(u); return !!U && U.mutex.includes(M.id); }))) continue;
    for (const V of M.vars) if (can(V)) add(M.id, V.id, V.text, L2);
  }
  if (!cands.length) { PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }
  let pick = null, excluded = false;
  if (mode === 'record') pick = cands.find(x => x.id === T.id) || null;
  else { cands.sort((a, b) => a.h - b.h || (a.id < b.id ? -1 : 1)); pick = cands.find(x => !hist.has(x.t) && !(usedT && usedT.has(x.t))) || null;
    // 全部除かれるときは、その規則の文面（R.）の点数の小さい物（同じ行で出た文はなるべく避ける。別の意味にすりかえない）
    if (!pick) { pick = cands.find(x => x.m === base.meaningId && !(usedT && usedT.has(x.t))) || cands.find(x => x.m === base.meaningId) || null; excluded = true; PRG2_ST.allExcluded++; } }
  if (!pick) { PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }
  if (usedT) usedT.add(pick.t); if (usedM && pick.m !== base.meaningId) usedM.add(pick.m);
  if (pick.m !== base.meaningId) PRG2_ST.newMeaning++; if (X.newIds.has(pick.id)) PRG2_ST.newVariant++;
  if (pick.t !== orig) PRG2_ST.changed++; else PRG2_ST.kept++;
  return { ...base, meaningId: pick.m, variantId: pick.id, rule: code, text: pick.t === orig ? orig : pick.t, ok: true, cand: cands.length, excluded };  // 同じ文は記録の文字をそのまま持つ（メモの大きさ）
}
// 1つの行（記録の行か、投げる前の写し）の文。win＝その球団の直前の行の文の集まりの並び
// rc＝行の事実（prg2Game が記録の行から作る。生中継の投げる前は prg2LiveWhy が CI4_PRE の写しから同じ作り方で作る。計画 §10 D13）
function prg2RowOut(x, win, mode, rc) {
  const hist = new Set(); for (const s of win) for (const t of s) hist.add(t);
  const rs = Array.isArray(x.reason) ? x.reason : [], out = [], c = { atoms: rc ? rc.atoms : null, slots: rc ? rc.slots : null, usedT: new Set(), usedM: new Set() };
  for (const r of rs) { PRG2_ST.reasons++; out.push(prg2Reason(r, String(x.id), hist, mode, c)); }
  return out;
}
// 試合の行を順に作る（メモ）。g＝{ key, rows }。rows は記録の順（両球団）
function prg2Game(g, mode) {
  const key = String(g.key) + '|' + mode + '|' + PRG2_DICT; let M = PRG2_MEMO.get(key);
  if (!M || prg2RowsOf(M) !== g.rows || M.n > g.rows.length) { M = { key, rows: PRG2_WEAK ? null : g.rows, ref: PRG2_WEAK ? new WeakRef(g.rows) : null, n: 0, res: new Map(), win: new Map(), pa: new Map(), lt: new Map() }; if (PRG2_MEMO.size >= PRG2_MEMO_MAX) PRG2_MEMO.delete(PRG2_MEMO.keys().next().value); PRG2_MEMO.set(key, M); }
  for (; M.n < g.rows.length; M.n++) {
    const x = g.rows[M.n]; if (!x) continue; PRG2_ST.rows++;
    const P = M.pa.get(x.team), same = P && P.pa === x.pa ? P.a : null;
    const rc = PRG2_NEW_VARIANTS.length ? { atoms: prg2Atoms(x, same ? same[same.length - 1] : null, same && same.length > 1 ? same[same.length - 2] : null, M.lt.get(x.team) || null), slots: prg2RowSlots(x) } : null;
    const w = M.win.get(x.team) || []; const out = prg2RowOut(x, w, mode, rc);
    M.res.set(String(x.id), { id: x.id, team: x.team, i: M.n, out });
    w.push(out.map(o => o.text)); if (w.length > PRG2_WIN) w.shift(); M.win.set(x.team, w);
    // 次の行の「前の球」の事実のための写し（この行の実投球・結果は、次の行の判断のときにはもうある事実）
    const a = Array.isArray(x.actual) ? x.actual : [], snap = { t: a[0] || null, z: prg2N(a[1]), k: typeof x.k === 'string' ? x.k : null, az: Array.isArray(x.ag) ? prg2N(x.ag[1]) : null };
    if (same) { same.push(snap); if (same.length > 2) same.shift(); } else M.pa.set(x.team, { pa: x.pa, a: [snap] });
    M.lt.set(x.team, { b: x.b, p: x.p });
  }
  return M;
}
// 表示の長さ（D6）：短文＝最初の文、標準・詳細＝全文
function prg2Tier(N) { const t = N && N.ai1035Text; return t === 'short' || t === 'detail' ? t : 'standard'; }
function prg2Show(o, tier) {
  if (tier === 'short') { const i = o.text.indexOf('。'); return i >= 0 ? o.text.slice(0, i + 1) : o.text; }
  if (tier === 'detail') return o.text + `〔${o.meaningId}／${o.variantId}／${PRG2_DICT}${o.rule && o.meaningId !== 'R.' + o.rule ? '／記録の規則 R.' + o.rule : ''}〕` + (o.text !== o.orig ? `　記録の文：${o.orig}` : '') + (o.ok ? '' : '　（記録の文のまま）');
  return o.text;
}
// ---- 生中継の球跡タブ（zzci4a が ci4LeadRows の結果を渡す。D3・D5） ----
// d＝投げる前の判断（V.leadCall）、t＝投げたあとの記録の行（q.final1035）。理由の文を、同じ段・同じ記録の文の物と入れかえた新しい物を返す
function prg2LiveWhy(L, V, d, t) {
  if (!L || !L.why || !L.why.length || !prg2On()) return L;
  try {
    const mode = prg2Mode(), fin = V && V.ctx && typeof CI4_LIVE !== 'undefined' ? CI4_LIVE.get(V.ctx) : null;
    if (!fin || !Array.isArray(fin.records)) { PRG2_ST.liveNoRef++; return L; }
    const M = prg2Game({ key: fin.key, rows: fin.records }, mode); let out = null;
    if (d && d.audit) { const rs = [...(d.audit.reason || []), ...(d.audit.agreement || [])];
      if (fin.records.length >= 600) { PRG2_ST.liveCut++; return L; }
      // 投げる前（計画 §10 D13 の追記）：zzci4a の finalEvidence の包みが、理由を作った瞬間の状態の写し（CI4_PRE。記録の行と同じ欄・同じ値）を理由に付けている。
      // その写しと判断（要求＝CI4_AUD・合意・首振り・出し手）から、記録の行と同じ形の行を作り、記録の行と同じ作り方で事実と差し込みを作る（投げたあとの文と同じになる）。
      // 写しが無いときだけ、行の事実の要らない候補にする（liveNoFacts）
      const sn = typeof CI4_PRE !== 'undefined' && rs.length ? CI4_PRE.get(rs[0]) : null; let x, rc = null;
      if (sn) { const au = typeof CI4_AUD !== 'undefined' ? CI4_AUD.get(d.audit) : null;
        x = { ...sn, id: d.audit.id, reason: rs, req: au && Array.isArray(au.req) ? au.req : null, ag: d.agreed ? [d.agreed.t, d.agreed.z] : null, reject: d.rejects, source: d.source };
        if (PRG2_NEW_VARIANTS.length) { const P = M.pa.get(x.team), same = P && P.pa === x.pa ? P.a : null;
          rc = { atoms: prg2Atoms(x, same ? same[same.length - 1] : null, same && same.length > 1 ? same[same.length - 2] : null, M.lt.get(x.team) || null), slots: prg2RowSlots(x) }; } }
      else { x = { id: d.audit.id, team: V.my, reason: rs }; PRG2_ST.liveNoFacts++; }
      out = prg2RowOut(x, M.win.get(x.team) || [], mode, rc); }
    else if (t) { const r = M.res.get(String(t.id)); if (!r) { PRG2_ST.liveCut++; return L; } out = r.out; }
    if (!out) return L; PRG2_ST.live++;
    const tier = prg2Tier(V.N), used = new Set();
    const why = L.why.map(w => { const k = out.findIndex((o, j) => !used.has(j) && o.phase === w.phase && o.orig === w.text); if (k < 0) return w; used.add(k); return { ...w, text: prg2Show(out[k], tier), prg2: out[k] }; });
    return { ...L, why, prg2: why.map(w => w.text).join('｜') };
  } catch (e) { PRG2_ST.err++; return L; }
}
// ---- 詳細ログ（全試合）の一球の頁（tm_O37_10_alog の alogViewPitch。D5） ----
// o＝残した試合（{ meta, rows }）、r＝その行。返り値は r.reason と同じ順の結果（切っているときは null）
function prg2AlogRow(N, o, r) {
  if (!o || !Array.isArray(o.rows) || !r || !prg2On()) return null;
  try { const M = prg2Game({ key: (o.meta && o.meta.key) || 'alog', rows: o.rows }, prg2Mode()), x = M.res.get(String(r.id)); return x ? x.out : null; } catch (e) { PRG2_ST.err++; return null; }
}
function prg2AlogToggle(P, go, s) {
  if (typeof document === 'undefined' || prg2Off()) return;
  try { const on = prg2Pref() === 'new', b = document.createElement('button'); b.type = 'button'; b.className = 'aiui-ibtn';
    b.textContent = on ? '今までの文（1035 の記録の文）で見る' : '新しい文（理由の生成 2.0）で見る';
    b.onclick = () => { prg2SetPref(on ? '1035' : 'new'); go({ ...s }); }; P.appendChild(b);
    const n = document.createElement('p'); n.className = 'aiui-note'; n.textContent = on ? `理由の文は、記録の理由（規則）と同じ意味の文面から、同じ試合の直前${PRG2_WIN}球に出た文を避けて選んでいます（辞書 ${PRG2_DICT}）。判断・記録は変えていません。` : '1035 の記録の文のまま出しています。';
    P.appendChild(n); } catch (e) { }
}
// ---- 確かめ（auditor。PRG-0：既存の規則の条件を記録で確かめる。ci4Audit と同じ作りなおし） ----
// 返り値：行の id → [{ code, fail:[条件], skip:[条件] }]（理由と同じ順）
function prg2AuditGame(g) {
  const out = new Map(), rulesBy = prg2Index().rules, flags = g.flags || null, G = { flags, learn: flags ? !!flags.duelLearning : true, legacy: g.tuning === 're24-1', lastArm: {}, publicP: {} }, hist = new Map();
  for (const x of g.rows || []) {
    if (!x) continue; const key = [x.c, x.p, x.b, x.side].join('|'); let h = hist.get(key); if (!h) { h = ci4NewH(); hist.set(key, h); }
    if (h.pa !== x.pa) { h.priorCounts = h.count; h.count = {}; h.prior = h.last; if (!G.legacy) h.plan = null; h.prev = h.last = null; h.repeat = 0; h.pa = x.pa; }
    const rs = Array.isArray(x.reason) ? x.reason : [], reqR = rs.filter(r => r.phase !== 'agreement'), first = reqR.length && reqR[0].ca ? reqR[0].ca : null;
    if (rs.length) { const F = ci4Facts(x, h, G, first); out.set(String(x.id), rs.map(r => { const R = rulesBy.get(r.code), c = R ? R.rule[4] : [];
      return { code: r.code, fail: c.filter(k => F[k] === false), skip: c.filter(k => F[k] === undefined), known: !!R }; })); }
    ci4Commit(x, h, G);
  }
  return out;
}
// ---- ヘッドレス・試験の入口（読むだけ。独立した写しを返す） ----
function prg2Games(N, a) {
  const S = N && N.S, rec = S && S.ai1035 && Array.isArray(S.ai1035.recent) ? S.ai1035.recent : [];
  return rec.filter(g => g && Array.isArray(g.rows) && (a.game == null || g.key === a.game));
}
function prg2Reasons(N, a) {
  const A = a || {}, mode = A.mode === 'record' ? 'record' : 'select', tier = ['short', 'standard', 'detail'].includes(A.tier) ? A.tier : prg2Tier(N), lim = Math.max(1, Math.min(5000, num(A.limit) || 600));
  const games = [], pn = id => { const p = N && N.L && N.L.players && N.L.players[id]; return p ? p.n : null; };
  for (const g of prg2Games(N, A)) {
    const M = prg2Game(g, mode), au = A.audit === false ? null : prg2AuditGame(g), rows = [];
    for (const x of g.rows) { if (!x || (A.team != null && x.team !== A.team)) continue; const R = M.res.get(String(x.id)); if (!R || !R.out.length) continue;
      const av = au ? au.get(String(x.id)) : null;
      rows.push({ id: x.id, pa: x.pa, n: x.n, team: x.team, side: x.side, before: x.before, forced: !!x.forced, exception: x.exception || null, req: x.req, ag: x.ag, pitcher: pn(x.p),
        reasons: R.out.map((o, j) => ({ meaningId: o.meaningId, variantId: o.variantId, rule: o.rule || null, phase: o.phase, actor: x.forced ? 'M' : o.actor, text: prg2Show(o, tier), full: o.text, orig: o.orig, ok: o.ok, why: o.why, cand: o.cand, excluded: o.excluded,
          audit: av && av[j] ? { fail: av[j].fail.slice(), skip: av[j].skip.slice(), known: av[j].known } : null })) });
      if (rows.length >= lim) break; }
    games.push({ key: g.key, y: g.y, round: g.round, day: g.day, home: g.home, away: g.away, rowsAll: g.rows.length, n: rows.length, rows });
  }
  return { v: PRG2_V, dict: PRG2_DICT, mode, tier, window: PRG2_WIN, off: prg2Off(), pref: prg2Pref(), games, source: 'S.ai1035.recent（記録が詳しく残った試合の直近3つ。各600球まで）。文は表示のときに記録から作る（セーブしない）' };
}
function prg2Dict(N) {
  const X = prg2Index(), fired = new Set(), firedMeaning = new Set(); let rows = 0;
  for (const g of prg2Games(N, {})) { const M = prg2Game(g, 'select'); for (const R of M.res.values()) { rows++; for (const o of R.out) if (o.ok) { fired.add(o.variantId); firedMeaning.add(o.meaningId); } } }
  return { v: PRG2_V, dict: PRG2_DICT, build: JSON.parse(JSON.stringify(PRG2_BUILD)),
    registered: { existing: X.tpl.size, added: PRG2_NEW_VARIANTS.length, total: X.tpl.size + PRG2_NEW_VARIANTS.length },
    meanings: { existing: X.rules.size, added: PRG2_NEW_MEANINGS.length, total: X.rules.size + PRG2_NEW_MEANINGS.length },
    byFamily: (() => { const o = {}; for (const v of PRG2_NEW_VARIANTS) { const f = String(v.meaningId).split('.')[0]; o[f] = (o[f] || 0) + 1; } return o; })(),
    duplicates: { rejectedAtBuild: JSON.parse(JSON.stringify(PRG2_BUILD.dupRejected)), existingPairs: JSON.parse(JSON.stringify(PRG2_BUILD.existingDupPairs)), note: '既存の文面どうしの重複の組は消さずに登録している（保持の指示）。新しい文面で門に落ちた数とは別' },
    invalid: PRG2_BUILD.invalid,
    firedInSave: { variants: fired.size, meanings: firedMeaning.size, rows, scope: 'このセーブの S.ai1035.recent（直近3試合）で選ばれて差し込みの照らしに通った文面。発火確認済みの数（試験の全シーズン）は判定の台本が数える' },
    stats: { ...PRG2_ST }, memo: PRG2_MEMO.size };
}
// 試験用：記録の形の試合（{ key, rows, flags, tuning }）を直接わたす（ブラウザとヘッドレスで同じ答えか P11）
function prg2GameText(g, mode) { const M = prg2Game(g, mode === 'record' ? 'record' : 'select'), o = []; for (const x of g.rows || []) { const R = x && M.res.get(String(x.id)); if (R) o.push([String(x.id), R.out.map(r => [r.meaningId, r.variantId, r.text, r.ok ? 1 : 0])]); } return o; }
function hlPrg2(N, what, a) {
  try {
    if (what === 'reasons') return JSON.parse(JSON.stringify(prg2Reasons(N, a || {})));
    if (what === 'dict') return JSON.parse(JSON.stringify(prg2Dict(N)));
    return { error: '知らない種類：' + what };
  } catch (e) { return { error: String(e && e.message || e) }; }
}
