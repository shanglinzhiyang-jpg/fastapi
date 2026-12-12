'use strict';
/* 納品130：複数条件同時達成AI（キャンペーン）
 *
 * いくつもの条件（チームの成績・打者・投手・連続記録・起用）を、期間の残りの試合から逆算して、
 * 本物のエンジンの試行（headless-trial.js の trialRun：写しから1試合を、決めた乱数の種で進める）の中から選んで確定する。
 *  - 試合の結果・成績を直接書かない。能力・確率・乱数の使い方・1035・CI4・PRG2・物理は変えない（種を変えて出た結果から選ぶだけ）
 *  - HARD の条件を破る候補（または、この先 HARD を満たせなくなる候補）は確定しない。HARD は勝手にゆるめない
 *  - 確定した試合は変えない。探索の候補は試行の写しの中だけにある
 *  - 区切り（チェックポイント）を原子的に書く。止めて別のプロセスで再開しても、続けて動かしたときと同じ結果になる
 *    （試行の種は campaign の種・試合の番号・試行の番号だけで決まり、判断は確定した状態と試行の記録だけで決まる。時間・メモリは止める時だけに使う）
 * 納品130b：探索の版（spec.searchVersion）。2（新しいキャンペーンの既定）＝出場の見こみ・段ごとの許し幅・この試合でもう1回試す値打ち（EI）で止める。
 *   1＝納品130a と同じ探索（searchVersion の無い古い campaign.json は 1 として再開する）。単純探索（naive）はどちらでも同じ。
 *   版 2 の率の条件は、この試合のあとの通算が範囲に入る・近づく試行を「ほしい出来事を持つ」とし、HARD・HIGH の率・連続の条件は、それを持つ候補が出るまで（上限まで）探す。
 *   版 2 の先の試合の見こみは、いまの試合が上限まで使ったあとに残る予算だけをあてにする。
 *   版 2 は、HARD・HIGH の条件の見こみが 0.5 より小さい間は、その条件のほしい出来事を持つ候補が出るまで（上限まで）探す。
 *   版 2 は、試行の中で条件の選手がけがをし、休むことが確かな試合を引くと満たせなくなる候補を、その条件を破ったものとして扱う。
 * 試合の記録の読み方：自分の試合のログ（S.log）・通算成績の差（S.bs / S.ps / S.st）・打席ごとの記録（apaHook を外から包む。読むだけ）・先発の打順と守備（mgrPrep を外から包む。読むだけ）。
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
module.exports = function installCampaign(DotHeadless, HeadlessError) {
  const P = DotHeadless.prototype, VERSION = 'campaign-1.0', FORMAT = 'DOT-NPB campaign';
  const num = (v, d = 0) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : d);
  const bad = (code, msg, detail) => { const e = new HeadlessError(code, msg); if (detail !== undefined) e.detail = detail; return e; };
  const TIERS = ['HARD', 'HIGH', 'NORMAL', 'SOFT'], INF = Infinity;
  const fnv = s => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  const MBf = b => Math.round(b / 104857.6) / 10;
  /* 時計：決まった結果のモード（det）では Date がゲームの状態の時計なので、キャンペーンは使わない（時間は process.hrtime・日時は本物の Date） */
  const nowMs = () => Number(process.hrtime.bigint() / 1000000n);
  const r4 = v => (Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : v);
  const ncdf = x => { if (x === INF) return 1; if (x === -INF) return 0; if (!Number.isFinite(x)) return 0.5; const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804014327 * Math.exp(-x * x / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; };
  /* k 個の標準正規の最大の平均 e(k)・分散 v(k)（数表を対数で補間） */
  const EK = [[1, 0, 1], [2, 0.5642, 0.6817], [3, 0.8463, 0.5595], [5, 1.1630, 0.4475], [10, 1.5388, 0.3443], [20, 1.8675, 0.2748], [50, 2.2491, 0.2180], [100, 2.5076, 0.1891], [200, 2.7460, 0.1660], [500, 3.0367, 0.1418], [1000, 3.2414, 0.1280], [5000, 3.6, 0.105]];
  const ekv = k => { if (!(k > 1)) return [0, 1]; for (let i = 1; i < EK.length; i++) if (k <= EK[i][0]) { const a = EK[i - 1], b = EK[i], t = (Math.log(k) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0])); return [a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]; } const z = EK[EK.length - 1]; return [z[1], z[2]]; };

  // ---------------------------------------------------------------------------------------------
  //  条件の種類（数・率・連続記録・起用・順位）。max は1試合の上限（不可能の判定に使う。実際より大きめ＝安全側）
  // ---------------------------------------------------------------------------------------------
  const BAT = { G: ['G', 1], PA: ['PA', 13], AB: ['AB', 13], H: ['H', 13], '2B': ['D', 13], '3B': ['T', 13], HR: ['HR', 13], RBI: ['RBI', 52], R: ['R', 13], BB: ['BB', 13], K: ['K', 13], SB: ['SB', 13], CS: ['CS', 13], SF: ['SF', 13], SH: ['SH', 13], GIDP: ['DP', 13], HBP: ['HBP', 13], RAB: ['RAB', 13], RH: ['RH', 13], grandSlam: ['GS', 13] };
  const BAT_D = { TB: 52, multiHit: 1, multiHR: 1, hitGame: 1 };
  const PIT = { G: ['G', 1], GS: ['GS', 1], W: ['W', 1], L: ['L', 1], SV: ['SV', 1], HLD: ['HLD', 1], OUT: ['OUT', 60], K: ['K', 60], BB: ['BB', 99], H: ['H', 99], HR: ['HR', 99], R: ['R', 99], ER: ['ER', 99], HBP: ['HBP', 99], BF: ['BF', 150], CG: ['CG', 1], SHO: ['SHO', 1], QS: ['QS', 1] };
  const TEAM = { games: 1, W: 1, L: 1, D: 1, RS: 99, RA: 99, HR: 20, H: 60, AB: 99, BB: 40, K: 60, SB: 20, ER: 99, OUT: 60, shutoutW: 1, shutoutL: 1, comebackW: 1, comebackL: 1, walkoffW: 1, walkoffL: 1, blowoutW: 1, blowoutL: 1, grandSlam: 10 };
  /* 率：部分の和 Σ s·n/d。n・d の名前は rv() で読む。cap は n ≤ cap·d（なければ上限なし）。nm・dm は1試合の上限 */
  const RATE = {
    team: { winPct: { p: [['W', 'WL', 1]], lim: [0, 1] }, AVG: { p: [['H', 'AB', 1]], lim: [0, 1] }, ERA: { p: [['ER', 'OUT', 27]], lim: [0, INF] } },
    batter: { AVG: { p: [['H', 'AB', 1]], lim: [0, 1] }, OBP: { p: [['OB', 'OBD', 1]], lim: [0, 1] }, SLG: { p: [['TB', 'AB', 1]], lim: [0, 4] }, OPS: { p: [['OB', 'OBD', 1], ['TB', 'AB', 1]], lim: [0, 5] }, RISP: { p: [['RH', 'RAB', 1]], lim: [0, 1] } },
    pitcher: { ERA: { p: [['ER', 'OUT', 27]], lim: [0, INF] }, WHIP: { p: [['BBH', 'OUT', 3]], lim: [0, INF] } } };
  const RCAP = { W: ['WL', 1, 1], H: ['AB', 1, 60], OB: ['OBD', 1, 13], TB: ['AB', 4, 52], RH: ['RAB', 1, 13] }; /* n: [d の名前, cap, 1試合の n の上限] */
  const DMAX = { WL: 1, AB: 99, OBD: 13, RAB: 13, OUT: 60 };
  const STREAK = { team: ['winStreak', 'loseStreak', 'shutoutLStreak', 'shutoutWStreak'], batter: ['hitlessPA', 'hitlessAB', 'hitsAB', 'hrPA', 'kPA', 'hitGames', 'playedGames'], pitcher: ['consecK', 'scorelessOuts'] };
  const UMAX = { hitlessPA: 13, hitlessAB: 13, hitsAB: 13, hrPA: 13, kPA: 13, consecK: 150, scorelessOuts: 60 }; /* 1試合の単位の上限（打席・打数・対戦打者・アウト）。試合単位の連続は 1 */
  const USAGE = ['slot', 'pos', 'start', 'appear', 'sub', 'ph', 'firstTeam', 'farm', 'closer', 'rotation'];
  const POS = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'OF', 'DH', 'P'];
  const OPS_ = { '>=': 'ge', ge: 'ge', min: 'ge', atLeast: 'ge', '<=': 'le', le: 'le', max: 'le', atMost: 'le', '==': 'eq', '=': 'eq', eq: 'eq', exact: 'eq', range: 'range', between: 'range', none: 'none', never: 'none', prohibit: 'none', every: 'every', always: 'every' };

  // ---------------------------------------------------------------------------------------------
  //  エンジンの関数を外から包む（読むだけ。キャンペーンの試行の間だけ記録する。包んでも試合の結果・乱数は変わらない）
  // ---------------------------------------------------------------------------------------------
  P._cmpHooks = function () {
    if (this._cmpHooked) return; const w = this.w;
    this.ev('{ const _cah = apaHook; apaHook = function (ctx, x) { const r = _cah.apply(this, arguments); try { const f = window.__cmpPA; if (f && ctx && ctx.kind === "R" && x) f(x, apaRes(x.c, x.code)); } catch (e) { } return r; }; }');
    this.ev('{ const _cmp = mgrPrep; mgrPrep = function (ctx, tid, dh, opt) { const r = _cmp.apply(this, arguments); try { const f = window.__cmpPrep; if (f && r) f(tid, dh, r); } catch (e) { } return r; }; }');
    w.__cmpPA = (x, v) => { const Bf = this._cmpBuf; if (!Bf) return; const bt = x.bt && x.bt.T && x.bt.T.id, ft = x.f && x.f.T && x.f.T.id;
      if (bt === Bf.my && x.bid != null) { const s = num(x.slot, -1); if (s >= 0 && s < 9 && !Bf.lu[s]) Bf.lu[s] = x.bid; if (!Bf.pos0 && x.bt.T.pos && typeof x.bt.T.pos === 'object') Bf.pos0 = Object.assign({}, x.bt.T.pos); (Bf.pa[x.bid] || (Bf.pa[x.bid] = [])).push([v[1], v[2], v[7], v[6], v[4], v[5], v[8], num(x.runs), num(x.rbi), x.bt.phSet && typeof x.bt.phSet.has === 'function' && x.bt.phSet.has(x.bid) ? 1 : 0]); }
      if (ft === Bf.my && x.pid != null) (Bf.pp[x.pid] || (Bf.pp[x.pid] = [])).push([v[6], num(x.runs), Math.max(0, num(x.o1) - num(x.outs0))]); };
    w.__cmpPrep = (tid, dh, r) => { const Bf = this._cmpBuf; if (!Bf || tid !== Bf.my) return; Bf.prep = { lu: (r.lineup || []).slice(), pos: Object.assign({}, r.pos || {}), sp: r.sp || null, dh: !!dh }; };
    this._cmpHooked = true;
  };
  P._cmpPinfo = function (C) { const sch = this._cmpSchedule(this._N(), C.my); return { next: sch.games[0] ? sch.games[0].date : null, postponed: sch.postponed }; }; /* 確定した状態（試行の外）で読む */
  P._cmpPeriodOver = function (C, tried) { if (!C.until) return null; const pi = tried && C.cur && C.cur.pinf ? C.cur.pinf : this._cmpPinfo(C), sch = { postponed: pi.postponed }, nx = pi.next ? { date: pi.next } : null; if (nx && nx.date <= C.until) return null; if (sch.postponed > 0 && !tried) return null; return { played: C.gi, planned: C.G, nextGame: nx ? nx.date : null, ...(sch.postponed ? { postponed: sch.postponed, byTry: tried } : {}) }; }; /* tried：試した試合が期間の外だった（延期の振替も期間の後になった） */
  P._cmpRdMD = function (S, r) { const f = this._cmpRd || (this._cmpRd = this.ev('rdMD')); return f(S, r); };
  P._cmpBufNew = function (my) { this._cmpBuf = { my, pa: {}, pp: {}, lu: [], prep: null }; };

  // ---------------------------------------------------------------------------------------------
  //  期間の日程（自分の球団の残りの試合）
  // ---------------------------------------------------------------------------------------------
  P._cmpSchedule = function (N, my) {
    const S = N.S, rp = this.ev('roundPairs'), rd = this.ev('rdMD'), y = num(S.y), out = [];
    for (let r = num(S.done); r < num(S.N); r++) { let pr; try { pr = rp(S, r); } catch (e) { pr = []; } for (const [h, a] of pr || []) if (h === my || a === my) { const d = rd(S, r); out.push({ round: r, date: `${y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`, home: h === my, opp: h === my ? a : h }); } }
    const ppd = (S.p5 && Array.isArray(S.p5.ppd)) ? S.p5.ppd.filter(p => p && (p.h === my || p.a === my || (Array.isArray(p) && (p[0] === my || p[1] === my)))).length : 0;
    return { games: out, postponed: ppd };
  };
  P._cmpLeague = function (N, my) { for (const lg of ['C', 'P']) { try { const rows = this.ev('standings')(N.S, lg); if (rows.some(r => r.id === my)) return lg; } catch (e) { } } return null; };

  // ---------------------------------------------------------------------------------------------
  //  入力（作戦）を整える：期間・条件・予算。整えた結果（spec）だけを保存し、条件は読みこむたびに作りなおす
  // ---------------------------------------------------------------------------------------------
  P._cmpNormalize = function (A) {
    const N = this._need(), my = this._myTeam(N), S = N.S; if (!S || this._phase(N) !== 'regularSeason' && this._phase(N) !== 'preseason') throw bad('BAD_STATE', 'レギュラーシーズンの途中でだけ使えます');
    const spec = A && A.spec ? A.spec : A || {}, sch = this._cmpSchedule(N, my), all = sch.games; let G, until = null;
    const pr = spec.period || {};
    if (pr.games != null) { G = Math.floor(num(pr.games)); if (!(G >= 1)) throw bad('BAD_ARGS', 'period.games は 1 以上'); }
    else if (pr.until || pr.month) { if (pr.month) { if (!/^\d{4}-\d{2}$/.test(pr.month)) throw bad('BAD_ARGS', 'period.month は YYYY-MM'); until = pr.month + '-31'; if (all[0] && all[0].date.slice(0, 7) < pr.month) throw bad('BAD_PERIOD', `次の試合（${all[0].date}）は ${pr.month} より前です。期間は次の試合から始まります（先に advanceTo で月の初めまで進める）`, { nextGame: all[0].date }); } else { if (!/^\d{4}-\d{2}-\d{2}$/.test(pr.until)) throw bad('BAD_ARGS', 'period.until は YYYY-MM-DD'); until = pr.until; } G = all.filter(g => g.date <= until).length; if (!G) throw bad('BAD_PERIOD', `期間（〜${until}）に自分の試合がありません`); }
    else if (pr.season) G = all.length;
    else throw bad('BAD_ARGS', 'period は { games:n } ・ { until:"YYYY-MM-DD" } ・ { month:"YYYY-MM" } ・ { season:true } のどれか');
    const issues = [];
    if (G > all.length) issues.push({ class: 'impossible_rule', cond: null, msg: `期間の試合数 ${G} は、残りの日程（${all.length} 試合）より多い`, alt: `period.games を ${all.length} 以下にする` });
    const conds = Array.isArray(spec.conditions) ? spec.conditions : []; if (!conds.length) throw bad('BAD_ARGS', 'conditions（条件の配列）がありません');
    const strategy = spec.strategy || 'smart'; if (!['smart', 'smart0', 'naive'].includes(strategy)) throw bad('BAD_ARGS', 'strategy は smart（既定：逆算と選ぶ力の見こみ）・smart0（選ぶ力の見こみなし）・naive（残りの予算を残り試合で等分した回数まで試す単純な探索）');
    const searchVersion = spec.searchVersion == null ? 2 : Math.floor(num(spec.searchVersion)); if (![1, 2].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）か 2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）');
    const onBudget = spec.onBudget || 'pause'; if (!['pause', 'playOut'].includes(onBudget)) throw bad('BAD_ARGS', 'onBudget は pause（既定：止めて保存）か playOut（探索せずに残りを進める。HARD を満たさないこともある）');
    const maxTries = Math.floor(num(spec.maxTries, 2000)); if (!(maxTries >= 1)) throw bad('BAD_ARGS', 'maxTries は 1 以上');
    const seed = spec.seed != null ? (Math.floor(num(spec.seed)) >>> 0) : (fnv(`${this._rngState()}|${my}|${S.y}|${this._myGames(N)}`) >>> 0);
    return { spec: { period: pr, conditions: conds, strategy, searchVersion, onBudget, maxTries, timeLimitSec: spec.timeLimitSec != null ? num(spec.timeLimitSec) : null, rssLimitMB: spec.rssLimitMB != null ? num(spec.rssLimitMB) : null, perGameMax: Math.min(4000, Math.max(1, Math.floor(num(spec.perGameMax, 4000)))), seed, checkpointEvery: Math.max(1, Math.floor(num(spec.checkpointEvery, 1))), verifyCommit: spec.verifyCommit === 'always' ? 'always' : 'auto', autoRelease: spec.autoRelease !== false, signals: spec.signals !== false, blowoutMargin: Math.max(1, Math.floor(num(spec.blowoutMargin, 5))), applySettings: spec.applySettings !== false },
      my, year: num(S.y), lg: this._cmpLeague(N, my), G, sched: all.slice(0, G), until, postponed: sch.postponed, issues };
  };

  /* 条件を作る（関数をふくむ。保存しない） */
  P._cmpCompile = function (Z) {
    const N = this._N(), my = Z.my, G = Z.G, out = [], issues = [], ids = new Set(), sched = Z.sched;
    const pl = id => N.L.players[id];
    /* 選手は番号（p78 など）で指定する。番号でないときは名前でさがし、同じ名前が2人以上なら AMBIGUOUS で止める */
    const byName = q => { const hit = []; for (const k of Object.keys(N.L.players)) { const p = N.L.players[k]; if (p && p.n === q) hit.push(k); } return hit; };
    const pid = (id, q) => { q = String(q); if (pl(q)) return q; const h = byName(q); if (h.length === 1) return h[0]; if (h.length > 1) throw bad("AMBIGUOUS", `${id}：${q} という名前の選手が ${h.length} 人いる（番号で指定する：${h.join(",")}）`, { candidates: h }); throw bad("BAD_PLAYER", `${id}：選手 ${q} はいません`); };
    for (let i = 0; i < Z.spec.conditions.length; i++) {
      const s = Z.spec.conditions[i] || {}, id = String(s.id || `c${i + 1}`); if (ids.has(id)) throw bad('BAD_ARGS', `条件の id ${id} が重なっています`); ids.add(id);
      const tierS = String(s.tier || 'HARD').toUpperCase(), tier = TIERS.indexOf(tierS); if (tier < 0) throw bad('BAD_ARGS', `${id}：tier は ${TIERS.join('・')}`);
      let type = s.type || (s.player ? 'batter' : 'team'); if (!['team', 'batter', 'pitcher', 'usage'].includes(type)) throw bad('BAD_ARGS', `${id}：type は team・batter・pitcher・usage`);
      const stat = String(s.stat || ''); const op = OPS_[s.op || (s.value == null && s.min == null && s.max == null ? 'every' : 'ge')]; if (!op) throw bad('BAD_ARGS', `${id}：op は ge(>=)・le(<=)・eq(==)・range・none・every`);
      if (s.carryIn != null) throw bad("BAD_ARGS", `${id}：carryIn（期間の前からの続きを数える）はこの版では使えない。連続記録は期間の中だけで数える`);
      const c = { i, id, tier, tierS, type, stat, op, player: s.player != null && s.player !== "" ? pid(id, s.player) : null, raw: s, text: s.text || null };
      // 窓（期間の中の何試合目か。1 から）
      let win = null; const w = s.window;
      if (w) { const set = new Set(); const addN = n => { n = Math.floor(num(n)); if (n < 1 || n > G) throw bad('BAD_ARGS', `${id}：window の試合の番号 ${n} は 1〜${G}`); set.add(n - 1); };
        if (Array.isArray(w.games)) w.games.forEach(addN); if (w.from != null || w.to != null) { const a = Math.floor(num(w.from, 1)), b = Math.floor(num(w.to, G)); for (let k = a; k <= b; k++) addN(k); }
        const dl = [].concat(w.date || [], w.dates || []); for (const d of dl) { const k = sched.findIndex(g => g.date === d); if (k >= 0) (c.dateAt || (c.dateAt = {}))[k] = d; if (k < 0) throw bad('BAD_ARGS', `${id}：${d} は期間の自分の試合の日ではありません（日程：${sched.slice(0, 40).map(g => g.date).join(',')}）`); set.add(k); }
        if (!set.size) throw bad('BAD_ARGS', `${id}：window に試合がありません`); win = [...set].sort((a, b) => a - b); }
      if (!win) win = Array.from({ length: G }, (_, k) => k);
      c.win = win; c.nW = win.length; c.inW = Array.from({ length: G }, (_, k) => win.includes(k)); c.restAfter = Array.from({ length: G }, (_, k) => win.filter(x => x > k).length); c.restFrom = Array.from({ length: G }, (_, k) => win.filter(x => x >= k).length); c.winKey = win.length === G ? 'all' : win.join(',');
      c.scope = s.scope === 'season' ? 'season' : 'period';
      // 選手
      if (type !== 'team' && !(type === 'usage' && stat === 'rotation')) { if (!c.player) throw bad('BAD_ARGS', `${id}：player（選手の番号。例 p78）が要ります`); const p = pl(c.player); if (!p) throw bad('BAD_PLAYER', `${id}：選手 ${c.player} はいません`); if (p.team !== my) issues.push({ class: 'impossible_rule', cond: id, msg: `${c.player}（${p.n || ''}）は自分の球団（${my}）の選手ではない` }); c.pname = p.n || null; }
      // 種類
      const tgt = () => { const v = s.value, lo0 = s.min, hi0 = s.max; if (op === 'ge') { if (v == null) throw bad('BAD_ARGS', `${id}：value が要ります`); return [num(v), INF]; } if (op === 'le') { if (v == null) throw bad('BAD_ARGS', `${id}：value が要ります`); return [-INF, num(v)]; } if (op === 'eq') { if (v == null) throw bad('BAD_ARGS', `${id}：value が要ります`); return [num(v), num(v)]; } if (op === 'range') { if (lo0 == null && hi0 == null) throw bad('BAD_ARGS', `${id}：min・max が要ります`); return [lo0 == null ? -INF : num(lo0), hi0 == null ? INF : num(hi0)]; } if (op === 'none') return [-INF, 0]; if (op === 'every') return [c.nW, c.nW]; return [-INF, INF]; };
      if (type === 'usage') {
        if (!USAGE.includes(stat)) throw bad('BAD_ARGS', `${id}：起用の stat は ${USAGE.join('・')}`);
        c.kind = 'count'; c.max = 1; c.usage = stat;
        if (stat === 'slot') { c.slot = Math.floor(num(s.slot)); if (!(c.slot >= 1 && c.slot <= 9)) throw bad('BAD_ARGS', `${id}：slot は 1〜9`); }
        if (stat === 'pos') { c.pos = String(s.pos || ''); if (!POS.includes(c.pos)) throw bad('BAD_ARGS', `${id}：pos は ${POS.join('・')}`); }
        if (stat === 'rotation') { c.set = Array.isArray(s.players) ? s.players.map(q => pid(id, q)) : []; if (c.set.length < 1 || c.set.length > 6) throw bad('BAD_ARGS', `${id}：rotation の players は 1〜6 人`); for (const q of c.set) { const p = pl(q); if (!p) throw bad('BAD_PLAYER', `${id}：選手 ${q} はいません`); if (p.team !== my) issues.push({ class: 'impossible_rule', cond: id, msg: `${q} は自分の球団の選手ではない` }); if (p.pos !== 'P') issues.push({ class: 'impossible_rule', cond: id, msg: `${q}（${p.n || ''}）は投手ではないので先発の順番に入れられない` }); } }
        if ((stat === 'closer') && pl(c.player) && pl(c.player).pos !== 'P') issues.push({ class: 'impossible_rule', cond: id, msg: `${c.player} は投手ではないので抑えにできない` });
        [c.lo, c.hi] = tgt();
      } else if (type === 'team' && STREAK.team.includes(stat) || type === 'batter' && STREAK.batter.includes(stat) || type === 'pitcher' && STREAK.pitcher.includes(stat)) {
        c.kind = 'streak'; c.draws = s.draws === 'break' ? 'break' : 'skip'; let v = Math.floor(num(s.value)); if (stat === 'scorelessOuts' && s.innings != null) v = Math.floor(num(s.innings) * 3);
        if (op === 'ge') { c.avoid = false; c.N = v; c.cnt = Math.max(1, Math.floor(num(s.count, 1))); if (!(c.N >= 1)) throw bad('BAD_ARGS', `${id}：連続の長さ value は 1 以上`); }
        else if (op === 'le' || op === 'none') { c.avoid = true; c.M = (op === 'none' ? Math.max(1, v || 1) : v + 1); if (!(c.M >= 1)) throw bad('BAD_ARGS', `${id}：value は 0 以上`); }
        else throw bad('BAD_ARGS', `${id}：連続記録の op は ge（その長さに届く。count で回数）か le（それより長くしない）`);
        c.unitMax = UMAX[stat] || 1; c.gameLevel = !UMAX[stat];
      } else if (RATE[type === 'team' ? 'team' : type] && RATE[type === 'team' ? 'team' : type][stat]) {
        const R = RATE[type][stat]; c.kind = 'rate'; c.parts = R.p; [c.lo, c.hi] = tgt(); if (op === 'eq' || op === 'none' || op === 'every') throw bad('BAD_ARGS', `${id}：率の op は ge・le・range`);
        if (c.lo !== -INF && (c.lo < R.lim[0] || c.lo > R.lim[1]) || c.hi !== INF && (c.hi < R.lim[0])) issues.push({ class: 'impossible_math', cond: id, msg: `${stat} の値の範囲は ${R.lim[0]}〜${R.lim[1] === INF ? '∞' : R.lim[1]}` });
        if (c.scope === 'season' && type === 'team' && stat !== 'winPct') throw bad('BAD_ARGS', `${id}：チームの ${stat} の scope:season はありません（期間だけ）`);
      } else if (type === 'team' && stat === 'rank') {
        c.kind = 'rank'; [c.lo, c.hi] = tgt(); if (c.winKey !== 'all') throw bad('BAD_ARGS', `${id}：順位は期間の終わりの順位だけ（window は使えない）`); c.lo = Math.max(1, c.lo); c.hi = Math.min(6, c.hi);
      } else {
        const tab = type === 'team' ? TEAM : type === 'batter' ? Object.assign({}, Object.fromEntries(Object.entries(BAT).map(([k, v]) => [k, v[1]])), BAT_D) : Object.fromEntries(Object.entries(PIT).map(([k, v]) => [k, v[1]]));
        let st2 = stat, mul = 1; if (type === 'pitcher' && stat === 'IP') { st2 = 'OUT'; mul = 3; }
        if (tab[st2] == null) throw bad('BAD_ARGS', `${id}：${type} の stat ${stat} はありません（数：${Object.keys(tab).join('・')}${type === 'pitcher' ? '・IP' : ''}／率：${Object.keys(RATE[type] || {}).join('・')}／連続：${(STREAK[type] || []).join('・')}${type === 'team' ? '／rank' : ''}）`);
        c.kind = 'count'; c.stat = st2; c.max = tab[st2]; [c.lo, c.hi] = tgt(); if (mul !== 1) { c.lo *= mul; c.hi *= mul; }
        if (c.scope === 'season' && type === 'team' && !['W', 'L', 'D', 'RS', 'RA', 'games'].includes(st2)) throw bad('BAD_ARGS', `${id}：チームの ${stat} の scope:season はありません（期間だけ）`);
        if (op === 'every') throw bad('BAD_ARGS', `${id}：every は起用（usage）の条件だけ`);
      }
      if (c.player && type === 'pitcher' && pl(c.player) && pl(c.player).pos !== 'P' && (c.kind === 'count' && c.lo > 0 || c.kind === 'streak' && !c.avoid)) issues.push({ class: 'impossible_rule', cond: id, msg: `${c.player}（${c.pname || ''}）は投手ではない（このゲームでは野手は登板しない）` });
      c.f = this._cmpFeatFn(c, Z); out.push(c);
    }
    return { conds: out, issues };
  };

  // ---------------------------------------------------------------------------------------------
  //  1試合の記録（GR）：ログ・通算の差・打席の記録・先発の打順と守備
  // ---------------------------------------------------------------------------------------------
  P._cmpBase = function (Z) {
    const N = this._N(), S = N.S, my = Z.my, T = N.L.teams[my], ids = new Set([...(T.bat || []), ...(T.pit || []), ...(T.fb || []), ...(T.fp || [])]);
    for (const c of this._cmpCC || []) { if (c.player) ids.add(c.player); if (c.set) c.set.forEach(x => ids.add(x)); }
    const bs = {}, ps = {}; for (const id of ids) { if (S.bs[id]) bs[id] = S.bs[id].slice(); if (S.ps[id]) ps[id] = S.ps[id].slice(); }
    return { ids: [...ids], bs, ps, st: (S.st[my] || [0, 0, 0, 0, 0]).slice(), myGames: this._myGames(N), day: this.G.state.day, logLen: S.log.length };
  };
  const diff = (a, b) => { const n = Math.max(a ? a.length : 0, b ? b.length : 0), o = new Array(n); let any = false; for (let i = 0; i < n; i++) { const d = num(a && a[i]) - num(b && b[i]); o[i] = d; if (d) any = true; } return any ? o : null; };
  P._cmpGR = function (Z, base) {
    const N = this._N(), S = N.S, my = Z.my; if (this._myGames(N) !== base.myGames + 1) return null;
    const e = S.log[S.log.length - 1]; if (!e || e.k !== 'R') return null;
    const B = this._cmpB || (this._cmpB = this.ev('B')), Pp = this._cmpPp || (this._cmpPp = this.ev('Pp')), Bf = this._cmpBuf || { pa: {}, pp: {}, lu: [] };
    const bat = {}, pit = {}; for (const id of base.ids) { const d1 = diff(S.bs[id], base.bs[id]); if (d1) bat[id] = d1; const d2 = diff(S.ps[id], base.ps[id]); if (d2) pit[id] = d2; }
    const rs = num(e.s[0]), ra = num(e.s[1]), res = rs > ra ? 'W' : rs < ra ? 'L' : 'D', home = !!e.h, sayo = !!(e.bx && e.bx.sayo);
    // 逆転：半回の終わりごとの点差（ls：[自分, 相手]、'x' は行わなかった裏）
    let led = false, trailed = false; try { const a = e.ls[0] || [], b = e.ls[1] || [], n = Math.max(a.length, b.length); let m = 0, o = 0; for (let k = 0; k < n; k++) { const halves = home ? [[b, 1], [a, 0]] : [[a, 0], [b, 1]]; for (const [row, isOpp] of halves) { const v = row[k]; if (v === 'x' || v == null) continue; if (isOpp) o += num(v); else m += num(v); if (m > o) led = true; if (m < o) trailed = true; } } } catch (er) { }
    const team = { games: 1, W: res === 'W' ? 1 : 0, L: res === 'L' ? 1 : 0, D: res === 'D' ? 1 : 0, RS: rs, RA: ra, HR: 0, H: 0, AB: 0, BB: 0, K: 0, SB: 0, ER: 0, OUT: 0, grandSlam: 0 };
    team.shutoutW = team.W && ra === 0 ? 1 : 0; team.shutoutL = team.L && rs === 0 ? 1 : 0; team.comebackW = team.W && trailed ? 1 : 0; team.comebackL = team.L && led ? 1 : 0; team.walkoffW = sayo && home && team.W ? 1 : 0; team.walkoffL = sayo && !home && team.L ? 1 : 0;
    for (const [id, d] of Object.entries(bat)) { const p = N.L.players[id]; if (!p || p.team !== my) continue; team.HR += num(d[B.HR]); team.H += num(d[B.H]); team.AB += num(d[B.AB]); team.BB += num(d[B.BB]); team.K += num(d[B.K]); team.SB += num(d[B.SB]); team.grandSlam += num(d[B.GS]); }
    for (const [id, d] of Object.entries(pit)) { const p = N.L.players[id]; if (!p || p.team !== my) continue; team.ER += num(d[Pp.ER]); team.OUT += num(d[Pp.OUT]); }
    const T = N.L.teams[my], first = new Set([...(T.bat || []), ...(T.pit || [])]), farm = new Set([...(T.fb || []), ...(T.fp || [])]);
    const lu = Bf.lu.slice(0, 9), prep = Bf.prep; const pos = Bf.pos0 || (prep && prep.lu && prep.lu.slice(0, 9).every((x, k) => !lu[k] || x === lu[k]) ? prep.pos : null);
    let sp = null; for (const [id, dd] of Object.entries(pit)) if (num(dd[Pp.GS]) > 0 && N.L.players[id] && N.L.players[id].team === my) sp = id; if (!sp && e.bx && e.bx.p) sp = (e.bx.p.find(x => x && num(x[1]) === 0) || [])[0] || null;
    let d = null; try { const m = this._cmpRdMD(S, num(e.r)); if (m && m.m && num(m.md) === num(e.md)) d = `${num(S.y)}-${String(m.m).padStart(2, '0')}-${String(m.d).padStart(2, '0')}`; } catch (x) { } /* 試合の記録の節の日付（ゲームの日は3日の単位なので、日の数からは出さない） */
    const dApprox = !d; if (!d) d = this.G.state.day > base.day ? this._dateOfDay(this.G.state.day - 1) : this._dateOfDay(this.G.state.day);
    const plan = Z.sched && Z.gi != null ? Z.sched[Z.gi] : null, shift = !!(plan && (plan.date !== d || plan.opp !== e.o || plan.home !== home)), oop = !!(Z.until && d && d > Z.until);
    const GR = { e, date: d, dApprox, plan: plan ? plan.date : null, shift, oop, round: e.r, opp: e.o, home, res, rs, ra, sayo, inn: e.inn, team, bat, pit, pa: Bf.pa, pp: Bf.pp, lu, pos, sp, first, farm, hrRows: (e.bx && e.bx.hr) || [], B, Pp, paBad: {} };
    /* 版 2：条件の選手がこの試合のあとでけがをしているか。休むことが確かな試合の数＝（けがの日数 − 1）÷ 8 の切り捨て
       （けがの日数は自分の試合 1 つの間に 4 か 6 減る〔測った値〕。8 で割って少なめに見る）。0 なら残さない。単純な探索（naive）には使わない（naive は版 1 と同じ） */
    if (SV(Z) >= 2 && !(Z.spec && Z.spec.strategy === 'naive') && this._cmpCC) { const inj = {}; let any = false; for (const c of this._cmpCC) { if (!c.player || inj[c.player] != null) continue; const p = N.L.players[c.player], v = p ? num(p.inj) : 0, m = v > 0 ? Math.floor((v - 1) / 8) : 0; if (m > 0) { inj[c.player] = m; any = true; } } if (any) GR.injG = inj; }
    // 打席の記録が通算の差と合うか（合わない選手の連続記録は安全側にする）
    for (const [id, L] of Object.entries(Bf.pa)) { const dd = bat[id]; const s = L.reduce((a, x) => [a[0] + 1, a[1] + x[0], a[2] + x[1], a[3] + x[2]], [0, 0, 0, 0]); if (!dd || s[0] !== num(dd[B.PA]) || s[1] !== num(dd[B.AB]) || s[2] !== num(dd[B.H]) || s[3] !== num(dd[B.HR])) GR.paBad[id] = 1; }
    for (const [id, dd] of Object.entries(bat)) if (num(dd[B.PA]) > 0 && !Bf.pa[id] && N.L.players[id] && N.L.players[id].team === my) GR.paBad[id] = 1;
    if (this._cmpCC && this._cmpCC.some(c => c.usage === 'closer')) { try { GR.closer = this.ev('kmCloser')(N); } catch (er) { GR.closer = null; } }
    if (this._cmpCC && this._cmpCC.some(c => c.kind === 'rank') && Z.lg) { try { GR.std = this.ev('standings')(S, Z.lg).map(r => [r.id, num((S.st[r.id] || [])[0]), num((S.st[r.id] || [])[1]), num((S.st[r.id] || [])[2]), num(r.rank)]); const me = GR.std.find(r => r[0] === my); GR.rank = me ? me[4] : null; } catch (er) { GR.std = null; GR.rank = null; } }
    GR.sig = sha(JSON.stringify([e.s, e.ls, e.w, e.l, e.sv, e.bx, this._rngState()]));
    return GR;
  };
  /* 打席の並びから連続の「区切り」を作る。runs：成功の続いた長さを失敗で区切った列（失敗 k 回で k+1 個）。n：数えた単位の数 */
  const runsOf = (ev) => { const runs = []; let cur = 0, n = 0; for (const [w, ok, skip] of ev) { if (skip) continue; n += ok ? w : 1; if (ok) cur += w; else { runs.push(cur); cur = 0; } } runs.push(cur); return { r: runs, n }; };
  P._cmpFeatFn = function (c, Z) {
    const pid = c.player, bm = Z.spec.blowoutMargin;
    if (c.kind === 'count' && c.usage) {
      const u = c.usage;
      return GR => { const B = GR.B, Pp = GR.Pp, apB = GR.bat[pid] && num(GR.bat[pid][B.G]) > 0, apP = GR.pit[pid] && num(GR.pit[pid][Pp.G]) > 0, ap = apB || apP || !!GR.pa[pid] || !!GR.pp[pid], st = GR.lu.includes(pid) || GR.sp === pid;
        switch (u) { case 'slot': return GR.lu[c.slot - 1] === pid ? 1 : 0; case 'pos': return st && GR.pos && GR.pos[pid] === c.pos ? 1 : 0; case 'start': return st ? 1 : 0; case 'appear': return ap ? 1 : 0; case 'sub': return ap && !st ? 1 : 0;
          case 'ph': return (GR.pa[pid] || []).some(x => x[9]) ? 1 : 0; case 'firstTeam': return GR.first.has(pid) ? 1 : 0; case 'farm': return GR.farm.has(pid) ? 1 : 0; case 'closer': return GR.closer === pid ? 1 : 0; case 'rotation': return GR.sp && c.set.includes(GR.sp) ? 1 : 0; } return 0; };
    }
    if (c.kind === 'count') {
      if (c.type === 'team') { const k = c.stat; if (k === 'blowoutW') return GR => (GR.res === 'W' && GR.rs - GR.ra >= bm ? 1 : 0); if (k === 'blowoutL') return GR => (GR.res === 'L' && GR.ra - GR.rs >= bm ? 1 : 0); return GR => num(GR.team[k]); }
      if (c.type === 'batter') { const k = c.stat; if (BAT[k]) { const bk = BAT[k][0]; return GR => { const d = GR.bat[pid]; return d ? num(d[GR.B[bk]]) : 0; }; }
        return GR => { const d = GR.bat[pid], B = GR.B; if (!d) return 0; const h = num(d[B.H]), hr = num(d[B.HR]); if (k === 'TB') return h + num(d[B.D]) + 2 * num(d[B.T]) + 3 * hr; if (k === 'multiHit') return h >= 3 ? 1 : 0; if (k === 'multiHR') return hr >= 2 ? 1 : 0; if (k === 'hitGame') return h >= 1 ? 1 : 0; return 0; }; }
      const pk = PIT[c.stat][0]; return GR => { const d = GR.pit[pid]; return d ? num(d[GR.Pp[pk]]) : 0; };
    }
    if (c.kind === 'rate') {
      const get = (GR, name) => { const B = GR.B, Pp = GR.Pp;
        if (c.type === 'team') { const t = GR.team; switch (name) { case 'W': return t.W; case 'WL': return t.W + t.L; case 'H': return t.H; case 'AB': return t.AB; case 'ER': return t.ER; case 'OUT': return t.OUT; } return 0; }
        if (c.type === 'batter') { const d = GR.bat[pid]; if (!d) return 0; const v = k => num(d[B[k]]); switch (name) { case 'H': return v('H'); case 'AB': return v('AB'); case 'OB': return v('H') + v('BB') + v('HBP'); case 'OBD': return v('AB') + v('BB') + v('HBP') + v('SF'); case 'TB': return v('H') + v('D') + 2 * v('T') + 3 * v('HR'); case 'RH': return v('RH'); case 'RAB': return v('RAB'); } return 0; }
        const d = GR.pit[pid]; if (!d) return 0; const v = k => num(d[Pp[k]]); switch (name) { case 'ER': return v('ER'); case 'OUT': return v('OUT'); case 'BBH': return v('BB') + v('H'); } return 0; };
      return GR => { const o = []; for (const [n, d] of c.parts) o.push(get(GR, n), get(GR, d)); return o; };
    }
    if (c.kind === 'rank') return GR => [GR.res === 'W' ? 1 : 0, GR.res === 'L' ? 1 : 0, GR.res === 'D' ? 1 : 0];
    // 連続記録
    const k = c.stat;
    if (c.type === 'team') { const succ = { winStreak: 'W', loseStreak: 'L' }[k];
      return GR => { if (succ) { if (GR.res === succ) return { r: [1], n: 1 }; if (GR.res === 'D' && c.draws === 'skip') return { r: [0], n: 0 }; return { r: [0, 0], n: 1 }; } const ok = k === 'shutoutLStreak' ? GR.team.shutoutL : GR.team.shutoutW; return ok ? { r: [1], n: 1 } : { r: [0, 0], n: 1 }; }; }
    if (k === 'hitGames') return GR => { const d = GR.bat[pid], B = GR.B; if (!d || num(d[B.AB]) === 0) return { r: [0], n: 0 }; return num(d[B.H]) > 0 ? { r: [1], n: 1 } : { r: [0, 0], n: 1 }; };
    if (k === 'playedGames') return GR => { const B = GR.B, Pp = GR.Pp, ap = (GR.bat[pid] && num(GR.bat[pid][B.G]) > 0) || (GR.pit[pid] && num(GR.pit[pid][Pp.G]) > 0); return ap ? { r: [1], n: 1 } : { r: [0, 0], n: 1 }; };
    if (c.type === 'batter') {
      const conv = { hitlessPA: x => [1, !x[1], false], hitlessAB: x => [1, !x[1], !x[0]], hitsAB: x => [1, !!x[1], !x[0]], hrPA: x => [1, !!x[2], false], kPA: x => [1, !!x[3], false] }[k];
      return GR => { const L = GR.pa[pid]; if (!L || !L.length) return { r: [0], n: 0 }; const f = runsOf(L.map(conv)); if (GR.paBad[pid]) { f.bad = 1; if (f.r.length > 1) { if (!c.avoid) { f.r[0] = 0; f.r[f.r.length - 1] = 0; } } } return f; };
    }
    if (k === 'consecK') return GR => { const L = GR.pp[pid]; if (!L || !L.length) return { r: [0], n: 0 }; return runsOf(L.map(x => [1, !!x[0], false])); };
    /* 無失点のアウト：打席の途中で点が入ったら失敗（前の投手の走者でも＝短い方）。公式の失点（S.ps の R）が打席の点より多ければ、降板のあとに自分の走者がかえった＝最後に失敗を足す */
    return GR => { const L = GR.pp[pid]; if (!L || !L.length) return { r: [0], n: 0 }; const f = runsOf(L.map(x => [x[2], !(x[1] > 0), false])); const d = GR.pit[pid], R = d ? num(d[GR.Pp.R]) : 0, seen = L.reduce((a, x) => a + (x[1] > 0 ? x[1] : 0), 0); if (R > seen) { f.r.push(0); } return f; };
  };

  // ---------------------------------------------------------------------------------------------
  //  条件の状態（確定した試合だけで決まる）・判定（満たした／破った／途中）
  // ---------------------------------------------------------------------------------------------
  P._cmpSt0 = function (c, Z) {
    const N = this._N(), S = N.S;
    if (c.kind === 'count') { let base = 0; if (c.scope === 'season' && !c.usage) { if (c.type === 'team') { const st = S.st[Z.my] || []; const ix = { W: 0, L: 1, D: 2, RS: 3, RA: 4 }[c.stat]; base = c.stat === 'games' ? num(st[0]) + num(st[1]) + num(st[2]) : num(st[ix]); } else if (c.type === 'batter') { const d = S.bs[c.player]; const B = this.ev('B'); base = d && BAT[c.stat] ? num(d[B[BAT[c.stat][0]]]) : 0; if (!BAT[c.stat]) throw bad('BAD_ARGS', `${c.id}：${c.stat} の scope:season はありません`); } else { const d = S.ps[c.player]; const Pp = this.ev('Pp'); base = d ? num(d[Pp[PIT[c.stat][0]]]) : 0; } } return { sum: base, seen: 0 }; }
    if (c.kind === 'rate') { const n = c.parts.map(() => 0), d = c.parts.map(() => 0); if (c.scope === 'season') { const fake = { team: { W: num((S.st[Z.my] || [])[0]), L: num((S.st[Z.my] || [])[1]) }, bat: { [c.player]: S.bs[c.player] }, pit: { [c.player]: S.ps[c.player] }, B: this.ev('B'), Pp: this.ev('Pp') }; if (c.type === 'team') { fake.team.H = 0; fake.team.AB = 0; fake.team.ER = 0; fake.team.OUT = 0; } const v = c.f(fake); c.parts.forEach((_, j) => { n[j] = v[2 * j]; d[j] = v[2 * j + 1]; }); } return { n, d }; }
    if (c.kind === 'streak') return { s: 0, x: 0, occ: 0, best: 0 };
    if (c.kind === 'rank') { const st = S.st[Z.my] || []; return { rank: null, W: num(st[0]), L: num(st[1]), std: null }; }
    return {};
  };
  const stepStreak = (c, st, f) => { const o = { s: st.s, x: st.x, occ: st.occ, best: st.best }; const N = c.avoid ? c.M : c.N;
    const add = len => { o.s += len; if (o.s > o.best) o.best = o.s; if (!o.x && o.s >= N) { o.occ++; o.x = 1; } };
    f.r.forEach((len, i) => { if (i > 0) { o.s = 0; o.x = 0; } add(len); }); return o; };
  P._cmpStep = function (c, st, f, GR) { const r = this._cmpStep0(c, st, f, GR); if (st && st.dmiss && r && r !== st) r.dmiss = st.dmiss; return r; };
  P._cmpStep0 = function (c, st, f, GR) {
    if (c.kind === 'count') return { sum: st.sum + num(f), seen: st.seen + 1 };
    if (c.kind === 'rate') { const n = st.n.slice(), d = st.d.slice(); c.parts.forEach((_, j) => { n[j] += num(f[2 * j]); d[j] += num(f[2 * j + 1]); }); return { n, d }; }
    if (c.kind === 'streak') return stepStreak(c, st, f);
    if (c.kind === 'rank') return { rank: GR ? GR.rank : st.rank, W: st.W + num(f[0]), L: st.L + num(f[1]), std: GR ? GR.std : st.std };
    return st;
  };
  const rateVal = (c, n, d) => { let v = 0; for (let j = 0; j < c.parts.length; j++) { if (!(d[j] > 0)) return NaN; v += c.parts[j][2] * n[j] / d[j]; } return v; };
  /* 率のとりうる範囲（安全側：本当の範囲をふくむ） */
  const rateBounds = (c, st, R) => { let mx = 0, mn = 0;
    for (let j = 0; j < c.parts.length; j++) { const [nn, dn, s] = c.parts[j], n = st.n[j], d = st.d[j], cur = d > 0 ? s * n / d : NaN, dm = (DMAX[dn] || 99) * R;
      let hi, lo; const cap = RCAP[nn]; if (cap) { const k = cap[1]; const a = (n + k * dm) / (d + dm); hi = Math.max(Number.isFinite(cur) ? cur : -INF, dm > 0 ? s * a : -INF); lo = Math.min(Number.isFinite(cur) ? cur : INF, dm > 0 ? s * n / (d + dm) : INF); } else { hi = R > 0 ? INF : cur; lo = Math.min(Number.isFinite(cur) ? cur : INF, dm > 0 ? s * n / (d + dm) : INF); }
      if (!Number.isFinite(lo) && lo !== INF) lo = 0; if (lo === INF) lo = NaN; mx += hi; mn += lo; }
    return [mn, mx]; };
  P._cmpCheck = function (c, st, R) { if (st && st.dmiss) return 'violated'; return this._cmpCheck0(c, st, R); };
  P._cmpCheck0 = function (c, st, R) {
    if (c.kind === 'count') { const v = st.sum; if (v > c.hi) return 'violated'; if (v + R * c.max < c.lo) return 'violated'; if (R === 0) return v >= c.lo && v <= c.hi ? 'met' : 'violated'; if (v >= c.lo && c.hi === INF) return 'met'; return 'pending'; }
    if (c.kind === 'rate') { if (R === 0) { const v = rateVal(c, st.n, st.d); return Number.isFinite(v) && v >= c.lo - 1e-12 && v <= c.hi + 1e-12 ? 'met' : 'violated'; } const [mn, mx] = rateBounds(c, st, R); if (Number.isFinite(mx) && mx < c.lo - 1e-12) return 'violated'; if (Number.isFinite(mn) && mn > c.hi + 1e-12) return 'violated'; return 'pending'; }
    if (c.kind === 'streak') { if (c.avoid) { if (st.best >= c.M) return 'violated'; return R === 0 ? 'met' : 'pending'; }
      const need = c.cnt - st.occ; if (need <= 0) return 'met'; if (R === 0) return 'violated'; const req = (st.x ? 1 + c.N : c.N - st.s) + (need - 1) * (1 + c.N); if (req > R * c.unitMax) return 'violated'; return 'pending'; }
    if (c.kind === 'rank') { if (R === 0) return st.rank != null && st.rank >= c.lo && st.rank <= c.hi ? 'met' : 'violated'; if (!st.std) return 'pending';
      const my = this._cmpZ.my, me = st.std.find(r => r[0] === my); if (!me) return 'pending'; const Rt = R + 5, pct = (w, l) => (w + l > 0 ? w / (w + l) : 0.5);
      const myMax = pct(me[1] + R, me[2]), myMin = pct(me[1], me[2] + R); let ahead = 0, maybe = 0; for (const r of st.std) { if (r[0] === my) continue; const mn = pct(r[1], r[2] + Rt), mx = pct(r[1] + Rt, r[2]); if (mn > myMax) ahead++; if (mx >= myMin) maybe++; }
      if (1 + ahead > c.hi || 1 + maybe < c.lo) return 'violated'; return 'pending'; }
    return 'pending';
  };

  // ---------------------------------------------------------------------------------------------
  //  計画のモデル：試行の記録（pool）から1試合の分布を見つもり、残りの試合で条件を満たす見こみ Φ を計算する
  //  選ぶ力：残りの予算 ÷ 残りの試合 ＝ 1試合に試せる数 k。条件が J 個なら、1つの条件には k/J 回ぶんの選ぶ力があると見る（k 個から一番よいものを選んだ分布）
  // ---------------------------------------------------------------------------------------------
  const pmfOf = (vals) => { let mx = 0; for (const v of vals) if (v > mx) mx = v; mx = Math.min(200, Math.max(1, Math.round(mx))); const p = new Float64Array(mx + 2); for (const v of vals) p[Math.max(0, Math.min(mx, Math.round(v)))] += 1; const add = 1 / (mx + 2); let t = 0; for (let k = 0; k < p.length; k++) { p[k] += add; t += p[k]; } for (let k = 0; k < p.length; k++) p[k] /= t; return p; };
  /* 版 2（納品130b）：1 試合の値の分布。見た値（経験分布）に、平均・分散を合わせた負の二項（分散が平均以下ならポアソン）を、試行 2 回ぶんの重みでまぜる。
     見たことのない大きい値（12 奪三振など）や、まだ出ていない出来事にも小さい確率を残す。1 試合に 1 回までの数（勝ち・完封勝ちなど）は、出た割合を (k+0.5)/(n+1) にする */
  const lgam = x => { const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x); x -= 1; let a = c[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); };
  const pmfOf2 = (vals, cmax) => {
    const n = vals.length; let mu = 0; for (const v of vals) mu += v; mu = n ? mu / n : 0; let va = 0; for (const v of vals) va += (v - mu) * (v - mu); va = n > 1 ? va / (n - 1) : mu;
    if (cmax === 1) { let k = 0; for (const v of vals) if (v >= 1) k++; const p1 = (k + 0.5) / (n + 1); return new Float64Array([1 - p1, p1]); }
    let mx = 0; for (const v of vals) if (v > mx) mx = v; const sd = Math.sqrt(Math.max(va, mu, 0.25)); const L = Math.max(1, Math.min(200, cmax || 200, Math.max(Math.round(mx) + 2, Math.ceil(mu + 6 * sd + 2))));
    const q = new Float64Array(L + 1), m2 = Math.max(mu, 0.05);
    if (va > m2 * 1.05) { const r = m2 * m2 / (va - m2), pp = r / (r + m2); for (let k = 0; k <= L; k++) q[k] = Math.exp(lgam(k + r) - lgam(r) - lgam(k + 1) + r * Math.log(pp) + k * Math.log(1 - pp)); }
    else { for (let k = 0; k <= L; k++) q[k] = Math.exp(-m2 + k * Math.log(m2) - lgam(k + 1)); }
    let tq = 0; for (let k = 0; k <= L; k++) tq += q[k]; const a = 2, p = new Float64Array(L + 1); for (const v of vals) p[Math.max(0, Math.min(L, Math.round(v)))] += 1; for (let k = 0; k <= L; k++) p[k] = (p[k] + a * q[k] / tq) / (n + a); return p; };
  const selPmf = (p, k, dir) => { if (!(k > 1) || !dir) return p; const F = new Float64Array(p.length); let a = 0; for (let i = 0; i < p.length; i++) { a += p[i]; F[i] = Math.min(1, a); } const G = F.map(x => dir > 0 ? Math.pow(x, k) : 1 - Math.pow(1 - x, k)); const q = new Float64Array(p.length); let prev = 0; for (let i = 0; i < p.length; i++) { q[i] = Math.max(0, G[i] - prev); prev = G[i]; } return q; };
  const convPow = (p, R) => { let d = new Float64Array([1]); for (let t = 0; t < R; t++) { const nd = new Float64Array(d.length + p.length - 1); for (let i = 0; i < d.length; i++) { const di = d[i]; if (di < 1e-300) continue; for (let j = 0; j < p.length; j++) nd[i + j] += di * p[j]; } d = nd; } const c = new Float64Array(d.length); let a = 0; for (let i = 0; i < d.length; i++) { a += d[i]; c[i] = a; } return c; };
  const meanVar = p => { let m = 0, v = 0; for (let i = 0; i < p.length; i++) m += i * p[i]; for (let i = 0; i < p.length; i++) v += (i - m) * (i - m) * p[i]; return [m, v]; };
  /* 1 試合の上限（smart）：割り当て（残りの予算 ÷ 残りの試合）の 3 倍まで、ただし先の試合に 1 回ずつ残す。版 1・版 2 とも同じ */
  const capOf = (C, Brem, Grem) => { const k = Math.max(1, Math.floor(Brem / Math.max(1, Grem))); return Math.max(1, Math.min(C.spec.perGameMax, Math.max(k, Math.min(3 * k, Brem - (Grem - 1))))); };
  /* 先の試合の 1 試合あたりの試行（選ぶ力の見こみ）。版 1：残りの予算 ÷ 残りの試合。
     版 2：いまの試合が上限まで使ったあとに残る予算 ÷ 先の試合の数（先の試合で必ず使える回数だけを見こむ。HARD の Φ が、使えない探しをあてにしないように） */
  const kfutOf = (C, Brem, Grem) => SV(C) >= 2 ? (Grem > 1 ? Math.max(1, (Brem - capOf(C, Brem, Grem)) / (Grem - 1)) : 1) : Math.max(1, Brem / Math.max(1, Grem));
  P._cmpModel = function (C, gi, Brem) {
    const CC = this._cmpCC, pool = C.pool, M = [], Grem = C.G - gi;
    const kfut = kfutOf(C, Brem, Grem);
    const active = CC.filter((c, i) => { const s = this._cmpCheck(c, C.st[i], c.restFrom[gi]); return s === 'pending'; }).length || 1;
    for (let i = 0; i < CC.length; i++) {
      const c = CC[i], R = c.restAfter[gi], kc = C.spec.strategy === 'smart0' ? 1 : Math.pow(kfut, 1 / active), recs = pool.map(r => r.f[i]).filter(x => x != null), m = { R, kc, n: recs.length };
      if (c.kind === 'count') { const pg = SV(C) >= 2 && C.cur && C.cur.pg ? C.cur.pg[i] : null, P1 = pg != null ? pool.filter(r => r.pt && r.pt[i] === 1 && r.f[i] != null).map(r => num(r.f[i])) : null, part = !!(P1 && P1.length);
        /* 版 2：選手の数の条件は「出る確率 × 出たときの値（選ぶ力をかける）＋ 出ない確率 × 0」。出るかどうかは種では選べない（ローテーション・休養） */
        const p = SV(C) >= 2 ? pmfOf2(part ? P1 : recs.map(num), c.max) : pmfOf(part ? P1 : recs.map(num)); if (SV(C) >= 2) m.p1 = p; let [mu] = meanVar(p); if (part) mu *= pg; let dir = 0; if (c.hi === INF && c.lo !== -INF) dir = 1; else if (c.lo === -INF && c.hi !== INF) dir = -1; else { const exp = C.st[i].sum + mu * c.restFrom[gi]; dir = exp < c.lo ? 1 : exp > c.hi ? -1 : 0; } let q = selPmf(p, kc, dir); m.dir = dir;
        if (part) { const q2 = new Float64Array(q.length); for (let k = 0; k < q.length; k++) q2[k] = pg * q[k]; q2[0] += 1 - pg; q = q2; m.pg = pg; m.n1 = P1.length; }
        if (R * (q.length - 1) <= 4000) { m.cdf = convPow(q, R); } else { const [mq, vq] = meanVar(q); m.mean = mq * R; m.sd = Math.sqrt(Math.max(1e-9, vq * R)); } m.vmax = p.length - 1; }
      else if (c.kind === 'rate') { const dim = c.parts.length * 2, mu = new Array(dim).fill(0); for (const f of recs) for (let j = 0; j < dim; j++) mu[j] += num(f[j]) / Math.max(1, recs.length); m.mu = mu;
        const T = []; for (let j = 0; j < dim; j++) T.push((j % 2 === 0 ? C.st[i].n[j >> 1] : C.st[i].d[j >> 1]) + mu[j] * c.restFrom[gi]); const g = new Array(dim).fill(0); let ok = true; for (let j = 0; j < c.parts.length; j++) { const s = c.parts[j][2], n = T[2 * j], d = T[2 * j + 1]; if (!(d > 0)) { ok = false; break; } g[2 * j] = s / d; g[2 * j + 1] = -s * n / (d * d); }
        m.ok = ok && recs.length > 1; if (m.ok) { const z = recs.map(f => g.reduce((a, gj, j) => a + gj * num(f[j]), 0)); const mz = z.reduce((a, b) => a + b, 0) / z.length, vz = z.reduce((a, b) => a + (b - mz) * (b - mz), 0) / (z.length - 1); const fT = rateVal(c, T.filter((_, j) => j % 2 === 0), T.filter((_, j) => j % 2 === 1)); const dir = c.hi === INF ? 1 : c.lo === -INF ? -1 : (fT < c.lo ? 1 : fT > c.hi ? -1 : 0); const [ek, vk] = ekv(kc); m.dz = dir * Math.sqrt(Math.max(0, vz)) * ek; m.vz = Math.max(1e-12, vz * (dir ? vk : 1)); m.dir = dir; } }
      else if (c.kind === 'streak') { let n0 = 0, nS = 0, nF = 0, su = 0, sp = 0, so = 0; for (const f of recs) { if (!f || !f.n) { n0++; continue; } if (f.r.length === 1) { nS++; su += f.r[0]; } else { nF++; sp += f.r[0]; so += f.r[f.r.length - 1]; } }
        const tot = recs.length || 1, p0 = (n0 + 0.5) / (tot + 1), q = (nS + 0.5) / (nS + nF + 1), u = nS ? su / nS : (c.gameLevel ? 1 : 3), pre = nF ? sp / nF : 0, post = nF ? so / nF : 0;
        const qs = c.avoid ? Math.pow(q, kc) : 1 - Math.pow(1 - q, kc); Object.assign(m, { p0, q, qs, u, pre, post }); m.V = this._cmpStreakDP(c, m, R, C.st[i]); }
      else if (c.kind === 'rank') { let w = 0, l = 0; for (const f of recs) { w += num(f[0]); l += num(f[1]); } const pw = (w + 1) / (w + l + 2); m.pw = pw; m.kc = kc; }
      M.push(m);
    }
    return { gi, seq: C.poolSeq, kfut, active, M };
  };
  /* 連続記録の見こみ（残り R 試合）：状態は いまの長さ s・数えたか x・残りの回数 o。期待値の長さで近似（線形の補間） */
  P._cmpStreakDP = function (c, m, R, st) {
    const N = c.avoid ? c.M : c.N, K = c.avoid ? 1 : Math.max(1, c.cnt - st.occ + 1), S = N + 1; /* s は 0..N（N は「届いた」） */
    const idx = (o, s, x) => (o * 2 + x) * S + s; let V = new Float64Array(K * 2 * S);
    for (let o = 0; o < K; o++) for (let s = 0; s < S; s++) for (let x = 0; x < 2; x++) V[idx(o, s, x)] = c.avoid ? 1 : (o === 0 ? 1 : 0);
    const at = (W, o, s, x) => { if (!c.avoid && o <= 0) return 1; if (s >= N) s = N; const a = Math.floor(s), t = s - a; if (t < 1e-9 || a >= N) return W[idx(o, Math.min(a, N), x)]; return W[idx(o, a, x)] * (1 - t) + W[idx(o, a + 1, x)] * t; };
    const p0 = m.p0, qs = m.qs, u = m.u, pre = m.pre, post = Math.min(m.post, N - 1e-6);
    for (let t = 0; t < R; t++) { const W = V; V = new Float64Array(W.length);
      for (let o = 0; o < K; o++) for (let x = 0; x < 2; x++) for (let s = 0; s < S; s++) { let val;
        if (c.avoid) { const sc = s + u >= N ? 0 : at(W, o, s + u, 0); const fl = s + pre >= N ? 0 : at(W, o, post, 0); val = p0 * W[idx(o, s, x)] + (1 - p0) * (qs * sc + (1 - qs) * fl); }
        else { if (o === 0) { val = 1; } else { const sc = (!x && s + u >= N) ? at(W, o - 1, N, 1) : at(W, o, x ? N : s + u, x); const fl = (!x && s + pre >= N) ? at(W, o - 1, post, 0) : at(W, o, post, 0); val = p0 * W[idx(o, s, x)] + (1 - p0) * (qs * sc + (1 - qs) * fl); } }
        V[idx(o, s, x)] = val; } }
    return { V, K, S, N, idx };
  };
  P._cmpPhi = function (c, m, st, i) {
    if (!m) return 0.5;
    if (c.kind === 'count') { const a = c.lo === -INF ? -INF : c.lo - st.sum, b = c.hi === INF ? INF : c.hi - st.sum; if (m.R === 0) return a <= 0 && 0 <= b ? 1 : 0; if (b < 0) return 0;
      if (m.cdf) { const L = m.cdf.length, cd = x => (x < 0 ? 0 : x >= L - 1 ? 1 : m.cdf[Math.floor(x)]); return Math.max(0, cd(b === INF ? L : b) - cd((a === -INF ? -1 : Math.ceil(a) - 1))); }
      return Math.max(0, ncdf(((b === INF ? INF : b + 0.5) - m.mean) / m.sd) - ncdf(((a === -INF ? -INF : a - 0.5) - m.mean) / m.sd)); }
    if (c.kind === 'rate') { if (m.R === 0 || !m.ok) { if (m.R === 0) { const v = rateVal(c, st.n, st.d); return Number.isFinite(v) && v >= c.lo - 1e-12 && v <= c.hi + 1e-12 ? 1 : 0; } return 0.5; }
      const n = st.n.map((x, j) => x + m.mu[2 * j] * m.R), d = st.d.map((x, j) => x + m.mu[2 * j + 1] * m.R), f0 = rateVal(c, n, d); if (!Number.isFinite(f0)) return 0.5; const mean = f0 + m.R * m.dz, sd = Math.sqrt(m.R * m.vz);
      return Math.max(0, ncdf((c.hi - mean) / sd) - ncdf((c.lo - mean) / sd)); }
    if (c.kind === 'streak') { const D = m.V; if (c.avoid) { if (st.best >= c.M) return 0; const s = Math.min(st.s, c.M - 1); return D.V[D.idx(0, Math.floor(s), 0)]; } const o = c.cnt - st.occ; if (o <= 0) return 1; if (o >= D.K) return 0; const s = Math.min(st.s, D.N); const a = Math.floor(s), t = s - a; const v0 = D.V[D.idx(o, Math.min(a, D.N), st.x ? 1 : 0)]; if (t < 1e-9 || a >= D.N) return v0; return v0 * (1 - t) + D.V[D.idx(o, a + 1, st.x ? 1 : 0)] * t; }
    if (c.kind === 'rank') { if (m.R === 0) return st.rank != null && st.rank >= c.lo && st.rank <= c.hi ? 1 : 0; if (!st.std) return 0.5; const my = this._cmpZ.my, me = st.std.find(r => r[0] === my); if (!me) return 0.5;
      const R = m.R, want = st.rank == null ? 0 : (st.rank > c.hi ? 1 : st.rank < c.lo ? -1 : 0), pw = want > 0 ? 1 - Math.pow(1 - m.pw, m.kc) : want < 0 ? Math.pow(m.pw, m.kc) : m.pw;
      const mW = me[1] + R * pw, sd = Math.sqrt(Math.max(0.25, R * pw * (1 - pw))), myDen = me[1] + me[2] + R, others = st.std.filter(r => r[0] !== my).map(r => { const den = r[1] + r[2]; const pr = den ? r[1] / den : 0.5; return (r[1] + pr * R) / (den + R); }).sort((a, b) => b - a);
      const pLE = k => { if (k <= 0) return 0; if (k > others.length) return 1; const thr = others[k - 1] * myDen; return ncdf((mW - thr) / sd); };
      return Math.max(0, pLE(c.hi) - pLE(c.lo - 1)); }
    return 0.5;
  };

  /* 候補（1試合の特徴）を点数にする：段ごとの Σ log Φ（HARD から順にくらべる）・HARD を破った数 */
  P._cmpScore = function (C, MD, gi, f, GR) {
    const CC = this._cmpCC, sums = [0, 0, 0, 0], loss = [0, 0, 0, 0], ph = new Array(CC.length), stat = new Array(CC.length); let vH = 0, vAny = 0;
    for (let i = 0; i < CC.length; i++) { const c = CC[i], inW = c.inW[gi], st1 = inW ? this._cmpStep(c, C.st[i], f[i], GR) : C.st[i], R = c.restAfter[gi]; let s = this._cmpCheck(c, st1, R);
      if (inW && dMiss(c, gi, GR)) s = 'violated';
      /* 版 2：この試行で条件の選手がけがをした：休むことが確かな試合（その条件の期間の中のもの）を残りの試合から引くと満たせないなら、破ったとする */
      if (s === 'pending' && GR && GR.injG && c.player && GR.injG[c.player] && R > 0) { let mw = 0; for (let g = gi + 1; g <= Math.min(c.inW.length - 1, gi + GR.injG[c.player]); g++) if (c.inW[g]) mw++; if (mw > 0 && this._cmpCheck(c, st1, R - mw) === 'violated') s = 'violated'; }
      let p = s === 'violated' ? 0 : s === 'met' ? 1 : MD ? this._cmpPhi(c, MD.M[i], st1, i) : 0.5; if (s === 'violated') { vAny++; if (c.tier === 0) vH++; }
      p = Math.max(1e-15, Math.min(1, p)); ph[i] = p; stat[i] = s; sums[c.tier] += Math.log(p); if (MD && MD.star) loss[c.tier] += Math.max(0, MD.star[i] - Math.log(p)); }
    const oop = !!(GR && GR.oop); if (oop) { vH++; vAny++; } /* 期間（月・日付まで）の外の試合（雨天中止で日程がずれた）は採らない */
    return { adm: vH === 0, vH, vAny, sums, loss, ph, stat, oop };
  };
  /* 段の重み：HARD の log Φ の差 1e-4 が HIGH の 0.1 にあたる（辞書式に近い。単純な合計ではない）。HARD を破る候補は必ず下 */
  const dMiss = (c, gi, GR) => !!(GR && c.dateAt && c.dateAt[gi] != null && GR.date !== c.dateAt[gi]); /* 日付の窓：計画のその試合が、雨天中止などで別の日になった */
  const scal = sc => (sc.adm ? 0 : -1e12 * (1 + sc.vH)) + 1e6 * sc.sums[0] + 1e3 * sc.sums[1] + sc.sums[2] + 1e-3 * sc.sums[3];
  const better = (a, b) => { if (!b) return true; if (a.adm !== b.adm) return a.adm; if (!a.adm && a.vH !== b.vH) return a.vH < b.vH; return scal(a) > scal(b) + 1e-9; };
  /* 版 2（納品130b）：段ごとの log Φ の和を幅 TAU で丸め、上の段から比べる（同じなら下の段で決める。SOFT は丸めない）。
     上の段に意味のある差（幅より大きい）があれば上の段で決める。幅より小さい差のために、下の段の大きい差を捨てない */
  const SV = C => (C && C.spec && C.spec.searchVersion) || 1;
  const TAU = [1e-4, 1e-3, 1e-2], LAM = [5e-4, 2e-3, 5e-3, 1e-2];
  const better2 = (a, b) => { if (!b) return true; if (a.adm !== b.adm) return a.adm; if (!a.adm && a.vH !== b.vH) return a.vH < b.vH; for (let t = 0; t < 3; t++) { const qa = Math.round(a.sums[t] / TAU[t]), qb = Math.round(b.sums[t] / TAU[t]); if (qa !== qb) return qa > qb; } return a.sums[3] > b.sums[3] + 1e-12; };
  const betterV = C => (SV(C) >= 2 ? better2 : better);
  /* 理想（その条件だけを見たときの一番よい Φ）：これまでの試行の記録の中で一番よいもの */
  P._cmpStar = function (C, MD, gi) {
    const CC = this._cmpCC, star = new Array(CC.length).fill(-INF);
    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (!c.inW[gi]) { const s = this._cmpCheck(c, C.st[i], c.restAfter[gi]); star[i] = Math.log(Math.max(1e-15, s === 'violated' ? 0 : s === 'met' ? 1 : this._cmpPhi(c, MD.M[i], C.st[i], i))); continue; }
      /* 記録の中の値に、1試合で一番よい出来事（数：これまでの一番大きい値〔1 以上〕と 0・連続：その試合はずっと続く）を足す。
         記録が少ないうちに「見たことのある一番よい値」だけを理想にすると、まだ出ていない出来事（完封負けなど）を理想に入れられないため */
      const cand = C.pool.map(r => r.f[i]);
      if (c.kind === 'count') { let mx = 1; for (const f of cand) if (num(f) > mx) mx = num(f); cand.push(0, Math.min(mx, c.max || mx)); }
      else if (c.kind === 'streak' && !c.avoid) { let U = c.gameLevel ? 1 : 4; for (const f of cand) if (f && f.n && f.r.length === 1 && f.r[0] > U) U = f.r[0]; cand.push({ r: [U], n: U }); }
      const seen = new Set(); for (const f of cand) { const key = JSON.stringify(f); if (seen.has(key)) continue; seen.add(key); if (c.kind === 'rank') continue; const st1 = this._cmpStep(c, C.st[i], f, null), s = this._cmpCheck(c, st1, c.restAfter[gi]); const p = s === 'violated' ? 0 : s === 'met' ? 1 : this._cmpPhi(c, MD.M[i], st1, i); const lp = Math.log(Math.max(1e-15, p)); if (lp > star[i]) star[i] = lp; }
      if (c.kind === 'rank') star[i] = 0; if (star[i] === -INF) star[i] = 0; }
    return star;
  };
  /* 単純な探索（くらべるための基準）：その試合でほしい出来事（負け・完封負け・本塁打なし・打順…）をぜんぶ持つ最初の試行。なければ数の多いもの */
  P._cmpWanted = function (C, gi, f, GR) {
    const CC = this._cmpCC; let have = 0, want = 0;
    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (!c.inW[gi]) continue; const st = C.st[i], st1 = this._cmpStep(c, st, f[i], GR), R1 = c.restFrom[gi]; let ok = true;
      if (this._cmpCheck(c, st, R1) === 'met' && !(c.kind === 'count' && c.hi !== INF) && !(c.kind === 'streak' && c.avoid)) continue; want++; if (dMiss(c, gi, GR)) continue;
      if (c.kind === 'count') { const v = num(f[i]), lo = c.lo === -INF ? -INF : (c.lo - st.sum) / R1, hi = c.hi === INF ? INF : (c.hi - st.sum) / R1; ok = v >= Math.min(lo, c.max) - 1e-9 && v <= Math.max(0, hi) + 1e-9; if (c.hi !== INF && st.sum + v > c.hi) ok = false; }
      else if (c.kind === 'rate') { let n = 0, d = 0, v = 0; for (let j = 0; j < c.parts.length; j++) { n = num(f[i][2 * j]); d = num(f[i][2 * j + 1]); if (!(d > 0)) { v = NaN; break; } v += c.parts[j][2] * n / d; } ok = !Number.isFinite(v) || (v >= c.lo && v <= c.hi); }
      else if (c.kind === 'streak') { const x = f[i]; if (c.avoid) ok = st1.best < c.M; else ok = !x.n || x.r.length === 1; }
      else if (c.kind === 'rank') { const wantW = st.rank == null || st.rank > c.hi; const wantL = st.rank != null && st.rank < c.lo; ok = wantW ? GR.res === 'W' : wantL ? GR.res === 'L' : true; }
      if (ok) have++; }
    return { have, want };
  };

  /* 版 2（納品130b）：ほしい出来事。選手の数の条件で、その選手がこの試合に出ていないなら、この試合では選べないので数えない。
     出ているなら、1 試合あたりの必要な数を「残りに必要な数 ÷（この試合＋この先で出る見こみの試合数）」にする */
  P._cmpWanted2 = function (C, gi, f, GR, pt) {
    const CC = this._cmpCC, pg = C.cur && C.cur.pg; let have = 0, want = 0; const miss = [];
    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (!c.inW[gi]) continue; const st = C.st[i], st1 = this._cmpStep(c, st, f[i], GR), R1 = c.restFrom[gi]; let ok = true;
      if (this._cmpCheck(c, st, R1) === 'met' && !(c.kind === 'count' && c.hi !== INF) && !(c.kind === 'streak' && c.avoid)) continue;
      let R1e = R1; if (c.kind === 'count' && pt && pt[i] != null && pg && pg[i] != null) { if (pt[i] === 0 && c.lo !== -INF) continue; R1e = 1 + pg[i] * Math.max(0, R1 - 1); }
      want++; if (dMiss(c, gi, GR)) { miss.push(i); continue; }
      if (c.kind === 'count') { const v = num(f[i]), lo = c.lo === -INF ? -INF : (c.lo - st.sum) / R1e, hi = c.hi === INF ? INF : (c.hi - st.sum) / R1e; ok = v >= Math.min(lo, c.max) - 1e-9 && v <= Math.max(0, hi) + 1e-9; if (c.hi !== INF && st.sum + v > c.hi) ok = false; }
      else if (c.kind === 'rate') { /* 版 2：この試合のあとの通算が範囲に入る、または範囲に近づけばよい。出ていなければ（分子も分母も 0）変わらないのでよい。まだ通算が無ければ範囲に入ること */
        const N = st.n.slice(), D = st.d.slice(); let any = false; for (let j = 0; j < c.parts.length; j++) { const n = num(f[i][2 * j]), d = num(f[i][2 * j + 1]); if (d > 0 || n > 0) any = true; N[j] += n; D[j] += d; }
        if (any) { const dist = v => (!Number.isFinite(v) ? INF : v < c.lo ? c.lo - v : v > c.hi ? v - c.hi : 0), v0 = rateVal(c, st.n, st.d), v1 = rateVal(c, N, D); ok = dist(v1) === 0 || (Number.isFinite(v0) && dist(v1) < dist(v0) - 1e-12); } }
      else if (c.kind === 'streak') { const x = f[i]; if (c.avoid) ok = st1.best < c.M; else ok = !x.n || x.r.length === 1; }
      else if (c.kind === 'rank') { const wantW = st.rank == null || st.rank > c.hi; const wantL = st.rank != null && st.rank < c.lo; ok = wantW ? GR.res === 'W' : wantL ? GR.res === 'L' : true; }
      if (ok) have++; else miss.push(i); }
    return { have, want, miss };
  };
  /* 版 2：試行ごとの、条件の選手がその試合に出たか（打者は打席 1 以上・投手は登板 1。選手のない条件・起用の条件は null） */
  P._cmpPart = function (GR) { const B = GR.B, Pp = GR.Pp; return this._cmpCC.map(c => { if (!c.player || c.type === 'usage') return null; if (c.type === 'pitcher') { const d = GR.pit[c.player]; return d && num(d[Pp.G]) > 0 ? 1 : 0; } const d = GR.bat[c.player]; return d && num(d[B.PA]) > 0 ? 1 : 0; }); };
  /* 版 2：この先の 1 試合に出る確率。いまのシーズンの記録（確定した状態の、その選手の試合数 ÷ チームの試合数）。試合を始めるときに 1 回だけ計算して C.cur.pg に残す（再開しても同じ） */
  P._cmpPg = function (C, i) { const c = this._cmpCC[i]; if (!c.player || c.type === 'usage') return null; try { const S = this._N().S, st = S.st[C.my] || [], tg = num(st[0]) + num(st[1]) + num(st[2]); if (!(tg >= 1)) return null; const B = this._cmpB || (this._cmpB = this.ev('B')), Pp = this._cmpPp || (this._cmpPp = this.ev('Pp')); const g = c.type === 'pitcher' ? num((S.ps[c.player] || [])[Pp.G]) : num((S.bs[c.player] || [])[B.G]); return Math.max(0.02, Math.min(0.98, g / tg)); } catch (e) { return null; } };
  /* 版 2：この試合で出うる候補の分布。これまでの試合の試行の記録（最大 600）をいまの状態に当てはめ、選手の出場は、この試合の試行の多数に合わせて入れかえる
     （出ていない試合なら 0、出ている試合なら出た試行の値）。この試合の試行はそのまま。キャッシュは campaign.json に入れない（再開したら同じ記録から作りなおす） */
  P._cmpSamp = function (C, MD, gi) {
    const cur = C.cur, CC = this._cmpCC, pn = cur.pn || [], maj = CC.map((c, i) => c.kind !== 'count' || !pn[i] ? null : pn[i][0] > pn[i][1] ? 1 : pn[i][1] > pn[i][0] ? 0 : null);
    const key = C.id + '|' + gi + '|' + MD.seq + '|' + maj.join(','); let S0 = this._cmpSampC;
    if (!S0 || S0.key !== key) {
      const past = C.pool.filter(r => r.g < gi), R = past.length > 600 ? past.slice(past.length - 600) : past;
      const P1 = CC.map((c, i) => maj[i] === 1 ? C.pool.filter(r => r.pt && r.pt[i] === 1).map(r => r.f[i]) : null);
      const list = R.map(r => { let f = r.f; for (let i = 0; i < CC.length; i++) { if (maj[i] == null || !r.pt || r.pt[i] == null) continue; if (maj[i] === 0 && r.pt[i] === 1) { if (f === r.f) f = f.slice(); f[i] = 0; } else if (maj[i] === 1 && r.pt[i] === 0 && P1[i].length) { if (f === r.f) f = f.slice(); f[i] = P1[i][r.s % P1[i].length]; } }
        const sc = this._cmpScore(C, MD, gi, f, null); return { adm: sc.adm, s: sc.sums.slice() }; });
      S0 = this._cmpSampC = { key, list, cur: new Map() }; }
    for (const r of C.pool) { if (r.g !== gi || S0.cur.has(r.s)) continue; const sc = this._cmpScore(C, MD, gi, r.f, null); S0.cur.set(r.s, { adm: sc.adm, s: sc.sums.slice() }); }
    return S0;
  };
  /* 版 2：もう 1 回試したときに、段ごとの達成の見こみ（段の Φ の積）がどれだけ上がりそうか（期待される改善量）。上の段を幅 TAU より悪くしない試行だけを数える */
  P._cmpEI = function (C, b) {
    const S0 = this._cmpSamp(C, this._cmpMD, C.gi), bq = [0, 1, 2].map(t => Math.round(b.sc.sums[t] / TAU[t])), bp = b.sc.sums.map(Math.exp), ei = [0, 0, 0, 0], comp = [0, 0, 0, 0]; let n = 0;
    const add = x => { n++; if (!x.adm) return; for (let t = 0; t < 4; t++) { comp[t]++; const g = Math.exp(x.s[t]) - bp[t]; if (g > 0) ei[t] += g; if (t < 3 && Math.round(x.s[t] / TAU[t]) < bq[t]) break; } };
    for (const x of S0.list) add(x); for (const x of S0.cur.values()) add(x);
    const eiS = n ? ei.map(v => v / n) : ei;
    /* 数の条件は、モデルの 1 試合の分布（裾をふくむ）からも計算する：その条件だけがよくなったときの段の見こみの上がり方の期待値 × 上の段をこわさない試行の割合。
       見本にまだ出ていない出来事（完封勝ちなど）も数えるため。見本からの値と大きいほうを使う */
    const MD = this._cmpMD, CC = this._cmpCC, gi = C.gi, pn = C.cur.pn || [], eiA = [0, 0, 0, 0];
    for (let i = 0; i < CC.length; i++) { const c = CC[i], m = MD && MD.M[i]; if (c.kind !== 'count' || !c.inW[gi] || !m || !m.p1) continue;
      if (m.pg != null && pn[i] && !(pn[i][0] > 0 && pn[i][0] >= pn[i][1])) continue; /* その選手がこの試合に出ていない：この試合では選べない */
      const t = c.tier, st = C.st[i], R = c.restAfter[gi], base = b.sc.ph[i]; let oth = 1; for (let j = 0; j < CC.length; j++) if (j !== i && CC[j].tier === t) oth *= b.sc.ph[j];
      let e = 0; for (let v = 0; v < m.p1.length; v++) { const pv = m.p1[v]; if (pv < 1e-12) continue; const st1 = this._cmpStep(c, st, v, null), s2 = this._cmpCheck(c, st1, R); const ph = s2 === 'violated' ? 0 : s2 === 'met' ? 1 : this._cmpPhi(c, m, st1, i); if (ph > base) e += pv * (ph - base); }
      eiA[t] += e * oth; }
    return eiS.map((v, t) => Math.max(v, eiA[t] * (comp[t] + 0.5) / (n + 1)));
  };
  /* 版 2：HARD を守れないのが、選手がこの試合のどの試行にも出ていないためだけか（休養・ベンチ）。そうなら、その選手の名前を残す */
  P._cmpAbsent = function (C, b) { const cur = C.cur, pn = cur.pn; if (!pn) return false; const ids = []; for (let i = 0; i < this._cmpCC.length; i++) { const c = this._cmpCC[i]; if (c.tier !== 0 || b.sc.stat[i] !== 'violated') continue; if (!c.player || !pn[i] || pn[i][0] !== 0) return false; ids.push(c.player); } if (!ids.length) return false; cur.absent = [...new Set(ids)]; return true; };

  // ---------------------------------------------------------------------------------------------
  //  チェックポイント（原子的に書く：一時ファイル → fsync → 名前を変える → フォルダの fsync。campaign.json は状態のファイルのあとに書く）
  // ---------------------------------------------------------------------------------------------
  const writeAtomic = (file, data) => { const tmp = file + '.tmp'; const fd = fs.openSync(tmp, 'w'); try { fs.writeSync(fd, data); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } fs.renameSync(tmp, file); try { const dfd = fs.openSync(path.dirname(file), 'r'); try { fs.fsyncSync(dfd); } finally { fs.closeSync(dfd); } } catch (e) { } };
  P._cmpStateText = function () { return this.saveText(); };
  P._cmpWriteState = function (C, name) { const txt = this._cmpStateText(), h = sha(txt), gz = zlib.gzipSync(Buffer.from(txt, 'utf8'), { level: 1 }); writeAtomic(path.join(C.dir, name), gz); return { file: name, sha256: h, bytes: gz.length }; };
  P._cmpJson = function (C) { const { dir, ...rest } = C; if (rest.cur) { const strip = c => (c ? { ...c, GR: c.GR ? { rank: c.GR.rank, std: c.GR.std, ...(c.GR.injG ? { injG: c.GR.injG } : {}) } : null } : c); rest.cur = { ...rest.cur, best: strip(rest.cur.best), cands: (rest.cur.cands || []).map(strip) }; } return JSON.stringify(rest); };
  P._cmpCheckpoint = function (C, why) {
    if (!C.dir) return null; const t0 = nowMs(); fs.mkdirSync(C.dir, { recursive: true });
    const prev = C.ckpt && C.ckpt.file; const name = `state-${String(C.gi).padStart(4, '0')}.json.gz`; let ck;
    const txt = this._cmpStateText(), h = sha(txt); if (prev === name && C.ckpt.games === C.gi && C.ckpt.sha256 === h) ck = C.ckpt; else { writeAtomic(path.join(C.dir, name), zlib.gzipSync(Buffer.from(txt, 'utf8'), { level: 1 })); ck = { file: name, sha256: h, games: C.gi }; }
    C.ckpt = ck; C.ckptAt = this._cmpIso(); C.ckptWhy = why; writeAtomic(path.join(C.dir, 'campaign.json'), this._cmpJson(C));
    /* 2つ前より古い状態のファイルを消す（いまの1つ前は残す：campaign.json を書く途中で止まっても、前の campaign.json が指すファイルが残る） */
    try { const keep = new Set([ck.file, prev, C.init && C.init.file].filter(Boolean)); for (const f of fs.readdirSync(C.dir)) if (/^state-\d+\.json\.gz$/.test(f) && !keep.has(f)) fs.unlinkSync(path.join(C.dir, f)); } catch (e) { }
    C.used.ckptMs = (C.used.ckptMs || 0) + (nowMs() - t0); C.used.ckpts = (C.used.ckpts || 0) + 1; return ck;
  };
  P._cmpReadState = function (dir, ck) { const buf = fs.readFileSync(path.join(dir, ck.file)); const txt = zlib.gunzipSync(buf).toString('utf8'); if (sha(txt) !== ck.sha256) throw bad('CHECKPOINT_CORRUPT', `区切りの状態のファイル ${ck.file} の中身が記録（sha256）と違う`); return txt; };
  /* 区切りの状態を読みこむ（自分で書いたものなので、乱数・時計はそのまま戻す） */
  P._cmpLoadStateText = function (txt, C) { const raw = JSON.parse(txt); const G = this.G; G.state = raw.state; G.stack = []; G.morningNotes = []; this.API.openNPB(G); this.w.__rng.setState(raw.meta.rng); if (raw.meta.clock != null && this.w.__detSet) this.w.__detSet(raw.meta.clock); try { this._bpSync(); } catch (e) { } this._syncEngineRefs(); if (C && C.fresh >= 2) this._cmpLoadLike(); };

  // ---------------------------------------------------------------------------------------------
  //  設定（打順の固定・一軍／二軍の固定・抑え・先発の順番）：始めるときに覚えて入れ、終わるときに戻す
  // ---------------------------------------------------------------------------------------------
  P._cmpSettingsBackup = function (N, my) { const K = N.mgr, T = N.L.teams[my], roles = {}; for (const id of [...(T.pit || []), ...(T.fp || [])]) { const p = N.L.players[id]; if (p) roles[id] = p.role === undefined ? null : p.role; } return { lk: K.lk === undefined ? '__none__' : JSON.parse(JSON.stringify(K.lk)), cl: K.cl === undefined ? '__none__' : K.cl, rot: K.rot === undefined ? '__none__' : JSON.parse(JSON.stringify(K.rot)), roles }; };
  P._cmpSettingsApply = function (C) {
    const N = this._N(), K = N.mgr, my = C.my, T = N.L.teams[my], applied = [], warn = []; const kmLk = this.ev('kmLk');
    for (const c of this._cmpCC) { if (!c.usage || !C.spec.applySettings) continue; const every = c.op === 'every' || (c.lo >= c.nW && c.nW > 0);
      if (c.usage === 'slot' && every) { const dhLg = C.lg === 'P'; const maxS = dhLg ? 9 : 8; if (c.slot > maxS) { warn.push(`${c.id}：DH のない試合では ${c.slot} 番は固定できない（打順の固定は 1〜${maxS} 番）。確かめるだけにする`); continue; } const L = kmLk(N); for (const k of Object.keys(L.slot)) if (L.slot[k] === c.player && +k !== c.slot) delete L.slot[k]; L.slot[c.slot] = c.player; applied.push({ cond: c.id, what: 'slot', slot: c.slot, player: c.player }); }
      if (c.usage === 'firstTeam' && every) { const L = kmLk(N); L.up[c.player] = true; delete L.dn[c.player]; applied.push({ cond: c.id, what: 'lockFirst', player: c.player }); }
      if (c.usage === 'farm' && every) { const L = kmLk(N); L.dn[c.player] = true; delete L.up[c.player]; applied.push({ cond: c.id, what: 'lockFarm', player: c.player }); }
      if (c.usage === 'closer' && every) { K.cl = c.player; applied.push({ cond: c.id, what: 'closer', player: c.player }); }
      if (c.usage === 'rotation' && every) { this.ev('kmSetRotation')(N, c.set); applied.push({ cond: c.id, what: 'rotation', players: c.set }); } }
    return { applied, warn };
  };
  P._cmpSettingsRestore = function (C) {
    const N = this._N(); if (!N || !C.settings || !C.settings.backup || C.settings.restored) return false; const K = N.mgr, b = C.settings.backup;
    if (b.lk === '__none__') delete K.lk; else K.lk = JSON.parse(JSON.stringify(b.lk)); if (b.cl === '__none__') delete K.cl; else K.cl = b.cl; if (b.rot === '__none__') delete K.rot; else K.rot = JSON.parse(JSON.stringify(b.rot));
    for (const [id, r] of Object.entries(b.roles || {})) { const p = N.L.players[id]; if (!p) continue; if (r === null) delete p.role; else p.role = r; }
    C.settings.restored = true; return true;
  };

  // ---------------------------------------------------------------------------------------------
  //  できるかどうか（始める前・試合ごと）：条件どうしの矛盾（数学）・制度の上の不可能・いまの状態からの不可能・確率の上の難しさを分ける
  //  「見つからなかった」だけでは不可能にしない。不可能と言うのは、上限・下限の計算で証明できたときだけ
  // ---------------------------------------------------------------------------------------------
  P._cmpFeasible = function (Z, CC, C) {
    const issues = [...Z.issues], V = new Map(), G = Z.G;
    const mx = (ent, st) => { if (ent === 'team') return TEAM[st] != null ? TEAM[st] : 99; if (ent.startsWith('b:')) return BAT[st] ? BAT[st][1] : BAT_D[st] != null ? BAT_D[st] : 52; if (ent.startsWith('p:')) return PIT[st] ? PIT[st][1] : 99; return 1; };
    const vget = (wk, n, ent, st) => { const k = `${wk}|${ent}|${st}`; let v = V.get(k); if (!v) { v = { k, wk, n, ent, st, lo: 0, hi: mx(ent, st) * n, src: new Set() }; V.set(k, v); } return v; };
    const winsOf = new Map(); const wkOf = c => { winsOf.set(c.winKey, c.nW); return c.winKey; };
    for (const c of CC) { const wk = wkOf(c), n = c.nW;
      const ent = c.type === 'team' ? 'team' : c.usage ? (c.usage === 'rotation' ? 'team' : 'u:' + c.player) : (c.type === 'batter' ? 'b:' : 'p:') + c.player;
      if (c.kind === 'count') { const st = c.usage ? (c.usage === 'slot' ? 'slot' + c.slot : c.usage === 'pos' ? 'pos' + c.pos : c.usage) : c.stat; if (c.scope === 'season') continue; const v = vget(wk, n, ent, st); if (c.lo !== -INF && c.lo > v.lo) { v.lo = c.lo; } if (c.hi !== INF && c.hi < v.hi) v.hi = c.hi; v.src.add(c.id); }
      if (c.kind === 'streak' && !c.avoid) { const need = c.cnt * c.N; const map = { winStreak: ['team', 'W'], loseStreak: ['team', 'L'], shutoutLStreak: ['team', 'shutoutL'], shutoutWStreak: ['team', 'shutoutW'], hitGames: ['b:' + c.player, 'hitGame'], playedGames: ['u:' + c.player, 'appear'], hitlessPA: ['b:' + c.player, 'PA'], hitlessAB: ['b:' + c.player, 'AB'], hitsAB: ['b:' + c.player, 'H'], hrPA: ['b:' + c.player, 'HR'], kPA: ['b:' + c.player, 'K'], consecK: ['p:' + c.player, 'K'], scorelessOuts: ['p:' + c.player, 'OUT'] }[c.stat];
        if (map) { const v = vget(wk, n, map[0], map[1]); if (need > v.lo) v.lo = need; v.src.add(c.id); }
        if (c.gameLevel) { const req = c.cnt * c.N + (c.cnt - 1); if (req > n) issues.push({ class: 'impossible_math', cond: c.id, msg: `長さ ${c.N} の連続を ${c.cnt} 回（間に1試合以上の区切り）には ${req} 試合が要るが、期間（窓）は ${n} 試合`, alt: `長さを ${Math.max(1, Math.floor((n - (c.cnt - 1)) / c.cnt))} 以下にする・回数を ${Math.max(1, Math.floor((n + 1) / (c.N + 1)))} 以下にする・期間を ${req} 試合以上にする` }); }
        else { const req = c.cnt * c.N + (c.cnt - 1); if (req > n * c.unitMax) issues.push({ class: 'impossible_math', cond: c.id, msg: `連続 ${c.N} を ${c.cnt} 回には ${req} 単位が要るが、${n} 試合の上限は ${n * c.unitMax}` }); } }
      if (c.kind === 'rate' && c.scope === 'period') { for (const [nn, dn] of c.parts) { const enti = c.type === 'team' ? 'team' : (c.type === 'batter' ? 'b:' : 'p:') + c.player; const dmap = { AB: 'AB', OBD: 'PA', RAB: 'RAB', OUT: 'OUT', WL: null }; if (dmap[dn]) { const v = vget(wk, n, enti, dmap[dn]); if (v.lo < 1) v.lo = 1; v.src.add(c.id); } } if (c.lo > 0 && c.parts.length === 1) { const nn = c.parts[0][0], nmap = { H: 'H', W: 'W', TB: 'H', OB: null, RH: 'RH', ER: 'ER', BBH: null }; const enti = c.type === 'team' ? 'team' : (c.type === 'batter' ? 'b:' : 'p:') + c.player; if (nmap[nn]) { const v = vget(wk, n, enti, nmap[nn]); if (v.lo < 1) v.lo = 1; v.src.add(c.id); } } }
      if (c.player && c.type !== 'team') { for (const s2 of ['appear', 'firstTeam', 'farm', 'start']) vget(wk, n, 'u:' + c.player, s2); }
    }
    // 規則（同じ窓の中の数どうし）
    const rules = [];
    const le = (a, b, ka = 1, kb = 1) => rules.push(() => { let ch = false; if (ka * a.hi > kb * b.hi) { a.hi = Math.floor(kb * b.hi / ka + 1e-9); b.src.forEach(x => a.src.add(x)); ch = true; } if (ka * a.lo > kb * b.lo) { b.lo = Math.ceil(ka * a.lo / kb - 1e-9); a.src.forEach(x => b.src.add(x)); ch = true; } return ch; });
    const sumLe = (as, b) => rules.push(() => { let ch = false; const slo = as.reduce((t, a) => t + a.lo, 0); if (slo > b.lo) { b.lo = slo; as.forEach(a => a.src.forEach(x => b.src.add(x))); ch = true; } for (const a of as) { const oth = slo - a.lo; if (b.hi - oth < a.hi) { a.hi = Math.max(0, b.hi - oth); b.src.forEach(x => a.src.add(x)); as.forEach(o => { if (o !== a) o.src.forEach(x => a.src.add(x)); }); ch = true; } } return ch; });
    const cap = (a, f) => rules.push(() => { const h = f(); if (h < a.hi) { a.hi = Math.max(0, h); return true; } return false; });
    for (const [wk, n] of winsOf) { const has = (ent, st) => V.has(`${wk}|${ent}|${st}`), g = (ent, st) => vget(wk, n, ent, st);
      const ents = new Set([...V.values()].filter(v => v.wk === wk).map(v => v.ent));
      if ([...V.values()].some(v => v.wk === wk && v.ent === 'team')) { const W = g('team', 'W'), L = g('team', 'L'), D = g('team', 'D'), RS = g('team', 'RS'), RA = g('team', 'RA'), HR = g('team', 'HR'), SOL = g('team', 'shutoutL'), SOW = g('team', 'shutoutW');
        rules.push(() => { let ch = false; for (const [a, b, c2] of [[W, L, D], [L, W, D], [D, W, L]]) { const h = n - b.lo - c2.lo; if (h < a.hi) { a.hi = Math.max(-1, h); b.src.forEach(x => a.src.add(x)); c2.src.forEach(x => a.src.add(x)); ch = true; } const l = n - b.hi - c2.hi; if (l > a.lo) { a.lo = l; ch = true; } } return ch; });
        le(SOL, L); le(SOW, W); for (const k of ['comebackW', 'walkoffW', 'blowoutW']) if (has('team', k)) le(g('team', k), W); for (const k of ['comebackL', 'walkoffL', 'blowoutL']) if (has('team', k)) le(g('team', k), L);
        rules.push(() => { let ch = false; const h1 = 99 * (n - SOL.lo); if (h1 < RS.hi) { RS.hi = Math.max(0, h1); SOL.src.forEach(x => RS.src.add(x)); ch = true; } const h2 = 99 * (n - SOW.lo); if (h2 < RA.hi) { RA.hi = Math.max(0, h2); SOW.src.forEach(x => RA.src.add(x)); ch = true; } return ch; });
        le(W, RS); le(L, RA); le(HR, RS); if (has('team', 'grandSlam')) { le(g('team', 'grandSlam'), HR); le(g('team', 'grandSlam'), RS, 4, 1); }
        const bats = [...ents].filter(e => e.startsWith('b:')); if (bats.length) { sumLe(bats.map(b => g(b, 'HR')), HR); sumLe(bats.map(b => g(b, 'RBI')), RS); sumLe(bats.map(b => g(b, 'R')), RS); }
        const pits = [...ents].filter(e => e.startsWith('p:')); if (pits.length) { sumLe(pits.map(p => g(p, 'W')), W); sumLe(pits.map(p => g(p, 'L')), L); sumLe(pits.map(p => g(p, 'R')), RA); } }
      for (const e of ents) { if (e.startsWith('b:')) { const q = s => g(e, s); le(q('HR'), q('H')); le(q('H'), q('AB')); le(q('AB'), q('PA')); le(q('2B'), q('H')); le(q('3B'), q('H')); le(q('multiHit'), q('H'), 3, 1); le(q('multiHR'), q('HR'), 2, 1); le(q('grandSlam'), q('HR')); le(q('grandSlam'), q('RBI'), 4, 1); le(q('HR'), q('RBI')); le(q('HR'), q('R')); le(q('hitGame'), q('H')); le(q('hitGame'), q('G')); le(q('multiHit'), q('hitGame')); le(q('multiHR'), q('G')); le(q('PA'), q('G'), 1, 13); le(q('G'), g('u:' + e.slice(2), 'appear')); }
        if (e.startsWith('p:')) { const q = s => g(e, s); for (const s of ['W', 'L', 'SV', 'HLD', 'GS', 'CG', 'SHO', 'QS']) le(q(s), q('G')); sumLe([q('W'), q('L')], q('G')); le(q('HR'), q('H')); le(q('ER'), q('R')); le(q('K'), q('BF')); sumLe([q('H'), q('BB'), q('HBP')], q('BF')); le(q('OUT'), q('G'), 1, 60); le(q('G'), g('u:' + e.slice(2), 'appear')); le(q('SHO'), q('CG')); le(q('CG'), q('GS')); }
        if (e.startsWith('u:')) { const q = s => g(e, s); le(q('start'), q('appear')); le(q('appear'), q('firstTeam')); le(q('sub'), q('appear')); le(q('ph'), q('sub')); sumLe([q('farm'), q('firstTeam')], { lo: 0, hi: n, src: new Set() }); for (const v of [...V.values()].filter(v => v.wk === wk && v.ent === e && /^(slot|pos)/.test(v.st))) le(v, q('start')); const slots = [...V.values()].filter(v => v.wk === wk && v.ent === e && /^slot/.test(v.st)); if (slots.length > 1) sumLe(slots, q('start')); }
      }
      const bySlot = {}; for (const v of V.values()) if (v.wk === wk && /^slot\d$/.test(v.st)) (bySlot[v.st] || (bySlot[v.st] = [])).push(v); for (const L2 of Object.values(bySlot)) if (L2.length > 1) sumLe(L2, { lo: 0, hi: n, src: new Set() });
    }
    // 窓どうし（同じ選手・同じ数で、窓 A が窓 B にふくまれる）
    const vs = [...V.values()]; for (const a of vs) for (const b of vs) { if (a === b || a.ent !== b.ent || a.st !== b.st || a.wk === b.wk) continue; const A = a.wk === 'all' ? null : a.wk.split(',').map(Number), Bw = b.wk === 'all' ? null : b.wk.split(',').map(Number); const sub = Bw === null ? true : A === null ? false : A.every(x => Bw.includes(x)); if (!sub) continue; const m = mx(a.ent, a.st); le(a, b); rules.push(() => { const h = a.hi + m * (b.n - a.n); if (h < b.hi) { b.hi = h; a.src.forEach(x => b.src.add(x)); return true; } const l = b.lo - m * (b.n - a.n); if (l > a.lo) { a.lo = l; b.src.forEach(x => a.src.add(x)); return true; } return false; }); }
    // 最初の矛盾が出たところで止める（その先の伝わりは、もとの矛盾から出た見かけのものなので出さない）
    const anyBad = () => { for (const v of V.values()) if (v.lo > v.hi) return true; return false; };
    let stop = anyBad();
    for (let it = 0; it < 200 && !stop; it++) { let ch = false; for (const r of rules) { if (r()) { ch = true; if (anyBad()) { stop = true; break; } } } if (!ch) break; }
    const nm = v => `${v.ent === 'team' ? 'チーム' : v.ent.slice(2)}の${v.st}（${v.wk === 'all' ? '期間' : '試合 ' + v.wk.split(',').map(x => +x + 1).join('・')}）`;
    for (const v of V.values()) if (v.lo > v.hi) issues.push({ class: 'impossible_math', cond: [...v.src].join(','), msg: `${nm(v)} は ${v.lo} 以上かつ ${v.hi} 以下が要る（矛盾）`, conds: [...v.src], alt: `${[...v.src].join('・')} のどれかを外す・ゆるめる・別の試合にする` });
    // いまの状態から（期間の初め）
    if (C) for (let i = 0; i < CC.length; i++) { const c = CC[i], s = this._cmpCheck(c, C.st[i], c.restFrom[C.gi]); if (s === 'violated') issues.push({ class: 'impossible_state', cond: c.id, msg: `${c.id}：いまの成績と残りの試合（${c.restFrom[C.gi]}）では届かない（上限・下限の計算）` }); }
    // 起用の制度：二軍固定なのに一軍にいる・一軍固定なのに二軍にいる（入れかえは監督の判断なので、自動ではしない）
    const N = this._N(), T = N.L.teams[Z.my]; for (const c of CC) { if (!c.usage || !(c.op === 'every')) continue; if (c.usage === 'farm' && [...(T.bat || []), ...(T.pit || [])].includes(c.player) && c.inW[0]) issues.push({ class: 'needs_roster_move', cond: c.id, msg: `${c.player}（${c.pname || ''}）はいま一軍にいる。二軍固定にするには、先に rosterAction（roster.swap）で二軍に入れかえる`, alt: '入れかえてから始める' }); if ((c.usage === 'firstTeam' || c.usage === 'start' || c.usage === 'slot' || c.usage === 'appear' || c.usage === 'pos') && [...(T.fb || []), ...(T.fp || [])].includes(c.player) && c.inW[0]) issues.push({ class: 'needs_roster_move', cond: c.id, msg: `${c.player}（${c.pname || ''}）はいま二軍にいる。先に rosterAction（roster.swap）で一軍に上げる`, alt: '入れかえてから始める' }); if (c.usage === 'slot' && c.slot === 9 && Z.lg !== 'P') issues.push({ class: 'warning', cond: c.id, msg: 'DH のない試合の 9 番は固定の設定ができないので、確かめるだけ（入れられない）' }); }
    const hard = issues.filter(x => x.class !== 'warning');
    const byCond = {}; for (const x of hard) for (const id of String(x.cond || '').split(',').filter(Boolean)) byCond[id] = x.class;
    const status = hard.some(x => x.class === 'impossible_math') ? 'contradiction' : hard.length ? 'impossible' : 'ok';
    return { status, issues, byCond };
  };

  // ---------------------------------------------------------------------------------------------
  //  キャンペーンの中身（C）。保存するのは JSON にできるものだけ
  // ---------------------------------------------------------------------------------------------
  P._cmpNeed = function () { const C = this._camp; if (!C) throw bad('NO_CAMPAIGN', 'キャンペーンがありません（campaignStart で始める・campaignResume で区切りから読みこむ）'); return C; };
  P._cmpSeed = (C, gi, t) => ((fnv(`${C.spec.seed}:${gi}:${t}`) % 2147483645) + 1) >>> 0;
  P._cmpMem = function (C) { const m = process.memoryUsage(); if (m.rss > C.mem.maxRss) C.mem.maxRss = m.rss; if (m.heapUsed > C.mem.maxHeap) C.mem.maxHeap = m.heapUsed; return m; };
  P._cmpCondView = function (C, i, extra) {
    const c = this._cmpCC[i], st = C.st[i], R = !C.periodOver && c.restFrom[Math.min(C.gi, C.G - 1)] != null && C.gi < C.G ? c.restFrom[C.gi] : 0, s = this._cmpCheck(c, st, R);
    const o = { id: c.id, tier: c.tierS, type: c.type, stat: c.usage ? `usage.${c.usage}` : c.stat, player: c.player, name: c.pname || null, status: s, remainingGames: R };
    if (c.kind === 'count') { o.value = st.sum; o.target = [c.lo === -INF ? null : c.lo, c.hi === INF ? null : c.hi]; if (c.lo !== -INF) { o.need = Math.max(0, c.lo - st.sum); if (c.max === 1) o.slack = R - o.need; } if (c.hi !== INF) o.room = c.hi - st.sum; }
    else if (c.kind === 'rate') { o.value = r4(rateVal(c, st.n, st.d)); o.target = [c.lo === -INF ? null : c.lo, c.hi === INF ? null : c.hi]; o.totals = { n: st.n, d: st.d }; }
    else if (c.kind === 'streak') { o.value = st.best; o.current = st.s; o.occurrences = st.occ; o.target = c.avoid ? { longestBelow: c.M } : { length: c.N, count: c.cnt }; if (!c.avoid) o.need = Math.max(0, c.cnt - st.occ); }
    else if (c.kind === 'rank') { o.value = st.rank; o.target = [c.lo, c.hi]; }
    if (st && st.dmiss) o.reason = { code: 'DATE_MOVED', games: st.dmiss, msg: '指定した日の試合が、雨天中止などで別の日になった（その日の試合として数えない）' };
    if (extra && extra.phi != null) o.estimate = r4(extra.phi);
    return o;
  };
  P._cmpProgress = function (C) {
    const m = process.memoryUsage(), sched = C.sched || [];
    return { id: C.id, status: C.status, strategy: C.spec.strategy, searchVersion: SV(C), period: { games: C.G, from: sched[0] && sched[0].date, to: sched[C.G - 1] && sched[C.G - 1].date }, gamesCommitted: C.gi, date: this._date(),
      tries: C.used.tries, accepted: C.gi, rejected: Math.max(0, C.used.tries - C.gi), rebuilds: C.used.rebuilds, errors: C.used.errors, budget: { maxTries: C.spec.maxTries, left: Math.max(0, C.spec.maxTries - C.used.tries) },
      avgTryMs: C.used.tries ? Math.round(C.used.tryMs / C.used.tries) : null, elapsedSec: Math.round((C.used.ms + (C.status === 'running' && this._cmpRunT0 ? nowMs() - this._cmpRunT0 : 0)) / 1000), memory: { maxRssMB: MBf(C.mem.maxRss), maxHeapMB: MBf(C.mem.maxHeap), rssMB: MBf(m.rss), heapMB: MBf(m.heapUsed), releases: C.mem.gc, poolRecords: C.pool.length },
      current: C.cur ? { game: C.cur.gi + 1, tries: C.cur.t, best: C.cur.best ? { try: C.cur.best.t, seed: C.cur.best.seed, admissible: C.cur.best.sc.adm } : null } : null, method: C.spec.strategy,
      stop: C.stop || null, checkpoint: C.ckpt ? { file: C.ckpt.file, sha256: C.ckpt.sha256, games: C.ckpt.games, at: C.ckptAt } : null,
      conditions: this._cmpCC.map((c, i) => this._cmpCondView(C, i, { phi: C.lastPhi ? C.lastPhi[i] : null })) };
  };

  /* 1試合の探索を始める（写しを1つ取る） */
  P._cmpGameBegin = function (C) {
    const gi = C.gi; if (this._trial) { try { this.trialEnd(); } catch (e) { } }
    const pinf = C.until ? this._cmpPinfo(C) : null; this.trialBegin({}); this._cmpBase0 = this._cmpBase(C); this._cmpLastSeed = null;
    if (!C.cur || C.cur.gi !== gi) { const Brem = C.spec.maxTries - C.used.tries, Grem = C.G - gi; C.cur = { gi, t: 0, best: null, cands: [], mseq: null, mBrem: Brem, errs: 0 };
      if (C.spec.strategy === 'naive') { C.cur.kBase = Math.max(1, Math.floor(Brem / Math.max(1, Grem))); C.cur.cap = Math.max(1, Math.min(C.spec.perGameMax, C.cur.kBase)); } /* 単純探索：残りの予算を残り試合で等分した回数まで（設計書のとおり） */
      else { C.cur.kBase = Math.max(1, Math.floor(Brem / Math.max(1, Grem))); C.cur.cap = capOf(C, Brem, Grem); }
      C.cur.w0 = Math.min(SV(C) >= 2 ? 8 : 20, C.cur.kBase, C.cur.cap); if (SV(C) >= 2) C.cur.pg = this._cmpCC.map((c, i) => this._cmpPg(C, i)); }
    if (pinf) C.cur.pinf = pinf;
    /* 計画のモデル：この試合より前の試行の記録から作る（最初の試合は、記録が 20 回たまったところで作る）。再開したときも同じ記録・同じ予算から作るので、同じモデルになる */
    this._cmpMD = null; if (C.spec.strategy !== 'naive') { const recs = C.cur.mseq != null ? C.pool.filter(r => r.s <= C.cur.mseq) : C.pool.filter(r => r.g < gi); if (C.cur.mseq != null || recs.length >= (SV(C) >= 2 ? 8 : 20)) { if (C.cur.mseq == null) C.cur.mseq = recs.length ? recs[recs.length - 1].s : 0; this._cmpMD = this._cmpBuildModel(C, gi, recs); } }
  };
  P._cmpBuildModel = function (C, gi, recs) { const t0 = process.hrtime.bigint(), save = C.pool; C.pool = recs; try { const MD = this._cmpModel(C, gi, C.cur.mBrem); MD.star = this._cmpStar(C, MD, gi); MD.thr = SV(C) >= 2 ? null : this._cmpThr(C, MD, gi, recs, C.cur.kBase); return MD; } finally { C.pool = save; C.used.planMs = (C.used.planMs || 0) + Number(process.hrtime.bigint() - t0) / 1e6; } };
  /* 早く決めてよい線：これまでの試行の記録（最大 600）をこの試合に当てはめた点数の、上から 1/k（k＝この試合に予定した試行の回数）。
     モデルは「先の試合でも k 回ずつ試す」と見こんでいるので、いまの試合でも同じだけ選ぶ（見こみと実際の選び方を合わせる） */
  P._cmpThr = function (C, MD, gi, recs, k) { const R = recs.length > 600 ? recs.slice(recs.length - 600) : recs; if (R.length < Math.max(20, k)) return null; /* 記録が k 回より少ないと、上から 1/k は測れない */ const v = R.map(r => scal(this._cmpScore(C, MD, gi, r.f, null))).sort((a, b) => b - a); return v[Math.min(v.length - 1, Math.floor(v.length / Math.max(1, k)))]; };
  P._cmpFeats = function (GR) { return this._cmpCC.map(c => { try { return c.f(GR); } catch (e) { return null; } }); };
  /* v6.3：試合を試す前に、いまの状態を、試行の写し（trialBegin で取ったもの）から必ず戻す。
     エンジンの記事の文は、確定したままの状態（作りなおしていないもの）で走らせたときと、写しから戻した状態（JSON から作りなおしたもの）で走らせたときで変わることがある
     （試合の結果・乱数・成績は同じ。納品130 の調べ：res6/news_leak*）。1回目の試行も2回目からと同じ形で走らせ、元の実行・作りなおし・止めて再開した実行をそろえる。
     fresh の印のない前の版のキャンペーン（v6.2 まで）は、前と同じ動き（1回目の試行は戻さずに走らせる）のままにする */
  P._cmpFresh = function (C) { const T = this._trial; if (T && !T.dirty) T.dirty = true; if (C && C.fresh >= 2) { if (T) this._trialReset(); this._cmpLoadLike(); } };
  /* v7（納品130a）：fresh: 2 のキャンペーンは、試行の前に、区切りのファイルから読みこんだときと同じ状態にそろえる。
     写しから戻した（読みこみと同じ hmLoad を通る）うえで、セーブ（__hm）に入らないエンジンの一時的なもの（節の記事の候補 CR_BUF。記事を作る関数を持つのでセーブに入らない。
     試合のあとの記事の候補 K68_BUF。試行の写しには入るがセーブには入らない）を空にし、セーブに入らないが日・年から決まるもの（その日の記事が月を見る PH_G＝いまのゲーム、
     年度別の外国人枠 FR_MAX＝その年の枠。どちらもふつうは毎日の処理がセットする）をセットし、
     時（年・節）だけを鍵にするキャッシュを始めの値にもどす。これで、続けて流す・区切りから再開する・選んだ種だけで作りなおす・捨てた試行もふくめて作りなおすが、
     同じ扱いになる（納品130 の 6章の9 の 2 つの原因：振替試合の記事の候補が古い状態の入れ物に書く・リーグ平均のキャッシュが写しに入っていない）。
     ふつうの遊び方で、その時点でセーブして読みなおしたのと同じ（振替試合の記事の候補は出ない）。エンジン・ゲームの本体・173u の試行（trial）の動きは変えない。 */
  const CMP_LOADLIKE = `(function (G, N) { const r = [];
    try { CR_BUF = []; r.push('CR_BUF'); } catch (e) { }
    try { K68_BUF = []; r.push('K68_BUF'); } catch (e) { }
    try { if (G) { PH_G = G; r.push('PH_G'); } } catch (e) { }
    try { if (N && N.S && typeof tmOn0 === 'function' && tmOn0() && typeof tmFrApplyYear === 'function') { tmFrApplyYear(N.S); r.push('FR_MAX'); } } catch (e) { }
    try { LG_CACHE = { key: '', v: null }; r.push('LG_CACHE'); } catch (e) { }
    try { MT_LG = { key: '', v: null }; r.push('MT_LG'); } catch (e) { }
    try { OFF_AX = { key: null, v: null }; r.push('OFF_AX'); } catch (e) { }
    try { OFF_PR = { key: null, m: {} }; r.push('OFF_PR'); } catch (e) { }
    try { OFF_SC = { key: null, m: {} }; r.push('OFF_SC'); } catch (e) { }
    try { OFF_DREF = { key: null, v: null }; r.push('OFF_DREF'); } catch (e) { }
    try { YS7_C = { key: null, s: 1, info: null }; r.push('YS7_C'); } catch (e) { }
    try { KM_USE_C = null; r.push('KM_USE_C'); } catch (e) { }
    try { RP_CACHE.key = ''; RP_CACHE.m = new Map(); r.push('RP_CACHE'); } catch (e) { }
    return r; })`;
  P._cmpLoadLike = function () { let f = this._cmpLLf; if (!f) { try { f = this._cmpLLf = this.ev(CMP_LOADLIKE); } catch (e) { this.errors.push('campaign loadlike ' + e); return null; } } let N = null; try { N = this._N(); } catch (e) { } try { return f(this.G, N); } catch (e) { this.errors.push('campaign loadlike ' + e); return null; } };
  /* 2つの状態の違う所（パス。配列の番号は [] にまとめ、同じパスの数を数える。40 か所まで） */
  const diffPaths = (a, b) => { const out = new Map(); const add = p => out.set(p, (out.get(p) || 0) + 1);
    const walk = (x, y, p, d) => { if (x === y || out.size >= 40 && !out.has(p)) return; const ox = x && typeof x === 'object', oy = y && typeof y === 'object';
      if (ox && oy && d < 14 && Array.isArray(x) === Array.isArray(y)) { const A = Array.isArray(x); for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p + (A ? '[]' : '.' + k), d + 1); return; }
      if (JSON.stringify(x) !== JSON.stringify(y)) add(p || '.'); };
    walk(a, b, '', 0); return [...out].map(([path, n]) => ({ path, n })); };
  /* 1回試す */
  P._cmpTry = async function (C) {
    const gi = C.gi, cur = C.cur, t = cur.t + 1, seed = this._cmpSeed(C, gi, t), t0 = process.hrtime.bigint();
    if (C.fresh >= 1) this._cmpFresh(C); this._cmpBufNew(C.my); let r; try { r = await this.trialRun({ games: 1, seed }); } finally { }
    cur.t = t; C.used.tries++; this._cmpLastSeed = seed; const ms = Number(process.hrtime.bigint() - t0) / 1e6; C.used.tryMs += ms;
    if (!r.ok) { C.used.errors++; cur.errs++; C.errorsSeen = (C.errorsSeen || []).concat([{ game: gi + 1, try: t, seed, error: r.error }]).slice(-20); return null; }
    const GR = this._cmpGR(C, this._cmpBase0); this._cmpBuf = null; if (!GR) { cur.noGame = (cur.noGame || 0) + 1; return { noGame: true }; }
    const f = this._cmpFeats(GR); for (const id of Object.keys(GR.paBad)) { C.used.paMismatch = (C.used.paMismatch || 0) + 1; }
    const pt = SV(C) >= 2 ? this._cmpPart(GR) : null; if (pt) { const pn = cur.pn || (cur.pn = pt.map(() => [0, 0])); pt.forEach((v, i) => { if (v === 1) pn[i][0]++; else if (v === 0) pn[i][1]++; }); }
    C.poolSeq++; C.pool.push(pt ? { s: C.poolSeq, g: gi, f, pt } : { s: C.poolSeq, g: gi, f }); return { t, seed, f, GR, pt };
  };
  /* 確定：一番よい候補を残す（いまの試行なら、そのまま。前の試行なら、写しから同じ種で作りなおして、記録が同じかを確かめる） */
  P._cmpCommit = async function (C, best, how) {
    let rebuilt = false, GR = null;
    const sameLive = this._cmpLastSeed === best.seed && this._trial && this._trial.dirty && C.spec.verifyCommit !== 'always';
    if (!sameLive) { if (C.fresh >= 1) this._cmpFresh(C); this._cmpBufNew(C.my); const r = await this.trialRun({ games: 1, seed: best.seed }); C.used.rebuilds++; if (!r.ok) throw bad('REPLAY_FAILED', `試合 ${C.gi + 1} の候補（試行 ${best.t}・種 ${best.seed}）を作りなおせなかった：${r.error && r.error.message}`); GR = this._cmpGR(C, this._cmpBase0); this._cmpBuf = null; rebuilt = true; if (!GR || GR.sig !== best.sig) { C.replayMismatch = (C.replayMismatch || 0) + 1; throw bad('REPLAY_MISMATCH', `試合 ${C.gi + 1} の候補（試行 ${best.t}・種 ${best.seed}）を同じ種で作りなおしたら、記録が違った（確定しない）`, { game: C.gi + 1, try: best.t, seed: best.seed }); } }
    else GR = best.GR;
    await this.trialCommit({});
    const gi = C.gi, CC = this._cmpCC, f = best.f;
    for (let i = 0; i < CC.length; i++) if (CC[i].inW[gi]) { C.st[i] = this._cmpStep(CC[i], C.st[i], f[i], GR); if (dMiss(CC[i], gi, GR)) C.st[i] = Object.assign({}, C.st[i], { dmiss: (C.st[i].dmiss || []).concat([gi + 1]) }); }
    const seq = {}; for (const c of CC) { if (c.kind !== 'streak' || !c.player) continue; const L = c.type === 'pitcher' ? GR.pp[c.player] : GR.pa[c.player]; if (!L) continue; seq[c.player] = c.type === 'pitcher' ? L.map(x => (x[0] ? 'K' : 'o') + (x[1] > 0 ? '!' : '') + (x[2] ? x[2] : '')).join(' ') : L.map(x => x[2] ? 'R' : x[1] ? 'H' : x[3] ? 'K' : x[4] ? 'W' : x[5] ? 'P' : !x[0] ? 'S' : 'O').join(''); }
    const tracked = {}; for (const c of CC) if (c.player && !tracked[c.player]) { const d = GR.bat[c.player], q = GR.pit[c.player]; tracked[c.player] = { bat: d ? d.slice(0, 22) : null, pit: q ? q.slice(0, 20) : null, slot: GR.lu.indexOf(c.player) + 1 || null, pos: GR.pos ? GR.pos[c.player] || null : null }; }
    C.ledger.push({ g: gi + 1, date: GR.date, ...(GR.dApprox ? { dateApprox: true } : {}), ...(GR.shift ? { shifted: true, plannedDate: GR.plan } : {}), round: GR.round, opp: GR.opp, home: GR.home, rs: GR.rs, ra: GR.ra, res: GR.res, sayo: GR.sayo ? 1 : 0, seed: best.seed, try: best.t, tried: C.cur.t, rebuilt, how, sig: GR.sig, rng: this._rngState(), team: GR.team, lineup: GR.lu, sp: GR.sp, seq, tracked, paBad: Object.keys(GR.paBad), phi: best.sc ? best.sc.ph.map(r4) : null, ...(SV(C) >= 2 && C.cur && C.cur.ei ? { ei: C.cur.ei } : {}) });
    C.lastPhi = best.sc ? best.sc.ph : null; C.gi++; C.cur = null; this._cmpMD = null;
    if (C.pool.length > 3000) C.pool = C.pool.slice(C.pool.length - 3000);
  };
  /* 探索の判断：いまの候補でこの試合を決めるか */
  P._cmpDecide = function (C, x) {
    const cur = C.cur, Brem = C.spec.maxTries - C.used.tries;
    if (C.spec.strategy === 'naive') { const last = x && cur.best && cur.best.t === x.t ? cur.best : null; if (last && last.sc.adm && last.w.have === last.w.want) return 'ideal'; if (cur.t >= cur.cap || Brem <= 0) return cur.best && cur.best.sc.adm ? 'cap' : 'blocked'; return null; }
    if (!this._cmpMD) { /* 最初の試合でモデルがまだない間：その試合でほしい出来事をぜんぶ持つ試行なら、すぐ決める（単純な探索と同じ基準） */ const last = x && cur.cands.length ? cur.cands[cur.cands.length - 1] : null; if (last && last.t === x.t && last.sc.adm && last.w && last.w.have === last.w.want) { cur.best = last; return 'ideal'; } if (cur.t >= cur.w0 || Brem <= 0) return 'model'; return null; }
    const b = cur.best; if (!b) return Brem <= 0 ? 'blocked' : null; const L = b.sc.loss, MD = this._cmpMD;
    if (SV(C) >= 2) { /* 版 2：ほしい出来事を全部持つ → すぐ決める。もう 1 回試しても、どの段の見こみも λ より上がりそうにない → 決める（enough）。HARD を守れないのが選手の欠場だけ → 10 回で止める */
      if (cur.allWants) return 'wants';
      if (!b.sc.adm) { if (cur.t >= 10 && this._cmpAbsent(C, b)) return 'blocked'; return cur.t >= cur.cap || Brem <= 0 ? 'blocked' : null; }
      const ei = this._cmpEI(C, b); cur.ei = ei.map(v => +v.toPrecision(4));
      if (ei.every((v, t) => v <= LAM[t])) { /* HARD・HIGH の率・連続の条件は、EI の計算（標本・分布）で見こみにくいので、一番よい候補がこの試合でほしい出来事を持つまでは、上限・予算まで探す。
          HARD・HIGH のほかの条件も、その条件の見こみ（Φ）が 0.5 より小さい間は同じにする（Φ が小さいと 1 回の改善の絶対の量が λ より小さくなり、予算が残っていてもあきらめてしまうため） */
        const CC = this._cmpCC, ph = (b.sc && b.sc.ph) || [], hm = ((b.w && b.w.miss) || []).filter(i => CC[i].tier <= 1 && (CC[i].kind === 'rate' || CC[i].kind === 'streak' || (ph[i] != null && ph[i] < 0.5))); if (!hm.length || cur.t >= cur.cap || Brem <= 0) return 'enough'; }
      if (cur.t >= cur.cap || Brem <= 0) return 'cap'; return null; }
    if (cur.allWants) return 'wants'; /* この試合でほしい出来事をぜんぶ持つ（単純な探索と同じ基準。易しいときに試行をむだにしない） */
    if (b.sc.adm && L[0] <= 1e-4 && L[1] <= 1e-3 && L[2] <= 1e-2 && L[3] <= 0.1) return 'ideal'; /* どの条件も（SOFT もふくめて）、これまでの一番よい値と同じ */
    if (b.sc.adm && MD && MD.thr != null && scal(b.sc) >= MD.thr) return 'top'; /* 上から 1/k に入った */
    if (cur.t >= cur.kBase && b.sc.adm && L[0] <= 0.10 && L[1] <= 0.30) return 'base';
    if (cur.t >= cur.cap || Brem <= 0) return b.sc.adm ? 'cap' : 'blocked';
    return null;
  };
  /* 試行を候補として見る：点数をつけ、一番よい候補を覚える（一番でない候補の試合の記録は捨てる） */
  P._cmpConsider = function (C, x) {
    const cur = C.cur, sc = this._cmpScore(C, this._cmpMD, C.gi, x.f, x.GR), cand = { t: x.t, seed: x.seed, f: x.f, GR: x.GR, sig: x.GR.sig, sc }, prev = cur.best;
    if (C.spec.strategy === 'naive') { cand.w = this._cmpWanted(C, C.gi, x.f, x.GR); if (this._cmpBetterNaive(cand, cur.best)) cur.best = cand; }
    else if (!this._cmpMD) { cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); cur.cands.push(cand); if (betterV(C)(sc, cur.best && cur.best.sc)) cur.best = cand; return; }
    else { cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); if (cand.sc.adm && cand.w.have === cand.w.want) { cur.best = cand; cur.allWants = true; } else if (betterV(C)(sc, cur.best && cur.best.sc) && !cur.allWants) cur.best = cand; }
    if (cur.best !== cand) cand.GR = null; if (prev && prev !== cur.best) prev.GR = null;
  };
  P._cmpBetterNaive = (a, b) => { if (!b) return true; if (a.sc.adm !== b.sc.adm) return a.sc.adm; if (a.w.have !== b.w.have) return a.w.have > b.w.have; return false; };
  /* 本体のループ：期間が終わる・止める（予算・時間・メモリ・頼まれた・HARD を守れない）まで */
  P._cmpLoop = async function (C, lim = {}) {
    /* 始める・進める・再開するときは、その前に残った止める頼み（PAUSE ファイル）を消す。動いている間に置かれた PAUSE だけで止まる */
    if (C.dir) { try { fs.unlinkSync(path.join(C.dir, 'PAUSE')); } catch (e) { } }
    const t0 = nowMs(), startTries = C.used.tries, startGames = C.gi; let stop = null; this._cmpSampC = null; this._cmpRunT0 = t0; C.status = 'running'; C.stop = null; this._cmpPauseReq = false;
    let sigH = null; if (C.spec.signals) { sigH = () => { this._cmpPauseReq = true; }; process.on('SIGTERM', sigH); process.on('SIGINT', sigH); }
    const deadline = (lim.timeLimitSec || C.spec.timeLimitSec) ? t0 + 1000 * num(lim.timeLimitSec || C.spec.timeLimitSec) : null;
    try {
      while (true) {
        if (C.gi >= C.G) { stop = 'done'; break; }
        if (C.until && !C.cur) { const po = this._cmpPeriodOver(C); if (po) { C.periodOver = po; stop = 'done'; break; } } /* 雨天中止の振替が期間の後になり、期間の試合が予定より少なく終わった */
        if (lim.games != null && C.gi - startGames >= lim.games) { stop = 'stepGames'; break; }
        if (lim.tries != null && C.used.tries - startTries >= lim.tries) { stop = 'stepTries'; break; }
        if (this._cmpPauseReq) { stop = 'pauseRequest'; break; }
        /* 別のプロセス（AI DIRECT の campaign-pause）からの頼み：区切りのフォルダの PAUSE ファイル */
        if (C.dir) { const pf = path.join(C.dir, 'PAUSE'); if (fs.existsSync(pf)) { try { fs.unlinkSync(pf); } catch (e) { } stop = 'pauseRequest'; break; } }
        if (deadline && nowMs() > deadline) { stop = 'time'; break; }
        if (!C.cur || C.cur.gi !== C.gi || !this._trial) this._cmpGameBegin(C);
        const cur = C.cur, Brem = C.spec.maxTries - C.used.tries;
        if (Brem <= 0 && !(cur.best && cur.best.sc && cur.best.sc.adm)) { if (C.spec.onBudget === 'playOut') { await this._cmpPlayOut(C); stop = 'done'; break; } stop = 'budget'; break; }
        let x = null; if (Brem > 0) { x = await this._cmpTry(C); await new Promise(r => setImmediate(r)); }
        if (x && x.noGame) { stop = 'seasonEnd'; break; }
        if (x && x.GR && x.GR.oop && C.until) { cur.oop = (cur.oop || 0) + 1; if (cur.oop >= 3 && cur.oop === cur.t) { const po = this._cmpPeriodOver(C, true); if (po) { C.periodOver = po; stop = 'done'; break; } } } /* 予定の次の試合も期間の後で、この試合を3回試して3回とも期間の外：振替の試合は期間の後になった（これらの試行は確定しない） */
        if (cur.errs >= 3) { stop = 'engineError'; break; }
        const tp0 = process.hrtime.bigint(); if (x) this._cmpConsider(C, x);
        let d = this._cmpDecide(C, x);
        if (d === 'model') { /* 最初の試合：試行の記録が集まったのでモデルを作り、ためた候補を点数にする */
          const gi = C.gi; C.cur.mseq = C.poolSeq; C.cur.mBrem = C.spec.maxTries - C.used.tries; this._cmpMD = this._cmpBuildModel(C, gi, C.pool);
          for (const c2 of cur.cands) { c2.sc = this._cmpScore(C, this._cmpMD, gi, c2.f, c2.GR); if (betterV(C)(c2.sc, cur.best && cur.best.sc)) cur.best = c2; } for (const c2 of cur.cands) if (c2 !== cur.best) c2.GR = null; cur.cands = [];
          d = this._cmpDecide(C, null); }
        C.used.planMs = (C.used.planMs || 0) + Number(process.hrtime.bigint() - tp0) / 1e6;
        if (d === 'blocked') { C.blocked = { game: C.gi + 1, tries: cur.t, ...(cur.absent ? { reason: 'PLAYER_ABSENT', absent: cur.absent } : {}), nearest: cur.best ? { try: cur.best.t, seed: cur.best.seed, hardViolations: cur.best.sc.vH, ...(cur.best.sc.oop ? { outOfPeriod: true, date: cur.best.GR ? cur.best.GR.date : null } : {}), violated: this._cmpCC.filter((c, i) => cur.best.sc.stat[i] === 'violated').map(c => c.id), score: cur.best.res } : null }; stop = 'blocked'; break; }
        if (d) { await this._cmpCommit(C, cur.best, d); this._cmpMem(C);
          if (C.dir && C.gi % C.spec.checkpointEvery === 0) { this._cmpCheckpoint(C, 'game'); }
          if (C.spec.autoRelease && typeof global.gc === 'function' && C.used.tries - (C.mem.lastGcTry || 0) >= 200) { try { this.releaseMemory(); C.mem.gc++; C.mem.lastGcTry = C.used.tries; } catch (e) { } } }
        if (C.used.tries % 10 === 0) { const m = this._cmpMem(C); if (C.spec.rssLimitMB && m.rss > C.spec.rssLimitMB * 1048576) { if (typeof global.gc === 'function') { try { this.releaseMemory(); C.mem.gc++; } catch (e) { } } if (process.memoryUsage().rss > C.spec.rssLimitMB * 1048576) { stop = 'memory'; break; } } }
      }
    } catch (e) { stop = 'error'; C.lastError = { code: e.code || 'ERROR', message: String(e.message || e), detail: e.detail }; }
    finally { if (sigH) { process.removeListener('SIGTERM', sigH); process.removeListener('SIGINT', sigH); } C.used.ms += nowMs() - t0; this._cmpRunT0 = null; }
    if (this._trial) { try { this.trialEnd(); } catch (e) { } } /* 確定していない試行は戻す（いまの状態＝確定した試合まで） */
    this._cmpMem(C); return this._cmpFinishStop(C, stop);
  };
  /* 予算を使いきったとき（onBudget:playOut）：探索せずに残りの試合を1回ずつ進める（HARD を満たさないこともある。報告に書く） */
  P._cmpPlayOut = async function (C) { while (C.gi < C.G) { if (C.until && (!C.cur || C.cur.gi !== C.gi)) { const po = this._cmpPeriodOver(C); if (po) { C.periodOver = po; break; } } if (!C.cur || C.cur.gi !== C.gi || !this._trial) this._cmpGameBegin(C); const cur = C.cur; const seed = this._cmpSeed(C, C.gi, cur.t + 1); this._cmpBufNew(C.my); const r = await this.trialRun({ games: 1, seed }); cur.t++; if (!r.ok) throw bad('ENGINE_ERROR', `残りを進める途中でエラー：${r.error && r.error.message}`); const GR = this._cmpGR(C, this._cmpBase0); if (!GR) break; if (GR.oop) { this._cmpBuf = null; C.oopSkips = (C.oopSkips || 0) + 1; cur.oop = (cur.oop || 0) + 1; const po = cur.oop >= 3 ? this._cmpPeriodOver(C, true) : null; if (po) { C.periodOver = po; break; } if (cur.t >= 20) { C.periodEnded = { game: C.gi + 1, date: GR.date }; break; } continue; } /* 同じ試行の中で次の種を試す（trialRun は試行の始めから作りなおす） */ const f = this._cmpFeats(GR); const sc = this._cmpScore(C, null, C.gi, f, GR); this._cmpLastSeed = seed; await this._cmpCommit(C, { t: cur.t, seed, f, GR, sig: GR.sig, sc }, 'playOut'); C.playedOut = (C.playedOut || 0) + 1; if (C.dir) this._cmpCheckpoint(C, 'game'); } };
  P._cmpFinal = function (C) {
    const CC = this._cmpCC, conds = CC.map((c, i) => this._cmpCondView(C, i)); let left = null;
    if (C.until && (C.gi >= C.G || C.periodOver)) { try { const sch = this._cmpSchedule(this._N(), C.my); left = sch.games.filter(g => g.date <= C.until).length + (C.periodOver && C.periodOver.byTry ? 0 : sch.postponed); if (left > 0) conds.forEach((o, i) => { const c = CC[i]; if (o.status === 'met' && !((c.kind === 'count' && c.hi === INF) || (c.kind === 'streak' && !c.avoid))) { o.status = 'unverified'; o.reason = { code: 'PERIOD_NOT_OVER', msg: `期間（〜${C.until}）の自分の試合がまだ ${left} 試合ある（雨天中止の振替で日の決まっていない試合をふくむ）。この先の試合で変わりうるので、満たしたとは言わない` }; } }); } catch (e) { } }
    const met = conds.map(x => x.status === 'met');
    const byTier = TIERS.map((t, k) => ({ tier: t, total: CC.filter(c => c.tier === k).length, met: CC.filter((c, i) => c.tier === k && met[i]).length }));
    const all = met.every(Boolean), hardOk = CC.every((c, i) => c.tier !== 0 || met[i]), hiOk = CC.every((c, i) => c.tier > 1 || met[i]);
    const out = { result: all ? 'achieved' : hardOk && hiOk ? 'achievedHardHigh' : hardOk ? 'achievedHard' : 'unmet', byTier, conditions: conds };
    if (left) out.periodGamesLeft = left; if (C.periodOver) out.periodOver = C.periodOver; const sh = (C.ledger || []).filter(g => g.shifted).map(g => g.g); if (sh.length) out.scheduleShifted = sh; return out;
  };
  P._cmpFinishStop = function (C, stop) {
    C.stop = { reason: stop, at: this._cmpIso(), games: C.gi, tries: C.used.tries };
    if (stop === 'done') { const F = this._cmpFinal(C); C.status = F.result === 'unmet' ? 'unmet' : F.result === 'achieved' ? 'achieved' : 'partial'; C.final = F; this._cmpSettingsRestore(C); }
    else if (stop === 'budget') { C.status = 'budget'; }
    else if (stop === 'blocked') { C.status = 'blocked'; }
    else if (stop === 'seasonEnd') { C.status = 'unmet'; C.final = this._cmpFinal(C); C.final.note = 'シーズンの試合が期間より先に終わった'; this._cmpSettingsRestore(C); }
    else if (stop === 'error' || stop === 'engineError') { C.status = 'error'; }
    else C.status = 'paused';
    if (C.dir) { try { this._cmpCheckpoint(C, stop); } catch (e) { C.ckptError = String(e.message || e); } }
    return this._cmpProgress(C);
  };

  // ---------------------------------------------------------------------------------------------
  //  命令
  // ---------------------------------------------------------------------------------------------
  P._cmpSetup = function (A) {
    const Z = this._cmpNormalize(A); this._cmpZ = Z; this._cmpHooks(); const { conds, issues } = this._cmpCompile(Z); Z.issues.push(...issues); this._cmpCC = conds;
    const C = { format: FORMAT, version: VERSION, id: A.id || `cmp-${Z.spec.seed.toString(16)}`, created: this._cmpIso(), engine: this.engineMeta ? this.engineMeta.sha256 : null, spec: Z.spec, my: Z.my, year: Z.year, lg: Z.lg, G: Z.G, sched: Z.sched, until: Z.until || null, gi: 0, st: conds.map(c => this._cmpSt0(c, Z)), used: { tries: 0, rebuilds: 0, errors: 0, ms: 0, tryMs: 0 }, pool: [], poolSeq: 0, ledger: [], cur: null, status: 'new', mem: { maxRss: 0, maxHeap: 0, gc: 0 }, fresh: 2 };
    const fe = this._cmpFeasible(Z, conds, C); return { Z, C, fe };
  };
  P.campaignPlan = async function (A = {}) {
    if (this._camp && ['running', 'paused', 'budget', 'blocked'].includes(this._camp.status)) throw bad('CAMPAIGN_ACTIVE', 'キャンペーンの途中です（campaignCancel か campaignResume）');
    const prevCC = this._cmpCC, prevZ = this._cmpZ; let out;
    try { const { Z, C, fe } = this._cmpSetup(A);
      out = { ok: true, feasibility: { status: fe.status, issues: fe.issues }, period: { games: Z.G, from: Z.sched[0] && Z.sched[0].date, to: Z.sched[Z.G - 1] && Z.sched[Z.G - 1].date, schedule: Z.sched, ...(Z.until ? { until: Z.until, note: `日付までの期間：試合の数は予定（${Z.G} 試合）。雨天中止の振替で期間内の試合の数が変わることがある（期間の外の試合は採らない・期間が早く終われば、そこで終える・期間内に試合が残れば、くずれうる条件は満たしたと言わない）${Z.postponed ? `。いま延期の試合が ${Z.postponed} 試合ある（日はまだ決まっていない）` : ''}` } : {}) }, strategy: Z.spec.strategy, budget: { maxTries: Z.spec.maxTries, perGameBase: Math.max(1, Math.floor(Z.spec.maxTries / Z.G)) }, seed: Z.spec.seed,
        conditions: this._cmpCC.map((c, i) => ({ ...this._cmpCondView(C, i), window: c.winKey === 'all' ? 'period' : c.win.map(x => x + 1), feasibility: fe.byCond[c.id] || 'ok' })), settingsToApply: this._cmpCC.filter(c => c.usage && ['slot', 'firstTeam', 'farm', 'closer', 'rotation'].includes(c.usage) && c.op === 'every').map(c => ({ cond: c.id, usage: c.usage, player: c.player || c.set })) };
      /* probe：次の試合を n 回だけ試して（写しにもどす）、条件ごとの見こみを出す（何も確定しない） */
      const np = Math.min(200, Math.floor(num(A.probe, 0)));
      if (np > 0 && fe.status === 'ok') { if (this._trial) throw bad('TRIAL_ACTIVE', '試行の途中です'); C.cur = null; this._cmpGameBegin(C); try { for (let k = 0; k < np; k++) await this._cmpTry(C); C.cur.mseq = C.poolSeq; const MD = this._cmpModel(C, 0, C.spec.maxTries); const est = this._cmpCC.map((c, i) => this._cmpPhi(c, MD.M[i], C.st[i], i)); const raw = (() => { const s = C.spec.strategy; C.spec.strategy = 'smart0'; const M0 = this._cmpModel(C, 0, C.spec.maxTries); C.spec.strategy = s; return this._cmpCC.map((c, i) => this._cmpPhi(c, M0.M[i], C.st[i], i)); })();
        out.estimates = { probeTries: np, note: '見こみ（Φ）は、次の試合を試した記録からの近似。selected は残りの予算で選んだとき、raw は選ばずに進めたとき。確率の保証ではない', conditions: this._cmpCCRows(est, raw) }; } finally { if (this._trial) this.trialEnd(); C.cur = null; } }
    } finally { this._cmpCC = prevCC; this._cmpZ = prevZ; }
    return out;
  };
  P._cmpCCRows = function (est, raw) { return this._cmpCC.map((c, i) => ({ id: c.id, tier: c.tierS, selected: r4(est[i]), raw: r4(raw[i]) })); };
  P.campaignStart = async function (A = {}) {
    if (this._trial) throw bad('TRIAL_ACTIVE', '試行の途中です（trialEnd か trialCommit）'); if (this._live) throw bad('LIVE_ACTIVE', '試合采配の途中です');
    if (this._camp && ['running', 'paused', 'budget', 'blocked'].includes(this._camp.status)) throw bad('CAMPAIGN_ACTIVE', 'キャンペーンの途中です（campaignCancel で取り消す・campaignStep で続ける）');
    const { Z, C, fe } = this._cmpSetup(A);
    if (fe.status !== 'ok') { const e = bad(fe.status === 'contradiction' ? 'CONTRADICTION' : 'IMPOSSIBLE', fe.status === 'contradiction' ? '条件どうしが矛盾しているので探索しない（理由と代わりの案は detail）' : '始める前に不可能とわかった条件があるので探索しない（理由は detail）', { issues: fe.issues }); throw e; }
    C.dir = A.dir ? path.resolve(A.dir) : null; if (C.dir) { if (fs.existsSync(path.join(C.dir, 'campaign.json')) && !A.overwrite) throw bad('CAMPAIGN_EXISTS', `${C.dir} にはもうキャンペーンがあります（campaignResume で続ける・overwrite:true で上書き）`); fs.mkdirSync(C.dir, { recursive: true }); }
    C.warnings = fe.issues.filter(x => x.class === 'warning');
    const N = this._N(); C.settings = { backup: this._cmpSettingsBackup(N, C.my) };
    /* 始める前の状態（取り消しで戻す先）と、比べるための成績の写し */
    C.base0 = this._cmpBase(C); C.base0.st = (N.S.st[C.my] || []).slice(); C.base0.stAll = JSON.parse(JSON.stringify(N.S.st)); C.base0.logLen = N.S.log.length; C.base0.myGames = this._myGames(N); C.base0.date = this._date();
    if (C.dir) { const ini = this._cmpWriteState(C, 'init.json.gz'); C.init = ini; }
    const ap = this._cmpSettingsApply(C); C.settings.applied = ap.applied; C.warnings.push(...ap.warn.map(m => ({ class: 'warning', msg: m })));
    this._camp = C; if (C.dir) this._cmpCheckpoint(C, 'start');
    if (A.run === false) { C.status = 'paused'; C.stop = { reason: 'notStarted' }; return { ok: true, started: true, ...this._cmpProgress(C), warnings: C.warnings }; }
    const p = await this._cmpLoop(C, { games: A.games, tries: A.tries, timeLimitSec: A.timeLimitSec });
    return { ok: true, started: true, ...p, final: C.final || null, warnings: C.warnings };
  };
  P._cmpMore = function (C, A) { if (A.addTries != null) C.spec.maxTries += Math.max(0, Math.floor(num(A.addTries))); if (C.status === 'blocked' && C.cur) { C.cur.cap = Math.min(C.spec.perGameMax, C.cur.t + Math.max(1, Math.floor(num(A.moreTries, C.cur.kBase)))); C.blocked = null; } };
  P.campaignStep = async function (A = {}) { const C = this._cmpNeed(); if (!['paused', 'budget', 'blocked', 'running'].includes(C.status)) throw bad('CAMPAIGN_DONE', `キャンペーンは ${C.status} で終わっています`); this._cmpMore(C, A); const p = await this._cmpLoop(C, { games: A.games, tries: A.tries, timeLimitSec: A.timeLimitSec }); return { ok: true, ...p, final: C.final || null }; };
  P.campaignStatus = function () { const C = this._camp; if (!C) return { ok: true, active: false }; return { ok: true, active: true, ...this._cmpProgress(C), final: C.final || null, blocked: C.blocked || null, warnings: C.warnings || [] }; };
  /* 止める：ループの途中なら次の試行の区切りで止まる（区切りを書く）。止まっていれば、区切りを書くだけ */
  P.campaignPause = function () { const C = this._cmpNeed(); if (C.status === 'running') { this._cmpPauseReq = true; return { ok: true, requested: true }; } if (C.dir && this._N()) this._cmpCheckpoint(C, 'pause'); if (['running'].includes(C.status)) C.status = 'paused'; return { ok: true, requested: false, status: C.status, checkpoint: C.ckpt || null }; };
  /* 区切りから再開：campaign.json と状態のファイル（sha256 を確かめる）を読み、続きから探索する */
  P.campaignResume = async function (A = {}) {
    if (this._trial) throw bad('TRIAL_ACTIVE', '試行の途中です'); const dir = A.dir ? path.resolve(A.dir) : (this._camp && this._camp.dir); if (!dir) throw bad('BAD_ARGS', 'dir（区切りのフォルダ）が要ります');
    let C; try { C = JSON.parse(fs.readFileSync(path.join(dir, 'campaign.json'), 'utf8')); } catch (e) { throw bad('NO_CHECKPOINT', `${dir}/campaign.json を読めない：${e.message}`); }
    if (C.format !== FORMAT) throw bad('BAD_CHECKPOINT', '区切りの形が違います');
    if (this.engineMeta && C.engine && C.engine !== this.engineMeta.sha256 && !A.force) throw bad('ENGINE_MISMATCH', '区切りを作ったエンジンと、いまのエンジンが違う（同じ結果にならないので止める。force:true で続ける）');
    C.dir = dir; const warnings = [];
    /* 公式のセーブ（いま読みこんでいる状態）が区切りと合うか：同じ・古い（台帳のどこか）・知らない */
    if (this._N()) { try { const h = sha(this._cmpStateText()); if (h === C.ckpt.sha256) warnings.push('いまの状態は区切りと同じ'); else if (C.init && h === C.init.sha256) warnings.push('いまの状態はキャンペーンを始める前のもの。区切りから続ける'); else warnings.push('いまの状態は区切りと違う（区切りの状態から続ける）'); } catch (e) { } }
    const txt = this._cmpReadState(dir, C.ckpt); this._cmpLoadStateText(txt, C); this._camp = C;
    const Z = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; this._cmpZ = Z; this._cmpHooks(); this._cmpCC = this._cmpCompile(Z).conds;
    if (A.maxTries != null) C.spec.maxTries = Math.floor(num(A.maxTries)); this._cmpMore(C, A); if (A.timeLimitSec !== undefined) C.spec.timeLimitSec = A.timeLimitSec; if (A.rssLimitMB !== undefined) C.spec.rssLimitMB = A.rssLimitMB;
    C.resumes = (C.resumes || 0) + 1; this._cmpMD = null;
    if (['achieved', 'partial', 'unmet', 'cancelled'].includes(C.status)) return { ok: true, resumed: true, alreadyFinished: true, ...this._cmpProgress(C), final: C.final || null, warnings };
    if (A.run === false) { C.status = 'paused'; return { ok: true, resumed: true, ...this._cmpProgress(C), warnings }; }
    const p = await this._cmpLoop(C, { games: A.games, tries: A.tries, timeLimitSec: A.timeLimitSec });
    return { ok: true, resumed: true, ...p, final: C.final || null, warnings };
  };
  /* 確かめる：条件の値を、公式の記録（S.st・S.bs・S.ps の差・S.log）から計算しなおして比べる。区切りのファイルの sha256。replay:true なら、始める前の状態から台帳の種で全部の試合を作りなおす */
  P.campaignVerify = async function (A = {}) {
    const C = this._cmpNeed(), N = this._need(), S = N.S, CC = this._cmpCC, B = this.ev('B'), Pp = this.ev('Pp'), out = { ok: true, checks: [] }; const add = (name, ok, detail) => out.checks.push({ name, ok: !!ok, detail });
    // チーム：S.st の差 ＝ 台帳の合計
    const st = S.st[C.my] || [], b0 = C.base0.st, L = C.ledger; const tW = L.filter(x => x.res === 'W').length, tL = L.filter(x => x.res === 'L').length, tD = L.filter(x => x.res === 'D').length, tRS = L.reduce((a, x) => a + x.rs, 0), tRA = L.reduce((a, x) => a + x.ra, 0);
    add('team.standings', st[0] - b0[0] === tW && st[1] - b0[1] === tL && st[2] - b0[2] === tD && st[3] - b0[3] === tRS && st[4] - b0[4] === tRA, { official: [st[0] - b0[0], st[1] - b0[1], st[2] - b0[2], st[3] - b0[3], st[4] - b0[4]], ledger: [tW, tL, tD, tRS, tRA] });
    // ログ：期間の試合の得点・相手
    const logs = L.length ? S.log.filter(e => e && e.k === 'R').slice(-L.length) : []; add('log.games', logs.length === L.length && logs.every((e, k) => e.s[0] === L[k].rs && e.s[1] === L[k].ra && e.o === L[k].opp && e.r === L[k].round), { log: logs.length, ledger: L.length });
    // 条件の値：記録から計算しなおす
    let mism = 0; const det = [];
    for (let i = 0; i < CC.length; i++) { const c = CC[i]; let v = null, w = null;
      if (c.kind === 'count' && !c.usage && c.scope === 'period' && c.winKey === 'all') { if (c.type === 'team') { const m = { W: tW, L: tL, D: tD, RS: tRS, RA: tRA, games: L.length }; if (m[c.stat] != null) v = m[c.stat]; else v = L.reduce((a, x) => a + num(c.stat === 'blowoutW' ? (x.res === 'W' && x.rs - x.ra >= C.spec.blowoutMargin) : c.stat === 'blowoutL' ? (x.res === 'L' && x.ra - x.rs >= C.spec.blowoutMargin) : x.team[c.stat]), 0); }
        else if (c.type === 'batter' && BAT[c.stat]) { const k = B[BAT[c.stat][0]]; v = num((S.bs[c.player] || [])[k]) - num((C.base0.bs[c.player] || [])[k]); }
        else if (c.type === 'pitcher' && PIT[c.stat]) { const k = Pp[PIT[c.stat][0]]; v = num((S.ps[c.player] || [])[k]) - num((C.base0.ps[c.player] || [])[k]); }
        if (v != null) { w = C.st[i].sum; if (v !== w) { mism++; det.push({ id: c.id, official: v, campaign: w }); } } }
      if (c.kind === 'streak' && c.player && c.type === 'batter' && ['hitlessPA', 'hitlessAB', 'hitsAB', 'hrPA', 'kPA'].includes(c.stat)) { /* 台帳の打席の並びから、もう一度数える */ const ev = []; for (const g of L) { if (!c.inW[g.g - 1]) { ev.push(null); continue; } const s = g.seq[c.player] || ''; for (const ch of s) { const ab = !['W', 'P', 'S'].includes(ch), h = ch === 'H' || ch === 'R', hr = ch === 'R', k = ch === 'K'; const m = { hitlessPA: [1, !h, false], hitlessAB: [1, !h, !ab], hitsAB: [1, h, !ab], hrPA: [1, hr, false], kPA: [1, k, false] }[c.stat]; ev.push(m); } }
        let s0 = { s: 0, x: 0, occ: 0, best: 0 }; let buf = []; const flush = () => { if (buf.length) { s0 = stepStreak(c, s0, runsOf(buf)); buf = []; } }; for (const e of ev) { if (e === null) { flush(); continue; } buf.push(e); } flush();
        const bat = L.reduce((a, g) => { const d = g.tracked[c.player] && g.tracked[c.player].bat; return d ? [a[0] + num(d[B.PA]), a[1] + (g.seq[c.player] || '').length] : a; }, [0, 0]);
        if (s0.best !== C.st[i].best || s0.occ !== C.st[i].occ) { mism++; det.push({ id: c.id, recomputed: s0, campaign: C.st[i] }); } if (bat[0] !== bat[1]) { mism++; det.push({ id: c.id, paOfficial: bat[0], paSequence: bat[1] }); } }
      if (c.kind === 'count' && c.type === 'batter' && BAT[c.stat] && c.winKey === 'all' && c.scope === 'period') { /* 台帳の1試合ごとの差の合計 ＝ 通算の差 */ const k = B[BAT[c.stat][0]]; const sum = L.reduce((a, g) => a + num(g.tracked[c.player] && g.tracked[c.player].bat ? g.tracked[c.player].bat[k] : 0), 0); if (sum !== C.st[i].sum) { mism++; det.push({ id: c.id, ledgerSum: sum, campaign: C.st[i].sum }); } } }
    add('conditions.recomputed', mism === 0, { mismatches: mism, detail: det });
    add('pa.sequence', !(C.used.paMismatch > 0), { paMismatchTries: C.used.paMismatch || 0, committedGamesWithMismatch: L.filter(g => g.paBad && g.paBad.length).length });
    // 区切りのファイル
    if (C.dir && C.ckpt) { let ok = true, msg = null; try { this._cmpReadState(C.dir, C.ckpt); } catch (e) { ok = false; msg = e.message; } add('checkpoint.sha256', ok, { file: C.ckpt.file, sha256: C.ckpt.sha256, error: msg }); const live = sha(this._cmpStateText()); add('checkpoint.equalsLive', live === C.ckpt.sha256 || C.ckpt.games !== C.gi, { live, checkpoint: C.ckpt.sha256, checkpointGames: C.ckpt.games, games: C.gi }); }
    // 作りなおし
    if (A.replay) { if (!C.dir || !C.init) throw bad('BAD_ARGS', 'replay には区切りのフォルダ（始める前の状態）が要ります');
      const liveSha = sha(this._cmpStateText()), hold = this._snapAll({ compact: 'ext' }), holdC = this._camp, holdCC = this._cmpCC, rep = { games: 0, mismatch: [] }; let repTxt = null;
      try { this._cmpLoadStateText(this._cmpReadState(C.dir, C.init), C); const C2 = { ...C, settings: { backup: C.settings.backup } }; this._cmpSettingsApply(C2);
        rep.mode = A.replay === 'exact' ? 'exact' : C.fresh >= 2 ? 'loadlike' : C.fresh === 1 ? 'fresh' : 'v6-mirror'; rep.tries = 0;
        for (const g of C.ledger) { this.trialBegin({}); const base = this._cmpBase(C2); let GR = null;
          /* exact：その試合を探索したときと同じ順に、捨てた試行もふくめて種 1〜tried を走らせる。選んだ試行が最後の試行なら、それをそのまま確定し、
             最後でない（または確定のときに作りなおして確かめた）試合は、選んだ種でもう一度走らせる（探索の確定と同じ）。エンジンの記事の文が捨てた試行の影響を受けても、同じ順なら同じになる */
          if (rep.mode === 'exact') { const n = Math.max(1, Math.floor(num(g.tried, 1))), keepLast = !g.rebuilt && this._cmpSeed(C, g.g - 1, n) === g.seed;
            for (let t = 1; t <= n; t++) { const sd = this._cmpSeed(C, g.g - 1, t); if (C.fresh >= 1) this._cmpFresh(C); this._cmpBufNew(C.my); const r = await this.trialRun({ games: 1, seed: sd }); rep.tries++; if (t === n && keepLast) GR = r.ok ? this._cmpGR(C2, base) : null; this._cmpBuf = null; }
            if (!keepLast) { if (C.fresh >= 1) this._cmpFresh(C); this._cmpBufNew(C.my); const r = await this.trialRun({ games: 1, seed: g.seed }); rep.tries++; GR = r.ok ? this._cmpGR(C2, base) : null; this._cmpBuf = null; } }
          else { if (C.fresh >= 1 || num(g.try) > 1 || g.rebuilt) this._cmpFresh(C); this._cmpBufNew(C.my); const r = await this.trialRun({ games: 1, seed: g.seed }); rep.tries++; GR = r.ok ? this._cmpGR(C2, base) : null; this._cmpBuf = null; }
          if (!GR || GR.sig !== g.sig) rep.mismatch.push(g.g); await this.trialCommit({}); rep.games++; }
        if (C.settings && C.settings.restored) this._cmpSettingsRestore({ settings: { backup: C.settings.backup } });
        { const t = this._cmpStateText(); rep.finalState = sha(t); if (rep.finalState !== liveSha) repTxt = t; } }
      catch (e) { rep.error = String(e.message || e); }
      finally { if (this._trial) { try { this.trialEnd(); } catch (e) { } } this._restoreAll(hold, true); this._camp = holdC; this._cmpCC = holdCC; }
      { const lt = this._cmpStateText(); rep.liveState = liveSha; rep.liveRestored = sha(lt) === liveSha;
        /* 最後の状態が違うとき：どこが違うか（配列の番号はまとめる。40 か所まで）。試合の結果・成績が同じで、記事の文だけ違う、などを見分ける */
        if (repTxt) { try { rep.diffPaths = diffPaths(JSON.parse(repTxt), JSON.parse(lt)); } catch (e) { rep.diffPaths = [{ path: '(比べられなかった)', error: String(e.message || e) }]; } repTxt = null; } }
      add('replay.games', !rep.error && !rep.mismatch.length && rep.games === C.ledger.length, { games: rep.games, ledger: C.ledger.length, mismatch: rep.mismatch, mode: rep.mode });
      add('replay', !rep.error && !rep.mismatch.length && rep.finalState === liveSha && rep.liveRestored, rep); }
    out.ok = out.checks.every(x => x.ok); return out;
  };
  P.campaignReport = function () {
    const C = this._cmpNeed(), p = this._cmpProgress(C);
    const games = C.ledger.map(g => ({ g: g.g, date: g.date, opp: g.opp, home: g.home, score: `${g.rs}-${g.ra}`, res: g.res, tried: g.tried, chosenTry: g.try, how: g.how, rebuilt: g.rebuilt }));
    const resultText = { achieved: 'すべての条件を満たした', partial: 'HARD はすべて満たした（ほかに満たしていない条件がある）', unmet: '満たしていない HARD の条件がある', budget: '予算（試行の回数）を使いきって止めた', blocked: 'HARD を守れる候補が見つからず止めた（確定していない）', paused: '止めている（区切りから続けられる）', impossible: '不可能', cancelled: '取り消した', error: 'エラーで止めた' }[C.status] || C.status;
    return { ok: true, report: { id: C.id, status: C.status, resultText, final: C.final || null, progress: p, games, blocked: C.blocked || null, warnings: C.warnings || [], settings: C.settings ? { applied: C.settings.applied, restored: !!C.settings.restored } : null, errors: C.errorsSeen || [], replayMismatch: C.replayMismatch || 0, paMismatchTries: C.used.paMismatch || 0, unmet: (C.final ? C.final.conditions : this._cmpCC.map((c, i) => this._cmpCondView(C, i))).filter(x => x.status !== 'met').map(x => ({ id: x.id, tier: x.tier, value: x.value, target: x.target, status: x.status, reason: x.status === 'violated' ? '届かなかった（上限・下限の計算で確定）' : '期間が終わっていない（途中）' })) } };
  };
  /* 取り消す：restore:'keep'（既定）＝確定した試合は残し、設定を戻す。restore:'initial'＝始める前の状態にもどす */
  P.campaignCancel = function (A = {}) {
    const C = this._cmpNeed(); if (this._trial) { try { this.trialEnd(); } catch (e) { } }
    if (A.restore === 'initial') { if (!C.dir || !C.init) throw bad('BAD_ARGS', '始める前の状態のファイルがありません（dir を指定して始めたキャンペーンだけ）'); this._cmpLoadStateText(this._cmpReadState(C.dir, C.init)); }
    else this._cmpSettingsRestore(C);
    C.status = 'cancelled'; C.stop = { reason: 'cancel', at: this._cmpIso(), restore: A.restore || 'keep' }; if (C.dir) { try { writeAtomic(path.join(C.dir, 'campaign.json'), this._cmpJson(C)); } catch (e) { } }
    const out = { ok: true, cancelled: true, restore: A.restore || 'keep', date: this._date(), gamesCommitted: C.gi }; this._camp = null; this._cmpCC = null; return out;
  };
  P._cmpIso = function () { const D = (this.saved && this.saved.Date) || Date; return new D().toISOString(); };
  P._cmpBusy = function () { const C = this._camp; return !!C && ['running', 'paused', 'budget', 'blocked'].includes(C.status); };
};
