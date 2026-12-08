// 第3段.3 の試験の道具（S33-T2。S32-T11 の指摘4 の「行き来の試験」）。審査役の確かめ scratchpad/review_s32/probe_mix2.js をそのまま写した（中身は変えていない。この2行の説明だけ足した）。
// node mix_s33.js <この版の zplog> <第3段.1 より前の zplog> <種> [手の数=6000]。1行の JSON を出す（stale＝hx 1 なのに足した値が実投球と合わない球＝古い値が付いた数）。書いた時刻はファイルの保存の時刻を見ること
// 審査の確かめ：前の版（第3段.1 より前、G.x を知らない）とこの版を、セーブ→読みこみで行き来しながら、書く・やり直すを決まった乱数で混ぜる。
// 合意の球＝実投球（at=t・az=z、it=t・iz=z、src・rej は t,z から決まる）にしておき、hx 1 の球で足した値が実投球と合わない数を数える（古い値が付いた数）。
const fs = require('fs'), vm = require('vm');
const [NEWF, OLDF, SEED, STEPS] = process.argv.slice(2);
const mk = f => { const c = { isObj: o => o && typeof o === 'object' && !Array.isArray(o), num: v => Number.isFinite(+v) ? +v : 0, hrpPitch: function () { return 1; }, hrpKindR: () => true, kmDaily: function () { }, CUR_N: null, TM_CUR: null, console };
  vm.createContext(c); vm.runInContext(fs.readFileSync(f, 'utf8') + ';globalThis.__T={plogCols,plogRow,hrp:(...a)=>hrpPitch(...a)}', c); return c; };
const NEW = mk(NEWF), OLD = mk(OLDF);
let x = +SEED || 7; const rnd = n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; };
const TT = ['st', 'sl', 'cv', 'fk', 'sk'], SR = ['C', 'P', 'M'];
let N = { S: { y: 2004, done: 0 }, L: { players: {} }, plog: null }, cur = NEW, sw = 0, redo = 0, games = 1, gid = { gid: 'g1', day: 1, h: 'G', a: 'T' };
let pa = 1, b = 0;
for (let step = 0; step < (+STEPS || 6000); step++) {
  const r = rnd(1000);
  if (r < 15) { games++; gid = { gid: 'g' + games, day: games, h: 'G', a: 'T' }; pa = 1; b = 0; }
  else if (r < 60 && pa > 1) { pa = 1 + rnd(pa); b = 0; redo++; }
  else if (r < 90) { b = 0; redo++; }
  else if (r < 110) { sw++; N = JSON.parse(JSON.stringify(N)); cur = cur === NEW ? OLD : NEW; if (rnd(2) && pa > 1) { pa = 1 + rnd(pa); b = 0; redo++; } }   // セーブして、もう一方の版で読む（半分はそのままやり直す）
  const t = TT[rnd(5)], z = rnd(13), d = { agreed: { t, z }, initial: { t, z }, source: SR[(TT.indexOf(t) + z) % 3], rejects: (TT.indexOf(t) * z) % 4 };
  cur.TM_CUR = gid;
  cur.__T.hrp({ N, S: N.S, kind: 'R' }, 'p1', 'c1', { t, z, k: 'ball' }, [b, 0], 'b' + pa, { pa, inn: 1, bottom: false, outs: 0, b: [], hs: 0, as: 0, pc: 0 }, null, d);
  if (rnd(3) === 0 && b < 3) b++; else { pa++; b = 0; }
}
const Nn = JSON.parse(JSON.stringify(N)), C = NEW.__T.plogCols(Nn, 2004); let hx1 = 0, stale = 0, xbG = 0; const ex = [];
for (let i = 0; i < C.np; i++) { const w = NEW.__T.plogRow(C, i); if (!w.hx) continue; hx1++;
  const ok = w.at === w.t && w.az === w.z && w.it === w.t && w.iz === w.z && w.src === SR[(TT.indexOf(w.t) + w.z) % 3] && w.rej === (TT.indexOf(w.t) * w.z) % 4;
  if (!ok) { stale++; if (ex.length < 2) ex.push({ g: w.g, t: w.t, z: w.z, at: w.at, az: w.az }); } }
for (const G of Nn.plog.y['2004'].g) if (G.xb) xbG++;
console.log(JSON.stringify({ seed: +SEED, np: C.np, hx1, stale, games: Nn.plog.y['2004'].g.length, xbGames: xbG, switches: sw, redo, ex }));
