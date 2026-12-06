// 再現チームの3回目の追加（広島2002・広島2003・日本ハム2022・巨人2017・巨人2003・巨人2006・巨人2013）の試験（ヘッドレス）
// node km3.js <headlessDir(new)> <headlessDir(old)> <real7.json> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, realF, outF] = process.argv.slice(2);
const NEW = [['C', 2002], ['C', 2003], ['F', 2022], ['G', 2017], ['G', 2003], ['G', 2006], ['G', 2013]];
const REAL = JSON.parse(fs.readFileSync(realF, 'utf8'));
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => {
  const { DotHeadless } = require(path.resolve(hdN) + '/headless-api.js');
  const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
  // ---- KN3-01：7チームの名簿・前からあるチームは1つも変わらない
  {
    const H = new DotHeadless({ seed: 5, quiet: true }), Ho = new DO({ seed: 5, quiet: true });
    const D = H.ev('kmParse')(), Do = Ho.ev('kmParse')(); const bad = [];
    const info = NEW.map(([t, y]) => { const e = D[`${t}${y}`]; if (!e) { bad.push(`${t}${y}:なし`); return null; }
      const nb = e.b.length, np = e.p.length, b1 = e.b.filter(x => !x.farm).length, p1 = e.p.filter(x => !x.farm).length;
      const vok = e.b.every(x => x.v && x.v.length === 6 && x.v.every(v => v >= 5 && v <= 99)) && e.p.every(x => x.v && x.v.length === 3 && x.v.every(v => v >= 5 && v <= 99) && x.vel >= 120 && x.vel <= 165);
      if (nb < 20 || np < 18 || b1 !== 13 || p1 !== 13 || !vok) bad.push(`${t}${y}:打${nb}(一軍${b1}) 投${np}(一軍${p1}) 能力${vok ? 'OK' : 'NG'}`);
      return { k: `${t}${y}`, mgr: e.mgr, bat: nb, pit: np, star: e.b.filter(x => !x.farm).slice(0, 3).map(x => x.n) }; });
    const oldSame = Object.keys(Do).filter(k => JSON.stringify(D[k]) !== JSON.stringify(Do[k]));
    T('KN3-01', '追加した7チームの名簿（打者20人以上・投手18人以上・一軍は打者13人・投手13人・能力は5〜99、球速120〜165）。前からある227チームは1つも変わらない', !bad.length && Object.keys(D).length === Object.keys(Do).length + 7 && !oldSame.length, { teams: [Object.keys(Do).length, Object.keys(D).length], bad, changedOld: oldSame.slice(0, 5), info });
    // ---- KN3-02：選べる年
    const V = H.ev('kmVersions')(); const miss = NEW.filter(([t, y]) => { const v = V.find(x => x.tid === t); return !v || !v.versions.some(z => z.y === y); });
    T('KN3-02', '球団ごとの選べる年に、追加した年が出る（広島2002・2003、日本ハム2022、巨人2003・2006・2013・2017）', !miss.length, { miss, G: (V.find(x => x.tid === 'G') || { versions: [] }).versions.map(z => z.y), C: (V.find(x => x.tid === 'C') || { versions: [] }).versions.map(z => z.y), F: (V.find(x => x.tid === 'F') || { versions: [] }).versions.map(z => z.y) });
    // ---- KN3-03：首脳陣・傾向・まとめ・経歴・球団名と球場
    const BIO = H.ev('KM_BIO'), KS = H.ev('K_STAFF'), KT = H.ev('K_TEND'), KF = H.ev('K13_F'), KM = H.ev('KM_META'), SP = H.ev('KM_SPECIAL');
    const lack = NEW.filter(([t, y]) => !KS[`${t}${y}`] || !KT[`${t}${y}`] || !KF[`${t}${y}`] || !SP.some(s => s.tid === t && s.y === y) || !KM[`${t}${y}`]).map(([t, y]) => `${t}${y}`);
    const nBio = NEW.map(([t, y]) => [`${t}${y}`, Object.keys(BIO).filter(k => k.startsWith(`${t}${y}|`)).length]);
    const notes = NEW.map(([t, y]) => [`${t}${y}`, (SP.find(s => s.tid === t && s.y === y) || {}).note, KM[`${t}${y}`], (KF[`${t}${y}`] || {}).W, (KF[`${t}${y}`] || {}).L, (KF[`${t}${y}`] || {}).rank]);
    T('KN3-03', '7チームの首脳陣・監督の傾向・成績のまとめ・選べる球団の説明・球団名と球場があり、選手の経歴が入っている', !lack.length && nBio.every(x => x[1] >= 40), { lack, bio: nBio, notes, staffG2013: (KS['G2013'] || []).slice(0, 4) });
  }
  // ---- KN3-04：チームごとに、その年の球団で始めて試合ができる
  {
    const rows = [], bad = [];
    for (const [t, y] of NEW) {
      const H = new DotHeadless({ seed: 3, quiet: true });
      const r = await H.run({ command: 'newSeason', args: { team: t, year: y } });
      const g = await H.run({ command: 'advanceGames', args: { n: 3 } });
      const N = H._N(), T0 = N.L.teams[t], P = id => N.L.players[id];
      const ids = [...(T0.bat || []), ...(T0.pit || []), ...(T0.fb || []), ...(T0.fp || [])];
      const real = ids.filter(id => P(id) && P(id).real).length, withCy = ids.filter(id => P(id) && P(id).cyReal).length;
      const ok = r.ok && g.ok && (g.games || []).length >= 1 && T0.real === `${t}${y}` && real >= 40 && withCy >= 10 && !(H.errors || []).length;
      rows.push({ k: `${t}${y}`, ok, name: T0.name || null, players: ids.length, real, withCareer: withCy, games: (g.games || []).length, err: (!r.ok && r.error) || (!g.ok && g.error) || null });
      if (!ok) bad.push(rows[rows.length - 1]);
    }
    T('KN3-04', '7チームそれぞれ、その年の球団を選んで始め、3日分の試合が進む（実在の選手40人以上・年度別の経歴のある選手10人以上・エラーなし）', !bad.length, { bad, rows });
  }
  // ---- KN3-05：その年の球団でシーズンを最後まで → 実際のチーム成績とくらべる（記録。合否はゆるい範囲）
  {
    const rows = [];
    for (const [t, y] of NEW) {
      const H = new DotHeadless({ seed: 100 + y, quiet: true });
      const r = await H.run({ command: 'newSeason', args: { team: t, year: y, leagueYear: y } });
      const fin = await H.run({ command: 'finishSeason' });
      const N = H._N(), S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), P = id => N.L.players[id], sp = H.G.state.special || {};
      const o = { R: 0, H: 0, AB: 0, HR: 0, SB: 0, ER: 0, OUT: 0 };
      for (const [id, a] of Object.entries(S.bs || {})) { const p = P(id); if (!p || p.team !== t) continue; o.R += +a[B.R] || 0; o.H += +a[B.H] || 0; o.AB += +a[B.AB] || 0; o.HR += +a[B.HR] || 0; o.SB += +a[B.SB] || 0; }
      for (const [id, a] of Object.entries(S.ps || {})) { const p = P(id); if (!p || p.team !== t) continue; o.ER += +a[Pp.ER] || 0; o.OUT += +a[Pp.OUT] || 0; }
      const st = S.st[t] || [0, 0, 0], g = st[0] + st[1] + st[2] || 1, rl = REAL[`${t}${y}`], k = rl.G / g;
      const sameYear = Object.entries(sp).filter(([, v]) => v === y).map(([tt]) => tt);
      const row = { k: `${t}${y}`, games: g, W: st[0], L: st[1], rW: rl.W, rL: rl.L, avg: +(o.H / Math.max(1, o.AB)).toFixed(3), ravg: rl.avg, HR: Math.round(o.HR * k), rHR: rl.HR, R: Math.round(o.R * k), rR: rl.R, SB: Math.round(o.SB * k), rSB: rl.SB, era: +(o.ER * 27 / Math.max(1, o.OUT)).toFixed(2), rera: rl.era, sameYearTeams: sameYear, err: (H.errors || []).slice(0, 2) };
      row.ok = r.ok && fin.ok !== false && g >= 120 && !row.err.length && Math.abs(row.avg - row.ravg) <= 0.03 && Math.abs(row.era - row.rera) <= 1.0 && Math.abs(row.HR / row.rHR - 1) <= 0.4 && Math.abs(row.R / row.rR - 1) <= 0.3;
      rows.push(row); console.log(JSON.stringify(row));
    }
    const mae = f => +(rows.reduce((s, x) => s + Math.abs(f(x)), 0) / rows.length).toFixed(3);
    T('KN3-05', '7チームそれぞれ、その年の球団でシーズンを最後まで（その年の球団がある球団はその年、ない球団は2004年）。チームの成績を実際とくらべる（記録。合否はゆるい範囲：打率±.030・防御率±1.00・本塁打±40%・得点±30%）', rows.every(x => x.ok), { mae: { avg: mae(x => x.avg - x.ravg), era: mae(x => x.era - x.rera), HR: mae(x => x.HR - x.rHR), R: mae(x => x.R - x.rR) }, rows });
  }
  // ---- KN3-06：追加したチームを使わないリーグは、前のエンジン（headless87）とまったく同じ
  {
    const out = [];
    for (const [lbl, cfg, n] of [['2004（ふつうのペナント）', { team: 'T' }, 0], ['2011年のペナント', { team: 'G', leagueYear: 2011 }, 20], ['広島2011だけ', { team: 'C', year: 2011 }, 20]]) {
      const res = [];
      for (const DH of [DotHeadless, DO]) { const H = new DH({ seed: 77, quiet: true }); await H.run({ command: 'newSeason', args: cfg }); if (n) await H.run({ command: 'advanceGames', args: { n } }); else await H.run({ command: 'finishSeason' });
        const N = H._N(), S = N.S; res.push(hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj]), H._rngState()]))); }
      out.push({ lbl, new: res[0], old: res[1], same: res[0] === res[1] });
    }
    T('KN3-06', '追加したチームを使わないリーグ（2004年のペナント1シーズン・2011年のペナント20日・広島2011だけ20日）は、前のエンジンと試合の結果・選手・乱数がまったく同じ', out.every(x => x.same), out);
  }
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
  process.exit(0);
})().catch(e => { console.error(e); T('KN3-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
