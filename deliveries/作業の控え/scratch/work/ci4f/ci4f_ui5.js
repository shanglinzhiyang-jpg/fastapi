// CI4 第2段.2c-1 H-T11・H-T12（ブラウザ）：分析タブ（AI戦略の配球分析）の CI4 の表の左の列を測り、写真を撮る。読むだけ（ゲームの処理・画面は変えない）。書いた時刻はファイルの保存の時刻を見ること。
//   入口・セーブの読み方・日の進め方（CI4_DAYS）・欄の開き方・6字の名前の数え方は work/../harness/ci4_ui4.js（第2段.2a E-T8）と同じ。
//   測る所：縦 390・320、元の切りかえ「公式戦の全試合」（all）と「保存中の試合」（ai）。CI4 の欄（.ci4-det）をすべて開き、欄の中の表ごとに
//     左の列の幅（1行目の左のセルの getBoundingClientRect().width）、左の列の字の大きさ（セルの computed font-size の最小）、6字までの名前で2行以上に折れた数（E-T8 と同じ数え方）、表の幅。
//   写真：各幅・各元で、配球分析の画面の全体（main を縦にのばして1枚）。
// node ci4f_ui5.js <html> <save.json> <out.json> <shotDir>
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [file, saveF, outF, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const R = { html: path.basename(file), data: {} }; const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
(async () => {
  const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), stJ = JSON.stringify(save.state || save);
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const P = await ctx.newPage(); const errs = [];
  P.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600))); P.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await P.addInitScript(() => { let x = 12345; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await P.waitForTimeout(1200);
  await P.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await P.waitForTimeout(300);
  const DAYS = +(process.env.CI4_DAYS || 0); R.data.days = [];
  for (let d = 0; d < DAYS; d++) R.data.days.push(await P.evaluate(() => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; const N2 = window.__game.state.npb; return ((N2.S.ai1035 && N2.S.ai1035.recent) || []).map(g => (g.rows || []).length); }));
  const W = ms => P.waitForTimeout(ms || 250);
  const open = () => P.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  const card = t => P.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const bb = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (bb) bb.click(); return !!bb; }, t);
  const src = v => P.evaluate(async v => { const bs = [...document.querySelectorAll('#npb-ai-strategy main>.zpl-src button')]; const bb = bs.find(x => x.dataset.v === v); if (bb) bb.click(); await new Promise(r => setTimeout(r, 300)); return !!bb; }, v);
  const measure = () => P.evaluate(async () => {
    const dets = [...document.querySelectorAll('#npb-ai-strategy .ci4-det')]; const out = [];
    for (const det of dets) { if (!det.open) { const p = new Promise(r => det.addEventListener('toggle', r, { once: true })); det.open = true; await p; await new Promise(r => setTimeout(r, 150)); } }
    for (const det of [...document.querySelectorAll('#npb-ai-strategy .ci4-det')]) {
      const id = det.dataset.ci4; let ti = 0;
      for (const tb of det.querySelectorAll('table')) {
        const rows = [...tb.querySelectorAll('tr')]; const first = rows.map(tr => tr.children[0]).filter(Boolean); if (!first.length) { ti++; continue; }
        const bodyFirst = [...tb.querySelectorAll('tbody tr')].map(tr => tr.children[0]).filter(Boolean);
        const w = Math.round(first[0].getBoundingClientRect().width * 10) / 10, fonts = bodyFirst.map(td => parseFloat(getComputedStyle(td.querySelector('.ci4-nw') || td).fontSize));
        let n = 0, split = 0; const ex = [];
        for (const td of bodyFirst) { const tn = []; const walk = el => { for (const c of el.childNodes) { if (c.nodeType === 3) { if (c.textContent.trim()) tn.push(c); } else if (c.nodeType === 1 && !c.classList.contains('ci4-form')) walk(c); } }; walk(td);
          const txt = tn.map(x => x.textContent).join('').trim(), len = Array.from(txt).length; if (!len || len > 6) continue; n++; const tops = [];
          for (const x of tn) { const rg = document.createRange(); rg.selectNodeContents(x); for (const q of rg.getClientRects()) { if (q.width < 1) continue; if (!tops.some(t => Math.abs(t - q.top) < 3)) tops.push(q.top); } }
          if (tops.length >= 2) { split++; if (ex.length < 8) ex.push(txt + '（' + tops.length + '行）'); } }
        out.push({ id, table: ti, head: (rows[0].children[0] || {}).textContent || '', firstW: w, tableW: Math.round(tb.getBoundingClientRect().width), rows: bodyFirst.length, minFont: fonts.length ? Math.min(...fonts) : null, nwCells: bodyFirst.filter(td => td.querySelector('.ci4-nw')).length, short: n, split, ex });
        ti++; } }
    return out; });
  const shot = async (name, w) => { const h = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); d.style.height = 'auto'; m.style.height = 'auto'; m.style.overflow = 'visible'; return Math.ceil(d.scrollHeight); });
    await P.setViewportSize({ width: w, height: Math.min(Math.max(h, 844), 16000) }); await W(300); await P.screenshot({ path: `${dir}/${name}.png`, fullPage: true }); await P.setViewportSize({ width: w, height: 844 }); };
  for (const w of [390, 320]) for (const v of ['all', 'ai']) {
    await P.setViewportSize({ width: w, height: 844 }); await open(); const okC = await card('配球分析'); await W(400); const okS = await src(v); await W(300);
    const m = await measure(); R.data[`${w}_${v}`] = { card: okC, src: okS, tables: m }; put();
    console.log(w, v, 'tables', m.length, JSON.stringify(m.map(x => [x.id, x.table, x.firstW, x.minFont, x.split])).slice(0, 600));
    await shot(`an_${w}_${v}`, w);
  }
  R.errs = errs.slice(0, 10); put(); await b.close(); console.log('CI4F_UI5_DONE errs', errs.length);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
