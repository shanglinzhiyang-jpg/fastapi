// S3 の診断（判定はしない。記録だけ）：physics-v1 で物理の反映が失敗したとき（BP4.inject('commit')。bp4_ui の BP4-UI4・UI5 と同じ起こし方）、
// 失敗の記録がどこに残るか（__daytx.info() の記録・__bp4tx.info() の数）・窓の題名・本文・状態がもどるかを、ブラウザで見る。2026-12-06 17:27。
// 理由：回帰の bp4_ui の BP4-UI4〜6 は「__bp4tx.info().n が増える」「題名が物理エンジンのエラー」を条件にしていて、S3 の版では不合格（S3 の1日の取り消しが bp4tx の代わりにもどすため）。
//       S3 自身の試験には物理の反映の失敗を起こす回が無いので、記録が失われていないことをここで確かめる。
// node s3_bp4rec.js <html> <physics-v1 の状態.json> <out.json>
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [html, physF, outF] = process.argv.slice(2);
const R = { html: path.basename(html), runs: [] }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  for (const how of ['ホストの1日（G.soloNextDay）', '次の日へ ▶ 1週間（soloNext 7）']) {
    const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=4096'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
    await p.addInitScript(() => { let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61');
      Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
    const v = await p.evaluate(async ([j, how]) => {
      try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { }
      const o = JSON.parse(j), st = o.state || o, N0 = st.npb; delete N0.bpExtras; N0.bpMode = 'physics-v1'; N0.bpModeVer = window.__tmEval('BP4_VER').model;
      window.__reseed('load'); const G = window.__game; G.state = st; G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N.mgr && N.mgr.hold) N.mgr.hold = 0;
      for (let i = 0; i < 40 && !(G.stack && G.stack.length); i++) await new Promise(r => setTimeout(r, 50));
      const sc = G.ui(); if (sc) { sc.modal = null; if (Array.isArray(sc.queue)) sc.queue.length = 0; }
      const cap = () => { const s = window.__tmEval('bp4TxSnap')(G); return { j: s.json.length, h: (() => { let h = 2166136261; for (let i = 0; i < s.json.length; i++) { h ^= s.json.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; })(), day: G.state.day, done: G.state.npb.S.done }; };
      const d0 = window.__daytx.info(), t0 = window.__bp4tx.info(), pre = cap(), q0 = sc && sc.queue ? sc.queue.length : 0; let said = null;
      window.__tmEval('BP4').inject('commit'); window.__reseed('day');
      if (how.startsWith('ホスト')) { try { G.soloNextDay(); } catch (e) { said = 'throw ' + e.message; } }
      else { const _say = sc.say; sc.say = function (t) { said = String(t); return _say.apply(this, arguments); }; try { await window.__tmEval('soloNext')(sc, G, G.state.npb, 7, true); } finally { sc.say = _say; } }
      const post = cap(), d1 = window.__daytx.info(), t1 = window.__bp4tx.info(), consumed = window.__tmEval('BP4_S').inject === null;
      const last = (d1.log || []).slice(-1)[0] || null;
      return { how, consumed, same: pre.h === post.h && pre.j === post.j, day: [pre.day, post.day], done: [pre.done, post.done],
        daytx: { n: [d0.n, d1.n], last }, bp4tx: { n: [t0.n, t1.n], log: (t1.log || []).slice(-1) },
        queue: sc && sc.queue ? sc.queue.slice(q0).map(q => ({ title: q.title, text: (q.text || []).slice(0, 4) })) : null,
        morning: (G.morningNotes || []).map(t => String(t).slice(0, 200)), said };
    }, [physJ, how]);
    v.errs = errs.slice(0, 3); R.runs.push(v); put(); console.log(JSON.stringify(v).slice(0, 1500)); await b.close();
  }
  console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
