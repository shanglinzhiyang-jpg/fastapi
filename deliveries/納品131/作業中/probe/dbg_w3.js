// 納品131 FS W_L2018_0531_9103：決めた試合のあと、HARD の選手の inj（けがの残り）を見る（記録を読むだけ。コードは変えない）
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, OVR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), OVR ? JSON.parse(OVR) : {});
  const pid = spec.conditions.find(c => c.tier === 'HARD').player; const P = Object.getPrototypeOf(h); const c0 = P._cmpCommit;
  h._cmpCommit = async function (C, best, how) { const gr = best && best.GR; const injG = gr && gr.injG, injR = gr && gr.injR; const r = await c0.call(this, C, best, how); const N = this._N(); const p = N.L.players[pid];
    console.log(JSON.stringify({ g: C.ledger.length, how, try: best && best.t, injAfter: p && p.inj, injG, injR, inLineup: !!(gr && gr.lu && gr.lu.includes(pid)) })); return r; };
  const r = await h.run({ command: 'campaignStart', args: spec }); console.log('end', r.status, r.stop, JSON.stringify(h._camp.cur && h._camp.cur.absent));
  process.exit(0); })().catch(e => { console.log('ERR', e && e.stack); process.exit(1); });
