// CI4 本体B-2a-4：ブラウザの試験（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §2 の T2〔ブラウザ〕・T7）。ゲームのコードは変えない（ホストの newState・start と、ゲームの関数を呼ぶだけ）。
// b2a3/b2a3_ui.js の open・modal・clearModals・waitModal・answer・openOpt・picks・orphanOf・shot を写した（新しいゲームの始め方だけ変えた）。書いた時刻はファイルの保存の時刻を見ること。
// node b2a4_ui.js <新版の html> <outDir> <out.json> [--widths 320,360,390,412]
//  T2b（新しいゲーム・ブラウザ）：タイトルの「はじめから」と同じホストの関数（__solo.newState → __solo.start(st, true)）で監督の新しいゲームを始める（G・2004 年／T・2011 年のリーグ）。
//        最初の画面が出たところで N.ci4Mode が 'strict'、ci4mModeOf(N) が strict・ok。選手の新しいゲーム（route hs1）も始め、リーグがあれば strict（無ければ UNVERIFIED）。
//  T7（画面）：縦 320・360・390・412 で、新しいゲーム（strict）の「プレーの設定」→「CI4（捕手の新しい評価）のモード」の窓を出して写真。窓の項目の説明（sub）が
//        legacy は「初期値」を含まず「前の版のセーブ」を含む・strict は「新しいゲームの初期値」で始まる・✓ が strict。3つの説明に1文字だけの行が無い（省略も無い）。
//        つぎに N.ci4Mode を消した（前の版のセーブと同じ）ページで同じ窓を出し、✓ が legacy・説明が同じ。最後に新しいゲームのページで1日（G.soloNextDay）進めて、誤り 0・モードが strict のまま。
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const a = process.argv.slice(2), [html, outDir, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 2 ? a[i + 1] : d; };
const WIDTHS = opt('widths', '320,360,390,412').split(',').map(Number);
fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), shots: [], checks: [], data: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
const ITEM = 'CI4（捕手の新しい評価）のモード', OPT = 'プレーの設定';
const W = (p, ms) => p.waitForTimeout(ms);
const HOF = w => w === 320 ? 568 : w === 412 ? 915 : w === 360 ? 780 : 844;
// ---- 新しいゲームを始める（ホストのタイトルの「はじめから」と同じ関数：newState・start(st, true)）
async function openNew(b, vp, o) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await W(p, 1500);
  const r = await p.evaluate(async o => { const S = window.__solo, st = S.newState(o); const pr = S.start(st, true); pr.catch(e => console.error('[test] start', e)); const G0 = window.__game, t0 = performance.now();
    while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 60000) await new Promise(r => setTimeout(r, 50)); return { stacked: !!(G0.stack && G0.stack.length), ms: Math.round(performance.now() - t0) }; }, o);
  await W(p, 2500); await clearModals(p); return { p, errs, r };
}
const modal = p => p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; return m ? { kind: m.kind, title: m.title || '', items: (m.items || []).map(x => x && (x.label || x.t || String(x))).slice(0, 16) } : null; });
async function clearModals(p) { for (let i = 0; i < 16; i++) { const m = await modal(p); if (!m) { await W(p, 600); if (!(await modal(p))) break; continue; } await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await W(p, 500); } }
const waitModal = async (p, title, n) => { for (let i = 0; i < (n || 25); i++) { const m = await modal(p); if (m && m.title === title) return m; await W(p, 400); } return null; };
const answer = (p, k) => p.evaluate(k => { const sc = window.__game.ui(), m = sc.modal; if (!m) return false; sc.modal = null; try { m.res(k); } catch (e) { } return true; }, k);
const openOpt = p => p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.ui(); window.__b2pick = []; window.__b2optDone = 0; window.__b2optErr = null; const prev = sc.pick;
  sc.pick = function (title, items, o) { window.__b2pick.push({ title, items: (items || []).map(x => [x.label, x.right == null ? null : String(x.right), x.sub == null ? null : String(x.sub)]), note: o && o.note }); return prev.apply(this, arguments); };
  window.__b2opt = ev('gOptMenu')(sc, ev('CUR_N')); window.__b2opt.then(() => { sc.pick = prev; window.__b2optDone = 1; }, e => { sc.pick = prev; window.__b2optErr = String(e && e.message || e); }); return true; });
