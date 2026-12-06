// BASEBALL PHYSICS 1.0 — P2：ブラウザ版（O57e）で、物理の比較のモジュールが入っても起動・試合が動くか。既定は legacy で何もしないこと、
// ブラウザの開発者用の入口（window.__bp2）で shadow にすると記録だけすること、画面に何も出さないこと（画面の部品は P7）を確かめる。
// node bp2_ui.js <html> <out.json>
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const [file, outF] = process.argv.slice(2);
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 600)}`); };
(async () => {
  const { b, p, errs, ev } = await boot(file, { det: 1, seed: 5 });
  try {
    const has = await p.evaluate(() => !!(window.__bp2 && window.__bp2.setMode && window.__bp));
    T('BP2-UI1', 'ブラウザ版が起動し、物理（P1）と比較（P2）のモジュールが入っている。起動のエラーなし', has && errs.length === 0, { has, errs: errs.slice(0, 3) });
    await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(4000);
    const m0 = await p.evaluate(() => { const N = window.__game.state.npb; return { mode: window.__bp2.modeOf(N).mode, inSave: 'bpMode' in N, installed: window.__bp2.installed() }; });
    await days(p, 3);
    const s0 = await p.evaluate(() => window.__bp2.summary().n);
    T('BP2-UI2', '新しい監督のゲームは legacy：包まない・記録しない（3日進めても記録0）', m0.mode === 'legacy' && !m0.inSave && !m0.installed && s0 === 0, { ...m0, n: s0 });
    const sm = await p.evaluate(() => { const N = window.__game.state.npb; return window.__bp2.setMode(N, 'shadow'); });
    await days(p, 3);
    const s1 = await p.evaluate(() => { const S = window.__bp2.summary(); return { n: S.n, finite: S.finite, cap: S.cap, errors: S.errors, msPerBall: S.msPerBall }; });
    T('BP2-UI3', '開発者用の入口で shadow にすると、ブラウザでも打球を記録する（有限・上限で止まらない・失敗なし）', sm.ok && s1.n > 0 && s1.finite === s1.n && s1.cap === 0 && s1.errors === 0, { set: sm.ok, ...s1 });
    const v1 = await p.evaluate(() => { const N = window.__game.state.npb; return window.__bp2.setMode(N, 'physics-v1'); });
    T('BP2-UI4', 'ブラウザでも physics-v1 は断る', v1.ok === false && /まだ作っていません/.test(v1.err), v1);
    await p.evaluate(() => { const N = window.__game.state.npb; window.__bp2.setMode(N, 'legacy'); });
    T('BP2-UI5', 'ここまでのあいだ、ページのエラー・コンソールのエラーなし', errs.length === 0, { errs: errs.slice(0, 5) });
  } catch (e) { T('BP2-UI-ERR', '試験の途中で止まった', false, String(e && e.stack || e).slice(0, 600)); }
  await b.close();
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})();
