// CI4 PRG2 PRG-0：保存・再開の試験のブラウザの分（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P10、§10 D1）。ゲームのコードは変えない（ゲームの関数を呼んで読むだけ）。
// node prg0_save_ui.js <html> <状態.json（ブラウザの形）> <outDir> <out.json>
//  (1) 試合の途中：strict で生中継の試合を始め、自分の守りは1球ずつ（lvStep 'pitch'）、攻めは1打席ずつ（'pa'）で4回まで進める。
//      ゲームのイニングのセーブ（ilsSave：試合の前の状態＋3回表の頭までの入力。ゲームの画面の「イニングのセーブ」と同じ関数）→ ブラウザの保存（IndexedDB dotnpb/save/slot1）を読み出す（mid.json）。
//      もとの試合はそのまま最後まで進め、その試合の記録から作った文（prg2GameText）を取る（A）。
//      新しいブラウザ（新しい文脈）で mid.json を読み、生中継を始める → 3回表の頭から再開（ゲームの ilsLoad）。再開した所で、そこまでの記録の行の文が A の同じ行と同じ。
//      同じ進め方で最後まで進め、その試合の全部の球の文（意味 ID・文面 ID・文・照らしの成否）と辞書の版が A と同じ。
//  (2) 日の終わり：(1) のもとの試合のあと、ゲームのセーブ（G.save）→ IndexedDB を読み出す（dayend.json）。新しい文脈で読み、残っている試合（S.ai1035.recent）全部の文と辞書の版が、セーブの前と同じ。
//  あわせて：mid.json・dayend.json に "prg2" の文字が無い（セーブに新しいキーなし）。
//  状態.json は前の版のゲームで作ったセーブ（out/r76/pq_state.json）なので、前の版のセーブを読んで動くことの確かめにもなる（ヘッドレスの前の版のセーブの試験は prg0_save.js）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = (() => { for (const t of ['playwright', '/opt/node-tools/node_modules/playwright']) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const [html, saveF, outDir, outF] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const R = { toolVer: 1, html: path.basename(html), checks: [], data: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const W = (p, ms) => p.waitForTimeout(ms), sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const stateOf = j => { const o = typeof j === 'string' ? JSON.parse(j) : j; return o && o.state ? o.state : o; };
async function boot(b, stJ) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => { let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot');
    Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
    try { localStorage.removeItem('dotnpb_prg2'); } catch (e) { } });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await W(p, 1200);
  await p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await W(p, 1500);
  for (let i = 0; i < 16; i++) { const m = await p.evaluate(() => { const sc = window.__game.ui(); return !!(sc && sc.modal); }); if (!m) break; await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await W(p, 400); }
  return { p, ctx, errs };
}
async function startLive(p) {
  await p.evaluate(() => { window.__reseed('live'); const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lvP = ev('kmLiveRound')(sc, G, N); });
  await W(p, 2500);
  for (let k = 0; k < 10; k++) { const lv = await p.evaluate(() => !!window.__lv); const m = await p.evaluate(() => { const sc = window.__game.stack.at(-1); return sc.modal ? { t: String(sc.modal.title || ''), items: (sc.modal.items || []).map(x => String(x && (x.label || x.t || x))) } : null; });
    if (!m) { if (lv) break; await W(p, 1500); continue; }
    const idx = m.t === '試合前の作戦ボード' ? Math.max(0, m.items.findIndex(t => /試合開始/.test(t))) : 0; await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); await W(p, 1500); }
  return p.evaluate(() => !!window.__lv);
}
// 1球・1打席ずつ進める（prg0_ui.js の生中継と同じ進め方）。until(状態) が真になったら止める
async function play(p, until, maxMs) {
  const t0 = Date.now(); let steps = 0, modals = 0;
  while (Date.now() - t0 < maxMs) {
    const s = await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (!V) return { gone: 1 }; return { done: !!V.done, modal: !!sc.modal, side: V.cur ? V.cur.side : null, busy: !!V.busyPick, inn: V.inn, bottom: !!V.bottom, cks: V.ilJ ? V.ilJ.cks.map(c => [c.inn, c.bottom ? 1 : 0]) : null }; });
    if (s.gone || s.done) return { steps, modals, done: !!s.done, gone: !!s.gone, s };
    if (until && until(s)) return { steps, modals, done: false, s };
    if (s.modal) { modals++; await p.evaluate(() => { const sc = window.__game.stack.at(-1); try { sc.endModal(0); } catch (e) { sc.modal = null; } }); await W(p, 400); continue; }
    if (s.busy) { await W(p, 300); continue; }
    await p.evaluate(side => { const V = window.__lv; if (V.tab !== 'trk') V.tab = 'trk'; const pr = window.__tmEval('lvStep')(V, side === 'pit' ? 'pitch' : 'pa'); if (pr && pr.catch) pr.catch(() => { }); }, s.side); steps++;
    await W(p, s.side === 'pit' ? 380 : 500);
  }
  return { steps, modals, done: false, timeout: true };
}
// 生中継の試合の、いまある記録の行の文（ゲームの中の CI4_LIVE ＝ 記録の行への参照。読むだけ）
const liveText = p => p.evaluate(() => { const ev = window.__tmEval, V = window.__lv, L = ev('CI4_LIVE'), fin = V && V.ctx ? L.get(V.ctx) : null; if (!fin || !Array.isArray(fin.records)) return null;
  return { key: fin.key, n: fin.records.length, ids: fin.records.map(x => x && String(x.id)), text: ev('prg2GameText')({ key: fin.key, rows: fin.records }, 'select') }; });
