// 修正24：チームの盗塁数のバランスの試験
// node off_sbal.js <headlessDir（新）> <save.json（シーズン中）> <out.json> <seasonDir（sb_season.js の結果：new_<seed>.json / old_<seed>.json）> <seeds（7,11,23）>
const fs = require('fs'), path = require('path');
const [hd, save, outF, sdir, seedsS = '7,11,23'] = process.argv.slice(2);
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 3000)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const mk = (seed = 7) => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed, quiet: true }); H.loadSave(save); return H; };
(async () => { try {
  // 1. 1シーズン（2005年・開幕の前から最後まで）を3つの種で、修正後と修正前（同じエンジンで修正24を切った状態＝修正前と同じ計算）
  const seeds = seedsS.split(',').map(Number), rd = (k, s) => JSON.parse(fs.readFileSync(path.join(sdir, `${k}_${s}.json`), 'utf8'));
  const sum = k => seeds.map(s => { const o = rd(k, s), sb = o.rows.reduce((a, r) => a + r.sb, 0), cs = o.rows.reduce((a, r) => a + r.cs, 0); return { seed: s, total: o.total, min: o.min, max: o.max, ratio: o.ratio, sd: o.sd, pct: +(sb / (sb + cs)).toFixed(3), minPct: Math.min(...o.rows.map(r => r.pct)), top: o.rows.slice(0, 3).map(r => `${r.t}${r.sb}`).join(' '), bottom: o.rows.slice(-3).map(r => `${r.t}${r.sb}`).join(' '), leader: (() => { let b = null; for (const r of o.rows) for (const x of r.reg) { const m = x.match(/^(.+?):(\d+)\//); if (m && (!b || +m[2] > b[1])) b = [m[1], +m[2]]; } return b ? `${b[0]} ${b[1]}` : null; })() }; });
  const A = sum('new'), Bo = sum('old'), avg = (L, k) => +(L.reduce((a, x) => a + x[k], 0) / L.length).toFixed(2);
  const ok1 = avg(A, 'ratio') <= 4.5 && Math.min(...A.map(x => x.min)) >= 15 && Math.max(...A.map(x => x.max)) <= 130 && avg(A, 'sd') < avg(Bo, 'sd') * 0.7 && Math.abs(avg(A, 'total') / avg(Bo, 'total') - 1) <= 0.2 && avg(A, 'pct') >= 0.65;
  rec('SB-SEASON', ok1, { note: '2005年の1シーズン（開幕の前から最後まで・130試合）を3つの種で。修正後：チームの盗塁の最多÷最少の平均4.5倍以下、最少15以上、最多130以下、ばらつき（標準偏差）が修正前の7割未満、リーグ全体の盗塁数は修正前の±20%、リーグ全体の成功率65%以上。修正前は同じエンジンで修正24を切った状態（修正前と同じ計算：試験 SB-OFF）', new: A, old: Bo, avg: { new: { ratio: avg(A, 'ratio'), sd: avg(A, 'sd'), total: avg(A, 'total'), pct: avg(A, 'pct') }, old: { ratio: avg(Bo, 'ratio'), sd: avg(Bo, 'sd'), total: avg(Bo, 'total'), pct: avg(Bo, 'pct') } } });
  // 2. 修正24を切ると、修正前のエンジンとまったく同じシーズン（1つめの種）
  { const o = rd('off', seeds[0]), b = rd('base', seeds[0]); const same = JSON.stringify(o.rows.map(r => [r.t, r.sb, r.cs])) === JSON.stringify(b.rows.map(r => [r.t, r.sb, r.cs])) && o.total === b.total;
    rec('SB-OFF', same, { note: `修正24を切る（SB_BAL.on=false）と、修正23までのエンジン（headless73）と同じ種で、チームごとの盗塁・盗塁死がまったく同じ（種${seeds[0]}）`, off: o.rows.map(r => `${r.t}${r.sb}/${r.cs}`).join(' '), base: b.rows.map(r => `${r.t}${r.sb}/${r.cs}`).join(' ') }); }
  // 3. 個人の差・監督の作戦の順番は変わらない（同じ場面で、速い走者ほど・機動力の作戦ほど多く試みる）
  { const H = mk(), N = H._N(), base = H.ev('sbBase'), stO = H.ev('sbStOf'), P = id => N.L.players[id];
    const runners = Object.values(N.L.players).filter(p => p && p.team && p.pos !== 'P' && num(p.spd) >= 45).sort((a, b) => stO(a) - stO(b)); const slow = runners[Math.floor(runners.length * 0.3)], mid = runners[Math.floor(runners.length * 0.6)], fast = runners[runners.length - 1];
    const T = sty => ({ id: 'T', sty, lineup: N.L.teams.T.bat.slice(0, 9) }), Bt = sty => ({ T: T(sty), runs: 0 }), Fo = { runs: 0, T: { carm: 50, csA: 50, pop: 50, cthr: 50 } };
    const v = (p, sty) => base(Bt(sty), Fo, p, stO(p), 50, 50, 1, P), byP = [slow, mid, fast].map(p => +v(p, 'std').toFixed(4)), bySty = ['ippatsu', 'kyoda', 'std', 'kan', 'kidou'].map(s => { const b = Bt(s); return +base(b, Fo, fast, stO(fast), 50, 50, H.ev('sbStyle')(b.T, 0), P).toFixed(4); });
    const inc = L => L.every((x, i) => i === 0 || x >= L[i - 1] - 1e-12) && L[L.length - 1] > L[0];
    rec('SB-ORDER', inc(byP) && inc(bySty), { note: '同じ場面（ふつうの投手・捕手・同点）で：盗塁の力が低い・中くらい・高い走者の順に試みる割合が大きい。いちばん速い走者で、監督の作戦が一発長打・強打・標準・堅実・機動力の順に大きい（作戦の倍率は1からのへだたりを6割にちぢめたが、順番は同じ）', runners: [slow, mid, fast].map(p => `${p.n}(${Math.round(stO(p))})`), byRunner: byP, byStyle: bySty }); }
  // 4. セーブして読みこみ直しても同じ（チームの倍率は、試合の前の今季の成績から計算する）
  { const H1 = mk(5); await H1.run({ command: 'advanceGames', args: { n: 10 } }); const N1 = H1._N();
    const H2 = mk(5); await H2.run({ command: 'advanceGames', args: { n: 5 } }); const f = path.join(path.dirname(outF), 'sbal_mid.json'); H2.exportSave(f); fs.rmSync(f + '.manifest.json', { force: true });
    const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H3 = new DotHeadless({ seed: 5, quiet: true }); H3.loadSave(f); let err = null;
    try { await H3.run({ command: 'advanceGames', args: { n: 5 } }); } catch (e) { err = String(e); } const N3 = H3._N();
    const st = N => JSON.stringify(N.S.st), sbT = (H, N) => { const B = H.ev('B'), o = {}; for (const [id, a] of Object.entries(N.S.bs)) { const p = N.L.players[id]; if (p && p.team) o[p.team] = (o[p.team] || 0) + (a[B.SB] || 0) * 1000 + (a[B.CS] || 0); } return JSON.stringify(o); };
    rec('SB-SAVE', !err && st(N1) === st(N3) && sbT(H1, N1) === sbT(H3, N3), { note: '同じセーブから10日続けて進めた場合と、5日進めて書き出し→別のエンジン（同じ種で作る）で読みこんで5日進めた場合で、順位表とチームごとの盗塁・盗塁死がまったく同じ（チームの倍率は試合の前の今季の成績から毎回計算し、覚えておく値はセーブにも乱数にも入らない）。読みこんだセーブでエラーなし。※はじめの版の試験は、読みこむエンジンをちがう種で作っていて不合格だった。修正前のエンジン（headless73）でも同じやり方で結果が変わる（ヘッドレスは作るときの種を読みこみのあとも使う）ので、試験の誤り。同じ種に直した', err, cont: sbT(H1, N1), reload: sbT(H3, N3) });
  }
} catch (e) { rec('SB-ERROR', false, { err: String(e && e.stack || e).slice(0, 1500) }); } process.exit(0); })();
function num(v) { return Number(v) || 0; }
