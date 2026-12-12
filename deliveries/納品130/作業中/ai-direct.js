'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND 1.0（AI専用の統合操作・分析の本体）
//  ・ヘッドレスモード（headless-api.js）の上の層。ゲームと同じ野球エンジンを使う（簡易版は作らない）。
//  ・1つのコマンドで、セーブの読みこみ → 確かめ → 進行 → 集計 → 確定（セーブ）→ 結果の返却 までを行う。
//  ・進め方（mode）
//    canonical（既定）：1日ごとに、セーブの形に書き出して新しいゲームで読み直してから次の日を進める。
//      こうすると「1回で10日」と「1日ずつ10回（別々のコマンド）」の結果が完全に同じになる（ゲームの中の一時的な記憶が、
//      どちらでも毎日同じように初めからになるため）。ブラウザ版でいえば、毎日セーブして読みこみ直して遊んだのと同じ。
//    continuous：読み直さずに続けて進める。ブラウザ版で読みこみ直さずに遊んだのと同じ結果（ヘッドレスの P0 の一致試験の形）。
//      ただし、コマンドを分けると（毎回セーブから始めるので）結果が変わる。
//  ・保存：一時ファイル → 前のセーブを .prev に写す → 置きかえ → 確定マニフェスト（.manifest.json）の順。マニフェストが確定の印。
//    途中で止まったら、次の起動で .prev（最後に確定したセーブ）にもどす。
//  ・更新系（init・advance・manage・awards）はロック（.lock）で同時に動かさない。--expected-revision が合わなければ何もしない。
//    同じ request-id・同じ引数の再送は、確定済みの結果をそのまま返す（二重に進めない）。同じ request-id で引数が違えばエラー。
//  ・読取系（status・report・replay・highlights・verify・export）はセーブを書きかえない。ゲームの乱数も進めない。
// =============================================================================================
const fs = require('fs'), path = require('path'), crypto = require('crypto'), v8 = require('v8'), vm = require('vm');
const RealDate = globalThis.Date; /* 決まった時計のモードでは Date が置きかわるので、本物の時計をとっておく */
const { DotHeadless, HeadlessError, ENGINE_VERSION } = require('./headless-api.js');
const SCHEMA_VERSION = '1.0', TOOL_VERSION = 'ai-direct-command-1.16'; /* 1.15（納品129）：trial（条件を満たすまで写しから試して確定）。1.16（納品130）：campaign-*（複数条件同時達成AI） */
let GC = null; try { v8.setFlagsFromString('--expose-gc'); GC = vm.runInNewContext('gc'); } catch (e) { GC = null; }
class AdcError extends Error { constructor(code, message, extra) { super(message); this.code = code; this.extra = extra; } }
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const ms = () => Number(process.hrtime.bigint() / 1000000n);
const r3 = v => v == null || !Number.isFinite(v) ? null : Math.round(v * 1000) / 1000;
const WRITE = new Set(['init', 'advance', 'manage', 'awards', 'game']);
const writeAtomic = (f, s) => { const t = f + '.tmp'; fs.writeFileSync(t, s); fs.renameSync(t, f); };
const safeName = s => String(s).replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 120);
/* 引数の指紋（request-id の重複判定）：表示だけの指定はふくめない */
function argsHash(cmd, a) { const o = {}; for (const k of Object.keys(a).sort()) if (!['requestId', 'expectedRevision', 'save', 'json', 'pretty', 'help'].includes(k)) o[k] = a[k]; return sha(JSON.stringify([cmd, o])).slice(0, 24); }
const B_I = { G: 0, PA: 1, AB: 2, H: 3, D: 4, T: 5, HR: 6, RBI: 7, R: 8, BB: 9, K: 10, SB: 11, CS: 12, SF: 13, DP: 14, HBP: 15 };
const P_I = { G: 0, GS: 1, W: 2, L: 3, SV: 4, HLD: 5, OUT: 6, H: 7, HR: 8, BB: 9, K: 10, R: 11, ER: 12, BF: 15, HBP: 19, RAB: 35, RH: 36,
  XAB: 38, X2B: 39, X3B: 40, XSF: 41, XSH: 42, IBB: 43, GDP: 44, LPA: 45, LAB: 46, LH: 47, LHR: 48, LBB: 49, LK: 50, LTB: 51, RPA: 52, RAB2: 53, RH2: 54, RHR: 55, RBB: 56, RK: 57, RTB: 58, OAB: 59, OH: 60, LOPA: 61, LOOB: 62 }; // 38〜：修正22（投手のくわしい成績）
function batLine(a) { const g = k => num(a && a[B_I[k]]); const ab = g('AB'), h = g('H'), bb = g('BB'), hbp = g('HBP'), sf = g('SF'), pa = g('PA'), tb = h + g('D') + 2 * g('T') + 3 * g('HR');
  const avg = ab ? h / ab : null, obp = ab + bb + hbp + sf ? (h + bb + hbp) / (ab + bb + hbp + sf) : null, slg = ab ? tb / ab : null;
  return { g: g('G'), pa, ab, h, d: g('D'), t: g('T'), hr: g('HR'), rbi: g('RBI'), r: g('R'), bb, k: g('K'), sb: g('SB'), avg: r3(avg), obp: r3(obp), slg: r3(slg), ops: obp != null && slg != null ? r3(obp + slg) : null }; }
function pitLine(a) { const g = k => num(a && a[P_I[k]]); const o = g('OUT'); return { g: g('G'), gs: g('GS'), w: g('W'), l: g('L'), sv: g('SV'), hld: g('HLD'), outs: o, ip: `${Math.floor(o / 3)}${o % 3 ? '.' + (o % 3) : ''}`, h: g('H'), hr: g('HR'), bb: g('BB'), k: g('K'), r: g('R'), er: g('ER'), era: o ? r3(g('ER') * 27 / o) : null, whip: o ? r3((g('H') + g('BB')) * 3 / o) : null, opp: oppLine(a) }; }
/* 修正22：被打率などのくわしい成績（この記録を数えた打席だけで計算。記録がなければ null。recordedPA が bf と同じなら、そのシーズンの全部の打席） */
function oppLine(a) { const g = k => num(a && a[P_I[k]]), pa = g('LPA') + g('RPA'); if (!pa) return null; const rt = (n, d) => d > 0 ? r3(n / d) : null;
  const ab = g('XAB'), h = g('LH') + g('RH2'), bbh = g('LBB') + g('RBB'), tb = g('LTB') + g('RTB'), hr = g('LHR') + g('RHR'), k = g('LK') + g('RK'), sf = g('XSF'), obp = rt(h + bbh, ab + bbh + sf), slg = rt(tb, ab);
  const side = (P, A, H, HR, BB, K, TB) => ({ pa: g(P), ab: g(A), h: g(H), hr: g(HR), bbHbp: g(BB), k: g(K), tb: g(TB), avg: rt(g(H), g(A)), ops: g(A) ? r3((g(H) + g(BB)) / Math.max(1, g(A) + g(BB)) + g(TB) / g(A)) : null });
  return { recordedPA: pa, ab, h, d: g('X2B'), t: g('X3B'), hr, tb, bbHbp: bbh, k, sf, sh: g('XSH'), ibb: g('IBB'), gdp: g('GDP'), avg: rt(h, ab), obp, slg, ops: obp != null && slg != null ? r3(obp + slg) : null, babip: rt(h - hr, ab - k - hr + sf),
    vsL: side('LPA', 'LAB', 'LH', 'LHR', 'LBB', 'LK', 'LTB'), vsR: side('RPA', 'RAB2', 'RH2', 'RHR', 'RBB', 'RK', 'RTB'), risp: { ab: g('RAB'), h: g('RH'), avg: rt(g('RH'), g('RAB')) }, runnersOn: { ab: g('OAB'), h: g('OH'), avg: rt(g('OH'), g('OAB')) }, basesEmpty: { ab: ab - g('OAB'), h: h - g('OH'), avg: rt(h - g('OH'), ab - g('OAB')) }, leadoff: { pa: g('LOPA'), reached: g('LOOB'), obp: rt(g('LOOB'), g('LOPA')) } }; }
const diffArr = (a, b) => (b || []).map((v, i) => num(v) - num((a || [])[i]));

