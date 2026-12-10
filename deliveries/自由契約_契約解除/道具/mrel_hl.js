// node mrel_hl.js <HD> <inject 0|1> <team> <year> <seed>
const path = require('path'), fs = require('fs'); const [HD, inj, team, year, seed] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
if (inj === '1') h.ev(fs.readFileSync(path.join(__dirname, 'tm_O53_99_zzzmrel.js'), 'utf8'));
h.newSeason({ team, year: +year, leagueYear: +year }); h.advanceExactGames(30);
const R = {}; const ok = (k, v, d) => { R[k] = { pass: !!v, d }; };
const Q = s => h.ev(`(function(){ const N = window.__game.state.npb; ${s} })()`);
// 候補：一軍の野手で力の低い日本人・外国人・日本人投手
const C = Q(`const my=tmMyTeam(N),T=N.L.teams[my],P=id=>N.L.players[id]; if(${process.env.ROT?1:0}){ const sp=T.pit.filter(id=>!P(id).fr).sort((a,b)=>ovrOf(P(b))-ovrOf(P(a))); N.mgr.rot=sp.slice(0,5); N.mgr.cl=sp[5]; N.mgr.su=sp.slice(6,8); }const all=[...T.bat,...T.pit,...T.fb,...T.fp].filter(id=>id!=='ME'&&P(id));
 const jb=T.bat.filter(id=>!P(id).fr).sort((a,b)=>ovrOf(P(a))-ovrOf(P(b)))[0]; const fr=all.filter(id=>P(id).fr).sort((a,b)=>ovrOf(P(a))-ovrOf(P(b)))[0];
 const jp=((N.mgr.rot||[]).filter(id=>T.pit.includes(id)&&!P(id).fr)[0])||T.pit.filter(id=>!P(id).fr&&id!==jb).sort((a,b)=>ovrOf(P(a))-ovrOf(P(b)))[0]; const jpRot=(N.mgr.rot||[]).includes(jp); const wv=${process.env.WVSTRONG?1:0}?T.pit.filter(id=>!P(id).fr&&!(N.mgr.rot||[]).includes(id)&&id!==N.mgr.cl).sort((a,b)=>ovrOf(P(b))-ovrOf(P(a)))[0]:T.fb.filter(id=>!P(id).fr).sort((a,b)=>ovrOf(P(b))-ovrOf(P(a)))[0];
 const ot=Object.keys(N.L.teams).find(t=>t!==my&&N.L.teams[t].bat.length); const oth=N.L.teams[ot].bat[0];
 // 外国人に来季の契約の年度を持たせる（契約の取り消しを確かめるため。試験だけの準備）
 if(fr){ const c=offCon(N,fr); c.yrs[N.S.y+1]={sal:c.yrs[N.S.y]?c.yrs[N.S.y].sal:1e8,g:1,how:'試験の準備'}; }
 // 打順・先発に入っている選手を放すときの後始末を見るため、jb を打順に入れる
 return {rot:(N.mgr.rot||[]).slice(),jpRot,rotLen:(N.mgr.rot||[]).length,my,jb,fr,jp,wv,oth,done:N.S.done,y:N.S.y,inOrd:!!(N.mgr.ord&&((N.mgr.ord.dh||[]).concat(N.mgr.ord.nodh||[])).some(o=>o.id===jb))};`);
R.cands = C;
const act = a => { try { return h.rosterAction(a); } catch (e) { return { ok: false, err: String(e.message || e) }; } };
const chk = (id) => Q(`const p=N.L.players['${id}'],my=tmMyTeam(N),T=N.L.teams[my],K=N.mgr,P2=offP2(N),r=P2.rel['${id}'];const ord=[].concat((K.ord&&K.ord.dh)||[],(K.ord&&K.ord.nodh)||[]).map(o=>o.id);
 const c=offConStore(N).con['${id}'];const tx=Object.values(offTxStore(N).tx).filter(x=>(x.moves||[]).some(m=>m[0]==='${id}')).map(x=>x.type);
 return {team:p.team,inLists:['bat','pit','fb','fp'].some(k=>(T[k]||[]).includes('${id}')),bat:T.bat.length,pit:T.pit.length,rel:r?{st:r.st,by:r.by,intent:r.intent,why:r.why}:null,relFrom:p.relFrom,relY:p.relY,hx:(p.hx||[]).slice(-1)[0],tx,
  inRole:ord.includes('${id}')||(K.rot||[]).includes('${id}')||K.cl==='${id}'||(K.su||[]).includes('${id}'),yrs:c?Object.keys(c.yrs):null,leave:c&&c.leave||null};`);
