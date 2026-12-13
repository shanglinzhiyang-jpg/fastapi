// 開発・調整用の調べ：確定した試合ごとに、選んだ候補の GR.injR（版 3 のけがの見こみ）・GR.injG（版 2 の下の値）と、条件の選手の inj を記録する。指定の試合数で止める。
// 使い方: node dbg_inj.js <HD> <save> <spec.json> <上書きJSON> <games> <out.jsonl>
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, OVR, GAMES, OUT] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const P = DotHeadless.prototype, c0 = P._cmpCommit;
P._cmpCommit = async function (C, best, how) { const N = this._N(), pl = {}; for (const c of this._cmpCC) if (c.player && !pl[c.player]) { const p = N.L.players[c.player]; pl[c.player] = p ? +p.inj || 0 : null; }
  fs.appendFileSync(OUT, JSON.stringify({ g: C.gi + 1, how, t: best.t, injR: best.GR && best.GR.injR || null, injG: best.GR && best.GR.injG || null, injNow: pl, adm: best.sc && best.sc.adm, sums: best.sc && best.sc.sums, ph: best.sc && best.sc.ph && best.sc.ph.map(x => x == null ? null : +x.toFixed(3)) }) + '\n');
  const r = await c0.apply(this, arguments); if (C.gi >= +GAMES) { process.stdout.write('stop at ' + C.gi + '\n'); process.exit(0); } return r; };
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), JSON.parse(OVR || '{}'));
  const r = await h.run({ command: 'campaignStart', args: { ...spec } }); process.stdout.write(JSON.stringify({ status: r.status, err: r.error }) + '\n'); process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
