// ===== BASEBALL PHYSICS 1.0 — P3-2：ブラウザ版のトランザクション（physics-v1 の失敗のとき、進める前の状態にもどす） =====
// 仕様書 40章（BP-121〜125）：失敗したプレーを旧判定に置きかえない・失敗したら状態を元にもどす・二重に反映しない。
// ヘッドレスは前から、書きこみの命令ごとに命令の前の状態を取っておき、エンジンの中のエラーで全部をもどす（_snapAll／_restoreAll）。
// ブラウザ版は、1日の処理（advance）・監督の1試合（kmPlayOne）・試合采配の1節（kmLiveRound）の中のエラーを、ログに出して先へ進む（もとからの作り）。
// そのままでは physics-v1 の失敗で、その日の途中までの状態が残るので、physics-v1 のときだけ：
//   ・進める前に、セーブと同じ中身（ゲームの状態＋状態の外の記憶 __hm）と、揮発の記録（hmVolatile）・物理の記録（BP2.mark）・朝のおしらせを取っておく
//   ・処理の中で、物理の反映の失敗（BP3_COMMIT）か、上の3か所がのみこむエラー（[npb] day・[mgr] one・[live] round・[live] sim）があったら、
//     取っておいた状態にもどす（ゲームの状態の入れ物 g.state と N は同じものを使い、中身を入れかえる。状態の外の記憶は、読みこみと同じ hmLoad でもどす）
//   ・「次の日へ」の操作の残り（1週間・1か月の続きの日、試合采配のあとの自動の試合）は進めない。何があったかを、おしらせで知らせる
//   ・その日は終わっていない扱い（N.lastDay・S.done は前のまま）。次に進めると、その日をやりなおす（ブラウザの乱数は Math.random なので、同じ結果になるとは限らない）
// ・legacy（既定）・shadow・ヘッドレス（ヘッドレスは命令ごとにもどす仕組みを前から持つ）では、何もしない（元の関数をそのまま呼ぶ）。
//   セーブの形・ゲームの乱数・AI の判断・1035 のエンジンは変えない。
// ・もどせないもの：ブラウザの乱数（Math.random）、セーブ・読みこみでももどらない画面の一時的なもの（同じ範囲）。
const BP4TX_VER = 'bp4tx-1';
const BP4TX_TAG = /^\[(npb\] day|mgr\] one|live\] round|live\] sim)/;
const BP4TXF = { force: false, halt: false, depth: 0, cur: null, n: 0, log: [] };
function bp4TxOn(g) {
  try {
    const N = g && g.state && g.state.npb; if (!N) return false;
    const md = N.bpMode, unknown = md != null && typeof BP2_MODES !== 'undefined' && !BP2_MODES.includes(md); // S2：未知のモードも、止めたときに進める前へもどす
    if (md !== 'physics-v1' && !unknown) return false;
    if (typeof window !== 'undefined' && window.__HEADLESS && !BP4TXF.force) return false; // ヘッドレスは命令ごとにもどす（試験だけが force でこの仕組みを使う）
    return true;
  } catch (e) { return false; }
}
// 進める前の状態：セーブと同じ中身（svBefore で __hm・SNS の重複よけを一時的に書き、すぐ svAfter で元にもどす。ゲームの状態・乱数は変えない）
// （ヘッドレスの決まった時計 __detGet があるときは、取っておく処理で進んだ分を元にもどす。ブラウザには無い）
const bp4TxClk = () => { try { return typeof window !== 'undefined' && typeof window.__detGet === 'function' ? window.__detGet() : null; } catch (e) { return null; } };
const bp4TxClkSet = c => { try { if (c != null && typeof window !== 'undefined' && typeof window.__detSet === 'function') window.__detSet(c); } catch (e) { } };
function bp4TxSnap(g) {
  const st = g.state, clk = bp4TxClk(); let json;
  try { svBefore(st); json = JSON.stringify(st); } finally { try { svAfter(st); } catch (e) { } bp4TxClkSet(clk); }
  let vol = null; try { vol = hmVolatile(); } catch (e) { vol = null; }
  let bpm = null; try { bpm = BP2.mark(); } catch (e) { bpm = null; }
  bp4TxClkSet(clk);
  return { json, vol, bpm, clk, mn: Array.isArray(g.morningNotes) ? g.morningNotes.slice() : [] };
}
function bp4TxRestore(g, snap) {
  const st = g.state, N = st.npb, P = JSON.parse(snap.json), PN = P.npb;
  for (const k of Object.keys(st)) delete st[k];
  for (const k of Object.keys(P)) st[k] = k === 'npb' ? N : P[k];
  for (const k of Object.keys(N)) delete N[k];
  Object.assign(N, PN);
  HM_LAST_N = null; let hm = null; // N は同じ入れ物なので、読みこみの1回目と同じに記憶をもどす
  try { hm = hmLoad(g); } catch (e) { hm = { restored: 0, why: String(e && e.message || e) }; }
  if (N.__hm) delete N.__hm;
  try { if (snap.vol) hmVolatileSet(snap.vol); } catch (e) { console.warn('[bp4tx] volatile', e); }
  try { if (snap.bpm) BP2.rollback(snap.bpm); } catch (e) { console.warn('[bp4tx] physics log', e); }
  try { BP2.sync(N); } catch (e) { }
  g.morningNotes = snap.mn.slice();
  bp4TxClkSet(snap.clk);
  return hm;
}
const bp4TxErrMsg = a => { for (const x of a) { if (x && typeof x === 'object' && x.message) return String(x.message).slice(0, 240); } return a.map(String).join(' ').slice(0, 240); };
function bp4TxDone(g, tx, snap) {
  const hm = bp4TxRestore(g, snap), N = g.state.npb, S = N && N.S;
  const rec = { where: tx.where, at: new Date().toISOString(), cause: tx.fail.tag, msg: tx.fail.msg, day: g.state.day, y: S ? S.y : null, done: S ? S.done : null, lastDay: N ? N.lastDay : null, hmRestored: hm ? hm.restored : null, halt: BP4TXF.depth > 0 };
  BP4TXF.n++; BP4TXF.log.push(rec); if (BP4TXF.log.length > 20) BP4TXF.log.shift();
  if (BP4TXF.depth > 0) BP4TXF.halt = true; // 「次の日へ」の操作の残りは進めない
  try { console.warn('[bp4tx] physics-v1 の処理の失敗で、進める前の状態にもどした', rec); } catch (e) { }
  return rec;
}
function bp4TxLines(rec) {
  if (/知らない物理のモード/.test(String(rec.msg || ''))) // S2：未知のモードのセーブ
    return [`${rec.where}の前に止めた：このセーブの物理のモードは、この版が知らない名前。`, '試合は1球も行わず、進める前の状態にもどした（legacy の判定で黙って進めない）。',
      `理由：${rec.msg}`, 'メニューの「物理エンジン」で legacy・shadow・physics-v1 のどれかを選びなおすと、次から進められる。'];
  return [`${rec.where}の途中で、物理の処理（physics-v1）がエラーになった。`, '途中まで進んだ分（試合の結果・成績・記録）は取り消して、進める前の状態にもどした。その試合は、まだ行っていない扱い（カレンダーの日付は進むことがある）。',
    `エラー：${rec.msg}`, 'もう一度進めると、その日をやりなおす。同じエラーが続くときは、物理のモードを legacy にもどす（ヘッドレスの setPhysicsMode・開発者用の入口 __bp2.setMode）。'];
}
function bp4TxStart(where) {
  const tx = { where, fail: null }, ce = console.error;
  const hook = function (...a) { try { if (BP4TXF.cur === tx && !tx.fail && typeof a[0] === 'string' && BP4TX_TAG.test(a[0])) tx.fail = { tag: a[0], msg: bp4TxErrMsg(a.slice(1)) }; } catch (e) { } return ce.apply(this, a); };
  console.error = hook; BP4TXF.cur = tx; tx.end = () => { if (console.error === hook) console.error = ce; if (BP4TXF.cur === tx) BP4TXF.cur = null; };
  return tx;
}
// 同期の処理（1日の処理・監督の1試合）
function bp4TxRun(g, where, call, onFail) {
  if (BP4TXF.cur) return call(); // 外側の処理がもう取っておいた（その中の処理）
  const snap = bp4TxSnap(g), tx = bp4TxStart(where); let r;
  try { r = call(); } catch (e) { if (!tx.fail) tx.fail = { tag: 'throw', msg: String(e && e.message || e).slice(0, 240) }; try { console.warn('[bp4tx] throw', e); } catch (x) { } } finally { tx.end(); }
  if (!tx.fail) return r;
  return onFail(bp4TxDone(g, tx, snap));
}
// 非同期の処理（試合采配の1節：試合の画面で1球ずつ進め、終わってから節を反映する）
async function bp4TxRunAsync(g, where, call, onFail) {
  if (BP4TXF.cur) return call();
  const snap = bp4TxSnap(g), tx = bp4TxStart(where); let r;
  try { r = await call(); } catch (e) { if (!tx.fail) tx.fail = { tag: 'throw', msg: String(e && e.message || e).slice(0, 240) }; try { console.warn('[bp4tx] throw', e); } catch (x) { } } finally { tx.end(); }
  if (!tx.fail) return r;
  return onFail(bp4TxDone(g, tx, snap));
}
// 物理の反映の失敗は、のみこまれても（ログに出なくても）失敗として数える
{ const _e = bp4Err; bp4Err = function (msg) { const e = _e.apply(this, arguments); try { const tx = BP4TXF.cur; if (tx && !tx.fail) tx.fail = { tag: 'BP3_COMMIT', msg: String(e && e.message || msg).slice(0, 240) }; } catch (x) { } return e; }; }
const bp4TxEmpty = () => ({ games: [], farm: [], notes: [], toasts: [] });
const bp4TxNote = rec => '【物理エンジンのエラー】\n' + bp4TxLines(rec).join('\n');
const bp4TxBad = () => { try { return typeof UC !== 'undefined' && UC ? UC.bad : undefined; } catch (e) { return undefined; } };
const bp4TxQueue = (sc, q0, rec) => { try { if (sc && Array.isArray(sc.queue)) { sc.queue.splice(q0); sc.queue.push({ title: '物理エンジンのエラー', text: bp4TxLines(rec) }); } } catch (e) { } try { if (sc && sc.say) sc.say('物理の処理がエラーになったので、進める前の状態にもどした', bp4TxBad()); } catch (e) { } };
// 1日の処理（朝の処理・プロ野球の画面を開いたとき・「次の日へ」の1日ずつ）
{ const _a = advance; advance = function (g) {
  if (!bp4TxOn(g)) return _a.apply(this, arguments);
  if (BP4TXF.halt && BP4TXF.depth > 0) return bp4TxEmpty(); // 同じ操作の中で、失敗のあとの日は進めない
  return bp4TxRun(g, '1日の処理', () => _a.apply(this, arguments), rec => ({ games: [], farm: [], notes: [bp4TxNote(rec)], toasts: [] }));
}; }
// 監督の1試合（「次の試合へ ▶」：その日の1節だけ）
{ const _k = kmPlayOne; kmPlayOne = function (sc, g, N) {
  if (BP4TXF.halt && BP4TXF.depth > 0 && bp4TxOn(g)) return true; // 失敗のあと：何もしないで「済んだ」と返す（呼んだ側は自動の試合へ進まない）
  if (!bp4TxOn(g)) return _k.apply(this, arguments);
  const q0 = sc && Array.isArray(sc.queue) ? sc.queue.length : 0;
  return bp4TxRun(g, '試合（1節）の処理', () => _k.apply(this, arguments), rec => { bp4TxQueue(sc, q0, rec); return true; });
}; }
// 試合采配の1節（自分の試合を1球ずつ指示して、終わったら節を反映する）
{ const _l = kmLiveRound; kmLiveRound = async function (sc, g, N) {
  if (!bp4TxOn(g)) return _l.apply(this, arguments);
  const q0 = sc && Array.isArray(sc.queue) ? sc.queue.length : 0;
  return bp4TxRunAsync(g, '試合采配の試合', () => _l.apply(this, arguments), rec => { bp4TxQueue(sc, q0, rec); return false; });
}; }
// 「次の日へ」の1回の操作（1日・1週間・1か月）：失敗で止めた印は、この操作の中だけ
{ const _n = soloNext; soloNext = async function () {
  BP4TXF.depth++; if (BP4TXF.depth === 1) BP4TXF.halt = false;
  try { return await _n.apply(this, arguments); } finally { BP4TXF.depth--; if (!BP4TXF.depth) BP4TXF.halt = false; }
}; }
{ const _s = soloStop; soloStop = function (N) { if (BP4TXF.halt && BP4TXF.depth > 0) return true; return _s.apply(this, arguments); }; }
function bp4TxInfo() { return { ver: BP4TX_VER, on: typeof window !== 'undefined' && window.__game ? bp4TxOn(window.__game) : false, n: BP4TXF.n, log: BP4TXF.log.map(x => ({ ...x })), halt: BP4TXF.halt, depth: BP4TXF.depth, covers: ['advance（1日の処理）', 'kmPlayOne（監督の1試合）', 'kmLiveRound（試合采配の1節）'] }; }
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bp4tx = Object.freeze({ info: bp4TxInfo }); } catch (e) { }
