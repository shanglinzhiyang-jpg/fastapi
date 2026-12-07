// ===== BASEBALL PHYSICS 1.0 — P1（基礎）：座標・単位・係数の台帳・設定・専用の乱数・打球の軌道・地面・フェンス・フェア／ファウル =====
// 仕様書 04・06・07・29・31・32・33・56・63・64 章。ここは「純粋な計算」だけで、試合にはまだつながない（ゲームの試合はいままでどおり legacy）。
// ・ゲームの乱数（RND・baseballRandom・Math.random）を1回も使わない。DOM・Date・実時間・ネットワークも使わない。ヘッドレスでも同じ。
// ・Math は NPB_factory の中の「どこでも同じ値の数学関数」（sin・cos・atan2・hypot など）。asin・acos は使わない。
// ・内部の単位：メートル・秒・ラジアン・kg。km/h・度・rpm は入り口と表示のためだけに変換する（変換はこの台帳の関数だけ）。
// ・座標（仕様書04章）：本塁が原点。一塁側が +x、センター方向が +y、高さが +z。水平角 φ はセンターが 0、一塁側（ライト）が正。垂直角 θ は水平より上が正。
// ・係数は「規則の値（rule）」「仮の値（assumed）」を区別する。仮の値は実測ではない（P6 で cd だけを legacy の本塁打の割合に合わせて校正した）。
// ・球場：ゲームにある寸法（オリジナル球団のくわしい設定・実在の18球場 PK_REAL・標準の球場 PK_STD）だけを使う。ない寸法は「標準の球場（仮）」とはっきり書く。
const BP_VER = Object.freeze({ model: 'bp-1.0-p6', schema: 1, rng: 1 }); // P6：空気抵抗を校正した（軌道の式・乱数の引き方は P1 と同じ。rng は変えない）
const BP_D = 27.432; // 塁間 90 フィート（規則）
const BP_R2 = Math.SQRT2;
const BP_BASE = Object.freeze({ H: [0, 0], B1: [BP_D / BP_R2, BP_D / BP_R2], B2: [0, BP_D * BP_R2], B3: [-BP_D / BP_R2, BP_D / BP_R2], P: [0, 18.44] });
// ---- 単位の変換（ここだけ） ----
const bpU = Object.freeze({
  kmh2ms: v => v / 3.6, ms2kmh: v => v * 3.6,
  deg2rad: d => d * Math.PI / 180, rad2deg: r => r * 180 / Math.PI,
  rpm2rads: r => r * 2 * Math.PI / 60, rads2rpm: w => w * 60 / (2 * Math.PI),
  ft2m: f => f * 0.3048, m2ft: m => m / 0.3048,
});
// ---- 係数の台帳（仕様書29章）。v：値、u：単位、src：rule（規則）／assumed（仮）／calibrated（P6 の校正）、lo・hi：受けつける範囲 ----
const BP_PARAM = Object.freeze({
  gravity: { v: 9.80665, u: 'm/s²', src: 'rule', lo: 9.7, hi: 9.9, use: '軌道', note: '標準重力' },
  mass: { v: 0.145, u: 'kg', src: 'rule', lo: 0.141, hi: 0.149, use: '軌道', note: '公認野球規則：5〜5¼オンス' },
  radius: { v: 0.0366, u: 'm', src: 'rule', lo: 0.0362, hi: 0.0375, use: '軌道', note: '公認野球規則：周囲9〜9¼インチ' },
  rho: { v: 1.2, u: 'kg/m³', src: 'assumed', lo: 0.9, hi: 1.4, use: '空気抵抗・揚力', note: '気温・標高のデータはないので共通の値' },
  cd: { v: 0.385, u: '', src: 'calibrated', lo: 0.05, hi: 0.8, use: '空気抵抗', note: '抗力係数。P6 で 0.35 から校正（legacy の HR/PA に合わせた。写像の飛びの換算 carryPerLn の校正といっしょに決めた。tm_O53_99_zzzical.js の台帳）' },
  clMax: { v: 0.35, u: '', src: 'assumed', lo: 0, hi: 0.6, use: '揚力', note: '揚力係数の上限' },
  clS: { v: 0.2, u: '', src: 'assumed', lo: 0.01, hi: 2, use: '揚力', note: '揚力係数 = clMax×S/(S+clS)、S=半径×角速度/相対速度' },
  magMax: { v: 30, u: 'm/s²', src: 'assumed', lo: 0, hi: 80, use: '揚力', note: '回転による加速の上限（数値の発散を防ぐ）' },
  dtAir: { v: 0.02, u: 's', src: 'assumed', lo: 0.0005, hi: 0.05, use: '軌道', note: '空中の時間刻み（仕様書の初期案）' },
  dtGround: { v: 0.01, u: 's', src: 'assumed', lo: 0.0005, hi: 0.05, use: '転がり', note: '転がりの時間刻み' },
  tMax: { v: 30, u: 's', src: 'assumed', lo: 5, hi: 120, use: '上限', note: 'これを超えたら異常として止める' },
  maxEvents: { v: 80, u: '回', src: 'assumed', lo: 8, hi: 2000, use: '上限', note: 'できごとの数の上限（超えたら異常）' },
  maxBounce: { v: 14, u: '回', src: 'assumed', lo: 1, hi: 200, use: '地面', note: 'これ以上は転がりにする（無限のバウンドを防ぐ）' },
  vzRoll: { v: 1.0, u: 'm/s', src: 'assumed', lo: 0.05, hi: 5, use: '地面', note: '跳ね返りの上向きの速さがこれより小さければ転がり' },
  vStop: { v: 0.15, u: 'm/s', src: 'assumed', lo: 0.01, hi: 2, use: '地面', note: 'これより遅ければ止まった' },
  wallE: { v: 0.45, u: '', src: 'assumed', lo: 0, hi: 1, use: 'フェンス', note: 'フェンスの反発（法線方向）' },
  wallKeep: { v: 0.7, u: '', src: 'assumed', lo: 0, hi: 1, use: 'フェンス', note: 'フェンスに当たったときの接線方向の速さの残り' },
  eDirt: { v: 0.45, u: '', src: 'assumed', lo: 0, hi: 1, use: '地面', note: '土の反発' },
  keepDirt: { v: 0.75, u: '', src: 'assumed', lo: 0, hi: 1, use: '地面', note: '土のバウンドで水平の速さが残る割合' },
  rollDirt: { v: 3.0, u: 'm/s²', src: 'assumed', lo: 0.1, hi: 20, use: '地面', note: '土の転がりの減速' },
  eGrass: { v: 0.40, u: '', src: 'assumed', lo: 0, hi: 1, use: '地面', note: '天然芝の反発' },
  keepGrass: { v: 0.70, u: '', src: 'assumed', lo: 0, hi: 1, use: '地面', note: '天然芝のバウンドで水平の速さが残る割合' },
  rollGrass: { v: 3.9, u: 'm/s²', src: 'assumed', lo: 0.1, hi: 20, use: '地面', note: '天然芝の転がりの減速' },
  eArt: { v: 0.50, u: '', src: 'assumed', lo: 0, hi: 1, use: '地面', note: '人工芝の反発' },
  keepArt: { v: 0.82, u: '', src: 'assumed', lo: 0, hi: 1, use: '地面', note: '人工芝のバウンドで水平の速さが残る割合' },
  rollArt: { v: 2.4, u: 'm/s²', src: 'assumed', lo: 0.1, hi: 20, use: '地面', note: '人工芝の転がりの減速' },
  infArc: { v: 28.956, u: 'm', src: 'rule', lo: 20, hi: 40, use: '地面', note: '内野の土の弧：投手板の中心から95フィート（規則の図）' },
  moundR: { v: 2.743, u: 'm', src: 'rule', lo: 1, hi: 5, use: '地面', note: 'マウンドの土の円：半径9フィート（規則の図）' },
  homeR: { v: 3.962, u: 'm', src: 'rule', lo: 1, hi: 6, use: '地面', note: '本塁のまわりの土の円：半径13フィート（規則の図）' },
  pathW: { v: 0.914, u: 'm', src: 'rule', lo: 0, hi: 3, use: '地面', note: '塁間の走路の土：片側3フィート（規則の図）' },
  cutR: { v: 2.743, u: 'm', src: 'assumed', lo: 0, hi: 6, use: '地面', note: '人工芝の球場で塁のまわりだけ土にする半径（仮）' },
  foulWide: { v: 24, u: 'm', src: 'assumed', lo: 3, hi: 60, use: '境界', note: 'ファウルゾーン「広い」：ファウルラインから観客席までの距離（実測なし・仮）' },
  foulStd: { v: 20, u: 'm', src: 'assumed', lo: 3, hi: 60, use: '境界', note: 'ファウルゾーン「標準」（実測なし・仮）' },
  foulNarrow: { v: 16, u: 'm', src: 'assumed', lo: 3, hi: 60, use: '境界', note: 'ファウルゾーン「狭い」（実測なし・仮）' },
  backstop: { v: 18, u: 'm', src: 'assumed', lo: 5, hi: 40, use: '境界', note: '本塁からバックネットまで（実測なし・仮）' },
});
const BP_MODES = Object.freeze(['legacy', 'shadow', 'physics-v1']);
const BP_STREAMS = Object.freeze(['contact', 'perception', 'catch', 'throw', 'runner', 'shadow']);
// ---- 設定（仕様書29章）：値の検査・ハッシュ。NaN・範囲外は受けつけない（直さずに理由を返す） ----
function bpCfgCheck(over) {
  const errs = [], cfg = {};
  for (const k in BP_PARAM) cfg[k] = BP_PARAM[k].v;
  if (over != null && (typeof over !== 'object' || Array.isArray(over))) return { ok: false, errs: ['設定はオブジェクトでなければならない'], cfg: null };
  for (const k in (over || {})) {
    const P = BP_PARAM[k]; if (!P) { errs.push(`知らない係数：${k}`); continue; }
    const v = over[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) { errs.push(`${k}：数でない・有限でない（${String(v)}）`); continue; }
    if (v < P.lo || v > P.hi) { errs.push(`${k}：範囲（${P.lo}〜${P.hi}）の外（${v}）`); continue; }
    cfg[k] = v;
  }
  if (cfg.dtGround > cfg.dtAir * 2) errs.push('dtGround は dtAir の2倍まで');
  return errs.length ? { ok: false, errs, cfg: null } : { ok: true, errs: [], cfg: Object.freeze(cfg) };
}
function bpCanon(o) { if (o === null || typeof o !== 'object') return JSON.stringify(o); if (Array.isArray(o)) return '[' + o.map(bpCanon).join(',') + ']'; return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + bpCanon(o[k])).join(',') + '}'; }
function bpHash(o) { return ('00000000' + hashStr(bpCanon(o)).toString(16)).slice(-8); }
function bpConfig(over) { const r = bpCfgCheck(over); if (!r.ok) { const e = new Error('BP設定の誤り：' + r.errs.join('／')); e.bpErrs = r.errs; throw e; } return Object.freeze({ ver: BP_VER.model, values: r.cfg, hash: bpHash({ v: BP_VER, c: r.cfg }) }); }
const BP_CFG0 = bpConfig();
// ---- 専用の乱数（仕様書56章）：試合の種・打席・一球・模型の版・流れの名前から作る。ゲームの乱数は引かない ----
function bpRng(parts, stream) {
  if (!BP_STREAMS.includes(stream)) throw new Error('BP乱数：知らない流れ ' + String(stream));
  let s = hashStr(['bp', BP_VER.rng, stream].concat(Array.isArray(parts) ? parts : [parts]).join('|')) | 0; if (s === 0) s = 0x2545f491;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return f;
}
// ---- ベクトル ----
const bpV = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]) };
const bpFin = a => Array.isArray(a) ? a.every(x => typeof x === 'number' && Number.isFinite(x)) : (typeof a === 'number' && Number.isFinite(a));
// ---- 打球の初速（仕様書05章の式）。v：m/s、theta・phi：ラジアン。spin：{ back: rpm（バックスピンが正）, side: rpm（一塁側へ曲がるのが正） } ----
function bpLaunch(v, theta, phi, spin, h0) {
  if (!bpFin([v, theta, phi]) || v < 0) throw new Error('BP打球：初速・角度が数でない、または初速が負');
  const ct = Math.cos(theta), vel = [v * ct * Math.sin(phi), v * ct * Math.cos(phi), v * Math.sin(theta)];
  const sp = spin || {}, wb = bpU.rpm2rads(+sp.back || 0), ws = bpU.rpm2rads(+sp.side || 0);
  // バックスピン：軸＝水平の進む向き×上向き（ω×v が上を向く）。横回転：軸は上下（ω_z が負なら一塁側へ曲がる）
  const hx = Math.sin(phi), hy = Math.cos(phi), omega = [wb * hy, -wb * hx, -ws];
  if (!bpFin(omega)) throw new Error('BP打球：回転が数でない');
  return { pos: [0, 0, bpFin(h0) ? h0 : 0.9], vel, omega, v, theta, phi, spin: { back: +sp.back || 0, side: +sp.side || 0 } };
}
// ---- 空中の加速（仕様書06・31章）：重力＋空気抵抗（相対風速）＋回転による揚力（上限つき） ----
function bpAcc(C, vel, omega, wind) {
  const g = C.gravity, A = Math.PI * C.radius * C.radius, kD = 0.5 * C.rho * C.cd * A / C.mass;
  const u = [vel[0] - wind[0], vel[1] - wind[1], vel[2] - wind[2]], us = bpV.len(u);
  const a = [-kD * us * u[0], -kD * us * u[1], -kD * us * u[2] - g];
  const wl = bpV.len(omega);
  if (us > 1e-9 && wl > 0) {
    const S = C.radius * wl / us, cl = C.clMax * S / (S + C.clS), c = bpV.cross(omega, u), cs = bpV.len(c);
    if (cs > 0) { let m = 0.5 * C.rho * A * cl * us * us / C.mass * (cs / (wl * us)); if (m > C.magMax) m = C.magMax; const k = m / cs; a[0] += c[0] * k; a[1] += c[1] * k; a[2] += c[2] * k; }
  }
  return a;
}
function bpRK4(C, p, v, omega, wind, dt) {
  const a1 = bpAcc(C, v, omega, wind), v1 = v;
  const v2 = bpV.add(v, bpV.mul(a1, dt / 2)), a2 = bpAcc(C, v2, omega, wind);
  const v3 = bpV.add(v, bpV.mul(a2, dt / 2)), a3 = bpAcc(C, v3, omega, wind);
  const v4 = bpV.add(v, bpV.mul(a3, dt)), a4 = bpAcc(C, v4, omega, wind);
  const np = [0, 1, 2].map(i => p[i] + dt / 6 * (v1[i] + 2 * v2[i] + 2 * v3[i] + v4[i]));
  const nv = [0, 1, 2].map(i => v[i] + dt / 6 * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]));
  return [np, nv];
}
// ---- 球場（仕様書04・32章） ----
// pk：{ lf, lc, cf, rc, rf, fh, roof, turf, foul }（ゲームの寸法の形）。フェンスは左翼・左中間・中堅・右中間・右翼の5点を結ぶ折れ線（φ＝−45°・−22.5°・0・22.5°・45°）
function bpParkFrom(pk, meta) {
  const m = meta || {}, C = (m.cfg || BP_CFG0).values;
  const ds = [pk.lf, pk.lc, pk.cf, pk.rc, pk.rf].map(Number);
  if (!bpFin(ds) || ds.some(d => d < 50 || d > 200)) throw new Error('BP球場：フェンスまでの距離が数でない・範囲外');
  const ang = [-45, -22.5, 0, 22.5, 45].map(bpU.deg2rad), pts = ds.map((d, i) => [d * Math.sin(ang[i]), d * Math.cos(ang[i])]);
  const fh = Array.isArray(pk.fhs) && pk.fhs.length === 4 ? pk.fhs.map(Number) : [0, 1, 2, 3].map(() => Number(pk.fh));
  if (!bpFin(fh) || fh.some(h => h < 0 || h > 30)) throw new Error('BP球場：フェンスの高さが数でない・範囲外');
  const wall = [0, 1, 2, 3].map(i => ({ a: pts[i], b: pts[i + 1], h: fh[i], e: C.wallE }));
  const foul = pk.foul === 'wide' ? C.foulWide : pk.foul === 'narrow' ? C.foulNarrow : C.foulStd;
  const indoor = pk.roof === 'dome', wind = indoor ? [0, 0, 0] : (bpFin(m.wind) && m.wind.length === 3 ? m.wind.slice() : [0, 0, 0]);
  const geo = { id: String(m.id || 'park'), turf: pk.turf === 'nat' ? 'nat' : 'art', roof: indoor ? 'dome' : 'open', indoor, wind, wall, poles: [pts[0], pts[4]], foul, backstop: C.backstop, src: String(m.src || 'assumed'), note: m.note || '', dims: { lf: ds[0], lc: ds[1], cf: ds[2], rc: ds[3], rf: ds[4], fh: fh.slice() } };
  geo.rev = bpHash({ w: wall, t: geo.turf, r: geo.roof, f: foul, b: geo.backstop, wind });
  return Object.freeze(geo);
}
const BP_PARK_STD = bpParkFrom(PK_STD, { id: 'std', src: 'assumed', note: '標準の球場（ゲームの PK_STD。実在の球場ではない）' });
// ゲームの球場から形を作る：①オリジナル球団のくわしい設定 ②実在の18球場（PK_REAL：日本語版ウィキペディアの値）③どれもない→標準の球場（仮）
function bpEraOf(n) { const s = String(n || ''); let m = s.match(/(\d{4})年?〜(\d{4})年/); if (m) return [+m[1], +m[2]]; m = s.match(/(\d{4})年〜/); if (m) return [+m[1], 9999]; m = s.match(/〜(\d{4})年/); if (m) return [0, +m[1]]; m = s.match(/（(\d{4})年）/); if (m) return [+m[1], +m[1]]; return null; }
function bpParkOf(N, tid, S) {
  // P4：甲子園のラッキーゾーン（ゲームの設定 luckyOn：「あり」か「自動」で1991年まで）。旧方式（tm_O35_10_hrvenue の hrdSide）と同じく、阪神の本拠地で、くわしい球場の設定がないときだけ。
  //   左中間・右中間のフェンスまでの距離を、ゲームの中の値（HRV_LZ_FENCE＝99 m）まで手前にする。高さはその球場のフェンスの高さのまま（仮：ラッキーゾーンのフェンスの高さのデータはない）。
  //   形は5点の折れ線の近似（左翼・右翼のポールの位置は変えない）。ラッキーゾーンのない形（geoNoLz）も返す（本塁打の記録で「ラッキーゾーンに入ったか」を決めるため）
  let lz = false; try { lz = tid === 'T' && typeof luckyOn === 'function' && !!N && luckyOn(N, S); } catch (e) { lz = false; }
  const lzF = typeof HRV_LZ_FENCE !== 'undefined' ? Number(HRV_LZ_FENCE) : 99;
  const out = (pk, src, note, extra) => {
    if (lz && src !== 'custom') {
      const pk2 = Object.assign({}, pk, { lc: Math.min(Number(pk.lc), lzF), rc: Math.min(Number(pk.rc), lzF) });
      return Object.assign({ geo: bpParkFrom(pk2, { id: tid + ':' + src + '+lz', src: src + '+lz', note: note + '・ラッキーゾーン（左中間・右中間 ' + lzF + ' m。ゲームの中の値。高さは仮）' }), geoNoLz: bpParkFrom(pk, { id: tid + ':' + src, src, note }), lz: 1 }, extra || {});
    }
    return Object.assign({ geo: bpParkFrom(pk, { id: tid + ':' + src, src, note }) }, extra || {});
  };
  try { const pk = typeof pkEffOf === 'function' ? pkEffOf(N, tid, S) : null; if (pk) return out(pk, 'custom', 'くわしい球場の設定（オリジナル球団）', { quality: 'game-setting' }); } catch (e) { }
  const t = TEAM[tid], nm = String((t && t.park) || ''), y = Number((S && S.y) || (t && t.ry) || 2004);
  let row = null; try { row = PARK_PF.find(x => x[0].test(nm)); } catch (e) { }
  const cand = row ? PK_REAL.filter(P => P.pf && row[0].test(P.pf[0])) : [];
  if (cand.length) {
    const inEra = cand.filter(P => { const e = bpEraOf(P.n); return !e || (y >= e[0] && y <= e[1]); });
    const P = inEra[0] || cand[0], era = bpEraOf(P.n);
    return out(P, 'PK_REAL:' + P.k, P.n, { quality: inEra.length ? 'wiki' : 'wiki-era-mismatch', eraNote: inEra.length ? '' : `${y}年の寸法はない（${P.n}の値を使った）`, dataNote: String(P.note || ''), parkName: nm, year: y, era });
  }
  return out(PK_STD, 'std', '寸法のデータがないので標準の球場（仮）', { quality: 'assumed-standard', parkName: nm, year: y });
}
// ---- 地面の材質（仕様書07・33章） ----
function bpSurface(geo, x, y, C) {
  const dM = Math.hypot(x - BP_BASE.P[0], y - BP_BASE.P[1]), dH = Math.hypot(x, y);
  const dirt = { k: 'dirt', e: C.eDirt, keep: C.keepDirt, roll: C.rollDirt };
  if (dM <= C.moundR || dH <= C.homeR) return dirt;
  if (geo.turf === 'art') {
    for (const b of [BP_BASE.B1, BP_BASE.B2, BP_BASE.B3]) if (Math.hypot(x - b[0], y - b[1]) <= C.cutR) return dirt;
    return { k: 'art', e: C.eArt, keep: C.keepArt, roll: C.rollArt };
  }
  const grass = { k: 'grass', e: C.eGrass, keep: C.keepGrass, roll: C.rollGrass };
  if (dM > C.infArc) return grass; // 内野の土の弧の外は外野の芝（ファウルゾーンも芝として扱う：仮）
  // 弧の内側：塁間の内側の芝（走路の土の幅だけ内側にちぢめた正方形）は芝、それ以外（走路・弧の内側の外野寄り）は土
  const u = (x + y) / BP_R2, w = (y - x) / BP_R2, lo = C.pathW, hi = BP_D - C.pathW; // 正方形の座標（本塁から一塁方向 u・三塁方向 w）
  if (u > lo && u < hi && w > lo && w < hi) return grass;
  return dirt;
}
// ---- 2次元の線分の交わり（p→q と a→b）。交われば p→q の割合 t（0〜1）と a→b の割合 s ----
function bpSeg(p, q, a, b) {
  const rx = q[0] - p[0], ry = q[1] - p[1], sx = b[0] - a[0], sy = b[1] - a[1], den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const qx = a[0] - p[0], qy = a[1] - p[1], t = (qx * sy - qy * sx) / den, s = (qx * ry - qy * rx) / den;
  return t >= 0 && t <= 1 && s >= -1e-9 && s <= 1 + 1e-9 ? { t, s } : null;
}
const bpPhi = (x, y) => Math.atan2(x, y);
const BP_Q = Math.PI / 4 + 1e-9; // ファウルライン（ポール）上はフェア
function bpAlong(x, y) { const s = x >= 0 ? 1 : -1; return (x * s + y) / BP_R2; } // その側のファウルラインに沿った長さ（塁を過ぎたかを見る）
function bpOutside(x, y) { const s = x >= 0 ? 1 : -1; return (x * s - y) / BP_R2; } // ファウルラインからファウル側への距離（正ならファウル側）
// ---- 打球を最後まで進める（仕様書06・07・32・33章）。入力を変えない。返すのは できごとの列と要約 ----
// st：bpLaunch の結果。geo：球場。opt：{ cfg, dtAir（試験用の上書き）, noWall（推定の着地を出すため）, trace（配列を渡すと、刻みごとの［時刻, x, y, z］を足していく。P3 の野手の到達の計算用。結果は変えない） }
function bpFly(st, geo, opt) {
  const o = opt || {}, CF = o.cfg || BP_CFG0, C = CF.values, dtA = bpFin(o.dtAir) ? o.dtAir : C.dtAir, dtG = bpFin(o.dtGround) ? o.dtGround : C.dtGround;
  const G = geo || BP_PARK_STD, wind = G.wind || [0, 0, 0], tr = Array.isArray(o.trace) ? o.trace : null;
  let p = st.pos.slice(), v = st.vel.slice(), t = 0, mode = p[2] > 0 || v[2] > 0 ? 'AIR' : 'ROLL', bounces = 0, steps = 0, fair = null, bounced = false;
  const ev = [], omega = st.omega.slice();
  const push = (k, extra) => { ev.push(Object.assign({ t: +t.toFixed(4), k, x: +p[0].toFixed(3), y: +p[1].toFixed(3), z: +p[2].toFixed(3), sp: +bpV.len(v).toFixed(3) }, extra || {})); };
  const sum = { apex: { t: 0, z: p[2] }, firstLand: null, wall: null, over: null, stop: null, end: null, fair: null, carry: null, projLand: null, maxSteps: false };
  push('contact');
  if (mode === 'ROLL') { p[2] = 0; v[2] = 0; }
  const decideAt = (x, y, why, z) => { if (fair === null) { fair = Math.abs(bpPhi(x, y)) <= BP_Q && y > 0; ev.push({ t: +t.toFixed(4), k: fair ? 'fair' : 'foul', why, x: +x.toFixed(3), y: +y.toFixed(3), z: +(bpFin(z) ? z : p[2]).toFixed(3), sp: +bpV.len(v).toFixed(3) }); } };
  const deadCheck = (x, y) => { // ファウル側の観客席・バックネット（仮の境界）
    if (y < -G.backstop) return true;
    const out = bpOutside(x, y); if (out <= 0) return false;
    const pole = x >= 0 ? G.poles[1] : G.poles[0], poleAlong = bpAlong(pole[0], pole[1]);
    return bpAlong(x, y) > poleAlong ? true : out > G.foul;
  };
  const wallHit = (p0, p1) => { if (o.noWall) return null; let best = null; for (const w of G.wall) { const r = bpSeg(p0, p1, w.a, w.b); if (r && r.t > 1e-9 && (!best || r.t < best.r.t)) best = { r, w }; } return best; };
  while (true) {
    if (tr) tr.push(t, p[0], p[1], p[2]);
    if (ev.length > C.maxEvents || t > C.tMax) { sum.end = 'cap'; push('cap', { why: ev.length > C.maxEvents ? 'できごとが多すぎる' : '時間が長すぎる' }); break; }
    steps++;
    if (mode === 'AIR') {
      const [np, nv] = bpRK4(C, p, v, omega, wind, dtA);
      if (!bpFin(np) || !bpFin(nv)) { sum.end = 'cap'; push('cap', { why: '数でない値' }); break; }
      // この刻みの中で先に起きること：地面（z が 0 を下へ横切る）・フェンス（線分の交わり）
      let fG = null; if (np[2] <= 0) fG = p[2] > np[2] ? Math.min(1, Math.max(0, p[2] / (p[2] - np[2]))) : 0;
      const wh = wallHit(p, np), fW = wh ? wh.r.t : null;
      if (np[2] > sum.apex.z) sum.apex = { t: +(t + dtA).toFixed(4), z: +np[2].toFixed(3) };
      const lerp = f => [p.map((a, i) => a + (np[i] - a) * f), v.map((a, i) => a + (nv[i] - a) * f)];
      if (fW !== null && (fG === null || fW <= fG)) {
        const [hp, hv] = lerp(fW); t += dtA * fW; p = hp; v = hv; const h = wh.w.h;
        if (fair === null) decideAt(p[0], p[1], 'フェンス');
        if (p[2] > h) { // フェンスの上を越えた
          sum.over = { t: +t.toFixed(4), x: +p[0].toFixed(3), y: +p[1].toFixed(3), z: +p[2].toFixed(3), h, dist: +Math.hypot(p[0], p[1]).toFixed(2), phi: +bpU.rad2deg(bpPhi(p[0], p[1])).toFixed(2), afterBounce: bounced };
          push(bounced ? 'over_bounce' : 'over', { h }); sum.end = bounced ? 'over_bounce' : 'over';
          if (!bounced && !o.noProj) { const pr = bpFly({ pos: p.slice(), vel: v.slice(), omega }, G, { cfg: CF, dtAir: dtA, noWall: true, noProj: true }); sum.projLand = pr.summary.firstLand ? { dist: pr.summary.firstLand.dist, t: +(t + pr.summary.firstLand.t).toFixed(3), est: true } : null; }
          break;
        }
        // フェンスに当たった：法線（本塁側）で反射
        const ax = wh.w.b[0] - wh.w.a[0], ay = wh.w.b[1] - wh.w.a[1], L = Math.hypot(ax, ay); let n = [ay / L, -ax / L, 0]; if (n[0] * (0 - p[0]) + n[1] * (0 - p[1]) < 0) n = [-n[0], -n[1], 0];
        const vn = bpV.dot(v, n), vt = bpV.sub(v, bpV.mul(n, vn)); v = bpV.add(bpV.mul(vt, C.wallKeep), bpV.mul(n, -wh.w.e * vn)); p = bpV.add(p, bpV.mul(n, 1e-4));
        sum.wall = sum.wall || { t: +t.toFixed(4), x: +p[0].toFixed(3), y: +p[1].toFixed(3), z: +p[2].toFixed(3), h, dist: +Math.hypot(p[0], p[1]).toFixed(2) };
        push('wall', { h }); continue;
      }
      if (fG !== null) {
        const p0 = p, [hp, hv] = lerp(fG); t += dtA * fG; p = hp; p[2] = 0; v = hv;
        // 一度跳ねたあと、この刻みの中で塁を空中で過ぎた：過ぎた所で決める（塁を過ぎるときにフェアの上ならフェア）
        if (fair === null && bounced && bpAlong(p0[0], p0[1]) < BP_D && bpAlong(p[0], p[1]) >= BP_D) { const a0 = bpAlong(p0[0], p0[1]), a1 = bpAlong(p[0], p[1]), f = (BP_D - a0) / Math.max(1e-12, a1 - a0); decideAt(p0[0] + (p[0] - p0[0]) * f, p0[1] + (p[1] - p0[1]) * f, '塁を過ぎた', p0[2] * (1 - f)); }
        if (!sum.firstLand) { sum.firstLand = { t: +t.toFixed(4), x: +p[0].toFixed(3), y: +p[1].toFixed(3), dist: +Math.hypot(p[0], p[1]).toFixed(2), phi: +bpU.rad2deg(bpPhi(p[0], p[1])).toFixed(2) }; sum.carry = sum.firstLand.dist; }
        if (o.noWall) { push('land'); sum.end = 'land'; break; }
        // 初めて地面に落ちた所が、塁より先ならフェア／ファウルが決まる
        if (fair === null && bpAlong(p[0], p[1]) >= BP_D) decideAt(p[0], p[1], '塁より先に落ちた');
        if (deadCheck(p[0], p[1])) { push('dead'); sum.end = 'dead'; if (fair === null) decideAt(p[0], p[1], '境界の外'); break; }
        if (fair === false) { push('ground'); sum.end = 'foul'; break; } // ファウルが決まった（ボールデッド。捕球は P2）
        const sf = bpSurface(G, p[0], p[1], C); bounces++; bounced = true;
        const vz = -v[2] * sf.e; v = [v[0] * sf.keep, v[1] * sf.keep, vz];
        push(bounces === 1 ? 'ground' : 'bounce', { surf: sf.k });
        if (vz < C.vzRoll || bounces >= C.maxBounce) { v[2] = 0; mode = 'ROLL'; push('roll', { surf: sf.k }); }
        else p[2] = 1e-6;
        continue;
      }
      // 何も起きない：塁を過ぎたかを見る（地面に一度落ちたあと、まだ決まっていないとき）
      if (fair === null && bounced && bpAlong(p[0], p[1]) < BP_D && bpAlong(np[0], np[1]) >= BP_D) { p = np; v = nv; t += dtA; decideAt(p[0], p[1], '塁を過ぎた'); continue; }
      p = np; v = nv; t += dtA;
      if (!o.noWall && deadCheck(p[0], p[1])) { push('dead'); sum.end = 'dead'; if (fair === null) decideAt(p[0], p[1], '境界の外'); break; }
      continue;
    }
    // 転がり（ROLL）：減速は今いる場所の材質で決める（土と芝の境目で変わる）
    const sp = Math.hypot(v[0], v[1]);
    if (sp < C.vStop) { v = [0, 0, 0]; push('stop'); sum.stop = { t: +t.toFixed(4), x: +p[0].toFixed(3), y: +p[1].toFixed(3), dist: +Math.hypot(p[0], p[1]).toFixed(2) }; if (fair === null) decideAt(p[0], p[1], '止まった'); sum.end = fair === false ? 'foul' : 'stop'; break; }
    const sf = bpSurface(G, p[0], p[1], C), ns = Math.max(0, sp - sf.roll * dtG), k = ns / sp, nv = [v[0] * k, v[1] * k, 0];
    const np = [p[0] + (v[0] + nv[0]) / 2 * dtG, p[1] + (v[1] + nv[1]) / 2 * dtG, 0];
    const wh = wallHit(p, np);
    if (wh) { const f = wh.r.t; p = [p[0] + (np[0] - p[0]) * f, p[1] + (np[1] - p[1]) * f, 0]; t += dtG * f; if (fair === null) decideAt(p[0], p[1], 'フェンス');
      const ax = wh.w.b[0] - wh.w.a[0], ay = wh.w.b[1] - wh.w.a[1], L = Math.hypot(ax, ay); let n = [ay / L, -ax / L, 0]; if (n[0] * (0 - p[0]) + n[1] * (0 - p[1]) < 0) n = [-n[0], -n[1], 0];
      const vn = bpV.dot(nv, n), vt = bpV.sub(nv, bpV.mul(n, vn)); v = bpV.add(bpV.mul(vt, C.wallKeep), bpV.mul(n, -wh.w.e * vn)); p = bpV.add(p, bpV.mul(n, 1e-4));
      sum.wall = sum.wall || { t: +t.toFixed(4), x: +p[0].toFixed(3), y: +p[1].toFixed(3), z: 0, h: wh.w.h, dist: +Math.hypot(p[0], p[1]).toFixed(2), rolling: true };
      push('wall', { h: wh.w.h, rolling: true }); continue; }
    if (fair === null && bpAlong(p[0], p[1]) < BP_D && bpAlong(np[0], np[1]) >= BP_D) { p = np; v = nv; t += dtG; decideAt(p[0], p[1], '塁を過ぎた'); if (fair === false) { push('foul_roll'); sum.end = 'foul'; break; } continue; }
    const s0 = sf.k; p = np; v = nv; t += dtG;
    const s1 = bpSurface(G, p[0], p[1], C).k; if (s1 !== s0) push('surface', { from: s0, to: s1 });
    if (deadCheck(p[0], p[1])) { push('dead'); sum.end = 'dead'; if (fair === null) decideAt(p[0], p[1], '境界の外'); break; }
  }
  if (tr) tr.push(t, p[0], p[1], p[2]);
  sum.fair = fair; sum.steps = steps; sum.bounces = bounces; sum.hang = sum.firstLand ? sum.firstLand.t : (sum.over ? sum.over.t : null);
  return { ver: BP_VER.model, cfgHash: CF.hash, park: { id: G.id, rev: G.rev, src: G.src }, events: ev, summary: sum };
}
// まだ扱わないこと（仕様書02・32・64章の coverage）。物理で扱ったふりをしない
const BP_COVERAGE = Object.freeze([
  { k: 'roof', t: 'ドームの屋根・天井・つり下がったものへの当たり', st: '未対応' },
  { k: 'pole', t: 'ファウルポールの太さ・ポール直撃（いまはファウルラインの上＝フェアとして扱う）', st: '未対応' },
  { k: 'walltop', t: 'フェンスの上部への接触・フェンスにはさまる', st: '未対応' },
  { k: 'fan', t: '観客の妨害', st: '未対応' },
  { k: 'lucky', t: 'P4：甲子園のラッキーゾーン（ゲームの設定の「あり」・「自動」で1991年まで）。左中間・右中間のフェンスまでをゲームの中の値（99 m）にする。フェンスの高さはその球場のまま（仮。実際の高さのデータはない）。形は5点の折れ線の近似', st: '近似（P4）' },
  { k: 'foulshape', t: 'ファウルゾーンの実際の形（ファウルラインから観客席までの距離は仮の値）', st: '仮' },
  { k: 'drag', t: 'P6：空気抵抗（cd）は legacy の本塁打の割合に合わせた校正の値。実際の打球の測定（打球の速さ・角度・飛距離）での校正ではない', st: '校正（P6）' },
  { k: 'curve', t: '外野のフェンスの曲線（5点を直線で結ぶ）・フェンスの位置ごとの高さ（平均の1つの値）', st: '簡略' },
  { k: 'ac', t: 'P4：ドームの空調の効果は、ゲームの倍率（ホーム・ビジター）を飛距離に直し（ln(倍率)/0.035 m）、打球の向きの仮想の風として軌道に入れる（tm_O53_99_zzzgmap.js）。空気の流れそのものの計算ではない', st: '換算（P4）' },
  { k: 'fielder', t: '野手に当たる・捕る・送球（P2 から）', st: '未対応' },
  { k: 'ruling', t: '本塁打・エンタイトルツーベースなどの判定と記録（P3 から。P1 の結果は「越えた」「当たった」まで）', st: '未対応' },
]);
// 試験・調べもの用の入口（試合からは呼ばない）
const BP = Object.freeze({ VER: BP_VER, COVERAGE: BP_COVERAGE, D: BP_D, BASE: BP_BASE, U: bpU, PARAM: BP_PARAM, MODES: BP_MODES, STREAMS: BP_STREAMS, cfgCheck: bpCfgCheck, config: bpConfig, CFG0: BP_CFG0, hash: bpHash, rng: bpRng, launch: bpLaunch, acc: bpAcc, parkFrom: bpParkFrom, parkOf: bpParkOf, PARK_STD: BP_PARK_STD, surface: bpSurface, fly: bpFly, phi: bpPhi, along: bpAlong });
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bp = BP; } catch (e) { }
