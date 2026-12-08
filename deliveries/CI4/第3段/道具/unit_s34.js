// 第3段.4 の小さな確かめ（unit_s33.js の写しに U16・U17 を足した：S32-T11 の指摘6＝PLOG_CACHE が消した年の列を持ちつづける。U16・U17 の道は審査役の probe_retain.js をもとにした）。
// もとの説明：第3段.3 の小さな確かめ（unit_s32.js の写しに U15 を足した：S32-T11 の指摘3。D1 の「G.xs」の半分＝G.x の長さは合うが G.xs だけずれる試合を、この版が途中まで消す）。
// U15 の道は、審査役の確かめ（scratchpad/review_s32/probe_xs.js）をそのまま写した。ゲームは動かさない。書いた時刻はファイルの保存の時刻を見ること
// node unit_s34.js <tm_O53_99_zplog.js>   （第3段.4 の版で 17 項目すべて PASS のはず。第3段.2 の版では U16・U17 が FAIL のはず）
// もとの使い方：node unit_s33.js <tm_O53_99_zplog.js>   （第3段.2 の版で全部 PASS のはず。第3段.1 の版では U10・U14・U15、G.xs の半分を消した写しでは U15 が FAIL になるはず＝試験が見つけられることの参考）
const fs = require('fs'); const src = fs.readFileSync(process.argv[2], 'utf8');
const isObj = o => o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(+v) ? +v : 0;
let hrpPitch = function () { return 1; }, hrpKindR = () => true, kmDaily = function () { }, CUR_N = null, TM_CUR = { gid: 'g1', day: 1, h: 'G', a: 'T' };
eval(src + ';globalThis.T={plogCols,plogRow,PLOG_CACHE,kmDaily:(...a)=>kmDaily(...a),hrpPitch:(...a)=>hrpPitch(...a)}');
const N = { S: { y: 2004, done: 0 }, L: { players: {} }, plog: null }, ctx = { N, S: N.S, kind: 'R' };
const D = (t, z, it, iz, src, rej) => ({ agreed: { t, z }, initial: { t: it, z: iz }, source: src, rejects: rej });
const sit = pa => ({ pa, inn: 1, bottom: false, outs: 0, b: [], hs: 0, as: 0, pc: 0 });
const rows = () => { const C = T.plogCols(N, 2004); return [...Array(C.np).keys()].map(i => T.plogRow(C, i)); };
const out = [], ok = (id, c, v) => { const st = c === true ? 'PASS' : c === 'NA' ? 'UNVERIFIED' : 'FAIL'; out.push([id, st, v]); console.log(st, id, JSON.stringify(v)); };
T.hrpPitch(ctx, 'p1', 'c1', { t: 'st', z: 4, k: 'ball' }, [0, 0], 'b1', sit(1), null, D('st', 4, 'sl', 9, 'C', 0));
T.hrpPitch(ctx, 'p1', 'c1', { t: 'sl', z: 9, k: 'strike' }, [1, 0], 'b1', sit(1), null, D('sl', 9, 'fk', 12, 'P', 5));
T.hrpPitch(ctx, 'p1', 'c1', { t: 'st', z: 11, k: 'ball', ibb: 1 }, [1, 1], 'b1', sit(1), null, D('st', 11, 'st', 11, 'M', 0));
T.hrpPitch(ctx, 'p1', 'c1', { t: 'st', z: 0, k: 'inplay' }, [0, 0], 'b2', sit(2), { c: '1B' }, null);
const Y = N.plog.y['2004'];
let r = rows().map(r => [r.hx, r.at, r.az, r.it, r.iz, r.src, r.rej]);
ok('U1 書いた値を読みもどす', JSON.stringify(r) === JSON.stringify([[1, 'st', 4, 'sl', 9, 'C', 0], [1, 'sl', 9, 'fk', 12, 'P', 3], [1, 'st', 11, 'st', 11, 'M', 0], [1, null, null, null, null, null, 0]]), r);
ok('U2 G.s の表 Y.tp は G.s の書きこみだけで決まる・足した値は Y.xt', JSON.stringify(Y.tp) === JSON.stringify(['st', 'sl', 'fk']) && JSON.stringify(Y.xt) === JSON.stringify(['st', 'sl', 'fk']) && Y.xv === 1, { tp: Y.tp, xt: Y.xt, xv: Y.xv });
ok('U3 G.x の長さ＝4×球の数・G.xs＝G.s の長さ', Y.g[0].x.length === 16 && Y.g[0].xs === Y.g[0].s.length, { x: Y.g[0].x.length, xs: Y.g[0].xs, s: Y.g[0].s.length });
T.hrpPitch(ctx, 'p1', 'c1', { t: 'cv', z: 5, k: 'ball' }, [0, 0], 'b1', sit(1), null, D('cv', 5, 'cv', 5, 'C', 1));
r = rows().map(r => [r.hx, r.t, r.at, r.rej]);
ok('U4 打席の頭からのやり直しで G.x も同じ球の数だけ消える', Y.g[0].n === 1 && Y.g[0].x.length === 4 && JSON.stringify(r) === JSON.stringify([[1, 'cv', 'cv', 1]]), { n: Y.g[0].n, x: Y.g[0].x.length, r });
// 前の版が球を足して試合を終えた（G.x を書かずに G.s・G.n を進めた）→ 読むと hx 0（G.xb はまだ無い）
const snap = JSON.stringify(Y.g[0]);
Y.g[0].n++; Y.g[0].s += 'AAAAA';
r = rows().map(r => r.hx);
ok('U5 前の版が球を足した試合は、読むと足した値を使わない（hx 0）', r.every(v => v === 0) && !Y.g[0].xb, { r, xb: Y.g[0].xb || 0 });
T.hrpPitch(ctx, 'p1', 'c1', { t: 'cv', z: 5, k: 'ball' }, [1, 0], 'b1', sit(1), null, D('cv', 5, 'cv', 5, 'C', 1));
ok('U6 その試合に書こうとすると G.xb が付き、書かない', Y.g[0].xb === 1 && Y.g[0].x === '' && rows().every(r => r.hx === 0), { xb: Y.g[0].xb, x: Y.g[0].x });
// 前の版がやり直しで球を消して、同じ数を投げなおした（G.x の長さは合うが G.s の長さがちがう）
Object.assign(Y.g[0], JSON.parse(snap)); delete Y.g[0].xb;   // U4 のあとの状態にもどす（1球）
T.hrpPitch(ctx, 'p1', 'c1', { t: 'st', z: 3, k: 'ball' }, [1, 0], 'b1', sit(1), null, D('st', 3, 'st', 3, 'C', 0));   // 2球
Y.g[0].s = Y.g[0].s.slice(0, Y.g[0].s.lastIndexOf('.')) + '.' + 'B'.repeat(13) + 'CCCCC' + '.' + 'E'.repeat(13) + 'DDDDD';   // 前の版が打席を書きなおした（球は2つのまま・打席の頭が2つ）
r = rows().map(r => r.hx);
ok('U7 前の版が打席を書きなおした試合（G.x の長さは合う・G.s の長さがちがう）は読まない', Y.g[0].x.length === 8 && Y.g[0].n === 2 && Y.g[0].s.length !== Y.g[0].xs ? r.every(v => v === 0) : 'NA', { r, n: Y.g[0].n, x: Y.g[0].x.length, xs: Y.g[0].xs, s: Y.g[0].s.length });
// 前の版で始めた試合（2球）をこの版で続ける
TM_CUR = { gid: 'g2', day: 2, h: 'G', a: 'T' };
T.hrpPitch(ctx, 'p1', 'c1', { t: 'st', z: 4, k: 'ball' }, [0, 0], 'b1', sit(1), null, D('st', 4, 'st', 4, 'C', 0));
T.hrpPitch(ctx, 'p1', 'c1', { t: 'st', z: 4, k: 'ball' }, [1, 0], 'b1', sit(1), null, D('st', 4, 'st', 4, 'C', 0));
const G2 = Y.g[1]; delete G2.x; delete G2.xo; delete G2.xs;
T.hrpPitch(ctx, 'p1', 'c1', { t: 'sl', z: 9, k: 'ball' }, [2, 0], 'b1', sit(1), null, D('sl', 9, 'sl', 9, 'P', 2));
r = rows().filter(r => r.g === 'g2').map(r => [r.hx, r.at, r.src, r.rej]);
ok('U8 前の版で始めた試合：G.xo＝続けた時の球の数、それより前は hx 0', G2.xo === 2 && G2.x.length === 4 && JSON.stringify(r) === JSON.stringify([[0, null, null, null], [0, null, null, null], [1, 'sl', 'P', 2]]), { xo: G2.xo, r });
// 前の版のセーブ（足した欄が無い）を読む
const N0 = { S: { y: 2004 }, plog: JSON.parse(JSON.stringify(N.plog)) }; for (const G of N0.plog.y['2004'].g) { delete G.x; delete G.xo; delete G.xb; delete G.xs; } delete N0.plog.y['2004'].xv; delete N0.plog.y['2004'].xt;
const C0 = T.plogCols(N0, 2004), r0 = [...Array(C0.np).keys()].map(i => T.plogRow(C0, i));
ok('U9 前の版のセーブ：足した値は全部 hx 0・null、いまの列は同じ', r0.every(v => v.hx === 0 && v.at === null && v.src === null) && JSON.stringify(r0.map(v => [v.t, v.z, v.rt, v.rz, v.k, v.b, v.s])) === JSON.stringify(rows().map(v => [v.t, v.z, v.rt, v.rz, v.k, v.b, v.s])), { n: r0.length });
// ---- 第3段.2 で足した試験（S3-T11 の指摘5・6・7）。U1〜U9 は unit_s31.js と同じ ----
const PP = (q, c0, pa, d) => T.hrpPitch(ctx, 'p1', 'c1', q, c0, 'b' + pa, sit(pa), null, d);
const gRows = g => rows().filter(r => r.g === g), gOf = g => Y.g.find(G => G.g === g);
const vals = rs => rs.map(r => [r.hx, r.t, r.at, r.az, r.src, r.rej]);
// 前の版の形で、打席 k（0 から）の1球目を2つにする（球を1つ足す。G.x は変えない）
const oldAddPitch = (G, k) => { const dots = [...G.s].map((c, i) => c === '.' ? i : -1).filter(i => i >= 0), p = dots[k] + 14; G.s = G.s.slice(0, p) + G.s.slice(p, p + 5) + G.s.slice(p); G.n++; Y.n++; };
// U10：指摘5 の道。この版が3打席を書く → 前の版が2打席目を球の数を変えて投げなおす → この版が3打席目をやり直す（途中まで消す）
TM_CUR = { gid: 'g3', day: 3, h: 'G', a: 'T' };
PP({ t: 'st', z: 4, k: 'ball' }, [0, 0], 1, D('st', 4, 'st', 4, 'C', 0)); PP({ t: 'sl', z: 9, k: 'strike' }, [1, 0], 1, D('sl', 9, 'sl', 9, 'C', 0));
PP({ t: 'fk', z: 12, k: 'ball' }, [0, 0], 2, D('fk', 12, 'fk', 12, 'P', 1)); PP({ t: 'cv', z: 5, k: 'ball' }, [1, 0], 2, D('cv', 5, 'cv', 5, 'C', 0));
PP({ t: 'st', z: 6, k: 'ball' }, [0, 0], 3, D('st', 6, 'st', 6, 'C', 0)); PP({ t: 'st', z: 7, k: 'ball' }, [1, 0], 3, D('st', 7, 'st', 7, 'C', 0));
const G3 = gOf('g3'); oldAddPitch(G3, 1);
const pre10 = gRows('g3').every(r => r.hx === 0);
PP({ t: 'sl', z: 3, k: 'ball' }, [0, 0], 3, D('sl', 3, 'sl', 3, 'C', 0));
r = gRows('g3');
ok('U10 前の版が書きなおした試合で、この版が途中まで消しても、古い値を付けない（G.xb が付き、どの球も hx 0）', pre10 && G3.xb === 1 && G3.x === '' && r.length === 6 && r.every(v => v.hx === 0),
  { pre10, xb: G3.xb || 0, x: G3.x.length, n: G3.n, r: vals(r) });
