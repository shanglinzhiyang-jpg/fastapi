'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：選手の移動（区切り3）
//  ・ゲームの画面（二軍との入れかえ・トレード・外国人補強・戦力外・ウエイバー・自由契約・育成・任意引退）が呼ぶのと同じ関数を、
//    エンジンの hlRosList・hlRosAct（O47〜）から呼ぶ。
//  ・roster・trade・foreign・release・waiver・freeagent・ikusei・retire・plan：一覧（読取）と操作（更新・確定）。
// =============================================================================================
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const ms = () => Number(process.hrtime.bigint() / 1000000n);
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const need = H => { try { const f = H.ev('hlRosAct'); if (typeof f !== 'function') throw 0; } catch (e) { throw new AdcError('NOT_SUPPORTED', 'このエンジンには選手の移動の操作がありません（O47 以降のゲームから作ったエンジンが必要）'); } };
  /* 更新になる指定（ないときは一覧＝読取）。foreign は候補を出すとき（--open）もゲームの状態が変わる（画面で外国人補強を開いたときと同じ） */
  const ACT = { roster: ['up'], trade: ['propose', 'accept', 'decline', 'recs', 'suggest'], foreign: ['open', 'scout', 'ask', 'sign', 'support'], release: ['notify'], waiver: ['post', 'claim'], freeagent: ['offer'], ikusei: ['promote', 'resign', 'release', 'offer', 'draftCount'], retire: ['make', 'back', 'free', 'mode'], plan: ['note'] };
  const _iw = P.isWrite; P.isWrite = function (cmd, a) { if (ACT[cmd]) return ACT[cmd].some(k => a[k] != null && a[k] !== false); return _iw ? _iw.call(this, cmd, a) : false; };
  P.rosList = async function (what, a, t) { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const N = H._N(), F = { limit: a.limit != null ? num(a.limit) : 40, team: a.team || null };
    if (what === 'trade-eval') { F.team = a.team; F.give = this.rosIds(H, a.give); F.take = this.rosIds(H, a.take); }
    if (what === 'roster' && a.team && !N.L.teams[a.team]) throw new AdcError('BAD_ARGS', `球団 ${a.team} はありません`);
    ts = ms(); const r = H.ev('hlRosList')(N, what, F); t.report += ms() - ts; if (!r.ok) throw new AdcError(r.code || 'ERROR', r.error); delete r.ok; return { phase: H._phase(N), list: what, ...r, readOnly: true }; };
  P.rosFree = function (H, q) { const N = H._N(); if (N.L.players[q]) return q; const L = H.ev('hlRosList')(N, 'freeagents', { limit: 400 }); const C = (L.players || []); const nq = String(q).replace(/\s/g, ''); const hit = C.filter(c => c.name && (c.name === q || c.name.replace(/\s/g, '').includes(nq)));
    if (hit.length === 1) return hit[0].id; if (!hit.length) throw new AdcError('NO_PLAYER', `自由契約の選手「${q}」はいません（freeagent --list）`); throw new AdcError('AMBIGUOUS', `自由契約の選手「${q}」が${hit.length}人います`, { candidates: hit.slice(0, 10).map(c => ({ id: c.id, name: c.name, pos: c.posName, from: c.from })) }); };
  P.rosRetired = function (H, q) { const N = H._N(), L = H.ev('hlRosList')(N, 'retired', {}); const C = L.list || []; if (C.some(c => c.pid === q)) return q; const nq = String(q).replace(/\s/g, ''); const hit = C.filter(c => c.name && (c.name === q || c.name.replace(/\s/g, '').includes(nq)));
    if (hit.length === 1) return hit[0].pid; if (!hit.length) throw new AdcError('NO_PLAYER', `任意引退選手「${q}」はいません（retire --list）`); throw new AdcError('AMBIGUOUS', `任意引退選手「${q}」が${hit.length}人います`, { candidates: hit.map(c => ({ pid: c.pid, name: c.name, status: c.status })) }); };
  P.rosIds = function (H, v) { if (v == null || v === true) return []; return String(v).split(',').map(s => s.trim()).filter(Boolean).map(s => this.offPid(H, s)); };
  P.rosAct = async function (act, t, cmd, orig) { if (orig.dryRun) throw new AdcError('BAD_ARGS', '--dry-run は使えません（トレードの判断の見こみは trade --evaluate で確かめる）');
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const N = H._N();
    if (act.player != null && ['freeagent.offer', 'ikusei.offer'].includes(act.type)) act.player = this.rosFree(H, act.player); /* 自由契約の選手（所属なし）の中から名前で探す */
    else if (act.player != null && ['retire.back', 'retire.free'].includes(act.type)) act.player = this.rosRetired(H, act.player); /* 任意引退選手（いまの名簿にはいない）の中から探す */
    for (const k of ['player', 'up', 'down']) if (act[k] != null && !(k === 'player' && ['retire.back', 'retire.free'].includes(act.type))) act[k] = this.offPid(H, act[k]);
    for (const k of ['give', 'take']) if (act[k] != null) act[k] = this.rosIds(H, act[k]).join(',');
    const before = this.offKeys(H); ts = ms(); const r = H.ev('hlRosAct')(N, act); t.simulate += ms() - ts;
    if (!r.ok) throw new AdcError(r.code || 'REJECTED', r.error, r.detail || undefined);
    const st = this.offState(H); const out = { phase: H._phase(N), action: act.type, result: r.result, offseason: { ...this.offBrief(st), pending: st.pending.map(x => ({ key: x.key, kind: x.kind, title: x.title, required: x.required, deadline: x.deadline })) }, resolvedKeys: before.filter(k => !st.pending.some(x => x.key === k)) };
    return this.finish(H, cmd, orig, out, t); };
  const mk = (cmd, list, map) => async function (a, t) { for (const [flag, fn] of map) if (a[flag] != null && a[flag] !== false) return this.rosAct(fn(a), t, cmd, a); return this.rosList(typeof list === 'function' ? list(a) : list, a, t); };
  P.c_roster = mk('roster', 'roster', [['up', a => ({ type: 'roster.swap', up: a.up, down: a.down })]]);
  P.c_trade = mk('trade', a => a.evaluate ? 'trade-eval' : 'trade-offers', [['recs', a => ({ type: 'trade.recs', limit: a.limit })], ['suggest', a => ({ type: 'trade.recs', limit: a.limit })], ['propose', a => ({ type: 'trade.propose', team: a.team, give: a.give, take: a.take })], ['accept', a => ({ type: 'trade.accept', offer: a.accept })], ['decline', a => ({ type: 'trade.decline', offer: a.decline })]]);
  P.c_foreign = mk('foreign', 'foreign', [['open', a => ({ type: 'foreign.open' })], ['scout', a => ({ type: 'foreign.scout', id: a.scout })], ['ask', a => ({ type: 'foreign.ask', id: a.ask })], ['sign', a => ({ type: 'foreign.sign', id: a.sign })], ['support', a => ({ type: 'foreign.support', on: a.support === true || a.support === 'on' })]]);
  P.c_release = mk('release', 'release', [['notify', a => ({ type: 'release.notify', player: a.notify, reason: a.reason })]]);
  P.c_waiver = mk('waiver', 'waivers', [['post', a => ({ type: 'waiver.post', player: a.post })], ['claim', a => ({ type: 'waiver.claim', case: a.claim })]]);
  P.c_freeagent = mk('freeagent', 'freeagents', [['offer', a => ({ type: 'freeagent.offer', player: a.offer, salary: a.salary })]]);
  P.c_ikusei = mk('ikusei', 'ikusei', [['promote', a => ({ type: 'ikusei.promote', player: a.promote })], ['resign', a => ({ type: 'ikusei.resign', player: a.resign, years: a.years })], ['release', a => ({ type: 'ikusei.release', player: a.release })], ['offer', a => ({ type: 'ikusei.offer', player: a.offer })], ['draftCount', a => ({ type: 'ikusei.draftCount', n: a.draftCount })]]);
  P.c_retire = mk('retire', 'retired', [['mode', a => ({ type: 'retire.mode', player: a.mode, as: a.as })], ['make', a => ({ type: 'retire.make', player: a.make })], ['back', a => ({ type: 'retire.back', player: a.back })], ['free', a => ({ type: 'retire.free', player: a.free })]]);
  P.c_plan = mk('plan', 'plan', [['note', a => ({ type: 'plan.note', text: a.note })]]);
  Object.assign(HELP.commands, {
    roster: '[--list] [--team T]（一軍・二軍・育成・人数・外国人の枠・固定）｜--up 選手 --down 選手（一軍と二軍の入れかえ。同じ投手どうし・野手どうし）',
    trade: '[--list]（届いている申し入れ）｜--recs（編成部のおすすめ。ゲームの画面で開いたときと同じく案を作るときに乱数を使うので、セーブを更新する）｜--evaluate --team T --give 選手,... --take 選手,...（相手の判断の見こみ・逆提案）｜--propose --team T --give ... --take ...（無償は片方を空に）｜--accept 申し入れ｜--decline 申し入れ',
    foreign: '[--list]｜--open（今年の候補を出す）｜--scout 候補（調査を依頼）｜--ask 候補（代理人に年俸を問い合わせる）｜--sign 候補｜--support on|off（生活支援）',
    release: '[--list]（戦力外の候補と目安の人数）｜--notify 選手 [--reason 文]（戦力外通告。保留名簿の公示の日まで）',
    waiver: '[--list]｜--post 選手（ウエイバー公示）｜--claim 案件（他球団の公示の請求）',
    freeagent: '[--list]（自由契約・未所属の選手とトライアウトの結果）｜--offer 選手 [--salary 円]',
    ikusei: '[--list]｜--promote 選手（支配下登録）｜--resign 選手 --years 1|2｜--release 選手｜--offer 選手（自由契約の選手に育成契約）｜--draft-count N（育成ドラフトの指名人数）',
    retire: '[--list]（今季限りで引退する選手と、任意引退選手）｜--mode 選手 --as reserve|free（今季限りで引退する選手を、任意引退〈保有権を残す〉か自由契約〈完全引退〉に）｜--make 選手（任意引退にする・オフ）｜--back 選手（復帰）｜--free 選手（保有権を外して完全引退）',
    plan: '[--list]（来季の戦力構想の材料：弱い所・層・年俸・予算・契約が終わる選手・ベテラン・若手）｜--note 文（AIの構想のメモをセーブに残す。ゲームの計算には使われない）'
  });
};
