// BASEBALL PHYSICS 1.0 — P6（校正）の道具
// ・variant(base, over)：ヘッドレスの写しを作り、engine.js の係数（Object.freeze の表の中の「名前: 数」）だけを書きかえる（試験のためだけ。ゲームは変えない）
// ・run(o)：1つの条件（年代・球団・種・モード・日数）で進めて、成績と物理の集計（打球の分布・旧判定と物理の結果の組）を返す
const path = require('path'), fs = require('fs'), os = require('os'), crypto = require('crypto');
const num = v => (Number.isFinite(+v) ? +v : 0);

// over：{ 'BP3_K': { reactIF: 0.35 }, 'BP2_GEN': { vBase: 155 } }
function variant(base, over, root) {
  base = path.resolve(base);
  const key = crypto.createHash('sha1').update(JSON.stringify(over || {})).digest('hex').slice(0, 10) + '_' + path.basename(base); // P6.1：元のヘッドレスの名前も鍵に入れる（別の版の同じ係数の写しを使わない）
  const fin = path.join(root || path.join(os.tmpdir(), 'bp7v'), key);
  if (fs.existsSync(path.join(fin, '.ok'))) return fin;
  // 同じ係数の写しを2つの試験が同時に作ると、片方が書きかけの engine.js を読む。別の名前の場所に作ってから名前を変える（先にできていればそれを使う）
  const dir = fin + '.tmp' + process.pid + '_' + Date.now();
  fs.mkdirSync(dir, { recursive: true });
  // Node は symlink の先の場所で require を解くので、写しは実ファイルにする（engine.js は下で書く）
  for (const f of fs.readdirSync(base)) { if (f === 'engine.js' || f === '.ok') continue; fs.cpSync(path.join(base, f), path.join(dir, f), { recursive: true }); }
  let src = fs.readFileSync(path.join(base, 'engine.js'), 'utf8');
  for (const [tbl, kv] of Object.entries(over || {})) {
    const head = `const ${tbl} = Object.freeze({`; const i = src.indexOf(head); if (i < 0) throw new Error('表がない：' + tbl);
    // 表の終わり（対応する括弧）
    let d = 0, j = i + head.length - 1, end = -1; for (let k = j; k < src.length; k++) { const c = src[k]; if (c === '{') d++; else if (c === '}') { d--; if (!d) { end = k; break; } } }
    let body = src.slice(i, end);
    for (const [k, v] of Object.entries(kv)) {
      // BP_PARAM の形（cd: { v: 0.35, ... }）と、ふつうの形（reactIF: 0.40）
      const reV = new RegExp(`([,{\\s])${k}: \\{ v: (-?[0-9.]+(?:e-?[0-9]+)?)`), re = new RegExp(`([,{\\s])${k}: (-?[0-9.]+(?:e-?[0-9]+)?)`);
      if (reV.test(body)) body = body.replace(reV, (m, a) => `${a}${k}: { v: ${v}`);
      else if (re.test(body)) body = body.replace(re, (m, a) => `${a}${k}: ${v}`);
      else throw new Error(`係数がない：${tbl}.${k}`);
    }
    src = src.slice(0, i) + body + src.slice(end);
  }
  fs.writeFileSync(path.join(dir, 'engine.js'), src);
  fs.writeFileSync(path.join(dir, 'over.json'), JSON.stringify(over || {}, null, 1));
  fs.writeFileSync(path.join(dir, '.ok'), '1');
  try { fs.renameSync(dir, fin); } catch (e) { if (!fs.existsSync(path.join(fin, '.ok'))) throw e; fs.rmSync(dir, { recursive: true, force: true }); }
  return fin;
}

