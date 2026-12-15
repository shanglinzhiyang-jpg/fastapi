// 納品133：部品を 1 つ抜いた設定 K−x（x＝modes・stage・laGate）のうち、K の実行でその部品が一度も働かなかった組は、
// K−x を流しても判断がまったく同じになる（コードで確かめた理由は下）。その組は K の結果を K−x の名前で写し（derivedFrom を付ける）、
// 働いた組だけを流す行を出す。写した組のうちいくつかは、実際にも流して同じになることを確かめる（--verify=N）。
//  modes：判断を変えるのは _cmpDecide の ECONOMY の確定（cw が enough:econ）だけ。ENDGAME・ほかのモードは名前だけ。→ K に enough:econ の試合が無ければ同じ。
//  stage：働くのは先読みの中（_cmpLook の two）だけ。→ K に先読みが 1 回も無ければ同じ。
//  laGate：切ると版 3 の _cmpLaNeed。laGate がやめた理由が noModel・hardViolated・last・noNear・noReason・off だけなら、_cmpLaNeed も同じ所で null を返す（同じ検査）。
//          先読みをした・ほかの理由（streak:bestAhead・streak:settled・injury:noDiff・schedule:settled・usage:settled・noValue・budget・memory）でやめた試合があれば流す。
// 使い方: node derive133.js <tn のフォルダ（絶対パス）> <K のラベル> <x> [--verify=N] [--dry] > q.txt（--dry は写さずに数えるだけ）（流す行。HD などは q3w.sh で）
const fs = require('fs'), path = require('path');
const [T, K, X, ...rest] = process.argv.slice(2); const NV = +((rest.find(a => a.startsWith('--verify=')) || '--verify=0').split('=')[1]), DRY = rest.includes('--dry');
const S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad';
const J = { modes: { asc: { modes: false } }, stage: { asc: { stage: false } }, laGate: { asc: { laGate: false } } }[X]; if (!J) { console.error('x は modes・stage・laGate'); process.exit(2); }
const lines = require('child_process').execSync(`node ${S}/c133/probe/mk_tune133.js ${T} 'Q={"searchVersion":5}' 2>/dev/null`).toString().trim().split('\n');
const OK = new Set(['noModel', 'hardViolated', 'last', 'noNear', 'noReason', 'off']);
const out = [], der = []; let n = 0, miss = 0;
for (const l of lines) { const [sv, sp, o] = l.split(' '); const name = path.basename(o).replace('__Q.json', ''); const kf = `${T}/${name}__${K}.json`, xf = `${T}/${name}__${K}-${X}.json`;
  const line = `${sv} ${sp} ${xf} ${JSON.stringify({ searchVersion: 5, searchOptions: J })}`;
  let j; try { j = JSON.parse(fs.readFileSync(kf, 'utf8')); } catch (e) { miss++; continue; } n++;
  const L = j.ledger || []; let acts = false;
  const A = j.asc || {}, laRun = (A.laRun || 0) + L.filter(g => g.asc && typeof g.asc.la === 'string' && g.asc.la.startsWith('run:')).length;
  // modes：ECONOMY の確定（cw が :econ）が 1 試合でもあれば流す。mg（キャンペーン全体の数。作りなおしもふくむ）に ECONOMY があれば、念のため流す
  if (X === 'modes') acts = ((A.mg && A.mg.ECONOMY) || 0) > 0 || L.some(g => g.asc && typeof g.asc.cw === 'string' && g.asc.cw.includes('econ'));
  if (X === 'stage') acts = laRun > 0;
  // laGate：先読みをした、または laSkip（キャンペーン全体の数）に OK 以外の理由がある。'other'（その試合では先読みを考える所まで来なかった）は門を通っていないので同じ
  if (X === 'laGate') acts = laRun > 0 || Object.keys(A.laSkip || {}).some(k => !OK.has(k.replace(/:$/, ''))) || L.some(g => { const a = g.asc && g.asc.la; if (typeof a !== 'string') return true; return a.replace(/^skip:/, '').split(',').some(k => !OK.has(k) && k !== 'other'); });
  if (!j.asc) acts = true;
  if (acts) { out.push(line); continue; }
  der.push({ name, line, E: j.E });
  if (!DRY && !fs.existsSync(xf)) { const c = JSON.parse(JSON.stringify(j)); c.derivedFrom = { label: K, part: X, why: `K（${K}）で ${X} が一度も働かなかった（derive133.js）` }; fs.writeFileSync(xf, JSON.stringify(c)); }
}
// 確かめ：写した組を E の順に並べ、中ほどから N 組（端の重い組・軽すぎる組をさける）を実際に流す（出力は __<K>-<x>__real.json）
const ds = der.slice().sort((a, b) => a.E - b.E), ver = Array.from({ length: Math.min(NV, ds.length) }, (_, k) => ds[Math.floor((k + 1) * ds.length / (NV + 2))]).map(d => d.line.replace(`__${K}-${X}.json`, `__${K}-${X}__real.json`));
console.error(`${K}-${X}: K の結果 ${n} 組（無い ${miss}）・流す ${out.length}・写した ${der.length}・確かめに流す ${ver.length}`);
console.log([...out, ...ver].join('\n')); process.exit(0);
