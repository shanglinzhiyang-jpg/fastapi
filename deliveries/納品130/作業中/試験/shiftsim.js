// 使い方: node shiftsim.js <HD> <save> <out.json>
// 雨天中止で日程がずれた場面を、試験の中だけで作る（キャンペーンが日付を読む2つの関数 _cmpRdMD・_cmpSchedule を、
// このプロセスのこのオブジェクトだけ差しかえる。ゲームのエンジン・乱数・セーブは変えない）
const path = require('path'), fs = require('fs'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const out = s => process.stdout.write(s + '\n');
const fakeRd = (h, map) => { const P0 = Object.getPrototypeOf(h)._cmpRdMD; h._cmpRdMD = function (S, r) { const m = P0.call(this, S, r); return map[r] ? { ...m, m: map[r][0], d: map[r][1] } : m; }; };
const fakeSched = (h, map) => { const P0 = Object.getPrototypeOf(h)._cmpSchedule; h._cmpSchedule = function (N, my) { const s = P0.call(this, N, my); return { ...s, games: s.games.map(g => map[g.round] ? { ...g, date: map[g.round] } : g) }; }; };
const R = {};
async function sc(name, save, spec, pre, post) {
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(save); if (pre) pre(h);
  const st = await h.run({ command: 'campaignStart', args: { ...spec, run: false } }); if (!st.ok) { R[name] = { startError: st.error }; out(name + ' START ' + JSON.stringify(st.error)); return; }
  if (post) post(h);
  const sp = await h.run({ command: 'campaignStep', args: {} }); const rp = await h.run({ command: 'campaignReport', args: {} }); const vf = await h.run({ command: 'campaignVerify', args: {} });
  const r = rp.report || {}; const C = h._camp || {};
  R[name] = { stop: sp.stop || (sp.campaign && sp.campaign.stop), status: r.status, final: r.final ? { result: r.final.result, conds: r.final.conditions.map(c => ({ id: c.id, status: c.status, value: c.value, reason: c.reason })), periodOver: r.final.periodOver, periodGamesLeft: r.final.periodGamesLeft, scheduleShifted: r.final.scheduleShifted } : null,
    blocked: C.blocked || null, games: (r.games || []).map(g => `${g.g}:${g.date}${g.res}`), ledgerShift: (C.ledger || []).filter(g => g.shifted).map(g => [g.g, g.date, g.plannedDate]), tries: C.used && C.used.tries, verify: vf.ok ? (vf.checks || (vf.verify && vf.verify.checks) || []).map(c => c.name + ':' + c.ok) : vf.error };
  out(name + ' ' + JSON.stringify(R[name]).slice(0, 900));
}
(async () => {
  const SV = process.argv[3];
  // S1：日付の窓（HARD）。5/1 の試合がどの試行でも 5/2 になる → その日の勝ちは数えない → HARD を破る → 止まる（blocked）
  await sc('S1_dateHard', SV, { period: { games: 3 }, seed: 11, strategy: 'smart', maxTries: 40, perGameMax: 8, conditions: [{ id: 'd1', tier: 'HARD', type: 'team', stat: 'W', op: 'ge', value: 1, window: { date: '2000-05-01' } }] }, h => fakeRd(h, { 22: [5, 2] }));
  // S2：日付の窓（SOFT）。同じずれ → 確定はするが、d1 は「破った」（理由 DATE_MOVED）。満たしたとは言わない
  await sc('S2_dateSoft', SV, { period: { games: 3 }, seed: 12, strategy: 'naive', maxTries: 9, conditions: [{ id: 'h1', tier: 'HARD', type: 'team', stat: 'L', op: 'le', value: 3 }, { id: 'd1', tier: 'SOFT', type: 'team', stat: 'W', op: 'ge', value: 1, window: { date: '2000-05-01' } }] }, h => fakeRd(h, { 22: [5, 2] }));
  // S3：月の期間。最後の試合（5/30）がどの試行でも 6/1 になる → 期間の外の試合は採らない → 止まる（outOfPeriod）
  await sc('S3_outOfPeriod', SV, { period: { month: '2000-05' }, seed: 13, strategy: 'naive', maxTries: 200, perGameMax: 4, conditions: [{ id: 'h1', tier: 'HARD', type: 'team', stat: 'L', op: 'le', value: 23 }] }, h => fakeRd(h, { 44: [6, 1] }));
  // S4：月の期間。始めたあとで最後の試合が 6/1 に振り替わった → 22 試合で期間が終わる → done（periodOver）、条件は残り 0 試合で判定
  await sc('S4_periodOver', SV, { period: { month: '2000-05' }, seed: 14, strategy: 'naive', maxTries: 200, conditions: [{ id: 'h1', tier: 'HARD', type: 'team', stat: 'L', op: 'le', value: 23 }, { id: 'w1', tier: 'NORMAL', type: 'team', stat: 'W', op: 'ge', value: 1 }] }, null, h => { fakeRd(h, { 44: [6, 1] }); fakeSched(h, { 44: '2000-06-01' }); });
  // S5：月の期間。6/1 の試合を 5/31 に差しかえ（日程と試合の日付の両方）→ 雨がなければ 23 試合のあとも期間内に自分の試合が残る → 減ることのない条件（W≧1）は満たした、くずれうる条件（L≦23）は「未確定」
  await sc('S5_periodLeft', SV, { period: { month: '2000-05' }, seed: 16, strategy: 'naive', maxTries: 200, conditions: [{ id: 'h1', tier: 'HARD', type: 'team', stat: 'L', op: 'le', value: 23 }, { id: 'w1', tier: 'NORMAL', type: 'team', stat: 'W', op: 'ge', value: 1 }] }, null, h => { fakeRd(h, { 45: [5, 31] }); fakeSched(h, { 45: '2000-05-31' }); });
  // S6：差しかえなし（本物の雨天中止）。前の S5（種 15）では 5/14・5/20 が流れ、振替の1試合が6月以降になった → 23 試合めはどの試行も6月 → 3回続けて期間の外で、期間の終わり（periodOver・延期の試合は試行で期間の後とわかった）
  await sc('S6_realRain', SV, { period: { month: '2000-05' }, seed: 15, strategy: 'naive', maxTries: 200, conditions: [{ id: 'h1', tier: 'HARD', type: 'team', stat: 'L', op: 'le', value: 23 }, { id: 'w1', tier: 'NORMAL', type: 'team', stat: 'W', op: 'ge', value: 1 }] });
  fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); process.exit(0);
})().catch(e => { out('ERR ' + (e && e.stack || e)); process.exit(1); });
