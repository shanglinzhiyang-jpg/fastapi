// CI4 第1段：試験の台帳（CI4_TEST_LEDGER.tsv、512 項目）に、第1段の結果を書く。2026-12-06。結果の JSON を読むだけ（ゲームは動かさない）。
// 計画（CI4_第1段_…_計画と合格基準.md）3章の表の「CI」の列で、試験 → 台帳の項目を対応づける。決め方は計画 3.2 のとおり：
//   済＝対応する試験がすべて合格し、本物の記録でも不一致が 0。未＝試験が不合格、または検査は動くが本物の記録に不一致がある（1035 の文が原因なら、そう書く）、
//   または計画で「一部」とした項目。未確認＝試験していない・結果が無い・試験の一部が未確認。第1段で行わない項目は「未対応」のまま。
// node ci4_ledger.js <plan.md> <ledger.tsv(in)> <resultsDir> <ledger.tsv(out)> <版の名前> [summary.json]
'use strict';
const fs = require('fs'), path = require('path');
const [planF, ledIn, RD, ledOut, ver, sumF] = process.argv.slice(2);
const rd = f => { try { return JSON.parse(fs.readFileSync(path.join(RD, f), 'utf8')); } catch (e) { return null; } };
const arr = j => Array.isArray(j) ? j : (j && (j.checks || j.R)) || [];
// 結果のファイル（ci4_final.sh・ci4_final2.sh・ci4_k6.sh・k5 の出力の名前）
const FILES = ['k1.json', 'k2.json', 'k34.json', 'k5.json', 'real.json', 'fix.json', 'ui.json', 'memo2_real.json', 'k6.json'];
const checks = []; for (const f of FILES) for (const c of arr(rd(f))) checks.push({ ...c, file: f });
const fix = rd('fix.json') || {};
// 計画の表から、試験 ID → CI の一覧
const plan = fs.readFileSync(planF, 'utf8'), map = [];
for (const line of plan.split('\n')) { const m = line.match(/^\|\s*([KCUP]\d?-[a-z0-9]+(?:\s*\/\s*C\d-[a-z])?|[KCUP]-\d|C\d-[a-z]〜[a-z]|C\d-[a-z]・[a-z])\s*\|/); if (!m) continue;
  const cells = line.split('|').map(s => s.trim()); const last = cells[cells.length - 2] || ''; const ids = (last.match(/CI-\d{3}|\b\d{3}\b/g) || []).map(x => x.startsWith('CI-') ? x : 'CI-' + x);
  if (!/CI-\d{3}/.test(last)) continue; map.push({ test: m[1].replace(/\s+/g, ''), cis: [...new Set(ids)], partial: /一部/.test(last), note: last }); }
const esc = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const statusOf = test => { const re = new RegExp('^' + esc(test) + '\\d?(?=$|[\\s\\[（(])'); const cs = checks.filter(c => re.test(c.id) && c.st !== 'INFO');
  if (!cs.length) return { st: '未確認', why: '結果なし', files: [] };
  const files = [...new Set(cs.map(c => c.file))];
  if (cs.some(c => c.st === 'FAIL')) return { st: '不合格', files, ids: cs.filter(c => c.st === 'FAIL').map(c => c.id) };
  if (cs.some(c => c.st !== 'PASS')) return { st: '未確認', files, ids: cs.filter(c => c.st !== 'PASS').map(c => c.id) };
  return { st: '合格', files, ids: cs.map(c => c.id) }; };
// C6-a は台帳の項目ごと（ci4_fix.js の T・slotT・condT の対応）。本物の記録の不一致：realByCheck（検査の種類ごと）・realCondFails（条件ごと、ci つき）
const C6KIND = { 'CI-264': ['stage.request', 'stage.agreement'], 'CI-265': ['stage.agreement'], 'CI-267': ['stage.manual'], 'CI-270': ['group.dup'], 'CI-271': ['compare'],
  'CI-206': ['text.slots'], 'CI-207': ['text.slots'], 'CI-248': ['text.slots'], 'CI-253': ['text.slots'], 'CI-237': ['cond'], 'CI-239': ['cond'], 'CI-249': ['cond'], 'CI-259': ['cond'], 'CI-260': ['cond'], 'CI-261': ['cond'] };
