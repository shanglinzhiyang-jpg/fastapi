#!/usr/bin/env node
'use strict';
// S1（修正版 S1：保存・再開の再現性）の判定の道具。2026-12-06 作りなおし（前の道具はディスクの初期化で消えた）。
// ・読むのは、結果の JSON・ログ（work/s1/t・out/r99・out/r98 など）、組み立ての manifest、モジュールの文字（実行しない）だけ。
//   ゲーム・ヘッドレス・ブラウザは読みこまない。
// ・基準は S1_PLAN.md の3章（Z-1〜Z-12・B-0〜B-6・S-1〜S-6）と4章（キャッシュの方式の決め方）のまま。変えない・ゆるめない。
// ・結果のファイルが無いとき、ファイルに欄が無いときは「未確認（結果なし）」。PASS を推測しない。
// ・書くもの：画面に1行ずつ（PASS／FAIL／INFO／未確認（結果なし）・ID・理由・値）、work/s1/S1_JUDGE.json、work/s1/s1_judge.out
// node s1_judge.js     （環境変数 S1_SCRATCH でスクラッチの場所を変えられる。道具を試すときだけ使う）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const S = process.env.S1_SCRATCH || '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad';
const W = path.join(S, 'work', 's1'), T = path.join(W, 't'), R99 = path.join(S, 'out', 'r99'), R98 = path.join(S, 'out', 'r98');
const OUTJ = path.join(W, 'S1_JUDGE.json'), OUTT = path.join(W, 's1_judge.out');
const MAXB = 200 * 1024 * 1024; // これより大きい結果のファイルは読まない（メモリを守る）
const MODES = ['legacy', 'shadow', 'physics-v1'], MK = m => m.split('-')[0], SFX = { legacy: '', shadow: '_sh', 'physics-v1': '_ph' };
const FP4 = ['state', 'rng', 'clock', 'plog'];
// 今回の試験が始まった印（これより古い結果のファイルは使わない）
const MARK = { t: path.join(T, 's1all_inputs.log'), z9: path.join(T, 'z9', 'inputs.log'), r99: path.join(R99, 'inputs_check.log') };

// ---------- 書き出し ----------
const OUT = [], CH = [];
const say = s => { OUT.push(s); process.stdout.write(s + '\n'); };
const J = v => { try { const s = JSON.stringify(v); return s === undefined ? '' : s; } catch (e) { return String(v); } };
function C(id, st, d, v) {
  CH.push({ id, st, d, v: v === undefined ? null : v });
  const lab = st === '未確認' ? '未確認（結果なし）' : st;
  let s = v === undefined || v === null ? '' : J(v); if (s.length > 420) s = s.slice(0, 420) + '…';
  say(`${lab} ${id}  ${d}${s ? '  ' + s : ''}`);
}
const safe = (id, fn) => { try { fn(); } catch (e) { C(id, '未確認', '判定の道具の中でエラー：' + String(e && e.message || e).slice(0, 200)); } };
function agg(a) { a = a.filter(Boolean); if (!a.length) return '未確認'; if (a.includes('FAIL')) return 'FAIL'; if (a.includes('未確認')) return '未確認'; if (a.every(x => x === 'INFO')) return 'INFO'; return 'PASS'; }
const r4 = x => typeof x === 'number' && isFinite(x) ? Math.round(x * 10000) / 10000 : x;
const pct = (a, b) => typeof a === 'number' && typeof b === 'number' && b ? Math.round((a - b) / b * 100000) / 1000 : null; // %（小数3けた）
const OR = (a, b) => (a === true || b === true) ? true : (a === false && b === false) ? false : null;
const AND = (a, b) => (a === false || b === false) ? false : (a === true && b === true) ? true : null;

// ---------- ファイル ----------
const st = f => { try { return fs.statSync(f); } catch (e) { return null; } };
const stale = (f, mark) => { const a = st(f), b = mark && st(mark); return !!(a && b && a.mtimeMs + 1000 < b.mtimeMs); };
function rj(f, mark) {
  const s = st(f); if (!s) return { ok: false, why: 'ファイルが無い' };
  if (s.size > MAXB) return { ok: false, why: `大きすぎるので読まない（${s.size} バイト）` };
  if (mark && stale(f, mark)) return { ok: false, why: '今回の試験より前のファイル（使わない）' };
  try { return { ok: true, j: JSON.parse(fs.readFileSync(f, 'utf8')), size: s.size, mtime: s.mtime }; }
  catch (e) { return { ok: false, why: '読めない（書きこみの途中かもしれない）' }; }
}
function rlog(f, mark) {
  const s = st(f); if (!s) return { exists: false, exit: null, txt: '', last: '' };
  let txt;
  if (s.size > 20e6) { const fd = fs.openSync(f, 'r'), b = Buffer.alloc(1e6); fs.readSync(fd, b, 0, 1e6, s.size - 1e6); fs.closeSync(fd); txt = b.toString('utf8'); }
  else txt = fs.readFileSync(f, 'utf8');
  const L = txt.split('\n').filter(x => x.trim()); let exit = null;
  for (let i = L.length - 1; i >= 0; i--) { const m = /^EXIT\s+(-?\d+)$/.exec(L[i].trim()); if (m) { exit = +m[1]; break; } }
  return { exists: true, exit, txt, last: L.length ? L[L.length - 1] : '', stale: mark ? stale(f, mark) : false };
}
function runSt(name, dir, mark) {
  const L = rlog(path.join(dir || T, name + '.log'), mark || MARK.t);
  if (!L.exists) return 'なし'; if (L.stale) return '古いログ';
  if (L.exit === null) return /heavy\.sh: .*待つ/.test(L.last) ? '待ち' : '実行中';
  return 'EXIT ' + L.exit;
}
// 2つの記録（state・乱数・時計・plog など）が同じか。欄が無ければ same=null
function eqF(a, b, keys) {
  if (!a || !b) return { same: null, miss: ['記録そのもの'] };
  const miss = keys.filter(k => a[k] === undefined || b[k] === undefined); if (miss.length) return { same: null, miss };
  const diff = keys.filter(k => J(a[k]) !== J(b[k])); return { same: diff.length === 0, diff };
}
const fpS = x => x ? { state: x.state, rng: x.rng, clock: x.clock, plog: x.plog } : null;
const eqWord = (e, okWord) => e.same === null ? `欄が無い：${e.miss.join('・')}` : e.same ? okWord : `ちがう：${e.diff.join('・')}`;
const eqSt = e => e.same === null ? '未確認' : e.same ? 'PASS' : 'FAIL';
const logsOk = L => Array.isArray(L) && L.length > 0 && L.every(l => Array.isArray(l) && l[0] === true);
const reachedOpening = L => Array.isArray(L) && L.some(l => Array.isArray(l) && /opening/.test(String(l[1])));
const normSt = v => { if (v === true) return 'PASS'; if (v === false) return 'FAIL'; if (typeof v === 'string') { const u = v.toUpperCase(); for (const k of ['PASS', 'FAIL', 'INFO']) if (u.startsWith(k)) return k; } return null; };
const toolNote = (rec, s) => rec && (s === 'PASS' || s === 'FAIL') && (rec.st === 'PASS' || rec.st === 'FAIL') && rec.st !== s ? `（道具の判定は ${rec.st}。食いちがい）` : '';

say(`S1 の判定（読むだけ）  ${new Date().toISOString()}  スクラッチ：${S}`);
say('基準：work/s1/S1_PLAN.md の3章・4章（変えていない）。結果が無いものは「未確認（結果なし）」。');

// ---------- 進み具合 ----------
// s1all.sh の試験の名前（2026-12-06 23時の台本どおり。$T/<名前>.log の最後の行が EXIT <コード>）
const S1RUNS = ['base_leg', 'base_sh', 'base_ph', 'z7_a', 'dr_140', 'dr_141b', 'dr_141a', 'dr_141', 'dr_141_sh', 'dr_141_ph', 'z7_ph', 'b4', 'b6_140', 'b6_141b', 'b6_141',
  'dr_140_sh', 'dr_141b_sh', 'dr_140_ph', 'dr_141b_ph', 'same_hl_141_140',
  'zh_legacy', 'zh_shadow', 'zh_physics', 'zh_old',
  'st_140_leg', 'st_141a_leg', 'st_141a_ph', 'st_141a_sh', 'st_140_ph', 'st_140_sh',
  'st3_141_legacy_r1', 'st3_141_shadow_r1', 'st3_141_physics_r1', 'st3_141_legacy_r2', 'st3_141_shadow_r2', 'st3_141_physics_r2', 'z11_season',
  'm_P0', 'm_P1', 'm_P2', 'm_P3', 'eq10_141', 't_P0_1', 't_P1_1', 't_P2_1', 't_P0_2', 't_P1_2', 't_P2_2'];
const Z9RUNS = ['O57w_leg_none', 'O57w_leg_ui', 'O57w_leg_old', 'O57w_ph_none', 'O57w_ph_ui', 'O57w_ph_old', 'O57v_leg_none', 'O57v_leg_old'];
const PROG = {};
{
  const cnt = {}; for (const n of S1RUNS) { const s = runSt(n); PROG[n] = s; const k = s.startsWith('EXIT') ? (s === 'EXIT 0' ? '終わった（EXIT 0）' : '止まった（EXIT≠0）') : s; cnt[k] = (cnt[k] || 0) + 1; }
  let z9txt = ''; try { z9txt = fs.readFileSync(path.join(T, 'z9', 'z9.out'), 'utf8'); } catch (e) { }
  let z9done = 0; for (const n of Z9RUNS) { const m = new RegExp('^EXIT z9_' + n + ' (\\d+)', 'm').exec(z9txt); PROG['z9/' + n] = m ? 'EXIT ' + m[1] : (st(path.join(T, 'z9', n + '.out')) ? '実行中' : 'なし'); if (m) z9done++; }
  say(`進み具合（s1all.sh の ${S1RUNS.length} 本）：${Object.entries(cnt).map(([k, v]) => k + ' ' + v).join('・')}。Z-9 のブラウザ ${z9done}/${Z9RUNS.length} 本。`);
  const bad = S1RUNS.filter(n => /^EXIT /.test(PROG[n]) && PROG[n] !== 'EXIT 0'); if (bad.length) say(`  EXIT≠0：${bad.map(n => n + '（' + PROG[n] + '）').join('・')}`);
}

// =====================================================================
// S1-A（zoneHot）：Z-1〜Z-12
// =====================================================================
const ZH = {}; for (const m of MODES) ZH[m] = rj(path.join(T, `zh_${MK(m)}.json`), MARK.t);
const zrec = (m, id) => { const r = ZH[m]; if (!r.ok || !Array.isArray(r.j)) return null; return r.j.find(x => x && x.id === id) || null; };
const zhWhy = m => { const r = ZH[m], n = `zh_${MK(m)}`; return r.ok ? `${n}.json にまだ無い（${PROG[n]}）` : `${n}.json：${r.why}（${PROG[n]}）`; };
const Z5VARS = [['clear', 1], ['clear', 10], ['clear', 100], ['clear', 3000], ['lru', 1], ['lru', 10], ['lru', 100], ['lru', 3000]];
const Z5ST = {}; // 方式ごとの Z-5 の結果（4章で使う）
const ZON = {};  // Z-2 の「キャッシュあり」の記録（Z-3 で使う）、ZREF：正本
const ZREF = {};

