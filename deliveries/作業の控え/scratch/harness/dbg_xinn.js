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
  // ---- 1. 既定（設定なし）は 12回まで。前の版と同じ結果（同じ種で同じ試合） ----
  { const A = mk(hd); A.loadSave(save); A.ev('(SB_BAL.on = false, 1)'); const a = A.ev(SIM(360, 'null', null, 4242)); const B = mk(hdOld); B.loadSave(save); const b = B.ev(SIM(360, 'null', null, 4242).replace(/ctx\.xInnFix !== \(null \|\| 12\)/, 'false'));
    const cfgV = A.ev(`xInnVal(CUR_N)`), lab = A.ev(`xInnLabel(CUR_N)`); const same = JSON.stringify({ ...a, errs: 0 }) === JSON.stringify({ ...b, errs: 0 });
    rec('XI-DEFAULT', cfgV === 12 && a.maxInn <= 12 && Object.keys(a.tieInn).every(k => k === '12') && !a.errs.length && same, { note: '設定のないセーブ（これまでのセーブ）は「12回（既定）」。360試合：12回をこえた試合なし・引き分けはすべて12回。修正20の前のエンジンと、同じ種で回数・引き分け・勝敗の数がまったく同じ（これまでのゲームを変えない）', setting: cfgV, label: lab, now: a, before: b, same });
    process.exit(0); }
  if (0) {
    A.release && A.release(); B.release && B.release(); }
  // ---- 2. 13・15・18回：その回まで延長、決着がつかなければその回で引き分け ----
  const H = mk(hd); H.loadSave(save); const by = {};
  for (const v of [13, 15, 18]) by[v] = H.ev(SIM(900, v, null, 5000 + v));
  const okSet = v => { const o = by[v]; return o.maxInn <= v && Object.keys(o.tieInn).every(k => +k === v) && Object.keys(o.inn).some(k => +k > 12) && o.ls === o.n && !o.errs.length && o.wl === o.n - o.ties; };
  rec('XI-SET', [13, 15, 18].every(okSet), { note: '球場・リーグ設定の値（N.cfg.xinn）を13・15・18にして、それぞれ900試合：設定の回をこえた試合なし・13回以降まで続いた試合がある・引き分けはすべて設定の回・イニングのスコアの長さが試合の回と同じ・引き分け以外は勝ち投手と負け投手がつく・エラーなし', '13': by[13], '15': by[15], '18': by[18] });
  // ---- 3. 試合の途中で設定を変えても、その試合は始めたときの回数 ----
  const ch = H.ev(SIM(600, 13, 18, 777));
  rec('XI-FIX', ch.maxInn <= 13 && Object.keys(ch.tieInn).every(k => k === '13') && !ch.errs.length, { note: '13回で試合を作ったあと（1打席目のあと）に設定を18回にしても、その試合は13回まで（600試合。試合ごとに13回に戻してから始める）', res: ch });
  // ---- 4. 値の確かめ（12〜18 以外は受けつけない）・ラベル ----
  const vv = H.ev(`(() => { const N = CUR_N; const r = [11, 12, 16, 18, 19, 'x'].map(v => ({ v, r: xInnSet(N, v) })); xInnSet(N, 16); return { r, label: xInnLabel(N), val: xInnVal(N) }; })()`);
  rec('XI-VALID', vv.r.filter(x => x.r.ok).map(x => x.v).join(',') === '12,16,18' && vv.label === '16回' && vv.val === 16, { note: '12〜18 のどれかだけ受けつける（11・19・文字は理由つきで断る）', ...vv });
  // ---- 5. 本物のシーズン進行：15回にして自分の試合を20試合進める（ヘッドレスの命令） → 自分の試合の記録・全試合の回が15回まで ----
  { const f = path.join(wdir, 's15.json'); const G = mk(hd); G.loadSave(save); G.ev(`xInnSet(CUR_N, 15)`); const N0 = G._N(), n0 = (N0.S.log || []).length;
    const r = await G.run({ command: 'advanceGames', args: { n: 20 } }); const N = G._N(), L = (N.S.log || []).slice(n0).filter(e => e && e.k === 'R');
    const ext = L.filter(e => e.inn > 9), mx = Math.max(0, ...L.map(e => num(e.inn))); G.exportSave(f);
    const G2 = mk(hd); G2.loadSave(f); const kept = G2.ev(`xInnVal(CUR_N)`);
    rec('XI-SEASON', r.ok !== false && L.length > 0 && mx <= 15 && kept === 15, { note: '設定を15回にして、ヘッドレスで自分の試合を20試合進める（その間の他球団の試合も） → 自分の球団の試合の記録はどれも15回まで。セーブして読みこみ直しても設定は15回のまま', games: L.length, extraGames: ext.map(e => ({ inn: e.inn, s: e.s })), maxInn: mx, settingAfterLoad: kept }); }
  function num(x) { return Number(x) || 0; }
  // ---- 6. AI用コマンド：init --extra-innings・manage --extra-innings・status の設定 ----
  { const CLI = path.join(path.resolve(hd), 'ai-manager.mjs'), f = path.join(wdir, 'adc.json'); for (const s of ['', '.manifest.json']) fs.rmSync(f + s, { force: true });
    const run = (...a) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=4000', CLI, ...a, '--save', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, raw: String(r.stdout).slice(0, 300), err: String(r.stderr).slice(-300) }; } };
    const i = run('init', '--team', 'T', '--year', '1995', '--extra-innings', '14'), s1 = run('status'), m = run('manage', '--extra-innings', '17'), s2 = run('status'), bad = run('manage', '--extra-innings', '20');
    rec('XI-ADC', i.ok && s1.status.settings.extraInnings === 14 && m.ok && s2.status.settings.extraInnings === 17 && bad.ok === false && /12〜18/.test(JSON.stringify(bad)), { note: 'AI用コマンド：init --extra-innings 14 → status の settings.extraInnings 14 → manage --extra-innings 17 → 17。20 は断る', init: i.ok, s1: s1.status && s1.status.settings, manage: m.applied || m, s2: s2.status && s2.status.settings.extraInnings, bad: bad.error || bad }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
