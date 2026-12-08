// CI4 第2段.2c-2 の下しらべ3（ブラウザ、読むだけ）：ci4f_ui5.js（2.2c-1 H-T11）の写し。日の進め方だけを state_hash.js と同じにした（読みこみと1日ごとに Math.random の種を入れなおす）。
//   わけ：ui5 は種を入れなおさないので、日と日の間に画面のアニメーションが引いた乱数の数だけ2日目からの試合が変わり、表の中身が実行ごとにちがった（days の球数：1日目 304 は毎回同じ、2日目からちがう）。
//   足した記録：表ごとに、左の列の文字の並び（firstTexts）、表のすべてのセルの文字の hash（cellHash）、左の列の中身の一番広い幅（contentW。セルの中身の Range の幅の最大）と余り（slack＝左の列のセルの幅−左右の余白−contentW）。
//   書いた時刻はファイルの保存の時刻を見ること。合否なし。node ci4k_ui6.js <html> <save.json> <out.json> <shotDir>（CI4_DAYS で日数）
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [file, saveF, outF, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const R = { html: path.basename(file), data: {} }; const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
(async () => {
  const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), stJ = JSON.stringify(save.state || save);
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const P = await ctx.newPage(); const errs = [];
  P.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600))); P.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await P.addInitScript(() => { let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await P.waitForTimeout(1200);
  await P.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await P.waitForTimeout(300);
  const DAYS = +(process.env.CI4_DAYS || 0); R.data.days = [];
  for (let d = 0; d < DAYS; d++) R.data.days.push(await P.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); G.soloNextDay(); G.morningNotes = []; const N2 = window.__game.state.npb; return ((N2.S.ai1035 && N2.S.ai1035.recent) || []).map(g => (g.rows || []).length); }, d));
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
        const hs = t => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
        const cs0 = getComputedStyle(first[0]), padLR = parseFloat(cs0.paddingLeft) + parseFloat(cs0.paddingRight);
        const cw = td => { const rg = document.createRange(); rg.selectNodeContents(td); return rg.getBoundingClientRect().width; };
        const contentW = Math.round(Math.max(...first.map(cw)) * 10) / 10, slack = Math.round((first[0].getBoundingClientRect().width - padLR - contentW) * 10) / 10;
        const firstTexts = bodyFirst.map(td => td.textContent), cellHash = hs([...tb.querySelectorAll('td,th')].map(c => c.textContent).join('\u0001'));
        out.push({ id, table: ti, contentW, slack, padLR, minW: cs0.minWidth, firstTexts, cellHash, head: (rows[0].children[0] || {}).textContent || '', firstW: w, tableW: Math.round(tb.getBoundingClientRect().width), rows: bodyFirst.length, minFont: fonts.length ? Math.min(...fonts) : null, nwCells: bodyFirst.filter(td => td.querySelector('.ci4-nw')).length, short: n, split, ex });
        ti++; } }
    return out; });
  const shot = async (name, w) => { const h = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); d.style.height = 'auto'; m.style.height = 'auto'; m.style.overflow = 'visible'; return Math.ceil(d.scrollHeight); });
    await P.setViewportSize({ width: w, height: Math.min(Math.max(h, 844), 16000) }); await W(300); await P.screenshot({ path: `${dir}/${name}.png`, fullPage: true }); await P.setViewportSize({ width: w, height: 844 }); };
  for (const w of [390, 320]) for (const v of ['all', 'ai']) {
    await P.setViewportSize({ width: w, height: 844 }); await open(); const okC = await card('配球分析'); await W(400); const okS = await src(v); await W(300);
    const m = await measure(); R.data[`${w}_${v}`] = { card: okC, src: okS, tables: m }; put();
    console.log(w, v, 'tables', m.length, JSON.stringify(m.map(x => [x.id, x.table, x.firstW, x.contentW, x.slack, x.minFont, x.split, x.cellHash])).slice(0, 600));
    await shot(`an_${w}_${v}`, w);
  }
  R.errs = errs.slice(0, 10); put(); await b.close(); console.log('CI4K_UI6_DONE errs', errs.length);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
