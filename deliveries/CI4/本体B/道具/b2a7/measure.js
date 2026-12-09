// （本体B-2a-7 の計画 CI4_BODY_B2a7_PLAN.md §2 の組み立ての前の測り。node measure.js <html> <候補の JSON>。heavy.sh browser を通す）
// B-2a-7 の候補の文を、ゲームの wrap（説明つきの選択の窓と同じ幅・大きさ）で何行になるか測る（開発の測り。ゲームのコードは変えない）
const { chromium } = require('playwright');
const html = process.argv[2], cands = JSON.parse(require('fs').readFileSync(process.argv[3], 'utf8'));
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const w of [320, 360, 390, 412]) {
    const p = await (await b.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 })).newPage();
    await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; }); await p.goto('file://' + html, { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1500); await p.waitForFunction(() => window.__tmEval && window.__tmEval('typeof PT') === 'object' && window.__tmEval('PT.W') > 0, null, { timeout: 120000 });
    out[w] = await p.evaluate(cs => { const ev = window.__tmEval, PT = ev('PT'), wrap = ev('wrap'), c = (PT.el && PT.el.getContext ? PT.el : document.querySelector('canvas')).getContext('2d');
      const tw = ev('tw'); return { W: PT.W, max: PT.W - 26 - 40, r: cs.map(s => { const L = wrap(c, String(s), PT.W - 26 - 40, 12).filter(Boolean); return { n: L.length, L, lw: L.map(l => Math.round(tw(c, l, 12))), all: Math.round(tw(c, String(s), 12)) }; }) }; }, cands);
    await p.close();
  }
  process.stdout.write(JSON.stringify(out, null, 1) + '\n'); await b.close(); process.exit(0);
})().catch(e => { process.stderr.write('ERR ' + e.stack + '\n'); process.exit(1); });
