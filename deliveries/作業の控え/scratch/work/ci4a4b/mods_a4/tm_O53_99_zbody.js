// =============================================================================================
//  体の記録（BODY 1.0）：疲労・部位ごとの体の状態・体調の詳細を、選手ごとに記録する
//  ・はじめは記録するだけのしくみだった。修正48 から、部位ごとの疲れをシーズン中の故障の判定（節ごとの判定の起こりやすさと部位、試合中のアクシデントの起こりやすさ）に使う
//    （tm_O53_99_zbodyinj.js）。このファイルは、これまでどおりゲームの値を読むだけで、乱数は使わない。試合の結果・起用・能力は変えない。
//  ・保存先は N.bd（セーブにそのまま入る）。古いセーブには無いので、最初の試合・最初の日に作る（古いセーブはそのまま読める）。
//  ・部位（10か所）：肩・ひじ・手首・背中・腰・わき腹・太もも・ハムストリング・ひざ・足首
//    （故障の名前にだけ出る ふくらはぎ・首・手の指 は、故障の記録にだけ使う。負荷の計算はしない）
//  ・部位ごとの負荷は、実際の出場から計算するモデル（チームマネジメントの疲労と同じ考え方。試合IDごとに1回）：
//    野手：先発で最後まで1.0／途中交代0.75／途中出場0.35 × 守備位置ごとの部位の重み
//          ＋ 1打席ごと（手首・わき腹・背中・腰・ひじ）＋ 塁に出た1回ごと（太もも・ハムストリング・足首・ひざ）
//    投手：（登板の準備 先発0.10・救援0.15 ＋ 球数÷100）× 部位の重み（肩1.0・ひじ0.85・背中0.35・わき腹0.35・腰0.3 ほか）
//    二軍の試合も同じ式（二軍の成績の打席・球数の増えた分から）。
//    急性：暦日ごとに回復（時定数 肩・ひじ4日、ほか6日。修正29：2.0日・2.5日から長くした。30歳をこえると1歳ごとに4％ゆっくり＝チームマネジメントの疲労と同じ）
//    慢性（蓄積）：時定数21日
//    部位の値（0〜100）＝急性 ÷ 上限（肩・ひじ3.8、ほか11.5。修正29：2.0・3.0から大きくした）。30未満 良好／30〜54 張り／55〜79 疲労／80以上 強い疲労
//    蓄積の値（0〜100）＝慢性 ÷ 上限（肩・ひじ7、ほか16）
//  ・体調（0〜100）＝ 100 − 0.6×（いちばん高い部位の値）− 0.2×（10部位の平均）− 0.15×（いちばん高い蓄積の値）
//    85以上 万全／70〜84 良好／50〜69 疲れ気味／50未満 要休養。故障中は「故障中」（数字なし）。
//  ・故障は、ゲームが決めた故障の名前から部位を決める（例：ハムストリングの肉離れ→ハムストリング、右肩の炎症→肩）。
//    ゲームが名前を決めていない故障（試合中のアクシデントで記事にならなかったもの・国際大会・史実の離脱など）は
//    「部位の記録なし」とする（部位を作らない）。一時帰国（家庭の事情）は体の故障ではないので、故障の数に入れない。
//  ・調子（打者）は、ゲームの値（S.fm：−1〜1）をそのまま見せる。投手の調子の値はゲームにないので出さない。
//  ・疲労（チームマネジメントの疲労・投手の球数と登板間隔）は、ゲームの台帳（S.tm）の値をそのまま見せる。
// =============================================================================================
const BD_VER = 1;
const BD_PARTS = ['sh', 'el', 'wr', 'bk', 'lb', 'ob', 'th', 'hm', 'kn', 'an'];
const BD_PN = { sh: '肩', el: 'ひじ', wr: '手首', bk: '背中', lb: '腰', ob: 'わき腹', th: '太もも', hm: 'ハムストリング', kn: 'ひざ', an: '足首', cf: 'ふくらはぎ', nk: '首', fg: '手の指', fa: '前腕・上腕', ha: '手', hp: '股関節', rb: '胸・肋骨', sn: 'すね', ft: '足', hd: '頭・顔', ill: '体調不良' }; // 修正29：故障のバリエーションに合わせて、故障だけの部位を足した
const BD_ARM = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0];
const BD_K = Object.freeze({ tauA: 6, tauArm: 4, tauC: 21, capA: 11.5, capArm: 3.8, capC: 16, capCArm: 7, log: 30, logFarm: 10, gl: 15, ev: 600, hist: 5, ret: 14, pend: 3 });
// 守備位置ごとの部位の重み（先発で最後まで出た1試合あたり）。並びは BD_PARTS と同じ
const BD_POSW = {
  C: [0.25, 0.18, 0.15, 0.35, 0.6, 0.15, 0.45, 0.2, 0.75, 0.25],
  '1B': [0.05, 0.05, 0.15, 0.2, 0.25, 0.15, 0.3, 0.25, 0.25, 0.3],
  '2B': [0.1, 0.1, 0.15, 0.25, 0.3, 0.2, 0.35, 0.45, 0.35, 0.45],
  SS: [0.18, 0.15, 0.15, 0.25, 0.3, 0.2, 0.4, 0.5, 0.35, 0.5],
  '3B': [0.18, 0.15, 0.15, 0.3, 0.35, 0.2, 0.4, 0.35, 0.35, 0.35],
  OF: [0.15, 0.1, 0.1, 0.2, 0.2, 0.15, 0.45, 0.55, 0.3, 0.4],
  DH: [0, 0, 0.05, 0.15, 0.15, 0.05, 0.1, 0.1, 0.05, 0.05],
  PH: [0, 0, 0.03, 0.08, 0.08, 0.03, 0.05, 0.05, 0.03, 0.03],
  PR: [0, 0, 0, 0.05, 0.05, 0.03, 0.25, 0.3, 0.1, 0.2],
};
const BD_PAW = [0, 0.01, 0.04, 0.03, 0.02, 0.04, 0, 0, 0, 0];   // 1打席（スイング）
const BD_RUNW = [0, 0, 0, 0, 0, 0, 0.04, 0.05, 0.01, 0.03];     // 塁に出た1回（安打−本塁打＋四球）
const BD_PITW = [1.0, 0.85, 0.2, 0.35, 0.3, 0.35, 0.2, 0.15, 0.15, 0.1]; // 投手：（登板の準備＋球数/100）あたり
const BD_SRC = { pn: '故障（シーズン中）', game: '試合中のアクシデント', intl: '国際大会', hist: '史実の離脱', home: '一時帰国（家庭の事情）', wl: 'ウインターリーグ', me: '故障', pre: '記録を始める前からの故障', unk: 'きっかけの記録なし' };
const BD_PART_RE = [[/インフルエンザ|胃腸炎|発熱|体調不良|虫垂炎|熱中症/, 'ill'], [/頭部|顔面/, 'hd'], [/ハムストリング|太もも裏/, 'hm'], [/太もも/, 'th'], [/ふくらはぎ|アキレス腱/, 'cf'], [/前腕|上腕/, 'fa'], [/肩/, 'sh'], [/ひじ/, 'el'], [/手首/, 'wr'], [/足の甲|かかと|足の指|足の裏/, 'ft'], [/足首/, 'an'], [/指/, 'fg'], [/手の甲|手の骨折/, 'ha'], [/わき腹/, 'ob'], [/肋骨|胸/, 'rb'], [/股関節|内転筋/, 'hp'], [/すね/, 'sn'], [/腰|椎間板/, 'lb'], [/背中|広背筋/, 'bk'], [/ひざ/, 'kn'], [/首/, 'nk']]; // 修正29：新しい故障の名前も部位に分ける（「腰椎」は腰）
function bdPartOf(what) { const s = String(what || ''); if (!s) return null; for (const [re, k] of BD_PART_RE) if (re.test(s)) return k; return null; }
function bdSideOf(what) { const s = String(what || ''); return /右/.test(s) ? '右' : /左/.test(s) ? '左' : ''; }
function bdPosKey(ps) { ps = String(ps || ''); if (ps === 'LF' || ps === 'CF' || ps === 'RF') return 'OF'; return BD_POSW[ps] ? ps : 'PH'; }
function bdLvl(v) { return v >= 80 ? '強い疲労' : v >= 55 ? '疲労' : v >= 30 ? '張り' : '良好'; }
function bdLvlCol(v) { return v >= 80 ? NU.bad : v >= 55 ? '#ff9a6b' : v >= 30 ? NU.gold : NU.good; }
function bdCondLbl(s) { return s == null ? '故障中' : s >= 85 ? '万全' : s >= 70 ? '良好' : s >= 50 ? '疲れ気味' : '要休養'; }
function bdCondCol(s) { return s == null ? NU.bad : s >= 85 ? NU.good : s >= 70 ? '#9be37a' : s >= 50 ? NU.gold : '#ff9a6b'; }
function bdCondI(s) { return s == null ? 4 : s >= 85 ? 0 : s >= 70 ? 1 : s >= 50 ? 2 : 3; }
function bdFormLbl(f) { return f >= 0.6 ? '絶好調' : f >= 0.2 ? '好調' : f > -0.2 ? '普通' : f > -0.6 ? '不調' : '絶不調'; }
// 暦日（チームマネジメントと同じ数え方：年×360＋（月−1）×30＋（日−1））
function bdCal(g, d) { try { const x = dateOf(g, num(d)); return num(x.year) * 360 + (num(x.month) - 1) * 30 + (num(x.dom) - 1); } catch (e) { try { return tmNowDay(CUR_N); } catch (e2) { return 0; } } }
function bdStore(N) {
  if (!N) return null; let B = N.bd;
  if (!isObj(B) || B.v !== BD_VER) { B = N.bd = { v: BD_VER, y: N.S ? num(N.S.y) : null, P: {}, ev: [], hist: {}, old: {}, pend: {}, runs: 0, start: null }; }
  if (!isObj(B.P)) B.P = {}; if (!Array.isArray(B.ev)) B.ev = []; if (!isObj(B.hist)) B.hist = {}; if (!isObj(B.old)) B.old = {}; if (!isObj(B.pend)) B.pend = {}; if (!isObj(B.retd)) B.retd = {};
  return B;
}
function bdRec(B, id) {
  let r = B.P[id];
  if (!r) r = B.P[id] = { t: null, a: new Array(10).fill(0), c: new Array(10).fill(0), s: new Array(10).fill(0), g: 0, g2: 0, pa: 0, np: 0, pa2: 0, np2: 0, gl: [], log: [], inj: null, ret: null, dst: [0, 0, 0, 0, 0], injN: 0, injD: 0 };
  return r;
}
const bdR4 = v => Math.round(v * 10000) / 10000;
// 読むだけ：その日の急性・慢性（記録は書きかえない）
function bdView(rec, p, day) {
  const A = new Array(10).fill(0), C = new Array(10).fill(0); if (!rec) return { A, C };
  const dt = rec.t == null ? 0 : Math.max(0, num(day) - num(rec.t)), ak = typeof tmAgeK === 'function' ? tmAgeK(p) : 1;
  for (let i = 0; i < 10; i++) { A[i] = num(rec.a[i]) * Math.exp(-dt / ((BD_ARM[i] ? BD_K.tauArm : BD_K.tauA) * ak)); C[i] = num(rec.c[i]) * Math.exp(-dt / BD_K.tauC); }
  return { A, C };
}
function bdIdx(V) {
  const ai = V.A.map((v, i) => clamp(Math.round(100 * v / (BD_ARM[i] ? BD_K.capArm : BD_K.capA)), 0, 100));
  const ci = V.C.map((v, i) => clamp(Math.round(100 * v / (BD_ARM[i] ? BD_K.capCArm : BD_K.capC)), 0, 100));
  return { ai, ci };
}
function bdScore(ix, injured) {
  if (injured) return null; const mx = Math.max(...ix.ai), av = ix.ai.reduce((s, v) => s + v, 0) / 10, mc = Math.max(...ix.ci);
  return Math.round(clamp(100 - 0.6 * mx - 0.2 * av - 0.15 * mc, 0, 100));
}
function bdTop(ix) { let k = 0; for (let i = 1; i < 10; i++) if (ix.ai[i] > ix.ai[k]) k = i; return k; }
// 負荷を足す（急性・慢性を、その日まで回復させてから足す）
function bdAdd(N, B, id, p, day, L, gl, farm) {
  const rec = bdRec(B, id), V = bdView(rec, p, day);
  let tot = 0, top = 0;
  for (let i = 0; i < 10; i++) { const l = Math.max(0, num(L[i])); rec.a[i] = bdR4(V.A[i] + l); rec.c[i] = bdR4(V.C[i] + l); rec.s[i] = num(rec.s[i]) + Math.round(l * 100); tot += l; if (l > num(L[top])) top = i; }
  rec.t = rec.t == null ? num(day) : Math.max(num(rec.t), num(day));
  if (farm) rec.g2++; else rec.g++;
  rec.gl.push([num(day), gl[0], gl[1], num(gl[2]), top, Math.round(num(L[top]) * 100), Math.round(tot * 100)]); if (rec.gl.length > BD_K.gl) rec.gl.splice(0, rec.gl.length - BD_K.gl);
  rec.tm = p && p.team ? p.team : (id === 'ME' && N.me ? N.me.team : rec.tm);
  return rec;
}
function bdFieldLoad(base, pos, b) {
  const W = BD_POSW[bdPosKey(pos)], pa = b ? num(b[0]) : 0, run = b ? Math.max(0, num(b[2]) - num(b[4])) + num(b[7]) : 0;
  return W.map((w, i) => base * w + pa * BD_PAW[i] + run * BD_RUNW[i]);
}
function bdPitLoad(np, st) { const u = (st ? 0.1 : 0.15) + Math.max(0, num(np)) / 100; return BD_PITW.map(w => u * w); }
function bdOn() { return !(typeof window !== 'undefined' && window.__BODY_OFF); }
// ---- 試合のあと：一軍の試合（試合IDごとに1回。tmAfterGame の重複よけのあと） ----
function bdAfterGame(N, S, cur, res, G) {
  if (!bdOn() || !N || !S || !cur || !res) return; const B = bdStore(N); bdSeason(N, B);
  const day = num(cur.day), k = cur.kind === 'R' ? 1 : 3;
  for (const tid of [cur.h, cur.a]) {
    const rows = (res.app && res.app[tid]) || [];
    for (const row of rows) { const id = row[0], p = tmP(N, id); if (!p || p.pos === 'P' || row[1] === 'P') continue;
      const b = res.bl && res.bl[id], base = row[2] ? (row[3] ? 1.0 : 0.75) : 0.35;
      const rec = bdAdd(N, B, id, p, day, bdFieldLoad(base, row[1], b), [k, String(row[1] || 'PH'), b ? num(b[0]) : 0], false); rec.pa += b ? num(b[0]) : 0; }
    const pit = (G && G.x && G.x[tid] && G.x[tid].pit) || [];
    for (const q of pit) { const id = q[0], p = tmP(N, id); if (!p) continue; const np = num(q[3]), st = !!q[1];
      const rec = bdAdd(N, B, id, p, day, bdPitLoad(np, st), [k, st ? 'SP' : 'RP', np], false); rec.np += np; }
  }
}
{ const _h = tmAfterGameHooks; tmAfterGameHooks = function (N, S, cur, res, G) { _h.apply(this, arguments); try { bdAfterGame(N, S, cur, res, G); } catch (e) { console.error('[body] game', e); } }; }
// ---- 二軍の試合：二軍の成績の打席・球数の増えた分から（二軍の試合の結果は変えない） ----
function bdFarmSnap(S, ids) { const o = {}; const F = isObj(S && S.farm) ? S.farm : {}; for (const id of ids) { const f = F[id]; o[id] = { b: f && Array.isArray(f.b) ? f.b.slice() : [], p: f && Array.isArray(f.p) ? f.p.slice() : [] }; } return o; }
{ const _fp = fsPlay; fsPlay = function (N, S, a, b, ros, lg, day) {
  let ids = null, s0 = null; try { if (bdOn() && N && S && ros) { ids = []; for (const t of [a, b]) { const R = ros[t]; if (!R) continue; for (const x of [...(R.sel || []), ...(R.p || [])]) { const id = x && x.id ? x.id : x; if (id && !ids.includes(id)) ids.push(id); } } s0 = bdFarmSnap(S, ids); } } catch (e) { ids = null; }
  const r = _fp.apply(this, arguments);
  try { if (r && ids && s0) { const B = bdStore(N); bdSeason(N, B); const s1 = bdFarmSnap(S, ids), dd = bdCal(CUR_G, day), d = (x, y, i) => num(y[i]) - num(x[i]);
    for (const id of ids) { const p = tmP(N, id); if (!p) continue; const o = s0[id], n = s1[id];
      const g = d(o.p, n.p, 0); if (g > 0) { const np = d(o.p, n.p, 17), st = d(o.p, n.p, 1) > 0; const rec = bdAdd(N, B, id, p, dd, bdPitLoad(np, st), [2, st ? 'SP' : 'RP', np], true); rec.np2 = num(rec.np2) + np; continue; }
      const pa = d(o.b, n.b, 1); if (pa > 0 && p.pos !== 'P') { const bl = [pa, 0, d(o.b, n.b, 3), 0, d(o.b, n.b, 4), 0, 0, d(o.b, n.b, 7) + d(o.b, n.b, 12)]; const rec = bdAdd(N, B, id, p, dd, bdFieldLoad(1.0, p.pos, bl), [2, String(p.pos || ''), pa], true); rec.pa2 = num(rec.pa2) + pa; } } } } catch (e) { console.error('[body] farm', e); }
  return r; }; }
