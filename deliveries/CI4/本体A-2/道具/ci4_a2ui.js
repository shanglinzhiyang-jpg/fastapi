// CI4 本体A-2 の試験（ブラウザ）：A2-T10（知らないモード：「次の日へ」で止まる・窓の題名・「プレーの設定」の前の選択・legacy にもどして進める・写真）と A2-T8(f)（1日の取り消しで shadow の記録がもどる）。
// 計画 deliveries/CI4/本体A-2/CI4_BODY_A2_PLAN.md §2（基準は試験の前に決めた）。本物の画面の道すじは修正版 S3 の s3_shots.js と同じ（ホストの start → 「次の日へ」と同じ soloNext）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_a2ui.js <html> <save.json> <outDir> <out.json> [widths=390,320]
//   ・セーブの npb.ci4Mode はこの道具の中だけで置きかえる（入力のファイルは書かない）。
//   ・A2-T8(f) の失敗の注入：二軍の処理 farmDay を1回だけ投げる関数にする（試験だけ。投げたあと元にもどる）。投げる時に shadow の記録の数を控える（その日の試合の記録が足されてから取り消されたことを見る）。
//   ・sc.pick を自分の物として包み、渡された題名・項目・説明を記録してから元を呼ぶ（モジュールの包みはその外側に重なる）。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [html, saveF, outDir, outF, widthsS] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const widths = (widthsS || '390,320').split(',').map(Number);
const R = { html: path.basename(html), shots: [], checks: [], data: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
const base = (o => o.state || o)(JSON.parse(fs.readFileSync(saveF, 'utf8')));
const withMode = m => { const o = JSON.parse(JSON.stringify(base)); if (m === 'legacy') delete o.npb.ci4Mode; else o.npb.ci4Mode = m; return JSON.stringify(o); };
const CI4T = 'CI4（捕手の新しい評価）の設定', CI4PICK = 'CI4（捕手の新しい評価）のモード';
async function open(b, vp, stJ) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1500);
  await p.evaluate(async j => { const pr = window.__solo.start(JSON.parse(j), false); pr.catch(e => console.error('[test] start', e)); { const G0 = window.__game, t0 = performance.now(); while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 50)); if (!(G0.stack && G0.stack.length)) throw new Error('[test] start：30秒で画面が積まれない'); } }, stJ);
  await p.waitForTimeout(2500);
  await clearModals(p);
  return { p, errs };
}
const modal = p => p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; return m ? { kind: m.kind, title: m.title || '', lines: (m.lines || []).slice(0, 10), items: (m.items || []).map(x => x && (x.label || x.t || String(x))).slice(0, 12) } : null; });
async function clearModals(p) { for (let i = 0; i < 16; i++) { const m = await modal(p); if (!m) { await p.waitForTimeout(600); if (!(await modal(p))) break; continue; } await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await p.waitForTimeout(500); } }
const waitModal = async (p, title, n) => { for (let i = 0; i < (n || 25); i++) { const m = await modal(p); if (m && m.title === title) return m; await p.waitForTimeout(400); } return null; };
const readAll = p => p.evaluate(() => { const A = window.__tmEval('CI4SH_API'); const f = A.read({ limit: 500, offset: 0 }); let recs = f.records.slice(); for (let off = 500; off < f.total; off += 500) recs = recs.concat(A.read({ limit: 500, offset: off }).records); return JSON.parse(JSON.stringify({ summary: f.summary, total: f.total, records: recs })); });
// 「次の日へ」（soloNext）を1日。say を記録する
// 版2：soloNext を待たずに始め、終わるまで外から見る。監督の試合の日は「試合前の確認」（sc.pick）が出て答えを待つので、
//   窓（選択・知らせ）が出たまま soloNext が 1.2 秒より長く終わらないときだけ、項目 0（「試合前の確認」なら「この内容で試合へ」）で答える（答えた窓の種類と題名を記録する）。
//   版1（ci4_a2ui.v1.js）は soloNext を await したので、legacy にもどしたあとの「次の日へ」で「試合前の確認」を待ったまま止まった（計画 §6）。
const nextDay = async (p, inject) => {
  const st = await p.evaluate(inject => { const G = window.__game, N = G.state.npb, sc = G.ui(); if (!sc) return { err: '画面がない' }; if (N.mgr && N.mgr.hold) N.mgr.hold = 0;
    if (inject) window.__tmEval(`(() => { const _f = farmDay; window.__a2inj = { threw: 0, recsAtThrow: null }; farmDay = function () { farmDay = _f; window.__a2inj.threw++; try { window.__a2inj.recsAtThrow = CI4SH_API.read({ limit: 1 }).total; } catch (e) { } throw new Error('A2-T8f 試験の注入（二軍の処理）'); }; })()`);
    const said = []; const _say = sc.say; sc.say = function (t) { said.push(String(t)); return _say.apply(this, arguments); };
    const W = window.__a2nd = { done: 0, r: null };
    (async () => { let err = null; try { await window.__tmEval('soloNext')(sc, G, N, 1, true); } catch (e) { err = String(e && e.message || e); } finally { sc.say = _say; }
      const ev = window.__tmEval; let last = null, lastErr = null; try { last = JSON.parse(JSON.stringify(ev('DAYTX.log[DAYTX.log.length - 1] || null'))); } catch (e) { } try { lastErr = ev('typeof BP_LASTERR !== "undefined" && BP_LASTERR ? BP_LASTERR.msg : null'); } catch (e) { }
      W.r = { said, err, queue: (sc.queue || []).map(q => q.title), daytxLast: last, lastErr, inj: window.__a2inj || null, mode: N.ci4Mode === undefined ? '(無し)' : N.ci4Mode }; W.done = 1; })();
    return { ok: 1 }; }, !!inject);
  if (st && st.err) return { err: st.err, said: [], answered: [] };
  const answered = []; let same = 0, lastT = null;
  const t0 = Date.now(); let lastLog = '', shot = 0;
  for (let i = 0; i < 900; i++) {
    if (await p.evaluate(() => window.__a2nd && window.__a2nd.done)) break;
    const m = await modal(p);
    if (process.env.A2DBG) { const sx = await p.evaluate(() => { const G = window.__game, sc = G.ui(); return { day: G.state.day, scene: sc && (sc.name || sc.kind || sc.id || (sc.constructor && sc.constructor.name)) || null, q: sc && sc.queue ? sc.queue.length : null, live: !!(G.state.npb && G.state.npb.mgr && G.state.npb.mgr.live), pt: typeof PT !== 'undefined' && PT && PT.live ? 1 : 0 }; }).catch(e => ({ e: String(e) }));
      const lg = JSON.stringify({ m: m && { kind: m.kind, title: m.title, items: m.items }, sx }); if (lg !== lastLog) { console.error('DBG ' + (Date.now() - t0) + 'ms ' + lg); lastLog = lg; }
      if (!shot && Date.now() - t0 > 20000) { shot = 1; try { await p.screenshot({ path: path.join(outDir, 'dbg_stuck.png') }); console.error('DBG shot dbg_stuck.png'); } catch (e) { } } }
    if (m) { const t = m.kind + ':' + m.title; same = t === lastT ? same + 1 : 1; lastT = t; if (same >= 3) { answered.push(t); await answer(p, 0); same = 0; lastT = null; } }
    else { same = 0; lastT = null; }
    await p.waitForTimeout(400);
  }
  const r = await p.evaluate(() => window.__a2nd && window.__a2nd.done ? window.__a2nd.r : null);
  return r ? Object.assign(r, { answered }) : { err: '「次の日へ」が 6 分で終わらなかった', said: [], answered };
};
// 1日の処理だけ（版3）：「次の日へ」のボタンが1日ごとに呼ぶ G.soloNextDay（CI4 の検査 daytxCheck と1日の取り消し daytxRun をふくむ。
//   browser_perf と同じ呼び方）。ボタンの道すじ（soloNext）は、監督の試合の日に「試合前の作戦ボード」→ 試合采配の画面に進み、人の操作なしでは
//   1日が終わらない（版2 で調べた記録 結果/b/dbg/dbg.log：CI4 では止まらず作戦ボードまで進んだ）。日付が進むこと・1日の取り消しは、この関数で確かめる（計画 §6）。
const dayOnly = (p, inject) => p.evaluate(inject => { const G = window.__game, N = G.state.npb; if (N.mgr && N.mgr.hold) N.mgr.hold = 0;
  if (inject) window.__tmEval(`(() => { const _f = farmDay; window.__a2inj = { threw: 0, recsAtThrow: null }; farmDay = function () { farmDay = _f; window.__a2inj.threw++; try { window.__a2inj.recsAtThrow = CI4SH_API.read({ limit: 1 }).total; } catch (e) { } throw new Error('A2-T8f 試験の注入（二軍の処理）'); }; })()`);
  const mn0 = (G.morningNotes || []).length; let err = null; try { G.soloNextDay(); } catch (e) { err = String(e && e.message || e); }
  const notes = (G.morningNotes || []).slice(mn0).map(t => String(t).split('\n')[0].slice(0, 60)); G.morningNotes = [];
  const ev = window.__tmEval; let last = null, lastErr = null; try { last = JSON.parse(JSON.stringify(ev('DAYTX.log[DAYTX.log.length - 1] || null'))); } catch (e) { } try { lastErr = ev('typeof BP_LASTERR !== "undefined" && BP_LASTERR ? BP_LASTERR.msg : null'); } catch (e) { }
  return { said: [], notes, err, daytxLast: last, lastErr, inj: window.__a2inj || null, mode: N.ci4Mode === undefined ? '(無し)' : N.ci4Mode, answered: [] }; }, !!inject);
