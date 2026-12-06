// 二軍の球団名（サーパス神戸・湘南シーレックス）。node off_farmname.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  const A = await boot(file, { seed: 221 }); await A.p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(A.p, { team: 'T', league: { T: 2004 } });
  // 年ごとの判定（リーグの年）
  const r0 = await A.ev(`(()=>{ const f=(y,t)=>fmDisp(y,t); return { y1999:[f(1999,'BW'),f(1999,'YB')], y2000:[f(2000,'BW'),f(2000,'YB')], y2004:[f(2004,'BW'),f(2004,'YB')], y2008:[f(2008,'BW'),f(2008,'YB')], y2009:[f(2009,'BW'),f(2009,'YB')], y2010:[f(2010,'BW'),f(2010,'YB')], y2011:[f(2011,'BW'),f(2011,'YB')], other:[f(2004,'G'),f(2004,'T')], names:[TEAM['F:BW'].name,TEAM['F:BW'].short,TEAM['F:YB'].name,TEAM['F:YB'].short], logos:[String(window.__NPB_LOGOS['F:BW']).slice(0,22), String(window.__NPB_LOGOS['F:YB']).length], inTEAMS: TEAMS.some(t=>t.id.startsWith('F:')) }; })()`);
  const ok0 = r0.y1999.join() === 'BW,YB' && r0.y2000.join() === 'F:BW,F:YB' && r0.y2008.join() === 'F:BW,F:YB' && r0.y2009.join() === 'BW,F:YB' && r0.y2010.join() === 'BW,F:YB' && r0.y2011.join() === 'BW,YB' && r0.other.join() === 'G,T' && r0.names.join() === 'サーパス神戸,サーパス,湘南シーレックス,湘南' && /^data:image\/png;base64/.test(r0.logos[0]) && r0.logos[1] > 10000 && !r0.inTEAMS;
  rec('FMN-YEARS', ok0 ? 'PASS' : 'FAIL', r0);
  // 2004年のシーズン：二軍の順位表の行（球団IDは親球団のまま、表示だけ二軍の球団）
  await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(A.p, 10);
  const r1 = await A.ev(`(()=>{ const S=CUR_N.S; const E=farmStandings(S,'E'), W=farmStandings(S,'W'); return { y:S.y, E:E.map(r=>[r.id,r.dId||'',r.g]), W:W.map(r=>[r.id,r.dId||'',r.g]), fst: Object.keys(S.fst||{}).sort() }; })()`);
  const yb = r1.E.find(r => r[0] === 'YB'), bw = r1.W.find(r => r[0] === 'BW');
  rec('FMN-STAND', r1.y === 2004 && yb && yb[1] === 'F:YB' && bw && bw[1] === 'F:BW' && r1.E.concat(r1.W).filter(r => r[1]).length === 2 && yb[2] > 0 && !r1.fst.some(k => k.startsWith('F:')) ? 'PASS' : 'FAIL', r1);
  // 画面：順位表の「ファーム」（縦画面）
  let shot = null;
  if (dir) { shot = await A.p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.sub = sc.sub || {}; sc.sub.stand = 2; let T = null; try { T = ev('TABS'); } catch (e) { } const i = T ? T.findIndex(t => /stand|順位/.test(String(t.id) + String(t.label || t.lab || ''))) : -1; if (i >= 0 && sc.setTab) sc.setTab(i); return i; }); await A.p.waitForTimeout(900); await A.p.screenshot({ path: `${dir}/farm_stand.png` }); }
  // 2011年（どちらも親球団の名前）
  const B = await boot(file, { seed: 222 }); const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = 2011; await newMgrGame(B.p, { team: 'T', league: L }); await B.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(B.p, 3);
  const r2 = await B.ev(`(()=>{ const S=CUR_N.S; return { y:S.y, d: farmStandings(S,'E').concat(farmStandings(S,'W')).filter(r=>r.dId).map(r=>r.dId) }; })()`);
  rec('FMN-2011', r2.y === 2011 && r2.d.length === 0 ? 'PASS' : 'FAIL', r2);
  rec('PAGE-ERR', A.errs.length + B.errs.length === 0 ? 'PASS' : 'FAIL', { errs: A.errs.concat(B.errs).slice(0, 3), shotTab: shot });
  process.exit(0);
})();
