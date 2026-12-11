// ヒープの写しの解析：名前ごとの数と、指定した名前の物から根までの持ち主の道筋（弱い参照を除く）
const fs = require('fs'); const [F, TARGET, NS] = process.argv.slice(2); const NSAMPLE = Number(NS || 40);
const J = JSON.parse(fs.readFileSync(F, 'utf8')); const M = J.snapshot.meta, NF = M.node_fields.length, EF = M.edge_fields.length;
const nodes = J.nodes, edges = J.edges, strings = J.strings, ntypes = M.node_types[0], etypes = M.edge_types[0];
const iType = M.node_fields.indexOf('type'), iName = M.node_fields.indexOf('name'), iSelf = M.node_fields.indexOf('self_size'), iEc = M.node_fields.indexOf('edge_count');
const eType = M.edge_fields.indexOf('type'), eName = M.edge_fields.indexOf('name_or_index'), eTo = M.edge_fields.indexOf('to_node');
const N = nodes.length / NF; const firstEdge = new Uint32Array(N + 1); for (let i = 0, e = 0; i < N; i++) { firstEdge[i] = e; e += nodes[i * NF + iEc] * EF; } firstEdge[N] = edges.length;
// 逆向きの辺
const rc = new Uint32Array(N + 1); for (let e = 0; e < edges.length; e += EF) rc[edges[e + eTo] / NF + 1]++; for (let i = 0; i < N; i++) rc[i + 1] += rc[i];
const rFrom = new Uint32Array(edges.length / EF), rEdge = new Uint32Array(edges.length / EF), fill = rc.slice();
for (let i = 0; i < N; i++) for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += EF) { const t = edges[e + eTo] / NF, k = fill[t]++; rFrom[k] = i; rEdge[k] = e; }
const name = i => strings[nodes[i * NF + iName]], type = i => ntypes[nodes[i * NF + iType]];
const ename = e => { const t = etypes[edges[e + eType]]; return t === 'element' || t === 'hidden' ? '[' + edges[e + eName] + ']' : String(strings[edges[e + eName]]); };
// 名前ごとの合計
const agg = new Map(); for (let i = 0; i < N; i++) { const k = type(i) + ':' + name(i); const a = agg.get(k) || [0, 0]; a[0]++; a[1] += nodes[i * NF + iSelf]; agg.set(k, a); }
console.log('top by self size'); for (const [k, a] of [...agg].sort((x, y) => y[1][1] - x[1][1]).slice(0, 25)) console.log((a[1] / 1048576).toFixed(1) + 'MB', a[0], k.slice(0, 100));
// 根からの距離（BFS）で、近い持ち主を選ぶ
const dist = new Int32Array(N).fill(-1); const q = [0]; dist[0] = 0; for (let h = 0; h < q.length; h++) { const i = q[h]; for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += EF) { const et = etypes[edges[e + eType]]; if (et === 'weak') continue; const t = edges[e + eTo] / NF; if (dist[t] < 0) { dist[t] = dist[i] + 1; q.push(t); } } }
const cand = []; for (let i = 0; i < N; i++) if (name(i) === TARGET) cand.push(i);
console.log('targets', TARGET, cand.length);
const paths = new Map(); const step = Math.max(1, Math.floor(cand.length / NSAMPLE));
for (let c = 0; c < cand.length; c += step) { let i = cand[c], p = []; for (let d = 0; d < 40 && i !== 0; d++) { let best = -1, be = -1; for (let k = rc[i]; k < rc[i + 1]; k++) { const f = rFrom[k], e = rEdge[k]; if (etypes[edges[e + eType]] === 'weak') continue; if (dist[f] >= 0 && (best < 0 || dist[f] < dist[best])) { best = f; be = e; } } if (best < 0) { p.push('(no retainer)'); break; } p.push(`${type(best)}:${String(name(best)).slice(0, 40)}.${ename(be)}`); i = best; }
  const key = p.slice().reverse().slice(0, 14).join(' > '); paths.set(key, (paths.get(key) || 0) + 1); }
for (const [k, v] of [...paths].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(v, k);
process.exit(0);
