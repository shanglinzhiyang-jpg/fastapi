// I12 の追加：大会が終わった日に自動で開く画面（ゲームの流れの N.splash から）と、設定「これまでの処理」の画面
// node ui2.js <html> <state.json> <out dir>
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const res = {};
  for (const [w, hh] of [[390, 844], [320, 640]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: hh }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.setDefaultTimeout(300000);
    await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
    await p.waitForTimeout(3000);
    const r = { steps: [] };
    const top = () => p.evaluate(() => { const sc = window.__game.stack.at(-1), m = sc.modal; if (!m) return null; const e = m.stack ? m.stack.at(-1) : null; let tabs = null; try { const pg = e && e.page(e.st); tabs = pg && pg.tabs ? pg.tabs.map(t => t.label) : null; } catch (er) { tabs = ['ERR ' + er.message]; } return { kind: m.kind, title: e ? e.title : m.title, tabs }; });
    const shot = async name => { await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${name}_${w}.png` }); const t = await top(); r.steps.push([name, t]); return t; };
    // 1) 大会が終わった日の画面：ゲームの流れ（画面の更新が N.splash を見つけて intlShow を呼ぶ）で開く
    //    開いている選択肢（読みこんだセーブのシナリオの難易度など）は、選択肢の答えを返して閉じる（modal を消すだけだと処理が止まったままになる）
    const settle = async stopOnRich => { const log = []; for (let i = 0; i < 40; i++) { const st = await p.evaluate(() => { const sc = window.__game.stack.at(-1), m = sc.modal; if (m && m.kind === 'rich') return 'rich:' + (m.stack && m.stack.at(-1) ? m.stack.at(-1).title : ''); if (m && typeof m.res === 'function') { const r = m.res, k = m.kind, t = m.title; sc.modal = null; r(k === 'pick' ? 0 : undefined); return 'resolved:' + k + ':' + (t || ''); } return sc.busy ? 'busy' : 'idle'; }); log.push(st); if (/^rich/.test(st) && stopOnRich) break; if (st === 'idle' && !stopOnRich) break; await p.waitForTimeout(500); } return log.filter((x, i, A) => !(x === 'busy' && A[i - 1] === 'busy')); };
    const closeRich = () => p.evaluate(() => { const sc = window.__game.stack.at(-1), m = sc.modal; if (m && m.kind === 'rich') { const r = m.res; sc.modal = null; if (typeof r === 'function') r(); return 1; } return 0; });
    r.first = await settle(true); await shot('06_splash_first'); await closeRich(); r.first2 = await settle(false);
    for (const [y, kind] of [[2009, 'wbc'], [2019, 'p12'], [2021, 'oly']]) {
      await p.evaluate(([y, kind]) => { const N = window.__tmEval('CUR_N'); const e = (N.IH || []).slice().reverse().find(x => x.y === y && x.kind === kind); N.splash = { y, kind, result: e ? e.result : '', sel: false }; }, [y, kind]);
      r[`log${y}${kind}`] = await settle(true); await shot(`06_splash_${y}${kind}`); await closeRich(); await settle(false);
    }
    // 2) 設定「これまでの処理」：国際大会の画面のタブ（新しい処理のタブは出ず、これまでの記録と設定だけ）
    const openHub = () => p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); const it = ev('tmHubItems')(sc, G, N).find(x => x.lab === '国際大会'); sc.modal = null; sc.rich(it.lab, it.page, { sub: it.sub }); return 1; });
    await p.evaluate(() => window.__intl2.setOn(false)); await openHub(); r.oldTabs = (await shot('07_hub_old')).tabs;
    await p.evaluate(() => { const m = window.__game.stack.at(-1).modal, e = m.stack.at(-1); e.st.tab = 1; e.cache = {}; }); await shot('07_hub_old_set');
    await p.evaluate(() => window.__intl2.setOn(true)); await openHub(); r.newTabs = (await shot('08_hub_new')).tabs;
    res[w] = { ...r, errs: errs.slice(0, 10), nerr: errs.length }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui2.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { nerr: v.nerr, splash: v.steps.filter(s => /^06/.test(s[0])).map(s => [s[0], s[1] && s[1].title, s[1] && s[1].tabs]), first: v.first, first2: v.first2, oldTabs: v.oldTabs, newTabs: v.newTabs }]))));
  process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
