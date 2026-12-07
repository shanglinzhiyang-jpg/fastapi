// CI4 本体 第A段 A5（ブラウザ）：「プレーの設定」の説明の文に CI4 のモードの行が出るか（写真と、pick に渡された題名・項目・説明の文の記録）。
// 計画：work/ci4h/CI4_BODY_A_PLAN.md §6.6・§6.7（合否は写真を見て決める。この道具は写真と記録を作るだけ。ほかに、題名・項目・順が元の版と同じかを記録する）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_shUI.js <html> <save.json> <out.json> <shotDir> [modes=legacy,shadow] [widths=390,320]
//   ・セーブの npb.ci4Mode をこの道具の中だけで置きかえて読む（入力のファイルは書かない）。legacy はキーを消す。
//   ・sc.pick を自分の物として包み、渡された題名・項目・説明を記録してから元を呼ぶ（モジュールの包みはその外側に重なる）。
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [file, saveF, outF, dir, modesS, widthsS] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const modes = (modesS || 'legacy,shadow').split(','), widths = (widthsS || '390,320').split(',').map(Number);
const R = { file: path.basename(file), checks: [], shots: [] }; const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
(async () => {
  const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), st0 = save.state || save;
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  for (const mode of modes) for (const w of widths) {
    const h = w === 320 ? 640 : 844, st = JSON.parse(JSON.stringify(st0)); if (mode === 'legacy') delete st.npb.ci4Mode; else st.npb.ci4Mode = mode;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const P = await ctx.newPage(); const errs = [];
    P.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400))); P.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
    await P.addInitScript(() => { let x = 12345; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await P.waitForTimeout(1200);
    await P.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, JSON.stringify(st)); await P.waitForTimeout(400);
    const got = await P.evaluate(async () => {
      const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; window.__shPick = [];
      if (!sc || typeof sc.pick !== 'function') return { err: 'no scene' };
      const prev = sc.pick; sc.pick = function (title, items, o) { window.__shPick.push({ title, items: (items || []).map(x => [x.label, x.right == null ? null : String(x.right)]), note: o && o.note }); return prev.apply(this, arguments); };
      ev('gOptMenu')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 500));
      return { picks: window.__shPick, mode: ev('typeof CI4SH_API === "undefined" ? "(CI4SH_API なし)" : CI4SH_API.modeOf(CUR_N).mode') };
    });
    const f = path.join(dir, `opt_${mode}_${w}.png`); await P.screenshot({ path: f });
    const p0 = (got.picks || [])[0] || {};
    R.shots.push({ mode, w, h, file: path.basename(f), modeNow: got.mode, title: p0.title, items: p0.items, note: p0.note, errs, err: got.err || null });
    console.log('SHOT', mode, w, JSON.stringify(p0.note)); fs.writeFileSync(outF, JSON.stringify(R, null, 1));
    await ctx.close();
  }
  await b.close();
  const line = m => `捕手の新しい評価（CI4）：${m}`;
  C('A5-note', '「プレーの設定」の説明の文の最後の行が「捕手の新しい評価（CI4）：<モード>」で、題名は「プレーの設定」', R.shots.every(s => s.title === 'プレーの設定' && typeof s.note === 'string' && s.note.endsWith('\n' + line(s.mode))), R.shots.map(s => ({ mode: s.mode, w: s.w, title: s.title, tail: s.note && s.note.split('\n').slice(-1)[0] })));
  C('A5-err', '画面のエラーなし', R.shots.every(s => !s.errs.length && !s.err), R.shots.map(s => ({ mode: s.mode, w: s.w, errs: s.errs, err: s.err })));
  console.log('SUMMARY ' + JSON.stringify(R.checks.reduce((o, c) => (o[c.st] = (o[c.st] || 0) + 1, o), {}))); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
