// ヘッドレスのメモリの測定：node --expose-gc --max-old-space-size=2096 probe.js <HD> <save> <mode> <回数> [out.json] [opts]
// mode: snap（写し・復元の費用）、direct（写し1回→1試合→復元 をくり返す）、resnap（毎回写しを取り直す）、run（run() の命令で1試合→復元）、live（試合采配で1試合→復元）、api（新しい再試行の命令。新しい版だけ）
// opts: logs=mem（ログをメモリ）| logs=off（既定）| logs=dir ; every=10
const path = require('path'), fs = require('fs'), v8 = require('v8'), crypto = require('crypto');
const [HD, SAVE, MODE, NSTR, OUT, ...OPT] = process.argv.slice(2); const NREP = Number(NSTR || 10);
const opt = Object.fromEntries(OPT.map(s => s.split('='))); const EVERY = Number(opt.every || 10);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const logs = opt.logs || 'off', logDir = logs === 'dir' ? fs.mkdtempSync('/tmp/claude-0/hlog-') : null;
const gc = () => { if (global.gc) { global.gc(); global.gc(); } };
const MB = b => +(b / 1048576).toFixed(1);
const mem = () => { const m = process.memoryUsage(), h = v8.getHeapStatistics(); return { heap: MB(m.heapUsed), heapTotal: MB(m.heapTotal), rss: MB(m.rss), ext: MB(m.external), ab: MB(m.arrayBuffers), maxRss: MB(process.resourceUsage().maxRSS * 1024), limit: MB(h.heap_size_limit) }; };
const now = () => Number(process.hrtime.bigint()) / 1e6;
const t0 = now(); const H = new DotHeadless({ seed: Number(opt.seed || 501), logs: logs !== 'off', logDir, quiet: true });
const boot = now() - t0; let t1 = now(); const ld = H.loadSave(SAVE); const loadMs = now() - t1;
const ev = s => { try { return H.ev(s); } catch (e) { return null; } };
const modeR = {}; try { if (opt.phys) modeR.phys = H.setPhysicsMode({ mode: opt.phys }).ok; if (opt.ci4) modeR.ci4 = H.setCi4Mode({ mode: opt.ci4 }).ok; } catch (e) { modeR.err = String(e.message || e); }
const cnt = () => { const N = H._N(); const o = { errors: H.errors.length, requests: H.requests.size, memLog: H.memLog ? H.memLog.size : 0, memPdb: H.memPdb ? H.memPdb.size : 0 };
  try { o.bp2log = ev('BP2_S').log.length; } catch (e) { } try { o.ci4 = ev('typeof CI4SH_API === "undefined" ? null : CI4SH_API').status(N).records; } catch (e) { }
  for (const k of ['PLOG_CACHE', 'AWX_G']) { try { o[k] = ev(k).size; } catch (e) { } }
  for (const k of ['HL_SPLOG', 'CR_BUF', 'K69_BUF', 'HRD_Q', 'KA_RECENT']) { try { o[k] = ev(k).length; } catch (e) { } }
  try { o.stateLen = JSON.stringify(H.G.state).length; } catch (e) { } try { o.alogMem = ev('ALOG_MEM').size; o.prg2 = ev('PRG2_MEMO').size; const by = v => Buffer.isBuffer(v) ? v.length : JSON.stringify(v).length; o.pdbBytes = H.memPdb ? [...H.memPdb.values()].reduce((a, v) => a + by(v), 0) : 0; o.logBytes = H.memLog ? [...H.memLog.values()].reduce((a, v) => a + by(v), 0) : 0; } catch (e) { } return o; };
