// チーム特性「元祖貧打」の試験（強制なしの1シーズン）。node off_hinpa.js <html> <on|off> <year> <out.json>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, onoff, yr, out, seed] = process.argv.slice(2); const B = await boot(file, { seed: +(seed || 31) });
  const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = +yr;
  await newMgrGame(B.p, { team: 'D', league: L });
  await B.ev(`(()=>{ window.__HLOG = []; window.__G0 = {}; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) { try { if (cur.kind === 'R' && (cur.h === 'T' || cur.a === 'T')) { let ab=0,h=0,rab=0,rh=0,hr=0; for (const [id,b] of Object.entries(res.bl||{})) { const p=N.L.players[id]; if(!p||p.team!=='T') continue; ab+=b[1]; h+=b[2]; hr+=b[4]; const x=res.bx&&res.bx[id]; if(x){ rab+=x[7]; rh+=x[8]; } } window.__HLOG.push({ gAfter: tmTeamGames(S,'T'), ck: HINPA_C.key, cg: HINPA_C.g, gid: cur.gid, done: S.done, g: tmTeamGames(S,'T'), n: S.N, m: kmMonth(CUR_G), r: cur.h==='T'?res.hs:res.as, ab, h, rab, rh, hr }); } } catch (e) {} return f.apply(this, arguments); }; return 1; })()`);
  // 設定の画面（台本）：球場・リーグ設定 → 元祖貧打 → あり／なし
  const ui = await B.p.evaluate(async (onoff) => { const ev = window.__tmEval, N = ev('CUR_N'); const log = []; const picks = [10, onoff === 'on' ? 0 : 1, -1]; let i = 0;
    const sc = { async pick(t, opts, o) { log.push([t, opts.length, opts[10] ? opts[10].label + '：' + opts[10].right : '']); return picks[i++]; }, say(s) { log.push(['say', s]); }, async info() { } };
    await ev('npbStadiumMenu')(sc, window.__game, N); return { log, label: ev('hinpaLabel')(N), cfg: ev('npbCfg')(N).hinpa }; }, onoff);
  await days(B.p, 1);
  for (let i = 0; i < 140; i++) { const d = await B.ev(`[CUR_N.S.done, CUR_N.S.N]`); if (d[0] >= d[1]) break; await days(B.p, 1); }
  const G = await B.ev(`window.__HLOG`), sum = (L2, k) => L2.reduce((s, x) => s + x[k], 0);
  const first = G.filter(x => x.g === 1), last = G.filter(x => x.g === x.n), f10 = G.filter(x => x.g <= 10), aug = G.filter(x => x.m === 8), rest = G.filter(x => x.g > 10 && x.m !== 8 && x.g < x.n);
  const st = L2 => L2.length ? { games: L2.length, rpg: +(sum(L2, 'r') / L2.length).toFixed(2), avg: +(sum(L2, 'h') / Math.max(1, sum(L2, 'ab'))).toFixed(3), risp: +(sum(L2, 'rh') / Math.max(1, sum(L2, 'rab'))).toFixed(3), rab: sum(L2, 'rab'), hpg: +(sum(L2, 'h') / L2.length).toFixed(1) } : null;
  const R = { onoff, year: +yr, ui, eligible: await B.ev(`hinpaEligible()`), games: G.length, N: G[0] && G[0].n, opening: first.map(x => ({ r: x.r, h: x.h })), final: last.map(x => ({ r: x.r, h: x.h })), first10: st(f10), august: st(aug), rest: st(rest), block: await B.ev(`HINPA_BLOCK.n`), season: await B.ev(`(()=>{ const q = hinpaSnap(CUR_N, CUR_N.S); return { ab: q.ab, h: q.h, hr: q.hr, avg: +(q.h / Math.max(1, q.ab)).toFixed(3) }; })()`), free: await B.ev(`HINPA_C.free`), L: await B.ev(`HINPA_L`), head: G.slice(0, 3), tail: G.slice(-3), errs: B.errs.slice(0, 3) };
  fs.writeFileSync(out, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R).slice(0, 1500)); process.exit(0); })();
