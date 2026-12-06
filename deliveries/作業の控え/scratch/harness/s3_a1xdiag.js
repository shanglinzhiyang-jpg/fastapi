// S3 の診断（判定はしない）：s3_browser の A-1x「プロ野球を開く（残りの日あり）」の不合格（全選手・セーブ全体の差、窓の文が空）の中身。2026-12-06 22:38。s3_wkdiag.js の頭（s3_browser 版5 の道具）をそのまま使う。版2（22:38）：物理の窓をタップで閉じたあとも記録。
// node s3_a1xdiag.js <htmlA（使わない）> <html> <physics-v1 の状態.json> <out.json>
// ・ブラウザの乱数：ページのスクリプトより前に、種を入れなおせて、状態を読み書きでき、引いた回数を数え、K 回目に例外を投げられる Math.random を入れる（試験だけ）。
// ・1日＝G.soloNextDay（ホストの1日）。1週間＝soloNext(sc, G, N, 7, true)（「次の日へ ▶ 1週間」と同じ関数。自動の練習つき）。
// ・比べる中身：bp4TxSnap(G).json（セーブと同じ中身：__hm を含む）を s3_lib の項目に分けたハッシュ＋エンジンの一時記憶（hmVolatile）＋物理の記録（BP2.mark、時間 ms を除く）。
//   乱数はブラウザではもどせない（計画 L1）。乱数の状態は記録だけして、やりなおしの比べでは試験の乱数を対照のその日の前の位置にもどしてから進める（B-2）。
// 版4（2026-12-06 測り方の直し。合否の基準は変えない。報告に書く）
//   M1：比べる写しは、1035 の詳しい記録の一覧（ai1035Arc.g[]）の IndexedDB への保存が終わるのを待ってから取る（最大8秒。保存を始めて間もない 'saving' だけを待つ）。
//       待っても終わらない一覧は「1035の記録の保存が終わらない」として差に数える（G-9 の直しを確かめる所）。
//   M1b：1週間の各日の頭に同期で取る写し（待てない）は、保存の途中だった一覧の st を、保存が終わったときの 'ok' として比べる（s3_lib の inflight）。
//   M2：壁の時計から作る名前（ai1035Arc.id・g[].k2 の先頭・tm.run.startSave/at）を比べない（s3_lib の dropMs）。
//   M3：セーブを開く前に毎回ページを読みなおす（新しいページで1回ずつ測るのと同じ。前の回のページの記憶が残らない）。同じページで開きなおした回は B-0s に参考として記録する。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// 版5（2026-12-06 17:10）：A-1 を計画のとおりにそろえた（版4までは「physics-v9」「版 bp-0.9」×「1日（ホストの1日）」「1週間」だけで、計画の A-1 より少なかった）。
//   A-1x：未知のモード4種（physics-v9・PHYSICS-V1・空の文字・数の2）と版のちがい（bp-9.9）× 5つの操作（次の日へ・1週間・監督の次の試合へ・プロ野球を開く（残りの日あり）・眠る＝ホストの1日）。
//   A-3 を shadow・physics-v1 にも（版4までは legacy だけ）。合否の基準は計画の A-1・A-3 のまま（あとから変えていない）。最終の版 O57z3 の試験（r101f）の前に足した。
// M5（2026-12-06 17:05）：開く前にタイトルの花火（window.__TitleFX）を止める。本物の流れ（新しく始める・続きから）はタイトルを出るとき FX('stop') を呼ぶが、
//   試験はタイトルを通らず openNPB を直接呼ぶので、花火が裏で動きつづけ、Math.random（試験では数える乱数）を引いていた（s3_idle：3モードとも 3 秒で 1300〜2300 回）。
const { items, sameItems, h, normMark, diffKeys, deepPaths, dropMsKeys, dropArcAt, dropWall } = require('./s3_lib.js');
const hb = s => h(normMark(s ? JSON.parse(s) : null));
const [htmlA, htmlB, physF, outF, modesA, maxA, Ks] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow,physics-v1').split(','), MAXP = +(maxA || 8), SCAN = 24; // MAXP：取り消しが起きた点のうち、全部を比べる点の数（1日・1週間それぞれ）。SCAN：等間隔に試す点の数
const R = { before: path.basename(htmlA), after: path.basename(htmlB), checks: [], runs: {} };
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
// ---- 主（診断）----
const scQ = () => { const G = window.__game; const sc = G.ui ? G.ui() : (G.stack || [])[G.stack.length - 1]; if (!sc) return { none: true, n: (G.stack || []).length };
  return { n: G.stack.length, name: sc.constructor && sc.constructor.name, queue: (sc.queue || []).map(q => String(q.title) + '：' + (q.text || []).join(' / ').slice(0, 260)), modal: sc.modal ? JSON.stringify(sc.modal).slice(0, 260) : null, notes: (G.morningNotes || []).map(t => String(t).slice(0, 200)) }; };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'); const out = { html: path.basename(htmlB), cases: [] };
  const B = await boot(htmlB); await ARM(B); const p = B.p;
  const OPENM = async j => { await p.reload({ waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE); if (B.armed) await p.evaluate(() => window.__s3.arm()); const r = await p.evaluate(x => window.__s3.openM(x), j);
    for (let i = 0; i < 60; i++) { const n = await p.evaluate(() => (window.__game.stack || []).length); if (n) break; await p.waitForTimeout(100); } await p.waitForTimeout(300); r.sc = await p.evaluate(`(${scQ.toString()})()`); return r; };
  const part = s => { const st = NJ(s.json), N = st.npb || {}; return { L: N.L, mgr: N.mgr, me: N.me }; };
  const VX = { 'legacy（有効・対照）': N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }, 'physics-v9': N => { N.bpMode = 'physics-v9'; }, '版 bp-9.9': N => { N.bpMode = 'physics-v1'; N.bpModeVer = 'bp-9.9'; } };
  for (const [vk, vf] of Object.entries(VX)) {
    const jn = variant(physJ, vf), jp = variant(physJ, N => { vf(N); N.lastDay = Number(N.lastDay) - 1; });
    const on = await OPENM(jn); const sn = await p.evaluate(() => window.__s3.snap());
    const on2 = await OPENM(jn); const sn2 = await p.evaluate(() => window.__s3.snap());
    const op = await OPENM(jp); const sp = await p.evaluate(() => window.__s3.snap());
    // 版2：物理の窓を、画面をタップして閉じる（本物の操作）。そのあと、難易度の窓が出て scen.busy が付くか・セーブの中身が残りの日の無い回と同じになるか
    const dis = []; for (let i = 0; i < 6; i++) { const m = await p.evaluate(() => { const sc = window.__game.ui ? window.__game.ui() : null; return sc && sc.modal ? { kind: sc.modal.kind, title: sc.modal.title } : null; }); dis.push(m); if (!m || m.title !== '物理エンジンの設定') break; await p.mouse.click(195, 700); await p.waitForTimeout(600); }
    const spD = await p.evaluate(() => window.__s3.snap()); const busyD = await p.evaluate(() => { const N = window.__game.state.npb; return N && N.mgr && N.mgr.scen ? N.mgr.scen.busy : 'none'; });
    const oD = JSON.parse(spD.json); if (oD.npb) oD.npb.lastDay = JSON.parse(sn.json).npb.lastDay; const spDN = { ...spD, json: JSON.stringify(oD) };
    const o = JSON.parse(sp.json); const lastP = o.npb ? o.npb.lastDay : null; if (o.npb) o.npb.lastDay = JSON.parse(sn.json).npb.lastDay; const spN = { ...sp, json: JSON.stringify(o) };
    const c = { vk, open: { noPend: { draws: on.draws, lastDay: on.lastDay, day: on.day, sc: on.sc, notes: on.notes, nNotes: on.nNotes }, pend: { draws: op.draws, lastDay: op.lastDay, lastDayInSave: lastP, day: op.day, sc: op.sc, notes: op.notes, nNotes: op.nNotes } },
      noPendSelf: { items: cmp(sn, sn2), paths: _dp(part(sn), part(sn2), 25) }, pendVsNoPend: { items: cmp(sn, spN), paths: _dp(part(sn), part(spN), 40), all: _dp(NJ(sn.json), NJ(spN.json), 40) }, afterDismiss: { modals: dis, busy: busyD, items: cmp(sn, spDN), all: _dp(NJ(sn.json), NJ(spDN.json), 40) } };
    out.cases.push(c); console.log(JSON.stringify(c).slice(0, 2500)); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); }
  await B.b.close(); console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
