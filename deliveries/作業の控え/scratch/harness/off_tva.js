// BASEBALL BROADCAST AI 3.0（第一・第二段階）：メインスタジオ。node off_tva.js <html> <md76.json> <out.json> [shotDir]
const { boot } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, out, dir] = process.argv.slice(2); OUT = out;
  const B = await boot(file, { seed: 311 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(s76, 'utf8')); await B.p.waitForTimeout(500);
  await B.p.evaluate(async () => { await window.__tmEval('tvaLoad')(); });
  // 番組を組み立てる（いちばん新しい「プロ野球ニュース」）
  const info = await B.p.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'), L = window.__tv.list(N); const it = L.find(x => x && x.P && /ニュース/.test(String(x.P.name || x.P.t || ''))) || L[0]; if (!it) return { none: true, n: L.length }; const P = window.__tv.build(N, it.P.id, it.D); window.__P = P; const st = P.cuts.map((c, i) => [i, c.t, !!c.duo, c.who && c.who.k]).filter(x => x[1] === 'studio'); return { prog: it.P.id, name: it.P.name, cuts: P.cuts.length, studio: st.slice(0, 8), ready: ev('tvaOk')() }; });
  rec('TVA-READY', info.ready && info.studio && info.studio.some(x => !x[2]) ? 'PASS' : 'FAIL', info);
  // 場面を描く（放送の時計 at・字幕の位置 ty を指定）と、顔の状態
  const FR = `(i, at, ty, sub) => { const ev = window.__tmEval, P = window.__P, cut = P.cuts[i], cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const c = cv.getContext('2d'); c.scale(2, 2); const sc = { P, cut, k: at, ty, i, hold: 0, at }; ev('tvFrame')(c, sc, { sub: !!sub, land: false }); const F = ev('tvaFace')(sc, cut, 'c', ev('tvaMood')(cut), false); return { url: cv.toDataURL('image/png'), F, mood: ev('tvaMood')(cut) }; }`;
  const si = info.studio.find(x => !x[2] && x[3] === 'c') || info.studio.find(x => !x[2]);
  const a1 = await B.p.evaluate(async ([FR, i]) => { const f = eval(FR), P = window.__P, len = String(P.cuts[i].say || '').length; const talk = [], rest = []; for (let at = 0; at < 120; at += 5) talk.push(f(i, at, Math.min(at * 0.9, len - 3), 0).F); for (let at = 0; at < 120; at += 5) rest.push(f(i, at, 1e9, 0).F);
    const mt = [...new Set(talk.filter(x => x.talk).map(x => x.mouth))], mr = [...new Set(rest.map(x => x.mouth))], blink = [...new Set(talk.concat(rest).map(x => x.eyes))], nod = [...new Set(talk.map(x => x.nod))];
    return { i, len, say: String(P.cuts[i].say || '').slice(0, 60), who: P.cuts[i].who, mood: f(i, 0, 0, 0).mood, mouthTalk: mt, mouthRest: mr, eyes: blink, nod, anyTalk: talk.some(x => x.talk), restTalk: rest.some(x => x.talk) }; }, [FR, si[0]]);
  rec('TVA-MOUTH', a1.anyTalk && !a1.restTalk && a1.mouthTalk.length >= 3 && a1.mouthRest.length === 1 && a1.mouthRest[0] !== 'wide' ? 'PASS' : 'FAIL', a1);
  // まばたきは時間を長く見る（3〜4秒に1回）
  const a2 = await B.p.evaluate(async ([FR, i]) => { const ev = window.__tmEval, P = window.__P, cut = P.cuts[i]; const E = []; for (let at = 0; at < 600; at++) { const F = ev('tvaFace')({ P, cut, ty: 1e9, i, at }, cut, 'c', 'n', false); E.push(F.eyes); } const closed = E.filter(e => e === 'closed').length, half = E.filter(e => e === 'half').length; let blinks = 0; for (let k = 1; k < E.length; k++) if (E[k] === 'closed' && E[k - 1] !== 'closed') blinks++; return { closed, half, blinks }; }, [FR, si[0]]);
  rec('TVA-BLINK', a2.blinks >= 2 && a2.blinks <= 5 && a2.half > 0 ? 'PASS' : 'FAIL', a2);
  // 表情：話の内容の言葉で変わる
  const a3 = await B.p.evaluate(() => { const ev = window.__tmEval, m = s => ev('tvaMood')({ say: s }); return { smile: m('巨人が逆転勝利、首位に立ちました'), serious: m('主砲が故障で離脱しました'), sad: m('阪神は5連敗です'), up: m('史上初の快挙です'), n: m('あすの予告先発です') }; });
  rec('TVA-MOOD', a3.smile === 'smile' && a3.serious === 'serious' && a3.sad === 'sad' && a3.up === 'up' && a3.n === 'n' ? 'PASS' : 'FAIL', a3);
  // 見た目：同じ人は同じ（保存される）・別の人は違う。塗り分けで頭の絵が変わる
  const a4 = await B.p.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'); const a = ev('tvaLook')(N, '佐々木信也', 'c'), b = ev('tvaLook')(N, '佐々木信也', 'c'), z = ev('tvaLook')(N, '江川卓', 'k'); const saved = !!(ev('tvSt')(N).look || {})['佐々木信也'];
    const looks = ['原辰徳', '江本孟紀', '和田豊', '広岡達朗', '野村克也', '王貞治'].map(n => ev('tvaLook')(N, n, 'k')); const diff = new Set(looks.map(l => JSON.stringify(l))).size;
    const p1 = ev('tvaPerson')('main', { hair: 'k', suit: 'nv', tie: 'rd', gl: 0, age: 0 }), p2 = ev('tvaPerson')('main', { hair: 'wh', suit: 'gy', tie: 'bl', gl: 1, age: 1 }); const px = (cv, x, y) => Array.from(cv.getContext('2d').getImageData(x, y, 1, 1).data).slice(0, 3);
    return { same: JSON.stringify(a) === JSON.stringify(b), saved, kai: z, diff, hair: [px(p1.head, 66, 18), px(p2.head, 66, 18)], tie: [px(p1.body, 169, 65), px(p2.body, 169, 65)], hands: [px(p1.body, 168, 120), px(p2.body, 168, 120)] }; });
  rec('TVA-LOOK', a4.same && a4.saved && a4.diff >= 3 && JSON.stringify(a4.hair[0]) !== JSON.stringify(a4.hair[1]) && JSON.stringify(a4.tie[0]) !== JSON.stringify(a4.tie[1]) && JSON.stringify(a4.hands[0]) === JSON.stringify(a4.hands[1]) ? 'PASS' : 'FAIL', a4);
  // 放送の時計：再生中だけ・速さに合わせて進み、一時停止で止まる（実際の放送の場面で）
  const a5 = await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'), G = window.__game, L = window.__tv.list(N), it = L.find(x => x && x.P && /ニュース/.test(String(x.P.name || ''))) || L[0]; const sc0 = G.stack[G.stack.length - 1]; window.__tv.open(sc0, N, it.P.id, it.D); for (let i = 0; i < 40 && !window.__tv.isScene(G.stack[G.stack.length - 1]); i++) await new Promise(r => setTimeout(r, 50));
    const T = G.stack[G.stack.length - 1]; if (!window.__tv.isScene(T)) return null; T.play = 1; T.spd = 1; const a0 = num(T.at); for (let i = 0; i < 10; i++) T.update(G); const a1 = num(T.at); T.play = 0; for (let i = 0; i < 10; i++) T.update(G); const a2 = num(T.at); T.play = 1; T.spd = 2; for (let i = 0; i < 10; i++) T.update(G); const a3 = num(T.at); T.play = 1; T.spd = 1; return { a0, a1, a2, a3 };
    function num(v) { return Number(v) || 0; } });
  rec('TVA-CLOCK', a5 && a5.a1 - a5.a0 === 10 && a5.a2 === a5.a1 && a5.a3 - a5.a2 === 20 ? 'PASS' : 'FAIL', a5);
  // 全部の場面を描いて例外がない
  const a6 = await B.p.evaluate(() => window.__tv.renderAll(window.__P));
  rec('TVA-RENDERALL', a6 && a6.bad.length === 0 ? 'PASS' : 'FAIL', a6);
  // 画面の撮影：話している・まばたき・表情・モニター
  if (dir) {
    const shots = await B.p.evaluate(async ([FR, i]) => { const f = eval(FR), P = window.__P, cut = P.cuts[i], len = String(cut.say || '').length; const o = {}; o.talk = f(i, 10, 6, 0).url; o.talk2 = f(i, 25, 20, 0).url; o.rest = f(i, 100, 1e9, 0).url; const sv = cut.say; cut.say = '主砲が故障で離脱しました。重大なニュースです'; o.serious = f(i, 100, 1e9, 0).url; cut.say = '史上初の快挙です。まさかの大記録が生まれました'; o.up = f(i, 10, 1e9, 0).url; cut.say = sv; return o; }, [FR, si[0]]);
    for (const [k, u] of Object.entries(shots)) fs.writeFileSync(`${dir}/tva_main_${k}.png`, Buffer.from(u.split(',')[1], 'base64'));
    await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/tva_scene.png` });
  }
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  process.exit(0);
})();
