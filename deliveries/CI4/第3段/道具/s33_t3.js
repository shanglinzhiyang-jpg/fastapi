// CI4 第3段.3 の試験の道具（ブラウザ）：S33-T3（S32-T7 のやり直し）。s32_t3.js の写しに、1日ごとに状態を取る前に捕手リードの記録の保存（ai1035Arc.g の 'saving'）が
// 無くなるまで待つ（最大 15 秒。s33_clockprobe.js と同じ）ことだけを足した（S32-T11 の指摘1）。待った時間と残りを waits に書く。
// 計画：deliveries/CI4/第3段/CI4_S3_3_PLAN.md §2 S33-T3。外す欄は s33_clockprobe.js の結果の exclude（時計から作られると確かめた道。数字の所は #）だけ。
// 書いた時刻はファイルの保存の時刻を見ること。
// node s33_t3.js <html> <state.json> [日数=6] [画面を描きながら=1] --clk <clockprobe.json> --added <0|1>
//   --added 0：第3段.1 と同じく、足した欄（xv・xt・x・xo・xb・xs）と N.ci4Mode を外す（S32-T7(a)：O57zf4 と O57zf5）。
//   --added 1：足した欄も N.ci4Mode も入れる（S32-T7(b)：O57zg1 と O57zg2）。
//   どちらも、時計の道は値を '<clk>' に置きかえる（道があること自体は残す）。
//   hash：state_hash.js と同じ（1日ごとの順位・成績・選手の能力）。simRandPerDay・uiRandPerDay・errors も同じ。
//   hashX：1日ごとに、G.state.npb を JSON にして、足した欄（N.plog.y[年] の xv・xt、N.plog.y[年].g[i] の x・xo・xb・xs）と N.ci4Mode を外した物の hash
//          （ページの中で FNV-1a を2つの種で取った 64 ビット）を、全部の日でつないだ物。
//   plog：最後の日の N.plog.y の年ごとの試合の数・x を持つ試合の数・長さの誤り。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
async function boot(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 });
  await p.waitForTimeout(1200);
  return { b, p, errs };
}
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const clkF = opt('clk'), ADDED = +(opt('added') || 0); const [file, stateF, dS, drawS] = argv; const DAYS = +(dS || 6), DRAW = drawS == null ? 1 : +drawS;
if (!clkF) { console.error('--clk <clockprobe.json> が要る'); process.exit(2); }
const CP = JSON.parse(fs.readFileSync(clkF, 'utf8')); if (!Array.isArray(CP.exclude)) { console.error('clockprobe の exclude が無い（条件が成り立たなかった）：この項目は UNVERIFIED'); process.exit(3); }
const EXCL = CP.exclude;
(async () => {
  const B = await boot(file);
  await B.p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await B.p.waitForTimeout(800);
  const out = [], outX = [], ui = [], sim = [], waits = [];
  for (let d = 0; d < DAYS; d++) {
    sim.push(await B.p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); const c0 = window.__rcnt; G.soloNextDay(); G.morningNotes = []; return window.__rcnt - c0; }, d));
    if (DRAW) { const c0 = await B.p.evaluate(() => window.__rcnt); await B.p.waitForTimeout(250); ui.push(await B.p.evaluate(c0 => window.__rcnt - c0, c0)); }
    waits.push(await B.p.evaluate(async () => { const t0 = performance.now(); const left = () => { const N = window.__game.state.npb, A = N && N.ai1035Arc, g = A && A.g; return g ? Object.values(g).filter(e => e && e.st === 'saving').length : 0; }; while (left() && performance.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100)); return { ms: Math.round(performance.now() - t0), saving: left() }; }));
    out.push(await B.p.evaluate(() => { const N = window.__game.state.npb, S = N.S; return JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr])]); }));
    outX.push(await B.p.evaluate(([EXCL, ADDED]) => {
      const N = window.__game.state.npb, L = N && N.plog, ys = new Set(), gs = new Set(), AY = new Set(['xv', 'xt']), AG = new Set(['x', 'xo', 'xb', 'xs']);
      if (!ADDED && L && L.y && typeof L.y === 'object') for (const k of Object.keys(L.y)) { const Y = L.y[k]; if (Y && typeof Y === 'object') { ys.add(Y); if (Array.isArray(Y.g)) for (const G of Y.g) if (G && typeof G === 'object') gs.add(G); } }
      // 時計の道：s32_clockprobe.js と同じ形（'' から '/' でつなぎ、数字だけの所は #）
      const EX = new Set(EXCL), GP = new WeakMap(), W = { '': N }; GP.set(W, null); window.__clkHit = 0;
      const s = JSON.stringify(W, function (k, v) {
        const hp = GP.get(this); const cp = this === W ? '' : (hp == null ? undefined : hp + '/' + (/^\d+$/.test(k) ? '#' : k));
        if (cp !== undefined && v && typeof v === 'object') GP.set(v, cp);
        if (cp !== undefined && EX.has(cp)) { window.__clkHit++; return '<clk>'; }
        if (ys.has(this) && AY.has(k)) return undefined; if (gs.has(this) && AG.has(k)) return undefined; if (!ADDED && this === N && k === 'ci4Mode') return undefined; return v; });
      let h1 = 2166136261, h2 = 2166136261 ^ 0x9e3779b9; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 ^= c; h1 = Math.imul(h1, 16777619); h2 ^= c; h2 = Math.imul(h2, 16777619) ^ (h2 >>> 13); }
      return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0') + ':' + s.length + ':clk' + window.__clkHit;
    }, [EXCL, ADDED]));
  }
  const plog = await B.p.evaluate(() => { const L = window.__game.state.npb.plog, o = {}; if (L && L.y) for (const k of Object.keys(L.y).sort()) { const Y = L.y[k]; if (!Y || !Array.isArray(Y.g)) continue; let g = 0, wx = 0, bad = 0, xb = 0; for (const G of Y.g) { g++; if (G.xb) { xb++; continue; } if (typeof G.x === 'string') { wx++; if (G.x.length !== 4 * ((G.n || 0) - (G.xo || 0)) || (G.xs != null && G.xs !== (G.s || '').length)) bad++; } } o[k] = { games: g, withX: wx, lenBad: bad, xb }; } return o; });
  const h = crypto.createHash('sha256').update(out.join('|')).digest('hex').slice(0, 16), hX = crypto.createHash('sha256').update(outX.join('|')).digest('hex').slice(0, 16);
  console.log(JSON.stringify({ file: path.basename(file), days: DAYS, draw: DRAW, added: ADDED, exclude: EXCL, hash: h, hashX: hX, perDayX: outX, waits, savingLeft: waits.reduce((u, w) => u + (w.saving || 0), 0), simRandPerDay: sim, uiRandPerDay: ui, plog, errors: B.errs.slice(0, 5) }));
  await B.b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
