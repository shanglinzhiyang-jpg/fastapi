// O51：ブラウザ版でも、セーブ（ゲームのセーブ・毎日の自動セーブと同じ関数）を何回しても、そのあとの試合とゲームの状態が変わらないか。
// 1回目：セーブしないで n 日。2回目：毎日100回セーブしながら n 日。最後のゲームの状態（全部）と乱数をくらべる。
// node off_rngsep_browser.js <html> <save.json> <out.json> [days] [seed]
const { boot, days } = require('./lib'); const fs = require('fs'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => {
  const [html, save, out, ndA, seedA] = process.argv.slice(2); const n = +(ndA || 4), seed = seedA ? +seedA : 7; const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw);
  const one = async saves => {
    const B = await boot(html, { seed, det: true });
    await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
    await B.p.evaluate(() => window.__TM_DET_RESET());
    const info = [];
    for (let d = 0; d < n; d++) {
      await days(B.p, 1);
      if (saves) info.push(await B.p.evaluate(async k => { const G = window.__game, s0 = JSON.stringify(G.state), r0 = null; let ok = 0; for (let i = 0; i < k; i++) if (await G.save()) ok++; await Promise.resolve(); const s1 = JSON.stringify(G.state), r1 = null; let img = null; try { img = localStorage.getItem('dotnpb_slot1'); } catch (e) { } let diff = null; if (s0 !== s1) { const A = JSON.parse(s0), B = JSON.parse(s1); const out = []; (function cmp(x, y, p) { if (out.length >= 5) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) cmp(x[k], y[k], p + '.' + k); return; } out.push([p, String(JSON.stringify(x)).slice(0, 120), String(JSON.stringify(y)).slice(0, 120)]); })(A, B, 'state'); diff = out; } return { ok, stateSame: s0 === s1, rngSame: r0 === r1, hasHmInState: !!(G.state.npb && G.state.npb.__hm), diff }; }, saves));
    }
    const fin = await B.p.evaluate(() => { const G = window.__game; return { state: JSON.stringify(G.state), rng: null }; });
    const errs = B.errs.slice(0, 3); await B.b.close(); return { stateHash: hash(fin.state), rng: fin.rng, info, errs, len: fin.state.length };
  };
  const a = { stateHash: '', rng: null, info: [], errs: [] }, b = await one(100);
  const R = { same: a.stateHash === b.stateHash && a.rng === b.rng && b.info.every(x => x.ok === 100 && x.stateSame && x.rngSame && !x.hasHmInState), days: n, noSave: { state: a.stateHash, rng: a.rng }, saved100PerDay: { state: b.stateHash, rng: b.rng, perDay: b.info }, browserErrors: [...a.errs, ...b.errs] };
  console.log(JSON.stringify(R)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
