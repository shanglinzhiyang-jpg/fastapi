// BASEBALL PHYSICS 1.0 — P4：能力・特殊能力の台帳（どの能力・特殊能力が、物理の打球のどの経路に入るか）
// node bp5_ledger.js <headless> <outDir>
// ・エンジン（headless の engine.js）を「読むだけ」で調べる：①能力・特殊能力の一覧（AB_*・TRAITS・TR_FX）はエンジンの値、
//   ②使われ方は、ソースの文字の検索（打席の計算 buildMatchup・インプレーの結果 fieldContact・1035 の一球の応答 leadResponse・物理の生成と野手の能力の一覧）。
// ・分類（経路）：物理（自前）／写像（接触の質・打球の速さ・飛び・角度・失策・内野安打の出だし）／打球の前（三振・四球：旧方式のまま）／
//   二塁打・三塁打の割合だけ（未対応 P6）／旧経路（番外の本塁打・ソロ専）／打球の外（ほかの処理）。
// ・文字の検索なので、ほかの書き方（変数に入れてから使うなど）は見落とすことがある。見落としを減らすため、どこにも見つからない能力は「打球の計算で見つからない」と書く（隠さない）。
// ・乱数・ゲームの状態は使わない（エンジンを読みこむのは一覧を読むためだけ）。
const path = require('path'), fs = require('fs');
const [hdir, outDir] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8').split('\n');
const H = new DotHeadless({ seed: 1, quiet: true });
const R = H.ev(`(()=>{const o={};o.AB={B:AB_B,P:AB_P,B2:AB_B2,P2:AB_P2,C2:AB_C2,B3:AB_B3,P3:AB_P3};o.ABN=AB_N;o.TRAITS=TRAITS;o.TR_FX=TR_FX;o.BP3_ABK=BP3_ABK;o.TR4_A=typeof TR4_A!=='undefined'?TR4_A:{};o.TR5_A=typeof TR5_A!=='undefined'?TR5_A:{};return JSON.parse(JSON.stringify(o));})()`);
const lineOf = re => src.findIndex(l => re.test(l));
const L = {
  lr0: lineOf(/^function leadResponse\(/), bm0: lineOf(/^\s+function buildMatchup\(/), bmEnd: lineOf(/^\s+if\(forPitch\) return \{k:pK/), fc0: lineOf(/^\s+function fieldContact\(/), fcEnd: lineOf(/^\s+\/\/ 終盤の交代：大差なら/),
  gen0: lineOf(/^function bp2Generate\(/),
};
L.lrEnd = src.findIndex((l, i) => i > L.lr0 && /^function /.test(l)); L.genEnd = src.findIndex((l, i) => i > L.gen0 && /^function /.test(l));
for (const [k, v] of Object.entries(L)) if (v < 0) { console.log('FAIL LEDGER-SRC ソースの区切りが見つからない ' + k); process.exit(1); }
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reOf = k => new RegExp(`'${esc(k)}'|\\.${esc(k)}\\b`);
const lines = (a, b) => src.slice(a, b + 1).map((t, j) => ({ n: a + j + 1, t }));
const REG = { lr: lines(L.lr0, L.lrEnd - 1), bm: lines(L.bm0, L.bmEnd), fc: lines(L.fc0, L.fcEnd - 1), gen: lines(L.gen0, L.genEnd - 1) };
// ---- チームの値（abTeam とそのパッチ・先発の守備力 def）：どの特殊能力が、チームのどの値を動かすか ----
// 区切り：abTeam の本体、「abTeam = function」のパッチ、trOb2Team・tr4Team・tr5Team の本体（波かっこの対応で終わりを決める）、グラブの行（defOf＋7）。
function blockFrom(i) { let d = 0, seen = false; for (let j = i; j < src.length && j < i + 400; j++) { for (const ch of src[j]) { if (ch === '{') { d++; seen = true; } else if (ch === '}') d--; } if (seen && d <= 0) return [i, j]; } return [i, Math.min(src.length - 1, i + 60)]; }
const TEAM_RG = [];
src.forEach((l, i) => { if (/^function abTeam\(|abTeam = function|^function trOb2Team\(|^function tr4Team\(|^function tr5Team\(/.test(l)) TEAM_RG.push(blockFrom(i)); });
const GLOVE_LINES = src.map((l, i) => /hasT\(p, 'glove'\) \? 7/.test(l) ? i : -1).filter(i => i >= 0);
const TEAM_FIELDS = new Set(['cat', 'rng', 'thr', 'ofa', 'posi', 'hnd', 'ldr', 'mood', 'errP', 'lead', 'frm', 'csA', 'blk', 'pop', 'cthr', 'rcv', 'tag', 'bfd', 'calmC', 'scout', 'pkC', 'def']);
const TEAM_OF = {}; // 特殊能力 → { 動かすチームの値: [行] }
const addTF = (k, f, n) => { if (!TEAM_FIELDS.has(f)) return; const o = TEAM_OF[k] || (TEAM_OF[k] = {}); (o[f] || (o[f] = [])).push(n); };
for (const [a0, b0] of TEAM_RG) {
  const vars = {}; // trN(…, 'k') を入れた変数
  for (let j = a0; j <= b0; j++) { const re = /(?:const |let |, ?)(\w+) = trN\([^)]*'(\w+)'\)/g; let m; while ((m = re.exec(src[j]))) vars[m[1]] = m[2]; }
  for (let j = a0; j <= b0; j++) {
    const line = src[j];
    for (const ck of line.split(/(?=\bif \()/)) {
      const lits = []; let m; const reL = /'(\w+)'/g; while ((m = reL.exec(ck))) lits.push([m[1], m.index]);
      for (const v of Object.keys(vars)) { const reV = new RegExp(`\\b${v}\\b`, 'g'); while ((m = reV.exec(ck))) if (ck.slice(m.index + v.length, m.index + v.length + 7) !== ' = trN(') lits.push([vars[v], m.index]); }
      if (!lits.length) continue;
      const set = []; const reS = /\bo\.(\w+)\s*(?:\+=|-=|=(?!=))/g; while ((m = reS.exec(ck))) set.push(m[1]);
      for (const [k, at] of lits) {
        if (!R.TRAITS[k]) continue;
        if (set.length) { for (const f of set) addTF(k, f, j + 1); continue; }
        const before = ck.slice(0, at), reK = /\b(\w+): /g; let last = null; while ((m = reK.exec(before))) if (TEAM_FIELDS.has(m[1])) last = m[1];
        if (last) addTF(k, last, j + 1);
      }
    }
  }
}
for (const tb of ['TR4_A', 'TR5_A']) for (const [k, A] of Object.entries(R[tb] || {})) for (const f of Object.keys((A && A.o) || {})) if (f[0] !== '$') addTF(k, f, tb);
for (const i of GLOVE_LINES) addTF('glove', 'def', i + 1);
// チームの値 → 物理の経路（旧方式でその値を使う所：buildMatchup・fieldContact・安打の進塁）
function chTeam(f) {
  if (/^(rng|thr|ofa|hnd|def)$/.test(f)) return '守備（チームの値→野手の能力）';
  if (/^(cat|errP)$/.test(f)) return '失策';
  if (f === 'posi') return '接触の質(BABIP)';
  if (/^(calmC|scout)$/.test(f)) return '投手(飛び・接触の質)';
  if (/^(ldr|mood)$/.test(f)) return '接触の質(ミート)';
  if (f === 'frm') return '打球の前(三振・四球)';
  return 'チームの値（盗塁・配球・バントなど）';
}
// 行の中身から経路を決める（打席の計算）
function chBm(t) {
  const c = new Set();
  if (/pHR|hrM\b/.test(t)) c.add('飛び');
  if (/babip|babA\b/.test(t)) c.add('接触の質(BABIP)');
  if (/aCon|bCon\b|bcon\b/.test(t)) c.add('接触の質(ミート)');
  if (/aPow|bPow\b|bpow\b/.test(t)) c.add('打球の速さ');
  if (/goA\b/.test(t)) c.add('角度');
  if (/aStf|aCtl|\bstf\b|\bctl\b/.test(t)) c.add('投手(飛び・接触の質)');
  if (/pK\b|kM\b|pBB\b|bbM\b|pHBP\b|hbpM\b|aEye\b/.test(t) && !c.size) c.add('打球の前(三振・四球)');
  return c;
}
function chFc(t) {
  const c = new Set();
  if (/const p3 =|const p2 =/.test(t)) c.add('二塁打・三塁打の割合(未対応P6)');
  if (/owaErr|'ROE'|errP|T\.cat/.test(t)) c.add('失策');
  if (/const go = /.test(t)) c.add('角度');
  if (/ifhCap/.test(t)) c.add('内野安打の出だし');
  if (/inf: draw\(\)/.test(t)) c.add('二塁打・三塁打の割合(未対応P6)');
  return c;
}
function chLr(t) { const c = new Set(); if (/quality=|const quality/.test(t)) c.add('接触の質(1035の配球)'); else if (/o_midhr|o_mishr/.test(t)) c.add('旧経路(番外の本塁打)'); else if (/o_solo/.test(t)) c.add('旧経路(ソロ専)'); else c.add('1035の判断(打球の前)'); return c; }
const NATIVE_GEN = new Set(['con', 'pow', 'bct', 'trajX', 'pull', 'gb']);
const MAPPED = /接触の質|打球の速さ|飛び|角度|失策|内野安打|投手\(|守備（チームの値/;
function classify(k, fx) {
  const ch = new Set(), where = [];
  if (NATIVE_GEN.has(k) && REG.gen.some(x => reOf(k).test(x.t))) { ch.add('物理(打球の生成)'); where.push('bp2Generate'); }
  if ((R.BP3_ABK || []).includes(k)) { ch.add('物理(野手・走者)'); where.push('BP3_ABK'); }
  const re = reOf(k);
  for (const [rg, f] of [['bm', chBm], ['fc', chFc], ['lr', chLr]]) for (const x of REG[rg]) if ((rg === 'lr' ? new RegExp(`'${esc(k)}'`) : re).test(x.t)) { for (const c of f(x.t)) ch.add(c); if (where.length < 8) where.push(rg + ':' + x.n); }
  if (fx) {
    // 効果の値は場面（シーズンの時期など）で変わるもの（getter）があり、読んだときに 0 のことがある。値ではなく欄があるかで見る
    const h = k => fx[k] !== undefined && fx[k] !== null;
    if (h('con') || h('oppCon')) ch.add('接触の質(ミート)'); if (h('pow')) ch.add('打球の速さ'); if (h('hr')) ch.add('飛び'); if (h('babip')) ch.add('接触の質(BABIP)'); if (h('go')) ch.add('角度');
    if (h('stf') || h('ctl')) ch.add('投手(飛び・接触の質)'); if (h('k') || h('bb') || h('eye') || h('hbp')) ch.add('打球の前(三振・四球)'); where.push('TR_FX(' + (fx.s || '') + ')');
  }
  if (TEAM_OF[k]) for (const f of Object.keys(TEAM_OF[k])) { ch.add(chTeam(f)); if (where.length < 10) where.push('team.' + f + ':' + TEAM_OF[k][f][0]); }
  let other = 0; if (!ch.size) { const re2 = new RegExp(`'${esc(k)}'`); for (const l of src) if (re2.test(l)) other++; }
  const C = [...ch];
  let st;
  if (C.some(c => c.startsWith('物理'))) st = '物理（自前）' + (C.some(c => MAPPED.test(c)) ? '＋写像' : '');
  else if (C.some(c => c.startsWith('旧経路'))) st = '旧経路';
  else if (C.some(c => MAPPED.test(c))) st = '写像（P4）';
  else if (C.some(c => c.startsWith('二塁打'))) st = '未対応（P6）';
  else if (C.some(c => c.startsWith('打球の前') || c.startsWith('1035の判断'))) st = '打球の前（旧方式のまま）';
  else if (C.some(c => c.startsWith('チームの値'))) st = '打球の外（ほかの処理）';
  else st = other ? '打球の外（ほかの処理）' : '打球の計算で見つからない';
  return { k, st, ch: C, where, other };
}
const abKeys = [...new Set(Object.values(R.AB).flat().concat(['con', 'pow', 'eye', 'spd', 'arm', 'fld', 'vel', 'brk', 'ctl', 'sta', 'trajX']))];
const rowsA = abKeys.map(k => Object.assign(classify(k, null), { kind: '能力', name: (R.ABN && R.ABN[k]) || k }));
const trKeys = Object.keys(R.TRAITS);
const rowsT = trKeys.map(k => { const t = R.TRAITS[k]; return Object.assign(classify(k, R.TR_FX[k] || null), { kind: '特殊能力', name: (Array.isArray(t) ? t[0] : t && (t.n || t.name)) || k }); });
const all = rowsA.concat(rowsT), cnt = {}; for (const r of all) { const key = r.kind + '：' + r.st; cnt[key] = (cnt[key] || 0) + 1; }
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'ledger.tsv'), ['種類\tキー\t名前\t状態\t経路\t使われている所'].concat(all.map(r => [r.kind, r.k, String(r.name).replace(/\t/g, ' '), r.st, r.ch.join('・'), r.where.join(' ')].join('\t'))).join('\n') + '\n');
const md = ['# 能力・特殊能力の台帳（BASEBALL PHYSICS 1.0 P4）', '', `エンジン：${path.basename(path.resolve(hdir))}/engine.js。能力 ${rowsA.length}・特殊能力 ${rowsT.length}（TR_FX の効果つき ${Object.keys(R.TR_FX).length}）。`, '',
  '作り方：エンジンの一覧（AB_*・TRAITS・TR_FX・TR4_A・TR5_A）と、ソースの文字の検索（buildMatchup・fieldContact・leadResponse・bp2Generate・BP3_ABK・チームの値の abTeam とそのパッチ・先発の守備力）。文字の検索なので見落としはありうる（どこにも見つからない能力は「打球の計算で見つからない」と書いた）。', '',
  '## 状態の数', '', '| 種類：状態 | 数 |', '|---|---|'].concat(Object.keys(cnt).sort().map(k => `| ${k} | ${cnt[k]} |`)).concat(['', '## 状態の意味', '',
  '- 物理（自前）：物理の打球の生成（ミート・パワー・バットコントロール・弾道・引っぱり・投手のゴロ傾向）か、野手・走者の動き（BP3）が直接読む。',
  '- 写像（P4）：旧方式の打席の計算・インプレーの結果に入る分を、tm_O53_99_zzzgmap.js が物理の入力（接触の質・打球の速さ・飛び・角度・失策・内野安打の出だし）へ写す。',
  '- 打球の前（旧方式のまま）：三振・四球・死球・1035 の配球の判断など、打球になる前の判定。physics-v1 でも旧方式のまま（物理は打球だけを決める）。',
  '- 未対応（P6）：二塁打・三塁打の割合だけを決める能力。物理では二塁打・三塁打は打球・野手・走者で決まる。写し方は P6 の校正といっしょに決める。',
  '- 旧経路：番外の本塁打（ど真ん中・芯を外しても被弾）・ソロ専。physics-v1 でも旧方式の結果のまま（物理で決めなおさない）。',
  '- チームの値：特殊能力がチームの値（abTeam の rng・thr・ofa・hnd・cat・posi など、先発の守備力 def）を動かすもの。守備の値は野手の能力へ、cat・エラー癖は失策の倍率へ、posi はミート換算へ写す（tm_O53_99_zzzgmap.js の bpmFldInto・bpmErr）。捕手のリード・盗塁阻止などは打球の外。',
  '- 打球の外（ほかの処理）：盗塁・走塁の判断・守備の記録・疲労・成長・人気など、打球の計算の外で使う（物理とは関係しない）。',
  '- 打球の計算で見つからない：上の検索では使われ方が見つからなかった（ほかの書き方で使われているか、使われていない）。', '',
  '## 一覧', '', '| 種類 | キー | 名前 | 状態 | 経路 |', '|---|---|---|---|---|']).concat(all.map(r => `| ${r.kind} | ${r.k} | ${String(r.name).replace(/\|/g, '／')} | ${r.st} | ${r.ch.join('・') || '—'} |`));
fs.writeFileSync(path.join(outDir, 'LEDGER.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(outDir, 'ledger.json'), JSON.stringify({ src: L, teamRegions: TEAM_RG.map(x => [x[0] + 1, x[1] + 1]), teamOf: TEAM_OF, count: cnt, nAb: rowsA.length, nTr: rowsT.length, nFx: Object.keys(R.TR_FX).length, rows: all }, null, 0));
console.log(JSON.stringify({ src: L, nAb: rowsA.length, nTr: rowsT.length, count: cnt }));
process.exit(0);
