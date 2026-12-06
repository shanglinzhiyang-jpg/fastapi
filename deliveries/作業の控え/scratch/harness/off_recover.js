// 区切り7：エラーのときの完全な状態の復旧の試験（ヘッドレス）
// 命令の途中で、わざと失敗させる（1日と1日のあいだ・1日の途中〈試合のあとの SNS〉・試合の途中〈打席〉）。
// 失敗したら、ゲームの状態・乱数・時計・エンジンの中の記憶が、命令の前とまったく同じにもどり、
// そのまま続けた結果が「一度も失敗しなかったとき」とまったく同じになるか。
// node off_recover.js <headlessDir> <save.json> <out.json> [games] [oldHeadlessDir]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, save, outF, gA, oldDir] = process.argv.slice(2), NG = Number(gA || 6);
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
/* くらべるのはセーブの中身（セーブに書くときにまとめる記録〈SNS の重複よけ〉もそろえた形）と乱数・時計 */
const fp = H => { const j = JSON.parse(H.saveText()); return { state: hash(JSON.stringify(j.state)), rng: H._rngState(), clock: H.w.__detGet ? H.w.__detGet() : null }; };
const gfp = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.k, e.s, e.ls, e.w, e.l, e.sv]), S.done, H._rngState()])); };
const same = (a, b) => a.state === b.state && a.rng === b.rng && a.clock === b.clock;
const INJ = {
  day2: { note: '2日目の始まり（1日目は進んだあと）', on(H) { const d = H._day.bind(H); let c = 0; H.__d = d; H._day = function () { if (++c === 2) throw new Error('わざとの失敗（2日目）'); return d(); }; }, off(H) { H._day = H.__d; } },
  sns2: { info: true, note: '1日の途中（2試合目のあとの SNS の処理）', on(H) { H.w.__injO = H.ev('snsGame'); let c = 0; H.w.__inj = function () { if (++c === 2) throw new Error('わざとの失敗（SNS）'); return H.w.__injO.apply(this, arguments); }; H.ev('snsGame = window.__inj'); }, off(H) { H.ev('snsGame = window.__injO'); } },
  game: { note: '試合の途中（その日の3試合目の計算の途中。選手の能力を80回読んだところ。1試合でおよそ150〜200回読む。試合ごとの乱数・球審・環境を入れかえている最中）', on(H) {
    const o = H.w.__injO = H.ev('simGameBody'), oa = H.w.__injA = H.ev('ensureAb'); let games = 0, inG = 0, k = 0; H.w.__fired = 0;
    H.w.__inj = function* (...a) { const gi = ++games; const it = o.apply(this, a); let x; inG = gi; k = 0; try { x = it.next(); } finally { inG = 0; } while (!x.done) { const v = yield x.value; inG = gi; try { x = it.next(v); } finally { inG = 0; } } return x.value; };
    H.w.__injE = function () { if (inG === 3 && ++k === 80) { H.w.__fired = 1; throw new Error('わざとの失敗（試合の途中）'); } return oa.apply(this, arguments); };
    H.ev('simGameBody = window.__inj'); H.ev('ensureAb = window.__injE'); }, off(H) { H.ev('simGameBody = window.__injO'); H.ev('ensureAb = window.__injA'); } },
};
async function scenario(dir, kind) {
  const { DotHeadless } = require(path.resolve(dir) + '/headless-api.js');
  const H = new DotHeadless({ seed: 11, quiet: true }); const ld = await H.run({ command: 'loadSave', args: { path: save } }); if (!ld.ok) throw new Error('load ' + JSON.stringify(ld.error));
  if (!kind) { const r = await H.run({ command: 'advanceGames', args: { n: NG } }); const g1 = gfp(H), a1 = fp(H); const r2 = await H.run({ command: 'advanceGames', args: { n: NG } }); return { ok: r.ok && r2.ok, game1: g1, after1: a1, after: fp(H), games: H._myGames(H._N()) }; }
  const f0 = fp(H); INJ[kind].on(H); const r1 = await H.run({ command: 'advanceGames', args: { n: NG } }); INJ[kind].off(H); const f1 = fp(H), g1 = gfp(H);
  if (INJ[kind].info) return { failed: !r1.ok, error: r1.error, game1: g1, engineErrors: H.errors.slice(-3), games: H._myGames(H._N()) };
  const r2 = await H.run({ command: 'advanceGames', args: { n: NG } }); const a1 = fp(H); const r3 = await H.run({ command: 'advanceGames', args: { n: NG } });
  return { fired: H.w.__fired, failed: !r1.ok, error: r1.error, stateUnchanged: r1.stateUnchanged, backToBefore: same(f0, f1), before: f0, rolledBack: f1, ok2: r2.ok && r3.ok, after1: a1, after: fp(H), games: H._myGames(H._N()), engineErrors: H.errors.slice(-3) };
}
(async () => {
  const base = await scenario(hdir, null);
  rec('RCV-BASE', base.ok, { note: `失敗させないで ${NG} 試合を2回進めた結果（くらべる元）`, after: base.after, games: base.games });
  for (const k of Object.keys(INJ)) {
    const s = await scenario(hdir, k);
    if (INJ[k].info) { rec('RCV-' + k.toUpperCase(), null, { note: `${INJ[k].note}で失敗させる：エンジンは演出（記事・SNS）の処理のエラーを受けとめて記録し、試合は続ける（命令はエラーにならない）。そのとき、試合側（順位・成績・試合の記録・ゲームの乱数）が、失敗しなかったときと同じか`, commandFailed: s.failed, gameSideSameAsNeverFailed: s.game1 === base.game1, engineErrors: s.engineErrors }); continue; }
    rec('RCV-' + k.toUpperCase(), s.failed && s.stateUnchanged === true && s.backToBefore && s.ok2 && same(s.after1, base.after1) && same(s.after, base.after) && s.games === base.games,
      { fired: s.fired, note: `${INJ[k].note}で失敗させる → エラーを返し、ゲームの状態・乱数・時計が命令の前と同じにもどる → そのまま同じ命令を実行した結果が、一度も失敗しなかったときと、ゲームの状態（全部）・乱数・時計までまったく同じ（さらにもう一度進めても同じ）`, error: s.error, stateUnchanged: s.stateUnchanged, backToBefore: s.backToBefore, sameAsNeverFailed: same(s.after1, base.after1), sameAfterMore: same(s.after, base.after), after: s.after1, base: base.after1, engineErrors: s.engineErrors });
  }
  if (oldDir) { // 参考：O51 までのもどし方（ゲームの状態・乱数・時計だけ）
    const ob = await scenario(oldDir, null), out = {};
    for (const k of Object.keys(INJ)) { if (INJ[k].info) continue; const s = await scenario(oldDir, k); out[k] = { failed: s.failed, backToBefore: s.backToBefore, sameAsNeverFailed: same(s.after1, ob.after1), sameAfterMore: same(s.after, ob.after) }; }
    rec('RCV-OLD', null, { note: 'これまでのもどし方（ゲームの状態・乱数・時計だけをもどし、エンジンの中の記憶はもどさない）で同じことをした結果（参考）', dir: oldDir, results: out });
  }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
