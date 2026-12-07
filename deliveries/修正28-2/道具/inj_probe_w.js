// 修正28-2 の W-T4 の写真のあとの確かめ（判定に使わない。写真で、縦 360・320 でも故障名が1行だったため）。書いた時刻はファイルの保存の時刻を見ること。
// node inj_probe_w.js <html> <state.json> <out.json>
//   inj_shot.js と同じ入力・同じ進め方（選手 p361 まで 17 日進める〔inj_shot.js の出力と同じ〕）。縦 390・360・320 で体調のページを描くあいだ、
//   ゲームの tmTbLayout が「故障の記録」の表（見出し 日付・故障・離脱）で呼ばれたときの幅 w と、故障名の列の行を記録する（包みは元を必ず呼び、引数と戻り値を変えない）。
//   あわせて、画面の canvas の大きさ（論理の幅を見るため）を記録する。
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const [file, stateF, outF] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + String(e.message).slice(0, 300)));
  await p.addInitScript(() => {
    let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61');
    Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await p.waitForTimeout(800);
  for (let d = 0; d < 17; d++) await p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); G.soloNextDay(); G.morningNotes = []; }, d);
  await p.evaluate(() => window.__tmEval(`(() => { if (!window.__twWrapped) { const _o = tmTbLayout; tmTbLayout = function (c, b, w) { const T = _o.apply(this, arguments); try { if (window.__twLog && b && Array.isArray(b.head) && b.head[1] === '故障' && b.head[2] === '離脱') window.__twLog.push({ w: Math.round(w * 10) / 10, lines: T.L.map(r => r[1]) }); } catch (e) { } return T; }; window.__twWrapped = 1; } return 1; })()`));
  const R = { file: path.basename(file), runs: [], errors: null };
  for (const w of [390, 360, 320]) {
    await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(900);
    const pg = await p.evaluate(() => { window.__twLog = []; const G = window.__game; G.stack = G.stack.slice(0, 1); const sc = G.stack[0]; sc.modal = null; const N = G.state.npb, PT_PG = window.__tmEval('PT_PG'), pg = PT_PG.indexOf('体調'); sc.card(N.L.players['p361']); const m = sc.modal; if (m) { m.pg = pg; m.ys = 0; } return pg; });
    await p.waitForTimeout(900);
    await p.evaluate(pg => { const PT = window.__tmEval('PT'), k = 'm:card:' + pg, r = (PT._regs || []).find(x => x.key === k); if (r) PT.scroll[k] = r.max; }, pg);
    await p.waitForTimeout(900);
    const v = await p.evaluate(() => { const cv = document.querySelector('canvas'); const L = window.__twLog || []; window.__twLog = null; const ws = [...new Set(L.map(x => x.w))]; return { canvas: cv ? { w: cv.width, h: cv.height, cssW: cv.getBoundingClientRect().width } : null, calls: L.length, widths: ws, lines: L.length ? L[L.length - 1].lines : null, dpr: window.devicePixelRatio }; });
    R.runs.push(Object.assign({ viewport: w }, v)); console.log('W', w, JSON.stringify(v));
  }
  R.errors = errs.slice(0, 5); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('PROBE_DONE errs', errs.length); await b.close(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
