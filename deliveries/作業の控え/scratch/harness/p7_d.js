// 物理 P7（D1・D2）：失敗からの復旧と、範囲の外の入力
// node p7_d.js <headlessDir> <out.json> [seed=41]
// D1（BP-037）：強制の例外（障害注入）を、接触の生成の直後（gen）・解決の記録のあと（resolve）・捕球と送球のあと（fielded：集計の手前）・成績の反映の途中（apply）で起こす。
//   P4 からある contact（打球の記録の前）・commit（反映の前）も同じ形で確かめる。
//   命令はエラー（BP3_COMMIT）で止まり、旧判定に置きかえない。セーブの状態・乱数・時計・物理の集計・物理の記録・成績が命令の前とまったく同じ。注入の印は消えている。
//   もう一度同じ命令を実行すると、障害のない対照と同じ結果
// D2（BP-038）：能力が範囲の外（>99・0・負・NaN・Infinity・文字・欠け）のとき、
//   (1) 打球の生成（BP2.generate）と (2) 打球の解決（BP3.resolve）の単体：出てくる数がすべて有限で、決まった範囲の中（またはエラーの理由つきで止まる）
//   (3) physics-v1 の3日：成績・物理の記録に NaN・Infinity が入らない（または明示のエラーで止まって状態は変わらない）。同じ変更の legacy は参考として記録する（合否なし）
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, outF, seedA] = process.argv.slice(2), SEED = +(seedA || 41);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); process.stdout.write(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1800)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.fs, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
const full = H => hash(JSON.stringify(H.G.state)) + ':' + H._rngState() + ':' + (H.w.__detGet ? H.w.__detGet() : '');
const mk = async (seed = SEED) => { const H = new DotHeadless({ seed, quiet: true }); const r = await H.run({ command: 'newSeason', args: { team: 'T' } }); if (!r.ok) throw new Error('newSeason'); return H; };
const adv = async (H, n) => { const r = await H.run({ command: 'advanceGames', args: { n } }); if (!r.ok) throw new Error('advance ' + JSON.stringify(r.error)); return r; };
const phys = async H => { const r = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r.error)); return r; };
const sum4 = H => { H._act(); return H.ev('BP4').summary(); };
const bp2 = H => { H._act(); const B = H.ev('BP2'), s = { ...B.summary() }; delete s.msTotal; delete s.msPerBall; const lg = B.log({ limit: 1000 }); if (!Array.isArray(lg.items)) throw new Error('BP2.log の形がちがう：' + Object.keys(lg)); return hash(JSON.stringify(s)) + ':' + lg.total + ':' + hash(JSON.stringify((lg.items || []).map(r => { const c = { ...r }; delete c.ms; return c; }))); };
(async () => {
  // ================= D1 =================
  try {
    const Ct = await mk(); await phys(Ct); await adv(Ct, 2); await adv(Ct, 1); const want = st(Ct), wantS = sum4(Ct), wantFull = full(Ct);
    const rows = {};
    for (const pt of ['gen', 'resolve', 'fielded', 'apply', 'contact', 'commit']) {
      const H = await mk(); await phys(H); await adv(H, 2);
      const f0 = full(H), s0 = JSON.stringify(sum4(H)), b0 = bp2(H), st0 = st(H);
      H._act(); H.ev('BP4').inject(pt); const r = await H.run({ command: 'advanceGames', args: { n: 1 } });
      const msg = JSON.stringify(r.error || {});
      const f1 = full(H), s1 = JSON.stringify(sum4(H)), b1 = bp2(H), st1 = st(H);
      H._act(); const injLeft = H.ev('BP4_S.inject');
      const r2 = await H.run({ command: 'advanceGames', args: { n: 1 } }); const s2 = sum4(H);
      rows[pt] = { failed: r.ok === false, code: r.error && r.error.code, hasBP3: /BP3_COMMIT/.test(msg), point: msg.includes('（' + pt + '）'), stateUnchanged: r.stateUnchanged,
        same: { stateRngClock: f1 === f0, bp4Summary: s1 === s0, bp2SummaryLog: b1 === b0, stats: st1 === st0 }, injLeft, rerunOk: r2.ok, sameAsControl: st(H) === want, fullSameAsControl: full(H) === wantFull, decided: [s2.decided, wantS.decided], msg: msg.slice(0, 220) };
    }
    // 1回目：コードに BP3_COMMIT を求めていた（試験の誤り）。説明書（headless の README・AI_DIRECT_COMMAND.md「エラーのときの完全な復旧」）の決まりは、ヘッドレスの書きこみの命令は ENGINE_ERROR で、メッセージに BP3_COMMIT
    const okRow = x => x.failed && x.code === 'ENGINE_ERROR' && x.hasBP3 && x.point && x.stateUnchanged === true && Object.values(x.same).every(Boolean) && x.injLeft === null && x.rerunOk && x.sameAsControl && x.fullSameAsControl && x.decided[0] === x.decided[1];
    T('P7-D1', '強制の例外（接触の生成の直後 gen・解決の記録のあと resolve・捕球と送球のあと fielded・成績の反映の途中 apply、P4 からの contact・commit）：命令はエラー（説明書のとおり ENGINE_ERROR。メッセージに BP3_COMMIT と注入の場所の名前）で止まり、旧判定に置きかえない。セーブの状態・乱数・時計、物理の集計（BP4）、物理の記録（BP2 の集計と打球ごとの記録）、成績が命令の前とまったく同じ。注入の印は消える。もう一度同じ命令を実行すると、障害のない対照と同じ（状態・乱数・時計まで）',
      Object.values(rows).every(okRow), Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, okRow(v) ? { ok: true, msg: v.msg.slice(0, 120) } : { ok: false, ...v }])));
  } catch (e) { T('P7-D1', '例外', false, String(e && e.stack || e)); }
  // ================= D2 (1)(2) 単体 =================
  const VALS = [['>99（150）', 150], ['>99（999）', 999], ['0', 0], ['負（−30）', -30], ['NaN', NaN], ['Infinity', Infinity], ['−Infinity', -Infinity], ['文字（"80"）', '80'], ['文字（"abc"）', 'abc'], ['欠け（undefined）', undefined], ['null', null]];
  try {
    const H = await mk(); H._act(); const rng0 = H._rngState();
    // エンジンの中で、決まった乱数（線形合同法）で生成と解決を行い、出てくる数を調べる（ゲームの乱数は使わない）
    H.w.__p7vals = VALS.map(x => x[1]);
    const v = H.ev(`(function(){
      const G = BP2_GEN, out = [], bad = (o, p, acc) => { if (typeof o === 'number') { if (!Number.isFinite(o)) acc.push(p); return acc; } if (o && typeof o === 'object') for (const k of Object.keys(o)) bad(o[k], p + '.' + k, acc); return acc; };
      const lcg = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
      const GK = ['con', 'pow', 'trajX', 'bct', 'pull', 'gb', 'eye', 'gap', 'tri', 'lin', 'swg'];
      for (let i = 0; i < window.__p7vals.length; i++) {
        const x = window.__p7vals[i], b = {}, p = {}; for (const k of GK) { if (x !== undefined) { b[k] = x; p[k] = x; } }
        const rnd = lcg(1000 + i); let gN = 0, gBad = [], gOut = 0, gErr = null, vMin = 1e9, vMax = -1e9, thMin = 1e9, thMax = -1e9, phMax = 0;
        try { for (let j = 0; j < 300; j++) { const g = BP2.generate({ b, p, q: { u: x, v: x }, side: j % 2 ? 'L' : 'R', swing: ['', 'power', 'contact'][j % 3], stuff: x }, rnd); gN++;
          const bb = bad(g, 'g', []); if (bb.length) gBad.push(...bb.slice(0, 3));
          if (!(g.vKmh >= G.vMin && g.vKmh <= G.vMax && g.th >= G.thMin && g.th <= G.thMax && Math.abs(g.ph) <= G.phMax)) gOut++;
          vMin = Math.min(vMin, g.vKmh); vMax = Math.max(vMax, g.vKmh); thMin = Math.min(thMin, g.th); thMax = Math.max(thMax, g.th); phMax = Math.max(phMax, Math.abs(g.ph)); } }
        catch (e) { gErr = String(e && e.message || e).slice(0, 160); }
        // 解決：9人の野手・打者・走者の能力（BP3 が読む能力のすべて）と適性を同じ値にする。打球はいろいろな速さ・角度・方向
        const ab = {}; for (const k of BP3_ABK) if (x !== undefined) ab[k] = x; const fl = {}; for (const P of BP3.POS) fl[P] = { id: P, ab: { ...ab }, apt: x };
        let rN = 0, rOk = 0, rErr = 0, rBad = [], rCode = {}, rEx = null, errs = {};
        try { for (const vv of [60, 110, 150, 175]) for (const th of [-10, 8, 18, 28, 45, 70]) for (const ph of [-40, -15, 0, 20, 42]) for (const run of [0, 1]) {
          const r = BP3.resolve({ geo: BP.PARK_STD, fielders: fl, batter: { id: 'B', ab: { ...ab } }, side: ph < 0 ? 'R' : 'L', runners: run ? [{ id: 'R1', ab: { ...ab } }, null, { id: 'R3', ab: { ...ab } }] : [null, null, null], outs: run ? 1 : 0, key: ['p7d2', i, vv, th, ph, run], launch: { v: vv / 3.6, th, ph, back: 2000, side: 0 } });
          rN++; if (r.ok) { rOk++; rCode[r.code] = (rCode[r.code] || 0) + 1; if (!BP4_CODES.includes(r.code) && r.code !== 'FC' && r.code !== 'FOUL') rBad.push('code:' + r.code); /* 1回目：FC を「知らないコード」にしていた（試験の誤り。解決のコードの FC は反映で GO にする〈bp4Commit〉。FOUL はファウル） */ } else { rErr++; errs[String(r.err).slice(0, 40)] = (errs[String(r.err).slice(0, 40)] || 0) + 1; if (!r.err) rBad.push('errのない失敗'); }
          const bb = bad(r, 'r', []); if (bb.length) rBad.push(...bb.slice(0, 3)); } }
        catch (e) { rEx = String(e && e.message || e).slice(0, 160); }
        out.push({ gN, gBad: gBad.slice(0, 6), gOut, gErr, v: [+vMin.toFixed(1), +vMax.toFixed(1)], th: [+thMin.toFixed(1), +thMax.toFixed(1)], ph: +phMax.toFixed(1), rN, rOk, rErr, rBad: rBad.slice(0, 6), rEx, rCode, errs });
      }
      return out; })()`);
    const rngSame = H._rngState() === rng0;
    const rows = VALS.map((x, i) => ({ val: x[0], ...v[i] }));
    T('P7-D2-1', '範囲の外の能力（150・999・0・−30・NaN・Infinity・−Infinity・文字・欠け・null）で打球の生成（BP2.generate）を各300回：出てくる数がすべて有限で、速さ・角度・方向が決まった範囲（上限・下限）の中。例外で止まらない。ゲームの乱数を使わない',
      rngSame && rows.every(r => r.gN === 300 && !r.gErr && r.gBad.length === 0 && r.gOut === 0), rows.map(r => ({ val: r.val, n: r.gN, nonFinite: r.gBad, outOfRange: r.gOut, err: r.gErr, v: r.v, th: r.th, phMax: r.ph })));
    T('P7-D2-2', '範囲の外の能力（同じ11とおり。野手9人・打者・走者の、解決が読む能力のすべてと守備の適性）で打球の解決（BP3.resolve）を各240球：例外で止まらず、結果はどれも「決まった結果のコード（反映のコード＋FC・FOUL）」か「理由つきの失敗（ok:false・err）」。出てくる数（時刻・位置・距離など）がすべて有限',
      rowsOk2(rows), rows.map(r => ({ val: r.val, n: r.rN, ok: r.rOk, failWithReason: r.rErr, bad: r.rBad, exception: r.rEx, codes: r.rCode, errs: r.errs })));
    function rowsOk2(rs) { return rs.every(r => r.rN === 240 && !r.rEx && r.rBad.length === 0 && r.rOk + r.rErr === r.rN); }
  } catch (e) { T('P7-D2-1/2', '例外', false, String(e && e.stack || e)); }
  // ================= D2 (3) シーズンの3日 =================
  try {
    const META = new Set(['age', 'num', 'real', 'pot', 'cw', 'y0', 'yrs', 'joinY', 'abReal', 'cyReal', 'trR', 'trR5', 'abv', 'trv', 'cab', 'vel', 'sta']);
    const rowsP = [], rowsL = [];
    for (const [name, x] of [['>99（150）', 150], ['0', 0], ['負（−30）', -30], ['NaN', NaN], ['Infinity', Infinity], ['文字（"80"）', '80'], ['欠け（削除）', undefined]]) {
      for (const mode of ['physics-v1', 'legacy']) {
        const H = await mk(); if (mode === 'physics-v1') await phys(H); H._act(); const N = H._N();
        // 能力（0〜100 の数の項目。年齢・背番号・年・球速・スタミナなどの能力でない項目はのぞく）を、全部の選手で同じ値にする（エンジンの中のオブジェクトを直接変える。試験の中だけ）
        let nSet = 0; for (const p of Object.values(N.L.players)) for (const k of Object.keys(p)) { const v = p[k]; if (typeof v === 'number' && !META.has(k) && v >= 0 && v <= 100) { if (x === undefined) delete p[k]; else p[k] = x; nSet++; } }
        const f0 = full(H); let r, ex = null; try { r = await H.run({ command: 'advanceGames', args: { n: 3 } }); } catch (e) { ex = String(e && e.message || e).slice(0, 200); }
        H._act(); const scan = (() => { const N2 = H._N(), hasS = !!(N2 && N2.S), S = hasS ? N2.S : {}, acc = [], cnt = { n: 0 }; // 1回目：エンジンの中で window.__game を読んで例外（ヘッドレスにはない。試験の誤り）。2回目：命令が止まって1日も進んでいない（新しいシーズンの S がまだ無い）ときに S.bs を読んで例外（試験の誤り）
          const bad = (o, p, d) => { if (d > 6) return; if (typeof o === 'number') { cnt.n++; if (!Number.isFinite(o) && acc.length < 8) acc.push(p); return; } if (o && typeof o === 'object') for (const k of Object.keys(o)) bad(o[k], p + '.' + k, d + 1); };
          bad(S.bs, 'bs', 0); bad(S.ps, 'ps', 0); bad(S.fs, 'fs', 0); bad(S.st, 'st', 0); const B2 = H.ev('BP2'), s4 = H.ev('BP4').summary(), s2 = B2.summary(); bad(B2.log({ limit: 1000 }).items, 'bp2log', 0);
          return { hasS, nonFinite: acc, numbers: cnt.n, done: S.done, decided: s4.decided, errors: s4.errors, bp2err: s2.errors, bp2fin: [s2.finite, s2.n] }; })();
        const row = { val: name, abilitiesSet: nSet, ok: r ? r.ok : false, code: r && r.error && r.error.code, msg: r && r.error ? String(r.error.message).slice(0, 160) : null, stateUnchanged: r && r.stateUnchanged, sameAsBefore: full(H) === f0, ex, ...scan };
        row.pass = !ex && ((row.ok && row.nonFinite.length === 0 && row.done > 0) || (!row.ok && !!row.code && !!row.msg && row.stateUnchanged === true && row.sameAsBefore));
        (mode === 'physics-v1' ? rowsP : rowsL).push(row);
      }
    }
    T('P7-D2-3', 'physics-v1 で、全部の選手の能力を範囲の外（150・0・−30・NaN・Infinity・文字・欠け）にして3日進める：成績（打者・投手・守備・順位）と物理の記録に NaN・Infinity が入らない。または、明示のエラー（コードと理由）で止まって状態が命令の前のまま',
      rowsP.every(r => r.pass), rowsP);
    T('P7-D2-3L', '参考（合否なし）：同じ変更を legacy で3日（旧判定のふるまいの記録。この段階では旧判定は変えない）', 'INFO', rowsL);
  } catch (e) { T('P7-D2-3', '例外', false, String(e && e.stack || e)); }
  const np = R.filter(x => x.st === 'PASS').length, nf = R.filter(x => x.st === 'FAIL').length;
  process.stdout.write(`SUMMARY ${JSON.stringify({ pass: np, fail: nf })}\n`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