safe('Z-1', () => {
  const occ = []; for (const m of MODES) { const r = zrec(m, 'Z-1'); if (r) occ.push({ run: 'zh_' + MK(m), n: r.v && r.v.n, bad: r.v && r.v.bad, ex: r.v && r.v.ex, tool: r.st }); }
  if (!occ.length) return C('Z-1', '未確認', `純粋さ：zh_*.json に Z-1 がまだ無い（${MODES.map(m => 'zh_' + MK(m) + ' ' + PROG['zh_' + MK(m)]).join('・')}）`);
  const parts = occ.map(o => typeof o.n === 'number' && typeof o.bad === 'number' ? (o.n > 0 && o.bad === 0 ? 'PASS' : 'FAIL') : '未確認');
  const s = agg(parts);
  C('Z-1', s, `純粋さ：キャッシュの値＝正本の計算（ビット単位）。${s === 'PASS' ? '全部の組で同じ' : s === 'FAIL' ? 'ちがう値の組がある' : '欄（n・bad）が無い'}（${occ.length} 回分）`, occ.map(o => ({ run: o.run, n: o.n, bad: o.bad, ex: o.ex })));
});

for (const m of MODES) {
  safe(`Z-2[${m}]`, () => {
    const r = zrec(m, `Z-2[${m}]`); if (!r) return C(`Z-2[${m}]`, '未確認', `キャッシュなし（正本）とあり：${zhWhy(m)}`);
    const ref = r.v && r.v.ref, on = r.v && r.v.on; ZREF[m] = ref; ZON[m] = on;
    const e = eqF(ref, on, FP4), days = +((/(\d+)日/.exec(r.d || '') || [])[1]);
    const valid = ref && on && ref.zs && on.zs && ref.zs.off === true && on.zs.off === false;
    let s = eqSt(e), d = eqWord(e, 'state・乱数・時計・plog が全部同じ');
    if (s !== 'FAIL' && !valid) { s = '未確認'; d += '。つまみ（zs.off）が効いたかが記録から分からない'; }
    if (s !== 'FAIL' && days !== 30) { s = '未確認'; d += `。日数が 30 ではない（${days}）`; }
    C(`Z-2[${m}]`, s, `キャッシュなし（正本）とあり（${days}日）：${d}${toolNote(r, s)}`, { ref: fpS(ref), on: fpS(on), hit: on && on.zs && on.zs.hit, calls: on && on.zs && on.zs.calls });
  });
  safe(`Z-3[${m}]`, () => {
    const on = ZON[m]; const parts = [];
    for (const vn of ['every7', 'every997', 'day']) {
      const r = zrec(m, `Z-3[${m}] ${vn}`); if (!r) { parts.push({ vn, st: '未確認', why: 'まだ無い' }); continue; }
      const x = r.v && r.v.x; let e;
      if (on) e = eqF(on, x, FP4); else e = typeof (r.v && r.v.sameAsOn) === 'boolean' ? { same: r.v.sameAsOn, diff: ['（道具の sameAsOn）'], miss: [] } : { same: null, miss: ['Z-2 のあり'] };
      parts.push({ vn, st: eqSt(e), why: eqWord(e, 'Z-2 のありと同じ'), x: fpS(x) });
    }
    const s = agg(parts.map(p => p.st));
    C(`Z-3[${m}]`, s, `任意の時点で全部消す（7回ごと＝打席の前の間隔・997回ごと＝試合の途中・毎日の初め＝試合の前）：Z-2 のありと${s === 'PASS' ? '全部同じ' : s === 'FAIL' ? 'ちがう回がある' : '比べられない回がある（' + zhWhy(m) + '）'}`, parts.map(p => ({ v: p.vn, st: p.st, why: p.why })));
  });
  safe(`Z-4[${m}]`, () => {
    const ref = ZREF[m]; const parts = [];
    for (const vn of ['prewarm-fwd', 'prewarm-rev', 'prewarm-old']) {
      const r = zrec(m, `Z-4[${m}] ${vn}`); if (!r) { parts.push({ vn, st: '未確認', why: 'まだ無い' }); continue; }
      const x = r.v && r.v.x, e = ref ? eqF(ref, x, FP4) : { same: null, miss: ['Z-2 の正本'] };
      parts.push({ vn, st: eqSt(e), why: eqWord(e, '正本と同じ'), sameAsOn: r.v && r.v.sameAsOn });
    }
    const s = agg(parts.map(p => p.st));
    C(`Z-4[${m}]`, s, `作る順を変える（開始前に全選手の値を 順・逆順・少し前の能力 で先に作る）：${s === 'PASS' ? '全部 正本と同じ' : s === 'FAIL' ? 'ちがう回がある' : '比べられない回がある（' + zhWhy(m) + '）'}。画面の呼び方（lvZoneHotOf）は Z-9 のブラウザで見る`, parts.map(p => ({ v: p.vn, st: p.st, why: p.why })));
  });
  safe(`Z-5[${m}]`, () => {
    const ref = ZREF[m]; const parts = [];
    for (const [mo, cap] of Z5VARS) {
      const vn = mo + cap, r = zrec(m, `Z-5[${m}] ${vn}`); if (!r) { parts.push({ vn, mo, st: '未確認', why: 'まだ無い' }); continue; }
      const x = r.v && r.v.x, z = x && x.zs, e = ref ? eqF(ref, x, FP4) : { same: null, miss: ['Z-2 の正本'] };
      let s = eqSt(e), why = eqWord(e, '正本と同じ');
      const setOk = z && z.cap === cap && z.mode === mo && z.off === false;
      const reached = z ? (Number(z.purge) || 0) + (Number(z.evict) || 0) > 0 : null;
      if (s !== 'FAIL' && !setOk) { s = '未確認'; why += '・上限と方式の設定が記録と合わない（zs）'; }
      if (s !== 'FAIL' && cap <= 100 && !reached) { s = '未確認'; why += '・上限に届いた記録（purge・evict）が無い'; }
      parts.push({ vn, mo, st: s, why, peak: z && z.peak, purge: z && z.purge, evict: z && z.evict });
    }
    const n3 = zrec(m, `Z-5[${m}] none3000`); let p3 = null;
    if (n3) { const e = ref ? eqF(ref, n3.v && n3.v.x, FP4) : { same: null, miss: ['正本'] }; p3 = { st: eqSt(e), peak: n3.v && n3.v.x && n3.v.x.zs && n3.v.x.zs.peak }; }
    Z5ST[m] = { clear: agg(parts.filter(p => p.mo === 'clear').map(p => p.st)), lru: agg(parts.filter(p => p.mo === 'lru').map(p => p.st)) };
    const s = agg(parts.map(p => p.st));
    C(`Z-5[${m}]`, s, `容量の上限（1・10・100・3000）×（全件削除・LRU）：${s === 'PASS' ? '全部 正本と同じ' : s === 'FAIL' ? 'ちがう回がある' : '比べられない回がある（' + zhWhy(m) + '）'}。参考の上限なし（P3）：${p3 ? p3.st : 'まだ無い'}`, { parts: parts.map(p => [p.vn, p.st, p.peak, p.purge, p.evict, p.st === 'PASS' ? '' : p.why]), none3000: p3 });
  });
  safe(`Z-6[${m}]`, () => {
    const r = zrec(m, `Z-6[${m}]`); if (!r) return C(`Z-6[${m}]`, '未確認', `能力の変化：${zhWhy(m)}`);
    const v = r.v || {}, e1 = eqF(v.m0, v.m1, FP4), e2 = eqF(v.m0, v.m2, FP4), ck = v.m1 && v.m1.check;
    const ckSt = ck && typeof ck.bad === 'number' && typeof ck.n === 'number' ? (ck.n > 0 && ck.bad === 0 ? 'PASS' : 'FAIL') : '未確認';
    const s = agg([eqSt(e1), eqSt(e2), ckSt]);
    C(`Z-6[${m}]`, s, `シーズンの途中で pow・con を変える：キャッシュなし・あり・先に作る＋消す が ${eqWord(e1, '同じ')}／${eqWord(e2, '同じ')}。変えたあとの値＝新しい能力の正本：${ck ? `${ck.n} 人中 ちがう ${ck.bad}` : '記録なし'}${toolNote(r, s)}`, { m0: fpS(v.m0), m1: fpS(v.m1), m2: fpS(v.m2), check: ck });
  });
}

// Z-7：年度の更新（オフ → 開幕 → 2日）を off とありで
function z7(file, label, ver) {
  const id = `Z-7[${label}]`, r = rj(path.join(T, file + '.json'), MARK.t);
  if (!r.ok) return C(id, '未確認', `年度の更新（${ver}）：${file}.json：${r.why}（${PROG[file]}）`);
  const o = r.j; if (!o.runs || !o.runs.off || !o.runs.on || !o.runs.off.fp || !o.runs.on.fp) return C(id, '未確認', `年度の更新（${ver}）：まだ途中（${PROG[file]}）${o.err ? '。道具のエラー：' + String(o.err).slice(0, 160) : ''}`);
  const a = o.runs.off, b = o.runs.on, e = eqF(a.fp, b.fp, FP4);
  const lg = logsOk(a.log) && logsOk(b.log), op = reachedOpening(a.log) && reachedOpening(b.log);
  const valid = a.sameEngine === true && b.sameEngine === true && a.zs && a.zs.off === true && b.zs && b.zs.off === false;
  let s = eqSt(e), d = eqWord(e, 'state・乱数・時計・plog が全部同じ');
  if (!lg) { s = 'FAIL'; d += '・命令がエラーで止まった'; }
  else if (s !== 'FAIL' && !op) { s = '未確認'; d += '・開幕まで進んだ記録が無い'; }
  if (s !== 'FAIL' && !valid) { s = '未確認'; d += '・つまみ（off）か常駐のエンジンが保てたかが分からない'; }
  C(id, s, `年度の更新（${ver}・${path.basename(o.hdir || '?')}・オフ→開幕→${o.days}日）を キャッシュなし と あり で：${d}`, { off: fpS(a.fp), on: fpS(b.fp), y: [a.fp.y, b.fp.y], hitOn: b.zs && b.zs.hit });
}
safe('Z-7[legacy]', () => z7('z7_a', 'legacy', 'S1A'));
safe('Z-7[physics-v1]', () => z7('z7_ph', 'physics-v1', 'S1'));

// s1_dr.js の結果（Z-8・B-0〜B-3・B-5・S-1）
const DR = {}; const dr = n => (DR[n] = DR[n] || rj(path.join(T, n + '.json'), MARK.t));
const drDone = o => !!(o && o.after && o.after.save && o.afterP);
const drWhy = n => { const r = dr(n); if (!r.ok) return `${n}.json：${r.why}（${PROG[n]}）`; return `${n}.json：まだ途中（${PROG[n]}）${r.j.err ? '。道具のエラー：' + String(r.j.err).slice(0, 160) : ''}`; };

