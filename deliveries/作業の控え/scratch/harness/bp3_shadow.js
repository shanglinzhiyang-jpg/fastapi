// BASEBALL PHYSICS 1.0 — P3-1（shadow＋1つのプレーの解決）：bp2_shadow.js を写して、P3-1 の解決（summary.play・log の play）の試験を足したもの。
// もとの P2 の説明：legacy と shadow を同じ種で1シーズンずつ進め、結果・乱数・時計・セーブが完全に同じかをくらべる（BP-025・026）。
// shadow をもう1回進めて、記録が毎回同じか（決定性）も確かめる。記録の打球が有限・上限で止まっていない・旧判定の本塁打の数がリーグの被本塁打の合計と同じか。
// node bp3_shadow.js <headless> <out.json> <case: g2004|f2011> [det=1]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, outF, cas, detArg] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
const CASES = { g2004: ['2004年 巨人 1シーズン', { team: 'G' }, 21], f2011: ['2011年 日本ハム 1シーズン', { team: 'F', leagueYear: 2011 }, 22] };
const [lbl, cfg, seed] = CASES[cas];
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 900)}`); };
const tmp = path.resolve(path.dirname(outF), `bp3_${cas}_tmp`); fs.mkdirSync(tmp, { recursive: true });
const saveOf = async (H, tag) => { const f = path.join(tmp, tag + '.json'); const r = await H.run({ command: 'exportSave', args: { path: f } }); if (!r.ok) throw new Error('save ' + JSON.stringify(r.error)); const raw = JSON.parse(fs.readFileSync(f, 'utf8')); return raw; };
const norm = raw => { const r = JSON.parse(JSON.stringify(raw)); const npb = (r.state || r).npb; const had = { bpMode: npb.bpMode, bpModeVer: npb.bpModeVer }; delete npb.bpMode; delete npb.bpModeVer; if (r.meta) delete r.meta.savedAt; return { j: JSON.stringify(r), had }; };
async function run(shadow) {
  const t0 = process.hrtime.bigint(); const H = new DotHeadless({ seed, quiet: true }); /* 時間は process.hrtime で計る（ヘッドレスの中の Date は決まった結果のモードの時計） */
  const a = await H.run({ command: 'newSeason', args: cfg }); if (!a.ok) throw new Error('newSeason');
  if (shadow) { const m = await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); if (!m.ok) throw new Error('setPhysicsMode ' + JSON.stringify(m.error)); }
  const f = await H.run({ command: 'finishSeason' }); if (!f.ok) throw new Error('finishSeason ' + JSON.stringify(f.error));
  const out = { h: st(H), rng: H._rngState(), clk: H.w.__detGet ? H.w.__detGet() : null, done: H._N().S.done, sec: Number(process.hrtime.bigint() - t0) / 1e9, errors: H.errors.slice(0, 5) };
  const ts = await H.run({ command: 'getTeamStats' }); out.hrAllowed = ts.teams.reduce((a, t) => a + (t.HR_allowed || t.HRallowed || 0), 0); out.hrTeams = ts.teams.reduce((a, t) => a + (t.HR || 0), 0);
  out.save = norm(await saveOf(H, shadow ? 'shadow' + (run.k = (run.k || 0) + 1) : 'legacy'));
  if (shadow) { const B = H.ev('BP2'); out.sum = B.summary(); out.status = (await H.run({ command: 'getPhysicsStatus' })); const L = B.log({ limit: 1000000 }); out.logHash = hash(JSON.stringify(L.items)); out.logN = L.total; out.items = L.items; }
  return out;
}
(async () => {
  const L = await run(false); console.log(`legacy ${lbl}: ${L.sec}s h=${L.h}`);
  const S1 = await run(true); console.log(`shadow ${lbl}: ${S1.sec}s h=${S1.h}`);
  T('BP3S-ID-' + cas, `${lbl}（種${seed}）：legacy と shadow で、順位・成績・選手・乱数の状態のハッシュが同じ`, L.h === S1.h && L.done === S1.done, { legacy: L.h, shadow: S1.h, done: [L.done, S1.done] });
  T('BP3S-RNG-' + cas, `${lbl}：ゲームの乱数の状態・決まった結果のモードの時計が同じ（shadow はゲームの乱数を1回も引かず、時計も進めない）`, L.rng === S1.rng && L.clk === S1.clk, { rng: [String(L.rng).slice(0, 40), String(S1.rng).slice(0, 40)], clk: [L.clk, S1.clk] });
  T('BP3S-SAVE-' + cas, `${lbl}：セーブの中身が、物理のモードの2項目（bpMode・bpModeVer）と保存した時刻を除いて1文字も違わない。legacy のセーブには物理の項目がない`, L.save.j === S1.save.j && L.save.had.bpMode === undefined && S1.save.had.bpMode === 'shadow', { same: L.save.j === S1.save.j, bytes: [L.save.j.length, S1.save.j.length], legacyHad: L.save.had, shadowHad: S1.save.had });
  const s = S1.sum;
  T('BP3S-FIN-' + cas, `${lbl}：shadow の記録の打球がすべて有限・上限（時間・回数）で止まった打球なし・記録の失敗なし`, s.n > 0 && s.finite === s.n && s.cap === 0 && s.errors === 0, { n: s.n, finite: s.finite, cap: s.cap, errors: s.errors, errLast: s.errLast });
  const K = s.byKind || {}, kR = K.R || { n: 0, hrLegacy: 0 };
  T('BP3S-HR-' + cas, `${lbl}：記録した公式戦（試合の種類 R）の旧判定の本塁打の数＝リーグ全体の被本塁打の合計（記録がインプレーの打球をもらさず通っている。公式戦でない試合の打球は別に数える）`, kR.hrLegacy === L.hrAllowed, { logLegacyHR_R: kR.hrLegacy, leagueHRallowed: L.hrAllowed, leagueHRbat: L.hrTeams, allKinds: K });
  T('BP3S-KIND-' + cas, `${lbl}：すべての記録に試合の種類がついている（わからない「?」がない）`, !K['?'] && Object.values(K).reduce((a, x) => a + x.n, 0) === s.n, { kinds: Object.fromEntries(Object.entries(K).map(([k, v]) => [k, v.n])), n: s.n });
  const it = S1.items, keys = new Set(it.map(r => JSON.stringify(r.key)));
  const bad = it.filter(r => !(r.gen.vKmh >= 25 && r.gen.vKmh <= 195 && r.gen.th >= -70 && r.gen.th <= 85 && Math.abs(r.gen.ph) <= 80 && r.ok));
  T('BP3S-REC-' + cas, `${lbl}：記録に残った打球（最大2万件）の打球の速さ・角度・方向が決めた範囲の中、乱数の材料（試合の種・表裏・回・投球数・打者・投手）が打球ごとに違う`, bad.length === 0 && keys.size === it.length, { kept: it.length, total: s.n, outOfRange: bad.length, uniqueKeys: keys.size });
  if (detArg !== '0') {
    const S2 = await run(true); console.log(`shadow#2 ${lbl}: ${S2.sec}s`);
    const strip = x => { const y = JSON.parse(JSON.stringify(x)); delete y.msTotal; delete y.msPerBall; if (y.play) { delete y.play.msTotal; delete y.play.msPerBall; } return JSON.stringify(y); };
    T('BP3S-DET-' + cas, `${lbl}：shadow を同じ種でもう1回：試合の結果も、物理の記録（集計・残った記録すべて）も同じ`, S2.h === S1.h && strip(S2.sum) === strip(S1.sum) && S2.logHash === S1.logHash, { h: [S1.h, S2.h], log: [S1.logHash, S2.logHash] });
  }
  // ---- P3-1：1つのプレーの解決 ----
  const P = s.play || {};
  T('BP3S-PLAY-' + cas, `${lbl}：記録した打球すべてで P3-1 の解決が動いた（解決の数＝記録の数）。失敗・エラー・時刻の逆転・数でない時刻が0`, P.n === s.n && P.n > 0 && P.errors === 0 && P.ok === P.n && P.monotonic === P.n && P.finite === P.n, { n: s.n, play: { n: P.n, ok: P.ok, errors: P.errors, errLast: P.errLast, monotonic: P.monotonic, finite: P.finite } });
  const known = new Set(['GO', 'FO', 'LO', 'FC', 'ROE', '1B', '1B内', '2B', '2B規', '3B', 'HR', 'FOUL']), badC = Object.keys(P.codes || {}).filter(c => !known.has(c));
  const itP = it.filter(r => r.play), badP = itP.filter(r => { const p = r.play; const occ = (p.bases || []).filter(Boolean); return !p.ok || new Set(occ).size !== occ.length || (p.code === 'FOUL' && (p.outs || p.runs.length)) || p.outs > 3; });
  T('BP3S-REC-' + cas, `${lbl}：記録に残った打球の解決（最大2万件）：結果の区分が決めたものだけ、同じ塁に2人いない、ファウルでアウト・得点なし、アウトは3つまで。残った記録のすべてに play がある`, badC.length === 0 && badP.length === 0 && itP.length === it.length, { codes: P.codes, unknown: badC, kept: it.length, withPlay: itP.length, bad: badP.slice(0, 3).map(r => r.play) });
  T('BP3S-DIST-' + cas, `${lbl}：旧判定と物理の解決のくらべ（参考。係数は仮で、合格の条件にしない。校正は P6）`, 'INFO', { rates: P.rates, cls: P.cls, why: P.why, msPerBall: P.msPerBall, eventsPerBall: P.eventsPerBall });
  const sec = { legacy: L.sec, shadow: S1.sec, msPerBall: s.msPerBall, msTotal: s.msTotal };
  T('BP3S-TIME-' + cas, `${lbl}：1シーズンの時間（参考。shadow で増える時間）`, 'INFO', sec);
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ case: cas, lbl, seed, R, pass, fail, summary: s, sample: it.slice(0, 30), timing: sec }, null, 1));
  console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
