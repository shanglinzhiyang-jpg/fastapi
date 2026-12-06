kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/ci4_ui.js <<'EOF'
// CI4 第1段 U-1・P-1（ブラウザ）：AI戦略の配球分析に足した「配球の監査」の欄
// node ci4_ui.js <html(CI4 あり)> <save.json（ヘッドレスのセーブ）> <out.json> <shotDir>
//  P-1  欄を開く時間：1回目（その欄を初めて開く）500 ms 以下・2回目以降（開いたまま画面を開きなおす＝描きなおし）100 ms 以下
//  U-1  縦 390・360・320 の写真（dpr 2）と、DOM の検査（横にはみ出さない・切れた文字・いちばん小さい文字）
//  ERR  画面のエラーなし
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [file, saveF, outF, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const R = { checks: [], data: {} }; const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
(async () => {
  const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), stJ = JSON.stringify(save.state || save);
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const P = await ctx.newPage(); const errs = [];
  P.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600))); P.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await P.addInitScript(() => { let x = 12345; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await P.waitForTimeout(1200);
  await P.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await P.waitForTimeout(300);
  const W = ms => P.waitForTimeout(ms || 250);
  // 時間を測る包み（画面の外から。ゲームの処理は変えない）
  await P.evaluate(() => { window.__ci4t = { plog: [], ai: [] }; window.__tmEval('(() => { const a = ci4PlogSection, c = ci4AiSection; ci4PlogSection = function () { const t = performance.now(); try { return a.apply(this, arguments); } finally { window.__ci4t.plog.push(performance.now() - t); } }; ci4AiSection = function () { const t = performance.now(); try { return c.apply(this, arguments); } finally { window.__ci4t.ai.push(performance.now() - t); } }; })()'); });
  const open = () => P.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  const card = t => P.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const b = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (b) b.click(); return !!b; }, t);
  const back = () => P.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click());
  const src = v => P.evaluate(async v => { const bs = [...document.querySelectorAll('#npb-ai-strategy main>.zpl-src button')]; const b = bs.find(x => x.dataset.v === v); if (b) b.click(); await new Promise(r => setTimeout(r, 300)); return !!b; }, v);
  // 欄を開く：ontoggle（ゲームの描画）のあとに走る聞き手で、開いてから描き終わるまでを測る
  const toggle = (id, on) => P.evaluate(async ([id, on]) => { const det = document.querySelector(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); if (!det) return null; if (det.open === on) return { ms: 0, same: true };
    const t0 = performance.now(); const p = new Promise(r => det.addEventListener('toggle', () => r(performance.now() - t0), { once: true })); det.open = on; const ms = await p; return { ms, rows: det.querySelectorAll('tr').length, kids: det.querySelector('.ci4-body').childElementCount }; }, [id, on]);
  const domCheck = id => P.evaluate(id => { const det = document.querySelector(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); if (!det) return null; const out = { clipped: [], minFont: 99, minFontEx: null, docOverflow: document.documentElement.scrollWidth - window.innerWidth, dlgOverflow: 0 };
    const dlg = document.querySelector('#npb-ai-strategy main'); out.dlgOverflow = dlg.scrollWidth - dlg.clientWidth;
    const scroller = el => { for (let p = el; p && p !== det; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX)) return true; } return false; };
    for (const el of det.querySelectorAll('*')) { const s = getComputedStyle(el); if (el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) { const f = parseFloat(s.fontSize); if (f < out.minFont) { out.minFont = f; out.minFontEx = (el.className || el.tagName) + '：' + el.textContent.trim().slice(0, 30); } }
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !/(auto|scroll)/.test(s.overflowX) && s.display !== 'inline' && !scroller(el.parentElement || el)) out.clipped.push((el.className || el.tagName) + '：' + el.textContent.trim().slice(0, 30) + ` (${el.scrollWidth}>${el.clientWidth})`); }
    const r = det.getBoundingClientRect(); out.detRight = Math.round(r.right); out.vw = window.innerWidth; out.clipped = out.clipped.slice(0, 12); return out; }, id);
  const shotDet = async (id, name, w) => { const h = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); d.style.height = 'auto'; return Math.max(m.scrollHeight, d.scrollHeight) + 160; }); await P.setViewportSize({ width: w, height: Math.min(12000, h) }); await W(250);
    const loc = P.locator(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); await loc.screenshot({ path: `${dir}/${name}.png` }); await P.setViewportSize({ width: w, height: 844 }); await P.evaluate(() => { document.querySelector('#npb-ai-strategy').style.height = ''; }); };
  // ---- P-1：1回目と2回目以降 ----
  await open(); await card('配球分析'); await W(400);
  const p1 = {}; p1.plogFirst = await toggle('plog', true); await W(200);
  await back(); await W(200); await P.evaluate(() => { window.__ci4t.plog.length = 0; }); await card('配球分析'); await W(400); p1.plogRedraw = await P.evaluate(() => window.__ci4t.plog.slice());
  await card('配球分析'); await W(200);
  await src('ai'); p1.batFirst = await toggle('bat', true); p1.audFirst = await toggle('aud', true); p1.dictFirst = await toggle('dict', true);
  await src('all'); await src('ai'); await P.evaluate(() => { window.__ci4t.ai.length = 0; }); await back(); await W(200); await card('配球分析'); await W(400); await src('ai'); p1.aiRedraw = await P.evaluate(() => window.__ci4t.ai.slice());
  R.data.p1 = p1;
  const firsts = [p1.plogFirst, p1.batFirst, p1.audFirst, p1.dictFirst].map(x => x && x.ms), redraws = [...(p1.plogRedraw || []), ...(p1.aiRedraw || [])];
  C('P-1', '欄を開く時間：1回目 500 ms 以下・2回目以降（開いたまま画面を開きなおす）100 ms 以下', firsts.every(x => x != null && x <= 500) && redraws.length > 0 && redraws.every(x => x <= 100), { firsts: firsts.map(x => x && Math.round(x)), redraws: redraws.map(Math.round), rows: [p1.plogFirst, p1.batFirst, p1.audFirst, p1.dictFirst].map(x => x && x.rows) });
  // ---- U-1：写真と DOM の検査（すべての欄を開いたまま） ----
  const u = {};
  for (const w of [390, 360, 320]) {
    await P.setViewportSize({ width: w, height: 844 }); await open(); await card('配球分析'); await W(400);
    await src('all'); u[w + ':plog'] = await domCheck('plog'); await shotDet('plog', `ci4_plog_${w}`, w);
    // C3 の分け方を「捕手」にした回も
    await P.evaluate(async () => { const s = [...document.querySelectorAll('#npb-ai-strategy .ci4-det[data-ci4="plog"] select')][0]; if (s) { s.value = 'c'; s.dispatchEvent(new Event('change', { bubbles: true })); } await new Promise(r => setTimeout(r, 300)); });
    u[w + ':plog_c'] = await domCheck('plog'); if (w === 390) await shotDet('plog', `ci4_plog_by_c_${w}`, w);
    await src('ai'); for (const id of ['bat', 'aud', 'dict']) { u[w + ':' + id] = await domCheck(id); await shotDet(id, `ci4_${id}_${w}`, w); }
  }
  R.data.u1 = u;
  const bad = Object.entries(u).filter(([, x]) => !x || x.docOverflow > 0 || x.clipped.length > 0 || x.detRight > x.vw);
  C('U-1a', '縦 390・360・320：画面が横にはみ出さない・切れた文字が無い（表は横に動かせる入れ物の中なら可）', bad.length === 0, { bad: bad.map(([k, x]) => [k, x && { doc: x.docOverflow, right: x.detRight, vw: x.vw, clipped: x.clipped }]) });
  C('U-1b', 'いちばん小さい文字の大きさ（記録だけ。判定は写真と審査で）', null, Object.fromEntries(Object.entries(u).map(([k, x]) => [k, x && [x.minFont, x.minFontEx]])));
  C('ERR', '画面のエラーなし', errs.length === 0, errs.slice(0, 5));
  await b.close(); const p = R.checks.filter(c => c.st === 'PASS').length, f = R.checks.filter(c => c.st === 'FAIL').length; R.summary = { pass: p, fail: f }; fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('SUMMARY pass', p, 'fail', f);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); process.exit(1); });
EOF
node --check $S/harness/ci4_ui.js && echo ok