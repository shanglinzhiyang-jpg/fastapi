// 修正26：順位の「ファーム」→球団の行をタップ（二軍のチーム成績）→選手をタップ（選手カード）→とじる → 操作できるか（縦長の画面）
// node fix26_ui.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 600)); };
(async () => {
  const { b, p, errs } = await boot(file);
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000);
  await days(p, 20); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; return { busy: sc.busy, modal: sc.modal ? sc.modal.kind : null, title: sc.modal && sc.modal.stack ? sc.modal.stack[sc.modal.stack.length - 1].title : null, pg: sc.modal ? sc.modal.pg : null, card: sc.modal && sc.modal.p ? sc.modal.p.n : null }; });
  const tapHit = async (pred) => { // 縦長の画面の当たり判定（ptHit）の中から、条件に合うものの真ん中をタップ
    const r = await p.evaluate(src => { const PT = window.__tmEval('PT'), f = new Function('h', 'PT', 'return ' + src); const L = (PT.hits || []).filter(h => f(h, PT)); const h = L[0]; if (!h) return null; const rc = PT.el.getBoundingClientRect(), sx = rc.width / PT.W; return { x: rc.left + (h.x + h.w / 2) * sx, y: rc.top + (h.y + h.h / 2) * sx, n: L.length }; }, String(pred));
    if (r) { await p.mouse.click(r.x, r.y); await p.waitForTimeout(700); } return r; };
  for (let i = 0; i < 10; i++) { const k = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; if (sc.modal) { sc.endModal(0); return 1; } return 0; }); if (!k) break; await p.waitForTimeout(400); } // 朝のお知らせなど、開いている画面をとじる（順位表から開くときと同じ状態）
  const s0 = await st();
  // 二軍のチーム成績を開く（順位の「ファーム」の球団の行のタップと同じ関数）
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], N = window.__tmEval('CUR_N'); window.__tmEval('fsTeamOpen')(sc, N, 'G'); });
  await p.waitForTimeout(900); const s1 = await st(); await p.screenshot({ path: path.join(shotDir, 'f26_1_farmteam.png') });
  // 選手をタップ（チーム成績のページの「野手の二軍成績」の1人目：ページの中の選手カードを開く関数）
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc.modal, E = m.stack[m.stack.length - 1], P = Object.values(E.cache)[0]; const it = P.blocks.filter(x => x.t === 'cards').flatMap(x => x.items || []).find(x => x.on); it.on(); });
  await p.waitForTimeout(900); const s2 = await st(); await p.screenshot({ path: path.join(shotDir, 'f26_2_card.png') });
  // 選手カードの「とじる」をタップ
  const close = await tapHit("h.always && h.w > 200 && h.h >= 40 && h.h <= 60 && h.y > PT.H - 140"); const s3 = await st(); await p.screenshot({ path: path.join(shotDir, 'f26_3_back.png') });
  T('F26-01', '二軍のチーム成績から選手カードを開いてとじると、二軍のチーム成績のページに戻る', s1.modal === 'rich' && s2.modal === 'card' && !!close && s3.modal === 'rich' && /二軍/.test(s3.title || ''), { s1, s2, close, s3 });
  if (s3.modal !== 'rich') { T('F26-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 8)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS（戻れないので、ここで止める）`); await b.close(); process.exit(0); }
  // もう一度ほかの選手 → とじる（何度でも）
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc.modal, E = m.stack[m.stack.length - 1], P = Object.values(E.cache)[0]; const its = P.blocks.filter(x => x.t === 'cards').flatMap(x => x.items || []).filter(x => x.on); its[Math.min(3, its.length - 1)].on(); });
  await p.waitForTimeout(800); const s4 = await st(); await tapHit("h.always && h.w > 200 && h.h >= 40 && h.h <= 60 && h.y > PT.H - 140"); const s5 = await st();
  // 二軍のチーム成績もとじる → 操作できる（busy が 0）
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.endModal(0); }); await p.waitForTimeout(600); const s6 = await st();
  await p.screenshot({ path: path.join(shotDir, 'f26_4_closed.png') });
  // 本当にタップが効くか：下のタブ（ptHit）をタップすると画面が変わる
  const shot = () => p.evaluate(() => { const PT = window.__tmEval('PT'), d = PT.el.toDataURL(); let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d.charCodeAt(i)) | 0; return h; }); const tab0 = await shot();
  const tp = await tapHit("!h.always && h.y > PT.H - 90 && h.w < 140 && h.w > 40 && h.x > PT.W * 0.2 && h.x < PT.W * 0.4"); await p.waitForTimeout(600); const tab1 = await shot();
  await p.screenshot({ path: path.join(shotDir, 'f26_5_tap.png') });
  T('F26-02', '2人目の選手カードも同じように戻り、チーム成績をとじたあとは開く前と同じ状態にもどって操作できる（止まらない）。下のタブ（ニュース）のタップで画面が変わる', s4.modal === 'card' && s5.modal === 'rich' && s0.modal === null && s0.busy === 0 && s6.modal === null && s6.busy === 0 && !!tp && tab1 !== tab0, { s0, s4, s5, s6, tap: tp, tab0, tab1 });
  T('F26-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 8));
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