// U11：途中まで消す（ずれの無い試合）。3打席（2・2・2球）→ 3打席目を0－0から投げなおす → 前の4球は元の値、5球目は新しい値
TM_CUR = { gid: 'g4', day: 4, h: 'G', a: 'T' };
PP({ t: 'st', z: 1, k: 'ball' }, [0, 0], 1, D('st', 1, 'sl', 2, 'C', 0)); PP({ t: 'sl', z: 2, k: 'ball' }, [1, 0], 1, D('sl', 2, 'sl', 2, 'P', 1));
PP({ t: 'cv', z: 3, k: 'ball' }, [0, 0], 2, D('cv', 3, 'st', 3, 'C', 2)); PP({ t: 'fk', z: 4, k: 'ball' }, [1, 0], 2, D('fk', 4, 'fk', 4, 'M', 0));
PP({ t: 'st', z: 5, k: 'ball' }, [0, 0], 3, D('st', 5, 'st', 5, 'C', 0)); PP({ t: 'st', z: 6, k: 'ball' }, [1, 0], 3, D('st', 6, 'st', 6, 'C', 0));
const G4 = gOf('g4'), x4 = G4.x, r4 = vals(gRows('g4'));
PP({ t: 'sl', z: 8, k: 'ball' }, [0, 0], 3, D('sl', 8, 'cv', 9, 'P', 3));
r = vals(gRows('g4'));
ok('U11 途中まで消す：G.n 5（4球残して1球書いた）・G.x 20・前の16文字は同じ・前の4球は元の値・5球目は新しい値',
  !G4.xb && G4.n === 5 && G4.x.length === 20 && G4.x.slice(0, 16) === x4.slice(0, 16) && JSON.stringify(r.slice(0, 4)) === JSON.stringify(r4.slice(0, 4)) && JSON.stringify(r[4]) === JSON.stringify([1, 'sl', 'sl', 8, 'P', 3]) && r.length === 5,
  { n: G4.n, x: G4.x.length, xb: G4.xb || 0, r });
