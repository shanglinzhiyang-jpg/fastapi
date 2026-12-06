// S3：1日の処理が終わったあと（何もしていない間）に、ゲームの乱数（Math.random）を引いている所を調べる（診断だけ。判定はしない）
// node s3_idle.js <html> <physics-v1 の状態.json> <out.json> [modes=legacy,shadow,physics-v1] [waitMs=3000]
//   s3_m3smoke の結果：shadow・physics-v1 で、1日（G.soloNextDay）を進めて戻ったあと、次の操作までの間に乱数の状態が変わり、2回の回で乱数の状態がちがった（引いた数は同じ）。
//   ここでは、1日のあと waitMs のあいだに引かれた乱数の数と、呼んだ所（スタックの上の6段）を数える。1日の前（開いた直後）の待ちも同じように測る。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// 版2（M5 の確かめ）：6番目の引数 stopfx=1 で、開く前にタイトルの花火を止める（s3_browser などの M5 と同じ）
const [html, physF, outF, modesA, waitA, stopA] = process.argv.slice(2); const STOPFX = stopA === 'stopfx=1';
const MODES = (modesA || 'legacy,shadow,physics-v1').split(','), WAIT = +(waitA || 3000);
const R = { html: path.basename(html), wait: WAIT, stopfx: STOPFX, runs: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  for (const M of MODES) {
    const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 200)));
    await p.addInitScript(() => { let x = 1; window.__rcnt = 0; window.__trace = 0; window.__tr = new Map(); window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__rget = () => x; window.__reseed('boot61');
      Math.random = () => { window.__rcnt++; if (window.__trace) { const k = String(new Error().stack).split('\n').slice(2, 8).map(s => s.trim().replace(/\(file:.*?:(\d+):(\d+)\)/, '(L$1:$2)').replace(/file:\/\/\S+?:(\d+):(\d+)/, 'L$1:$2')).join(' < '); window.__tr.set(k, (window.__tr.get(k) || 0) + 1); }
        x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
    const ver = await p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model }));
    const ST = variant(physJ, N => { delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });
    const idle = async tag => { await p.evaluate(() => { window.__tr = new Map(); window.__trace = 1; window.__c0 = window.__rcnt; }); await p.waitForTimeout(WAIT);
      return p.evaluate(tag => { window.__trace = 0; const n = window.__rcnt - window.__c0; const top = [...window.__tr.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ n: v, at: k.slice(0, 600) })); return { tag, n, top }; }, tag); };
    await p.evaluate(([j, sf]) => { if (sf) { try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } } window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; }, [ST, STOPFX]);
    const a = await idle('開いたあと');
    const d = await p.evaluate(() => { window.__reseed('b1'); const c0 = window.__rcnt; window.__game.soloNextDay(); window.__game.morningNotes = []; return { draws: window.__rcnt - c0, scr: (window.__game.stack || []).map(s => s && s.constructor && s.constructor.name).slice(-3) }; });
    const b1 = await idle('1日のあと');
    const b2 = await idle('1日のあと（2回目の待ち）');
    const scr = await p.evaluate(() => { const G = window.__game; return { stack: (G.stack || []).length, top: G.stack && G.stack.length ? String(G.stack[G.stack.length - 1].constructor && G.stack[G.stack.length - 1].constructor.name) : null, raf: typeof window.__rafN }; });
    R.runs[M] = { day: d, idle: [a, b1, b2], scr, errs: errs.slice(0, 3) }; put();
    console.log(M, 'day draws', d.draws, '| idle', [a, b1, b2].map(x => x.tag + ' ' + x.n).join(' / '), '|', JSON.stringify((b1.top[0] || {}).at || '').slice(0, 400));
    await b.close();
  }
  console.log('DONE');
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
