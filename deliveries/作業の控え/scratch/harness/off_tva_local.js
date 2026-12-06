// BASEBALL BROADCAST AI 3.0（第三段階）：系列局の実況・解説の放送席。node off_tva_local.js <html> <md76.json> <out.json> [shotDir]
const { boot } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, out, dir] = process.argv.slice(2); OUT = out;
  const B = await boot(file, { seed: 311 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(s76, 'utf8')); await B.p.waitForTimeout(500);
  await B.p.evaluate(async () => { await window.__tmEval('tvaLoad')(); });
  const info = await B.p.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'), L = window.__tv.list(N); let best = null;
    for (const it of L) { if (!it || !it.P) continue; const P = window.__tv.build(N, it.P.id, it.D); const lc = P.cuts.map((c, i) => [i, c]).filter(x => x[1].t === 'local'); if (lc.length && (!best || lc.length > best.n)) best = { P, n: lc.length, name: it.P.name }; }
    if (!best) return { none: true }; window.__P = best.P; const lc = best.P.cuts.map((c, i) => [i, c.t, c.stn, c.who && c.who.k, c.an, c.kn, String(c.say || '').slice(0, 30), c.gi]).filter(x => x[1] === 'local');
    return { name: best.name, n: best.n, cuts: lc.slice(0, 12), stns: [...new Set(lc.map(x => x[2]))], ok: ev('tvaLocalOK')(best.P.cuts[lc[0][0]]) }; });
  rec('TVL-READY', info.ok && info.n > 0 ? 'PASS' : 'FAIL', info);
  const FR = `(i, at, ty, stn) => { const ev = window.__tmEval, P = window.__P, cut = Object.assign({}, P.cuts[i]); if (stn) cut.stn = stn; const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const c = cv.getContext('2d'); c.scale(2, 2); const sc = { P, cut, k: at, ty, i, hold: 0, at }; ev('tvFrame')(c, sc, { sub: false, land: false }); const G = cut.gi != null ? P.D.g[cut.gi] : null; const c2 = document.createElement('canvas').getContext('2d'); const F = ev('tvaLocal')(c2, sc, P, cut, G); const px = (x, y) => Array.from(c.getImageData(x, y, 1, 1).data).slice(0, 3); return { url: cv.toDataURL('image/png'), F, wall: px(60, 200), wall2: px(1180, 260) }; }`;
  // 話し手ごとに口が動く
  const a1 = await B.p.evaluate(([FR]) => { const f = eval(FR), P = window.__P; const L = P.cuts.map((c, i) => [i, c]).filter(x => x[1].t === 'local' && x[1].who && x[1].say); const res = {};
    for (const r of ['a', 'k']) { const e = L.find(x => x[1].who.k === r); if (!e) continue; const i = e[0], len = String(e[1].say).length; const ms = { a: new Set(), k: new Set() }; let talkA = 0, talkK = 0;
      for (let at = 0; at < 120; at += 5) { const F = f(i, at, Math.min(at * 0.9, len - 3)).F; ms.a.add(F.a.mouth); ms.k.add(F.k.mouth); if (F.a.talk) talkA++; if (F.k.talk) talkK++; }
      res[r] = { i, say: String(e[1].say).slice(0, 30), mouthA: [...ms.a], mouthK: [...ms.k], talkA, talkK, eyesA: f(i, 30, 3).F.a.eyes }; }
    return res; }, [FR]);
  const ok1 = a1.a && a1.k && a1.a.talkA > 0 && a1.a.talkK === 0 && a1.a.mouthA.length >= 3 && a1.a.mouthK.length === 1 && a1.k.talkK > 0 && a1.k.talkA === 0 && a1.k.mouthK.length >= 3 && a1.k.mouthA.length === 1;
  rec('TVL-SPEAKER', ok1 ? 'PASS' : 'FAIL', a1);
  // 局の色：局ごとに壁の色が変わる
  const ci = info.cuts[0][0];
  const a2 = await B.p.evaluate(([FR, i]) => { const f = eval(FR); const o = {}; for (const s of ['cx', 'ktv', 'thk', 'tnc']) o[s] = f(i, 50, 1e9, s).wall; return o; }, [FR, ci]);
  rec('TVL-STATION', new Set(Object.values(a2).map(v => JSON.stringify(v))).size === 4 ? 'PASS' : 'FAIL', a2);
  const a6 = await B.p.evaluate(() => window.__tv.renderAll(window.__P));
  rec('TVL-RENDERALL', a6 && a6.bad.length === 0 ? 'PASS' : 'FAIL', a6);
  if (dir) {
    const shots = await B.p.evaluate(async ([FR]) => { const f = eval(FR), P = window.__P; const L = P.cuts.map((c, i) => [i, c]).filter(x => x[1].t === 'local' && x[1].who && x[1].say); const o = {}; const ea = L.find(x => x[1].who.k === 'a'), ek = L.find(x => x[1].who.k === 'k');
      if (ea) { o.ann_talk = f(ea[0], 12, 8).url; o.ann_talk2 = f(ea[0], 27, 20).url; }
      if (ek) { o.kai_talk = f(ek[0], 12, 8).url; o.kai_rest = f(ek[0], 300, 1e9).url; }
      o.ktv = f(L[0][0], 50, 1e9, 'ktv').url; o.thk = f(L[0][0], 50, 1e9, 'thk').url; return o; }, [FR]);
    for (const [k, u] of Object.entries(shots)) fs.writeFileSync(`${dir}/tvl_${k}.png`, Buffer.from(u.split(',')[1], 'base64'));
    // 実際の放送画面（放送席の場面まで進める）
    await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'), G = window.__game, L = window.__tv.list(N); const P = window.__P; const it = L.find(x => x && x.P && x.P.name === P.P.name) || L[0]; window.__tv.open(G.stack[G.stack.length - 1], N, it.P.id, it.D); for (let i = 0; i < 40 && !window.__tv.isScene(G.stack[G.stack.length - 1]); i++) await new Promise(r => setTimeout(r, 50)); const T = G.stack[G.stack.length - 1]; const li = T.P.cuts.findIndex(c => c.t === 'local'); if (li >= 0 && T.go) T.go(li); else if (li >= 0) { T.i = li; T.cut = T.P.cuts[li]; T.k = 0; T.ty = 0; } T.play = 1; });
    await B.p.waitForTimeout(1500); await B.p.screenshot({ path: `${dir}/tvl_scene.png` });
  }
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  process.exit(0);
})();
