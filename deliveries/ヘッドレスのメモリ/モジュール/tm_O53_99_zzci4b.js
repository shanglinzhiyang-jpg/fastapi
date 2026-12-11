// ===== CI4 本体 第A段：CI4 のモード（legacy・shadow）と CIShadow v0（試合を変えない、新しい捕手の評価） =====
// 計画と合格の基準：deliveries/CI4/本体A/CI4_BODY_A_PLAN.md（§6 に作り方の細部。コードの前に書いた）。監査：deliveries/CI4/本体A/AUDIT_DECISION_PATH.md。
// 本体A-2（直しの版。計画 deliveries/CI4/本体A-2/CI4_BODY_A2_PLAN.md）：独立した審査 A-T12 の指摘1〜6 と A-T9 のブラウザの直し（M1〜M9）。
// 本体A-4（直しの版。計画 deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md）：審査 A2-T14 の軽 N3〜N6 と、本体A-3 の A3-T8（監督の指示の球の数）・A3-T9（文）の直し。
//   D2：legacy の試合の印（ST.lastLegacy）は入れ物を強く持たない（WeakRef。無い環境では今と同じ）。
//   納品129：D2 の WeakRef を WeakMap の番号にした（WeakRef は同期のループのあいだ入れ物を離さず、ヘッドレスの再試行でメモリがもれた）。
//   D3：N の無い試合の種類（noNKind）を球団の id で分ける（INTL・EX。ほかは '?'）。
//   D6：1球の分け方を指示の中身で決める（配球サイン・ウエスト＝cons、申告敬遠・監督の1球＝manual、どちらでもない source:'M'＝manual と manualOther）。
// 本体B-1（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §1・§7）：記録に実投球の予測（着いた所の反応の6区分 react.act・合意した狙いの6区分 react.agr・着いた球の値 cAct）を足す。
//   係数を1つの凍った入れ物 CI4SH_K にまとめる（式の形は v0 と同じ。CI4SH_K0 が v0 の値）。評価は実投球・結果を使わない（実投球は評価のあとで記録の行を選ぶのに読むだけ）。
// 本体A-3（直しの版。計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md）：審査 A2-T14 の N1（試合の鍵に試合ID を足す。紅白戦は年/種類/日/回/本拠/相手の鍵が
//   その年の全試合で同じになり、前の試合を作りなおしとみなして消していた）・1球の鍵にも試合ID・N2（reset の回の番号 gen で、印のあとに reset が入った巻きもどしは記録を消す）。
// ・1035 FINAL の区間は変えない。区間の外の leadCommit を外から包むだけ。元を必ず1回呼び、引数と戻り値を変えない。元の例外はそのまま外へ出す。
// ・shadow は乱数を引かない（RND・Math.random・lg.*・ps.rng・sRand・duelRandom を呼ばない）。真値を読まない（§6.3：st.model・rates・
//   st.pitcher の form/stuff/drift/duel・st.heat・seed・st.duel の打者の狙い）。捕手の見え方（view）に写した値だけで計算する。
//   M1：能力（制球・体力・利き腕）は試合の選手の表の素の選手（st.ctx.P）から読む。自分の選手の球で st.p はその日の調子と隠れた補正
//   （ctx.me.cond・ctx.me.adj）を足した写しなので読まない。
// ・セーブに書くのはモードのキー N.ci4Mode だけ（legacy のときは置かない）。shadow の記録はこのモジュールの変数だけ（メモリ。セーブに入らない）。
//   M2：記録は「どのセーブ（N の入れ物）のものか」を持ち、別のセーブを開いたら消す（openNPB を包む。1球の前にも確かめる）。
//   M3：取り消しで記録をもどす（mark・rollback。ヘッドレスの命令ごとの写し・ブラウザの1日の写し bp4TxSnap・bp4TxRestore）。
//   M4：同じ試合を作りなおしたら（途中保存からの再開・イニングの頭から）、その試合の記録を消して記録しなおす。同じ1球の鍵は新しい方にする。
// ・finalScatter・zoneHot・finalForecast など 1035 の関数のキャッシュ・共有の入れ物にさわらない（着く区画の求積はこのモジュールで計算しなおす）。
// ・時計：ヘッドレスは window.__rawNow（ゲームの時計を進めない生の時計。物理の bp2Now と同じ）。無いときは計らない。ブラウザは performance.now。
// ・legacy の試合では、セーブのモードを読むほかは何もしない（M8：試合を WeakMap に入れない。いまの試合の入れ物を1つ覚えるだけ）。
// ・知らないモード：1日を始める前の検査（daytxCheck を包む）で止める。止まったときは元の daytxStop を呼び、文と題名だけを CI4 のものにする（M7）。
//   予備に、試合の最初の1球を確定する前（leadCommit の前）でも止める（そこまでに試合の準備と最初の球の判断で引いた乱数は、ブラウザではもどらない）。
// ・画面：「プレーの設定」の説明の文に、いまの CI4 のモードを1行足す（gOptMenu を包む。題名・項目・順・戻り値は同じ）。
//   M7：知らないモードのときだけ、「プレーの設定」の前に別の選択「CI4（捕手の新しい評価）のモード」（legacy にもどす・そのまま）を出す。
const CI4M_MODES = Object.freeze(['legacy', 'shadow', 'strict']);   // 本体B-2a：strict（中央の要求の禁止）を足した
const CI4M_LATER = Object.freeze(['ci4-strategy', 'ci4-battery', 'ci4-physics']);
const CI4SH_VER = Object.freeze({ model: 'ci4s-v2', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN・CI4_BODY_B_PLAN §1・§7・CI4_BODY_B12_PLAN' });
// リーグの値（縮める先）と縮める重み。校正していない（第B段で校正する）
const CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300,
  // 本体B-1-2（L1・L4）：試合ごとのリーグの値を、その年の成績の合計へ寄せる重み（打席。固定・合わせない）と、値の範囲
  lgw: 3000, lgR: Object.freeze({ bb: Object.freeze([0.03, 0.15]), k: Object.freeze([0.08, 0.30]), hbp: Object.freeze([0.002, 0.02]), hr: Object.freeze([0.004, 0.05]), babip: Object.freeze([0.24, 0.35]) }) });
