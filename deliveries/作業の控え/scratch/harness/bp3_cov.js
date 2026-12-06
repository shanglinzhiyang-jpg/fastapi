// BASEBALL PHYSICS 1.0 — P3-1：BP2-A05（カバレッジ）を P3-1 の前提で確かめなおす試験
// P2 の BP2-A05 は「野手（fielder）＝未対応」を前提にしていた。P3-1 で野手は「記録のみ」になったので、その前提の部分だけを直した版。
// node bp3_cov.js <headless> <out.json>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 900)}`); };
(async () => {
  try {
    const H = new DotHeadless({ seed: 41, quiet: true }); const r0 = await H.run({ command: 'newSeason', args: { team: 'T' } }); if (!r0.ok) throw new Error('newSeason');
    const f0 = hash(JSON.stringify(H.G.state)) + ':' + H._rngState();
    const cv = await H.run({ command: 'getPhysicsCoverage' });
    const sh = cv.shadow || [], play = cv.play && cv.play.items || [];
    const st = k => (sh.find(x => x.k === k) || {}).st || '';
    const okShadow = ['foul', 'bunt', 'browser'].every(k => /未対応/.test(st(k))) && /記録のみ/.test(st('fielder'));
    const okPlay = !!(cv.play && cv.play.model) && play.length >= 10 && ['commit', 'bunt', 'steal', 'calib'].every(k => play.some(x => x.k === k)) && /仕様/.test((play.find(x => x.k === 'commit') || {}).st || '') && /仮|校正/.test((play.find(x => x.k === 'calib') || {}).st || ''); // P6（r94）：P6 で係数を校正したので、状態は「仮」から「校正（P6）」に変わった（意図した違い）。どちらかを書いていればよい
    T('BP3-A05', 'P3-1 の前提でのカバレッジ：ファウル・バント・ブラウザの画面は「未対応」、野手は「記録のみ（P3-1）」、P3-1 の解決（play）の未対応・簡略・仮の一覧があり、「試合の結果に使わない（commit：仕様）」「係数は仮（calib）」と書く。打球の生成の係数は仮の値と書く。読んでも状態・乱数が変わらない',
      cv.ok && okShadow && okPlay && /仮の値|校正/.test(cv.genNote || '') && cv.physics != null && (hash(JSON.stringify(H.G.state)) + ':' + H._rngState()) === f0,
      { shadow: sh.map(x => x.k + ':' + x.st), play: play.map(x => x.k + ':' + x.st), playModel: cv.play && cv.play.model });
  } catch (e) { T('BP3-A05', '例外', false, String(e && e.stack || e)); }
  fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  const n = R.filter(x => x.st === 'PASS').length; console.log(`${n}/${R.length} PASS`); process.exit(0);
})();
