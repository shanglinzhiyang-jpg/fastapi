// M4：(trial) 試行の確定・中止のあとにメモリがもどるか／(logs) ログをメモリに残す設定で、シーズンの残りを進めたときのログ・PDB のメモリと中身
// node --expose-gc m4.js <HD> <save> <trial|logs> <out.json>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [HD, SAVE, MODE, OUT] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const gc = () => { global.gc(); global.gc(); }; const MB = b => +(b / 1048576).toFixed(1);
const mem = () => { const m = process.memoryUsage(); return { heap: MB(m.heapUsed), ext: MB(m.external), rss: MB(m.rss), maxRss: MB(process.resourceUsage().maxRSS * 1024) }; };
const now = () => Number(process.hrtime.bigint()) / 1e6; const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => { const o = { HD: path.basename(HD), mode: MODE };
  try {
    if (MODE === 'trial' || MODE === 'trialwarm') {
      const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE);
      if (MODE === 'trialwarm') { /* 診断：先に試行を30回して中止し（ゲームの中の覚えの物を温めてから）、試行の前のヒープを測る */ await H.run({ command: 'trialBegin' }); for (let i = 0; i < 30; i++) await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); await H.run({ command: 'trialEnd' }); }
      gc(); o.m0 = mem();
      let r = await H.run({ command: 'trialBegin' }); o.begin = { ok: r.ok, bytes: r.snapshotBytes }; gc(); o.mBegin = mem();
      for (let i = 0; i < 30; i++) { r = await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); if (!r.ok) throw new Error(JSON.stringify(r.error)); }
      gc(); o.m30 = mem(); r = await H.run({ command: 'trialCommit', args: { try: 3 } }); o.commit = { ok: r.ok, committed: r.committed, active: !!H._trial }; gc(); o.mCommit = mem();
      o.m1 = mem(); r = await H.run({ command: 'trialBegin' }); for (let i = 0; i < 30; i++) await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); r = await H.run({ command: 'trialEnd' }); o.end = { ok: r.ok, active: !!H._trial }; gc(); o.mEnd = mem();
      o.commitDiff = +(o.mCommit.heap - o.m0.heap).toFixed(1); o.endDiff = +(o.mEnd.heap - o.m1.heap).toFixed(1); o.pass = o.commit.ok && !o.commit.active && o.end.ok && !o.end.active && o.commitDiff <= 10 && o.endDiff <= 10;
    } else {
      const H = new DotHeadless({ seed: 501, logs: true, quiet: true }); H.loadSave(SAVE); gc(); o.m0 = mem(); const g0 = H._myGames(H._N());
      const t = now(); const r = H.advanceExactGames(200); o.ms = Math.round(now() - t); o.games = r.gamesAdvanced; o.date = r.nextDate; o.errors = H.errors.length;
      gc(); o.mWith = mem(); const L = H.memLog || new Map(), P = H.memPdb || new Map(); o.nLog = L.size; o.nPdb = P.size;
      const get = H.w.__hlLogGet, pg = H.pdbGet; let t2 = now(); const hl = [...L.keys()].sort().map(k => k + '=' + JSON.stringify(get(k))); o.readLogMs = Math.round(now() - t2); t2 = now(); const hp = [...P.keys()].sort().map(k => k + '=' + JSON.stringify(pg(k))); o.readPdbMs = Math.round(now() - t2);
      o.logHash = hash(hl.join('\n')); o.pdbHash = hash(hp.join('\n')); o.logJsonMB = MB(hl.reduce((a, s) => a + s.length, 0)); o.pdbJsonMB = MB(hp.reduce((a, s) => a + s.length, 0));
      hl.length = 0; hp.length = 0; gc(); o.mWith2 = mem(); L.clear(); P.clear(); gc(); o.mClear = mem();
      o.logMemMB = +((o.mWith2.heap + o.mWith2.ext) - (o.mClear.heap + o.mClear.ext)).toFixed(1); o.state = hash(H._saveJson(() => JSON.stringify(H.G.state))); o.rng = H._rngState();
    }
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 1200); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify(o).slice(0, 1500)); process.exit(0); })();