safe('Z-8', () => {
  const n = 'dr_141a', r = dr(n); if (!r.ok || !drDone(r.j)) return C('Z-8', '未確認', `常駐とセーブ再開（S1A）：${drWhy(n)}`);
  const o = r.j, e = eqF(o.after.save, o.afterP, ['plog', 'rng', 'clock', 'stateNoDr', 'y']);
  const lg = logsOk(o.logU) && logsOk(o.logP), op = reachedOpening(o.logU) && reachedOpening(o.logP);
  let s = eqSt(e), d = eqWord(e, '試合の記録・乱数・時計・ドラフトの記録を除いた state（成績をふくむ）が同じ');
  if (!lg) { s = 'FAIL'; d += '・命令がエラーで止まった'; } else if (s !== 'FAIL' && !op) { s = '未確認'; d += '・開幕まで進んだ記録が無い'; }
  const fullSame = o.after.save.state === o.afterP.state;
  C('Z-8', s, `常駐（U）とコマンドごとの読みなおし（P）、年度の更新をまたぐ（S1A・${path.basename(o.hdir || '?')}）：${d}。state の全体は${fullSame ? '同じ' : 'ちがう（ドラフトの記録の p・later の分。S1-B で直す分）'}`, { U: { ...fpS(o.after.save), stateNoDr: o.after.save.stateNoDr }, P: { ...fpS(o.afterP), stateNoDr: o.afterP.stateNoDr } });
});

// Z-9（ブラウザ）：t/z9/<名前>.out の最後の行
function z9out(n) {
  const f = path.join(T, 'z9', n + '.out'); if (!st(f)) return { miss: 'ファイルが無い' }; if (stale(f, MARK.z9)) return { miss: '今回より前のファイル' };
  const L = fs.readFileSync(f, 'utf8').trim().split('\n'); try { const o = JSON.parse(L[L.length - 1]); return o && o.hash ? o : { miss: '結果の行が無い' }; } catch (e) { return { miss: '結果の行が無い（途中か失敗）' }; }
}
for (const [k, m] of [['leg', 'legacy'], ['ph', 'physics-v1']]) safe(`Z-9[${m}]`, () => {
  const xs = ['none', 'ui', 'old'].map(p => ({ p, o: z9out(`O57w_${k}_${p}`) }));
  const miss = xs.filter(x => x.o.miss); if (miss.length) return C(`Z-9[${m}]`, '未確認', `画面が先に呼ぶ／呼ばない（ブラウザ・O57w）：${miss.map(x => `O57w_${k}_${x.p}.out ${x.o.miss}（${PROG['z9/O57w_' + k + '_' + x.p]}）`).join('・')}`);
  const o = xs.map(x => x.o), errs = o.reduce((n, x) => n + (Array.isArray(x.errors) ? x.errors.length : 0), 0);
  const sameH = o.every(x => x.hash === o[0].hash), sameS = o.every(x => J(x.simRandPerDay) === J(o[0].simRandPerDay)), pre = o[1].nPre > 0 && o[2].nPre > 0;
  let s = sameH && sameS && errs === 0 && pre ? 'PASS' : 'FAIL';
  const d = `${sameH ? '状態のハッシュが同じ' : '状態のハッシュがちがう'}・${sameS ? 'simRandPerDay が同じ' : 'simRandPerDay がちがう'}${errs ? `・画面のエラー ${errs} 件` : ''}${pre ? '' : '・先に呼んだ数（nPre）が 0'}`;
  let note = ''; const zj = rj(path.join(T, 'z9', 'z9.json'), MARK.z9); if (zj.ok && Array.isArray(zj.j.checks)) { const c = zj.j.checks.find(x => x.id === `Z-9[${m}]`); if (c && c.st !== s) note = `（z9.json の判定は ${c.st}。食いちがい）`; }
  C(`Z-9[${m}]`, s, `画面が先に呼ぶ（ui・old）／呼ばない（none）で${o[0].days}日（ブラウザ・O57w）：${d}${note}`, o.map(x => ({ pre: x.pre, nPre: x.nPre, hash: x.hash, sim: x.simRandPerDay, err: Array.isArray(x.errors) ? x.errors.length : null })));
});
safe('Z-9参考[O57v]', () => {
  const o = ['none', 'old'].map(p => z9out(`O57v_leg_${p}`)); if (o.some(x => x.miss)) return C('Z-9参考[O57v]', '未確認', `直す前の版（合否なし）：${o.map((x, i) => x.miss ? ['none', 'old'][i] + ' ' + x.miss : '').filter(Boolean).join('・')}`);
  C('Z-9参考[O57v]', 'INFO', `直す前の版 O57v で none と old（合否なし）：ハッシュが${o[0].hash === o[1].hash ? '同じ' : 'ちがう（直す前は、画面が古い能力で先に作ると結果が変わる）'}`, o.map(x => ({ pre: x.pre, nPre: x.nPre, hash: x.hash, sim: x.simRandPerDay })));
});

// Z-10：組み立ての検査（manifest の guards）
const MAN = v => rj(path.join(S, 'root90', 'var', v, 'out', 'manifest.O53.json'));
safe('Z-10', () => {
  const base = MAN('O57v'); if (!base.ok || !base.j.guards) return C('Z-10', '未確認', `O57v の manifest：${base.ok ? 'guards が無い' : base.why}`);
  const B = base.j.guards, rows = [], parts = [];
  for (const v of ['O57wa', 'O57wb', 'O57w']) {
    const m = MAN(v); if (!m.ok || !m.j.guards) { rows.push([v, m.ok ? 'guards なし' : m.why]); parts.push('未確認'); continue; }
    const g = m.j.guards, ok = g.outside_factory_identical === true && g.final1035_only_det_pow_rewrites === true && typeof g.final1035_sha256 === 'string' && g.final1035_sha256 === B.final1035_sha256;
    let hl = null; const L = rlog(path.join(W, `hlbuild_${v}.log`)); if (L.exists) { const mm = /"sha256"\s*:\s*"([0-9a-f]+)"/.exec(L.txt); hl = mm ? mm[1] === m.j.output_sha256 : null; }
    rows.push([v, ok ? '通る' : '通らない', { outside: g.outside_factory_identical, onlyDetPow: g.final1035_only_det_pow_rewrites, sha1035: String(g.final1035_sha256).slice(0, 16), headless同じHTML: hl }]); parts.push(ok ? 'PASS' : 'FAIL');
  }
  const s = agg(parts);
  C('Z-10', s, `1035 FINAL の区間：O57wa・O57wb・O57w の組み立ての検査（区間の sha256 が O57v と同じ・区間の外の工場の部分が同じ・区間の書きかえは決まった pow の分だけ）：${s === 'PASS' ? '3つとも通る' : s === 'FAIL' ? '通らない版がある' : '読めない manifest がある'}`, { O57v: String(B.final1035_sha256).slice(0, 16), rows });
});

// Z-11：1シーズンのあと、キャッシュの全部の値＝正本
{
  const r = rj(path.join(T, 'z11_season.json'), MARK.t);
  for (const m of MODES) safe(`Z-11[${m}]`, () => {
    const z30 = zrec(m, `Z-11[${m}]`), ref30 = z30 ? { n: z30.v && z30.v.n, bad: z30.v && z30.v.bad } : null;
    if (!r.ok || !Array.isArray(r.j)) return C(`Z-11[${m}]`, '未確認', `1シーズンのあと全部の値を正本と比べる：z11_season.json：${r.ok ? '形がちがう' : r.why}（${PROG.z11_season}）。参考の30日（zh）：${ref30 ? J(ref30) : 'まだ無い'}`);
    const x = r.j.find(q => q && q.id === `Z-11[${m}] 1シーズン`), err = r.j.find(q => q && q.id === 'ERR');
    if (!x) return C(`Z-11[${m}]`, '未確認', `z11_season.json にまだ無い（${PROG.z11_season}）${err ? '。道具のエラー：' + String(err.v).slice(0, 160) : ''}。参考の30日：${ref30 ? J(ref30) : 'まだ無い'}`);
    const v = x.v || {}; const okF = ['n', 'bad', 'done', 'total'].every(k => typeof v[k] === 'number');
    const s = !okF ? '未確認' : (v.n > 0 && v.bad === 0 && v.done > 0 && v.done === v.total ? 'PASS' : 'FAIL');
    C(`Z-11[${m}]`, s, `1シーズン（${v.done}/${v.total} 試合）のあと、キャッシュの全部の値（${v.n} 件）を正本で計算しなおして ちがう ${v.bad} 件${toolNote(x, s)}。参考の30日（zh）：${ref30 ? `${ref30.n} 件中 ちがう ${ref30.bad}` : 'まだ無い'}`, { n: v.n, bad: v.bad, ex: v.ex, done: v.done, total: v.total, peak: v.zs && v.zs.peak });
  });
}

// Z-12：直す前の版（O57v）での確かめ（合否なし）
{
  const r = rj(path.join(T, 'zh_old.json'), MARK.t);
  for (const m of MODES) safe(`Z-12[${m}]`, () => {
    if (!r.ok || !Array.isArray(r.j)) return C(`Z-12[${m}]`, '未確認', `直す前の版（O57v・合否なし）：zh_old.json：${r.ok ? '形がちがう' : r.why}（${PROG.zh_old}）`);
    const vs = ['every7', 'every997', 'day', 'prewarm-fwd', 'prewarm-rev', 'prewarm-old'].map(vn => { const x = r.j.find(q => q && q.id === `Z-12[${m}] ${vn}`); return { vn, have: !!x, sameAsOn: x && x.v ? x.v.sameAsOn : null, x: x && x.v && x.v.x ? fpS(x.v.x) : null }; });
    const have = vs.filter(v => v.have); if (!have.length) return C(`Z-12[${m}]`, '未確認', `zh_old.json にまだ無い（${PROG.zh_old}）`);
    const chg = have.filter(v => v.sameAsOn === false).map(v => v.vn);
    C(`Z-12[${m}]`, have.length < vs.length ? '未確認' : 'INFO', `直す前の版で 消す時点・作る順を変える（合否なし。計画の Z-4・Z-5 のうち、道具は 消す時点 と 作る順 を行う）：キャッシュありと結果がちがう回 ${chg.length}/${have.length}${chg.length ? '（' + chg.join('・') + '）＝直す理由の記録' : ''}${have.length < vs.length ? '。まだ途中' : ''}`, vs.map(v => [v.vn, v.sameAsOn]));
  });
}

