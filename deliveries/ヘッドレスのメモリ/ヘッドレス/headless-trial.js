'use strict';
/* 納品129（ヘッドレスのメモリ）：試合の結果の条件を決めた「試行・再試行・確定」の専用の命令。
 *
 * 前の使い方（_snapAll で写しを取り、advanceExactGames で進め、気に入らなければ _restoreAll）は、
 *   - 写しが JS の文字（約 1,850 万字 ＝ ヒープで約 35MB）で、試行のたびに取りなおすと増える
 *   - 同じ同期のループで何百回も回すと、捕手リードの入れ物が離されずにヒープがふくらむ（モジュールの WeakRef。納品129で直した）
 *   - 乱数が同じなので、同じ試合が何度でも出る（乱数を変えるには内部の関数を呼ぶ必要があった）
 * だった。この命令は、
 *   - 写しを 1 つだけ、中身をヒープの外に持つ（既定：外部の文字。compress:'utf8' で UTF-8 の Buffer・compress:true で圧縮）
 *   - 試行ごとに乱数の種を決めて記録し（same＝写しのまま・fresh＝新しい種・derive＝写しの乱数と試行の番号から決まる種・数＝その種）、同じ試行の番号を作りなおすと同じ結果になる
 *   - 条件（勝つ・点差・得点・失点・勝ち数・負けなし）を満たすまで試し、満たした試行を確定する
 *   - 確定・中止のときに写しを離す（メモリに残らない）
 *   - 試行のあいだに書いた試合のログ・PDB（分析の記録）は、写しに戻すときに前の中身に戻す
 * ゲームの処理（試合の計算・AI の判断・乱数の使い方・セーブの形）は変えない。乱数の入れかえは、試合采配の rng（_liveReseed）と同じ「エンジン全体の乱数の状態を種から作る」方法。
 */
