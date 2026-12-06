// 修正48：選手カードの「体調」のページの「故障の記録」に、故障の判定の倍率が出るところの写真（ブラウザ・横長と縦長）
// node r48_shot.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
(async () => {
  const { b, p, errs } = await boot(file);
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000);
  let pick = null;
  for (let k = 0; k < 8 && !pick; k++) { await days(p, 10); await p.waitForTimeout(300);
    pick = await p.evaluate(() => { const N = window.__tmEval('CUR_N'), B = N.bd; const L = (B.ev || []).filter(e => e.k === 'inj' && e.rk && e.rk.m != null && e.rk.part && e.rk.a != null && N.L.players[e.id]); const e = L.find(x => x.t === 'G') || L[L.length - 1]; return e ? { id: e.id, t: e.t, name: N.L.players[e.id].n, rk: e.rk, what: e.what, done: N.S.done } : null; }); }
  if (!pick) { fs.writeFileSync(outF, JSON.stringify({ ok: false, why: 'no injury with body state found' })); process.stdout.write('FAIL R48-SHOT 故障が見つからない\n'); await b.close(); process.exit(0); }
  const openCard = async (id, pg, ys, scroll) => p.evaluate(([id, pg, ys, scroll]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const N = window.__tmEval('CUR_N'); const q = N.L.players[id]; sc.card(q); const m = sc.modal; if (m) { m.pg = pg; m.ys = ys || 0; } const PT = window.__tmEval('PT'); PT.scroll['m:card:' + pg] = scroll || 0; return !!m; }, [id, pg, ys, scroll]);
  const e0 = errs.length;
  await openCard(pick.id, 7, 3); await p.waitForTimeout(700); await p.screenshot({ path: path.join(shotDir, 'yoko_injury_history.png') });
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1200);
  await openCard(pick.id, 8, 0, 4000); await p.waitForTimeout(800); await p.screenshot({ path: path.join(shotDir, 'tate_injury_history.png') });
  const ok = errs.length === e0;
  const out = { ok, pick, errors: errs.slice(e0) }; fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'} R48-SHOT 故障の記録の写真（横長・縦長）・表示のエラーなし ${JSON.stringify(out).slice(0, 600)}\n`);
  await b.close(); process.exit(0);
})().catch(e => { process.stdout.write('ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