// 修正前後の成績の変化（意図した差。合否なし）
function statPair(m, fo, fn, seeds) {
  const id = `成績の変化[${m}]`, a = rj(path.join(T, fo + '.json'), MARK.t), b = rj(path.join(T, fn + '.json'), MARK.t);
  if (!a.ok || !b.ok) return C(id, '未確認', `O57v と S1A の1シーズン（合否なし）：${[!a.ok ? `${fo}.json ${a.why}（${PROG[fo]}）` : '', !b.ok ? `${fn}.json ${b.why}（${PROG[fn]}）` : ''].filter(Boolean).join('・')}`);
  const A = a.j.seeds || [], B = b.j.seeds || [], P = seeds.map(s => [s, A.find(x => x.seed === s), B.find(x => x.seed === s)]).filter(p => p[1] && p[2]);
  if (!P.length) return C(id, '未確認', `同じ種の組がまだ無い（${PROG[fo]}・${PROG[fn]}）`);
  const inc = P.length < seeds.length || A.length < seeds.length, K = ['AVG', 'HR', 'R', 'K', 'BB', 'ERA'], rows = {}, over = [];
  for (const k of K) {
    const o = P.map(p => p[1].stats && p[1].stats[k]), n = P.map(p => p[2].stats && p[2].stats[k]), allO = A.map(x => x.stats && x.stats[k]).filter(x => typeof x === 'number');
    const df = P.map((p, i) => typeof o[i] === 'number' && typeof n[i] === 'number' ? n[i] - o[i] : null);
    const width = seeds.length >= 3 && allO.length >= 3 ? Math.max(...allO) - Math.min(...allO) : null;
    const inside = width === null || df.some(x => x === null) ? null : df.every(x => Math.abs(x) <= width);
    if (inside === false) over.push(k); rows[k] = { O57v: o.map(r4), S1A: n.map(r4), 差: df.map(r4), 種の幅: r4(width), 中: inside };
  }
  let gT = 0, gC = 0; for (const [, x, y] of P) { const g1 = x.games || [], g2 = y.games || []; const L = Math.max(g1.length, g2.length); gT += L; for (let i = 0; i < L; i++) if (g1[i] !== g2[i]) gC++; }
  const dist = key => { const s1 = new Array(13).fill(0), s2 = new Array(13).fill(0); for (const [, x, y] of P) { (x[key] || []).forEach((v, i) => s1[i] += v); (y[key] || []).forEach((v, i) => s2[i] += v); } const t1 = s1.reduce((a, b) => a + b, 0), t2 = s2.reduce((a, b) => a + b, 0); if (!t1 || !t2) return null; return r4(Math.max(...s1.map((v, i) => Math.abs(v / t1 - s2[i] / t2))) * 100); };
  const width = seeds.length >= 3;
  C(id, inc ? '未確認' : 'INFO', `O57v と S1A、${P.map(p => p[0]).join('・')} の種（合否なし）：${width ? (over.length ? `目安（O57v の種の幅）を超えた：${over.join('・')}（原因を調べて書くこと）` : (Object.values(rows).some(r => r.中 === null) ? '目安を比べられない欄がある' : 'リーグの合計の差は目安（O57v の種の幅）の中')) : '種が1つなので幅の目安は出せない（差だけ書く）'}。配球の記録が変わった試合 ${gC}/${gT}（球ごとの記録はハッシュが試合ごとなので、試合の割合）。1035 の要求のコースの割合の差の最大 ${dist('rz')} ポイント・実際のコース ${dist('z')} ポイント（球種は記録なし）${inc ? '。まだ途中' : ''}`, rows);
}
safe('成績の変化[legacy]', () => statPair('legacy', 'st_140_leg', 'st_141a_leg', [41, 42, 43]));
safe('成績の変化[shadow]', () => statPair('shadow', 'st_140_sh', 'st_141a_sh', [41]));
safe('成績の変化[physics-v1]', () => statPair('physics-v1', 'st_140_ph', 'st_141a_ph', [41]));

// 測ること（P0〜P3）と4章（方式の決め方）
function measOf(p) {
  const r = rj(path.join(T, `m_${p}.json`), MARK.t); if (!r.ok) return { ok: false, why: `m_${p}.json：${r.why}（${PROG['m_' + p]}）` };
  const o = r.j, steps = Array.isArray(o.steps) ? o.steps : [], seas = steps.filter(x => x.what === 'season');
  const zz = x => { if (!x || !x.zs) return null; const z = x.zs; return { y: x.y, ms: x.ms, heap: x.heap, peak: z.peak, size: z.size, purge: z.purge, evict: z.evict, calls: z.calls, hit: z.hit, miss: z.miss, hitRate: typeof z.calls === 'number' && z.calls > 0 && typeof z.hit === 'number' ? r4(z.hit / z.calls) : null, mode: z.mode, cap: z.cap, off: z.off }; };
  const done = !!(o.final && typeof o.cacheBytes === 'number' && seas.length === o.seasons);
  return { ok: true, done, err: o.err || null, policy: o.policy, timeOnly: o.timeOnly, seasons: o.seasons, nSeasons: seas.length, s1: zz(seas.find(x => x.s === 0)), sN: zz(seas[seas.length - 1]), cacheBytes: o.cacheBytes, heapEnd: o.heapEnd, saveBytes: o.final && o.final.saveBytes, finalState: o.final && o.final.state, sameEngine: o.sameEngine, dropped: o.stats && o.stats.dropped, run: PROG['m_' + p] };
}
function timeOf(p) {
  const runs = [1, 2].map(k => { const n = `t_${p}_${k}`, r = rj(path.join(T, n + '.json'), MARK.t); if (!r.ok) return { k, ok: false, why: r.why, run: PROG[n] }; const o = r.j, s = (o.steps || []).find(x => x.what === 'season');
    return { k, ok: !!(o.final && s && typeof s.ms === 'number' && o.timeOnly === true), ms: s && s.ms, cacheBytes: o.cacheBytes, err: o.err || null, run: PROG[n] }; });
  const g = runs.filter(x => x.ok); return { runs: runs.map(x => ({ k: x.k, ms: x.ms, cacheBytes: x.cacheBytes, run: x.run, ok: x.ok })), med: g.length === 2 ? (g[0].ms + g[1].ms) / 2 : null };
}
const POLMODE = { P1: 'clear', P2: 'lru', P3: 'none' };
const ME = {}, TM = {};
for (const p of ['P0', 'P1', 'P2', 'P3']) {
  ME[p] = measOf(p); if (p !== 'P3') TM[p] = timeOf(p);
  safe(`測定[${p}]`, () => {
    const x = ME[p], t = TM[p];
    if (!x.ok) return C(`測定[${p}]`, '未確認', `キャッシュの方式 ${p} の測定（3シーズン・数える）：${x.why}${t ? `。時間だけの回：${t.runs.map(r => r.run).join('・')}` : ''}`);
    let valid = x.sameEngine !== false;
    if (p === 'P0') valid = valid && x.policy === 'P0' && x.timeOnly === false;
    else valid = valid && x.sN && x.sN.mode === POLMODE[p] && x.sN.cap === 3000 && x.sN.off === false;
    C(`測定[${p}]`, x.done && valid ? 'INFO' : '未確認', `${p}（${{ P0: 'O57v のいまの方式', P1: '丸めない鍵＋全件削除', P2: '丸めない鍵＋LRU', P3: '丸めない鍵＋上限なし（比べるだけ）' }[p]}）：${x.done ? '3シーズン終わり' : `途中（${x.nSeasons}/${x.seasons || '?'} シーズン・${x.run}）`}${valid ? '' : '・設定が記録と合わない（方式・上限・常駐）'}${x.err ? '・道具のエラー' : ''}。zoneHot の時間の合計は記録なし。RSS は記録なし`,
      { s1: x.s1 && { peak: x.s1.peak, purge: x.s1.purge, evict: x.s1.evict, calls: x.s1.calls, hitRate: x.s1.hitRate, miss: x.s1.miss, heap: x.s1.heap, ms: x.s1.ms }, sN: x.sN && { peak: x.sN.peak, purge: x.sN.purge, evict: x.sN.evict, calls: x.sN.calls, hitRate: x.sN.hitRate, miss: x.sN.miss, heap: x.sN.heap }, cacheBytes: x.cacheBytes, saveBytes: x.saveBytes, final: x.finalState, t: t ? { ms: t.runs.map(r => r.ms), med: t.med } : null });
  });
}
function builtPolicy() {
  const f = path.join(W, 'mods_s1', 'tm_O53_99_zzzzs1zh.js'); let txt; try { txt = fs.readFileSync(f, 'utf8'); } catch (e) { return { ok: false, why: 'モジュールの文字が読めない' }; }
  const m = /const\s+ZS1\s*=\s*\{([^}]*)\}/.exec(txt); if (!m) return { ok: false, why: 'ZS1 の既定が見つからない' };
  const mode = (/mode\s*:\s*'(\w+)'/.exec(m[1]) || [])[1], cap = +((/cap\s*:\s*(\d+)/.exec(m[1]) || [])[1]), off = (/off\s*:\s*(true|false)/.exec(m[1]) || [])[1];
  const sha = crypto.createHash('sha256').update(txt).digest('hex'), inMan = {};
  for (const v of ['O57wa', 'O57w']) { const r = MAN(v); const e = r.ok && Array.isArray(r.j.modules) ? r.j.modules.find(q => q.file === 'tm_O53_99_zzzzs1zh.js') : null; inMan[v] = e ? e.sha256 === sha : null; }
  const pol = { clear: 'P1', lru: 'P2', none: 'P3' }[mode] || null;
  return { ok: !!pol, why: pol ? '' : 'mode が分からない', mode, cap, off, pol, sha: sha.slice(0, 16), inManifest: inMan };
}
const BUILT = builtPolicy();
const POLICY = {};
safe('4章[方式]', () => {
  // 前提：P1（既定＝全件削除で行った Z-1〜Z-11）と P2（LRU：方式によらない Z-1 と、Z-5 の lru）が、3章の再現性の試験に全部通る
  const roll = id => agg(CH.filter(c => c.id === id || c.id.startsWith(id + '[')).map(c => c.st).filter(s => s !== 'INFO'));
  const pre1Ids = ['Z-1', 'Z-2', 'Z-3', 'Z-4', 'Z-5', 'Z-6', 'Z-7', 'Z-8', 'Z-9', 'Z-10', 'Z-11'];
  const pre1Parts = pre1Ids.map(id => id === 'Z-5' ? agg(MODES.map(m => Z5ST[m] ? Z5ST[m].clear : '未確認')) : roll(id));
  const pre1 = agg(pre1Parts), pre2 = agg([roll('Z-1'), ...MODES.map(m => Z5ST[m] ? Z5ST[m].lru : '未確認')]);
  const m1 = ME.P1, m2 = ME.P2, ok1 = m1.ok && m1.done && m1.sN, ok2 = m2.ok && m2.done && m2.sN;
  const T1 = TM.P1 && TM.P1.med, T2 = TM.P2 && TM.P2.med;
  const A = T1 != null && T2 != null ? T2 <= 0.99 * T1 : null;                          // 1日の時間を 1% 以上短くする
  const Bm = ok1 && ok2 && typeof m1.sN.miss === 'number' && typeof m2.sN.miss === 'number' ? m2.sN.miss <= 0.5 * m1.sN.miss : null; // 再計算の回数が半分以下
  const Cm = ok1 && ok2 && typeof m1.cacheBytes === 'number' && typeof m2.cacheBytes === 'number' ? m2.cacheBytes <= m1.cacheBytes : null; // メモリが P1 を超えない
  const p2 = AND(OR(A, Bm), Cm), pick = p2 === true ? 'P2' : p2 === false ? 'P1' : null;
  const peak = ok1 ? Math.max(Number(m1.sN.peak) || 0, Number(m1.s1 && m1.s1.peak) || 0) : null;
  const capNote = peak == null ? '最大件数はまだ無い' : peak >= 3000 ? `P1 の最大件数が上限 3000 に届いた（全件削除 ${m1.sN.purge} 回。再計算の時間は記録なし）` : `P1 の最大件数 ${peak} は上限 3000 に届かない（上限は変えない）`;
  Object.assign(POLICY, { pre1, pre2, time: { P1: T1, P2: T2, A }, miss: { P1: ok1 ? m1.sN.miss : null, P2: ok2 ? m2.sN.miss : null, B: Bm }, mem: { P1: m1.cacheBytes, P2: m2.cacheBytes, C: Cm }, rulePick: pick, built: BUILT, capNote });
  const bw = BUILT.ok ? `${BUILT.pol}（ZS1 の既定 mode '${BUILT.mode}'・cap ${BUILT.cap}）` : `分からない（${BUILT.why}）`;
  const manOk = BUILT.ok && Object.values(BUILT.inManifest).every(x => x === true);
  const det = `時間（t_P1・t_P2 の2回の中央値）P1 ${T1 == null ? 'なし' : Math.round(T1) + 'ms'}・P2 ${T2 == null ? 'なし' : Math.round(T2) + 'ms'}→1%以上短い：${A}。再計算（3シーズン）P1 ${POLICY.miss.P1 == null ? 'なし' : POLICY.miss.P1}・P2 ${POLICY.miss.P2 == null ? 'なし' : POLICY.miss.P2}→半分以下：${Bm}。メモリ（3シーズン）P1 ${m1.cacheBytes == null ? 'なし' : m1.cacheBytes}・P2 ${m2.cacheBytes == null ? 'なし' : m2.cacheBytes}→P1 を超えない：${Cm}`;
  let s, d;
  if (!BUILT.ok) { s = '未確認'; d = `組み立てた方式が分からない（${BUILT.why}）`; }
  else if (BUILT.pol === 'P3') { s = 'FAIL'; d = '組み立てた方式が P3（上限なし）。4章では採らない'; }
  else if (BUILT.cap !== 3000) { s = 'FAIL'; d = `上限が 3000 ではない（${BUILT.cap}）。4章では 3000 のまま`; }
  else if (pre1 === 'FAIL' || pre2 === 'FAIL') { s = 'FAIL'; d = `規則の前提（P1・P2 がどちらも再現性の試験に全部通る）を満たさない（P1：${pre1}・P2：${pre2}）。規則では決まらない`; }
  else if (pre1 !== 'PASS' || pre2 !== 'PASS') { s = '未確認'; d = `規則の前提がまだそろわない（P1：${pre1}・P2：${pre2}）。${pick ? `数だけで見ると規則は ${pick} を選ぶ（仮）` : '数もまだそろわない'}`; }
  else if (!pick) { s = '未確認'; d = '規則を決める数（時間・再計算・メモリ）がまだそろわない'; }
  else if (pick === BUILT.pol) { s = manOk ? 'PASS' : '未確認'; d = `規則が選ぶのは ${pick}。組み立てた方式も ${BUILT.pol}。一致${manOk ? '' : '（ただし manifest のモジュールの sha256 が mods_s1 と合うかを確かめられない）'}`; }
  else { s = 'FAIL'; d = `規則が選ぶのは ${pick}。組み立てた方式は ${BUILT.pol}。一致しない`; }
  C('4章[方式]', s, `キャッシュの方式の決め方：${d}。組み立てた方式：${bw}。${det}。${capNote}。P3 は比べるだけ（採らない）`, { pre: { P1: pre1, P2: pre2 }, pick, built: BUILT.pol, manifest: BUILT.inManifest });
});