const sig = r => { try { const g = r && (r.lastGame || r.game || (r.games && r.games[0])); return g ? JSON.stringify(g).slice(0, 400) : null; } catch (e) { return null; } };
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const stHash = () => hash(H._saveJson(() => JSON.stringify(H.G.state)));
if (opt.pre) { const a = now(); const r = H.advanceExactGames(Number(opt.pre)); modeR.pre = { games: r.gamesAdvanced, ms: Math.round(now() - a), date: r.nextDate }; }
gc(); const base = { mem: mem(), cnt: cnt(), loadMs: Math.round(loadMs), bootMs: Math.round(boot), saveBytes: fs.statSync(SAVE).size, warnings: ld.warnings, modeR };
const out = { HD: path.basename(HD), mode: MODE, n: NREP, logs, base, samples: [], times: [], sigs: {}, err: [] };
const rngOf = () => H._rngState();
(async () => {
  try {
    if (MODE === 'snap') {
      const SO = opt.compact ? { compact: opt.compact } : undefined; out.compact = opt.compact || null; const ts = [], tr = []; let s; for (let i = 0; i < NREP; i++) { const a = now(); s = H._snapAll(SO); ts.push(now() - a); }
      const stx = s.st != null ? s.st : H._snapText(s); out.snapLen = stx.length; out.snapUtf8 = Buffer.byteLength(stx); out.snapHeld = s.stb ? s.stb.length : s.stz ? s.stz.length : null; gc(); out.mem1 = mem();
      const keep = [s]; for (let k = 2; k <= 5; k++) keep.push(H._snapAll(SO)); gc(); out.mem5 = mem(); out.perSnapMB = +((out.mem5.heap - base.mem.heap) / 5).toFixed(1); out.perSnapHeapExtMB = +(((out.mem5.heap + out.mem5.ext) - (base.mem.heap + base.mem.ext)) / 5).toFixed(1); keep.length = 0;
      const h0 = stHash(), r0 = rngOf(); for (let i = 0; i < NREP; i++) { const a = now(); H._restoreAll(s); tr.push(now() - a); }
      gc(); out.memAfterRestore = mem(); out.restoreSame = stHash() === h0 && rngOf() === r0; out.snapMs = ts.map(Math.round); out.restoreMs = tr.map(Math.round);
    } else {
      const SO = opt.compact ? { compact: opt.compact } : undefined; out.compact = opt.compact || null; let snap = MODE === 'api' ? null : H._snapAll(SO); const h0 = stHash(), r0 = rngOf();
      if (MODE === 'api') { out.begin = H.trialBegin ? H.trialBegin({ compress: opt.compact === 'deflate' }) : null; }
      for (let i = 1; i <= NREP; i++) {
        const a = now(); let r;
        if (MODE === 'direct') { r = H.advanceExactGames(1); const b = now(); H._restoreAll(snap); (out.rt = out.rt || []).push(Math.round(now() - b)); }
        else if (MODE === 'resnap') { snap = null; snap = H._snapAll(SO); r = H.advanceExactGames(1); H._restoreAll(snap); }
        else if (MODE === 'run') { r = await H.run({ command: 'advanceExactGames', args: { n: 1 } }); H._restoreAll(snap); }
        else if (MODE === 'live') { r = await H.liveStart({ notify: [] }); if (H._live) H.liveAbort(); H._restoreAll(snap); }
        else if (MODE === 'api') { r = await H.trialRun({ games: 1, rng: opt.rng || 'same' }); const b = now(); H.trialRetry(); (out.rt = out.rt || []).push(Math.round(now() - b)); }
        if (opt.yield === '1') await new Promise(r => setImmediate(r));
        const ms = now() - a; out.times.push(Math.round(ms));
        const sg = sig(r); out.sigs[sg] = (out.sigs[sg] || 0) + 1;
        if (i % EVERY === 0 || i === NREP || i === 1) { gc(); const sm = { i, t: Math.round(now() - t0), ...mem(), ...cnt() }; out.samples.push(sm); if (OUT) fs.appendFileSync(OUT + '.jsonl', JSON.stringify(sm) + '\n'); }
      }
      if (MODE === 'api' && H.trialEnd) out.end = H.trialEnd({ keep: false });
      out.sameAfter = stHash() === h0; out.rngSameAfter = rngOf() === r0;
    }
  } catch (e) { out.err.push(String(e && e.stack || e).slice(0, 1500)); }
  gc(); out.final = mem(); out.finalCnt = cnt(); out.engineErrors = H.errors.slice(0, 5); if (out.rt) { const s = out.rt.slice().sort((a, b) => a - b); out.restoreStat = { mean: Math.round(out.rt.reduce((a, b) => a + b, 0) / out.rt.length), p50: s[s.length >> 1], max: s[s.length - 1] }; delete out.rt; } out.nSigs = Object.keys(out.sigs).length; delete out.sigs;
  const tt = out.times; if (tt.length) { const s = tt.slice().sort((a, b) => a - b); out.timeStat = { mean: Math.round(tt.reduce((a, b) => a + b, 0) / tt.length), p50: s[s.length >> 1], max: s[s.length - 1] }; }
  const txt = JSON.stringify(out); if (OUT) fs.writeFileSync(OUT, txt); else console.log(txt);
  if (logDir) fs.rmSync(logDir, { recursive: true, force: true });
  process.exit(0);
})();
