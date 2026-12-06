// INTERLEAGUE 1.0 P0 tests. node il_p0.js <html> <out.json> [prevHtml]
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
const SCHED = `(S)=>{ const per={}, opp={}, home={}, lgOpp={}; let bad=0; for (let r=0;r<S.N;r++){ const P=roundPairs(S,r), seen=new Set(); if(P.length!==6) bad++; for(const [h,a] of P){ if(seen.has(h)||seen.has(a)) bad++; seen.add(h); seen.add(a);
    for (const [t,o,hm] of [[h,a,1],[a,h,0]]) { const x=per[t]=per[t]||{tot:0,il:0,home:0}; x.tot++; if(hm) x.home++; if(TEAM[t].lg!==TEAM[o].lg){ x.il++; const k=t+'|'+o; opp[k]=(opp[k]||0)+1; if(hm) home[t]=(home[t]||0)+1; } else { const k=t+'|'+o; lgOpp[k]=(lgOpp[k]||0)+1; } } } }
    const ilOppCounts=[...new Set(Object.values(opp))], ilHome=[...new Set(Object.values(home))], lgCounts=Object.values(lgOpp);
    return { N:S.N, I:S.I, bad, tot:[...new Set(Object.values(per).map(x=>x.tot))], il:[...new Set(Object.values(per).map(x=>x.il))], ilOppCounts, ilHome, lgMin:Math.min(...lgCounts), lgMax:Math.max(...lgCounts) }; }`;
