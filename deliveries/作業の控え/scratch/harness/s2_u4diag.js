// 調べ（読むだけ）：U-4a の「N の中身が進める前と同じ」が不合格になった原因。止まった日の前後で N の上の段の項目ごとにくらべる
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [file, physF] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const o = JSON.parse(fs.readFileSync(physF, 'utf8')); const N0 = (o.state || o).npb; N0.bpMode = 'physics-v9';
  const r = await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G);
    const N = G.state.npb; const deep0 = JSON.parse(JSON.stringify({ L: N.L, tm: N.tm, S: N.S })); const snap = {}; for (const k of Object.keys(N)) snap[k] = JSON.stringify(N[k]); const top0 = {}; for (const k of Object.keys(G.state)) if (k !== 'npb') top0[k] = JSON.stringify(G.state[k]);
    G.soloNextDay(); G.morningNotes = []; const N1 = G.state.npb; const diff = [];
    const keys = new Set([...Object.keys(snap), ...Object.keys(N1)]);
    for (const k of keys) { const a = snap[k], c = k in N1 ? JSON.stringify(N1[k]) : undefined; if (a !== c) diff.push({ k, before: a === undefined ? '(なし)' : a.slice(0, 200), after: c === undefined ? '(なし)' : c.slice(0, 200), lenB: a ? a.length : 0, lenA: c ? c.length : 0 }); }
    const topDiff = []; for (const k of new Set([...Object.keys(top0), ...Object.keys(G.state)])) { if (k === 'npb') continue; const a = top0[k], c = k in G.state ? JSON.stringify(G.state[k]) : undefined; if (a !== c) topDiff.push({ k, before: String(a).slice(0, 120), after: String(c).slice(0, 120) }); }
    const paths = []; const walk = (a, c, pth) => { if (paths.length >= 30) return; if (JSON.stringify(a) === JSON.stringify(c)) return; if (a && c && typeof a === 'object' && typeof c === 'object') { const ks = new Set([...Object.keys(a), ...Object.keys(c)]); let n = 0; for (const k of ks) { if (JSON.stringify(a[k]) !== JSON.stringify(c[k])) { n++; walk(a[k], c[k], pth + '.' + k); } } if (!n) paths.push({ p: pth, order: true }); return; } paths.push({ p: pth, before: JSON.stringify(a === undefined ? '(なし)' : a).slice(0, 160), after: JSON.stringify(c === undefined ? '(なし)' : c).slice(0, 160) }); };
    walk(deep0, JSON.parse(JSON.stringify({ L: N1.L, tm: N1.tm, S: N1.S })), 'N');
    return { sameObj: N1 === N, paths, diffKeys: diff.map(d => d.k), topDiff, hooks: (() => { try { return window.__tmEval('HOOKS').length; } catch (e) { return 'n/a'; } })() }; }, JSON.stringify(o));
  console.log(JSON.stringify(r, null, 1)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
