// 第3段.1 の小さな確かめ：直したモジュールを最小の環境で読み、書く→読む・やり直し・前の版との行き来を確かめる（ゲームは動かさない）
// node unit_s31.js <tm_O53_99_zplog.js（直した物）>
const fs = require('fs'); const src = fs.readFileSync(process.argv[2], 'utf8');
const isObj = o => o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(+v) ? +v : 0;
let hrpPitch = function () { return 1; }, hrpKindR = () => true, kmDaily = function () { }, CUR_N = null, TM_CUR = { gid: 'g1', day: 1, h: 'G', a: 'T' };
eval(src + ';globalThis.T={plogCols,plogRow,hrpPitch:(...a)=>hrpPitch(...a)}');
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
const bad = out.filter(v => v[1] !== 'PASS').length; console.log(bad ? 'UNIT_FAIL ' + bad : 'UNIT_PASS ' + out.length);
