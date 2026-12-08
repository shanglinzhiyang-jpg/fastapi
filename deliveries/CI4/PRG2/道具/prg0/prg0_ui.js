// CI4 PRG2 PRG-0：ブラウザの試験（計画 §6 の P2〔表示の入り切り〕・P9〔投げる前と投げたあと・再描画〕・P11〔ブラウザとヘッドレス〕・P13〔写真・1文字だけの行〕、§10 D1・D3・D5）。
// node prg0_ui.js <html> <headlessDir> <状態.json（ブラウザの形）> <outDir> <out.json> [--livems 900000]
//  ・3回の生中継（同じ状態・strict・同じ種の Math.random・同じ進め方：自分の守りは1球ずつ lvStep 'pitch'、攻めは 'pa'。球跡タブを開いたまま）：
//    A＝新しい文（既定）、B＝window.__PRG2_OFF（今までの文）、C＝A と同じで途中で写真を撮る（縦 412・390・360・320 × 短文・標準・詳細）。
//    A と B で、試合の記録（S.ai1035.recent のその試合の行の JSON）・状態のハッシュ・Math.random を引いた数が同じ（P2 の表示の入り切り）。A と C も同じ（写真で変わらない。参考）。
//  ・A で、球跡タブが呼んだ prg2LiveWhy を外から包んで（読むだけ）記録：投げる前（d＝V.leadCall）と投げたあと（t＝記録の行）。毎フレームの同じ球の答えが同じか（P9 の再描画）。
//    試合のあと、その試合の記録から作った文（prg2GameText。詳細ログの頁・ヘッドレスと同じ作り方）と、投げる前の文を全部の球で比べる（P9）。投げたあとの球跡タブの文（打席の最後の球）も比べる。
//    その試合の記録を <outDir>/live_game.json に書き、ヘッドレス（<headlessDir>）の prg2GameText と同じかを比べる（P11）。
//  ・C の写真の時に、球跡タブの理由の文を描いた fillText を記録し、1文字だけの行・省略（…）が無いかを見る（P13）。
//  ・A の試合のあと、AI戦略 →「配球記録」→ 詳細ログ → その試合 → 打席 → 一球 の頁を開き、理由の文が PRG2 の文で、切りかえのボタンがあり、押すと記録の文にもどる（D5）。縦 390・320 の写真。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = (() => { for (const t of ['playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const a = process.argv.slice(2), [html, hd, saveF, outDir, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 4 ? a[i + 1] : d; };
const LIVEMS = Number(opt('livems', 900000));
fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), hd: path.basename(path.resolve(hd)), shots: [], checks: [], data: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const base = (o => o.state || o)(JSON.parse(fs.readFileSync(saveF, 'utf8'))); base.npb.ci4Mode = 'strict'; const stJ = JSON.stringify(base);
const W = (p, ms) => p.waitForTimeout(ms), HOF = w => w === 320 ? 568 : w === 412 ? 915 : 844, sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const HASHSRC = 'const N = G.state.npb, S = N.S; return JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr])]);';
const shot = async (p, name) => { const f = path.join(outDir, name + '.png'); await p.screenshot({ path: f }); R.shots.push(path.basename(f)); return path.basename(f); };
const HOOK = `(() => { if (window.__pl) return; window.__pl = new Map(); window.__plCalls = 0; window.__plDiff = 0; const f = prg2LiveWhy;
  prg2LiveWhy = function (L, V, d, t) { const o = f.apply(this, arguments);
    try { window.__plCalls++; if (o && o !== L && o.prg2) { const ph = d ? 'b' : 'a', id = d && d.audit ? d.audit.id : t ? t.id : null, k = ph + '|' + id;
      const v = JSON.stringify(o.why.filter(w => w.prg2).map(w => [w.phase, w.prg2.meaningId, w.prg2.variantId, w.prg2.text, w.text]).sort()); const e = window.__pl.get(k);
      if (!e) window.__pl.set(k, { ph, id, v, n: 1, tier: V && V.N ? V.N.ai1035Text || null : null }); else { e.n++; if (e.v !== v && JSON.parse(e.v).map(x => x.slice(0, 4)).join() !== JSON.parse(v).map(x => x.slice(0, 4)).join()) window.__plDiff++; } } } catch (e) { }
    return o; }; })()`;
