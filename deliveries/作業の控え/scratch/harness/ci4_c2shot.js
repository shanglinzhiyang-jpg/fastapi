// CI4 第1段 U-1・U-2 の写真（2026-12-07 05:15）：生中継の球跡タブの「配球の段」（C2）が出た場面の写真。合否なし（写真と、描いた文字の記録だけ）。
// canvas_qa の live_trk は打席が終わった直後の場面で、次の球の要求（V.leadCall）がまだ無く、C2 の段が描かれていなかった（CI4 あり・なしで写真が同じ）。
// この道具：canvas_qa と同じ入口で試合を始め（kmLiveRound → 作戦ボード → 開始 → lvStep(V,'inn') を2回）、こちらが守っていて次の球の要求が決まるまで
//   lvStep(V,'pitch') で1球ずつ進め、球跡タブを開いて写真（上・下へ2回スクロール）。描いた文字（fillText）も記録する。ゲームの処理は変えない。
// node ci4_c2shot.js <html> <state.json> <outDir> <名前> [390x844,360x780,320x640] [dpr=2]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [html, stF, outDir, name, vpA, dprA] = process.argv.slice(2);
const VPS = (vpA || '390x844,360x780,320x640').split(',').map(s => { const [w, h] = s.split('x').map(Number); return { w, h }; });
const DPR = +(dprA || 2); fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), name, runs: [] }; const outF = path.join(outDir, name + '.json'); const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
function INIT() {
  let rx = 1; window.__cqaReseed = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } rx = h || 1; };
  window.__cqaReseed('cqa61');
  Math.random = function () { rx ^= rx << 13; rx >>>= 0; rx ^= rx >>> 17; rx ^= rx << 5; rx >>>= 0; return rx / 4294967296; };
  window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  const ft = CanvasRenderingContext2D.prototype.fillText; window.__txt = null;
  CanvasRenderingContext2D.prototype.fillText = function (s) { if (window.__txt && window.__txt.length < 4000) window.__txt.push(String(s)); return ft.apply(this, arguments); };
}
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const stJ = fs.readFileSync(stF, 'utf8');
  for (const vp of VPS) {
    const run = { vp: `${vp.w}x${vp.h}`, shots: [], errs: [] }; R.runs.push(run);
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: DPR }); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', e => run.errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
    p.on('console', m => { if (m.type() === 'error') run.errs.push('console: ' + m.text().slice(0, 200)); });
    await p.addInitScript(INIT); await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    const W = ms => p.waitForTimeout(ms || 600);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } window.__cqaReseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await W(3000);
    await p.evaluate(() => { const G = window.__game; while (G.stack.length > 1 && G.stack.at(-1).constructor.name !== 'NpbScene') G.stack.pop(); const sc = G.stack.at(-1); if (sc.modal && sc.endModal) { try { sc.endModal(-1); } catch (e) { } } sc.modal = null; if (sc.queue) sc.queue.length = 0; sc.busy = 0; G.morningNotes = []; const k = window.__tmEval('TABS').findIndex(t => t.id === 'home'); sc.setTab(k); });
    await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lvP = ev('kmLiveRound')(sc, G, N); }); await W(2500);
    const modalInfo = () => p.evaluate(() => { const m = window.__game.stack.at(-1).modal; if (!m) return null; return { title: String(m.title || ''), items: (m.items || []).map(i => i && (i.label || i)).slice(0, 12) }; });
    for (let k = 0; k < 8; k++) { const lv = await p.evaluate(() => !!window.__lv); const m = await modalInfo(); if (!m) { if (lv) break; await W(1500); continue; }
      if (m.title === '試合前の作戦ボード') { const idx = Math.max(0, m.items.findIndex(t => /試合開始/.test(String(t)))); await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); } else await p.evaluate(() => window.__game.stack.at(-1).endModal(0)); await W(1500); }
    if (!(await p.evaluate(() => !!window.__lv))) { run.error = 'live did not start'; put(); await ctx.close(); continue; }
    for (let k = 0; k < 2; k++) { await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { } } if (V && !V.done) window.__tmEval('lvStep')(V, 'inn'); }); await W(2200); }
    // こちらが守っていて、次の球の要求が決まっている場面まで1球ずつ
    let st = null;
    for (let k = 0; k < 60; k++) {
      st = await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { } } return V ? { side: V.cur && V.cur.side, lead: !!V.leadCall, auto: V.auto && V.auto.pit, done: !!V.done, pi: V.pi || 0, seq: V.seq ? V.seq.length : 0 } : null; });
      if (!st || st.done) break; if (st.side === 'pit' && st.lead && st.pi >= 1) break;
      await p.evaluate(() => { const V = window.__lv; if (V && !V.done) window.__tmEval('lvStep')(V, 'pitch'); }); await W(500);
    }
    run.state = st;
    run.lead = await p.evaluate(() => { const V = window.__lv; const d = V && V.leadCall; if (!d) return null; const pick = o => o ? { t: o.t, z: o.z } : null; return { initial: pick(d.initial), agreed: pick(d.agreed), pitcherTop: pick(d.pitcherTop), candidates: (d.candidates || []).length }; });
    await p.evaluate(() => { const V = window.__lv; if (V) V.tab = 'trk'; }); await W(1500);
    for (let s = 0; s < 3; s++) {
      if (s) { await p.mouse.move(vp.w / 2, Math.round(vp.h * 0.72)); await p.mouse.wheel(0, 500); await W(900); }
      await p.evaluate(() => { window.__txt = []; }); await W(700);
      const txt = await p.evaluate(() => { const t = window.__txt || []; window.__txt = null; return [...new Set(t)]; });
      const f = `${name}_trk_${vp.w}x${vp.h}_${s}.png`; await p.screenshot({ path: path.join(outDir, f) }); run.shots.push({ f, txt });
    }
    put(); await ctx.close();
    console.log(name, run.vp, JSON.stringify({ state: run.state, lead: run.lead, errs: run.errs.length }));
  }
  await b.close(); put(); console.log('DONE ' + name); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
