/* ==== CI4 PRG2（理由の生成 2.0）PRG-0 — tm_O53_99_zzci4r.js ==== */
// =============================================================================================
//  配球の理由の文の作りなおし（PITCH REASON GENERATION 2.0）の仕組み。PRG-0：辞書は既存の 1035 FINAL の 415 規則・1,035 文面だけ。
//  計画：deliveries/CI4/PRG2/CI4_PRG2_PLAN.md（§2・§3・§10 の D1〜D7。実装の前に書いた）。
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
const PRG2_V = 'prg2-0.1';  // 0.1（O57zh2a）：メモが試合の記録の行を強く持たない（WeakRef）。0（O57zh2）は直近3試合から落ちた試合の記録までメモが離さず、メモリが基準 8 MB にほぼ届いた（試しの回 7.99 MB）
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
const PRG2_ST = { rows: 0, reasons: 0, changed: 0, kept: 0, fbSlots: 0, fbDict: 0, allExcluded: 0, live: 0, liveNoRef: 0, liveCut: 0, err: 0 };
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
// 1つの理由の文を作る。hist＝直前8行に出た文の集まり（Set）。返り値は記録を書きかえない新しい物
function prg2Reason(r, rowId, hist, mode) {
  const X = prg2Index(), code = r && r.code, phase = r && r.phase === 'agreement' ? 'agreement' : 'request', orig = r && typeof r.text === 'string' ? r.text : '';
  const base = { meaningId: 'R.' + code, variantId: r ? r.template : null, phase, actor: phase === 'agreement' ? 'P' : 'C', text: orig, orig, ok: false, why: null, cand: 0, excluded: false };
  const R = X.rules.get(code), T = r ? X.tpl.get(r.template) : null;
  if (!R || !T || T.rule !== R.rule) { PRG2_ST.fbDict++; return { ...base, why: 'dict' }; }
  const lab = prg2Capture(T, orig);
  if (!lab || prg2Fill(T.text, lab) !== orig) { PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }
  const cands = [];
  for (const tp of R.rule[6]) { const V = X.tpl.get(tp[0]); if (!V.slots.every(k => lab[k] != null)) continue; const t = prg2Fill(V.text, lab); if (t == null) continue;
    cands.push({ id: V.id, t, h: prg2Fnv(rowId + '|' + phase + '|' + base.meaningId + '|' + V.id + '|' + PRG2_DICT) }); }
  if (!cands.length) { PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }
  let pick = null, excluded = false;
  if (mode === 'record') pick = cands.find(x => x.id === T.id) || null;
  else { cands.sort((a, b) => a.h - b.h || (a.id < b.id ? -1 : 1)); pick = cands.find(x => !hist.has(x.t)) || null; if (!pick) { pick = cands[0]; excluded = true; PRG2_ST.allExcluded++; } }
  if (!pick) { PRG2_ST.fbSlots++; return { ...base, why: 'slots' }; }
  if (pick.t !== orig) PRG2_ST.changed++; else PRG2_ST.kept++;
  return { ...base, variantId: pick.id, text: pick.t === orig ? orig : pick.t, ok: true, cand: cands.length, excluded };  // 同じ文は記録の文字をそのまま持つ（メモの大きさ）
}
// 1つの行（記録の行か、投げる前の写し）の文。win＝その球団の直前の行の文の集まりの並び
function prg2RowOut(x, win, mode) {
  const hist = new Set(); for (const s of win) for (const t of s) hist.add(t);
  const rs = Array.isArray(x.reason) ? x.reason : [], out = [];
  for (const r of rs) { PRG2_ST.reasons++; out.push(prg2Reason(r, String(x.id), hist, mode)); }
  return out;
}
// 試合の行を順に作る（メモ）。g＝{ key, rows }。rows は記録の順（両球団）
function prg2Game(g, mode) {
  const key = String(g.key) + '|' + mode + '|' + PRG2_DICT; let M = PRG2_MEMO.get(key);
  if (!M || prg2RowsOf(M) !== g.rows || M.n > g.rows.length) { M = { key, rows: PRG2_WEAK ? null : g.rows, ref: PRG2_WEAK ? new WeakRef(g.rows) : null, n: 0, res: new Map(), win: new Map() }; if (PRG2_MEMO.size >= PRG2_MEMO_MAX) PRG2_MEMO.delete(PRG2_MEMO.keys().next().value); PRG2_MEMO.set(key, M); }
  for (; M.n < g.rows.length; M.n++) {
    const x = g.rows[M.n]; if (!x) continue; PRG2_ST.rows++;
    const w = M.win.get(x.team) || []; const out = prg2RowOut(x, w, mode);
    M.res.set(String(x.id), { id: x.id, team: x.team, i: M.n, out });
    w.push(out.map(o => o.text)); if (w.length > PRG2_WIN) w.shift(); M.win.set(x.team, w);
  }
  return M;
}
// 表示の長さ（D6）：短文＝最初の文、標準・詳細＝全文
function prg2Tier(N) { const t = N && N.ai1035Text; return t === 'short' || t === 'detail' ? t : 'standard'; }
function prg2Show(o, tier) {
  if (tier === 'short') { const i = o.text.indexOf('。'); return i >= 0 ? o.text.slice(0, i + 1) : o.text; }
  if (tier === 'detail') return o.text + `〔${o.meaningId}／${o.variantId}／${PRG2_DICT}〕` + (o.text !== o.orig ? `　記録の文：${o.orig}` : '') + (o.ok ? '' : '　（記録の文のまま）');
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
    if (d && d.audit) { const x = { id: d.audit.id, team: V.my, reason: [...(d.audit.reason || []), ...(d.audit.agreement || [])] };
      if (fin.records.length >= 600) { PRG2_ST.liveCut++; return L; }
      out = prg2RowOut(x, M.win.get(x.team) || [], mode); }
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
        reasons: R.out.map((o, j) => ({ meaningId: o.meaningId, variantId: o.variantId, phase: o.phase, actor: x.forced ? 'M' : o.actor, text: prg2Show(o, tier), full: o.text, orig: o.orig, ok: o.ok, why: o.why, cand: o.cand, excluded: o.excluded,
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
