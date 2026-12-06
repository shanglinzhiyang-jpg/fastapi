// 修正24を切った新しいエンジン（headless77）と修正23までのエンジン（headless73）で、IS-OFF と同じ1試合の試合采配をくらべる
// node isoff_sb.js <hdNew> <hdPrev> <save> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hd, hp, save, outF] = process.argv.slice(2);
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const mk = (dir, seed) => { const { DotHeadless } = require(path.resolve(dir) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
const fin = H => { const j = JSON.parse(H.saveText()); delete j.state.npb.ilSave; return { state: h(j.state), rng: j.meta.rng }; };
const cmdOf = d => d.side === 'batting' ? { swing: 'power' } : { plan: 'low', ...(d.mustChoosePitcher ? { pit: d.bullpen.find(p => !p.used && !p.current).id } : {}) };
const run = (H, c, a) => H.run({ command: c, args: a || {} });
async function toEnd(H) { let r = await run(H, 'liveStart', { notify: ['every'] }); while (r.ok && !r.done) r = await run(H, 'liveCommand', { command: cmdOf(r.decision) }); return r; }
(async () => { const R = {};
  for (const seed of [11, 16]) { const A = mk(hp, seed), B = mk(hd, seed), C = mk(hd, seed); A.loadSave(save); B.loadSave(save); C.loadSave(save);
    const off = B.ev('(SB_BAL.on = false, SB_BAL.on)'); const ra = await toEnd(A), rb = await toEnd(B), rc = await toEnd(C);
    R['seed' + seed] = { sbOnAfterSet: off, done: [ra.done, rb.done, rc.done], prev: fin(A), newSbOff: fin(B), newSbOn: fin(C), sameWhenOff: JSON.stringify(fin(A)) === JSON.stringify(fin(B)) };
    console.log(seed, JSON.stringify(R['seed' + seed])); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); }
  process.exit(0); })().catch(e => { console.log('ERR', e && e.stack); process.exit(1); });
