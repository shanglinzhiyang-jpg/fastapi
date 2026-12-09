// CI4 PRG2 PRG-2.4（計画 §10 D45 の equiv。試験の前に書いた）：O57zh4f（headless172f）と対照 headless172f0（prg2_ctrl_f0.py で作る。新4・新5 の足した文面なし・
//  D44 の finishSame/finishDiff と D45 の PAIR-07 の brk・PRG2_SKIP_TPL の XSEQ-01-1〜3・TSU-13 なし。上書きの表の drop・forbids は同じ）で、
//  同じ種・同じ球団・同じモードの新しいシーズンを 1 試合ずつ進め、出る理由の文を比べる。ゲームのコードは変えない（読むだけ）。prg2_equiv_d44.js の写し。
//  決まり（計画 D45。prg2_equiv_d44.js から変えた所）：
//   (1) 記録の文（mode record）：getPitchReasons（tier short・standard・detail）の答えの JSON 全部から理由ごとの cand（候補の数）の欄だけを除いた物が同じ
//       （意味 ID・文面 ID・文・full・orig・ok・why・rule・phase・actor・excluded・near と行・試合の欄）。prg2GameText(record) も同じ。ちがいは 0。
//       cand は理由ごとに「O57zh4f が対照以上」（O57zh4f が少ない理由は 0）。多い・同じの数も書く。
//   (2) 選ぶ文（mode select）：行ごと・理由ごとに（意味 ID・文面 ID・文・ok・why）を比べ、ちがう理由を次のどれかに分ける。
//       add   ：どちらかの文面 ID が 新4・新5 の足した文面（文面_*.tsv に名のある文面。対照には無い）。上書きの表の文面は両方に同じ形であるので add に数えない（d44 の道具より厳しい）
//       skip  ：対照で記録の文にもどった（対照の why が 'skip'）
//       fb    ：対照の文面 ID が表示の層の除外の文面（D44 の finishSame・finishDiff の 9 つ、D45 の XSEQ-01-1〜3・TSU-13・PAIR-07-1〜5）で、O57zh4f はそれを選んでいない
//       carry ：上の 3 つのどれでもなく、同じ試合・同じ守備の球団の行の並びで、add・skip・fb のちがいがある行から 1〜8 行あと
//       carry0：同じ行の、ほかの理由。carry とは別に数える
//       other ：どれでもない
//     合格：(1) のちがい 0・cand が少ない理由 0、other 0、取りちがえの確かめ（対照にだけ関数 prg2CtrlF0 がある・PRG2_V と PRG2_DICT が同じ）、各モード 20 試合。
//     carry0 を other に数える厳しい読み方でも合うかを strictPass に書く（報告に両方を書く）。
//  node prg2_equiv_d45.js <headless172f> <headless172f0> <辞書の dir> <out.json> [--games 20] [--seed 601] [--team G] [--modes strict,legacy]
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i > 2 ? a[i + 1] : d; };
const [hdA, hdB, dicRoot, out] = a, maxG = Number(opt('games', 20)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), modes = String(opt('modes', 'strict,legacy')).split(',');
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const strip = r => { const o = Object.assign({}, r); delete o.ok; delete o.ms; delete o.elapsedMs; delete o.requestId; return o; };
const ADD = new Set();
for (const d of ['新4', '新5']) for (const f of fs.readdirSync(path.join(dicRoot, d)).filter(f => /^文面_.*\.tsv$/.test(f))) {
  const L = fs.readFileSync(path.join(dicRoot, d, f), 'utf8').split('\n').filter(Boolean); const h = L[0].split('\t'), iv = h.indexOf('variantId'); if (iv < 0) throw new Error('STOP variantId の欄が無い ' + f);
  for (const l of L.slice(1)) { const v = l.split('\t')[iv]; if (v) ADD.add(v); } }
const FB = new Set(['TAN-01', 'TAN-11', 'XSEQ-10-1', 'XSEQ-10-2', 'XSEQ-10-3', 'TSU-13', 'TSU-01', 'NIS-01', 'TAN-05', 'XSEQ-01-1', 'XSEQ-01-2', 'XSEQ-01-3', 'PAIR-07-1', 'PAIR-07-2', 'PAIR-07-3', 'PAIR-07-4', 'PAIR-07-5']);
// (1) の比べ：理由ごとの cand を除いた JSON と、cand の並び
const noCand = r => JSON.stringify(r, (k, v) => (k === 'cand' ? undefined : v));
const cands = r => { const o = []; for (const g of r.games || []) for (const row of g.rows || []) for (const x of row.reasons || []) o.push(Number(x.cand)); return o; };
const key = x => JSON.stringify([x.meaningId, x.variantId, x.text, x.ok, x.why]);
(async () => {
  const t0 = Date.now(), res = { tool: 'prg2_equiv_d45', ver: 1, hdF: path.basename(hdA), hdF0: path.basename(hdB), seed, team, games: maxG, addVariants: ADD.size, modes: {}, ex: { other: [], carry0: [], skip: [], fb: [], add: [], recDiff: [], candLess: [] } };
  for (const mode of modes) {
    const mk = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
    const HA = mk(hdA), HB = mk(hdB), m = { games: 0, rows: 0, reasons: 0, recCalls: 0, recDiff: 0, rowsDiff: 0, cand: { more: 0, same: 0, less: 0, lenDiff: 0 }, cls: { add: 0, skip: 0, fb: 0, carry: 0, carry0: 0, other: 0 }, byTier: {}, recGameDiff: 0 };
    for (const H of [HA, HB]) { await run(H, 'newSeason', { team }); await run(H, 'setCi4Mode', { mode }); const g = await run(H, 'getCi4Mode', {}); if (g.mode !== mode) throw new Error('STOP モード ' + g.mode); }
    m.v = [HA.ev('PRG2_V'), HB.ev('PRG2_V')]; m.dict = [HA.ev('PRG2_DICT'), HB.ev('PRG2_DICT')]; m.marker = [HA.ev('typeof prg2CtrlF0'), HB.ev('typeof prg2CtrlF0')];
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
          const rowsA = PA.games[0].rows, rowsB = PB.games[0].rows, bt = m.byTier[tier] || (m.byTier[tier] = { add: 0, skip: 0, fb: 0, carry: 0, carry0: 0, other: 0, reasons: 0 });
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
              else if (FB.has(y.variantId) && x.variantId !== y.variantId) c = 'fb';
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
  const base = M.length === modes.length && M.every(m => m.games >= maxG && m.recGameDiff === 0 && m.recDiff === 0 && m.recCalls > 0 && m.cand.less === 0 && m.cand.lenDiff === 0 && m.v[0] === m.v[1] && m.dict[0] === m.dict[1] && m.marker[0] === 'undefined' && m.marker[1] === 'function');
  res.pass = base && M.every(m => m.cls.other === 0);
  res.strictPass = base && M.every(m => m.cls.other === 0 && m.cls.carry0 === 0);
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  process.stdout.write('PRG2_EQUIV_D45 ' + (res.pass ? 'PASS' : 'FAIL') + ' strict=' + (res.strictPass ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(Object.fromEntries(Object.entries(res.modes).map(([k, m]) => [k, { games: m.games, rows: m.rows, reasons: m.reasons, recDiff: m.recDiff, cand: m.cand, recGameDiff: m.recGameDiff, rowsDiff: m.rowsDiff, cls: m.cls, marker: m.marker }]))) + '\n');
  process.exit(0);
})().catch(e => { process.stderr.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
