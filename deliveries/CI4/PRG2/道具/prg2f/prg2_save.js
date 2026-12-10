// CI4 PRG2 PRG-2（prg0_save.js の写し。詳しいの表示の確かめだけ直した：計画 §10 D27）。元の PRG-0：保存・再開の試験のヘッドレスの分（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P10、§10 D1）。ゲームのコードは変えない（命令を呼ぶだけ）。
// node prg0_save.js <PRG-0 の headlessDir> <前の版の headlessDir（headless169）> <作業のフォルダ> <out.json> [--seed 601] [--year 2004]
//  (1) dayEnd：strict で3試合進めて getPitchReasons（全部の球の意味 ID・文面 ID・段・全文・照らしの成否）→ exportSave → 新しい起動で loadSave → もう一度。同じこと（理由 0 個は不合格）。
//      あわせて：命令を呼ぶ前と後でセーブの文字が同じ（callNoSaveChange）・セーブに "prg2" の文字が無い（noPrg2Key＝新しいキーなし）・詳しいの表示に辞書の版が出る（detailDict）。
//  (2) midGame：2試合のあとをセーブ（試合の前の状態）。A＝試合采配（liveStart・既定の乱数 same）で最後まで。B＝同じセーブから試合采配で 25 の判断まで進めて liveExport → 新しい起動で liveResume（rng same）→ 最後まで。
//      A と B のその試合の文（全部の球）が同じ（試合の途中のセーブ・再開。ヘッドレスの試合の途中の保存は liveExport の記録）。参考にセーブの文字の同一も書く。
//  (3) oldSave：前の版（headless169）で同じ種・同じ進め方の3試合のセーブ → PRG-0 の版で読む。記録の文（1035 の文）が前の版の記録と同じ・新しい文に辞書の版（dict・v）と
//      「表示のときに記録から作る」の説明（source）が付く・詳しいの表示に辞書の版が出る・同じ3試合を PRG-0 の版で進めた物の文と同じ（版をまたいでも同じ文に作りなおす）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), [hdNew, hdOld, W, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 3 ? a[i + 1] : d; };
const seed = Number(opt('seed', 601)), year = Number(opt('year', 2004)), hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const mk = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = async (H, c, x) => { const r = await run(H, c, x); if (!r || r.ok === false) throw new Error(c + ' ' + JSON.stringify(r && r.error)); return r; };
const cfg = () => { const c = { team: 'G' }; if (year !== 2004) c.leagueYear = year; return c; };
const sigOf = r => ({ v: r.v, dict: r.dict, games: r.games.map(g => [g.key, g.rows.map(x => [String(x.id), x.reasons.map(y => [y.meaningId, y.variantId, y.phase, y.full, y.ok ? 1 : 0])])]) });
// PRG-2（計画 §10 D27）：詳しいの表示の確かめ。PRG-0 の道具は末尾が「／辞書の版〕」だけを数えていて、PRG-1 の新しい意味の球（末尾が「／記録の規則 R.…〕」）を落としていた。
//   ここでは、つけ札が〔意味 ID／文面 ID／辞書の版〕か、新しい意味（R. でない）の時だけ〔意味 ID／文面 ID／辞書の版／記録の規則 R.…〕であることを確かめる（意味 ID・文面 ID も照らす＝前より厳しい）
const detailOk = (y, dict) => { if (!y || typeof y.text !== 'string' || !y.meaningId || !y.variantId) return false; const head = '〔' + y.meaningId + '／' + y.variantId + '／' + dict, i = y.text.indexOf(head); if (i < 0) return false;
  const rest = y.text.slice(i + head.length); if (rest.startsWith('〕')) return true; const m = /^／記録の規則 R\.([^〕／]+)〕/.exec(rest); return !!m && !y.meaningId.startsWith('R.'); };
