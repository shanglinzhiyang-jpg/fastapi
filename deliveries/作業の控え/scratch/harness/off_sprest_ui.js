// 修正11：ブラウザ版（ゲームの HTML）で、投手起用のメニューから「先発の登板間隔・中N日で先発させる投手・緊急先発・緊急先発の自動」を設定できるか。
// 設定したセーブで、ブラウザ版とヘッドレス版の試合がまったく同じか。緊急先発の投手が、ブラウザ版の試合で実際に先発したか。
// node off_sprest_ui.js <html> <headlessDir> <save.json> <out.json> [days]
const { boot, days } = require('./lib'); const fs = require('fs'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const SNAP = N => ({ st: JSON.stringify(N.S.st), bs: JSON.stringify(N.S.bs), ps: JSON.stringify(N.S.ps), log: JSON.stringify((N.S.log || []).map(e => [e.r, e.s, e.ls, e.w, e.l, e.sv, e.bx && e.bx.p])), pen: JSON.stringify(N.S.tm && N.S.tm.pen), sr: JSON.stringify([N.mgr.spRest, N.mgr.spRestBy, N.mgr.emSP, N.mgr.emAuto, N.mgr.emLast, N.mgr.srLog, N.mgr.rot]) });
(async () => {
  const [html, hdir, save, out, ndA] = process.argv.slice(2); const n = +(ndA || 4), seed = 7; const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw);
  const B = await boot(html, { seed, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET());
  const ui = await B.p.evaluate(async () => {
    const ev = window.__tmEval, N = window.__game.state.npb, K = N.mgr, T = N.L.teams[K.team], out = {};
    const mk = (q, cap) => ({ pick: async (t, items, o) => { if (cap) cap.push({ t, items: items.map(x => x.label + (x.right ? ' | ' + x.right : '')), note: o && o.note || '' }); return q.length ? q.shift() : -1; }, say: m => (out.say = out.say || []).push(m), card() { } });
    const cap = []; await ev('kmPitchMenu')(mk([-1], cap), N); out.menu = cap[0].items;
    // メニューの10番目（先発の登板間隔）→ 中2日 → とじる
    const cap2 = []; await ev('kmPitchMenu')(mk([9, 2, -1], cap2), N); out.viaMenu = K.spRest; out.restScreen = cap2[1];
    // 中3日に
    await ev('srMenu')(mk([1]), N, 0); out.rest = K.spRest;
    // 中N日で先発させる投手：いちばん上の先発を中3日
    const cap3 = []; await ev('srMenu')(mk([0, 1], cap3), N, 1); out.restFor = K.spRestBy; out.restForScreen = cap3[0] && cap3[0].t;
    // 緊急先発：スタミナのいちばん高い救援の投手、50球まで
    const cands = ev('kmPits')(N, K.team, false).sort((a, b) => (b.sta - a.sta)); const rot = ev('kmRotation')(N); const ri = cands.findIndex(p => p.role !== 'SP' && !rot.includes(p.id) && p.id !== K.cl);
    const cap4 = []; await ev('srMenu')(mk([ri, 1], cap4), N, 2); out.em = K.emSP; out.emPitcher = cands[ri] && cands[ri].n; out.emScreen = cap4.map(x => x.t);
    await ev('srMenu')(mk([]), N, 3); out.emAuto = K.emAuto;
    const cap5 = []; await ev('kmPitchMenu')(mk([-1], cap5), N); out.menuAfter = cap5[0].items.slice(9, 13);
    out.preview = (ev('kmNextSP')(N) || {}).n; out.errors = (window.__errs || []).slice(0, 3);
    return out;
  });
  const j2 = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  await days(B.p, n);
  const b = await B.p.evaluate(src => (new Function('N', 'return (' + src + ')(N)'))(window.__game.state.npb), SNAP.toString()); const errsB = B.errs.slice(0, 3); await B.b.close();
  const { DotHeadless } = require(hdir + '/headless-api.js');
  const H = new DotHeadless({ seed, det: true }); H.G.state = JSON.parse(j2); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng();
  for (let i = 0; i < n; i++) H._day();
  const h = SNAP(H._N()); const keys = Object.keys(h), diff = keys.filter(k => String(b[k]) !== String(h[k]));
  const pen = JSON.parse(b.pen), emId = ui.em && ui.em.id, emStarted = !!(emId && pen[emId] && pen[emId].e.some(x => x[3])), sr = JSON.parse(b.sr);
  const menuOk = ui.menu.some(s => s.startsWith('先発の登板間隔　中4日')) && ui.menu.some(s => s.startsWith('緊急先発　なし')) && ui.menu.some(s => s.startsWith('中N日で先発させる投手')) && ui.menu.some(s => s.startsWith('緊急先発の自動'));
  const R = { status: menuOk && ui.viaMenu === 2 && ui.rest === 3 && ui.restFor && Object.values(ui.restFor)[0] === 3 && ui.em && ui.em.lim === 50 && ui.emAuto === true && ui.preview === ui.emPitcher && emStarted && sr[2] == null && diff.length === 0 && !errsB.length ? 'PASS' : 'FAIL',
    note: '投手起用のメニュー（ゲームの画面の処理）で設定 → 予告先発が緊急先発の投手 → ブラウザ版で試合を進めると、その投手が実際に先発し指名が消える → 同じセーブからヘッドレス版で進めた結果と、成績・試合・登板の台帳・設定までまったく同じ',
    ui, emergencyStartedInBrowser: emStarted, after: { emSP: sr[2], emLast: sr[4], srLog: sr[5] }, same: diff.length === 0, diff, days: n, browser: Object.fromEntries(keys.map(k => [k, hash(b[k])])), headless: Object.fromEntries(keys.map(k => [k, hash(h[k])])), browserErrors: errsB, headlessErrors: H.errors.slice(0, 5) };
  console.log('SR-UI', R.status, JSON.stringify(R).slice(0, 2500)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
