  // ---- 記録（メモリだけ。どのセーブの記録かを持つ。取り消しでもどす。本体A-2 の M2〜M6） ----
  const TB = 2000; // 計算の時間の箱：10µs ごと（0〜20ms）＋はみ出し
  const DQ = [0, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, Infinity];
  const freshSum = () => ({ seen: 0, n: 0, err: 0, manual: 0, cons: 0, consReqN: 0, consSameReq: 0, reqN: 0, sameReq: 0, sameType: 0, sameZone: 0, agrN: 0, sameAgr: 0, d12: 0, nodes: 0,
    dq: new Array(DQ.length - 1).fill(0), dqSum: 0, dqAgr: new Array(DQ.length - 1).fill(0), dqAgrSum: 0, tUs: new Array(TB + 1).fill(0), tN: 0, tMax: 0,
    games: 0, noN: 0, noNKind: {}, byKind: {}, rebuilt: 0, rebuiltDrop: 0, dupKey: 0, dropped: 0 });
  // 1球の記録は入れ物 e = { t（足した時の記録の時計）, key（1球の鍵）, gk（試合の鍵）, kind（試合の種類）, rec（外に出す記録）, x（要約への足し分）, dead（消した時の記録の時計。生きていれば null） }
  // 記録の時計 clock は、足す・消すたびに1つ進む（もどさない）。mark はその値を覚え、rollback は「あとで足した物を消し、あとで消した物を生きかえらせる」
  let INSTSEQ = 0;
  const ST = { gm: new WeakMap(), lastLegacy: null, ring: [], keys: new Map(), gk: new Map(), live: 0, clock: 0, sum: freshSum(), lastErr: null, since: null,
    owner: new WeakMap(), tok: null, curMode: 'legacy', gseq: 0, inst: null };
  const reset = () => { ST.ring = []; ST.keys = new Map(); ST.gk = new Map(); ST.live = 0; ST.sum = freshSum(); ST.lastErr = null; ST.since = null; };
  const errOf = e => { ST.sum.err++; ST.lastErr = String(e && e.message || e).slice(0, 300); };
  const bin = (edges, x) => { for (let i = 0; i < edges.length - 1; i++) if (x < edges[i + 1]) return i; return edges.length - 2; };
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); };
  const hashOf = (lg, ver) => fnv(JSON.stringify({ lg, ver }));
  const CFG_HASH = hashOf(CI4SH_LG, CI4SH_VER);
  // 要約への足し引き（sg は +1 か −1）。手動（MANUAL）と監督の指示（cons）の球は一致の割合・差の分布から外し、別に数える（M6）
  const addS = (x, kind, sg) => {
    const S = ST.sum; S.n += sg; S.nodes += sg * x.nodes; if (x.best !== x.best1) S.d12 += sg;
    const bk = S.byKind[kind] || (S.byKind[kind] = { n: 0, reqN: 0, sameReq: 0 }); bk.n += sg;
    if (x.manual) S.manual += sg;
    else if (x.cons) { S.cons += sg; if (x.req >= 0) { S.consReqN += sg; if (x.req === x.best) S.consSameReq += sg; } }
    else {
      if (x.req >= 0) { S.reqN += sg; S.dq[bin(DQ, x.dq)] += sg; S.dqSum += sg * x.dq; if (x.req === x.best) S.sameReq += sg;
        if (((x.req / 13) | 0) === ((x.best / 13) | 0)) S.sameType += sg; if (x.req % 13 === x.best % 13) S.sameZone += sg; bk.reqN += sg; if (x.req === x.best) bk.sameReq += sg; }
      if (x.agr >= 0) { S.agrN += sg; S.dqAgr[bin(DQ, x.dqA)] += sg; S.dqAgrSum += sg * x.dqA; if (x.agr === x.best) S.sameAgr += sg; }
    }
    if (x.us != null) { S.tUs[Math.min(TB, Math.floor(x.us / 10))] += sg; S.tN += sg; if (sg > 0 && x.us > S.tMax) S.tMax = x.us; }
  };
  const gkAdd = (gk, sg) => { const v = (ST.gk.get(gk) || 0) + sg; if (v > 0) ST.gk.set(gk, v); else ST.gk.delete(gk); };
  const kill = e => { if (e.dead != null) return; e.dead = ++ST.clock; ST.live--; addS(e.x, e.kind, -1); if (ST.keys.get(e.key) === e) ST.keys.delete(e.key); gkAdd(e.gk, -1); };
  // 上限：入れ物（消した物もふくむ）が cap をこえたら、古い方から cap の 5% 多めに捨てる。捨てた生きている記録は dropped に数える（要約には残る）
  const evict = () => { const cap = CI4SH_VER.cap; if (ST.ring.length <= cap) return; const out = ST.ring.splice(0, ST.ring.length - cap + Math.floor(cap / 20));
    for (const e of out) if (e.dead == null) { ST.live--; ST.sum.dropped++; if (ST.keys.get(e.key) === e) ST.keys.delete(e.key); gkAdd(e.gk, -1); } };
  const addE = (key, gk, kind, rec, x) => {
    const old = ST.keys.get(key); if (old) { kill(old); ST.sum.dupKey++; }
    const e = { t: ++ST.clock, key, gk, kind, rec, x, dead: null }; ST.ring.push(e); ST.keys.set(key, e); gkAdd(gk, 1); ST.live++; addS(x, kind, 1); evict();
  };
  // 同じ試合の鍵で新しい試合の入れ物が始まった＝作りなおし：その試合の生きている記録を消す（M4）
  const dropGame = gk => { let k = 0; for (const e of ST.ring) if (e.dead == null && e.gk === gk) { kill(e); k++; } if (k) { ST.sum.rebuilt++; ST.sum.rebuiltDrop += k; } return k; };
  // どのセーブの記録か（M2）。N の入れ物に印を付けない（WeakMap で持つ。セーブに入らない）
  const bindTo = N => { if (N && typeof N === 'object') { ST.tok = {}; ST.owner.set(N, ST.tok); ST.curMode = ci4mModeOf(N).mode; } else ST.tok = null; };
  const bind = N => {
    if (!N || typeof N !== 'object') { if (ST.tok || ST.ring.length || ST.sum.seen || ST.sum.noN) reset(); ST.tok = null; return false; }
    if (ST.tok && ST.owner.get(N) === ST.tok) return false;
    const had = !!(ST.tok || ST.ring.length || ST.sum.seen || ST.sum.noN); if (had) reset(); bindTo(N); return had;
  };
  // 取り消しの印（軽い：記録の時計・生きている数・要約の写し）。記録の本体は写さない（M3）
  const packSum = S => { const o = Object.assign({}, S); const t = []; for (let i = 0; i <= TB; i++) if (S.tUs[i]) t.push(i, S.tUs[i]); o.tUs = t; return JSON.stringify(o); };
  const unpackSum = s => { const o = JSON.parse(s), a = new Array(TB + 1).fill(0); for (let i = 0; i + 1 < o.tUs.length; i += 2) a[o.tUs[i]] = o.tUs[i + 1]; o.tUs = a; return o; };
  const instOf = () => { if (!ST.inst) { const t = now(); ST.inst = 'ci4i:' + (t == null ? 'x' : String(t)) + ':' + (++INSTSEQ); } return ST.inst; };
  const mark = () => ({ ci4m: 1, inst: instOf(), clock: ST.clock, live: ST.live, sum: packSum(ST.sum), lastErr: ST.lastErr, since: ST.since ? Object.assign({}, ST.since) : null, curMode: ST.curMode });
  const rollback = (m, N) => {
    // 別のエンジンの印（新しいエンジンでの再開）・形のちがう印・この記録の時計より先の印は使わない：記録を消して、開いているセーブにつなぐ
    if (!m || m.ci4m !== 1 || m.inst !== ST.inst || !(m.clock <= ST.clock)) { reset(); bindTo(N); return { ok: true, restored: false }; }
    ST.ring = ST.ring.filter(e => e.t <= m.clock);
    for (const e of ST.ring) if (e.dead != null && e.dead > m.clock) e.dead = null;
    ST.keys = new Map(); ST.gk = new Map(); let live = 0;
    for (const e of ST.ring) if (e.dead == null) { ST.keys.set(e.key, e); gkAdd(e.gk, 1); live++; }
    ST.sum = unpackSum(m.sum); ST.sum.dropped += Math.max(0, m.live - live); // 印のあとで上限で捨てた分（もどせない）
    ST.live = live; ST.lastErr = m.lastErr; ST.since = m.since; bindTo(N); if (m.curMode && !(N && typeof N === 'object')) ST.curMode = m.curMode;
    return { ok: true, restored: true };
  };
