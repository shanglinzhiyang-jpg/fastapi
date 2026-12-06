// 修正40：リーグ編成で球団を昔の年（南海1988・阪急1988・日本ハム2002・巨人1993）にしても、レジェンドOBのエンブレムは、そのOBの年のロゴ
// node obemb_ui.js <new.html> <old.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame } = require('./lib');
const [fNew, fOld, outF, shotDir] = process.argv.slice(2); fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1400)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const LEAGUE = { H: 1988, BW: 1988, F: 2002, G: 1993 };
const PICK = ['jojima2002', 'tani2001', 'laird2016'];
async function run(file, tag, league) {
  const { b, p, errs } = await boot(file);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'G', league });
  await p.waitForTimeout(5000);
  const closeM = () => p.evaluate(() => { const G = window.__game; while (G.stack.length > 1) G.stack.pop(); const sc = G.stack[G.stack.length - 1]; if (sc) sc.modal = null; });
  await closeM(); await p.evaluate(() => window.__ob.tab()); await p.waitForTimeout(600); await closeM();
  const r = await p.evaluate(() => {
    const NL = window.__NPB_LOGOS, ob = window.__ob, ev = window.__tmEval;
    const ids = [...new Set(ob.groups({}).flatMap(o => o.vs || []))];
    const name = src => { if (!src) return null; for (const [k, v] of Object.entries(NL)) if (v === src && !/_OB0$/.test(k) && k.length > 2 && /_|\d/.test(k)) return k; for (const [k, v] of Object.entries(NL)) if (v === src && !/_OB0$/.test(k)) return k; return '?'; };
    const rows = ids.map(id => { const k = ob.embKey(id), src = k ? NL[k] : null; const v = ev('obVer')(id); return { id, tid: v.tid, y: v.y, col: ev('obTeamCol')(v), want: ev('obEmblem')(v.tid, v.y), key: k, drawn: name(src), src: src ? src.length + ':' + src.slice(-24) : null }; });
    const team = {}; for (const t of ['H', 'BW', 'F', 'G', 'T', 'L']) team[t] = name(NL[t]);
    return { rows, team };
  });
  const shots = [];
  for (const id of PICK) {
    await closeM(); await p.evaluate(id => { window.__ob.setSel(id); window.__ob.detail(id); }, id); await p.waitForTimeout(900);
    const f = `${tag}_${id}.png`; await p.screenshot({ path: path.join(shotDir, f) }); shots.push(f);
  }
  await b.close();
  return { ...r, errs, shots };
}
(async () => {
  const nB = await run(fNew, 'new_base', {});
  const nL = await run(fNew, 'new', LEAGUE);
  const oL = await run(fOld, 'old', LEAGUE);
  const by = (x) => Object.fromEntries(x.rows.map(r => [r.id, r]));
  const B = by(nB), L = by(nL), O = by(oL);
  const ids = Object.keys(B);
  const diffNew = ids.filter(id => !L[id] || L[id].src !== B[id].src).map(id => [id, B[id].drawn, L[id] && L[id].drawn]);
  const diffOld = ids.filter(id => O[id] && O[id].src !== B[id].src).map(id => [id, O[id].tid, O[id].y, B[id].drawn, O[id].drawn]);
  T('OBE-01', 'リーグ編成で南海1988・阪急1988・日本ハム2002・巨人1993にしても、すべてのレジェンドOBのエンブレムが、リーグ編成なし（基本の2004年）のときと同じロゴ。前の版は、ホークス・オリックス・日本ハムなどのOBのエンブレムが、リーグ編成の年のロゴに変わっていた',
    ids.length > 100 && diffNew.length === 0 && diffOld.length > 0, { seasons: ids.length, newDiff: diffNew.slice(0, 10), newDiffN: diffNew.length, oldDiffN: diffOld.length, oldDiffSample: diffOld.slice(0, 12) });
  const pick = PICK.map(id => ({ id, base: B[id] && B[id].drawn, newLeague: L[id] && L[id].drawn, oldLeague: O[id] && O[id].drawn, want: B[id] && B[id].want, same: !!(L[id] && B[id] && L[id].src === B[id].src), oldSame: !!(O[id] && B[id] && O[id].src === B[id].src) }));
  T('OBE-02', 'ご報告の3人：城島2002（ダイエー）・谷2001（オリックス・ブルーウェーブ）・レアード2016（日本ハム）は、リーグ編成が昔の年でも、ダイエー・ブルーウェーブ・2004年からの日本ハムのロゴ（前の版は南海・阪急・ナイトの日本ハム）',
    pick.every(x => x.same && !x.oldSame), { pick, shots: nL.shots.concat(oL.shots) });
  const cDiffNew = ids.filter(id => !L[id] || L[id].col !== B[id].col).map(id => [id, B[id].col, L[id] && L[id].col]);
  const cDiffOld = ids.filter(id => O[id] && O[id].col !== B[id].col).map(id => [id, O[id].tid, O[id].y, B[id].col, O[id].col]);
  const cOld = ['nishimura1988', 'kadota1988'].filter(id => B[id]).map(id => [id, B[id].col, L[id].col]);
  T('OBE-04', 'OBのカードの色も、リーグ編成の年に関係なく、リーグ編成なしのときと同じ（城島2002はダイエーの色・谷2001はブルーウェーブの色）。前の版は南海の緑・阪急のえんじなどに変わっていた',
    cDiffNew.length === 0 && cDiffOld.length > 0, { newDiffN: cDiffNew.length, newDiff: cDiffNew.slice(0, 8), oldDiffN: cDiffOld.length, oldDiffSample: cDiffOld.slice(0, 10), pick: PICK.map(id => [id, B[id].col, L[id].col, O[id].col]), oldTeamSample: cOld });
  T('OBE-03', '球団のロゴ（試合・順位などで使う）は、前と同じくリーグ編成の年のロゴのまま（南海・阪急・ナイトの日本ハム・巨人1993）',
    JSON.stringify(nL.team) === JSON.stringify(oL.team) && nL.team.H !== nB.team.H && nL.team.BW !== nB.team.BW, { newLeague: nL.team, oldLeague: oL.team, base: nB.team });
  T('OBE-ERR', 'ブラウザのエラーがない（新しい版）', nB.errs.length === 0 && nL.errs.length === 0, { base: nB.errs.slice(0, 3), league: nL.errs.slice(0, 3) });
  console.log(`${R.filter(r => r.ok).length}/${R.length} PASS`); console.log('EXIT 0'); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack); process.exit(1); });
