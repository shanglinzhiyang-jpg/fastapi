// 戻らない変数のどれが、次の試行の記事（KA_RECENT の進み）を変えるか：1回捨てた試行のあとで、変数を1つずつ試行の前の値にもどして比べる（調べるためだけ）
const path = require('path'), fs = require('fs'), v8 = require('v8'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, settings: { backup: C.settings.backup } };
  const KA = () => JSON.stringify(h.ev('(function(){ return KA_RECENT.map(x => typeof x === "function" ? "fn" : x); })')()) + '|' + JSON.stringify(h._N().S.news.slice(0, 6).map(x => x.t));
  const fresh = async () => { h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) { h.trialBegin({}); h._cmpBase(C2); if (Number(g.try) > 1 || g.rebuilt) h._cmpFresh(); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; await h.trialCommit({}); } };
  const seeds = [1, 2, 3, 4].map(t => h._cmpSeed(C, 2, t));
  const VARS = ['SNS_UQ_RT', 'TR_CAP_CACHE', 'RQ', 'HL_LU', 'ALOG_Q', 'CUR_OUT', 'FX_N', 'ZS1_MAP', 'CI4_DEEPS', 'finalScatterCache', 'ALOG_MEM'];
  const take = nm => h.ev(`(function(){ try { const v = ${nm}; if (v instanceof Map) return { k: 'map', v: new Map([...v]) }; if (Array.isArray(v)) return { k: 'arr', v: v.slice() }; if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) { const x = v[k]; o[k] = x instanceof Map ? new Map([...x]) : x instanceof Uint8Array ? x.slice() : Array.isArray(x) ? x.slice() : x; } return { k: 'obj', v: o }; } return { k: 'val', v }; } catch (e) { return { k: 'err', e: String(e) }; } })`)();
  const put = (nm, s) => h.ev(`(function(s){ try { if (s.k === 'map') { ${nm}.clear(); for (const [a, b] of s.v) ${nm}.set(a, b); } else if (s.k === 'arr') { ${nm}.length = 0; for (const x of s.v) ${nm}.push(x); } else if (s.k === 'obj') { for (const k of Object.keys(${nm})) delete ${nm}[k]; Object.assign(${nm}, s.v); } else if (s.k === 'val') { ${nm} = s.v; } return true; } catch (e) { return String(e); } })`)(s);
  const run = async (dummy, revert) => { await fresh(); h.trialBegin({}); h._cmpBase(C2); const pre = {}; for (const nm of revert) pre[nm] = take(nm);
    if (dummy) { h._cmpFresh(); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: seeds[0] }); h._cmpBuf = null; }
    h._trial.dirty = true; h._trialReset(); const pr = {}; for (const nm of revert) pr[nm] = put(nm, pre[nm]); h._trial.dirty = true;
    h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: seeds[3] }); h._cmpBuf = null; await h.trialCommit({}); return { ka: KA(), pr }; };
  const res = {}; const M1 = await run(false, []); const D1 = await run(true, []); res.M1_vs_D1_same = M1.ka === D1.ka;
  const ALL = await run(true, VARS); res.revertAll_eq_M1 = ALL.ka === M1.ka; res.revertAllPut = ALL.pr;
  res.single = {}; if (!res.M1_vs_D1_same) for (const nm of VARS) { const r = await run(true, [nm]); res.single[nm] = r.ka === M1.ka; process.stdout.write(`${nm} ${res.single[nm]}\n`); }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
