/* ==== チーム特性「固定打順」（2004巨人の1〜8番・1985/1987阪神のクリーンナップ）— tm_O53_99_zzlnp.js ==== */
// ---------------------------------------------------------------------------------------------
// ・その年のその球団を、あなたが監督として操作していないとき（CPUの監督のとき）だけ働く。
// ・2004巨人：1仁志 2清水 3ローズ 4小久保 5高橋由伸 6ペタジーニ 7阿部 8二岡（DHのときは9番にDH）。
//   不振が続く（調子 S.fm が -0.2 以下の試合が5試合つづく）選手は、下位（8番のほう）に下げる。調子が -0.1 より上にもどれば元の打順へ。
//   不振の選手が3人以上いるときは、CPUの監督のふだんの組み方（通常）にもどす。
// ・1985/1987阪神：3バース 4掛布 5岡田。不振でも変えない。ほかの打順はCPUの監督の組み方のまま。
// ・固定の選手は、けが・二軍でなければスタメンに入れる（同じ守備位置の選手と入れかえる）。巨人の「通常」のときは入れかえない。
// ・エンジンの mgrPrep・mgrLineup を外から包む（中は変えない）。乱数は使わない。
// ・設定（球場・リーグ設定のいちばん下）で3つをそれぞれオン・オフ（初期設定はすべてオン）。記録は tmLeague(N).lnp（年ごと）。
// ---------------------------------------------------------------------------------------------
const LNP_DEF = [
  { k: 'g2004', tid: 'G', y: 2004, kk: 'G2004', slump: true, slots: ['仁志敏久', '清水隆行', 'ローズ', '小久保裕紀', '高橋由伸', 'ペタジーニ', '阿部慎之助', '二岡智宏'], nm: '2004年巨人：1〜8番を固定' },
  { k: 't1985', tid: 'T', y: 1985, kk: 'T1985', slump: false, slots: [null, null, 'バース', '掛布雅之', '岡田彰布'], nm: '1985年阪神：3バース・4掛布・5岡田' },
  { k: 't1987', tid: 'T', y: 1987, kk: 'T1987', slump: false, slots: [null, null, 'バース', '掛布雅之', '岡田彰布'], nm: '1987年阪神：3バース・4掛布・5岡田' },
];
const LNP_SL = { bad: -0.2, ok: -0.1, run: 5, normal: 3 };
const LNP_CNT = { apply: 0, force: 0, moved: 0, normal: 0, short: 0, noteDrop: 0 };
let LNP_CUR = null;
function lnpYear(tid) { const t = TEAMS.find(x => x.id === tid); return t ? num(t.ry) : 0; }
function lnpDefOf(tid) { return LNP_DEF.find(d => d.tid === tid && lnpYear(tid) === d.y) || null; }
function lnpCfg(N) { const c = npbCfg(N); c.lnp = isObj(c.lnp) ? c.lnp : {}; return c.lnp; }
function lnpOnK(N, k) { return !!N && lnpCfg(N)[k] !== 'off'; }
function lnpStore(N, S) { const Z = tmLeague(N); Z.lnp = isObj(Z.lnp) ? Z.lnp : {}; if (S && Z.lnp.y !== num(S.y)) { Z.lnp.y = num(S.y); Z.lnp.c = {}; } Z.lnp.c = isObj(Z.lnp.c) ? Z.lnp.c : {}; return Z.lnp; }
function lnpName(p) { const k = p && String(p.kkey || ''); return k ? k.slice(k.lastIndexOf('|') + 1) : ''; }
function lnpIs(d, p) { const k = p && String(p.kkey || ''); return !!k && k.startsWith(d.kk + '|'); }
function lnpAct(N, tid) { const d = lnpDefOf(tid); if (!d || !N || tid === tmMyTeam(N) || !lnpOnK(N, d.k)) return null; return d; }
// 不振の選手（巨人）。返り値：{ slump: [名前], normal: 真偽 }
function lnpSlump(N, S, d) {
  if (!d.slump) return { slump: [], normal: false };
  const c = lnpStore(N, S).c, sl = d.slots.filter(n => n && num(c[n]) >= LNP_SL.run);
  return { slump: sl, normal: sl.length >= LNP_SL.normal };
}
// mgrLineup の結果を固定打順にする
function lnpApply(C, bats, LU) {
  const { N, S, d, nm } = C, sw = lnpSlump(N, S, d), notes = LU.notes || (LU.notes = []), swapped = [];
  if (sw.normal) { LNP_CNT.normal++; if (notes.length < 4) notes.push(`不振の選手が${sw.slump.length}人いるため、ふだんの打順に戻した`); return LU; }
  const starters = LU.starters.slice(), pos = Object.assign({}, LU.pos), byName = n => bats.find(p => lnpIs(d, p) && lnpName(p) === n), fixedP = new Set();
  for (const n of d.slots) { const p = n && byName(n); if (p) fixedP.add(p); }
  // ① 固定の選手をスタメンに（同じ守備位置の、固定でない選手と入れかえる）
  for (const f of fixedP) {
    if (starters.includes(f)) continue;
    const ps = f.pos === 'DH' ? '1B' : f.pos, i = starters.findIndex(x => pos[x.id] === ps && !fixedP.has(x));
    if (i < 0) continue;
    const x = starters[i]; starters[i] = f; pos[f.id] = ps; delete pos[x.id]; swapped.push(f, x); LNP_CNT.force++;
  }
  // ② 打順
  let slots = d.slots.slice();
  if (sw.slump.length) {
    const keep = slots.filter(n => !sw.slump.includes(n)); slots = keep.concat(sw.slump);
    const mv = sw.slump.filter(n => slots.indexOf(n) !== d.slots.indexOf(n) && byName(n)); // すでに8番の選手は動かない（メモも書かない）
    if (mv.length) { LNP_CNT.moved++; if (notes.length < 4) notes.push(`不振の${mv.map(n => nm(byName(n))).join('・')}を下位に下げた`); }
  }
  const order0 = LU.order.filter(p => starters.includes(p)); for (const p of starters) if (!order0.includes(p)) order0.push(p);
  const L = new Array(starters.length).fill(null), used = new Set();
  // ③ 采配のメモ：打順を変えたので、もう正しくないメモ（「〜を2番に」など）と、入れかえた選手のメモを消す（ないことは書かない）
  const nmS = p => { try { return nm(p); } catch (e) { return ''; } };
  const keepNote = (t, L) => { const s = String(t);
    for (const p of swapped) { const q = nmS(p); if (q && s.includes(q)) return false; }
    const m = s.match(/([1-9])番/); if (!m) return true; const p = L.find(q => { const z = nmS(q); return z && s.includes(z); }); return !p || L[+m[1] - 1] === p; };
  slots.forEach((n, i) => { const p = n && byName(n); if (p && i < L.length && starters.includes(p)) { L[i] = p; used.add(p); } else if (n) LNP_CNT.short++; });
  const rest = order0.filter(p => !used.has(p)); for (let i = 0; i < L.length; i++) if (!L[i]) L[i] = rest.shift();
  LNP_CNT.apply++;
  const order = L.filter(Boolean), mine = notes.filter(t => /^不振の.*下位に下げた$/.test(String(t))), kept = notes.filter(t => mine.includes(t) || keepNote(t, order));
  LNP_CNT.noteDrop += notes.length - kept.length;
  if (kept.length < 4) kept.push(`球団の固定打順（${d.nm.split('：')[0]}）`);
  return { starters, pos, order, notes: kept };
}
if (typeof mgrPrep === 'function' && typeof mgrLineup === 'function') {
  const _pp = mgrPrep; mgrPrep = function (ctx, tid, dh, opt) {
    let d = null; try { d = ctx && ctx.N && ctx.S ? lnpAct(ctx.N, tid) : null; } catch (e) { d = null; }
    if (!d) return _pp.apply(this, arguments);
    const prev = LNP_CUR; LNP_CUR = { N: ctx.N, S: ctx.S, d, tid };
    try { return _pp.apply(this, arguments); } finally { LNP_CUR = prev; }
  };
  const _ml = mgrLineup; mgrLineup = function (N, S, bats, dh, o) {
    const LU = _ml.apply(this, arguments), C = LNP_CUR;
    if (!C || !LU) return LU;
    try { LNP_CUR = null; return lnpApply(Object.assign({ nm: (o && o.nm) || (p => shortName(p)) }, C), bats, LU); } catch (e) { console.error('[lnp]', e); return LU; } finally { LNP_CUR = C; }
  };
}
// 試合のあと：巨人の固定の選手の不振を数える（公式戦だけ）
if (typeof tmAfterGame === 'function') {
  const _ag = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) {
    try {
      if (N && S && cur && cur.kind === 'R') for (const tid of [cur.h, cur.a]) {
        const d = lnpAct(N, tid); if (!d || !d.slump) continue;
        const c = lnpStore(N, S).c, T = N.L.teams[tid], fmv = isObj(S.fm) ? S.fm : {};
        for (const n of d.slots) { if (!n) continue; const id = (T.bat || []).find(i => { const p = N.L.players[i]; return p && lnpIs(d, p) && lnpName(p) === n; }); if (!id) continue;
          const f = num(fmv[id]); if (f <= LNP_SL.bad) c[n] = num(c[n]) + 1; else if (f > LNP_SL.ok) c[n] = 0; }
      }
    } catch (e) { console.error('[lnp] after', e); }
    return _ag.apply(this, arguments);
  };
}
// ---- 設定（球場・リーグ設定のいちばん下） ----
function lnpLabel(N) { const on = LNP_DEF.filter(d => lnpOnK(N, d.k)).length; return on === LNP_DEF.length ? 'あり' : on ? `${on}/${LNP_DEF.length}` : 'なし'; }
function lnpStatus(N, d) {
  if (lnpYear(d.tid) !== d.y) return `対象外（${d.y}年でない）`; if (d.tid === tmMyTeam(N)) return 'あなたの球団なので働かない';
  if (!lnpOnK(N, d.k)) return 'なし'; if (!d.slump || !N.S) return '固定';
  const sw = lnpSlump(N, N.S, d); return sw.normal ? `通常の打順（不振${sw.slump.length}人）` : sw.slump.length ? `不振で下位：${sw.slump.join('・')}` : '固定';
}
async function lnpMenu(sc, N) {
  for (;;) {
    const items = LNP_DEF.map(d => ({ label: d.nm, right: lnpYear(d.tid) !== d.y ? `対象外（${d.y}年でない）` : lnpOnK(N, d.k) ? 'あり' : 'なし' }));
    items.push({ label: 'すべてあり（初期設定）' }, { label: 'すべてなし' });
    const note = `CPUの監督のときだけ働く（あなたの球団には働かない）。巨人は不振が5試合つづく選手を下位に、不振が3人以上なら通常の打順に。阪神は不振でも変えない。\n${LNP_DEF.map(d => `・${d.nm}：${lnpStatus(N, d)}`).join('\n')}`;
    const j = await sc.pick('チーム特性：固定打順', items, { note });
    if (j < 0 || j == null) return;
    const C = lnpCfg(N);
    if (j < LNP_DEF.length) { const d = LNP_DEF[j]; C[d.k] = lnpOnK(N, d.k) ? 'off' : 'on'; sc.say(`${d.nm}：${C[d.k] === 'off' ? 'なし' : 'あり'}`); }
    else if (j === LNP_DEF.length) { for (const d of LNP_DEF) C[d.k] = 'on'; sc.say('固定打順：すべてあり'); }
    else { for (const d of LNP_DEF) C[d.k] = 'off'; sc.say('固定打順：すべてなし'); }
  }
}
{ const _sm = npbStadiumMenu; npbStadiumMenu = async function (sc, g, N) {
  if (!sc || typeof sc.pick !== 'function') return _sm.apply(this, arguments);
  const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), op = sc.pick;
  sc.pick = async function (title, items, o) {
    if (title === '球場・リーグ設定' && Array.isArray(items)) {
      const it = items.concat([{ label: 'チーム特性：固定打順', right: lnpLabel(N) }]), k = await op.call(this, title, it, o);
      if (k === it.length - 1) { try { await lnpMenu(sc, N); } catch (e) { console.error('[lnp] menu', e); } }
      return k;
    }
    return op.apply(this, arguments);
  };
  try { return await _sm.apply(this, arguments); } finally { if (own) sc.pick = op; else delete sc.pick; }
}; }
if (typeof window !== 'undefined') window.__lnp = { cnt: LNP_CNT, defs: LNP_DEF, sl: LNP_SL, cfg: N => lnpCfg(N), store: N => lnpStore(N, N.S), status: (N, k) => lnpStatus(N, LNP_DEF.find(d => d.k === k)) };
