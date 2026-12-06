// ヘッドレス版とブラウザ版（通常の画面）の一致：同じセーブ・同じ乱数・同じ采配で、N日進めた結果がまったく同じか
// 修正版 S2（2026-12-06）：それぞれ本当の読みこみの道すじで開く（ブラウザは openNPB だけ、ヘッドレスは loadSave と同じく openNPB のあとで物理のモードを反映 _bpSync）。
//   物理が実際に決めた打球の数（BP4 decided）と包みの有無を両方で出し、physics-v1 の状態では「両方 0 より大きく同じ」を physOk とする（前は両方 legacy の比べ合いでも一致と出た）
// node off_hl_equiv.js <html> <headlessDir> <state.json> <days> <out.json> [seed]
const { boot, days } = require('./lib'); const fs = require('fs'); const crypto = require('crypto');
const SNAP = `(()=>{ const N=window.__game.state.npb, S=N.S; const h=o=>JSON.stringify(o); return { day: window.__game.state.day, done:S.done, st:h(S.st), bs:h(S.bs), ps:h(S.ps), log:h((S.log||[]).map(e=>[e.r,e.s,e.ls,e.w,e.l,e.sv])), hrp:h((N.hrp&&N.hrp.y)||{}), apa:h(S.apa||{}), rng: window.Math.random.getState ? window.Math.random.getState() : null }; })()`;
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => {
  const [html, hdir, st, nd, out, seedA] = process.argv.slice(2); const seed = seedA ? +seedA : 7, n = +nd, j = fs.readFileSync(st, 'utf8');
  // ブラウザ版（決まった結果のモード）
  const B = await boot(html, { seed, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET());
  const PH = `(()=>{ let dec=null; try { dec = window.__tmEval('BP4').summary().decided; } catch (e) { dec = null; } let inst=null; try { inst = window.__bp2.installed(); } catch (e) { inst = null; } return { inst, dec }; })()`;
  const pb0 = await B.p.evaluate(s => eval(s), PH);
  const tb = Date.now(); await days(B.p, n); const msB = Date.now() - tb;
  const b = await B.p.evaluate(s => eval(s), SNAP); const pb1 = await B.p.evaluate(s => eval(s), PH); await B.b.close();
  // ヘッドレス版
  const { DotHeadless } = require(hdir + '/headless-api.js');
  const H = new DotHeadless({ seed, det: true }); H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); if (typeof H._bpSync === 'function') H._bpSync(); H.resetRng();
  const PHH = () => { let dec = null, inst = null; try { dec = H.ev('BP4').summary().decided; } catch (e) { dec = null; } try { inst = H.ev('BP2').installed(); } catch (e) { inst = null; } return { inst, dec }; };
  const ph0 = PHH();
  const th = Date.now(); for (let i = 0; i < n; i++) H._day(); const msH = Date.now() - th; const ph1 = PHH();
  const N = H._N(), S = N.S, hh = o => JSON.stringify(o); const h = { day: H.G.state.day, done: S.done, st: hh(S.st), bs: hh(S.bs), ps: hh(S.ps), log: hh((S.log || []).map(e => [e.r, e.s, e.ls, e.w, e.l, e.sv])), hrp: hh((N.hrp && N.hrp.y) || {}), apa: hh(S.apa || {}) };
  const keys = ['day', 'done', 'st', 'bs', 'ps', 'log', 'hrp', 'apa'], diff = keys.filter(k => String(b[k]) !== String(h[k]));
  let mode = null; try { const J = JSON.parse(j); mode = (J.state || J).npb.bpMode || 'legacy'; } catch (e) { mode = '?'; }
  const decB = pb1.dec != null && pb0.dec != null ? pb1.dec - pb0.dec : null, decH = ph1.dec != null && ph0.dec != null ? ph1.dec - ph0.dec : null;
  const phys = { mode, browser: { inst: pb0.inst, decided: decB }, headless: { inst: ph0.inst, decided: decH } };
  const physOk = mode !== 'physics-v1' ? null : !!(decB > 0 && decH > 0 && decB === decH);
  const R = { days: n, seed, msBrowser: msB, msHeadless: msH, same: diff.length === 0, diff, phys, physOk, browser: Object.fromEntries(keys.map(k => [k, k === 'day' || k === 'done' ? b[k] : hash(b[k])])), headless: Object.fromEntries(keys.map(k => [k, k === 'day' || k === 'done' ? h[k] : hash(h[k])])), headlessErrors: H.errors.slice(0, 5), browserErrors: B.errs.slice(0, 3) };
  if (diff.includes('log')) { const L1 = JSON.parse(b.log), L2 = JSON.parse(h.log); const i = L1.findIndex((x, k) => JSON.stringify(x) !== JSON.stringify(L2[k])); R.firstLogDiff = { i, browser: L1[i], headless: L2[i] }; }
  console.log(JSON.stringify(R)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(0);
})();
