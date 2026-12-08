// s33_ui_fix.js（結果を見たあとで直した道具。基準は変えない）：s33_ui.js の写し。s33_ui.js は、ページの中で動かす文をテンプレート文字列に書いたので、
// 捕手の印の正規表現の \n が本物の改行になり、\d が d になって、ページの中で SyntaxError（Invalid regular expression: missing /）になっていた（catcher の段がいつも ok:false）。
// 直したのは、その正規表現の \ を \\ にしただけ（ページの中では s33_ui.js が意図した /\n年\n\d{4}年\n/ などになる）。ほかの段・測り方・出力の形は同じ。
// CI4 第3段.3 の試験の道具（ブラウザ、読むだけ）：S33-T4（S32-T5 のやり直し）。s32_ui.js の写しに次だけを足した（S32-T11 の指摘2・5）：
//   (1) 捕手の配球イメージの「開けた」の印を、捕手の画面だけにある物にする（catcherMark：「リード傾向」の見出し・「年」の絞り込みの行・「投手／すべて」の絞り込みの行・「（N球）」の投手の行の4つ）。画面の文字全体のハッシュも書く（版どうしで比べる）。
//   (2) セーブの時間を、ゲームの本当のセーブ（await window.__game.save()。browser_perf.js と同じ）で3回測る（観察）。
//   (3) ヒープを CDP の Performance.getMetrics の JSHeapUsedSize で取る（読みこみの後・3つの画面のあと・HeapProfiler.collectGarbage のあと。観察）。performance.memory の値も参考に残す。
// もとの説明：足した値を持つシーズン終わりのセーブを読み、plogCols を読む3つの画面
// （AI戦略の配球分析のカード・CI4 の分析タブの欄「配球の監査」details[data-ci4="plog"]・捕手の配球イメージ＝捕手リードのカードの1人目）を開く。
// 誤り（pageerror・console.error）、開けた印、開く時間、画面の文字（版どうしで比べる）を書く。合否は道具では付けない（judge_s32.py）。
// 計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §2。書いた時刻はファイルの保存の時刻を見ること。
// node s33_ui.js <html> <save.json> <out.json>
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const crypto = require('crypto');
const [file, saveF, outF] = process.argv.slice(2);
if (!file || !saveF || !outF) { console.error('usage: node s33_ui.js <html> <save.json> <out.json>'); process.exit(2); }
const R = { html: path.basename(file), save: path.basename(saveF), steps: {} }; const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const INIT = () => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const h16 = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const P = await ctx.newPage(); const errs = [];
  P.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e.message).slice(0, 600))); P.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await P.addInitScript(INIT);
  const cdp = await ctx.newCDPSession(P); await cdp.send('Performance.enable');
  const heapCdp = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics, g = k => (m.find(x => x.name === k) || {}).value; return { usedMB: +(g('JSHeapUsedSize') / 1048576).toFixed(1), totalMB: +(g('JSHeapTotalSize') / 1048576).toFixed(1) }; };
  const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), stJ = JSON.stringify(save.state || save); R.saveBytes = fs.statSync(saveF).size;
  let t = Date.now(); await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); R.bootMs = Date.now() - t; await P.waitForTimeout(1200);
  R.loadMs = await P.evaluate(j => { const t0 = performance.now(); window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); return Math.round(performance.now() - t0); }, stJ); await P.waitForTimeout(500);
  // ページの中の列：年ごとの球の数と足した値のある球の数（読むだけ）
  R.cols = await P.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'), ys = typeof ev('plogYears') === 'function' ? ev('plogYears')(N) : []; return ys.map(y => { const C = ev('plogCols')(N, y); let hx = 0; if (C && C.P && C.P.hx) for (let i = 0; i < C.np; i++) hx += C.P.hx[i]; return { y, np: C ? C.np : null, hx: C && C.P && C.P.hx ? hx : null }; }); });
  R.heapCdpAfterLoad = await heapCdp();
  R.heapAfterLoadMB = await P.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null);
  const step = async (name, fn) => { const e0 = errs.length; const t0 = Date.now(); let r; try { r = await P.evaluate(fn); } catch (e) { r = { ok: false, error: String(e && e.message || e).slice(0, 300) }; } R.steps[name] = { ...r, ms: Date.now() - t0, errs: errs.slice(e0) }; put(); console.log('STEP', name, JSON.stringify(R.steps[name]).slice(0, 400)); };
  const openAI = async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 400)); return !!document.querySelector('#npb-ai-strategy'); };
  // 1. 配球分析のカード（「公式戦の全試合」）
  await step('haikyu', `(async () => { const openAI = ${openAI.toString()}; const t0 = performance.now(); if (!(await openAI())) return { ok: false, why: 'no dialog' };
    const d = document.querySelector('#npb-ai-strategy'), bb = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === '配球分析'); if (!bb) return { ok: false, why: 'no card' }; bb.click(); await new Promise(r => setTimeout(r, 600));
    const all = [...d.querySelectorAll('main>.zpl-src button')].find(x => x.dataset.v === 'all'); if (all && all.getAttribute('aria-pressed') !== 'true') { all.click(); await new Promise(r => setTimeout(r, 600)); }
    const box = d.querySelector('main .zpl-box'), txt = box ? box.innerText : '', ms = Math.round(performance.now() - t0);
    return { ok: !!box && txt.length > 0, srcButtons: [...d.querySelectorAll('main>.zpl-src button')].map(x => x.dataset.v), boxText: txt.slice(0, 400), boxLen: txt.length, boxText_full: txt, inPageMs: ms }; })()`);
  // 2. CI4 の分析タブの欄（配球の監査：中央・12カウント）
  await step('ci4plog', `(async () => { const t0 = performance.now(); const d = document.querySelector('#npb-ai-strategy'); const det = d && d.querySelector('details[data-ci4="plog"]'); if (!det) return { ok: false, why: 'no details[data-ci4=plog]' };
    if (!det.open) det.querySelector('summary').click(); await new Promise(r => setTimeout(r, 800)); const body = det.querySelector('.ci4-body'), txt = body ? body.innerText : '';
    return { ok: det.open && txt.length > 0 && !txt.includes('集計できません'), open: det.open, bodyLen: txt.length, cannot: txt.includes('集計できません'), bodyText: txt.slice(0, 400), bodyText_full: txt, inPageMs: Math.round(performance.now() - t0) }; })()`);
  // 3. 捕手の配球イメージ（捕手リードのカード → 1人目）
  await step('catcher', `(async () => { const openAI = ${openAI.toString()}; const t0 = performance.now(); if (!(await openAI())) return { ok: false, why: 'no dialog' };
    const d = document.querySelector('#npb-ai-strategy'), bb = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === '捕手リード'); if (!bb) return { ok: false, why: 'no card' }; bb.click(); await new Promise(r => setTimeout(r, 900));
    const c = document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[0]; if (!c) return { ok: false, why: 'no pcard' }; c.click(); await new Promise(r => setTimeout(r, 1000));
    const dd = document.querySelector('#npb-ai-strategy'), cv = dd ? dd.querySelectorAll('canvas').length : 0, txt = dd ? dd.innerText : '';
    const mark = { lead: txt.includes('リード傾向'), year: /\\n年\\n\\d{4}年\\n/.test(txt), pitcher: /\\n投手\\nすべて\\n/.test(txt), count: /（[\\d,]+球）/.test(txt) };
    return { ok: !!dd && txt.length > 0 && mark.lead && mark.year && mark.pitcher && mark.count, catcherMark: mark, canvases: cv, textLen: txt.length, text: txt.slice(0, 300), text_full: txt, inPageMs: Math.round(performance.now() - t0) }; })()`);
  R.heapCdpEnd = await heapCdp(); try { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await P.waitForTimeout(300); R.heapCdpAfterGC = await heapCdp(); } catch (e) { R.heapCdpAfterGC = { error: String(e && e.message || e).slice(0, 200) }; }
  R.heapEndMB = await P.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null);
  // セーブの時間（ゲームのセーブの関数があれば。観察）
  R.save = { ms: [], errs: [] }; for (let k = 0; k < 3; k++) { try { R.save.ms.push(await P.evaluate(async () => { const t0 = performance.now(); await window.__game.save(); return Math.round(performance.now() - t0); })); } catch (e) { R.save.errs.push(String(e && e.message || e).slice(0, 200)); } }
  R.save.ok = R.save.ms.length === 3 && !R.save.errs.length;
  for (const k of Object.keys(R.steps)) for (const f of ['boxText_full', 'bodyText_full', 'text_full']) if (R.steps[k][f] != null) { R.steps[k][f === 'text_full' ? 'textHash' : f.replace('_full', 'Hash')] = h16(R.steps[k][f]); delete R.steps[k][f]; }
  R.errs = errs; R.errN = errs.length; put();
  console.log('S33_UI', R.html, JSON.stringify(R.save), 'errs', errs.length, Object.entries(R.steps).map(([k, v]) => `${k}:${v.ok ? 'ok' : 'NG'}:${v.ms}ms`).join(' '), 'cols', JSON.stringify(R.cols));
  await ctx.close(); await b.close(); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.fatal = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
