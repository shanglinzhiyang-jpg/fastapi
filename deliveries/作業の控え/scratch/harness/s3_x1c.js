// 版3（2026-12-07）：版2で窓は閉じられ、状態は対照と同じになったが、窓の文を題名しか読めていなかった。info の窓の本文はゲームの NpbScene.info では
// modal.lines（O57z4 の 31525 行）にあるのに、道具は modal.text・modal.note だけを読んでいた。版3は lines も読む。判定の条件は変えていない。版1・版2の結果もそのまま報告する。
// 版2（2026-12-07）：X-1 の道具だけ直した。版1は開いた直後に窓を読んだが、そのとき止めた知らせはまだ列（sc.queue）の中で、窓は約 0.2 秒あとに出る
// （診断 out/r101f/attr/s3_x1diag_*.json）。そのため窓を閉じずに、閉じたあとにしか出ないシナリオの窓を待っていた。版2は、窓が出るか列が空になるまで（最大5秒）待ってから読む。
// 判定の条件（計画 7.7 の X-1）は変えていない。版1の結果（out/s31/s3_x.json の X-1 不合格）もそのまま報告する。
// 修正版 S3 の補いの試験（計画 7.7、コードの前に書いた基準のとおり）：X-1・X-2・X-3・X-7（ブラウザ）。2026-12-06。
// 道具の部品（boot・PAGE・比べ方）は s3_wkdiag.js（s3_browser.js 版5 と同じもの）を写した。判定の条件は計画 7.7 の表のまま。
// node s3_x.js <html> <physics-v1 の状態.json> <out.json> <s3_browser.json（K の点を読む）> [modes=legacy,shadow,physics-v1] [parts=X1,X2,X3,X7]
//  X-1：残りの日ありのセーブを開いて止めた窓の文を読み、sc.endModal で閉じ、シナリオの窓が出るまで動かして写す。対照：残りの日の無いセーブでシナリオの窓が出たとき（N.lastDay だけ除く）。
//  X-2：1週間の K 回目でエラー → 取り消したあとを「エラーの無い1週間を、取り消した日の前の日までで止めた回」（1日目なら押す前）と比べる。やりなおしは同じ1週間の操作（同じ種）で対照と比べる。
//  X-3：HOOKS の最後が投げる（1日）→ 印が [host] hook、状態の一致、やりなおしの一致。
//  X-7：1日の取り消し（乱数の点・直接の注入 8 関数）のあと、同じ種で3日進めて、対照の3日と同じ。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { items, sameItems, h, normMark, diffKeys, deepPaths, dropMsKeys, dropArcAt, dropWall } = require('./s3_lib.js');
const hb = s => h(normMark(s ? JSON.parse(s) : null));
const [html, physF, outF, b3F, modesA, partsA] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow,physics-v1').split(','), PARTS = (partsA || 'X1,X2,X3,X7').split(',');
const R = { html: path.basename(html), checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, d, JSON.stringify(v).slice(0, 700)); put(); };
async function boot(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 240)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0; window.__rthrow = 0; window.__rthrew = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__rget = () => x; window.__rset = v => { x = (v >>> 0) || 1; };
    window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; if (window.__rthrow && window.__rcnt === window.__rthrow) { window.__rthrew = window.__rcnt; window.__rthrow = 0; throw new Error('S3 試験のエラー（ブラウザの乱数の ' + window.__rcnt + ' 回目）'); } return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(PAGE); return { b, p, errs };
}
const PAGE = `
window.__s3 = {
  ev: s => window.__tmEval(s),
  open(j) { try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; },
  snapS() { const G = window.__game, c0 = window.__rcnt, s = window.__tmEval('bp4TxSnap')(G); const bpm = s.bpm ? JSON.parse(JSON.stringify(s.bpm, (k, v) => k === 'ms' ? undefined : v)) : null;
    const A = G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); const fl = A && Array.isArray(A.g) ? A.g.map((e, i) => (e && e.st === 'saving' && now - (+e.at || 0) < 10000) ? i : -1).filter(i => i >= 0) : [];
    return { json: s.json, vol: JSON.stringify(s.vol), bpm: JSON.stringify(bpm), rng: window.__rget(), rcnt: window.__rcnt, snapDraws: window.__rcnt - c0, day: G.state.day, fl, sync: true }; },
  async settle(ms) { const t0 = Date.now(), lim = ms || 8000; const busy = () => { const G = window.__game, A = G && G.state && G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 10000 + lim).length : 0; };
    while (busy() && Date.now() - t0 < lim) await new Promise(r => setTimeout(r, 50)); return { left: busy(), waited: Date.now() - t0 }; },
  async snap() { const rng = window.__rget(), rc = window.__rcnt; const w = await window.__s3.settle(); const s = window.__s3.snapS(); s.rng = rng; s.rcnt0 = rc; s.sync = false; s.left = w.left; s.waited = w.waited; return s; },
  spans: null,
  arm() { const H = window.__solo.HOOKS; if (H.__s3) return; H.__s3 = H.slice(); H.forEach((f, i) => { H[i] = function () { const s = window.__rcnt; try { return f.apply(this, arguments); } finally { if (window.__s3.spans) window.__s3.spans.push({ hook: i, day: window.__game.state.day, from: s + 1, to: window.__rcnt }); } }; });
    window.__tmEval('(() => { const _a = soloAutoPrac; soloAutoPrac = function () { const s = window.__rcnt; window.__s3.pre && window.__s3.pre(); try { return _a.apply(this, arguments); } finally { if (window.__s3.spans) window.__s3.spans.push({ hook: "auto", day: window.__game.state.day, from: s + 1, to: window.__rcnt }); } }; })()'); },
  pre: null,
  day(seed, K) { const G = window.__game; window.__reseed(seed); const rs = window.__rget(); window.__rthrow = K ? window.__rcnt + K : 0; window.__rthrew = 0; const c0 = window.__rcnt; let thrown = null;
    try { G.soloNextDay(); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); }
    const notes = (G.morningNotes || []).map(String); G.morningNotes = []; window.__rthrow = 0;
    return { rngSeed: rs, rngEnd: window.__rget(), draws: window.__rcnt - c0, threwAt: window.__rthrew ? window.__rthrew - c0 : 0, thrown, notes: notes.filter(t => /処理のエラー|物理エンジンの設定/.test(t)).map(t => t.slice(0, 500)), nNotes: notes.length }; },
  async week(seed, K, days, auto) { const G = window.__game, N = G.state.npb; window.__reseed(seed); const rs = window.__rget(); window.__rthrow = K ? window.__rcnt + K : 0; window.__rthrew = 0; const c0 = window.__rcnt; const sc = { queue: [], say: (t) => { sc.said = t; } }; let thrown = null;
    try { await window.__tmEval('soloNext')(sc, G, N, days || 7, auto === false ? false : true); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); }
    window.__rthrow = 0; return { rngSeed: rs, rngEnd: window.__rget(), draws: window.__rcnt - c0, threwAt: window.__rthrew ? window.__rthrew - c0 : 0, thrown, said: sc.said, queue: sc.queue.map(q => ({ title: q.title, text: (q.text || []).join(' / ').slice(0, 400) })).filter(q => /処理のエラー|物理エンジンの設定/.test(q.title)), nQueue: sc.queue.length, day: G.state.day }; },
  // 直接の注入（B-1d）：エンジンの関数（同じスコープの名前）か毎日の処理 HOOKS の1つを、「元を呼んでから、n 回目に1回だけ投げる」関数にする（試験だけ）
  inject(fn, n) { window.__s3.injFired = 0;
    if (fn.indexOf('HOOK:') === 0) { const H = window.__solo.HOOKS, i = fn.slice(5) === 'last' ? H.length - 1 : +fn.slice(5), o = H[i]; let c = 0;
      H[i] = function () { const r = o.apply(this, arguments); if (++c === n) { H[i] = o; window.__s3.injFired = 1; throw new Error('S3 試験のエラー（毎日の処理 HOOKS[' + i + '] のあと）'); } return r; }; window.__s3.injUndo = () => { H[i] = o; }; return i; }
    window.__tmEval('(() => { const o = ' + fn + '; let c = 0; ' + fn + ' = function () { const r = o.apply(this, arguments); if (++c === ' + n + ') { ' + fn + ' = o; window.__s3.injFired = 1; throw new Error("S3 試験のエラー（' + fn + ' のあと）"); } return r; }; window.__s3.injUndo = () => { ' + fn + ' = o; }; })()'); return fn; },
  injEnd() { const f = window.__s3.injFired; try { window.__s3.injUndo && window.__s3.injUndo(); } catch (e) { } window.__s3.injUndo = null; return f; },
  async kmOne(seed) { const G = window.__game, N = G.state.npb; window.__reseed(seed); const rs = window.__rget(), c0 = window.__rcnt; const sc = { queue: [], say: (t) => { sc.said = t; } }; let thrown = null, ret = null;
    try { ret = await window.__tmEval('kmPlayOne')(sc, G, N); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); }
    return { rngSeed: rs, rngEnd: window.__rget(), draws: window.__rcnt - c0, thrown, ret: ret === true ? true : ret === false ? false : typeof ret, said: sc.said, queue: sc.queue.map(q => ({ title: q.title, text: (q.text || []).join(' / ').slice(0, 400) })).filter(q => /処理のエラー|物理エンジンの設定/.test(q.title)), nQueue: sc.queue.length }; },
  openM(j) { const c0 = window.__rcnt; window.__s3.open(j); const G = window.__game, N = G.state.npb; const notes = (G.morningNotes || []).map(String); G.morningNotes = [];
    return { draws: window.__rcnt - c0, notes: notes.filter(t => /物理エンジンの設定|処理のエラー/.test(t)).map(t => t.slice(0, 500)), nNotes: notes.length, lastDay: N ? N.lastDay : null, day: G.state.day, done: N && N.S ? N.S.done : null }; },
  info() { try { return window.__daytx ? window.__daytx.info() : null; } catch (e) { return 'err ' + e.message; } },
  phys() { let dec = null, n = null; try { dec = window.__tmEval('BP4').summary().decided; } catch (e) { dec = 'err'; } try { n = window.__tmEval('BP2_S').n; } catch (e) { n = 'err'; } return { inst: window.__bp2 ? window.__bp2.installed() : null, dec, n }; },
};`;
const tagsOf = (B, e0) => B.errs.slice(e0).map(x => (/^(?:console|pageerror): (\[[^\]]+\](?: [a-z]+)?)/.exec(x) || [null, '（印なし）'])[1]);
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
const IT = s => items(JSON.parse(s.json), { dropMs: true, inflight: s.sync ? s.fl : null });
const NJ = j => { const st = JSON.parse(j); if (st.npb) { if (st.npb.__hm) st.npb.__hm = dropMsKeys(st.npb.__hm); st.npb = dropWall(dropArcAt(st.npb)); } return st; };
const LEFT = s => (s && !s.sync && s.left) ? s.left : 0;
const cmp = (a, b) => { const A = { it: IT(a), vol: h(a.vol), bpm: hb(a.bpm) }, B = { it: IT(b), vol: h(b.vol), bpm: hb(b.bpm) }; const d = sameItems(A.it, B.it); if (A.vol !== B.vol) d.push('エンジンの一時記憶'); if (A.bpm !== B.bpm) d.push('物理の記録（状態の外）'); if (LEFT(a) || LEFT(b)) d.push('1035の記録の保存が終わらない'); return d; };
const lite = s => ({ it: IT(s), vol: h(s.vol), bpm: hb(s.bpm), rng: s.rng, day: s.day, left: LEFT(s) });
// M3：開く前にページを読みなおす
const ARM = async B => { B.armed = true; await B.p.evaluate(() => window.__s3.arm()); };
const RL = { n: 0, ms: 0 };
const OPEN = async (B, j) => { const t0 = Date.now(); await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); if (B.armed) await B.p.evaluate(() => window.__s3.arm()); RL.n++; RL.ms += Date.now() - t0; R.reload = RL; await B.p.evaluate(x => window.__s3.open(x), j); };
const { deepPaths: _dp } = require('./s3_lib.js');
const VJ = s => { try { return JSON.parse(s.vol); } catch (e) { return s.vol; } };
const dd = (a, b) => ({ items: cmp(a, b), state: _dp(NJ(a.json), NJ(b.json), 25), vol: _dp(VJ(a), VJ(b), 15) });
const DIRECT = ['processDay', 'evDispatch', 'deliverMorning', 'kmDaily', 'cpuFront', 'cpuFrontTeam', 'cpuForeign', 'farmSim'];
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'), B3 = JSON.parse(fs.readFileSync(b3F, 'utf8'));
  const Kof = (M, how) => [...new Set(B3.checks.filter(c => c.id.startsWith(`B-1[${M}] ${how} K=`)).map(c => +c.id.split('K=')[1]))];
  const B = await boot(html); await ARM(B); const p = B.p;
  const ver = await p.evaluate(() => window.__tmEval('BP2_VER').model); R.ver = ver;   // s3_browser と同じ作り方（shadow の版はページから読む）
  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = ver; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
  const last = () => p.evaluate(() => { const i = window.__s3.info(); return { n: i.n, stop: i.stop, last: (i.log || []).slice(-1)[0] || null }; });
  const cal = () => p.evaluate(() => { const G = window.__game, d = window.__tmEval('dateOf')(G, G.state.day); return Date.UTC(d.year, d.month - 1, d.dom) / 864e5; });
  for (const M of MODES) {
    const STJ = ST[M];
    if (PARTS.includes('X2')) {
      for (const K of Kof(M, '1週間')) {
        await OPEN(B, STJ); const c0 = await cal(); const i0 = await last();
        const r = await p.evaluate(k => window.__s3.week('w1', k, 7), K); const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await last(); const cE = await cal(); const pDays = Math.round(cE - c0);
        const t2r = await p.evaluate(() => window.__s3.week('w2', 0, 7)); const t2 = await p.evaluate(() => window.__s3.snap());
        await OPEN(B, STJ); if (pDays > 0) await p.evaluate(d => window.__s3.week('w1', 0, d), pDays); const ctl = await p.evaluate(() => window.__s3.snap());
        const c2r = await p.evaluate(() => window.__s3.week('w2', 0, 7)); const c2 = await p.evaluate(() => window.__s3.snap());
        const rolled = i1.n === i0.n + 1, d1 = cmp(ctl, s1), d2 = cmp(c2, t2);
        C(`X-2[${M}] 1週間 K=${K}`, '1週間の途中のエラー：取り消したあとが「エラーの無い1週間を、取り消した日の前の日までで止めた回」（1日目なら押す前）と同じ。やりなおしの1週間（同じ種）のあとも対照と同じ',
          rolled && d1.length === 0 && d2.length === 0 && t2r.draws === c2r.draws, { rolled, cause: i1.last && i1.last.cause, pDays, said: r.said, diff: d1, resumeDiff: d2, draws: [c2r.draws, t2r.draws], day: [ctl.day, s1.day, c2.day, t2.day] });
      }
    }
    if (PARTS.includes('X3')) {
      await OPEN(B, STJ); const s0 = await p.evaluate(() => window.__s3.snap()); const i0 = await last();
      await p.evaluate(() => window.__s3.inject('HOOK:last', 1)); const r = await p.evaluate(() => window.__s3.day('b1', 0)); const fired = await p.evaluate(() => window.__s3.injEnd());
      const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await last(); const t1r = await p.evaluate(() => window.__s3.day('b1', 0)); const t1 = await p.evaluate(() => window.__s3.snap());
      await OPEN(B, STJ); const c1r = await p.evaluate(() => window.__s3.day('b1', 0)); const c1 = await p.evaluate(() => window.__s3.snap());
      const cause = i1.last && i1.last.cause, d = cmp(s0, s1), d2 = cmp(c1, t1);
      C(`X-3[${M}] 1日 HOOK:last`, 'HOOKS の最後が投げる（1日）：記録の印が [host] hook（計画 7.2-8）。状態が前と同じ。やりなおすと対照と同じ',
        !!fired && i1.n === i0.n + 1 && cause === '[host] hook' && d.length === 0 && d2.length === 0 && t1r.draws === c1r.draws, { fired, cause, diff: d, resumeDiff: d2, draws: [c1r.draws, t1r.draws], notes: r.notes });
    }
    if (PARTS.includes('X7')) {
      await OPEN(B, STJ); const cr = []; for (const sd of ['x1', 'x2', 'x3']) cr.push(await p.evaluate(s => window.__s3.day(s, 0), sd)); const c3 = await p.evaluate(() => window.__s3.snap());
      const cases = [...Kof(M, '1日').map(K => ({ k: 'K=' + K, K })), ...DIRECT.map(fn => ({ k: fn, fn }))];
      for (const cs of cases) {
        await OPEN(B, STJ); const i0 = await last();
        if (cs.fn) await p.evaluate(f => window.__s3.inject(f, 1), cs.fn);
        await p.evaluate(k => window.__s3.day('b1', k), cs.K || 0); const fired = cs.fn ? await p.evaluate(() => window.__s3.injEnd()) : 1; const i1 = await last();
        const tr = []; for (const sd of ['x1', 'x2', 'x3']) tr.push(await p.evaluate(s => window.__s3.day(s, 0), sd)); const t3 = await p.evaluate(() => window.__s3.snap());
        const rolled = i1.n === i0.n + 1, d = cmp(c3, t3), dr = tr.map((x, i) => x.draws === cr[i].draws);
        C(`X-7[${M}] 1日 ${cs.k}`, '1日の取り消しのあと、同じ種で3日進めると、対照の3日と同じ（状態の項目・一時記憶・物理の記録・乱数の数）', fired ? (rolled && d.length === 0 && dr.every(Boolean)) : null,
          { fired: !!fired, rolled, cause: i1.last && i1.last.cause, diff: d, drawsSame: dr, day: [c3.day, t3.day] });
      }
    }
    if (PARTS.includes('X1') && M === MODES[0]) {
      const shot = () => p.evaluate(async () => { const G = window.__game, sc = G.ui && G.ui(); const mt = () => sc && sc.modal ? String(sc.modal.title || '') + '\n' + [].concat(sc.modal.lines || sc.modal.text || sc.modal.note || []).join('\n') : '';
        const tq = Date.now(); while (Date.now() - tq < 5000 && sc && !sc.modal && sc.queue && sc.queue.length) await new Promise(r => setTimeout(r, 50)); const qWait = Date.now() - tq;
        const first = mt(), firstKind = sc && sc.modal ? sc.modal.kind : null; let closed = false;
        if (sc && sc.modal && !/シナリオ/.test(String(sc.modal.title || ''))) { sc.endModal(0); closed = true; }
        const t0 = Date.now(); while (Date.now() - t0 < 5000 && !(sc.modal && /シナリオ/.test(String(sc.modal.title || '')))) await new Promise(r => setTimeout(r, 50));
        return { first: first.slice(0, 600), firstKind, closed, scen: !!(sc.modal && /シナリオ/.test(String(sc.modal.title || ''))), waited: Date.now() - t0, qWait, queue: sc && sc.queue ? sc.queue.length : null }; });
      const jn = STJ, jp = variant(STJ, N => { N.bpMode = 'physics-v9'; N.lastDay = Number(N.lastDay) - 1; }), jn9 = variant(STJ, N => { N.bpMode = 'physics-v9'; });
      for (const [vk, J0, J1] of [['physics-v9', jn9, jp]]) {
        await OPEN(B, J0); const a = await shot(); const sn = await p.evaluate(() => window.__s3.snap());
        const i0 = await last(); await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); if (B.armed) await B.p.evaluate(() => window.__s3.arm());
        const op = await p.evaluate(x => window.__s3.openM(x), J1); const bq = await shot(); const sp = await p.evaluate(() => window.__s3.snap()); const ip = await last();
        const o = JSON.parse(sp.json), nL = JSON.parse(sn.json).npb.lastDay, pendKept = Number(o.npb.lastDay) === Number(nL) - 1; o.npb.lastDay = nL; const d = cmp(sn, { ...sp, json: JSON.stringify(o) });
        const msg = bq.first + '\n' + (op.notes || []).join('\n'), msgOK = /物理エンジン/.test(msg) && /選びなおす/.test(msg) && /何も進めていない/.test(msg);
        C(`X-1[${M}・${vk}・プロ野球を開く（残りの日あり）]`, '止めた窓に理由と選びなおし方。乱数 0 回。窓を閉じてシナリオの窓が出たあとの写しが、残りの日の無いセーブでシナリオの窓が出たときと同じ（N.lastDay だけ除く）',
          pendKept && msgOK && op.draws === 0 && a.scen && bq.scen && d.length === 0, { pendKept, msgOK, draws: op.draws, ctlScen: a.scen, scen: bq.scen, closed: bq.closed, firstKind: bq.firstKind, diff: d, msg: bq.first.slice(0, 300), waited: [a.waited, bq.waited], qWait: [a.qWait, bq.qWait] });
      }
    }
  }
  await B.b.close(); const f = R.checks.filter(c => c.st === 'FAIL').length, n = R.checks.filter(c => c.st === 'PASS').length; console.log(`SUMMARY pass ${n} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
