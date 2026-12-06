// ===== 修正版 S3：1日の処理の完全な復旧（始める前の検査・途中のエラーで1日まるごと元にもどす） =====
// 計画と合格基準：deliveries/計画/修正版S3_1日の処理の完全な復旧_計画と合格基準.md（コードの前に書いた）
// 1) 始める前の検査（ブラウザ・ヘッドレス）：物理の状態が無効（bp2ModeOf の ok:false＝未知のモード・physics-v1 の版のちがい・追加の処理の設定の誤り）なら、
//    日付・練習・試合・成績・乱数を何も変えずに止める。入口：soloNext（次の日へ・1週間・1か月）・ホストの1日（Game.soloNextDay）・残りの日の advance・kmPlayOne・kmLiveRound。
// 2) 1日まるごとの取り消し（ブラウザ）：「1日」＝その日の自動の練習（1週間・1か月）＋ホストの1日（日付・体力・毎日の処理 HOOKS すべて）。
//    始める前にセーブと同じ中身などを取っておき（bp4tx と同じ写し）、その日の中でのみこまれたエラー（DAYTX_TAG）・物理の反映の失敗・HOOKS が投げたエラーがあれば、
//    全部を元にもどす（日付も進めない）。1週間・1か月の残りの日は進めない。監督の1試合（kmPlayOne）・試合采配（kmLiveRound）も、すべてのモードで同じ方法でもどす。
// 3) ヘッドレス：1日ごとの写しは取らない（命令ごとに全部をもどす仕組みを前から持つ）。命令のエラーとみなす印を DAYTX_TAG にそろえる（headless-api.js が読む）。
// ・ゲームの乱数・AI の判断・試合と物理の計算・1035 FINAL・セーブの形は変えない。セーブに新しいキーを足さない（写しと数はこのモジュールの変数だけ）。
// ・window.__DAYTX_OFF が真なら、この包みは何もしない（修正版 S2 と同じ動き。性能の比べ・もしものとき用）。
// ・もどせないもの：ブラウザの乱数（Math.random）。途中のエラーのとき、引いた分は進んだまま（セーブには入らない）。始める前の検査で止めるときは1回も引かない。
const DAYTX_VER = 's3-daytx-1';
const DAYTX_TAG = /^\[(npb\] day|npb\] ev dispatch|npb\] morning|km\] daily|cpu\] front|cpu\] foreign|farm\] sim|host\] hook|solo\] auto|mgr\] one|live\] round|live\] sim|daytx\])/;
const DAYTX = { n: 0, stop: 0, log: [], pre: null, preFail: null, force: false };
const daytxOff = () => { try { return typeof window !== 'undefined' && !!window.__DAYTX_OFF; } catch (e) { return false; } };
const daytxHL = () => { try { return typeof window !== 'undefined' && !!window.__HEADLESS; } catch (e) { return false; } };
const daytxN = g => { const N = g && g.state && g.state.npb; return N && typeof N === 'object' ? N : null; };
// 写しを取って取り消すのは、ブラウザで、プロ野球の状態があるときだけ（ヘッドレスは命令ごとにもどす。試験だけが force で使う）
const daytxOn = g => !daytxOff() && (!daytxHL() || DAYTX.force) && !!daytxN(g);
// ---- 始める前の検査 ----
function daytxCheck(g) {
  try { const N = daytxN(g); if (!N || typeof bp2ModeOf !== 'function') return null; const m = bp2ModeOf(N); if (m && m.ok) return null;
    return { mode: m ? m.mode : '?', unknown: !!(m && m.unknown), msg: String((m && m.err) || '物理のモードの状態が正しくない').slice(0, 400) }; }
  catch (e) { return null; }
}
const daytxStopLines = (where, chk) => [`${where}の前に止めた：このセーブの物理エンジンの設定は、この版では使えない。`, '日付・練習・試合・二軍・成績・乱数は、何も進めていない。', `理由：${chk.msg}`, 'メニューの「物理エンジン」で legacy・shadow・physics-v1 のどれかを選びなおすと、次から進められる。'];
function daytxStop(g, where, chk, sc) {
  DAYTX.stop++; const rec = { kind: 'stop', where, at: new Date().toISOString(), mode: chk.mode, msg: chk.msg, day: g && g.state ? g.state.day : null };
  DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();
  try { if (typeof BP_LASTERR !== 'undefined' && BP_LASTERR) { BP_LASTERR.n++; BP_LASTERR.msg = ('BP3_COMMIT：' + chk.msg).slice(0, 400); } } catch (e) { } // 理由を BP_LASTERR に残す（ヘッドレスの試合采配の失敗の文が読む）。物理エンジンの数（BP4_S の err）は増やさない＝物理の記録を変えない
  try { console.error('[daytx] stop', `${where}：${chk.msg}`); } catch (e) { } // ヘッドレスは命令のエラーにする（状態はもとから変わっていない）
  const L = daytxStopLines(where, chk);
  if (sc && Array.isArray(sc.queue)) { try { sc.queue.push({ title: '物理エンジンの設定', text: L }); if (sc.say) sc.say('物理エンジンの設定が使えないので、進めずに止めた', daytxBad()); } catch (e) { } }
  else if (g) { try { g.morningNotes = (Array.isArray(g.morningNotes) ? g.morningNotes : []).concat(['【物理エンジンの設定】\n' + L.join('\n')]); } catch (e) { } }
  return rec;
}
const daytxBad = () => { try { return typeof UC !== 'undefined' && UC ? UC.bad : undefined; } catch (e) { return undefined; } };
// ---- 1日まるごとの取り消し ----
const DAYTX_WHAT = { '[npb] day': 'プロ野球の1日の処理', '[npb] ev dispatch': 'その日のできごとの処理', '[npb] morning': '朝の処理', '[km] daily': '監督の毎日の処理', '[cpu] front': 'CPU球団の編成', '[cpu] foreign': 'CPU球団の外国人選手の処理', '[farm] sim': '二軍の試合', '[host] hook': '毎日の処理', '[solo] auto': '自動の練習', '[mgr] one': '監督の1試合', '[live] round': '試合采配の試合', '[live] sim': '試合采配の試合', BP3_COMMIT: '物理エンジン（physics-v1）の処理', throw: '処理' };
const daytxWhat = tag => DAYTX_WHAT[tag] || String(tag || '処理');
function daytxStart(where) {
  const tx = { where, fail: null, daytx: true }, ce = console.error;
  const hook = function (...a) { try { if (BP4TXF.cur === tx && !tx.fail && typeof a[0] === 'string' && DAYTX_TAG.test(a[0])) tx.fail = { tag: (/^\[[^\]]+\]\s*[^\s]*(?:\s(?:dispatch))?/.exec(a[0]) || [a[0]])[0].slice(0, 40), msg: bp4TxErrMsg(a.slice(1)) }; } catch (e) { } return ce.apply(this, a); };
  console.error = hook; BP4TXF.cur = tx; tx.end = () => { if (console.error === hook) console.error = ce; if (BP4TXF.cur === tx) BP4TXF.cur = null; };
  return tx;
}
function daytxDone(g, tx, snap) {
  const hm = bp4TxRestore(g, snap), N = daytxN(g), S = N && N.S;
  const rec = { kind: 'rollback', where: tx.where, at: new Date().toISOString(), cause: tx.fail.tag, msg: tx.fail.msg, day: g.state.day, y: S ? S.y : null, done: S ? S.done : null, lastDay: N ? N.lastDay : null, hmRestored: hm ? hm.restored : null };
  DAYTX.n++; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();
  if (BP4TXF.depth > 0) BP4TXF.halt = true; // 「次の日へ」の1週間・1か月の残りは進めない（soloStop が止める）
  try { console.warn('[daytx] エラーで、その処理の前の状態にもどした', rec); } catch (e) { }
  return rec;
}
function daytxLines(rec) {
  const phys = rec.cause === 'BP3_COMMIT';
  return [`${rec.where}の途中で、${daytxWhat(rec.cause)}がエラーになった。`,
    rec.where === '1日の処理' ? 'その日の処理（日付・練習・試合・二軍・成績・記録）を全部取り消して、進める前の状態にもどした。日付も進めていない。' : '途中まで進んだ分（試合の結果・成績・記録）を全部取り消して、進める前の状態にもどした。',
    `エラー：${rec.msg}`, phys ? 'もう一度進めると、やりなおす。同じエラーが続くときは、物理エンジンの設定で legacy を選ぶと進められる。' : 'もう一度進めると、やりなおす。'];
}
const daytxNote = rec => '【処理のエラー】\n' + daytxLines(rec).join('\n');
function daytxRun(g, where, call, onFail, pre) {
  if (BP4TXF.cur) return call(); // 外側でもう取っておいた
  const snap = pre || bp4TxSnap(g), tx = daytxStart(where); let r;
  try { r = call(); } catch (e) { if (!tx.fail) tx.fail = { tag: 'throw', msg: String(e && e.message || e).slice(0, 240) }; try { console.warn('[daytx] throw', e); } catch (x) { } } finally { tx.end(); }
  if (!tx.fail) return r;
  return onFail(daytxDone(g, tx, snap));
}
async function daytxRunAsync(g, where, call, onFail) {
  if (BP4TXF.cur) return call();
  const snap = bp4TxSnap(g), tx = daytxStart(where); let r;
  try { r = await call(); } catch (e) { if (!tx.fail) tx.fail = { tag: 'throw', msg: String(e && e.message || e).slice(0, 240) }; try { console.warn('[daytx] throw', e); } catch (x) { } } finally { tx.end(); }
  if (!tx.fail) return r;
  return onFail(daytxDone(g, tx, snap));
}
const daytxQueue = (sc, q0, rec) => { try { if (sc && Array.isArray(sc.queue)) { sc.queue.splice(q0); sc.queue.push({ title: '処理のエラー', text: daytxLines(rec) }); } } catch (e) { } try { if (sc && sc.say) sc.say('処理がエラーになったので、進める前の状態にもどした', daytxBad()); } catch (e) { } };
// HOOKS が投げたエラー：登録する関数を包み、投げたら今の取り消しに印をつける（ヘッドレスは見はりに出す）。投げなおして、ホストのいつもの扱いは変えない
const daytxMark = (tag, e) => { try { const tx = BP4TXF.cur; if (tx && tx.daytx && !tx.fail) tx.fail = { tag, msg: String(e && e.message || e).slice(0, 240) }; } catch (x) { } try { if (daytxHL()) console.error(tag, e); } catch (x) { } };
{ if (typeof E !== 'undefined' && E && typeof E.Tn === 'function') { const _tn = E.Tn; E.Tn = function (f) {
  if (typeof f !== 'function') return _tn.apply(this, arguments);
  const w = function () { if (daytxOff()) return f.apply(this, arguments); try { const r = f.apply(this, arguments); if (r && typeof r.then === 'function') r.then(null, e => daytxMark('[host] hook', e)); return r; } catch (e) { daytxMark('[host] hook', e); throw e; } };
  return _tn.call(this, w); }; } }