// ---- 故障のきっかけと名前（ゲームが決めたもの）を、その日の確認まで預かる ----
function bdPend(N, id, o) { const B = bdStore(N); if (!B) return; B.pend[id] = { ...o, n: num(B.runs) }; }
function bdRosterIds(N) { const out = []; try { for (const t of TEAMS) { const T = N.L.teams[t.id]; if (!T) continue; for (const k of ['bat', 'pit', 'fb', 'fp']) if (Array.isArray(T[k])) for (const id of T[k]) out.push(id); } } catch (e) { } return out; }
function bdInjNow(N, id) { if (id === 'ME') return num(N.me && N.me.inj); const p = N.L && N.L.players[id]; return num(p && p.inj); }
function bdWatch(N, src, fn, self, args) {
  let before = null; try { if (bdOn() && N && N.L) { before = {}; for (const id of bdRosterIds(N)) before[id] = bdInjNow(N, id); } } catch (e) { before = null; }
  const r = fn.apply(self, args);
  try { if (before) for (const id of Object.keys(before)) if (bdInjNow(N, id) > 0 && !(before[id] > 0)) bdPend(N, id, { src }); } catch (e) { }
  return r;
}
// 通常の故障（ペナント中）：ゲームの故障の記録（S.pn.inj）に名前と期間がある
{ const _pr = pnRound; pnRound = function (g, N, S, r, out) {
  const L0 = S && S.pn && Array.isArray(S.pn.inj) ? S.pn.inj : null, last0 = L0 && L0.length ? L0[L0.length - 1] : null;
  let hurt0 = null; try { if (bdOn() && N && N.L) { hurt0 = []; for (const t of TEAMS) { const T = N.L.teams[t.id]; if (T) for (const id of [...(T.bat || []), ...(T.pit || [])]) if (id !== 'ME' && bdInjNow(N, id) > 0) hurt0.push(id); } } } catch (e) { hurt0 = null; }
  const res = _pr.apply(this, arguments);
  try { if (bdOn() && S) { const dd = (() => { try { return tmDayOf(S, 'R', r); } catch (e) { return null; } })();
    if (S.pn && Array.isArray(S.pn.inj)) { const L = S.pn.inj, i0 = last0 ? L.lastIndexOf(last0) : -1; for (let i = i0 + 1; i < L.length; i++) { const e = L[i]; if (e && e.id) bdPend(N, e.id, { src: 'pn', what: e.what || null, r: num(e.d), d: dd }); } }
    // 復帰した日（その節の日付）
    if (hurt0 && dd != null) { const B = bdStore(N); for (const id of hurt0) if (!(bdInjNow(N, id) > 0)) B.retd[id] = dd; } } } catch (e) { }
  return res; }; }