// =====================================================================
// S1-B（ドラフトの記録）：B-0〜B-6
// =====================================================================
const DRPAT = /\.tm\.off\.dr\.|\.S\.draft\./; // ドラフトの記録（オフのドラフトの全年度・later、元のゲームの方式のドラフト）
function shareOf(al) { if (!al || !al.groups) return null; let d = 0, o = 0; const oth = {}; for (const [k, n] of Object.entries(al.groups)) { if (DRPAT.test(k)) d += n; else { o += n; oth[k] = n; } } return { all: al.shared, dr: d, other: o, others: oth }; }
safe('B-0', () => {
  const r = dr('dr_141b'); if (!r.ok || !r.j.opening || !r.j.opening.alias || !r.j.after || !r.j.after.alias) return C('B-0', '未確認', `共有の全数（S1B）：${drWhy('dr_141b')}`);
  const a = shareOf(r.j.opening.alias), b = shareOf(r.j.after.alias);
  const ref = n => { const q = dr(n); return q.ok && q.j.opening && q.j.opening.alias ? { opening: shareOf(q.j.opening.alias), after: q.j.after && q.j.after.alias ? shareOf(q.j.after.alias) : null } : null; };
  const s = a.dr === 0 && b.dr === 0 ? 'PASS' : 'FAIL';
  C('B-0', s, `セーブの木で2つの道筋から届くオブジェクト（S1B・オフのあと／開幕から2日のあと）：ドラフトの記録の共有 ${a.dr}／${b.dr}。ほかの共有 ${a.other}／${b.other}（直さない。一覧にして報告）`, { S1B: { opening: a, after: b }, O57v: ref('dr_140'), S1: ref('dr_141') });
});
safe('B-1', () => {
  const r = dr('dr_141b'); if (!r.ok || !r.j.opening || typeof r.j.opening.joined !== 'number' || !r.j.after || typeof r.j.after.recordChangedAfterOpening !== 'number') return C('B-1', '未確認', `記録した時点の値が残る（S1B）：${drWhy('dr_141b')}`);
  const o = r.j, j = o.opening.joined, same = o.opening.joinedSameObject, ch = o.after.recordChangedAfterOpening;
  const s = j === 0 ? '未確認' : (same === 0 && ch === 0 ? 'PASS' : 'FAIL');
  const q = dr('dr_140'), ref = q.ok && q.j.opening && q.j.after ? { joined: q.j.opening.joined, sameObject: q.j.opening.joinedSameObject, changed: q.j.after.recordChangedAfterOpening } : null;
  C('B-1', s, `入団した選手の記録の p（S1B）：${j === 0 ? '入団した選手が無いので確かめられない' : `入団 ${j} 人・選手と同じオブジェクト ${same}・開幕から2日のあとで変わった記録 ${ch}`}（開幕の時点の写しと比べる）`, { S1B: { joined: j, sameObject: same, changed: ch, ex: o.after.exChanged, s1dr: o.after.s1dr }, O57v: ref });
});
for (const m of MODES) safe(`B-2[${m}]`, () => {
  const a = `dr_140${SFX[m]}`, b = `dr_141b${SFX[m]}`, ra = dr(a), rb = dr(b);
  if (!ra.ok || !drDone(ra.j) || !rb.ok || !drDone(rb.j)) return C(`B-2[${m}]`, '未確認', `O57v と S1B（オフをまたぐ2年）：${[!ra.ok || !drDone(ra.j) ? drWhy(a) : '', !rb.ok || !drDone(rb.j) ? drWhy(b) : ''].filter(Boolean).join('・')}`);
  const K = ['plog', 'rng', 'clock', 'stateNoDr', 'y'], eU = eqF(ra.j.after.save, rb.j.after.save, K), eP = eqF(ra.j.afterP, rb.j.afterP, K);
  const lg = [ra.j, rb.j].every(o => logsOk(o.logU) && logsOk(o.logP)), op = [ra.j, rb.j].every(o => reachedOpening(o.logU) && reachedOpening(o.logP));
  let s = agg([eqSt(eU), eqSt(eP)]); if (!lg) s = 'FAIL'; else if (s !== 'FAIL' && !op) s = '未確認';
  C(`B-2[${m}]`, s, `O57v と S1B、同じ種・オフをまたぐ2年：常駐 ${eqWord(eU, '同じ')}／読みなおし ${eqWord(eP, '同じ')}（試合の記録・乱数・時計・ドラフトの記録を除いた state）${lg ? '' : '・命令がエラーで止まった'}${lg && !op ? '・開幕まで進んだ記録が無い' : ''}。state の全体：常駐 ${ra.j.after.save.state === rb.j.after.save.state ? '同じ' : 'ちがう'}・読みなおし ${ra.j.afterP.state === rb.j.afterP.state ? '同じ' : 'ちがう'}（ちがうのはドラフトの記録の分のはず）`, { U: [fpS(ra.j.after.save), fpS(rb.j.after.save)], P: [fpS(ra.j.afterP), fpS(rb.j.afterP)] });
});
safe('B-3', () => {
  const n = 'dr_141b', r = dr(n); if (!r.ok || !drDone(r.j)) return C('B-3', '未確認', `常駐と読みなおし（S1B）：${drWhy(n)}`);
  const o = r.j, e = eqF(o.after.save, o.afterP, ['dr']), rest = eqF(o.after.save, o.afterP, ['stateNoDr', 'rng', 'plog', 'clock']);
  const q = dr('dr_140'), ref = q.ok && drDone(q.j) ? q.j.after.save.dr === q.j.afterP.dr : null;
  const s1 = dr('dr_141'), s1same = s1.ok && drDone(s1.j) ? s1.j.after.save.state === s1.j.afterP.state : null;
  C('B-3', eqSt(e), `常駐（U）と読みなおし（P）のドラフトの記録（S1B）：${eqWord(e, '同じ（差が無くなった）')}。残りの差：${rest.same === null ? '欄が無い' : rest.same ? 'なし' : rest.diff.join('・') + ' がちがう（zoneHot の分かは、両方を直した S1 で U＝P になるかで見る：' + (s1same === null ? 'まだ無い' : s1same ? 'S1 では同じ' : 'S1 でもちがう') + '）'}。参考の O57v のドラフトの記録：${ref === null ? 'まだ無い' : ref ? '同じ' : 'ちがう'}`, { U: { dr: o.after.save.dr, ...fpS(o.after.save) }, P: { dr: o.afterP.dr, ...fpS(o.afterP) } });
});
// B-4：古いセーブ
function b4Expected() { try { const t = fs.readFileSync(path.join(W, 's1all.sh'), 'utf8'), m = /s1_b4\.js[^\n]*?"([^"\n]+)"/.exec(t); return m ? m[1].split(',').reduce((n, s) => n + (s.startsWith('OFF:') ? 2 : 1), 0) : null; } catch (e) { return null; } }
{
  const r = rj(path.join(T, 'b4.json'), MARK.t), exp = b4Expected();
  const judge = hd => {
    const rows = [], parts = [];
    for (const row of r.j.saves || []) {
      const b = row.runs && row.runs.headless140, x = row.runs && row.runs[hd];
      if (row.made && !row.made.ok) { rows.push([row.name, '作れなかった（O57v）']); parts.push('未確認'); continue; }
      if (!x) { rows.push([row.name, 'まだ無い']); parts.push('未確認'); continue; }
      if (!x.ok) { rows.push([row.name, 'エラー', x.err ? String(x.err).slice(0, 120) : J((x.log || []).filter(l => !l[0])).slice(0, 160)]); parts.push('FAIL'); continue; }
      if (!b || !b.ok) { rows.push([row.name, 'O57v が進められない']); parts.push('未確認'); continue; }
      const e = eqF(b.fp, x.fp, ['plog', 'rng', 'clock', 'y', 'done', 'stateNoDr']);
      rows.push([row.name, row.path, e.same === null ? '欄なし' : e.same ? '同じ' : 'ちがう：' + e.diff.join('・'), b.fp.state === x.fp.state ? 'state も同じ' : 'state はドラフトの記録の分ちがう']); parts.push(eqSt(e));
    }
    return { rows, parts };
  };
  safe('B-4', () => {
    if (!r.ok) return C('B-4', '未確認', `古いセーブ（S1B）：b4.json：${r.why}（${PROG.b4}）`);
    const { rows, parts } = judge('headless141b'), n = (r.j.saves || []).length;
    let s = agg(parts); if (s !== 'FAIL' && (exp == null || n < exp)) s = '未確認';
    C('B-4', s, `納品93までのセーブ ${n}/${exp == null ? '?' : exp} 個を O57v と S1B で読みこんで進める：${s === 'PASS' ? '全部 エラーなし・O57v と同じ結果（試合の記録・乱数・時計・日付・試合数・ドラフトの記録を除いた state）' : s === 'FAIL' ? 'エラーか、O57v とちがう結果がある' : 'まだ途中か、比べられないセーブがある（' + PROG.b4 + '）'}`, rows);
  });
  safe('B-4参考[S1]', () => {
    if (!r.ok) return C('B-4参考[S1]', '未確認', `古いセーブ（S1＝出す版・参考）：b4.json：${r.why}`);
    const { rows, parts } = judge('headless141'), err = rows.filter(x => x[1] === 'エラー').length;
    C('B-4参考[S1]', err ? 'FAIL' : parts.includes('未確認') || (exp != null && rows.length < exp) ? '未確認' : 'INFO', `古いセーブを S1（出す版）で：${err ? `読みこみか進める途中でエラー ${err} 個` : 'エラーなし'}。O57v との結果の差は zoneHot の意図した差がありうるので合否をつけない`, rows);
  });
}
safe('B-5', () => {
  const rows = []; let base = null;
  for (const m of MODES) { const a = dr(`dr_140${SFX[m]}`), b = dr(`dr_141b${SFX[m]}`); if (!a.ok || !drDone(a.j) || !b.ok || !drDone(b.j)) { rows.push({ m, 結果: 'まだ無い' }); continue; }
    const one = (x, y) => ({ O57v: x, S1B: y, 差: typeof x === 'number' && typeof y === 'number' ? y - x : null, pct: pct(y, x) });
    const row = { m, 開幕: one(a.j.opening && a.j.opening.save && a.j.opening.save.bytes, b.j.opening && b.j.opening.save && b.j.opening.save.bytes), 常駐: one(a.j.after.save.bytes, b.j.after.save.bytes), 読みなおし: one(a.j.afterP.bytes, b.j.afterP.bytes) };
    rows.push(row); if (m === 'legacy') base = row; }
  const s1 = dr('dr_141'), d140 = dr('dr_140'); const s1row = s1.ok && drDone(s1.j) && d140.ok && drDone(d140.j) ? { 常駐: pct(s1.j.after.save.bytes, d140.j.after.save.bytes), 読みなおし: pct(s1.j.afterP.bytes, d140.j.afterP.bytes) } : null;
  if (!base) return C('B-5', '未確認', `セーブの大きさ：legacy の dr_140・dr_141b がまだ無い（${PROG.dr_140}・${PROG.dr_141b}）`, rows);
  const over = rows.filter(r => r.常駐).flatMap(r => ['開幕', '常駐', '読みなおし'].filter(k => typeof r[k].pct === 'number' && r[k].pct > 1).map(k => r.m + '・' + k));
  C('B-5', 'INFO', `セーブの大きさ（O57v → S1B）：legacy の常駐 ${base.常駐.差 >= 0 ? '+' : ''}${base.常駐.差} バイト（${base.常駐.pct}%）・読みなおし ${base.読みなおし.差 >= 0 ? '+' : ''}${base.読みなおし.差} バイト（${base.読みなおし.pct}%）。${over.length ? `目安 +1% を超えた：${over.join('・')}（原因を書くこと。計画では不合格にしない）` : '目安 +1% の中'}`, { rows, S1対O57v_pct: s1row });
});
// B-6：ドラフトの画面・命令
safe('B-6', () => {
  const F = { '140': rj(path.join(T, 'b6_140.json'), MARK.t), '141b': rj(path.join(T, 'b6_141b.json'), MARK.t), '141': rj(path.join(T, 'b6_141.json'), MARK.t) };
  const fin = r => r.ok && r.j.summary && Array.isArray(r.j.U) && Array.isArray(r.j.P);
  const notYet = Object.entries(F).filter(([, r]) => !fin(r)); if (notYet.length) return C('B-6', '未確認', `ドラフトの画面・命令：${notYet.map(([v, r]) => `b6_${v}.json ${r.ok ? 'まだ途中' + (r.j.err ? '（道具のエラー）' : '') : r.why}（${PROG['b6_' + v]}）`).join('・')}`);
  const META = ['tag', 'y', 'date', 'stopReason', 'stage', 'nCands', 'joined'], VIEWS = ['tab', 'list', 'cmd', 'sdraft'];
  const bad = v => v.activeErr || v.tabErr || v.listErr || v.sdraftErr || !v.cmdOk || !v.cmdReadOnly || v.readChanged;
  const noRev = c => { if (!c || typeof c !== 'object') return c; const o = { ...c }; delete o.revision; delete o.requestId; return o; };
  const base = F['140'].j, out = {}, parts = [];
  const baseBad = [...base.U, ...base.P].filter(bad).map(v => v.tag); if (baseBad.length) return C('B-6', '未確認', `O57v（くらべる元）でエラーか読むだけでない止まりがある：${baseBad.join('・')}`);
  for (const ver of ['141b', '141']) {
    const o = F[ver].j, prob = [], expl = [], unex = []; let nCmp = 0;
    const eb = [...o.U, ...o.P].filter(bad).map(v => v.tag); if (eb.length) prob.push('エラーか読むだけでない止まり：' + eb.join('・'));
    const sh = [...o.U, ...o.P].filter(v => v.shared > 0 || v.sdraftShared > 0).map(v => v.tag); if (sh.length) prob.push('記録の p が選手と同じオブジェクト：' + sh.join('・'));
    for (const pth of ['U', 'P']) {
      const A = base[pth], B = o[pth]; if (A.length !== B.length) { prob.push(`${pth} の止まりの数がちがう（${A.length}・${B.length}）`); continue; }
      const first = A.findIndex(v => v.shared > 0 || v.sdraftShared > 0);
      for (let i = 0; i < A.length; i++) {
        const md = META.filter(k => J(A[i][k]) !== J(B[i][k])); if (md.length) { prob.push(`${B[i].tag}：${md.join('・')} がちがう`); continue; }
        for (const vw of VIEWS) {
          nCmp++; if (J(A[i][vw]) === J(B[i][vw])) continue;
          // 許される差：O57v で記録の p が選手のいまのオブジェクトになったあと（その時点から）の差で、S1B 側の値が常駐と読みなおしで同じ（＝記録の時点の写し）
          const U = o.U[i], P = o.P[i], up = U && P ? (vw === 'cmd' ? J(noRev(U.cmd)) === J(noRev(P.cmd)) : J(U[vw]) === J(P[vw])) : false;
          if (first >= 0 && i >= first && up) expl.push(`${B[i].tag}.${vw}`); else unex.push(`${B[i].tag}.${vw}`);
        }
      }
    }
    const s = prob.length || unex.length ? 'FAIL' : 'PASS'; parts.push(s);
    out[ver] = { st: s, 比べた: nCmp, 許される差: expl.length, 説明できない差: unex.slice(0, 12), 問題: prob.slice(0, 8), 例: expl.slice(0, 6) };
  }
  const s = agg(parts);
  C('B-6', s, `ドラフトの画面（offDrTab）・一覧（hlOffList）・命令 draft・元の方式の記録を、止まりごとに O57v と比べる（S1B・S1）：${s === 'PASS' ? 'いままでと同じ。ちがうのは、O57v で記録が選手と同じオブジェクトになったあとの、記録の時点の値（常駐と読みなおしで同じ）だけ' : '説明できない差か問題がある'}`, out);
});

