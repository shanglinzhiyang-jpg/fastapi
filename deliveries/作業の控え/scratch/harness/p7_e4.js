// 物理 P7（E4・ヘッドレス）：ヘッドレスの getFieldingPhysics が、ゲームの画面と同じ関数（bp7Fielding）の値を返し、
// 打者・球場・守備位置の数が、試験が打球の記録（getContactLog と同じ BP2 の記録）から数えなおした値と同じ。読むだけで乱数・セーブが変わらない
// node p7_e4.js <headlessDir> <out.json> [seed=41] [days=3]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, outF, seedA, daysA] = process.argv.slice(2), SEED = Number(seedA || 41), DAYS = Number(daysA || 3);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = []; const T = (id, d, ok, v) => { const s = ok ? 'PASS' : 'FAIL'; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v).slice(0, 1500)}`); };
const h = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => {
  const H = new DotHeadless({ seed: SEED, quiet: true });
  let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason');
  r = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!r.ok) throw new Error('mode');
  r = await H.run({ command: 'advanceDays', args: { n: DAYS } }); if (!r.ok) { r = await H.run({ command: 'advanceGames', args: { n: DAYS } }); if (!r.ok) throw new Error('advance ' + JSON.stringify(r.error)); }
  H._act(); const N = H._N(), st0 = h(JSON.stringify(H.G.state)) + ':' + H._rngState();
  const api = await H.run({ command: 'getFieldingPhysics', args: {} });
  const fn = JSON.parse(JSON.stringify(H.ev('bp7Fielding')(N, {})));
  const st1 = h(JSON.stringify(H.G.state)) + ':' + H._rngState();
  const META = ['ok', 'requestId', 'command', 'engineVersion', 'ms'], a = { ...api }, b = { ...fn }; for (const k of META) { delete a[k]; delete b[k]; } // API の付帯項目（要求番号・命令名・版・かかった時間）は比べない
  if (JSON.stringify(a) !== JSON.stringify(b)) { const ka = Object.keys(a), kb = Object.keys(b); console.log('keysA', ka.join(','), '| keysB', kb.join(',')); for (const k of new Set([...ka, ...kb])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) console.log('DIFF', k, String(JSON.stringify(a[k])).slice(0, 300), '||', String(JSON.stringify(b[k])).slice(0, 300)); }
  T('P7-E4-1', 'ヘッドレスの getFieldingPhysics の値が、ゲームの画面が使う bp7Fielding（同じ関数）の値と同じ。読むだけでセーブ・乱数が変わらない', api.ok && JSON.stringify(a) === JSON.stringify(b) && st0 === st1 && api.n > 0, { n: api.n, mode: api.mode, same: JSON.stringify(a) === JSON.stringify(b), stateSame: st0 === st1 });
  // 試験の側の数えなおし（記録をそのまま数える）
  const L = H.ev('BP2_S').log, HIT = { '1B': 1, '1B内': 1, '2B': 1, '2B規': 1, '3B': 1 }, B = {}, K = {}, C = {};
  for (const x of L) { if (!x || x.kind !== 'R' || !x.play || !x.play.ok || !x.play.fx || !x.play.fx.cr) continue; const pl = x.play;
    if (pl.prim && pl.code !== 'FOUL') C[pl.prim] = (C[pl.prim] || 0) + 1;
    if (pl.code === 'FOUL') continue; const g = x.gen || {}, hr = pl.code === 'HR' ? 1 : 0;
    if (x.bat) { const q = B[x.bat] || (B[x.bat] = { n: 0, h: 0, hr: 0, v: 0, vn: 0, t: 0, tn: 0 }); q.n++; q.h += (HIT[pl.code] || hr) ? 1 : 0; q.hr += hr; if (Number.isFinite(g.vKmh)) { q.v += g.vKmh; q.vn++; } if (Number.isFinite(g.th)) { q.t += g.th; q.tn++; } }
    const pk = x.park && x.park.name ? x.park.name : '（球場の名前の記録なし）', k = K[pk] || (K[pk] = { n: 0, hr: 0, fly: 0, c: 0, cn: 0 }); k.n++; k.hr += hr; if (g.type === 'FB' || g.type === 'LD') { k.fly++; if (Number.isFinite((x.phys || {}).carry)) { k.c += x.phys.carry; k.cn++; } } }
  const badB = api.batters.filter(b => { const q = B[b.id]; return !q || q.n !== b.n || q.h !== b.hits || q.hr !== b.HR || (b.vAvg == null ? q.vn !== 0 : Math.abs(q.v / q.vn - b.vAvg) > 0.051) || (b.thAvg == null ? q.tn !== 0 : Math.abs(q.t / q.tn - b.thAvg) > 0.051); });
  const top = Object.entries(B).sort((x, y) => y[1].n - x[1].n || (x[0] < y[0] ? -1 : 1)).slice(0, 40).map(x => x[0]);
  const badK = api.parks.filter(k => { const q = K[k.name]; return !q || q.n !== k.n || q.hr !== k.HR || q.fly !== k.fly || (k.carryAvg == null ? q.cn !== 0 : Math.abs(q.c / q.cn - k.carryAvg) > 0.051); });
  const badC = Object.keys(api.byPos).filter(p => api.byPos[p].chances !== (C[p] || 0));
  for (const b of badB.slice(0, 2)) console.log('BAT', JSON.stringify(b), 'recount', JSON.stringify(B[b.id]), B[b.id] ? (B[b.id].v / B[b.id].vn).toFixed(3) + ' ' + (B[b.id].t / B[b.id].tn).toFixed(3) : '');
  T('P7-E4-2', '打者（打球の多い順の40人・全体の人数）・球場・守備位置の機会の数が、試験が記録から数えなおした値と同じ（平均は小数1けたの丸めの範囲）',
    badB.length === 0 && JSON.stringify(api.batters.map(b => b.id)) === JSON.stringify(top) && api.battersTotal === Object.keys(B).length && badK.length === 0 && api.parks.length === Object.keys(K).length && badC.length === 0,
    { batters: api.batters.length, battersTotal: [api.battersTotal, Object.keys(B).length], parks: [api.parks.length, Object.keys(K).length], badB: badB.slice(0, 3), badK: badK.slice(0, 3), badC, orderSame: JSON.stringify(api.batters.map(b => b.id)) === JSON.stringify(top) });
  const pass = R.filter(x => x.st === 'PASS').length; fs.writeFileSync(outF, JSON.stringify({ R, pass, fail: R.length - pass }, null, 1)); console.log(`SUMMARY ${pass}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
