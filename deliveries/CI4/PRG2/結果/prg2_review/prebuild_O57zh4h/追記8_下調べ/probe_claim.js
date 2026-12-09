const path = require('path'); const hd = process.argv[2];
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 601, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  const r = H.ev(`(() => { const X = prg2Index(), out = [];
    const L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: 'フォーク', zone: lvCourse(0, 'R'), pitcher: '山田 太郎' }, RS = { count: '0ボール2ストライク', outs: '一死', runners: '走者なし', inning: '5回表', agPitch: PT_N.st, agZone: lvCourse(7, 'R') };
    for (const [code, R] of X.rules) { const ms = R.rule[6].map(tp => { const T = X.tpl.get(tp[0]); return T ? prg2ClaimMask(X, T.text) : 0; });
      if (!ms.some(m => m & (128 | 256))) continue;
      const lastDep = R.rule[4].some(c => PRG2_LAST_CONDS.has(c));
      for (const before of [[0, 2], [1, 1]]) { const x = { id: 'P', side: 'R', req: ['st', 7], ag: ['st', 7], before, mask: 0, outs: 1, inn: 5, diff: 1, bt: 0, n: before[0] + before[1] + 1, reject: 0, source: 'C', style: [1, 0, 0] };
        const pv = { t: 'st', z: 9, k: 'ball', az: 9 }, A = prg2Atoms(x, pv, null, null, {}), F = prg2Facts(x, { z: 9, t: 'st', k: 'ball', f: 0 }, null, {});
        const T = X.tpl.get(R.rule[6][0][0]); if (!T.slots.every(k => L[k] != null)) continue; const lab = {}; for (const k of T.slots) lab[k] = L[k];
        const o = prg2Reason({ code, template: T.id, text: prg2Fill(T.text, lab), phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' }, 'PC', { has: () => false }, 'select', { atoms: A, slots: { ...RS, count: before[0] + 'ボール' + before[1] + 'ストライク' }, usedT: new Set(), usedM: new Set(), facts: F });
        out.push({ code, before: before.join('-'), conds: R.rule[4], lastDep, ms, hidden: !!o.hidden, why: o.why, hc: o.hc, v: o.variantId }); } }
    return out; })()`);
  for (const x of r) console.log(JSON.stringify(x)); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
