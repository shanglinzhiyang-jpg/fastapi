// O52：日の途中（その日にまだ節が残っているとき）にセーブして読みこみ直しても、続けて進めたのと同じになるか
// （O51 は1日の終わりのセーブでは同じ。日の途中は、記事の候補〈K69_BUF・CR_BUF〉などがセーブに入っていなかった）
// node off_midday.js <headlessDir> <save.json> <out.json> [steps] [label]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, save, outF, sA, label] = process.argv.slice(2), K = Number(sA || 8);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const img = H => { const j = JSON.parse(H.saveText()); return { state: h(j.state), news: h(j.state.npb.S && j.state.npb.S.news), sns: h(j.state.npb.sns && j.state.npb.sns.posts), game: h([j.state.npb.S.st, j.state.npb.S.bs, j.state.npb.S.ps, j.state.npb.S.log]), rng: j.meta.rng, fxr: j.state.npb.fxr }; };
(async () => {
  const A = new DotHeadless({ seed: 11, quiet: true }); await A.run({ command: 'loadSave', args: { path: save } });
  // 日の途中まで：その日に2節以上残っている日の、1節目を進めたところ
  let found = false; for (let i = 0; i < 60; i++) { const N = A._N(), pend = Number(A.ev('kmPending')(A.G, N)); if (pend >= 2) { A._stepGame(); found = true; break; } A._stepGame(); }
  const N = A._N(); const mid = { day: A.G.state.day, done: N.S.done, pend: Number(A.ev('kmPending')(A.G, N)) };
  const f = path.join(path.dirname(outF), `midday_${label || 'x'}.json`); A.exportSave(f);
  const B = new DotHeadless({ seed: 11, quiet: true }); await B.run({ command: 'loadSave', args: { path: f } });
  const ia0 = img(A), ib0 = img(B);
  for (let i = 0; i < K; i++) { A._stepGame(); B._stepGame(); }
  const ia = img(A), ib = img(B);
  const out = { label, midday: found, at: mid, sameAtSave: JSON.stringify(ia0) === JSON.stringify(ib0), after: { continuous: ia, reloaded: ib }, sameAll: JSON.stringify(ia) === JSON.stringify(ib), sameGame: ia.game === ib.game && ia.rng === ib.rng, sameNews: ia.news === ib.news, sameSns: ia.sns === ib.sns };
  console.log(JSON.stringify(out)); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
