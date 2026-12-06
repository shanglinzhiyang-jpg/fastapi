const { DotHeadless } = require('../headless/headless-api.js');
const mk = () => { const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 6; i++) H._day(); return H; };
const res = H => JSON.stringify([H._N().S.st, H._N().S.log.map(e => e.s)]);
const A = mk(); A._day(); const rA = res(A);
const B = mk(); { const r = B._rngState(); B.G.state = JSON.parse(JSON.stringify(B.G.state)); B.w.__rng.setState(r); } B._day(); const rB = res(B);
const C = mk(); { const r = C._rngState(), c = C.w.__detGet(); C.G.state = JSON.parse(JSON.stringify(C.G.state)); C.G.stack = []; C.API.openNPB(C.G); C.w.__rng.setState(r); C.w.__detSet(c); } C._day(); const rC = res(C);
console.log('B (state JSON roundtrip, same engine) == A:', rA === rB); console.log('C (roundtrip + openNPB) == A:', rA === rC);
process.exit(0);