// =====================================================================
// S1（両方を合わせた版）：S-1〜S-6
// =====================================================================
const P7C = rj(path.join(R99, 'p7', 'c.json'), MARK.r99);
const p7arr = r => r.ok ? (Array.isArray(r.j) ? r.j : Array.isArray(r.j.R) ? r.j.R : []) : [];
for (const m of MODES) safe(`S-1[${m}]`, () => {
  const n = `dr_141${SFX[m]}`, r = dr(n);
  let extra = null; if (m === 'physics-v1') { const c = p7arr(P7C).find(x => x && x.id === 'P7-C2-3'); if (c) extra = normSt(c.st) || '未確認'; }
  if (!r.ok || !drDone(r.j)) return C(`S-1[${m}]`, extra === 'FAIL' ? 'FAIL' : '未確認', `年度の更新をまたぐ 常駐と読みなおし（S1・P7-C2-3 と同じ手順）：${drWhy(n)}${extra ? `。r99 の P7-C2-3：${extra}` : ''}`);
  const o = r.j, e = eqF(o.after.save, o.afterP, ['state', 'rng', 'clock', 'plog', 'y']);
  const lg = logsOk(o.logU) && logsOk(o.logP), op = reachedOpening(o.logU) && reachedOpening(o.logP);
  let s = eqSt(e); if (!lg) s = 'FAIL'; else if (s !== 'FAIL' && !op) s = '未確認';
  if (extra) s = agg([s, extra]);
  C(`S-1[${m}]`, s, `年度の更新をまたぐ（S1・${path.basename(o.hdir || '?')}・シーズンの終わり→オフ→開幕→${o.days}日）：最後の state（全体）・乱数・時計 ${eqWord(e, 'が全部同じ')}${lg ? '' : '・命令がエラーで止まった'}${lg && !op ? '・開幕まで進んだ記録が無い' : ''}${m === 'physics-v1' ? `。r99 の P7-C2-3：${extra || 'まだ無い'}` : ''}`, { U: fpS(o.after.save), P: fpS(o.afterP) });
});
// S-2：P7 の C1〜C4・EQ・E4（ヘッドレス）。r99 の結果
safe('S-2[C1〜C4]', () => {
  const L = rlog(path.join(R99, 'p7_c.log'), MARK.r99), arr = p7arr(P7C).filter(x => x && /^P7-C/.test(String(x.id)));
  const need = ['P7-C1', 'P7-C2-1', 'P7-C2-2', 'P7-C2-3', 'P7-C3', 'P7-C4'], miss = need.filter(p => !arr.some(x => String(x.id).startsWith(p)));
  if (!P7C.ok) return C('S-2[C1〜C4]', '未確認', `r99/p7/c.json：${P7C.why}（p7_c ${L.exists ? (L.exit === null ? '実行中か待ち' : 'EXIT ' + L.exit) : 'ログなし'}）`);
  const sts = arr.map(x => normSt(x.st) || '未確認'); let s = agg(sts.filter(x => x !== 'INFO')); if (s !== 'FAIL' && (miss.length || L.exit === null)) s = '未確認';
  C('S-2[C1〜C4]', s, `P7 の保存・復元（C1〜C4、S1・r99）：${sts.filter(x => x === 'PASS').length} 合格・${sts.filter(x => x === 'FAIL').length} 不合格${miss.length ? '・まだ無い：' + miss.join('・') : ''}${L.exit === null ? '・まだ途中' : ''}`, arr.map(x => [x.id, x.st]));
});
// S-2[EQ]（2026-12-07 05:39 書きなおし）：計画の基準は「EQ の基準のハッシュは S1 で変わるので、S1 の版どうしで2回動かして同じこと」。
//   その結果（work/s1/laneG.sh の p7a2_141x2：p7_a2.js に headless141 を2つ渡す）で判定する。r99 の p7_a2（S1 と O57v の比べ）は参考に書く。
safe('S-2[EQ]', () => {
  const eqOf = r => { const eq = p7arr(r).filter(x => x && /^P7-EQ-/.test(String(x.id))); return { eq, sts: eq.map(x => normSt(x.st) || '未確認') }; };
  const r = rj(path.join(R99, 'p7', 'a2', 'p7_a2.json'), MARK.r99), ref = r.ok ? eqOf(r) : null;
  const refTxt = ref ? `参考：r99 の S1 と O57v の比べ ${ref.eq.map((x, i) => x.id + ' ' + ref.sts[i]).join('・') || 'EQ の行なし'}` : `参考：r99/p7/a2/p7_a2.json ${r.why}`;
  // 2026-12-07 05:51：1回目（p7a2_141x2）は P7-EQ-phys が FAIL。状態・乱数・成績・物理の集計は同じで、打球の記録の比べだけが道具の誤り（新しい版の側だけ play.fx を除いていた）。
  //   道具を基準の文どおり（両方の側で fx を除く）に直して同じ引数で測りなおした p7a2_141x2b で判定する。1回目の結果は文に書く（消さない）。
  const g1 = rj(path.join(T, 'p7a2_141x2', 'p7_a2.json'), MARK.t), first = g1.ok ? eqOf(g1) : null;
  const firstTxt = first ? `1回目（p7a2_141x2、道具を直す前）：${first.eq.map((x, i) => x.id + ' ' + first.sts[i]).join('・')}（phys の FAIL は打球の記録の比べだけ。道具が片側だけ fx を除いていた）。` : '';
  const refTxt2 = firstTxt + refTxt;
  const g = rj(path.join(T, 'p7a2_141x2b', 'p7_a2.json'), MARK.t);
  if (!g.ok) return C('S-2[EQ]', '未確認', `S1 の版どうしの2回（道具を直した p7a2_141x2b/p7_a2.json）：${g.why}（${runSt('p7a2_141x2b')}）。${refTxt2}`);
  const { eq, sts } = eqOf(g);
  if (eq.length < 3) return C('S-2[EQ]', '未確認', `S1 の版どうしの2回：P7-EQ が ${eq.length}/3 しか無い。${refTxt2}`, eq.map(x => [x.id, x.st]));
  if (sts.some(x => x === 'FAIL')) return C('S-2[EQ]', 'FAIL', `S1 の版どうしの2回で P7-EQ がちがう（${eq.filter((x, i) => sts[i] === 'FAIL').map(x => x.id).join('・')}）。${refTxt2}`, eq.map(x => [x.id, x.st]));
  if (sts.every(x => x === 'PASS')) return C('S-2[EQ]', 'PASS', `P7-EQ（legacy・shadow・phys）：S1 の版（headless141）どうしを同じ種 41・3日で2回動かして同じハッシュ。${refTxt2}`, eq.map(x => [x.id, x.st]));
  C('S-2[EQ]', '未確認', `S1 の版どうしの2回：P7-EQ に合格でも不合格でもない行がある。${refTxt2}`, eq.map(x => [x.id, x.st]));
});
safe('S-2[E4]', () => {
  const r = rj(path.join(R99, 'p7', 'e4.json'), MARK.r99); if (!r.ok) return C('S-2[E4]', '未確認', `r99/p7/e4.json：${r.why}（E1〜E3 は画面の試験なので、ヘッドレスの部分は E4）`);
  const a = p7arr(r).filter(x => x && /^P7-E4/.test(String(x.id))), sts = a.map(x => normSt(x.st) || '未確認');
  const s = !a.some(x => String(x.id).startsWith('P7-E4-1')) || !a.some(x => String(x.id).startsWith('P7-E4-2')) ? (sts.includes('FAIL') ? 'FAIL' : '未確認') : agg(sts);
  C('S-2[E4]', s, `P7-E4（画面の値と API の値が同じ・ヘッドレス、S1・r99）：${sts.filter(x => x === 'PASS').length} 合格・${sts.filter(x => x === 'FAIL').length} 不合格`, a.map(x => [x.id, x.st]));
});
// S-3：同じ種で2回（完全に同じ）
for (const m of MODES) safe(`S-3[${m}]`, () => {
  const n1 = `st3_141_${MK(m)}_r1`, n2 = `st3_141_${MK(m)}_r2`, a = rj(path.join(T, n1 + '.json'), MARK.t), b = rj(path.join(T, n2 + '.json'), MARK.t);
  if (!a.ok || !b.ok) return C(`S-3[${m}]`, '未確認', `同じ種で2回（S1）：${[!a.ok ? `${n1}.json ${a.why}（${PROG[n1]}）` : '', !b.ok ? `${n2}.json ${b.why}（${PROG[n2]}）` : ''].filter(Boolean).join('・')}`);
  const A = a.j.seeds || [], B = b.j.seeds || [], K = ['stats', 'nGames', 'games', 'pitches', 'rz', 'z', 'state', 'rng'];
  if (!A.length || !B.length || A.length !== B.length) return C(`S-3[${m}]`, '未確認', `種の数がそろわない（${A.length}・${B.length}）`);
  const res = A.map((x, i) => ({ seed: x.seed, e: B[i] && B[i].seed === x.seed ? eqF(x, B[i], K) : { same: null, miss: ['同じ種'] } }));
  const s = agg(res.map(r => eqSt(r.e)));
  C(`S-3[${m}]`, s, `同じ種（${res.map(r => r.seed).join('・')}）で1シーズンを2回（S1）：${res.map(r => eqWord(r.e, '成績・試合ごとの配球の記録・投球数・コースの分布・state・乱数が全部同じ')).join('／')}（かかった時間 sec は比べない。時計 meta.clock は道具が記録しない）`, res.map(r => ({ seed: r.seed, state: [A.find(x => x.seed === r.seed).state, (B.find(x => x.seed === r.seed) || {}).state], rng: [A.find(x => x.seed === r.seed).rng, (B.find(x => x.seed === r.seed) || {}).rng] })));
});
// S-4：全体の回帰試験 r99 を r98 と比べる（harness/regcmp.py と同じ集め方を JavaScript に写した）
function rcNorm(v) { if (v === true) return 'PASS'; if (v === false) return 'FAIL'; if (typeof v === 'string') { const u = v.toUpperCase(); for (const k of ['PASS', 'FAIL', 'INFO', 'NA', 'SKIP', 'WARN']) if (u.startsWith(k)) return k; return u.slice(0, 12); } return null; }
const RCK = /^[A-Z][A-Z0-9]*(-[A-Za-z0-9_]+)+$/, RCLINE = /^(PASS|FAIL|INFO|NA)\s+([A-Za-z0-9][\p{L}\p{N}_\-.]*)/u;
function rcWalk(j, put) {
  if (Array.isArray(j)) { for (const x of j) { if (x && typeof x === 'object' && !Array.isArray(x) && 'id' in x && String(x.id).includes('-')) { let s = null; for (const k of ['ok', 'st', 'status', 'pass']) if (k in x) { s = rcNorm(x[k]); break; } if (s === null && typeof x.v === 'string' && ['PASS', 'FAIL', 'INFO', 'NA'].includes(x.v.toUpperCase())) s = x.v.toUpperCase(); if (s) { put(String(x.id), s); continue; } } rcWalk(x, put); } }
  else if (j && typeof j === 'object') { for (const [k, v] of Object.entries(j)) { const isObj = v && typeof v === 'object' && !Array.isArray(v); if (isObj && RCK.test(k) && ('status' in v || 'ok' in v)) put(k, rcNorm('status' in v ? v.status : v.ok)); else if (typeof v === 'boolean' && RCK.test(k)) put(k, rcNorm(v)); else if (v && typeof v === 'object' && k !== 'state' && k !== 'meta') rcWalk(v, put); } }
}
function rcCollect(d) {
  const R = {}, EX = {};
  const walkDir = dir => { let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    const files = ents.filter(e => !e.isDirectory()).map(e => e.name).sort();
    for (const f of files) { const p = path.join(dir, f), rel = path.relative(d, p), s = st(p); if (!s || !s.isFile()) continue; if (f.endsWith('.save.json') || s.size > 8 * 1024 * 1024) continue;
      if (f.endsWith('.json')) { let j; try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { continue; } const put = (i, x) => { if (x) R[rel + '::' + i] = x; }; rcWalk(j, put); if (j && typeof j === 'object' && !Array.isArray(j) && typeof j.same === 'boolean' && 'days' in j) put('same', rcNorm(j.same)); }
      else if (f.endsWith('.log')) { let last = null; for (const line of fs.readFileSync(p, 'utf8').split('\n')) { const m = RCLINE.exec(line); if (m) R[rel + '::' + m[2]] = m[1]; if (line.startsWith('SAME-ALL')) { const w = line.split(/\s+/)[1]; if (w) R[rel + '::SAME-ALL'] = rcNorm(w); } if (line.startsWith('EXIT ')) last = line.split(/\s+/)[1]; } if (last !== null) EX[rel] = last; } }
    for (const e of ents.filter(e => e.isDirectory())) walkDir(path.join(dir, e.name)); };
  walkDir(d); return { R, EX };
}
function rcCmp(a, b) {
  const A = rcCollect(a), B = rcCollect(b), keys = [...new Set([...Object.keys(A.R), ...Object.keys(B.R)])].sort();
  const rows = { same: 0, changed: [], onlyA: [], onlyB: [] };
  for (const k of keys) { const x = A.R[k], y = B.R[k]; if (x === undefined) rows.onlyB.push([k, y]); else if (y === undefined) rows.onlyA.push([k, x]); else if (x === y) rows.same++; else rows.changed.push([k, x, y]); }
  const exch = [...new Set([...Object.keys(A.EX), ...Object.keys(B.EX)])].sort().filter(k => A.EX[k] !== B.EX[k]).map(k => [k, A.EX[k] || null, B.EX[k] || null]);
  return { rows, exch, failB: Object.keys(B.R).filter(k => B.R[k] === 'FAIL').sort(), failA: Object.keys(A.R).filter(k => A.R[k] === 'FAIL').sort() };
}
safe('S-4', () => {
  if (!st(R98)) return C('S-4', '未確認', 'out/r98 が無い');
  const names = []; for (const f of ['run.sh', 'p61.sh']) { let t = ''; try { t = fs.readFileSync(path.join(R99, f), 'utf8'); } catch (e) { continue; } for (const line of t.split('\n')) { const m = /^\s*(t|tb|tz)\s+(\S+)\s+\d+\s/.exec(line); if (m) names.push(m[2]); } }
  if (!names.length) return C('S-4', '未確認', 'out/r99 の run.sh・p61.sh が読めない');
  const stx = names.map(n => ({ n, L: rlog(path.join(R99, n + '.log'), MARK.r99) }));
  const fin = stx.filter(x => x.L.exists && !x.L.stale && x.L.exit !== null), notFin = stx.filter(x => !(x.L.exists && !x.L.stale && x.L.exit !== null));
  const doneTxt = ['done.txt', 'p61_done.txt'].every(f => st(path.join(R99, f)) && !stale(path.join(R99, f), MARK.r99));
  const c = rcCmp(R98, R99), x1 = [['work/bp10/r98map', 'work/bp10/r99/map'], ['work/bp10/r98save', 'work/bp10/r99save']].map(([a, b]) => st(path.join(S, a)) && st(path.join(S, b)) ? { a, b, ...rcCmp(path.join(S, a), path.join(S, b)) } : { a, b, none: true });
  const all = [{ a: 'out/r98', b: 'out/r99', ...c }, ...x1.filter(x => !x.none)];
  const failAset = new Set(all.flatMap(x => x.failA));
  const diffs = all.flatMap(x => [...x.rows.changed.map(r => ['合否が変わった', x.b, ...r]), ...x.rows.onlyA.map(r => ['r99 に無い', x.b, ...r]), ...x.rows.onlyB.filter(r => r[1] === 'FAIL').map(r => ['r99 だけの不合格', x.b, ...r]), ...x.exch.map(r => ['EXIT が変わった', x.b, ...r])]);
  const known = all.flatMap(x => x.failB.filter(k => failAset.has(k)).map(k => x.b + '::' + k));
  const v = { 終わった: `${fin.length}/${names.length}`, まだ: notFin.slice(0, 12).map(x => x.n), 同じ合否: all.reduce((n, x) => n + x.rows.same, 0), 差: diffs.slice(0, 30), 前からの不合格: known.slice(0, 20), r99だけの合格: all.reduce((n, x) => n + x.rows.onlyB.filter(r => r[1] !== 'FAIL').length, 0) };
  if (notFin.length || !doneTxt) return C('S-4', '未確認', `全体の回帰試験 r99：まだ途中（終わった ${fin.length}/${names.length}${doneTxt ? '' : '・done.txt／p61_done.txt がまだ'}）。いまの時点の差 ${diffs.length} 件（終わってから判定）`, v);
  if (!diffs.length) return C('S-4', 'PASS', `全体の回帰試験 r99 を r98 と比べる（regcmp と同じ集め方）：合否の差なし（同じ ${v.同じ合否}・前からの不合格 ${known.length} はそのまま）`, v);
  C('S-4', 'FAIL', `全体の回帰試験 r99 を r98 と比べる：差 ${diffs.length} 件。S1 の意図した差（zoneHot の値）と説明できるまで不合格の扱い（説明は人が書く）`, v);
});
// S-5：same_hl・ブラウザとヘッドレス
safe('S-5[eq10]', () => {
  const r = rj(path.join(T, 'eq10_141.json'), MARK.t); if (!r.ok) return C('S-5[eq10]', '未確認', `ブラウザとヘッドレス（10日）：eq10_141.json：${r.why}（${PROG.eq10_141}）`);
  const o = r.j; if (typeof o.same !== 'boolean') return C('S-5[eq10]', '未確認', 'eq10_141.json に same が無い');
  const s = o.same && o.physOk !== false ? 'PASS' : 'FAIL', errs = (o.headlessErrors || []).length + (o.browserErrors || []).length;
  C('S-5[eq10]', s, `ブラウザ（O57w）とヘッドレス（headless141）で同じセーブ・同じ乱数から${o.days}日：${o.same ? '同じ' : 'ちがう：' + (o.diff || []).join('・')}${o.physOk === null || o.physOk === undefined ? '' : `・物理の打球の数 ${o.physOk ? '同じ' : 'ちがう'}`}${errs ? `・エラーの記録 ${errs} 件（中身を見ること）` : ''}`, { mode: o.phys && o.phys.mode, browser: o.browser, headless: o.headless });
});
safe('S-5[same_hl]', () => {
  const L = rlog(path.join(T, 'same_hl_141_140.log'), MARK.t); if (!L.exists || L.stale) return C('S-5[same_hl]', '未確認', `same_hl_141_140.log：${L.exists ? '今回より前のファイル' : 'ファイルが無い'}（${PROG.same_hl_141_140}）`);
  const m = /^SAME-ALL\s+(PASS|FAIL)/m.exec(L.txt); const seasons = L.txt.split('\n').filter(x => /^\{.*"same"/.test(x)).map(x => { try { const o = JSON.parse(x); return [o.lbl, o.same]; } catch (e) { return null; } }).filter(Boolean);
  if (!m) return C('S-5[same_hl]', '未確認', `same_hl_141_140.log に SAME-ALL の行がまだ無い（${PROG.same_hl_141_140}）`, seasons);
  C('S-5[same_hl]', m[1], `same_hl（headless141＝S1 と headless140＝O57v、1シーズン×2）：SAME-ALL ${m[1]}${m[1] === 'FAIL' ? '。計画の字のとおり不合格とする（S1 は zoneHot の値を変えるので、エンジンどうしの差が出うる。意図した差かは人が確かめる）' : ''}`, seasons);
});
// S-5[描く・描かない]（2026-12-07 05:39 書きなおし）：work/s1/laneG.sh の state_hash.js（O57w、6日、描く 1／描かない 0）。ハッシュが同じなら合格。uiRandPerDay は記録だけ。
safe('S-5[描く・描かない]', () => {
  const one = n => { const L = rlog(path.join(T, n + '.log'), MARK.t); if (!L.exists || L.stale) return { miss: L.exists ? '今回より前のログ' : 'ログなし' };
    const line = L.txt.split('\n').reverse().find(x => /^\{.*"hash"/.test(x.trim())); if (!line) return { miss: `結果の行なし（${runSt(n)}）` };
    try { return { o: JSON.parse(line), exit: L.exit }; } catch (e) { return { miss: '結果の行が読めない' }; } };
  const d1 = one('sh_141_d1'), d0 = one('sh_141_d0');
  if (d1.miss || d0.miss) return C('S-5[描く・描かない]', '未確認', `state_hash（O57w・6日）：描く ${d1.miss || 'あり'}・描かない ${d0.miss || 'あり'}`);
  const errs = [...(d1.o.errors || []), ...(d0.o.errors || [])], v = { draw1: d1.o, draw0: d0.o };
  if (errs.length || d1.exit !== 0 || d0.exit !== 0) return C('S-5[描く・描かない]', '未確認', `state_hash にエラー・0 でない EXIT（描く EXIT ${d1.exit}・描かない EXIT ${d0.exit}）`, v);
  const same = d1.o.hash === d0.o.hash;
  C('S-5[描く・描かない]', same ? 'PASS' : 'FAIL', `state_hash（O57w・${d1.o.days}日、1日ごとに同じ種）：描く ${d1.o.hash}・描かない ${d0.o.hash}（${same ? '同じ' : 'ちがう'}）。simRandPerDay 描く ${J(d1.o.simRandPerDay)}・描かない ${J(d0.o.simRandPerDay)}、uiRandPerDay（記録だけ）${J(d1.o.uiRandPerDay)}`, v);
});
// S-6：メモリと性能の目安
safe('S-6', () => {
  const rows = {}; for (const p of ['P0', 'P1', 'P2', 'P3']) { const x = ME[p]; rows[p] = x.ok ? { heap1: x.s1 && x.s1.heap, heapN: x.sN && x.sN.heap, seasons: `${x.nSeasons}/${x.seasons}`, cacheBytes: x.cacheBytes, saveBytes: x.saveBytes, tMed: TM[p] ? TM[p].med : null } : { なし: x.why }; }
  const any = Object.values(rows).some(r => !r.なし);
  C('S-6', any ? 'INFO' : '未確認', `メモリ（MPO-0 へ引き継ぐ。合否なし）：1・3シーズンの GC のあとのヒープ・キャッシュのメモリ・セーブの大きさ・1シーズンの時間（P0＝O57v、P1〜P3＝S1A の zoneHot）。RSS は記録なし。1日の時間は日数が記録に無いので、1シーズンの時間で書く`, rows);
});
safe('S-6[時間]', () => {
  if (!BUILT.ok || !TM[BUILT.pol]) return C('S-6[時間]', '未確認', `組み立てた方式の時間の測定が無い（${BUILT.ok ? BUILT.pol : BUILT.why}）`);
  const a = TM[BUILT.pol].med, b = TM.P0.med;
  if (a == null || b == null) return C('S-6[時間]', '未確認', `1日の時間 S1 ÷ O57v：時間だけの回が2回ずつそろわない（${BUILT.pol}：${TM[BUILT.pol].runs.map(r => r.run).join('・')}／P0：${TM.P0.runs.map(r => r.run).join('・')}）`);
  const q = a / b; C('S-6[時間]', q <= 1.02 ? 'PASS' : 'FAIL', `1日の時間 S1 ÷ O57v（ヘッドレスで交互に2回ずつの中央値、1シーズンの時間の比。S1 の zoneHot は S1A の ${BUILT.pol}）＝${r4(q)}（目安 1.02 以下）`, { S1: TM[BUILT.pol].runs.map(r => r.ms), O57v: TM.P0.runs.map(r => r.ms), med: [a, b] });
});
safe('S-6[メモリ]', () => {
  if (!BUILT.ok) return C('S-6[メモリ]', '未確認', `組み立てた方式が分からない（${BUILT.why}）`);
  const x = ME[BUILT.pol], t = TM[BUILT.pol]; const vals = [['3シーズン', x.ok && x.done ? x.cacheBytes : null], ...(t ? t.runs.map(r => ['1シーズン・時間の回' + r.k, r.ok ? r.cacheBytes : null]) : [])];
  const parts = vals.map(([, v]) => typeof v === 'number' ? (v <= 1e6 ? 'PASS' : 'FAIL') : '未確認'), s = agg(parts);
  const mid = vals.some(([, v]) => typeof v === 'number' && v > 1e6 && v <= 1048576);
  C('S-6[メモリ]', s, `キャッシュのメモリ（GC のあとのヒープ − 全部消して GC したあと、${BUILT.pol}）≤ 1 MB（1,000,000 バイトで判定）：${vals.map(([k, v]) => `${k} ${v == null ? 'なし' : v}`).join('・')}${mid ? '（1,000,000〜1,048,576 の間の値がある）' : ''}`, vals);
});

// ---------- まとめ ----------
const ORDER = ['Z-1', 'Z-2', 'Z-3', 'Z-4', 'Z-5', 'Z-6', 'Z-7', 'Z-8', 'Z-9', 'Z-9参考', 'Z-10', 'Z-11', 'Z-12', '成績の変化', '測定', '4章', 'B-0', 'B-1', 'B-2', 'B-3', 'B-4', 'B-4参考', 'B-5', 'B-6', 'S-1', 'S-2', 'S-3', 'S-4', 'S-5', 'S-6'];
const keyOf = id => id.replace(/\[.*$/, '').trim();
const rollup = {}; for (const k of ORDER) { const a = CH.filter(c => keyOf(c.id) === k).map(c => c.st); if (a.length) rollup[k] = agg(a); }
for (const c of CH) { const k = keyOf(c.id); if (!(k in rollup)) rollup[k] = agg(CH.filter(x => keyOf(x.id) === k).map(x => x.st)); }
const cnt = o => { const r = {}; for (const v of o) r[v] = (r[v] || 0) + 1; return r; };
say('---- まとめ（ID ごと：FAIL が1つでもあれば FAIL、未確認があれば未確認、INFO だけなら INFO）');
say(Object.entries(rollup).map(([k, v]) => `${k} ${v === '未確認' ? '未確認' : v}`).join('・'));
say(`行の数：${J(cnt(CH.map(c => c.st)))}  ID の数：${J(cnt(Object.values(rollup)))}`);
const res = { made: new Date().toISOString(), scratch: S, plan: path.join(W, 'S1_PLAN.md'), note: '読むだけの判定。結果が無いものは未確認（PASS を推測しない）。基準は計画の3章・4章のまま', progress: PROG, checks: CH, rollup, policy: POLICY };
try { fs.writeFileSync(OUTJ, JSON.stringify(res, null, 1)); } catch (e) { say('S1_JUDGE.json を書けない：' + e.message); }
try { fs.writeFileSync(OUTT, OUT.join('\n') + '\n'); } catch (e) { say('s1_judge.out を書けない：' + e.message); }
