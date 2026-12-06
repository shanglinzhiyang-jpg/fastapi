// 修正版 S3 のブラウザの受入試験（計画 3章 A-1・A-3・B-1〜B-6）
// node s3_browser.js <html直す前 O57x> <html直した版 O57y> <physics-v1 の状態.json> <out.json> [modes=legacy,shadow,physics-v1] [maxPts=7]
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
const [htmlA, htmlB, physF, outF, modesA, maxA] = process.argv.slice(2);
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
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  const ver = await (async () => { const B = await boot(htmlB); const v = await B.p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model, daytx: window.__tmEval('DAYTX_VER') })); await B.b.close(); return v; })();
  R.ver = ver; console.log('ver', JSON.stringify(ver));
  const ST = {
    'physics-v1': variant(physJ, N => { delete N.bpExtras; }),
    shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = ver.bp2; delete N.bpExtras; }),
    legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }),
    unknown: variant(physJ, N => { N.bpMode = 'physics-v9'; }),
    oldver: variant(physJ, N => { N.bpModeVer = 'bp-0.9'; }),
  };
  // ---- A-1・A-3：始める前の検査（1日・1週間）。同じページで選びなおして再開 ----
  { const B = await boot(htmlB), p = B.p; await ARM(B);
    for (const [k, nm] of [['unknown', '未知のモード physics-v9'], ['oldver', 'physics-v1 の版のちがい（bp-0.9）']]) {
      for (const how of ['1日', '1週間']) {
        await OPEN(B, ST[k]); const s0 = await p.evaluate(() => window.__s3.snap()); const i0 = await p.evaluate(() => window.__s3.info());
        const r = how === '1日' ? await p.evaluate(() => window.__s3.day('a1', 0)) : await p.evaluate(() => window.__s3.week('a1', 0, 7));
        const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await p.evaluate(() => window.__s3.info()); const d = cmp(s0, s1);
        const msg = how === '1日' ? (r.notes || []).join('\n') : (r.queue || []).map(q => q.title + ' ' + q.text).join('\n');
        C(`A-1[${k}・${how}]`, `${nm}で${how}：始める前に止まり、日付・日程・選手・成績・練習・経験値・疲労・物理・セーブの中身が前と同じ。乱数を1回も引かない。理由と選びなおし方の窓が出る`,
          d.length === 0 && r.draws === 0 && r.rngEnd === r.rngSeed && i1.stop === i0.stop + 1 && /物理エンジン/.test(msg) && /選びなおす/.test(msg) && /何も進めていない/.test(msg), { diff: d, draws: r.draws, rng: [r.rngSeed, r.rngEnd], day: [s0.day, s1.day], stop: [i0.stop, i1.stop], msg: msg.slice(0, 300), thrown: r.thrown });
      }
    }
    // A-3：同じページで legacy を選びなおす → 1日。土台の legacy のセーブを開いて1日進めた回と同じ
    await OPEN(B, ST.unknown); await p.evaluate(() => window.__s3.day('a1', 0));
    const rs = await p.evaluate(() => { const N = window.__game.state.npb; const s = window.__bp2.setMode(N, 'legacy'); return { ok: s && s.ok, err: s && s.err }; });
    const r3 = await p.evaluate(() => window.__s3.day('a3', 0)); const s3 = await p.evaluate(() => window.__s3.snap());
    await OPEN(B, ST.legacy); const rL = await p.evaluate(() => window.__s3.day('a3', 0)); const sL = await p.evaluate(() => window.__s3.snap());
    const dd = cmp(s3, sL).filter(x => x !== 'セーブ全体' && x !== '物理（セーブの中）');
    C('A-3', '未知のモードで止まったあと、物理エンジンの設定で legacy を選びなおすと進み、土台の legacy のセーブで1日進めた回と、日付・選手・成績・練習・乱数が同じ（物理の設定の項目そのものは選びなおしの記録があるので除く）',
      !!(rs.ok && dd.length === 0 && r3.draws === rL.draws && s3.rng === sL.rng && s3.day === sL.day), { reselect: rs, diff: dd, diffAll: cmp(s3, sL), draws: [r3.draws, rL.draws], rng: [s3.rng, sL.rng] });
    try {   // 版5 の追加：道具のエラーで、あとの B〜の試験を止めない
    // ---- A-1x（版5）：計画 A-1 の全部（未知のモード4種と版のちがい × 5つの操作） ----
    const OPENM = async j => { await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); if (B.armed) await B.p.evaluate(() => window.__s3.arm()); RL.n++; R.reload = RL; return B.p.evaluate(x => window.__s3.openM(x), j); };
    const VX = { 'physics-v9': N => { N.bpMode = 'physics-v9'; }, 'PHYSICS-V1': N => { N.bpMode = 'PHYSICS-V1'; }, '空の文字': N => { N.bpMode = ''; }, '数の2': N => { N.bpMode = 2; }, '版 bp-9.9': N => { N.bpMode = 'physics-v1'; N.bpModeVer = 'bp-9.9'; } };
    const msgOK = m => /物理エンジン/.test(m) && /選びなおす/.test(m) && /何も進めていない/.test(m);
    for (const [vk, vf] of Object.entries(VX)) {
      const jv = variant(physJ, vf);
      for (const [ok, run, pick] of [
        ['次の日へ', () => p.evaluate(() => window.__s3.week('a1x', 0, 1, false)), r => (r.queue || []).map(q => q.title + ' ' + q.text).join('\n')],
        ['1週間', () => p.evaluate(() => window.__s3.week('a1x', 0, 7)), r => (r.queue || []).map(q => q.title + ' ' + q.text).join('\n')],
        ['監督の次の試合へ', () => p.evaluate(() => window.__s3.kmOne('a1x')), r => (r.queue || []).map(q => q.title + ' ' + q.text).join('\n')],
        ['眠る（ホストの1日）', () => p.evaluate(() => window.__s3.day('a1x', 0)), r => (r.notes || []).join('\n')]]) {
        await OPEN(B, jv); const s0 = await p.evaluate(() => window.__s3.snap()); const i0 = await p.evaluate(() => window.__s3.info());
        const r = await run(); const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await p.evaluate(() => window.__s3.info()); const d = cmp(s0, s1), msg = pick(r);
        C(`A-1x[${vk}・${ok}]`, `物理のモードが「${vk}」のセーブで${ok}：始める前に止まり、日付・日程・選手・成績・練習・経験値・疲労・物理・セーブの中身が前と同じ。乱数を1回も引かない。理由と選びなおし方の窓が出る`,
          d.length === 0 && r.draws === 0 && r.rngEnd === r.rngSeed && !r.thrown && i1.stop === i0.stop + 1 && msgOK(msg), { diff: d, draws: r.draws, rng: [r.rngSeed, r.rngEnd], thrown: r.thrown, day: [s0.day, s1.day], stop: [i0.stop, i1.stop], msg: msg.slice(0, 300) });
      }
      // プロ野球を開く（残りの日あり）：lastDay を1日前にしたセーブを開く。残りの日の処理（advance）が始める前に止まる。比べる相手は、同じモードで残りの日の無いセーブを開いた回（lastDay だけそろえる）
      { const jn = jv, jp = variant(physJ, N => { vf(N); N.lastDay = Number(N.lastDay) - 1; });
        const on = await OPENM(jn); const sn = await p.evaluate(() => window.__s3.snap()); const inn = await p.evaluate(() => window.__s3.info());
        const op = await OPENM(jp); const sp = await p.evaluate(() => window.__s3.snap()); const ip = await p.evaluate(() => window.__s3.info());
        const o = JSON.parse(sp.json); const pendKept = o.npb && Number(o.npb.lastDay) === Number(JSON.parse(sn.json).npb.lastDay) - 1; if (o.npb) o.npb.lastDay = JSON.parse(sn.json).npb.lastDay; const spN = { ...sp, json: JSON.stringify(o) };
        const d = cmp(sn, spN), msg = (op.notes || []).join('\n');
        C(`A-1x[${vk}・プロ野球を開く（残りの日あり）]`, `物理のモードが「${vk}」で残りの日があるセーブを開く：残りの日の処理の前に止まり、残りの日のまま（lastDay が進まない）。ほかは残りの日の無いセーブを開いた回と同じ。開くときに引いた乱数の数も同じ（S3 が引かない）。理由と選びなおし方`,
          pendKept && d.length === 0 && op.draws === on.draws && ip.stop === inn.stop + 1 && msgOK(msg), { pendKept, diff: d, draws: [on.draws, op.draws], lastDay: [on.lastDay, op.lastDay], stop: [inn.stop, ip.stop], msg: msg.slice(0, 300) }); }
    }
    // ---- A-3（版5）：shadow・physics-v1 を選びなおしても、最初からそのモードのセーブと同じ ----
    for (const M of ['shadow', 'physics-v1']) {
      const jU = variant(physJ, N => { delete N.bpExtras; N.bpMode = 'physics-v9'; });
      await OPEN(B, jU); const rStop = await p.evaluate(() => window.__s3.day('a1', 0));
      const rs = await p.evaluate(m => { const N = window.__game.state.npb; const s = window.__bp2.setMode(N, m); return { ok: s && s.ok, err: s && s.err }; }, M);
      const r3 = await p.evaluate(() => window.__s3.day('a3', 0)); const s3 = await p.evaluate(() => window.__s3.snap());
      await OPEN(B, ST[M]); const rM = await p.evaluate(() => window.__s3.day('a3', 0)); const sM = await p.evaluate(() => window.__s3.snap());
      const dd = cmp(s3, sM).filter(x => x !== 'セーブ全体' && x !== '物理（セーブの中）');
      C(`A-3[${M}]`, `未知のモードで止まったあと、物理エンジンの設定で ${M} を選びなおすと進み、最初から ${M} のセーブで1日進めた回と、日付・選手・成績・練習・乱数が同じ（物理の設定の項目そのものとセーブ全体は、選びなおしの記録があるので除く）`,
        !!(rStop.draws === 0 && rs.ok && dd.length === 0 && r3.draws === rM.draws && s3.rng === sM.rng && s3.day === sM.day), { stopDraws: rStop.draws, reselect: rs, diff: dd, diffAll: cmp(s3, sM), draws: [r3.draws, rM.draws], rng: [s3.rng, sM.rng], day: [s3.day, sM.day] });
    }
    } catch (e) { C('A-1x・A-3x[道具のエラー]', '版5 で足した A-1x・A-3（shadow・physics-v1）の道具がエラーで止まった（試験の結果ではない）', false, { err: String(e && e.stack || e).slice(0, 600) }); }
    R.errsA = B.errs.slice(0, 6); await B.b.close(); }
  // ---- B：途中のエラー（各モード） ----
  for (const M of MODES) {
    const run = R.runs[M] = {};
    const B = await boot(htmlB), p = B.p; await ARM(B);
    // 対照（2回：同じページで開きなおしても同じになるか＝試験の前提）
    const ctl = async (seed) => { await OPEN(B, ST[M]); const s0 = await p.evaluate(() => window.__s3.snap()); await p.evaluate(() => { window.__s3.spans = []; }); const r = await p.evaluate(s => window.__s3.day(s, 0), seed); const sp = await p.evaluate(() => { const x = window.__s3.spans; window.__s3.spans = null; return x; }); const s1 = await p.evaluate(() => window.__s3.snap()); return { s0, s1, r, sp }; };
    const c1 = await ctl('b1'), c2 = await ctl('b1');
    C(`B-0[${M}]`, '試験の前提：ページを読みなおしてセーブを開き（M3）、同じ乱数で1日進めると、2回とも同じ', cmp(c1.s1, c2.s1).length === 0 && c1.r.draws === c2.r.draws && c1.s1.rng === c2.s1.rng, { diff: cmp(c1.s1, c2.s1), keys: cmp(c1.s1, c2.s1).length ? diffKeys(JSON.parse(c1.s1.json), JSON.parse(c2.s1.json)) : [], deep: cmp(c1.s1, c2.s1).length ? deepPaths(NJ(c1.s1.json), NJ(c2.s1.json), 30) : [], left: [c1.s1.left, c2.s1.left], waited: [c1.s1.waited, c2.s1.waited], draws: [c1.r.draws, c2.r.draws], spans: c1.sp.filter(s => s.to >= s.from).length, snapDraws: c1.s0.snapDraws });
    // B-0s（参考・判定しない）：ページを読みなおさずに、同じページで開きなおした回。前の回のページの記憶が残る所を記録する（直す前からある動き。報告に書く）
    { await OPEN(B, ST[M]); await p.evaluate(() => window.__s3.day('b1', 0)); const x1 = await p.evaluate(() => window.__s3.snap()); await p.evaluate(j => window.__s3.open(j), ST[M]); await p.evaluate(() => window.__s3.day('b1', 0)); const x2 = await p.evaluate(() => window.__s3.snap());
      C(`B-0s[${M}]`, '参考（判定しない）：ページを読みなおさずに同じページで同じセーブを開きなおし、同じ乱数で1日進めた2回のちがい（前の回のページの記憶が残る所）', null, { diff: cmp(x1, x2), deep: deepPaths(NJ(x1.json), NJ(x2.json), 20), bpmDeep: deepPaths(normMark(JSON.parse(x1.bpm)), normMark(JSON.parse(x2.bpm)), 6), volSame: h(x1.vol) === h(x2.vol), rngSame: x1.rng === x2.rng }); }
    // エラーの点（1日）：範囲ごとに最初・真ん中・最後 → 多ければ等間隔
    const pick = (sp, max, base0, total) => { const set = new Map(); for (const s of sp) { const len = s.to - s.from + 1; if (len <= 0) continue; for (const k of [s.from, s.from + 1, s.from + Math.floor(len / 2), s.to - 1, s.to]) if (k >= s.from && k <= s.to) set.set(k - base0, { K: k - base0, hook: s.hook, day: s.day }); }
      const tot = total || 0; for (let i = 0; i < SCAN; i++) { const K = 1 + Math.floor((i + 0.5) * tot / SCAN); const s = sp.find(x => K + base0 >= x.from && K + base0 <= x.to); if (!set.has(K)) set.set(K, { K, hook: s ? s.hook : 'host', day: s ? s.day : null }); } return [...set.values()].sort((a, b) => a.K - b.K); };
    const base0 = c1.s0.rcnt; const pts1 = pick(c1.sp, MAXP, base0, c1.r.draws);
    let nF = 0, nFp = 0, nN = 0; const swal = {};
    for (const q of pts1) {
      const e0 = B.errs.length; await OPEN(B, ST[M]); const s0 = await p.evaluate(() => window.__s3.snap()); const i0 = await p.evaluate(() => window.__s3.info());
      const r = await p.evaluate(a => window.__s3.day('b1', a), q.K); const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await p.evaluate(() => window.__s3.info());
      const rolled = i1.n > i0.n, d = cmp(s0, s1);
      if (rolled) { nF++;
        // B-2：やりなおし（試験の乱数を対照のその日の前の位置にもどす＝同じ種）→ 対照と同じ
        const r2 = await p.evaluate(() => window.__s3.day('b1', 0)); const s2 = await p.evaluate(() => window.__s3.snap()); const d2 = cmp(s2, c1.s1);
        const last = i1.log[i1.log.length - 1] || {}; const msg = (r.notes || []).join('\n');
        const ok = d.length === 0 && s1.day === s0.day && d2.length === 0 && s2.rng === c1.s1.rng && r2.draws === c1.r.draws && /処理のエラー/.test(msg) && /取り消して/.test(msg) && (M === 'physics-v1' || !/物理/.test(msg.replace(/物理エンジン（physics-v1）/g, '')));
        if (ok) nFp++;
        C(`B-1[${M}] 1日 K=${q.K}`, `毎日の処理 ${q.hook}（${q.day}日目）の途中でエラー → その日を全部取り消し（日付・日程・選手・一軍と二軍の成績・練習・経験値・疲労・物理・一時記憶が前と同じ）。乱数は記録だけ（L1）。やりなおすと対照と同じ（B-2）`, ok,
          { cause: last.cause, where: last.where, diff: d, day: [s0.day, s1.day], rngMoved: s1.rng !== s0.rng, drawsInFailedDay: r.draws, resume: { diff: d2, draws: [r2.draws, c1.r.draws], rng: s2.rng === c1.s1.rng }, msg: msg.slice(0, 260), thrown: r.thrown });
      } else { nN++; const tg = tagsOf(B, e0).join(' ') || (r.threwAt ? '（記録なし＝黙って受けとめた）' : '（エラーを起こす前に1日が終わった）'); (swal['1日 ' + tg] = swal['1日 ' + tg] || []).push(q.K);
        if ((run.non || []).length < 6) (run.non = run.non || []).push({ K: q.K, s1: lite(s1), draws: r.draws, tag: tg }); }
    }
    // 1週間：対照（日ごとの写し）→ 点を選んで途中でエラー → 止まった日の前と一致・残りを進めない・その日をやりなおすと対照の同じ日と同じ
    await OPEN(B, ST[M]);
    await p.evaluate(() => { window.__s3.days = []; window.__s3.pre = () => { const s = window.__s3.snapS(); window.__s3.days.push({ s, c: window.__rcnt }); }; window.__s3.spans = []; });
    const w0 = await p.evaluate(() => window.__s3.snap()); const cw = await p.evaluate(() => window.__s3.week('w1', 0, 7));
    const cwDays = await p.evaluate(() => { const d = window.__s3.days.map(x => ({ s: x.s, c: x.c })); window.__s3.pre = null; return d; }); const cwSp = await p.evaluate(() => { const x = window.__s3.spans; window.__s3.spans = null; return x; }); const cwEnd = await p.evaluate(() => window.__s3.snap());
    run.weekCtl = { draws: cw.draws, days: cwDays.length, endDay: cwEnd.day };
    const ptsW = pick(cwSp, MAXP, w0.rcnt, cw.draws);
    for (const q of ptsW) {
      const e0 = B.errs.length; await OPEN(B, ST[M]); const i0 = await p.evaluate(() => window.__s3.info());
      await p.evaluate(() => { window.__s3.days = []; window.__s3.pre = () => { window.__s3.days.push({ s: window.__s3.snapS(), c: window.__rcnt }); }; });
      const r = await p.evaluate(a => window.__s3.week('w1', a, 7), q.K); const i1 = await p.evaluate(() => window.__s3.info()); const ds = await p.evaluate(() => { const d = window.__s3.days; window.__s3.pre = null; return d; }); const s1 = await p.evaluate(() => window.__s3.snap());
      if (i1.n > i0.n) { nF++;
        const di = ds.length - 1, sPre = ds[di].s, d = cmp(sPre, s1), dc = cmp(cwDays[di].s, sPre); const last = i1.log[i1.log.length - 1] || {};
        // やりなおし：その日の頭の乱数（対照の同じ日の頭の位置）にもどして、その日（自動の練習＋1日）を進める → 対照の次の日の頭と同じ
        const nextCtl = cwDays[di + 1] ? cwDays[di + 1].s : cwEnd;
        const r2 = await p.evaluate(async (rng) => { window.__rset(rng); const G = window.__game, N = G.state.npb; const c0 = window.__rcnt; window.__tmEval('soloAutoPrac')(G, N); G.soloNextDay(); G.morningNotes = []; return { draws: window.__rcnt - c0 }; }, cwDays[di].s.rng);
        const s2 = await p.evaluate(() => window.__s3.snap()); const d2 = cmp(s2, nextCtl);
        const msg = (r.queue || []).map(x => x.title + ' ' + x.text).join('\n');
        const ok = d.length === 0 && dc.length === 0 && s1.day === sPre.day && d2.length === 0 && s2.rng === nextCtl.rng && /処理のエラー/.test(msg) && /処理のエラーで止めた/.test(r.said || '');
        if (ok) nFp++;
        C(`B-1[${M}] 1週間 K=${q.K}`, `1週間の${di + 1}日目の ${q.hook} の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2）`, ok,
          { cause: last.cause, where: last.where, dayIdx: di, diff: d, prevSameAsCtl: dc.length === 0, day: [sPre.day, s1.day], said: r.said, resume: { diff: d2, rng: s2.rng === nextCtl.rng }, msg: msg.slice(0, 260), thrown: r.thrown });
      } else { nN++; const tg = tagsOf(B, e0).join(' ') || (r.threwAt ? '（記録なし＝黙って受けとめた）' : '（エラーを起こす前に終わった）'); (swal['1週間 ' + tg] = swal['1週間 ' + tg] || []).push(q.K); if ((run.nonW || []).length < 4) (run.nonW = run.nonW || []).push({ K: q.K, s1: lite(s1), draws: r.draws, tag: tg }); }
    }
    // B-1d：直接の注入（計画の印の場所で呼ばれる関数を、元を呼んでから投げる関数にする。乱数の点ではエンジンの中で黙って受けとめられる所に当たり、印の場所まで届かなかったため）
    const INJ = [['processDay', '[npb] day'], ['evDispatch', '[npb] ev dispatch'], ['deliverMorning', '[npb] morning'], ['kmDaily', '[km] daily'], ['cpuFront', '[cpu] front'], ['cpuFrontTeam', '[cpu] front'], ['cpuForeign', '[cpu] foreign'], ['farmSim', '[farm] sim'], ['HOOK:last', 'throw']];
    let dF = 0, dFp = 0, dNo = 0, dSw = 0;
    for (const [fn, tag] of INJ) {
      // 1日
      { const e0 = B.errs.length; await OPEN(B, ST[M]); const s0 = await p.evaluate(() => window.__s3.snap()); const i0 = await p.evaluate(() => window.__s3.info());
        await p.evaluate(a => window.__s3.inject(a, 1), fn); const r = await p.evaluate(() => window.__s3.day('b1', 0)); const fired = await p.evaluate(() => window.__s3.injEnd());
        const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await p.evaluate(() => window.__s3.info());
        if (!fired) { dNo++; C(`B-1d[${M}] 1日 ${fn}`, `${fn} はこの日に呼ばれなかった（注入が届かない）`, null, { fired }); }
        else if (i1.n > i0.n) { dF++; const d = cmp(s0, s1); const r2 = await p.evaluate(() => window.__s3.day('b1', 0)); const s2 = await p.evaluate(() => window.__s3.snap()); const d2 = cmp(s2, c1.s1);
          const last = i1.log[i1.log.length - 1] || {}; const msg = (r.notes || []).join('\n');
          const ok = d.length === 0 && s1.day === s0.day && d2.length === 0 && s2.rng === c1.s1.rng && r2.draws === c1.r.draws && last.cause === tag && /処理のエラー/.test(msg) && /取り消して/.test(msg) && (M === 'physics-v1' || !/物理/.test(msg.replace(/物理エンジン（physics-v1）/g, '')));
          if (ok) dFp++;
          C(`B-1d[${M}] 1日 ${fn}`, `${fn} が処理のあとでエラー（印 ${tag}）→ その日を全部取り消し（前と一致）。やりなおすと対照と同じ（B-2）。窓の文が合う`, ok, { cause: last.cause, where: last.where, diff: d, day: [s0.day, s1.day], resume: { diff: d2, draws: [r2.draws, c1.r.draws], rng: s2.rng === c1.s1.rng }, msg: msg.slice(0, 240), thrown: r.thrown }); }
        else { dSw++; C(`B-1d[${M}] 1日 ${fn}`, `${fn} が処理のあとでエラー（印 ${tag} のはず）→ その日を取り消すはずが、取り消しが起きなかった`, false, { tags: tagsOf(B, e0), diff: cmp(s0, s1), thrown: r.thrown }); } }
      // 1週間（3回目に呼ばれたときに投げる）
      { const e0 = B.errs.length; await OPEN(B, ST[M]); const i0 = await p.evaluate(() => window.__s3.info());
        await p.evaluate(() => { window.__s3.days = []; window.__s3.pre = () => { window.__s3.days.push({ s: window.__s3.snapS(), c: window.__rcnt }); }; });
        await p.evaluate(a => window.__s3.inject(a, 3), fn); const r = await p.evaluate(() => window.__s3.week('w1', 0, 7)); const fired = await p.evaluate(() => window.__s3.injEnd());
        const i1 = await p.evaluate(() => window.__s3.info()); const ds = await p.evaluate(() => { const d = window.__s3.days; window.__s3.pre = null; return d; }); const s1 = await p.evaluate(() => window.__s3.snap());
        if (!fired) { dNo++; C(`B-1d[${M}] 1週間 ${fn}`, `${fn} は1週間で3回呼ばれなかった（注入が届かない）`, null, { fired, endDay: s1.day }); }
        else if (i1.n > i0.n) { dF++; const di = ds.length - 1, sPre = ds[di].s, d = cmp(sPre, s1), dc = cmp(cwDays[di].s, sPre); const last = i1.log[i1.log.length - 1] || {};
          const nextCtl = cwDays[di + 1] ? cwDays[di + 1].s : cwEnd;
          const r2 = await p.evaluate(async (rng) => { window.__rset(rng); const G = window.__game, N = G.state.npb; const c0 = window.__rcnt; window.__tmEval('soloAutoPrac')(G, N); G.soloNextDay(); G.morningNotes = []; return { draws: window.__rcnt - c0 }; }, cwDays[di].s.rng);
          const s2 = await p.evaluate(() => window.__s3.snap()); const d2 = cmp(s2, nextCtl); const msg = (r.queue || []).map(x => x.title + ' ' + x.text).join('\n');
          const ok = d.length === 0 && dc.length === 0 && s1.day === sPre.day && d2.length === 0 && s2.rng === nextCtl.rng && last.cause === tag && /処理のエラー/.test(msg) && /処理のエラーで止めた/.test(r.said || '');
          if (ok) dFp++;
          C(`B-1d[${M}] 1週間 ${fn}`, `1週間の${di + 1}日目に ${fn} が処理のあとでエラー（印 ${tag}）→ その日を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。やりなおすと対照の次の日と同じ`, ok, { cause: last.cause, dayIdx: di, diff: d, prevSameAsCtl: dc.length === 0, day: [sPre.day, s1.day], said: r.said, resume: { diff: d2, rng: s2.rng === nextCtl.rng }, msg: msg.slice(0, 240), thrown: r.thrown }); }
        else { dSw++; C(`B-1d[${M}] 1週間 ${fn}`, `${fn} が処理のあとでエラー（印 ${tag} のはず）→ 取り消しが起きなかった`, false, { tags: tagsOf(B, e0), said: r.said, thrown: r.thrown }); } }
    }
    run.direct = { fatal: dF, fatalPass: dFp, notReached: dNo, notRolled: dSw };
    C(`B-1d[${M}] まとめ`, `直接の注入 ${INJ.length} 関数 × 1日・1週間：取り消し ${dF} のうち合格 ${dFp}。届かなかった ${dNo}。取り消しが起きなかった ${dSw}`, dF > 0 && dF === dFp && dSw === 0, run.direct);
    run.pts = { day: pts1.length, week: ptsW.length, fatal: nF, fatalPass: nFp, non: nN }; run.swallowed = Object.fromEntries(Object.entries(swal).map(([k, v]) => [k, { n: v.length, K: v.slice(0, 8) }]));
    C(`B-4[${M}] 受けとめた所`, 'エンジンの中で受けとめた点を、受けとめた処理の印ごとに数えた（毎日の処理の外へ出ないので、取り消しは起きない）', null, run.swallowed);
    C(`B-1[${M}] まとめ`, `エラーの点：乱数 ${pts1.length + ptsW.length}（1日 ${pts1.length}・1週間 ${ptsW.length}）＋直接の注入 ${INJ.length * 2}。取り消し ${nF + dF}（乱数 ${nF}・直接 ${dF}）のうち合格 ${nFp + dFp}。エンジンの中で受けとめた点 ${nN}。印の場所なのに取り消さなかった ${dSw}`, nF + dF > 0 && nF + dF === nFp + dFp && dSw === 0 && pts1.length + ptsW.length + INJ.length * 2 >= 12, { ...run.pts, direct: run.direct });
    run.errs = B.errs.slice(0, 6); await B.b.close(); put();
    // B-4：エンジンの中で受けとめた点は、直す前の版（O57x）でも同じ結果か
    if ((run.non || []).length || (run.nonW || []).length) { const A = await boot(htmlA), pa = A.p; await ARM(A); let same = 0, tot = 0; const bad = [];
      for (const x of run.non || []) { await OPEN(A, ST[M]); await pa.evaluate(a => window.__s3.day('b1', a), x.K); const s = lite(await pa.evaluate(() => window.__s3.snap())); tot++; const d = sameItems(s.it, x.s1.it); if (s.vol !== x.s1.vol) d.push('一時記憶'); if (s.bpm !== x.s1.bpm) d.push('物理の記録'); if (s.rng !== x.s1.rng) d.push('乱数'); if (s.left || x.s1.left) d.push('保存が終わらない'); if (!d.length) same++; else bad.push({ K: x.K, d }); }
      for (const x of run.nonW || []) { await OPEN(A, ST[M]); await pa.evaluate(a => window.__s3.week('w1', a, 7), x.K); const s = lite(await pa.evaluate(() => window.__s3.snap())); tot++; const d = sameItems(s.it, x.s1.it); if (s.vol !== x.s1.vol) d.push('一時記憶'); if (s.bpm !== x.s1.bpm) d.push('物理の記録'); if (s.rng !== x.s1.rng) d.push('乱数'); if (s.left || x.s1.left) d.push('保存が終わらない'); if (!d.length) same++; else bad.push({ K: 'w' + x.K, d }); }
      C(`B-4[${M}]`, 'エンジンの中で受けとめたエラーの点は、直す前の版（O57x）と同じ結果（S3 で動きを変えていない）', same === tot, { same, tot, bad: bad.slice(0, 5) }); await A.b.close(); }
  }
  const n = R.checks.filter(c => c.st === 'PASS').length, f = R.checks.filter(c => c.st === 'FAIL').length; console.log(`SUMMARY pass ${n} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error(e); R.err = String(e && e.stack || e); put(); process.exit(1); });
