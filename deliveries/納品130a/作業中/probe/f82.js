// 納品130a の調べ：耐久 F の 1 回目（種 777）の 82 試合目で、v6.4 と v7 の選んだ試行が分かれた理由を切り分ける（試験の道具）
// 1) v7 の台帳の 1〜(G-1) 試合を選んだ種で作りなおし（v7 のそろえ）、G 試合目の直前の状態を作る
// 2) その状態から G 試合目の試行 1〜N を、そろえ方を変えて流し、各試行の結果の要約（sig）を出す
// 使い方: node f82.js <HD> <save> <dir> <G> <N> <out.json> [variants=v7,v64,...]
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, GS, NS, OUT, VS] = process.argv.slice(2); const G = +GS, NT = +NS;
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => {
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR, run: false } }); const C = h._camp;
  const mk = () => { const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; return R; };
  const C2 = { ...C, settings: { backup: C.settings.backup } };
  const R1 = mk(); R1._cmpLoadStateText(R1._cmpReadState(C.dir, C.init), C); R1._cmpSettingsApply(C2);
  for (const g of C.ledger.slice(0, G - 1)) { R1.trialBegin({}); const base = R1._cmpBase(C2); R1._cmpFresh(C); R1._cmpBufNew(C.my); const r = await R1.trialRun({ games: 1, seed: g.seed }); const GR = r.ok ? R1._cmpGR(C2, base) : null; R1._cmpBuf = null; if (!GR || GR.sig !== g.sig) throw new Error('replay mismatch g' + g.g); await R1.trialCommit({}); }
  const T0 = R1._cmpStateText(); const gl = C.ledger[G - 1];
  // そろえ方：v7 = 試行の前に全部そろえる。v64 = そろえない（写しから戻すだけ）。v64+X = そろえないが X だけ試行の前に始めの値にもどす
  const RESET = { LG_CACHE: "LG_CACHE = { key: '', v: null }", MT_LG: 'MT_LG = null', OFF_AX: 'OFF_AX = null', OFF_PR: 'OFF_PR = null', OFF_SC: 'OFF_SC = null', OFF_DREF: 'OFF_DREF = null', YS7_C: 'YS7_C = null', KM_USE_C: 'KM_USE_C = null', RP_CACHE: "RP_CACHE.key = ''; RP_CACHE.m = new Map()", K68_BUF: 'K68_BUF = []', CR_BUF: 'CR_BUF = []' };
  const res = { dir: DIR, G, NT, ledger: { try: gl.try, tried: gl.tried, seed: gl.seed, sig: gl.sig }, variants: {} };
  const variants = (VS || 'v7,v64').split(',');
  for (const v of variants) {
    const R = mk(); const Cv = v === 'v7' ? C : { ...C, fresh: 1 }; R._cmpLoadStateText(T0, C); // 読みこみは v7（そろえる）。そこから試行のやり方だけ変える
    const extra = v.startsWith('v64+') ? v.slice(4).split('+') : [];
    const f = extra.length ? R.ev(`(function(){ ${extra.map(x => { if (!RESET[x]) throw new Error('unknown ' + x); return 'try { ' + RESET[x] + ' } catch (e) { }'; }).join(' ')} })`) : null;
    R.trialBegin({}); const base = R._cmpBase(C2); const rows = [];
    for (let t = 1; t <= NT; t++) { const sd = R._cmpSeed(C, G - 1, t); R._cmpFresh(Cv); if (f) f(); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: sd }); const GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; rows.push([t, sd, GR ? GR.sig.slice(0, 12) : null, GR ? [GR.rs, GR.ra] : null]); }
    try { R.trialEnd(); } catch (e) { }
    res.variants[v] = rows; process.stdout.write(v + ' ' + JSON.stringify(rows.slice(-4)) + '\n');
  }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
