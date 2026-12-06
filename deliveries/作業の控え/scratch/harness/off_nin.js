// 任意引退。node off_nin.js <html> <md100.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : '') + (x.sub ? '｜' + x.sub : '')).slice(0, 6) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(400); return B; }
(async () => {
  const [file, s100, out, dir] = process.argv.slice(2); OUT = out;
  const A = await load(file, fs.readFileSync(s100, 'utf8'), 201); if (dir) await A.p.setViewportSize({ width: 390, height: 844 });
  // オフ（md100）：引退を表明した選手。あなたの球団の1人を自由契約に、もう1人（現役）を任意引退にする
  const a0 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), S = N.S, me = N.mgr.team, y = S.y;
    const ret = Object.values(N.L.players).filter(p => p && p.team && p.retAnn === y && !p.fr && p.id !== 'ME'); const mineRet = ret.filter(p => p.team === me);
    const log = []; let freed = null; if (mineRet.length) { const L0 = Object.values(N.L.players).filter(p => p && p.team === me && p.retAnn === y && !p.fr && p.id !== 'ME'); freed = L0[0].id; await ev('ninMenu')(eval(SC)([1, 0, 4], log), N); }
    const T = N.L.teams[me], cand = [...T.bat, ...T.pit, ...(T.fb || []), ...(T.fp || [])].map(id => N.L.players[id]).filter(p => p && p.id !== 'ME' && !p.fr && p.retAnn !== y);
    const made = cand[0]; await ev('ninMenu')(eval(SC)([2, 0, 0, 4], log), N);
    return { y, done: S.done, N: S.N, md: S.curMd, ret: ret.length, mineRet: mineRet.map(p => p.id), freed, off: ev('ninStore')(N).ninOff, made: { id: made.id, n: made.n, retAnn: made.retAnn, cy: (made.cy || []).length }, retIds: ret.map(p => p.id), log: log.filter(x => x.info).map(x => x.L.join('')) }; }, SC);
  rec('NIN-OFFSEASON-MENU', a0.done >= a0.N && a0.ret > 0 && a0.made.retAnn === a0.y && a0.log.some(x => /任意引退選手として公示/.test(x)) && (a0.freed ? a0.off[a0.freed] === a0.y : true) ? 'PASS' : 'FAIL', a0);
  // 引退した年のうちは復帰できない
  const a1 = await A.ev(`(()=>{ const N=CUR_N; return ninCan(N, '${a0.made.id}', N.mgr.team); })()`);
  rec('NIN-SAME-YEAR', !a1.ok && /引退した年のうちは/.test(a1.why) ? 'PASS' : 'FAIL', a1);
  // CPUの球団の復帰（オフ・年1回）：引退から1年・34歳以下・引退時の総合58以上の記録を置いて確かめる
  const a2 = await A.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,me=N.mgr.team,Z=ninStore(N); const cp=Object.values(N.L.players).filter(p=>p&&p.team&&p.team!==me&&!p.fr&&p.id!=='ME'&&num(p.age)<=33&&ovrOf(p)>=58).slice(0,40); const fake=[]; for(const p of cp){ const id='nin_t_'+p.id; const q=JSON.parse(JSON.stringify(p)); q.id=id; Z.nin[id]={ t:p.team, y:y-1, age:num(p.age), n:p.n, pos:p.pos, ovr:Math.round(ovrOf(p)), st:'任意引退', p:q, d:0 }; fake.push(id); } Z.ninCpuY=0; S.curMd=Math.max(100, num(S.curMd)); const n0={}; for(const t of TEAMS) n0[t.id]=offRosterN(N,t.id); ninCpuDaily(N); const back=fake.filter(id=>Z.nin[id].st==='復帰'); const ok=back.every(id=>{ const e=Z.nin[id], p=N.L.players[e.newId]; const T=N.L.teams[e.t]; return p&&p.team===e.t&&[...(T.fb||[]),...(T.fp||[])].includes(e.newId); }); const again=(()=>{ Z.nin[fake[0]].st==='任意引退'; const c=back.length; ninCpuDaily(N); return fake.filter(id=>Z.nin[id].st==='復帰').length===c; })(); for(const id of fake) if(Z.nin[id].st==='任意引退') delete Z.nin[id]; return { fake: fake.length, back: back.length, ok, again, ex: back.slice(0,2).map(id=>({ n:Z.nin[id].n, t:Z.nin[id].t, newId:Z.nin[id].newId })) }; })()`);
  rec('NIN-CPU-BACK', a2.fake >= 20 && a2.back >= 1 && a2.ok && a2.again ? 'PASS' : 'FAIL', a2);
  // 年度替わりまで進める：引退した選手が保有権つきで残る（自由契約にした選手は残らない）
  let yy = 0; for (let i = 0; i < 12; i++) { await days(A.p, 4); yy = await A.ev(`ninYear(CUR_N)`); if (yy > a0.y) break; }
  const a3 = await A.ev(`(()=>{ const N=CUR_N,Z=ninStore(N),y0=${a0.y}; const ids=${JSON.stringify(a0.retIds)}; const made='${a0.made.id}', freed=${JSON.stringify(a0.freed)}; const inStore=ids.filter(id=>Z.nin[id]&&Z.nin[id].st==='任意引退'&&Z.nin[id].y===y0); const gone=ids.filter(id=>!N.L.players[id]); const m=Z.nin[made]; return { y: ninYear(N), ret: ids.length, inStore: inStore.length, gone: gone.length, freedIn: freed? !!Z.nin[freed] : null, made: m? { st:m.st, y:m.y, t:m.t, cyY: (m.p.cy||[]).map(r=>r.y), inLeague: !!N.L.players[made] } : null, sample: inStore.slice(0,2).map(id=>({ n:Z.nin[id].n, t:Z.nin[id].t, age:Z.nin[id].age, cy:(Z.nin[id].p.cy||[]).length })) }; })()`);
  rec('NIN-ROLLOVER', a3.y === a0.y + 1 && a3.gone >= a3.inStore && a3.inStore >= a3.ret - (a0.freed ? 1 : 0) - 2 && a3.inStore > 0 && (a0.freed ? a3.freedIn === false : true) && a3.made && a3.made.st === '任意引退' && !a3.made.inLeague && a3.made.cyY.includes(a0.y) ? 'PASS' : 'FAIL', a3);
  // あなたの球団の任意引退選手を復帰させる（画面の流れ）。能力はブランクと年齢で下がり、通算の記録は続く
  await A.p.evaluate(id => { window.__MADE = id; }, a0.made.id);
  const a4 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), me = N.mgr.team, Z = ev('ninStore')(N); const act = Object.entries(Z.nin).filter(([, e]) => e.t === me && e.st === '任意引退'); const i = act.findIndex(([id]) => id === window.__MADE); const [pid, e] = act[i]; let freed = null; if (ev('offRosterN')(N, me) >= 70) { const T0 = N.L.teams[me]; const k = (T0.fb || []).length ? 'fb' : 'fp'; freed = T0[k].filter(id => id !== 'ME' && N.L.players[id] && !N.L.players[id].ikusei).pop(); T0[k] = T0[k].filter(id => id !== freed); N.L.players[freed].team = null; } /* 支配下が満員なら、二軍の1人を外して枠をあける（復帰の条件の確認のため） */ const can = ev('ninCan')(N, pid, me); const n0 = ev('offRosterN')(N, me);
    const log = []; await ev('ninMenu')(eval(SC)([0, i, 0, 4], log), N); const p = N.L.players[e.newId || pid]; const T = N.L.teams[me];
    return { freed, can, st: e.st, newId: e.newId, team: p && p.team, inFarm: [...(T.fb || []), ...(T.fp || [])].includes(e.newId), age: p && p.age, age0: e.age, con: [e.p.con, p && p.con], ctl: [e.p.ctl, p && p.ctl], cy: (p && p.cy || []).map(r => r.y), hx: (p && p.hx || []).slice(-1), roster: [n0, ev('offRosterN')(N, me)], info: log.filter(x => x.info).map(x => x.L.join('')) }; }, SC).catch(e => ({ err: String(e).slice(0, 200) }));
  rec('NIN-BACK', a4.can && a4.can.ok && a4.st === '復帰' && a4.team && a4.inFarm && a4.age === a4.age0 + 1 && (a4.con[1] < a4.con[0] || a4.ctl[1] < a4.ctl[0]) && a4.cy.includes(a0.y) && /現役復帰/.test(JSON.stringify(a4.hx)) && a4.roster[1] === a4.roster[0] + 1 ? 'PASS' : 'FAIL', a4);
  // 保有権：ほかの球団の任意引退選手は復帰させられない。手放すと完全引退
  const a5 = await A.ev(`(()=>{ const N=CUR_N,Z=ninStore(N),me=N.mgr.team; const o=Object.entries(Z.nin).find(([,e])=>e.t!==me&&e.st==='任意引退'); if(!o) return null; const c1=ninCan(N,o[0],me); const c2=ninCan(N,o[0],o[1].t); const mine=Object.entries(Z.nin).find(([,e])=>e.t===me&&e.st==='任意引退'); let fr=null; if(mine){ ninFree(N,mine[0]); fr={ st:Z.nin[mine[0]].st, can: ninCan(N,mine[0],me) }; } return { c1, c2, fr }; })()`);
  rec('NIN-RIGHTS', a5 && !a5.c1.ok && /保有権は/.test(a5.c1.why) && a5.c2.ok && (!a5.fr || (a5.fr.st === '自由契約' && !a5.fr.can.ok)) ? 'PASS' : 'FAIL', a5);
  if (dir) { await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ninMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/nin_menu.png` }); await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); }
  // セーブと読み込み
  const json = await A.p.evaluate(() => JSON.stringify(window.__game.state)); const n0 = await A.ev(`Object.keys(ninStore(CUR_N).nin).length`);
  const C = await load(file, json, 202); const n1 = await C.ev(`Object.keys(ninStore(CUR_N).nin).length`);
  rec('NIN-SAVE', n0 > 0 && n1 === n0 ? 'PASS' : 'FAIL', { n0, n1 });
  rec('PAGE-ERR', A.errs.length + C.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(C.errs).slice(0, 3));
  process.exit(0);
})();
