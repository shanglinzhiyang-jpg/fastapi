// 修正47：ヘッドレス専用のシナリオの命令（getScenario・scenarioSetup・scenarioRevenge）。
// node r47_hl.js <headless(new)> <headless(old)> <out.json>
// ※ R47-04〜07 の「失敗に終わった状態」は、試験のために作った状態（ゲームの失敗の判定と同じ形：挽回の章も失敗・Z.st='fail'・Z.end＝その年）。
//    本当に何シーズンも進めて失敗させる道すじは r47_real.js で試す。
const path = require('path'), fs = require('fs');
const [dN, dO, outF] = process.argv.slice(2), R = [], T = (id, d, ok, v) => { R.push({ id, ok: !!ok, d, v }); process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${id} ${d} ${JSON.stringify(v).slice(0, 900)}\n`); };
const num = v => { v = Number(v); return Number.isFinite(v) ? v : 0; };
const mk = (d, seed = 47) => new (require(path.resolve(d) + '/headless-api.js').DotHeadless)({ seed, quiet: true });
const clone = o => JSON.parse(JSON.stringify(o));
const sha = f => require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function makeFail(H, why) { // 試験のために作る「シナリオが失敗に終わった」状態（ゲームの k15 の判定と同じ形）
  const N = H._N(), Z = N.mgr.scen, S = N.S, C = Z.ch[Z.ci];
  C.st = 'fail'; C.end = S.y; if (C.goals[0]) C.goals[0].ok = 1; // 1つは達成していた
  Z.ch.push({ no: C.no, title: '挽回の章', text: '（試験のために作った）', goals: C.goals.slice(1).map(q => ({ k: q.k, v: q.v, ok: null })), years: 1, retry: 1, st: 'fail', y0: S.y, end: S.y }); Z.ci = Z.ch.length - 1;
  Z.st = 'fail'; Z.end = S.y; if (why) Z.why = why; return Z;
}
(async () => {
  const H = mk(dN); let r = await H.run({ command: 'newSeason', args: { team: 'T' } }); if (!r.ok) throw new Error('newSeason');
  // 1) 始めたとき：準備中・選べる難易度とルート。読むだけ（乱数・状態を変えない）
  const st0 = JSON.stringify(H.G.state), rng0 = H.w.__rng.getState(); r = await H.run({ command: 'getScenario' });
  T('R47-01', '監督モードで始めると、getScenario で「準備中」・選べる難易度（3つ）とルートが返る。読むだけ（乱数・ゲームの状態が変わらない）', r.ok && r.active && r.needsSetup && r.setupOptions.difficulties.length === 3 && r.setupOptions.routes.length >= 1 && H.w.__rng.getState() === rng0 && JSON.stringify(H.G.state) === st0,
    { title: r.title, key: r.key, status: r.statusLabel, diffs: r.setupOptions && r.setupOptions.difficulties.map(x => x.id), routes: r.setupOptions && r.setupOptions.routes.map(x => x.id), revenge: r.revenge });
  // 2) 難易度とルート：まちがいは断る（状態は変わらない）。正しいときはゲームの関数（k15Finalize）と同じ章立て
  const s1 = JSON.stringify(H._N().mgr.scen); const bad1 = await H.run({ command: 'scenarioSetup', args: { difficulty: 'easy' } }), bad2 = await H.run({ command: 'scenarioSetup', args: { difficulty: 'hard', route: 'nope' } });
  const unchanged = JSON.stringify(H._N().mgr.scen) === s1;
  const route = r.setupOptions.routes[0].id; const ok2 = await H.run({ command: 'scenarioSetup', args: { difficulty: 'hard', route } });
  const G = mk(dN); await G.run({ command: 'newSeason', args: { team: 'T' } }); const NG = G._N(); G.ev('k15Finalize')(NG, NG.mgr.scen, 'hard', route); const zG = clone(NG.mgr.scen); delete zG.intro;
  const zH = clone(H._N().mgr.scen); const again = await H.run({ command: 'scenarioSetup', args: { difficulty: 'normal' } });
  T('R47-02', 'scenarioSetup：ない難易度・ないルートは BAD_ARGS で断り、シナリオは変わらない。hard＋ルートを選ぶと、ゲームの画面と同じ関数（k15Finalize）で作った章立てとまったく同じになる。2回目は ALREADY_SET', !bad1.ok && bad1.error.code === 'BAD_ARGS' && !bad2.ok && unchanged && ok2.ok && !ok2.needsSetup && ok2.difficulty === 'hard' && ok2.route === route && JSON.stringify(zH) === JSON.stringify(zG) && Array.isArray(ok2.intro) && !again.ok && again.error.code === 'ALREADY_SET',
    { bad1: bad1.error, bad2: bad2.error && bad2.error.message, chapters: ok2.chapters && ok2.chapters.map(c => [c.no, c.title, c.years, c.goals.map(q => q.label)]), sameAsGame: JSON.stringify(zH) === JSON.stringify(zG), again: again.error });
  // 3) 進行中はリベンジを選べない（断る・状態は変わらない）
  const s3 = JSON.stringify(H._N().mgr); const rv0 = await H.run({ command: 'scenarioRevenge', args: { choice: 'accept' } }), rvBad = await H.run({ command: 'scenarioRevenge', args: { choice: 'maybe' } });
  T('R47-03', '進行中のシナリオでは scenarioRevenge は NOT_AVAILABLE（理由つき）、choice のまちがいは BAD_ARGS。どちらも状態は変わらない', !rv0.ok && rv0.error.code === 'NOT_AVAILABLE' && !rvBad.ok && rvBad.error.code === 'BAD_ARGS' && JSON.stringify(H._N().mgr) === s3, { rv0: rv0.error, rvBad: rvBad.error });
  // 4) シーズンを終えて、失敗に終わった状態（試験のために作る）→ リベンジできる → 選ぶ
  r = await H.run({ command: 'finishSeason' }); const y = H._N().S.y; makeFail(H); const svPre = path.resolve(path.dirname(outF), 'r47_fail.save.json'); await H.run({ command: 'exportSave', args: { path: svPre } });
  const g4 = await H.run({ command: 'getScenario' }); const c0 = num(H._N().mgr.contract);
  const acc = await H.run({ command: 'scenarioRevenge', args: { choice: 'accept' } }); const Z4 = H._N().mgr.scen, last = Z4.ch[Z4.ch.length - 1];
  const acc2 = await H.run({ command: 'scenarioRevenge', args: { choice: 'accept' } });
  T('R47-04', '（作った失敗の状態）getScenario に「リベンジできる」・期間（翌年〜翌々年）・期限・使う命令が出る。scenarioRevenge accept で、ゲームの関数（scnRvAccept）と同じく「リベンジ」の章（2年・挽回の章の残りの目標）が足され、シナリオは進行中・契約は2年目まで延びる。2回目は断る',
    g4.ok && g4.revenge.available && g4.revenge.years[0] === y + 1 && g4.revenge.years[1] === y + 2 && acc.ok && acc.choice === 'accept' && acc.result.years[0] === y + 1 && acc.result.years[1] === y + 2 && Z4.st === 'run' && last.rv === 1 && last.years === 2 && last.title === 'リベンジ' && num(H._N().mgr.contract) >= y + 2 && acc.revenge.state.on && !acc2.ok && acc2.error.code === 'NOT_AVAILABLE',
    { y, g4: g4.revenge, result: acc.result, ch: { title: last.title, years: last.years, goals: last.goals.length }, contract: [c0, H._N().mgr.contract], st: Z4.st, again: acc2.error && acc2.error.message });
  // 5) 同じ状態から、ゲームの関数を直接呼んだときと同じ結果か（命令は関数を呼ぶだけ）
  const G5 = mk(dN); await G5.run({ command: 'loadSave', args: { path: svPre } }); const rG = G5.ev('scnRvAccept')(G5._N()); const a = clone(H._N().mgr), b = clone(G5._N().mgr);
  T('R47-05', '同じセーブからゲームの関数 scnRvAccept を直接呼んだ結果（シナリオ・契約・記録）と、scenarioRevenge accept の結果がまったく同じ', rG.ok && JSON.stringify(a.scen) === JSON.stringify(b.scen) && a.contract === b.contract && JSON.stringify(a.log || null) === JSON.stringify(b.log || null), { rG: rG.ok, sameScen: JSON.stringify(a.scen) === JSON.stringify(b.scen) });
  // 6) 選ばない（decline）：失敗のまま・もう選べない
  const H6 = mk(dN); await H6.run({ command: 'loadSave', args: { path: svPre } }); const dec = await H6.run({ command: 'scenarioRevenge', args: { choice: 'decline' } }); const g6 = await H6.run({ command: 'getScenario' });
  T('R47-06', '（作った失敗の状態）decline を選ぶと、失敗のまま（監督は続く）で、そのあとはリベンジを選べない（理由：「リベンジしない」を選んだ）', dec.ok && dec.result.declined && g6.status === 'fail' && !g6.revenge.available && /リベンジしない/.test(g6.revenge.whyNot) && g6.revenge.state.declined, { dec: dec.result, g6: { status: g6.status, revenge: g6.revenge } });
  // 7) 期限：翌年の開幕を過ぎると選べない。失敗の理由が「監督を退任した」「球団を去った」なら選べない
  const H7 = mk(dN); await H7.run({ command: 'loadSave', args: { path: svPre } }); const N7 = H7._N(); N7.mgr.scen.end = N7.S.y - 1; const s7 = JSON.stringify(N7.mgr); // 前の年の失敗で、今年はもう試合をしている
  const g7 = await H7.run({ command: 'getScenario' }), r7 = await H7.run({ command: 'scenarioRevenge', args: { choice: 'accept' } });
  const H8 = mk(dN); await H8.run({ command: 'loadSave', args: { path: svPre } }); H8._N().mgr.scen.why = '監督を退任した'; const g8 = await H8.run({ command: 'getScenario' });
  T('R47-07', '（作った失敗の状態）翌年の開幕を過ぎたら選べない（NOT_AVAILABLE・状態は変わらない）。失敗の理由が「監督を退任した」なら選べない（ゲームの scnRvCan と同じ）', !g7.revenge.available && /開幕を過ぎた/.test(g7.revenge.whyNot) && !r7.ok && r7.error.code === 'NOT_AVAILABLE' && JSON.stringify(H7._N().mgr) === s7 && !g8.revenge.available && /退任/.test(g8.revenge.whyNot),
    { g7: g7.revenge.whyNot, r7: r7.error && r7.error.code, g8: g8.revenge.whyNot });
  // 8) セーブして読みなおすと、リベンジの状態が同じ
  const sv = path.resolve(path.dirname(outF), 'r47.save.json'); r = await H.run({ command: 'exportSave', args: { path: sv } }); const H9 = mk(dN); const r9 = await H9.run({ command: 'loadSave', args: { path: sv } }); const g9 = await H9.run({ command: 'getScenario' }), gH = await H.run({ command: 'getScenario' });
  const strip = o => { const c = { ...o }; delete c.ms; delete c.requestId; return JSON.stringify(c); };
  T('R47-08', 'リベンジを選んだあとセーブして読みなおすと、getScenario の結果（リベンジの章・期間）が同じ', r.ok && r9.ok && strip(g9) === strip(gH) && g9.revenge.state && g9.revenge.state.on, { state: g9.revenge.state });
  // 9) ゲーム本体は変えていない：ヘッドレスのエンジン（engine.js）は前の版と同じ。命令を使わなければ結果も同じ
  const eqEng = sha(path.join(dN, 'engine.js')) === sha(path.join(dO, 'engine.js'));
  const A = mk(dN, 46), B = mk(dO, 46); await A.run({ command: 'newSeason', args: { team: 'T' } }); await B.run({ command: 'newSeason', args: { team: 'T' } }); await A.run({ command: 'advanceMonth' }); await B.run({ command: 'advanceMonth' });
  const ts = async h => { const x = await h.run({ command: 'getTeamStats' }); return JSON.stringify((x.teams || []).map(t => { const c = { ...t }; delete c.ms; return c; })); };
  const oldCmd = await B.run({ command: 'getScenario' });
  T('R47-09', 'ゲーム本体（ヘッドレスのエンジン engine.js）は前の版と同じファイル。命令を使わずに同じ種で1か月進めた結果も同じ。前の版のヘッドレスには命令がない（BAD_COMMAND）', eqEng && (await ts(A)) === (await ts(B)) && !oldCmd.ok && oldCmd.error.code === 'BAD_COMMAND', { eqEng, old: oldCmd.error });
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); process.stdout.write(`${R.filter(x => x.ok).length}/${R.length} PASS\n`); process.exit(0);
})().catch(e => { fs.writeFileSync(outF + '.err', String(e && e.stack || e)); process.stdout.write('ERROR ' + String(e && e.stack || e) + '\n'); process.exit(1); });
