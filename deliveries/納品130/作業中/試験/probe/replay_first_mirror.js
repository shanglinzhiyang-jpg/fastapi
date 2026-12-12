// replay の各試合のあとを、その時点の区切り（ck6 の写し）と比べて、最初に違った試合と所を出す（調べるためだけ）
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const diff = (a, b, p, out) => { if (out.length > 400) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, JSON.stringify(a)?.slice(0, 140), JSON.stringify(b)?.slice(0, 140)]); };
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); const C2 = { ...C, settings: { backup: C.settings.backup } }; h._cmpSettingsApply(C2);
  const res = []; let k = 0;
  for (const g of C.ledger) { h.trialBegin({}); h._cmpBase(C2); if (Number(g.try) > 1 || g.rebuilt) h._cmpFresh(); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; await h.trialCommit({}); k++;
    const f = `${CKP}_state-${String(k).padStart(4, '0')}.json.gz`; if (!fs.existsSync(f)) { res.push({ k, note: 'no ckpt' }); continue; }
    const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(f))); const cur = JSON.parse(h._cmpStateText()); const out = []; diff(ck, cur, '', out); res.push({ k, try: g.try, rebuilt: g.rebuilt, n: out.length, first: out.map(x => x[0]).filter(p => !/KA_RECENT/.test(p)).slice(0, 30), nKA: out.filter(x => /KA_RECENT/.test(x[0])).length, ex: out.filter(x => !/KA_RECENT/.test(x[0])).slice(0, 3) }); if (out.length) break; }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res).slice(0, 4000) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
