// CM-19: キャンペーンが変えた設定（打順の固定・一軍／二軍固定・抑え・ローテ・役割）が、終わったあと・取り消したあとに前の値にもどるか
// 使い方: node cm19.js <HD> <save> <out.json>
'use strict';
const path = require('path'), fs = require('fs'); const [HD, SAVE, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => {
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
  const N = () => h._N();
  const ids = ['p76', 'p78', 'p85', 'p112', 'p113', 'p114', 'p115', 'p116', 'p117', 'p118', 'p119'];
  const snap = () => { const n = N(), K = n.mgr; return JSON.stringify({ lk: K.lk === undefined ? '__none__' : K.lk, cl: K.cl === undefined ? '__none__' : K.cl, rot: K.rot === undefined ? '__none__' : K.rot, roles: ids.map(id => [id, (n.L.players[id] || {}).role === undefined ? '__none__' : n.L.players[id].role]) }); };
  const spec = { period: { games: 1 }, maxTries: 60, seed: 19, conditions: [
    { id: 's1', tier: 'HARD', type: 'usage', stat: 'slot', player: 'p76', slot: 4, op: 'every' },
    { id: 's2', tier: 'HARD', type: 'usage', stat: 'closer', player: 'p119', op: 'every' },
    { id: 's3', tier: 'HARD', type: 'usage', stat: 'firstTeam', player: 'p78', op: 'every' },
    { id: 's4', tier: 'HARD', type: 'usage', stat: 'rotation', players: ['p112', 'p113', 'p114', 'p115', 'p116', 'p117'], op: 'every' }] };
  const R = { cases: [] };
  // 1) 終わったあと（done）
  const b0 = snap(); let r = await h.run({ command: 'campaignStart', args: { ...spec, run: false } });
  const m1 = snap(); R.start1 = { ok: r.ok, err: r.error || null, applied: (h._camp && h._camp.settings && h._camp.settings.applied) || null, warnings: r.warnings };
  r = await h.run({ command: 'campaignStep', args: {} }); const a1 = snap();
  R.cases.push({ name: 'done', status: r.status, result: r.final && r.final.result, changedDuring: m1 !== b0, restoredAfter: a1 === b0, restoredFlag: !!(h._camp && h._camp.settings && h._camp.settings.restored) });
  // 2) 取り消したあと（cancel）— 次の日から
  const b1 = snap(); r = await h.run({ command: 'campaignStart', args: { ...spec, seed: 20, run: false } }); const m2 = snap();
  const c = await h.run({ command: 'campaignCancel', args: {} }); const a2 = snap();
  R.cases.push({ name: 'cancel', startOk: r.ok, cancelOk: c.ok, err: r.error || c.error || null, changedDuring: m2 !== b1, restoredAfter: a2 === b1 });
  // 3) applySettings:false では変えない
  const b2 = snap(); r = await h.run({ command: 'campaignStart', args: { ...spec, seed: 21, run: false, applySettings: false } }); const m3 = snap();
  const c3 = await h.run({ command: 'campaignCancel', args: {} }); const a3 = snap();
  R.cases.push({ name: 'applySettings:false', startOk: r.ok, err: r.error || c3.error || null, unchangedDuring: m3 === b2, unchangedAfter: a3 === b2 });
  R.pass = R.cases[0].changedDuring && R.cases[0].restoredAfter && R.cases[1].changedDuring && R.cases[1].restoredAfter && R.cases[2].unchangedDuring && R.cases[2].unchangedAfter;
  R.errors = h.errors.slice(-5);
  fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); process.stdout.write(JSON.stringify({ pass: R.pass, cases: R.cases, start1: R.start1 }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
