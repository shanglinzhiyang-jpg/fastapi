// 捕手リードの責任分析（O41）
// node off_cres.js <O40 headlessDir> <O41 headlessDir> <O41 html> <workDir> <out.json> [shotDir]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [h40, h41, html41, wdir, outF, shot] = process.argv.slice(2);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, ok ? 'PASS' : 'FAIL', JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const res = H => { const N = H._N(), S = N.S; return hash([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.k, e.s, e.ls, e.w, e.l, e.sv]), N.hrp && N.hrp.y, S.apa, N.trk, N.fanv]); };
const DAYS = 20;
(async () => {
  const A = require(path.resolve(h40) + '/headless-api.js'), Bm = require(path.resolve(h41) + '/headless-api.js');
  // ---- 1. 試合の結果は変わらない（O40 と O41 で同じ） ----
  const X = new A.DotHeadless({ seed: 7 }), Y = new Bm.DotHeadless({ seed: 7 });
  X.newSeason({ team: 'T', year: 1995, luckyZone: true }); Y.newSeason({ team: 'T', year: 1995, luckyZone: true });
  for (let i = 0; i < DAYS; i++) { X._day(); Y._day(); }
  rec('CRES-SAME', res(X) === res(Y), { note: `同じ種・同じ新しいシーズンで${DAYS}日。順位・成績・試合記録・本塁打・分析・間合いの記録が O40 と同じ（記録を足しても試合は変わらない）`, o40: res(X), o41: res(Y) });
  const N = Y._N(), S = N.S, Cr = S.cres || { c: {} }, cs = Object.values(Cr.c);
  // ---- 2. 数えもれがない ----
  const sum = k => cs.reduce((a, c) => a + (Number(c[k]) || 0), 0);
  const hp = N.hrp && N.hrp.pc && N.hrp.pc[String(S.y)] ? N.hrp.pc[String(S.y)] : null; let hpN = 0; if (hp && hp.p) for (const v of Object.values(hp.p)) hpN += Number(v && v.n) || 0;
  let bf = 0; for (const a of Object.values(S.ps || {})) bf += Number(a && a[15]) || 0;
  const nP = sum('n'), nPA = sum('pa'), nSkip = sum('skip');
  rec('CRES-COVER', cs.length >= 24 && nP > 0 && Math.abs(nPA - bf) <= bf * 0.03 && nSkip <= nPA * 0.03 && (!hpN || Math.abs(nP - hpN) <= hpN * 0.03), { note: '全球団の捕手を記録。打席の数＝対戦打者（±3%：投球のない敬遠・特別な打席をのぞく）。判定できなかった打席は3%以下。球数＝本塁打の記録の全投球（±3%）', catchers: cs.length, pitches: nP, allPitches: hpN || null, pa: nPA, battersFaced: bf, skipped: nSkip });
  // ---- 3. 分け方が合う（5つの和＝打席の結果の見こみ − 最初のいちばん良い見こみ） ----
  let netSum = 0, tot = 0; for (const c of cs) { netSum += c.net.reduce((a, b) => a + b, 0); tot += Number(c.tot) || 0; }
  rec('CRES-SUM', Math.abs(netSum - tot) <= 0.01 + Math.abs(tot) * 1e-3, { note: '捕手の要求・投手の選択・投手の制球・打者と運・ベンチの和が、打席の結果の失点の見こみ − 打席の最初のいちばん良い見こみ に一致（四捨五入の差だけ）', netSum: +netSum.toFixed(4), total: +tot.toFixed(4) });
  // ---- 4. 責任の割合（推定）：合計100%・捕手を単純に責めない ----
  const rep = Y.ev('cresReport')(N, null, 50), L = rep.league, rs = L.responsibility || [];
  const okSum = rep.rows.every(r => !r.responsibility || Math.abs(r.responsibility.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  const big = rs.indexOf(Math.max(...rs));
  rec('CRES-RESP', rs.length === 6 && okSum && rs[0] > 0 && rs[0] < 0.5 && big === 3, { note: '打たれた打席（安打・四死球・失策）で、悪くした分の割合の合計は100%。リーグ全体で、捕手の要求の割合は半分未満で、いちばん大きいのは打者と運（打たれた＝捕手が悪いとはしない）', league: rs.map(v => +(v * 100).toFixed(1)), badPA: L.badPA, rows: rep.rows.length });
  // ---- 5. 捕手別防御率と LR ----
  const eraOk = rep.rows.filter(r => r.era != null).every(r => { const a = S.apa.c[r.id]; return Math.abs(r.era - Math.round(a.er * 27 / a.outs * 100) / 100) < 1e-9; });
  const avg = Y.ev('cresLgAvg')(Cr); let lrSum = 0; for (const c of cs) lrSum += Y.ev('cresLR')(c, avg);
  rec('CRES-ERA-LR', eraOk && rep.rows.some(r => r.era != null) && Math.abs(lrSum) < 0.05, { note: '捕手別防御率＝守っていた間の自責点×27÷アウト（O38 の記録）。LR は同じカウントのリーグ平均とくらべた値なので、全部の捕手の和はほぼ0', lrSum: +lrSum.toFixed(4), sample: rep.rows.slice(0, 3).map(r => ({ name: r.name, era: r.era, lr: r.lr, asRequested: r.asRequested, disagree: r.disagree, putaway: r.putaway, predictability: r.predictability })) });
  // ---- 6. 決まった値（2回やって同じ）・セーブして読みこんでも残る ----
  const Z = new Bm.DotHeadless({ seed: 7 }); Z.newSeason({ team: 'T', year: 1995, luckyZone: true }); for (let i = 0; i < DAYS; i++) Z._day();
  const sv = path.join(wdir, 'cres.json'); Y.exportSave(sv); const W = new Bm.DotHeadless({ seed: 7 }); W.loadSave(sv);
  rec('CRES-DET', hash(Z._N().S.cres) === hash(S.cres) && hash(W._N().S.cres) === hash(S.cres), { note: '同じ種・同じ進め方なら毎回同じ。セーブして読みこんでも記録は同じ（セーブに入る）', a: hash(S.cres), b: hash(Z._N().S.cres), loaded: hash(W._N().S.cres) });
  // ---- 7. ヘッドレスの命令 ----
  const ca = await Y.run({ command: 'getCatcherAnalysis', args: { team: 'T' } }), OL = new Bm.DotHeadless({ seed: 7, enginePath: path.resolve(h40, 'engine.js') }); OL.newSeason({ team: 'T', year: 1995 }); const old = await OL.run({ command: 'getCatcherAnalysis', args: {} });
  const c0 = (ca.catchers || [])[0];
  rec('CRES-HL', ca.ok && !!c0 && ca.estimated === true && Array.isArray(c0.responsibility) && Array.isArray(c0.pairs) && Array.isArray(c0.counts) && !old.ok && old.error && old.error.code === 'NOT_AVAILABLE', { note: 'getCatcherAnalysis：捕手ごとの指標・責任の割合（推定）・投手との組み合わせ・カウント別の要求。O41 の命令で O40 のエンジンを動かすと NOT_AVAILABLE', catcher: c0 ? { name: c0.name, pitches: c0.pitches, era: c0.era, lr: c0.lr, responsibility: c0.responsibility && c0.responsibility.map(v => +(v * 100).toFixed(1)), pairs: c0.pairs.length, counts: c0.counts.length } : null, old: old.error });
  // ---- 8. 画面（ブラウザ） ----
  const bsave = path.join(wdir, 'browser.json'); Y.exportBrowserSave(bsave);
  const { boot } = require('./lib'); const B = await boot(html41, { seed: 57 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const j = fs.readFileSync(bsave, 'utf8'); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300);
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = ev('CUR_N'); ev('finalCenter')(sc, N); const W = () => new Promise(r => setTimeout(r, 400)); await W(); const d = document.querySelector('#npb-ai-strategy'); const out = {};
    const b = d.querySelector('#apg-cres'); if (!b) return { card: false }; b.click(); await W();
    const read = () => { const tbs = [...d.querySelectorAll('main table')]; return { title: d.querySelector('h1').textContent, tables: tbs.length, rows: tbs.map(t => t.querySelectorAll('tbody tr').length), first: tbs[0] ? [...tbs[0].querySelectorAll('tbody tr')].slice(0, 3).map(tr => [...tr.children].map(td => td.textContent)) : null, resp: tbs[2] ? [...tbs[2].querySelectorAll('tbody tr')].slice(0, 2).map(tr => [...tr.children].map(td => td.textContent)) : null, over: [...d.querySelectorAll('main .aiui-tbl')].filter(w => w.scrollWidth > w.clientWidth + 2).length, sels: [...d.querySelectorAll('main select')].length }; };
    out.card = true; out.a = read();
    const sel = [...d.querySelectorAll('main select')][1]; if (sel && sel.options.length > 1) { sel.value = sel.options[1].value; sel.dispatchEvent(new Event('change')); await W(); out.b = read(); out.second = sel.options[1].textContent; }
    return out; });
  rec('CRES-UI', ui.card && ui.a.tables >= 6 && ui.a.rows[0] >= 2 && ui.a.rows.every(n => n >= 1) && ui.a.over === 0 && (!ui.b || (ui.b.tables >= 6 && ui.b.over === 0)), { note: 'AI戦略に「捕手リードの責任」のカード。捕手の比較・責任の割合（推定）・サインと実行・投手との組み合わせ・カウント別の要求の表。捕手を選びかえられる。表は画面の幅に収まる', ...ui });
  if (shot && ui.card) { await B.p.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy'); d.querySelector('header>button').click(); await new Promise(r => setTimeout(r, 300)); d.querySelector('header>button').click(); await new Promise(r => setTimeout(r, 300)); const b = d.querySelector('#apg-cres'); if (b) b.click(); await new Promise(r => setTimeout(r, 400)); });
    const h = await B.p.evaluate(() => document.querySelector('#npb-ai-strategy main').scrollHeight); await B.p.setViewportSize({ width: 390, height: Math.min(7000, h + 220) }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: path.join(shot, 'cres_catcher.png') }); }
  rec('CRES-PAGE-ERR', B.errs.length === 0, B.errs.slice(0, 3));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
