// 修正20：延長戦のイニング数（12〜18回）の試験（ヘッドレス）
// node off_xinn.js <headlessDir（新）> <headlessDir（前：くらべる元）> <save.json（シーズン中）> <workDir> <out.json>
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const [hd, hdOld, save, wdir, outF] = process.argv.slice(2); fs.mkdirSync(wdir, { recursive: true });
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1400)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const mk = d => { const { DotHeadless } = require(path.resolve(d) + '/headless-api.js'); return new DotHeadless({ seed: 7, quiet: true }); };
/* エンジンの中で、一軍の試合（mkGameCtx・kind R）を n 試合。xi：設定、chg：始めたあとに設定を変える値 */
const SIM = (n, xi, chg, seed) => `(() => { const N = CUR_N, S = N.S; if (${xi} === null) delete npbCfg(N).xinn; else npbCfg(N).xinn = ${xi}; const T = TEAMS.map(t => t.id), out = { n: 0, inn: {}, ties: 0, tieInn: {}, over: 0, maxInn: 0, wl: 0, errs: [], ls: 0, pit: 0 };
  baseballRandom = sRand(${seed}); for (let i = 0; i < ${n}; i++) { const h = T[i % 12], a = T[(i * 5 + 1 + Math.floor(i / 12)) % 12] === h ? T[(i + 6) % 12] : T[(i * 5 + 1 + Math.floor(i / 12)) % 12];
    ${chg === null ? '' : `npbCfg(N).xinn = ${xi};`} /* 試合ごとに元の設定に戻してから始め、始めたあとに変える */
    try { const ctx = mkGameCtx(N, S, h, a, 'R', S.curMd || 40, 3000 + i), dh = TEAM[h].lg === 'P'; const it = simGameGen(ctx, prepTeam(ctx, h, dh), prepTeam(ctx, a, dh)); let r = it.next(); ${chg === null ? '' : `npbCfg(N).xinn = ${chg};`} while (!r.done) r = it.next(null); const res = r.value;
      out.n++; out.inn[res.inn] = (out.inn[res.inn] || 0) + 1; out.maxInn = Math.max(out.maxInn, res.inn); if (res.hs === res.as) { out.ties++; out.tieInn[res.inn] = (out.tieInn[res.inn] || 0) + 1; } else if (res.w && res.l) out.wl++;
      if (res.ls[0].length === res.inn && res.ls[1].length === res.inn) out.ls++; if (ctx.xInnFix !== (${xi} || 12)) out.errs.push('fix:' + ctx.xInnFix); } catch (e) { out.errs.push(String(e && e.stack || e).slice(0, 200)); } }
  if (${chg} !== null) npbCfg(N).xinn = ${xi}; return out; })()`;
(async () => {
  const H = mk(hd); H.loadSave(save);
  // ---- 3. 試合の途中で設定を変えても、その試合は始めたときの回数 ----
  const ch = H.ev(SIM(600, 13, 18, 777));
  rec('XI-FIX', ch.maxInn <= 13 && Object.keys(ch.tieInn).every(k => k === '13') && !ch.errs.length, { note: '13回で試合を作ったあと（1打席目のあと）に設定を18回にしても、その試合は13回まで（600試合。試合ごとに13回に戻してから始める）', res: ch });
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
