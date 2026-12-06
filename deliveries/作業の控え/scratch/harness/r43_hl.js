// 修正43：2010横浜・2010阪神の10人の能力・弾道・サブポジションの直し（ヘッドレス）
// node r43_hl.js <headless(new)> <headless(old)> <out.json> <work dir>
// リーグ：阪神2010・横浜2010（ユーザーの画面の「前」の値は、このリーグの値と全部一致した）
const path = require('path'), fs = require('fs');
const [dN, dO, outF, wdir] = process.argv.slice(2); fs.mkdirSync(wdir, { recursive: true });
const R = []; const T = (id, name, ok, d) => { R.push({ id, name, ok: !!ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(d).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const load = dir => require(path.resolve(dir) + '/headless-api.js').DotHeadless;
const LG = { T: 2010, YB: 2010 };
const EXP = [
  ['YB', '村田修一', { trt: ['mid', 'pwr'], pow: [66, 70], sub2B: [true, false] }],
  ['YB', 'カスティーヨ', { trt: ['mid', 'hi'] }],
  ['YB', 'ハーパー', { spd: [48, 38] }],
  ['YB', '内川聖一', { avk: [72, 82] }],
  ['T', '鳥谷敬', { men: [38, 58], calm: [35, 65], adp: [38, 58], ldr: [21, 71], rec: [55, 65] }],
  ['T', '新井貴浩', { dpA: [40, 34], dil: [33, 63], ldr: [38, 48] }],
  ['T', '平野恵一', { rec: [55, 65] }],
  ['T', 'マートン', { rec: [41, 71] }],
  ['T', '城島健司', { rec: [55, 75] }],
  ['T', '金本知憲', { rec: [44, 85], dur: [64, 81], ofa: [58, 29], thr: [50, 41], arm: [53, 3], trt: ['hi', 'pwr'] }],
];
const KEYS = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'avk', 'dpA', 'men', 'calm', 'adp', 'ldr', 'dil', 'rec', 'dur', 'ofa', 'thr', 'run', 'stl', 'clu'];
async function league(dir, seed) {
  const D = load(dir), H = new D({ seed, quiet: true }); const r = await H.run({ command: 'newSeason', args: { team: 'T', league: LG } });
  const N = H._N(), trt = H.ev('trtOf');
  const ab = p => { const o = {}; for (const k of KEYS) o[k] = p[k]; o.trt = trt(p); o.sub = JSON.stringify(p.sub || null); o.sub2B = Array.isArray(p.sub) && p.sub.some(s => s && s[0] === '2B'); return o; };
  const who = {}; for (const [t, nm] of EXP) { const p = Object.values(N.L.players).find(q => q.team === t && String(q.n).replace(/\s/g, '') === nm); who[nm] = p ? ab(p) : null; }
  const all = Object.values(N.L.players).filter(p => LG[p.team]).map(p => p.pos === 'P' ? [p.team, p.n, 'P', p.vel, p.ctl, p.sta, p.brk] : [p.team, p.n, p.con, p.pow, p.eye, p.spd, p.fld, p.arm, trt(p)]);
  const g = await H.run({ command: 'advanceGames', args: { n: 5 } });
  const sv = path.join(wdir, `r43_${path.basename(dir)}_${seed}.json`); await H.run({ command: 'exportSave', args: { path: sv } });
  const H2 = new D({ seed, quiet: true }); const ld = await H2.run({ command: 'loadSave', args: { path: sv } }); const N2 = H2._N(), trt2 = H2.ev('trtOf');
  const after = {}; for (const [t, nm] of EXP) { const p = Object.values(N2.L.players).find(q => String(q.n).replace(/\s/g, '') === nm && q.team === t); if (p) { const o = {}; for (const k of KEYS) o[k] = p[k]; o.trt = trt2(p); o.sub2B = Array.isArray(p.sub) && p.sub.some(s => s && s[0] === '2B'); after[nm] = o; } }
  return { ok: r.ok, real: { T: N.L.teams.T.real, YB: N.L.teams.YB.real }, who, all, games: g.ok, load: ld.ok, after, errs: (H.errors || []).concat(H2.errors || []).slice(0, 3) };
}
(async () => {
  const n = await league(dN, 43), o = await league(dO, 43);
  T('R43-00', '阪神2010・横浜2010の再現チームでペナントを始められる', n.ok && o.ok && n.real.T === 'T2010' && n.real.YB === 'YB2010', { new: n.real, old: o.real });
  const ROSTER = ['con', 'pow', 'eye', 'spd', 'fld', 'arm'];
  for (const [t, nm, ch] of EXP) {
    const a = n.who[nm], b = o.who[nm]; if (!a || !b) { T('R43-' + nm, nm + ' がいる', false, { a, b }); continue; }
    const bad = Object.entries(ch).filter(([k, [v0, v1]]) => !(b[k] === v0 && a[k] === v1)).map(([k, [v0, v1]]) => `${k}: 前${b[k]}(期待${v0}) 新${a[k]}(期待${v1})`);
    const otherRoster = ROSTER.filter(k => !(k in ch) && a[k] !== b[k]);
    const loadBad = Object.keys(ch).filter(k => !n.after[nm] || n.after[nm][k] !== a[k]);
    const derived = KEYS.filter(k => !ROSTER.includes(k) && !(k in ch) && a[k] !== b[k]).map(k => `${k} ${b[k]}→${a[k]}`);
    T('R43-' + nm, `2010${t === 'T' ? '阪神' : '横浜'} ${nm}：${Object.entries(ch).map(([k, [v0, v1]]) => `${k} ${v0}→${v1}`).join('・')}（前の値もユーザーの画面と同じ。名簿のほかの能力は前と同じ。セーブして読みこんでも同じ）`, bad.length === 0 && otherRoster.length === 0 && loadBad.length === 0, { bad, otherRoster, loadBad, derivedChanged: derived, new: a, old: b });
  }
  const oMap = new Map(o.all.map(r => [r[0] + r[1], r])); const diff = n.all.filter(r => JSON.stringify(r) !== JSON.stringify(oMap.get(r[0] + r[1]))).map(r => r[1].replace(/\s/g, ''));
  const expect = ['村田修一', 'カスティーヨ', 'ハーパー', '金本知憲'];
  T('R43-OTHERS', '2球団のほかの選手の、名簿から決まる能力と弾道は前の版と同じ（ちがうのは名簿・弾道を直した4人だけ）。5試合・セーブ・読みこみでエラーがない', n.all.length === o.all.length && diff.every(x => expect.includes(x)) && n.games && n.load && n.errs.length === 0, { players: n.all.length, changed: diff, games: n.games, load: n.load, errs: n.errs });
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('R43-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
