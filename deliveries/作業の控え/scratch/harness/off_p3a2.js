// OFFSEASON 2.0 P3a-2：紅白戦・開幕競争・開幕監査・オープン戦の分離。node off_p3a2.js <html> <md100.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s100, , dir] = process.argv.slice(2); const j100 = fs.readFileSync(s100, 'utf8'); const t0 = Date.now();
  const B = await load(file, j100, 61); if (dir) await B.p.setViewportSize({ width: 390, height: 844 });
  const y0 = await B.ev(`CUR_N.S.y`);
  // 公式戦の記録の見張り：公式戦（R）の試合の打席の合計
  await B.ev(`(()=>{ window.__OFFPA = 0; window.__OFFG = 0; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res) { try { if (cur && cur.kind === 'R') { window.__OFFG++; for (const b of Object.values(res.bl || {})) window.__OFFPA += num(b[0]); } } catch (e) { } return f.apply(this, arguments); }; return 1; })()`);
  const snap = `(()=>{ const N=CUR_N,S=N.S,my=N.mgr.team; let pa=0,out=0; for(const a of Object.values(S.bs||{})) pa+=num(a[B.PA]); for(const a of Object.values(S.ps||{})) out+=num(a[Pp.OUT]); const H=hrpStore(N), yy=String(S.y), hp=H.pc&&H.pc[yy]?Object.values(H.pc[yy].p).reduce((s,x)=>s+x.n,0):0, hr=H.y&&H.y[yy]&&H.y[yy].r?H.y[yy].r.length:0;
    const ids=ocpAll(N,my); const cb=JSON.stringify(ids.map(id=>N.L.players[id].cb||null)); const svc=ids.reduce((s,id)=>s+offSvcDays(N,id,S.y),0); const st=JSON.stringify(S.st); const load=S.tm&&S.tm.load?Object.keys(S.tm.load).length:0; const lg=(S.log||[]).length;
    return { y:S.y, md: ocpMd(N), done:S.done, pa, out, hp, hr, cbH: cb.length, cb: cb.slice(0,60)+'…'+cb.length, svc, st: st.slice(0,80), load, log: lg, op: S.p2&&S.p2.op?Object.keys(S.p2.op).length:0, offPA: window.__OFFPA, offG: window.__OFFG }; })()`;
  // 春季キャンプの直前まで進める
  let s = null; for (let i = 0; i < 120; i++) { s = await B.ev(`[CUR_N.S.y, ocpMd(CUR_N)]`); if (s[0] > y0 && s[1] >= 19) break; await days(B.p, 1); }
  const before = await B.ev(snap); const cbBefore = await B.ev(`JSON.stringify(ocpAll(CUR_N,CUR_N.mgr.team).map(id=>CUR_N.L.players[id].cb||null))`);
  // 紅白戦の2試合・オープン戦・開幕監査の日・開幕の前日まで（FAの登録日数は開幕の日＝md28から数える規則なので、オープン戦の後・開幕の前の md27 でも見る）
  const trace = []; let md27 = null; for (let i = 0; i < 20; i++) { const st = await B.ev(`(()=>{ const N=CUR_N,K=oopStore(N),Y=oopKsY(N,N.S.y); return { md: ocpMd(N), ks: Object.keys(Y.g).length, aud: K.aud[String(N.S.y)]?Object.keys(K.aud[String(N.S.y)]).length:0, done:N.S.done }; })()`); trace.push(st); if (st.md === 27) md27 = await B.ev(snap); if (st.md >= 29) break; await days(B.p, 1); }
  const mid = await B.ev(snap); const cbMid = await B.ev(`JSON.stringify(ocpAll(CUR_N,CUR_N.mgr.team).map(id=>CUR_N.L.players[id].cb||null))`);
  const ks = await B.ev(`(()=>{ const N=CUR_N,Y=oopKsY(N,N.S.y),my=N.mgr.team,teams=Object.keys(N.L.teams); const g=teams.map(t=>[t,Y.g[t+':1'],Y.g[t+':2']]); const ok=g.every(x=>x[1]&&x[2]&&!x[1].skip&&!x[2].skip); const myB=ocpAll(N,my).filter(id=>Y.bs[id]).length, myP=ocpAll(N,my).filter(id=>Y.ps[id]).length; const pa=Object.values(Y.bs).reduce((s,r)=>s+r[0],0);
    return { ok, games: g.filter(x=>x[1]&&!x[1].skip).length+g.filter(x=>x[2]&&!x[2].skip).length, sample: g.slice(0,3).map(x=>[x[0],x[1]&&[x[1].rs,x[1].ws],x[2]&&[x[2].rs,x[2].ws]]), myB, myP, ksPA: pa }; })()`);
  rec('KS-RUN', ks.ok && ks.games === 24 && ks.myB >= 15 && ks.myP >= 6 ? 'PASS' : 'FAIL', { trace, ks });
  // T51：紅白戦・オープン戦の成績が公式戦・通算・FAの登録日数・被本塁打・疲労に入らない（開幕の前日の時点）
  const leak0 = mid.pa === 0 && mid.out === 0 && mid.hp === 0 && mid.hr === 0 && cbMid === cbBefore && md27 && md27.svc === 0 && md27.op > 0 && md27.pa === 0 && mid.load === before.load && mid.offG === 0;
  // 最初の公式戦の日を進めて、公式戦の打席の合計＝公式戦の試合の記録の合計
  for (let i = 0; i < 6; i++) { const d = await B.ev(`CUR_N.S.done`); if (d >= 2) break; await days(B.p, 1); }
  const after = await B.ev(snap);
  rec('T51', leak0 && after.done >= 1 && after.pa === after.offPA && after.offG > 0 && mid.op > 0 ? 'PASS' : 'FAIL', { before, md27, beforeOpening: mid, afterOpening: after, note: 'md27＝オープン戦の後・開幕の前（FAの登録日数は開幕の日 md28 から数える：P1bの規則）。beforeOpening：紅白戦2試合×12球団と元のゲームのオープン戦（op＝オープン戦の記録の球団数）の後。pa/out＝公式戦の成績、hp/hr＝被本塁打の記録、svc＝FAの登録日数、cb＝通算、load＝疲労の台帳。afterOpening：公式戦の打席の合計（pa）と公式戦の試合の記録の打席の合計（offPA）が一致' });
  // 開幕監査：12球団の記録（CPUは確定、監督の球団は画面で確定するまで未確定）
  const aud = await B.ev(`(()=>{ const N=CUR_N,K=oopStore(N),A=K.aud[String(N.S.y)]||{},my=N.mgr.team; const cpu=Object.keys(N.L.teams).filter(t=>t!==my); return { n:Object.keys(A).length, cpuConfirmed: cpu.every(t=>A[t]&&A[t].confirmed&&A[t].by==='CPU'), mine: A[my], cpuErr: cpu.map(t=>A[t]?A[t].err:null) }; })()`);
  rec('AUD-REC', aud.n === 12 && aud.cpuConfirmed && aud.mine && aud.mine.confirmed === false ? 'PASS' : 'FAIL', aud);
  // 開幕監査の中身：わざと問題を作る（育成選手を一軍・ローテーションの重複・外国人の超過・捕手を1人に）→ 一覧に出る → 自動で直す → 確定
  const B2 = await load(file, j100, 62); for (let i = 0; i < 140; i++) { const st = await B2.ev(`[CUR_N.S.y, ocpMd(CUR_N), CUR_N.S.done]`); if (st[0] > y0 && st[1] >= 26) break; await days(B2.p, 1); }
  const au2 = await B2.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'), my = N.mgr.team, T = N.L.teams[my], P = id => N.L.players[id];
    const md = ev('ocpMd')(N), done = N.S.done; const fbP = (T.fb || []).find(id => P(id) && P(id).pos !== 'P'); const ik = fbP; P(ik).ikusei = 1; T.fb = T.fb.filter(x => x !== ik); T.bat.push(ik);
    const sp = T.pit.find(id => P(id).role === 'SP'); N.mgr.rot = [sp, sp, ...(N.mgr.rot || []).filter(x => x !== sp)].slice(0, 6);
    const frs = [...(T.fb || []), ...(T.fp || [])].filter(id => P(id) && P(id).fr); for (const id of frs) { const k = P(id).pos === 'P' ? 'fp' : 'fb', k1 = P(id).pos === 'P' ? 'pit' : 'bat'; T[k] = T[k].filter(x => x !== id); T[k1].push(id); }
    const cs = T.bat.filter(id => P(id).pos === 'C'); for (const id of cs.slice(1)) { T.bat = T.bat.filter(x => x !== id); T.fb.push(id); }
    const a1 = ev('oopAudit')(N, my); const log = []; const picks = [1, 0]; let i = 0;
    const sc = { async pick(t, o, opt) { log.push([t, o.map(x => x.label).slice(0, 4), (opt && opt.note || '').split('\n').slice(0, 14)]); return picks[i++]; }, async info(t, l) { log.push(['info', Array.isArray(l) ? l : [l]]); }, say() { } };
    // 確定していない間は、進めようとしても開幕の前で止まる（「あとで」）
    const d0 = window.__game.state.day; const scStop = { async pick() { return 3; }, async info() { }, say() { } }; let stopErr = null; try { await ev('soloNext')(scStop, window.__game, N, 1); } catch (e) { stopErr = String(e).slice(0, 120); } const d1 = window.__game.state.day;
    const r = await ev('oopOpenFlow')(sc, window.__game, N); const a2 = ev('oopAudit')(N, my); const K = ev('oopStore')(N), A = K.aud[String(N.S.y)][my];
    return { md, done, before: { err: a1.err, warn: a1.warn, items: a1.items.filter(x => x.lv !== 'info').map(x => x.lv + '：' + x.t) }, stoppedDay: [d0, d1], stopErr, flow: r, log: log.map(x => JSON.stringify(x).slice(0, 700)), after: { err: a2.err, warn: a2.warn, items: a2.items.filter(x => x.lv !== 'info').map(x => x.lv + '：' + x.t) }, rec: A }; });
  const itemsTxt = au2.before.items.join('|');
  rec('AUD-OPEN', /育成/.test(itemsTxt) && /ローテ/.test(itemsTxt) && /捕手/.test(itemsTxt) && au2.stoppedDay[0] === au2.stoppedDay[1] && au2.flow === 'go' && au2.rec && au2.rec.confirmed && au2.rec.by === '監督' && !au2.after.items.some(x => /育成|ローテーション/.test(x)) ? 'PASS' : 'FAIL', au2);
  // T091：控えの選手が紅白戦で5打数5安打でも、自動でレギュラーにならない（評価の上積みは最大+4。打順・試合の先発は変わらない）
  const t91 = await B2.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,T=N.L.teams[my],Y=oopKsY(N,N.S.y); const c0=oopComp(N,my,'試験の前'); let pos=null,cand=null,top=null;
    for (const ps of ['SS','2B','3B','1B','C','OF']) { const E=c0.pos[ps]; const L=E.list.filter(c=>!c.hurt); const n=OOP_NEED[ps]; if (L.length>n) { const last=L[n-1], x=L.slice(n).find(c=>last.tot-c.tot>=(3-c.camp)+0.5); /* 紅白戦の上積みの最大（+3）を足しても候補との差が残る控え */ if (x) { pos=ps; cand=x; top=E.top.slice(); break; } } }
    if (!cand) return { none: true };
    const ordB=JSON.stringify(N.mgr.ord||null); const S0={bs:{},ps:{},rel:{},y:N.S.y}; const ctx={L:N.L,S:S0,N,me:null,P:id=>N.L.players[id],sink:{bat:id=>padA(S0.bs[id]||(S0.bs[id]=newB()),BL),pit:id=>padA(S0.ps[id]||(S0.ps[id]=newP()),PL_),rel:S0.rel,round:0}}; const dh=TEAM[my].lg==='P';
    const inLU=()=>{ let n=0; for(let k=0;k<8;k++){ const L=prepTeam(ctx,my,dh).lineup; if(L.includes(cand.id)) n++; } return n; }; const lu0=inLU(); Y.bs[cand.id]=[5,5,5,1,0,1,0,0,0]; const c1=oopComp(N,my,'5打数5安打の後'); const nc=c1.pos[pos].list.find(c=>c.id===cand.id); const lu1=inLU();
    return { pos, id: cand.id, name: tmName(N,cand.id), before: { tot: cand.tot, camp: cand.camp }, after: nc && { tot: nc.tot, camp: nc.camp, txt: nc.campTxt }, topBefore: top, topAfter: c1.pos[pos].top, inTop: c1.pos[pos].top.includes(cand.id), ordSame: JSON.stringify(N.mgr.ord||null)===ordB, lineupSame: lu0===lu1, inLineup8: [lu0, lu1], regFlag: !!N.L.players[cand.id].reg }; })()`);
  rec('T091', !t91.none && t91.after && t91.after.camp <= 3 && !t91.inTop && t91.ordSame && t91.lineupSame ? 'PASS' : 'FAIL', t91);
  // 規則の同一性：12球団とも同じ関数（紅白戦・開幕競争・監査）
  const same = await B.ev(`(()=>{ const N=CUR_N,K=oopStore(N),y=String(N.S.y); const C=K.comp[y]||{}; return { comp: Object.keys(C).length, ks: Object.keys(oopKsY(N,N.S.y).g).length, aud: Object.keys(K.aud[y]||{}).length }; })()`);
  rec('OOP-SAME', same.comp === 12 && same.ks === 24 && same.aud === 12 ? 'PASS' : 'FAIL', same);
  // 画面
  const ui = await B.ev(`(()=>{ const N=CUR_N; const P=offPage(N), t=P.tabs.find(x=>x.label==='開幕競争'); return { tab: !!t, blocks: t&&t.blocks.length, secs: t&&t.blocks.filter(b=>b.t==='sec').map(b=>b.title).slice(0,12), audit: offAudit(N).err.filter(e=>/公式戦の前|開幕監査/.test(e)) }; })()`);
  rec('OOP-UI', ui.tab && ui.blocks >= 10 && !ui.audit.length ? 'PASS' : 'FAIL', ui);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); const P = ev('offPage')(N); const i = P.tabs.findIndex(t => t.label === '開幕競争'); sc.rich('編成センター', () => ev('offPage')(N), { sub: 'オフシーズン・規則・台帳' }); const m = sc.modal; if (m) { const E = m.stack[m.stack.length - 1]; E.st.tab = i; } }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/opening_tab.png` });
    await B2.p.setViewportSize({ width: 390, height: 844 }); await B2.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); ev('oopAuditRec')(N, N.mgr.team, '試験', false); const K = ev('oopStore')(N); K.aud[String(N.S.y)][N.mgr.team].confirmed = false; ev('oopOpenFlow')(sc, G, N); }); await B2.p.waitForTimeout(700); await B2.p.screenshot({ path: `${dir}/opening_audit.png` }); }
  rec('PAGE-ERR', B.errs.length === 0 && B2.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.concat(B2.errs).slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
