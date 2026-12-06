// 再現チームの3回目の追加（広島2002・2003、日本ハム2022、巨人2003・2006・2013・2017）をブラウザで確かめる
// node km3_ui.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
(async () => {
  const { b, p, errs } = await boot(file);
  await p.setViewportSize({ width: 960, height: 3400 });
  await p.evaluate(() => { try { localStorage.removeItem('dotnpb_meta'); } catch (e) { } const m = document.querySelector('#modeSw button[data-m="bb"]'); if (m && !m.classList.contains('on')) m.click(); document.getElementById('btnNew').click(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#oMode button[data-v="mgr"]').click());
  await p.waitForTimeout(800);
  const pick = async (t, y) => { await p.evaluate(([t, y]) => { const b = document.querySelector(`.lgrow[data-t="${t}"] .yrs button[data-y="${y}"]`); if (b) b.click(); }, [t, y]); await p.waitForTimeout(150); };
  const row = t => p.evaluate(t => { const r = document.querySelector(`.lgrow[data-t="${t}"]`); return r && { nm: r.querySelector('.nm b').textContent, note: r.querySelector('.nm span').textContent, imgLen: (r.querySelector('img').getAttribute('src') || '').length, on: (r.querySelector('.yrs button.on') || { dataset: {} }).dataset.y, yrs: [...r.querySelectorAll('.yrs button')].map(x => +x.dataset.y) }; }, t);
  // ---- UI-01：7チームを選べて、名前・ひとこと・ロゴが出る
  await p.evaluate(() => document.querySelector('#lgTools button[data-a="base"]').click());
  const got = [];
  for (const [t, y] of [['C', 2002], ['C', 2003], ['F', 2022], ['G', 2003], ['G', 2006], ['G', 2013], ['G', 2017]]) {
    await pick(t, y); const r = await row(t); got.push({ k: `${t}${y}`, ...r, ok: !!r && r.on === String(y) && r.nm.startsWith(`${y}年`) && !!r.note && r.imgLen > 50 });
    if (`${t}${y}` === 'G2013') { await pick('C', 2002); await pick('F', 2022); await (await p.$('#leagueCard')).screenshot({ path: path.join(shotDir, 'km3_league.png') }); }
  }
  T('KM3-UI-01', 'リーグ編成で、広島2002・2003、日本ハム2022、巨人2003・2006・2013・2017を選べる。選ぶと球団名・ひとこと・ロゴが出る', got.every(x => x.ok), got.map(x => ({ k: x.k, nm: x.nm, note: x.note, imgLen: x.imgLen, ok: x.ok })));
  // ---- UI-02：率いる球団の説明（巨人2013・日本ハム2022）
  await pick('G', 2013); await pick('F', 2022);
  const note = {};
  for (const t of ['G', 'F']) { await p.evaluate(t => { const b = document.querySelector(`#oTeam button[data-t="${t}"]`); if (b) b.click(); }, t); await p.waitForTimeout(200); note[t] = await p.evaluate(() => document.getElementById('teamNote').textContent); if (t === 'G') await (await p.$('#teamCard')).screenshot({ path: path.join(shotDir, 'km3_team_g2013.png') }); }
  T('KM3-UI-02', '率いる球団に巨人（2013年）・日本ハム（2022年）を選ぶと、球団の説明（監督・中心選手・その年の結果）が出る', /2013年/.test(note.G) && /監督/.test(note.G) && /2022年/.test(note.F) && /監督/.test(note.F), note);
  // ---- UI-03：巨人2013の監督で始める → 日を進めても止まらない
  await p.evaluate(() => { document.querySelector('#oTeam button[data-t="G"]').click(); document.getElementById('btnStart').click(); });
  await p.waitForTimeout(6000);
  const g = await p.evaluate(() => { const G = window.__game, s = G.state, N = s.npb; return { special: s.special, mgrTeam: s.mgrTeam, real: N && N.L.teams.G.real, F: N && N.L.teams.F.real, C: N && N.L.teams.C.real, day: s.day, stack: G.stack.length, abe: N ? Object.values(N.L.players).filter(x => x.team === 'G' && /阿部/.test(x.n)).map(x => x.n) : [] }; });
  await p.setViewportSize({ width: 960, height: 540 }); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(shotDir, 'km3_start_g2013.png') });
  const d = await p.evaluate(() => { const G = window.__game; for (let i = 0; i < 6; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } const N = G.state.npb; return { day: G.state.day, games: N && N.S ? N.S.done : null }; });
  T('KM3-UI-03', '巨人2013（ほかに日本ハム2022）で巨人の監督に就任すると、その再現チームで始まり、日を進めても止まらない', g.real === 'G2013' && g.F === 'F2022' && g.mgrTeam === 'G' && g.abe.length >= 1 && d.day > g.day, { g, d });
  await p.screenshot({ path: path.join(shotDir, 'km3_days.png') });
  T('KM3-UI-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 10));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); T('KM3-UI-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
