// CI4 第3段.1 の試験の道具（ヘッドレス）：S3-T9(b)（年をこえたとき、前の前の年が G.x ごと消える）と、S3-T7 の「今年と前の年を持つとき」の大きさ。
// 計画：deliveries/CI4/第3段/CI4_S3_1_PLAN.md §2・§6.6（この道具は組み立てのあと・試験の前に作った）。書いた時刻はファイルの保存の時刻を見ること。
// node --expose-gc s31_t9b.js <headlessDir> <out.json>
//   2004 巨人 種21：newSeason → finishSeason（2004 の公式戦を最後まで）→ 次の年へ（pq_hl.js と同じ：finishPostseason のあと、年が変わるまで soloNextDay）
//   → finishSeason（2005）→ ここで「今年と前の年」（2004・2005）を持つときの N.plog の大きさ（全部・足した欄を除いた物）を取る
//   → 次の年へ（2006）→ advanceGames 3。
//   各時点で N.plog.y の年ごとに、試合の数・x を持つ試合の数・長さの誤り（x の長さ≠4×(n−xo)、または xs≠G.s の長さ）・xb の数を取る。
//   判定（S3-T9(b)）：2006 年に入って3試合進めたとき、(1) 2004 の年が N.plog.y に無い（その年の G.x もいっしょに無い）、(2) 2005 の年は残り、x の長さの誤り 0、
//   (3) 2006 の試合に x があり、長さの誤り 0、(4) エンジンの誤り 0。参考（判定に使わない）：2005 年に入ったときに 2004 が残っていること。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const [hd, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const R = { hd: path.basename(path.resolve(hd)), steps: [], checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const ADD_Y = new Set(['xv', 'xt']), ADD_G = new Set(['x', 'xo', 'xb', 'xs']);
function stripJSON(root, N) {
  const ys = new Set(), gs = new Set(), L = N && N.plog;
  if (L && L.y && typeof L.y === 'object') for (const k of Object.keys(L.y)) { const Y = L.y[k]; if (Y && typeof Y === 'object') { ys.add(Y); if (Array.isArray(Y.g)) for (const G of Y.g) if (G && typeof G === 'object') gs.add(G); } }
  return JSON.stringify(root, function (k, v) { if (ys.has(this) && ADD_Y.has(k)) return undefined; if (gs.has(this) && ADD_G.has(k)) return undefined; return v; });
}
function years(N) {
  const L = N && N.plog, o = {};
  if (L && L.y) for (const k of Object.keys(L.y).sort()) {
    const Y = L.y[k]; if (!Y || !Array.isArray(Y.g)) { o[k] = { bad: 'not-year' }; continue; }
    let games = 0, withX = 0, xb = 0, lenBad = 0, xChars = 0;
    for (const G of Y.g) { games++; if (G.xb) { xb++; continue; } if (typeof G.x === 'string') { withX++; xChars += G.x.length; if (G.x.length !== 4 * ((G.n || 0) - (G.xo || 0)) || (G.xs != null && G.xs !== (G.s || '').length)) lenBad++; } }
    o[k] = { games, withX, xb, lenBad, xChars, n: Y.n, xv: Y.xv === undefined ? null : Y.xv, xtLen: Array.isArray(Y.xt) ? Y.xt.length : null, hash: hh(Y) };
  }
  return o;
}
const step = (H, name, extra) => { const N = H._N(), S = N.S || {}; const s = Object.assign({ name, y: S.y, done: S.done, years: years(N), engineErrors: (H.errors || []).length }, extra || {}); R.steps.push(s); put(); console.log('STEP', name, 'y', s.y, JSON.stringify(Object.fromEntries(Object.entries(s.years).map(([k, v]) => [k, [v.games, v.withX, v.lenBad]])))); return s; };
const chk = (id, d, ok, v) => { R.checks.push({ id, d, st: ok === true ? 'PASS' : ok === false ? 'FAIL' : ok, v }); put(); console.log(ok === true ? 'PASS' : ok === false ? 'FAIL' : ok, id, d, JSON.stringify(v).slice(0, 600)); };
async function nextYear(H) { const y = H._N().S.y; await H.run({ command: 'finishPostseason' }); let d = 0; for (; d < 400 && H._N().S && H._N().S.y === y; d++) { H._act(); H.G.soloNextDay(); H.G.morningNotes = []; } return d; }
(async () => {
  const H = new DotHeadless({ seed: 21, quiet: true });
  const ns = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (ns.ok === false) throw new Error('newSeason ' + JSON.stringify(ns.error));
  let r = await H.run({ command: 'finishSeason' }); if (r.ok === false) throw new Error('finishSeason ' + JSON.stringify(r.error));
  const s1 = step(H, 'end2004');
  let d = await nextYear(H); const s2 = step(H, 'enter2005', { days: d });
  r = await H.run({ command: 'finishSeason' }); if (r.ok === false) throw new Error('finishSeason2 ' + JSON.stringify(r.error));
  const N = H._N(), full = JSON.stringify(N.plog || null), strip = stripJSON(N.plog || null, N);
  const s3 = step(H, 'end2005', { size: { plog: Buffer.byteLength(full), plogX: Buffer.byteLength(strip), added: Buffer.byteLength(full) - Buffer.byteLength(strip), plogGz: zlib.gzipSync(full).length, plogXGz: zlib.gzipSync(strip).length } });
  d = await nextYear(H); const s4 = step(H, 'enter2006', { days: d });
  r = await H.run({ command: 'advanceGames', args: { n: 3 } }); if (r.ok === false) throw new Error('advanceGames ' + JSON.stringify(r.error));
  const s5 = step(H, 'games2006');
  const Y = s5.years;
  chk('S3-T9b-1', '2006 年に入って3試合進めたとき、2004 の年が N.plog.y に無い（G.x ごと消える）', !('2004' in Y) && s1.years['2004'] && s1.years['2004'].withX > 0, { yearsNow: Object.keys(Y), had2004: s1.years['2004'] && [s1.years['2004'].games, s1.years['2004'].withX] });
  chk('S3-T9b-2', '2005 の年は残り、x の長さの誤り 0', !!Y['2005'] && Y['2005'].withX > 0 && Y['2005'].lenBad === 0, Y['2005'] || null);
  chk('S3-T9b-3', '2006 の試合に x があり、長さの誤り 0', !!Y['2006'] && Y['2006'].withX > 0 && Y['2006'].lenBad === 0, Y['2006'] || null);
  chk('S3-T9b-4', 'エンジンの誤り 0', s5.engineErrors === 0, { engineErrors: s5.engineErrors, errs: (H.errors || []).slice(0, 3) });
  chk('S3-T9b-参考', '参考（判定に使わない）：2005 年に入ったとき 2004 が残り、2005 の終わりの 2005 の年の物の hash が 2006 に入ったあとも同じ', 'INFO', { kept2004InEnter2005: '2004' in s2.years, y2005hashEnd: s3.years['2005'] && s3.years['2005'].hash, y2005hashAfter: s4.years['2005'] && s4.years['2005'].hash });
  chk('S3-T7-2年', '今年と前の年（2004・2005）を持つときの N.plog の増えた分（全部 − 足した欄を除いた物）', 'INFO', s3.size);
  console.log('S31T9B_DONE'); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