const picks = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__b2pick || [])));
const modeOf = p => p.evaluate(() => { const N = window.__game.state.npb; if (!N) return { key: '(リーグ無し)' }; let m = null; try { m = window.__tmEval('ci4mModeOf')(N); } catch (e) { m = { err: String(e) }; } return { key: N.ci4Mode === undefined ? '(無し)' : N.ci4Mode, of: m && { mode: m.mode, ok: m.ok } }; });
// キャンバスに描いた文字を ms のあいだ記録し、説明 sub を作る続けて描いた行の並びを探す（b2a3_ui.js と同じ）
async function orphanOf(p, sub, ms) {
  if (!sub) return { ok: false, why: '説明（sub）を読めない' };
  const L = await p.evaluate(async ms => { const P = CanvasRenderingContext2D.prototype, f0 = P.fillText, rec = [];
    P.fillText = function (t) { try { rec.push(String(t)); } catch (e) { } return f0.apply(this, arguments); };
    await new Promise(r => setTimeout(r, ms)); P.fillText = f0; return rec.slice(0, 20000); }, ms || 800);
  const norm = x => String(x).replace(/\s+/g, '');
  const S = norm(sub);
  for (let i = 0; i < L.length; i++) {
    const t0 = norm(L[i]); if (!t0 || !S.startsWith(t0)) continue;
    let acc = '', run = [];
    for (let j = i; j < L.length && j < i + 12; j++) { const t = norm(L[j]); if (!t) continue; if (!S.startsWith(acc + t)) break; acc += t; run.push(L[j]); if (acc === S) return { ok: run.every(x => norm(x).length >= 2), lines: run, n: run.length, recorded: L.length }; }
    if (run.length && /…$/.test(norm(L[i + run.length] || ''))) return { ok: false, why: '説明が省略（…）された', lines: run.concat([L[i + run.length]]), recorded: L.length };
  }
  const tr = L.filter(x => /…$/.test(x) && S.startsWith(norm(x).replace(/…$/, '').slice(0, 4))).slice(0, 3);
  return { ok: false, why: tr.length ? '説明が省略（…）された' : '説明の行の並びを描いた文字の中に見つけられない', trunc: tr, recorded: L.length };
}
const shot = async (p, name) => { const f = path.join(outDir, name + '.png'); await p.screenshot({ path: f }); R.shots.push(path.basename(f)); return path.basename(f); };
// 「プレーの設定」→ 項目 → モードの窓を出し、窓の項目（label・right・sub）と写真と説明の行を返す。最後に窓を閉じる（-1：選ばない）→「もどる」で閉じる
async function modeWindow(p, tag) {
  await openOpt(p); const s1 = await waitModal(p, OPT); if (!s1) return { err: OPT + ' が出ない' };
  const pk1 = await picks(p), o1 = pk1.filter(x => x.title === OPT).pop() || { items: [] }, at = o1.items.findIndex(x => x[0] === ITEM);
  if (at < 0) return { err: ITEM + ' が無い', items: o1.items };
  await answer(p, at); const s2 = await waitModal(p, ITEM); if (!s2) return { err: ITEM + ' の窓が出ない' }; await W(p, 500);
  const file = await shot(p, tag);
  const pk2 = await picks(p), mp = pk2.filter(x => x.title === ITEM).pop() || { items: [] };
  const orphan = {}; for (const it of mp.items) orphan[it[0]] = await orphanOf(p, it[2], 800);
  await answer(p, -1); const s3 = await waitModal(p, OPT); let done = null;
  if (s3) { const pk3 = await picks(p), o3 = pk3.filter(x => x.title === OPT).pop(); await answer(p, o3.items.length - 1); for (let i = 0; i < 20 && !(await p.evaluate(() => window.__b2optDone || window.__b2optErr)); i++) await W(p, 300); done = await p.evaluate(() => ({ done: !!window.__b2optDone, err: window.__b2optErr || null })); }
  return { items: mp.items, note: mp.note, file, orphan, done, optRight: (o1.items[at] || [])[1] };
}
const subOk = items => { const g = k => (items.find(x => x[0] === k) || [])[2] || ''; const L = g('legacy'), St = g('strict');
  return { legacy: L, strict: St, ok: !!L && !/初期値/.test(L) && /前の版のセーブ/.test(L) && /^新しいゲームの初期値/.test(St) && /ど真ん中（中央）を自動で要求・合意しない/.test(St) }; };
