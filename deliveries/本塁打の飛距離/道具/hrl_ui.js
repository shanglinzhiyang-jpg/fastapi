// ブラウザ：セーブを読み、7日進めて、強打者の本塁打の飛距離（記録）と画面の誤りを見る。node hrl_ui.js <html> <state.json> <out.json>
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2);
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.setDefaultTimeout(600000);
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
  await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
  await p.waitForTimeout(3000);
  const r = await p.evaluate(async () => { const ev = window.__tmEval, G = window.__game; const N = ev('CUR_N'), y0 = N.S.y, d0 = N.S.done;
    const n0 = ((ev('hrpStore')(N).y[String(N.S.y)] || {}).r || []).length; for (let i = 0; i < 7; i++) { if (N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; await new Promise(z => setTimeout(z, 50)); }
    const S = N.S, H = ev('hrpStore')(N), L = (H.y[String(S.y)] || {}).r || [], P = id => N.L.players[id], out = { y: S.y, me: N.team || (N.me && N.me.team), days: [d0, S.done], named: {}, othersMax: 0, nNew: 0 };
    for (const rec of L.slice(n0)) { const p = P(rec[8]), d = rec[22] && rec[22][0]; if (!d) continue; out.nNew++; const rg = window.__hrl.range(p); if (rg) { const o = out.named[p.n] || (out.named[p.n] = { rg: rg.join('-'), n: 0, min: 999, max: 0 }); o.n++; o.min = Math.min(o.min, d); o.max = Math.max(o.max, d); } else out.othersMax = Math.max(out.othersMax, d); }
    const Q = N.S.p5 && N.S.p5.hrd; out.news = (N.S.news || []).filter(x => /場外弾/.test(x.t)).map(x => x.t).slice(-6); return out; });
  r.errs = errs.slice(0, 8); r.nErr = errs.length;
  await b.close(); fs.writeFileSync(OUT, JSON.stringify(r, null, 1)); console.log(JSON.stringify(r).slice(0, 2000)); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
