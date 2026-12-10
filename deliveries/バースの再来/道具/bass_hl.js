// node bass_hl.js <HD> <inject 0|1> <year> <seed> <user|cpu> [phys] ; env BOFF=1 で設定「なし」（対照）
const path = require('path'), fs = require('fs'); const [HD, inj, year, seed, mode, phys] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const MOD = path.join(__dirname, 'tm_O53_99_zzzbass.js');
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
if (inj === '1') h.ev(fs.readFileSync(MOD, 'utf8'));
h.newSeason({ team: mode === 'user' ? 'T' : 'G', year: +year, leagueYear: +year }); if (phys) h.setPhysicsMode({ mode: phys });
const Q = s => h.ev(`(function(){ const N = window.__game.state.npb; ${s} })()`);
if (process.env.BOFF) Q(`window.__bass.set(N,false); return 1;`);
h.advanceExactGames(10);
const R = { year, seed, mode, phys: phys || 'legacy', off: !!process.env.BOFF };
R.base = Q(`const c=npbCfg(N).bass||{}; return {base:(c.base||[]).map(id=>N.L.players[id]&&N.L.players[id].n), eligible:window.__bass.eligible(), on:window.__bass.on(N)};`);
if (mode === 'user') {
  // B3：候補のスカウトの推定
  R.scout = Q(`N.mgr.money=1e12; const C=kmFrCands(N); return C.map(c=>{const s=c.tmScout||{},tr=c.tmTrue||{};const ks=Object.keys(s.est||{});const d=ks.map(k=>[k,Math.round(s.est[k]-tr[k]),tr[k],s.est[k]]);
    const raw=s.raw?Object.keys(s.raw.est).map(k=>Math.round(s.raw.est[k]-tr[k])):null; return {id:c.id,n:c.n,pos:c.pos,d,adapt:[s.adapt,tr.adp],bass:!!s.bass,lo:s.lo,hi:s.hi,ovr:s.ovr,cost:c.cost,ask:c.fm&&c.fm.ask,shown:ks.map(k=>c[k]===s.est[k]).every(Boolean)};});`);
  // 調査を1段進める（試験：結果をすぐ当てる）
  R.scout2 = Q(`const C=kmFrCands(N); const c=C[0]; if(!c||!c.fm) return 'no fm'; offFmApplyScout(N,c,1); const s=c.tmScout,tr=c.tmTrue; return {id:c.id,stage:c.fm.stage,d:Object.keys(s.est).map(k=>[k,Math.round(s.est[k]-tr[k])]),adapt:[s.adapt,tr.adp],raw:s.raw?Object.keys(s.raw.est).map(k=>Math.round(s.raw.est[k]-tr[k])):null};`);
  // B2・B4：打者の候補2人を強打者にして（試験の準備）契約し、一軍へ
  // 支配下が満員なら、二軍の力の低い日本人を2人、前からある自由契約で空ける（試験の準備）
  R.full = Q(`const T=N.L.teams.T; return [...T.bat,...T.pit,...T.fb,...T.fp].length>=69;`); if (R.full) h.advanceExactGames(1); // シーズンのデータは最初の試合で作られる
  R.freed = Q(`const T=N.L.teams.T; const all=[...T.bat,...T.pit,...T.fb,...T.fp]; if(all.length<69) return []; const ids=T.fb.filter(id=>N.L.players[id]&&!N.L.players[id].fr&&id!=='ME').sort((a,b)=>ovrOf(N.L.players[a])-ovrOf(N.L.players[b])).slice(0,2); return ids;`);
  R.freeRes = Q(`return ${JSON.stringify(R.freed)}.map(id=>{ try { return JSON.stringify(window.__mrel.run(N,id,'free')).slice(0,160); } catch(e){ return 'ERR '+e.message; } });`);
  R.sign = Q(`const out=[]; const tried=new Set(); for(let n=0;n<6&&out.filter(o=>o.team==='T').length<2;n++){ const C=kmFrCands(N); const k=C.findIndex(c=>c.pos!=='P'&&!c.team&&!tried.has(c.id)); if(k>=0) tried.add(C[k].id); if(k<0) break; const c=C[k];
      Object.assign(c.tmTrue,{con:92,pow:95,eye:80,spd:60}); if(c.fm){c.fm.st='FA';c.fm.asked=true;c.fm.ask=c.fm.ask||1e8;} c.cost=c.cost||1e8; N.mgr.money=1e12;
      const m=kmFrSign(N,k); const p=N.L.players[c.id]; let sw=null; if(!m&&p){ const T=N.L.teams.T; const dn=T.bat.filter(id=>!N.L.players[id].fr).sort((a,b)=>ovrOf(N.L.players[a])-ovrOf(N.L.players[b]))[0]; sw=kmSwap(N,dn,p.id); if(sw&&/外国人/.test(sw)){ const fo=T.bat.filter(id=>N.L.players[id].fr&&!N.L.players[id].bassR).sort((a,b)=>ovrOf(N.L.players[a])-ovrOf(N.L.players[b]))[0]; if(fo) sw='入れ替え:'+(kmSwap(N,fo,p.id)||'ok'); } }
      out.push({id:c.id,n:c.n,msg:m,team:p&&p.team,mark:p&&p.bassR,adp:p&&p.adp,tr:p&&(p.tr||[]).includes('o5_bassR'),ad:offFm(N).ad[c.id]?offFm(N).ad[c.id].v:null,swap:sw||'ok',con:p&&p.con,pow:p&&p.pow}); } return out;`);
} else {
  // CPU の阪神に強打者の外国人を入れる（試験の準備：獲得と同じく名簿に入る）
  R.sign = Q(`const out=[]; for(let n=0;n<2;n++){ const p=genBatter(N.L,n?'OF':'1B',90,{foreign:true,age:29}); Object.assign(p,{con:92,pow:95,eye:80}); p.team='T'; N.L.players[p.id]=p; const T=N.L.teams.T;
      const dn=T.bat.filter(id=>!N.L.players[id].fr).sort((a,b)=>ovrOf(N.L.players[a])-ovrOf(N.L.players[b]))[0]; T.bat=T.bat.filter(x=>x!==dn); T.fb.push(dn); T.bat.push(p.id); out.push({id:p.id,n:p.n}); } return out;`);
}
process.stderr.write(JSON.stringify({full:R.full,freed:R.freed,freeRes:R.freeRes,sign:R.sign})+"\n");
h.advanceExactGames(1);
R.after1 = Q(`return ${JSON.stringify(R.sign.filter(x=>x.team==='T'||(x.team===undefined&&!('msg' in x))).map(x => x.id))}.map(id=>{const p=N.L.players[id];return {id,mark:p.bassR||null,adp:p.adp,tr:(p.tr||[]).includes('o5_bassR'),ad:offFm(N).ad[id]?offFm(N).ad[id].v:null,inBat:N.L.teams.T.bat.includes(id)};});`);
h.advanceExactGames(30);
R.after30 = Q(`return ${JSON.stringify(R.sign.filter(x=>x.team==='T'||(x.team===undefined&&!('msg' in x))).map(x => x.id))}.map(id=>{const p=N.L.players[id];return {id,adp:p.adp,ad:offFm(N).ad[id]?offFm(N).ad[id].v:null};});`);
// B6：セーブ・読み込み
const sf = path.join(__dirname, `sv_${year}_${seed}_${mode}.json`); h.exportSave(sf); const h2 = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed }); if (inj === '1') h2.ev(fs.readFileSync(MOD, 'utf8')); h2.loadSave(sf);
R.reload = h2.ev(`(function(){ const N=window.__game.state.npb; return ${JSON.stringify(R.sign.filter(x=>x.team==='T'||(x.team===undefined&&!('msg' in x))).map(x => x.id))}.map(id=>{const p=N.L.players[id];return {mark:!!p.bassR,adp:p.adp,tr:(p.tr||[]).includes('o5_bassR')};}); })()`); fs.unlinkSync(sf);
h.finishSeason();
R.final = Q(`const S=N.S; const out=[]; for(const p of Object.values(N.L.players)){ if(!p||!p.bassR) continue; const a=S.bs[p.id]||[]; const ab=num(a[B.AB]),hh=num(a[B.H]),hr=num(a[B.HR]); out.push({id:p.id,n:p.n,team:p.team,pos:p.pos,ab,h:hh,hr,avg:ab?+(hh/ab).toFixed(3):null,adp:p.adp}); } return {done:S.done,N:S.N,list:out,cnt:window.__bass.cnt};`);
R.errors = (h.errors || []).slice(0, 5);
console.log(JSON.stringify(R)); process.exit(0);
