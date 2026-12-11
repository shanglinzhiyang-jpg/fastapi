// 納品128（1）バースの再来：候補の所属リーグの推定成績。node t_b128.js <mode> ...
//  A  <HD> <seed>                 ：1987年・阪神（監督）で「あり」と「なし」の候補を比べる（B1・B2・B3）。どれもシーズンを10試合進めてから候補を見る（ゲームの流れと同じ）
//  save <HDold> <HDnew> <seed> <file>：前の版で「あり」の候補を作ってセーブ → 新しい版で読む（B4）
//  eq <HD> <seed>                 ：1987年・巨人（監督）で20試合 → 状態全体のハッシュ（B5）
//  pen <HD> <seed>                ：1987年・阪神（監督）・「あり」で1シーズン（B6）
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [mode, ...A] = process.argv.slice(2);
const sh = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
function mk(HD, seed, team) { const { DotHeadless } = require(path.resolve(HD, 'headless-api.js')); const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed }); if (team) h.newSeason({ team, year: 1987, leagueYear: 1987 }); return h; }
const Q = (h, s) => JSON.parse(h.ev(`(function(){ const N = window.__game.state.npb; return JSON.stringify((function(){ ${s} })()); })()`));
const CANDS = `N.mgr.money=1e12; const C=kmFrCands(N)||[]; return C.map(c=>{ const s=c.tmScout||{}, tr=c.tmTrue||{}, ks=Object.keys(s.est||{});
  return { id:c.id, n:c.n, pos:c.pos, bass:!!s.bass, est:ks.map(k=>[k,s.est[k]]), raw:s.raw?ks.map(k=>[k,s.raw.est[k]]):null, tru:ks.map(k=>[k,tr[k]]), cost:c.cost,
    ovs:(c.ovs||[]).filter(r=>r&&r.est&&r.src==='入団前（推定）').map(r=>JSON.stringify(r)), allOvs:(c.ovs||[]).length, line:ovsLine(N,c), bassOvs:c.bassOvs||0 }; });`;
const out = (o) => { console.log(JSON.stringify(o)); process.exit(0); };
if (mode === 'A') {
  const [HD, seed] = A; const R = {};
  for (const on of [1, 0]) { const h = mk(HD, seed, 'T'); if (!on) Q(h, `window.__bass.set(N,false); return 1;`); h.advanceExactGames(10); const info = Q(h, `return { on: window.__bass.on(N), eligible: window.__bass.eligible() };`);
    R[on ? 'on' : 'off'] = { info, C: Q(h, CANDS), cnt: Q(h, `return window.__bass.cnt;`), err: h.errors.slice(0, 3) }; }
  const on = R.on.C, off = R.off.C, byId = Object.fromEntries(off.map(c => [c.id, c])); const rows = [];
  for (const c of on) { const o = byId[c.id]; if (!o) { rows.push({ id: c.id, missing: 1 }); continue; }
    const dif = c.est.map(([k, v], i) => { const t = c.tru[i][1]; return k === 'vel' ? (v >= 175 ? 'cap' : v - t) : (v >= 99 || v <= 15 ? 'cap' : v - t); });
    rows.push({ id: c.id, n: c.n, pos: c.pos, bass: c.bass, ovsSame: JSON.stringify(c.ovs) === JSON.stringify(o.ovs), nOvs: c.ovs.length, lineOn: c.line, lineOff: o.line, lineSame: c.line === o.line,
      rawEqOff: JSON.stringify(c.raw) === JSON.stringify(o.est), inflOk: dif.every(d => d === 'cap' || (d >= 10 && d <= 30)), dif, costSame: c.cost === o.cost, bassOvs: c.bassOvs }); }
  const bass = rows.filter(r => r.bass);
  out({ mode, HD: path.basename(HD), seed, info: [R.on.info, R.off.info], n: rows.length, nBass: bass.length, B1: bass.length > 0 && bass.every(r => r.ovsSame && r.lineSame && r.nOvs > 0), B2: bass.length > 0 && bass.every(r => r.inflOk && r.rawEqOff && r.costSame), rows, cnt: R.on.cnt, err: [R.on.err, R.off.err] });
}
if (mode === 'save') {
  const [HDo, HDn, seed, file] = A;
  const h0 = mk(HDo, seed, 'T'); h0.advanceExactGames(10); const C0 = Q(h0, CANDS); h0.exportSave(file); const e0 = h0.errors.slice(0, 3);
  const h1 = mk(HDn, seed, null); h1.loadSave(file); const C1 = Q(h1, CANDS); const cnt = Q(h1, `return window.__bass.cnt;`);
  const h2 = mk(HDn, seed, 'T'); Q(h2, `window.__bass.set(N,false); return 1;`); h2.advanceExactGames(10); const C2 = Q(h2, CANDS); const by2 = Object.fromEntries(C2.map(c => [c.id, c])), by0 = Object.fromEntries(C0.map(c => [c.id, c]));
  const rows = C1.map(c => ({ id: c.id, bass: c.bass, oldDiff: by0[c.id] ? JSON.stringify(by0[c.id].ovs) !== JSON.stringify(by2[c.id] && by2[c.id].ovs) : null, sameAsOff: !!by2[c.id] && JSON.stringify(c.ovs) === JSON.stringify(by2[c.id].ovs), lineSame: !!by2[c.id] && c.line === by2[c.id].line, bassOvs: c.bassOvs }));
  const b = rows.filter(r => r.bass);
  out({ mode, seed, file: path.basename(file), size: fs.statSync(file).size, n: rows.length, nBass: b.length, ovsRe: cnt.ovsRe || 0, B4: b.length > 0 && b.every(r => r.sameAsOff && r.lineSame) && num(cnt.ovsRe) === b.length, rows, err: [e0, h1.errors.slice(0, 3), h2.errors.slice(0, 3)] });
}
function num(v) { return Number.isFinite(+v) ? +v : 0; }
if (mode === 'eq') {
  const [HD, seed] = A; const h = mk(HD, seed, 'G'); const c0 = Q(h, `N.mgr.money=1e12; return (kmFrCands(N)||[]).length;`); h.advanceExactGames(20);
  const st = h.ev(`JSON.stringify(window.__game.state)`), rng = h.ev(`JSON.stringify(window.__rng.getState())`);
  out({ mode, HD: path.basename(HD), seed, cands: c0, sha: sh(st), len: st.length, rng: sh(rng), done: Q(h, `return N.S.done;`), err: h.errors.slice(0, 3) });
}
if (mode === 'pen') {
  const [HD, seed] = A; const h = mk(HD, seed, 'T'); const c0 = Q(h, `N.mgr.money=1e12; return (kmFrCands(N)||[]).filter(c=>c.tmScout&&c.tmScout.bass).length;`); h.finishSeason();
  const r = Q(h, `const g={}; for(const t of Object.keys(N.L.teams)) g[t]=0; for(const s of (N.S.sched||[])) for(const m of (s||[])) {} return { done:N.S.done, N:N.S.N, y:N.S.y, on: window.__bass.on(N), cnt: window.__bass.cnt };`);
  out({ mode, HD: path.basename(HD), seed, bassCands: c0, ...r, ok: r.done === r.N && h.errors.length === 0, err: h.errors.slice(0, 5) });
}