// U12：G.xo より前まで消す。前の版で4球（2打席）→ この版で3打席目を2球 → 2打席目にもどる（2球まで消す）→ G.xo 2・G.x 4・前の2球は hx 0
TM_CUR = { gid: 'g5', day: 5, h: 'G', a: 'T' };
PP({ t: 'st', z: 1, k: 'ball' }, [0, 0], 1, D('st', 1, 'st', 1, 'C', 0)); PP({ t: 'st', z: 2, k: 'ball' }, [1, 0], 1, D('st', 2, 'st', 2, 'C', 0));
PP({ t: 'st', z: 3, k: 'ball' }, [0, 0], 2, D('st', 3, 'st', 3, 'C', 0)); PP({ t: 'st', z: 4, k: 'ball' }, [1, 0], 2, D('st', 4, 'st', 4, 'C', 0));
const G5 = gOf('g5'); delete G5.x; delete G5.xo; delete G5.xs;   // 前の版で始めた試合（4球）
PP({ t: 'cv', z: 5, k: 'ball' }, [0, 0], 3, D('cv', 5, 'cv', 5, 'C', 0)); PP({ t: 'cv', z: 6, k: 'ball' }, [1, 0], 3, D('cv', 6, 'cv', 6, 'C', 0));
const pre12 = G5.xo === 4 && G5.x.length === 8;
PP({ t: 'fk', z: 7, k: 'ball' }, [0, 0], 2, D('fk', 7, 'fk', 7, 'P', 1));
r = vals(gRows('g5'));
ok('U12 G.xo より前まで消す：G.xo 2・G.x 4・G.n 3・前の2球は hx 0・3球目は新しい値', pre12 && !G5.xb && G5.xo === 2 && G5.x.length === 4 && G5.n === 3 && JSON.stringify(r) === JSON.stringify([[0, 'st', null, null, null, null], [0, 'st', null, null, null, null], [1, 'fk', 'fk', 7, 'P', 1]]),
  { pre12, xo: G5.xo, x: G5.x.length, n: G5.n, r });
