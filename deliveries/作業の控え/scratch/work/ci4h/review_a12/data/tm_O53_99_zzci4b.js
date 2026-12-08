// ===== CI4 本体 第A段：CI4 のモード（legacy・shadow）と CIShadow v0（試合を変えない、新しい捕手の評価） =====
// 計画と合格の基準：deliveries/CI4/本体A/CI4_BODY_A_PLAN.md（§6 に作り方の細部。コードの前に書いた）。監査：deliveries/CI4/本体A/AUDIT_DECISION_PATH.md。
// ・1035 FINAL の区間は変えない。区間の外の leadCommit を外から包むだけ。元を必ず1回呼び、引数と戻り値を変えない。元の例外はそのまま外へ出す。
// ・shadow は乱数を引かない（RND・Math.random・lg.*・ps.rng・sRand・duelRandom を呼ばない）。真値を読まない（§6.3：st.model・rates・
//   st.pitcher の form/stuff/drift/duel・st.heat・seed・st.duel の打者の狙い）。捕手の見え方（ci4shView）に写した値だけで計算する。
// ・セーブに書くのはモードのキー N.ci4Mode だけ（legacy のときは置かない）。shadow の記録はこのモジュールの変数だけ（メモリ。セーブに入らない）。
// ・finalScatter・zoneHot・finalForecast など 1035 の関数のキャッシュ・共有の入れ物にさわらない（着く区画の求積はこのモジュールで計算しなおす）。
// ・時計：ヘッドレスは window.__rawNow（ゲームの時計を進めない生の時計。物理の bp2Now と同じ）。無いときは計らない。ブラウザは performance.now。
// ・legacy の試合では、その試合のモードを覚える（WeakMap）ほかは何もしない。
// ・知らないモード：1日を始める前の検査（daytxCheck を包む）で止める。止まったときの文は CI4 の文（daytxStop を包む）。予備に、試合の最初の球の前でも止める。
// ・画面：「プレーの設定」の説明の文に、いまの CI4 のモードを1行足す（gOptMenu を包む。題名・項目・順・戻り値は同じ）。
const CI4M_MODES = Object.freeze(['legacy', 'shadow']);
const CI4M_LATER = Object.freeze(['ci4-strategy', 'ci4-battery', 'ci4-physics']);
const CI4SH_VER = Object.freeze({ model: 'ci4s-v0', depth: 2, cap: 20000, games: 3000, plan: 'CI4_BODY_A_PLAN §6' });
// リーグの値（縮める先）と縮める重み。校正していない（第B段で校正する）
const CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300 });
function ci4mUnknownMsg(m) { return `知らない CI4（捕手の新しい評価）のモード「${String(m)}」（この版では legacy・shadow）。このままでは試合を進められない（1日を始める前と、試合の最初の1球の前で止まる）。ヘッドレスの setCi4Mode で legacy か shadow を選びなおすと再開できる`; }
function ci4mModeOf(N) {
  const m = N && typeof N === 'object' ? N.ci4Mode : undefined; if (m == null) return { mode: 'legacy', ok: true };
  if (typeof m !== 'string' || !CI4M_MODES.includes(m)) return { mode: String(m), ok: false, unknown: true, err: ci4mUnknownMsg(m) };
  return { mode: m, ok: true };
}
{
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const nm = (v, d) => { if (v == null || v === '') return d; const x = Number(v); return Number.isFinite(x) ? x : d; };
  const high = z => z === 9 || (z >= 0 && z <= 2);
  const pop = n => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
  const r5 = x => Number.isFinite(x) ? Math.round(x * 1e5) / 1e5 : null;
  const now = () => { try { if (typeof window !== 'undefined' && window.__HEADLESS) return typeof window.__rawNow === 'function' ? window.__rawNow() : null; return typeof performance !== 'undefined' && performance.now ? performance.now() : null; } catch (e) { return null; } };
  // ---- 記録（メモリだけ） ----
  const TB = 2000; // 計算の時間の箱：10µs ごと（0〜20ms）＋はみ出し
  const DQ = [0, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, Infinity];
  const freshSum = () => ({ seen: 0, n: 0, err: 0, manual: 0, reqN: 0, sameReq: 0, sameType: 0, sameZone: 0, agrN: 0, sameAgr: 0, d12: 0, nodes: 0,
    dq: new Array(DQ.length - 1).fill(0), dqSum: 0, dqAgr: new Array(DQ.length - 1).fill(0), dqAgrSum: 0, tUs: new Uint32Array(TB + 1), tN: 0, tMax: 0 });
  const ST = { gm: new WeakMap(), ring: [], head: 0, dropped: 0, sum: freshSum(), games: new Map(), gseq: 0, gn: 0, lastErr: null, since: null };
  const reset = () => { ST.ring = []; ST.head = 0; ST.dropped = 0; ST.sum = freshSum(); ST.games = new Map(); ST.lastErr = null; ST.since = null; };
  const errOf = e => { ST.sum.err++; ST.lastErr = String(e && e.message || e).slice(0, 300); };
  const bin = (edges, x) => { for (let i = 0; i < edges.length - 1; i++) if (x < edges[i + 1]) return i; return edges.length - 2; };
  // ---- 着く区画の求積（finalScatter と同じ式・同じ丸め。このモジュールのキャッシュ。値は鍵だけで決まる） ----
  const SC = new Map();
  const scatter = (sd, x, y) => {
    const a = Math.round(sd * 100), b = Math.round(x * 40), c = Math.round(y * 40), key = a + ',' + b + ',' + c;
    let v = SC.get(key); if (v) return v;
    const P = [-1.94, -1.0, 0, 1.0, 1.94], W = [0.055, 0.245, 0.4, 0.245, 0.055];
    v = LEAD_ZONES.map(([zx, zy]) => { const row = new Float64Array(13);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) row[leadZone(zx + b / 40 + P[i] * a / 100, zy + c / 40 + P[k] * a / 100)] += W[i] * W[k];
      const out = []; for (let z = 0; z < 13; z++) if (row[z]) out.push(z, row[z]); return out; });
    if (SC.size >= 512) SC.clear(); SC.set(key, v); return v;
  };
  // ---- 捕手の見え方（CICatcherView）：真値の物への参照を持たない写し（§6.3） ----
  const view = (st, d, policy) => {
    const p = st.p || {}, b = st.b || {}, ps = st.pitcher, S = st.ctx && st.ctx.S, pair = st.pair || {}, prof = st.prof || {}, fld = prof.field || {};
    const types = Array.from(ps.types, t => String(t)), nT = types.length, est = new Float64Array(nT * 13 * 2);
    for (let id = 0; id < nT * 13; id++) { const e = st.est && st.est[id]; est[id * 2] = nm(e && e[1], 0); est[id * 2 + 1] = nm(e && e[2], 0); }
    const bs = S && S.bs ? S.bs[b.id] : null, pp = S && S.ps ? S.ps[p.id] : null, fin = st.g && st.g.final, fl = st.duel && st.duel.g && st.duel.g.flags;
    const bat = Array.isArray(bs) ? { pa: nm(bs[B.PA], 0), ab: nm(bs[B.AB], 0), h: nm(bs[B.H], 0), hr: nm(bs[B.HR], 0), bb: nm(bs[B.BB], 0), k: nm(bs[B.K], 0), hbp: nm(bs[B.HBP], 0), sf: nm(bs[B.SF], 0) } : null;
    const pit = Array.isArray(pp) ? { bf: nm(pp[Pp.BF], 0), h: nm(pp[Pp.H], 0), hr: nm(pp[Pp.HR], 0), bb: nm(pp[Pp.BB], 0), k: nm(pp[Pp.K], 0), hbp: nm(pp[Pp.HBP], 0) } : null;
    return { b: nm(st.cnt && st.cnt.b, 0), s: nm(st.cnt && st.cnt.s, 0), outs: nm(st.outs, 0), bit: nm(st.bit, 0) & 7,
      types, th: p.th === 'L' ? 'L' : 'R', ctl: nm(p.ctl, 50), sta: nm(p.sta, 50), pc: nm(st.F && st.F.pc, 0),
      sensed: types.map((_, j) => nm(pair.sensed && pair.sensed[j], 0)), samples: types.map((_, j) => nm(pair.samples && pair.samples[j], 0)), est, bat, pit,
      frame: nm(prof.frame, 50), blk: nm(fld.blk, 50), rcv: nm(fld.rcv, 50),
      abs: !!(fin && fin.flags && fin.flags.aiStrikeJudge === 'abs'), carry: nm(fin && fin.environment && fin.environment.flyCarry, 0),
      missOn: !!(fin && fl && fl.c), roleMiss: fl && fl.b ? 0.056 : 0,
      cons: !!(policy && (policy.sign || policy.pitchout || policy.manualBall || policy.issued)) };
  };
  // ---- 公開の対戦の型（今季の成績をリーグの値へ縮めて log5） ----
  const log5 = (xb, nb, xp, np, lg) => {
    const pb = cl((xb + lg * CI4SH_LG.wb) / (nb + CI4SH_LG.wb), 0.001, 0.999), pp = cl((xp + lg * CI4SH_LG.wp) / (np + CI4SH_LG.wp), 0.001, 0.999);
    const o = (pb / (1 - pb)) * (pp / (1 - pp)) / (lg / (1 - lg)); return o / (1 + o);
  };
  const model = v => {
    const b = v.bat || { pa: 0, ab: 0, h: 0, hr: 0, bb: 0, k: 0, hbp: 0, sf: 0 }, p = v.pit || { bf: 0, h: 0, hr: 0, bb: 0, k: 0, hbp: 0 }, L = CI4SH_LG;
    const walk = log5(b.bb, b.pa, p.bb, p.bf, L.bb), k = log5(b.k, b.pa, p.k, p.bf, L.k), hbp = log5(b.hbp, b.pa, p.hbp, p.bf, L.hbp), hr = log5(b.hr, b.pa, p.hr, p.bf, L.hr);
    const bip = Math.max(0, b.ab - b.k - b.hr + b.sf), pip = Math.max(0, p.bf - p.bb - p.hbp - p.k - p.hr);
    const babip = log5(Math.max(0, b.h - b.hr), bip, Math.max(0, p.h - p.hr), pip, L.babip);
    return { walk: cl(walk, 0.02, 0.25), k: cl(k, 0.05, 0.40), hbp: cl(hbp, 0.001, 0.03), hr: cl(hr, 0.003, 0.08), babip: cl(babip, 0.20, 0.40) };
  };
  // ---- 打席の終わりの値（RE24：その打席の得点＋終わったあとの RE） ----
  const term = (v, M) => {
    const outs = v.outs, bit = v.bit, afterOut = reOf(outs + 1, bit), walk = bit === 7 ? 1 + reOf(outs, 7) : reOf(outs, bit | ((bit + 1) & 7));
    const single = Number(!!(bit & 4)) + reOf(outs, ((bit << 1) & 7) | 1), homer = 1 + pop(bit) + reOf(outs, 0);
    const dp = outs < 2 && (bit & 1) ? Math.max(0, afterOut - reOf(outs + 2, bit & 6)) : 0;
    const h = cl(M.babip, 0.10, 0.55), hrr = cl(M.hr / Math.max(0.12, 1 - M.walk - M.k - M.hbp), 0, 0.85);
    return { afterOut, walk, single, homer, dp, h, hrr, contact: hrr * homer + (1 - hrr) * (h * single + (1 - h) * afterOut),
      tailCost: Number(!!(bit & 4)) + reOf(outs, bit << 1) - reOf(outs, bit),
      looseRate: bit ? 0.0033 * Math.exp(-0.6 * (v.blk - 50) / 50) + 0.002 * Math.exp(-1.1 * (v.rcv - 50) / 50) : 0,
      normalHr: hrr * (1 + v.carry * 0.55), highHr: hrr * (1 + v.carry), re0: reOf(outs, bit) };
  };
  // 葉：選ばない基準のカウントの値（公開の型で LEAD_TABLE の重みの平均。finalForecast の valuesByCount と同じ形）
  const leafOf = (M, T) => {
    const tb = LEAD_TABLE, base = tb[0], w = [M.walk * 0.85, M.k * 1.114, M.hbp, 1 - M.walk * 0.85 - M.k * 1.114 - M.hbp].map((x, i) => x / base[i]), oc = [T.walk, T.afterOut, T.walk, T.contact], memo = new Array(12);
    return i => { if (memo[i] !== undefined) return memo[i]; let s = 0, val = 0; for (let k = 0; k < 4; k++) { const x = tb[i][k] * w[k]; s += x; val += x * oc[k]; } return memo[i] = val / s; };
  };
  // ---- 実行の分布（観測と公開の値だけ） ----
  const execOf = (v, M, j) => {
    const fat = cl((v.pc - 70 - (v.sta - 50) * 0.5) / 140, 0, 0.5), m = PT_M[v.types[j]] || [0, 0, 0], dir = v.th === 'L' ? -1 : 1;
    const sd = cl(0.145 - (v.ctl - 50) * 0.0015 + 0.12 * fat - 0.040 * cl(2 * v.sensed[j], -1, 1) + (j ? 0.012 : 0), 0.045, 0.32);
    const x = dir * m[1] * 0.042, y = m[2] * 0.043 + fat * 0.035, miss = v.missOn ? cl(0.201 + 1.6 * (M.walk - 0.08) + 0.08 * fat, 0.10, 0.40) : 0;
    return { sd, x, y, miss, fat, sc: scatter(sd, x, y) };
  };
  const distOf = (E, z) => { const D = new Float64Array(13), r = E.sc[z], keep = 1 - E.miss; for (let i = 0; i < r.length; i += 2) D[r[i]] += keep * r[i + 1]; for (let q = 9; q < 13; q++) D[q] += E.miss * 0.25; return D; };
  // ---- 打者の反応（区画 z'・球種ごと）。並び：0 ボール・1 見逃し・2 空振り・3 ファウル・4 死球・5 本塁打・6 安打・7 アウト・8 逸球・9 打席の終わりの値の部分 ----
  const rowsAt = (v, M, T, b, s) => {
    const rates = leadRates(M, b, s), chase = 0.245, zoneShare = cl(1 - rates.ball / (1 - chase), 0.15, 0.94), swingZone = cl(1 - 0.58 * rates.strike / zoneShare, 0.38, 0.97);
    const prior = cl(rates.ball / (1 - chase), 0.03, 0.92), whiff = cl((rates.strike - (1 - prior) * (1 - swingZone)) / ((1 - prior) * swingZone + prior * chase), 0.025, 0.51);
    const fq = rates.foul / Math.max(0.10, 1 - rates.ball - rates.strike - rates.hbp);
    const inp = out => { const sw = cl((out ? chase : swingZone) + (s - 1) * 0.015, 0.03, 0.98), hp = out ? cl(rates.hbp / prior, 0, 0.10) : 0;
      return { sw, hp, swing: sw * (1 - hp), take: (1 - sw) * (1 - hp), foul: cl(fq + (out ? 0.033 : -0.008), 0.12, 0.80), called: v.abs ? (out ? 0 : 1) : out ? 0.012 + (v.frame - 50) * 0.00008 : 0.99 }; };
    const IN = inp(false), OUT = inp(true), nT = v.types.length, R = new Float64Array(nT * 13 * 10);
    for (let j = 0; j < nT; j++) for (let z = 0; z < 13; z++) {
      const o = z >= 9, e = (j * 13 + z) * 2, obs = v.est[e + 1] * (0.33 - v.est[e]), X = o ? OUT : IN, k = (j * 13 + z) * 10;
      const miss = cl(whiff + (o ? 0.05 : -0.014) - 0.06 * obs - v.roleMiss, 0.016, 0.70), inplay = X.swing * (1 - miss) * (1 - X.foul);
      const hr = cl((high(z) ? T.highHr : T.normalHr) * (z === 4 ? 1.30 : 1) * (obs ? Math.exp(-0.35 * obs) : 1), 0, 0.9), hit = cl(T.h - 0.085 * obs + (z === 4 ? 0.025 : 0), 0.10, 0.65);
      const loose = v.bit && (o || (z >= 6 && z <= 8)) ? (1 - X.sw + X.sw * miss) * T.looseRate : 0;
      R[k] = X.take * (1 - X.called); R[k + 1] = X.take * X.called; R[k + 2] = X.swing * miss; R[k + 3] = X.swing * (1 - miss) * X.foul; R[k + 4] = X.hp;
      R[k + 5] = inplay * hr; R[k + 6] = inplay * (1 - hr) * hit; R[k + 7] = inplay * (1 - hr) * (1 - hit); R[k + 8] = loose;
      R[k + 9] = X.hp * T.walk + R[k + 5] * T.homer + R[k + 6] * T.single + R[k + 7] * (T.afterOut - T.dp * (z >= 6 && z <= 8 ? 0.14 : 0.10)) + loose * T.tailCost;
    }
    return R;
  };
  // 狙った候補ごとに、実行の分布で反応を混ぜる（A[id*10+t] = Σ D(z'|a) × R[(j,z')+t]）
  const aggOf = (v, R, E) => {
    const nT = v.types.length, A = new Float64Array(nT * 13 * 10), wide = new Float64Array(10);
    for (let j = 0; j < nT; j++) {
      wide.fill(0); for (let z = 9; z < 13; z++) for (let t = 0; t < 10; t++) wide[t] += 0.25 * R[(j * 13 + z) * 10 + t];
      const keep = 1 - E[j].miss, fm = E[j].miss;
      for (let z = 0; z < 13; z++) { const r = E[j].sc[z], k = (j * 13 + z) * 10;
        for (let t = 0; t < 10; t++) { let c = 0; for (let i = 0; i < r.length; i += 2) c += r[i + 1] * R[(j * 13 + r[i]) * 10 + t]; A[k + t] = keep * c + fm * wide[t]; } }
    }
    return A;
  };
  // ---- 評価：深さ 2 の先読み（§6.4）。返す q2・q1 は「値」（その打席の得点＋RE）。C＝値−RE(今) ----
  const evaluate = v => {
    const M = model(v), T = term(v, M), leaf = leafOf(M, T), nT = v.types.length, N = nT * 13, E = [];
    for (let j = 0; j < nT; j++) E.push(execOf(v, M, j));
    const aggM = new Map(), VM = new Map(); let nodes = 0;
    const agg = (b, s) => { const key = b * 3 + s; let A = aggM.get(key); if (!A) { A = aggOf(v, rowsAt(v, M, T, b, s), E); aggM.set(key, A); } return A; };
    const gk = id => { const t = LEAD_TI[v.types[(id / 13) | 0]]; return (t == null ? 99 : t) * 13 + (id % 13); };
    const argmin = q => { let bid = -1, bq = Infinity; for (let id = 0; id < N; id++) { const x = q[id]; if (bid < 0 || x < bq || (x === bq && gk(id) < gk(bid))) { bq = x; bid = id; } } return bid; };
    let V;
    const Q = (b, s, d, A, out) => {
      const vb = b === 3 ? T.walk : V(b + 1, s, d - 1), vs = s === 2 ? T.afterOut : V(b, s + 1, d - 1), vf = s === 2 ? V(b, s, d - 1) : vs;
      for (let id = 0; id < N; id++) { const k = id * 10; out[id] = A[k] * vb + (A[k + 1] + A[k + 2]) * vs + A[k + 3] * vf + A[k + 9]; }
      nodes += N; return out;
    };
    V = (b, s, d) => {
      if (d <= 0) return leaf(b * 3 + s);
      const key = (b * 3 + s) * 8 + d; if (VM.has(key)) return VM.get(key);
      const q = Q(b, s, d, agg(b, s), new Float64Array(N)), x = q[argmin(q)]; VM.set(key, x); return x;
    };
    const A0 = agg(v.b, v.s), q2 = Q(v.b, v.s, 2, A0, new Float64Array(N)), q1 = Q(v.b, v.s, 1, A0, new Float64Array(N));
    return { M, T, E, A0, q2, q1, best: argmin(q2), best1: argmin(q1), nodes, N, re0: T.re0 };
  };
  const reactOf = (A, id) => { const k = id * 10; return [A[k], A[k + 1], A[k + 2], A[k + 3], A[k + 4], A[k + 5] + A[k + 6] + A[k + 7]]; };
  // ---- 1球の記録を作る（元の leadCommit を呼ぶ前。評価に実投球・結果は使わない） ----
  const idOf = (a, nT) => a && Number.isInteger(a.j) && Number.isInteger(a.z) && a.j >= 0 && a.j < nT && a.z >= 0 && a.z < 13 ? a.j * 13 + a.z : -1;
  const before = (st, d, policy) => {
    const g = st && st.g; if (!g || typeof g !== 'object') return null;
    let G = ST.gm.get(g);
    if (!G) {
      const m = ci4mModeOf(st.ctx && st.ctx.N);
      if (!m.ok) { const e = new Error('CI4_MODE：' + m.err); e.ci4Stop = true; throw e; }
      const cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null, S = st.ctx && st.ctx.S;
      G = { mode: m.mode, gid: cur && cur.gid ? String(cur.gid) : 'g' + (++ST.gseq), y: S ? nm(S.y, null) : null, s: null };
      ST.gm.set(g, G);
      if (G.mode === 'shadow') { G.s = { gid: G.gid, y: G.y, n: 0, reqN: 0, sameReq: 0, manual: 0, dqSum: 0, d12: 0 }; ST.games.set(G.gid + '#' + (++ST.gn), G.s); if (ST.games.size > CI4SH_VER.games) ST.games.delete(ST.games.keys().next().value); if (!ST.since) ST.since = { y: G.y, gid: G.gid }; }
    }
    if (G.mode !== 'shadow') return null;
    ST.sum.seen++;
    const t0 = now(), v = view(st, d, policy), R = evaluate(v), t1 = now(), nT = v.types.length;
    const req = d && d.audit && Number.isInteger(d.audit.requested) && d.audit.requested >= 0 && d.audit.requested < R.N ? d.audit.requested : -1;
    const ini = idOf(d && d.initial, nT), agr = idOf(d && d.agreed, nT), manual = !!(d && d.source === 'M');
    const cand = id => id < 0 ? null : { t: v.types[(id / 13) | 0], z: id % 13, c: r5(R.q2[id] - R.re0) };
    const Eb = R.E[(R.best / 13) | 0], Db = distOf(Eb, R.best % 13);
    let ball = 0; for (let q = 9; q < 13; q++) ball += Db[q];
    return { G, v, R, req, ini, agr, manual, us: t0 != null && t1 != null ? Math.max(0, Math.round((t1 - t0) * 1000)) : null,
      rec: { y: G.y, gid: G.gid, inn: nm(st.inn, null), bot: st.bottom ? 1 : 0, pa: nm(st.pa, null), n: nm(st.cnt && st.cnt.n, 0) + 1, b: v.b, s: v.s, outs: v.outs, bit: v.bit,
        pit: st.p ? st.p.id : null, bat: st.b ? st.b.id : null, cat: st.cid || null, re0: r5(R.re0),
        best: cand(R.best), best1: cand(R.best1), req: cand(req), ini: cand(ini), agr: cand(agr), src: d ? d.source || null : null, rej: d ? nm(d.rejects, 0) : 0,
        dq: req >= 0 ? r5(R.q2[req] - R.q2[R.best]) : null, dqAgr: agr >= 0 ? r5(R.q2[agr] - R.q2[R.best]) : null,
        react: { best: reactOf(R.A0, R.best).map(r5), req: req >= 0 ? reactOf(R.A0, req).map(r5) : null },
        exec: { hit: r5(Db[R.best % 13]), ball: r5(ball), sd: r5(Eb.sd), miss: r5(Eb.miss) },
        model: { walk: r5(R.M.walk), k: r5(R.M.k), hr: r5(R.M.hr), babip: r5(R.M.babip) },
        nodes: R.nodes, us: null, exc: manual ? 'MANUAL' : null, cons: v.cons ? 1 : 0, act: null, res: null, end: null, ver: CI4SH_VER.model } };
  };
  const after = (x, q, ret) => {
    const r = x.rec, S = ST.sum, G = x.G;
    r.us = x.us; r.act = q ? { t: q.t || null, z: Number.isInteger(q.z) ? q.z : null } : null; r.res = q && q.k ? String(q.k) : null; r.end = ret && ret.r && ret.r.c ? String(ret.r.c) : null;
    if (ST.ring.length < CI4SH_VER.cap) ST.ring.push(r); else { ST.ring[ST.head] = r; ST.head = (ST.head + 1) % CI4SH_VER.cap; ST.dropped++; }
    S.n++; S.nodes += x.R.nodes; if (x.R.best !== x.R.best1) { S.d12++; if (G.s) G.s.d12++; }
    if (G.s) G.s.n++;
    if (x.manual) { S.manual++; if (G.s) G.s.manual++; }
    else {
      const bt = (x.R.best / 13) | 0, bz = x.R.best % 13;
      if (x.req >= 0) { S.reqN++; const dq = x.R.q2[x.req] - x.R.q2[x.R.best]; S.dq[bin(DQ, dq)]++; S.dqSum += dq; if (x.req === x.R.best) S.sameReq++; if (((x.req / 13) | 0) === bt) S.sameType++; if (x.req % 13 === bz) S.sameZone++;
        if (G.s) { G.s.reqN++; G.s.dqSum += dq; if (x.req === x.R.best) G.s.sameReq++; } }
      if (x.agr >= 0) { S.agrN++; const da = x.R.q2[x.agr] - x.R.q2[x.R.best]; S.dqAgr[bin(DQ, da)]++; S.dqAgrSum += da; if (x.agr === x.R.best) S.sameAgr++; }
    }
    if (x.us != null) { S.tUs[Math.min(TB, Math.floor(x.us / 10))]++; S.tN++; if (x.us > S.tMax) S.tMax = x.us; }
  };
  // ---- leadCommit を包む（区間の外。元を必ず1回呼ぶ） ----
  if (typeof leadCommit === 'function') {
    const orig = leadCommit;
    leadCommit = function (st, q, d, ret, policy) {
      let x = null;
      try { x = before(st, d, policy); } catch (e) { if (e && e.ci4Stop) throw e; errOf(e); x = null; }
      const out = orig.apply(this, arguments);   // 元の例外（solo walk など）はそのまま外へ（記録は捨てる）
      if (x) { try { after(x, q, ret); } catch (e) { errOf(e); } }
      return out;
    };
  }
  // ---- 1日を始める前の検査（S3 の daytxCheck・daytxStop を包む。物理の検査が先。CI4 の文で止める） ----
  if (typeof daytxCheck === 'function') {
    const _dc = daytxCheck;
    daytxCheck = function (g) {
      const r = _dc.apply(this, arguments); if (r) return r;
      try { const N = g && g.state && g.state.npb; if (!N || typeof N !== 'object') return null; const m = ci4mModeOf(N); if (m.ok) return null; return { mode: m.mode, unknown: true, ci4: true, msg: String(m.err).slice(0, 400) }; } catch (e) { return null; }
    };
  }
  if (typeof daytxStop === 'function') {
    const _ds = daytxStop;
    daytxStop = function (g, where, chk, sc) {
      if (!chk || !chk.ci4) return _ds.apply(this, arguments);
      const rec = { kind: 'stop', where, at: new Date().toISOString(), mode: chk.mode, msg: chk.msg, day: g && g.state ? g.state.day : null, ci4: true };
      try { DAYTX.stop++; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift(); } catch (e) { }
      try { console.error('[daytx] stop', `${where}：${chk.msg}`); } catch (e) { } // ヘッドレスは命令のエラーにする（状態はもとから変わっていない）
      const L = [`${where}の前に止めた：このセーブの CI4（捕手の新しい評価）のモードは、この版では使えない。`, '日付・練習・試合・二軍・成績・乱数は、何も進めていない。', `理由：${chk.msg}`, 'ヘッドレスの setCi4Mode で legacy か shadow を選びなおすと、次から進められる。'];
      if (sc && Array.isArray(sc.queue)) { try { sc.queue.push({ title: 'CI4（捕手の新しい評価）の設定', text: L }); if (sc.say) sc.say('CI4 のモードが使えないので、進めずに止めた'); } catch (e) { } }
      else if (g) { try { g.morningNotes = (Array.isArray(g.morningNotes) ? g.morningNotes : []).concat(['【CI4（捕手の新しい評価）の設定】\n' + L.join('\n')]); } catch (e) { } }
      return rec;
    };
  }
  // ---- 画面：「プレーの設定」の説明の文に、いまの CI4 のモードを1行足す（表示だけ。題名・項目・順・戻り値は同じ） ----
  if (typeof gOptMenu === 'function') {
    const _gom = gOptMenu;
    gOptMenu = async function (sc, N) {
      if (!sc || typeof sc.pick !== 'function') return _gom.apply(this, arguments);
      const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), prev = sc.pick;
      sc.pick = function (title, items, o) {
        if (title === 'プレーの設定' && o && typeof o.note === 'string') { let line = ''; try { const m = ci4mModeOf(N); line = `\n捕手の新しい評価（CI4）：${m.ok ? m.mode : '知らないモード（' + m.mode + '）'}`; } catch (e) { } o = Object.assign({}, o, { note: o.note + line }); }
        return prev.call(this, title, items, o);
      };
      try { return await _gom.apply(this, arguments); } finally { if (own) sc.pick = prev; else { try { delete sc.pick; } catch (e) { sc.pick = prev; } } }
    };
  }
  // ---- ヘッドレス・試験への口（読む関数は乱数・時計・セーブを変えない） ----
  const pct = (h, n, p) => { if (!n) return null; const want = Math.ceil(n * p); let c = 0; for (let i = 0; i <= TB; i++) { c += h[i]; if (c >= want) return i >= TB ? '>' + TB * 10 : i * 10 + 5; } return null; };
  const summary = () => { const S = ST.sum, rate = (a, b) => b ? r5(a / b) : null;
    return { model: CI4SH_VER.model, depth: CI4SH_VER.depth, since: ST.since, seen: S.seen, n: S.n, err: S.err, lastErr: ST.lastErr, manual: S.manual,
      reqN: S.reqN, sameReq: S.sameReq, sameType: S.sameType, sameZone: S.sameZone, sameReqRate: rate(S.sameReq, S.reqN), sameTypeRate: rate(S.sameType, S.reqN), sameZoneRate: rate(S.sameZone, S.reqN),
      agrN: S.agrN, sameAgr: S.sameAgr, sameAgrRate: rate(S.sameAgr, S.agrN), depthChanged: S.d12, depthChangedRate: rate(S.d12, S.n),
      dqEdges: DQ.slice(0, -1), dq: S.dq.slice(), dqMean: rate(S.dqSum, S.reqN), dqAgr: S.dqAgr.slice(), dqAgrMean: rate(S.dqAgrSum, S.agrN), nodes: S.nodes, nodesPer: rate(S.nodes, S.n),
      timeUs: { n: S.tN, median: pct(S.tUs, S.tN, 0.5), p99: pct(S.tUs, S.tN, 0.99), max: S.tMax, bin: 10 },
      records: ST.ring.length, cap: CI4SH_VER.cap, dropped: ST.dropped, games: ST.games.size };
  };
  const ordered = () => ST.ring.length < CI4SH_VER.cap ? ST.ring : ST.ring.slice(ST.head).concat(ST.ring.slice(0, ST.head));
  var CI4SH_API = Object.freeze({
    VER: CI4SH_VER, MODES: CI4M_MODES, LATER: CI4M_LATER,
    modeOf: N => ci4mModeOf(N),
    setMode: (N, mode) => {
      if (!N || typeof N !== 'object') return { ok: false, code: 'NO_GAME', err: 'ゲームのデータがない' };
      if (typeof mode !== 'string' || !CI4M_MODES.includes(mode)) return { ok: false, code: 'BAD_ARGS', err: `知らないモード「${String(mode)}」。legacy か shadow（${CI4M_LATER.join('・')} はのちの段で、この版では選べない）` };
      const before0 = ci4mModeOf(N); if (mode === 'legacy') delete N.ci4Mode; else N.ci4Mode = mode;
      if (before0.mode !== mode || !before0.ok) reset();
      return { ok: true, before: before0.mode, mode, model: CI4SH_VER.model, note: mode === 'shadow' ? '試合の結果・乱数・成績・1035 の判断は legacy と同じ。1球ごとに新しい評価を裏で計算して記録する（記録はメモリだけで、セーブには入らない）。次の試合から効く' : 'いまの 1035 FINAL だけ（新しい評価は計算しない）。次の試合から効く' };
    },
    status: N => { const m = ci4mModeOf(N); return { mode: m.mode, modeOk: m.ok, modeError: m.ok ? undefined : m.err, inSave: !!(N && N.ci4Mode != null), modes: [...CI4M_MODES], later: [...CI4M_LATER], model: CI4SH_VER.model, records: ST.ring.length, games: ST.games.size }; },
    read: (A = {}) => {
      const lim = A.limit == null ? 50 : Number(A.limit); if (!Number.isInteger(lim) || lim < 1 || lim > 500) return { ok: false, code: 'BAD_ARGS', err: 'limit は 1〜500 の整数' };
      const all = ordered(), total = all.length; let off;
      if (A.offset == null) off = Math.max(0, total - lim); else { off = Number(A.offset); if (!Number.isInteger(off) || off < 0) return { ok: false, code: 'BAD_ARGS', err: 'offset は 0 以上の整数（古い方から数える）' }; }
      const gl = Array.from(ST.games.values()).slice(-20).map(g => ({ gid: g.gid, y: g.y, n: g.n, reqN: g.reqN, sameReq: g.sameReq, manual: g.manual, dqMean: g.reqN ? r5(g.dqSum / g.reqN) : null, depthChanged: g.d12 }));
      return { ok: true, summary: summary(), total, offset: off, limit: lim, records: JSON.parse(JSON.stringify(all.slice(off, off + lim))), recentGames: gl,
        note: 'shadow の記録（メモリだけ・セーブに入らない）。c は値−RE（小さいほど捕手によい）。dq＝1035 の要求の値−shadow の最良の値（同じ shadow の型で比べた差）。第A段は数を出すだけで、どちらがよいかは言わない' };
    },
    reset: () => { reset(); return { ok: true }; },
    // 試験だけ（作った場面の評価。ゲームの状態にさわらない）
    _test: { view, evaluate, model, execOf, distOf, rowsAt, aggOf, term, leafOf, scatter, reactOf }
  });
}
