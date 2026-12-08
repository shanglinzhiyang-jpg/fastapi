// ===== S1-A：打者のコースの得意・不得意（zoneHot）のキャッシュの直し（2026-12-06） =====
// 前の版：鍵は能力を10きざみに丸めた値、値は最初に呼ばれたときの丸める前の能力で計算。3000件を超えると全部消す。
//   → 呼ぶ順・消す時点・常駐か読みなおしかで、同じ鍵の値が変わりえた（捕手リードAI 1035 FINAL の入力 heat が変わる）。
// この版：鍵＝値を決める入力そのもの（id・丸めない pow・丸めない con・左打ちか）。値は鍵の中身だけから計算する（式は元の zoneHot と同じ）。
//   → キャッシュの有無・消す時点・消す順・作る順・上限・常駐か読みなおしかで、同じ入力から同じ値（消すと計算の時間がかかるだけ）。
// 上限 3000 は残す。ZS1 は試験と測定のためのつまみと数（セーブに入らない。画面にも出さない）。1035 FINAL の区間は変えない。
const ZS1 = { mode: 'clear', cap: 3000, off: false, calls: 0, hit: 0, miss: 0, purge: 0, evict: 0, peak: 0 };
const ZS1_MAP = new Map();
// 値の計算（元の zoneHot の式そのまま。入力は引数だけ）
function zs1Calc(id, pow, con, lhb) {
  const R = sRand(hashStr(String(id)) + 77), inC = lhb ? 2 : 0, outC = lhb ? 0 : 2;
  const pw = (pow - 50) / 50, cn = (con - 50) / 50;
  const h = [];
  for (let z = 0; z < ZN; z++) {
    let v = 1;
    if (z < 9) { const row = Math.floor(z / 3), col = z % 3; if (z === 4) v += 0.18; if (col === inC) v += 0.12 * pw; if (row === 0) v += 0.1 * pw; if (col === outC) v += 0.1 * cn - 0.06; if (row === 2) v -= 0.08 - 0.06 * cn; if (row === 2 && col === outC) v -= 0.1; }
    else v = 0.55 + 0.1 * cn;
    v += (R() - 0.5) * 0.34;
    h.push(clamp(v, 0.45, 1.6));
  }
  return h;
}
function zs1Clear() { ZS1_MAP.clear(); }
function zs1Reset() { ZS1.calls = ZS1.hit = ZS1.miss = ZS1.purge = ZS1.evict = 0; ZS1.peak = ZS1_MAP.size; }
function zs1Stats() { return { mode: ZS1.mode, cap: ZS1.cap, off: ZS1.off, size: ZS1_MAP.size, calls: ZS1.calls, hit: ZS1.hit, miss: ZS1.miss, purge: ZS1.purge, evict: ZS1.evict, peak: ZS1.peak, hitRate: ZS1.calls ? ZS1.hit / ZS1.calls : null }; }
zoneHot = function zoneHotS1(id, b) {
  const pow = num(b.pow), con = num(b.con), lhb = b.bt === 'L';
  ZS1.calls++;
  if (ZS1.off || !(ZS1.cap > 0)) { ZS1.miss++; return zs1Calc(id, pow, con, lhb); }
  const key = String(id) + '|' + pow + '|' + con + '|' + (lhb ? 'L' : 'R');
  let h = ZS1_MAP.get(key);
  if (h !== undefined) {
    ZS1.hit++;
    if (ZS1.mode === 'lru') { ZS1_MAP.delete(key); ZS1_MAP.set(key, h); }
    return h;
  }
  ZS1.miss++;
  h = zs1Calc(id, pow, con, lhb);
  if (ZS1_MAP.size >= ZS1.cap) {
    if (ZS1.mode === 'lru') { while (ZS1_MAP.size >= ZS1.cap) { ZS1_MAP.delete(ZS1_MAP.keys().next().value); ZS1.evict++; } }
    else if (ZS1.mode !== 'none') { ZS1_MAP.clear(); ZS1.purge++; }
  }
  ZS1_MAP.set(key, h);
  if (ZS1_MAP.size > ZS1.peak) ZS1.peak = ZS1_MAP.size;
  return h;
};
