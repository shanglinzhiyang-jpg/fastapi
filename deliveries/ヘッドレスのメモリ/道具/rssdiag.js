// 診断：ヒープが小さいのにプロセスのメモリ（RSS）が大きい理由。trial の命令で N 回の再試行をして、
// process.memoryUsage と /proc/self/status・smaps（無名の領域の大きさ別）を、読みこみ直後・1回目・N回目で見る。
// node --expose-gc rssdiag.js <HD> <save> <N> <out.json>   （環境変数 MALLOC_ARENA_MAX などを変えて比べる）
const path = require('path'), fs = require('fs'); const [HD, SAVE, NS, OUT] = process.argv.slice(2); const N = +NS || 30;
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const MB = b => +(b / 1048576).toFixed(1);
const st = () => { const t = fs.readFileSync('/proc/self/status', 'utf8'); const g = k => { const m = t.match(new RegExp(k + ':\\s+(\\d+)')); return m ? +(m[1] / 1024).toFixed(1) : null; }; return { VmRSS: g('VmRSS'), RssAnon: g('RssAnon'), RssFile: g('RssFile'), VmHWM: g('VmHWM'), threads: g('Threads') && +t.match(/Threads:\s+(\d+)/)[1] }; };
const smaps = () => { const t = fs.readFileSync('/proc/self/smaps', 'utf8').split('\n'); const b = { anonBig: 0, anonMid: 0, anonSmall: 0, heapBrk: 0, file: 0, nBig: 0, nMid: 0 }; let cur = null;
  for (const l of t) { const h = l.match(/^([0-9a-f]+)-([0-9a-f]+)\s+\S+\s+\S+\s+\S+\s+\d+\s*(.*)$/); if (h) { cur = { size: (parseInt(h[2], 16) - parseInt(h[1], 16)) / 1048576, name: h[3].trim() }; continue; }
    const r = l.match(/^Rss:\s+(\d+) kB/); if (r && cur) { const mb = +r[1] / 1024; if (cur.name === '[heap]') b.heapBrk += mb; else if (cur.name) b.file += mb; else if (cur.size >= 60) { b.anonBig += mb; b.nBig++; } else if (cur.size >= 1) { b.anonMid += mb; b.nMid++; } else b.anonSmall += mb; } }
  for (const k in b) b[k] = +b[k].toFixed(1); return b; };
const snap = tag => { global.gc(); global.gc(); const m = process.memoryUsage(); return { tag, heap: MB(m.heapUsed), heapTotal: MB(m.heapTotal), ext: MB(m.external), rss: MB(m.rss), ...st(), smaps: smaps() }; };
(async () => { const o = { HD: path.basename(HD), N, env: { MALLOC_ARENA_MAX: process.env.MALLOC_ARENA_MAX || null }, execArgv: process.execArgv, pts: [] };
  try { const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE); o.pts.push(snap('load'));
    await H.run({ command: 'trialBegin' }); for (let i = 1; i <= N; i++) { const r = await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); if (!r.ok) throw new Error(JSON.stringify(r.error)); if (i === 1 || i === N) o.pts.push(snap('try' + i)); }
    await H.run({ command: 'trialEnd' }); o.pts.push(snap('end')); o.maxRss = MB(process.resourceUsage().maxRSS * 1024);
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify({ env: o.env, execArgv: o.execArgv, maxRss: o.maxRss, pts: o.pts.map(p => [p.tag, p.heap, p.heapTotal, p.rss, p.RssAnon, p.smaps.heapBrk, p.smaps.anonBig, p.smaps.anonMid, p.smaps.anonSmall, p.threads]) })); process.exit(0); })();
