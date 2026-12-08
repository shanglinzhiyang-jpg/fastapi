// CI4 本体B-1 B1-T8 の調べ（読むだけ）：記録ありの状態 A で、分析タブを開く前後にゲームの状態（G.state）が変わった件の場所を探す。
// 日を進めたあと、(1) 何もしない (2) finalCenter を開く (3) 配球分析のカード (4) src=ai (5) CI4 の欄を開く、の各段で G.state の JSON を取り、
// 前の段とちがう道（キーの道）を書く。ci4_b1ui.js と同じ日の進め方・同じ種。書いた時刻はファイルの保存の時刻を見ること。
// node b1ui_hashprobe.js <html> <save> <out.json> [days=2]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [file, saveF, outF, daysA] = process.argv.slice(2); const DAYS = +(daysA || 2);
const INIT = () => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const diff = (a, b, p, out) => { if (out.length >= 60) return; if (a === b) return; const ta = a === null ? 'null' : Array.isArray(a) ? 'arr' : typeof a, tb = b === null ? 'null' : Array.isArray(b) ? 'arr' : typeof b;
  if (ta !== tb || (ta !== 'object' && ta !== 'arr')) { out.push({ p, a: JSON.stringify(a === undefined ? '(なし)' : a).slice(0, 200), b: JSON.stringify(b === undefined ? '(なし)' : b).slice(0, 200) }); return; }
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) diff(a[k], b[k], p + '.' + k, out); };
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const R = { html: path.basename(file), save: path.basename(saveF), days: DAYS, steps: [] };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const P = await ctx.newPage(); const errs = [];
  P.on('pageerror', e => errs.push(String(e.message).slice(0, 300))); await P.addInitScript(INIT);
  const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), stJ = JSON.stringify(save.state || save);
  await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await P.waitForTimeout(1200);
  await P.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await P.waitForTimeout(300);
  for (let d = 0; d < DAYS; d++) await P.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); G.soloNextDay(); G.morningNotes = []; }, d);
  const snap = () => P.evaluate(() => JSON.stringify(window.__game.state));
  let prev = JSON.parse(await snap());
  const step = async (name, fn) => { if (fn) await P.evaluate(fn); await P.waitForTimeout(500); const cur = JSON.parse(await snap()), out = []; diff(prev, cur, 'state', out); R.steps.push({ name, nDiff: out.length, diffs: out }); prev = cur; };
  await step('wait');
  await step('finalCenter', async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  await step('card配球分析', async () => { const d = document.querySelector('#npb-ai-strategy'); const bb = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === '配球分析'); if (bb) bb.click(); await new Promise(r => setTimeout(r, 300)); });
  await step('src_ai', async () => { const bb = [...document.querySelectorAll('#npb-ai-strategy main>.zpl-src button')].find(x => x.dataset.v === 'ai'); if (bb) bb.click(); await new Promise(r => setTimeout(r, 300)); });
  await step('expand_vsh', async () => { const d = document.querySelector('#npb-ai-strategy details[data-ci4="vsh"]'); if (d && !d.open) d.querySelector('summary').click(); await new Promise(r => setTimeout(r, 400)); });
  await step('reopen', async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  R.errs = errs; fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  console.log('PROBE', R.html, R.steps.map(s => `${s.name}:${s.nDiff}`).join(' '), 'errs', errs.length);
  for (const s of R.steps) for (const d of s.diffs.slice(0, 8)) console.log('  ', s.name, d.p, d.a, '->', d.b);
  await ctx.close(); await b.close(); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