// 修正33（O56k）：故障の残りは節ごとに critRound（節の記事）でも1つ減るので、そこで治ったときも復帰した日を記録する。
// （これまでは pnRound で治ったときだけ記録していたため、短い故障が1日のうちに始まって critRound で治ると、体の記録に故障が残らなかった。BD-04）
if (typeof critRound === 'function') { const _cr = critRound; critRound = function (N, S, r) {
  let hurt0 = null; try { if (bdOn() && N && N.L) { hurt0 = []; for (const t of TEAMS) { const T = N.L.teams[t.id]; if (T) for (const id of [...(T.bat || []), ...(T.pit || []), ...(T.fb || []), ...(T.fp || [])]) if (id !== 'ME' && bdInjNow(N, id) > 0) hurt0.push(id); } } } catch (e) { hurt0 = null; }
  const res = _cr.apply(this, arguments);
  try { if (hurt0 && hurt0.length && S) { const dd = (() => { try { return tmDayOf(S, 'R', r); } catch (e) { return null; } })(); if (dd != null) { const B = bdStore(N); if (B) for (const id of hurt0) if (!(bdInjNow(N, id) > 0) && B.retd[id] == null) B.retd[id] = dd; } } } catch (e) { }
  return res; }; }
// 試合中のアクシデント：記事になったときは、その記事の故障の名前（記事と同じ決め方）
let BD_CRIT = null, BD_MEINJ = null;
function bdCrWhat(S, id, days) { const wk = Math.max(1, Math.round(days * 3 / 7)), tier0 = CR_INJ[wk <= 3 ? 0 : wk <= 8 ? 1 : 2], tier = wk >= 2 ? tier0.filter(x => !/寝違え/.test(x)) : tier0; return tier[(hashStr(id + S.y + days) >>> 0) % tier.length]; }
{ const _ci = crInjury; crInjury = function (N, S, id, days) { const r = _ci.apply(this, arguments); try { if (BD_CRIT && r) BD_CRIT[id] = bdCrWhat(S, id, days); } catch (e) { } return r; }; }
{ const _cg = critGame; critGame = function (N, S, h, a, res, md) {
  let ids = null, before = null; try { if (bdOn() && N && res) { ids = [...Object.keys(res.bl || {}), ...Object.keys(res.pl || {})].filter(id => id !== 'ME'); before = {}; for (const id of ids) before[id] = bdInjNow(N, id); } } catch (e) { ids = null; }
  const W = BD_CRIT = {}; let r;
  try { r = _cg.apply(this, arguments); } finally { BD_CRIT = null; }
  try { if (ids) { const dd = TM_CUR ? TM_CUR.day : null; for (const id of ids) if (bdInjNow(N, id) > 0 && !(before[id] > 0)) bdPend(N, id, { src: 'game', what: W[id] || null, d: dd }); } } catch (e) { }
  return r; }; }
{ const _ia = intlAfter; intlAfter = function (N, S, kind, e) { return bdWatch(N, 'intl', _ia, this, arguments); }; }
{ const _kd = khDaily; khDaily = function (g, N) { return bdWatch(N, 'hist', _kd, this, arguments); }; }
{ const _th = trHomeDaily; trHomeDaily = function (N) { return bdWatch(N, 'home', _th, this, arguments); }; }
{ const _fw = fwlPlayer; fwlPlayer = function (N, p, kind, games, K) { const i0 = num(p && p.inj); const r = _fw.apply(this, arguments); try { if (bdOn() && p && p.id && num(p.inj) > 0 && !(i0 > 0)) bdPend(N, p.id, { src: 'wl' }); } catch (e) { } return r; }; }
// 自分（選手モード）の故障：ゲームのお知らせ（「○○で離脱」）の名前
{ const _mn = meNews; meNews = function (N, g, t) { try { if (BD_MEINJ && typeof t === 'string') { const m = t.match(/^(.+)で離脱$/); if (m) BD_MEINJ.what = m[1]; } } catch (e) { } return _mn.apply(this, arguments); }; }
{ const _ir = injuryRoll; injuryRoll = function (g, N, out) { const i0 = num(N && N.me && N.me.inj), M = BD_MEINJ = {}; let r; try { r = _ir.apply(this, arguments); } finally { BD_MEINJ = null; }
  try { if (bdOn() && N && N.me && num(N.me.inj) > 0 && !(i0 > 0)) bdPend(N, 'ME', { src: 'me', what: M.what || null }); } catch (e) { } return r; }; }
