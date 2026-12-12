const { DotHeadless } = require(process.argv[2] + '/headless-api.js');
const h = new DotHeadless({ seed: 1, quiet: true });
h.loadSave(process.argv[3]);
const N = h._N(), S = N.S, rp = h.ev('roundPairs'), rd = h.ev('rdMD');
const out = { date: h._date(), done: S.done, N: S.N, y: S.y, ppd: S.p5 && S.p5.ppd, myGames: h._myGames(N) };
const L = []; for (let r = S.done; r < Math.min(S.N, S.done + 30); r++) { const P = rp(S, r); for (const [a, b] of P) if (a === 'T' || b === 'T') L.push([r, JSON.stringify(rd(S, r)), a, b]); }
out.next = L.slice(0, 8);
const e = S.log[S.log.length - 1]; out.lastLog = { md: e.md, r: e.r, rd: rd(S, e.r) };
out.hl = h.ev('hlGameOf')(N, e).lineup;
out.lg = Object.keys(N.L.teams).length; out.teamLg = N.L.teams.T.lg;
try { out.st = h.ev('standings')(S, 'C').map(r => [r.id, r.rank]); } catch (e2) { out.stErr = String(e2); }
out.isP = ['p78', 'p112'].map(id => N.L.players[id].pos);
out.dh = (() => { try { return h.ev('npbCfg')(N).ceDH; } catch (e) { return 'err'; } })();
process.stdout.write(JSON.stringify(out) + '\n'); process.exit(0);
