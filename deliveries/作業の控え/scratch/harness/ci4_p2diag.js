// 2026-12-07 06:56 P-2a の原因の調べ（判定には使わない）：ci4_k2.js の写し。K-2 を飛ばし（P2_ONLY=1）、P-2 だけを同じ測り方で交互の回数を増やして測る。
//   P-2a の合否は k/k2.json（O57zc8、1.0706 で不合格）のまま変えない。この結果は、比のばらつき（測り方の幅）を見るためだけに使う。
// CI4 第1段 K-2・P-2（ブラウザ）。合否の基準は計画（deliveries/計画/CI4_第1段_…_計画と合格基準.md 3.1・3.3）のまま。2026-12-06 17:30 に、結果を見る前に書いた。
// node ci4_k2.js <html CI4 あり> <html CI4 なし> <状態.json> <out.json> [days=10] [modes=legacy,shadow,physics-v1] [p2rounds=3]
// K-2：CI4 あり／なし × 新しい欄を毎日開いて閉じる／開かない の4つの回を、3モード × days 日。毎日、日の頭で試験の乱数を同じ種にもどす。
//      合格：毎日の状態のハッシュ（s3_lib の項目。壁の時計の値は除く）と、その日に引いた乱数の数が、4つの回ですべて一致。欄を開いて閉じる間に Math.random を引かない（0 回）。
//      「欄を開く」＝AI戦略 → 配球分析 → CI4 の4つの欄（全試合の記録の監査・要求の達成・理由の検査・辞書）を開いて描かせる → 閉じる。CI4 なしの版には欄が無いので、配球分析を開いて閉じるだけ。
//      写しは、1035 の詳しい記録の保存が終わるのを待ってから取る（S3 の測り方の直し M1 と同じ。最大8秒）。
// P-2：legacy で、CI4 あり／なし（欄は開かない）を p2rounds 回ずつ交互に days 日。1日の時間の中央値の比（あり÷なし）1.02 以下。
//      days 日のあと、2秒待って gc（--expose-gc）してから測った JS のヒープの差（あり−なし、中央値）が +5 MB 以下。
//      この機械はほかの試験と共用なので、時間は他の試験の影響を受ける。交互に測り、全部の値を記録する（測り方はこの時点で決めた）。
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright'); const { items, sameItems } = require('./s3_lib.js');
const [hOn, hOff, physF, outF, daysA, modesA, roundsA] = process.argv.slice(2); const DAYS = +(daysA || 10), MODES = (modesA || 'legacy,shadow,physics-v1').split(','), ROUNDS = +(roundsA || 3);
if (process.env.P2_ONLY) MODES.length = 0;
const R = { on: path.basename(hOn), off: path.basename(hOff), days: DAYS, runs: {}, p2: [], checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const physJ = fs.readFileSync(physF, 'utf8');
const variant = (M, ver) => { const o = JSON.parse(physJ), st = o.state || o, N = st.npb; delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } return JSON.stringify(st); };
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
async function session(html, M, open, wantHeap) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=4096 --expose-gc'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => { let x = 1; window.__rcnt = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const ver = await p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model, ci4: typeof window.__tmEval('typeof ci4AiSection') === 'string' && window.__tmEval('typeof ci4AiSection') === 'function' }));
  await p.evaluate(async j => { try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G);
    for (let i = 0; i < 60 && !(G.stack && G.stack.length); i++) await new Promise(r => setTimeout(r, 50)); const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; const sc = G.ui(); if (sc) { sc.modal = null; if (Array.isArray(sc.queue)) sc.queue.length = 0; } }, variant(M, ver));
  const openPanels = () => p.evaluate(async () => { const c0 = window.__rcnt, ev = window.__tmEval, G = window.__game; const W = ms => new Promise(r => setTimeout(r, ms));
    const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await W(250);
    const dlg = document.querySelector('#npb-ai-strategy'); if (!dlg) return { err: 'AI戦略が開かない', draws: window.__rcnt - c0 };
    const card = [...dlg.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === '配球分析'); if (!card) return { err: '配球分析のボタンが無い', draws: window.__rcnt - c0 }; card.click(); await W(300);
    const src = async v => { const b = [...document.querySelectorAll('#npb-ai-strategy main>.zpl-src button')].find(x => x.dataset.v === v); if (b) { b.click(); await W(250); } return !!b; };
    const opened = [];
    const tog = async id => { const det = document.querySelector(`#npb-ai-strategy .ci4-det[data-ci4="${id}"]`); if (!det) return; det.open = true; await W(150); opened.push(id + ':' + det.querySelectorAll('tr').length); det.open = false; await W(50); };
    await src('all'); await tog('plog'); await src('ai'); for (const id of ['bat', 'aud', 'dict']) await tog(id);
    const hb = document.querySelector('#npb-ai-strategy header>button'); if (hb) hb.click(); await W(100); const d1 = document.querySelector('#npb-ai-strategy'); if (d1) d1.remove();
    return { draws: window.__rcnt - c0, opened }; });
  const day = (tag) => p.evaluate(tag => { const G = window.__game; window.__reseed(tag); const c0 = window.__rcnt, t0 = performance.now(); G.soloNextDay(); const ms = performance.now() - t0; G.morningNotes = []; const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; return { draws: window.__rcnt - c0, ms, day: G.state.day }; }, tag);
  const settle = () => p.evaluate(async () => { const t0 = performance.now(); for (;;) { const A = window.__game.state.npb && window.__game.state.npb.ai1035Arc; const busy = A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && Date.now() - (e.at || 0) < 18000).length : 0; if (!busy || performance.now() - t0 > 8000) return busy; await new Promise(r => setTimeout(r, 100)); } });
  const snap = async () => { const left = await settle(); const j = await p.evaluate(() => window.__tmEval('bp4TxSnap')(window.__game).json); return { it: items(JSON.parse(j), { dropMs: true }), left }; };
  const out = { html: path.basename(html), M, open, ci4: ver.ci4, days: [], opens: [] };
  for (let d = 1; d <= DAYS; d++) {
    if (open) out.opens.push(await openPanels());
    const r = await day(`k2:${M}:${d}`); const s = wantHeap ? null : await snap(); out.days.push({ ...r, it: s && s.it, left: s && s.left });
  }
  if (wantHeap) { await p.waitForTimeout(2000); await settle(); out.heap = await p.evaluate(() => { if (window.gc) { window.gc(); window.gc(); } return performance.memory ? performance.memory.usedJSHeapSize : null; }); }
  out.errs = errs.slice(0, 4); await b.close(); return out;
}
(async () => {
  // ---- K-2 ----
  for (const M of MODES) {
    const V = [[hOn, true], [hOn, false], [hOff, true], [hOff, false]], runs = [];
    for (const [html, open] of V) { const o = await session(html, M, open, false); runs.push(o); console.log(M, o.html, open ? '開く' : '開かない', 'draws', o.days.map(x => x.draws).join(','), 'open', o.opens.map(x => x.draws).join(','), (o.opens[0] || {}).opened || '', o.errs.length ? o.errs : ''); }
    R.runs[M] = runs.map(o => ({ html: o.html, open: o.open, ci4: o.ci4, draws: o.days.map(x => x.draws), ms: o.days.map(x => +x.ms.toFixed(1)), left: o.days.map(x => x.left), opens: o.opens, errs: o.errs })); put();
    const base = runs[3], diffs = []; for (let i = 0; i < 3; i++) for (let d = 0; d < DAYS; d++) { const x = runs[i].days[d], y = base.days[d], k = sameItems(x.it, y.it); if (k.length || x.draws !== y.draws || x.day !== y.day) diffs.push({ run: `${runs[i].html}${runs[i].open ? '・開く' : ''}`, day: d + 1, items: k, draws: [x.draws, y.draws] }); }
    const openDraws = runs.filter(o => o.open).flatMap(o => o.opens.map(x => x.draws)), openErr = runs.filter(o => o.open).flatMap(o => o.opens.filter(x => x.err).map(x => x.err)), ci4Opened = runs[0].opens.every(x => (x.opened || []).length === 4);
    const left = runs.flatMap(o => o.days.map(x => x.left)).filter(Boolean).length, errs = runs.flatMap(o => o.errs);
    C(`K-2[${M}]`, `ブラウザ：CI4 あり／なし × 欄を毎日開いて閉じる／開かない の4つの回、${M} × ${DAYS} 日：毎日の状態のハッシュ・乱数の数がすべて一致。欄を開いて閉じる間に Math.random を引かない（0 回）`,
      diffs.length === 0 && openDraws.every(n => n === 0) && openErr.length === 0 && ci4Opened && runs[0].ci4 && !runs[2].ci4 && left === 0 && errs.length === 0,
      { diffs: diffs.slice(0, 8), openDraws: [...new Set(openDraws)], openErr: openErr.slice(0, 3), ci4Opened, ci4Flag: runs.map(o => o.ci4), arcNotSaved: left, errs: errs.slice(0, 3), dayDraws: runs[3].days.map(x => x.draws) });
  }
  // ---- P-2 ----
  for (let r = 0; r < ROUNDS; r++) for (const [k, html] of (r % 2 ? [['off', hOff], ['on', hOn]] : [['on', hOn], ['off', hOff]])) { const o = await session(html, 'legacy', false, true); R.p2.push({ k, r, ms: o.days.map(x => +x.ms.toFixed(1)), heap: o.heap, errs: o.errs }); put(); console.log('P-2', k, r, 'med', med(o.days.map(x => x.ms)).toFixed(1), 'heap', o.heap); }
  const pick = k => R.p2.filter(x => x.k === k), msOn = med(pick('on').flatMap(x => x.ms)), msOff = med(pick('off').flatMap(x => x.ms)), hpOn = med(pick('on').map(x => x.heap)), hpOff = med(pick('off').map(x => x.heap));
  C('P-2a', `1日の時間の中央値の比（CI4 あり÷なし、legacy、${DAYS} 日 × ${ROUNDS} 回ずつ交互）1.02 以下`, msOn / msOff <= 1.02, { msOn: +msOn.toFixed(1), msOff: +msOff.toFixed(1), ratio: +(msOn / msOff).toFixed(4) });
  C('P-2b', `${DAYS} 日のあとの JS のヒープの差（あり−なし、中央値、2秒待って gc）+5 MB 以下`, hpOn != null && hpOff != null && (hpOn - hpOff) <= 5 * 1024 * 1024, { onMB: hpOn && +(hpOn / 1048576).toFixed(1), offMB: hpOff && +(hpOff / 1048576).toFixed(1), diffMB: hpOn && hpOff && +((hpOn - hpOff) / 1048576).toFixed(2) });
  const f = R.checks.filter(c => c.st === 'FAIL').length; console.log(`SUMMARY pass ${R.checks.length - f} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
