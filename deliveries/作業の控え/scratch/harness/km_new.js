// 再現チームの追加（34チーム＋日本ハム2011・オリックス2011）と2011年のペナントの試験（ヘッドレス）
// node km_new.js <headlessDir(new)> <headlessDir(old)> <real2011.json> <out.json> [quick]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, realF, outF, quick] = process.argv.slice(2);
const NEW = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'build', 'km_new', 'special_new.json'), 'utf8')).map(s => [s.tid, s.y]);
const REAL = JSON.parse(fs.readFileSync(realF, 'utf8'));
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 600)); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => {
  const { DotHeadless } = require(path.resolve(hdN) + '/headless-api.js');
  // ---- KN-01：名簿のデータ（36チーム）
  {
    const H = new DotHeadless({ seed: 5, quiet: true }); const D = H.ev('kmParse')(); const bad = [], dups = [];
    const info = NEW.map(([t, y]) => { const e = D[`${t}${y}`]; if (!e) { bad.push(`${t}${y}:なし`); return null; }
      const nb = e.b.length, np = e.p.length, b1 = e.b.filter(x => !x.farm).length, p1 = e.p.filter(x => !x.farm).length;
      const nums = [...e.b, ...e.p].map(x => x.num).filter(x => x != null), dup = nums.length - new Set(nums).size;
      const vok = e.b.every(x => x.v && x.v.length === 6 && x.v.every(v => v >= 5 && v <= 99)) && e.p.every(x => x.v && x.v.length === 3 && x.v.every(v => v >= 5 && v <= 99) && x.vel >= 120 && x.vel <= 165);
      if (nb < 20 || np < 18 || b1 !== 13 || p1 !== 13 || !vok) bad.push(`${t}${y}:打${nb}(一軍${b1}) 投${np}(一軍${p1}) 能力${vok ? 'OK' : 'NG'}`);
      if (dup) dups.push(`${t}${y}:${dup}`);
      return `${t}${y}:${nb}+${np}`; });
    // 背番号の重なり：年の途中で入れかわった選手（移籍・退団のあとに同じ番号を別の選手がつけた）は、元のデータの191チームのうち132チームにもある。合否には入れず、記録する
    const oldDup = Object.entries(D).filter(([k]) => !NEW.some(([t, y]) => `${t}${y}` === k)).filter(([, e]) => { const n = [...e.b, ...e.p].map(x => x.num).filter(x => x != null); return n.length !== new Set(n).size; }).length;
    T('KN-01', '追加した36チームの名簿（打者20人以上・投手18人以上・一軍は打者13人・投手13人・能力は5〜99、球速120〜165）', !bad.length && Object.keys(D).length === 191 + NEW.length, { teams: Object.keys(D).length, bad, sample: info.slice(0, 8), dupNew: `${dups.length}/${NEW.length}`, dupOld: `${oldDup}/${Object.keys(D).length - NEW.length}`, dups });
    // ---- KN-02：リーグ編成で選べる年
    const V = H.ev('kmVersions')(); const miss = NEW.filter(([t, y]) => { const v = V.find(x => x.tid === t); return !v || !v.versions.some(z => z.y === y); });
    const v11 = V.map(x => [x.tid, x.versions.some(z => z.y === 2011)]); const all11 = v11.every(x => x[1]);
    T('KN-02', '球団ごとの選べる年に、追加した年が出る。2011年は12球団すべてにある', !miss.length && all11, { miss, y2011: v11 });
    // ---- KN-03：経歴（KM_BIO）・首脳陣・傾向・まとめ
    const BIO = H.ev('KM_BIO'), KS = H.ev('K_STAFF'), KT = H.ev('K_TEND'), KF = H.ev('K13_F'), KMETA = H.ev('KM_META');
    const lack = NEW.filter(([t, y]) => !KS[`${t}${y}`] || !KT[`${t}${y}`] || !KF[`${t}${y}`]).map(([t, y]) => `${t}${y}`);
    const nBio = Object.keys(BIO).filter(k => NEW.some(([t, y]) => k.startsWith(`${t}${y}|`))).length;
    T('KN-03', '36チームの首脳陣（K_STAFF）・監督の傾向（K_TEND）・成績のまとめ（K13_F）があり、選手の経歴（KM_BIO）が入っている', !lack.length && nBio > 1500, { lack, bio: nBio, sampleStaff: KS['H1988'] ? KS['H1988'].slice(0, 4) : null, metaH1988: KMETA['H1988'], metaBW1988: KMETA['BW1988'] });
  }
  // ---- KN-04：チームごとに、その年の球団で始めて試合ができる
  {
    const rows = []; const bad = [];
    for (const [t, y] of (quick ? NEW.slice(0, 6) : NEW)) {
      const H = new DotHeadless({ seed: 3, quiet: true });
      const r = await H.run({ command: 'newSeason', args: { team: t, year: y } });
      const ros = await H.run({ command: 'getRoster', args: { team: t } });
      const g = await H.run({ command: 'advanceGames', args: { n: 3 } });
      const N = H._N(), T0 = N.L.teams[t], P = id => N.L.players[id];
      const ids = [...(T0.bat || []), ...(T0.pit || []), ...(T0.fb || []), ...(T0.fp || [])];
      const real = ids.filter(id => P(id) && P(id).real).length, withCy = ids.filter(id => P(id) && P(id).cyReal).length;
      const nm = T0.name || (H.ev('TEAM')[t] || {}).name;
      const ok = r.ok && ros.ok && g.ok && (g.games || []).length >= 1 && T0.real === `${t}${y}` && real >= 40 && withCy >= 10;
      const KD = H.ev('kmParse')()[`${t}${y}`] || {};
      rows.push({ k: `${t}${y}`, ok, name: nm, kmMgr: KD.mgr || null, sty: KD.sty || null, players: ids.length, real, withCareer: withCy, games: (g.games || []).length, err: (!r.ok && r.error) || (!g.ok && g.error) || null });
      if (!ok) bad.push(rows[rows.length - 1]);
    }
    T('KN-04', 'チームごとに、その年の球団を選んで始め、3日分の試合が進む（実在の選手40人以上・年度別の経歴のある選手10人以上）', !bad.length, { n: rows.length, bad, sample: rows.slice(0, 6) });
  }
  // ---- KN-05：2011年のペナント（12球団すべて2011年）を1シーズン → 実際の2011年の成績とくらべる
  {
    const H = new DotHeadless({ seed: 2011, quiet: true });
    const r = await H.run({ command: 'newSeason', args: { team: 'G', leagueYear: 2011 } });
    const N = H._N(), sp = H.G.state.special || {}, base = H.ev('KM_BASE');
    const all = ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW'].every(t => sp[t] === 2011 && N.L.teams[t].real === `${t}2011`);
    const t0 = Date.now(); const fin = quick ? await H.run({ command: 'advanceGames', args: { n: 20 } }) : await H.run({ command: 'finishSeason' });
    const S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), P = id => N.L.players[id];
    const tm = {}; for (const t of Object.keys(N.L.teams)) tm[t] = { R: 0, H: 0, AB: 0, HR: 0, SB: 0, BB: 0, K: 0, ER: 0, OUT: 0, W: 0, L: 0 };
    for (const [id, a] of Object.entries(S.bs || {})) { const p = P(id); if (!p || !tm[p.team]) continue; const o = tm[p.team]; o.R += +a[B.R] || 0; o.H += +a[B.H] || 0; o.AB += +a[B.AB] || 0; o.HR += +a[B.HR] || 0; o.SB += +a[B.SB] || 0; o.BB += +a[B.BB] || 0; o.K += +a[B.SO] || 0; }
    for (const [id, a] of Object.entries(S.ps || {})) { const p = P(id); if (!p || !tm[p.team]) continue; const o = tm[p.team]; o.ER += +a[Pp.ER] || 0; o.OUT += +a[Pp.OUT] || 0; }
    for (const [t, s] of Object.entries(S.st || {})) if (tm[t]) { tm[t].W = s[0]; tm[t].L = s[1]; }
    const OLD = ['C', 'H', 'M', 'YB'];
    const rows = Object.entries(tm).map(([t, o]) => { const rl = REAL[t] || {}; const g = o.W + o.L + ((S.st[t] || [])[2] || 0) || 1, rg = rl.G || 144;
      return { t, old: OLD.includes(t), W: o.W, L: o.L, avg: +(o.H / Math.max(1, o.AB)).toFixed(3), ravg: rl.avg, HRg: +(o.HR / g * 144).toFixed(0), rHR: rl.HR, Rg: +(o.R / g * 144).toFixed(0), rR: rl.R, era: +(o.ER * 27 / Math.max(1, o.OUT)).toFixed(2), rera: rl.era, SBg: +(o.SB / g * 144).toFixed(0), rSB: rl.SB, rW: rl.W, rL: rl.L }; });
    const lg = rows.reduce((a, x) => { a.HR += x.HRg; a.rHR += x.rHR || 0; a.R += x.Rg; a.rR += x.rR || 0; a.SB += x.SBg; a.rSB += x.rSB || 0; return a; }, { HR: 0, rHR: 0, R: 0, rR: 0, SB: 0, rSB: 0 });
    const mae = (f, g2) => { const a = rows.filter(f); return +(a.reduce((s, x) => s + Math.abs(g2(x)), 0) / Math.max(1, a.length)).toFixed(3); };
    const cmp = { HR_old: mae(x => x.old, x => x.HRg - x.rHR), HR_new: mae(x => !x.old, x => x.HRg - x.rHR), avg_old: mae(x => x.old, x => x.avg - x.ravg), avg_new: mae(x => !x.old, x => x.avg - x.ravg), era_old: mae(x => x.old, x => x.era - x.rera), era_new: mae(x => !x.old, x => x.era - x.rera), R_old: mae(x => x.old, x => x.Rg - x.rR), R_new: mae(x => !x.old, x => x.Rg - x.rR) };
    T('KN-05', '2011年のペナント：12球団すべて2011年の再現チーム・成績の基準の年が2011年で、1シーズン（' + (quick ? '20試合' : '最後まで') + '）進む', r.ok && fin.ok !== false && all && base === 2011, { special: sp, KM_BASE: base, games: S.done, sec: Math.round((Date.now() - t0) / 1000) });
    T('KN-05b', '2011年のペナントのリーグ全体（144試合に換算）を実際の2011年とくらべる（記録。合否は本塁打・得点がそれぞれ実際の±35%）', Math.abs(lg.HR / lg.rHR - 1) <= 0.35 && Math.abs(lg.R / lg.rR - 1) <= 0.35, { league: lg, cmp, rows });
  }
  // ---- KN-06：2004年のペナント（追加したチームを使わない）は、前のエンジンとまったく同じ
  if (hdO) {
    const out = [];
    for (const [lbl, cfg] of [['2004', { team: 'T' }], ['2010', { team: 'G', leagueYear: 2010 }], ['C2011のみ', { team: 'C', year: 2011 }]]) {
      const res = [];
      for (const hd of [hdN, hdO]) {
        const { DotHeadless: DH } = require(path.resolve(hd) + '/headless-api.js'); const H = new DH({ seed: 77, quiet: true });
        await H.run({ command: 'newSeason', args: cfg }); await H.run({ command: 'advanceGames', args: { n: quick ? 3 : 12 } });
        const N = H._N(), S = N.S; res.push(hash(JSON.stringify([S.st, S.bs, S.ps, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team])])));
      }
      out.push({ lbl, new: res[0], old: res[1], same: res[0] === res[1] });
    }
    T('KN-06', '追加したチームを使わないリーグ（2004年・2010年・広島2011年だけ）は、前のエンジンと試合の結果・選手の能力がまったく同じ', out.every(x => x.same), out);
  }
  fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
  process.exit(0);
})();
