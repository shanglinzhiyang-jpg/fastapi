// CI4 PRG2 PRG-2.5（計画 §10 D46 の equiv。試験の前に書いた。書いた時刻は commit を見ること）：O57zh4h（headless172h）と対照 headless172h0（prg2_ctrl_g0.py で作る。新6 の足した文面〔代わりの文面〕なし・
//  D46 の表示の除外〔PRG2_TPL_FB の relFirst・firstPitch・outer2・slowPrev・slowTgt・priorDiff・ABE-08 の behind〕なし・lastDep は D45 の形。上書きの表と門 版9 は同じ）で、
//  同じ種・同じ球団・同じモードの新しいシーズンを 1 試合ずつ進め、出る理由の文を比べる。ゲームのコードは変えない（読むだけ）。prg2_equiv_d45.js の写し（prg2_equiv_d45.js は変えない）。
//  決まり（計画 D46。prg2_equiv_d45.js から変えた所だけ）：
//   (1) 記録の文：d45 と同じ（cand を除いて同じ・cand は O57zh4h が対照以上）。
//   (2) 選ぶ文の分け方：
//       add   ：どちらかの文面 ID が 新6 の足した文面（文面_*.tsv に名のある文面。対照には無い）
//       skip  ：対照で記録の文にもどった（対照の why が 'skip'。D45 の lastDep で新しい文面が全部外れた行をふくむ）
//       fb    ：対照の文面 ID が D46 の表示の除外の文面（下の FB_D46 の既存の文面か、O57zh4h の prevClaim〔前の球を言う新しい文面。O57zh4h の PRG2_IDX から読む〕）で、O57zh4h はそれを選んでいない
//       carry・carry0・other：d45 と同じ
//     合格：d45 と同じ（取りちがえの確かめは 対照にだけ関数 prg2CtrlG0 がある）。
//   D46 の追記 4（試験の前）：fb に PRG2_TPL_FB の notPF・notPF2・notPFany・miss2 の文面と、O57zh4h の PRG2_SKIP_TPL にだけある文面（追記 4 の 11 文面）を足す（O57zh4h から読む）。
//   D46 の追記 6（試験の前。審査 2 回目の重 1・中 4）：対照は断りの文（PRG2_HIDE_TEXT）と条件で選ぶ守り（oldForced）と追記 6 の SKIP の足しを持たない（prg2_ctrl_g0.py）。分け方に 2 つ足す（どちらも原因を行の記録で確かめる）：
//       hide  ：O57zh4h が断りの文（hidden）で、原因が対照の文面 ID が fb の表にある物か、守りの形（下の guard の条件が成り立つ）。原因の無い断りの文は other
//       guard ：O57zh4h は断りの文でなく、対照が既存の文面（1035 の文面）を選んだ行で、その規則が前の球を読む条件の規則で、行の記録（g.rows の同じ球団・同じ打席の前の行の forced）で
//               条件の深さ（l＝前の行・v＝前の行か前の前の行・any＝この打席の前の行のどれか）に指定の球がある
//     skip の分け方（対照が記録の文にもどった行）は前のとおり先に見る（O57zh4h はその行で断りの文か別の候補）
//   D46 の追記 7（試験の前・厳しくする向き。審査 3 回目の軽 6）：hide の守りの原因は対照の文面が既存の文面（OLD）の時だけ。hide を原因ごと（hideBy の fb・guard）に数える。
//     guard は O57zh4h の文面が既存の文面でない時だけ（守りの行で同じ規則の別の既存の文面が出た物は guard に入れず、other か carry になる）
//  node prg2_equiv_d46.js <headless172h> <headless172h0> <辞書の dir> <out.json> [--games 20] [--seed 601] [--team G] [--modes strict,legacy]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i > 2 ? a[i + 1] : d; };
const [hdA, hdB, dicRoot, out] = a, maxG = Number(opt('games', 20)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), modes = String(opt('modes', 'strict,legacy')).split(',');
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const strip = r => { const o = Object.assign({}, r); delete o.ok; delete o.ms; delete o.elapsedMs; delete o.requestId; return o; };
const ADD = new Set();
for (const d of ['新6']) for (const f of fs.readdirSync(path.join(dicRoot, d)).filter(f => /^文面_.*\.tsv$/.test(f))) {
  const L = fs.readFileSync(path.join(dicRoot, d, f), 'utf8').split('\n').filter(Boolean); const h = L[0].split('\t'), iv = h.indexOf('variantId'); if (iv < 0) throw new Error('STOP variantId の欄が無い ' + f);
  for (const l of L.slice(1)) { const v = l.split('\t')[iv]; if (v) ADD.add(v); } }
