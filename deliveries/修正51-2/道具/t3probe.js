// 修正51-2 F512-T3 の不合格の原因を見る（読むだけ）。終わりのセーブを読み、その年の被本塁打の記録すべてについて、
// hrbGame の文が null かどうかを「打った球団が自分の球団か」「試合采配の試合か・ふつうの試合か」で分けて数える。
// node t3probe.js <headlessDir> <save.json> <out.json>
const fs = require('fs'), path = require('path');
const [hd, sv, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: 1, quiet: true });
  const r0 = await H.run({ command: 'loadSave', args: { path: path.resolve(sv) } }); if (r0 && r0.ok === false) throw new Error('load ' + JSON.stringify(r0).slice(0, 300));
  const N = H._N(), y = String(N.S.y), my = H._myTeam(N), HR = N.hrp && N.hrp.y && N.hrp.y[y];
  const games = (H.ev('tmSeason')(N) || {}).games || {}, liveIds = new Set(Object.keys(games).filter(k => games[k] && games[k].live));
  const bat = H.ev('hrbBatTeam'), hg = H.ev('hrbGame'), cnt = {}, ex = {};
  for (const r of (HR ? HR.r : [])) { if (!Array.isArray(r)) continue;
    const team = bat(N, r), t = hg(N, r), k = `${liveIds.has(r[0]) ? 'live' : 'regular'}|bat=${team === my ? 'my' : 'opp'}|${t == null ? 'null' : 'text'}`;
    cnt[k] = (cnt[k] || 0) + 1; if (!ex[k]) ex[k] = { g: r[0], bot: r[3], team, text: t }; }
  const out = { hd: path.basename(hd), save: path.basename(sv), y, my, nHr: HR ? HR.r.length : 0, cnt, ex };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log('T3PROBE', JSON.stringify(out.cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
