const fs = require('fs'); const { boot } = require('./lib');
const [html, save] = process.argv.slice(2);
(async () => { const B = await boot(html, { seed: 7 }); const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw);
  const out = await B.p.evaluate(async j => { const ev = window.__tmEval, G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; ev('openNPB')(G); const N = G.state.npb, S = N.S;
    const R = { year: S && S.y, H: (N.H || []).map(A => ({ y: A.y, spx: !!A.spx, spxH: A.spxH })) };
    // 経歴にスポンサー特別賞・オリジナル賞
    const names = new Set(ev('SPX_DEF').map(d => d.name)); let hx = 0, ex = null; for (const p of Object.values(N.L.players)) for (const h of (p.hx || [])) if (names.has(h[1])) { hx++; if (!ex) ex = [p.n, h[0], h[1]]; } R.spxHist = { entries: hx, example: ex };
    // 記録の画面：描いて、タップの場所を集めて、押す
    const c = document.createElement('canvas').getContext('2d'); const opened = [];
    const sc = { sub: {}, page: {}, act(f) { f(); }, card(p) { opened.push(p.n); }, say() { }, queue: [] };
    const PT = ev('PT'); const res = {};
    for (const [lab, m] of [['今季セ', 0], ['1試合', 7], ['特殊記録', 5], ['表彰', 2]]) { sc.sub.lead = m; PT.hits = []; opened.length = 0; try { ev('ptLeadV2')(c, sc, N, 0, 0, 400); } catch (e) { res[lab] = 'ERR ' + e.message; continue; }
      const hs = PT.hits.slice(); let tapped = 0; for (const h of hs) { const before = opened.length; try { (h.fn || h.f || h.cb || h.on || (() => { }))(); } catch (e) { } if (opened.length > before) tapped++; }
      res[lab] = { hits: hs.length, opensCard: tapped, sample: opened.slice(0, 4) }; }
    R.records = res;
    // 表彰の文字の分け方
    const A = (N.H || []).filter(a => a.y <= S.y).pop(); R.awSplit = A ? ['C:avg', 'P:hr', 'C:mvp'].map(k => [k, A.t[k], ev('awSplit')(A.t[k])]) : null;
    // 監督プレイ：イベント
    R.km = ev('kmOn')(N); const before = (N.evq || []).length; ev('evPush')(N, 'family_call', {}); R.evAfterPush = (N.evq || []).length - before;
    return R; }, j);
  console.log(JSON.stringify(out, null, 0)); console.log('errs', JSON.stringify(B.errs.slice(0, 3))); await B.b.close(); process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
