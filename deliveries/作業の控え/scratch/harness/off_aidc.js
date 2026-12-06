// AI DIRECT COMMAND 1.0（ai-manager.mjs）の試験。本物のコマンドラインを、別のプロセスとして呼ぶ。
// node off_aidc.js <headlessDir> <workDir> <out.json> [full]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, wdir, outF, full] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, ok ? 'PASS' : 'FAIL', JSON.stringify(ev).slice(0, 1200)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
const hrms = () => Number(process.hrtime.bigint() / 1000000n); /* ゲームを読みこむと Date が決まった時計に置きかわるので、本物の時間は hrtime で測る */
const run = (args, opt = {}) => { const t0 = hrms(); const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: opt.timeout || 3600000 }); let j = null; try { j = JSON.parse(r.stdout); } catch (e) { j = { ok: false, parseError: String(e), stdout: String(r.stdout).slice(0, 300), stderr: String(r.stderr).slice(-600) }; } j._ms = hrms() - t0; j._exit = r.status; return j; };
const { DotHeadless } = require(HD + '/headless-api.js');
const stateOf = f => { const raw = JSON.parse(fs.readFileSync(f, 'utf8')), N = raw.state.npb, S = N.S || {}; return { h: sha(JSON.stringify([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.k, e.s, e.ls]), S.apa, S.awx, S.cres, N.hrp && N.hrp.y])), rng: sha(JSON.stringify(raw.meta.rng)), day: raw.state.day, rev: raw.meta.revision }; };
const cpSave = (from, to) => { for (const s of ['', '.manifest.json']) if (fs.existsSync(from + s)) fs.copyFileSync(from + s, to + s); };
const LINEUP = 'p75,p74,p79,p77,p76,p81,p78,p72,p80';
/* 実際の打順が、指定した打順の順番どおりか（DHなしの試合は、DHの選手を抜いて投手が9番に入るので、投手以外が指定の順番の部分列ならよい） */
const inOrder = (used, want) => { const W = want.split(','), U0 = used.split(','), absent = W.filter(id => !U0.includes(id)); if (absent.length > 2) return false; /* けがや休養で1〜2人が代わることがある（ゲームの起用）。休んだ選手の打順に入った選手は代わりとみなし、それ以外の選手が固定の打順の順番どおりか */ const U = U0.filter((id, k) => !(k < W.length && absent.includes(W[k]) && id !== W[k])).filter(id => W.includes(id)); if (U.length < 7) return false; let j = 0; for (const id of U) { j = W.indexOf(id, j); if (j < 0) return false; j++; } return true; };
(async () => {
  // ---- 0. ヘルプとスキーマ（説明書と --help だけで使える） ----
  const h = run(['--help']), sc = run(['schema', '--save', path.join(wdir, 'none.json')]), ch = run(['advance', '--help']);
  rec('ADC-HELP', h.ok && h.help && Object.keys(h.help.commands).length >= 10 && sc.ok && sc.schema && sc.schema.title && ch.ok && /--games/.test(ch.help.options), { note: '--help でコマンドの一覧、<コマンド> --help でオプション、schema で応答の JSON スキーマ', commands: h.help && Object.keys(h.help.commands), schemaTitle: sc.schema && sc.schema.title });
  // ---- 1. 最初の完成条件：1995年阪神・ラッキーゾーンあり・固定打順・月末まで、1回のコマンドで確定レポートまで ----
  const A = path.join(wdir, 'a', 'cur.json'); fs.mkdirSync(path.dirname(A), { recursive: true });
  const i1 = run(['init', '--save', A, '--team', 'T', '--year', '1995', '--lucky-zone', 'on', '--games', '130', '--lineup', LINEUP, '--seed', '7', '--request-id', 'init-1']);
  const i2 = run(['init', '--save', A, '--team', 'T', '--year', '1995']);
  const m1 = run(['advance-month', '--save', A, '--report', 'full', '--request-id', 'month-1']);
  const st1 = run(['status', '--save', A]);
  const lu = (m1.report && m1.report.games || []).map(g => (g.lineup || []).map(x => x.id).join(','));
  const A2 = path.join(wdir, 'a2', 'cur.json'); fs.mkdirSync(path.dirname(A2), { recursive: true }); cpSave(A, A2); const nx = run(['advance', '--save', A2, '--days', '1', '--report', 'summary']); const nextDay = nx.range && nx.range.from || '';
  rec('ADC-FIRST', i1.ok && i1.revision === 1 && !i2.ok && i2.error.code === 'EXISTS' && m1.ok && m1.stopReason === 'month-end' && m1.gamesPlayed > 0 && m1.revision === 2 && m1.report && m1.report.standings && m1.report.players && m1.report.players.batters.length > 0 && lu.length > 0 && lu.filter(Boolean).every(x => inOrder(x, LINEUP)) && st1.ok && st1.status.settings.luckyZone === true && (m1.range.to || '').slice(0, 7) === '2004-04' && nextDay.slice(0, 7) === '2004-05',
    { note: '1回のコマンド（advance-month --report full）で、進行・集計・保存・返却まで。既存のセーブは init で上書きしない。固定打順が試合で使われ、ラッキーゾーンの設定が残る。月末をこえない（月末のあとの1日を進めると、その試合は5月）', initRev: i1.revision, initAgain: i2.error, stop: m1.stopReason, range: m1.range, games: m1.gamesPlayed, rev: m1.revision, record: m1.report && m1.report.team, lineupsUsed: [...new Set(lu)], luckyZone: st1.status && st1.status.settings.luckyZone, nextDay, ms: m1._ms, timing: m1.timingMs });
  // ---- 2. 一括と分割（1日ずつ別のコマンド）で、確定状態が同じ。間に読取（report・replay・highlights）をはさんでも変わらない ----
  const B1 = path.join(wdir, 'b1', 'cur.json'), B2 = path.join(wdir, 'b2', 'cur.json'), B3 = path.join(wdir, 'b3', 'cur.json'); for (const f of [B1, B2, B3]) { fs.mkdirSync(path.dirname(f), { recursive: true }); cpSave(A, f); }
  const D = 6, bA = run(['advance', '--save', B1, '--days', String(D), '--report', 'summary']);
  for (let i = 0; i < D; i++) run(['advance', '--save', B2, '--days', '1', '--report', 'none']);
  for (let i = 0; i < D; i++) { run(['advance', '--save', B3, '--days', '1', '--report', 'full']); run(['report', '--save', B3, '--type', 'full']); run(['report', '--save', B3, '--type', 'player', '--player', '川尻', '--split', 'all']); run(['highlights', '--save', B3]); run(['replay', '--save', B3, '--list']); }
  const s1 = stateOf(B1), s2 = stateOf(B2), s3 = stateOf(B3);
  rec('ADC-SPLIT', bA.ok && s1.h === s2.h && s1.rng === s2.rng && s1.h === s3.h && s1.rng === s3.rng && s1.day === s2.day, { note: `同じ範囲（ゲームの${D}日）を、1回で進めても、1日ずつ${D}回のコマンドで進めても、確定状態（順位・成績・試合記録・分析の記録）と乱数が同じ。読取のコマンドを間にはさんでも変わらない（canonical：1日ごとに読み直す進め方）`, batch: s1, split: s2, splitWithReads: s3 });
  // ---- 3. continuous（読み直さない）は、ヘッドレスで続けて進めた結果と同じ（＝ブラウザ版と同じ：EQ-O44） ----
  const C1 = path.join(wdir, 'c1', 'cur.json'); fs.mkdirSync(path.dirname(C1), { recursive: true }); cpSave(A, C1);
  const cA = run(['advance', '--save', C1, '--days', '4', '--mode', 'continuous', '--report', 'none']);
  const Hc = new DotHeadless({ seed: 7, quiet: true }); Hc.loadSave(A); for (let i = 0; i < 4; i++) Hc._day(); const tf = path.join(wdir, 'c1h.json'); Hc.meta = { ...(Hc.meta || {}), revision: stateOf(C1).rev }; Hc.exportSave(tf);
  rec('ADC-CONT', cA.ok && stateOf(C1).h === stateOf(tf).h && stateOf(C1).rng === stateOf(tf).rng, { note: '--mode continuous は、読み直さずに続けて進めたヘッドレスと同じ結果（ヘッドレスはブラウザ版と一致：EQ-O44）', cli: stateOf(C1), headless: stateOf(tf) });
  // ---- 4. 重複送信・revision ----
  const shaA0 = sha(fs.readFileSync(A)), rs = run(['advance-month', '--save', A, '--report', 'full', '--request-id', 'month-1']), shaA1 = sha(fs.readFileSync(A));
  const ru = run(['advance', '--save', A, '--games', '3', '--request-id', 'month-1']), rv = run(['advance', '--save', A, '--games', '3', '--expected-revision', '1']), shaA2 = sha(fs.readFileSync(A));
  rec('ADC-IDEM', rs.ok && rs.replayed === true && rs.revision === 2 && rs.gamesPlayed === m1.gamesPlayed && shaA0 === shaA1 && !ru.ok && ru.error.code === 'REQUEST_ID_REUSED' && !rv.ok && rv.error.code === 'REVISION_MISMATCH' && shaA2 === shaA0, { note: '同じ request-id・同じ引数の再送は確定済みの結果を返す（二重に進めない・セーブは変わらない）。同じ request-id で引数が違うとエラー。expected-revision が違うと何もしない', resend: { replayed: rs.replayed, rev: rs.revision }, reuse: ru.error, revision: rv.error, saveUnchanged: shaA0 === shaA2 });
  // ---- 5. ロック（同時更新）：生きている別の処理が持っているロック→拒否。止まった処理のロック→外して進める ----
  const L1 = path.join(wdir, 'l1', 'cur.json'); fs.mkdirSync(path.dirname(L1), { recursive: true }); cpSave(A, L1);
  const sleeper = cp.spawn(process.execPath, ['-e', 'setTimeout(()=>{},60000)']); fs.writeFileSync(L1 + '.lock', JSON.stringify({ pid: sleeper.pid }));
  const lk = run(['advance', '--save', L1, '--days', '1']); sleeper.kill(); await new Promise(r => setTimeout(r, 300));
  fs.writeFileSync(L1 + '.lock', JSON.stringify({ pid: 999999 })); const lk2 = run(['advance', '--save', L1, '--days', '1', '--report', 'none']);
  rec('ADC-LOCK', !lk.ok && lk.error.code === 'LOCKED' && lk2.ok && lk2.revision === 3 && !fs.existsSync(L1 + '.lock'), { note: '更新は同じセーブに1つだけ。ほかの処理が更新中なら拒否（何もしない）。止まった処理が残したロックは外して進める', live: lk.error, stale: { ok: lk2.ok, rev: lk2.revision } });
  // ---- 6. 異常終了からの復旧：書きかけ（マニフェストと合わないセーブ）→ 最後に確定したセーブにもどす。進行の途中で強制終了しても壊れない ----
  const K1 = path.join(wdir, 'k1', 'cur.json'); fs.mkdirSync(path.dirname(K1), { recursive: true }); cpSave(A, K1); fs.copyFileSync(K1, K1 + '.prev');
  const good = stateOf(K1); const raw = JSON.parse(fs.readFileSync(K1, 'utf8')); raw.state.day += 99; fs.writeFileSync(K1, JSON.stringify(raw));
  const ks = run(['status', '--save', K1]); const after = stateOf(K1);
  const K2 = path.join(wdir, 'k2', 'cur.json'); fs.mkdirSync(path.dirname(K2), { recursive: true }); cpSave(A, K2); const k2s = sha(fs.readFileSync(K2));
  const child = cp.spawn(process.execPath, [CLI, 'advance', '--save', K2, '--days', '5'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 9000)); child.kill('SIGKILL'); await new Promise(r => setTimeout(r, 500));
  const k2v = run(['verify', '--save', K2]), k2after = sha(fs.readFileSync(K2));
  rec('ADC-CRASH', ks.ok && ks.recovered === true && after.h === good.h && after.day === good.day && k2v.ok && k2v.verify.integrity.ok && (k2after === k2s || k2v.verify.integrity.revision === 3), { note: '書きこみの途中で止まった（セーブがマニフェストと合わない）→ 最後に確定したセーブ（.prev）にもどす。進行の途中で強制終了しても、確定済みのセーブはそのまま（未確定の試合は正式な成績に入らない）', recovered: ks.recovered, day: [good.day, after.day], killedMidAdvance: { verify: k2v.verify && k2v.verify.integrity, unchanged: k2after === k2s } });
  // ---- 7. 進行の範囲：月末をこえない・atMost は試合数をこえない・停止条件 ----
  const E1 = path.join(wdir, 'e1', 'cur.json'); fs.mkdirSync(path.dirname(E1), { recursive: true }); cpSave(A, E1);
  const am = run(['advance', '--save', E1, '--games', '5', '--stop', 'atMost', '--report', 'none']); const so = run(['advance', '--save', E1, '--until', 'season-end', '--stop-on', 'losing-streak:2', '--report', 'summary']);
  rec('ADC-RANGE', am.ok && am.gamesPlayed <= 5 && am.gamesPlayed >= 3 && so.ok && /^losing-streak/.test(so.stopReason), { note: '--games 5 --stop atMost は5試合をこえず、こえない範囲で進める（1日は2〜3試合なので3〜5試合。O46 で次の日の試合の予想を直す前は2試合で止まっていた）。--stop-on losing-streak:2 は2連敗で止まる（停止は1日の試合が終わったところ）', atMost: am.gamesPlayed, stop: so.stopReason, range: so.range });
  // ---- 8. レポート（読取専用）：どの種類も返る・セーブを書きかえない・名前で引ける ----
  const sh0 = sha(fs.readFileSync(A)), types = ['summary', 'full', 'standings', 'team', 'players', 'catchers', 'pitchers', 'lineup', 'manager', 'titles', 'month', 'homeruns', 'awards', 'fanvotes'], rr = {};
  for (const t of types) { const r = run(['report', '--save', A, '--type', t]); rr[t] = r.ok ? 'ok' : (r.error && r.error.code); }
  const pk = run(['report', '--save', A, '--type', 'player', '--player', '川尻', '--split', 'all']), hr = run(['report', '--save', A, '--type', 'homeruns', '--pitcher', '古溝']), amb = run(['report', '--save', A, '--type', 'player', '--player', 'p99999']);
  const rp = run(['replay', '--save', A, '--list']), g0 = rp.report && rp.report.games && rp.report.games.slice(-1)[0], rg = g0 ? run(['replay', '--save', A, '--game', g0.gameId, '--limit', '5']) : null, row = rg && rg.report && rg.report.rows && rg.report.rows[0];
  const sh1 = sha(fs.readFileSync(A));
  rec('ADC-REPORT', Object.values(rr).every(v => v === 'ok') && pk.ok && pk.report.name && pk.report.byOpponent && pk.report.situation && hr.ok && Array.isArray(hr.report.items) && !amb.ok && amb.error.code === 'NO_PLAYER' && rg && rg.ok && row && 'request' in row && 'proposal' in row && 'agreed' in row && 'actual' in row && sh0 === sh1,
    { note: 'report の全種類が返る。「川尻の凄さ」（選手の通算・対戦相手別・月別・場面別・被本塁打）・「古溝の被弾」（本塁打の記録）を名前で引ける。いない選手は NO_PLAYER。replay は捕手の要求・投手の提案・合意球・実投球を分けて返す。読取ではセーブは変わらない', types: rr, kawajiri: pk.ok && { name: pk.report.name, season: pk.report.season, hrAllowed: (pk.report.homerunsAllowed || []).length }, furumizo: hr.ok && hr.report.total, replayRow: row && { request: row.request, proposal: row.proposal, agreed: row.agreed, actual: row.actual }, saveUnchanged: sh0 === sh1 });
  // ---- 9. 監督の操作：dry-run はセーブを変えない。反映した打順が次の試合で使われる。できない操作はできないと返す ----
  const M1 = path.join(wdir, 'm1', 'cur.json'); fs.mkdirSync(path.dirname(M1), { recursive: true }); cpSave(A, M1);
  const NEWLU = 'p72,p75,p79,p77,p76,p81,p78,p74,p80', s0 = sha(fs.readFileSync(M1));
  const dr = run(['manage', '--save', M1, '--lineup', NEWLU, '--dry-run']), s1b = sha(fs.readFileSync(M1)), ap = run(['manage', '--save', M1, '--lineup', NEWLU]), ad = run(['advance', '--save', M1, '--days', '1', '--report', 'full']), ns = run(['manage', '--save', M1, '--promote', 'p99']);
  const used = (ad.report && ad.report.games || []).map(g => (g.lineup || []).map(x => x.id).join(','));
  rec('ADC-MANAGE', dr.ok && dr.dryRun === true && s0 === s1b && ap.ok && ap.revision === 3 && ad.ok && used.length > 0 && used.filter(Boolean).every(x => inOrder(x, NEWLU)) && !ns.ok && ns.error.code === 'NOT_SUPPORTED', { note: 'manage --dry-run は確かめるだけ（セーブは変わらない）。反映した打順は次の試合で使われる。昇格・降格・補強はこの版ではできないと返す', dryRun: dr.dryRun, applied: ap.revision, used: [...new Set(used)], unsupported: ns.error });
  // ---- 10. ポストシーズンと年間表彰（1回だけ確定・レギュラーシーズンの成績は変えない） ----
  if (full) { const W1 = path.join(wdir, 'w1', 'cur.json'); fs.mkdirSync(path.dirname(W1), { recursive: true }); cpSave(A, W1);
    const pre = run(['awards', '--save', W1, '--include-postseason']); const se = run(['advance', '--save', W1, '--until', 'season-end', '--mode', 'continuous', '--report', 'none']);
    const np = run(['awards', '--save', W1]); const rs0 = (() => { const raw = JSON.parse(fs.readFileSync(W1, 'utf8')), S = raw.state.npb.S; return sha(JSON.stringify([S.bs, S.ps, S.st])); })();
    const aw = run(['awards', '--save', W1, '--include-postseason', '--mode', 'continuous']); const aw2 = run(['awards', '--save', W1, '--include-postseason']);
    const rs1 = (() => { const raw = JSON.parse(fs.readFileSync(W1, 'utf8')), S = raw.state.npb.S; return sha(JSON.stringify([S.bs, S.ps, S.st])); })();
    const seasons = aw.ok && aw.awards && aw.awards.seasons ? aw.awards.seasons : [];
    rec('ADC-AWARDS', !pre.ok && pre.error.code === 'SEASON_NOT_FINISHED' && se.ok && se.stopReason === 'season-end' && !np.ok && np.error.code === 'POSTSEASON_REQUIRED' && aw.ok && seasons.length >= 1 && aw2.ok && aw2.alreadyDone === true && rs0 === rs1, { note: 'シーズンの途中は SEASON_NOT_FINISHED。ポストシーズンを明示しないと POSTSEASON_REQUIRED。--include-postseason で進めて表彰を確定。2回目は確定済みを返す（二重に選ばない）。レギュラーシーズンの成績は変わらない', pre: pre.error, seasonEnd: se.stopReason, noPost: np.error, awardsYears: seasons.map(x => x.y), awardsCall: aw.ok ? { ok: true, days: aw.daysAdvanced, rev: aw.revision } : { ok: false, error: aw.error, parse: aw.parseError, stderr: aw.stderr }, again: aw2.ok ? aw2.alreadyDone : aw2.error, regularUnchanged: rs0 === rs1 }); }
  // ---- 11. 速さ（同じマシン・2回ずつ） ----
  const P1 = path.join(wdir, 'p1', 'cur.json'); fs.mkdirSync(path.dirname(P1), { recursive: true }); const perf = {};
  for (const [lab, args] of [['1day', ['--days', '1']], ['10games', ['--games', '10']], ['month', ['--until', 'month-end']]]) for (const mode of ['canonical', 'continuous']) { const T = []; for (let k = 0; k < 2; k++) { cpSave(A, P1); const r = run(['advance', '--save', P1, ...args, '--mode', mode, '--report', 'summary']); T.push({ ms: r._ms, games: r.gamesPlayed, timing: r.timingMs, bytes: JSON.stringify(r).length }); } perf[`${lab}:${mode}`] = T; }
  rec('ADC-PERF', true, { note: '記録（合否なし）。1日・10試合・1か月（いまのセーブ＝4月末から）を、canonical と continuous で2回ずつ。ms は起動からセーブ・出力までの全体。timing は読みこみ・試合・集計・保存', perf });
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