// U13：ずれた試合を全部消す（1打席目にもどる）→ これまでどおり空にして書きなおす（G.xb を付けない）
TM_CUR = { gid: 'g6', day: 6, h: 'G', a: 'T' };
PP({ t: 'st', z: 1, k: 'ball' }, [0, 0], 1, D('st', 1, 'st', 1, 'C', 0)); PP({ t: 'st', z: 2, k: 'ball' }, [1, 0], 1, D('st', 2, 'st', 2, 'C', 0));
PP({ t: 'st', z: 3, k: 'ball' }, [0, 0], 2, D('st', 3, 'st', 3, 'C', 0));
const G6 = gOf('g6'); oldAddPitch(G6, 0);
const pre13 = gRows('g6').every(v => v.hx === 0);
PP({ t: 'sl', z: 9, k: 'ball' }, [0, 0], 1, D('sl', 9, 'sl', 9, 'M', 0));
r = vals(gRows('g6'));
ok('U13 ずれた試合を全部消して書きなおす：G.xb 無し・G.n 1・G.x 4・その球は新しい値', pre13 && !G6.xb && G6.n === 1 && G6.x.length === 4 && G6.s.split('.').length === 2 && JSON.stringify(r) === JSON.stringify([[1, 'sl', 'sl', 9, 'M', 0]]),
  { pre13, xb: G6.xb || 0, n: G6.n, x: G6.x.length, r });
