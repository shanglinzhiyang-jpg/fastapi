// 修正19：シナリオのリベンジの試験（ヘッドレス＋本物のコマンドラインで2シーズン）
// node off_scnrv.js <headlessDir> <save.json> <workDir> <out.json>
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [hd, save, wdir, outF] = process.argv.slice(2), CLI = path.join(path.resolve(hd), 'ai-manager.mjs');
fs.mkdirSync(wdir, { recursive: true }); const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const mk = () => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed: 7, quiet: true }); };
const cli = (f, ...a) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=7000', CLI, ...a, '--save', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, err: String(r.stderr).slice(-300) }; } };
const edit = (f, fn) => { const H = mk(); H.loadSave(f); const r = fn(H, H._N()); H.exportSave(f); fs.rmSync(f + '.manifest.json', { force: true }); return r; };
const seasonEnd = async f => { const H = mk(); H.loadSave(f); const r = await H.run({ command: 'finishSeason' }); const notes = (H.G.morningNotes || []).slice(); H.exportSave(f); fs.rmSync(f + '.manifest.json', { force: true }); return { ok: r.ok !== false, notes, y: H._N().S.y }; };
const OUTS = []; const toOpening = f => { for (let i = 0; i < 25; i++) { const r = cli(f, 'offseason', 'advance', '--until', 'opening'); OUTS.push(JSON.stringify(r)); const ph = r.phase || (r.status && r.status.phase); if (ph === 'regularSeason' || ph === 'preseason') return ph; if (!r.ok) return 'err:' + JSON.stringify(r.error || r.err).slice(0, 200); } return 'loop'; };
(async () => {
  const f = path.join(wdir, 'cur.json');
  // ---- 1. 2004年：章の期限が今季・挽回は使い切った → シーズンの終わりにシナリオ失敗 → リベンジのチャンス ----
  { const H = mk(); H.loadSave(save); const N = H._N(), K = N.mgr, Z = K.scen; H.ev('k15Finalize')(N, Z, 'normal', null); Z.retry = 1; Z.ch[Z.ci].years = 1; Z.ch[Z.ci].y0 = N.S.y;
    const r = await H.run({ command: 'finishSeason' }); H.exportSave(f); fs.rmSync(f + '.manifest.json', { force: true });
    const ph = toOpening(f); const notes = OUTS.join('\n'); const m = notes.match(/【リベンジのチャンス】[^"]{0,160}/);
    const st = edit(f, (H, N) => { const Z = N.mgr.scen; return { y: N.S.y, done: N.S.done, st: Z.st, end: Z.end, can: H.ev('scnRvCan')(N), out: N.mgr.out || null, chapter: Z.ch.map(c => `${c.title}:${c.st}`), contract: N.mgr.contract, trust: N.mgr.trust }; });
    rec('RV-OFFER', r.ok !== false && st.st === 'fail' && st.end === 2004 && st.can && !st.out && !!m, { note: '2004年が章の期限・挽回は使い切った状態で目標（最下位脱出）を達成できず → シーズンの評価でシナリオ失敗 → 監督は続投し、【リベンジのチャンス】の知らせ → 2005年の開幕の前でもリベンジを選べる', phase: ph, offerNote: m && m[0], ...st }); }
  // ---- 2. オフに入っても選べる・リベンジを選ぶ ----
  { const ph = 'preseason'; const r = edit(f, (H, N) => { const K = N.mgr, Z = K.scen, can = H.ev('scnRvCan')(N), a = H.ev('scnRvAccept')(N); return { y: N.S.y, done: N.S.done, can, a, st: Z.st, rv: Z.rv, ch: Z.ch[Z.ci], contract: K.contract }; });
    rec('RV-ACCEPT', r.can && r.a.ok && r.st === 'run' && r.rv.on && r.rv.y0 === 2005 && r.rv.until === 2006 && r.ch.rv && r.ch.years === 2 && r.contract >= 2006, { note: '2005年の開幕の前（オフ・キャンプを通ったあと）でもリベンジを選べる → 2005〜2006年の2年の「リベンジ」の章（失敗した章の残りの目標）・契約は2006年まで', phase: ph, ...r }); }
  // ---- 3. 2005年：信頼がとても低くても解任されない ----
  { const a1 = await seasonEnd(f); edit(f, (H, N) => { N.mgr.trust = 3; }); const ph = toOpening(f);
    const r = edit(f, (H, N) => ({ y: N.S.y, out: N.mgr.out || null, team: N.mgr.team, scen: N.mgr.scen && { st: N.mgr.scen.st, rv: N.mgr.scen.rv }, trust: N.mgr.trust, contract: N.mgr.contract, hist: (N.mgr.hist || []).slice(-1) }));
    rec('RV-GUARD', a1.ok !== false && r.y === 2006 && !r.out && r.scen && r.scen.st === 'run' && r.scen.rv.on, { note: '2005年のシーズンの終わり（信頼を3にした）でも、リベンジの2年のあいだは解任されず続投。シナリオはリベンジ中のまま', phase: ph, ...r }); }
  // ---- 4. 2006年：リベンジの終わり → 結果を知らせてシナリオはなくなる → そのあともシーズンを続けられる ----
  { const a2 = await seasonEnd(f); OUTS.length = 0; const ph = toOpening(f); const mid = edit(f, (H, N) => ({ y: N.S.y, scen: N.mgr.scen ? N.mgr.scen.st : null, past: N.mgr.scenPast || null, out: N.mgr.out || null, team: N.mgr.team, notes: (OUTS.join('\n').match(/【リベンジ(達成！|失敗)】[^"]{0,200}/) || [null])[0] })); const a3 = cli(f, 'advance', '--games', '6', '--report', 'none');
    const r = edit(f, (H, N) => ({ y: N.S.y, done: N.S.done, scen: N.mgr.scen || null, past: N.mgr.scenPast, out: N.mgr.out || null, team: N.mgr.team }));
    rec('RV-END', a2.ok !== false && mid.scen === null && Array.isArray(mid.past) && mid.past[0].rv === 1 && !mid.out && !!mid.notes && r.y === 2007 && r.done >= 1 && r.scen === null && a3.ok !== false, { note: '2006年のシーズンの終わり：リベンジの結果（達成・失敗）を出して、シナリオはなくなる（記録に残す）。解任されず、2007年のシーズンを続けられる', atEnd: mid, phase: ph, next: { y: r.y, done: r.done, scen: r.scen, past: r.past, out: r.out } }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