// M1
const a1 = act({ type: 'release.free', player: C.jb }); const c1 = chk(C.jb);
ok('M1', a1.ok && c1.team === null && !c1.inLists && c1.rel && c1.rel.st === '自由契約' && c1.tx.includes('自由契約') && c1.relFrom === C.my && c1.relY === C.y && c1.bat === 13 && c1.pit === 13 && !c1.inRole && /自由契約/.test(c1.hx && c1.hx[1]), { a1: a1.result || a1, c1, inOrdBefore: C.inOrd });
// M2
if (C.fr) { const a2 = act({ type: 'release.terminate', player: C.fr }); const c2 = chk(C.fr); ok('M2', a2.ok && c2.team === null && !c2.inLists && c2.rel && c2.rel.st === '退団（外国人）' && c2.rel.intent === '帰国' && c2.yrs && !c2.yrs.includes(String(C.y + 1)) && c2.yrs.includes(String(C.y)) && c2.bat === 13 && c2.pit === 13, { a2: a2.result || a2, c2 }); } else ok('M2', false, '外国人がいない');
// M3
const a3 = act({ type: 'release.terminate', player: C.jp }); const c3 = chk(C.jp);
ok('M3', a3.ok && c3.team === null && c3.rel && c3.rel.st === '自由契約' && /契約解除/.test(c3.rel.why.join()) && c3.tx.includes('契約解除') && c3.pit === 13 && !c3.inRole, { a3: a3.result || a3, c3 });
// M5（受付中は M4 の公示のあと）
const a5a = act({ type: 'release.free', player: C.oth }), a5b = act({ type: 'release.free', player: C.jb });
const a4 = act({ type: 'waiver.post', player: C.wv }); const a5c = act({ type: 'release.terminate', player: C.wv });
ok('M5', !a5a.ok && !a5b.ok && !a5c.ok, { a5a: a5a.err, a5b: a5b.err, a5c: a5c.err });
h.advanceExactGames(9); const c4 = Q(`const P2=offP2(N),w=Object.values(P2.wv).find(w=>w.pid==='${C.wv}');const p=N.L.players['${C.wv}'];return {st:w&&w.st,to:w&&w.to||null,team:p.team,rel:P2.rel['${C.wv}']?P2.rel['${C.wv}'].st:null,claims:w?Object.keys(w.claims):null};`);
ok('M4', a4.ok && c4.st && c4.st !== '受付中' && (c4.st === '獲得' ? c4.team === c4.to : (c4.team === null && c4.rel === '自由契約')), { a4: a4.ok, c4 });
// M9：セーブして読み込む
const sf = path.join(__dirname, 'm9save.json'); h.exportSave(sf); const h2 = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed }); if (inj === '1') h2.ev(fs.readFileSync(path.join(__dirname, 'tm_O53_99_zzzmrel.js'), 'utf8'));
let m9; try { h2.loadSave(sf); m9 = h2.ev(`(function(){ const N = window.__game.state.npb; const p=N.L.players['${C.jb}']; return {team:p.team, rel: offP2(N).rel['${C.jb}'] ? offP2(N).rel['${C.jb}'].st : null}; })()`); } catch (e) { m9 = { err: String(e.message || e) }; }
ok('M9', m9 && m9.team === null && m9.rel === '自由契約', { m9, how: 'exportSave→loadSave' });
// M6
h.finishSeason(); const c6 = Q(`const e=offAuditQuick(N,Object.keys(N.L.teams));return {done:N.S.done,N:N.S.N,audit:e.slice(0,5),nAudit:e.length,free:[${JSON.stringify(C.jb)},${JSON.stringify(C.jp)}].map(id=>N.L.players[id].team)};`);
ok('M6', c6.nAudit === 0 && (h.errors || []).length === 0 && c6.done >= c6.N, { c6, errors: (h.errors || []).slice(0, 5) });
console.log(JSON.stringify(R, null, 1)); process.exit(0);