// U14：指摘7。同じ数の打席と球で投げなおしたあと、列が新しい中身になる（キャッシュの古い列を返さない）
TM_CUR = { gid: 'g7', day: 7, h: 'G', a: 'T' };
PP({ t: 'st', z: 4, k: 'ball' }, [0, 0], 1, D('st', 4, 'st', 4, 'C', 0)); PP({ t: 'st', z: 5, k: 'ball' }, [1, 0], 1, D('st', 5, 'st', 5, 'C', 0));
const r14a = gRows('g7').map(v => [v.t, v.at]);
PP({ t: 'sl', z: 4, k: 'ball' }, [0, 0], 1, D('sl', 4, 'cv', 4, 'P', 1)); PP({ t: 'sl', z: 5, k: 'ball' }, [1, 0], 1, D('sl', 5, 'cv', 5, 'P', 1));
const r14b = gRows('g7').map(v => [v.t, v.at, v.it, v.src]);
ok('U14 同じ数の球で投げなおしたあとの列は新しい中身（キャッシュの古い列でない）', JSON.stringify(r14a) === JSON.stringify([['st', 'st'], ['st', 'st']]) && JSON.stringify(r14b) === JSON.stringify([['sl', 'sl', 'cv', 'P'], ['sl', 'sl', 'cv', 'P']]),
  { before: r14a, after: r14b });
// ---- 第3段.3 で足した試験（S32-T11 の指摘3）。U1〜U14 は unit_s32.js と同じ ----
// U15：前の版が2打席目の2球目の前に、同じ打席の番号で場面（アウト）を書きなおした頭を足す（球の数は同じ、G.x は変えない＝G.x の長さは合い、G.xs だけずれる）→ この版が3打席目をやり直す（途中まで消す）
TM_CUR = { gid: 'g8', day: 8, h: 'G', a: 'T' };
PP({ t: 'st', z: 1, k: 'ball' }, [0, 0], 1, D('st', 1, 'st', 1, 'C', 0)); PP({ t: 'st', z: 2, k: 'ball' }, [1, 0], 1, D('st', 2, 'st', 2, 'C', 0));
PP({ t: 'fk', z: 3, k: 'ball' }, [0, 0], 2, D('fk', 3, 'fk', 3, 'C', 0)); PP({ t: 'fk', z: 4, k: 'ball' }, [1, 0], 2, D('fk', 4, 'fk', 4, 'C', 0));
PP({ t: 'cv', z: 5, k: 'ball' }, [0, 0], 3, D('cv', 5, 'cv', 5, 'C', 0)); PP({ t: 'cv', z: 6, k: 'ball' }, [1, 0], 3, D('cv', 6, 'cv', 6, 'C', 0));
const G8 = gOf('g8'); { const dots = [...G8.s].map((c, i) => c === '.' ? i : -1).filter(i => i >= 0), p2 = dots[1], head2 = G8.s.slice(p2, p2 + 14), head2b = head2.slice(0, 10) + 'C' + head2.slice(11); G8.s = G8.s.slice(0, p2 + 14 + 5) + head2b + G8.s.slice(p2 + 14 + 5); }
const pre15 = { xlenOk: G8.x.length === 4 * (G8.n - (G8.xo || 0)), xsDiff: G8.xs !== G8.s.length, hx: gRows('g8').map(v => v.hx) };
PP({ t: 'sl', z: 9, k: 'ball' }, [0, 0], 3, D('sl', 9, 'sl', 9, 'P', 1));
r = gRows('g8');
ok('U15 G.x の長さは合うが G.xs だけずれた試合で、この版が途中まで消しても、古い値を付けない（G.xb が付き、どの球も hx 0）', pre15.xlenOk && pre15.xsDiff && G8.xb === 1 && G8.x === '' && r.length === 5 && r.every(v => v.hx === 0),
  { pre15, xb: G8.xb || 0, x: (G8.x || '').length, n: G8.n, r: vals(r) });
