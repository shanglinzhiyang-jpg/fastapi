// OFFSEASON 2.0 P2c（後半）三軍 tests. node off_p2c3.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, , dir] = process.argv.slice(2); const j76 = fs.readFileSync(s76, 'utf8'); const t0 = Date.now();
  const B = await load(file, j76, 41); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await days(B.p, 1);
  // 監督の球団に三軍を置き、二軍の6人（育成選手1人を含む）を三軍へ。数日進める
  const s0 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,my=N.mgr.team,T=N.L.teams[my]; const p=genBatter(N.L,'SS',TIER_M.prospect+4,{age:19}); p.team=null; N.L.players[p.id]=p; p.ikusei=1; offTxCommit(N,{id:'test:t3ik:'+p.id,type:'育成契約',moves:[{pid:p.id,from:null,to:my,list:'fb'}],why:'試験'}); offIkSet(N,p.id,my,y,3,offIkRules(N,y).minSal,'試験');
    const r=offT3Set(N,my,true,'監督'); const free=id=>!(typeof intlHeld==='function'&&intlHeld(N,id)); const pick=[p.id,...T.fb.filter(id=>id!==p.id&&free(id)).slice(-3),...T.fp.filter(free).slice(-2)]; const mv=pick.map(id=>offT3Move(N,my,id,true,'監督').ok); const top=T.bat.find(id=>id!=='ME'); const bad=offT3Move(N,my,top,true,'監督');
    const own={ fb:T.fb.slice().sort(), fp:T.fp.slice().sort(), bat:T.bat.slice().sort(), pit:T.pit.slice().sort() }; const con=Object.fromEntries(pick.map(id=>[id,JSON.stringify(offCon(N,id).yrs)])); return { on:r, moved:mv, topRefused:bad, ids:pick, own, con, ik:p.id, n:offRosterN(N,my) }; })()`);
  const f0 = await B.ev(`(()=>{ const S=CUR_N.S; return Object.fromEntries(${JSON.stringify(s0.ids)}.map(id=>{ const F=S.farm&&S.farm[id]; return [id,(F&&F.b?F.b[0]:0)+(F&&F.p?F.p[0]:0)]; })); })()`);
  const d0 = await B.ev(`tmNowDay(CUR_N)`);
  for (let i = 0; i < 4; i++) await days(B.p, 1);
  const s1 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,my=N.mgr.team,K=offT3(N); const ids=${JSON.stringify(s0.ids)}; const farmNow=Object.fromEntries(ids.map(id=>{ const F=S.farm&&S.farm[id]; return [id,(F&&F.b?F.b[0]:0)+(F&&F.p?F.p[0]:0)]; })); const f0=${JSON.stringify(f0)};
    const playedFarm=ids.filter(id=>farmNow[id]>f0[id]); const t3=K.t3st[String(y)]||{}; const playedT3=ids.filter(id=>t3[id]&&((t3[id].b&&t3[id].b[0])||(t3[id].p&&t3[id].p[0]))); const days=Object.keys(K.t3app).filter(d=>+d>${d0}); let both=0; for (const d of days) { const D=K.t3app[d]; /* recorded per id once with first place; duplicates recorded in t3dup */ } return { inT3:offT3Ids(N,my).length, playedFarm, playedT3:playedT3.length, days:days.length, dup:(K.t3dup||[]).length, H:offT3Ids(N,'H').length, G:offT3Ids(N,'G').length, cpuAny:Object.keys(N.L.teams).filter(t=>t!==my&&offT3Cfg(N,t).on).length, t3stats:JSON.stringify(t3['${s0.ik}']||null) }; })()`);
  // 三軍をやめる：二軍に戻るだけ（名簿・保有・契約・成績はそのまま）→ もう一度置く
  const off = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,my=N.mgr.team,T=N.L.teams[my],K=offT3(N); const before={ fb:T.fb.slice().sort(), fp:T.fp.slice().sort(), bat:T.bat.slice().sort(), pit:T.pit.slice().sort() }; const st0=JSON.stringify(K.t3st[String(y)]||{}); const fs0=JSON.stringify(${JSON.stringify(s0.ids)}.map(id=>S.farm[id]||null));
    const r=offT3Set(N,my,false,'監督'); const after={ fb:T.fb.slice().sort(), fp:T.fp.slice().sort(), bat:T.bat.slice().sort(), pit:T.pit.slice().sort() }; const same=JSON.stringify(before)===JSON.stringify(after); const con=${JSON.stringify(s0.con)}; const conSame=Object.entries(con).every(([id,j])=>JSON.stringify(offCon(N,id).yrs)===j);
    const ik=offIk(N).c['${s0.ik}']; const r2=offT3Set(N,my,true,'監督'); const st1=JSON.stringify(K.t3st[String(y)]||{}); const fs1=JSON.stringify(${JSON.stringify(s0.ids)}.map(id=>S.farm[id]||null)); const own=${JSON.stringify(s0.ids)}.every(id=>N.L.players[id]&&N.L.players[id].team===my&&offWhere(N,id).length===1);
    return { off:r, rosterSame:same, idsAfterOff:offT3Cfg(N,my).ids.length, conSame, ikStill:ik&&ik.st, t3StatsKept:st0===st1&&st0.length>2, farmStatsKept:fs0===fs1, ownership:own, onAgain:r2, n:offRosterN(N,my), audit:(offAudit(N).err||[]).length }; })()`);
  rec('T088', s0.on.ok && s0.moved.every(Boolean) && !s0.topRefused.ok && s1.inT3 === 6 && s1.playedFarm.length === 0 && s1.playedT3 > 0 && s1.dup === 0 && off.rosterSame && off.idsAfterOff === 0 && off.ownership && off.n === s0.n && off.audit === 0 ? 'PASS' : 'FAIL',
    { note: '三軍の選手は二軍の試合に出ない（同じ日に両方に出ない）。三軍をやめても選手数・保有権は同じ', setup: { moved: s0.moved, topPlayerRefused: s0.topRefused }, after4days: s1, off });
  rec('T43', off.conSame && off.ikStill === '育成' && off.t3StatsKept && off.farmStatsKept && off.rosterSame ? 'PASS' : 'FAIL', { note: '三軍のON/OFFで契約・成績が消えない', contractsSame: off.conSame, ikusei: off.ikStill, t3Stats: off.t3StatsKept, farmStats: off.farmStatsKept, sample: s1.t3stats });
  rec('T3-CPU', s1.H > 0 && s1.G > 0 && s1.dup === 0 ? 'PASS' : 'FAIL', { note: '三軍のあるCPU球団（初期設定でソフトバンク・巨人）が週1回の育成会議で振り分ける。二軍の試合の人数（野手9・投手5）は残す', H: s1.H, G: s1.G, teamsWith3: s1.cpuAny });
  // 画面操作
  const drive = (picks) => B.p.evaluate(async (picks) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = []; const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? opts[opts.length - 1].label : opts[v] ? opts[v].label : '?']); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 120)]); }, async rich() { } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => x[0].startsWith('三軍')); await act[1](); return log; }, picks);
  const l1 = await drive([1, 0, 2, 0, null]); // 二軍から三軍へ → 1人目 → 三軍から二軍へ → 1人目
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(`offPage(CUR_N).tabs.find(t=>t.label==='三軍').blocks`); sc.rich('編成センター', () => ({ blocks: bl })); }); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p2c3_tab.png` }); }
  rec('UI-T3', l1.filter(x => x[0] === 'info').length >= 2 && B.errs.length === 0 ? 'PASS' : 'FAIL', { log: l1, errs: B.errs.slice(0, 3) });
  // 翌年：三軍の成績が年度ごとに残る・監査
  for (let i = 0; i < 60; i++) { const m = await B.ev(`CUR_N.S.curMd`); if (m >= 2 && m < 50) break; await days(B.p, 1); }
  const ny = await B.ev(`(()=>{ const N=CUR_N,K=offT3(N),y=N.S.y,my=N.mgr.team; const tab=offT3Tab(N); return { y, last:Object.keys(K.t3st[String(y-1)]||{}).length, ik:N.L.players['${s0.ik}']&&N.L.players['${s0.ik}'].team, on:offT3Cfg(N,my).on, nan:/NaN|undefined/.test(JSON.stringify(tab)), dup:(K.t3dup||[]).length, audit:(offAudit(N).err||[]).length, auditSample:(offAudit(N).err||[]).slice(0,3) }; })()`);
  rec('T3-YEAR', ny.y === 2005 && ny.last > 0 && ny.ik && !ny.nan && ny.dup === 0 && ny.audit === 0 ? 'PASS' : 'FAIL', { ...ny, sec: Math.round((Date.now() - t0) / 1000) });
  process.exit(0);
})();
