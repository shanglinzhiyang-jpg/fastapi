// news_leak の続き：確定のすぐあと（戻していない状態）で、エンジンの参照の整え（CUR_N・CUR_G・AWX_PA・CRES_P）のどれが記事を変えるか（調べるためだけ）
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); const C2 = { ...C, settings: { backup: C.settings.backup } }; h._cmpSettingsApply(C2);
  const one = async seed => { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed }); h._cmpBuf = null; return h.trialCommit({}); };
  for (const g of C.ledger.slice(0, 2)) await one(g.seed);
  const S0 = h._snapAll(); const g3 = C.ledger[2]; const news = () => h._N().S.news.slice(0, 8).map(x => x.t); const res = {};
  const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${CKP}_state-0003.json.gz`))); res.orig = ck.state.npb.S.news.slice(0, 8).map(x => x.t);
  const st = h.ev('(function(){ const o = {}; try { o.awx = AWX_PA ? { ctxIsN: AWX_PA.ctx === CUR_N, ctx: !!AWX_PA.ctx, L: (AWX_PA.L || []).length } : null; } catch (e) { o.awx = "ERR " + e; } try { o.cres = CRES_P ? { ctx: !!CRES_P.ctx, L: (CRES_P.L || []).length } : null; } catch (e) { o.cres = "ERR " + e; } return o; })');
  res.afterCommit = st();
  const run = async (name, pre) => { h._restoreAll(S0); /* 写しから戻したのと同じ所から、確定の直後の形を作るため、もう一度 2 試合目を作りなおす */ };
  // 作りなおし：確定直後の状態を毎回作るため、初めから 1・2 試合目を作りなおす
  const fresh = async () => { h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) await one(g.seed); };
  const vars = {
    none: null,
    awx: '(function(){ if (AWX_PA) { AWX_PA.ctx = null; AWX_PA.L = []; } })',
    cres: '(function(){ if (CRES_P) { CRES_P.ctx = null; CRES_P.L = []; } })',
    cur: null };
  for (const [k, code] of Object.entries(vars)) { await fresh(); if (k === 'cur') { h.ev('(function(n,g){ CUR_N = n; CUR_G = g; })')(h._N(), h.G); } else if (code) h.ev(code)(); res['pre_' + k] = st(); await one(g3.seed); res[k] = news(); }
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  res.same = Object.fromEntries(Object.keys(vars).map(k => [k, eq(res[k], res.orig)]));
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify({ afterCommit: res.afterCommit, same: res.same }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
