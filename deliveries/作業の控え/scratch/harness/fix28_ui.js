// 修正28：縦長の画面の選手カード「体調」のページ：表の文字が途中で改行しない・大きい数字の字体に漢字と全角の空白をまぜない
// node fix28_ui.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2); fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 700)); };
(async () => {
  const { b, p, errs } = await boot(file);
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000); await days(p, 40);
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500);
  const res = await p.evaluate(() => {
    const N = window.__tmEval('CUR_N'), B = window.__tmEval('bdCardBlocks'), L = window.__tmEval('tmTbLayout'), c = document.createElement('canvas').getContext('2d');
    const ids = Object.keys(N.L.players).filter(id => { const q = N.L.players[id]; return q && q.team; });
    const out = { players: ids.length, tables: 0, cells: 0, wrapped: {}, tileBad: [], hamTop: 0, parts: {} };
    for (const id of ids) { const bl = B(N, id);
      for (const t of bl) {
        if (t.t === 'tiles') for (const it of t.items) if (/[　]/.test(String(it.val)) || /\d\s+[\u3040-\u9fff]/.test(String(it.val))) out.tileBad.push([N.L.players[id].n, it.lab, it.val]);
        if (t.t !== 'table' || !t.rows.length) continue;
        for (const w of [358, 328]) { const X = L(c, t, w); out.tables++;
          X.hl.forEach((ls, ci) => { if (ls.length > 1) { const k = `見出し:${t.head[ci]}@${w}`; (out.wrapped[k] = out.wrapped[k] || []).push(ls.join('|')); } }); X.L.forEach((row, ri) => row.forEach((ls, ci) => { out.cells++; if (ls.length > 1) { const k = `${t.head[ci]}@${w}`; (out.wrapped[k] = out.wrapped[k] || []).push(ls.join('|')); } })); }
        if (t.head[0] === '部位') for (const r of t.rows) { const s = r.c[0].s || r.c[0]; out.parts[s] = 1; }
      }
    }
    for (const k in out.wrapped) out.wrapped[k] = [...new Set(out.wrapped[k])].slice(0, 6);
    out.parts = Object.keys(out.parts); return out; });
  const W358 = Object.keys(res.wrapped).filter(k => k.endsWith('@358')), W328 = Object.keys(res.wrapped).filter(k => k.endsWith('@328'));
  T('F28-01', '体調のページの表（部位・最近の体調・最近の出場・故障の記録）：一軍・二軍の全選手で、幅390の画面（表の幅358）で途中で改行する文字がない（見出しもふくむ）', res.tables > 0 && !W358.length, { players: res.players, tables: res.tables, cells: res.cells, wrapped: res.wrapped, parts: res.parts });
  T('F28-02', '同じ表：幅360の画面（表の幅328）でも途中で改行する文字がない（参考）', !W328.length, { wrapped: Object.fromEntries(W328.map(k => [k, res.wrapped[k]])) });
  T('F28-03', '大きい数字の欄（体調・負担の大きい部位など）に、全角の空白や「数字＋空白＋言葉」（例：「100　万全」）がない（「81試合」のような単位はそのまま）（全選手）', !res.tileBad.length, { bad: res.tileBad.slice(0, 8) });
  T('F28-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 5));
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
