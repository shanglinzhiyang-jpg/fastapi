// 納品131 最終評価の FS W_L2018_0531_9103/9104 で、版 2・3 が blocked になった理由を見る（記録を読むだけ。コードは変えない）
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, OVR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), OVR ? JSON.parse(OVR) : {});
  const r = await h.run({ command: 'campaignStart', args: spec }); const C = h._camp;
  const pid = spec.conditions.find(c => c.tier === 'HARD').player; const N = h._N ? h._N() : null; const p = N && N.L && N.L.players[pid];
  console.log(JSON.stringify({ status: r.status, stop: r.stop, blocked: C && C.blocked, games: r.gamesCommitted, player: pid, name: p && p.name, inj: p && p.inj, conds: r.final ? r.final.conditions.map(c => [c.id, c.status, c.value, c.target]) : (r.conditions || null) }, null, 1).slice(0, 3000));
  const st = await h.run({ command: 'campaignStatus', args: {} }); console.log(JSON.stringify((st.conditions || st.progress && st.progress.conditions || []).slice(0, 2)).slice(0, 1500));
  process.exit(0); })().catch(e => { console.log('ERR', e && e.stack); process.exit(1); });
