// CI4 第3段.1 の試験の道具（ヘッドレス）：S3-T4（足した値の正しさ）。
// 計画：deliveries/CI4/第3段/CI4_S3_1_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node s31_t4.js <headlessDir> <out.json> [--games 30] [--seed 21] [--team G] [--ci4 shadow] [--phys physics-v1]
//   ・newSeason のあと advanceGames（自分の球団の試合の数）。ヘッドレスの分析の記録（HL_PDB。1球ごとに最初のサイン reqT・reqZ、合意 agT・agZ、出どころ src、首振り rej）を
//     同じ実行の N.plog（plogCols・plogRow）と、試合ごとに「投手・打者・実投球の球種と区画・投球前のカウント」の並びで合わせ、1球ずつ比べる（(a)）。
//   ・1035 の詳しい記録（S.ai1035.recent の行：ag・source・reject）とも同じように合わせて比べる（(b)）。申告敬遠の球の src（(c)）。
//   ・前の版（足した値が無い）でも回る：合わせ方（並びが同じ試合が見つかるか）だけを数え、足した値は「無い」と出す。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, command, args) => H.run({ command, args: args || {} });
const R = { hd: path.basename(path.resolve(hd)), args: { games: +opt('games', 30), seed: +opt('seed', 21), team: opt('team', 'G'), ci4: opt('ci4', null), phys: opt('phys', null) }, checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const rej3 = v => v == null ? null : Math.min(3, Math.max(0, +v || 0));
const nz = v => v === undefined ? null : v;
(async () => {
  const H = new DotHeadless({ seed: R.args.seed, quiet: true });
  const ns = await run(H, 'newSeason', { team: R.args.team }); if (ns.ok === false) throw new Error('newSeason ' + JSON.stringify(ns.error));
  if (R.args.ci4) { const s = await run(H, 'setCi4Mode', { mode: R.args.ci4 }); if (s.ok === false) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); }
  if (R.args.phys) { const s = await run(H, 'setPhysicsMode', { mode: R.args.phys }); if (s.ok === false) throw new Error('setPhysicsMode ' + JSON.stringify(s.error)); }
  const adv = await run(H, 'advanceGames', { n: R.args.games }); if (adv.ok === false) throw new Error('advanceGames ' + JSON.stringify(adv.error));
  const N = H._N(), y = N.S.y, cols = H.ev('plogCols'), rowF = H.ev('plogRow'), Cc = cols(N, y);
  if (!Cc) throw new Error('plogCols null');
  const rows = []; for (let i = 0; i < Cc.np; i++) rows.push(rowF(Cc, i));
  const hasX = rows.length > 0 && Object.prototype.hasOwnProperty.call(rows[0], 'hx');
  // 試合ごとに分ける（plogCols の試合の番号）
  const byG = new Map(); for (let i = 0; i < Cc.np; i++) { const gi = Cc.A.g[Cc.P.pa[i]]; if (!byG.has(gi)) byG.set(gi, []); byG.get(gi).push(rows[i]); }
  const sigRow = r => [r.pid, r.bid, r.t, r.z, r.b, r.s].join(',');
  // (a) HL_PDB
  const pdb = H.memPdb ? [...H.memPdb.values()].filter(o => o && o.y === y && Array.isArray(o.p) && o.p.length) : [];
  const PF = pdb.length ? pdb[0].pf : null, ix = f => PF ? PF.indexOf(f) : -1;
  const I = { pa: ix('pa'), pid: ix('pid'), bid: ix('bid'), t: ix('t'), z: ix('z'), b: ix('b'), s: ix('s'), reqT: ix('reqT'), reqZ: ix('reqZ'), agT: ix('agT'), agZ: ix('agZ'), src: ix('src'), rej: ix('rej'), ibb: ix('ibb') };
  const sigP = p => [p[I.pid], p[I.bid], p[I.t], p[I.z], p[I.b], p[I.s]].join(',');
  const pdbBySig = new Map(); for (const o of pdb) { const k = o.p.map(sigP).join(';'); if (!pdbBySig.has(k)) pdbBySig.set(k, []); pdbBySig.get(k).push(o); }
  const F = ['at', 'az', 'it', 'iz', 'src', 'rej'], eq = Object.fromEntries(F.map(f => [f, 0])), bad = [];
  let gMatched = 0, gUnmatched = 0, pCmp = 0, hx1 = 0, hx0 = 0;
  for (const [gi, rs] of byG) {
    const k = rs.map(sigRow).join(';'), L = pdbBySig.get(k);
    if (!L || !L.length) { gUnmatched++; continue; }
    const o = L.shift(); gMatched++;
    rs.forEach((r, j) => {
      const p = o.p[j]; if (!hasX) return;
      if (r.hx) hx1++; else { hx0++; return; }
      pCmp++;
      const want = { at: nz(p[I.agT]), az: nz(p[I.agZ]), it: nz(p[I.reqT]), iz: nz(p[I.reqZ]), src: nz(p[I.src]), rej: rej3(p[I.rej]) };
      for (const f of F) { if (JSON.stringify(nz(r[f])) === JSON.stringify(want[f])) eq[f]++; else if (bad.length < 12) bad.push({ g: r.g, pa: r.pa, j, f, got: r[f], want: want[f] }); }
    });
  }
  const pdbPitches = pdb.reduce((s, o) => s + o.p.length, 0);
  const allEq = F.every(f => eq[f] === pCmp);
  C('S3-T4a', 'HL_PDB と plogRow（足した値）を1球ずつ：試合の並びが合う試合を見つけ、PDB にある球の 100% で at・az・it・iz・src・rej が同じ（hx 1 の球）',
    hasX ? (gUnmatched === 0 && pdbPitches > 0 && pCmp === pdbPitches && allEq) : 'UNV',
    { hasX, plogGames: byG.size, pdbGames: pdb.length, gMatched, gUnmatched, plogPitches: Cc.np, pdbPitches, compared: pCmp, hx1, hx0, eq, bad });
  // (b) 1035 の詳しい記録（S.ai1035.recent）
  const rec = (N.S.ai1035 && Array.isArray(N.S.ai1035.recent)) ? N.S.ai1035.recent : [];
  const sigT = t => [t.p, t.b, t.actual && t.actual[0], t.actual && t.actual[1], t.before && t.before[0], t.before && t.before[1]].join(',');
  let bGames = 0, bMatched = 0, bCmp = 0; const beq = { ag: 0, src: 0, rej: 0 }, bbad = [];
  for (const G of rec) {
    const tr = Array.isArray(G.rows) ? G.rows : []; if (!tr.length) continue; bGames++;
    const ks = tr.map(sigT).join(';');
    let hit = null; for (const [gi, rs] of byG) { if (rs.length < tr.length) continue; if (rs.slice(0, tr.length).map(sigRow).join(';') === ks) { hit = rs; break; } }
    if (!hit) continue; bMatched++; if (!hasX) continue;
    tr.forEach((t, j) => { const r = hit[j]; if (!r.hx) return; bCmp++;
      if (JSON.stringify([nz(r.at), nz(r.az)]) === JSON.stringify(t.ag ? [t.ag[0], t.ag[1]] : [null, null])) beq.ag++; else if (bbad.length < 8) bbad.push({ key: G.key, j, f: 'ag', got: [r.at, r.az], want: t.ag });
      if (nz(r.src) === nz(t.source)) beq.src++; else if (bbad.length < 8) bbad.push({ key: G.key, j, f: 'src', got: r.src, want: t.source });
      if (nz(r.rej) === rej3(t.reject)) beq.rej++; else if (bbad.length < 8) bbad.push({ key: G.key, j, f: 'rej', got: r.rej, want: t.reject }); });
  }
  C('S3-T4b', '1035 の詳しい記録（S.ai1035.recent の行）と1球ずつ：ag・source・reject が 100% 同じ（hx 1 の球）',
    hasX ? (bGames > 0 && bMatched === bGames && bCmp > 0 && beq.ag === bCmp && beq.src === bCmp && beq.rej === bCmp) : 'UNV', { hasX, recentGames: bGames, matched: bMatched, compared: bCmp, eq: beq, bad: bbad });
  // (c) 申告敬遠
  const ibb = rows.filter(r => r.ibb === 1), ibbM = ibb.filter(r => r.src === 'M').length, ibbX = ibb.filter(r => r.hx).length;
  C('S3-T4c', '申告敬遠の球（ibb 1）が src＝M（hx 1 の球）。申告敬遠が1球も無ければ不成立', hasX ? (ibbX > 0 ? ibbM === ibbX : 'UNV') : 'UNV', { hasX, ibb: ibb.length, ibbWithX: ibbX, ibbSrcM: ibbM });
  R.data = { y, np: Cc.np, srcCount: hasX ? rows.reduce((m, r) => { const k = r.hx ? String(r.src) : '(hx0)'; m[k] = (m[k] || 0) + 1; return m; }, {}) : null, engineErrors: (H.errors || []).length };
  put(); console.log('S31T4_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