async function boot(b, vp, initOff) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(off => { let x = 1; window.__rcnt = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; if (off) window.__PRG2_OFF = true;
    try { localStorage.removeItem('dotnpb_prg2'); } catch (e) { } }, !!initOff);
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await W(p, 1200);
  await p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await W(p, 1500);
  for (let i = 0; i < 16; i++) { const m = await p.evaluate(() => { const sc = window.__game.ui(); return !!(sc && sc.modal); }); if (!m) break; await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await W(p, 400); }
  return { p, errs };
}
// 写真の時：理由の文を描いた fillText を記録して、1文字だけの行・省略を探す
async function linesOf(p, texts) {
  const L = await p.evaluate(async () => { const P = CanvasRenderingContext2D.prototype, f0 = P.fillText, rec = []; P.fillText = function (t) { try { rec.push(String(t)); } catch (e) { } return f0.apply(this, arguments); };
    const V = window.__lv; if (V) V.__dotDirty = 1; try { const D = V && V.__dot; if (D) for (const k of Object.keys(D)) delete D[k]; } catch (e) { }
    await new Promise(r => setTimeout(r, 700)); P.fillText = f0; return rec.slice(0, 30000); });
  const norm = x => String(x).replace(/\s+/g, ''), out = [];
  for (const T of texts) {
    const S = norm(T); let found = null;
    for (let i = 0; i < L.length && !found; i++) { const t0 = norm(L[i]); if (!t0) continue; let acc = '', run = [];
      for (let j = i; j < L.length && j < i + 14; j++) { const t = norm(L[j]); if (!t) continue; const cand = acc + t; if (!(S.startsWith(cand) || cand.endsWith(S) || (S.startsWith(cand.replace(/^(要求|合意)：/, ''))))) break; acc = cand; run.push(L[j]); if (acc === S || acc.replace(/^(要求|合意)：/, '') === S) { found = run; break; } } }
    const trunc = L.filter(x => /…$/.test(x) && S.startsWith(norm(x).replace(/…$/, '').replace(/^(要求|合意)：/, '').slice(0, 5))).slice(0, 2);
    out.push({ text: T, found: !!found, lines: found, one: found ? found.filter(x => norm(x).length < 2).length : null, trunc });
  }
  return { recorded: L.length, out };
}
async function liveRun(b, label, off, doShots) {
  const { p, errs } = await boot(b, { width: 390, height: 844 }, off);
  if (!off) await p.evaluate(src => window.__tmEval(src), HOOK);
  await p.evaluate(() => { window.__reseed('live'); const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lvP = ev('kmLiveRound')(sc, G, N); });
  await W(p, 2500);
  for (let k = 0; k < 10; k++) { const lv = await p.evaluate(() => !!window.__lv); const m = await p.evaluate(() => { const sc = window.__game.stack.at(-1); return sc.modal ? { t: String(sc.modal.title || ''), items: (sc.modal.items || []).map(x => String(x && (x.label || x.t || x))) } : null; });
    if (!m) { if (lv) break; await W(p, 1500); continue; }
    const idx = m.t === '試合前の作戦ボード' ? Math.max(0, m.items.findIndex(t => /試合開始/.test(t))) : 0; await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); await W(p, 1500); }
  const started = await p.evaluate(() => !!window.__lv); const L = { label, started, steps: 0, pit: 0, done: false, ms: 0, modals: 0, shots: null };
  const t0 = Date.now(); let shotDone = !doShots;
  while (started && Date.now() - t0 < LIVEMS) {
    const s = await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (!V) return { gone: 1 }; return { done: !!V.done, modal: !!sc.modal, side: V.cur ? V.cur.side : null, busy: !!V.busyPick, lc: !!V.leadCall, tab: V.tab }; });
    if (s.gone || s.done) { L.done = !!s.done; break; }
    if (s.modal) { L.modals++; await p.evaluate(() => { const sc = window.__game.stack.at(-1); try { sc.endModal(0); } catch (e) { sc.modal = null; } }); await W(p, 400); continue; }
    if (s.busy) { await W(p, 300); continue; }
    if (s.tab !== 'trk') await p.evaluate(() => { window.__lv.tab = 'trk'; });
    if (!shotDone && s.side === 'pit' && s.lc && L.pit >= 20) { shotDone = true; L.shots = await shotsAt(p); }
    await p.evaluate(side => { const V = window.__lv; const pr = window.__tmEval('lvStep')(V, side === 'pit' ? 'pitch' : 'pa'); if (pr && pr.catch) pr.catch(() => { }); }, s.side); L.steps++; if (s.side === 'pit') L.pit++;
    await W(p, s.side === 'pit' ? 380 : 500);
  }
  L.ms = Date.now() - t0;
  const fin = await p.evaluate(src => { const G = window.__game, N = G.state.npb, rec = (N.S.ai1035 && N.S.ai1035.recent) || [], g = rec[rec.length - 1] || null;
    return { key: g && g.key, rowsJ: g ? JSON.stringify(g.rows) : null, game: g ? JSON.parse(JSON.stringify({ key: g.key, rows: g.rows, flags: g.flags, tuning: g.tuning })) : null, my: N.mgr && N.mgr.team,
      hash: new Function('G', src)(G), rcnt: window.__rcnt }; }, HASHSRC);
  let pl = null; if (!off) pl = await p.evaluate(() => ({ rows: [...window.__pl.values()], calls: window.__plCalls, diff: window.__plDiff }));
  return { p, errs, L, fin, pl };
}
async function shotsAt(p) {
  const out = { files: [], lines: {}, tier0: await p.evaluate(() => window.__game.state.npb.ai1035Text === undefined ? '(無し)' : window.__game.state.npb.ai1035Text) };
  for (const w of [412, 390, 360, 320]) {
    await p.setViewportSize({ width: w, height: HOF(w) }); await W(p, 500);
    for (const tier of ['short', 'standard', 'detail']) {
      await p.evaluate(t => { window.__game.state.npb.ai1035Text = t; }, tier); await W(p, 450);
      out.files.push(await shot(p, `p13_trk_${w}_${tier}`));
      const texts = await p.evaluate(() => { const M = window.__pl; let last = null; for (const e of M.values()) if (e.ph === 'b') last = e; return last ? JSON.parse(last.v).map(x => x[4]) : []; });
      out.lines[`${w}_${tier}`] = await linesOf(p, texts);
    }
  }
  await p.evaluate(t => { const N = window.__game.state.npb; if (t === '(無し)') delete N.ai1035Text; else N.ai1035Text = t; }, out.tier0);
  await p.setViewportSize({ width: 390, height: 844 }); await W(p, 400);
  return out;
}
// 詳細ログの一球の頁（AI戦略 → 配球記録 → 詳細ログ → 試合 → 打席 → 一球）
async function alogPage(p, key) {
  const out = {};
  for (const w of [390, 320]) {
    await p.setViewportSize({ width: w, height: HOF(w) }); await W(p, 300);
    const nav = await p.evaluate(async key => { const sleep = ms => new Promise(r => setTimeout(r, ms)), steps = [];
      const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await sleep(700);
      const d = document.querySelector('#npb-ai-strategy'); if (!d) return { err: 'AI戦略の窓が無い', steps };
      const clickText = async (sel, re) => { const el = [...d.querySelectorAll(sel)].find(x => re.test(x.textContent)); if (el) { el.click(); await sleep(500); } return !!el; };
      steps.push(['card', await clickText('.aicards button, button', /配球記録/)]);
      for (let i = 0; i < 10 && !d.querySelector('#alog-panel'); i++) await sleep(300);
      const ap = d.querySelector('#alog-panel'); steps.push(['panel', !!ap]); if (!ap) return { err: '詳細ログの欄が無い', steps, h1: (d.querySelector('h1') || {}).textContent };
      const ob = [...ap.querySelectorAll('button')].find(x => /詳細ログを開く/.test(x.textContent)); if (!ob) return { err: '開くボタンが無い', steps }; ob.click(); await sleep(700);
      // 試合の一覧から、生中継の試合（最後の試合）を押す
      const gb = [...d.querySelectorAll('main button')].filter(x => !/書き出す|消す/.test(x.textContent)); steps.push(['games', gb.length]); const g = gb[gb.length - 1] || gb[0]; if (!g) return { err: '試合のボタンが無い', steps };
      g.click(); await sleep(900);
      const pb = [...d.querySelectorAll('main button.aiui-lrow')]; steps.push(['pas', pb.length]); if (!pb.length) return { err: '打席のボタンが無い', steps, h1: (d.querySelector('h1') || {}).textContent };
      // 理由のある一球を探す（打席を順に、一球の頁の「次の球」で進める）
      for (const b of pb.slice(0, 12)) { b.click(); await sleep(500);
        for (let i = 0; i < 12; i++) { const lines = [...d.querySelectorAll('main .hrv-line')].map(x => x.textContent); if (lines.some(t => /^(要求|合意)：/.test(t))) { return { steps, h1: (d.querySelector('h1') || {}).textContent, lines, notes: [...d.querySelectorAll('main .aiui-note')].map(x => x.textContent).filter(t => /文面|理由コード/.test(t)), btn: [...d.querySelectorAll('main button')].map(x => x.textContent).filter(t => /今までの文|新しい文/.test(t)) }; }
          const nx = [...d.querySelectorAll('main button')].find(x => /次の球/.test(x.textContent)); if (!nx || nx.disabled) break; nx.click(); await sleep(350); }
        const back = d.querySelector('header>button'); if (back) { back.click(); await sleep(500); } }
      return { err: '理由のある一球が見つからない', steps }; }, key);
    out[w] = nav; if (!nav.err) out[w].file = await shot(p, `p13_alog_${w}`);
    if (!nav.err && nav.btn && nav.btn.length) {   // 切りかえのボタンを押す → 記録の文
      const sw = await p.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy'), b = [...d.querySelectorAll('main button')].find(x => /今までの文/.test(x.textContent)); if (!b) return null; b.click(); await new Promise(r => setTimeout(r, 600));
        const lines = [...d.querySelectorAll('main .hrv-line')].map(x => x.textContent), btn = [...d.querySelectorAll('main button')].map(x => x.textContent).filter(t => /今までの文|新しい文/.test(t)); let pref = null; try { pref = localStorage.getItem('dotnpb_prg2'); } catch (e) { }
        const b2 = [...d.querySelectorAll('main button')].find(x => /新しい文/.test(x.textContent)); if (b2) { b2.click(); await new Promise(r => setTimeout(r, 600)); } let pref2 = null; try { pref2 = localStorage.getItem('dotnpb_prg2'); } catch (e) { } return { lines, btn, pref, pref2 }; });
      out[w].switched = sw; if (sw) out[w].fileOld = await shot(p, `p13_alog_${w}_old`);
    }
  }
  return out;
}
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const A = await liveRun(b, 'A', false, false);
  // 試合の記録から作った文（投げたあと）と、投げる前の文を比べる（P9）
  const after = A.fin.game ? await A.p.evaluate(g => window.__tmEval('prg2GameText')(g, 'select'), A.fin.game) : [];
  const amap = new Map(after.map(([id, rs]) => [id, rs]));
  const own = A.fin.game ? A.fin.game.rows.filter(x => x && x.team === A.fin.my && x.reason && x.reason.length) : [];
  const bRows = (A.pl ? A.pl.rows : []).filter(e => e.ph === 'b'), aRows = (A.pl ? A.pl.rows : []).filter(e => e.ph === 'a');
  const sig = rs => JSON.stringify(rs.map(x => [x[0], x[1], x[2]]).sort()), sigP = v => JSON.stringify(JSON.parse(v).map(x => [x[1], x[2], x[3]]).sort());
  let bad = [], cover = 0; for (const x of own) { const e = bRows.find(r => r.id === x.id); if (!e) continue; cover++; const w = amap.get(String(x.id)); if (!w || sigP(e.v) !== sig(w)) bad.push({ id: x.id, before: JSON.parse(e.v).map(y => y.slice(1, 4)), after: w }); }
  let badA = []; for (const e of aRows) { const w = amap.get(String(e.id)); if (!w || sigP(e.v) !== sig(w)) badA.push({ id: e.id }); }
  R.data.live = { A: A.L, ownRows: own.length, before: bRows.length, afterTab: aRows.length, cover, plCalls: A.pl && A.pl.calls, plDiff: A.pl && A.pl.diff, errs: A.errs.slice(0, 5), badN: bad.length, bad: bad.slice(0, 5), badAfterTab: badA.slice(0, 5) };
  C('P9-live-before-after', '生中継の球跡タブの投げる前の文（V.leadCall から作った文）が、試合の記録から作った文（投げたあと。詳細ログの頁・ヘッドレスと同じ作り方）と、自分の守りの理由のある全部の球で意味 ID・文面 ID・文が同じ',
    !A.L.started || !A.L.done ? 'UNV' : own.length >= 50 && cover === own.length && bad.length === 0, { ownRows: own.length, cover, bad: bad.length, ex: bad.slice(0, 3), done: A.L.done, steps: A.L.steps });
  C('P9-live-after-tab', '球跡タブの投げたあとの文（打席の最後の球などで出る）も、記録から作った文と同じ', !A.L.done ? 'UNV' : aRows.length > 0 && badA.length === 0, { afterTab: aRows.length, bad: badA.length });
  C('P9-redraw', '毎フレーム作りなおす同じ球の文（意味 ID・文面 ID・文）が、何回作っても同じ', A.pl && A.pl.calls > 100 ? A.pl.diff === 0 : 'UNV', { calls: A.pl && A.pl.calls, diff: A.pl && A.pl.diff });
  // P11：その試合の記録をヘッドレスで作って比べる
  fs.writeFileSync(path.join(outDir, 'live_game.json'), JSON.stringify(A.fin.game));
  let hlSame = null; try { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 1, quiet: true }); H.w.__G = A.fin.game; const t = H.ev('prg2GameText(window.__G, "select")'); hlSame = { same: JSON.stringify(t) === JSON.stringify(after), n: t.length }; } catch (e) { hlSame = { err: String(e && e.message || e) }; }
  R.data.p11 = hlSame;
  C('P11-browser-headless', '同じ試合の記録から、ブラウザのモジュールとヘッドレス（' + R.hd + '）が同じ意味 ID・文面 ID・文を返す（全部の行）', !!(hlSame && hlSame.same && hlSame.n > 100), hlSame);
  // D5：詳細ログの一球の頁
  const al = await alogPage(A.p, A.fin.key); R.data.alog = al;
  const alOk = w => { const x = al[w]; if (!x || x.err) return false; const lines = x.lines.filter(t => /^(要求|合意)：/.test(t)); return lines.length > 0 && x.btn.some(t => /今までの文/.test(t)) && x.notes.some(t => /文面 /.test(t)) && x.switched && x.switched.pref === '1035' && x.switched.btn.some(t => /新しい文/.test(t)) && x.switched.pref2 === 'new'; };
  C('D5-alog-page', '詳細ログの一球の頁：理由の文が出て、詳しい注に文面 ID・辞書の版があり、切りかえのボタンで今までの文（端末の設定 1035）と新しい文にもどせる（縦 390・320、写真）', alOk(390) && alOk(320), { s390: al[390], s320: al[320] });
  await A.p.context().close();
  // B：今までの文（__PRG2_OFF）。同じ試合になるか（P2 の表示の入り切り）
  const B = await liveRun(b, 'B', true, false); await B.p.context().close();
  R.data.onoff = { A: { key: A.fin.key, rows: sha(A.fin.rowsJ), hash: sha(A.fin.hash), rcnt: A.fin.rcnt, steps: A.L.steps }, B: { key: B.fin.key, rows: sha(B.fin.rowsJ), hash: sha(B.fin.hash), rcnt: B.fin.rcnt, steps: B.L.steps, errs: B.errs.slice(0, 3) } };
  C('P2-display-onoff', '新しい文の表示の入り（A）と切り（B：__PRG2_OFF）で、同じ生中継の試合の記録・状態のハッシュ・Math.random を引いた数が同じ', A.L.done && B.L.done ? A.fin.rowsJ === B.fin.rowsJ && A.fin.hash === B.fin.hash && A.fin.rcnt === B.fin.rcnt && A.L.steps === B.L.steps : 'UNV', R.data.onoff);
  // C：写真（A と同じ進め方で、途中の守りの球で撮る）
  const Cr = await liveRun(b, 'C', false, true); await Cr.p.context().close();
  R.data.shots = Cr.L.shots; R.data.onoff.C = { rows: sha(Cr.fin.rowsJ), hash: sha(Cr.fin.hash), rcnt: Cr.fin.rcnt, steps: Cr.L.steps };
  C('P2-shots-same(INFO)', '参考：写真を撮った回（C）も、試合の記録・状態のハッシュが A と同じ', null, { same: Cr.fin.rowsJ === A.fin.rowsJ && Cr.fin.hash === A.fin.hash, rcntA: A.fin.rcnt, rcntC: Cr.fin.rcnt });
  const LN = Cr.L.shots ? Object.entries(Cr.L.shots.lines) : [];
  const lnBad = LN.filter(([, v]) => v.out.some(o => !o.found || o.one || o.trunc.length));
  C('P13-trk-lines', '球跡タブの理由の文（縦 412・390・360・320 × 短文・標準・詳細）：描いた行をつなぐと文になり、1文字だけの行・省略（…）が無い', Cr.L.shots ? LN.length === 12 && lnBad.length === 0 : 'UNV',
    { n: LN.length, bad: lnBad.map(([k, v]) => ({ k, out: v.out.map(o => ({ found: o.found, one: o.one, trunc: o.trunc, text: o.text.slice(0, 40) })) })).slice(0, 6), files: Cr.L.shots && Cr.L.shots.files });
  await b.close();
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put(); console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