const nReasons = s => s.games.reduce((t, g) => t + g[1].reduce((u, x) => u + x[1].length, 0), 0);
const diffOf = (A, B) => { const o = []; const mb = new Map(); for (const g of B.games) for (const x of g[1]) mb.set(g[0] + '|' + x[0], JSON.stringify(x[1]));
  for (const g of A.games) for (const x of g[1]) { const k = g[0] + '|' + x[0], v = mb.get(k); if (v !== JSON.stringify(x[1])) { o.push({ k, a: JSON.stringify(x[1]).slice(0, 200), b: v ? v.slice(0, 200) : null }); if (o.length >= 5) return o; } } return o; };
const startLive = async H => { const t = () => run(H, 'liveStart', { notify: 'every' }); let ls = await t();
  for (let i = 0; i < 3 && ls && (ls.ok === false || ls.done); i++) { if (ls.ok === false && !(ls.error && ls.error.code === 'NO_GAME')) break; await must(H, 'advanceGames', { n: 1 }); ls = await t(); }
  if (!ls || ls.ok === false) throw new Error('liveStart ' + JSON.stringify(ls && ls.error)); return ls; };
const toEnd = async (H, r, maxSteps) => { let n = 0; while (!r.done && n < (maxSteps || 3000)) { r = await must(H, 'liveCommand', { command: {} }); n++; } return { r, n }; };
const lastKey = H => { const rec = (H._N().S.ai1035 && H._N().S.ai1035.recent) || []; const g = rec[rec.length - 1]; return g ? g.key : null; };
const R = {}, why = {};
(async () => {
  fs.mkdirSync(W, { recursive: true });
  const f1 = path.join(W, 'dayend.json'), fpre = path.join(W, 'pregame.json'), fold = path.join(W, 'old169.json');
  // (1) 日の終わり
  { const H = mk(hdNew); await must(H, 'newSeason', cfg()); await must(H, 'setCi4Mode', { mode: 'strict' }); await must(H, 'advanceExactGames', { n: 3 });
    const s0 = H.saveText(), A = sigOf(await must(H, 'getPitchReasons', { tier: 'standard', audit: false })), s1 = H.saveText();
    const D = await must(H, 'getPitchReasons', { tier: 'detail', audit: false }); let dN = 0, dBad = 0, dNewM = 0; for (const g of D.games) for (const x of g.rows) for (const y of x.reasons) { dN++; if (!detailOk(y, D.dict)) dBad++; else if (y.meaningId && !y.meaningId.startsWith('R.')) dNewM++; }
    await must(H, 'exportSave', { path: f1 });
    const H2 = mk(hdNew); await must(H2, 'loadSave', { path: f1 }); const B = sigOf(await must(H2, 'getPitchReasons', { tier: 'standard', audit: false }));
    const n = nReasons(A); R.dayEndSame = n > 0 && JSON.stringify(A) === JSON.stringify(B); R.callNoSaveChange = s0 === s1; R.noPrg2Key = !/prg2/i.test(s1) && !/prg2/i.test(fs.readFileSync(f1, 'utf8')); R.detailDict = dN > 0 && dBad === 0;
    why.dayEnd = { games: A.games.length, reasons: n, dict: [A.dict, B.dict], v: [A.v, B.v], diff: diffOf(A, B), s0: hh(s0), s1: hh(s1), saveBytes: Buffer.byteLength(s1), detail: { n: dN, bad: dBad, newMeaning: dNewM } }; }
  // (2) 試合の途中
  { const H0 = mk(hdNew); await must(H0, 'newSeason', cfg()); await must(H0, 'setCi4Mode', { mode: 'strict' }); await must(H0, 'advanceExactGames', { n: 2 }); await must(H0, 'exportSave', { path: fpre });
    const HA = mk(hdNew); await must(HA, 'loadSave', { path: fpre }); const ea = await toEnd(HA, await startLive(HA)); const kA = lastKey(HA);
    const A = sigOf(await must(HA, 'getPitchReasons', { game: kA, tier: 'standard', audit: false })), sA = HA.saveText();
    const HB = mk(hdNew); await must(HB, 'loadSave', { path: fpre }); let r = await startLive(HB), k = 0; while (!r.done && k < 25) { r = await must(HB, 'liveCommand', { command: {} }); k++; }
    const midDone = !!r.done; const X = (await must(HB, 'liveExport', {})).live; fs.writeFileSync(path.join(W, 'live_export.json'), JSON.stringify(X));
    const HC = mk(hdNew); const rc = await must(HC, 'liveResume', { live: X, rng: 'same' }); const ec = await toEnd(HC, rc); const kC = lastKey(HC);
    const C = sigOf(await must(HC, 'getPitchReasons', { game: kC, tier: 'standard', audit: false })), sC = HC.saveText();
    const n = nReasons(A); R.midGameSame = n > 0 && !midDone && kA === kC && JSON.stringify(A) === JSON.stringify(C);
    why.midGame = { keyA: kA, keyC: kC, reasons: n, stepsA: ea.n, stepsBeforeExport: k, midDone, stepsAfterResume: ec.n, diff: diffOf(A, C), saveSame: sA === sC, sA: hh(sA), sC: hh(sC) }; }
  // (3) 前の版のセーブ
  { const HO = mk(hdOld); await must(HO, 'newSeason', cfg()); await must(HO, 'setCi4Mode', { mode: 'strict' }); await must(HO, 'advanceExactGames', { n: 3 }); await must(HO, 'exportSave', { path: fold });
    const recO = (HO._N().S.ai1035 && HO._N().S.ai1035.recent) || [], origO = new Map(); for (const g of recO) for (const x of g.rows || []) if (x && Array.isArray(x.reason)) origO.set(g.key + '|' + x.id, JSON.stringify(x.reason.map(r => r.text)));
    const HN = mk(hdNew); const l = await run(HN, 'loadSave', { path: fold }); if (!l || l.ok === false) throw new Error('loadSave old ' + JSON.stringify(l && l.error));
    const P = await must(HN, 'getPitchReasons', { tier: 'standard', audit: false }); let n = 0, origBad = 0, miss = 0;
    for (const g of P.games) for (const x of g.rows) { const o = origO.get(g.key + '|' + x.id); if (!o) { miss++; continue; } const got = JSON.stringify(x.reasons.map(y => y.orig)); n += x.reasons.length; if (got !== o) origBad++; }
    const D = await must(HN, 'getPitchReasons', { tier: 'detail', audit: false }); let dN = 0, dBad = 0, dNewM = 0; for (const g of D.games) for (const x of g.rows) for (const y of x.reasons) { dN++; if (!detailOk(y, D.dict)) dBad++; else if (y.meaningId && !y.meaningId.startsWith('R.')) dNewM++; }
    const HM = mk(hdNew); await must(HM, 'newSeason', cfg()); await must(HM, 'setCi4Mode', { mode: 'strict' }); await must(HM, 'advanceExactGames', { n: 3 });
    const A = sigOf(P), M = sigOf(await must(HM, 'getPitchReasons', { tier: 'standard', audit: false }));
    R.oldSaveLoads = n > 0 && miss === 0; R.oldSaveOrigKept = n > 0 && origBad === 0; R.oldSaveDictShown = !!P.dict && !!P.v && /記録から作る/.test(String(P.source || '')) && dN > 0 && dBad === 0;
    R.oldSaveSameAsNative = nReasons(A) > 0 && JSON.stringify(A) === JSON.stringify(M);
    why.oldSave = { loadWarnings: l.warnings || null, games: P.games.length, reasons: n, miss, origBad, dict: P.dict, v: P.v, source: P.source, detail: { n: dN, bad: dBad, newMeaning: dNewM }, diffNative: diffOf(A, M), oldSaveBytes: fs.statSync(fold).size }; }
  const o = { toolVer: 2, hdNew: path.basename(path.resolve(hdNew)), hdOld: path.basename(path.resolve(hdOld)), seed, year, ...R, why };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  const bad = Object.entries(R).filter(([, v]) => v !== true).map(([k]) => k);
  console.log(bad.length ? 'PRG0_SAVE_FAIL ' + bad.join(',') : 'PRG0_SAVE_PASS', JSON.stringify(R)); process.exit(0);
})().catch(e => { fs.writeSync(2, 'ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });   // D46 の追記 10（審査 6 回目の軽 8）：ヘッドレスの quiet が console.error を差しかえるので、止まった理由は fd 2 に書く（季節の道具と同じ）
