// BASEBALL PHYSICS 1.0 — P2（shadow）：ヘッドレスの命令・モードの切りかえ・セーブ・古いセーブ・知らないモード・読むだけの命令の試験
// node bp2_api.js <headless(new)> <headless(old: O57d)> <out.json>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, odir, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const { DotHeadless: DOld } = require(path.resolve(odir) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
const full = H => hash(JSON.stringify(H.G.state)) + ':' + H._rngState() + ':' + (H.w.__detGet ? H.w.__detGet() : '');
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 700)}`); };
const tmp = path.resolve(path.dirname(outF), 'bp2_api_tmp'); fs.mkdirSync(tmp, { recursive: true });
const SEED = 41, CFG = { team: 'T' };
const mk = async (C = DotHeadless, seed = SEED) => { const H = new C({ seed, quiet: true }); const r = await H.run({ command: 'newSeason', args: CFG }); if (!r.ok) throw new Error('newSeason'); return H; };
const adv = async (H, n) => { const r = await H.run({ command: 'advanceGames', args: { n } }); if (!r.ok) throw new Error('advance ' + JSON.stringify(r.error)); return r; };
(async () => {
  // A1 既定は legacy
  { const H = await mk(); const s = await H.run({ command: 'getPhysicsStatus' }); const B = H.ev('BP2');
    T('BP2-A01', '新しいペナントは legacy：セーブに物理の項目がない・包んでいない（もとの関数のまま）・記録しない', s.ok && s.mode === 'legacy' && s.inSave === false && s.recording === false && !B.installed() && !('bpMode' in H._N()), { mode: s.mode, inSave: s.inSave, recording: s.recording, installed: B.installed() });
  // A2 断る
    const f0 = full(H);
    const a = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }), b = await H.run({ command: 'setPhysicsMode', args: { mode: 'xyz' } }), c = await H.run({ command: 'setPhysicsMode', args: {} });
    T('BP2-A02', 'physics-v1（まだ作っていない）は NOT_SUPPORTED、知らないモード・モードなしは BAD_ARGS で断り、状態・乱数・時計が1つも変わらない', !a.ok && a.error.code === 'NOT_SUPPORTED' && !b.ok && b.error.code === 'BAD_ARGS' && !c.ok && c.error.code === 'BAD_ARGS' && full(H) === f0 && !B.installed(), { a: a.error, b: b.error.code, c: c.error.code, same: full(H) === f0 });
  // A3 読むだけの命令
    await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); await adv(H, 2);
    const f1 = full(H), lg1 = hash(JSON.stringify(B.log({ limit: 1000 }))); const outs = [];
    for (let i = 0; i < 3; i++) for (const cmd of [['getPhysicsStatus'], ['getPhysicsSummary'], ['getContactLog', { limit: 5, onlyDiff: true }], ['getPhysicsCoverage']]) { const r = await H.run({ command: cmd[0], args: cmd[1] || {} }); outs.push(r.ok); }
    T('BP2-A03', '読むだけの命令（getPhysicsStatus・getPhysicsSummary・getContactLog・getPhysicsCoverage）を3回ずつ：セーブの状態・乱数・時計・物理の記録が変わらない', outs.every(Boolean) && full(H) === f1 && hash(JSON.stringify(B.log({ limit: 1000 }))) === lg1, { calls: outs.length, same: full(H) === f1 });
  // A4 記録のしぼりこみ
    const all = await H.run({ command: 'getContactLog', args: { limit: 1000 } }), od = await H.run({ command: 'getContactLog', args: { limit: 1000, onlyDiff: true } }), l0 = await H.run({ command: 'getContactLog', args: { limit: 0 } }), lb = await H.run({ command: 'getContactLog', args: { limit: 99999 } });
    const bid = all.items[0] && all.items[0].bat, bt = await H.run({ command: 'getContactLog', args: { limit: 1000, batter: bid } }), off = await H.run({ command: 'getContactLog', args: { limit: 3, offset: 2 } });
    T('BP2-A04', '記録の読み方：onlyDiff は全体の一部（野手が要る「未評価」だけの打球を除く）、batter で打者をしぼる、limit は1〜1000に丸める、offset で続きを読む', od.total <= all.total && od.items.every(r => r.diff.some(x => !x.includes('（P3'))) && bt.items.length > 0 && bt.items.every(r => r.bat === bid) && l0.items.length === 1 && lb.items.length === Math.min(1000, lb.total) && off.items[0].i === all.items[2].i, { total: all.total, onlyDiff: od.total, batter: [bid, bt.total], limit0: l0.items.length, limitBig: lb.items.length });
  // A5 カバレッジ
    const cv = await H.run({ command: 'getPhysicsCoverage' });
    T('BP2-A05', 'まだできていないこと（ファウル・バント・野手・ブラウザの画面）を getPhysicsCoverage がはっきり返す。打球の生成の係数は仮の値と書く', cv.ok && cv.shadow.length >= 6 && ['foul', 'bunt', 'fielder', 'browser'].every(k => cv.shadow.some(x => x.k === k && /未対応/.test(x.st))) && /仮の値/.test(cv.genNote) && cv.physics != null, { shadow: cv.shadow.map(x => x.k + ':' + x.st), physicsN: Array.isArray(cv.physics) ? cv.physics.length : typeof cv.physics });
  // A6 セーブ（shadow）→読みこみ
    const fS = path.join(tmp, 'shadow.json'); await H.run({ command: 'exportSave', args: { path: fS } }); const rawS = JSON.parse(fs.readFileSync(fS, 'utf8')); const npbS = (rawS.state || rawS).npb;
    const H2 = new DotHeadless({ seed: SEED, quiet: true }); const ld = await H2.run({ command: 'loadSave', args: { path: fS } }); const s2 = await H2.run({ command: 'getPhysicsStatus' }), m2 = await H2.run({ command: 'getPhysicsSummary' });
    T('BP2-A06', 'shadow のセーブ：セーブに入るのはモードの2項目だけ（記録は入らない）。読みこむと shadow にもどり記録を始める（記録はからから始まる）', npbS.bpMode === 'shadow' && npbS.bpModeVer === 'bp-1.0-p2' && !JSON.stringify(rawS).includes('"phys"') && ld.ok && s2.mode === 'shadow' && s2.recording === true && m2.n === 0 && ld.warnings.length === 0, { bpMode: npbS.bpMode, ver: npbS.bpModeVer, loaded: ld.ok, mode: s2.mode, recording: s2.recording, n: m2.n, warnings: ld.warnings });
  // A7 legacy にもどす
    await H.run({ command: 'setPhysicsMode', args: { mode: 'legacy' } }); const s3 = await H.run({ command: 'getPhysicsStatus' });
    const fL = path.join(tmp, 'back_legacy.json'); await H.run({ command: 'exportSave', args: { path: fL } }); const npbL = (JSON.parse(fs.readFileSync(fL, 'utf8')).state || {}).npb || {};
    T('BP2-A07', 'legacy にもどす：包みを外して元の関数にもどり、セーブから物理の項目が消える', s3.mode === 'legacy' && !B.installed() && !('bpMode' in npbL) && !('bpModeVer' in npbL), { mode: s3.mode, installed: B.installed(), inSave: 'bpMode' in npbL });
  }
  // A8 途中で切りかえても結果は同じ（legacy 6日 ＝ shadow 3日→legacy 3日）
  { const X = await mk(); await adv(X, 6); const Y = await mk(); await Y.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); await adv(Y, 3); await Y.run({ command: 'setPhysicsMode', args: { mode: 'legacy' } }); await adv(Y, 3);
    T('BP2-A08', 'シーズンの途中で shadow→legacy に切りかえても、ずっと legacy のときと試合の結果・乱数・時計が同じ（同じプロセスにヘッドレスが2つあっても、shadow の時間の計測がもう1つの時計を進めない）', st(X) === st(Y) && X.w.__detGet() === Y.w.__detGet(), { x: st(X), y: st(Y), clk: [X.w.__detGet(), Y.w.__detGet()] }); }
  // A9 古いセーブ（O57d で作ったもの）
  { const O = await mk(DOld); await adv(O, 3); const fO = path.join(tmp, 'old_O57d.json'); await O.run({ command: 'exportSave', args: { path: fO } });
    const Hn = new DotHeadless({ seed: SEED, quiet: true }); const ld = await Hn.run({ command: 'loadSave', args: { path: fO } }); const s = await Hn.run({ command: 'getPhysicsStatus' });
    await adv(O, 3); await adv(Hn, 3);
    T('BP2-A09', 'O57d（物理の項目がない古い版）のセーブ：新しい版で読みこめて legacy になり、物理の警告は出ない。続けて3日進めると古い版と同じ結果', ld.ok && s.mode === 'legacy' && s.inSave === false && !ld.warnings.some(w => /物理/.test(w)) && st(O) === st(Hn), { mode: s.mode, warnings: ld.warnings, old: st(O), new: st(Hn) }); }
  // A10 知らないモードが入ったセーブ
  { const B0 = await mk(); await adv(B0, 2); const f0 = path.join(tmp, 'base.json'); await B0.run({ command: 'exportSave', args: { path: f0 } });
    const raw = JSON.parse(fs.readFileSync(f0, 'utf8')); (raw.state || raw).npb.bpMode = 'physics-v9'; const fU = path.join(tmp, 'unknown.json'); fs.writeFileSync(fU, JSON.stringify(raw));
    const Hu = new DotHeadless({ seed: SEED, quiet: true }); const ld = await Hu.run({ command: 'loadSave', args: { path: fU } }); const s = await Hu.run({ command: 'getPhysicsStatus' });
    const Hb = new DotHeadless({ seed: SEED, quiet: true }); await Hb.run({ command: 'loadSave', args: { path: f0 } });
    if (process.env.BP_UNKNOWN === 'stop') { // 修正版 S2（計画 U-6。走らせる前に書きかえた）：未知のモードは明示のエラーで止まり、選びなおすと再開できる
      const u0 = st(Hu); const a = await Hu.run({ command: 'advanceGames', args: { n: 3 } }); const u1 = st(Hu);
      const sm = await Hu.run({ command: 'setPhysicsMode', args: { mode: 'legacy' } }); await adv(Hu, 3); await adv(Hb, 3);
      T('BP2-A10', '知らないモード（physics-v9）が入ったセーブ（修正版 S2）：読みこめて警告（止まる・選びなおし方）、modeOk:false・記録しない・セーブの値は書きかえない。進めると明示のエラーで止まり状態は前のまま。legacy を選びなおして3日進めると、もとのセーブを3日進めた回と同じ',
        !!(ld.ok && ld.warnings.some(w => /知らない物理のモード/.test(w) && /止まる/.test(w) && /選びなおす/.test(w)) && s.modeOk === false && s.recording === false && s.decides === false && a.ok === false && a.error && a.error.code && /知らない物理のモード/.test(String(a.error.message)) && u0 === u1 && sm.ok && st(Hu) === st(Hb)),
        { warnings: ld.warnings, mode: s.mode, modeOk: s.modeOk, recording: s.recording, decides: s.decides, adv: a.ok ? 'ok' : { code: a.error && a.error.code, msg: String(a.error && a.error.message).slice(0, 160) }, unchanged: u0 === u1, reselect: sm.ok, same: st(Hu) === st(Hb) });
    } else {
    await adv(Hu, 3); await adv(Hb, 3);
    T('BP2-A10', '知らないモード（physics-v9）が入ったセーブ：読みこむときに警告を出し、記録はせず legacy と同じ結果で進む（勝手に別のモードにしない・セーブの値は書きかえない）', ld.ok && ld.warnings.some(w => /知らない物理のモード/.test(w)) && s.modeOk === false && s.recording === false && Hu._N().bpMode === 'physics-v9' && st(Hu) === st(Hb), { warnings: ld.warnings, mode: s.mode, modeOk: s.modeOk, recording: s.recording, same: st(Hu) === st(Hb) }); } }
  // A11 新しいペナントで包みが外れる（shadow のあとで newSeason）
  { const H = await mk(); await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); const B = H.ev('BP2'); const i1 = B.installed(); await H.run({ command: 'newSeason', args: CFG }); const s = await H.run({ command: 'getPhysicsStatus' });
    T('BP2-A11', 'shadow のあとで新しいペナントを始めると legacy になり、包みが外れる', i1 === true && s.mode === 'legacy' && !B.installed(), { before: i1, mode: s.mode, installed: B.installed() }); }
  // A12 書きこみの命令の取り消し（エラーで元にもどる）とモードの同期
  { const H = await mk(); await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); const B = H.ev('BP2'); await adv(H, 1); const nb = H.ev('BP2').summary().n; const r = await H.run({ command: 'setLineup', args: { order: ['no-such-player'] } }); await adv(H, 1); const na = H.ev('BP2').summary().n; const s = await H.run({ command: 'getPhysicsStatus' });
    T('BP2-A12', '書きこみの命令（打順の変更）がエラーで元にもどったあとも、モードと包みの状態が合っている（shadow のまま記録を続ける）', r.ok === false && s.mode === 'shadow' && s.recording === true && B.installed() && na > nb, { cmdOk: r.ok, err: r.error && r.error.code, rolledBack: r.stateUnchanged, mode: s.mode, installed: B.installed(), n: [nb, na] }); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
