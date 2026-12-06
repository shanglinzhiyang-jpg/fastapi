// BASEBALL PHYSICS 1.0 — P3-2：ブラウザ版のトランザクション（tm_O53_99_zzzftx）の試験。ヘッドレスで、試験の印（BP4TXF.force）を立てて、ブラウザと同じ包みを動かす
// node bp4_tx.js <headless> <out.json>
// ヘッドレスの命令は使わずに、エンジンの関数（advance・kmPlayOne・kmLiveRound・soloNext）を直接呼ぶ（ブラウザの画面の操作と同じ関数）
const path = require('path'), fs = require('fs');
const [hdir, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); process.stdout.write(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1600)}\n`); };
// エンジンの中で使う道具：セーブと同じ中身・揮発の記録・物理の記録・朝のおしらせを文字にする
const CAP = `const cap = () => { const G = window.__game, st = G.state; svBefore(st); const j = JSON.stringify(st); svAfter(st);
  return { j, vol: JSON.stringify(hmVolatile(), (k, v) => v instanceof Map ? [...v] : v), bpm: JSON.stringify(BP2.mark()), mn: JSON.stringify(G.morningNotes || []) }; };
  const firstDiff = (a, b) => { if (a === b) return null; let i = 0; while (i < a.length && a[i] === b[i]) i++; return { at: i, a: a.slice(Math.max(0, i - 80), i + 80), b: b.slice(Math.max(0, i - 80), i + 80) }; };`;
const mk = async (mode, seed = 41) => { const H = new DotHeadless({ seed, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team: 'T' } }); if (!r.ok) throw new Error('newSeason');
  if (mode) { r = await H.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r)); }
  r = await H.run({ command: 'advanceGames', args: { n: 3 } }); if (!r.ok) throw new Error('advanceGames ' + JSON.stringify(r).slice(0, 300)); return H; };
(async () => {
  // ---- TX-01 1日の処理（advance）：物理の反映の失敗で、進める前の状態にもどる。もう一度進めると、その日をやりなおす ----
  try {
    const H = await mk('physics-v1');
    const v = H.ev(`(function(){ ${CAP}
      const G = window.__game, st = G.state, N = st.npb, ce0 = console.error; BP4TXF.force = true;
      let tries = 0, pre, out, lastDay0, done0, day0;
      for (; tries < 5; tries++) { st.day = num(st.day) + 1; pre = cap(); lastDay0 = N.lastDay; done0 = N.S.done; day0 = st.day; BP4.inject('commit'); out = advance(G); if (BP4_S.inject === null && BP4TXF.n > 0) break; BP4.inject(null); }
      const post = cap(), log = BP4TXF.log.slice(-1)[0] || null;
      const r = { tries, same: pre.j === post.j, diff: firstDiff(pre.j, post.j), volSame: pre.vol === post.vol, bpmSame: pre.bpm === post.bpm, mnSame: pre.mn === post.mn,
        stSame: G.state === st, nSame: G.state.npb === N, lastDay: [lastDay0, N.lastDay], done: [done0, N.S.done], day: [day0, st.day], notes: out && out.notes, games: out && out.games.length,
        log, txClear: BP4TXF.cur === null && console.error === ce0, halt: BP4TXF.halt, n: BP4TXF.n };
      const out2 = advance(G); r.retry = { lastDay: N.lastDay, today: st.day, done: N.S.done, games: out2 ? out2.games.length : null, notes: out2 ? out2.notes.filter(t => /物理エンジン/.test(t)).length : null, n: BP4TXF.n };
      BP4TXF.force = false; return r; })()`);
    const ok = v.same && v.volSame && v.bpmSame && v.mnSame && v.stSame && v.nSame && v.lastDay[0] === v.lastDay[1] && v.done[0] === v.done[1] && v.day[0] === v.day[1]
      && Array.isArray(v.notes) && v.notes.length === 1 && /物理エンジンのエラー/.test(v.notes[0]) && /BP3_COMMIT/.test(v.notes[0]) && v.games === 0
      && v.log && v.log.cause === 'BP3_COMMIT' && v.log.where === '1日の処理' && v.log.halt === false && v.txClear && v.halt === false
      && v.retry.lastDay === v.retry.today && v.retry.done > v.done[0] && v.retry.notes === 0 && v.retry.n === v.n;
    T('TX-01', '1日の処理（advance）の途中で物理の反映が失敗すると（障害注入：反映の途中）、ゲームの状態（セーブと同じ中身＝状態の外の記憶 __hm をふくむ）・揮発の記録・物理の記録・朝のおしらせが、進める前と1文字も変わらない。g.state と N は同じ入れ物。その日は終わっていない（lastDay・done は前のまま）。おしらせに「物理エンジンのエラー」とエラーの内容が出る。もう一度進めると、その日をやりなおして進む', ok, v);
  } catch (e) { T('TX-01', '例外', false, String(e && e.stack || e)); }
  // ---- TX-02 失敗しないとき：包みがあっても結果は同じ（強制の印あり・なしで、状態・乱数が1文字も変わらない） ----
  try {
    const A = await mk('physics-v1'), B = await mk('physics-v1');
    const step = (H, force) => { H._act(); return H.ev(`(function(){ const G = window.__game, st = G.state; BP4TXF.force = ${force}; for (let i = 0; i < 3; i++) { st.day = num(st.day) + 1; advance(G); } BP4TXF.force = false; return { n: BP4TXF.n, done: st.npb.S.done }; })()`); };
    const a = step(A, true), b = step(B, false);
    // 1つのプロセスに2つのゲームがあるので、H.ev の前にそのゲームの乱数・時計に切りかえる（_act）。切りかえないと、あとで作ったゲームの時計が進む（試験の作りの誤りとして一度見つけた）
    const ja = JSON.stringify(A.G.state), jb = JSON.stringify(B.G.state), ra = A._rngState(), rb = B._rngState();
    A._act(); const sa = A.ev('JSON.stringify(BP4.summary())'); B._act(); const sb = B.ev('JSON.stringify(BP4.summary())');
    T('TX-02', 'physics-v1 で失敗しないとき：取っておく処理（セーブと同じ中身を作る・揮発の記録と物理の記録を読む）があっても、3日進めた結果（ゲームの状態・ゲームの乱数・物理の集計）は、取っておかないときと1文字も変わらない', ja === jb && ra === rb && sa === sb && a.n === 0 && a.done === b.done && a.done > 0,
      { a, b, stateSame: ja === jb, rngSame: ra === rb, summarySame: sa === sb, bytes: ja.length });
  } catch (e) { T('TX-02', '例外', false, String(e && e.stack || e)); }
  // ---- TX-03 監督の1試合（kmPlayOne：「次の試合へ ▶」） ----
  try {
    const H = await mk('physics-v1');
    const v = H.ev(`(function(){ ${CAP}
      const G = window.__game, st = G.state, N = st.npb; BP4TXF.force = true;
      const pend0 = kmPending(G, N), said = [], sc = { queue: [{ title: '前からあったおしらせ', text: ['x'] }], say(t) { said.push(String(t)); } };
      const pre = cap(), done0 = N.S.done; BP4.inject('commit'); const ret = kmPlayOne(sc, G, N); const post = cap();
      const r = { pend0, ret, consumed: BP4_S.inject === null, same: pre.j === post.j, diff: firstDiff(pre.j, post.j), volSame: pre.vol === post.vol, bpmSame: pre.bpm === post.bpm, mnSame: pre.mn === post.mn, nSame: G.state.npb === N,
        done: [done0, N.S.done], queue: sc.queue.map(q => q.title + '：' + (q.text || []).join(' ').slice(0, 120)), said, log: BP4TXF.log.slice(-1)[0] || null };
      const sc2 = { queue: [], say() { } }; const ret2 = kmPlayOne(sc2, G, N); r.retry = { ret: ret2, done: N.S.done, err: sc2.queue.filter(q => /物理エンジン/.test(q.title)).length };
      BP4TXF.force = false; return r; })()`);
    const ok = v.pend0 >= 2 && v.ret === true && v.consumed && v.same && v.volSame && v.bpmSame && v.mnSame && v.nSame && v.done[0] === v.done[1]
      && v.queue.length === 2 && /^前からあったおしらせ/.test(v.queue[0]) && /^物理エンジンのエラー/.test(v.queue[1]) && v.said.some(t => /前の状態にもどした/.test(t))
      && v.log && v.log.where === '試合（1節）の処理' && v.log.cause === 'BP3_COMMIT' && v.retry.ret === true && v.retry.done === v.done[0] + 1 && v.retry.err === 0;
    T('TX-03', '監督の1試合（kmPlayOne）の途中で物理の反映が失敗すると、状態・記憶・物理の記録・おしらせが試合の前と1文字も変わらず、節は進まない（done は前のまま）。その試合のおしらせ（結果）は出さず、前からあったおしらせは残し、「物理エンジンのエラー」を1つ足す。「前の状態にもどした」と表示する。もう一度押すと、その節をやりなおして進む', ok, v);
  } catch (e) { T('TX-03', '例外', false, String(e && e.stack || e)); }
  // ---- TX-04 「次の日へ」（1週間）の途中の失敗：その日でもどして止まり、続きの日は進めない ----
  try {
    const H = await mk('physics-v1');
    const v = await H.ev(`(async function(){ ${CAP}
      const G = window.__game, st = G.state, N = st.npb; BP4TXF.force = true;
      const sc = { queue: [], say(t) { this.last = String(t); }, last: '' };
      const day0 = st.day, last0 = N.lastDay, done0 = N.S.done, n0 = BP4TXF.n; BP4.inject('commit');
      await soloNext(sc, G, N, 7, false);
      const r = { day: [day0, st.day], lastDay: [last0, N.lastDay], done: [done0, N.S.done], n: BP4TXF.n - n0, consumed: BP4_S.inject === null, halt: BP4TXF.halt, depth: BP4TXF.depth,
        queue: sc.queue.map(q => q.title), err: sc.queue.filter(q => /物理エンジン/.test(q.title)).map(q => q.text.join(' ').slice(0, 200)), last: sc.last, log: BP4TXF.log.slice(-1)[0] || null };
      const sc2 = { queue: [], say() { } }; await soloNext(sc2, G, N, 1, false); r.next = { day: st.day, lastDay: N.lastDay, done: N.S.done, err: sc2.queue.filter(q => /物理エンジン/.test(q.title)).length };
      BP4TXF.force = false; return r; })()`);
    const ok = v.consumed && v.n === 1 && v.log && v.log.halt === true && v.halt === false && v.depth === 0 && v.err.length === 1 && v.done[0] === v.done[1]
      && v.lastDay[1] === v.lastDay[0] && v.day[1] - v.day[0] <= 3 && v.next.err === 0 && v.next.done > v.done[0] && v.next.lastDay === v.next.day;
    T('TX-04', '「次の日へ」の1週間の途中で物理の反映が失敗すると、その日の処理をもどして、続きの日は進めない（試合の節は進まない・lastDay は前のまま）。おしらせに「物理エンジンのエラー」が1つ出る。止めた印は、その操作が終わると消える。次に進めると、残っていた日をやりなおして進む（ゲームの日付は、1日の処理の外の部分なので進む：いちばん最初の日に止まる）', ok, v);
  } catch (e) { T('TX-04', '例外', false, String(e && e.stack || e)); }
  // ---- TX-05 試合采配の1節（kmLiveRound）：試合の画面の代わりに、試験用の試合（途中で物理の反映が失敗して、試合の画面が止まる形）で確かめる ----
  try {
    const H = await mk('physics-v1');
    const v = await H.ev(`(async function(){ ${CAP}
      const G = window.__game, st = G.state, N = st.npb; BP4TXF.force = true;
      // 前提：その節に自分の試合が残っている（ない節では kmLiveRound は何もせずに false を返すので、確かめられない）。
      // P6（r94）で、3日進めたところが自分の試合の済んだ節になり、この前提が外れた（試験の作りの修正：自分の試合がある節まで、監督の1試合で進める）
      let pre0 = 0; while (!S_hasMyGame(N) && kmPending(G, N) >= 2 && pre0 < 10) { kmPlayOne({ queue: [], say() { } }, G, N); pre0++; }
      const hasGame = S_hasMyGame(N);
      const orig = kmLiveGame; let called = 0;
      kmLiveGame = async function (sc, g, N2) { called++; N2.ai1035Error = { model: 'test', message: 'x' }; N2.S.tx_probe = 1; N2.lastDay = -5;
        try { throw bp4Err('試験：試合采配の途中の失敗'); } catch (e) { console.error('[live] sim', e); } return null; };
      const sc = { queue: [{ title: '前からあったおしらせ', text: ['x'] }], say(t) { this.last = String(t); }, last: '' };
      const pre = cap(), done0 = N.S.done; let ret;
      try { ret = await kmLiveRound(sc, G, N); } finally { kmLiveGame = orig; }
      const post = cap();
      const r = { pre0, hasGame, called, ret, same: pre.j === post.j, diff: firstDiff(pre.j, post.j), volSame: pre.vol === post.vol, bpmSame: pre.bpm === post.bpm, nSame: G.state.npb === N, done: [done0, N.S.done],
        probe: 'tx_probe' in N.S, aiErr: 'ai1035Error' in N, queue: sc.queue.map(q => q.title), last: sc.last, log: BP4TXF.log.slice(-1)[0] || null, halt0: BP4TXF.halt };
      // 「次の日へ」の中（depth>0）での失敗のあと：自動の試合（kmPlayOne）へ進まない
      BP4TXF.depth = 1; kmLiveGame = async function () { try { throw bp4Err('試験：2回目'); } catch (e) { console.error('[live] sim', e); } return null; };
      const sc2 = { queue: [], say() { } }; let ret2, ret3; const d1 = N.S.done;
      try { ret2 = await kmLiveRound(sc2, G, N); ret3 = kmPlayOne(sc2, G, N); } finally { kmLiveGame = orig; }
      r.inNext = { ret2, halt: BP4TXF.halt, ret3, done: [d1, N.S.done], err: sc2.queue.filter(q => /物理エンジン/.test(q.title)).length };
      BP4TXF.depth = 0; BP4TXF.halt = false; BP4TXF.force = false; return r; })()`);
    const ok = v.called === 1 && v.ret === false && v.same && v.volSame && v.bpmSame && v.nSame && v.done[0] === v.done[1] && !v.probe && !v.aiErr
      && v.queue.length === 2 && v.queue[1] === '物理エンジンのエラー' && /前の状態にもどした/.test(v.last) && v.log && v.log.where === '試合采配の試合' && v.log.halt === false && v.halt0 === false
      && v.inNext.ret2 === false && v.inNext.halt === true && v.inNext.ret3 === true && v.inNext.done[0] === v.inNext.done[1] && v.inNext.err === 1;
    T('TX-05', '試合采配の1節（kmLiveRound）：試合の途中で物理の反映が失敗して試合の画面が止まったとき（試験用の試合で再現）、試合の中で書いた記録（試合処理のエラーの記録・節の状態）も残らず、状態が試合の前と1文字も変わらない。おしらせに「物理エンジンのエラー」を足す。「次の日へ」の中では、そのあとの自動の試合（kmPlayOne）へ進まない（節は進まない）。※実際の試合の画面の操作では確かめていない', ok, v);
  } catch (e) { T('TX-05', '例外', false, String(e && e.stack || e)); }
  // ---- TX-06 legacy（既定）では包みは何もしない ----
  try {
    const H = await mk(null);
    const v = H.ev(`(function(){ const G = window.__game, st = G.state, N = st.npb; BP4TXF.force = true; const on = bp4TxOn(G), n0 = BP4TXF.n; BP4.inject('commit');
      st.day = num(st.day) + 1; const done0 = N.S.done; const out = advance(G); const left = BP4_S.inject; BP4.inject(null);
      const r = { on, mode: N.bpMode || 'legacy', n: BP4TXF.n - n0, done: [done0, N.S.done], injectLeft: left, notes: out ? out.notes.filter(t => /物理エンジン/.test(t)).length : null }; BP4TXF.force = false; return r; })()`);
    T('TX-06', 'legacy（既定）のセーブでは、包みは取っておく処理もしない（bp4TxOn＝false）。物理を通らないので障害注入も使われず、1日がふつうに進む', v.on === false && v.mode === 'legacy' && v.n === 0 && v.done[1] > v.done[0] && v.injectLeft === 'commit' && v.notes === 0, v);
  } catch (e) { T('TX-06', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); process.stdout.write(`${pass}/${pass + fail} PASS\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
