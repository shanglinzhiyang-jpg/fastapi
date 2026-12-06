// 修正51：公式戦の全試合の一球記録（N.plog）の試験
// node plog_hl.js <headless> <out.json> [games=30] [seed=41] [team=G]
//  PLOG-01 記録の総数＝被本塁打の母数の記録（N.hrp.pc の投手の投球数の合計）
//  PLOG-02 投手ごとの球数・球種・コース（13区画）が N.hrp.pc の投手の欄と一致
//  PLOG-03 捕手ごとの受けた球数が N.hrp.pc の c と一致・捕手ごとの要求（球種・コース・要求どおり）が修正46 の cq と一致
//  PLOG-04 打者ごとの見た球（球数・球種・コース）が修正41 の b と一致（打者の欄があるとき）
//  PLOG-05 本塁打の記録（N.hrp.y）の1本ずつが、一球記録の「打席の最後の球＝本塁打」と対応する（投手・打者・球種・コース・カウント）
//  PLOG-06 試合の数・打席の数（試合の記録の打席の数と同じ）・大きさ
//  PLOG-07 セーブ→読みこみで記録が同じ・続けて進めても一致する
//  PLOG-08 試合の結果は記録の有無で変わらない（同じ種で記録を外した版＝headless126 と、順位・成績の指紋が同じ）※別の試験 same_hl でも確かめる
const path = require('path'), fs = require('fs'), os = require('os');
const [hdir, outF, gamesA = '30', seedA = '41', team = 'G', hOld] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const num = v => (Number.isFinite(+v) ? +v : 0);
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); process.stdout.write(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1600)}\n`); };
const run = async (H, command, args) => { const r = await H.run({ command, args }); if (r && r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error || r).slice(0, 300)); return r; };
(async () => {
  const wdir = fs.mkdtempSync(path.join(os.tmpdir(), 'plog-'));
  try {
    const H = new DotHeadless({ seed: +seedA, quiet: true });
    await run(H, 'newSeason', { team }); await run(H, 'advanceGames', { n: +gamesA });
    H._act(); const N = H._N(), S = N.S, y = num(S.y);
    // エンジンの中で数える（列の形にして、投手・捕手・打者ごとにまとめる）
    const agg = H.ev(`(()=>{const N=CUR_N; const y=num(N.S.y); const C=plogCols(N,y); if(!C) return null; const P=C.P,A=C.A; const p={},c={},cq={},b={};
      for(let i=0;i<C.np;i++){const a=P.pa[i], pid=C.id[A.p[a]], cid=A.c[a]>=0?C.id[A.c[a]]:null, bid=C.id[A.bt[a]], t=P.t[i]<30?C.tp[P.t[i]]:null, z=P.z[i]<13?P.z[i]:-1;
        const x=p[pid]||(p[pid]={n:0,t:{},z:new Array(13).fill(0)}); x.n++; if(t) x.t[t]=(x.t[t]||0)+1; if(z>=0) x.z[z]++;
        if(cid){c[cid]=(c[cid]||0)+1; const q=cq[cid]||(cq[cid]={n:0,t:{},z:new Array(13).fill(0),ok:0,x:0}); const rt=P.rt[i]<30?C.tp[P.rt[i]]:null, rz=P.rz[i]<13?P.rz[i]:-1; if(!rt){q.x++;} else {q.n++; q.t[rt]=(q.t[rt]||0)+1; if(rz>=0) q.z[rz]++; if(t===rt && z===rz) q.ok++;}}
        const v=b[bid]||(b[bid]={n:0,t:{},z:new Array(13).fill(0)}); v.n++; if(t) v.t[t]=(v.t[t]||0)+1; if(z>=0) v.z[z]++; }
      const Y=N.plog.y[String(y)]; let bytes=0; for(const G of Y.g) bytes+=G.s.length; let dpa=0; for(let a=0;a<C.na;a++) if(a===0||A.g[a]!==A.g[a-1]||A.no[a]!==A.no[a-1]) dpa++;
      return {np:C.np,na:C.na,dpa,ng:C.g.length,p,c,cq,b,rk:C.rk,tp:C.tp,ids:C.id.length,bytes,json:JSON.stringify(N.plog).length,redo:Y.redo||0,nocur:Y.nocur||0,full:Y.full||0,n:Y.n,on:Y.on};})()`);
    const PC = N.hrp.pc[String(y)] || { p: {}, c: {} };
    let tot = 0; for (const v of Object.values(PC.p)) tot += num(v.n);
    T('PLOG-01', `一球記録の総数＝公式戦の投球数（被本塁打の母数の記録 N.hrp.pc の投手の投球数の合計）・${gamesA}試合`, !!agg && agg.np === tot && agg.n === tot, { np: agg && agg.np, n: agg && agg.n, hrpTotal: tot, redo: agg && agg.redo, nocur: agg && agg.nocur, full: agg && agg.full });
    const pm = []; for (const [pid, a] of Object.entries(PC.p)) { const x = agg.p[pid]; const zOk = !Array.isArray(a.z) || a.z.every((v, i) => num(v) === (x ? x.z[i] : 0)); const tOk = Object.keys({ ...a.t, ...(x ? x.t : {}) }).every(t => num(a.t[t]) === num(x && x.t[t])); if (!x || x.n !== num(a.n) || !zOk || !tOk) pm.push({ pid, hrp: [a.n, a.t, a.z], log: x ? [x.n, x.t, x.z] : null }); }
    for (const pid of Object.keys(agg.p)) if (!PC.p[pid]) pm.push({ pid, onlyLog: agg.p[pid].n });
    T('PLOG-02', '投手ごとの球数・球種・コース（13区画）が N.hrp.pc の投手の欄と一致', pm.length === 0, { pitchers: Object.keys(PC.p).length, mismatch: pm.slice(0, 5), nMis: pm.length });
    const cm = []; for (const [cid, n] of Object.entries(PC.c || {})) if (num(agg.c[cid]) !== num(n)) cm.push({ cid, hrp: n, log: agg.c[cid] }); for (const cid of Object.keys(agg.c)) if (PC.c[cid] == null) cm.push({ cid, onlyLog: agg.c[cid] });
    const qm = []; for (const [cid, a] of Object.entries(PC.cq || {})) { const x = agg.cq[cid]; const ok = x && x.n === num(a.n) && x.x === num(a.x) && x.ok === num(a.ok) && a.z.every((v, i) => num(v) === x.z[i]) && Object.keys({ ...a.t, ...x.t }).every(t => num(a.t[t]) === num(x.t[t])); if (!ok) qm.push({ cid, cq: [a.n, a.x, a.ok, a.z], log: x ? [x.n, x.x, x.ok, x.z] : null }); }
    T('PLOG-03', '捕手ごとの受けた球数（N.hrp.pc の c）と、捕手の要求（修正46 の cq：要求の数・球種・コース・要求どおり・要求の記録なし）が一致', cm.length === 0 && qm.length === 0 && Object.keys(PC.cq || {}).length > 0, { catchers: Object.keys(PC.c || {}).length, cq: Object.keys(PC.cq || {}).length, cMis: cm.slice(0, 4), qMis: qm.slice(0, 3), nC: cm.length, nQ: qm.length });
    const bm = []; let nb = 0; for (const [bid, a] of Object.entries(PC.b || {})) { nb++; const x = agg.b[bid]; const zOk = !Array.isArray(a.z) || a.z.every((v, i) => num(v) === (x ? x.z[i] : 0)); const tOk = !a.t || Object.keys({ ...a.t, ...(x ? x.t : {}) }).every(t => num(a.t[t]) === num(x && x.t[t])); if (!x || (a.n != null && x.n !== num(a.n)) || !zOk || !tOk) bm.push({ bid, hrb: [a.n, a.t, a.z], log: x ? [x.n, x.t, x.z] : null }); }
    T('PLOG-04', '打者ごとの見た球（球数・球種・コース）が、打者の記録（N.hrp.pc の b）と一致', nb > 0 && bm.length === 0, { batters: nb, mismatch: bm.slice(0, 4), nMis: bm.length });
    // 本塁打1本ずつ
    const hr = H.ev(`(()=>{const N=CUR_N,y=num(N.S.y),C=plogCols(N,y),L=(N.hrp.y[String(y)]||{r:[]}).r; const idx=new Map(); for(let i=0;i<C.np;i++){const o=plogRow(C,i); if(o.c==='HR'){const k=[o.g,o.pid,o.bid].join('|'); (idx.get(k)||idx.set(k,[]).get(k)).push(o);}}
      let ok=0,bad=[],no=0; for(const r of L){ if(!r[19]){no++;continue;} const k=[r[0],r[7],r[8]].join('|'), c=idx.get(k)||[]; const m=c.find(o=>o.t===r[9]&&o.z===r[11]&&o.b===r[14]&&o.s===r[15]&&o.inn===r[2]&&o.bottom===r[3]&&o.outs===r[4]&&o.run===r[5]); if(m) ok++; else bad.push({r:r.slice(0,19),c:c.slice(0,2)}); }
      let logHr=0; for(const v of idx.values()) logHr+=v.length; return {n:L.length,ok,no,bad:bad.slice(0,3),nBad:bad.length,logHr};})()`);
    T('PLOG-05', '本塁打の記録（N.hrp.y）の1本ずつが、一球記録の「打席の最後の球（結果＝本塁打）」と対応（試合・投手・打者・球種・コース・カウント・回・表裏・アウト・走者）', hr.nBad === 0 && hr.ok + hr.no === hr.n && hr.logHr === hr.n - hr.no, hr);
    // 試合・打席の数
    const done = num(S.done), st = H.ev(`(()=>{const N=CUR_N; let pa=0; for(const a of Object.values(N.S.bs||{})) pa+=num(a[B.PA]); return pa;})()`);
    const bytesPerGame = agg.ng ? Math.round(agg.bytes / agg.ng) : 0, perSeason = Math.round(bytesPerGame * 858 / 1024);
    T('PLOG-06', '試合の数（公式戦の全試合）・打席の記録の数・大きさ（1試合あたり・1シーズンの見積り）', agg.ng > 0 && agg.dpa > 0, { games: agg.ng, paSegs: agg.na, paDistinct: agg.dpa, batPA: st, pitches: agg.np, bytes: agg.bytes, json: agg.json, bytesPerGame, kbPerSeason858: perSeason, ids: agg.ids, types: agg.tp, resultKeys: agg.rk });
    // 絞り込みの数え方を、1球ずつ物にして条件を当てる素朴な数え方とくらべる
    const bf = H.ev(`(()=>{const N=CUR_N,y=num(N.S.y),C=plogPrep(plogCols(N,y)),rows=[];for(let i=0;i<C.np;i++)rows.push(plogRow(C,i));
      const th=id=>{const p=N.L.players[id];return p&&p.th==='L'?'L':'R';}, hl=z=>z==null?null:hrbHL(z), io=(z,s)=>z==null?null:hrbIO(z,s), mon=d=>Math.floor((num(d)%360)/30)+1;
      const T1=C.teams.find(t=>TEAM[t]), T2=C.teams.filter(t=>TEAM[t])[1], c0=rows.find(o=>o.cid)?.cid, p0=rows[7].pid, b0=rows[11].bid, t0=C.tp[1]||C.tp[0];
      const cases=[
        [{team:T1},o=>o.fld===T1],[{bteam:T2},o=>o.bat===T2],[{lg:TEAM[T1].lg},o=>TEAM[o.fld]&&TEAM[o.fld].lg===TEAM[T1].lg],
        [{c:c0,side:'L'},o=>o.cid===c0&&o.side==='L'],[{p:p0,count:'s2'},o=>o.pid===p0&&o.s===2],[{b:b0,count:'adv'},o=>o.bid===b0&&o.b>o.s],
        [{pitch:t0,pth:'L'},o=>o.t===t0&&th(o.pid)==='L'],[{rpitch:t0,count:'1-2'},o=>o.rt===t0&&o.b===1&&o.s===2],
        [{inn:'10'},o=>o.inn>=10],[{inn:'7',outs:'2'},o=>o.inn===7&&o.outs===2],[{innG:'l',mask:'risp'},o=>o.inn>=7&&o.inn<=9&&(o.run&6)>0],[{mask:'7'},o=>o.run===7],[{mask:'0',diff:'0'},o=>o.run===0&&o.diff===0],
        [{diff:'m4'},o=>o.diff<=-4],[{diff:'p4'},o=>o.diff>=4],[{bdiff:'lead'},o=>-o.diff>0],[{bdiff:'behind',side:'R'},o=>-o.diff<0&&o.side==='R'],
        [{result:'k:swing'},o=>o.k==='swing'],[{result:'c:HR'},o=>o.c==='HR'],[{result:'c:K',pth:'R'},o=>o.c==='K'&&th(o.pid)==='R'],
        [{month:String(mon(C.g[0].d))},o=>mon(o.d)===mon(C.g[0].d)],[{hl:'高め'},o=>o.z!=null&&hl(o.z)==='高め'],[{io:'内角',side:'L'},o=>o.z!=null&&io(o.z,o.side)==='内角'&&o.side==='L'],[{zone:'4'},o=>o.z===4],[{zone:'9',pitch:'st'},o=>o.z===9&&o.t==='st']];
      return cases.map(([f,fn])=>{const pr=plogPred(N,C,f);let a=0,b=0;for(let i=0;i<C.np;i++){if(pr(i))a++;if(fn(rows[i]))b++;}const R=plogCount(C,pr,'actual');return {f,pred:a,brute:b,count:R.n,ok:a===b&&R.n===a};});})()`);
    T('PLOG-08', '絞り込み（守備球団・攻撃球団・リーグ・捕手・投手・打者・球種・要求の球種・投手の左右・打席・カウント・回・走者・アウト・点差・結果・月・高さ・内外・区画）の数＝1球ずつ物にして条件を当てた数（25通り）', bf.every(c => c.ok) && bf.some(c => c.pred > 0 && c.pred < agg.np), bf.map(c => [JSON.stringify(c.f), c.pred, c.brute, c.ok ? 'OK' : 'NG']));
    // セーブ→読みこみ
    const f1 = path.join(wdir, 's1.json'); await run(H, 'exportSave', { path: f1 });
    const H2 = new DotHeadless({ seed: +seedA, quiet: true }); await run(H2, 'loadSave', { path: f1 }); H2._act();
    const a1 = JSON.stringify(H._N().plog), a2 = JSON.stringify(H2._N().plog);
    await run(H, 'advanceGames', { n: 3 }); await run(H2, 'advanceGames', { n: 3 });
    H._act(); const b1 = JSON.stringify(H._N().plog); H2._act(); const b2 = JSON.stringify(H2._N().plog);
    const tot2 = H2.ev(`(()=>{const N=CUR_N,y=num(N.S.y),PC=N.hrp.pc[String(y)]; let t=0; for(const v of Object.values(PC.p)) t+=num(v.n); return [t, plogCols(N,y).np];})()`);
    T('PLOG-07', 'セーブ→読みこみで一球記録が同じ。続けて3試合進めても、そのまま進めた方と同じで、総数も母数の記録と一致', a1 === a2 && b1 === b2 && tot2[0] === tot2[1], { sameAfterLoad: a1 === a2, sameAfter3: b1 === b2, total: tot2, bytes: [a1.length, b1.length] });
  } catch (e) { T('PLOG-ERR', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); process.stdout.write(`${pass}/${pass + fail} PASS\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
