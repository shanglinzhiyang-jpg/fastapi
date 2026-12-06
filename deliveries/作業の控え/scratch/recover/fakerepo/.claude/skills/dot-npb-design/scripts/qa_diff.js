#!/usr/bin/env node
// dot-npb-design：canvas_qa.js の 2 つの report.json（before と after）を、全部の画面・表示の大きさでくらべる。
// node qa_diff.js <before/report.json> <after/report.json> [--allow allow.json] [--partial 1]
//   出力：測定（画面×大きさ）ごとに、増えた問題（+）と消えた問題（-）、重さ A〜D ごとの件数の増減。
//   終了コード：after で増えた A か B があれば 1（allow.json に理由つきで書いたものは数えない）。
//   before にあって after に無い測定があっても 1（--partial 1 を付けたときは数えない。一部の画面だけ測りなおしたとき用）。
//   allow.json の形：[{"tag":"home_390x844","check":"text_clip","s":"日程","why":"横にすべらせるナビの端（意図）"}]
//     tag・check・s（文字列。無ければ msg の数字を # にした形）で照合する。
// 作業場所のパスは書きこんでいない。ファイルは引数で渡す。
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2); const pos = [], opt = {};
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) { opt[args[i].slice(2)] = args[i + 1]; i++; } else pos.push(args[i]); }
if (pos.length < 2) { console.error('usage: node qa_diff.js <before/report.json> <after/report.json> [--allow allow.json]'); process.exit(2); }
const [A, B] = pos.map(f => JSON.parse(fs.readFileSync(path.resolve(f), 'utf8')));
const allow = opt.allow ? JSON.parse(fs.readFileSync(path.resolve(opt.allow), 'utf8')) : [];
const key = i => i.check + '|' + i.sev + '|' + (i.s || String(i.msg || '').replace(/[0-9.]+/g, '#'));
const allowed = (tag, i) => allow.some(a => a.tag === tag && a.check === i.check && (a.s ? a.s === i.s : true));
const cnt = list => { const c = { A: 0, B: 0, C: 0, D: 0 }; for (const i of list) c[i.sev] = (c[i.sev] || 0) + 1; return c; };
let newAB = 0, missing = 0; const rows = [];
const tags = new Set([...A.results, ...B.results].map(r => r.tag).filter(Boolean));
for (const tag of [...tags].sort()) {
  const ra = A.results.find(r => r.tag === tag), rb = B.results.find(r => r.tag === tag);
  if (!ra || !rb) { if (ra && !opt.partial) missing++; console.log(`== ${tag}: ${ra ? 'after に無い' : 'before に無い'}（くらべない）`); continue; }
  const ia = ra.issues || [], ib = rb.issues || [];
  const ka = new Set(ia.map(key)), kb = new Set(ib.map(key));
  const plus = ib.filter(i => !ka.has(key(i))), minus = ia.filter(i => !kb.has(key(i)));
  const ca = cnt(ia), cb = cnt(ib);
  console.log(`== ${tag}  before A${ca.A}/B${ca.B}/C${ca.C}/D${ca.D} → after A${cb.A}/B${cb.B}/C${cb.C}/D${cb.D}`);
  for (const i of plus) { const ok = allowed(tag, i); if ((i.sev === 'A' || i.sev === 'B') && !ok) newAB++; console.log(`  + ${i.sev} ${i.check} ${String(i.msg).slice(0, 120)}${ok ? '  [許可済み]' : ''}`); }
  for (const i of minus) console.log(`  - ${i.sev} ${i.check} ${String(i.msg).slice(0, 120)}`);
  rows.push({ tag, before: ca, after: cb, plus: plus.length, minus: minus.length });
}
const sum = s => rows.reduce((t, r) => { for (const k of 'ABCD') t[k] += r[s][k] || 0; return t; }, { A: 0, B: 0, C: 0, D: 0 });
const sa = sum('before'), sb = sum('after');
console.log(`TOTAL before A${sa.A}/B${sa.B}/C${sa.C}/D${sa.D} → after A${sb.A}/B${sb.B}/C${sb.C}/D${sb.D}  新しい A・B（許可なし）: ${newAB}  after に無い測定: ${missing}`);
const fail = newAB > 0 || missing > 0;
console.log(fail ? 'QA-DIFF FAIL' : 'QA-DIFF PASS');
process.exit(fail ? 1 : 0);
