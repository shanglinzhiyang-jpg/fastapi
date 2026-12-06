// 修正47：本当にシーズンを進めて、シナリオが失敗に終わる → リベンジを選ぶ → 2年後に結果が出るまで（作った状態を使わない）。
// node r47_real.js <headless> <out.json> [team] [seed] [difficulty]
const path = require('path'), fs = require('fs');
const [d, outF, team = 'T', seed = 47, diff = 'legend'] = process.argv.slice(2);
const R = [], T = (id, desc, ok, v) => { R.push({ id, ok: !!ok, d: desc, v }); process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${id} ${desc} ${JSON.stringify(v).slice(0, 1500)}\n`); };
const log = []; const num = v => { v = Number(v); return Number.isFinite(v) ? v : 0; }; const L = (...a) => { const s = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); log.push(s); process.stdout.write(s + '\n'); };
(async () => {
  const H = new (require(path.resolve(d) + '/headless-api.js').DotHeadless)({ seed: +seed, quiet: true });
  let r = await H.run({ command: 'newSeason', args: { team } }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 300));
  r = await H.run({ command: 'scenarioSetup', args: { difficulty: diff } }); L('setup', r.ok, r.title, r.chapters && r.chapters.map(c => [c.title, c.years]));
  const nextYear = () => { const y = H._N().S.y; let n = 0; for (; n < 400 && H._N().S && H._N().S.y === y; n++) { H._act(); H.G.soloNextDay(); H.G.morningNotes = []; } return n; };
  let found = null, accepted = null, result = null, yrs = 0, fired = null;
  for (let k = 0; k < 9; k++) {
    r = await H.run({ command: 'finishSeason' }); if (!r.ok) { L('finishSeason fail', r.error); break; }
    r = await H.run({ command: 'finishPostseason' }); const y = H._N().S.y; yrs++;
    let g = await H.run({ command: 'getScenario' }); L(`${y} シーズン後`, { rec: r.record, status: g.status, active: g.active, ch: g.chapters && g.chapters.filter(c => c.status).map(c => [c.title, c.status]), revenge: g.revenge, out: H._N().mgr.out || null });
    if (H._N().mgr.out && !fired) fired = { y, out: H._N().mgr.out };
    if (!found && g.revenge && g.revenge.available) {
      found = { y, g: { status: g.status, reason: g.reason, revenge: g.revenge } };
      const a = await H.run({ command: 'scenarioRevenge', args: { choice: 'accept' } }); accepted = { y, ok: a.ok, result: a.result, err: a.error || null, contract: H._N().mgr.contract }; L('accept', accepted);
    }
    if (accepted && accepted.ok && !H._N().mgr.scen) { result = { y, past: (H._N().mgr.scenPast || []).slice(-1)[0] }; L('result', result); break; }
    if (!accepted && g.active === false) { L('scenario ended without revenge chance'); break; }
    if (!accepted && g.status === 'fail' && !g.revenge.available) { L('failed but no revenge', g.revenge.whyNot); break; }
    const n = nextYear(); g = await H.run({ command: 'getScenario' }); const y2 = H._N().S.y; L(`→ ${y2}年へ（${n}日）`, { status: g.status, active: g.active, ch: g.chapters && g.chapters.filter(c => c.status).map(c => [c.title, c.status]), revenge: g.revenge && { available: g.revenge.available, whyNot: g.revenge.whyNot, state: g.revenge.state } });
    // ゲームのシナリオの判定は、年が替わるとき（yearRollover の kmEval）。リベンジを選べるのは、そこから次の開幕まで
    if (!found && g.revenge && g.revenge.available) {
      found = { y: num(g.endYear), at: y2, g: { status: g.status, reason: g.reason, revenge: g.revenge } };
      const a = await H.run({ command: 'scenarioRevenge', args: { choice: 'accept' } }); accepted = { y: y2, ok: a.ok, result: a.result, err: a.error || null, contract: H._N().mgr.contract }; L('accept', accepted);
    }
    if (accepted && accepted.ok && !H._N().mgr.scen) { result = { y: y2, past: (H._N().mgr.scenPast || []).slice(-1)[0] }; L('result', result); break; }
    if (!accepted && g.active === false) { L('scenario ended without revenge chance'); break; }
    if (!accepted && g.status === 'fail' && !g.revenge.available) { L('failed but no revenge', g.revenge.whyNot); break; }
  }
  T('R47-R1', `本当にシーズンを進めて（${team}・${diff}・種${seed}）、シナリオが失敗に終わったあと getScenario に「リベンジできる」が出る`, !!found, found || { seasons: yrs, fired });
  T('R47-R2', 'その時点（年が替わってから開幕まで）で scenarioRevenge accept が通り、失敗した年の翌年〜翌々年の2年のリベンジが始まる', !!(accepted && accepted.ok && accepted.result.years[0] === found.y + 1), accepted);
  T('R47-R3', 'リベンジの2年が終わると、結果（達成・失敗）がシナリオの記録（scenPast・rv:1）に残り、シナリオはなくなる', !!(result && result.past && result.past.rv === 1), result);
  fs.writeFileSync(outF, JSON.stringify({ R, log }, null, 1)); process.stdout.write(`${R.filter(x => x.ok).length}/${R.length} PASS\n`); process.exit(0);
})().catch(e => { fs.writeFileSync(outF + '.err', String(e && e.stack || e)); process.stdout.write('ERROR ' + String(e && e.stack || e) + '\n'); process.exit(1); });
