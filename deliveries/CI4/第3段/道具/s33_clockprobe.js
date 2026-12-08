// CI4 第3段.3 の試験の道具（ブラウザ、読むだけ）：S33-T3（第3段.2 の S32-T7 のやり直し）の前の調べ。s32_clockprobe.js の写しで、1日ごとに状態を取る前に、
// 捕手リードの記録の保存（ai1035Arc.g の st が 'saving' の物）が無くなるまで待つ（最大 15 秒。本体B-1 の ci4_b1ui.js 版3 と同じ待ち方）ことだけを足した（S32-T11 の指摘1）。待った時間と残りを waits に書く。
// 計画 deliveries/CI4/第3段/CI4_S3_3_PLAN.md §2 S33-T3。書いた時刻はファイルの保存の時刻を見ること。
// node s33_clockprobe.js <html> <state.json> <out.json> [日数=6] [描く=1]
// 同じ版・同じセーブ・同じ乱数の種で5回回し、1日ごとの G.state.npb を JSON の道（path）ごとに比べる。
//   A・B：時計そのまま（2回）。A と B でちがう道 ＝ P_real（2回でそろわない欄）。
//   C・D：時計を道具の側で決まった値にする（Date.now・new Date()・performance.now。1日の始めに数を0にもどす）。同じ決まり方で2回。
//   E  ：時計を C とちがう決まった値にする（始まりの数と1回ごとの増え方を変える）。
// 判定の材料（合否は道具では付けない。s32_t3.js の外す欄は、この結果で「時計から作られる」と確かめた物だけ）：
//   (1) C と D でちがう道が 0（そろわない理由が時計のほかに無い）。
//   (2) P_real の道（数字の所を # にした形）が、C と E でちがう道（P_clock）にすべてふくまれる（その欄は時計で値が変わる）。
//   外す欄の一覧 clockPaths ＝ P_real のうち P_clock にある物（(1)・(2) が成り立つときだけ使う）。P_real にあって P_clock に無い物は unexplained に書く。
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const [file, stateF, outF, dS, drawS] = process.argv.slice(2); const DAYS = +(dS || 6), DRAW = drawS == null ? 1 : +drawS;
if (!file || !stateF || !outF) { console.error('usage: node s33_clockprobe.js <html> <state.json> <out.json> [days] [draw]'); process.exit(2); }
const stateJ = fs.readFileSync(stateF, 'utf8');
// 1回の実行：clk が null なら時計そのまま。{base, step, pbase, pstep} なら決まった時計
async function runOnce(label, clk) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(c => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
    window.__clkDay = () => { };
    if (c) {
      const OD = Date; let k = 0, pk = 0, day = 0;
      const now = () => c.base + day * 86400000 + (k++) * c.step;
      window.__clkDay = d => { day = d + 1; k = 0; pk = 0; };
      function D(...a) { if (!new.target) return new OD(now()).toString(); return a.length ? Reflect.construct(OD, a, new.target) : Reflect.construct(OD, [now()], new.target); }
      D.prototype = OD.prototype; D.now = now; D.parse = OD.parse; D.UTC = OD.UTC; window.Date = D;
      Object.defineProperty(performance, 'now', { configurable: true, value: () => c.pbase + day * 1000000 + (pk++) * c.pstep });
    }
  }, clk);
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(j => { window.__clkDay(-1); window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stateJ);
  await p.waitForTimeout(800);
  const days = [], waits = [];
  for (let d = 0; d < DAYS; d++) {
    await p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__clkDay(d); window.__reseed('day' + d); G.soloNextDay(); G.morningNotes = []; }, d);
    if (DRAW) await p.waitForTimeout(250);
    waits.push(await p.evaluate(async () => { const t0 = performance.now(); const left = () => { const N = window.__game.state.npb, A = N && N.ai1035Arc, g = A && A.g; return g ? Object.values(g).filter(e => e && e.st === 'saving').length : 0; }; while (left() && performance.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100)); return { ms: Math.round(performance.now() - t0), saving: left() }; }));
    days.push(await p.evaluate(() => JSON.stringify(window.__game.state.npb)));
  }
  await b.close();
  console.log('RUN', label, 'clk', clk ? 'stub' : 'real', 'lens', days.map(s => s.length).join(','), 'errs', errs.length, 'waits', JSON.stringify(waits));
  return { days, errs, waits };
}
// JSON の道ごとの比べ（数字の所は # にした形も持つ）
const gen = p => p.replace(/\/\d+(?=\/|$)/g, '/#');
function diff(a, b, p, out) {
  if (a === b) return;
  const ta = Array.isArray(a) ? 'arr' : a === null ? 'null' : typeof a, tb = Array.isArray(b) ? 'arr' : b === null ? 'null' : typeof b;
  if (ta !== tb || (ta !== 'arr' && ta !== 'object')) { out.push({ p, a: short(a), b: short(b), kind: ta !== tb ? 'type' : 'value' }); return; }
  if (ta === 'arr') { if (a.length !== b.length) out.push({ p: p + '(len)', a: a.length, b: b.length, kind: 'len' }); const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) diff(a[i], b[i], p + '/' + i, out); return; }
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of ks) { if (!(k in a) || !(k in b)) { out.push({ p: p + '/' + k + '(missing)', a: k in a, b: k in b, kind: 'missing' }); continue; } diff(a[k], b[k], p + '/' + k, out); }
}
const short = v => { const s = JSON.stringify(v); return s && s.length > 80 ? s.slice(0, 80) + '…' : v; };
function cmpRuns(X, Y) {
  const per = [], all = new Map();
  for (let d = 0; d < DAYS; d++) {
    if (X.days[d] === Y.days[d]) { per.push({ day: d, same: true, n: 0 }); continue; }
    const out = []; diff(JSON.parse(X.days[d]), JSON.parse(Y.days[d]), '', out);
    per.push({ day: d, same: false, n: out.length });
    for (const o of out) { const g = gen(o.p); if (!all.has(g)) all.set(g, { g, n: 0, sample: o, days: [] }); const e = all.get(g); e.n++; if (!e.days.includes(d)) e.days.push(d); }
  }
  return { per, paths: [...all.values()] };
}
(async () => {
  const R = { html: path.basename(file), state: path.basename(stateF), days: DAYS, draw: DRAW, runs: {} };
  const CLK1 = { base: 1700000000000, step: 7, pbase: 1000, pstep: 0.5 }, CLK2 = { base: 1712345678000, step: 13, pbase: 54321, pstep: 1.25 };
  const A = await runOnce('A', null), B = await runOnce('B', null);
  R.AB = cmpRuns(A, B); R.runs.A = { lens: A.days.map(s => s.length), errs: A.errs, waits: A.waits }; R.runs.B = { lens: B.days.map(s => s.length), errs: B.errs, waits: B.waits };
  console.log('AB paths', R.AB.paths.length, R.AB.paths.slice(0, 12).map(e => e.g).join(' '));
  A.days = null; B.days = null;
  const C = await runOnce('C', CLK1), Dd = await runOnce('D', CLK1);
  R.CD = cmpRuns(C, Dd); R.runs.C = { lens: C.days.map(s => s.length), errs: C.errs, waits: C.waits }; R.runs.D = { lens: Dd.days.map(s => s.length), errs: Dd.errs, waits: Dd.waits }; Dd.days = null;
  console.log('CD paths', R.CD.paths.length, R.CD.paths.slice(0, 12).map(e => e.g).join(' '));
  const E = await runOnce('E', CLK2);
  R.CE = cmpRuns(C, E); R.runs.E = { lens: E.days.map(s => s.length), errs: E.errs, waits: E.waits };
  console.log('CE paths', R.CE.paths.length, R.CE.paths.slice(0, 12).map(e => e.g).join(' '));
  const pclk = new Set(R.CE.paths.map(e => e.g)), preal = R.AB.paths.map(e => e.g);
  R.clockPaths = preal.filter(g => pclk.has(g)).sort(); R.unexplained = preal.filter(g => !pclk.has(g)).sort();
  R.cond1_CDsame = R.CD.paths.length === 0; R.cond2_allRealInClock = R.unexplained.length === 0;
  // 外す欄（s32_t3.js に渡す形）：(len)・(missing) の印は外して道だけにする
  R.exclude = R.cond1_CDsame && R.cond2_allRealInClock ? [...new Set(R.clockPaths.map(g => g.replace(/\((len|missing)\)$/, '')))].sort() : null;
  fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  R.savingLeft = Object.values(R.runs).reduce((t, r) => t + (r.waits || []).reduce((u, w) => u + (w.saving || 0), 0), 0);
  console.log('S33_CLOCKPROBE', 'savingLeft', R.savingLeft, R.html, 'draw', DRAW, 'AB', R.AB.paths.length, 'CD', R.CD.paths.length, 'CE', R.CE.paths.length, 'clock', R.clockPaths.length, 'unexplained', R.unexplained.length, 'cond1', R.cond1_CDsame, 'cond2', R.cond2_allRealInClock, 'exclude', JSON.stringify(R.exclude));
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
