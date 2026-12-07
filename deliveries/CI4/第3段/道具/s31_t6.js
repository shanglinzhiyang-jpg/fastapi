// CI4 第3段.1 の試験の道具（ヘッドレス）：S3-T6（前の版との行き来。試合と試合の間のセーブ）。
// 計画：deliveries/CI4/第3段/CI4_S3_1_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node s31_t6.js <新しい版の headlessDir> <前の版の headlessDir> <out.json> <作業フォルダ> [--games 3]
//   (a) 前の版で newSeason（2004 巨人 種21）→ n 試合 → セーブ f1。新しい版で f1 を読む：いまの列（t・z・rt・rz・k・b・s・ibb・打席の欄）が前の版で読んだ値と同じ、
//       前の試合は全部 hx 0。新しい版で n 試合進める：前の版で f1 から n 試合進めた値と、いまの列が同じ。新しい試合は hx 1。
//   (b) 新しい版で newSeason → n 試合 → セーブ f2（足した値あり）。前の版で f2 を読んで n 試合進める：誤り 0、いまの列が、前の版で f1 から進めた値と同じ。セーブ f3。
//       新しい版で f3 を読む：新しい版で書いた試合の足した値は残る（hx 1、f2 のときと同じ値）。前の版で進めた試合は hx 0。
//   ・試合の途中のセーブ（前の版が試合の途中まで進めた・途中に球を足した）はヘッドレスのセーブに入らないので、ブラウザの道具で別に確かめる。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hdNew = a[0], hdOld = a[1], outF = a[2], wd = a[3], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const NEW = require(path.resolve(hdNew) + '/headless-api.js').DotHeadless, OLD = require(path.resolve(hdOld) + '/headless-api.js').DotHeadless;
const n = +opt('games', 3), seed = 21;
const run = (H, command, args) => H.run({ command, args: args || {} });
const R = { hdNew: path.basename(path.resolve(hdNew)), hdOld: path.basename(path.resolve(hdOld)), n, checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const must = (r, w) => { if (r.ok === false) throw new Error(w + ' ' + JSON.stringify(r.error)); return r; };
const BASE = ['g', 'd', 'h', 'a', 'pid', 'cid', 'bid', 'pa', 'inn', 'bottom', 'outs', 'run', 'side', 'diff', 'pc', 't', 'z', 'rt', 'rz', 'k', 'c', 'b', 's', 'ibb'];
const ADD = ['hx', 'at', 'az', 'it', 'iz', 'src', 'rej'];
function rows(H) { const N = H._N(), y = N.S.y, Cc = H.ev('plogCols')(N, y), f = H.ev('plogRow'); if (!Cc) return []; const out = []; for (let i = 0; i < Cc.np; i++) out.push(f(Cc, i)); return out; }
const base = rs => rs.map(r => BASE.map(k => r[k] === undefined ? null : r[k]));
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) return { i, a: x[i] || null, b: y[i] || null }; return null; };
(async () => {
  fs.mkdirSync(wd, { recursive: true });
  const f1 = path.join(wd, 's31_t6_f1_old.json'), f2 = path.join(wd, 's31_t6_f2_new.json'), f3 = path.join(wd, 's31_t6_f3_old.json');
  // 前の版：newSeason → n 試合 → f1、続けて n 試合（比べる相手）
  let O = new OLD({ seed, quiet: true }); must(await run(O, 'newSeason', { team: 'G' }), 'old newSeason'); must(await run(O, 'advanceGames', { n }), 'old adv1');
  const oR1 = rows(O); must(await run(O, 'exportSave', { path: f1 }), 'old export f1');
  must(await run(O, 'advanceGames', { n }), 'old adv2'); const oR2 = rows(O), oErr = (O.errors || []).length; O = null;
  // (a) 新しい版で f1
  let H = new NEW({ seed, quiet: true }); must(await run(H, 'loadSave', { path: f1 }), 'new load f1');
  const hR1 = rows(H), okA1 = same(base(hR1), base(oR1)) && hR1.length > 0 && hR1.every(r => r.hx === 0);
  must(await run(H, 'advanceGames', { n }), 'new adv from f1'); const hR2 = rows(H);
  const oldPart = hR2.slice(0, hR1.length), newPart = hR2.slice(hR1.length);
  const okA2 = same(base(hR2), base(oR2)) && oldPart.every(r => r.hx === 0) && newPart.length > 0 && newPart.every(r => r.hx === 1);
  C('S3-T6a', '前の版のセーブ（足した欄なし）を新しい版で開く：いまの列が前の版で読んだ値と同じ・前の試合は hx 0。新しい版で進めた値のいまの列が、前の版で進めた値と同じ・新しい試合は hx 1',
    okA1 && okA2, { atLoad: { n: hR1.length, sameBase: same(base(hR1), base(oR1)), hx0: hR1.filter(r => r.hx === 0).length, diff: firstDiff(base(hR1), base(oR1)) },
      afterAdv: { n: hR2.length, sameBase: same(base(hR2), base(oR2)), oldHx0: oldPart.filter(r => r.hx === 0).length, oldN: oldPart.length, newHx1: newPart.filter(r => r.hx === 1).length, newN: newPart.length, diff: firstDiff(base(hR2), base(oR2)) } });
  H = null;
  // (b) 新しい版：newSeason → n 試合 → f2
  H = new NEW({ seed, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'new newSeason'); must(await run(H, 'advanceGames', { n }), 'new adv');
  const nR1 = rows(H); must(await run(H, 'exportSave', { path: f2 }), 'new export f2'); H = null;
  const sameAsOld = same(base(nR1), base(oR1));
  // 前の版で f2 を開いて n 試合
  O = new OLD({ seed, quiet: true }); const lo = await run(O, 'loadSave', { path: f2 }); must(lo, 'old load f2');
  const o2R1 = rows(O); must(await run(O, 'advanceGames', { n }), 'old adv from f2'); const o2R2 = rows(O), o2Err = (O.errors || []).length;
  let cols = null; try { const N = O._N(); const Cc = O.ev('plogCols')(N, N.S.y); cols = { np: Cc.np, na: Cc.na }; } catch (e) { cols = { err: String(e) }; }
  must(await run(O, 'exportSave', { path: f3 }), 'old export f3'); O = null;
  const okB1 = same(base(o2R1), base(oR1)) && same(base(o2R2), base(oR2)) && o2Err === oErr && !cols.err;
  C('S3-T6b1', '新しい版のセーブ（足した値あり）を前の版で開いて進める：誤りが増えない、前の版の読みこみ（plogCols）が動く、いまの列が前の版だけで進めた値と同じ',
    okB1, { newVsOldAtN: sameAsOld, atLoad: same(base(o2R1), base(oR1)), afterAdv: same(base(o2R2), base(oR2)), diff: firstDiff(base(o2R2), base(oR2)), errors: { old: oErr, oldFromNew: o2Err }, cols, loadWarnings: lo.warnings || [] });
  // 新しい版で f3
  H = new NEW({ seed, quiet: true }); must(await run(H, 'loadSave', { path: f3 }), 'new load f3'); const h3 = rows(H); H = null;
  const keep = h3.slice(0, nR1.length), later = h3.slice(nR1.length);
  const keepSame = same(keep.map(r => ADD.map(k => r[k])), nR1.map(r => ADD.map(k => r[k]))) && keep.every(r => r.hx === 1);
  const okB2 = same(base(h3), base(oR2)) && keepSame && later.length > 0 && later.every(r => r.hx === 0);
  C('S3-T6b2', '前の版で進めたセーブを新しい版で開く：新しい版で書いた試合の足した値は残る（hx 1・同じ値）、前の版で進めた試合は hx 0、いまの列は前の版だけで進めた値と同じ',
    okB2, { n: h3.length, keepN: keep.length, keepSame, keepHx1: keep.filter(r => r.hx === 1).length, laterN: later.length, laterHx0: later.filter(r => r.hx === 0).length, baseSame: same(base(h3), base(oR2)) });
  put(); console.log('S31T6_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
