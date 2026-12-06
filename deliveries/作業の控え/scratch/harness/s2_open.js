// 修正版 S2：ブラウザでセーブを開いたときの物理のモードの反映（計画 6章 L-1〜L-4・L-7）と、未知のモードのブラウザの試験（U-4）
// node s2_open.js <html直す前> <html直した版> <physics-v1 の状態.json> <古いセーブの状態.json> <out.json>
// ブラウザの乱数は state_hash.js と同じ（ページのスクリプトより前に、種を入れなおせて引いた回数を数える Math.random を入れる）。
// 1日は G.soloNextDay（state_hash.js と同じ）。比べるハッシュは state_hash.js と同じ中身（順位・打撃・投球・試合数・選手）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const [htmlA, htmlB, physF, oldF, outF] = process.argv.slice(2);
const h = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const R = { before: path.basename(htmlA), after: path.basename(htmlB), runs: {}, checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
async function boot(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  return { b, p, errs };
}
// ページの中の関数（文字列で渡す）
const PAGE = `
window.__s2 = {
  phys() { let dec = null, n = null, ex = null, tx = null; try { dec = window.__tmEval('BP4').summary().decided; } catch (e) { dec = 'err'; } try { n = window.__tmEval('BP2_S').n; } catch (e) { n = 'err'; }
    try { ex = window.__tmEval('BP5_S').cur.slice(); } catch (e) { ex = 'err'; } try { const i = window.__bp4tx.info(); tx = { n: i.n, last: i.log.length ? i.log[i.log.length - 1].msg : null, on: i.on }; } catch (e) { tx = 'err'; }
    return { inst: window.__bp2.installed(), dec, n, ex, tx }; },
  dig() { const N = window.__game.state.npb, S = N.S; return JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr])]); },
  open(j) { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); },
  day(tag) { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed(tag); const c0 = window.__rcnt, d0 = N.S.done, l0 = N.lastDay, y0 = G.state.day; G.soloNextDay(); const notes = (G.morningNotes || []).map(String); G.morningNotes = [];
    return { rand: window.__rcnt - c0, done0: d0, done1: G.state.npb.S.done, lastDay0: l0, lastDay1: G.state.npb.lastDay, day0: y0, day1: G.state.day, notes: notes.filter(t => /物理/.test(t)).map(t => t.slice(0, 600)) }; },
  nHash() { const N = window.__game.state.npb; const o = {}; for (const k of Object.keys(N).sort()) o[k] = N[k]; return JSON.stringify(o); }
};`;
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o); };
const sha = s => h(s);
async function oneCase(file, label, stateJ, extra) {
  const B = await boot(file); const p = B.p; await p.evaluate(PAGE);
  const r = { label };
  if (extra && extra.pre) { await p.evaluate(j => window.__s2.open(j), extra.pre); r.pre = { open: await p.evaluate(() => window.__s2.phys()), day: await p.evaluate(() => window.__s2.day('preday')), after: await p.evaluate(() => window.__s2.phys()) }; }
  await p.evaluate(j => window.__s2.open(j), stateJ); await p.waitForTimeout(500);
  r.open = await p.evaluate(() => window.__s2.phys()); r.modeOf = await p.evaluate(() => window.__bp2.modeOf(window.__game.state.npb));
  const nh0 = sha(await p.evaluate(() => window.__s2.nHash())), dg0 = sha(await p.evaluate(() => window.__s2.dig()));
  r.day = await p.evaluate(() => window.__s2.day('day0')); r.after = await p.evaluate(() => window.__s2.phys());
  r.dig = sha(await p.evaluate(() => window.__s2.dig())); r.nHashSame = sha(await p.evaluate(() => window.__s2.nHash())) === nh0; r.digSameAsBefore = r.dig === dg0;
  r.bpMode = await p.evaluate(() => { const N = window.__game.state.npb; return N.bpMode === undefined ? '(なし)' : N.bpMode; });
  if (extra && extra.reselect) { // U-4 の後半：物理エンジンの設定（開発者用の入口 __bp2.setMode と同じ関数 bp2SetMode）で legacy を選びなおして1日
    r.reselect = await p.evaluate(() => { const N = window.__game.state.npb; const s = window.__bp2.setMode(N, 'legacy'); return { ok: s && s.ok, err: s && s.err, mode: N.bpMode === undefined ? '(なし)' : N.bpMode }; });
    r.reselectPhys = await p.evaluate(() => window.__s2.phys());
    r.day2 = await p.evaluate(() => window.__s2.day('day0')); r.dig2 = sha(await p.evaluate(() => window.__s2.dig()));
  }
  r.errs = B.errs.slice(0, 4); await B.b.close(); return r;
}
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'), oldJ = fs.readFileSync(oldF, 'utf8');
  const legJ = variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; });
  const phxJ = variant(physJ, N => { N.bpExtras = ['bunt']; });
  const ukJ = variant(physJ, N => { N.bpMode = 'physics-v9'; });
  for (const [k, file] of [['before', htmlA], ['after', htmlB]]) {
    const run = R.runs[k] = { file: path.basename(file) };
    { const B = await boot(file); run.ver = await B.p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model })); await B.b.close(); }
    const shJv = variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = run.ver.bp2; delete N.bpExtras; });
    run.P = await oneCase(file, 'physics-v1', physJ); put(); console.log(k, 'P', JSON.stringify(run.P).slice(0, 400));
    run.SH = await oneCase(file, 'shadow', shJv); put(); console.log(k, 'SH', JSON.stringify(run.SH).slice(0, 400));
    run.LG = await oneCase(file, 'legacy（物理の項目を消した）', legJ); put(); console.log(k, 'LG', JSON.stringify(run.LG).slice(0, 400));
    run.OLD = await oneCase(file, '古いセーブ', oldJ); put(); console.log(k, 'OLD', JSON.stringify(run.OLD).slice(0, 400));
    run.L4 = await oneCase(file, 'physics-v1（追加プレー bunt）を開いて1日 → 同じページで legacy を開く', legJ, { pre: phxJ }); put(); console.log(k, 'L4', JSON.stringify(run.L4).slice(0, 400));
    run.UK = await oneCase(file, '未知のモード physics-v9', ukJ, { reselect: true }); put(); console.log(k, 'UK', JSON.stringify(run.UK).slice(0, 600));
  }
  const A = R.runs.before, Bf = R.runs.after; const C = (id, d, ok, v) => { R.checks.push({ id, d, st: ok ? 'PASS' : 'FAIL', v }); console.log(ok ? 'PASS' : 'FAIL', id, d, JSON.stringify(v).slice(0, 500)); };
  for (const [k, r] of [['直す前', A], ['直した版', Bf]]) {
    C(`L-1[${k}]`, 'physics-v1 のセーブを開くと包みが入り、1日で物理が決めた打球が 0 より大きい', !!(r.P.open.inst && typeof r.P.after.dec === 'number' && r.P.after.dec > (r.P.open.dec || 0)), { inst: r.P.open.inst, dec0: r.P.open.dec, dec1: r.P.after.dec, done: [r.P.day.done0, r.P.day.done1] });
    C(`L-2[${k}]`, 'shadow のセーブを開くと包みが入り、物理の記録が増える。成績は legacy と同じ', !!(r.SH.open.inst && typeof r.SH.after.n === 'number' && r.SH.after.n > (r.SH.open.n || 0) && r.SH.dig === r.LG.dig && r.SH.day.rand === r.LG.day.rand), { inst: r.SH.open.inst, n0: r.SH.open.n, n1: r.SH.after.n, sameDigAsLegacy: r.SH.dig === r.LG.dig, rand: [r.SH.day.rand, r.LG.day.rand] });
  }
  C('L-3', 'legacy・古いセーブ：包みは入らず、1日のあとのハッシュと乱数の数が直す前と同じ', !!(!A.LG.open.inst && !Bf.LG.open.inst && !A.OLD.open.inst && !Bf.OLD.open.inst && A.LG.dig === Bf.LG.dig && A.LG.day.rand === Bf.LG.day.rand && A.OLD.dig === Bf.OLD.dig && A.OLD.day.rand === Bf.OLD.day.rand),
    { LG: { inst: [A.LG.open.inst, Bf.LG.open.inst], dig: [A.LG.dig, Bf.LG.dig], rand: [A.LG.day.rand, Bf.LG.day.rand] }, OLD: { inst: [A.OLD.open.inst, Bf.OLD.open.inst], dig: [A.OLD.dig, Bf.OLD.dig], rand: [A.OLD.day.rand, Bf.OLD.day.rand] } });
  C('L-4[直した版]', '同じページで physics-v1（追加プレーあり）のあとに legacy を開くと、包みが外れ追加プレーの一覧が空。legacy だけを開いた回と同じ結果', !!(Bf.L4.pre && Bf.L4.pre.open.inst && Array.isArray(Bf.L4.pre.open.ex) && Bf.L4.pre.open.ex.length > 0 && !Bf.L4.open.inst && Array.isArray(Bf.L4.open.ex) && Bf.L4.open.ex.length === 0 && Bf.L4.dig === Bf.LG.dig && Bf.L4.day.rand === Bf.LG.day.rand),
    { preInst: Bf.L4.pre && Bf.L4.pre.open.inst, preEx: Bf.L4.pre && Bf.L4.pre.open.ex, inst: Bf.L4.open.inst, ex: Bf.L4.open.ex, sameAsLegacy: Bf.L4.dig === Bf.LG.dig, rand: [Bf.L4.day.rand, Bf.LG.day.rand] });
  { const u = Bf.UK; const msg = u.after.tx && u.after.tx.last || '', note = (u.day.notes || []).join('\n');
    C('L-7[直した版]', '未知のモードのセーブを開くと包みが入る', !!u.open.inst, { inst: u.open.inst, modeOf: u.modeOf });
    C('U-4a[直した版]', '未知のモードで1日：エラーの窓（理由・選びなおし方）が出て、試合を行わず、N の中身・成績が進める前と同じ。bpMode は書きかわらない', !!(u.after.tx && u.after.tx.n > (u.open.tx && u.open.tx.n || 0) && /知らない物理のモード/.test(msg) && /知らない物理のモード/.test(note) && /選びなおす/.test(note) && u.day.done1 === u.day.done0 && u.day.lastDay1 === u.day.lastDay0 && u.nHashSame && u.digSameAsBefore && u.bpMode === 'physics-v9'),
      { txN: [u.open.tx && u.open.tx.n, u.after.tx && u.after.tx.n], msg: msg.slice(0, 160), note: note.slice(0, 300), done: [u.day.done0, u.day.done1], lastDay: [u.day.lastDay0, u.day.lastDay1], calendarDay: [u.day.day0, u.day.day1], nHashSame: u.nHashSame, digSame: u.digSameAsBefore, bpMode: u.bpMode });
    C('U-4b[直した版]', '未知のモードで止まった日に、乱数を引かない（乱数の数 0）', u.day.rand === 0, { rand: u.day.rand });
    C('U-4c[直した版]', 'legacy を選びなおすと進み、土台の legacy のセーブを1日進めた回と、状態のハッシュ・乱数の数が同じ', !!(u.reselect && u.reselect.ok && u.day2.done1 > u.day2.done0 && u.dig2 === Bf.LG.dig && u.day2.rand === Bf.LG.day.rand),
      { reselect: u.reselect, inst: u.reselectPhys && u.reselectPhys.inst, done: [u.day2.done0, u.day2.done1], lastDay: [u.day2.lastDay0, u.day2.lastDay1], sameAsLegacy: u.dig2 === Bf.LG.dig, rand: [u.day2.rand, Bf.LG.day.rand], legacyDone: [Bf.LG.day.done0, Bf.LG.day.done1] }); }
  put(); const n = R.checks.filter(c => c.st === 'PASS').length; console.log(`SUMMARY pass ${n} fail ${R.checks.length - n}`); process.exit(0);
})().catch(e => { console.error(e); R.err = String(e && e.stack || e); put(); process.exit(1); });