const crypto = require('crypto');
module.exports = function installTrial(DotHeadless, HeadlessError) {
  const P = DotHeadless.prototype, num = v => (Number.isFinite(+v) ? +v : 0);
  const bad = (code, msg) => new HeadlessError(code, msg);
  const MAX_TRIES = 5000, MAX_GAMES = 30, HIST_KEEP = 200;
  const STEP_OK = new Set(['advanceExactGames', 'advanceGames', 'advanceUntilDecision', 'applyDecision', 'setLineup', 'setPolicy']);
  const rngOpt = v => { if (v == null || v === '') return 'fresh'; if (v === 'same' || v === 'fresh' || v === 'derive') return v; if (v === 'new') return 'fresh'; const n = Number(v); if (Number.isFinite(n) && n >= 0) return Math.floor(n) >>> 0; throw bad('BAD_ARGS', 'rng は same（写しのまま）・fresh（新しい種）・derive（写しの乱数と試行の番号から決まる種）・0 以上の数（その種）'); };
  const hashStr = s => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  /* 条件：自分の球団から見た得点 s[0]・失点 s[1]（hlGameOf の score）。games は試行で進めた自分の試合 */
  const condOf = c => {
    if (c == null) return null; if (typeof c === 'function') return { fn: c, text: 'function' };
    if (typeof c !== 'object') throw bad('BAD_ARGS', 'cond は { win, minMargin, minRunsFor, maxRunsAgainst, minWins, noLoss, last } の形');
    const keys = ['win', 'minMargin', 'minRunsFor', 'maxRunsAgainst', 'minWins', 'noLoss', 'last']; for (const k of Object.keys(c)) if (!keys.includes(k)) throw bad('BAD_ARGS', `cond の ${k} はありません（${keys.join('・')}）`);
    return { c, text: JSON.stringify(c) };
  };
  const evalCond = (cd, games) => {
    if (!cd) return true; if (cd.fn) return !!cd.fn(games);
    const c = cd.c, G = Array.isArray(games) ? games : [], sc = g => (g && Array.isArray(g.score) ? [num(g.score[0]), num(g.score[1])] : null);
    const sel = c.last ? G.slice(-1) : G; if (!sel.length) return false;
    const W = G.filter(g => { const s = sc(g); return s && s[0] > s[1]; }).length, L = G.filter(g => { const s = sc(g); return s && s[0] < s[1]; }).length;
    if (c.minWins != null && W < num(c.minWins)) return false;
    if (c.noLoss && L > 0) return false;
    for (const g of sel) { const s = sc(g); if (!s) return false;
      if (c.win === true && !(s[0] > s[1])) return false; if (c.win === false && !(s[0] < s[1])) return false;
      if (c.minMargin != null && s[0] - s[1] < num(c.minMargin)) return false;
      if (c.minRunsFor != null && s[0] < num(c.minRunsFor)) return false;
      if (c.maxRunsAgainst != null && s[1] > num(c.maxRunsAgainst)) return false; }
    return true;
  };
  const brief = g => g ? { round: g.round, kind: g.kind, opponent: g.opponent, home: g.home, score: g.score, winner: g.winner, loser: g.loser, save: g.save } : null;
  P._trialNeed = function () { const T = this._trial; if (!T) throw bad('NO_TRIAL', '試行の途中ではありません（trialBegin で始める）'); return T; };
  /* 試行のあいだに書いたログ・PDB の前の中身（キーごとに最初の 1 回だけ覚える）。写しに戻すときに戻す */
  P._trialLogKeep = function (kind, k) {
    const T = this._trial; if (!T || T.undo.has(kind + k)) return; let prev = null;
    if (!this.logDir) { const M = kind === 'L' ? this.memLog : this.memPdb; prev = M && M.has(k) ? M.get(k) : null; }
    else { const f = this._trialLogFile(kind, k); try { prev = require('fs').readFileSync(f); } catch (e) { prev = null; } }
    T.undo.set(kind + k, [kind, k, prev]);
  };
  P._trialLogFile = function (kind, k) { const path = require('path'), b = String(k).replace(/[^A-Za-z0-9_.-]/g, '_') + '.json.gz'; return kind === 'L' ? path.join(this.logDir, b) : path.join(this.logDir, 'pdb', b); };
  P._trialLogUndo = function () {
    const T = this._trial; if (!T || !T.undo.size) return 0; const fs = require('fs'); let n = 0;
    for (const [kind, k, prev] of T.undo.values()) { n++;
      if (!this.logDir) { const M = kind === 'L' ? (this.memLog || (this.memLog = new Map())) : (this.memPdb || (this.memPdb = new Map())); if (prev) M.set(k, prev); else M.delete(k); }
      else { const f = this._trialLogFile(kind, k); try { if (prev) { fs.writeFileSync(f + '.tmp', prev); fs.renameSync(f + '.tmp', f); } else fs.unlinkSync(f); } catch (e) { } } }
    T.undo.clear(); return n;
  };
  /* 写しに戻す（試行のあいだに書いたログも戻す） */
  P._trialReset = function () { const T = this._trial; if (!T.dirty && (this._rngState() !== T.snap.rng || (this.w.__detGet && this.w.__detGet() !== T.snap.clk) || (this.G.state && this.G.state.day) !== T.day0)) T.dirty = true; /* ライブラリから直接に命令の関数を呼んだときも戻す */ if (!T.dirty) return false; this._restoreAll(T.snap); this._trialLogUndo(); T.dirty = false; T.cur = 0; return true; };
  P._trialSeed = function (T, mode, k) { if (mode === 'same') return null; if (mode === 'fresh') return crypto.randomInt(1, 2147483646); if (mode === 'derive') return (this.ev('lvMix')(hashStr(T.rng0) ^ (k >>> 0), 11) >>> 0) || 1; return mode; };
  P._trialApplySeed = function (seed) { if (seed == null) return; this.w.__rng.setState(this.ev('lvMix')(seed >>> 0, 7)); };
  /* 試行の手順：既定は advanceExactGames（games 試合）。steps で、決まった命令だけを順に呼べる（試行の中で選手起用・作戦を変えてから進める、など） */
  P._trialSteps = function (opt) {
    if (Array.isArray(opt.steps) && opt.steps.length) { for (const s of opt.steps) { if (!s || !STEP_OK.has(s.command)) throw bad('BAD_ARGS', `試行の steps に使える命令は ${[...STEP_OK].join('・')}`); } return opt.steps.map(s => ({ command: s.command, args: s.args || {} })); }
    const g = opt.games == null ? 1 : Math.floor(num(opt.games)); if (g < 1 || g > MAX_GAMES) throw bad('BAD_ARGS', `games は 1〜${MAX_GAMES}`);
    return [{ command: 'advanceExactGames', args: { n: g } }];
  };
  P._trialExec = async function (steps) { const outs = []; for (const s of steps) { let r; this._inTrialStep = true; try { r = await this.run({ command: s.command, args: s.args }); } finally { this._inTrialStep = false; } if (!r || !r.ok) { const e = bad((r && r.error && r.error.code) || 'TRIAL_STEP', `試行の ${s.command} が失敗しました：${(r && r.error && r.error.message) || r && r.error || '不明'}`); e.inner = r; throw e; } outs.push(r.result); } return outs; };
  P.trialBegin = function (opt = {}) {
    const N = this._need(); if (this._trial) throw bad('TRIAL_ACTIVE', '試行の途中です（trialCommit で確定・trialEnd でやめる）'); if (this._live) throw bad('LIVE_ACTIVE', '試合采配の途中です');
    if (typeof this.ev('lvMix') !== 'function') throw bad('NOT_SUPPORTED', 'このエンジンには乱数の種の関数（lvMix）がありません');
    const t0 = process.hrtime.bigint(), snap = this._snapAll({ compact: opt.compress === 'utf8' ? 'utf8' : opt.compress ? 'deflate' : 'ext' });
    const T = this._trial = { snap, rng0: snap.rng, g0: this._myGames(N), y0: this._y(N), tries: 0, cur: 0, dirty: false, day0: this.G.state.day, hist: [], undo: new Map(), best: null, bytes: this._snapBytes(snap), began: { date: this._date(), games: this._myGames(N) } };
    return { ok: true, active: true, snapshotBytes: T.bytes, compress: opt.compress === 'utf8' ? 'utf8' : opt.compress ? 'deflate' : false, ms: Number(process.hrtime.bigint() - t0) / 1e6, date: T.began.date, myGames: T.g0, rng: T.rng0 };
  };
  /* 1 回試す（写しから）。rng・games・steps・cond */
  P.trialRun = async function (opt = {}) {
    const T = this._trialNeed(), mode = rngOpt(opt.rng), steps = this._trialSteps(opt), cd = condOf(opt.cond);
    if (T.tries >= MAX_TRIES) throw bad('TRIAL_LIMIT', `試行は ${MAX_TRIES} 回まで（trialCommit か trialEnd で終える）`);
    const t0 = process.hrtime.bigint(); this._trialReset(); const k = ++T.tries, seed = opt.seed != null ? (Math.floor(num(opt.seed)) >>> 0) : this._trialSeed(T, mode, k);
    T.dirty = true; T.cur = k; this._trialApplySeed(seed); let outs, err = null;
    try { outs = await this._trialExec(steps); } catch (e) { err = e; }
    if (err) { this._trialReset(); const h = { try: k, seed, rng: mode, ok: false, error: { code: err.code || 'ERROR', message: err.message } }; T.hist.push(h); if (T.hist.length > HIST_KEEP) T.hist.shift(); return { ok: false, try: k, seed, error: h.error, restored: true }; }
    const N = this._N(), games = this.ev('hlGamesSince')(N, this._y(N) === T.y0 ? T.g0 : 0), met = evalCond(cd, games);
    const h = { try: k, seed, rng: mode, steps: opt.steps ? steps : undefined, games: opt.steps ? undefined : steps[0].args.n, met: cd ? met : null, score: games.map(g => g.score), w: games.filter(g => g.score && g.score[0] > g.score[1]).length, l: games.filter(g => g.score && g.score[0] < g.score[1]).length };
    T.hist.push(h); if (T.hist.length > HIST_KEEP) T.hist.shift();
    return { ok: true, try: k, seed, rng: mode, met: cd ? met : null, games: games.map(brief), nextDate: this._date(), ms: Number(process.hrtime.bigint() - t0) / 1e6, result: opt.full ? outs : undefined };
  };
  P.trialRetry = function () { const T = this._trialNeed(); const r = this._trialReset(); return { ok: true, reset: r, tries: T.tries, date: this._date() }; };
  /* 条件を満たすまで試す（maxTries 回まで）。満たさなければ写しに戻す。commit:true なら満たした試行で確定する */
  P.trialUntil = async function (opt = {}) {
    const T = this._trialNeed(), cd = condOf(opt.cond); if (!cd) throw bad('BAD_ARGS', 'trialUntil には cond が要ります');
    const max = Math.max(1, Math.min(MAX_TRIES, Math.floor(num(opt.maxTries == null ? 20 : opt.maxTries)))); const t0 = process.hrtime.bigint(); let r = null, n = 0, errs = 0;
    for (; n < max && T.tries < MAX_TRIES; ) { n++; r = await this.trialRun({ ...opt, cond: opt.cond }); if (!r.ok) { errs++; if (errs >= 3) break; continue; } if (r.met) break; }
    const met = !!(r && r.ok && r.met); if (!met) this._trialReset();
    const out = { ok: true, met, triesThisCall: n, tries: T.tries, errors: errs, ms: Number(process.hrtime.bigint() - t0) / 1e6, last: r && r.ok ? { try: r.try, seed: r.seed, games: r.games } : r, restored: !met };
    if (met && opt.commit) { out.commit = await this.trialCommit({}); }
    return out;
  };
  /* 確定：いまの試行（または try 番の試行を写しから作りなおして）を残し、写しを離す */
  P.trialCommit = async function (opt = {}) {
    const T = this._trialNeed(); let k = opt.try != null ? Math.floor(num(opt.try)) : T.cur; let rebuilt = false;
    if (!k) throw bad('NOTHING_TO_COMMIT', '確定する試行がありません（trialRun で試す・try で番号を指定する）');
    if (k !== T.cur || !T.dirty) {
      const h = T.hist.find(x => x.try === k); if (!h) throw bad('BAD_ARGS', `試行 ${k} の記録がありません（残すのは最近の ${HIST_KEEP} 回）`); if (!h.ok && h.ok !== undefined) throw bad('BAD_ARGS', `試行 ${k} は失敗した試行です`);
      this._trialReset(); T.dirty = true; T.cur = k; this._trialApplySeed(h.seed); await this._trialExec(this._trialSteps(h.steps ? { steps: h.steps } : { games: h.games })); rebuilt = true;
    }
    const N = this._N(), games = this.ev('hlGamesSince')(N, this._y(N) === T.y0 ? T.g0 : 0);
    T.undo.clear(); this._trial = null; /* 写し（Buffer）を離す */
    return { ok: true, committed: k, rebuilt, games: games.map(brief), date: this._date(), myGames: this._myGames(N) };
  };
  P.trialEnd = function () { const T = this._trial; if (!T) return { ok: true, active: false }; const r = this._trialReset(); this._trial = null; return { ok: true, ended: true, reset: r, tries: T.tries, date: this._date() }; };
  P.trialStatus = function () { const T = this._trial; if (!T) return { ok: true, active: false }; return { ok: true, active: true, tries: T.tries, current: T.cur || null, dirty: T.dirty, snapshotBytes: T.bytes, began: T.began, history: T.hist.slice(-20) }; };
  /* 一回で：始める → 条件まで試す → 満たせば確定・満たさなければ戻して終える（コマンドラインの 1 回の呼び出し用。結果はセーブに残る） */
  P.trial = async function (opt = {}) {
    if (this._trial) throw bad('TRIAL_ACTIVE', '試行の途中です'); const b = this.trialBegin(opt); let u;
    try { u = await this.trialUntil({ ...opt, commit: false }); } catch (e) { try { this.trialEnd(); } catch (e2) { } throw e; }
    if (u.met) { const c = await this.trialCommit({}); return { ok: true, met: true, tries: u.tries, ms: u.ms, snapshotBytes: b.snapshotBytes, committed: c.committed, games: c.games, date: c.date }; }
    const e = this.trialEnd(); return { ok: true, met: false, tries: u.tries, ms: u.ms, snapshotBytes: b.snapshotBytes, restored: true, date: e.date, last: u.last };
  };
};
