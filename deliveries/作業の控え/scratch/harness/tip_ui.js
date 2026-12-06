// 修正34をブラウザで確かめる：縦長の画面の選手カードで特殊能力をタップすると、その場で説明が出る（前はカードの下の通知に出て、閉じてから見えていた）
// node tip_ui.js <new.html> <old.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [fNew, fOld, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hideTitle = p => p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
// 特殊能力の札の文字（13・太字・白・中央）を、画面の座標で記録する。ptToast・ptModal を描いた順も記録する
const HOOK = `(function(){ if (window.__HOOKED) return; window.__HOOKED = 1; const _tx = tx, _toast = ptToast, _modal = ptModal;
  tx = function (c, s, x, y, o) { const R = window.__REC; if (R && o && o.size === 13 && o.bold && o.align === 'center' && o.color === '#ffffff' && R.names.includes(String(s))) R.chips.push({ s: String(s), x: x, y: y + PT.oy }); return _tx.apply(this, arguments); };
  ptToast = function (c, sc, L) { const R = window.__ORD; if (R && sc.toast) R.push('toast'); return _toast.apply(this, arguments); };
  ptModal = function (c, sc, N, L) { const R = window.__ORD; if (R) R.push('modal:' + (sc.modal && sc.modal.kind)); return _modal.apply(this, arguments); };
})()`;
async function run(file, tag) {
  const { b, p, errs } = await boot(file, { seed: 7 });
  await hideTitle(p); await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000); await days(p, 6); await p.waitForTimeout(600);
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500);
  await p.evaluate(h => window.__tmEval(h), HOOK);
  const out = { tag, portrait: await p.evaluate(() => !!window.__tmEval('ptWantN')(window.__tmEval('CUR_N'))) };
  // 自分の球団で、特殊能力が3つ以上ある選手（金・赤があればそれも）
  const pick = await p.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'), TR = ev('TRAITS'), T = N.L.teams.G; const ids = [...T.bat, ...T.pit];
    const L = ids.map(id => { const q = N.L.players[id]; const tr = (q.tr || []).filter(k => TR[k]); return { id, n: q.n, tr, gold: tr.filter(k => TR[k].gold).length, bad: tr.filter(k => TR[k].bad).length }; }).filter(x => x.tr.length >= 3);
    L.sort((a, b) => (b.bad > 0) - (a.bad > 0) || b.tr.length - a.tr.length); return L.slice(0, 2).map(x => ({ ...x, names: x.tr.map(k => TR[k].n), descs: x.tr.map(k => TR[k].d), kinds: x.tr.map(k => TR[k].gold ? 'gold' : TR[k].bad ? 'bad' : '') })); });
  out.players = pick.map(x => ({ n: x.n, names: x.names }));
  const taps = [];
  for (const pl of pick) {
    await p.evaluate(id => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.toast = null; const ev = window.__tmEval, N = ev('CUR_N'); sc.card(N.L.players[id]); const m = sc.modal; if (m) { m.pg = 0; m.ys = 0; } ev('PT').scroll['m:card:0'] = 5000; ev('PT').tip = null; }, pl.id);
    await p.waitForTimeout(500);
    // スクロールが止まるまで待つ（動いているあいだのタップは、ゲームの決まりで「スクロールを止める」だけになる。初回の試験はこれで最初の1回が空振りした）
    for (let k = 0, last = null, same = 0; k < 40 && same < 3; k++) { const v = await p.evaluate(() => window.__tmEval('PT').scroll['m:card:0']); same = v === last ? same + 1 : 0; last = v; await p.waitForTimeout(80); }
    for (let i = 0; i < pl.names.length; i++) {
      await p.evaluate(names => { window.__REC = { names, chips: [] }; }, pl.names); await p.waitForTimeout(200);
      const chips = await p.evaluate(() => { const r = window.__REC; window.__REC = null; return r.chips; });
      const ch = chips.find(c => c.s === pl.names[i]); if (!ch) { taps.push({ n: pl.n, tr: pl.names[i], found: false }); continue; }
      const scr = await p.evaluate(([x, y]) => { const PT = window.__tmEval('PT'); return { cx: PT.left + x * PT.s, cy: (y + 8) * PT.s, inView: y > 0 && y < PT.H }; }, [ch.x, ch.y]);
      await p.mouse.click(scr.cx, scr.cy); await p.waitForTimeout(450);
      const st = await p.evaluate(() => { const ev = window.__tmEval, PT = ev('PT'), G = window.__game, sc = G.stack[G.stack.length - 1]; window.__ORD = []; return { tip: PT.tip ? { title: PT.tip.title, lines: PT.tip.lines } : null, toast: sc.toast ? sc.toast.text : null, modal: sc.modal && sc.modal.kind }; });
      const pre = pl.kinds[i] === 'gold' ? '【金】' : pl.kinds[i] === 'bad' ? '【赤】' : '';
      const ok = !!(st.tip && st.tip.title === pre + pl.names[i] && st.tip.lines[0] === pl.descs[i] && st.modal === 'card');
      if (taps.length < 3 || pl.kinds[i] === 'bad') await p.screenshot({ path: path.join(shotDir, `${tag}_tap_${pl.n.replace(/\s/g, '')}_${i}.png`) });
      // もう1回どこかをタップすると説明が消え、カードは開いたまま
      await p.mouse.click(195, 300); await p.waitForTimeout(350);
      const st2 = await p.evaluate(() => { const ev = window.__tmEval, PT = ev('PT'), G = window.__game, sc = G.stack[G.stack.length - 1]; return { tip: !!PT.tip, modal: sc.modal && sc.modal.kind, pg: sc.modal && sc.modal.pg }; });
      taps.push({ n: pl.n, tr: pl.names[i], kind: pl.kinds[i], found: true, inView: scr.inView, shown: st.tip, toast: st.toast, modal: st.modal, ok, afterTap: st2 });
    }
  }
  out.taps = taps;
  // 通知（sc.say）はカードの上に描く：描いた順を記録
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; window.__tmEval('PT').tip = null; sc.say('試験の通知：カードを開いたまま出す'); window.__ORD = []; });
  await p.waitForTimeout(300);
  out.order = await p.evaluate(() => { const o = window.__ORD.slice(0, 6); window.__ORD = null; return o; });
  await p.screenshot({ path: path.join(shotDir, `${tag}_toast_over_card.png`) });
  // カードを閉じたあとに、通知が残っていない（タップの説明は通知に出さない）
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.toast = null; sc.modal = null; });
  out.errs = errs.slice(0, 5);
  await b.close().catch(() => { });
  return out;
}
(async () => {
  const N = await run(fNew, 'new'), O = await run(fOld, 'old');
  const nt = N.taps.filter(t => t.found), ot = O.taps.filter(t => t.found);
  T('TIP-01', '縦長の画面（390×844）：選手カードの「能力」のページで特殊能力の札をタップすると、その場で説明の吹き出しが出る（題＝【金】【赤】＋名前、本文＝説明）。カードは開いたまま。通知（カードの下）には出さない。前の版は吹き出しが出ず、通知（カードの下にかくれる）に出していた',
    N.portrait && nt.length >= 6 && nt.every(t => t.ok && !t.toast) && ot.length >= 6 && ot.every(t => !t.shown && t.toast),
    { players: N.players, newTaps: nt.length, newOk: nt.filter(t => t.ok).length, sample: nt.slice(0, 3), bad: nt.filter(t => !t.ok).slice(0, 3), notFound: N.taps.filter(t => !t.found).length, old: ot.slice(0, 2).map(t => ({ tr: t.tr, tip: t.shown, toast: t.toast })) });
  T('TIP-02', '吹き出しは、どこかをもう1回タップすると消え、カードは開いたまま（同じページ）',
    nt.every(t => t.afterTap && !t.afterTap.tip && t.afterTap.modal === 'card' && t.afterTap.pg === 0), nt.slice(0, 3).map(t => t.afterTap));
  T('TIP-03', 'カードを開いているあいだの通知は、カードの上に描く（描く順：カード→通知。前の版は通知→カード）',
    N.order.indexOf('toast') > N.order.indexOf('modal:card') && N.order.indexOf('modal:card') >= 0 && O.order.indexOf('toast') < O.order.indexOf('modal:card'), { new: N.order, old: O.order });
  T('TIP-ERR', 'ブラウザのエラーがない（新しい版）', !N.errs.length, { new: N.errs, old: O.errs });
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
})().catch(e => { console.error(e); T('TIP-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
