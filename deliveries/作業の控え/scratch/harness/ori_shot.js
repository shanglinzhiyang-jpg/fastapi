// 修正49の下調べ／確認：画面の向きごとの見え方の写真（タイトル・サッカー・プロ野球のホーム）
// node ori_shot.js <built.html> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame } = require('./lib');
const [file, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const VP = [['tate', 390, 844], ['yoko', 844, 390], ['pc', 1280, 720]];
(async () => {
  const out = [];
  for (const [nm, w, h] of VP) {
    const { b, p, errs } = await boot(file);
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900);
    const info = async () => p.evaluate(() => { const vis = id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { hide: e.classList.contains('hide'), disp: cs.display, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }; return { title: vis('title'), soc: vis('soc'), game: vis('game'), pt: vis('npbPortrait'), iw: innerWidth, ih: innerHeight }; });
    await p.screenshot({ path: path.join(dir, `${nm}_1_title.png`) }); out.push([nm, 'title', await info()]);
    await p.evaluate(() => { const b = document.querySelector('#modeSw [data-m="soc"]'); if (b) b.click(); }); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(dir, `${nm}_2_title_soc.png`) });
    await p.evaluate(() => { const b = document.getElementById('btnSocNew'); if (b && !b.classList.contains('hide')) b.click(); }); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(dir, `${nm}_3_soc_new.png`) }); out.push([nm, 'socNew', await info()]);
    await b.close();
    const B2 = await boot(file); const p2 = B2.p;
    await p2.setViewportSize({ width: w, height: h }); await p2.waitForTimeout(600);
    await p2.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
    await newMgrGame(p2, { team: 'G' }); await p2.waitForTimeout(4000);
    await p2.screenshot({ path: path.join(dir, `${nm}_4_npb_home.png`) }); out.push([nm, 'npb', await (async () => p2.evaluate(() => { const e = document.getElementById('npbPortrait'), g = document.getElementById('game'); const f = x => { if (!x) return null; const r = x.getBoundingClientRect(), cs = getComputedStyle(x); return { disp: cs.display, vis: cs.visibility, x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) }; }; return { pt: f(e), game: f(g) }; }))()]);
    out.push([nm, 'errors', errs.concat(B2.errs).slice(0, 5)]);
    await B2.b.close();
  }
  fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
  process.exit(0);
})().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
