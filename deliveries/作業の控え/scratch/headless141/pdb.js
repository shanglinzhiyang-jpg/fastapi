'use strict';
// =============================================================================================
//  DOT-NPB　分析（O50〜）：全球団の一球単位の配球・打席の結果・試合の個人成績を読む
//  ・記録はエンジン（tm_O50_10_pdb.js）が、ヘッドレスで公式戦の試合が終わるたびに1試合1ファイルで残す（.logs/pdb/）。
//  ・セーブの中の一覧（N.pdbIx）にある試合で、指紋が合うものだけを使う（取り消したコマンドの試合・別のペナントの試合は使わない）。
//  ・ここは読むだけ（セーブ・乱数・試合は変えない）。
// =============================================================================================
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const r3 = x => x == null || !Number.isFinite(x) ? null : Math.round(x * 1000) / 1000;
const r2 = x => x == null || !Number.isFinite(x) ? null : Math.round(x * 100) / 100;
const r1 = x => x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10;
const PT_N = { st: 'ストレート', sl: 'スライダー', cv: 'カーブ', fk: 'フォーク', ch: 'チェンジアップ', sh: 'シュート', ct: 'カットボール', sk: 'シンカー' };
const ZONE_NAME = ['高め左', '高め真ん中', '高め右', '真ん中左', 'ど真ん中', '真ん中右', '低め左', '低め真ん中', '低め右', '高めボール', '低めボール', '左ボール', '右ボール'];
const K_N = { ball: 'ボール', strike: '見逃しストライク', swing: '空振り', foul: 'ファウル', inplay: '打球（インプレー）' };
const HIT = { '1B': 1, '2B': 2, '3B': 3, HR: 4 };
const RES_N = { '1B': '単打', '2B': '二塁打', '3B': '三塁打', HR: '本塁打', BB: '四球', IBB: '敬遠', HBP: '死球', K: '三振', GO: 'ゴロ', FO: 'フライ', LO: 'ライナー', PO: '内野フライ', SF: '犠飛', SH: '犠打', ROE: '失策', FC: '野選', DP: '併殺', BUNT: 'バント' };
/* 打者から見たコース（ゲームの lvCourse と同じ：ゾーンは捕手から見た左右。右打者には左が内角） */
function course(z, side) {
  if (z == null) return null; const inL = side !== 'L';
  const lr = s => s.replace('左', inL ? '内角' : '外角').replace('右', inL ? '外角' : '内角');
  if (z < 9) { const n = ZONE_NAME[z]; return n === 'ど真ん中' ? 'ど真ん中' : lr(n).replace('真ん中', '').replace(/^$/, '真ん中'); }
  return z === 9 ? '高めボール' : z === 10 ? '低めボール' : (inL === (z === 11) ? '内角ボール' : '外角ボール');
}
const COURSES = ['高め内角', '高め', '高め外角', '内角', 'ど真ん中', '外角', '低め内角', '低め', '低め外角', '高めボール', '低めボール', '内角ボール', '外角ボール'];
/* 「内角高め」のような書き方も受け付ける（ゲームの書き方は「高め内角」） */
const normCourse = s => { const x = String(s).trim(), m = x.match(/^(内角|外角)(高め|低め)$/); return m ? m[2] + m[1] : x; };
/* 打席の結果を数える形（ゲームの O38 の数え方と同じ）：[打席, 打数, 安打, 塁打, 四球, 死球, 三振, 本塁打, 犠飛, 二塁打, 三塁打, 犠打] */
function paVec(c, f) { const sf = f & 1, sh = f & 2, bb = c === 'BB' || c === 'IBB', hbp = c === 'HBP', h = HIT[c] || 0; return [1, (bb || hbp || sf || sh) ? 0 : 1, h ? 1 : 0, h, bb ? 1 : 0, hbp ? 1 : 0, c === 'K' ? 1 : 0, c === 'HR' ? 1 : 0, sf ? 1 : 0, c === '2B' ? 1 : 0, c === '3B' ? 1 : 0, sh ? 1 : 0]; }
const add = (a, v) => { for (let i = 0; i < v.length; i++) a[i] = num(a[i]) + v[i]; return a; };
function rate(a) {
  const [pa, ab, h, tb, bb, hbp, k, hr, sf, d2, d3, sh] = a.map(x => num(x)); const obpD = ab + bb + hbp + sf;
  const avg = ab ? h / ab : null, obp = obpD ? (h + bb + hbp) / obpD : null, slg = ab ? tb / ab : null;
  return { PA: pa, AB: ab, H: h, '2B': d2, '3B': d3, HR: hr, BB: bb, HBP: hbp, K: k, SF: sf, SH: sh, TB: tb, AVG: r3(avg), OBP: r3(obp), SLG: r3(slg), OPS: obp != null && slg != null ? r3(obp + slg) : null, 'K%': pa ? r3(k / pa) : null, 'BB%': pa ? r3(bb / pa) : null };
}
/* 1球の集計 */
function pitchAgg() { return { n: 0, ball: 0, strike: 0, swing: 0, foul: 0, inplay: 0, zone: 0, chase: 0, outZ: 0, vel: 0, velN: 0, sw: 0 }; }
function pitchAdd(A, k, z, vel) { A.n++; if (A[k] != null) A[k]++; const inZ = z != null && z < 9; if (inZ) A.zone++; else { A.outZ++; if (k === 'swing' || k === 'foul' || k === 'inplay') A.chase++; } if (k === 'swing' || k === 'foul' || k === 'inplay') A.sw++; if (Number.isFinite(vel)) { A.vel += vel; A.velN++; } }
function pitchOut(A, total) { return { pitches: A.n, share: total ? r3(A.n / total) : null, avgVel: A.velN ? r1(A.vel / A.velN) : null, 'swing%': A.n ? r3(A.sw / A.n) : null, 'whiff%': A.sw ? r3(A.swing / A.sw) : null, 'calledStrike%': A.n ? r3(A.strike / A.n) : null, 'ball%': A.n ? r3(A.ball / A.n) : null, 'inPlay%': A.n ? r3(A.inplay / A.n) : null, 'zone%': A.n ? r3(A.zone / A.n) : null, 'chase%': A.outZ ? r3(A.chase / A.outZ) : null }; }
/* ---- 試合の一覧（セーブの中の一覧）と読み込み ---- */
class Pdb {
  constructor(H) { this.H = H; this.N = H._N(); this.warn = []; this.bad = []; this.loaded = 0; this.missing = []; }
  get pl() { return (this.N && this.N.L && this.N.L.players) || {}; }
  nm(id) { const p = this.pl[id]; return p ? p.n : (id || null); }
  years() { const I = this.N && this.N.pdbIx; return I && I.y ? Object.keys(I.y).map(Number).sort((a, b) => a - b) : []; }
  games(o = {}) {
    const N = this.N, y = o.year != null ? num(o.year) : num(N && N.S && N.S.y), I = N && N.pdbIx, Y = I && I.y && I.y[String(y)] || {};
    let L = Object.entries(Y).map(([key, e]) => ({ key, fp: e[0], day: num(e[1]), round: e[2], home: e[3], away: e[4], hs: num(e[5]), as: num(e[6]), np: num(e[7]), na: num(e[8]), date: dateOf(e[1]), y }));
    L.sort((a, b) => a.day - b.day || num(a.round) - num(b.round) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    if (o.from) L = L.filter(g => g.date >= o.from); if (o.to) L = L.filter(g => g.date <= o.to);
    if (o.teams && o.teams.length) L = L.filter(g => o.teams.includes(g.home) || o.teams.includes(g.away));
    return L;
  }
  load(g) {
    const o = typeof this.H.pdbGet === 'function' ? this.H.pdbGet(g.key) : null;
    if (!o) { this.missing.push(g.key); return null; }
    if (o.fp !== g.fp || fpOf(o) !== g.fp) { this.bad.push(g.key); return null; }
    this.loaded++; return o;
  }
  coverage(y) {
    const N = this.N, S = N && N.S; let played = null;
    if (S && num(S.y) === num(y) && S.st) { let t = 0; for (const r of Object.values(S.st)) t += num(r[0]) + num(r[1]) + num(r[2]); played = Math.round(t / 2); }
    const rec = this.games({ year: y }).length;
    return { year: num(y), gamesPlayed: played, gamesRecorded: rec, filesMissing: this.missing.length, filesNotMatching: this.bad.length,
      note: played != null && rec < played ? `記録があるのは ${rec} 試合（公式戦 ${played} 試合のうち）。記録は O50 以降のヘッドレスで行った公式戦だけ（ブラウザ版で行った試合・O49 までの試合は入らない）` : null };
  }
}
/* 記録の指紋（エンジンと同じ：fp を入れる前の JSON の FNV-1a 32bit を36進で） */
function fpOf(o) { const c = Object.assign({}, o); delete c.fp; const s = JSON.stringify(c); let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function dateOf(day) { if (day == null || !Number.isFinite(Number(day))) return null; const d = Math.floor(Number(day)), y = Math.floor(d / 360), m = Math.floor((d % 360) / 30) + 1, dd = (d % 30) + 1; return `${y}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`; }
/* ---- 直近の試合 ---- */
function batLine(rows) {
  const t = rows.reduce((a, r) => add(a, r.v), []); const [pa, ab, h, k, hr, rbi, dp, bb, cs, sb, rr, d2, d3, hbp, sh, sf] = t.map(x => num(x));
  const obpD = ab + bb + hbp + sf, tb = h + d2 + 2 * d3 + 3 * hr, avg = ab ? h / ab : null, obp = obpD ? (h + bb + hbp) / obpD : null, slg = ab ? tb / ab : null;
  return { G: rows.length, PA: pa, AB: ab, H: h, '2B': d2, '3B': d3, HR: hr, RBI: rbi, R: rr, BB: bb, HBP: hbp, K: k, SB: sb, CS: cs, SH: sh, SF: sf, GIDP: dp, AVG: r3(avg), OBP: r3(obp), SLG: r3(slg), OPS: obp != null && slg != null ? r3(obp + slg) : null };
}
function pitLine(rows) {
  const t = rows.reduce((a, r) => add(a, r.v), []); const [st, outs, h, rr, er, bb, k, hr, , np, wp, hbp] = t.map(x => num(x)); const opp = rows.reduce((a, r) => add(a, r.opp || []), []);
  const dec = { W: 0, L: 0, S: 0, H: 0 }; for (const r of rows) if (r.dec) dec[r.dec]++;
  const o = rate(opp.length ? opp : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  return { G: rows.length, GS: st, W: dec.W, L: dec.L, SV: dec.S, HLD: dec.H, IP: `${Math.floor(outs / 3)}${outs % 3 ? '.' + (outs % 3) : ''}`, outs, H: h, R: rr, ER: er, BB: bb, HBP: hbp, K: k, HR: hr, NP: np, WP: wp,
    ERA: outs ? r2(er * 27 / outs) : null, WHIP: outs ? r2((h + bb) * 3 / outs) : null, K9: outs ? r2(k * 27 / outs) : null, BB9: outs ? r2(bb * 27 / outs) : null, oppAVG: o.AVG, oppOPS: o.OPS, BF: o.PA };
}
function windows(rows, W, f) { const out = {}; for (const w of W) { const s = rows.slice(0, w); out[`last${w}`] = s.length ? { ...f(s), games: s.length, from: s[s.length - 1].date, to: s[0].date, complete: s.length >= w } : null; } return out; }
function recentPlayer(D, pid, W, o = {}) {
  const p = D.pl[pid]; if (!p) return null; const isP = p.pos === 'P', need = Math.max(...W), G = D.games(o).reverse(), bat = [], pit = [];
  for (const g of G) {
    if (bat.length >= need && (pit.length >= need || !isP)) break;
    const f = D.load(g); if (!f) continue; const vs = (tm) => tm === f.home ? f.away : f.home;
    if (f.bat[pid] && bat.length < need) { const r = f.bat[pid]; bat.push({ date: f.date, key: f.key, team: r[0], opp: vs(r[0]), home: r[0] === f.home, v: r.slice(1) }); }
    if (f.pit[pid] && pit.length < need) { const r = f.pit[pid], opp = []; for (const a of f.a) if (a[1] === pid) add(opp, paVec(a[9], a[10])); pit.push({ date: f.date, key: f.key, team: r[0], opp: vs(r[0]), home: r[0] === f.home, v: r.slice(1), opp, dec: f.w === pid ? 'W' : f.l === pid ? 'L' : f.sv === pid ? 'S' : (f.hld || []).includes(pid) ? 'H' : '' }); pit[pit.length - 1].oppTeam = vs(r[0]); }
  }
  const games = (rows, isPit) => rows.slice(0, need).map(r => isPit ? { date: r.date, opp: r.oppTeam || r.opp, home: r.home, dec: r.dec || null, line: pitLine([r]) } : { date: r.date, opp: r.opp, home: r.home, line: batLine([r]) });
  const out = { id: pid, name: p.n, team: p.team || null, pos: p.pos };
  if (isP || pit.length) { out.pitching = windows(pit, W, pitLine); out.pitchingGames = games(pit, true); }
  if (!isP || bat.length) { out.batting = windows(bat, W, batLine); out.battingGames = games(bat, false); }
  return out;
}
function recentTeam(D, tm, W, o = {}) {
  const need = Math.max(...W), G = D.games({ ...o, teams: [tm] }).reverse().slice(0, need);
  const rows = G.map(g => { const home = g.home === tm, rs = home ? g.hs : g.as, ra = home ? g.as : g.hs; return { date: g.date, key: g.key, opp: home ? g.away : g.home, home, rs, ra, res: rs > ra ? 'W' : rs < ra ? 'L' : 'D' }; });
  const f = s => { const w = s.filter(r => r.res === 'W').length, l = s.filter(r => r.res === 'L').length, d = s.filter(r => r.res === 'D').length, rs = s.reduce((a, r) => a + r.rs, 0), ra = s.reduce((a, r) => a + r.ra, 0); return { W: w, L: l, D: d, 'W%': w + l ? r3(w / (w + l)) : null, RS: rs, RA: ra, runDiff: rs - ra, RSperG: r2(rs / s.length), RAperG: r2(ra / s.length) }; };
  return { team: tm, record: windows(rows, W, f), games: rows };
}
function recentTeamPlayers(D, tm, W, o = {}) {
  const need = Math.max(...W), G = D.games({ ...o, teams: [tm] }).reverse().slice(0, need), B = {}, P = {};
  for (const g of G) { const f = D.load(g); if (!f) continue; const vs = f.home === tm ? f.away : f.home;
    for (const [id, r] of Object.entries(f.bat)) if (r[0] === tm) (B[id] || (B[id] = [])).push({ date: f.date, opp: vs, v: r.slice(1) });
    for (const [id, r] of Object.entries(f.pit)) if (r[0] === tm) { const opp = []; for (const a of f.a) if (a[1] === id) add(opp, paVec(a[9], a[10])); (P[id] || (P[id] = [])).push({ date: f.date, opp: vs, v: r.slice(1), opp, dec: f.w === id ? 'W' : f.l === id ? 'L' : f.sv === id ? 'S' : (f.hld || []).includes(id) ? 'H' : '' }); } }
  // チームの試合数の窓（直近 N 試合のうちに出た分）
  const dates = G.map(g => g.date).reverse(); const win = (rows, w, fn) => { const cut = dates.slice(0, w); const s = rows.filter(r => cut.length && r.date >= cut[cut.length - 1]); return s.length ? { ...fn(s), games: s.length } : null; };
  const ord = arr => arr.sort((a, b) => (a.date < b.date ? 1 : -1));
  const bat = Object.entries(B).map(([id, rows]) => { ord(rows); const o2 = { id, name: D.nm(id) }; for (const w of W) o2[`last${w}`] = win(rows, w, batLine); return o2; }).sort((a, b) => num((b[`last${W[W.length - 1]}`] || {}).PA) - num((a[`last${W[W.length - 1]}`] || {}).PA));
  const pit = Object.entries(P).map(([id, rows]) => { ord(rows); const o2 = { id, name: D.nm(id) }; for (const w of W) o2[`last${w}`] = win(rows, w, pitLine); return o2; }).sort((a, b) => num((b[`last${W[W.length - 1]}`] || {}).outs) - num((a[`last${W[W.length - 1]}`] || {}).outs));
  return { note: `チームの直近 ${W.join('・')} 試合のうちに出た分（選手の出場が少なければ、その分だけ）`, batters: bat, pitchers: pit };
}
/* ---- 球種別・コース別など（打席の最後の球で分ける。ゲームの O38 と同じ数え方）＋1球の集計 ---- */
const CATS = {
  type: (a) => a.t || null, zone: (a) => a.z, course: (a) => course(a.z, a.side), count: (a) => a.b == null ? null : `${a.b}-${a.s}`, side: (a) => a.side,
  inning: (a) => a.inn >= 7 ? '7回以降' : a.inn >= 4 ? '4〜6回' : '1〜3回', runners: (a) => a.bases == null ? null : a.bases === 0 ? '走者なし' : (a.bases & 6) ? '得点圏' : '一塁のみ'
};
const catName = (by, k) => by === 'type' ? (PT_N[k] || k) : by === 'zone' ? (ZONE_NAME[k] || String(k)) : by === 'side' ? (k === 'L' ? '左打者' : k === 'R' ? '右打者' : k) : by === 'count' ? `${String(k).replace('-', 'ボール')}ストライク` : k;
function splits(D, o) {
  const by = (o.by || 'type,course,count,side').split(',').map(s => s.trim()).filter(s => CATS[s]); const as = o.as, id = o.player || null, tm = o.team || null;
  const G = D.games({ year: o.year, from: o.from, to: o.to, teams: tm ? [tm] : (o.vs ? [o.vs] : null) });
  const S = {}, L = {}, PS = {}, PL = {}, tot = [], ltot = []; for (const b of by) { S[b] = {}; L[b] = {}; } let pitchTot = 0, lpitchTot = 0;
  const mine = (a, f, isPitch) => { // この打席・この球が対象か
    const pid = isPitch ? a[2] : a[1], bid = isPitch ? a[1] : a[0], bt = isPitch ? (a[6] ? f.home : f.away) : a[3], ft = bt === f.home ? f.away : f.home;
    if (o.vs && (as === 'pitcher' ? bt : ft) !== o.vs) return false;
    if (id) return as === 'pitcher' ? pid === id : bid === id; if (tm) return as === 'pitcher' ? ft === tm : bt === tm; return true; };
  for (const g of G) { const f = D.load(g); if (!f) continue;
    for (const a of f.a) { const x = { t: a[14], z: a[15], b: a[17], s: a[18], side: a[20], inn: a[4], bases: a[8] }, v = paVec(a[9], a[10]), me = mine(a, f, false);
      add(ltot, v); if (me) add(tot, v);
      for (const b of by) { const k = CATS[b](x); if (k == null) continue; add(L[b][k] || (L[b][k] = []), v); if (me) add(S[b][k] || (S[b][k] = []), v); } }
    for (const p of f.p) { const me = mine(p, f, true), k = p[22], z = p[18], t = p[17], vel = p[19];
      lpitchTot++; const lt = PL[t] || (PL[t] = pitchAgg()); pitchAdd(lt, k, z, vel);
      if (me) { pitchTot++; const pt = PS[t] || (PS[t] = pitchAgg()); pitchAdd(pt, k, z, vel); const all = PS.__all || (PS.__all = pitchAgg()); pitchAdd(all, k, z, vel); } } }
  const fmt = (M, LM) => Object.keys(M).map(k => ({ key: k, name: null, ...rate(M[k]), league: LM && LM[k] ? (({ AVG, OBP, SLG, OPS, PA }) => ({ AVG, OBP, SLG, OPS, PA }))(rate(LM[k])) : null }));
  const out = { total: rate(tot.length ? tot : new Array(12).fill(0)), leagueTotal: (({ PA, AVG, OBP, SLG, OPS }) => ({ PA, AVG, OBP, SLG, OPS }))(rate(ltot.length ? ltot : new Array(12).fill(0))), by: {} };
  for (const b of by) { const rows = fmt(S[b], L[b]); for (const r of rows) r.name = catName(b, b === 'zone' ? Number(r.key) : r.key); if (b === 'course') rows.sort((x, y) => COURSES.indexOf(x.key) - COURSES.indexOf(y.key)); if (b === 'type') rows.sort((x, y) => y.PA - x.PA); if (b === 'count' || b === 'side' || b === 'inning' || b === 'runners') rows.sort((x, y) => x.key < y.key ? -1 : 1); if (b === 'zone') rows.sort((x, y) => num(x.key) - num(y.key)); out.by[b] = rows; }
  out.pitches = { total: pitchTot, byType: Object.keys(PS).filter(k => k !== '__all').map(t => ({ type: t, name: PT_N[t] || t, ...pitchOut(PS[t], pitchTot), league: pitchOut(PL[t] || pitchAgg(), lpitchTot) })).sort((a, b) => b.pitches - a.pitches), all: PS.__all ? pitchOut(PS.__all, pitchTot) : null };
  return out;
}
/* ---- 1球の検索（全球団） ---- */
const RUN = { none: m => m === 0, on: m => m > 0, risp: m => (m & 6) > 0, loaded: m => m === 7, first: m => m === 1 };
function inRange(spec, v) { if (spec == null || spec === '') return true; const s = String(spec); if (/^\d+-\d+$/.test(s)) { const [a, b] = s.split('-').map(Number); return v >= a && v <= b; } return s.split(',').map(Number).includes(v); }
function searchPitches(D, f) {
  const lim = Math.max(1, Math.min(1000, num(f.limit, 50))), page = Math.max(1, num(f.page, 1)), types = f.type ? String(f.type).split(',') : null, zones = f.zone != null && f.zone !== '' ? String(f.zone).split(',').map(Number) : null, crs = f.course ? String(f.course).split(',').map(normCourse) : null;
  const ks = f.k ? String(f.k).split(',') : null, res = f.result ? String(f.result).split(',') : null, srcs = f.source ? String(f.source).toUpperCase().split(',') : null;
  const resOk = r => { if (!res) return true; for (const x0 of res) { const x = /^(hit|out|pa|xbh)$/.test(x0) ? x0 : String(x0).toUpperCase(); if (x === r) return true; if (x === 'hit' && HIT[r]) return true; if (x === 'out' && r && !HIT[r] && !['BB', 'IBB', 'HBP', 'ROE'].includes(r)) return true; if (x === 'pa' && r) return true; if (x === 'xbh' && (r === '2B' || r === '3B' || r === 'HR')) return true; } return false; };
  let G = D.games({ year: f.year, from: f.from, to: f.to, teams: [f.team, f.batTeam].filter(Boolean) });
  if (f.lastGames) G = G.slice(-num(f.lastGames));
  const out = [], sum = { all: pitchAgg(), type: {}, zone: {}, k: {}, res: {} }; let n = 0;
  for (const g of G) { const fl = D.load(g); if (!fl) continue;
    for (let i = 0; i < fl.p.length; i++) { const p = fl.p[i]; const [pa, bid, pid, cid, side, inn, bot, outs, bases, hs, as, b, s, reqT, reqZ, agT, agZ, t, z, vel, u, v, k, r, src, rej, ibb, dir, spd, hard] = p;
      const ptm = bot ? fl.away : fl.home, btm = bot ? fl.home : fl.away;
      if (f.pitcher && pid !== f.pitcher) continue; if (f.batter && bid !== f.batter) continue; if (f.catcher && cid !== f.catcher) continue;
      if (f.team && ptm !== f.team) continue; if (f.batTeam && btm !== f.batTeam) continue;
      if (types && !types.includes(t)) continue; if (zones && !zones.includes(z)) continue; if (crs && !crs.includes(course(z, side))) continue;
      if (f.count && `${b}-${s}` !== f.count) continue; if (f.balls != null && f.balls !== '' && b !== num(f.balls)) continue; if (f.strikes != null && f.strikes !== '' && s !== num(f.strikes)) continue;
      if (!inRange(f.inning, inn)) continue; if (f.outs != null && f.outs !== '' && !inRange(f.outs, outs)) continue;
      if (f.runners && !(RUN[f.runners] ? RUN[f.runners](num(bases)) : num(bases) === num(f.runners))) continue;
      if (f.side && side !== f.side) continue; if (ks && !ks.includes(k)) continue; if (!resOk(r)) continue;
      if (f.velMin != null && f.velMin !== '' && !(vel >= num(f.velMin))) continue; if (f.velMax != null && f.velMax !== '' && !(vel <= num(f.velMax))) continue;
      if (srcs && !srcs.includes(src)) continue; if (f.shake && !(rej > 0)) continue; if (f.missed && agZ === z) continue; if (f.ibb === false && ibb) continue;
      n++; pitchAdd(sum.all, k, z, vel); pitchAdd(sum.type[t] || (sum.type[t] = pitchAgg()), k, z, vel); pitchAdd(sum.zone[z] || (sum.zone[z] = pitchAgg()), k, z, vel); sum.k[k] = num(sum.k[k]) + 1; if (r) sum.res[r] = num(sum.res[r]) + 1;
      if (n > (page - 1) * lim && out.length < lim) out.push({ date: fl.date, game: fl.key, home: fl.home, away: fl.away, inning: `${inn}回${bot ? '裏' : '表'}`, outs, runners: bases, score: [hs, as], count: `${b}-${s}`,
        pitcher: { id: pid, name: D.nm(pid), team: ptm }, batter: { id: bid, name: D.nm(bid), team: btm, side }, catcher: cid ? { id: cid, name: D.nm(cid) } : null,
        request: reqT ? { type: reqT, zone: reqZ } : null, agreed: agT ? { type: agT, zone: agZ } : null, pitch: { type: t, typeName: PT_N[t] || t, zone: z, zoneName: ZONE_NAME[z] || null, course: course(z, side), vel, u, v },
        result: k, resultName: K_N[k] || k, paResult: r || null, paResultName: r ? (RES_N[r] || r) : null, signBy: src, shakes: rej, ibb: !!ibb, batted: dir != null || spd != null ? { dir, speed: spd, contact: hard === 1 ? 'hard' : hard === -1 ? 'soft' : 'normal' } : null, paInGame: pa }); } }
  const T = sum.all.n;
  return { matched: n, page, limit: lim, pages: Math.ceil(n / lim) || 0, rows: out, summary: { all: pitchOut(sum.all, T), byType: Object.keys(sum.type).map(t => ({ type: t, name: PT_N[t] || t, ...pitchOut(sum.type[t], T) })).sort((a, b) => b.pitches - a.pitches),
    byZone: Object.keys(sum.zone).map(Number).sort((a, b) => a - b).map(z => ({ zone: z, name: ZONE_NAME[z] || null, ...pitchOut(sum.zone[z], T) })), byResult: Object.entries(sum.k).map(([k, c]) => ({ result: k, name: K_N[k] || k, n: c, share: T ? r3(c / T) : null })),
    paResults: Object.entries(sum.res).sort((a, b) => b[1] - a[1]).map(([r, c]) => ({ result: r, name: RES_N[r] || r, n: c })) } };
}
module.exports = { fpOf, normCourse, Pdb, recentPlayer, recentTeam, recentTeamPlayers, splits, searchPitches, paVec, rate, course, PT_N, ZONE_NAME, COURSES, K_N, RES_N, dateOf };