// 自動の練習（1週間・1か月）：その日の写しは、自動の練習の前から取る
{ const _ap = soloAutoPrac; soloAutoPrac = function (g, N) {
  if (!daytxOn(g) || BP4TXF.cur) return _ap.apply(this, arguments);
  DAYTX.pre = { day: g.state.day, snap: bp4TxSnap(g) }; DAYTX.preFail = null;
  try { return _ap.apply(this, arguments); } catch (e) { DAYTX.preFail = { tag: '[solo] auto', msg: String(e && e.message || e).slice(0, 240) }; throw e; }
}; }
// ホストの1日（日付・体力・毎日の処理すべて）。E.Oa はホストの Game（ブラウザ）・ヘッドレスの代わりの Game
{ const GP = typeof E !== 'undefined' && E && E.Oa && E.Oa.prototype; if (GP && typeof GP.soloNextDay === 'function') { const _sd = GP.soloNextDay; GP.soloNextDay = function () {
  const g = this; if (daytxOff()) return _sd.apply(this, arguments);
  const pre = DAYTX.pre && g.state && DAYTX.pre.day === g.state.day ? DAYTX.pre.snap : null, pf = DAYTX.preFail; DAYTX.pre = null; DAYTX.preFail = null;
  const chk = daytxCheck(g);
  if (chk) { if (pre) { try { bp4TxRestore(g, pre); } catch (e) { } } daytxStop(g, '1日の処理', chk, null); if (BP4TXF.depth > 0) BP4TXF.halt = true; return; }
  if (!daytxOn(g)) return _sd.apply(this, arguments);
  if (pf && pre) { const rec = daytxDone(g, { where: '1日の処理', fail: pf }, pre); g.morningNotes = (g.morningNotes || []).concat([daytxNote(rec)]); return; }
  return daytxRun(g, '1日の処理', () => _sd.apply(this, arguments), rec => { g.morningNotes = (Array.isArray(g.morningNotes) ? g.morningNotes : []).concat([daytxNote(rec)]); }, pre);
}; } }
// 「次の日へ・1週間・1か月」：自動の練習・監督の1試合より前に検査する
{ const _n = soloNext; soloNext = async function (sc, g, N) {
  if (daytxOff()) return _n.apply(this, arguments);
  { const chk = daytxCheck(g); if (chk) { daytxStop(g, '「次の日へ」の処理', chk, sc); return; } }
  const n0 = DAYTX.n, r = await _n.apply(this, arguments);
  // その日を取り消したとき、「〜日すすんだ・〜の朝になった」のままにしない（監督の1試合は daytxQueue が言う）
  try { const L = DAYTX.log[DAYTX.log.length - 1]; if (DAYTX.n > n0 && L && L.kind === 'rollback' && L.where === '1日の処理' && sc && sc.say) { const d = dateOf(g, g.state.day); sc.say(`処理のエラーで止めた（${d.month}月${d.dom}日。エラーの日は取り消した）`, daytxBad()); } } catch (e) { }
  return r;
}; }
// 残りの日の1日の処理（プロ野球を開いたとき）：日付はもう進んでいるので、プロ野球の処理の前で止める・もどす
{ const _a = advance; advance = function (g) {
  if (daytxOff()) return _a.apply(this, arguments);
  const N = daytxN(g), pend = !!(N && g.state && (N.lastDay == null || !Number.isFinite(N.lastDay) || N.lastDay < Number(g.state.day)));
  if (pend && !BP4TXF.cur) { const chk = daytxCheck(g); if (chk) { daytxStop(g, 'プロ野球の1日の処理', chk, null); return { games: [], farm: [], notes: [], toasts: [] }; } }
  if (!pend || !daytxOn(g) || BP4TXF.cur) return _a.apply(this, arguments);
  return daytxRun(g, 'プロ野球の1日の処理', () => _a.apply(this, arguments), rec => ({ games: [], farm: [], notes: [daytxNote(rec)], toasts: [] }));
}; }
// 監督の1試合（「次の試合へ ▶」）
{ const _k = kmPlayOne; kmPlayOne = function (sc, g, N) {
  if (daytxOff()) return _k.apply(this, arguments);
  if (BP4TXF.halt && BP4TXF.depth > 0) return true; // 同じ操作の中で、エラーのあとは進めない
  const chk = daytxCheck(g); if (chk) { daytxStop(g, '試合（1節）の処理', chk, sc); return true; }
  if (!daytxOn(g)) return _k.apply(this, arguments);
  const q0 = sc && Array.isArray(sc.queue) ? sc.queue.length : 0;
  return daytxRun(g, '試合（1節）の処理', () => _k.apply(this, arguments), rec => { daytxQueue(sc, q0, rec); return true; });
}; }
// 試合采配の1節
{ const _l = kmLiveRound; kmLiveRound = async function (sc, g, N) {
  if (daytxOff()) return _l.apply(this, arguments);
  const chk = daytxCheck(g); if (chk) { daytxStop(g, '試合采配の試合', chk, daytxHL() ? null : sc); return false; }
  if (!daytxOn(g)) return _l.apply(this, arguments);
  const q0 = sc && Array.isArray(sc.queue) ? sc.queue.length : 0;
  return daytxRunAsync(g, '試合采配の試合', () => _l.apply(this, arguments), rec => { daytxQueue(sc, q0, rec); return false; });
}; }
function daytxInfo() { return { ver: DAYTX_VER, off: daytxOff(), on: typeof window !== 'undefined' && window.__game ? daytxOn(window.__game) : false, n: DAYTX.n, stop: DAYTX.stop, log: DAYTX.log.map(x => ({ ...x })), tag: String(DAYTX_TAG) }; }
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__daytx = Object.freeze({ info: daytxInfo }); } catch (e) { }
