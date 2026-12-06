// 探索：オフシーズンを1日ずつ進めて、md・行事・各制度の状態の移り変わりを出す
const path = require('path'); const [hdir, file, nd = '60'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file);
const probe = () => H.ev(`(()=>{ const N = CUR_N, S = N.S, y = num(S.y), my = tmMyTeam(N); const o = offConStore(N);
  const dr = (o.dr||{})[String(y)] || (o.dr||{})[String(y-1)] || {}; const fa = (offFaStore(N).fa||{})[String(y)] || {};
  const P = offPostStore(N); const pc = Object.values(P.cases||{}).filter(c=>c.team===my||c.tid===my).map(c=>c.st);
  let ad = null; try { ad = offAdY(N, y).st; } catch(e) { ad = 'err'; }
  let comp = []; try { comp = Object.values(offCompCases(N)).map(c=>c.st+':'+c.from+'>'+c.to); } catch(e) {}
  let ren = []; try { ren = offRenList(N).filter(r=>r.team===my).map(r=>r.cst); } catch(e) { ren = ['err']; }
  const rc = {}; for (const s of ren) rc[s] = (rc[s]||0)+1;
  return { y, md: num(S.curMd,-1), ev: offEventAt(N), done: num(S.done), N: num(S.N), dr: dr.st, drNeg: Object.values(dr.neg||{}).map(g=>g.st).join(','), fa: fa.st, faMine: Object.values(fa.elig||{}).filter(e=>e.team===my).length, post: pc.join(','), ad, comp: comp.join(' '), ren: rc };
})()`);
let prev = ''; const t0 = Date.now();
console.log(H._date(), JSON.stringify(probe()));
for (let i = 0; i < +nd; i++) { const t = process.hrtime.bigint(); H._day(); const ms = Number((process.hrtime.bigint() - t) / 1000000n); const p = probe(); const s = JSON.stringify(p); if (s !== prev) console.log(i, H._date(), ms + 'ms', s); prev = s; if (p.md >= 28 && p.md < 80 && p.done > 0) break; }
