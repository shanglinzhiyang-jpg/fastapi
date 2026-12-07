  // ---- 1球の記録を作る（元の leadCommit を呼ぶ前。評価に実投球・結果は使わない） ----
  const idOf = (a, nT) => a && Number.isInteger(a.j) && Number.isInteger(a.z) && a.j >= 0 && a.j < nT && a.z >= 0 && a.z < 13 ? a.j * 13 + a.z : -1;
  const kindOf = st => { try { const c = typeof TM_CUR !== 'undefined' ? TM_CUR : null; const k = (c && c.kind) || (st && st.ctx && st.ctx.kind); return k == null || k === '' ? '?' : String(k); } catch (e) { return '?'; } };
  const before = (st, d, policy) => {
    const g = st && st.g; if (!g || typeof g !== 'object') return null;
    if (g === ST.lastLegacy) return null;                       // M8：legacy の試合は WeakMap に入れない
    let G = ST.gm.get(g);
    if (!G) {
      const N = st.ctx && st.ctx.N;
      if (!N || typeof N !== 'object') {                        // M5：N の無い試合（二軍など）は計算しない。読みこんでいるセーブが shadow のときに数える
        if (ST.curMode === 'shadow') { const k = kindOf(st); ST.sum.noN++; ST.sum.noNKind[k] = (ST.sum.noNKind[k] || 0) + 1; }
        return null;
      }
      bind(N);                                                   // M2：別のセーブの記録なら消す
      const m = ci4mModeOf(N); ST.curMode = m.mode;
      if (!m.ok) { const e = new Error('CI4_MODE：' + m.err); e.ci4Stop = true; throw e; }
      if (m.mode !== 'shadow') { ST.lastLegacy = g; return null; }
      const fin = g.final, cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null, S = st.ctx.S;
      const gk = fin && fin.key != null && fin.key !== '' ? 'k:' + String(fin.key) : cur && cur.gid ? 'g:' + String(cur.gid) : 's:' + (++ST.gseq);
      G = { mode: 'shadow', gk, kind: kindOf(st), gid: cur && cur.gid ? String(cur.gid) : null, y: S ? nm(S.y, null) : null };
      ST.gm.set(g, G);
      const dropped = ST.gk.get(gk) ? dropGame(gk) : 0;          // M4：作りなおし
      if (!dropped) ST.sum.games++;
      if (!ST.since) ST.since = { y: G.y, gid: G.gid || gk };
    }
    if (G.mode !== 'shadow') return null;
    ST.sum.seen++;
    const t0 = now(), v = view(st, d, policy), R = evaluate(v), t1 = now(), nT = v.types.length;
    const req = d && d.audit && Number.isInteger(d.audit.requested) && d.audit.requested >= 0 && d.audit.requested < R.N ? d.audit.requested : -1;
    const ini = idOf(d && d.initial, nT), agr = idOf(d && d.agreed, nT), manual = !!(d && d.source === 'M'), cons = !manual && !!v.cons;
    const cand = id => id < 0 ? null : { t: v.types[(id / 13) | 0], z: id % 13, c: r5(R.q2[id] - R.re0) };
    const Eb = R.E[(R.best / 13) | 0], Db = distOf(Eb, R.best % 13);
    let ball = 0; for (let q = 9; q < 13; q++) ball += Db[q];
    const n = nm(st.cnt && st.cnt.n, 0) + 1, us = t0 != null && t1 != null ? Math.max(0, Math.round((t1 - t0) * 1000)) : null;
    const key = d && d.audit && d.audit.id != null && d.audit.id !== '' ? 'a:' + String(d.audit.id) : ['x', G.gk, nm(st.pa, ''), n, st.cid || '', st.p ? st.p.id : '', st.b ? st.b.id : ''].join(':');
    return { G, key, us,
      x: { manual, cons, req, best: R.best, best1: R.best1, agr, dq: req >= 0 ? R.q2[req] - R.q2[R.best] : 0, dqA: agr >= 0 ? R.q2[agr] - R.q2[R.best] : 0, nodes: R.nodes, us },
      rec: { y: G.y, gid: G.gid || G.gk, kind: G.kind, key, inn: nm(st.inn, null), bot: st.bottom ? 1 : 0, pa: nm(st.pa, null), n, b: v.b, s: v.s, outs: v.outs, bit: v.bit,
        pit: st.p ? st.p.id : null, bat: st.b ? st.b.id : null, cat: st.cid || null, re0: r5(R.re0),
        best: cand(R.best), best1: cand(R.best1), req: cand(req), ini: cand(ini), agr: cand(agr), src: d ? d.source || null : null, rej: d ? nm(d.rejects, 0) : 0,
        dq: req >= 0 ? r5(R.q2[req] - R.q2[R.best]) : null, dqAgr: agr >= 0 ? r5(R.q2[agr] - R.q2[R.best]) : null,
        react: { best: reactOf(R.A0, R.best).map(r5), req: req >= 0 ? reactOf(R.A0, req).map(r5) : null },
        exec: { hit: r5(Db[R.best % 13]), ball: r5(ball), sd: r5(Eb.sd), miss: r5(Eb.miss) },
        model: { walk: r5(R.M.walk), k: r5(R.M.k), hr: r5(R.M.hr), babip: r5(R.M.babip) },
        nodes: R.nodes, us, exc: manual ? 'MANUAL' : null, cons: cons ? 1 : 0, act: null, res: null, end: null, ver: CI4SH_VER.model } };
  };
  const after = (x, q, ret) => {
    const r = x.rec;
    r.act = q ? { t: q.t || null, z: Number.isInteger(q.z) ? q.z : null } : null; r.res = q && q.k ? String(q.k) : null; r.end = ret && ret.r && ret.r.c ? String(ret.r.c) : null;
    addE(x.key, x.G.gk, x.G.kind, r, x.x);
  };
  // ---- leadCommit を包む（区間の外。元を必ず1回呼ぶ） ----
  if (typeof leadCommit === 'function') {
    const orig = leadCommit;
    leadCommit = function (st, q, d, ret, policy) {
      let x = null;
      try { x = before(st, d, policy); } catch (e) { if (e && e.ci4Stop) throw e; errOf(e); x = null; }
      const out = orig.apply(this, arguments);   // 元の例外（solo walk など）はそのまま外へ（記録は捨てる）
      if (x) { try { after(x, q, ret); } catch (e) { errOf(e); } }
      return out;
    };
  }
  // ---- セーブを開く（M2）：開いたセーブが記録の持ち主とちがえば消す（同じセーブのアプリを開きなおしただけでは消さない） ----
  if (typeof openNPB === 'function') {
    const _on = openNPB;
    openNPB = function (g) { try { const N = g && g.state && g.state.npb; bind(N && typeof N === 'object' ? N : null); } catch (e) { } return _on.apply(this, arguments); };
  }
  // ---- ブラウザの1日の取り消し（M3）：写しに印を足し、もどしたら記録ももどす（N は同じ入れ物のまま） ----
  if (typeof bp4TxSnap === 'function' && typeof bp4TxRestore === 'function') {
    const _ts = bp4TxSnap, _tr = bp4TxRestore;
    bp4TxSnap = function (g) { const s = _ts.apply(this, arguments); try { if (s && typeof s === 'object') s.ci4m = mark(); } catch (e) { } return s; };
    bp4TxRestore = function (g, snap) { const r = _tr.apply(this, arguments); try { if (snap && snap.ci4m) { const N = g && g.state && g.state.npb; rollback(snap.ci4m, N); } } catch (e) { errOf(e); } return r; };
  }
  // ---- 1日を始める前の検査（S3 の daytxCheck・daytxStop を包む。物理の検査が先。CI4 の文で止める） ----
  if (typeof daytxCheck === 'function') {
    const _dc = daytxCheck;
    daytxCheck = function (g) {
      const r = _dc.apply(this, arguments); if (r) return r;
      try { const N = g && g.state && g.state.npb; if (!N || typeof N !== 'object') return null; const m = ci4mModeOf(N); if (m.ok) return null; return { mode: m.mode, unknown: true, ci4: true, msg: String(m.err).slice(0, 400) }; } catch (e) { return null; }
    };
  }
  const CI4_STOP_T = 'CI4（捕手の新しい評価）の設定';
  const ci4StopLines = (where, chk) => [`${where}の前に止めた：このセーブの CI4（捕手の新しい評価）のモードは、この版では使えない。`, '日付・練習・試合・二軍・成績・乱数は、何も進めていない。', `理由：${chk.msg}`, '設定の「プレーの設定」を開くと legacy にもどせる（ヘッドレスは setCi4Mode で legacy か shadow を選びなおす）。'];
  if (typeof daytxStop === 'function') {
    const _ds = daytxStop;
    // M7：元の daytxStop を呼ぶ（止めた数・記録・BP_LASTERR・console は元のまま）。知らせの題名と文、BP_LASTERR の文、朝の知らせの文だけを CI4 のものに置きかえる
    daytxStop = function (g, where, chk, sc) {
      if (!chk || !chk.ci4) return _ds.apply(this, arguments);
      const L = ci4StopLines(where, chk), hasQ = !!(sc && Array.isArray(sc.queue));
      let said = null; const px = hasQ ? { queue: [], say: function (t, c) { said = [t, c]; } } : null;
      const mn0 = g && Array.isArray(g.morningNotes) ? g.morningNotes.length : 0;
      const rec = _ds.call(this, g, where, chk, hasQ ? px : sc);
      try { if (rec && typeof rec === 'object') rec.ci4 = true; } catch (e) { }
      try { if (typeof BP_LASTERR !== 'undefined' && BP_LASTERR) BP_LASTERR.msg = ('CI4_MODE：' + chk.msg).slice(0, 400); } catch (e) { }
      if (hasQ) { try { if (px.queue.length) sc.queue.push({ title: CI4_STOP_T, text: L }); if (said && sc.say) sc.say('CI4 のモードが使えないので、進めずに止めた', said[1]); } catch (e) { } }
      else if (g && Array.isArray(g.morningNotes) && g.morningNotes.length > mn0) { try { g.morningNotes = g.morningNotes.slice(0, mn0).concat(['【' + CI4_STOP_T + '】\n' + L.join('\n')]); } catch (e) { } }
      return rec;
    };
  }
  // ---- モードを変える（ヘッドレスの setCi4Mode と、ブラウザで知らないモードから legacy にもどすとき） ----
  const setModeImpl = (N, mode) => {
    if (!N || typeof N !== 'object') return { ok: false, code: 'NO_GAME', err: 'ゲームのデータがない' };
    if (typeof mode !== 'string' || !CI4M_MODES.includes(mode)) return { ok: false, code: 'BAD_ARGS', err: `知らないモード「${String(mode)}」。legacy か shadow（${CI4M_LATER.join('・')} はのちの段で、この版では選べない）` };
    bind(N);
    const before0 = ci4mModeOf(N); if (mode === 'legacy') delete N.ci4Mode; else N.ci4Mode = mode;
    if (before0.mode !== mode || !before0.ok) { reset(); bindTo(N); }
    ST.curMode = mode;
    return { ok: true, before: before0.mode, mode, model: CI4SH_VER.model, note: mode === 'shadow' ? '1球ごとに新しい評価を裏で計算して記録する（記録はメモリだけで、セーブには入らない）。試合の結果・乱数・成績・1035 の判断は legacy と同じになるように作った（本体A の A-T3 で、2004 年・2011 年の1シーズンが同じことを確かめた）。次の試合から効く' : 'いまの 1035 FINAL だけ（新しい評価は計算しない）。次の試合から効く' };
  };
  // ---- 画面：「プレーの設定」の説明の文に、いまの CI4 のモードを1行足す（表示だけ。題名・項目・順・戻り値は同じ） ----
  if (typeof gOptMenu === 'function') {
    const _gom = gOptMenu;
    gOptMenu = async function (sc, N) {
      if (!sc || typeof sc.pick !== 'function') return _gom.apply(this, arguments);
      // M7：知らないモードのときだけ、先に別の選択を出す（「プレーの設定」そのものは変えない）
      try {
        const m0 = ci4mModeOf(N);
        if (!m0.ok && N && typeof N === 'object') {
          const k = await sc.pick('CI4（捕手の新しい評価）のモード', [{ label: 'legacy にもどす', sub: 'いまの捕手リードAI（1035 FINAL）だけで進める' }, { label: 'そのまま', sub: 'このままでは試合を進められない' }], { note: m0.err });
          if (k === 0) { const r = setModeImpl(N, 'legacy'); if (r && r.ok && typeof sc.say === 'function') sc.say('CI4 のモードを legacy にもどした'); }
        }
      } catch (e) { }
      const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), prev = sc.pick;
      sc.pick = function (title, items, o) {
        if (title === 'プレーの設定' && o && typeof o.note === 'string') { let line = ''; try { const m = ci4mModeOf(N); line = `\n捕手の新しい評価（CI4）：${m.ok ? m.mode : '知らないモード（' + m.mode + '）'}`; } catch (e) { } o = Object.assign({}, o, { note: o.note + line }); }
        return prev.call(this, title, items, o);
      };
      try { return await _gom.apply(this, arguments); } finally { if (own) sc.pick = prev; else { try { delete sc.pick; } catch (e) { sc.pick = prev; } } }
    };
  }
  // ---- ヘッドレス・試験への口（読む関数は乱数・時計・セーブを変えない） ----
  const pct = (h, n, p) => { if (!n) return null; const want = Math.ceil(n * p); let c = 0; for (let i = 0; i <= TB; i++) { c += h[i]; if (c >= want) return i >= TB ? '>' + TB * 10 : i * 10 + 5; } return null; };
  const cp = o => JSON.parse(JSON.stringify(o));
  const summary = () => { const S = ST.sum, rate = (a, b) => b ? r5(a / b) : null;
    return { model: CI4SH_VER.model, depth: CI4SH_VER.depth, configHash: CFG_HASH, since: ST.since, seen: S.seen, n: S.n, err: S.err, lastErr: ST.lastErr, manual: S.manual,
      cons: S.cons, consReqN: S.consReqN, consSameReq: S.consSameReq, consSameReqRate: rate(S.consSameReq, S.consReqN),
      reqN: S.reqN, sameReq: S.sameReq, sameType: S.sameType, sameZone: S.sameZone, sameReqRate: rate(S.sameReq, S.reqN), sameTypeRate: rate(S.sameType, S.reqN), sameZoneRate: rate(S.sameZone, S.reqN),
      agrN: S.agrN, sameAgr: S.sameAgr, sameAgrRate: rate(S.sameAgr, S.agrN), depthChanged: S.d12, depthChangedRate: rate(S.d12, S.n),
      dqEdges: DQ.slice(0, -1), dq: S.dq.slice(), dqMean: rate(S.dqSum, S.reqN), dqAgr: S.dqAgr.slice(), dqAgrMean: rate(S.dqAgrSum, S.agrN), nodes: S.nodes, nodesPer: rate(S.nodes, S.n),
      timeUs: { n: S.tN, median: pct(S.tUs, S.tN, 0.5), p99: pct(S.tUs, S.tN, 0.99), max: S.tMax, bin: 10 },
      coverage: { evaluated: S.n, noN: S.noN, noNKind: cp(S.noNKind), byKind: cp(S.byKind), manual: S.manual, cons: S.cons, rebuilt: S.rebuilt, rebuiltDrop: S.rebuiltDrop, dupKey: S.dupKey,
        note: 'evaluated＝計算して記録した球。noN＝試合の文脈にセーブ（N）が無い試合（二軍・国際大会など）の球で、計算しない（読みこんでいるセーブが shadow のときに数える）。byKind＝試合の種類ごとの計算した球。手動（manual）と監督の指示（cons）の球は一致の割合から外す。rebuilt＝同じ試合を作りなおした回数（その試合の前の記録 rebuiltDrop 球を消した）。dupKey＝同じ1球の鍵で置きかえた数' },
      records: ST.live, cap: CI4SH_VER.cap, dropped: S.dropped, games: S.games };
  };
  const liveRecs = () => { const out = []; for (const e of ST.ring) if (e.dead == null) out.push(e); return out; };
  const recentGames = L => { const by = new Map(), order = [];
    for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; let g = by.get(e.gk);
      if (!g) { if (order.length >= 20) continue; g = { gk: e.gk, gid: e.rec.gid, kind: e.kind, y: e.rec.y, n: 0, reqN: 0, sameReq: 0, manual: 0, cons: 0, dqSum: 0, d12: 0 }; by.set(e.gk, g); order.push(g); }
      const x = e.x; g.n++; if (x.best !== x.best1) g.d12++; if (x.manual) g.manual++; else if (x.cons) g.cons++; else if (x.req >= 0) { g.reqN++; g.dqSum += x.dq; if (x.req === x.best) g.sameReq++; } }
    return order.reverse().map(g => ({ gid: g.gid, gk: g.gk, kind: g.kind, y: g.y, n: g.n, reqN: g.reqN, sameReq: g.sameReq, manual: g.manual, cons: g.cons, dqMean: g.reqN ? r5(g.dqSum / g.reqN) : null, depthChanged: g.d12 })); };
  var CI4SH_API = Object.freeze({
    VER: CI4SH_VER, MODES: CI4M_MODES, LATER: CI4M_LATER, configHash: CFG_HASH,
    modeOf: N => ci4mModeOf(N),
    setMode: (N, mode) => setModeImpl(N, mode),
    status: N => { const m = ci4mModeOf(N); return { mode: m.mode, modeOk: m.ok, modeError: m.ok ? undefined : m.err, inSave: !!(N && N.ci4Mode != null), modes: [...CI4M_MODES], later: [...CI4M_LATER], model: CI4SH_VER.model, configHash: CFG_HASH, records: ST.live, games: ST.sum.games }; },
    read: (A = {}) => {
      const lim = A.limit == null ? 50 : Number(A.limit); if (!Number.isInteger(lim) || lim < 1 || lim > 500) return { ok: false, code: 'BAD_ARGS', err: 'limit は 1〜500 の整数' };
      const L = liveRecs(), total = L.length; let off;
      if (A.offset == null) off = Math.max(0, total - lim); else { off = Number(A.offset); if (!Number.isInteger(off) || off < 0) return { ok: false, code: 'BAD_ARGS', err: 'offset は 0 以上の整数（古い方から数える）' }; }
      return { ok: true, summary: summary(), total, offset: off, limit: lim, records: cp(L.slice(off, off + lim).map(e => e.rec)), recentGames: recentGames(L),
        note: 'shadow の記録（メモリだけ・セーブに入らない。別のセーブを開くと消え、命令・1日の取り消しでもどる）。c は値−RE（小さいほど捕手によい）。dq＝1035 の要求の値−shadow の最良の値（同じ shadow の型で比べた差）。第A段は数を出すだけで、どちらがよいかは言わない' };
    },
    reset: () => { reset(); return { ok: true }; },
    // 記録の持ち主・取り消し（ヘッドレスの命令ごとの写し _snapAll・_restoreAll が呼ぶ）
    bind: N => ({ ok: true, cleared: bind(N) }),
    mark: () => mark(),
    rollback: (m, N) => rollback(m, N),
    // 試験だけ（作った場面の評価。ゲームの状態にさわらない）
    _test: { view, evaluate, model, execOf, distOf, rowsAt, aggOf, term, leafOf, scatter, reactOf, hashOf, kindOf }
  });
}
