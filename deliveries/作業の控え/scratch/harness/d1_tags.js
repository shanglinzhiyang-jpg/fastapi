// 修正版 S3 の D-1（S3 を作る前に、今の版で測る）：ふつうに遊んだとき、毎日の処理でのみこまれたエラー（S3 で取り消しの対象にする印）が出るか
// node d1_tags.js <headlessDir> <out.json> <mode> [seed=41]
// 1シーズン（日本シリーズ・オフ・次の年の開幕から5試合）を進め、console.error の印ごとの数を数える（quiet のときヘッドレスは H.errors に集める）。
const fs = require('fs'), path = require('path');
const [hdir, outF, mode, seedA] = process.argv.slice(2), SEED = +(seedA || 41);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const FATAL = /^\[(npb\] day|npb\] morning|km\] daily|cpu\] front|cpu\] foreign|farm\] sim|host\] hook|solo\] auto|mgr\] one|live\] round|live\] sim|daytx\])/;
const out = { hdir, mode, seed: SEED, steps: [], tags: {}, fatal: {}, fatalSamples: [], hookErr: 0 };
const save = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
(async () => {
  const t0 = Date.now(), H = new DotHeadless({ seed: SEED, quiet: true });
  let seen = 0;
  const take = label => { const a = H.errors.slice(seen); seen = H.errors.length; let nf = 0;
    for (const m of a) { const s = String(m); const k = (/^\[[^\]]+\]\s*\S*/.exec(s) || ['(印なし)'])[0].slice(0, 40); out.tags[k] = (out.tags[k] || 0) + 1;
      if (/^hook /.test(s)) out.hookErr++;
      if (FATAL.test(s) || /^hook /.test(s)) { nf++; out.fatal[k] = (out.fatal[k] || 0) + 1; if (out.fatalSamples.length < 20) out.fatalSamples.push({ at: label, m: s.slice(0, 300) }); } }
    const N = H._N(); out.steps.push({ label, errs: a.length, fatal: nf, y: N && N.S ? N.S.y : null, done: N && N.S ? N.S.done : null, day: H.G.state ? H.G.state.day : null, sec: Math.round((Date.now() - t0) / 1000) }); save(); };
  const run = async (c, a) => { const r = await H.run({ command: c, args: a || {} }); if (!r.ok) out.steps.push({ label: c + ' ok:false', err: r.error }); return r; };
  await run('newSeason', { team: 'G' }); if (mode !== 'legacy') await run('setPhysicsMode', { mode }); take('newSeason');
  for (let m = 0; m < 8; m++) { const r = await run('advanceMonth'); take('advanceMonth' + m); const N = H._N(); if (!r.ok || !N.S || N.S.done >= N.S.N) break; }
  await run('finishSeason'); take('finishSeason');
  await run('finishPostseason'); take('finishPostseason');
  const y = H._N().S.y; let d = 0; for (; d < 400 && H._N().S && H._N().S.y === y; d++) { H._act(); H.G.soloNextDay(); H.G.morningNotes = []; }
  take('offseason days ' + d);
  await run('advanceGames', { n: 5 }); take('nextSeason 5 games');
  out.total = H.errors.length; out.sec = Math.round((Date.now() - t0) / 1000); out.fatalTotal = Object.values(out.fatal).reduce((a, b) => a + b, 0);
  save(); console.log(JSON.stringify({ mode, total: out.total, fatalTotal: out.fatalTotal, fatal: out.fatal, tags: out.tags, sec: out.sec })); process.exit(0);
})().catch(e => { console.log('EXC ' + (e && e.stack || e)); out.exc = String(e && e.stack || e); save(); process.exit(1); });
