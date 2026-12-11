// headless-live.js：試合中の判断（継投・代打・代走・守備交代・敬遠・シフト・バント・盗塁・配球）・判断要求の自動通知・試合途中からの再開
// ゲームの「試合采配（監督モード）」と同じ関数（kmLiveRound・kmLiveGame・lvPump・lvCmdFor・lvDecide・lvFinish）をそのまま使う。画面の部分は使わない。
// 決めた場面（通知の条件）で止まって、状況と使える指示を返す。指示を受けたら、その打席に送って、次の通知の場面まで進める。
// 途中再開：試合の前の状態（セーブと同じ写し：ゲームの状態・エンジンの中の記憶・乱数・時計）と、通知の条件と、指示の記録（何打席目に何を指示したか）から、
//   同じ試合を同じところまで作りなおす（指示以外は、同じ状態からは同じに決まる）。最後に、止まった場面の指紋（打席・回・アウト・打者・投手・点・乱数）を照らし合わせる。
'use strict';
const crypto = require('crypto');
module.exports = function installLive(DotHeadless, HeadlessError) {
  const P = DotHeadless.prototype, num = v => (Number.isFinite(+v) ? +v : 0);
  const DEF_NOTIFY = ['need-pitcher', 'tired:100', 'late-close', 'pitcher-spot'];
  const SHIFTS = ['normal', 'pull', 'in', 'bunt'], PLANS = [null, 'low', 'zone', 'waste', 'brk'], STEALS = [null, 'go', 'dbl', 'no'], BUNTS = [null, 'sac', 'safety', 'squeeze'], SWINGS = [null, 'power', 'contact'];
  const bad = (code, msg) => new HeadlessError(code, msg);
  /* 修正12：試合の乱数。same＝もとと同じ（作りなおした場面のまま）・fresh＝新しい種に入れかえる・数＝その種に入れかえる。入れかえは指示の記録に [打席, { _reseed: 種 }] として残す（記録から作りなおすと同じになる） */
  const rngOpt = (v, def) => { if (v == null || v === '') return def; if (v === 'same') return 'same'; if (v === 'fresh' || v === 'new') return 'fresh'; const n = Number(v); if (Number.isFinite(n) && n >= 0) return Math.floor(n) >>> 0; throw bad('BAD_ARGS', 'rng は same（もとと同じ）・fresh（新しい種）・0 以上の数（その種）'); };
  const newSeed = () => crypto.randomInt(1, 2147483646);
  const parseNotify = L => { const out = []; for (const s of (Array.isArray(L) ? L : String(L || '').split(',')).map(x => String(x).trim()).filter(Boolean)) {
    const [k, v] = s.split(':'); if (!['need-pitcher', 'tired', 'runs', 'late-close', 'pitcher-spot', 'risp', 'inning', 'every', 'start'].includes(k)) throw bad('BAD_ARGS', `通知の条件 ${s} はありません（need-pitcher・tired:球数・runs:失点・late-close・pitcher-spot・risp・inning・every・start）`);
    out.push(v != null ? `${k}:${num(v)}` : k); } return out; };
  /* 画面の代わり：試合前の作戦ボードは「この設定で試合開始」を選ぶ（AI の作戦：降板ライン・攻撃方針・勝ちパターンを先に入れる）。ほかの問い合わせは選ばない */
  P._liveSc = function (plan) { const self = this; return { queue: [], say() { }, toast() { }, info: async () => { }, endModal() { },
    pick: async (title) => { if (title === '試合前の作戦ボード') { const V = self.w.__lv; if (V && plan) { if (plan.lim !== undefined) V.plan.lim = num(plan.lim); if (plan.off !== undefined) V.plan.off = plan.off || null; if (Array.isArray(plan.win)) V.plan.win = plan.win.slice(0, 3); } return 4; } return -1; } }; };
  const LIMS = [0, 90, 100, 110, 120], OFFS = [null, 'small', 'kyoda', 'kidou'];
  /* 自分の試合が次の節になるまで、ゲームのボタンと同じ順に進める（「次の試合へ ▶」：その日に2節以上残っていれば1節、そうでなければ「次の日へ」） */
  P._liveReady = function (maxSteps = 400) {
    const G = this.G; let steps = 0;
    while (steps < maxSteps) { const N = this._need(); if (this._phase(N) !== 'regularSeason') return { ready: false, why: 'NOT_REGULAR_SEASON', steps };
      const pend = num(this.ev('kmPending')(G, N)); if (pend >= 1 && this.ev('S_hasMyGame')(N)) return { ready: true, pend, steps };
      /* 修正版 S3 版2（審査 R2）：「次の試合へ」の1節も、「次の日へ」の1日（_day）と同じに見はる（前は見はらず、[mgr] one・始める前の検査の停止がのみこまれて 400 回まわり NO_GAME になった）。投げたら liveStart が pre にもどす */
      if (pend >= 2) { this._watchFatal(() => this.ev('kmPlayOne')({ queue: [], say() { } }, G, N)); G.morningNotes = []; this._chkFatal(); } else this._day(); G.morningNotes = []; steps++; }
    return { ready: false, why: 'TOO_FAR', steps };
  };
  P.liveStatus = function () { const L = this._live; if (!L) return { ok: true, active: false }; return { ok: true, active: true, pa: L.pa, decision: L.pending || null, journal: L.journal.length, notify: L.notify }; };
  P.liveStart = async function (opt = {}) {
    const G = this.G, N = this._need(); if (this._live) throw bad('LIVE_ACTIVE', '試合采配の途中です（liveCommand で続ける・liveAbort でやめる）');
    if (!this.ev('kmOn')(N)) throw bad('NOT_MANAGER', '監督モードではないので、試合采配はできません');
    const notify = parseNotify(opt.notify || DEF_NOTIFY), plan = opt.plan || null, rngMode = rngOpt(opt.rng, 'same');
    if (plan) { if (plan.lim !== undefined && !LIMS.includes(num(plan.lim))) throw bad('BAD_ARGS', `plan.lim（先発の降板ライン）は ${LIMS.join('・')}（0＝制限なし）`); if (plan.off !== undefined && !OFFS.includes(plan.off || null)) throw bad('BAD_ARGS', `plan.off（攻撃方針）は small・kyoda・kidou・null`); if (plan.win !== undefined && (!Array.isArray(plan.win) || plan.win.length !== 3)) throw bad('BAD_ARGS', 'plan.win（勝ちパターン）は7回・8回・9回の投手3人'); }
    const pre = this._snapAll({ compact: true }); let rd; /* 納品129：写しは軽い形（Buffer。ヒープの外）。中身は前と同じ */
    try { rd = opt.noAdvance ? { ready: num(this.ev('kmPending')(G, N)) >= 1 && this.ev('S_hasMyGame')(N), pend: num(this.ev('kmPending')(G, N)), steps: 0 } : this._liveReady(); } catch (e) { this._restoreAll(pre); throw e; }
    if (!rd.ready) { this._restoreAll(pre); }
    if (!rd.ready) throw bad('NO_GAME', rd.why === 'NOT_REGULAR_SEASON' ? '公式戦の期間ではありません' : '自分の試合が見つかりません');
    const base = this._snapAll({ compact: true });
    const r = await this._liveBegin({ base, pre, notify, plan, suggest: !!opt.suggest, pend: rd.pend, journal: [], replay: null, advanced: rd.steps, startSeed: rngMode === 'same' ? null : rngMode === 'fresh' ? newSeed() : rngMode });
    return rngMode === 'same' ? r : { ...r, rng: { mode: rngMode === 'fresh' ? 'fresh' : 'seed', reseeds: (this._live && this._live.reseeds) || null } };
  };
  P._liveBegin = async function (o) {
    const G = this.G, N = this._need(), sc = this._liveSc(o.plan);
    const L = this._live = { ...o, sc, pa: 0, lastE: null, memo: {}, pending: null, journal: o.journal || [] };
    L.bpErr0 = this._bpErrN(); /* 修正版 S2：この試合の間に物理の処理が止めた理由を、失敗の文に足すため */
    this.w.__lv = null; L.prom = this.ev('kmLiveRound')(sc, G, N); L.V = this.w.__lv;
    if (!L.V) { const ok = await L.prom; const why = this._bpErrWhy(L.bpErr0); if (why) return this._liveFail(`試合を始められませんでした（${ok}）` + why); this._live = null; throw bad('NO_GAME', `試合を始められませんでした（${ok}）`); } /* 修正版 S3：始める前の検査で止めたとき（理由があるとき）は、試合采配を始める前の状態にもどして、理由を出す。理由がないときは今までどおり */
    for (let i = 0; i < 2000 && L.V.pre && !L.V.done; i++) await new Promise(r => setImmediate(r)); /* 試合前の作戦ボード（非同期）が終わって、最初の打席まで進むのを待つ */
    if (L.V.pre) return this._liveFail('試合前の作戦ボードが終わりません');
    return this._liveRun();
  };
  /* 通知の条件：この打席で判断を求めるか（同じ投手・同じ条件で何度も知らせない） */
  P._liveWhy = function (e) {
    const L = this._live, V = L.V, why = [], late = e.inn >= 7, diff = Math.abs(num(e.hs) - num(e.as)), side = e.side, first = L.halfKey !== `${e.inn}${e.bottom ? 'b' : 't'}`;
    const once = (k) => { if (L.memo[k]) return false; L.memo[k] = 1; return true; };
    for (const n of L.notify) { const [k, v] = n.split(':');
      if (k === 'every') why.push('every');
      else if (k === 'start' && L.pa === 1) why.push('start');
      else if (k === 'need-pitcher' && e.needPit) why.push('need-pitcher');
      else if (k === 'tired' && side === 'pit' && num(e.pc) >= num(v) && once(`t|${e.pid}|${Math.floor((num(e.pc) - num(v)) / 10)}`)) why.push(`tired:${num(e.pc)}`);
      else if (k === 'runs' && side === 'pit' && e.pl && num(e.pl.r) >= num(v) && once(`r|${e.pid}|${num(e.pl.r)}`)) why.push(`runs:${num(e.pl.r)}`);
      else if (k === 'late-close' && late && diff <= 2 && (first || e.bases[1] || e.bases[2])) why.push('late-close');
      else if (k === 'pitcher-spot' && side === 'bat' && e.inn >= 5) { const p = V.ctx.P(e.bid); if (p && p.pos === 'P') why.push('pitcher-spot'); }
      else if (k === 'risp' && (e.bases[1] || e.bases[2])) why.push('risp');
      else if (k === 'inning' && first) why.push('inning'); }
    L.halfKey = `${e.inn}${e.bottom ? 'b' : 't'}`; return [...new Set(why)];
  };
  /* 試合の乱数を入れかえる：いまの試合の乱数（エンジンの lvReseed：一球ごとの判定の乱数と打席の見積もり）と、エンジン全体の乱数（従来の打席判定・試合の外の判断） */
  P._liveReseedApply = function (seed) { const L = this._live, f = this.ev('lvReseed'); if (typeof f !== 'function') throw bad('NOT_SUPPORTED', 'このエンジンには試合の乱数の入れかえがありません（O53 修正12 以降のゲームから作ったエンジンが必要）'); const r = f(L.V, seed); this.w.__rng.setState(this.ev('lvMix')(seed, 6)); return r; };
  P._liveReseed = function (seed) { const L = this._live, r = this._liveReseedApply(seed); L.journal.push([L.pa, { _reseed: seed }]); (L.reseeds = L.reseeds || []).push([L.pa, seed]); if (L.pending && L.V.cur) L.pending.stamp = this._liveStamp(L.V.cur); return r; };
  P._livePump = function (v) { try { this._live.V.pump(v); return null; } catch (e) { return e; } };
  P._liveRun = async function () {
    const L = this._live, V = L.V, lvCmdFor = this.ev('lvCmdFor');
    for (let guard = 0; guard < 20000; guard++) {
      if (V.done) return this._liveEnd();
      const e = V.cur; if (!e) return this._liveFail('試合の場面がありません');
      if (L.lastE !== e) { L.lastE = e; L.pa++; L.why = this._liveWhy(e);
        const hk = `${e.inn}${e.bottom ? 'b' : 't'}`; if (hk !== L.innKey) { L.innKey = hk; L.innings = L.innings || []; if (!L.innings.some(x => x.pa === L.pa)) L.innings.push({ inning: e.inn, half: e.bottom ? 'bottom' : 'top', pa: L.pa, score: { home: num(e.hs), away: num(e.as) } }); } }
      if (L.startSeed != null && L.pa === 1 && !(L.replay && L.replay.length)) { const s0 = L.startSeed; L.startSeed = null; this._liveReseed(s0); } /* liveStart の rng：最初の打席の前に入れかえる */
      if (L.replay && L.replay.length && L.replay[0][0] === L.pa && L.replay[0][1] && L.replay[0][1]._reseed != null) { const [, rc] = L.replay.shift(); this._liveReseedApply(rc._reseed); (L.reseeds = L.reseeds || []).push([L.pa, rc._reseed]); continue; }
      if (L.replay && L.replay.length && L.replay[0][0] === L.pa) { const [, cmd] = L.replay.shift(); if (L.suggest) this._liveSuggest(e); /* もとの試合と同じところで案を計算する（案の計算はゲームの承認制と同じ試合の模擬をするので、同じにしておく） */ this._liveApply(cmd); const er = this._livePump(lvCmdFor(V, e)); if (er) return this._liveFail('試合の処理の途中でエラー：' + String(er.message || er)); continue; }
      if ((!L.replay || !L.replay.length) && L.stopAt != null && L.pa === L.stopAt) { L.stopAt = null; L.replay = null; L.pending = this._liveSituation(e, ['restore'].concat(L.why || [])); return { ok: true, live: true, done: false, decision: L.pending }; } /* 修正13：イニングの頭から再開したとき、その打席で止まる */
      if ((!L.replay || !L.replay.length) && L.why.length) { L.replay = null; L.pending = this._liveSituation(e, L.why); return { ok: true, live: true, done: false, decision: L.pending }; }
      const er = this._livePump(lvCmdFor(V, e)); if (er) return this._liveFail('試合の処理の途中でエラー：' + String(er.message || er));
    }
    return this._liveFail('試合が終わりません');
  };
  P.liveCommand = async function (cmd = {}) {
    const L = this._live; if (!L || !L.pending) throw bad('NO_LIVE', '判断を待っている試合がありません（liveStart で始める）');
    const V = L.V, e = V.cur; this._liveCheck(cmd, e);
    L.journal.push([L.pa, cmd]); L.pending = null; this._liveApply(cmd);
    const er = this._livePump(this.ev('lvCmdFor')(V, e)); if (er) return this._liveFail('試合の処理の途中でエラー：' + String(er.message || er)); return this._liveRun();
  };
  /* 指示を確かめる（だめなら何も変えずにエラー） */
  P._liveCheck = function (c, e) {
    const V = this._live.V, my = V.my, side = e.side, F = e.F, Bt = e.Bt, Pp = id => V.ctx.P(id), keys = Object.keys(c);
    const allowed = ['pit', 'def', 'ibb', 'shift', 'plan', 'pitchout', 'ph', 'pr', 'bunt', 'steal', 'hr', 'swing', 'aim', 'auto', 'notify'];
    if (c.notify !== undefined) parseNotify(c.notify);
    for (const k of keys) if (!allowed.includes(k)) throw bad('BAD_ARGS', `指示 ${k} はありません（${allowed.join('・')}）`);
    const batOnly = ['ph', 'pr', 'bunt', 'steal', 'hr', 'swing', 'aim'], pitOnly = ['pit', 'def', 'ibb', 'shift', 'plan', 'pitchout'];
    for (const k of keys) { if (side === 'pit' && batOnly.includes(k)) throw bad('NOT_NOW', `${k} は自分の攻撃のときの指示です（いまは守り）`); if (side === 'bat' && pitOnly.includes(k)) throw bad('NOT_NOW', `${k} は自分の守りのときの指示です（いまは攻撃）`); }
    const benchOk = (T, used, lineup, id) => (T.bench || []).includes(id) && !(used && used.has(id)) && !lineup.includes(id) && Pp(id) && Pp(id).pos !== 'P' && !(num(Pp(id).inj) > 0);
    if (c.pit != null) { const T = F.T; if (!(T.pen || []).includes(c.pit) || F.used.has(c.pit) || c.pit === F.pit) throw bad('BAD_PLAYER', `${c.pit} は使える救援投手ではありません（ブルペンにいて、まだ投げていない投手）`); }
    if (c.ph != null && !benchOk(Bt.T, Bt.phSet, Bt.lineup, c.ph)) throw bad('BAD_PLAYER', `${c.ph} は代打に出せません（ベンチにいて、まだ出ていない野手）`);
    if (c.pr != null) { if (!Array.isArray(c.pr)) throw bad('BAD_ARGS', 'pr は [[塁(0=一塁・1=二塁・2=三塁), 選手], ...]'); const seen = new Set(); for (const [k, id] of c.pr) { if (!e.bases[k]) throw bad('BAD_ARGS', `${num(k) + 1}塁に走者がいません`); if (!benchOk(Bt.T, Bt.phSet, Bt.lineup, id) || seen.has(id) || id === c.ph) throw bad('BAD_PLAYER', `${id} は代走に出せません`); seen.add(id); } }
    if (c.def != null) { if (!Array.isArray(c.def)) throw bad('BAD_ARGS', 'def は [[打順(0〜8), 選手], ...]'); for (const [k, id] of c.def) { const old = F.lineup[k], op = Pp(old); if (!op || op.pos === 'P' || !F.T.pos || !F.T.pos[old] || F.T.pos[old] === 'DH') throw bad('BAD_ARGS', `打順 ${num(k) + 1} は守備交代できません`); if (!benchOk(F.T, F.phSet, F.lineup, id)) throw bad('BAD_PLAYER', `${id} は守備に入れません`); } }
    if (c.shift != null && !SHIFTS.includes(c.shift)) throw bad('BAD_ARGS', `shift は ${SHIFTS.join('・')}`);
    if (c.plan !== undefined && !PLANS.includes(c.plan)) throw bad('BAD_ARGS', `plan は ${PLANS.filter(Boolean).join('・')}・null`);
    if (c.steal !== undefined && !STEALS.includes(c.steal)) throw bad('BAD_ARGS', `steal は ${STEALS.filter(Boolean).join('・')}・null`);
    if (c.bunt !== undefined && !BUNTS.includes(c.bunt)) throw bad('BAD_ARGS', `bunt は ${BUNTS.filter(Boolean).join('・')}・null`);
    if (c.swing !== undefined && !SWINGS.includes(c.swing)) throw bad('BAD_ARGS', `swing は ${SWINGS.filter(Boolean).join('・')}・null`);
    if (c.auto != null && !['bat', 'pit', 'both'].includes(c.auto)) throw bad('BAD_ARGS', 'auto は bat・pit・both（その側を最後まで監督AIにまかせる）');
  };
  /* 指示をゲームの試合采配の指示（V.cmd・V.auto）に入れる（ゲームの画面で選んだのと同じ） */
  P._liveApply = function (c) {
    const V = this._live.V, C = V.cmd;
    if (c.notify !== undefined) this._live.notify = parseNotify(c.notify); /* 通知の条件をこの先から変える（記録に残るので、再開しても同じ） */
    if (c.auto === 'bat' || c.auto === 'both') V.auto.bat = true; if (c.auto === 'pit' || c.auto === 'both') V.auto.pit = true;
    for (const k of ['pit', 'ph', 'pr', 'def']) if (c[k] != null) C[k] = c[k];
    for (const k of ['ibb', 'pitchout', 'hr']) if (c[k] !== undefined) C[k] = !!c[k];
    for (const k of ['shift', 'plan', 'steal', 'bunt', 'swing', 'aim']) if (c[k] !== undefined) C[k] = c[k];
  };
  P._liveSituation = function (e, why) {
    const L = this._live, V = L.V, Pp = id => V.ctx.P(id), nm = id => { const p = Pp(id); return p ? p.n : null; }, my = V.my, F = e.F, Bt = e.Bt;
    const myT = e.side === 'bat' ? Bt : F, oppT = e.side === 'bat' ? F : Bt;
    const benchOk = (T, used, lineup) => (T.bench || []).filter(id => !(used && used.has(id)) && !lineup.includes(id)).map(id => ({ id, name: nm(id), pos: Pp(id) && Pp(id).pos, bats: Pp(id) && Pp(id).bt, injured: num(Pp(id) && Pp(id).inj) > 0 })).filter(x => x.pos !== 'P');
    const pen = (myT.T.pen || []).map(id => ({ id, name: nm(id), throws: Pp(id) && Pp(id).th, role: id === myT.T.cl ? 'closer' : id === myT.T.su1 || id === myT.T.su2 ? 'setup' : 'relief', used: myT.used.has(id), current: id === myT.pit, warm: num(V.warm[id]) }));
    const lu = Bt.lineup, bi = num(e.bi);
    return { pa: L.pa, why, inning: e.inn, half: e.bottom ? 'bottom' : 'top', side: e.side === 'bat' ? 'batting' : 'fielding', outs: e.outs,
      bases: e.bases.map((id, k) => id ? { base: k + 1, id, name: nm(id) } : null).filter(Boolean), score: { home: num(e.hs), away: num(e.as), my: V.h === my ? num(e.hs) : num(e.as), opp: V.h === my ? num(e.as) : num(e.hs) },
      batter: { id: e.bid, name: nm(e.bid), bats: Pp(e.bid) && Pp(e.bid).bt, pos: Pp(e.bid) && Pp(e.bid).pos, order: bi + 1 }, onDeck: [1, 2].map(k => { const id = lu[(bi + k) % lu.length]; return { id, name: nm(id) }; }),
      pitcher: { id: e.pid, name: nm(e.pid), throws: Pp(e.pid) && Pp(e.pid).th, pitches: num(e.pc), line: e.pl ? { outs: num(e.pl.outs), h: num(e.pl.h), r: num(e.pl.r), er: num(e.pl.er), bb: num(e.pl.bb), k: num(e.pl.k), hr: num(e.pl.hr) } : null },
      myLineup: myT.lineup.map((id, i) => ({ order: i + 1, id, name: nm(id), pos: myT.T.pos ? myT.T.pos[id] : null })), bench: benchOk(myT.T, myT.phSet, myT.lineup), bullpen: pen,
      commands: e.side === 'bat' ? { ph: '代打（ベンチの野手のID）', pr: '代走 [[塁 0〜2, ID]]', bunt: BUNTS.filter(Boolean), steal: STEALS.filter(Boolean), swing: SWINGS.filter(Boolean), hr: '進塁打（true）', aim: '狙い球（st・球種・brk）', auto: 'bat・pit・both（最後まで監督AIにまかせる）' }
        : { pit: '継投（ブルペンのID・次の打者から）', def: '守備交代 [[打順 0〜8, ID]]', ibb: '敬遠（true）', shift: SHIFTS, plan: PLANS.filter(Boolean), pitchout: 'ピッチアウト（true）', auto: 'bat・pit・both' },
      suggestion: L.suggest ? this._liveSuggest(e) : null, plan: { lim: num(V.plan && V.plan.lim), off: (V.plan && V.plan.off) || null, win: (V.plan && V.plan.win) || [] }, mustChoosePitcher: !!e.needPit, stamp: this._liveStamp(e) };
  };
  /* ゲームの「承認制」の監督AIの案（参考）。乱数・時計を動かさない（動いたら元にもどす） */
  P._liveSuggest = function (e) { const V = this._live.V, N = this._N(), fx = N && N.fxr, rng = this._rngState(), clk = this.w.__detGet ? this.w.__detGet() : null; let s = null;
    try { const f = this.ev('lvPropose'); const r = typeof f === 'function' ? f(V, e) : null; if (r) s = { kind: r.kind, label: r.label, ...(r.id ? { id: r.id } : {}), ...(r.cmd ? { command: r.cmd } : {}) }; } catch (er) { s = null; }
    if (this._rngState() !== rng) this.w.__rng.setState(rng); if (this.w.__detGet && this.w.__detGet() !== clk) this.w.__detSet(clk); if (N && N.fxr !== fx) N.fxr = fx; return s; };
  P._liveStamp = function (e) { return [this._live.pa, e.inn, e.bottom ? 1 : 0, e.outs, e.bid, e.pid, num(e.hs), num(e.as), num(e.pc), this._rngState()].join('|'); };
  P._liveEnd = async function () {
    const L = this._live, V = L.V, G = this.G;
    this.ev('lvFinish')(V); const ok = await L.prom; const res = V.res;
    if (!ok || !res) return this._liveFail('試合の記録に失敗しました' + this._bpErrWhy(L.bpErr0));
    /* 修正版 S3 版2（審査 R1）：その日の最後の試合のあとの1日の処理がエラーなら、試合采配を始める前の状態にもどして LIVE_FAILED（前は _live が残り、状態ももどらず、run() は stateUnchanged: true と返していた） */
    if (L.pend === 1) { try { this._day(); } catch (e) { G.morningNotes = []; return this._liveFail('試合のあとの、その日の残りの処理がエラーになりました：' + String((e && e.message) || e).replace(/^ゲームの処理の途中でエラーになったので、命令の前の状態にもどした：/, '')); } } G.morningNotes = [];
    const N = this._N(), my = V.my, side = V.side === 'H' ? 'home' : 'away', bl = res.bl || res.bg || null, pl = res.pl || res.pg || null;
    const out = { ok: true, live: true, done: true, game: { round: V.round, home: V.h, away: V.a, score: { home: res.hs, away: res.as }, won: V.side === 'H' ? res.hs > res.as : res.as > res.hs,
      /* 自分の球団で実際に出た選手（試合の記録の打撃・投球の行から）：指示した代打・継投が本当に使われたかを確かめられる */
      used: (() => { const mine = id => { const p = V.ctx.P(id); return p && p.team === my; }; return { batters: Object.keys(res.bl || {}).filter(mine), pitchers: Object.keys(res.pl || {}).filter(mine) }; })() }, decisions: L.journal.length, journal: L.journal, date: this._date() };
    this._live = null; return out;
  };
  /* 失敗・やめたとき：この試合采配を始める前の状態にもどす（同じエンジンで始めたときは、自分の試合の日まで進める前の状態。途中再開したエンジンでは、試合の始まりの状態） */
  /* 修正版 S2：物理の処理を止めたエラー（bp4Err）の最後の理由（物理のモジュールの BP_LASTERR。状態・乱数・セーブの外）。試合の中のエラーはゲームの側でのみこまれるので、理由はここから読む */
  P._bpErrN = function () { try { const B = this.ev('typeof BP_LASTERR === "undefined" ? null : BP_LASTERR'); return B ? B.n : null; } catch (e) { return null; } };
  P._bpErrWhy = function (n0) { try { const B = this.ev('typeof BP_LASTERR === "undefined" ? null : BP_LASTERR'); if (B && n0 != null && B.n !== n0 && B.msg) return '：' + B.msg; } catch (e) { } return ''; };
  P._liveFail = function (msg) { const L = this._live; let restored = false; try { if (L && (L.pre || L.base)) { this._restoreAll(L.pre || L.base); restored = true; } } catch (e) { } this._live = null; throw bad('LIVE_FAILED', `${msg}（試合采配を始める前の状態にもどした：${restored}）`); };
  P.liveAbort = function () { const L = this._live; if (!L) return { ok: true, aborted: false }; this._restoreAll(L.pre || L.base); this._live = null; return { ok: true, aborted: true, note: '試合の前の状態にもどした' }; };
  /* 途中再開のための記録（試合の前の状態・通知の条件・指示の記録・いまの場面の指紋） */
  P.liveExport = function () { const L = this._live; if (!L) throw bad('NO_LIVE', '試合采配の途中ではありません'); const { vol, ci4m, stb, stz, enc, st, ...rest } = L.base, base = { st: st != null ? st : this._snapText(L.base), ...rest }; /* 納品129：軽い形の写しは、書き出すときに前と同じ形（st の文字・同じ順のキー）にもどす */ /* vol（記事の候補などの、このエンジンの中だけのもの）と ci4m（CI4 の記録の印。同じエンジンの中の巻きもどしだけに使い、実時間で決まる番号を持つ。本体A-4 D1）は書き出さない。記憶はセーブと同じ写し（__hm）で戻す */ return { v: 1, base, notify: L.notify, plan: L.plan || null, suggest: !!L.suggest, pend: L.pend, journal: JSON.parse(JSON.stringify(L.journal)) /* 写し（書き出したあとに采配を続けても、書き出した記録は変わらない） */, stamp: L.pending ? L.pending.stamp : null, innings: (L.innings || []).slice(), stopAt: L.stopAt != null ? L.stopAt : undefined }; };
  /* 修正13：イニング単位。liveInnings：この試合で通ったイニングの頭（表・裏の最初の打席）の一覧。
     liveRestoreInning（{ inning, half: 'top'|'bottom', rng }）：試合の前の状態から、指示の記録をそのイニングの頭の打席の前まで作りなおして、そこで止まる
     （そのあとの指示の記録は捨てる。乱数は既定で新しい種＝rng: 'fresh'、'same' で前と同じ、数でその種） */
  P.liveInnings = function () { const L = this._live; if (!L) throw bad('NO_LIVE', '試合采配の途中ではありません'); return { ok: true, innings: (L.innings || []).map(x => ({ ...x, current: !!(L.pending && L.innKey === `${x.inning}${x.half === 'bottom' ? 'b' : 't'}`) })), pa: L.pa }; };
  P.liveExportInning = function (opt = {}) { const L = this._live; if (!L) throw bad('NO_LIVE', '試合采配の途中ではありません'); const half = opt.half === 'bottom' || opt.half === 'b' || opt.half === '裏' ? 'bottom' : 'top', inn = num(opt.inning);
    const ck = (L.innings || []).find(x => x.inning === inn && x.half === half); if (!ck) throw bad('NO_INNING', `${inn}回${half === 'bottom' ? '裏' : '表'}の頭はまだ通っていません（liveInnings で一覧）`);
    const X = this.liveExport(); X.journal = X.journal.filter(x => x[0] < ck.pa); X.stopAt = ck.pa; X.stamp = null; X.innings = (L.innings || []).filter(x => x.pa <= ck.pa); X.inning = { inning: inn, half }; return X; };
  P.liveRestoreInning = async function (opt = {}) {
    const L = this._live; if (!L) throw bad('NO_LIVE', '試合采配の途中ではありません'); const X = this.liveExportInning(opt), pre = L.pre || null; if (L.base && L.base.ci4m) X.base = { ...X.base, ci4m: L.base.ci4m }; if (L.base && L.base.st == null) { const { vol, ...b } = L.base; X.base = b; } /* 納品129：同じエンジンの中なので、軽い形の写し（vol を除く・ci4m を含む。前と同じ中身）をそのまま渡す（文字にもどして読みなおす手間をはぶく） */ /* 本体A-5 E1：同じエンジンの中のやり直しなので、CI4 の記録の印（試合采配を始めた時の物。liveExport・liveExportInning の答えには入れない）をここでだけ渡す。印が無いと shadow の記録が空になっていた（本体A-4〜headless157） */
    this._live = null; let r;
    try { r = await this.liveResume(X, { rng: opt.rng === undefined ? 'fresh' : opt.rng }); } catch (e) { throw e; }
    if (this._live && pre) this._live.pre = pre;
    return { ...r, restoredInning: X.inning };
  };
  P.liveResume = async function (X, opt = {}) {
    const rngMode = rngOpt(opt && opt.rng !== undefined ? opt.rng : X && X.rng, 'fresh');
    if (!X || X.v !== 1 || !X.base) throw bad('BAD_ARGS', '途中再開の記録の形が違います'); if (this._live) throw bad('LIVE_ACTIVE', '試合采配の途中です');
    const fresh = !this._N(); this._restoreAll(X.base, fresh); /* 新しいエンジンでは、セーブを読みこむときと同じにセーブを開く処理も行う */
    const r = await this._liveBegin({ base: X.base.st != null ? this._snapCompact(X.base) : X.base /* 納品129：持っておく写しは軽い形 */, notify: X.notify, plan: X.plan || null, suggest: !!X.suggest, pend: X.pend, journal: X.journal.slice(), replay: X.journal.map(x => [x[0], x[1]]), stopAt: X.stopAt != null ? X.stopAt : null });
    if (X.stamp && r.decision && r.decision.stamp !== X.stamp) { this.liveAbort(); throw bad('RESUME_MISMATCH', '作りなおした試合の場面が、記録と合いません（同じエンジン・同じセーブで再開してください）'); }
    /* 修正12：作りなおした場面から先は、既定で新しい種の乱数にする（同じ場面から采配を変えて何度もためしても、同じ乱数で結果が決まらないように）。rng: 'same' でもとと同じ */
    let rng = { mode: 'same' };
    if (rngMode !== 'same' && r.decision && !r.done) { const seed = rngMode === 'fresh' ? newSeed() : rngMode, before = r.decision.stamp; this._liveReseed(seed); rng = { mode: rngMode === 'fresh' ? 'fresh' : 'seed', seed, stampBeforeReseed: before }; }
    return { ...r, resumed: true, rng };
  };
};
