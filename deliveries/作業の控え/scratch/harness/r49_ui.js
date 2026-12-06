// 修正49：縦画面専用の確認（ブラウザ）
// node r49_ui.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame } = require('./lib');
const [file, outF, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const R = [], T = (id, d, ok, v) => { R.push({ id, ok: !!ok, d, v }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${d} ${JSON.stringify(v).slice(0, 700)}`); };
const box = (p, id) => p.evaluate(id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { disp: cs.display, vis: cs.visibility, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }, id);
async function npbAt(w, h, prep) {
  const B = await boot(file); const p = B.p;
  await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(3500);
  if (prep) await prep(p);
  return B;
}
(async () => {
  // 1. プロ野球：縦長・横長（スマホを横）・パソコンのどれでも縦画面のキャンバスで描く
  for (const [nm, w, h] of [['tate', 390, 844], ['yoko', 844, 390], ['pc', 1280, 720]]) {
    const B = await npbAt(w, h); const p = B.p;
    await p.evaluate(() => { const sc = window.__game.stack[window.__game.stack.length - 1]; if (sc && sc.modal && sc.modal.res) { try { sc.modal.res(0); } catch (e) { } sc.modal = null; } }); await p.waitForTimeout(600);
    const st = await p.evaluate(() => { const N = window.__tmEval('CUR_N'); return { want: window.__tmEval('ptWantN')(N), mode: window.__p49 && window.__p49.mode(), colW: window.__p49 && window.__p49.colW(), ori: window.__tmEval('npbCfg')(N).ori, rot: document.documentElement.classList.contains('p49rot'), col: document.documentElement.classList.contains('p49col') }; });
    const pt = await box(p, 'npbPortrait'), rot = await box(p, 'p49rot');
    await p.screenshot({ path: path.join(dir, `npb_${nm}.png`) });
    const want = nm === 'yoko' ? (st.want && st.mode === 'rot' && rot && rot.disp === 'flex') : nm === 'pc' ? (st.want && st.mode === 'col' && pt && pt.disp === 'block' && st.colW === Math.round(720 * 0.56)) : (st.want && st.mode === 'tate' && pt && pt.disp === 'block' && pt.w === 390 && (!rot || rot.disp === 'none'));
    T(`R49-NPB-${nm}`, `プロ野球のホーム（${w}×${h}）：縦画面で描く${nm === 'yoko' ? '・スマホを横にしたので「縦にしてください」を出す' : nm === 'pc' ? '・中央に縦長の列（幅＝高さ×0.56）' : ''}`, want && st.ori === 'tate' && B.errs.length === 0, { st, pt, rot, errs: B.errs.slice(0, 3) });
    await B.b.close();
  }
  // 2. 前の設定が「横画面」「自動」のセーブ：読みこむと縦画面
  { const B = await npbAt(1280, 720, async p => { await p.evaluate(() => { const N = window.__tmEval('CUR_N'); N.cfg.ori = 'yoko'; }); }); const p = B.p;
    await p.waitForTimeout(300); const st = await p.evaluate(() => { const N = window.__tmEval('CUR_N'); const want = window.__tmEval('ptWantN')(N); return { rawBefore: 'yoko', want, after: N.cfg.ori, label: N.cfg.ori }; });
    T('R49-OLDSAVE', '設定が「横画面」(cfg.ori=yoko) のデータでも縦画面で描き、設定は縦画面(tate)にそろう', st.want === true && st.after === 'tate', st); await B.b.close(); }
  // 3. 設定「画面の向き」：選ぶと「縦画面専用」の案内だけ（横には切りかえられない）。くり返しの行（toast）の文言も
  { const B = await npbAt(390, 844); const p = B.p;
    const r = await p.evaluate(async () => { const G = window.__game, sc = G.stack[G.stack.length - 1]; if (sc.modal && sc.modal.res) { try { sc.modal.res(0); } catch (e) { } sc.modal = null; }
      const pr = sc.pick('画面の向き（プロ野球）', [{ label: '自動' }, { label: '縦画面' }, { label: '横画面' }], { idx: 2 });
      await new Promise(r => setTimeout(r, 300)); const m = sc.modal; const kind = m && m.kind, title = m && m.title, lines = m && m.lines;
      if (m && m.res) m.res(0); const k = await pr; const N = window.__tmEval('CUR_N');
      sc.say('画面の向き：横'); const toast = sc.toast && sc.toast.text;
      const other = sc.pick('別の選択', [{ label: 'A' }, { label: 'B' }]); await new Promise(r => setTimeout(r, 50)); const ok2 = sc.modal && sc.modal.kind === 'pick'; if (sc.modal && sc.modal.res) sc.modal.res(1); const k2 = await other;
      return { kind, title, lines, k, ori: window.__tmEval('npbCfg')(N).ori, want: window.__tmEval('ptWantN')(N), toast, otherPick: ok2 && k2 === 1 }; });
    T('R49-MENU', '「画面の向き（プロ野球）」を選ぶと、縦画面専用の案内（info）が出て -1（何も変えない）。ほかの選択はいつも通り', r.kind === 'info' && /縦画面専用/.test((r.lines || []).join('')) && r.k === -1 && r.ori === 'tate' && r.want && r.otherPick, r);
    T('R49-TOAST', '向きをくり返し切りかえる行（横画面のメニュー）を押したときの知らせも「縦画面だけ」にする', /縦画面だけ/.test(r.toast || ''), { toast: r.toast }); await B.b.close(); }
  // 4. タイトル・サッカー：縦長ではそのまま、パソコンでは縦長の列、スマホを横にしたときは案内
  for (const [nm, w, h] of [['tate', 390, 844], ['yoko', 844, 390], ['pc', 1280, 720]]) {
    const B = await boot(file); const p = B.p; await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900);
    const col = await p.evaluate(() => { const c = document.querySelector('#title .col'); const r = c && c.getBoundingClientRect(); return r ? { x: Math.round(r.x), w: Math.round(r.width) } : null; });
    const rot = await box(p, 'p49rot'); await p.screenshot({ path: path.join(dir, `title_${nm}.png`) });
    await p.evaluate(() => { const b = document.querySelector('#modeSw [data-m="soc"]'); if (b) b.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.getElementById('btnSocNew'); if (b && !b.classList.contains('hide')) b.click(); }); await p.waitForTimeout(1500);
    const soc = await box(p, 'soc'); await p.screenshot({ path: path.join(dir, `soc_${nm}.png`) });
    const cw = Math.round(720 * 0.56);
    const ok = nm === 'tate' ? (col && col.w <= 390 && (!rot || rot.disp === 'none')) : nm === 'pc' ? (col && col.w === cw && Math.abs(col.x - (1280 - cw) / 2) <= 1 && rot.disp === 'none') : (rot && rot.disp === 'flex');
    T(`R49-TITLE-${nm}`, `タイトル・サッカー（${w}×${h}）：${nm === 'pc' ? 'タイトルの中身は中央の縦長の列（' + cw + 'px）' : nm === 'yoko' ? '「縦にしてください」の案内を全面に出す' : '縦長のまま'}。サッカーの画面は開ける`, ok && soc && soc.disp === 'block' && B.errs.length === 0, { col, rot, soc, errs: B.errs.slice(0, 3) });
    await B.b.close();
  }
  // 5. 縦長にもどすと案内が消える（向きを変えたとき）
  { const B = await boot(file); const p = B.p; await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(800); const a = await box(p, 'p49rot');
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(800); const b = await box(p, 'p49rot');
    T('R49-ROTBACK', 'スマホを横→縦にもどすと、案内が消える', a && a.disp === 'flex' && b && b.disp === 'none', { yoko: a, tate: b }); await B.b.close(); }
  // 6. 横長のまま残っている場面（バッティングセンター）：パソコンの横長の窓でも、横のキャンバスを列の幅に収める
  { const B = await npbAt(1280, 720); const p = B.p;
    const r = await p.evaluate(async () => { const G = window.__game, sc = G.stack[G.stack.length - 1]; if (sc.modal && sc.modal.res) { try { sc.modal.res(0); } catch (e) { } sc.modal = null; } const Bc = window.__tmEval('BcenterScene'); let pushed = false; try { const s = new Bc(G, () => { }, { speed: 130, mix: false, N: window.__tmEval('CUR_N') }); G.push(s); pushed = true; } catch (e) { return { err: String(e).slice(0, 200) }; } window.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 900)); const g = document.getElementById('game').getBoundingClientRect(); return { pushed, w: Math.round(g.width), h: Math.round(g.height), x: Math.round(g.x), colW: window.__p49.colW(), vis: getComputedStyle(document.getElementById('game')).visibility }; });
    await p.screenshot({ path: path.join(dir, 'bcenter_pc.png') });
    T('R49-LANDONLY', 'バッティングセンター（横長の画面しかない場面）：パソコンの窓でも横のキャンバスを中央の列の幅に収める（中身はまだ横長の作り）', r.pushed && r.w <= r.colW + 1 && r.w >= r.colW - 2, r); await B.b.close(); }
  fs.writeFileSync(outF, JSON.stringify({ R }, null, 1)); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
