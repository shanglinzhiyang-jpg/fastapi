// 修正42：再現チームの10人の能力の直し（ヘッドレス）
// node r42_hl.js <headless(new)> <headless(old)> <out.json> <work dir>
const path = require('path'), fs = require('fs');
const [dN, dO, outF, wdir] = process.argv.slice(2); fs.mkdirSync(wdir, { recursive: true });
const R = []; const T = (id, name, ok, d) => { R.push({ id, name, ok: !!ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(d).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const load = dir => require(path.resolve(dir) + '/headless-api.js').DotHeadless;
const LG = { G: 1993, H: 2020, F: 2021, L: 2024, C: 2010, S: 2017 };
// 期待：[球団, 名前, {項目: [前, 新]}]
const EXP = [
  ['G', '緒方耕一', { spd: [91, 71] }],
  ['H', '今宮健太', { pow: [62, 52] }],
  ['F', '王柏融', { pow: [67, 55] }],
  ['L', '源田壮亮', { con: [71, 66] }],
  ['L', '佐藤龍世', { pow: [64, 54], con: [60, 50] }],
  ['L', '野村大樹', { pow: [66, 56] }],
  ['L', '西川愛也', { con: [58, 51] }],
  ['C', '木村昇吾', { rec: [68, 48], run: [83, 63], stl: [78, 65] }],
  ['C', '岩本貴裕', { pow: [68, 58], trt: ['mid', 'pwr'] }],
  ['S', '荒木貴裕', { pow: [60, 53] }],
];
const KEYS = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'rec', 'run', 'stl', 'trt'];
async function league(dir, seed) {
  const D = load(dir), H = new D({ seed, quiet: true }); const r = await H.run({ command: 'newSeason', args: { team: 'G', league: LG } });
  const N = H._N(), trt = H.ev('trtOf');
  const real = Object.fromEntries(Object.keys(LG).map(t => [t, N.L.teams[t] && N.L.teams[t].real]));
  const ab = p => { const o = {}; for (const k of KEYS) o[k] = k === 'trt' ? trt(p) : p[k]; o.trtFix = p.trtFix || null; return o; };
  const who = {}; for (const [t, nm] of EXP) { const p = Object.values(N.L.players).find(q => q.team === t && String(q.n).replace(/\s/g, '') === nm); who[nm] = p ? ab(p) : null; }
  // 名簿から決まる能力（野手の6能力・投手の球速/制球/スタミナ/変化球）と弾道
  const all = Object.values(N.L.players).filter(p => LG[p.team]).map(p => p.pos === 'P' ? [p.team, p.n, 'P', p.vel, p.ctl, p.sta, p.brk] : [p.team, p.n, p.con, p.pow, p.eye, p.spd, p.fld, p.arm, trt(p)]);
  const g = await H.run({ command: 'advanceGames', args: { n: 5 } });
  const sv = path.join(wdir, `r42_${path.basename(dir)}_${seed}.json`); await H.run({ command: 'exportSave', args: { path: sv } });
  const H2 = new D({ seed, quiet: true }); const ld = await H2.run({ command: 'loadSave', args: { path: sv } }); const N2 = H2._N(), trt2 = H2.ev('trtOf');
  const after = {}; for (const [t, nm] of EXP) { const p = Object.values(N2.L.players).find(q => String(q.n).replace(/\s/g, '') === nm && q.team === t); after[nm] = p ? Object.fromEntries(KEYS.map(k => [k, k === 'trt' ? trt2(p) : p[k]])) : null; }
  return { ok: r.ok, real, who, all, games: g.ok, load: ld.ok, after, errs: (H.errors || []).concat(H2.errors || []).slice(0, 3) };
}
(async () => {
  const n = await league(dN, 42), o = await league(dO, 42);
  T('R42-00', '6球団の再現チーム（1993巨人・2020ソフトバンク・2021日本ハム・2024西武・2010広島・2017ヤクルト）でペナントを始められる', n.ok && o.ok && JSON.stringify(n.real) === JSON.stringify(o.real), { new: n.real, old: o.real });
  for (const [t, nm, ch] of EXP) {
    const a = n.who[nm], b = o.who[nm]; if (!a || !b) { T('R42-' + nm, nm + ' がいる', false, { a, b }); continue; }
    // 回復・走塁・盗塁・弾道の前の値は、名前と選手の番号（リーグの組み方で変わる）から作るので、ユーザーの画面の値（依頼の「前」の値）と同じとは限らない。新しい値だけを確かめ、前の値は記録する
    const LOOSE = ['rec', 'run', 'stl', 'trt'];
    const okCh = Object.entries(ch).every(([k, [v0, v1]]) => a[k] === v1 && (LOOSE.includes(k) || b[k] === v0));
    const others = ['con', 'pow', 'eye', 'spd', 'fld', 'arm'].filter(k => !(k in ch)); const okOther = others.every(k => a[k] === b[k]);
    const derived = ['rec', 'run', 'stl', 'trt'].filter(k => !(k in ch) && a[k] !== b[k]).map(k => `${k} ${b[k]}→${a[k]}`); // 名簿の能力から計算する能力（隠さない）
    const okLoad = Object.keys(ch).every(k => n.after[nm] && n.after[nm][k] === a[k]);
    T('R42-' + nm, `${LG[t]}${t} ${nm}：${Object.entries(ch).map(([k, [v0, v1]]) => `${k} ${v0}→${v1}`).join('・')}（ほかの能力は前と同じ・セーブして読みこんでも同じ）`, okCh && okOther && okLoad, { new: a, old: b, afterLoad: n.after[nm], changedOthers: others.filter(k => a[k] !== b[k]), derivedChanged: derived });
  }
  const oMap = new Map(o.all.map(r => [r[0] + r[1], r])); const diff = n.all.filter(r => JSON.stringify(r) !== JSON.stringify(oMap.get(r[0] + r[1]))).map(r => r[1].replace(/\s/g, ''));
  const expect = EXP.map(e => e[1]).filter(nm => nm !== '木村昇吾').concat((process.env.R42_LATER || '').split(',').filter(Boolean)); // 木村は名簿の6能力は同じ（回復・走塁・盗塁だけ）。R42_LATER：あとの修正で直した選手（修正44の大久保博元など）
  const trtOnly = diff.filter(x => !expect.includes(x));
  T('R42-OTHERS', '6球団のほかの選手の、名簿から決まる能力と弾道は前の版と同じ（ちがうのは直した選手だけ。弾道は能力から計算するので、能力を直した選手の弾道は変わることがある）。5試合・セーブ・読みこみでエラーがない', n.all.length === o.all.length && trtOnly.length === 0 && n.games && n.load && n.errs.length === 0, { players: n.all.length, changed: diff, unexpected: trtOnly, games: n.games, load: n.load, errs: n.errs });
  // 弾道が自動で変わった選手（隠さない）
  const trtChanged = EXP.map(e => e[1]).filter(nm => n.who[nm] && o.who[nm] && n.who[nm].trt !== o.who[nm].trt).map(nm => [nm, o.who[nm].trt, n.who[nm].trt]);
  T('R42-TRT', '弾道の変化の記録（岩本＝パワーヒッターに決めた。ほかは能力から計算した結果）', trtChanged.some(x => x[0] === '岩本貴裕' && x[2] === 'pwr'), { trtChanged });
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('R42-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
