'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：チームの設定（区切り4）
//  ・bullpen：投手の状態（ゲームの登板可否）・継投の役割（勝ちパターン・ロングリリーフ・敗戦処理・セットアッパー）・球数制限・
//    連投制限・回またぎ・左右の方針・先発と救援の転向・投手の休養・先発の登板間隔（中2日・中3日・中4日）・緊急先発（修正11）
//  ・bench：正捕手と第二捕手・代打の専門・代打に出さない選手・守備固めの専門・一軍固定と二軍固定・野手の休養と休養の方針
//  ・leaders：キャプテン・選手会長・投手キャプテン・役割（副キャプテンなど）・若手の指導役
//  ・staff：コーチの一覧・招へい・配置転換・解任・兼任・延長
//  新しい設定（勝ちパターン・ロングリリーフ・敗戦処理・球数制限・連投制限・回またぎ・左右・正捕手・代打と守備固めの専門・指導役）は、
//  エンジン（O48〜）のつなぎ口から、監督AIの試合の中の判断に入る（表示だけではない）。
// =============================================================================================
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const ms = () => Number(process.hrtime.bigint() / 1000000n);
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const need = H => { try { const f = H.ev('hlTeamAct'); if (typeof f !== 'function') throw 0; } catch (e) { throw new AdcError('NOT_SUPPORTED', 'このエンジンにはチームの設定の操作がありません（O48 以降のゲームから作ったエンジンが必要）'); } };
  const ACT = { bullpen: ['win', 'long', 'mopup', 'limit', 'streak', 'streakAll', 'multi', 'lr', 'setup', 'convert', 'rest', 'clear', 'spRest', 'spRestFor', 'emergency', 'emAuto'], bench: ['catcher', 'catcher2', 'ph', 'noPh', 'defense', 'lock', 'rest', 'restMode', 'keep'], leaders: ['captain', 'chairman', 'pitcherCaptain', 'role', 'mentor'], staff: ['offer', 'swap', 'release', 'ken', 'extend'] };
  const _iw = P.isWrite; P.isWrite = function (cmd, a) { if (ACT[cmd]) return ACT[cmd].some(k => a[k] != null && a[k] !== false); return _iw ? _iw.call(this, cmd, a) : false; };
  P.tmList = async function (what, a, t) { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); ts = ms(); const r = H.ev('hlTeamList')(H._N(), what, { limit: a.limit != null ? num(a.limit) : 20 }); t.report += ms() - ts; if (!r.ok) throw new AdcError(r.code || 'ERROR', r.error); delete r.ok; return { phase: H._phase(H._N()), list: what, ...r, readOnly: true }; };
  /* 1つのコマンドで複数の設定（例：--win 7:A,8:B,9:C --lr strict）を、指定の順に1回で確定する（どれかが拒否されたら何も変えない） */
  P.tmActs = async function (acts, t, cmd, orig) { if (orig.dryRun) throw new AdcError('BAD_ARGS', '--dry-run は使えません');
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const N = H._N(), out = [];
    for (const act of acts) { for (const k of ['player', 'main', 'sub', 'mentor', 'p7', 'p8', 'p9']) if (act[k] != null && act[k] !== 'none' && act[k] !== 'all') act[k] = this.offPid(H, act[k]);
      for (const k of ['ids', 'young']) if (act[k] != null) act[k] = String(act[k] === true ? '' : act[k]).split(',').map(s => s.trim()).filter(Boolean).map(s => this.offPid(H, s)).join(',');
      ts = ms(); const r = H.ev('hlTeamAct')(N, act); t.simulate += ms() - ts; if (!r.ok) throw new AdcError(r.code || 'REJECTED', `${act.type}：${r.error}`, r.detail || undefined); out.push({ action: act.type, result: r.result }); }
    const st = H.ev('hlTeamList')(N, 'settings', {}); return this.finish(H, cmd, orig, { phase: H._phase(N), actions: out, settings: st.settings }, t); };
  const pair = s => String(s).split(',').map(x => x.trim()).filter(Boolean).map(x => { const i = x.lastIndexOf(':'); return i > 0 ? [x.slice(0, i), x.slice(i + 1)] : [x, null]; });
  P.c_bullpen = async function (a, t) { const acts = [];
    if (a.clear) acts.push({ type: 'settings.clear' });
    if (a.win != null) { const W = {}; for (const [k, v] of pair(a.win)) { if (!['7', '8', '9'].includes(k)) throw new AdcError('BAD_ARGS', '--win は 7:投手,8:投手,9:投手 の形'); W['p' + k] = v; } acts.push({ type: 'bullpen.win', ...W }); }
    if (a.long != null) acts.push({ type: 'bullpen.long', ids: a.long === true ? '' : a.long });
    if (a.mopup != null) acts.push({ type: 'bullpen.mop', ids: a.mopup === true ? '' : a.mopup });
    if (a.setup != null) acts.push({ type: 'bullpen.setup', ids: a.setup === true ? '' : a.setup });
    if (a.limit != null) for (const [p, n] of pair(a.limit)) acts.push({ type: 'bullpen.limit', player: p, n: n == null ? 0 : n });
    if (a.streak != null) for (const [p, n] of pair(a.streak)) acts.push({ type: 'bullpen.streak', player: p, n: n == null || n === 'none' ? null : n });
    if (a.streakAll != null) acts.push({ type: 'bullpen.streak', player: 'all', n: a.streakAll === 'none' ? null : a.streakAll });
    if (a.multi != null) for (const [p, m] of pair(a.multi)) acts.push({ type: 'bullpen.multi', player: p, mode: m });
    if (a.lr != null) acts.push({ type: 'bullpen.lr', mode: a.lr });
    if (a.convert != null) acts.push({ type: 'pitcher.convert', player: a.convert, to: String(a.to || '').toUpperCase() });
    if (a.rest != null) acts.push({ type: 'rest.pitcher', player: a.rest, days: a.days });
    /* 修正11：先発の登板間隔（中2日・中3日・中4日）と緊急先発 */
    if (a.spRest != null) acts.push({ type: 'rotation.rest', n: a.spRest === true ? null : String(a.spRest) });
    if (a.spRestFor != null) for (const [p, n] of pair(a.spRestFor)) acts.push({ type: 'rotation.restFor', player: p, n: n == null || n === 'none' ? null : n });
    if (a.emergency != null) acts.push({ type: 'rotation.emergency', player: a.emergency === true || a.emergency === 'none' ? 'none' : a.emergency, lim: a.emLimit != null && a.emLimit !== true ? a.emLimit : null });
    if (a.emAuto != null) acts.push({ type: 'rotation.emAuto', mode: a.emAuto === true ? 'on' : String(a.emAuto) });
    if (acts.length) return this.tmActs(acts, t, 'bullpen', a); return this.tmList('bullpen', a, t); };
  P.c_bench = async function (a, t) { const acts = [];
    if (a.catcher != null || a.catcher2 != null || a.every != null) acts.push({ type: 'bench.catcher', main: a.catcher === true ? null : a.catcher, sub: a.catcher2 === true ? null : a.catcher2, every: a.every });
    if (a.ph != null) acts.push({ type: 'bench.ph', ids: a.ph === true ? '' : a.ph });
    if (a.noPh != null) acts.push({ type: 'bench.noPh', ids: a.noPh === true ? '' : a.noPh });
    if (a.defense != null) acts.push({ type: 'bench.def', ids: a.defense === true ? '' : a.defense });
    if (a.lock != null) acts.push({ type: 'bench.lock', player: a.lock, where: a.where });
    if (a.rest != null) acts.push({ type: 'rest.player', player: a.rest });
    if (a.restMode != null || a.keep != null) acts.push({ type: 'rest.mode', mode: a.restMode, keep: a.keep });
    if (acts.length) return this.tmActs(acts, t, 'bench', a); return this.tmList('bench', a, t); };
  P.c_leaders = async function (a, t) { const acts = [];
    if (a.captain != null) acts.push({ type: 'leaders.captain', player: a.captain });
    if (a.chairman != null) acts.push({ type: 'leaders.chairman', player: a.chairman });
    if (a.pitcherCaptain != null) acts.push({ type: 'leaders.pitcherCaptain', player: a.pitcherCaptain });
    if (a.role != null) acts.push({ type: 'leaders.role', role: a.role, player: a.player });
    if (a.mentor != null) acts.push({ type: 'leaders.mentor', mentor: a.mentor, young: a.young === true || a.young == null ? '' : a.young });
    if (acts.length) return this.tmActs(acts, t, 'leaders', a); return this.tmList('leaders', a, t); };
  P.c_staff = async function (a, t) { const acts = [];
    if (a.offer != null) acts.push({ type: 'staff.offer', cid: a.offer, role: a.role, salary: a.salary, years: a.years, ken: a.ken });
    if (a.swap != null) acts.push({ type: 'staff.swap', a: a.swap, b: a.with });
    if (a.release != null) acts.push({ type: 'staff.release', role: a.release, reason: a.reason });
    if (a.ken != null && a.offer == null) acts.push({ type: 'staff.ken', from: a.ken, to: a.to });
    if (a.extend != null) acts.push({ type: 'staff.extend', role: a.extend, years: a.years });
    if (acts.length) return this.tmActs(acts, t, 'staff', a); return this.tmList('staff', a, t); };
  Object.assign(HELP.commands, {
    bullpen: '[--list]（投手ごとの登板できるか・連投・球数・登板数と、役割・制限）｜--win 7:投手,8:投手,9:投手（勝ちパターン）｜--long 投手,…（ロングリリーフ）｜--mopup 投手,…（敗戦処理）｜--setup 投手,投手｜--limit 投手:球数｜--streak 投手:N｜--streak-all N（Nは何連投まで。1＝連投させない・none で解除）｜--multi 投手:allow|forbid|auto（回またぎ）｜--lr auto|strict|off（左右の方針）｜--convert 投手 --to SP|RP（先発⇄救援）｜--rest 投手 [--days N]｜--sp-rest 2|3|4|default（先発の登板間隔：中2日・中3日・中4日。ローテーションの順番のまま、この間隔があいた先発から投げる）｜--sp-rest-for 投手:2|3|4|none（その投手を中N日で先発させる。間隔があいたら順番より先に先発）｜--emergency 投手|none [--em-limit 球数]（緊急先発：次の自分の試合だけ、この投手が先発。救援の投手も可）｜--em-auto on|off（ローテ全員が登板間隔不足のとき、休んでいる救援の投手を緊急先発にする）｜--clear（新しい設定をすべて解除）',
    bench: '[--list]（正捕手・専門・固定・休養・疲労度）｜--catcher 正捕手 [--catcher2 第二捕手 --every N]｜--ph 選手,…（代打の専門）｜--no-ph 選手,…（代打に出さない）｜--defense 選手,…（守備固めの専門）｜--lock 選手 --where first|farm（一軍固定・二軍固定の切りかえ）｜--rest 選手（次の試合で休養）｜--rest-mode suggest|auto|off [--keep normal|rest|win]',
    leaders: '[--list]｜--captain 選手｜--chairman 選手（選手会長）｜--pitcher-captain 選手｜--role 役割 --player 選手（vcap・bat・rlead・bpl・ifd・ypm・fut・fcap など）｜--mentor 指導役 --young 選手,選手（若手の指導役。24歳以下・春季キャンプで優先）',
    staff: '[--list]（コーチと候補）｜--offer 候補 --role 役職 --salary 円 --years N [--ken 役職]｜--swap 役職 --with 役職｜--release 役職｜--ken 役職 --to 役職（兼任）｜--extend 役職 --years N'
  });
};