function stats(H) {
  H._act(); const N = H._N(), S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), FDI = H.ev('FDI');
  const t = {}; for (const k of Object.keys(B)) t[k] = 0; for (const a of Object.values(S.bs || {})) for (const k of Object.keys(B)) t[k] += num(a[B[k]]);
  const p = {}; for (const k of Object.keys(Pp)) p[k] = 0; for (const a of Object.values(S.ps || {})) for (const k of Object.keys(Pp)) p[k] += num(a[Pp[k]]);
  let rs = 0; for (const v of Object.values(S.st || {})) rs += num(v[3]);
  let po = 0, as = 0, e = 0, dp = 0; const byPos = {};
  for (const [id, a] of Object.entries(S.fs || {})) { po += num(a[FDI.PO]); as += num(a[FDI.A]); e += num(a[FDI.E]); if (FDI.DP != null) dp += num(a[FDI.DP]);
    const at = String(id).indexOf('@'), ps = at >= 0 ? String(id).slice(at + 1) : '?', B2 = byPos[ps] || (byPos[ps] = { PO: 0, A: 0, E: 0, DP: 0 }); B2.PO += num(a[FDI.PO]); B2.A += num(a[FDI.A]); B2.E += num(a[FDI.E]); if (FDI.DP != null) B2.DP += num(a[FDI.DP]); } // 守備位置：S.fs の鍵は「選手@守った位置」（守った位置ごとの記録）
  // チームごと（分位点のため）：試合・得点・失点は順位表、打撃は選手の所属で集める（シーズン途中の移籍は終わりの所属）
  const byTeam = {}; try { for (const [tid, v] of Object.entries(S.st || {})) byTeam[tid] = { G: num(v[0]) + num(v[1]) + num(v[2]), W: num(v[0]), L: num(v[1]), R: num(v[3]), RA: num(v[4]), PA: 0, AB: 0, H: 0, D: 0, T: 0, HR: 0, BB: 0, SF: 0, K: 0, E: 0 };
    for (const [id, a] of Object.entries(S.bs || {})) { const pl = N.L && N.L.players && N.L.players[id], X = pl && byTeam[pl.team]; if (!X) continue; for (const k of ['PA', 'AB', 'H', 'D', 'T', 'HR', 'BB', 'SF']) X[k] += num(a[B[k]]); X.K += num(a[B[B.K != null ? 'K' : 'SO']]); }
    for (const [id, a] of Object.entries(S.fs || {})) { const pid = String(id).split('@')[0], pl = N.L && N.L.players && N.L.players[pid], X = pl && byTeam[pl.team]; if (X) X.E += num(a[FDI.E]); } } catch (e) { byTeam.err = String(e && e.message || e); }
  const d2 = num(t.D), d3 = num(t.T), hr = num(t.HR), h = num(t.H), ab = Math.max(1, num(t.AB)), pa = Math.max(1, num(t.PA)), bb = num(t.BB), hbp = num(t.HBP), sf = num(t.SF), k = num(t.K != null ? t.K : t.SO);
  let gs = 0; for (const v of Object.values(S.st || {})) gs += num(v[0]) + num(v[1]) + num(v[2]);
  const r4 = x => +x.toFixed(4), g = Math.max(1, gs / 2); // g：試合の数（両チームで1試合）
  const bip = Math.max(1, num(t.AB) - k - hr + sf);
  return { done: num(S.done), PA: pa, AB: num(t.AB), H: h, '1B': h - d2 - d3 - hr, '2B': d2, '3B': d3, HR: hr, BB: bb, HBP: hbp, K: k, SF: sf, SH: num(t.SH), R: num(t.R), SB: num(t.SB), CS: num(t.CS), GDP: num(t.GDP != null ? t.GDP : t.DP), E: e, DPf: dp, PO: po, A: as,
    AVG: r4(h / ab), OBP: r4((h + bb + hbp) / Math.max(1, num(t.AB) + bb + hbp + sf)), SLG: r4((h + d2 + 2 * d3 + 3 * hr) / ab), BABIP: r4((h - hr) / bip),
    HRPA: r4(hr / pa), KPA: r4(k / pa), BBPA: r4(bb / pa), D2PA: r4(d2 / pa), D3PA: r4(d3 / pa), EperG: r4(e / g), RperG: r4(rs / g), GDPperG: r4(num(t.GDP != null ? t.GDP : t.DP) / g), SFperG: r4(sf / g), games: g,
    GB: num(t.GB), FB: num(t.FB), LD: num(t.LD), IFH: num(t.IFH), XBT: num(t.XBT), XBO: num(t.XBO), GBr: r4(num(t.GB) / Math.max(1, num(t.GB) + num(t.FB) + num(t.LD))), LDr: r4(num(t.LD) / Math.max(1, num(t.GB) + num(t.FB) + num(t.LD))), byPos, byTeam, ERA: (() => { const ip = num(p.OUT != null ? p.OUT : p.IPo) / 3; return ip ? r4(num(p.ER) * 9 / ip) : null; })(), pR: num(p.R), pER: num(p.ER), pH: num(p.H), pHR: num(p.HR) };
}

