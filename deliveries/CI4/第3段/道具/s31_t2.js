// CI4 第3段.1 の試験の道具（ヘッドレス）：S3-T2（非干渉）・S3-T7（大きさ）・S3-T8（時間）の値を1つの実行で取る。
// 計画：deliveries/CI4/第3段/CI4_S3_1_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node --expose-gc s31_t2.js <headlessDir> <out.json> [--years 2004,2011] [--save <dir>]
//   ・same_hl と同じ始め方（2004 巨人 種21・2011 日本ハム 種22）で1シーズン（legacy）。
//   ・足した欄（N.plog.y[年] の xv・xt、N.plog.y[年].g[i] の x・xo・xb・xs）を除いたセーブの hash、すべての試合の G.s・年の表（id・tp・rk）の hash、
//     状態・乱数・時計・1035 の記録の hash、足した欄の数え（x の長さ＝4×(n−xo) かどうか）、N.plog とセーブの大きさ（JSON・gzip）、時間。
//   ・前の版（足した欄が無い）でも同じに回る（足した欄が無いときは 0 と数える）。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const run = (H, command, args) => H.run({ command, args: args || {} });
const YRS = { 2004: ['2004年 巨人 1シーズン', { team: 'G' }, 21], 2011: ['2011年 日本ハム 1シーズン', { team: 'F', leagueYear: 2011 }, 22] };
const years = (opt('years') || '2004,2011').split(','), saveDir = opt('save');
const R = { hd: path.basename(path.resolve(hd)), cond: { engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), years, node: process.version }, runs: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const stH = H => { const N = H._N(), S = N.S || {}; return hh([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()]); };
// 足した欄を除く JSON（年の物と試合の物を集めておき、その物のキーだけを外す）
const ADD_Y = new Set(['xv', 'xt']), ADD_G = new Set(['x', 'xo', 'xb', 'xs']);
function stripJSON(root, N) {
  const ys = new Set(), gs = new Set(), L = N && N.plog;
  if (L && L.y && typeof L.y === 'object') for (const k of Object.keys(L.y)) { const Y = L.y[k]; if (Y && typeof Y === 'object') { ys.add(Y); if (Array.isArray(Y.g)) for (const G of Y.g) if (G && typeof G === 'object') gs.add(G); } }
  return JSON.stringify(root, function (k, v) { if (ys.has(this) && ADD_Y.has(k)) return undefined; if (gs.has(this) && ADD_G.has(k)) return undefined; if (this === N && k === 'ci4Mode') return undefined; return v; });
}
function plogStats(N) {
  const L = N && N.plog, out = { years: {}, gsHash: null, tables: null };
  const gsAll = [], tabs = [];
  if (L && L.y) for (const k of Object.keys(L.y).sort()) {
    const Y = L.y[k]; if (!Y || !Array.isArray(Y.g)) continue;
    let games = 0, withX = 0, xb = 0, xLen = 0, bad = 0, xo0 = 0, pitches = 0, xPitches = 0;
    for (const G of Y.g) {
      games++; pitches += G.n || 0; gsAll.push([k, G.g, G.d, G.h, G.a, G.p, G.n, G.s]);
      if (G.xb) { xb++; continue; }
      if (typeof G.x === 'string') { withX++; xLen += G.x.length; const xo = G.xo || 0; if (xo > 0) xo0++; xPitches += G.x.length / 4; if (G.x.length !== 4 * ((G.n || 0) - xo) || (G.xs != null && G.xs !== (G.s || '').length)) bad++; }
    }
    tabs.push([k, Y.id, Y.tp, Y.rk, Y.n, Y.on, Y.full || null, Y.redo || null, Y.nocur || null]);
    out.years[k] = { games, pitches, n: Y.n, withX, xb, xLen, xPitches, lenBad: bad, startedMid: xo0, xv: Y.xv === undefined ? null : Y.xv, xt: Array.isArray(Y.xt) ? Y.xt.slice() : null };
  }
  out.gsHash = hh(gsAll); out.tables = hh(tabs); out.games = gsAll.length;
  return out;
}
(async () => {
  for (const y of years) {
    const [lbl, cfg, seed] = YRS[y];
    let H = new DotHeadless({ seed, quiet: true }); const ns = await run(H, 'newSeason', cfg); if (ns.ok === false) throw new Error('newSeason ' + JSON.stringify(ns.error));
    if (global.gc) global.gc();
    const t0 = process.hrtime.bigint(); const fin = await run(H, 'finishSeason'); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const st = H.G.state, N = st.npb, S = N.S || {};
    const saveFull = JSON.stringify(st), saveX = stripJSON(st, N), plogFull = JSON.stringify(N.plog || null), plogX = stripJSON(N.plog || null, N);
    const row = { y, lbl, ok: fin.ok !== false, err: fin.ok === false ? fin.error : null, ms: Math.round(ms), done: S.done, state: stH(H), rng: H._rngState(), clock: H.w.__detGet ? H.w.__detGet() : null,
      ai1035: hh(S.ai1035), saveX: hh(saveX), plogX: hh(plogX), saveFull: hh(saveFull), plog: plogStats(N),
      size: { save: Buffer.byteLength(saveFull), saveGz: zlib.gzipSync(saveFull).length, plog: Buffer.byteLength(plogFull), plogGz: zlib.gzipSync(plogFull).length, plogX: Buffer.byteLength(plogX) },
      engineErrors: (H.errors || []).length };
    if (saveDir) { fs.mkdirSync(saveDir, { recursive: true }); const f = path.join(saveDir, `s31_${R.hd}_${y}.json`); const ex = await run(H, 'exportSave', { path: f }); row.saveFile = ex.ok === false ? 'ERR ' + JSON.stringify(ex.error) : f; }
    R.runs.push(row); put();
    console.log(`RUN ${y} ${row.ms}ms state ${row.state} saveX ${row.saveX} gs ${row.plog.gsHash} plog ${row.size.plog}B withX ${Object.values(row.plog.years).map(v => v.withX + '/' + v.games + ' bad' + v.lenBad).join(',')}`);
    H = null; if (global.gc) global.gc();
  }
  console.log('S31T2_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
