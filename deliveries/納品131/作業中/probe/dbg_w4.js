// 納品131 FS W_L2018_0531_9103：2 試合目の試行ごとに、HARD の選手のけが・安打、SOFT の投手の登板と、ほしい出来事（have/want）を見る（記録を読むだけ）
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, OVR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), OVR ? JSON.parse(OVR) : {});
  const P = Object.getPrototypeOf(h); const t0 = P._cmpTry, c0 = P._cmpCommit;
  h._cmpTry = async function (C) { const x = await t0.call(this, C); if (C.gi === 1 && x && x.GR) { const GR = x.GR; const w1 = this._cmpWanted(C, C.gi, x.f, GR), w2 = this._cmpWanted2(C, C.gi, x.f, GR, x.pt);
      console.log(JSON.stringify({ t: x.t, seed: x.seed, sig: GR.sig.slice(0, 8), injG: GR.injG || null, p767: GR.bat.p767 ? GR.bat.p767.slice(0, 4) : null, p800pit: !!GR.pit.p800, wantedV1: w1, wantedV2: { have: w2.have, want: w2.want } })); } return x; };
  h._cmpCommit = async function (C, best, how) { const r = await c0.call(this, C, best, how); if (C.ledger.length >= 2) { console.log('commit g2', how, best.t); process.exit(0); } return r; };
  await h.run({ command: 'campaignStart', args: spec }); process.exit(0); })().catch(e => { console.log('ERR', e && e.stack); process.exit(1); });
