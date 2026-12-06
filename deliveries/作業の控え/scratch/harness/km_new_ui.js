// 再現チームの追加・2011年のペナントをブラウザで確かめる（はじめから → 監督 → リーグ編成の「2011年」 → 監督に就任）
// node km_new_ui.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 700)); };
(async () => {
  const { b, p, errs } = await boot(file);
  await p.setViewportSize({ width: 960, height: 3400 }); // リーグ編成のカードがまるごと入る高さ（画面の中のスクロールで切れないように）
  await p.evaluate(() => { try { localStorage.removeItem('dotnpb_meta'); } catch (e) { } const m = document.querySelector('#modeSw button[data-m="bb"]'); if (m && !m.classList.contains('on')) m.click(); document.getElementById('btnNew').click(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#oMode button[data-v="mgr"]').click());
  await p.waitForTimeout(800); // 年のボタンは、ゲームの読みこみのあとに足す（250ミリ秒ごとに確かめる）
  // ---- UI-01：「2011年」のボタンが、2010年と2014年のあいだにある
  const yrs = await p.evaluate(() => [...document.querySelectorAll('#lgTools button.yr')].map(x => x.dataset.a));
  T('UI-01', 'リーグ編成の「12球団をその年にそろえる」に「2011年」のボタンがあり、2010年と2014年のあいだに並ぶ', yrs.includes('y2011') && yrs.indexOf('y2011') === yrs.indexOf('y2010') + 1 && yrs.indexOf('y2014') === yrs.indexOf('y2011') + 1, { yrs });
  // ---- UI-02：押すと12球団すべて2011年
  await p.evaluate(() => document.querySelector('#lgTools button[data-a="y2011"]').click());
  await p.waitForTimeout(300);
  const st = await p.evaluate(() => ({ rows: [...document.querySelectorAll('.lgrow')].map(r => ({ t: r.dataset.t, on: (r.querySelector('.yrs button.on') || {}).dataset ? r.querySelector('.yrs button.on').dataset.y : null, nm: r.querySelector('.nm b').textContent, note: r.querySelector('.nm span').textContent, img: (r.querySelector('img').getAttribute('src') || '').length })), sum: document.getElementById('lgSum').textContent, sub: document.getElementById('startSub').textContent }));
  T('UI-02', '「2011年」を押すと、12球団すべてが2011年になる（球団名・ひとこと・ロゴも出る）', st.rows.length === 12 && st.rows.every(r => r.on === '2011' && /^2011年 /.test(r.nm) && r.note && r.img > 50), st);
  await (await p.$('#leagueCard')).screenshot({ path: path.join(shotDir, 'ui_league_2011.png') });
  // ---- UI-03：南海1988・阪急1988 をそれぞれ選べる（ロゴ・名前）
  const pick = async (t, y) => { await p.evaluate(([t, y]) => { const b = document.querySelector(`.lgrow[data-t="${t}"] .yrs button[data-y="${y}"]`); if (b) b.click(); }, [t, y]); await p.waitForTimeout(150); };
  await p.evaluate(() => document.querySelector('#lgTools button[data-a="base"]').click());
  await pick('H', 1988); await pick('BW', 1988); await pick('Bu', 1989); await pick('G', 1993); await pick('T', 1992); await pick('YB', 2012);
  const r3 = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.lgrow')].map(r => [r.dataset.t, { nm: r.querySelector('.nm b').textContent, note: r.querySelector('.nm span').textContent, img: (r.querySelector('img').getAttribute('src') || '').slice(0, 30), imgLen: (r.querySelector('img').getAttribute('src') || '').length, yrs: [...r.querySelectorAll('.yrs button')].map(x => +x.dataset.y) }])));
  const want = { H: [1988, '南海ホークス'], BW: [1988, '阪急ブレーブス'], Bu: [1989, '近鉄バファローズ'], G: [1993, ''], T: [1992, ''], YB: [2012, '横浜DeNAベイスターズ'] };
  const ok3 = Object.entries(want).every(([t, [y, n]]) => r3[t] && r3[t].nm.startsWith(`${y}年`) && (!n || r3[t].nm.includes(n)) && r3[t].imgLen > 50);
  T('UI-03', '球団ごとに追加した年（南海1988・阪急1988・近鉄1989・巨人1993・阪神1992・DeNA2012）を選べて、名前とロゴが出る', ok3, r3);
  await (await p.$('#leagueCard')).screenshot({ path: path.join(shotDir, 'ui_league_mix.png') });
  // 率いる球団：南海1988
  await p.evaluate(() => { const b = document.querySelector('#oTeam button[data-t="H"]'); if (b) b.click(); });
  await p.waitForTimeout(200);
  const tn = await p.evaluate(() => document.getElementById('teamNote').textContent);
  const lg = await p.evaluate(() => { const L = window.__NPB_LOGOS || {}, r = document.querySelector('.lgrow[data-t="BW"] img'); return { has: !!L.BW_HANKYU, same: !!r && r.getAttribute('src') === L.BW_HANKYU, len: (L.BW_HANKYU || '').length }; });
  T('UI-03b', '阪急1988のロゴが、いただいたブレーブスのロゴ（BW_HANKYU）になる', lg.has && lg.same, lg);
  T('UI-04', '率いる球団に南海（1988年）を選ぶと、球団の説明（監督・中心選手・その年の結果）が出る', /1988年 南海ホークス/.test(tn) && /監督/.test(tn), { teamNote: tn });
  await (await p.$('#teamCard')).screenshot({ path: path.join(shotDir, 'ui_team_nankai1988.png') });
  // ---- UI-04b：阪急1988の監督で始めると、ゲームの中のロゴもブレーブスのロゴ
  { const p2 = (await boot(file)).p; await p2.evaluate(() => { const st = { v: 1, solo: 1, name: '検証 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 }, profile: { familyName: '検証', givenName: '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: 'off', mode: 'mgr', realRoster: true, mgrTeam: 'BW', special: { BW: 1988, H: 1988 } }; const G = window.__game; G.state = st; G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); });
    await p2.waitForTimeout(5000);
    const r = await p2.evaluate(() => { const L = window.__NPB_LOGOS || {}, N = window.__game.state.npb; return { real: N && N.L.teams.BW.real, same: L.BW === L.BW_HANKYU, nankai: L.H === L.H_NANKAI }; });
    T('UI-04b', '阪急1988で始めると、ゲームの中の球団ロゴ（順位・試合など）もブレーブスのロゴになる（南海1988も南海のロゴ）', r.real === 'BW1988' && r.same && r.nankai, r);
    await p2.keyboard.press('KeyZ'); await p2.waitForTimeout(400); await p2.keyboard.press('KeyZ'); await p2.waitForTimeout(600);
    await p2.screenshot({ path: path.join(shotDir, 'ui_hankyu_game.png') }); await p2.context().browser().close(); }
  // ---- UI-05：2011年にそろえて、巨人の監督に就任 → 2011年のペナントが始まる
  await p.evaluate(() => { document.querySelector('#lgTools button[data-a="y2011"]').click(); document.querySelector('#oTeam button[data-t="G"]').click(); document.getElementById('btnStart').click(); });
  await p.waitForTimeout(6000);
  const g = await p.evaluate(() => { const G = window.__game, s = G.state, N = s.npb; return { special: s.special, lgYear: s.lgYear, day: s.day, mgrTeam: s.mgrTeam, stack: G.stack.length, teams: N && N.L ? Object.fromEntries(Object.entries(N.L.teams).map(([t, x]) => [t, x.real || null])) : null, year: N && N.year, nG: N && N.L ? Object.values(N.L.players).filter(x => x.team === 'G').length : 0 }; });
  const ok5 = g.lgYear === 2011 && g.special && ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW'].every(t => g.special[t] === 2011 && g.teams && g.teams[t] === `${t}2011`) && g.stack >= 1;
  T('UI-05', '2011年にそろえて巨人の監督に就任すると、12球団すべて2011年の再現チームで2011年のペナントが始まる', ok5, g);
  await p.setViewportSize({ width: 960, height: 540 });
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(shotDir, 'ui_start_2011.png') });
  // 何日か進める（ゲームの中の「次の日へ」と同じ関数）
  const d = await p.evaluate(() => { const G = window.__game; for (let i = 0; i < 6; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } const N = G.state.npb; return { day: G.state.day, games: N && N.S ? N.S.done : null, st: N && N.S ? N.S.st : null }; });
  T('UI-06', '2011年のペナントで日を進めても止まらない（エラーなし）', d.day > g.day && !errs.length, { d, errs: errs.slice(0, 5) });
  await p.screenshot({ path: path.join(shotDir, 'ui_2011_days.png') });
  T('UI-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 10));
  fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