// ---- シーズンの切りかえ：前のシーズンのまとめを残す（5年分） ----
function bdSeason(N, B) {
  const y = N && N.S ? num(N.S.y) : null; if (y == null || B.y === y) return;
  if (B.y != null) {
    const H = { P: {}, inj: B.ev.filter(e => e.k === 'inj').map(e => [e.d, e.id, e.t || null, e.part || null, e.what || null, e.src || null, e.days != null ? e.days : null]) };
    for (const [id, r] of Object.entries(B.P)) { if (!(r.g || r.g2 || r.injN)) continue; H.P[id] = [r.g, r.g2, r.pa, r.np, num(r.pa2), num(r.np2), r.injN, r.injD, ...r.s, ...r.dst, r.tm || null]; }
    B.hist[B.y] = H; const ys = Object.keys(B.hist).map(Number).sort((a, b) => a - b); while (ys.length > BD_K.hist) delete B.hist[ys.shift()];
    for (const [id, r] of Object.entries(B.P)) {
      if (id !== 'ME' && !(N.L && N.L.players[id])) { delete B.P[id]; continue; }
      r.s = new Array(10).fill(0); r.g = 0; r.g2 = 0; r.pa = 0; r.np = 0; r.pa2 = 0; r.np2 = 0; r.gl = []; r.dst = [0, 0, 0, 0, 0]; r.injN = 0; r.injD = 0;
    }
    for (const id of Object.keys(B.old)) if (id !== 'ME' && !(N.L && N.L.players[id])) delete B.old[id];
  }
  B.ev = []; B.y = y;
}
function bdEv(B, e) { B.ev.push(e); if (B.ev.length > BD_K.ev) B.ev.splice(0, B.ev.length - BD_K.ev); }
// ---- 1日の終わり：故障の始まり・復帰と、日ごとの体調の記録 ----
function bdDaily(g, N, d) {
  if (!bdOn() || !N || !N.L || !N.S || !g || !g.state) return; const S = N.S, B = bdStore(N); bdSeason(N, B);
  // ゲームの1日は暦の数日分（試合は2〜3日ぶん）。故障・復帰の日はわかるときはその試合・その節の日。日ごとの記録の日付はゲームの画面の日付（その1日の始まりの日）で、その1日の試合のあとの状態
  const d0 = d != null ? num(d) : num(g.state.day), day0 = bdCal(g, d0), day = Math.max(day0, bdCal(g, d0 + 1) - 1); if (B.start == null) B.start = day0;
  const P = id => tmP(N, id), my = (() => { try { return tmMyTeam(N); } catch (e) { return null; } })();
  const seen = new Set();
  for (const t of TEAMS) { const T = N.L.teams[t.id]; if (!T) continue;
    const one = new Set([...(T.bat || []), ...(T.pit || [])]);
    for (const id of [...(T.bat || []), ...(T.pit || []), ...(T.fb || []), ...(T.fp || [])]) {
      if (seen.has(id)) continue; seen.add(id); const p = P(id); if (!p) continue;
      const inj = bdInjNow(N, id), farm = !one.has(id); let rec = B.P[id];
      if (inj > 0 && !(rec && rec.inj)) { rec = rec || bdRec(B, id); bdInjStart(N, S, B, id, p, t.id, day0, inj, false); }
      else if (!(inj > 0) && !(rec && rec.inj) && B.pend[id] && B.retd[id] != null) { rec = rec || bdRec(B, id); bdInjStart(N, S, B, id, p, t.id, day0, 0, false); bdInjEnd(B, id, rec, t.id, B.retd[id]); } // その日のうちに始まって終わった故障
      else if (inj > 0 && rec && rec.inj && inj > num(rec.inj.rMax)) { rec.inj.rMax = inj; rec.inj.ag = num(rec.inj.ag) + 1; bdEv(B, { k: 'agg', d: day0, id, t: t.id, part: rec.inj.part, what: rec.inj.what }); }
      else if (!(inj > 0) && rec && rec.inj) bdInjEnd(B, id, rec, t.id, B.retd[id] != null ? B.retd[id] : day0);
      if (inj > 0 && rec && rec.inj) rec.inj.r = inj;
      // 日ごとの記録：一軍の選手・故障中の選手は毎日、二軍の選手はその日に試合に出たときだけ
      if (!rec && farm) continue; if (!rec) rec = bdRec(B, id);
      const played = rec.gl.some(e => e[0] >= day0 && e[0] <= day);
      if (farm && !(inj > 0) && !played) continue;
      const lg = rec.log; if (lg.length && lg[lg.length - 1][0] >= day0) continue;
      const ix = bdIdx(bdView(rec, p, day0)), sc = bdScore(ix, inj > 0), top = bdTop(ix); // 選手カードの「いま」（ゲームの画面の日付）と同じ日で計算する
      let fx = -1; try { if (p.pos === 'P') fx = tmPenStat(S, id, day0 + 1).np7; else if (S.tm) fx = tmFatState(S, p, day0).f; } catch (e) { fx = -1; }
      const fl = (inj > 0 ? 1 : 0) | (farm ? 2 : 0) | (played ? 4 : 0) | (rec.ret && day0 <= num(rec.ret.until) ? 8 : 0) | (rec.inj && rec.inj.src === 'home' ? 16 : 0);
      lg.push([day0, sc == null ? -1 : sc, top, ix.ai[top], fx, fl]); const cap = farm ? BD_K.logFarm : BD_K.log; if (lg.length > cap) lg.splice(0, lg.length - cap);
      rec.dst[rec.inj && rec.inj.src === 'home' ? 2 : bdCondI(sc)]++; rec.tm = t.id;
    }
  }
  // ME（選手モードの自分）が名簿の外にいるとき
  try { if (N.me && N.me.p && !seen.has('ME') && N.me.team) { const inj = bdInjNow(N, 'ME'), rec = B.P.ME; if (inj > 0 && !(rec && rec.inj)) { bdRec(B, 'ME'); bdInjStart(N, S, B, 'ME', N.me.p, N.me.team, day0, inj, false); } else if (!(inj > 0) && rec && rec.inj) bdInjEnd(B, 'ME', rec, N.me.team, day0); } } catch (e) { }
  for (const [id, o] of Object.entries(B.pend)) if (num(B.runs) - num(o.n) > BD_K.pend) delete B.pend[id];
  B.retd = {};
  B.runs = num(B.runs) + 1; B.d = day0;
}
function bdInjStart(N, S, B, id, p, tid, day, inj, first) {
  const rec = bdRec(B, id); let o = B.pend[id]; delete B.pend[id];
  if (!o && first) { // 記録を始める前からの故障：ゲームの故障の記録（S.pn.inj）にあれば、その名前
    const L = S && S.pn && Array.isArray(S.pn.inj) ? S.pn.inj : [], e = L.slice().reverse().find(x => x && x.id === id && num(x.y) === num(S.y));
    o = e ? { src: 'pre', what: e.what || null, r: num(e.d) } : { src: 'pre' };
  }
  o = o || { src: 'unk' };
  const body = o.src !== 'home', part = body ? bdPartOf(o.what) : null;
  const d1 = o.d != null && Number.isFinite(num(o.d)) && num(o.d) > 0 ? num(o.d) : day;
  rec.inj = { d: d1, src: o.src, what: o.what || null, part, side: bdSideOf(o.what), r0: num(o.r) || inj, rMax: inj, r: inj, body: body ? 1 : 0, rk: o.rk || null };
  if (body) { rec.injN = num(rec.injN) + 1; const O = B.old[id] || (B.old[id] = { n: 0, p: {}, last: null }); O.n++; if (part) O.p[part] = num(O.p[part]) + 1; O.last = [num(S && S.y), o.what || null, d1]; }
  bdEv(B, { k: 'inj', d: d1, id, t: tid, part, what: o.what || null, src: o.src, r0: rec.inj.r0, body: body ? 1 : 0, rk: o.rk || null });
}
function bdInjEnd(B, id, rec, tid, day) {
  const I = rec.inj, days = Math.max(0, day - num(I.d));
  if (I.body) rec.injD = num(rec.injD) + days;
  rec.ret = { d: day, part: I.part, what: I.what, until: day + BD_K.ret, days };
  bdEv(B, { k: 'ret', d: day, id, t: tid, part: I.part, what: I.what, src: I.src, days, body: I.body });
  const e = B.ev.slice().reverse().find(x => x.k === 'inj' && x.id === id && x.d === I.d); if (e) e.days = days;
  rec.inj = null;
}
// 記録を始める日（新しいゲーム・前の版のセーブ）：その日の試合の前に、もう故障している選手を「記録を始める前からの故障」として預かる
function bdPreScan(g, N, d) {
  if (!bdOn() || !N || !N.L || !N.S || !g || !g.state) return; const B = bdStore(N); if (B.pre) return; bdSeason(N, B); B.pre = 1;
  const S = N.S, day0 = bdCal(g, d != null ? num(d) : num(g.state.day)), seen = new Set();
  for (const t of TEAMS) { const T = N.L.teams[t.id]; if (!T) continue; for (const id of [...(T.bat || []), ...(T.pit || []), ...(T.fb || []), ...(T.fp || [])]) { if (seen.has(id)) continue; seen.add(id); const p = tmP(N, id), inj = bdInjNow(N, id); if (!p || !(inj > 0)) continue; const rec = bdRec(B, id); if (!rec.inj) bdInjStart(N, S, B, id, p, t.id, day0, inj, true); } }
  try { if (N.me && N.me.p && !seen.has('ME') && N.me.team && bdInjNow(N, 'ME') > 0) { const rec = bdRec(B, 'ME'); if (!rec.inj) bdInjStart(N, S, B, 'ME', N.me.p, N.me.team, day0, bdInjNow(N, 'ME'), true); } } catch (e) { }
}
{ const _pd = processDay; processDay = function (g, N, day, out) { try { bdPreScan(g, N, day); } catch (e) { console.error('[body] pre', e); } const r = _pd.apply(this, arguments); try { bdDaily(g, N, day); } catch (e) { console.error('[body] day', e); } return r; }; }
// ---------------------------------------------------------------------------------------------
//  見せる・読む（画面とヘッドレスで同じ中身）
// ---------------------------------------------------------------------------------------------
const BD_KEY_OF = Object.fromEntries(Object.entries(BD_PN).map(([k, v]) => [v, k]));
function bdPartShort(k, p, n) { const b = BD_PN[k]; if (!b) return n || k; if ((k === 'sh' || k === 'el') && p) return `${b}（${p.th === 'L' ? '左' : '右'}腕）`; return k === 'hm' ? '太もも裏' : b; } // 縦長の画面の表：投げる腕は「（右腕）」と短く
function bdPartName(k, p) { const n = BD_PN[k] || k; if ((k === 'sh' || k === 'el') && p) return `${n}（${p.th === 'L' ? '左' : '右'}・投げる腕）`; return n; }
function bdNowDay(N) { try { return tmNowDay(N); } catch (e) { return N && N.bd && N.bd.d != null ? N.bd.d : 0; } }
function bdPlayer(N, id, opt) {
  opt = opt || {}; const B = N && N.bd, p = tmP(N, id); if (!p) return null; const S = N.S, rec = B && B.P ? B.P[id] : null, day = opt.day != null ? opt.day : bdNowDay(N);
  const inj = bdInjNow(N, id) > 0, ix = bdIdx(bdView(rec, p, day)), sc = rec ? bdScore(ix, inj) : (inj ? null : 100), top = bdTop(ix), I = rec && rec.inj, home = !!(I && I.src === 'home');
  const isP = p.pos === 'P', O = B && B.old && B.old[id];
  let fat = null; try { if (S && S.tm) { if (isP) { const z = tmPenStat(S, id, day + 1), e = S.tm.pen && S.tm.pen[id], last = e && e.e && e.e.length ? e.e[e.e.length - 1][0] : null; fat = { kind: 'pitcher', restDays: last != null ? Math.max(0, day - last) : null, lastStartDay: z.lastSt != null ? tmDayLabel(z.lastSt) : null, pitches3d: z.np3, pitches7d: z.np7, pitches14d: z.np14, consecutiveDays: z.streak, apps7d: z.app7 }; }
    else { const st = tmFatState(S, p, day); fat = { kind: 'fielder', fatigue: st.f, threshold: st.thr, over: st.over, label: st.label, chronic: st.chronic, games7d: st.d7 }; } } } catch (e) { fat = null; }
  const fm = !isP && S && isObj(S.fm) && S.fm[id] != null ? num(S.fm[id]) : null;
  const stage = (() => { try { const R = S && S.tm && S.tm.inj && S.tm.inj[id]; return R && R.st !== 'done' ? (TM_INJ_LBL[R.st] || R.st) : null; } catch (e) { return null; } })();
  const parts = BD_PARTS.map((k, i) => ({ key: k, name: bdPartName(k, p), acute: ix.ai[i], chronic: ix.ci[i], label: I && I.part === k ? '故障中' : rec && rec.ret && day <= num(rec.ret.until) && rec.ret.part === k ? `${bdLvl(ix.ai[i])}（復帰直後）` : bdLvl(ix.ai[i]), seasonLoad: rec ? +(num(rec.s[i]) / 100).toFixed(2) : 0, pastInjuries: O && O.p ? num(O.p[k]) : 0 }));
  for (const k of ['cf', 'nk', 'fg', 'fa', 'ha', 'hp', 'rb', 'sn', 'ft', 'hd', 'ill']) if ((I && I.part === k) || (O && O.p && O.p[k])) parts.push({ key: k, name: BD_PN[k], acute: null, chronic: null, label: I && I.part === k ? '故障中' : '－', seasonLoad: null, pastInjuries: O && O.p ? num(O.p[k]) : 0, injuryOnly: true });
  const out = { id, name: p.n || shortName(p), team: p.team || (id === 'ME' && N.me ? N.me.team : null), pos: p.pos, age: num(p.age), throws: p.th, day: tmDayLabel(day), recorded: !!rec,
    condition: { score: home ? null : sc, label: home ? '一時帰国' : bdCondLbl(sc) },
    status: I ? (home ? '一時帰国（体の故障ではない）' : '故障中') : rec && rec.ret && day <= num(rec.ret.until) ? `復帰直後（${tmDayLabel(rec.ret.d)}に復帰）` : '通常',
    topPart: rec ? { key: BD_PARTS[top], name: bdPartName(BD_PARTS[top], p), acute: ix.ai[top], label: bdLvl(ix.ai[top]) } : null,
    fatigue: fat, form: fm == null ? null : { value: +fm.toFixed(2), label: bdFormLbl(fm) },
    injury: I ? { since: tmDayLabel(I.d), what: I.what, part: I.part, partName: I.part ? (I.side ? I.side : '') + (BD_PN[I.part] || I.part) : null, source: BD_SRC[I.src] || I.src, bodyInjury: !!I.body, roundsLeft: num(I.r), daysLeftAsShown: Math.ceil(num(I.r) / 2.3), aggravated: num(I.ag), stage, atInjury: bdRkOut(I.rk) } : null,
    parts,
    season: rec ? { year: B.y, games: rec.g, farmGames: rec.g2, pa: rec.pa, pitches: rec.np, farmPa: num(rec.pa2), farmPitches: num(rec.np2), injuries: num(rec.injN), injuredDays: num(rec.injD) + (I && I.body ? Math.max(0, day - num(I.d)) : 0), daysByCondition: { 万全: rec.dst[0], 良好: rec.dst[1], 疲れ気味: rec.dst[2], 要休養: rec.dst[3], 故障中: rec.dst[4] } } : null,
    pastInjuries: O ? { total: O.n, byPart: Object.fromEntries(Object.entries(O.p || {}).map(([k, v]) => [BD_PN[k] || k, v])), last: O.last ? { year: O.last[0], what: O.last[1], day: tmDayLabel(O.last[2]) } : null } : { total: 0, byPart: {}, last: null } };
  if (opt.full !== false) {
    out.recentDays = rec ? rec.log.slice(-(opt.days || BD_K.log)).reverse().map(e => ({ day: tmDayLabel(e[0]), condition: e[1] < 0 ? null : e[1], conditionLabel: e[5] & 16 ? '一時帰国' : bdCondLbl(e[1] < 0 ? null : e[1]), topPart: bdPartName(BD_PARTS[e[2]], p), topPartKey: BD_PARTS[e[2]], topPartValue: e[3], fatigueOrPitches7d: e[4] < 0 ? null : e[4], injured: !!(e[5] & 1), farm: !!(e[5] & 2), played: !!(e[5] & 4), justReturned: !!(e[5] & 8) })) : [];
    out.recentGames = rec ? rec.gl.slice().reverse().map(e => ({ day: tmDayLabel(e[0]), game: e[1] === 1 ? '一軍・公式戦' : e[1] === 2 ? '二軍' : '一軍・公式戦以外', role: e[2], paOrPitches: e[3], topPart: bdPartName(BD_PARTS[e[4]], p), topPartKey: BD_PARTS[e[4]], topPartLoad: e[5] / 100, totalLoad: e[6] / 100 })) : [];
    out.injuryHistory = bdInjHist(N, id).map(e => ({ year: e.y, day: tmDayLabel(e.d), what: e.what, part: e.part ? BD_PN[e.part] || e.part : null, source: BD_SRC[e.src] || e.src, daysOut: e.days, team: e.t, bodyInjury: e.src !== 'home', atInjury: bdRkOut(e.rk) }));
    out.model = '部位の値は実際の出場から計算した負荷のモデル（修正48 から、シーズン中の故障の起こりやすさ（節ごとの判定・試合中のアクシデント）と、節ごとの判定で故障する部位に使う。試合の結果の計算・起用は変えない）。急性0〜100：30未満 良好／30〜54 張り／55〜79 疲労／80以上 強い疲労。体調＝100−0.6×最大の部位−0.2×10部位の平均−0.15×最大の蓄積';
  }
  return out;
}
// 故障の記録：今季（ev）＋ 前の年（hist）
// 修正48：故障したときの体の状態（故障の判定に使った倍率など）。前の年の記録（B.hist）には残していないので、今季の故障だけ
function bdRkOut(rk) { return rk ? { multiplier: rk.m, judgedBy: rk.g ? '試合中のアクシデント' : '節ごとの故障の判定', injuredPart: rk.part ? BD_PN[rk.part] || rk.part : null, acute: rk.a, chronic: rk.c, mostTiredPart: rk.top ? BD_PN[rk.top] || rk.top : null } : null; }
function bdInjHist(N, id) {
  const B = N && N.bd; if (!B) return []; const out = [];
  for (const y of Object.keys(B.hist || {}).map(Number).sort((a, b) => a - b)) for (const e of (B.hist[y].inj || [])) if (e[1] === id) out.push({ y, d: e[0], t: e[2], part: e[3], what: e[4], src: e[5], days: e[6] });
  for (const e of B.ev || []) if (e.k === 'inj' && e.id === id) out.push({ y: B.y, d: e.d, t: e.t, part: e.part, what: e.what, src: e.src, days: e.days != null ? e.days : null, rk: e.rk || null });
  return out.reverse();
}
// ---- 選手カード：「体調」のページ ----
function bdCardBlocks(N, id) {
  const p = tmP(N, id); if (!p) return [{ t: 'empty', text: '選手がいない' }];
  const X = bdPlayer(N, id, { days: 14 }); if (!X) return [{ t: 'empty', text: '選手がいない' }];
  const bl = [], isP = p.pos === 'P';
  if (!X.recorded) bl.push({ t: 'empty', text: 'まだ体の記録がない（試合に出る・日が進むと記録される）' });
  const fatTile = !X.fatigue ? { lab: '疲労', val: '－', sub: 'シーズン中に記録' } : X.fatigue.kind === 'fielder' ? { lab: '疲労（チームの台帳）', val: `${X.fatigue.fatigue}`, sub: `目安${X.fatigue.threshold}・${X.fatigue.label}・7日で${X.fatigue.games7d}試合`, col: X.fatigue.over >= 8 ? NU.bad : X.fatigue.over >= 0 ? NU.gold : '#ffffff' }
    : { lab: '登板間隔・球数', val: X.fatigue.restDays == null ? '登板なし' : `中${Math.max(0, X.fatigue.restDays - 1)}日`, sub: `3日${X.fatigue.pitches3d}球・7日${X.fatigue.pitches7d}球・連投${X.fatigue.consecutiveDays}` };
  bl.push({ t: 'sec', title: '体調', sub: X.day + '現在' });
  bl.push({ t: 'tiles', cols: 2, h: 74, vsize: 18, items: [
    { lab: '体調', val: X.condition.score == null ? X.condition.label : `${X.condition.score}`, col: bdCondCol(X.condition.score), sub: X.condition.score == null ? X.status : `${X.condition.label}・${X.status}` }, // 修正28：数字の字体に漢字と全角の空白をまぜない（数字だけ大きく、状態は下の行）
    fatTile,
    { lab: '調子', val: X.form ? X.form.label : '－', sub: X.form ? `ゲームの値 ${X.form.value >= 0 ? '+' : ''}${X.form.value.toFixed(2)}` : (isP ? '投手の調子の値はゲームにない' : 'まだ値がない') },
    { lab: '負担の大きい部位', val: /* 修正33：縦長の画面で見出しが「いちばん負担の大き…」と切れていた（ご報告の写真）ので短く */ X.topPart ? BD_PN[X.topPart.key] : '－', col: X.topPart ? bdLvlCol(X.topPart.acute) : '#ffffff', sub: X.topPart ? `急性${X.topPart.acute}・${X.topPart.label}` : '' },
  ] });
  if (X.injury) bl.push({ t: 'kv', items: [['故障', X.injury.what || '名前の記録なし', X.injury.source, NU.bad], ['部位', X.injury.partName || '部位の記録なし'], ['離脱した日', X.injury.since, X.injury.aggravated ? `悪化 ${X.injury.aggravated}回` : ''], ['残り（ゲームの表示と同じ換算）', `約${X.injury.daysLeftAsShown}日`, X.injury.stage ? `復帰の段階：${X.injury.stage}` : '']] });
  bl.push({ t: 'sec', title: '部位ごとの状態', sub: '急性の負荷（0〜100）' });
  bl.push({ t: 'bars', lw: 118, vw: 112, max: 100, items: X.parts.filter(q => !q.injuryOnly).map(q => ({ lab: BD_PN[q.key], v: q.acute, txt: `${q.acute} ${q.label}`, col: q.label === '故障中' ? NU.bad : bdLvlCol(q.acute), txtCol: q.label === '故障中' ? NU.bad : NU.t1 })) });
  bl.push({ t: 'table', cols: [2.2, 0.9, 1.2, 0.9], head: ['部位', '蓄積', '今季の負荷', '故障歴'], align: ['l', 'r', 'r', 'r'], rh: 32, rows: X.parts.map(q => ({ c: [{ s: bdPartShort(q.key, p, q.name), col: q.label === '故障中' ? NU.bad : '#ffffff' }, q.chronic == null ? '－' : String(q.chronic), q.seasonLoad == null ? '－' : q.seasonLoad.toFixed(1), q.pastInjuries ? `${q.pastInjuries}回` : '－'] })) }); // 修正28：縦長の画面で部位の名前が途中で改行しないように、短い名前にして列を4つにした（状態は上の棒グラフに出ている。故障中の部位は名前を赤）
  if (X.season) bl.push({ t: 'tiles', cols: 3, h: 66, vsize: 16, items: [
    { lab: '今季の出場', val: `${X.season.games}試合`, sub: X.season.farmGames ? `二軍${X.season.farmGames}試合` : '' }, { lab: isP ? '今季の球数' : '今季の打席', val: isP ? `${X.season.pitches}球` : `${X.season.pa}打席` }, { lab: '今季の故障', val: `${X.season.injuries}回`, sub: X.season.injuredDays ? `離脱${X.season.injuredDays}日` : '' },
    ...Object.entries(X.season.daysByCondition).map(([k, v]) => ({ lab: `${k}の日`, val: `${v}日`, col: k === '故障中' && v ? NU.bad : '#ffffff' })).slice(0, 6) ] });
  bl.push({ t: 'sec', title: '最近の体調', sub: 'ゲームの1日ごと（新しい順・14回）' });
  bl.push({ t: 'table', cols: [0.8, 1.3, 1.9, 1.1, 1.3], head: ['日付', '体調', '主な負担', isP ? '7日の球数' : '疲労', 'その日'], align: ['l', 'l', 'l', 'r', 'l'], rh: 30, empty: 'まだ記録がない',
    rows: X.recentDays.map(e => ({ c: [e.day, { s: e.condition == null ? e.conditionLabel : `${e.condition} ${e.conditionLabel}`, col: bdCondCol(e.condition) }, `${bdPartShort(e.topPartKey)} ${e.topPartValue}`, e.fatigueOrPitches7d == null ? '－' : String(e.fatigueOrPitches7d), [e.injured && e.justReturned ? '復帰した日' : e.injured ? '故障中' : '', !e.injured && e.justReturned ? '復帰直後' : '', e.played ? (e.farm ? '二軍で出場' : '出場') : '', !e.injured && e.farm && !e.played ? '二軍' : ''].filter(Boolean).join('・') || '－'] })) });
  bl.push({ t: 'sec', title: '最近の出場と部位の負荷', sub: '試合ごと（新しい順）' });
  bl.push({ t: 'table', cols: [0.8, 1.2, 0.8, 0.9, 1.9, 0.8], head: ['日付', '試合', '守備', isP ? '球数' : '打席', '主な負荷', '合計'], align: ['l', 'l', 'l', 'r', 'l', 'r'], rh: 30, empty: 'まだ記録がない',
    rows: X.recentGames.map(e => ({ c: [e.day, e.game.replace('一軍・', ''), ({ SP: '先発', RP: '救援', C: '捕', '1B': '一', '2B': '二', '3B': '三', SS: '遊', OF: '外', LF: '左', CF: '中', RF: '右', DH: '指', PH: '代打', PR: '代走' })[e.role] || e.role, String(e.paOrPitches), `${bdPartShort(e.topPartKey)} ${e.topPartLoad.toFixed(2)}`, e.totalLoad.toFixed(2)] })) });
  bl.push({ t: 'sec', title: '故障の記録', sub: X.pastInjuries.total ? `記録した故障 ${X.pastInjuries.total}回` : '' });
  bl.push({ t: 'table', cols: [0.5, 4.2, 0.6], head: ['日付', '故障', '離脱'], align: ['l', 'l', 'r'], rh: 30, empty: '記録した故障はない', // 修正28：故障の名前（ゲームの名前は長いものがある）を広い列にして、部位・年・きっかけは下の行（途中で改行しない）
    rows: X.injuryHistory.slice(0, 12).map(e => ({ c: [e.day, e.what || '名前の記録なし', e.daysOut == null ? '離脱中' : `${e.daysOut}日`], sub: `部位：${bdPartShort(BD_KEY_OF[e.part], null, e.part || '記録なし')}・${e.year}年・${e.source}${e.atInjury && e.atInjury.multiplier != null ? `・故障の判定の倍率 ×${e.atInjury.multiplier.toFixed(2)}${e.atInjury.mostTiredPart ? `（いちばん疲れていた部位：${e.atInjury.mostTiredPart}）` : ''}` : ''}`, dim: !e.bodyInjury })) });
  bl.push({ t: 'note', text: '部位の値は、実際の出場（守備位置・打席・出塁・球数）から計算した負荷のモデル。部位の疲れが強いほど、シーズン中に故障しやすく、疲れている部位を故障しやすい（節ごとの判定。試合中のアクシデントの部位は前と同じ決め方）（修正48）。試合の結果の計算・起用は変えない。急性：30未満 良好／30〜54 張り／55〜79 疲労／80以上 強い疲労（暦日ごとに回復：肩・ひじ4日、ほか6日、30歳から少しずつ遅く）。蓄積は21日の積み重ね。体調＝100−0.6×最大の部位−0.2×10部位の平均−0.15×最大の蓄積。故障の部位は、ゲームが決めた故障の名前から（名前のない故障は「記録なし」）。表の「太もも裏」はハムストリング。日付はゲームの画面の日付。ゲームの1日で暦の2〜3日ぶんの試合を進めるので、試合の日付は画面の日付より1〜2日先のことがある。' });
  return bl;
}
// ---- 横長の選手カード（パソコンの画面）：「体調」のページ。中は4つ（↑↓・タップで切りかえ） ----
const BD_SUBS = ['体調・部位', '最近の体調', '出場の負荷', '故障の記録'];
const BD_RS = { SP: '先発', RP: '救援', C: '捕', '1B': '一', '2B': '二', '3B': '三', SS: '遊', OF: '外', LF: '左', CF: '中', RF: '右', DH: '指', PH: '代打', PR: '代走' };
// 横長の選手カードのページのボタン：同じ幅で名前が入るときは元の uSeg のまま。入らないとき（8ページ）は、名前の長さに合わせた幅にして、名前が切れないようにする
function bdSeg(c, x, y, w, h, labels, active, dis, push, col) {
  const n = labels.length, gap = 3, av = w - gap * (n - 1), eq = av / n, need = labels.map(l => tw(c, String(l), 11, true) + 10);
  if (need.every(v => v <= eq)) return uSeg(c, x, y, w, h, labels, active, dis, push, col);
  col = col || NU.acc; const ink = uInk(col), tot = need.reduce((s, v) => s + v, 0), extra = (av - tot) / n, k = tot > av ? av / tot : 1;
  let sx = x;
  labels.forEach((l, i) => {
    const sw = k < 1 ? need[i] * k : need[i] + extra, on = i === active, off = !!(dis && dis[i]);
    slant(c, sx, y, sw, h, 4, on ? lgrad(c, sx, 0, sx + sw, 0, [[0, col], [1, shade(col, -0.2)]]) : 'rgba(255,255,255,0.06)');
    tx(c, fit(c, l, sw - 8, 11, on), sx + sw / 2, y + Math.floor((h - 11) / 2), { size: 11, bold: on, color: on ? ink : off ? NU.t3 : NU.t2, align: 'center' });
    if (push && !off) push({ x: Math.round(sx), y, w: Math.round(sw), h }, i);
    sx += sw + gap;
  });
}
function cardBody(sc, c, N, p, x, y, w, h, acc) {
  const m = sc && sc.modal, id = p.id === 'ME' || (N.me && p === N.me.p) ? 'ME' : p.id, ys = clamp(Math.floor(num(m && m.ys)), 0, 3); if (m) { m.ys = ys; m._ymax = 3; }
  uSeg(c, x, y, w, 16, BD_SUBS, ys, null, (r, i) => { if (m) (m.rects = m.rects || []).push({ ...r, pg: 7, ys: i }); }, acc);
  const X = bdPlayer(N, id, { days: 12 }); if (!X) return true;
  const isP = p.pos === 'P', t0 = y + 24, lh = 15, wt = '#dfe6f6', sub = '#c8d2ea';
  const head = (s, yy, r) => { fr(c, x, yy + 1, 3, 11, acc); tx(c, s, x + 7, yy, { size: 11, bold: true, color: acc }); if (r) tx(c, fit(c, r, 170, 10), x + w, yy + 1, { size: 10, color: NU.t3, align: 'right' }); };
  const cols = (yy, defs, vals, o) => { let cx = x; defs.forEach(([wd, al], i) => { const v = vals[i], s = v && typeof v === 'object' ? v.s : String(v == null ? '' : v), col = v && typeof v === 'object' && v.col ? v.col : (o && o.head ? NU.t3 : wt); tx(c, fit(c, s, wd - 4, o && o.head ? 10 : 11, !!(o && o.bold)), al === 'r' ? cx + wd - 2 : cx, yy, { size: o && o.head ? 10 : 11, color: col, align: al === 'r' ? 'right' : 'left', bold: !!(o && o.bold) }); cx += wd; }); };
  if (ys === 0) {
    head('体調', t0, `${X.day}現在　${X.status}`);
    const sc0 = X.condition.score;
    tx(c, sc0 == null ? X.condition.label : String(sc0), x, t0 + 16, { size: 20, bold: true, color: bdCondCol(sc0), num: true });
    if (sc0 != null) tx(c, X.condition.label, x + 34, t0 + 22, { size: 12, bold: true, color: bdCondCol(sc0) });
    const F = X.fatigue, fl = !F ? '疲労：シーズン中に記録' : F.kind === 'fielder' ? `疲労 ${F.fatigue}（目安${F.fatigue != null ? F.threshold : ''}・${F.label}）・7日で${F.games7d}試合` : `${F.restDays == null ? '登板なし' : `前の登板から${F.restDays}日`}・3日${F.pitches3d}球・7日${F.pitches7d}球・連投${F.consecutiveDays}`;
    tx(c, fit(c, fl, w - 104, 11), x + 104, t0 + 17, { size: 11, color: sub });
    const f2 = X.injury ? `故障：${X.injury.what || '名前の記録なし'}（${X.injury.partName || '部位の記録なし'}）・残り約${X.injury.daysLeftAsShown}日` : `調子：${X.form ? `${X.form.label}（${X.form.value >= 0 ? '+' : ''}${X.form.value.toFixed(2)}）` : isP ? '投手の調子の値はゲームにない' : '－'}`;
    tx(c, fit(c, f2, w - 104, 11), x + 104, t0 + 32, { size: 11, color: X.injury ? NU.bad : sub });
    fr(c, x, t0 + 50, w, 1, 'rgba(255,255,255,0.1)');
    head('部位ごとの状態', t0 + 55, '急性の負荷 0〜100（蓄積）');
    const P10 = X.parts.filter(q => !q.injuryOnly), cw = 176, rh = 20;
    P10.forEach((q, i) => { const cx = x + (i % 2) * cw, cy = t0 + 73 + Math.floor(i / 2) * rh, inj = q.label === '故障中', col = inj ? NU.bad : bdLvlCol(q.acute);
      tx(c, fit(c, BD_PN[q.key], 62, 11), cx, cy + 1, { size: 11, color: wt });
      tx(c, inj ? '故障' : String(q.acute), cx + 80, cy - 1, { size: 13, bold: true, color: col, align: 'right', num: true });
      uBar(c, cx + 86, cy + 5, 52, 5, inj ? 1 : q.acute / 100, col);
      tx(c, `(${q.chronic})`, cx + 168, cy + 1, { size: 10, color: NU.t3, align: 'right' }); });
    const yb = t0 + 73 + 5 * rh + 2; fr(c, x, yb, w, 1, 'rgba(255,255,255,0.1)');
    const s = X.season, ln1 = s ? `今季：${s.games}試合${s.farmGames ? `（二軍${s.farmGames}）` : ''}・${isP ? `${s.pitches}球` : `${s.pa}打席`}・故障${s.injuries}回${s.injuredDays ? `（離脱${s.injuredDays}日）` : ''}` : '今季：まだ記録がない';
    const D = s ? s.daysByCondition : null, ln2 = D ? `体調の日数：万全${D.万全}・良好${D.良好}・疲れ気味${D.疲れ気味}・要休養${D.要休養}・故障中${D.故障中}` : '';
    tx(c, fit(c, ln1, w, 11), x, yb + 5, { size: 11, color: wt }); if (ln2) tx(c, fit(c, ln2, w, 11), x, yb + 20, { size: 11, color: sub });
  } else if (ys === 1) {
    head('最近の体調', t0, 'ゲームの1日ごと・新しい順');
    const D = [[44, 'l'], [86, 'l'], [110, 'l'], [44, 'r'], [68, 'l']];
    cols(t0 + 17, D, ['日付', '体調', '負担の大きい部位', isP ? '7日の球数' : '疲労', '　その日'], { head: 1 });
    X.recentDays.slice(0, 12).forEach((e, i) => cols(t0 + 31 + i * lh, D, [e.day, { s: e.condition == null ? e.conditionLabel : `${e.condition} ${e.conditionLabel}`, col: bdCondCol(e.condition) }, { s: `${bdPartShort(e.topPartKey)} ${e.topPartValue}`, col: bdLvlCol(e.topPartValue) }, e.fatigueOrPitches7d == null ? '－' : e.fatigueOrPitches7d, '　' + ([e.injured ? '故障中' : '', e.justReturned ? '復帰直後' : '', e.played ? (e.farm ? '二軍で出場' : '出場') : ''].filter(Boolean).join('・') || '－')]));
    if (!X.recentDays.length) tx(c, 'まだ記録がない', x, t0 + 34, { size: 11, color: NU.t3 });
  } else if (ys === 2) {
    head('最近の出場と部位の負荷', t0, '試合ごと・新しい順');
    const D = [[44, 'l'], [48, 'l'], [40, 'l'], [40, 'r'], [130, 'l'], [50, 'r']];
    cols(t0 + 17, D, ['日付', '試合', '守備', isP ? '球数' : '打席', '　負荷が大きい部位', '合計'], { head: 1 });
    X.recentGames.slice(0, 12).forEach((e, i) => cols(t0 + 31 + i * lh, D, [e.day, e.game === '二軍' ? '二軍' : e.game === '一軍・公式戦' ? '一軍' : '一軍他', BD_RS[e.role] || e.role, e.paOrPitches, `　${BD_PN[e.topPartKey]} ${e.topPartLoad.toFixed(2)}`, e.totalLoad.toFixed(2)]));
    if (!X.recentGames.length) tx(c, 'まだ記録がない', x, t0 + 34, { size: 11, color: NU.t3 });
  } else {
    const O = X.pastInjuries, bp = Object.entries(O.byPart || {}).map(([k, v]) => `${k}${v}`).join('・');
    head('故障の記録', t0, O.total ? `記録した故障 ${O.total}回${bp ? `（${bp}）` : ''}` : '');
    const D = [[62, 'l'], [118, 'l'], [56, 'l'], [80, 'l'], [36, 'r']];
    cols(t0 + 17, D, ['日付', '故障', '部位', 'きっかけ', '離脱'], { head: 1 });
    X.injuryHistory.slice(0, 12).forEach((e, i) => cols(t0 + 31 + i * lh, D, [`${e.year}/${e.day}`, e.what || '名前の記録なし', e.part || '記録なし', e.source, e.daysOut == null ? '離脱中' : `${e.daysOut}日`].map(v => e.bodyInjury ? v : { s: String(v), col: NU.t3 })));
    if (!X.injuryHistory.length) tx(c, '記録した故障はない', x, t0 + 34, { size: 11, color: NU.t3 });
  }
  tx(c, `↑↓ ${ys + 1}/4`, x + w, y + h - 6, { size: 10, color: NU.t3, align: 'right' });
  return true;
}
CARD_PAGES.push('体調');
PT_PG.push('体調');
{ const _pcp = ptCardPage; ptCardPage = function (c, sc, N, p, pg, x, y, w) {
  if (pg === PT_PG.indexOf('体調') && p) { try { return rbDraw(c, sc, null, bdCardBlocks(N, p.id === 'ME' || (N.me && p === N.me.p) ? 'ME' : p.id), x, y, w); } catch (e) { console.error('[body] card', e); return 0; } }
  return _pcp.apply(this, arguments); }; }
