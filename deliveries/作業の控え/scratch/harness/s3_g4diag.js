// 版2（18:29）：キーの順番だけのちがいかを見る（並べかえたハッシュ・順番がちがう所）。
// S3 の診断（判定はしない）：review_br の G-4[shadow]（開幕を待つ日・processDay／playRoundR）で、エラーを外して押しなおしたあとのセーブが対照とどこでちがうか。2026-12-06 17:57。s3_review_br.js の前半（道具）をそのまま使う。
// node s3_review_br.js <html直す前 O57y> <html直した版 O57z> <シーズン中の監督の状態.json> <開幕を待つ日の状態.json> <out.json> [modes=legacy,shadow,physics-v1]
// ・ブラウザの乱数は s3_browser.js と同じ種のある Math.random（試験だけ）。比べる中身も同じ（bp4TxSnap の JSON を s3_lib の項目に分けたハッシュ＋一時記憶＋物理の記録）。
// ・直す前の版でも同じことをして、ふるまいを記録する（INFO）。
// 版4（2026-12-06 測り方の直し。合否の基準は変えない。報告に書く。s3_browser.js 版4 と同じ）
//   M1：比べる写しと一覧（arc）は、1035 の詳しい記録の一覧の IndexedDB への保存が終わるのを待ってから取る（最大8秒）。待っても終わらない一覧は差に数える。
//   M2：壁の時計から作る名前（ai1035Arc.id・g[].k2 の先頭・tm.run.startSave/at）を比べない（s3_lib の dropMs）。
//   M3：セーブを開く前に毎回ページを読みなおす（新しいページで1回ずつ測るのと同じ）。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// M5（2026-12-06 17:05）：開く前にタイトルの花火（window.__TitleFX）を止める。本物の流れ（新しく始める・続きから）はタイトルを出るとき FX('stop') を呼ぶが、
//   試験はタイトルを通らず openNPB を直接呼ぶので、花火が裏で動きつづけ、Math.random（試験では数える乱数）を引いていた（s3_idle：3モードとも 3 秒で 1300〜2300 回）。
const { items, sameItems, h, normMark, diffKeys, deepPaths, dropMsKeys } = require('./s3_lib.js');
const hb = s => h(normMark(s ? JSON.parse(s) : null));
const [htmlA, htmlB, physF, holdF, outF, modesA] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow,physics-v1').split(',');
const R = { before: path.basename(htmlA), after: path.basename(htmlB), checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, d, JSON.stringify(v).slice(0, 700)); put(); };
async function boot(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 240)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__rget = () => x; window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(PAGE); return { b, p, errs };
}
const PAGE = `
window.__g = {
  ev: s => window.__tmEval(s),
  open(j, keepHold) { try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (!keepHold && N && N.mgr && N.mgr.hold) N.mgr.hold = 0; },
  async settle(ms) { const t0 = Date.now(), lim = ms || 8000; const busy = () => { const G = window.__game, A = G && G.state && G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 10000 + lim).length : 0; };
    while (busy() && Date.now() - t0 < lim) await new Promise(r => setTimeout(r, 50)); return { left: busy(), waited: Date.now() - t0 }; },
  async snap() { const w = await window.__g.settle(); const G = window.__game, s = window.__tmEval('bp4TxSnap')(G); const bpm = s.bpm ? JSON.parse(JSON.stringify(s.bpm, (k, v) => k === 'ms' ? undefined : v)) : null; let k68 = null; try { k68 = JSON.stringify(window.__tmEval('K68_BUF').map(x => [x.kind, x.tid, x.pid, x.pri, x.r, x.sc])); } catch (e) { k68 = 'err'; }
    return { json: s.json, vol: JSON.stringify(s.vol, (k, v) => (k === 'K68_BUF' || k === 'KMB') ? undefined : v), bpm: JSON.stringify(bpm), k68, day: G.state.day, left: w.left, waited: w.waited }; },
  info() { try { return window.__daytx ? window.__daytx.info() : null; } catch (e) { return 'err ' + e.message; } },
  cnt() { const i = window.__g.info(); return i && typeof i === 'object' ? { n: i.n, stop: i.stop, press: i.press, stale: i.stale, evd: i.evd } : null; },
  st() { const G = window.__game, N = G.state.npb, S = N.S; let pend = null, my = null; try { pend = window.__tmEval('kmPending')(G, N); my = window.__tmEval('S_hasMyGame')(N); } catch (e) { }
    return { day: G.state.day, lastDay: N.lastDay, done: S ? S.done : null, hold: N.mgr && N.mgr.hold, openFix: N.mgr && N.mgr.openFix ? 1 : 0, built: !!(N.mgr && N.mgr.custom && N.mgr.custom.built), pend, my, me: !!N.me }; },
  cal() { const G = window.__game, d = window.__tmEval('dateOf')(G, G.state.day); return Date.UTC(d.year, d.month - 1, d.dom) / 864e5; },
  rep() { const N = window.__game.state.npb, r = N.mgr && N.mgr.rep; return r ? { week: r.week || 0, line: r.line, games: (r.games || []).map(e => [e.o, e.s && e.s[0], e.s && e.s[1], e.k || '', e.d || e.day || null]) } : null; },
  async arc() { await window.__g.settle(); const A = window.__game.state.npb.ai1035Arc; return A && Array.isArray(A.g) ? A.g.map(e => [e.k, e.st]) : null; },
  mkSc() { const n0 = (window.__g.info() || {}).n; const sc = { queue: [], picks: 0, picksAfter: 0, said: null, say(t) { sc.said = t; }, toast() { }, info: async () => { }, endModal() { }, pick: async () => { sc.picks++; const i = window.__g.info(); if (i && i.n > n0) sc.picksAfter++; return 0; } }; return sc; },
  async press(seed, days, auto) { const G = window.__game, N = G.state.npb, sc = window.__g.mkSc(); if (seed) window.__reseed(seed); let thrown = null;
    try { await window.__tmEval('soloNext')(sc, G, N, days, auto); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); }
    return { thrown, said: sc.said, picks: sc.picks, picksAfter: sc.picksAfter, queue: sc.queue.map(q => ({ title: q.title, text: (q.text || []).join(' / ').slice(0, 300) })) }; },
  day(seed) { const G = window.__game; if (seed) window.__reseed(seed); let thrown = null; try { G.soloNextDay(); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); } G.morningNotes = []; return { thrown }; },
  inject(fn, n) { window.__g.fired = 0;
    if (fn.indexOf('HOOK:') === 0) { const H = window.__solo.HOOKS, i = fn.slice(5) === 'last' ? H.length - 1 : +fn.slice(5), o = H[i]; let c = 0;
      H[i] = function () { const r = o.apply(this, arguments); if (++c === n) { H[i] = o; window.__g.fired = 1; throw new Error('S3 試験のエラー（毎日の処理 HOOKS[' + i + '] のあと）'); } return r; }; window.__g.undo = () => { H[i] = o; }; return; }
    window.__tmEval('(() => { const o = ' + fn + '; let c = 0; ' + fn + ' = function () { const r = o.apply(this, arguments); if (++c === ' + n + ') { ' + fn + ' = o; window.__g.fired = 1; throw new Error("S3 試験のエラー（' + fn + ' のあと）"); } return r; }; window.__g.undo = () => { ' + fn + ' = o; }; })()'); },
  injK68() { window.__g.fired = 0; window.__tmEval('(() => { const oc = k68Cand, op = playGame; let armed = 0; k68Cand = function () { const r = oc.apply(this, arguments); armed = 1; return r; }; playGame = function () { if (armed === 1 && K68_BUF.length > 0) { armed = 2; k68Cand = oc; playGame = op; window.__g.fired = 1; throw new Error("S3 試験のエラー（記事の候補のあと）"); } return op.apply(this, arguments); }; window.__g.undo = () => { k68Cand = oc; playGame = op; }; })()'); },
  injEvd() { window.__g.fired = 0; window.__tmEval('(() => { const ok = kmPlayOne; let inK = 0; kmPlayOne = function () { inK++; try { return ok.apply(this, arguments); } finally { inK--; } }; const rule = [/./, () => { if (inK > 0 && !window.__g.fired) { window.__g.fired = 1; throw new Error("S3 試験のエラー（kmPlayOne の中の evDispatch）"); } return null; }]; EV_RULES.unshift(rule); window.__g.undo = () => { kmPlayOne = ok; const i = EV_RULES.indexOf(rule); if (i >= 0) EV_RULES.splice(i, 1); }; })()'); },
  injEnd() { const f = window.__g.fired; try { window.__g.undo && window.__g.undo(); } catch (e) { } window.__g.undo = null; return f; },
  async toPend(want) { const G = window.__game; for (let i = 0; i < 12; i++) { const N = G.state.npb, p = window.__tmEval('kmPending')(G, N); if (want === 'one' ? p < 2 : p >= 2) return { i, p }; if (p >= 2) window.__tmEval('kmPlayOne')(window.__g.mkSc(), G, N); else { G.soloNextDay(); G.morningNotes = []; } } return null; },
};`;
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
const IT = j => items(JSON.parse(j), { dropMs: true });
const cmp = (a, b) => { const A = { it: IT(a.json), vol: h(a.vol), bpm: hb(a.bpm) }, B = { it: IT(b.json), vol: h(b.vol), bpm: hb(b.bpm) }; const d = sameItems(A.it, B.it); if (A.vol !== B.vol) d.push('エンジンの一時記憶'); if (A.bpm !== B.bpm) d.push('物理の記録（状態の外）'); if (a.k68 !== b.k68) d.push('記事の候補 K68_BUF'); if (a.left || b.left) d.push('1035の記録の保存が終わらない'); return d; };
const dk = (a, b) => { try { return diffKeys(JSON.parse(a.json), JSON.parse(b.json)).slice(0, 12); } catch (e) { return ['?']; } };
const E = (B, f, a) => B.p.evaluate(f, a);
// M3：開く前にページを読みなおす
const RL = { n: 0, ms: 0 };
const OPEN = async (B, j, keep) => { const t0 = Date.now(); await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); RL.n++; RL.ms += Date.now() - t0; await B.p.evaluate(x => window.__g.open(x[0], x[1]), [j, !!keep]); };
const { dropArcAt: _dA, dropWall: _dW, dropMsKeys: _dM } = require('./s3_lib.js');
const norm = j => { let st = JSON.parse(j); if (st.npb && st.npb.__hm) st = { ...st, npb: { ...st.npb, __hm: _dM(st.npb.__hm) } }; if (st.npb) st = { ...st, npb: _dW(_dA(st.npb)) }; return st; };
const canon = o => Array.isArray(o) ? o.map(canon) : (o && typeof o === 'object') ? Object.keys(o).sort().reduce((r, k) => (r[k] = canon(o[k]), r), {}) : o;
const orderDiff = (a, b, p, out) => { if (out.length >= 12) return; if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) { const ka = Object.keys(a), kb = Object.keys(b); if (ka.join('\u0001') !== kb.join('\u0001') && ka.slice().sort().join('\u0001') === kb.slice().sort().join('\u0001')) { const i = ka.findIndex((k, j) => k !== kb[j]); out.push(p + ' 順番：' + JSON.stringify(ka.slice(Math.max(0, i - 1), i + 4)) + ' | ' + JSON.stringify(kb.slice(Math.max(0, i - 1), i + 4))); } for (const k of ka) if (k in b) orderDiff(a[k], b[k], p + '.' + k, out); } else if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.min(a.length, b.length); i++) orderDiff(a[i], b[i], p + '[' + i + ']', out); } };
const why = (x, y) => { const A = norm(x.json), B = norm(y.json); const raw = h(A) === h(B), can = h(canon(A)) === h(canon(B)), od = []; orderDiff(A, B, 'state', od); return { rawSame: raw, canonSame: can, order: od, valuePaths: deepPaths(A, B, 10) }; };
(async () => {
  const holdJ = fs.readFileSync(holdF, 'utf8'); const out = { runs: [] };
  const B0 = await boot(htmlB); const ver = await B0.p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model })); await B0.b.close();
  const mk = (j, M) => variant(j, N => { delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });
  for (const M of MODES) { const HS = mk(holdJ, M); const B = await boot(htmlB);
    // 対照を2回（同じ操作で同じになるか＝試験の再現性）
    const ctl = []; for (let i = 0; i < 2; i++) { await OPEN(B, HS, true); await E(B, () => window.__g.press('g4', 1, false)); ctl.push(await E(B, () => window.__g.snap())); }
    const rec = { M, ctlWhy: why(ctl[0], ctl[1]), ctlSelf: dk(ctl[0], ctl[1]), ctlSelfPaths: deepPaths(JSON.parse(ctl[0].json), JSON.parse(ctl[1].json), 20), cases: [] };
    for (const fn of ['processDay', 'playRoundR', 'deliverMorning']) {
      await OPEN(B, HS, true); const s0 = await E(B, () => window.__g.snap()); await E(B, x => window.__g.inject(x[0], x[1]), [fn, 1]); await E(B, () => window.__g.press('g4', 1, false)); const fired = await E(B, () => window.__g.injEnd());
      const s1 = await E(B, () => window.__g.snap()); await E(B, () => window.__g.press('g4', 1, false)); const s2 = await E(B, () => window.__g.snap());
      // 比べ：取り消し直後 s1 と開いた直後 s0、やりなおし s2 と対照 ctl[0]
      rec.cases.push({ fn, fired, rbKeys: dk(s0, s1), rbPaths: deepPaths(JSON.parse(s0.json), JSON.parse(s1.json), 20), resumeItems: cmp(s2, ctl[0]), resumeKeys: dk(s2, ctl[0]), resumePaths: deepPaths(JSON.parse(s2.json), JSON.parse(ctl[0].json), 30), whyResume: why(s2, ctl[0]), whyRb: why(s1, s0) });
      console.log(M, fn, JSON.stringify(rec.cases[rec.cases.length - 1]).slice(0, 1500)); }
    out.runs.push(rec); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); await B.b.close(); }
  console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
