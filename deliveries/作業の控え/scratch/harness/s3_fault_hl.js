// 修正版 S3 の C-1〜C-3（ヘッドレス）：1日の処理の途中でエラーを起こし、命令の前の状態に全部もどるか・やりなおすと対照と同じか
// node s3_fault_hl.js <hdAfter> <hdBefore> <workDir> <out.json> <mode> [seed=41] [perSpan=3]
// エラーの起こし方（試験だけ）：ヘッドレスの乱数（Math.random）を包み、命令の中の K 回目に引いたときに例外を投げる。
// K は、エラーを起こさない回（対照）で毎日の処理（HOOKS）ごとの乱数の範囲を数えて、各範囲の最初・真ん中・最後を選ぶ。
const fs = require('fs'), path = require('path');
const [hA, hB, wdir, outF, MODE, seedA, perA] = process.argv.slice(2), SEED = +(seedA || 41), PER = +(perA || 3);
const { items, diffKeys, sameItems, h, normMark } = require('./s3_lib.js');
const DA = require(path.resolve(hA) + '/headless-api.js').DotHeadless, DB = require(path.resolve(hB) + '/headless-api.js').DotHeadless;
const { AiDirect } = require(path.resolve(hA) + '/ai-direct.js');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = []; const rec = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v }); fs.writeSync(1, `${st} ${id} ${d} ${JSON.stringify(v).slice(0, 600)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const dropMs = o => JSON.parse(JSON.stringify(o, (k, v) => (k === 'ms' ? undefined : v)));
const phys = H => { try { H._act(); const B = H.ev('BP2'); return h(normMark(B.mark())); } catch (e) { return 'ERR ' + e.message; } };
const fin = H => { const j = JSON.parse(H.saveText()); if (j.state.npb) delete j.state.npb.ilSave; return { it: items(j.state), rng: j.meta.rng, clock: j.meta.clock, phys: phys(H), st: j.state }; };
const eqFin = (a, b) => { const d = sameItems(a.it, b.it); if (a.rng !== b.rng) d.push('乱数'); if (a.clock !== b.clock) d.push('時計'); if (a.phys !== b.phys) d.push('物理の記録（状態の外）'); return d; };
const lite = f => ({ items: f.it, rng: f.rng, clock: f.clock, phys: f.phys });
// 乱数を包む（数える・K 回目に投げる）
function arm(H, K) { const f = H.w.__rng, ctr = { n: 0, K, threw: 0 }; f.tr = () => { ctr.n++; if (ctr.K && ctr.n === ctr.K) { ctr.threw = ctr.n; ctr.K = 0; throw new Error('S3 試験のエラー（乱数の ' + ctr.n + ' 回目）'); } }; return { ctr, off: () => { f.tr = null; } }; } /* エンジンは読み込むときに乱数の関数をつかむので、関数の中の試験用の口（tr）で数える・投げる */
// HOOKS の範囲（毎日の処理ごとの乱数の数）
function spansOn(H, ctr) { const sp = []; H.HOOKS.forEach((f, i) => { H.HOOKS[i] = function () { const s = ctr.n; H.w.__hk = null; try { return f.apply(this, arguments); } finally { if (H.w.__hk && HOOKNAME[i] == null) HOOKNAME[i] = NAMEJA[H.w.__hk] || H.w.__hk; sp.push({ hook: i, day: H.G.state && H.G.state.day, from: s + 1, to: ctr.n }); } }; }); return sp; }
// HOOKS の名前：前の版は決めうちの表（6つ）で、ヘッドレスの HOOKS（5つ：朝の処理・kmDaily・cpuFront・cpuForeign・farmSim）とずれていた（報告の名前がまちがっていた）。
// 対照の回で、エンジンの関数に印をつけて、どの HOOKS がどの関数を呼んだかを数えて決める（対照の回だけ。結果は変えない）
const NAMEJA = { advance: '朝の処理（プロ野球の1日）', kmDaily: '監督の毎日の処理 kmDaily', cpuFront: 'CPU 球団の編成 cpuFront', cpuForeign: 'CPU 球団の外国人 cpuForeign', farmSim: '二軍の試合 farmSim' };
const HOOKNAME = [];
const markFns = H => { H.ev('(() => { ' + Object.keys(NAMEJA).map(n => `${n} = (o => function () { if (!window.__hk) window.__hk = "${n}"; return o.apply(this, arguments); })(${n});`).join(' ') + ' })()'); };
(async () => {
  const base = path.join(wdir, 'base.json');
  { const H = new DA({ seed: SEED, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (MODE !== 'legacy') r = await H.run({ command: 'setPhysicsMode', args: { mode: MODE } }); r = await H.run({ command: 'advanceGames', args: { n: 2 } }); r = await H.run({ command: 'exportSave', args: { path: base } }); if (!r.ok) throw new Error('base'); }
  const CMDS = [{ nm: '1日', cmd: { command: 'advanceGames', args: { n: 1 } }, max: 8 }, { nm: '1週', cmd: { command: 'advanceGames', args: { n: 6 } }, max: 10 }];
  let nFatal = 0, nOk = 0, nNon = 0, nNonOk = 0; const fatalPts = [], nonPts = [], sumC = {};
  for (const CM of CMDS) { const CMD = CM.cmd;
  // 対照：エラーなし（数えるだけ）
  const C = new DA({ seed: SEED, quiet: true }); await C.run({ command: 'loadSave', args: { path: base } }); C._act(); markFns(C); const A0 = arm(C, 0), spans = spansOn(C, A0.ctr);
  const t0 = Date.now(), cr = await C.run(CMD), cMs = Date.now() - t0; const cTotal = A0.ctr.n; A0.off(); const c1 = fin(C); sumC[CM.nm] = lite(c1);
  const sp = spans.filter(s => s.to >= s.from);
  rec(`C-0[${MODE}] ${CM.nm}`, `対照（${MODE}・${CM.nm}）：エラーなし。乱数を引いた数と、毎日の処理ごとの範囲`, cTotal > 0 && cr.ok ? null : false, { ok: cr.ok, ms: cMs, draws: cTotal, outside: cTotal - sp.reduce((a, s) => a + s.to - s.from + 1, 0), spans: sp.slice(0, 12).map(s => ({ ...s, name: HOOKNAME[s.hook] || s.hook })), nSpans: sp.length });
  // エラーの点：範囲ごとに最初・真ん中・最後。多いときは全体から等間隔に選ぶ（範囲の種類はすべて残す）
  let all = []; for (const s of sp) { const len = s.to - s.from + 1; for (const k of [...new Set([s.from, s.from + Math.floor(len / 2), s.to])]) all.push({ K: k, hook: s.hook, name: HOOKNAME[s.hook] || String(s.hook), day: s.day }); }
  let pts = all; if (all.length > CM.max) { const keep = new Map(); for (const p of all) if (!keep.has(p.hook)) keep.set(p.hook, p); const rest = all.filter(p => ![...keep.values()].includes(p)); const need = CM.max - keep.size; pts = [...keep.values()]; for (let i = 0; i < need && rest.length; i++) pts.push(rest[Math.floor((i + 0.5) * rest.length / need)]); pts = [...new Set(pts)].sort((x, y) => x.K - y.K); }
  for (const p of pts) {
    const H = new DA({ seed: SEED, quiet: true }); await H.run({ command: 'loadSave', args: { path: base } }); const s0 = fin(H); H.errors.length = 0; const A = arm(H, p.K);
    const r = await H.run(CMD); A.off(); const errs = H.errors.slice(0, 4).map(x => String(x).slice(0, 140)); const s1 = fin(H); const fatal = r.ok === false;
    let resumeDiff = null; if (fatal) { const r2 = await H.run(CMD); const s2 = fin(H); resumeDiff = r2.ok ? eqFin(s2, c1) : ['やりなおしが ok:false：' + (r2.error && r2.error.message)]; }
    const B = new DB({ seed: SEED, quiet: true }); await B.run({ command: 'loadSave', args: { path: base } }); const AB = arm(B, p.K); const rb = await B.run(CMD); AB.off(); const b1 = fin(B);
    const d = eqFin(s0, s1), id = `C-1[${MODE}] ${CM.nm} K=${p.K}`;
    if (fatal) { nFatal++; fatalPts.push({ ...p, cm: CM }); const pass = d.length === 0 && resumeDiff && resumeDiff.length === 0; if (pass) nOk++;
      rec(id, `${p.name}（${p.day}日目）の途中でエラー → 明示のエラー・命令の前と一致（C-1）・やりなおすと対照と同じ（C-3）`, pass, { code: r.error && r.error.code, msg: String(r.error && r.error.message).slice(0, 160), threw: A.ctr.threw, diffItems: d, diffKeys: d.length ? diffKeys(s0.st, s1.st) : [], resumeDiff, before: { ok: rb.ok, code: rb.error && rb.error.code, sameAsStart: eqFin(s0, b1).length === 0 } });
    } else { nNon++; nonPts.push({ ...p, cm: CM }); const dd = eqFin(s1, b1); if (!dd.length) nNonOk++;
      rec(id, `${p.name}（${p.day}日目）の途中でエラー → エンジンの中で受けとめて先へ進んだ（毎日の処理の外へ出ていない）。S2 の版と同じ結果か（B-4 と同じ考え）`, dd.length === 0, { threw: A.ctr.threw, ok: r.ok, sameAsBefore: dd.length === 0, diffItems: dd, beforeOk: rb.ok, logged: errs }); }
  }
  // C-1d：直接の注入（計画の C-1 の印の場所で呼ばれる関数を、元を呼んでから n 回目に1回だけ投げる関数にする。乱数の点では、エンジンの中で黙って受けとめられる所に当たり、[km] daily・[cpu] foreign・[farm] sim の印の場所まで届かなかったため）
  const INJ = [['processDay', '[npb] day'], ['evDispatch', '[npb] ev dispatch'], ['deliverMorning', '[npb] morning'], ['kmDaily', '[km] daily'], ['cpuFront', '[cpu] front'], ['cpuFrontTeam', '[cpu] front'], ['cpuForeign', '[cpu] foreign'], ['farmSim', '[farm] sim'], ['HOOK:last', 'S3 試験のエラー']];
  const inject = (H, fn, n) => { H._act(); H.w.__injF = 0; if (fn === 'HOOK:last') { const i = H.HOOKS.length - 1, o = H.HOOKS[i]; let c = 0; H.HOOKS[i] = function () { const r = o.apply(this, arguments); if (++c === n) { H.HOOKS[i] = o; H.w.__injF = 1; throw new Error('S3 試験のエラー（毎日の処理 HOOKS[' + i + '] のあと）'); } return r; }; return () => { H.HOOKS[i] = o; return H.w.__injF; }; }
    H.ev('(() => { const o = ' + fn + '; let c = 0; ' + fn + ' = function () { const r = o.apply(this, arguments); if (++c === ' + n + ') { ' + fn + ' = o; window.__injF = 1; throw new Error("S3 試験のエラー（' + fn + ' のあと）"); } return r; }; window.__injUndo = () => { ' + fn + ' = o; }; })()'); return () => { try { H.w.__injUndo(); } catch (e) { } return H.w.__injF; }; };
  for (const [fn, tag] of INJ) { const n = CM.nm === '1日' ? 1 : 3, id = `C-1d[${MODE}] ${CM.nm} ${fn}`;
    const H = new DA({ seed: SEED, quiet: true }); await H.run({ command: 'loadSave', args: { path: base } }); const s0 = fin(H); H.errors.length = 0; const undo = inject(H, fn, n);
    const r = await H.run(CMD); const fired = undo(); const s1 = fin(H); const msg = String(r.error && r.error.message || '');
    if (!fired) { rec(id, `${fn} はこの命令の中で ${n} 回呼ばれなかった（注入が届かない）`, null, { ok: r.ok }); continue; }
    const d = eqFin(s0, s1); let resumeDiff = null; if (r.ok === false) { const r2 = await H.run(CMD); const s2 = fin(H); resumeDiff = r2.ok ? eqFin(s2, c1) : ['やりなおしが ok:false：' + (r2.error && r2.error.message)]; }
    const B = new DB({ seed: SEED, quiet: true }); await B.run({ command: 'loadSave', args: { path: base } }); const sb0 = fin(B); const ub = inject(B, fn, n); const rb = await B.run(CMD); const fb = ub(); const b1 = fin(B);
    const pass = r.ok === false && msg.includes(tag) && d.length === 0 && resumeDiff && resumeDiff.length === 0;
    rec(id, `${fn} が${n === 1 ? '' : ' ' + n + ' 回目の'}処理のあとでエラー（印 ${tag}）→ 明示のエラー（印つき）・命令の前と一致（C-1）・やりなおすと対照と同じ（C-3）`, pass, { ok: r.ok, code: r.error && r.error.code, msg: msg.slice(0, 180), diffItems: d, diffKeys: d.length ? diffKeys(s0.st, s1.st) : [], resumeDiff, before: { fired: fb, ok: rb.ok, msg: String(rb.error && rb.error.message || '').slice(0, 120), sameAsStart: eqFin(sb0, b1).length === 0 } });
    if (r.ok === false) { nFatal++; if (pass) nOk++; } }
  }
  // C-2：AI DIRECT（ヘッドレスの1日にエラーを仕こむ）。止まる点は「明示のエラー・ファイルが変わらない」、受けとめる点は「S2 の版の AI DIRECT と同じファイル」
  const { AiDirect: AiB } = require(path.resolve(hB) + '/ai-direct.js');
  const hookDay = (Cls) => { let ARM = 0; const P = Cls.prototype, _d = P._day; P._day = function () { if (ARM) { const K = ARM; ARM = 0; const f = this.w.__rng; let c = 0; f.tr = () => { if (++c === K) { f.tr = null; throw new Error('S3 試験のエラー（AI DIRECT）'); } }; } return _d.apply(this, arguments); }; return { set: k => { ARM = k; }, off: () => { P._day = _d; } }; };
  const one = fatalPts.filter(p => p.cm.nm === '1日'), oneN = nonPts.filter(p => p.cm.nm === '1日');
  const adPts = [...one.slice(0, 3).map(p => ({ ...p, f: 1 })), ...oneN.slice(0, 2).map(p => ({ ...p, f: 0 }))];
  const hkA = hookDay(DA), hkB = hookDay(DB);
  for (const p of adPts) { const run1 = async (Ad, hk, tag) => { const fd = path.join(wdir, 'ad_' + tag + p.K, 'cur.json'); fs.mkdirSync(path.dirname(fd), { recursive: true }); fs.copyFileSync(base, fd); const f0 = h(fs.readFileSync(fd)); hk.set(p.K); const x = await new Ad({ save: fd, mode: 'continuous', diag: () => { } }).run('advance', { save: fd, mode: 'continuous', days: 1, report: 'none' }); hk.set(0); const j = JSON.parse(fs.readFileSync(fd, 'utf8')), stt = j.state || j; if (stt.npb) delete stt.npb.ilSave; return { x, f0, f1: h(fs.readFileSync(fd)), it: items(stt), rng: j.meta && j.meta.rng }; };
    const a = await run1(AiDirect, hkA, 'a'); if (p.f) rec(`C-2[${MODE}] K=${p.K}`, `AI DIRECT の advance 1日：${p.name}の途中でエラー → 明示のエラー・セーブのファイルが変わらない`, a.x.ok === false && a.f0 === a.f1, { ok: a.x.ok, code: a.x.error && a.x.error.code, msg: String(a.x.error && a.x.error.message || '').slice(0, 160), fileSame: a.f0 === a.f1 });
    else { const b = await run1(AiB, hkB, 'b'); const dI = sameItems(a.it, b.it); if (a.rng !== b.rng) dI.push('乱数'); rec(`C-2[${MODE}] K=${p.K}`, `AI DIRECT の advance 1日：${p.name}の途中でエラー（エンジンの中で受けとめる点）→ S2 の版の AI DIRECT と同じ状態・乱数（ファイルの版の表示などは比べない）`, a.x.ok === b.x.ok && dI.length === 0, { ok: a.x.ok, beforeOk: b.x.ok, diffItems: dI, sameFileBytes: a.f1 === b.f1 }); } }
  hkA.off(); hkB.off();
  rec(`C-SUM[${MODE}]`, 'まとめ', null, { fatal: nFatal, fatalPass: nOk, nonFatal: nNon, nonFatalSame: nNonOk, control: sumC });
  fs.writeSync(1, `SUMMARY pass ${R.filter(r => r.st === 'PASS').length} fail ${R.filter(r => r.st === 'FAIL').length}\n`); process.exit(0);
})().catch(e => { console.error(e); rec('S3', '例外', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
