// ============================================================================================
// CI4 本体B-2a：中央の要求の禁止（strict）。計画と合格の基準：deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md（組み立ての前に書いた）
// 下書き（B-1-3 の判定のあとで組み立てる。書いた時刻はファイルの保存の時刻を見ること）。
//  ・モード strict（N.ci4Mode。モードの一覧・画面・知らないモードの止め方は zzci4b）の試合で、監督の明示の指定が無い球
//    （policy.sign が無い・ピッチアウトでない）について、捕手の要求・上位4つ（妥協の候補）・投手の球・1035 の資格から
//    ど真ん中（z=4）を外す。全12球団の CPU と、自分の球団の捕手AIの自動の配球（おまかせ・自動采配）の両方。
//  ・1035 FINAL の凍結区間の文字は変えない。区間の外の leadOptions・leadDecision・leadCommit と、区間の中の duelPitchRank・
//    finalEligible を外から包む。どれも元を必ず1回、同じ引数で呼び、戻り値の形を変えない。元の例外はそのまま外へ出す。
//  ・乱数を引かない（RND・sRand・duelRandom・Math.random・lg.* を呼ばない）。元の関数が全部の候補の乱数を先に引くので、
//    legacy の乱数の使い方は変わらない。strict の選びなおしは、元が計算した値を同じ比べ方（同じ値は番号の小さい方）で選ぶ。
//  ・投げる処理（leadThrow・finalFlight・LEAD_ZONES）・物理・打者の反応は包まない。中央の失投は今までどおり起こる。
//  ・試合のモードは、その試合の最初の判断で1回だけ読み、試合の入れ物 st.g の WeakMap に置く（読む所は leadEnabled と同じ：
//    ctx.N、無ければ読みこんでいるセーブ）。試合の途中で変えても、その試合は最初のモードのまま。
//  ・集計はメモリだけ（セーブ・記録 N.plog・q.final1035・S.ai1035 に書かない）。手動の指定と実投球の中央は別に数える。
//  ・試験だけの旗 window.__CI4G_TEST_BIAS（真のとき、元の計算のあと・ガードの前に、中央の候補をいちばんよい値にする）。
//    本番の処理は旗を読むだけ。旗が無いときは何もしない。
//  ・B-2a-2（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md。審査 B2A-T15 の中の指摘1の直し）：1035 の次の球の計画
//    （凍結区間の中の finalForecast の内側の continuation と、その値を使う routeQ）からも中央を外す。strict の試合で監督の明示の指定が
//    無い判断のとき、元の finalForecast を、候補の一覧 o.targets の中央の項目を「元の continuation が自分で外す形」
//    （フォークの高め：t 'fk'・z 0。finalHigh(0) は真）に置きかえた写しの入れ物（Object.create(o) に targets だけ）で1回呼ぶ。
//    本体の計算（actual・target・cost）は区画の番号と持ち球から作り o.targets を読まないので、変わるのは計画と routeQ だけ。
//    元の o・o.targets は書きかえない。乱数を引かない。集計に計画の中央の数（planEndCenter・planRouteCenter）とガードの cont を足した。
//  ・B-2a-3（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md。審査 B2A2-T15 の軽の指摘2・3の直し。書いた時刻はファイルの保存の時刻を見ること）：
//    (1) strict の試合で、配球サインの区画が中央でない判断とピッチアウトの判断でも、次の球の計画を写しの入れ物で計算する（中央の配球サインと
//        監督の1球〔記録の計画は null〕は今までどおり）。今の球は監督の指定のまま（finalEligible は変えない）。数は guard.contM（手動）に分ける。
//    (2) strict の自動の判断で、比較モデル（各項単独）の候補 best[1]・best[2]・best[3] のどれかが中央のときだけ、その項の値（sequence・adapt・
//        strategy）を leadOptions と同じ式・同じ順番で計算しなおし（式の文はビルドの元の engine.js から写した）、中央を除いた最良に選びなおす。
//        raw は元の o.cost を読む（乱数の noise は raw に入っている。この計算は乱数を引かない）。自分の確かめ：中央をふくめて選んだ最良が元の
//        best[k] と同じでなければ、その項は best[0]（ガードのあとの中央でない第1候補）にし、guard.cmpMiss に数える（中央には戻さない）。
// ============================================================================================
const CI4G_VER = Object.freeze({ guard: 'ci4g-strict-3', plan: 'CI4_BODY_B2a3_PLAN' });
{
  const CEN = 4;
  const GM = new WeakMap();      // 試合の入れ物 st.g → strict か（真偽）
  const DI = new WeakMap();      // 判断 d → その判断でガードがしたこと（集計だけ）
  let CUR = null;                // いま計算中の判断（leadDecision の中だけ。同期の呼び出しなので1つ）
  let ERR = 0, LASTERR = null;
  const errG = e => { ERR++; LASTERR = String(e && e.message || e).slice(0, 200); };
  const bias = () => { try { return typeof window !== 'undefined' && window.__CI4G_TEST_BIAS === true; } catch (e) { return false; } };
  // ---- 試合のモード（leadEnabled と同じ所から読む） ----
  const saveOf = st => { const c = st && st.ctx; let N = c && c.N; if (!N || typeof N !== 'object') { try { N = typeof window !== 'undefined' && window.__game && window.__game.state ? window.__game.state.npb : null; } catch (e) { N = null; } } return N && typeof N === 'object' ? N : null; };
  const strictOf = st => {
    const g = st && st.g; if (!g || typeof g !== 'object') return false;
    let v = GM.get(g);
    if (v === undefined) { const m = ci4mModeOf(saveOf(st)); v = !!(m.ok && m.mode === 'strict'); GM.set(g, v); }
    return v;
  };
  const manualP = P => !!(P && (P.sign != null || P.pitchout || P.manualBall));
  // ---- B-2a-2：次の球の計画から中央を外す写しの候補の一覧（単体の試験から呼べるように、一覧だけを見る関数にする） ----
  const MASKZ = 0;   // 置きかえの区画：高め（finalHigh(0) が真）。フォークの高めは元の continuation が自分で外す
  function maskTargets(L) { const m = new Array(L.length); for (let i = 0; i < L.length; i++) { const a = L[i]; m[i] = a && a.z === CEN ? { t: 'fk', j: a.j, z: MASKZ, ci4gMask: 1 } : a; } return m; }
  // contOn：0＝写しを作らない、1＝自動の判断（監督の明示の指定なし）、2＝中央でない配球サイン・ピッチアウトの判断（B-2a-3。今の球は監督の指定のまま）
  const contOn = (st, o, policy) => { if (!(o && Array.isArray(o.targets) && st && st.g) || (st.g.final && st.g.final.legacy) || !strictOf(st)) return 0;
    const P = policy || {}; if (P.manualBall) return 0;   // 手で決めた1球は記録の計画が null（special）。元の処理が判断のあとで要求・合意をその球に置きかえる
    if (P.sign != null) return P.sign === CEN ? 0 : 2;     // 中央の配球サインは今までどおり（次の球も監督の中央の指定が続くことがある）
    if (P.pitchout) return 2;
    return o.override ? 0 : 1; };
  // ---- B-2a-3：比較モデル（各項単独）の候補 best[1..3]。下の項の値の式の文は、leadOptions（凍結区間の外。headless168 の engine.js 2782 行から）の文をそのまま写した ----
  function termBest(st, policy, o) {
    const { prof, pitcher, read, cnt, pair } = st, { b, s } = cnt, P = policy || {}, c = o.cost;
    const weights={form:0,fast:0,out:-prof.bold,inner:0,outer:0,change:0,read:0,live:0,prior:0,
      low:0,safe:0,signature:0,situation:.28,game:0,repeat:0};
    const sub=(1-prof.share)*prof.mastery;
    leadStyleTerms(st,prof.main,1-sub,weights);leadStyleTerms(st,prof.sub,sub,weights);
    if(st.duel?.g.flags.c){const x=st.duel;
      duelCounter(weights,prof.main,1-sub,x.obs,x.snapshot,pair,st.defense);duelCounter(weights,prof.sub,sub,x.obs,x.snapshot,pair,st.defense);}
    const last = read.n ? read.ring[(read.i + 11) % 12] : null, profLv = prof.level, stage = st.faced, seen = !!last, nPitch = pitcher.types.length;
    const fatigueEstimate = clamp((st.F.pc - 68) / 110 + .4 * (pair.misses - .30), 0, 1), leverage = st.close || st.bit === 7, late = st.inn >= 7;
    const chk = [-1, -1, -1], nc = [-1, -1, -1], mc = [Infinity, Infinity, Infinity], mn = [Infinity, Infinity, Infinity];
    for (let j = 0; j < nPitch; j++) {
      const t = pitcher.types[j], pref = j === 0 ? .45 : .55 / Math.max(1, nPitch - 1);
      const jp = j === 0, signature = j === (st.duel?.g.flags.c ? st.duel.publicSignature : pitcher.signature), command = pair.sensed[j];
      const tPred = ((read.types[t] || 0) + 2 * pref) / (Math.min(12, read.n) + 2);
      const follow = last ? (last.t === t ? 0 : 1) : 0;
      for (let z = 0; z < 13; z++) {
        const id = j * 13 + z, out = z >= 9, center = z === 4, low = z >= 6 && z <= 8 || z === 10, safe = !out && !center;
        const [film, obs] = st.est[id];
        const predicted = .68 * tPred + .32 * (read.zones[z] + .6) / (Math.min(12, read.n) + 7.8);
        const pBall=out?.73:.12;
        const nextValue=profLv>=5?((b<3?pBall*(jp?.009:-.003):0)+(s<2?(1-pBall)*(signature?-.010:.014):0)):0;
        const sequence=nextValue+(weights.change+(profLv>=5?.023:0))*(follow+(last&&low!==(last.z>=6&&last.z<=10)?.40:0))+
          (seen&&read.lastGood&&last.t===t?weights.repeat:0)-(weights.read+(profLv>=7?.055:0))*predicted;
        const adapt=-(weights.live+(profLv>=6?.045:0))*(obs-film)*(profLv===10?1.35:1)-
          weights.prior*(film-.34)+(stage>=2&&read.goodType===t?.022:0)+(stage>=3?.030*(follow-predicted):0)+
          (stage>=4?.028*fatigueEstimate*(command+(safe?.6:0)-predicted)+.019*(low&&leverage?1:0):0);
        const strategy=weights.situation*leadSituation(st,z,j)+weights.game*((stage===1?!signature:signature)?.68:0)+
          (profLv>=9&&late&&leverage&&!center?.014:0);
        if (P.sign != null && z !== P.sign || P.pitchout && P.sign == null && !out) continue;
        const raw = c[id], v = [raw + sequence, raw + adapt, raw + strategy];
        for (let k = 0; k < 3; k++) { if (v[k] < mc[k]) { mc[k] = v[k]; chk[k] = id; } if (!center && v[k] < mn[k]) { mn[k] = v[k]; nc[k] = id; } }
      }
    }
    return { chk, nc };
  }
  // strict の自動の判断で best[1..3] に中央があるときだけ選びなおす。cmpPre は試験の旗（biasLead）が o.cost を書きかえる前に項の値を計算する。
  // cmpApply はガード（guardLead）のあとに当てる。戻り値：0＝何もしない、1＝選びなおした、2＝自分の確かめでちがった項があった（その項は best[0]）
  const cenAt = (o, id) => id >= 0 && !!o.targets[id] && o.targets[id].z === CEN;
  function cmpPre(st, policy, o) { const B = o.best; if (!cenAt(o, B[1]) && !cenAt(o, B[2]) && !cenAt(o, B[3])) return null; return { was: [B[1], B[2], B[3]], r: termBest(st, policy, o) }; }
  function cmpApply(o, pre) {
    if (!pre) return 0; const B = o.best; let miss = 0;
    for (let k = 1; k <= 3; k++) { const w = pre.was[k - 1]; if (!cenAt(o, w)) continue; if (pre.r.chk[k - 1] !== w || pre.r.nc[k - 1] < 0) { miss = 1; B[k] = B[0]; } else B[k] = pre.r.nc[k - 1]; }
    return miss ? 2 : 1;
  }
  // ---- 選びなおし（単体の試験から呼べるように、入れ物 o だけを見る関数にする） ----
  // leadOptions の o：targets（{t,j,z}）・cost（元の値。小さいほどよい）・first・best・picks
  function pickLead(o) {
    const L = o.targets, c = o.cost, n = Math.min(L.length, c.length);
    let best = -1, min = Infinity; const top = [];
    for (let id = 0; id < n; id++) {
      if (!L[id] || L[id].z === CEN) continue;
      const raw = c[id]; if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;   // CI-114：数でない値は比べない
      if (raw < min) { min = raw; best = id; }
      if (top.length < 4 || raw < c[top[3]]) { let k = top.length; while (k && raw < c[top[k - 1]]) k--; top.splice(k, 0, id); if (top.length > 4) top.pop(); }
    }
    return { best, top };
  }
  // 要求の理由の種類（leadOptions の最後と同じ式。監督の指定が無いときだけ使う）
  function intentOf(st, policy, o, first) {
    const P = policy || {}, b = st.cnt.b, s = st.cnt.s, z = o.targets[first].z, rd = st.read, last = rd && rd.n ? rd.ring[(rd.i + 11) % 12] : null;
    return P.plan === 'low' ? 'low' : P.plan === 'zone' ? 'zone' : s === 2 && z >= 9 ? 'chase' : b >= 2 && z < 9 ? 'zone' : st.bit && st.outs < 2 && z >= 6 && z <= 8 ? 'ground' : last && o.targets[first].t !== last.t ? 'change' : 'edge';
  }
  function guardLead(st, policy, o) {
    const C = id => id >= 0 && o.targets[id] && o.targets[id].z === CEN, fc = C(o.first), pc = o.picks.some(C);
    if (!fc && !pc) return 0;
    const r = pickLead(o);
    if (r.best < 0) throw Error('CI4 strict：中央以外の候補が無い（候補の値が数でない・壊れたデータ）。中央には戻さない');
    if (fc) { o.first = r.best; o.best[0] = r.best; o.intent = intentOf(st, policy, o, r.best); }
    o.picks = r.top;
    return (fc ? 1 : 0) | (pc ? 2 : 0);
  }
  // duelPitchRank の値 scores（大きいほどよい）。n は球種の数
  function pickDuel(scores, n) {
    let best = -1, bs = -Infinity;
    for (let id = 0; id < n * 13; id++) { if (id % 13 === CEN) continue; const v = scores[id]; if (typeof v !== 'number' || !Number.isFinite(v)) continue; if (v > bs) { bs = v; best = id; } }
    return best;
  }
  // 試験の旗：中央をいちばんよい値にする（元の計算のあと・ガードの前）
  function biasLead(o) {
    const L = o.targets, c = o.cost; let min = Infinity; for (let id = 0; id < L.length; id++) if (Number.isFinite(c[id]) && c[id] < min) min = c[id];
    const cen = []; for (let id = 0; id < L.length; id++) if (L[id] && L[id].z === CEN) { c[id] = min - 0.5 - 0.001 * cen.length; cen.push(id); }
    if (!cen.length) return; o.first = cen[0]; o.best[0] = cen[0];
    const rest = o.picks.filter(id => !cen.includes(id)); o.picks = cen.concat(rest).slice(0, 4);
  }
  function biasDuel(scores, n) { let mx = -Infinity; for (let id = 0; id < n * 13; id++) if (Number.isFinite(scores[id]) && scores[id] > mx) mx = scores[id]; let b = -1; for (let j = 0; j < n; j++) { const id = j * 13 + CEN; scores[id] = mx + 5 - 0.001 * j; if (b < 0) b = id; } return b; }
  // 1035 の資格の包みの決め方（単体の試験から呼べるように、元の答え r を受けとる関数にする）：元が「よくない」・監督の指定のときは元のまま。strict の試合で中央なら「よくない」
  const eligOut = (r, st, o, id, policy) => { if (!r || manualP(policy)) return r; const a = o && o.targets && o.targets[id]; return a && a.z === CEN && strictOf(st) ? false : r; };
  // ---- 包む ----
  if (typeof leadOptions === 'function') {
    const _lo = leadOptions;
    leadOptions = function (st, policy, seed, rates) {
      const o = _lo.apply(this, arguments);
      if (!o || o.override) return o;                                   // 監督の配球サイン・ピッチアウトは変えない
      const pre = !manualP(policy) && strictOf(st) ? cmpPre(st, policy, o) : null;   // B-2a-3：比較モデルの候補の項の値（試験の旗の前に）
      if (bias()) biasLead(o);
      if (manualP(policy)) return o;
      if (CUR) { CUR.rawFirst = o.first; CUR.rawZ = o.targets[o.first] ? o.targets[o.first].z : null; }   // ガードの前の第1候補（legacy でも数える）
      if (!strictOf(st)) return o;
      const k = guardLead(st, policy, o);
      if (CUR && k) { if (k & 1) CUR.lead++; if (k & 2) CUR.picks++; }
      const m = cmpApply(o, pre);   // B-2a-3：比較モデルの候補（ガードのあとの best[0] は中央でない）
      if (CUR && m) { CUR.cmp++; if (m === 2) CUR.cmpMiss++; }
      return o;
    };
  }
  if (typeof duelPitchRank === 'function') {
    const _dp = duelPitchRank;
    duelPitchRank = function (state, style, s, publicB, outPrior, last, policy, seed, scores) {
      let best = _dp.apply(this, arguments);
      if (manualP(policy) || !scores || !state || !state.types) return best;
      const n = state.types.length;
      if (bias()) best = biasDuel(scores, n);
      const st = CUR && CUR.st;
      if (!st || !strictOf(st) || best < 0 || best % 13 !== CEN) return best;
      const b = pickDuel(scores, n);
      if (b < 0) throw Error('CI4 strict：投手の球に中央以外の候補が無い（値が数でない・壊れたデータ）。中央には戻さない');
      CUR.duel++;
      return b;
    };
  }
  // B-2a-2：strict の自動の判断では、次の球の計画（continuation・routeQ）を中央抜きで計算する（上の maskTargets）。
  // 試験の旗：1035 の期待損失（finalForecast の target の 9 番目）でも中央をいちばん小さくする（CI-107。旗が無いときは何もしない）
  if (typeof finalForecast === 'function') {
    const _ff = finalForecast;
    if (typeof finalHigh !== 'function' || finalHigh(MASKZ) !== true) throw Error('CI4 strict：次の球の計画から中央を外す形（フォークの高め）が使えない（finalHigh）');
    finalForecast = function (st, o, rates, policy) {
      let w;
      const ck = contOn(st, o, policy);
      if (ck) { const o2 = Object.create(o); o2.targets = maskTargets(o.targets); w = _ff.call(this, st, o2, rates, policy); if (CUR) { if (ck === 1) CUR.cont++; else CUR.contM++; } }   // B-2a-2・B-2a-3：計画から中央を外す
      else w = _ff.apply(this, arguments);
      if (bias() && w && w.target && o && o.targets && !o.override) { const T = w.target, L = o.targets; let mn = Infinity; for (let i = 0; i < L.length; i++) if (Number.isFinite(T[i * 10 + 9]) && T[i * 10 + 9] < mn) mn = T[i * 10 + 9];
        if (Number.isFinite(mn)) for (let i = 0; i < L.length; i++) if (L[i] && L[i].z === CEN) T[i * 10 + 9] = mn - 0.01; }
      return w;
    };
  }
  if (typeof finalEligible === 'function') {
    const _fe = finalEligible;
    finalEligible = function (st, o, f, id, policy) {
      const r = _fe.apply(this, arguments), x = eligOut(r, st, o, id, policy);
      if (x !== r && CUR) CUR.elig++;
      return x;
    };
  }
  if (typeof leadDecision === 'function') {
    const _ld = leadDecision;
    leadDecision = function (st, policy, seed, rates) {
      const prev = CUR, c = { st, lead: 0, picks: 0, duel: 0, elig: 0, cont: 0, contM: 0, cmp: 0, cmpMiss: 0, rawFirst: -1, rawZ: null };
      CUR = c; let d;
      try { d = _ld.apply(this, arguments); } finally { CUR = prev; }
      c.st = null;
      if (d && typeof d === 'object') DI.set(d, c);
      return d;
    };
  }
  // ---- 集計（メモリだけ。試合の鍵ごとに持ち、同じ試合を作りなおしたら数えなおす） ----
  const KF = ['n', 'req', 'agr', 'alt', 'top', 'act', 'actN', 'off', 'offN', 'aReq', 'aBest', 'c02', 'xr', 'gLead', 'gPicks', 'gDuel', 'gElig', 'rawC', 'pN', 'pEnd', 'pRteN', 'pRte', 'gCont', 'gContM', 'gCmp', 'gCmpMiss', 'cpN', 'cpEnd', 'cpRteN', 'cpRte'];   // B-2a-3：gContM・gCmp・gCmpMiss、cp*＝中央の配球サインの判断の計画（sign の中の数）
  const NK = KF.length, CLS = ['auto', 'sign', 'manualBall', 'ibb', 'pitchout'];
  const XR = /^(count_02_center_exception|safe_threeball_center_exception|safe_center_weak_exception)$/;
  const freshV = () => ({ c: CLS.map(() => new Float64Array(NK)), cnt: Array.from({ length: 12 }, () => [0, 0, 0, 0]), sty: Array.from({ length: 14 }, () => [0, 0, 0]), side: { L: [0, 0, 0], R: [0, 0, 0] },
    sit: { s2: [0, 0, 0], late: [0, 0, 0], l30: [0, 0, 0], b3: [0, 0, 0] }, team: {}, pa3: 0, bb3: 0, pit: new Set(), cat: new Set() });
  const TOT = { vs: { strict: freshV(), other: freshV() }, games: 0, kinds: {}, flags: {}, modes: {}, rebuilt: 0, keep: 32, since: null };
  const OPEN = new Map();        // 試合の鍵 → { v, kind, flags }（最近の試合だけ。古い物は TOT に足して消す）
  const GG = new WeakMap();      // 試合の入れ物 → OPEN の鍵
  let SEQ = 0;
  const addV = (A, B) => { for (let i = 0; i < CLS.length; i++) for (let k = 0; k < NK; k++) A.c[i][k] += B.c[i][k];
    for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) A.cnt[i][k] += B.cnt[i][k]; for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++) A.sty[i][k] += B.sty[i][k];
    for (const s of ['L', 'R']) for (let k = 0; k < 3; k++) A.side[s][k] += B.side[s][k]; for (const s of Object.keys(A.sit)) for (let k = 0; k < 3; k++) A.sit[s][k] += B.sit[s][k];
    for (const [t, a] of Object.entries(B.team)) { const x = A.team[t] || (A.team[t] = [0, 0, 0]); for (let k = 0; k < 3; k++) x[k] += a[k]; }
    A.pa3 += B.pa3; A.bb3 += B.bb3; for (const p of B.pit) A.pit.add(p); for (const p of B.cat) A.cat.add(p); };
  const mOf = G => G.strict ? 'strict' : 'other';   // 集計は strict の試合とそれ以外の試合に分けて持つ（モードを変えても混ざらない）
  const closeOld = () => { while (OPEN.size > TOT.keep) { const [k, G] = OPEN.entries().next().value; addV(TOT.vs[mOf(G)], G.v); OPEN.delete(k); } };
  const kindOf = st => { try { const c = typeof TM_CUR !== 'undefined' ? TM_CUR : null; const k = (c && c.kind) || (st && st.ctx && st.ctx.kind); return (st && st.ctx && st.ctx.N ? '' : 'noN:') + (k == null || k === '' ? '?' : String(k)); } catch (e) { return '?'; } };
  const flagsOf = st => { try { const f = st.duel && st.duel.g && st.duel.g.flags; return f ? `b${f.b ? 3 : 2}p${f.p ? 3 : 2}c${f.c ? 3 : 2}` : 'duelOff'; } catch (e) { return '?'; } };
  function gameOf(st) {
    const g = st.g; let k = GG.get(g); if (k && OPEN.has(k)) return OPEN.get(k);
    const fin = g.final, cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null;
    const fk = fin && fin.key != null && fin.key !== '' ? 'k:' + String(fin.key) : '', gd = cur && cur.gid ? String(cur.gid) : '';
    k = fk || gd ? fk + (gd ? '#' + gd : '') : 's:' + (++SEQ);
    const G = { v: freshV(), kind: kindOf(st), flags: flagsOf(st), strict: strictOf(st) };
    if (OPEN.has(k)) { OPEN.delete(k); TOT.rebuilt++; } else { TOT.games++; TOT.kinds[G.kind] = (TOT.kinds[G.kind] || 0) + 1; TOT.flags[G.flags] = (TOT.flags[G.flags] || 0) + 1; const mk = G.strict ? 'strict' : 'other'; TOT.modes[mk] = (TOT.modes[mk] || 0) + 1; }
    OPEN.set(k, G); GG.set(g, k); closeOld(); if (!TOT.since) TOT.since = k;
    return G;
  }
  const isC = a => !!(a && a.z === CEN);
  function count(st, q, d, ret, policy, pre) {
    if (!st || !st.g || !d || !q) return;
    const G = gameOf(st), V = G.v, P = policy || {};
    const cls = q.ibb || d.reason === 'ibb' ? 3 : P.manualBall ? 2 : P.sign != null ? 1 : P.pitchout ? 4 : 0, a = V.c[cls], info = DI.get(d) || null, A = d.audit || null;
    a[0]++; if (isC(d.initial)) a[1]++; if (isC(d.agreed)) a[2]++; if (isC(d.alternate)) a[3]++; if (isC(d.pitcherTop)) a[4]++;
    if (Number.isInteger(q.z)) { a[6]++; if (q.z === CEN) a[5]++; if (d.agreed && d.agreed.z !== CEN) { a[8]++; if (q.z === CEN) a[7]++; } }
    if (A && st.pitcher && Array.isArray(st.pitcher.targets)) { const T = st.pitcher.targets; if (Number.isInteger(A.requested) && isC(T[A.requested])) a[9]++; if (Number.isInteger(A.best) && isC(T[A.best])) a[10]++; if (A.exception === 'CENTER-02') a[11]++;
      for (const r of [].concat(A.reason || [], A.agreement || [])) if (r && XR.test(String(r.code || ''))) { a[12]++; break; } }
    if (info) { if (info.lead) a[13]++; if (info.picks) a[14]++; if (info.duel) a[15]++; if (info.elig) a[16]++; if (info.rawZ === CEN) a[17]++; if (info.cont) a[22]++; if (info.contM) a[23]++; if (info.cmp) a[24]++; if (info.cmpMiss) a[25]++; }
    const PL = A && A.plan;   // B-2a-2：記録の次の球の計画（終わりの球 endZ・分岐 routes の [b, s, 球種×13＋区画, 値]）
    if (PL && typeof PL === 'object') { const cs = cls === 1 && P.sign === CEN; a[18]++; if (cs) a[26]++; if (PL.endZ === CEN) { a[19]++; if (cs) a[27]++; }
      if (Array.isArray(PL.routes)) for (const r of PL.routes) { if (!Array.isArray(r)) continue; a[20]++; if (cs) a[28]++; if (Number.isInteger(r[2]) && r[2] % 13 === CEN) { a[21]++; if (cs) a[29]++; } } }
    if (cls === 0) {
      const ri = isC(d.initial) ? 1 : 0, ra = isC(d.agreed) ? 1 : 0, ci = Math.max(0, Math.min(11, pre.b * 3 + pre.s));
      const c = V.cnt[ci]; c[0]++; c[1] += ri; c[2] += ra; if (q.z === CEN) c[3]++;
      const sy = st.prof && Number.isInteger(st.prof.main) && st.prof.main >= 0 && st.prof.main < 14 ? V.sty[st.prof.main] : null; if (sy) { sy[0]++; sy[1] += ri; sy[2] += ra; }
      const sd = V.side[st.side === 'L' ? 'L' : 'R']; sd[0]++; sd[1] += ri; sd[2] += ra;
      const add3 = x => { x[0]++; x[1] += ri; x[2] += ra; };
      if (pre.s === 2) add3(V.sit.s2); if (st.inn >= 7 && st.close) add3(V.sit.late); if (st.bit === 7 && pre.b === 3 && pre.s === 0) add3(V.sit.l30); if (pre.b === 3) add3(V.sit.b3);
      const tid = st.F && st.F.T && st.F.T.id != null ? String(st.F.T.id) : '?'; add3(V.team[tid] || (V.team[tid] = [0, 0, 0]));
      if (st.p && st.p.id != null) V.pit.add(st.p.id); if (st.cid) V.cat.add(st.cid);
    }
    if (cls !== 3 && pre.b === 3 && ret && ret.r && ret.r.c) { V.pa3++; if (ret.r.c === 'BB') V.bb3++; }
  }
  if (typeof leadCommit === 'function') {
    const _lc = leadCommit;
    leadCommit = function (st, q, d, ret, policy) {
      const pre = st && st.cnt ? { b: st.cnt.b | 0, s: st.cnt.s | 0 } : { b: 0, s: 0 };
      const out = _lc.apply(this, arguments);
      try { count(st, q, d, ret, policy, pre); } catch (e) { errG(e); }
      return out;
    };
  }
  // ---- 写しともどし（ヘッドレスの命令ごとの写しは zzci4b の CI4SH_API.mark・rollback から、ブラウザの1日の写しは bp4TxSnap・bp4TxRestore から） ----
  const cpV = v => ({ c: v.c.map(x => Float64Array.from(x)), cnt: v.cnt.map(x => x.slice()), sty: v.sty.map(x => x.slice()), side: { L: v.side.L.slice(), R: v.side.R.slice() },
    sit: Object.fromEntries(Object.entries(v.sit).map(([k, x]) => [k, x.slice()])), team: Object.fromEntries(Object.entries(v.team).map(([k, x]) => [k, x.slice()])), pa3: v.pa3, bb3: v.bb3, pit: new Set(v.pit), cat: new Set(v.cat) });
  const gMark = () => ({ ci4g: 1, tot: { vs: { strict: cpV(TOT.vs.strict), other: cpV(TOT.vs.other) }, games: TOT.games, kinds: { ...TOT.kinds }, flags: { ...TOT.flags }, modes: { ...TOT.modes }, rebuilt: TOT.rebuilt, since: TOT.since }, open: [...OPEN.entries()].map(([k, G]) => [k, { v: cpV(G.v), kind: G.kind, flags: G.flags, strict: G.strict }]), seq: SEQ, err: ERR });
  const gRollback = m => { if (!m || m.ci4g !== 1) return false; const t = m.tot; TOT.vs = { strict: cpV(t.vs.strict), other: cpV(t.vs.other) }; TOT.games = t.games; TOT.kinds = { ...t.kinds }; TOT.flags = { ...t.flags }; TOT.modes = { ...t.modes }; TOT.rebuilt = t.rebuilt; TOT.since = t.since;
    OPEN.clear(); for (const [k, G] of m.open) OPEN.set(k, { v: cpV(G.v), kind: G.kind, flags: G.flags, strict: G.strict }); SEQ = m.seq; return true; };
  var CI4G_TX = Object.freeze({ mark: gMark, rollback: gRollback });
  if (typeof bp4TxSnap === 'function' && typeof bp4TxRestore === 'function') {
    const _ts = bp4TxSnap, _tr = bp4TxRestore;
    bp4TxSnap = function (g) { const s = _ts.apply(this, arguments); try { if (s && typeof s === 'object') s.ci4g = gMark(); } catch (e) { } return s; };
    bp4TxRestore = function (g, snap) { const r = _tr.apply(this, arguments); try { if (snap && snap.ci4g) gRollback(snap.ci4g); } catch (e) { errG(e); } return r; };
  }
  const reset = () => { TOT.vs = { strict: freshV(), other: freshV() }; TOT.games = 0; TOT.kinds = {}; TOT.flags = {}; TOT.modes = {}; TOT.rebuilt = 0; TOT.since = null; OPEN.clear(); SEQ = 0; ERR = 0; LASTERR = null; };
  // ---- 読む口（ヘッドレスの getCi4Guard・画面の表） ----
  const SELS = ['all', 'strict', 'other'];
  const summary = sel => {
    const V = freshV(); for (const m of ['strict', 'other']) if (sel === 'all' || sel === m) addV(V, TOT.vs[m]); for (const G of OPEN.values()) if (sel === 'all' || sel === mOf(G)) addV(V, G.v);
    const cls = {}; CLS.forEach((nm, i) => { const o = {}; KF.forEach((k, j) => { o[k] = V.c[i][j]; }); cls[nm] = o; });
    const A = cls.auto, rate = (k, n) => n ? Math.round(k / n * 1e6) / 1e6 : null;
    return { ver: CI4G_VER, sel, games: TOT.games, rebuilt: TOT.rebuilt, kinds: { ...TOT.kinds }, flags: { ...TOT.flags }, modes: { ...TOT.modes }, err: ERR, lastErr: LASTERR,
      cls, auto: { n: A.n, reqCenter: A.req, agrCenter: A.agr, altCenter: A.alt, pitcherTopCenter: A.top, auditReqCenter: A.aReq, auditBestCenter: A.aBest, center02: A.c02, centerReason: A.xr,
        reqRate: rate(A.req, A.n), agrRate: rate(A.agr, A.n), actCenter: A.act, actN: A.actN, actRate: rate(A.act, A.actN), offToCenter: A.off, offN: A.offN, offRate: rate(A.off, A.offN),
        planN: A.pN, planEndCenter: A.pEnd, planRouteN: A.pRteN, planRouteCenter: A.pRte,
        guard: { lead: A.gLead, picks: A.gPicks, duel: A.gDuel, elig: A.gElig, cont: A.gCont, cmp: A.gCmp, cmpMiss: A.gCmpMiss, rawCenter: A.rawC } },
      manual: { signN: cls.sign.n, signReqCenter: cls.sign.req, signAgrCenter: cls.sign.agr, ballN: cls.manualBall.n, ballCenter: cls.manualBall.agr,
        signContM: cls.sign.gContM, pitchoutN: cls.pitchout.n, pitchoutContM: cls.pitchout.gContM,
        signOffPlanN: cls.sign.pN - cls.sign.cpN, signOffPlanEndCenter: cls.sign.pEnd - cls.sign.cpEnd, signOffPlanRouteN: cls.sign.pRteN - cls.sign.cpRteN, signOffPlanRouteCenter: cls.sign.pRte - cls.sign.cpRte,
        signCenPlanN: cls.sign.cpN, signCenPlanEndCenter: cls.sign.cpEnd, signCenPlanRouteN: cls.sign.cpRteN, signCenPlanRouteCenter: cls.sign.cpRte,
        pitchoutPlanN: cls.pitchout.pN, pitchoutPlanEndCenter: cls.pitchout.pEnd, pitchoutPlanRouteN: cls.pitchout.pRteN, pitchoutPlanRouteCenter: cls.pitchout.pRte },
      byCount: V.cnt.map((x, i) => ({ count: ((i / 3) | 0) + '-' + (i % 3), n: x[0], req: x[1], agr: x[2], act: x[3] })),
      byStyle: V.sty.map((x, i) => ({ style: i, name: typeof LEAD_STYLES !== 'undefined' && LEAD_STYLES[i] ? LEAD_STYLES[i][0] : String(i), n: x[0], req: x[1], agr: x[2] })),
      bySide: { L: V.side.L.slice(), R: V.side.R.slice() }, bySit: Object.fromEntries(Object.entries(V.sit).map(([k, x]) => [k, x.slice()])), byTeam: Object.fromEntries(Object.entries(V.team).map(([k, x]) => [k, x.slice()])),
      threeBall: { pa: V.pa3, bb: V.bb3, rate: rate(V.bb3, V.pa3) }, pitchers: V.pit.size, catchers: V.cat.size,
      note: '中央の禁止（strict）の集計。この起動のあいだに処理した試合の球だけ（メモリだけ。セーブに入らない。命令・1日の取り消しでもどる）。sel＝数えた試合（all＝全部、strict＝strict の試合だけ、other＝それ以外の試合だけ。games・kinds・flags・rebuilt はモードによらない全部の試合の数で、modes がモードごとの試合の数）。auto＝監督の明示の指定が無い球（CPU と自分の球団の捕手AI）。sign＝監督の配球サイン、manualBall＝手で決めた1球、ibb＝申告敬遠、pitchout＝ピッチアウト。req＝要求、agr＝合意、alt＝投手の対案、top＝投手が先に出したかった球、act＝実投球、off＝中央でない合意から中央に入った球、aReq・aBest＝1035 の監査の要求・最良、c02＝1035 の例外の印 CENTER-02、xr＝中央の例外の理由の文、guard＝ガードの働きの数（lead＝第1候補が中央だったので選びなおした判断、picks＝上位4つに中央があったので作りなおした判断、duel＝投手の考えの第1が中央だった判断、elig＝1035 の資格で中央の候補を外した判断〔1035 が中央を選ぶつもりだったとは限らない〕、cont＝次の球の計画を中央抜きで計算した判断）、rawCenter＝ガードの前の第1候補が中央だった判断、planN・planEndCenter＝記録の次の球の計画の数と終わりの球が中央の数、planRouteN・planRouteCenter＝計画の分岐の候補の数と中央の数' };
  };
  var CI4G_API = Object.freeze({ VER: CI4G_VER, read: (A = {}) => { const sel = A && A.mode != null ? A.mode : 'all'; if (!SELS.includes(sel)) return { ok: false, code: 'BAD_ARGS', err: `mode は ${SELS.join('・')} のどれか（strict＝strict の試合だけ、other＝それ以外の試合だけ）` }; return { ok: true, ...summary(sel) }; }, reset: () => { reset(); return { ok: true }; }, keep: k => { if (Number.isInteger(k) && k >= 1 && k <= 512) TOT.keep = k; return TOT.keep; },
    _test: { pickLead, pickDuel, intentOf, guardLead, biasLead, biasDuel, strictOf, eligOut, manualP, maskTargets, contOn, MASKZ, termBest, cmpPre, cmpApply } });
}
