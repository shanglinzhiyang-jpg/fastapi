// 修正版 S3 の A-2（ヘッドレス）・D-4 の一部（2026-12-06 17:15。最終の版 O57z3・headless146 の試験の前に書いた。合否の基準は計画の A-2・D-4 のまま）
// node s3_hl_a.js <hdAfter headless146> <hdBefore headless142> <workDir> <out.json> [seed=41]
// A-2x：無効な物理の状態 5種（未知のモード physics-v9・PHYSICS-V1・空の文字・数の2、physics-v1 の版のちがい bp-9.9）× 4つの命令
//       （advanceGames 1日・AI DIRECT の advance 1日・liveStart から1球・applyDecision）→ 明示のエラー（理由の文）。状態・乱数・時計・物理の記録（getPhysicsSummary）が命令の前と同じ。
//       AI DIRECT はファイルが変わらない。（S2 の s2_mode の U-2 は未知のモード4種×3つの命令。ここでは版のちがいと applyDecision と物理の記録を足し、S3 の版で全部を見る）
//       applyDecision：有効なセーブで判断の場面（advanceUntilDecision）まで進めて書き出し、物理のモードだけを無効にして読みこみ、applyDecision（打順おまかせ）。
// D-4k：S3 の版と S2 の版（hdBefore）で、同じ種・同じ命令（3モード × 新しいシーズン → 10日）のセーブが文字まで同じ（＝セーブに新しいキーが無い。ふだんの動きを変えていない）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hA, hB, wdir, outF, seedA] = process.argv.slice(2), SEED = +(seedA || 41);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const HA = path.resolve(hA), HB = path.resolve(hB);
const { DotHeadless } = require(HA + '/headless-api.js'), { AiDirect } = require(HA + '/ai-direct.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' || Buffer.isBuffer(o) ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const R = []; const rec = (id, d, ok, ev) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v: ev }); fs.writeSync(1, `${st} ${id} ${JSON.stringify(ev).slice(0, 700)}\n`); fs.writeFileSync(outF, JSON.stringify({ hA: path.basename(HA), hB: path.basename(HB), seed: SEED, checks: R }, null, 1)); };
const mk = () => new DotHeadless({ seed: SEED, quiet: true });
const run = (H, c, a) => H.run({ command: c, args: a || {} });
const body = r => { if (!r || typeof r !== 'object') return r; const { ms, requestId, ...x } = r; return x; };
const fin = async H => { const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave; const ps = await run(H, 'getPhysicsSummary'); return { state: h(j.state), rng: j.meta.rng, clock: j.meta.clock, phys: h(body(ps)) }; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const RE_MSG = /知らない物理のモード|physics-v1 のモデルの版/;
const npb = j => (j.state || j).npb;
(async () => {
  // 土台：legacy で2日（未知のモード用）、physics-v1 で2日（版のちがい用）。判断の場面まで進めたもの（applyDecision 用）
  const mkBase = async (name, mode, decision) => { const f = path.join(wdir, name + '.json'); const B = mk(); let r = await run(B, 'newSeason', { team: 'G' }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r.error));
    if (mode !== 'legacy') { r = await run(B, 'setPhysicsMode', { mode }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r.error)); }
    r = await run(B, 'advanceGames', { n: 2 }); if (!r.ok) throw new Error('adv ' + JSON.stringify(r.error));
    let dec = null; if (decision) { r = await run(B, 'advanceUntilDecision'); if (!r.ok) throw new Error('aud ' + JSON.stringify(r.error)); dec = !!r.decision; }
    r = await run(B, 'exportSave', { path: f }); if (!r.ok) throw new Error('export ' + JSON.stringify(r.error)); return { f, dec }; };
  const bL = await mkBase('base_legacy', 'legacy', false), bP = await mkBase('base_p1', 'physics-v1', false), dL = await mkBase('dec_legacy', 'legacy', true), dP = await mkBase('dec_p1', 'physics-v1', true);
  rec('A-2x-0', '土台：legacy・physics-v1 で2日進めたセーブと、判断の場面まで進めたセーブ（applyDecision 用）', null, { decisionLegacy: dL.dec, decisionP1: dP.dec });
  // 有効な土台で applyDecision が進むこと（試験の前提）
  { const V = mk(); await run(V, 'loadSave', { path: dL.f }); const a = await run(V, 'applyDecision', { action: { lineup: 'auto' } });
    rec('A-2x-pre', '試験の前提：有効な土台（legacy）の判断の場面で applyDecision（打順おまかせ）が進む', !!(a.ok && dL.dec), { ok: a.ok, err: a.error, games: a.games ? a.games.length : null }); }
  const VAR = [['physics-v9', 'L', N => { N.bpMode = 'physics-v9'; }], ['PHYSICS-V1', 'L', N => { N.bpMode = 'PHYSICS-V1'; }], ['空の文字', 'L', N => { N.bpMode = ''; }], ['数の2', 'L', N => { N.bpMode = 2; }],
    ['版 bp-9.9', 'P', N => { N.bpModeVer = 'bp-9.9'; }]];
  const mkBad = (src, tag, f) => { const j = JSON.parse(fs.readFileSync(src, 'utf8')); f(npb(j)); const p = path.join(wdir, 'bad_' + tag + '_' + R.length + '.json'); fs.writeFileSync(p, JSON.stringify(j)); return p; };
  for (const [label, base, vf] of VAR) {
    const f = mkBad(base === 'L' ? bL.f : bP.f, 'g', vf), fd0 = mkBad(base === 'L' ? dL.f : dP.f, 'd', vf);
    // advanceGames 1日
    { const L = mk(); const l = await run(L, 'loadSave', { path: f }); const b0 = await fin(L); const a = await run(L, 'advanceGames', { n: 1 }); const b1 = await fin(L);
      rec(`A-2x[${label}・advanceGames]`, `${label}：advanceGames 1日は明示のエラー（理由の文）で止まり、状態・乱数・時計・物理の記録が命令の前と同じ`,
        !!(l.ok && a.ok === false && a.error && a.error.code && RE_MSG.test(String(a.error.message)) && same(b0, b1)), { load: l.ok, code: a.error && a.error.code, msg: a.error && String(a.error.message).slice(0, 220), before: b0, after: b1 }); }
    // AI DIRECT の advance 1日
    { const fd = path.join(wdir, 'ad_' + R.length, 'cur.json'); fs.mkdirSync(path.dirname(fd), { recursive: true }); fs.copyFileSync(f, fd); const sh0 = h(fs.readFileSync(fd));
      const x = await new AiDirect({ save: fd, mode: 'continuous', diag: () => { } }).run('advance', { save: fd, mode: 'continuous', days: 1, report: 'none' }); const sh1 = h(fs.readFileSync(fd));
      const em = String(x.error && x.error.message || '') + JSON.stringify(x.error && x.error.details || '');
      rec(`A-2x[${label}・AI DIRECT]`, `${label}：AI DIRECT の advance 1日は明示のエラー（理由の文）で止まり、セーブのファイルが変わらない`, !!(x.ok === false && x.error && x.error.code && RE_MSG.test(em) && sh0 === sh1), { ok: x.ok, code: x.error && x.error.code, msg: em.slice(0, 220), fileSame: sh0 === sh1 }); }
    // liveStart から1球
    { const V = mk(); await run(V, 'loadSave', { path: f }); const v0 = await fin(V); const ls = await run(V, 'liveStart', { notify: ['every'] }); let lc = null;
      if (ls.ok && !ls.done) lc = await run(V, 'liveCommand', { command: ls.decision && ls.decision.side === 'batting' ? { swing: 'power' } : { plan: 'low' } });
      const err = !ls.ok ? ls : lc && !lc.ok ? lc : null; const v1 = await fin(V); const st = await run(V, 'liveStatus');
      rec(`A-2x[${label}・liveStart]`, `${label}：試合采配（liveStart から1球）は明示のエラー（理由の文）で止まり、状態・乱数・時計・物理の記録が変わらない。試合采配は始まっていない`,
        !!(err && err.error && err.error.code && RE_MSG.test(String(err.error.message)) && same(v0, v1) && !(st && st.active)), { liveStart: ls.ok ? 'ok' : { code: ls.error && ls.error.code, msg: ls.error && String(ls.error.message).slice(0, 200) }, liveCommand: lc ? (lc.ok ? 'ok' : { code: lc.error && lc.error.code }) : null, active: st && st.active, before: v0, after: v1 }); }
    // applyDecision
    { const D = mk(); await run(D, 'loadSave', { path: fd0 }); const d0 = await fin(D); const a = await run(D, 'applyDecision', { action: { lineup: 'auto' } }); const d1 = await fin(D);
      rec(`A-2x[${label}・applyDecision]`, `${label}：判断の場面のセーブで applyDecision は明示のエラー（理由の文）で止まり、状態（打順の設定もふくむ）・乱数・時計・物理の記録が命令の前と同じ`,
        !!(a.ok === false && a.error && a.error.code && RE_MSG.test(String(a.error.message)) && same(d0, d1)), { code: a.error && a.error.code, msg: a.error && String(a.error.message).slice(0, 220), stateUnchanged: a.stateUnchanged, before: d0, after: d1 }); }
  }
  // D-4k：S3 の版と S2 の版で、同じ命令のセーブが文字まで同じ
  { const B2 = require(HB + '/headless-api.js').DotHeadless; const res = {}; let ok = true;
    for (const mode of ['legacy', 'shadow', 'physics-v1']) { const one = async (Cls) => { const H = new Cls({ seed: SEED, quiet: true }); await run(H, 'newSeason', { team: 'G' }); if (mode !== 'legacy') await run(H, 'setPhysicsMode', { mode }); const a = await run(H, 'advanceGames', { n: 10 }); const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave;
        const keys = new Set(); const walk = (o, p) => { if (o && typeof o === 'object') { if (Array.isArray(o)) { for (const x of o.slice(0, 3)) walk(x, p + '[]'); } else for (const k of Object.keys(o)) { keys.add(p + '.' + k); if (p.split('.').length < 4) walk(o[k], p + '.' + k); } } }; walk(j.state, '');
        return { ok: a.ok, st: h(j.state), meta: h({ rng: j.meta.rng, clock: j.meta.clock }), keys }; };
      const x = await one(DotHeadless), y = await one(B2); const newKeys = [...x.keys].filter(k => !y.keys.has(k)), goneKeys = [...y.keys].filter(k => !x.keys.has(k));
      res[mode] = { okA: x.ok, okB: y.ok, sameState: x.st === y.st, sameMeta: x.meta === y.meta, newKeys: newKeys.slice(0, 10), goneKeys: goneKeys.slice(0, 10) };
      ok = ok && x.ok && y.ok && x.st === y.st && x.meta === y.meta && newKeys.length === 0; }
    rec('D-4k', `S3 の版（${path.basename(HA)}）と S2 の版（${path.basename(HB)}）で、3モード × 新しいシーズン → 10日のセーブが文字まで同じ（新しいキーが無い。ふだんの動きを変えていない）`, ok, res); }
  const n = R.filter(r => r.st === 'PASS').length, nf = R.filter(r => r.st === 'FAIL').length;
  fs.writeSync(1, `SUMMARY pass ${n} fail ${nf}\n`); process.exit(0);
})().catch(e => { rec('S3-A2', '道具の例外（試験の結果ではない）', false, String(e && e.stack || e).slice(0, 800)); fs.writeSync(1, 'ERR ' + String(e && e.stack || e).slice(0, 300) + '\n'); process.exit(1); });
