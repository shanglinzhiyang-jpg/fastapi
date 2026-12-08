// CI4 第3段.2 の入力：足した値を持つシーズン終わりのセーブ（S32-T5・S32-T6 の観察）。計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §2。
// 書いた時刻はファイルの保存の時刻を見ること。
// node s32_mksave.js <headlessDir> <outDir> [--seed 21] [--team G] [--years 2]
//  ・1年目：newSeason → finishSeason → s32_1y.json（その年のレギュラーシーズンの終わり）。
//  ・2年目（--years 2）：CLI の offseason advance と同じ進め方（H._act のあと soloNextDay を1日ずつ。次の年の開幕の日の前で止める）→ finishSeason → s32_2y.json。
//  ・ログはディスクに書かない（logs: false。ディスクの空きが少ないため）。HL_PDB の記録も作らない（この入力には要らない）。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], od = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); fs.mkdirSync(od, { recursive: true });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r).slice(0, 400)); return r; };
const num = v => Number.isFinite(+v) ? +v : 0;
const info = (H, f) => { const N = H._N(), L = N.plog && N.plog.y ? N.plog.y : {}, ys = {}; for (const k of Object.keys(L)) { const Y = L[k]; let x = 0, hx = 0; for (const G of Y.g || []) { if (typeof G.x === 'string' && !G.xb) { x++; hx += G.x.length / 4; } } ys[k] = { games: (Y.g || []).length, n: Y.n, xv: Y.xv || 0, gamesWithX: x, pitchesWithX: hx }; }
  return { file: path.basename(f), bytes: fs.statSync(f).size, y: N.S && N.S.y, done: N.S && N.S.done, N: N.S && N.S.N, plog: ys }; };
(async () => {
  const t0 = Date.now(), H = new DotHeadless({ seed: +opt('seed', 21), quiet: true, logs: false }), out = { args: { seed: +opt('seed', 21), team: opt('team', 'G'), years: +opt('years', 2) }, saves: [] };
  must(await H.run({ command: 'newSeason', args: { team: out.args.team } }), 'newSeason');
  must(await H.run({ command: 'finishSeason', args: {} }), 'finishSeason1');
  const f1 = path.resolve(od, 's32_1y.json'); must(await H.run({ command: 'exportSave', args: { path: f1 } }), 'export1');
  out.saves.push({ ...info(H, f1), sec: Math.round((Date.now() - t0) / 1000) }); console.log('SAVE', JSON.stringify(out.saves.at(-1)));
  if (out.args.years >= 2) {
    const y0 = num(H._N().S.y); let days = 0, reason = null;
    for (; days < 260; days++) {
      const N = H._N(), S = N.S; let games = 0; try { games = (H.ev('hlDayGames')(N, H.G) || []).length; } catch (e) { games = 0; }
      if (S && num(S.y) > y0 && num(S.done) === 0 && games > 0) { reason = 'opening'; break; }
      if (S && num(S.y) > y0 && num(S.done) > 0) { reason = 'regular-season'; break; }
      H._act(); H.G.soloNextDay(); H.G.morningNotes = [];
    }
    out.off = { days, reason, y: H._N().S && H._N().S.y }; console.log('OFF', JSON.stringify(out.off));
    if (reason) {
      must(await H.run({ command: 'finishSeason', args: {} }), 'finishSeason2');
      const f2 = path.resolve(od, 's32_2y.json'); must(await H.run({ command: 'exportSave', args: { path: f2 } }), 'export2');
      out.saves.push({ ...info(H, f2), sec: Math.round((Date.now() - t0) / 1000) }); console.log('SAVE', JSON.stringify(out.saves.at(-1)));
    }
  }
  fs.writeFileSync(path.resolve(od, 's32_mksave.json'), JSON.stringify(out, null, 1)); console.log('S32_MKSAVE_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
