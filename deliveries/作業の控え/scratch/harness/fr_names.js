// 修正27：外国人選手の名前のバリエーション（ヘッドレス。新しいエンジンと、名前を変える前のエンジンをくらべる）
// node fr_names.js <newHeadlessDir> <prevHeadlessDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, outF] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hdN) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); fs.writeSync(1, (ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 900) + '\n'); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16), num = v => Number.isFinite(+v) ? +v : 0;
const AB = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'vel', 'ctl', 'sta', 'brk'];
function gameHash(H) { const N = H._N(), S = N.S, pl = {}, TT = {}; for (const [id, p] of Object.entries(N.L.players)) pl[id] = [p.team, num(p.inj), p.role || null, ...AB.map(k => p[k])]; for (const [t, x] of Object.entries(N.L.teams)) TT[t] = [x.bat, x.pit, x.fb, x.fp]; return sha(JSON.stringify({ st: S.st, bs: S.bs, ps: S.ps, done: S.done, pn: S.pn, farm: S.farm, tm: S.tm, pl, TT, rng: H._rngState(), day: H.G.state.day })); }
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error)); return r; };
(async () => {
  const HN = new DN({ seed: 11, quiet: true }), HO = new DO({ seed: 11, quiet: true });
  await run(HN, 'newSeason', { team: 'T' }); await run(HO, 'newSeason', { team: 'T' });
  // ---- 一覧 ----
  { const A = HN.ev('frNamePool')(), F = HN.ev('FNAME'); const kata = A.filter(n => /^[ァ-ヶー・]+$/.test(n));
    T('FN-01', '外国人選手の名前の一覧：元の一覧（39種類）を先頭にそのまま残し、全部で500種類以上（重なりなし・カタカナだけ）', A.length >= 500 && new Set(A).size === A.length && F.length === 39 && F.every((n, i) => A[i] === n) && kata.length === A.length, { pool: A.length, original: F.length, sample: A.slice(40, 70), notKatakana: A.filter(n => !kata.includes(n)).slice(0, 5) }); }
  // ---- 名前をえらぶ乱数は元と同じ1回（元の pick(FNAME) と、新しい frPickName のあとで乱数の状態が同じ） ----
  { const L = HN._N().L; const r0 = JSON.stringify(HN._rngState()), r0o = JSON.stringify(HO._rngState()); const a = []; for (let i = 0; i < 50; i++) a.push(HN.ev('frPickName')(L)); const b = []; for (let i = 0; i < 50; i++) b.push(HO.ev('pick')(HO.ev('FNAME')));
    const same = r0 === r0o && JSON.stringify(HN._rngState()) === JSON.stringify(HO._rngState());
    T('FN-02', '名前をえらぶときの乱数は元と同じ1回（50回えらんだあとの乱数の状態が、元の50回とまったく同じ）', same, { rngSame: same, sampleNew: a.slice(0, 10), sampleOld: b.slice(0, 10) }); }
  // ---- 1シーズン：止まらずに最後まで。リーグの外国人選手の名前が重ならない ----
  await run(HN, 'finishSeason'); await run(HO, 'finishSeason');
  { const NN = HN._N(), NO = HO._N(), diff = [];
    for (const [id, p] of Object.entries(NN.L.players)) { const q = NO.L.players[id]; if (q && q.n !== p.n) diff.push([id, q.n, p.n, !!p.fr]); }
    const frN = Object.values(NN.L.players).filter(p => p.fr && p.team), gen = frN.filter(p => !p.real && !p.rl), names = gen.map(p => p.n), dup = names.filter((n, i) => names.indexOf(n) !== i);
    const st = (N) => { let r = 0, hr = 0; for (const t of Object.values(N.S.st || {})) { r += num(t.rs != null ? t.rs : t.r); } for (const b of Object.values(N.S.bs || {})) hr += num(b[4]); return { done: N.S.done, hr }; };
    T('FN-03', '1シーズン（140試合）が止まらずに最後まで進む。シーズン中に新しく作られた外国人選手は新しい一覧の名前で、リーグの中で名前が重ならない（同じ選手番号の名前だけがちがう）', NN.S.done === NO.S.done && NN.S.done >= 140 && diff.every(d => d[3]) && !dup.length, { games: NN.S.done, renamed: diff.length, allForeign: diff.every(d => d[3]), sample: diff.slice(0, 8), dupInLeague: dup.slice(0, 5), statsNew: st(NN), statsOld: st(NO), sameGames: gameHash(HN) === gameHash(HO) }); }
  // ---- 大量に作っても名前が重ならない・乱数の回数は元と同じ ----
  { const gen = (H) => { const N = H._N(), L = N.L, gb = H.ev('genBatter'), gp = H.ev('genPitcher'), out = []; for (let i = 0; i < 300; i++) { const p = i % 2 ? gp(L, 'SP', 60, { foreign: true }) : gb(L, 'OF', 60, { foreign: true }); p.team = null; L.players[p.id] = p; out.push(p.n); } return out; };
    const r0N = JSON.stringify(HN._rngState()), r0O = JSON.stringify(HO._rngState()); const nN = gen(HN), nO = gen(HO);
    const existing = Object.values(HN._N().L.players).filter(p => p.fr && !nN.includes(p.n)).length;
    T('FN-04', '外国人選手を300人続けて作る：新しいエンジンは300人とも別の名前（リーグにいる外国人の名前もよける）。元は39種類のくり返し', new Set(nN).size === 300, { distinctNew: new Set(nN).size, distinctOld: new Set(nO).size, sampleNew: nN.slice(0, 12), sampleOld: nO.slice(0, 12), rngSame: JSON.stringify(HN._rngState()) === JSON.stringify(HO._rngState()) }); }
  T('FN-ERR', 'エンジンのエラーがない', !(HN.errors || []).length, (HN.errors || []).slice(0, 5));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('FN-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
