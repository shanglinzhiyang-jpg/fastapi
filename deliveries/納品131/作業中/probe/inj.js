// 納品131 事前の調べ：けがの日数（p.inj）の減り方と、休んだ試合の数。リーグの全部の選手を、自分の球団の 1 試合ごとに記録する（試行はしない・ふつうに進めるだけ）
// 使い方: node inj.js <HD> <save> <games> <out.json>
const path = require('path'), fs = require('fs'); const [HD, SAVE, GAMES, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => {
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const B = h.ev('B'), Pp = h.ev('Pp'), rp = h.ev('roundPairs');
  const steps = []; const prevInj = {};
  const snap = () => { const N = h._N(), S = N.S, st = {}, inj = {}; for (const [tid, T] of Object.entries(N.L.teams)) { if (!T || !T.bat) continue; const s = S.st[tid] || []; st[tid] = (s[0] || 0) + (s[1] || 0) + (s[2] || 0);
      const first = new Set([...(T.bat || []), ...(T.pit || [])]);
      for (const id of [...(T.bat || []), ...(T.pit || []), ...(T.fb || []), ...(T.fp || [])]) { const p = N.L.players[id]; if (!p) continue; const v = +p.inj || 0; if (v > 0 || prevInj[id]) { inj[id] = [v, tid, (S.bs[id] || [])[B.G] || 0, (S.ps[id] || [])[Pp.G] || 0, first.has(id) ? 1 : 0, p.pos === 'P' ? 1 : 0]; } prevInj[id] = v > 0; } }
    return { done: +S.done, date: h._date(), day: h.G.state.day, st, inj }; };
  /* 日程：これからの節ごとに試合をする球団（休みの日を数えるため） */
  const N0 = h._N(), S0 = N0.S, sched = []; for (let r = +S0.done; r < +S0.N; r++) { let pr = []; try { pr = rp(S0, r) || []; } catch (e) { } sched.push([r, pr.flat()]); }
  steps.push(snap());
  for (let g = 0; g < +GAMES; g++) { const r = await h.run({ command: 'advanceExactGames', args: { n: 1 } }); if (!r.ok) { process.stdout.write('stop ' + JSON.stringify(r.error) + '\n'); break; } steps.push(snap()); }
  fs.writeFileSync(OUT, JSON.stringify({ save: path.basename(SAVE), my: h._myTeam(h._N()), steps, sched })); process.stdout.write(`done steps ${steps.length}\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