function c6(ci) { const cs = checks.filter(c => c.file === 'fix.json' && c.id.startsWith('C6-a ' + ci) && /^C6-a CI-\d{3}(\s|$)/.test(c.id));
  if (!cs.length) return { st: '未確認', why: 'fixture の試験の結果なし' };
  if (cs.some(c => c.st === 'FAIL')) return { st: '未', why: 'fixture の試験が不合格：' + cs.filter(c => c.st === 'FAIL').map(c => c.id).join('・') };
  const unv = cs.filter(c => c.st !== 'PASS'); const RB = fix.realByCheck || {}; let realFail = 0, realN = 0;
  for (const k of C6KIND[ci] || []) { if (k === 'cond') { for (const r of fix.realCondFails || []) if (r.ci === ci) { realFail += r.fail; realN += r.n; } } else if (RB[k]) { realFail += RB[k].fail; realN += RB[k].n; } }
  if (realFail > 0) return { st: '未', why: `検査は動く（fixture 合格）。本物の記録で不一致 ${realFail} 件（検査 ${(C6KIND[ci] || []).join('・')}）。原因は 1035 の記録${(C6KIND[ci] || []).includes('stage.manual') ? '（手動・作戦の球に自動の理由が付いている）' : ''}。1035 FINAL は凍結のため直さず、画面と命令で印を付けた` };
  if (unv.length) return { st: '未確認', why: `一部の試験が未確認：${unv.map(c => c.id).join('・')}（本物の記録に例が無い）` };
  return { st: '済', why: `fixture 合格・本物の記録で不一致 0（検査 ${(C6KIND[ci] || []).join('・')}）` }; }
// 台帳の項目ごとにまとめる
const res = {};
const put = (ci, st, test, why, files) => { (res[ci] = res[ci] || []).push({ st, test, why, files: files || [] }); };
for (const m of map) { if (/^C6-a$/.test(m.test)) { for (const ci of m.cis) { const r = c6(ci); put(ci, r.st, 'C6-a', r.why, ['fix.json']); } continue; }
  const s = statusOf(m.test); for (const ci of m.cis) {
    if (s.st === '合格' && m.partial) put(ci, '未', m.test, `${m.test} 合格。ただし計画で「一部」（${m.note.replace(/CI-\d{3}/g, '').replace(/[（）]/g, '').trim()}）`, s.files);
    else put(ci, s.st === '合格' ? '済' : s.st === '不合格' ? '未' : '未確認', m.test, s.st === '合格' ? `${m.test} 合格` : `${m.test} ${s.st}${s.ids ? '：' + s.ids.join('・') : s.why ? '：' + s.why : ''}`, s.files); } }
const rank = { '未': 2, '未確認': 1, '済': 0 };
const lines = fs.readFileSync(ledIn, 'utf8').replace(/\r/g, '').split('\n'); const head = lines[0].split('\t'); const iSt = head.indexOf('状態'), iStage = head.indexOf('段階・版'), iEv = head.indexOf('根拠（試験・ファイル）');
const outL = [lines[0]]; const cnt = { '済': 0, '未': 0, '未確認': 0, '未対応': 0 }; const rows = [];
for (const l of lines.slice(1)) { if (!l.trim()) continue; const c = l.split('\t'); const r = res[c[0]];
  if (r) { const st = r.reduce((a, x) => rank[x.st] > rank[a] ? x.st : a, '済'); c[iSt] = st; c[iStage] = '第1段・' + ver; c[iEv] = r.map(x => `${x.test}：${x.why}${x.files.length ? '（結果/ci4/' + x.files.join('・') + '）' : ''}`).join(' ／ ');
    rows.push({ id: c[0], st, tests: r.map(x => x.test), why: r.map(x => x.why) }); }
  cnt[c[iSt]] = (cnt[c[iSt]] || 0) + 1; outL.push(c.join('\t')); }
fs.writeFileSync(ledOut, outL.join('\n') + '\n');
const S = { ver, total: outL.length - 1, count: cnt, map: map.map(m => ({ test: m.test, cis: m.cis, partial: m.partial })), rows };
if (sumF) fs.writeFileSync(sumF, JSON.stringify(S, null, 1));
console.log(JSON.stringify({ total: S.total, count: cnt })); for (const r of rows) console.log(r.id, r.st, r.tests.join('・'), '|', r.why.join(' ／ ').slice(0, 160));