async function fresh(file, team, league, cfg) {
  const B = await boot(file); await newMgrGame(B.p, { team, league });
  const r = await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb; const c=ilCfg(N); Object.assign(c, ${JSON.stringify(cfg)}); const applied = N.S ? ilApplyNow(N) : 'noS'; return { applied }; })()`);
  await days(B.p, 1);
  const r2 = await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb; return { y:N.S&&N.S.y, N:N.S&&N.S.N, I:N.S&&N.S.I, done:N.S&&N.S.done, ilv:N.S&&N.S.ilv }; })()`);
  return { ...B, init: { ...r, ...r2 } };
}
(async () => {
  const [file, out, prev] = process.argv.slice(2);
  // ---- T01 / T02: schedule for every format, keep / add ----
  {
    const B = await boot(file); await newMgrGame(B.p, { team: 'G', league: {} }); await days(B.p, 1);
    const t = await B.ev(`(()=>{ const N=CUR_N, S0=N.S, sched=${SCHED}, out={};
      const modes=[['none','keep'],['12','keep'],['18','keep'],['24','keep'],['36','keep'],['custom6','keep'],['custom30','keep'],['18','add'],['36','add'],['none','add'],['y2020','keep'],['auto','keep']];
      for (const y of [2004, 2015]) for (const [m,tot] of modes) { const c=ilCfg(N); c.mode=m.startsWith('custom')?'custom':m; if(m.startsWith('custom')) c.custom=+m.slice(6); c.total=tot; const p=ilPlan(N,y); const S={ y, N:p.N, I:p.I, ilc:p.custom?1:0, ilv:{dh:'base'} }; out[y+':'+m+':'+tot]={ plan:{N:p.N,I:p.I}, ...sched(S) }; }
      const c=ilCfg(N); c.mode='auto'; c.total='keep'; return out; })()`);
    const exp = (k, r) => { const [y, m, tot] = k.split(':'); const base = +y >= 2015 ? 143 : 140, baseI = +y >= 2015 ? 18 : 0; const I = m === 'none' || m === 'y2020' ? 0 : m === 'auto' ? baseI : m.startsWith('custom') ? +m.slice(6) : +m; const N = m === 'auto' ? base : tot === 'keep' ? base : base - baseI + I; return { N, I }; };
    const bad = Object.entries(t).filter(([k, r]) => { const e = exp(k, r); return r.N !== e.N || r.I !== e.I || r.bad || r.tot.length !== 1 || r.tot[0] !== e.N || r.il.length !== 1 || r.il[0] !== e.I || (e.I && (r.ilOppCounts.length !== 1 || r.ilOppCounts[0] !== e.I / 6)) || (e.I && r.ilHome.some(h => Math.abs(h - e.I / 2) > e.I / 6)); });
    rec('T01', bad.length === 0 ? 'PASS' : 'FAIL', { checked: Object.keys(t).length, bad: bad.map(([k, r]) => [k, r]), sample: Object.fromEntries(Object.entries(t).filter(([k]) => /:(12|18|24|36|custom30):keep|none:add|18:add/.test(k)).slice(0, 8)) });
    const lg = Object.entries(t).map(([k, r]) => [k, r.lgMax - r.lgMin]).filter(([, d]) => d > 3);
    rec('T02', bad.length === 0 && lg.length === 0 ? 'PASS' : 'FAIL', { keepAdd: Object.fromEntries(Object.entries(t).filter(([k]) => /:(18|36|none):(keep|add)/.test(k)).map(([k, r]) => [k, `年間${r.N}・交流戦${r.I}・リーグ戦の対戦相手ごと${r.lgMin}〜${r.lgMax}`])), unbalanced: lg });
    await B.b.close();
  }
  // ---- T03 / T04 / T05: a Central team through a real 18-game interleague (2004 league set to 2015 format), then 10 more games ----
  {
    const B = await fresh(file, 'T', { T: 1987 }, { mode: '18', total: 'keep', dh: 'base' });
    await B.ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord.dh=kmAutoOrder(N,K.team,true); K.ord.nodh=kmAutoOrder(N,K.team,false); kmSetRotation(N,kmRotation(N)); K.cl=kmCloser(N); K.su=kmSetups(N).slice(0,2); return 1; })()`);
    const range = await B.ev(`ilRange(CUR_N.S)`);
    let guard = 0; while (guard++ < 200) { const d = await B.ev(`CUR_N.S.done`); if (d >= range.iE + 12) break; await days(B.p, 3); }
    const t03 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm,my=N.mgr.team, R=ilRange(S); const L=Z.order.map(id=>Z.games[id]).filter(G=>G&&G.k==='R'&&(G.h===my||G.a===my));
      const need={C:1,'1B':1,'2B':1,'3B':1,SS:1,OF:3}; const res={ games:0, il:0, dhGames:0, badLegal:[], dhMismatch:[], noReason:0, after:0 };
      for (const G of L) { const c=G.c&&G.c[my]; if(!c) continue; res.games++; const il=TEAM[G.h].lg!==TEAM[G.a].lg; if(il) res.il++; if (G.r>R.iE) res.after++;
        const has={}; for(const [id,ps] of c.l) has[ps]=(has[ps]||0)+1; const ok=Object.entries(need).every(([k,n])=>(has[k]||0)===n) && (c.dh ? (has.DH===1 && !has.P) : (!has.DH)); if(!ok) res.badLegal.push([G.r, JSON.stringify(has)]);
        if (c.dh) res.dhGames++; if (!!c.dh !== ilDH(S,G.h,G.a)) res.dhMismatch.push(G.r);
        res.noReason += (G.dif||[]).filter(d=>d.by==='不明').length; }
      // main players: top 5 of the fixed order who were healthy — absent only with a recorded reason
      return res; })()`);
    console.log('init', JSON.stringify(B.init)); rec('T03', t03.il === 18 && t03.badLegal.length === 0 && t03.dhMismatch.length === 0 && t03.noReason === 0 && t03.after >= 8 ? 'PASS' : 'FAIL', t03);
    // T04: replay finalized interleague games → nothing changes
    const snap = `(()=>{ const N=CUR_N,S=N.S,Z=S.tm; const h=s=>{let x=0;for(let i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))|0;return x;}; return { st:h(JSON.stringify(S.st)), bs:h(JSON.stringify(S.bs)), ps:h(JSON.stringify(S.ps)), il:h(JSON.stringify(Z.il)), it:h(JSON.stringify(S.p2&&S.p2.it||{})), order:Z.order.length }; })()`;
    const s0 = await B.ev(snap);
    const rep = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm,out={games:[],farm:[],notes:[],toasts:[]}; const L=Object.values(Z.games).filter(G=>G.k==='R'&&TEAM[G.h].lg!==TEAM[G.a].lg).slice(-6); return L.map(G=>playGame(N,S,G.h,G.a,'R',roundMd(S,G.r),G.r,out)===null?'拒否':'実行'); })()`);
    const s1 = await B.ev(snap);
    const ch = Object.keys(s0).filter(k => s0[k] !== s1[k]);
    const au = await B.ev(`ilAudit(CUR_N)`);
    rec('T04', ch.length === 0 && rep.every(x => x === '拒否') && au.ok ? 'PASS' : 'FAIL', { replayed: rep, changed: ch, audit: au });
    // T05: standings vs an independent recount from the game ledger + tie-break unit cases + magic number
    const t05 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm; const rec={}; for(const id of Z.order){ const G=Z.games[id]; if(!G||G.k!=='R'||TEAM[G.h].lg===TEAM[G.a].lg) continue; for(const [t,a,b] of [[G.h,G.s[0],G.s[1]],[G.a,G.s[1],G.s[0]]]){ const x=rec[t]=rec[t]||[0,0,0]; if(a>b)x[0]++; else if(a<b)x[1]++; else x[2]++; } }
      const st=ilStandings(N,S); const mism=st.filter(r=>{ const x=rec[r.id]||[0,0,0]; return x[0]!==r.w||x[1]!==r.l||x[2]!==r.d; }).map(r=>r.id);
      const sorted = st.every((r,i)=> i===0 || (st[i-1].pct??-1) > (r.pct??-1) - 1e-12);
      // unit: ties
      const X0=S.tm.il, keep=JSON.stringify(X0);
      const mk=(o)=>{ S.tm.il={ g:{}, t:o, b:{}, p:{}, h2h:{} }; return ilStandings(N,S).slice(0,2).map(r=>r.id+':'+(r.tieBy||'')); };
      const base={w:10,l:8,d:0,rs:80,ra:70,oi:160,di:160,er:60,era:55,seq:[]};
      const u1=mk({G:{...base},T:{...base,w:11,l:8}}); // higher pct
      const u2=mk({G:{...base,w:10,l:5},T:{...base,w:12,l:6}}); // same pct .667 → more wins (T)
      const u3=mk({G:{...base,rs:90},T:{...base}}); // same pct & wins → TQB (G)
      S.tm.il=JSON.parse(keep);
      // magic: synthetic, 18 games, leader 14-0 with 4 left vs others max
      const T0={}; for (const t of TEAMS) T0[t.id]={...base,w:5,l:9,d:0}; T0.G={...base,w:14,l:0,d:0}; T0.T={...base,w:9,l:5,d:0}; S.tm.il={ g:{}, t:T0, b:{}, p:{}, h2h:{} }; const race=ilRace(N,S); const T1={...T0, G:{...base,w:12,l:2,d:0}, T:{...base,w:11,l:3,d:0}}; S.tm.il={ g:{}, t:T1, b:{}, p:{}, h2h:{} }; const race2=ilRace(N,S); const g2=race2.rows.find(r=>r.id==='G'); const g=race.rows.find(r=>r.id==='G'), tt=race.rows.find(r=>r.id==='T');
      S.tm.il=JSON.parse(keep);
      return { mism, sorted, unit:{pct:u1, wins:u2, tqb:u3}, magic:{ G:g.magic, Tpossible:tt.possible, Gleft:g.left, Tleft:tt.left, close:{ G12_2_vs_T11_3:g2.magic } } }; })()`);
    const okU = t05.unit.pct[0].startsWith('T') && t05.unit.wins[0].startsWith('T') && t05.unit.wins[1].includes('勝利数') && t05.unit.tqb[0].startsWith('G') && t05.unit.tqb[1].includes('TQB');
    // G 14-0, 4 left: T 9-5 with 4 left can reach 13-5 (.722) < G's worst 14-4 (.778) → magic 0
    rec('T05', t05.mism.length === 0 && t05.sorted && okU && t05.magic.G === 0 && t05.magic.Tpossible === false && t05.magic.close.G12_2_vs_T11_3 === 4 ? 'PASS' : 'FAIL', t05);
    R.pageErrors1 = B.errs.slice(0, 5);
    await B.b.close();
  }
  // ---- DH rule modes ----
  {
    const B = await fresh(file, 'T', { T: 1987 }, { mode: '18', total: 'keep', dh: 'all' });
    await days(B.p, 12);
    const r = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm,my=N.mgr.team; const L=Z.order.map(id=>Z.games[id]).filter(G=>G&&G.c&&G.c[my]); return { mode:S.ilv.dh, games:L.length, allDH:L.every(G=>G.c[my].dh===true), homeCe:L.filter(G=>TEAM[G.h].lg==='C').length }; })()`);
    rec('DH-ALL', r.games > 5 && r.allDH && r.homeCe > 0 ? 'PASS' : 'FAIL', r);
    await B.b.close();
  }
  // ---- T10: "none" keeps the existing pennant (2004 league = no interleague already; 2015 league with none) and the default build matches the previous build ----
  {
    const B = await boot(file); await newMgrGame(B.p, { team: 'G', league: {} }); await days(B.p, 1);
    const a = await B.ev(`(()=>{ const S=CUR_N.S; const P=[]; for(let r=0;r<S.N;r++) P.push(roundPairs(S,r).map(x=>x.join('-')).join(',')); return { N:S.N, I:S.I, ilv:S.ilv, sig:P.join('|').length, h:(()=>{let x=0;const s=P.join('|');for(let i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))|0;return x;})() }; })()`);
    await B.b.close();
    let b = null;
    if (prev) { const B2 = await boot(prev); await newMgrGame(B2.p, { team: 'G', league: {} }); await days(B2.p, 1); b = await B2.ev(`(()=>{ const S=CUR_N.S; const P=[]; for(let r=0;r<S.N;r++) P.push(roundPairs(S,r).map(x=>x.join('-')).join(',')); return { N:S.N, I:S.I, h:(()=>{let x=0;const s=P.join('|');for(let i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))|0;return x;})() }; })()`); await B2.b.close(); }
    const B3 = await fresh(file, 'G', { G: 2015, T: 2015, D: 2015, YB: 2015, C: 2015, S: 2015, H: 2015, L: 2015, F: 2015, M: 2015, Bu: 2015, BW: 2015 }, { mode: 'none', total: 'keep' });
    await days(B3.p, 30);
    const c = await B3.ev(`(()=>{ const S=CUR_N.S,Z=S.tm; const il=Object.values(Z.games).filter(G=>G.k==='R'&&TEAM[G.h].lg!==TEAM[G.a].lg).length; return { y:S.y, N:S.N, I:S.I, games:Z.order.length, interGames:il, audit:tmLedgerAudit(CUR_N).ok }; })()`);
    await B3.b.close();
    rec('T10', a.ilv && a.ilv.mode === 'auto' && (!b || (a.N === b.N && a.I === b.I && a.h === b.h)) && c.I === 0 && c.interGames === 0 && c.N === 143 && c.audit ? 'PASS' : 'FAIL', { defaultBuild: a, previousBuild: b, none2015: c });
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