// ---- コンディション管理センター：「体調・部位」のタブ（一軍の選手） ----
function bdTeamRows(N, tid, opt) {
  opt = opt || {}; const T = N.L.teams[tid]; if (!T) return []; const ids = opt.farm ? [...(T.bat || []), ...(T.pit || []), ...(T.fb || []), ...(T.fp || [])] : [...(T.bat || []), ...(T.pit || [])];
  return ids.map(id => bdPlayer(N, id, { full: false })).filter(Boolean);
}
{ const _tc = tmPageCondition; tmPageCondition = function (N) {
  const r = _tc.apply(this, arguments);
  try { const tid = tmMyTeam(N), rows = bdTeamRows(N, tid).sort((a, b) => (a.condition.score == null ? -1 : a.condition.score) - (b.condition.score == null ? -1 : b.condition.score));
    const B = N.bd, ev = B && Array.isArray(B.ev) ? B.ev.filter(e => e.k === 'inj' && e.t === tid).slice().reverse().slice(0, 20) : [];
    const PS = { P: '投', C: '捕', '1B': '一', '2B': '二', '3B': '三', SS: '遊', OF: '外', DH: '指' };
    if (r && Array.isArray(r.tabs)) r.tabs.push({ label: '体調・部位', blocks: [
      { t: 'note', text: '体調（0〜100）と、部位ごとの負荷（実際の出場から計算するモデル。シーズン中の故障の起こりやすさと故障する部位に使う）。選手カードの「体調」のページに、部位ごとの状態・日ごとの体調・試合ごとの負荷・故障の記録がある。' },
      { t: 'table', cols: [1.5, 0.45, 1.25, 1.2, 1.7, 0.7, 0.7], head: ['選手', '守', '体調', '状態', '負担の大きい部位', '蓄積', '故障歴'], align: ['l', 'l', 'l', 'l', 'l', 'r', 'r'], rh: 32, empty: 'まだ記録がない',
        rows: rows.map(x => { const mc = Math.max(0, ...x.parts.filter(q => q.chronic != null).map(q => q.chronic)); return { c: [x.name, PS[x.pos] || x.pos, { s: x.condition.score == null ? x.condition.label : `${x.condition.score} ${x.condition.label}`, col: bdCondCol(x.condition.score) }, { s: x.injury ? (x.injury.partName ? `${x.injury.partName}の故障` : '故障中') : x.status === '通常' ? '－' : '復帰直後', col: x.injury ? NU.bad : NU.t1 }, x.topPart ? { s: `${BD_PN[x.topPart.key]} ${x.topPart.acute} ${x.topPart.label}`, col: bdLvlCol(x.topPart.acute) } : '－', String(mc), x.pastInjuries.total ? `${x.pastInjuries.total}回` : '－'] }; }) },
      { t: 'sec', title: '今季の故障の記録', sub: '新しい順' },
      { t: 'table', cols: [0.8, 1.4, 2, 1.2, 1.6, 0.8], head: ['日付', '選手', '故障', '部位', 'きっかけ', '離脱'], align: ['l', 'l', 'l', 'l', 'l', 'r'], rh: 30, empty: '今季の故障はまだない',
        rows: ev.map(e => { const p = tmP(N, e.id); return { c: [tmDayLabel(e.d), p ? (p.n ? shortName(p) : e.id) : e.id, e.what || '名前の記録なし', e.part ? BD_PN[e.part] : '記録なし', BD_SRC[e.src] || e.src, e.days == null ? '離脱中' : `${e.days}日`], dim: !e.body }; }) },
    ] });
  } catch (e) { console.error('[body] condition page', e); }
  return r; }; }
