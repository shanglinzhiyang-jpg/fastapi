'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：育成（区切り5）
//  ・dev：選手ごとの能力と重点育成（ミート・パワー・守備など）・二軍の出場の方針
//  ・camp：キャンプ（秋季・自主トレ・春季）の選手別の練習メニュー（区分とテーマ）・施設・春季キャンプの方針
//  ・levels：一軍・二軍・三軍の育成方針（二軍の出場の方針・三軍・秋季／冬季リーグに出す選手）
//  重点育成と二軍の方針は、エンジン（O49〜）のつなぎ口からゲームの育成と二軍の試合に入る（表示だけではない）。
// =============================================================================================
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const ms = () => Number(process.hrtime.bigint() / 1000000n);
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const need = H => { try { const f = H.ev('hlDevAct'); if (typeof f !== 'function') throw 0; } catch (e) { throw new AdcError('NOT_SUPPORTED', 'このエンジンには育成の操作がありません（O49 以降のゲームから作ったエンジンが必要）'); } };
  const ACT = { dev: ['focus', 'farm'], camp: ['plan', 'clear', 'facility', 'policy'], levels: ['third', 'to3', 'from3', 'fall'] };
  const _iw = P.isWrite; P.isWrite = function (cmd, a) { if (ACT[cmd]) return ACT[cmd].some(k => a[k] != null && a[k] !== false); return _iw ? _iw.call(this, cmd, a) : false; };
  P.dvList = async function (what, a, t) { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const F = { limit: a.limit != null ? num(a.limit) : 40 }; if (a.player) F.player = this.offPid(H, a.player); ts = ms(); const r = H.ev('hlDevList')(H._N(), what, F); t.report += ms() - ts; if (!r.ok) throw new AdcError(r.code || 'ERROR', r.error); delete r.ok; return { phase: H._phase(H._N()), list: what, ...r, readOnly: true }; };
  P.dvActs = async function (acts, t, cmd, orig) { if (orig.dryRun) throw new AdcError('BAD_ARGS', '--dry-run は使えません');
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const N = H._N(), out = [];
    for (const act of acts) { if (act.player != null) act.player = this.offPid(H, act.player); if (act.ids != null) act.ids = String(act.ids === true ? '' : act.ids).split(',').map(s => s.trim()).filter(Boolean).map(s => this.offPid(H, s)).join(',');
      ts = ms(); const r = H.ev('hlDevAct')(N, act); t.simulate += ms() - ts; if (!r.ok) throw new AdcError(r.code || 'REJECTED', `${act.type}：${r.error}`, r.detail || undefined); out.push({ action: act.type, result: r.result }); }
    return this.finish(H, cmd, orig, { phase: H._phase(N), actions: out }, t); };
  const pair = s => String(s).split(',').map(x => x.trim()).filter(Boolean).map(x => { const i = x.lastIndexOf(':'); return i > 0 ? [x.slice(0, i), x.slice(i + 1)] : [x, null]; });
  P.c_dev = async function (a, t) { const acts = [];
    if (a.focus != null) for (const [p, f] of pair(a.focus)) acts.push({ type: 'dev.focus', player: p, focus: f || 'none' });
    if (a.farm != null) acts.push({ type: 'dev.farm', mode: a.farm });
    if (acts.length) return this.dvActs(acts, t, 'dev', a); return this.dvList('players', a, t); };
  P.c_camp = async function (a, t) { const acts = [];
    if (a.plan != null) for (const p of String(a.plan).split(',').map(s => s.trim()).filter(Boolean)) acts.push({ type: 'camp.plan', phase: a.phase || 'sc', player: p, group: a.group, theme: a.theme });
    if (a.clear != null) acts.push({ type: 'camp.clear', phase: a.phase || 'sc' });
    if (a.facility != null) acts.push({ type: 'camp.facility' });
    if (a.policy != null) acts.push({ type: 'camp.policy', k: a.policy });
    if (acts.length) return this.dvActs(acts, t, 'camp', a); return this.dvList('camp', a, t); };
  P.c_levels = async function (a, t) { const acts = [];
    if (a.third != null) acts.push({ type: 't3.set', on: a.third === true || a.third === 'on' });
    if (a.to3 != null) for (const p of String(a.to3).split(',').map(s => s.trim()).filter(Boolean)) acts.push({ type: 't3.move', player: p, to3: true });
    if (a.from3 != null) for (const p of String(a.from3).split(',').map(s => s.trim()).filter(Boolean)) acts.push({ type: 't3.move', player: p, to3: false });
    if (a.fall != null) acts.push({ type: 'fall.pick', kind: a.fall === 'awb' ? 'awb' : 'ph', ids: a.ids == null ? '' : a.ids });
    if (acts.length) return this.dvActs(acts, t, 'levels', a); return this.dvList('levels', a, t); };
  Object.assign(HELP.commands, {
    dev: '[--list]（選手ごとの能力・重点）｜--focus 選手:能力,選手:能力（重点育成：con ミート・pow パワー・eye 選球・spd 走力・fld 守備・arm 肩／投手 ctl 制球・vel 球速・brk 変化球・sta スタミナ／捕手は lead・frm も。none で解除）｜--farm auto|young|veteran（二軍の出場の方針）',
    camp: '[--list] [--player 選手]（キャンプの段階・選手別のメニュー・施設・春季キャンプの方針）｜--plan 選手,… --phase ac|jt|sc --group basic|young|rest|rehab [--theme 能力|pt:球種|auto]｜--clear --phase ac|jt|sc｜--facility（施設を1段上げる）｜--policy bat|pit|def|young|cond（春季キャンプの方針。年に1回・開幕の前）',
    levels: '[--list]（二軍の方針・三軍・秋季／冬季リーグ）｜--third on|off｜--to3 選手,…｜--from3 選手,…｜--fall ph|awb --ids 選手,…（秋季〈フェニックス〉・冬季〈アジアウインター〉リーグに出す選手）'
  });
};
