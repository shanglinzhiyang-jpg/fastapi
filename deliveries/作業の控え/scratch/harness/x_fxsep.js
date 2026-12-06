const path = require('path'), crypto = require('crypto');
const [hdir, save, days = '5'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const h = o => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
const A = new DotHeadless({ seed: 7, quiet: true }); A.loadSave(save); const B = new DotHeadless({ seed: 7, quiet: true }); B.loadSave(save);
B._N().fxr = 123456789; A._N().fxr = 987654321;
const out = [];
for (let d = 0; d < +days; d++) { A._day(); B._day(); const SA = A._N().S, SB = B._N().S;
  out.push({ d: d + 1, rng: A._rngState() === B._rngState(), stats: h([SA.st, SA.bs, SA.ps]) === h([SB.st, SB.bs, SB.ps]), log: h((SA.log || []).map(e => [e.s, e.ls])) === h((SB.log || []).map(e => [e.s, e.ls])), players: h(Object.values(A._N().L.players).map(p => [p.id, p.team, p.inj, p.con, p.ctl, p.cond])) === h(Object.values(B._N().L.players).map(p => [p.id, p.team, p.inj, p.con, p.ctl, p.cond])), news: h(SA.news) === h(SB.news), sns: h(A._N().sns && A._N().sns.posts) === h(B._N().sns && B._N().sns.posts), fx: [A.ev('fxInfo()').draws, B.ev('fxInfo()').draws] }); }
console.log(JSON.stringify(out)); console.log('errors', A.errors.slice(0, 3), B.errors.slice(0, 3));
process.exit(0);
