// Screenshots of the P1a renewal screens from a real md105 save. node off_shot1.js <html> <state.json> <dir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, dir] = process.argv.slice(2); const { b, p, errs, ev } = await boot(file, { seed: 11 }); await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await p.waitForTimeout(300);
  for (let i = 0; i < 12; i++) { const s = await ev(`(CUR_N||window.__game.state.npb).S.curMd`); if (s >= 109) break; await days(p, 1); }
  // 2人だけ面談しておく（交渉の記録を見せる）
  const key = await ev(`(()=>{ const N=CUR_N, L=offRenList(N).filter(r=>r.A.offer!=null); const a=L.find(r=>r.W.acc>r.A.offer*1.05)||L[0]; offRenOffer(N,a.id,{ sal:a.A.offer }); const lc=a.meet[a.meet.length-1]; if (lc.res.ctr) offRenOffer(N,a.id,{ sal:Math.round((a.A.offer+lc.res.ctr)/2/1e4)*1e4 }); const c=L.find(r=>r.A.role==='cat')||L[1]; return [a.id, c.id]; })()`);
  const shots = [['renew', `(()=>{ const P=offPage(CUR_N); return P.tabs.find(t=>t.label==='契約更改').blocks; })()`], ['ledger', `(()=>{ const P=offPage(CUR_N); return P.tabs.find(t=>t.label==='契約台帳').blocks; })()`], ['asm', `offAsmPage(CUR_N,'${key[0]}').blocks`], ['asm_c', `offAsmPage(CUR_N,'${key[1]}').blocks`]];
  for (const [nm, src] of shots) { await p.evaluate(src => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(src); sc.rich('編成センター', () => ({ blocks: bl })); }, src); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/p1a_${nm}.png` });
    // 長いページは下までスクロールして2枚目
    await p.mouse.move(195, 500); await p.mouse.wheel(0, 700); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/p1a_${nm}_2.png` }); }
  console.log('errs', JSON.stringify(errs.slice(0, 3))); await b.close(); })();
