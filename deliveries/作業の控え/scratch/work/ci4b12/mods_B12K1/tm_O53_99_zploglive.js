// ---------------------------------------------------------------------------------------------
// 修正51-2：試合采配の試合の「一球の記録」（N.plog）と「被本塁打の記録」（N.hrp）に、試合ID・ホーム・ビジター・日を付ける。
//  ・試合采配の試合は playGame の外で進むので、そのあいだ TM_CUR が無い。一球の記録は試合の ID を「年-?-区切りの番号」、
//    ホーム・ビジター・日を null にしていた（球団・相手・月の絞り込みに入らない）。被本塁打の記録は ID を「年-区切りの番号-打つ球団-守る球団」にしていた。
//  ・その日の終わりに TM が本当の試合ID を決めて tmAfterGame（live＝真）を呼ぶ。そのあとで、その試合の記録の ID・ホーム・ビジター・日だけを付けなおす。
//  ・前の版のセーブに残った仮の ID は、毎日の処理（kmDaily）のあとに、その年の確定した試合采配の試合（S.tm.games の live）から付けなおす。前の年の分は付けなおさない。
//  ・試合・乱数・判断・記録の中身（球・打席・第3段.1 の足した4文字）・ヘッドレスの答え・画面は変えない。セーブに新しいキーを足さない。
// ---------------------------------------------------------------------------------------------
// gid：本当の試合ID。Gm：S.tm.games[gid]（{ d, k, r, h, a, live, f }）。付けなおした数を返す
function plogLvRelabel(N, S, gid, Gm) {
  if (!N || !S || !gid || !isObj(Gm) || Gm.k !== 'R' || !Gm.live || !Gm.h || !Gm.a) return 0;
  const y = num(S.y), r = num(Gm.r), tmp = `${y}-?-${r}`; let n = 0;
  const L = isObj(N.plog) && isObj(N.plog.y) ? N.plog.y[String(y)] : null;
  if (isObj(L) && Array.isArray(L.g) && !L.g.some(G => G && G.g === gid)) {
    const hit = []; L.g.forEach((G, i) => { if (G && G.g === tmp && G.h == null && G.a == null) hit.push(i); });
    if (hit.length === 1) {
      const G = L.g[hit[0]]; G.g = String(gid); G.d = Gm.d != null ? Gm.d : null; G.h = Gm.h; G.a = Gm.a; n++;
      if (hit[0] === 0 && isObj(L.on) && L.on.day == null && G.d != null) L.on.day = G.d;
      try { if (typeof PLOG_CACHE !== 'undefined') PLOG_CACHE.delete(String(y)); } catch (e) { }
    }
  }
  const H = isObj(N.hrp) && isObj(N.hrp.y) ? N.hrp.y[String(y)] : null;
  if (isObj(H) && Array.isArray(H.r)) {
    const k1 = `${y}-${r}-${Gm.h}-${Gm.a}`, k2 = `${y}-${r}-${Gm.a}-${Gm.h}`;
    for (const rec of H.r) if (Array.isArray(rec) && (rec[0] === k1 || rec[0] === k2)) { rec[0] = String(gid); n++; }
  }
  return n;
}
// 前の版のセーブ：その年に仮の ID があれば、確定した試合采配の試合（区切りに1つだけのもの）から付けなおす。付けなおした数を返す
function plogLvRepair(N) {
  const S = N && N.S; if (!S || !isObj(S.tm) || S.tm.y !== S.y || !isObj(S.tm.games)) return 0;
  const y = num(S.y), pre = `${y}-?-`, L = isObj(N.plog) && isObj(N.plog.y) ? N.plog.y[String(y)] : null, H = isObj(N.hrp) && isObj(N.hrp.y) ? N.hrp.y[String(y)] : null;
  const hasP = isObj(L) && Array.isArray(L.g) && L.g.some(G => G && typeof G.g === 'string' && G.g.startsWith(pre));
  const hasH = isObj(H) && Array.isArray(H.r) && H.r.some(rec => { if (!Array.isArray(rec) || typeof rec[0] !== 'string') return false; const m = rec[0].split('-'); return m.length === 4 && m[0] === String(y) && /^\d+$/.test(m[1]); });
  if (!hasP && !hasH) return 0;
  const byR = new Map();
  for (const gid of Object.keys(S.tm.games)) { const Gm = S.tm.games[gid]; if (isObj(Gm) && Gm.k === 'R' && Gm.live && Gm.f) { const r = num(Gm.r); if (!byR.has(r)) byR.set(r, []); byR.get(r).push(gid); } }
  let n = 0; for (const [, ids] of byR) if (ids.length === 1) n += plogLvRelabel(N, S, ids[0], S.tm.games[ids[0]]);
  return n;
}
/* 試合采配の試合が確定したとき（TM の関数が preRes のときに live＝真で呼ぶ） */
{ const _af = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) {
  const ret = _af.apply(this, arguments);
  try { if (live && cur && cur.kind === 'R' && N && S && cur.gid) { const Z = typeof tmSeason === 'function' ? tmSeason(N) : null, Gm = Z && isObj(Z.games) ? Z.games[cur.gid] : null; if (Gm && Gm.live) plogLvRelabel(N, S, cur.gid, Gm); } } catch (e) { console.error('[plog] live label', e); }
  return ret;
}; }
/* 毎日：前の版で残った仮の ID */
{ const _kd = kmDaily; kmDaily = function (g) { const r = _kd.apply(this, arguments); try { const N = (g && g.state && g.state.npb) || CUR_N; if (N && N.L && N.S) plogLvRepair(N); } catch (e) { console.error('[plog] live repair', e); } return r; }; }
