// BASEBALL PHYSICS 1.0 — P5：extras を選ばないとき、P5 の版（headless131）が納品88（P4・headless130）とまったく同じか（BP6-01）
// node bp6_equal.js <headless(P5)> <headless(P4)> <out.json> [days=20]
// モードごと（legacy・shadow・physics-v1）に、同じ種で同じ日数を進め、ゲームの状態全体・乱数・物理の集計をくらべる
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hNew, hOld, outF, daysA = '20'] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hNew) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hOld) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1600)}`); };
const run = async (C, mode, seed, team, days) => {
  const H = new C({ seed, quiet: true }); await H.run({ command: 'newSeason', args: { team } });
  if (mode !== 'legacy') { const r = await H.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error(JSON.stringify(r)); }
  let fails = 0; for (let i = 0; i < days; i++) { const r = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (!r.ok) fails++; }
  const sum = mode !== 'legacy' ? await H.run({ command: 'getPhysicsSummary' }) : null;
  // くらべない欄：extras（P5 で足した欄）・ok、処理時間（ms・msTotal・msPerBall など。実行のたびに変わる時計の値）
  const strip = x => { if (!x) return x; const y = JSON.parse(JSON.stringify(x)); delete y.extras; delete y.ok; const rm = o => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (/^ms/.test(k)) delete o[k]; else rm(o[k]); } }; rm(y); return y; };
  return { state: hash(JSON.stringify(H.G.state)), rng: JSON.stringify(H._rngState()), done: H._N().S.done, fails, sum: sum ? hash(JSON.stringify(strip(sum))) : null, commit: sum && sum.commit ? { applied: sum.commit.applied, errors: sum.commit.errors } : null, extras: sum && sum.extras ? { extras: sum.extras.extras, bunt: sum.extras.bunt.n, doubleoff: sum.extras.doubleoff.n } : null };
};
(async () => {
  const days = +daysA;
  for (const [mode, seed, team] of [['legacy', 31, 'G'], ['shadow', 32, 'T'], ['physics-v1', 33, 'G'], ['physics-v1', 34, 'D']]) {
    try {
      const a = await run(DN, mode, seed, team, days), b = await run(DO, mode, seed, team, days);
      const same = a.state === b.state && a.rng === b.rng && a.sum === b.sum && a.fails === 0 && b.fails === 0;
      T('BP6-01', `extras なしの ${mode}（${team}・種${seed}・${days}日）：P5 の版と納品88（P4）の版で、ゲームの状態全体・乱数・物理の集計（処理時間の欄を除く）がまったく同じ。extras の集計は 0`, same && (!a.extras || (a.extras.bunt === 0 && a.extras.doubleoff === 0 && a.extras.extras.length === 0)), { p5: a, p4: b });
    } catch (e) { T('BP6-01', `${mode} 例外`, false, String(e && e.stack || e)); }
  }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
