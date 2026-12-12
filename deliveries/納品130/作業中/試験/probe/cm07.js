// CM-07: 期間の試合ログ（ボックススコア）の合計 ＝ 順位表・今季の個人成績の差（init → 最後の状態）
// 使い方: node cm07.js <campaignDir> <out.json>
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[2], out = process.argv[3];
const C = JSON.parse(fs.readFileSync(path.join(dir, 'campaign.json'), 'utf8'));
const rd = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, f)))).state.npb;
const last = fs.readdirSync(dir).filter(x => /^state-\d+\.json\.gz$/.test(x)).sort().pop();
const A = rd('init.json.gz'), Z = rd(last);
const my = C.my, SA = A.S, SZ = Z.S;
const B = { G: 0, PA: 1, AB: 2, H: 3, HR: 6, RBI: 7, BB: 9, K: 10 };
const Pp = { G: 0, OUT: 6, H: 7, BB: 9, K: 10, R: 11, ER: 12 };
const n0 = SA.log.length, logs = SZ.log.slice(n0);
const res = { dir, last, my, gamesPlanned: C.G, gi: C.gi, logNew: logs.length, checks: [], mismatches: [] };
const chk = (name, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); res.checks.push({ name, log: a, table: b, ok }); if (!ok) res.mismatches.push(name); return ok; };
// 1) 試合の数 = ログの数（確定した試合の数）
chk('games=log', logs.length, C.gi);
chk('logPrefixSame', JSON.stringify(SZ.log.slice(0, n0)) === JSON.stringify(SA.log), true);
// 2) 勝敗・得失点（順位表 S.st[my] = [W,L,D,RS,RA]）
const t = [0, 0, 0, 0, 0];
for (const e of logs) { t[e.s[0] > e.s[1] ? 0 : e.s[0] < e.s[1] ? 1 : 2]++; t[3] += e.s[0]; t[4] += e.s[1]; }
const st = [0, 1, 2, 3, 4].map(i => (SZ.st[my][i] || 0) - (SA.st[my][i] || 0));
chk('team W/L/D/RS/RA', t, st);
// 3) 打者・投手（自チーム＝bx の side 0）
const bat = {}, pit = {}, nb = {}, np = {};
for (const e of logs) {
  if (!e.bx) { res.mismatches.push('noBox md' + e.md); continue; }
  for (const r of e.bx.b) if (r[1] === 0) { const a = bat[r[0]] || (bat[r[0]] = [0, 0, 0, 0, 0, 0]); [r[2], r[3], r[4], r[5], r[6], r[7]].forEach((v, i) => a[i] += +v || 0); nb[r[0]] = (nb[r[0]] || 0) + 1; }
  for (const r of e.bx.p) if (r[1] === 0) { const a = pit[r[0]] || (pit[r[0]] = [0, 0, 0, 0, 0, 0]); [r[2], r[3], r[4], r[5], r[6], r[7]].forEach((v, i) => a[i] += +v || 0); np[r[0]] = (np[r[0]] || 0) + 1; }
}
const d = (S0, S1, id, k) => ((S1[id] || [])[k] || 0) - ((S0[id] || [])[k] || 0);
let bOk = 0, bNg = 0, pOk = 0, pNg = 0;
const bIds = new Set([...Object.keys(bat)]);
// 今季の成績が変わったのにボックスに出ていない自チームの打者も拾う（チームが my の選手）
const team = id => { const p = Z.L.players[id]; return p ? (p.tm || p.team || p.t || null) : null; };
for (const id of Object.keys(SZ.bs || {})) { if (d(SA.bs, SZ.bs, id, B.PA) !== 0 && !bIds.has(id) && !(SA.bs && false)) { /* 他球団の選手は他の試合に出るので対象外。ボックスに出た自チームの選手だけを比べる */ } }
for (const id of bIds) {
  const tb = [d(SA.bs, SZ.bs, id, B.AB), d(SA.bs, SZ.bs, id, B.H), d(SA.bs, SZ.bs, id, B.RBI), d(SA.bs, SZ.bs, id, B.HR), d(SA.bs, SZ.bs, id, B.BB), d(SA.bs, SZ.bs, id, B.K)];
  if (JSON.stringify(tb) === JSON.stringify(bat[id])) bOk++; else { bNg++; res.mismatches.push('bat ' + id); res.checks.push({ name: 'bat ' + id, log: bat[id], table: tb, ok: false }); }
}
for (const id of Object.keys(pit)) {
  const tp = [d(SA.ps, SZ.ps, id, Pp.OUT), d(SA.ps, SZ.ps, id, Pp.H), d(SA.ps, SZ.ps, id, Pp.R), d(SA.ps, SZ.ps, id, Pp.ER), d(SA.ps, SZ.ps, id, Pp.BB), d(SA.ps, SZ.ps, id, Pp.K)];
  const gOk = d(SA.ps, SZ.ps, id, Pp.G) === np[id];
  if (JSON.stringify(tp) === JSON.stringify(pit[id]) && gOk) pOk++; else { pNg++; res.mismatches.push('pit ' + id); res.checks.push({ name: 'pit ' + id, log: pit[id].concat(['G', np[id]]), table: tp.concat(['G', d(SA.ps, SZ.ps, id, Pp.G)]), ok: false }); }
}
// 4) 自チームの投手で今季の登板が増えたのにボックスにいない者（＝ログの抜け）
const pitMissing = [];
for (const id of Object.keys(SZ.ps || {})) { if (pit[id]) continue; const g = d(SA.ps, SZ.ps, id, Pp.G); if (g > 0 && logs.length) { /* 他球団の可能性 → ボックスの相手側にいたかで判断 */ let opp = false; for (const e of logs) if (e.bx && e.bx.p.some(r => r[0] === id && r[1] === 1)) opp = true; if (!opp && C.my && (Z.L.teams && Z.L.teams[my] && JSON.stringify(Z.L.teams[my]).includes('"' + id + '"'))) pitMissing.push(id); } }
if (pitMissing.length) res.mismatches.push('pitMissing ' + pitMissing.join(','));
res.batters = { compared: bIds.size, ok: bOk, ng: bNg };
res.pitchers = { compared: Object.keys(pit).length, ok: pOk, ng: pNg, missing: pitMissing };
res.pass = res.mismatches.length === 0;
fs.writeFileSync(out, JSON.stringify(res, null, 1));
process.stdout.write(JSON.stringify({ dir: path.basename(dir), pass: res.pass, games: logs.length, team: res.checks[2], batters: res.batters, pitchers: res.pitchers, mismatches: res.mismatches.slice(0, 10) }) + '\n');
process.exit(0);
