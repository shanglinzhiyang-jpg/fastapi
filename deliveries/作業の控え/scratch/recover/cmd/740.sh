kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; M=$S/work/s3/mods_s3b/tm_O53_99_zzzzz3day.js; python3 - "$M" <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1, (s.count(a), a[:60])
    s=s.replace(a,b)
rep("const DAYTX_VER = 's3-daytx-1';","const DAYTX_VER = 's3-daytx-2'; // 2：独立した審査の指摘 R3〜R5・R8〜R10 の直し（計画 7章）")
rep("const DAYTX = { n: 0, stop: 0, log: [], pre: null, preFail: null, force: false };","const DAYTX = { n: 0, stop: 0, log: [], pre: null, preFail: null, force: false, evd: 0, lastRb: null, press: 0, stale: 0 };")
rep("  DAYTX.n++; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();\n  if (BP4TXF.depth > 0) BP4TXF.halt = true; // 「次の日へ」の1週間・1か月の残りは進めない（soloStop が止める）",
    "  DAYTX.n++; DAYTX.lastRb = rec; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();\n  if (BP4TXF.depth > 0) BP4TXF.halt = true; // 「次の日へ」の1週間・1か月の残りは進めない（soloStop が止める）")
# R10 helper + R3/R5 + R8 + R4 dialog guards: insert before the soloNext wrapper block
anchor="// 「次の日へ・1週間・1か月」：自動の練習・監督の1試合より前に検査する\n"
add = r'''// 審査 R10：閉じ忘れの取り消し（試合采配の約束が決まらないまま画面が閉じた場合など）。一番外の入口で残っていたら閉じて、記録に残す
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
const daytxCal = g => { try { const d = dateOf(g, g.state.day); return Date.UTC(d.year, d.month - 1, d.dom) / 864e5; } catch (e) { return null; } };
'''
rep(anchor, add+anchor)
old_sn = s[s.index("{ const _n = soloNext; soloNext = async function (sc, g, N) {"):s.index("// 残りの日の1日の処理")]
new_sn = r'''{ const _n = soloNext; soloNext = async function (sc, g, N) {
  if (daytxOff()) return _n.apply(this, arguments);
  if (BP4TXF.depth === 0 && daytxOn(g)) daytxStale('「次の日へ」の操作');
  { const chk = daytxCheck(g); if (chk) { daytxStop(g, '「次の日へ」の処理', chk, sc); return; } }
  // 審査 R4：開幕を待つ日は、押した時点の写しを取る（holdfix・元の soloNext が、1日の写しより前に hold・openFix・カスタムの確定を書くため）
  const N0 = daytxN(g), S0 = N0 && N0.S, hold = BP4TXF.depth === 0 && daytxOn(g) && !!(N0 && N0.mgr && N0.mgr.hold && kmOn(N0));
  const preP = hold ? bp4TxSnap(g) : null, c0 = DAYTX.n + BP4TXF.n, s0 = DAYTX.stop, n0 = DAYTX.n, done0 = S0 ? S0.done : null, day0 = g.state.day, cal0 = daytxCal(g);
  const r = await _n.apply(this, arguments);
  // その操作の中で取り消し・停止があり、試合が1つも終わっていない（日付・S.done が同じ）なら、押す前の状態にもどす
  try { if (preP && (DAYTX.n + BP4TXF.n > c0 || DAYTX.stop > s0)) { const N1 = daytxN(g), S1 = N1 && N1.S;
    if (g.state.day === day0 && (S1 ? S1.done : null) === done0) { bp4TxRestore(g, preP); DAYTX.press++; const rec = { kind: 'press', where: '開幕を待つ日の「次の日へ」', at: new Date().toISOString(), day: g.state.day, hold: !!(N1 && N1.mgr && N1.mgr.hold) }; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift(); try { console.warn('[daytx] 開幕を待つ日の操作を、押す前の状態にもどした', rec); } catch (e) { } } } } catch (e) { try { console.warn('[daytx] press', e); } catch (x) { } }
  // 審査 R9：その日を取り消したとき、「〜日すすんだ・〜の朝になった」のままにしない。進んだ日数はカレンダーの差（取り消した日は数えない）（監督の1試合は daytxQueue が言う）
  try { const L = DAYTX.lastRb; if (DAYTX.n > n0 && L && L.where === '1日の処理' && sc && sc.say) { const d = dateOf(g, g.state.day), c1 = daytxCal(g), p = c0 != null && cal0 != null && c1 != null ? Math.max(0, Math.round(c1 - cal0)) : 0;
    sc.say(p > 0 ? `${p}日すすんで、処理のエラーで止めた（${d.month}月${d.dom}日。エラーの日は取り消した）` : `処理のエラーで止めた（${d.month}月${d.dom}日。エラーの日は取り消した。日付は進めていない）`, daytxBad()); } } catch (e) { }
  return r;
}; }
'''
s = s.replace(old_sn, new_sn)
rep("  const chk = daytxCheck(g); if (chk) { daytxStop(g, '試合采配の試合', chk, daytxHL() ? null : sc); return false; }\n  if (!daytxOn(g)) return _l.apply(this, arguments);\n",
    "  const chk = daytxCheck(g); if (chk) { daytxStop(g, '試合采配の試合', chk, daytxHL() ? null : sc); return false; }\n  if (!daytxOn(g)) return _l.apply(this, arguments);\n  daytxStale('試合采配の試合'); // 審査 R10：試合采配は、ほかの取り消しの中からは呼ばれない。残っていれば閉じ忘れ\n")
rep("n: DAYTX.n, stop: DAYTX.stop, log:", "n: DAYTX.n, stop: DAYTX.stop, evd: DAYTX.evd, press: DAYTX.press, stale: DAYTX.stale, log:")
open(p,'w',encoding='utf-8').write(s)
print('ok')
PY
node --check $M && echo SYNTAX_OK; diff $S/work/s3/mods_s3/tm_O53_99_zzzzz3day.js $M | grep -c '^[<>]'