class AiDirect {
  constructor(o = {}) { this.save = path.resolve(o.save || 'saves/current.json'); this.mode = o.mode === 'continuous' ? 'continuous' : 'canonical'; this.diag = o.diag || (m => process.stderr.write(`[ai-direct] ${m}\n`)); this._locked = false; this.resident = !!o.resident; this._cache = null; this.stats = { loaded: 0, reused: 0, dropped: 0, discardedOnError: 0 }; }
  get P() { const s = this.save; return { save: s, manifest: s + '.manifest.json', prev: s + '.prev', results: s + '.results', lock: s + '.lock', logs: s + '.logs', work: s + '.work' }; }
  exists() { return fs.existsSync(this.P.save); }
  manifest() { try { return JSON.parse(fs.readFileSync(this.P.manifest, 'utf8')); } catch (e) { return null; } }
  /* 確定の確かめ：セーブの指紋がマニフェストと同じか。違えば .prev（最後に確定したセーブ）にもどす */
  integrity(fix = true) {
    if (!this.exists()) return { ok: false, reason: 'NO_SAVE' };
    const M = this.manifest(), h = sha(fs.readFileSync(this.P.save));
    if (!M) return { ok: true, revision: 0, sha256: h, legacy: true };
    if (M.sha256 === h) return { ok: true, revision: num(M.revision), sha256: h, M };
    if (fs.existsSync(this.P.prev) && sha(fs.readFileSync(this.P.prev)) === M.sha256) { if (fix) { fs.copyFileSync(this.P.prev, this.P.save); this.diag('確定していないセーブを見つけたので、最後に確定したセーブにもどした'); } return { ok: true, revision: num(M.revision), sha256: M.sha256, M, recovered: true }; }
    return { ok: false, reason: 'MANIFEST_MISMATCH', revision: num(M.revision), sha256: h, M };
  }
  lock() {
    fs.mkdirSync(path.dirname(this.P.lock), { recursive: true });
    for (let i = 0; i < 2; i++) { try { const fd = fs.openSync(this.P.lock, 'wx'); fs.writeSync(fd, JSON.stringify({ pid: process.pid, at: new RealDate().toISOString() })); fs.closeSync(fd); this._locked = true; return; } catch (e) {
      if (e.code !== 'EEXIST') throw e; let info = null; try { info = JSON.parse(fs.readFileSync(this.P.lock, 'utf8')); } catch (e2) { }
      let alive = false; try { if (info && info.pid && info.pid !== process.pid) { process.kill(info.pid, 0); alive = true; } } catch (e3) { alive = false; }
      if (alive) throw new AdcError('LOCKED', `このセーブは別の処理（pid ${info.pid}）が更新中です。終わってからもう一度実行してください`); fs.rmSync(this.P.lock, { force: true }); this.diag('前の処理が残したロックを外した'); } }
    throw new AdcError('LOCKED', 'ロックを取れません');
  }
  unlock() { if (this._locked) { fs.rmSync(this.P.lock, { force: true }); this._locked = false; } }
  metaOf(file) { const raw = JSON.parse(fs.readFileSync(file, 'utf8')); return raw && raw.meta ? raw.meta : {}; }
  /* 常駐（resident）のとき：読みこんだエンジンを次のコマンドでも使う。使うのは、ディスクのセーブが最後に確定（または読みこみ）したものとまったく同じで、
     メモリのゲームの状態・乱数・時計もそのときと同じときだけ（違えば捨てて読みこみ直す）。エラーのときは必ず捨てる（最後に確定したセーブから読みこみ直す） */
  _fpH(H) { return sha(JSON.stringify(H.G.state) + '|' + H._rngState() + '|' + (H.w.__detGet ? H.w.__detGet() : '')); }
  _keep(H, fileSha) { if (this.resident) this._cache = { sha: fileSha, H, fp: this._fpH(H) }; }
  open(file) {
    const own = path.resolve(file) === this.P.save;
    if (this.resident && own && this._cache) { const C = this._cache; if (sha(fs.readFileSync(file)) === C.sha && this._fpH(C.H) === C.fp) { this.stats.reused++; return C.H; } this._cache = null; this.stats.dropped++; }
    const meta = this.metaOf(file); const H = new DotHeadless({ seed: meta.seed == null ? 1 : meta.seed, logDir: this.P.logs, quiet: true }); H.loadSave(file); if (this.resident) this.stats.loaded++;
    if (this.resident && own) this._keep(H, sha(fs.readFileSync(file)));
    return H;
  }
  fresh(seed) { return new DotHeadless({ seed: seed == null ? 1 : seed, logDir: this.P.logs, quiet: true }); }
  release() { if (GC) GC(); }
  commit(H, extra) {
    const P = this.P, M0 = this.manifest(), rev = num(M0 && M0.revision) + 1; fs.mkdirSync(path.dirname(P.save), { recursive: true });
    H.meta = { ...(H.meta || {}), revision: rev }; const tmp = P.save + '.new'; H.exportSave(tmp); const h = sha(fs.readFileSync(tmp));
    const requests = { ...((M0 && M0.requests) || {}) };
    if (extra && extra.requestId) { fs.mkdirSync(P.results, { recursive: true }); const rf = path.join(P.results, safeName(extra.requestId) + '.json'); extra.result.revision = rev; writeAtomic(rf, JSON.stringify(extra.result)); requests[extra.requestId] = { argsHash: extra.argsHash, revision: rev, file: path.basename(rf), command: extra.command };
      const ks = Object.keys(requests).sort((a, b) => requests[a].revision - requests[b].revision); while (ks.length > 200) { const k = ks.shift(); try { fs.rmSync(path.join(P.results, requests[k].file), { force: true }); } catch (e) { } delete requests[k]; } }
    if (fs.existsSync(P.save)) fs.copyFileSync(P.save, P.prev);
    fs.renameSync(tmp, P.save);
    this._keep(H, h);
    const N = H._N(), S = N && N.S;
    writeAtomic(P.manifest, JSON.stringify({ schemaVersion: SCHEMA_VERSION, tool: TOOL_VERSION, revision: rev, sha256: h, savedAt: new RealDate().toISOString(), engine: H.engineMeta, engineVersion: ENGINE_VERSION, team: N ? H._myTeam(N) : null, year: S ? num(S.y) : null, date: H._date(), phase: N ? H._phase(N) : null, requests }, null, 1));
    return rev;
  }
  /* ---- 入口 ---- */
  async run(cmd, args = {}) {
    const t = { load: 0, simulate: 0, report: 0, save: 0 }, write = WRITE.has(cmd) || (typeof this.isWrite === 'function' && this.isWrite(cmd, args));
    if (!this['c_' + cmd]) return this.fail(cmd, args, new AdcError('BAD_COMMAND', `コマンド ${cmd} はありません（--help で一覧）`));
    try {
      if (write) this.lock();
      if (write && cmd !== 'game' && cmd !== 'init' && fs.existsSync(this.save + '.live.json')) throw new AdcError('LIVE_ACTIVE', '試合采配の途中です。game で続けるか、game --abort でやめてから実行してください（セーブは試合の前のまま）');
      const ah = argsHash(cmd, args);
      if (write && args.requestId) { const M = this.manifest(), R = M && M.requests && M.requests[args.requestId];
        if (R) { if (R.argsHash !== ah) throw new AdcError('REQUEST_ID_REUSED', `request-id「${args.requestId}」は、別の引数ですでに使われています（revision ${R.revision}）`); const res = JSON.parse(fs.readFileSync(path.join(this.P.results, R.file), 'utf8')); return { ...res, replayed: true, note: '同じ request-id・同じ引数の再送なので、確定済みの結果をそのまま返した（もう一度は進めていない）' }; } }
      if (cmd !== 'init' && cmd !== 'schema' && cmd !== 'help') { const I = this.integrity(true); if (!I.ok) throw new AdcError(I.reason === 'NO_SAVE' ? 'NO_SAVE' : 'SAVE_CORRUPT', I.reason === 'NO_SAVE' ? `セーブがありません：${this.save}（init で作る）` : 'セーブとマニフェストが合いません（verify で確かめてください）'); this.I = I;
        if (write && args.expectedRevision != null && num(args.expectedRevision) !== I.revision) throw new AdcError('REVISION_MISMATCH', `expected-revision ${args.expectedRevision} と、いまの revision ${I.revision} が違うので、何もしなかった`, { revision: I.revision }); }
      const out = await this['c_' + cmd](args, t);
      const res = { schemaVersion: SCHEMA_VERSION, ok: true, command: cmd, requestId: args.requestId || null, revision: out.revision != null ? out.revision : (this.I ? this.I.revision : null), mode: this.mode, savePath: this.save, ...out, timingMs: t };
      if (write && out.changed && args.requestId && out._commit) { /* 結果を確定と一緒に残した */ }
      delete res._commit; delete res.changed; return res;
    } catch (e) { if (this._cache) { this._cache = null; this.stats.discardedOnError++; } return this.fail(cmd, args, e); }
    finally { this.unlock(); }
  }
  fail(cmd, args, e) { const code = e instanceof AdcError || e instanceof HeadlessError ? e.code : 'ERROR'; if (!(e instanceof AdcError || e instanceof HeadlessError)) this.diag(String(e && e.stack || e).slice(0, 2000));
    return { schemaVersion: SCHEMA_VERSION, ok: false, command: cmd, requestId: args.requestId || null, revision: this.I ? this.I.revision : null, savePath: this.save, error: { code, message: String(e && e.message || e), ...(e && e.extra ? { detail: e.extra } : {}) } }; }
  /* 更新系の確定（結果を request-id と一緒に残す） */
  /* O52〜：確定の前に、詳細ログ（配球）の書きこみが終わるのを待つ。書き終わると一覧の印（ai1035Arc の st）が「保存中」から「済み」に変わるので、
     待たないと、セーブの中身が書きこみの速さで変わり、常駐の形ではメモリとセーブが合わなくなる（印は一覧の画面だけが使う。試合には関係しない） */
  async _settle(H) { let Q = null; try { Q = H.ev('ALOG_Q'); } catch (e) { Q = null; } if (!Array.isArray(Q)) return; for (let i = 0; i < 3; i++) { try { await Promise.all([...Q]); } catch (e) { } await new Promise(r => setImmediate(r)); } }
  async finish(H, cmd, args, out, t) { await this._settle(H); const ts = ms(); const result = { schemaVersion: SCHEMA_VERSION, ok: true, command: cmd, requestId: args.requestId || null, mode: this.mode, savePath: this.save, ...out };
    const rev = this.commit(H, args.requestId ? { requestId: args.requestId, argsHash: argsHash(cmd, args), result, command: cmd } : null); t.save += ms() - ts; return { ...out, revision: rev, changed: true }; }
  // ================= 試合采配（O53〜） =================
  /* 自分の試合を、決めた場面ごとに止めて指示する（ゲームの「試合采配」と同じ関数）。試合の途中はセーブを更新しない（試合の前のまま）。
     途中の記録（試合の前の状態・通知の条件・指示の記録）は <セーブ>.live.json に残し、次の game コマンドはそこから同じ場面を作りなおして続ける（常駐の形ではメモリのまま続ける）。
     試合が終わったら、試合の結果をふくめてセーブを確定する（ほかの更新のコマンドと同じ：原子的な書きこみ・revision・request-id） */
  livePath() { return this.save + '.live.json'; }
  liveRead() { try { return JSON.parse(fs.readFileSync(this.livePath(), 'utf8')); } catch (e) { return null; } }
  liveCmd(H, a) {
    const id = q => this.findPlayer(H, String(q)).id, pairs = (s, what) => String(s).split(',').map(x => x.trim()).filter(Boolean).map(x => { const [k, q] = x.split(':'); if (q == null) throw new AdcError('BAD_ARGS', `${what} は 番号:選手 の形（例 ${what === '--pr' ? '1:代走の選手（1＝一塁）' : '3:守る選手（3＝3番）'}）`); return [num(k) - 1, id(q)]; });
    const c = {};
    if (a.pit != null) c.pit = id(a.pit); if (a.ph != null) c.ph = id(a.ph); if (a.pr != null) c.pr = pairs(a.pr, '--pr'); if (a.def != null) c.def = pairs(a.def, '--def');
    for (const k of ['ibb', 'pitchout', 'hr']) if (a[k] !== undefined) c[k] = a[k] === true || a[k] === 'true' || a[k] === 'on';
    for (const k of ['shift', 'plan', 'steal', 'bunt', 'swing', 'aim']) if (a[k] !== undefined) c[k] = a[k] === 'none' || a[k] === 'null' ? null : String(a[k]);
    if (a.auto != null) c.auto = String(a.auto); if (a.notify != null) c.notify = String(a.notify).split(',');
    return c;
  }
  async c_game(a, t) {
    const LP = this.livePath(), X = this.liveRead(), I = this.integrity(false); let ts;
    if (a.abort) { if (!X) throw new AdcError('NO_LIVE', '試合采配の途中ではありません'); fs.rmSync(LP, { force: true }); this._liveMem = null; return { live: { aborted: true }, note: '試合をやめた。セーブは試合の前のまま（その日の試合はまだ行っていない）' }; }
    if (a.status) return { live: X ? { active: true, decision: X.lastDecision, decisions: X.live.journal.length, startedAtRevision: X.revision } : { active: false } };
    if (a.start) {
      if (X) throw new AdcError('LIVE_ACTIVE', '試合采配の途中です（game で続ける・game --abort でやめる）');
      ts = ms(); const H = this.open(this.save); t.load += ms() - ts; this._cache = null; /* この先はメモリのエンジンが試合の途中になるので、ふつうのコマンドには使わない */
      const plan = {}; if (a.lim !== undefined) plan.lim = num(a.lim); if (a.off !== undefined) plan.off = a.off === 'none' || a.off === 'null' ? null : String(a.off); if (a.win !== undefined) plan.win = String(a.win).split(',').map(q => this.findPlayer(H, q.trim()).id);
      ts = ms(); const r = await H.liveStart({ notify: a.notify ? String(a.notify).split(',') : undefined, suggest: !!a.suggest, plan: Object.keys(plan).length ? plan : null, rng: a.rng }); t.simulate += ms() - ts;
      return this.liveAfter(H, r, a, t, I);
    }
    if (!X) throw new AdcError('NO_LIVE', '試合采配の途中ではありません（game --start で始める）');
    if (X.revision !== I.revision || X.saveSha !== I.sha256) throw new AdcError('LIVE_STALE', '試合を始めたあとでセーブが変わっています。game --abort でやめてください');
    /* 修正13：イニング単位。--innings：通ったイニングの頭の一覧。--restore-inning N [--half top|bottom] [--rng]：そのイニングの頭から（試合の前の状態から作りなおす） */
    if (a.innings) return { live: { active: true, innings: X.live.innings || [], decision: X.lastDecision }, readOnly: true };
    if (a.restoreInning != null) { const half = ['bottom', 'b', '裏'].includes(String(a.half || '')) ? 'bottom' : 'top', inn = num(a.restoreInning), ck = (X.live.innings || []).find(x => x.inning === inn && x.half === half);
      if (!ck) throw new AdcError('NO_INNING', `${inn}回${half === 'bottom' ? '裏' : '表'}の頭はまだ通っていません（game --innings で一覧）`);
      const X2 = { ...X.live, journal: X.live.journal.filter(x => x[0] < ck.pa), stopAt: ck.pa, stamp: null, innings: (X.live.innings || []).filter(x => x.pa <= ck.pa) };
      ts = ms(); const H = this.fresh(this.metaOf(this.save).seed); const r0 = await H.liveResume(X2, { rng: a.rng }); t.load += ms() - ts; this._liveMem = null;
      const out = await this.liveAfter(H, r0, a, t, I); if (out && out.live) { out.live.restoredInning = { inning: inn, half }; out.live.rng = r0.rng || null; } return out; }
    if (a.requestId && X.lastRequestId === a.requestId) return { live: { done: false, decision: X.lastDecision }, replayed: true, note: '同じ request-id の再送なので、前の結果を返した（指示は二重に入れない）' };
    const lsha = sha(fs.readFileSync(LP)); let H = this._liveMem && this._liveMem.sha === lsha ? this._liveMem.H : null, resumed = false, rngInfo = null;
    if (!H) { ts = ms(); H = this.fresh(this.metaOf(this.save).seed); const r0 = await H.liveResume(X.live, { rng: a.rng }); t.load += ms() - ts; resumed = true; rngInfo = r0.rng || null; if (!r0.decision || (X.lastDecision && ((r0.rng && r0.rng.stampBeforeReseed) || r0.decision.stamp) !== X.lastDecision.stamp)) throw new AdcError('RESUME_MISMATCH', '試合の途中の記録から同じ場面を作りなおせませんでした'); }
    const cmd = a.continue ? {} : this.liveCmd(H, a);
    ts = ms(); const r = await H.liveCommand(cmd); t.simulate += ms() - ts;
    const out = await this.liveAfter(H, r, a, t, I); if (out && out.live) { out.live.resumedFromFile = resumed; if (rngInfo) out.live.rng = rngInfo; } return out;
  }
  async liveAfter(H, r, a, t, I) {
    const LP = this.livePath();
    if (r.done) { fs.rmSync(LP, { force: true }); this._liveMem = null; const st = this.statusOf(H); return this.finish(H, 'game', a, { live: { done: true, game: r.game, decisions: r.decisions, journal: r.journal }, phase: st.phase, status: st }, t); }
    const X = { v: 1, revision: I.revision, saveSha: I.sha256, live: H.liveExport(), lastDecision: r.decision, lastRequestId: a.requestId || null };
    const txt = JSON.stringify(X); writeAtomic(LP, txt); this._liveMem = this.resident ? { H, sha: sha(txt) } : null;
    return { live: { done: false, decision: r.decision, decisions: X.live.journal.length } };
  }
  // ================= コマンド =================
  c_help() { return { help: HELP }; }
  c_schema() { return { schema: JSON.parse(fs.readFileSync(path.join(__dirname, 'schemas', 'ai-direct-1.0.schema.json'), 'utf8')) }; }
  /* init：新しいペナント。既存のセーブは --force がなければ上書きしない */
  async c_init(a, t) {
    if (this.exists() && !a.force) throw new AdcError('EXISTS', `セーブがすでにあります：${this.save}（上書きするときは --force。前のセーブは .bak に残す）`);
    if (!a.team) throw new AdcError('BAD_ARGS', '--team（球団の記号：G・T・D・YB・C・S・H・L・F・M・Bu・BW）がいります');
    if (this.exists()) { const M = this.manifest(), bak = `${this.save}.bak-${num(M && M.revision)}`; fs.copyFileSync(this.save, bak); this.diag(`前のセーブを ${bak} に残した`); for (const f of [this.P.manifest, this.P.prev]) fs.rmSync(f, { force: true }); fs.rmSync(this.P.results, { recursive: true, force: true }); }
    let ts = ms(); const H = this.fresh(a.seed); t.load += ms() - ts;
    const cfg = { team: a.team, year: a.year != null ? num(a.year) : undefined, leagueYear: a.leagueYear != null ? num(a.leagueYear) : undefined, luckyZone: a.luckyZone === undefined ? undefined : a.luckyZone === 'auto' ? 'auto' : (a.luckyZone === true || a.luckyZone === 'on' || a.luckyZone === 'true'), games: a.games != null ? (a.games === 'auto' ? 'auto' : num(a.games)) : undefined, doubleHeader: a.doubleHeader, ceDH: a.ceDh, extraInnings: a.extraInnings != null ? a.extraInnings : undefined };
    ts = ms(); const r = H.newSeason(cfg); t.simulate += ms() - ts;
    if (a.lineup) { const L = String(a.lineup).split(',').map(s => s.trim()).filter(Boolean); H.setLineup(H._myTeam(H._N()), L, {}); }
    const st = this.statusOf(H); return this.finish(H, 'init', a, { phase: st.phase, status: st, warnings: r.warnings || [] }, t);
  }
  statusOf(H) { const N = H._need(), S = N.S, my = H._myTeam(N), sum = H._summary(N), meta = H.meta || {}, cfg = meta.config || {};
    const lz = (() => { try { return H.ev(`(()=>{ try { return typeof hrvLuckyOn === 'function' ? hrvLuckyOn(CUR_N) : null; } catch (e) { return null; } })()`); } catch (e) { return null; } })();
    return { date: sum.date, year: sum.year, team: my, teamName: (() => { try { return H.ev(`TEAM[${JSON.stringify(my)}].name`); } catch (e) { return null; } })(), phase: sum.phase, gamesPlayed: sum.gamesPlayed, seasonGames: sum.seasonGames, gamesRemaining: S ? Math.max(0, num(S.N) - sum.gamesPlayed) : null, record: sum.record,
      settings: { luckyZone: cfg.luckyZone != null ? cfg.luckyZone : lz, games: S ? num(S.N) : cfg.games || null, teamYear: cfg.year || null, leagueYear: cfg.leagueYear || null, doubleHeader: cfg.doubleHeader != null ? cfg.doubleHeader : null, extraInnings: (() => { try { return H.ev('xInnVal')(N); } catch (e) { return 12; } })(), fixedLineup: !!(N.mgr && N.mgr.hlLU), seed: meta.seed },
      engine: { version: ENGINE_VERSION, sha256: H.engineMeta && H.engineMeta.sha256 }, rngStateHash: sha(JSON.stringify(H._rngState())).slice(0, 16), awardsDone: !!(S && S.awardsDone) }; }
  async c_status(a, t) { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; const st = this.statusOf(H); return { phase: st.phase, status: st, recovered: !!(this.I && this.I.recovered) }; }
  async c_resume(a, t) { return this.c_status(a, t); }
  /* advance：試合数・月末・日付・シーズン終了まで。停止条件つき。1日（日程の3日ぶん・自分の試合2〜3試合）ずつ進む */
  async c_advance(a, t) {
    const until = a.until || (a.games == null && !a.date ? null : null), stopOn = this.parseStops(a.stopOn);
    if (a.games == null && !a.until && !a.date && a.days == null) throw new AdcError('BAD_ARGS', '--games N・--days N・--until month-end|season-end|YYYY-MM-DD のどれかがいります');
    if (a.until && !['month-end', 'season-end'].includes(a.until) && !/^(\d{4}-)?\d{2}-\d{2}$/.test(String(a.until))) throw new AdcError('BAD_ARGS', `--until ${a.until} は使えません（month-end・season-end・YYYY-MM-DD・MM-DD）`);
    let ts = ms(); let H = this.open(this.save); t.load += ms() - ts;
    const N0 = H._need(), my = H._myTeam(N0), start = this.snapshot(H), stopMode = a.stop === 'atMost' ? 'atMost' : 'atLeast';
    if (start.phase !== 'regularSeason' && start.phase !== 'preseason') throw new AdcError('NOT_REGULAR_SEASON', `いまは ${start.phase} です。レギュラーシーズンでないので進めません（ポストシーズンと表彰は awards）`);
    const target = a.games != null ? start.games + Math.max(0, Math.floor(num(a.games))) : null, m0 = (H._dateOfDay(H.G.state.day) || '').slice(0, 7); /* 次に遊ぶ日の月 */
    let dateT = a.date || (a.until && /^\d{4}-\d{2}-\d{2}$|^\d{2}-\d{2}$/.test(a.until) ? a.until : null); if (dateT && dateT.length === 5) dateT = `${m0.slice(0, 4)}-${dateT}`;
    const maxDays = Math.max(1, Math.min(400, num(a.maxDays, 400)));
    let days = 0, reason = null, firstDate = null, lastDate = null;
    const check = () => { const N = H._N(), S = N.S, y = H._y(N), ph = H._phase(N);
      if (y !== start.year || (ph !== 'regularSeason' && ph !== 'preseason')) return 'season-end';
      if (S && num(S.done) >= num(S.N)) return 'season-end';
      if (a.days != null && days >= Math.max(0, Math.floor(num(a.days)))) return 'days';
      if (target != null) { const g = H._myGames(N); if (g >= target) return 'games'; if (a.unit !== 'game' && stopMode === 'atMost' && g + H.ev('hlDayGames')(N, H.G).length > target) return 'games'; }
      if (a.until === 'month-end') { const d = H._dateOfDay(H.G.state.day); if (!d || d.slice(0, 7) !== m0) return 'month-end'; }
      if (dateT) { const d = H._dateOfDay(H.G.state.day); if (!d || d > dateT) return 'date'; }
      if (days > 0) { const sr = this.stopHit(H, stopOn, start); if (sr) return sr; }
      return null; };
    const unitGame = a.unit === 'game'; if (unitGame && a.days != null) throw new AdcError('BAD_ARGS', '--unit game は --games・--until といっしょに使う（--days とは使えない）'); if (a.unit != null && !['game', 'day'].includes(String(a.unit))) throw new AdcError('BAD_ARGS', '--unit は game か day');
    let roundSteps = 0;
    while (days < maxDays) { reason = check(); if (reason) break; const dNow = H._dateOfDay(H.G.state.day); ts = ms(); if (unitGame) { if (H._stepGame() === 'round') roundSteps++; } else H._day(); t.simulate += ms() - ts; days++; this.keepLineups(H); if (!firstDate) firstDate = dNow; lastDate = (unitGame ? H._dateOfDay(H.G.state.day) : H._dateOfDay(H.G.state.day - 1)) || dNow;
      if (this.mode === 'canonical') { ts = ms(); fs.mkdirSync(this.P.work, { recursive: true }); const f = path.join(this.P.work, `day${days % 2}.json`); H.meta = { ...(H.meta || {}) }; await this._settle(H); /* P7：詳細ログの書きこみを待ってから書き出す（待たないと一覧の印が「保存中」のまま残り、continuous と違うセーブになった。O52 からの不具合） */ H.exportSave(f); H = null; this.release(); H = this.open(f); t.load += ms() - ts; } }
    if (!reason) reason = 'max-days';
    ts = ms(); const report = a.report === 'none' ? null : this.buildReport(H, start, a.report || 'summary'); t.report += ms() - ts;
    const N = H._N(), gl = H.ev('hlGamesSince')(N, H._y(N) === start.year ? start.games : 0) || [], gd = gl.map(g => this.roundDate(H, g.round)).filter(Boolean), out = { phase: H._phase(N), stopReason: reason, range: { from: gd[0] || firstDate, to: gd.length ? gd[gd.length - 1] : (days ? lastDate : null), days }, gamesPlayed: H._myGames(N) - (H._y(N) === start.year ? start.games : 0), report, warnings: this.advWarnings(a, reason, H, start, target) };
    if (unitGame) { out.unit = 'game'; out.steps = days; out.roundSteps = roundSteps; out.daySteps = days - roundSteps; }
    if (!days) return { ...out, changed: false, note: '進める日がなかった（停止条件にすでに当てはまる）。セーブは変えていない' };
    return this.finish(H, 'advance', a, out, t);
  }
  advWarnings(a, reason, H, start, target) { const w = []; const g = H._myGames(H._N()) - start.games; if (target != null && reason === 'games' && g !== target - start.games) w.push(`ゲームは1日（日程の3日ぶん）ずつ進むので、${target - start.games}試合の予定が${g}試合になった（--stop atMost なら、こえる前で止める）`); if (reason === 'max-days') w.push('進める日数の上限に達した'); return w; }
  parseStops(s) { const L = []; for (const p of String(s || '').split(',').map(x => x.trim()).filter(Boolean)) { const [k, v] = p.split(':'); if (!['losing-streak', 'win-streak', 'injury', 'fatigue', 'debt'].includes(k)) throw new AdcError('BAD_ARGS', `停止条件 ${k} はありません（losing-streak:N・win-streak:N・injury・fatigue（:疲労度。省略すると年齢ごとの基準）・debt:N）`); L.push([k, v == null ? null : num(v)]); } return L; }
  stopHit(H, L, start) { const N = H._N(), S = N.S, my = H._myTeam(N);
    for (const [k, v] of L) {
      if (k === 'losing-streak' && num((S.stk || {})[my]) <= -Math.max(1, num(v, 5))) return `losing-streak（${-num(S.stk[my])}連敗）`;
      if (k === 'win-streak' && num((S.stk || {})[my]) >= Math.max(1, num(v, 5))) return `win-streak（${num(S.stk[my])}連勝）`;
      if (k === 'debt') { const r = H._record(N); if (r.losses - r.wins >= Math.max(1, num(v, 10))) return `debt（借金${r.losses - r.wins}）`; }
      if (k === 'injury') { const nowInj = this.injured(H); const nw = nowInj.filter(x => !start.injured.includes(x.id)); if (nw.length) return `injury（${nw.map(x => x.name).join('・')}）`; }
      if (k === 'fatigue') { const F = this.fatOf(H, this.activeIds(H)), hit = Object.entries(F).filter(([id, f]) => f[0] >= (v == null ? f[1] : num(v))); if (hit.length) return `fatigue（${hit.map(([id, f]) => `${(N.L.players[id] || {}).n || id} ${f[0]}`).join('・')}）`; }
    } return null; }
  /* ゲームの疲労度（0〜100・tmFatIdx）と、年齢ごとの基準（72・66・60）。疲労度は能力を下げない。監督AIが休ませる選手を選ぶときに使う */
  fatOf(H, ids) { try { H.w.__fids = JSON.stringify(ids); return H.ev(`(()=>{ const N = CUR_N, S = N.S, out = {}; for (const id of JSON.parse(window.__fids)) { const p = N.L.players[id]; if (!p || !S) continue; out[id] = [Math.round(tmFatIdx(S, p)), tmFatThr(p)]; } return out; })()`) || {}; } catch (e) { return {}; } }
  activeIds(H) { try { const r = H.getRoster(H._myTeam(H._N())); return [...r.batters, ...r.pitchers].map(x => x.id); } catch (e) { return []; } }
  injured(H) { try { const r = H.getRoster(H._myTeam(H._N())); return [...r.batters, ...r.pitchers, ...r.farm].filter(x => x.injuredDays > 0).map(x => ({ id: x.id, name: x.name, days: x.injuredDays })); } catch (e) { return []; } }
  /* 試合ごとに実際に使った打順（ヘッドレスはメモリの中だけに持つので、読み直す前にセーブの meta に写す。最近の300試合） */
  keepLineups(H) { try { const by = (H.ev('HL_LU') || {}).by || {}, L = { ...((H.meta && H.meta.lineups) || {}) }; for (const [k, v] of Object.entries(by)) if (Array.isArray(v) && v.length) L[k] = v.slice(0, 9); const ks = Object.keys(L); while (ks.length > 300) delete L[ks.shift()]; H.meta = { ...(H.meta || {}), lineups: L }; } catch (e) { } }
  gamesOf(H, n0) { const N = H._N(), y = H._y(N), L = (H.meta && H.meta.lineups) || {}; return (H.ev('hlGamesSince')(N, n0) || []).map(g => g.lineup && g.lineup.length ? g : { ...g, lineup: (L[`${y}:${g.kind || 'R'}:${g.round}`] || null) && L[`${y}:${g.kind || 'R'}:${g.round}`].map(id => ({ id, name: (N.L.players[id] || {}).n || null })) }); }
  snapshot(H) { const N = H._need(), S = N.S, my = H._myTeam(N), ids = this.teamIds(H, my), bs = {}, ps = {}; for (const id of ids) { if (S && S.bs && S.bs[id]) bs[id] = S.bs[id].slice(); if (S && S.ps && S.ps[id]) ps[id] = S.ps[id].slice(); }
    return { year: H._y(N), games: H._myGames(N), date: H._date(), phase: H._phase(N), record: H._record(N), bs, ps, injured: this.injured(H).map(x => x.id), team: my }; }
  teamIds(H, team) { const N = H._N(); return Object.values(N.L.players).filter(p => p && p.team === team).map(p => p.id); }
  /* ---- レポート ---- */
  buildReport(H, start, level) {
    const N = H._need(), S = N.S || {}, my = H._myTeam(N), y = H._y(N), same = y === start.year, g0 = same ? start.games : 0, games = this.gamesOf(H, g0);
    const per = { wins: 0, losses: 0, draws: 0, runs: 0, allowed: 0 }; for (const g of games) { const [a, b] = g.score || [0, 0]; per.runs += num(a); per.allowed += num(b); if (a > b) per.wins++; else if (a < b) per.losses++; else per.draws++; }
    const rec = H._record(N), lg = this.lgMap(H)[my] || 'C', ST = H._standings(N);
    const rounds = new Set(games.map(g => g.round)), hl = ((H.ev('hlHighlights')(N, {}) || {}).items || []).filter(x => rounds.has(x.round)).map(x => ({ ...x, date: this.roundDate(H, x.round) }));
    const pl = this.periodPlayers(H, start, my), sortB = pl.bat.filter(x => x.period.pa >= 10).sort((p, q) => num(q.period.ops) - num(p.period.ops)), sortP = pl.pit.filter(x => x.period.outs >= 15).sort((p, q) => num(p.period.era, 99) - num(q.period.era, 99));
    const rep = { level, team: { id: my, name: (() => { try { return H.ev(`TEAM[${JSON.stringify(my)}].name`); } catch (e) { return null; } })(), wins: rec.wins, losses: rec.losses, draws: rec.draws }, period: { ...per, games: games.length, from: games[0] ? this.roundDate(H, games[0].round) : null, to: games.length ? this.roundDate(H, games[games.length - 1].round) : null },
      standings: ST[lg] || null, highlights: level === 'full' ? hl : hl.slice(-8), warnings: [] };
    rep.players = level === 'full' ? { batters: pl.bat, pitchers: pl.pit } : { topBatters: sortB.slice(0, 3), topPitchers: sortP.slice(0, 3) };
    rep.nextDecisions = this.decisions(H, pl);
    if (level === 'full') { rep.standingsAll = ST; rep.games = games; rep.vsOpponent = this.vsOpp(games); rep.fatigue = this.fatigueList(H); rep.titleRace = this.titles(H); rep.managerHistory = games.map(g => ({ round: g.round, date: this.roundDate(H, g.round), opponent: g.opponent, score: g.score, starter: g.starter, lineup: g.lineup })); }
    if (!games.length) rep.warnings.push('この期間に自分の試合はない');
    return rep;
  }
  roundDate(H, r) { try { const N = H._N(), D = H.ev('rdMD')(N.S, num(r)); return `${num(N.S.y)}-${String(D.m).padStart(2, '0')}-${String(D.d).padStart(2, '0')}`; } catch (e) { return null; } }
  periodPlayers(H, start, my) { const N = H._N(), S = N.S || {}, ids = this.teamIds(H, my), same = H._y(N) === start.year, bat = [], pit = [];
    for (const id of ids) { const p = N.L.players[id]; if (!p) continue; const b = S.bs && S.bs[id], q = S.ps && S.ps[id];
      if (b && p.pos !== 'P') { const d = same ? diffArr(start.bs[id], b) : b; bat.push({ id, name: p.n, pos: p.pos, period: batLine(d), season: batLine(b) }); }
      if (q) { const d = same ? diffArr(start.ps[id], q) : q; pit.push({ id, name: p.n, period: pitLine(d), season: pitLine(q) }); } }
    return { bat: bat.filter(x => x.season.pa > 0).sort((a, b) => b.period.pa - a.period.pa), pit: pit.filter(x => x.season.outs > 0 || x.season.g > 0).sort((a, b) => b.period.outs - a.period.outs) }; }
  decisions(H, pl) { const D = [], N = H._N(), F = this.fatOf(H, this.activeIds(H));
    for (const x of this.injured(H)) D.push({ kind: 'injury', id: x.id, name: x.name, text: `${x.name} がけが（あと${x.days}日）` });
    for (const b of pl.bat) if (b.period.pa >= 15 && b.period.ops != null && b.period.ops < 0.55) D.push({ kind: 'slump', id: b.id, name: b.name, text: `${b.name} が不振（この期間 OPS ${b.period.ops}・${b.period.pa}打席）` });
    for (const p of pl.pit) if (p.period.outs >= 15 && p.period.era != null && p.period.era >= 6) D.push({ kind: 'pitching', id: p.id, name: p.name, text: `${p.name} が打たれている（この期間 防御率 ${p.period.era}）` });
    for (const [id, f] of Object.entries(F)) if (f[0] >= f[1]) D.push({ kind: 'fatigue', id, name: (N.L.players[id] || {}).n || id, value: f[0], threshold: f[1], text: `${(N.L.players[id] || {}).n || id} の疲労度が ${f[0]}（年齢ごとの基準 ${f[1]} をこえている。能力は下がらないが、監督AIが休ませる候補になる）` });
    try { const d = H.ev('hlDecision')(N, H.G); if (d && d.games && d.games.length) D.push({ kind: 'nextGames', text: `次の日は${d.games.length}試合（${d.games.map(g => `${g.opponent}${g.home ? '・本拠地' : ''}`).join('・')}）`, games: d.games.map(g => ({ opponent: g.opponent, home: g.home, date: g.date, probableStarter: g.probableStarter || null, opponentProbable: g.opponentProbable || null })) }); } catch (e) { }
    return D; }
  vsOpp(games) { const o = {}; for (const g of games) { const x = o[g.opponent] || (o[g.opponent] = { wins: 0, losses: 0, draws: 0, runs: 0, allowed: 0 }); const [a, b] = g.score || [0, 0]; x.runs += num(a); x.allowed += num(b); if (a > b) x.wins++; else if (a < b) x.losses++; else x.draws++; } return o; }
  fatigueList(H) { const N = H._N(), F = this.fatOf(H, this.activeIds(H)); return Object.entries(F).map(([id, f]) => ({ id, name: (N.L.players[id] || {}).n || id, fatigue: f[0], threshold: f[1], over: f[0] >= f[1] })).filter(x => x.fatigue > 0).sort((a, b) => b.fatigue - a.fatigue); }
  lgMap(H) { try { return H.ev('Object.fromEntries(TEAMS.map(t => [t.id, TEAM[t.id].lg]))'); } catch (e) { return {}; } }
  titles(H) { const LGM = this.lgMap(H); const N = H._N(), S = N.S || {}, out = {}, tg = t => { const s = (S.st || {})[t] || []; return num(s[0]) + num(s[1]) + num(s[2]); };
    for (const lg of ['C', 'P']) { const ids = Object.keys(S.bs || {}).concat(Object.keys(S.ps || {})).filter((v, i, a) => a.indexOf(v) === i).filter(id => { const p = N.L.players[id]; return p && LGM[p.team] === lg; });
      const B = ids.filter(id => S.bs[id] && N.L.players[id].pos !== 'P').map(id => ({ id, name: N.L.players[id].n, team: N.L.players[id].team, b: batLine(S.bs[id]), q: num(S.bs[id][B_I.PA]) >= tg(N.L.players[id].team) * 3.1 }));
      const P = ids.filter(id => S.ps[id]).map(id => ({ id, name: N.L.players[id].n, team: N.L.players[id].team, p: pitLine(S.ps[id]), q: num(S.ps[id][P_I.OUT]) >= tg(N.L.players[id].team) * 3 }));
      const top = (L, f, lowBetter, k = 5) => L.filter(x => f(x) != null).sort((a, b) => lowBetter ? f(a) - f(b) : f(b) - f(a)).slice(0, k).map(x => ({ id: x.id, name: x.name, team: x.team, value: f(x) }));
      out[lg] = { avg: top(B.filter(x => x.q), x => x.b.avg), hr: top(B, x => x.b.hr), rbi: top(B, x => x.b.rbi), sb: top(B, x => x.b.sb), ops: top(B.filter(x => x.q), x => x.b.ops), w: top(P, x => x.p.w), era: top(P.filter(x => x.q), x => x.p.era, true), sv: top(P, x => x.p.sv), k: top(P, x => x.p.k), note: '打率・OPS・防御率は規定（打席：チームの試合数×3.1、投球回：チームの試合数）に届いた選手だけ' }; }
    return out; }
  /* report：読取専用 */
  async c_report(a, t) {
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; ts = ms();
    const N = H._need(), S = N.S, type = a.type || (a.player ? 'player' : 'summary'), my = H._myTeam(N), rng0 = JSON.stringify(H._rngState()); let report;
    const page = (L) => { const lim = Math.max(1, Math.min(500, num(a.limit, 100))), pg = Math.max(1, num(a.page, 1)); return { items: L.slice((pg - 1) * lim, pg * lim), page: pg, limit: lim, total: L.length, pages: Math.ceil(L.length / lim) }; };
    switch (type) {
      case 'summary': case 'full': { const start = { year: num(S.y), games: 0, bs: {}, ps: {}, injured: [] }; report = this.buildReport(H, start, type === 'full' ? 'full' : 'summary'); report.note = '期間はシーズンのはじめから'; break; }
      case 'standings': report = { standings: H._standings(N) }; break;
      case 'team': report = { team: H.getTeamStats({ team: a.team || my }), record: H._record(N), vsOpponent: this.vsOpp(H.ev('hlGamesSince')(N, 0) || []) }; break;
      case 'players': { const r = H.getPlayerStats({ team: a.team || my, kind: a.kind, minPA: a.minPa, minOuts: a.minOuts, sort: a.sort }); report = { ...page(r.players || []), note: r.note }; break; }
      case 'player': report = this.playerReport(H, a); break;
      case 'catchers': report = H.getCatcherAnalysis({ team: a.team || my, minPitches: a.minPitches }); break;
      case 'pitchers': { const r = H.getPlayerStats({ team: a.team || my, kind: 'pit', minOuts: a.minOuts, sort: a.sort }); report = page(r.players || []); break; }
      case 'lineup': report = H.getLineupAnalysis({ team: a.team || my }); break;
      case 'manager': report = this.managerReport(H); break;
      case 'titles': report = { titleRace: this.titles(H) }; break;
      case 'month': report = this.monthReport(H, a); break;
      case 'homeruns': report = this.hrReport(H, a, page); break;
      case 'awards': report = { official: H.getAwards({ year: a.year ? num(a.year) : undefined }), sponsorInProgress: S && !S.awardsDone ? H.getSponsorAwards({}) : null }; break;
      case 'fanvotes': report = H.getFanVotes({ year: a.year ? num(a.year) : undefined }); break;
      case 'body': report = a.player ? H.getBody({ id: this.findPlayer(H, a.player).id, days: a.days ? num(a.days) : undefined }) : H.getBody({ team: a.team || my, farm: !!a.farm }); break;
      default: throw new AdcError('BAD_ARGS', `report の種類 ${type} はありません（summary・full・standings・team・players・player・catchers・pitchers・lineup・manager・titles・month・homeruns・awards・fanvotes・body・physics）`);
    }
    t.report += ms() - ts; const rng1 = JSON.stringify(H._rngState()); if (rng0 !== rng1) this.diag('注意：レポートの作成で乱数が進んだ（セーブには残さない）');
    return { phase: H._phase(N), report: { type, ...report }, readOnly: true };
  }
  findPlayer(H, q) { const N = H._N(); if (!q) throw new AdcError('BAD_ARGS', '--player（選手ID か 名前）がいります'); if (N.L.players[q]) return N.L.players[q];
    const L = Object.values(N.L.players).filter(p => p && p.team && N.L.teams[p.team] && (p.n === q || (p.n || '').replace(/\s/g, '').includes(String(q).replace(/\s/g, ''))));
    if (L.length === 1) return L[0]; { const mine = L.filter(p => p.team === H._myTeam(N)); if (mine.length === 1) return mine[0]; } /* 同じ名前が複数いて、自分の球団に1人だけなら、その選手 */
    if (!L.length) throw new AdcError('NO_PLAYER', `選手「${q}」が見つかりません`); throw new AdcError('AMBIGUOUS', `「${q}」に当てはまる選手が${L.length}人います。選手IDで指定してください`, { candidates: L.slice(0, 20).map(p => ({ id: p.id, name: p.n, team: p.team, pos: p.pos })) }); }
  playerReport(H, a) { const N = H._N(), S = N.S, p = this.findPlayer(H, a.player), id = p.id, isP = p.pos === 'P', split = a.split || 'all', X = S.awx || {}, A = S.apa || {};
    const out = { id, name: p.n, team: p.team, pos: p.pos, age: p.age, season: isP ? pitLine((S.ps || {})[id]) : batLine((S.bs || {})[id]) };
    try { const st = H.getPlayerStats({ ids: [id], kind: isP ? 'pit' : 'bat' }); out.metrics = (st.players || []).find(x => x.id === id) || null; } catch (e) { out.metrics = null; }
    if (isP && S.bs && S.bs[id]) out.batting = batLine(S.bs[id]);
    if (split === 'opponent' || split === 'all') { const V = isP ? (S.vp || {})[id] : (S.vt || {})[id]; out.byOpponent = V ? Object.fromEntries(Object.entries(V).map(([t, v]) => [t, isP ? { g: v[0], outs: v[1], er: v[2], w: v[3], l: v[4], k: v[5], gs: v[6], era: v[1] ? r3(v[2] * 27 / v[1]) : null } : { g: v[0], pa: v[1], ab: v[2], h: v[3], hr: v[4], rbi: v[5], bb: v[6], avg: v[2] ? r3(v[3] / v[2]) : null }])) : null; if (!V) out.byOpponentReason = '対戦相手ごとの記録がまだない'; }
    if (split === 'month' || split === 'all') { const M = (X.m || {})[id]; out.byMonth = M ? Object.fromEntries(Object.entries(M).map(([m, v]) => [m, isP ? { bf: v[7], outs: v[8], runs: v[9], k: v[10], bbHbp: v[11] } : { pa: v[0], re24: v[1], wpa: v[2], h: v[3], ab: v[4], bbHbp: v[5], k: v[6], avg: v[4] ? r3(v[3] / v[4]) : null }])) : null; if (!M) out.byMonthReason = '月別の記録がない（O43 の版から記録）'; }
    if (split === 'situation' || split === 'all') { const ab = A.b && A.b[id], xb = X.b && X.b[id], xp = X.p && X.p[id], ap = A.p && A.p[id];
      out.situation = isP ? { byPitchType: ap ? ap.pt : null, byPitchCount: ap ? ap.nb : null, timesThroughOrder: ap ? ap.tt : null, control: xp ? { pairs: xp.ct[0], meanError: xp.ct[0] ? r3(xp.ct[1] / xp.ct[0]) : null, hitAgreedZone: xp.ct[0] ? r3(xp.ct[3] / xp.ct[0]) : null, middleMisses: xp.ct[4] } : null, firstPitchStrike: xp && xp.fp[0] ? r3(xp.fp[1] / xp.fp[0]) : null, cleanInnings: xp ? { started: xp.inn[0], oneTwoThree: xp.inn[1] } : null, note: '球種別・球数帯別・巡目別は [打席, 打数, 安打, 塁打, 四球, 死球, 三振, 本塁打, 犠飛]（O38 から）。制球・1球目・イニングは O43 から' }
        : { risp: ab ? { pa: ab.rispPA, h: ab.rispH } : null, chances: ab ? { made: ab.made, killed: ab.killed, endedWithRunners: ab.ends, drove: ab.drove } : null, twoStrikes: xb ? { pa: xb.s2[0], reached: xb.s2[1], re24: xb.s2[2], pitchesAfter: xb.s2[3] } : null, tiedZeroZero: xb ? { pa: xb.z0[0], firstRunPA: xb.z0[1] } : null, clutch: xb ? { hitsLI15: xb.cl[0], wpaLI15: xb.cl[1], goAhead: xb.cl[2], tying: xb.cl[3] } : null, discipline: xb ? { oSwing: xb.dc[0] ? r3(xb.dc[1] / xb.dc[0]) : null, zContact: xb.dc[3] ? r3(xb.dc[4] / xb.dc[3]) : null } : null, note: '得点圏・チャンスは O38 から、2ストライク・0対0・重要な安打・選球は O43 から' };
      if (!out.situation || Object.values(out.situation).every(v => v == null || typeof v === 'string')) out.situationReason = '場面別の記録がない'; }
    if (isP) { out.homerunsAllowed = this.hrList(H, r => r[7] === id); } else out.homeruns = this.hrList(H, r => r[8] === id);
    try { if (p.pos === 'C') out.catcherAnalysis = (H.getCatcherAnalysis({ minPitches: 1 }).catchers || []).find(c => c.id === id) || null; } catch (e) { }
    return out; }
  hrList(H, f) { const N = H._N(), S = N.S; let R = []; try { R = H.ev('hrpRecs')(N, num(S.y)) || []; } catch (e) { return null; } const nm = id => (N.L.players[id] || {}).n || id;
    return R.filter(f).map(r => ({ gameId: r[0], inning: r[2], pitcher: r[7], pitcherName: nm(r[7]), batter: r[8], batterName: nm(r[8]), pitch: r[9], velocity: r[10], distance: Array.isArray(r[22]) ? r[22][0] : null, exitVelocity: Array.isArray(r[22]) ? r[22][1] : null, angle: Array.isArray(r[22]) ? r[22][2] : null, direction: Array.isArray(r[22]) ? r[22][3] : null, park: r[23] && r[23].pk || null, detail: (() => { try { return H.ev('hrvDetail')(r); } catch (e) { return null; } })() })); }
  hrReport(H, a, page) { const N = H._N(); let f = () => true, who = null; if (a.pitcher) { const p = this.findPlayer(H, a.pitcher); who = { pitcher: p.id, name: p.n }; f = r => r[7] === p.id; } else if (a.batter) { const p = this.findPlayer(H, a.batter); who = { batter: p.id, name: p.n }; f = r => r[8] === p.id; } else { const t = a.team || H._myTeam(N); f = r => { const b = N.L.players[r[8]], q = N.L.players[r[7]]; return (b && b.team === t) || (q && q.team === t); }; }
    const L = this.hrList(H, f); if (L == null) return { items: null, reason: '本塁打の記録が読めない' }; return { who, ...page(L), note: '本塁打の記録（O34 から：飛距離・打球速度・角度・方向・球場）。打者・投手の名前は今の所属' }; }
  managerReport(H) { const N = H._N(), S = N.S, my = H._myTeam(N), games = this.gamesOf(H, Math.max(0, H._myGames(N) - 20));
    return { team: my, recentGames: games.map(g => ({ round: g.round, date: this.roundDate(H, g.round), opponent: g.opponent, score: g.score, starter: g.starter, lineup: g.lineup })), rotation: (N.mgr && N.mgr.rot) || null, closer: (N.mgr && N.mgr.cl) || null, setup: (N.mgr && N.mgr.su) || null, fixedLineup: (N.mgr && N.mgr.hlLU) || null, notes: (S.mgrNote || {})[my] || null, log: Array.isArray(N.mgr && N.mgr.log) ? N.mgr.log.slice(-50) : null, note: '試合ごとの打順は、AI DIRECT COMMAND で進めた試合だけ（セーブの meta に最近の300試合を残す）。監督の記録はゲームの記録のまま' }; }
  monthReport(H, a) { const N = H._N(), S = N.S, games = H.ev('hlGamesSince')(N, 0) || [], by = {}; for (const g of games) { const d = this.roundDate(H, g.round), m = d ? d.slice(0, 7) : '?', x = by[m] || (by[m] = { wins: 0, losses: 0, draws: 0, runs: 0, allowed: 0, games: 0 }); const [p, q] = g.score || [0, 0]; x.games++; x.runs += num(p); x.allowed += num(q); if (p > q) x.wins++; else if (p < q) x.losses++; else x.draws++; }
    return { team: H._myTeam(N), byMonth: by }; }
  /* replay：配球の再検証（自分の試合の一球ログ） */
  async c_replay(a, t) { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; const N = H._need();
    if (a.list || !a.game) { const A = (N.ai1035Arc && N.ai1035Arc.g) || []; return { report: { type: 'games', games: A.slice(-Math.max(1, num(a.limit, 30))).map(g => ({ gameId: g.k, year: g.y, round: g.round, date: this.roundDate(H, g.round), state: g.st || null })), note: '一球ログがあるのは自分のチームの試合（O37 から）。--game ID で一球ずつ' }, readOnly: true }; }
    const r = await H.getPitchLog(a.game); if (!r.ok) return { report: { type: 'replay', gameId: a.game, rows: null, reason: (r.error && r.error.message) || 'ログがない' }, readOnly: true };
    let rows = r.rows || []; if (a.pa != null) rows = rows.filter(x => String(x.pa) === String(a.pa)); if (a.pitcher) { const p = this.findPlayer(H, a.pitcher); rows = rows.filter(x => x.pitcher === p.id); } if (a.batter) { const p = this.findPlayer(H, a.batter); rows = rows.filter(x => x.batter === p.id); } if (a.inning != null) rows = rows.filter(x => num(x.inning) === num(a.inning));
    const lim = Math.max(1, Math.min(1000, num(a.limit, 300))), pg = Math.max(1, num(a.page, 1));
    return { report: { type: 'replay', gameId: r.gameId, meta: r.meta || null, total: rows.length, page: pg, limit: lim, rows: rows.slice((pg - 1) * lim, pg * lim), note: 'request＝捕手の要求、proposal＝投手の提案、agreed＝合意した球、actual＝実際に投げた球（[球種, コース, 球速]）。記録にないものは null（推定で埋めない）' }, readOnly: true }; }
  /* highlights：見どころ（期間・重要度） */
  async c_highlights(a, t) { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; const N = H._need();
    const IMP = { walkoff: 3, grandSlam: 3, comebackWin: 2, comebackLoss: 2, winStreak: 2, loseStreak: 2, extra: 1, bigWin: 1, bigLoss: 1, shutoutWin: 1, shutoutLoss: 1 };
    let L = ((H.ev('hlHighlights')(N, { types: a.types ? String(a.types).split(',') : undefined }) || {}).items || []).map(x => ({ ...x, date: this.roundDate(H, x.round), importance: IMP[x.type] || 1 }));
    if (a.from) L = L.filter(x => x.date && x.date >= a.from); if (a.to) L = L.filter(x => x.date && x.date <= a.to); if (a.minImportance != null) L = L.filter(x => x.importance >= num(a.minImportance));
    return { report: { type: 'highlights', total: L.length, items: L.slice(-Math.max(1, num(a.limit, 50))), note: '自分のチームの試合。スコアと試合ID・記録の ID を返す（実況の文はAIが作る）' }, readOnly: true }; }
  /* manage：采配の変更（--dry-run で確かめるだけ） */
  async c_manage(a, t) { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; const N = H._need(), my = H._myTeam(N), done = [], checks = [];
    if (a.promote || a.demote || a.acquire || a.release) throw new AdcError('NOT_SUPPORTED', 'manage では昇格・降格・補強・解雇はしません。一軍と二軍の入れかえは roster --up 選手 --down 選手、トレードは trade、外国人の補強は foreign、戦力外は release・waiver、育成は ikusei のコマンドで行います（打順・守備位置・先発・ローテーション・抑え・セットアッパーは manage）');
    if (a.lineup) { const L = String(a.lineup).split(',').map(s => s.trim()).filter(Boolean).map(s => this.findPlayer(H, s).id); const r = H.setLineup(my, L, { positions: a.positions ? String(a.positions).split(',') : undefined, nodh: a.nodh ? String(a.nodh).split(',').map(s => this.findPlayer(H, s).id) : undefined, allowPitcher: !!a.allowPitcher }); done.push({ lineup: r.lineup, dh: r.dh || null, nodh: r.nodh || null, warnings: r.warnings || [] }); checks.push('打順：9人・重複なし・自分の球団の選手・守備位置（DHあり／なし）をゲームの判定で確かめた'); }
    if (a.autoLineup) { H.setPolicy(my, { lineup: 'auto' }); done.push({ lineup: 'auto' }); }
    if (a.extraInnings != null) { const r = H.ev('xInnSet')(N, a.extraInnings); if (!r.ok) throw new AdcError('BAD_ARGS', r.why); done.push({ extraInnings: r.now, was: r.was }); checks.push('延長戦のイニング数：ゲームの球場・リーグ設定と同じ値（N.cfg.xinn）。次の試合から反映'); }
    const pol = {}; if (a.rotation) pol.rotation = String(a.rotation).split(',').map(s => this.findPlayer(H, s).id); if (a.closer) pol.closer = this.findPlayer(H, a.closer).id; if (a.nextStarter) pol.nextStarter = this.findPlayer(H, a.nextStarter).id;
    if (Object.keys(pol).length) { const r = H.setPolicy(my, pol); done.push({ policy: r }); checks.push('ローテーション・抑え・次の先発：自分の球団の投手か、けがでないかをゲームの判定で確かめた'); }
    if (!done.length) throw new AdcError('BAD_ARGS', '変える内容がありません（--lineup・--positions・--nodh・--auto-lineup・--rotation・--closer・--next-starter・--extra-innings）');
    const out = { phase: H._phase(N), applied: done, checks, foreignLimit: 'ゲームの起用で判定（外国人の一軍の人数は試合ごとにゲームが守る）', dryRun: !!a.dryRun };
    if (a.dryRun) return { ...out, changed: false, note: '確かめるだけ（--dry-run）。セーブは変えていない' };
    return this.finish(H, 'manage', a, out, t); }
  /* awards：ポストシーズン（--include-postseason）と年間表彰。表彰は1回だけ確定する */
  async c_awards(a, t) { let ts = ms(); let H = this.open(this.save); t.load += ms() - ts; let N = H._need(), S = N.S, y0 = num(S.y);
    if (num(S.done) < num(S.N)) throw new AdcError('SEASON_NOT_FINISHED', 'レギュラーシーズンが終わっていません（advance --until season-end を先に）');
    if (S.awardsDone) { const aw = H.getAwards({ year: y0 }); return { phase: H._phase(N), alreadyDone: true, awards: aw, changed: false, note: 'この年の表彰はすでに確定している（もう一度は選ばない）' }; }
    if (!a.includePostseason) throw new AdcError('POSTSEASON_REQUIRED', '表彰の前にポストシーズンを進める必要があります。--include-postseason をつけて実行してください');
    const off0 = (() => { try { return this.offState(H).pending.filter(x => x.required); } catch (e) { return []; } })(); /* オフの判断待ち（ドラフトのボード・海外挑戦の承認など）は、awards では止まらない */
    let days = 0; while (days < 200) { const N2 = H._N(); if (num(N2.S.y) !== y0 || N2.S.awardsDone) break; ts = ms(); H._day(); t.simulate += ms() - ts; days++; this.keepLineups(H);
      if (this.mode === 'canonical') { ts = ms(); fs.mkdirSync(this.P.work, { recursive: true }); const f = path.join(this.P.work, `day${days % 2}.json`); await this._settle(H); /* P7：上の advance と同じ */ H.exportSave(f); H = null; this.release(); H = this.open(f); t.load += ms() - ts; } }
    N = H._N(); ts = ms(); const aw = H.getAwards({ year: y0 }); t.report += ms() - ts;
    const st1 = (() => { try { return this.offState(H); } catch (e) { return null; } })(), keys1 = new Set(st1 ? st1.pending.map(x => x.key) : []), k0 = new Set(off0.map(x => x.key)), newDec = st1 ? st1.pending.filter(x => !k0.has(x.key)).map(x => ({ key: x.key, kind: x.kind, title: x.title, required: x.required, deadline: x.deadline, ifNoAction: x.ifNoAction })) : [], gone = off0.filter(x => !keys1.has(x.key)).map(x => ({ key: x.key, title: x.title, whatHappened: x.ifNoAction }));
    return this.finish(H, 'awards', a, { phase: H._phase(N), daysAdvanced: days, awards: aw, newDecisions: newDec, resolvedWithoutAction: gone, warnings: gone.length ? [`ポストシーズンの間に期限が来たオフの判断が${gone.length}件あり、ゲームの決まった処理になった（resolvedWithoutAction）。自分で決めるときは、awards の前に offseason advance（判断待ちで止まる）を使う`] : [], note: 'ポストシーズンを進め、年間表彰を確定した（レギュラーシーズンの成績は変えない）。オフの判断待ちでは止まらない（止めるときは offseason advance）' }, t); }
  /* export / verify */
  async c_export(a, t) { if (!a.out) throw new AdcError('BAD_ARGS', '--out PATH がいります'); let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; ts = ms(); const r = a.browser ? H.exportBrowserSave(path.resolve(a.out)) : H.exportSave(path.resolve(a.out)); t.save += ms() - ts; return { exported: r, format: a.browser ? 'browser（ゲームの状態だけ）' : 'headless（乱数・時計・revision つき）', readOnly: true }; }
  async c_verify(a, t) { const I = this.integrity(false), M = this.manifest(), out = { integrity: { ok: I.ok, revision: I.revision, sha256: I.sha256, manifestSha256: M ? M.sha256 : null, recovered: !!I.recovered, legacy: !!I.legacy, reason: I.reason || null } };
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; const raw = this.metaOf(this.save);
    out.engine = { saveEngine: raw.engine ? raw.engine.sha256 : null, currentEngine: H.engineMeta && H.engineMeta.sha256, same: !!(raw.engine && H.engineMeta && raw.engine.sha256 === H.engineMeta.sha256) };
    out.rng = { present: raw.rng != null, seed: raw.seed, stateHash: raw.rng != null ? sha(JSON.stringify(raw.rng)).slice(0, 16) : null, restored: raw.rng != null ? JSON.stringify(H._rngState()) === JSON.stringify(raw.rng) : null };
    out.revisionInSave = raw.revision != null ? raw.revision : null; out.revisionMatches = raw.revision == null ? null : raw.revision === I.revision;
    out.lock = fs.existsSync(this.P.lock); out.requests = M && M.requests ? Object.keys(M.requests).length : 0; out.ok = I.ok && out.rng.present && out.rng.restored !== false && out.revisionMatches !== false;
    return { phase: H._phase(H._N()), verify: out, readOnly: true }; }
}
const HELP = {
  usage: 'node ai-manager.mjs <コマンド> [--オプション 値] ...（結果は標準出力に JSON。診断は標準エラー）',
  common: { '--save PATH': 'セーブ（既定 saves/current.json）', '--request-id ID': '更新系：同じ ID・同じ引数の再送は確定済みの結果を返す', '--expected-revision N': '更新系：いまの revision が N でなければ何もしない', '--mode canonical|continuous': '進め方（既定 canonical：1日ごとに読み直す＝分けても一括でも同じ結果）', '--pretty': 'JSON を読みやすく', '--help': 'このヘルプ' },
  commands: {
    game: '--start [--notify need-pitcher,tired:100,late-close,pitcher-spot,risp,runs:3,inning,every,start] [--lim 100] [--off small|kyoda|kidou] [--win 投手,投手,投手] [--suggest]（自分の次の試合を始めて、最初の判断の場面で止まる）｜指示：--pit 投手（継投）--ph 選手（代打）--pr 1:選手（代走。1＝一塁）--def 3:選手（守備交代。3＝3番）--ibb --shift normal|pull|in|bunt --plan low|zone|waste|brk --pitchout --bunt sac|safety|squeeze --steal go|dbl|no --swing power|contact --hr --aim 球種 --auto bat|pit|both --notify ... ｜--innings（修正13：通ったイニングの頭の一覧）｜--restore-inning N [--half top|bottom]（そのイニングの頭から。試合の前の状態から作りなおす。そのあとの指示は捨てる。--rng も使える）｜--rng same|fresh|数（修正12：途中の記録から作りなおしたあとの試合の乱数。既定 fresh＝新しい種。same＝もとと同じ。--start に付けると最初の打席から入れかえ）｜--continue（指示なしで次の場面へ）｜--status｜--abort（やめる。セーブは試合の前のまま）',
    init: '--team T [--year 1995] [--league-year 2004] [--lucky-zone on|off|auto] [--games 130] [--extra-innings 12〜18（延長戦のイニング数。既定12）] [--lineup id,...] [--seed N] [--force]：新しいペナント（既存のセーブは --force がなければ上書きしない）',
    status: '（resume も同じ）いまの日付・段階・残り試合・設定・revision・エンジン',
    advance: '--games N [--stop atLeast|atMost] [--unit game（自分の試合をちょうど N 試合。1日の途中でも止まる）] | --days N（ゲームの日数） | --until month-end|season-end|YYYY-MM-DD｜[--stop-on losing-streak:5,win-streak:5,injury,fatigue[:疲労度],debt:10] [--report none|summary|full]',
    'advance-month': 'advance --until month-end の別名',
    report: '--type summary|full|standings|team|players|player|catchers|pitchers|lineup|manager|titles|month|homeruns|awards|fanvotes|body [--player 名前かID] [--split opponent|month|situation|all] [--pitcher|--batter 名前] [--page N --limit N]',
    replay: '--game ID [--pa N] [--pitcher 名前] [--batter 名前] [--inning N]｜--list（一球ログのある試合の一覧）',
    manage: '--lineup 名前かID,...（9人） [--positions C,1B,...] [--nodh ...] | --auto-lineup | --rotation ... | --closer 名前 | --next-starter 名前 | --extra-innings 12〜18（延長戦のイニング数・リーグの設定）｜[--dry-run]',
    highlights: '[--from YYYY-MM-DD] [--to YYYY-MM-DD] [--types walkoff,grandSlam,...] [--min-importance 1-3] [--limit N]',
    awards: '--include-postseason：ポストシーズンを進めて、年間表彰を1回だけ確定する',
    export: '--out PATH [--browser]', verify: 'セーブとマニフェスト・エンジン・乱数・revision を確かめる', schema: 'JSON スキーマ'
  }
};
/* 区切り2：オフシーズンの操作（offseason・draft・fa・compensation・contract・posting・active-draft） */
require('./ai-offseason.js')(AiDirect, { AdcError, HELP });
/* 区切り3：選手の移動（roster・trade・foreign・release・waiver・freeagent・ikusei・retire・plan） */
require('./ai-roster.js')(AiDirect, { AdcError, HELP });
/* 区切り4：チームの設定（bullpen・bench・leaders・staff） */
require('./ai-team.js')(AiDirect, { AdcError, HELP });
/* 区切り5：育成（dev・camp・levels） */
require('./ai-dev.js')(AiDirect, { AdcError, HELP });
/* 区切り6：分析（recent・splits・pitches） */
require('./ai-analytics.js')(AiDirect, { AdcError, HELP });
/* 物理 P7（B1）：物理エンジン（試験版）の設定と参照（physics・report --type physics） */
require('./ai-physics.js')(AiDirect, { AdcError, HELP });
/* 納品129：試行（条件を満たすまで写しから試して確定する） */
require('./ai-trial.js')(AiDirect, { AdcError, HELP });
/* 納品130：複数条件同時達成AI（campaign-plan・campaign-start・campaign-step・campaign-resume・campaign-status・campaign-pause・campaign-verify・campaign-report・campaign-cancel） */
require('./ai-campaign.js')(AiDirect, { AdcError, HELP });
module.exports = { AiDirect, AdcError, SCHEMA_VERSION, TOOL_VERSION, HELP, argsHash };
