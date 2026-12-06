// 縦画面（幅390）で崩れやすい画面を撮る。node shot_ui.js <html> <save> <outDir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, dir] = process.argv.slice(2); const B = await boot(file, { seed: 5 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 4; i++) await days(B.p, 1);
  const show = async (name, expr, tab, sub, title) => { await B.p.evaluate(({ expr, tab, sub, title }) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const page = window.__tmEval(expr); sc.rich(title || '画面', () => page, { sub: sub || '' }); const m = sc.modal; if (m) { const E = m.stack[m.stack.length - 1]; E.st.tab = tab || 0; } }, { expr, tab, sub, title }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/${name}.png` }); };
  const nTabs = await B.ev(`offPage(CUR_N).tabs.length`);
  for (let i = 0; i < nTabs; i++) await show(`off_${i}`, 'offPage(CUR_N)', i, 'オフシーズン・規則・台帳', '編成センター');
  await show('scout', 'tmPageScout(CUR_N)', 0, '外国人・補強候補', 'スカウト');
  await show('dna', 'fdnaPage(CUR_N)', 3, 'チーム特性・伝統・相性', '球団DNA');
  await show('season', 'tmPageSeason(CUR_N)', 3, '', 'シーズンの流れ');
  await show('catcher', 'tmPageCatcher(CUR_N)', 0, '', '捕手');
  await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.pick('首脳陣会議', [{ label: 'バッテリーコーチ：正捕手谷繁を休ませる', sub: '捕手の疲労77（目安60）・7日で4試合' }, { label: '編成部長：外国人ベイカー（外野手）（推定74〜79・5億1000万円）を獲得', sub: '外国人：保有6／8人（契約できる残り2人）・一軍の外国人枠は3／4人' }, { label: '会議を終える' }], { note: '提案は実際の成績・状態から。' }); });
  await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/pick.png` });
  console.log('tabs', nTabs, B.errs.slice(0, 3)); process.exit(0); })();
