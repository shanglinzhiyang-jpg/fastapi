const fs = require('fs'); const F = process.argv[2]; let s = fs.readFileSync(F, 'utf8');
const need = (c, w) => { if (!c) { console.error('FAIL ' + w); process.exit(1); } };
const a1 = "const dropArcAt = N =>";
need(s.split(a1).length === 2, 'dropArcAt');
const add = `// 版4（2026-12-06 測り方の直し M2）：opt.dropMs は、壁の時計から作る名前も比べない（計画 L3 の続き。2回の診断 s3_g4diag.js で、ページを読みなおしてもこの3つだけが変わった）
//   npb.ai1035Arc.id（Date.now() から作る一覧の名前）・npb.ai1035Arc.g[].k2 の先頭の名前（「名前|年/種類/…」の「名前」）・npb.tm.run.startSave と .at（記録を始めた時刻）
//   どれも壁の時計の値で、試合・選手・成績・乱数には入らない。k2 の名前より後ろ（年・日・球団など）は比べる
const dropWall = N => { if (!N || typeof N !== 'object') return N; let o = N; const A = N.ai1035Arc;
  if (A && typeof A === 'object') { const { id, ...ra } = A; o = { ...o, ai1035Arc: { ...ra, g: Array.isArray(A.g) ? A.g.map(e => (e && typeof e === 'object' && typeof e.k2 === 'string') ? { ...e, k2: e.k2.replace(/^[^|]*\\|/, '|') } : e) : A.g } }; }
  const T = N.tm; if (T && typeof T === 'object' && T.run && typeof T.run === 'object') { const { startSave, at, ...rr } = T.run; o = { ...o, tm: { ...T, run: rr } }; }
  return o; };
// 版4（測り方の直し M1b）：opt.inflight＝IndexedDB への保存の途中（st 'saving'・保存を始めてから10秒以内）だった一覧の番号。
//   試合の途中で同期で取った写し（1週間の各日の頭）だけに使い、その番号の st を、保存が終わったときの 'ok' として比べる。
//   保存が終わるのを待ってから取った写しには使わない（待っても 'saving' のまま残った一覧は、試験の比べで「保存が終わらない」として別に数える）
const settleArc = (N, fl) => { const A = N && N.ai1035Arc; if (!fl || !fl.length || !A || !Array.isArray(A.g)) return N; const set = new Set(fl);
  return { ...N, ai1035Arc: { ...A, g: A.g.map((e, i) => (set.has(i) && e && e.st === 'saving') ? { ...e, st: 'ok' } : e) } }; };
`;
s = s.replace(a1, add + a1);
const a2 = "  if (opt && opt.dropMs && st && st.npb) st = { ...st, npb: dropArcAt(st.npb) };";
need(s.includes(a2), 'items dropArcAt');
s = s.replace(a2, a2 + "\n  if (opt && opt.dropMs && st && st.npb) st = { ...st, npb: dropWall(st.npb) };\n  if (opt && opt.inflight && st && st.npb) st = { ...st, npb: settleArc(st.npb, opt.inflight) };");
const a3 = "module.exports = { h, items, diffKeys, deepPaths, sameItems, dropMsKeys, dropArcAt, normMark };";
need(s.includes(a3), 'exports');
s = s.replace(a3, "module.exports = { h, items, diffKeys, deepPaths, sameItems, dropMsKeys, dropArcAt, dropWall, settleArc, normMark };");
fs.writeFileSync(F + '.new', s); console.log('OK');
