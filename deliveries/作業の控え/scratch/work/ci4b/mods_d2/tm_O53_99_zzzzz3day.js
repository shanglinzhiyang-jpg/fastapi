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
// 4) 版2（独立した審査のあと。計画 7章）：写しに記事の候補 K68_BUF・監督のまとめの試合 KM_BATCH を足す（R3・R5）。開幕を待つ日は押す前の状態までもどす（R4）。
//    evDispatch が投げたら印（R8）。取り消したときの文に進んだ日数（R9）。閉じ忘れの取り消しを閉じる（R10）。ヘッドレスの試合采配の直し（R1・R2）は headless-live.js。
// ・もどせないもの：ブラウザの乱数（Math.random）。途中のエラーのとき、引いた分は進んだまま（セーブには入らない）。始める前の検査で止めるときは1回も引かない。
const DAYTX_VER = 's3-daytx-4'; // 2：独立した審査の指摘 R3〜R5・R8〜R10 の直し（計画 7章）。3：開幕を待つ日の試合の数の比べ（G-4 の試験で見つけた）。4：S3.1（計画 7.6）原因が物理の反映の失敗なら、前からある物理の失敗の記録 __bp4tx にも残し、題名を「物理エンジンのエラー」にする
const DAYTX_TAG = /^\[(npb\] day|npb\] ev dispatch|npb\] morning|km\] daily|cpu\] front|cpu\] foreign|farm\] sim|host\] hook|solo\] auto|mgr\] one|live\] round|live\] sim|daytx\])/;
const DAYTX = { n: 0, stop: 0, log: [], pre: null, preFail: null, force: false, evd: 0, lastRb: null, press: 0, stale: 0 };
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
  DAYTX.n++; DAYTX.lastRb = rec; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();
  // S3.1（計画 7.6）：物理の反映の失敗（BP3_COMMIT）で取り消したときは、前からある物理の失敗の記録（__bp4tx：bp4TxDone と同じ形）にも残す。S3 の取り消しが外側で先にもどすので、内側の bp4TxRun は記録しない
  if (rec.cause === 'BP3_COMMIT') { try { const r2 = { where: rec.where, at: rec.at, cause: rec.cause, msg: rec.msg, day: rec.day, y: rec.y, done: rec.done, lastDay: rec.lastDay, hmRestored: rec.hmRestored, halt: BP4TXF.depth > 0 }; BP4TXF.n++; BP4TXF.log.push(r2); if (BP4TXF.log.length > 20) BP4TXF.log.shift(); } catch (e) { } }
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
const daytxTitle = rec => rec && rec.cause === 'BP3_COMMIT' ? '物理エンジンのエラー' : '処理のエラー'; // S3.1：原因が物理のときは前の版と同じ題名
const daytxNote = rec => '【' + daytxTitle(rec) + '】\n' + daytxLines(rec).join('\n');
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
const daytxQueue = (sc, q0, rec) => { try { if (sc && Array.isArray(sc.queue)) { sc.queue.splice(q0); sc.queue.push({ title: daytxTitle(rec), text: daytxLines(rec) }); } } catch (e) { } try { if (sc && sc.say) sc.say('処理がエラーになったので、進める前の状態にもどした', daytxBad()); } catch (e) { } };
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
// 審査 R10：閉じ忘れの取り消し（試合采配の約束が決まらないまま画面が閉じた場合など）。一番外の入口で残っていたら閉じて、記録に残す
function daytxStale(where) {
  const t = BP4TXF.cur; if (!t) return false;
  try { if (typeof t.end === 'function') t.end(); } catch (e) { } if (BP4TXF.cur === t) BP4TXF.cur = null;
  DAYTX.stale++; const rec = { kind: 'stale', where, at: new Date().toISOString(), was: t.where || null }; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();
  try { console.warn('[daytx] 閉じ忘れの取り消しを閉じた', rec); } catch (e) { } return true;
}
// 審査 R3・R5：写し（ブラウザの1日の写し bp4TxSnap・ヘッドレスの命令ごとの写し _snapAll の両方が hmVolatile を呼ぶ）に、
//   記事の候補 K68_BUF と、監督の1週間・1か月のまとめにためた試合 KM_BATCH の長さ・行を足す。もどすときは KM_BATCH.games を写しのときの長さに切る
{ const _hv = hmVolatile, _hs = hmVolatileSet;
  hmVolatile = function () { const V = _hv.apply(this, arguments); if (daytxOff() || !V) return V;
    try { V.K68_BUF = K68_BUF.map(x => ({ ...x })); V.KMB = KM_BATCH && Array.isArray(KM_BATCH.games) ? { n: KM_BATCH.games.length, line: KM_BATCH.line } : null; } catch (e) { } return V; };
  hmVolatileSet = function (V) { const r = _hs.apply(this, arguments); if (daytxOff() || !V) return r;
    try { if (Array.isArray(V.K68_BUF)) K68_BUF = V.K68_BUF.map(x => ({ ...x })); if (V.KMB && KM_BATCH && Array.isArray(KM_BATCH.games)) { if (KM_BATCH.games.length > V.KMB.n) KM_BATCH.games.length = V.KMB.n; KM_BATCH.line = V.KMB.line; } } catch (e) { } return r; }; }
