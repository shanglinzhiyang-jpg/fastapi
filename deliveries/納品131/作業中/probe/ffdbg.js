// FF の「seasonEnd」を調べる：試行で自チームの試合が 1 でなく進んだときの様子を出す。使い方: node ffdbg.js <HD> <save> <spec> [上書きJSON]
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, OVR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => {
  const P = DotHeadless.prototype, orig = P.advanceExactGames;
  P.advanceExactGames = function (n) { const N0 = this._N(), g0 = this._myGames(N0), d0 = this._date(); const r = orig.call(this, n); const N1 = this._N(), g1 = this._myGames(N1);
    const lg = N1.S.log.slice(-4).map(e => ({ k: e.k, d: e.d, s: e.s, h: e.h, gid: e.gid, opp: e.o || e.opp })); console.log(JSON.stringify({ n, g0, g1, d0, next: this._date(), steps: r.steps, roundSteps: r.roundSteps, daySteps: r.daySteps, games: (r.games || []).map(x => ({ d: x.date || x.d, s: x.score || x.s, opp: x.opp })), lastLog: lg }).slice(0, 1500)); return r; };
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
  const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), OVR ? JSON.parse(OVR) : {}); spec.maxTries = Math.min(spec.maxTries, 12);
  const r = await h.run({ command: 'campaignStart', args: spec }); console.log('status', r.status, JSON.stringify(r.stop || '').slice(0, 300));
  process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); process.exit(1); });
