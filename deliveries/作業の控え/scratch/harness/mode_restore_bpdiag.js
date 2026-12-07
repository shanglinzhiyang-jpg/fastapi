// 診断（判定なし。2026-12-07 02:10）：mode_restore.js の写し。M-3・M-4 の「物理の記録」（BP2.mark を normMark したもの）がどこでちがうかを、深いパスで記録する（R.bpPaths）。
// mode_restore.js（試験の道具）は変えていない。合否の行は写しなので出るが、判定には使わない（全部 INFO で出す：label=before と同じ扱い）。
// 物理のモードの復元の再発防止試験（修正版 S2 計画 8章 M-1〜M-6。ユーザーの指示 2026-12-06）。毎回の回帰試験の決まった項目
// node mode_restore.js <headlessDir> <html> <workDir> <out.json> [seed=41] [label=after]
//   label=before のときは直す前の版（M-6）として走らせ、合否は INFO で出す（試験が不具合を見つけられるかの確認）
// M-1 ヘッドレス：3モード、新しいシーズン → モード → 2日 → 保存 → 別のヘッドレスで読みこみ → 3日 ＝ 保存しないで5日
// M-2 ブラウザ：M-1 の2日目のセーブを本物の読みこみの道すじ（ホストの start）で開いて1日
// M-3 ブラウザ：ゲームの保存（G.save）→ ページを開きなおす → 保存したセーブ（loadSave）を start で開いて1日 ＝ 保存しないで続けた回
// M-4 ブラウザ：同じページでちがうモードのセーブを続けて開く ＝ あとのセーブだけを開いた回
// M-5 ブラウザとヘッドレスで同じセーブを1日（off_hl_equiv.js：決まった結果のモード）
// ブラウザは1つずつ（このスクリプトのブラウザを閉じてから M-5 のブラウザを起こす）。heavy.sh browser の下で走らせる
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require('playwright');
const { items, sameItems, h, normMark, deepPaths } = require('./s3_lib.js'); const BPD = [];
// 版2（2026-12-06 17:20 道具の直し）：版1は PAGE.start で await window.__solo.start(...) をしていた。ホストの start は openNPB の約束（プロ野球の画面が閉じるまで終わらない）を待つので、
//   評価が終わらず、その間にブラウザのメモリが増えて落ちた（15:34・17:17 の Target crashed、Chrome 8.6 GB）。→ 待たずに呼び、画面が積まれるまで（最大30秒）待つ。基準は変えない。
const [hdir, html, wdir, outF, seedA, labelA] = process.argv.slice(2), HD = path.resolve(hdir), SEED = +(seedA || 41), LABEL = labelA || 'after', INFO = true;
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const { DotHeadless } = require(HD + '/headless-api.js');
const R = { label: LABEL, headless: path.basename(HD), html: path.basename(html), checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = INFO ? 'INFO' : ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, ok, v }); console.log(st, id, d, JSON.stringify(v).slice(0, 700)); put(); };
const MODES = ['legacy', 'shadow', 'physics-v1'];
const mk = () => new DotHeadless({ seed: SEED, quiet: true });
const run = (H, c, a) => H.run({ command: c, args: a || {} });
const finH = H => { const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave; return { it: items(j.state), rng: j.meta.rng, clock: j.meta.clock }; };
const GAME = ['日付と日程', '全選手', '一軍の成績', '二軍の成績', '練習・経験値・疲労・体']; // 試合の結果に関わる項目（shadow と legacy の比べ）
(async () => {
  // ---- M-1 ----
  const S2 = {};
  for (const M of MODES) {
    const A = mk(); let r = await run(A, 'newSeason', { team: 'G' }); if (!r.ok) throw new Error('newSeason');
    if (M !== 'legacy') { r = await run(A, 'setPhysicsMode', { mode: M }); if (!r.ok) throw new Error('setPhysicsMode ' + M + ' ' + JSON.stringify(r.error)); }
    r = await run(A, 'advanceGames', { n: 2 }); if (!r.ok) throw new Error('adv2');
    const f = path.join(wdir, `s2_${M}.json`), fb = path.join(wdir, `s2_${M}.browser.json`); r = await run(A, 'exportSave', { path: f }); if (!r.ok) throw new Error('save'); A.exportBrowserSave(fb); S2[M] = { f, fb };
    r = await run(A, 'advanceGames', { n: 3 }); const cont = finH(A);
    const B = mk(); const l = await run(B, 'loadSave', { path: f }); const ps = await run(B, 'getPhysicsStatus'); const inst = (() => { try { return B._bp2().installed(); } catch (e) { return 'err'; } })();
    const r3 = await run(B, 'advanceGames', { n: 3 }); const rel = finH(B); const d = sameItems(cont.it, rel.it); if (cont.rng !== rel.rng) d.push('乱数'); if (cont.clock !== rel.clock) d.push('時計');
    const wantInst = M !== 'legacy';
    C(`M-1[${M}]`, `ヘッドレス：${M} で2日 → 保存 → 別のヘッドレスで読みこみ：モードが同じ・modeOk・包みの有無（legacy は外れ、shadow・physics-v1 は入る）。読みこんで3日 ＝ 保存しないで5日（状態・乱数・時計）`,
      !!(l.ok && ps.mode === M && ps.modeOk === true && inst === wantInst && r3.ok && d.length === 0), { load: l.ok, mode: ps.mode, modeOk: ps.modeOk, installed: inst, adv: r3.ok, diff: d });
  }
  // ---- ブラウザ（M-2〜M-4） ----
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__rget = () => x; window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  const load = async () => { await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); };
  const reload = async () => { await p.reload({ waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); };
  const PAGE = {
    start: async j => p.evaluate(async j => { window.__reseed('load'); const pr = window.__solo.start(JSON.parse(j), false); pr.catch(e => console.error('[test] start', e)); { const G0 = window.__game, t0 = performance.now(); while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 50)); if (!(G0.stack && G0.stack.length)) throw new Error('[test] start：30秒で画面が積まれない'); } const G = window.__game; G.morningNotes = []; const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; return true; }, j),
    startSaved: async () => p.evaluate(async () => { const st = await window.__solo.loadSave(); if (!st) return false; window.__reseed('load'); const pr = window.__solo.start(st, false); pr.catch(e => console.error('[test] start', e)); { const G0 = window.__game, t0 = performance.now(); while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 50)); if (!(G0.stack && G0.stack.length)) throw new Error('[test] start：30秒で画面が積まれない'); } const G = window.__game; G.morningNotes = []; const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; return true; }),
    phys: async () => p.evaluate(() => { const N = window.__game.state.npb; let dec = null, n = null, ex = null; try { dec = window.__tmEval('BP4').summary().decided; } catch (e) { dec = 'err'; } try { n = window.__tmEval('BP2_S').n; } catch (e) { n = 'err'; } try { ex = window.__tmEval('BP5_S').cur.slice(); } catch (e) { ex = 'err'; }
      let m = null; try { m = window.__tmEval('bp2ModeOf')(N); } catch (e) { m = { err: String(e.message) }; } return { inst: window.__bp2 ? window.__bp2.installed() : 'none', mode: m && m.mode, modeOk: m && m.ok, bpMode: N.bpMode === undefined ? null : N.bpMode, dec, n, ex }; }),
    day: async seed => p.evaluate(s => { const G = window.__game; window.__reseed(s); const c0 = window.__rcnt; G.soloNextDay(); G.morningNotes = []; return { draws: window.__rcnt - c0, rng: window.__rget(), day: G.state.day }; }, seed),
    snap: async () => { const s = await p.evaluate(() => { const G = window.__game, x = window.__tmEval('bp4TxSnap')(G); return { json: x.json, vol: JSON.stringify(x.vol), bpm: x.bpm ? JSON.stringify(x.bpm) : null, rng: window.__rget() }; }); const bm = normMark(s.bpm ? JSON.parse(s.bpm) : null); return { it: items(JSON.parse(s.json), { dropMs: true }), vol: h(s.vol), bpm: h(bm), bpmRaw: bm, rng: s.rng }; },
    save: async () => p.evaluate(async () => { const G = window.__game; clearTimeout(G._svT); const ok = await G.save(); G.saveSoon = () => { }; return ok; }),
  };
  const dif = (a, b, only) => { let d = sameItems(a.it, b.it); if (only) d = d.filter(k => only.includes(k)); else { if (a.vol !== b.vol) d.push('エンジンの一時記憶'); if (a.bpm !== b.bpm) { d.push('物理の記録'); BPD.push(deepPaths(a.bpmRaw, b.bpmRaw, 40)); R.bpPaths = BPD; } } if (a.rng !== b.rng) d.push('乱数'); return d; };
  await load();
  const BJ = {}; for (const M of MODES) BJ[M] = JSON.stringify((o => o.state || o)(JSON.parse(fs.readFileSync(S2[M].fb, 'utf8'))));
  const m2 = {};
  for (const M of MODES) {
    await reload(); await PAGE.start(BJ[M]); const ph0 = await PAGE.phys(); const dy = await PAGE.day('m2'); const ph1 = await PAGE.phys(); const sn = await PAGE.snap();
    // M-3 の準備：ここで保存し、保存しないまま同じ乱数でもう1日（対照）
    const sv = await PAGE.save(); const dyC = await PAGE.day('m3'); const snC = await PAGE.snap();
    await reload(); const okS = await PAGE.startSaved(); const ph3 = await PAGE.phys(); const dy3 = await PAGE.day('m3'); const sn3 = await PAGE.snap();
    m2[M] = { ph0, ph1, dy, sn };
    const wantInst = M !== 'legacy';
    const physOk = M === 'physics-v1' ? (typeof ph1.dec === 'number' && ph1.dec > (ph0.dec || 0)) : M === 'shadow' ? (typeof ph1.n === 'number' && ph1.n > (ph0.n || 0)) : true;
    C(`M-2[${M}]`, `ブラウザ：${M} の2日目のセーブをホストの start で開いて1日：包みの有無が M-1 と同じ・モードが正しい${M === 'physics-v1' ? '・物理が決めた打球が 0 より大きい' : M === 'shadow' ? '・物理の候補の記録が 0 より大きい' : ''}`,
      !!(ph0.inst === wantInst && ph0.mode === M && ph0.modeOk === true && physOk), { open: ph0, after: { dec: ph1.dec, n: ph1.n }, draws: dy.draws });
    C(`M-3[${M}]`, `ブラウザ：G.save → ページを開きなおして loadSave → start で1日：モード・包みが保存の前と同じ。同じ乱数で、保存しないで続けた回と状態が同じ`,
      !!(sv && okS && ph3.inst === ph1.inst && ph3.mode === ph1.mode && ph3.bpMode === ph1.bpMode && dif(sn3, snC).length === 0 && dy3.draws === dyC.draws), { saved: sv, loaded: okS, before: { inst: ph1.inst, mode: ph1.mode }, after: { inst: ph3.inst, mode: ph3.mode }, diff: dif(sn3, snC), draws: [dy3.draws, dyC.draws] });
  }
  { const L = m2.legacy, Sh = m2.shadow; const d = dif(Sh.sn, L.sn, GAME);
    C('M-2[shadow=legacy]', 'ブラウザ：shadow の1日の結果（日付・選手・一軍と二軍の成績・練習・乱数）が legacy と同じ', d.length === 0 && Sh.dy.draws === L.dy.draws, { diff: d, draws: [Sh.dy.draws, L.dy.draws] }); }
  // ---- M-4 ----
  const phx = (() => { const o = JSON.parse(BJ['physics-v1']); o.npb.bpExtras = ['bunt']; return JSON.stringify(o); })();
  for (const [a, bm, aj] of [['physics-v1（追加プレー bunt）', 'legacy', phx], ['shadow', 'legacy', BJ.shadow], ['legacy', 'physics-v1', BJ.legacy], ['legacy', 'shadow', BJ.legacy]]) {
    await reload(); await PAGE.start(aj); const pa = await PAGE.phys(); await PAGE.day('m4a'); await PAGE.start(BJ[bm]); const pb = await PAGE.phys(); await PAGE.day('m4'); const sb = await PAGE.snap();
    await reload(); await PAGE.start(BJ[bm]); const pf = await PAGE.phys(); await PAGE.day('m4'); const sf = await PAGE.snap();
    const d = dif(sb, sf);
    C(`M-4[${a}→${bm}]`, `ブラウザ：同じページで ${a} のあとに ${bm} を開く：あとのモードだけが効く（包み・追加の処理が残らない）。あとのセーブだけを開いた回と状態が同じ`,
      !!(pb.inst === pf.inst && pb.mode === bm && JSON.stringify(pb.ex) === JSON.stringify(pf.ex) && d.length === 0), { first: { inst: pa.inst, mode: pa.mode, ex: pa.ex }, then: { inst: pb.inst, mode: pb.mode, ex: pb.ex }, fresh: { inst: pf.inst, mode: pf.mode, ex: pf.ex }, diff: d });
  }
  R.errs = errs.slice(0, 6); await b.close(); put(); console.log('BPPATHS', JSON.stringify(BPD).slice(0, 6000)); if (process.env.BPD_NO_M5) { put(); process.exit(0); }
  // ---- M-5（ブラウザを閉じてから） ----
  for (const M of MODES) {
    const eq = path.join(wdir, `eq_${M}.json`); const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'off_hl_equiv.js'), path.resolve(html), HD, S2[M].fb, '1', eq, String(SEED)], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 1500000 });
    let E = null; try { E = JSON.parse(fs.readFileSync(eq, 'utf8')); } catch (e) { E = { err: String(r.stderr).slice(-400) }; }
    const ok = M === 'physics-v1' ? E.physOk === true : E.same === true;
    C(`M-5[${M}]`, `ブラウザとヘッドレスで同じ ${M} のセーブを1日：${M === 'physics-v1' ? '物理が決めた打球の数が両方 0 より大きく同じ（physOk）' : '状態が同じ'}`, ok, { same: E.same, diff: E.diff, phys: E.phys, physOk: E.physOk, err: E.err });
  }
  const n = R.checks.filter(c => c.st === 'PASS').length, f = R.checks.filter(c => c.st === 'FAIL').length, nI = R.checks.filter(c => c.ok === false).length;
  console.log(INFO ? `SUMMARY (before・INFO) okFalse ${nI} of ${R.checks.length}` : `SUMMARY pass ${n} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error(e); R.err = String(e && e.stack || e); put(); process.exit(1); });