// 審査 R8：その日のできごとの配り（evDispatch）が投げたら、のみこまれる所（監督の1試合・試合采配の中）でも、今の取り消しに印をつける（投げなおす。のみこむ側は変えない）
{ const _ed = evDispatch; evDispatch = function () { if (daytxOff()) return _ed.apply(this, arguments); try { return _ed.apply(this, arguments); } catch (e) { DAYTX.evd++; daytxMark('[npb] ev dispatch', e); throw e; } }; }
// 審査 R4：同じ操作の中で取り消したあとは、開幕監査・試合前の確認の窓を出さない（止める）
{ const _tp = tmPregame; tmPregame = async function () { if (!daytxOff() && BP4TXF.halt && BP4TXF.depth > 0) return 'cancel'; return _tp.apply(this, arguments); }; }
{ const _of = oopOpenFlow; oopOpenFlow = async function () { if (!daytxOff() && BP4TXF.halt && BP4TXF.depth > 0) return 'stop'; return _of.apply(this, arguments); }; }
// 審査 R4（続き）：開幕を待つ日の朝の処理（holdfix が名前で呼ぶ morningHook。ホストの1日の外）も、1日と同じに取り消す（advance のあとの deliverMorning のエラー [npb] morning を含む）。
//   毎日の処理（HOOKS）に登録した morningHook は登録したときの関数なので、この包みは通らない（ホストの1日の取り消しの中で動く）
{ const _mh = morningHook; morningHook = async function (g) {
  if (daytxOff() || BP4TXF.cur || !daytxOn(g)) return _mh.apply(this, arguments);
  const N = daytxN(g), pend = !!(N && g.state && (N.lastDay == null || !Number.isFinite(N.lastDay) || N.lastDay < Number(g.state.day)));
  if (!pend) return _mh.apply(this, arguments);
  const chk = daytxCheck(g); if (chk) { daytxStop(g, '朝の処理', chk, null); if (BP4TXF.depth > 0) BP4TXF.halt = true; return; }
  return daytxRunAsync(g, '朝の処理', () => _mh.apply(this, arguments), rec => { g.morningNotes = (Array.isArray(g.morningNotes) ? g.morningNotes : []).concat([daytxNote(rec)]); });
}; }
const daytxCal = g => { try { const d = dateOf(g, g.state.day); return Date.UTC(d.year, d.month - 1, d.dom) / 864e5; } catch (e) { return null; } };
// 版3（G-4 の試験で見つけた不具合）：終わった試合の数は、S が無い（開幕の前）・done が無いときを 0 とみなして比べる。
//   版2は「S が無い（null）」と「開幕の朝の処理で作られた S の done 0」を別のものとして比べ、開幕の日の監督の1試合のエラーで押す前にもどさなかった。
const daytxGames = S => { const v = S ? Number(S.done) : 0; return Number.isFinite(v) ? v : 0; };
// 「次の日へ・1週間・1か月」：自動の練習・監督の1試合より前に検査する
{ const _n = soloNext; soloNext = async function (sc, g, N) {
  if (daytxOff()) return _n.apply(this, arguments);
  if (BP4TXF.depth === 0 && daytxOn(g)) daytxStale('「次の日へ」の操作');
  { const chk = daytxCheck(g); if (chk) { daytxStop(g, '「次の日へ」の処理', chk, sc); return; } }
  // 審査 R4：開幕を待つ日は、押した時点の写しを取る（holdfix・元の soloNext が、1日の写しより前に hold・openFix・カスタムの確定を書くため）
  const N0 = daytxN(g), S0 = N0 && N0.S, hold = BP4TXF.depth === 0 && daytxOn(g) && !!(N0 && N0.mgr && N0.mgr.hold && kmOn(N0));
  const preP = hold ? bp4TxSnap(g) : null, c0 = DAYTX.n + BP4TXF.n, s0 = DAYTX.stop, n0 = DAYTX.n, S0done = { done: S0 ? S0.done : 0 }, day0 = g.state.day, cal0 = daytxCal(g);
  const r = await _n.apply(this, arguments);
  // その操作の中で取り消し・停止があり、試合が1つも終わっていない（日付・S.done が同じ）なら、押す前の状態にもどす
  try { if (preP && (DAYTX.n + BP4TXF.n > c0 || DAYTX.stop > s0)) { const N1 = daytxN(g), S1 = N1 && N1.S;
    if (g.state.day === day0 && daytxGames(S1) === daytxGames(S0done)) { bp4TxRestore(g, preP); DAYTX.press++; const rec = { kind: 'press', where: '開幕を待つ日の「次の日へ」', at: new Date().toISOString(), day: g.state.day, hold: !!(N1 && N1.mgr && N1.mgr.hold) }; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift(); try { console.warn('[daytx] 開幕を待つ日の操作を、押す前の状態にもどした', rec); } catch (e) { } } } } catch (e) { try { console.warn('[daytx] press', e); } catch (x) { } }
  // 審査 R9：その日を取り消したとき、「〜日すすんだ・〜の朝になった」のままにしない。進んだ日数はカレンダーの差（取り消した日は数えない）（監督の1試合は daytxQueue が言う）
  try { const L = DAYTX.lastRb; if (DAYTX.n > n0 && L && L.where === '1日の処理' && sc && sc.say) { const d = dateOf(g, g.state.day), c1 = daytxCal(g), p = c0 != null && cal0 != null && c1 != null ? Math.max(0, Math.round(c1 - cal0)) : 0;
    sc.say(p > 0 ? `${p}日すすんで、処理のエラーで止めた（${d.month}月${d.dom}日。エラーの日は取り消した）` : `処理のエラーで止めた（${d.month}月${d.dom}日。エラーの日は取り消した。日付は進めていない）`, daytxBad()); } } catch (e) { }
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
  if (BP4TXF.halt && BP4TXF.depth > 0) return false; // 同じ操作の中で、エラーのあとは試合采配を始めない（審査 R4）
  daytxStale('試合采配の試合'); // 審査 R10：試合采配は、ほかの取り消しの中からは呼ばれない。残っていれば閉じ忘れ
  const q0 = sc && Array.isArray(sc.queue) ? sc.queue.length : 0;
  return daytxRunAsync(g, '試合采配の試合', () => _l.apply(this, arguments), rec => { daytxQueue(sc, q0, rec); return false; });
}; }
function daytxInfo() { return { ver: DAYTX_VER, off: daytxOff(), on: typeof window !== 'undefined' && window.__game ? daytxOn(window.__game) : false, n: DAYTX.n, stop: DAYTX.stop, evd: DAYTX.evd, press: DAYTX.press, stale: DAYTX.stale, log: DAYTX.log.map(x => ({ ...x })), tag: String(DAYTX_TAG) }; }
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__daytx = Object.freeze({ info: daytxInfo }); } catch (e) { }
