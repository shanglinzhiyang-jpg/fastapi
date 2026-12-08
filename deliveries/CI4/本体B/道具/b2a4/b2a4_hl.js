// CI4 本体B-2a-4：ヘッドレスの試験（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §2 の U・T2〔ヘッドレス〕・T3・T4・T5・T8）。ゲームのコードは変えない（命令と関数を呼ぶだけ）。
// node b2a4_hl.js <新版の headlessDir（headless171c）> <土台の headlessDir（headless171b）> <作業のフォルダ> <out.json> [--games 30]
//  U1〜U5：getN の包み（新版の中で関数を呼ぶ）。T2：newSeason の4つの設定で、最初の試合の前に getCi4Mode が strict・inSave。
//  T3：新版の既定と、土台の newSeason＋setCi4Mode strict を同じ種で 30 試合（2つの年×2つの種）→ セーブの文字・乱数の状態・getCi4Guard の strict の auto が同じ。
//  T4：新版の newSeason＋setCi4Mode legacy と、土台の newSeason（既定）を 30 試合 → セーブの文字・乱数の状態が同じ・セーブに ci4Mode が無い。
//  T5：土台で作ったキーの無いセーブ（3試合）を新版で読む → legacy・inSave 偽、10 試合で土台と同じ。新版の strict のセーブを読みなおすと strict。
//  T8：新版の既定のセーブ（0 試合）が、土台の newSeason＋setCi4Mode strict のセーブと文字で同じ。土台の既定のセーブとの大きさの差（参考）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), [hdNew, hdBase, W, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 3 ? a[i + 1] : d; };
const GAMES = Number(opt('games', 30)), hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const mods = {}; const mk = (hd, seed) => { const p = path.resolve(hd) + '/headless-api.js'; mods[p] = mods[p] || require(p); return new mods[p].DotHeadless({ seed, quiet: true }); };
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = async (H, c, x) => { const r = await run(H, c, x); if (!r || r.ok === false) throw new Error(c + ' ' + JSON.stringify(r && r.error)); return r; };
const cfgOf = (team, year) => { const c = { team }; if (year !== 2004) c.leagueYear = year; return c; };
// 計画 §5 D1（試験の前に決めた）：新しいゲームでは ci4Mode がリーグを作った直後に入り、土台＋setCi4Mode では newSeason のあとに入るので、キーの位置だけがちがう。
//  T3 は「ci4Mode を両方から取り除いて書きなおした文字（JSON.parse → delete state.npb.ci4Mode → JSON.stringify）」が同じ、かつ両方に "ci4Mode":"strict" がちょうど1つ、で比べる。そのままの文字が同じかも出す（参考）。
const keyPaths = (o, p, out) => { if (o && typeof o === 'object') { if (Array.isArray(o)) { o.forEach((v, i) => keyPaths(v, p + '[]', out)); } else for (const k of Object.keys(o)) { out.add(p + '.' + k); keyPaths(o[k], p + '.' + k, out); } } return out; };
const noMode = s => { const o = JSON.parse(s); if (o.state && o.state.npb) delete o.state.npb.ci4Mode; return JSON.stringify(o); };
const nKey = s => (s.match(/"ci4Mode":"strict"/g) || []).length;
const fp = async H => { const g = await run(H, 'getCi4Guard', { mode: 'strict' }); const s = H.saveText(); return { save: hh(s), saveNoMode: hh(noMode(s)), nStrictKey: nKey(s), bytes: Buffer.byteLength(s), rng: String(H._rngState()), autoStrict: g && g.ok !== false ? hh(JSON.stringify(g.auto)) : null, auto: g && g.auto ? { n: g.auto.n, req: g.auto.reqCenter, agr: g.auto.agrCenter, alt: g.auto.altCenter } : null, hasKey: /"ci4Mode"/.test(s) }; };
const R = {}, why = {};
const put = (k, pass, w) => { R[k] = !!pass; why[k] = w; console.log((pass ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(w).slice(0, 300)); };
(async () => {
  fs.mkdirSync(W, { recursive: true });
  // ---- U：getN の包み ----
  { const H = mk(hdNew, 601); await must(H, 'newSeason', { team: 'G' });
    const G = H.G, st = G.state, getN = H.ev('getN'), N0 = st.npb, u = {};
    // U2：リーグのあるセーブ（キー無し）→ キー無しのまま
    delete N0.ci4Mode; getN(G, true); u.U2 = { after: st.npb.ci4Mode === undefined ? null : st.npb.ci4Mode, same: st.npb === N0 };
    // U3：リーグのあるセーブで create 偽 → キー無しのまま
    getN(G, false); u.U3 = { after: st.npb.ci4Mode === undefined ? null : st.npb.ci4Mode };
    // U4：shadow のセーブ → shadow のまま
    N0.ci4Mode = 'shadow'; getN(G, true); u.U4 = { after: st.npb.ci4Mode }; N0.ci4Mode = 'strict';
    // U5：リーグの無いセーブで create 偽 → null・何も作らない
    st.npb = undefined; const r5 = getN(G, false); u.U5 = { ret: r5 === null ? null : typeof r5, npb: st.npb === undefined ? null : typeof st.npb };
    // U1：リーグの無いセーブで create 真 → strict
    const N1 = getN(G, true); u.U1 = { after: N1 && N1.ci4Mode, made: !!(N1 && N1 !== N0 && N1.L && N1.L.teams) };
    st.npb = N0; getN(G, true);
    put('U1_new_league_strict', u.U1.after === 'strict' && u.U1.made, u.U1);
    put('U2_existing_keyless_stays', u.U2.after === null && u.U2.same, u.U2);
    put('U3_create_false_untouched', u.U3.after === null, u.U3);
    put('U4_shadow_stays', u.U4.after === 'shadow', u.U4);
    put('U5_no_league_create_false', u.U5.ret === null && u.U5.npb === null, u.U5); }
  // ---- T2：newSeason の4つの設定 ----
  { const cases = [['G', 2004], ['T', 2011], ['H', 2007], [null, null]], out = [];   // 4つ目：監督モードの既定（newSeason に設定を渡さない）
    for (const [team, y] of cases) { const H = mk(hdNew, 601); await must(H, 'newSeason', team ? cfgOf(team, y) : {}); const m = await must(H, 'getCi4Mode', {}); const N = H._N();
      out.push({ team, y, mode: m.mode, inSave: m.inSave, key: N.ci4Mode, myGames: H._myGames(N), year: N.S ? N.S.y : null }); }
    put('T2_newSeason_strict', out.every(x => x.mode === 'strict' && x.inSave === true && x.key === 'strict' && x.myGames === 0), out); }
  // ---- T3・T4 ----
  { const t3 = [], t4 = [];
    for (const [y, seed] of [[2004, 601], [2011, 602]]) {
      const A = mk(hdNew, seed); await must(A, 'newSeason', cfgOf('G', y)); await must(A, 'advanceExactGames', { n: GAMES }); const fa = await fp(A);
      const B = mk(hdBase, seed); await must(B, 'newSeason', cfgOf('G', y)); await must(B, 'setCi4Mode', { mode: 'strict' }); await must(B, 'advanceExactGames', { n: GAMES }); const fb = await fp(B);
      t3.push({ y, seed, newDefault: fa, baseStrict: fb, sameRaw: fa.save === fb.save, same: fa.saveNoMode === fb.saveNoMode && fa.nStrictKey === 1 && fb.nStrictKey === 1 && fa.rng === fb.rng && fa.autoStrict === fb.autoStrict });
      const C = mk(hdNew, seed); await must(C, 'newSeason', cfgOf('G', y)); await must(C, 'setCi4Mode', { mode: 'legacy' }); await must(C, 'advanceExactGames', { n: GAMES }); const fc = await fp(C);
      const D = mk(hdBase, seed); await must(D, 'newSeason', cfgOf('G', y)); await must(D, 'advanceExactGames', { n: GAMES }); const fd = await fp(D);
      t4.push({ y, seed, newLegacy: fc, baseDefault: fd, same: fc.save === fd.save && fc.rng === fd.rng, noKey: !fc.hasKey && !fd.hasKey }); }
    put('T3_strict_same_as_base', t3.every(x => x.same && x.newDefault.hasKey), t3);
    put('T4_legacy_same_as_base', t4.every(x => x.same && x.noKey), t4); }
  // ---- T5：前の版のセーブ ----
  { const f0 = path.join(W, 'base_keyless.json'), f1 = path.join(W, 'new_strict.json');
    const B0 = mk(hdBase, 601); await must(B0, 'newSeason', { team: 'G' }); await must(B0, 'advanceExactGames', { n: 3 }); await must(B0, 'exportSave', { path: f0 });
    const B1 = mk(hdBase, 601); await must(B1, 'loadSave', { path: f0 }); await must(B1, 'advanceExactGames', { n: 10 }); const fb = await fp(B1);
    const N1 = mk(hdNew, 601); await must(N1, 'loadSave', { path: f0 }); const m1 = await must(N1, 'getCi4Mode', {}); await must(N1, 'advanceExactGames', { n: 10 }); const fn = await fp(N1);
    const S0 = mk(hdNew, 601); await must(S0, 'newSeason', { team: 'G' }); await must(S0, 'advanceExactGames', { n: 3 }); await must(S0, 'exportSave', { path: f1 });
    const S1 = mk(hdNew, 601); await must(S1, 'loadSave', { path: f1 }); const m2 = await must(S1, 'getCi4Mode', {});
    const w = { oldLoad: { mode: m1.mode, inSave: m1.inSave }, same10: fn.save === fb.save && fn.rng === fb.rng, keyAfter: fn.hasKey, base: fb, new: fn, strictReload: { mode: m2.mode, inSave: m2.inSave } };
    put('T5_old_save_legacy', m1.mode === 'legacy' && m1.inSave === false && w.same10 && !fn.hasKey && m2.mode === 'strict' && m2.inSave === true, w); }
  // ---- T8：セーブの大きさとキー ----
  { const A = mk(hdNew, 601); await must(A, 'newSeason', { team: 'G' }); const sa = A.saveText();
    const B = mk(hdBase, 601); await must(B, 'newSeason', { team: 'G' }); const sd = B.saveText(); await must(B, 'setCi4Mode', { mode: 'strict' }); const sb = B.saveText();
    const kA = [...keyPaths(JSON.parse(sa), '', new Set())].sort(), kB = [...keyPaths(JSON.parse(sb), '', new Set())].sort(), kD = new Set(keyPaths(JSON.parse(sd), '', new Set()));
    const onlyA = kA.filter(k => !kB.includes(k)), onlyB = kB.filter(k => !kA.includes(k)), addVsDefault = kA.filter(k => !kD.has(k));
    const w = { sameKeysAsBaseStrict: !onlyA.length && !onlyB.length, onlyNew: onlyA.slice(0, 10), onlyBaseStrict: onlyB.slice(0, 10), addVsBaseDefault: addVsDefault, sameTextAsBaseStrict: sa === sb, sameNoMode: noMode(sa) === noMode(sb),
      bytesNew: Buffer.byteLength(sa), bytesBaseStrict: Buffer.byteLength(sb), bytesBaseDefault: Buffer.byteLength(sd), diff: Buffer.byteLength(sa) - Buffer.byteLength(sd), keyLen: Buffer.byteLength(',"ci4Mode":"strict"') };
    put('T8_no_new_key', w.sameKeysAsBaseStrict && JSON.stringify(addVsDefault) === JSON.stringify(['.state.npb.ci4Mode']), w); }
  const o = { tool: 'b2a4_hl', ver: 1, hdNew: path.basename(path.resolve(hdNew)), hdBase: path.basename(path.resolve(hdBase)), games: GAMES, ...R, why };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log('B2A4_HL', Object.values(R).filter(Boolean).length + '/' + Object.keys(R).length, 'FAIL', Object.keys(R).filter(k => !R[k]).join(',') || 'none');
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
