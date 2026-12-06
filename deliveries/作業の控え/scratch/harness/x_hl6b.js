const path = require('path'), crypto = require('crypto');
const [hdir, save] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const LINEUP = ['p75', 'p74', 'p76', 'p77', 'p78', 'p79', 'p80', 'p81', 'p72'];
(async () => {
  const H = new DotHeadless({ seed: 11, quiet: true });
  const ld = await H.run({ command: 'loadSave', args: { path: save } }); console.log('load', ld.ok);
  const a5 = await H.run({ command: 'advanceGames', args: { n: 5 } }); console.log('a5', a5.ok, a5.error);
  let w0; try { w0 = hash(JSON.stringify(H.G.state)); console.log('w0', w0); } catch (e) { console.log('W0 THROW', e.stack); }
  for (const [nm, req] of [['e1', { command: 'setLineup', args: { team: 'T', lineup: ['p75', 'p74', 'p76', 'p77', 'p78', 'p79', 'p80', 'p81', 'zzz'] } }], ['e2', { command: 'advanceTo', args: { date: '04-01' } }], ['e3', { command: 'setLineup', args: { team: 'G', lineup: LINEUP } }]]) {
    try { const r = await H.run(req); console.log(nm, JSON.stringify(r).slice(0, 400)); } catch (e) { console.log(nm, 'THROW', e.stack); }
  }
  const _d = H._day.bind(H); let cnt = 0; H._day = function () { if (++cnt === 2) throw new Error('fail'); return _d(); };
  try { const e4 = await H.run({ command: 'advanceGames', args: { n: 5 } }); console.log('e4', JSON.stringify(Object.assign({}, e4, { games: undefined })).slice(0, 600), cnt); } catch (e) { console.log('e4 THROW', e.stack); }
  H._day = _d; const w1 = hash(JSON.stringify(H.G.state)); console.log('w1', w1, w0 === w1);
  const af = await H.run({ command: 'advanceGames', args: { n: 1 } }); console.log('after', af.ok, af.error);
  process.exit(0);
})().catch(e => { console.log('TOP', e.stack); process.exit(1); });
