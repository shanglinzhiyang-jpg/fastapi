// CI4 第2段.2c-2 の下しらべ2（ブラウザ、読むだけ）：aud の「条件」の表の6字までの名前（例「2ストライク」）に折らない印が付く回と付かない回がある理由を調べる。
//   見る順：(1) いきなり「保存中の試合」(ai) を開く (2) 「全試合」(all) で欄を開いてから ai に切りかえる。それぞれで、6字までの名前のセルの子の形と、ci4TblFit を手で呼んだあとの形を書く。合否なし。書いた時刻はファイルの保存の時刻を見ること。
// CI4 第2段.2c-2 の設計のための下しらべ（ブラウザ、読むだけ）：分析タブの CI4 の表ごとに、左の列のセルの文字・幅・字の大きさ・min-width と、表の class を書き出す。ci4f_ui5.js の写しで、測る所だけを変えた。合否なし。書いた時刻はファイルの保存の時刻を見ること。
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
  const openAll = () => P.evaluate(async () => { for (const det of [...document.querySelectorAll('#npb-ai-strategy .ci4-det')]) { if (!det.open) { const p = new Promise(r => det.addEventListener('toggle', r, { once: true })); det.open = true; await p; await new Promise(r => setTimeout(r, 150)); } } });
  const look = () => P.evaluate(() => { const out = [];
    for (const det of [...document.querySelectorAll('#npb-ai-strategy .ci4-det')]) { let ti = 0; for (const tb of det.querySelectorAll('table')) {
      for (const tr of tb.querySelectorAll('tbody tr')) { const td = tr.children[0]; if (!td) continue; const t = td.textContent.trim(); if (!t || Array.from(t).length > 6) continue;
        const kids = [...td.childNodes].map(c => c.nodeType === 3 ? 'T(' + c.nodeValue.length + ')' : c.nodeName + '.' + c.className).join(',');
        out.push({ id: det.dataset.ci4, ti, t, kids, h: Math.round(td.getBoundingClientRect().height), w: Math.round(td.getBoundingClientRect().width), vis: !!td.offsetParent }); }
      ti++; } }
    return out; });
  const fit = () => P.evaluate(() => { const ev = window.__tmEval; let n = 0; for (const b of document.querySelectorAll('#npb-ai-strategy .ci4-body')) { ev('ci4TblFit')(b); n++; } return n; });
  R.data.steps = [];
  const rec = async (lbl) => { const x = await look(); R.data.steps.push({ lbl, cells: x.filter(c => c.id === 'aud' || c.id === 'dict').concat(x.filter(c => c.id !== 'aud' && c.id !== 'dict').slice(0, 3)) }); put(); console.log(lbl, JSON.stringify(x.filter(c => c.id === 'aud' || c.id === 'dict'))); };
  await P.setViewportSize({ width: 390, height: 844 });
  await open(); await card('配球分析'); await W(400); await src('ai'); await W(300); await openAll(); await W(400); await rec('1 ai を直接・欄を開く');
  await fit(); await W(200); await rec('1b ci4TblFit を手で呼んだあと');
  await open(); await card('配球分析'); await W(400); await src('all'); await W(300); await openAll(); await W(400); await src('ai'); await W(400); await rec('2 all で欄を開いてから ai');
  await fit(); await W(200); await rec('2b ci4TblFit を手で呼んだあと');
  R.errs = errs.slice(0, 10); put(); await b.close(); console.log('CI4K_PROBE2_DONE errs', errs.length);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
