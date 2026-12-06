// BASEBALL PHYSICS 1.0 — P4：前の版（P3-2）のセーブを P4 の版で読む（セーブ互換性）
// node bp5_save.js <headless(P4)> <headless(P3-2: 納品87の版)> <outDir>
// ・legacy・shadow のセーブ：そのまま読めて、そのまま進む（モードも版もそのまま。shadow は shadow の版のまま）
// ・physics-v1 のセーブ（モデルの版 bp-1.0-p3-2）：読みこむときに警告、状態は「版がちがう」（物理で決めない）。進めるとエラーで止まり、
//   状態は命令の前のまま（黙って P4 の版で進めない・黙って旧方式にもどさない）。physics-v1 を選びなおすと P4 の版になり、進められる
// ・どの場合も、選手・成績・日付などのゲームのデータは、前の版で同じセーブを読みこんだときと同じ（モードの欄のほかは変わらない）
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hNew, hOld, outDir] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hNew) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hOld) + '/headless-api.js');
fs.mkdirSync(outDir, { recursive: true });
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1500)}`); };
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const dataHash = H => { const st = JSON.parse(JSON.stringify(H.G.state)); if (st.npb) { delete st.npb.bpMode; delete st.npb.bpModeVer; } return hash(JSON.stringify(st)); };
(async () => {
  for (const mode of ['legacy', 'shadow', 'physics-v1']) {
    try {
      const O = new DO({ seed: 41, quiet: true }); await O.run({ command: 'newSeason', args: { team: 'T' } });
      if (mode !== 'legacy') { const r = await O.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error('old setPhysicsMode ' + JSON.stringify(r.error)); }
      await O.run({ command: 'advanceGames', args: { n: 2 } });
      const so = await O.run({ command: 'getPhysicsStatus' });
      const f = path.join(outDir, `old_${mode}.json`); const e = await O.run({ command: 'exportSave', args: { path: f } }); if (!e.ok) throw new Error('exportSave');
      // くらべる相手：前の版のエンジンで同じセーブを読みこんだ状態（読みこむときに足される空の欄があるので、書き出す前の状態ではなく読みこんだ状態とくらべる）
      const O2 = new DO({ seed: 41, quiet: true }); await O2.run({ command: 'loadSave', args: { path: f } }); const h0 = dataHash(O2);
      const H = new DN({ seed: 41, quiet: true }); const l = await H.run({ command: 'loadSave', args: { path: f } });
      const s1 = await H.run({ command: 'getPhysicsStatus' }), h1 = dataHash(H);
      if (mode !== 'physics-v1') {
        const a = await H.run({ command: 'advanceGames', args: { n: 1 } }); const s2 = await H.run({ command: 'getPhysicsStatus' });
        T('BP5-SAVE-' + mode, `前の版（${so.commitModel || so.model}）の ${mode} のセーブ：読める・ゲームのデータが同じ・モードと版がそのまま・進められる`,
          l.ok && h0 === h1 && s1.mode === mode && s1.modeOk && s1.saveVer === so.saveVer && a.ok && s2.mode === mode, { load: l.ok, warnings: l.warnings, dataSame: h0 === h1, before: { mode: so.mode, ver: so.saveVer }, after: { mode: s1.mode, ok: s1.modeOk, ver: s1.saveVer }, adv: a.ok });
      } else {
        const f0 = hash(JSON.stringify(H.G.state)) + ':' + H._rngState();
        const a = await H.run({ command: 'advanceGames', args: { n: 1 } }); const back = hash(JSON.stringify(H.G.state)) + ':' + H._rngState() === f0 && H._N().bpModeVer === so.saveVer;
        const re = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); const s2 = await H.run({ command: 'getPhysicsStatus' }); const a2 = await H.run({ command: 'advanceGames', args: { n: 1 } });
        const sum = await H.run({ command: 'getPhysicsSummary' });
        T('BP5-SAVE-physics-v1', `前の版（${so.saveVer}）の physics-v1 のセーブ：読める・ゲームのデータが同じ・警告を出し「版がちがう」（物理で決めない）・進めるとエラーで止まり状態は前のまま（セーブの版も書きかえない）・physics-v1 を選びなおすと P4 の版（${s2.saveVer}）で進められる`,
          l.ok && h0 === h1 && (l.warnings || []).some(w => /physics-v1 のモデルの版/.test(w)) && s1.mode === 'physics-v1' && s1.modeOk === false && s1.decides === false && a.ok === false && a.stateUnchanged === true && back && re.ok && s2.modeOk && s2.saveVer === (H._act(), H.ev('BP4_VER.model')) /* P6.1（r96）：physics-v1 のセーブの版は反映の版 BP4_VER（bp-1.1）。P6 までは軌道の核の版 BP_VER と同じ値だったので BP_VER で比べていた（P6.1 は軌道の核を変えていないので BP_VER は bp-1.0-p6 のまま） */ && a2.ok && sum.commit && sum.commit.decided > 0 && sum.commit.errors === 0,
          { load: l.ok, warnings: l.warnings, dataSame: h0 === h1, status: { mode: s1.mode, ok: s1.modeOk, decides: s1.decides, ver: s1.saveVer }, adv: { ok: a.ok, err: JSON.stringify(a.error || null).slice(0, 200), stateUnchanged: a.stateUnchanged, back }, reselect: { ok: re.ok, ver: s2.saveVer, adv: a2.ok, decided: sum.commit && sum.commit.decided, errors: sum.commit && sum.commit.errors } });
      }
    } catch (e) { T('BP5-SAVE-' + mode, '例外', false, String(e && e.stack || e)); }
  }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(path.join(outDir, 'bp5_save.json'), JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERR ' + e.stack); process.exit(2); });
