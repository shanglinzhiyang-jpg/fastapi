// CI4 本体B-2a-2 T17（集計の取り消し）のヘッドレスの道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T17 の (a)(b)(c)。(d) はブラウザの道具 b2a2_rollback_ui.js）。ゲームのコードは変えない。
// node b2a2_rollback.js <headlessDir> <out.json> [--seed 51] [--team G]
//  集計は getCi4Guard（mode all）の答えから、問い合わせごとに変わる欄（requestId・ms）を除いた全部を比べる。
//  (a) liveAbort：strict にして、試合采配の前の集計 G0 → liveStart・liveCommand で 3 回の表まで進めて集計 G1（G0 より増えていること）→ liveAbort → 集計 G2。基準：G2＝G0。
//  (b) 書く命令の失敗：strict で、advanceGames n 3 の中の2日目の毎日の処理（HOOKS の最後）のあとでエラーを投げる（試験の道具だけの注入。修正版 S3 の s3_fault_hl.js と同じ入れ方）。
//      エラーを投げる直前に集計を読み（命令の途中で増えていたことの確かめ）、命令が失敗して状態をもどしたあとの集計が命令の前と同じか。そのあと普通の advanceGames n 1 で増えるか（対照）。
//  (c) liveRestoreInning：strict で、試合采配で 4 回の表まで進める。3 回の表の頭（liveInnings に 3 回の表が出た最初の止まり）での集計を覚え（nRef）、4 回の表まで進めた集計 G1 のあと、
//      liveRestoreInning { inning: 3, half: 'top', rng: 'same' } → 集計 G2。基準（計画のとおり）：rebuilt が増える（G2.rebuilt＞G1.rebuilt）・games が増えない（G2.games＝G1.games）・
//      数えなおされる（G2 の strict の自動の数・球の数が、3 回の表の頭で覚えた数と同じ）。そのあと試合を終えて liveAbort はしない（終わりまで進めた集計も書く）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const seed = Number(opt('seed', 51)), team = opt('team', 'G');
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const guard = async H => { const r = await run(H, 'getCi4Guard', { mode: 'all' }); const { requestId, ms, ...rest } = r; return rest; };
const S = x => JSON.stringify(x);
const short = G => G && { games: G.games, rebuilt: G.rebuilt, modes: G.modes, autoN: G.auto && G.auto.n, actN: G.auto && G.auto.actN, planN: G.auto && G.auto.planN, cont: G.auto && G.auto.guard && G.auto.guard.cont, err: G.err };
const startLive = async H => { const t = () => H.run({ command: 'liveStart', args: { notify: 'every' } }); let ls = await t();
  for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && !(ls.error && ls.error.code === 'NO_GAME')) break; await run(H, 'advanceGames', { n: 1 }); ls = await t(); }
  if (!ls || ls.ok === false) throw new Error('liveStart ' + JSON.stringify(ls && ls.error)); return ls; };
