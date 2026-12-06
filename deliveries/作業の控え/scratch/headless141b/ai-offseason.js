'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：オフシーズンの操作（区切り2）
//  ・ゲームの編成センター（ブラウザ版）が呼ぶのと同じ関数を、エンジンの hlOffState・hlOffList・hlOffAct（O46〜）から呼ぶ。
//  ・offseason：判断待ちの一覧（status）と、判断待ちが出るところまで1日ずつ進める（advance）。
//  ・draft・fa・compensation・contract・posting・active-draft：一覧（--list・読取）と操作（更新・確定）。
//  ・オフの手続きは期限つきで、期限までに何もしなければゲームの決まった処理（ifNoAction）になる。だから進めるときは
//    「新しい判断待ちが出たところで止まる」（--until decision）を既定にする。
// =============================================================================================
const fs = require('fs'), path = require('path');
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const ms = () => Number(process.hrtime.bigint() / 1000000n);
const CATS = { draft: 'draft', fa: 'fa', compensation: 'compensation', contract: 'renewal', posting: 'posting', 'active-draft': 'active-draft' };
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const need = H => { try { const f = H.ev('hlOffState'); if (typeof f !== 'function') throw 0; return f; } catch (e) { throw new AdcError('NOT_SUPPORTED', 'このエンジンにはオフシーズンの操作がありません（O46 以降のゲームから作ったエンジンが必要）'); } };
  P.offState = function (H) { const N = H._need(); if (!N.S) throw new AdcError('NO_SEASON', 'シーズンが始まっていません'); return need(H)(N); };
  P.offKeys = function (H) { try { return this.offState(H).pending.filter(x => x.required).map(x => x.key); } catch (e) { return []; } };
  P.offBrief = function (st) { return { md: st.md, event: st.event, today: st.today, ruleMode: st.ruleMode, required: st.pending.filter(x => x.required).length, optional: st.pending.filter(x => !x.required).length, next: st.pending.slice(0, 5).map(x => ({ key: x.key, kind: x.kind, title: x.title, deadline: x.deadline.date || x.deadline.dateApprox || null })) }; };
  /* 更新になるのは、進める・操作するときだけ（一覧は読取） */
  const ACT_FLAGS = { draft: ['investigate', 'board', 'negotiate'], fa: ['stay', 'offer', 'withdraw'], compensation: ['protect', 'select'], contract: ['offer', 'auto', 'autoAll', 'offerAll', 'approve', 'arbitration'], posting: ['approve', 'reject', 'backOffer'], 'active-draft': ['submit', 'auto', 'withdraw', 'pref', 'round2'] };
  P.isWrite = function (cmd, a) { if (cmd === 'offseason') { const sub = (a._ || [])[0] || 'status'; return sub === 'advance' || sub === 'act'; } if (ACT_FLAGS[cmd]) return ACT_FLAGS[cmd].some(k => a[k] != null && a[k] !== false); return false; };
  // ---- 試合の日の「次の判断」に、オフの判断待ち（シーズン中の8月下旬からのドラフトのボードなど）を足す ----
  const _dec = P.decisions; P.decisions = function (H, pl) { const D = _dec.call(this, H, pl); try { const st = this.offState(H); for (const x of st.pending.filter(x => x.required)) D.push({ kind: 'offseason', key: x.key, text: `${x.title}（期限 ${x.deadline.date || x.deadline.dateApprox || '—'}。何もしなければ：${x.ifNoAction}）`, command: cmdFor(x) }); } catch (e) { } return D; };
  // ---- advance の停止条件に decision（新しいオフの判断待ち）を足す ----
  const _ps = P.parseStops; P.parseStops = function (s) { const parts = String(s || '').split(',').map(x => x.trim()).filter(Boolean), dec = parts.some(p => p === 'decision'); const L = _ps.call(this, parts.filter(p => p !== 'decision').join(',')); if (dec) L.push(['decision', null]); return L; };
  const _snap = P.snapshot; P.snapshot = function (H) { const s = _snap.call(this, H); s.offKeys = this.offKeys(H); return s; };
  const _hit = P.stopHit; P.stopHit = function (H, L, start) { const r = _hit.call(this, H, L.filter(x => x[0] !== 'decision'), start); if (r) return r; if (L.some(x => x[0] === 'decision')) { const nw = this.offKeys(H).filter(k => !(start.offKeys || []).includes(k)); if (nw.length) return `decision（${nw.slice(0, 3).join('・')}${nw.length > 3 ? ` ほか${nw.length - 3}件` : ''}）`; } return null; };
  // ---- status にオフの段階を足す ----
  const _st = P.c_status; P.c_status = async function (a, t) { const r = await _st.call(this, a, t); try { const H = this._lastH; if (H) r.offseason = this.offBrief(this.offState(H)); } catch (e) { } return r; };
  const _open = P.open; P.open = function (file) { const H = _open.call(this, file); this._lastH = H; return H; };
  function cmdFor(x) { return { 'draft.board': 'draft --board ID,ID,... [--picks N]（候補は draft --list）', 'draft.negotiate': `draft --negotiate ${x.state && x.state.candidate} [--bonus 円]`, 'fa.stay': `fa --stay ${x.state && x.state.player && x.state.player.id} --salary 円 --years N`, 'fa.market': 'fa --list → fa --offer 選手 --salary 円 --years N', 'comp.protect': `compensation --protect ${x.state && x.state.case} [--ids ...]`, 'comp.select': `compensation --select ${x.state && x.state.case} --choice money|pick|player [--player 選手]`, 'posting.decide': `posting --approve ${x.state && x.state.case} または posting --reject ${x.state && x.state.case}`, 'back.offer': `posting --back-offer 選手 --salary 円 --years N`, renew: `contract --offer ${x.state && x.state.case} [--salary 円 --years N]（contract --list）`, 'adraft.submit': 'active-draft --submit ID,ID | --auto', 'adraft.pref': 'active-draft --pref ID,ID,...' }[x.kind] || null; }
  // ================= offseason =================
  P.c_offseason = async function (a, t) {
    const sub = (a._ || [])[0] || 'status';
    if (sub === 'status') { let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; const st = this.offState(H); return { phase: H._phase(H._N()), offseason: { ...st, pending: st.pending.map(x => ({ ...x, command: cmdFor(x) })) } }; }
    if (sub === 'list') return this.offList(a._[1] || a.what, a, t);
    if (sub === 'act') return this.offAct({ ...a, type: a.type || a._[1] }, t, 'offseason', a);
    if (sub !== 'advance') throw new AdcError('BAD_ARGS', `offseason ${sub} はありません（status・advance・list・act）`);
    const until = String(a.until || (a.days != null ? 'days' : 'decision'));
    if (!/^(decision|opening|days|md:\d+|event:.+|\d{4}-\d{2}-\d{2})$/.test(until)) throw new AdcError('BAD_ARGS', `--until ${until} は使えません（decision・opening・md:N・event:名前・YYYY-MM-DD。--days N）`);
    let ts = ms(); let H = this.open(this.save); t.load += ms() - ts;
    const N0 = H._need(), S0 = N0.S, y0 = num(S0.y), ph0 = H._phase(N0);
    if ((ph0 === 'regularSeason' || ph0 === 'preseason') && num(S0.done) > 0 && num(S0.done) < num(S0.N)) throw new AdcError('NOT_OFFSEASON', 'レギュラーシーズンの途中です。試合は advance で進めます（オフの判断待ちで止めるときは advance --stop-on decision）');
    const st0 = this.offState(H), k0 = st0.pending.filter(x => x.required).map(x => x.key), all0 = new Map(st0.pending.map(x => [x.key, x]));
    const maxDays = Math.max(1, Math.min(400, num(a.maxDays, 200))), nDays = a.days != null ? Math.max(0, Math.floor(num(a.days))) : null;
    let days = 0, reason = null, from = H._date(), notes = [], passed = [], lastEv = st0.event, dayFrom = (() => { try { return H.ev('tmNowDay')(H._N()); } catch (e) { return null; } })();
    const check = () => { const N = H._N(), S = N.S, st = this.offState(H), y = num(S.y), md = st.md;
      if (nDays != null && days >= nDays) return 'days';
      if (days > 0 && until === 'decision') { const nw = st.pending.filter(x => x.required && !k0.includes(x.key)); if (nw.length) return 'decision'; }
      const games = (() => { try { return (H.ev('hlDayGames')(N, H.G) || []).length; } catch (e) { return 0; } })(); /* 次の日に自分の球団の公式戦がある */
      if (/^md:/.test(until) && days > 0 && md === num(until.slice(3))) return 'md';
      if (/^event:/.test(until) && days > 0 && st.event.includes(until.slice(6)) && st.event !== st0.event) return 'event';
      if (/^\d{4}-/.test(until)) { const d = H._date(); if (!d || d > until) return 'date'; }
      /* 試合はここでは進めない：次の年のレギュラーシーズンの試合の日に来たら止める */
      if (S && num(S.done) === 0 && md >= 28 && md < 85 && games > 0) return 'opening'; /* まだ1試合もしていないシーズンで、次の日に公式戦がある */
      if (S && num(S.done) > 0 && num(S.done) < num(S.N)) return 'regular-season';
      return null; };
    while (days < maxDays) { reason = check(); if (reason) break; ts = ms(); H._act(); H.G.soloNextDay(); const mn = (H.G.morningNotes || []).map(x => typeof x === 'string' ? x : (x && (x.text || x.t)) || '').filter(Boolean); H.G.morningNotes = []; t.simulate += ms() - ts; days++;
      const dNow = H._date(); for (const s of mn) notes.push({ date: dNow, text: String(s).slice(0, 600) });
      const evNow = (() => { try { return this.offState(H).event; } catch (e) { return null; } })(); if (evNow && evNow !== lastEv) { passed.push({ date: dNow, event: evNow }); lastEv = evNow; }
      if (this.mode === 'canonical') { ts = ms(); fs.mkdirSync(this.P.work, { recursive: true }); const f = path.join(this.P.work, `off${days % 2}.json`); await this._settle(H); /* P7：advance と同じ（オフに試合の詳細ログはないので、ふだんは待つものがない） */ H.exportSave(f); H = null; this.release(); H = this.open(f); t.load += ms() - ts; } }
    if (!reason) reason = 'max-days';
    ts = ms(); const st = this.offState(H), keys = new Set(st.pending.map(x => x.key));
    const newDec = st.pending.filter(x => !all0.has(x.key)).map(x => ({ ...x, command: cmdFor(x) }));
    const gone = [...all0.values()].filter(x => !keys.has(x.key) && x.required).map(x => ({ key: x.key, title: x.title, whatHappened: x.ifNoAction }));
    const moves = (() => { try { const N = H._N(), my = H._myTeam(N), L = H.ev('offCfg')(N).regLog || [], d1 = H.ev('tmNowDay')(N); return L.filter(e => e[0] >= dayFrom && e[0] <= d1 && (e[3] === my || e[4] === my)).map(e => ({ date: H.ev('hlOffD')(e[0]), player: e[2], from: e[3], to: e[4], kind: e[5], event: e[6] })); } catch (e) { return []; } })();
    t.report += ms() - ts;
    const out = { phase: H._phase(H._N()), stopReason: reason, range: { from, to: H._date(), days }, passedEvents: passed, newDecisions: newDec, resolvedWithoutAction: gone, myMoves: moves, notes: notes.slice(-40), offseason: { ...this.offBrief(st), pending: st.pending.map(x => ({ ...x, command: cmdFor(x) })) }, warnings: gone.length ? [`期限までに操作しなかった判断が${gone.length}件あり、ゲームの決まった処理になった（resolvedWithoutAction）`] : [] };
    if (!days) return { ...out, changed: false, note: '進める日がなかった（停止条件にすでに当てはまる）。セーブは変えていない' };
    return this.finish(H, 'offseason', a, out, t);
  };
  // ---- 一覧（読取） ----
  P.offList = async function (what, a, t) { if (!what) throw new AdcError('BAD_ARGS', '一覧の種類がいります（draft・fa・compensation・renewal・posting・active-draft）'); let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); ts = ms(); const r = H.ev('hlOffList')(H._N(), what, { limit: a.limit != null ? num(a.limit) : 40, all: !!a.all }); t.report += ms() - ts; if (!r.ok) throw new AdcError(r.code || 'ERROR', r.error); delete r.ok; return { phase: H._phase(H._N()), list: what, ...r, readOnly: true }; };
  // ---- 操作（更新・確定） ----
  P.offAct = async function (a, t, cmd, orig) { orig = orig || a; /* 確定と request-id は、AIが渡した元の引数で（作り直した引数では request-id が落ちる） */ if (orig.dryRun) throw new AdcError('BAD_ARGS', '--dry-run は使えません（オフの操作は、ゲームの交渉の結果がその場で決まるので、確かめるだけはできない。一覧で条件を確かめてから操作する）');
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const N = H._N(), act = { ...a }; delete act._; for (const k of ['requestId', 'expectedRevision', 'save', 'json', 'pretty', 'mode']) delete act[k];
    for (const k of ['player']) if (act[k] != null) act[k] = this.offPid(H, act[k]);
    if (act.ids != null && act.type !== 'draft.board') act.ids = String(act.ids).split(',').map(s => s.trim()).filter(Boolean).map(s => this.offPid(H, s)).join(',');
    if (act.type === 'draft.board' && act.ids != null) act.ids = String(act.ids).split(',').map(s => s.trim()).filter(Boolean).map(s => this.offCand(H, s)).join(',');
    if (act.candidate != null) act.candidate = this.offCand(H, act.candidate);
    if (act.case != null && /^renew\./.test(act.type) && !/^ren:/.test(String(act.case))) { try { act.case = this.offPid(H, act.case); } catch (e) { } }
    const before = this.offKeys(H); ts = ms(); const r = H.ev('hlOffAct')(N, act); t.simulate += ms() - ts;
    if (!r.ok) throw new AdcError(r.code || 'REJECTED', r.error, r.detail ? clean(r.detail) : undefined);
    const st = this.offState(H); const out = { phase: H._phase(N), action: act.type, result: clean(r.result), offseason: { ...this.offBrief(st), pending: st.pending.map(x => ({ key: x.key, kind: x.kind, title: x.title, required: x.required, deadline: x.deadline })) }, resolvedKeys: before.filter(k => !st.pending.some(x => x.key === k)) };
    return this.finish(H, cmd, orig, out, t); };
  /* 応答に大きな内部の記録を出さない（形だけ整える） */
  function clean(v, depth = 0) { if (v == null || typeof v !== 'object') return v; if (depth > 3) return Array.isArray(v) ? `[${v.length}]` : '{…}'; if (Array.isArray(v)) return v.slice(0, 30).map(x => clean(x, depth + 1)); const o = {}; for (const [k, x] of Object.entries(v)) { if (['p', 'cands', 'A', 'W', 'ops', 'est'].includes(k) && depth > 0) continue; o[k] = clean(x, depth + 1); } return o; }
  P.offPid = function (H, q) { const N = H._N(); if (N.L.players[q]) return q; return this.findPlayer(H, q).id; };
  P.offCand = function (H, q) { const N = H._N(), L = H.ev('hlOffList')(N, 'draft', { limit: 400 }); if (!L.ok) throw new AdcError(L.code || 'ERROR', L.error); const C = L.candidates || []; if (C.some(c => c.id === q)) return q; const hit = C.filter(c => c.name && (c.name === q || c.name.replace(/\s/g, '').includes(String(q).replace(/\s/g, '')))); if (hit.length === 1) return hit[0].id; if (!hit.length) throw new AdcError('NO_PLAYER', `ドラフトの候補「${q}」はいません（draft --list）`); throw new AdcError('AMBIGUOUS', `ドラフトの候補「${q}」が${hit.length}人います`, { candidates: hit.slice(0, 10).map(c => ({ id: c.id, name: c.name, pos: c.posName, kind: c.kind })) }); };
  // ================= 種類ごとのコマンド =================
  const mk = (cmd, map) => async function (a, t) { for (const [flag, fn] of map) if (a[flag] != null && a[flag] !== false) return this.offAct({ ...fn(a), _: undefined }, t, cmd, a); return this.offList(CATS[cmd], a, t); };
  P.c_draft = mk('draft', [['investigate', a => ({ type: 'draft.investigate', candidate: a.investigate })], ['board', a => ({ type: 'draft.board', ids: a.board, picks: a.picks })], ['negotiate', a => ({ type: 'draft.negotiate', candidate: a.negotiate, bonus: a.bonus })]]);
  P.c_fa = mk('fa', [['stay', a => ({ type: 'fa.stay', player: a.stay, salary: a.salary, years: a.years })], ['offer', a => ({ type: 'fa.offer', player: a.offer, salary: a.salary, years: a.years })], ['withdraw', a => ({ type: 'fa.withdraw', player: a.withdraw })]]);
  P.c_compensation = mk('compensation', [['protect', a => ({ type: 'comp.protect', case: a.protect, ids: a.ids })], ['select', a => ({ type: 'comp.select', case: a.select, choice: a.choice, player: a.player })]]);
  P.c_contract = mk('contract', [['autoAll', a => ({ type: 'renew.auto', all: true })], ['offerAll', a => ({ type: 'renew.offerAll' })], ['offer', a => ({ type: 'renew.offer', case: a.offer, salary: a.salary, years: a.years, incentive: !!a.incentive, consent: !!a.consent })], ['auto', a => ({ type: 'renew.auto', case: a.auto })], ['approve', a => ({ type: 'renew.approve', case: a.approve })], ['arbitration', a => ({ type: 'renew.arbitration', case: a.arbitration })]]);
  P.c_posting = mk('posting', [['approve', a => ({ type: 'posting.decide', case: a.approve, approve: true, reason: a.reason })], ['reject', a => ({ type: 'posting.decide', case: a.reject, approve: false, reason: a.reason })], ['backOffer', a => ({ type: 'back.offer', player: a.backOffer, salary: a.salary, years: a.years })]]);
  P.c_activeDraft = mk('active-draft', [['submit', a => ({ type: 'adraft.submit', ids: a.submit })], ['auto', a => ({ type: 'adraft.auto' })], ['withdraw', a => ({ type: 'adraft.withdraw' })], ['pref', a => ({ type: 'adraft.pref', ids: a.pref })], ['round2', a => ({ type: 'adraft.round2', on: a.round2 })]]);
  P['c_active-draft'] = P.c_activeDraft;
  Object.assign(HELP.commands, {
    offseason: 'status（判断待ちの一覧と期限・何もしないとどうなるか）｜advance [--until decision|opening|md:N|event:名前|YYYY-MM-DD] [--days N]（既定：新しい判断待ちが出たところで止まる。ポストシーズン・表彰・年度の切り替え・キャンプも進む。試合のある次のシーズンの開幕の前で止まる）｜list 種類｜act --type 操作 ...',
    draft: '[--list]（候補・推定・ボード・指名・交渉）｜--investigate 候補｜--board 候補,候補,... [--picks N]｜--negotiate 候補 [--bonus 円]',
    fa: '[--list]｜--stay 選手 --salary 円 --years N（自分の球団のFA資格者への残留条件）｜--offer 選手 --salary 円 --years N（宣言した選手への提示）｜--withdraw 選手',
    compensation: '[--list]｜--protect 案件 [--ids 選手,...]（プロテクト名簿）｜--select 案件 --choice money|pick|player [--player 選手]（人的補償）',
    contract: '[--list] [--all]｜--offer 案件か選手 [--salary 円] [--years N] [--incentive] [--consent]｜--auto 案件か選手｜--auto-all（GMに任せる）｜--offer-all（全員に査定案）｜--approve 案件｜--arbitration 案件',
    posting: '[--list]｜--approve 案件｜--reject 案件 [--reason 文]｜--back-offer 選手 --salary 円 --years N（帰国する選手）',
    'active-draft': '[--list]｜--submit 選手,選手｜--auto（AIの案）｜--withdraw｜--pref 選手,選手,...（指名の希望の順）｜--round2 on|off'
  });
  HELP.commands.advance += '｜--stop-on decision（新しいオフの判断待ち：シーズン中のドラフトの指名ボードなど）';
};
