// CI4 P-1 のメモ（キャッシュ）の試験（ヘッドレス）：CACHE_PRINCIPLES.md 2章の6番。完全に同じで合格（基準は試験の前に決めた）
// node ci4_memo.js <headlessDir> <out.json> (--save <save.json> | --mode <legacy|shadow|physics-v1> [--games 30] [--seed 31])
//   M-1 なし（正本）／あり（1回目）／あり（2回目＝当たり）／毎回ぜんぶ消す／上限1／作る順を逆に が、集計の全部（中央：分け方4つ×絞り込み3つ、12カウント×絞り込み3つ、
//       首振り・合意・達成 4単位、理由の検査（球団なし・あり）、文面の反復（球団なし・あり））で完全に同じ。
//   M-2 メモの値は凍結されていて、ヘッドレスの命令の返す写しを書きかえても、次の呼び出しは同じ（C4）。
//   M-3 メモは乱数・時計・セーブを変えない（命令を全部呼ぶ前と後で、セーブの文字・乱数・時計が同じ）（C5・C7）。
//   M-4 記録がふえたら（1試合進めたら）、メモありとなし（正本）が同じ（古い値を使わない）。
//   P-1h 時間（記録だけ）：なし・ありの1回目・2回目、当たり・外れの数、メモの件数。
// 版2（2026-12-06 17:00 測り方の直し）：M-2 で、命令の返事の包み（run）にある ms（かかった時間）と requestId まで比べていたため、時間がちがうだけで「ちがう」になった
//   （版1：headless152c の本物の記録で M-2 が不合格。getBatteryTable X・getReasonAudit 2つ・getLeadDictionary・detail のメモあり／なし）。
//   → 比べる前に、包みの ms と requestId だけを除く（中身は全部比べる。基準「次の呼び出しは同じ」は変えない）。ちがったときは、ちがう上のキーも記録する。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const body = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return r; const { ms, requestId, ...x } = r; return x; };   // 版2：run の包みの時間と番号を除く
const hr = r => hh(body(r)), dk = (a, b) => { const A = body(a) || {}, B = body(b) || {}; return [...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => hh(A[k]) !== hh(B[k])); };
const R = { hd: path.basename(hd), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 600)); put(); };
const ms = f => { const t = process.hrtime.bigint(); const r = f(); return [Number(process.hrtime.bigint() - t) / 1e6, r]; };
(async () => {
  const H = new DotHeadless({ seed: +(opt('seed') || 31), quiet: true });
  if (opt('save')) { const r = await H.run({ command: 'loadSave', args: { path: path.resolve(opt('save')) } }); R.data.load = r.ok !== false; R.input = 'save ' + path.basename(opt('save')); }
  else { const M = opt('mode') || 'legacy'; await H.run({ command: 'newSeason', args: { team: 'G' } }); const sm = await H.run({ command: 'setPhysicsMode', args: { mode: M } }); R.data.setMode = sm.ok !== false ? M : sm.error;
    const games = +(opt('games') || 30); const r = await H.run({ command: 'advanceGames', args: { n: games } }); R.data.sim = { ok: r.ok !== false, err: r.error || null, games }; R.input = 'new G ' + M + ' ' + games + '試合'; }
  const ev = s => H.ev(s), N = () => H._need();
  const ctl = o => ev('ci4MemoCtl')(o);
  // 集計の全部（読むだけの関数を直接呼ぶ。ヘッドレスの命令と同じ関数）
  const list = () => { const n = N(), ys = ev('plogYears')(n), y = ys[0], Cc = y != null ? ev('plogCols')(n, y) : null, out = [];
    const teams = Cc ? [...new Set(Cc.g.map(g => g.h))].slice(0, 2) : [], cs = Cc ? Cc.id.slice(0, 1) : [];
    const fs3 = [{}, ...(teams[0] ? [{ team: teams[0] }] : []), ...(cs[0] ? [{ c: cs[0] }] : [])];
    for (const f of fs3) for (const by of ['team', 'c', 'p', 'count']) out.push(['center ' + JSON.stringify(f) + ' ' + by, () => ev('ci4Center')(Cc, f, by)]);
    for (const f of fs3) out.push(['count12 ' + JSON.stringify(f), () => ev('ci4Count12')(Cc, f)]);
    for (const k of ['C', 'P', 'X', 'T']) out.push(['battery ' + k, () => ev('ci4Battery')(n, k)]);
    out.push(['audit {}', () => ev('ci4Audit')(n, {})]); if (teams[0]) out.push(['audit team', () => ev('ci4Audit')(n, { team: teams[0] })]);
    const rec = n.S.ai1035 && n.S.ai1035.recent; out.push(['repeat {}', () => ev('ci4Repeat')(rec, {})]); if (teams[0]) out.push(['repeat team', () => ev('ci4Repeat')(rec, { team: teams[0] })]);
    return out; };
  const all = (order) => { const L = list(); const seq = order === 'rev' ? L.slice().reverse() : L; const o = {}; for (const [k, f] of seq) o[k] = hh(f()); return o; };
  const fp = async () => ({ save: hh(H.saveText()), rng: String(H._rngState()), clk: String(H.w.__detGet ? H.w.__detGet() : null) });
  // M-3 の前
  const f0 = await fp();
  ctl({ off: true, purge: true, reset: true }); const [tOff, base] = ms(() => all());
  ctl({ off: false, purge: true, reset: true }); const [tOn1, on1] = ms(() => all()); const s1 = ctl({}); const [tOn2, on2] = ms(() => all()); const s2 = ctl({});
  const purgeEach = {}; for (const [k, f] of list()) { ctl({ purge: true }); purgeEach[k] = hh(f()); }
  ctl({ purge: true, max: 1 }); const max1 = all(); const max1b = all(); ctl({ max: 256, purge: true });
  const rev = all('rev'); const rev2 = all();
  const same = (x, y) => Object.keys(base).filter(k => x[k] !== base[k]).concat(Object.keys(x).filter(k => !(k in base)));
  const D = { on1: same(on1, base), on2: same(on2, base), purgeEach: same(purgeEach, base), max1: same(max1, base), max1b: same(max1b, base), rev: same(rev, base), rev2: same(rev2, base) };
  C('M-1', 'なし（正本）・あり1回目・2回目・毎回消す・上限1（2回）・逆の順（と、そのあと）で、集計の全部が完全に同じ', Object.values(D).every(d => d.length === 0) && Object.keys(base).length > 10, { n: Object.keys(base).length, diff: D, hits: [s1.hit, s2.hit], miss: [s1.miss, s2.miss] });
  // M-2：凍結・命令の写しを壊しても同じ
  const n0 = N(), ys = ev('plogYears')(n0), Cc = ys.length ? ev('plogCols')(n0, ys[0]) : null; const v1 = ev('ci4Center')(Cc, {}, 'team'); const frozen = Object.isFrozen(v1) && Object.isFrozen(v1.rows) && (!v1.rows[0] || Object.isFrozen(v1.rows[0].req));
  const cmds = [['getCenterStats', { by: 'team' }], ['getCountTable', {}], ['getBatteryTable', { kind: 'X' }], ['getReasonAudit', {}], ['getReasonAudit', { detail: true }], ['getLeadDictionary', {}]];
  const wreck = o => { if (o && typeof o === 'object') { for (const k of Object.keys(o)) { if (o[k] && typeof o[k] === 'object') wreck(o[k]); else o[k] = 'X'; } if (Array.isArray(o)) o.length = 0; } };
  const bad = [], badKeys = {}; for (const [c, ar] of cmds) { const r1 = await H.run({ command: c, args: ar }), h1 = hr(r1), k1 = JSON.stringify(body(r1)); wreck(r1); const r2 = await H.run({ command: c, args: ar }); if (hr(r2) !== h1) { bad.push(c + JSON.stringify(ar)); badKeys[c + JSON.stringify(ar)] = dk(JSON.parse(k1), r2).slice(0, 8); } }
  ctl({ off: true }); const offR = await H.run({ command: 'getReasonAudit', args: { detail: true } }), offAud = hr(offR); ctl({ off: false }); const onR = await H.run({ command: 'getReasonAudit', args: { detail: true } }), onAud = hr(onR);
  C('M-2', 'メモの値は凍結（C4）。命令の返す写しを壊しても次の呼び出しは同じ。getReasonAudit（detail なし→あり）の順でも、あり の結果が正本と同じ（写してから50件に切る）', frozen && bad.length === 0 && offAud === onAud, { frozen, bad, badKeys, auditDetail: offAud === onAud, auditDiffKeys: offAud === onAud ? [] : dk(offR, onR).slice(0, 8) });
  const f1 = await fp();
  C('M-3', 'メモは乱数・時計・セーブを変えない（命令と集計を全部呼ぶ前と後で同じ）', f0.save === f1.save && f0.rng === f1.rng && f0.clk === f1.clk, { before: f0, after: f1 });
  // M-4：記録がふえたら
  if (!opt('save') || true) { const r = await H.run({ command: 'advanceGames', args: { n: 1 } }); ctl({ off: false }); const onA = all(); ctl({ off: true }); const offA = all(); ctl({ off: false });
    const d4 = Object.keys(offA).filter(k => onA[k] !== offA[k]); const chg = Object.keys(offA).filter(k => offA[k] !== base[k]).length;
    C('M-4', '1試合進めて記録がふえたあと、メモありとなし（正本）が同じ（古い値を使わない）。変わった集計の数も記録', d4.length === 0, { sim: r.ok !== false ? 'ok' : r.error, diff: d4, changedFromBefore: chg, n: Object.keys(offA).length }); }
  const st = ctl({}); R.data.time = { offMs: +tOff.toFixed(1), on1Ms: +tOn1.toFixed(1), on2Ms: +tOn2.toFixed(1), memo: st };
  C('P-1h', '時間（記録だけ）：集計の全部を1回ずつ、なし・ありの1回目・2回目', null, R.data.time);
  const f = R.checks.filter(x => x.st === 'FAIL').length, p = R.checks.filter(x => x.st === 'PASS').length; console.log(`SUMMARY pass ${p} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
