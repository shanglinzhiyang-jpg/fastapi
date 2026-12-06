// フェニックス・リーグ・アジアウインターベースボール。node off_fwl.js <html> <md100.json> <out.json> [shotDir]
const { boot } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : '') + (x.sub ? '｜' + x.sub : '')).slice(0, 4) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
(async () => {
  const [file, s100, out, dir] = process.argv.slice(2); OUT = out;
  // md76（シーズン中）の前に：開幕前のゲームでは md100 のセーブを使う。フェニックス（2004年・md99）は読み込んだ後の最初の日の処理で行われる前に、あなたの球団の出場選手を入れかえる
  const A = await boot(file, { seed: 261 }); if (dir) await A.p.setViewportSize({ width: 390, height: 844 });
  await A.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(s100, 'utf8')); await A.p.waitForTimeout(400);
  const a0 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), S = N.S, me = N.mgr.team, y = S.y; const Y = ev('fwlY')(N, y); const auto = ev('fwlAuto')(N, me, 'ph');
    const T = N.L.teams[me], pool = [...T.bat, ...T.pit, ...(T.fb || []), ...(T.fp || [])].map(id => N.L.players[id]).filter(p => p && p.id !== 'ME' && !p.fr && Number(p.age) <= 27); const ix = pool.findIndex(p => auto.includes(p.id)); const full = []; await ev('fwlMenu')(eval(SC)([0, pool.findIndex(p => !auto.includes(p.id)), 2], full), N); const log = []; await ev('fwlMenu')(eval(SC)([0, ix, 2], log), N); const after = ev('fwlPart')(N, y, me, 'ph'); return { y, md: S.curMd, res0: !!Y.ph.res, auto: auto.length, after: after.length, removed: auto.filter(id => !after.includes(id)), menu: log[0].items, full: full.filter(x => x.info).map(x => x.L.join('')) }; }, SC);
  rec('FWL-PICK', a0.y === 2004 && !a0.res0 && a0.auto > 5 && a0.after === a0.auto - 1 && a0.removed.length === 1 && a0.full.some(x => /25人まで/.test(x)) ? 'PASS' : 'FAIL', a0);
  // 実行（md99 を過ぎているので、日の処理で一度だけ）：成績・伸び・順位
  const snap = await A.ev(`(()=>{ const N=CUR_N,me=N.mgr.team; const ids=fwlPart(N,N.S.y,me,'ph'); return ids.map(id=>[id, Math.round(ovrOf(N.L.players[id])*10)/10, (N.S.bs[id]||[])[B.PA]||0]); })()`);
  await A.p.evaluate(() => { const G = window.__game; G.soloNextDay(); G.morningNotes = []; });
  const a1 = await A.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,R=fwlY(N,y).ph,me=N.mgr.team; const snap=${JSON.stringify(snap)}; const st=snap.map(([id,o0,pa0])=>({ id, o0, s:R.st[id], o1: Math.round(ovrOf(N.L.players[id])*10)/10, pa: (S.bs[id]||[])[B.PA]||0, pa0 })); const allP=Object.values(R.part).reduce((s,x)=>s+x.length,0); const runAgain=JSON.stringify(R.res); fwlRun(N,y,'ph'); return { res: R.res && { champ:R.res.champ, rows:R.res.rows.length }, allP, mine: st.length, statted: st.filter(x=>x.s).length, grew: st.filter(x=>x.s&&x.o1>x.o0).length, offPA: st.filter(x=>x.pa!==x.pa0).length, same: JSON.stringify(R.res)===runAgain, removedOut: !R.part[me].includes('${a0.removed[0]}'), ex: st.slice(0,3) }; })()`);
  rec('FWL-PHOENIX', a1.res && a1.res.rows === 17 && a1.allP > 100 && a1.statted === a1.mine && a1.grew >= Math.floor(a1.mine * 0.5) && a1.offPA === 0 && a1.same && a1.removedOut ? 'PASS' : 'FAIL', a1);
  // アジアウインター：開催年の判定と、2013年の分を処理（各球団4人・イースタン／ウエスタン選抜）
  const a2 = await A.ev(`(()=>{ const N=CUR_N; const on=[2011,2012,2019,2020,2022,2023].map(y=>fwlOn('awb',y)?1:0); const R=fwlRun(N,2013,'awb'); const per=Object.values(R.part).map(x=>x.length); const names=R.res.rows.map(r=>r.n); return { on, per, names, statted:Object.keys(R.st).length, young: Object.values(R.part).flat().every(id=>num(N.L.players[id].age)<=24) }; })()`);
  rec('FWL-AWB', a2.on.join() === '0,1,1,0,0,1' && a2.per.every(n => n <= 4 && n >= 1) && a2.names.includes('NPBイースタン選抜') && a2.names.includes('NPBウエスタン選抜') && a2.statted >= 30 && a2.young ? 'PASS' : 'FAIL', a2);
  if (dir) { await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('fwlMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/fwl_menu.png` }); }
  rec('PAGE-ERR', A.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.slice(0, 3));
  process.exit(0);
})();
