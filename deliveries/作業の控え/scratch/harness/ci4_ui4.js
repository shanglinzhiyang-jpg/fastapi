// CI4 第2段.2a E-T8（ブラウザ）：ci4_ui3.js の写しに、分析タブの表の左の列の短い名前（6字まで。形成中の印を除く）が2行以上に折れていないかの検査（R.data.nm・検査 E-T8）を足した。
//   数える所：縦 390・360・320 の plog（守備球団別・捕手別・投手別で「ほかの行も出す」のあと）・bat（捕手・投手で「ほかの行も出す」のあと）・aud・dict（開いたあと）。読むだけ。
//   元の検査（P-1・U-1a・U-1b・ERR・D-T9）・写真・書き出し（R.data.dump）は ci4_ui3.js と同じ。書いた時刻はファイルの保存の時刻を見ること。
// CI4 第2段.1 D-T10（独立した審査）の表のための道具：ci4_ui2.js の写しに、U-1 の写真のあと（D-T9 の前）、同じ画面の状態で、分析タブの CI4 の欄が使う値を書き出す（R.data.dump）。読むだけ。
//   ゲームの処理・画面は変えない。元の検査（P-1・D-T9・U-1・ERR）と写真は ci4_ui2.js と同じ（この道具の P-1 は再測定に使わない）。書いた時刻はファイルの保存の時刻を見ること。
// CI4 第2段.1 D-T9（ブラウザ）：ci4_ui.js（第1段 U-1・P-1）の写しに、次を足した。元の検査（P-1・U-1a・U-1b・ERR）と写真は同じ。書いた時刻はファイルの保存の時刻を見ること。
//   ・環境変数 CI4_DAYS（日数）：セーブを読んだあと、自分の球団の試合を G.soloNextDay() で進める（判断のときの事実がある理由を作るため。state_hash.js と同じ進め方）
//   ・D-T9：縦 390・360・320 で、(a) 監査の欄にヘッドレスモードへの案内の文が無い、(b)「ほかのN行も出す」で残りの行が出る（中央：投手別、首振り：投手）、
//     (c) 右の列に形成中の印がある行は、左の列にも印がある、(d) まだ使われていない規則の一覧がその場で出る、(e) 判断のときの事実の数の注がある。開いたあとの写真も撮る
// 元：CI4 第1段 U-1・P-1（ブラウザ）：AI戦略の配球分析に足した「配球の監査」の欄
// node ci4_ui.js <html(CI4 あり)> <save.json（ヘッドレスのセーブ）> <out.json> <shotDir>
//  P-1  欄を開く時間：1回目（その欄を初めて開く）500 ms 以下・2回目以降（開いたまま画面を開きなおす＝描きなおし）100 ms 以下
//  U-1  縦 390・360・320 の写真（dpr 2）と、DOM の検査（横にはみ出さない・切れた文字・いちばん小さい文字）
//  ERR  画面のエラーなし
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [file, saveF, outF, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const R = { checks: [], data: {} }; const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
(async () => {
  const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), stJ = JSON.stringify(save.state || save);
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const P = await ctx.newPage(); const errs = [];
  P.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600))); P.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await P.addInitScript(() => { let x = 12345; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await P.waitForTimeout(1200);
  await P.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await P.waitForTimeout(300);
  const DAYS = +(process.env.CI4_DAYS || 0); R.data.days = [];
  for (let d = 0; d < DAYS; d++) R.data.days.push(await P.evaluate(() => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; const N2 = window.__game.state.npb; let c = null; try { c = window.__tmEval('ci4DeepCtl')({}); } catch (e) { c = String(e); } return { recent: ((N2.S.ai1035 && N2.S.ai1035.recent) || []).map(g => (g.rows || []).length), deep: c }; }));
  console.log('days', JSON.stringify(R.data.days));
  const W = ms => P.waitForTimeout(ms || 250);
  // 時間を測る包み（画面の外から。ゲームの処理は変えない）
  await P.evaluate(() => { window.__ci4t = { plog: [], ai: [] }; window.__tmEval('(() => { const a = ci4PlogSection, c = ci4AiSection; ci4PlogSection = function () { const t = performance.now(); try { return a.apply(this, arguments); } finally { window.__ci4t.plog.push(performance.now() - t); } }; ci4AiSection = function () { const t = performance.now(); try { return c.apply(this, arguments); } finally { window.__ci4t.ai.push(performance.now() - t); } }; })()'); });
  const open = () => P.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  const card = t => P.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const b = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (b) b.click(); return !!b; }, t);
  const back = () => P.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click());
  const src = v => P.evaluate(async v => { const bs = [...document.querySelectorAll('#npb-ai-strategy main>.zpl-src button')]; const b = bs.find(x => x.dataset.v === v); if (b) b.click(); await new Promise(r => setTimeout(r, 300)); return !!b; }, v);
  // 欄を開く：ontoggle（ゲームの描画）のあとに走る聞き手で、開いてから描き終わるまでを測る
  const toggle = (id, on) => P.evaluate(async ([id, on]) => { const det = document.querySelector(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); if (!det) return null; if (det.open === on) return { ms: 0, same: true };
    const t0 = performance.now(); const p = new Promise(r => det.addEventListener('toggle', () => r(performance.now() - t0), { once: true })); det.open = on; const ms = await p; return { ms, rows: det.querySelectorAll('tr').length, kids: det.querySelector('.ci4-body').childElementCount }; }, [id, on]);
  const domCheck = id => P.evaluate(id => { const det = document.querySelector(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); if (!det) return null; const out = { clipped: [], minFont: 99, minFontEx: null, docOverflow: document.documentElement.scrollWidth - window.innerWidth, dlgOverflow: 0 };
    const dlg = document.querySelector('#npb-ai-strategy main'); out.dlgOverflow = dlg.scrollWidth - dlg.clientWidth;
    const scroller = el => { for (let p = el; p && p !== det; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX)) return true; } return false; };
    for (const el of det.querySelectorAll('*')) { const s = getComputedStyle(el); if (el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) { const f = parseFloat(s.fontSize); if (f < out.minFont) { out.minFont = f; out.minFontEx = (el.className || el.tagName) + '：' + el.textContent.trim().slice(0, 30); } }
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !/(auto|scroll)/.test(s.overflowX) && s.display !== 'inline' && !scroller(el.parentElement || el)) out.clipped.push((el.className || el.tagName) + '：' + el.textContent.trim().slice(0, 30) + ` (${el.scrollWidth}>${el.clientWidth})`); }
    const r = det.getBoundingClientRect(); out.detRight = Math.round(r.right); out.vw = window.innerWidth; out.clipped = out.clipped.slice(0, 12); return out; }, id);
  // E-T8：左の列のセル（形成中の印 .ci4-form の中を除く文字）が 1〜6 字なら、その文字の行の数（文字の矩形の上の位置の数）を数える
  const nameCheck = id => P.evaluate(id => { const det = document.querySelector(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); if (!det) return null; const out = { n: 0, split: 0, ex: [] };
    for (const tr of det.querySelectorAll('tbody tr')) { const td = tr.children[0]; if (!td) continue; const tn = []; const walk = el => { for (const c of el.childNodes) { if (c.nodeType === 3) { if (c.textContent.trim()) tn.push(c); } else if (c.nodeType === 1 && !c.classList.contains('ci4-form')) walk(c); } }; walk(td);
      const txt = tn.map(x => x.textContent).join('').trim(), len = Array.from(txt).length; if (!len || len > 6) continue; out.n++; const tops = [];
      for (const x of tn) { const r = document.createRange(); r.selectNodeContents(x); for (const q of r.getClientRects()) { if (q.width < 1) continue; if (!tops.some(t => Math.abs(t - q.top) < 3)) tops.push(q.top); } }
      if (tops.length >= 2) { out.split++; if (out.ex.length < 8) out.ex.push(txt + '（' + tops.length + '行）'); } }
    return out; }, id);
  const nm = {}; R.data.nm = nm;
  const shotDet = async (id, name, w) => { const h = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); d.style.height = 'auto'; return Math.max(m.scrollHeight, d.scrollHeight) + 160; }); await P.setViewportSize({ width: w, height: Math.min(12000, h) }); await W(250);
    const loc = P.locator(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); await loc.screenshot({ path: `${dir}/${name}.png` }); await P.setViewportSize({ width: w, height: 844 }); await P.evaluate(() => { document.querySelector('#npb-ai-strategy').style.height = ''; }); };
  // ---- P-1：1回目と2回目以降 ----
  await open(); await card('配球分析'); await W(400);
  const p1 = {}; p1.plogFirst = await toggle('plog', true); await W(200);
  await back(); await W(200); await P.evaluate(() => { window.__ci4t.plog.length = 0; }); await card('配球分析'); await W(400); p1.plogRedraw = await P.evaluate(() => window.__ci4t.plog.slice());
  await card('配球分析'); await W(200);
  await src('ai'); p1.batFirst = await toggle('bat', true); p1.audFirst = await toggle('aud', true); p1.dictFirst = await toggle('dict', true);
  await src('all'); await src('ai'); await P.evaluate(() => { window.__ci4t.ai.length = 0; }); await back(); await W(200); await card('配球分析'); await W(400); await src('ai'); p1.aiRedraw = await P.evaluate(() => window.__ci4t.ai.slice());
  R.data.p1 = p1;
  const firsts = [p1.plogFirst, p1.batFirst, p1.audFirst, p1.dictFirst].map(x => x && x.ms), redraws = [...(p1.plogRedraw || []), ...(p1.aiRedraw || [])];
  C('P-1', '欄を開く時間：1回目 500 ms 以下・2回目以降（開いたまま画面を開きなおす）100 ms 以下', firsts.every(x => x != null && x <= 500) && redraws.length > 0 && redraws.every(x => x <= 100), { firsts: firsts.map(x => x && Math.round(x)), redraws: redraws.map(Math.round), rows: [p1.plogFirst, p1.batFirst, p1.audFirst, p1.dictFirst].map(x => x && x.rows) });
  // ---- U-1：写真と DOM の検査（すべての欄を開いたまま） ----
  const u = {};
  for (const w of [390, 360, 320]) {
    await P.setViewportSize({ width: w, height: 844 }); await open(); await card('配球分析'); await W(400);
    await src('all'); u[w + ':plog'] = await domCheck('plog'); nm[w + ':plog_team'] = await nameCheck('plog'); await shotDet('plog', `ci4_plog_${w}`, w);
    // C3 の分け方を「捕手」にした回も
    await P.evaluate(async () => { const s = [...document.querySelectorAll('#npb-ai-strategy .ci4-det[data-ci4="plog"] select')][0]; if (s) { s.value = 'c'; s.dispatchEvent(new Event('change', { bubbles: true })); } await new Promise(r => setTimeout(r, 300)); });
    u[w + ':plog_c'] = await domCheck('plog'); nm[w + ':plog_c'] = await nameCheck('plog'); if (w === 390) await shotDet('plog', `ci4_plog_by_c_${w}`, w);
    await src('ai'); for (const id of ['bat', 'aud', 'dict']) { u[w + ':' + id] = await domCheck(id); nm[w + ':' + id + (id === 'bat' ? '_C' : '')] = await nameCheck(id); await shotDet(id, `ci4_${id}_${w}`, w); }
  }
  R.data.u1 = u;
  // ---- ci4_ui3：審査の表のための書き出し（U-1 の写真と同じ状態。読むだけ。関数が無い版では、その部分だけ err を書く）----
  R.data.dump = await P.evaluate(() => window.__tmEval(`(() => { const N = window.__game.state.npb, out = {}; const T = (k, f) => { try { out[k] = f(); } catch (e) { out[k] = { err: String(e && e.message || e) }; } };
    const cell = r => !r || !r.n ? null : { k: r.k, n: r.n, rate: Math.round(r.rate * 1000) / 10 };
    T('audit', () => { const A = ci4Audit(N, {}); return { v: A.v, games: A.games, rows: A.rows, reasons: A.reasons, scope: A.scope, deep: A.deep || null,
      checks: A.checks.map(c => ({ label: c.label, n: c.n, fail: c.fail, skip: c.skip, ex: (c.ex || []).map(x => (x.text || (x.code ? ci4RuleJp(x.code) : '')) + '（' + ci4WhyJp(x.why) + '。' + ci4RowJp(x.row) + '）') })),
      conds: A.conds.filter(c => c.n + c.skip + (+c.deep || 0) > 0).map(c => ({ jp: ci4CondJp(c.cond), n: c.n, fail: c.fail, deep: c.deep, deepFail: c.deepFail, diff: c.diff, skip: c.skip })) }; });
    T('battery', () => { const o = {}; for (const k of ['C', 'P', 'X', 'T']) { const B = ci4Battery(N, k); o[k] = { min: B.min, total: B.rows.length, rows: B.rows.map(r => ({ who: ci4Who(N, k, r.id), n: r.n, shake: cell(r.shake), noShake: cell(r.noShake), agreedZone: cell(r.agreedZone), reqTZ: cell(r.reqTZ), reqZ: cell(r.reqZ), forming: !!r.forming })) }; } return o; });
    T('center', () => { const ys = plogYears(N), y = ys.includes(PLOG_ST.y) ? PLOG_ST.y : ys[0], C = plogCols(N, y), f0 = PLOG_ST.f || {}, f = {}; for (const k of ['team', 'c', 'p']) if (f0[k]) f[k] = f0[k];
      const o = { y, f }; for (const by of ['team', 'c', 'p', 'count']) { const R = ci4Center(C, f, by); o[by] = { min: by === 'count' ? CI4_MIN.count : CI4_MIN.pitch, total: R.rows.length,
        all: { n: R.all.n, req: cell(R.all.req), actual: cell(R.all.actual) }, rows: R.rows.map(r => ({ who: ci4Who(N, by === 'team' ? 'T' : by, r.key), n: r.n, req: cell(r.req), actual: cell(r.actual), offToCenter: cell(r.offToCenter), centerMissed: cell(r.centerMissed), threeBallWalk: cell(r.threeBallWalk), forming: !!r.forming })) }; } return o; });
    T('dict', () => { const book = N.S.ai1035, D = ci4DictStats(FINAL_RULES), F = ci4DictFire(FINAL_RULES, book); return { rules: D.rules, templates: D.templates, firedRules: F.firedRules, firedTemplates: F.firedTemplates, games: F.games, uses: F.uses,
      top: F.top.map(t => ({ rule: ci4RuleJp(t.code), n: t.n })), unfired: F.unfired.map(u => ({ rule: ci4RuleJp(u.code), phase: u.phase === 'agreement' ? '合意' : '要求' })) }; });
    return out; })()`));
  console.log('dump', Object.fromEntries(Object.entries(R.data.dump).map(([k, v]) => [k, v && v.err ? 'ERR ' + v.err : 'ok'])));
  fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  // ---- D-T9 ----
  const det9 = (id, sel) => P.evaluate(async ([id, sel]) => { const q = () => document.querySelector(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); let det = q(); if (!det) return null;
    const cnt = () => { let fr = 0, fl = 0; for (const tr of det.querySelectorAll('tbody tr')) { const td = tr.children; if (!td.length) continue; const right = td.length > 1 && td[td.length - 1].querySelector('.ci4-form'), left = td[0].querySelector('.ci4-form'); if (right) { fr++; if (left) fl++; } } return [fr, fl]; };
    const out = { headless: /ヘッドレス/.test(det.textContent), rows0: det.querySelectorAll('tbody tr').length, form0: cnt(), deepNote: (det.textContent.match(/判断のときの事実がある理由：[0-9,]+件/) || [null])[0] };
    const btns = [...det.querySelectorAll('button.ci4-more')]; out.btn = btns.map(b => b.textContent); const b = btns.find(x => !sel || x.textContent.includes(sel));
    if (b) { b.click(); await new Promise(r => setTimeout(r, 350)); det = q(); out.clicked = b.textContent; out.rows1 = det.querySelectorAll('tbody tr').length; out.form1 = cnt(); out.headless1 = /ヘッドレス/.test(det.textContent); out.btnAfter = [...det.querySelectorAll('button.ci4-more')].map(x => x.textContent); }
    return out; }, [id, sel || null]);
  const sel9 = (id, v) => P.evaluate(async ([id, v]) => { const s = [...document.querySelectorAll(`#npb-ai-strategy .ci4-det[data-ci4="${id}"] select`)][0]; if (s) { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); } await new Promise(r => setTimeout(r, 350)); return !!s; }, [id, v]);
  const d9 = {};
  for (const w of [390, 360, 320]) {
    await P.setViewportSize({ width: w, height: 844 }); await open(); await card('配球分析'); await W(400); const o = d9[w] = {};
    await src('all'); await sel9('plog', 'p'); o.plog = await det9('plog', 'ほかの'); nm[w + ':plog_p_more'] = await nameCheck('plog'); await shotDet('plog', `ci4_plog_by_p_more_${w}`, w); o.plogBack = await det9('plog', 'だけにする'); await sel9('plog', 'team');
    await src('ai'); await sel9('bat', 'P'); o.bat = await det9('bat', 'ほかの'); nm[w + ':bat_P_more'] = await nameCheck('bat'); await shotDet('bat', `ci4_bat_P_more_${w}`, w); o.batBack = await det9('bat', 'だけにする'); await sel9('bat', 'C');
    o.aud = await det9('aud', 'ほかの'); nm[w + ':aud_more'] = await nameCheck('aud'); await shotDet('aud', `ci4_aud_more_${w}`, w); o.audBack = await det9('aud', 'だけにする');
    o.dict = await det9('dict', '一覧を出す'); nm[w + ':dict_more'] = await nameCheck('dict'); await shotDet('dict', `ci4_dict_more_${w}`, w); o.dictBack = await det9('dict', '閉じる');
  }
  R.data.d9 = d9;
  const ok9 = Object.values(d9).every(o => o.plog && o.bat && o.aud && o.dict
    && ![o.plog, o.bat, o.aud, o.dict].some(x => x.headless || x.headless1)
    && o.plog.clicked && o.plog.rows1 > o.plog.rows0 && o.bat.clicked && o.bat.rows1 > o.bat.rows0
    && [o.plog.form0, o.plog.form1, o.bat.form0, o.bat.form1].every(f => f && f[0] === f[1])
    && o.dict.clicked && o.dict.rows1 > o.dict.rows0 && !!o.aud.deepNote && (DAYS === 0 || !/：0件/.test(o.aud.deepNote)));
  C('D-T9', '縦 390・360・320：ヘッドレスモードへの案内の文が無い。「ほかのN行も出す」で残りの行が出る（中央・投手別、首振り・投手）。形成中の行は左の列にも印。まだ使われていない規則の一覧が出る。判断のときの事実の数の注がある', ok9,
    Object.fromEntries(Object.entries(d9).map(([w, o]) => [w, { plog: o.plog && [o.plog.rows0, o.plog.rows1, o.plog.form0, o.plog.form1, o.plog.clicked], bat: o.bat && [o.bat.rows0, o.bat.rows1, o.bat.form0, o.bat.form1, o.bat.clicked], aud: o.aud && [o.aud.btn, o.aud.deepNote, o.aud.rows0, o.aud.rows1], dict: o.dict && [o.dict.rows0, o.dict.rows1], headless: o.plog && [o.plog.headless, o.bat.headless, o.aud.headless, o.dict.headless] }])));
  const bad = Object.entries(u).filter(([, x]) => !x || x.docOverflow > 0 || x.clipped.length > 0 || x.detRight > x.vw);
  { const ks = Object.keys(nm), tot = ks.reduce((a, k) => a + (nm[k] ? nm[k].split : 0), 0), miss = ks.filter(k => !nm[k]);
    C('E-T8', '縦 390・360・320、plog（守備球団別・捕手別・投手別）・bat（捕手・投手）・aud・dict：左の列の 6 字までの名前（形成中の印を除く）で、2行以上に折れたものが 0', tot === 0 && miss.length === 0 && ks.length === 27,
      { split: tot, keys: ks.length, missing: miss, per: Object.fromEntries(ks.map(k => [k, nm[k] && [nm[k].n, nm[k].split, nm[k].ex]])) }); }
  C('U-1a', '縦 390・360・320：画面が横にはみ出さない・切れた文字が無い（表は横に動かせる入れ物の中なら可）', bad.length === 0, { bad: bad.map(([k, x]) => [k, x && { doc: x.docOverflow, right: x.detRight, vw: x.vw, clipped: x.clipped }]) });
  C('U-1b', 'いちばん小さい文字の大きさ（記録だけ。判定は写真と審査で）', null, Object.fromEntries(Object.entries(u).map(([k, x]) => [k, x && [x.minFont, x.minFontEx]])));
  C('ERR', '画面のエラーなし', errs.length === 0, errs.slice(0, 5));
  await b.close(); const p = R.checks.filter(c => c.st === 'PASS').length, f = R.checks.filter(c => c.st === 'FAIL').length; R.summary = { pass: p, fail: f }; fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('SUMMARY pass', p, 'fail', f);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); process.exit(1); });
