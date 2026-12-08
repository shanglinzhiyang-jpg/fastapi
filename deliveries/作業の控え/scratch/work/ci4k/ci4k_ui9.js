// ci4k_ui9.js（版2：写真の撮り方だけ直した。測る値は版1と同じ）：CI4 第2段.2c-3 の M-T4・M-T5 の道具。ci4k_ui8.js（版2）の写しに、表ごとの止める列の本文のセルの背景の色（bgFirst・bgOdd・bgEven）と、全部が不透明か（opaque）を足しただけ（mk_ui9.py で作った）。
// CI4 第2段.2c-2（ブラウザ、読むだけ）：ci4k_ui8.js ＝ ci4k_ui7.js の写しに、L-T7・L-T8 のための値を足した物（計画 CI4_S2_2c2_PLAN.md §4.6）。
//   足したもの：表ごとに、表の箱のすぐ前に案内「表は横に動かせます（左の列は固定）→」（p.ci4-scroll）があるか（hint）、左の列の本文のセル（td。止める CSS は td だけに当たる）の position が全部 sticky か（sticky。見出し th の position は thSticky に並べるだけ）、
//   横に動く表を右へ 80px 動かしたときに左の列の本文のセルが表の箱の左に止まっているか（hold：セルの左 − 箱の左 の最大。測ったあと元の位置にもどす）。縦 320 で、横に動く表を右の端まで動かした写真を1枚ずつ（scr_<画面>_<表>_<番号>.png。全体の写真の前に撮る）。
//   版2（試験の前の直し）：版1（ci4k_ui8.v1.js）は見出しまで sticky を数え（見出しは前の版から止めていない）、横に動かした写真が撮れなかった（全体の写真のあとに探して見つからなかった）。
//   日の進め方・ほかの値・写真は ci4k_ui7.js と同じ。
// 元：CI4 第2段.2c-2（ブラウザ、読むだけ）：分析タブの CI4 の表の左の列を、1セルずつ測る。ci4k_ui6.js（日の進め方は state_hash.js と同じ：読みこみと1日ごとに Math.random の種を入れなおす）の写しに、次を足した。
//   表ごと：表の箱（.aiui-tbl）の class（ci4-short1・ci4-wide1 があるか）、横に動く表か（scrollWidth > clientWidth＋2）、左の列の幅 colW、
//     左の列のセルごと（見出しもふくむ）の need＝中身の Range の幅＋そのセルの左右の余白と枠、slack2＝colW − need の最大、
//     本文のセルごと：名前の印（span.ci4-nw）の幅、形成中の印（span.ci4-form）の有無・幅・名前の下の行にあるか（印の上 ≥ 名前の下 − 1）・セルの外にはみ出していないか、セルの中身のはみ出し（scrollWidth > clientWidth＋1）。
//   合否は道具では付けない（計画 CI4_S2_2c2_PLAN.md の L-T4〜L-T7 で判定する）。書いた時刻はファイルの保存の時刻を見ること。
//   node ci4k_ui8.js <html> <save.json> <out.json> <shotDir>（CI4_DAYS で日数）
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
        const colW = first[0].getBoundingClientRect().width, px = (c, k) => parseFloat(getComputedStyle(c)[k]) || 0;
        const need = c => cw(c) + px(c, 'paddingLeft') + px(c, 'paddingRight') + px(c, 'borderLeftWidth') + px(c, 'borderRightWidth');
        const needs = first.map(need), slack2 = Math.round((colW - Math.max(...needs)) * 10) / 10, box = tb.closest('.aiui-tbl');
        const cells = bodyFirst.map(td => { const nw = td.querySelector('.ci4-nw'), fm = td.querySelector('.ci4-form'), tr = td.getBoundingClientRect(); const o = { t: td.textContent, need: Math.round(need(td) * 10) / 10, nwW: nw ? Math.round(nw.getBoundingClientRect().width * 10) / 10 : null, of: td.scrollWidth > td.clientWidth + 1 };
          if (fm) { const fr = fm.getBoundingClientRect(), nr = nw ? nw.getBoundingClientRect() : null; o.form = { w: Math.round(fr.width * 10) / 10, below: nr ? fr.top >= nr.bottom - 1 : null, inside: fr.left >= tr.left - 0.5 && fr.right <= tr.right + 0.5 && fr.top >= tr.top - 0.5 && fr.bottom <= tr.bottom + 0.5, vis: fr.width > 0 && fr.height > 0 }; }
          return o; });
        const headNeed = Math.round(needs[0] * 10) / 10, cls = box ? box.className : '', scroll = box ? box.scrollWidth > box.clientWidth + 2 : null;
        const prev = box ? box.previousElementSibling : null, hint = !!(prev && prev.classList.contains('ci4-scroll') && /表は横に動かせます/.test(prev.textContent));
        const sticky = bodyFirst.length > 0 && bodyFirst.every(c => getComputedStyle(c).position === 'sticky'), thSticky = first.filter(c => c.tagName === 'TH').map(c => getComputedStyle(c).position); let hold = null;
        if (box && scroll) { const s0 = box.scrollLeft; box.scrollLeft = s0 + 80; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const bl = box.getBoundingClientRect().left; hold = { moved: box.scrollLeft - s0, d: Math.round(Math.max(...bodyFirst.map(c => Math.abs(c.getBoundingClientRect().left - bl))) * 10) / 10 }; box.dataset.l8 = id + '_' + ti; box.scrollLeft = s0; await new Promise(r => requestAnimationFrame(r)); }
        const bgs = bodyFirst.map(td => getComputedStyle(td).backgroundColor), alphaOf = x => { const m = /rgba?\(([^)]+)\)/.exec(x); if (!m) return null; const q = m[1].split(',').map(z => parseFloat(z)); return q.length > 3 ? q[3] : 1; };
        const bgFirst = [...new Set(bgs)], opaque = bgs.length > 0 && bgs.every(x => alphaOf(x) === 1), bgOdd = bgs[0] || null, bgEven = bgs[1] || null;
        out.push({ id, table: ti, hint, sticky, thSticky, hold, cls, bgFirst, opaque, bgOdd, bgEven, short1: /\bci4-short1\b/.test(cls), wide1: /\bci4-wide1\b/.test(cls), scroll, colW: Math.round(colW * 10) / 10, headNeed, slack2, cells, contentW, slack, padLR, minW: cs0.minWidth, firstTexts, cellHash, head: (rows[0].children[0] || {}).textContent || '', firstW: w, tableW: Math.round(tb.getBoundingClientRect().width), rows: bodyFirst.length, minFont: fonts.length ? Math.min(...fonts) : null, nwCells: bodyFirst.filter(td => td.querySelector('.ci4-nw')).length, short: n, split, ex });
        ti++; } }
    return out; });
  // 版2（2.2c-2 の L-T10 の指摘3）：main の overflow を visible にすると、表の最小幅で欄の幅が広がり、本当の画面の幅ではなくなっていた。
  // ゲームの CSS は変えずに、画面の縦だけを「欄の外の高さ＋main の中身の高さ」にして撮る。撮る前に欄の幅・はみ出しを shotFit に書く（写真の確かめ）。
  const shot = async (name, w) => { const h = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); return Math.ceil(d.getBoundingClientRect().height - m.clientHeight + m.scrollHeight) + 4; });
    await P.setViewportSize({ width: w, height: Math.min(Math.max(h, 844), 16000) }); await W(300);
    const fit = await P.evaluate(w => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); return { w, dialogW: Math.round(d.getBoundingClientRect().width * 10) / 10, docW: document.documentElement.scrollWidth, mainOverY: m.scrollHeight - m.clientHeight, mainOverX: m.scrollWidth - m.clientWidth }; }, w);
    (R.shotFit = R.shotFit || {})[name] = fit; put(); console.log('shotFit', name, JSON.stringify(fit));
    await P.screenshot({ path: `${dir}/${name}.png`, fullPage: true }); await P.setViewportSize({ width: w, height: 844 }); };
  for (const w of [390, 320]) for (const v of ['all', 'ai']) {
    await P.setViewportSize({ width: w, height: 844 }); await open(); const okC = await card('配球分析'); await W(400); const okS = await src(v); await W(300);
    const m = await measure(); R.data[`${w}_${v}`] = { card: okC, src: okS, tables: m }; put();
    console.log(w, v, 'tables', m.length, JSON.stringify(m.map(x => [x.id, x.table, x.short1 ? 'S' : '-', x.firstW, x.slack2, x.minFont, x.split, x.cellHash])).slice(0, 600));
    if (w === 320) { const ids = await P.evaluate(() => [...document.querySelectorAll('#npb-ai-strategy .aiui-tbl[data-l8]')].map(b => b.dataset.l8));
      for (const k of ids) { const el = await P.$(`#npb-ai-strategy .aiui-tbl[data-l8="${k}"]`); if (!el) continue; await el.evaluate(b => { b.scrollIntoView({ block: 'center' }); b.scrollLeft = b.scrollWidth; }); await W(250); await el.screenshot({ path: `${dir}/scr_${v}_${k}.png` }); await el.evaluate(b => { b.scrollLeft = 0; }); } R.data[`${w}_${v}`].scrShots = ids; put(); }
    await P.evaluate(() => document.querySelectorAll('#npb-ai-strategy .aiui-tbl[data-l8]').forEach(b => b.removeAttribute('data-l8')));
    await shot(`an_${w}_${v}`, w);
  }
  R.errs = errs.slice(0, 10); put(); await b.close(); console.log('CI4K_UI8_DONE errs', errs.length);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
