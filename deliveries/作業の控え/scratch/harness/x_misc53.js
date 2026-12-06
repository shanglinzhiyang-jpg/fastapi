const fs = require('fs'); const { boot } = require('./lib');
const [html, saveA, saveB] = process.argv.slice(2);
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 412, height: 900 });
  const ld = async f => { const j = JSON.stringify((r => r.state || r)(JSON.parse(fs.readFileSync(f, 'utf8')))); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); };
  await ld(saveA);
  const r1 = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, N = G.state.npb; N.mgr.retired = true; /* 選手プレイと同じ（監督プレイではない） */ const km = ev('kmOn')(N); N.evq = [{ id: 'family_call', v: {}, d: G.state.day }]; const n0 = G.stack.length; ev('playEvents')(G, N); const added = G.stack.length - n0; while (G.stack.length > n0) G.stack.pop(); N.mgr.retired = false; return { kmOn: km, scenePushed: added }; });
  // 守備の指標の説明
  const r2 = await B.p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, S = N.S; const rows = ev('fdRows')(N, S).filter(r => r.ps !== 'P').sort((a, b) => b.out - a.out); const id = rows[0].id; const bl = ev('mtPlayerBlocks')(N, S, id, null); const i = bl.findIndex(b => b.t === 'sec' && b.title === '守備'); const it = bl[i + 1].items; const PT = ev('PT'); const tips = [];
    for (const x of it) { PT.tip = null; if (x.on) x.on(); tips.push([x.lab, PT.tip ? PT.tip.lines.length : 0, PT.tip ? PT.tip.lines[0].slice(0, 30) : null]); } return { player: N.L.players[id].n, tips }; });
  console.log(JSON.stringify({ playerModeEvents: r1, defenseTips: r2 }));
  // タップの動き：ポインタを押したまま光の輪と沈みを確かめる
  await ld(saveB); await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game; ev('finalCenter')(G.stack[G.stack.length - 1], ev('CUR_N')); await new Promise(r => setTimeout(r, 800)); });
  const pos = await B.p.evaluate(() => { const b = document.querySelector('#npb-ai-strategy .aicards button'); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const r3 = await B.p.evaluate(p => new Promise(res => { const d = document.querySelector('#npb-ai-strategy'); const b = d.querySelector('.aicards button'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y })); requestAnimationFrame(() => res({ ripple: document.querySelectorAll('.aiui-ripple').length, pressed: b.classList.contains('aiui-press') })); }), pos);
  console.log(JSON.stringify({ motion: r3, errs: B.errs.slice(0, 3) })); await B.b.close(); process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
