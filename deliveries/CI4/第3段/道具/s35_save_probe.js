// s35_save_probe.js：CI4 第3段.5 の観察の道具（ブラウザ、読むだけ。ゲームのコードは変えない）。計画 deliveries/CI4/第3段/CI4_S3_5_PLAN.md。
// もとは s33_ui_fix.js（第3段.3 の直した道具）。読みこみ・3つの画面・GC のあとまでは同じ。セーブの段だけを次に変えた：
//   (1) セーブを NS 回（引数。既定 5）。回ごとに、本当のセーブ（await window.__game.save()）の時間と戻り値、そのあと JSON.stringify(state) だけの時間を測る。
//   (2) 1回目と最後のセーブのあとに、書く中身（JSON.stringify(state)）の長さと sha256（先頭16桁）、state とその npb の上の段のキーごとの長さを書く。
//   (3) セーブのあとに localStorage の dotnpb_slot1 があるか（IndexedDB に書けずに localStorage に書いたか）を書く（第3段.3 の審査の軽3）。
// 書いた時刻はファイルの保存の時刻を見ること。
// node s35_save_probe.js <html> <save.json> <out.json> [NS]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const crypto = require('crypto');
const [file, saveF, outF, nsA] = process.argv.slice(2); const NS = Math.max(1, Math.min(10, parseInt(nsA || '5', 10) || 5));
if (!file || !saveF || !outF) { console.error('usage: node s35_save_probe.js <html> <save.json> <out.json> [NS]'); process.exit(2); }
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
  // セーブ：NS 回。回ごとに本当のセーブ（時間・戻り値・localStorage に書いたか）→ JSON.stringify(state) だけの時間。1回目と最後に中身の長さ・sha256・キーごとの長さ。
  const content = async () => P.evaluate(async () => { const st = window.__game.state, j = JSON.stringify(st); let sha = null;
    try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(j)); sha = [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); } catch (e) { sha = 'ERR ' + String(e && e.message || e).slice(0, 80); }
    const keyLen = o => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) { try { const s = JSON.stringify(o[k]); r[k] = s == null ? null : s.length; } catch (e) { r[k] = 'ERR'; } } return r; };
    return { len: j.length, sha, top: keyLen(st), npb: keyLen(st && st.npb) }; });
  R.save = { ms: [], ret: [], ls: [], strMs: [], errs: [], ns: NS };
  for (let k = 0; k < NS; k++) {
    try { const r = await P.evaluate(async () => { const t0 = performance.now(); const ok = await window.__game.save(); const ms = Math.round(performance.now() - t0); let ls = null; try { ls = localStorage.getItem('dotnpb_slot1') != null; } catch (e) { ls = 'ERR'; } return { ms, ok, ls }; });
      R.save.ms.push(r.ms); R.save.ret.push(r.ok); R.save.ls.push(r.ls); } catch (e) { R.save.errs.push('save ' + k + ': ' + String(e && e.message || e).slice(0, 200)); }
    try { R.save.strMs.push(await P.evaluate(() => { const t0 = performance.now(); const j = JSON.stringify(window.__game.state); const ms = Math.round(performance.now() - t0); return j.length > 0 ? ms : -1; })); } catch (e) { R.save.errs.push('str ' + k + ': ' + String(e && e.message || e).slice(0, 200)); }
    if (k === 0) { try { R.content1 = await content(); } catch (e) { R.save.errs.push('content1: ' + String(e && e.message || e).slice(0, 200)); } }
    if (k === NS - 1) { try { R.contentLast = await content(); } catch (e) { R.save.errs.push('contentLast: ' + String(e && e.message || e).slice(0, 200)); } }
    put(); }
  R.save.ok = R.save.ms.length === NS && R.save.ret.every(x => x === true) && !R.save.errs.length;
  for (const k of Object.keys(R.steps)) for (const f of ['boxText_full', 'bodyText_full', 'text_full']) if (R.steps[k][f] != null) { R.steps[k][f === 'text_full' ? 'textHash' : f.replace('_full', 'Hash')] = h16(R.steps[k][f]); delete R.steps[k][f]; }
  R.errs = errs; R.errN = errs.length; put();
  console.log('S35_SAVE', R.html, JSON.stringify(R.save), 'content1', R.content1 && R.content1.len, R.content1 && R.content1.sha, 'errs', errs.length, Object.entries(R.steps).map(([k, v]) => `${k}:${v.ok ? 'ok' : 'NG'}:${v.ms}ms`).join(' '), 'cols', JSON.stringify(R.cols));
  await ctx.close(); await b.close(); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.fatal = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
