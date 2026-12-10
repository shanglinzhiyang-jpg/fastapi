/* ==== 納品125：シーズン途中の自由契約・契約解除（監督の球団） — tm_O53_99_zzzmrel.js ====
 * ・前からある「ウエイバーに公示する（契約を解除）」（7日の受付、請求がなければ自由契約）はそのまま残す。
 * ・足すもの：
 *   1) 自由契約（すぐに）：ウエイバーを通さず、すぐに支配下からはずす。自由契約の選手の名簿（P2.rel）に入る。
 *   2) 契約解除：契約をここで終える。外国人は退団して帰国（自由契約の名簿には入れない）。日本人は自由契約の名簿に入る（理由は「契約解除」）。
 *   どちらも：来季以降の契約の年度は取り消す（記録を残す）。今季の年俸は契約どおり球団が払う扱い（台帳の今季の分は変えない）。
 *   一軍が13人を下まわったら二軍から上げる（trFix）。打順・先発の順番・抑え・中継ぎから外す（trFixMine）。
 * ・乱数を引かない。前からある関数は中身を変えない（外から足すだけ）。セーブの形は前からある入れ物（取引台帳・P2.rel・契約台帳・p.relFrom/relY）だけを使う。
 * ・ヘッドレス：rosterAction({type:'release.free'|'release.terminate', player}) で同じ処理を呼べる。
 */
{
  const MREL_VER = 1;
  const nm = (N, id) => { try { return tmName(N, id); } catch (e) { const p = N.L.players[id]; return p ? shortName(p) : id; } };
  // 選べるか
  function mrelCheck(N, id) {
    const my = tmMyTeam(N), p = N.L.players[id];
    if (!N || !N.S) return 'シーズンのデータがない';
    if (!my) return '監督の球団がない';
    if (!p || p.team !== my || id === 'ME') return '自分の球団の選手ではない';
    const T = N.L.teams[my]; if (![...T.bat, ...T.pit, ...(T.fb || []), ...(T.fp || [])].includes(id)) return '自分の球団の名簿にいない';
    try { if (Object.values(offP2(N).wv).some(w => w.pid === id && w.st === '受付中')) return 'ウエイバーの受付中（締切で決まる）'; } catch (e) { }
    return null;
  }
  // 来季以降の契約の年度を取り消す（今季の分は残す）
  function mrelCon(N, id, y, why) {
    let cut = [];
    try { const o = offConStore(N), c = o.con[id]; if (c && c.yrs) { cut = Object.keys(c.yrs).filter(k => +k > y); for (const k of cut) delete c.yrs[k]; c.leave = { y, why, d: tmNowDay(N) }; c.hist = Array.isArray(c.hist) ? c.hist : []; c.hist.push({ y, d: tmNowDay(N), t: why + (cut.length ? `（${cut.join('・')}年の契約を取り消し）` : '') }); } } catch (e) { }
    return cut.map(Number);
  }
  // 本体：how = 'free'（自由契約）｜'term'（契約解除）
  function mrelDo(N, id, how) {
    const err = mrelCheck(N, id); if (err) return { ok: false, why: err };
    const S = N.S, y = num(S.y), my = tmMyTeam(N), p = N.L.players[id], d = tmNowDay(N), name = nm(N, id);
    const term = how === 'term', fr = !!p.fr, wasAct = N.L.teams[my].bat.includes(id) || N.L.teams[my].pit.includes(id);
    const type = term ? '契約解除' : '自由契約';
    const why = term ? (fr ? `契約解除（シーズン途中・退団して帰国）` : `契約解除（シーズン途中）`) : `自由契約（シーズン途中・ウエイバーを通さない）`;
    const notice = term ? `【契約解除】${TEAM[my].short}が${name}との契約を解除${fr ? '（退団して帰国）' : ''}` : `【自由契約】${TEAM[my].short}が${name}を自由契約に`;
    const tx = offTxCommit(N, { id: `mrel:${how}:${d}:${id}`, type, moves: [{ pid: id, from: my, to: null }], why, notice });
    if (!tx.ok) return { ok: false, why: (tx.err || ['確定できなかった']).join('・') };
    p.relFrom = my; p.relY = y;
    try { pHist(p, y, term ? `${TEAM[my].short}と契約解除${fr ? '（帰国）' : ''}` : `${TEAM[my].short}を自由契約`); } catch (e) { }
    const cut = mrelCon(N, id, y, type);
    try { const P2 = offP2(N); P2.rel[id] = { y, from: my, notice: d, free: d, st: term && fr ? '退団（外国人）' : '自由契約', why: [why], by: '監督（シーズン途中）', intent: term && fr ? '帰国' : '現役続行', n: shortName(p), age: num(p.age), pos: p.pos, offers: {}, tryout: null, mrel: MREL_VER, how }; } catch (e) { }
    // 一軍の人数・外国人枠・打順と投手の役割の後始末（トレードと同じ関数）
    let fixed = null;
    try { const T = N.L.teams[my], b0 = new Set([...T.bat, ...T.pit]); trFix(N, my); if (N.mgr && N.mgr.team === my) trFixMine(N); const up = [...T.bat, ...T.pit].filter(x => !b0.has(x)); fixed = up.map(x => nm(N, x)); if (up.length) kmLog(N, `${name}の${type}で一軍に昇格：${fixed.join('、')}`); } catch (e) { }
    try { kmLog(N, `${name}を${type}（${tmDayLabel(d)}）`); } catch (e) { }
    return { ok: true, id: tx.id, type, name, foreign: fr, wasActive: wasAct, contractCut: cut, promoted: fixed || [] };
  }
  // 画面：選手を選ぶ → する事を選ぶ → 確かめる
  function mrelLine(N, id) {
    const p = N.L.players[id]; let sal = '';
    try { const c = offConStore(N).con[id], y = num(N.S.y); if (c && c.yrs && c.yrs[y] && c.yrs[y].sal != null) { const rest = Object.keys(c.yrs).filter(k => +k > y).length; sal = `${manEn(c.yrs[y].sal)}${rest ? `・あと${rest}年` : ''}`; } } catch (e) { }
    return { label: `${nm(N, id)}（${num(p.age)}歳・${POSN[p.pos] || ''}${p.fr ? '・外国人' : ''}）`, right: sal };
  }
  async function mrelFlow(sc, N) {
    const groups = [['一軍の野手', T => T.bat], ['一軍の投手', T => T.pit], ['二軍の野手', T => T.fb || []], ['二軍の投手', T => T.fp || []], ['外国人', T => [...T.bat, ...T.pit, ...(T.fb || []), ...(T.fp || [])].filter(id => N.L.players[id] && N.L.players[id].fr)]];
    for (let guard = 0; guard < 40; guard++) {
      const my = tmMyTeam(N), T = my && N.L.teams[my]; if (!T) return;
      const g = await sc.pick('シーズン途中の自由契約・契約解除', groups.map(([l, f]) => ({ label: l, right: `${f(T).filter(id => id !== 'ME' && N.L.players[id]).length}人` })).concat([{ label: 'もどる' }]));
      if (g == null || g < 0 || g >= groups.length) return;
      const L = groups[g][1](T).filter(id => id !== 'ME' && N.L.players[id]).sort((a, b) => ovrOf(N.L.players[a]) - ovrOf(N.L.players[b]));
      if (!L.length) { await sc.info(groups[g][0], 'この区分に選手がいない。'); continue; }
      const k = await sc.pick(`${groups[g][0]}（力の低い順）`, L.map(id => mrelLine(N, id)).concat([{ label: 'もどる' }]));
      if (k == null || k < 0 || k >= L.length) continue;
      const id = L[k], p = N.L.players[id], e0 = mrelCheck(N, id); if (e0) { await sc.info('自由契約・契約解除', e0); continue; }
      const ops = [
        ['自由契約（すぐに）', 'ウエイバーを通さず、すぐに名簿からはずす。自由契約の選手になる', 'free'],
        ['ウエイバーに公示する', '7日の受付。請求があれば優先順の球団へ（契約を引き継ぐ）、なければ自由契約', 'wv'],
        ['契約解除', p.fr ? '契約をここで終え、退団して帰国する' : '契約をここで終え、自由契約の選手になる', 'term'],
      ];
      const ln = mrelLine(N, id), info = `${ln.label}${ln.right ? `\n今季の年俸 ${ln.right}` : ''}`;
      const j = await sc.pick(`${nm(N, id)}をどうするか`, ops.map(o => ({ label: o[0] })).concat([{ label: 'やめる' }]), { note: `${info}\n\n${ops.map(o => `・${o[0]}：${o[1]}`).join('\n')}` });
      if (j == null || j < 0 || j >= ops.length) continue;
      const op = ops[j];
      const c = await sc.pick(`${op[0]}：${nm(N, id)}`, [{ label: '決める' }, { label: 'やめる' }], { note: `${info}\n\n${op[1]}。${op[2] === 'wv' ? '' : '\n来季以降の契約の年度は取り消す。今季の年俸は契約どおり払う。'}` });
      if (c !== 0) continue;
      if (op[2] === 'wv') { const r = offWaiver(N, my, id); await sc.info('ウエイバー', r.ok ? `公示した（受付 ${tmDayLabel(r.case.due)}まで）。請求があれば優先順の球団へ移り、なければ自由契約。` : r.why); continue; }
      const r = mrelDo(N, id, op[2]);
      if (!r.ok) { await sc.info(op[0], r.why); continue; }
      const lines = [`${r.name}を${r.type}にした。`];
      if (r.contractCut.length) lines.push(`${r.contractCut.join('・')}年の契約は取り消した。今季の年俸は契約どおり払う。`); else lines.push('今季の年俸は契約どおり払う。');
      if (r.promoted.length) lines.push(`一軍に上げた：${r.promoted.join('、')}`);
      if (op[2] === 'term' && r.foreign) lines.push('退団して帰国する（自由契約の選手の名簿には入らない）。'); else lines.push('自由契約の選手の名簿に入った（獲得はオフの市場の規則のとおり）。');
      await sc.info(r.type, lines.join('\n'));
    }
  }
  // 編成センターに入口を足す
  { const _hiM = tmHubItems; tmHubItems = function (sc, g, N) { const L = _hiM.apply(this, arguments); try { const it = L.find(x => x.lab === '編成センター'); if (it) it.extra = (it.extra || []).concat([['シーズン途中の自由契約・契約解除', () => mrelFlow(sc, N)]]); } catch (e) { } return L; }; }
  // ヘッドレス：rosterAction({type:'release.free'|'release.terminate', player})
  if (typeof hlRosAct === 'function') { const _ra = hlRosAct; hlRosAct = function (N, a) { const t = a && a.type; if (t === 'release.free' || t === 'release.terminate') { const r = mrelDo(N, a.player, t === 'release.free' ? 'free' : 'term'); return r.ok ? { ok: true, result: r } : { ok: false, code: 'REJECTED', error: r.why, detail: r }; } return _ra.apply(this, arguments); }; }
  if (typeof window !== 'undefined') window.__mrel = { ver: MREL_VER, check: mrelCheck, run: mrelDo, flow: mrelFlow };
  else if (typeof globalThis !== 'undefined') globalThis.__mrel = { ver: MREL_VER, check: mrelCheck, run: mrelDo, flow: mrelFlow };
}
