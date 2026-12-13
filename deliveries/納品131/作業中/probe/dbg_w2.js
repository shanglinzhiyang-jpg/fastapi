// 納品131 FS W_L2018_0531_9103：決めた試合ごとに、HARD の選手が出たか・安打があったかを見る（記録を読むだけ）
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, OVR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), OVR ? JSON.parse(OVR) : {});
  const r = await h.run({ command: 'campaignStart', args: spec }); const C = h._camp;
  console.log('Ckeys', Object.keys(C).join(','));
  const pid = spec.conditions.find(c => c.tier === 'HARD').player;
  const L = C.ledger || C.led || []; console.log('ledger', L.length, L[0] && Object.keys(L[0]).join(','));
  for (const g of L) console.log(JSON.stringify({ g: g.g, how: g.how, tried: g.tried, lineup: g.lineup, tracked: g.tracked, paBad: g.paBad }).slice(0, 600));
  console.log('cur', JSON.stringify(C.cur && { gi: C.cur.gi, t: C.cur.t, absent: C.cur.absent, pg: C.cur.pg }).slice(0, 400));
  const N = h._N ? h._N() : null; const p = N && N.L && N.L.players[pid]; console.log('p', p && p.name, 'inj', p && p.inj, p && p.injName, p && p.fat);
  process.exit(0); })().catch(e => { console.log('ERR', e && e.stack); process.exit(1); });
