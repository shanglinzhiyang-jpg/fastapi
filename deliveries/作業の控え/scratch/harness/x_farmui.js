const fs = require('fs'); const { boot } = require('./lib'); const [html, save, png, liveSave] = process.argv.slice(2);
(async () => { const B = await boot(html, { seed: 7 });
  const run = async (f, live) => { const j = JSON.stringify((r => r.state || r)(JSON.parse(fs.readFileSync(f, 'utf8'))));
    return B.p.evaluate(async ([j, live]) => { const ev = window.__tmEval, G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; ev('openNPB')(G); const N = G.state.npb, S = N.S;
      const A = live ? null : (N.H || []).filter(a => a.farm).pop(); const opened = []; const sc = { sub: {}, page: {}, act(f) { f(); }, card(p) { opened.push(p.n); }, say() { }, info() { } };
      const all = ev('awBlocks')(sc, N, S, A); const i = all.findIndex(b => b.t === 'sec' && /二軍/.test(b.title)); const bl = i >= 0 ? all.slice(i, i + 4) : [];
      const cv = document.createElement('canvas'); cv.width = 824; cv.height = 1400; const c = cv.getContext('2d'); c.scale(2, 2); c.fillStyle = '#101626'; c.fillRect(0, 0, 412, 700);
      const PT = ev('PT'); PT.hits = []; const h = ev('rbDraw')(c, sc, null, bl, 12, 10, 388); let n = 0; for (const x of PT.hits) { const k = opened.length; try { (x.fn || x.f || x.on || x.cb)(); } catch (e) { } if (opened.length > k) n++; }
      // 経歴のタップ（二軍のタイトル）
      let tip = null; if (A) { const id = A.farm.E.avg.id, p = N.L.players[id]; PT.tip = null; ev('awTip')('イースタン・リーグ首位打者', A.y, p); tip = PT.tip; PT.tip = null; const q = Object.values(N.L.players).find(x => !x.fxr && (x.hx || []).length); }
      return { secs: bl.filter(b => b.t === 'sec').map(b => b.title), cardsOpened: n, h, img: cv.toDataURL('image/png'), tip }; }, [j, live]); };
  const a = await run(save, false); fs.writeFileSync(png, Buffer.from(a.img.split(',')[1], 'base64')); delete a.img; console.log('after', JSON.stringify(a));
  const b = await run(liveSave, true); delete b.img; delete b.tip; console.log('live', JSON.stringify(b)); console.log('errs', JSON.stringify(B.errs.slice(0, 2))); await B.b.close(); process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
