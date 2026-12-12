'use strict';
// =============================================================================================
//  DOT-NPB AI専用ヘッドレスモード：操作API（第一弾）
//  ・別の簡易シミュレーターは作らない。ゲームと同じエンジン（engine.js＝単一HTMLから取り出した NPB_factory）を、画面なしの土台で動かす
//  ・画面・音・アニメーションは動かさない。試合の判定・乱数の順番・監督AI・配球AI・疲労・球場・記録・表彰はゲームのまま
//  ・すべての命令は { ok, ... } の形で返す。エラーのときは状態を変えずに { ok:false, error } を返す
// =============================================================================================
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { makeWindow, installGlobals, activate } = require('./headless-env');
const ENGINE_VERSION = '1.0.0', STATE_VERSION = 1;
const LG_C = ['G', 'T', 'D', 'YB', 'C', 'S'], LG_P = ['H', 'L', 'F', 'M', 'Bu', 'BW'];
const num = (v, d = 0) => (v !== null && v !== '' && Number.isFinite(Number(v))) ? Number(v) : d;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const WRITE_CMDS = new Set(['advanceExactGames', 'newSeason', 'setLineup', 'setPolicy', 'advanceGames', 'advanceMonth', 'advanceTo', 'finishSeason', 'advanceUntilDecision', 'applyDecision', 'finishPostseason', 'runAwards', 'offseasonAction', 'rosterAction', 'teamAction', 'devAction', 'scenarioSetup', 'scenarioRevenge', 'setPhysicsMode', 'setCi4Mode', 'trial', 'trialCommit', 'trialUntil', 'campaignStart', 'campaignStep', 'campaignResume', 'campaignCancel']);
/* 納品129：試行・再試行・確定の命令（headless-trial.js）。自分で写しを持つので、run() は命令ごとの写しを取らない。trial（一回で始めて・条件まで試して・確定か中止まで）・trialCommit・trialUntil（commit:true）は状態を変えるので WRITE_CMDS にも入れる（コマンドラインがセーブする。確定しないで終わった試行は、コマンドラインが試行の前にもどす） */
const TRIAL_CMDS = new Set(['trial', 'trialBegin', 'trialRun', 'trialRetry', 'trialUntil', 'trialCommit', 'trialEnd', 'trialStatus']);
/* 納品130：複数条件同時達成AI（headless-campaign.js）。キャンペーンは自分で写し（試行）と区切り（チェックポイント）を持つので、run() は命令ごとの写しを取らない。状態を変える命令（始める・続ける・再開・取り消し）は WRITE_CMDS にも入れる（コマンドラインがセーブする） */
const CAMP_CMDS = new Set(['campaignPlan', 'campaignStart', 'campaignStatus', 'campaignStep', 'campaignPause', 'campaignResume', 'campaignVerify', 'campaignReport', 'campaignCancel']);
const ERR_KEEP = 1000, REQ_KEEP = 10000; /* 納品129：errors・requests を持つ上限（長く動かすときに増えつづけないように。errors は新しい方を残し、捨てた数を errorsDropped に数える） */
class HeadlessError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
class DotHeadless {
  constructor(opt = {}) {
    this.opt = { seed: opt.seed == null ? 1 : opt.seed, det: opt.det !== false, enginePath: opt.enginePath || path.join(__dirname, 'engine.js'), logDir: opt.logDir || null, quiet: opt.quiet !== false, logs: opt.logs !== false };
    const t0 = process.hrtime.bigint();
    this.w = makeWindow({ seed: this.opt.seed });
    this.saved = installGlobals(this.w, { det: this.opt.det });
    this.errors = [];
    const ce = console.error, cw = console.warn; if (this.opt.quiet) { console.error = (...a) => { this.errors.push(a.map(String).join(' ').slice(0, 400)); }; console.warn = () => { }; }
    try {
      const mod = require(this.opt.enginePath); const eng = mod(this.w); this.engineMeta = eng.meta;
      this.HOOKS = []; this.G = this._makeGame(); this.w.__game = this.G; const E = this._makeE();
      this.API = eng.NPB_factory(E); this.API.install(); this.ev = this.w.__tmEval; /* 修正版 S3：命令のエラーとみなす印は、エンジンの一覧（DAYTX_TAG：毎日の処理ののみこまれたエラーすべて）にそろえる。無い古いエンジンは前の3つ */ try { const re = this.ev('typeof DAYTX_TAG === "undefined" ? null : DAYTX_TAG'); this._fre = re && typeof re.test === 'function' ? re : null; } catch (e) { this._fre = null; } if (!this._fre) this._fre = /^\[(npb\] day|mgr\] one|live\] round)/;
      if (typeof this.ev !== 'function') throw new HeadlessError('ENGINE', 'エンジンの内部を読めません（__tmEval がない）');
      this._fileLog();
    } finally { if (this.opt.quiet) { this._ce = ce; this._cw = cw; } }
    this.bootMs = Number((process.hrtime.bigint() - t0) / 1000000n); this.requests = new Map();
  }
  // ---- ゲームの土台（ブラウザ版の Game と同じ動き。画面・音はなし） ----
  _makeGame() {
    const self = this, lsOf = st => { st.flags = st.flags || {}; let ls = st.flags.ls; if (!ls || typeof ls !== 'object') ls = st.flags.ls = { v: 1, stats: { gaku: 40, tai: 60, kan: 40, yu: 45, sei: 40, ken: 82 }, hist: [], ledger: [], high: null }; ls.stats = ls.stats || {}; ls.hist = ls.hist || []; ls.ledger = ls.ledger || []; return ls; };
    this.lsOf = lsOf;
    class Game {
      constructor() { Object.assign(this, { stack: [], state: null, canvas: self.w.document.createElement('canvas'), input: { tick() { }, pressed: () => false, repeat: () => false, held: () => false, consume() { } }, map: null, busy: 0, fade: 0, pendingTips: [], morningNotes: [], solo: true, auto: null, lastSave: '', sfxOn: false }); }
      get top() { return this.stack[this.stack.length - 1] || null; }
      get weekday() { return ((this.state ? num(this.state.day, 1) : 1) - 1) % 7; }
      push(s) { this.stack.push(s); } pop(s) { const i = s ? this.stack.lastIndexOf(s) : this.stack.length - 1; if (i >= 0) this.stack.splice(i, 1); }
      update() { const t = this.top; if (t && t.update) t.update(this); }
      ui() { for (let i = this.stack.length - 1; i >= 0; i--) { const s = this.stack[i]; if (s && typeof s.pick === 'function' && typeof s.info === 'function') return s; } return null; }
      addMoney(v) { const st = this.state; st.money = Math.round(num(st.money) + num(v)); } spend(v) { const st = this.state; v = num(v); if (num(st.money) < v) return false; st.money = Math.round(num(st.money) - v); return true; }
      addFame(v) { const st = this.state; st.fame = Math.max(0, num(st.fame) + num(v)); } addNeed(k, v) { const L = this.state.life = this.state.life || {}; L[k] = clamp(num(L[k], 50) + num(v), 0, 100); }
      advanceTime(min) { const c = this.state.clock = this.state.clock || { min: 420 }; c.min = Math.min(26 * 60, num(c.min, 420) + num(min)); } clock() { const m = num(this.state.clock && this.state.clock.min, 420); return { total: m, h: Math.floor(m / 60), m: m % 60 }; }
      sleep() { this.soloNextDay(); return Promise.resolve(); } eat() { this.addNeed('hunger', 40); }
      notify() { } message() { } say() { return Promise.resolve(); } ask() { return Promise.resolve(0); } list() { return Promise.resolve(-1); }
      flag(k) { return (this.state.flags || {})[k]; } setFlag(k, v) { (this.state.flags = this.state.flags || {})[k] = v; } goto() { return Promise.resolve(); } run(fn) { return Promise.resolve().then(() => fn(this)); } sfx() { }
      soloNextDay() {
        const st = this.state; if (!st) return;
        if (st.npb && st.npb.mgr && st.npb.mgr.hold) st.npb.mgr.hold = 0;
        const me = st.npb && st.npb.me, prac = me && me.pracDay === st.day ? num(me.pracN) : 0;
        st.day = num(st.day, 1) + 1; st.clock = { min: 420 };
        const L = st.life = st.life || {}, stress = num(L.stress, 20); st.maxStamina = num(st.maxStamina, 100) || 100;
        st.stamina = Math.round(st.maxStamina * clamp(1 - Math.max(0, stress - 70) / 90, 0.55, 1)); L.stress = clamp(stress - (prac === 0 ? 22 : 9), 0, 100); L.hunger = 70;
        const n = (st.day - 1) % 120; if (n % 10 === 0) { const H = lsOf(st).high; if (H && !H.grad) this.addMoney(5000); }
        this.hsTick();
        /* 修正版 S3 版2：ブラウザのホストと同じに、毎日の処理（HOOKS）が投げたエラーを '[host] hook' の印でログにも出す（命令の見はりにかかる。前は errors に入れるだけで、その日の途中の状態のまま命令が ok になった） */
        for (const h of self.HOOKS) { try { const r = h(this); if (r && r.catch) r.catch(e => { self.errors.push('hook ' + e); console.error('[host] hook', e); }); } catch (e) { self.errors.push('hook ' + (e && e.stack || e)); console.error('[host] hook', e); } }
      }
      hsTick() { const st = this.state, H = lsOf(st).high; if (!H || H.grad) return; H.clubN = num(H.clubN) + 1; const fy = 2004 + num(st.yOff) + Math.floor((num(st.day, 1) - 1) / 120); if (fy - num(H.entry, fy) + 1 > 3) H.grad = true; }
      async save() { return true; } saveSoon() { }
    }
    return new Game();
  }
  _makeE() {
    const self = this, lsOf = this.lsOf;
    const E = { Un: () => { }, Tn: f => { self.HOOKS.push(f); }, fl: g => (g && g.state ? lsOf(g.state) : null),
      er: (g, t, k) => { const ls = lsOf(g.state); ls.hist.push({ d: num(g.state.day, 1), a: E.en(g.state), t: String(t), k: k || 'life' }); if (ls.hist.length > 400) ls.hist.shift(); },
      Kj: (g, ls, item) => { const w = Math.floor((num(g.state.day, 1) - 1) / 7) + 1; let o = ls.ledger.find(x => x.w === w); if (!o) { o = { w, items: [] }; ls.ledger.push(o); if (ls.ledger.length > 10) ls.ledger.shift(); } o.items.push(item); },
      wu: (ls, d, m = 1) => { const out = []; for (const k in d) { const v = num(d[k]); if (!v || !(k in ls.stats)) continue; const b = ls.stats[k]; ls.stats[k] = clamp(b + Math.round(v * m), 0, 100); if (ls.stats[k] !== b) out.push(k); } return out; },
      en: st => (st && st.profile ? num(st.profile.age, 18) + Math.floor((num(st.day, 1) - 1) / 120) : 20), I: v => '¥' + Math.round(num(v)).toLocaleString('ja-JP'), Tlt: v => Math.round(num(v)),
      Bf: st => (st && st.profile) || { familyName: '', givenName: '' }, Mc: d => Math.floor((d - 1) / 7) + 1, tt: { sfx: () => { } }, Oa: this.G.constructor };
    return E;
  }
  /* 詳細ログ（配球）は、ブラウザの保存領域の代わりに、試合ごとのファイル（gzip）に残す */
  _fileLog() {
    const self = this, ev = this.ev;
    try {
      ev(`alogPut = async function (k, v) { return window.__hlLogPut(k, v); }`); ev(`alogGetRaw = async function (k) { return window.__hlLogGet(k); }`); ev(`alogDel = async function (k) { return window.__hlLogDel(k); }`);
      const fname = k => path.join(self.logDir || '.', String(k).replace(/[^A-Za-z0-9_.-]/g, '_') + '.json.gz');
      this.w.__hlLogPut = (k, v) => { if (!self.opt.logs) return true; if (self._trial) self._trialLogKeep('L', k); if (!self.logDir) { (self.memLog || (self.memLog = new Map())).set(k, zlib.gzipSync(JSON.stringify(v), { level: 1 })); return true; } /* 納品129：メモリのときも gzip（前はゲームの物をそのまま持ち、1試合約0.76MB の JSON がたまった） */ fs.mkdirSync(self.logDir, { recursive: true }); const tmp = fname(k) + '.tmp'; fs.writeFileSync(tmp, zlib.gzipSync(JSON.stringify(v))); fs.renameSync(tmp, fname(k)); return true; };
      this.w.__hlLogGet = k => { if (!self.logDir) { const b = self.memLog && self.memLog.get(k); return b ? JSON.parse(zlib.gunzipSync(b).toString()) : null; } try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(fname(k))).toString()); } catch (e) { return null; } };
      this.w.__hlLogDel = k => { if (!self.logDir) { if (self.memLog) self.memLog.delete(k); return true; } try { fs.unlinkSync(fname(k)); } catch (e) { } return true; };
    } catch (e) { this.errors.push('filelog ' + e); }
    /* O50〜：全球団の一球・打席・試合の個人成績の記録（分析用）。試合ごとに .logs/pdb/ のファイル（ログを残さない設定のときは記録しない） */
    try {
      const pf = k => path.join(self.logDir, 'pdb', String(k).replace(/[^A-Za-z0-9_.-]/g, '_') + '.json.gz');
      this.w.__hlPdbPut = (k, v) => { if (!self.opt.logs) return false; if (self._trial) self._trialLogKeep('P', k); if (!self.logDir) { (self.memPdb || (self.memPdb = new Map())).set(k, zlib.gzipSync(JSON.stringify(v), { level: 1 })); return true; } /* 納品129：gzip の Buffer */ fs.mkdirSync(path.join(self.logDir, 'pdb'), { recursive: true }); const f = pf(k), tmp = f + '.tmp'; fs.writeFileSync(tmp, zlib.gzipSync(JSON.stringify(v))); fs.renameSync(tmp, f); return true; };
      this.pdbGet = k => { if (!self.logDir) { const b = self.memPdb && self.memPdb.get(k); return b ? JSON.parse(zlib.gunzipSync(b).toString()) : null; } try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(pf(k))).toString()); } catch (e) { return null; } };
      let has = false; try { has = typeof ev('pdbGame') === 'function'; } catch (e) { has = false; }
      if (has) { ev(`pdbPut = function (k, v) { return window.__hlPdbPut(k, v); }`); ev(`HL_PDB = ${self.opt.logs ? 'true' : 'false'}`); }
      this.pdbOn = has && !!self.opt.logs;
    } catch (e) { this.errors.push('pdb ' + e); this.pdbOn = false; }
  }
  get logDir() { return this.opt.logDir; }
  // ---- 状態 ----
  _N() { const st = this.G.state; return st && st.npb ? st.npb : null; }
  _need() { const N = this._N(); if (!N) throw new HeadlessError('NO_GAME', 'ゲームが始まっていません（newSeason か loadSave を先に）'); return N; }
  _myTeam(N) { return (N.mgr && N.mgr.team) || (N.me && N.me.team) || null; }
  _dateOfDay(day) { try { const d = this.ev('dateOf')(this.G, day); return d ? `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.dom).padStart(2, '0')}` : null; } catch (e) { return null; } }
  _date() { return this.G.state ? this._dateOfDay(this.G.state.day) : null; }
  _phase(N) { const S = N.S; if (!S) return 'preseason'; if (num(S.done) < num(S.N) && num(S.done) === 0 && !(S.log || []).length) return 'preseason'; if (num(S.done) < num(S.N)) return 'regularSeason'; if (S.post && !S.champ) return 'postseason'; return 'offseason'; }
  _myGames(N) { return ((N.S && N.S.log) || []).filter(e => e && e.k === 'R').length; }
  _record(N) { const L = ((N.S && N.S.log) || []).filter(e => e && e.k === 'R'); let w = 0, l = 0, d = 0; for (const e of L) { if (e.s[0] > e.s[1]) w++; else if (e.s[0] < e.s[1]) l++; else d++; } return { wins: w, losses: l, draws: d }; }
  _y(N) { return N && N.S ? num(N.S.y) : this._summary(N).year; }
  _rngState() { return this.w.__rng.getState(); }
  resetRng() { this._act(); this.w.__rng.setState(this.w.__rng.initial); if (this.w.__detReset) this.w.__detReset(); return { ok: true }; }
  // ---- 命令 ----
  newSeason(cfg = {}) {
    this._act();
    const team = cfg.team || 'G'; if (![...LG_C, ...LG_P].includes(team)) throw new HeadlessError('BAD_TEAM', `球団 ${team} はありません（${[...LG_C, ...LG_P].join('・')}）`);
    const warnings = [], vers = {}; try { for (const v of this.API.kmVersions()) vers[v.tid] = v.versions.map(x => x.y); } catch (e) { }
    const league = {}; for (const t of [...LG_C, ...LG_P]) { let y = num((cfg.league || {})[t], t === team ? num(cfg.year, num(cfg.leagueYear, 2004)) : num(cfg.leagueYear, 2004)); if (y !== 2004 && vers[t] && !vers[t].includes(y)) { warnings.push(`${t}の${y}年は収録されていないので2004年にした`); y = 2004; } league[t] = y; }
    const st = { v: 1, solo: 1, name: cfg.name || 'AI 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 },
      profile: { familyName: (cfg.name || 'AI 監督').split(' ')[0], givenName: (cfg.name || 'AI 監督').split(' ')[1] || '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: cfg.events === 'on' ? 'on' : 'off', mode: 'mgr', realRoster: cfg.real !== false, mgrTeam: team };
    const sp = {}; for (const [t, y] of Object.entries(league)) if (y !== 2004) sp[t] = y; if (Object.keys(sp).length) st.special = sp;
    if (st.special) { const ys = [...LG_C, ...LG_P].map(t => league[t]); if (ys.every(y => y === ys[0]) && ys[0] !== 2004) { if (ys[0] < 2004) { st.yOff = ys[0] - 2004; st.day = 1; } else st.day = (ys[0] - 2004) * 120 + 1; st.lgYear = ys[0]; } else warnings.push('球団の年がそろっていないので、2004年のペナントになる（再現チームは選んだ年の顔ぶれ）'); }
    this.lsOf(st);
    const G = this.G; G.state = st; G.stack = []; G.morningNotes = [];
    this.API.openNPB(G);
    const N = this._N(); if (!N) throw new HeadlessError('ENGINE', 'ペナントを始められませんでした');
    this._applyCfg(N, cfg, warnings);
    this.meta = { createdBy: 'headless', engineVersion: ENGINE_VERSION, engine: this.engineMeta, config: { team, league, ...cfg }, seed: this.opt.seed };
    this._bpSync(); /* O57e〜：新しいペナントは legacy（物理の記録の包みを外す） */
    return { ok: true, team, league, warnings, ...this._summary(N) };
  }
  _applyCfg(N, cfg, warnings) {
    const C = this.ev('npbCfg')(N);
    if (cfg.luckyZone != null) C.lucky = cfg.luckyZone === true || cfg.luckyZone === 'on' ? 'on' : cfg.luckyZone === false || cfg.luckyZone === 'off' ? 'off' : 'auto';
    /* 修正20のときに直した：ゲームが読む設定の名前は dblh・ceDH（これまでは dbl・ceDh に書いていて、ゲームに効いていなかった） */
    if (cfg.doubleHeader != null) C.dblh = cfg.doubleHeader === true || cfg.doubleHeader === 'on' ? 'on' : 'off';
    if (cfg.ceDH != null) C.ceDH = cfg.ceDH === true || cfg.ceDH === 'on' ? 'on' : cfg.ceDH === false || cfg.ceDH === 'off' ? 'off' : 'auto';
    if (cfg.extraInnings != null) { const r = this.ev('xInnSet')(N, cfg.extraInnings); if (!r.ok) throw new HeadlessError('BAD_ARGS', r.why); } /* 修正20：延長戦のイニング数（12〜18） */
    if (cfg.games != null) {
      /* ゲームの設定画面（年間の試合数）と同じ：値をしまい、開幕前なら今季の日程に反映する（シーズン中なら翌年から） */
      const g = cfg.games === 'auto' ? 'auto' : num(cfg.games), okv = [130, 135, 140, 143, 144, 146];
      if (g !== 'auto' && !okv.includes(g)) throw new HeadlessError('BAD_ARGS', `games は auto か ${okv.join('・')} のどれか（${cfg.games} は使えない）`);
      C.games = g; let now = false; try { if (N.S) now = this.ev('ilApplyNow')(N); } catch (e) { }
      if (N.S && !now) warnings.push(`シーズンが始まっているので、試合数（${g}）は翌年から反映する`);
    }
  }
  loadSave(file) {
    this._act();
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')); const st = raw && raw.state ? raw.state : raw; if (!st || !st.npb) throw new HeadlessError('BAD_SAVE', 'セーブの形が違います（npb がない）');
    const warnings = []; if (raw.meta && raw.meta.engine && this.engineMeta && raw.meta.engine.sha256 !== this.engineMeta.sha256) warnings.push('セーブを作ったエンジンと、いまのエンジンが違う（そのまま続ける）');
    const sameSeed = raw.meta && raw.meta.seed === this.opt.seed;
    const G = this.G; G.state = st; G.stack = []; G.morningNotes = []; this.API.openNPB(G); this.meta = raw.meta || { createdBy: 'browser' };
    /* 乱数と（決まった結果のモードの）時計を、セーブしたときの続きにする（同じ種のときだけ） */
    if (sameSeed && raw.meta.rng != null) this.w.__rng.setState(raw.meta.rng); else if (raw.meta && raw.meta.rng != null) warnings.push(`セーブの乱数の種（${raw.meta.seed}）と、いまの種（${this.opt.seed}）が違うので、乱数は続きにならない`);
    if (sameSeed && raw.meta.clock != null && this.w.__detSet) this.w.__detSet(raw.meta.clock);
    if (raw.meta && raw.meta.requests) for (const id of raw.meta.requests) this.requests.set(id, true);
    { const m = this._bpSync(); if (m && !m.ok) warnings.push(m.err); }
    { try { const C = this.ev('typeof CI4SH_API === "undefined" ? null : CI4SH_API'), N = this._N(); if (C && N) { const m = C.modeOf(N); if (!m.ok) warnings.push(m.err); } } catch (e) { } } /* CI4 本体 第A段：知らない CI4 のモードは警告（進めると1日の前で止まる） */ /* O57e〜：セーブの物理のモードに合わせる（項目がない古いセーブは legacy） */
    return { ok: true, file, warnings, ...this._summary(this._N()) };
  }
  /* O51〜：セーブはゲームを変えない。セーブの前の処理（記憶の写し・重複よけの記録）は書き出すためだけで、書き出したらすぐ元に戻す（afterSave）。
     乱数・時計は書き出しの前の値を残し、もし変わっていたら元に戻して errors に知らせる */
  _saveJson(extra) {
    const rng0 = this._rngState(), clk0 = this.w.__detGet ? this.w.__detGet() : null; let json;
    try { if (this.API.beforeSave) this.API.beforeSave(this.G.state); } catch (e) { }
    try { json = extra(rng0, clk0); } finally { try { if (this.API.afterSave) this.API.afterSave(this.G.state); } catch (e) { } }
    if (this._rngState() !== rng0) { this.w.__rng.setState(rng0); this.errors.push('save: rng changed (restored)'); }
    if (this.w.__detGet && this.w.__detGet() !== clk0) { this.w.__detSet(clk0); this.errors.push('save: clock changed (restored)'); }
    return json;
  }
  exportSave(file) {
    const N = this._need(); let meta;
    const json = this._saveJson((rng0, clk0) => { meta = { ...(this.meta || {}), engineVersion: ENGINE_VERSION, stateVersion: STATE_VERSION, engine: this.engineMeta, seed: this.opt.seed, rng: rng0, clock: clk0, savedAt: new Date().toISOString(), team: this._myTeam(N), year: N.S ? num(N.S.y) : this._summary(N).year, day: this.G.state.day, /* 開幕前（N.S がまだない）でも書ける */ requests: [...this.requests.keys()].slice(-200) }; return JSON.stringify({ format: 'DOT-NPB headless save', meta, state: this.G.state }); });
    const tmp = file + '.tmp'; fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(tmp, json); fs.renameSync(tmp, file);
    return { ok: true, file, bytes: fs.statSync(file).size };
  }
  /* ブラウザ版で読みこめる形（ゲームの状態だけ）でも書き出す */
  exportBrowserSave(file) { this._need(); const json = this._saveJson(() => JSON.stringify(this.G.state)); const tmp = file + '.tmp'; fs.writeFileSync(tmp, json); fs.renameSync(tmp, file); return { ok: true, file }; }
  /* セーブの中身（ファイルに書かない。試験・常駐用） */
  saveText() { this._need(); return this._saveJson((rng0, clk0) => JSON.stringify({ meta: { rng: rng0, clock: clk0 }, state: this.G.state })); }
  getState() { const N = this._need(); return { ok: true, ...this._summary(N), standings: this._standings(N), warnings: [] }; }
  _summary(N) { const S = N.S, st = this.G.state; return { date: this._date(), day: st.day, year: S ? num(S.y) : num(st.lgYear, 2004 + num(st.yOff) + Math.floor((num(st.day, 1) - 1 + 30) / 120)), team: this._myTeam(N), phase: this._phase(N), gamesPlayed: this._myGames(N), seasonGames: num(S && S.N), leagueRoundsDone: num(S && S.done), record: this._record(N), stateVersion: STATE_VERSION, engineVersion: ENGINE_VERSION }; }
  _standings(N) { const S = N.S, out = {}; for (const lg of ['C', 'P']) { try { out[lg] = this.ev('standings')(S, lg).map(r => ({ team: r.id, rank: r.rank, w: (S.st[r.id] || [])[0], l: (S.st[r.id] || [])[1], d: (S.st[r.id] || [])[2], rs: (S.st[r.id] || [])[3], ra: (S.st[r.id] || [])[4], gb: r.gb })); } catch (e) { out[lg] = null; } } return out; }
  // ---- 進める（1日ずつ。ゲームと同じ「次の日へ」） ----
  _act() { activate(this.w); }
  _day() { this._act(); const G = this.G; this._watchFatal(() => G.soloNextDay()); G.morningNotes = []; this._chkFatal(); }
  /* 修正版 S2：1日・1節の処理の中のエラーの見はり。命令（run）の書きこみの間は run が見はる。AI DIRECT のように命令の外から _day を呼ぶときは、ここで同じ見はりを入れる
     （前は見はりがなく、エラーの日は試合をせずに過ぎ、そのままセーブされた）。拾うのは run と同じ文の形のエラーだけ。ログはそのまま出す */
  _watchFatal(fn) { if (this._fatalOn) return fn(); const ce0 = console.error; this._fatalOn = true;
    console.error = (...a) => { const m = a.map(x => x && x.stack ? String(x.message) : String(x)).join(' '); if (!this._fatal && this._fre.test(m)) this._fatal = m.slice(0, 300); return ce0.apply(console, a); };
    try { return fn(); } finally { console.error = ce0; this._fatalOn = false; } }
  /* O52〜：1日の処理・1節の処理がエンジンの中で失敗したとき、エンジンは記録して先へ進む（ゲームの画面ではそのまま続ける）。ヘッドレスの更新の命令では、その日の途中までの状態を残さないように、命令のエラーにして全部を元にもどす */
  _chkFatal() { if (this._fatal) { const m = this._fatal; this._fatal = null; if (/^\[daytx\] stop/.test(m)) throw new HeadlessError('ENGINE_ERROR', `始める前の検査で止めた（日付・練習・試合・成績・乱数は何も進めていない）：${m.replace(/^\[daytx\] stop\s*/, '')}`); throw new HeadlessError('ENGINE_ERROR', `ゲームの処理の途中でエラーになったので、命令の前の状態にもどした：${m}`); } } /* 修正版 S3：始める前の検査で止めたときは、その文にする */
  /* 1試合（1節）だけ進める（区切り7）：その日にまだ2節以上残っているときは、ゲームの「次の試合へ ▶」と同じ処理（kmPlayOne）で1節だけ。
     その日の最後の節は、ゲームの「次の日へ」と同じ処理（1日を進める）。どちらも自分の球団の試合は1つ（雨で中止の節は0） */
  _stepGame() { this._act(); const G = this.G, N = this._need(); let pend = 0; try { pend = num(this.ev('kmPending')(G, N)); } catch (e) { pend = 0; }
    /* 修正33：ダブルヘッダーがオフのときの予備日の振替試合（自分の球団）は、残りが1つでも「次の試合へ」と同じ1試合の処理 */
    let free = false; if (pend === 1) { try { free = !!this.ev('dhMyFreeDue')(N, N.S); } catch (e) { free = false; } }
    if (pend >= 2 || free) { const sc = { queue: [], say() { } }; this._watchFatal(() => this.ev('kmPlayOne')(sc, G, N)); G.morningNotes = []; this._chkFatal(); return 'round'; }
    this._day(); return 'day'; }
  /* 自分の球団の試合を n 試合だけ（ちょうど）進める */
  advanceExactGames(n) { n = Math.max(0, Math.floor(num(n))); const N0 = this._need(), g0 = this._myGames(N0), y0 = this._y(N0), target = g0 + n, from = this._date(); let steps = 0, rounds = 0, days = 0;
    while (steps < 2000) { const N = this._N(); if (this._y(N) !== y0 || (this._phase(N) !== 'regularSeason' && this._phase(N) !== 'preseason') || this._myGames(N) >= target) break; const k = this._stepGame(); steps++; if (k === 'round') rounds++; else days++; }
    const N = this._N(), got = this._myGames(N) - (this._y(N) === y0 ? g0 : 0);
    return { ok: true, requested: n, gamesAdvanced: got, steps, roundSteps: rounds, daySteps: days, fromDate: from, nextDate: this._date(), lastGame: this.ev('hlLastGame')(N), games: this.ev('hlGamesSince')(N, this._y(N) === y0 ? g0 : 0), warnings: got !== n ? [`${n}試合の予定が${got}試合になった（シーズンの区切り）`] : [] }; }
  _advance(stop, maxDays = 400) {
    const N0 = this._need(), from = { date: this._date(), day: this.G.state.day, games: this._myGames(N0), y: this._y(N0) }; let days = 0;
    while (days < maxDays) { const N = this._N(); if (stop(N, days)) break; this._day(); days++; }
    const N = this._N(); return { ok: true, lastGame: this.ev('hlLastGame')(N), fromDate: from.date, toDate: days ? this._dateOfDay(this.G.state.day - 1) : null, nextDate: this._date(), daysAdvanced: days, /* toDate＝最後に遊んだ日（その日の3日ぶんの最初の日）、nextDate＝次に遊ぶ日（O45 で直した。前は toDate に次に遊ぶ日を入れていた） */ gamesAdvanced: this._myGames(N) - (this._y(N) === from.y ? from.games : 0), ...this._summary(N), warnings: days >= maxDays ? ['進める日数の上限に達した'] : [] };
  }
  /* n試合進める。ゲームは「1日」（日程の3日ぶん）ずつ進み、1日に自分の試合が2〜3試合あることが多い。
     stop: 'atLeast'（既定）＝n試合以上になった日で止める（1〜2試合多くなることがある）／'atMost'＝n試合をこえる日の前で止める（少なくなることがある） */
  advanceGames(n, stop = 'atLeast') {
    n = Math.max(0, Math.floor(num(n))); if (!['atLeast', 'atMost'].includes(stop)) throw new HeadlessError('BAD_ARGS', "stop は 'atLeast' か 'atMost'");
    const N0 = this._need(), g0 = this._myGames(N0), target = g0 + n, y0 = this._y(N0), out = (N) => this._y(N) !== y0 || this._phase(N) !== 'regularSeason' && this._phase(N) !== 'preseason';
    const r = this._advance(N => out(N) || this._myGames(N) >= target || (stop === 'atMost' && this._myGames(N) + this.ev('hlDayGames')(N, this.G).length > target));
    const got = r.gamesAdvanced; r.requested = n; r.stop = stop; r.games = this.ev('hlGamesSince')(this._N(), this._y(this._N()) === y0 ? g0 : 0);
    if (got !== n) r.warnings = [...r.warnings, got > n ? `ゲームは1日（日程の3日ぶん）ずつ進み、その日に自分の試合が複数あったので、${n}試合の予定が${got}試合になった（stop:'atMost' なら、こえる前で止める）` : `${n}試合の予定が${got}試合になった（${stop === 'atMost' ? 'つぎの日に進むと予定をこえるため' : 'シーズンの区切り'}）`];
    return r;
  }
  /* 月末まで（月末の日の試合をふくむ）：次の日が別の月になるところで止める */
  /* 月末まで：次に遊ぶ日（G.state.day）が別の月になったところで止める（月の最後の日の試合をふくむ）。O45 で直した：前は1日先の日付を見ていたので、月の最後の日の試合を残して止まっていた */
  advanceMonth() { this._need(); const d0 = this._dateOfDay(this.G.state.day); if (!d0) throw new HeadlessError('NO_DATE', '日付が読めません'); const m0 = d0.slice(0, 7); return this._advance(() => { const d = this._dateOfDay(this.G.state.day); return !d || d.slice(0, 7) !== m0; }, 60); }
  advanceTo(date) { if (date === 'seasonEnd' || date === 'regularSeasonEnd') return this.finishSeason(); if (!/^(\d{4}-)?\d{2}-\d{2}$/.test(String(date))) throw new HeadlessError('BAD_DATE', '日付は YYYY-MM-DD・MM-DD・seasonEnd のどれか'); this._need(); const yNow = (this._dateOfDay(this.G.state.day) || '').slice(0, 4), warn = []; if (date.length === 5) date = `${yNow}-${date}`; else if (date.slice(0, 4) !== yNow) { warn.push(`いまのペナントは${yNow}年なので、${date.slice(5)}（${yNow}年）まで進めた`); date = `${yNow}-${date.slice(5)}`; } const today = this._date(); if (today && date < today) throw new HeadlessError('PAST_DATE', `${date} はもう過ぎている（いまは ${today}）`); const r0 = this._advanceToDate(date); r0.warnings = [...warn, ...r0.warnings]; return r0; }
  _advanceToDate(date) { return this._advance(() => { const d = this._dateOfDay(this.G.state.day); return !d || d > date; }, 400); } /* その日（をふくむ日）まで。O45 で1日のずれを直した */
  finishSeason() { const N0 = this._need(), y0 = this._y(N0); return this._advance(N => this._y(N) !== y0 || (!!N.S && num(N.S.done) >= num(N.S.N)), 400); }
  finishPostseason() { const N0 = this._need(), y0 = num(N0.S.y); if (num(N0.S.done) < num(N0.S.N)) throw new HeadlessError('NOT_FINISHED', 'レギュラーシーズンが終わっていません（finishSeason を先に）'); if (N0.S.awardsDone) return { ok: true, alreadyDone: true, ...this._summary(N0) }; const r = this._advance(N => num(N.S.y) !== y0 || !!N.S.awardsDone, 200); return { ...r, awardsDone: !!(this._N().S && this._N().S.awardsDone) || num(this._N().S.y) !== y0 }; }
  // ---- 監督の操作 ----
  setLineup(team, lineup, opt = {}) {
    const N = this._need(), my = this._myTeam(N); if (team !== my) throw new HeadlessError('NOT_MY_TEAM', '打順を決められるのは自分の球団だけ');
    if (!Array.isArray(lineup) || lineup.length !== 9) throw new HeadlessError('BAD_LINEUP', '打順は9人');
    const ids = lineup.map(x => typeof x === 'object' ? x.id : x); if (new Set(ids).size !== 9) throw new HeadlessError('DUP_PLAYER', '打順に同じ選手が2回いる');
    for (const id of ids) { const p = N.L.players[id]; if (!p) throw new HeadlessError('NO_PLAYER', `選手 ${id} はいません`); if (p.team !== my) throw new HeadlessError('OTHER_TEAM', `${p.n}（${id}）は自分の球団の選手ではない`); if (p.pos === 'P' && !opt.allowPitcher) throw new HeadlessError('BAD_POS', `${p.n} は投手`); }
    const r = this.ev('hlSetLineup')(N, ids, opt); if (!r || !r.ok) throw new HeadlessError(r && r.code || 'BAD_LINEUP', r && r.error || '打順を決められません');
    return { ok: true, team, lineup: ids.map(id => ({ id, name: N.L.players[id].n })), fixed: true, ...r };
  }
  setPolicy(team, policy = {}) { const N = this._need(); if (team !== this._myTeam(N)) throw new HeadlessError('NOT_MY_TEAM', '方針を決められるのは自分の球団だけ'); const r = this.ev('hlSetPolicy')(N, policy); if (!r || !r.ok) throw new HeadlessError(r && r.code || 'BAD_POLICY', r && r.error || '方針を決められません'); return { ok: true, team, ...r }; }
  // ---- 成績・記録 ----
  getRoster(team) { const N = this._need(); const t = team || this._myTeam(N); const r = this.ev('hlRoster')(N, t); if (!r.ok) throw new HeadlessError(r.code, r.error); return r; }
  getPlayerStats(filter = {}) { const N = this._need(); return { ok: true, ...this.ev('hlPlayerStats')(N, filter) }; }
  getTeamStats(filter = {}) { const N = this._need(); return { ok: true, ...this.ev('hlTeamStats')(N, filter) }; }
  async getPitchLog(gameId) { const N = this._need(); const r = await this.ev('hlPitchLog')(N, gameId); return { ok: !!r && !r.error, ...r }; }
  /* CI4 第1段（読むだけ）：配球の記録と理由の監査。本体の hlCi4 が独立した写しを返す（記録・セーブ・乱数を変えない） */
  _ci4(what, a) { const N = this._need(); let f; try { f = this.ev('hlCi4'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには CI4 の配球の監査がない（CI4 第1段から）'); const r = f(N, what, a || {}); if (r && r.error) throw new HeadlessError('BAD_ARGS', r.error); return { ok: true, ...r }; }
  getLeadDictionary(a = {}) { return this._ci4('dict', a); }
  getReasonAudit(a = {}) { return this._ci4('audit', a); }
  getCenterStats(a = {}) { return this._ci4('center', a); }
  getCountTable(a = {}) { return this._ci4('count', a); }
  getBatteryTable(a = {}) { return this._ci4('battery', a); }
  /* CI4 PRG2 PRG-0（読むだけ）：理由の生成 2.0 の文（本体の hlPrg2 が独立した写しを返す。記録・セーブ・乱数を変えない） */
  _prg2(what, a) { const N = this._need(); let f; try { f = this.ev('typeof hlPrg2 === "function" ? hlPrg2 : null'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには理由の生成 2.0 がない（CI4 PRG2 PRG-0 から）'); const r = f(N, what, a || {}); if (r && r.error) throw new HeadlessError('BAD_ARGS', r.error); return { ok: true, ...r }; }
  getPitchReasons(a = {}) { return this._prg2('reasons', a); }
  getReasonDictionary(a = {}) { return this._prg2('dict', a); }
  /* CI4 第2段.2b（読むだけ）：自分の球団だけのサインの履歴（候補9）。自分の球団は _myTeam(N)（呼び出し側の申告で決めない：仕様 第126章） */
  _ci4own(a) { const N = this._need(), my = this._myTeam(N); if (a && a.team != null && a.team !== my) throw new HeadlessError('NOT_MY_TEAM', 'サインを読めるのは自分の球団だけ'); return N; }
  /* 第2段.2b-2：_ci4 と同じ形で呼ぶが、本体の NOT_MY_TEAM はそのまま、own の枝が無い古いエンジンは NOT_AVAILABLE にする（前はどちらも BAD_ARGS） */
  getOwnSignHistory(a = {}) { const N = this._ci4own(a); let f; try { f = this.ev('hlCi4'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには CI4 の配球の監査がない（CI4 第1段から）'); const r = f(N, 'own', a || {}); if (r && r.error) { if (r.code === 'NOT_MY_TEAM') throw new HeadlessError('NOT_MY_TEAM', r.error); if (r.error === 'unknown own') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには自分の球団のサインの履歴が無い（CI4 第2段.2b から）'); throw new HeadlessError('BAD_ARGS', r.error); } return { ok: true, ...r }; }
  /* 第2段.2b-3：文を直した（打席の前は初球の前でもあるので、止まれないのは「1球ごとの、サインが決まったあと・投げる前」と書く） */
  getOwnBatterySign(a = {}) { this._ci4own(a); throw new HeadlessError('NOT_READY', '未対応：ヘッドレスは、1球ごとの「サインが決まったあと・投げる前」では止まれない（試合は1試合単位で進み、生中継〔liveStart・liveCommand〕でも止まるのは打席の前だけで、そのときは次の球のサインはまだ作られていない）。投球の前のサインは作らず、試合も進めない。確定したサインは getOwnSignHistory で読む'); }
  /* CI4 本体 第A段〜：CI4 のモード（legacy・shadow）と shadow の記録（新しい捕手の評価を裏で計算した記録。メモリだけでセーブに入らない） */
  _ci4sh() { let C; try { C = this.ev('typeof CI4SH_API === "undefined" ? null : CI4SH_API'); } catch (e) { C = null; } if (!C || typeof C.setMode !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには CI4 の shadow がない（CI4 本体 第A段から）'); return C; }
  setCi4Mode(A = {}) { const N = this._need(); const C = this._ci4sh(); if (this._live) throw new HeadlessError('NOT_NOW', '試合采配の途中は CI4 のモードを変えられない（試合の境目で変える。liveAbort か試合を終えてから）'); const r = C.setMode(N, A.mode); if (!r.ok) throw new HeadlessError(r.code || 'BAD_ARGS', r.err); return r; }
  getCi4Mode() { const N = this._need(); const C = this._ci4sh(); return { ok: true, ...C.status(N) }; }
  /* CI4 本体B-2a（読むだけ）：中央の禁止（strict）の集計。本体の CI4G_API が独立した写しを返す（乱数・時計・セーブを変えない） */
  getCi4Guard(A = {}) { this._need(); let C; try { C = this.ev('typeof CI4G_API === "undefined" ? null : CI4G_API'); } catch (e) { C = null; } if (!C || typeof C.read !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには CI4 の中央の禁止の集計がない（本体B-2a から）'); const x = C.read(A || {}); if (!x.ok) throw new HeadlessError(x.code || 'BAD_ARGS', x.err); return x; }
  getCi4Shadow(A = {}) { this._need(); const C = this._ci4sh(); const r = C.read(A || {}); if (!r.ok) throw new HeadlessError(r.code || 'BAD_ARGS', r.err); return r; }
  getGameHighlights(filter = {}) { const N = this._need(); return { ok: true, ...this.ev('hlHighlights')(N, filter) }; }
  /* 年間表彰：ゲームの流れ（ポストシーズンのあと）で一度だけ決まる。決まっていなければ、そこまで進める。2回目は決まったものを返す（二重に表彰しない） */
  runAwards() { const N = this._need(), y0 = num(N.S.y); let r = this.ev('hlRunAwards')(N); if (r.status === 'notFinished') throw new HeadlessError('NOT_FINISHED', 'レギュラーシーズンが終わっていません（finishSeason を先に）'); if (r.status === 'waitingPostseason') { this.finishPostseason(); const N2 = this._N(); const A = (N2.H || []).find(a => a && a.y === y0) || null; return { ok: true, status: A ? 'done' : 'notFound', alreadyDone: false, awards: A }; } return { ok: true, ...r }; }
  /* 球宴のファン投票（中間発表2回・最終結果）の記録（O40 からのエンジン） */
  getCatcherAnalysis(filter = {}) { const N = this._need(); let f; try { f = this.ev('hlCatchers'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには捕手リードの分析がない（O41 から）'); return { ok: true, ...f(N, filter) }; }
  getLineupAnalysis(filter = {}) { const N = this._need(); let f; try { f = this.ev('hlLineup'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには打順の分析がない（O42 から）'); return { ok: true, ...f(N, filter) }; }
  /* 代わりの打順の比較（ゲームと同じエンジン）：今の状態を作業用のゲームに写し、打順だけを変えて days 日進める。今のゲームの状態は変えない */
  compareLineups(A = {}) {
    const N = this._need(), my = this._myTeam(N), L = Array.isArray(A.lineups) ? A.lineups : [];
    if (!L.length || L.length > 6) throw new HeadlessError('BAD_ARGS', 'lineups は1〜6個の打順（9人の選手IDの配列）');
    const plans = (A.includeAuto === false ? [] : [{ label: '監督AIのまま', ids: null }]).concat(L.map((l, i) => {
      if (!Array.isArray(l) || l.length !== 9) throw new HeadlessError('BAD_LINEUP', `打順${i + 1}は9人`); const ids = l.map(x => typeof x === 'object' ? x.id : x);
      if (new Set(ids).size !== 9) throw new HeadlessError('DUP_PLAYER', `打順${i + 1}に同じ選手が2回いる`);
      for (const id of ids) { const p = N.L.players[id]; if (!p) throw new HeadlessError('NO_PLAYER', `選手 ${id} はいません`); if (p.team !== my) throw new HeadlessError('OTHER_TEAM', `${p.n}（${id}）は自分の球団の選手ではない`); }
      return { label: `打順${i + 1}`, ids }; }));
    const days = Math.max(1, Math.min(30, Math.floor(Number(A.days) || 9))), seeds = (Array.isArray(A.seeds) && A.seeds.length ? A.seeds : [11, 22, 33]).slice(0, 6).map(v => Math.floor(Number(v)) || 1);
    const tmp = path.join(require('os').tmpdir(), `dot-hl-cmp-${process.pid}-${Date.now()}.json`), out = [];
    try {
      fs.writeFileSync(tmp, this._saveJson(() => JSON.stringify({ format: 'DOT-NPB headless save', meta: { createdBy: 'compareLineups', seed: null }, state: this.G.state })));
      for (const p of plans) { const per = [];
        for (const sd of seeds) { let H = new DotHeadless({ seed: sd, logs: false, quiet: true, enginePath: this.opt.enginePath }); H.loadSave(tmp); let err = null;
          if (p.ids) { try { H.setLineup(my, p.ids, { allowPitcher: true }); } catch (e) { err = { code: e.code || 'ERROR', message: e.message }; } }
          const N0 = H._N(), y0 = N0.S.y, n0 = ((N0.S.log) || []).filter(e => e && e.k === 'R').length;
          if (!err) for (let d = 0; d < days; d++) { const S1 = H._N().S; if (!S1 || S1.y !== y0 || S1.done >= S1.N) break; H._day(); }
          const G = ((H._N().S.log) || []).filter(e => e && e.k === 'R').slice(n0); let rs = 0, ra = 0, w = 0, l = 0, dr = 0;
          for (const e of G) { const a = Number(e.s && e.s[0]) || 0, b = Number(e.s && e.s[1]) || 0; rs += a; ra += b; if (a > b) w++; else if (a < b) l++; else dr++; }
          per.push({ seed: sd, games: G.length, runs: rs, allowed: ra, wins: w, losses: l, draws: dr, error: err || undefined }); H = null; }
        const g = per.reduce((s, x) => s + x.games, 0), r = per.reduce((s, x) => s + x.runs, 0), a = per.reduce((s, x) => s + x.allowed, 0);
        out.push({ label: p.label, lineup: p.ids ? p.ids.map(id => ({ id, name: N.L.players[id].n })) : null, games: g, runsPerGame: g ? Math.round(r / g * 1000) / 1000 : null, allowedPerGame: g ? Math.round(a / g * 1000) / 1000 : null, wins: per.reduce((s, x) => s + x.wins, 0), losses: per.reduce((s, x) => s + x.losses, 0), draws: per.reduce((s, x) => s + x.draws, 0), perSeed: per });
      }
    } finally { try { fs.unlinkSync(tmp); } catch (e) { } this._act(); }
    return { ok: true, team: my, days, seeds, plans: out, engine: true, note: 'ゲームと同じエンジンで、今の状態から打順だけを変えて days 日（ゲームの1日＝自分の試合2〜3試合）進めた結果。種ごとに乱数がちがう。試合の数が少ないと運の差が大きい（1試合の得点のばらつきは約3点）ので、小さな差には意味がない。今のゲームの状態は変えない（作業用のゲームで進める）' };
  }
  getSponsorAwards(filter = {}) { const N = this._need(); let f; try { f = this.ev('hlSponsorAwards'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンにはスポンサー特別賞・オリジナル賞がない（O43 から）'); return { ok: true, ...f(N, filter) }; }
  getFanVotes(filter = {}) { const N = this._need(); let f; try { f = this.ev('hlFanVotes'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンにはファン投票の記録がない（O40 から）'); return { ok: true, ...f(N, filter) }; }
  /* オフシーズン（O46 からのエンジン）：判断待ちの一覧・候補の一覧（読むだけ）・操作（ブラウザ版の編成センターと同じ関数） */
  _offFn(name) { let f; try { f = this.ev(name); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンにはオフシーズンの操作がありません（O46 以降のゲームから作る）'); return f; }
  getOffseason() { const N = this._need(); if (!N.S) throw new HeadlessError('NO_SEASON', 'シーズンが始まっていません'); return { ok: true, ...this._offFn('hlOffState')(N) }; }
  getOffseasonList(what, filter = {}) { const N = this._need(); const r = this._offFn('hlOffList')(N, what, filter); if (!r.ok) throw new HeadlessError(r.code || 'BAD_LIST', r.error); return r; }
  offseasonAction(action = {}) { const N = this._need(); const r = this._offFn('hlOffAct')(N, action); if (!r.ok) throw new HeadlessError(r.code || 'REJECTED', r.error); return { ok: true, result: r.result, pending: this._offFn('hlOffState')(N).pending }; }
  /* 選手の移動（O47 からのエンジン）：一覧（読むだけ）・操作（ブラウザ版の画面と同じ関数） */
  getRosterList(what, filter = {}) { const N = this._need(); const r = this._offFn('hlRosList')(N, what, filter); if (!r.ok) throw new HeadlessError(r.code || 'BAD_LIST', r.error); return r; }
  rosterAction(action = {}) { const N = this._need(); const r = this._offFn('hlRosAct')(N, action); if (!r.ok) throw new HeadlessError(r.code || 'REJECTED', r.error); return { ok: true, result: r.result }; }
  /* チームの設定（O48 からのエンジン）：一覧（読むだけ）・操作 */
  getTeamList(what, filter = {}) { const N = this._need(); const r = this._offFn('hlTeamList')(N, what, filter); if (!r.ok) throw new HeadlessError(r.code || 'BAD_LIST', r.error); return r; }
  teamAction(action = {}) { const N = this._need(); const r = this._offFn('hlTeamAct')(N, action); if (!r.ok) throw new HeadlessError(r.code || 'REJECTED', r.error); return { ok: true, result: r.result }; }
  /* 育成（O49 からのエンジン）：一覧（読むだけ）・操作 */
  getDevList(what, filter = {}) { const N = this._need(); const r = this._offFn('hlDevList')(N, what, filter); if (!r.ok) throw new HeadlessError(r.code || 'BAD_LIST', r.error); return r; }
  devAction(action = {}) { const N = this._need(); const r = this._offFn('hlDevAct')(N, action); if (!r.ok) throw new HeadlessError(r.code || 'REJECTED', r.error); return { ok: true, result: r.result }; }
  /* O50〜：分析（読むだけ）。記録はヘッドレスで行った公式戦の試合ごと（logDir/pdb/。logDir がないときはこのプロセスの中だけ） */
  _pdb() { this._need(); let has = false; try { has = typeof this.ev('pdbGame') === 'function'; } catch (e) { has = false; } if (!has) throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには分析の記録がありません（O50 以降）'); const A = require('./pdb.js'); return { A, D: new A.Pdb(this) }; }
  _pid(q) { if (q == null || q === '') return null; const N = this._need(); if (N.L.players[q]) return q; const L = Object.values(N.L.players).filter(p => p && p.n && p.n.includes(String(q))); if (L.length === 1) return L[0].id; throw new HeadlessError(L.length ? 'AMBIGUOUS' : 'NO_PLAYER', L.length ? `選手 ${q} が何人かいます（${L.slice(0, 5).map(p => p.id + ' ' + p.n).join('・')}）` : `選手 ${q} がいません`); }
  _pdbOut(D, body) { const y = body.year != null ? body.year : this._need().S.y; return { ok: true, ...body, coverage: D.coverage(y), warnings: [...(D.bad.length ? [`記録の指紋が合わない試合 ${D.bad.length}`] : []), ...(D.missing.length ? [`記録のファイルがない試合 ${D.missing.length}`] : [])] }; }
  getRecent(a = {}) { const { A, D } = this._pdb(), W = String(a.games || '5,10,20').split(',').map(Number).filter(n => n >= 1 && n <= 100); const pid = this._pid(a.player);
    if (pid) return this._pdbOut(D, { player: A.recentPlayer(D, pid, W, { year: a.year }) }); const tm = a.team || this._myTeam(this._need()); return this._pdbOut(D, { team: A.recentTeam(D, tm, W, { year: a.year }), players: a.players ? A.recentTeamPlayers(D, tm, W, { year: a.year }) : undefined }); }
  getSplits(a = {}) { const { A, D } = this._pdb(), N = this._need(), pid = this._pid(a.player); const as = a.as || (pid ? ((N.L.players[pid] || {}).pos === 'P' ? 'pitcher' : 'batter') : 'batter');
    return this._pdbOut(D, { as, ...A.splits(D, { player: pid, team: pid ? null : (a.team || this._myTeam(N)), as, by: a.by, year: a.year, from: a.from, to: a.to, vs: a.vs }) }); }
  searchPitches(a = {}) { const { A, D } = this._pdb(); return this._pdbOut(D, A.searchPitches(D, { ...a, pitcher: this._pid(a.pitcher), batter: this._pid(a.batter), catcher: this._pid(a.catcher) })); }
  getAwards(filter = {}) { const N = this._need(); return { ok: true, ...this.ev('hlAwards')(N, filter) }; }
  /* BODY 1.0〜：疲労・部位ごとの体の状態・体調の記録（読むだけ）。filter：id（選手）または team（球団・"all"）・farm（二軍もふくめる）・days（日ごとの記録の数） */
  getBody(filter = {}) { const N = this._need(); let f; try { f = this.ev('hlBody'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには体の記録がありません（BODY 1.0 以降のゲームから作る）'); const r = f(N, filter); if (!r.ok) throw new HeadlessError(r.code || 'BAD_ARGS', r.error); return r; }
  /* O57e〜：BASEBALL PHYSICS 1.0（P2）。物理のモード（legacy・shadow）と、shadow の記録を読む。記録はメモリだけでセーブに入らない */
  _bp2() { let B; try { B = this.ev('BP2'); } catch (e) { B = null; } if (!B || typeof B.setMode !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには物理の比較（shadow）がありません（O57e 以降のゲームから作る）'); return B; }
  _bpSync() { let B; try { B = this.ev('BP2'); } catch (e) { B = null; } const N = this._N(); if (!B || !N) return null; try { const m = B.sync(N); if (m && !m.ok) this.errors.push('physics: ' + m.err); return m; } catch (e) { this.errors.push('physics sync: ' + String(e && e.message || e)); return null; } }
  setPhysicsMode(A = {}) { const N = this._need(); const B = this._bp2(); const mode = A.mode == null ? '' : String(A.mode); const r = B.setMode(N, mode, A.extras); if (!r.ok) throw new HeadlessError(mode === 'physics-v1' && !/extras|追加プレー/.test(String(r.err)) ? 'NOT_SUPPORTED' : 'BAD_ARGS', r.err); return r; } // P3-2：physics-v1 を選べる（部品がない版では NOT_SUPPORTED）。P5：args.extras（追加プレーの名前の配列。physics-v1 のときだけ）
  getPhysicsStatus() { const N = this._need(); const B = this._bp2(); let P = null; try { P = this.ev('BP'); } catch (e) { } const m = B.modeOf(N); let P4 = null; try { P4 = this.ev('BP4'); } catch (e) { } let P3 = null; try { P3 = this.ev('BP3'); } catch (e) { } return { ok: true, mode: m.mode, modeOk: m.ok, modeError: m.ok ? undefined : m.err, inSave: N.bpMode != null, saveVer: N.bpModeVer != null ? N.bpModeVer : null, modes: [...B.MODES], refused: B.MODES.includes('physics-v1') ? [] : ['physics-v1'], model: B.VER.model, physics: P ? P.VER.model : null, play: P3 ? P3.VER.model : null, commitModel: P4 ? P4.VER.model : null, mapModel: (() => { try { return this.ev("typeof BPM !== 'undefined' && BPM ? BPM.VER.model : null"); } catch (e) { return null; } })(), cfgHash: P ? P.CFG0.hash : null, recording: B.installed() && m.ok && (m.mode === 'shadow' || m.mode === 'physics-v1'), decides: B.installed() && m.ok && m.mode === 'physics-v1', extras: Array.isArray(N.bpExtras) ? [...N.bpExtras] : [], extrasModel: (() => { try { return this.ev("typeof BP5 !== 'undefined' && BP5 ? BP5.VER.model : null"); } catch (e) { return null; } })(), extrasNames: (() => { try { return this.ev("typeof BP5 !== 'undefined' && BP5 ? [...BP5.EXTRAS] : []"); } catch (e) { return []; } })() }; }
  setPhysicsTrace(A = {}) { const B = this._bp2(); if (typeof B.setTrace !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには打球ごとの記録の切りかえがありません（P6 以降のゲームから作る）'); if (A.on !== true && A.on !== false) throw new HeadlessError('BAD_ARGS', 'on は true か false'); return { ok: true, ...B.setTrace(A.on) }; } // P6（BP-138）：打球ごとの記録（getContactLog の中身）を残すか。メモリだけの設定でセーブに入らず、試合の結果・集計は変わらない。false にすると今までの記録も消える
  getPhysicsSummary() { this._need(); const B = this._bp2(); let map = null; try { map = this.ev("typeof BPM !== 'undefined' && BPM ? JSON.parse(JSON.stringify(BPM.summary())) : null"); } catch (e) { map = null; } return { ok: true, ...B.summary(), map }; } // P4：写像の集計（map）。写像のない版では null
  getContactLog(A = {}) { this._need(); const B = this._bp2(); return { ok: true, ...B.log({ limit: A.limit, offset: A.offset, onlyDiff: !!A.onlyDiff, batter: A.batter, kind: A.kind }) }; }
  // P7（A2）：守備の物理の集計（読むだけ）。physics-v1・shadow の打球の記録（getContactLog と同じ記録。メモリだけ・最大 20000 件・セーブに入らない）から数える。
  // 記録にない値は作らない：記録のない守備位置・区分は n＝0、平均は null と理由。P7 より前の版の記録（fx の欄がない）は数えず、その数を nNoDetail に書く。
  getFieldingPhysics(A = {}) {
    // P7（E3・E4）：ゲームの画面（物理の分析）と同じ関数 bp7Fielding（エンジンの中。A2 でここに書いた数え方をそのまま移した）を呼ぶ。ない版のエンジンでは、下の同じ数え方で数える
    { const N0 = this._need(); this._bp2(); let f = null; try { f = this.ev("typeof bp7Fielding === 'function' ? bp7Fielding : null"); } catch (e) { f = null; } if (f) return JSON.parse(JSON.stringify(f(N0, { year: A.year, sinceDay: A.sinceDay }))); }
    this._need(); const B = this._bp2(); let st = null; try { st = this.getPhysicsStatus(); } catch (e) { st = null; }
    const mode = st && st.mode || null, POS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'], OF = { LF: 1, CF: 1, RF: 1 };
    let trace = true; try { trace = this.ev('BP2_S.trace') !== false; } catch (e) { }
    const base = { ok: true, mode, decides: mode === 'physics-v1', source: '物理の打球の記録（getContactLog と同じ。メモリだけ・最大 20000 件。セーブに入らないので、読みこんだあとは読みこんだあとの打球だけ）' };
    if (mode !== 'physics-v1' && mode !== 'shadow') return { ...base, n: 0, byPos: null, reason: 'legacy では物理の打球の記録がない（shadow・physics-v1 を選ぶと記録する）' };
    if (!trace) return { ...base, n: 0, byPos: null, reason: '打球ごとの記録が切ってある（setPhysicsTrace で on にすると、そのあとの打球を記録する）' };
    let log = []; try { log = this.ev('BP2_S.log') || []; } catch (e) { log = []; }
    const HIT = { '1B': 1, '1Bi': 1, '2B': 1, '2B規': 1, '3B': 1 }, MB = [['<0', -Infinity, 0], ['0〜0.3', 0, 0.3], ['0.3〜0.8', 0.3, 0.8], ['0.8以上', 0.8, Infinity]];
    const mk = () => ({ chances: 0, PO: 0, A: 0, E: 0, TE: 0, DP: 0, outsOnBall: 0, hitsOnBall: 0, reactN: 0, reactSum: 0, byMargin: Object.fromEntries(MB.map(m => [m[0], { n: 0, ok: 0 }])) });
    const P = Object.fromEntries(POS.map(p => [p, mk()])), dir = {}, through = { n: 0, byDir: {} };
    const day0 = A.sinceDay != null ? Number(A.sinceDay) : null, y0 = A.year != null ? Number(A.year) : null;
    let n = 0, nNo = 0, nSkip = 0;
    for (const r of log) {
      if (!r || r.kind !== 'R' || !r.play || !r.play.ok) continue;
      if (y0 != null && r.y !== y0) { nSkip++; continue; } if (day0 != null && !(r.day >= day0)) { nSkip++; continue; }
      const pl = r.play, fx = pl.fx; if (!fx || !fx.cr) { nNo++; continue; }
      n++;
      for (const k of ['PO', 'A', 'E', 'TE', 'DP']) for (const p of fx.cr[k] || []) if (P[p]) P[p][k]++;
      const pr = pl.prim;
      if (pr && P[pr] && pl.code !== 'FOUL') {
        const Q = P[pr]; Q.chances++; if (pl.outs > 0) Q.outsOnBall++; if (HIT[pl.code]) Q.hitsOnBall++;
        if (Number.isFinite(fx.rt)) { Q.reactN++; Q.reactSum += fx.rt; }
        if (Number.isFinite(fx.m)) { const b = MB.find(m => fx.m >= m[1] && fx.m < m[2]); if (b) { const c = Q.byMargin[b[0]]; c.n++; if (((fx.cr.PO || []).includes(pr) || (fx.cr.A || []).includes(pr)) && !(fx.cr.E || []).includes(pr)) c.ok++; } }
      }
      const g = r.gen || {}; if (g.type === 'GB' && pl.code !== 'FOUL' && Number.isFinite(g.ph)) {
        const d = String(Math.max(-45, Math.min(30, Math.floor(g.ph / 15) * 15))); const D = dir[d] || (dir[d] = { n: 0, byPos: {} }); D.n++; if (pr) D.byPos[pr] = (D.byPos[pr] || 0) + 1;
        if (HIT[pl.code] && pr && OF[pr]) { through.n++; through.byDir[d] = (through.byDir[d] || 0) + 1; }
      }
    }
    const byPos = {}; for (const p of POS) { const Q = P[p]; byPos[p] = { chances: Q.chances, PO: Q.PO, A: Q.A, E: Q.E, throwE: Q.TE, DP: Q.DP, outsOnBall: Q.outsOnBall, hitsOnBall: Q.hitsOnBall, reactAvg: Q.reactN ? +(Q.reactSum / Q.reactN).toFixed(3) : null, reactWhy: Q.reactN ? null : '記録なし（この守備位置が主に処理した打球がない）', byMargin: Object.fromEntries(Object.entries(Q.byMargin).map(([k, v]) => [k, { n: v.n, ok: v.ok, rate: v.n ? +(v.ok / v.n).toFixed(4) : null }])) }; }
    return { ...base, n, nNoDetail: nNo, nFiltered: nSkip, logKept: log.length, byPos, groundByDir: dir, groundHitsThroughInfield: through,
      defs: { chances: 'その守備位置が主に処理した（最初に球にふれた）フェアの打球の数', outsOnBall: 'そのうちアウトが記録された打球', hitsOnBall: 'そのうち安打になった打球', 'PO・A・E・throwE・DP': '解決の結果の刺殺・補殺・失策・悪送球・併殺にかかわった数（守備位置ごと）', reactAvg: '主に処理したときの反応の時間の平均（反応＋打球の読みのずれ。秒）', byMargin: '捕球の余裕（秒。球に間に合った時間の差）の区分ごとの、刺殺か補殺がついて失策がない割合', groundByDir: 'ゴロの打球の方向（打ち出しの水平の角度 15°きざみ。負は三塁側）ごとの、主に処理した守備位置', groundHitsThroughInfield: '外野手が主に処理したゴロの安打（内野を抜けた安打）の数と方向' } };
  }
  getExtrasLog(A = {}) { this._need(); let X = null; try { X = this.ev('BP5'); } catch (e) { X = null; } if (!X) throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには追加プレー（P5）がありません'); return { ok: true, ...X.log({ limit: A.limit, offset: A.offset, type: A.type, kind: A.kind }) }; } // P5：物理で決めたバントの記録（メモリだけ）
  getPhysicsCalibration() { this._need(); let L = null; try { L = this.ev("typeof BP6 !== 'undefined' && BP6 ? JSON.parse(JSON.stringify(BP6.ledger())) : null"); } catch (e) { L = null; } if (!L) throw new HeadlessError('NOT_SUPPORTED', 'この版には P6 の校正の台帳（BP6）がない'); return { ok: true, ...L }; } // P6：係数の台帳（読むだけ。ゲームの状態・乱数に触れない）
  getPhysicsCoverage() { const B = this._bp2(); let P = null, P3 = null; try { P = this.ev('BP'); } catch (e) { } try { P3 = this.ev('BP3'); } catch (e) { } let P4 = null; try { P4 = this.ev('BP4'); } catch (e) { } return { ok: true, shadow: B.COVERAGE.map(x => ({ ...x })), physics: P && P.COVERAGE ? JSON.parse(JSON.stringify(P.COVERAGE)) : null, play: P3 && P3.COVERAGE ? { model: P3.VER.model, items: JSON.parse(JSON.stringify(P3.COVERAGE)) } : null, commit: P4 && P4.COVERAGE ? { model: P4.VER.model, items: JSON.parse(JSON.stringify(P4.COVERAGE)) } : null, map: (() => { try { return this.ev("typeof BPM !== 'undefined' && BPM ? { model: BPM.VER.model, map: BPM.VER.map, items: JSON.parse(JSON.stringify(BPM.COVERAGE)), ledger: '能力・特殊能力ごとの経路の一覧は harness/bp5_ledger.js が作る台帳（LEDGER.md）にある' } : null"); } catch (e) { return null; } })(), extras: (() => { try { return this.ev("typeof BP5 !== 'undefined' && BP5 ? { model: BP5.VER.model, names: [...BP5.EXTRAS], items: JSON.parse(JSON.stringify(BP5.COVERAGE)), K: JSON.parse(JSON.stringify(BP5.K)) } : null"); } catch (e) { return null; } })(), gen: { ...B.GEN }, genNote: '打球の生成の係数は仕様書05・30章の初期案に沿った仮の値（実測ではない。P6 で校正）', knownDiffs: (() => { try { return this.ev("typeof BP7_KNOWN !== 'undefined' ? JSON.parse(JSON.stringify(BP7_KNOWN)) : null"); } catch (e) { return null; } })(), knownDiffsNote: '既知の差（P7）：報告で確かめた事実だけ。ブラウザの設定（物理エンジン〈試験版〉）にも同じ文を出す。null はこの版に一覧がないこと' }; }
  // ---- 監督の判断が必要な場面まで ----
  /* 修正47（ヘッドレス専用）：球団のシナリオ（監督モード）の状態・難易度とルートの選択・リベンジの選択。ゲームの画面（ホームのシナリオのカード）でしていた選択を、
     同じゲームの関数（k15Finalize・scnRvAccept・scnRvDecline）で行う。ゲーム本体（HTML）は変えていない。 */
  _scnCtx() { const N = this._need(), K = N.mgr; if (!K) throw new HeadlessError('NOT_MANAGER', '監督モードではありません（シナリオは監督モードだけ）'); return { N, K, Z: K.scen || null, S: N.S }; }
  _scnWhyNot(N, K, Z) {
    if (!Z) return 'シナリオがない（終わったか、始まっていない）';
    if (Z.st === 'run') return Z.rv && Z.rv.on ? 'リベンジの2年の途中' : 'シナリオは進行中（失敗に終わっていない）';
    if (Z.st === 'clear') return 'シナリオは達成した';
    if (Z.rv && Z.rv.declined != null) return `${Z.rv.declined}年に「リベンジしない」を選んだ`;
    if (Z.rv) return 'リベンジはもう使った';
    if (K.out) return '監督が退任・解任された';
    if (/退任|去った/.test(String(Z.why || ''))) return `失敗の理由が「${Z.why}」なので、リベンジはできない`;
    const end = num(Z.end), S = N.S; if (!end) return '失敗した年がわからない';
    if (S && num(S.y) === end + 1 && num(S.done) >= 1) return `${end + 1}年の開幕を過ぎた（リベンジを選べるのは開幕まで）`;
    return 'いまはリベンジを選べない';
  }
  _scnView(N, K, Z) {
    const ev = k => this.ev(k), S = N.S, past = (Array.isArray(K.scenPast) ? K.scenPast : []).map(x => ({ key: x.key, title: x.title, status: x.st, revenge: !!x.rv, startYear: x.y0, endYear: x.end, team: x.tid }));
    if (!Z) return { ok: true, active: false, past, revenge: { available: false, whyNot: this._scnWhyNot(N, K, Z) } };
    const lab = (k, v) => { try { return ev('k13Lab')(S, [k, v]); } catch (e) { return `${k} ${v}`; } };
    let D = null; try { D = Z.v ? ev('k15D')(Z) : (ev('K13_SC')[Z.key] || Z.D || null); } catch (e) { D = null; }
    const stLab = { run: Z.setup ? '準備中（難易度とルートを選ぶ前）' : '進行中', clear: '達成', fail: '失敗' }[Z.st] || String(Z.st);
    const out = { ok: true, active: true, key: Z.key, title: ev('scnRvTitle')(Z), category: D ? D.cat || null : null, team: Z.tid, startYear: num(Z.y0), version: Z.v ? 2 : 1, status: Z.st, statusLabel: stLab, reason: Z.why || null, endYear: Z.end != null ? num(Z.end) : null,
      needsSetup: !!(Z.v && Z.setup), difficulty: Z.v && !Z.setup ? Z.diff || 'normal' : null, route: Z.v && !Z.setup ? Z.route || null : null };
    if (Z.v && Z.setup) { const DF = ev('K15_DIFF'), RT = (ev('K15_ROUTES') || {})[D && D.cat] || [];
      out.setupOptions = { difficulties: Object.entries(DF).map(([id, a]) => ({ id, label: a[0], desc: a[1] })), routes: RT.map(r => ({ id: r[0], label: r[1], desc: r[2] })), note: '選ばないままシーズンの終わりの判定になると、ゲームと同じく NORMAL・ルートなしで自動で決まる。命令：scenarioSetup' }; }
    if (Z.v && Array.isArray(Z.ch) && Z.ch.length) out.chapters = Z.ch.map((c, i) => ({ index: i, no: c.no, title: c.title, years: c.years, status: c.st || null, startYear: c.y0 != null ? num(c.y0) : null, endYear: c.end != null ? num(c.end) : null, retry: !!c.retry, revenge: !!c.rv, current: i === num(Z.ci),
      goals: (c.goals || []).map(q => ({ key: q.k, value: q.v, label: lab(q.k, q.v), ok: q.ok == null ? null : !!q.ok })) }));
    if (!Z.v && Array.isArray(Z.g)) out.goals = Z.g.map(x => ({ key: x.k, value: x.v, label: lab(x.k, x.v), byYear: num(Z.y0) + num(x.by) - 1, ok: x.ok == null ? null : !!x.ok, missed: !!x.ng }));
    if (Z.v && Array.isArray(Z.bonus)) out.bonus = Z.bonus.map(b => b.hidden && b.ok == null ? { hidden: true, hint: b.hint || null, ok: null } : { label: b.lab, ok: b.ok == null ? null : !!b.ok });
    const can = !!ev('scnRvCan')(N), rv = Z.rv || null;
    out.revenge = { available: can, whyNot: can ? null : this._scnWhyNot(N, K, Z),
      ...(can ? { years: [num(Z.end) + 1, num(Z.end) + 2], deadline: `${num(Z.end) + 1}年の開幕（最初の試合）まで`, effect: 'もう2年だけ続投して、失敗した章（古い形のシナリオは期限切れの目標）の残りの目標に挑む。この2年は解任されない（契約も2年目まで延びる）。選ばなければ失敗のまま（監督は続けられる）', commands: [{ command: 'scenarioRevenge', args: { choice: 'accept' } }, { command: 'scenarioRevenge', args: { choice: 'decline' } }] } : {}),
      state: rv ? (rv.declined != null ? { declined: true, year: num(rv.declined) } : { on: !!rv.on, years: [num(rv.y0), num(rv.until)], failedYear: num(rv.from), chosenIn: num(rv.at), result: rv.result || null }) : null };
    out.past = past; return out;
  }
  getScenario() { const { N, K, Z } = this._scnCtx(); return this._scnView(N, K, Z); }
  scenarioSetup(A = {}) {
    const { N, K, Z } = this._scnCtx(); if (!Z) throw new HeadlessError('NO_SCENARIO', 'シナリオがありません');
    if (!Z.v || !Z.setup) throw new HeadlessError('ALREADY_SET', Z.v ? `難易度とルートはもう決まっている（${Z.diff || 'normal'}・${Z.route || 'ルートなし'}）` : '古い形のシナリオには難易度とルートがない');
    const DF = this.ev('K15_DIFF'), D = this.ev('k15D')(Z), RT = (this.ev('K15_ROUTES') || {})[D && D.cat] || [];
    const diff = A.difficulty == null ? 'normal' : String(A.difficulty).toLowerCase(); if (!DF[diff]) throw new HeadlessError('BAD_ARGS', `difficulty は ${Object.keys(DF).join(' / ')} のどれか`);
    const route = A.route == null || A.route === '' ? null : String(A.route); if (route && !RT.some(r => r[0] === route)) throw new HeadlessError('BAD_ARGS', RT.length ? `route は ${RT.map(r => r[0]).join(' / ')} のどれか（または省略）` : 'このシナリオにはルートがない（route は省略）');
    this._act(); this.ev('k15Finalize')(N, Z, diff, route);
    const intro = Array.isArray(Z.intro) ? Z.intro.slice() : null; delete Z.intro; // ゲームの画面では、このあと案内（intro）を1回表示して消す
    return { ...this._scnView(N, K, Z), intro };
  }
  scenarioRevenge(A = {}) {
    const { N, K, Z } = this._scnCtx(), c = String(A.choice || (A.accept === true ? 'accept' : A.accept === false ? 'decline' : '')).toLowerCase();
    if (c !== 'accept' && c !== 'decline') throw new HeadlessError('BAD_ARGS', 'choice は "accept"（リベンジする）か "decline"（シナリオを終える）');
    if (!this.ev('scnRvCan')(N)) throw new HeadlessError('NOT_AVAILABLE', `リベンジを選べない：${this._scnWhyNot(N, K, Z)}`);
    this._act(); const r = c === 'accept' ? this.ev('scnRvAccept')(N) : this.ev('scnRvDecline')(N);
    if (!r || !r.ok) throw new HeadlessError('REJECTED', (r && r.why) || 'リベンジを選べなかった');
    return { ...this._scnView(N, K, N.mgr.scen || null), choice: c, result: c === 'accept' ? { years: [r.y0, r.until], goals: r.goals } : { declined: true } };
  }
  advanceUntilDecision() { const N0 = this._need(); const r = this._advance(N => this.ev('hlDecisionPending')(N, this.G) || (!!N.S && num(N.S.done) >= num(N.S.N)), 400); return { ...r, decision: this.ev('hlDecision')(this._N(), this.G) }; }
  /* 采配を入れて、その試合まで進める */
  /* 采配を入れて、その日（ゲームの1日）の試合まで進める。starters で、その日の試合ごとの先発を指定できる */
  applyDecision(action = {}) { const N = this._need(); const r = this.ev('hlApplyDecision')(N, action, this.G); if (!r || !r.ok) throw new HeadlessError(r && r.code || 'BAD_DECISION', r && r.error || '采配を適用できません'); this.ev('HL_SPLOG').length = 0; const g0 = this._myGames(N), want = g0 + r.rounds.length, adv = this._advance(N2 => this._myGames(N2) >= want || (!!N2.S && num(N2.S.done) >= num(N2.S.N)), 4); const games = this.ev('hlGamesSince')(this._N(), g0); const N3 = this._N(), left = (N3.mgr && N3.mgr.hlSPQ) || []; if (N3.mgr) N3.mgr.hlSPQ = []; const notPlayed = r.rounds.length - games.length; return { ...adv, ok: true, ...r, games, game: games[0] || null, starterLog: this.ev('HL_SPLOG').slice(-games.length - 2), warnings: [...(adv.warnings || []), ...(notPlayed > 0 ? [`この日の試合のうち${notPlayed}試合は行われなかった（雨天中止など。振り替えはあすのダブルヘッダーか予備日）。先発の指定は、行われた試合に順番に当て、残り（${left.filter(Boolean).join('・') || 'なし'}）は取り消した`] : [])], cancelledStarters: left }; }
  // ---- 1つの要求を実行（requestId で二重実行を防ぐ） ----
  /* O52〜：エラーのときの完全な復旧。ゲームの状態だけでなく、エンジンの中の記憶（__hm：セーブに入れるのと同じ写し）・乱数・時計（・演出の乱数はゲームの状態の中）もいっしょに覚えて、
     失敗したら全部を元にもどす。記憶は「セーブを読みこみ直したとき」と同じ形で戻す（O51 で、読みこみ直しても続けたのと同じ結果になることを確かめた形）。
     O51 までは、ゲームの状態・乱数・時計だけを戻していたので、失敗した命令の途中で進んだエンジンの中の記憶（記事の候補・調子の補正など）が残り、そのあとの結果が「失敗しなかったとき」と変わることがあった */
  _hasHm() { try { return typeof this.ev('hmInfo') === 'function' && typeof this.API.beforeSave === 'function'; } catch (e) { return false; } }
  _snapAll(opt) { const copt = opt && opt.compact ? (opt.compact === 'deflate' ? 'deflate' : opt.compact === 'utf8' ? 'utf8' : 'ext') : null; const hm = this._hasHm(), rng = this._rngState(), clk = this.w.__detGet ? this.w.__detGet() : null; const st = hm ? this._saveJson(() => JSON.stringify(this.G.state)) : JSON.stringify(this.G.state); let vol = null; try { const f = this.ev('hmVolatile'); if (typeof f === 'function') vol = f(); } catch (e) { vol = null; } let bpm = null; try { const B = this.ev('BP2'); if (B && typeof B.mark === 'function') bpm = B.mark(); } catch (e) { bpm = null; } let ci4m = null; try { const C = this.ev("typeof CI4SH_API === \"undefined\" ? null : CI4SH_API"); if (C && typeof C.mark === 'function') ci4m = C.mark(); } catch (e) { ci4m = null; } const o = { rng, clk, meta: this.meta, hm, vol, bpm, ci4m }; if (copt) this._snapPut(o, st, copt); else o.st = st; return o; } /* CI4 本体A-2：shadow の記録の印（記録の時計・要約の写し） */
  /* 納品129：軽い写し（compact）の中身の文字・写しが持つバイト数・文字の写しを軽い形にする */
  /* 納品129：軽い写しの持ち方。
     ext（既定）：中身がヒープの外にある文字（外部の文字）。UTF-16 の Buffer を文字にすると、大きい文字は Node が外部の文字にする（ヒープ約 0・外部約 35MB）。写しを取るときに1回だけ作り、そのまま st に持つので、もどすときに変換がなく、今までの写しと同じ速さ
     utf8：UTF-8 の Buffer（外部約 19MB。もどすたびに文字にする：約 30ms 多い）・deflate：圧縮（約 6.5MB。もどすのに約 90ms 多い） */
  _snapPut(o, st, mode) { if (mode === 'ext') { o.st = Buffer.from(st, 'ucs2').toString('ucs2'); o.enc = 'ext'; } else { const buf = Buffer.from(st, 'utf8'); if (mode === 'deflate') o.stz = zlib.deflateRawSync(buf, { level: 1 }); else { o.stb = buf; o.enc = 'utf8'; } } return o; }
  _snapText(snap) { if (!snap) return null; if (snap.st != null) return snap.st; if (snap.stb) return snap.stb.toString(snap.enc || 'utf8'); if (snap.stz) return zlib.inflateRawSync(snap.stz).toString('utf8'); return null; }
  _snapBytes(snap) { if (!snap) return 0; if (snap.stb) return snap.stb.length; if (snap.stz) return snap.stz.length; return snap.st != null ? snap.st.length * 2 : 0; } /* 中身のバイト数（ext と今までの文字は UTF-16 で 1字 2バイト。今までの文字はヒープ、ext は外部） */
  _snapCompact(snap, mode) { if (!snap || snap.st == null || snap.enc === 'ext') return snap; const { st, ...o } = snap; return this._snapPut(o, st, mode === 'deflate' ? 'deflate' : mode === 'utf8' ? 'utf8' : 'ext'); }
  _trimLogs() { if (this.errors.length > ERR_KEEP) { const d = this.errors.length - ERR_KEEP; this.errors.splice(0, d); this.errorsDropped = (this.errorsDropped || 0) + d; } if (this.requests.size > REQ_KEEP) { let d = this.requests.size - REQ_KEEP; for (const k of this.requests.keys()) { if (d-- <= 0) break; this.requests.delete(k); } } }
  /* 記憶だけを戻す（hmLoad）。セーブを開く処理（openNPB）は、ほかのデータの整え直しもするので、同じエンジンの巻きもどしでは呼ばない（新しいエンジンで再開するときだけ open=true） */
  _restoreAll(snap, open) { const G = this.G; G.state = JSON.parse(snap.st != null ? snap.st : this._snapText(snap)); G.stack = []; G.morningNotes = []; if (snap.hm) { try { if (open) this.API.openNPB(G); else this.ev('hmLoad')(G); } catch (e) { this.errors.push('restore memory ' + e); } const N = this._N(); if (N && N.__hm) delete N.__hm; G.stack = []; G.morningNotes = []; } this._syncEngineRefs(); if (snap.vol) { try { this.ev('hmVolatileSet')(snap.vol); } catch (e) { this.errors.push('restore volatile ' + e); } } this.w.__rng.setState(snap.rng); if (snap.clk != null && this.w.__detSet) this.w.__detSet(snap.clk); this.meta = snap.meta; if (snap.bpm) { try { this.ev('BP2').rollback(snap.bpm); } catch (e) { this.errors.push('restore physics log ' + e); } } { try { const C = this.ev("typeof CI4SH_API === \"undefined\" ? null : CI4SH_API"); if (C && typeof C.rollback === 'function') C.rollback(snap.ci4m || null, this._N()); } catch (e) { this.errors.push('restore ci4 shadow ' + e); } } this._bpSync(); } /* CI4 本体A-2：shadow の記録も命令の前にもどす */ /* P3-2：物理の記録（メモリ）も命令の前にもどす（確定しなかった記録を残さない） */
  /* 納品129：復元のあと、エンジンの中で前の状態（N）をつかんだままの参照を、復元した状態に合わせる・離す。
     ・CUR_N・CUR_G（いまの状態）：前は次の日の処理（advance）まで前の状態を指したままで、前の状態全体（このセーブで約44MB）が残り、
       復元のあとに読むだけの命令（AI DIRECT の疲労など）が前の状態を読んでいた。読みこみ（openNPB）と advance が同じ値を入れる。
     ・AWX_PA・CRES_P（1試合の中の1球・打席の一時の記録。最後の試合の ctx＝その時の状態を持つ）：次の試合で必ず新しい ctx に入れかわるので、
       空にしても次の試合の処理は同じ（ctx が違えば空から始める）。
     試合の結果・乱数・セーブは変わらない（試験 M9・M12） */
  _syncEngineRefs() { try { const N = this._N(); if (!N) return; if (!this._engRefs) this._engRefs = this.ev('(function (n, g) { CUR_N = n; CUR_G = g; if (typeof AWX_PA !== "undefined" && AWX_PA) { AWX_PA.ctx = null; AWX_PA.L = []; } if (typeof CRES_P !== "undefined" && CRES_P) { CRES_P.ctx = null; CRES_P.L = []; } })'); this._engRefs(N, this.G); } catch (e) { this.errors.push('restore refs ' + e); } }
  /* 納品129：V8 が空いたまま手元に置いているヒープのページを OS に返す（読むだけ。状態・乱数は変えない）。
     `node --expose-gc` で起動したときだけ動く。試行・再試行をまとめて行ったあとに呼ぶと、プロセスのメモリ（RSS）が下がる（測った例：1034MB → 498MB）。 */
  releaseMemory() { const g = typeof global.gc === 'function' ? global.gc : null; if (!g) throw new HeadlessError('NO_GC', 'node --expose-gc で起動したときだけ使えます（例：node --expose-gc headless-cli.mjs ...）');
    const MB = b => Math.round(b / 104857.6) / 10, m0 = process.memoryUsage(), t0 = process.hrtime.bigint(); let flavor = 'last-resort';
    try { g({ type: 'major', execution: 'sync', flavor: 'last-resort' }); } catch (e) { flavor = 'major'; g(); }
    const m1 = process.memoryUsage(); return { ok: true, flavor, ms: Number(process.hrtime.bigint() - t0) / 1e6 | 0, before: { heapMB: MB(m0.heapUsed), rssMB: MB(m0.rss) }, after: { heapMB: MB(m1.heapUsed), rssMB: MB(m1.rss) } }; }
  async run(req) {
    this._act(); const t0 = process.hrtime.bigint(), id = req.requestId || null;
    if (id && this.requests.has(id)) return { ok: false, requestId: id, error: { code: 'DUPLICATE', message: `requestId ${id} はもう実行済み` } };
    const A = req.args || {}; let out;
    /* 状態を変える命令は、始める前の状態を覚えておき、エラーになったら元にもどす（途中まで進んだ状態を残さない） */
    const guard = WRITE_CMDS.has(req.command) && !TRIAL_CMDS.has(req.command) && !CAMP_CMDS.has(req.command) && req.command !== 'newSeason' && !!this._N();
    /* 納品130：キャンペーンの途中（止めている間もふくむ）は、ほかの状態を変える命令を受けつけない（確定した試合と区切りがずれないように。campaignCancel で取り消す） */
    if (this._cmpBusy && this._cmpBusy() && !this._inTrialStep && !CAMP_CMDS.has(req.command) && (guard || TRIAL_CMDS.has(req.command) || ['newSeason', 'loadSave', 'liveStart', 'liveResume', 'liveRestoreInning'].includes(req.command))) return { ok: false, requestId: id, command: req.command, error: { code: 'CAMPAIGN_ACTIVE', message: 'キャンペーンの途中です（campaignStep で続ける・campaignCancel で取り消す）' }, stateUnchanged: true };
    /* 納品129：試行の途中は、試行の手順（trialRun の steps）の中だけ状態を変えられる（ほかで変えると、写しに戻すときに消える）。試行の手順の中は、試行の写しがあるので命令ごとの写しを取らない */
    if (this._trial && !this._inTrialStep && (guard || ['newSeason', 'loadSave', 'liveStart', 'liveResume', 'liveRestoreInning'].includes(req.command))) return { ok: false, requestId: id, command: req.command, error: { code: 'TRIAL_ACTIVE', message: '試行の途中です（状態を変える命令は trialRun の steps で・trialCommit で確定・trialEnd でやめる）' }, stateUnchanged: true };
    const snap = guard && !this._inTrialStep ? this._snapAll() : null;
    const ce0 = console.error; this._fatal = null;
    if (guard) { console.error = (...a) => { const m = a.map(x => x && x.stack ? String(x.message) : String(x)).join(' '); if (!this._fatal && this._fre.test(m)) this._fatal = m.slice(0, 300); return ce0.apply(console, a); }; this._fatalOn = true; }
    try {
      switch (req.command) {
        case 'newSeason': out = this.newSeason(A); break; case 'loadSave': out = this.loadSave(A.path || req.save); break; case 'exportSave': out = this.exportSave(A.path || req.save); break;
        case 'getState': out = this.getState(); break; case 'setLineup': out = this.setLineup(A.team, A.lineup, A); break; case 'setPolicy': out = this.setPolicy(A.team, A.policy || A); break;
        case 'advanceGames': out = this.advanceGames(A.n, A.stop); break; case 'advanceMonth': out = this.advanceMonth(); break; case 'advanceTo': out = this.advanceTo(A.date); break; case 'finishSeason': out = this.finishSeason(); break;
        case 'advanceUntilDecision': out = this.advanceUntilDecision(); break; case 'applyDecision': out = this.applyDecision(A.action || A); break;
        case 'getRoster': out = this.getRoster(A.team); break; case 'getPlayerStats': out = this.getPlayerStats(A); break; case 'getTeamStats': out = this.getTeamStats(A); break; case 'getPitchLog': out = await this.getPitchLog(A.gameId); break; case 'getGameHighlights': out = this.getGameHighlights(A); break;
        case 'getFanVotes': out = this.getFanVotes(A); break; case 'getBody': out = this.getBody(A); break; case 'setPhysicsMode': out = this.setPhysicsMode(A); break; case 'getPhysicsStatus': out = this.getPhysicsStatus(); break; case 'setPhysicsTrace': out = this.setPhysicsTrace(A); break; case 'getPhysicsSummary': out = this.getPhysicsSummary(); break; case 'getContactLog': out = this.getContactLog(A); break; case 'getFieldingPhysics': out = this.getFieldingPhysics(A); break; case 'getExtrasLog': out = this.getExtrasLog(A); break; case 'getPhysicsCoverage': out = this.getPhysicsCoverage(); break; case 'getPhysicsCalibration': out = this.getPhysicsCalibration(); break; case 'getScenario': out = this.getScenario(); break; case 'scenarioSetup': out = this.scenarioSetup(A); break; case 'scenarioRevenge': out = this.scenarioRevenge(A); break; case 'getCatcherAnalysis': out = this.getCatcherAnalysis(A); break; case 'getLineupAnalysis': out = this.getLineupAnalysis(A); break; case 'getSponsorAwards': out = this.getSponsorAwards(A); break; case 'compareLineups': out = this.compareLineups(A); break; case 'advanceExactGames': out = this.advanceExactGames(A.n); break; case 'getRecent': out = this.getRecent(A); break; case 'getSplits': out = this.getSplits(A); break; case 'searchPitches': out = this.searchPitches(A); break; case 'liveStart': out = await this.liveStart(A); break; case 'liveCommand': out = await this.liveCommand(A.command || A.cmd || {}); break; case 'liveStatus': out = this.liveStatus(); break; case 'liveExport': out = { ok: true, live: this.liveExport() }; break; case 'liveResume': out = await this.liveResume(A.live || A, { rng: A.live ? A.rng : undefined }); break; case 'liveAbort': out = this.liveAbort(); break; case 'liveInnings': out = this.liveInnings(); break; case 'liveExportInning': out = { ok: true, live: this.liveExportInning(A) }; break; case 'liveRestoreInning': out = await this.liveRestoreInning(A); break; case 'getOffseason': out = this.getOffseason(); break; case 'getOffseasonList': out = this.getOffseasonList(A.what || A.list, A); break; case 'offseasonAction': out = this.offseasonAction(A.action || A); break; case 'getRosterList': out = this.getRosterList(A.what || A.list, A); break; case 'rosterAction': out = this.rosterAction(A.action || A); break; case 'getTeamList': out = this.getTeamList(A.what || A.list, A); break; case 'teamAction': out = this.teamAction(A.action || A); break; case 'getDevList': out = this.getDevList(A.what || A.list, A); break; case 'devAction': out = this.devAction(A.action || A); break; case 'finishPostseason': out = this.finishPostseason(); break; case 'runAwards': out = this.runAwards(); break; case 'getAwards': out = this.getAwards(A); break;
        case 'getLeadDictionary': out = this.getLeadDictionary(A); break; case 'getReasonAudit': out = this.getReasonAudit(A); break; case 'getCenterStats': out = this.getCenterStats(A); break; case 'getCountTable': out = this.getCountTable(A); break; case 'getBatteryTable': out = this.getBatteryTable(A); break;
        case 'getOwnSignHistory': out = this.getOwnSignHistory(A); break; case 'getPitchReasons': out = this.getPitchReasons(A); break; case 'getReasonDictionary': out = this.getReasonDictionary(A); break; case 'getOwnBatterySign': out = this.getOwnBatterySign(A); break;
        case 'releaseMemory': out = this.releaseMemory(); break; case 'trial': out = await this.trial(A); break; case 'trialBegin': out = this.trialBegin(A); break; case 'trialRun': out = await this.trialRun(A); break; case 'trialRetry': out = this.trialRetry(A); break; case 'trialUntil': out = await this.trialUntil(A); break; case 'trialCommit': out = await this.trialCommit(A); break; case 'trialEnd': out = this.trialEnd(A); break; case 'trialStatus': out = this.trialStatus(A); break;
        case 'campaignPlan': out = await this.campaignPlan(A); break; case 'campaignStart': out = await this.campaignStart(A); break; case 'campaignStatus': out = this.campaignStatus(A); break; case 'campaignStep': out = await this.campaignStep(A); break; case 'campaignPause': out = this.campaignPause(A); break; case 'campaignResume': out = await this.campaignResume(A); break; case 'campaignVerify': out = await this.campaignVerify(A); break; case 'campaignReport': out = this.campaignReport(A); break; case 'campaignCancel': out = this.campaignCancel(A); break;
        case 'setCi4Mode': out = this.setCi4Mode(A); break; case 'getCi4Mode': out = this.getCi4Mode(); break; case 'getCi4Shadow': out = this.getCi4Shadow(A); break; case 'getCi4Guard': out = this.getCi4Guard(A); break;
        default: throw new HeadlessError('BAD_COMMAND', `命令 ${req.command} はありません`);
      }
      this._chkFatal();
    } catch (e) {
      let rolledBack = false;
      if (snap) { try { this._restoreAll(snap); rolledBack = true; } catch (e2) { this.errors.push('rollback ' + e2); } }
      return { ok: false, requestId: id, command: req.command, error: { code: e.code || 'ERROR', message: String(e.message || e), ...(e.detail !== undefined ? { detail: e.detail } : {}) }, stateUnchanged: snap ? rolledBack : !(guard && this._inTrialStep) /* 試行の手順の中では、試行が写しに戻す */, engineErrors: this.errors.slice(-5) };
    } finally { console.error = ce0; this._fatal = null; this._fatalOn = false; this._trimLogs(); }
    if (id) this.requests.set(id, true);
    return { requestId: id, command: req.command, engineVersion: ENGINE_VERSION, ms: Number((process.hrtime.bigint() - t0) / 1000000n), ...out };
  }
}
/* O51〜：読むだけの命令（分析・一覧）は、何回実行しても乱数・時計・演出の乱数を変えない。実行の前の値を覚えて、終わったら元に戻す（変わっていたら roChanged に数える） */
const RO_METHODS = ['getCi4Mode', 'getCi4Shadow', 'getCi4Guard', 'getOwnSignHistory', 'getOwnBatterySign', 'getLeadDictionary', 'getReasonAudit', 'getPitchReasons', 'getReasonDictionary', 'getCenterStats', 'getCountTable', 'getBatteryTable', 'getFieldingPhysics', 'getExtrasLog', 'getPhysicsStatus', 'getPhysicsSummary', 'getContactLog', 'getPhysicsCoverage', 'getPhysicsCalibration', 'getState', 'getRoster', 'getPlayerStats', 'getTeamStats', 'getPitchLog', 'getGameHighlights', 'getCatcherAnalysis', 'getLineupAnalysis', 'compareLineups', 'getSponsorAwards', 'getFanVotes', 'getOffseason', 'getOffseasonList', 'getRosterList', 'getTeamList', 'getDevList', 'getRecent', 'getSplits', 'searchPitches', 'getAwards', 'getBody', 'getScenario'];
DotHeadless.prototype._ro = function (fn) {
  const N = this._N(), rng = this._rngState(), clk = this.w.__detGet ? this.w.__detGet() : null, fx = N ? N.fxr : undefined;
  const back = () => { this._act(); let ch = 0; if (this._rngState() !== rng) { this.w.__rng.setState(rng); ch++; } if (this.w.__detGet && this.w.__detGet() !== clk) { this.w.__detSet(clk); ch++; } const N2 = this._N(); if (N2 && N2 === N && N2.fxr !== fx) { if (fx === undefined) delete N2.fxr; else N2.fxr = fx; ch++; } if (ch) this.roChanged = (this.roChanged || 0) + 1; };
  let r; try { this._act(); r = fn(); } catch (e) { back(); throw e; }
  if (r && typeof r.then === 'function') return r.then(v => { back(); return v; }, e => { back(); throw e; });
  back(); return r;
};
for (const m of RO_METHODS) { const f = DotHeadless.prototype[m]; if (typeof f !== 'function') continue; DotHeadless.prototype[m] = function (...a) { return this._ro(() => f.apply(this, a)); }; }
/* O53〜：試合中の判断（継投・代打など）・判断要求の通知・試合途中からの再開 */
require('./headless-live.js')(DotHeadless, HeadlessError);
/* 納品129：試合の結果の条件を決めた試行・再試行・確定（写しは1つだけ・ヒープの外に持つ） */
require('./headless-trial.js')(DotHeadless, HeadlessError);
/* 納品130：複数条件同時達成AI（キャンペーン）：計画・開始・状態・続き・停止・再開・確認・報告・取り消し */
require('./headless-campaign.js')(DotHeadless, HeadlessError);
/* P7（A1）：本体が受けつける命令の一覧（run の case から取る。live の命令もふくむ）と、状態を変える命令の表（WRITE_CMDS）を出す。
   コマンドライン（headless-cli.mjs）は、この2つの表を使う（別の古い表を持たない。P6 の BP7-54：setPhysicsMode だけを実行してもセーブされなかった） */
const COMMANDS = Object.freeze([...new Set([...DotHeadless.prototype.run.toString().matchAll(/case '(\w+)'/g)].map(m => m[1]))]);
module.exports = { DotHeadless, HeadlessError, ENGINE_VERSION, RO_METHODS, COMMANDS, WRITE_CMDS, TRIAL_CMDS, CAMP_CMDS };