const innings = async H => ((await run(H, 'liveInnings', {})).innings || []);
const has = (L, inn, half) => L.some(x => x.inning === inn && x.half === half);
// 試合采配で、inn 回の表の頭が liveInnings に出るまで進める。途中で 3 回の表の頭に来たら onHead を呼ぶ
async function playUntil(H, r, inn, onHead) {
  let seen3 = false;
  for (let g = 0; g < 3000 && !r.done; g++) {
    const L = await innings(H);
    if (!seen3 && has(L, 3, 'top')) { seen3 = true; if (onHead) await onHead(); }
    if (has(L, inn, 'top')) return { r, reached: true };
    r = await run(H, 'liveCommand', { command: {} });
  }
  return { r, reached: false };
}
const mk = async () => { const H = new DotHeadless({ seed, quiet: true }); await run(H, 'newSeason', { team }); await run(H, 'setCi4Mode', { mode: 'strict' }); await run(H, 'advanceGames', { n: 2 }); return H; };
(async () => {
  const out = { hd: path.basename(hd), seed, team };
  // (a)
  try {
    const H = await mk(); const G0 = await guard(H);
    const r0 = await startLive(H); const p = await playUntil(H, r0, 3, null); const G1 = await guard(H);
    const ab = await run(H, 'liveAbort', {}); const G2 = await guard(H);
    const grew = (G1.auto.n || 0) > (G0.auto.n || 0), same = S(G2) === S(G0);
    out.a = { ok: p.reached && grew ? same : null, why: !p.reached ? '3 回の表まで進めなかった' : !grew ? '試合采配のあいだに集計が増えなかった（確かめられない）' : same ? 'liveAbort のあとの集計が試合采配の前と同じ' : 'liveAbort のあとの集計が試合采配の前とちがう',
      aborted: ab.aborted, G0: short(G0), G1: short(G1), G2: short(G2) };
  } catch (e) { out.a = { ok: null, why: '道具の誤り：' + e.message }; }
  // (b)
  try {
    const H = await mk(); const G0 = await guard(H); H._act(); H.errors.length = 0;
    const i = H.HOOKS.length - 1, o = H.HOOKS[i]; let c = 0, mid = null, fired = 0;
    H.HOOKS[i] = function () { const r = o.apply(this, arguments); if (++c === 2) { H.HOOKS[i] = o; fired = 1; try { const R = H.ev('CI4G_API').read({ mode: 'all' }); mid = { games: R.games, autoN: R.auto && R.auto.n }; } catch (e) { mid = { err: String(e) }; } throw new Error('B-2a-2 T17 の試験のエラー（毎日の処理 HOOKS[' + i + '] のあと、2日目）'); } return r; };
    const rf = await H.run({ command: 'advanceGames', args: { n: 3 } }); H.HOOKS[i] = o;
    const G1 = await guard(H); const rc = await H.run({ command: 'advanceGames', args: { n: 1 } }); const G2 = await guard(H);
    const grewMid = !!(mid && mid.autoN > (G0.auto.n || 0)), failed = !!(rf && rf.ok === false), same = S(G1) === S(G0), ctl = rc && rc.ok !== false && (G2.auto.n || 0) > (G1.auto.n || 0);
    out.b = { ok: fired && failed && grewMid && ctl ? same : null,
      why: !fired ? '注入が届かない（2日目の毎日の処理が呼ばれなかった）' : !failed ? '命令が失敗しなかった' : !grewMid ? '命令の途中で集計が増えていなかった（確かめられない）' : !ctl ? '対照（普通の1試合）で集計が増えなかった' : same ? '失敗して状態をもどしたあとの集計が命令の前と同じ' : '失敗して状態をもどしたあとの集計が命令の前とちがう',
      fired, failed, err: rf && rf.error, rolledBack: rf && rf.rolledBack, mid, G0: short(G0), G1: short(G1), G2: short(G2) };
  } catch (e) { out.b = { ok: null, why: '道具の誤り：' + e.message }; }
  // (c)
  try {
    const H = await mk(); const r0 = await startLive(H); let ref = null;
    const p = await playUntil(H, r0, 4, async () => { ref = await guard(H); });
    const G1 = await guard(H);
    let rr = null, G2 = null, G3 = null;
    if (p.reached && ref) { rr = await run(H, 'liveRestoreInning', { inning: 3, half: 'top', rng: 'same' }); G2 = await guard(H);
      let r = rr; for (let g = 0; g < 3000 && !r.done; g++) r = await run(H, 'liveCommand', { command: {} }); G3 = await guard(H); }
    const rebuiltUp = !!(G2 && G2.rebuilt > G1.rebuilt), gamesSame = !!(G2 && G2.games === G1.games),
      recount = !!(G2 && ref && G2.auto.n === ref.auto.n && G2.auto.actN === ref.auto.actN && S(G2.auto) === S(ref.auto));
    out.c = { ok: p.reached && ref ? (rebuiltUp && gamesSame && recount) : null,
      why: !p.reached || !ref ? '4 回の表まで進めなかった' : [rebuiltUp ? 'rebuilt が増えた' : 'rebuilt が増えない', gamesSame ? 'games は増えない' : 'games が変わった', recount ? '自動の数が 3 回の表の頭の数と同じ（数えなおされた）' : '自動の数が 3 回の表の頭の数とちがう'].join('・'),
      rebuiltUp, gamesSame, recount, restoredInning: rr && rr.restoredInning, rng: rr && rr.rng, ref: short(ref), G1: short(G1), G2: short(G2), G3end: short(G3) };
  } catch (e) { out.c = { ok: null, why: '道具の誤り：' + e.message }; }
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  console.log('B2A2_T17HL', JSON.stringify({ a: out.a && [out.a.ok, out.a.why], b: out.b && [out.b.ok, out.b.why], c: out.c && [out.c.ok, out.c.why] }));
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
