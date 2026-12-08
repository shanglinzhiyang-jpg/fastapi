// A5-T11 審査の確かめ（エンジンを読みこまない。headless-live.js だけを偽の DotHeadless に入れて、E1 の印の渡し方を見る）
// node e1_mock.js <headlessDir>
'use strict';
const path = require('path');
const hd = path.resolve(process.argv[2]);
class HeadlessError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
class DotHeadless {}
require(hd + '/headless-live.js')(DotHeadless, HeadlessError);
const out = {};
const mk = (withMark) => {
  const H = new DotHeadless();
  const mark = withMark ? { ci4m: 1, inst: 'i', gen: 0, clock: 10 } : undefined;
  const base = { st: '{}', rng: 1, clk: 0, meta: {}, hm: false, vol: { v: 1 }, bpm: null };
  if (withMark) base.ci4m = mark;
  H._live = { base, pre: { pre: true }, notify: ['every'], plan: null, suggest: false, pend: 1, journal: [[1, { a: 1 }], [6, { b: 1 }]], innings: [{ inning: 1, half: 'top', pa: 0 }, { inning: 2, half: 'top', pa: 5 }], pending: { stamp: 's' } };
  const seen = [];
  // liveResume を偽物に：本物の _liveBegin と同じに、新しい試合采配の base に X.base を入れる
  H.liveResume = async function (X, opt) { seen.push({ X, opt }); if (this._failNext) throw new HeadlessError('LIVE_FAILED', 'x'); this._live = { base: X.base, notify: X.notify, journal: X.journal.slice(), innings: X.innings.slice(), pending: null }; return { ok: true }; };
  return { H, base, mark, seen };
};
(async () => {
  for (const wm of [true, false]) {
    const { H, base, mark, seen } = mk(wm), k = wm ? 'withMark' : 'noMark', o = out[k] = {};
    const e = H.liveExport(); o.exportHasCi4m = 'ci4m' in e.base; o.exportHasVol = 'vol' in e.base;
    const ei = H.liveExportInning({ inning: 2, half: 'top' }); o.exportInningHasCi4m = 'ci4m' in ei.base;
    const r1 = await H.liveRestoreInning({ inning: 2, half: 'top', rng: 'same' });
    const X1 = seen[0].X; o.restore1PassesCi4m = 'ci4m' in X1.base; o.restore1SameMarkRef = X1.base.ci4m === mark; o.restore1HasVol = 'vol' in X1.base;
    o.baseUnchanged = base.ci4m === mark && 'vol' in base; o.preReattached = !!(H._live.pre && H._live.pre.pre); o.returnHasBase = 'base' in r1;
    o.exportAfterHasCi4m = 'ci4m' in H.liveExport().base;
    H._live.innings = [{ inning: 1, half: 'top', pa: 0 }, { inning: 2, half: 'top', pa: 5 }];
    await H.liveRestoreInning({ inning: 1, half: 'top', rng: 'same' }); const X2 = seen[1].X;
    o.restore2SameMarkRef = wm ? X2.base.ci4m === mark : !('ci4m' in X2.base);
    H._failNext = true; let err = null; try { await H.liveRestoreInning({ inning: 1, half: 'top' }); } catch (x) { err = x.code; }
    o.failErr = err; o.liveAfterFail = H._live; o.failPassedCi4m = 'ci4m' in seen[2].X.base;
    let e2 = null; H._live = { base, innings: [], journal: [] }; try { await H.liveRestoreInning({ inning: 9, half: 'top' }); } catch (x) { e2 = x.code; } o.noInningErr = e2; o.liveKeptOnNoInning = !!H._live; o.callsAfterNoInning = seen.length;
  }
  console.log(JSON.stringify({ hd: path.basename(hd), out }, null, 1));
})();
