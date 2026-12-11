// I11 セーブ：node t_save.js <HD新> <HD旧> <out.json>
const path = require('path'), fs = require('fs'), os = require('os'); const [HD, HDO, OUT] = process.argv.slice(2);
const mk = (hd, seed) => { const { DotHeadless } = require(path.resolve(hd, 'headless-api.js')); return new DotHeadless({ enginePath: path.resolve(hd, 'engine.js'), seed }); };
const TMP = path.join(__dirname, 'tmp_save'); fs.mkdirSync(TMP, { recursive: true });
const pick = `(function(){ const N=window.__game.state.npb, K=tmLeague(N).intl||{}; return JSON.stringify({ IH:N.IH||[], mg:K.mg||null, mgH:K.mgH||null, sel:K.sel||null, kx:K.kx||null, v2:K.v2||null }); })()`;
// 画面の部品を作る（描かずに、ページのブロックを作るだけ）
const pages = `(function(){ const N=window.__game.state.npb, sc={ modal:null, rich(){}, pick:async()=>-1, info:async()=>{} }, out={ ok:0, bad:[] };
  const chk=(nm, pg)=>{ try { const p=typeof pg==='function'?pg():pg; const tabs=p&&p.tabs?p.tabs:[{label:'',blocks:p&&p.blocks}]; for(const t of tabs){ if(!Array.isArray(t.blocks)) throw new Error('blocks がない '+t.label); for(const b of t.blocks) if(!b||!b.t) throw new Error('部品の形 '+t.label); } out.ok++; } catch(e){ out.bad.push(nm+': '+e.message); } };
  chk('hub', ()=>I3UI.hubPage(sc,N));
  for (const e of (N.IH||[])) { if (e.v2) { chk('event '+e.y+e.kind, ()=>I3UI.eventPage(sc,N,e)); (e.gd||[]).forEach((d,i)=>chk('game '+e.y+e.kind+' '+(i+1), ()=>I3UI.gamePage(e,i))); }
    else chk('old '+e.y+e.kind, ()=>({ blocks: intlBlocks(N,e) })); }
  for (const e of ((tmLeague(N).intl||{}).kx||[])) { chk('kyoka '+e.y+e.md, ()=>I3UI.eventPage(sc,N,e)); (e.gd||[]).forEach((d,i)=>chk('kgame '+(i+1), ()=>I3UI.gamePage(e,i))); }
  try { for (const tab of ['mgrTab','selTab','schedTab','kyokaTab','setTab']) chk(tab, ()=>({ blocks: I3UI[tab](sc,N) })); } catch(e){ out.bad.push('tabs: '+e.message); }
  return JSON.stringify(out); })()`;
const R = {}, P = {};
// A：新しい処理の記録（2009年WBC＝代表監督が自動で受けた形・2013年の代表監督と名簿・強化試合）
{ const h = mk(HD, 111); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 });
  h.ev(`(function(){ const N=window.__game.state.npb; N.mgr.hist=[{y:2007,t:'G',w:88,l:52,rank:1,lc:1,jp:1},{y:2008,t:'G',w:85,l:55,rank:1,lc:1,jp:0}]; return 1; })()`);
  h.advanceExactGames(1);
  h.ev(`(function(){ const I=window.__intl2; I.decide(2013,'wbc'); I.accept('2013:wbc',true); const a=I.aiSel('2013:wbc'); I.setSel('2013:wbc',{ord:a.ord.slice().reverse(), rot:a.sps.slice().reverse(), cl:a.rps[2]}); I.run('kyoka'); return 1; })()`);
  const before = h.ev(pick); const f = path.join(TMP, 'a.json'); h.exportSave(f);
  const h2 = mk(HD, 5); h2.loadSave(f); const after = h2.ev(pick); const pg = JSON.parse(h2.ev(pages)); const B = JSON.parse(before);
  R.A = { same: before === after, ih: B.IH.map(e => [e.y, e.kind, e.result, !!e.v2, e.mgr && e.mgr.st]), mg: Object.keys(B.mg || {}), sel: Object.keys(B.sel || {}), kx: (B.kx || []).length, bytes: fs.statSync(f).size, pages: pg, err: h.errors.slice(0, 3).concat(h2.errors.slice(0, 3)) };
  P.A = before === after && B.IH.some(e => e.v2 && e.y === 2009) && !!(B.mg && B.mg['2013:wbc'] && B.mg['2013:wbc'].st === 'accepted') && !!(B.sel && B.sel['2013:wbc']) && (B.kx || []).length > 0 && pg.bad.length === 0 && R.A.err.length === 0; }
// B：これまでの処理の記録（新しい版で「これまでの処理」）
{ const h = mk(HD, 112); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.ev(`(function(){ window.__intl2.setOn(false); return 1; })()`); h.advanceExactGames(1);
  const before = h.ev(pick); const f = path.join(TMP, 'b.json'); h.exportSave(f); const h2 = mk(HD, 6); h2.loadSave(f); const after = h2.ev(pick); const pg = JSON.parse(h2.ev(pages)); const B = JSON.parse(before);
  R.B = { same: before === after, ih: B.IH.map(e => [e.y, e.kind, e.result, !!e.v2]), pages: pg, err: h.errors.slice(0, 3).concat(h2.errors.slice(0, 3)) };
  P.B = before === after && B.IH.some(e => !e.v2 && e.y === 2009) && pg.bad.length === 0 && R.B.err.length === 0; }
// C：古い版（O57zj8）のセーブを新しい版で読む
{ const h = mk(HDO, 113); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1); const before = JSON.parse(h.ev(pick)); const f = path.join(TMP, 'c.json'); h.exportSave(f);
  const h2 = mk(HD, 7); h2.loadSave(f); const after = JSON.parse(h2.ev(pick)); const pg = JSON.parse(h2.ev(pages));
  h2.advanceExactGames(3); const after2 = JSON.parse(h2.ev(pick));
  R.C = { sameIH: JSON.stringify(before.IH) === JSON.stringify(after.IH), ih: after.IH.map(e => [e.y, e.kind, e.result, !!e.v2]), pages: pg, afterPlayIH: after2.IH.length, err: h.errors.slice(0, 3).concat(h2.errors.slice(0, 3)) };
  P.C = R.C.sameIH && after.IH.length > 0 && pg.bad.length === 0 && R.C.err.length === 0; }
P.I11 = !!(P.A && P.B && P.C); fs.writeFileSync(OUT, JSON.stringify({ pass: P, R }, null, 1)); console.log(JSON.stringify(P)); process.exit(0);
