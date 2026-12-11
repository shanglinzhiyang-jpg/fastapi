// 診断：ヒープのスナップショットから、名前が <name> の物への「根からの最短の保持の道」を書く（weak の辺は通らない）。
// node --max-old-space-size=6000 retainers.js <file.heapsnapshot> <name> [道の数]
const fs = require('fs'); const [F, NAME, KS] = process.argv.slice(2); const K = +KS || 3;
const J = JSON.parse(fs.readFileSync(F, 'utf8')); const M = J.snapshot.meta; const NF = M.node_fields.length, EF = M.edge_fields.length;
const nT = M.node_fields.indexOf('type'), nN = M.node_fields.indexOf('name'), nE = M.node_fields.indexOf('edge_count'), nS = M.node_fields.indexOf('self_size');
const eT = M.edge_fields.indexOf('type'), eN = M.edge_fields.indexOf('name_or_index'), eTo = M.edge_fields.indexOf('to_node');
const nodeTypes = M.node_types[nT], edgeTypes = M.edge_types[eT]; const nodes = J.nodes, edges = J.edges, strs = J.strings; const n = nodes.length / NF;
const first = new Int32Array(n + 1); for (let i = 0, e = 0; i < n; i++) { first[i] = e; e += nodes[i * NF + nE] * EF; } first[n] = edges.length;
const WEAK = edgeTypes.indexOf('weak'), SHORT = edgeTypes.indexOf('shortcut');
const name = i => strs[nodes[i * NF + nN]], ntype = i => nodeTypes[nodes[i * NF + nT]];
const ename = e => { const t = edgeTypes[edges[e + eT]], v = edges[e + eN]; return (t === 'element' || t === 'hidden') ? `[${v}]` : String(strs[v]); };
const targets = []; for (let i = 0; i < n; i++) if (name(i) === NAME && ntype(i) === 'object') targets.push(i); console.log('targets', targets.length);
// 道を見つけたら、その道の「文脈の変数（context の辺）」の辺をふさいで、次の道を探す（つかんでいる変数をすべて並べる）
const blocked = new Set(); const tg = targets[0];
for (let round = 0; round < K && tg != null; round++) {
  const parent = new Int32Array(n).fill(-1), pedge = new Int32Array(n).fill(-1); parent[0] = 0; let q = [0];
  while (q.length && parent[tg] === -1) { const nq = []; for (const u of q) for (let e = first[u]; e < first[u + 1]; e += EF) { const t = edges[e + eT]; if (t === WEAK || t === SHORT || blocked.has(e)) continue; const v = edges[e + eTo] / NF; if (parent[v] !== -1) continue; parent[v] = u; pedge[v] = e; nq.push(v); } q = nq; }
  if (parent[tg] === -1) { console.log('no more paths after', round); break; }
  const p = [], es = []; for (let v = tg; v !== 0; v = parent[v]) { es.push(pedge[v]); p.push(`${ntype(parent[v])}:${String(name(parent[v])).slice(0, 60)} --${edgeTypes[edges[pedge[v] + eT]]}:${ename(pedge[v]).slice(0, 60)}--> ${ntype(v)}:${String(name(v)).slice(0, 40)}`); }
  console.log('PATH ' + (round + 1) + ' (' + p.length + ')'); for (const x of p.slice().reverse()) console.log('  ' + x);
  const ctxE = es.find(e => edgeTypes[edges[e + eT]] === 'context'); blocked.add(ctxE != null ? ctxE : es[1] != null ? es[1] : es[0]);
}
process.exit(0);
