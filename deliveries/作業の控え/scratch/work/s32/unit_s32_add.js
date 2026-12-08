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
