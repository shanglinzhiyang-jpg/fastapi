// 修正50・51 の画面の試験（ブラウザ）。node plog_ui.js <html> <state.json> <out.json> [shotDir]
//  PLOGUI-REC   試合を進めると一球記録がふえる（記録の数＝公式戦の投球数のふえた分）。途中からの記録の印
//  PLOGUI-SRC   配球分析：記録の範囲の切りかえ（全試合が既定・1035 の画面は隠すだけで残る・切りかえで戻る）
//  PLOGUI-ALL   全試合の表示：対象の球数・13区画の数・球種表の合計が、エンジンで数えた数と一致
//  PLOGUI-FILT  絞り込み（守備球団・捕手・打席・カウント・結果）で数がエンジンの数と一致・解除で戻る
//  PLOGUI-REQ   対象位置＝捕手の要求・指標の切りかえ・要求と実投球の比較の一致率
//  PLOGUI-CATCH 捕手の画面：絞り込みの欄・13区画・投手で絞ると数がエンジンの数と一致
//  PLOGUI-HR    本塁打分析：絞り込みで「コース」「方向と飛距離」の本数が条件に合う本塁打の数と一致・率の母数・打者1人の画面
//  PAGE-ERR     画面のエラーなし
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
async function boot(file, seed, dpr) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr || 1 }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await p.addInitScript(s => { window.__TM_SEED = s; let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } let x = h || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }, seed);
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  return { b, p, errs, ev: src => p.evaluate(s => { const r = window.__tmEval(s); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }, src) };
}
(async () => {
  const [file, st, out, dir] = process.argv.slice(2); OUT = out; if (dir) fs.mkdirSync(dir, { recursive: true });
  const B = await boot(file, 41, dir ? 2 : 1), P = B.p, W = ms => P.waitForTimeout(ms || 250);
  await P.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await W(300);
  const TOT = `(()=>{const N=CUR_N,Y=hrpPc(N,N.S.y);let p=0;for(const a of Object.values(Y.p))p+=a.n;return p;})()`;
  const p0 = await B.ev(TOT); await P.evaluate(n => { const G = window.__game; for (let i = 0; i < n; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } }, 4); const p1 = await B.ev(TOT);
  const lg = await B.ev(`(()=>{const N=CUR_N,y=num(N.S.y),C=plogCols(N,y),Y=N.plog.y[String(y)];return {y,np:C?C.np:0,games:C?C.g.length:0,on:Y&&Y.on,team:hrbMyTeam(N)};})()`);
  rec('PLOGUI-REC', lg.np > 0 && lg.np === p1 - p0 && lg.on && lg.on.part === 1 ? 'PASS' : 'FAIL', { note: '試合を4日進める：一球記録の数＝公式戦の投球数のふえた分。シーズンの途中からなので「この版にした日から」の印', pitched: p1 - p0, ...lg });
  const shot = async name => { if (!dir) return; const h = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); d.style.height = 'auto'; return Math.max(m.scrollHeight, d.scrollHeight) + 160; }); await P.setViewportSize({ width: 390, height: Math.min(8000, h) }); await W(200); await P.screenshot({ path: `${dir}/${name}.png` }); await P.setViewportSize({ width: 390, height: 844 }); await P.evaluate(() => { document.querySelector('#npb-ai-strategy').style.height = ''; }); };
  const open = () => P.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
  const card = t => P.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const b = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (b) b.click(); return !!b; }, t);
  const back = () => P.evaluate(() => document.querySelector('#npb-ai-strategy header>button').click());
  await open(); await card('配球分析'); await W(400);
  // 切りかえ
  const src = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'), sw = m.querySelector(':scope>.zpl-src'), box = m.querySelector(':scope>.zpl-box'); const bs = sw ? [...sw.querySelectorAll('button')] : [];
    const hidden = [...m.children].filter(c => c.classList.contains('zpl-hide')).length, heat1035 = m.querySelector(':scope>.aiui-heatw .aiheat, :scope>.aiheat'); return { title: d.querySelector('h1').textContent, sw: !!sw, labels: bs.map(b => b.textContent), pressed: bs.map(b => b.getAttribute('aria-pressed')), box: !!box && !box.hidden, hidden, h1035Hidden: !!heat1035 && !!heat1035.closest('.zpl-hide'), h1035Exists: !!heat1035 }; });
  await shot('plog_analysis_all');
  const sw2 = await P.evaluate(async () => { const m = document.querySelector('#npb-ai-strategy main'), bs = [...m.querySelectorAll(':scope>.zpl-src button')]; bs[1].click(); await new Promise(r => setTimeout(r, 200)); const a = { hidden: [...m.children].filter(c => c.classList.contains('zpl-hide')).length, boxHidden: m.querySelector(':scope>.zpl-box').hidden, tgt: [...m.querySelectorAll(':scope>p')].map(p => /対象\s*(\d+)球/.exec(p.textContent)).filter(Boolean).map(x => +x[1])[0] };
    bs[0].click(); await new Promise(r => setTimeout(r, 300)); a.back = { hidden: [...m.children].filter(c => c.classList.contains('zpl-hide')).length, boxHidden: m.querySelector(':scope>.zpl-box').hidden }; return a; });
  rec('PLOGUI-SRC', src.title === '配球分析' && src.sw && src.labels.length === 2 && /公式戦の全試合/.test(src.labels[0]) && /捕手リードAI/.test(src.labels[1]) && src.pressed[0] === 'true' && src.box && src.hidden > 0 && src.h1035Exists && src.h1035Hidden && sw2.hidden === 0 && sw2.boxHidden === true && sw2.back.hidden === src.hidden && sw2.back.boxHidden === false ? 'PASS' : 'FAIL', { src, sw2 });
  // 全試合の表示の数
  const readBox = () => P.evaluate(() => { const box = document.querySelector('#npb-ai-strategy main>.zpl-box'); const tiles = [...box.querySelectorAll('.aiui-tiles b')].map(b => Number(b.firstChild.textContent.replace(/,/g, ''))); const cells = [...box.querySelectorAll('.aiheat>div')].map(c => { const s = [...c.querySelectorAll('small')].pop(); const m = /(\d+)／(\d+)/.exec(s ? s.textContent : ''); return m ? [+m[1], +m[2]] : null; });
    const tb = [...box.querySelectorAll('.aiui-tbl')][0]; const rows = tb ? [...tb.querySelectorAll('tbody tr')].map(tr => Number(tr.children[1].textContent.replace(/,/g, ''))) : []; const match = box.querySelector('.aiui-match small'); return { tiles, cells, typeSum: rows.reduce((s, v) => s + v, 0), typeRows: rows.length, match: match ? match.textContent : null, ms: box.dataset.ms }; });
  const eng = f => B.ev(`(()=>{const N=CUR_N,y=num(N.S.y),C=plogPrep(plogCols(N,y)),R=plogCount(C,plogPred(N,C,${JSON.stringify(f)}),'actual'),Q=plogCount(C,plogPred(N,C,${JSON.stringify(f)}),'req');return {n:R.n,pas:R.pas,games:R.games,z:R.z,noZ:R.noZ,nReq:Q.n,sameZ:R.sameZ,rq:R.nReq,rz:Q.z};})()`);
  const a0 = await readBox(), e0 = await eng({});
  const cellsOk = (a, e, z) => a.cells.length === 13 && [9, 0, 1, 2, 11, 3, 4, 5, 12, 6, 7, 8, 10].every((i, k) => a.cells[k] && a.cells[k][0] === z[i] && a.cells[k][1] === e);
  rec('PLOGUI-ALL', a0.tiles[0] === e0.n && a0.tiles[0] === lg.np && a0.tiles[1] === e0.pas && a0.tiles[2] === e0.games && cellsOk(a0, e0.n, e0.z) && a0.typeSum === e0.n ? 'PASS' : 'FAIL', { note: '全試合：対象の球数＝記録した全投球。13区画の「数／対象」・球種表の合計がエンジンの数と一致', ui: a0, eng: { n: e0.n, pas: e0.pas, games: e0.games, z: e0.z } });
  // 絞り込み
  const pick = (label, idx) => P.evaluate(async ([label, idx]) => { const box = document.querySelector('#npb-ai-strategy main>.zpl-box'); const lab = [...box.querySelectorAll('.aiui-fbar label')].find(l => l.textContent.replace(l.querySelector('select').textContent, '').trim() === label); const s = lab.querySelector('select'); const v = typeof idx === 'number' ? s.options[idx].value : idx; s.value = v; s.onchange(); await new Promise(r => setTimeout(r, 250)); return v; }, [label, idx]);
  const F = {}, steps = [];
  F.team = await pick('守備球団', lg.team); { const a = await readBox(), e = await eng(F); steps.push({ f: { ...F }, ui: a.tiles[0], eng: e.n, cells: cellsOk(a, e.n, e.z) }); }
  F.c = await pick('捕手', 1); { const a = await readBox(), e = await eng(F); steps.push({ f: { ...F }, ui: a.tiles[0], eng: e.n, cells: cellsOk(a, e.n, e.z) }); }
  F.side = await pick('打席', 'L'); { const a = await readBox(), e = await eng(F); steps.push({ f: { ...F }, ui: a.tiles[0], eng: e.n, cells: cellsOk(a, e.n, e.z) }); }
  F.count = await pick('投球前カウント', 's2'); { const a = await readBox(), e = await eng(F); steps.push({ f: { ...F }, ui: a.tiles[0], eng: e.n, cells: cellsOk(a, e.n, e.z) }); }
  await shot('plog_analysis_filtered');
  delete F.count; delete F.side; await pick('投球前カウント', ''); await pick('打席', '');
  F.result = await pick('投球・打席結果', 'k:swing'); { const a = await readBox(), e = await eng(F); steps.push({ f: { ...F }, ui: a.tiles[0], eng: e.n, cells: cellsOk(a, e.n, e.z) }); }
  const clr = await P.evaluate(async () => { const b = document.querySelector('#npb-ai-strategy main>.zpl-box .zpl-clear'); if (!b) return false; b.click(); await new Promise(r => setTimeout(r, 250)); return true; }); const ac = await readBox();
  rec('PLOGUI-FILT', steps.every(s => s.ui === s.eng && s.cells) && steps[0].eng < e0.n && steps[1].eng <= steps[0].eng && steps[1].eng > 0 && clr && ac.tiles[0] === e0.n ? 'PASS' : 'FAIL', { steps, cleared: ac.tiles[0], all: e0.n });
  // 捕手の要求・指標
  await pick('対象位置', 'req'); const ar = await readBox(); await pick('指標', 'whiff'); const aw = await readBox(); await pick('指標', 'share'); await pick('対象位置', 'actual');
  const mOk = /（(\d+)／(\d+)球）/.exec((ar.match || '').replace(/,/g, '')), er = await eng({});
  rec('PLOGUI-REQ', ar.tiles[0] === er.nReq && cellsOk(ar, er.nReq, er.rz) && mOk && +mOk[1] === er.sameZ && +mOk[2] === er.rq && aw.cells.length === 13 && aw.cells.every(c => c && c[0] <= c[1]) ? 'PASS' : 'FAIL', { req: ar.tiles[0], engReq: er.nReq, cells: ar.cells, engZ: er.rz, match: ar.match, engSame: [er.sameZ, er.rq], whiffCells: aw.cells.slice(0, 4) });
  // 捕手の画面
  await back(); await W(); await card('捕手リード'); await W(400);
  const cc = await P.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy'); const c = d.querySelector('.aiui-pcard'); if (!c) return null; c.click(); await new Promise(r => setTimeout(r, 400)); const box = d.querySelector('.pq-box'); if (!box) return { box: false };
    const ev = window.__tmEval, st = ev('PQC_ST'), id = [...st.keys()].pop(); const sels = [...box.querySelectorAll('.pq-zf select')]; const h = [...box.querySelectorAll('.aiui-h')].map(x => x.textContent); const grid = box.querySelectorAll('.aiheat>div').length;
    const num = t => { const m = /・([\d,]+)球）/.exec(t || ''); return m ? Number(m[1].replace(/,/g, '')) : null; }; const n0 = num(h[0]);
    const ps = sels.find(s => [...s.options].some(o => /球）$/.test(o.textContent)) && s.options[0].textContent === 'すべて'); const pid = ps && ps.options[1] ? ps.options[1].value : null; if (ps && pid) { ps.value = pid; ps.onchange(); await new Promise(r => setTimeout(r, 300)); }
    const h2 = [...box.querySelectorAll('.aiui-h')].map(x => x.textContent); return { box: true, id, sels: sels.length, heads: h, grid, n0, pid, n1: num(h2[0]), title: d.querySelector('h1').textContent }; });
  let ce = null; if (cc && cc.id) ce = await B.ev(`(()=>{const N=CUR_N,y=num(N.S.y),C=plogPrep(plogCols(N,y));const a=plogCount(C,plogPred(N,C,{c:${JSON.stringify(cc.id)}}),'req'),b=plogCount(C,plogPred(N,C,{c:${JSON.stringify(cc.id)},p:${JSON.stringify(cc.pid)}}),'req');return [a.n,b.n];})()`);
  await shot('plog_catcher');
  rec('PLOGUI-CATCH', cc && cc.box && cc.sels >= 6 && cc.grid === 13 && ce && cc.n0 === ce[0] && cc.n1 === ce[1] && ce[1] > 0 && ce[1] <= ce[0] ? 'PASS' : 'FAIL', { ui: cc, eng: ce });
  await back(); await W(); await back(); await W();
  // 本塁打分析
  await card('本塁打分析'); await W(400);
  const hr0 = await P.evaluate(() => { const m = document.querySelector('#npb-ai-strategy main'); const w = m.querySelector('.hrbf'); const g2 = [...m.querySelectorAll(':scope>.aiui-2')].find(g => /本塁打の球のコース/.test(g.textContent)); return { title: document.querySelector('#npb-ai-strategy h1').textContent, bar: !!w, sels: w ? w.querySelectorAll('select').length : 0, before: !!w && w.nextElementSibling === g2, g2Hidden: g2 ? g2.classList.contains('zpl-hide') : null }; });
  const hpick = (label, v) => P.evaluate(async ([label, v]) => { const w = document.querySelector('#npb-ai-strategy main .hrbf'); const lab = [...w.querySelectorAll('label')].find(l => l.textContent.replace(l.querySelector('select').textContent, '').trim() === label); const s = lab.querySelector('select'); s.value = typeof v === 'number' ? s.options[v].value : v; s.onchange(); await new Promise(r => setTimeout(r, 250)); return s.value; }, [label, v]);
  const hread = () => P.evaluate(() => { const m = document.querySelector('#npb-ai-strategy main'), w = m.querySelector('.hrbf'), cnt = w.querySelector('.zpl-cnt'), out = w.nextElementSibling.nextElementSibling; const hs = out ? [...out.querySelectorAll('.aiui-h')].map(x => x.textContent) : []; const notes = out ? [...out.querySelectorAll('.aiui-note')].map(x => x.textContent) : [];
    const g2 = [...m.querySelectorAll(':scope>.aiui-2')].find(g => /本塁打の球のコース/.test(g.textContent) && !g.parentElement.classList.contains('hrbf')); return { cnt: cnt ? cnt.textContent : null, heads: hs, rate: notes.find(t => /コース別の本塁打率/.test(t)) || null, g2Hidden: g2 ? g2.classList.contains('zpl-hide') : null, field: out ? !!out.querySelector('.hrb-field') : false }; });
  const hf = {}; hf.t = await hpick('球種', 1); const h1 = await hread();
  const he1 = await B.ev(`(()=>{const N=CUR_N,y=num(N.S.y),L=hrbRecs(N,y,hrbMyTeam(N));const f=${JSON.stringify(hf)};const M=L.filter(r=>hrbfTest(N,r,f));return {n:M.length,wp:M.filter(r=>r[19]).length,all:L.length,byHand:M.filter(r=>r[19]&&r[9]===f.t).length};})()`);
  hf.pth = await hpick('投手', 'R'); const h2 = await hread(); const he2 = await B.ev(`(()=>{const N=CUR_N,y=num(N.S.y),L=hrbRecs(N,y,hrbMyTeam(N));const M=L.filter(r=>hrbfTest(N,r,${JSON.stringify(hf)}));return {n:M.length,wp:M.filter(r=>r[19]).length};})()`);
  await shot('plog_hr_team_filtered');
  if (dir) { await P.evaluate(() => { const w = document.querySelector('#npb-ai-strategy main .hrbf'); w.scrollIntoView(); }); const el = await P.$('#npb-ai-strategy main .hrbf'); await el.screenshot({ path: `${dir}/plog_hr_bar.png` }); const o = await P.evaluateHandle(() => document.querySelector('#npb-ai-strategy main .hrbf').nextElementSibling.nextElementSibling); await o.asElement().screenshot({ path: `${dir}/plog_hr_panels.png` }); }
  hf.dir = await hpick('方向', '引っぱり'); const h3 = await hread();
  await hpick('方向', ''); delete hf.dir;
  // 打者1人の画面（絞り込みはそのまま）
  const bsel = await P.evaluate(async () => { const m = document.querySelector('#npb-ai-strategy main'); const lab = [...m.querySelectorAll(':scope>.aifilters label')].find(l => /打者/.test(l.textContent)); const s = lab.querySelector('select'); const v = s.options[1] ? s.options[1].value : null; if (v) { s.value = v; s.onchange(); await new Promise(r => setTimeout(r, 350)); } return v; });
  const h4 = await hread(); const he4 = await B.ev(`(()=>{const N=CUR_N,y=num(N.S.y),L=hrbRecs(N,y,hrbMyTeam(N)).filter(r=>r[8]===${JSON.stringify(bsel)});const M=L.filter(r=>hrbfTest(N,r,${JSON.stringify(hf)}));return {n:M.length,wp:M.filter(r=>r[19]).length,all:L.length};})()`);
  await shot('plog_hr_batter_filtered');
  const hc = a => { const m = /(\d+)本/.exec(a.cnt || ''); return m ? +m[1] : null; }, hh = (a, i) => { const m = /（[^0-9]*?(\d+)本）/.exec(a.heads[i] || ''); return m ? +m[1] : null; };
  rec('PLOGUI-HR', hr0.title === '本塁打分析' && hr0.bar && hr0.sels >= 15 && hr0.before && hr0.g2Hidden === false && hc(h1) === he1.n && hh(h1, 0) === he1.wp && hh(h1, 1) === he1.n && h1.g2Hidden === true && h1.field && !!h1.rate && !/—）$/.test(h1.rate) && hc(h2) === he2.n && hh(h2, 0) === he2.wp && /方向/.test(h3.rate || '') && /—/.test(h3.rate || '') && bsel && hc(h4) === he4.n && hh(h4, 1) === he4.n ? 'PASS' : 'FAIL',
    { hr0, step1: { ui: h1, eng: he1 }, step2: { ui: h2, eng: he2 }, dirRate: h3.rate, batter: { bid: bsel, ui: h4, eng: he4 } });
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 4));
  const pass = Object.values(R).filter(r => r.status === 'PASS').length, fail = Object.values(R).filter(r => r.status === 'FAIL').length; console.log(`${pass}/${pass + fail} PASS`);
  await B.b.close(); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