// o：{ hdir, team, leagueYear, seed, mode:'legacy'|'shadow'|'physics-v1', days, extras, finish }
async function run(o) {
  const { DotHeadless } = require(path.resolve(o.hdir) + '/headless-api.js');
  const H = new DotHeadless({ seed: o.seed, quiet: true });
  const args = { team: o.team || 'G' }; if (o.leagueYear) args.leagueYear = o.leagueYear; if (o.luckyZone != null) args.luckyZone = o.luckyZone;
  let r = await H.run({ command: 'newSeason', args }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 300));
  // P6.1（CE-010c・CE-013〜016）：開幕のときの能力（パワー・ミート・投手の球威）を読むだけ（ゲームの状態は変えない）
  let ab0 = null; try { H._act(); const N0 = H._N(), so = H.ev('stuffOf'); ab0 = {}; for (const [id, p] of Object.entries(N0.L.players || {})) { let s = null; try { s = so(p); } catch (e) { } ab0[id] = [num(p.pow), num(p.con), s == null ? null : +(+s).toFixed(2)]; } } catch (e) { ab0 = { err: String(e && e.message || e) }; }
  // ball（BP-135 の試験）：12球団のホームゲームの使用球を同じものにする（ゲームの設定「球団ごとの使用球」と同じ値。'era'・'super'・'rabbit'・'std'・'uni'）
  if (o.ball) { H._act(); const N0 = H._N(), C = H.ev('ballCfg')(N0); for (const t of Object.keys(N0.L.teams || {})) C[t] = o.ball; const chk = Object.keys(N0.L.teams || {}).map(t => H.ev('ballKey')(N0, t)); if (chk.some(k => k !== o.ball)) throw new Error('使用球の設定ができない：' + chk.join(',')); }
  if (o.mode && o.mode !== 'legacy') { r = await H.run({ command: 'setPhysicsMode', args: o.extras ? { mode: o.mode, extras: o.extras } : { mode: o.mode } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r).slice(0, 300)); }
  const t0 = process.hrtime.bigint();
  r = o.days ? await H.run({ command: 'advanceGames', args: { n: o.days } }) : await H.run({ command: 'finishSeason' });
  const sec = Number(process.hrtime.bigint() - t0) / 1e9;
  if (!r.ok) throw new Error('advance ' + JSON.stringify(r).slice(0, 300));
  const st = stats(H);
  // 選手ごと（打者 50 打席以上：[打席,打数,安打,二塁打,三塁打,本塁打,四球,三振,犠飛,死球,開幕のパワー,開幕のミート]・投手 50 人以上の打者：[打者,本塁打,安打,開幕の球威]）
  let players = null; try { H._act(); const S = H._N().S, B = H.ev('B'), Pp = H.ev('Pp'); players = { bat: {}, pit: {} };
    for (const [id, a] of Object.entries(S.bs || {})) { const pa = num(a[B.PA]); if (pa < 50) continue; const z = ab0 && ab0[id]; players.bat[id] = [pa, num(a[B.AB]), num(a[B.H]), num(a[B.D]), num(a[B.T]), num(a[B.HR]), num(a[B.BB]), num(a[B.K]), num(a[B.SF]), num(a[B.HBP]), z ? z[0] : null, z ? z[1] : null]; }
    for (const [id, a] of Object.entries(S.ps || {})) { const bf = num(a[Pp.BF]); if (bf < 50) continue; const z = ab0 && ab0[id]; players.pit[id] = [bf, num(a[Pp.HR]), num(a[Pp.H]), z ? z[2] : null]; } } catch (e) { players = { err: String(e && e.message || e) }; }
  st.players = players;
  let ph = null;
  if (o.mode && o.mode !== 'legacy') { const s = await H.run({ command: 'getPhysicsSummary' }); ph = s.ok !== false ? s : null; if (ph && ph.result) ph = ph.result; }
  let balls = null;
  if (o.mode && o.mode !== 'legacy') { try { H._act(); balls = ballMatrix(H.ev('BP2_S.log')); } catch (e) { balls = { err: String(e && e.message || e) }; } }
  // P6.1 CE-009（シーズンの打球の記録の部分）：記録した打球（同じ打ち出し・同じ球場）の飛びを、旧方式の本塁打の倍率 ×1.2・÷1.2 にあたる分だけ動かして軌道を計算しなおす（読むだけ。ゲームの状態・乱数は変えない）
  let ce9 = null;
  if (o.mode === 'physics-v1' && o.ce9 !== false) { try { H._act(); const N = H._N(), BP = H.ev('BP'), BP3 = H.ev('BP3'), BPM = H.ev('BPM'), park = H.ev('bp2Park'), cpl = BPM.K.carryPerLn, d = cpl * Math.log(1.2), log = H.ev('BP2_S.log') || [], geos = {}, F = {};
    for (const p of ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']) F[p] = { id: 'F' + p, ab: {}, apt: 1 };
    let n = 0, h0 = 0, hm = 0, hp = 0, rec = 0;
    for (const x of log) { if (!x || x.kind !== 'R' || !x.gen || !x.map || !x.map.ok || !x.phys) continue;
      if (!(x.home in geos)) { try { geos[x.home] = park(N, x.home, N.S).geo; } catch (e) { geos[x.home] = null; } }
      const g0 = geos[x.home] || BP.PARK_STD, G = x.gen;
      const hr = c => { const geo = c ? BPM.geo(g0, { carry: c }, G.ph) : g0; const I = { launch: { v: G.vKmh / 3.6, th: G.th, ph: G.ph, back: G.back, side: G.side }, geo, fielders: F, batter: { id: 'B', ab: { spd: 50 } }, side: x.side, runners: [null, null, null], outs: 0, shift: '', hitRun: false, pull: 50, key: x.key.concat(['ce9']) }; return BP3.physCode(BP3.resolve(I)) === 'HR' ? 1 : 0; };
      n++; if (x.phys.over) rec++; h0 += hr(x.map.carry); hm += hr(x.map.carry - d); hp += hr(x.map.carry + d); }
    ce9 = { n, hrRec: rec, hr0: h0, hrM: hm, hrP: hp, eta: hm && hp ? +(Math.log(hp / hm) / (2 * Math.log(1.2))).toFixed(3) : null, cpl, note: '打ち出しの速さは記録の 0.1 km/h の丸め' }; } catch (e) { ce9 = { err: String(e && e.message || e) }; } }
  return { balls, ce9, cfg: { team: args.team, leagueYear: o.leagueYear || null, seed: o.seed, mode: o.mode || 'legacy', days: o.days || 'season', ball: o.ball || null }, sec: +sec.toFixed(1), stats: st, phys: ph ? slim(ph) : null };
}
// 打球ごとの記録（最大 20000）から：物理の打球の型 × 物理の結果・旧判定の結果、角度と速さの区分ごとの安打の割合、処理した野手
function ballMatrix(log) {
  const g = c => !c ? '?' : /^1B/.test(c) ? (/内/.test(c) ? '1Bi' : '1B') : c;
  const inc = (o, k, d = 1) => { o[k] = (o[k] || 0) + d; };
  const byType = {}, byTh = {}, byV = {}, prim = {}, legType = {}, dist = {}, byPark = {}, byTr = {}, cells = {}, mq = { n: 0, dCon: 0, dPow: 0, dTh: 0, carry: 0, qc: 0 }; let n = 0;
  const tb = c => /^1B/.test(c) ? 1 : /^2B/.test(c) ? 2 : c === '3B' ? 3 : c === 'HR' ? 4 : 0, isAB = c => !/^(BB|HBP|SF|SH|FOUL|\?)$/.test(c);
  for (const r of log || []) {
    if (!r || !r.play || !r.gen || r.kind !== 'R') continue; n++;
    const t = r.gen.type, pc = g(r.play.code), lc = g(r.legacy && r.legacy.c);
    const T = byType[t] || (byType[t] = { n: 0, phys: {}, leg: {} }); T.n++; inc(T.phys, pc); inc(T.leg, lc);
    const thb = Math.floor(r.gen.th / 5) * 5, vb = Math.floor(r.gen.vKmh / 10) * 10;
    const isH = /^(1B|1Bi|2B|3B|HR)/.test(pc) ? 1 : 0, isHl = /^(1B|1Bi|2B|3B|HR)/.test(lc) ? 1 : 0;
    const A = byTh[thb] || (byTh[thb] = { n: 0, h: 0, hl: 0, x: 0, xl: 0 }); A.n++; A.h += isH; A.hl += isHl; A.x += /^(2B|3B)/.test(pc) ? 1 : 0; A.xl += /^(2B|3B)/.test(lc) ? 1 : 0;
    const B = byV[vb] || (byV[vb] = { n: 0, h: 0, hl: 0 }); B.n++; B.h += isH; B.hl += isHl;
    const P = prim[r.play.prim || '-'] || (prim[r.play.prim || '-'] = {}); inc(P, pc);
    inc(legType, (r.legacy && r.legacy.t) || '?');
    { const pk = (r.park && r.park.name) || '?', P2 = byPark[pk] || (byPark[pk] = { n: 0, hr: 0, hrl: 0, tb: 0, tbl: 0, ab: 0, abl: 0, h: 0, hl: 0, x: 0, xl: 0, wall: 0 }); P2.n++; if (pc === 'HR') P2.hr++; if (lc === 'HR') P2.hrl++; if (isAB(pc)) { P2.ab++; P2.tb += tb(pc); P2.h += isH; P2.x += /^(2B|3B)/.test(pc) ? 1 : 0; } if (isAB(lc)) { P2.abl++; P2.tbl += tb(lc); P2.hl += isHl; P2.xl += /^(2B|3B)/.test(lc) ? 1 : 0; } if (r.phys && r.phys.wall) P2.wall++; }
    { const tr = r.gen.tr || '?', Y = byTr[tr] || (byTr[tr] = { n: 0, v: 0, v2: 0, th: 0, th2: 0, ph: 0, hr: 0 }); Y.n++; Y.v += r.gen.vKmh; Y.v2 += r.gen.vKmh * r.gen.vKmh; Y.th += r.gen.th; Y.th2 += r.gen.th * r.gen.th; Y.ph += r.gen.ph * (r.side === 'L' ? -1 : 1); if (pc === 'HR') Y.hr++; }
    if (r.phys && r.phys.carry != null && r.phys.fair) { const db = Math.floor(r.phys.carry / 10) * 10; const D = dist[db] || (dist[db] = { n: 0, codes: {} }); D.n++; inc(D.codes, pc); }
    // P6.1：速さ（10 km/h）×角度（8度）の組ごとの結果（年代の差を「打球の分布」と「守備」に分けるため）・写像のミート・芯への近さ
    { const ck = Math.floor(r.gen.vKmh / 10) * 10 + '|' + Math.floor(r.gen.th / 8) * 8, C = cells[ck] || (cells[ck] = [0, 0, 0, 0, 0, 0]); C[0]++; if (pc === '1B' || pc === '1Bi') C[1]++; else if (/^2B/.test(pc)) C[2]++; else if (pc === '3B') C[3]++; else if (pc === 'HR') C[4]++; else if (pc === 'FOUL' || pc === 'ERR') C[5]++; }
    if (r.map && r.map.ok) { mq.n++; mq.dCon += r.map.dCon; mq.dPow += r.map.dPow; mq.dTh += r.map.dTh; mq.carry += r.map.carry; mq.qc += r.gen.qc || 0; }
  }
  for (const k of Object.keys(mq)) if (k !== 'n') mq[k] = +(mq[k] / Math.max(1, mq.n)).toFixed(4);
  return { n, byType, byTh, byV, prim, legType, dist, byPark, byTr, cells, mq };
}
// 物理の集計から校正に使う所だけ
function slim(s) {
  const p = s.play || {}, c = s.commit || null;
  return { n: s.n, gen: s.gen, physType: s.physType, physEnd: s.physEnd, hr: s.hr, play: { n: p.n, errors: p.errors, codes: p.codes, cross: p.cross, rates: p.rates }, commit: c ? { applied: c.applied, errors: c.errors, codes: c.codes } : null, map: s.map ? { n: s.map.n, clipped: s.map.clipped } : null };
}
// 旧判定と物理の結果の組（cross：'旧>物理'）から、同じ打球の上での割合をくらべる
function pair(cross) {
  const L = {}, P = {}; let n = 0;
  for (const [k, v] of Object.entries(cross || {})) { const [a, b] = k.split('>'); L[a] = (L[a] || 0) + v; P[b] = (P[b] || 0) + v; n += v; }
  const grp = c => /^1B/.test(c) ? '1B' : c;
  const g = o => { const r = {}; for (const [k, v] of Object.entries(o)) { const kk = grp(k); r[kk] = (r[kk] || 0) + v; } return r; };
  const l = g(L), p = g(P), r = (o, k) => +((o[k] || 0) / Math.max(1, n)).toFixed(4);
  const keys = [...new Set([...Object.keys(l), ...Object.keys(p)])].sort();
  const out = { n }; for (const k of keys) out[k] = [r(l, k), r(p, k)];
  const H = o => ['1B', '2B', '3B', 'HR'].reduce((s, k) => s + (o[k] || 0), 0);
  out.H = [+(H(l) / n).toFixed(4), +(H(p) / n).toFixed(4)];
  out.BABIPlike = [+((H(l) - (l.HR || 0)) / Math.max(1, n - (l.HR || 0) - (l.FOUL || 0))).toFixed(4), +((H(p) - (p.HR || 0)) / Math.max(1, n - (p.HR || 0) - (p.FOUL || 0))).toFixed(4)];
  return out;
}
module.exports = { variant, run, stats, pair, slim };
