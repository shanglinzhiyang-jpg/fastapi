// FF：自チームの試合が 1 歩で 2 つ進む所を、歩ごとに見る（ゲームは版 2 の確定の道と同じ 9 試合を先に確定してから）。使い方: node ffdbg2.js <HD> <save> <spec>
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => {
  const P = DotHeadless.prototype, origS = P._stepGame; let on = false;
  P._stepGame = function () { const N0 = this._N(), g0 = this._myGames(N0), d0 = this._date(); let pend = null, free = null; try { pend = this.ev('kmPending')(this.G, N0); } catch (e) { } try { free = this.ev('dhMyFreeDue')(N0, N0.S); } catch (e) { }
    const k = origS.call(this); const N1 = this._N(), g1 = this._myGames(N1); if (on || g1 - g0 > 1) console.log(JSON.stringify({ k, d0, d1: this._date(), pend, free: !!free, g0, g1, new: N1.S.log.filter(e => e.k === 'R').slice(g0).map(e => ({ s: e.s, h: e.h, o: e.o || e.opp, d: e.d || e.date, dh: e.dh, gid: e.gid })) }).slice(0, 900)); return k; };
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
  const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), { searchVersion: 2 }); spec.maxTries = 12;
  const r = await h.run({ command: 'campaignStart', args: spec }); console.log('status', r.status);
  process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); process.exit(1); });
