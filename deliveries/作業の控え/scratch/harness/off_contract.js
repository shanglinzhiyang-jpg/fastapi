// 参稼報酬・出来高・トレード拒否権。node off_contract.js <html> <md105.json> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.sub ? '｜' + x.sub : '')).slice(0, 4) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(400); return B; }
const step = async (B, n) => { for (let i = 0; i < n; i++) await B.p.evaluate(() => { const G = window.__game; G.soloNextDay(); G.morningNotes = []; }); };
(async () => {
  const [file, s105, out, dir] = process.argv.slice(2); OUT = out;
  const A = await load(file, fs.readFileSync(s105, 'utf8'), 281); if (dir) await A.p.setViewportSize({ width: 390, height: 844 });
  await step(A, 2);
  // 一軍最低保障（2004年・現代型＝1600万円）
  const a1 = await A.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,o=offConStore(N); const L=Object.values(o.comp).filter(e=>e.cat==='一軍最低保障（差額）'&&e.y===y); const bad=L.filter(e=>{ const sal=paySal(N,e.pid,y); return !(sal<16e6 && e.amt<=16e6-sal+1e4 && e.amt>0 && /一軍[0-9]+日/.test(e.src)); }); const done=o.comp['min1:'+y+':done']; return { y, md:S.curMd, n:L.length, bad:bad.length, done: done&&done.st, ex:L.slice(0,3).map(e=>[tmName(N,e.pid),e.amt,e.src]), again:(payMin1Settle(N), Object.values(o.comp).filter(e=>e.cat==='一軍最低保障（差額）'&&e.y===y).length) }; })()`);
  rec('PAY-MIN1', a1.n > 0 && a1.bad === 0 && a1.done === '処理済み' && a1.again === a1.n ? 'PASS' : 'FAIL', a1);
  // 12月下旬（md116）まで：CPU球団の契約に翌年の出来高、トレード拒否権
  for (let i = 0; i < 20; i++) { const md = await A.ev(`num(CUR_N.S.curMd)`); if (md >= 117) break; await step(A, 1); }
  const a2 = await A.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,o=offConStore(N),me=N.mgr.team; let cpu=0,mine=0,bad=0,elig=0; for(const c of Object.values(o.con)){ const p=tmP(N,c.pid); if(!p||!p.team) continue; const r=c.yrs[y+1]; if(r&&r.sal!=null&&(num(r.sal)>=5e7||p.fr)&&p.team!==me) elig++; for(const x of c.inc){ if(x.y!==y+1||x.case!=='CPU球団の契約（自動）') continue; if(p.team===me) mine++; else cpu++; const rr=x.amt/num(r&&r.sal); if(!(rr>=0.09&&rr<=0.21)) bad++; } } return { md:S.curMd, elig, cpu, mine, bad, n27: o.p27 && o.p27.incN }; })()`);
  rec('PAY-INC', a2.cpu > 0 && a2.mine === 0 && a2.bad === 0 && a2.cpu <= a2.elig ? 'PASS' : 'FAIL', a2);
  // 拒否権：CPU球団の選手に拒否権を付け、監督の申し出で同意・拒否の両方を確かめる
  const a3 = await A.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,me=N.mgr.team; const nat=Object.values(offConStore(N).con).filter(c=>c.ntc).length; const myT=N.L.teams[me]; const give=[...myT.fb].filter(id=>id!=='ME'&&N.L.players[id]).slice(0,1);
    const res=[]; for(const t of TEAMS){ if(t.id===me) continue; const T=N.L.teams[t.id]; for(const id of [...T.bat,...T.pit].slice(0,12)){ ntcSet(N,id,y,y+2,'試験'); const r=offTradeEval(N,me,t.id,give,[id],0); const L=r.ntc||[]; res.push({ id, t:t.id, ok:L[0]&&L[0].ok, why:(r.why||[]).filter(w=>/拒否権/.test(w)), warn:(r.warn||[]).filter(w=>/同意/.test(w)) }); if(res.filter(x=>x.ok).length&&res.filter(x=>x.ok===false).length>=2) break; } if(res.filter(x=>x.ok).length&&res.filter(x=>x.ok===false).length>=2) break; }
    const no=res.find(x=>x.ok===false), yes=res.find(x=>x.ok); const same=no?offTradeEval(N,me,no.t,give,[no.id],0).ntc[0].ok===false:null;
    const ex=no?offTradeExec(N,me,no.t,give,[no.id],0,null):null; return { nat, n:res.length, no, yes, same, exec: ex&&{ ok:ex.ok, err:(ex.err||[]).join('').slice(0,120) }, stay: no?tmP(N,no.id).team===no.t:null, giveStay: give[0]?tmP(N,give[0]).team===me:null }; })()`);
  rec('NTC-TRADE', a3.no && a3.no.why.length && a3.yes && a3.yes.warn.length && a3.same && a3.exec && !a3.exec.ok && a3.stay && a3.giveStay ? 'PASS' : 'FAIL', a3);
  // 自然に付いた拒否権（FA・複数年）と、画面から自分の球団の選手に付ける
  const a4 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), S = N.S, y = S.y, o = ev('offConStore')(N); const nat = Object.values(o.con).filter(c => c.ntc && c.ntc.by !== '試験').map(c => c.ntc.by); const log = []; await ev('ntcMenu')(eval(SC)([1, 0, 3], log), N);
    const mine = Object.values(o.con).filter(c => c.ntc && c.ntc.by === '監督が付けた'); return { nat: nat.length, by: [...new Set(nat)], mine: mine.length, info: log.filter(x => x.info).map(x => x.L.join('')), g: o.p28 }; }, SC);
  rec('NTC-GRANT', a4.mine === 1 && a4.info.some(x => /トレード拒否権を付けた/.test(x)) ? (a4.nat > 0 ? 'PASS' : 'PARTIAL') : 'FAIL', a4);
  // 画面：参稼報酬・出来高
  const a5 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), log = []; await ev('payMenu')(eval(SC)([], log), N); return log.filter(x => x.info).map(x => x.L.slice(0, 6)); }, SC);
  rec('PAY-UI', a5.length && /年俸の合計/.test(a5[0][0]) && /一軍最低保障/.test(a5[0].join('')) ? 'PASS' : 'FAIL', a5);
  if (dir) { await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ntcMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/ntc_menu.png` }); await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('payMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/pay_menu.png` }); }
  // 月払い（新しいゲームの4〜5月）
  const B = await boot(file, { seed: 282 }); await newMgrGame(B.p, { team: 'T', league: { T: 2004 } }); await B.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(B.p, 22);
  const b1 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,o=offConStore(N); const L=Object.values(o.comp).filter(e=>e.cat==='参稼報酬（月払い）'&&e.y===y); const months=[...new Set(L.map(e=>e.src.split('月')[0]))]; const per={}; for(const e of L) per[e.t]=(per[e.t]||0)+1; const t='G'; const sum=payIds(N,t).reduce((s,id)=>s+num(paySal(N,id,y)),0); const g=L.filter(e=>e.t===t); return { md:S.curMd, months, teams:Object.keys(per).length, per, check: g.length?[g[0].amt, Math.round(sum/10/1e4)*1e4]:null }; })()`);
  rec('PAY-MONTHLY', b1.months.length >= 2 && b1.teams === 12 && Object.values(b1.per).every(n => n === b1.months.length) && b1.check && Math.abs(b1.check[0] - b1.check[1]) <= b1.check[1] * 0.05 ? 'PASS' : 'FAIL', b1);
  rec('PAGE-ERR', A.errs.length + B.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(B.errs).slice(0, 3));
  process.exit(0);
})();