// U16：前の年より古い年を kmDaily で消したら、その年の列のキャッシュも無くなる（年の記録 Y を持ちつづけない）。残る年の列は、キャッシュあり・キャッシュを消して作りなおした物・セーブを読みなおした物で同じ
{ const N2 = { S: { y: 2004, done: 0 }, L: { players: {} }, plog: null }, c2 = { N: N2, S: N2.S, kind: 'R' };
  TM_CUR = { gid: 'h1', day: 1, h: 'G', a: 'T' }; for (let i = 0; i < 30; i++) T.hrpPitch(c2, 'p1', 'c1', { t: i % 2 ? 'sl' : 'st', z: i % 13, k: 'ball' }, [0, 0], 'b1', sit(i + 1), null, D(i % 2 ? 'sl' : 'st', i % 13, 'st', 1, 'C', 0));
  T.plogCols(N2, 2004); N2.S.y = 2005; TM_CUR = { gid: 'h2', day: 1, h: 'G', a: 'T' };
  for (let i = 0; i < 20; i++) T.hrpPitch(c2, 'p1', 'c1', { t: 'fk', z: i % 13, k: 'ball' }, [0, 0], 'b1', sit(i + 1), null, D('fk', i % 13, 'fk', i % 13, 'P', 1));
  const r05 = JSON.stringify((C => [...Array(C.np).keys()].map(i => T.plogRow(C, i)))(T.plogCols(N2, 2005)));
  N2.S.y = 2006; T.kmDaily({ state: { npb: N2 } });
  const keys = [...T.PLOG_CACHE.keys()], c04 = T.PLOG_CACHE.get('2004');
  const r05c = JSON.stringify((C => [...Array(C.np).keys()].map(i => T.plogRow(C, i)))(T.plogCols(N2, 2005)));
  T.PLOG_CACHE.clear(); const r05n = JSON.stringify((C => [...Array(C.np).keys()].map(i => T.plogRow(C, i)))(T.plogCols(N2, 2005)));
  const N3 = JSON.parse(JSON.stringify(N2)); const r05l = JSON.stringify((C => [...Array(C.np).keys()].map(i => T.plogRow(C, i)))(T.plogCols(N3, 2005)));
  ok('U16 kmDaily で消した年（2004）の列がキャッシュに残らない・残る年（2005）の列はキャッシュあり／なし／読みなおしで同じ', !Object.keys(N2.plog.y).includes('2004') && !c04 && !keys.includes('2004') && T.plogCols(N2, 2004) === null && r05 === r05c && r05c === r05n && r05n === r05l,
    { yearsInSave: Object.keys(N2.plog.y), cacheKeysAfterDaily: keys, cached2004: c04 ? { np: c04.np } : null, same: [r05 === r05c, r05c === r05n, r05n === r05l] });
  // U17：別のセーブ（N4：2005 だけ）を開いて列を作ったら、前のセーブの年（2005 の別の記録・2004 など）の列はキャッシュに残らない
  T.plogCols(N2, 2005); const N4 = JSON.parse(JSON.stringify(N2)); Reflect.deleteProperty(N4.plog.y, '2005'); N4.S.y = 2007; TM_CUR = { gid: 'h4', day: 1, h: 'G', a: 'T' };
  T.hrpPitch({ N: N4, S: N4.S, kind: 'R' }, 'p1', 'c1', { t: 'st', z: 3, k: 'ball' }, [0, 0], 'b1', sit(1), null, D('st', 3, 'st', 3, 'C', 0));
  const before = [...T.PLOG_CACHE.keys()]; T.plogCols(N4, 2007); const after = [...T.PLOG_CACHE.keys()];
  ok('U17 別のセーブを開いて列を作ったら、そのセーブに無い年の列（前のセーブの 2005）はキャッシュに残らない', before.includes('2005') && !after.includes('2005') && after.includes('2007') && after.length === 1, { before, after }); }
const bad = out.filter(v => v[1] !== 'PASS').length; console.log(bad ? 'UNIT_FAIL ' + bad : 'UNIT_PASS ' + out.length);
