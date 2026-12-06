// BASEBALL PHYSICS 1.0 — P5（追加プレー：対応済みルールを個別に解放）の試験
// node bp6_extras.js <headless(P5)> <headless(P4：納品88の版)> <outDir>
// A：extras の命令・セーブ（BP6-02）。C：帰塁の固定入力（BP-087〜090）。D：バントの固定入力（BP-097・098・送りバント・スクイズ・セーフティ）。
// E：記録の規則（9.08(a)）の分類。F：本物の選手・チームでバントの反映を通す（スクイズ・セーフティは自動の試合ではまず出ないので、ここで通す）。
// 固定入力の打球は、この試験のために作った値（実在の選手の記録ではない）。
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hNew, hOld, outDir] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hNew) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hOld) + '/headless-api.js');
fs.mkdirSync(outDir, { recursive: true });
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1600)}`); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const dataHash = H => { const st = JSON.parse(JSON.stringify(H.G.state)); if (st.npb) { delete st.npb.bpMode; delete st.npb.bpModeVer; delete st.npb.bpExtras; } return hash(JSON.stringify(st)); };
const fullHash = H => hash(JSON.stringify(H.G.state));
(async () => {
  // ================= A：extras の命令・セーブ =================
  try {
    const H = new DN({ seed: 41, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
    const h0 = fullHash(H);
    const a1 = await H.run({ command: 'setPhysicsMode', args: { mode: 'legacy', extras: ['bunt'] } });
    const a2 = await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow', extras: ['doubleoff'] } });
    const a3 = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1', extras: ['foo'] } });
    const a3b = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1', extras: 'bunt' } }); // 文字列（区切り）でもよい
    const h1 = fullHash(H); const s1 = await H.run({ command: 'getPhysicsStatus' });
    // a3b は通る（文字列の 'bunt'）。そのあと状態をもどす
    T('BP6-02a', 'extras は physics-v1 のときだけ：legacy・shadow で extras を渡すと断る（BAD_ARGS）。知らない名前も断る。断ったときは何も変えない', !a1.ok && a1.error.code === 'BAD_ARGS' && !a2.ok && a2.error.code === 'BAD_ARGS' && !a3.ok && a3.error.code === 'BAD_ARGS',
      { legacy: a1.ok ? 'ok' : a1.error, shadow: a2.ok ? 'ok' : a2.error, unknown: a3.ok ? 'ok' : a3.error });
    T('BP6-02a2', '文字列の extras（"bunt"）も受けつける・状態の変化は extras とモードだけ', a3b.ok && s1.mode === 'physics-v1' && JSON.stringify(s1.extras) === '["bunt"]', { a3b: a3b.ok ? a3b.extras : a3b.error, status: { mode: s1.mode, extras: s1.extras } });
    await H.run({ command: 'setPhysicsMode', args: { mode: 'legacy' } });
    const s2 = await H.run({ command: 'getPhysicsStatus' }); const N2 = H._N();
    T('BP6-02b', 'legacy にもどすと extras も消える（セーブに bpExtras が残らない）・状態は最初と同じ', s2.mode === 'legacy' && N2.bpExtras === undefined && N2.bpMode === undefined && fullHash(H) === h0, { status: { mode: s2.mode, extras: s2.extras }, bpExtras: N2.bpExtras, sameAsStart: fullHash(H) === h0 });
    const a4 = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1', extras: ['doubleoff', 'bunt', 'bunt'] } });
    const a5 = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); // extras を渡さない：そのまま
    const s5 = await H.run({ command: 'getPhysicsStatus' });
    T('BP6-02c', 'physics-v1 で extras を選ぶ：決まった順・重複なし（["bunt","doubleoff"]）・N.bpExtras に入る。extras を渡さずに physics-v1 を選びなおしても消えない', a4.ok && JSON.stringify(a4.extras) === '["bunt","doubleoff"]' && a5.ok && JSON.stringify(s5.extras) === '["bunt","doubleoff"]' && JSON.stringify(H._N().bpExtras) === '["bunt","doubleoff"]' && s5.extrasModel === 'bp-1.0-p5' && s5.commitModel === 'bp-1.0-p4',
      { a4: a4.ok ? a4.extras : a4.error, status: { extras: s5.extras, extrasModel: s5.extrasModel, commitModel: s5.commitModel, saveVer: s5.saveVer } });
    const adv = await H.run({ command: 'advanceGames', args: { n: 1 } });
    const f = path.join(outDir, 'p5_extras.json'); const ex = await H.run({ command: 'exportSave', args: { path: f } });
    const H2 = new DN({ seed: 41, quiet: true }); const l = await H2.run({ command: 'loadSave', args: { path: f } }); const s6 = await H2.run({ command: 'getPhysicsStatus' });
    const adv2 = await H2.run({ command: 'advanceGames', args: { n: 1 } }); const sum2 = await H2.run({ command: 'getPhysicsSummary' });
    T('BP6-02d', 'セーブに extras が入り、読みこむと戻る（モード・版・extras）。そのまま進められる（物理のバント・帰塁が動く）', adv.ok && ex.ok && l.ok && s6.mode === 'physics-v1' && s6.modeOk && JSON.stringify(s6.extras) === '["bunt","doubleoff"]' && adv2.ok && sum2.extras && JSON.stringify(sum2.extras.extras) === '["bunt","doubleoff"]' && sum2.extras.doubleoff.n > 0,
      { adv: adv.ok, save: ex.ok, load: l.ok, status: { mode: s6.mode, ok: s6.modeOk, extras: s6.extras, ver: s6.saveVer }, adv2: adv2.ok ? 'ok' : adv2.error, extrasSum: sum2.extras && { extras: sum2.extras.extras, bunt: sum2.extras.bunt.n, doubleoff: sum2.extras.doubleoff } });
    // セーブの extras がおかしい（知らない名前）：読める・状態は「おかしい」・進めるとエラーで止まり、状態は命令の前のまま（黙って外さない）
    const raw = JSON.parse(fs.readFileSync(f, 'utf8')); const npb = (raw.state || raw).npb; npb.bpExtras = ['bunt', 'steal_x']; const fb = path.join(outDir, 'p5_bad.json'); fs.writeFileSync(fb, JSON.stringify(raw));
    const H3 = new DN({ seed: 41, quiet: true }); const l3 = await H3.run({ command: 'loadSave', args: { path: fb } }); const s7 = await H3.run({ command: 'getPhysicsStatus' }); const hb = fullHash(H3);
    const adv3 = await H3.run({ command: 'advanceGames', args: { n: 1 } }); const ha = fullHash(H3);
    T('BP6-02e', 'セーブの extras に知らない名前：読みこめるが状態は「おかしい」（modeOk:false・理由つき）。進めるとエラー（BP3_COMMIT）で止まり、状態は命令の前と同じ（黙って外して進めない）', l3.ok && s7.modeOk === false && /steal_x/.test(String(s7.modeError)) && !adv3.ok && /BP3_COMMIT/.test(JSON.stringify(adv3.error)) && hb === ha,
      { load: l3.ok, status: { ok: s7.modeOk, err: s7.modeError }, adv: adv3.ok ? 'ok' : JSON.stringify(adv3.error).slice(0, 300), unchanged: hb === ha });
    // P4（納品88）の physics-v1 のセーブ：extras なしで、そのまま進む（P4 のセーブは P5 の版でそのまま続く）
    const O = new DO({ seed: 41, quiet: true }); await O.run({ command: 'newSeason', args: { team: 'T' } }); await O.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); await O.run({ command: 'advanceGames', args: { n: 1 } });
    const fo = path.join(outDir, 'p4_phys.json'); await O.run({ command: 'exportSave', args: { path: fo } });
    const O2 = new DO({ seed: 41, quiet: true }); await O2.run({ command: 'loadSave', args: { path: fo } }); const hO = dataHash(O2);
    const H4 = new DN({ seed: 41, quiet: true }); const l4 = await H4.run({ command: 'loadSave', args: { path: fo } }); const s8 = await H4.run({ command: 'getPhysicsStatus' }); const h4 = dataHash(H4);
    const adv4 = await H4.run({ command: 'advanceGames', args: { n: 1 } }); const adv4o = await O2.run({ command: 'advanceGames', args: { n: 1 } });
    T('BP6-02f', '納品88（P4）の physics-v1 のセーブ：P5 の版で読める・ゲームのデータが同じ・モードと版がそのまま（extras なし）・進められる。進めた結果も P4 の版と同じ（extras がないので）', l4.ok && hO === h4 && s8.mode === 'physics-v1' && s8.modeOk && s8.saveVer === 'bp-1.0-p4' && s8.extras.length === 0 && adv4.ok && adv4o.ok && dataHash(H4) === dataHash(O2),
      { load: l4.ok, dataSame: hO === h4, status: { mode: s8.mode, ok: s8.modeOk, ver: s8.saveVer, extras: s8.extras }, adv: adv4.ok, sameAfter: dataHash(H4) === dataHash(O2) });
    // 古い版（P4）の headless に extras を渡すと、知らない引数として無視される（P4 には extras がない）。P5 のセーブを P4 で読むと extras を知らずに physics-v1 で進む（前の版の限界。報告に書く）
    const O3 = new DO({ seed: 41, quiet: true }); const l5 = await O3.run({ command: 'loadSave', args: { path: f } }); const s9 = await O3.run({ command: 'getPhysicsStatus' });
    T('BP6-02g', '参考：P5 の extras つきのセーブを前の版（P4）で読むと、P4 は extras を知らないので physics-v1（extras なし）として読む（前の版の限界。新しいセーブを古い版で使うことは保証しない）', 'INFO', { load: l5.ok, mode: s9.mode, modeOk: s9.modeOk, extrasInSave: true });
  } catch (e) { T('BP6-02', '例外', false, String(e && e.stack || e)); }

  // ================= C・D・E・F：エンジンの中で =================
  const H = new DN({ seed: 11, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  const IN = H.ev(`(function(){
    const out = {};
    const D = BP.D, STD = BP.PARK_STD;
    const fld = over => { const o = {}; for (const p of BP3.POS) o[p] = { id: p, ab: {}, apt: 1 }; if (over) for (const k of Object.keys(over)) o[k] = Object.assign({ id: k, apt: 1 }, over[k]); return o; };
    const RN = (id, ab) => ({ id, ab: ab || {} });
    const inp = (name, o) => Object.assign({ geo: STD, fielders: fld(), batter: RN('B'), side: 'R', runners: [null, null, null], outs: 0, key: ['u6', name], fix: { noPerception: true } }, o || {});
    const res = (name, o) => BP3.resolve(inp(name, o));
    const grid = (vs, ths, phs, back) => { const a = []; for (const v of vs) for (const th of ths) for (const ph of phs) a.push({ v, th, ph, back }); return a; };
    const rng = (a, b, s) => { const r = []; for (let x = a; x <= b + 1e-9; x += s) r.push(+x.toFixed(3)); return r; };
    const ev = (r, type, f) => r.events.filter(e => e.type === type && (!f || f(e)));
    // ---- C：帰塁 ----
    // xp なしと xp ありで、空中で捕らなかった打球・走者のいない打球はまったく同じ（捕った内野フライは帰塁があるので「空中」に入れる）
    { let n = 0, same = 0, diffAir = 0, nAir = 0; const G = grid(rng(15, 50, 7), rng(-10, 60, 7), rng(-40, 40, 10), 0);
      for (const L of G) for (const rn of [[null, null, null], [RN('r1'), null, null], [RN('r1'), RN('r2'), RN('r3')]]) for (const outs of [0, 1]) {
        const a = res('xpcmp', { launch: L, runners: rn, outs }), b = res('xpcmp', { launch: L, runners: rn, outs, xp: { doubleoff: true } });
        const air = a.primary && a.primary.mode === 'air' && rn.some(Boolean);
        if (air) { nAir++; if (JSON.stringify(a) !== JSON.stringify(b)) diffAir++; continue; }
        n++; if (JSON.stringify(a) === JSON.stringify(b)) same++;
      }
      const off = res('xpoff', { launch: G[5], runners: [RN('r1'), null, null], outs: 1 }), offNull = res('xpoff', { launch: G[5], runners: [RN('r1'), null, null], outs: 1, xp: null }), offF = res('xpoff', { launch: G[5], runners: [RN('r1'), null, null], outs: 1, xp: { doubleoff: false } });
      out.C0 = { n, same, nAir, diffAir, offSame: JSON.stringify(off) === JSON.stringify(offNull) && JSON.stringify(off) === JSON.stringify(offF) }; }
    // BP-087：捕球時の帰塁義務とタッチアップを別に判定（一死一・三塁の飛球：三塁走者はタッチアップ、一塁走者は帰塁。帰塁の候補にタッチアップの走者は入らない）
    { const G = grid(rng(24, 46, 2), rng(10, 50, 4), rng(-40, 40, 5), 800); let n = 0, both = 0, mixed = 0, ex = null;
      for (const L of G) { const a = res('bp087', { launch: L, runners: [RN('r1'), null, RN('r3')], outs: 1, xp: { doubleoff: true } });
        if (!(a.primary && a.primary.mode === 'air' && a.outs.some(o => o.who === 'B' && o.how === 'fly'))) continue; n++;
        const tagged = new Set(a.events.filter(e => (e.type === 'run' || e.type === 'arrive' || (e.type === 'out' && e.how !== 'retouch')) && e.who && e.who !== 'B').map(e => e.who));
        const rets = (a.log.returns || []).map(r => r.who);
        if (rets.some(w => tagged.has(w))) mixed++;
        if (tagged.has('R3') && rets.includes('R1')) { both++; if (!ex) ex = { L, code: a.code, returns: a.log.returns, retThrow: a.log.retThrow || null, outs: a.outs, runs: a.runs.map(x => x.who), bases: a.basesWho, notes: a.notes }; } }
      out.C1 = { n, both, mixed, ex }; }
    // 一死一塁・ライナー：飛び出した走者の帰塁（一塁手のライナーは塁を踏んで併殺になりやすい）。doubleoff なしでは帰塁のプレーなし
    { const G = grid(rng(28, 46, 2), rng(4, 24, 2), rng(-40, 40, 2), 0); let hitOut = null, hitSafe = null; const st = { liner: 0, ret: 0, thr: 0, out: 0, offRet: 0 };
      for (const L of G) { const a = res('ld', { launch: L, runners: [RN('r1'), null, null], outs: 1, xp: { doubleoff: true } });
        if (!(a.primary && a.primary.mode === 'air' && /^liner/.test(a.log.catchMode || '') && ['P', '1B', '2B', 'SS', '3B'].includes(a.primary.pos))) continue; st.liner++;
        if (a.log.returns) st.ret++; if (a.log.retThrow) st.thr++;
        const ro = a.outs.find(x => x.how === 'retouch'); if (ro) st.out++;
        if (ro && !hitOut) hitOut = { L, a }; if (!ro && a.log.returns && !hitSafe) hitSafe = { L, a }; }
      const pick = x => x && { L: x.L, code: x.a.code, prim: x.a.primary.pos, catchMode: x.a.log.catchMode, returns: x.a.log.returns, retThrow: x.a.log.retThrow || null, outs: x.a.outs, bases: x.a.basesWho, dp: !!x.a.flags.dp, doubleOff: !!x.a.flags.doubleOff, credits: x.a.credits, inningOver: x.a.inningOver };
      const chk = x => { if (!x) return null; const a = x.a, R1 = a.log.returns.find(r => r.who === 'R1'), ro = a.outs.find(o => o.how === 'retouch'); const off = res('ld', { launch: x.L, runners: [RN('r1'), null, null], outs: 1 });
        return { r1pos: R1 && R1.pos, retouchBeforeReturn: ro ? ro.t < Math.round(R1.tRet * 1000) : null, notForce: ro ? !a.events.find(e => e.type === 'out' && e.how === 'retouch' && e.force) : null, offNoReturn: !off.log.returns && !off.outs.some(o => o.how === 'retouch') && off.basesWho[0] === 'R1', det: JSON.stringify(res('ld', { launch: x.L, runners: [RN('r1'), null, null], outs: 1, xp: { doubleoff: true } })) === JSON.stringify(a) }; };
      out.C1b = { st, out: pick(hitOut), safe: pick(hitSafe), chkOut: chk(hitOut), chkSafe: chk(hitSafe) }; }
    // 深い飛球の二塁走者（タッチアップしない）：ハーフウェイから帰塁。浅い飛球の走者は塁の近く（1.5 m）までもどって待つ
    { const G = grid(rng(36, 48, 2), rng(26, 40, 2), rng(-20, 20, 5), 1500); let hit = null;
      for (const L of G) { const a = res('half', { launch: L, runners: [null, RN('r2'), null], outs: 0, xp: { doubleoff: true } });
        if (a.primary && a.primary.mode === 'air' && ['LF', 'CF', 'RF'].includes(a.primary.pos) && a.batted.carry > BP3.K.halfCarry && a.log.returns && a.log.returns.some(r => r.who === 'R2')) { hit = { L, a }; break; } }
      let pop = null; for (const L of grid([20, 24, 28], [55, 62, 70], [-20, 0, 20], 0)) { const a = res('pop', { launch: L, runners: [RN('r1'), null, null], outs: 0, xp: { doubleoff: true } }); if (a.primary && a.primary.mode === 'air' && a.log.returns && a.batted.hang > 3) { pop = { L, hang: a.batted.hang, returns: a.log.returns, outs: a.outs }; break; } }
      out.C2 = { deep: hit && { L: hit.L, carry: hit.a.batted.carry, returns: hit.a.log.returns, retThrow: hit.a.log.retThrow || null, outs: hit.a.outs, bases: hit.a.basesWho }, pop }; }
    // BP-090：二死の飛球の捕球が第三アウト：帰塁のプレーなし・得点なし・イニング終わり（doubleoff を選んでも）
    { const G = grid(rng(28, 46, 3), rng(8, 50, 6), rng(-30, 30, 10), 0); let n = 0, bad = 0, runs = 0;
      for (const L of G) { const a = res('bp090', { launch: L, runners: [RN('r1'), RN('r2'), RN('r3')], outs: 2, xp: { doubleoff: true } }); if (!(a.primary && a.primary.mode === 'air' && a.outs.some(o => o.who === 'B' && (o.how === 'fly')))) continue; n++; runs += a.runs.length; if (a.log.returns || a.outs.some(o => o.how === 'retouch') || !a.inningOver || a.runs.length) bad++; }
      out.C3 = { n, bad, runs }; }
    // 時刻のプレー：帰塁のアウトはフォースアウトではない。一死・打者の飛球のアウト（2つめ）のあと、三塁走者の生還と一塁走者の帰塁のアウト（3つめ・4.000秒）の前後 1ms（組み立てたできごとで裁定だけを試す）
    { const X = BP3._t, D = BP.D;
      const mkRun = (who, from) => ({ who, id: who, from, rk: BP3.runKin(RN(who), who === 'B', 'R'), u0: from * D, t0: 0, target: from, out: false, scored: false, isB: who === 'B' });
      const play = (tRun) => { const Q = X.queue(), o = X.newOut(['tp5'], 1); const evs = [{ t: 1.5, type: 'out', who: 'B', id: 'B', base: 0, how: 'fly' }, { t: tRun, type: 'run', who: 'R3', id: 'R3', base: 4 }, { t: 4.0, type: 'out', who: 'R1', id: 'R1', base: 1, how: 'retouch', force: false }];
        for (const e of evs) Q.push(e); const RUN = [mkRun('B', 0), mkRun('R1', 1), mkRun('R3', 3)]; RUN[0].out = true; RUN[1].out = true; RUN[2].target = 3;
        const r = X.finish(o, Q, RUN, 1, { code: 'FO', hitB: 0, flyOut: true, inPlay: true }, [null, null, null]); return { runs: r.runs.map(x => x.who), third: r.thirdOut || null, inningOver: r.inningOver, void: r.events.filter(e => e.void).map(e => e.type + ':' + e.who) }; };
      out.C4 = { before1ms: play(3.999), after1ms: play(4.001) }; }
    // ---- D：バント ----
    const BU = (type, extra) => Object.assign({ type, shift: '', bfd: 50, pfd: 50 }, extra || {});
    { const G = grid(rng(5, 15, 2), rng(-25, -2, 6), rng(-38, 38, 4), -300); const S = { n: 0, err: 0, foul: 0, dupBad: [], c1By2B: 0, c1Self1B: 0, fieldedBy1B: 0, c3BySS: 0, fieldedBy3B: 0, codes: {} };
      for (const rn of [[RN('r1'), null, null], [null, RN('r2'), null], [RN('r1'), RN('r2'), null]]) for (const L of G) {
        const a = res('bp097', { launch: L, runners: rn, outs: 0, bunt: BU('sac') }); S.n++; if (!a.ok) { S.err++; continue; } if (a.code === 'FOUL') { S.foul++; continue; } S.codes[a.code] = (S.codes[a.code] || 0) + 1;
        const prim = a.primary && a.primary.pos; const rec = ev(a, 'receive');
        for (const e of rec) { if (e.base === 1 && prim === '1B') { S.fieldedBy1B++; if (e.actor === '2B') S.c1By2B++; } if (e.base === 3 && prim === '3B') { S.fieldedBy3B++; if (e.actor === 'SS') S.c3BySS++; }
          // 同じ野手が、捕った球を自分で持って入る（自分で踏む）のでないのに、捕球と別の塁の受け手を兼ねていないか
          if (e.actor === prim && !ev(a, 'throw').every(t => t.actor !== prim)) S.dupBad.push({ L, rn: rn.map(Boolean), prim, base: e.base }); } }
      out.D1 = S; }
    // 送りバント（一塁）：良いバント → 打者アウト・走者二塁。スクイズとくらべる・セーフティとくらべる
    { const L = { v: 9, th: -12, ph: 24, back: -300 }; const sac = res('dsac', { launch: L, runners: [RN('r1'), null, null], outs: 0, bunt: BU('sac') });
      const L3 = { v: 9, th: -12, ph: -24, back: -300 };
      const sacR3 = res('dsq', { launch: L3, runners: [null, null, RN('r3')], outs: 1, bunt: BU('sac') }), sq = res('dsq', { launch: L3, runners: [null, null, RN('r3')], outs: 1, bunt: BU('squeeze') });
      const saf = res('dsaf', { launch: L, runners: [null, null, null], outs: 0, bunt: BU('safety') }), sacE = res('dsaf', { launch: L, runners: [null, null, null], outs: 0, bunt: BU('sac') });
      const arr1 = r => { const e = r.events.find(x => x.type === 'arrive' && x.who === 'B' && x.base === 1); return e ? e.t : null; };
      const sqRun = sq.events.find(e => (e.type === 'run' || e.type === 'out') && e.who === 'R3');
      // スクイズの小飛球：三塁走者は走っているので、帰塁が間に合わないことが多い
      let pop = null; for (const v of [8, 9, 10, 11]) for (const th of [40, 48, 55]) for (const ph of [-15, -5, 5, 15]) { const a = res('dsqpop', { launch: { v, th, ph, back: 1500 }, runners: [null, null, RN('r3')], outs: 0, bunt: BU('squeeze') }); if (a.primary && a.primary.mode === 'air' && a.code !== 'FOUL' && a.log.returns) { pop = { L: { v, th, ph }, code: a.code, returns: a.log.returns, outs: a.outs, bases: a.basesWho }; break; } if (pop) break; }
      out.D2 = { sac: { code: sac.code, outs: sac.outs, bases: sac.basesWho, prim: sac.primary && sac.primary.pos, pick: sac.log.decision && sac.log.decision.pick, roles: sac.roles },
        sacR3: { code: sacR3.code, bases: sacR3.basesWho, runs: sacR3.runs.map(x => x.who), outs: sacR3.outs }, sq: { code: sq.code, bases: sq.basesWho, runs: sq.runs.map(x => x.who), outs: sq.outs, r3ev: sqRun || null },
        safety: (() => { let n = 0, earlier = 0, ex = null, safeS = 0, safeB = 0, nAll = 0; for (const v of [5, 6, 7, 8]) for (const th of [-20, -12, -5]) for (const ph of [-38, -30, -20, -10, 10, 20, 30, 38]) { const L2 = { v, th, ph, back: -300 };
            const s1 = res('dsaf2', { launch: L2, runners: [null, null, null], outs: 0, bunt: BU('safety') }), s2 = res('dsaf2', { launch: L2, runners: [null, null, null], outs: 0, bunt: BU('sac') }); if (s1.code === 'FOUL' || s2.code === 'FOUL') continue; nAll++;
            if (s1.basesWho[0] === 'B') safeS++; if (s2.basesWho[0] === 'B') safeB++;
            const a1 = arr1(s1), a2 = arr1(s2); if (a1 == null || a2 == null) continue; n++; if (a1 < a2) earlier++; if (!ex) ex = { L: L2, safety: a1, sac: a2 }; }
          const rk = BP3.runKin(RN('B'), true, 'R'), mkB = () => ({ who: 'B', isB: true, from: 0, rk, u0: 0, t0: rk.react, target: 1 });
          const bS = mkB(), bC = mkB(); bp5BuntRunners([bS], BU('safety'), 0); bp5BuntRunners([bC], BU('sac'), 0);
          return { n, earlier, ex, nAll, safeSafety: safeS, safeSac: safeB, t0Safety: +bS.t0.toFixed(3), t0Sac: +bC.t0.toFixed(3), react: +rk.react.toFixed(3) }; })(), pop };
      // 前進守備の位置（送りバント）・投手の位置
      const al = BP3.align({ side: 'R', runners: [RN('r1'), null, null], outs: 0 }); const al2 = Object.assign({}, al); bp5BuntAlign(al2, BU('sac'), [RN('r1'), null, null], 0);
      out.D3 = { std: { P: al.P, '1B': al['1B'], '3B': al['3B'], '2B': al['2B'], SS: al.SS }, bunt: { P: al2.P, '1B': al2['1B'], '3B': al2['3B'], '2B': al2['2B'], SS: al2.SS, c1: al2.__c1, c2: al2.__c2, c3: al2.__c3 } };
    }
    // ---- E：記録の規則（9.08(a)）：bp5Apply に作った解決を渡して分類と成績を見る（プレーの中身は作り物） ----
    { const mk = (name, type, outs0, rn, res0, opt) => {
        const lines = {}, bl = id => lines[id] || (lines[id] = { pa: 0, ab: 0, h: 0, d: 0, t: 0, hr: 0, rbi: 0, r: 0, sh: 0, sf: 0, dp: 0, ifh: 0, oob: 0 });
        const bases = rn.map((id, i) => id ? { id, resp: 'P0', er: true } : null), runner = { id: 'B', resp: 'P0', er: true }, F = { err: 0, T: {} }, Bt = { runs: 0, hits: 0 }, L = bl('B'), PL = { h: 0, outs: 0 };
        let outs = outs0; const scored = [];
        const o = { ctx: {}, F, Bt, bid: 'B', L, PL, bases, runner, getOuts: () => outs, setOuts: v => { outs = v; }, scoreRun: (bt, f, r, rbi) => { bt.runs++; scored.push([r.id, rbi]); if (rbi) bl(rbi).rbi++; }, bl };
        const res = Object.assign({ ok: true, outs0, inRunners: rn.map(x => x || null), batterId: 'B', outs: [], runs: [], outsAdded: 0, basesWho: [null, null, null], flags: {}, credits: { PO: [], A: [], E: [], DP: [], TE: [] }, primary: { pos: 'P' }, log: { decision: { pick: 1 } }, code: 'GO' }, res0);
        res.outsAdded = res.outs.length;
        let z = null, err = null; try { z = bp5Apply(o, res, type, outs0); } catch (e) { err = String(e.message || e); }
        return { name, err, kind: z && z.kind, c: z && z.c, code: z && z.code, spl: z && z.spl, L: { ab: L.ab, sh: L.sh, h: L.h, ifh: L.ifh, dp: L.dp, rbi: L.rbi }, er: runner.er, Ferr: F.err, outs, bases: bases.map(x => x && x.id), scored };
      };
      const O = (who, base, t, how) => ({ who, base, t, how: how || 'force' }), Rn = (who, t, rbi) => ({ who, t, rbi: rbi !== false });
      out.E = [
        mk('sh', 'sac', 0, ['r1', null, null], { outs: [O('B', 1, 3500)], basesWho: [null, 'R1', null] }),
        mk('sh_e', 'sac', 0, ['r1', null, null], { code: 'ROE', basesWho: ['B', 'R1', null], flags: { err: true }, credits: { PO: [], A: [], E: ['3B'], DP: [], TE: [] } }),
        mk('sh_fc', 'sac', 0, ['r1', null, null], { code: '1B', basesWho: ['B', 'R1', null], log: { decision: { pick: 2 } } }),
        mk('fc', 'sac', 0, ['r1', null, null], { code: 'FC', outs: [O('R1', 2, 3300)], basesWho: ['B', null, null], log: { decision: { pick: 2 } } }),
        mk('pop', 'sac', 0, ['r1', null, null], { code: 'FO', outs: [O('B', 0, 1800, 'fly')], basesWho: ['R1', null, null], primary: { pos: 'C' } }),
        mk('dp', 'sac', 0, ['r1', null, null], { code: 'GO', outs: [O('R1', 2, 3000), O('B', 1, 4100)], basesWho: [null, null, null], log: { decision: { pick: 2 } }, flags: { dp: true } }),
        mk('hit', 'sac', 0, ['r1', null, null], { code: '1B', basesWho: ['B', 'R1', null], flags: { inf: true }, log: { decision: { pick: 1 } } }),
        mk('safety_out', 'safety', 0, ['r1', null, null], { outs: [O('B', 1, 3600)], basesWho: [null, 'R1', null] }),
        mk('sac_2out', 'sac', 2, ['r1', null, null], { outs: [O('B', 1, 3600)], basesWho: [null, null, null] }),
        mk('sq_sh', 'squeeze', 1, [null, null, 'r3'], { outs: [O('B', 1, 3800)], runs: [Rn('R3', 3100)], basesWho: [null, null, null] }),
        mk('sq_fc', 'squeeze', 0, [null, null, 'r3'], { code: 'FC', outs: [O('R3', 4, 2900, 'tag')], basesWho: ['B', null, null], log: { decision: { pick: 4 } } }),
        mk('roe', 'safety', 0, [null, null, null], { code: 'ROE', basesWho: ['B', null, null], flags: { err: true }, credits: { PO: [], A: [], E: ['P'], DP: [], TE: [] } }),
        mk('bad_runner', 'sac', 0, ['r1', null, null], { inRunners: ['zz', null, null], outs: [O('B', 1, 3500)], basesWho: [null, 'R1', null] }),
        mk('bad_twice', 'sac', 0, ['r1', null, null], { outs: [O('B', 1, 3500)], basesWho: [null, 'R1', 'R1'] }),
      ];
    }
    return JSON.stringify(out);
  })()`);
  const X = JSON.parse(IN);
  T('BP6-03', 'doubleoff を選んでも、空中で捕らなかった打球・走者のいない打球の解決はまったく同じ（帰塁は空中の捕球と走者がいるときだけ）。xp を渡さない・null・doubleoff:false は同じ', X.C0.n > 0 && X.C0.same === X.C0.n && X.C0.offSame, X.C0);
  const c1 = X.C1, c1b = X.C1b;
  T('BP-087', '捕球時の帰塁義務とタッチアップを別に判定（P5 で完成）：一死一・三塁の飛球で、三塁走者はタッチアップ（進塁の判断）、一塁走者は帰塁（捕った時点の位置から塁へ）。タッチアップした走者が帰塁の候補に入ることはない',
    c1.n > 0 && c1.both > 0 && c1.mixed === 0, c1);
  T('BP6-14', '一死一塁・内野手のライナー：一塁走者は止まった位置から帰塁（帰塁の時間を消さない）。送球（または自分で塁を踏む）が先なら帰塁のアウト（how:retouch・フォースではない・併殺）。間に合わなければセーフ。doubleoff なしでは帰塁のプレーなし（P4 と同じ）。同じ入力で同じ結果',
    !!(c1b.out && c1b.chkOut && c1b.chkOut.retouchBeforeReturn && c1b.chkOut.notForce && c1b.chkOut.offNoReturn && c1b.chkOut.det && c1b.out.dp && c1b.out.doubleOff && c1b.safe && c1b.chkSafe.offNoReturn && c1b.chkSafe.det), c1b);
  T('BP6-15', '深い飛球（ハーフウェイより先）を外野手が捕った・二塁走者はタッチアップしない：ハーフウェイ（塁から 7.5 m）から帰塁。高い内野フライ（滞空 3秒より長い）では一塁走者は塁の近く（1.5 m）までもどっている',
    !!(X.C2.deep && X.C2.deep.returns.find(r => r.who === 'R2' && Math.abs(r.pos - 7.5) < 0.01) && X.C2.pop && X.C2.pop.returns.every(r => r.pos <= 1.5 + 1e-6)), X.C2);
  T('BP-090', '二死の飛球の捕球が第三アウト（doubleoff を選んでも）：帰塁のプレーなし・得点なし・イニング終わり（満塁で試す）', X.C3.n > 0 && X.C3.bad === 0, X.C3);
  const c4 = X.C4;
  T('BP6-16', '時刻のプレー（BP-091 と同じ形を帰塁のアウトで）：帰塁のアウト（3つめ・4.000秒）はフォースアウトではないので、1ms 前の生還は得点、1ms 後の生還は得点にならない',
    c4.before1ms.runs.length === 1 && c4.after1ms.runs.length === 0 && c4.before1ms.inningOver && c4.after1ms.inningOver, c4);
  T('BP-089', '落球のあとの走者が使った帰塁の時間を保つ', '一部', 'P5 でも変えていない：捕らなかった飛球では、走者は打球の種類で決まる位置（浅い飛球は塁から 1.5 m・深い飛球はハーフウェイ・ライナーは 3 m）から、落ちたのを見て走り出す（P3 と同じ）。捕りそこねた（はじいた）あとの「もどる途中」の時間の持ちこしは作っていない');
  const d1 = X.D1;
  T('BP-097', '送りバント（一塁・二塁・一二塁の 3場面×格子）：前に出た一塁手が捕ったときの一塁の受け手は二塁手、前に出た三塁手が捕ったときの三塁の受け手は遊撃手。捕った野手が別の塁の受け手を兼ねない（自分で持って踏むときだけ）。解決の失敗・ファウル 0',
    d1.err === 0 && d1.foul === 0 && d1.dupBad.length === 0 && d1.fieldedBy1B > 0 && d1.c1By2B === d1.fieldedBy1B && (d1.fieldedBy3B === 0 || d1.c3BySS === d1.fieldedBy3B), d1);
  const d2 = X.D2;
  T('BP6-04', '送りバント（無死一塁・良いバント）：打者は一塁でアウト・一塁走者は二塁へ（犠打の形）', d2.sac.outs.length === 1 && d2.sac.outs[0].who === 'B' && d2.sac.bases[1] === 'R1', d2.sac);
  T('BP6-05', 'スクイズと送りバント（一死三塁・同じ打球）：送りバントでは三塁走者は三塁に残る。スクイズでは投球と同時に走って本塁へ（生還か本塁のアウトのどちらか。三塁に残らない）', d2.sacR3.bases[2] === 'R3' && d2.sq.bases[2] !== 'R3' && !!d2.sq.r3ev, { sac: d2.sacR3, squeeze: d2.sq });
  T('BP6-06', 'セーフティ（バントヒットねらい）：打者の走り出しが送りバントより早い（打ちながら走り出す：t0 が小さい）。同じ打球（走者なし・転がったバントの格子）で一塁に生きる数が送りバントより多い。両方で生きた打球があれば一塁に着く時刻がいつも早い（なければ数 n は 0）', d2.safety.earlier === d2.safety.n && d2.safety.t0Safety < d2.safety.t0Sac && d2.safety.safeSafety > d2.safety.safeSac, d2.safety);
  T('BP6-07', 'スクイズの小飛球：三塁走者は走っているので、捕った時点の位置から帰塁する（帰塁の候補に入る）', !!(d2.pop && d2.pop.returns.some(r => r.who === 'R3')), d2.pop || '格子の中に見つからなかった');
  T('BP6-08', '参考：送りバントの守備位置（一塁手・三塁手が前に出る・投手は投げたあとの位置・二塁手は一塁へ、遊撃手は二塁へ動いておく）', 'INFO', X.D3);
  const E = Object.fromEntries(X.E.map(e => [e.name, e]));
  const eOk = E.sh.c === 'SH' && E.sh.L.sh === 1 && E.sh.L.ab === 0 && /犠打/.test(E.sh.code)
    && E.sh_e.c === 'SH' && E.sh_e.L.sh === 1 && E.sh_e.L.ab === 0 && E.sh_e.Ferr === 1 && E.sh_e.er === false
    && E.sh_fc.c === 'SH' && E.sh_fc.L.sh === 1 && E.sh_fc.L.h === 0
    && E.fc.kind === 'fc' && E.fc.L.ab === 1 && /野選/.test(E.fc.code)
    && E.pop.kind === 'pop' && E.pop.c === 'FO' && E.pop.L.ab === 1 && E.pop.L.sh === 0
    && E.dp.kind === 'out' && E.dp.L.dp === 1 && E.dp.L.ab === 1 && /併/.test(E.dp.code)
    && E.hit.kind === 'hit' && E.hit.L.h === 1 && E.hit.L.ifh === 1 && E.hit.L.ab === 1
    && E.safety_out.kind === 'out' && E.safety_out.L.ab === 1 && E.safety_out.L.sh === 0
    && E.sac_2out.kind === 'out' && E.sac_2out.L.ab === 1
    && E.sq_sh.c === 'SH' && E.sq_sh.L.sh === 1 && E.sq_sh.L.rbi === 1 && JSON.stringify(E.sq_sh.spl) === '["スクイズ","SQ"]'
    && E.sq_fc.kind === 'fc' && E.sq_fc.L.ab === 1 && E.sq_fc.scored.length === 0
    && E.roe.kind === 'roe' && E.roe.L.ab === 1 && E.roe.er === false
    && /走者が解決のときとちがう/.test(String(E.bad_runner.err)) && E.bad_runner.L.ab === 0 && /行き先/.test(String(E.bad_twice.err)) && E.bad_twice.L.ab === 0;
  T('BP6-09', '記録の規則（9.08(a)）：犠打（打者アウト・走者進塁・2アウト未満）・失策がなければアウトの犠打・先の走者へ投げて失敗の犠打・野選・小飛球・バントの併殺打・バント安打・セーフティは犠打にしない・2アウトは犠打にしない・スクイズの犠打と打点・スクイズの本塁のアウト（野選）・失策。解決と状態が合わないときは何も書かずに止める', eOk, X.E);

  // ================= F：本物の選手・チームで、バントの反映（bp5BuntCommit）を通す =================
  await H.run({ command: 'advanceGames', args: { n: 1 } }); // シーズンの表（N.S）は最初の試合のあとにできる
  const FX = H.ev(`(function(){
    const N = window.__game.state.npb, S = N.S, r = num(S.done);
    const out = { cases: [], err: [] };
    const saved = { mode: N.bpMode, ver: N.bpModeVer, ex: N.bpExtras };
    N.bpMode = 'physics-v1'; N.bpModeVer = BP4_VER.model; N.bpExtras = ['bunt'];
    try {
      const ctx = mkGameCtx(N, S, 'G', 'T', 'R', roundMd(S, r), r);
      const HT = prepTeam(ctx, 'G', false), AT = prepTeam(ctx, 'T', false);
      const mk = (T, side) => ({ T, side, err: 0, runs: 0, hits: 0, bi: 0, pit: T.sp, pc: 0, ls: [], used: new Set([T.sp]), innR: 0, lineup: T.lineup.slice(), phUsed: false, starter: T.sp });
      const on = bp5BuntOn(ctx);
      const sits = { sac: [[1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 0, 1], [1, 0, 0, 1]], safety: [[0, 0, 0, 0], [1, 0, 0, 1], [0, 0, 1, 0], [0, 0, 1, 2], [1, 1, 1, 1]], squeeze: [[0, 0, 1, 0], [0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 0], [1, 1, 1, 1]] };
      for (const type of ['sac', 'safety', 'squeeze']) for (const sh of ['', 'bunt', 'in']) for (const sit of sits[type]) for (let k = 0; k < 12; k++) {
        const F = mk(HT, 'H'), Bt = mk(AT, 'A'); F.shift = sh; F.pc = 10 + k * 7 + sh.length; const bid = Bt.lineup[(k + 1) % Bt.lineup.length], b = ctx.P(bid), p = ctx.P(F.pit);
        const ids = Bt.lineup.filter(x => x !== bid); const bases = [0, 1, 2].map(i => sit[i] ? { id: ids[i], resp: F.pit, er: true } : null);
        const lines = {}, bl = id => lines[id] || (lines[id] = { pa: 0, ab: 0, h: 0, d: 0, t: 0, hr: 0, rbi: 0, r: 0, sh: 0, sf: 0, dp: 0, ifh: 0, oob: 0 });
        const L = bl(bid), PL = { h: 0, outs: 0 }; let outs = sit[3]; const scored = [], b0 = bases.map(x => x && x.id);
        const runner = { id: bid, resp: F.pit, cid: null, er: true };
        try {
          const z = bp5BuntCommit({ ctx, g: { seed: 900 + k }, F, Bt, b, p, bid, L, PL, bases, runner, inn: 7, bottom: false, res0: {}, getOuts: () => outs, setOuts: v => { outs = v; }, scoreRun: (bt, f, rr, rbi) => { bt.runs++; scored.push([rr.id, rbi]); if (rbi) bl(rbi).rbi++; }, bl, type, bc2o: false, pout: false, pq: ['st', k % 12, 140 + k, 0, 0] });
          const occ = bases.filter(Boolean).map(x => x.id), nOn = b0.filter(Boolean).length;
          const cons = (L.ab + L.sh === 1) && new Set(occ).size === occ.length && outs <= 3 && outs >= sit[3] && (outs >= 3 || occ.length + scored.length + (outs - sit[3]) === nOn + 1) && PL.outs === outs - sit[3];
          out.cases.push({ type, sh, sit, k, kind: z.kind, c: z.c, code: z.code, spl: z.spl, rbi: z.rbi, r3in: !!z.r3in, outs: outs - sit[3], runs: scored.length, cons });
        } catch (e) { out.err.push({ type, sh, sit, k, e: String(e && e.message || e).slice(0, 200) }); }
      }
      out.on = on; out.sum = BP5.summary();
      // 物理のバントのモードでないとき（extras に bunt がない・legacy）は false
      N.bpExtras = ['doubleoff']; out.offDouble = bp5BuntOn(ctx); delete N.bpExtras; out.offNone = bp5BuntOn(ctx); N.bpMode = undefined; out.offLegacy = bp5BuntOn(ctx);
      N.bpMode = 'physics-v1'; N.bpModeVer = 'bp-1.0-p3-2'; N.bpExtras = ['bunt']; try { bp5BuntOn(ctx); out.verErr = null; } catch (e) { out.verErr = String(e.message || e).slice(0, 120); }
    } finally { if (saved.mode === undefined) delete N.bpMode; else N.bpMode = saved.mode; if (saved.ver === undefined) delete N.bpModeVer; else N.bpModeVer = saved.ver; if (saved.ex === undefined) delete N.bpExtras; else N.bpExtras = saved.ex; }
    return JSON.stringify(out);
  })()`);
  const F = JSON.parse(FX);
  const byType = {}; for (const c of F.cases) { const t = byType[c.type] || (byType[c.type] = { n: 0, kinds: {}, runs: 0, cons: 0 }); t.n++; t.kinds[c.kind] = (t.kinds[c.kind] || 0) + 1; t.runs += c.runs; if (c.cons) t.cons++; }
  T('BP6-10', '本物の選手・チーム（巨人・阪神）で、送りバント・セーフティ・スクイズの反映を通す（3つの守備＝普通・バントシフト・前進×場面×12）：失敗 0・打数か犠打のどちらか1つ・同じ塁に2人いない・走者の行き先がちょうど1つ・投手のアウトの数が合う',
    F.err.length === 0 && F.cases.length > 0 && F.cases.every(c => c.cons) && F.on === true, { n: F.cases.length, err: F.err.slice(0, 5), byType, on: F.on });
  T('BP6-11', 'バントを物理で決めるのは physics-v1 で extras に bunt があるときだけ（doubleoff だけ・extras なし・legacy では false＝旧方式の3つの分岐）。版のちがうセーブではエラー（黙って旧方式にしない）', F.offDouble === false && F.offNone === false && F.offLegacy === false && /版/.test(String(F.verErr)), { offDouble: F.offDouble, offNone: F.offNone, offLegacy: F.offLegacy, verErr: F.verErr });
  const sq = F.cases.filter(c => c.type === 'squeeze' && c.r3in);
  T('BP6-12', 'スクイズで三塁走者が生還したとき、得点の場面の記録は「スクイズ（SQ）」（旧方式と同じ言葉）', sq.length > 0 && sq.every(c => c.spl && c.spl[1] === 'SQ'), { n: sq.length, spl: [...new Set(sq.map(c => JSON.stringify(c.spl)))] });
  T('BP6-13', '参考：本物の選手で通したバントの結果の分布（係数は仮。合否にしない）', 'INFO', { byType, legacyExpected: F.sum.bunt.legacyExpected, gen: F.sum.bunt.gen });

  // ================= BP-098：スクイズの非接触の処理（1035 の1球の判定）はそのまま =================
  try {
    const eNew = fs.readFileSync(path.resolve(hNew, 'engine.js'), 'utf8'), eOld = fs.readFileSync(path.resolve(hOld, 'engine.js'), 'utf8');
    const fnOf = (src, head) => { const i = src.indexOf(head); if (i < 0) return null; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { const ch = src[k]; if (ch === '{') d++; else if (ch === '}') { d--; if (!d) return src.slice(i, k + 1); } } return null; };
    const la = s => fnOf(s, 'function* leadAtBat(');
    const reg = s => s.slice(s.indexOf('const AI1035 = Object.freeze('), s.indexOf('function simGameGen(ctx, home, away, opt = {}) {'));
    const a = la(eNew), b = la(eOld);
    const patch = (eNew.match(/if \(lg && leadResult && leadResult\.c === 'BUNT' && typeof bp5BuntOn === 'function' && bp5BuntOn\(ctx\)\)/g) || []).length;
    T('BP-098', 'スクイズ（とすべてのバント）の1球の判定（ボール・ファウル。2ストライクのファウルは三振。1035 のバントには空振り・三塁走者の挟殺の分岐はない）は 1035 の leadAtBat のまま：leadAtBat の関数と 1035 の領域が納品88の版と1文字も同じ。物理に入るのはインプレーになったバント（leadResult.c===\'BUNT\'）だけ（差しこみは1か所）',
      !!a && a === b && reg(eNew) === reg(eOld) && patch === 1, { leadAtBatSame: !!a && a === b, leadAtBatLen: a && a.length, region1035Same: reg(eNew) === reg(eOld), patchSites: patch });
  } catch (e) { T('BP-098', '例外', false, String(e && e.stack || e)); }

  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(path.join(outDir, 'bp6_extras.json'), JSON.stringify({ R, pass, fail }, null, 1));
  console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
