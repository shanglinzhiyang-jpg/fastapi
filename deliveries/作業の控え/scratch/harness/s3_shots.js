// 修正版 S3 の F-1：エラーの窓の写真（縦 390 と 320）。本物の画面の道すじ（ホストの start → 「次の日へ」と同じ soloNext）
// node s3_shots.js <html> <physics-v1 の状態.json> <outDir> <out.json>
// (1) 未知のモード（physics-v9）のセーブで「次の日へ」→「物理エンジンの設定」の窓（始める前の検査で止めた）
// (2) legacy のセーブで「次の日へ ▶ 1週間」の途中、プロ野球の1日の処理がエラー（試験だけ：processDay を1回だけ投げる関数にする）→「処理のエラー」の窓（その日を取り消した）
// 版2（2026-12-06 17:20 道具の直し）：版1は await window.__solo.start(...) で、プロ野球の画面が閉じるまで終わらない約束を待っていた（16:13 の EXIT 124 も、待ちの時間ではなくこれが原因と考えられる）。
//   → 待たずに呼び、画面が積まれるまで（最大30秒）待つ。基準は変えない。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [html, physF, outDir, outF] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), shots: [], checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { R.checks.push({ id, d, st: ok ? 'PASS' : 'FAIL', v }); console.log(ok ? 'PASS' : 'FAIL', id, d, JSON.stringify(v).slice(0, 600)); put(); };
const base = (o => o.state || o)(JSON.parse(fs.readFileSync(physF, 'utf8')));
const V = (f) => { const o = JSON.parse(JSON.stringify(base)); f(o.npb); return JSON.stringify(o); };
const CASES = [
  { id: 'stop', st: V(N => { N.bpMode = 'physics-v9'; }), days: 1, title: '物理エンジンの設定', inject: false },
  { id: 'rollback', st: V(N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }), days: 7, title: '処理のエラー', inject: true },
];
(async () => {
  for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
    for (const cs of CASES) {
      const b = await chromium.launch(); const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); const errs = [];
      p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
      await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
      await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1500);
      await p.evaluate(async j => { const pr = window.__solo.start(JSON.parse(j), false); pr.catch(e => console.error('[test] start', e)); { const G0 = window.__game, t0 = performance.now(); while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 50)); if (!(G0.stack && G0.stack.length)) throw new Error('[test] start：30秒で画面が積まれない'); } }, cs.st); await p.waitForTimeout(2500);
      const modal = () => p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; return m ? { kind: m.kind, title: m.title || '', lines: (m.lines || []).slice(0, 8) } : null; });
      for (let i = 0; i < 16; i++) { const m = await modal(); if (!m) { await p.waitForTimeout(600); if (!(await modal())) break; continue; } await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await p.waitForTimeout(500); }
      const day0 = await p.evaluate(() => window.__game.state.day);
      const v = await p.evaluate(async ({ days, inject }) => { const G = window.__game, N = G.state.npb, sc = G.ui(); if (!sc) return { err: '画面がない' }; if (N.mgr && N.mgr.hold) N.mgr.hold = 0;
        if (inject) window.__tmEval('(() => { const _p = processDay; processDay = function () { processDay = _p; throw new Error("S3 試験のエラー（画面の確認）"); }; })()');
        const said = []; const _say = sc.say; sc.say = function (t) { said.push(String(t)); return _say.apply(this, arguments); };
        try { await window.__tmEval('soloNext')(sc, G, N, days, true); } catch (e) { return { err: String(e.message) }; } finally { sc.say = _say; }
        return { queue: (sc.queue || []).map(q => q.title), said, info: window.__daytx ? window.__daytx.info() : null }; }, cs);
      let shown = null; for (let i = 0; i < 20; i++) { await p.waitForTimeout(400); const m = await modal(); if (m && m.title === cs.title) { shown = m; break; } }
      await p.waitForTimeout(500); const file = path.join(outDir, `s3_${cs.id}_${vp.width}.png`); await p.screenshot({ path: file }); R.shots.push(file);
      const day1 = await p.evaluate(() => window.__game.state.day);
      C(`F-1[${cs.id}・${vp.width}]`, `${cs.id === 'stop' ? '未知のモードで「次の日へ」' : '1週間の途中でプロ野球の1日の処理がエラー'}：「${cs.title}」の窓が出る（縦 ${vp.width}）。${cs.id === 'stop' ? '日付は進まない' : '日付はエラーの日の朝のまま'}。下の一行の文が実際と合う`,
        !!(shown && (cs.id === 'stop' ? day1 === day0 : day1 === day0) && v.said && v.said.some(t => cs.id === 'stop' ? /進めずに止めた/.test(t) : /処理のエラーで止めた/.test(t))), { shown, said: v.said, day: [day0, day1], err: v.err, errs: errs.slice(0, 3), file: path.basename(file) });
      await b.close();
    }
  }
  const n = R.checks.filter(c => c.st === 'PASS').length; console.log(`SUMMARY pass ${n} fail ${R.checks.length - n}`); put(); process.exit(0);
})().catch(e => { console.error(e); R.err = String(e && e.stack || e); put(); process.exit(1); });