// 本体B-1（§7.3）：係数の入れ物。CI4SH_K0＝v0 の値（縮める重み wb・wp は CI4SH_LG と同じ値）。CI4SH_K＝評価に使う値（校正の種で合わせた値。合わせる前は v0 と同じ）
const CI4SH_K0 = Object.freeze({ wb: 200, wp: 300, chase: 0.245, whiffOut: 0.05, whiffIn: -0.014, swingSlope: 0.015, foulOut: 0.033, foulIn: -0.008, calledOut: 0.012, obsW: 0.06, sd0: 0.145, sdCtl: 0.0015, sdFat: 0.12, sdSense: 0.04 });
const CI4SH_K = Object.freeze({ wb: 175, wp: 225, chase: 0.29139999999999994, whiffOut: 0.098, whiffIn: -0.0006000000000000001, swingSlope: -0.002500000000000002, foulOut: 0.033, foulIn: -0.018000000000000002, calledOut: 0.017400000000000002, obsW: 0.019999999999999993, sd0: 0.13499999999999998, sdCtl: 0.00146, sdFat: 0.09, sdSense: 0.038 });
function ci4mUnknownMsg(m) { return `知らない CI4（捕手の新しい評価）のモード「${String(m)}」（この版では legacy・shadow・strict）。このままでは試合を進められない（1日を始める前に止まる。予備に、試合の最初の1球を確定する前にも止まる。そのときは、そこまでに引いた乱数はブラウザではもどらない）。ブラウザはメニューの「プレーの設定」を開くと legacy にもどせる。ヘッドレスは setCi4Mode で legacy・shadow・strict のどれかを選びなおすと再開できる`; }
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
  // ---- 記録（メモリだけ。どのセーブの記録かを持つ。取り消しでもどす。本体A-2 の M2〜M6） ----
  const TB = 2000; // 計算の時間の箱：10µs ごと（0〜20ms）＋はみ出し
  const DQ = [0, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, Infinity];
  const freshSum = () => ({ seen: 0, n: 0, err: 0, manual: 0, manualOther: 0, cons: 0, consReqN: 0, consSameReq: 0, reqN: 0, sameReq: 0, sameType: 0, sameZone: 0, agrN: 0, sameAgr: 0, d12: 0, nodes: 0,
    dq: new Array(DQ.length - 1).fill(0), dqSum: 0, dqAgr: new Array(DQ.length - 1).fill(0), dqAgrSum: 0, tUs: new Array(TB + 1).fill(0), tN: 0, tMax: 0,
    games: 0, noN: 0, noNKind: {}, byKind: {}, rebuilt: 0, rebuiltDrop: 0, dupKey: 0, dropped: 0, actN: 0, actNull: 0, actMis: 0, agrNull: 0 });   // 本体B-1：実投球の予測を書いた数・書けなかった数
  // 1球の記録は入れ物 e = { t（足した時の記録の時計）, key（1球の鍵）, gk（試合の鍵）, kind（試合の種類）, rec（外に出す記録）, x（要約への足し分）, dead（消した時の記録の時計。生きていれば null） }
  // 記録の時計 clock は、足す・消すたびに1つ進む（もどさない）。mark はその値を覚え、rollback は「あとで足した物を消し、あとで消した物を生きかえらせる」
  let INSTSEQ = 0;
  const ST = { gm: new WeakMap(), lastLegacy: null, ring: [], keys: new Map(), gk: new Map(), live: 0, clock: 0, sum: freshSum(), lastErr: null, since: null,
    owner: new WeakMap(), tok: null, curMode: 'legacy', gseq: 0, inst: null, gen: 0 };
  const reset = () => { ST.gen++; ST.ring = []; ST.keys = new Map(); ST.gk = new Map(); ST.live = 0; ST.sum = freshSum(); ST.lastErr = null; ST.since = null; };
  const errOf = e => { ST.sum.err++; ST.lastErr = String(e && e.message || e).slice(0, 300); };
  const bin = (edges, x) => { for (let i = 0; i < edges.length - 1; i++) if (x < edges[i + 1]) return i; return edges.length - 2; };
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); };
  const hashOf = (lg, ver) => fnv(JSON.stringify({ lg, ver }));
  const CFG_HASH = hashOf(Object.assign({}, CI4SH_LG, { K: CI4SH_K }), CI4SH_VER);   // 本体B-1：係数も鍵に入れる
  // 要約への足し引き（sg は +1 か −1）。手動（MANUAL）と監督の指示（cons）の球は一致の割合・差の分布から外し、別に数える（M6）
  const addS = (x, kind, sg) => {
    const S = ST.sum; S.n += sg; S.nodes += sg * x.nodes; if (x.best !== x.best1) S.d12 += sg;
    const bk = S.byKind[kind] || (S.byKind[kind] = { n: 0, reqN: 0, sameReq: 0 }); bk.n += sg;
    if (x.manual) { S.manual += sg; if (x.mo) S.manualOther += sg; }   // 本体A-4 D6
    else if (x.cons) { S.cons += sg; if (x.req >= 0) { S.consReqN += sg; if (x.req === x.best) S.consSameReq += sg; } }
    else {
      if (x.req >= 0) { S.reqN += sg; S.dq[bin(DQ, x.dq)] += sg; S.dqSum += sg * x.dq; if (x.req === x.best) S.sameReq += sg;
        if (((x.req / 13) | 0) === ((x.best / 13) | 0)) S.sameType += sg; if (x.req % 13 === x.best % 13) S.sameZone += sg; bk.reqN += sg; if (x.req === x.best) bk.sameReq += sg; }
      if (x.agr >= 0) { S.agrN += sg; S.dqAgr[bin(DQ, x.dqA)] += sg; S.dqAgrSum += sg * x.dqA; if (x.agr === x.best) S.sameAgr += sg; }
    }
    if (x.us != null) { S.tUs[Math.min(TB, Math.floor(x.us / 10))] += sg; S.tN += sg; if (sg > 0 && x.us > S.tMax) S.tMax = x.us; }
    if (x.actOk) S.actN += sg; if (x.actNull) S.actNull += sg; if (x.actMis) S.actMis += sg; if (x.agrNull) S.agrNull += sg;   // 本体B-1
  };
  const gkAdd = (gk, sg) => { const v = (ST.gk.get(gk) || 0) + sg; if (v > 0) ST.gk.set(gk, v); else ST.gk.delete(gk); };
  const kill = e => { if (e.dead != null) return; e.dead = ++ST.clock; ST.live--; addS(e.x, e.kind, -1); if (ST.keys.get(e.key) === e) ST.keys.delete(e.key); gkAdd(e.gk, -1); };
  // 上限：入れ物（消した物もふくむ）が cap をこえたら、古い方から cap の 5% 多めに捨てる。捨てた生きている記録は dropped に数える（要約には残る）
  const evict = () => { const cap = CI4SH_VER.cap; if (ST.ring.length <= cap) return; const out = ST.ring.splice(0, ST.ring.length - cap + Math.floor(cap / 20));
    for (const e of out) if (e.dead == null) { ST.live--; ST.sum.dropped++; if (ST.keys.get(e.key) === e) ST.keys.delete(e.key); gkAdd(e.gk, -1); } };
  const addE = (key, gk, kind, rec, x) => {
    const old = ST.keys.get(key); if (old) { kill(old); ST.sum.dupKey++; }
    const e = { t: ++ST.clock, key, gk, kind, rec, x, dead: null }; ST.ring.push(e); ST.keys.set(key, e); gkAdd(gk, 1); ST.live++; addS(x, kind, 1); evict();
  };
  // 同じ試合の鍵で新しい試合の入れ物が始まった＝作りなおし：その試合の生きている記録を消す（M4）
  const dropGame = gk => { let k = 0; for (const e of ST.ring) if (e.dead == null && e.gk === gk) { kill(e); k++; } if (k) { ST.sum.rebuilt++; ST.sum.rebuiltDrop += k; } return k; };
  // どのセーブの記録か（M2）。N の入れ物に印を付けない（WeakMap で持つ。セーブに入らない）
  const bindTo = N => { if (N && typeof N === 'object') { ST.tok = {}; ST.owner.set(N, ST.tok); ST.curMode = ci4mModeOf(N).mode; } else ST.tok = null; };
  const bind = N => {
    if (!N || typeof N !== 'object') { if (ST.tok || ST.ring.length || ST.sum.seen || ST.sum.noN) reset(); ST.tok = null; return false; }
    if (ST.tok && ST.owner.get(N) === ST.tok) return false;
    const had = !!(ST.tok || ST.ring.length || ST.sum.seen || ST.sum.noN); if (had) reset(); bindTo(N); return had;
  };
  // 取り消しの印（軽い：記録の時計・生きている数・要約の写し）。記録の本体は写さない（M3）
  const packSum = S => { const o = Object.assign({}, S); const t = []; for (let i = 0; i <= TB; i++) if (S.tUs[i]) t.push(i, S.tUs[i]); o.tUs = t; return JSON.stringify(o); };
  const unpackSum = s => { const o = JSON.parse(s), a = new Array(TB + 1).fill(0); for (let i = 0; i + 1 < o.tUs.length; i += 2) a[o.tUs[i]] = o.tUs[i + 1]; o.tUs = a; return o; };
  const instOf = () => { if (!ST.inst) { const t = now(); ST.inst = 'ci4i:' + (t == null ? 'x' : String(t)) + ':' + (++INSTSEQ); } return ST.inst; };
  const mark = () => ({ ci4m: 1, inst: instOf(), gen: ST.gen, clock: ST.clock, live: ST.live, sum: packSum(ST.sum), lastErr: ST.lastErr, since: ST.since ? Object.assign({}, ST.since) : null, curMode: ST.curMode });
  const rollback = (m, N) => {
    // 別のエンジンの印（新しいエンジンでの再開）・形のちがう印・この記録の時計より先の印は使わない：記録を消して、開いているセーブにつなぐ
    // 本体A-3 F3：印のあとで reset が入った（gen がちがう）ときも使わない（要約だけもどって記録が 0、とならないように）
    if (!m || m.ci4m !== 1 || m.inst !== ST.inst || m.gen !== ST.gen || !(m.clock <= ST.clock)) { reset(); bindTo(N); return { ok: true, restored: false }; }
    ST.ring = ST.ring.filter(e => e.t <= m.clock);
    for (const e of ST.ring) if (e.dead != null && e.dead > m.clock) e.dead = null;
    ST.keys = new Map(); ST.gk = new Map(); let live = 0;
    for (const e of ST.ring) if (e.dead == null) { ST.keys.set(e.key, e); gkAdd(e.gk, 1); live++; }
    ST.sum = unpackSum(m.sum); ST.sum.dropped += Math.max(0, m.live - live); // 印のあとで上限で捨てた分（もどせない）
    ST.live = live; ST.lastErr = m.lastErr; ST.since = m.since; bindTo(N); if (m.curMode && !(N && typeof N === 'object')) ST.curMode = m.curMode;
    return { ok: true, restored: true };
  };
  // ---- 着く区画の求積（finalScatter と同じ式・同じ丸め。このモジュールのキャッシュ。値は鍵だけで決まる） ----
  const SC = new Map();
  // ---- 本体B-1-2（L1・L2）：試合ごとのリーグの値。その試合の最初の評価の時（試合の最初の球の前）の S.bs（全部の打者の行）の合計から出す。
  //   開幕すぐは CI4SH_LG に使用球の倍率（ballOf：本塁打は掛ける・四球は足す）をかけた値に寄せる（重み lgw 打席）。WeakMap（鍵は試合の入れ物）で持ち、セーブに入らない。
  //   どちらもだれでも見られる値（リーグの成績・シーズンの初めにニュースで知らせる使用球）。真値・次の乱数は読まない
  const LGM = new WeakMap();
  const lgPrior = y => { let bo = null; try { bo = typeof ballOf === 'function' && y != null ? ballOf(y) : null; } catch (e) { bo = null; } const L = CI4SH_LG;
    return { bb: L.bb + nm(bo && bo.bb, 0), k: L.k, hbp: L.hbp, hr: L.hr * nm(bo && bo.hr, 1), babip: L.babip }; };
  const lgCalc = S => {
    const L = CI4SH_LG, W = L.lgw, R = L.lgR, P = lgPrior(S ? nm(S.y, null) : null), T = S && S.bs && typeof S.bs === 'object' ? S.bs : null;
    let pa = 0, ab = 0, h = 0, hr = 0, bb = 0, k = 0, hbp = 0, sf = 0;
    if (T) for (const id of Object.keys(T)) { const r = T[id]; if (!Array.isArray(r)) continue; pa += nm(r[B.PA], 0); ab += nm(r[B.AB], 0); h += nm(r[B.H], 0); hr += nm(r[B.HR], 0); bb += nm(r[B.BB], 0); k += nm(r[B.K], 0); hbp += nm(r[B.HBP], 0); sf += nm(r[B.SF], 0); }
    const f = (x, p) => (x + p * W) / (pa + W), bip = Math.max(0, ab - k - hr + sf);
    return Object.freeze({ bb: cl(f(bb, P.bb), R.bb[0], R.bb[1]), k: cl(f(k, P.k), R.k[0], R.k[1]), hbp: cl(f(hbp, P.hbp), R.hbp[0], R.hbp[1]), hr: cl(f(hr, P.hr), R.hr[0], R.hr[1]),
      babip: cl((Math.max(0, h - hr) + P.babip * W) / (bip + W), R.babip[0], R.babip[1]), pa });
  };
  const lgOf = st => { const g = st && st.g, S = st && st.ctx && st.ctx.S; if (!g || typeof g !== 'object') return lgCalc(S); let v = LGM.get(g); if (!v) { v = lgCalc(S); LGM.set(g, v); } return v; };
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
    // M1：能力（ctl・sta・th）は試合の選手の表の素の選手から読む。自分の選手の球の st.p は rat の写し（その日の調子 ctx.me.cond と隠れた補正 ctx.me.adj を足した値）なので読まない
    const sp = st.p || {}, cx = st.ctx || {}, me = cx.me && cx.me.p ? cx.me.p : null; let raw = null; try { raw = sp.id != null && typeof cx.P === 'function' ? cx.P(sp.id) : null; } catch (e) { raw = null; }
    const p = raw && typeof raw === 'object' ? raw : me && sp.id != null && sp.id === me.id ? me : sp, b = st.b || {}, ps = st.pitcher, S = st.ctx && st.ctx.S, pair = st.pair || {}, prof = st.prof || {}, fld = prof.field || {};
    const types = Array.from(ps.types, t => String(t)), nT = types.length, est = new Float64Array(nT * 13 * 2);
    for (let id = 0; id < nT * 13; id++) { const e = st.est && st.est[id]; est[id * 2] = nm(e && e[1], 0); est[id * 2 + 1] = nm(e && e[2], 0); }
    const bs = S && S.bs ? S.bs[b.id] : null, pp = S && S.ps ? S.ps[p.id] : null, fin = st.g && st.g.final, fl = st.duel && st.duel.g && st.duel.g.flags;
    const bat = Array.isArray(bs) ? { pa: nm(bs[B.PA], 0), ab: nm(bs[B.AB], 0), h: nm(bs[B.H], 0), hr: nm(bs[B.HR], 0), bb: nm(bs[B.BB], 0), k: nm(bs[B.K], 0), hbp: nm(bs[B.HBP], 0), sf: nm(bs[B.SF], 0) } : null;
    const pit = Array.isArray(pp) ? { bf: nm(pp[Pp.BF], 0), h: nm(pp[Pp.H], 0), hr: nm(pp[Pp.HR], 0), bb: nm(pp[Pp.BB], 0), k: nm(pp[Pp.K], 0), hbp: nm(pp[Pp.HBP], 0) } : null;
    return { b: nm(st.cnt && st.cnt.b, 0), s: nm(st.cnt && st.cnt.s, 0), outs: nm(st.outs, 0), bit: nm(st.bit, 0) & 7,
      types, th: p.th === 'L' ? 'L' : 'R', ctl: nm(p.ctl, 50), sta: nm(p.sta, 50), pc: nm(st.F && st.F.pc, 0),
      sensed: types.map((_, j) => nm(pair.sensed && pair.sensed[j], 0)), samples: types.map((_, j) => nm(pair.samples && pair.samples[j], 0)), est, bat, pit, lg: lgOf(st),
      frame: nm(prof.frame, 50), blk: nm(fld.blk, 50), rcv: nm(fld.rcv, 50),
      abs: !!(fin && fin.flags && fin.flags.aiStrikeJudge === 'abs'), carry: nm(fin && fin.environment && fin.environment.flyCarry, 0),
      missOn: !!(fin && fl && fl.c), roleMiss: fl && fl.b ? 0.056 : 0,
      cons: !!(policy && (policy.sign != null || policy.pitchout)), man: !!(policy && policy.manualBall) };   // 本体A-4 D6：配球サイン（区画 0 もふくむ）・ウエスト＝cons、監督の1球＝man
  };
  // ---- 公開の対戦の型（今季の成績をリーグの値へ縮めて log5） ----
  const log5 = (xb, nb, xp, np, lg, K = CI4SH_K) => {
    const pb = cl((xb + lg * K.wb) / (nb + K.wb), 0.001, 0.999), pp = cl((xp + lg * K.wp) / (np + K.wp), 0.001, 0.999);
    const o = (pb / (1 - pb)) * (pp / (1 - pp)) / (lg / (1 - lg)); return o / (1 + o);
  };
  const model = (v, K = CI4SH_K) => {
    const b = v.bat || { pa: 0, ab: 0, h: 0, hr: 0, bb: 0, k: 0, hbp: 0, sf: 0 }, p = v.pit || { bf: 0, h: 0, hr: 0, bb: 0, k: 0, hbp: 0 }, L = v.lg || CI4SH_LG;   // 本体B-1-2 L3
    const walk = log5(b.bb, b.pa, p.bb, p.bf, L.bb, K), k = log5(b.k, b.pa, p.k, p.bf, L.k, K), hbp = log5(b.hbp, b.pa, p.hbp, p.bf, L.hbp, K), hr = log5(b.hr, b.pa, p.hr, p.bf, L.hr, K);
    const bip = Math.max(0, b.ab - b.k - b.hr + b.sf), pip = Math.max(0, p.bf - p.bb - p.hbp - p.k - p.hr);
    const babip = log5(Math.max(0, b.h - b.hr), bip, Math.max(0, p.h - p.hr), pip, L.babip, K);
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
  const execOf = (v, M, j, K = CI4SH_K) => {
    const fat = cl((v.pc - 70 - (v.sta - 50) * 0.5) / 140, 0, 0.5), m = PT_M[v.types[j]] || [0, 0, 0], dir = v.th === 'L' ? -1 : 1;
    const sd = cl(K.sd0 - (v.ctl - 50) * K.sdCtl + K.sdFat * fat - K.sdSense * cl(2 * v.sensed[j], -1, 1) + (j ? 0.012 : 0), 0.045, 0.32);
    const x = dir * m[1] * 0.042, y = m[2] * 0.043 + fat * 0.035, miss = v.missOn ? cl(0.201 + 1.6 * (M.walk - 0.08) + 0.08 * fat, 0.10, 0.40) : 0;
    return { sd, x, y, miss, fat, sc: scatter(sd, x, y) };
  };
  const distOf = (E, z) => { const D = new Float64Array(13), r = E.sc[z], keep = 1 - E.miss; for (let i = 0; i < r.length; i += 2) D[r[i]] += keep * r[i + 1]; for (let q = 9; q < 13; q++) D[q] += E.miss * 0.25; return D; };
  // ---- 打者の反応（区画 z'・球種ごと）。並び：0 ボール・1 見逃し・2 空振り・3 ファウル・4 死球・5 本塁打・6 安打・7 アウト・8 逸球・9 打席の終わりの値の部分 ----
  const rowsAt = (v, M, T, b, s, K = CI4SH_K) => {
    const rates = leadRates(M, b, s), chase = K.chase, zoneShare = cl(1 - rates.ball / (1 - chase), 0.15, 0.94), swingZone = cl(1 - 0.58 * rates.strike / zoneShare, 0.38, 0.97);
    const prior = cl(rates.ball / (1 - chase), 0.03, 0.92), whiff = cl((rates.strike - (1 - prior) * (1 - swingZone)) / ((1 - prior) * swingZone + prior * chase), 0.025, 0.51);
    const fq = rates.foul / Math.max(0.10, 1 - rates.ball - rates.strike - rates.hbp);
    const inp = out => { const sw = cl((out ? chase : swingZone) + (s - 1) * K.swingSlope, 0.03, 0.98), hp = out ? cl(rates.hbp / prior, 0, 0.10) : 0;
      return { sw, hp, swing: sw * (1 - hp), take: (1 - sw) * (1 - hp), foul: cl(fq + (out ? K.foulOut : K.foulIn), 0.12, 0.80), called: v.abs ? (out ? 0 : 1) : out ? K.calledOut + (v.frame - 50) * 0.00008 : 0.99 }; };
    const IN = inp(false), OUT = inp(true), nT = v.types.length, R = new Float64Array(nT * 13 * 10);
    for (let j = 0; j < nT; j++) for (let z = 0; z < 13; z++) {
      const o = z >= 9, e = (j * 13 + z) * 2, obs = v.est[e + 1] * (0.33 - v.est[e]), X = o ? OUT : IN, k = (j * 13 + z) * 10;
      const miss = cl(whiff + (o ? K.whiffOut : K.whiffIn) - K.obsW * obs - v.roleMiss, 0.016, 0.70), inplay = X.swing * (1 - miss) * (1 - X.foul);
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
  const evaluate = (v, K = CI4SH_K) => {
    const M = model(v, K), T = term(v, M), leaf = leafOf(M, T), nT = v.types.length, N = nT * 13, E = [];
    for (let j = 0; j < nT; j++) E.push(execOf(v, M, j, K));
    let R0 = null;   // 本体B-1：根のカウントの反応の行（混ぜる前）
    const aggM = new Map(), VM = new Map(); let nodes = 0;
    const agg = (b, s) => { const key = b * 3 + s; let A = aggM.get(key); if (!A) { const Rw = rowsAt(v, M, T, b, s, K); if (b === v.b && s === v.s) R0 = Rw; A = aggOf(v, Rw, E); aggM.set(key, A); } return A; };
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
    // 本体B-1：深さ2の根の続きの値（深さ1。Q(…,2) の中で計算して覚えた値を読むだけなので、節の数 nodes は変わらない）
    const n0 = nodes, cvb = v.b === 3 ? T.walk : V(v.b + 1, v.s, 1), cvs = v.s === 2 ? T.afterOut : V(v.b, v.s + 1, 1), cont = { vb: cvb, vs: cvs, vf: v.s === 2 ? V(v.b, v.s, 1) : cvs }; nodes = n0;
    return { M, T, E, A0, R0, cont, q2, q1, best: argmin(q2), best1: argmin(q1), nodes, N, re0: T.re0 };
  };
  const reactOf = (A, id) => { const k = id * 10; return [A[k], A[k + 1], A[k + 2], A[k + 3], A[k + 4], A[k + 5] + A[k + 6] + A[k + 7]]; };
  // ---- 1球の記録を作る（元の leadCommit を呼ぶ前。評価に実投球・結果は使わない） ----
  const idOf = (a, nT) => a && Number.isInteger(a.j) && Number.isInteger(a.z) && a.j >= 0 && a.j < nT && a.z >= 0 && a.z < 13 ? a.j * 13 + a.z : -1;
  const kindOf = st => { try { const c = typeof TM_CUR !== 'undefined' ? TM_CUR : null; const k = (c && c.kind) || (st && st.ctx && st.ctx.kind); return k == null || k === '' ? '?' : String(k); } catch (e) { return '?'; } };
  // 本体A-4 D3：N の無い試合（ctx に N が無い）の種類。TM_CUR・ctx に種類があればそれ。無いときは 1035 の試合の鍵（finalStart が
  //   [年, 種類, 日, 回, 本拠の id, 相手の id] で作る）の球団の id だけを見る：'JPN'（japanTeam の日本代表）＝INTL、'XA'・'XB'（exMatch の2チーム）＝EX。ほかは '?'（真値は読まない）
  const noNKindOf = st => { const k = kindOf(st); if (k !== '?') return k; try { const f = st && st.g && st.g.final, p = f && f.key != null ? String(f.key).split('/') : []; if (p.length < 2) return '?'; const h = p[p.length - 2], a = p[p.length - 1]; if (h === 'JPN' || a === 'JPN') return 'INTL'; if (h === 'XA' || h === 'XB' || a === 'XA' || a === 'XB') return 'EX'; return '?'; } catch (e) { return '?'; } };
  // 本体A-4 D2：legacy の試合の印は入れ物を強く持たない（WeakRef。無い環境では今と同じに入れ物を持つ）。生きているあいだの一致は今と同じ
  // 納品129（ヘッドレスのメモリ）：WeakRef をやめて、WeakMap の番号で見分ける。V8 は WeakRef を作った・のぞいた物を、いまの同期の処理（ジョブ）が
  //   終わるまで消さないので、ヘッドレスで再試行を同期のループでくり返すと、1試合ごとの捕手リードの入れ物（g）が全部残っていた。番号なら入れ物を持たない。一致の判定は今と同じ
  const LL_ID = new WeakMap(); let llSeq = 0;
  const llMark = g => { let id = LL_ID.get(g); if (!id) { id = ++llSeq; LL_ID.set(g, id); } return id; };
  const llHas = g => { const r = ST.lastLegacy; if (!r) return false; return LL_ID.get(g) === r; };
  const before = (st, d, policy) => {
    const g = st && st.g; if (!g || typeof g !== 'object') return null;
    if (llHas(g)) return null;                       // M8：legacy の試合は WeakMap に入れない
    let G = ST.gm.get(g);
    if (!G) {
      const N = st.ctx && st.ctx.N;
      if (!N || typeof N !== 'object') {                        // M5：N の無い試合（二軍など）は計算しない。読みこんでいるセーブが shadow のときに数える
        if (ST.curMode === 'shadow') { const k = noNKindOf(st); ST.sum.noN++; ST.sum.noNKind[k] = (ST.sum.noNKind[k] || 0) + 1; }
        return null;
      }
      bind(N);                                                   // M2：別のセーブの記録なら消す
      const m = ci4mModeOf(N); ST.curMode = m.mode;
      if (!m.ok) { const e = new Error('CI4_MODE：' + m.err); e.ci4Stop = true; throw e; }
      if (m.mode !== 'shadow') { ST.lastLegacy = llMark(g); return null; }   // 本体A-4 D2（納品129：WeakRef → 番号）
      const fin = g.final, cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null, S = st.ctx.S;
      // 本体A-3 F1：1035 の試合の鍵（年/種類/日/回/本拠/相手）は紅白戦などで別の試合でも同じになるので、試合ID（TM_CUR.gid）を足す。作りなおしは gid も鍵も同じ
      const fk = fin && fin.key != null && fin.key !== '' ? 'k:' + String(fin.key) : '', gd = cur && cur.gid ? String(cur.gid) : '';
      const gk = fk || gd ? fk + (gd ? '#' + gd : '') : 's:' + (++ST.gseq);
      G = { mode: 'shadow', gk, kind: kindOf(st), gid: cur && cur.gid ? String(cur.gid) : null, y: S ? nm(S.y, null) : null };
      ST.gm.set(g, G);
      const dropped = ST.gk.get(gk) ? dropGame(gk) : 0;          // M4：作りなおし
      if (!dropped) ST.sum.games++;
      if (!ST.since) ST.since = { y: G.y, gid: G.gid || gk };
    }
    if (G.mode !== 'shadow') return null;
    ST.sum.seen++;
    const t0 = now(), v = view(st, d, policy), R = evaluate(v), t1 = now(), nT = v.types.length;
    const req = d && d.audit && Number.isInteger(d.audit.requested) && d.audit.requested >= 0 && d.audit.requested < R.N ? d.audit.requested : -1;
    const ini = idOf(d && d.initial, nT), agr = idOf(d && d.agreed, nT), ibbD = !!(d && d.reason === 'ibb'), cons = !ibbD && !v.man && !!v.cons, manual = ibbD || v.man || (!cons && !!(d && d.source === 'M')), mo = manual && !ibbD && !v.man;   // 本体A-4 D6：1035 は配球サイン・ウエストの球も source:'M' にするので、出どころではなく指示の中身で分ける
    const cand = id => id < 0 ? null : { t: v.types[(id / 13) | 0], z: id % 13, c: r5(R.q2[id] - R.re0) };
    const Eb = R.E[(R.best / 13) | 0], Db = distOf(Eb, R.best % 13);
    let ball = 0; for (let q = 9; q < 13; q++) ball += Db[q];
    const n = nm(st.cnt && st.cnt.n, 0) + 1, us = t0 != null && t1 != null ? Math.max(0, Math.round((t1 - t0) * 1000)) : null;
    const key = d && d.audit && d.audit.id != null && d.audit.id !== '' ? 'a:' + (G.gid ? G.gid + '|' : '') + String(d.audit.id) : ['x', G.gk, nm(st.pa, ''), n, st.cid || '', st.p ? st.p.id : '', st.b ? st.b.id : ''].join(':');
    return { G, key, us,
      x: { manual, mo, cons, req, best: R.best, best1: R.best1, agr, dq: req >= 0 ? R.q2[req] - R.q2[R.best] : 0, dqA: agr >= 0 ? R.q2[agr] - R.q2[R.best] : 0, nodes: R.nodes, us },
      rec: { y: G.y, gid: G.gid || G.gk, kind: G.kind, key, inn: nm(st.inn, null), bot: st.bottom ? 1 : 0, pa: nm(st.pa, null), n, b: v.b, s: v.s, outs: v.outs, bit: v.bit,
        pit: st.p ? st.p.id : null, bat: st.b ? st.b.id : null, cat: st.cid || null, re0: r5(R.re0),
        best: cand(R.best), best1: cand(R.best1), req: cand(req), ini: cand(ini), agr: cand(agr), src: d ? d.source || null : null, rej: d ? nm(d.rejects, 0) : 0,
        dq: req >= 0 ? r5(R.q2[req] - R.q2[R.best]) : null, dqAgr: agr >= 0 ? r5(R.q2[agr] - R.q2[R.best]) : null,
        react: { best: reactOf(R.A0, R.best).map(r5), req: req >= 0 ? reactOf(R.A0, req).map(r5) : null, agr: agr >= 0 ? reactOf(R.A0, agr) : null, act: null },   // 本体B-1：agr・act は丸めない（6区分の和を 1 に保つ）
        exec: { hit: r5(Db[R.best % 13]), ball: r5(ball), sd: r5(Eb.sd), miss: r5(Eb.miss) },
        model: { walk: r5(R.M.walk), k: r5(R.M.k), hr: r5(R.M.hr), babip: r5(R.M.babip) },
        nodes: R.nodes, us, exc: manual ? 'MANUAL' : null, cons: cons ? 1 : 0, act: null, res: null, end: null, cAct: null, ver: CI4SH_VER.model },
      ev: { R0: R.R0, cont: R.cont, re0: R.re0, types: v.types, agrNull: agr < 0 ? 1 : 0 } };   // 本体B-1：after で実投球の行を選ぶための評価の値（記録には入れない）
  };
  const after = (x, q, ret) => {
    const r = x.rec;
    r.act = q ? { t: q.t || null, z: Number.isInteger(q.z) ? q.z : null } : null; r.res = q && q.k ? String(q.k) : null; r.end = ret && ret.r && ret.r.c ? String(ret.r.c) : null;
    // 本体B-1（§7.1）：着いた所（q.j・q.z）の反応の6区分（混ぜる前の行）と、着いた球の値−RE。q.j が球種の表の番号として正しくない・球種の名前が合わないときは null
    const ev = x.ev, xs = x.x; x.ev = null; xs.agrNull = ev ? ev.agrNull : 1;   // 要約に足すのは x.x（addE に渡す物）
    if (ev && ev.R0) { const j = q && Number.isInteger(q.j) ? q.j : -1, z = q && Number.isInteger(q.z) ? q.z : -1;
      if (j >= 0 && j < ev.types.length && z >= 0 && z < 13 && ev.types[j] === String(q.t)) { const k = (j * 13 + z) * 10, R0 = ev.R0, c = ev.cont;
        r.react.act = [R0[k], R0[k + 1], R0[k + 2], R0[k + 3], R0[k + 4], R0[k + 5] + R0[k + 6] + R0[k + 7]];
        r.cAct = R0[k] * c.vb + (R0[k + 1] + R0[k + 2]) * c.vs + R0[k + 3] * c.vf + R0[k + 9] - ev.re0; xs.actOk = 1; }
      else if (j >= 0 && j < ev.types.length && z >= 0 && z < 13) xs.actMis = 1; else xs.actNull = 1; } else xs.actNull = 1;
    addE(x.key, x.G.gk, x.G.kind, r, x.x);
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
  // ---- セーブを開く（M2）：開いたセーブが記録の持ち主とちがえば消す（同じセーブのアプリを開きなおしただけでは消さない） ----
  if (typeof openNPB === 'function') {
    const _on = openNPB;
    openNPB = function (g) { try { const N = g && g.state && g.state.npb; bind(N && typeof N === 'object' ? N : null); } catch (e) { } return _on.apply(this, arguments); };
  }
  // ---- ブラウザの1日の取り消し（M3）：写しに印を足し、もどしたら記録ももどす（N は同じ入れ物のまま） ----
  if (typeof bp4TxSnap === 'function' && typeof bp4TxRestore === 'function') {
    const _ts = bp4TxSnap, _tr = bp4TxRestore;
    bp4TxSnap = function (g) { const s = _ts.apply(this, arguments); try { if (s && typeof s === 'object') s.ci4m = mark(); } catch (e) { } return s; };
    bp4TxRestore = function (g, snap) { const r = _tr.apply(this, arguments); try { if (snap && snap.ci4m) { const N = g && g.state && g.state.npb; rollback(snap.ci4m, N); } } catch (e) { errOf(e); } return r; };
  }
  // ---- 1日を始める前の検査（S3 の daytxCheck・daytxStop を包む。物理の検査が先。CI4 の文で止める） ----
  if (typeof daytxCheck === 'function') {
    const _dc = daytxCheck;
    daytxCheck = function (g) {
      const r = _dc.apply(this, arguments); if (r) return r;
      try { const N = g && g.state && g.state.npb; if (!N || typeof N !== 'object') return null; const m = ci4mModeOf(N); if (m.ok) return null; return { mode: m.mode, unknown: true, ci4: true, msg: String(m.err).slice(0, 400) }; } catch (e) { return null; }
    };
  }
  const CI4_STOP_T = 'CI4（捕手の新しい評価）の設定';
  const ci4StopLines = (where, chk) => [`${where}の前に止めた：このセーブの CI4（捕手の新しい評価）のモードは、この版では使えない。`, '日付・練習・試合・二軍・成績・乱数は、何も進めていない。', `理由：${chk.msg}`];   // 本体A-4 D4(b)：もどし方の案内は理由の文（chk.msg）の中に1回だけ
  if (typeof daytxStop === 'function') {
    const _ds = daytxStop;
    // M7：元の daytxStop を呼ぶ（止めた数・記録・BP_LASTERR・console は元のまま）。知らせの題名と文、BP_LASTERR の文、朝の知らせの文だけを CI4 のものに置きかえる
    daytxStop = function (g, where, chk, sc) {
      if (!chk || !chk.ci4) return _ds.apply(this, arguments);
      const L = ci4StopLines(where, chk), hasQ = !!(sc && Array.isArray(sc.queue));
      let said = null; const px = hasQ ? { queue: [], say: function (t, c) { said = [t, c]; } } : null;
      const mn0 = g && Array.isArray(g.morningNotes) ? g.morningNotes.length : 0;
      const rec = _ds.call(this, g, where, chk, hasQ ? px : sc);
      try { if (rec && typeof rec === 'object') rec.ci4 = true; } catch (e) { }
      try { if (typeof BP_LASTERR !== 'undefined' && BP_LASTERR) BP_LASTERR.msg = ('CI4_MODE：' + chk.msg).slice(0, 400); } catch (e) { }
      if (hasQ) { try { if (px.queue.length) sc.queue.push({ title: CI4_STOP_T, text: L }); if (said && sc.say) sc.say('CI4 のモードが使えないので、進めずに止めた', said[1]); } catch (e) { } }
      else if (g && Array.isArray(g.morningNotes) && g.morningNotes.length > mn0) { try { g.morningNotes = g.morningNotes.slice(0, mn0).concat(['【' + CI4_STOP_T + '】\n' + L.join('\n')]); } catch (e) { } }
      return rec;
    };
  }
  // ---- モードを変える（ヘッドレスの setCi4Mode と、ブラウザで知らないモードから legacy にもどすとき） ----
  const setModeImpl = (N, mode) => {
    if (!N || typeof N !== 'object') return { ok: false, code: 'NO_GAME', err: 'ゲームのデータがない' };
    if (typeof mode !== 'string' || !CI4M_MODES.includes(mode)) return { ok: false, code: 'BAD_ARGS', err: `知らないモード「${String(mode)}」。legacy・shadow・strict のどれか（${CI4M_LATER.join('・')} はのちの段で、この版では選べない）` };
    // 本体B-2a：strict への・strict からの切りかえは、試合の途中と試合の途中のセーブがあるときは断る（途中から作りなおす試合のモードがずれないように）
    { const cur = ci4mModeOf(N).mode; if ((mode === 'strict' || cur === 'strict') && mode !== cur) { let live = false; try { live = typeof PT !== 'undefined' && !!(PT && PT.live && !PT.live.done); } catch (e) { live = false; }
      if (live) return { ok: false, code: 'NOT_NOW', err: '試合の途中は strict に変えられない・strict から変えられない（試合が終わってから変える）' };
      if (N.ilSave) return { ok: false, code: 'NOT_NOW', err: '試合の途中のセーブ（イニングの頭から再開する記録）があるので、strict に変えられない・strict から変えられない（その試合を終えるか、その日を進めてから変える）' }; } }
    bind(N);
    const before0 = ci4mModeOf(N); if (mode === 'legacy') delete N.ci4Mode; else N.ci4Mode = mode;
    if (before0.mode !== mode || !before0.ok) { reset(); bindTo(N); }
    ST.curMode = mode;
    return { ok: true, before: before0.mode, mode, model: CI4SH_VER.model, note: mode === 'shadow' ? '1球ごとに新しい評価を裏で計算して記録する（記録はメモリだけで、セーブには入らない）。試合の結果・乱数・成績・1035 の判断は legacy と同じになるように作った（本体A の A-T3 で、2004 年・2011 年の1シーズンが同じことを確かめた）。次の試合から効く' : mode === 'strict' ? 'CPU と自分の球団の捕手AIが、ど真ん中（中央）を自動で要求・合意しない（投手の対案・首振りのあとの妥協・1035 の選びなおしも中央を外す）。監督が配球サインで中央を指定したときは投げる。投げた球が中央に入る失投は起こる。試合の結果が legacy と変わる。shadow の記録は取らない。次の試合から効く' : 'いまの 1035 FINAL だけ（新しい評価は計算しない）。次の試合から効く' };
  };
  // ---- 本体B-2a：「プレーの設定」から CI4 のモードを選ぶ窓（いまのモードに ✓。変えたら知らせる。断られたら理由を出す） ----
  const CI4G_MODE_SUB = { legacy: 'いまの捕手リードAI（1035 FINAL）だけ。モードを選んでいない前の版のセーブはこれ', shadow: '1035 FINAL のまま、新しい評価を横で計算して記録する（試合は legacy と同じ）', strict: '新しいゲームの初期値。ど真ん中（中央）を自動では要求・合意しない。監督の配球サインの中央と失投の中央は起こる。試合の結果は legacy と変わる' };
  const ci4gModePick = async function (sc, N, pick) {
    const m0 = ci4mModeOf(N), its = CI4M_MODES.map(k => ({ label: k, right: m0.ok && m0.mode === k ? '✓' : '', sub: CI4G_MODE_SUB[k] || '' }));
    const j = await pick.call(sc, 'CI4（捕手の新しい評価）のモード', its, { idx: Math.max(0, CI4M_MODES.indexOf(m0.ok ? m0.mode : 'legacy')), note: '次の試合から効く。strict に変える・strict から変えるのは、試合の途中と、試合の途中のセーブがあるときはできない。' });
    if (j < 0 || j >= CI4M_MODES.length) return;
    const r = setModeImpl(N, CI4M_MODES[j]);
    if (r && r.ok) { if (typeof sc.say === 'function') sc.say(`CI4 のモード：${r.mode}`); }
    else if (typeof sc.info === 'function') await sc.info('CI4（捕手の新しい評価）のモード', [String(r && r.err || '変えられなかった')]);
  };
  // ---- 画面：「プレーの設定」の説明の文に、いまの CI4 のモードを1行足す（表示だけ。題名・項目・順・戻り値は同じ） ----
  if (typeof gOptMenu === 'function') {
    const _gom = gOptMenu;
    gOptMenu = async function (sc, N) {
      if (!sc || typeof sc.pick !== 'function') return _gom.apply(this, arguments);
      // M7：知らないモードのときだけ、先に別の選択を出す（「プレーの設定」そのものは変えない）
      try {
        const m0 = ci4mModeOf(N);
        if (!m0.ok && N && typeof N === 'object') {
          const k = await sc.pick('CI4（捕手の新しい評価）のモード', [{ label: 'legacy にもどす', sub: 'いまの捕手リードAI（1035 FINAL）だけで進める' }, { label: 'そのまま', sub: 'このままでは試合を進められない' }], { note: String(m0.err).split('。ブラウザは')[0] + '。' });   // 本体A-4 D4(b)：この窓は「プレーの設定」を開いたときに出るので、開く案内は出さない
          if (k === 0) { const r = setModeImpl(N, 'legacy'); if (r && r.ok && typeof sc.say === 'function') sc.say('CI4 のモードを legacy にもどした'); }
        }
      } catch (e) { }
      const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), prev = sc.pick;
      sc.pick = function (title, items, o) {
        if (title === 'プレーの設定' && o && typeof o.note === 'string' && Array.isArray(items) && items.length >= 1) {
          // 本体B-2a：「もどる」の前に「CI4（捕手の新しい評価）のモード」を足す。選ばれたら選択を出して、この画面をもう一度出す。ほかの項目の番号は元の番号にもどす
          const self = this, at = items.length - 1, base = o.note;
          const noteNow = () => { let line = ''; try { const m = ci4mModeOf(N); line = `\n捕手の新しい評価（CI4）：${m.ok ? m.mode : '知らないモード（' + m.mode + '）'}`; } catch (e) { } return base + line; };
          const mine = () => { let m = { mode: '?' }; try { m = ci4mModeOf(N); } catch (e) { } return { label: 'CI4（捕手の新しい評価）のモード', right: m.ok ? m.mode : '知らない', sub: 'モードを選ぶ：legacy・shadow・strict（中央の要求の禁止）' }; };
          return (async () => {
            for (;;) {
              const its = items.slice(0, at).concat([mine()], items.slice(at));
              const k = await prev.call(self, title, its, Object.assign({}, o, { note: noteNow() }));
              if (k !== at) return k > at ? k - 1 : k;
              try { await ci4gModePick(self, N, prev); } catch (e) { }
            }
          })();
        }
        return prev.call(this, title, items, o);
      };
      try { return await _gom.apply(this, arguments); } finally { if (own) sc.pick = prev; else { try { delete sc.pick; } catch (e) { sc.pick = prev; } } }
    };
  }
  // ---- ヘッドレス・試験への口（読む関数は乱数・時計・セーブを変えない） ----
  const pct = (h, n, p) => { if (!n) return null; const want = Math.ceil(n * p); let c = 0; for (let i = 0; i <= TB; i++) { c += h[i]; if (c >= want) return i >= TB ? '>' + TB * 10 : i * 10 + 5; } return null; };
  const cp = o => JSON.parse(JSON.stringify(o));
  const summary = () => { const S = ST.sum, rate = (a, b) => b ? r5(a / b) : null;
    return { model: CI4SH_VER.model, depth: CI4SH_VER.depth, configHash: CFG_HASH, since: ST.since, seen: S.seen, n: S.n, err: S.err, lastErr: ST.lastErr, manual: S.manual, manualOther: S.manualOther,
      cons: S.cons, consReqN: S.consReqN, consSameReq: S.consSameReq, consSameReqRate: rate(S.consSameReq, S.consReqN),
      reqN: S.reqN, sameReq: S.sameReq, sameType: S.sameType, sameZone: S.sameZone, sameReqRate: rate(S.sameReq, S.reqN), sameTypeRate: rate(S.sameType, S.reqN), sameZoneRate: rate(S.sameZone, S.reqN),
      agrN: S.agrN, sameAgr: S.sameAgr, sameAgrRate: rate(S.sameAgr, S.agrN), depthChanged: S.d12, depthChangedRate: rate(S.d12, S.n),
      dqEdges: DQ.slice(0, -1), dq: S.dq.slice(), dqMean: rate(S.dqSum, S.reqN), dqAgr: S.dqAgr.slice(), dqAgrMean: rate(S.dqAgrSum, S.agrN), nodes: S.nodes, nodesPer: rate(S.nodes, S.n),
      timeUs: { n: S.tN, median: pct(S.tUs, S.tN, 0.5), p99: pct(S.tUs, S.tN, 0.99), max: S.tMax, bin: 10 },
      coverage: { evaluated: S.n, noN: S.noN, noNKind: cp(S.noNKind), byKind: cp(S.byKind), manual: S.manual, manualOther: S.manualOther, cons: S.cons, rebuilt: S.rebuilt, rebuiltDrop: S.rebuiltDrop, dupKey: S.dupKey,
        note: 'evaluated＝計算して記録した球。noN＝試合の文脈にセーブ（N）が無い試合（二軍・国際大会など）の球で、計算しない（読みこんでいるセーブが shadow のときに数える）。byKind＝試合の種類ごとの計算した球。手動（manual）と監督の指示（cons）の球は一致の割合から外す。rebuilt＝同じ試合を作りなおした回数（その試合の前の記録 rebuiltDrop 球を消した）。dupKey＝同じ1球の鍵で置きかえた数' },
      records: ST.live, cap: CI4SH_VER.cap, dropped: S.dropped, games: S.games,
      act: { n: S.actN, nul: S.actNull, typeMismatch: S.actMis, agrNull: S.agrNull, note: '本体B-1：react.act（着いた所の反応の6区分）・cAct を書いた球の数 n。nul＝実投球の球種の番号・区画が正しくない、typeMismatch＝番号の球種の名前が実投球と合わない、agrNull＝合意した狙いが無い（react.agr を書かない）' } };
  };
  const liveRecs = () => { const out = []; for (const e of ST.ring) if (e.dead == null) out.push(e); return out; };
  const recentGames = L => { const by = new Map(), order = [];
    for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; let g = by.get(e.gk);
      if (!g) { if (order.length >= 20) continue; g = { gk: e.gk, gid: e.rec.gid, kind: e.kind, y: e.rec.y, n: 0, reqN: 0, sameReq: 0, manual: 0, cons: 0, dqSum: 0, d12: 0 }; by.set(e.gk, g); order.push(g); }
      const x = e.x; g.n++; if (x.best !== x.best1) g.d12++; if (x.manual) g.manual++; else if (x.cons) g.cons++; else if (x.req >= 0) { g.reqN++; g.dqSum += x.dq; if (x.req === x.best) g.sameReq++; } }
    return order.reverse().map(g => ({ gid: g.gid, gk: g.gk, kind: g.kind, y: g.y, n: g.n, reqN: g.reqN, sameReq: g.sameReq, manual: g.manual, cons: g.cons, dqMean: g.reqN ? r5(g.dqSum / g.reqN) : null, depthChanged: g.d12 })); };
  var CI4SH_API = Object.freeze({
    VER: CI4SH_VER, MODES: CI4M_MODES, LATER: CI4M_LATER, configHash: CFG_HASH,
    modeOf: N => ci4mModeOf(N),
    setMode: (N, mode) => setModeImpl(N, mode),
    status: N => { const m = ci4mModeOf(N); return { mode: m.mode, modeOk: m.ok, modeError: m.ok ? undefined : m.err, inSave: !!(N && N.ci4Mode != null), modes: [...CI4M_MODES], later: [...CI4M_LATER], model: CI4SH_VER.model, configHash: CFG_HASH, records: ST.live, games: ST.sum.games }; },
    read: (A = {}) => {
      const lim = A.limit == null ? 50 : Number(A.limit); if (!Number.isInteger(lim) || lim < 1 || lim > 500) return { ok: false, code: 'BAD_ARGS', err: 'limit は 1〜500 の整数' };
      const L = liveRecs(), total = L.length; let off;
      if (A.offset == null) off = Math.max(0, total - lim); else { off = Number(A.offset); if (!Number.isInteger(off) || off < 0) return { ok: false, code: 'BAD_ARGS', err: 'offset は 0 以上の整数（古い方から数える）' }; }
      return { ok: true, summary: summary(), total, offset: off, limit: lim, records: cp(L.slice(off, off + lim).map(e => e.rec)), recentGames: recentGames(L),
        note: 'shadow の記録（メモリだけ・セーブに入らない。別のセーブを開くと消え、命令・1日の取り消しでもどる。ただし写しのあとで別のセーブを開いて記録が消えたときは、もどさずに空のまま〔要約も 0〕）。c は値−RE（小さいほど捕手によい）。dq＝1035 の要求の値−shadow の最良の値（同じ shadow の型で比べた差）。第A段は数を出すだけで、どちらがよいかは言わない' };
    },
    // 本体B-1 B1-4：1つの試合の記録（古い順・最初の lim 件の写し）。画面の「1球の記録」の表が使う
    game: (gk, lim) => {
      const n = lim == null ? 1000 : Number(lim); if (!Number.isInteger(n) || n < 1 || n > 1000) return { ok: false, code: 'BAD_ARGS', err: 'lim は 1〜1000 の整数' };
      if (gk == null || gk === '') return { ok: false, code: 'BAD_ARGS', err: 'gk（recentGames の試合の鍵）が無い' };
      const L = liveRecs().filter(e => e.gk === gk); return { ok: true, gk, total: L.length, limit: n, records: cp(L.slice(0, n).map(e => e.rec)) };
    },
    reset: () => { reset(); return { ok: true }; },
    // 記録の持ち主・取り消し（ヘッドレスの命令ごとの写し _snapAll・_restoreAll が呼ぶ）
    bind: N => ({ ok: true, cleared: bind(N) }),
    mark: () => { const m = mark(); try { if (typeof CI4G_TX !== 'undefined' && CI4G_TX) m.ci4g = CI4G_TX.mark(); } catch (e) { } return m; },   // 本体B-2a：中央の禁止の集計も写す
    rollback: (m, N) => { const r = rollback(m, N); try { if (m && m.ci4g && typeof CI4G_TX !== 'undefined' && CI4G_TX) CI4G_TX.rollback(m.ci4g); } catch (e) { } return r; },
    // 試験だけ（作った場面の評価。ゲームの状態にさわらない）
    _test: { view, evaluate, model, execOf, distOf, rowsAt, aggOf, term, leafOf, scatter, reactOf, hashOf, kindOf, K: CI4SH_K, K0: CI4SH_K0 }   // 本体B-1：evaluate(v, K) で係数を渡せる
  });
}
