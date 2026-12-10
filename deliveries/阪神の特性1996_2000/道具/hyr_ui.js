// 設定画面の試験（1996年の阪神）：node hyr_ui.js <html> <state.json> <out dir>
// 球場・リーグ設定の一覧（阪神の3つの特性・CPU球団の盗塁阻止の補正）と、それぞれの小さい画面の説明文・切りかえを確かめる。
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const [FILE, STATE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await pw.chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const res = {};
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.setDefaultTimeout(300000);
    await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(STATE, 'utf8'));
    await p.waitForTimeout(3000);
    const r = {};
    const LBL = ['チーム特性：阪神の元祖貧打', 'チーム特性：阪神の虎の意地', 'チーム特性：阪神のお笑い球団', 'CPU球団の盗塁阻止の補正'];
    r.menu = await p.evaluate(LBL => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = ev('CUR_N'); sc.modal = null; ev('npbStadiumMenu')(sc, G, N); const m = sc.modal; if (!m) return 'nomodal';
      m.idx = m.items.findIndex(i => i.label === LBL[0]); return { title: m.title, rows: LBL.map(l => { const it = m.items.find(i => i.label === l); return it ? l + '＝' + it.right : l + '＝（ない）'; }), n: m.items.length }; }, LBL);
    await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/menu_${w}.png` });
    r.subs = [];
    for (const [k, l] of LBL.entries()) {
      const s = await p.evaluate(async l => { const sc = window.__game.stack.at(-1); const m = sc.modal; m.res(m.items.findIndex(i => i.label === l)); await new Promise(z => setTimeout(z, 400)); const m2 = sc.modal; return m2 ? { title: m2.title, items: m2.items.map(i => i.label + '｜' + (i.right || '')), note: m2.note || (m2.o && m2.o.note) || null } : 'nosub'; }, l);
      await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/sub${k}_${w}.png` });
      // 切りかえ：なし→戻す（元祖貧打などは項目1＝なし、盗塁阻止は項目0で切りかえ）
      const t = await p.evaluate(async k => { const ev = window.__tmEval, sc = window.__game.stack.at(-1), N = ev('CUR_N'), C = () => ev('npbCfg')(N);
        const key = ['hinpa', 'tora', 'owarai', 'csr'][k], rd = () => key === 'csr' ? (C().csr ? C().csr.on : 'on(初期)') : C()[key];
        const before = rd(); sc.modal.res(k === 3 ? 0 : 1); await new Promise(z => setTimeout(z, 400)); const mid = rd();
        let m = sc.modal; if (m && m.title === '球場・リーグ設定') { const lab = m.items.find(i => i.label === ['チーム特性：阪神の元祖貧打', 'チーム特性：阪神の虎の意地', 'チーム特性：阪神のお笑い球団'][k]); var rowOff = lab && lab.right; m.res(m.items.findIndex(i => i === lab)); await new Promise(z => setTimeout(z, 400)); }
        m = sc.modal; m.res(k === 3 ? 0 : 0); await new Promise(z => setTimeout(z, 400)); const after = rd();
        m = sc.modal; if (m && m.title !== '球場・リーグ設定') { m.res(-1); await new Promise(z => setTimeout(z, 400)); }
        return { before, mid, rowOff: rowOff || null, after, back: sc.modal && sc.modal.title }; }, k);
      r.subs.push({ ...s, toggle: t });
    }
    res[w] = { ...r, errs: errs.slice(0, 8) }; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/ui.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 4000)); process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