// 残っている試合（S.ai1035.recent）全部の文と辞書の版
const recentText = p => p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, rec = (N.S.ai1035 && N.S.ai1035.recent) || [];
  return { dict: ev('PRG2_DICT'), v: ev('PRG2_V'), games: rec.map(g => [g.key, ev('prg2GameText')(g, 'select')]) }; });
const readIdb = p => p.evaluate(async () => { const db = await new Promise((res, rej) => { const r = indexedDB.open('dotnpb'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const v = await new Promise((res, rej) => { const t = db.transaction('save', 'readonly').objectStore('save').get('slot1'); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); }); db.close();
  return v == null ? null : typeof v === 'string' ? v : JSON.stringify(v); });
const nReasons = t => (t || []).reduce((s, x) => s + x[1].length, 0);
(async () => {
  const stJ = JSON.stringify((o => { o.npb.ci4Mode = 'strict'; return o; })(stateOf(fs.readFileSync(saveF, 'utf8'))));
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  // ---- (1) もとの試合 ----
  const A = await boot(b, stJ); const startedA = await startLive(A.p);
  const toInn4 = await play(A.p, s => s.inn >= 4 && s.cks && s.cks.some(c => c[0] === 3 && c[1] === 0), 900000);
  const sv = await A.p.evaluate(async () => { const V = window.__lv, k = V.ilJ ? V.ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom) : -1; if (k < 0) return { err: '3回表の頭の記録が無い', off: V.ilOff || null };
    try { const r = await window.__tmEval('ilsSave')(V, k); return { k, r, n: V.ilJ.cks[k].n }; } catch (e) { return { err: String(e && e.message || e) }; } });
  const midJ = await readIdb(A.p); if (midJ) fs.writeFileSync(path.join(outDir, 'mid.json'), midJ);
  const atSave = await liveText(A.p);
  const endA = await play(A.p, null, 1500000);
  // 試合のあと：その試合の記録（S.ai1035.recent の最後）の文
  await W(A.p, 2500); for (let i = 0; i < 12; i++) { const m = await A.p.evaluate(() => { const sc = window.__game.stack.at(-1); return !!(sc && sc.modal); }); if (!m) break; await A.p.evaluate(() => { const sc = window.__game.stack.at(-1); try { sc.endModal(0); } catch (e) { sc.modal = null; } }); await W(A.p, 500); }
  const recA = await recentText(A.p), keyA = await A.p.evaluate(() => { const rec = window.__game.state.npb.S.ai1035.recent || []; return rec.length ? rec[rec.length - 1].key : null; });
  const gameA = recA.games.find(g => g[0] === keyA);
  const saved = await A.p.evaluate(async () => { try { return !!(await window.__game.save()); } catch (e) { return 'err ' + String(e && e.message || e); } });
  const dayJ = await readIdb(A.p); if (dayJ) fs.writeFileSync(path.join(outDir, 'dayend.json'), dayJ);
  R.data.A = { started: startedA, toInn4: { steps: toInn4.steps, s: toInn4.s && { inn: toInn4.s.inn, bottom: toInn4.s.bottom } }, save: sv, atSave: atSave && { key: atSave.key, n: atSave.n, reasons: nReasons(atSave.text) }, end: { steps: endA.steps, done: endA.done, timeout: !!endA.timeout }, keyA, games: recA.games.length, gameReasons: gameA ? nReasons(gameA[1]) : 0, dict: recA.dict, v: recA.v, saved, midBytes: midJ ? midJ.length : 0, dayBytes: dayJ ? dayJ.length : 0, errs: A.errs.slice(0, 5) };
  await A.ctx.close();
  // ---- (1) 新しい文脈で試合の途中のセーブを読む → 3回表の頭から再開 ----
  let B = null, resumed = null, endB = null, gameB = null, recB = null;
  if (midJ && !sv.err) {
    B = await boot(b, JSON.stringify(stateOf(midJ))); const startedB = await startLive(B.p);
    resumed = await B.p.evaluate(() => { const V = window.__lv; return V ? { inn: V.inn, bottom: !!V.bottom, outs: V.outs, last: V.ilLast || null, flash: V.flash ? String(V.flash.t || '') : null } : null; });
    const atRes = await liveText(B.p);
    endB = await play(B.p, null, 1500000);
    await W(B.p, 2500); for (let i = 0; i < 12; i++) { const m = await B.p.evaluate(() => { const sc = window.__game.stack.at(-1); return !!(sc && sc.modal); }); if (!m) break; await B.p.evaluate(() => { const sc = window.__game.stack.at(-1); try { sc.endModal(0); } catch (e) { sc.modal = null; } }); await W(B.p, 500); }
    recB = await recentText(B.p); gameB = recB.games.find(g => g[0] === keyA) || null;
    // 再開した所までの行：もとの試合（セーブの時）の同じ行と同じ文
    const mapA = new Map((atSave ? atSave.text : []).map(([id, rs]) => [id, JSON.stringify(rs)])); let same = 0, diff = [], miss = 0;
    for (const [id, rs] of (atRes ? atRes.text : [])) { const a = mapA.get(id); if (a == null) { miss++; continue; } if (a === JSON.stringify(rs)) same++; else if (diff.length < 5) diff.push({ id, a: a.slice(0, 200), b: JSON.stringify(rs).slice(0, 200) }); else diff.push(null); }
    R.data.B = { started: startedB, resumed, atResume: atRes && { key: atRes.key, n: atRes.n, reasons: nReasons(atRes.text) }, prefix: { same, diff: diff.filter(Boolean), diffN: diff.length, miss }, end: { steps: endB.steps, done: endB.done, timeout: !!endB.timeout }, gameReasons: gameB ? nReasons(gameB[1]) : 0, dict: recB.dict, v: recB.v, errs: B.errs.slice(0, 5) };
    C('P10-ui-midgame-resume', 'ブラウザ：試合の途中（ゲームのイニングのセーブ・3回表の頭）のセーブを新しい文脈で読み、生中継を3回表の頭から再開した所で、そこまでの記録の行の文（意味 ID・文面 ID・文・照らしの成否）が、もとの試合の同じ行と同じ',
      !!(resumed && resumed.inn === 3 && !resumed.bottom && resumed.outs === 0 && atRes && atRes.n > 0 && nReasons(atRes.text) > 0 && same === atRes.text.length && diff.length === 0 && miss === 0 && atRes.key === (atSave && atSave.key)), R.data.B);
    const fullSame = !!(gameA && gameB && JSON.stringify(gameA[1]) === JSON.stringify(gameB[1]) && nReasons(gameA[1]) > 0);
    let fd = []; if (gameA && gameB && !fullSame) { const mb = new Map(gameB[1].map(([id, rs]) => [id, JSON.stringify(rs)])); for (const [id, rs] of gameA[1]) { if (mb.get(id) !== JSON.stringify(rs)) { fd.push({ id, a: JSON.stringify(rs).slice(0, 160), b: (mb.get(id) || 'なし').slice(0, 160) }); if (fd.length >= 5) break; } } }
    C('P10-ui-midgame-full', 'ブラウザ：再開した試合を同じ進め方で最後まで進めると、その試合の全部の球の文と辞書の版が、止めずに進めたもとの試合と同じ',
      endA.done && endB.done ? fullSame && recA.dict === recB.dict && recA.v === recB.v : 'UNV', { endA: endA.done, endB: endB.done, rowsA: gameA ? gameA[1].length : 0, rowsB: gameB ? gameB[1].length : 0, reasonsA: gameA ? nReasons(gameA[1]) : 0, reasonsB: gameB ? nReasons(gameB[1]) : 0, dict: [recA.dict, recB.dict], v: [recA.v, recB.v], diff: fd });
    await B.ctx.close();
  } else C('P10-ui-midgame-resume', 'ブラウザ：試合の途中のセーブ・再開', false, { save: sv, midBytes: midJ ? midJ.length : 0 });
  // ---- (2) 日の終わり ----
  if (dayJ) {
    const D = await boot(b, JSON.stringify(stateOf(dayJ))); const recD = await recentText(D.p);
    const same = JSON.stringify(recA.games) === JSON.stringify(recD.games) && recA.dict === recD.dict && recA.v === recD.v && recA.games.length > 0 && recA.games.reduce((s, g) => s + nReasons(g[1]), 0) > 0;
    R.data.D = { games: recD.games.length, reasons: recD.games.reduce((s, g) => s + nReasons(g[1]), 0), dict: recD.dict, v: recD.v, hashA: sha(JSON.stringify(recA.games)), hashD: sha(JSON.stringify(recD.games)), errs: D.errs.slice(0, 5) };
    C('P10-ui-dayend', 'ブラウザ：日の終わりのゲームのセーブ（IndexedDB）を新しい文脈で読むと、残っている試合全部の文と辞書の版がセーブの前と同じ', saved === true ? same : false, { saved, ...R.data.D });
    await D.ctx.close();
  } else C('P10-ui-dayend', 'ブラウザ：日の終わりのセーブ', false, { saved, dayBytes: 0 });
  C('P10-ui-nokey', 'ブラウザのセーブ（試合の途中・日の終わり）に "prg2" の文字が無い（新しいキーなし）', !!(midJ && dayJ) ? !/prg2/i.test(midJ) && !/prg2/i.test(dayJ) : false, { mid: midJ ? /prg2/i.test(midJ) : null, day: dayJ ? /prg2/i.test(dayJ) : null });
  await b.close();
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put(); console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
