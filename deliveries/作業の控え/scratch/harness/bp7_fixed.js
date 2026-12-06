// P6（校正）：決まった打球の組（同じ打球）の上で、守備・走塁の係数や能力を変えたときの結果をくらべる
// node bp7_fixed.js make <headless> <ballset.json> <seed> <days>      … physics-v1 で進めて、公式戦の打球（初速・角度・方向・回転・打者の左右）を書き出す
// node bp7_fixed.js run  <headless> <ballset.json> <out.json> '<case json>'
//   case：{ label, fld:{能力:値}（守る9人すべて）, pos:{守備位置:{能力:値}}, bat:{能力:値}（打者走者）, run:{能力:値}（走者）, runners:[0|1,0|1,0|1], outs, park:'std'|球場の名前, limit }
// ゲームは変えない（ヘッドレスの中の BP3.resolve を、決まった入力で呼ぶだけ。乱数は打球ごとの key から決まる）
const path = require('path'), fs = require('fs');
const [cmd, hdir, setF, a3, a4] = process.argv.slice(2);
(async () => {
  const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
  if (cmd === 'make') {
    const seed = +a3 || 909, days = +a4 || 20;
    const H = new DotHeadless({ seed, quiet: true });
    let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason');
    r = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r).slice(0, 200));
    r = await H.run({ command: 'advanceGames', args: { n: days } }); if (!r.ok) throw new Error('advance');
    H._act(); const log = H.ev('BP2_S.log') || [];
    const balls = log.filter(x => x && x.kind === 'R' && x.gen).map(x => ({ v: x.gen.vKmh / 3.6, vKmh: x.gen.vKmh, th: x.gen.th, ph: x.gen.ph, back: x.gen.back, side: x.gen.side, bs: x.side, type: x.gen.type, park: x.park && x.park.name || '' }));
    fs.writeFileSync(setF, JSON.stringify({ seed, days, hdir: path.basename(path.resolve(hdir)), n: balls.length, balls }));
    console.log('made', balls.length, 'balls');
    process.exit(0);
  }
  if (cmd !== 'run') throw new Error('make か run');
  const outF = a3, C = JSON.parse(a4 || '{}');
  const set = JSON.parse(fs.readFileSync(setF, 'utf8'));
  const H = new DotHeadless({ seed: 1, quiet: true });
  let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason');
  H._act(); const BP3 = H.ev('BP3'), BP = H.ev('BP'), POS = H.ev('BP3_POS'), ABK = H.ev('BP3_ABK');
  let geo = BP.PARK_STD;
  // park：球団の記号（その球団の本拠地。ゲームの BP.parkOf で引く）
  let parkName = 'std';
  if (C.park && C.park !== 'std') { const N = H._N(), pr = BP.parkOf(N, C.park, N.S); if (!pr || !pr.geo) throw new Error('球場がない：' + C.park); geo = pr.geo; parkName = pr.parkName || C.park; }
  const base = () => { const o = {}; for (const k of ABK) o[k] = 50; return o; };
  const ab = extra => Object.assign(base(), extra || {});
  const lim = C.limit ? Math.min(C.limit, set.balls.length) : set.balls.length;
  const codes = {}, inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
  let n = 0, E = 0, outs = 0, runs = 0, dp = 0, sf = 0, secSum = 0, secN = 0, err = 0, wild = 0, adv = 0; const ofd = {}, byT = {};
  for (let i = 0; i < lim; i++) {
    const b = set.balls[i];
    const fielders = {}; for (const p of POS) fielders[p] = { id: 'F' + p, ab: ab(Object.assign({}, C.fld || {}, (C.pos || {})[p] || {})), apt: 1 };
    const rs = (C.runners || [0, 0, 0]).map((x, k) => x ? { id: 'R' + (k + 1), ab: ab(C.run) } : null);
    const I = { key: ['fx', String(i)], launch: { v: b.v, th: b.th, ph: b.ph, back: b.back, side: b.side }, geo, fielders, batter: { id: 'B', ab: ab(C.bat) }, side: b.bs || 'R', runners: rs, outs: C.outs || 0, shift: '', hitRun: false, pull: 50 };
    let res; try { res = BP3.resolve(I); } catch (e) { err++; continue; }
    if (!res.ok) { err++; continue; }
    n++; inc(codes, BP3.physCode(res)); { const pc = BP3.physCode(res), ty = b.type || '?', Y = byT[ty] || (byT[ty] = { n: 0, h: 0, x2: 0, x3: 0, hr: 0, prim: {} }); Y.n++; if (/^(1B|2B|3B)/.test(pc)) Y.h++; if (/^2B/.test(pc)) Y.x2++; if (pc === '3B') Y.x3++; if (pc === 'HR') Y.hr++; inc(Y.prim, (res.primary && res.primary.pos || '-') + ':' + (/^(1B|2B|3B)/.test(pc) ? 'H' : 'O')); } E += res.credits.E.length; outs += res.outsAdded; runs += res.runs.length; if (res.flags.dp) dp++; if (res.flags.sf) sf++; if (res.flags.wild) wild++; if (res.flags.advOnThrow) adv++;
    if (res.primary && Number.isFinite(res.primary.securedAt)) { secSum += res.primary.securedAt; secN++; }
    // 外野手が地面で拾った打球：拾った時刻（1秒ごと）× 結果、フェンスに当たったか
    if (C.diag && res.primary && res.primary.mode === 'ground' && /^(LF|CF|RF)$/.test(res.primary.pos) && Number.isFinite(res.primary.securedAt)) {
      const bin = Math.min(12, Math.floor(res.primary.securedAt)), D = ofd[bin] || (ofd[bin] = { n: 0, wall: 0, codes: {} }); D.n++; if (res.batted && res.batted.wall) D.wall++; inc(D.codes, BP3.physCode(res));
    }
  }
  const g = c => /^1B/.test(c) ? '1B' : c, G = {}; for (const [k, v] of Object.entries(codes)) G[g(k)] = (G[g(k)] || 0) + v;
  const H1 = ['1B', '2B', '2B規', '3B'].reduce((s, k) => s + (G[k] || codes[k] || 0), 0), HR = codes.HR || 0, FOUL = codes.FOUL || 0, bip = Math.max(1, n - HR - FOUL);
  const out = { label: C.label || "", park: parkName, case: C, n, err, codes, rate: { H: +((H1 + HR) / Math.max(1, n - FOUL)).toFixed(4), BABIP: +(H1 / bip).toFixed(4), IFH: +((codes['1B内'] || 0) / bip).toFixed(4), D2: +(((codes['2B'] || 0) + (codes['2B規'] || 0)) / bip).toFixed(4), D3: +((codes['3B'] || 0) / bip).toFixed(4), HR: +(HR / Math.max(1, n - FOUL)).toFixed(4), E: +(E / bip).toFixed(4), ROE: +((codes.ROE || 0) / bip).toFixed(4), DP: +(dp / bip).toFixed(4), SF: +(sf / bip).toFixed(4), runs: +(runs / bip).toFixed(4), outs: +(outs / bip).toFixed(4), wild: +(wild / bip).toFixed(4), sec: secN ? +(secSum / secN).toFixed(3) : null } };
  if (C.diag) { out.ofd = ofd; out.byT = byT; }
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  console.log('OK', (C.label || '').padEnd(14), 'n', n, 'err', err, Object.entries(out.rate).map(([k, v]) => k + ' ' + v).join(' '));
  process.exit(0);
})().catch(e => { console.log('ERR', String(e && e.stack || e).slice(0, 600)); process.exit(1); });
