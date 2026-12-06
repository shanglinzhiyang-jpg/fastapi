// オリジナル球団のエディット。node off_tedit.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : '')).slice(0, 10) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
// 「チームを一から作る」の新しいゲーム（阪神の枠）。足りない選手はおまかせで埋める
async function newCustom(p) {
  return p.evaluate(() => {
    const st = { v: 1, solo: 1, name: '検証 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 },
      profile: { familyName: '検証', givenName: '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: 'off', mode: 'mgr', realRoster: true, mgrTeam: 'T',
      custom: { slot: 'T', name: 'ドット・ドリームス', short: 'ドット', color: '#c8102e', budget: 'free' } };
    const G = window.__game; G.state = st; G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); return true;
  });
}
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  const A = await boot(file, { seed: 181 }); await A.p.setViewportSize({ width: 390, height: 844 }); await newCustom(A.p); await A.p.waitForTimeout(500);
  const h0 = await A.p.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'), sc = window.__game.stack[window.__game.stack.length - 1]; const L = ev('tmHubItems')(sc, window.__game, N).map(x => x.lab); return { can: ev('tedCan')(N), hub: L, name: ev('TEAM').T.name, custom: !!N.mgr.custom }; });
  // ふつうの球団のゲームには出ない
  const B = await boot(file, { seed: 182 }); await newMgrGame(B.p, { team: 'T', league: { T: 2004 } });
  const hB = await B.p.evaluate(() => { const ev = window.__tmEval, N = ev('CUR_N'), sc = window.__game.stack[window.__game.stack.length - 1]; return { can: ev('tedCan')(N), hub: ev('tmHubItems')(sc, window.__game, N).map(x => x.lab).includes('球団のエディット') }; });
  rec('TED-HUB', h0.can && h0.custom && h0.hub.includes('球団のエディット') && h0.name === 'ドット・ドリームス' && !hB.can && !hB.hub ? 'PASS' : 'FAIL', { custom: h0, normal: hB });
  // 名前・略称・ニックネーム・色・文字色・ロゴの文字・球場名（文字の入力は window.prompt を台本で）
  const e1 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), T = () => ev('TEAM').T, NL = window.__NPB_LOGOS; const logo0 = NL.T;
    const ans = ['ピクセル・スターズ', 'ピクセル', 'ピク星', 'DD', 'ピクセルパーク']; window.prompt = () => ans.shift();
    const log = []; await ev('tedMenu')(eval(SC)([0, 1, 2, 3, 4, 4, 2, 5, 6, 9], log), N);
    const C = window.__game.state.custom; return { name: T().name, short: T().short, s1: T().s1, color: T().color, ink: T().ink, park: T().park, nick: ev('CR_NICK').T, ted: ev('npbCfg')(N).ted.T, stateCustom: { name: C.name, short: C.short, color: C.color }, mgrCustom: { name: N.mgr.custom.name, short: N.mgr.custom.short, color: N.mgr.custom.color }, logoChanged: NL.T !== logo0, logoLen: String(NL.T || '').length, menu: log[0].items, parkName: ev('parkName')(N, N.S, 'T') }; }, SC);
  rec('TED-EDIT', e1.name === 'ピクセル・スターズ' && e1.short === 'ピクセル' && e1.s1 === 'ピ' && e1.nick === 'ピク星' && e1.color === '#047857' && e1.ink === '#d4af37' && e1.park === 'ピクセルパーク' && e1.parkName === 'ピクセルパーク' && e1.ted.mark === 'DD' && e1.stateCustom.name === e1.name && e1.stateCustom.color === e1.color && e1.mgrCustom.short === e1.short && e1.logoChanged && e1.logoLen > 1000 ? 'PASS' : 'FAIL', e1);
  // カラーコードの指定：正しい値は反映、まちがった値は変えない
  const e2 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'); const ans = ['#12ab9F', 'red']; window.prompt = () => ans.shift(); const log = [];
    await ev('tedMenu')(eval(SC)([3, 12, 9], log), N); const c1 = ev('TEAM').T.color; await ev('tedMenu')(eval(SC)([3, 12, 9], log), N); return { c1, c2: ev('TEAM').T.color, info: log.filter(x => x.info).map(x => x.L.join('')) }; }, SC);
  rec('TED-COLOR-CODE', e2.c1 === '#12ab9f' && e2.c2 === '#12ab9f' && e2.info.some(s => /変更していない/.test(s)) ? 'PASS' : 'FAIL', e2);
  // 収容人数・球場の広さ（開幕前＝今季のシーズンがまだない → 今季から）
  const e3 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'); const y = ev('gmYear')(N), S0 = { y }; const cap0 = ev('bizCap')(N, S0, 'T'), hr0 = ev('parkHR')(N, S0, 'T').h; const log = [];
    await ev('tedMenu')(eval(SC)([7, 0, 8, 2, 9], log), N); return { y, cap0, hr0, cap1: ev('bizCap')(N, S0, 'T'), hr1: ev('parkHR')(N, S0, 'T').h, other: ev('bizCap')(N, S0, 'G'), info: log.filter(x => x.info).map(x => x.L.join('')) }; }, SC);
  rec('TED-PARK-NOW', e3.cap1 === 20000 && Math.abs(e3.hr1 - e3.hr0 * 1.15) < 1e-9 && e3.info.every(s => s.includes(`${e3.y}年`)) ? 'PASS' : 'FAIL', e3);
  // シーズン中に変えると翌年から（今季は前の値のまま）
  await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(A.p, 6);
  const e4 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), S = N.S, log = []; await ev('tedMenu')(eval(SC)([7, 7, 8, 1, 9], log), N);
    return { y: S.y, done: S.done, capNow: ev('bizCap')(N, S, 'T'), capNext: ev('bizCap')(N, { y: S.y + 1 }, 'T'), hrNow: ev('parkHR')(N, S, 'T').h, hrNext: ev('parkHR')(N, { y: S.y + 1 }, 'T').h, base: ev('parkBase')('T'), info: log.filter(x => x.info).map(x => x.L.join('')), ted: ev('npbCfg')(N).ted.T }; }, SC);
  rec('TED-PARK-NEXT', e4.done > 0 && e4.capNow === 20000 && e4.capNext === 50000 && Math.abs(e4.hrNow - e4.base * 1.15) < 1e-9 && Math.abs(e4.hrNext - e4.base * 0.85) < 1e-9 && e4.info.every(s => s.includes(`${e4.y + 1}年`)) ? 'PASS' : 'FAIL', e4);
  if (dir) { await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('tedMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/tedit_menu.png` });
    await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); await A.p.waitForTimeout(900); await A.p.screenshot({ path: `${dir}/tedit_home.png` }); }
  // セーブと読み込み：編集した名前・色・ロゴ・球場が残る
  const json = await A.p.evaluate(() => JSON.stringify(window.__game.state));
  const C = await boot(file, { seed: 183 });
  const e5 = await C.p.evaluate(async (j) => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); await new Promise(r => setTimeout(r, 600)); const ev = window.__tmEval, N = ev('CUR_N'), T = ev('TEAM').T;
    const lg = ev('kmMetaLogo')({ color: T.color, ink: T.ink, mark: 'DD' }); return { name: T.name, short: T.short, color: T.color, ink: T.ink, park: T.park, nick: ev('CR_NICK').T, logoSame: window.__NPB_LOGOS.T === lg, capNow: ev('bizCap')(N, N.S, 'T'), capNext: ev('bizCap')(N, { y: N.S.y + 1 }, 'T') }; }, json);
  rec('TED-SAVE', e5.name === 'ピクセル・スターズ' && e5.short === 'ピクセル' && e5.color === '#12ab9f' && e5.ink === '#d4af37' && e5.park === 'ピクセルパーク' && e5.nick === 'ピク星' && e5.logoSame && e5.capNow === 20000 && e5.capNext === 50000 ? 'PASS' : 'FAIL', e5);
  rec('PAGE-ERR', A.errs.length + B.errs.length + C.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(B.errs, C.errs).slice(0, 3));
  process.exit(0);
})();
