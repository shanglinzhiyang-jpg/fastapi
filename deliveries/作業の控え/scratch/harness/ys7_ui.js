// チーム特性「ヤクルトの競り負け」の設定画面（ブラウザ）。node ys7_ui.js <html> <out.json> <shotDir>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs'), path = require('path');
const [file, outF, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const ALL = ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW'];
(async () => {
  const out = {}, errsAll = [];
  for (const yr of [2007, 2004]) {
    const B = await boot(file, { seed: 5 }); await B.p.setViewportSize({ width: 390, height: 844 });
    const L = {}; for (const t of ALL) L[t] = yr; await newMgrGame(B.p, { team: 'S', league: L });
    out[yr] = await B.p.evaluate(async () => {
      const ev = window.__tmEval, N = ev('CUR_N'), log = [];
      const run = async picks => { let i = 0; const sc = { async pick(t, o, opt) { log.push([t, o.length, o[20] ? `${o[20].label}：${o[20].right}` : '', (opt && opt.note || '').slice(0, 160)]); return picks[i++]; }, say(s) { log.push(['say', s]); }, async info() { } }; await ev('npbStadiumMenu')(sc, window.__game, N); };
      const r0 = { label: ev('ys7Label')(N), on: ev('ys7On')(N), cfg: ev('npbCfg')(N).ys07 === undefined ? null : ev('npbCfg')(N).ys07 };
      await run([20, 1, -1]); const r1 = { label: ev('ys7Label')(N), on: ev('ys7On')(N), cfg: ev('npbCfg')(N).ys07 };
      await run([20, 0, -1]); const r2 = { label: ev('ys7Label')(N), on: ev('ys7On')(N), cfg: ev('npbCfg')(N).ys07 };
      return { initial: r0, afterOff: r1, afterOn: r2, log };
    });
    if (yr === 2007) {
      // 設定の画面を撮る（項目の一覧は下までスクロール）
      await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('npbStadiumMenu')(sc, G, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700);
      await B.p.mouse.move(195, 500); for (let i = 0; i < 12; i++) { await B.p.mouse.wheel(0, 400); await B.p.waitForTimeout(60); } await B.p.waitForTimeout(500);
      await B.p.screenshot({ path: path.join(dir, 'ys7_menu_2007.png') });
      await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ys7Menu')(sc, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700);
      await B.p.screenshot({ path: path.join(dir, 'ys7_pick_2007.png') });
      await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); await B.p.waitForTimeout(300);
      // 日を進めても止まらない（ヤクルトの試合で特性が働く）
      await days(B.p, 1); // 試合のデータ（N.S）は開幕の日のあとにできる
      const d0 = await B.ev(`[CUR_N.S.done, (CUR_N.S.st.S||[0,0,0]).slice(0,3)]`);
      await days(B.p, 6);
      const d1 = await B.ev(`[CUR_N.S.done, (CUR_N.S.st.S||[0,0,0]).slice(0,3), ys7Debug(CUR_N)]`);
      out[yr].days = { before: d0, after: d1.slice(0, 2), dbg: d1[2] };
      // 試合の画面の後で、選手・設定の情報が出る画面に戻る（撮影）
      await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ys7Menu')(sc, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700);
      await B.p.screenshot({ path: path.join(dir, 'ys7_pick_after6days.png') });
    } else {
      await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ys7Menu')(sc, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700);
      await B.p.screenshot({ path: path.join(dir, 'ys7_pick_2004.png') });
    }
    out[yr].errs = B.errs.slice(0, 5); errsAll.push(...B.errs); await B.b.close().catch(() => { });
  }
  const a = out[2007], z = out[2004];
  const item = a.log.find(x => x[0] === '球場・リーグ設定');
  T('YS7-UI-01', '2007年（ヤクルトの監督）：球場・リーグ設定の21番目に「チーム特性：ヤクルトの競り負け：あり」が出る。なし→ありに切りかえると表示と設定が一致する', !!item && item[1] === 21 && item[2] === 'チーム特性：ヤクルトの競り負け：あり' && a.initial.on && a.afterOff.label === 'なし' && a.afterOff.cfg === 'off' && !a.afterOff.on && a.afterOn.label === 'あり' && a.afterOn.on, { initial: a.initial, afterOff: a.afterOff, afterOn: a.afterOn, log: a.log.slice(0, 6) });
  const zi = z.log.find(x => x[0] === '球場・リーグ設定');
  T('YS7-UI-02', '2004年：「対象外（ヤクルト2004年）」と出て、ありを選んでも働かない', !!zi && /対象外（ヤクルト2004年）/.test(zi[2]) && !z.initial.on && !z.afterOn.on, { initial: z.initial, afterOn: z.afterOn, item: zi });
  T('YS7-UI-03', '2007年：日を進めても止まらず、ヤクルトの試合で特性が働く（打席を数える）', a.days && a.days.after[0] > a.days.before[0] && a.days.dbg && a.days.dbg.games >= 1 && (a.days.dbg.pa.pit[0] + a.days.dbg.pa.pit[1]) > 0, a.days);
  T('YS7-UI-ERR', 'ページのエラー・コンソールのエラーがない', !errsAll.length, errsAll.slice(0, 10));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('YS7-UI-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
