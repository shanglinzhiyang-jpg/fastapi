// S1-B（ドラフトの記録）の試験の材料を作る：シーズンの終わりのセーブから、オフ → 開幕 → 2日を、(U) 常駐と (P) コマンドごとの読みなおしで進め、
// 共有のオブジェクトの全数（B-0）、ドラフトの記録の中身（B-1・B-3）、試合の結果とセーブ（B-2・B-5）を書き出す。比べるのは s1_drcmp.js
// node s1_dr.js <headlessDir> <baseSave(season end)> <workDir> <out.json> [days=2]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, base, wdir, outF, daysA] = process.argv.slice(2), HD = path.resolve(hdir), DAYS = +(daysA || 2);
fs.rmSync(wdir, { recursive: true, force: true });
const { AiDirect } = require(HD + '/ai-direct.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const cp = to => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const f of fs.readdirSync(path.dirname(base))) { const s = path.join(path.dirname(base), f); if (fs.statSync(s).isFile()) fs.copyFileSync(s, path.join(path.dirname(to), f)); } };
const out = { hdir, base, days: DAYS };
const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
// セーブの木の中で、2つの道筋から届くオブジェクト（共有）を全部数える
function aliasScan(root) {
  const seen = new Map(), shared = []; let nObj = 0;
  const walk = (o, p, d) => { if (o === null || typeof o !== 'object' || d > 80) return; if (seen.has(o)) { shared.push([p, seen.get(o)]); return; } seen.set(o, p); nObj++;
    for (const k of Object.keys(o)) { const v = o[k]; if (v && typeof v === 'object') walk(v, p + '.' + k, d + 1); } };
  walk(root, 'state', 0);
  const pat = s => s.replace(/\.p\d+\b/g, '.<id>').replace(/\.\d+(?=\.|$)/g, '.<n>').replace(/:[^.]*/g, ':<k>');
  const grp = {}; for (const [p, q] of shared) { const k = pat(p) + ' == ' + pat(q); grp[k] = (grp[k] || 0) + 1; }
  return { objects: nObj, shared: shared.length, groups: grp, ex: shared.slice(0, 6) };
}
// ドラフトの記録（N.tm.off.dr）だけを取り出す
const drOf = st => { const n = st && st.npb; return n && n.tm && n.tm.off && n.tm.off.dr ? n.tm.off.dr : null; };
// ドラフトの記録の p と later を除いた状態（B-2：試合の結果とそれ以外の状態が同じか）
const stripDr = st => { const j = JSON.parse(JSON.stringify(st)); const d = drOf(j); if (d) { for (const y of Object.keys(d)) if (d[y] && d[y].cands) for (const c of Object.values(d[y].cands)) if (c) delete c.p; delete d.later; } if (j.npb) delete j.npb.ilSave; return j; };
const fp = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); const st = j.state; return { state: h(st), stateNoDr: h(stripDr(st)), dr: h(drOf(st)), plog: h(st && st.npb && st.npb.plog || null), rng: j.meta && j.meta.rng, clock: j.meta && j.meta.clock, y: st && st.npb && st.npb.S && st.npb.S.y, bytes: fs.statSync(f).size }; };
(async () => {
  const UA = path.join(wdir, 'u', 'cur.json'), PA = path.join(wdir, 'p', 'cur.json'); cp(UA); cp(PA);
  // (U) 常駐
  const DU = new AiDirect({ save: UA, mode: 'continuous', resident: true, diag: () => {} }); const lu = [];
  let x; for (let k = 0; k < 40; k++) { x = await DU.run('offseason', { save: UA, mode: 'continuous', _: ['advance'], until: 'opening' }); lu.push([x.ok, x.stopReason || (x.error && x.error.code)]); if (!x.ok || /opening/.test(String(x.stopReason || ''))) break; }
  const A = DU._cache && DU._cache.H; if (!A) throw new Error('no resident engine');
  out.opening = { alias: aliasScan(A.G.state), dr: h(JSON.parse(JSON.stringify(drOf(A.G.state)))), save: fp(UA) };
  // B-1：入団した選手の記録の p（共有していれば選手と同じオブジェクト）を、開幕の時点で JSON にしておく
  const N0 = A._N(), L0 = N0.L.players, D0 = drOf(A.G.state), snap = {}; let nJoined = 0, nSame = 0;
  if (D0) for (const y of Object.keys(D0)) { const R = D0[y]; if (!R || !R.cands) continue; for (const [cid, c] of Object.entries(R.cands)) { if (!c || !c.p) continue; if (L0[cid] && L0[cid].team) { nJoined++; if (L0[cid] === c.p) nSame++; snap[y + '/' + cid] = JSON.stringify(c.p); } } }
  out.opening.joined = nJoined; out.opening.joinedSameObject = nSame; put();
  const a = await DU.run('advance', { save: UA, mode: 'continuous', days: DAYS, report: 'none' }); lu.push([a.ok, a.stopReason || (a.error && a.error.code)]);
  let changed = 0; const exCh = [];
  { const D1 = drOf(A.G.state); for (const [k, s] of Object.entries(snap)) { const [y, cid] = k.split('/'); const c = D1 && D1[y] && D1[y].cands && D1[y].cands[cid]; if (!c || JSON.stringify(c.p) !== s) { changed++; if (exCh.length < 3) exCh.push(k); } } }
  out.after = { alias: aliasScan(A.G.state), dr: h(JSON.parse(JSON.stringify(drOf(A.G.state)))), save: fp(UA), recordChangedAfterOpening: changed, exChanged: exCh, s1dr: (() => { try { return A.ev('typeof S1DR !== "undefined" ? S1DR : null'); } catch (e) { return null; } })() };
  out.logU = lu; put();
  // (P) コマンドごとに読みなおす
  const lp = []; for (let k = 0; k < 40; k++) { x = await new AiDirect({ save: PA, mode: 'continuous', diag: () => {} }).run('offseason', { save: PA, mode: 'continuous', _: ['advance'], until: 'opening' }); lp.push([x.ok, x.stopReason || (x.error && x.error.code)]); if (!x.ok || /opening/.test(String(x.stopReason || ''))) break; }
  out.openingP = fp(PA);
  const b = await new AiDirect({ save: PA, mode: 'continuous', diag: () => {} }).run('advance', { save: PA, mode: 'continuous', days: DAYS, report: 'none' }); lp.push([b.ok, b.stopReason || (b.error && b.error.code)]);
  out.afterP = fp(PA); out.logP = lp;
  out.UvsP = { state: out.after.save.state === out.afterP.state, dr: out.after.save.dr === out.afterP.dr, stateNoDr: out.after.save.stateNoDr === out.afterP.stateNoDr, rng: out.after.save.rng === out.afterP.rng };
  put(); console.log(JSON.stringify({ opening: { shared: out.opening.alias.shared, joined: nJoined, same: nSame }, after: { shared: out.after.alias.shared, changed }, UvsP: out.UvsP })); process.exit(0);
})().catch(e => { console.error(e); out.err = String(e && e.stack || e); put(); process.exit(1); });
