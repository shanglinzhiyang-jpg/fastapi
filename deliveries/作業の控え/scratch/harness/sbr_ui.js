// 修正30・31（ブラウザ）：倍率と補正がブラウザのゲームでも同じに入り、日を進めても止まらない。node sbr_ui.js <html> <headlessDir> <out.json>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs'), path = require('path');
const [file, hd, outF] = process.argv.slice(2);
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const ALL = ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW'];
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const out = {}, errs = []; const H0 = new DotHeadless({ seed: 1, quiet: true }); await H0.run({ command: 'newSeason', args: { team: 'G' } }); const VERS = {}; for (const v of H0.API.kmVersions()) VERS[v.tid] = v.versions.map(x => x.y);
  for (const [lbl, team, yr] of [['2004', 'G', 2004], ['2003', 'C', 2003]]) {
    const B = await boot(file, { seed: 5 }); await B.p.setViewportSize({ width: 390, height: 844 });
    const L = {}; for (const t of ALL) L[t] = (VERS[t] || []).includes(yr) ? yr : 2004; await newMgrGame(B.p, { team, league: L }); // その年の名簿がある球団だけ（ゲームのリーグ編成と同じ）
    const info = await B.ev(`['G','T','D','YB','C','S','H','L','F','M','Bu','BW'].map(t => sbRealInfo(t))`);
    const pj = await B.ev(`Object.values(CUR_N.L.players).filter(p => p.team === 'C' && p.kkey && p.kkey.startsWith('C2003|') && p.padjB).map(p => [p.kkey, +(p.padjB0 ? p.padjB0.hr : p.padjB.hr).toFixed(6)]).slice(0, 8)`);
    await days(B.p, 1); const d0 = await B.ev(`CUR_N.S.done`); await days(B.p, 6);
    const d1 = await B.ev(`[CUR_N.S.done, Object.values(CUR_N.S.bs || {}).reduce((s, a) => s + (+a[B.SB] || 0), 0)]`);
    out[lbl] = { info, pj, done: [d0, d1[0]], sb: d1[1] }; errs.push(...B.errs); await B.b.close().catch(() => { });
    // 同じ設定のヘッドレス
    const H = new DotHeadless({ seed: 5, quiet: true }); await H.run({ command: 'newSeason', args: yr === 2004 ? { team } : { team, year: yr, leagueYear: yr } });
    out[lbl].hl = { info: ALL.map(t => H.ev('sbRealInfo')(t)), pj: Object.values(H._N().L.players).filter(p => p.team === 'C' && p.kkey && p.kkey.startsWith('C2003|') && p.padjB).map(p => [p.kkey, +(p.padjB0 ? p.padjB0.hr : p.padjB.hr).toFixed(6)]).slice(0, 8) };
  }
  const a = out['2004'], c = out['2003'];
  T('SBR-UI-01', 'ブラウザ：12球団の倍率が、同じ年のヘッドレスと同じ（2004年・2003年）', JSON.stringify(a.info) === JSON.stringify(a.hl.info) && JSON.stringify(c.info) === JSON.stringify(c.hl.info) && a.info.every(x => x.known), { b2004: a.info.map(x => x.tid + x.y + ':' + x.f), b2003: c.info.map(x => x.tid + x.y + ':' + x.f) });
  T('SBR-UI-02', 'ブラウザ：広島2003の打者の本塁打の補正（もとの値）が、ヘッドレスと同じ', c.pj.length >= 5 && JSON.stringify(c.pj.map(x => x[1]).sort()) === JSON.stringify(c.hl.pj.map(x => x[1]).sort()), { browser: c.pj, headless: c.hl.pj });
  T('SBR-UI-03', 'ブラウザ：日を進めても止まらず、盗塁が記録される（2004年・2003年、7日）', a.done[1] > a.done[0] && c.done[1] > c.done[0] && a.sb > 0 && c.sb > 0, { y2004: { done: a.done, sb: a.sb }, y2003: { done: c.done, sb: c.sb } });
  T('SBR-UI-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 10));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('SBR-UI-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