// 「プレーの設定」を開く（待たずに呼ぶ）。pick を記録する
const openOpt = p => p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.ui(); window.__a2pick = []; const prev = sc.pick;
  sc.pick = function (title, items, o) { window.__a2pick.push({ title, items: (items || []).map(x => [x.label, x.right == null ? null : String(x.right)]), note: o && o.note }); return prev.apply(this, arguments); };
  window.__a2opt = ev('gOptMenu')(sc, ev('CUR_N')); window.__a2opt.then(() => { sc.pick = prev; window.__a2optDone = 1; }, e => { sc.pick = prev; window.__a2optErr = String(e && e.message || e); }); return true; });
const picks = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__a2pick || [])));
const answer = (p, k) => p.evaluate(k => { const sc = window.__game.ui(), m = sc.modal; if (!m) return false; sc.modal = null; try { m.res(k); } catch (e) { } return true; }, k);
(async () => {
  // ================= A2-T10：知らないモード =================
  for (const w of widths) {
    const vp = { width: w, height: w === 320 ? 568 : 844 }, b = await chromium.launch(); const { p, errs } = await open(b, vp, withMode('ci4-x'));
    const day0 = await p.evaluate(() => window.__game.state.day), v = await nextDay(p, false), shown = await waitModal(p, CI4T);
    await p.waitForTimeout(400); const f1 = path.join(outDir, `a2t10_stop_${w}.png`); await p.screenshot({ path: f1 }); R.shots.push(path.basename(f1));
    const day1 = await p.evaluate(() => window.__game.state.day);
    C(`A2-T10a[${w}]`, `知らないモード（ci4-x）のセーブで「次の日へ」：日付が進まない、窓の題名が「${CI4T}」、BP_LASTERR の文が「CI4_MODE：」で始まる、DAYTX の記録の最後が ci4 の印つき（縦 ${w}、写真）`,
      day1 === day0 && !!shown && typeof v.lastErr === 'string' && v.lastErr.startsWith('CI4_MODE：') && !!(v.daytxLast && v.daytxLast.ci4 === true && v.daytxLast.kind === 'stop'),
      { day: [day0, day1], shown, said: v.said, lastErr: v.lastErr && v.lastErr.slice(0, 120), daytxLast: v.daytxLast, err: v.err, file: path.basename(f1) });
    await clearModals(p);
    await openOpt(p); const m1 = await waitModal(p, CI4PICK); await p.waitForTimeout(400); const f2 = path.join(outDir, `a2t10_pick_${w}.png`); await p.screenshot({ path: f2 }); R.shots.push(path.basename(f2));
    const pk1 = await picks(p); await answer(p, 0); const m2 = await waitModal(p, 'プレーの設定'); await p.waitForTimeout(400); const f3 = path.join(outDir, `a2t10_opt_${w}.png`); await p.screenshot({ path: f3 }); R.shots.push(path.basename(f3));
    const pk2 = await picks(p), modeAfter = await p.evaluate(() => { const N = window.__game.state.npb; return N.ci4Mode === undefined ? '(無し)' : N.ci4Mode; });
    await answer(p, -1); await p.waitForTimeout(600); await clearModals(p);
    const d2 = await p.evaluate(() => window.__game.state.day), v2 = await dayOnly(p, false); await p.waitForTimeout(800); await clearModals(p); const d3 = await p.evaluate(() => window.__game.state.day);
    const first = pk2[0] || {}, opt = pk2.find(x => x.title === 'プレーの設定') || {};
    R.data['t10_' + w] = { pick: first, opt };
    C(`A2-T10b[${w}]`, `「プレーの設定」を開くと、先に「${CI4PICK}」の選択（2つ：legacy にもどす・そのまま）が出る。「legacy にもどす」で ci4Mode が無くなり、続けて「プレーの設定」が出る（題名・項目・右の値の比べは列の台本で O57zf1 と）。そのあと1日の処理（「次の日へ」が1日ごとに呼ぶ G.soloNextDay）で日付が1日進む（縦 ${w}、写真）`,
      !!m1 && first.title === CI4PICK && JSON.stringify((first.items || []).map(x => x[0])) === JSON.stringify(['legacy にもどす', 'そのまま']) && !!m2 && opt.title === 'プレーの設定' && modeAfter === '(無し)' && d3 === d2 + 1,
      { pick: first, optTitle: opt.title, optNote: opt.note, modeAfter, day: [d2, d3], next: { how: 'G.soloNextDay', notes: v2.notes, err: v2.err, daytxLast: v2.daytxLast }, files: [path.basename(f2), path.basename(f3)], errs: errs.slice(0, 3) });
    await b.close();
  }
  // legacy・shadow のセーブでは、この選択は出ない
  { const b = await chromium.launch(), out = [];
    for (const m of ['legacy', 'shadow']) { const { p, errs } = await open(b, { width: 390, height: 844 }, withMode(m)); await openOpt(p); const mm = await waitModal(p, 'プレーの設定'); const pk = await picks(p); await answer(p, -1); out.push({ mode: m, first: pk[0] && pk[0].title, shown: !!mm, n: pk.length, errs: errs.slice(0, 3) }); await p.context().close(); }
    C('A2-T10c', `legacy・shadow のセーブで「プレーの設定」を開くと、最初の選択が「プレーの設定」（「${CI4PICK}」は出ない）`, out.every(o => o.first === 'プレーの設定' && o.shown), out); await b.close(); }
  // ================= A2-T8(f)：1日の取り消し =================
  { const b = await chromium.launch(); const { p, errs } = await open(b, { width: 390, height: 844 }, withMode('shadow'));
    const v0 = await dayOnly(p, false); await p.waitForTimeout(600); await clearModals(p);
    const P0 = await readAll(p), day0 = await p.evaluate(() => window.__game.state.day);
    const v1 = await dayOnly(p, true); await p.waitForTimeout(800); const shown = null; await clearModals(p);
    const P1 = await readAll(p), day1 = await p.evaluate(() => window.__game.state.day);
    R.data.t8f = { how: 'G.soloNextDay', first: { notes: v0.notes, err: v0.err }, inj: v1.inj, daytxLast: v1.daytxLast, notes1: v1.notes };
    if (P0.total === 0) C('A2-T8f', 'ブラウザの1日の取り消しで記録がもどる', 'UNV', { why: '最初の1日で shadow の記録ができなかった', first: v0, errs });
    else C('A2-T8f', 'ブラウザ：1日の取り消し（二軍の処理を1回だけ投げるように包む）のあと、記録（CI4SH_API.read の全部のページ）と要約が取り消しの前と同じで、日付が進んでいない。投げた時には、その日の試合の記録が足されていた',
      v1.inj && v1.inj.threw === 1 && v1.inj.recsAtThrow > P0.total && JSON.stringify(P0) === JSON.stringify(P1) && day1 === day0,
      { total: [P0.total, P1.total], recsAtThrow: v1.inj && v1.inj.recsAtThrow, n: [P0.summary.n, P1.summary.n], same: JSON.stringify(P0) === JSON.stringify(P1), day: [day0, day1], notes: v1.notes, daytxLast: v1.daytxLast, err: v1.err, errs: errs.slice(0, 3) });
    await b.close(); }
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put();
  console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
