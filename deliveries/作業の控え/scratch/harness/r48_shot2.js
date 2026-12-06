// 修正48：横長の選手カードの「体調」→「故障の記録」を1件2行にした（前は1行5列で、どの列も切れていた）。
// 写真（横長・縦長）と、その表の文字が切れていないか（fit で縮めた文字がないか）を確かめる。
//  A：本当に進めて起きた故障（体の状態つき）の選手
//  B・C：Aの選手に「試験用に作った故障の記録」を足して、7件・12件にしたとき（入りきらないときは古い故障から1行にする）
//        作った記録は、名前はゲームの故障の一覧から、部位はゲームと同じ決め方（bdPartOf）。写真を撮ったら元に戻す
// node r48_shot2.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = [], T = (id, desc, ok, v) => { R.push({ id, ok: !!ok, d: desc, v }); process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${id} ${desc} ${JSON.stringify(v).slice(0, 900)}\n`); };
(async () => {
  const { b, p, errs } = await boot(file);
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000);
  let pick = null;
  for (let k = 0; k < 8 && !pick; k++) { await days(p, 10); await p.waitForTimeout(300);
    pick = await p.evaluate(() => { const N = window.__tmEval('CUR_N'), B = N.bd; const L = (B.ev || []).filter(e => e.k === 'inj' && e.rk && e.rk.m != null && e.rk.part && e.rk.a != null && N.L.players[e.id]); const e = L.find(x => x.t === 'G') || L[L.length - 1]; return e ? { id: e.id, t: e.t, name: N.L.players[e.id].n, rk: e.rk, what: e.what, d: e.d, y: B.y, done: N.S.done } : null; }); }
  if (!pick) { T('R48-SHOT2', '故障が見つからない', false, null); fs.writeFileSync(outF, JSON.stringify({ R }, null, 1)); await b.close(); process.exit(0); }
  // fit（文字が入らないとき「…」で縮める関数）を包んで、縮めた文字を記録する
  const wrapped = await p.evaluate(() => window.__tmEval(`(() => { if (!window.__fitWrapped) { const _f = fit; fit = function (c, s, w, size, bold) { const r = _f.apply(this, arguments); try { if (window.__fitLog && String(r) !== String(s)) window.__fitLog.push([String(s), String(r)]); } catch (e) { } return r; }; window.__fitWrapped = 1; } return !!window.__fitWrapped; })()`));
  const openCard = async (id, pg, ys, scroll) => p.evaluate(([id, pg, ys, scroll]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const N = window.__tmEval('CUR_N'); const q = N.L.players[id]; sc.card(q); const m = sc.modal; if (m) { m.pg = pg; m.ys = ys || 0; } const PT = window.__tmEval('PT'); PT.scroll['m:card:' + pg] = scroll || 0; return !!m; }, [id, pg, ys, scroll]);
  // その選手の故障の記録（画面と同じデータ）と、縮められた文字のうち故障の記録の行のもの
  const hist = () => p.evaluate(id => { const X = window.__tmEval('bdPlayer')(window.__tmEval('CUR_N'), id, { days: 12 }); return X.injuryHistory.map(e => ({ y: e.year, day: e.day, what: e.what, part: e.part, src: e.source, out: e.daysOut, m: e.atInjury && e.atInjury.multiplier })); }, pick.id);
  const shot = async (name, pg, ys, scroll, H) => {
    await p.evaluate(() => { window.__fitLog = []; });
    await openCard(pick.id, pg, ys, scroll); await p.waitForTimeout(900);
    const log = await p.evaluate(() => { const L = window.__fitLog || []; window.__fitLog = null; return L; });
    await p.screenshot({ path: path.join(shotDir, name) });
    const keys = []; for (const e of H) { if (e.what) keys.push(e.what); if (e.src) keys.push(e.src); }
    const seen = new Set(), cut = log.filter(([s]) => keys.some(k => s.includes(k))).filter(([s, r]) => { const k = s + '|' + r; if (seen.has(k)) return false; seen.add(k); return true; });
    return cut;
  };
  const e0 = errs.length;
  // A：本当の故障
  const HA = await hist();
  const cutA = await shot('yoko_injury_history.png', 7, 3, 0, HA);
  T('R48-SHOT2-A', `横長の故障の記録（本当に起きた故障 ${HA.length}件・${pick.name}）：日付・故障の名前・離脱と、2行目の部位・きっかけ・故障の判定の倍率が切れずに出る`, wrapped && HA.length >= 1 && cutA.length === 0, { player: pick.name, rows: HA, cut: cutA });
  // B・C：試験用に作った故障の記録を足す
  const add = async (nCur, nHist) => p.evaluate(([id, nCur, nHist]) => {
    const N = window.__tmEval('CUR_N'), B = N.bd, partOf = window.__tmEval('bdPartOf');
    if (!window.__bdBak) window.__bdBak = { ev: JSON.stringify(B.ev), hist: JSON.stringify(B.hist) };
    B.ev = JSON.parse(window.__bdBak.ev); B.hist = JSON.parse(window.__bdBak.hist);
    const me = B.ev.filter(e => e.k === 'inj' && e.id === id).slice(-1)[0], d0 = me.d, t = me.t;
    // 名前はゲームの故障の一覧（修正29）から。長い名前・ほかのきっかけ（国際大会・記録を始める前・史実・一時帰国）もまぜる
    const cur = [['右ハムストリングの部分断裂', 'pn', 28, { m: 1.46, part: 'hm', a: 74, c: 61, top: 'hm' }], ['左わき腹の肉離れ', 'game', 19, { m: 1.21, g: 1, part: 'ob', a: 41, c: 37, top: 'kn' }], ['自打球による右足の甲の骨折', 'pn', 33, { m: 0.94, part: 'ft', a: 0, c: 0, top: 'an' }]];
    const old = [['右ひざの前十字靱帯損傷', 'pn', 96], ['左足首のねんざ', 'game', 9], ['死球による右手首の打撲', 'game', 6], ['インフルエンザ', 'pn', 7], [null, 'intl', 21], [null, 'home', 10], ['腰椎の椎間板ヘルニア', 'pre', 40], ['右肩の脱臼', 'hist', 45]];
    cur.slice(0, nCur).forEach(([what, src, days, rk], i) => B.ev.splice(0, 0, { k: 'inj', d: d0 - 30 * (i + 1), id, t, part: partOf(what) || rk.part, what, src, r0: 1, body: 1, days, rk }));
    old.slice(0, nHist).forEach(([what, src, days], i) => { const y = B.y - 1 - Math.floor(i / 2); (B.hist[y] = B.hist[y] || { P: {}, inj: [] }).inj.push([d0 - 360 * (B.y - y) - 40 * (i % 2), id, t, what ? partOf(what) : null, what, src, days]); });
    return true; }, [pick.id, nCur, nHist]);
  await add(2, 4); const HB = await hist();
  const cutB = await shot('yoko_injury_history_7.png', 7, 3, 0, HB);
  T('R48-SHOT2-B', `横長の故障の記録（試験用に作った記録を足して ${HB.length}件）：入りきるぶんは2行、入りきらない古い故障は1行。どの行も故障の名前・2行目が切れない`, HB.length === 7 && cutB.length === 0, { rows: HB.length, cut: cutB });
  await add(3, 8); const HC = await hist();
  const cutC = await shot('yoko_injury_history_12.png', 7, 3, 0, HC);
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1200);
  const cutCt = await shot('tate_injury_history_12.png', 8, 0, 4000, HC);
  T('R48-SHOT2-C', `横長の故障の記録（試験用に作った記録を足して ${HC.length}件＝前と同じ最大の12件）：12件がすべて入り、故障の名前が切れない（縦長の画面の写真も撮る）`, HC.length === 12 && cutC.length === 0, { rows: HC.length, cut: cutC, tateCut: cutCt });
  // 元に戻す（作った記録を消す）
  const restored = await p.evaluate(() => { const B = window.__tmEval('CUR_N').bd; B.ev = JSON.parse(window.__bdBak.ev); B.hist = JSON.parse(window.__bdBak.hist); return true; });
  const HR = await hist();
  T('R48-SHOT2-ERR', '写真を撮る間に表示のエラーがない。作った記録は消して元に戻した', errs.length === e0 && restored && JSON.stringify(HR) === JSON.stringify(HA), { errors: errs.slice(e0), restored: HR.length });
  fs.writeFileSync(outF, JSON.stringify({ R, pick }, null, 1)); process.stdout.write(`${R.filter(x => x.ok).length}/${R.length} PASS\n`);
  await b.close(); process.exit(0);
})().catch(e => { process.stdout.write('ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