const FB_D46 = ['XPITCH-10-1', 'XPITCH-10-2', 'XPITCH-10-3', 'XBAT-09-1', 'XBAT-09-2', 'SIDE-02-1', 'SIDE-02-2', 'SIDE-02-3', 'SIDE-02-4', 'SIDE-02-5', 'REACT-02-1', 'REACT-02-2', 'REACT-02-3', 'REACT-02-4', 'REACT-02-5',
  'SPEED-02-1', 'SPEED-02-2', 'SPEED-02-3', 'SPEED-02-4', 'SPEED-02-5', 'SPEED-04-1', 'SPEED-04-2', 'SPEED-04-3', 'SPEED-04-4', 'SPEED-04-5', 'TAN-14', 'ABE-08'];
const FB = new Set(FB_D46);   // prevClaim は下で O57zh4h から足す
const SKA = new Set();   // D46 の追記 9：O57zh4h の PRG2_SKIP_TPL（印の種類ごとの照らし hcMisK に使う）
// (1) の比べ：理由ごとの cand を除いた JSON と、cand の並び
const noCand = r => JSON.stringify(r, (k, v) => (k === 'cand' ? undefined : v));
const cands = r => { const o = []; for (const g of r.games || []) for (const row of g.rows || []) for (const x of row.reasons || []) o.push(Number(x.cand)); return o; };
const key = x => JSON.stringify([x.meaningId, x.variantId, x.text, x.ok, x.why]);
(async () => {
  const t0 = Date.now(), res = { tool: 'prg2_equiv_d46', ver: 2, add6: 1, hdF: path.basename(hdA), hdF0: path.basename(hdB), seed, team, games: maxG, addVariants: ADD.size, modes: {}, ex: { other: [], carry0: [], skip: [], fb: [], add: [], hide: [], guard: [], recDiff: [], candLess: [], hcMis: [], hcMisK: [] } };
  for (const mode of modes) {
    const mk = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
    const HA = mk(hdA), HB = mk(hdB), m = { games: 0, rows: 0, reasons: 0, recCalls: 0, recDiff: 0, rowsDiff: 0, cand: { more: 0, same: 0, less: 0, lenDiff: 0 }, cls: { add: 0, skip: 0, fb: 0, hide: 0, guard: 0, carry: 0, carry0: 0, other: 0 }, byTier: {}, recGameDiff: 0, hideNoCause: 0, hcMis: 0, hcMisK: 0, hideBy: { fb: 0, guard: 0 } };
    for (const H of [HA, HB]) { await run(H, 'newSeason', { team }); await run(H, 'setCi4Mode', { mode }); const g = await run(H, 'getCi4Mode', {}); if (g.mode !== mode) throw new Error('STOP モード ' + g.mode); }
    m.v = [HA.ev('PRG2_V'), HB.ev('PRG2_V')]; m.dict = [HA.ev('PRG2_DICT'), HB.ev('PRG2_DICT')]; m.marker = [HA.ev('typeof prg2CtrlG0'), HB.ev('typeof prg2CtrlG0')];
    { const pc = HA.ev('(prg2Index(), PRG2_IDX.prevClaim ? [...PRG2_IDX.prevClaim] : null)'); if (!Array.isArray(pc)) throw new Error('STOP O57zh4h の prevClaim が読めない'); for (const v of pc) FB.add(v); m.prevClaim = pc.length;
      const pc0 = HB.ev('(prg2Index(), PRG2_IDX.prevClaim ? [...PRG2_IDX.prevClaim] : null)'); m.prevClaimCtrl = Array.isArray(pc0) ? pc0.length : null; }
    // D46 の追記 4：PRG2_TPL_FB の notPF・notPF2・notPFany・miss2 の既存の文面と、O57zh4h の PRG2_SKIP_TPL にあって対照に無い文面も fb に数える（O57zh4h から読む）
    { const fb4 = HA.ev("Object.keys(PRG2_TPL_FB).filter(k => { const f = PRG2_TPL_FB[k]; return !!(f.notPF || f.notPF2 || f.notPFany || f.miss2); })"), skA = HA.ev('[...PRG2_SKIP_TPL]'), skB = HB.ev('[...PRG2_SKIP_TPL]');
      if (!Array.isArray(fb4) || !Array.isArray(skA) || !Array.isArray(skB)) throw new Error('STOP 追記 4 の除外の表が読めない'); const sB = new Set(skB), skAdd = skA.filter(v => !sB.has(v));
      for (const v of fb4) FB.add(v); for (const v of skAdd) FB.add(v); m.fb4 = fb4.length; m.skipAdd4 = skAdd; for (const v of skA) SKA.add(v); }
    // D46 の追記 6：前の球を読む条件の規則の深さ（O57zh4h の PRG2_LAST_CONDS・PRG2_LAST_V・PRG2_LAST_ANY から読む）と既存の文面の ID
    const KIND = HA.ev("(() => { const X = prg2Index(), o = {}; for (const [c, R] of X.rules) if (R.rule[4].some(k => PRG2_LAST_CONDS.has(k))) o[c] = R.rule[4].some(k => PRG2_LAST_ANY.has(k)) ? 'any' : R.rule[4].some(k => PRG2_LAST_V.has(k)) ? 'v' : 'l'; return o; })()"),
      OLD = new Set(HA.ev('[...prg2Index().tpl.keys()]') || []), hideTxt = HA.ev('typeof PRG2_HIDE_TEXT === "string" ? PRG2_HIDE_TEXT : null');
    if (!KIND || typeof KIND !== 'object' || OLD.size !== 1035 || !hideTxt) throw new Error('STOP 追記 6 の表が読めない'); m.kindRules = Object.keys(KIND).length; m.hideCtrl = HB.ev('typeof PRG2_HIDE_TEXT');
    // 行の記録から、行ごとの前の行・前の前の行・この打席の前の行の forced（prg2Game の M.pa と同じ数え方。例外の行もふくむ全部の行の順）
    const depthOf = rows => { const o = new Map(), pa = new Map(); for (const x of rows || []) { if (!x) continue; const P = pa.get(x.team), same = P && P.pa === x.pa ? P.a : null;
        o.set(String(x.id), { pF: !!(same && same[same.length - 1].f), pF2: !!(same && same.length > 1 && same[same.length - 2].f), pFany: !!(same && P.fa) });
        const f = x.forced ? 1 : 0; if (same) { same.push({ f }); if (same.length > 2) same.shift(); if (f) P.fa = 1; } else pa.set(x.team, { pa: x.pa, a: [{ f }], fa: f }); } return o; };
    const guardOn = (dp, code) => { const k = KIND[code]; if (!k || !dp) return false; return k === 'l' ? dp.pF : k === 'v' ? (dp.pF || dp.pF2) : (dp.pF || dp.pF2 || dp.pFany); };
    const seen = new Set();
    for (let step = 0; step < 400 && m.games < maxG; step++) {
      const rA = await run(HA, 'advanceExactGames', { n: 1 }), rB = await run(HB, 'advanceExactGames', { n: 1 });
      if (!rA.gamesAdvanced && !rB.gamesAdvanced) break;
      const NA = HA._N(), NB = HB._N(), recA = (NA.S.ai1035 && NA.S.ai1035.recent) || [], recB = (NB.S.ai1035 && NB.S.ai1035.recent) || [];
      for (const g of recA.filter(g => g && !seen.has(g.key))) {
        seen.add(g.key); m.games++;
        const gB = recB.find(z => z && z.key === g.key);
        if (!gB || JSON.stringify(g.rows) !== JSON.stringify(gB.rows)) { m.recGameDiff++; continue; }
        m.rows += g.rows.filter(Boolean).length;
        for (const tier of ['short', 'standard', 'detail']) {
          // (1) 記録の文
          HA.ev('PRG2_MEMO.clear()'); HB.ev('PRG2_MEMO.clear()');
          const QA = strip(await run(HA, 'getPitchReasons', { game: g.key, tier, mode: 'record', limit: 5000 })), QB = strip(await run(HB, 'getPitchReasons', { game: g.key, tier, mode: 'record', limit: 5000 }));
          m.recCalls++; if (noCand(QA) !== noCand(QB)) { m.recDiff++; if (res.ex.recDiff.length < 5) res.ex.recDiff.push({ mode, tier, game: g.key }); }
          const cA = cands(QA), cB = cands(QB); if (cA.length !== cB.length) m.cand.lenDiff++;
          for (let q = 0; q < Math.min(cA.length, cB.length); q++) { if (cA[q] > cB[q]) m.cand.more++; else if (cA[q] === cB[q]) m.cand.same++; else { m.cand.less++; if (res.ex.candLess.length < 10) res.ex.candLess.push({ mode, tier, game: g.key, q, f: cA[q], f0: cB[q] }); } }
          // (2) 選ぶ文
          HA.ev('PRG2_MEMO.clear()'); HB.ev('PRG2_MEMO.clear()');
          const PA = await run(HA, 'getPitchReasons', { game: g.key, tier, mode: 'select', limit: 5000 }), PB = await run(HB, 'getPitchReasons', { game: g.key, tier, mode: 'select', limit: 5000 });
          const rowsA = PA.games[0].rows, rowsB = PB.games[0].rows, bt = m.byTier[tier] || (m.byTier[tier] = { add: 0, skip: 0, fb: 0, hide: 0, guard: 0, carry: 0, carry0: 0, other: 0, reasons: 0 }), DP = depthOf(g.rows);
          if (rowsA.length !== rowsB.length || rowsA.some((r, i) => r.id !== rowsB[i].id)) throw new Error('STOP 行の並びがちがう ' + g.key);
          const idxInTeam = new Map(), lastCause = {};   // 球団ごとの行の番号・原因のちがいがあった最後の行の番号
          const cnt = {}; rowsA.forEach((r, i) => { cnt[r.team] = (cnt[r.team] || 0); idxInTeam.set(i, cnt[r.team]++); });
          for (let i = 0; i < rowsA.length; i++) {
            const ra = rowsA[i], rb = rowsB[i], ti = idxInTeam.get(i); let rowCause = false, rowDiff = false;
            if (ra.reasons.length !== rb.reasons.length) throw new Error('STOP 理由の数がちがう ' + ra.id);
            const pend = [];
            for (let k = 0; k < ra.reasons.length; k++) {
              const x = ra.reasons[k], y = rb.reasons[k]; bt.reasons++; if (tier === 'standard') m.reasons++;
              if (key(x) === key(y)) continue;
              rowDiff = true;
              let c = null;
              if (ADD.has(x.variantId) || ADD.has(y.variantId)) c = 'add';
              else if (y.why === 'skip') c = 'skip';
              else if (x.hidden) { const code = String(y.meaningId || '').startsWith('R.') ? y.meaningId.slice(2) : null;   // D46 の追記 6
                // 追記 7（審査 3 回目の軽 6。厳しくする向き）：原因を旗（対照の文面が FB の表）と守り（対照の文面が既存の文面 OLD で、行の深さで守りが働く）に分けて数える。
                //   守りは既存の文面だけを外すので、守りの原因は OLD.has(y.variantId) を要る
                const hf = FB.has(y.variantId), hg = OLD.has(y.variantId) && guardOn(DP.get(String(ra.id)), code);
                if (x.full === hideTxt && !y.hidden && (hf || hg)) { c = 'hide'; m.hideBy[hf ? 'fb' : 'guard']++;
                  // 追記 8（審査 4 回目の軽 3。試験の前・厳しくする向き）：O57zh4h の原因の印 hc が、ここで見つけた原因と合うこと（fb→skip・flag・last のどれか、守り→guard）。合わない数 hcMis は 0 が決まり
                  const tg = new Set(String(x.hc || '').split('+').filter(Boolean)), okF = hf && (tg.has('skip') || tg.has('flag') || tg.has('last')), okG = hg && tg.has('guard');
                  if (!okF && !okG) { m.hcMis++; if (res.ex.hcMis.length < 8) res.ex.hcMis.push({ mode, tier, row: ra.id, hc: x.hc, hf, hg, f0: [y.variantId, y.text] }); }
                  // 追記 9（審査 5 回目の軽 5。試験の前・厳しくする向き）：対照の文面の種類ごとに合うはずの印を 1 つに決める。モジュールは 1035 の文面を skip（PRG2_SKIP_TPL）→ guard → flag の順に見るので、
                  //   既存の文面なら PRG2_SKIP_TPL→skip・守りの形→guard・ほか→flag。新しい文面（prevClaim）なら last か claim（前の球の除外か主張の照らし）。合わない数 hcMisK は 0 が決まり
                  const expK = OLD.has(y.variantId) ? (SKA.has(y.variantId) ? 'skip' : hg ? 'guard' : 'flag') : null, okK = expK ? tg.has(expK) : (tg.has('last') || tg.has('claim'));
                  if (!okK) { m.hcMisK++; if (res.ex.hcMisK.length < 8) res.ex.hcMisK.push({ mode, tier, row: ra.id, hc: x.hc, exp: expK || 'last|claim', hf, hg, f0: [y.variantId, y.text] }); } } else m.hideNoCause++; }
              else if (FB.has(y.variantId) && x.variantId !== y.variantId) c = 'fb';
              else if (OLD.has(y.variantId) && !OLD.has(x.variantId) && x.variantId !== y.variantId && guardOn(DP.get(String(ra.id)), String(y.meaningId || '').slice(2))) c = 'guard';
              if (c) { rowCause = true; m.cls[c]++; bt[c]++; if (res.ex[c].length < 8) res.ex[c].push({ mode, tier, row: ra.id, f: [x.variantId, x.text, x.why], f0: [y.variantId, y.text, y.why] }); }
              else pend.push([x, y]);
            }
            for (const [x, y] of pend) {
              let c;
              if (rowCause) c = 'carry0';
              else if (lastCause[ra.team] != null && ti - lastCause[ra.team] >= 1 && ti - lastCause[ra.team] <= 8) c = 'carry';
              else c = 'other';
              m.cls[c]++; bt[c]++;
              if ((c === 'other' || c === 'carry0') && res.ex[c].length < 20) res.ex[c].push({ mode, tier, row: ra.id, lastCause: lastCause[ra.team] != null ? ti - lastCause[ra.team] : null, e: [x.meaningId, x.variantId, x.text, x.why], e0: [y.meaningId, y.variantId, y.text, y.why] });
            }
            if (rowDiff) m.rowsDiff++;
            if (rowCause) lastCause[ra.team] = ti;
          }
        }
        const fA = HA.ev('((g, md) => { PRG2_MEMO.clear(); return JSON.stringify(prg2GameText(g, md)); })'), fB = HB.ev('((g, md) => { PRG2_MEMO.clear(); return JSON.stringify(prg2GameText(g, md)); })');
        m.recCalls++; if (fA(g, 'record') !== fB(gB, 'record')) m.recDiff++;
      }
    }
    res.modes[mode] = m;
  }
  res.sec = Math.round((Date.now() - t0) / 1000);
  const M = Object.values(res.modes);
  const base = M.length === modes.length && M.every(m => m.games >= maxG && m.hideNoCause === 0 && m.hcMis === 0 && m.hcMisK === 0 && m.hideCtrl === 'undefined' && m.recGameDiff === 0 && m.recDiff === 0 && m.recCalls > 0 && m.cand.less === 0 && m.cand.lenDiff === 0 && m.v[0] === m.v[1] && m.dict[0] === m.dict[1] && m.marker[0] === 'undefined' && m.marker[1] === 'function');
  res.pass = base && M.every(m => m.cls.other === 0);
  res.strictPass = base && M.every(m => m.cls.other === 0 && m.cls.carry0 === 0);
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  process.stdout.write('PRG2_EQUIV_D46 ' + (res.pass ? 'PASS' : 'FAIL') + ' strict=' + (res.strictPass ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(Object.fromEntries(Object.entries(res.modes).map(([k, m]) => [k, { games: m.games, rows: m.rows, reasons: m.reasons, recDiff: m.recDiff, cand: m.cand, recGameDiff: m.recGameDiff, rowsDiff: m.rowsDiff, cls: m.cls, hideNoCause: m.hideNoCause, hideBy: m.hideBy, hcMis: m.hcMis, hcMisK: m.hcMisK, kindRules: m.kindRules, hideCtrl: m.hideCtrl, marker: m.marker, prevClaim: m.prevClaim }]))) + '\n');
  process.exit(0);
})().catch(e => { process.stderr.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
