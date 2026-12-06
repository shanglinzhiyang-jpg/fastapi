// 修正39：選手カードの年度別の表（すべての見方）が、表の右はしからはみ出さない
// node yrv_ui.js <new.html> <old.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [fNew, fOld, outF, shotDir] = process.argv.slice(2); fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, d) => { R.push({ id, name, ok: !!ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(d).slice(0, 1800)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const HOOK = `(function(){ if (window.__HK) return; window.__HK = 1; const _t = ptTable; ptTable = function (c, x, y, w, cols, rows, o) { const L = window.__TB; if (L && cols && cols[0] && cols[0].t === '年') { o = o || {}; const fixed = cols.reduce((s, q) => s + (q.w || 0), 0), flex = Math.max(40, w - 16 - fixed), W2 = cols.map(q => q.w || flex); const sum = W2.reduce((a, b) => a + b, 0); L.push({ w, right: 8 + sum - 4, limit: w - 6, head: cols.map(q => q.t) }); } return _t.apply(this, arguments); }; })()`;
async function run(file, tag) {
  const { b, p, errs } = await boot(file, { seed: 5 });
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'L' }); await p.waitForTimeout(5000); await days(p, 25);
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1200);
  await p.evaluate(async () => { const G = window.__game; for (let i = 0, q = 0; i < 200 && q < 4; i++) { const sc = G.stack[G.stack.length - 1]; if (sc.modal) { sc.endModal(-1); q = 0; } else if (sc.busy) q = 0; else q++; await new Promise(r => setTimeout(r, 250)); } });
  await p.evaluate(h => window.__tmEval(h), HOOK);
  const out = { tag, views: [] };
  for (const kind of ['P', 'B']) {
    const pid = await p.evaluate(kind => { const N = window.__game.state.npb, S = N.S, T = N.L.teams.L; const ids = kind === 'P' ? T.pit : T.bat; const A = ids.map(id => [id, kind === 'P' ? (S.ps[id] || [])[5] || 0 : (S.bs[id] || [])[1] || 0]).sort((a, b) => b[1] - a[1]); return A[0][0]; }, kind);
    const nV = await p.evaluate(([pid, kind]) => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, pl = N.L.players[pid]; ev('ptOpenCard')(sc, N, pid)(); if (sc.modal) sc.modal.pg = 4; const V = kind === 'P' ? ev('PT_YRV_P') : (typeof ev('ptYrvB') === 'function' ? ev('ptYrvB')(N, pl) : ev('PT_YRV_B')); return V.length; }, [pid, kind]);
    for (let vi = 0; vi < nV; vi++) {
      await p.evaluate(vi => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.sub.yrv = vi; window.__TB = []; }, vi); await p.waitForTimeout(350);
      const tb = await p.evaluate(() => { const L = window.__TB; window.__TB = null; return L[L.length - 1] || null; });
      const name = await p.evaluate(([vi, kind, pid]) => { const ev = window.__tmEval, N = window.__game.state.npb; const V = kind === 'P' ? ev('PT_YRV_P') : (typeof ev('ptYrvB') === 'function' ? ev('ptYrvB')(N, N.L.players[pid]) : ev('PT_YRV_B')); return V[vi] && V[vi].n; }, [vi, kind, pid]);
      out.views.push({ kind, vi, name, tb, over: tb ? tb.right - tb.limit : null });
      if (name === '被打の内訳') { await p.mouse.move(195, 600); for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 300); await p.waitForTimeout(200); } await p.waitForTimeout(600); await p.screenshot({ path: path.join(shotDir, `${tag}_hida.png`) }); }
    }
    await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; if (sc.modal) sc.endModal(-1); }); await p.waitForTimeout(400);
  }
  out.errs = errs.slice(0, 5); await b.close().catch(() => { }); return out;
}
(async () => {
  const N = await run(fNew, 'new'), O = await run(fOld, 'old');
  const tables = N.views.filter(v => v.tb), bad = tables.filter(v => v.over > 0), hidaN = N.views.find(v => v.name === '被打の内訳'), hidaO = O.views.find(v => v.name === '被打の内訳');
  T('YRV-01', '選手カードの年度別（投手・野手のすべての見方）で、表のいちばん右の数字が表の右はしからはみ出さない。前の版は投手の「被打の内訳」がはみ出していた', tables.length >= 10 && !bad.length && hidaN && hidaN.over <= 0 && hidaO && hidaO.over > 0,
    { tables: tables.length, bad: bad.map(v => ({ k: v.kind, n: v.name, over: v.over })), hidaNew: hidaN, hidaOld: hidaO, all: N.views.map(v => `${v.kind}:${v.name}:${v.over}`) });
  T('YRV-ERR', 'ブラウザのエラーがない（新しい版）', !N.errs.length, { new: N.errs, old: O.errs });
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('YRV-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
