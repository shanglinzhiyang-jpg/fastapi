// 修正版 S3.1 の S31-2（計画 7.6.3。コードの前に書いた基準のまま）。2026-12-06 22:40。s3_bp4rec.js（S3 の診断）を元に、判定をつけた。
// ブラウザ physics-v1：物理の反映の失敗（BP4.inject('commit')）と、物理でないエラー（farmSim を「元を呼んでから1回だけ投げる」関数にする：[farm] sim）を、
// ホストの1日（G.soloNextDay）と「次の日へ ▶ 1週間」（soloNext 7）で起こす。
// 物理：__daytx の取り消し＋1・__bp4tx の数＋1（原因 BP3_COMMIT）・題名「物理エンジンのエラー」・状態が始める前と同じ。物理でない：__bp4tx の数は変わらない・題名「処理のエラー」・状態が同じ。
// node s3_31.js <html> <physics-v1 の状態.json> <out.json>
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [html, physF, outF] = process.argv.slice(2);
const R = { html: path.basename(html), runs: [], checks: [] }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  for (const cause of ['物理（BP3_COMMIT）', '物理でない（[farm] sim）']) for (const how of ['ホストの1日（G.soloNextDay）', '次の日へ ▶ 1週間（soloNext 7）']) {
    const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=4096'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
    await p.addInitScript(() => { let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61');
      Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
    const v = await p.evaluate(async ([j, how, cause]) => {
      try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { }
      const o = JSON.parse(j), st = o.state || o, N0 = st.npb; delete N0.bpExtras; N0.bpMode = 'physics-v1'; N0.bpModeVer = window.__tmEval('BP4_VER').model;
      window.__reseed('load'); const G = window.__game; G.state = st; G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N.mgr && N.mgr.hold) N.mgr.hold = 0;
      for (let i = 0; i < 40 && !(G.stack && G.stack.length); i++) await new Promise(r => setTimeout(r, 50));
      const sc = G.ui(); if (sc) { sc.modal = null; if (Array.isArray(sc.queue)) sc.queue.length = 0; }
      const cap = () => { const s = window.__tmEval('bp4TxSnap')(G); return { j: s.json.length, h: (() => { let h = 2166136261; for (let i = 0; i < s.json.length; i++) { h ^= s.json.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; })(), day: G.state.day, done: G.state.npb.S.done }; };
      const d0 = window.__daytx.info(), t0 = window.__bp4tx.info(), pre = cap(), q0 = sc && sc.queue ? sc.queue.length : 0; let said = null;
      if (cause.startsWith('物理（')) window.__tmEval('BP4').inject('commit'); else window.__tmEval('(() => { const o = farmSim; let c = 0; farmSim = function () { const r = o.apply(this, arguments); if (++c === 1) { farmSim = o; throw new Error("S3.1 試験のエラー（farmSim のあと）"); } return r; }; window.__s31undo = () => { farmSim = o; }; })()'); window.__reseed('day');
      if (how.startsWith('ホスト')) { try { G.soloNextDay(); } catch (e) { said = 'throw ' + e.message; } }
      else { const _say = sc.say; sc.say = function (t) { said = String(t); return _say.apply(this, arguments); }; try { await window.__tmEval('soloNext')(sc, G, G.state.npb, 7, true); } finally { sc.say = _say; } }
      try { window.__s31undo && window.__s31undo(); } catch (e) { } try { window.__tmEval('BP4').inject(null); } catch (e) { }
      const post = cap(), d1 = window.__daytx.info(), t1 = window.__bp4tx.info(), consumed = window.__tmEval('BP4_S').inject === null;
      const last = (d1.log || []).slice(-1)[0] || null;
      return { how, cause, ver: window.__daytx.info().ver, consumed, same: pre.h === post.h && pre.j === post.j, day: [pre.day, post.day], done: [pre.done, post.done],
        daytx: { n: [d0.n, d1.n], last }, bp4tx: { n: [t0.n, t1.n], log: (t1.log || []).slice(-1) },
        queue: sc && sc.queue ? sc.queue.slice(q0).map(q => ({ title: q.title, text: (q.text || []).slice(0, 4) })) : null,
        morning: (G.morningNotes || []).map(t => String(t).slice(0, 200)), said };
    }, [physJ, how, cause]);
    v.errs = errs.slice(0, 3); R.runs.push(v);
    const phys = cause.startsWith('物理（'), titles = (v.queue || []).map(q => q.title).concat((v.morning || []).map(t => (/^【(.+?)】/.exec(t) || [])[1]).filter(Boolean)), want = phys ? '物理エンジンのエラー' : '処理のエラー', last = v.daytx.last || {};
    const ok = v.same && v.daytx.n[1] === v.daytx.n[0] + 1 && last.kind === 'rollback' && (phys ? last.cause === 'BP3_COMMIT' : last.cause === '[farm] sim') && titles.length === 1 && titles[0] === want
      && (phys ? (v.bp4tx.n[1] === v.bp4tx.n[0] + 1 && v.bp4tx.log.length === 1 && v.bp4tx.log[0].cause === 'BP3_COMMIT') : v.bp4tx.n[1] === v.bp4tx.n[0]);
    R.checks.push({ id: `S31-2[${cause}・${how}]`, d: `physics-v1・${how}で${cause}のエラー：__daytx の取り消し＋1、${phys ? '__bp4tx の数＋1（原因 BP3_COMMIT）、題名「物理エンジンのエラー」' : '__bp4tx の数は変わらない、題名「処理のエラー」'}、状態が始める前と同じ`, st: ok ? 'PASS' : 'FAIL', v: { ver: v.ver, same: v.same, day: v.day, daytx: v.daytx.n, cause: last.cause, bp4tx: v.bp4tx.n, bp4cause: (v.bp4tx.log[0] || {}).cause || null, titles, said: v.said } });
    console.log(ok ? 'PASS' : 'FAIL', cause, how, JSON.stringify(v).slice(0, 900)); put(); await b.close();
  }
  const nf = R.checks.filter(c => c.st === 'FAIL').length; console.log(`SUMMARY pass ${R.checks.length - nf} fail ${nf}`); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
