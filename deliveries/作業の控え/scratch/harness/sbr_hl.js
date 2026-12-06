// 修正30（実在の球団の盗塁数に近づける）・修正31（広島2003の本塁打）の試験（ヘッドレス）
// node sbr_hl.js <headlessDir(new)> <headlessDir(old)> <out.json> <シーズンの結果：前（old で measure.js）> <シーズンの結果：後（new で measure.js）>
//  シーズンの結果は sbr_measure.js（12球団をその年にそろえて1シーズン。sbr_batch.sh で年×種を流す）の json のフォルダ
//  実際のチームの数字は sbr_real_teams.json（sbr_real_teams.py で 2689web.com の各球団のページから数えたもの）
const fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const [hdN, hdO, outF, dirB, dirA] = process.argv.slice(2);
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 3000)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const REAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'sbr_real_teams.json'), 'utf8'));
const stateHash = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj]), H._rngState()])); };
const mean = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length), median = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };
// シーズンの結果のフォルダ → その年にそろった球団ごとの（種の平均・実際の試合数に換算）
function readDir(dir) {
  const acc = {}, lg = {}, c03 = { HR: [], pl: {} };
  for (const f of fs.readdirSync(dir).filter(x => /^Y\d{4}s\d+\.json$/.test(x))) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), y = +j.spec.slice(1, 5);
    for (const [t, o] of Object.entries(j.team)) { const yr = j.sp[t] || 2004; if (yr !== y || !o.G) continue; const k = t + y, r = REAL[k]; if (!r) continue; const g = r.G / o.G;
      const a = acc[k] = acc[k] || { SB: [], CS: [], HR: [], H: [], AB: [], n: 0 }; a.SB.push(o.SB * g); a.CS.push(o.CS * g); a.HR.push(o.HR * g); a.H.push(o.H); a.AB.push(o.AB); a.n++;
      if (k === 'C2003') c03.HR.push(o.HR * g); }
    if (y === 2003) for (const p of Object.values(j.pl)) if (p.k && p.k.startsWith('C2003|')) { const q = c03.pl[p.k] = c03.pl[p.k] || { n: p.n, PA: 0, HR: 0, seeds: 0 }; q.PA += p.PA; q.HR += p.HR; q.seeds++; }
  }
  const rows = Object.entries(acc).map(([k, a]) => ({ k, y: +k.slice(-4), n: a.n, SB: mean(a.SB), CS: mean(a.CS), HR: mean(a.HR), avg: a.H.reduce((s, x) => s + x, 0) / Math.max(1, a.AB.reduce((s, x) => s + x, 0)), rSB: REAL[k].SB, rCS: REAL[k].CS, rHR: REAL[k].HR }));
  return { rows, c03 };
}
function stats(rows) {
  const r = rows.map(x => x.SB / Math.max(1, x.rSB)), below = rows.filter(x => x.SB < x.rSB * 0.85).length, above = rows.filter(x => x.SB > x.rSB * 1.15).length;
  const byY = {}; for (const x of rows) { const o = byY[x.y] = byY[x.y] || { sb: 0, rsb: 0, n: 0 }; o.sb += x.SB; o.rsb += x.rSB; o.n++; }
  const yr = Object.entries(byY).filter(([, o]) => o.n >= 4).map(([y, o]) => ({ y: +y, n: o.n, sb: Math.round(o.sb), rsb: o.rsb, r: +(o.sb / o.rsb).toFixed(2) }));
  const sb = rows.reduce((s, x) => s + x.SB, 0), cs = rows.reduce((s, x) => s + x.CS, 0), rsb = rows.reduce((s, x) => s + x.rSB, 0), rcs = rows.reduce((s, x) => s + x.rCS, 0);
  return { teams: rows.length, ratioMean: +mean(r).toFixed(3), ratioMedian: +median(r).toFixed(3), below15: below, above15: above, mae: +mean(rows.map(x => Math.abs(x.SB - x.rSB))).toFixed(1), total: Math.round(sb), realTotal: rsb,
    succ: +(sb / Math.max(1, sb + cs)).toFixed(3), realSucc: +(rsb / Math.max(1, rsb + rcs)).toFixed(3), hrRatio: +mean(rows.map(x => x.HR / Math.max(1, x.rHR))).toFixed(3), years: yr };
}
(async () => {
  const { DotHeadless } = require(path.resolve(hdN) + '/headless-api.js');
  const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
  const wdir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbr-'));
  // ---- SBR-01：切ると（SB_REAL.on=false・HR03.on=false）前のエンジンとまったく同じ
  {
    const out = [];
    for (const [lbl, cfg, n, seed] of [['2004年のペナント1シーズン', { team: 'T' }, 0, 77], ['2003年（広島の監督）30試合', { team: 'C', year: 2003, leagueYear: 2003 }, 30, 78], ['2011年のペナント20試合', { team: 'G', leagueYear: 2011 }, 20, 79]]) {
      const hs = [];
      for (const [DH, off] of [[DotHeadless, true], [DO, false]]) { const H = new DH({ seed, quiet: true }); if (off) { H.ev('SB_REAL.on=false'); H.ev('HR03.on=false'); }
        await H.run({ command: 'newSeason', args: cfg }); if (n) await H.run({ command: 'advanceGames', args: { n } }); else await H.run({ command: 'finishSeason' }); hs.push(stateHash(H)); }
      out.push({ lbl, newOff: hs[0], old: hs[1], same: hs[0] === hs[1] });
    }
    T('SBR-01', '修正30・31を切ると（SB_REAL.on=false・HR03.on=false）、前のエンジンと試合の結果・選手・乱数がまったく同じ（2004年1シーズン・2003年30試合・2011年20試合）', out.every(x => x.same), out);
  }
  // ---- SBR-02：倍率がすべての球団・年にある。入れると試合が変わる
  {
    const out = {};
    for (const [lbl, cfg] of [['2004', { team: 'G' }], ['2003', { team: 'C', year: 2003, leagueYear: 2003 }], ['2013', { team: 'G', year: 2013, leagueYear: 2013 }]]) {
      const H = new DotHeadless({ seed: 5, quiet: true }); await H.run({ command: 'newSeason', args: cfg });
      out[lbl] = ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'F', 'M', 'L', 'BW', 'Bu'].map(t => H.ev('sbRealInfo')(t));
    }
    const nTab = Object.keys(new DotHeadless({ seed: 1, quiet: true }).ev('SB_REAL.f')).length;
    const allKnown = Object.values(out).every(a => a.every(x => x.known && x.f > 0.29 && x.f < 6.01));
    const hA = []; for (const DH of [DotHeadless, DO]) { const H = new DH({ seed: 33, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'D' } }); await H.run({ command: 'advanceGames', args: { n: 20 } }); hA.push(stateHash(H)); }
    T('SBR-02', 'ゲームに入っている実在の球団・年（234）すべてに倍率がある（0.3〜6倍）。入れると前のエンジンと試合が変わる', nTab === 234 && allKnown && hA[0] !== hA[1], { tableSize: nTab, sample: out, changed: hA[0] !== hA[1] });
  }
  // ---- SBR-03〜05：シーズンの結果（年×種）を実際とくらべる
  const B = readDir(dirB), A = readDir(dirA), sB = stats(B.rows), sA = stats(A.rows);
  {
    const yrOk = sA.years.every(x => Math.abs(x.r - 1) <= 0.15);
    T('SBR-03', 'チームの盗塁を実際とくらべる（12球団をその年にそろえたリーグで1シーズンずつ。その年にそろった球団だけ）。直したあと：比の平均・中央が0.9〜1.1、15%以上少ない球団が全体の2割以下、誤差の平均が前の6割以下、年ごとのリーグ全体（4球団以上）が実際の±15%',
      sA.ratioMean >= 0.9 && sA.ratioMean <= 1.1 && sA.ratioMedian >= 0.9 && sA.ratioMedian <= 1.1 && sA.below15 <= sA.teams * 0.2 && sA.mae <= sB.mae * 0.6 && yrOk,
      { before: Object.assign({}, sB, { years: undefined }), after: Object.assign({}, sA, { years: undefined }), yearsBefore: sB.years, yearsAfter: sA.years, yearsOut: sA.years.filter(x => Math.abs(x.r - 1) > 0.15) });
  }
  {
    T('SBR-04', '盗塁の成功率が実際の±5ポイント。チームの本塁打（実際との比の平均）が前の±3%（盗塁のほかは大きく変えない）',
      Math.abs(sA.succ - sA.realSucc) <= 0.05 && Math.abs(sA.hrRatio - sB.hrRatio) <= 0.03, { succBefore: sB.succ, succAfter: sA.succ, realSucc: sA.realSucc, hrRatioBefore: sB.hrRatio, hrRatioAfter: sA.hrRatio });
  }
  {
    const worst = A.rows.map(x => ({ k: x.k, sb: Math.round(x.SB), rsb: x.rSB, r: +(x.SB / Math.max(1, x.rSB)).toFixed(2), seeds: x.n })).sort((a, b) => Math.abs(Math.log(b.r || 0.01)) - Math.abs(Math.log(a.r || 0.01))).slice(0, 15);
    const y04 = A.rows.filter(x => x.y === 2004).map(x => ({ k: x.k, sb: Math.round(x.SB), rsb: x.rSB })), y04b = B.rows.filter(x => x.y === 2004).map(x => ({ k: x.k, sb: Math.round(x.SB), rsb: x.rSB }));
    T('SBR-05', '（記録）実際との差が大きい球団・初期設定の2004年の12球団（前・後）', true, { worst, y2004after: y04, y2004before: y04b });
  }
  // ---- SBR-06：セーブ・読みこみで同じ（倍率は名簿の年から毎回決まる。セーブに何も足さない）
  {
    const H = new DotHeadless({ seed: 21, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'C', year: 2003, leagueYear: 2003 } }); await H.run({ command: 'advanceGames', args: { n: 40 } });
    const f = path.join(wdir, 'mid.json'); await H.run({ command: 'exportSave', args: { path: f } }); const info0 = ['C', 'G', 'D'].map(t => H.ev('sbRealInfo')(t));
    const hs = []; let info1 = null;
    for (let i = 0; i < 2; i++) { const L = new DotHeadless({ seed: 21, quiet: true }); await L.run({ command: 'loadSave', args: { path: f } }); if (!i) info1 = ['C', 'G', 'D'].map(t => L.ev('sbRealInfo')(t)); await L.run({ command: 'advanceGames', args: { n: 10 } }); hs.push(stateHash(L)); }
    const sv = JSON.parse(fs.readFileSync(f, 'utf8')), extra = /SB_REAL|sbReal|HR03/.test(JSON.stringify(sv));
    T('SBR-06', '2003年（広島）40試合でセーブ→読みこみ：倍率が同じ。読みこんで10試合進めると2回とも同じ。セーブに新しい値は入らない', JSON.stringify(info0) === JSON.stringify(info1) && hs[0] === hs[1] && !extra, { info0, info1, resume: hs, saveHasNew: extra });
  }
  // ---- HR3-01：広島2003の本塁打（シーズンの結果）
  {
    const hb = mean(B.c03.HR), ha = mean(A.c03.HR), pl = Object.entries(A.c03.pl).map(([k, q]) => ({ k, n: q.n, PA: Math.round(q.PA / q.seeds), HR: +(q.HR / q.seeds).toFixed(1) })).sort((a, b) => b.PA - a.PA).slice(0, 14);
    T('HR3-01', '広島2003の本塁打（2003年にそろえたリーグで1シーズン・種の平均・140試合に換算）が実際（153本）の±12%', A.c03.HR.length >= 2 && Math.abs(ha / 153 - 1) <= 0.12, { before: +hb.toFixed(1), beforeSeeds: B.c03.HR.map(x => Math.round(x)), after: +ha.toFixed(1), afterSeeds: A.c03.HR.map(x => Math.round(x)), real: 153, players: pl });
  }
  // ---- HR3-02：能力は変えない。補正は広島2003の打者の本塁打だけ
  {
    const snap = async DH => { const H = new DH({ seed: 9, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'C', year: 2003, leagueYear: 2003 } }); const N = H._N(), m = H.ev('typeof HR03 === "undefined" ? null : HR03.m'), o = {};
      for (const p of Object.values(N.L.players)) o[p.team + '|' + p.n + '|' + (p.kkey || '')] = { ab: [p.con, p.pow, p.eye, p.spd, p.fld, p.arm, p.vel, p.ctl, p.sta, p.brk, (p.tr || []).join(',')].join('/'), pj: p.padjB || p.padjP || null, k: p.kkey }; return { o, m }; };
    const a = await snap(DotHeadless), b = await snap(DO); let abDiff = 0, pjOther = 0, hrOk = 0, hrBad = [], n = 0;
    for (const [k, x] of Object.entries(a.o)) { const y = b.o[k]; if (!y) { abDiff++; continue; } n++; if (x.ab !== y.ab) abDiff++;
      const isC = x.k && x.k.startsWith('C2003|') && a.m[x.k] != null;
      if (!isC) { if (JSON.stringify(x.pj) !== JSON.stringify(y.pj)) pjOther++; continue; }
      const r = x.pj.hr / y.pj.hr, ok = Math.abs(r - a.m[x.k]) < 1e-6 && ['k', 'bb', 'h', 'sb'].every(q => Math.abs(x.pj[q] - y.pj[q]) < 1e-12); if (ok) hrOk++; else hrBad.push({ k: x.k, r, m: a.m[x.k] }); }
    T('HR3-02', '名簿を作ったとき：全選手の能力・特殊能力が前と同じ。広島2003の打者だけ、本塁打の補正が表の倍率どおり（ほかの補正は同じ）。ほかの選手の補正は前と同じ', abDiff === 0 && pjOther === 0 && hrOk === Object.keys(a.m).filter(k => Object.values(a.o).some(x => x.k === k)).length && !hrBad.length, { players: n, abilityDiff: abDiff, otherPadjDiff: pjOther, c2003Ok: hrOk, bad: hrBad.slice(0, 5) });
  }
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('SBR-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