// ---- ヘッドレス：getBody（読むだけ） ----
function hlBody(N, F) {
  F = F || {}; const B = N && N.bd;
  const meta = { recordedSince: B && B.start != null ? tmDayLabel(B.start) : null, season: B ? B.y : null, days: B ? num(B.runs) : 0, model: '部位の値は実際の出場から計算した負荷のモデル（修正48 から、シーズン中の故障の起こりやすさ（節ごとの判定・試合中のアクシデント）と、節ごとの判定で故障する部位に使う。試合の結果の計算・起用は変えない）' };
  if (F.id || F.playerId) { const id = F.id || F.playerId, X = bdPlayer(N, id, { days: F.days ? num(F.days) : BD_K.log }); if (!X) return { ok: false, code: 'NO_PLAYER', error: `選手 ${id} がいない` }; return { ok: true, ...meta, player: X }; }
  const tid = F.team || tmMyTeam(N); if (tid !== 'all' && !N.L.teams[tid]) return { ok: false, code: 'BAD_TEAM', error: `球団 ${tid} がない` };
  const tids = tid === 'all' ? TEAMS.map(t => t.id) : [tid], out = {};
  for (const t of tids) out[t] = bdTeamRows(N, t, { farm: !!F.farm }).map(x => ({ id: x.id, name: x.name, pos: x.pos, age: x.age, condition: x.condition, status: x.status, topPart: x.topPart, injury: x.injury, form: x.form, fatigue: x.fatigue, chronicMax: Math.max(0, ...x.parts.filter(q => q.chronic != null).map(q => q.chronic)), pastInjuries: x.pastInjuries.total, season: x.season }));
  const ev = B && Array.isArray(B.ev) ? B.ev.filter(e => e.k === 'inj' && (tid === 'all' || e.t === tid)).map(e => ({ day: tmDayLabel(e.d), id: e.id, name: (tmP(N, e.id) || {}).n || null, team: e.t, what: e.what, part: e.part ? BD_PN[e.part] || e.part : null, source: BD_SRC[e.src] || e.src, daysOut: e.days != null ? e.days : null, bodyInjury: !!e.body, atInjury: bdRkOut(e.rk) })) : [];
  return { ok: true, ...meta, team: tid, players: tid === 'all' ? out : out[tid], injuries: ev };
}
