// 版3（CI4 本体B-2a-2。計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §1.2 の軽の指摘5。保存の時刻を見ること）：版2 の (3) oldBuildNoAdvance の日付の比べが、
//   ヘッドレスの入れ物に無い欄（H._N().day。いつも undefined）どうしの比べで、いつも真になっていた（審査 B2A-T15 の指摘）。版3 は日付を実在する欄で比べる：
//   ゲームの日の番号 H.G.state.day（ヘッドレスの advanceMonth・_advanceToDate が読む欄）・N.lastDay・公式戦の進んだ試合の数 N.S.done の3つ。どれかが読めない（undefined）ときは偽にする
//   （2026-12-08 に headless168／167 で、2試合のあとのセーブを読んだ入れ物で3つとも数が入ることを確かめた）。
//   ほかの所（(1)(2)(4)〜(7)）と基準は版2 と同じ。出力に toolVer: 3 を書く（判定の台本 b2a2_judge.py は toolVer 3 だけを読む）。why.tenDaysSame・controlOldLegacy の日も同じ欄に直した。
// 版2（2026-12-08。保存の時刻を見ること）：版1 の (5) tenDaysSame が、advanceGames（既定の stop "atLeast"＝n 試合以上になった日で止まる。README「1〜2試合多く進むことがある」）で
//   10 試合と 5＋5 試合を比べたため、終わりの日がずれて（10 試合は day 6、5＋5 は day 7）不合格になった。土台の版 headless165 の legacy でも同じずれが出た（道具の誤り。work/ci4b2a/diag）。
//   版2 は (5) だけを advanceExactGames（自分の試合をちょうど n 試合。README「1試合ずつ n 回と、n 試合を1回で、結果は同じ」）に変えた。比べるもの（セーブの文字の全部）と基準は同じ。
//   参考として、同じ道具で土台の版の legacy を比べた値を why.controlOldLegacy に書く（判定に使わない）。版1 の出力は消さずに残す。
// CI4 本体B-2a T10（セーブ・切りかえ）の道具の下書き（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4 の T10）。ゲームのコードは変えない。
// node b2a_save.js <B-2a の headlessDir> <土台の headlessDir> <作業のフォルダ> <out.json> [--seed 61]
//  (1) legacyNoKey：legacy で2試合進めてセーブ → セーブの文字に "ci4Mode" が無い。読みこんでもう一度書いても無い
//  (2) strictKey：strict にしてセーブ → "ci4Mode":"strict" がある
//  (3) oldBuildStops・oldBuildNoAdvance：strict のセーブを土台の版（strict を知らない）で読み、1試合進める命令 → 止まる（ok でない）、日付・乱数・セーブの文字が変わらない
//  (4) strictToLegacy：B-2a の版で strict のセーブを読み、setCi4Mode legacy → ok、セーブの文字に "ci4Mode" が無い
//  (5) tenDaysSame：strict で10試合続けて進めた物と、5試合→セーブ→新しい起動で読みこみ→5試合の物で、セーブの文字（状態・乱数・時計）が同じ
//  (6) refuseLive：試合采配の途中（liveStart のあと）の setCi4Mode legacy／strict は NOT_NOW
//  (7) refuseIlSave：試合の途中のセーブ（N.ilSave）があるときの setCi4Mode strict は NOT_NOW（ilSave は道具が置いた値。切りかえを断る所の確かめ）
// 書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdNew, hdOld, W, outF] = process.argv.slice(2), opt = (k, d) => { const a = process.argv, i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const seed = Number(opt('seed', 61)), hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const R = {}, why = {};
const mk = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = async (H, c, a) => { const r = await run(H, c, a); if (!r || r.ok === false) throw new Error(c + ' ' + JSON.stringify(r && r.error)); return r; };
(async () => {
  fs.mkdirSync(W, { recursive: true });
  const fL = path.join(W, 'legacy.json'), fL2 = path.join(W, 'legacy2.json'), fS = path.join(W, 'strict.json'), fS2 = path.join(W, 'strict_to_legacy.json'), f5 = path.join(W, 'strict5.json');
  // (1)
  { const H = mk(hdNew); await must(H, 'newSeason', { team: 'G' }); await must(H, 'advanceGames', { n: 2 }); await must(H, 'exportSave', { path: fL });
    const a = fs.readFileSync(fL, 'utf8'); const H2 = mk(hdNew); await must(H2, 'loadSave', { path: fL }); await must(H2, 'exportSave', { path: fL2 }); const b = fs.readFileSync(fL2, 'utf8');
    R.legacyNoKey = !a.includes('"ci4Mode"') && !b.includes('"ci4Mode"'); why.legacyNoKey = { a: a.includes('"ci4Mode"'), b: b.includes('"ci4Mode"') }; }
  // (2)
  { const H = mk(hdNew); await must(H, 'loadSave', { path: fL }); const m = await must(H, 'setCi4Mode', { mode: 'strict' }); await must(H, 'exportSave', { path: fS });
    const s = fs.readFileSync(fS, 'utf8'); R.strictKey = s.includes('"ci4Mode":"strict"') && m.mode === 'strict'; why.strictKey = { has: s.includes('"ci4Mode":"strict"'), note: m.note }; }
  // (3)
  { const H = mk(hdOld); const l = await run(H, 'loadSave', { path: fS }); const dayOf = () => [H.G && H.G.state ? H.G.state.day : undefined, H._N() ? H._N().lastDay : undefined, H._N() && H._N().S ? H._N().S.done : undefined]; const d0 = dayOf(), r0 = String(H._rngState()), s0 = hh(H.saveText());
    const g = await run(H, 'advanceGames', { n: 1 }); const d1 = dayOf(), r1 = String(H._rngState()), s1 = hh(H.saveText());
    R.oldBuildStops = !!(g && g.ok === false); R.oldBuildNoAdvance = d0.every(v => v !== undefined) && d0.every((v, i) => v === d1[i]) && r0 === r1 && s0 === s1;
    why.oldBuild = { loadOk: l && l.ok !== false, loadWarnings: l && l.warnings, advance: g && (g.error || g.ok), d0, d1, rngSame: r0 === r1, saveSame: s0 === s1 }; }
  // (4)
  { const H = mk(hdNew); await must(H, 'loadSave', { path: fS }); const m = await run(H, 'setCi4Mode', { mode: 'legacy' }); await must(H, 'exportSave', { path: fS2 });
    const s = fs.readFileSync(fS2, 'utf8'); R.strictToLegacy = !!(m && m.ok !== false && m.mode === 'legacy') && !s.includes('"ci4Mode"'); why.strictToLegacy = { m: m && (m.error || m.mode), has: s.includes('"ci4Mode"') }; }
  // (5)
  { const A = mk(hdNew); await must(A, 'newSeason', { team: 'G' }); await must(A, 'setCi4Mode', { mode: 'strict' }); await must(A, 'advanceExactGames', { n: 10 }); const a = A.saveText();
    const B1 = mk(hdNew); await must(B1, 'newSeason', { team: 'G' }); await must(B1, 'setCi4Mode', { mode: 'strict' }); await must(B1, 'advanceExactGames', { n: 5 }); await must(B1, 'exportSave', { path: f5 });
    const B2 = mk(hdNew); await must(B2, 'loadSave', { path: f5 }); await must(B2, 'advanceExactGames', { n: 5 }); const b = B2.saveText();
    R.tenDaysSame = a === b; why.tenDaysSame = { a: hh(a), b: hh(b), dayA: A.G.state.day, dayB: B2.G.state.day, doneA: A._N().S && A._N().S.done, doneB: B2._N().S && B2._N().S.done, tool: 'v3 advanceExactGames' };
    // 参考（判定に使わない）：同じ道具で土台の版の legacy でも同じになるか（道具が正しく比べられるかの確かめ）
    { const C = mk(hdOld); await must(C, 'newSeason', { team: 'G' }); await must(C, 'advanceExactGames', { n: 10 }); const c = C.saveText();
      const D1 = mk(hdOld); await must(D1, 'newSeason', { team: 'G' }); await must(D1, 'advanceExactGames', { n: 5 }); const fo = path.join(W, 'old_legacy5.json'); await must(D1, 'exportSave', { path: fo });
      const D2 = mk(hdOld); await must(D2, 'loadSave', { path: fo }); await must(D2, 'advanceExactGames', { n: 5 }); const d = D2.saveText();
      why.controlOldLegacy = { same: c === d, c: hh(c), d: hh(d), dayC: C.G.state.day, dayD: D2.G.state.day }; } }
  // (6)
  { const H = mk(hdNew); await must(H, 'newSeason', { team: 'G' }); await must(H, 'setCi4Mode', { mode: 'strict' }); { let ls = await run(H, 'liveStart', { notify: 'every' }); for (let i = 0; i < 3 && ls && ls.ok === false && ls.error && ls.error.code === 'NO_GAME'; i++) { await must(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: 'every' }); } if (!ls || ls.ok === false || ls.done) throw new Error('liveStart ' + JSON.stringify(ls && ls.error)); }
    const x = await run(H, 'setCi4Mode', { mode: 'legacy' }); const y = await run(H, 'setCi4Mode', { mode: 'shadow' }); await run(H, 'liveAbort', {});
    R.refuseLive = !!(x && x.ok === false && x.error && x.error.code === 'NOT_NOW') && !!(y && y.ok === false && y.error && y.error.code === 'NOT_NOW'); why.refuseLive = { x: x && x.error, y: y && y.error }; }
  // (7)
  { const H = mk(hdNew); await must(H, 'newSeason', { team: 'G' }); H._N().ilSave = { b2aTest: 1 };
    const x = await run(H, 'setCi4Mode', { mode: 'strict' }); const m = await run(H, 'getCi4Mode', {});
    R.refuseIlSave = !!(x && x.ok === false && x.error && x.error.code === 'NOT_NOW') && m.mode === 'legacy'; why.refuseIlSave = { x: x && x.error, mode: m.mode }; }
  const o = { toolVer: 3, hdNew: path.basename(hdNew), hdOld: path.basename(hdOld), seed, ...R, why };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  const bad = Object.entries(R).filter(([k, v]) => v !== true).map(([k]) => k);
  console.log(bad.length ? 'B2A_T10_FAIL ' + bad.join(',') : 'B2A_T10_PASS', JSON.stringify(R)); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
