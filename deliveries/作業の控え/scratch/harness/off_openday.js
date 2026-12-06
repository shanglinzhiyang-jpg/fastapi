// 開幕戦と次の試合が自動の試合になる不具合の確認（画面の「次へ」の流れ）。node off_openday.js <html> <out.json>
const { boot, newMgrGame } = require('./lib'); const fs = require('fs');
(async () => { const [file, out] = process.argv.slice(2); const R = {};
  for (const live of [true, false]) {
    const B = await boot(file, { seed: 151 }); await B.p.setViewportSize({ width: 390, height: 844 });
    await newMgrGame(B.p, { team: 'T', league: { T: 2004 } });
    R[live ? 'liveOn' : 'liveOff'] = await B.p.evaluate(async (live) => { const ev = window.__tmEval, G = window.__game, N = ev('CUR_N'), sc = G.stack[G.stack.length - 1]; sc.modal = null;
      const st = () => ({ day: G.state.day, hold: !!N.mgr.hold, done: N.S ? N.S.done : null, y: N.S ? N.S.y : null, pend: ev('kmPending')(G, N) });
      const log = [{ step: 'start', ...st() }]; N.mgr.liveOff = !live; const calls = [];
      // 試合采配の画面は、呼ばれたかどうかと、そのときの状態だけを記録する（画面での操作はしない）。呼ばれたら1試合だけ自動で行ったことにする
      ev('kmLiveRound'); const real = ev('kmLiveRound');
      window.__tmEval('kmLiveRound = async function (sc2, g2, N2) { window.__LVC = window.__LVC || []; window.__LVC.push({ day: g2.state.day, done: N2.S && N2.S.done, pend: kmPending(g2, N2) }); return kmPlayOne(sc2, g2, N2) || false; }');
      sc.queue = sc.queue || []; const sayL = []; const say0 = sc.say; sc.say = (s) => sayL.push(s);
      for (let i = 0; i < 3; i++) { try { await ev('soloNext')(sc, G, N, 1); } catch (e) { log.push({ err: String(e).slice(0, 160) }); } sc.modal = null; log.push({ step: 'next' + (i + 1), ...st() }); }
      sc.say = say0; return { log, liveCalls: window.__LVC || [], say: sayL.slice(0, 4), home: (() => { try { return ev('soloStatusLine') ? null : null; } catch (e) { return null; } })() };
    }, live);
    R[live ? 'liveOn' : 'liveOff'].errs = B.errs.slice(0, 2); await B.b.close().catch(() => { });
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R).slice(0, 2500)); process.exit(0); })();