const tick = items => (items.find(x => x[1] === '✓') || [])[0] || null;
(async () => {
  // ================= T2b：新しいゲーム（ブラウザ） =================
  const t2 = [];
  for (const [o, tag] of [[{ mode: 'mgr', family: '試験', given: '監督', team: 'G' }, 'mgr_G_2004'], [{ mode: 'mgr', family: '試験', given: '監督', team: 'T', league: Object.fromEntries(['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW'].map(t => [t, 2011])) }, 'mgr_T_2011']]) {
    const b = await chromium.launch(); const { p, errs, r } = await openNew(b, { width: 390, height: 844 }, o); const m = await modeOf(p);
    const yr = await p.evaluate(() => { const N = window.__game.state.npb; return N && N.S ? N.S.y : null; }); const f = await shot(p, `t2b_${tag}`);
    t2.push({ tag, r, mode: m, year: yr, errs: errs.slice(0, 3), file: f }); await b.close(); }
  C('T2b-browser-mgr', 'ブラウザの「はじめから」（newState・start(st, true)）の監督の新しいゲーム（G・2004／T・2011）で、最初の画面が出たところで ci4Mode が strict・ci4mModeOf が strict・ok、誤り 0',
    t2.every(x => x.r.stacked && x.mode.key === 'strict' && x.mode.of && x.mode.of.mode === 'strict' && x.mode.of.ok === true && !x.errs.length), t2);
  { const b = await chromium.launch(); const { p, errs, r } = await openNew(b, { width: 390, height: 844 }, { mode: 'player', route: 'hs1', family: '試験', given: '選手' }); const m = await modeOf(p); await b.close();
    const w = { r, mode: m, errs: errs.slice(0, 3) }; R.data.player = w;
    C('T2b-browser-player', '選手の新しいゲーム（route hs1）：リーグがあれば ci4Mode が strict（リーグが無いときは UNVERIFIED）、誤り 0', m.key === '(リーグ無し)' ? 'UNV' : (m.key === 'strict' && !errs.length && r.stacked), w); }
  // ================= T7：モードの窓の写真・説明・1文字の行 =================
  const t7 = {};
  for (const w of WIDTHS) {
    const b = await chromium.launch(); const { p, errs } = await openNew(b, { width: w, height: HOF(w) }, { mode: 'mgr', family: '試験', given: '監督', team: 'G' });
    const A = await modeWindow(p, `t7_mode_new_${w}`);
    await p.evaluate(() => { delete window.__game.state.npb.ci4Mode; }); const mOld = await modeOf(p);
    const B = await modeWindow(p, `t7_mode_oldsave_${w}`);
    await p.evaluate(() => { window.__game.state.npb.ci4Mode = 'strict'; });
    const d0 = await p.evaluate(() => window.__game.state.day); await p.evaluate(() => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; }); await W(p, 1500);
    const d1 = await p.evaluate(() => window.__game.state.day), mAfter = await modeOf(p); const f1 = await shot(p, `t7_after_day_${w}`);
    t7[w] = { A, B, mOld, day: [d0, d1], mAfter, errs: errs.slice(0, 5), f1 }; await b.close();
    const sA = A.items ? subOk(A.items) : { ok: false }, sB = B.items ? subOk(B.items) : { ok: false };
    C(`T7-text[${w}]`, `モードの窓の説明：legacy に「初期値」が無く「前の版のセーブ」がある・strict が「新しいゲームの初期値」で始まる（新しいゲーム・前の版のセーブの両方。縦 ${w}、写真）`, sA.ok && sB.ok, { new: sA, old: sB, files: [A.file, B.file] });
    C(`T7-tick[${w}]`, `✓ が新しいゲームは strict・ci4Mode を消したページ（前の版のセーブと同じ）は legacy。「プレーの設定」の項目の右も同じ（縦 ${w}）`, tick(A.items || []) === 'strict' && tick(B.items || []) === 'legacy' && A.optRight === 'strict' && B.optRight === 'legacy' && mOld.key === '(無し)' && mOld.of && mOld.of.mode === 'legacy',
      { new: [tick(A.items || []), A.optRight], old: [tick(B.items || []), B.optRight], mOld });
    const orOk = X => X.orphan && ['legacy', 'shadow', 'strict'].every(k => X.orphan[k] && X.orphan[k].ok);
    C(`T7-orphan[${w}]`, `モードの窓の3つの説明に1文字だけの行が無い・省略（…）が無い（新しいゲーム・前の版のセーブ。縦 ${w}）`, orOk(A) && orOk(B), { new: A.orphan, old: B.orphan });
    C(`T7-day[${w}]`, `新しいゲームで1日（G.soloNextDay）進めて誤り 0・日が進む・モードが strict のまま・設定の窓が閉じた（縦 ${w}）`, !errs.length && d1 > d0 && mAfter.key === 'strict' && !!(A.done && A.done.done) && !!(B.done && B.done.done), { day: [d0, d1], mAfter, errs: errs.slice(0, 5), done: [A.done, B.done], file: f1 });
  }
  R.data.t2 = t2; R.data.t7 = t7; put();
  const n = s => R.checks.filter(x => x.st === s).length;
  console.log('B2A4_UI PASS', n('PASS'), 'FAIL', n('FAIL'), 'UNVERIFIED', n('UNVERIFIED'), 'INFO', n('INFO'));
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
